-- ============================================================
-- Eventra — SQL Server Schema (Amazon RDS SQL Server Express)
-- ============================================================

IF OBJECT_ID('dbo.REGISTRATIONS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.REGISTRATIONS (
    id INT IDENTITY(1,1) PRIMARY KEY,
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    ticket_code NVARCHAR(32) NOT NULL UNIQUE,
    status NVARCHAR(20) NOT NULL DEFAULT 'registered'
      CHECK (status IN ('registered', 'cancelled', 'waitlist')),
    checked_in_at DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID('dbo.EVENTS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.EVENTS (
    id INT IDENTITY(1,1) PRIMARY KEY,
    org_id INT NOT NULL,
    category_id INT NOT NULL,
    title NVARCHAR(200) NOT NULL,
    slug NVARCHAR(220) NOT NULL UNIQUE,
    description NVARCHAR(MAX) NOT NULL,
    poster_url NVARCHAR(500) NULL DEFAULT '',
    poster_theme NVARCHAR(50) NOT NULL DEFAULT 'cloud-mesh',
    location NVARCHAR(255) NOT NULL,
    start_at DATETIME2 NOT NULL,
    end_at DATETIME2 NOT NULL,
    reg_close_at DATETIME2 NOT NULL,
    quota INT NOT NULL CHECK (quota > 0),
    registered_count INT NOT NULL DEFAULT 0 CHECK (registered_count >= 0),
    status NVARCHAR(20) NOT NULL DEFAULT 'published'
      CHECK (status IN ('draft', 'published', 'cancelled')),
    featured BIT NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID('dbo.CATEGORIES', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.CATEGORIES (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(80) NOT NULL,
    slug NVARCHAR(100) NOT NULL UNIQUE,
    tone NVARCHAR(20) NOT NULL DEFAULT 'cyan'
  );
END;

IF OBJECT_ID('dbo.ORG_MEMBERS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ORG_MEMBERS (
    user_id INT NOT NULL,
    org_id INT NOT NULL,
    position NVARCHAR(80) NOT NULL DEFAULT 'Pengurus',
    PRIMARY KEY (user_id, org_id)
  );
END;

IF OBJECT_ID('dbo.ORGANIZATIONS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.ORGANIZATIONS (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(120) NOT NULL,
    slug NVARCHAR(140) NOT NULL UNIQUE,
    short_name NVARCHAR(32) NOT NULL DEFAULT 'UKM',
    description NVARCHAR(MAX) NOT NULL DEFAULT '',
    logo_url NVARCHAR(500) NULL DEFAULT '',
    members_count INT NOT NULL DEFAULT 1,
    founded_year INT NOT NULL DEFAULT 2024,
    instagram NVARCHAR(80) NULL DEFAULT '',
    email NVARCHAR(160) NULL DEFAULT '',
    accent NVARCHAR(20) NOT NULL DEFAULT 'cyan',
    status NVARCHAR(20) NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID('dbo.USERS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.USERS (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(120) NOT NULL,
    email NVARCHAR(160) NOT NULL UNIQUE,
    password_hash NVARCHAR(255) NOT NULL,
    nim NVARCHAR(32) NULL DEFAULT '-',
    role NVARCHAR(20) NOT NULL DEFAULT 'student'
      CHECK (role IN ('student', 'organizer', 'admin')),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

-- Foreign Keys & Unique Constraints (idempotent)
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_ORG_MEMBERS_USER')
  ALTER TABLE dbo.ORG_MEMBERS ADD CONSTRAINT FK_ORG_MEMBERS_USER FOREIGN KEY (user_id) REFERENCES dbo.USERS(id) ON DELETE CASCADE;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_ORG_MEMBERS_ORG')
  ALTER TABLE dbo.ORG_MEMBERS ADD CONSTRAINT FK_ORG_MEMBERS_ORG FOREIGN KEY (org_id) REFERENCES dbo.ORGANIZATIONS(id) ON DELETE CASCADE;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_EVENTS_ORG')
  ALTER TABLE dbo.EVENTS ADD CONSTRAINT FK_EVENTS_ORG FOREIGN KEY (org_id) REFERENCES dbo.ORGANIZATIONS(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_EVENTS_CAT')
  ALTER TABLE dbo.EVENTS ADD CONSTRAINT FK_EVENTS_CAT FOREIGN KEY (category_id) REFERENCES dbo.CATEGORIES(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_REG_EVENT')
  ALTER TABLE dbo.REGISTRATIONS ADD CONSTRAINT FK_REG_EVENT FOREIGN KEY (event_id) REFERENCES dbo.EVENTS(id) ON DELETE CASCADE;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_REG_USER')
  ALTER TABLE dbo.REGISTRATIONS ADD CONSTRAINT FK_REG_USER FOREIGN KEY (user_id) REFERENCES dbo.USERS(id) ON DELETE CASCADE;

-- Constraint kritis PRD §8: 1 user tidak bisa daftar 2x di event yang sama
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_REGISTRATIONS_EVENT_USER')
  CREATE UNIQUE INDEX UQ_REGISTRATIONS_EVENT_USER ON dbo.REGISTRATIONS(event_id, user_id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_EVENTS_STATUS_START')
  CREATE INDEX IX_EVENTS_STATUS_START ON dbo.EVENTS(status, start_at);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_REGISTRATIONS_TICKET_CODE')
  CREATE INDEX IX_REGISTRATIONS_TICKET_CODE ON dbo.REGISTRATIONS(ticket_code);
