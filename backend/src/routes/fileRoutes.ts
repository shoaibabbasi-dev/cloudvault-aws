import { Router } from 'express';
import { z } from 'zod';
import * as fileController from '../controllers/fileController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const uploadUrlSchema = z.object({
  filename: z.string().trim().min(1, 'Filename is required').max(255),
  mimeType: z.string().trim().max(128).default('application/octet-stream'),
  fileSize: z.number().int().positive('File size must be positive'),
  folderId: z.number().int().positive().nullable().optional(),
});

const confirmUploadSchema = z.object({
  fileId: z.number().int().positive('Valid fileId is required'),
});

const updateFileSchema = z
  .object({
    filename: z.string().trim().min(1).max(200).optional(),
    folderId: z.number().int().positive().nullable().optional(),
  })
  .refine((d) => d.filename !== undefined || d.folderId !== undefined, {
    message: 'Provide a new filename or folderId',
  });

router.use(requireAuth);

router.get('/', fileController.listFiles);
router.post('/upload-url', validateBody(uploadUrlSchema), fileController.requestUploadUrl);
router.post('/confirm-upload', validateBody(confirmUploadSchema), fileController.confirmUpload);
router.delete('/trash/empty', fileController.emptyTrash);
router.get('/:id/download-url', fileController.getDownloadUrl);
router.patch('/:id', validateBody(updateFileSchema), fileController.updateFile);
router.post('/:id/restore', fileController.restoreFile);
router.delete('/:id', fileController.deleteFile);

export default router;
