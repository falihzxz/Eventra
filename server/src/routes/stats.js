import express from 'express';
import { getPool, sql } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/stats/org
router.get('/org', requireAuth, requireRole('organizer', 'admin'), async (req, res, next) => {
  try {
    const pool = await getPool();
    const orgId = req.user.org_id || 1;

    const summaryRes = await pool
      .request()
      .input('orgId', sql.Int, orgId)
      .query(`
        SELECT
          COUNT(DISTINCT e.id) AS total_events,
          ISNULL(SUM(e.registered_count), 0) AS total_registered,
          ISNULL(SUM(e.quota), 0) AS total_quota
        FROM dbo.EVENTS e
        WHERE e.org_id = @orgId
      `);

    const dailyRes = await pool
      .request()
      .input('orgId', sql.Int, orgId)
      .query(`
        SELECT
          FORMAT(r.created_at, 'dd MMM') AS day,
          COUNT(*) AS pendaftar,
          SUM(CASE WHEN r.checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checkin
        FROM dbo.REGISTRATIONS r
        INNER JOIN dbo.EVENTS e ON e.id = r.event_id
        WHERE e.org_id = @orgId AND r.status = 'registered'
        GROUP BY FORMAT(r.created_at, 'dd MMM'), CAST(r.created_at AS DATE)
        ORDER BY CAST(r.created_at AS DATE) ASC
      `);

    return res.json({
      summary: summaryRes.recordset[0],
      daily: dailyRes.recordset,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/stats/admin
router.get('/admin', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const pool = await getPool();
    const counts = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM dbo.ORGANIZATIONS) AS total_orgs,
        (SELECT COUNT(*) FROM dbo.ORGANIZATIONS WHERE status = 'pending') AS pending_orgs,
        (SELECT COUNT(*) FROM dbo.EVENTS) AS total_events,
        (SELECT COUNT(*) FROM dbo.USERS) AS total_users,
        (SELECT COUNT(*) FROM dbo.REGISTRATIONS) AS total_registrations
    `);

    const monthly = await pool.request().query(`
      SELECT
        FORMAT(created_at, 'MMM') AS bulan,
        COUNT(*) AS peserta
      FROM dbo.REGISTRATIONS
      GROUP BY FORMAT(created_at, 'MMM'), YEAR(created_at), MONTH(created_at)
      ORDER BY YEAR(created_at), MONTH(created_at)
    `);

    return res.json({
      summary: counts.recordset[0],
      monthly: monthly.recordset,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
