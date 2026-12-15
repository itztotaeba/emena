import { supabase } from '../lib/supabase';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png'];
const BUCKET_NAME = 'vendor-photos';

export function validatePhotoFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `Ukuran file terlalu besar (maksimal 2MB). Ukuran file: ${(file.size / 1024 / 1024).toFixed(2)}MB`;
  }
  
  if (!ALLOWED_FORMATS.includes(file.type)) {
    return `Format file tidak didukung. Gunakan JPG, JPEG, atau PNG`;
  }
  
  return null;
}

export async function uploadVendorPhoto(file: File, vendorId: string): Promise<string> {
  const error = validatePhotoFile(file);
  if (error) throw new Error(error);
  
  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${vendorId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
  const filePath = `${fileName}`;
  
  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
  
  if (uploadError) {
    console.error('Upload error:', uploadError);
    throw new Error('Gagal mengupload foto. Silakan coba lagi.');
  }
  
  // Get public URL
  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);
  
  return data.publicUrl;
}

export async function deleteVendorPhoto(photoUrl: string): Promise<void> {
  try {
    // Extract file path from URL
    const urlParts = photoUrl.split('/storage/v1/object/public/');
    if (urlParts.length < 2) return;
    
    const filePath = urlParts[1].replace(`${BUCKET_NAME}/`, '');
    
    // Delete from storage
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);
  } catch (error) {
    console.error('Error deleting photo:', error);
  }
}

export async function deleteAllVendorPhotos(vendorId: string, photos: string[]): Promise<void> {
  for (const photoUrl of photos) {
    await deleteVendorPhoto(photoUrl);
  }
}
