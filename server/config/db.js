const mongoose = require('mongoose');

async function connectMongo() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/blogify_assignment';
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected successfully');
}

module.exports = { connectMongo };
