import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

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
  const percentage = totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  if (loading) return <div className="text-stone-400 text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-800">Anggaran</h1>
          <p className="text-sm text-stone-400 mt-1">Kelola anggaran pernikahan</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 transition-colors"
        >
          <Plus size={16} />
          Tambah Item
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-400 uppercase tracking-wide">Total Anggaran</p>
          <p className="text-lg font-semibold text-stone-800 mt-1">{formatCurrency(totalEstimated)}</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-400 uppercase tracking-wide">Terpakai</p>
          <p className="text-lg font-semibold text-stone-800 mt-1">{formatCurrency(totalActual)}</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-400 uppercase tracking-wide">Persentase</p>
          <div className="flex items-center gap-3 mt-1">
            <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden">
              <div className="h-full bg-stone-700 rounded-full" style={{ width: `${Math.min(percentage, 100)}%` }} />
            </div>
            <span className="text-sm font-medium text-stone-700">{percentage}%</span>
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-800">{editingId ? 'Edit Item' : 'Tambah Item'}</h2>
              <button onClick={resetForm} className="p-1 rounded-md hover:bg-stone-100 text-stone-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Nama</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Kategori</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                >
                  <option value="">Pilih kategori</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Estimasi</label>
                  <input
                    type="number"
                    value={form.estimated}
                    onChange={(e) => setForm({ ...form, estimated: e.target.value })}
                    required
                    min="0"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Realisasi</label>
                  <input
                    type="number"
                    value={form.actual}
                    onChange={(e) => setForm({ ...form, actual: e.target.value })}
                    min="0"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={resetForm} className="flex-1 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700">
                  {editingId ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Items table */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Nama</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Kategori</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Estimasi</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Realisasi</th>
                <th className="px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide w-20"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-400">Belum ada item anggaran.</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-stone-50 hover:bg-stone-50/50">
                    <td className="px-4 py-3">
                      <div className="text-stone-700 font-medium">{item.name}</div>
                      <AuditBadge 
                        updatedBy={item.updated_by} 
                        updatedAt={item.updated_at}
                        createdAt={item.created_at}
                      />
                    </td>
                    <td className="px-4 py-3 text-stone-500">{item.category || '—'}</td>
                    <td className="px-4 py-3 text-right text-stone-700">{formatCurrency(Number(item.estimated))}</td>
                    <td className="px-4 py-3 text-right text-stone-700">{formatCurrency(Number(item.actual))}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => handleEdit(item)} className="p-1.5 rounded-md hover:bg-stone-100 text-stone-400 hover:text-stone-600">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-md hover:bg-red-50 text-stone-400 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
