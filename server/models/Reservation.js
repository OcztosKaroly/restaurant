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

const contactSchema = new mongoose.Schema(
  {
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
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
    contact: {
      type: contactSchema,
      required: true,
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
    status: {
      type: String,
      enum: ['active', 'cancelled', 'completed', 'no_show'],
      default: 'active',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending',
    },
    reservationFee: {
      type: Number,
      default: 0,
      min: 0,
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
