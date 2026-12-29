import { Router } from 'express';
import { z } from 'zod';
import * as folderController from '../controllers/folderController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const createFolderSchema = z.object({
  folderName: z.string().trim().min(1, 'Folder name is required').max(120),
  parentFolderId: z.number().int().positive().nullable().optional(),
});

const updateFolderSchema = z
  .object({
    folderName: z.string().trim().min(1).max(120).optional(),
    parentFolderId: z.number().int().positive().nullable().optional(),
  })
  .refine((d) => d.folderName !== undefined || d.parentFolderId !== undefined, {
    message: 'Provide a new folderName or parentFolderId',
  });

router.use(requireAuth);

router.get('/', folderController.listFolders);
router.post('/', validateBody(createFolderSchema), folderController.createFolder);
router.patch('/:id', validateBody(updateFolderSchema), folderController.updateFolder);
router.delete('/:id', folderController.deleteFolder);

export default router;
