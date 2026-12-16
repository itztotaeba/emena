import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

interface Guest {
  id: string;
  name: string;
  pax: number;
  status: 'no_response' | 'attending' | 'not_attending';
  category: string | null;
  circle: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

const STATUS_OPTIONS = [
  { value: 'no_response', label: 'Belum Respon' },
  { value: 'attending', label: 'Hadir' },
  { value: 'not_attending', label: 'Tidak Hadir' },
];

export default function Guests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', pax: '1', status: 'no_response', category: '', circle: '' });
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadGuests();
  }, []);

  const loadGuests = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('guests').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error loading guests:', error);
      alert('Gagal memuat data tamu. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
    }
    if (!error && data) setGuests(data);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', pax: '1', status: 'no_response', category: '', circle: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      pax: Number(form.pax),
      status: form.status,
      category: form.category || null,
      circle: form.circle || null,
      updated_by: username,
    };

    if (editingId) {
      await supabase.from('guests').update(payload).eq('id', editingId);
    } else {
      await supabase.from('guests').insert({ ...payload, created_by: username });
    }
    resetForm();
    window.location.reload();
  };

  const handleEdit = (guest: Guest) => {
    setForm({
      name: guest.name,
      pax: String(guest.pax),
      status: guest.status,
      category: guest.category || '',
      circle: guest.circle || '',
    });
    setEditingId(guest.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus tamu ini?')) return;
    await supabase.from('guests').delete().eq('id', id);
    window.location.reload();
  };

  const filteredGuests = filter === 'all' ? guests : guests.filter((g) => g.status === filter);
  const totalPax = guests.reduce((sum, g) => sum + g.pax, 0);
  const attending = guests.filter((g) => g.status === 'attending');
  const attendingPax = attending.reduce((sum, g) => sum + g.pax, 0);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'attending':
        return <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-tint text-success-ink">Hadir</span>;
      case 'not_attending':
        return <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-danger-tint text-danger-ink">Tidak Hadir</span>;
      default:
        return <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-200 text-ink-muted">Belum Respon</span>;
    }
  };

  if (loading) return <div className="text-ink-muted text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">Tamu Undangan</h1>
          <p className="text-sm text-ink-muted mt-1">Kelola daftar tamu pernikahan</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
        >
          <Plus size={16} />
          Tambah Tamu
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Tamu</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{guests.length} orang / {totalPax} pax</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Konfirmasi Hadir</p>
          <p className="text-lg font-semibold text-primary-dark mt-1 tabular-nums">{attending.length} / {attendingPax} pax</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Belum Respon</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{guests.filter((g) => g.status === 'no_response').length}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'no_response', 'attending', 'not_attending'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-primary text-white'
                : 'bg-neutral-100 border border-neutral-300 text-ink-muted hover:bg-neutral-200 hover:text-neutral-800'
            }`}
          >
            {f === 'all' ? 'Semua' : STATUS_OPTIONS.find((s) => s.value === f)?.label}
          </button>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">{editingId ? 'Edit Tamu' : 'Tambah Tamu'}</h2>
              <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-muted hover:text-neutral-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Nama</label>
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
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Jumlah Pax</label>
                  <input
                    type="number"
                    value={form.pax}
                    onChange={(e) => setForm({ ...form, pax: e.target.value })}
                    required
                    min="1"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Keluarga, Teman, dll"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Circle</label>
                  <input
                    type="text"
                    value={form.circle}
                    onChange={(e) => setForm({ ...form, circle: e.target.value })}
                    placeholder="SD, Kantor, dll"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  />
                </div>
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

      {/* Guest list */}
      <div className="wedding-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300 bg-neutral-200/60">
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Nama</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Pax</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Kategori</th>
                <th className="px-4 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink-subtle">Belum ada tamu.</td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr key={guest.id} className="border-b border-neutral-300/60 hover:bg-neutral-200/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-neutral-800 font-medium">{guest.name}</div>
                      <AuditBadge 
                        updatedBy={guest.updated_by} 
                        updatedAt={guest.updated_at}
                        createdAt={guest.created_at}
                      />
                    </td>
                    <td className="px-4 py-3 text-center text-ink-muted tabular-nums">{guest.pax}</td>
                    <td className="px-4 py-3">{getStatusBadge(guest.status)}</td>
                    <td className="px-4 py-3 text-ink-muted">{guest.category || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => handleEdit(guest)} className="p-1.5 rounded-md hover:bg-neutral-200 text-ink-subtle hover:text-neutral-800 transition-colors">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(guest.id)} className="p-1.5 rounded-md hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors">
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
