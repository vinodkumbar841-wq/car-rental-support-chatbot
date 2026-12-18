const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    chatSessionRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatSession',
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    senderRole: {
      type: String,
      enum: ['customer', 'guest', 'bot', 'admin', 'dealer', 'system'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    messageType: {
      type: String,
      enum: ['text', 'vehicle_cards', 'booking_card', 'policy_card', 'emergency', 'file', 'image', 'system'],
      default: 'text',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    attachments: [
      {
        filename: String,
        originalName: String,
        mimeType: String,
        size: Number,
        url: String,
      },
    ],
    reactions: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        emoji: String,
      },
    ],
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    deliveryStatus: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      default: 'delivered',
    },
  },
  {
    timestamps: true,
    collection: 'chatMessages',
  }
);

chatMessageSchema.index({ message: 'text' });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
