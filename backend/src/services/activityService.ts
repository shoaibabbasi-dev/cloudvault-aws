import { prisma } from '../db/prisma';
import { logger } from '../utils/logger';

export type ActivityAction =
  | 'ACCOUNT_CREATED'
  | 'LOGIN'
  | 'PROFILE_UPDATED'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'FILE_UPLOADED'
  | 'FILE_DOWNLOADED'
  | 'FILE_RENAMED'
  | 'FILE_MOVED'
  | 'FILE_TRASHED'
  | 'FILE_RESTORED'
  | 'FILE_DELETED'
  | 'FOLDER_CREATED'
  | 'FOLDER_RENAMED'
  | 'FOLDER_MOVED'
  | 'FOLDER_DELETED'
  | 'SHARE_CREATED'
  | 'SHARE_REVOKED'
  | 'SHARE_ACCESSED';

export async function logActivity(params: {
  userId: number;
  action: ActivityAction;
  description: string;
  fileId?: number | null;
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        description: params.description.slice(0, 255),
        fileId: params.fileId ?? null,
      },
    });
  } catch (err) {
    // Activity logging should never break primary user actions
    logger.warn('Failed to write activity log', { err, action: params.action });
  }
}

export async function listUserActivity(userId: number, limit = 30) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const logs = await prisma.activityLog.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: safeLimit,
    include: {
      file: {
        select: {
          id: true,
          filename: true,
          fileType: true,
        },
      },
    },
  });

  return logs.map((log) => ({
    id: log.id,
    action: log.action,
    description: log.description,
    fileId: log.fileId,
    file: log.file,
    createdAt: log.createdAt.toISOString(),
  }));
}
