-- ============================================
-- WEDDING PLANNER - SUPABASE SETUP
-- ============================================

-- 1. CREATE TABLES
-- ============================================

CREATE TABLE wedding_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_name TEXT,
  wedding_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE budget_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT,
  estimated DECIMAL NOT NULL,
  actual DECIMAL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE savings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT,
  amount DECIMAL NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE savings_target (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month DATE NOT NULL,
  target DECIMAL NOT NULL
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('todo','in_progress','done')),
  due_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  pax INTEGER NOT NULL DEFAULT 1,
  status TEXT CHECK (status IN ('no_response','attending','not_attending')),
  category TEXT,
  circle TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE seserahan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT,
  price DECIMAL,
  shop_link TEXT,
  is_bought BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT,
  contact TEXT,
  notes TEXT,
  group_label TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE vendor_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE wedding_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_target ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE seserahan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_photos ENABLE ROW LEVEL SECURITY;

-- 3. CREATE RLS POLICIES
-- ============================================
-- Policy ini mengizinkan semua user yang terautentikasi untuk mengakses semua data
-- Karena aplikasi ini hanya untuk 2 orang (kamu & pasangan), ini aman

-- wedding_settings
CREATE POLICY "authenticated_all_wedding_settings" ON wedding_settings
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- budget_items
CREATE POLICY "authenticated_all_budget_items" ON budget_items
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- savings
CREATE POLICY "authenticated_all_savings" ON savings
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- savings_target
CREATE POLICY "authenticated_all_savings_target" ON savings_target
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- tasks
CREATE POLICY "authenticated_all_tasks" ON tasks
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- guests
CREATE POLICY "authenticated_all_guests" ON guests
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- seserahan_items
CREATE POLICY "authenticated_all_seserahan_items" ON seserahan_items
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- vendors
CREATE POLICY "authenticated_all_vendors" ON vendors
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- vendor_photos
CREATE POLICY "authenticated_all_vendor_photos" ON vendor_photos
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 4. GRANT PRIVILEGES
-- ============================================
-- Ini WAJIB! Tanpa GRANT, RLS policy tidak akan berfungsi
-- Memberikan akses ke role 'authenticated' untuk semua tabel

GRANT SELECT, INSERT, UPDATE, DELETE ON wedding_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON budget_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings_target TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON guests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON seserahan_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vendors TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vendor_photos TO authenticated;

-- Grant usage pada sequences (untuk auto-increment ID)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 5. CREATE USERS
-- ============================================
-- Buat 2 user di Supabase Dashboard > Authentication > Users
-- User 1: email kamu + password
-- User 2: email pasangan + password

-- SELESAI! Aplikasi siap digunakan.
