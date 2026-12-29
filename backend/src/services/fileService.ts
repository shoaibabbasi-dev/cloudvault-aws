import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import { EXT_TO_CONFIG, FILE_CATEGORY_BY_EXT } from '../config/constants';
import { buildObjectKey } from '../utils/crypto';
import { badRequest, forbidden, notFound, payloadTooLarge } from '../utils/errors';
import { sanitizeFilename, validateUploadRequest } from '../utils/fileValidation';
import { getStorageService } from './storage';
import { logActivity } from './activityService';

export interface FileDTO {
  id: number;
  filename: string;
  s3Key: string;
  fileType: string;
  category: string;
  mimeType: string;
  fileSize: number;
  folderId: number | null;
  folderName: string | null;
  previewable: boolean;
  deletedAt: string | null;
  uploadedAt: string;
  updatedAt: string;
}

export function serializeFile(file: {
  id: number;
  filename: string;
  s3Key: string;
  fileType: string;
  mimeType: string;
  fileSize: bigint;
  folderId: number | null;
  deletedAt: Date | null;
  uploadedAt: Date;
  updatedAt: Date;
  folder?: { folderName: string } | null;
}): FileDTO {
  const cfg = EXT_TO_CONFIG.get(file.fileType.toLowerCase());
  return {
    id: file.id,
    filename: file.filename,
    s3Key: file.s3Key,
    fileType: file.fileType,
    category: FILE_CATEGORY_BY_EXT[file.fileType.toLowerCase()] || 'documents',
    mimeType: file.mimeType,
    fileSize: Number(file.fileSize),
    folderId: file.folderId,
    folderName: file.folder?.folderName ?? null,
    previewable: cfg?.previewable ?? false,
    deletedAt: file.deletedAt ? file.deletedAt.toISOString() : null,
    uploadedAt: file.uploadedAt.toISOString(),
    updatedAt: file.updatedAt.toISOString(),
  };
}

export async function recalculateUserStorage(userId: number): Promise<bigint> {
  const agg = await prisma.file.aggregate({
    where: { userId, status: 'READY' },
    _sum: { fileSize: true },
  });
  const total = agg._sum.fileSize ?? BigInt(0);
  await prisma.user.update({
    where: { id: userId },
    data: { storageUsed: total },
  });
  return total;
}

async function ensureFolderOwnership(userId: number, folderId: number | null | undefined) {
  if (folderId === null || folderId === undefined) return;
  const folder = await prisma.folder.findUnique({ where: { id: folderId } });
  if (!folder) throw notFound('Target folder not found');
  if (folder.userId !== userId) throw forbidden();
}

export async function listFiles(
  userId: number,
  params: {
    search?: string;
    type?: string;
    folderId?: string;
    sort?: 'name' | 'size' | 'date';
    order?: 'asc' | 'desc';
    trashed?: boolean;
    limit?: number;
  },
) {
  const where: Prisma.FileWhereInput = {
    userId,
    status: 'READY',
    deletedAt: params.trashed ? { not: null } : null,
  };

  if (params.search?.trim()) {
    where.filename = {
      contains: params.search.trim(),
      mode: 'insensitive',
    };
  }

  if (params.type && params.type !== 'all') {
    const category = params.type.toLowerCase();
    const matchingExts = Object.entries(FILE_CATEGORY_BY_EXT)
      .filter(([, cat]) => cat === category)
      .map(([ext]) => ext);

    if (matchingExts.length > 0) {
      where.fileType = { in: matchingExts };
    } else {
      where.fileType = category;
    }
  }

  if (!params.trashed && params.folderId !== undefined) {
    if (params.folderId === 'root' || params.folderId === 'null') {
      where.folderId = null;
    } else if (params.folderId !== 'all') {
      const parsedId = Number(params.folderId);
      if (Number.isInteger(parsedId) && parsedId > 0) {
        await ensureFolderOwnership(userId, parsedId);
        where.folderId = parsedId;
      }
    }
  }

  const orderDir: Prisma.SortOrder = params.order === 'asc' ? 'asc' : 'desc';
  let orderBy: Prisma.FileOrderByWithRelationInput = { uploadedAt: orderDir };
  if (params.sort === 'name') orderBy = { filename: orderDir };
  if (params.sort === 'size') orderBy = { fileSize: orderDir };
  if (params.sort === 'date') orderBy = { uploadedAt: orderDir };

  const files = await prisma.file.findMany({
    where,
    orderBy,
    ...(params.limit ? { take: Math.min(params.limit, 100) } : {}),
    include: {
      folder: {
        select: { folderName: true },
      },
    },
  });

  return files.map(serializeFile);
}

export async function createUploadUrl(
  userId: number,
  input: {
    filename: string;
    mimeType: string;
    fileSize: number;
    folderId?: number | null;
  },
) {
  const validated = validateUploadRequest(input.filename, input.mimeType, input.fileSize);
  await ensureFolderOwnership(userId, input.folderId);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('User not found');

  const projected = user.storageUsed + BigInt(input.fileSize);
  if (projected > user.storageQuota) {
    throw payloadTooLarge(
      'Not enough available storage quota for this file. Delete unused files or empty Trash.',
    );
  }

  const s3Key = buildObjectKey(userId, validated.extension);
  const storage = getStorageService();

  const fileRecord = await prisma.file.create({
    data: {
      userId,
      filename: validated.filename,
      s3Key,
      fileType: validated.extension,
      mimeType: validated.mimeType,
      fileSize: BigInt(input.fileSize),
      folderId: input.folderId ?? null,
      status: 'PENDING',
    },
  });

  const presigned = await storage.createPresignedUploadUrl({
    key: s3Key,
    contentType: validated.mimeType,
    contentLength: input.fileSize,
    expiresInSeconds: env.PRESIGNED_UPLOAD_EXPIRES_SECONDS,
  });

  return {
    fileId: fileRecord.id,
    s3Key,
    uploadUrl: presigned.uploadUrl,
    method: presigned.method,
    headers: presigned.headers,
    expiresInSeconds: presigned.expiresInSeconds,
    provider: presigned.provider,
    bucketLabel: storage.bucketLabel,
  };
}

export async function confirmUpload(userId: number, fileId: number) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) throw notFound('File upload record not found');
  if (file.userId !== userId) throw forbidden();

  if (file.status === 'READY') {
    const existing = await prisma.file.findUnique({
      where: { id: fileId },
      include: { folder: { select: { folderName: true } } },
    });
    return serializeFile(existing!);
  }

  const storage = getStorageService();
  const objInfo = await storage.headObject(file.s3Key);
  if (!objInfo.exists) {
    throw badRequest('Uploaded object was not found in cloud storage. Please retry upload.');
  }

  const actualSize =
    objInfo.contentLength && objInfo.contentLength > 0
      ? BigInt(objInfo.contentLength)
      : file.fileSize;

  const updated = await prisma.file.update({
    where: { id: fileId },
    data: {
      status: 'READY',
      fileSize: actualSize,
      uploadedAt: new Date(),
    },
    include: { folder: { select: { folderName: true } } },
  });

  await recalculateUserStorage(userId);

  await logActivity({
    userId,
    action: 'FILE_UPLOADED',
    description: `Uploaded "${updated.filename}"`,
    fileId: updated.id,
  });

  return serializeFile(updated);
}

export async function getDownloadUrl(
  userId: number,
  fileId: number,
  mode: 'download' | 'preview' = 'download',
) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file || file.status !== 'READY') throw notFound('File not found');
  if (file.userId !== userId) throw forbidden();
  if (file.deletedAt) throw badRequest('Restore this file from Trash before downloading it');

  const storage = getStorageService();
  const presigned = await storage.createPresignedDownloadUrl({
    key: file.s3Key,
    filename: file.filename,
    disposition: mode === 'preview' ? 'inline' : 'attachment',
    contentType: file.mimeType,
    expiresInSeconds: env.PRESIGNED_DOWNLOAD_EXPIRES_SECONDS,
  });

  if (mode === 'download') {
    await logActivity({
      userId,
      action: 'FILE_DOWNLOADED',
      description: `Downloaded "${file.filename}"`,
      fileId: file.id,
    });
  }

  return {
    file: serializeFile(file),
    downloadUrl: presigned.downloadUrl,
    expiresInSeconds: presigned.expiresInSeconds,
    provider: presigned.provider,
  };
}

export async function updateFile(
  userId: number,
  fileId: number,
  input: { filename?: string; folderId?: number | null },
) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file || file.status !== 'READY') throw notFound('File not found');
  if (file.userId !== userId) throw forbidden();

  const data: Prisma.FileUpdateInput = {};
  let renamed = false;
  let moved = false;

  if (input.filename !== undefined) {
    const safeName = sanitizeFilename(input.filename);
    // Preserve original extension if user omitted it during rename
    const origExt = `.${file.fileType}`;
    data.filename = safeName.toLowerCase().endsWith(origExt.toLowerCase())
      ? safeName
      : `${safeName}${origExt}`;
    renamed = data.filename !== file.filename;
  }

  if (input.folderId !== undefined) {
    await ensureFolderOwnership(userId, input.folderId);
    data.folder = input.folderId === null ? { disconnect: true } : { connect: { id: input.folderId } };
    moved = input.folderId !== file.folderId;
  }

  const updated = await prisma.file.update({
    where: { id: fileId },
    data,
    include: { folder: { select: { folderName: true } } },
  });

  if (renamed) {
    await logActivity({
      userId,
      action: 'FILE_RENAMED',
      description: `Renamed "${file.filename}" to "${updated.filename}"`,
      fileId: updated.id,
    });
  }
  if (moved) {
    await logActivity({
      userId,
      action: 'FILE_MOVED',
      description: `Moved "${updated.filename}" to ${updated.folder?.folderName || 'My Files (root)'}`,
      fileId: updated.id,
    });
  }

  return serializeFile(updated);
}

export async function deleteFile(userId: number, fileId: number, permanent = false) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) throw notFound('File not found');
  if (file.userId !== userId) throw forbidden();

  if (!permanent && !file.deletedAt) {
    const trashed = await prisma.file.update({
      where: { id: fileId },
      data: { deletedAt: new Date() },
      include: { folder: { select: { folderName: true } } },
    });

    // Deactivate sharing links while file is in Trash
    await prisma.sharedFile.updateMany({
      where: { fileId },
      data: { isActive: false },
    });

    await logActivity({
      userId,
      action: 'FILE_TRASHED',
      description: `Moved "${file.filename}" to Trash`,
      fileId: file.id,
    });

    return { deleted: true, permanent: false, file: serializeFile(trashed) };
  }

  // Permanent deletion: remove actual object from S3 / local storage first
  const storage = getStorageService();
  await storage.deleteObject(file.s3Key);

  await logActivity({
    userId,
    action: 'FILE_DELETED',
    description: `Permanently deleted "${file.filename}"`,
    fileId: null,
  });

  await prisma.file.delete({ where: { id: fileId } });
  await recalculateUserStorage(userId);

  return { deleted: true, permanent: true };
}

export async function restoreFile(userId: number, fileId: number) {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file) throw notFound('File not found');
  if (file.userId !== userId) throw forbidden();

  const restored = await prisma.file.update({
    where: { id: fileId },
    data: { deletedAt: null },
    include: { folder: { select: { folderName: true } } },
  });

  await logActivity({
    userId,
    action: 'FILE_RESTORED',
    description: `Restored "${restored.filename}" from Trash`,
    fileId: restored.id,
  });

  return serializeFile(restored);
}

export async function emptyTrash(userId: number) {
  const trashedFiles = await prisma.file.findMany({
    where: { userId, deletedAt: { not: null } },
    select: { id: true, s3Key: true },
  });

  if (trashedFiles.length === 0) {
    return { deletedCount: 0 };
  }

  const storage = getStorageService();
  await storage.deleteObjects(trashedFiles.map((f) => f.s3Key));

  await prisma.file.deleteMany({
    where: { id: { in: trashedFiles.map((f) => f.id) } },
  });

  await recalculateUserStorage(userId);

  await logActivity({
    userId,
    action: 'FILE_DELETED',
    description: `Emptied Trash (${trashedFiles.length} file${trashedFiles.length === 1 ? '' : 's'} removed)`,
  });

  return { deletedCount: trashedFiles.length };
}
