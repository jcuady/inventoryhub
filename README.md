# InventoryHub

Full-stack inventory management app that connects a browser UI to an Express API. Built and refined with **Microsoft Copilot** across four integration activities: generate/refine integration code, debug FE↔BE issues, design JSON contracts, and optimize performance.

## Rubric coverage

| Points | Requirement | Evidence |
|--------|-------------|----------|
| 5 | Public GitHub repository | This repo |
| 5 | Frontend ↔ backend integration | `public/js/api.js` + `public/js/app.js` ↔ `server/routes/inventory.js` |
| 5 | Debug integration issues with Copilot | [Debugging notes](#debugging-integration-issues-with-copilot) |
| 5 | JSON structures for API communication | [JSON contract](#json-contract) + `server/utils/jsonResponse.js` |
| 5 | Performance optimization | Cache, ETag, compression, debounced search |
| 5 | Reflective Copilot summary | [COPILOT_REFLECTION.md](./COPILOT_REFLECTION.md) |

## Quick start

```bash
npm install
npm start
```

Open **http://localhost:4000**

```bash
npm test
```

## Architecture

```
Browser (public/)  --JSON fetch-->  Express (/api/inventory)
       ^                                |
       |         same origin            |
       +-------- static files ----------+
```

- **Frontend:** vanilla ES modules — search, filter, create/update/delete inventory rows
- **Backend:** Express REST API with shared success/error JSON envelope
- **Store:** in-memory inventory (seeded demo catalog)

## JSON contract

Every API response follows one shape so the UI never guesses:

**Success**
```json
{
  "success": true,
  "data": { },
  "meta": {
    "timestamp": "2026-08-20T17:00:00.000Z",
    "total": 6,
    "page": 1,
    "limit": 20,
    "cacheVersion": 3
  }
}
```

**Error**
```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid item payload",
    "details": ["quantity must be an integer >= 0"]
  },
  "meta": { "timestamp": "..." }
}
```

### Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness |
| GET | `/api/inventory` | List (`q`, `category`, `page`, `limit`) |
| GET | `/api/inventory/stats` | Dashboard aggregates |
| GET | `/api/inventory/:id` | Single item |
| POST | `/api/inventory` | Create |
| PUT | `/api/inventory/:id` | Update |
| DELETE | `/api/inventory/:id` | Delete |

**Item payload**
```json
{
  "name": "Wireless Mouse",
  "sku": "ACC-1001",
  "category": "Accessories",
  "quantity": 42,
  "price": 24.99,
  "lowStockThreshold": 10
}
```

## Performance optimizations (Copilot-assisted)

1. **gzip compression** (`compression` middleware) — smaller JSON over the wire  
2. **In-memory list/stats cache** with version stamp — repeated identical queries return `X-Cache: HIT`  
3. **ETag + `If-None-Match`** — client can receive `304 Not Modified`  
4. **Debounced search (280ms)** — fewer requests while typing  
5. **Same-origin static hosting** — no extra CORS preflights in normal use  
6. **Pagination** — list payloads capped (`limit` max 50)

## Debugging integration issues with Copilot

Issues resolved while wiring FE and BE:

1. **Form numbers arriving as strings** → UI now sends `Number(...)`; API validates with `Number.isInteger` / `typeof === 'number'`.
2. **SKU conflict on self-update** → uniqueness check excludes current item id.
3. **UI breaking on error responses** → `api.js` always reads the envelope and throws `ApiError` with `details` for inline form messages.
4. **Stale list after mutations** → mutations clear server cache; client clears ETag and force-refreshes.

## Project structure

```
server/           Express app, routes, store, JSON helpers
public/           UI (HTML/CSS/JS modules)
test/             Integration tests for JSON + cache behavior
COPILOT_REFLECTION.md
```

## License

MIT
