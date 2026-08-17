const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  // Auto-generated
  regNumber: { type: String, unique: true },

  // Names
  nameEnglish: { type: String, required: true, trim: true },
  nameArabic: { type: String, trim: true },
  fatherName: { type: String, trim: true },
  motherName: { type: String, trim: true },

  // Location
  placeEnglish: { type: String, trim: true },
  placeArabic: { type: String, trim: true },

  // Academic
  dob: { type: Date },
  admissionYear: { type: Number, required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },

  // Contact
  contactNumber: { type: String, trim: true },

  // Photo (R2)
  photoKey: { type: String },
  photoUrl: { type: String },

  // Login
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Auto-generate registration number before saving
studentSchema.pre('save', async function (next) {
  if (this.isNew && !this.regNumber) {
    const year = new Date().getFullYear().toString().slice(-2);
    const count = await mongoose.model('Student').countDocuments() + 1;
    const seq = String(count).padStart(4, '0');
    this.regNumber = `MISC${year}${seq}`;
  }
  next();
});

module.exports = mongoose.model('Student', studentSchema);
