import express from 'express';
import { tokenController } from '../controllers/tokensController.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.get('/users/:userId/active', auth, tokenController.getActiveTokens);
router.get('/users/:userId/history', auth, tokenController.getTokenHistory);
router.post(
  '/users/:userId/:tokenId/revoke',
  auth,
  tokenController.revokeToken
);
router.post('/users/:userId/revoke-all', auth, tokenController.revokeAllTokens);

export default router;
