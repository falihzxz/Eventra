/**
 * Inisialisasi database SQL Server (schema + seed + real bcrypt hash untuk akun demo).
 * Jalankan: npm --prefix server run db:init
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import { getPool, sql, closePool } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  console.log('Menghubungkan ke SQL Server...');
  const pool = await getPool();

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  console.log('Menjalankan schema.sql...');
  await pool.request().batch(schemaSql);

  const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  console.log('Menjalankan seed.sql...');
  await pool.request().batch(seedSql);

  // Pastikan password demo "password123" memakai hash bcrypt valid
  const realHash = await bcrypt.hash('password123', 10);
  await pool
    .request()
    .input('hash', sql.NVarChar, realHash)
    .query(
      "UPDATE dbo.USERS SET password_hash = @hash WHERE email IN ('nadia@kampus.ac.id', 'raka@ukm-tech.ac.id', 'admin@eventra.ac.id')"
    );

  console.log('Selesai! Schema & data seed berhasil diinisialisasi.');
  console.log('Akun demo (password: password123):');
  console.log('  - Student  : nadia@kampus.ac.id');
  console.log('  - Organizer: raka@ukm-tech.ac.id');
  console.log('  - Admin    : admin@eventra.ac.id');
  await closePool();
}

run().catch((err) => {
  console.error('Gagal inisialisasi DB:', err.message);
  process.exit(1);
});
