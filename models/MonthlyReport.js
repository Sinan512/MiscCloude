const mongoose = require('mongoose');

const monthlyReportSchema = new mongoose.Schema({
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },
  month: { type: Number, required: true },   // 1-12
  year: { type: Number, required: true },
  academicYear: { type: String },

  // Standard fields
  totalClassesHeld: { type: Number, default: 0 },
  totalWorkingDays: { type: Number, default: 0 },
  eventsOrProgrammesConducted: { type: String },
  teacherTrainingsAttended: { type: String },
  studentStrength: { type: Number, default: 0 },
  averageAttendance: { type: Number, default: 0 },
  academicProgress: { type: String },
  issuesFaced: { type: String },
  actionsTaken: { type: String },
  remarks: { type: String },

  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['submitted', 'reviewed', 'acknowledged'], default: 'submitted' },
  adminRemarks: { type: String },
}, { timestamps: true });

monthlyReportSchema.index({ institutionId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('MonthlyReport', monthlyReportSchema);
