const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { isValidEmailFormat } = require('../utils/emailValidator');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: isValidEmailFormat,
        message: 'Please provide a valid email address',
      },
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'dealer', 'customer'],
      default: 'customer',
      index: true,
    },
    profileImage: {
      type: String,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken: {
      type: String,
      select: false,
    },
    verificationExpires: {
      type: Date,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'blocked', 'pending'],
      default: 'active',
      index: true,
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vehicle',
      },
    ],
    drivingLicense: {
      maskedNumber: { type: String, default: '' },
      licenseHash: { type: String, select: false, default: '' },
      expiryDate: { type: Date },
      verificationStatus: {
        type: String,
        enum: ['unverified', 'pending', 'verified', 'rejected'],
        default: 'unverified',
      },
    },
    preferredLanguage: {
      type: String,
      default: 'en',
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ role: 1, accountStatus: 1 });
userSchema.index({ fullName: 'text', email: 'text' });

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.verificationToken;
  delete obj.verificationExpires;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  if (obj.drivingLicense) {
    delete obj.drivingLicense.licenseHash;
  }
  return obj;
};

module.exports = mongoose.model('User', userSchema);
