import mongoose from 'mongoose';
import { env } from '../config/env.js';

export const connectDatabase = async () => {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
  } catch (error) {
    throw new Error(
      'Could not connect to MongoDB. Check MONGODB_URI, Atlas network access, and database credentials.',
      { cause: error },
    );
  }
  console.log('Connected to MongoDB.');
};
