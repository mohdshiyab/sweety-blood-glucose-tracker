import { Router } from 'express';
import { getReports } from '../controllers/reportsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', getReports);

export default router;
