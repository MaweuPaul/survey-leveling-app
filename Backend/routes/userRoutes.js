import express from 'express';
import { userController } from '../controllers/userController.js';
import { auth, refreshTokenAuth } from '../middleware/auth.js';
import { validationRules, validate } from '../middleware/validateRequest.js';
import { loginLimiter, apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post(
  '/register',
  validationRules.register,
  validate,
  apiLimiter,
  userController.register
);

router.post(
  '/login',
  validationRules.login,
  validate,
  loginLimiter,
  userController.login
);

router.post(
  '/refresh-token',
  validationRules.refreshToken,
  validate,
  refreshTokenAuth,
  apiLimiter,
  userController.refreshToken
);
router.post('/logout', auth, validationRules.logout, userController.logout);
router.get('/profile', auth, userController.getProfile);
router.put(
  '/profile',
  auth,
  validationRules.updateProfile,
  validate,
  userController.updateProfile
);

export default router;
