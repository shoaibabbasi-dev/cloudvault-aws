import bcrypt from 'bcryptjs';
import { prisma } from '../db/prisma';
import { DEFAULT_STORAGE_QUOTA_BYTES, env } from '../config/env';
import { conflict, notFound, unauthorized, badRequest } from '../utils/errors';
import { generateRandomToken, sha256Hex } from '../utils/crypto';
import { signAuthToken } from '../utils/jwt';
import { getStorageService } from './storage';
import { logActivity } from './activityService';
import { logger } from '../utils/logger';

export interface SafeUserDTO {
  id: number;
  name: string;
  email: string;
  storageUsed: number;
  storageQuota: number;
  createdAt: string;
}

export function serializeUser(user: {
  id: number;
  name: string;
  email: string;
  storageUsed: bigint;
  storageQuota: bigint;
  createdAt: Date;
}): SafeUserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    storageUsed: Number(user.storageUsed),
    storageQuota: Number(user.storageQuota),
    createdAt: user.createdAt.toISOString(),
  };
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
      storageUsed: BigInt(0),
      storageQuota: DEFAULT_STORAGE_QUOTA_BYTES,
    },
  });

  await logActivity({
    userId: user.id,
    action: 'ACCOUNT_CREATED',
    description: 'Account created on CloudVault',
  });

  const token = signAuthToken({ userId: user.id, email: user.email });
  return { token, user: serializeUser(user) };
}

export async function loginUser(input: { email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw unauthorized('Invalid email or password');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw unauthorized('Invalid email or password');
  }

  await logActivity({
    userId: user.id,
    action: 'LOGIN',
    description: 'Signed in to account',
  });

  const token = signAuthToken({ userId: user.id, email: user.email });
  return { token, user: serializeUser(user) };
}

export async function getCurrentUser(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('User not found');
  return serializeUser(user);
}

export async function updateProfile(userId: number, input: { name: string }) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { name: input.name.trim() },
  });

  await logActivity({
    userId,
    action: 'PROFILE_UPDATED',
    description: `Updated profile name to "${user.name}"`,
  });

  return serializeUser(user);
}

export async function changePassword(
  userId: number,
  input: { currentPassword: string; newPassword: string },
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('User not found');

  const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!valid) {
    throw unauthorized('Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await logActivity({
    userId,
    action: 'PASSWORD_CHANGED',
    description: 'Changed account password',
  });
}

export async function requestPasswordReset(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return a generic message to avoid user enumeration
  if (!user) {
    return {
      message: 'If an account exists for that email, a password reset link has been prepared.',
    };
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  logger.info('Password reset link generated', {
    userId: user.id,
    email: user.email,
    expiresAt: expiresAt.toISOString(),
  });

  return {
    message: 'If an account exists for that email, a password reset link has been prepared.',
    // Returned in non-production environments for demo/local testing without SES
    ...(env.NODE_ENV !== 'production' ? { devResetUrl: resetUrl } : {}),
  };
}

export async function resetPasswordWithToken(input: { token: string; newPassword: string }) {
  const tokenHash = sha256Hex(input.token);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest('Password reset link is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await logActivity({
    userId: record.userId,
    action: 'PASSWORD_RESET',
    description: 'Password was reset using a recovery link',
  });
}

export async function deleteAccount(userId: number, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('User not found');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw unauthorized('Password confirmation failed');
  }

  const files = await prisma.file.findMany({
    where: { userId },
    select: { s3Key: true },
  });

  // Remove actual objects from S3 / local storage before dropping DB records
  const storage = getStorageService();
  if (files.length > 0) {
    try {
      await storage.deleteObjects(files.map((f) => f.s3Key));
    } catch (err) {
      logger.error('Failed to clean up some storage objects on account delete', {
        userId,
        err,
      });
    }
  }

  await prisma.user.delete({ where: { id: userId } });
}
