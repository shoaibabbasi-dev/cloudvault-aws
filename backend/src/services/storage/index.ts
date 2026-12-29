import { env } from '../../config/env';
import { LocalDevStorageService } from './localStorage';
import { S3StorageService } from './s3Storage';
import type { StorageService } from './types';

let storageInstance: StorageService | null = null;
let localInstance: LocalDevStorageService | null = null;

export function getStorageService(): StorageService {
  if (!storageInstance) {
    if (env.STORAGE_PROVIDER === 's3') {
      storageInstance = new S3StorageService();
    } else {
      localInstance = new LocalDevStorageService();
      storageInstance = localInstance;
    }
  }
  return storageInstance;
}

export function getLocalStorageService(): LocalDevStorageService | null {
  if (env.STORAGE_PROVIDER !== 'local') return null;
  if (!localInstance) {
    getStorageService();
  }
  return localInstance;
}

export type { StorageService, StorageProviderKind } from './types';
