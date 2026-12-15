import React, { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { CatalogBrowser } from '../components/CatalogBrowser';

function formatSlugTitle(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

interface ListingPageProps {
  mode: 'shop' | 'category' | 'collection' | 'search';
}

export function ListingPage({ mode }: ListingPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { products, brands } = useStore();

  const searchQuery = searchParams.get('q') || '';
  const decodedSlug = slug ? decodeURIComponent(slug) : '';
  const displayTitle = useMemo(() => {
    if (mode === 'shop') return "All Women's Clothing";
    if (mode === 'search') return searchQuery ? `Search Results: "${searchQuery}"` : 'Search Catalog';
    if (decodedSlug === 'sale') return 'Seasonal Sale & Offers';
    return formatSlugTitle(decodedSlug);
  }, [mode, decodedSlug, searchQuery]);

  const scopedProducts = useMemo(() => {
    if (mode === 'shop') return products;

    if (mode === 'search') {
      if (!searchQuery.trim()) return products;
      const q = searchQuery.trim().toLowerCase();
      return products.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.collectionTags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (mode === 'category') {
      const target = formatSlugTitle(decodedSlug).toLowerCase();
      return products.filter(
        (p) =>
          p.category.toLowerCase() === target ||
          p.pieceType.toLowerCase().includes(target) ||
          p.collectionTags.some((t) => t.toLowerCase() === target)
      );
    }

    if (mode === 'collection') {
      if (decodedSlug === 'sale') {
        return products.filter(
          (p) =>
            (p.discountPercent && p.discountPercent > 0) ||
            p.collectionTags.includes('Sale')
        );
      }
      if (decodedSlug === 'best-sellers') {
        return [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
      }
      const target = formatSlugTitle(decodedSlug).toLowerCase();
      return products.filter(
        (p) =>
          p.collectionTags.some((t) => t.toLowerCase() === target) ||
          p.category.toLowerCase() === target
      );
    }

    return products;
  }, [mode, decodedSlug, searchQuery, products]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        {mode === 'category' && (
          <>
            <Link to="/shop" className="hover:text-[#1C1917]">
              WOMEN
            </Link>
            <span>/</span>
          </>
        )}
        {mode === 'collection' && (
          <>
            <Link to="/shop" className="hover:text-[#1C1917]">
              COLLECTIONS
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#1C1917] font-medium">{displayTitle}</span>
      </nav>

      <div className="border-b border-[#E6DFD5] pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
          IMPRESSION UAE Catalog
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
          {displayTitle}
        </h1>
      </div>

      <CatalogBrowser
        key={`${mode}-${decodedSlug}-${searchQuery}`}
        products={scopedProducts}
        brands={brands}
        emptyMessage={
          mode === 'search' && searchQuery
            ? `No Pakistani ensembles found matching "${searchQuery}".`
            : 'No products matched your selected filters.'
        }
      />
    </div>
  );
}
