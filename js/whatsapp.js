import { CONFIG } from './config.js';

/**
 * Validate international WhatsApp phone number (digits only, no + or spaces, 8-15 digits).
 * Rejects unconfigured placeholders such as "201XXXXXXXXX".
 * @param {string} rawNumber
 * @returns {string | null}
 */
export function validateWhatsAppNumber(rawNumber) {
  if (typeof rawNumber !== 'string') return null;
  const trimmed = rawNumber.trim();
  if (!/^[1-9]\d{7,14}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Build formatted Arabic WhatsApp order message from detailed cart items.
 * @param {Array<{name: string, quantity: number, price: number, lineTotal: number}>} items
 * @param {number} totalAmount
 * @returns {string}
 */
export function buildOrderMessage(items, totalAmount) {
  const currencyName = CONFIG.currency?.name || CONFIG.currency?.symbol || 'جنيه';

  const lines = ['مرحباً، أريد طلب المنتجات التالية:', ''];

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name}`);
    lines.push(`الكمية: ${item.quantity}`);
    lines.push(`السعر: ${item.price} ${currencyName}`);
    lines.push('');
  });

  lines.push(`إجمالي الطلب: ${totalAmount} ${currencyName}`);
  lines.push('');
  lines.push('برجاء التواصل معي لتأكيد الطلب.');

  return lines.join('\n');
}

/**
 * Generate a safe WhatsApp Click-to-Chat URL.
 * @param {string} phoneNumber
 * @param {string} message
 * @returns {string}
 */
export function buildWhatsAppURL(phoneNumber, message) {
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Open WhatsApp in a new tab/window cleanly.
 * @param {string} url
 */
function openWhatsAppWindow(url) {
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

/**
 * Execute WhatsApp checkout workflow without clearing the cart automatically.
 * @param {Array} detailedCartItems
 * @param {number} totalAmount
 * @returns {{ ok: boolean, error?: string, url?: string }}
 */
export function checkoutViaWhatsApp(detailedCartItems, totalAmount) {
  if (!Array.isArray(detailedCartItems) || detailedCartItems.length === 0) {
    return {
      ok: false,
      error: 'سلة التسوق فارغة. يرجى إضافة عطر واحد على الأقل قبل إتمام الطلب.'
    };
  }

  const validNumber = validateWhatsAppNumber(CONFIG.contact?.whatsapp);
  if (!validNumber) {
    console.warn(
      '[WhatsApp Checkout] Invalid or unconfigured WhatsApp number in config.js:',
      CONFIG.contact?.whatsapp
    );
    return {
      ok: false,
      error:
        'رقم الواتساب غير مفعّل أو غير صالح حالياً. يرجى ضبط الرقم بصيغة دولية صحيحة في ملف config.js.'
    };
  }

  const message = buildOrderMessage(detailedCartItems, totalAmount);
  const whatsappURL = buildWhatsAppURL(validNumber, message);
  openWhatsAppWindow(whatsappURL);

  return { ok: true, url: whatsappURL };
}

/**
 * Open direct WhatsApp inquiry chat using configured greeting.
 * @returns {{ ok: boolean, error?: string, url?: string }}
 */
export function openWhatsAppInquiry() {
  const validNumber = validateWhatsAppNumber(CONFIG.contact?.whatsapp);
  if (!validNumber) {
    console.warn(
      '[WhatsApp Inquiry] Invalid or unconfigured WhatsApp number in config.js:',
      CONFIG.contact?.whatsapp
    );
    return {
      ok: false,
      error:
        'رقم الواتساب غير مفعّل حالياً. يرجى تحديث رقم الواتساب في ملف config.js أو التواصل عبر القنوات المتاحة.'
    };
  }

  const greeting =
    CONFIG.contact?.whatsappDefaultGreeting || 'مرحباً، أود الاستفسار عن عطوركم.';
  const whatsappURL = buildWhatsAppURL(validNumber, greeting);
  openWhatsAppWindow(whatsappURL);

  return { ok: true, url: whatsappURL };
}
