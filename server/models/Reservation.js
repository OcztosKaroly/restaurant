const mongoose = require('mongoose');

const reservationPreferenceSchema = new mongoose.Schema(
  {
    seatingArea: {
      type: String,
      enum: ['indoor', 'outdoor', 'window', 'quiet', 'any'],
      default: 'any',
    },
    specialOccasion: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const guestContactSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
  },
  { _id: false }
);

const reservationSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Restaurant',
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    guestContact: {
      type: guestContactSchema,
      default: null,
    },
    partySize: {
      type: Number,
      required: true,
      min: 1,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    slotStarts: {
      type: [Date],
      required: true,
      default: [],
    },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'cancelled', 'completed', 'no_show'],
      default: 'confirmed',
      index: true,
    },
    paymentRequired: {
      type: Boolean,
      default: false,
    },
    paymentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'paid', 'failed', 'refunded'],
      default: 'not_required',
    },
    preferences: {
      type: reservationPreferenceSchema,
      default: () => ({}),
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ restaurantId: 1, startAt: 1, endAt: 1, status: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
