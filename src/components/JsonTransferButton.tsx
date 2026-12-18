import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Upload, X, FileJson } from 'lucide-react';
import {
  exportToJson,
  importFromJson,
  TRANSFER_COLLECTIONS,
  type TransferCollection,
} from '../helpers/jsonTransfer';

interface Props {
  /** Jika diisi, tombol hanya menampilkan opsi untuk koleksi ini saja (mis. halaman Tamu). */
  collections?: TransferCollection[];
  /** Label tombol, default "Data JSON". */
  label?: string;
  /** Dipanggil setelah import berhasil, agar halaman bisa reload data. */
  onImported?: () => void;
}

export default function JsonTransferButton({ collections, label = 'Data JSON', onImported }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targets = collections && collections.length > 0 ? collections : undefined;

  const handleClose = () => {
    setOpen(false);
    setMessage(null);
  };

  const handleExportAll = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await exportToJson(targets);
      handleClose();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal melakukan export.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportOne = async (key: TransferCollection) => {
    setBusy(true);
    setMessage(null);
    try {
      await exportToJson([key]);
      handleClose();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal melakukan export.');
    } finally {
      setBusy(false);
    }
  };

  const runImport = async (file: File, mode: 'append' | 'replace') => {
    setBusy(true);
    setMessage(null);
    try {
      const results = await importFromJson(file, mode);
      const summary = results
        .map((r) => {
          const cfg = TRANSFER_COLLECTIONS.find((c) => c.key === r.collection);
          return `${cfg?.label || r.collection}: ${r.inserted} ditambahkan${r.skipped > 0 ? `, ${r.skipped} dilewati` : ''}`;
        })
        .join(' • ');
      setMessage(`Import berhasil — ${summary}`);
      onImported?.();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal melakukan import.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mode = confirm(
      'OK = Tambah data (append, data lama tetap ada)\nCancel/ganti: timpa semua (replace, data lama dihapus dulu)',
    ) ? 'append' : 'replace';
    void runImport(file, mode);
  };

  const singleCollectionOptions = !targets && TRANSFER_COLLECTIONS;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="liquid-btn-glass inline-flex shrink-0 items-center whitespace-nowrap gap-2 px-4 py-2.5 rounded-full text-sm font-medium"
      >
        <FileJson size={16} className="shrink-0" />
        {label}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={handleClose}
          >
            <motion.div
              initial={{ y: 24, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-semibold text-neutral-800">
                  Export / Import JSON
                </h2>
                <button
                  onClick={handleClose}
                  className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted hover:text-neutral-800"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs text-ink-muted -mt-2">
                Simpan data ke file JSON di perangkat Anda, atau muat kembali dari file cadangan.
              </p>

              {/* Export */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
                  Export (unduh JSON)
                </p>
                <button
                  onClick={handleExportAll}
                  disabled={busy}
                  className="liquid-btn-primary w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60"
                >
                  <Download size={16} />
                  {targets
                    ? 'Export Data Ini'
                    : 'Export Semua Data (Tamu, Vendor, Tabungan)'}
                </button>
                {singleCollectionOptions && (
                  <div className="grid grid-cols-3 gap-2">
                    {singleCollectionOptions.map((c) => (
                      <button
                        key={c.key}
                        onClick={() => handleExportOne(c.key)}
                        disabled={busy}
                        className="liquid-btn-glass px-2 py-2 rounded-full text-xs font-medium disabled:opacity-60"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Import */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
                  Import (dari file JSON)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFilePicked}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="liquid-btn-glass w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60"
                >
                  <Upload size={16} />
                  Pilih File JSON…
                </button>
                <p className="text-[11px] text-ink-subtle leading-relaxed">
                  Saat memilih file, Anda akan ditanya apakah data ingin <b>ditambahkan</b>{' '}
                  atau <b>menimpa</b> data lama.
                </p>
              </div>

              {busy && (
                <p className="text-xs text-secondary font-medium animate-pulse">Memproses…</p>
              )}
              {message && (
                <div className="rounded-2xl bg-white/70 border border-neutral-300/60 px-4 py-3 text-xs text-neutral-800 leading-relaxed">
                  {message}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
