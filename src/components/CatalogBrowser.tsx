import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_COLORS,
  ALL_FABRICS,
  ALL_SEASONS,
  ALL_SIZES,
} from '../data/catalogData';
import { Brand, Product } from '../types';
import { ProductCard } from './ProductCard';

export type SortOption =
  | 'recommended'
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'best-selling'
  | 'highest-discount';

interface CatalogBrowserProps {
  products: Product[];
  brands: Brand[];
  hideBrandFilter?: boolean;
  initialCategory?: string;
  initialSeason?: string;
  initialSearch?: string;
  emptyMessage?: string;
}

export function CatalogBrowser({
  products,
  brands,
  hideBrandFilter = false,
  initialCategory = '',
  initialSeason = '',
  initialSearch = '',
  emptyMessage = 'No ensembles matched your selected filters.',
}: CatalogBrowserProps) {
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>(
    initialSeason ? [initialSeason] : []
  );
  const [selectedFabrics, setSelectedFabrics] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [availability, setAvailability] = useState<'all' | 'in-stock' | 'out-of-stock'>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [localSearch, setLocalSearch] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);

  const toggleItem = (
    val: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
    setVisibleCount(12);
  };

  const clearAllFilters = () => {
    setSelectedBrands([]);
    setSelectedCategories([]);
    setSelectedSeasons([]);
    setSelectedFabrics([]);
    setSelectedColors([]);
    setSelectedSizes([]);
    setAvailability('all');
    setMinPrice('');
    setMaxPrice('');
    setLocalSearch('');
    setSortBy('recommended');
    setVisibleCount(12);
  };

  const filteredProducts = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : null;
    const max = maxPrice ? Number(maxPrice) : null;

    const result = products.filter((p) => {
      if (q) {
        const hay =
          `${p.title} ${p.brandName} ${p.category} ${p.fabric} ${p.color} ${p.sku} ${p.collectionTags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brandId)) {
        return false;
      }

      if (selectedCategories.length > 0) {
        const catMatch = selectedCategories.some(
          (cat) =>
            p.category.toLowerCase() === cat.toLowerCase() ||
            p.pieceType.toLowerCase().includes(cat.toLowerCase()) ||
            p.collectionTags.some((t) => t.toLowerCase() === cat.toLowerCase())
        );
        if (!catMatch) return false;
      }

      if (selectedSeasons.length > 0) {
        const seasonMatch = selectedSeasons.some((s) =>
          p.collectionTags.some((t) => t.toLowerCase().includes(s.toLowerCase()))
        );
        if (!seasonMatch) return false;
      }

      if (
        selectedFabrics.length > 0 &&
        !selectedFabrics.some((f) => p.fabric.toLowerCase() === f.toLowerCase())
      ) {
        return false;
      }

      if (selectedColors.length > 0) {
        const colorMatch = selectedColors.some(
          (c) =>
            p.color.toLowerCase() === c.toLowerCase() ||
            p.colors.some((pc) => pc.toLowerCase() === c.toLowerCase())
        );
        if (!colorMatch) return false;
      }

      if (selectedSizes.length > 0) {
        if (p.pieceType !== 'Stitched') return false;
        const sizeMatch = selectedSizes.some((s) => p.sizes.includes(s));
        if (!sizeMatch) return false;
      }

      if (availability === 'in-stock' && p.stock <= 0) return false;
      if (availability === 'out-of-stock' && p.stock > 0) return false;

      if (min !== null && !Number.isNaN(min) && p.priceAed < min) return false;
      if (max !== null && !Number.isNaN(max) && p.priceAed > max) return false;

      return true;
    });

    const sorted = [...result];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.priceAed - b.priceAed);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.priceAed - a.priceAed);
        break;
      case 'best-selling':
        sorted.sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
        break;
      case 'highest-discount':
        sorted.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
        break;
      case 'newest':
        sorted.sort((a, b) => {
          const aNew = a.collectionTags.includes('New Arrivals') ? 1 : 0;
          const bNew = b.collectionTags.includes('New Arrivals') ? 1 : 0;
          return bNew - aNew;
        });
        break;
      case 'recommended':
      default:
        sorted.sort((a, b) => {
          const scoreA = (a.featured ? 100 : 0) + (a.salesCount || 0);
          const scoreB = (b.featured ? 100 : 0) + (b.salesCount || 0);
          return scoreB - scoreA;
        });
        break;
    }

    return sorted;
  }, [
    products,
    localSearch,
    selectedBrands,
    selectedCategories,
    selectedFabrics,
    selectedColors,
    selectedSizes,
    availability,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  const activeFilterCount =
    selectedBrands.length +
    selectedCategories.length +
    selectedFabrics.length +
    selectedColors.length +
    selectedSizes.length +
    (availability !== 'all' ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (localSearch ? 1 : 0);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const filterSidebarContent = (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD5]">
        <span className="text-xs uppercase tracking-widest font-semibold text-[#1C1917]">
          Refine Selection
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs text-[#B08D57] hover:underline cursor-pointer"
          >
            Clear All ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Keyword Filter */}
      <div>
        <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Search Within Results
        </label>
        <input
          type="text"
          value={localSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            setVisibleCount(12);
          }}
          placeholder="Keyword, SKU, fabric..."
          className="w-full px-3 py-2 text-xs bg-white border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
        />
      </div>

      {/* Price Range AED */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Price Range (AED)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min AED"
            className="px-2.5 py-2 text-xs bg-white border border-[#E6DFD5] tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max AED"
            className="px-2.5 py-2 text-xs bg-white border border-[#E6DFD5] tabular-nums"
          />
        </div>
      </div>

      {/* Availability */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Availability
        </p>
        <div className="space-y-1.5 text-xs">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'in-stock', label: 'In Stock Only' },
            { id: 'out-of-stock', label: 'Out of Stock' },
          ].map((opt) => (
            <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="availability"
                checked={availability === opt.id}
                onChange={() =>
                  setAvailability(opt.id as 'all' | 'in-stock' | 'out-of-stock')
                }
                className="accent-[#1C1917]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brands Multi-select */}
      {!hideBrandFilter && (
        <div>
          <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
            Brands ({brands.length})
          </p>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {brands.map((b) => (
              <label key={b.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b.id)}
                  onChange={() => toggleItem(b.id, setSelectedBrands)}
                  className="accent-[#1C1917]"
                />
                <span className="truncate">{b.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Category
        </p>
        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 text-xs">
          {ALL_CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => toggleItem(cat, setSelectedCategories)}
                className="accent-[#1C1917]"
              />
              <span>{cat}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Season */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Season / Collection
        </p>
        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 text-xs">
          {ALL_SEASONS.map((season) => (
            <label key={season} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedSeasons.includes(season)}
                onChange={() => toggleItem(season, setSelectedSeasons)}
                className="accent-[#1C1917]"
              />
              <span>{season}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Fabric */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Fabric
        </p>
        <div className="space-y-1.5 text-xs">
          {ALL_FABRICS.map((fab) => (
            <label key={fab} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedFabrics.includes(fab)}
                onChange={() => toggleItem(fab, setSelectedFabrics)}
                className="accent-[#1C1917]"
              />
              <span>{fab}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Colour */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Colour
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_COLORS.map((col) => {
            const active = selectedColors.includes(col);
            return (
              <button
                key={col}
                type="button"
                onClick={() => toggleItem(col, setSelectedColors)}
                className={`px-2.5 py-1 text-xs border transition-boutique cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#1C1917] border-[#E6DFD5] hover:border-[#1C1917]'
                }`}
              >
                {col}
              </button>
            );
          })}
        </div>
      </div>

      {/* Size (Stitched) */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
          Stitched Size
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SIZES.map((sz) => {
            const active = selectedSizes.includes(sz);
            return (
              <button
                key={sz}
                type="button"
                onClick={() => toggleItem(sz, setSelectedSizes)}
                className={`px-2.5 py-1 text-xs border transition-boutique cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#1C1917] border-[#E6DFD5] hover:border-[#1C1917]'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="bg-white border border-[#E6DFD5] p-5 sticky top-28">
          {filterSidebarContent}
        </div>
      </aside>

      {/* Main Results */}
      <div className="lg:col-span-9">
        {/* Toolbar */}
        <div className="bg-white border border-[#E6DFD5] px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-2 px-3 py-2 border border-[#E6DFD5] text-xs font-medium uppercase tracking-wider cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </button>
            <p className="text-xs sm:text-sm text-[#6B6258] tabular-nums">
              Showing <span className="font-semibold text-[#1C1917]">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'ensemble' : 'ensembles'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-xs text-[#6B6258] hidden sm:inline">
              Sort by:
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
            >
              <option value="recommended">Recommended</option>
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="best-selling">Best Selling</option>
              <option value="highest-discount">Highest Discount</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="bg-white border border-[#E6DFD5] p-12 text-center">
            <p className="font-display text-2xl text-[#1C1917] mb-2">{emptyMessage}</p>
            <p className="text-sm text-[#6B6258] mb-6">
              Try adjusting your price, fabric, or category filters to explore more designs.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-6 py-3 bg-[#1C1917] text-white text-xs tracking-widest uppercase hover:bg-[#332E2A] cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {visibleCount < filteredProducts.length && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="px-8 py-3.5 border border-[#1C1917] text-[#1C1917] text-xs font-medium tracking-widest uppercase hover:bg-[#1C1917] hover:text-white transition-boutique cursor-pointer"
                >
                  Load More ({filteredProducts.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#FAF8F5] h-full overflow-y-auto p-6 border-r border-[#E6DFD5]">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E6DFD5]">
              <span className="font-display text-xl font-semibold">Filter Catalog</span>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebarContent}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 w-full py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
            >
              View {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
