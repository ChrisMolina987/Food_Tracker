const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  profile: {
    age: { type: Number },
    heightCm: { type: Number },
    weightKg: { type: Number }
  }
});

module.exports = mongoose.model('User', userSchema);