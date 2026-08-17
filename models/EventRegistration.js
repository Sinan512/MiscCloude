const mongoose = require('mongoose');

const eventRegistrationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },

  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'free'], default: 'pending' },
  paymentId: { type: String },
  paymentRef: { type: String },
  amountPaid: { type: Number, default: 0 },
  paidAt: { type: Date },

  receiptNumber: { type: String },
  registeredAt: { type: Date, default: Date.now },
}, { timestamps: true });

eventRegistrationSchema.index({ eventId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('EventRegistration', eventRegistrationSchema);
