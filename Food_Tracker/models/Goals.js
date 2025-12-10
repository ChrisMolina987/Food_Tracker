const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true 
  },
  type: { type: String, required: true },
  target: { type: Number, required: true, min: 1 },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date },
  notes: { type: String, default: '' }
});

// Index for quick lookup
goalSchema.index({ userId: 1, startDate: -1 });

module.exports = mongoose.model('Goal', goalSchema);