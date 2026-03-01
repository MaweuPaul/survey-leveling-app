import express from 'express';
import { traverseController } from '../controllers/traverseController.js';
import { auth } from '../middleware/auth.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(auth);

router.post('/', apiLimiter, traverseController.create);
router.post('/calculate', apiLimiter, traverseController.calculate);
router.get('/', apiLimiter, traverseController.getAll);
router.get('/:id', apiLimiter, traverseController.getOne);
router.put('/:id', apiLimiter, traverseController.update);
router.delete('/:id', traverseController.deleteOne);

export default router;
