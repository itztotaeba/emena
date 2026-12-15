import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Pencil, Trash2, X, Image, ChevronLeft, ChevronRight } from 'lucide-react';

interface Vendor {
  id: string;
  name: string;
  category: string | null;
  contact: string | null;
  notes: string | null;
  group_label: string | null;
}

interface VendorPhoto {
  id: string;
  vendor_id: string;
  photo_url: string;
}

export default function Vendors() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPhotoForm, setShowPhotoForm] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', category: '', contact: '', notes: '', group_label: '' });
  const [photoUrl, setPhotoUrl] = useState('');
  const [carouselIndex, setCarouselIndex] = useState<Record<string, number>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const { data: vendorsData, error: vendorsError } = await supabase.from('vendors').select('*').order('created_at', { ascending: false });
    if (vendorsError) {
      console.error('Error loading vendors:', vendorsError);
      alert('Gagal memuat data vendor. Pastikan RLS policy sudah dikonfigurasi dengan benar.');
    }
    if (vendorsData) {
      setVendors(vendorsData);
      // Load photos for all vendors
      const vendorIds = vendorsData.map((v) => v.id);
      if (vendorIds.length > 0) {
        const { data: photosData, error: photosError } = await supabase
          .from('vendor_photos')
          .select('*')
          .in('vendor_id', vendorIds);
        if (photosError) console.error('Error loading vendor photos:', photosError);
        if (photosData) {
          const grouped: Record<string, string[]> = {};
          photosData.forEach((p) => {
            if (!grouped[p.vendor_id]) grouped[p.vendor_id] = [];
            grouped[p.vendor_id].push(p.photo_url);
          });
          setPhotos(grouped);
        }
      }
    }
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', category: '', contact: '', notes: '', group_label: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      category: form.category || null,
      contact: form.contact || null,
      notes: form.notes || null,
      group_label: form.group_label || null,
    };

    if (editingId) {
      await supabase.from('vendors').update(payload).eq('id', editingId);
    } else {
      await supabase.from('vendors').insert(payload);
    }
    resetForm();
    window.location.reload();
  };

  const handleEdit = (vendor: Vendor) => {
    setForm({
      name: vendor.name,
      category: vendor.category || '',
      contact: vendor.contact || '',
      notes: vendor.notes || '',
      group_label: vendor.group_label || '',
    });
    setEditingId(vendor.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus vendor ini beserta semua fotonya?')) return;
    await supabase.from('vendor_photos').delete().eq('vendor_id', id);
    await supabase.from('vendors').delete().eq('id', id);
    window.location.reload();
  };

  const handleAddPhoto = async (vendorId: string) => {
    if (!photoUrl.trim()) return;
    await supabase.from('vendor_photos').insert({ vendor_id: vendorId, photo_url: photoUrl });
    setPhotoUrl('');
    setShowPhotoForm(null);
    window.location.reload();
  };

  const handleDeletePhoto = async (vendorId: string, photoUrlToDelete: string) => {
    await supabase.from('vendor_photos').delete().eq('vendor_id', vendorId).eq('photo_url', photoUrlToDelete);
    window.location.reload();
  };

  const nextPhoto = (vendorId: string) => {
    const vendorPhotos = photos[vendorId] || [];
    setCarouselIndex((prev) => ({ ...prev, [vendorId]: ((prev[vendorId] || 0) + 1) % vendorPhotos.length }));
  };

  const prevPhoto = (vendorId: string) => {
    const vendorPhotos = photos[vendorId] || [];
    setCarouselIndex((prev) => ({ ...prev, [vendorId]: ((prev[vendorId] || 0) - 1 + vendorPhotos.length) % vendorPhotos.length }));
  };

  if (loading) return <div className="text-stone-400 text-sm">Memuat...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-800">Vendor</h1>
          <p className="text-sm text-stone-400 mt-1">Koleksi dan inspirasi vendor pernikahan</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 transition-colors"
        >
          <Plus size={16} />
          Tambah Vendor
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-800">{editingId ? 'Edit Vendor' : 'Tambah Vendor'}</h2>
              <button onClick={resetForm} className="p-1 rounded-md hover:bg-stone-100 text-stone-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Nama Vendor</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="WO, MUA, dll"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Grup Label</label>
                  <input
                    type="text"
                    value={form.group_label}
                    onChange={(e) => setForm({ ...form, group_label: e.target.value })}
                    placeholder="A, B, dll"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Kontak</label>
                <input
                  type="text"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="No. HP / Instagram / Email"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Catatan</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300 resize-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={resetForm} className="flex-1 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50">
                  Batal
                </button>
                <button type="submit" className="flex-1 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700">
                  {editingId ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor cards */}
      {vendors.length === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-stone-400 text-sm">
          Belum ada vendor.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vendors.map((vendor) => {
            const vendorPhotos = photos[vendor.id] || [];
            const currentIdx = carouselIndex[vendor.id] || 0;

            return (
              <div key={vendor.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                {/* Photo carousel */}
                {vendorPhotos.length > 0 && (
                  <div className="relative aspect-video bg-stone-100">
                    <img
                      src={vendorPhotos[currentIdx]}
                      alt={`${vendor.name} photo`}
                      className="w-full h-full object-cover"
                    />
                    {vendorPhotos.length > 1 && (
                      <>
                        <button
                          onClick={() => prevPhoto(vendor.id)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white text-stone-600 shadow-sm"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          onClick={() => nextPhoto(vendor.id)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white text-stone-600 shadow-sm"
                        >
                          <ChevronRight size={16} />
                        </button>
                        <span className="absolute bottom-2 right-2 text-xs bg-black/50 text-white px-2 py-0.5 rounded-full">
                          {currentIdx + 1} / {vendorPhotos.length}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-stone-800">{vendor.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        {vendor.category && (
                          <span className="text-xs text-stone-500">{vendor.category}</span>
                        )}
                        {vendor.group_label && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">
                            {vendor.group_label}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleEdit(vendor)} className="p-1.5 rounded-md hover:bg-stone-100 text-stone-400 hover:text-stone-600">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(vendor.id)} className="p-1.5 rounded-md hover:bg-red-50 text-stone-400 hover:text-red-500">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {vendor.contact && (
                    <p className="text-xs text-stone-500 mt-2">{vendor.contact}</p>
                  )}
                  {vendor.notes && (
                    <p className="text-xs text-stone-400 mt-1">{vendor.notes}</p>
                  )}

                  {/* Photos section */}
                  <div className="mt-3 pt-3 border-t border-stone-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-400">{vendorPhotos.length} foto</span>
                      <button
                        onClick={() => setShowPhotoForm(showPhotoForm === vendor.id ? null : vendor.id)}
                        className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-700"
                      >
                        <Image size={12} />
                        Tambah Foto
                      </button>
                    </div>

                    {showPhotoForm === vendor.id && (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="url"
                          value={photoUrl}
                          onChange={(e) => setPhotoUrl(e.target.value)}
                          placeholder="URL foto..."
                          className="flex-1 px-2 py-1.5 rounded-md border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-stone-300"
                        />
                        <button
                          onClick={() => handleAddPhoto(vendor.id)}
                          className="px-3 py-1.5 rounded-md bg-stone-800 text-white text-xs font-medium hover:bg-stone-700"
                        >
                          Tambah
                        </button>
                      </div>
                    )}

                    {vendorPhotos.length > 0 && (
                      <div className="flex gap-1 mt-2 overflow-x-auto">
                        {vendorPhotos.map((url, idx) => (
                          <div key={idx} className="relative shrink-0 w-12 h-12 rounded-md overflow-hidden group">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            <button
                              onClick={() => handleDeletePhoto(vendor.id, url)}
                              className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                            >
                              <Trash2 size={12} className="text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
