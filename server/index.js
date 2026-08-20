const path = require('path');
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const inventoryRouter = require('./routes/inventory');
const store = require('./models/inventoryStore');
const { fail } = require('./utils/jsonResponse');

function createApp() {
  const app = express();

  // Performance: gzip JSON/HTML for faster payloads over the wire
  app.use(compression());
  app.use(cors());
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      data: { status: 'ok', service: 'inventoryhub' },
      meta: { timestamp: new Date().toISOString() },
    });
  });

  app.use('/api/inventory', inventoryRouter);

  // Serve optimized frontend (same origin → no CORS round-trips in production mode)
  app.use(express.static(path.join(__dirname, '..', 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0,
    etag: true,
  }));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  });

  app.use((err, req, res, next) => {
    if (err.status) {
      return fail(res, err.status, err.code || 'ERROR', err.message, err.details);
    }
    console.error('[error]', err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Unexpected server error');
  });

  return app;
}

function boot() {
  store.seed();
  return createApp();
}

module.exports = { createApp, boot };
