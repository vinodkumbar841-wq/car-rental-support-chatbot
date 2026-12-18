const mongoose = require('mongoose');

const knowledgeBaseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'rental_requirements',
        'licence',
        'age',
        'deposit',
        'fuel',
        'insurance',
        'cancellation',
        'refunds',
        'late_returns',
        'charges',
        'pickup_dropoff',
        'emergency',
        'general',
      ],
      default: 'general',
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
    },
    tags: {
      type: [String],
      default: [],
    },
    sourceType: {
      type: String,
      enum: ['manual', 'document'],
      default: 'manual',
    },
    fileName: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'knowledgeBase',
  }
);

knowledgeBaseSchema.index({ title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('KnowledgeBase', knowledgeBaseSchema);
