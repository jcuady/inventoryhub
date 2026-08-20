/**
 * Short-lived response cache keyed by URL + cacheVersion.
 * Cuts repeat list/stats work when inventory has not changed.
 */
function createMemoryCache({ ttlMs = 5000 } = {}) {
  const store = new Map();

  function get(key) {
    const hit = store.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAt) {
      store.delete(key);
      return null;
    }
    return hit.value;
  }

  function set(key, value) {
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  function clear() {
    store.clear();
  }

  return { get, set, clear };
}

module.exports = { createMemoryCache };
