import express from 'express';
import { auth } from '../middleware/auth.js';
import {
  createSurvey,
  getSurveys,
  getSurveyById,
  updateSurvey,
  deleteSurvey,
} from '../controllers/surveyController.js';
import { validate, validationRules } from '../middleware/validateRequest.js';

const router = express.Router();

router.post(
  '/create',
  auth,
  validate(validationRules.createLevel),
  createSurvey
);

router.get('/list', auth, getSurveys);
router.get('/:id', auth, getSurveyById);

router.put('/:id', auth, validate(validationRules.updateSurvey), updateSurvey);

router.delete('/:id', auth, deleteSurvey);

export default router;
