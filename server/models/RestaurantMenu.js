const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 },
    prepTimeMinutes: { type: Number, min: 1, default: 15 },
    category: { type: String, trim: true, default: 'foetel' },
    ingredientIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      ref: 'Ingredient',
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const restaurantMenuSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Restaurant',
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    items: {
      type: [menuItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

restaurantMenuSchema.index({ restaurantId: 1, isActive: 1 });

module.exports = mongoose.model('RestaurantMenu', restaurantMenuSchema);
