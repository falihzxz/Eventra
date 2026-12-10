/**
 * Inisialisasi database SQL Server (auto-create DB + schema + seed + real bcrypt hash).
 * Jalankan di EC2 web-1: npm run db:init
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import sql from 'mssql';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function makeConfig(database) {
  return {
    server: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 1433),
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    database,
    options: {
      encrypt: process.env.DB_ENCRYPT !== 'false',
      trustServerCertificate: process.env.DB_TRUST_CERT !== 'false',
      connectTimeout: 15000,
      requestTimeout: 30000,
    },
  };
}

async function run() {
  const targetDb = process.env.DB_NAME || 'eventra';
  if (!/^[a-zA-Z0-9_]+$/.test(targetDb)) {
    throw new Error(`Nama database tidak valid: ${targetDb}`);
  }

  console.log(`1/4 Menghubungkan ke SQL Server (${process.env.DB_HOST}) [master]...`);
  const masterPool = await new sql.ConnectionPool(makeConfig('master')).connect();
  await masterPool
    .request()
    .query(`IF DB_ID(N'${targetDb}') IS NULL CREATE DATABASE [${targetDb}];`);
  await masterPool.close();
  console.log(`    Database [${targetDb}] siap.`);

  console.log(`2/4 Menghubungkan ke database [${targetDb}]...`);
  const pool = await new sql.ConnectionPool(makeConfig(targetDb)).connect();

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  console.log('3/4 Menjalankan schema.sql...');
  await pool.request().batch(schemaSql);

  const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  console.log('4/4 Menjalankan seed.sql & hash bcrypt akun demo...');
  await pool.request().batch(seedSql);

  const realHash = await bcrypt.hash('password123', 10);
  await pool
    .request()
    .input('hash', sql.NVarChar, realHash)
    .query(
      "UPDATE dbo.USERS SET password_hash = @hash WHERE email IN ('nadia@kampus.ac.id', 'raka@ukm-tech.ac.id', 'admin@eventra.ac.id')"
    );

  await pool.close();
  console.log('\nSelesai! Database Eventra di RDS siap digunakan.');
  console.log('Akun demo (password: password123):');
  console.log('  - Student  : nadia@kampus.ac.id');
  console.log('  - Organizer: raka@ukm-tech.ac.id');
  console.log('  - Admin    : admin@eventra.ac.id');
}

run().catch((err) => {
  console.error('Gagal inisialisasi DB:', err.message);
  process.exit(1);
});
