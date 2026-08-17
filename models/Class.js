const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },         // e.g. "السنة الأولى"
  nameEnglish: { type: String, required: true, trim: true },  // e.g. "Year 1"
  order: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);
