import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DATA_FILE =
  process.env.DATA_FILE || path.join(ROOT, 'data', 'store.json');
const STORE_KEY = process.env.REDIS_STORE_KEY || 'impression_store_v1';

export function createEmptyStore() {
  return {
    brands: {},
    products: {},
    deletedBrandIds: [],
    deletedProductIds: [],
    coupons: {},
    siteContent: null,
    orders: [],
    orderTracking: {},
    contactMessages: [],
    newsletterSubscribers: {},
    adminSecret: crypto.randomBytes(32).toString('hex'),
  };
}

function getRedisConfig() {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function storageMode() {
  return getRedisConfig() ? 'redis' : 'file';
}

async function redisGet(redis, key) {
  const res = await fetch(`${redis.url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${redis.token}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Storage error (GET ${res.status}).`);
  }
  const data = await res.json();
  return typeof data?.result === 'string' ? data.result : null;
}

async function redisSet(redis, key, value) {
  const res = await fetch(`${redis.url}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${redis.token}` },
    body: value,
  });
  if (!res.ok) {
    throw new Error(`Storage error (SET ${res.status}).`);
  }
}

function normalizeStore(parsed) {
  const base = createEmptyStore();
  if (!parsed || typeof parsed !== 'object') return { store: base, needsPersist: true };
  const store = { ...base, ...parsed };
  if (!Array.isArray(store.deletedBrandIds)) store.deletedBrandIds = [];
  if (!Array.isArray(store.deletedProductIds)) store.deletedProductIds = [];
  if (!Array.isArray(store.orders)) store.orders = [];
  if (!Array.isArray(store.contactMessages)) store.contactMessages = [];
  if (!store.orderTracking || typeof store.orderTracking !== 'object') {
    store.orderTracking = {};
  }
  if (!store.newsletterSubscribers || typeof store.newsletterSubscribers !== 'object') {
    store.newsletterSubscribers = {};
  }
  return { store, needsPersist: !parsed.adminSecret };
}

export async function readStore() {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisGet(redis, STORE_KEY);
    if (raw) {
      try {
        const { store, needsPersist } = normalizeStore(JSON.parse(raw));
        if (needsPersist) await redisSet(redis, STORE_KEY, JSON.stringify(store));
        return store;
      } catch {
        // corrupted value — reset below
      }
    }
    const fresh = createEmptyStore();
    await redisSet(redis, STORE_KEY, JSON.stringify(fresh));
    return fresh;
  }

  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const { store, needsPersist } = normalizeStore(JSON.parse(raw));
    if (needsPersist) await writeStore(store);
    return store;
  } catch {
    const fresh = createEmptyStore();
    await writeStore(fresh);
    return fresh;
  }
}

export async function writeStore(store) {
  const redis = getRedisConfig();
  if (redis) {
    await redisSet(redis, STORE_KEY, JSON.stringify(store));
    return;
  }
  const dir = path.dirname(DATA_FILE);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

// Product images are stored separately from the main JSON store so catalog
// requests stay lightweight.
const IMAGE_KEY_PREFIX = 'impression_img_';
const IMAGE_DIR = path.join(path.dirname(DATA_FILE), 'images');

export async function writeImageDataUrl(id, dataUrl) {
  const redis = getRedisConfig();
  if (redis) {
    await redisSet(redis, IMAGE_KEY_PREFIX + id, dataUrl);
    return;
  }
  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  fs.writeFileSync(path.join(IMAGE_DIR, `${id}.txt`), dataUrl, 'utf8');
}

export async function readImageDataUrl(id) {
  const redis = getRedisConfig();
  if (redis) {
    return redisGet(redis, IMAGE_KEY_PREFIX + id);
  }
  try {
    return fs.readFileSync(path.join(IMAGE_DIR, `${id}.txt`), 'utf8');
  } catch {
    return null;
  }
}
