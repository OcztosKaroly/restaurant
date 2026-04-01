const mongoose = require('mongoose');

const restaurantClosureSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Restaurant',
      index: true,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    cancelExistingReservations: {
      type: Boolean,
      default: false,
    },
    cancelledReservationCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdByRole: {
      type: String,
      enum: ['admin', 'superadmin'],
      required: true,
    },
    reopenedAt: {
      type: Date,
      default: null,
    },
    reopenedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

restaurantClosureSchema.index({ restaurantId: 1, startAt: 1, endAt: 1 });
restaurantClosureSchema.index({ restaurantId: 1, reopenedAt: 1, startAt: 1 });

module.exports = mongoose.model('RestaurantClosure', restaurantClosureSchema);
