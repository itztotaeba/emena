import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { getCurrentUsername } from '../helpers/userUtils';
import {
  Wallet,
  PiggyBank,
  ListChecks,
  Calendar,
  Settings,
  X,
  Users,
  Gift,
  Store,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Circle,
  Sparkles,
  Heart,
  TrendingUp,
} from 'lucide-react';

interface BudgetItem {
  id: string;
  name: string;
  category: string | null;
  estimated: number;
  actual: number;
}

interface SavingItem {
  id: string;
  source: string | null;
  amount: number;
  date: string;
}

interface SavingsTarget {
  id: string;
  month: string;
  target: number;
}

interface TaskItem {
  id: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
  due_date: string | null;
}

interface GuestItem {
  id: string;
  name: string;
  pax: number;
  status: 'no_response' | 'attending' | 'not_attending';
}

interface SeserahanItem {
  id: string;
  name: string;
  price: number | null;
  is_bought: boolean;
}

interface VendorSummaryItem {
  id: string;
  name: string;
  category: string | null;
  deal_price?: number | null;
  dp_amount?: number | null;
  contract_status?: string | null;
}

interface WeddingSettings {
  id?: string;
  couple_name: string | null;
  wedding_date: string | null;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const formatCompactIDR = (amount: number) => {
  if (amount >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)}M`;
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)}jt`;
  if (amount >= 1_000) return `Rp ${Math.round(amount / 1_000)}rb`;
  return `Rp ${amount}`;
};

function CoupleHeading({ name }: { name: string | null }) {
  if (!name) {
    return (
      <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-neutral-800">
        Dashboard Persiapan Pernikahan
      </h1>
    );
  }

  const parts = name.split('&');
  if (parts.length === 2) {
    return (
      <h1 className="font-editorial text-2xl sm:text-3xl lg:text-[34px] font-semibold text-neutral-800 leading-tight">
        {parts[0].trim()}{' '}
        <span className="font-serif-accent italic font-normal text-accent-ink px-0.5">&amp;</span>{' '}
        {parts[1].trim()}
      </h1>
    );
  }

  return (
    <h1 className="font-editorial text-2xl sm:text-3xl lg:text-[34px] font-semibold text-neutral-800 leading-tight">
      {name}
    </h1>
  );
}

function DashboardSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-pulse" aria-busy="true" aria-label="Memuat dashboard">
      <div className="h-36 rounded-2xl bg-neutral-100 border border-neutral-300" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-36 rounded-2xl bg-neutral-100 border border-neutral-300" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-80 rounded-2xl bg-neutral-100 border border-neutral-300" />
        <div className="lg:col-span-5 h-80 rounded-2xl bg-neutral-100 border border-neutral-300" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);
  const shouldReduceMotion = useReducedMotion();

  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [savingsItems, setSavingsItems] = useState<SavingItem[]>([]);
  const [savingsTargets, setSavingsTargets] = useState<SavingsTarget[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [seserahan, setSeserahan] = useState<SeserahanItem[]>([]);
  const [vendors, setVendors] = useState<VendorSummaryItem[]>([]);
  const [settings, setSettings] = useState<WeddingSettings>({ couple_name: null, wedding_date: null });

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ couple_name: '', wedding_date: '' });
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!showSettings) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSettings(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSettings]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        budgetRes,
        savingsRes,
        targetsRes,
        tasksRes,
        guestsRes,
        seserahanRes,
        vendorsRes,
        settingsRes,
      ] = await Promise.all([
        supabase.from('budget_items').select('id, name, category, estimated, actual'),
        supabase.from('savings').select('id, source, amount, date'),
        supabase.from('savings_target').select('id, month, target').order('month', { ascending: false }),
        supabase.from('tasks').select('id, title, status, due_date').order('due_date', { ascending: true, nullsFirst: false }),
        supabase.from('guests').select('id, name, pax, status'),
        supabase.from('seserahan_items').select('id, name, price, is_bought'),
        supabase.from('vendors').select('*'),
        supabase.from('wedding_settings').select('id, couple_name, wedding_date').limit(1).maybeSingle(),
      ]);

      if (budgetRes.error) console.error('Budget error:', budgetRes.error);
      if (savingsRes.error) console.error('Savings error:', savingsRes.error);
      if (targetsRes.error) console.error('Savings target error:', targetsRes.error);
      if (tasksRes.error) console.error('Tasks error:', tasksRes.error);
      if (guestsRes.error) console.error('Guests error:', guestsRes.error);
      if (seserahanRes.error) console.error('Seserahan error:', seserahanRes.error);
      if (vendorsRes.error) console.error('Vendors error:', vendorsRes.error);
      if (settingsRes.error) console.error('Settings error:', settingsRes.error);

      if (budgetRes.data) setBudgetItems(budgetRes.data);
      if (savingsRes.data) setSavingsItems(savingsRes.data);
      if (targetsRes.data) setSavingsTargets(targetsRes.data);
      if (tasksRes.data) setTasks(tasksRes.data as TaskItem[]);
      if (guestsRes.data) setGuests(guestsRes.data as GuestItem[]);
      if (seserahanRes.data) setSeserahan(seserahanRes.data);
      if (vendorsRes.data) setVendors(vendorsRes.data as VendorSummaryItem[]);

      if (settingsRes.data) {
        setSettings(settingsRes.data);
        setSettingsId(settingsRes.data.id || null);
        setSettingsForm({
          couple_name: settingsRes.data.couple_name || '',
          wedding_date: settingsRes.data.wedding_date || '',
        });
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload = {
        couple_name: settingsForm.couple_name.trim() || null,
        wedding_date: settingsForm.wedding_date || null,
      };

      if (settingsId) {
        await supabase.from('wedding_settings').update(payload).eq('id', settingsId);
      } else {
        const { data } = await supabase
          .from('wedding_settings')
          .insert(payload)
          .select('id')
          .single();
        if (data) setSettingsId(data.id);
      }

      setSettings(payload);
      setShowSettings(false);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleTaskDone = async (task: TaskItem) => {
    const nextStatus: TaskItem['status'] = task.status === 'done' ? 'in_progress' : 'done';
    setUpdatingTaskId(task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    const { error } = await supabase
      .from('tasks')
      .update({ status: nextStatus, updated_by: username })
      .eq('id', task.id);

    if (error) {
      console.error('Error updating task:', error);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)));
    }
    setUpdatingTaskId(null);
  };

  // Derived metrics
  const budgetMetrics = useMemo(() => {
    const totalEstimated = budgetItems.reduce((sum, item) => sum + Number(item.estimated || 0), 0);
    const totalActual = budgetItems.reduce((sum, item) => sum + Number(item.actual || 0), 0);
    const remaining = totalEstimated - totalActual;
    const percentage = totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0;

    const categoryMap = new Map<string, { category: string; estimasi: number; realisasi: number }>();
    for (const item of budgetItems) {
      const key = item.category?.trim() || 'Lainnya';
      const current = categoryMap.get(key) || { category: key, estimasi: 0, realisasi: 0 };
      current.estimasi += Number(item.estimated || 0);
      current.realisasi += Number(item.actual || 0);
      categoryMap.set(key, current);
    }

    const byCategory = Array.from(categoryMap.values())
      .sort((a, b) => b.estimasi - a.estimasi)
      .slice(0, 6);

    return { totalEstimated, totalActual, remaining, percentage, byCategory };
  }, [budgetItems]);

  const savingsMetrics = useMemo(() => {
    const totalSaved = savingsItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalTarget = savingsTargets.reduce((sum, t) => sum + Number(t.target || 0), 0);
    const coverageVsBudget =
      budgetMetrics.totalEstimated > 0
        ? Math.min(100, Math.round((totalSaved / budgetMetrics.totalEstimated) * 100))
        : 0;
    return { totalSaved, totalTarget, coverageVsBudget };
  }, [savingsItems, savingsTargets, budgetMetrics.totalEstimated]);

  const guestMetrics = useMemo(() => {
    const totalInvited = guests.length;
    const totalPax = guests.reduce((sum, g) => sum + Number(g.pax || 1), 0);
    const attending = guests.filter((g) => g.status === 'attending');
    const attendingPax = attending.reduce((sum, g) => sum + Number(g.pax || 1), 0);
    const notAttendingCount = guests.filter((g) => g.status === 'not_attending').length;
    const pendingCount = guests.filter((g) => g.status === 'no_response').length;
    const responseRate =
      totalInvited > 0
        ? Math.round(((attending.length + notAttendingCount) / totalInvited) * 100)
        : 0;

    return {
      totalInvited,
      totalPax,
      attendingCount: attending.length,
      attendingPax,
      notAttendingCount,
      pendingCount,
      responseRate,
    };
  }, [guests]);

  const taskMetrics = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const priorityList = tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
        if (a.status !== 'in_progress' && b.status === 'in_progress') return 1;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      })
      .slice(0, 6);

    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, todo, priorityList, completionRate };
  }, [tasks]);

  const seserahanMetrics = useMemo(() => {
    const total = seserahan.length;
    const bought = seserahan.filter((s) => s.is_bought).length;
    const totalValue = seserahan.reduce((sum, s) => sum + Number(s.price || 0), 0);
    const boughtRate = total > 0 ? Math.round((bought / total) * 100) : 0;
    return { total, bought, totalValue, boughtRate };
  }, [seserahan]);

  const vendorMetrics = useMemo(() => {
    const total = vendors.length;
    const paidFull = vendors.filter((v) => v.contract_status === 'Lunas').length;
    const paidDp = vendors.filter((v) => v.contract_status === 'Sudah DP').length;
    const uncontracted = total - paidFull - paidDp;
    const totalDeal = vendors.reduce((sum, v) => sum + Number(v.deal_price || 0), 0);
    const totalDp = vendors.reduce((sum, v) => sum + Number(v.dp_amount || 0), 0);
    const securedRate = total > 0 ? Math.round(((paidFull + paidDp) / total) * 100) : 0;
    return { total, paidFull, paidDp, uncontracted, totalDeal, totalDp, securedRate };
  }, [vendors]);

  // Overall readiness weighted across modules that have items
  const readiness = useMemo(() => {
    const scores: number[] = [];
    if (taskMetrics.total > 0) scores.push(taskMetrics.completionRate);
    if (vendorMetrics.total > 0) scores.push(vendorMetrics.securedRate);
    if (seserahanMetrics.total > 0) scores.push(seserahanMetrics.boughtRate);
    if (guestMetrics.totalInvited > 0) scores.push(guestMetrics.responseRate);
    const score =
      scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    return {
      score,
      donutData: [
        { name: 'Siap', value: Math.max(score, 0) },
        { name: 'Sisa', value: Math.max(100 - score, 0) },
      ],
    };
  }, [taskMetrics, vendorMetrics, seserahanMetrics, guestMetrics]);

  // Wedding countdown
  const countdown = useMemo(() => {
    if (!settings.wedding_date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(settings.wedding_date + 'T00:00:00');
    const diffMs = target.getTime() - today.getTime();
    const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
    const formattedDate = target.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return { days, formattedDate };
  }, [settings.wedding_date]);

  const getDueBadge = (dueDate: string | null) => {
    if (!dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dueDate + 'T00:00:00');
    const diff = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const dateLabel = target.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

    if (diff < 0) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-danger-tint text-danger-ink border border-danger/35">
          Lewat • {dateLabel}
        </span>
      );
    }
    if (diff <= 7) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-warning-tint text-warning-ink border border-warning/45">
          {diff === 0 ? 'Hari ini' : `${diff}h lagi`} • {dateLabel}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-200 text-ink-muted border border-neutral-300">
        {dateLabel}
      </span>
    );
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const motionProps = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const budgetProgressColor =
    budgetMetrics.percentage > 100
      ? 'bg-danger'
      : budgetMetrics.percentage > 85
      ? 'bg-warning'
      : 'bg-primary';

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-6">
      {/* Hero Editorial Banner */}
      <motion.section
        {...motionProps(0)}
        className="relative overflow-hidden rounded-2xl border border-neutral-300 bg-gradient-to-br from-neutral-100 via-neutral-200/70 to-primary-tint/70 p-6 sm:p-7 shadow-[0_1px_2px_rgba(36,41,39,0.04),0_12px_32px_-16px_rgba(30,71,44,0.12)]"
      >
        {/* Decorative subtle botanical ring watermark */}
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full border border-neutral-300/80 opacity-80"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-4 -top-4 h-36 w-36 rounded-full border border-accent/40 opacity-75"
          aria-hidden="true"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 border border-neutral-300 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-dark">
              <Heart size={11} className="text-primary fill-primary" aria-hidden="true" />
              <span>Atelier Rencana Pernikahan</span>
            </div>

            <CoupleHeading name={settings.couple_name} />

            <p className="text-sm text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-accent-ink" aria-hidden="true" />
                {countdown ? countdown.formattedDate : 'Tanggal pernikahan belum diatur'}
              </span>
              {settings.couple_name && (
                <>
                  <span className="text-neutral-300" aria-hidden="true">•</span>
                  <span>
                    {taskMetrics.done} dari {taskMetrics.total} tugas selesai
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3 shrink-0">
            {/* Countdown Card */}
            <div className="flex-1 sm:flex-initial min-w-[190px] rounded-xl bg-neutral-100/95 backdrop-blur-xs border border-neutral-300 px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  Menuju Hari H
                </p>
                {countdown === null ? (
                  <button
                    type="button"
                    onClick={() => setShowSettings(true)}
                    className="mt-0.5 text-sm font-semibold text-primary hover:text-primary-dark hover:underline"
                  >
                    Atur tanggal →
                  </button>
                ) : countdown.days > 0 ? (
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="font-editorial text-3xl font-semibold text-neutral-800 tabular-nums">
                      {countdown.days}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">hari lagi</span>
                  </div>
                ) : countdown.days === 0 ? (
                  <p className="font-editorial text-lg font-semibold text-primary mt-0.5">
                    Hari Bahagia Tiba!
                  </p>
                ) : (
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="font-editorial text-2xl font-semibold text-primary-dark tabular-nums">
                      +{Math.abs(countdown.days)}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">hari berlalu</span>
                  </div>
                )}
              </div>
              <div className="h-10 w-10 rounded-xl bg-accent-tint border border-accent-border flex items-center justify-center text-accent-ink shrink-0">
                <Sparkles size={18} strokeWidth={1.8} className="text-accent" aria-hidden="true" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-neutral-100 border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-200 hover:border-primary/40 transition-colors shadow-2xs"
            >
              <Settings size={16} strokeWidth={1.8} className="text-ink-muted" aria-hidden="true" />
              <span>Pengaturan</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Primary Bento KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Anggaran */}
        <motion.div
          {...motionProps(0.05)}
          className="wedding-card wedding-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-primary-tint border border-primary-border flex items-center justify-center text-primary">
                <Wallet size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-ink-subtle">
                  Total Anggaran
                </p>
                <p className="text-xs text-ink-muted">
                  Terpakai {budgetMetrics.percentage}%
                </p>
              </div>
            </div>
            <Link
              to="/budget"
              aria-label="Buka halaman anggaran"
              className="p-1.5 rounded-lg text-ink-subtle hover:bg-neutral-200 hover:text-neutral-800 transition-colors"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            <p className="text-xl sm:text-[22px] font-bold text-neutral-800 tabular-nums tracking-tight">
              {formatCurrency(budgetMetrics.totalEstimated)}
            </p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${budgetProgressColor}`}
                style={{ width: `${Math.min(100, budgetMetrics.percentage)}%` }}
              />
            </div>
            <p className="text-xs text-ink-muted mt-2 flex items-center justify-between tabular-nums">
              <span>Sisa anggaran</span>
              <span className={`font-semibold ${budgetMetrics.remaining < 0 ? 'text-danger-ink' : 'text-primary-dark'}`}>
                {formatCurrency(budgetMetrics.remaining)}
              </span>
            </p>
          </div>
        </motion.div>

        {/* KPI 2: Tabungan */}
        <motion.div
          {...motionProps(0.1)}
          className="wedding-card wedding-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-success-tint border border-success/30 flex items-center justify-center text-primary">
                <PiggyBank size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-ink-subtle">
                  Tabungan Terkumpul
                </p>
                <p className="text-xs text-ink-muted">
                  {savingsItems.length} transaksi masuk
                </p>
              </div>
            </div>
            <Link
              to="/savings"
              aria-label="Buka halaman tabungan"
              className="p-1.5 rounded-lg text-ink-subtle hover:bg-neutral-200 hover:text-neutral-800 transition-colors"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            <p className="text-xl sm:text-[22px] font-bold text-neutral-800 tabular-nums tracking-tight">
              {formatCurrency(savingsMetrics.totalSaved)}
            </p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-success transition-all duration-500"
                style={{ width: `${savingsMetrics.coverageVsBudget}%` }}
              />
            </div>
            <p className="text-xs text-ink-muted mt-2 flex items-center justify-between tabular-nums">
              <span>Tutup anggaran</span>
              <span className="font-semibold text-primary-dark">
                {savingsMetrics.coverageVsBudget}%
              </span>
            </p>
          </div>
        </motion.div>

        {/* KPI 3: Tamu Undangan */}
        <motion.div
          {...motionProps(0.15)}
          className="wedding-card wedding-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-secondary-tint border border-secondary-border flex items-center justify-center text-secondary">
                <Users size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-ink-subtle">
                  Konfirmasi Tamu
                </p>
                <p className="text-xs text-ink-muted">
                  {guestMetrics.totalInvited} undangan ({guestMetrics.totalPax} pax)
                </p>
              </div>
            </div>
            <Link
              to="/guests"
              aria-label="Buka halaman tamu"
              className="p-1.5 rounded-lg text-ink-subtle hover:bg-neutral-200 hover:text-neutral-800 transition-colors"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-xl sm:text-[22px] font-bold text-neutral-800 tabular-nums tracking-tight">
                {guestMetrics.attendingPax} pax
              </p>
              <span className="text-xs font-medium text-primary-dark">terkonfirmasi hadir</span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-success-tint text-success-ink">
                Hadir: {guestMetrics.attendingCount}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-200 text-ink-muted border border-neutral-300">
                Menunggu: {guestMetrics.pendingCount}
              </span>
            </div>
          </div>
        </motion.div>

        {/* KPI 4: Vendor & Seserahan */}
        <motion.div
          {...motionProps(0.2)}
          className="wedding-card wedding-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-accent-tint border border-accent-border flex items-center justify-center text-accent-ink">
                <Store size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-ink-subtle">
                  Vendor &amp; Seserahan
                </p>
                <p className="text-xs text-ink-muted">
                  {vendorMetrics.total} vendor terdaftar
                </p>
              </div>
            </div>
            <Link
              to="/vendors"
              aria-label="Buka halaman vendor"
              className="p-1.5 rounded-lg text-ink-subtle hover:bg-neutral-200 hover:text-neutral-800 transition-colors"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-xl sm:text-[22px] font-bold text-neutral-800 tabular-nums tracking-tight">
                {vendorMetrics.paidFull + vendorMetrics.paidDp}/{vendorMetrics.total}
              </p>
              <span className="text-xs text-ink-muted">vendor sudah DP/Lunas</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs pt-2 border-t border-neutral-300/70">
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <Gift size={13} className="text-accent-ink" aria-hidden="true" />
                Seserahan dibeli
              </span>
              <span className="font-semibold text-neutral-800 tabular-nums">
                {seserahanMetrics.bought}/{seserahanMetrics.total}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Analytics & Readiness Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Budget Breakdown Chart */}
        <motion.section
          {...motionProps(0.24)}
          className="lg:col-span-7 wedding-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-neutral-800 flex items-center gap-2">
                <TrendingUp size={17} className="text-primary" aria-hidden="true" />
                Estimasi vs Realisasi Anggaran
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Perbandingan alokasi biaya per kategori utama
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-secondary" aria-hidden="true" />
                Estimasi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-primary" aria-hidden="true" />
                Realisasi
              </span>
            </div>
          </div>

          {budgetMetrics.byCategory.length === 0 ? (
            <div className="flex-1 min-h-[240px] rounded-xl bg-neutral-200 border border-dashed border-neutral-300 flex flex-col items-center justify-center text-center p-6">
              <Wallet size={24} className="text-primary mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-neutral-800">Belum ada pos anggaran</p>
              <p className="text-xs text-ink-muted mt-1 max-w-xs">
                Tambahkan item anggaran untuk melihat grafik perbandingan estimasi dan realisasi biaya.
              </p>
              <Link
                to="/budget"
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-dark transition-colors"
              >
                Kelola Anggaran
              </Link>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={budgetMetrics.byCategory}
                  margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE4E0" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: '#4F5955', fontSize: 11 }}
                    axisLine={{ stroke: '#DCE4E0' }}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactIDR(Number(v))}
                    tick={{ fill: '#5F6A65', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    cursor={{ fill: '#F5F7F6' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl bg-white border border-[#DCE4E0] px-3.5 py-2.5 shadow-lg text-xs">
                          <p className="font-semibold text-[#242927] mb-1.5">{label}</p>
                          {payload.map((entry) => (
                            <div
                              key={String(entry.dataKey)}
                              className="flex items-center justify-between gap-4 py-0.5 tabular-nums"
                            >
                              <span className="text-[#4F5955] capitalize">{entry.name}</span>
                              <span className="font-semibold text-[#242927]">
                                {formatCurrency(Number(entry.value || 0))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="estimasi"
                    name="Estimasi"
                    fill="#435C8A"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="realisasi"
                    name="Realisasi"
                    fill="#2F6A43"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.section>

        {/* Overall Readiness & Module Progress */}
        <motion.section
          {...motionProps(0.28)}
          className="lg:col-span-5 wedding-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-neutral-800">Progres Keseluruhan</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Gabungan kesiapan tugas, vendor, seserahan &amp; RSVP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 bg-neutral-200 rounded-xl border border-neutral-300 p-4">
            <div className="relative h-24 w-24 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={readiness.donutData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={31}
                    outerRadius={42}
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                  >
                    <Cell fill="#2F6A43" />
                    <Cell fill="#DCE4E0" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-editorial text-xl font-semibold text-neutral-800 tabular-nums leading-none">
                  {readiness.score}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-ink-subtle mt-0.5">
                  Siap
                </span>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <p className="text-sm font-semibold text-neutral-800">
                {readiness.score >= 80
                  ? 'Hampir siap menuju pelaminan!'
                  : readiness.score >= 45
                  ? 'Persiapan berjalan di jalur yang tepat'
                  : 'Langkah awal yang indah bersama'}
              </p>
              <p className="text-xs text-ink-muted leading-relaxed">
                Pantau setiap modul persiapan di bawah untuk menuntaskan detail hari H.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {[
              {
                to: '/timeline',
                label: 'Checklist & Timeline',
                stat: `${taskMetrics.done}/${taskMetrics.total} selesai`,
                pct: taskMetrics.completionRate,
                color: 'bg-primary',
              },
              {
                to: '/vendors',
                label: 'Kontrak Vendor',
                stat: `${vendorMetrics.paidFull + vendorMetrics.paidDp}/${vendorMetrics.total} DP/Lunas`,
                pct: vendorMetrics.securedRate,
                color: 'bg-secondary',
              },
              {
                to: '/seserahan',
                label: 'Perlengkapan Seserahan',
                stat: `${seserahanMetrics.bought}/${seserahanMetrics.total} terbeli`,
                pct: seserahanMetrics.boughtRate,
                color: 'bg-accent',
              },
              {
                to: '/guests',
                label: 'Respon Undangan Tamu',
                stat: `${guestMetrics.responseRate}% terkonfirmasi`,
                pct: guestMetrics.responseRate,
                color: 'bg-primary-light',
              },
            ].map((row) => (
              <Link
                key={row.to}
                to={row.to}
                className="group block rounded-xl p-2.5 -mx-2.5 hover:bg-neutral-200 transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-neutral-800 group-hover:text-primary-dark transition-colors">
                    {row.label}
                  </span>
                  <span className="text-ink-muted tabular-nums">{row.stat}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </motion.section>
      </div>

      {/* Actionable Workspace Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tasks in Progress & Upcoming */}
        <motion.section
          {...motionProps(0.32)}
          className="lg:col-span-7 wedding-card rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary-tint border border-primary-border flex items-center justify-center text-primary">
                <ListChecks size={16} strokeWidth={1.9} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-neutral-800">
                  Tugas Prioritas &amp; Berjalan
                </h2>
                <p className="text-xs text-ink-muted">
                  {taskMetrics.inProgress} sedang dikerjakan • {taskMetrics.todo} menunggu
                </p>
              </div>
            </div>
            <Link
              to="/timeline"
              className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1"
            >
              Semua tugas
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {taskMetrics.priorityList.length === 0 ? (
            <div className="rounded-xl bg-neutral-200 border border-dashed border-neutral-300 p-8 text-center">
              <CheckCircle2 size={24} className="mx-auto text-success mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-neutral-800">Semua tugas sudah tuntas!</p>
              <p className="text-xs text-ink-muted mt-1">
                Tambahkan milestone baru di Timeline jika masih ada hal yang perlu dipersiapkan.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {taskMetrics.priorityList.map((task) => {
                const isUpdating = updatingTaskId === task.id;
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-xl bg-neutral-200/70 border border-neutral-300/70 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleToggleTaskDone(task)}
                        aria-label={`Tandai tugas "${task.title}" selesai`}
                        className="shrink-0 text-ink-subtle hover:text-primary transition-colors disabled:opacity-50"
                      >
                        {task.status === 'in_progress' ? (
                          <Clock size={17} className="text-accent-ink" />
                        ) : (
                          <Circle size={17} />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-neutral-800 truncate">{task.title}</p>
                        <p className="text-[11px] text-ink-subtle">
                          {task.status === 'in_progress' ? 'Sedang dikerjakan' : 'Belum dimulai'}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{getDueBadge(task.due_date)}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.section>

        {/* Financial & Quick Actions */}
        <motion.section
          {...motionProps(0.36)}
          className="lg:col-span-5 space-y-5"
        >
          {/* Vendor Commitment Summary */}
          <div className="wedding-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-800">Ringkasan Komitmen Vendor</h2>
              <Link
                to="/vendors"
                className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1"
              >
                Detail
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-neutral-200 border border-neutral-300 p-3.5">
                <p className="text-[11px] font-medium text-ink-subtle">Total Nilai Deal</p>
                <p className="text-sm sm:text-base font-bold text-neutral-800 tabular-nums mt-1">
                  {formatCurrency(vendorMetrics.totalDeal)}
                </p>
              </div>
              <div className="rounded-xl bg-success-tint border border-success/30 p-3.5">
                <p className="text-[11px] font-medium text-primary-dark">Total DP Terbayar</p>
                <p className="text-sm sm:text-base font-bold text-neutral-800 tabular-nums mt-1">
                  {formatCurrency(vendorMetrics.totalDp)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-success-tint text-success-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                Lunas: {vendorMetrics.paidFull}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-warning-tint text-warning-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                Sudah DP: {vendorMetrics.paidDp}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-200 text-ink-muted border border-neutral-300">
                Belum Kontrak: {vendorMetrics.uncontracted}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="wedding-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-neutral-800 mb-3">Aksi Cepat</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { to: '/budget', label: 'Catat Anggaran', icon: Wallet },
                { to: '/savings', label: 'Tambah Tabungan', icon: PiggyBank },
                { to: '/guests', label: 'Update Tamu', icon: Users },
                { to: '/seserahan', label: 'Cek Seserahan', icon: Gift },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-neutral-200/70 border border-neutral-300 text-xs font-medium text-neutral-800 hover:bg-primary-tint hover:border-primary-border hover:text-primary-dark transition-colors"
                >
                  <action.icon size={15} className="text-primary shrink-0" aria-hidden="true" />
                  <span className="truncate">{action.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </motion.section>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wedding-settings-title"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="wedding-settings-title" className="font-editorial text-xl font-semibold text-neutral-800">
                  Pengaturan Pernikahan
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Personalisasi nama pasangan dan tanggal hari H
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="Tutup modal pengaturan"
                className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-subtle hover:text-neutral-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label htmlFor="couple_name" className="block text-sm font-medium text-neutral-800 mb-1.5">
                  Nama Pasangan
                </label>
                <input
                  id="couple_name"
                  type="text"
                  value={settingsForm.couple_name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, couple_name: e.target.value })}
                  placeholder="Contoh: Raka & Nadya"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/50 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition"
                />
              </div>

              <div>
                <label htmlFor="wedding_date" className="block text-sm font-medium text-neutral-800 mb-1.5">
                  Tanggal Pernikahan
                </label>
                <input
                  id="wedding_date"
                  type="date"
                  value={settingsForm.wedding_date}
                  onChange={(e) => setSettingsForm({ ...settingsForm, wedding_date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/50 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="flex-1 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
                >
                  {savingSettings ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
