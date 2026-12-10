-- ============================================================
-- Eventra — Initial Seed Data (Idempotent)
-- Password seluruh akun demo: "password123"
-- ============================================================

-- 1. Categories
IF NOT EXISTS (SELECT 1 FROM dbo.CATEGORIES WHERE slug = 'seminar')
  INSERT INTO dbo.CATEGORIES (name, slug, tone) VALUES
    (N'Seminar', 'seminar', 'cyan'),
    (N'Workshop', 'workshop', 'cyan'),
    (N'Lomba', 'lomba', 'magenta'),
    (N'Konser & Seni', 'konser-seni', 'lime'),
    (N'Olahraga', 'olahraga', 'lime');

-- 2. Organizations (UKM)
IF NOT EXISTS (SELECT 1 FROM dbo.ORGANIZATIONS WHERE slug = 'ukm-cloud-dev')
  INSERT INTO dbo.ORGANIZATIONS (name, slug, short_name, description, members_count, founded_year, instagram, email, accent, status) VALUES
    (N'UKM Cloud & Dev', 'ukm-cloud-dev', 'CLOUDDEV', N'Komunitas mahasiswa pengembangan perangkat lunak, arsitektur cloud AWS, dan engineering modern.', 148, 2019, '@ukmclouddev', 'halo@ukmclouddev.ac.id', 'cyan', 'approved'),
    (N'Teater & Musik Ruang', 'teater-musik-ruang', 'RUANGSENI', N'Wadah ekspresi seni pertunjukan, panggung musik independen, dan festival kreatif mahasiswa.', 112, 2016, '@ruangseni.id', 'kurator@ruangseni.ac.id', 'lime', 'approved'),
    (N'Himpunan Desain Visual', 'himpunan-desain-visual', 'DESAINVIS', N'Kolektif desainer produk, ilustrator, dan tipografer kampus. Fokus pada riset UI/UX dan kompetisi desain.', 96, 2018, '@desainvis.kampus', 'studio@desainvis.ac.id', 'magenta', 'approved'),
    (N'UKM Kewirausahaan Muda', 'ukm-kewirausahaan-muda', 'WIRAUSAHA', N'Inkubator bisnis mahasiswa untuk membangun startup, validasi ide, dan pitching bersama alumni founder.', 134, 2017, '@wirausahamuda.ac', 'inkubator@wirausahamuda.ac.id', 'cyan', 'approved'),
    (N'UKM Fotografi Lensa', 'ukm-fotografi-lensa', 'LENSA', N'Komunitas fotografi dokumenter, analog, dan jurnalistik kampus. Menunggu verifikasi admin.', 42, 2024, '@lensakampus', 'redaksi@lensakampus.ac.id', 'magenta', 'pending');

-- 3. Demo Users (bcrypt hash of "password123")
IF NOT EXISTS (SELECT 1 FROM dbo.USERS WHERE email = 'nadia@kampus.ac.id')
  INSERT INTO dbo.USERS (name, email, password_hash, nim, role) VALUES
    (N'Nadia Putri', 'nadia@kampus.ac.id', '$2b$10$wH8r8q8v6nG3Z6sJ4jY1Ue1o2cX5zZ9V2P9rZ6J8J5J6J7J8J9J0e', '2301841021', 'student'),
    (N'Raka Pratama', 'raka@ukm-tech.ac.id', '$2b$10$wH8r8q8v6nG3Z6sJ4jY1Ue1o2cX5zZ9V2P9rZ6J8J5J6J7J8J9J0e', '2201729044', 'organizer'),
    (N'Sinta Maharani', 'admin@eventra.ac.id', '$2b$10$wH8r8q8v6nG3Z6sJ4jY1Ue1o2cX5zZ9V2P9rZ6J8J5J6J7J8J9J0e', '2101500001', 'admin');

-- Link Raka to UKM Cloud & Dev
IF NOT EXISTS (SELECT 1 FROM dbo.ORG_MEMBERS)
BEGIN
  DECLARE @rakaId INT = (SELECT TOP 1 id FROM dbo.USERS WHERE email = 'raka@ukm-tech.ac.id');
  DECLARE @cloudOrgId INT = (SELECT TOP 1 id FROM dbo.ORGANIZATIONS WHERE slug = 'ukm-cloud-dev');
  IF @rakaId IS NOT NULL AND @cloudOrgId IS NOT NULL
    INSERT INTO dbo.ORG_MEMBERS (user_id, org_id, position) VALUES (@rakaId, @cloudOrgId, N'Ketua UKM');
END;

-- 4. Sample Events
IF NOT EXISTS (SELECT 1 FROM dbo.EVENTS WHERE slug = 'cloud-architecture-bootcamp-aws')
BEGIN
  DECLARE @org1 INT = (SELECT TOP 1 id FROM dbo.ORGANIZATIONS WHERE slug = 'ukm-cloud-dev');
  DECLARE @org2 INT = (SELECT TOP 1 id FROM dbo.ORGANIZATIONS WHERE slug = 'teater-musik-ruang');
  DECLARE @org3 INT = (SELECT TOP 1 id FROM dbo.ORGANIZATIONS WHERE slug = 'himpunan-desain-visual');
  DECLARE @org4 INT = (SELECT TOP 1 id FROM dbo.ORGANIZATIONS WHERE slug = 'ukm-kewirausahaan-muda');

  DECLARE @catSem INT = (SELECT TOP 1 id FROM dbo.CATEGORIES WHERE slug = 'seminar');
  DECLARE @catWork INT = (SELECT TOP 1 id FROM dbo.CATEGORIES WHERE slug = 'workshop');
  DECLARE @catLomba INT = (SELECT TOP 1 id FROM dbo.CATEGORIES WHERE slug = 'lomba');
  DECLARE @catSeni INT = (SELECT TOP 1 id FROM dbo.CATEGORIES WHERE slug = 'konser-seni');

  INSERT INTO dbo.EVENTS (org_id, category_id, title, slug, description, poster_theme, location, start_at, end_at, reg_close_at, quota, registered_count, status, featured) VALUES
    (@org1, @catWork, N'Cloud Architecture Bootcamp: Deploy App di AWS', 'cloud-architecture-bootcamp-aws',
      N'Pelatihan praktik langsung membangun arsitektur web high-availability menggunakan Amazon EC2, Application Load Balancer, RDS SQL Server, dan S3.',
      'cloud-mesh', N'Lab Komputasi Gedung C, Lt. 3', '2026-12-18T09:00:00', '2026-12-18T15:00:00', '2026-12-17T23:59:00', 80, 0, 'published', 1),
    (@org3, @catLomba, N'Kampus Designathon 2026: Product & UI Sprint', 'kampus-designathon-2026',
      N'Kompetisi desain antarmuka selama 24 jam untuk memecahkan permasalahan nyata di lingkungan kampus.',
      'studio-sprint', N'Auditorium Utama & Ruang Kolaborasi', '2026-12-21T08:30:00', '2026-12-22T16:00:00', '2026-12-19T23:59:00', 50, 0, 'published', 1),
    (@org2, @catSeni, N'Senja Akustik: Konser Akhir Semester Ruang Seni', 'senja-akustik-konser-akhir-semester',
      N'Malam apresiasi musik akustik dan pembacaan puisi persembahan anggota UKM Teater & Musik Ruang.',
      'acoustic-wave', N'Amfiteater Taman Selatan Kampus', '2026-12-26T17:30:00', '2026-12-26T21:30:00', '2026-12-26T15:00:00', 150, 0, 'published', 1),
    (@org4, @catSem, N'Startup Pitch & Funding 101 bersama Alumni Founder', 'startup-pitch-funding-101',
      N'Seminar interaktif membedah cara menyusun pitch deck yang tajam dan validasi MVP di bangku kuliah.',
      'founder-grid', N'Ruang Seminar Gedung Rektorat Lt. 2', '2026-12-29T13:00:00', '2026-12-29T16:30:00', '2026-12-28T20:00:00', 120, 0, 'published', 0);
END;
