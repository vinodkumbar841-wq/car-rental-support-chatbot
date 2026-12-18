const crypto = require('crypto');
const { ChatSession, ChatMessage, Setting } = require('../models');
const { processChatMessage, getAIConfig } = require('../chatbot/chatbotEngine');
const { executeTool } = require('../chatbot/chatbotTools');
const { getSocketIO, notifyUser } = require('../services/notificationService');

async function getPlatformSettings() {
  let settings = await Setting.findOne({ key: 'platform' });
  if (!settings) {
    settings = await Setting.create({ key: 'platform' });
  }
  return settings;
}

function verifySessionAccess(session, req) {
  if (!session) return false;
  if (req.user?.role === 'admin') return true;
  if (req.user?.role === 'dealer' && req.dealer && String(session.dealerId) === String(req.dealer._id)) return true;
  if (req.user && session.customerId && String(session.customerId) === String(req.user._id)) return true;
  const guestToken = req.headers['x-guest-token'] || req.query.guestToken || req.body?.guestToken;
  if (!session.customerId && guestToken && session.guestToken === guestToken) return true;
  return false;
}

async function createOrGetSession(req, res, next) {
  try {
    const settings = await getPlatformSettings();
    const aiConfig = getAIConfig(settings);
    const { sessionId, guestToken, language } = req.body;

    if (sessionId) {
      const existing = await ChatSession.findOne({ sessionId });
      if (existing && verifySessionAccess(existing, req)) {
        if (req.user && !existing.customerId) {
          existing.customerId = req.user._id;
          await existing.save();
        }
        const messages = await ChatMessage.find({ sessionId: existing.sessionId }).sort({ timestamp: 1 });
        return res.json({
          success: true,
          session: existing,
          messages,
          chatbotConfig: {
            enabled: settings.chatbotEnabled,
            name: settings.chatbotName,
            welcomeMessage: settings.welcomeMessage,
            quickReplies: settings.quickReplies,
            suggestedQuestions: settings.suggestedQuestions,
            aiConfigured: aiConfig.configured,
            aiProvider: aiConfig.provider,
          },
        });
      }
    }

    const generatedGuestToken = req.user ? '' : guestToken || crypto.randomBytes(16).toString('hex');
    const session = await ChatSession.create({
      customerId: req.user?._id || null,
      guestToken: generatedGuestToken,
      language: language || req.user?.preferredLanguage || 'en',
      status: 'bot',
    });

    const welcomeMsg = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderRole: 'bot',
      message: settings.welcomeMessage,
      messageType: 'text',
      metadata: {
        quickReplies: settings.quickReplies,
        suggestedQuestions: settings.suggestedQuestions,
        aiConfigured: aiConfig.configured,
      },
    });

    return res.status(201).json({
      success: true,
      session,
      guestToken: generatedGuestToken,
      messages: [welcomeMsg],
      chatbotConfig: {
        enabled: settings.chatbotEnabled,
        name: settings.chatbotName,
        welcomeMessage: settings.welcomeMessage,
        quickReplies: settings.quickReplies,
        suggestedQuestions: settings.suggestedQuestions,
        aiConfigured: aiConfig.configured,
        aiProvider: aiConfig.provider,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const settings = await getPlatformSettings();
    if (!settings.chatbotEnabled) {
      return res.status(503).json({
        success: false,
        message: 'The AI chatbot is currently disabled by an administrator.',
      });
    }

    const { sessionId, message, language } = req.body;
    if (!sessionId || (!message?.trim() && (!req.files || req.files.length === 0))) {
      return res.status(400).json({ success: false, message: 'sessionId and message are required.' });
    }

    const session = await ChatSession.findOne({ sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
    if (!verifySessionAccess(session, req)) {
      return res.status(403).json({ success: false, message: 'Access denied to this chat session.' });
    }
    if (session.status === 'closed') {
      return res.status(400).json({ success: false, message: 'This chat session is closed. Start a new session.' });
    }

    if (req.user && !session.customerId) {
      session.customerId = req.user._id;
      await session.save();
    }

    const attachments = (req.files || []).map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      mimeType: f.mimetype,
      size: f.size,
      url: `/uploads/chat/${f.filename}`,
      path: f.path,
    }));

    const publicAttachments = attachments.map(({ path: _p, ...rest }) => rest);
    const hasImage = publicAttachments.some((a) => a.mimeType.startsWith('image/'));
    const userMessage = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderId: req.user?._id || null,
      senderRole: req.user ? 'customer' : 'guest',
      message: (message || (publicAttachments.length ? `Uploaded ${publicAttachments.length} file(s)` : '')).trim(),
      messageType: publicAttachments.length ? (hasImage ? 'image' : 'file') : 'text',
      attachments: publicAttachments,
      deliveryStatus: 'delivered',
    });

    const io = getSocketIO();
    if (io) {
      io.to(`session:${session.sessionId}`).emit('new_message', userMessage);
      io.to('role:admin').emit('chat_activity', { sessionId: session.sessionId, message: userMessage });
    }

    const botResult = await processChatMessage({
      session,
      user: req.user || null,
      messageText: userMessage.message,
      language,
      attachments,
    });

    let botMessage = null;
    if (botResult) {
      botMessage = await ChatMessage.create({
        sessionId: session.sessionId,
        chatSessionRef: session._id,
        senderRole: 'bot',
        message: botResult.reply,
        messageType: botResult.messageType,
        metadata: botResult.metadata,
        deliveryStatus: 'delivered',
      });

      if (io) {
        io.to(`session:${session.sessionId}`).emit('new_message', botMessage);
      }
    }

    return res.json({
      success: true,
      session,
      userMessage,
      botMessage,
      aiConfigured: botResult ? botResult.aiConfigured : true,
    });
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const sessionId = req.params.sessionId || req.query.sessionId;
    if (sessionId) {
      const session = await ChatSession.findOne({ sessionId }).populate('assignedAgentId', 'fullName role');
      if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
      if (!verifySessionAccess(session, req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
      const messages = await ChatMessage.find({ sessionId }).sort({ timestamp: 1 });
      return res.json({ success: true, session, messages });
    }

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Sign in or provide sessionId + guestToken.' });
    }

    const filter = req.user.role === 'admin' ? {} : { customerId: req.user._id };
    const sessions = await ChatSession.find(filter).sort({ updatedAt: -1 }).limit(30);
    return res.json({ success: true, sessions });
  } catch (err) {
    return next(err);
  }
}

async function listSessions(req, res, next) {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;

    if (req.user.role === 'customer') {
      filter.customerId = req.user._id;
    } else if (req.user.role === 'dealer') {
      if (!req.dealer) return res.json({ success: true, sessions: [] });
      filter.dealerId = req.dealer._id;
    }

    let sessions = await ChatSession.find(filter)
      .populate('customerId', 'fullName email profileImage')
      .populate('assignedAgentId', 'fullName email role')
      .populate('bookingId', 'bookingId bookingStatus')
      .sort({ lastMessageAt: -1 })
      .limit(100);

    if (search) {
      const q = search.toLowerCase();
      sessions = sessions.filter(
        (s) =>
          s.sessionId.toLowerCase().includes(q) ||
          s.customerId?.fullName?.toLowerCase().includes(q) ||
          s.conversationSummary?.toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, sessions });
  } catch (err) {
    return next(err);
  }
}

async function escalateSession(req, res, next) {
  try {
    const { sessionId, reason, issueCategory, priority, bookingId } = req.body;
    const session = await ChatSession.findOne({ sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
    if (!verifySessionAccess(session, req)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const result = await executeTool(
      'escalate_to_human',
      { reason: reason || 'Customer requested human agent', issueCategory, priority, bookingId },
      { user: req.user || null, session }
    );

    const sysMsg = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderRole: 'system',
      message: result.message,
      messageType: 'system',
      metadata: { ticketId: result.ticketId, escalated: true },
    });

    const io = getSocketIO();
    if (io) {
      io.to(`session:${session.sessionId}`).emit('new_message', sysMsg);
    }

    return res.json({ success: true, ...result, session, messageObj: sysMsg });
  } catch (err) {
    return next(err);
  }
}

async function submitFeedback(req, res, next) {
  try {
    const { sessionId, rating, comment } = req.body;
    const session = await ChatSession.findOne({ sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
    if (!verifySessionAccess(session, req)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    session.satisfactionRating = Math.min(5, Math.max(1, Number(rating)));
    session.satisfactionComment = comment?.trim() || '';
    await session.save();
    return res.json({ success: true, session });
  } catch (err) {
    return next(err);
  }
}

async function reactToMessage(req, res, next) {
  try {
    const { emoji } = req.body;
    const msg = await ChatMessage.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found.' });
    if (!emoji) return res.status(400).json({ success: false, message: 'Emoji reaction is required.' });

    const idx = msg.reactions.findIndex((r) => String(r.userId) === String(req.user._id) && r.emoji === emoji);
    if (idx >= 0) msg.reactions.splice(idx, 1);
    else msg.reactions.push({ userId: req.user._id, emoji });
    await msg.save();
    return res.json({ success: true, message: msg });
  } catch (err) {
    return next(err);
  }
}

async function agentJoinSession(req, res, next) {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });

    session.status = 'agent_active';
    session.assignedAgentId = req.user._id;
    await session.save();

    const sysMsg = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderId: req.user._id,
      senderRole: 'system',
      message: `${req.user.fullName} (${req.user.role}) joined the conversation.`,
      messageType: 'system',
    });

    const io = getSocketIO();
    if (io) {
      io.to(`session:${session.sessionId}`).emit('agent_joined', {
        sessionId: session.sessionId,
        agentName: req.user.fullName,
        agentRole: req.user.role,
      });
      io.to(`session:${session.sessionId}`).emit('new_message', sysMsg);
    }

    return res.json({ success: true, session, message: sysMsg });
  } catch (err) {
    return next(err);
  }
}

async function agentReply(req, res, next) {
  try {
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ success: false, message: 'Message is required.' });

    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });

    if (req.user.role === 'dealer' && (!req.dealer || String(session.dealerId) !== String(req.dealer._id))) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (session.status !== 'agent_active') {
      session.status = 'agent_active';
      session.assignedAgentId = req.user._id;
    }
    session.lastMessageAt = new Date();
    await session.save();

    const replyMsg = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderId: req.user._id,
      senderRole: req.user.role,
      message: message.trim(),
      messageType: 'text',
      metadata: { agentName: req.user.fullName },
    });

    const io = getSocketIO();
    if (io) {
      io.to(`session:${session.sessionId}`).emit('new_message', replyMsg);
    }

    if (session.customerId) {
      await notifyUser({
        recipientId: session.customerId,
        recipientRole: 'customer',
        title: 'Support Agent Reply',
        message: `${req.user.fullName}: ${message.trim().slice(0, 100)}`,
        type: 'chat',
        relatedEntityType: 'ChatSession',
        relatedEntityId: session.sessionId,
      });
    }

    return res.json({ success: true, message: replyMsg, session });
  } catch (err) {
    return next(err);
  }
}

async function assignSession(req, res, next) {
  try {
    const { assignedAgentId, dealerId } = req.body;
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });

    if (assignedAgentId !== undefined) session.assignedAgentId = assignedAgentId || null;
    if (dealerId !== undefined) session.dealerId = dealerId || null;
    await session.save();

    return res.json({ success: true, session });
  } catch (err) {
    return next(err);
  }
}

async function closeSession(req, res, next) {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
    if (!verifySessionAccess(session, req)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    session.status = 'closed';
    await session.save();

    const sysMsg = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderRole: 'system',
      message: 'This conversation has been closed. Thank you for contacting support.',
      messageType: 'system',
    });

    const io = getSocketIO();
    if (io) {
      io.to(`session:${session.sessionId}`).emit('session_closed', { sessionId: session.sessionId });
      io.to(`session:${session.sessionId}`).emit('new_message', sysMsg);
    }

    return res.json({ success: true, session });
  } catch (err) {
    return next(err);
  }
}

async function clearSessionMessages(req, res, next) {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Chat session not found.' });
    if (!verifySessionAccess(session, req)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await ChatMessage.deleteMany({ sessionId: session.sessionId });
    const settings = await getPlatformSettings();
    const welcome = await ChatMessage.create({
      sessionId: session.sessionId,
      chatSessionRef: session._id,
      senderRole: 'bot',
      message: settings.welcomeMessage,
      messageType: 'text',
      metadata: { quickReplies: settings.quickReplies },
    });

    return res.json({ success: true, messages: [welcome] });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrGetSession,
  sendMessage,
  getHistory,
  listSessions,
  escalateSession,
  submitFeedback,
  reactToMessage,
  agentJoinSession,
  agentReply,
  assignSession,
  closeSession,
  clearSessionMessages,
};
