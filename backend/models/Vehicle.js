const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      required: true,
      index: true,
    },
    vehicleName: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: 140,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: 80,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
      maxlength: 80,
    },
    year: {
      type: Number,
      default: () => new Date().getFullYear(),
      min: 1990,
      max: 2035,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Sedan', 'SUV', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'],
      required: true,
      index: true,
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'],
      required: true,
      index: true,
    },
    transmission: {
      type: String,
      enum: ['Automatic', 'Manual'],
      required: true,
      index: true,
    },
    seats: {
      type: Number,
      required: true,
      min: 2,
      max: 15,
      index: true,
    },
    pricePerDay: {
      type: Number,
      required: true,
      min: 1,
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Primary location is required'],
      trim: true,
      index: true,
    },
    pickupLocations: {
      type: [String],
      default: [],
    },
    specifications: {
      engine: { type: String, default: '' },
      horsepower: { type: String, default: '' },
      mileage: { type: String, default: '' },
      range: { type: String, default: '' },
      color: { type: String, default: '' },
      description: { type: String, default: '' },
      features: { type: [String], default: [] },
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'booked', 'maintenance', 'unavailable'],
      default: 'available',
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'vehicles',
  }
);

vehicleSchema.index({
  vehicleName: 'text',
  brand: 'text',
  model: 'text',
  location: 'text',
  category: 'text',
});

module.exports = mongoose.model('Vehicle', vehicleSchema);
