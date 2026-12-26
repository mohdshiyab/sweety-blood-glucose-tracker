import { Router } from 'express';
import {
  createReading,
  deleteReading,
  getReading,
  listReadings,
  updateReading,
} from '../controllers/readingsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listReadings);
router.post('/', createReading);
router.get('/:id', getReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;
