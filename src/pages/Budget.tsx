import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, Wallet } from 'lucide-react';

interface BudgetItem {
  id: string;
  name: string;
  category: string | null;
  estimated: number;
  actual: number;
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

const CATEGORIES = ['Katering', 'Gedung', 'Dekorasi', 'Foto & Video', 'Busana', 'Entertainment', 'Undangan', 'Lainnya'];

export default function Budget() {
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', category: '', estimated: '', actual: '' });

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('budget_items').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error loading budget items:', error);
      alert('Gagal memuat data anggaran. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
    }
    if (!error && data) setItems(data);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', category: '', estimated: '', actual: '' });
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
      estimated: Number(form.estimated),
      actual: Number(form.actual) || 0,
      updated_by: username,
    };

    if (editingId) {
      await supabase.from('budget_items').update(payload).eq('id', editingId);
    } else {
      await supabase.from('budget_items').insert({ ...payload, created_by: username });
    }
    resetForm();
    window.location.reload();
  };

  const handleEdit = (item: BudgetItem) => {
    setForm({ name: item.name, category: item.category || '', estimated: String(item.estimated), actual: String(item.actual) });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus item anggaran ini?')) return;
    await supabase.from('budget_items').delete().eq('id', id);
    window.location.reload();
  };

  const totalEstimated = items.reduce((sum, i) => sum + Number(i.estimated), 0);
  const totalActual = items.reduce((sum, i) => sum + Number(i.actual), 0);
  const remaining = totalEstimated - totalActual;
  const percentage = totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5 animate-pulse">
        <div className="h-40 rounded-[30px] liquid-glass" />
        <div className="h-72 rounded-[30px] liquid-glass" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
            Keuangan Pernikahan
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Rencana <span className="font-serif-accent italic font-normal text-primary">Anggaran</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">Pantau estimasi dan realisasi biaya setiap pos acara</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
        >
          <Plus size={16} />
          Tambah Item
        </button>
      </div>

      {/* Unified Financial Hero Plaque */}
      <section className="liquid-glass-primary rounded-[30px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-white/80 border border-primary-border flex items-center justify-center text-primary">
              <Wallet size={16} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Total Alokasi Anggaran
              </p>
              <p className="text-xs text-ink-muted">{items.length} pos tercatat</p>
            </div>
          </div>

          <p className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 tabular-nums tracking-tight">
            {formatCurrency(totalEstimated)}
          </p>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted font-medium">Realisasi Terpakai</span>
              <span className="font-semibold text-primary-dark tabular-nums">{percentage}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/75 border border-white overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  percentage > 100 ? 'bg-danger' : percentage > 85 ? 'bg-warning' : 'bg-primary'
                }`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
              Terpakai
            </p>
            <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">
              {formatCurrency(totalActual)}
            </p>
          </div>
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
              Sisa Anggaran
            </p>
            <p className={`text-lg font-semibold mt-1 tabular-nums ${remaining < 0 ? 'text-danger-ink' : 'text-primary-dark'}`}>
              {formatCurrency(remaining)}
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
                {editingId ? 'Edit Item Anggaran' : 'Tambah Item Anggaran'}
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
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Nama</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Kategori</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                >
                  <option value="">Pilih kategori</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Estimasi</label>
                  <input
                    type="number"
                    value={form.estimated}
                    onChange={(e) => setForm({ ...form, estimated: e.target.value })}
                    required
                    min="0"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Realisasi</label>
                  <input
                    type="number"
                    value={form.actual}
                    onChange={(e) => setForm({ ...form, actual: e.target.value })}
                    min="0"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                  />
                </div>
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

      {/* Items Glass Ledger */}
      <div className="liquid-glass rounded-[28px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300/60 bg-white/45">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Nama Pos</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Kategori</th>
                <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Estimasi</th>
                <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Realisasi</th>
                <th className="px-5 py-3.5 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-ink-subtle">Belum ada item anggaran.</td>
                </tr>
              ) : (
                items.map((item) => {
                  const over = Number(item.actual) > Number(item.estimated);
                  return (
                    <tr key={item.id} className="border-b border-neutral-300/45 last:border-b-0 hover:bg-white/55 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="text-neutral-800 font-medium">{item.name}</div>
                        <AuditBadge
                          updatedBy={item.updated_by}
                          updatedAt={item.updated_at}
                          createdAt={item.created_at}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        {item.category ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/75 border border-neutral-300/70 text-ink-muted">
                            {item.category}
                          </span>
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right text-neutral-800 tabular-nums font-medium">
                        {formatCurrency(Number(item.estimated))}
                      </td>
                      <td className={`px-5 py-3.5 text-right tabular-nums font-semibold ${over ? 'text-danger-ink' : 'text-neutral-800'}`}>
                        {formatCurrency(Number(item.actual))}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 justify-end">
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
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
