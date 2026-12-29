import { Router } from 'express';
import { handleLocalDownload, handleLocalUpload } from '../controllers/devStorageController';

const router = Router();

router.put('/upload', handleLocalUpload);
router.get('/download', handleLocalDownload);

export default router;
