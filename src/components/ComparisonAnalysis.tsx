import { useState } from 'react';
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

  return (
    <div className="fixed inset-0 bg-neutral-800/45 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-neutral-100 rounded-2xl border border-neutral-300 w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-neutral-100 border-b border-neutral-300 p-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-semibold text-neutral-800 flex items-center gap-2">
              <TrendingUp size={20} className="text-primary" />
              Analisis Perbandingan Vendor
            </h2>
            <p className="text-sm text-ink-muted mt-0.5">Bandingkan vendor untuk menemukan yang terbaik</p>
          </div>
          <button onClick={onClose} aria-label="Tutup analisis perbandingan" className="p-2 hover:bg-neutral-200 rounded-lg transition-colors">
            <X size={20} className="text-ink-muted" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Filter */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-2">Filter Kategori</label>
            <div className="flex gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    selectedCategory === cat
                      ? 'border-primary bg-primary text-white'
                      : 'border-neutral-300 bg-neutral-100 text-ink-muted hover:bg-neutral-200 hover:text-neutral-800'
                  }`}
                >
                  {cat}
                  {cat !== 'Semua' && (
                    <span className="ml-2 text-xs opacity-75">
                      ({vendors.filter(v => v.category === cat).length})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Best Vendor Recommendation */}
          {bestVendor && sortedVendors.length > 1 && (
            <div className="bg-success-tint border border-success/40 rounded-xl p-5">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary rounded-lg">
                  <Star size={20} className="text-white" fill="white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-primary-dark">Rekomendasi Terbaik</h3>
                  <p className="text-sm text-neutral-800 mt-1">
                    Berdasarkan analisis checklist, rating, harga, dan status kontrak
                  </p>
                  <div className="mt-3 flex items-center gap-4">
                    <div>
                      <p className="text-xs text-ink-muted">Vendor</p>
                      <p className="font-semibold text-neutral-800">{bestVendor.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Skor</p>
                      <p className="font-semibold text-primary-dark">{bestVendor.score}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Harga</p>
                      <p className="font-semibold text-neutral-800">{formatCurrency(Number(bestVendor.deal_price))}</p>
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
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-300">
                    <th className="text-left px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Rank</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Vendor</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Skor</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Harga</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Checklist</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Rating</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-ink-subtle uppercase tracking-wide">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedVendors.map((vendor, index) => (
                    <tr key={vendor.id} className="border-b border-neutral-300/60 hover:bg-neutral-200/60">
                      <td className="px-4 py-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                          index === 0 ? 'bg-success-tint text-success-ink' :
                          index === 1 ? 'bg-secondary-tint text-secondary' :
                          index === 2 ? 'bg-warning-tint text-warning-ink' :
                          'bg-neutral-200 text-ink-muted'
                        }`}>
                          {index + 1}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-neutral-800">{vendor.name}</div>
                        <div className="text-xs text-ink-muted">{vendor.category}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-semibold text-neutral-800">{vendor.score}</span>
                          <span className="text-xs text-ink-subtle">/100</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-neutral-800">
                        {formatCurrency(Number(vendor.deal_price))}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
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
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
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
          )}

          {/* Analysis Breakdown */}
          {sortedVendors.length > 0 && (
            <div className="bg-neutral-200 rounded-xl p-5 border border-neutral-300">
              <h3 className="font-semibold text-neutral-800 mb-3">Breakdown Penilaian</h3>
              <div className="space-y-2 text-sm text-ink-muted">
                <div className="flex items-start gap-2">
                  <span className="font-medium text-neutral-800">Checklist (40 poin):</span>
                  <span>Setiap item checklist yang tercentang memberikan 4 poin (maksimal 40)</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-neutral-800">Rating (25 poin):</span>
                  <span>Rating 1-5 dikalikan 5 (maksimal 25)</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-neutral-800">Harga (20 poin):</span>
                  <span>Semakin murah dibandingkan vendor lain, semakin tinggi skor</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-neutral-800">Status (15 poin):</span>
                  <span>Lunas (15), Sudah DP (10), Belum Kontrak (5)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
