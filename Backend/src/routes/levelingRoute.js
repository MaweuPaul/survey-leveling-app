import express from 'express';
import { auth } from '../middleware/auth.js';
import {
  createSurvey,
  getAllSurveys,
  getSurveyById,
  updateSurvey,
  deleteSurvey,
} from '../controllers/levelingSurveyController.js';
import { validate, validationRules } from '../middleware/validateRequest.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post(
  '/create',
  auth,

  validate(validationRules.createLevel),
  createSurvey
);

router.get('/list', auth, apiLimiter, getAllSurveys);
router.get('/:id', auth, apiLimiter, getSurveyById);

router.put('/:id', auth, validate(validationRules.updateSurvey), updateSurvey);

router.delete('/:id', auth, deleteSurvey);

export default router;
