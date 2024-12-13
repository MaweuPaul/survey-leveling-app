import express from 'express';
import userRoutes from './userRoutes.js';

const router = express.Router();

// Mount routes
router.use('/users', userRoutes);

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'API is working' });
});

export default router;
