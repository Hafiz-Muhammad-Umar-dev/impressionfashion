import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function MiniCartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    couponDiscount,
    miniCartOpen,
    setMiniCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  if (!miniCartOpen) return null;

  const estimatedTotal = Math.max(0, cartSubtotal - couponDiscount);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => setMiniCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-[#FAF8F5] h-full flex flex-col border-l border-[#E6DFD5] shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E6DFD5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1C1917]" />
            <h2 className="font-display text-2xl font-medium text-[#1C1917]">
              Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close shopping bag"
            onClick={() => setMiniCartOpen(false)}
            className="p-2 text-[#6B6258] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-2xl text-[#1C1917] mb-2">
                Your Shopping Bag is Empty
              </p>
              <p className="text-sm text-[#6B6258] mb-6">
                Explore thirty Pakistani fashion houses curated for the UAE.
              </p>
              <Link
                to="/shop"
                onClick={() => setMiniCartOpen(false)}
                className="inline-block px-6 py-3 bg-[#1C1917] text-white text-xs tracking-widest uppercase hover:bg-[#332E2A]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="bg-white border border-[#E6DFD5] p-3.5 flex gap-3.5"
              >
                <Link
                  to={`/product/${item.productId}`}
                  onClick={() => setMiniCartOpen(false)}
                  className="w-20 h-24 bg-[#F3EFE9] shrink-0 overflow-hidden"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] uppercase tracking-wider text-[#6B6258]">
                        {item.brandName}
                      </p>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeFromCart(item.key)}
                        className="text-[#6B6258] hover:text-[#7F1D1D] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Link
                      to={`/product/${item.productId}`}
                      onClick={() => setMiniCartOpen(false)}
                      className="text-sm font-medium text-[#1C1917] hover:text-[#B08D57] line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#6B6258] mt-0.5">
                      Variant: {item.selectedVariant}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-[#E6DFD5]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
                      AED {(item.priceAed * item.quantity).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E6DFD5] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6B6258]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#1C1917]">
                  AED {cartSubtotal.toLocaleString()}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#1B4332]">
                  <span>Promo Discount</span>
                  <span className="tabular-nums">-AED {couponDiscount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-[#1C1917] pt-2 border-t border-[#F3EFE9]">
                <span>Estimated Total</span>
                <span className="tabular-nums">AED {estimatedTotal.toLocaleString()}</span>
              </div>
              <p className="text-[11px] text-[#6B6258]">
                UAE delivery charges calculated by Emirate at checkout.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMiniCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 border border-[#1C1917] text-[#1C1917] text-xs font-medium tracking-widest uppercase hover:bg-[#F3EFE9] transition-boutique cursor-pointer"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setMiniCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 bg-[#1C1917] text-white text-xs font-medium tracking-widest uppercase hover:bg-[#332E2A] transition-boutique cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
