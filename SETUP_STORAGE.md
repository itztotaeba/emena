# Setup Supabase Storage untuk Foto Vendor

## Langkah-langkah Setup

### 1. Buat Storage Bucket

1. Buka **Supabase Dashboard** → Pilih project Anda
2. Klik menu **Storage** di sidebar kiri
3. Klik tombol **New bucket**
4. Isi form:
   - **Name**: `vendor-photos`
   - **Public bucket**: ✅ Centang (Public)
   - **File size limit**: `2097152` (2MB dalam bytes)
   - **Allowed MIME types**: `image/jpeg, image/jpg, image/png`
5. Klik **Create bucket**

### 2. Setup Storage Policies

Jalankan SQL berikut di **SQL Editor**:

```sql
-- Policy untuk membaca foto (public)
CREATE POLICY "Public Access" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'vendor-photos');

-- Policy untuk upload foto (hanya authenticated users)
CREATE POLICY "Authenticated users can upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'vendor-photos');

-- Policy untuk delete foto (hanya authenticated users)
CREATE POLICY "Authenticated users can delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'vendor-photos');
```

### 3. Verifikasi Setup

Setelah setup selesai:
1. Cek di **Storage** → `vendor-photos` bucket sudah terbuat
2. Cek di **Policies** → 3 policy sudah aktif
3. Test upload foto vendor di aplikasi

## Struktur Folder di Storage

Foto vendor akan disimpan dengan struktur:
```
vendor-photos/
  └── {vendor_id}/
      ├── {timestamp}-{random}.{ext}
      ├── {timestamp}-{random}.{ext}
      └── ...
```

Contoh:
```
vendor-photos/
  └── abc123-def456/
      ├── 1703123456-photo1.jpg
      └── 1703123789-photo2.png
```

## Validasi File

Aplikasi sudah melakukan validasi:
- ✅ Format: JPG, JPEG, PNG saja
- ✅ Ukuran: Maksimal 2MB per file
- ✅ Jumlah: Maksimal 5 foto per vendor

## Troubleshooting

### Error "Bucket not found"
- Pastikan bucket `vendor-photos` sudah terbuat
- Cek nama bucket harus persis `vendor-photos` (lowercase, dengan dash)

### Error "Permission denied"
- Cek policies sudah di-create dengan benar
- Pastikan user sudah login (authenticated)

### Error "File too large"
- File melebihi 2MB
- Compress foto sebelum upload

### Error "Invalid file type"
- Format file tidak didukung
- Gunakan JPG, JPEG, atau PNG saja

## Cleanup Foto

Ketika vendor dihapus, foto-fotonya juga akan otomatis dihapus dari storage melalui fungsi `deleteVendorPhoto()` di `src/helpers/vendorPhotos.ts`.
