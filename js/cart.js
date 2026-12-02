import { CONFIG } from './config.js';

const STORAGE_KEY = CONFIG.settings?.storageKeys?.cart || 'perfume_cart';

/**
 * Format numeric price with configured currency symbol.
 * @param {number} amount
 * @returns {string}
 */
export function formatPrice(amount) {
  const value = Number(amount) || 0;
  const symbol = CONFIG.currency?.symbol || CONFIG.currency?.name || 'ج.م';
  return `${value.toLocaleString('en-US')} ${symbol}`;
}

function findProductById(productId) {
  return (CONFIG.products || []).find((item) => String(item.id) === String(productId)) || null;
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Reconcile against active catalog and enforce positive integer quantities
    return parsed
      .map((entry) => {
        const product = findProductById(entry?.id);
        const qty = Number.parseInt(entry?.quantity, 10);
        if (!product || !Number.isFinite(qty) || qty < 1) return null;
        return { id: product.id, quantity: Math.min(qty, 99) };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function saveCartToStorage(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export class CartManager {
  constructor() {
    this.items = loadCartFromStorage();
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    saveCartToStorage(this.items);
    const snapshot = this.getDetailedItems();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  getDetailedItems() {
    return this.items
      .map((entry) => {
        const product = findProductById(entry.id);
        if (!product) return null;
        const unitPrice = Number(product.price) || 0;
        return {
          ...product,
          quantity: entry.quantity,
          lineTotal: unitPrice * entry.quantity
        };
      })
      .filter(Boolean);
  }

  getTotalCount() {
    return this.items.reduce((sum, entry) => sum + entry.quantity, 0);
  }

  getSubtotal() {
    return this.getDetailedItems().reduce((sum, item) => sum + item.lineTotal, 0);
  }

  getTotal() {
    return this.getSubtotal();
  }

  addItem(productId, quantity = 1) {
    const product = findProductById(productId);
    const validQty = Number.parseInt(quantity, 10);
    if (!product || !Number.isFinite(validQty) || validQty < 1) {
      return { ok: false, reason: 'invalid' };
    }

    const existing = this.items.find((entry) => String(entry.id) === String(product.id));
    if (existing) {
      existing.quantity = Math.min(existing.quantity + validQty, 99);
    } else {
      this.items.push({ id: product.id, quantity: Math.min(validQty, 99) });
    }

    this.notify();
    return { ok: true, product };
  }

  updateQuantity(productId, nextQuantity) {
    const qty = Number.parseInt(nextQuantity, 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return false;
    }

    const entry = this.items.find((item) => String(item.id) === String(productId));
    if (!entry) return false;

    entry.quantity = Math.min(qty, 99);
    this.notify();
    return true;
  }

  increment(productId) {
    const entry = this.items.find((item) => String(item.id) === String(productId));
    if (!entry) return false;
    return this.updateQuantity(productId, entry.quantity + 1);
  }

  decrement(productId) {
    const entry = this.items.find((item) => String(item.id) === String(productId));
    if (!entry || entry.quantity <= 1) return false;
    return this.updateQuantity(productId, entry.quantity - 1);
  }

  removeItem(productId) {
    const prevLength = this.items.length;
    this.items = this.items.filter((item) => String(item.id) !== String(productId));
    if (this.items.length !== prevLength) {
      this.notify();
      return true;
    }
    return false;
  }
}

/**
 * Render the Shopping Cart drawer DOM and counter badge.
 * @param {CartManager} cart
 */
export function renderCartUI(cart) {
  const countBadge = document.getElementById('cart-count');
  const summaryEl = document.getElementById('cart-items-summary');
  const emptyStateEl = document.getElementById('cart-empty-state');
  const listEl = document.getElementById('cart-list');
  const footerEl = document.getElementById('cart-drawer-footer');
  const subtotalEl = document.getElementById('cart-subtotal');
  const totalEl = document.getElementById('cart-total');

  const items = cart.getDetailedItems();
  const totalCount = cart.getTotalCount();
  const subtotal = cart.getSubtotal();
  const total = cart.getTotal();

  if (countBadge) {
    countBadge.textContent = String(totalCount);
    countBadge.hidden = totalCount === 0;
  }

  if (summaryEl) {
    summaryEl.textContent = totalCount > 0 ? `${totalCount} منتج` : 'لا توجد منتجات';
  }

  if (!listEl || !emptyStateEl || !footerEl) return;

  if (items.length === 0) {
    listEl.innerHTML = '';
    emptyStateEl.hidden = false;
    footerEl.hidden = true;
    return;
  }

  emptyStateEl.hidden = true;
  footerEl.hidden = false;

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'drawer-item';
    li.dataset.productId = String(item.id);

    const img = document.createElement('img');
    img.className = 'drawer-item-img';
    img.src = item.image;
    img.alt = item.name;
    img.width = 76;
    img.height = 98;
    img.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'drawer-item-info';

    const top = document.createElement('div');
    top.className = 'drawer-item-top';

    const title = document.createElement('h3');
    title.className = 'drawer-item-title';
    title.textContent = item.name;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'item-remove-btn';
    removeBtn.dataset.action = 'cart-remove';
    removeBtn.dataset.productId = String(item.id);
    removeBtn.setAttribute('aria-label', `إزالة ${item.name} من السلة`);
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
        <path d="M10 11v6M14 11v6"></path>
      </svg>
    `;

    top.append(title, removeBtn);

    const unitPrice = document.createElement('p');
    unitPrice.className = 'drawer-item-price';
    unitPrice.textContent = `السعر: ${formatPrice(item.price)}`;

    const actions = document.createElement('div');
    actions.className = 'drawer-item-actions';

    const qtyControl = document.createElement('div');
    qtyControl.className = 'qty-control';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'qty-btn';
    decBtn.dataset.action = 'cart-dec';
    decBtn.dataset.productId = String(item.id);
    decBtn.textContent = '−';
    decBtn.disabled = item.quantity <= 1;
    decBtn.setAttribute('aria-label', `تقليل كمية ${item.name}`);

    const qtyVal = document.createElement('span');
    qtyVal.className = 'qty-value';
    qtyVal.textContent = String(item.quantity);
    qtyVal.setAttribute('aria-label', `الكمية الحالية ${item.quantity}`);

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'qty-btn';
    incBtn.dataset.action = 'cart-inc';
    incBtn.dataset.productId = String(item.id);
    incBtn.textContent = '+';
    incBtn.setAttribute('aria-label', `زيادة كمية ${item.name}`);

    qtyControl.append(decBtn, qtyVal, incBtn);

    const lineTotal = document.createElement('span');
    lineTotal.className = 'drawer-item-subtotal';
    lineTotal.textContent = formatPrice(item.lineTotal);

    actions.append(qtyControl, lineTotal);
    info.append(top, unitPrice, actions);
    li.append(img, info);
    fragment.appendChild(li);
  });

  listEl.innerHTML = '';
  listEl.appendChild(fragment);

  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
  if (totalEl) totalEl.textContent = formatPrice(total);
}
