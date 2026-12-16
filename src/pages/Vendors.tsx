import { useEffect, useState, useRef, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuditBadge from '../components/AuditBadge';
import ComparisonAnalysis from '../components/ComparisonAnalysis';
import { getCurrentUsername } from '../helpers/userUtils';
import { validatePhotoFile, uploadVendorPhoto, deleteVendorPhoto } from '../helpers/vendorPhotos';
import { Vendor } from '../types/vendor';
import { 
  Plus, Pencil, Trash2, X, ChevronLeft, ChevronRight, 
  Phone, Mail, MapPin, Calendar, DollarSign, Star,
  Building2, Eye, CheckSquare, Square, ListChecks,
  Image as ImageIcon, TrendingUp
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

  // Form state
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
      // Parse JSONB fields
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
      contact: form.contact_wa || null, // backward compat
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
    // Reset checklist dengan template kategori baru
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

  if (loading) return <div className="text-ink-muted text-sm">Memuat...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">Manajemen Vendor</h1>
          <p className="text-sm text-ink-muted mt-1">Kelola vendor pernikahan Anda</p>
        </div>
        {!showForm && (
          <div className="flex gap-2">
            {vendors.length > 1 && (
              <button
                onClick={() => setShowComparison(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-neutral-100 text-sm font-medium text-neutral-800 hover:bg-neutral-200 transition-colors"
              >
                <TrendingUp size={16} className="text-secondary" />
                Analisis
              </button>
            )}
            <button
              onClick={() => { resetForm(); setShowForm(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors shadow-xs"
            >
              <Plus size={16} />
              Tambah Vendor
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent-tint border border-accent-border rounded-lg flex items-center justify-center">
              <Building2 size={20} className="text-accent-ink" />
            </div>
            <div>
              <p className="text-xs text-ink-subtle font-medium">Total All-in</p>
              <p className="text-lg font-semibold text-neutral-800 tabular-nums">
                {formatCurrency(vendors.filter(v => v.type === 'All-in').reduce((sum, v) => sum + Number(v.deal_price), 0))}
              </p>
            </div>
          </div>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-secondary-tint border border-secondary-border rounded-lg flex items-center justify-center">
              <Building2 size={20} className="text-secondary" />
            </div>
            <div>
              <p className="text-xs text-ink-subtle font-medium">Total Satuan</p>
              <p className="text-lg font-semibold text-neutral-800 tabular-nums">
                {formatCurrency(vendors.filter(v => v.type === 'Satuan').reduce((sum, v) => sum + Number(v.deal_price), 0))}
              </p>
            </div>
          </div>
        </div>
        <div className="wedding-card rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-tint border border-primary-border rounded-lg flex items-center justify-center">
              <Building2 size={20} className="text-primary" />
            </div>
            <div>
              <p className="text-xs text-ink-subtle font-medium">Total Vendor</p>
              <p className="text-lg font-semibold text-neutral-800 tabular-nums">{vendors.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {(['Semua', 'All-in', 'Satuan'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
              filterType === t
                ? 'border-primary bg-primary text-white'
                : 'border-neutral-300 bg-neutral-100 text-ink-muted hover:bg-neutral-200 hover:text-neutral-800'
            }`}
          >
            {t}
            {t !== 'Semua' && (
              <span className="ml-2 text-xs opacity-75">
                ({vendors.filter(v => v.type === t).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="wedding-card rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-neutral-800">
              {editingId ? 'Edit Vendor' : 'Tambah Vendor Baru'}
            </h3>
            <button type="button" onClick={resetForm} className="p-2 hover:bg-neutral-200 rounded-lg transition-colors">
              <X size={20} className="text-ink-muted" />
            </button>
          </div>

          {/* Nama */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">
              Nama Vendor <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
            />
          </div>

          {/* Tipe */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">Tipe Vendor</label>
            <div className="flex gap-2">
              {(['All-in', 'Satuan'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, type: t });
                    if (t === 'All-in') setForm(prev => ({ ...prev, category: 'WO' }));
                  }}
                  className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
                    form.type === t
                      ? typeBadge(t) + ' border-current'
                      : 'border-neutral-300 bg-neutral-100 text-ink-muted hover:border-primary/40'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Kategori */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">Kategori</label>
            <select
              value={form.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              disabled={form.type === 'All-in'}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:bg-neutral-200 disabled:cursor-not-allowed"
            >
              {VENDOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Checklist Detail Paket */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-neutral-800">
                <ListChecks size={16} className="inline mr-2 text-primary" />
                Checklist Detail Paket
              </label>
              <span className="text-xs text-ink-muted">
                {countCheckedItems(checklist)} item tercentang
              </span>
            </div>
            <div className="bg-neutral-200/70 rounded-xl p-4 border border-neutral-300 space-y-2 max-h-80 overflow-y-auto">
              {(CHECKLIST_TEMPLATES[form.category] || []).map((item) => {
                const isChecked = checklist[item.id]?.checked || false;
                const notes = checklist[item.id]?.notes || '';
                return (
                  <div key={item.id} className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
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
                          className="w-full mt-2 text-xs px-3 py-1.5 border-l-2 rounded-r-lg focus:ring-2 outline-none transition-colors border-neutral-300 bg-neutral-100 text-neutral-800 focus:ring-primary/25 focus:border-primary"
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
                <div className="bg-accent-tint rounded-xl p-4 border border-accent-border space-y-2">
                  <p className="text-sm font-medium text-neutral-800 mb-2">Checklist Custom</p>
                  {customChecklist.map((item) => {
                    const isChecked = checklist[item.id]?.checked || false;
                    const notes = checklist[item.id]?.notes || '';
                    return (
                      <div key={item.id} className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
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
                                className="p-1 hover:bg-danger-tint rounded"
                              >
                                <Trash2 size={14} className="text-danger-ink" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={notes}
                              onChange={(e) => handleChangeChecklistNote(item.id, e.target.value)}
                              placeholder="Catatan (opsional)..."
                              className="w-full mt-2 text-xs px-3 py-1.5 border-l-2 rounded-r-lg focus:ring-2 outline-none border-neutral-300 bg-neutral-100 text-neutral-800 focus:ring-primary/25 focus:border-primary"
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
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-neutral-300 text-ink-muted rounded-xl hover:bg-neutral-200 hover:border-primary/40 hover:text-neutral-800 transition-colors text-sm font-medium"
                >
                  <Plus size={16} />
                  Tambah Checklist Custom
                </button>
              ) : (
                <div className="bg-neutral-200 rounded-xl p-4 border border-neutral-300 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-neutral-800 mb-1.5">Pertanyaan</label>
                    <input
                      type="text"
                      value={customQuestion}
                      onChange={(e) => setCustomQuestion(e.target.value)}
                      placeholder="Contoh: Apakah termasuk biaya transportasi?"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-100 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-800 mb-1.5">Deskripsi (opsional)</label>
                    <input
                      type="text"
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder="Penjelasan detail..."
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-neutral-100 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowCustomForm(false); setCustomQuestion(''); setCustomDescription(''); }}
                      className="flex-1 px-4 py-2 bg-neutral-100 border border-neutral-300 text-neutral-800 rounded-xl hover:bg-neutral-200 text-sm font-medium"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomChecklist}
                      className="flex-1 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark text-sm font-medium"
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
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">WhatsApp</label>
              <input
                type="tel"
                value={form.contact_wa}
                onChange={(e) => setForm({ ...form, contact_wa: e.target.value })}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@vendor.com"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
          </div>

          {/* Alamat */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">Alamat</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Alamat vendor..."
              rows={2}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary resize-none"
            />
          </div>

          {/* Harga */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Harga Deal</label>
              <input
                type="number"
                value={form.deal_price}
                onChange={(e) => setForm({ ...form, deal_price: e.target.value })}
                placeholder="0"
                min="0"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">DP</label>
              <input
                type="number"
                value={form.dp_amount}
                onChange={(e) => setForm({ ...form, dp_amount: e.target.value })}
                placeholder="0"
                min="0"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
          </div>

          {/* Jatuh Tempo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Jatuh Tempo DP</label>
              <input
                type="date"
                value={form.due_date_dp}
                onChange={(e) => setForm({ ...form, due_date_dp: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Jatuh Tempo Pelunasan</label>
              <input
                type="date"
                value={form.due_date_final}
                onChange={(e) => setForm({ ...form, due_date_final: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
          </div>

          {/* Status Kontrak */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">Status Kontrak</label>
            <div className="flex gap-2 flex-wrap">
              {CONTRACT_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setForm({ ...form, contract_status: status })}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border-2 transition-colors ${
                    form.contract_status === status
                      ? statusBadge(status) + ' border-current'
                      : 'border-neutral-300 bg-neutral-100 text-ink-muted hover:border-primary/40'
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
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Rating (1-5)</label>
              <input
                type="number"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                placeholder="1-5"
                min="1"
                max="5"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1.5">Review</label>
              <input
                type="text"
                value={form.review}
                onChange={(e) => setForm({ ...form, review: e.target.value })}
                placeholder="Review singkat..."
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
            </div>
          </div>

          {/* Catatan */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">Catatan</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Catatan tambahan..."
              rows={2}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/40 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary resize-none"
            />
          </div>

          {/* Foto */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-1.5">
              <ImageIcon size={16} className="inline mr-1.5 text-primary" />
              Foto Vendor ({form.photos.length}/5)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
              {form.photos.map((url, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-neutral-300 group">
                  <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(i)}
                    className="absolute top-1 right-1 w-6 h-6 flex items-center justify-center rounded-full bg-neutral-800/70 text-white opacity-0 group-hover:opacity-100 hover:bg-danger transition-all"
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
                  className="aspect-square rounded-lg border-2 border-dashed border-neutral-300 flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-neutral-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
          <div className="flex gap-3 pt-4 border-t border-neutral-300/70">
            <button
              type="button"
              onClick={resetForm}
              className="flex-1 px-5 py-2.5 bg-neutral-200 text-neutral-800 rounded-xl hover:bg-neutral-300/60 text-sm font-medium transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark text-sm font-medium transition-colors"
            >
              {editingId ? 'Update' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      {/* Vendor Cards */}
      {filteredVendors.length === 0 ? (
        <div className="wedding-card rounded-xl p-12 text-center">
          <Building2 size={48} className="text-neutral-300 mx-auto mb-4" />
          <p className="text-neutral-800 font-medium">Belum ada vendor</p>
          <p className="text-sm text-ink-muted mt-1">Mulai tambahkan vendor untuk pernikahan Anda</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVendors.map((vendor) => {
            const progress = vendor.deal_price > 0 ? (vendor.dp_amount / vendor.deal_price) * 100 : 0;
            const currentIdx = carouselIndex[vendor.id] || 0;
            const vendorPhotos = vendor.photos || [];

            return (
              <div key={vendor.id} className="wedding-card wedding-card-interactive rounded-xl overflow-hidden">
                {/* Photo Carousel */}
                {vendorPhotos.length > 0 && (
                  <div className="relative aspect-video bg-neutral-200">
                    <img
                      src={vendorPhotos[currentIdx]}
                      alt={`${vendor.name} photo`}
                      className="w-full h-full object-cover"
                    />
                    {vendorPhotos.length > 1 && (
                      <>
                        <button
                          onClick={() => prevPhoto(vendor.id, vendorPhotos.length)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 hover:bg-white text-neutral-800 shadow-sm"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          onClick={() => nextPhoto(vendor.id, vendorPhotos.length)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 hover:bg-white text-neutral-800 shadow-sm"
                        >
                          <ChevronRight size={16} />
                        </button>
                        <span className="absolute bottom-2 right-2 text-xs bg-neutral-800/65 text-white px-2 py-0.5 rounded-full">
                          {currentIdx + 1} / {vendorPhotos.length}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <div className="p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-neutral-800 truncate">{vendor.name}</h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${typeBadge(vendor.type)}`}>
                          {vendor.type}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-200 text-ink-muted border border-neutral-300">
                          {vendor.category}
                        </span>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ml-2 ${statusBadge(vendor.contract_status)}`}>
                      {vendor.contract_status}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-ink-muted mb-1">
                      <span>Progress Pembayaran</span>
                      <span className="tabular-nums">{progress.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-neutral-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Harga Deal:</span>
                      <span className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(Number(vendor.deal_price))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">DP:</span>
                      <span className="font-medium text-neutral-800 tabular-nums">{formatCurrency(Number(vendor.dp_amount))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Sisa:</span>
                      <span className="font-medium text-danger-ink tabular-nums">{formatCurrency(Number(vendor.deal_price) - Number(vendor.dp_amount))}</span>
                    </div>
                    {vendor.due_date_final && (
                      <div className="flex items-center gap-2 text-xs text-ink-muted pt-2 border-t border-neutral-300/70">
                        <Calendar size={12} />
                        <span>Jatuh tempo: {new Date(vendor.due_date_final).toLocaleDateString('id-ID')}</span>
                      </div>
                    )}
                  </div>

                  {/* Checklist Summary */}
                  {vendor.checklist && countCheckedItems(vendor.checklist) > 0 && (
                    <div className="mt-3 pt-3 border-t border-neutral-300/70">
                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <ListChecks size={14} className="text-primary" />
                        <span className="font-medium">
                          {countCheckedItems(vendor.checklist)} item termasuk
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Audit Info */}
                  <div className="mt-3 pt-3 border-t border-neutral-300/70">
                    <AuditBadge 
                      updatedBy={vendor.updated_by} 
                      updatedAt={vendor.updated_at}
                      createdAt={vendor.created_at}
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mt-4 pt-4 border-t border-neutral-300/70">
                    <button
                      onClick={() => setDetailVendorId(vendor.id)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-primary-tint text-primary-dark rounded-lg hover:bg-primary-border/60 transition-colors font-medium"
                    >
                      <Eye size={12} />
                      Detail
                    </button>
                    <button
                      onClick={() => handleEdit(vendor)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-secondary-tint text-secondary rounded-lg hover:bg-secondary-border/60 transition-colors font-medium"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(vendor.id, vendor.name)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-xs bg-danger-tint text-danger-ink rounded-lg hover:bg-danger/20 transition-colors font-medium"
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
      {detailVendor && (
        <div className="fixed inset-0 bg-neutral-800/45 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-neutral-100 rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-neutral-100 border-b border-neutral-300 p-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-800">{detailVendor.name}</h2>
              <button onClick={() => setDetailVendorId(null)} className="p-2 hover:bg-neutral-200 rounded-lg transition-colors">
                <X size={20} className="text-ink-muted" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Photos */}
              {detailVendor.photos && detailVendor.photos.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {detailVendor.photos.map((url, i) => (
                    <img key={i} src={url} alt={`Foto ${i + 1}`} className="w-full aspect-square object-cover rounded-lg" />
                  ))}
                </div>
              )}

              {/* Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-ink-muted">Tipe</p>
                  <p className="font-medium text-neutral-800">{detailVendor.type}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Kategori</p>
                  <p className="font-medium text-neutral-800">{detailVendor.category}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Status</p>
                  <p className="font-medium text-neutral-800">{detailVendor.contract_status}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Rating</p>
                  <p className="font-medium text-neutral-800">{detailVendor.rating ? `${detailVendor.rating}/5` : '-'}</p>
                </div>
              </div>

              {/* Contact */}
              {(detailVendor.contact_wa || detailVendor.email || detailVendor.address) && (
                <div className="space-y-2 text-sm">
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
              <div className="space-y-2 text-sm">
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
                  <h3 className="font-semibold text-neutral-800">Checklist Paket</h3>
                  <div className="space-y-1">
                    {Object.entries(detailVendor.checklist)
                      .filter(([_, item]) => item.checked)
                      .map(([id, item]) => (
                        <div key={id} className="flex items-start gap-2 text-sm">
                          <CheckSquare size={16} className="text-primary mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-neutral-800">{id.replace(/_/g, ' ')}</p>
                            {item.notes && <p className="text-xs text-ink-muted">{item.notes}</p>}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Review */}
              {detailVendor.review && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-neutral-800">Review</h3>
                  <p className="text-sm text-ink-muted">{detailVendor.review}</p>
                </div>
              )}

              {/* Notes */}
              {detailVendor.notes && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-neutral-800">Catatan</h3>
                  <p className="text-sm text-ink-muted">{detailVendor.notes}</p>
                </div>
              )}

              {/* Audit */}
              <div className="pt-4 border-t border-neutral-300/70">
                <AuditBadge 
                  updatedBy={detailVendor.updated_by} 
                  updatedAt={detailVendor.updated_at}
                  createdAt={detailVendor.created_at}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-4 border-t border-neutral-300/70">
                <button
                  onClick={() => { setDetailVendorId(null); handleEdit(detailVendor); }}
                  className="flex-1 px-4 py-2.5 bg-secondary-tint text-secondary rounded-xl hover:bg-secondary-border/60 text-sm font-medium transition-colors"
                >
                  Edit Vendor
                </button>
                <button
                  onClick={() => setDetailVendorId(null)}
                  className="flex-1 px-4 py-2.5 bg-neutral-200 text-neutral-800 rounded-xl hover:bg-neutral-300/60 text-sm font-medium transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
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
