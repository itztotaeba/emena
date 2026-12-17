import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import JsonTransferButton from '../components/JsonTransferButton';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Trash2, X, CalendarDays, PiggyBank } from 'lucide-react';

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
  monthKey: string;
  label: string;
  monthlyAllocation: number;
  saved: number;
  shortfall: number;
  cumulativeTarget: number;
  cumulativeSaved: number;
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

  let firstMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  if (savings.length > 0) {
    const earliest = savings
      .map((s) => new Date(`${s.date}T00:00:00`))
      .reduce((min, d) => (d < min ? d : min));
    const earliestMonth = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
    if (earliestMonth < firstMonth) firstMonth = earliestMonth;
  }

  const lastMonth = wedding && wedding >= firstMonth
    ? new Date(wedding.getFullYear(), wedding.getMonth(), 1)
    : new Date(firstMonth.getFullYear(), firstMonth.getMonth() + 11, 1);

  const monthsCount =
    (lastMonth.getFullYear() - firstMonth.getFullYear()) * 12 +
    (lastMonth.getMonth() - firstMonth.getMonth()) +
    1;

  const monthlyAllocation = Math.round(totalBudget / monthsCount);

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

  const totalBudget = budgetItems.reduce((sum, b) => sum + Number(b.estimated || 0), 0);
  const totalSaved = savings.reduce((sum, s) => sum + Number(s.amount), 0);

  const monthlyTargets = computeMonthlyTargets(savings, totalBudget, settings.wedding_date);

  const gap = Math.max(0, totalBudget - totalSaved);
  const progress = totalBudget > 0 ? Math.min(100, Math.round((totalSaved / totalBudget) * 100)) : 0;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5 animate-pulse">
        <div className="h-44 rounded-[30px] liquid-glass" />
        <div className="h-64 rounded-[30px] liquid-glass" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
            Dana Bersama
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Tabungan <span className="font-serif-accent italic font-normal text-primary">Pernikahan</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">Progres akumulasi dana terhadap target anggaran hari H</p>
        </div>
        <div className="flex items-center gap-2">
          <JsonTransferButton collections={['savings']} label="Export/Import" onImported={loadData} />
          <button
            onClick={() => setShowForm(true)}
            className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
          >
            <Plus size={16} />
            Tambah Tabungan
          </button>
        </div>
      </div>

      {/* Savings Horizon Plaque */}
      <section className="liquid-glass-primary rounded-[30px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-white/80 border border-primary-border flex items-center justify-center text-primary">
              <PiggyBank size={16} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Total Terkumpul
              </p>
              <p className="text-xs text-ink-muted">{savings.length} transaksi masuk</p>
            </div>
          </div>

          <p className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 tabular-nums tracking-tight">
            {formatCurrency(totalSaved)}
          </p>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted font-medium">Cakupan Anggaran</span>
              <span className="font-semibold text-primary-dark tabular-nums">{progress}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/75 border border-white overflow-hidden">
              <div
                className="h-full bg-success rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
              Total Anggaran
            </p>
            <p className="text-lg font-semibold text-neutral-800 mt-1 tabular-nums">
              {formatCurrency(totalBudget)}
            </p>
          </div>
          <div className="liquid-subglass rounded-2xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
              Kekurangan (Selisih)
            </p>
            <p className={`text-lg font-semibold mt-1 tabular-nums ${gap > 0 ? 'text-danger-ink' : 'text-success'}`}>
              {gap > 0 ? formatCurrency(gap) : 'Tercukupi'}
            </p>
          </div>
        </div>
      </section>

      {/* Add Saving Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-neutral-800">Tambah Tabungan</h2>
              <button
                onClick={() => setShowForm(false)}
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted hover:text-neutral-800"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddSaving} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Sumber</label>
                <input
                  type="text"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  placeholder="Contoh: Gaji, Bonus, dll"
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Nominal</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                  min="0"
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Tanggal</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="liquid-btn-glass flex-1 py-2.5 rounded-full text-sm font-medium">
                  Batal
                </button>
                <button type="submit" className="liquid-btn-primary flex-1 py-2.5 rounded-full text-sm font-semibold">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Monthly Target Breakdown */}
      <div className="liquid-glass rounded-[28px] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-300/60 bg-white/45 flex flex-wrap items-center gap-2">
          <CalendarDays size={16} className="text-primary" />
          <h2 className="font-editorial text-lg font-semibold text-neutral-800">Target Tabungan per Bulan</h2>
          <span className="text-xs text-ink-subtle">
            — dihitung otomatis dari total anggaran ({formatCurrency(totalBudget)}) dibagi rata hingga
            {settings.wedding_date ? ' tanggal pernikahan' : ' 12 bulan ke depan'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300/60 bg-white/30">
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Bulan</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Target / Bulan</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Terkumpul</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Selisih</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Kumulatif Target</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Kumulatif Tercapai</th>
              </tr>
            </thead>
            <tbody>
              {monthlyTargets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-subtle">
                    Belum ada anggaran. Tambahkan anggaran pada menu Anggaran untuk menghitung target tabungan bulanan secara otomatis.
                  </td>
                </tr>
              ) : (
                monthlyTargets.map((t) => (
                  <tr key={t.monthKey} className={`border-b border-neutral-300/45 last:border-b-0 ${t.isPast ? '' : 'opacity-75'}`}>
                    <td className="px-5 py-3.5 text-neutral-800 font-medium">{t.label}</td>
                    <td className="px-5 py-3.5 text-right text-neutral-800 font-medium tabular-nums">{formatCurrency(t.monthlyAllocation)}</td>
                    <td className="px-5 py-3.5 text-right text-neutral-800 tabular-nums">{formatCurrency(t.saved)}</td>
                    <td className={`px-5 py-3.5 text-right font-semibold tabular-nums ${t.shortfall > 0 ? 'text-danger-ink' : 'text-success'}`}>
                      {t.shortfall > 0 ? formatCurrency(t.shortfall) : '✓ Tercapai'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-ink-muted tabular-nums">{formatCurrency(t.cumulativeTarget)}</td>
                    <td className="px-5 py-3.5 text-right text-ink-muted tabular-nums">{formatCurrency(t.cumulativeSaved)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Savings Transactions */}
      <div className="liquid-glass rounded-[28px] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-300/60 bg-white/45">
          <h2 className="font-editorial text-lg font-semibold text-neutral-800">Riwayat Setoran</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300/60 bg-white/30">
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Tanggal</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Sumber</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Nominal</th>
                <th className="px-5 py-3 w-14"></th>
              </tr>
            </thead>
            <tbody>
              {savings.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-ink-subtle">Belum ada catatan tabungan.</td>
                </tr>
              ) : (
                savings.map((s) => (
                  <tr key={s.id} className="border-b border-neutral-300/45 last:border-b-0 hover:bg-white/55 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="text-neutral-800 font-medium">
                        {new Date(s.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                      <AuditBadge
                        updatedBy={s.updated_by}
                        updatedAt={s.updated_at}
                        createdAt={s.created_at}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{s.source || '—'}</td>
                    <td className="px-5 py-3.5 text-right text-neutral-800 font-semibold tabular-nums">
                      {formatCurrency(Number(s.amount))}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleDeleteSaving(s.id)}
                        aria-label="Hapus catatan tabungan"
                        className="h-7 w-7 rounded-full inline-flex items-center justify-center hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors"
                      >
                        <Trash2 size={13} />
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
