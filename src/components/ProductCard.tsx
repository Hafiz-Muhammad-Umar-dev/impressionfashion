import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist, setQuickViewProduct } = useStore();
  const [hovered, setHovered] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const primaryImage = product.images[0] || '';
  const secondaryImage = product.images[1] || primaryImage;
  const activeImage = hovered ? secondaryImage : primaryImage;

  return (
    <article
      className="group bg-white border border-[#E6DFD5] flex flex-col transition-boutique hover:-translate-y-0.5 hover:shadow-md"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image Area (65-75% height) */}
      <div className="relative aspect-[3/4] bg-[#F3EFE9] overflow-hidden">
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          {activeImage ? (
            <img
              src={activeImage}
              alt={`${product.brandName} ${product.title}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 text-center bg-[#F3EFE9]">
              <span className="font-display text-base sm:text-lg text-[#6B6258]">{product.brandName}</span>
              <span className="text-xs text-[#6B6258] mt-1">{product.title}</span>
            </div>
          )}
        </Link>

        {/* Single quiet text tag when applicable (No badge spam) */}
        {product.stock <= 0 ? (
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-[#1C1917] text-white text-[10px] sm:text-[11px] tracking-wider uppercase px-2 py-0.5 sm:px-2.5 sm:py-1">
            Out of Stock
          </span>
        ) : product.discountPercent && product.discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-[#7F1D1D] text-white text-[10px] sm:text-[11px] tracking-wider uppercase px-2 py-0.5 sm:px-2.5 sm:py-1 tabular-nums">
            -{product.discountPercent}%
          </span>
        ) : null}

        {/* Wishlist & Quick View Controls */}
        <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 flex flex-col gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 bg-white/90 hover:bg-white border border-[#E6DFD5] flex items-center justify-center text-[#1C1917] transition-boutique cursor-pointer"
          >
            <Heart
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wishlisted ? 'fill-[#7F1D1D] text-[#7F1D1D]' : ''}`}
            />
          </button>
          <button
            type="button"
            aria-label="Quick view product"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 bg-white/90 hover:bg-white border border-[#E6DFD5] flex items-center justify-center text-[#1C1917] transition-boutique cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Product Metadata */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-2.5 sm:gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-wider text-[#6B6258]">
            <Link
              to={`/brands/${product.brandId}`}
              className="hover:text-[#B08D57] transition-boutique truncate"
            >
              {product.brandName}
            </Link>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.pieceType}</span>
          </div>
          <Link
            to={`/product/${product.id}`}
            className="block mt-1 text-[13px] sm:text-[15px] leading-snug font-medium text-[#1C1917] hover:text-[#B08D57] transition-boutique line-clamp-2"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 pt-2 border-t border-[#F3EFE9]">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="text-sm sm:text-[15px] font-semibold text-[#1C1917]">
              AED {product.priceAed.toLocaleString()}
            </span>
            {product.originalPriceAed && product.originalPriceAed > product.priceAed && (
              <span className="text-[11px] sm:text-xs text-[#6B6258] line-through">
                AED {product.originalPriceAed.toLocaleString()}
              </span>
            )}
          </div>
          <Link
            to={`/product/${product.id}`}
            className="text-[11px] sm:text-xs font-medium text-[#1C1917] hover:text-[#B08D57] underline-offset-4 hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            View Product
          </Link>
        </div>
      </div>
    </article>
  );
}
