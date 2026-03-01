import express from 'express';
import {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import { auth } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(auth);

router.get('/', apiLimiter, getProjects);
router.post('/', apiLimiter, createProject);
router.get('/:id', apiLimiter, getProject);
router.put('/:id', apiLimiter, updateProject);
router.delete('/:id', apiLimiter, deleteProject);

export default router;
