import { CONFIG } from './config.js';
import { initTheme } from './theme.js';
import { CartManager, renderCartUI } from './cart.js';
import { FavoritesManager, renderFavoritesUI } from './favorites.js';
import {
  initProducts,
  renderProductModal,
  syncFavoriteButtons
} from './products.js';
import { checkoutViaWhatsApp, openWhatsAppInquiry } from './whatsapp.js';

const FEATURE_ICONS = {
  quality: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>`,
  longevity: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9"></circle>
      <polyline points="12 7 12 12 15.5 14"></polyline>
    </svg>`,
  ingredients: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
    </svg>`,
  delivery: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="1" y="4" width="15" height="13" rx="1"></rect>
      <polygon points="16 8 20 8 23 11 23 17 16 17 16 8"></polygon>
      <circle cx="5.5" cy="18.5" r="2.5"></circle>
      <circle cx="18.5" cy="18.5" r="2.5"></circle>
    </svg>`
};

const SOCIAL_META = {
  instagram: {
    label: 'إنستغرام',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>`
  },
  facebook: {
    label: 'فيسبوك',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`
  },
  tiktok: {
    label: 'تيك توك',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path></svg>`
  },
  snapchat: {
    label: 'سناب شات',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c-3 0-5 2.2-5 5v2c-.9.2-1.5.7-1.5 1.3s.6 1 1.4 1.2c-.3 1.8-1.5 3-3.4 3.6.3.9 1.6 1.4 3 1.6.5.9 1.3 1.3 2.4 1.3.9 0 1.6-.4 3.1-.4s2.2.4 3.1.4c1.1 0 1.9-.4 2.4-1.3 1.4-.2 2.7-.7 3-1.6-1.9-.6-3.1-1.8-3.4-3.6.8-.2 1.4-.6 1.4-1.2s-.6-1.1-1.5-1.3V8c0-2.8-2-5-5-5z"></path></svg>`
  },
  x: {
    label: 'إكس',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"></path></svg>`
  }
};

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value || '';
  el.hidden = !value;
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container || !message) return;

  while (container.children.length >= 2) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement('div');
  toast.className = `toast${type === 'error' ? ' toast-error' : ''}`;
  toast.setAttribute('role', 'status');

  const indicator = document.createElement('span');
  indicator.className = 'toast-indicator';
  indicator.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.textContent = message;

  toast.append(indicator, text);
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3400);
}

/**
 * Load SVG logo inline so it inherits theme color (currentColor), falling back to <img>.
 */
async function renderBrandLogo(containerId) {
  const container = document.getElementById(containerId);
  const logoPath = CONFIG.brand?.logo;
  if (!container || !logoPath) return;

  if (logoPath.toLowerCase().endsWith('.svg')) {
    try {
      const response = await fetch(logoPath);
      if (response.ok) {
        const svgText = await response.text();
        const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
        const svgEl = doc.documentElement;
        if (svgEl && svgEl.tagName.toLowerCase() === 'svg') {
          svgEl.setAttribute('aria-hidden', 'true');
          container.innerHTML = '';
          container.appendChild(document.importNode(svgEl, true));
          return;
        }
      }
    } catch {
      // Fall back to <img> below
    }
  }

  const img = document.createElement('img');
  img.src = logoPath;
  img.alt = CONFIG.brand?.name || '';
  img.width = 38;
  img.height = 38;
  container.innerHTML = '';
  container.appendChild(img);
}

function getActiveNavLinks() {
  const links = CONFIG.settings?.navbar?.links || [];
  return links.filter((link) => {
    if (link.section === 'offers' && (CONFIG.settings?.enableOffers === false || CONFIG.offers?.enabled === false)) {
      return false;
    }
    if (link.section === 'about' && CONFIG.settings?.enableAbout === false) return false;
    if (link.section === 'contact' && CONFIG.settings?.enableContact === false) return false;
    return true;
  });
}

function renderDocumentMeta() {
  const html = document.documentElement;
  if (CONFIG.settings?.language) html.lang = CONFIG.settings.language;
  if (CONFIG.settings?.dir) html.dir = CONFIG.settings.dir;

  if (CONFIG.brand?.pageTitle) {
    document.title = CONFIG.brand.pageTitle;
  } else if (CONFIG.brand?.name) {
    document.title = CONFIG.brand.name;
  }

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && CONFIG.brand?.description) {
    metaDesc.setAttribute('content', CONFIG.brand.description);
  }
}

function renderNavigation() {
  setText('header-brand-name', CONFIG.brand?.name || '');
  setText('header-brand-tagline', CONFIG.brand?.tagline || '');
  renderBrandLogo('header-brand-logo');

  const links = getActiveNavLinks();
  const desktopList = document.getElementById('desktop-nav-list');
  const mobileList = document.getElementById('mobile-nav-list');

  const buildNavItems = (targetUl, isMobile) => {
    if (!targetUl) return;
    const fragment = document.createDocumentFragment();
    links.forEach((link) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.href;
      a.className = isMobile ? 'mobile-nav-link' : 'nav-link';
      a.textContent = link.label;
      li.appendChild(a);
      fragment.appendChild(li);
    });
    targetUl.innerHTML = '';
    targetUl.appendChild(fragment);
  };

  buildNavItems(desktopList, false);
  buildNavItems(mobileList, true);

  const cartBtn = document.getElementById('cart-toggle-btn');
  if (cartBtn && CONFIG.settings?.enableCart === false) {
    cartBtn.hidden = true;
  }

  const favBtn = document.getElementById('favorites-toggle-btn');
  if (favBtn && CONFIG.settings?.enableFavorites === false) {
    favBtn.hidden = true;
  }
}

function renderHero() {
  const brand = CONFIG.brand || {};
  setText('hero-eyebrow', brand.heroEyebrow || '');
  setText('hero-title', brand.heroTitle || '');
  setText('hero-subtitle', brand.heroSubtitle || '');
  setText('hero-primary-cta', brand.heroPrimaryCta || 'اكتشف مجموعتنا');
  setText('hero-secondary-cta', brand.heroSecondaryCta || 'اطلب الآن');

  const heroImg = document.getElementById('hero-image');
  if (heroImg && brand.heroImage) {
    heroImg.src = brand.heroImage;
    heroImg.alt = brand.heroImageAlt || brand.name || '';
  }

  const notesList = document.getElementById('hero-notes');
  if (notesList) {
    const notes = Array.isArray(brand.heroNotes) ? brand.heroNotes.filter(Boolean) : [];
    notesList.innerHTML = '';
    notesList.hidden = notes.length === 0;
    notes.forEach((note) => {
      const li = document.createElement('li');
      li.textContent = note;
      notesList.appendChild(li);
    });
  }
}

function renderFeatures() {
  const section = document.getElementById('features');
  const cfg = CONFIG.features || {};
  const enabled = CONFIG.settings?.enableFeatures !== false && cfg.enabled !== false;

  if (!section) return;
  if (!enabled) {
    section.hidden = true;
    return;
  }

  const visibleItems = (cfg.items || []).filter((item) => item.visible !== false);
  if (visibleItems.length === 0) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  setText('features-eyebrow', cfg.eyebrow || '');
  setText('features-title', cfg.title || '');

  const grid = document.getElementById('features-grid');
  if (!grid) return;

  const fragment = document.createDocumentFragment();
  visibleItems.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'feature-item';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'feature-icon';
    iconWrap.innerHTML = FEATURE_ICONS[item.icon] || FEATURE_ICONS.quality;

    const title = document.createElement('h3');
    title.className = 'feature-title';
    title.textContent = item.title || '';

    const desc = document.createElement('p');
    desc.className = 'feature-desc';
    desc.textContent = item.description || '';

    card.append(iconWrap, title, desc);
    fragment.appendChild(card);
  });

  grid.innerHTML = '';
  grid.appendChild(fragment);
}

function renderOffers(cart, openDrawer) {
  const section = document.getElementById('offers');
  const offer = CONFIG.offers || {};
  const enabled = CONFIG.settings?.enableOffers !== false && offer.enabled !== false;

  if (!section) return;
  if (!enabled) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  setText('offer-eyebrow', offer.eyebrow || '');
  const badgeText =
    offer.discountBadgeText ||
    (offer.discountPercentage ? `خصم ${offer.discountPercentage}%` : '');
  setText('offer-discount-badge', badgeText);
  setText('offer-title', offer.title || '');
  setText('offer-description', offer.description || '');
  setText('offer-cta-btn', offer.ctaText || 'اطلب العرض الآن');

  const offerImg = document.getElementById('offer-image');
  if (offerImg && offer.image) {
    offerImg.src = offer.image;
    offerImg.alt = offer.imageAlt || offer.title || '';
  }

  const ctaBtn = document.getElementById('offer-cta-btn');
  if (ctaBtn) {
    ctaBtn.addEventListener('click', () => {
      if (offer.targetProductId && CONFIG.settings?.enableCart !== false) {
        const result = cart.addItem(offer.targetProductId, 1);
        if (result.ok) {
          showToast(`تمت إضافة "${result.product.name}" إلى سلة التسوق.`);
          openDrawer('cart-drawer');
          return;
        }
      }
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
    });
  }
}

function renderAbout() {
  const section = document.getElementById('about');
  const about = CONFIG.brand?.about || {};
  if (!section) return;

  if (CONFIG.settings?.enableAbout === false) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  setText('about-eyebrow', about.eyebrow || 'من نحن');
  setText('about-title', about.title || '');
  setText('about-description', about.description || '');
  setText('about-commitment-title', about.commitmentTitle || '');
  setText('about-commitment-text', about.commitmentText || '');

  const highlightsEl = document.getElementById('about-highlights');
  if (highlightsEl) {
    const items = Array.isArray(about.highlights) ? about.highlights : [];
    highlightsEl.innerHTML = '';
    highlightsEl.hidden = items.length === 0;
    items.forEach((item) => {
      const box = document.createElement('div');
      box.className = 'highlight-card';

      const val = document.createElement('span');
      val.className = 'highlight-value';
      val.textContent = item.value || '';

      const label = document.createElement('span');
      label.className = 'highlight-label';
      label.textContent = item.label || '';

      box.append(val, label);
      highlightsEl.appendChild(box);
    });
  }
}

function getConfiguredSocials() {
  const contact = CONFIG.contact || {};
  return Object.entries(SOCIAL_META)
    .map(([key, meta]) => {
      const url = contact[key];
      if (!isValidHttpUrl(url)) return null;
      return { key, label: meta.label, icon: meta.icon, url: url.trim() };
    })
    .filter(Boolean);
}

function renderContact() {
  const section = document.getElementById('contact');
  const contact = CONFIG.contact || {};
  if (!section) return;

  if (CONFIG.settings?.enableContact === false) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  setText('contact-eyebrow', contact.sectionEyebrow || 'تواصل معنا');
  setText('contact-title', contact.sectionTitle || '');
  setText('contact-subtitle', contact.sectionSubtitle || '');
  setText('contact-whatsapp-label', contact.whatsappCtaText || 'تواصل معنا عبر واتساب');

  const channelsEl = document.getElementById('contact-channels');
  if (!channelsEl) return;

  const fragment = document.createDocumentFragment();

  const createChannelCard = ({ href, label, value, icon, isLtr = false, external = false }) => {
    const a = document.createElement('a');
    a.className = 'contact-card';
    a.href = href;
    if (external) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }

    const iconBox = document.createElement('span');
    iconBox.className = 'contact-card-icon';
    iconBox.innerHTML = icon;

    const textBox = document.createElement('span');
    textBox.className = 'contact-card-text';

    const lbl = document.createElement('span');
    lbl.className = 'contact-card-label';
    lbl.textContent = label;

    const val = document.createElement('span');
    val.className = `contact-card-value${isLtr ? ' contact-card-ltr' : ''}`;
    val.textContent = value;

    textBox.append(lbl, val);
    a.append(iconBox, textBox);
    return a;
  };

  if (typeof contact.phone === 'string' && contact.phone.trim()) {
    const cleanPhone = contact.phone.trim().replace(/\s+/g, '');
    fragment.appendChild(
      createChannelCard({
        href: `tel:${cleanPhone}`,
        label: 'الهاتف',
        value: contact.phone.trim(),
        isLtr: true,
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`
      })
    );
  }

  if (typeof contact.email === 'string' && contact.email.trim()) {
    fragment.appendChild(
      createChannelCard({
        href: `mailto:${contact.email.trim()}`,
        label: 'البريد الإلكتروني',
        value: contact.email.trim(),
        isLtr: true,
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>`
      })
    );
  }

  getConfiguredSocials().forEach((social) => {
    fragment.appendChild(
      createChannelCard({
        href: social.url,
        label: 'حسابنا الرسمي',
        value: social.label,
        icon: social.icon,
        external: true
      })
    );
  });

  channelsEl.innerHTML = '';
  channelsEl.appendChild(fragment);
  channelsEl.hidden = channelsEl.children.length === 0;
}

function renderFooter() {
  renderBrandLogo('footer-brand-logo');
  setText('footer-brand-name', CONFIG.brand?.name || '');
  setText('footer-brand-desc', CONFIG.brand?.description || '');
  setText('footer-nav-heading', CONFIG.settings?.footer?.quickLinksHeading || 'روابط سريعة');
  setText('footer-social-heading', CONFIG.settings?.footer?.socialHeading || 'تابعنا');

  const footerNav = document.getElementById('footer-nav-list');
  if (footerNav) {
    footerNav.innerHTML = '';
    getActiveNavLinks().forEach((link) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.label;
      li.appendChild(a);
      footerNav.appendChild(li);
    });
  }

  const socialCol = document.getElementById('footer-social-col');
  const socialList = document.getElementById('footer-social-list');
  const socials = getConfiguredSocials();
  if (socialCol && socialList) {
    socialList.innerHTML = '';
    if (socials.length === 0) {
      socialCol.hidden = true;
    } else {
      socialCol.hidden = false;
      socials.forEach((social) => {
        const a = document.createElement('a');
        a.className = 'social-pill';
        a.href = social.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.innerHTML = `${social.icon}<span>${social.label}</span>`;
        socialList.appendChild(a);
      });
    }
  }

  const year = new Date().getFullYear();
  const copyrightLabel = CONFIG.settings?.footer?.copyrightText || 'جميع الحقوق محفوظة';
  setText('footer-copyright', `© ${year} ${CONFIG.brand?.name || ''} — ${copyrightLabel}.`);

  const devEl = document.getElementById('footer-developer');
  const dev = CONFIG.developer || {};
  if (devEl && dev.name) {
    devEl.innerHTML = '';

    const credit = document.createElement('span');
    credit.append(document.createTextNode(`${dev.label || 'Developed by'} `));
    const nameEl = document.createElement('span');
    nameEl.className = 'footer-developer-name';
    nameEl.textContent = dev.name;
    credit.appendChild(nameEl);
    devEl.appendChild(credit);

    if (isValidHttpUrl(dev.portfolio)) {
      const portfolioLink = document.createElement('a');
      portfolioLink.className = 'footer-developer-link';
      portfolioLink.href = dev.portfolio.trim();
      portfolioLink.target = '_blank';
      portfolioLink.rel = 'noopener noreferrer';
      portfolioLink.textContent = 'Portfolio';
      devEl.appendChild(portfolioLink);
    }

    if (isValidHttpUrl(dev.linkedin)) {
      const linkedinLink = document.createElement('a');
      linkedinLink.className = 'footer-developer-link';
      linkedinLink.href = dev.linkedin.trim();
      linkedinLink.target = '_blank';
      linkedinLink.rel = 'noopener noreferrer';
      linkedinLink.textContent = 'LinkedIn';
      devEl.appendChild(linkedinLink);
    }
  }
}

/**
 * Manage drawers (Cart, Favorites, Mobile Nav) and Quick-View Modal state.
 */
function createOverlayController() {
  const backdrop = document.getElementById('backdrop');
  const drawers = ['cart-drawer', 'favorites-drawer', 'mobile-nav-drawer'];
  const modal = document.getElementById('product-modal');
  let activeOverlayId = null;
  let lastFocusedEl = null;

  const setExpandedState = (id, isExpanded) => {
    const trigger = document.querySelector(`[aria-controls="${id}"]`);
    if (trigger) trigger.setAttribute('aria-expanded', String(isExpanded));
  };

  const closeAll = () => {
    drawers.forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.hidden) {
        el.classList.remove('is-open');
        setExpandedState(id, false);
        window.setTimeout(() => {
          if (!el.classList.contains('is-open')) el.hidden = true;
        }, 280);
      }
    });

    if (modal && !modal.hidden) {
      modal.hidden = true;
    }

    if (backdrop) {
      backdrop.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!backdrop.classList.contains('is-visible')) backdrop.hidden = true;
      }, 280);
    }

    document.body.classList.remove('drawer-open');
    activeOverlayId = null;

    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  };

  const openDrawer = (id) => {
    const el = document.getElementById(id);
    if (!el) return;

    if (activeOverlayId && activeOverlayId !== id) {
      closeAll();
    }

    lastFocusedEl = document.activeElement;
    activeOverlayId = id;
    el.hidden = false;
    if (backdrop) backdrop.hidden = false;

    window.requestAnimationFrame(() => {
      el.classList.add('is-open');
      if (backdrop) backdrop.classList.add('is-visible');
    });

    setExpandedState(id, true);
    document.body.classList.add('drawer-open');

    const closeBtn = el.querySelector('.drawer-close-btn');
    if (closeBtn) closeBtn.focus();
  };

  const openModal = () => {
    if (!modal) return;
    if (activeOverlayId) closeAll();
    lastFocusedEl = document.activeElement;
    activeOverlayId = 'product-modal';
    modal.hidden = false;
    if (backdrop) {
      backdrop.hidden = false;
      window.requestAnimationFrame(() => backdrop.classList.add('is-visible'));
    }
    document.body.classList.add('drawer-open');
    document.getElementById('modal-close-btn')?.focus();
  };

  if (backdrop) {
    backdrop.addEventListener('click', closeAll);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeOverlayId) {
      closeAll();
    }
  });

  return { openDrawer, openModal, closeAll };
}

function initApp() {
  renderDocumentMeta();

  initTheme((nextTheme) => {
    showToast(nextTheme === 'dark' ? 'تم تفعيل المظهر الداكن.' : 'تم تفعيل المظهر الفاتح.');
  });

  const cart = new CartManager();
  const favorites = new FavoritesManager();
  const overlays = createOverlayController();

  renderNavigation();
  renderHero();
  renderFeatures();
  initProducts(favorites);
  renderOffers(cart, overlays.openDrawer);
  renderAbout();
  renderContact();
  renderFooter();

  renderCartUI(cart);
  renderFavoritesUI(favorites);

  cart.subscribe(() => renderCartUI(cart));
  favorites.subscribe(() => {
    renderFavoritesUI(favorites);
    syncFavoriteButtons(favorites);
  });

  // Hero secondary CTA ("اطلب الآن"): opens cart if items exist, otherwise scrolls to products
  document.getElementById('hero-secondary-cta')?.addEventListener('click', () => {
    if (CONFIG.settings?.enableCart !== false && cart.getTotalCount() > 0) {
      overlays.openDrawer('cart-drawer');
    } else {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  // Header triggers
  document.getElementById('cart-toggle-btn')?.addEventListener('click', () => {
    overlays.openDrawer('cart-drawer');
  });

  document.getElementById('favorites-toggle-btn')?.addEventListener('click', () => {
    overlays.openDrawer('favorites-drawer');
  });

  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    overlays.openDrawer('mobile-nav-drawer');
  });

  // Empty-state browse buttons
  document.getElementById('cart-browse-btn')?.addEventListener('click', () => {
    overlays.closeAll();
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('favorites-browse-btn')?.addEventListener('click', () => {
    overlays.closeAll();
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Modal close button
  document.getElementById('modal-close-btn')?.addEventListener('click', () => {
    overlays.closeAll();
  });

  // WhatsApp checkout button
  document.getElementById('whatsapp-checkout-btn')?.addEventListener('click', () => {
    const result = checkoutViaWhatsApp(cart.getDetailedItems(), cart.getTotal());
    if (!result.ok) {
      showToast(result.error, 'error');
    } else {
      showToast('تم تجهيز رسالة طلبك وفتح واتساب لتأكيد الإرسال.');
    }
  });

  // Contact WhatsApp button
  document.getElementById('contact-whatsapp-btn')?.addEventListener('click', () => {
    const result = openWhatsAppInquiry();
    if (!result.ok) {
      showToast(result.error, 'error');
    }
  });

  // Delegated UI actions
  document.addEventListener('click', (event) => {
    const closeBtn = event.target.closest('[data-close-drawer]');
    if (closeBtn) {
      overlays.closeAll();
      return;
    }

    if (event.target.closest('.mobile-nav-link')) {
      overlays.closeAll();
      return;
    }

    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const productId = actionEl.dataset.productId;

    switch (action) {
      case 'add-to-cart': {
        const res = cart.addItem(productId, 1);
        if (res.ok) {
          showToast(`تمت إضافة "${res.product.name}" إلى السلة.`);
        }
        break;
      }
      case 'toggle-favorite': {
        const res = favorites.toggle(productId);
        if (res.ok) {
          showToast(
            res.added
              ? `تمت إضافة "${res.product.name}" إلى المفضلة.`
              : `تمت إزالة "${res.product.name}" من المفضلة.`
          );
        }
        break;
      }
      case 'quick-view': {
        if (renderProductModal(productId, favorites)) {
          overlays.openModal();
        }
        break;
      }
      case 'cart-inc': {
        cart.increment(productId);
        break;
      }
      case 'cart-dec': {
        cart.decrement(productId);
        break;
      }
      case 'cart-remove': {
        cart.removeItem(productId);
        showToast('تمت إزالة المنتج من السلة.');
        break;
      }
      case 'fav-remove': {
        favorites.remove(productId);
        showToast('تمت إزالة المنتج من المفضلة.');
        break;
      }
      case 'fav-add-to-cart': {
        const res = cart.addItem(productId, 1);
        if (res.ok) {
          showToast(`تمت إضافة "${res.product.name}" إلى السلة.`);
        }
        break;
      }
      default:
        break;
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);
