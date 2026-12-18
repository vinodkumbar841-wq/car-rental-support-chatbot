const mongoose = require('mongoose');
const crypto = require('crypto');

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      index: true,
      default: () => `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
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
    chatSessionId: {
      type: String,
      default: '',
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: ['booking', 'payment', 'refund', 'vehicle', 'technical', 'emergency', 'general', 'other'],
      default: 'general',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'waiting_customer', 'escalated', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    replies: [
      {
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        senderRole: { type: String, enum: ['customer', 'admin', 'dealer', 'system'] },
        senderName: String,
        message: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    collection: 'supportTickets',
  }
);

supportTicketSchema.index({ subject: 'text', description: 'text', ticketId: 'text' });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
