const mongoose = require('mongoose');

const restaurantMenuSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Restaurant',
      index: true,
    },
    items: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      ref: 'Dish',
    },
  },
  { timestamps: true }
);

restaurantMenuSchema.index({ restaurantId: 1 }, { unique: true });

module.exports = mongoose.model('RestaurantMenu', restaurantMenuSchema);
