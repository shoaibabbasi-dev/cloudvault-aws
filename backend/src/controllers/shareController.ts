import type { Request, Response, NextFunction } from 'express';
import * as shareService from '../services/shareService';
import { badRequest } from '../utils/errors';

function parseId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest('Invalid share ID');
  }
  return id;
}

export async function listShares(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await shareService.listMyShares(req.user!.id, req.user!.email);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createShare(req: Request, res: Response, next: NextFunction) {
  try {
    const share = await shareService.createShareLink(req.user!.id, req.body);
    res.status(201).json({ share });
  } catch (err) {
    next(err);
  }
}

export async function accessShared(req: Request, res: Response, next: NextFunction) {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const mode = req.query.mode === 'download' ? 'download' : 'preview';
    const result = await shareService.accessSharedLink(token, mode);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getSharedWithMeFile(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const mode = req.query.mode === 'preview' ? 'preview' : 'download';
    const result = await shareService.getSharedWithMeDownloadUrl(req.user!.email, id, mode);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function revokeShare(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const result = await shareService.revokeShareLink(req.user!.id, id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
