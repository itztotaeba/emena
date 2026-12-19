import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Vendor } from '../types/vendor';
import { X, TrendingUp, CheckCircle2, Star } from 'lucide-react';

interface ComparisonAnalysisProps {
  vendors: Vendor[];
  onClose: () => void;
}

export default function ComparisonAnalysis({ vendors, onClose }: ComparisonAnalysisProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const categories = ['Semua', ...Array.from(new Set(vendors.map(v => v.category)))];

  const filteredVendors = selectedCategory === 'Semua'
    ? vendors
    : vendors.filter(v => v.category === selectedCategory);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const countCheckedItems = (checklist: Record<string, { checked: boolean }>) => {
    return Object.values(checklist).filter(item => item.checked).length;
  };

  // Calculate score for each vendor
  const calculateScore = (vendor: Vendor) => {
    let score = 0;

    // Checklist items (max 40 points)
    const checklistCount = countCheckedItems(vendor.checklist || {});
    const customCount = (vendor.custom_checklist || []).filter(item =>
      vendor.checklist?.[item.id]?.checked
    ).length;
    const totalChecklist = checklistCount + customCount;
    score += Math.min(totalChecklist * 4, 40);

    // Rating (max 25 points)
    if (vendor.rating) {
      score += vendor.rating * 5;
    }

    // Price competitiveness (max 20 points) - lower is better
    if (filteredVendors.length > 1) {
      const prices = filteredVendors.map(v => Number(v.deal_price)).filter(p => p > 0);
      if (prices.length > 0) {
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const vendorPrice = Number(vendor.deal_price);

        if (vendorPrice > 0 && maxPrice > minPrice) {
          const priceScore = ((maxPrice - vendorPrice) / (maxPrice - minPrice)) * 20;
          score += priceScore;
        }
      }
    }

    // Contract status (max 15 points)
    if (vendor.contract_status === 'Lunas') score += 15;
    else if (vendor.contract_status === 'Sudah DP') score += 10;
    else score += 5;

    return Math.round(score);
  };

  const vendorsWithScore = filteredVendors.map(v => ({
    ...v,
    score: calculateScore(v),
  }));

  const sortedVendors = [...vendorsWithScore].sort((a, b) => b.score - a.score);
  const bestVendor = sortedVendors[0];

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
          {/* Filter */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-2">
              Filter Kategori
            </label>
            <div className="flex gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'liquid-btn-primary'
                      : 'liquid-btn-glass text-ink-muted'
                  }`}
                >
                  {cat}
                  {cat !== 'Semua' && (
                    <span className="ml-1.5 opacity-75">
                      ({vendors.filter(v => v.category === cat).length})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Best Vendor Recommendation */}
          {bestVendor && sortedVendors.length > 1 && (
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
                    Berdasarkan analisis checklist, rating, harga, dan status kontrak
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-[11px] text-ink-subtle">Vendor</p>
                      <p className="font-editorial text-lg font-semibold text-neutral-800">{bestVendor.name}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-subtle">Skor</p>
                      <p className="font-editorial text-lg font-semibold text-primary-dark tabular-nums">{bestVendor.score}/100</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-ink-subtle">Harga</p>
                      <p className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(Number(bestVendor.deal_price))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Comparison Table */}
          {sortedVendors.length === 0 ? (
            <div className="text-center py-12 text-ink-subtle">
              <p>Belum ada vendor untuk dibandingkan</p>
            </div>
          ) : (
            <div className="liquid-subglass rounded-[24px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300/60 bg-white/45">
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Rank</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Vendor</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Skor</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Harga</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Checklist</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Rating</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedVendors.map((vendor, index) => (
                      <tr key={vendor.id} className="border-b border-neutral-300/45 last:border-b-0 hover:bg-white/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-semibold text-xs ${
                            index === 0 ? 'bg-success-tint text-success-ink' :
                            index === 1 ? 'bg-secondary-tint text-secondary' :
                            index === 2 ? 'bg-warning-tint text-warning-ink' :
                            'bg-white/75 text-ink-muted border border-neutral-300/70'
                          }`}>
                            {index + 1}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-neutral-800">{vendor.name}</div>
                          <div className="text-xs text-ink-muted">{vendor.category}</div>
                        </td>
                        <td className="px-4 py-3 text-center tabular-nums">
                          <span className="font-semibold text-neutral-800">{vendor.score}</span>
                          <span className="text-xs text-ink-subtle">/100</span>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-neutral-800 tabular-nums">
                          {formatCurrency(Number(vendor.deal_price))}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center gap-1 tabular-nums">
                            <CheckCircle2 size={14} className="text-success" />
                            <span className="font-medium text-neutral-800">
                              {countCheckedItems(vendor.checklist || {})}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {vendor.rating ? (
                            <div className="inline-flex items-center gap-1">
                              <Star size={14} className="text-accent" fill="currentColor" />
                              <span className="font-medium text-neutral-800">{vendor.rating}</span>
                            </div>
                          ) : (
                            <span className="text-ink-subtle">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                            vendor.contract_status === 'Lunas' ? 'bg-success-tint text-success-ink' :
                            vendor.contract_status === 'Sudah DP' ? 'bg-warning-tint text-warning-ink' :
                            'bg-danger-tint text-danger-ink'
                          }`}>
                            {vendor.contract_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Analysis Breakdown */}
          {sortedVendors.length > 0 && (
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
