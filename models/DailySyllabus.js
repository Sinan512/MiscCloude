const mongoose = require('mongoose');

const dailySyllabusSchema = new mongoose.Schema({
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  date: { type: Date, required: true },
  topicCovered: { type: String, required: true },
  notes: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('DailySyllabus', dailySyllabusSchema);
