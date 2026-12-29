export type StorageProviderKind = 's3' | 'local';

export interface PresignedUploadResult {
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresInSeconds: number;
  provider: StorageProviderKind;
}

export interface PresignedDownloadResult {
  downloadUrl: string;
  expiresInSeconds: number;
  provider: StorageProviderKind;
}

export interface StoredObjectInfo {
  exists: boolean;
  contentLength?: number;
  contentType?: string;
}

export interface StorageService {
  readonly provider: StorageProviderKind;
  readonly bucketLabel: string;
  createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds: number;
  }): Promise<PresignedUploadResult>;
  createPresignedDownloadUrl(params: {
    key: string;
    filename: string;
    disposition: 'attachment' | 'inline';
    contentType?: string;
    expiresInSeconds: number;
  }): Promise<PresignedDownloadResult>;
  headObject(key: string): Promise<StoredObjectInfo>;
  deleteObject(key: string): Promise<void>;
  deleteObjects(keys: string[]): Promise<void>;
}
