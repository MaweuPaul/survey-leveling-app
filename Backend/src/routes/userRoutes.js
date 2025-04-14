import express from 'express';
import { userController } from '../controllers/userController.js';
import { auth } from '../middleware/auth.js';
import { validationRules, validate } from '../middleware/validateRequest.js';
import {
  loginLimiter,
  apiLimiter,
  logoutLimiter,
} from '../middleware/rateLimiter.js';

const router = express.Router();

router.post(
  '/register',
  validate(validationRules.register),
  apiLimiter,
  userController.register
);

router.post(
  '/login',
  validate(validationRules.login),
  loginLimiter,
  userController.login
);

router.post(
  '/refresh-token',
  validate(validationRules.refreshToken),
  apiLimiter,
  userController.refreshToken
);
router.post(
  '/logout',
  auth,
  validate(validationRules.logout),
  userController.logout
);
router.get('/profile', auth, userController.getProfile);
router.put(
  '/profile',
  auth,
  validate(validationRules.updateProfile),
  userController.updateProfile
);

router.post('/logout-all', logoutLimiter, auth, userController.logoutAll);

// Password reset routes
router.post(
  '/forgot-password',
  validate(validationRules.forgotPassword),
  apiLimiter,
  userController.forgotPassword
);

router.post(
  '/reset-password',
  validate(validationRules.resetPassword),
  apiLimiter,
  userController.resetPassword
);

export default router;
