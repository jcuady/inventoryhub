function validateItem(partial = false) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];

    const need = (field) => !partial || body[field] !== undefined;

    if (need('name')) {
      if (typeof body.name !== 'string' || body.name.trim().length < 2) {
        errors.push('name must be a string with at least 2 characters');
      }
    }
    if (need('sku')) {
      if (typeof body.sku !== 'string' || !/^[A-Za-z0-9-]{4,20}$/.test(body.sku.trim())) {
        errors.push('sku must be 4–20 alphanumeric/hyphen characters');
      }
    }
    if (need('category')) {
      if (typeof body.category !== 'string' || body.category.trim().length < 2) {
        errors.push('category is required');
      }
    }
    if (need('quantity')) {
      if (!Number.isInteger(body.quantity) || body.quantity < 0) {
        errors.push('quantity must be an integer >= 0');
      }
    }
    if (need('price')) {
      if (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0) {
        errors.push('price must be a number >= 0');
      }
    }
    if (body.lowStockThreshold !== undefined) {
      if (!Number.isInteger(body.lowStockThreshold) || body.lowStockThreshold < 0) {
        errors.push('lowStockThreshold must be an integer >= 0');
      }
    }

    if (!partial && ['name', 'sku', 'category', 'quantity', 'price'].some((k) => body[k] === undefined)) {
      errors.push('name, sku, category, quantity, and price are required');
    }

    if (partial && Object.keys(body).length === 0) {
      errors.push('provide at least one field to update');
    }

    if (errors.length) {
      req.validationErrors = [...new Set(errors)];
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Invalid item payload', details: req.validationErrors });
    }

    if (typeof body.name === 'string') body.name = body.name.trim();
    if (typeof body.sku === 'string') body.sku = body.sku.trim();
    if (typeof body.category === 'string') body.category = body.category.trim();
    req.body = body;
    next();
  };
}

function parseId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return next({ status: 400, code: 'INVALID_ID', message: 'id must be a positive integer' });
  }
  req.itemId = id;
  next();
}

module.exports = { validateItem, parseId };
