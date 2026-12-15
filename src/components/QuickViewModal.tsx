import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Ruler, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    isWishlisted,
    toggleWishlist,
    openSizeGuide,
  } = useStore();
  const navigate = useNavigate();

  const [selectedSize, setSelectedSize] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(
        quickViewProduct.pieceType === 'Stitched' && quickViewProduct.sizes.length > 0
          ? quickViewProduct.sizes[0]
          : quickViewProduct.pieceType
      );
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const isStitched = quickViewProduct.pieceType === 'Stitched';
  const wishlisted = isWishlisted(quickViewProduct.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative bg-white border border-[#E6DFD5] max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl">
        <button
          type="button"
          aria-label="Close quick view"
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white border border-[#E6DFD5] flex items-center justify-center text-[#1C1917] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-[#F3EFE9] aspect-[3/4]">
          <img
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#B08D57]">
              {quickViewProduct.brandName} · {quickViewProduct.category}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[#1C1917] mt-1">
              {quickViewProduct.title}
            </h2>
            <p className="text-xs text-[#6B6258] font-mono mt-1">
              SKU: {quickViewProduct.sku}
            </p>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-xl font-semibold text-[#1C1917]">
                AED {quickViewProduct.priceAed.toLocaleString()}
              </span>
              {quickViewProduct.originalPriceAed &&
                quickViewProduct.originalPriceAed > quickViewProduct.priceAed && (
                  <span className="text-sm text-[#6B6258] line-through">
                    AED {quickViewProduct.originalPriceAed.toLocaleString()}
                  </span>
                )}
            </div>

            <p className="text-sm text-[#6B6258] leading-relaxed mt-4">
              {quickViewProduct.description}
            </p>

            <div className="mt-4 text-xs text-[#1C1917] space-y-1">
              <p>
                <span className="text-[#6B6258]">Fabric:</span> {quickViewProduct.fabric}
              </p>
              <p>
                <span className="text-[#6B6258]">Format:</span> {quickViewProduct.pieceType}
              </p>
              <p>
                <span className="text-[#6B6258]">Availability:</span>{' '}
                {quickViewProduct.stock > 0
                  ? `In Stock (${quickViewProduct.stock} available)`
                  : 'Out of Stock'}
              </p>
            </div>

            {isStitched ? (
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-wider font-medium">
                    Select Size
                  </span>
                  <button
                    type="button"
                    onClick={() => openSizeGuide(quickViewProduct.brandId)}
                    className="text-xs text-[#B08D57] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-boutique cursor-pointer ${
                        selectedSize === sz
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-white text-[#1C1917] border-[#E6DFD5] hover:border-[#1C1917]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-5 p-3 bg-[#FAF8F5] border border-[#E6DFD5] text-xs text-[#6B6258]">
                <p className="font-medium text-[#1C1917] mb-1">
                  {quickViewProduct.pieceType} Fabric Pack
                </p>
                <p>{quickViewProduct.unstitchedDetails}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E6DFD5]">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={quickViewProduct.stock <= 0}
                onClick={() => {
                  const ok = addToCart(quickViewProduct, selectedSize, 1);
                  if (ok) setQuickViewProduct(null);
                }}
                className="flex-1 py-3 px-5 bg-[#1C1917] text-white text-xs tracking-widest uppercase hover:bg-[#332E2A] disabled:opacity-40 cursor-pointer"
              >
                {quickViewProduct.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(quickViewProduct.id)}
                className="px-4 py-3 border border-[#E6DFD5] hover:border-[#1C1917] cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${wishlisted ? 'fill-[#7F1D1D] text-[#7F1D1D]' : ''}`}
                />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const ok = addToCart(quickViewProduct, selectedSize, 1);
                if (ok) {
                  setQuickViewProduct(null);
                  navigate('/checkout');
                }
              }}
              disabled={quickViewProduct.stock <= 0}
              className="w-full py-2.5 border border-[#1C1917] text-[#1C1917] text-xs tracking-widest uppercase hover:bg-[#F3EFE9] disabled:opacity-40 cursor-pointer"
            >
              Buy Now
            </button>
            <Link
              to={`/product/${quickViewProduct.id}`}
              onClick={() => setQuickViewProduct(null)}
              className="block text-center text-xs text-[#6B6258] hover:text-[#1C1917] underline underline-offset-4 pt-1"
            >
              View Full Product Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
