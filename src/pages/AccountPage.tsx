import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, MapPin, Package, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { UAE_EMIRATES } from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import { SavedAddress, UaeEmirate } from '../types';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'wishlist';

export function AccountPage() {
  const {
    authReady,
    user,
    isAdmin,
    customerProfile,
    signInWithGoogle,
    signOut,
    updateCustomerProfile,
    saveCustomerAddress,
    removeCustomerAddress,
    customerOrders,
    ordersLoading,
    requestCustomerOrderAction,
    products,
    wishlistIds,
    toggleWishlist,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [fullName, setFullName] = useState(customerProfile?.fullName || '');
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrEmirate, setAddrEmirate] = useState<UaeEmirate>('Dubai');
  const [addrArea, setAddrArea] = useState('');
  const [addrBuilding, setAddrBuilding] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrApartment, setAddrApartment] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  React.useEffect(() => {
    if (customerProfile) {
      setFullName(customerProfile.fullName || '');
      setPhone(customerProfile.phone || '');
      setAddrName(customerProfile.fullName || '');
      setAddrPhone(customerProfile.phone || '');
    }
  }, [customerProfile]);

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center text-sm text-[#6B6258]">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E6DFD5] p-8 sm:p-10 text-center">
          <p className="font-display text-2xl tracking-[0.22em] text-[#1C1917] mb-3">
            IMPRESSION
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#1C1917]">
            Customer Account
          </h1>
          <p className="text-sm text-[#6B6258] leading-relaxed mt-3 mb-8">
            Sign in securely with your Google Account to manage your UAE delivery addresses, view order details and tracking updates, and sync your wishlist across devices.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3.5 px-6 bg-[#1C1917] text-white text-xs font-semibold tracking-widest uppercase hover:bg-[#332E2A] transition-boutique cursor-pointer"
          >
            Continue with Google
          </button>
          <div className="mt-6 pt-6 border-t border-[#F3EFE9] text-xs text-[#6B6258] space-y-1.5">
            <p>No separate password to remember — protected by Google Authentication.</p>
            <p>
              Looking to check an order?{' '}
              <Link to="/track-order" className="text-[#1C1917] underline underline-offset-4">
                Track My Order
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateCustomerProfile({ fullName, phone });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrArea.trim() || !addrBuilding.trim() || !addrStreet.trim()) {
      showToast('Please complete area, building, and street details.', 'error');
      return;
    }
    setSavingAddr(true);
    try {
      const newAddr: SavedAddress = {
        id: `addr-${Date.now()}`,
        label: addrLabel.trim() || 'UAE Address',
        fullName: addrName.trim() || fullName,
        phone: addrPhone.trim() || phone,
        emirate: addrEmirate,
        area: addrArea.trim(),
        building: addrBuilding.trim(),
        street: addrStreet.trim(),
        apartment: addrApartment.trim(),
      };
      await saveCustomerAddress(newAddr);
      setAddrArea('');
      setAddrBuilding('');
      setAddrStreet('');
      setAddrApartment('');
    } finally {
      setSavingAddr(false);
    }
  };

  const savedWishlistProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <div className="border-b border-[#E6DFD5] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
            My Account
          </p>
          <h1 className="font-display text-4xl text-[#1C1917]">
            Welcome, {customerProfile?.fullName || user.displayName}
          </h1>
          <p className="text-xs text-[#6B6258] mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#B08D57] text-[#1C1917] text-xs font-semibold uppercase tracking-wider"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E6DFD5] text-xs uppercase tracking-wider hover:border-[#1C1917] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3">
          <div className="bg-white border border-[#E6DFD5] divide-y divide-[#F3EFE9]">
            {[
              { id: 'profile', label: 'My Profile', icon: UserIcon },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
              { id: 'orders', label: `My Orders (${customerOrders.length})`, icon: Package },
              { id: 'wishlist', label: `My Wishlist (${savedWishlistProducts.length})`, icon: UserIcon },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AccountTab)}
                className={`w-full px-5 py-4 text-left text-xs uppercase tracking-wider font-medium flex items-center justify-between cursor-pointer transition-boutique ${
                  activeTab === tab.id
                    ? 'bg-[#1C1917] text-white'
                    : 'text-[#1C1917] hover:bg-[#FAF8F5]'
                }`}
              >
                <span>{tab.label}</span>
                <span>→</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="bg-white border border-[#E6DFD5] p-6 sm:p-8">
              <h2 className="font-display text-2xl text-[#1C1917] mb-5">
                Personal Information
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                    Verified Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email || ''}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3EFE9] border border-[#E6DFD5] text-[#6B6258]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1.5">
                    UAE Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 050 123 4567"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest hover:bg-[#332E2A] cursor-pointer disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E6DFD5] p-6 sm:p-8">
                <h2 className="font-display text-2xl text-[#1C1917] mb-4">
                  Saved UAE Delivery Addresses
                </h2>
                {(customerProfile?.savedAddresses || []).length === 0 ? (
                  <p className="text-sm text-[#6B6258]">No saved addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(customerProfile?.savedAddresses || []).map((addr) => (
                      <div
                        key={addr.id}
                        className="border border-[#E6DFD5] p-4 flex flex-col justify-between gap-3 bg-[#FAF8F5]"
                      >
                        <div className="text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#1C1917] uppercase tracking-wider">
                              {addr.label}
                            </span>
                            <button
                              type="button"
                              aria-label="Delete address"
                              onClick={() => removeCustomerAddress(addr.id)}
                              className="text-[#6B6258] hover:text-[#7F1D1D] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-medium text-[#1C1917]">{addr.fullName}</p>
                          <p className="text-[#6B6258]">
                            {addr.apartment ? `${addr.apartment}, ` : ''}
                            {addr.building}, {addr.street}
                          </p>
                          <p className="text-[#6B6258]">
                            {addr.area}, {addr.emirate}
                          </p>
                          <p className="text-[#6B6258]">{addr.phone}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E6DFD5] p-6 sm:p-8">
                <h3 className="font-display text-xl text-[#1C1917] mb-4">
                  Add New UAE Address
                </h3>
                <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Address Label (e.g. Home, Office)"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <select
                    value={addrEmirate}
                    onChange={(e) => setAddrEmirate(e.target.value as UaeEmirate)}
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  >
                    {UAE_EMIRATES.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    placeholder="Recipient Full Name"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="UAE Mobile (e.g. 050 123 4567)"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="text"
                    required
                    value={addrArea}
                    onChange={(e) => setAddrArea(e.target.value)}
                    placeholder="Area / Community (e.g. Jumeirah, Al Nahda)"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="text"
                    required
                    value={addrBuilding}
                    onChange={(e) => setAddrBuilding(e.target.value)}
                    placeholder="Building or Villa Name"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Street Name / Number"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="text"
                    value={addrApartment}
                    onChange={(e) => setAddrApartment(e.target.value)}
                    placeholder="Apartment / Villa Number"
                    className="px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={savingAddr}
                      className="px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest cursor-pointer"
                    >
                      {savingAddr ? 'Saving...' : 'Save Address'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {ordersLoading ? (
                <div className="bg-white border border-[#E6DFD5] p-8 text-sm text-[#6B6258]">
                  Loading your orders...
                </div>
              ) : customerOrders.length === 0 ? (
                <div className="bg-white border border-[#E6DFD5] p-10 text-center">
                  <p className="font-display text-2xl text-[#1C1917] mb-2">
                    No Orders Placed Yet
                  </p>
                  <p className="text-sm text-[#6B6258] mb-5">
                    When you place an order with IMPRESSION, live tracking and receipts appear here.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-block px-6 py-3 bg-[#1C1917] text-white text-xs uppercase tracking-widest"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                customerOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E6DFD5] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F3EFE9]">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#1C1917]">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-[#6B6258] mt-0.5">
                          {order.emirate} · {order.deliveryMethod} · {order.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#B08D57]">
                          {order.status}
                        </span>
                        <p className="text-sm font-semibold text-[#1C1917] tabular-nums mt-0.5">
                          AED {order.totalAed.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.image}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-10 h-12 object-cover bg-[#F3EFE9] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-[#1C1917] truncate">
                                {item.brandName} — {item.title}
                              </p>
                              <p className="text-[#6B6258]">
                                {item.selectedVariant} × {item.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="tabular-nums font-medium text-[#1C1917]">
                            AED {item.lineTotalAed.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#F3EFE9] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <Link
                        to={`/track-order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.email)}`}
                        className="font-medium text-[#1C1917] hover:text-[#B08D57] underline underline-offset-4"
                      >
                        View Live Tracking Timeline →
                      </Link>
                      <div className="flex gap-3">
                        {order.status === 'Order Placed' && (
                          <button
                            type="button"
                            onClick={() =>
                              requestCustomerOrderAction(
                                order,
                                'Cancelled',
                                'Cancelled by customer prior to confirmation.'
                              )
                            }
                            className="text-[#7F1D1D] hover:underline cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        )}
                        {order.status === 'Delivered' && (
                          <button
                            type="button"
                            onClick={() =>
                              requestCustomerOrderAction(
                                order,
                                'Return Requested',
                                'Customer requested UAE 7-day return/exchange.'
                              )
                            }
                            className="text-[#1C1917] hover:underline cursor-pointer"
                          >
                            Request Return / Exchange
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="bg-white border border-[#E6DFD5] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl text-[#1C1917]">
                  Saved Wishlist ({savedWishlistProducts.length})
                </h2>
                <Link to="/wishlist" className="text-xs text-[#B08D57] hover:underline">
                  Open Full Wishlist →
                </Link>
              </div>
              {savedWishlistProducts.length === 0 ? (
                <p className="text-sm text-[#6B6258]">No saved products yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {savedWishlistProducts.map((p) => (
                    <div key={p.id} className="border border-[#E6DFD5] p-3 flex gap-3 items-center">
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-16 object-cover bg-[#F3EFE9] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] uppercase text-[#6B6258]">{p.brandName}</p>
                        <Link
                          to={`/product/${p.id}`}
                          className="text-xs font-medium text-[#1C1917] line-clamp-1 hover:text-[#B08D57]"
                        >
                          {p.title}
                        </Link>
                        <p className="text-xs font-semibold tabular-nums mt-0.5">
                          AED {p.priceAed.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        className="text-xs text-[#7F1D1D] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
