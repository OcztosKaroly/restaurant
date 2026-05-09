const mongoose = require('mongoose');

const openingHoursSchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      min: 0,
      max: 6,
      required: true,
    },
    open: {
      type: String,
      required: true,
    },
    close: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      city: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },
    services: {
      type: [String],
      default: [],
    },
    openingHoursWeekly: {
      type: [openingHoursSchema],
      default: [],
    },
    defaultCapacityPerSlot: {
      type: Number,
      min: 0,
      default: 0,
    },
    imageUrl: { type: String, trim: true, default: '' },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 1, 'location.city': 1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
