import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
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
  exportDashboardToPdfScreenshot,
  exportWeddingToExcel,
  exportWeddingToPdfText,
  countTotalRecords,
  type ExportWeddingData,
} from '../helpers/exportWedding';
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
  Heart,
  TrendingUp,
  ChevronDown,
  Loader2,
  FileSpreadsheet,
  FileText,
  Camera,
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
  description?: string | null;
  status: 'todo' | 'in_progress' | 'done';
  due_date: string | null;
}

interface GuestItem {
  id: string;
  name: string;
  pax: number;
  status: 'no_response' | 'attending' | 'not_attending';
  category?: string | null;
  circle?: string | null;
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
      <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-semibold text-neutral-800 leading-[1.12] tracking-tight">
        Jurnal Persiapan{' '}
        <span className="font-serif-accent italic font-normal text-primary">Pernikahan</span>
      </h1>
    );
  }

  const parts = name.split('&');
  if (parts.length === 2) {
    return (
      <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[44px] font-semibold text-neutral-800 leading-[1.1] tracking-tight">
        {parts[0].trim()}{' '}
        <span className="font-serif-accent italic font-normal text-accent-ink px-1">&amp;</span>{' '}
        {parts[1].trim()}
      </h1>
    );
  }

  return (
    <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-semibold text-neutral-800 leading-[1.12] tracking-tight">
      {name}
    </h1>
  );
}

function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-pulse" aria-busy="true" aria-label="Memuat dashboard">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-64 rounded-[30px] liquid-glass" />
        <div className="lg:col-span-5 h-64 rounded-[30px] liquid-glass" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 h-80 rounded-[30px] liquid-glass" />
        <div className="lg:col-span-7 h-80 rounded-[30px] liquid-glass" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 h-72 rounded-[30px] liquid-glass" />
        <div className="lg:col-span-4 h-72 rounded-[30px] liquid-glass" />
        <div className="lg:col-span-3 h-72 rounded-[30px] liquid-glass" />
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
  const [isExporting, setIsExporting] = useState(false);
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
  const [toast, setToast] = useState<{
    type: 'loading' | 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const dashboardRef = useRef<HTMLDivElement>(null);
  const pdfMenuRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    loadData();
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!pdfMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (pdfMenuRef.current && !pdfMenuRef.current.contains(e.target as Node)) {
        setPdfMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPdfMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pdfMenuOpen]);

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
        supabase.from('tasks').select('id, title, description, status, due_date').order('due_date', { ascending: true, nullsFirst: false }),
        supabase.from('guests').select('id, name, pax, status, category, circle'),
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

  const showToast = (
    type: 'loading' | 'info' | 'success' | 'error',
    message: string,
    autoHideMs?: number,
  ) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast({ type, message });
    if (autoHideMs) {
      toastTimerRef.current = window.setTimeout(() => setToast(null), autoHideMs);
    }
  };

  const buildExportPayload = (): ExportWeddingData => ({
    coupleName: settings.couple_name,
    weddingDate: settings.wedding_date,
    budgetItems,
    savingsItems,
    savingsTargets,
    tasks,
    guests,
    vendors,
  });

  const hasExportData =
    !loading &&
    (budgetItems.length > 0 ||
      savingsItems.length > 0 ||
      tasks.length > 0 ||
      guests.length > 0 ||
      vendors.length > 0 ||
      Boolean(settings.couple_name || settings.wedding_date));

  const runExport = async (
    task: () => Promise<string>,
    errorMessage: string,
    initialWarning?: string,
  ) => {
    if (isExporting) return;
    setIsExporting(true);
    setPdfMenuOpen(false);
    const payload = buildExportPayload();
    const isLarge = countTotalRecords(payload) > 150;

    showToast(
      'loading',
      initialWarning ||
        (isLarge
          ? 'Data cukup banyak, proses export mungkin membutuhkan waktu lebih lama'
          : 'Sedang menyiapkan file...'),
    );

    try {
      // Yield a frame so the loading toast and disabled button state paint before heavy work.
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      await task();
      showToast('success', 'File berhasil di-download!', 3500);
    } catch (err) {
      console.error('Export failed:', err);
      showToast('error', errorMessage, 4500);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = () =>
    runExport(() => exportWeddingToExcel(buildExportPayload()), 'Gagal membuat file Excel');

  const handleExportPdfText = () =>
    runExport(() => exportWeddingToPdfText(buildExportPayload()), 'Gagal membuat file PDF');

  const handleExportPdfScreenshot = () =>
    runExport(
      async () => {
        if (!dashboardRef.current) throw new Error('Dashboard container unavailable');
        return exportDashboardToPdfScreenshot(dashboardRef.current, {
          coupleName: settings.couple_name,
          weddingDate: settings.wedding_date,
        });
      },
      'Gagal membuat file PDF',
      'Proses render PDF mungkin membutuhkan waktu beberapa detik',
    );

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
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-danger-tint text-danger-ink border border-danger/35">
          Lewat • {dateLabel}
        </span>
      );
    }
    if (diff <= 7) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-warning-tint text-warning-ink border border-warning/45">
          {diff === 0 ? 'Hari ini' : `${diff}h lagi`} • {dateLabel}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/75 text-ink-muted border border-neutral-300/80">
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
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const budgetProgressColor =
    budgetMetrics.percentage > 100
      ? 'bg-danger'
      : budgetMetrics.percentage > 85
      ? 'bg-warning'
      : 'bg-primary';

  const attendingShare =
    guestMetrics.totalInvited > 0
      ? Math.round((guestMetrics.attendingCount / guestMetrics.totalInvited) * 100)
      : 0;
  const pendingShare =
    guestMetrics.totalInvited > 0
      ? Math.round((guestMetrics.pendingCount / guestMetrics.totalInvited) * 100)
      : 0;
  const declinedShare = Math.max(0, 100 - attendingShare - pendingShare);

  return (
    <div ref={dashboardRef} className="max-w-7xl mx-auto space-y-5">
      {/* Row 1: Editorial Couple Masthead + Orbital Readiness Lens */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Couple Masthead Plaque */}
        <motion.section
          {...motionProps(0)}
          className="lg:col-span-7 liquid-glass-primary rounded-[30px] p-6 sm:p-8 flex flex-col justify-between gap-6 relative z-20"
        >
          {/* Architectural monogram contour rings */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[30px]"
            aria-hidden="true"
          >
            <div className="absolute -right-14 -top-14 h-64 w-64 rounded-full border border-primary-border/60" />
            <div className="absolute -right-4 -top-4 h-44 w-44 rounded-full border border-accent-border/75" />
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/75 backdrop-blur-xs border border-white text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-dark shadow-2xs">
              <Heart size={11} className="text-primary fill-primary" aria-hidden="true" />
              <span>Wedding Plan</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasExportData && (
                <div className="flex flex-wrap items-center gap-2" data-export-ignore="true">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    disabled={isExporting}
                    title="Download seluruh data dalam format spreadsheet"
                    className="liquid-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {isExporting ? (
                      <Loader2 size={13} className="animate-spin text-primary" aria-hidden="true" />
                    ) : (
                      <FileSpreadsheet size={13} className="text-primary" aria-hidden="true" />
                    )}
                    <span>📥 Export Excel</span>
                  </button>

                  <div className="relative" ref={pdfMenuRef}>
                    <button
                      type="button"
                      onClick={() => setPdfMenuOpen((v) => !v)}
                      disabled={isExporting}
                      aria-expanded={pdfMenuOpen}
                      aria-haspopup="menu"
                      title="Download ringkasan pernikahan dalam format dokumen"
                      className="liquid-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {isExporting ? (
                        <Loader2 size={13} className="animate-spin text-secondary" aria-hidden="true" />
                      ) : (
                        <FileText size={13} className="text-secondary" aria-hidden="true" />
                      )}
                      <span>📄 Export PDF</span>
                      <ChevronDown size={12} className="text-ink-muted" aria-hidden="true" />
                    </button>

                    {pdfMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-2 w-72 liquid-glass-sheet rounded-2xl p-1.5 z-50 space-y-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isExporting}
                          onClick={handleExportPdfText}
                          className="w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-xl hover:bg-primary-tint/70 transition-colors disabled:opacity-55"
                        >
                          <FileText size={15} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <p className="text-xs font-semibold text-neutral-800">
                              Opsi A: PDF Ringkas (Teks)
                            </p>
                            <p className="text-[11px] text-ink-muted leading-snug">
                              Ringan, cepat &amp; direkomendasikan
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isExporting}
                          onClick={handleExportPdfScreenshot}
                          className="w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-xl hover:bg-warning-tint/70 transition-colors disabled:opacity-55"
                        >
                          <Camera size={15} className="text-accent-ink shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <p className="text-xs font-semibold text-neutral-800">
                              Opsi B: PDF Screenshot Tampilan
                            </p>
                            <p className="text-[11px] text-ink-muted leading-snug">
                              Render grafik dashboard (proses lebih berat)
                            </p>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                data-export-ignore="true"
                className="liquid-btn-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium"
              >
                <Settings size={13} className="text-ink-muted" aria-hidden="true" />
                <span>Atur Tanggal &amp; Nama</span>
              </button>
            </div>
          </div>

          <div className="relative space-y-2.5">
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
                    {taskMetrics.done} dari {taskMetrics.total} tugas tuntas
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Embedded Countdown Glass Ribbon */}
          <div className="relative liquid-glass-accent rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">
                Menuju Hari H
              </p>
              {countdown === null ? (
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="mt-1 text-sm font-semibold text-primary hover:text-primary-dark hover:underline"
                >
                  Pilih tanggal pernikahan →
                </button>
              ) : countdown.days > 0 ? (
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-editorial text-4xl font-semibold text-neutral-800 tabular-nums leading-none">
                    {countdown.days}
                  </span>
                  <span className="font-serif-accent italic text-base text-ink-muted">
                    hari lagi menuju pelaminan
                  </span>
                </div>
              ) : countdown.days === 0 ? (
                <p className="font-editorial text-2xl font-semibold text-primary mt-0.5">
                  Hari Bahagia Tiba!
                </p>
              ) : (
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-editorial text-3xl font-semibold text-primary-dark tabular-nums leading-none">
                    +{Math.abs(countdown.days)}
                  </span>
                  <span className="font-serif-accent italic text-base text-ink-muted">
                    hari setelah hari bahagia
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle font-medium">
                  Komitmen Vendor
                </p>
                <p className="text-sm font-semibold text-neutral-800 tabular-nums mt-0.5">
                  {vendorMetrics.paidFull + vendorMetrics.paidDp} / {vendorMetrics.total} diamankan
                </p>
              </div>
              <Link
                to="/timeline"
                aria-label="Lihat timeline persiapan"
                className="h-9 w-9 rounded-full liquid-btn-glass flex items-center justify-center text-primary-dark"
              >
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Readiness Orbital Plaque */}
        <motion.section
          {...motionProps(0.06)}
          className="lg:col-span-5 liquid-glass rounded-[30px] p-6 sm:p-7 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={readiness.donutData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={43}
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
                <span className="font-editorial text-2xl font-semibold text-neutral-800 tabular-nums leading-none">
                  {readiness.score}%
                </span>
                <span className="text-[9px] uppercase tracking-[0.14em] text-ink-subtle mt-1 font-semibold">
                  Siap
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Indeks Kesiapan
              </p>
              <h2 className="font-editorial text-xl font-semibold text-neutral-800 leading-snug">
                {readiness.score >= 80
                  ? 'Hampir siap menuju pelaminan'
                  : readiness.score >= 45
                  ? 'Berjalan di jalur yang tepat'
                  : 'Langkah awal yang indah'}
              </h2>
              <p className="text-xs text-ink-muted">
                Akumulasi tugas, vendor, seserahan &amp; RSVP
              </p>
            </div>
          </div>

          <div className="border-t border-neutral-300/60 pt-4 space-y-2.5">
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
                className="group block rounded-2xl px-3 py-2 -mx-2 hover:bg-white/65 transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-neutral-800 group-hover:text-primary-dark transition-colors">
                    {row.label}
                  </span>
                  <span className="text-ink-muted tabular-nums">{row.stat}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-300/60 overflow-hidden">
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

      {/* Row 2: Unified Financial Atelier Stack + Category Allocation Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Financial Atelier Stack (Anggaran + Tabungan in one narrative) */}
        <motion.section
          {...motionProps(0.12)}
          className="lg:col-span-5 liquid-glass rounded-[30px] p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          {/* Budget Block */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-primary-tint border border-primary-border flex items-center justify-center text-primary">
                  <Wallet size={16} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    Anggaran Pernikahan
                  </p>
                  <p className="text-xs text-ink-muted">Realisasi {budgetMetrics.percentage}%</p>
                </div>
              </div>
              <Link
                to="/budget"
                className="liquid-btn-glass inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-primary-dark"
              >
                <span>Kelola</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <p className="font-editorial text-3xl font-semibold text-neutral-800 tabular-nums tracking-tight">
              {formatCurrency(budgetMetrics.totalEstimated)}
            </p>

            <div className="h-2 w-full rounded-full bg-neutral-300/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${budgetProgressColor}`}
                style={{ width: `${Math.min(100, budgetMetrics.percentage)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="liquid-subglass rounded-2xl px-3.5 py-2.5">
                <p className="text-[11px] text-ink-subtle">Sudah Terpakai</p>
                <p className="text-sm font-semibold text-neutral-800 tabular-nums mt-0.5">
                  {formatCurrency(budgetMetrics.totalActual)}
                </p>
              </div>
              <div className="liquid-subglass rounded-2xl px-3.5 py-2.5">
                <p className="text-[11px] text-ink-subtle">Sisa Anggaran</p>
                <p
                  className={`text-sm font-semibold tabular-nums mt-0.5 ${
                    budgetMetrics.remaining < 0 ? 'text-danger-ink' : 'text-primary-dark'
                  }`}
                >
                  {formatCurrency(budgetMetrics.remaining)}
                </p>
              </div>
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="border-t border-neutral-300/65" />

          {/* Savings Block */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-success-tint border border-success/30 flex items-center justify-center text-primary">
                  <PiggyBank size={16} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    Tabungan Terkumpul
                  </p>
                  <p className="text-xs text-ink-muted">{savingsItems.length} transaksi masuk</p>
                </div>
              </div>
              <Link
                to="/savings"
                className="liquid-btn-glass inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-primary-dark"
              >
                <span>Catat</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <p className="font-editorial text-2xl font-semibold text-neutral-800 tabular-nums tracking-tight">
                {formatCurrency(savingsMetrics.totalSaved)}
              </p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-tint text-success-ink tabular-nums">
                {savingsMetrics.coverageVsBudget}% tutup anggaran
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-neutral-300/60 overflow-hidden">
              <div
                className="h-full rounded-full bg-success transition-all duration-500"
                style={{ width: `${savingsMetrics.coverageVsBudget}%` }}
              />
            </div>
          </div>
        </motion.section>

        {/* Budget Category Chart */}
        <motion.section
          {...motionProps(0.18)}
          className="lg:col-span-7 liquid-glass rounded-[30px] p-6 sm:p-7 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-neutral-800 flex items-center gap-2">
                <TrendingUp size={17} className="text-primary" aria-hidden="true" />
                Alokasi &amp; Realisasi Anggaran
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Perbandingan estimasi dan biaya aktual per kategori utama
              </p>
            </div>
            <div className="liquid-segment-track px-3 py-1.5 gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary" aria-hidden="true" />
                Estimasi
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
                Realisasi
              </span>
            </div>
          </div>

          {budgetMetrics.byCategory.length === 0 ? (
            <div className="flex-1 min-h-[260px] rounded-2xl liquid-subglass border-dashed flex flex-col items-center justify-center text-center p-6">
              <Wallet size={24} className="text-primary mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-neutral-800">Belum ada pos anggaran</p>
              <p className="text-xs text-ink-muted mt-1 max-w-xs">
                Tambahkan item anggaran untuk melihat grafik perbandingan estimasi dan realisasi biaya.
              </p>
              <Link
                to="/budget"
                className="liquid-btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium"
              >
                Kelola Anggaran
              </Link>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={budgetMetrics.byCategory}
                  margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(220, 228, 224, 0.7)" vertical={false} />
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
                    cursor={{ fill: 'rgba(239, 246, 241, 0.55)' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="liquid-glass-sheet rounded-2xl px-3.5 py-2.5 text-xs">
                          <p className="font-semibold text-neutral-800 mb-1.5">{label}</p>
                          {payload.map((entry) => (
                            <div
                              key={String(entry.dataKey)}
                              className="flex items-center justify-between gap-4 py-0.5 tabular-nums"
                            >
                              <span className="text-ink-muted capitalize">{entry.name}</span>
                              <span className="font-semibold text-neutral-800">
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
                    radius={[8, 8, 3, 3]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="realisasi"
                    name="Realisasi"
                    fill="#2F6A43"
                    radius={[8, 8, 3, 3]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.section>
      </div>

      {/* Row 3: Asymmetric Operations Trio (Tasks 5 / Guests+Seserahan 4 / Vendor+Shortcuts 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Priority Tasks */}
        <motion.section
          {...motionProps(0.24)}
          className="lg:col-span-5 liquid-glass rounded-[30px] p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-primary-tint border border-primary-border flex items-center justify-center text-primary">
                  <ListChecks size={16} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-neutral-800">
                    Tugas Prioritas
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {taskMetrics.inProgress} berjalan • {taskMetrics.todo} menunggu
                  </p>
                </div>
              </div>
              <Link
                to="/timeline"
                className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1"
              >
                Semua
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {taskMetrics.priorityList.length === 0 ? (
              <div className="liquid-subglass rounded-2xl p-8 text-center">
                <CheckCircle2 size={24} className="mx-auto text-success mb-2" aria-hidden="true" />
                <p className="text-sm font-medium text-neutral-800">Semua tugas sudah tuntas!</p>
                <p className="text-xs text-ink-muted mt-1">
                  Tambahkan milestone baru di Timeline jika ada detail tambahan.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {taskMetrics.priorityList.map((task) => {
                  const isUpdating = updatingTaskId === task.id;
                  return (
                    <li
                      key={task.id}
                      className="liquid-subglass flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-2xl hover:bg-white/80 transition-colors"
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
          </div>
        </motion.section>

        {/* Guests & Seserahan Curation */}
        <motion.section
          {...motionProps(0.28)}
          className="lg:col-span-4 liquid-glass-secondary rounded-[30px] p-6 flex flex-col justify-between gap-5"
        >
          {/* Guest RSVP */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-white/80 border border-secondary-border flex items-center justify-center text-secondary">
                  <Users size={16} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    RSVP Tamu
                  </p>
                  <p className="text-xs text-ink-muted">
                    {guestMetrics.totalInvited} undangan ({guestMetrics.totalPax} pax)
                  </p>
                </div>
              </div>
              <Link
                to="/guests"
                aria-label="Buka halaman tamu"
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-secondary"
              >
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-editorial text-3xl font-semibold text-neutral-800 tabular-nums">
                {guestMetrics.attendingPax}
              </span>
              <span className="text-xs font-medium text-primary-dark">pax terkonfirmasi hadir</span>
            </div>

            {/* Proportional RSVP Bar */}
            <div className="h-2 w-full rounded-full bg-white/70 overflow-hidden flex">
              {attendingShare > 0 && (
                <div className="bg-success h-full" style={{ width: `${attendingShare}%` }} />
              )}
              {pendingShare > 0 && (
                <div className="bg-warning h-full" style={{ width: `${pendingShare}%` }} />
              )}
              {declinedShare > 0 && (
                <div className="bg-danger/70 h-full" style={{ width: `${declinedShare}%` }} />
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-success-tint text-success-ink">
                Hadir: {guestMetrics.attendingCount}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/75 text-ink-muted border border-neutral-300/70">
                Menunggu: {guestMetrics.pendingCount}
              </span>
            </div>
          </div>

          <div className="border-t border-secondary-border/50" />

          {/* Seserahan */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-accent-tint border border-accent-border flex items-center justify-center text-accent-ink">
                  <Gift size={16} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    Kurasi Seserahan
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Nilai {formatCurrency(seserahanMetrics.totalValue)}
                  </p>
                </div>
              </div>
              <Link
                to="/seserahan"
                aria-label="Buka halaman seserahan"
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-accent-ink"
              >
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="flex items-baseline justify-between">
              <p className="font-editorial text-2xl font-semibold text-neutral-800 tabular-nums">
                {seserahanMetrics.bought}/{seserahanMetrics.total}{' '}
                <span className="font-sans text-xs font-normal text-ink-muted">item dibeli</span>
              </p>
              <span className="text-xs font-semibold text-accent-ink tabular-nums">
                {seserahanMetrics.boughtRate}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${seserahanMetrics.boughtRate}%` }}
              />
            </div>
          </div>
        </motion.section>

        {/* Vendor Commitment + Quick Actions */}
        <motion.section
          {...motionProps(0.32)}
          className="lg:col-span-3 liquid-glass rounded-[30px] p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store size={16} className="text-primary" aria-hidden="true" />
                <h2 className="font-editorial text-lg font-semibold text-neutral-800">Vendor</h2>
              </div>
              <Link
                to="/vendors"
                className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-0.5"
              >
                Detail
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="space-y-2.5">
              <div className="liquid-subglass rounded-2xl p-3.5">
                <p className="text-[11px] text-ink-subtle">Total Nilai Deal</p>
                <p className="text-base font-bold text-neutral-800 tabular-nums mt-0.5">
                  {formatCurrency(vendorMetrics.totalDeal)}
                </p>
              </div>
              <div className="rounded-2xl bg-success-tint/80 border border-success/25 p-3.5">
                <p className="text-[11px] text-primary-dark font-medium">Total DP Terbayar</p>
                <p className="text-base font-bold text-neutral-800 tabular-nums mt-0.5">
                  {formatCurrency(vendorMetrics.totalDp)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-success-tint text-success-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                Lunas: {vendorMetrics.paidFull}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-warning-tint text-warning-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                DP: {vendorMetrics.paidDp}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/75 text-ink-muted border border-neutral-300/70">
                Belum: {vendorMetrics.uncontracted}
              </span>
            </div>
          </div>

          <div className="border-t border-neutral-300/60 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle mb-2.5">
              Aksi Cepat
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { to: '/budget', label: 'Anggaran', icon: Wallet },
                { to: '/savings', label: 'Tabungan', icon: PiggyBank },
                { to: '/guests', label: 'Tamu', icon: Users },
                { to: '/seserahan', label: 'Seserahan', icon: Gift },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="liquid-btn-glass flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium text-neutral-800"
                >
                  <action.icon size={13} className="text-primary shrink-0" aria-hidden="true" />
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
          className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wedding-settings-title"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="wedding-settings-title" className="font-editorial text-2xl font-semibold text-neutral-800">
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
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-subtle hover:text-neutral-800"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label htmlFor="couple_name" className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
                  Nama Pasangan
                </label>
                <input
                  id="couple_name"
                  type="text"
                  value={settingsForm.couple_name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, couple_name: e.target.value })}
                  placeholder="Contoh: Raka & Nadya"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
                />
              </div>

              <div>
                <label htmlFor="wedding_date" className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
                  Tanggal Pernikahan
                </label>
                <input
                  id="wedding_date"
                  type="date"
                  value={settingsForm.wedding_date}
                  onChange={(e) => setSettingsForm({ ...settingsForm, wedding_date: e.target.value })}
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="liquid-btn-glass flex-1 py-2.5 rounded-full text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="liquid-btn-primary flex-1 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60"
                >
                  {savingSettings ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightweight Export Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-export-ignore="true"
          className={`fixed bottom-24 lg:bottom-6 right-4 sm:right-6 z-50 liquid-glass-sheet rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs font-medium shadow-lg border ${
            toast.type === 'error'
              ? 'border-danger/40 text-danger-ink'
              : toast.type === 'success'
              ? 'border-success/40 text-success-ink'
              : 'border-primary-border text-neutral-800'
          }`}
        >
          {toast.type === 'loading' && (
            <Loader2 size={15} className="animate-spin text-primary shrink-0" aria-hidden="true" />
          )}
          {toast.type === 'success' && (
            <CheckCircle2 size={15} className="text-success shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
