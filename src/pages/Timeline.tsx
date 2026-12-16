import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, CheckCircle2, Circle, Clock, Calendar } from 'lucide-react';

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  due_date: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

const STATUS_OPTIONS = [
  { value: 'todo', label: 'Belum' },
  { value: 'in_progress', label: 'Sedang' },
  { value: 'done', label: 'Selesai' },
];

export default function Timeline() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', status: 'todo', due_date: '' });
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('tasks').select('*').order('due_date', { ascending: true });
    if (error) {
      console.error('Error loading tasks:', error);
      alert('Gagal memuat data tugas. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
    }
    if (!error && data) setTasks(data);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ title: '', description: '', status: 'todo', due_date: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description || null,
      status: form.status,
      due_date: form.due_date || null,
      updated_by: username,
    };

    if (editingId) {
      await supabase.from('tasks').update(payload).eq('id', editingId);
    } else {
      await supabase.from('tasks').insert({ ...payload, created_by: username });
    }
    resetForm();
    window.location.reload();
  };

  const handleEdit = (task: Task) => {
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      due_date: task.due_date || '',
    });
    setEditingId(task.id);
    setShowForm(true);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await supabase.from('tasks').update({
      status,
      updated_by: username,
    }).eq('id', id);
    window.location.reload();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus tugas ini?')) return;
    await supabase.from('tasks').delete().eq('id', id);
    window.location.reload();
  };

  const filteredTasks = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'done': return <CheckCircle2 size={18} className="text-success" />;
      case 'in_progress': return <Clock size={18} className="text-accent-ink" />;
      default: return <Circle size={18} className="text-ink-subtle" />;
    }
  };

  const getStatusLabel = (status: string) => {
    return STATUS_OPTIONS.find((s) => s.value === status)?.label || status;
  };

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'done': return 'bg-success-tint text-success-ink';
      case 'in_progress': return 'bg-warning-tint text-warning-ink';
      default: return 'bg-white/75 text-ink-muted border border-neutral-300/70';
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 animate-pulse">
        <div className="h-24 rounded-[28px] liquid-glass" />
        <div className="h-28 rounded-[24px] liquid-glass" />
        <div className="h-28 rounded-[24px] liquid-glass" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
            Agenda &amp; Milestone
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Timeline <span className="font-serif-accent italic font-normal text-primary">Persiapan</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {doneCount} dari {tasks.length} milestone selesai
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
        >
          <Plus size={16} />
          Tambah Tugas
        </button>
      </div>

      {/* iOS 26 Segmented Glass Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-segment-track">
          {['all', 'todo', 'in_progress', 'done'].map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`relative px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  active ? 'text-primary-dark font-semibold' : 'text-ink-muted hover:text-neutral-800'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="timeline-filter-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full liquid-segment-active"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{f === 'all' ? 'Semua' : getStatusLabel(f)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-neutral-800">
                {editingId ? 'Edit Tugas' : 'Tambah Tugas'}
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
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Judul</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Deskripsi</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Tenggat</label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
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

      {/* Editorial Milestone Stream */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="liquid-glass rounded-[28px] p-12 text-center text-ink-subtle text-sm">
            Belum ada tugas pada filter ini.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className="liquid-glass liquid-glass-interactive rounded-[24px] p-4 sm:p-5 flex items-start gap-3.5"
            >
              <button
                onClick={() => {
                  const nextStatus = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
                  handleStatusChange(task.id, nextStatus);
                }}
                className="mt-0.5 shrink-0 h-8 w-8 rounded-full liquid-subglass flex items-center justify-center hover:scale-105 transition-transform"
                title="Klik untuk ubah status"
              >
                {getStatusIcon(task.status)}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-sm sm:text-base font-semibold ${task.status === 'done' ? 'text-ink-subtle line-through' : 'text-neutral-800'}`}>
                    {task.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getStatusPillClass(task.status)}`}>
                      {getStatusLabel(task.status)}
                    </span>
                    {task.due_date && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/75 text-ink-muted border border-neutral-300/70">
                        <Calendar size={11} className="text-accent-ink" />
                        {new Date(task.due_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                  </div>
                </div>
                {task.description && (
                  <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">{task.description}</p>
                )}
                <div className="mt-2.5">
                  <AuditBadge
                    updatedBy={task.updated_by}
                    updatedAt={task.updated_at}
                    createdAt={task.created_at}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleEdit(task)}
                  aria-label={`Edit ${task.title}`}
                  className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-white/90 text-ink-subtle hover:text-neutral-800 transition-colors"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleDelete(task.id)}
                  aria-label={`Hapus ${task.title}`}
                  className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
