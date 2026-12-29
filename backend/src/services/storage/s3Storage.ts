import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env';
import { buildContentDisposition } from '../../utils/fileValidation';
import { logger } from '../../utils/logger';
import type {
  PresignedDownloadResult,
  PresignedUploadResult,
  StorageService,
  StoredObjectInfo,
} from './types';

/**
 * Production AWS S3 Storage adapter using AWS SDK v3.
 *
 * Security notes:
 * - Never hardcode AWS keys. When running on EC2, leave AWS_ACCESS_KEY_ID /
 *   AWS_SECRET_ACCESS_KEY empty so the SDK uses the attached EC2 IAM Role.
 * - All objects are encrypted at rest via SSE-S3 (AES256).
 * - The bucket must stay completely private (Block Public Access enabled).
 */
export class S3StorageService implements StorageService {
  public readonly provider = 's3' as const;
  public readonly bucketLabel: string;
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
    this.bucket = env.S3_BUCKET_NAME;
    this.bucketLabel = `s3://${this.bucket} (${env.AWS_REGION})`;

    const hasExplicitKeys =
      Boolean(env.AWS_ACCESS_KEY_ID) && Boolean(env.AWS_SECRET_ACCESS_KEY);

    this.client = new S3Client({
      region: env.AWS_REGION,
      ...(hasExplicitKeys
        ? {
            credentials: {
              accessKeyId: env.AWS_ACCESS_KEY_ID,
              secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
            },
          }
        : {}),
    });

    logger.info('Initialized AWS S3 storage provider', {
      bucket: this.bucket,
      region: env.AWS_REGION,
      credentialSource: hasExplicitKeys ? 'env-keys' : 'iam-role-or-default-chain',
    });
  }

  async createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds: number;
  }): Promise<PresignedUploadResult> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: params.key,
      ContentType: params.contentType,
      ContentLength: params.contentLength,
      ServerSideEncryption: 'AES256',
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: params.expiresInSeconds,
    });

    return {
      uploadUrl,
      method: 'PUT',
      headers: {
        'Content-Type': params.contentType,
      },
      expiresInSeconds: params.expiresInSeconds,
      provider: 's3',
    };
  }

  async createPresignedDownloadUrl(params: {
    key: string;
    filename: string;
    disposition: 'attachment' | 'inline';
    contentType?: string;
    expiresInSeconds: number;
  }): Promise<PresignedDownloadResult> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: params.key,
      ResponseContentDisposition: buildContentDisposition(params.disposition, params.filename),
      ...(params.contentType ? { ResponseContentType: params.contentType } : {}),
    });

    const downloadUrl = await getSignedUrl(this.client, command, {
      expiresIn: params.expiresInSeconds,
    });

    return {
      downloadUrl,
      expiresInSeconds: params.expiresInSeconds,
      provider: 's3',
    };
  }

  async headObject(key: string): Promise<StoredObjectInfo> {
    try {
      const result = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      return {
        exists: true,
        contentLength: result.ContentLength,
        contentType: result.ContentType,
      };
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
        ?.httpStatusCode;
      if (status === 404) {
        return { exists: false };
      }
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async deleteObjects(keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    // AWS S3 DeleteObjects allows max 1000 keys per request
    for (let i = 0; i < keys.length; i += 1000) {
      const batch = keys.slice(i, i + 1000);
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: {
            Objects: batch.map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );
    }
  }
}
