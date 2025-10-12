import prisma from '../../../lib/prisma.js';
import { uploadToS3 } from '../../../utils/s3Uploader.js';
import { sendError, sendSuccess } from '../../../utils/sendResponse.js';

export const createBurnRequest = async (req, res) => {
  try {
    const { amount, reserveType, chainType, networkType, description } = req.body;
    const userId = req.user?.userId;

    if (!amount || !reserveType || !chainType || !networkType || !description) {
      return sendError(res, 'Missing required fields', 'Bad Request', 400);
    }

    let documentUrl = null;

    if (req.file) {
      documentUrl = await uploadToS3(req.file, 'cipburning');
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // expires in 24 hours

    const burnRequest = await prisma.burnRequest.create({
      data: {
        amount: parseFloat(amount),
        reserveType,
        chainType,
        networkType,
        description,
        documentUrl,
        status: 'Requested',
        createdById: userId,
        expiresAt,
      },
    });

    return sendSuccess(res, {
      burnId: burnRequest.id,
      amount: burnRequest.amount,
      chainType: burnRequest.chainType,
      expiresAt: burnRequest.expiresAt,
    }, 'Burning request submitted successfully');
  } catch (err) {
    console.error('createBurnRequest error:', err);
    return sendError(res, err.message, 'Failed to submit burn request', 500);
  }
};


export const getBurnHistory = async (req, res) => {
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
      status: 'Completed', // or 'Confirmed', depending on your status logic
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
          { destinationChain: { contains: search, mode: 'insensitive' } },
          { batchId: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      prisma.burnRequest.findMany({
        where: filters,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: parseInt(limit),
        include: {
          createdBy: true,
        },
      }),
      prisma.burnRequest.count({ where: filters }),
    ]);

    const formatted = data.map((item) => ({
      id: item.id,
      date: item.createdAt,
      amount: item.amount,
      chainType: item.chainType,
      batch: item.batchId || '-',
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
    console.error('getBurnHistory error:', err);
    return sendError(res, err.message, 'Failed to fetch burn history', 500);
  }
};

export const getBurnStats = async (req, res) => {
  try {
    const { view = 'daily' } = req.query;
    const groupByFormat = view === 'monthly' ? 'yyyy-MM' : 'yyyy-MM-dd';

    const results = await prisma.burnRequest.groupBy({
      by: ['createdAt'],
      _sum: {
        amount: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
      where: {
        status: 'Completed', // or whatever final status signifies "burned"
        createdAt: {
          gte: subMonths(new Date(), 12),
        },
      },
    });

    // Format and group results by date/month
    const grouped = results.reduce((acc, item) => {
      const dateKey = format(new Date(item.createdAt), groupByFormat);
      acc[dateKey] = (acc[dateKey] || 0) + Number(item._sum.amount || 0);
      return acc;
    }, {});

    const formatted = Object.entries(grouped).map(([date, totalBurned]) => ({
      date,
      totalBurned,
    }));

    return sendSuccess(res, formatted);
  } catch (err) {
    console.error('getBurnStats error:', err);
    return sendError(res, err.message, 'Failed to fetch burn stats', 500);
  }
};