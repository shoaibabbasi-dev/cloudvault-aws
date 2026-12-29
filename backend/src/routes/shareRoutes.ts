import { Router } from 'express';
import { z } from 'zod';
import * as shareController from '../controllers/shareController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const createShareSchema = z.object({
  fileId: z.number().int().positive('Valid fileId is required'),
  expiresInHours: z.coerce.number().min(0.25).max(24 * 30).default(24),
  recipientEmail: z
    .string()
    .trim()
    .email('Enter a valid recipient email')
    .optional()
    .or(z.literal('')),
  label: z.string().trim().max(120).optional().or(z.literal('')),
});

// Authenticated management endpoints
router.get('/', requireAuth, shareController.listShares);
router.post('/', requireAuth, validateBody(createShareSchema), shareController.createShare);
router.get('/received/:id/access', requireAuth, shareController.getSharedWithMeFile);
router.delete('/:id', requireAuth, shareController.revokeShare);

// Public read-only token access endpoint
router.get('/:token', shareController.accessShared);

export default router;
