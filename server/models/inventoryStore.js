/**
 * In-memory inventory store with lightweight cache invalidation.
 * ponytail: Map + version stamp — enough for demo; swap for DB + Redis later.
 */
const items = new Map();
let nextId = 1;
let cacheVersion = 1;

function bump() {
  cacheVersion += 1;
}

function getCacheVersion() {
  return cacheVersion;
}

function seed() {
  items.clear();
  nextId = 1;
  const samples = [
    { name: 'Wireless Mouse', sku: 'ACC-1001', category: 'Accessories', quantity: 42, price: 24.99, lowStockThreshold: 10 },
    { name: 'USB-C Hub', sku: 'ACC-1002', category: 'Accessories', quantity: 18, price: 49.5, lowStockThreshold: 8 },
    { name: 'Mechanical Keyboard', sku: 'INP-2001', category: 'Input', quantity: 7, price: 119.0, lowStockThreshold: 10 },
    { name: '27" Monitor', sku: 'DSP-3001', category: 'Displays', quantity: 12, price: 279.99, lowStockThreshold: 5 },
    { name: 'Laptop Stand', sku: 'ACC-1003', category: 'Accessories', quantity: 55, price: 39.0, lowStockThreshold: 15 },
    { name: 'Noise-Cancel Headset', sku: 'AUD-4001', category: 'Audio', quantity: 3, price: 149.99, lowStockThreshold: 6 },
  ];
  for (const s of samples) {
    const id = nextId++;
    items.set(id, { id, updatedAt: new Date().toISOString(), ...s });
  }
  bump();
}

function list({ q = '', category = '', page = 1, limit = 20 } = {}) {
  let rows = Array.from(items.values());

  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(needle) ||
        r.sku.toLowerCase().includes(needle)
    );
  }
  if (category) {
    rows = rows.filter((r) => r.category.toLowerCase() === category.toLowerCase());
  }

  const total = rows.length;
  const start = (page - 1) * limit;
  const data = rows.slice(start, start + limit).map((item) => ({
    ...item,
    lowStock: item.quantity <= item.lowStockThreshold,
  }));

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      cacheVersion: getCacheVersion(),
    },
  };
}

function getById(id) {
  const item = items.get(id);
  if (!item) return null;
  return { ...item, lowStock: item.quantity <= item.lowStockThreshold };
}

function create(payload) {
  const id = nextId++;
  const item = {
    id,
    name: payload.name,
    sku: payload.sku.toUpperCase(),
    category: payload.category,
    quantity: payload.quantity,
    price: payload.price,
    lowStockThreshold: payload.lowStockThreshold ?? 5,
    updatedAt: new Date().toISOString(),
  };
  items.set(id, item);
  bump();
  return getById(id);
}

function update(id, payload) {
  const existing = items.get(id);
  if (!existing) return null;
  const item = {
    ...existing,
    name: payload.name ?? existing.name,
    sku: payload.sku ? payload.sku.toUpperCase() : existing.sku,
    category: payload.category ?? existing.category,
    quantity: payload.quantity ?? existing.quantity,
    price: payload.price ?? existing.price,
    lowStockThreshold: payload.lowStockThreshold ?? existing.lowStockThreshold,
    updatedAt: new Date().toISOString(),
  };
  items.set(id, item);
  bump();
  return getById(id);
}

function remove(id) {
  const ok = items.delete(id);
  if (ok) bump();
  return ok;
}

function skuTaken(sku, excludeId = null) {
  const target = sku.toUpperCase();
  for (const item of items.values()) {
    if (item.sku === target && item.id !== excludeId) return true;
  }
  return false;
}

function stats() {
  const all = Array.from(items.values());
  const lowStockCount = all.filter((i) => i.quantity <= i.lowStockThreshold).length;
  const totalValue = all.reduce((sum, i) => sum + i.quantity * i.price, 0);
  return {
    itemCount: all.length,
    lowStockCount,
    totalUnits: all.reduce((s, i) => s + i.quantity, 0),
    totalInventoryValue: Number(totalValue.toFixed(2)),
    cacheVersion: getCacheVersion(),
  };
}

module.exports = {
  seed,
  list,
  getById,
  create,
  update,
  remove,
  skuTaken,
  stats,
  getCacheVersion,
};
