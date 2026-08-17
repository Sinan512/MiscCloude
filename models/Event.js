const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String },
  syllabusText: { type: String },
  syllabusFileKey: { type: String },   // R2 key for PDF
  syllabusFileUrl: { type: String },

  startDate: { type: Date, required: true },
  endDate: { type: Date },
  venue: { type: String },
  lastDateToApply: { type: Date, required: true },

  registrationFee: { type: Number, default: 0 },
  isFree: { type: Boolean, default: false },

  whatsappGroupLink: { type: String },

  status: { type: String, enum: ['active', 'inactive'], default: 'inactive' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
