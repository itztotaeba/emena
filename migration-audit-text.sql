-- ============================================
-- MIGRATION: Change audit columns from UUID to TEXT
-- ============================================
-- Mengubah kolom created_by dan updated_by dari UUID ke TEXT
-- agar bisa menyimpan username (email sebelum @)

-- STEP 1: Drop foreign key constraints terlebih dahulu
ALTER TABLE budget_items DROP CONSTRAINT IF EXISTS budget_items_created_by_fkey;
ALTER TABLE budget_items DROP CONSTRAINT IF EXISTS budget_items_updated_by_fkey;

ALTER TABLE savings DROP CONSTRAINT IF EXISTS savings_created_by_fkey;
ALTER TABLE savings DROP CONSTRAINT IF EXISTS savings_updated_by_fkey;

ALTER TABLE savings_target DROP CONSTRAINT IF EXISTS savings_target_created_by_fkey;
ALTER TABLE savings_target DROP CONSTRAINT IF EXISTS savings_target_updated_by_fkey;

ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_created_by_fkey;
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_updated_by_fkey;

ALTER TABLE guests DROP CONSTRAINT IF EXISTS guests_created_by_fkey;
ALTER TABLE guests DROP CONSTRAINT IF EXISTS guests_updated_by_fkey;

ALTER TABLE seserahan_items DROP CONSTRAINT IF EXISTS seserahan_items_created_by_fkey;
ALTER TABLE seserahan_items DROP CONSTRAINT IF EXISTS seserahan_items_updated_by_fkey;

ALTER TABLE vendors DROP CONSTRAINT IF EXISTS vendors_created_by_fkey;
ALTER TABLE vendors DROP CONSTRAINT IF EXISTS vendors_updated_by_fkey;

ALTER TABLE vendor_photos DROP CONSTRAINT IF EXISTS vendor_photos_created_by_fkey;

-- STEP 2: Ubah tipe kolom dari UUID ke TEXT
ALTER TABLE budget_items ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE budget_items ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE savings ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE savings ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE savings_target ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE savings_target ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE tasks ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE tasks ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE guests ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE guests ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE seserahan_items ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE seserahan_items ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE vendors ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE vendors ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

ALTER TABLE vendor_photos ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;

-- SELESAI! Kolom audit sekarang bertipe TEXT untuk menyimpan username.
