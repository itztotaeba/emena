-- ============================================
-- QUICK FIX: GRANT PRIVILEGES
-- ============================================
-- Jalankan ini jika muncul error "permission denied" atau 403 Forbidden

GRANT SELECT, INSERT, UPDATE, DELETE ON wedding_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON budget_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings_target TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON guests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON seserahan_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vendors TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vendor_photos TO authenticated;

GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================
-- ENABLE RLS & CREATE POLICIES
-- ============================================
-- Jalankan ini jika tabel belum di-enable RLS

ALTER TABLE wedding_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_target ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE seserahan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_photos ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (untuk menghindari duplikasi)
DROP POLICY IF EXISTS "authenticated_all_wedding_settings" ON wedding_settings;
DROP POLICY IF EXISTS "authenticated_all_budget_items" ON budget_items;
DROP POLICY IF EXISTS "authenticated_all_savings" ON savings;
DROP POLICY IF EXISTS "authenticated_all_savings_target" ON savings_target;
DROP POLICY IF EXISTS "authenticated_all_tasks" ON tasks;
DROP POLICY IF EXISTS "authenticated_all_guests" ON guests;
DROP POLICY IF EXISTS "authenticated_all_seserahan_items" ON seserahan_items;
DROP POLICY IF EXISTS "authenticated_all_vendors" ON vendors;
DROP POLICY IF EXISTS "authenticated_all_vendor_photos" ON vendor_photos;

-- Create policies
CREATE POLICY "authenticated_all_wedding_settings" ON wedding_settings FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_budget_items" ON budget_items FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_savings" ON savings FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_savings_target" ON savings_target FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_tasks" ON tasks FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_guests" ON guests FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_seserahan_items" ON seserahan_items FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_vendors" ON vendors FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated_all_vendor_photos" ON vendor_photos FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
