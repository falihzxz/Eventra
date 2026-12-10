import 'dotenv/config';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { pingDatabase } from './db.js';

import authRoutes from './routes/auth.js';
import eventsRoutes from './routes/events.js';
import checkinRoutes from './routes/checkin.js';
import orgsRoutes from './routes/orgs.js';
import adminRoutes from './routes/admin.js';
import statsRoutes from './routes/stats.js';
import uploadsRoutes from './routes/uploads.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const SERVER_NAME = process.env.SERVER_NAME || os.hostname();

// Security & parsers (izinkan inline SVG / Google Fonts / Fontshare untuk frontend Adora)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// F-11: Header X-Served-By pada setiap response untuk pembuktian Load Balancing
app.use((_req, res, next) => {
  res.setHeader('X-Served-By', SERVER_NAME);
  next();
});

// Cache metadata EC2 IMDSv2 (jika berjalan di AWS EC2)
let ec2MetaCache = null;
async function getEc2Metadata() {
  if (ec2MetaCache) return ec2MetaCache;
  try {
    const tokenRes = await fetch('http://169.254.169.254/latest/api/token', {
      method: 'PUT',
      headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '21600' },
      signal: AbortSignal.timeout(400),
    });
    const token = await tokenRes.text();
    const [idRes, azRes, ipRes] = await Promise.all([
      fetch('http://169.254.169.254/latest/meta-data/instance-id', {
        headers: { 'X-aws-ec2-metadata-token': token },
        signal: AbortSignal.timeout(400),
      }),
      fetch('http://169.254.169.254/latest/meta-data/placement/availability-zone', {
        headers: { 'X-aws-ec2-metadata-token': token },
        signal: AbortSignal.timeout(400),
      }),
      fetch('http://169.254.169.254/latest/meta-data/local-ipv4', {
        headers: { 'X-aws-ec2-metadata-token': token },
        signal: AbortSignal.timeout(400),
      }),
    ]);
    ec2MetaCache = {
      instanceId: await idRes.text(),
      az: await azRes.text(),
      privateIp: await ipRes.text(),
    };
  } catch {
    ec2MetaCache = {
      instanceId: 'local-dev-instance',
      az: process.env.AWS_REGION ? `${process.env.AWS_REGION}a` : 'local',
      privateIp: '127.0.0.1',
    };
  }
  return ec2MetaCache;
}

// F-10: Health check endpoint untuk Application Load Balancer (ALB)
app.get('/api/health', async (_req, res) => {
  const db = await pingDatabase();
  const payload = {
    status: db.connected ? 'ok' : 'degraded',
    instance: SERVER_NAME,
    db: db.connected ? 'connected' : 'disconnected',
    dbLatencyMs: db.latencyMs,
    uptimeSeconds: Math.floor(process.uptime()),
  };
  // Untuk demo ALB: jika DB putus saat production, beri 503 agar ALB tahu instance bermasalah
  const statusCode = db.connected || process.env.NODE_ENV !== 'production' ? 200 : 503;
  return res.status(statusCode).json(payload);
});

// F-14: Status publik untuk halaman /status & demo LB
app.get('/api/status', async (_req, res) => {
  const [meta, db] = await Promise.all([getEc2Metadata(), pingDatabase()]);
  return res.json({
    hostname: SERVER_NAME,
    instanceId: meta.instanceId,
    az: meta.az,
    privateIp: meta.privateIp,
    uptimeSeconds: Math.floor(process.uptime()),
    dbStatus: db.connected ? 'connected' : 'disconnected',
    dbLatencyMs: db.latencyMs,
    dbEngine: 'Amazon RDS SQL Server Express',
    s3Bucket: process.env.S3_BUCKET || 'local-uploads-fallback',
    status: db.connected ? 'healthy' : 'degraded',
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api', eventsRoutes);
app.use('/api/checkin', checkinRoutes);
app.use('/api/orgs', orgsRoutes);
app.use('/api', adminRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/uploads', uploadsRoutes);

// Serve local uploaded posters (dev fallback)
const uploadsDir = path.resolve(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir));

// Serve React build (client/dist) — satu origin di EC2!
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  const status = err.status || 500;
  return res.status(status).json({
    error: err.message || 'Terjadi kesalahan pada server.',
  });
});

app.listen(PORT, () => {
  console.log(`Eventra server (${SERVER_NAME}) running on http://localhost:${PORT}`);
});
