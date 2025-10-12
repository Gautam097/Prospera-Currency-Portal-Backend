import express from 'express';
import multer from 'multer';
import { createBurnRequest } from '../../../controllers/burn.controller.js';
import { userAuth } from '../../../middleware/auth.middleware.js';

const router = express.Router();
const upload = multer(); // memory storage

router.post('/burn-request', userAuth, upload.single('document'), createBurnRequest);
router.post('/burn/stats', userAuth, getBurnStats);
router.post('/history/burns', userAuth, getBurnHistory );


export default router;
