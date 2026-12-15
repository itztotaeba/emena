import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { Wallet, PiggyBank, ListChecks, Calendar, Settings, X } from 'lucide-react';

interface BudgetSummary {
  totalEstimated: number;
  totalActual: number;
}

interface SavingsSummary {
  totalSaved: number;
}

interface Task {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
}

interface Settings {
  couple_name: string | null;
  wedding_date: string | null;
}

export default function Dashboard() {
  const [budget, setBudget] = useState<BudgetSummary>({ totalEstimated: 0, totalActual: 0 });
  const [savings, setSavings] = useState<SavingsSummary>({ totalSaved: 0 });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<Settings>({ couple_name: null, wedding_date: null });
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ couple_name: '', wedding_date: '' });
  const [settingsId, setSettingsId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [budgetRes, savingsRes, tasksRes, settingsRes] = await Promise.all([
        supabase.from('budget_items').select('estimated, actual'),
        supabase.from('savings').select('amount'),
        supabase.from('tasks').select('id, title, status, due_date').eq('status', 'in_progress').order('due_date', { ascending: true }).limit(5),
        supabase.from('wedding_settings').select('couple_name, wedding_date').limit(1).maybeSingle(),
      ]);

      // Log errors untuk debugging
      if (budgetRes.error) console.error('Budget error:', budgetRes.error);
      if (savingsRes.error) console.error('Savings error:', savingsRes.error);
      if (tasksRes.error) console.error('Tasks error:', tasksRes.error);
      if (settingsRes.error) console.error('Settings error:', settingsRes.error);

      if (budgetRes.data) {
        const totalEstimated = budgetRes.data.reduce((sum, item) => sum + Number(item.estimated), 0);
        const totalActual = budgetRes.data.reduce((sum, item) => sum + Number(item.actual), 0);
        setBudget({ totalEstimated, totalActual });
      }

      if (savingsRes.data) {
        const totalSaved = savingsRes.data.reduce((sum, item) => sum + Number(item.amount), 0);
        setSavings({ totalSaved });
      }

      if (tasksRes.data) {
        setTasks(tasksRes.data);
      }

      if (settingsRes.data) {
        setSettings(settingsRes.data);
        setSettingsId((settingsRes.data as any).id || null);
        setSettingsForm({
          couple_name: (settingsRes.data as any).couple_name || '',
          wedding_date: (settingsRes.data as any).wedding_date || '',
        });
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
    }
    setLoading(false);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      couple_name: settingsForm.couple_name || null,
      wedding_date: settingsForm.wedding_date || null,
    };

    if (settingsId) {
      await supabase.from('wedding_settings').update(payload).eq('id', settingsId);
    } else {
      const { data } = await supabase.from('wedding_settings').insert(payload).select('id').single();
      if (data) setSettingsId(data.id);
    }
    setShowSettings(false);
    window.location.reload();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
  };

  const budgetPercentage = budget.totalEstimated > 0 ? Math.round((budget.totalActual / budget.totalEstimated) * 100) : 0;
  const remaining = budget.totalEstimated - budget.totalActual;

  const daysUntilWedding = settings.wedding_date
    ? Math.ceil((new Date(settings.wedding_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  if (loading) {
    return <div className="text-stone-400 text-sm">Memuat dashboard...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-800">
            {settings.couple_name ? `Selamat datang, ${settings.couple_name}` : 'Dashboard'}
          </h1>
          <p className="text-sm text-stone-400 mt-1">Ringkasan persiapan pernikahan</p>
        </div>
        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50 transition-colors"
        >
          <Settings size={16} strokeWidth={1.8} />
          Pengaturan
        </button>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-800">Pengaturan Pernikahan</h2>
              <button onClick={() => setShowSettings(false)} className="p-1 rounded-md hover:bg-stone-100 text-stone-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Nama Pasangan</label>
                <input
                  type="text"
                  value={settingsForm.couple_name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, couple_name: e.target.value })}
                  placeholder="Contoh: Andi & Budi"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Tanggal Pernikahan</label>
                <input
                  type="date"
                  value={settingsForm.wedding_date}
                  onChange={(e) => setSettingsForm({ ...settingsForm, wedding_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowSettings(false)} className="flex-1 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-md bg-stone-100">
              <Wallet size={16} className="text-stone-600" strokeWidth={1.8} />
            </div>
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">Anggaran</span>
          </div>
          <p className="text-xl font-semibold text-stone-800">{formatCurrency(budget.totalEstimated)}</p>
          <p className="text-xs text-stone-400 mt-1">Terpakai: {budgetPercentage}%</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-md bg-emerald-50">
              <Wallet size={16} className="text-emerald-600" strokeWidth={1.8} />
            </div>
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">Sisa</span>
          </div>
          <p className="text-xl font-semibold text-stone-800">{formatCurrency(remaining)}</p>
          <p className="text-xs text-stone-400 mt-1">dari total anggaran</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-md bg-blue-50">
              <PiggyBank size={16} className="text-blue-600" strokeWidth={1.8} />
            </div>
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">Tabungan</span>
          </div>
          <p className="text-xl font-semibold text-stone-800">{formatCurrency(savings.totalSaved)}</p>
          <p className="text-xs text-stone-400 mt-1">total terkumpul</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-md bg-amber-50">
              <Calendar size={16} className="text-amber-600" strokeWidth={1.8} />
            </div>
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wide">Hari H</span>
          </div>
          <p className="text-xl font-semibold text-stone-800">
            {daysUntilWedding !== null ? `${daysUntilWedding} hari` : '—'}
          </p>
          <p className="text-xs text-stone-400 mt-1">
            {settings.wedding_date ? new Date(settings.wedding_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Belum diatur'}
          </p>
        </div>
      </div>

      {/* Tasks in progress */}
      <div className="bg-white rounded-xl border border-stone-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <ListChecks size={18} className="text-stone-500" strokeWidth={1.8} />
          <h2 className="text-sm font-semibold text-stone-700">Tugas Berjalan</h2>
        </div>
        {tasks.length === 0 ? (
          <p className="text-sm text-stone-400">Tidak ada tugas yang sedang berjalan.</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-stone-50">
                <span className="text-sm text-stone-700">{task.title}</span>
                {task.due_date && (
                  <span className="text-xs text-stone-400">
                    {new Date(task.due_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
