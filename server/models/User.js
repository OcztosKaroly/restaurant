const mongoose = require('mongoose');

const userPreferenceSchema = new mongoose.Schema(
  {
    favoriteRestaurantIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      ref: 'Restaurant',
    },
    favoriteFoodNotes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    refreshTokenHash: {
      type: String,
      default: null,
    },
    refreshTokenExpiresAt: {
      type: Date,
      default: null,
    },
    refreshTokenPersistent: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'superadmin'],
      default: 'user',
      index: true,
    },
    managedRestaurantIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Restaurant',
      index: true,
    },
    allergyFlagIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'DietaryFlag',
    },
    sensitivityFlagIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'DietaryFlag',
    },
    preferences: {
      type: userPreferenceSchema,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
