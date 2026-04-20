-- ============================================================
-- Migration: add share_slug to projects
-- Run this in Supabase > SQL Editor BEFORE deploying the code.
-- ============================================================

-- 1. Add the column (nullable first so existing rows don't error)
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS share_slug TEXT;

-- 2. Generate slugs for ALL existing projects
--    Format: "chantier-" + first 8 chars of client_token
--    e.g. "chantier-dd0023c3"
--    New projects created via the app will get prettier slugs (see projects.service.ts).
UPDATE projects
SET share_slug = 'chantier-' || SUBSTRING(client_token FROM 1 FOR 8)
WHERE share_slug IS NULL;

-- 3. Add uniqueness constraint + NOT NULL now that all rows are filled
ALTER TABLE projects
  ALTER COLUMN share_slug SET NOT NULL;

ALTER TABLE projects
  ADD CONSTRAINT projects_share_slug_unique UNIQUE (share_slug);

-- 4. Index for fast lookup by slug (used by the serverless function)
CREATE INDEX IF NOT EXISTS idx_projects_share_slug ON projects(share_slug);

-- ============================================================
-- Verify
-- ============================================================
SELECT id, name, client_name, share_slug FROM projects LIMIT 10;
