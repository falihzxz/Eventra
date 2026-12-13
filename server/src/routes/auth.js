import express from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { getPool, sql } from '../db.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';

const router = express.Router();

const LEGACY_PLACEHOLDER_HASH =
  '$2b$10$wH8r8q8v6nG3Z6sJ4jY1Ue1o2cX5zZ9V2P9rZ6J8J5J6J7J8J9J0e';

const DEMO_EMAIL_BY_ROLE = {
  student: 'nadia@kampus.ac.id',
  organizer: 'raka@ukm-tech.ac.id',
  admin: 'admin@eventra.ac.id',
};

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  email: z.string().trim().email('Format email tidak valid').max(160),
  password: z.string().min(6, 'Password minimal 6 karakter').max(128),
  nim: z.string().trim().max(32).optional().default('-'),
  role: z.enum(['student', 'organizer']).optional().default('student'),
  orgName: z.string().trim().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 64);
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { name, email, password, nim, role, orgName } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const pool = await getPool();
    const existing = await pool
      .request()
      .input('email', sql.NVarChar, normalizedEmail)
      .query('SELECT id FROM dbo.USERS WHERE email = @email');

    if (existing.recordset.length > 0) {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const insertedUser = await pool
      .request()
      .input('name', sql.NVarChar, name)
      .input('email', sql.NVarChar, normalizedEmail)
      .input('password_hash', sql.NVarChar, passwordHash)
      .input('nim', sql.NVarChar, nim || '-')
      .input('role', sql.NVarChar, role)
      .query(`
        INSERT INTO dbo.USERS (name, email, password_hash, nim, role)
        OUTPUT INSERTED.id, INSERTED.name, INSERTED.email, INSERTED.nim, INSERTED.role, INSERTED.created_at
        VALUES (@name, @email, @password_hash, @nim, @role)
      `);

    const user = insertedUser.recordset[0];
    let orgId = null;

    if (role === 'organizer' && orgName && orgName.trim()) {
      const slug = `${slugify(orgName)}-${user.id}`;
      const shortName = orgName.trim().slice(0, 10).toUpperCase().replace(/\s+/g, '');
      const orgRes = await pool
        .request()
        .input('name', sql.NVarChar, orgName.trim())
        .input('slug', sql.NVarChar, slug)
        .input('short_name', sql.NVarChar, shortName)
        .input('description', sql.NVarChar, `Unit Kegiatan Mahasiswa ${orgName.trim()} terdaftar di Eventra.`)
        .input('email', sql.NVarChar, normalizedEmail)
        .query(`
          INSERT INTO dbo.ORGANIZATIONS (name, slug, short_name, description, email, status)
          OUTPUT INSERTED.id
          VALUES (@name, @slug, @short_name, @description, @email, 'pending')
        `);
      orgId = orgRes.recordset[0].id;

      await pool
        .request()
        .input('user_id', sql.Int, user.id)
        .input('org_id', sql.Int, orgId)
        .query("INSERT INTO dbo.ORG_MEMBERS (user_id, org_id, position) VALUES (@user_id, @org_id, N'Pengurus')");
    }

    const sessionUser = { ...user, org_id: orgId };
    const token = signAuthToken(sessionUser);
    setAuthCookie(res, token);

    return res.status(201).json({ user: sessionUser });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { email, password } = parsed.data;
    const pool = await getPool();

    const result = await pool
      .request()
      .input('email', sql.NVarChar, email.toLowerCase())
      .query(`
        SELECT TOP 1 u.id, u.name, u.email, u.password_hash, u.nim, u.role, u.created_at,
               om.org_id
        FROM dbo.USERS u
        LEFT JOIN dbo.ORG_MEMBERS om ON om.user_id = u.id
        WHERE u.email = @email
      `);

    const user = result.recordset[0];
    if (!user) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    let valid = await bcrypt.compare(password, user.password_hash);
    if (!valid && user.password_hash === LEGACY_PLACEHOLDER_HASH && password === 'password123') {
      const upgradedHash = await bcrypt.hash('password123', 10);
      await pool
        .request()
        .input('id', sql.Int, user.id)
        .input('hash', sql.NVarChar, upgradedHash)
        .query('UPDATE dbo.USERS SET password_hash = @hash WHERE id = @id');
      valid = true;
    }
    if (!valid) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      nim: user.nim,
      role: user.role,
      org_id: user.org_id || null,
      created_at: user.created_at,
    };
    const token = signAuthToken(sessionUser);
    setAuthCookie(res, token);

    return res.json({ user: sessionUser });
  } catch (err) {
    return next(err);
  }
});

router.post('/demo-switch', async (req, res, next) => {
  try {
    const parsed = z.object({ role: z.enum(['student', 'organizer', 'admin']) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Role demo tidak valid.' });
    }
    const { role } = parsed.data;
    const preferredEmail = DEMO_EMAIL_BY_ROLE[role];
    const pool = await getPool();

    const result = await pool
      .request()
      .input('email', sql.NVarChar, preferredEmail)
      .input('role', sql.NVarChar, role)
      .query(`
        SELECT TOP 1 u.id, u.name, u.email, u.nim, u.role, u.created_at, om.org_id
        FROM dbo.USERS u
        LEFT JOIN dbo.ORG_MEMBERS om ON om.user_id = u.id
        WHERE u.email = @email OR u.role = @role
        ORDER BY CASE WHEN u.email = @email THEN 0 ELSE 1 END, u.id ASC
      `);

    const user = result.recordset[0];
    if (!user) {
      return res.status(404).json({ error: `Akun demo untuk role ${role} tidak ditemukan.` });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      nim: user.nim,
      role: user.role,
      org_id: user.org_id || null,
      created_at: user.created_at,
    };
    const token = signAuthToken(sessionUser);
    setAuthCookie(res, token);

    return res.json({ user: sessionUser });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, req.user.id)
      .query(`
        SELECT TOP 1 u.id, u.name, u.email, u.nim, u.role, u.created_at, om.org_id
        FROM dbo.USERS u
        LEFT JOIN dbo.ORG_MEMBERS om ON om.user_id = u.id
        WHERE u.id = @id
      `);
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    return res.json({ user: result.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
