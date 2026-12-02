import { CONFIG } from './config.js';

const STORAGE_KEY = CONFIG.settings?.storageKeys?.theme || 'perfume_theme';

/**
 * Determine initial theme based on localStorage, config default, and OS preference.
 * @returns {'light' | 'dark'}
 */
export function resolveInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }

  const configuredDefault = CONFIG.settings?.defaultTheme;
  if (configuredDefault === 'light' || configuredDefault === 'dark') {
    return configuredDefault;
  }

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return prefersDark ? 'dark' : 'light';
}

/**
 * Apply theme palette CSS custom properties from CONFIG.theme onto :root.
 * @param {'light' | 'dark'} themeName
 */
export function applyTheme(themeName) {
  const active = themeName === 'dark' ? 'dark' : 'light';
  const palette = CONFIG.theme?.[active];
  const root = document.documentElement;

  root.setAttribute('data-theme', active);

  if (palette) {
    root.style.setProperty('--color-primary', palette.primary);
    root.style.setProperty('--color-secondary', palette.secondary);
    root.style.setProperty('--color-background', palette.background);
    root.style.setProperty('--color-surface', palette.surface);
    root.style.setProperty('--color-text', palette.text);
    root.style.setProperty('--color-accent', palette.accent);

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta && palette.background) {
      themeColorMeta.setAttribute('content', palette.background);
    }
  }

  updateToggleAccessibility(active);
}

/**
 * Update the theme toggle button's ARIA label and tooltip to reflect the next action.
 * @param {'light' | 'dark'} currentTheme
 */
function updateToggleAccessibility(currentTheme) {
  const toggleBtn = document.getElementById('theme-toggle-btn');
  if (!toggleBtn) return;

  const label =
    currentTheme === 'dark' ? 'التبديل إلى المظهر الفاتح' : 'التبديل إلى المظهر الداكن';

  toggleBtn.setAttribute('aria-label', label);
  toggleBtn.setAttribute('title', label);
  toggleBtn.setAttribute('aria-pressed', String(currentTheme === 'dark'));
}

/**
 * Persist user-selected theme and apply it immediately.
 * @param {'light' | 'dark'} themeName
 */
export function setTheme(themeName) {
  const next = themeName === 'dark' ? 'dark' : 'light';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
  applyTheme(next);
  return next;
}

/**
 * Toggle between light and dark themes.
 * @returns {'light' | 'dark'}
 */
export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  return setTheme(current === 'dark' ? 'light' : 'dark');
}

/**
 * Initialize theme system and listen for OS preference changes when user hasn't chosen manually.
 * @param {(theme: 'light' | 'dark') => void} [onToggle]
 */
export function initTheme(onToggle) {
  const toggleBtn = document.getElementById('theme-toggle-btn');
  const allowSwitch = CONFIG.settings?.allowThemeSwitch !== false;

  applyTheme(resolveInitialTheme());

  if (toggleBtn) {
    if (!allowSwitch) {
      toggleBtn.hidden = true;
    } else {
      toggleBtn.addEventListener('click', () => {
        const next = toggleTheme();
        if (typeof onToggle === 'function') {
          onToggle(next);
        }
      });
    }
  }

  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = (event) => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return;
      } catch {
        // Proceed with system default if storage unavailable
      }
      if (CONFIG.settings?.defaultTheme === 'system') {
        applyTheme(event.matches ? 'dark' : 'light');
      }
    };

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleOsChange);
    }
  }
}
