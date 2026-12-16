import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, CheckCircle2, Circle, Clock } from 'lucide-react';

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
      updated_by: username 
    }).eq('id', id);
    window.location.reload();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus tugas ini?')) return;
    await supabase.from('tasks').delete().eq('id', id);
    window.location.reload();
  };

  const filteredTasks = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'done': return <CheckCircle2 size={16} className="text-success" />;
      case 'in_progress': return <Clock size={16} className="text-warning" />;
      default: return <Circle size={16} className="text-neutral-300" />;
    }
  };

  const getStatusLabel = (status: string) => {
    return STATUS_OPTIONS.find((s) => s.value === status)?.label || status;
  };

  if (loading) return <div className="text-ink-muted text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">Timeline & Tugas</h1>
          <p className="text-sm text-ink-muted mt-1">Kelola tugas persiapan pernikahan</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
        >
          <Plus size={16} />
          Tambah Tugas
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'todo', 'in_progress', 'done'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-primary text-white'
                : 'bg-neutral-100 border border-neutral-300 text-ink-muted hover:bg-neutral-200 hover:text-neutral-800'
            }`}
          >
            {f === 'all' ? 'Semua' : getStatusLabel(f)}
          </button>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">{editingId ? 'Edit Tugas' : 'Tambah Tugas'}</h2>
              <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-neutral-200 text-ink-muted hover:text-neutral-800 transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Judul</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-800 mb-1">Deskripsi</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-sm font-medium text-neutral-800 mb-1">Tenggat</label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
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

      {/* Task list */}
      <div className="space-y-2">
        {filteredTasks.length === 0 ? (
          <div className="wedding-card rounded-xl p-8 text-center text-ink-subtle text-sm">
            Belum ada tugas.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div key={task.id} className="wedding-card rounded-xl p-4 flex items-start gap-3">
              <button
                onClick={() => {
                  const nextStatus = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
                  handleStatusChange(task.id, nextStatus);
                }}
                className="mt-0.5 shrink-0"
                title="Klik untuk ubah status"
              >
                {getStatusIcon(task.status)}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${task.status === 'done' ? 'text-ink-subtle line-through' : 'text-neutral-800'}`}>
                  {task.title}
                </p>
                {task.description && (
                  <p className="text-xs text-ink-muted mt-0.5">{task.description}</p>
                )}
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-ink-subtle">{getStatusLabel(task.status)}</span>
                  {task.due_date && (
                    <span className="text-xs text-ink-subtle">
                      {new Date(task.due_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <AuditBadge 
                    updatedBy={task.updated_by} 
                    updatedAt={task.updated_at}
                    createdAt={task.created_at}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => handleEdit(task)} className="p-1.5 rounded-md hover:bg-neutral-200 text-ink-subtle hover:text-neutral-800 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => handleDelete(task.id)} className="p-1.5 rounded-md hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors">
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
