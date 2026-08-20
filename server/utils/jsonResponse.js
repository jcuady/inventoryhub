/**
 * Standard JSON response envelope for InventoryHub API communication.
 * Frontend always expects: { success, data, meta?, error? }
 */
function ok(res, data, meta = {}, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
}

function fail(res, status, code, message, details) {
  return res.status(status).json({
    success: false,
    data: null,
    error: {
      code,
      message,
      details: details || undefined,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

module.exports = { ok, fail };
