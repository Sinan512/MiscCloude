const mongoose = require('mongoose');

const revaluationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },

  originalMarks: { type: Number },
  revaluatedMarks: { type: Number },

  paymentStatus: { type: String, enum: ['pending', 'paid', 'free'], default: 'pending' },
  paymentId: { type: String },
  amountPaid: { type: Number, default: 0 },

  status: { type: String, enum: ['applied', 'under-review', 'completed'], default: 'applied' },
  remarks: { type: String },

  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  completedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Revaluation', revaluationSchema);
