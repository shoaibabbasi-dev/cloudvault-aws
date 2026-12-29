import { Router } from 'express';
import authRoutes from './authRoutes';
import fileRoutes from './fileRoutes';
import folderRoutes from './folderRoutes';
import shareRoutes from './shareRoutes';
import dashboardRoutes from './dashboardRoutes';
import activityRoutes from './activityRoutes';
import devStorageRoutes from './devStorageRoutes';
import { env } from '../config/env';
import { getStorageService } from '../services/storage';
import { prisma } from '../db/prisma';

const router = Router();

router.get('/health', async (_req, res) => {
  let dbStatus: 'connected' | 'error' = 'connected';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'error';
  }

  const storage = getStorageService();
  res.status(dbStatus === 'connected' ? 200 : 503).json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    service: 'cloudvault-backend',
    timestamp: new Date().toISOString(),
    database: dbStatus,
    storage: {
      provider: storage.provider,
      bucketLabel: storage.bucketLabel,
    },
    environment: env.NODE_ENV,
  });
});

router.use('/auth', authRoutes);
router.use('/files', fileRoutes);
router.use('/folders', folderRoutes);
router.use('/shares', shareRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/activity', activityRoutes);

if (env.STORAGE_PROVIDER === 'local') {
  router.use('/dev-storage', devStorageRoutes);
}

export default router;
