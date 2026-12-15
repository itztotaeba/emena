# Wedding Planner

Aplikasi perencana pernikahan pribadi untuk 2 orang.

## Fitur Utama

- **Login & Auth** - Supabase Auth dengan RLS
- **Dashboard** - Ringkasan anggaran, tabungan, timeline
- **Anggaran** - CRUD budget items dengan tracking
- **Tabungan** - CRUD savings + target bulanan
- **Timeline** - CRUD tasks dengan status (Belum/Sedang/Selesai)
- **Tamu** - CRUD guests dengan status kehadiran
- **Seserahan** - CRUD seserahan items dengan checklist
- **Vendor** - CRUD vendors dengan detail lengkap
  - Upload foto dari device (max 2MB, format JPG/PNG)
  - Checklist paket per kategori
  - Tracking pembayaran (DP, pelunasan, jatuh tempo)
  - Analisis perbandingan vendor dengan scoring
- **Audit Trail** - Tracking siapa yang menambah/edit data (username dari email)

## Setup

### 1. Supabase

Buat project baru di [Supabase](https://supabase.com), lalu jalankan file `supabase-setup.sql` di SQL Editor.

**ATAU** copy-paste SQL berikut di SQL Editor:

```sql
-- Enable RLS
ALTER TABLE wedding_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_target ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE seserahan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_photos ENABLE ROW LEVEL SECURITY;

-- Policies: hanya user yang terautentikasi yang bisa akses semua data
-- (Karena hanya 2 user yang terdaftar, semua data bisa diakses keduanya)

-- wedding_settings
CREATE POLICY "Enable all access for authenticated users" ON wedding_settings
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- budget_items
CREATE POLICY "Enable all access for authenticated users" ON budget_items
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- savings
CREATE POLICY "Enable all access for authenticated users" ON savings
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- savings_target
CREATE POLICY "Enable all access for authenticated users" ON savings_target
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- tasks
CREATE POLICY "Enable all access for authenticated users" ON tasks
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- guests
CREATE POLICY "Enable all access for authenticated users" ON guests
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- seserahan_items
CREATE POLICY "Enable all access for authenticated users" ON seserahan_items
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- vendors
CREATE POLICY "Enable all access for authenticated users" ON vendors
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- vendor_photos
CREATE POLICY "Enable all access for authenticated users" ON vendor_photos
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
```

### 2. Buat Tabel

Jalankan SQL berikut untuk membuat semua tabel:

```sql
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
```

### 3. Buat User

Di Supabase Dashboard > Authentication > Users, tambahkan 2 user (email + password) untuk kamu dan pasangan.

### 4. Environment Variables

Copy `.env.example` ke `.env` dan isi dengan credentials Supabase kamu:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 5. Jalankan

```bash
npm install
npm run dev
```

### 6. Migration Audit Trail & Enhanced Vendor

Jika kamu sudah memiliki database yang berjalan, jalankan file-file migration berikut di SQL Editor **secara berurutan**:

1. **`migration-audit-trail.sql`** - Menambahkan:
   - Audit trail (created_by, updated_by, updated_at)
   - Enhanced vendor fields
   - Profiles table
   - Auto-update triggers

2. **`migration-audit-text.sql`** - Mengubah tipe kolom audit dari UUID ke TEXT

### 7. Setup Supabase Storage (WAJIB untuk Upload Foto Vendor)

**⚠️ PENTING:** Jika Anda mendapat error "Gagal mengupload foto", ikuti panduan di **`SETUP_STORAGE.md`**

Langkah cepat:
1. Buat bucket `vendor-photos` di Supabase Dashboard → Storage
2. Set sebagai **Public bucket**
3. Jalankan SQL di **`SETUP_STORAGE.md`** untuk setup policies
4. Test upload foto vendor

### 8. Fix Audit Trail (Jika Tidak Realtime)

Jika audit trail tidak menampilkan waktu yang benar, jalankan **`fix-triggers.sql`** di SQL Editor untuk memastikan trigger `updated_at` sudah aktif.

### 8. Deploy

Push ke GitHub dan deploy ke Vercel. Jangan lupa tambahkan environment variables di Vercel dashboard.

## Troubleshooting

### ❌ Error 403 Forbidden atau "permission denied"

**Penyebab:** Role `authenticated` belum di-GRANT privilege ke tabel

**Solusi Cepat:**
1. Buka Supabase Dashboard → SQL Editor
2. Copy-paste isi file `quick-fix.sql`
3. Klik "Run"
4. Logout dan login kembali di aplikasi

**Atau jalankan manual:**
```sql
-- GRANT privileges ke authenticated role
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
```

### ❌ 404 Not Found saat Refresh

**Penyebab:** SPA routing tidak di-configure untuk fallback ke `index.html`

**Solusi:**
- File `vercel.json` sudah dibuat otomatis
- Jika deploy ulang, pastikan file ini ada di root project
- Atau tambahkan di Vercel Dashboard → Project Settings → Rewrites:
  - Source: `/(.*)`
  - Destination: `/index.html`

### Debug RLS

```sql
-- Cek apakah RLS sudah enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Cek policy yang sudah ada
SELECT * FROM pg_policies WHERE schemaname = 'public';

-- Cek apakah GRANT sudah ada
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' 
AND grantee = 'authenticated';
```
