import React, { useState } from 'react';
import { X } from 'lucide-react';
import { STANDARD_SIZE_ROWS } from '../data/catalogData';
import { useStore } from '../context/StoreContext';

export function SizeGuideModal() {
  const { sizeGuideBrandId, closeSizeGuide, brands } = useStore();
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const [selectedBrandSlug, setSelectedBrandSlug] = useState<string>('');

  if (sizeGuideBrandId === null) return null;

  const activeBrandId = selectedBrandSlug || sizeGuideBrandId;
  const brand = brands.find((b) => b.id === activeBrandId || b.slug === activeBrandId);
  const rows = brand?.sizeGuide?.rows || STANDARD_SIZE_ROWS;
  const note =
    brand?.sizeGuide?.note ||
    'Pakistani designer sizing varies between fashion houses. Always confirm chest, shoulder, and shirt length before ordering stitched pieces.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={closeSizeGuide} />
      <div className="relative bg-white border border-[#E6DFD5] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6DFD5]">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
              IMPRESSION Sizing Reference
            </p>
            <h2 className="font-display text-3xl text-[#1C1917] mt-1">
              {brand ? `${brand.name} Size Guide` : 'Pakistani Pret Size Guide'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close size guide"
            onClick={closeSizeGuide}
            className="p-2 text-[#6B6258] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Brand switcher & Unit toggle */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label htmlFor="brand-size-select" className="text-xs uppercase tracking-wider text-[#6B6258]">
              Brand Guide:
            </label>
            <select
              id="brand-size-select"
              value={activeBrandId || ''}
              onChange={(e) => setSelectedBrandSlug(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
            >
              <option value="">IMPRESSION Standard Chart</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex border border-[#E6DFD5] p-1 bg-[#FAF8F5] self-start">
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                unit === 'in' ? 'bg-[#1C1917] text-white' : 'text-[#6B6258]'
              }`}
            >
              Inches
            </button>
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                unit === 'cm' ? 'bg-[#1C1917] text-white' : 'text-[#6B6258]'
              }`}
            >
              Centimetres
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#6B6258] bg-[#FAF8F5] border border-[#E6DFD5] p-4 leading-relaxed">
          {note} Sizes can vary by 0.5–1.5 inches across brands depending on silhouette (straight kurta vs. relaxed A-line).
        </p>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#6B6258]">
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 px-3">Chest</th>
                <th className="py-3 px-3">Waist</th>
                <th className="py-3 px-3">Hip</th>
                <th className="py-3 px-3">Shoulder</th>
                <th className="py-3 px-3">Shirt Length</th>
                <th className="py-3 px-3">Sleeve</th>
                <th className="py-3 pl-3">Trouser</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE9]">
              {rows.map((r) => (
                <tr key={r.size} className="hover:bg-[#FAF8F5]">
                  <td className="py-3 pr-4 font-semibold text-[#1C1917]">{r.size}</td>
                  <td className="py-3 px-3">{unit === 'in' ? r.chestIn : r.chestCm}</td>
                  <td className="py-3 px-3">{unit === 'in' ? r.waistIn : r.waistCm}</td>
                  <td className="py-3 px-3">{unit === 'in' ? r.hipIn : r.hipCm}</td>
                  <td className="py-3 px-3">
                    {unit === 'in'
                      ? r.shoulderIn
                      : `${Math.round(parseFloat(r.shoulderIn) * 2.54)} cm`}
                  </td>
                  <td className="py-3 px-3">
                    {unit === 'in'
                      ? r.shirtLengthIn
                      : `${Math.round(parseFloat(r.shirtLengthIn) * 2.54)} cm`}
                  </td>
                  <td className="py-3 px-3">
                    {unit === 'in'
                      ? r.sleeveLengthIn
                      : `${Math.round(parseFloat(r.sleeveLengthIn) * 2.54)} cm`}
                  </td>
                  <td className="py-3 pl-3">
                    {unit === 'in'
                      ? r.trouserLengthIn
                      : `${Math.round(parseFloat(r.trouserLengthIn) * 2.54)} cm`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
