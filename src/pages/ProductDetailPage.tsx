import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Share2,
  ShieldCheck,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    products,
    siteContent,
    addToCart,
    isWishlisted,
    toggleWishlist,
    openSizeGuide,
    recentlyViewedIds,
    recordProductView,
    showToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === id),
    [products, id]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [sizeError, setSizeError] = useState<string>('');
  const [addedConfirm, setAddedConfirm] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setSelectedSize('');
      setQuantity(1);
      setSizeError('');
      setAddedConfirm(false);
      recordProductView(product.id);
    }
  }, [product, recordProductView]);

  const moreFromBrand = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.brandId === product.brandId && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  const youMayAlsoLike = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          p.brandId !== product.brandId &&
          (p.category === product.category || p.fabric === product.fabric)
      )
      .slice(0, 4);
  }, [products, product]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewedIds
      .filter((rid) => rid !== product.id)
      .map((rid) => products.find((p) => p.id === rid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products, product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h1 className="font-display text-4xl text-[#1C1917] mb-3">
          Ensemble Not Found
        </h1>
        <p className="text-sm text-[#6B6258] mb-6">
          This piece may have been archived or moved. Explore our full collection instead.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
        >
          Shop All Women&apos;s Fashion
        </Link>
      </div>
    );
  }

  const isStitched = product.pieceType === 'Stitched';
  const wishlisted = isWishlisted(product.id);
  const currentImage = product.images[activeImageIdx] || product.images[0] || '';

  const handleAddToCart = (redirectToCheckout = false) => {
    if (isStitched && !selectedSize) {
      setSizeError('Please select a stitched size before continuing.');
      return;
    }
    setSizeError('');
    const variant = isStitched ? selectedSize : product.pieceType;
    const ok = addToCart(product, variant, quantity);
    if (ok) {
      setAddedConfirm(true);
      setTimeout(() => setAddedConfirm(false), 2500);
      if (redirectToCheckout) {
        navigate('/checkout');
      }
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.brandName} — ${product.title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Product link copied to clipboard', 'success');
    } catch {
      showToast('Share link ready in browser address bar', 'info');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex flex-wrap items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <Link to={`/brands/${product.brandId}`} className="hover:text-[#1C1917]">
          {product.brandName}
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium truncate max-w-xs">
          {product.title}
        </span>
      </nav>

      {/* Main Contiguous PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Gallery with Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[3/4] bg-[#F3EFE9] border border-[#E6DFD5] overflow-hidden cursor-zoom-in"
            onMouseEnter={() => setZoomed(true)}
            onMouseLeave={() => setZoomed(false)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onClick={() => setZoomed((prev) => !prev)}
          >
            <img
              src={currentImage}
              alt={`${product.brandName} ${product.title}`}
              referrerPolicy="no-referrer"
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: zoomed ? 'scale(1.65)' : 'scale(1)',
              }}
              className="w-full h-full object-cover transition-transform duration-200"
            />
            <span className="absolute bottom-3 right-3 bg-white/90 border border-[#E6DFD5] px-2.5 py-1 text-[11px] flex items-center gap-1.5 text-[#1C1917]">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? 'Zoomed' : 'Hover or Tap to Zoom'}
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] bg-[#F3EFE9] border overflow-hidden cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#1C1917] ring-1 ring-[#1C1917]'
                      : 'border-[#E6DFD5] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.title} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Module */}
        <div className="lg:col-span-5 bg-white border border-[#E6DFD5] p-6 sm:p-8 lg:sticky lg:top-28 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Link
                to={`/brands/${product.brandId}`}
                className="text-xs uppercase tracking-[0.2em] font-semibold text-[#B08D57] hover:underline"
              >
                {product.brandName}
              </Link>
              <span className="text-xs font-mono text-[#6B6258]">SKU: {product.sku}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl text-[#1C1917] mt-2 leading-tight">
              {product.title}
            </h1>

            {/* Pricing & Availability */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#1C1917]">
                AED {product.priceAed.toLocaleString()}
              </span>
              {product.originalPriceAed && product.originalPriceAed > product.priceAed && (
                <>
                  <span className="text-base text-[#6B6258] line-through">
                    AED {product.originalPriceAed.toLocaleString()}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-2 text-xs text-[#6B6258]">
              {product.stock > 0 ? (
                <span className="text-[#1B4332] font-medium">
                  In Stock · {product.stock} ready for UAE dispatch
                </span>
              ) : (
                <span className="text-[#7F1D1D] font-medium">Currently Out of Stock</span>
              )}
              {' · '}
              <span>{product.category}</span>
            </p>
          </div>

          {/* Description */}
          <p className="text-sm text-[#1C1917] leading-relaxed border-t border-[#F3EFE9] pt-4">
            {product.description}
          </p>

          {/* Stitched Size Selector OR Unstitched Pack Details */}
          {isStitched ? (
            <div className="border-t border-[#F3EFE9] pt-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#1C1917]">
                  Select Size *
                </span>
                <button
                  type="button"
                  onClick={() => openSizeGuide(product.brandId)}
                  className="text-xs text-[#B08D57] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  {product.brandName} Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSelectedSize(sz);
                      setSizeError('');
                    }}
                    className={`min-w-[48px] px-4 py-2.5 text-xs font-medium border transition-boutique cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#1C1917] border-[#E6DFD5] hover:border-[#1C1917]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p className="text-xs text-[#7F1D1D] mt-2 font-medium">{sizeError}</p>
              )}
            </div>
          ) : (
            <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#1C1917] uppercase tracking-wider">
                {product.pieceType} Pack Specifications
              </p>
              <p className="text-[#6B6258] leading-relaxed">
                {product.unstitchedDetails ||
                  'Complete unstitched Pakistani fabric set ready for bespoke tailoring.'}
              </p>
            </div>
          )}

          {/* Quantity & Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#E6DFD5] h-12">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                  }
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => handleAddToCart(false)}
                className="flex-1 h-12 bg-[#1C1917] text-white text-xs font-semibold tracking-widest uppercase hover:bg-[#332E2A] disabled:opacity-40 transition-boutique cursor-pointer flex items-center justify-center gap-2"
              >
                {addedConfirm ? (
                  <>
                    <Check className="w-4 h-4" /> Added to Bag
                  </>
                ) : product.stock > 0 ? (
                  'Add to Cart'
                ) : (
                  'Out of Stock'
                )}
              </button>

              <button
                type="button"
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(product.id)}
                className="w-12 h-12 border border-[#E6DFD5] hover:border-[#1C1917] flex items-center justify-center cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${
                    wishlisted ? 'fill-[#7F1D1D] text-[#7F1D1D]' : 'text-[#1C1917]'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => handleAddToCart(true)}
                className="py-3 border border-[#1C1917] text-[#1C1917] text-xs font-semibold tracking-widest uppercase hover:bg-[#F3EFE9] disabled:opacity-40 cursor-pointer"
              >
                Buy Now
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="py-3 border border-[#E6DFD5] text-[#6B6258] text-xs font-medium tracking-widest uppercase hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Product
              </button>
            </div>
          </div>

          {/* Detailed Specifications */}
          <div className="border-t border-[#E6DFD5] pt-5 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
              <div>
                <span className="text-[#6B6258] block">Fabric</span>
                <span className="font-medium text-[#1C1917]">{product.fabric}</span>
              </div>
              <div>
                <span className="text-[#6B6258] block">Colour</span>
                <span className="font-medium text-[#1C1917]">
                  {product.colors.join(', ') || product.color}
                </span>
              </div>
              {product.measurements?.shirtLength && (
                <div>
                  <span className="text-[#6B6258] block">Shirt Length</span>
                  <span className="font-medium text-[#1C1917]">
                    {product.measurements.shirtLength}
                  </span>
                </div>
              )}
              {product.measurements?.trouserLength && (
                <div>
                  <span className="text-[#6B6258] block">Trouser Length</span>
                  <span className="font-medium text-[#1C1917]">
                    {product.measurements.trouserLength}
                  </span>
                </div>
              )}
              {product.measurements?.dupattaLength && (
                <div>
                  <span className="text-[#6B6258] block">Dupatta / Shawl</span>
                  <span className="font-medium text-[#1C1917]">
                    {product.measurements.dupattaLength}
                  </span>
                </div>
              )}
              {product.measurements?.fabricWidth && (
                <div className="col-span-2">
                  <span className="text-[#6B6258] block">Cut &amp; Sizing</span>
                  <span className="font-medium text-[#1C1917]">
                    {product.measurements.fabricWidth}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#F3EFE9] space-y-2.5 text-[#6B6258]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#B08D57] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1C1917]">Care:</strong>{' '}
                  {product.careInstructions}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#B08D57] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1C1917]">UAE Delivery:</strong>{' '}
                  {siteContent.deliveryPolicy}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#B08D57] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1C1917]">Returns &amp; Exchanges:</strong>{' '}
                  {siteContent.returnPolicy}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* More From This Brand */}
      {moreFromBrand.length > 0 && (
        <section className="pt-16 border-t border-[#E6DFD5] mt-16">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
                {product.brandName}
              </p>
              <h2 className="font-display text-3xl text-[#1C1917]">
                More From {product.brandName}
              </h2>
            </div>
            <Link
              to={`/brands/${product.brandId}`}
              className="text-xs uppercase tracking-widest hover:text-[#B08D57]"
            >
              View Brand Boutique →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {moreFromBrand.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* You May Also Like */}
      {youMayAlsoLike.length > 0 && (
        <section className="pt-14">
          <h2 className="font-display text-3xl text-[#1C1917] mb-6">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {youMayAlsoLike.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="pt-14">
          <h2 className="font-display text-3xl text-[#1C1917] mb-6">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
