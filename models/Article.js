const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Fiqh', 'History', 'General', 'Education', 'Science', 'Literature', 'Dawah', 'Other'],
    default: 'General',
  },
  authorName: { type: String, required: true, trim: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorRole: { type: String, enum: ['admin', 'faculty', 'student'] },

  coverImageKey: { type: String },
  coverImageUrl: { type: String },

  content: { type: String, required: true },   // Rich HTML content
  excerpt: { type: String },

  status: { type: String, enum: ['pending', 'approved', 'draft', 'rejected'], default: 'pending' },
  publishedDate: { type: Date },
  adminRemarks: { type: String },

  slug: { type: String, unique: true, sparse: true },
  views: { type: Number, default: 0 },

  tags: [{ type: String }],
}, { timestamps: true });

// Auto-generate slug
articleSchema.pre('save', function (next) {
  if (!this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff\u0D00-\u0D7F\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 80) + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Article', articleSchema);
