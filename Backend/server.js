/**
 * Server entry point.
 * Loads environment variables, connects to MongoDB,
 * starts the Express server, and registers shutdown handlers.
 */
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import path from 'path';

// Load env vars FIRST — before any module reads process.env at import time
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import http from 'http';
import app from './app.js';
import db from './src/config/mongoose.js';
import { attachWebSocketServer } from './src/websocket/server.js';

const port = process.env.PORT || 3000;
const httpServer = http.createServer(app);
attachWebSocketServer(httpServer);

// Crash on unhandled errors — let the process manager restart us
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
  process.exit(1);
});

/**
 * Connect to MongoDB and start listening for HTTP requests.
 */
const startServer = async () => {
  try {
    await db.connect();
    console.log('MongoDB connected successfully');

    httpServer.listen(port, () => {
      console.log(`Server is running on port ${port}`);
      console.log(`Health check available at http://localhost:${port}/health`);
      console.log(`WebSocket endpoint available at ws://localhost:${port}/ws`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
};

// Graceful shutdown — close DB connection before exiting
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

startServer().catch((error) => {
  console.error('Top level error:', error);
  process.exit(1);
});
