import express from 'express';
import { traverseController } from '../controllers/traverseController.js';
import { auth } from '../middleware/auth';

const router = express.Router();
router.use(auth);

router.get('/', traverseController.getAll);
router.get('/:id', traverseController.getOne);
router.delete('/:id', traverseController.delete);
