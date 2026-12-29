import { Router } from 'express';
import { getStats } from '../controllers/dashboardController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/stats', requireAuth, getStats);

export default router;
