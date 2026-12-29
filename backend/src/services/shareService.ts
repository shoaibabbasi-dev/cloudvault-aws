import { prisma } from '../db/prisma';
import { env } from '../config/env';
import { generateRandomToken, sha256Hex } from '../utils/crypto';
import { badRequest, forbidden, gone, notFound } from '../utils/errors';
import { getStorageService } from './storage';
import { logActivity } from './activityService';
import { EXT_TO_CONFIG } from '../config/constants';

export async function createShareLink(
  userId: number,
  input: {
    fileId: number;
    expiresInHours: number;
    recipientEmail?: string;
    label?: string;
  },
) {
  const file = await prisma.file.findUnique({ where: { id: input.fileId } });
  if (!file || file.status !== 'READY' || file.deletedAt) {
    throw notFound('File not found or currently in Trash');
  }
  if (file.userId !== userId) throw forbidden();

  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const tokenPrefix = rawToken.slice(0, 8);
  const expiresAt = new Date(Date.now() + input.expiresInHours * 60 * 60 * 1000);
  const recipientEmail = input.recipientEmail?.trim().toLowerCase() || null;

  const share = await prisma.sharedFile.create({
    data: {
      fileId: file.id,
      ownerId: userId,
      tokenHash,
      tokenPrefix,
      recipientEmail,
      label: input.label?.trim() || null,
      expiresAt,
      isActive: true,
    },
    include: {
      file: {
        select: {
          id: true,
          filename: true,
          fileType: true,
          fileSize: true,
        },
      },
    },
  });

  await logActivity({
    userId,
    action: 'SHARE_CREATED',
    description: recipientEmail
      ? `Shared "${file.filename}" with ${recipientEmail}`
      : `Created share link for "${file.filename}"`,
    fileId: file.id,
  });

  const shareUrl = `${env.APP_URL}/share/${rawToken}`;

  return {
    id: share.id,
    token: rawToken,
    tokenPrefix: share.tokenPrefix,
    shareUrl,
    fileId: share.fileId,
    filename: share.file.filename,
    fileType: share.file.fileType,
    fileSize: Number(share.file.fileSize),
    recipientEmail: share.recipientEmail,
    label: share.label,
    expiresAt: share.expiresAt.toISOString(),
    isActive: share.isActive,
    accessCount: share.accessCount,
    createdAt: share.createdAt.toISOString(),
  };
}

export async function listMyShares(userId: number, userEmail: string) {
  const [sharedByMe, sharedWithMe] = await Promise.all([
    prisma.sharedFile.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        file: {
          select: {
            id: true,
            filename: true,
            fileType: true,
            fileSize: true,
            deletedAt: true,
          },
        },
      },
    }),
    prisma.sharedFile.findMany({
      where: {
        recipientEmail: userEmail.toLowerCase(),
        ownerId: { not: userId },
        isActive: true,
        expiresAt: { gt: new Date() },
        file: { deletedAt: null, status: 'READY' },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        file: {
          select: {
            id: true,
            filename: true,
            fileType: true,
            fileSize: true,
            mimeType: true,
          },
        },
        owner: {
          select: { name: true, email: true },
        },
      },
    }),
  ]);

  const now = new Date();
  return {
    sharedByMe: sharedByMe.map((s) => ({
      id: s.id,
      fileId: s.fileId,
      filename: s.file.filename,
      fileType: s.file.fileType,
      fileSize: Number(s.file.fileSize),
      fileDeleted: Boolean(s.file.deletedAt),
      tokenPrefix: s.tokenPrefix,
      recipientEmail: s.recipientEmail,
      label: s.label,
      expiresAt: s.expiresAt.toISOString(),
      isActive: s.isActive,
      isExpired: s.expiresAt < now,
      accessCount: s.accessCount,
      lastAccessedAt: s.lastAccessedAt?.toISOString() ?? null,
      createdAt: s.createdAt.toISOString(),
    })),
    sharedWithMe: sharedWithMe.map((s) => ({
      id: s.id,
      fileId: s.fileId,
      filename: s.file.filename,
      fileType: s.file.fileType,
      fileSize: Number(s.file.fileSize),
      mimeType: s.file.mimeType,
      previewable: EXT_TO_CONFIG.get(s.file.fileType.toLowerCase())?.previewable ?? false,
      ownerName: s.owner.name,
      ownerEmail: s.owner.email,
      label: s.label,
      expiresAt: s.expiresAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

export async function getSharedWithMeDownloadUrl(
  recipientEmail: string,
  shareId: number,
  mode: 'download' | 'preview' = 'download',
) {
  const share = await prisma.sharedFile.findUnique({
    where: { id: shareId },
    include: { file: true },
  });

  if (!share) throw notFound('Shared file not found');
  if (share.recipientEmail?.toLowerCase() !== recipientEmail.toLowerCase()) {
    throw forbidden('You do not have access to this shared file');
  }
  if (!share.isActive) throw gone('This share has been revoked by the owner');
  if (share.expiresAt < new Date()) throw gone('This share link has expired');
  if (share.file.deletedAt || share.file.status !== 'READY') {
    throw gone('This file is no longer available');
  }

  const storage = getStorageService();
  const presigned = await storage.createPresignedDownloadUrl({
    key: share.file.s3Key,
    filename: share.file.filename,
    disposition: mode === 'preview' ? 'inline' : 'attachment',
    contentType: share.file.mimeType,
    expiresInSeconds: env.PRESIGNED_DOWNLOAD_EXPIRES_SECONDS,
  });

  await prisma.sharedFile.update({
    where: { id: share.id },
    data: {
      accessCount: { increment: 1 },
      lastAccessedAt: new Date(),
    },
  });

  return {
    filename: share.file.filename,
    fileType: share.file.fileType,
    mimeType: share.file.mimeType,
    fileSize: Number(share.file.fileSize),
    downloadUrl: presigned.downloadUrl,
    expiresInSeconds: presigned.expiresInSeconds,
    provider: presigned.provider,
  };
}

export async function accessSharedLink(rawToken: string, mode: 'preview' | 'download' = 'preview') {
  if (!rawToken || rawToken.length < 16) {
    throw badRequest('Invalid sharing token');
  }

  const tokenHash = sha256Hex(rawToken);
  const share = await prisma.sharedFile.findUnique({
    where: { tokenHash },
    include: {
      file: true,
      owner: { select: { name: true } },
    },
  });

  if (!share) {
    throw notFound('Sharing link not found');
  }
  if (!share.isActive) {
    throw gone('This sharing link has been revoked by the owner');
  }
  if (share.expiresAt < new Date()) {
    throw gone('This sharing link has expired');
  }
  if (share.file.deletedAt || share.file.status !== 'READY') {
    throw gone('This file is no longer available');
  }

  const storage = getStorageService();
  const presigned = await storage.createPresignedDownloadUrl({
    key: share.file.s3Key,
    filename: share.file.filename,
    disposition: mode === 'download' ? 'attachment' : 'inline',
    contentType: share.file.mimeType,
    expiresInSeconds: env.PRESIGNED_DOWNLOAD_EXPIRES_SECONDS,
  });

  const downloadPresigned = await storage.createPresignedDownloadUrl({
    key: share.file.s3Key,
    filename: share.file.filename,
    disposition: 'attachment',
    contentType: share.file.mimeType,
    expiresInSeconds: env.PRESIGNED_DOWNLOAD_EXPIRES_SECONDS,
  });

  await prisma.sharedFile.update({
    where: { id: share.id },
    data: {
      accessCount: { increment: 1 },
      lastAccessedAt: new Date(),
    },
  });

  await logActivity({
    userId: share.ownerId,
    action: 'SHARE_ACCESSED',
    description: `Shared link for "${share.file.filename}" was accessed`,
    fileId: share.fileId,
  });

  return {
    filename: share.file.filename,
    fileType: share.file.fileType,
    mimeType: share.file.mimeType,
    fileSize: Number(share.file.fileSize),
    previewable: EXT_TO_CONFIG.get(share.file.fileType.toLowerCase())?.previewable ?? false,
    ownerName: share.owner.name,
    label: share.label,
    expiresAt: share.expiresAt.toISOString(),
    readOnly: true,
    previewUrl: presigned.downloadUrl,
    downloadUrl: downloadPresigned.downloadUrl,
    provider: presigned.provider,
  };
}

export async function revokeShareLink(userId: number, shareId: number) {
  const share = await prisma.sharedFile.findUnique({
    where: { id: shareId },
    include: { file: { select: { filename: true } } },
  });

  if (!share) throw notFound('Sharing link not found');
  if (share.ownerId !== userId) throw forbidden();

  await prisma.sharedFile.update({
    where: { id: shareId },
    data: { isActive: false },
  });

  await logActivity({
    userId,
    action: 'SHARE_REVOKED',
    description: `Revoked sharing link for "${share.file.filename}"`,
    fileId: share.fileId,
  });

  return { revoked: true };
}
