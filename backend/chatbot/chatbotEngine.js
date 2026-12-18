const fs = require('fs').promises;
const { KnowledgeBase, FAQ, ChatMessage, Setting, Vehicle, Booking, Dealer } = require('../models');
const { buildSystemInstruction } = require('./systemPrompt');
const { TOOL_DECLARATIONS, executeTool, getVerifiedEmergencyInfo } = require('./chatbotTools');

const EMERGENCY_KEYWORDS = [
  'accident',
  'crash',
  'collision',
  'breakdown',
  'broke down',
  'flat tyre',
  'flat tire',
  'puncture',
  'engine problem',
  'engine failure',
  'smoke',
  'fire',
  'roadside emergency',
  'stranded',
  'brake failure',
  'airbag',
  'towing',
];

const FRUSTRATION_KEYWORDS = [
  'ridiculous',
  'terrible',
  'worst',
  'scam',
  'unacceptable',
  'useless',
  'angry',
  'furious',
  'refund dispute',
  'chargeback',
  'fraud',
  'lawyer',
  'sue',
];

const SETTINGS_CACHE_TTL_MS = 30 * 1000;
let cachedSettings = { value: null, expiresAt: 0 };

async function getCachedSettings() {
  if (process.env.NODE_ENV !== 'test' && cachedSettings.value && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.value;
  }
  const settings = await Setting.findOne({ key: 'platform' });
  cachedSettings = { value: settings, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
  return settings;
}

function detectEmergency(text = '') {
  const lower = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
}

function analyzeSentiment(text = '') {
  const lower = text.toLowerCase();
  if (detectEmergency(lower)) return 'urgent';
  if (FRUSTRATION_KEYWORDS.some((kw) => lower.includes(kw))) return 'frustrated';
  if (/\b(thank|thanks|great|awesome|perfect|helpful|love|excellent)\b/i.test(lower)) return 'positive';
  return 'neutral';
}

function detectIntent(text = '') {
  const lower = text.toLowerCase();
  if (detectEmergency(lower)) return 'emergency';
  if (/\b(human|agent|representative|person|manager|support team)\b/i.test(lower)) return 'human_handoff';
  if (/\b(cancel|refund|dispute)\b/i.test(lower)) return 'refund';
  if (/\b(pay|payment|invoice|receipt|card|charge)\b/i.test(lower)) return 'payment';
  if (/\b(book|booking|reserve|extend|modify|status|pickup|return)\b/i.test(lower)) return 'booking';
  if (/\b(car|suv|sedan|electric|vehicle|available|rent|seats|price|fleet)\b/i.test(lower)) return 'vehicle';
  if (/\b(policy|age|license|licence|deposit|insurance|fuel|document|faq)\b/i.test(lower)) return 'general';
  return 'general';
}

async function retrieveKnowledgeContext(queryText) {
  if (!queryText) return [];
  const words = queryText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 6);

  if (words.length === 0) return [];
  const regex = new RegExp(words.join('|'), 'i');

  const [kb, faqs] = await Promise.all([
    KnowledgeBase.find({
      isActive: true,
      $or: [{ title: regex }, { content: regex }, { tags: regex }, { category: regex }],
    })
      .limit(5)
      .lean(),
    FAQ.find({
      isActive: true,
      $or: [{ question: regex }, { answer: regex }, { keywords: regex }],
    })
      .limit(4)
      .lean(),
  ]);

  return [
    ...kb.map((item) => ({ title: item.title, category: item.category, content: item.content })),
    ...faqs.map((item) => ({ title: item.question, category: item.category, content: item.answer })),
  ];
}

async function getLiveFleetSnapshot() {
  const approvedDealers = await Dealer.find({ approvalStatus: 'approved' }).select('_id').lean();
  const filter = { availabilityStatus: 'available' };
  if (approvedDealers.length > 0) {
    filter.dealerId = { $in: approvedDealers.map((d) => d._id) };
  }
  const vehicles = await Vehicle.find(filter)
    .select('vehicleName brand model category fuelType transmission seats pricePerDay location')
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  return vehicles.map((v) => ({
    id: v._id.toString(),
    vehicleName: v.vehicleName,
    brand: v.brand,
    model: v.model,
    category: v.category,
    fuelType: v.fuelType,
    transmission: v.transmission,
    seats: v.seats,
    pricePerDay: v.pricePerDay,
    location: v.location,
  }));
}

async function getCustomerBookingsSnapshot(user) {
  if (!user || user.role !== 'customer') return [];
  const bookings = await Booking.find({ customerId: user._id })
    .populate('vehicleId', 'vehicleName')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  return bookings.map((b) => ({
    bookingId: b.bookingId,
    vehicleName: b.vehicleId?.vehicleName || 'Vehicle',
    pickupDate: new Date(b.pickupDate).toISOString().slice(0, 10),
    returnDate: new Date(b.returnDate).toISOString().slice(0, 10),
    totalPrice: b.totalPrice,
    bookingStatus: b.bookingStatus,
    paymentStatus: b.paymentStatus,
  }));
}

function getAIConfig(settings) {
  const apiKey = process.env.GEMINI_API_KEY || '';
  const model = settings?.aiModel && settings.aiModel.startsWith('gemini')
    ? settings.aiModel
    : process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  return { provider: 'gemini', apiKey, model, configured: Boolean(apiKey) };
}

function toGeminiSchema(parameters) {
  if (!parameters) return undefined;
  const convert = (node) => {
    const out = {};
    if (node.type) out.type = node.type.toUpperCase();
    if (node.description) out.description = node.description;
    if (node.required) out.required = node.required;
    if (node.properties) {
      out.properties = {};
      Object.entries(node.properties).forEach(([k, v]) => {
        out.properties[k] = convert(v);
      });
    }
    return out;
  };
  return convert(parameters);
}

async function buildAttachmentParts(attachments = []) {
  const parts = [];
  for (const att of attachments.slice(0, 2)) {
    if (att.mimeType?.startsWith('image/') && att.path && (!att.size || att.size <= 4 * 1024 * 1024)) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const buf = await fs.readFile(att.path);
        parts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: buf.toString('base64'),
          },
        });
      } catch (_) {}
    }
  }
  return parts;
}

async function callGeminiEndpoint(endpoint, bodyPayload) {
  let response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload),
  });

  // Fallback seamlessly if a non-thinking Gemini model rejects thinkingConfig
  if (!response.ok && bodyPayload.generationConfig?.thinkingConfig) {
    const textErr = await response.text();
    if (textErr.toLowerCase().includes('thinking')) {
      const stripped = {
        ...bodyPayload,
        generationConfig: {
          temperature: bodyPayload.generationConfig.temperature,
          maxOutputTokens: bodyPayload.generationConfig.maxOutputTokens,
        },
      };
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stripped),
      });
    } else {
      throw new Error(`Gemini API error (${response.status}): ${textErr.slice(0, 240)}`);
    }
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 240)}`);
  }

  return response.json();
}

async function runGeminiLoop({ config, systemInstruction, historyMessages, userMessage, attachments = [], toolContext }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const contents = [];
  historyMessages.forEach((m) => {
    if (m.senderRole === 'customer' || m.senderRole === 'guest') {
      contents.push({ role: 'user', parts: [{ text: m.message }] });
    } else if (m.senderRole === 'bot' || m.senderRole === 'admin' || m.senderRole === 'dealer') {
      contents.push({ role: 'model', parts: [{ text: m.message }] });
    }
  });

  const userParts = [{ text: userMessage }];
  const imageParts = await buildAttachmentParts(attachments);
  userParts.push(...imageParts);
  contents.push({ role: 'user', parts: userParts });

  const functionDeclarations = TOOL_DECLARATIONS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: toGeminiSchema(t.parameters),
  }));

  const executedTools = [];

  for (let round = 0; round < 4; round += 1) {
    // eslint-disable-next-line no-await-in-loop
    const data = await callGeminiEndpoint(endpoint, {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      tools: [{ functionDeclarations }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 700,
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const functionCalls = parts.filter((p) => p.functionCall);

    if (functionCalls.length === 0) {
      const text = parts
        .filter((p) => p.text)
        .map((p) => p.text)
        .join('\n')
        .trim();
      return { reply: text || 'I am here to help. Could you please clarify your request?', executedTools };
    }

    contents.push({ role: 'model', parts });

    // Execute tool calls in parallel for sub-second turnaround
    // eslint-disable-next-line no-await-in-loop
    const responseParts = await Promise.all(
      functionCalls.map(async (part) => {
        const { name, args } = part.functionCall;
        const result = await executeTool(name, args || {}, toolContext);
        executedTools.push({ name, args, resultSummary: result.error ? 'error' : 'ok' });
        return {
          functionResponse: {
            name,
            response: { result },
          },
        };
      })
    );
    contents.push({ role: 'user', parts: responseParts });
  }

  return {
    reply: 'I gathered your information. Let me know if you would like to continue or speak with a human agent.',
    executedTools,
  };
}

/**
 * Sub-second deterministic fast-path for instant fleet browsing, guides, FAQs, greetings, and booking lookups.
 * Returns null if the query needs full conversational Gemini reasoning.
 */
async function tryInstantFastPath({ messageText, language, user, settings, kbContext, toolContext }) {
  // Only handle English fast-path directly; non-English goes through Gemini for native fluency
  if (language && language !== 'en') return null;

  const trimmed = messageText.trim();
  const lower = trimmed.toLowerCase();

  // 1. Friendly Greeting Fast-Path (< 10ms)
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|greetings|hii+|hola)[\s!?.]*$/i.test(lower)) {
    const name = user?.fullName ? ` **${user.fullName.split(' ')[0]}**` : '';
    return {
      reply: `Hello${name}! Welcome to **${settings?.companyName || 'Car Rental'}**.\n\nI'm your Gemini AI Concierge. I can help you in seconds with:\n• **Live Car Availability & Quotes** (SUVs, Electric, Luxury, Sedans)\n• **Booking Status, Modifications & Receipts**\n• **Rental Policies, Deposits & Roadside Support**\n\nWhat would you like to explore today?`,
      quickReplies: ['Check Car Availability', 'How to Book?', 'Payment Info', 'FAQs'],
    };
  }

  // 2. How to Book Guide (< 20ms)
  if (/^(how\s+(to|can\s+i)\s+book\??|booking\s+steps|how\s+booking\s+works)[\s?!.]*$/i.test(lower)) {
    return {
      reply: `Booking a vehicle takes less than a minute:\n\n1. **Choose a Car**: Tap **Check Car Availability** below or explore the live fleet.\n2. **Select Dates & Locations**: Pick your pickup/drop-off city and rental dates.\n3. **Confirm Booking**: Submit directly via **Book Now** (or ask me right here: *"Book a car from YYYY-MM-DD to YYYY-MM-DD"*).\n4. **Pay & Download Receipt**: Complete payment in your Customer Dashboard and download your instant PDF receipt.\n\nWould you like me to show available cars right now?`,
      quickReplies: ['Check Car Availability', 'Show available electric cars', 'FAQs'],
    };
  }

  // 3. Payment Info & Razorpay (< 25ms)
  if (/^(payment\s+info|payment\s+methods?|how\s+(to|do\s+i)\s+pay\??|receipts?|can\s+i\s+pay\s+via\s+razorpay\s*(or\s*upi)?\??)[\s?!.]*$/i.test(lower)) {
    const paymentKb = kbContext.filter((k) => /pay|deposit|refund|charge|razorpay/i.test(`${k.category} ${k.title} ${k.content}`));
    const kbSnippet = paymentKb.length
      ? `\n\n**Verified Policy Notes:**\n${paymentKb.slice(0, 2).map((k) => `• **${k.title}**: ${k.content}`).join('\n')}`
      : '';
    return {
      reply: `We support **Razorpay Secure Checkout** in Indian Rupees (**₹ / INR**):\n\n• **Accepted Methods**: UPI / QR (GPay, PhonePe, Paytm, BHIM), Credit & Debit Cards, Netbanking, and Wallets.\n• **How to Pay**: Create a booking and click **Pay Now (Razorpay)** right inside the confirmation or in **Customer Dashboard → My Bookings**.\n• **Instant PDF Receipts**: Click **Receipt PDF** anytime to download your itemized invoice.${kbSnippet}`,
      quickReplies: user ? ['Check my booking status', 'Check Car Availability'] : ['Check Car Availability', 'Cancellation policy', 'FAQs'],
    };
  }

  // 4. Instant Fleet Availability, Cheapest, Luxury, Category & City Browse (< 30ms)
  const isSimpleFleetQuery =
    /^(check\s+car\s+availability|show\s+(me\s+)?(all\s+)?(available\s+)?(cars|vehicles|suvs?|sedans?|luxury(\s+cars)?|sports(\s+cars)?|vans?|compact(\s+cars)?|electric(\s+cars|\s+vehicles)?|7[\s-]?seater.*|8[\s-]?seater.*)|available\s+cars|browse\s+available\s+cars|cheapest\s+cars?|what\s+are\s+the\s+cheapest\s+cars\s+available\??|show\s+me\s+automatic\s+electric\s+vehicles|show\s+7-seater\s+or\s+8-seater\s+family\s+vans)[\s?!.]*$/i.test(lower) ||
    /^(show\s+)?cars\s+in\s+[a-z\s]{2,30}[\s?!.]*$/i.test(lower);

  if (isSimpleFleetQuery) {
    const searchArgs = { limit: 6 };
    if (/\b(cheapest|budget|affordable|lowest)\b/i.test(lower)) searchArgs.sortBy = 'price_asc';
    else if (/\bluxury\b/i.test(lower)) {
      searchArgs.category = 'Luxury';
      searchArgs.sortBy = 'price_desc';
    } else if (/\bsuv\b/i.test(lower)) searchArgs.category = 'SUV';
    else if (/\bsedan\b/i.test(lower)) searchArgs.category = 'Sedan';
    else if (/\bsports\b/i.test(lower)) searchArgs.category = 'Sports';
    else if (/\b(van|vans|family)\b/i.test(lower)) searchArgs.category = 'Van';
    else if (/\bcompact\b/i.test(lower)) searchArgs.category = 'Compact';
    else if (/\belectric\b/i.test(lower)) searchArgs.fuelType = 'Electric';

    if (/\b7[\s-]?seater|8[\s-]?seater\b/i.test(lower)) {
      searchArgs.minSeats = 7;
      delete searchArgs.category;
    }
    if (/\bautomatic\b/i.test(lower)) searchArgs.transmission = 'Automatic';

    const cityMatch = trimmed.match(/cars\s+in\s+([a-z\s]{2,30})/i);
    if (cityMatch) searchArgs.location = cityMatch[1].trim();

    const res = await executeTool('search_vehicles', searchArgs, toolContext);
    if (!res.found) {
      return {
        reply: `I checked our live inventory right now, and there are currently **0 available vehicles** matching that exact filter.\n\nTry browsing all categories or ask me for specific dates or cities!`,
        quickReplies: ['Check Car Availability', 'Cheapest cars', 'FAQs'],
      };
    }

    const lines = res.vehicles
      .slice(0, 4)
      .map(
        (v) =>
          `• **${v.vehicleName}** (${v.category} · ${v.fuelType} · ${v.seats} seats) — **₹${v.pricePerDay}/day** in *${v.location}*`
      )
      .join('\n');

    return {
      reply: `I found **${res.found} live available vehicle(s)** right now:\n\n${lines}\n\nTap **Book Now** on any card below, or tell me your pickup & return dates for an exact multi-day quote!`,
      quickReplies: ['Cheapest cars', 'Show luxury cars', 'What documents are required?'],
    };
  }

  // 5. Instant FAQs (< 25ms)
  if (/^(faqs?|help\s+center|frequently\s+asked\s+questions?)[\s?!.]*$/i.test(lower)) {
    const activeFaqs = await FAQ.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).limit(6).lean();
    if (activeFaqs.length > 0) {
      toolContext.collectArtifacts.policies = activeFaqs.map((f) => ({
        title: f.question,
        category: f.category,
        content: f.answer,
      }));
      const list = activeFaqs.map((f, i) => `${i + 1}. **${f.question}**\n   ${f.answer}`).join('\n\n');
      return {
        reply: `Here are our top verified FAQs:\n\n${list}\n\nTap **More Questions** below to explore all 16+ topics!`,
        quickReplies: ['Check Car Availability', 'Cancellation policy', 'Required documents'],
      };
    }
  }

  // 6. Direct Verified Policy / Knowledge Fast-Path (< 30ms)
  const isPolicyQuery =
    /\b(document|documents|licence|license|minimum\s+age|security\s+deposit|deposit|cancellation|refund|insurance|roadside\s+assistance|fuel\s+policy|charging|late\s+return|grace\s+period|mileage|km\s+limit|additional\s+driver)\b/i.test(lower) &&
    !/\b(cancel\s+my|cancel\s+bk|modify|book\s+a|reserve)\b/i.test(lower) &&
    kbContext.length > 0;

  if (isPolicyQuery) {
    toolContext.collectArtifacts.policies = kbContext.slice(0, 3);
    const primary = kbContext[0];
    const extras = kbContext
      .slice(1, 3)
      .map((p) => `• **${p.title}**: ${p.content}`)
      .join('\n');
    return {
      reply: `**${primary.title}**\n${primary.content}${extras ? `\n\n**Related Verified Details:**\n${extras}` : ''}`,
      quickReplies: ['Check Car Availability', 'Payment Info', 'Speak with a human agent'],
    };
  }

  // 6. Direct Booking ID Lookup (e.g. "status of BK-1A2B3C4D") (< 30ms)
  const bkMatch = trimmed.match(/\b(BK-[A-Z0-9]{4,})\b/i);
  if (bkMatch && !/\b(cancel|modify|change|extend|reschedule)\b/i.test(lower)) {
    const res = await executeTool('get_booking_status', { bookingId: bkMatch[1].toUpperCase() }, toolContext);
    if (res.error) {
      return {
        reply: res.error,
        quickReplies: ['Check Car Availability', 'Speak with a human agent'],
      };
    }
    const b = res.booking;
    return {
      reply: `Here are the live details for booking **${b.bookingId}**:\n\n• **Vehicle**: ${b.vehicleName}\n• **Route**: ${b.pickupLocation} → ${b.dropLocation}\n• **Dates**: ${new Date(b.pickupDate).toLocaleDateString()} to ${new Date(b.returnDate).toLocaleDateString()} (${b.days} day${b.days > 1 ? 's' : ''})\n• **Total**: **₹${b.totalPrice}** · **Status**: ${b.bookingStatus.toUpperCase()} · **Payment**: ${b.paymentStatus.toUpperCase()}`,
      quickReplies: ['Check Car Availability', 'Payment Info', 'Speak with a human agent'],
    };
  }

  return null;
}

function getContextualQuickReplies({ intent, collectArtifacts, settings }) {
  if (collectArtifacts?.vehicles?.length) {
    return ['How to Book?', 'What documents are required?', 'Check Payment Info'];
  }
  if (collectArtifacts?.booking) {
    return ['Check Car Availability', 'Payment Info', 'Speak with a human agent'];
  }
  if (collectArtifacts?.policies?.length) {
    return ['Check Car Availability', 'How to Book?', 'Speak with a human agent'];
  }
  if (intent === 'human_handoff') {
    return ['Check Car Availability', 'FAQs'];
  }
  return settings?.quickReplies?.slice(0, 3) || ['Check Car Availability', 'How to Book?', 'FAQs'];
}

/**
 * Process a customer/guest message inside a ChatSession.
 */
async function processChatMessage({ session, user, messageText, language, attachments = [] }) {
  const startedAt = Date.now();
  const isEmergency = detectEmergency(messageText);
  const sentiment = analyzeSentiment(messageText);
  const intent = detectIntent(messageText);

  session.sentiment = sentiment;
  session.issueCategory = intent;
  if (language) session.language = language;
  session.lastMessageAt = new Date();

  const collectArtifacts = {};
  const toolContext = { user, session, collectArtifacts };

  // Immediate emergency protocol regardless of LLM status
  if (isEmergency) {
    const emergencyInfo = await getVerifiedEmergencyInfo();
    const escalation = await executeTool(
      'escalate_to_human',
      {
        reason: `Emergency detected in customer message: "${messageText.slice(0, 140)}"`,
        issueCategory: 'emergency',
        priority: 'urgent',
      },
      toolContext
    );

    const emergencyLines = [
      'I have detected a potential roadside or vehicle emergency and immediately prioritized your request.',
      '1. Please share your **exact current location** (address, highway marker, or landmark) right away.',
      emergencyInfo.emergencyPhone
        ? `2. Verified Emergency Contact: **${emergencyInfo.emergencyPhone}**`
        : '2. Emergency phone number is not yet configured in platform settings; your request has been escalated directly to our live support team.',
      `3. Safety Guidance: ${emergencyInfo.instructions}`,
      `4. High-priority support ticket **${escalation.ticketId}** has been created and an agent has been alerted.`,
    ];

    session.conversationSummary = `URGENT Emergency reported: ${messageText.slice(0, 200)}`;
    await session.save();

    return {
      reply: emergencyLines.join('\n\n'),
      messageType: 'emergency',
      metadata: {
        intent: 'emergency',
        sentiment: 'urgent',
        emergencyInfo,
        ticketId: escalation.ticketId,
        escalated: true,
        responseTimeMs: Date.now() - startedAt,
        quickReplies: ['Share my current location', 'Check my active booking'],
      },
      aiConfigured: true,
    };
  }

  // If session is already handled by a live human agent, don't generate an AI reply
  if (session.status === 'agent_active') {
    await session.save();
    return null;
  }

  // Fetch settings & KB context in parallel
  const [settings, kbContext] = await Promise.all([
    getCachedSettings(),
    retrieveKnowledgeContext(messageText),
  ]);

  const aiConfig = getAIConfig(settings);

  // If Gemini API key is NOT configured, return an explicit configuration notice (never fake AI!)
  if (!aiConfig.configured) {
    await session.save();
    return {
      reply:
        'AI Provider Configuration Required: No Gemini API key (`GEMINI_API_KEY`) is currently configured on the server. An administrator can configure `GEMINI_API_KEY` in `backend/.env`. In the meantime, you can browse vehicles directly on the platform, check the FAQ section, or request escalation to a live human support agent.',
      messageType: 'system',
      metadata: {
        aiConfigured: false,
        provider: 'gemini',
        intent,
        sentiment,
        kbMatches: kbContext.slice(0, 3),
        responseTimeMs: Date.now() - startedAt,
        quickReplies: ['Speak with a human agent', 'Browse available cars'],
      },
      aiConfigured: false,
    };
  }

  // Sub-second fast-path when no image attachment needs multimodal inspection
  if (attachments.length === 0) {
    const instant = await tryInstantFastPath({
      messageText,
      language,
      user,
      settings,
      kbContext,
      toolContext,
    });
    if (instant) {
      session.conversationSummary = `Intent: ${intent} | Fast-path | Last query: ${messageText.slice(0, 120)}`;
      await session.save();

      let messageType = 'text';
      if (collectArtifacts.vehicles?.length) messageType = 'vehicle_cards';
      else if (collectArtifacts.booking) messageType = 'booking_card';
      else if (collectArtifacts.policies?.length) messageType = 'policy_card';

      return {
        reply: instant.reply,
        messageType,
        metadata: {
          aiConfigured: true,
          fastPath: true,
          responseTimeMs: Date.now() - startedAt,
          intent,
          sentiment,
          vehicles: collectArtifacts.vehicles || [],
          booking: collectArtifacts.booking || null,
          policies: collectArtifacts.policies || [],
          quickReplies: instant.quickReplies,
        },
        aiConfigured: true,
      };
    }
  }

  // Parallel pre-loading for single-turn Gemini intelligence
  const [historyMessages, liveFleetSnapshot, customerBookingsSnapshot] = await Promise.all([
    ChatMessage.find({ sessionId: session.sessionId })
      .sort({ timestamp: -1 })
      .limit(12)
      .lean()
      .then((rows) => rows.reverse()),
    getLiveFleetSnapshot(),
    getCustomerBookingsSnapshot(user),
  ]);

  const systemInstruction = buildSystemInstruction({
    settings,
    user,
    language: session.language,
    kbContext,
    liveFleetSnapshot,
    customerBookingsSnapshot,
    attachmentNames: attachments.map((a) => a.originalName).filter(Boolean),
  });

  let result;
  try {
    result = await runGeminiLoop({
      config: aiConfig,
      systemInstruction,
      historyMessages,
      userMessage: messageText,
      attachments,
      toolContext,
    });
  } catch (err) {
    await session.save();
    return {
      reply: `I encountered a configuration or connectivity issue with the AI provider (${err.message}). Would you like me to connect you with a human support agent instead?`,
      messageType: 'system',
      metadata: {
        aiConfigured: true,
        providerError: true,
        intent,
        sentiment,
        responseTimeMs: Date.now() - startedAt,
        quickReplies: ['Speak with a human agent'],
      },
      aiConfigured: true,
    };
  }

  // Smart escalation on frustration or explicit request if configured
  if (
    settings?.escalationRules?.escalateOnFrustration &&
    sentiment === 'frustrated' &&
    session.status === 'bot'
  ) {
    await executeTool(
      'escalate_to_human',
      {
        reason: 'Customer frustration detected by sentiment analyzer.',
        issueCategory: intent,
        priority: 'high',
      },
      toolContext
    );
  }

  session.conversationSummary = `Intent: ${intent} | Sentiment: ${sentiment} | Last user query: ${messageText.slice(0, 140)}`;
  await session.save();

  let messageType = 'text';
  if (collectArtifacts.vehicles?.length) messageType = 'vehicle_cards';
  else if (collectArtifacts.booking) messageType = 'booking_card';
  else if (collectArtifacts.policies?.length) messageType = 'policy_card';

  return {
    reply: result.reply,
    messageType,
    metadata: {
      aiConfigured: true,
      responseTimeMs: Date.now() - startedAt,
      intent,
      sentiment,
      executedTools: result.executedTools,
      vehicles: collectArtifacts.vehicles || [],
      booking: collectArtifacts.booking || null,
      policies: collectArtifacts.policies || [],
      quickReplies: getContextualQuickReplies({ intent, collectArtifacts, settings }),
    },
    aiConfigured: true,
  };
}

module.exports = {
  detectEmergency,
  analyzeSentiment,
  detectIntent,
  retrieveKnowledgeContext,
  getAIConfig,
  processChatMessage,
};
