import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function WishlistPage() {
  const {
    products,
    wishlistIds,
    toggleWishlist,
    addToCart,
    user,
    signInWithGoogle,
  } = useStore();

  const [chosenSizes, setChosenSizes] = useState<Record<string, string>>({});

  const savedProducts = useMemo(
    () =>
      wishlistIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [wishlistIds, products]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">Wishlist</span>
      </nav>

      <div className="border-b border-[#E6DFD5] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
            Saved Ensembles
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917]">
            My Wishlist ({savedProducts.length})
          </h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-5 py-2.5 border border-[#1C1917] text-xs uppercase tracking-widest hover:bg-[#1C1917] hover:text-white transition-boutique cursor-pointer self-start sm:self-auto"
          >
            Sign In with Google to Sync Wishlist
          </button>
        )}
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white border border-[#E6DFD5] p-12 text-center">
          <h2 className="font-display text-2xl text-[#1C1917] mb-2">
            Your Wishlist is Empty
          </h2>
          <p className="text-sm text-[#6B6258] mb-6">
            Save favorite ready-to-wear, unstitched, and formal pieces as you browse.
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => {
            const isStitched = product.pieceType === 'Stitched';
            const selectedSize =
              chosenSizes[product.id] ||
              (isStitched && product.sizes.length > 0
                ? product.sizes[0]
                : product.pieceType);

            return (
              <div
                key={product.id}
                className="bg-white border border-[#E6DFD5] flex flex-col justify-between"
              >
                <div>
                  <Link to={`/product/${product.id}`} className="block aspect-[3/4] bg-[#F3EFE9]">
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-4">
                    <p className="text-[11px] uppercase tracking-wider text-[#6B6258]">
                      {product.brandName} ·{' '}
                      {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </p>
                    <Link
                      to={`/product/${product.id}`}
                      className="block mt-1 text-sm font-medium text-[#1C1917] hover:text-[#B08D57]"
                    >
                      {product.title}
                    </Link>
                    <p className="text-sm font-semibold text-[#1C1917] mt-2 tabular-nums">
                      AED {product.priceAed.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 space-y-2.5">
                  {isStitched && product.sizes.length > 0 && (
                    <select
                      aria-label={`Select size for ${product.title}`}
                      value={selectedSize}
                      onChange={(e) =>
                        setChosenSizes((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6DFD5]"
                    >
                      {product.sizes.map((sz) => (
                        <option key={sz} value={sz}>
                          Size: {sz}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product, selectedSize, 1)}
                      className="flex-1 py-2.5 bg-[#1C1917] text-white text-xs uppercase tracking-wider hover:bg-[#332E2A] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      aria-label="Remove from wishlist"
                      onClick={() => toggleWishlist(product.id)}
                      className="px-3 py-2.5 border border-[#E6DFD5] hover:border-[#7F1D1D] text-[#6B6258] hover:text-[#7F1D1D] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
