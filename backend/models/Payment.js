const mongoose = require('mongoose');
const crypto = require('crypto');

const paymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      unique: true,
      index: true,
      default: () => `PAY-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'bank_transfer', 'upi', 'wallet', 'netbanking', 'cash_on_pickup'],
      default: 'card',
    },
    gateway: {
      type: String,
      enum: ['razorpay', 'manual'],
      default: 'razorpay',
      index: true,
    },
    razorpayOrderId: {
      type: String,
      default: '',
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: '',
      index: true,
    },
    razorpaySignature: {
      type: String,
      default: '',
      select: false,
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
      select: false,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    platformFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    dealerEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    settlementStatus: {
      type: String,
      enum: ['pending', 'settled'],
      default: 'pending',
      index: true,
    },
    paidAt: Date,
    refundedAt: Date,
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'payments',
  }
);

module.exports = mongoose.model('Payment', paymentSchema);
