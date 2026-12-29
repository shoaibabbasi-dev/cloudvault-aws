import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:5173'),
  BACKEND_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required (PostgreSQL connection string)'),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  LOCAL_STORAGE_DIR: z.string().default('./.local-storage'),
  LOCAL_SIGNING_SECRET: z.string().default('dev-local-signing-secret-change-in-production'),

  AWS_REGION: z.string().default('us-east-1'),
  S3_BUCKET_NAME: z.string().optional().default(''),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  PRESIGNED_UPLOAD_EXPIRES_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  PRESIGNED_DOWNLOAD_EXPIRES_SECONDS: z.coerce.number().int().min(60).max(3600).default(300),

  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(500).default(50),
  DEFAULT_STORAGE_QUOTA_MB: z.coerce.number().int().min(10).max(100000).default(500),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  CLOUDWATCH_LOG_GROUP: z.string().default('/cloudvault/backend'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

if (env.STORAGE_PROVIDER === 's3' && !env.S3_BUCKET_NAME) {
  console.error('S3_BUCKET_NAME must be set when STORAGE_PROVIDER=s3');
  process.exit(1);
}

export const MAX_UPLOAD_SIZE_BYTES = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;
export const DEFAULT_STORAGE_QUOTA_BYTES = BigInt(env.DEFAULT_STORAGE_QUOTA_MB) * BigInt(1024 * 1024);
export const CORS_ORIGINS = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
