import express from 'express';
import { apiKeyController } from '../controllers/apiKeyController.js';
import { auth } from '../middleware/auth.js';
import { adminAuth } from '../middleware/adminAuth.js';

const router = express.Router();

// User routes (require only authentication)
router.post('/generate', auth, apiKeyController.generateLimited); // Generate initial limited key
router.get('/my-key', auth, apiKeyController.getCurrentUserKey); // Get user's current key
router.get('/my-usage', auth, apiKeyController.getCurrentUserUsage); // Get usage stats
router.post(
  '/:id/upgrade',
  auth,
  adminAuth,
  apiKeyController.upgradeToUnlimited
);
// Admin routes
router.get('/all', auth, adminAuth, apiKeyController.list);
router.post(
  '/:id/reset-usage',
  auth,
  adminAuth,
  apiKeyController.resetDailyUsage
);

export default router;
