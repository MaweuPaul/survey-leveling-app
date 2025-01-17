import express from 'express';
import userRoutes from './userRoutes.js';
import apiKeyRoutes from './apiKeyRoute.js';
import tokenRoutes from './tokenRoute.js';

const router = express.Router();

// Mount routes
router.use('/users', userRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/token', tokenRoutes);

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'API is working' });
});

export default router;
