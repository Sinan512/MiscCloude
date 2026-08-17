const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  txnId: { type: String, unique: true },        // Easebuzz txnid
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  amount: { type: Number, required: true },
  purpose: { type: String, enum: ['exam', 'event', 'revaluation'] },
  referenceId: { type: mongoose.Schema.Types.ObjectId },   // ExamRegistration or EventRegistration ID
  referenceModel: { type: String, enum: ['ExamRegistration', 'EventRegistration'] },

  status: { type: String, enum: ['initiated', 'success', 'failure', 'pending'], default: 'initiated' },

  // Easebuzz response fields
  easebuzzHash: { type: String },
  easebuzzResponse: { type: mongoose.Schema.Types.Mixed },
  paidAt: { type: Date },

  receiptNumber: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
