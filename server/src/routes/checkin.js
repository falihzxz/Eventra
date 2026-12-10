import express from 'express';
import { z } from 'zod';
import { getPool, sql } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

const checkInSchema = z.object({
  ticket_code: z.string().trim().min(3, 'Kode tiket wajib diisi').max(32),
  event_id: z.coerce.number().int().positive().optional(),
});

router.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res, next) => {
  try {
    const parsed = checkInSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const code = parsed.data.ticket_code.toUpperCase();
    const expectedEventId = parsed.data.event_id;
    const pool = await getPool();

    const found = await pool
      .request()
      .input('code', sql.NVarChar, code)
      .query(`
        SELECT TOP 1 r.*, u.name AS user_name, u.email AS user_email, u.nim AS user_nim
        FROM dbo.REGISTRATIONS r
        INNER JOIN dbo.USERS u ON u.id = r.user_id
        WHERE UPPER(r.ticket_code) = @code
      `);

    const reg = found.recordset[0];
    if (!reg) {
      return res.status(404).json({
        ok: false,
        tone: 'danger',
        title: 'Tiket tidak ditemukan',
        message: `Kode ${code} tidak valid atau belum terdaftar.`,
      });
    }

    if (expectedEventId && reg.event_id !== expectedEventId) {
      return res.status(400).json({
        ok: false,
        tone: 'danger',
        title: 'Tiket bukan untuk event ini',
        message: `Kode ${code} terdaftar di event lain.`,
      });
    }

    if (reg.status === 'cancelled') {
      return res.status(400).json({
        ok: false,
        tone: 'danger',
        title: 'Tiket dibatalkan',
        message: `Pendaftaran atas nama ${reg.user_name} sudah dibatalkan.`,
      });
    }

    if (reg.status === 'waitlist') {
      return res.status(400).json({
        ok: false,
        tone: 'warning',
        title: 'Masih di Waitlist',
        message: `${reg.user_name} berada di daftar tunggu dan belum mendapat kursi.`,
      });
    }

    if (reg.checked_in_at) {
      return res.status(409).json({
        ok: false,
        tone: 'warning',
        title: 'Sudah Check-in Sebelumnya',
        message: `${reg.user_name} (${reg.user_nim}) sudah melakukan check-in.`,
        registration: reg,
      });
    }

    const updated = await pool
      .request()
      .input('id', sql.Int, reg.id)
      .query(`
        UPDATE dbo.REGISTRATIONS
        SET checked_in_at = SYSUTCDATETIME()
        OUTPUT INSERTED.checked_in_at
        WHERE id = @id
      `);

    return res.json({
      ok: true,
      tone: 'lime',
      title: 'Check-in Berhasil',
      message: `${reg.user_name} (${reg.user_nim}) terverifikasi masuk.`,
      registration: { ...reg, checked_in_at: updated.recordset[0].checked_in_at },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
