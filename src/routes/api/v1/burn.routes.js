import express from 'express';
import multer from 'multer';
import * as burnController from '../../../controllers/burning/burn.controller.js';
import { userAuth } from '../../../middleware/auth.middleware.js';

const router = express.Router();
const upload = multer(); // memory storage

// router.post('/burn-request', userAuth, upload.single('document'), burnController.createBurnRequest);
// router.post('/burn/stats', userAuth, burnController.getBurnStats);
// router.post('/history/burns', userAuth, burnController.getBurnHistory );

router.route('/burn-request').post(userAuth, burnController.createBurnRequest);
router.route('/burn/stats').post(userAuth, burnController.getBurnStats);
router.route('/history/burns').post(userAuth, burnController.getBurnHistory);

export default router;
