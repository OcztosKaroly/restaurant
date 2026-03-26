const mongoose = require('mongoose');

const dietaryFlagSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['allergy', 'sensitivity'],
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DietaryFlag', dietaryFlagSchema);
