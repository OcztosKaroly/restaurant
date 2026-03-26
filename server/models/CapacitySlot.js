const mongoose = require('mongoose');

const capacitySlotSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Restaurant',
      index: true,
    },
    slotStart: {
      type: Date,
      required: true,
      index: true,
    },
    slotEnd: {
      type: Date,
      required: true,
    },
    maxGuests: {
      type: Number,
      required: true,
      min: 0,
    },
    reservedGuests: {
      type: Number,
      default: 0,
      min: 0,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

capacitySlotSchema.index({ restaurantId: 1, slotStart: 1 }, { unique: true });

module.exports = mongoose.model('CapacitySlot', capacitySlotSchema);
