# 🔧 Solusi untuk 2 Issue Utama

## Issue 1: Audit Trail Tidak Realtime

### Masalah
Setelah edit data, waktu "last edit" tidak langsung update, harus refresh atau menunggu beberapa saat.

### Penyebab
Trigger `updated_at` di database belum aktif atau belum di-create.

### Solusi
Jalankan file **`fix-triggers.sql`** di Supabase SQL Editor:

1. Buka **Supabase Dashboard** → **SQL Editor**
2. Copy-paste isi file `fix-triggers.sql`
3. Klik **"Run"**
4. Test: Edit data apapun, waktu "last edit" seharusnya langsung update

### Verifikasi
Setelah jalankan SQL, cek apakah trigger sudah aktif:
```sql
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
AND trigger_name LIKE 'update_%_updated_at';
```

Harusnya muncul 7 trigger (untuk budget_items, savings, savings_target, tasks, guests, seserahan_items, vendors).

---

## Issue 2: Upload Foto Vendor Gagal

### Masalah
Saat upload foto vendor, muncul notifikasi "Gagal mengupload foto".

### Penyebab
**Supabase Storage belum di-setup.** Ini WAJIB dilakukan agar fitur upload foto bisa berfungsi.

### Solusi (5 Menit)

#### Step 1: Buat Storage Bucket
1. Buka **Supabase Dashboard** → **Storage** (sidebar kiri)
2. Klik **"+ New bucket"**
3. Isi form:
   ```
   Name: vendor-photos
   Public bucket: ✅ CENTANG (WAJIB!)
   File size limit: 2097152
   Allowed MIME types: image/jpeg, image/jpg, image/png
   ```
4. Klik **"Create bucket"**

#### Step 2: Setup Storage Policies
1. Klik bucket **`vendor-photos`** yang baru terbuat
2. Klik tab **"Policies"**
3. Klik **"+ New policy"** → **"Create a policy from scratch"**
4. Copy-paste SQL berikut:

```sql
-- POLICY 1: Public Access (untuk melihat foto)
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'vendor-photos');

-- POLICY 2: Authenticated users can upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'vendor-photos');

-- POLICY 3: Authenticated users can delete
CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'vendor-photos');

-- POLICY 4: Authenticated users can update
CREATE POLICY "Authenticated users can update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'vendor-photos');
```

5. Klik **"Review"** → **"Save policy"**

#### Step 3: Test Upload
1. Buka aplikasi wedding planner
2. Login
3. Buka menu **Vendor**
4. Klik **"Tambah Vendor"** atau edit vendor yang ada
5. Scroll ke bagian **"Foto Vendor"**
6. Klik tombol **"+ Upload Foto"**
7. Pilih file JPG/PNG (max 2MB)
8. Harusnya berhasil upload! ✅

### Verifikasi
Cek apakah file sudah ter-upload:
```sql
SELECT name, bucket_id, created_at
FROM storage.objects
WHERE bucket_id = 'vendor-photos'
ORDER BY created_at DESC;
```

### Troubleshooting

**Error: "Bucket not found"**
- Pastikan nama bucket persis: `vendor-photos` (lowercase, dengan dash)

**Error: "Permission denied"**
- Pastikan 4 policies sudah di-create
- Logout dan login ulang

**Error: "File too large"**
- File melebihi 2MB
- Compress foto terlebih dahulu

**Error: "Invalid file type"**
- Gunakan JPG, JPEG, atau PNG saja

---

## 📋 Checklist Setup

### Untuk Audit Trail:
- [ ] Jalankan `fix-triggers.sql` di SQL Editor
- [ ] Verifikasi 7 trigger sudah aktif
- [ ] Test edit data, waktu "last edit" langsung update

### Untuk Upload Foto:
- [ ] Buat bucket `vendor-photos` di Storage
- [ ] Set bucket sebagai **Public**
- [ ] Jalankan SQL untuk 4 policies
- [ ] Verifikasi policies sudah aktif
- [ ] Test upload foto vendor berhasil

---

## 📚 Dokumentasi Lengkap

- **Setup Storage**: Lihat file `SETUP_STORAGE.md`
- **Fix Triggers**: Lihat file `fix-triggers.sql`
- **Migration**: Lihat file `migration-audit-trail.sql` dan `migration-audit-text.sql`

---

## ✅ Kedua Issue Selesai!

Setelah jalankan kedua solusi di atas:
1. ✅ Audit trail akan menampilkan waktu "last edit" secara realtime
2. ✅ Upload foto vendor akan berfungsi normal

Jika masih ada masalah, cek console browser (F12) untuk melihat error detail.
