import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import path from 'path';
import app from './app.js';
import db from './config/mongoose.js';
import cookieParser from 'cookie-parser';
app.use(cookieParser());
console.log('Starting server...');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const port = process.env.PORT || 3000;

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
  process.exit(1);
});

// Start server
const startServer = async () => {
  console.log('Starting server function...');
  try {
    console.log('Attempting to connect to MongoDB...');
    await db.connect();
    console.log('MongoDB connected successfully');

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
      console.log(`Health check available at http://localhost:${port}/health`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
    console.error('Error details:', error.stack);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  if (db.connection) {
    db.connection.close(() => {
      console.log('MongoDB connection closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

console.log('Calling startServer...');
startServer().catch((error) => {
  console.error('Top level error:', error);
  process.exit(1);
});
