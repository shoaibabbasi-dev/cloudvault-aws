import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import { getLocalStorageService } from '../services/storage';
import { CORS_ORIGINS, MAX_UPLOAD_SIZE_BYTES } from '../config/env';
import { buildContentDisposition } from '../utils/fileValidation';
import { forbidden, notFound, payloadTooLarge, badRequest } from '../utils/errors';

/**
 * Local dev endpoints that emulate S3 presigned PUT/GET URLs when STORAGE_PROVIDER=local.
 * Disabled automatically when STORAGE_PROVIDER=s3.
 */
export async function handleLocalUpload(req: Request, res: Response, next: NextFunction) {
  try {
    const storage = getLocalStorageService();
    if (!storage) throw notFound('Local dev storage endpoint is disabled in S3 mode');

    const key = String(req.query.key || '');
    const exp = Number(req.query.exp || 0);
    const sig = String(req.query.sig || '');
    const maxSize = Math.min(
      Number(req.query.maxSize || MAX_UPLOAD_SIZE_BYTES),
      MAX_UPLOAD_SIZE_BYTES,
    );

    if (!key || !sig || !storage.verifyRequest('PUT', key, exp, sig)) {
      throw forbidden('Invalid or expired upload signature');
    }

    const contentLength = Number(req.headers['content-length'] || 0);
    if (contentLength > maxSize) {
      throw payloadTooLarge('Upload exceeds authorized file size');
    }

    const targetPath = storage.resolveSafePath(key);
    await fsp.mkdir(path.dirname(targetPath), { recursive: true });

    let written = 0;
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: Buffer) => {
        written += chunk.length;
        if (written > maxSize) {
          req.destroy();
          reject(payloadTooLarge('Upload exceeds authorized file size'));
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve());
      req.on('error', (err) => reject(err));
    });

    if (written === 0) {
      throw badRequest('Empty file upload rejected');
    }

    await fsp.writeFile(targetPath, Buffer.concat(chunks));
    res.status(200).json({ ok: true, key, size: written, provider: 'local' });
  } catch (err) {
    next(err);
  }
}

export async function handleLocalDownload(req: Request, res: Response, next: NextFunction) {
  try {
    const storage = getLocalStorageService();
    if (!storage) throw notFound('Local dev storage endpoint is disabled in S3 mode');

    const key = String(req.query.key || '');
    const exp = Number(req.query.exp || 0);
    const sig = String(req.query.sig || '');
    const filename = String(req.query.filename || path.basename(key));
    const disposition = req.query.disposition === 'inline' ? 'inline' : 'attachment';
    const contentType = String(req.query.contentType || 'application/octet-stream');

    if (!key || !sig || !storage.verifyRequest('GET', key, exp, sig)) {
      throw forbidden('Invalid or expired download signature');
    }

    const targetPath = storage.resolveSafePath(key);
    let stat: fs.Stats;
    try {
      stat = await fsp.stat(targetPath);
      if (!stat.isFile()) throw new Error('Not a file');
    } catch {
      throw notFound('Stored file not found');
    }

    const totalSize = stat.size;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', buildContentDisposition(disposition, filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Accept-Ranges', 'bytes');

    // Allow the frontend origin to embed PDFs/images/videos in preview iframes
    res.removeHeader('X-Frame-Options');
    res.setHeader(
      'Content-Security-Policy',
      `frame-ancestors 'self' ${CORS_ORIGINS.join(' ')}`,
    );

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;

      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }

      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));

      const stream = fs.createReadStream(targetPath, { start, end });
      stream.on('error', next);
      stream.pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(totalSize));
    const stream = fs.createReadStream(targetPath);
    stream.on('error', next);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}
