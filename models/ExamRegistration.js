const mongoose = require('mongoose');

const examRegistrationSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },

  // Payment
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'free'], default: 'pending' },
  paymentId: { type: String },          // Easebuzz transaction ID
  paymentRef: { type: String },         // Internal reference
  amountPaid: { type: Number, default: 0 },
  paidAt: { type: Date },

  // Hall ticket
  hallTicketGenerated: { type: Boolean, default: false },
  hallTicketNumber: { type: String },

  registeredAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

examRegistrationSchema.index({ examId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('ExamRegistration', examRegistrationSchema);
