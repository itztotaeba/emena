-- ============================================
-- MIGRATION: Add Audit Trail & Enhanced Vendor
-- ============================================

-- 1. ADD AUDIT FIELDS TO ALL TABLES
-- ============================================

-- budget_items
ALTER TABLE budget_items ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE budget_items ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE budget_items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- savings
ALTER TABLE savings ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE savings ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE savings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- savings_target
ALTER TABLE savings_target ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE savings_target ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE savings_target ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- guests
ALTER TABLE guests ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE guests ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE guests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- seserahan_items
ALTER TABLE seserahan_items ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE seserahan_items ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE seserahan_items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- vendors
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- vendor_photos
ALTER TABLE vendor_photos ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- 2. ENHANCE VENDORS TABLE
-- ============================================

ALTER TABLE vendors ADD COLUMN IF NOT EXISTS type TEXT CHECK (type IN ('All-in', 'Satuan')) DEFAULT 'Satuan';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS contact_wa TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS deal_price DECIMAL DEFAULT 0;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS dp_amount DECIMAL DEFAULT 0;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS due_date_dp DATE;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS due_date_final DATE;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS contract_status TEXT CHECK (contract_status IN ('Belum Kontrak', 'Sudah DP', 'Lunas')) DEFAULT 'Belum Kontrak';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5);
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS review TEXT;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '{}';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS custom_checklist JSONB DEFAULT '[]';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]';

-- 3. CREATE PROFILES TABLE (for user names)
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS for profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Grant privileges
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

-- RLS policies for profiles
DROP POLICY IF EXISTS "authenticated_all_profiles" ON profiles;
CREATE POLICY "authenticated_all_profiles" ON profiles
  FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 4. CREATE FUNCTION TO AUTO-UPDATE updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
DROP TRIGGER IF EXISTS update_budget_items_updated_at ON budget_items;
CREATE TRIGGER update_budget_items_updated_at
  BEFORE UPDATE ON budget_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_savings_updated_at ON savings;
CREATE TRIGGER update_savings_updated_at
  BEFORE UPDATE ON savings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_savings_target_updated_at ON savings_target;
CREATE TRIGGER update_savings_target_updated_at
  BEFORE UPDATE ON savings_target
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_guests_updated_at ON guests;
CREATE TRIGGER update_guests_updated_at
  BEFORE UPDATE ON guests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_seserahan_items_updated_at ON seserahan_items;
CREATE TRIGGER update_seserahan_items_updated_at
  BEFORE UPDATE ON seserahan_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendors_updated_at ON vendors;
CREATE TRIGGER update_vendors_updated_at
  BEFORE UPDATE ON vendors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. VERIFY TRIGGERS
-- ============================================
-- Cek apakah trigger sudah di-create
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
AND trigger_name LIKE 'update_%_updated_at';

-- SELESAI! Migration berhasil dijalankan.
