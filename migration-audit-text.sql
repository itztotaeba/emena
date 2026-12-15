-- ============================================
-- MIGRATION: Change audit columns from UUID to TEXT
-- ============================================
-- Mengubah kolom created_by dan updated_by dari UUID ke TEXT
-- agar bisa menyimpan username (email sebelum @)

-- budget_items
ALTER TABLE budget_items ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE budget_items ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- savings
ALTER TABLE savings ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE savings ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- savings_target
ALTER TABLE savings_target ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE savings_target ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- tasks
ALTER TABLE tasks ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE tasks ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- guests
ALTER TABLE guests ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE guests ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- seserahan_items
ALTER TABLE seserahan_items ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE seserahan_items ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- vendors
ALTER TABLE vendors ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE vendors ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;

-- vendor_photos
ALTER TABLE vendor_photos ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;

-- SELESAI! Kolom audit sekarang bertipe TEXT untuk menyimpan username.
