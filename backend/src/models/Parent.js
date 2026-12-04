const mongoose = require('mongoose');

const parentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: null },
    address: { type: String, trim: true, default: null },
    relationship: {
      type: String,
      enum: ['mother', 'father', 'guardian', 'other'],
      default: 'guardian',
    },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

parentSchema.index({ phone: 1 });
parentSchema.index({ isActive: 1, deletedAt: 1 });

module.exports = mongoose.model('Parent', parentSchema);