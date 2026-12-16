import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, ExternalLink, Check } from 'lucide-react';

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
      updated_by: username 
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

  if (loading) return <div className="text-ink-muted text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">Seserahan</h1>
          <p className="text-sm text-ink-muted mt-1">Kelola daftar barang seserahan</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
        >
          <Plus size={16} />
          Tambah Item
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Item</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{totalItems}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Sudah Dibeli</p>
          <p className="text-lg font-semibold text-primary-dark mt-1 tabular-nums">{boughtItems} / {totalItems}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Harga</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{formatCurrency(totalPrice)}</p>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">{editingId ? 'Edit Item' : 'Tambah Item'}</h2>
              <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-muted hover:text-neutral-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Nama Barang</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Kosmetik, Makanan, dll"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Harga</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    min="0"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Link Belanja</label>
                <input
                  type="url"
                  value={form.shop_link}
                  onChange={(e) => setForm({ ...form, shop_link: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_bought"
                  checked={form.is_bought}
                  onChange={(e) => setForm({ ...form, is_bought: e.target.checked })}
                  className="rounded border-neutral-300 accent-primary"
                />
                <label htmlFor="is_bought" className="text-sm text-neutral-800">Sudah dibeli</label>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={resetForm} className="flex-1 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors">
                  {editingId ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Items list */}
      <div className="wedding-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300 bg-neutral-200/60">
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Nama</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Kategori</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Harga</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink-subtle">Belum ada item seserahan.</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-neutral-300/60 hover:bg-neutral-200/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-neutral-800 font-medium">{item.name}</div>
                      <AuditBadge 
                        updatedBy={item.updated_by} 
                        updatedAt={item.updated_at}
                        createdAt={item.created_at}
                      />
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{item.category || '—'}</td>
                    <td className="px-4 py-3 text-right text-neutral-800 tabular-nums">{item.price ? formatCurrency(Number(item.price)) : '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleBought(item.id, item.is_bought)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                          item.is_bought ? 'bg-success-tint text-success-ink' : 'bg-neutral-200 text-ink-muted hover:bg-neutral-300/60'
                        }`}
                      >
                        {item.is_bought && <Check size={12} />}
                        {item.is_bought ? 'Dibeli' : 'Belum'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        {item.shop_link && (
                          <a href={item.shop_link} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-md hover:bg-neutral-200 text-ink-subtle hover:text-neutral-800 transition-colors">
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <button onClick={() => handleEdit(item)} className="p-1.5 rounded-md hover:bg-neutral-200 text-ink-subtle hover:text-neutral-800 transition-colors">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-md hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors">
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
