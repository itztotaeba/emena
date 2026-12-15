import { supabase } from '../lib/supabase';

export interface AuditInfo {
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export async function getUserEmail(userId: string | null | undefined): Promise<string> {
  if (!userId) return 'Unknown';
  
  try {
    // Try to get from profiles table first
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', userId)
      .maybeSingle();
    
    if (profile?.full_name) return profile.full_name;
    if (profile?.email) return profile.email;
    
    // Fallback: show first part of user ID
    return `User ${userId.slice(0, 8)}`;
  } catch {
    return `User ${userId.slice(0, 8)}`;
  }
}

function parseServerDate(dateString: string): Date {
  const trimmed = dateString.trim();

  // Kolom audit di Supabase bertipe TIMESTAMP (tanpa timezone) dan diisi NOW()
  // yang berjalan di UTC. String tanpa offset harus dianggap UTC, kalau tidak
  // JavaScript akan memparse-nya sebagai waktu lokal (GMT+7) dan mundur 7 jam.
  const hasTimezone = /(Z|[+-]\d{2}(:?\d{2})?)$/i.test(trimmed);
  if (hasTimezone) return new Date(trimmed);

  // Date-only (mis. "2026-12-15") tetap dianggap tanggal lokal.
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return new Date(`${trimmed}T00:00:00`);

  return new Date(`${trimmed.replace(' ', 'T')}Z`);
}

export function formatTimeAgo(dateString: string | null | undefined): string {
  if (!dateString) return '';
  
  // Parse date sebagai UTC bila perlu, lalu bandingkan dengan waktu lokal user
  const date = parseServerDate(dateString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  
  // Hitung selisih dalam milliseconds
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  
  // Handle kasus dimana date di masa depan (clock skew)
  if (diffMs < 0) return 'baru saja';
  
  if (diffSec < 10) return 'baru saja';
  if (diffSec < 60) return `${diffSec} detik lalu`;
  if (diffMin < 60) return `${diffMin} menit lalu`;
  if (diffHour < 24) return `${diffHour} jam lalu`;
  if (diffDay < 7) return `${diffDay} hari lalu`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)} minggu lalu`;
  
  return date.toLocaleDateString('id-ID', { 
    day: 'numeric', 
    month: 'short', 
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
  });
}

export async function formatAuditInfo(
  updatedBy: string | null | undefined,
  updatedAt: string | null | undefined
): Promise<string> {
  if (!updatedAt) return '';
  
  const userName = await getUserEmail(updatedBy);
  const timeAgo = formatTimeAgo(updatedAt);
  
  return `Diedit oleh ${userName} • ${timeAgo}`;
}

export function extractUsernameFromEmail(email: string | null | undefined): string {
  if (!email) return 'Unknown';
  const atIndex = email.indexOf('@');
  if (atIndex === -1) return email;
  return email.substring(0, atIndex);
}
