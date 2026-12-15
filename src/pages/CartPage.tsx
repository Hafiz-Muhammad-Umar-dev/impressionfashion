import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { UAE_EMIRATES } from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import { UaeEmirate } from '../types';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    updateCartQuantity,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    calculateDeliveryFee,
    products,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewEmirate, setPreviewEmirate] = useState<UaeEmirate>('Dubai');

  const discountedSubtotal = Math.max(0, cartSubtotal - couponDiscount);
  const estimatedDelivery =
    cart.length > 0
      ? calculateDeliveryFee(previewEmirate, 'Standard UAE Delivery', discountedSubtotal)
      : 0;
  const finalTotal = discountedSubtotal + estimatedDelivery;

  const hasOutOfStock = cart.some((item) => {
    const live = products.find((p) => p.id === item.productId);
    return !live || live.stock < item.quantity;
  });

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6258] mb-6 flex items-center gap-2 uppercase tracking-wider">
        <Link to="/" className="hover:text-[#1C1917]">
          IMPRESSION
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">Shopping Bag</span>
      </nav>

      <h1 className="font-display text-4xl sm:text-5xl text-[#1C1917] mb-8">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E6DFD5] p-12 text-center">
          <h2 className="font-display text-2xl text-[#1C1917] mb-2">
            Your Bag is Currently Empty
          </h2>
          <p className="text-sm text-[#6B6258] mb-6">
            Add garments from any Pakistani brand into a single unified UAE checkout.
          </p>
          <Link
            to="/shop"
            className="inline-block px-7 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items Table */}
          <div className="lg:col-span-8 bg-white border border-[#E6DFD5] divide-y divide-[#E6DFD5]">
            {cart.map((item) => {
              const liveProd = products.find((p) => p.id === item.productId);
              const stockIssue = !liveProd || liveProd.stock < item.quantity;

              return (
                <div
                  key={item.key}
                  className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                >
                  <Link
                    to={`/product/${item.productId}`}
                    className="w-24 h-32 bg-[#F3EFE9] shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-[#B08D57] font-semibold">
                      {item.brandName}
                    </p>
                    <Link
                      to={`/product/${item.productId}`}
                      className="text-base font-medium text-[#1C1917] hover:text-[#B08D57]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#6B6258] mt-1">
                      Variant: {item.selectedVariant} · SKU: {item.sku}
                    </p>
                    <p className="text-xs text-[#6B6258] mt-1 tabular-nums">
                      Unit Price: AED {item.priceAed.toLocaleString()}
                    </p>
                    {stockIssue && (
                      <p className="text-xs text-[#7F1D1D] font-medium mt-1">
                        Only {liveProd?.stock ?? 0} available in stock. Please adjust quantity.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-6 self-end sm:self-center">
                    <div className="flex items-center border border-[#E6DFD5]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE9] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[90px] tabular-nums">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        AED {(item.priceAed * item.quantity).toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => removeFromCart(item.key)}
                      className="text-[#6B6258] hover:text-[#7F1D1D] p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-4 bg-white border border-[#E6DFD5] p-6 space-y-5">
            <h2 className="font-display text-2xl text-[#1C1917] pb-3 border-b border-[#E6DFD5]">
              Order Summary
            </h2>

            {/* Promo Code */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="block text-xs uppercase tracking-wider text-[#6B6258]">
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="e.g. UAEWELCOME"
                  className="flex-1 px-3 py-2 text-xs uppercase bg-[#FAF8F5] border border-[#E6DFD5]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1C1917] text-white text-xs uppercase tracking-wider cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs bg-[#FAF8F5] border border-[#E6DFD5] px-3 py-2">
                  <span className="font-mono font-medium text-[#1B4332]">
                    {appliedCoupon.code} applied
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-[#7F1D1D] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
              {couponMsg && (
                <p
                  className={`text-xs ${
                    couponMsg.ok ? 'text-[#1B4332]' : 'text-[#7F1D1D]'
                  }`}
                >
                  {couponMsg.text}
                </p>
              )}
            </form>

            {/* Emirate Estimator */}
            <div>
              <label
                htmlFor="cart-emirate-select"
                className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5"
              >
                Estimate UAE Delivery
              </label>
              <select
                id="cart-emirate-select"
                value={previewEmirate}
                onChange={(e) => setPreviewEmirate(e.target.value as UaeEmirate)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E6DFD5]"
              >
                {UAE_EMIRATES.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#E6DFD5] pt-4">
              <div className="flex justify-between text-[#6B6258]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#1C1917]">
                  AED {cartSubtotal.toLocaleString()}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#1B4332]">
                  <span>Coupon Discount</span>
                  <span className="tabular-nums">-AED {couponDiscount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6B6258]">
                <span>Standard Delivery ({previewEmirate})</span>
                <span className="tabular-nums text-[#1C1917]">
                  {estimatedDelivery === 0 ? 'Complimentary' : `AED ${estimatedDelivery}`}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#1C1917] pt-3 border-t border-[#E6DFD5]">
                <span>Total (AED)</span>
                <span className="tabular-nums">AED {finalTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={hasOutOfStock}
                onClick={() => navigate('/checkout')}
                className="w-full py-3.5 bg-[#1C1917] text-white text-xs font-semibold tracking-widest uppercase hover:bg-[#332E2A] disabled:opacity-40 cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <Link
                to="/shop"
                className="block text-center py-2.5 border border-[#E6DFD5] text-xs uppercase tracking-widest text-[#1C1917] hover:border-[#1C1917]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
