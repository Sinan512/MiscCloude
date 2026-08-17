require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Class = require('../models/Class');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/misc_portal';

const defaultClasses = [
  { name: 'السنة الأولى',   nameEnglish: 'Year 1', order: 1 },
  { name: 'السنة الثانية',  nameEnglish: 'Year 2', order: 2 },
  { name: 'السنة الثالثة', nameEnglish: 'Year 3', order: 3 },
  { name: 'السنة الرابعة', nameEnglish: 'Year 4', order: 4 },
  { name: 'السنة الخامسة', nameEnglish: 'Year 5', order: 5 },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connected');
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@MISC2025';
    const passwordHash = crypto.createHash('sha256').update(adminPass).digest('hex');
    const existing = await User.findOne({ username: 'admin' });
    if (!existing) {
      await User.create({ username: 'admin', passwordHash, role: 'admin' });
      console.log('✅ Admin created  username: admin  password: ' + adminPass);
    } else {
      console.log('Admin already exists');
    }
    for (const cls of defaultClasses) {
      const exists = await Class.findOne({ nameEnglish: cls.nameEnglish });
      if (!exists) { await Class.create(cls); console.log('✅ Class: ' + cls.nameEnglish); }
    }
    console.log('\n🎉 Seed complete! Run: npm start');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}
seed();
