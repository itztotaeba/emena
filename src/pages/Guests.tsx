import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import JsonTransferButton from '../components/JsonTransferButton';
import { getCurrentUsername } from '../helpers/userUtils';
import { Plus, Pencil, Trash2, X, Users, ChevronLeft, ChevronRight } from 'lucide-react';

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

const PAGE_SIZE = 30;

const STATUS_OPTIONS = [
  { value: 'no_response', label: 'Belum Respon' },
  { value: 'attending', label: 'Hadir' },
  { value: 'not_attending', label: 'Tidak Hadir' },
];

export default function Guests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', pax: '1', status: 'no_response', category: '', circle: '' });
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [summary, setSummary] = useState({
    total: 0,
    totalPax: 0,
    attendingCount: 0,
    attendingPax: 0,
    pendingCount: 0,
    notAttendingCount: 0,
  });

  useEffect(() => {
    if (search === debouncedSearch) return;
    const delay = search === '' ? 0 : 250;
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, delay);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    const loadSummary = async () => {
      const { data, error } = await supabase.from('guests').select('pax, status');
      if (cancelled || error || !data) return;
      const next = data.reduce(
        (acc, g) => {
          const pax = Number(g.pax || 0);
          acc.total += 1;
          acc.totalPax += pax;
          if (g.status === 'attending') {
            acc.attendingCount += 1;
            acc.attendingPax += pax;
          } else if (g.status === 'no_response') {
            acc.pendingCount += 1;
          } else if (g.status === 'not_attending') {
            acc.notAttendingCount += 1;
          }
          return acc;
        },
        { total: 0, totalPax: 0, attendingCount: 0, attendingPax: 0, pendingCount: 0, notAttendingCount: 0 }
      );
      setSummary(next);
    };
    loadSummary();
    return () => { cancelled = true; };
  }, [refreshKey]);

  useEffect(() => {
    let cancelled = false;
    const loadGuests = async () => {
      setFetching(true);
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let query = supabase
        .from('guests')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }
      const safeQ = debouncedSearch.trim().replace(/[(),]/g, '');
      if (safeQ) {
        query = query.or(`name.ilike.%${safeQ}%,category.ilike.%${safeQ}%,circle.ilike.%${safeQ}%`);
      }

      const { data, count, error } = await query.range(from, to);
      if (cancelled) return;
      if (error) {
        console.error('Error loading guests:', error);
        alert('Gagal memuat data tamu. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
      } else {
        setGuests(data || []);
        setTotalCount(count ?? 0);
      }
      setFetching(false);
      setLoading(false);
    };
    loadGuests();
    return () => { cancelled = true; };
  }, [page, filter, debouncedSearch, refreshKey]);

  const handleImported = () => {
    setPage(1);
    setRefreshKey((k) => k + 1);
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

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const startItem = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, totalCount);

  const attendingPct = summary.total > 0 ? Math.round((summary.attendingCount / summary.total) * 100) : 0;
  const pendingPct = summary.total > 0 ? Math.round((summary.pendingCount / summary.total) * 100) : 0;
  const declinedPct = summary.total > 0 ? Math.max(0, 100 - attendingPct - pendingPct) : 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'attending':
        return <span className="inline-flex max-w-full items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-tint text-success-ink">Hadir</span>;
      case 'not_attending':
        return <span className="inline-flex max-w-full items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium bg-danger-tint text-danger-ink">Tidak Hadir</span>;
      default:
        return <span className="inline-flex max-w-full items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/75 border border-neutral-300/70 text-ink-muted">Belum Respon</span>;
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5 animate-pulse">
        <div className="h-40 rounded-[30px] liquid-glass" />
        <div className="h-72 rounded-[30px] liquid-glass" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-secondary">
            Daftar Kehadiran
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Tamu <span className="font-serif-accent italic font-normal text-primary">Undangan</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">Kelola konfirmasi kehadiran dan kapasitas kursi</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <JsonTransferButton collections={['guests']} label="Export/Import" onImported={handleImported} />
          <input
            type="text"
            placeholder="Cari tamu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 min-w-0 flex-1 sm:flex-none px-4 rounded-full border border-neutral-300/70 bg-white/70 text-sm placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary sm:w-56"
          />
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="liquid-btn-primary inline-flex shrink-0 items-center whitespace-nowrap gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
          >
            <Plus size={16} className="shrink-0" />
            Tambah Tamu
          </button>
        </div>
      </div>

      {/* RSVP Horizon Plaque */}
      <section className="liquid-glass-secondary rounded-[30px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-white/80 border border-secondary-border flex items-center justify-center text-secondary">
              <Users size={16} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                Konfirmasi Hadir
              </p>
              <p className="text-xs text-ink-muted">{summary.total} undangan • {summary.totalPax} total pax</p>
            </div>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="font-editorial text-4xl font-semibold text-neutral-800 tabular-nums">
              {summary.attendingPax} pax
            </span>
            <span className="text-sm font-medium text-primary-dark">
              dari {summary.attendingCount} tamu hadir
            </span>
          </div>

          {/* Multi-segment RSVP proportion bar */}
          <div className="h-2.5 w-full rounded-full bg-white/75 border border-white overflow-hidden flex">
            {attendingPct > 0 && <div className="bg-success h-full" style={{ width: `${attendingPct}%` }} />}
            {pendingPct > 0 && <div className="bg-warning h-full" style={{ width: `${pendingPct}%` }} />}
            {declinedPct > 0 && <div className="bg-danger/70 h-full" style={{ width: `${declinedPct}%` }} />}
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="liquid-subglass rounded-2xl p-2.5 sm:p-3.5 text-center min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] sm:tracking-[0.08em] text-ink-subtle truncate">Hadir</p>
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-primary-dark mt-1 tabular-nums">{summary.attendingCount}</p>
          </div>
          <div className="liquid-subglass rounded-2xl p-2.5 sm:p-3.5 text-center min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] sm:tracking-[0.08em] text-ink-subtle truncate">Menunggu</p>
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-neutral-800 mt-1 tabular-nums">{summary.pendingCount}</p>
          </div>
          <div className="liquid-subglass rounded-2xl p-2.5 sm:p-3.5 text-center min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] sm:tracking-[0.08em] text-ink-subtle truncate">Berhalangan</p>
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-danger-ink mt-1 tabular-nums">{summary.notAttendingCount}</p>
          </div>
        </div>
      </section>

      {/* Segmented Filter */}
      <div className="liquid-segment-track">
        {['all', 'no_response', 'attending', 'not_attending'].map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`relative px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                active ? 'text-primary-dark font-semibold' : 'text-ink-muted hover:text-neutral-800'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="guests-filter-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full liquid-segment-active"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">
                {f === 'all' ? 'Semua' : STATUS_OPTIONS.find((s) => s.value === f)?.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="liquid-glass-sheet rounded-[28px] w-full max-w-md p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-neutral-800">
                {editingId ? 'Edit Tamu' : 'Tambah Tamu'}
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
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Nama</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Jumlah Pax</label>
                  <input
                    type="number"
                    value={form.pax}
                    onChange={(e) => setForm({ ...form, pax: e.target.value })}
                    required
                    min="1"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
                  />
                </div>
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
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Keluarga, Teman, dll"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Circle</label>
                  <input
                    type="text"
                    value={form.circle}
                    onChange={(e) => setForm({ ...form, circle: e.target.value })}
                    placeholder="SD, Kantor, dll"
                    className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm placeholder-ink-subtle"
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

      {/* Guest Directory */}
      <div className="liquid-glass rounded-[28px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-300/60 bg-white/45">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Nama Tamu</th>
                <th className="text-center px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Pax</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Status</th>
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.1em]">Kategori &amp; Circle</th>
                <th className="px-5 py-3.5 w-24"></th>
              </tr>
            </thead>
            <tbody className={fetching ? 'opacity-60 transition-opacity' : ''}>
              {guests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-ink-subtle">Belum ada tamu.</td>
                </tr>
              ) : (
                guests.map((guest) => (
                  <tr key={guest.id} className="border-b border-neutral-300/45 last:border-b-0 hover:bg-white/55 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="text-neutral-800 font-medium">{guest.name}</div>
                      <AuditBadge
                        updatedBy={guest.updated_by}
                        updatedAt={guest.updated_at}
                        createdAt={guest.created_at}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-full text-xs font-semibold bg-white/75 border border-neutral-300/70 text-neutral-800 tabular-nums">
                        {guest.pax}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">{getStatusBadge(guest.status)}</td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {guest.category ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/75 border border-neutral-300/70 text-ink-muted">
                            {guest.category}
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                        {guest.circle && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs bg-secondary-tint text-secondary">
                            {guest.circle}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button
                          onClick={() => handleEdit(guest)}
                          aria-label={`Edit ${guest.name}`}
                          className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-white/90 text-ink-subtle hover:text-neutral-800 transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(guest.id)}
                          aria-label={`Hapus ${guest.name}`}
                          className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-danger-tint text-ink-subtle hover:text-danger-ink transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalCount > 0 && (
          <div className="border-t border-neutral-300/60 bg-white/35 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted tabular-nums">
              Menampilkan {startItem}–{endItem} dari {totalCount} tamu
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || fetching}
                className="liquid-btn-glass inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium disabled:opacity-45 disabled:pointer-events-none"
              >
                <ChevronLeft size={14} />
                Sebelumnya
              </button>
              <span className="text-xs font-medium text-neutral-700 px-2 tabular-nums">
                Hal {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || fetching}
                className="liquid-btn-glass inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium disabled:opacity-45 disabled:pointer-events-none"
              >
                Berikutnya
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
