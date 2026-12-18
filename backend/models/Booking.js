const mongoose = require('mongoose');
const crypto = require('crypto');

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      unique: true,
      index: true,
      default: () => `BK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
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
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
      index: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    dropLocation: {
      type: String,
      required: [true, 'Drop-off location is required'],
      trim: true,
    },
    pickupDate: {
      type: Date,
      required: [true, 'Pickup date is required'],
      index: true,
    },
    returnDate: {
      type: Date,
      required: [true, 'Return date is required'],
      index: true,
    },
    days: {
      type: Number,
      required: true,
      min: 1,
    },
    pricePerDay: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'active', 'completed', 'cancelled', 'rejected'],
      default: 'pending',
      index: true,
    },
    driverDetails: {
      verified: { type: Boolean, default: false },
      licenseReference: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: String,
      enum: ['customer', 'dealer', 'admin', ''],
      default: '',
    },
    pickupInstructions: {
      type: String,
      default: 'Bring a valid driving license and booking reference at pickup.',
    },
    returnInstructions: {
      type: String,
      default: 'Return vehicle at the designated drop-off bay with agreed fuel level.',
    },
    modificationHistory: [
      {
        modifiedAt: { type: Date, default: Date.now },
        modifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        previousPickupDate: Date,
        previousReturnDate: Date,
        previousTotalPrice: Number,
        note: String,
      },
    ],
  },
  {
    timestamps: true,
    collection: 'bookings',
  }
);

bookingSchema.index({ vehicleId: 1, pickupDate: 1, returnDate: 1, bookingStatus: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
