import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Vendor } from '../types/vendor';
import { X, TrendingUp, CheckCircle2, Star } from 'lucide-react';

interface ComparisonAnalysisProps {
  vendors: Vendor[];
  onClose: () => void;
}

export default function ComparisonAnalysis({ vendors, onClose }: ComparisonAnalysisProps) {
  const [groupAIds, setGroupAIds] = useState<string[]>([]);
  const [groupBIds, setGroupBIds] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(false);

  const groupAVendors = groupAIds.map(id => vendors.find(v => v.id === id)).filter((v): v is Vendor => Boolean(v));
  const groupBVendors = groupBIds.map(id => vendors.find(v => v.id === id)).filter((v): v is Vendor => Boolean(v));

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const countCheckedItems = (checklist: Record<string, { checked: boolean }>) => {
    return Object.values(checklist).filter(item => item.checked).length;
  };

  const addVendorToGroup = (group: 'A' | 'B', vendorId: string) => {
    if (!vendorId) return;
    if (group === 'A' && !groupAIds.includes(vendorId)) {
      setGroupAIds([...groupAIds, vendorId]);
    } else if (group === 'B' && !groupBIds.includes(vendorId)) {
      setGroupBIds([...groupBIds, vendorId]);
    }
    setShowResult(false);
  };

  const removeVendorFromGroup = (group: 'A' | 'B', vendorId: string) => {
    if (group === 'A') setGroupAIds(groupAIds.filter(id => id !== vendorId));
    else setGroupBIds(groupBIds.filter(id => id !== vendorId));
    setShowResult(false);
  };

  const summarizeGroup = (label: string, items: Vendor[], otherTotalPrice: number) => {
    const totalPrice = items.reduce((sum, v) => sum + Number(v.deal_price || 0), 0);
    const totalDp = items.reduce((sum, v) => sum + Number(v.dp_amount || 0), 0);
    const rated = items.filter(v => v.rating && v.rating > 0);
    const avgRating = rated.length > 0 ? rated.reduce((sum, v) => sum + (v.rating || 0), 0) / rated.length : 0;
    const totalChecklist = items.reduce((sum, v) => {
      const base = countCheckedItems(v.checklist || {});
      const custom = (v.custom_checklist || []).filter(c => v.checklist?.[c.id]?.checked).length;
      return sum + base + custom;
    }, 0);

    let score = 0;
    score += Math.min(totalChecklist * 4, 40);
    score += avgRating * 5;
    if (totalPrice > 0 && otherTotalPrice > 0) {
      const maxPrice = Math.max(totalPrice, otherTotalPrice);
      const minPrice = Math.min(totalPrice, otherTotalPrice);
      if (maxPrice > minPrice) {
        score += ((maxPrice - totalPrice) / (maxPrice - minPrice)) * 20;
      } else {
        score += 20;
      }
    } else if (totalPrice > 0) {
      score += 20;
    }
    const statusPts = items.reduce((sum, v) => {
      if (v.contract_status === 'Lunas') return sum + 15;
      if (v.contract_status === 'Sudah DP') return sum + 10;
      return sum + 5;
    }, 0);
    score += items.length > 0 ? statusPts / items.length : 0;

    return {
      label,
      items,
      totalPrice,
      totalDp,
      avgRating,
      totalChecklist,
      score: Math.round(score),
    };
  };

  const priceA = groupAVendors.reduce((sum, v) => sum + Number(v.deal_price || 0), 0);
  const priceB = groupBVendors.reduce((sum, v) => sum + Number(v.deal_price || 0), 0);
  const summaryA = summarizeGroup('Opsi A', groupAVendors, priceB);
  const summaryB = summarizeGroup('Opsi B', groupBVendors, priceA);
  const sortedGroups = [summaryA, summaryB].sort((a, b) => b.score - a.score);
  const bestGroup = sortedGroups[0];

  return createPortal(
    <div className="fixed inset-0 bg-neutral-800/35 backdrop-blur-sm z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="liquid-glass-sheet rounded-[26px] sm:rounded-[30px] w-full max-w-5xl max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-neutral-300/60 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 z-10">
          <div>
            <h2 className="font-editorial text-lg sm:text-xl font-semibold text-neutral-800 flex items-center gap-2">
              <TrendingUp size={18} className="text-primary flex-shrink-0" />
              Analisis Perbandingan Vendor
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">Bandingkan vendor untuk menemukan pilihan terbaik</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup analisis perbandingan"
            className="h-8 w-8 rounded-full liquid-btn-glass flex items-center justify-center text-ink-muted hover:text-neutral-800 flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Group Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              { key: 'A' as const, label: 'Opsi A', items: groupAVendors, ids: groupAIds, total: priceA },
              { key: 'B' as const, label: 'Opsi B', items: groupBVendors, ids: groupBIds, total: priceB },
            ]).map((group) => {
              const available = vendors.filter(v => !group.ids.includes(v.id));
              return (
                <div key={group.key} className="liquid-subglass rounded-[24px] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-base font-semibold text-neutral-800">{group.label}</h3>
                    <span className="text-xs font-semibold text-primary-dark tabular-nums">
                      {formatCurrency(group.total)}
                    </span>
                  </div>

                  <select
                    value=""
                    onChange={(e) => addVendorToGroup(group.key, e.target.value)}
                    disabled={available.length === 0}
                    className="w-full rounded-xl border border-neutral-300/80 bg-white/80 px-3 py-2 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="">
                      {available.length === 0 ? 'Semua vendor sudah ditambahkan' : `+ Tambah vendor ke ${group.label}...`}
                    </option>
                    {available.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category}) - {formatCurrency(Number(v.deal_price))}
                      </option>
                    ))}
                  </select>

                  {group.items.length === 0 ? (
                    <p className="text-xs text-ink-subtle py-2 text-center">Belum ada vendor dipilih</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {group.items.map(v => (
                        <div key={v.id} className="flex items-center justify-between gap-2 bg-white/60 rounded-xl px-3 py-1.5 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium text-neutral-800 truncate">{v.name}</p>
                            <p className="text-[11px] text-ink-muted">{v.category} • {formatCurrency(Number(v.deal_price))}</p>
                          </div>
                          <button
                            onClick={() => removeVendorFromGroup(group.key, v.id)}
                            aria-label={`Hapus ${v.name}`}
                            className="h-6 w-6 rounded-full hover:bg-danger/15 text-ink-muted hover:text-danger-ink flex items-center justify-center flex-shrink-0"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowResult(true)}
              disabled={groupAVendors.length === 0 || groupBVendors.length === 0}
              className="liquid-btn-primary px-6 py-2.5 rounded-full text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Bandingkan & Analisa
            </button>
          </div>

          {/* Best Group Recommendation */}
          {showResult && bestGroup && (
            <div className="liquid-glass-primary rounded-[24px] p-5">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Star size={18} fill="white" />
                </div>
                <div className="flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-dark">
                    Rekomendasi Terbaik
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Berdasarkan analisis checklist, rating, total harga, dan status kontrak
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-[11px] text-ink-subtle">Pilihan</p>
                      <p className="font-editorial text-lg font-semibold text-neutral-800">{bestGroup.label}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-subtle">Skor</p>
                      <p className="font-editorial text-lg font-semibold text-primary-dark tabular-nums">{bestGroup.score}/100</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-subtle">Total Harga</p>
                      <p className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(bestGroup.totalPrice)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Comparison Table */}
          {showResult && (
            <div className="liquid-subglass rounded-[24px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300/60 bg-white/45">
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Rank</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Grup & Vendor</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Skor</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Total Harga</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Checklist</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-300/50">
                    {sortedGroups.map((group, idx) => (
                      <tr key={group.label} className={idx === 0 ? 'bg-primary-tint/50' : ''}>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${idx === 0 ? 'bg-primary text-white' : 'bg-white/75 text-ink-muted'
                            }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-neutral-800">{group.label}</p>
                          <p className="text-xs text-ink-muted mt-0.5">
                            {group.items.map(v => v.name).join(', ')}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="font-editorial text-lg font-semibold text-primary-dark tabular-nums">
                            {group.score}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-neutral-800 tabular-nums">
                          {formatCurrency(group.totalPrice)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1 text-primary-dark">
                            <CheckCircle2 size={14} />
                            <span className="font-medium tabular-nums">{group.totalChecklist}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          {group.avgRating > 0 ? (
                            <div className="flex items-center justify-center gap-1">
                              <Star size={14} className="text-accent" fill="currentColor" />
                              <span className="font-medium text-neutral-800 tabular-nums">{group.avgRating.toFixed(1)}</span>
                            </div>
                          ) : (
                            <span className="text-ink-subtle">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Analysis Breakdown */}
          {showResult && (
            <div className="liquid-subglass rounded-[24px] p-5">
              <h3 className="font-editorial text-base font-semibold text-neutral-800 mb-3">Breakdown Penilaian</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-ink-muted">
                <div>
                  <span className="font-semibold text-neutral-800">Checklist (40 poin):</span> Setiap item tercentang = 4 poin (maks 40)
                </div>
                <div>
                  <span className="font-semibold text-neutral-800">Rating (25 poin):</span> Rating 1–5 dikalikan 5 (maks 25)
                </div>
                <div>
                  <span className="font-semibold text-neutral-800">Harga (20 poin):</span> Harga lebih kompetitif mendapat skor lebih tinggi
                </div>
                <div>
                  <span className="font-semibold text-neutral-800">Status (15 poin):</span> Lunas (15), Sudah DP (10), Belum Kontrak (5)
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
