const mongoose = require('mongoose');

const dishSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, required: true, trim: true, lowercase: true, index: true, unique: true },
    description: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 },
    prepTimeMinutes: { type: Number, min: 1, default: 15 },
    category: { type: String, trim: true, default: 'Főétel' },
    ingredientIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      ref: 'Ingredient',
    },
    imageUrl: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Dish', dishSchema);
