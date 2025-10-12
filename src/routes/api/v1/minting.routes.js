import express from 'express';
import { createMintingRequest } from '../../controllers/minting/minting.controller.js';
import { multerUpload } from '../../utils/s3Uploader.js';

const router = express.Router();

router.post('/minting-request', userAuth, multerUpload.single('document'), createMintingRequest);

export default router;
