import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ALL_CATEGORIES,
  ALL_FABRICS,
  ALL_SIZES,
  STANDARD_SIZE_ROWS,
  STORE_IMAGES,
  UAE_EMIRATES,
} from '../data/catalogData';
import { useStore } from '../context/StoreContext';
import {
  Brand,
  Coupon,
  Order,
  OrderStatus,
  PieceType,
  Product,
  SiteContentConfig,
  UaeEmirate,
} from '../types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'brands'
  | 'orders'
  | 'customers'
  | 'promotions'
  | 'content';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refunded',
];

export function AdminDashboardPage() {
  const {
    authReady,
    user,
    isAdmin,
    signInWithGoogle,
    allProductsAdmin,
    allBrandsAdmin,
    siteContent,
    adminOrders,
    adminCustomers,
    adminCoupons,
    adminMessages,
    adminSubscriberCount,
    adminDataLoading,
    loadAdminDashboardData,
    syncBaselineCatalogToFirestore,
    upsertProduct,
    deleteProduct,
    upsertBrand,
    deleteBrand,
    adminUpdateOrderStatus,
    upsertCoupon,
    deleteCoupon,
    saveSiteContent,
    resolveContactMessage,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // Order management state
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Order Confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [courierName, setCourierName] = useState('');
  const [courierTracking, setCourierTracking] = useState('');

  // Product form state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodFormOpen, setProdFormOpen] = useState(false);

  // Brand form state
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [brandFormOpen, setBrandFormOpen] = useState(false);

  // Coupon form state
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('250');
  const [couponExpiry, setCouponExpiry] = useState('2027-12-31');
  const [couponLimit, setCouponLimit] = useState('200');
  const [couponDesc, setCouponDesc] = useState('');

  // Site Content state
  const [cmsDraft, setCmsDraft] = useState<SiteContentConfig>(siteContent);

  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [localAdminAuth, setLocalAdminAuth] = useState<boolean>(
    () => sessionStorage.getItem('impression_admin_auth') === 'true'
  );

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUsername.trim() === 'admin' && adminPassword === 'admin1122') {
      sessionStorage.setItem('impression_admin_auth', 'true');
      setLocalAdminAuth(true);
      showToast('Admin logged in successfully', 'success');
    } else {
      setAdminLoginError('Invalid username or password. (Use username: admin, password: admin1122)');
    }
  };

  const hasAdminAccess = isAdmin || localAdminAuth;

  useEffect(() => {
    setCmsDraft(siteContent);
  }, [siteContent]);

  useEffect(() => {
    if (hasAdminAccess) {
      loadAdminDashboardData();
    }
  }, [hasAdminAccess, loadAdminDashboardData]);

  const metrics = useMemo(() => {
    const total = adminOrders.length;
    const pending = adminOrders.filter((o) => o.status === 'Order Placed').length;
    const confirmed = adminOrders.filter((o) =>
      ['Order Confirmed', 'Processing', 'Packed'].includes(o.status)
    ).length;
    const dispatched = adminOrders.filter((o) =>
      ['Dispatched', 'Out for Delivery'].includes(o.status)
    ).length;
    const delivered = adminOrders.filter((o) => o.status === 'Delivered').length;
    const cancelled = adminOrders.filter((o) =>
      ['Cancelled', 'Returned', 'Refunded'].includes(o.status)
    ).length;
    const totalSales = adminOrders
      .filter((o) => !['Cancelled', 'Returned', 'Refunded'].includes(o.status))
      .reduce((acc, o) => acc + (o.totalAed || 0), 0);
    const lowStock = allProductsAdmin.filter((p) => p.stock <= 10);

    return { total, pending, confirmed, dispatched, delivered, cancelled, totalSales, lowStock };
  }, [adminOrders, allProductsAdmin]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return adminOrders;
    return adminOrders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
    );
  }, [adminOrders, orderSearch]);

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center text-sm text-[#6B6258]">
        Verifying administrator access...
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E6DFD5] p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57]">
            Restricted Area
          </p>
          <h1 className="font-display text-3xl text-[#1C1917]">
            IMPRESSION Admin Portal
          </h1>
          <p className="text-sm text-[#6B6258] leading-relaxed">
            Enter administrator credentials to manage inventory, orders, brands, and UAE shipping settings.
          </p>

          <form onSubmit={handleAdminLogin} className="space-y-4 text-left pt-2">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1">
                Username
              </label>
              <input
                type="text"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-4 py-2.5 bg-[#FAF8F5] border border-[#E6DFD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B6258] mb-1">
                Password
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-[#FAF8F5] border border-[#E6DFD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                required
              />
            </div>
            {adminLoginError && (
              <p className="text-xs text-red-600 font-medium">{adminLoginError}</p>
            )}
            <button
              type="submit"
              className="w-full py-3.5 bg-[#1C1917] text-white text-xs font-semibold uppercase tracking-widest hover:bg-[#332E2A] transition-boutique cursor-pointer"
            >
              Login to Admin Dashboard
            </button>
          </form>

          <div className="pt-4 border-t border-[#F3EFE9] flex items-center justify-between text-xs text-[#6B6258]">
            <span>Or sign in with authorized Google account</span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="text-[#1C1917] underline underline-offset-4 font-medium cursor-pointer"
            >
              Google Sign-In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const openNewProductForm = () => {
    setEditingProduct({
      id: `imp-${Date.now()}`,
      sku: `IMP-NEW-${Math.floor(100 + Math.random() * 900)}`,
      title: '',
      brandId: allBrandsAdmin[0]?.id || 'sapphire',
      brandName: allBrandsAdmin[0]?.name || 'Sapphire',
      category: 'Ready to Wear',
      collectionTags: ['New Arrivals'],
      fabric: 'Lawn',
      color: 'Ivory',
      colors: ['Ivory'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      pieceType: 'Stitched',
      careInstructions: 'Dry clean or gentle cold wash.',
      priceAed: 295,
      stock: 15,
      salesCount: 0,
      images: [STORE_IMAGES.luxuryPret],
      description: '',
      published: true,
      featured: false,
    });
    setProdFormOpen(true);
  };

  const openNewBrandForm = () => {
    setEditingBrand({
      id: `brand-${Date.now()}`,
      name: '',
      slug: '',
      tagline: '',
      description: '',
      originCity: 'Lahore',
      bannerImage: STORE_IMAGES.atelierBanner,
      featured: false,
      active: true,
      categories: ['Ready to Wear', 'Unstitched'],
      sizeGuide: {
        note: 'Standard tailored fit guide.',
        rows: STANDARD_SIZE_ROWS,
      },
    });
    setBrandFormOpen(true);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <div className="border-b border-[#E6DFD5] pb-6 mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B08D57] mb-1">
            Store Operations
          </p>
          <h1 className="font-display text-4xl text-[#1C1917]">
            IMPRESSION Admin Dashboard
          </h1>
          <p className="text-xs text-[#6B6258] mt-1">
            Signed in as {user?.email || 'Administrator (Credentials)'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={syncingCatalog}
            onClick={async () => {
              setSyncingCatalog(true);
              try {
                await syncBaselineCatalogToFirestore();
              } finally {
                setSyncingCatalog(false);
              }
            }}
            className="px-4 py-2.5 bg-[#B08D57] text-[#1C1917] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {syncingCatalog ? 'Syncing Cloud...' : 'Sync Catalog to Firestore'}
          </button>
          <button
            type="button"
            onClick={loadAdminDashboardData}
            className="px-4 py-2.5 border border-[#E6DFD5] bg-white text-xs uppercase tracking-wider cursor-pointer hover:border-[#1C1917]"
          >
            Refresh Data
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 border-b border-[#E6DFD5]">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'orders', label: `Orders (${adminOrders.length})` },
          { id: 'products', label: `Products (${allProductsAdmin.length})` },
          { id: 'brands', label: `Brands (${allBrandsAdmin.length})` },
          { id: 'customers', label: `Customers (${adminCustomers.length})` },
          { id: 'promotions', label: `Promotions (${adminCoupons.length})` },
          { id: 'content', label: 'Website Content & UAE Rates' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={`px-4 py-2.5 text-xs font-medium uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#1C1917] text-white'
                : 'bg-white border border-[#E6DFD5] text-[#1C1917] hover:border-[#1C1917]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {adminDataLoading && (
        <p className="text-xs text-[#6B6258] mb-4">Refreshing Firestore records...</p>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 tabular-nums">
            {[
              { label: 'Total Sales', value: `AED ${metrics.totalSales.toLocaleString()}` },
              { label: 'Total Orders', value: metrics.total },
              { label: 'Pending', value: metrics.pending },
              { label: 'Confirmed', value: metrics.confirmed },
              { label: 'Dispatched', value: metrics.dispatched },
              { label: 'Delivered', value: metrics.delivered },
              { label: 'Cancelled / Ret.', value: metrics.cancelled },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E6DFD5] p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#6B6258]">
                  {kpi.label}
                </p>
                <p className="font-display text-2xl font-semibold text-[#1C1917] mt-1">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Orders */}
            <div className="bg-white border border-[#E6DFD5] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl text-[#1C1917]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs text-[#B08D57] hover:underline cursor-pointer"
                >
                  Manage Orders →
                </button>
              </div>
              {adminOrders.length === 0 ? (
                <p className="text-sm text-[#6B6258]">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-[#F3EFE9] text-xs">
                  {adminOrders.slice(0, 6).map((ord) => (
                    <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono font-semibold text-[#1C1917]">
                          {ord.orderNumber}
                        </p>
                        <p className="text-[#6B6258]">
                          {ord.customerName} · {ord.emirate}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-semibold text-[#1C1917]">
                          AED {ord.totalAed.toLocaleString()}
                        </p>
                        <p className="text-[#B08D57]">{ord.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Low-Stock Alerts */}
            <div className="bg-white border border-[#E6DFD5] p-6">
              <h2 className="font-display text-2xl text-[#1C1917] mb-4">
                Low-Stock Ensembles ({metrics.lowStock.length})
              </h2>
              <div className="divide-y divide-[#F3EFE9] text-xs max-h-72 overflow-y-auto">
                {metrics.lowStock.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#1C1917]">{p.title}</p>
                      <p className="text-[#6B6258]">
                        {p.brandName} · {p.sku}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#7F1D1D] tabular-nums">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E6DFD5] p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by order number (IMP-...), customer name, or email..."
              className="flex-1 px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E6DFD5]"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#E6DFD5] divide-y divide-[#F3EFE9]">
              {filteredOrders.length === 0 ? (
                <p className="p-8 text-sm text-[#6B6258] text-center">
                  No orders matched your query.
                </p>
              ) : (
                filteredOrders.map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => {
                      setSelectedOrder(ord);
                      setNextStatus(ord.status);
                      setCourierName(ord.courierName || '');
                      setCourierTracking(ord.courierTrackingNumber || '');
                      setStatusNote('');
                    }}
                    className={`w-full p-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF8F5] cursor-pointer ${
                      selectedOrder?.id === ord.id ? 'bg-[#FAF8F5]' : ''
                    }`}
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#1C1917]">
                        {ord.orderNumber}
                      </p>
                      <p className="text-xs text-[#6B6258]">
                        {ord.customerName} · {ord.email} · {ord.emirate}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-xs font-semibold uppercase text-[#B08D57] block">
                        {ord.status}
                      </span>
                      <span className="text-sm font-semibold text-[#1C1917]">
                        AED {ord.totalAed.toLocaleString()}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E6DFD5] p-6">
              {!selectedOrder ? (
                <p className="text-sm text-[#6B6258]">
                  Select an order to inspect details, update fulfillment status, or record courier tracking.
                </p>
              ) : (
                <div className="space-y-5 text-xs">
                  <div className="border-b border-[#E6DFD5] pb-4">
                    <p className="font-mono text-lg font-semibold text-[#1C1917]">
                      {selectedOrder.orderNumber}
                    </p>
                    <p className="text-[#6B6258] mt-1">
                      {selectedOrder.customerName} · {selectedOrder.phone} ·{' '}
                      {selectedOrder.email}
                    </p>
                    <p className="text-[#6B6258] mt-1">
                      Address: {selectedOrder.apartment ? `${selectedOrder.apartment}, ` : ''}
                      {selectedOrder.building}, {selectedOrder.street}, {selectedOrder.area},{' '}
                      {selectedOrder.emirate}
                    </p>
                    {selectedOrder.deliveryInstructions && (
                      <p className="text-[#1C1917] mt-1">
                        Instructions: {selectedOrder.deliveryInstructions}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="uppercase tracking-wider text-[#6B6258] font-semibold">
                      Order Items
                    </p>
                    {selectedOrder.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {it.brandName} — {it.title} ({it.selectedVariant}) × {it.quantity}
                        </span>
                        <span className="tabular-nums font-medium">
                          AED {it.lineTotalAed}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#F3EFE9] flex justify-between font-semibold text-sm">
                      <span>Total (COD)</span>
                      <span className="tabular-nums">
                        AED {selectedOrder.totalAed.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await adminUpdateOrderStatus(
                        selectedOrder,
                        nextStatus,
                        statusNote,
                        courierName,
                        courierTracking
                      );
                      setSelectedOrder((prev) =>
                        prev ? { ...prev, status: nextStatus } : null
                      );
                    }}
                    className="space-y-3 pt-4 border-t border-[#E6DFD5]"
                  >
                    <label className="block uppercase tracking-wider text-[#6B6258] font-semibold">
                      Update Order Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="Courier Name (e.g. Aramex, Quiqup)"
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                    />
                    <input
                      type="text"
                      value={courierTracking}
                      onChange={(e) => setCourierTracking(e.target.value)}
                      placeholder="Real Courier Tracking Number (optional)"
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                    />
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Status update note for customer..."
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#1C1917] text-white uppercase tracking-widest font-semibold cursor-pointer"
                    >
                      Save Status Update
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-2xl text-[#1C1917]">
              Catalog Products ({allProductsAdmin.length})
            </h2>
            <button
              type="button"
              onClick={openNewProductForm}
              className="px-5 py-2.5 bg-[#1C1917] text-white text-xs uppercase tracking-widest cursor-pointer"
            >
              + Add Product
            </button>
          </div>

          {prodFormOpen && editingProduct && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const chosenBrand = allBrandsAdmin.find(
                  (b) => b.id === editingProduct.brandId
                );
                await upsertProduct({
                  ...editingProduct,
                  brandName: chosenBrand?.name || editingProduct.brandName,
                });
                showToast(`Product "${editingProduct.title}" added/saved successfully!`, 'success');
              }}
              className="bg-white border border-[#B08D57] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs"
            >
              <div className="sm:col-span-2 lg:col-span-3 flex justify-between items-center pb-2 border-b border-[#E6DFD5]">
                <h3 className="font-display text-2xl text-[#1C1917]">
                  Product Editor
                </h3>
                <button
                  type="button"
                  onClick={() => setProdFormOpen(false)}
                  className="text-[#6B6258] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.title}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, title: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.sku}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, sku: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Brand *</label>
                <select
                  value={editingProduct.brandId}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, brandId: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  {allBrandsAdmin.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Category *</label>
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Fabric *</label>
                <select
                  value={editingProduct.fabric}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, fabric: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  {ALL_FABRICS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Piece Format *</label>
                <select
                  value={editingProduct.pieceType}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      pieceType: e.target.value as PieceType,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  <option value="Stitched">Stitched</option>
                  <option value="Unstitched 1-Piece">Unstitched 1-Piece</option>
                  <option value="Unstitched 2-Piece">Unstitched 2-Piece</option>
                  <option value="Unstitched 3-Piece">Unstitched 3-Piece</option>
                </select>
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Selling Price (AED) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editingProduct.priceAed}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      priceAed: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">
                  Original Price (AED, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.originalPriceAed || ''}
                  onChange={(e) => {
                    const orig = e.target.value ? Number(e.target.value) : undefined;
                    const disc =
                      orig && orig > editingProduct.priceAed
                        ? Math.round(((orig - editingProduct.priceAed) / orig) * 100)
                        : 0;
                    setEditingProduct({
                      ...editingProduct,
                      originalPriceAed: orig,
                      discountPercent: disc,
                    });
                  }}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Stock Quantity *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingProduct.stock}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      stock: parseInt(e.target.value || '0', 10),
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Primary Colour</label>
                <input
                  type="text"
                  value={editingProduct.color}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      color: e.target.value,
                      colors: [e.target.value],
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#6B6258] mb-1">Primary Image (URL or Upload File)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingProduct.images[0] || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        images: [e.target.value, ...editingProduct.images.slice(1)].filter(Boolean),
                      })
                    }
                    placeholder="https://... or choose image file"
                    className="flex-1 px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (upEvt) => {
                          const res = upEvt.target?.result as string;
                          if (res) {
                            setEditingProduct({
                              ...editingProduct,
                              images: [res, ...editingProduct.images.slice(1)].filter(Boolean),
                            });
                            showToast('Image imported successfully', 'success');
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="block w-44 text-xs text-[#6B6258] file:mr-2 file:py-1.5 file:px-3 file:border file:border-[#E6DFD5] file:bg-white file:text-xs file:font-semibold file:text-[#1C1917] hover:file:bg-[#FAF8F5] cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4 pt-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.published}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        published: e.target.checked,
                      })
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.featured}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        featured: e.target.checked,
                      })
                    }
                  />
                  <span>Featured</span>
                </label>
              </div>
              {editingProduct.pieceType === 'Stitched' && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <span className="block text-[#6B6258] mb-1">Available Sizes</span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SIZES.map((sz) => {
                      const has = editingProduct.sizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setEditingProduct({
                              ...editingProduct,
                              sizes: has
                                ? editingProduct.sizes.filter((s) => s !== sz)
                                : [...editingProduct.sizes, sz],
                            })
                          }
                          className={`px-3 py-1 border cursor-pointer ${
                            has ? 'bg-[#1C1917] text-white' : 'bg-white'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[#6B6258] mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#6B6258] mb-1">Care Instructions</label>
                <input
                  type="text"
                  value={editingProduct.careInstructions || ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      careInstructions: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div>
                <label className="block text-[#6B6258] mb-1">Collection Tags (comma separated)</label>
                <input
                  type="text"
                  value={(editingProduct.collectionTags || []).join(', ')}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      collectionTags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#1C1917] text-white uppercase tracking-widest font-semibold cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E6DFD5] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E6DFD5] bg-[#FAF8F5] uppercase tracking-wider text-[#6B6258]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Brand</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE9]">
                {allProductsAdmin.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-medium text-[#1C1917]">{p.title}</td>
                    <td className="py-3 px-4">{p.brandName}</td>
                    <td className="py-3 px-4">{p.category}</td>
                    <td className="py-3 px-4">AED {p.priceAed.toLocaleString()}</td>
                    <td className="py-3 px-4">{p.stock}</td>
                    <td className="py-3 px-4">
                      {p.published ? 'Published' : 'Unpublished'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setProdFormOpen(true);
                        }}
                        className="text-[#1C1917] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          upsertProduct({ ...p, published: !p.published })
                        }
                        className="text-[#B08D57] hover:underline cursor-pointer"
                      >
                        {p.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p.id)}
                        className="text-[#7F1D1D] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BRANDS */}
      {activeTab === 'brands' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-2xl text-[#1C1917]">
              Pakistani Fashion Brands ({allBrandsAdmin.length})
            </h2>
            <button
              type="button"
              onClick={openNewBrandForm}
              className="px-5 py-2.5 bg-[#1C1917] text-white text-xs uppercase tracking-widest cursor-pointer"
            >
              + Add Brand
            </button>
          </div>

          {brandFormOpen && editingBrand && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const slug =
                  editingBrand.slug ||
                  editingBrand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                await upsertBrand({ ...editingBrand, id: slug, slug });
                setBrandFormOpen(false);
              }}
              className="bg-white border border-[#B08D57] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Brand Name"
                value={editingBrand.name}
                onChange={(e) =>
                  setEditingBrand({ ...editingBrand, name: e.target.value })
                }
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
              <input
                type="text"
                placeholder="Origin City (e.g. Lahore, Karachi)"
                value={editingBrand.originCity}
                onChange={(e) =>
                  setEditingBrand({ ...editingBrand, originCity: e.target.value })
                }
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
              <input
                type="text"
                placeholder="Tagline"
                value={editingBrand.tagline}
                onChange={(e) =>
                  setEditingBrand({ ...editingBrand, tagline: e.target.value })
                }
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5] sm:col-span-2"
              />
              <textarea
                rows={2}
                required
                placeholder="Brand Description"
                value={editingBrand.description}
                onChange={(e) =>
                  setEditingBrand({ ...editingBrand, description: e.target.value })
                }
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5] sm:col-span-2"
              />
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#6B6258] mb-1">Size Guide Note / Description</label>
                <input
                  type="text"
                  placeholder="e.g. Standard Sana Safinaz tailored silhouette chart."
                  value={editingBrand.sizeGuide?.note || ''}
                  onChange={(e) =>
                    setEditingBrand({
                      ...editingBrand,
                      sizeGuide: {
                        rows: editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS,
                        note: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
                />
              </div>
              <div className="sm:col-span-2 overflow-x-auto bg-[#FAF8F5] p-3 border border-[#E6DFD5]">
                <label className="block text-xs font-semibold text-[#1C1917] mb-2 uppercase tracking-wider">
                  Editable Size Chart (Inches)
                </label>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6DFD5]">
                      <th className="py-1 px-1 text-left">Size</th>
                      <th className="py-1 px-1 text-left">Chest</th>
                      <th className="py-1 px-1 text-left">Waist</th>
                      <th className="py-1 px-1 text-left">Hip</th>
                      <th className="py-1 px-1 text-left">Shoulder</th>
                      <th className="py-1 px-1 text-left">Shirt L</th>
                      <th className="py-1 px-1 text-left">Sleeve</th>
                      <th className="py-1 px-1 text-left">Trouser</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS).map((row, idx) => (
                      <tr key={idx} className="border-b border-[#F3EFE9] last:border-0">
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.size}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, size: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.chestIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, chestIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.waistIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, waistIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.hipIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, hipIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.shoulderIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, shoulderIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.shirtLengthIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, shirtLengthIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.sleeveLengthIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, sleeveLengthIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                        <td className="py-1 px-0.5">
                          <input
                            type="text"
                            value={row.trouserLengthIn}
                            onChange={(e) => {
                              const newRows = [...(editingBrand.sizeGuide?.rows || STANDARD_SIZE_ROWS)];
                              newRows[idx] = { ...row, trouserLengthIn: e.target.value };
                              setEditingBrand({
                                ...editingBrand,
                                sizeGuide: { note: editingBrand.sizeGuide?.note || '', rows: newRows },
                              });
                            }}
                            className="w-10 bg-transparent border-0 focus:ring-0 px-0.5"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingBrand.active}
                    onChange={(e) =>
                      setEditingBrand({ ...editingBrand, active: e.target.checked })
                    }
                  />
                  <span>Active</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingBrand.featured}
                    onChange={(e) =>
                      setEditingBrand({ ...editingBrand, featured: e.target.checked })
                    }
                  />
                  <span>Featured</span>
                </label>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setBrandFormOpen(false)}
                  className="px-4 py-2 border border-[#E6DFD5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1C1917] text-white uppercase tracking-widest cursor-pointer"
                >
                  Save Brand
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E6DFD5] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] bg-[#FAF8F5] uppercase tracking-wider text-[#6B6258]">
                  <th className="py-3 px-4">Brand</th>
                  <th className="py-3 px-4">Origin</th>
                  <th className="py-3 px-4">Featured</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE9]">
                {allBrandsAdmin.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium text-[#1C1917]">{b.name}</td>
                    <td className="py-3 px-4">{b.originCity}</td>
                    <td className="py-3 px-4">{b.featured ? 'Featured' : 'Standard'}</td>
                    <td className="py-3 px-4">{b.active ? 'Active' : 'Inactive'}</td>
                    <td className="py-3 px-4 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBrand(b);
                          setBrandFormOpen(true);
                        }}
                        className="text-[#1C1917] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => upsertBrand({ ...b, active: !b.active })}
                        className="text-[#B08D57] hover:underline cursor-pointer"
                      >
                        {b.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBrand(b.id)}
                        className="text-[#7F1D1D] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMERS & INQUIRIES */}
      {activeTab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-[#E6DFD5] p-6">
            <h2 className="font-display text-2xl text-[#1C1917] mb-2">
              Registered Customers ({adminCustomers.length})
            </h2>
            <p className="text-xs text-[#6B6258] mb-4">
              Newsletter Subscribers: {adminSubscriberCount}
            </p>
            <div className="divide-y divide-[#F3EFE9] text-xs">
              {adminCustomers.map((c) => (
                <div key={c.uid} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#1C1917]">{c.fullName}</p>
                    <p className="text-[#6B6258]">{c.email}</p>
                  </div>
                  <div className="text-right text-[#6B6258]">
                    <p>{c.phone || 'No mobile'}</p>
                    <p>{c.savedAddresses?.length || 0} saved addresses</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD5] p-6">
            <h2 className="font-display text-2xl text-[#1C1917] mb-4">
              Customer Inquiries ({adminMessages.length})
            </h2>
            <div className="divide-y divide-[#F3EFE9] text-xs space-y-3">
              {adminMessages.map((msg) => (
                <div key={msg.id} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#1C1917]">{msg.subject}</span>
                    <button
                      type="button"
                      onClick={() =>
                        msg.id &&
                        resolveContactMessage(
                          msg.id,
                          msg.status === 'new' ? 'resolved' : 'new'
                        )
                      }
                      className="text-[#B08D57] hover:underline cursor-pointer uppercase"
                    >
                      {msg.status}
                    </button>
                  </div>
                  <p className="text-[#6B6258]">
                    {msg.name} ({msg.email})
                  </p>
                  <p className="text-[#1C1917]">{msg.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PROMOTIONS */}
      {activeTab === 'promotions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const clean = couponCode.trim().toUpperCase();
              if (!clean) return;
              const newCoupon: Coupon = {
                code: clean,
                discountType: couponType,
                discountValue: Number(couponValue),
                minOrderAed: Number(couponMinOrder),
                expiryDate: couponExpiry,
                usageLimit: parseInt(couponLimit, 10) || 100,
                usedCount: 0,
                active: true,
                description: couponDesc,
              };
              await upsertCoupon(newCoupon);
              setCouponCode('');
              setCouponDesc('');
            }}
            className="lg:col-span-5 bg-white border border-[#E6DFD5] p-6 space-y-3 text-xs"
          >
            <h2 className="font-display text-2xl text-[#1C1917] mb-2">
              Create Coupon Code
            </h2>
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Coupon Code (e.g. EID2027)"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5] font-mono uppercase"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={couponType}
                onChange={(e) =>
                  setCouponType(e.target.value as 'percentage' | 'fixed')
                }
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed AED</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={couponValue}
                onChange={(e) => setCouponValue(e.target.value)}
                placeholder="Value"
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                value={couponMinOrder}
                onChange={(e) => setCouponMinOrder(e.target.value)}
                placeholder="Min Order AED"
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
              <input
                type="number"
                min={1}
                value={couponLimit}
                onChange={(e) => setCouponLimit(e.target.value)}
                placeholder="Usage Limit"
                className="px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <input
              type="date"
              value={couponExpiry}
              onChange={(e) => setCouponExpiry(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
            />
            <input
              type="text"
              value={couponDesc}
              onChange={(e) => setCouponDesc(e.target.value)}
              placeholder="Offer description..."
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-[#1C1917] text-white uppercase tracking-widest font-semibold cursor-pointer"
            >
              Save Coupon
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E6DFD5] divide-y divide-[#F3EFE9] text-xs">
            {adminCoupons.map((c) => (
              <div key={c.code} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#1C1917]">
                    {c.code} · {c.discountType === 'percentage' ? `${c.discountValue}%` : `AED ${c.discountValue}`}
                  </p>
                  <p className="text-[#6B6258]">
                    Min AED {c.minOrderAed} · Used {c.usedCount}/{c.usageLimit} · Exp {c.expiryDate}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => upsertCoupon({ ...c, active: !c.active })}
                    className="text-[#B08D57] hover:underline cursor-pointer"
                  >
                    {c.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.code)}
                    className="text-[#7F1D1D] hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: WEBSITE CONTENT & UAE SHIPPING RATES */}
      {activeTab === 'content' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveSiteContent(cmsDraft);
            showToast('Storefront content saved', 'success');
          }}
          className="bg-white border border-[#E6DFD5] p-6 sm:p-8 space-y-6 text-xs"
        >
          <h2 className="font-display text-2xl text-[#1C1917]">
            Storefront Copy &amp; 7-Emirate Delivery Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#6B6258] mb-1">Hero Headline</label>
              <input
                type="text"
                value={cmsDraft.heroHeadline}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, heroHeadline: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <div>
              <label className="block text-[#6B6258] mb-1">
                Announcement Line 1
              </label>
              <input
                type="text"
                value={cmsDraft.announcements[0] || ''}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    announcements: [e.target.value, ...cmsDraft.announcements.slice(1)],
                  })
                }
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[#6B6258] mb-1">About Us Text</label>
              <textarea
                rows={3}
                value={cmsDraft.aboutText}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, aboutText: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <div>
              <label className="block text-[#6B6258] mb-1">Delivery Policy</label>
              <textarea
                rows={3}
                value={cmsDraft.deliveryPolicy}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, deliveryPolicy: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
            <div>
              <label className="block text-[#6B6258] mb-1">Return Policy</label>
              <textarea
                rows={3}
                value={cmsDraft.returnPolicy}
                onChange={(e) =>
                  setCmsDraft({ ...cmsDraft, returnPolicy: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E6DFD5]"
              />
            </div>
          </div>

          <div className="overflow-x-auto pt-4 border-t border-[#E6DFD5]">
            <p className="uppercase tracking-wider text-[#6B6258] font-semibold mb-3">
              UAE Emirate Delivery Charges (AED)
            </p>
            <table className="w-full text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[#6B6258]">
                  <th className="py-2 pr-3">Emirate</th>
                  <th className="py-2 px-2">Standard AED</th>
                  <th className="py-2 px-2">Express AED</th>
                  <th className="py-2 px-2">Free Over AED</th>
                  <th className="py-2 pl-2">Est. Window</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE9]">
                {UAE_EMIRATES.map((em) => {
                  const r = cmsDraft.emirateRates[em];
                  const updateEm = (patch: Partial<typeof r>) =>
                    setCmsDraft({
                      ...cmsDraft,
                      emirateRates: {
                        ...cmsDraft.emirateRates,
                        [em]: { ...r, ...patch },
                      },
                    });
                  return (
                    <tr key={em}>
                      <td className="py-2 pr-3 font-medium">{em}</td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          value={r.standardFeeAed}
                          onChange={(e) =>
                            updateEm({ standardFeeAed: Number(e.target.value) })
                          }
                          className="w-20 px-2 py-1 bg-[#FAF8F5] border border-[#E6DFD5]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          value={r.expressFeeAed}
                          onChange={(e) =>
                            updateEm({ expressFeeAed: Number(e.target.value) })
                          }
                          className="w-20 px-2 py-1 bg-[#FAF8F5] border border-[#E6DFD5]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          value={r.freeThresholdAed}
                          onChange={(e) =>
                            updateEm({ freeThresholdAed: Number(e.target.value) })
                          }
                          className="w-24 px-2 py-1 bg-[#FAF8F5] border border-[#E6DFD5]"
                        />
                      </td>
                      <td className="py-2 pl-2">
                        <input
                          type="text"
                          value={r.estimatedStandard}
                          onChange={(e) =>
                            updateEm({ estimatedStandard: e.target.value })
                          }
                          className="w-40 px-2 py-1 bg-[#FAF8F5] border border-[#E6DFD5]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <button
            type="submit"
            className="px-7 py-3 bg-[#1C1917] text-white uppercase tracking-widest font-semibold cursor-pointer"
          >
            Save Storefront Configuration
          </button>
        </form>
      )}
    </div>
  );
}
