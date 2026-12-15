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
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-stone-200 p-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
              <TrendingUp size={20} className="text-emerald-600" />
              Analisis Perbandingan Vendor
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">Bandingkan vendor untuk menemukan yang terbaik</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-lg">
            <X size={20} className="text-stone-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Filter */}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Filter Kategori</label>
            <div className="flex gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    selectedCategory === cat
                      ? 'border-stone-800 bg-stone-800 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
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
            <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-600 rounded-lg">
                  <Star size={20} className="text-white" fill="white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-stone-800">Rekomendasi Terbaik</h3>
                  <p className="text-sm text-stone-600 mt-1">
                    Berdasarkan analisis checklist, rating, harga, dan status kontrak
                  </p>
                  <div className="mt-3 flex items-center gap-4">
                    <div>
                      <p className="text-xs text-stone-500">Vendor</p>
                      <p className="font-semibold text-stone-800">{bestVendor.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Skor</p>
                      <p className="font-semibold text-emerald-700">{bestVendor.score}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Harga</p>
                      <p className="font-semibold text-stone-800">{formatCurrency(Number(bestVendor.deal_price))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Comparison Table */}
          {sortedVendors.length === 0 ? (
            <div className="text-center py-12 text-stone-400">
              <p>Belum ada vendor untuk dibandingkan</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-200">
                    <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Rank</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Vendor</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Skor</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Harga</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Checklist</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Rating</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-stone-500 uppercase tracking-wide">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedVendors.map((vendor, index) => (
                    <tr key={vendor.id} className="border-b border-stone-100 hover:bg-stone-50">
                      <td className="px-4 py-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                          index === 0 ? 'bg-emerald-100 text-emerald-700' :
                          index === 1 ? 'bg-blue-100 text-blue-700' :
                          index === 2 ? 'bg-amber-100 text-amber-700' :
                          'bg-stone-100 text-stone-600'
                        }`}>
                          {index + 1}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-800">{vendor.name}</div>
                        <div className="text-xs text-stone-500">{vendor.category}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-semibold text-stone-800">{vendor.score}</span>
                          <span className="text-xs text-stone-400">/100</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-stone-700">
                        {formatCurrency(Number(vendor.deal_price))}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <CheckCircle2 size={14} className="text-emerald-600" />
                          <span className="font-medium text-stone-700">
                            {countCheckedItems(vendor.checklist || {})}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {vendor.rating ? (
                          <div className="inline-flex items-center gap-1">
                            <Star size={14} className="text-amber-500" fill="currentColor" />
                            <span className="font-medium text-stone-700">{vendor.rating}</span>
                          </div>
                        ) : (
                          <span className="text-stone-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          vendor.contract_status === 'Lunas' ? 'bg-emerald-50 text-emerald-700' :
                          vendor.contract_status === 'Sudah DP' ? 'bg-amber-50 text-amber-700' :
                          'bg-red-50 text-red-700'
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
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-200">
              <h3 className="font-semibold text-stone-800 mb-3">Breakdown Penilaian</h3>
              <div className="space-y-2 text-sm text-stone-600">
                <div className="flex items-start gap-2">
                  <span className="font-medium text-stone-700">Checklist (40 poin):</span>
                  <span>Setiap item checklist yang tercentang memberikan 4 poin (maksimal 40)</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-stone-700">Rating (25 poin):</span>
                  <span>Rating 1-5 dikalikan 5 (maksimal 25)</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-stone-700">Harga (20 poin):</span>
                  <span>Semakin murah dibandingkan vendor lain, semakin tinggi skor</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-stone-700">Status (15 poin):</span>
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
