import { useEffect, useState, useRef, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import ComparisonAnalysis from '../components/ComparisonAnalysis';
import JsonTransferButton from '../components/JsonTransferButton';
import { getCurrentUsername } from '../helpers/userUtils';
import { validatePhotoFile, uploadVendorPhoto, deleteVendorPhoto } from '../helpers/vendorPhotos';
import { Vendor } from '../types/vendor';
import {
  Plus, Pencil, Trash2, X, ChevronLeft, ChevronRight,
  Phone, Mail, MapPin, Calendar,
  Building2, Eye, CheckSquare, Square, ListChecks,
  Image as ImageIcon, TrendingUp, Store
} from 'lucide-react';

const VENDOR_CATEGORIES = ['WO', 'Katering', 'Venue', 'MUA', 'Fotografi', 'Dekorasi', 'Entertainment', 'Busana', 'MC', 'Undangan & Souvenir', 'Lainnya'];
const CONTRACT_STATUSES = ['Belum Kontrak', 'Sudah DP', 'Lunas'] as const;

// Checklist templates per kategori
const CHECKLIST_TEMPLATES: Record<string, Array<{ id: string; question: string; description?: string }>> = {
  'Katering': [
    { id: 'menu_prasmanan', question: 'Menu prasmanan', description: 'Jumlah variasi menu' },
    { id: 'menu_buffet', question: 'Menu buffet' },
    { id: 'free_flow', question: 'Free flow minuman' },
    { id: 'dessert', question: 'Dessert table' },
    { id: 'gubukan', question: 'Gubukan/snack' },
    { id: 'air_mineral', question: 'Air mineral' },
  ],
  'Venue': [
    { id: 'gedung', question: 'Gedung/ruangan' },
    { id: 'parkir', question: 'Area parkir' },
    { id: 'ac', question: 'AC/pendingin' },
    { id: 'sound', question: 'Sound system' },
    { id: 'lighting', question: 'Lighting' },
    { id: 'stage', question: 'Stage/panggung' },
  ],
  'WO': [
    { id: 'koordinator', question: 'Koordinator acara' },
    { id: 'team', question: 'Team WO' },
    { id: 'rundown', question: 'Rundown acara' },
    { id: 'vendor_coord', question: 'Koordinasi vendor' },
    { id: 'rehearsal', question: 'Gladi resik' },
  ],
  'MUA': [
    { id: 'makeup_bride', question: 'Makeup pengantin' },
    { id: 'makeup_family', question: 'Makeup keluarga' },
    { id: 'hairdo', question: 'Hairdo' },
    { id: 'touchup', question: 'Touch up' },
    { id: 'trial', question: 'Trial makeup' },
  ],
  'Fotografi': [
    { id: 'foto_prewed', question: 'Foto prewedding' },
    { id: 'foto_akad', question: 'Foto akad/resepsi' },
    { id: 'video', question: 'Video' },
    { id: 'album', question: 'Album foto' },
    { id: 'canvas', question: 'Canvas/frame' },
  ],
  'Dekorasi': [
    { id: 'pelaminan', question: 'Pelaminan' },
    { id: 'bunga', question: 'Bunga segar' },
    { id: 'gate', question: 'Gate/gerbang' },
    { id: 'meja_tamu', question: 'Dekor meja tamu' },
    { id: 'lighting_dekor', question: 'Lighting dekoratif' },
  ],
};

export default function Vendors() {
  const { user } = useAuth();
  const username = getCurrentUsername(user?.email);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'Semua' | 'All-in' | 'Satuan'>('Semua');
  const [carouselIndex, setCarouselIndex] = useState<Record<string, number>>({});
  const [detailVendorId, setDetailVendorId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: '',
    type: 'Satuan' as 'All-in' | 'Satuan',
    category: 'Katering',
    contact_wa: '',
    email: '',
    address: '',
    deal_price: '',
    dp_amount: '',
    due_date_dp: '',
    due_date_final: '',
    contract_status: 'Belum Kontrak' as typeof CONTRACT_STATUSES[number],
    notes: '',
    rating: '',
    review: '',
    photos: [] as string[],
    group_label: '',
  });
  const [checklist, setChecklist] = useState<Record<string, { checked: boolean; notes?: string }>>({});
  const [customChecklist, setCustomChecklist] = useState<Array<{ id: string; question: string; description?: string }>>([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customQuestion, setCustomQuestion] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('vendors')
      .select('*')
      .order('updated_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading vendors:', error);
    }
    if (data) {
      const parsed = data.map(v => ({
        ...v,
        checklist: v.checklist || {},
        custom_checklist: v.custom_checklist || [],
        photos: v.photos || [],
      }));
      setVendors(parsed);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setForm({
      name: '', type: 'Satuan', category: 'Katering',
      contact_wa: '', email: '', address: '',
      deal_price: '', dp_amount: '',
      due_date_dp: '', due_date_final: '',
      contract_status: 'Belum Kontrak',
      notes: '', rating: '', review: '',
      photos: [], group_label: '',
    });
    setChecklist({});
    setCustomChecklist([]);
    setShowCustomForm(false);
    setCustomQuestion('');
    setCustomDescription('');
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const payload = {
      name: form.name,
      type: form.type,
      category: form.type === 'All-in' ? 'WO' : form.category,
      contact_wa: form.contact_wa || null,
      contact: form.contact_wa || null,
      email: form.email || null,
      address: form.address || null,
      deal_price: Number(form.deal_price) || 0,
      dp_amount: Number(form.dp_amount) || 0,
      due_date_dp: form.due_date_dp || null,
      due_date_final: form.due_date_final || null,
      contract_status: form.contract_status,
      notes: form.notes || null,
      rating: form.rating ? Number(form.rating) : null,
      review: form.review || null,
      checklist,
      custom_checklist: customChecklist,
      photos: form.photos,
      group_label: form.group_label || null,
      updated_by: username,
    };

    if (editingId) {
      await supabase.from('vendors').update(payload).eq('id', editingId);
    } else {
      await supabase.from('vendors').insert({ ...payload, created_by: username });
    }

    resetForm();
    window.location.reload();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 5 - form.photos.length;
    if (remainingSlots <= 0) {
      alert('Maksimal 5 foto per vendor');
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    setIsUploading(true);

    const uploadedUrls: string[] = [];
    for (const file of filesToUpload) {
      const error = validatePhotoFile(file);
      if (error) {
        alert(`${file.name}: ${error}`);
        continue;
      }

      try {
        const vendorId = editingId || `temp_${Date.now()}`;
        const url = await uploadVendorPhoto(file, vendorId);
        uploadedUrls.push(url);
      } catch (err) {
        console.error('Upload error:', err);
        alert(`Gagal upload ${file.name}`);
      }
    }

    if (uploadedUrls.length > 0) {
      setForm({ ...form, photos: [...form.photos, ...uploadedUrls] });
    }

    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async (index: number) => {
    const photoUrl = form.photos[index];
    if (photoUrl && photoUrl.includes('storage/v1/object/public/')) {
      await deleteVendorPhoto(photoUrl);
    }
    setForm({ ...form, photos: form.photos.filter((_, i) => i !== index) });
  };

  const handleEdit = (vendor: Vendor) => {
    setForm({
      name: vendor.name,
      type: vendor.type || 'Satuan',
      category: vendor.category || 'Katering',
      contact_wa: vendor.contact_wa || vendor.contact || '',
      email: vendor.email || '',
      address: vendor.address || '',
      deal_price: vendor.deal_price ? String(vendor.deal_price) : '',
      dp_amount: vendor.dp_amount ? String(vendor.dp_amount) : '',
      due_date_dp: vendor.due_date_dp || '',
      due_date_final: vendor.due_date_final || '',
      contract_status: vendor.contract_status || 'Belum Kontrak',
      notes: vendor.notes || '',
      rating: vendor.rating ? String(vendor.rating) : '',
      review: vendor.review || '',
      photos: vendor.photos || [],
      group_label: vendor.group_label || '',
    });
    setChecklist(vendor.checklist || {});
    setCustomChecklist(vendor.custom_checklist || []);
    setEditingId(vendor.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus vendor "${name}"?`)) return;
    await supabase.from('vendor_photos').delete().eq('vendor_id', id);
    await supabase.from('vendors').delete().eq('id', id);
    if (detailVendorId === id) setDetailVendorId(null);
    window.location.reload();
  };

  const handleCategoryChange = (newCategory: string) => {
    setForm({ ...form, category: newCategory });
    const template = CHECKLIST_TEMPLATES[newCategory] || [];
    const newChecklist: Record<string, { checked: boolean; notes?: string }> = {};
    template.forEach(item => {
      newChecklist[item.id] = checklist[item.id] || { checked: false };
    });
    setChecklist(newChecklist);
  };

  const handleToggleChecklist = (itemId: string) => {
    setChecklist(prev => ({
      ...prev,
      [itemId]: {
        checked: !prev[itemId]?.checked,
        notes: prev[itemId]?.notes || '',
      },
    }));
  };

  const handleChangeChecklistNote = (itemId: string, notes: string) => {
    setChecklist(prev => ({
      ...prev,
      [itemId]: {
        checked: prev[itemId]?.checked || false,
        notes: notes || undefined,
      },
    }));
  };

  const handleAddCustomChecklist = () => {
    if (!customQuestion.trim()) return;
    const newItem = {
      id: `custom_${Date.now()}`,
      question: customQuestion.trim(),
      description: customDescription.trim() || undefined,
    };
    setCustomChecklist([...customChecklist, newItem]);
    setCustomQuestion('');
    setCustomDescription('');
    setShowCustomForm(false);
  };

  const handleRemoveCustomChecklist = (itemId: string) => {
    setCustomChecklist(customChecklist.filter(item => item.id !== itemId));
    setChecklist(prev => {
      const newChecklist = { ...prev };
      delete newChecklist[itemId];
      return newChecklist;
    });
  };

  const nextPhoto = (vendorId: string, total: number) => {
    setCarouselIndex(prev => ({ ...prev, [vendorId]: ((prev[vendorId] || 0) + 1) % total }));
  };

  const prevPhoto = (vendorId: string, total: number) => {
    setCarouselIndex(prev => ({ ...prev, [vendorId]: ((prev[vendorId] || 0) - 1 + total) % total }));
  };

  const filteredVendors = filterType === 'Semua'
    ? vendors
    : vendors.filter(v => v.type === filterType);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const statusBadge = (status: string) => {
    switch (status) {
      case 'Lunas': return 'bg-success-tint text-success-ink border-success/40';
      case 'Sudah DP': return 'bg-warning-tint text-warning-ink border-warning/50';
      default: return 'bg-danger-tint text-danger-ink border-danger/40';
    }
  };

  const typeBadge = (type: string) => {
    return type === 'All-in'
      ? 'bg-accent-tint text-accent-ink border-accent-border'
      : 'bg-secondary-tint text-secondary border-secondary-border';
  };

  const countCheckedItems = (checklist: Record<string, { checked: boolean }>) => {
    return Object.values(checklist).filter(item => item.checked).length;
  };

  const detailVendor = vendors.find(v => v.id === detailVendorId) || null;
  const totalAllIn = vendors.filter(v => v.type === 'All-in').reduce((sum, v) => sum + Number(v.deal_price), 0);
  const totalSatuan = vendors.filter(v => v.type === 'Satuan').reduce((sum, v) => sum + Number(v.deal_price), 0);
  const totalDealAll = totalAllIn + totalSatuan;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto space-y-5 animate-pulse">
        <div className="h-40 rounded-[30px] liquid-glass" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => <div key={n} className="h-72 rounded-[28px] liquid-glass" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
            Partner &amp; Kontrak
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-neutral-800 mt-1">
            Kurasi <span className="font-serif-accent italic font-normal text-primary">Vendor</span>
          </h1>
          <p className="text-sm text-ink-muted mt-1">Kelola paket, galeri portofolio, dan status pembayaran vendor</p>
        </div>
        {!showForm && (
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-start sm:justify-end">
            {vendors.length > 1 && (
              <button
                onClick={() => setShowComparison(true)}
                className="liquid-btn-glass inline-flex shrink-0 items-center whitespace-nowrap gap-2 px-4 py-2.5 rounded-full text-sm font-medium"
              >
                <TrendingUp size={15} className="text-secondary shrink-0" />
                Analisis
              </button>
            )}
            <JsonTransferButton collections={['vendors']} label="Export/Import" onImported={loadVendors} />
            <button
              onClick={() => { resetForm(); setShowForm(true); }}
              className="liquid-btn-primary inline-flex shrink-0 items-center whitespace-nowrap gap-2 px-5 py-2.5 rounded-full text-sm font-semibold"
            >
              <Plus size={16} className="shrink-0" />
              Tambah Vendor
            </button>
          </div>
        )}
      </div>

      {/* Unified Vendor Portfolio Plaque */}
      <section className="liquid-glass-primary rounded-[30px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5 flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="h-12 w-12 rounded-full bg-white/85 border border-primary-border flex items-center justify-center text-primary shrink-0">
            <Store size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Total Nilai Kontrak ({vendors.length} Vendor)
            </p>
            <p className="font-editorial text-xl sm:text-2xl lg:text-3xl font-semibold text-neutral-800 tabular-nums mt-0.5 break-words">
              {formatCurrency(totalDealAll)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="liquid-subglass rounded-2xl p-4 flex items-center justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-ink">Paket All-in</p>
              <p className="text-sm sm:text-base font-semibold text-neutral-800 tabular-nums mt-0.5 break-words">{formatCurrency(totalAllIn)}</p>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-accent-tint text-accent-ink tabular-nums">
              {vendors.filter(v => v.type === 'All-in').length}
            </span>
          </div>
          <div className="liquid-subglass rounded-2xl p-4 flex items-center justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">Vendor Satuan</p>
              <p className="text-sm sm:text-base font-semibold text-neutral-800 tabular-nums mt-0.5 break-words">{formatCurrency(totalSatuan)}</p>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary-tint text-secondary tabular-nums">
              {vendors.filter(v => v.type === 'Satuan').length}
            </span>
          </div>
        </div>
      </section>

      {/* Segmented Filter */}
      <div className="liquid-segment-track">
        {(['Semua', 'All-in', 'Satuan'] as const).map((t) => {
          const active = filterType === t;
          return (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`relative px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                active ? 'text-primary-dark font-semibold' : 'text-ink-muted hover:text-neutral-800'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="vendor-filter-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full liquid-segment-active"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">
                {t}
                {t !== 'Semua' && (
                  <span className="ml-1.5 opacity-75">
                    ({vendors.filter(v => v.type === t).length})
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="liquid-glass rounded-[30px] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-neutral-800">
              {editingId ? 'Edit Vendor' : 'Tambah Vendor Baru'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted"
            >
              <X size={16} />
            </button>
          </div>

          {/* Nama */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              Nama Vendor <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
            />
          </div>

          {/* Tipe */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Tipe Vendor</label>
            <div className="flex gap-2.5">
              {(['All-in', 'Satuan'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, type: t });
                    if (t === 'All-in') setForm(prev => ({ ...prev, category: 'WO' }));
                  }}
                  className={`flex-1 px-4 py-2.5 rounded-2xl text-sm font-medium border transition-colors ${
                    form.type === t
                      ? typeBadge(t) + ' border-current'
                      : 'liquid-btn-glass text-ink-muted'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Kategori */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Kategori</label>
            <select
              value={form.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              disabled={form.type === 'All-in'}
              className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {VENDOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Checklist Detail Paket */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                <ListChecks size={15} className="inline mr-1.5 text-primary" />
                Checklist Detail Paket
              </label>
              <span className="text-xs text-ink-muted font-medium">
                {countCheckedItems(checklist)} item tercentang
              </span>
            </div>
            <div className="liquid-subglass rounded-2xl p-4 space-y-2 max-h-80 overflow-y-auto">
              {(CHECKLIST_TEMPLATES[form.category] || []).map((item) => {
                const isChecked = checklist[item.id]?.checked || false;
                const notes = checklist[item.id]?.notes || '';
                return (
                  <div key={item.id} className="p-2.5 hover:bg-white/75 rounded-xl transition-colors">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(item.id)}
                        className="flex-shrink-0 mt-0.5"
                      >
                        {isChecked ? (
                          <CheckSquare size={20} className="text-primary" />
                        ) : (
                          <Square size={20} className="text-ink-subtle" />
                        )}
                      </button>
                      <div className="flex-1">
                        <p className={`text-sm ${isChecked ? 'text-neutral-800 font-medium' : 'text-ink-muted'}`}>
                          {item.question}
                        </p>
                        {item.description && (
                          <p className="text-xs text-ink-subtle mt-0.5">{item.description}</p>
                        )}
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => handleChangeChecklistNote(item.id, e.target.value)}
                          placeholder="Catatan (opsional)..."
                          className="liquid-input w-full mt-2 text-xs px-3 py-1.5 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom Checklist */}
            {customChecklist.length > 0 && (
              <div className="mt-4">
                <div className="liquid-glass-accent rounded-2xl p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-ink mb-2">Checklist Custom</p>
                  {customChecklist.map((item) => {
                    const isChecked = checklist[item.id]?.checked || false;
                    const notes = checklist[item.id]?.notes || '';
                    return (
                      <div key={item.id} className="p-2.5 hover:bg-white/70 rounded-xl transition-colors">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleChecklist(item.id)}
                            className="flex-shrink-0 mt-0.5"
                          >
                            {isChecked ? (
                              <CheckSquare size={20} className="text-accent-ink" />
                            ) : (
                              <Square size={20} className="text-ink-subtle" />
                            )}
                          </button>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className={`text-sm ${isChecked ? 'text-neutral-800 font-medium' : 'text-ink-muted'}`}>
                                  {item.question}
                                </p>
                                {item.description && (
                                  <p className="text-xs text-ink-subtle mt-0.5">{item.description}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomChecklist(item.id)}
                                className="p-1 hover:bg-danger-tint rounded-full"
                              >
                                <Trash2 size={14} className="text-danger-ink" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={notes}
                              onChange={(e) => handleChangeChecklistNote(item.id, e.target.value)}
                              placeholder="Catatan (opsional)..."
                              className="liquid-input w-full mt-2 text-xs px-3 py-1.5 rounded-xl"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add Custom Checklist */}
            <div className="mt-4">
              {!showCustomForm ? (
                <button
                  type="button"
                  onClick={() => setShowCustomForm(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-neutral-300 text-ink-muted rounded-2xl hover:bg-white/60 hover:border-primary/40 hover:text-neutral-800 transition-colors text-sm font-medium"
                >
                  <Plus size={16} />
                  Tambah Checklist Custom
                </button>
              ) : (
                <div className="liquid-subglass rounded-2xl p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Pertanyaan</label>
                    <input
                      type="text"
                      value={customQuestion}
                      onChange={(e) => setCustomQuestion(e.target.value)}
                      placeholder="Contoh: Apakah termasuk biaya transportasi?"
                      className="liquid-input w-full px-3.5 py-2 rounded-2xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Deskripsi (opsional)</label>
                    <input
                      type="text"
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder="Penjelasan detail..."
                      className="liquid-input w-full px-3.5 py-2 rounded-2xl text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowCustomForm(false); setCustomQuestion(''); setCustomDescription(''); }}
                      className="liquid-btn-glass flex-1 px-4 py-2 rounded-full text-sm font-medium"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomChecklist}
                      className="liquid-btn-primary flex-1 px-4 py-2 rounded-full text-sm font-medium"
                    >
                      Tambah
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Kontak */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">WhatsApp</label>
              <input
                type="tel"
                value={form.contact_wa}
                onChange={(e) => setForm({ ...form, contact_wa: e.target.value })}
                placeholder="08xxxxxxxxxx"
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@vendor.com"
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          {/* Alamat */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Alamat</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Alamat vendor..."
              rows={2}
              className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm resize-none"
            />
          </div>

          {/* Harga */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Harga Deal</label>
              <input
                type="number"
                value={form.deal_price}
                onChange={(e) => setForm({ ...form, deal_price: e.target.value })}
                placeholder="0"
                min="0"
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">DP</label>
              <input
                type="number"
                value={form.dp_amount}
                onChange={(e) => setForm({ ...form, dp_amount: e.target.value })}
                placeholder="0"
                min="0"
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          {/* Jatuh Tempo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Jatuh Tempo DP</label>
              <input
                type="date"
                value={form.due_date_dp}
                onChange={(e) => setForm({ ...form, due_date_dp: e.target.value })}
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Jatuh Tempo Pelunasan</label>
              <input
                type="date"
                value={form.due_date_final}
                onChange={(e) => setForm({ ...form, due_date_final: e.target.value })}
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          {/* Status Kontrak */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Status Kontrak</label>
            <div className="flex gap-2 flex-wrap">
              {CONTRACT_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setForm({ ...form, contract_status: status })}
                  className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                    form.contract_status === status
                      ? statusBadge(status) + ' border-current font-semibold'
                      : 'liquid-btn-glass text-ink-muted'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Rating & Review */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Rating (1-5)</label>
              <input
                type="number"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                placeholder="1-5"
                min="1"
                max="5"
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Review</label>
              <input
                type="text"
                value={form.review}
                onChange={(e) => setForm({ ...form, review: e.target.value })}
                placeholder="Review singkat..."
                className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          {/* Catatan */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">Catatan</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Catatan tambahan..."
              rows={2}
              className="liquid-input w-full px-3.5 py-2.5 rounded-2xl text-sm resize-none"
            />
          </div>

          {/* Foto */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
              <ImageIcon size={15} className="inline mr-1.5 text-primary" />
              Foto Vendor ({form.photos.length}/5)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 mb-3">
              {form.photos.map((url, i) => (
                <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border border-white shadow-xs group">
                  <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(i)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-full bg-neutral-800/75 text-white opacity-0 group-hover:opacity-100 hover:bg-danger transition-all"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              {form.photos.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="aspect-square rounded-2xl border-2 border-dashed border-neutral-300 flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-white/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs text-ink-muted">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={20} className="text-ink-subtle" />
                      <span className="text-xs text-ink-muted">Upload Foto</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            <p className="text-xs text-ink-muted">
              Upload foto contoh hasil kerja vendor (makanan, dekorasi, venue, dll). Format: JPG, JPEG, PNG. Maksimal 2MB per foto. Maksimal 5 foto.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-neutral-300/60">
            <button
              type="button"
              onClick={resetForm}
              className="liquid-btn-glass flex-1 px-5 py-2.5 rounded-full text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              className="liquid-btn-primary flex-1 px-5 py-2.5 rounded-full text-sm font-semibold"
            >
              {editingId ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      {/* Vendor Dossier Cards */}
      {filteredVendors.length === 0 ? (
        <div className="liquid-glass rounded-[30px] p-12 text-center">
          <Building2 size={44} className="text-neutral-300 mx-auto mb-3" />
          <p className="font-editorial text-xl text-neutral-800 font-semibold">Belum ada vendor</p>
          <p className="text-sm text-ink-muted mt-1">Mulai tambahkan vendor untuk pernikahan Anda</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVendors.map((vendor) => {
            const progress = vendor.deal_price > 0 ? (vendor.dp_amount / vendor.deal_price) * 100 : 0;
            const currentIdx = carouselIndex[vendor.id] || 0;
            const vendorPhotos = vendor.photos || [];

            return (
              <div key={vendor.id} className="liquid-glass liquid-glass-interactive rounded-[28px] overflow-hidden flex flex-col justify-between">
                <div>
                  {/* Photo Carousel */}
                  {vendorPhotos.length > 0 && (
                    <div className="relative aspect-video bg-neutral-200 overflow-hidden">
                      <img
                        src={vendorPhotos[currentIdx]}
                        alt={`${vendor.name} photo`}
                        className="w-full h-full object-cover"
                      />
                      {vendorPhotos.length > 1 && (
                        <>
                          <button
                            onClick={() => prevPhoto(vendor.id, vendorPhotos.length)}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full liquid-glass-dock flex items-center justify-center text-neutral-800"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            onClick={() => nextPhoto(vendor.id, vendorPhotos.length)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full liquid-glass-dock flex items-center justify-center text-neutral-800"
                          >
                            <ChevronRight size={16} />
                          </button>
                          <span className="absolute bottom-2.5 right-2.5 text-[11px] font-medium bg-neutral-800/65 backdrop-blur-xs text-white px-2.5 py-0.5 rounded-full">
                            {currentIdx + 1} / {vendorPhotos.length}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <div className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2 mb-3.5">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-editorial text-lg font-semibold text-neutral-800 truncate">{vendor.name}</h3>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className={`whitespace-nowrap text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${typeBadge(vendor.type)}`}>
                            {vendor.type}
                          </span>
                          <span className="max-w-full truncate text-[11px] px-2.5 py-0.5 rounded-full bg-white/75 text-ink-muted border border-neutral-300/70">
                            {vendor.category}
                          </span>
                        </div>
                      </div>
                      <span className={`whitespace-nowrap text-[11px] px-2.5 py-0.5 rounded-full font-semibold border shrink-0 ${statusBadge(vendor.contract_status)}`}>
                        {vendor.contract_status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-ink-muted mb-1.5">
                        <span>Progres Pembayaran</span>
                        <span className="tabular-nums font-semibold text-neutral-800">{progress.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-white/75 border border-white rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${Math.min(100, progress)}%` }}
                        />
                      </div>
                    </div>

                    {/* Info */}
                    <div className="liquid-subglass rounded-2xl p-3.5 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-ink-muted">Harga Deal</span>
                        <span className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(Number(vendor.deal_price))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">DP Terbayar</span>
                        <span className="font-medium text-neutral-800 tabular-nums">{formatCurrency(Number(vendor.dp_amount))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">Sisa Pelunasan</span>
                        <span className="font-semibold text-danger-ink tabular-nums">{formatCurrency(Number(vendor.deal_price) - Number(vendor.dp_amount))}</span>
                      </div>
                    </div>

                    {vendor.due_date_final && (
                      <div className="flex items-center gap-1.5 text-xs text-ink-muted mt-3">
                        <Calendar size={12} className="text-accent-ink" />
                        <span>Jatuh tempo: {new Date(vendor.due_date_final).toLocaleDateString('id-ID')}</span>
                      </div>
                    )}

                    {/* Checklist Summary */}
                    {vendor.checklist && countCheckedItems(vendor.checklist) > 0 && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
                        <ListChecks size={14} className="text-primary" />
                        <span className="font-medium">
                          {countCheckedItems(vendor.checklist)} item termasuk
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-3">
                  {/* Audit Info */}
                  <div className="pt-3 border-t border-neutral-300/50">
                    <AuditBadge
                      updatedBy={vendor.updated_by}
                      updatedAt={vendor.updated_at}
                      createdAt={vendor.created_at}
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDetailVendorId(vendor.id)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-primary-tint text-primary-dark rounded-full hover:bg-primary-border/60 transition-colors font-semibold"
                    >
                      <Eye size={12} />
                      Detail
                    </button>
                    <button
                      onClick={() => handleEdit(vendor)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-secondary-tint text-secondary rounded-full hover:bg-secondary-border/60 transition-colors font-semibold"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(vendor.id, vendor.name)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-danger-tint text-danger-ink rounded-full hover:bg-danger/20 transition-colors font-semibold"
                    >
                      <Trash2 size={12} />
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {detailVendor && createPortal(
        <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="liquid-glass-sheet rounded-[26px] sm:rounded-[30px] w-full max-w-2xl max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-neutral-300/60 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 z-10">
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-neutral-800">{detailVendor.name}</h2>
              <button
                onClick={() => setDetailVendorId(null)}
                className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted flex-shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              {/* Photos */}
              {detailVendor.photos && detailVendor.photos.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {detailVendor.photos.map((url, i) => (
                    <img key={i} src={url} alt={`Foto ${i + 1}`} className="w-full aspect-square object-cover rounded-2xl border border-white" />
                  ))}
                </div>
              )}

              {/* Info */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="liquid-subglass rounded-2xl p-3.5">
                  <p className="text-xs text-ink-muted">Tipe</p>
                  <p className="font-semibold text-neutral-800 mt-0.5">{detailVendor.type}</p>
                </div>
                <div className="liquid-subglass rounded-2xl p-3.5">
                  <p className="text-xs text-ink-muted">Kategori</p>
                  <p className="font-semibold text-neutral-800 mt-0.5">{detailVendor.category}</p>
                </div>
                <div className="liquid-subglass rounded-2xl p-3.5">
                  <p className="text-xs text-ink-muted">Status</p>
                  <p className="font-semibold text-neutral-800 mt-0.5">{detailVendor.contract_status}</p>
                </div>
                <div className="liquid-subglass rounded-2xl p-3.5">
                  <p className="text-xs text-ink-muted">Rating</p>
                  <p className="font-semibold text-neutral-800 mt-0.5">{detailVendor.rating ? `${detailVendor.rating}/5` : '-'}</p>
                </div>
              </div>

              {/* Contact */}
              {(detailVendor.contact_wa || detailVendor.email || detailVendor.address) && (
                <div className="liquid-subglass rounded-2xl p-4 space-y-2 text-sm">
                  <h3 className="font-semibold text-neutral-800">Kontak</h3>
                  {detailVendor.contact_wa && (
                    <div className="flex items-center gap-2 text-neutral-800">
                      <Phone size={14} className="text-ink-subtle" />
                      <span>{detailVendor.contact_wa}</span>
                    </div>
                  )}
                  {detailVendor.email && (
                    <div className="flex items-center gap-2 text-neutral-800">
                      <Mail size={14} className="text-ink-subtle" />
                      <span>{detailVendor.email}</span>
                    </div>
                  )}
                  {detailVendor.address && (
                    <div className="flex items-start gap-2 text-neutral-800">
                      <MapPin size={14} className="text-ink-subtle mt-0.5" />
                      <span>{detailVendor.address}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Pricing */}
              <div className="liquid-subglass rounded-2xl p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-neutral-800">Pembayaran</h3>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Harga Deal</span>
                  <span className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(Number(detailVendor.deal_price))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">DP</span>
                  <span className="text-neutral-800 tabular-nums">{formatCurrency(Number(detailVendor.dp_amount))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Sisa</span>
                  <span className="font-medium text-danger-ink tabular-nums">{formatCurrency(Number(detailVendor.deal_price) - Number(detailVendor.dp_amount))}</span>
                </div>
                {detailVendor.due_date_dp && (
                  <div className="flex justify-between text-xs text-ink-muted">
                    <span>Jatuh Tempo DP</span>
                    <span>{new Date(detailVendor.due_date_dp).toLocaleDateString('id-ID')}</span>
                  </div>
                )}
                {detailVendor.due_date_final && (
                  <div className="flex justify-between text-xs text-ink-muted">
                    <span>Jatuh Tempo Pelunasan</span>
                    <span>{new Date(detailVendor.due_date_final).toLocaleDateString('id-ID')}</span>
                  </div>
                )}
              </div>

              {/* Checklist */}
              {detailVendor.checklist && countCheckedItems(detailVendor.checklist) > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-neutral-800 text-sm">Checklist Paket</h3>
                  <div className="space-y-1.5">
                    {Object.entries(detailVendor.checklist)
                      .filter(([_, item]) => item.checked)
                      .map(([id, item]) => {
                        const custom = detailVendor.custom_checklist?.find(c => c.id === id);
                        const label = custom?.question || id.replace(/_/g, ' ');
                        return (
                          <div key={id} className="flex items-start gap-2 text-sm">
                            <CheckSquare size={16} className="text-primary mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-neutral-800">{label}</p>
                              {item.notes && <p className="text-xs text-ink-muted">{item.notes}</p>}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Review */}
              {detailVendor.review && (
                <div className="space-y-1">
                  <h3 className="font-semibold text-neutral-800 text-sm">Review</h3>
                  <p className="text-sm text-ink-muted">{detailVendor.review}</p>
                </div>
              )}

              {/* Notes */}
              {detailVendor.notes && (
                <div className="space-y-1">
                  <h3 className="font-semibold text-neutral-800 text-sm">Catatan</h3>
                  <p className="text-sm text-ink-muted">{detailVendor.notes}</p>
                </div>
              )}

              {/* Audit */}
              <div className="pt-3 border-t border-neutral-300/60">
                <AuditBadge
                  updatedBy={detailVendor.updated_by}
                  updatedAt={detailVendor.updated_at}
                  createdAt={detailVendor.created_at}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={() => { setDetailVendorId(null); handleEdit(detailVendor); }}
                  className="liquid-btn-primary flex-1 px-4 py-2.5 rounded-full text-sm font-semibold"
                >
                  Edit Vendor
                </button>
                <button
                  onClick={() => setDetailVendorId(null)}
                  className="liquid-btn-glass flex-1 px-4 py-2.5 rounded-full text-sm font-medium"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Comparison Analysis Modal */}
      {showComparison && (
        <ComparisonAnalysis
          vendors={vendors}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}
