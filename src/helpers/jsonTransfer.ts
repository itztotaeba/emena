import { supabase } from '../lib/supabase';

export type TransferCollection = 'guests' | 'vendors' | 'savings';

interface CollectionConfig {
  key: TransferCollection;
  label: string;
  requiredFields: string[];
  defaults?: Record<string, unknown>;
}

const COLLECTIONS: Record<TransferCollection, CollectionConfig> = {
  guests: {
    key: 'guests',
    label: 'Tamu Undangan',
    requiredFields: ['name'],
    defaults: { pax: 1, status: 'no_response', category: null, circle: null },
  },
  vendors: {
    key: 'vendors',
    label: 'Vendor',
    requiredFields: ['name'],
    defaults: {
      type: 'Satuan',
      category: null,
      contract_status: 'Belum Kontrak',
      deal_price: 0,
      dp_amount: 0,
      checklist: {},
      custom_checklist: [],
      photos: [],
    },
  },
  savings: {
    key: 'savings',
    label: 'Tabungan',
    requiredFields: ['amount', 'date'],
    defaults: { source: null },
  },
};

export const TRANSFER_COLLECTIONS = Object.values(COLLECTIONS).map((c) => ({
  key: c.key,
  label: c.label,
}));

interface ExportFile {
  app: string;
  version: number;
  exported_at: string;
  data: Record<string, unknown[]>;
}

/** Field audit/timestamp yang tidak perlu ikut diimpor (digenerate ulang oleh DB/trigger). */
const STRIP_FIELDS = ['created_at', 'updated_at'];

const slug = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/**
 * Export satu koleksi (atau semua jika tidak disebutkan) ke file JSON lokal.
 */
export async function exportToJson(collections?: TransferCollection[]): Promise<void> {
  const keys = collections && collections.length > 0 ? collections : (Object.keys(COLLECTIONS) as TransferCollection[]);

  const payload: ExportFile = {
    app: 'wedding-planner',
    version: 1,
    exported_at: new Date().toISOString(),
    data: {},
  };

  for (const key of keys) {
    const config = COLLECTIONS[key];
    const { data, error } = await supabase.from(key).select('*');
    if (error) {
      throw new Error(`Gagal membaca data ${config.label}: ${error.message}`);
    }
    payload.data[key] = data || [];
  }

  const now = new Date();
  const scope = keys.length === 1 ? keys[0] : 'semua';
  const fileName = `wedding-${scope}-${slug(now)}.json`;

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface ImportResult {
  collection: TransferCollection;
  inserted: number;
  skipped: number;
}

/**
 * Baca & validasi file JSON hasil export.
 * Mengembalikan map koleksi -> array baris yang siap diinsert.
 */
async function parseImportFile(file: File): Promise<Record<string, Record<string, unknown>[]>> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }

  // Dukung dua format: file export lengkap ({ data: { ... } }) atau array mentah [{...}]
  let dataMap: Record<string, unknown[]> | null = null;
  if (Array.isArray(parsed)) {
    // Array mentah — tebak koleksinya dari struktur objek pertama
    const first = parsed[0] as Record<string, unknown> | undefined;
    const guessed = guessCollection(first);
    if (!guessed) {
      throw new Error('Format file tidak dikenali. Gunakan file hasil export dari aplikasi ini.');
    }
    dataMap = { [guessed]: parsed as Record<string, unknown>[] };
  } else if (parsed && typeof parsed === 'object' && 'data' in parsed) {
    const obj = parsed as { data?: Record<string, unknown> };
    if (!obj.data || typeof obj.data !== 'object') {
      throw new Error('File tidak memiliki bagian "data".');
    }
    dataMap = obj.data as Record<string, unknown[]>;
  }

  if (!dataMap) {
    throw new Error('Format file tidak dikenali. Gunakan file hasil export dari aplikasi ini.');
  }

  const knownKeys = Object.keys(dataMap).filter((k) => k in COLLECTIONS);
  if (knownKeys.length === 0) {
    throw new Error('Tidak ada data tamu/vendor/tabungan yang ditemukan di file ini.');
  }

  const result: Record<string, Record<string, unknown>[]> = {};
  for (const key of knownKeys) {
    const config = COLLECTIONS[key as TransferCollection];
    const rowsRaw = dataMap[key];
    if (!Array.isArray(rowsRaw)) continue;

    const rows: Record<string, unknown>[] = [];
    for (const raw of rowsRaw) {
      if (!raw || typeof raw !== 'object') continue;
      const row: Record<string, unknown> = { ...config.defaults, ...raw };

      // Buang id & field audit agar digenerate ulang saat import
      delete row.id;
      for (const f of STRIP_FIELDS) delete row[f];

      // Validasi field wajib terisi
      const missing = config.requiredFields.some(
        (f) => row[f] === undefined || row[f] === null || row[f] === '',
      );
      if (missing) continue;
      rows.push(row);
    }
    result[key] = rows;
  }
  return result;
}

function guessCollection(first?: Record<string, unknown>): TransferCollection | null {
  if (!first) return null;
  if ('pax' in first || 'status' in first) return 'guests';
  if ('deal_price' in first || 'contract_status' in first || 'category' in first) return 'vendors';
  if ('amount' in first && 'date' in first) return 'savings';
  return null;
}

/**
 * Import file JSON ke Supabase.
 * @param mode 'append' menambahkan data baru, 'replace' mengosongkan koleksi terkait terlebih dahulu.
 */
export async function importFromJson(
  file: File,
  mode: 'append' | 'replace',
): Promise<ImportResult[]> {
  const dataMap = await parseImportFile(file);
  const results: ImportResult[] = [];

  for (const [key, rows] of Object.entries(dataMap)) {
    const collection = key as TransferCollection;
    const config = COLLECTIONS[collection];

    if (mode === 'replace') {
      const { error: deleteError } = await supabase.from(collection).delete().not('id', 'is', null);
      if (deleteError) {
        throw new Error(`Gagal menghapus data lama ${config.label}: ${deleteError.message}`);
      }
    }

    let inserted = 0;
    let skipped = 0;
    const BATCH = 500;
    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH);
      const { error } = await supabase.from(collection).insert(batch);
      if (error) {
        skipped += batch.length;
        console.error(`Import ${config.label} batch ${i / BATCH + 1} gagal:`, error);
      } else {
        inserted += batch.length;
      }
    }
    results.push({ collection, inserted, skipped });
  }

  if (results.every((r) => r.inserted === 0)) {
    throw new Error('Tidak ada data yang berhasil diimport. Periksa kembali isi file.');
  }
  return results;
}
