import { prisma } from '../db/prisma';
import { FILE_CATEGORY_BY_EXT } from '../config/constants';
import { env } from '../config/env';
import { getStorageService } from './storage';
import { serializeFile } from './fileService';
import { listUserActivity } from './activityService';

export async function getDashboardStats(userId: number) {
  const storage = getStorageService();

  const [user, activeFiles, trashedCount, folderCount, activeShareCount, recentActivity] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.file.findMany({
        where: { userId, status: 'READY', deletedAt: null },
        orderBy: { uploadedAt: 'desc' },
        include: { folder: { select: { folderName: true } } },
      }),
      prisma.file.count({
        where: { userId, status: 'READY', deletedAt: { not: null } },
      }),
      prisma.folder.count({ where: { userId } }),
      prisma.sharedFile.count({
        where: { ownerId: userId, isActive: true, expiresAt: { gt: new Date() } },
      }),
      listUserActivity(userId, 8),
    ]);

  const categoryTotals: Record<string, { count: number; bytes: number }> = {
    documents: { count: 0, bytes: 0 },
    spreadsheets: { count: 0, bytes: 0 },
    presentations: { count: 0, bytes: 0 },
    images: { count: 0, bytes: 0 },
    videos: { count: 0, bytes: 0 },
    archives: { count: 0, bytes: 0 },
    text: { count: 0, bytes: 0 },
  };

  for (const file of activeFiles) {
    const cat = FILE_CATEGORY_BY_EXT[file.fileType.toLowerCase()] || 'documents';
    categoryTotals[cat].count += 1;
    categoryTotals[cat].bytes += Number(file.fileSize);
  }

  const storageUsed = user ? Number(user.storageUsed) : 0;
  const storageQuota = user ? Number(user.storageQuota) : env.DEFAULT_STORAGE_QUOTA_MB * 1024 * 1024;
  const storageAvailable = Math.max(0, storageQuota - storageUsed);
  const usagePercent = storageQuota > 0 ? Math.min(100, (storageUsed / storageQuota) * 100) : 0;

  return {
    storage: {
      used: storageUsed,
      quota: storageQuota,
      available: storageAvailable,
      usagePercent: Number(usagePercent.toFixed(1)),
      provider: storage.provider,
      bucketLabel: storage.bucketLabel,
      maxUploadSizeMb: env.MAX_UPLOAD_SIZE_MB,
    },
    counts: {
      files: activeFiles.length,
      folders: folderCount,
      trashed: trashedCount,
      activeShares: activeShareCount,
    },
    categories: Object.entries(categoryTotals).map(([category, stats]) => ({
      category,
      count: stats.count,
      bytes: stats.bytes,
    })),
    recentFiles: activeFiles.slice(0, 6).map(serializeFile),
    recentActivity,
  };
}
