import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function BrandsDirectoryPage() {
  const { brands, products } = useStore();
  const [query, setQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'az' | 'za'>('az');

  const productCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      counts[p.brandId] = (counts[p.brandId] || 0) + 1;
    });
    return counts;
  }, [products]);

  const featuredBrands = useMemo(
    () => brands.filter((b) => b.featured),
    [brands]
  );

  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = brands.filter((b) => {
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !(b.tagline || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (selectedLetter !== 'ALL' && !b.name.toUpperCase().startsWith(selectedLetter)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortOrder === 'az' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );
  }, [brands, query, selectedLetter, sortOrder]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">BRANDS</span>
      </nav>

      {/* Header */}
      <div className="border-b border-[#E6DFD5] pb-8 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-2">
            Pakistani Designer Labels
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
            Brand Directory
          </h1>
          <p className="text-sm text-[#6B6258] mt-3 max-w-2xl leading-relaxed">
            Explore Pakistan&apos;s foremost women&apos;s fashion labels curated for the UAE. Select any fashion house to browse its dedicated boutique, seasonal edits, and authentic pieces.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#6B6258] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brands..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'az' | 'za')}
            className="px-4 py-2.5 text-sm bg-white border border-[#E6DFD5] focus:outline-none focus:border-[#1C1917]"
          >
            <option value="az">Alphabetical (A – Z)</option>
            <option value="za">Alphabetical (Z – A)</option>
          </select>
        </div>
      </div>

      {/* Featured Brands Spotlight */}
      {!query && selectedLetter === 'ALL' && featuredBrands.length > 0 && (
        <section className="mb-14">
          <h2 className="font-display text-2xl sm:text-3xl text-[#1C1917] mb-5">
            Featured Brands
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredBrands.map((brand) => (
              <Link
                key={brand.id}
                to={`/brands/${brand.slug}`}
                className="bg-white border border-[#E6DFD5] p-6 hover:border-[#B08D57] transition-boutique flex flex-col justify-between gap-4 group"
              >
                <div>
                  <div className="flex items-center justify-end text-[11px] uppercase tracking-widest text-[#6B6258]">
                    <span>{productCounts[brand.id] || 0} Pieces</span>
                  </div>
                  <h3 className="font-display text-3xl font-semibold text-[#1C1917] group-hover:text-[#B08D57] mt-1">
                    {brand.name}
                  </h3>
                  <p className="text-sm text-[#6B6258] mt-2 leading-relaxed">
                    {brand.description}
                  </p>
                </div>
                <span className="text-xs font-medium uppercase tracking-widest text-[#1C1917] group-hover:text-[#B08D57]">
                  Visit {brand.name} Boutique →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* A-Z Quick Filter */}
      <div className="bg-white border border-[#E6DFD5] p-4 mb-8 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedLetter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium cursor-pointer transition-boutique ${
            selectedLetter === 'ALL'
              ? 'bg-[#1C1917] text-white'
              : 'text-[#6B6258] hover:text-[#1C1917]'
          }`}
        >
          View All ({brands.length})
        </button>
        {ALPHABET.map((letter) => {
          const hasAny = brands.some((b) => b.name.toUpperCase().startsWith(letter));
          return (
            <button
              key={letter}
              type="button"
              disabled={!hasAny}
              onClick={() => setSelectedLetter(letter)}
              className={`w-8 h-8 text-xs font-medium transition-boutique ${
                !hasAny
                  ? 'text-[#D6CEC2] cursor-not-allowed'
                  : selectedLetter === letter
                    ? 'bg-[#1C1917] text-white cursor-pointer'
                    : 'text-[#1C1917] hover:bg-[#F3EFE9] cursor-pointer'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Responsive Brand Directory Grid */}
      {filteredBrands.length === 0 ? (
        <div className="bg-white border border-[#E6DFD5] p-12 text-center">
          <p className="font-display text-2xl text-[#1C1917]">No brands matched &ldquo;{query}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedLetter('ALL');
            }}
            className="mt-4 px-5 py-2.5 bg-[#1C1917] text-white text-xs uppercase tracking-widest cursor-pointer"
          >
            Show All Brands
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredBrands.map((brand) => (
            <Link
              key={brand.id}
              to={`/brands/${brand.slug}`}
              className="bg-white border border-[#E6DFD5] p-6 hover:border-[#B08D57] transition-boutique flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-end text-[11px] uppercase tracking-wider text-[#6B6258]">
                  <span className="tabular-nums">{productCounts[brand.id] || 0} Styles</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1C1917] group-hover:text-[#B08D57] mt-1">
                  {brand.name}
                </h3>
                <p className="text-xs text-[#6B6258] mt-2 line-clamp-2 leading-relaxed">
                  {brand.tagline}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F3EFE9] flex items-center justify-between text-xs">
                <span className="text-[#6B6258] truncate max-w-[160px]">
                  {(brand.categories || []).slice(0, 2).join(' · ')}
                </span>
                <span className="font-medium text-[#1C1917] group-hover:text-[#B08D57] whitespace-nowrap">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
