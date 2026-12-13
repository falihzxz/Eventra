import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { getPool, sql } from '../db.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

const eventBodySchema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter').max(200),
  category_id: z.coerce.number().int().positive(),
  description: z.string().trim().min(5, 'Deskripsi wajib diisi'),
  poster_url: z.string().trim().max(500).optional().default(''),
  poster_theme: z.string().trim().max(50).optional().default('cloud-mesh'),
  location: z.string().trim().min(2, 'Lokasi wajib diisi').max(255),
  start_at: z.string().min(10),
  end_at: z.string().min(10),
  reg_close_at: z.string().min(10),
  quota: z.coerce.number().int().min(1).max(10000),
  status: z.enum(['draft', 'published', 'cancelled']).optional().default('published'),
});

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

function generateTicketCode(eventId) {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  return `EVT-${eventId}-${token}`;
}

// GET /api/events?search=&category=&org=&status=&page=
router.get('/events', optionalAuth, async (req, res, next) => {
  try {
    const { search = '', category = '', org = '', includeDraft = '' } = req.query;
    const pool = await getPool();
    const request = pool.request();

    const conditions = [];
    if (!(includeDraft === 'true' && req.user && ['organizer', 'admin'].includes(req.user.role))) {
      conditions.push("e.status = 'published'");
      conditions.push("o.status = 'approved'");
    }
    if (search.trim()) {
      request.input('search', sql.NVarChar, `%${search.trim()}%`);
      conditions.push('(e.title LIKE @search OR e.location LIKE @search OR o.name LIKE @search)');
    }
    if (category.trim() && category !== 'all') {
      request.input('category', sql.NVarChar, category.trim());
      conditions.push('c.slug = @category');
    }
    if (org.trim() && org !== 'all') {
      request.input('org', sql.NVarChar, org.trim());
      conditions.push('o.slug = @org');
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await request.query(`
      SELECT e.*, c.name AS category_name, c.slug AS category_slug, c.tone AS category_tone,
             o.name AS org_name, o.slug AS org_slug, o.short_name AS org_short_name
      FROM dbo.EVENTS e
      INNER JOIN dbo.CATEGORIES c ON c.id = e.category_id
      INNER JOIN dbo.ORGANIZATIONS o ON o.id = e.org_id
      ${whereClause}
      ORDER BY e.featured DESC, e.start_at ASC
    `);

    return res.json({ events: result.recordset });
  } catch (err) {
    return next(err);
  }
});

// GET /api/events/:slug
router.get('/events/:slug', async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('slug', sql.NVarChar, req.params.slug)
      .query(`
        SELECT TOP 1 e.*, c.name AS category_name, c.slug AS category_slug, c.tone AS category_tone,
               o.name AS org_name, o.slug AS org_slug, o.short_name AS org_short_name
        FROM dbo.EVENTS e
        INNER JOIN dbo.CATEGORIES c ON c.id = e.category_id
        INNER JOIN dbo.ORGANIZATIONS o ON o.id = e.org_id
        WHERE e.slug = @slug
      `);
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Event tidak ditemukan.' });
    }
    return res.json({ event: result.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// POST /api/events (organizer / admin)
router.post('/events', requireAuth, requireRole('organizer', 'admin'), async (req, res, next) => {
  try {
    const parsed = eventBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const pool = await getPool();

    let orgId = req.user.org_id;
    if (!orgId) {
      const firstOrg = await pool.request().query('SELECT TOP 1 id FROM dbo.ORGANIZATIONS ORDER BY id ASC');
      orgId = firstOrg.recordset[0]?.id;
    }
    if (!orgId) {
      return res.status(400).json({ error: 'Akun organizer belum terhubung ke UKM.' });
    }

    const slug = `${slugify(d.title)}-${Date.now().toString(36)}`;
    const inserted = await pool
      .request()
      .input('org_id', sql.Int, orgId)
      .input('category_id', sql.Int, d.category_id)
      .input('title', sql.NVarChar, d.title)
      .input('slug', sql.NVarChar, slug)
      .input('description', sql.NVarChar, d.description)
      .input('poster_url', sql.NVarChar, d.poster_url)
      .input('poster_theme', sql.NVarChar, d.poster_theme)
      .input('location', sql.NVarChar, d.location)
      .input('start_at', sql.DateTime2, new Date(d.start_at))
      .input('end_at', sql.DateTime2, new Date(d.end_at))
      .input('reg_close_at', sql.DateTime2, new Date(d.reg_close_at))
      .input('quota', sql.Int, d.quota)
      .input('status', sql.NVarChar, d.status)
      .query(`
        INSERT INTO dbo.EVENTS
          (org_id, category_id, title, slug, description, poster_url, poster_theme, location, start_at, end_at, reg_close_at, quota, status)
        OUTPUT INSERTED.*
        VALUES
          (@org_id, @category_id, @title, @slug, @description, @poster_url, @poster_theme, @location, @start_at, @end_at, @reg_close_at, @quota, @status)
      `);

    return res.status(201).json({ event: inserted.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/events/:id (organizer / admin)
router.put('/events/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const parsed = eventBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const pool = await getPool();

    const existing = await pool
      .request()
      .input('id', sql.Int, eventId)
      .query('SELECT TOP 1 * FROM dbo.EVENTS WHERE id = @id');
    const cur = existing.recordset[0];
    if (!cur) return res.status(404).json({ error: 'Event tidak ditemukan.' });

    const updated = await pool
      .request()
      .input('id', sql.Int, eventId)
      .input('category_id', sql.Int, d.category_id ?? cur.category_id)
      .input('title', sql.NVarChar, d.title ?? cur.title)
      .input('description', sql.NVarChar, d.description ?? cur.description)
      .input('poster_url', sql.NVarChar, d.poster_url ?? cur.poster_url)
      .input('poster_theme', sql.NVarChar, d.poster_theme ?? cur.poster_theme)
      .input('location', sql.NVarChar, d.location ?? cur.location)
      .input('start_at', sql.DateTime2, d.start_at ? new Date(d.start_at) : cur.start_at)
      .input('end_at', sql.DateTime2, d.end_at ? new Date(d.end_at) : cur.end_at)
      .input('reg_close_at', sql.DateTime2, d.reg_close_at ? new Date(d.reg_close_at) : cur.reg_close_at)
      .input('quota', sql.Int, d.quota ?? cur.quota)
      .input('status', sql.NVarChar, d.status ?? cur.status)
      .query(`
        UPDATE dbo.EVENTS
        SET category_id = @category_id, title = @title, description = @description,
            poster_url = @poster_url, poster_theme = @poster_theme, location = @location,
            start_at = @start_at, end_at = @end_at, reg_close_at = @reg_close_at,
            quota = @quota, status = @status
        OUTPUT INSERTED.*
        WHERE id = @id
      `);

    return res.json({ event: updated.recordset[0] });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/events/:id
router.delete('/events/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res, next) => {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .query('DELETE FROM dbo.EVENTS WHERE id = @id');
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/events/:id/register
 * ANTI-OVERSOLD TRANSACTION:
 * Mengunci baris EVENTS dengan WITH (UPDLOCK, HOLDLOCK) di dalam SQL Transaction
 * sehingga 100-200 request bersamaan tidak pernah melebihi kuota.
 */
router.post('/events/:id/register', requireAuth, requireRole('student'), async (req, res, next) => {
  const eventId = Number(req.params.id);
  const userId = req.user.id;
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    // 1. Lock event row
    const evRes = await new sql.Request(transaction)
      .input('eventId', sql.Int, eventId)
      .query(`
        SELECT id, quota, registered_count, status
        FROM dbo.EVENTS WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @eventId
      `);

    const event = evRes.recordset[0];
    if (!event || event.status !== 'published') {
      await transaction.rollback();
      return res.status(404).json({ error: 'Event tidak tersedia untuk pendaftaran.' });
    }

    // 2. Check existing registration (prevent duplicate)
    const dupRes = await new sql.Request(transaction)
      .input('eventId', sql.Int, eventId)
      .input('userId', sql.Int, userId)
      .query('SELECT id, status, ticket_code FROM dbo.REGISTRATIONS WHERE event_id = @eventId AND user_id = @userId');

    const existing = dupRes.recordset[0];
    if (existing && existing.status !== 'cancelled') {
      await transaction.rollback();
      return res.status(409).json({ error: 'Kamu sudah terdaftar di event ini.' });
    }

    const isFull = event.registered_count >= event.quota;
    const regStatus = isFull ? 'waitlist' : 'registered';
    const ticketCode = generateTicketCode(eventId);

    let registration;
    if (existing && existing.status === 'cancelled') {
      const reReg = await new sql.Request(transaction)
        .input('id', sql.Int, existing.id)
        .input('status', sql.NVarChar, regStatus)
        .input('ticket_code', sql.NVarChar, ticketCode)
        .query(`
          UPDATE dbo.REGISTRATIONS
          SET status = @status, ticket_code = @ticket_code, checked_in_at = NULL, created_at = SYSUTCDATETIME()
          OUTPUT INSERTED.*
          WHERE id = @id
        `);
      registration = reReg.recordset[0];
    } else {
      const ins = await new sql.Request(transaction)
        .input('event_id', sql.Int, eventId)
        .input('user_id', sql.Int, userId)
        .input('ticket_code', sql.NVarChar, ticketCode)
        .input('status', sql.NVarChar, regStatus)
        .query(`
          INSERT INTO dbo.REGISTRATIONS (event_id, user_id, ticket_code, status)
          OUTPUT INSERTED.*
          VALUES (@event_id, @user_id, @ticket_code, @status)
        `);
      registration = ins.recordset[0];
    }

    if (!isFull) {
      await new sql.Request(transaction)
        .input('eventId', sql.Int, eventId)
        .query('UPDATE dbo.EVENTS SET registered_count = registered_count + 1 WHERE id = @eventId');
    }

    await transaction.commit();
    return res.status(201).json({
      registration,
      message: isFull
        ? 'Kuota penuh. Kamu masuk daftar waitlist otomatis.'
        : 'Pendaftaran berhasil! E-tiket QR sudah tersedia.',
    });
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // already rolled back
    }
    if (err.number === 2601 || err.number === 2627) {
      return res.status(409).json({ error: 'Kamu sudah terdaftar di event ini.' });
    }
    return next(err);
  }
});

// DELETE /api/events/:id/register (cancel registration & free quota)
router.delete('/events/:id/register', requireAuth, async (req, res, next) => {
  const eventId = Number(req.params.id);
  const userId = req.user.id;
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();
    const regRes = await new sql.Request(transaction)
      .input('eventId', sql.Int, eventId)
      .input('userId', sql.Int, userId)
      .query(`
        SELECT id, status, checked_in_at
        FROM dbo.REGISTRATIONS WITH (UPDLOCK, HOLDLOCK)
        WHERE event_id = @eventId AND user_id = @userId
      `);

    const reg = regRes.recordset[0];
    if (!reg || reg.status === 'cancelled') {
      await transaction.rollback();
      return res.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
    }
    if (reg.checked_in_at) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Tiket yang sudah check-in tidak dapat dibatalkan.' });
    }

    await new sql.Request(transaction)
      .input('id', sql.Int, reg.id)
      .query("UPDATE dbo.REGISTRATIONS SET status = 'cancelled' WHERE id = @id");

    if (reg.status === 'registered') {
      await new sql.Request(transaction)
        .input('eventId', sql.Int, eventId)
        .query(`
          UPDATE dbo.EVENTS
          SET registered_count = CASE WHEN registered_count > 0 THEN registered_count - 1 ELSE 0 END
          WHERE id = @eventId
        `);
    }

    await transaction.commit();
    return res.json({ ok: true });
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    return next(err);
  }
});

// GET /api/me/tickets
router.get('/me/tickets', requireAuth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('userId', sql.Int, req.user.id)
      .query(`
        SELECT r.*, u.name AS user_name, u.email AS user_email, u.nim AS user_nim
        FROM dbo.REGISTRATIONS r
        INNER JOIN dbo.USERS u ON u.id = r.user_id
        WHERE r.user_id = @userId
        ORDER BY r.created_at DESC
      `);
    return res.json({ tickets: result.recordset });
  } catch (err) {
    return next(err);
  }
});

// GET /api/events/:id/participants (?format=csv)
router.get(
  '/events/:id/participants',
  requireAuth,
  requireRole('organizer', 'admin'),
  async (req, res, next) => {
    try {
      const eventId = Number(req.params.id);
      const pool = await getPool();
      const result = await pool
        .request()
        .input('eventId', sql.Int, eventId)
        .query(`
          SELECT r.id, r.event_id, r.user_id, r.ticket_code, r.status, r.checked_in_at, r.created_at,
                 u.name AS user_name, u.email AS user_email, u.nim AS user_nim
          FROM dbo.REGISTRATIONS r
          INNER JOIN dbo.USERS u ON u.id = r.user_id
          WHERE r.event_id = @eventId
          ORDER BY r.created_at DESC
        `);

      if (req.query.format === 'csv') {
        const headers = ['Ticket Code', 'Nama', 'NIM', 'Email', 'Status', 'Checked-in At'];
        const rows = result.recordset.map((r) => [
          r.ticket_code,
          `"${String(r.user_name).replace(/"/g, '""')}"`,
          r.user_nim || '-',
          r.user_email,
          r.status,
          r.checked_in_at ? new Date(r.checked_in_at).toISOString() : '-',
        ]);
        const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="peserta-event-${eventId}.csv"`);
        return res.send(csv);
      }

      return res.json({ participants: result.recordset });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
