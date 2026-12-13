import express from 'express';
import { z } from 'zod';
import { getPool, sql } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Public categories list: GET /api/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT id, name, slug, tone FROM dbo.CATEGORIES ORDER BY id ASC');
    return res.json({ categories: result.recordset });
  } catch (err) {
    return next(err);
  }
});

// Admin: PATCH /api/admin/orgs/:id
router.patch('/admin/orgs/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['pending', 'approved', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Status UKM tidak valid.' });

    const pool = await getPool();
    const updated = await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .input('status', sql.NVarChar, parsed.data.status)
      .query('UPDATE dbo.ORGANIZATIONS SET status = @status OUTPUT INSERTED.* WHERE id = @id');

    if (!updated.recordset[0]) return res.status(404).json({ error: 'UKM tidak ditemukan.' });
    return res.json({ org: updated.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// Admin: POST /api/admin/categories
router.post('/admin/categories', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        tone: z.enum(['cyan', 'magenta', 'lime']).optional().default('cyan'),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Nama kategori minimal 2 karakter.' });

    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

    const pool = await getPool();
    const inserted = await pool
      .request()
      .input('name', sql.NVarChar, parsed.data.name)
      .input('slug', sql.NVarChar, slug)
      .input('tone', sql.NVarChar, parsed.data.tone)
      .query('INSERT INTO dbo.CATEGORIES (name, slug, tone) OUTPUT INSERTED.* VALUES (@name, @slug, @tone)');

    return res.status(201).json({ category: inserted.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// Admin: DELETE /api/admin/categories/:id
router.delete('/admin/categories/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .query('DELETE FROM dbo.CATEGORIES WHERE id = @id');
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Admin: GET /api/admin/users
router.get('/admin/users', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT u.id, u.name, u.email, u.nim, u.role, u.created_at, om.org_id
      FROM dbo.USERS u
      LEFT JOIN dbo.ORG_MEMBERS om ON om.user_id = u.id
      ORDER BY u.id ASC
    `);
    return res.json({ users: result.recordset });
  } catch (err) {
    return next(err);
  }
});

// Admin: PATCH /api/admin/users/:id
router.patch('/admin/users/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z.object({ role: z.enum(['student', 'organizer', 'admin']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Role tidak valid.' });

    const pool = await getPool();
    const updated = await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .input('role', sql.NVarChar, parsed.data.role)
      .query('UPDATE dbo.USERS SET role = @role OUTPUT INSERTED.id, INSERTED.name, INSERTED.email, INSERTED.role WHERE id = @id');

    return res.json({ user: updated.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// Admin: DELETE /api/admin/users/:id
router.delete('/admin/users/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun admin yang sedang digunakan.' });
    }
    const pool = await getPool();
    await pool.request().input('id', sql.Int, targetId).query('DELETE FROM dbo.REGISTRATIONS WHERE user_id = @id');
    await pool.request().input('id', sql.Int, targetId).query('DELETE FROM dbo.ORG_MEMBERS WHERE user_id = @id');
    await pool.request().input('id', sql.Int, targetId).query('DELETE FROM dbo.USERS WHERE id = @id');
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
