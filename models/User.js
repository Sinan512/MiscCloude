const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ['admin', 'institution', 'faculty', 'student'],
    required: true,
  },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  // Reference to role-specific profile
  profileRef: { type: mongoose.Schema.Types.ObjectId, refPath: 'profileModel' },
  profileModel: {
    type: String,
    enum: ['Student', 'Faculty', 'Institution'],
  },
}, { timestamps: true });

// SHA-256 password hashing (as required by spec)
userSchema.statics.hashPassword = function (password) {
  return crypto.createHash('sha256').update(password).digest('hex');
};

userSchema.methods.verifyPassword = function (password) {
  const hash = crypto.createHash('sha256').update(password).digest('hex');
  return this.passwordHash === hash;
};

module.exports = mongoose.model('User', userSchema);
