# 🚨 PENTING: Setup Supabase Storage untuk Upload Foto Vendor

Jika Anda mendapat error **"Gagal mengupload foto"** saat upload foto vendor, itu karena **Supabase Storage belum di-setup**.

## ⚡ Quick Setup (5 Menit)

### Step 1: Buat Storage Bucket

1. Buka **Supabase Dashboard**: https://supabase.com/dashboard/
2. Pilih project wedding planner Anda
3. Klik menu **Storage** di sidebar kiri (ikon gambar)
4. Klik tombol **"+ New bucket"** (biru, pojok kanan atas)
5. Isi form:
   ```
   Name: vendor-photos
   Public bucket: ✅ CENTANG (WAJIB!)
   File size limit: 2097152
   Allowed MIME types: image/jpeg, image/jpg, image/png
   ```
6. Klik **"Create bucket"**

### Step 2: Setup Storage Policies (WAJIB!)

1. Setelah bucket terbuat, klik bucket **`vendor-photos`**
2. Klik tab **"Policies"**
3. Klik **"+ New policy"** → **"Create a policy from scratch"**
4. Copy-paste SQL berikut ke SQL editor:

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

### Step 3: Verifikasi

Jalankan query ini di **SQL Editor** untuk memastikan policies sudah aktif:

```sql
SELECT policyname, tablename, cmd, roles
FROM pg_policies
WHERE tablename = 'objects'
AND schemaname = 'storage';
```

Harusnya muncul 4 policies untuk bucket `vendor-photos`.

### Step 4: Test Upload

1. Buka aplikasi wedding planner
2. Login
3. Buka menu **Vendor**
4. Klik **"Tambah Vendor"** atau edit vendor yang ada
5. Scroll ke bagian **"Foto Vendor"**
6. Klik tombol **"+ Upload Foto"**
7. Pilih file JPG/PNG (max 2MB)
8. Harusnya berhasil upload! ✅

## 🔍 Troubleshooting

### Error: "Bucket not found"
**Solusi:**
- Pastikan nama bucket persis: `vendor-photos` (lowercase, dengan dash)
- Cek di Storage → bucket sudah terbuat

### Error: "Permission denied" atau "403"
**Solusi:**
- Pastikan 4 policies sudah di-create (lihat Step 2)
- Pastikan user sudah login (cek di Authentication → Users)
- Logout dan login ulang

### Error: "File too large"
**Solusi:**
- File melebihi 2MB
- Compress foto terlebih dahulu (gunakan tinypng.com atau tools lain)

### Error: "Invalid file type"
**Solusi:**
- Format file tidak didukung
- Gunakan JPG, JPEG, atau PNG saja
- Jangan gunakan WEBP, GIF, atau format lain

### Upload berhasil tapi foto tidak muncul
**Solusi:**
- Refresh halaman (Ctrl+F5 atau Cmd+Shift+R)
- Cek di Storage → vendor-photos → apakah file sudah ada
- Cek console browser untuk error

## 📊 Cek Status Storage

Jalankan query ini untuk melihat file yang sudah di-upload:

```sql
SELECT 
  name,
  bucket_id,
  owner,
  created_at,
  metadata
FROM storage.objects
WHERE bucket_id = 'vendor-photos'
ORDER BY created_at DESC;
```

## 🗑️ Cleanup Foto Lama

Jika ingin hapus semua foto dari storage:

```sql
DELETE FROM storage.objects
WHERE bucket_id = 'vendor-photos';
```

**⚠️ PERINGATAN:** Ini akan hapus SEMUA foto vendor! Backup dulu jika perlu.

## 📝 Catatan Penting

1. **Bucket harus PUBLIC** - Agar foto bisa ditampilkan di aplikasi
2. **Policies WAJIB** - Tanpa policies, upload akan gagal
3. **Max 5 foto per vendor** - Sudah dibatasi di aplikasi
4. **Max 2MB per foto** - Sudah divalidasi di aplikasi
5. **Format JPG/PNG saja** - Sudah divalidasi di aplikasi

## ✅ Checklist Setup

- [ ] Bucket `vendor-photos` sudah terbuat
- [ ] Bucket di-set sebagai **Public**
- [ ] Policy "Public Access" sudah aktif
- [ ] Policy "Authenticated users can upload" sudah aktif
- [ ] Policy "Authenticated users can delete" sudah aktif
- [ ] Policy "Authenticated users can update" sudah aktif
- [ ] Test upload foto berhasil

Jika semua checklist sudah ✅, upload foto vendor seharusnya berfungsi normal!
