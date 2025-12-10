const mongoose = require('mongoose');

const foodLogSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true 
  },
  foodId: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true 
  },
  quantity: { type: Number, required: true, min: 1 },
  date: { type: Date, default: Date.now },
  notes: { type: String, default: '' }
});

// Create an index for faster queries by user and date
foodLogSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('FoodLog', foodLogSchema);