import { prisma } from '../db/prisma';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors';
import { sanitizeFolderName } from '../utils/fileValidation';
import { logActivity } from './activityService';

export async function listFolders(userId: number, parentFolderId?: string) {
  const where: { userId: number; parentFolderId?: number | null } = { userId };
  if (parentFolderId !== undefined && parentFolderId !== 'all') {
    if (parentFolderId === 'root' || parentFolderId === 'null') {
      where.parentFolderId = null;
    } else {
      const id = Number(parentFolderId);
      if (Number.isInteger(id) && id > 0) where.parentFolderId = id;
    }
  }

  const folders = await prisma.folder.findMany({
    where,
    orderBy: { folderName: 'asc' },
    include: {
      _count: {
        select: {
          files: { where: { deletedAt: null, status: 'READY' } },
          subfolders: true,
        },
      },
    },
  });

  return folders.map((f) => ({
    id: f.id,
    folderName: f.folderName,
    parentFolderId: f.parentFolderId,
    fileCount: f._count.files,
    subfolderCount: f._count.subfolders,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  }));
}

export async function createFolder(
  userId: number,
  input: { folderName: string; parentFolderId?: number | null },
) {
  const folderName = sanitizeFolderName(input.folderName);
  const parentId = input.parentFolderId ?? null;

  if (parentId !== null) {
    const parent = await prisma.folder.findUnique({ where: { id: parentId } });
    if (!parent) throw notFound('Parent folder not found');
    if (parent.userId !== userId) throw forbidden();
  }

  const duplicate = await prisma.folder.findFirst({
    where: {
      userId,
      parentFolderId: parentId,
      folderName: { equals: folderName, mode: 'insensitive' },
    },
  });
  if (duplicate) {
    throw conflict(`A folder named "${folderName}" already exists here`);
  }

  const folder = await prisma.folder.create({
    data: {
      userId,
      folderName,
      parentFolderId: parentId,
    },
  });

  await logActivity({
    userId,
    action: 'FOLDER_CREATED',
    description: `Created folder "${folder.folderName}"`,
  });

  return {
    id: folder.id,
    folderName: folder.folderName,
    parentFolderId: folder.parentFolderId,
    fileCount: 0,
    subfolderCount: 0,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  };
}

async function isDescendant(folderId: number, possibleAncestorId: number): Promise<boolean> {
  let currentId: number | null = folderId;
  const visited = new Set<number>();
  while (currentId !== null) {
    if (currentId === possibleAncestorId) return true;
    if (visited.has(currentId)) break;
    visited.add(currentId);
    const parentRow: { parentFolderId: number | null } | null = await prisma.folder.findUnique({
      where: { id: currentId },
      select: { parentFolderId: true },
    });
    currentId = parentRow?.parentFolderId ?? null;
  }
  return false;
}

export async function updateFolder(
  userId: number,
  folderId: number,
  input: { folderName?: string; parentFolderId?: number | null },
) {
  const folder = await prisma.folder.findUnique({ where: { id: folderId } });
  if (!folder) throw notFound('Folder not found');
  if (folder.userId !== userId) throw forbidden();

  const nextName =
    input.folderName !== undefined ? sanitizeFolderName(input.folderName) : folder.folderName;
  const nextParentId =
    input.parentFolderId !== undefined ? input.parentFolderId : folder.parentFolderId;

  if (nextParentId !== null) {
    if (nextParentId === folderId) {
      throw badRequest('A folder cannot be moved into itself');
    }
    const parent = await prisma.folder.findUnique({ where: { id: nextParentId } });
    if (!parent) throw notFound('Destination folder not found');
    if (parent.userId !== userId) throw forbidden();

    if (await isDescendant(nextParentId, folderId)) {
      throw badRequest('A folder cannot be moved inside one of its own subfolders');
    }
  }

  const duplicate = await prisma.folder.findFirst({
    where: {
      userId,
      parentFolderId: nextParentId,
      folderName: { equals: nextName, mode: 'insensitive' },
      id: { not: folderId },
    },
  });
  if (duplicate) {
    throw conflict(`A folder named "${nextName}" already exists in the destination`);
  }

  const updated = await prisma.folder.update({
    where: { id: folderId },
    data: {
      folderName: nextName,
      parentFolderId: nextParentId,
    },
  });

  if (nextName !== folder.folderName) {
    await logActivity({
      userId,
      action: 'FOLDER_RENAMED',
      description: `Renamed folder "${folder.folderName}" to "${updated.folderName}"`,
    });
  } else if (nextParentId !== folder.parentFolderId) {
    await logActivity({
      userId,
      action: 'FOLDER_MOVED',
      description: `Moved folder "${updated.folderName}"`,
    });
  }

  return {
    id: updated.id,
    folderName: updated.folderName,
    parentFolderId: updated.parentFolderId,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteFolder(userId: number, folderId: number) {
  const folder = await prisma.folder.findUnique({ where: { id: folderId } });
  if (!folder) throw notFound('Folder not found');
  if (folder.userId !== userId) throw forbidden();

  // Move files inside this folder back to root so users never accidentally lose data
  await prisma.file.updateMany({
    where: { userId, folderId },
    data: { folderId: null },
  });

  await prisma.folder.delete({ where: { id: folderId } });

  await logActivity({
    userId,
    action: 'FOLDER_DELETED',
    description: `Deleted folder "${folder.folderName}" (files moved to My Files)`,
  });

  return { deleted: true };
}
