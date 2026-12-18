const mongoose = require('mongoose');
const crypto = require('crypto');

const chatSessionSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    guestToken: {
      type: String,
      default: '',
      index: true,
    },
    sessionId: {
      type: String,
      unique: true,
      index: true,
      default: () => `CHAT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
    },
    status: {
      type: String,
      enum: ['bot', 'waiting_agent', 'agent_active', 'escalated', 'closed'],
      default: 'bot',
      index: true,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      default: null,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'low',
      index: true,
    },
    issueCategory: {
      type: String,
      default: 'general',
    },
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'frustrated', 'urgent'],
      default: 'neutral',
    },
    language: {
      type: String,
      default: 'en',
    },
    conversationSummary: {
      type: String,
      default: '',
    },
    escalationReason: {
      type: String,
      default: '',
    },
    unansweredQuestions: {
      type: [String],
      default: [],
    },
    satisfactionRating: {
      type: Number,
      min: 1,
      max: 5,
    },
    satisfactionComment: {
      type: String,
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'chatSessions',
  }
);

module.exports = mongoose.model('ChatSession', chatSessionSchema);
