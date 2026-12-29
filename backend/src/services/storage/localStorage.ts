import fs from 'fs/promises';
import path from 'path';
import { env } from '../../config/env';
import { hmacSign, safeEqual } from '../../utils/crypto';
import { logger } from '../../utils/logger';
import type {
  PresignedDownloadResult,
  PresignedUploadResult,
  StorageService,
  StoredObjectInfo,
} from './types';

/**
 * Local development storage adapter.
 *
 * Clearly labeled as "local" dev mode — never silently claims to be AWS S3.
 * Uses HMAC-signed short-lived upload/download URLs matching the exact contract
 * of S3 presigned URLs so the browser workflow is identical when switching to S3.
 */
export class LocalDevStorageService implements StorageService {
  public readonly provider = 'local' as const;
  public readonly bucketLabel: string;
  public readonly rootDir: string;

  constructor() {
    this.rootDir = path.resolve(env.LOCAL_STORAGE_DIR);
    this.bucketLabel = `local-dev://${path.basename(this.rootDir)}`;
    logger.warn(
      'Running with LOCAL DEV storage adapter (not AWS S3). Set STORAGE_PROVIDER=s3 for real AWS S3 storage.',
      { rootDir: this.rootDir },
    );
  }

  public resolveSafePath(key: string): string {
    const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
    const target = path.resolve(this.rootDir, normalized);
    if (!target.startsWith(this.rootDir + path.sep)) {
      throw new Error('Invalid object key path');
    }
    return target;
  }

  public signRequest(method: 'PUT' | 'GET', key: string, expiresAtUnix: number): string {
    const payload = `${method}:${key}:${expiresAtUnix}`;
    return hmacSign(payload, env.LOCAL_SIGNING_SECRET);
  }

  public verifyRequest(
    method: 'PUT' | 'GET',
    key: string,
    expiresAtUnix: number,
    signature: string,
  ): boolean {
    if (!Number.isFinite(expiresAtUnix) || expiresAtUnix < Math.floor(Date.now() / 1000)) {
      return false;
    }
    const expected = this.signRequest(method, key, expiresAtUnix);
    return safeEqual(expected, signature);
  }

  async createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds: number;
  }): Promise<PresignedUploadResult> {
    const exp = Math.floor(Date.now() / 1000) + params.expiresInSeconds;
    const sig = this.signRequest('PUT', params.key, exp);
    const query = new URLSearchParams({
      key: params.key,
      exp: String(exp),
      sig,
      contentType: params.contentType,
      maxSize: String(params.contentLength),
    });

    return {
      uploadUrl: `${env.BACKEND_PUBLIC_URL}/api/dev-storage/upload?${query.toString()}`,
      method: 'PUT',
      headers: {
        'Content-Type': params.contentType,
      },
      expiresInSeconds: params.expiresInSeconds,
      provider: 'local',
    };
  }

  async createPresignedDownloadUrl(params: {
    key: string;
    filename: string;
    disposition: 'attachment' | 'inline';
    contentType?: string;
    expiresInSeconds: number;
  }): Promise<PresignedDownloadResult> {
    const exp = Math.floor(Date.now() / 1000) + params.expiresInSeconds;
    const sig = this.signRequest('GET', params.key, exp);
    const query = new URLSearchParams({
      key: params.key,
      exp: String(exp),
      sig,
      filename: params.filename,
      disposition: params.disposition,
      ...(params.contentType ? { contentType: params.contentType } : {}),
    });

    return {
      downloadUrl: `${env.BACKEND_PUBLIC_URL}/api/dev-storage/download?${query.toString()}`,
      expiresInSeconds: params.expiresInSeconds,
      provider: 'local',
    };
  }

  async headObject(key: string): Promise<StoredObjectInfo> {
    try {
      const target = this.resolveSafePath(key);
      const stat = await fs.stat(target);
      return {
        exists: stat.isFile(),
        contentLength: stat.size,
      };
    } catch {
      return { exists: false };
    }
  }

  async deleteObject(key: string): Promise<void> {
    try {
      const target = this.resolveSafePath(key);
      await fs.unlink(target);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') {
        throw err;
      }
    }
  }

  async deleteObjects(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.deleteObject(key)));
  }
}
