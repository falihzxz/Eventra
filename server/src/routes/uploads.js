import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localUploadsDir = path.resolve(__dirname, '../../uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpeg|jpg|webp)$/.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar PNG, JPG, atau WebP yang diizinkan.'));
    }
  },
});

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-southeast-2',
});

// POST /api/uploads/poster
router.post(
  '/poster',
  requireAuth,
  requireRole('organizer', 'admin'),
  upload.single('poster'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'File poster tidak ditemukan.' });
      }

      const ext = path.extname(req.file.originalname).toLowerCase() || '.webp';
      const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      const bucket = process.env.S3_BUCKET?.trim();

      if (bucket) {
        const key = `posters/${filename}`;
        await s3Client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
          })
        );
        const region = process.env.AWS_REGION || 'ap-southeast-2';
        const url = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
        return res.status(201).json({ url, storage: 's3', key });
      }

      // Fallback lokal saat development tanpa S3_BUCKET
      fs.mkdirSync(localUploadsDir, { recursive: true });
      fs.writeFileSync(path.join(localUploadsDir, filename), req.file.buffer);
      return res.status(201).json({ url: `/uploads/${filename}`, storage: 'local' });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
