import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, ExternalLink, Check, Gift } from 'lucide-react';

interface SeserahanItem {
  id: string;
  name: string;
  category: string | null;
  price: number | null;
  shop_link: string | null;
  is_bought: boolean;
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

export default function Seserahan() {
  const [items, setItems] = useState<SeserahanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', category: '', price: '', shop_link: '', is_bought: false });

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('seserahan_items').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error loading seserahan items:', error);
      alert('Gagal memuat data seserahan. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
    }
    if (!error && data) setItems(data);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', category: '', price: '', shop_link: '', is_bought: false });
    setEditingId(null);
    setShowForm(false);
  };

  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      category: form.category || null,
      price: form.price ? Number(form.price) : null,
      shop_link: form.shop_link || null,
      is_bought: form.is_bought,
      updated_by: username,
    };

    if (editingId) {
      await supabase.from('seserahan_items').update(payload).eq('id', editingId);
    } else {
      await supabase.from('seserahan_items').insert({ ...payload, created_by: username });
    }
    resetForm();
    window.location.reload();
  };

  const handleEdit = (item: SeserahanItem) => {
    setForm({
      name: item.name,
      category: item.category || '',
      price: item.price ? String(item.price) : '',
      shop_link: item.shop_link || '',
      is_bought: item.is_bought,
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleToggleBought = async (id: string, current: boolean) => {
    await supabase.from('seserahan_items').update({
      is_bought: !current,
      updated_by: username,
    }).eq('id', id);
    window.location.reload();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus item seserahan ini?')) return;
    await supabase.from('seserahan_items').delete().eq('id', id);
    window.location.reload();
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const totalItems = items.length;
  const boughtItems = items.filter((i) => i.is_bought).length;
  const totalPrice = items.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
  const boughtPct = totalItems > 0 ? Math.round((boughtItems / totalItems) * 100) : 0;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5 animate-pulse">
        <div className="h-40 rounded-[30px] liquid-glass" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => <div key={n} className="h-44 rounded-[26px] liquid-glass" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
            Koleksi Hantaran
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Kurasi <span className="font-serif-accent italic font-normal text-primary">Seserahan</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">Daftar barang seserahan beserta tautan belanja &amp; status pembelian</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
        >
          <Plus size={16} />
          Tambah Item
        </button>
      </div>

      {/* Summary Plaque */}
      <section className="liquid-glass-accent rounded-[30px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-white/80 border border-accent-border flex items-center justify-center text-accent-ink">
              <Gift size={16} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-ink">
                Progres Pembelian
              </p>
              <p className="text-xs text-ink-muted">{boughtItems} dari {totalItems} barang sudah siap</p>
            </div>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 tabular-nums">
              {boughtPct}%
            </span>
            <span className="font-serif-accent italic text-base text-ink-muted">
              kelengkapan seserahan
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/75 border border-white overflow-hidden">
            <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${boughtPct}%` }} />
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">Sudah Dibeli</p>
            <p className="font-editorial text-2xl font-semibold text-primary-dark mt-1 tabular-nums">
              {boughtItems} / {totalItems}
            </p>
          </div>
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">Total Harga</p>
            <p className="text-base sm:text-lg font-semibold text-neutral-800 mt-1 tabular-nums">
              {formatCurrency(totalPrice)}
            </p>
          </div>
        </div>
      </section>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-neutral-800">
                {editingId ? 'Edit Item' : 'Tambah Item'}
              </h2>
              <button
                onClick={resetForm}
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted hover:text-neutral-800"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Nama Barang</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Kosmetik, Makanan, dll"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Harga</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    min="0"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Link Belanja</label>
                <input
                  type="url"
                  value={form.shop_link}
                  onChange={(e) => setForm({ ...form, shop_link: e.target.value })}
                  placeholder="https://..."
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
                />
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="is_bought"
                  checked={form.is_bought}
                  onChange={(e) => setForm({ ...form, is_bought: e.target.checked })}
                  className="rounded border-neutral-300 accent-primary h-4 w-4"
                />
                <label htmlFor="is_bought" className="text-sm text-neutral-800 font-medium">Sudah dibeli</label>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={resetForm} className="liquid-btn-glass flex-1 py-2.5 rounded-full text-sm font-medium">
                  Batal
                </button>
                <button type="submit" className="liquid-btn-primary flex-1 py-2.5 rounded-full text-sm font-semibold">
                  {editingId ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Curated Hantaran Glass Cards */}
      {items.length === 0 ? (
        <div className="liquid-glass rounded-[28px] p-12 text-center text-ink-subtle text-sm">
          Belum ada item seserahan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="liquid-glass liquid-glass-interactive rounded-[26px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {item.category && (
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/75 border border-neutral-300/70 text-ink-muted mb-1.5">
                        {item.category}
                      </span>
                    )}
                    <h2 className="font-editorial text-lg font-semibold text-neutral-800 leading-snug">
                      {item.name}
                    </h2>
                  </div>

                  <button
                    onClick={() => handleToggleBought(item.id, item.is_bought)}
                    className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      item.is_bought
                        ? 'bg-success-tint text-success-ink border border-success/30'
                        : 'liquid-btn-glass text-ink-muted'
                    }`}
                  >
                    {item.is_bought && <Check size={12} />}
                    {item.is_bought ? 'Dibeli' : 'Belum'}
                  </button>
                </div>

                <p className="text-lg font-semibold text-neutral-800 tabular-nums">
                  {item.price ? formatCurrency(Number(item.price)) : 'Harga belum diisi'}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-300/50 flex items-center justify-between gap-2">
                <AuditBadge
                  updatedBy={item.updated_by}
                  updatedAt={item.updated_at}
                  createdAt={item.created_at}
                />
                <div className="flex items-center gap-1 shrink-0">
                  {item.shop_link && (
                    <a
                      href={item.shop_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka tautan belanja ${item.name}`}
                      className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-white/90 text-primary transition-colors"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                  <button
                    onClick={() => handleEdit(item)}
                    aria-label={`Edit ${item.name}`}
                    className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-white/90 text-ink-subtle hover:text-neutral-800 transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Hapus ${item.name}`}
                    className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
