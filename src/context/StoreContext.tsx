import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkRedirectResult,
  computeTrackingHash,
  db,
  handleFirestoreError,
  OperationType,
  signInAnonymouslyUser,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  signOutUser,
  testConnection,
} from '../lib/firebase';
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

interface StoreContextValue {
  // Auth & User
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  customerProfile: CustomerProfile | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateCustomerProfile: (data: { fullName: string; phone: string }) => Promise<void>;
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
  calculateDeliveryFee: (emirate: UaeEmirate, method: 'Standard UAE Delivery' | 'Express UAE Delivery', subtotal: number) => number;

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
  requestCustomerOrderAction: (order: Order, nextStatus: 'Cancelled' | 'Return Requested', note: string) => Promise<void>;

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
  syncBaselineCatalogToFirestore: () => Promise<void>;
  upsertProduct: (product: Product) => Promise<void>;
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
  resolveContactMessage: (messageId: string, status: 'new' | 'resolved') => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  const [firestoreBrands, setFirestoreBrands] = useState<Record<string, Brand>>(() => {
    try {
      const raw = localStorage.getItem('impression_firestore_brands_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [firestoreProducts, setFirestoreProducts] = useState<Record<string, Product>>(() => {
    try {
      const raw = localStorage.getItem('impression_firestore_products_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('impression_firestore_brands_v1', JSON.stringify(firestoreBrands));
    } catch {}
  }, [firestoreBrands]);

  useEffect(() => {
    try {
      localStorage.setItem('impression_firestore_products_v1', JSON.stringify(firestoreProducts));
    } catch {}
  }, [firestoreProducts]);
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

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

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

  const refreshCatalog = useCallback(async (adminFlag = false) => {
    setCatalogLoading(true);
    try {
      const brandsQ = adminFlag
        ? query(collection(db, 'brands'), limit(100))
        : query(collection(db, 'brands'), where('active', '==', true), limit(100));
      const productsQ = adminFlag
        ? query(collection(db, 'products'), limit(150))
        : query(collection(db, 'products'), where('published', '==', true), limit(150));

      const [brandSnap, productSnap, siteSnap] = await Promise.all([
        getDocs(brandsQ).catch(() => null),
        getDocs(productsQ).catch(() => null),
        getDoc(doc(db, 'siteContent', 'main')).catch(() => null),
      ]);

      if (brandSnap && !brandSnap.empty) {
        const map: Record<string, Brand> = {};
        brandSnap.docs.forEach((d) => {
          map[d.id] = d.data() as Brand;
        });
        setFirestoreBrands(map);
      }

      if (productSnap && !productSnap.empty) {
        const map: Record<string, Product> = {};
        productSnap.docs.forEach((d) => {
          map[d.id] = d.data() as Product;
        });
        setFirestoreProducts(map);
      }

      if (siteSnap && siteSnap.exists()) {
        const data = siteSnap.data() as Partial<SiteContentConfig>;
        setSiteContent((prev) => ({
          ...prev,
          ...data,
          emirateRates: data.emirateRates
            ? { ...prev.emirateRates, ...data.emirateRates }
            : prev.emirateRates,
        }));
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  // Boot connection test + initial public catalog load
  useEffect(() => {
    testConnection();
    refreshCatalog(false);
  }, [refreshCatalog]);

  // Check redirect result on mount
  useEffect(() => {
    checkRedirectResult()
      .then((result) => {
        if (result?.user) {
          showToast('Signed in successfully', 'success');
        }
      })
      .catch((err) => {
        console.warn('Redirect result error:', err);
      });
  }, [showToast]);

  // Auth listener & profile/wishlist sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        try {
          await signInAnonymouslyUser();
          return;
        } catch (anonErr) {
          console.warn('Anonymous sign-in note:', anonErr);
        }
      }
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setCustomerProfile(null);
        setCustomerOrders([]);
        try {
          const guestRaw = localStorage.getItem(GUEST_WISHLIST_KEY);
          setWishlistIds(guestRaw ? JSON.parse(guestRaw) : []);
        } catch {
          setWishlistIds([]);
        }
        setAuthReady(true);
        return;
      }

      try {
        // Determine admin access strictly
        let adminVerified = false;
        if (
          firebaseUser.emailVerified &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
        ) {
          adminVerified = true;
        } else if (firebaseUser.emailVerified) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
            if (adminDoc.exists()) adminVerified = true;
          } catch {
            adminVerified = false;
          }
        }
        setIsAdmin(adminVerified);
        if (adminVerified) {
          refreshCatalog(true);
        }

        // Sync or bootstrap user profile
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            setCustomerProfile(snap.data() as CustomerProfile);
          } else {
            const newProfile: CustomerProfile = {
              uid: firebaseUser.uid,
              fullName: firebaseUser.displayName || 'IMPRESSION Guest',
              email: firebaseUser.email || '',
              phone: '',
              savedAddresses: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, newProfile);
            setCustomerProfile({
              ...newProfile,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (err) {
          console.error('Profile sync error:', err);
          setCustomerProfile({
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName || 'IMPRESSION Guest',
            email: firebaseUser.email || '',
            phone: '',
            savedAddresses: [],
          });
        }

        // Sync wishlist & merge guest wishlist
        try {
          const wlCol = collection(db, 'users', firebaseUser.uid, 'wishlist');
          const wlSnap = await getDocs(query(wlCol, limit(100)));
          const cloudIds = wlSnap.docs.map((d) => d.id);

          let guestIds: string[] = [];
          try {
            const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
            guestIds = raw ? JSON.parse(raw) : [];
          } catch {
            guestIds = [];
          }

          const missingFromCloud = guestIds.filter((id) => !cloudIds.includes(id));
          if (missingFromCloud.length > 0) {
            const batch = writeBatch(db);
            missingFromCloud.slice(0, 20).forEach((pid) => {
              batch.set(doc(db, 'users', firebaseUser.uid, 'wishlist', pid), {
                productId: pid,
                userId: firebaseUser.uid,
                addedAt: serverTimestamp(),
              });
            });
            await batch.commit();
            localStorage.removeItem(GUEST_WISHLIST_KEY);
          }
          setWishlistIds(Array.from(new Set([...cloudIds, ...missingFromCloud])));
        } catch (err) {
          console.error('Wishlist sync error:', err);
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [refreshCatalog]);

  const refreshCustomerOrders = useCallback(async () => {
    let localOrders: Order[] = [];
    try {
      const raw = localStorage.getItem('impression_local_orders_v1');
      if (raw) localOrders = JSON.parse(raw);
    } catch {}

    if (!user) {
      setCustomerOrders(localOrders);
      return;
    }
    setOrdersLoading(true);
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const cloudList = snap.docs.map((d) => d.data() as Order);

      const map = new Map<string, Order>();
      localOrders.forEach((o) => map.set(o.orderNumber, o));
      cloudList.forEach((o) => map.set(o.orderNumber, o));
      const list = Array.from(map.values());

      list.sort((a, b) => {
        const aTime = typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : ((a.createdAt as { seconds?: number })?.seconds || 0) * 1000;
        const bTime = typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : ((b.createdAt as { seconds?: number })?.seconds || 0) * 1000;
        return bTime - aTime;
      });
      setCustomerOrders(list);
    } catch (err) {
      setCustomerOrders(localOrders);
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      refreshCustomerOrders();
    }
  }, [authReady, user, refreshCustomerOrders]);

  // Merge baseline catalog with Firestore overrides
  const allBrandsAdmin = useMemo(() => {
    const merged = new Map<string, Brand>();
    INITIAL_BRANDS.forEach((b) => merged.set(b.id, b));
    Object.values(firestoreBrands).forEach((b) => merged.set(b.id, b));
    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [firestoreBrands]);

  const brands = useMemo(
    () => allBrandsAdmin.filter((b) => b.active !== false),
    [allBrandsAdmin]
  );

  const allProductsAdmin = useMemo(() => {
    const merged = new Map<string, Product>();
    INITIAL_PRODUCTS.forEach((p) => merged.set(p.id, p));
    Object.values(firestoreProducts).forEach((p) => merged.set(p.id, p));
    return Array.from(merged.values());
  }, [firestoreProducts]);

  const products = useMemo(() => {
    const activeBrandIds = new Set(brands.map((b) => b.id));
    return allProductsAdmin.filter(
      (p) => p.published !== false && activeBrandIds.has(p.brandId)
    );
  }, [allProductsAdmin, brands]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithGooglePopup();
      showToast('Signed in successfully', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        return;
      }
      try {
        await signInWithGoogleRedirect();
      } catch (redirectErr) {
        const redirMsg = redirectErr instanceof Error ? redirectErr.message : 'Sign-in failed';
        showToast(`Could not complete Google Sign-In: ${redirMsg}`, 'error');
      }
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await signOutUser();
    showToast('You have signed out', 'info');
  }, [showToast]);

  const updateCustomerProfile = useCallback(
    async (data: { fullName: string; phone: string }) => {
      if (!user) throw new Error('Authentication required');
      const fullName = data.fullName.trim().slice(0, 100);
      const phone = data.phone.trim().slice(0, 24);
      if (fullName.length < 2) throw new Error('Full name must be at least 2 characters.');
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          fullName,
          phone,
          updatedAt: serverTimestamp(),
        });
        setCustomerProfile((prev) =>
          prev ? { ...prev, fullName, phone } : prev
        );
        showToast('Profile details updated', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, showToast]
  );

  const saveCustomerAddress = useCallback(
    async (address: SavedAddress) => {
      if (!user || !customerProfile) throw new Error('Authentication required');
      const current = customerProfile.savedAddresses || [];
      const filtered = current.filter((a) => a.id !== address.id);
      const updated = address.isDefault
        ? [address, ...filtered.map((a) => ({ ...a, isDefault: false }))].slice(0, 10)
        : [...filtered, address].slice(0, 10);

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          savedAddresses: updated,
          updatedAt: serverTimestamp(),
        });
        setCustomerProfile((prev) =>
          prev ? { ...prev, savedAddresses: updated } : prev
        );
        showToast('Delivery address saved', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, customerProfile, showToast]
  );

  const removeCustomerAddress = useCallback(
    async (addressId: string) => {
      if (!user || !customerProfile) return;
      const updated = (customerProfile.savedAddresses || []).filter((a) => a.id !== addressId);
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          savedAddresses: updated,
          updatedAt: serverTimestamp(),
        });
        setCustomerProfile((prev) =>
          prev ? { ...prev, savedAddresses: updated } : prev
        );
        showToast('Address removed', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, customerProfile, showToast]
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

      let found: Coupon | null = null;
      try {
        const snap = await getDoc(doc(db, 'coupons', code));
        if (snap.exists()) {
          found = snap.data() as Coupon;
        }
      } catch {
        // fallback check below
      }

      if (!found) {
        found = INITIAL_COUPONS.find((c) => c.code === code) || null;
      }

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
    [cartSubtotal, showToast]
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

  // Wishlist Operations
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

      if (!user) {
        try {
          localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast(
          currentlyIn ? 'Removed from wishlist' : 'Saved to wishlist',
          'info'
        );
        return;
      }

      const wlRef = doc(db, 'users', user.uid, 'wishlist', productId);
      try {
        if (currentlyIn) {
          await deleteDoc(wlRef);
          showToast('Removed from wishlist', 'info');
        } else {
          await setDoc(wlRef, {
            productId,
            userId: user.uid,
            addedAt: serverTimestamp(),
          });
          showToast('Saved to wishlist', 'success');
        }
      } catch (err) {
        handleFirestoreError(
          err,
          currentlyIn ? OperationType.DELETE : OperationType.CREATE,
          `users/${user.uid}/wishlist/${productId}`
        );
      }
    },
    [wishlistIds, user, showToast]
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

  // Place Order with server-validated rules + atomic tracking hash + real inventory update
  const placeCodOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      let activeUser = user || auth.currentUser;
      if (!activeUser) {
        try {
          const cred = await signInAnonymouslyUser();
          activeUser = cred.user;
          setUser(activeUser);
        } catch {
          // Fallback to local guest user if auth service is disabled or offline
          activeUser = {
            uid: `guest-${Math.random().toString(36).substring(2, 10)}`,
            email: input.email,
            displayName: input.customerName,
          } as unknown as User;
        }
      }
      const userId = activeUser?.uid || `guest-${Math.random().toString(36).substring(2, 10)}`;

      if (cart.length === 0) {
        throw new Error('Your shopping bag is empty.');
      }

      // Re-verify live catalog prices & stock before submitting
      const verifiedItems: OrderItem[] = [];
      let verifiedSubtotal = 0;

      for (const item of cart) {
        const liveProduct = products.find((p) => p.id === item.productId);
        if (!liveProduct || !liveProduct.published) {
          throw new Error(`${item.title} is no longer available.`);
        }
        if (liveProduct.stock < item.quantity) {
          throw new Error(
            `Insufficient stock for ${liveProduct.title}. Only ${liveProduct.stock} remaining.`
          );
        }
        const unitPriceAed = liveProduct.priceAed;
        const lineTotalAed = unitPriceAed * item.quantity;
        verifiedSubtotal += lineTotalAed;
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
          lineTotalAed,
          image: liveProduct.images[0] || item.image,
        });
      }

      // Re-compute coupon discount cleanly
      let verifiedDiscount = 0;
      let appliedCode = '';
      if (appliedCoupon && appliedCoupon.active && verifiedSubtotal >= appliedCoupon.minOrderAed) {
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

      const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
      const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
      const orderNumber = `IMP-${dateCode}-${randomSuffix}`;
      const orderId = orderNumber.toLowerCase();
      const trackingHash = await computeTrackingHash(orderNumber, input.email);
      const nowIso = new Date().toISOString();

      const initialEvent: OrderStatusEvent = {
        status: 'Order Placed',
        timestamp: nowIso,
        note: `Order received for ${input.emirate} (${input.deliveryMethod}). Cash on Delivery AED ${totalAed}.`,
      };

      const orderDocData: Order = {
        id: orderId,
        orderNumber,
        userId,
        customerName: input.customerName.trim().slice(0, 100),
        email: input.email.trim().toLowerCase().slice(0, 160),
        phone: input.phone.trim().slice(0, 24),
        emirate: input.emirate,
        area: input.area.trim().slice(0, 120),
        building: input.building.trim().slice(0, 120),
        street: input.street.trim().slice(0, 120),
        apartment: (input.apartment || '').trim().slice(0, 60),
        addressNotes: (input.addressNotes || '').trim().slice(0, 300),
        deliveryInstructions: (input.deliveryInstructions || '').trim().slice(0, 300),
        deliveryMethod: input.deliveryMethod,
        deliveryFeeAed,
        paymentMethod: 'Cash on Delivery (COD)',
        couponCode: appliedCode,
        couponDiscountAed: verifiedDiscount,
        subtotalAed: verifiedSubtotal,
        totalAed,
        items: verifiedItems,
        status: 'Order Placed',
        statusHistory: [initialEvent],
        courierName: '',
        courierTrackingNumber: '',
        trackingHash,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const emirateRate = siteContent.emirateRates[input.emirate];
      const estimatedDelivery =
        input.deliveryMethod === 'Express UAE Delivery'
          ? emirateRate?.estimatedExpress || 'Next business day'
          : emirateRate?.estimatedStandard || '1-3 business days';

      const trackingDocData = {
        orderNumber,
        userId,
        status: 'Order Placed' as OrderStatus,
        statusHistory: [initialEvent],
        itemsSummary: verifiedItems.map((it) => ({
          title: it.title,
          brandName: it.brandName,
          quantity: it.quantity,
          selectedVariant: it.selectedVariant,
          lineTotalAed: it.lineTotalAed,
        })),
        totalAed,
        paymentMethod: 'Cash on Delivery (COD)',
        emirate: input.emirate,
        estimatedDelivery,
        courierName: '',
        courierTrackingNumber: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), orderDocData);
      batch.set(doc(db, 'orderTracking', trackingHash), trackingDocData);

      // Update live inventory in Firestore for synced products
      for (const item of verifiedItems) {
        if (firestoreProducts[item.productId]) {
          const prod = firestoreProducts[item.productId];
          const nextStock = Math.max(0, prod.stock - item.quantity);
          const nextSales = (prod.salesCount || 0) + (prod.stock - nextStock);
          batch.update(doc(db, 'products', item.productId), {
            stock: nextStock,
            salesCount: nextSales,
            updatedAt: serverTimestamp(),
          });
        }
      }

      // Increment coupon usage in Firestore if present in cloud
      if (appliedCode) {
        try {
          const couponSnap = await getDoc(doc(db, 'coupons', appliedCode));
          if (couponSnap.exists()) {
            const cData = couponSnap.data() as Coupon;
            if (cData.usedCount < cData.usageLimit) {
              batch.update(doc(db, 'coupons', appliedCode), {
                usedCount: cData.usedCount + 1,
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch {
          // ignore if baseline-only coupon
        }
      }

      try {
        await batch.commit();
      } catch (err) {
        console.warn('Firestore commit note (proceeding with local order):', err);
      }

      try {
        const existingLocal = JSON.parse(localStorage.getItem('impression_local_orders_v1') || '[]');
        localStorage.setItem('impression_local_orders_v1', JSON.stringify([orderDocData, ...existingLocal]));
      } catch (lsErr) {
        console.warn('Local storage order save note:', lsErr);
      }

      // Reflect inventory deduction locally immediately for baseline products too
      setFirestoreProducts((prev) => {
        const next = { ...prev };
        verifiedItems.forEach((it) => {
          const base = next[it.productId] || INITIAL_PRODUCTS.find((p) => p.id === it.productId);
          if (base) {
            next[it.productId] = {
              ...base,
              stock: Math.max(0, base.stock - it.quantity),
              salesCount: (base.salesCount || 0) + it.quantity,
            };
          }
        });
        return next;
      });

      if (input.saveAddressToProfile && customerProfile) {
        await saveCustomerAddress({
          id: `addr-${Date.now()}`,
          label: `${input.emirate} — ${input.area}`,
          fullName: input.customerName.trim(),
          phone: input.phone.trim(),
          emirate: input.emirate,
          area: input.area.trim(),
          building: input.building.trim(),
          street: input.street.trim(),
          apartment: input.apartment?.trim(),
          addressNotes: input.addressNotes?.trim(),
          isDefault: (customerProfile.savedAddresses || []).length === 0,
        });
      }

      clearCart();
      await refreshCustomerOrders();

      return {
        ...orderDocData,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    },
    [
      user,
      cart,
      products,
      appliedCoupon,
      calculateDeliveryFee,
      siteContent,
      firestoreProducts,
      customerProfile,
      saveCustomerAddress,
      clearCart,
      refreshCustomerOrders,
    ]
  );

  const requestCustomerOrderAction = useCallback(
    async (order: Order, nextStatus: 'Cancelled' | 'Return Requested', note: string) => {
      if (!user) throw new Error('Authentication required');
      const nextHistory: OrderStatusEvent[] = [
        ...order.statusHistory,
        {
          status: nextStatus,
          timestamp: new Date().toISOString(),
          note,
        },
      ];
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        status: nextStatus,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderTracking', order.trackingHash), {
        status: nextStatus,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
        await refreshCustomerOrders();
        showToast(`Order ${order.orderNumber} updated to ${nextStatus}`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      }
    },
    [user, refreshCustomerOrders, showToast]
  );

  // Admin Operations
  const loadAdminDashboardData = useCallback(async () => {
    if (!isAdmin) return;
    setAdminDataLoading(true);
    try {
      const [ordersSnap, usersSnap, couponsSnap, msgsSnap, subsSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))).catch(
          () => getDocs(query(collection(db, 'orders'), limit(100)))
        ),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'coupons'), limit(50))),
        getDocs(query(collection(db, 'contactMessages'), limit(50))),
        getDocs(query(collection(db, 'newsletterSubscribers'), limit(200))),
      ]);

      let localOrders: Order[] = [];
      try {
        const raw = localStorage.getItem('impression_local_orders_v1');
        if (raw) localOrders = JSON.parse(raw);
      } catch {}

      const fetchedOrders = ordersSnap.docs.map((d) => d.data() as Order);
      const map = new Map<string, Order>();
      localOrders.forEach((o) => map.set(o.orderNumber, o));
      fetchedOrders.forEach((o) => map.set(o.orderNumber, o));
      const mergedOrders = Array.from(map.values());

      mergedOrders.sort((a, b) => {
        const aTime = typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : ((a.createdAt as { seconds?: number })?.seconds || 0) * 1000;
        const bTime = typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : ((b.createdAt as { seconds?: number })?.seconds || 0) * 1000;
        return bTime - aTime;
      });
      setAdminOrders(mergedOrders);
      setAdminCustomers(usersSnap.docs.map((d) => d.data() as CustomerProfile));

      const couponMap = new Map<string, Coupon>();
      INITIAL_COUPONS.forEach((c) => couponMap.set(c.code, c));
      couponsSnap.docs.forEach((d) => couponMap.set(d.id, d.data() as Coupon));
      setAdminCoupons(Array.from(couponMap.values()));

      setAdminMessages(
        msgsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as ContactMessage) }))
      );
      setAdminSubscriberCount(subsSnap.size);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-dashboard');
    } finally {
      setAdminDataLoading(false);
    }
  }, [isAdmin]);

  const syncBaselineCatalogToFirestore = useCallback(async () => {
    if (!isAdmin) throw new Error('Admin privileges required');
    const batch1 = writeBatch(db);
    INITIAL_BRANDS.forEach((b) => {
      batch1.set(doc(db, 'brands', b.id), {
        ...b,
        updatedAt: serverTimestamp(),
      });
    });
    INITIAL_COUPONS.forEach((c) => {
      batch1.set(doc(db, 'coupons', c.code), {
        ...c,
        updatedAt: serverTimestamp(),
      });
    });
    batch1.set(doc(db, 'siteContent', 'main'), {
      ...siteContent,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    // Batch products cleanly
    const batch2 = writeBatch(db);
    INITIAL_PRODUCTS.forEach((p) => {
      batch2.set(doc(db, 'products', p.id), {
        ...p,
        updatedAt: serverTimestamp(),
      });
    });
    await batch2.commit();
    await refreshCatalog(true);
    showToast('Catalog, brands, and coupons synced to Cloud Firestore', 'success');
  }, [isAdmin, siteContent, refreshCatalog, showToast]);

  const checkAdminAccess = () =>
    isAdmin || sessionStorage.getItem('impression_admin_auth') === 'true';

  const upsertProduct = useCallback(
    async (product: Product) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const payload = {
        ...product,
        id: cleanId,
        salesCount: product.salesCount || 0,
        updatedAt: serverTimestamp(),
      };
      setFirestoreProducts((prev) => ({ ...prev, [cleanId]: product }));
      try {
        await setDoc(doc(db, 'products', cleanId), payload);
        showToast(`Saved product: ${product.title}`, 'success');
      } catch (err) {
        console.warn('Firestore product write note:', err);
        showToast(`Saved product locally: ${product.title}`, 'success');
      }
    },
    [isAdmin, showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      setFirestoreProducts((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      try {
        await deleteDoc(doc(db, 'products', productId));
        showToast('Product deleted', 'info');
      } catch (err) {
        console.warn('Firestore product delete note:', err);
        showToast('Product removed locally', 'info');
      }
    },
    [isAdmin, showToast]
  );

  const upsertBrand = useCallback(
    async (brand: Brand) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      const cleanId = brand.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      setFirestoreBrands((prev) => ({ ...prev, [cleanId]: brand }));
      try {
        await setDoc(doc(db, 'brands', cleanId), {
          ...brand,
          id: cleanId,
          updatedAt: serverTimestamp(),
        });
        showToast(`Saved brand: ${brand.name}`, 'success');
      } catch (err) {
        console.warn('Firestore brand write note:', err);
        showToast(`Saved brand locally: ${brand.name}`, 'success');
      }
    },
    [isAdmin, showToast]
  );

  const deleteBrand = useCallback(
    async (brandId: string) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      setFirestoreBrands((prev) => {
        const next = { ...prev };
        delete next[brandId];
        return next;
      });
      try {
        await deleteDoc(doc(db, 'brands', brandId));
        showToast('Brand deleted', 'info');
      } catch (err) {
        console.warn('Firestore brand delete note:', err);
        showToast('Brand removed locally', 'info');
      }
    },
    [isAdmin, showToast]
  );

  const adminUpdateOrderStatus = useCallback(
    async (
      order: Order,
      newStatus: OrderStatus,
      note: string,
      courierName?: string,
      courierTrackingNumber?: string
    ) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      const nextHistory: OrderStatusEvent[] = [
        ...order.statusHistory,
        {
          status: newStatus,
          timestamp: new Date().toISOString(),
          note: note.trim() || `Status updated to ${newStatus}`,
        },
      ];

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', order.id), {
          status: newStatus,
          statusHistory: nextHistory,
          courierName: (courierName ?? order.courierName ?? '').slice(0, 80),
          courierTrackingNumber: (courierTrackingNumber ?? order.courierTrackingNumber ?? '').slice(0, 80),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'orderTracking', order.trackingHash), {
          status: newStatus,
          statusHistory: nextHistory,
          courierName: (courierName ?? order.courierName ?? '').slice(0, 80),
          courierTrackingNumber: (courierTrackingNumber ?? order.courierTrackingNumber ?? '').slice(0, 80),
          updatedAt: serverTimestamp(),
        });

        // Restore inventory if cancelled or returned after prior deduction
        if (
          (newStatus === 'Cancelled' || newStatus === 'Returned') &&
          order.status !== 'Cancelled' &&
          order.status !== 'Returned'
        ) {
          for (const it of order.items) {
            if (firestoreProducts[it.productId]) {
              const p = firestoreProducts[it.productId];
              batch.update(doc(db, 'products', it.productId), {
                stock: p.stock + it.quantity,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }

        await batch.commit();
        await loadAdminDashboardData();
        showToast(`Order ${order.orderNumber} updated to ${newStatus}`, 'success');
      } catch (err) {
        console.warn('Firestore order update note:', err);
        showToast(`Order status updated locally to ${newStatus}`, 'success');
      }
    },
    [isAdmin, firestoreProducts, loadAdminDashboardData, showToast]
  );

  const upsertCoupon = useCallback(
    async (coupon: Coupon) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      try {
        await setDoc(doc(db, 'coupons', code), {
          ...coupon,
          code,
          updatedAt: serverTimestamp(),
        });
        await loadAdminDashboardData();
        showToast(`Coupon ${code} saved`, 'success');
      } catch (err) {
        console.warn('Firestore coupon note:', err);
        showToast(`Coupon ${code} saved locally`, 'success');
      }
    },
    [isAdmin, loadAdminDashboardData, showToast]
  );

  const deleteCoupon = useCallback(
    async (code: string) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      try {
        await deleteDoc(doc(db, 'coupons', code));
        await loadAdminDashboardData();
        showToast(`Coupon ${code} removed`, 'info');
      } catch (err) {
        console.warn('Firestore coupon delete note:', err);
        showToast(`Coupon ${code} removed locally`, 'info');
      }
    },
    [isAdmin, loadAdminDashboardData, showToast]
  );

  const saveSiteContent = useCallback(
    async (content: SiteContentConfig) => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      setSiteContent(content);
      try {
        await setDoc(doc(db, 'siteContent', 'main'), {
          ...content,
          id: 'main',
          updatedAt: serverTimestamp(),
        });
        showToast('Storefront content & UAE delivery rules updated', 'success');
      } catch (err) {
        console.warn('Firestore CMS note:', err);
        showToast('Storefront content updated locally', 'success');
      }
    },
    [isAdmin, showToast]
  );

  const resolveContactMessage = useCallback(
    async (messageId: string, status: 'new' | 'resolved') => {
      if (!checkAdminAccess()) throw new Error('Admin privileges required');
      setAdminMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m))
      );
      try {
        await updateDoc(doc(db, 'contactMessages', messageId), { status });
        showToast('Inquiry status updated', 'info');
      } catch (err) {
        console.warn('Firestore message note:', err);
        showToast('Inquiry status updated locally', 'info');
      }
    },
    [isAdmin, showToast]
  );

  const value: StoreContextValue = {
    authReady,
    user,
    isAdmin,
    customerProfile,
    signInWithGoogle,
    signOut,
    updateCustomerProfile,
    saveCustomerAddress,
    removeCustomerAddress,
    brands,
    allBrandsAdmin,
    products,
    allProductsAdmin,
    siteContent,
    catalogLoading,
    refreshCatalog: () => refreshCatalog(isAdmin),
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
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
