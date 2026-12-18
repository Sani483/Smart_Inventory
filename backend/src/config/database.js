import mongoose from 'mongoose';

const connectDatabase = async () => {
  const { MONGODB_URI: mongoUri } = process.env;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured. Set it in backend/.env.');
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('MongoDB connected');
};

export default connectDatabase;
