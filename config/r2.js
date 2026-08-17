const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME || 'misc-portal-uploads';
const PUBLIC_URL = process.env.R2_PUBLIC_URL || '';

/**
 * Upload a file buffer to R2
 * @param {Buffer} buffer - File buffer
 * @param {string} originalName - Original filename
 * @param {string} folder - Folder prefix (e.g. 'students', 'faculty')
 * @param {string} mimetype - MIME type
 * @returns {Object} { key, url }
 */
const uploadToR2 = async (buffer, originalName, folder = 'uploads', mimetype = 'image/jpeg') => {
  const ext = path.extname(originalName) || '.jpg';
  const key = `${folder}/${uuidv4()}${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: mimetype,
    CacheControl: 'public, max-age=31536000',
  });

  await r2Client.send(command);

  const url = PUBLIC_URL ? `${PUBLIC_URL}/${key}` : null;

  return { key, url };
};

/**
 * Delete a file from R2
 * @param {string} key - R2 object key
 */
const deleteFromR2 = async (key) => {
  if (!key) return;
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });
  await r2Client.send(command);
};

/**
 * Get a presigned URL for private files
 * @param {string} key - R2 object key
 * @param {number} expiresIn - Expiry in seconds (default 1 hour)
 */
const getPresignedUrl = async (key, expiresIn = 3600) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });
  return getSignedUrl(r2Client, command, { expiresIn });
};

/**
 * Get public URL for a key
 */
const getPublicUrl = (key) => {
  if (!key) return '/images/placeholder.png';
  if (key.startsWith('http')) return key;
  return PUBLIC_URL ? `${PUBLIC_URL}/${key}` : `/uploads/${key}`;
};

module.exports = { uploadToR2, deleteFromR2, getPresignedUrl, getPublicUrl, r2Client, BUCKET_NAME };
