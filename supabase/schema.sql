-- ============================================================
-- ARCHITECTES APP — Supabase Schema
-- Version: 1.0.0
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- COMPANIES (multi-tenant core)
-- ============================================================
CREATE TABLE companies (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  logo_url      TEXT,
  primary_color TEXT        NOT NULL DEFAULT '#1E40AF',
  owner_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- COMPANY SETTINGS (feature flags + branding)
-- ============================================================
CREATE TABLE company_settings (
  id                     UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id             UUID    NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  photos_enabled         BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_share_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROJECTS (chantiers)
-- ============================================================
CREATE TABLE projects (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name         TEXT        NOT NULL,
  client_name  TEXT        NOT NULL,
  client_email TEXT,
  client_token TEXT        NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  status       TEXT        NOT NULL DEFAULT 'active'
                           CHECK (status IN ('active', 'completed', 'archived')),
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PHASES
-- ============================================================
CREATE TABLE phases (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  company_id  UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  type        TEXT        NOT NULL CHECK (type IN ('interieur', 'exterieur')),
  order_index INTEGER     NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE TABLE transactions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  phase_id    UUID        NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
  company_id  UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  type        TEXT        NOT NULL CHECK (type IN ('income', 'expense')),
  category    TEXT        CHECK (category IN ('ouvrier', 'materiel', 'autre')),
  amount      DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  description TEXT,
  date        DATE        NOT NULL DEFAULT CURRENT_DATE,
  photo_url   TEXT,
  local_id    TEXT,       -- used for offline sync deduplication
  synced      BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_projects_company_id   ON projects(company_id);
CREATE INDEX idx_projects_token        ON projects(client_token);
CREATE INDEX idx_phases_project_id     ON phases(project_id);
CREATE INDEX idx_transactions_project  ON transactions(project_id);
CREATE INDEX idx_transactions_phase    ON transactions(phase_id);
CREATE INDEX idx_transactions_date     ON transactions(date DESC);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE companies         ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases            ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions      ENABLE ROW LEVEL SECURITY;

-- Companies: owner only
CREATE POLICY "companies_owner_select" ON companies FOR SELECT USING (owner_id = auth.uid());
CREATE POLICY "companies_owner_insert" ON companies FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "companies_owner_update" ON companies FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "companies_owner_delete" ON companies FOR DELETE USING (owner_id = auth.uid());

-- Company settings: owner only
CREATE POLICY "settings_owner_all" ON company_settings FOR ALL
  USING (company_id IN (SELECT id FROM companies WHERE owner_id = auth.uid()));

-- Projects: owner full access + public read by token
CREATE POLICY "projects_owner_all" ON projects FOR ALL
  USING (company_id IN (SELECT id FROM companies WHERE owner_id = auth.uid()));
CREATE POLICY "projects_public_read" ON projects FOR SELECT
  TO anon USING (TRUE); -- filter by token at app level

-- Phases: owner full access + public read
CREATE POLICY "phases_owner_all" ON phases FOR ALL
  USING (company_id IN (SELECT id FROM companies WHERE owner_id = auth.uid()));
CREATE POLICY "phases_public_read" ON phases FOR SELECT
  TO anon USING (TRUE);

-- Transactions: owner full access + public read
CREATE POLICY "transactions_owner_all" ON transactions FOR ALL
  USING (company_id IN (SELECT id FROM companies WHERE owner_id = auth.uid()));
CREATE POLICY "transactions_public_read" ON transactions FOR SELECT
  TO anon USING (TRUE);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- 1. Auto-create company + settings when user signs up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  new_company_id UUID;
BEGIN
  INSERT INTO companies (name, owner_id, primary_color)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'Mon Entreprise'),
    NEW.id,
    '#1E40AF'
  )
  RETURNING id INTO new_company_id;

  INSERT INTO company_settings (company_id)
  VALUES (new_company_id);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2. Auto-create default phases when project is created
CREATE OR REPLACE FUNCTION create_default_phases()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO phases (project_id, company_id, name, type, order_index)
  VALUES
    -- Intérieur
    (NEW.id, NEW.company_id, 'Carcasse',               'interieur', 1),
    (NEW.id, NEW.company_id, 'Lissage et plafond',     'interieur', 2),
    (NEW.id, NEW.company_id, 'Électricité (frottage)', 'interieur', 3),
    (NEW.id, NEW.company_id, 'Revêtement',             'interieur', 4),
    (NEW.id, NEW.company_id, 'Menuiserie / Aluminium', 'interieur', 5),
    (NEW.id, NEW.company_id, 'Peinture',               'interieur', 6),
    -- Extérieur
    (NEW.id, NEW.company_id, 'Terrassement',           'exterieur', 7),
    (NEW.id, NEW.company_id, 'Piscine',                'exterieur', 8),
    (NEW.id, NEW.company_id, 'Clôture',                'exterieur', 9),
    (NEW.id, NEW.company_id, 'Garage',                 'exterieur', 10),
    (NEW.id, NEW.company_id, 'Jardinage',              'exterieur', 11);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_project_created
  AFTER INSERT ON projects
  FOR EACH ROW EXECUTE FUNCTION create_default_phases();

-- 3. Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- STORAGE (Supabase Dashboard > Storage)
-- Run these after creating the bucket manually OR via API
-- ============================================================

-- Create bucket via SQL (if supported by your Supabase version):
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('receipts', 'receipts', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']);

-- Storage policies (run in Dashboard > Storage > Policies)
-- CREATE POLICY "auth_upload_receipts" ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'receipts' AND auth.role() = 'authenticated');
-- CREATE POLICY "public_read_receipts" ON storage.objects FOR SELECT
--   USING (bucket_id = 'receipts');
-- CREATE POLICY "owner_delete_receipts" ON storage.objects FOR DELETE
--   USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);
