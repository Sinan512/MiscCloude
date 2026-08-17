const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['half-yearly', 'yearly', 'hifz', 'say', 'revaluation'],
    required: true,
  },
  academicYear: { type: String, required: true },  // e.g. "2025-26"
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  startDate: { type: Date },
  endDate: { type: Date },
  registrationStartDate: { type: Date },
  registrationEndDate: { type: Date },
  fee: { type: Number, default: 0 },
  hallTicketDate: { type: Date },

  // Timetable: array of { subject, date, startTime, endTime }
  timetable: [{
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    date: Date,
    startTime: String,
    endTime: String,
  }],

  // Moderation
  moderationApplied: { type: Boolean, default: false },
  moderationDistribution: [{
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    moderationMarks: { type: Number, default: 0 },
  }],

  isPublished: { type: Boolean, default: false },    // Results published to students
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);
