const mongoose = require('mongoose');

const markEntrySchema = new mongoose.Schema({
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  marksObtained: { type: Number, default: 0 },
  maxMarks: { type: Number, required: true },
  isMalpractice: { type: Boolean, default: false },
  moderationMarks: { type: Number, default: 0 },
  finalMarks: { type: Number, default: 0 },
  // Grade computed from finalMarks
  grade: { type: String },
  isPassed: { type: Boolean },
});

const markSheetSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  academicYear: { type: String, required: true },

  marks: [markEntrySchema],

  // Computed totals
  totalMarks: { type: Number, default: 0 },
  totalMaxMarks: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  overallGrade: { type: String },

  // Result status
  // ناجح = Passed, راسب = Failed (4+ subjects), موقوف = Withheld (1-3 subjects failed)
  resultStatus: { type: String, enum: ['ناجح', 'راسب', 'موقوف', 'pending'], default: 'pending' },
  failedSubjectsCount: { type: Number, default: 0 },

  // Rank & Scholarship (computed after all marks entered)
  rank: { type: Number },
  isScholarship: { type: Boolean, default: false },
  moderationEligible: { type: Boolean, default: false },

  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  enteredAt: { type: Date },
  isPublished: { type: Boolean, default: false },
}, { timestamps: true });

markSheetSchema.index({ examId: 1, studentId: 1 }, { unique: true });

// Static: compute grade from percentage
markSheetSchema.statics.computeGrade = function (marks, maxMarks) {
  if (maxMarks === 0) return { grade: '-', isPassed: false };
  const pct = (marks / maxMarks) * 100;
  let grade = '';
  if (pct >= 90) grade = 'ممتاز';
  else if (pct >= 80) grade = 'جيد جداً';
  else if (pct >= 65) grade = 'جيد';
  else if (pct >= 50) grade = 'مقبول';
  else if (pct >= 35) grade = 'ضعيف';
  else grade = 'ضعيف جداً';
  return { grade, isPassed: pct >= 35 };
};

// Static: compute overall result status
markSheetSchema.statics.computeResultStatus = function (marks) {
  const failedCount = marks.filter(m => !m.isMalpractice && !m.isPassed).length;
  if (failedCount >= 4) return { status: 'راسب', failedCount };
  if (failedCount >= 1) return { status: 'موقوف', failedCount };
  return { status: 'ناجح', failedCount };
};

module.exports = mongoose.model('MarkSheet', markSheetSchema);
