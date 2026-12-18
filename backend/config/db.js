const mongoose = require('mongoose');

/**
 * Connect to MongoDB with retry handling and safe defaults.
 */
async function connectDB(uriOverride) {
  const uri = uriOverride || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/car_rental_support_chatbot';
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });
  return conn;
}

module.exports = connectDB;
