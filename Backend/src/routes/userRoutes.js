import express from 'express';
import { userController } from '../controllers/userController.js';
import { auth, refreshTokenAuth } from '../middleware/auth.js';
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
  refreshTokenAuth,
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

export default router;
