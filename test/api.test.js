const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server/index');
const store = require('../server/models/inventoryStore');

async function request(app, method, path, body) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    return { status: res.status, json, headers: res.headers };
  } finally {
    await new Promise((r) => server.close(r));
  }
}

describe('InventoryHub API integration', () => {
  let app;

  before(() => {
    store.seed();
    app = createApp();
  });

  it('returns structured JSON health payload', async () => {
    const res = await request(app, 'GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.status, 'ok');
    assert.ok(res.json.meta.timestamp);
  });

  it('lists inventory with envelope + pagination meta', async () => {
    const res = await request(app, 'GET', '/api/inventory?limit=2');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.ok(Array.isArray(res.json.data));
    assert.equal(res.json.data.length, 2);
    assert.ok(res.json.meta.total >= 2);
    assert.ok(res.headers.get('etag'));
  });

  it('creates item with valid JSON body', async () => {
    const res = await request(app, 'POST', '/api/inventory', {
      name: 'Docking Station',
      sku: 'ACC-1999',
      category: 'Accessories',
      quantity: 9,
      price: 89.99,
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.sku, 'ACC-1999');
  });

  it('rejects invalid JSON payloads with error envelope', async () => {
    const res = await request(app, 'POST', '/api/inventory', {
      name: 'X',
      sku: '!!',
      category: 'Accessories',
      quantity: -1,
      price: -3,
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.success, false);
    assert.equal(res.json.error.code, 'VALIDATION_ERROR');
    assert.ok(res.json.error.details.length > 0);
  });

  it('serves second list request from cache', async () => {
    const first = await request(app, 'GET', '/api/inventory?q=Mouse');
    assert.equal(first.headers.get('x-cache'), 'MISS');
    const second = await request(app, 'GET', '/api/inventory?q=Mouse');
    assert.equal(second.headers.get('x-cache'), 'HIT');
  });
});
