import type { Request, Response, NextFunction } from 'express';
import * as fileService from '../services/fileService';
import { badRequest } from '../utils/errors';

function parseId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest('Invalid resource ID');
  }
  return id;
}

export async function listFiles(req: Request, res: Response, next: NextFunction) {
  try {
    const { search, type, folderId, sort, order, trashed, limit } = req.query;
    const files = await fileService.listFiles(req.user!.id, {
      search: typeof search === 'string' ? search : undefined,
      type: typeof type === 'string' ? type : undefined,
      folderId: typeof folderId === 'string' ? folderId : undefined,
      sort: sort === 'name' || sort === 'size' || sort === 'date' ? sort : 'date',
      order: order === 'asc' || order === 'desc' ? order : 'desc',
      trashed: trashed === 'true',
      limit: typeof limit === 'string' ? Number(limit) : undefined,
    });
    res.json({ files });
  } catch (err) {
    next(err);
  }
}

export async function requestUploadUrl(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await fileService.createUploadUrl(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function confirmUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const file = await fileService.confirmUpload(req.user!.id, req.body.fileId);
    res.json({ file });
  } catch (err) {
    next(err);
  }
}

export async function getDownloadUrl(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const mode = req.query.mode === 'preview' ? 'preview' : 'download';
    const result = await fileService.getDownloadUrl(req.user!.id, id, mode);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateFile(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const file = await fileService.updateFile(req.user!.id, id, req.body);
    res.json({ file });
  } catch (err) {
    next(err);
  }
}

export async function deleteFile(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const permanent = req.query.permanent === 'true';
    const result = await fileService.deleteFile(req.user!.id, id, permanent);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function restoreFile(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const file = await fileService.restoreFile(req.user!.id, id);
    res.json({ file });
  } catch (err) {
    next(err);
  }
}

export async function emptyTrash(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await fileService.emptyTrash(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
