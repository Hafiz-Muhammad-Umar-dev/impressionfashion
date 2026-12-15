import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { UAE_EMIRATES } from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import { Order, UaeEmirate } from '../types';

// Agar request atak jaye to button hamesha "Submitting..." par na reh jaye
const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            'Order request timed out. Please check your internet connection and try again.'
          )
        ),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });

export function CheckoutPage() {
  const {
    authReady,
    user,
    customerProfile,
    signInWithGoogle,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    siteContent,
    calculateDeliveryFee,
    placeCodOrder,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [emirate, setEmirate] = useState<UaeEmirate>('Dubai');
  const [area, setArea] = useState('');
  const [building, setBuilding] = useState('');
  const [street, setStreet] = useState('');
  const [apartment, setApartment] = useState('');
  const [addressNotes, setAddressNotes] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  const [deliveryMethod, setDeliveryMethod] = useState<
    'Standard UAE Delivery' | 'Express UAE Delivery'
  >('Standard UAE Delivery');

  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const prefilledRef = useRef(false);
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [formError, setFormError] = useState('');

  // Profile se sirf EK baar prefill karo (pehle "area" dependency ki wajah se baar baar overwrite hota tha)
  useEffect(() => {
    if (customerProfile) {
      setCustomerName((prev) => prev || customerProfile.fullName || user?.displayName || '');
      setEmail((prev) => prev || customerProfile.email || user?.email || '');
      setPhone((prev) => prev || customerProfile.phone || '');

      if (!prefilledRef.current) {
        const defAddr = customerProfile.savedAddresses?.[0];
        if (defAddr) {
          setEmirate(defAddr.emirate);
          setArea(defAddr.area || '');
          setBuilding(defAddr.building || '');
          setStreet(defAddr.street || '');
          setApartment(defAddr.apartment || '');
          setAddressNotes(defAddr.addressNotes || '');
        }
        prefilledRef.current = true;
      }
    } else if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [customerProfile, user]);

  // Error aane par us tak scroll karo taake user ko nazar aaye
  useEffect(() => {
    if (formError && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [formError]);

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E6DFD5] p-8 sm:p-10">
          <div className="text-center border-b border-[#E6DFD5] pb-8 mb-8">
            <p className="font-display text-2xl tracking-[0.22em] text-[#1C1917] mb-4">
              IMPRESSION
            </p>
            <CheckCircle2 className="w-12 h-12 text-[#1B4332] mx-auto mb-3" />
            <h1 className="font-display text-4xl text-[#1C1917]">
              Thank You — Order Confirmed
            </h1>
            <p className="text-sm text-[#6B6258] mt-2">
              Your Cash on Delivery order has been saved and queued for UAE dispatch.
            </p>
            <div className="mt-5 inline-block bg-[#FAF8F5] border border-[#E6DFD5] px-5 py-2.5">
              <span className="text-xs uppercase tracking-wider text-[#6B6258] mr-2">
                Order Number:
              </span>
              <span className="font-mono text-sm font-semibold text-[#1C1917]">
                {confirmedOrder.orderNumber}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm mb-8">
            <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-4 space-y-1">
              <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
                Delivery Address
              </p>
              <p className="font-semibold text-[#1C1917]">{confirmedOrder.customerName}</p>
              <p className="text-[#6B6258]">
                {confirmedOrder.apartment ? `${confirmedOrder.apartment}, ` : ''}
                {confirmedOrder.building}, {confirmedOrder.street}
              </p>
              <p className="text-[#6B6258]">
                {confirmedOrder.area}, {confirmedOrder.emirate}
              </p>
              <p className="text-[#6B6258]">{confirmedOrder.phone}</p>
            </div>

            <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-4 space-y-1.5">
              <p className="text-xs uppercase tracking-wider text-[#6B6258] mb-2">
                Payment &amp; Shipping
              </p>
              <p className="text-[#1C1917]">
                <span className="text-[#6B6258]">Method:</span> {confirmedOrder.paymentMethod}
              </p>
              <p className="text-[#1C1917]">
                <span className="text-[#6B6258]">Shipping:</span> {confirmedOrder.deliveryMethod}
              </p>
              <p className="text-[#1C1917] font-semibold tabular-nums pt-1">
                Amount Due on Delivery: AED {confirmedOrder.totalAed.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="border-t border-[#E6DFD5] pt-6 space-y-3 mb-8">
            <h2 className="text-xs uppercase tracking-widest text-[#6B6258]">
              Ordered Ensembles
            </h2>
            {confirmedOrder.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm py-1.5">
                <div>
                  <p className="font-medium text-[#1C1917]">
                    {item.brandName} — {item.title}
                  </p>
                  <p className="text-xs text-[#6B6258]">
                    {item.selectedVariant} × {item.quantity}
                  </p>
                </div>
                <span className="tabular-nums font-medium">
                  AED {item.lineTotalAed.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              to={`/track-order?order=${encodeURIComponent(confirmedOrder.orderNumber)}&email=${encodeURIComponent(confirmedOrder.email)}`}
              className="px-7 py-3.5 bg-[#1C1917] text-white text-xs font-semibold uppercase tracking-widest hover:bg-[#332E2A]"
            >
              Track My Order
            </Link>
            <Link
              to="/shop"
              className="px-7 py-3.5 border border-[#1C1917] text-[#1C1917] text-xs font-semibold uppercase tracking-widest hover:bg-[#F3EFE9]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h1 className="font-display text-4xl text-[#1C1917] mb-3">
          Your Bag is Empty
        </h1>
        <p className="text-sm text-[#6B6258] mb-6">
          Add garments to your shopping bag before proceeding to UAE checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
        >
          Browse Ensembles
        </Link>
      </div>
    );
  }

  const emirateRate = siteContent.emirateRates[emirate];
  const discountedSubtotal = Math.max(0, cartSubtotal - couponDiscount);
  const standardFee = calculateDeliveryFee(emirate, 'Standard UAE Delivery', discountedSubtotal);
  const expressFee = calculateDeliveryFee(emirate, 'Express UAE Delivery', discountedSubtotal);
  const activeFee = deliveryMethod === 'Express UAE Delivery' ? expressFee : standardFee;
  const finalTotal = discountedSubtotal + activeFee;

  const handleSignIn = async () => {
    setFormError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google sign-in failed:', err);
      const msg =
        'Google sign-in failed or the popup was blocked. Please allow popups for this site and try again.';
      setFormError(msg);
      showToast(msg, 'error');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setFormError('');

    if (!user) {
      setFormError('Please sign in with Google to place your order securely.');
      return;
    }

    const cleanName = customerName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanArea = area.trim();
    const cleanBuilding = building.trim();
    const cleanStreet = street.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!/^[0-9+\-\s()]{7,24}$/.test(cleanPhone)) {
      setFormError('Please enter a valid UAE mobile number (e.g. 050 123 4567).');
      return;
    }
    if (!cleanArea || !cleanBuilding || !cleanStreet) {
      setFormError('Please complete your Emirate, area, building/villa, and street.');
      return;
    }
    if (!acceptedPolicies) {
      setFormError('Please accept the Terms and Conditions and Privacy Policy (checkbox above the button).');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const created = await withTimeout(
        placeCodOrder({
          customerName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          emirate,
          area: cleanArea,
          building: cleanBuilding,
          street: cleanStreet,
          apartment: apartment.trim(),
          addressNotes: addressNotes.trim(),
          deliveryInstructions: deliveryInstructions.trim(),
          deliveryMethod,
          saveAddressToProfile: saveAddress,
        }),
        30000
      );
      setConfirmedOrder(created);
      showToast(`Order ${created.orderNumber} placed successfully`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('placeCodOrder failed:', err);
      let msg = err instanceof Error ? err.message : 'Unable to submit order.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed.error) {
          msg = `Order submission error: ${parsed.error}`;
        }
      } catch {
        // not json
      }
      if (/permission|insufficient/i.test(msg)) {
        msg = `${msg} (Firestore rules is order ko allow nahi kar rahe — rules check karo.)`;
      }
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <div className="border-b border-[#E6DFD5] pb-5 mb-8 flex items-center justify-between">
        <div>
          <p className="font-display text-xl tracking-[0.2em] text-[#B08D57]">
            IMPRESSION
          </p>
          <h1 className="font-display text-4xl text-[#1C1917]">UAE Checkout</h1>
        </div>
        <Link to="/cart" className="text-xs uppercase tracking-wider text-[#6B6258] hover:text-[#1C1917]">
          ← Return to Bag
        </Link>
      </div>

      {/* Sign In Gate */}
      {authReady && !user && (
        <div className="bg-white border border-[#B08D57] p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-[#1C1917]">
              Sign In to Complete Your Order
            </h2>
            <p className="text-sm text-[#6B6258] mt-1">
              Verify your account with Google Sign-In so your order receipt, tracking updates, and UAE addresses stay protected. Your bag is preserved.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignIn}
            className="px-6 py-3 bg-[#1C1917] text-white text-xs font-semibold uppercase tracking-widest whitespace-nowrap cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      )}

      {/* noValidate: browser ka silent tooltip validation band, hamare visible errors use honge */}
      <form
        onSubmit={handlePlaceOrder}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-8">
          {/* Saved Addresses Quick Selector */}
          {customerProfile?.savedAddresses && customerProfile.savedAddresses.length > 0 && (
            <div className="bg-white border border-[#E6DFD5] p-6">
              <p className="text-xs uppercase tracking-widest text-[#6B6258] mb-3">
                Saved UAE Addresses
              </p>
              <div className="flex flex-wrap gap-2">
                {customerProfile.savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.fullName);
                      setPhone(addr.phone);
                      setEmirate(addr.emirate);
                      setArea(addr.area);
                      setBuilding(addr.building);
                      setStreet(addr.street);
                      setApartment(addr.apartment || '');
                      setAddressNotes(addr.addressNotes || '');
                    }}
                    className="px-3.5 py-2 border border-[#E6DFD5] bg-[#FAF8F5] hover:border-[#1C1917] text-xs cursor-pointer"
                  >
                    {addr.label} ({addr.emirate})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 1: Customer Details */}
          <section className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
              Step 1 · Customer Details
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  UAE Mobile Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="050 123 4567"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
            </div>
          </section>

          {/* STEP 2: Delivery Address */}
          <section className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
              Step 2 · UAE Delivery Address
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Emirate *
                </label>
                <select
                  value={emirate}
                  onChange={(e) => setEmirate(e.target.value as UaeEmirate)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  {UAE_EMIRATES.map((em) => (
                    <option key={em} value={em}>
                      {em}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Area / Community *
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Jumeirah, Al Khalidiya, Al Majaz"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Building or Villa Name *
                </label>
                <input
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Street Name / Number *
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Apartment / Villa Number
                </label>
                <input
                  type="text"
                  value={apartment}
                  onChange={(e) => setApartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Nearest Landmark / Additional Details
                </label>
                <input
                  type="text"
                  value={addressNotes}
                  onChange={(e) => setAddressNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                  Delivery Instructions
                </label>
                <input
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Call on arrival, leave with building concierge, preferred time window..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-[#6B6258] pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-[#1C1917]"
                />
                <span>Save this delivery address to my IMPRESSION profile</span>
              </label>
            )}
          </section>

          {/* STEP 3: Delivery Method */}
          <section className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
              Step 3 · Delivery Method ({emirate})
            </p>
            <div className="space-y-3">
              <label
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer ${
                  deliveryMethod === 'Standard UAE Delivery'
                    ? 'border-[#1C1917] bg-[#FAF8F5]'
                    : 'border-[#E6DFD5]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === 'Standard UAE Delivery'}
                    onChange={() => setDeliveryMethod('Standard UAE Delivery')}
                    className="mt-1 accent-[#1C1917]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      Standard UAE Delivery
                    </p>
                    <p className="text-xs text-[#6B6258] mt-0.5">
                      Estimated {emirateRate?.estimatedStandard || '1-3 business days'} · Complimentary over AED{' '}
                      {emirateRate?.freeThresholdAed || 450}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {standardFee === 0 ? 'Free' : `AED ${standardFee}`}
                </span>
              </label>

              <label
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer ${
                  deliveryMethod === 'Express UAE Delivery'
                    ? 'border-[#1C1917] bg-[#FAF8F5]'
                    : 'border-[#E6DFD5]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === 'Express UAE Delivery'}
                    onChange={() => setDeliveryMethod('Express UAE Delivery')}
                    className="mt-1 accent-[#1C1917]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      Express UAE Delivery
                    </p>
                    <p className="text-xs text-[#6B6258] mt-0.5">
                      Priority courier · Estimated{' '}
                      {emirateRate?.estimatedExpress || 'Next business day'}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  AED {expressFee}
                </span>
              </label>
            </div>
          </section>

          {/* STEP 4: Payment Method */}
          <section className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
              Step 4 · Payment Method
            </p>
            <div className="border border-[#1C1917] bg-[#FAF8F5] p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <input type="radio" checked readOnly className="mt-1 accent-[#1C1917]" />
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    Cash on Delivery (COD) — AED
                  </p>
                  <p className="text-xs text-[#6B6258] mt-1 leading-relaxed">
                    Pay in cash (AED) upon receiving your sealed package at your doorstep anywhere in the United Arab Emirates.
                  </p>
                </div>
              </div>
              <Truck className="w-5 h-5 text-[#B08D57] shrink-0" />
            </div>
          </section>
        </div>

        {/* STEP 5: Sticky Order Review */}
        <aside className="lg:col-span-5 bg-white border border-[#E6DFD5] p-6 sm:p-8 lg:sticky lg:top-28 space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
            Step 5 · Order Review
          </p>
          <h2 className="font-display text-2xl text-[#1C1917] pb-3 border-b border-[#E6DFD5]">
            Your Ensembles ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#F3EFE9] pr-1">
            {cart.map((item) => (
              <div key={item.key} className="py-3 flex gap-3 items-center text-xs">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 object-cover bg-[#F3EFE9] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="uppercase text-[10px] tracking-wider text-[#6B6258]">
                    {item.brandName}
                  </p>
                  <p className="font-medium text-[#1C1917] truncate">{item.title}</p>
                  <p className="text-[#6B6258]">
                    {item.selectedVariant} × {item.quantity}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-[#1C1917]">
                  AED {(item.priceAed * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E6DFD5] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#6B6258]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#1C1917]">
                AED {cartSubtotal.toLocaleString()}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#1B4332]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="tabular-nums">-AED {couponDiscount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6B6258]">
              <span>{deliveryMethod}</span>
              <span className="tabular-nums text-[#1C1917]">
                {activeFee === 0 ? 'Complimentary' : `AED ${activeFee}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#1C1917] pt-3 border-t border-[#E6DFD5]">
              <span>Total Payable (COD)</span>
              <span className="tabular-nums">AED {finalTotal.toLocaleString()}</span>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#6B6258] pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedPolicies}
              onChange={(e) => setAcceptedPolicies(e.target.checked)}
              className="mt-0.5 accent-[#1C1917]"
            />
            <span>
              I agree to IMPRESSION&apos;s{' '}
              <Link to="/terms-conditions" className="underline text-[#1C1917]">
                Terms and Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy-policy" className="underline text-[#1C1917]">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {formError && (
            <p
              ref={errorRef}
              role="alert"
              className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] p-3"
            >
              {formError}
            </p>
          )}

          <button
            type={user ? 'submit' : 'button'}
            onClick={user ? undefined : handleSignIn}
            disabled={submitting}
            className="w-full py-4 bg-[#1C1917] text-white text-xs font-semibold tracking-widest uppercase hover:bg-[#332E2A] disabled:opacity-40 transition-boutique cursor-pointer flex items-center justify-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" />
            {submitting
              ? 'Submitting Order...'
              : user
              ? `Place Order · AED ${finalTotal.toLocaleString()}`
              : 'Sign In with Google to Place Order'}
          </button>

          <p className="text-[11px] text-[#6B6258] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B08D57]" />
            Verified Firestore order storage &amp; live inventory protection
          </p>
        </aside>
      </form>
    </div>
  );
}