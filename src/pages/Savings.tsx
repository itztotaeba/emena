import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Trash2, X, CalendarDays } from 'lucide-react';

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

interface BudgetItem {
  id: string;
  name: string;
  category: string | null;
  estimated: number;
  actual: number;
}

interface WeddingSettings {
  wedding_date: string | null;
}

interface MonthlyTarget {
  monthKey: string; // YYYY-MM
  label: string;
  monthlyAllocation: number; // anggaran dibagi rata per bulan menuju hari-H
  saved: number; // total tabungan masuk pada bulan tersebut
  shortfall: number; // kekurangan vs alokasi bulan ini
  cumulativeTarget: number; // kumulatif target hingga bulan ini
  cumulativeSaved: number; // kumulatif tabungan hingga bulan ini
  isPast: boolean;
}

/**
 * Hitung jumlah bulan dari sekarang (atau bulan pertama ada tabungan)
 * hingga bulan pernikahan berdasarkan anggaran total di menu Anggaran.
 * Target bulanan = total anggaran / sisa bulan (bukan input manual).
 */
function computeMonthlyTargets(
  savings: Saving[],
  totalBudget: number,
  weddingDate: string | null,
): MonthlyTarget[] {
  if (totalBudget <= 0) return [];

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const wedding = weddingDate ? new Date(`${weddingDate}T00:00:00`) : null;

  // Bulan pertama: bulan berjalan, atau bulan tabungan pertama jika lebih awal
  let firstMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  if (savings.length > 0) {
    const earliest = savings
      .map((s) => new Date(`${s.date}T00:00:00`))
      .reduce((min, d) => (d < min ? d : min));
    const earliestMonth = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
    if (earliestMonth < firstMonth) firstMonth = earliestMonth;
  }

  // Bulan terakhir: bulan pernikahan (default: 12 bulan ke depan jika tanggal belum diatur)
  const lastMonth = wedding && wedding >= firstMonth
    ? new Date(wedding.getFullYear(), wedding.getMonth(), 1)
    : new Date(firstMonth.getFullYear(), firstMonth.getMonth() + 11, 1);

  const monthsCount =
    (lastMonth.getFullYear() - firstMonth.getFullYear()) * 12 +
    (lastMonth.getMonth() - firstMonth.getMonth()) +
    1;

  const monthlyAllocation = Math.round(totalBudget / monthsCount);

  // Tabungan per bulan
  const savedByMonth: Record<string, number> = {};
  for (const s of savings) {
    const key = s.date?.slice(0, 7);
    if (!key) continue;
    savedByMonth[key] = (savedByMonth[key] || 0) + Number(s.amount);
  }

  const result: MonthlyTarget[] = [];
  let cumTarget = 0;
  let cumSaved = 0;

  for (let i = 0; i < monthsCount; i++) {
    const d = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const saved = savedByMonth[monthKey] || 0;

    cumTarget += monthlyAllocation;
    cumSaved += saved;

    result.push({
      monthKey,
      label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      monthlyAllocation,
      saved,
      shortfall: Math.max(0, monthlyAllocation - saved),
      cumulativeTarget: cumTarget,
      cumulativeSaved: cumSaved,
      isPast: d < new Date(now.getFullYear(), now.getMonth(), 1),
    });
  }

  // Urutkan terbaru dulu untuk tampilan tabel
  return result.reverse();
}

export default function Savings() {
  const [savings, setSavings] = useState<Saving[]>([]);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [settings, setSettings] = useState<WeddingSettings>({ wedding_date: null });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ source: '', amount: '', date: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [savingsRes, budgetRes, settingsRes] = await Promise.all([
      supabase.from('savings').select('*').order('date', { ascending: false }),
      supabase.from('budget_items').select('id, name, category, estimated, actual'),
      supabase.from('wedding_settings').select('wedding_date').limit(1).maybeSingle(),
    ]);
    if (savingsRes.error) console.error('Error loading savings:', savingsRes.error);
    if (budgetRes.error) console.error('Error loading budget items:', budgetRes.error);
    if (settingsRes.error) console.error('Error loading wedding settings:', settingsRes.error);
    if (savingsRes.data) setSavings(savingsRes.data);
    if (budgetRes.data) setBudgetItems(budgetRes.data);
    if (settingsRes.data) setSettings({ wedding_date: settingsRes.data.wedding_date || null });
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

  const handleDeleteSaving = async (id: string) => {
    if (!confirm('Hapus catatan tabungan ini?')) return;
    await supabase.from('savings').delete().eq('id', id);
    window.location.reload();
  };

  // Total anggaran dari menu "Anggaran" — menjadi dasar target tabungan (bukan input manual)
  const totalBudget = budgetItems.reduce((sum, b) => sum + Number(b.estimated || 0), 0);
  const totalSaved = savings.reduce((sum, s) => sum + Number(s.amount), 0);

  // Target bulanan dihitung otomatis: total anggaran dibagi rata per bulan menuju hari-H
  const monthlyTargets = computeMonthlyTargets(savings, totalBudget, settings.wedding_date);

  // Selisih kumulatif: kekurangan tabungan terhadap anggaran yang sudah ditetapkan
  const gap = Math.max(0, totalBudget - totalSaved);
  const progress = totalBudget > 0 ? Math.min(100, Math.round((totalSaved / totalBudget) * 100)) : 0;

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
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
          >
            <Plus size={16} />
            Tambah
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Terkumpul</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{formatCurrency(totalSaved)}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Total Anggaran</p>
          <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">{formatCurrency(totalBudget)}</p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Kekurangan (Selisih)</p>
          <p className={`text-lg font-semibold mt-1 tabular-nums ${gap > 0 ? 'text-danger-ink' : 'text-success'}`}>
            {gap > 0 ? formatCurrency(gap) : 'Tercukupi'}
          </p>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <p className="text-xs text-ink-subtle uppercase tracking-wide font-medium">Progres</p>
          <div className="flex items-center gap-3 mt-1">
            <div className="flex-1 h-2 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-success rounded-full" style={{ width: `${progress}%` }} />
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

      {/* Target Bulanan (dihitung otomatis dari Anggaran) */}
      <div className="wedding-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-300 flex items-center gap-2">
          <CalendarDays size={16} className="text-primary" />
          <h2 className="text-sm font-semibold text-neutral-800">Target Tabungan per Bulan</h2>
          <span className="text-xs text-ink-subtle">
            — dihitung otomatis dari total anggaran ({formatCurrency(totalBudget)}) dibagi rata hingga
            {settings.wedding_date ? ' tanggal pernikahan' : ' 12 bulan ke depan'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300 bg-neutral-200/60">
                <th className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Bulan</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Target / Bulan</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Terkumpul</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Selisih</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Kumulatif Target</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Kumulatif Tercapai</th>
              </tr>
            </thead>
            <tbody>
              {monthlyTargets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-subtle">
                    Belum ada anggaran. Tambahkan anggaran pada menu Anggaran untuk menghitung target tabungan bulanan secara otomatis.
                  </td>
                </tr>
              ) : (
                monthlyTargets.map((t) => (
                  <tr key={t.monthKey} className={`border-b border-neutral-300/60 ${t.isPast ? '' : 'opacity-70'}`}>
                    <td className="px-4 py-3 text-neutral-800">{t.label}</td>
                    <td className="px-4 py-3 text-right text-neutral-800 font-medium tabular-nums">{formatCurrency(t.monthlyAllocation)}</td>
                    <td className="px-4 py-3 text-right text-neutral-800 tabular-nums">{formatCurrency(t.saved)}</td>
                    <td className={`px-4 py-3 text-right font-medium tabular-nums ${t.shortfall > 0 ? 'text-danger-ink' : 'text-success'}`}>
                      {t.shortfall > 0 ? formatCurrency(t.shortfall) : '✓ Tercapai'}
                    </td>
                    <td className="px-4 py-3 text-right text-ink-muted tabular-nums">{formatCurrency(t.cumulativeTarget)}</td>
                    <td className="px-4 py-3 text-right text-ink-muted tabular-nums">{formatCurrency(t.cumulativeSaved)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
