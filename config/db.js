const mongoose = require('mongoose');

const MAX_RETRIES = 5;

const connectDB = async (attempt = 1) => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/misc_portal';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB Connection Error (attempt ${attempt}/${MAX_RETRIES}): ${err.message}`);
    if (attempt >= MAX_RETRIES) {
      console.error('❌ Could not connect to MongoDB after multiple attempts. Exiting.');
      process.exit(1);
    }
    const delay = Math.min(30000, 2000 * 2 ** (attempt - 1));
    console.log(`↻ Retrying in ${delay / 1000}s...`);
    setTimeout(() => connectDB(attempt + 1), delay);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected — driver will attempt to reconnect.');
});
mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected.');
});
mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB error:', err.message);
});

module.exports = connectDB;
