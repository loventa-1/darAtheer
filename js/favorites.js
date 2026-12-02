import { CONFIG } from './config.js';
import { formatPrice } from './cart.js';

const STORAGE_KEY = CONFIG.settings?.storageKeys?.favorites || 'perfume_favorites';

function findProductById(productId) {
  return (CONFIG.products || []).find((item) => String(item.id) === String(productId)) || null;
}

function loadFavoritesFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set();
    const valid = [];
    parsed.forEach((id) => {
      const product = findProductById(id);
      if (product && !seen.has(String(product.id))) {
        seen.add(String(product.id));
        valid.push(product.id);
      }
    });
    return valid;
  } catch {
    return [];
  }
}

function saveFavoritesToStorage(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export class FavoritesManager {
  constructor() {
    this.ids = loadFavoritesFromStorage();
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    saveFavoritesToStorage(this.ids);
    const items = this.getItems();
    this.listeners.forEach((fn) => fn(items));
  }

  has(productId) {
    return this.ids.some((id) => String(id) === String(productId));
  }

  getItems() {
    return this.ids.map((id) => findProductById(id)).filter(Boolean);
  }

  getCount() {
    return this.ids.length;
  }

  toggle(productId) {
    const product = findProductById(productId);
    if (!product) return { ok: false };

    if (this.has(product.id)) {
      this.ids = this.ids.filter((id) => String(id) !== String(product.id));
      this.notify();
      return { ok: true, added: false, product };
    }

    this.ids.push(product.id);
    this.notify();
    return { ok: true, added: true, product };
  }

  remove(productId) {
    const prev = this.ids.length;
    this.ids = this.ids.filter((id) => String(id) !== String(productId));
    if (this.ids.length !== prev) {
      this.notify();
      return true;
    }
    return false;
  }
}

/**
 * Render Favorites drawer list and header counter badge.
 * @param {FavoritesManager} favorites
 */
export function renderFavoritesUI(favorites) {
  const countBadge = document.getElementById('favorites-count');
  const summaryEl = document.getElementById('favorites-items-summary');
  const emptyStateEl = document.getElementById('favorites-empty-state');
  const listEl = document.getElementById('favorites-list');

  const items = favorites.getItems();
  const count = items.length;

  if (countBadge) {
    countBadge.textContent = String(count);
    countBadge.hidden = count === 0;
  }

  if (summaryEl) {
    summaryEl.textContent = count > 0 ? `${count} عطر محفوظ` : 'لا توجد عناصر محفوظة';
  }

  if (!listEl || !emptyStateEl) return;

  if (count === 0) {
    listEl.innerHTML = '';
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;
  const fragment = document.createDocumentFragment();
  const cartEnabled = CONFIG.settings?.enableCart !== false;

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
    removeBtn.dataset.action = 'fav-remove';
    removeBtn.dataset.productId = String(item.id);
    removeBtn.setAttribute('aria-label', `إزالة ${item.name} من المفضلة`);
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    `;

    top.append(title, removeBtn);

    const price = document.createElement('p');
    price.className = 'drawer-item-price';
    price.textContent = formatPrice(item.price);

    const actions = document.createElement('div');
    actions.className = 'drawer-item-actions';

    if (cartEnabled) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.dataset.action = 'fav-add-to-cart';
      addBtn.dataset.productId = String(item.id);
      addBtn.textContent = 'أضف إلى السلة';
      actions.appendChild(addBtn);
    }

    info.append(top, price, actions);
    li.append(img, info);
    fragment.appendChild(li);
  });

  listEl.innerHTML = '';
  listEl.appendChild(fragment);
}
