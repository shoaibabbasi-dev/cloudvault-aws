import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import {
  sanitizeFilename,
  sanitizeFolderName,
  validateUploadRequest,
  buildContentDisposition,
} from '../src/utils/fileValidation';
import { buildObjectKey, generateRandomToken, sha256Hex, safeEqual } from '../src/utils/crypto';
import { signAuthToken, verifyAuthToken } from '../src/utils/jwt';
import { LocalDevStorageService } from '../src/services/storage/localStorage';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://cloudvault:cloudvault_dev_password@localhost:5432/cloudvault';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-at-least-32-chars-long';
process.env.STORAGE_PROVIDER = 'local';

describe('CloudVault File Validation', () => {
  it('accepts valid supported file types', () => {
    const pdf = validateUploadRequest('assignment.pdf', 'application/pdf', 1024 * 200);
    expect(pdf.extension).toBe('pdf');
    expect(pdf.category).toBe('documents');
    expect(pdf.previewable).toBe(true);

    const docx = validateUploadRequest(
      'notes.docx',
      'application/octet-stream',
      5000,
    );
    expect(docx.extension).toBe('docx');
    expect(docx.mimeType).toContain('wordprocessingml');
  });

  it('rejects unsupported file extensions', () => {
    expect(() => validateUploadRequest('malware.exe', 'application/octet-stream', 1024)).toThrow(
      /Unsupported file type/,
    );
  });

  it('rejects mismatched MIME types', () => {
    expect(() => validateUploadRequest('fake.pdf', 'image/png', 1024)).toThrow(/MIME type/);
  });

  it('rejects oversized uploads (> 50 MB)', () => {
    const sixtyMb = 60 * 1024 * 1024;
    expect(() => validateUploadRequest('huge.mp4', 'video/mp4', sixtyMb)).toThrow(/maximum allowed/);
  });

  it('sanitizes dangerous path characters from filenames and folders', () => {
    expect(sanitizeFilename('../../secret/report?.pdf')).toBe('report_.pdf');
    expect(sanitizeFolderName('  Lab <1>: AWS  ')).toBe('Lab 1 AWS');
  });

  it('builds safe Content-Disposition headers', () => {
    const header = buildContentDisposition('attachment', 'my report.pdf');
    expect(header).toContain('attachment;');
    expect(header).toContain('my%20report.pdf');
  });
});

describe('CloudVault Security & Crypto Utilities', () => {
  it('builds user-isolated randomized object keys', () => {
    const k1 = buildObjectKey(101, 'PDF');
    const k2 = buildObjectKey(101, 'pdf');
    expect(k1.startsWith('user-101/')).toBe(true);
    expect(k1.endsWith('.pdf')).toBe(true);
    expect(k1).not.toBe(k2);
  });

  it('hashes tokens deterministically and compares safely', () => {
    const token = generateRandomToken(32);
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(sha256Hex(token)).toHaveLength(64);
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'ab')).toBe(false);
  });

  it('signs and verifies JWT payloads', () => {
    const token = signAuthToken({ userId: 42, email: 'student@uni.edu' });
    const decoded = verifyAuthToken(token);
    expect(decoded.userId).toBe(42);
    expect(decoded.email).toBe('student@uni.edu');
  });
});

describe('Local Dev Presigned Storage Signatures', () => {
  it('generates and verifies expiring HMAC signatures', () => {
    const storage = new LocalDevStorageService();
    const futureExp = Math.floor(Date.now() / 1000) + 300;
    const pastExp = Math.floor(Date.now() / 1000) - 10;

    const sig = storage.signRequest('PUT', 'user-1/test.pdf', futureExp);
    expect(storage.verifyRequest('PUT', 'user-1/test.pdf', futureExp, sig)).toBe(true);
    expect(storage.verifyRequest('GET', 'user-1/test.pdf', futureExp, sig)).toBe(false);
    expect(storage.verifyRequest('PUT', 'user-2/test.pdf', futureExp, sig)).toBe(false);
    expect(storage.verifyRequest('PUT', 'user-1/test.pdf', pastExp, sig)).toBe(false);
  });

  it('blocks path traversal attempts in object keys', () => {
    const storage = new LocalDevStorageService();
    expect(() => storage.resolveSafePath('../../etc/passwd')).toThrow(/Invalid object key/);
  });
});

describe('HTTP API Auth Guards & Validation', () => {
  let app: import('express').Express;

  beforeAll(async () => {
    const mod = await import('../src/app');
    app = mod.createApp();
  });

  it('rejects protected endpoints without Bearer token', async () => {
    const res1 = await request(app).get('/api/files');
    expect(res1.status).toBe(401);

    const res2 = await request(app).get('/api/folders');
    expect(res2.status).toBe(401);

    const res3 = await request(app).get('/api/dashboard/stats');
    expect(res3.status).toBe(401);

    const res4 = await request(app).get('/api/auth/me');
    expect(res4.status).toBe(401);
  });

  it('rejects malformed registration payloads with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error?.code).toBe('BAD_REQUEST');
  });

  it('rejects invalid token formats on public share endpoint', async () => {
    const res = await request(app).get('/api/shares/short');
    expect(res.status).toBe(400);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error?.code).toBe('ROUTE_NOT_FOUND');
  });
});
