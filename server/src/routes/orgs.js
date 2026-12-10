import express from 'express';
import { z } from 'zod';
import { getPool, sql } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const createOrgSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional().default(''),
  instagram: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().email().optional(),
});

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

// GET /api/orgs
router.get('/', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT id, name, slug, short_name AS shortName, description, logo_url,
             members_count, founded_year, instagram, email, accent, status
      FROM dbo.ORGANIZATIONS
      ORDER BY id ASC
    `);
    return res.json({ orgs: result.recordset });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orgs/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const pool = await getPool();
    const orgRes = await pool
      .request()
      .input('slug', sql.NVarChar, req.params.slug)
      .query(`
        SELECT TOP 1 id, name, slug, short_name AS shortName, description, logo_url,
               members_count, founded_year, instagram, email, accent, status
        FROM dbo.ORGANIZATIONS
        WHERE slug = @slug
      `);
    const org = orgRes.recordset[0];
    if (!org) return res.status(404).json({ error: 'UKM tidak ditemukan.' });

    const eventsRes = await pool
      .request()
      .input('orgId', sql.Int, org.id)
      .query("SELECT * FROM dbo.EVENTS WHERE org_id = @orgId AND status = 'published' ORDER BY start_at ASC");

    return res.json({ org, events: eventsRes.recordset });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orgs (ajukan UKM baru)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = createOrgSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { name, description, instagram, email } = parsed.data;
    const slug = `${slugify(name)}-${Date.now().toString(36)}`;
    const shortName = name.slice(0, 10).toUpperCase().replace(/\s+/g, '');

    const pool = await getPool();
    const inserted = await pool
      .request()
      .input('name', sql.NVarChar, name)
      .input('slug', sql.NVarChar, slug)
      .input('short_name', sql.NVarChar, shortName)
      .input('description', sql.NVarChar, description)
      .input('instagram', sql.NVarChar, instagram)
      .input('email', sql.NVarChar, email || req.user.email)
      .query(`
        INSERT INTO dbo.ORGANIZATIONS (name, slug, short_name, description, instagram, email, status)
        OUTPUT INSERTED.*
        VALUES (@name, @slug, @short_name, @description, @instagram, @email, 'pending')
      `);

    return res.status(201).json({ org: inserted.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
