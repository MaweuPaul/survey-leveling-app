import express from 'express';

import { auth } from '../middleware/auth.js';
import { validationRules, validate } from '../middleware/validateRequest.js';
import { apiLimiter } from '../middleware/rateLimiter.js';
import instrumentController from '../controllers/instrumentsController.js';

const router = express.Router();

// Create a new instrument
router.post(
  '/',
  auth,
  validationRules.sanitizeInstrument,
  validate(validationRules.createInstrument),
  apiLimiter,
  instrumentController.createInstrument
);

// Get all instruments with optional filtering
router.get(
  '/',
  auth,
  validate(validationRules.getAllInstruments),
  apiLimiter,
  instrumentController.getAllInstruments
);

// Get instrument by ID
router.get(
  '/:id',
  auth,
  validate(validationRules.getInstrument),
  apiLimiter,
  instrumentController.getInstrumentById
);

// Update instrument
router.put(
  '/:id',
  auth,
  validationRules.sanitizeInstrument,
  validate(validationRules.updateInstrument),
  apiLimiter,
  instrumentController.updateInstrument
);

// Delete instrument
router.delete(
  '/:id',
  auth,
  validate(validationRules.deleteInstrument),
  apiLimiter,
  instrumentController.deleteInstrument
);

// Get calibration status summary
router.get(
  '/calibration/status',
  auth,
  apiLimiter,
  instrumentController.getCalibrationStatus
);

export default router;
