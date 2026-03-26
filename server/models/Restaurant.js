const mongoose = require('mongoose');
const { toPublicSlug } = require('../utils/slug.util');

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
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    location: {
      city: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },
    timezone: {
      type: String,
      default: 'Europe/Budapest',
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
    bookingPolicy: {
      slotMinutes: { type: Number, default: 60 },
      guestPrepaymentRequired: { type: Boolean, default: true },
      registeredPrepaymentRequired: { type: Boolean, default: false },
    },
    adminUserIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 1, 'location.city': 1 });

restaurantSchema.pre('validate', function preValidate() {
  if ((!this.slug || !this.slug.trim()) && this.name) {
    this.slug = toPublicSlug(this.name);
  }
});

module.exports = mongoose.model('Restaurant', restaurantSchema);
