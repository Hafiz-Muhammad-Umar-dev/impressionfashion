import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  readImageDataUrl,
  readStore,
  storageMode,
  writeImageDataUrl,
  writeStore,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin1122';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const ORDER_STATUSES = new Set([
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
]);

function text(value, maxLength) {
  return String(value ?? '')
    .trim()
    .slice(0, maxLength);
}

function cleanId(value) {
  return String(value ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120);
}

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function computeTrackingHash(orderNumber, email) {
  const normalized = `${String(orderNumber).trim().toUpperCase()}|${String(email).trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function signToken(store) {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', store.adminSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  if (expected.length !== sig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return false;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return (
      data &&
      data.role === 'admin' &&
      typeof data.exp === 'number' &&
      data.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!verifyToken(token, req.store?.adminSecret)) {
    return res
      .status(401)
      .json({ error: 'Admin login required or session has expired.' });
  }
  next();
}

function createOrderNumber(store, date = new Date()) {
  const dateCode = date.toISOString().slice(2, 10).replace(/-/g, '');
  for (let i = 0; i < 10; i += 1) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
    const candidate = `IMP-${dateCode}-${suffix}`;
    if (!store.orders.some((o) => o.orderNumber === candidate)) {
      return candidate;
    }
  }
  return `IMP-${dateCode}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function sortingTimestamp(order) {
  const t = Date.parse(String(order?.createdAt || ''));
  return Number.isFinite(t) ? t : 0;
}

function sortedOrders(store) {
  return [...store.orders].sort(
    (a, b) => sortingTimestamp(b) - sortingTimestamp(a)
  );
}

function buildItemsSummary(items) {
  return items.map((it) => ({
    title: it.title,
    brandName: it.brandName,
    quantity: it.quantity,
    selectedVariant: it.selectedVariant,
    lineTotalAed: it.lineTotalAed,
  }));
}

function restoreStockForOrder(store, order) {
  for (const it of order.items || []) {
    const override = store.products[it.productId];
    if (override && typeof override.stock === 'number') {
      store.products[it.productId] = {
        ...override,
        stock: override.stock + toNumber(it.quantity, 0),
        updatedAt: new Date().toISOString(),
      };
    }
  }
}

const ah = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'impression-store-api',
    storage: storageMode(),
  });
});

// Serve uploaded product images (no store read needed)
app.get(
  '/api/images/:id',
  ah(async (req, res) => {
    const id = cleanId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Image not found.' });
    const dataUrl = await readImageDataUrl(id);
    if (!dataUrl) return res.status(404).json({ error: 'Image not found.' });
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s.exec(dataUrl);
    if (!match) return res.status(404).json({ error: 'Image not found.' });
    const buffer = Buffer.from(match[2], 'base64');
    res.setHeader('Content-Type', match[1]);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  })
);

// Load fresh store data on every API request (JSON file locally, Upstash/Vercel KV on Vercel)
app.use('/api', (req, _res, next) => {
  readStore()
    .then((store) => {
      req.store = store;
      next();
    })
    .catch(next);
});

// ---------------------------------------------------------------------------
// Public catalog (overrides stored on server, merged with baseline on client)
// ---------------------------------------------------------------------------
app.get('/api/catalog', (req, res) => {
  const store = req.store;
  res.json({
    brands: store.brands,
    products: store.products,
    deletedBrandIds: store.deletedBrandIds,
    deletedProductIds: store.deletedProductIds,
    coupons: store.coupons,
    siteContent: store.siteContent,
  });
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
app.post(
  '/api/orders',
  ah(async (req, res) => {
    const store = req.store;
    const b = req.body || {};
    const customerName = text(b.customerName, 100);
    const email = text(b.email, 160).toLowerCase();
    const phone = text(b.phone, 24);
    const emirate = text(b.emirate, 40);
    const area = text(b.area, 120);
    const building = text(b.building, 120);
    const street = text(b.street, 120);
    const apartment = text(b.apartment, 60);
    const addressNotes = text(b.addressNotes, 300);
    const deliveryInstructions = text(b.deliveryInstructions, 300);
    const deliveryMethod =
      b.deliveryMethod === 'Express UAE Delivery'
        ? 'Express UAE Delivery'
        : 'Standard UAE Delivery';
    const estimatedDelivery = text(b.estimatedDelivery, 80);

    if (customerName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!/^[0-9+\-\s()]{7,24}$/.test(phone)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid UAE mobile number.' });
    }
    if (!emirate || !area || !building || !street) {
      return res
        .status(400)
        .json({ error: 'Please complete your delivery address.' });
    }

    const rawItems = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ error: 'Your shopping bag is empty.' });
    }

    const items = [];
    for (const raw of rawItems) {
      const productId = cleanId(raw.productId);
      const quantity = Math.floor(toNumber(raw.quantity, 0));
      const unitPriceAed = Math.round(toNumber(raw.unitPriceAed, 0) * 100) / 100;
      if (!productId || quantity < 1 || quantity > 100 || unitPriceAed < 0) {
        return res
          .status(400)
          .json({ error: 'One or more items in your bag are invalid.' });
      }
      items.push({
        productId,
        sku: text(raw.sku, 60),
        title: text(raw.title, 160),
        brandId: cleanId(raw.brandId),
        brandName: text(raw.brandName, 120),
        selectedVariant: text(raw.selectedVariant, 60),
        pieceType: text(raw.pieceType, 40),
        quantity,
        unitPriceAed,
        lineTotalAed: Math.round(unitPriceAed * quantity * 100) / 100,
        image: text(raw.image, 500),
      });
    }

    const subtotalAed = items.reduce((sum, it) => sum + it.lineTotalAed, 0);

    let couponCode = text(b.couponCode, 40)
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    let couponDiscountAed = Math.max(
      0,
      Math.round(toNumber(b.couponDiscountAed, 0))
    );
    if (!couponCode) {
      couponDiscountAed = 0;
    }
    const serverCoupon = couponCode ? store.coupons[couponCode] : null;
    if (serverCoupon) {
      if (
        !serverCoupon.active ||
        (serverCoupon.expiryDate &&
          new Date(serverCoupon.expiryDate) < new Date()) ||
        serverCoupon.usedCount >= serverCoupon.usageLimit ||
        subtotalAed < toNumber(serverCoupon.minOrderAed, 0)
      ) {
        couponCode = '';
        couponDiscountAed = 0;
      } else {
        const expectedDiscount =
          serverCoupon.discountType === 'percentage'
            ? Math.round((subtotalAed * serverCoupon.discountValue) / 100)
            : Math.min(serverCoupon.discountValue, subtotalAed);
        couponDiscountAed = Math.min(couponDiscountAed, expectedDiscount);
      }
    }
    if (couponDiscountAed > subtotalAed) {
      couponDiscountAed = subtotalAed;
    }

    const deliveryFeeAed = Math.max(0, Math.round(toNumber(b.deliveryFeeAed, 0)));
    const totalAed = Math.max(0, subtotalAed - couponDiscountAed + deliveryFeeAed);

    const now = new Date().toISOString();
    const orderNumber = createOrderNumber(store);
    const orderId = orderNumber.toLowerCase();
    const trackingHash = computeTrackingHash(orderNumber, email);

    const initialEvent = {
      status: 'Order Placed',
      timestamp: now,
      note: `Order received for ${emirate} (${deliveryMethod}). Cash on Delivery AED ${totalAed}.`,
    };

    const order = {
      id: orderId,
      orderNumber,
      userId: 'guest',
      customerName,
      email,
      phone,
      emirate,
      area,
      building,
      street,
      apartment,
      addressNotes,
      deliveryInstructions,
      deliveryMethod,
      deliveryFeeAed,
      paymentMethod: 'Cash on Delivery (COD)',
      couponCode,
      couponDiscountAed,
      subtotalAed,
      totalAed,
      items,
      status: 'Order Placed',
      statusHistory: [initialEvent],
      courierName: '',
      courierTrackingNumber: '',
      trackingHash,
      estimatedDelivery,
      createdAt: now,
      updatedAt: now,
    };

    const trackingRecord = {
      orderNumber,
      userId: 'guest',
      status: 'Order Placed',
      statusHistory: [initialEvent],
      itemsSummary: buildItemsSummary(items),
      totalAed,
      paymentMethod: 'Cash on Delivery (COD)',
      emirate,
      estimatedDelivery,
      courierName: '',
      courierTrackingNumber: '',
      createdAt: now,
      updatedAt: now,
    };

    store.orders.push(order);
    store.orderTracking[trackingHash] = trackingRecord;

    const stockUpdates = Array.isArray(b.stockUpdates)
      ? b.stockUpdates.slice(0, 50)
      : [];
    for (const su of stockUpdates) {
      const pid = cleanId(su.productId);
      if (!pid) continue;
      const stock = Math.max(0, Math.floor(toNumber(su.stock, NaN)));
      const salesCount = Math.max(0, Math.floor(toNumber(su.salesCount, NaN)));
      if (!Number.isFinite(stock) || !Number.isFinite(salesCount)) continue;
      store.products[pid] = {
        ...(store.products[pid] || {}),
        stock,
        salesCount,
        updatedAt: now,
      };
    }

    if (couponCode && serverCoupon) {
      store.coupons[couponCode] = {
        ...serverCoupon,
        usedCount: toNumber(serverCoupon.usedCount, 0) + 1,
        updatedAt: now,
      };
    }

    await writeStore(store);
    res.status(201).json({ order });
  })
);

app.post('/api/orders/track', (req, res) => {
  const store = req.store;
  const b = req.body || {};
  const orderNumber = text(b.orderNumber, 60).toUpperCase();
  const email = text(b.email, 160).toLowerCase();
  if (!orderNumber || !email) {
    return res
      .status(400)
      .json({ error: 'Please enter both your Order Number and Email Address.' });
  }
  const hash = computeTrackingHash(orderNumber, email);
  const record = store.orderTracking[hash];
  if (!record) {
    return res.status(404).json({
      error:
        'No matching order found. Please check your Order Number (e.g. IMP-...) and email address.',
    });
  }
  res.json({ record });
});

app.post('/api/orders/mine', (req, res) => {
  const store = req.store;
  const b = req.body || {};
  const refs = Array.isArray(b.refs) ? b.refs.slice(0, 100) : [];
  const orders = [];
  for (const ref of refs) {
    const orderNumber = text(ref?.orderNumber, 60).toUpperCase();
    const email = text(ref?.email, 160).toLowerCase();
    if (!orderNumber || !email) continue;
    const found = store.orders.find(
      (o) => o.orderNumber === orderNumber && o.email === email
    );
    if (found && !orders.some((o) => o.id === found.id)) {
      orders.push(found);
    }
  }
  orders.sort((a, b2) => sortingTimestamp(b2) - sortingTimestamp(a));
  res.json({ orders });
});

app.post(
  '/api/orders/:id/action',
  ah(async (req, res) => {
    const store = req.store;
    const id = String(req.params.id || '');
    const b = req.body || {};
    const email = text(b.email, 160).toLowerCase();
    const action = text(b.status, 40);
    const note = text(b.note, 300);

    if (action !== 'Cancelled' && action !== 'Return Requested') {
      return res.status(400).json({ error: 'Unsupported order action.' });
    }

    const order = store.orders.find((o) => o.id === id);
    if (!order || order.email !== email) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (action === 'Cancelled' && order.status !== 'Order Placed') {
      return res.status(400).json({
        error: 'Only orders that have not been confirmed can be cancelled.',
      });
    }
    if (action === 'Return Requested' && order.status !== 'Delivered') {
      return res
        .status(400)
        .json({ error: 'A return can only be requested for delivered orders.' });
    }

    const now = new Date().toISOString();
    const nextHistory = [
      ...(order.statusHistory || []),
      {
        status: action,
        timestamp: now,
        note: note || `Order updated to ${action}`,
      },
    ];

    order.status = action;
    order.statusHistory = nextHistory;
    order.updatedAt = now;

    const tracking = store.orderTracking[order.trackingHash];
    if (tracking) {
      tracking.status = action;
      tracking.statusHistory = nextHistory;
      tracking.updatedAt = now;
    }

    if (action === 'Cancelled') {
      restoreStockForOrder(store, order);
    }

    await writeStore(store);
    res.json({ order });
  })
);

// ---------------------------------------------------------------------------
// Contact messages & newsletter
// ---------------------------------------------------------------------------
app.post(
  '/api/contact',
  ah(async (req, res) => {
    const store = req.store;
    const b = req.body || {};
    const name = text(b.name, 100);
    const email = text(b.email, 160).toLowerCase();
    const phone = text(b.phone, 24);
    const subject = text(b.subject, 160);
    const message = text(b.message, 2000);

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !subject ||
      message.length < 5
    ) {
      return res
        .status(400)
        .json({ error: 'Please complete all required fields correctly.' });
    }

    const entry = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      email,
      phone,
      subject,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    store.contactMessages.unshift(entry);
    await writeStore(store);
    res.status(201).json({ message: entry });
  })
);

app.post(
  '/api/newsletter',
  ah(async (req, res) => {
    const store = req.store;
    const b = req.body || {};
    const email = text(b.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const subId = email.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
    store.newsletterSubscribers[subId] = {
      email,
      subscribedAt: new Date().toISOString(),
    };
    await writeStore(store);
    res.status(201).json({ ok: true });
  })
);

// ---------------------------------------------------------------------------
// Admin auth
// ---------------------------------------------------------------------------
app.post('/api/admin/login', (req, res) => {
  const b = req.body || {};
  const username = text(b.username, 80);
  const password = String(b.password ?? '');
  const usernameOk =
    username.length > 0 &&
    username.length === ADMIN_USERNAME.length &&
    crypto.timingSafeEqual(Buffer.from(username), Buffer.from(ADMIN_USERNAME));
  const passwordOk =
    password.length > 0 &&
    password.length === ADMIN_PASSWORD.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(ADMIN_PASSWORD));

  if (!usernameOk || !passwordOk) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  res.json({ token: signToken(req.store) });
});

// ---------------------------------------------------------------------------
// Admin operations
// ---------------------------------------------------------------------------
app.post(
  '/api/admin/upload',
  requireAdmin,
  ah(async (req, res) => {
    const dataUrl =
      typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match =
      /^data:(image\/(?:png|jpeg|jpg|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/.exec(
        dataUrl
      );
    if (!match) {
      return res.status(400).json({
        error: 'Please upload a valid image file (PNG, JPG, WEBP or GIF).',
      });
    }
    const contentType =
      match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const base64 = match[2].replace(/\s+/g, '');
    const byteSize = Buffer.byteLength(base64, 'base64');
    if (byteSize > 2 * 1024 * 1024) {
      return res
        .status(400)
        .json({ error: 'Image is too large. Please use an image under 2 MB.' });
    }
    const id = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    await writeImageDataUrl(id, `data:${contentType};base64,${base64}`);
    res.status(201).json({ url: `/api/images/${id}` });
  })
);

app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
  const store = req.store;
  const orders = sortedOrders(store);

  const customerMap = new Map();
  for (const o of orders) {
    if (!customerMap.has(o.email)) {
      customerMap.set(o.email, {
        uid: o.email,
        fullName: o.customerName,
        email: o.email,
        phone: o.phone,
        savedAddresses: [],
        ordersCount: 0,
        createdAt: o.createdAt,
      });
    }
    customerMap.get(o.email).ordersCount += 1;
  }

  res.json({
    orders,
    customers: Array.from(customerMap.values()),
    coupons: store.coupons,
    messages: store.contactMessages,
    subscriberCount: Object.keys(store.newsletterSubscribers).length,
  });
});

app.patch(
  '/api/admin/orders/:id/status',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = String(req.params.id || '');
    const b = req.body || {};
    const newStatus = text(b.status, 40);
    if (!ORDER_STATUSES.has(newStatus)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    const order = store.orders.find((o) => o.id === id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const now = new Date().toISOString();
    const note = text(b.note, 300) || `Status updated to ${newStatus}`;
    const nextHistory = [
      ...(order.statusHistory || []),
      { status: newStatus, timestamp: now, note },
    ];
    const courierName = text(b.courierName, 80) || order.courierName || '';
    const courierTrackingNumber =
      text(b.courierTrackingNumber, 80) || order.courierTrackingNumber || '';

    const wasCancelledOrReturned =
      order.status === 'Cancelled' || order.status === 'Returned';

    order.status = newStatus;
    order.statusHistory = nextHistory;
    order.courierName = courierName;
    order.courierTrackingNumber = courierTrackingNumber;
    order.updatedAt = now;

    const tracking = store.orderTracking[order.trackingHash];
    if (tracking) {
      tracking.status = newStatus;
      tracking.statusHistory = nextHistory;
      tracking.courierName = courierName;
      tracking.courierTrackingNumber = courierTrackingNumber;
      tracking.updatedAt = now;
    }

    if (
      (newStatus === 'Cancelled' || newStatus === 'Returned') &&
      !wasCancelledOrReturned
    ) {
      restoreStockForOrder(store, order);
    }

    await writeStore(store);
    res.json({ order });
  })
);

app.put(
  '/api/admin/products/:id',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = cleanId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product id.' });
    const product = req.body && typeof req.body === 'object' ? req.body : null;
    if (!product || !text(product.title, 160)) {
      return res.status(400).json({ error: 'Invalid product payload.' });
    }
    store.products[id] = {
      ...product,
      id,
      updatedAt: new Date().toISOString(),
    };
    store.deletedProductIds = store.deletedProductIds.filter((x) => x !== id);
    await writeStore(store);
    res.json({ product: store.products[id] });
  })
);

app.delete(
  '/api/admin/products/:id',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = cleanId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product id.' });
    delete store.products[id];
    if (!store.deletedProductIds.includes(id)) {
      store.deletedProductIds.push(id);
    }
    await writeStore(store);
    res.json({ ok: true });
  })
);

app.put(
  '/api/admin/brands/:id',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = cleanId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid brand id.' });
    const brand = req.body && typeof req.body === 'object' ? req.body : null;
    if (!brand || !text(brand.name, 160)) {
      return res.status(400).json({ error: 'Invalid brand payload.' });
    }
    store.brands[id] = {
      ...brand,
      id,
      updatedAt: new Date().toISOString(),
    };
    store.deletedBrandIds = store.deletedBrandIds.filter((x) => x !== id);
    await writeStore(store);
    res.json({ brand: store.brands[id] });
  })
);

app.delete(
  '/api/admin/brands/:id',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = cleanId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid brand id.' });
    delete store.brands[id];
    if (!store.deletedBrandIds.includes(id)) {
      store.deletedBrandIds.push(id);
    }
    await writeStore(store);
    res.json({ ok: true });
  })
);

app.put(
  '/api/admin/coupons/:code',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const code = text(req.params.code, 40)
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (!code) return res.status(400).json({ error: 'Invalid coupon code.' });
    const coupon = req.body && typeof req.body === 'object' ? req.body : null;
    if (!coupon) return res.status(400).json({ error: 'Invalid coupon payload.' });
    store.coupons[code] = {
      ...coupon,
      code,
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
    res.json({ coupon: store.coupons[code] });
  })
);

app.delete(
  '/api/admin/coupons/:code',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const code = text(req.params.code, 40).toUpperCase();
    if (!code) return res.status(400).json({ error: 'Invalid coupon code.' });
    delete store.coupons[code];
    await writeStore(store);
    res.json({ ok: true });
  })
);

app.put(
  '/api/admin/site-content',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const content = req.body && typeof req.body === 'object' ? req.body : null;
    if (!content) {
      return res.status(400).json({ error: 'Invalid site content payload.' });
    }
    store.siteContent = {
      ...content,
      id: 'main',
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
    res.json({ siteContent: store.siteContent });
  })
);

app.patch(
  '/api/admin/messages/:id',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const id = String(req.params.id || '');
    const status = text(req.body?.status, 20);
    if (status !== 'new' && status !== 'resolved') {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const msg = store.contactMessages.find((m) => m.id === id);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });
    msg.status = status;
    await writeStore(store);
    res.json({ message: msg });
  })
);

app.post(
  '/api/admin/sync-catalog',
  requireAdmin,
  ah(async (req, res) => {
    const store = req.store;
    const b = req.body || {};
    const now = new Date().toISOString();
    const brandsIn = Array.isArray(b.brands) ? b.brands : [];
    const productsIn = Array.isArray(b.products) ? b.products : [];
    const couponsIn = Array.isArray(b.coupons) ? b.coupons : [];

    store.brands = {};
    for (const brand of brandsIn) {
      const id = cleanId(brand?.id);
      if (id) store.brands[id] = { ...brand, id, updatedAt: now };
    }
    store.products = {};
    for (const product of productsIn) {
      const id = cleanId(product?.id);
      if (id) store.products[id] = { ...product, id, updatedAt: now };
    }
    store.deletedBrandIds = [];
    store.deletedProductIds = [];
    store.coupons = {};
    for (const coupon of couponsIn) {
      const code = text(coupon?.code, 40)
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');
      if (code) store.coupons[code] = { ...coupon, code, updatedAt: now };
    }
    if (b.siteContent && typeof b.siteContent === 'object') {
      store.siteContent = { ...b.siteContent, id: 'main', updatedAt: now };
    }
    await writeStore(store);
    res.json({ ok: true });
  })
);

// ---------------------------------------------------------------------------
// Static SPA hosting for local/VPS `npm start` (not used on Vercel)
// ---------------------------------------------------------------------------
if (process.env.VERCEL !== '1') {
  const distDir = path.join(ROOT, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// JSON parse / generic error handler
app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  console.error('Server error:', err);
  const message =
    process.env.VERCEL === '1'
      ? 'Order storage is temporarily unavailable. Please try again.'
      : 'Internal server error.';
  res.status(500).json({ error: message });
});

export default app;
