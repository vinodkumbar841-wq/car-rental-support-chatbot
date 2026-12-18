/**
 * Seed comprehensive verified FAQs, Knowledge Base policy articles, and
 * Chatbot suggested questions / quick replies into MongoDB.
 *
 * Usage:
 *   npm run seed:knowledge
 */
require('dotenv').config();
const connectDB = require('../config/db');
const { FAQ, KnowledgeBase, Setting } = require('../models');

const SEED_FAQS = [
  {
    question: 'What documents are required to rent a car?',
    answer:
      'You need a valid original driving license (held for at least 1 year), a government-issued photo ID (Passport / Aadhaar / National ID), and a verified booking confirmation. You can also submit your driving license reference in Customer Dashboard → My Profile.',
    category: 'Requirements',
    keywords: ['documents', 'license', 'licence', 'id', 'passport', 'aadhaar', 'requirements'],
    order: 1,
  },
  {
    question: 'What is the minimum age to rent a vehicle?',
    answer:
      'The minimum age to rent standard, compact, sedan, and electric vehicles is 21 years. For high-performance Sports and Luxury vehicles, drivers must be at least 25 years old with a clean driving record.',
    category: 'Eligibility',
    keywords: ['age', 'minimum age', 'young driver', '21', '25'],
    order: 2,
  },
  {
    question: 'What is the cancellation and refund policy?',
    answer:
      'Free 100% cancellation is available up to 24 hours before the scheduled pickup time. Cancellations within 24 hours of pickup carry a 20% single-day processing fee, and no-shows are non-refundable. Approved refunds are credited to your original Razorpay payment method within 5–7 business days.',
    category: 'Cancellation',
    keywords: ['cancel', 'cancellation', 'refund', 'money back', '24 hours'],
    order: 3,
  },
  {
    question: 'What is the security deposit policy?',
    answer:
      'A refundable security deposit applies at vehicle handover: ₹5,000 for Compact/Sedan cars, ₹10,000 for SUVs/Vans/EVs, and ₹20,000 for Luxury/Sports models. The deposit is released automatically within 24–48 hours after safe vehicle return inspection.',
    category: 'Deposit',
    keywords: ['deposit', 'security deposit', 'refundable', 'hold'],
    order: 4,
  },
  {
    question: 'What payment methods are accepted (Razorpay / UPI / Cards)?',
    answer:
      'We accept secure online payments in Indian Rupees (₹) via Razorpay Checkout, supporting UPI (GPay, PhonePe, Paytm, BHIM), Credit & Debit Cards (Visa, Mastercard, RuPay), Netbanking, and supported Wallets. Instant PDF receipts are available in Customer Dashboard → My Bookings.',
    category: 'Payments',
    keywords: ['payment', 'razorpay', 'upi', 'card', 'netbanking', 'wallet', 'pay', 'receipt'],
    order: 5,
  },
  {
    question: 'How can I modify or extend my booking?',
    answer:
      'You can modify pickup/return dates or drop-off location on any pending or confirmed booking by asking me right here (e.g., "Extend booking BK-XXXXXX to 2026-12-25") or from your Customer Dashboard before pickup.',
    category: 'Bookings',
    keywords: ['modify', 'extend', 'change dates', 'reschedule', 'booking'],
    order: 6,
  },
  {
    question: 'Is insurance and roadside assistance included?',
    answer:
      'Yes! Every rental includes standard third-party liability and basic collision protection plus 24/7 roadside breakdown assistance. Zero-depreciation comprehensive cover upgrades are available at pickup.',
    category: 'Insurance',
    keywords: ['insurance', 'coverage', 'damage', 'collision', 'roadside', 'assistance'],
    order: 7,
  },
  {
    question: 'What fuel and EV charging policy do you follow?',
    answer:
      'Fuel vehicles follow a "Same-to-Same" policy (return with the same fuel level as pickup). Electric vehicles are handed over with at least 80% battery charge and should be returned with at least 20% charge to avoid a ₹500 convenience recharge fee.',
    category: 'Fuel & EV',
    keywords: ['fuel', 'petrol', 'diesel', 'charging', 'ev', 'electric', 'battery'],
    order: 8,
  },
  {
    question: 'What are the late return charges and grace period?',
    answer:
      'We provide a complimentary 30-minute grace period on returns. Delays between 30 minutes and 3 hours are billed at ₹300/hour (or 15% of daily rate/hour for luxury models). Delays beyond 3 hours are charged as an additional rental day. Always message us in advance if you are running late.',
    category: 'Returns',
    keywords: ['late', 'late return', 'delay', 'grace period', 'extra hours', 'charges'],
    order: 9,
  },
  {
    question: 'Are there any mileage or kilometer limits?',
    answer:
      'Standard rentals include 300 km per day (pooled across your rental duration). Extra kilometers are billed at ₹12/km for Compact/Sedan/EVs and ₹22/km for Luxury/Sports models. Unlimited-km packages are available for trips of 5+ days.',
    category: 'Mileage',
    keywords: ['mileage', 'km', 'kilometer', 'unlimited', 'distance', 'limit'],
    order: 10,
  },
  {
    question: 'Can I add an additional driver to my booking?',
    answer:
      'Yes, one additional driver can be added for ₹350/day provided they meet the minimum age requirement and present their valid driving license and photo ID at pickup.',
    category: 'Drivers',
    keywords: ['additional driver', 'second driver', 'co-driver', 'extra driver'],
    order: 11,
  },
  {
    question: 'What should I do in case of a breakdown or accident?',
    answer:
      'Move to a safe area, turn on hazard lights, and immediately type "emergency" or describe the issue in this chatbot. Our emergency protocol creates an urgent priority ticket, alerts our roadside team, and shares verified emergency support steps right away.',
    category: 'Emergency',
    keywords: ['emergency', 'accident', 'breakdown', 'flat tyre', 'towing', 'crash'],
    order: 12,
  },
  {
    question: 'Where are pickup and drop-off locations available?',
    answer:
      'We operate across major airport hubs and downtown concierge lounges including San Francisco, Los Angeles, New York, Miami, Austin, Chicago, Seattle, and Boston. Check any vehicle card for exact pickup bays.',
    category: 'Locations',
    keywords: ['pickup', 'drop', 'location', 'airport', 'city', 'cities'],
    order: 13,
  },
  {
    question: 'Can I rent a 7-seater or 12-seater family van?',
    answer:
      'Yes! We offer spacious multi-passenger options including the 7-seat Rivian R1S Adventure, 8-seat Kia Carnival SX Prestige, and 12-seat Mercedes-Benz Sprinter Tourer. Ask me "Show available Vans" or "Show 7+ seater cars" to view live pricing.',
    category: 'Fleet',
    keywords: ['van', '7 seater', '8 seater', '12 seater', 'family', 'group'],
    order: 14,
  },
  {
    question: 'How do I download my booking invoice or PDF receipt?',
    answer:
      'Sign in to your Customer Dashboard → My Bookings, locate your booking, and click "Receipt PDF" to download your official itemized PDF invoice anytime.',
    category: 'Payments',
    keywords: ['invoice', 'receipt', 'pdf', 'download', 'bill'],
    order: 15,
  },
  {
    question: 'How can a car dealer partner with the platform?',
    answer:
      'Public registration is restricted to customer accounts only. Fleet owners and car dealerships interested in partnering can submit an inquiry via the Contact Us section on our homepage for administrator onboarding.',
    category: 'Dealers',
    keywords: ['dealer', 'partner', 'list car', 'fleet owner', 'business'],
    order: 16,
  },
];

const SEED_KNOWLEDGE = [
  {
    title: 'Driver License & Identity Verification Policy',
    category: 'licence',
    content:
      'All primary and additional drivers must hold a valid, non-expired driving license for at least 12 months alongside a government photo ID. International renters must carry a valid passport and International Driving Permit (IDP) if the license is not in English.',
    tags: ['licence', 'license', 'documents', 'id', 'verification', 'requirements'],
  },
  {
    title: 'Driver Age & Eligibility Criteria',
    category: 'age',
    content:
      'Minimum rental age is 21 years for Compact, Sedan, Hybrid, Van, and standard Electric cars, and 25 years for Luxury and Sports performance vehicles. No upper age limit applies with a valid license.',
    tags: ['age', '21', '25', 'eligibility', 'sports', 'luxury'],
  },
  {
    title: 'Refundable Security Deposit Schedule',
    category: 'deposit',
    content:
      'Refundable security deposits: ₹5,000 (Compact/Sedan), ₹10,000 (SUV/Van/Electric), ₹20,000 (Luxury/Sports). Deposits are refunded automatically within 24–48 hours post return inspection.',
    tags: ['deposit', 'security', 'refund', '5000', '10000', '20000'],
  },
  {
    title: 'Booking Cancellation & Refund Policy',
    category: 'cancellation',
    content:
      'Cancel free of charge up to 24 hours before pickup for a 100% refund. Cancellations under 24 hours incur a 20% single-day administrative charge. Refunds via Razorpay settle within 5–7 business days.',
    tags: ['cancellation', 'cancel', 'refund', '24 hours', 'razorpay'],
  },
  {
    title: 'Razorpay Payment, Billing & Refund Policy',
    category: 'refunds',
    content:
      'All rental charges are billed in Indian Rupees (₹ / INR) through Razorpay (UPI, Cards, Netbanking, Wallets). Any overcharge or duplicate payment dispute is escalated immediately to a human support specialist.',
    tags: ['payment', 'refunds', 'razorpay', 'upi', 'inr', 'dispute'],
  },
  {
    title: 'Fuel & Electric Vehicle Charging Policy',
    category: 'fuel',
    content:
      'Petrol, Diesel, and Hybrid cars must be returned with the same fuel level as at pickup; shortages incur actual fuel cost plus a ₹400 refueling fee. EVs are provided at 80%+ charge and must return with 20%+ battery.',
    tags: ['fuel', 'petrol', 'diesel', 'ev', 'electric', 'charging', 'battery'],
  },
  {
    title: 'Insurance & Damage Protection Coverage',
    category: 'insurance',
    content:
      'Every vehicle includes mandatory third-party liability insurance, basic Collision Damage Waiver (CDW), and 24/7 roadside assistance. Zero-excess coverage upgrades are available prior to pickup.',
    tags: ['insurance', 'cdw', 'damage', 'accident', 'protection'],
  },
  {
    title: 'Late Return Grace Period & Overtime Fees',
    category: 'late_returns',
    content:
      'A 30-minute grace period is included. Extensions from 31 to 180 minutes incur ₹300/hour (₹600/hour for Luxury/Sports). Delays over 3 hours incur a full extra day rate.',
    tags: ['late', 'return', 'grace period', 'overtime', 'charges'],
  },
  {
    title: 'Mileage Allowance & Extra Charges',
    category: 'charges',
    content:
      'Daily rentals include 300 km/day pooled across the booking. Excess distance is ₹12/km (standard) or ₹22/km (Luxury/Sports). Toll charges, traffic fines, and parking violations remain the renter responsibility.',
    tags: ['mileage', 'km', 'charges', 'tolls', 'fines', 'extra'],
  },
  {
    title: 'Airport & City Pickup / Drop-off Guidelines',
    category: 'pickup_dropoff',
    content:
      'Arrive 15 minutes before pickup with your Booking ID (BK-XXXXXX) and original license. One-way inter-city drop-offs may carry a relocation fee depending on route distance.',
    tags: ['pickup', 'dropoff', 'airport', 'instructions', 'one-way'],
  },
  {
    title: 'Roadside Emergency & Accident Response Protocol',
    category: 'emergency',
    content:
      'In case of breakdown, flat tyre, smoke, or collision: pull over safely, activate hazard lights, ensure passenger safety, and contact support immediately via chatbot emergency mode for instant towing & replacement coordination.',
    tags: ['emergency', 'roadside', 'accident', 'breakdown', 'towing'],
  },
  {
    title: 'Booking Modification & Extension Rules',
    category: 'rental_requirements',
    content:
      'Pending and confirmed bookings can be modified or extended subject to vehicle date availability. Price recalculates automatically based on the updated rental days.',
    tags: ['modify', 'extend', 'booking', 'dates', 'requirements'],
  },
];

const SUGGESTED_QUESTIONS = [
  'Show available SUVs',
  'What are the cheapest cars available?',
  'Show available electric cars',
  'Compare Tesla Model 3 and BMW 530i',
  'What documents are required to rent a car?',
  'What is the cancellation and refund policy?',
  'What is the security deposit policy?',
  'Can I pay via Razorpay or UPI?',
  'Is insurance and roadside assistance included?',
  'What are the late return charges?',
  'Show 7-seater or 8-seater family vans',
  'How can I modify or extend my booking?',
];

const QUICK_REPLIES = [
  'Check Car Availability',
  'Cheapest cars',
  'Show luxury cars',
  'Payment Info',
  'Cancellation policy',
  'Required documents',
  'FAQs',
  'Speak with a human agent',
];

async function run() {
  try {
    await connectDB();

    let faqUpserted = 0;
    for (const item of SEED_FAQS) {
      await FAQ.findOneAndUpdate(
        { question: item.question },
        { $set: { ...item, isActive: true } },
        { upsert: true, new: true }
      );
      faqUpserted += 1;
    }

    let kbUpserted = 0;
    for (const doc of SEED_KNOWLEDGE) {
      await KnowledgeBase.findOneAndUpdate(
        { title: doc.title },
        { $set: { ...doc, isActive: true } },
        { upsert: true, new: true }
      );
      kbUpserted += 1;
    }

    await Setting.findOneAndUpdate(
      { key: 'platform' },
      {
        $set: {
          suggestedQuestions: SUGGESTED_QUESTIONS,
          quickReplies: QUICK_REPLIES,
        },
      },
      { upsert: true, new: true }
    );

    console.log(`Seeded ${faqUpserted} FAQs, ${kbUpserted} Knowledge Base policies, and ${SUGGESTED_QUESTIONS.length} suggested questions.`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed knowledge base:', err.message);
    process.exit(1);
  }
}

run();
