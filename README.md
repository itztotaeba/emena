# Wedding Planner

Aplikasi perencana pernikahan pribadi untuk 2 orang.

## Setup

### 1. Supabase

Buat project baru di [Supabase](https://supabase.com), lalu jalankan SQL berikut di SQL Editor:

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

CREATE POLICY "Authenticated users can view wedding_settings" ON wedding_settings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert wedding_settings" ON wedding_settings FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update wedding_settings" ON wedding_settings FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view budget_items" ON budget_items FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert budget_items" ON budget_items FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update budget_items" ON budget_items FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete budget_items" ON budget_items FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view savings" ON savings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert savings" ON savings FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update savings" ON savings FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete savings" ON savings FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view savings_target" ON savings_target FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert savings_target" ON savings_target FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update savings_target" ON savings_target FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete savings_target" ON savings_target FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view tasks" ON tasks FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert tasks" ON tasks FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update tasks" ON tasks FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete tasks" ON tasks FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view guests" ON guests FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert guests" ON guests FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update guests" ON guests FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete guests" ON guests FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view seserahan_items" ON seserahan_items FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert seserahan_items" ON seserahan_items FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update seserahan_items" ON seserahan_items FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete seserahan_items" ON seserahan_items FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view vendors" ON vendors FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert vendors" ON vendors FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update vendors" ON vendors FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete vendors" ON vendors FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view vendor_photos" ON vendor_photos FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can insert vendor_photos" ON vendor_photos FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update vendor_photos" ON vendor_photos FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete vendor_photos" ON vendor_photos FOR DELETE USING (auth.role() = 'authenticated');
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

### 6. Deploy

Push ke GitHub dan deploy ke Vercel. Jangan lupa tambahkan environment variables di Vercel dashboard.
