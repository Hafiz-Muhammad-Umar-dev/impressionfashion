import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ApiError,
  apiRequest,
  clearAdminToken,
  getAdminToken,
  setAdminToken,
} from '../lib/api';
import {
  DEFAULT_SITE_CONTENT,
  INITIAL_BRANDS,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
} from '../data/catalogData';
import {
  Brand,
  CartItem,
  ContactMessage,
  Coupon,
  CustomerProfile,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusEvent,
  Product,
  SavedAddress,
  SiteContentConfig,
  UaeEmirate,
} from '../types';

const CART_STORAGE_KEY = 'impression_uae_cart_v1';
const GUEST_WISHLIST_KEY = 'impression_uae_wishlist_v1';
const RECENTLY_VIEWED_KEY = 'impression_uae_recent_v1';
const APPLIED_COUPON_KEY = 'impression_uae_coupon_v1';
const PROFILE_STORAGE_KEY = 'impression_uae_profile_v1';
const ORDER_REFS_STORAGE_KEY = 'impression_uae_order_refs_v1';

interface StoreUser {
  uid: string;
  displayName: string;
  email: string;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface PlaceOrderInput {
  customerName: string;
  email: string;
  phone: string;
  emirate: UaeEmirate;
  area: string;
  building: string;
  street: string;
  apartment?: string;
  addressNotes?: string;
  deliveryInstructions?: string;
  deliveryMethod: 'Standard UAE Delivery' | 'Express UAE Delivery';
  saveAddressToProfile?: boolean;
}

interface CatalogResponse {
  brands: Record<string, Brand>;
  products: Record<string, Partial<Product>>;
  deletedBrandIds: string[];
  deletedProductIds: string[];
  coupons: Record<string, Coupon>;
  siteContent: SiteContentConfig | null;
}

interface AdminDashboardResponse {
  orders: Order[];
  customers: CustomerProfile[];
  coupons: Record<string, Coupon>;
  messages: ContactMessage[];
  subscriberCount: number;
}

interface OrderRef {
  orderNumber: string;
  email: string;
}

function createDefaultProfile(): CustomerProfile {
  const now = new Date().toISOString();
  return {
    uid: 'guest',
    fullName: '',
    email: '',
    phone: '',
    savedAddresses: [],
    createdAt: now,
    updatedAt: now,
  };
}

function loadProfile(): CustomerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CustomerProfile>;
      return {
        ...createDefaultProfile(),
        ...parsed,
        savedAddresses: Array.isArray(parsed.savedAddresses)
          ? parsed.savedAddresses
          : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultProfile();
}

function persistProfile(profile: CustomerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

function loadOrderRefs(): OrderRef[] {
  try {
    const raw = localStorage.getItem(ORDER_REFS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function addOrderRef(ref: OrderRef): void {
  try {
    const refs = loadOrderRefs();
    if (
      !refs.some(
        (r) => r.orderNumber === ref.orderNumber && r.email === ref.email
      )
    ) {
      refs.unshift(ref);
    }
    localStorage.setItem(ORDER_REFS_STORAGE_KEY, JSON.stringify(refs.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

interface StoreContextValue {
  // Auth & User
  authReady: boolean;
  user: StoreUser | null;
  isAdmin: boolean;
  adminLogin: (username: string, password: string) => Promise<void>;
  adminLogout: () => void;
  customerProfile: CustomerProfile;
  updateCustomerProfile: (data: {
    fullName: string;
    email?: string;
    phone: string;
  }) => Promise<void>;
  saveCustomerAddress: (address: SavedAddress) => Promise<void>;
  removeCustomerAddress: (addressId: string) => Promise<void>;

  // Catalog & CMS
  brands: Brand[];
  allBrandsAdmin: Brand[];
  products: Product[];
  allProductsAdmin: Product[];
  siteContent: SiteContentConfig;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;

  // Cart & Coupon
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  miniCartOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  addToCart: (product: Product, selectedVariant: string, quantity?: number) => boolean;
  updateCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  calculateDeliveryFee: (
    emirate: UaeEmirate,
    method: 'Standard UAE Delivery' | 'Express UAE Delivery',
    subtotal: number
  ) => number;

  // Wishlist & Recently Viewed
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;

  // Orders
  customerOrders: Order[];
  ordersLoading: boolean;
  refreshCustomerOrders: () => Promise<void>;
  placeCodOrder: (input: PlaceOrderInput) => Promise<Order>;
  requestCustomerOrderAction: (
    order: Order,
    nextStatus: 'Cancelled' | 'Return Requested',
    note: string
  ) => Promise<void>;

  // Modals & Toasts
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  sizeGuideBrandId: string | null;
  openSizeGuide: (brandId?: string | null) => void;
  closeSizeGuide: () => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;

  // Admin Operations
  adminOrders: Order[];
  adminCustomers: CustomerProfile[];
  adminCoupons: Coupon[];
  adminMessages: ContactMessage[];
  adminSubscriberCount: number;
  adminDataLoading: boolean;
  loadAdminDashboardData: () => Promise<void>;
  syncBaselineCatalogToServer: () => Promise<void>;
  upsertProduct: (product: Product) => Promise<boolean>;
  deleteProduct: (productId: string) => Promise<void>;
  upsertBrand: (brand: Brand) => Promise<void>;
  deleteBrand: (brandId: string) => Promise<void>;
  adminUpdateOrderStatus: (
    order: Order,
    newStatus: OrderStatus,
    note: string,
    courierName?: string,
    courierTrackingNumber?: string
  ) => Promise<void>;
  upsertCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (code: string) => Promise<void>;
  saveSiteContent: (content: SiteContentConfig) => Promise<void>;
  resolveContactMessage: (
    messageId: string,
    status: 'new' | 'resolved'
  ) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(() =>
    loadProfile()
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(() => Boolean(getAdminToken()));

  const [serverBrands, setServerBrands] = useState<Record<string, Brand>>({});
  const [serverProducts, setServerProducts] = useState<
    Record<string, Partial<Product>>
  >({});
  const [serverDeletedBrandIds, setServerDeletedBrandIds] = useState<string[]>([]);
  const [serverDeletedProductIds, setServerDeletedProductIds] = useState<string[]>([]);
  const [serverCoupons, setServerCoupons] = useState<Record<string, Coupon>>({});
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() => {
    try {
      const raw = localStorage.getItem(APPLIED_COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [sizeGuideBrandId, setSizeGuideBrandId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Admin state
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminCustomers, setAdminCustomers] = useState<CustomerProfile[]>([]);
  const [adminCoupons, setAdminCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [adminMessages, setAdminMessages] = useState<ContactMessage[]>([]);
  const [adminSubscriberCount, setAdminSubscriberCount] = useState(0);
  const [adminDataLoading, setAdminDataLoading] = useState(false);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  const handleAdminError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        clearAdminToken();
        setIsAdmin(false);
        showToast('Admin session expired. Please log in again.', 'error');
        return;
      }
      showToast(
        err instanceof Error ? err.message : 'Admin request failed.',
        'error'
      );
    },
    [showToast]
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist cart & coupon in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(APPLIED_COUPON_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(APPLIED_COUPON_KEY);
      }
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  const user = useMemo<StoreUser | null>(() => {
    if (!customerProfile.fullName && !customerProfile.email) return null;
    return {
      uid: customerProfile.uid || 'guest',
      displayName: customerProfile.fullName || 'Guest',
      email: customerProfile.email || '',
    };
  }, [customerProfile]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await apiRequest<CatalogResponse>('/catalog');
      setServerBrands(data.brands || {});
      setServerProducts(data.products || {});
      setServerDeletedBrandIds(data.deletedBrandIds || []);
      setServerDeletedProductIds(data.deletedProductIds || []);
      setServerCoupons(data.coupons || {});
      if (data.siteContent) {
        const incoming = data.siteContent as Partial<SiteContentConfig>;
        setSiteContent((prev) => ({
          ...prev,
          ...incoming,
          id: 'main',
          emirateRates: incoming.emirateRates
            ? { ...prev.emirateRates, ...incoming.emirateRates }
            : prev.emirateRates,
        }));
      }
    } catch (err) {
      console.warn('Catalog load failed, using built-in catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshCustomerOrders = useCallback(async () => {
    const refs = loadOrderRefs();
    if (refs.length === 0) {
      setCustomerOrders([]);
      return;
    }
    setOrdersLoading(true);
    try {
      const res = await apiRequest<{ orders: Order[] }>('/orders/mine', {
        method: 'POST',
        body: { refs },
      });
      setCustomerOrders(res.orders || []);
    } catch (err) {
      console.warn('Could not load customer orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
    refreshCustomerOrders();
  }, [refreshCatalog, refreshCustomerOrders]);

  // Merge baseline catalog with server overrides
  const allBrandsAdmin = useMemo(() => {
    const merged = new Map<string, Brand>();
    INITIAL_BRANDS.forEach((b) => merged.set(b.id, b));
    Object.entries(serverBrands).forEach(([id, override]) => {
      const base = merged.get(id);
      merged.set(id, { ...(base as Brand), ...override, id });
    });
    serverDeletedBrandIds.forEach((id) => merged.delete(id));
    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [serverBrands, serverDeletedBrandIds]);

  const brands = useMemo(
    () => allBrandsAdmin.filter((b) => b.active !== false),
    [allBrandsAdmin]
  );

  const allProductsAdmin = useMemo(() => {
    const merged = new Map<string, Product>();
    INITIAL_PRODUCTS.forEach((p) => merged.set(p.id, p));
    Object.entries(serverProducts).forEach(([id, override]) => {
      const base = merged.get(id);
      merged.set(id, { ...(base as Product), ...override, id });
    });
    serverDeletedProductIds.forEach((id) => merged.delete(id));
    return Array.from(merged.values());
  }, [serverProducts, serverDeletedProductIds]);

  const products = useMemo(() => {
    const activeBrandIds = new Set(brands.map((b) => b.id));
    return allProductsAdmin.filter(
      (p) => p.published !== false && activeBrandIds.has(p.brandId)
    );
  }, [allProductsAdmin, brands]);

  // Admin auth
  const adminLogin = useCallback(
    async (username: string, password: string) => {
      const res = await apiRequest<{ token: string }>('/admin/login', {
        method: 'POST',
        body: { username, password },
      });
      setAdminToken(res.token);
      setIsAdmin(true);
      showToast('Admin logged in successfully', 'success');
    },
    [showToast]
  );

  const adminLogout = useCallback(() => {
    clearAdminToken();
    setIsAdmin(false);
    setAdminOrders([]);
    setAdminCustomers([]);
    setAdminMessages([]);
    setAdminSubscriberCount(0);
    showToast('Admin logged out', 'info');
  }, [showToast]);

  const updateCustomerProfile = useCallback(
    async (data: { fullName: string; email?: string; phone: string }) => {
      const fullName = data.fullName.trim().slice(0, 100);
      const email = (data.email ?? '').trim().toLowerCase().slice(0, 160);
      const phone = data.phone.trim().slice(0, 24);
      if (fullName.length < 2) {
        throw new Error('Full name must be at least 2 characters.');
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Please enter a valid email address.');
      }
      const next: CustomerProfile = {
        ...customerProfile,
        fullName,
        email,
        phone,
        updatedAt: new Date().toISOString(),
      };
      setCustomerProfile(next);
      persistProfile(next);
      showToast('Profile details updated', 'success');
    },
    [customerProfile, showToast]
  );

  const saveCustomerAddress = useCallback(
    async (address: SavedAddress) => {
      const current = customerProfile.savedAddresses || [];
      const filtered = current.filter((a) => a.id !== address.id);
      const updated = address.isDefault
        ? [address, ...filtered.map((a) => ({ ...a, isDefault: false }))].slice(0, 10)
        : [...filtered, address].slice(0, 10);
      const next: CustomerProfile = {
        ...customerProfile,
        savedAddresses: updated,
        updatedAt: new Date().toISOString(),
      };
      setCustomerProfile(next);
      persistProfile(next);
      showToast('Delivery address saved', 'success');
    },
    [customerProfile, showToast]
  );

  const removeCustomerAddress = useCallback(
    async (addressId: string) => {
      const updated = (customerProfile.savedAddresses || []).filter(
        (a) => a.id !== addressId
      );
      const next: CustomerProfile = {
        ...customerProfile,
        savedAddresses: updated,
        updatedAt: new Date().toISOString(),
      };
      setCustomerProfile(next);
      persistProfile(next);
      showToast('Address removed', 'info');
    },
    [customerProfile, showToast]
  );

  // Cart Operations
  const addToCart = useCallback(
    (product: Product, selectedVariant: string, quantity = 1): boolean => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return false;
      }
      if (product.pieceType === 'Stitched' && !selectedVariant) {
        showToast('Please select a size before adding to bag.', 'error');
        return false;
      }
      const variantLabel =
        product.pieceType === 'Stitched' ? selectedVariant : product.pieceType;
      const key = `${product.id}::${variantLabel}`;

      let addedOk = true;
      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = existing.quantity + quantity;
          if (nextQty > product.stock) {
            addedOk = false;
            return prev;
          }
          return prev.map((item) =>
            item.key === key
              ? { ...item, quantity: nextQty, maxStock: product.stock }
              : item
          );
        }
        if (quantity > product.stock) {
          addedOk = false;
          return prev;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            brandId: product.brandId,
            brandName: product.brandName,
            title: product.title,
            sku: product.sku,
            image: product.images[0] || '',
            selectedVariant: variantLabel,
            pieceType: product.pieceType,
            priceAed: product.priceAed,
            originalPriceAed: product.originalPriceAed,
            quantity,
            maxStock: product.stock,
          },
        ];
      });

      if (!addedOk) {
        showToast(`Only ${product.stock} available in stock.`, 'error');
        return false;
      }
      showToast(`Added ${product.title} to shopping bag`, 'success');
      setMiniCartOpen(true);
      return true;
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    (key: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((item) => item.key !== key));
        return;
      }
      setCart((prev) =>
        prev.map((item) => {
          if (item.key !== key) return item;
          const clamped = Math.min(quantity, item.maxStock);
          if (quantity > item.maxStock) {
            showToast(`Maximum available stock is ${item.maxStock}.`, 'info');
          }
          return { ...item, quantity: clamped };
        })
      );
    },
    [showToast]
  );

  const removeFromCart = useCallback(
    (key: string) => {
      setCart((prev) => prev.filter((item) => item.key !== key));
      showToast('Item removed from bag', 'info');
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.priceAed * item.quantity, 0),
    [cart]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minOrderAed) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return Math.round((cartSubtotal * appliedCoupon.discountValue) / 100);
    }
    return Math.min(appliedCoupon.discountValue, cartSubtotal);
  }, [appliedCoupon, cartSubtotal]);

  const applyCouponCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase();
      if (!code || !/^[A-Z0-9_-]+$/.test(code)) {
        return { ok: false, message: 'Enter a valid promo code.' };
      }

      const found: Coupon | null =
        serverCoupons[code] ||
        INITIAL_COUPONS.find((c) => c.code === code) ||
        null;

      if (!found) {
        return { ok: false, message: 'Promo code not found.' };
      }
      if (!found.active) {
        return { ok: false, message: 'This promotion is no longer active.' };
      }
      if (found.usedCount >= found.usageLimit) {
        return { ok: false, message: 'This promo code has reached its usage limit.' };
      }
      if (found.expiryDate && new Date(found.expiryDate) < new Date()) {
        return { ok: false, message: 'This promo code has expired.' };
      }
      if (cartSubtotal < found.minOrderAed) {
        return {
          ok: false,
          message: `Minimum order of AED ${found.minOrderAed} required for ${found.code}.`,
        };
      }

      setAppliedCoupon(found);
      showToast(`Code ${found.code} applied`, 'success');
      return { ok: true, message: `Promo code ${found.code} applied.` };
    },
    [cartSubtotal, serverCoupons, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    showToast('Promo code removed', 'info');
  }, [showToast]);

  const calculateDeliveryFee = useCallback(
    (
      emirate: UaeEmirate,
      method: 'Standard UAE Delivery' | 'Express UAE Delivery',
      subtotal: number
    ) => {
      const rate = siteContent.emirateRates[emirate];
      if (!rate) return 25;
      if (method === 'Express UAE Delivery') {
        return rate.expressFeeAed;
      }
      return subtotal >= rate.freeThresholdAed ? 0 : rate.standardFeeAed;
    },
    [siteContent]
  );

  // Wishlist Operations (stored on this device)
  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const currentlyIn = wishlistIds.includes(productId);
      const next = currentlyIn
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(next);
      try {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(
        currentlyIn ? 'Removed from wishlist' : 'Saved to wishlist',
        currentlyIn ? 'info' : 'success'
      );
    },
    [wishlistIds, showToast]
  );

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const openSizeGuide = useCallback((brandId: string | null = null) => {
    setSizeGuideBrandId(brandId);
  }, []);

  const closeSizeGuide = useCallback(() => {
    setSizeGuideBrandId(null);
  }, []);

  // Guest Checkout — re-verify catalog prices/stock and submit order to server
  const placeCodOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      if (cart.length === 0) {
        throw new Error('Your shopping bag is empty.');
      }

      const verifiedItems: OrderItem[] = [];
      const qtyByProduct = new Map<string, number>();

      for (const item of cart) {
        const liveProduct = products.find((p) => p.id === item.productId);
        if (!liveProduct || !liveProduct.published) {
          throw new Error(`${item.title} is no longer available.`);
        }
        if (liveProduct.stock <= 0) {
          throw new Error(`${liveProduct.title} is currently out of stock.`);
        }
        qtyByProduct.set(
          liveProduct.id,
          (qtyByProduct.get(liveProduct.id) || 0) + item.quantity
        );
        const unitPriceAed = liveProduct.priceAed;
        verifiedItems.push({
          productId: liveProduct.id,
          sku: liveProduct.sku,
          title: liveProduct.title,
          brandId: liveProduct.brandId,
          brandName: liveProduct.brandName,
          selectedVariant: item.selectedVariant,
          pieceType: liveProduct.pieceType,
          quantity: item.quantity,
          unitPriceAed,
          lineTotalAed: unitPriceAed * item.quantity,
          image: liveProduct.images[0] || item.image,
        });
      }

      for (const [productId, totalQty] of qtyByProduct) {
        const liveProduct = products.find((p) => p.id === productId);
        if (!liveProduct) {
          throw new Error('One of the items in your bag is no longer available.');
        }
        if (liveProduct.stock < totalQty) {
          throw new Error(
            `Insufficient stock for ${liveProduct.title}. Only ${liveProduct.stock} remaining.`
          );
        }
      }

      const verifiedSubtotal = verifiedItems.reduce(
        (acc, it) => acc + it.lineTotalAed,
        0
      );

      // Re-compute coupon discount cleanly
      let verifiedDiscount = 0;
      let appliedCode = '';
      if (
        appliedCoupon &&
        appliedCoupon.active &&
        verifiedSubtotal >= appliedCoupon.minOrderAed
      ) {
        appliedCode = appliedCoupon.code;
        verifiedDiscount =
          appliedCoupon.discountType === 'percentage'
            ? Math.round((verifiedSubtotal * appliedCoupon.discountValue) / 100)
            : Math.min(appliedCoupon.discountValue, verifiedSubtotal);
      }

      const discountedSubtotal = Math.max(0, verifiedSubtotal - verifiedDiscount);
      const deliveryFeeAed = calculateDeliveryFee(
        input.emirate,
        input.deliveryMethod,
        discountedSubtotal
      );
      const totalAed = discountedSubtotal + deliveryFeeAed;

      const emirateRate = siteContent.emirateRates[input.emirate];
      const estimatedDelivery =
        input.deliveryMethod === 'Express UAE Delivery'
          ? emirateRate?.estimatedExpress || 'Next business day'
          : emirateRate?.estimatedStandard || '1-3 business days';

      const stockUpdates = Array.from(qtyByProduct.entries()).map(
        ([productId, totalQty]) => {
          const lp = products.find((p) => p.id === productId);
          const currentStock = lp ? lp.stock : 0;
          const nextStock = Math.max(0, currentStock - totalQty);
          return {
            productId,
            stock: nextStock,
            salesCount: (lp?.salesCount || 0) + totalQty,
          };
        }
      );

      const res = await apiRequest<{ order: Order }>('/orders', {
        method: 'POST',
        body: {
          customerName: input.customerName.trim().slice(0, 100),
          email: input.email.trim().toLowerCase().slice(0, 160),
          phone: input.phone.trim().slice(0, 24),
          emirate: input.emirate,
          area: input.area.trim().slice(0, 120),
          building: input.building.trim().slice(0, 120),
          street: input.street.trim().slice(0, 120),
          apartment: (input.apartment || '').trim().slice(0, 60),
          addressNotes: (input.addressNotes || '').trim().slice(0, 300),
          deliveryInstructions: (input.deliveryInstructions || '')
            .trim()
            .slice(0, 300),
          deliveryMethod: input.deliveryMethod,
          deliveryFeeAed,
          couponCode: appliedCode,
          couponDiscountAed: verifiedDiscount,
          subtotalAed: verifiedSubtotal,
          totalAed,
          items: verifiedItems,
          estimatedDelivery,
          stockUpdates,
        },
      });
      const created = res.order;

      // Reflect inventory deduction locally immediately
      setServerProducts((prev) => {
        const next = { ...prev };
        stockUpdates.forEach((su) => {
          const base =
            next[su.productId] ||
            INITIAL_PRODUCTS.find((p) => p.id === su.productId);
          if (base) {
            next[su.productId] = {
              ...(base as Product),
              ...(next[su.productId] || {}),
              id: su.productId,
              stock: su.stock,
              salesCount: su.salesCount,
            };
          }
        });
        return next;
      });

      // Remember order on this device so "My Orders" and tracking find it
      addOrderRef({ orderNumber: created.orderNumber, email: created.email });

      // Update local guest profile (+ optionally save address)
      let nextProfile: CustomerProfile = {
        ...customerProfile,
        fullName: created.customerName,
        email: created.email,
        phone: created.phone,
        updatedAt: new Date().toISOString(),
      };
      if (input.saveAddressToProfile) {
        const currentAddresses = customerProfile.savedAddresses || [];
        const newAddress: SavedAddress = {
          id: `addr-${Date.now()}`,
          label: `${input.emirate} — ${input.area.trim()}`,
          fullName: created.customerName,
          phone: created.phone,
          emirate: input.emirate,
          area: input.area.trim(),
          building: input.building.trim(),
          street: input.street.trim(),
          apartment: input.apartment?.trim(),
          addressNotes: input.addressNotes?.trim(),
          isDefault: currentAddresses.length === 0,
        };
        const filtered = currentAddresses.filter((a) => a.id !== newAddress.id);
        nextProfile = {
          ...nextProfile,
          savedAddresses: newAddress.isDefault
            ? [newAddress, ...filtered.map((a) => ({ ...a, isDefault: false }))].slice(0, 10)
            : [...filtered, newAddress].slice(0, 10),
        };
      }
      setCustomerProfile(nextProfile);
      persistProfile(nextProfile);

      clearCart();
      await refreshCustomerOrders();

      return created;
    },
    [
      cart,
      products,
      appliedCoupon,
      calculateDeliveryFee,
      siteContent,
      customerProfile,
      clearCart,
      refreshCustomerOrders,
    ]
  );

  const requestCustomerOrderAction = useCallback(
    async (
      order: Order,
      nextStatus: 'Cancelled' | 'Return Requested',
      note: string
    ) => {
      try {
        await apiRequest(`/orders/${encodeURIComponent(order.id)}/action`, {
          method: 'POST',
          body: { email: order.email, status: nextStatus, note },
        });
        await refreshCustomerOrders();
        showToast(`Order ${order.orderNumber} updated to ${nextStatus}`, 'info');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not update order.',
          'error'
        );
      }
    },
    [refreshCustomerOrders, showToast]
  );

  // Admin Operations
  const loadAdminDashboardData = useCallback(async () => {
    if (!isAdmin) return;
    setAdminDataLoading(true);
    try {
      const data = await apiRequest<AdminDashboardResponse>('/admin/dashboard', {
        admin: true,
      });
      setAdminOrders(data.orders || []);
      setAdminCustomers(data.customers || []);

      const couponMap = new Map<string, Coupon>();
      INITIAL_COUPONS.forEach((c) => couponMap.set(c.code, c));
      Object.entries(data.coupons || {}).forEach(([code, c]) =>
        couponMap.set(code, { ...c, code })
      );
      setAdminCoupons(Array.from(couponMap.values()));

      setAdminMessages(data.messages || []);
      setAdminSubscriberCount(data.subscriberCount || 0);
    } catch (err) {
      handleAdminError(err);
    } finally {
      setAdminDataLoading(false);
    }
  }, [isAdmin, handleAdminError]);

  const syncBaselineCatalogToServer = useCallback(async () => {
    if (!isAdmin) throw new Error('Admin privileges required');
    try {
      await apiRequest('/admin/sync-catalog', {
        method: 'POST',
        admin: true,
        body: {
          brands: INITIAL_BRANDS,
          products: INITIAL_PRODUCTS,
          coupons: INITIAL_COUPONS,
          siteContent,
        },
      });
      await refreshCatalog();
      showToast('Catalog, brands, and coupons synced to the server', 'success');
    } catch (err) {
      handleAdminError(err);
    }
  }, [isAdmin, siteContent, refreshCatalog, showToast, handleAdminError]);

  const upsertProduct = useCallback(
    async (product: Product) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const payload: Product = {
        ...product,
        id: cleanId,
        salesCount: product.salesCount || 0,
      };
      try {
        await apiRequest(`/admin/products/${encodeURIComponent(cleanId)}`, {
          method: 'PUT',
          admin: true,
          body: payload,
        });
        setServerProducts((prev) => ({ ...prev, [cleanId]: payload }));
        setServerDeletedProductIds((prev) => prev.filter((id) => id !== cleanId));
        showToast(`Saved product: ${product.title}`, 'success');
        return true;
      } catch (err) {
        handleAdminError(err);
        return false;
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest(`/admin/products/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
          admin: true,
        });
        setServerProducts((prev) => {
          const next = { ...prev };
          delete next[productId];
          return next;
        });
        setServerDeletedProductIds((prev) =>
          prev.includes(productId) ? prev : [...prev, productId]
        );
        showToast('Product deleted', 'info');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const upsertBrand = useCallback(
    async (brand: Brand) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      const cleanId = brand.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const payload: Brand = { ...brand, id: cleanId };
      try {
        await apiRequest(`/admin/brands/${encodeURIComponent(cleanId)}`, {
          method: 'PUT',
          admin: true,
          body: payload,
        });
        setServerBrands((prev) => ({ ...prev, [cleanId]: payload }));
        setServerDeletedBrandIds((prev) => prev.filter((id) => id !== cleanId));
        showToast(`Saved brand: ${brand.name}`, 'success');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const deleteBrand = useCallback(
    async (brandId: string) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest(`/admin/brands/${encodeURIComponent(brandId)}`, {
          method: 'DELETE',
          admin: true,
        });
        setServerBrands((prev) => {
          const next = { ...prev };
          delete next[brandId];
          return next;
        });
        setServerDeletedBrandIds((prev) =>
          prev.includes(brandId) ? prev : [...prev, brandId]
        );
        showToast('Brand deleted', 'info');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const adminUpdateOrderStatus = useCallback(
    async (
      order: Order,
      newStatus: OrderStatus,
      note: string,
      courierName?: string,
      courierTrackingNumber?: string
    ) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest(
          `/admin/orders/${encodeURIComponent(order.id)}/status`,
          {
            method: 'PATCH',
            admin: true,
            body: {
              status: newStatus,
              note: note.trim() || `Status updated to ${newStatus}`,
              courierName: (courierName ?? order.courierName ?? '').slice(0, 80),
              courierTrackingNumber: (
                courierTrackingNumber ??
                order.courierTrackingNumber ??
                ''
              ).slice(0, 80),
            },
          }
        );
        await loadAdminDashboardData();
        await refreshCatalog();
        showToast(`Order ${order.orderNumber} updated to ${newStatus}`, 'success');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [
      isAdmin,
      loadAdminDashboardData,
      refreshCatalog,
      showToast,
      handleAdminError,
    ]
  );

  const upsertCoupon = useCallback(
    async (coupon: Coupon) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      const code = coupon.code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');
      const payload: Coupon = { ...coupon, code };
      try {
        await apiRequest(`/admin/coupons/${encodeURIComponent(code)}`, {
          method: 'PUT',
          admin: true,
          body: payload,
        });
        setServerCoupons((prev) => ({ ...prev, [code]: payload }));
        await loadAdminDashboardData();
        showToast(`Coupon ${code} saved`, 'success');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, loadAdminDashboardData, showToast, handleAdminError]
  );

  const deleteCoupon = useCallback(
    async (code: string) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest(`/admin/coupons/${encodeURIComponent(code)}`, {
          method: 'DELETE',
          admin: true,
        });
        setServerCoupons((prev) => {
          const next = { ...prev };
          delete next[code];
          return next;
        });
        await loadAdminDashboardData();
        showToast(`Coupon ${code} removed`, 'info');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, loadAdminDashboardData, showToast, handleAdminError]
  );

  const saveSiteContent = useCallback(
    async (content: SiteContentConfig) => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest('/admin/site-content', {
          method: 'PUT',
          admin: true,
          body: content,
        });
        setSiteContent(content);
        showToast('Storefront content & UAE delivery rules updated', 'success');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const resolveContactMessage = useCallback(
    async (messageId: string, status: 'new' | 'resolved') => {
      if (!isAdmin) throw new Error('Admin privileges required');
      try {
        await apiRequest(`/admin/messages/${encodeURIComponent(messageId)}`, {
          method: 'PATCH',
          admin: true,
          body: { status },
        });
        setAdminMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, status } : m))
        );
        showToast('Inquiry status updated', 'info');
      } catch (err) {
        handleAdminError(err);
      }
    },
    [isAdmin, showToast, handleAdminError]
  );

  const value: StoreContextValue = {
    authReady: true,
    user,
    isAdmin,
    adminLogin,
    adminLogout,
    customerProfile,
    updateCustomerProfile,
    saveCustomerAddress,
    removeCustomerAddress,
    brands,
    allBrandsAdmin,
    products,
    allProductsAdmin,
    siteContent,
    catalogLoading,
    refreshCatalog,
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    miniCartOpen,
    setMiniCartOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    calculateDeliveryFee,
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    recentlyViewedIds,
    recordProductView,
    customerOrders,
    ordersLoading,
    refreshCustomerOrders,
    placeCodOrder,
    requestCustomerOrderAction,
    quickViewProduct,
    setQuickViewProduct,
    sizeGuideBrandId,
    openSizeGuide,
    closeSizeGuide,
    toast,
    showToast,
    adminOrders,
    adminCustomers,
    adminCoupons,
    adminMessages,
    adminSubscriberCount,
    adminDataLoading,
    loadAdminDashboardData,
    syncBaselineCatalogToServer,
    upsertProduct,
    deleteProduct,
    upsertBrand,
    deleteBrand,
    adminUpdateOrderStatus,
    upsertCoupon,
    deleteCoupon,
    saveSiteContent,
    resolveContactMessage,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
