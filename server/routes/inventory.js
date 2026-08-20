const express = require('express');
const store = require('../models/inventoryStore');
const { ok, fail } = require('../utils/jsonResponse');
const { createMemoryCache } = require('../utils/cache');
const { validateItem, parseId } = require('../middleware/validate');

const router = express.Router();
const listCache = createMemoryCache({ ttlMs: 4000 });

router.get('/stats', (req, res) => {
  const key = `stats:${store.getCacheVersion()}`;
  const cached = listCache.get(key);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return ok(res, cached);
  }
  const data = store.stats();
  listCache.set(key, data);
  res.set('X-Cache', 'MISS');
  return ok(res, data);
});

router.get('/', (req, res) => {
  const q = String(req.query.q || '');
  const category = String(req.query.category || '');
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const cacheKey = `list:${store.getCacheVersion()}:${q}:${category}:${page}:${limit}`;
  const cached = listCache.get(cacheKey);
  if (cached) {
    res.set('ETag', `"v${cached.meta.cacheVersion}-${page}-${limit}"`);
    res.set('X-Cache', 'HIT');
    if (req.headers['if-none-match'] === res.get('ETag')) {
      return res.status(304).end();
    }
    return ok(res, cached.data, cached.meta);
  }

  const result = store.list({ q, category, page, limit });
  listCache.set(cacheKey, result);
  res.set('ETag', `"v${result.meta.cacheVersion}-${page}-${limit}"`);
  res.set('X-Cache', 'MISS');
  return ok(res, result.data, result.meta);
});

router.get('/:id', parseId, (req, res) => {
  const item = store.getById(req.itemId);
  if (!item) return fail(res, 404, 'NOT_FOUND', 'Inventory item not found');
  return ok(res, item);
});

router.post('/', validateItem(false), (req, res) => {
  if (store.skuTaken(req.body.sku)) {
    return fail(res, 409, 'SKU_CONFLICT', 'An item with this SKU already exists');
  }
  listCache.clear();
  const item = store.create(req.body);
  return ok(res, item, {}, 201);
});

router.put('/:id', parseId, validateItem(true), (req, res) => {
  if (!store.getById(req.itemId)) {
    return fail(res, 404, 'NOT_FOUND', 'Inventory item not found');
  }
  if (req.body.sku && store.skuTaken(req.body.sku, req.itemId)) {
    return fail(res, 409, 'SKU_CONFLICT', 'An item with this SKU already exists');
  }
  listCache.clear();
  const item = store.update(req.itemId, req.body);
  return ok(res, item);
});

router.delete('/:id', parseId, (req, res) => {
  if (!store.remove(req.itemId)) {
    return fail(res, 404, 'NOT_FOUND', 'Inventory item not found');
  }
  listCache.clear();
  return ok(res, { id: req.itemId, deleted: true });
});

module.exports = router;
