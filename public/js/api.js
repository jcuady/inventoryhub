/**
 * Front-end ↔ back-end integration layer.
 * Always unwraps the shared JSON envelope: { success, data, meta, error }
 */
const API_BASE = '/api/inventory';

export class ApiError extends Error {
  constructor(payload, status) {
    super(payload?.error?.message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.code = payload?.error?.code;
    this.details = payload?.error?.details;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.etag ? { 'If-None-Match': options.etag } : {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 304) {
    return { notModified: true, etag: res.headers.get('ETag'), cache: res.headers.get('X-Cache') };
  }

  const payload = await res.json();
  if (!res.ok || payload.success === false) {
    throw new ApiError(payload, res.status);
  }

  return {
    data: payload.data,
    meta: payload.meta || {},
    etag: res.headers.get('ETag'),
    cache: res.headers.get('X-Cache'),
  };
}

export function listItems(params = {}) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', params.category);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return request(query ? `?${query}` : '', { etag: params.etag });
}

export function getStats() {
  return request('/stats');
}

export function createItem(body) {
  return request('/', { method: 'POST', body });
}

export function updateItem(id, body) {
  return request(`/${id}`, { method: 'PUT', body });
}

export function deleteItem(id) {
  return request(`/${id}`, { method: 'DELETE' });
}
