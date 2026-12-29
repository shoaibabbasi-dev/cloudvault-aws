import type { Request, Response, NextFunction } from 'express';
import * as folderService from '../services/folderService';
import { badRequest } from '../utils/errors';

function parseId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest('Invalid folder ID');
  }
  return id;
}

export async function listFolders(req: Request, res: Response, next: NextFunction) {
  try {
    const parentFolderId =
      typeof req.query.parentFolderId === 'string' ? req.query.parentFolderId : undefined;
    const folders = await folderService.listFolders(req.user!.id, parentFolderId);
    res.json({ folders });
  } catch (err) {
    next(err);
  }
}

export async function createFolder(req: Request, res: Response, next: NextFunction) {
  try {
    const folder = await folderService.createFolder(req.user!.id, req.body);
    res.status(201).json({ folder });
  } catch (err) {
    next(err);
  }
}

export async function updateFolder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const folder = await folderService.updateFolder(req.user!.id, id, req.body);
    res.json({ folder });
  } catch (err) {
    next(err);
  }
}

export async function deleteFolder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const result = await folderService.deleteFolder(req.user!.id, id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
