const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      required: true,
      default: 'platform',
    },
    companyName: {
      type: String,
      default: 'AureliaDrive AI Mobility',
    },
    companyDescription: {
      type: String,
      default: 'Intelligent car rental platform powered by real-time AI customer support.',
    },
    supportEmail: {
      type: String,
      default: '',
    },
    supportPhone: {
      type: String,
      default: '',
    },
    officeAddress: {
      type: String,
      default: '',
    },
    emergencyPhone: {
      type: String,
      default: '',
    },
    emergencyInstructions: {
      type: String,
      default: 'Move to a safe location, turn on hazard lights, and share your location with our escalated support team.',
    },
    socialLinks: {
      twitter: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      instagram: { type: String, default: '' },
    },
    chatbotEnabled: {
      type: Boolean,
      default: true,
    },
    chatbotName: {
      type: String,
      default: 'Aurelia AI Support',
    },
    welcomeMessage: {
      type: String,
      default:
        "Hello! Welcome to our Car Rental Support Center. I'm your AI assistant, here to help you with bookings, vehicle availability, payments, rental policies, and more. How can I assist you today?",
    },
    personality: {
      type: String,
      default: 'Polite, concise, proactive automotive concierge and customer support specialist.',
    },
    customInstructions: {
      type: String,
      default: '',
    },
    quickReplies: {
      type: [String],
      default: [
        'Show available SUVs',
        'How can I book a car?',
        'What is the cancellation policy?',
        'Check my booking status',
        'Speak with a human agent',
      ],
    },
    suggestedQuestions: {
      type: [String],
      default: [
        'What documents are required to rent a car?',
        'Show me automatic electric vehicles',
        'How can I extend my booking?',
        'What is the security deposit policy?',
      ],
    },
    escalationRules: {
      escalateOnFrustration: { type: Boolean, default: true },
      escalateOnEmergency: { type: Boolean, default: true },
      escalateOnPaymentDispute: { type: Boolean, default: true },
      autoTicketOnEmergency: { type: Boolean, default: true },
    },
    aiProvider: {
      type: String,
      enum: ['gemini'],
      default: 'gemini',
    },
    aiModel: {
      type: String,
      default: 'gemini-2.5-flash',
    },
    newsletterSubscribers: [
      {
        email: { type: String, lowercase: true, trim: true },
        subscribedAt: { type: Date, default: Date.now },
      },
    ],
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'settings',
  }
);

module.exports = mongoose.model('Setting', settingSchema);
