const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  calories: { type: Number, required: true, min: 1 },
  proteinGrams: { type: Number, required: true, min: 1 },
  carbsGrams: { type: Number, required: true, min: 1 },
  fatGrams: { type: Number, required: true, min: 1 },
  servingSize: { type: String, required: true },
  category: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FoodItem', foodItemSchema);