import { Router } from 'express';
import { getActivity } from '../controllers/dashboardController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, getActivity);

export default router;
