import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Trash2, X } from 'lucide-react';

interface Saving {
  id: string;
  source: string | null;
  amount: number;
  date: string;
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

interface SavingsTarget {
  id: string;
  month: string;
  target: number;
}

export default function Savings() {
  const [savings, setSavings] = useState<Saving[]>([]);
  const [targets, setTargets] = useState<SavingsTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showTargetForm, setShowTargetForm] = useState(false);
  const [form, setForm] = useState({ source: '', amount: '', date: '' });
  const [targetForm, setTargetForm] = useState({ month: '', target: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [savingsRes, targetsRes] = await Promise.all([
      supabase.from('savings').select('*').order('date', { ascending: false }),
      supabase.from('savings_target').select('*').order('month', { ascending: false }),
    ]);
    if (savingsRes.error) console.error('Error loading savings:', savingsRes.error);
    if (targetsRes.error) console.error('Error loading savings targets:', targetsRes.error);
    if (savingsRes.data) setSavings(savingsRes.data);
    if (targetsRes.data) setTargets(targetsRes.data);
    setLoading(false);
  };

  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);

  const handleAddSaving = async (e: FormEvent) => {
    e.preventDefault();
    await supabase.from('savings').insert({
      source: form.source || null,
      amount: Number(form.amount),
      date: form.date,
      created_by: username,
      updated_by: username,
    });
    setForm({ source: '', amount: '', date: '' });
    setShowForm(false);
    window.location.reload();
  };

  const handleAddTarget = async (e: FormEvent) => {
    e.preventDefault();
    // savings_target.month is DATE in Postgres, while <input type="month"> yields YYYY-MM
    const monthDate = /^\d{4}-\d{2}$/.test(targetForm.month)
      ? `${targetForm.month}-01`
      : targetForm.month;
    const { error } = await supabase.from('savings_target').insert({
      month: monthDate,
      target: Number(targetForm.target),
    });
    if (error) {
      console.error('Error adding savings target:', error);
      alert(`Gagal menyimpan target tabungan: ${error.message}`);
      return;
    }
    setTargetForm({ month: '', target: '' });
    setShowTargetForm(false);
    window.location.reload();
  };

  const handleDeleteSaving = async (id: string) => {
    if (!confirm('Hapus catatan tabungan ini?')) return;
    await supabase.from('savings').delete().eq('id', id);
    window.location.reload();
  };

  const totalSaved = savings.reduce((sum, s) => sum + Number(s.amount), 0);
  const totalTarget = targets.reduce((sum, t) => sum + Number(t.target), 0);
  const progress = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  if (loading) return <div className="text-ink-muted text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">Tabungan</h1>
          <p className="text-sm text-ink-muted mt-1">Catat dan pantau tabungan pernikahan</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTargetForm(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-300 bg-neutral-100 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors"
          >
            Target Bulanan
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
          >
            <Plus size={16} />
            Tambah
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Terkumpul</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{formatCurrency(totalSaved)}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Target</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{formatCurrency(totalTarget)}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Progres</p>
          <div className="flex items-center gap-3 mt-1">
            <div className="flex-1 h-2 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-success rounded-full" style={{ width: `${Math.min(progress, 100)}%` }} />
            </div>
            <span className="text-sm font-medium text-primary-dark tabular-nums">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Add Saving Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">Tambah Tabungan</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-muted hover:text-neutral-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddSaving} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Sumber</label>
                <input
                  type="text"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  placeholder="Contoh: Gaji, Bonus, dll"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Nominal</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                  min="0"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Target Modal */}
      {showTargetForm && (
        <div className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">Target Tabungan Bulanan</h2>
              <button onClick={() => setShowTargetForm(false)} className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-muted hover:text-neutral-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddTarget} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Bulan</label>
                <input
                  type="month"
                  value={targetForm.month}
                  onChange={(e) => setTargetForm({ ...targetForm, month: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Target</label>
                <input
                  type="number"
                  value={targetForm.target}
                  onChange={(e) => setTargetForm({ ...targetForm, target: e.target.value })}
                  required
                  min="0"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowTargetForm(false)} className="flex-1 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Savings list */}
      <div className="wedding-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300 bg-neutral-200/60">
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Tanggal</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Sumber</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Nominal</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {savings.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-ink-subtle">Belum ada catatan tabungan.</td>
                </tr>
              ) : (
                savings.map((s) => (
                  <tr key={s.id} className="border-b border-neutral-300/60 hover:bg-neutral-200/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-neutral-800">{new Date(s.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                      <AuditBadge 
                        updatedBy={s.updated_by} 
                        updatedAt={s.updated_at}
                        createdAt={s.created_at}
                      />
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{s.source || '—'}</td>
                    <td className="px-4 py-3 text-right text-neutral-800 font-medium tabular-nums">{formatCurrency(Number(s.amount))}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDeleteSaving(s.id)} className="p-1.5 rounded-md hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors">
                        <Trash2 size={14} />
                      </button>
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
