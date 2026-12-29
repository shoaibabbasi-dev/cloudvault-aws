import crypto from 'crypto';

export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hmacSign(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function buildObjectKey(userId: number, extension: string): string {
  const safeExt = extension.toLowerCase().replace(/[^a-z0-9]/g, '');
  const uuid = crypto.randomUUID();
  return `user-${userId}/${uuid}.${safeExt}`;
}
