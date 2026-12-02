import { CONFIG } from './config.js';
import { formatPrice } from './cart.js';

let activeCategory = 'ALL';

const HEART_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
  </svg>
`;

const CART_PLUS_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <path d="M16 10a4 4 0 0 1-8 0"></path>
  </svg>
`;

function getDiscountPercentage(price, oldPrice) {
  const current = Number(price);
  const previous = Number(oldPrice);
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= current || previous <= 0) {
    return 0;
  }
  return Math.round(((previous - current) / previous) * 100);
}

function getUniqueCategories(products) {
  const seen = new Set();
  const categories = [];
  products.forEach((product) => {
    const cat = typeof product.category === 'string' ? product.category.trim() : '';
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      categories.push(cat);
    }
  });
  return categories;
}

/**
 * Render category filter tabs if enabled and multiple categories exist.
 */
export function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const enabled = CONFIG.settings?.enableCategoryFilter !== false;
  const products = Array.isArray(CONFIG.products) ? CONFIG.products : [];
  const categories = getUniqueCategories(products);

  if (!enabled || categories.length <= 1) {
    container.innerHTML = '';
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const allLabel = CONFIG.productsSection?.allCategoryLabel || 'الكل';
  const fragment = document.createDocumentFragment();

  const createBtn = (key, label) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-btn${activeCategory === key ? ' is-active' : ''}`;
    btn.dataset.category = key;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(activeCategory === key));
    btn.textContent = label;
    return btn;
  };

  fragment.appendChild(createBtn('ALL', allLabel));
  categories.forEach((cat) => fragment.appendChild(createBtn(cat, cat)));

  container.innerHTML = '';
  container.appendChild(fragment);
}

/**
 * Render product grid based on active category filter.
 * @param {import('./favorites.js').FavoritesManager} favorites
 */
export function renderProductsGrid(favorites) {
  const gridEl = document.getElementById('products-grid');
  const emptyEl = document.getElementById('products-empty');
  if (!gridEl) return;

  const allProducts = Array.isArray(CONFIG.products) ? CONFIG.products : [];
  const filtered =
    activeCategory === 'ALL'
      ? allProducts
      : allProducts.filter((p) => (p.category || '').trim() === activeCategory);

  if (filtered.length === 0) {
    gridEl.innerHTML = '';
    if (emptyEl) emptyEl.hidden = false;
    return;
  }

  if (emptyEl) emptyEl.hidden = true;

  const cartEnabled = CONFIG.settings?.enableCart !== false;
  const favEnabled = CONFIG.settings?.enableFavorites !== false;
  const fragment = document.createDocumentFragment();

  filtered.forEach((product) => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.productId = String(product.id);

    const media = document.createElement('div');
    media.className = 'product-media';

    const imgBtn = document.createElement('button');
    imgBtn.type = 'button';
    imgBtn.className = 'product-image-trigger';
    imgBtn.dataset.action = 'quick-view';
    imgBtn.dataset.productId = String(product.id);
    imgBtn.setAttribute('aria-label', `عرض تفاصيل ${product.name}`);

    const img = document.createElement('img');
    img.className = 'product-image';
    img.src = product.image;
    img.alt = product.name;
    img.width = 750;
    img.height = 1000;
    img.loading = 'lazy';
    img.decoding = 'async';
    imgBtn.appendChild(img);
    media.appendChild(imgBtn);

    // Badges
    const discountPct = getDiscountPercentage(product.price, product.oldPrice);
    if ((product.isOnSale && discountPct > 0) || discountPct > 0 || product.isFeatured) {
      const badgesWrap = document.createElement('div');
      badgesWrap.className = 'product-badges';

      if (discountPct > 0) {
        const saleBadge = document.createElement('span');
        saleBadge.className = 'badge badge-sale';
        saleBadge.textContent = `خصم ${discountPct}%`;
        badgesWrap.appendChild(saleBadge);
      } else if (product.isOnSale) {
        const saleBadge = document.createElement('span');
        saleBadge.className = 'badge badge-sale';
        saleBadge.textContent = 'عرض خاص';
        badgesWrap.appendChild(saleBadge);
      }

      if (product.isFeatured) {
        const featBadge = document.createElement('span');
        featBadge.className = 'badge badge-featured';
        featBadge.textContent = 'مميز';
        badgesWrap.appendChild(featBadge);
      }

      media.appendChild(badgesWrap);
    }

    // Favorite Toggle Button
    if (favEnabled) {
      const isFav = favorites.has(product.id);
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = `fav-card-btn${isFav ? ' is-active' : ''}`;
      favBtn.dataset.action = 'toggle-favorite';
      favBtn.dataset.productId = String(product.id);
      favBtn.setAttribute('aria-pressed', String(isFav));
      favBtn.setAttribute(
        'aria-label',
        isFav ? `إزالة ${product.name} من المفضلة` : `إضافة ${product.name} إلى المفضلة`
      );
      favBtn.innerHTML = HEART_SVG;
      media.appendChild(favBtn);
    }

    // Body
    const body = document.createElement('div');
    body.className = 'product-body';

    if (product.category || product.size) {
      const metaRow = document.createElement('div');
      metaRow.className = 'product-meta-row';

      const catSpan = document.createElement('span');
      catSpan.textContent = product.category || '';
      const sizeSpan = document.createElement('span');
      sizeSpan.textContent = product.size || '';

      metaRow.append(catSpan, sizeSpan);
      body.appendChild(metaRow);
    }

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'product-title-btn';
    titleBtn.dataset.action = 'quick-view';
    titleBtn.dataset.productId = String(product.id);

    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = product.name;
    titleBtn.appendChild(title);

    const desc = document.createElement('p');
    desc.className = 'product-desc';
    desc.textContent = product.description || '';

    const footer = document.createElement('div');
    footer.className = 'product-footer';

    const priceRow = document.createElement('div');
    priceRow.className = 'product-price-row';

    const currentPrice = document.createElement('span');
    currentPrice.className = 'product-price';
    currentPrice.textContent = formatPrice(product.price);
    priceRow.appendChild(currentPrice);

    if (product.oldPrice && Number(product.oldPrice) > Number(product.price)) {
      const oldPrice = document.createElement('span');
      oldPrice.className = 'product-old-price';
      oldPrice.textContent = formatPrice(product.oldPrice);
      priceRow.appendChild(oldPrice);
    }

    footer.appendChild(priceRow);

    if (cartEnabled) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-full';
      addBtn.dataset.action = 'add-to-cart';
      addBtn.dataset.productId = String(product.id);
      addBtn.innerHTML = `${CART_PLUS_SVG}<span>أضف إلى السلة</span>`;
      footer.appendChild(addBtn);
    }

    body.append(titleBtn, desc, footer);
    card.append(media, body);
    fragment.appendChild(card);
  });

  gridEl.innerHTML = '';
  gridEl.appendChild(fragment);
}

/**
 * Sync favorite toggle buttons across product cards and modal without full grid re-render.
 * @param {import('./favorites.js').FavoritesManager} favorites
 */
export function syncFavoriteButtons(favorites) {
  document.querySelectorAll('[data-action="toggle-favorite"]').forEach((btn) => {
    const productId = btn.dataset.productId;
    const isFav = favorites.has(productId);
    btn.classList.toggle('is-active', isFav);
    btn.setAttribute('aria-pressed', String(isFav));
  });
}

/**
 * Render Quick-View modal content for a given product ID.
 * @param {string|number} productId
 * @param {import('./favorites.js').FavoritesManager} favorites
 * @returns {boolean}
 */
export function renderProductModal(productId, favorites) {
  const container = document.getElementById('product-modal-content');
  const product = (CONFIG.products || []).find((p) => String(p.id) === String(productId));
  if (!container || !product) return false;

  const cartEnabled = CONFIG.settings?.enableCart !== false;
  const favEnabled = CONFIG.settings?.enableFavorites !== false;
  const isFav = favorites.has(product.id);

  const grid = document.createElement('div');
  grid.className = 'modal-grid';

  const media = document.createElement('div');
  media.className = 'modal-media';
  const img = document.createElement('img');
  img.src = product.image;
  img.alt = product.name;
  img.width = 750;
  img.height = 1000;
  media.appendChild(img);

  const info = document.createElement('div');
  info.className = 'modal-info';

  const cat = document.createElement('p');
  cat.className = 'modal-category';
  cat.textContent = [product.category, product.size].filter(Boolean).join(' • ');

  const title = document.createElement('h2');
  title.className = 'modal-title';
  title.id = 'modal-product-title';
  title.textContent = product.name;

  const priceRow = document.createElement('div');
  priceRow.className = 'modal-price-row';

  const price = document.createElement('span');
  price.className = 'modal-price';
  price.textContent = formatPrice(product.price);
  priceRow.appendChild(price);

  if (product.oldPrice && Number(product.oldPrice) > Number(product.price)) {
    const oldPrice = document.createElement('span');
    oldPrice.className = 'product-old-price';
    oldPrice.textContent = formatPrice(product.oldPrice);
    priceRow.appendChild(oldPrice);
  }

  const desc = document.createElement('p');
  desc.className = 'modal-desc';
  desc.textContent = product.description || '';

  info.append(cat, title, priceRow, desc);

  if (product.notes) {
    const notesBox = document.createElement('div');
    notesBox.className = 'modal-notes';
    const notesHeading = document.createElement('strong');
    notesHeading.textContent = 'الهرم العطري';
    const notesText = document.createElement('span');
    notesText.textContent = product.notes;
    notesBox.append(notesHeading, notesText);
    info.appendChild(notesBox);
  }

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  if (cartEnabled) {
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary';
    addBtn.dataset.action = 'add-to-cart';
    addBtn.dataset.productId = String(product.id);
    addBtn.innerHTML = `${CART_PLUS_SVG}<span>أضف إلى السلة</span>`;
    actions.appendChild(addBtn);
  }

  if (favEnabled) {
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `icon-btn fav-modal-btn${isFav ? ' is-active' : ''}`;
    favBtn.dataset.action = 'toggle-favorite';
    favBtn.dataset.productId = String(product.id);
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute('aria-label', 'إضافة أو إزالة من المفضلة');
    favBtn.innerHTML = HEART_SVG;
    actions.appendChild(favBtn);
  }

  info.appendChild(actions);
  grid.append(media, info);

  container.innerHTML = '';
  container.appendChild(grid);
  return true;
}

/**
 * Initialize product filters and initial grid render.
 * @param {import('./favorites.js').FavoritesManager} favorites
 */
export function initProducts(favorites) {
  const section = document.getElementById('products');
  if (section) {
    setText('products-eyebrow', CONFIG.productsSection?.eyebrow || 'منتجاتنا');
    setText('products-title', CONFIG.productsSection?.title || 'تشكيلة العطور');
    setText('products-subtitle', CONFIG.productsSection?.subtitle || '');
  }

  renderCategoryFilters();
  renderProductsGrid(favorites);

  const filterContainer = document.getElementById('category-filters');
  if (filterContainer) {
    filterContainer.addEventListener('click', (event) => {
      const btn = event.target.closest('.filter-btn');
      if (!btn) return;
      const nextCat = btn.dataset.category || 'ALL';
      if (nextCat === activeCategory) return;
      activeCategory = nextCat;

      filterContainer.querySelectorAll('.filter-btn').forEach((el) => {
        const isSelected = (el.dataset.category || 'ALL') === activeCategory;
        el.classList.toggle('is-active', isSelected);
        el.setAttribute('aria-selected', String(isSelected));
      });

      renderProductsGrid(favorites);
    });
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value || '';
  el.hidden = !value;
}
