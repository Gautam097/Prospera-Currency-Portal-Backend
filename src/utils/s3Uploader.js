// utils/s3Uploader.js

import AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: process.env.AWS_REGION,
});

/**
 * Upload a file to S3 in a specified folder (e.g., "burn-documents" or "mint-documents")
 * @param {Object} file - The file object from multer (in memory)
 * @param {String} folder - Folder name in the bucket
 * @returns {Promise<String>} - Public S3 URL of the uploaded file
 */
export const uploadToS3 = async (file, folder = 'general') => {
  const fileExtension = file.originalname.split('.').pop();
  const key = `${folder}/${uuidv4()}.${fileExtension}`;

  const params = {
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'private',
  };

  await s3.upload(params).promise();

  return `https://${process.env.AWS_BUCKET_NAME}.s3.amazonaws.com/${key}`;
};
