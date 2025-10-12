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


export const getMintHistory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      chainType,
      startDate,
      endDate,
    } = req.query;

    const filters = {
      status: 'Completed', // Adjust if your minting statuses differ
      ...(chainType && { chainType }),
      ...(startDate && endDate && {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      }),
      ...(search && {
        OR: [
          { transactionHash: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { destinationChain: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      prisma.mintRequest.findMany({
        where: filters,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: parseInt(limit),
        include: {
          createdBy: true,
        },
      }),
      prisma.mintRequest.count({ where: filters }),
    ]);

    const formatted = data.map((item) => ({
      id: item.id,
      date: item.createdAt,
      amount: item.amount,
      chainType: item.chainType,
      batch: item.batchId || '-',
      initiator: item.createdBy?.email || 'Unknown',
      destination: item.destinationChain || '-',
      transactionHash: item.transactionHash || '-',
    }));

    return sendSuccess(res, {
      data: formatted,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error('getMintHistory error:', err);
    return sendError(res, err.message, 'Failed to fetch mint history', 500);
  }
};