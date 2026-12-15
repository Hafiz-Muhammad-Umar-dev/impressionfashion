import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Ruler } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CatalogBrowser } from '../components/CatalogBrowser';

type BrandTab =
  | 'all'
  | 'new-arrivals'
  | 'best-sellers'
  | 'ready-to-wear'
  | 'unstitched'
  | 'formal-wear'
  | 'sale';

export function BrandDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { brands, products, openSizeGuide } = useStore();
  const [activeTab, setActiveTab] = useState<BrandTab>('all');

  const brand = useMemo(
    () => brands.find((b) => b.slug === slug || b.id === slug),
    [brands, slug]
  );

  const brandProducts = useMemo(() => {
    if (!brand) return [];
    return products.filter((p) => p.brandId === brand.id);
  }, [brand, products]);

  const tabFilteredProducts = useMemo(() => {
    switch (activeTab) {
      case 'new-arrivals':
        return brandProducts.filter((p) => p.collectionTags.includes('New Arrivals'));
      case 'best-sellers':
        return [...brandProducts].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
      case 'ready-to-wear':
        return brandProducts.filter(
          (p) =>
            p.category === 'Ready to Wear' ||
            p.category === 'Luxury Pret' ||
            p.pieceType === 'Stitched'
        );
      case 'unstitched':
        return brandProducts.filter(
          (p) => p.category === 'Unstitched' || p.pieceType.startsWith('Unstitched')
        );
      case 'formal-wear':
        return brandProducts.filter(
          (p) =>
            p.category === 'Formal Wear' ||
            p.category === 'Festive Wear' ||
            p.category === 'Wedding Wear'
        );
      case 'sale':
        return brandProducts.filter(
          (p) => (p.discountPercent && p.discountPercent > 0) || p.collectionTags.includes('Sale')
        );
      case 'all':
      default:
        return brandProducts;
    }
  }, [brandProducts, activeTab]);

  if (!brand) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h1 className="font-display text-4xl text-[#1C1917] mb-3">Brand Not Found</h1>
        <p className="text-sm text-[#6B6258] mb-6">
          The requested fashion house could not be located in our active directory.
        </p>
        <Link
          to="/brands"
          className="inline-block px-6 py-3 bg-[#1C1917] text-white text-xs tracking-widest uppercase"
        >
          Browse All Brands
        </Link>
      </div>
    );
  }

  const hasSale = brandProducts.some(
    (p) => (p.discountPercent && p.discountPercent > 0) || p.collectionTags.includes('Sale')
  );

  const tabs: Array<{ id: BrandTab; label: string }> = [
    { id: 'all', label: `Shop All (${brandProducts.length})` },
    { id: 'new-arrivals', label: 'New Arrivals' },
    { id: 'best-sellers', label: 'Best Sellers' },
    { id: 'ready-to-wear', label: 'Ready to Wear' },
    { id: 'unstitched', label: 'Unstitched' },
    { id: 'formal-wear', label: 'Formal Wear' },
    ...(hasSale ? [{ id: 'sale' as BrandTab, label: 'Sale' }] : []),
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <Link to="/brands" className="hover:text-[#1C1917]">
          BRANDS
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">{brand.name}</span>
      </nav>

      {/* Brand Hero Cover */}
      <section className="bg-white border border-[#E6DFD5] grid grid-cols-1 lg:grid-cols-12 overflow-hidden mb-8">
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57]">
              Official Brand Boutique
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1C1917] mt-2">
              {brand.name}
            </h1>
            <p className="text-base font-medium text-[#1C1917] mt-3">{brand.tagline}</p>
            <p className="text-sm text-[#6B6258] leading-relaxed mt-3 max-w-2xl">
              {brand.description}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#F3EFE9] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B6258]">
              <span>Specialties: {brand.categories.join(' · ')}</span>
            </div>
            <button
              type="button"
              onClick={() => openSizeGuide(brand.id)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] hover:text-[#B08D57] underline underline-offset-4 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" />
              {brand.name} Size Guide
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#F3EFE9] min-h-[260px] lg:min-h-[340px]">
          <img
            src={brand.bannerImage}
            alt={`${brand.name} collection`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Brand Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 border-b border-[#E6DFD5]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 text-xs font-medium tracking-wider uppercase whitespace-nowrap shrink-0 transition-boutique cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#1C1917] text-white'
                : 'bg-white border border-[#E6DFD5] text-[#1C1917] hover:border-[#1C1917]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Independent Brand Catalog Browser */}
      <CatalogBrowser
        key={`${brand.id}-${activeTab}`}
        products={tabFilteredProducts}
        brands={brands}
        hideBrandFilter={true}
        emptyMessage={`No ${brand.name} pieces matched your current tab or filters.`}
      />
    </div>
  );
}
