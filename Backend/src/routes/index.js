import express from 'express';
import userRoutes from './userRoutes.js';
import apiKeyRoutes from './apiKeyRoute.js';
import tokenRoutes from './tokenRoute.js';
import instrumentRoutes from './instrumentRoutes.js';
import traverseRoutes from './traverseRoute.js';
import projectRoutes from './projectRoutes.js';
import levels from './levelingRoute.js';
import memberRoutes from './memberRoutes.js';
const router = express.Router();

// Mount routes
router.use('/users', userRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/token', tokenRoutes);
router.use('/level', levels);
router.use('/instruments', instrumentRoutes);
router.use('/traverse', traverseRoutes);
router.use('/projects', projectRoutes);
// memberRoutes declares its own full paths (/projects/:projectId/members/...
// and /members/accept-invite), so it's mounted without an extra prefix.
router.use(memberRoutes);

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'API is working' });
});

export default router;
