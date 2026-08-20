import { listItems, getStats, createItem, updateItem, deleteItem, ApiError } from './api.js';

const els = {
  rows: document.getElementById('rows'),
  empty: document.getElementById('empty'),
  stats: document.getElementById('stats'),
  search: document.getElementById('search'),
  category: document.getElementById('category'),
  refresh: document.getElementById('refresh'),
  form: document.getElementById('itemForm'),
  formTitle: document.getElementById('formTitle'),
  formError: document.getElementById('formError'),
  editId: document.getElementById('editId'),
  cancelEdit: document.getElementById('cancelEdit'),
  cacheHint: document.getElementById('cacheHint'),
  name: document.getElementById('name'),
  sku: document.getElementById('sku'),
  formCategory: document.getElementById('formCategory'),
  quantity: document.getElementById('quantity'),
  price: document.getElementById('price'),
  threshold: document.getElementById('threshold'),
};

let lastEtag = null;
let lastItems = [];

/** Debounce search to avoid spamming the API on every keystroke (perf). */
function debounce(fn, ms = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function money(n) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n);
}

function renderStats(data) {
  els.stats.innerHTML = [
    ['Items', data.itemCount],
    ['Units', data.totalUnits],
    ['Low stock', data.lowStockCount],
    ['Value', money(data.totalInventoryValue)],
  ]
    .map(([label, value]) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`)
    .join('');
}

function renderRows(items) {
  lastItems = items;
  els.rows.innerHTML = items
    .map(
      (item) => `
      <tr data-id="${item.id}">
        <td class="sku">${item.sku}</td>
        <td>${item.name}${item.lowStock ? '<span class="badge">Low</span>' : ''}</td>
        <td>${item.category}</td>
        <td>${item.quantity}</td>
        <td>${money(item.price)}</td>
        <td>
          <button type="button" class="ghost edit" data-id="${item.id}">Edit</button>
          <button type="button" class="danger del" data-id="${item.id}">Delete</button>
        </td>
      </tr>`
    )
    .join('');
  els.empty.classList.toggle('hidden', items.length > 0);
}

async function loadCatalog({ force = false } = {}) {
  const params = {
    q: els.search.value.trim(),
    category: els.category.value,
    limit: 50,
    etag: force ? null : lastEtag,
  };

  try {
    const result = await listItems(params);
    if (result.notModified) {
      els.cacheHint.textContent = `304 · cache ${result.cache || 'HIT'}`;
      return;
    }
    lastEtag = result.etag;
    renderRows(result.data);
    els.cacheHint.textContent = `${result.cache || 'MISS'} · v${result.meta.cacheVersion ?? '—'} · ${result.meta.total ?? result.data.length} items`;
  } catch (err) {
    els.cacheHint.textContent = err.message;
  }
}

async function loadStats() {
  try {
    const { data } = await getStats();
    renderStats(data);
  } catch {
    /* ignore transient stats errors */
  }
}

async function refreshAll(force = false) {
  await Promise.all([loadCatalog({ force }), loadStats()]);
}

function resetForm() {
  els.form.reset();
  els.editId.value = '';
  els.threshold.value = '5';
  els.formTitle.textContent = 'Add item';
  els.cancelEdit.classList.add('hidden');
  els.formError.textContent = '';
}

function fillForm(item) {
  els.editId.value = String(item.id);
  els.name.value = item.name;
  els.sku.value = item.sku;
  els.formCategory.value = item.category;
  els.quantity.value = String(item.quantity);
  els.price.value = String(item.price);
  els.threshold.value = String(item.lowStockThreshold);
  els.formTitle.textContent = `Edit ${item.sku}`;
  els.cancelEdit.classList.remove('hidden');
  els.formError.textContent = '';
}

els.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.formError.textContent = '';

  const body = {
    name: els.name.value,
    sku: els.sku.value,
    category: els.formCategory.value,
    quantity: Number(els.quantity.value),
    price: Number(els.price.value),
    lowStockThreshold: Number(els.threshold.value),
  };

  try {
    if (els.editId.value) {
      await updateItem(els.editId.value, body);
    } else {
      await createItem(body);
    }
    resetForm();
    lastEtag = null;
    await refreshAll(true);
  } catch (err) {
    if (err instanceof ApiError && err.details?.length) {
      els.formError.textContent = err.details.join(' · ');
    } else {
      els.formError.textContent = err.message;
    }
  }
});

els.rows.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.classList.contains('edit')) {
    const item = lastItems.find((i) => i.id === id);
    if (item) fillForm(item);
    return;
  }
  if (btn.classList.contains('del')) {
    if (!confirm('Delete this item?')) return;
    try {
      await deleteItem(id);
      lastEtag = null;
      await refreshAll(true);
    } catch (err) {
      alert(err.message);
    }
  }
});

els.cancelEdit.addEventListener('click', resetForm);
els.refresh.addEventListener('click', () => refreshAll(true));
els.category.addEventListener('change', () => {
  lastEtag = null;
  loadCatalog({ force: true });
});
els.search.addEventListener('input', debounce(() => {
  lastEtag = null;
  loadCatalog({ force: true });
}, 280));

refreshAll(true);
