const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema({
  // Auto-generated
  facultyId: { type: String, unique: true },

  // Names
  nameEnglish: { type: String, required: true, trim: true },
  nameArabic: { type: String, trim: true },

  // Location
  placeEnglish: { type: String, trim: true },
  placeArabic: { type: String, trim: true },

  // Profile
  designation: { type: String, trim: true },
  islamicQualification: { type: String, trim: true },
  academicQualification: { type: String, trim: true },
  joiningYear: { type: Number },
  previousExperience: { type: String },
  contactNumber: { type: String, trim: true },

  // Institution
  institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true },

  // Photo (R2)
  photoKey: { type: String },
  photoUrl: { type: String },

  // Login
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Auto-generate faculty ID
facultySchema.pre('save', async function (next) {
  if (this.isNew && !this.facultyId) {
    const count = await mongoose.model('Faculty').countDocuments() + 1;
    const seq = String(count).padStart(4, '0');
    this.facultyId = `FAC${seq}`;
  }
  next();
});

module.exports = mongoose.model('Faculty', facultySchema);
