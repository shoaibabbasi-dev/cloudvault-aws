import path from 'path';
import { ALLOWED_EXTENSIONS, EXT_TO_CONFIG } from '../config/constants';
import { MAX_UPLOAD_SIZE_BYTES, env } from '../config/env';
import { badRequest, payloadTooLarge } from './errors';

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName).trim();
  const cleaned = base
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .slice(0, 200);
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw badRequest('Invalid filename');
  }
  return cleaned;
}

export function sanitizeFolderName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 120);
  if (!cleaned) {
    throw badRequest('Folder name cannot be empty');
  }
  return cleaned;
}

export function extractExtension(filename: string): string {
  const ext = path.extname(filename).toLowerCase().replace(/^\./, '');
  return ext;
}

export function validateUploadRequest(filename: string, mimeType: string, fileSize: number) {
  const safeName = sanitizeFilename(filename);
  const ext = extractExtension(safeName);

  if (!ext || !EXT_TO_CONFIG.has(ext)) {
    throw badRequest(
      `Unsupported file type ".${ext || 'unknown'}". Allowed types: ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}`,
    );
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    throw badRequest('File size must be a positive number');
  }

  if (fileSize > MAX_UPLOAD_SIZE_BYTES) {
    throw payloadTooLarge(`File exceeds maximum allowed size of ${env.MAX_UPLOAD_SIZE_MB} MB`);
  }

  const config = EXT_TO_CONFIG.get(ext)!;
  const normalizedMime = (mimeType || '').toLowerCase().split(';')[0].trim();

  // Some browsers send generic application/octet-stream for docx/zip/etc.
  const acceptedMime =
    normalizedMime && config.mimeTypes.includes(normalizedMime)
      ? normalizedMime
      : normalizedMime === '' || normalizedMime === 'application/octet-stream'
        ? config.mimeTypes[0]
        : null;

  if (!acceptedMime) {
    throw badRequest(
      `MIME type "${normalizedMime}" does not match ".${ext}" file format`,
    );
  }

  return {
    filename: safeName,
    extension: ext,
    mimeType: acceptedMime,
    category: config.category,
    previewable: config.previewable,
  };
}

export function buildContentDisposition(mode: 'attachment' | 'inline', filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename);
  return `${mode}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
