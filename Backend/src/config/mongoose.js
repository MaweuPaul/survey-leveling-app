import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const databaseUrl = process.env.MONGODB_URI;

if (!databaseUrl) {
  console.error('MONGODB_URI is not defined in environment variables');
  process.exit(1);
}

mongoose.set('strictQuery', true);

/**
 * Connect to MongoDB with connection pooling and timeouts.
 * Exits the process if the connection fails.
 */
const connect = async () => {
  try {
    console.log('Attempting MongoDB connection...');
    await mongoose.connect(databaseUrl, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('Successfully connected to MongoDB.');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

// Connection event listeners for debugging
mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to DB');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected from DB');
});

const database = {
  connect,
  connection: mongoose.connection,
};

export default database;
