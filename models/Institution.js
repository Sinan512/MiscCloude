const mongoose = require('mongoose');

const institutionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nameArabic: { type: String, trim: true },
  code: { type: String, unique: true, trim: true },
  address: { type: String },
  phone: { type: String },
  email: { type: String },
  principalName: { type: String },
  type: { type: String, enum: ['own', 'affiliated'], default: 'affiliated' },
  whatsappGroupLink: { type: String },
  isActive: { type: Boolean, default: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  courses: [{ type: String }],
  logoKey: { type: String },   // R2 key
  logoUrl: { type: String },   // Public URL
}, { timestamps: true });

module.exports = mongoose.model('Institution', institutionSchema);
