import prisma from '../../../lib/prisma.js';
import { uploadToS3 } from '../../../utils/s3Uploader.js';
import { sendSuccess, sendError } from '../../../utils/sendResponse.js';

export const createMintingRequest = async (req, res) => {
  try {
    const {
      amount,
      reserveType,
      chainType,
      networkType,
      description,
    } = req.body;

    if (!amount || !reserveType || !chainType || !networkType || !description) {
      return sendError(res, "Missing required fields", "Bad Request", 400);
    }

    let documentUrl = null;
    if (req.file) {
      documentUrl = await uploadToS3(req.file, 'cipminting');
    }

    const expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days

    const request = await prisma.mintingRequest.create({
      data: {
        amount,
        reserveType,
        chainType,
        networkType,
        description,
        documentUrl,
        status: 'REQUESTED',
        expiresAt,
      },
    });

    return sendSuccess(res, {
      id: request.id,
      amount: request.amount,
      status: request.status,
      expiresAt: request.expiresAt,
      chainType: request.chainType
    }, 'Minting request created successfully');
  } catch (err) {
    console.error('createMintingRequest error:', err);
    return sendError(res, err.message, 'Failed to create minting request', 500);
  }
};
