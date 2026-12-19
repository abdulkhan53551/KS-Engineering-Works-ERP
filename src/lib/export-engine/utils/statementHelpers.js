/**
 * Shared formatting utilities for Statement of Account PDF & Print drivers.
 */

export const amountToWords = (num) => {
  if (!num || isNaN(num) || Number(num) === 0) return 'Rupees Zero Only';
  const a = [
    '',
    'One ',
    'Two ',
    'Three ',
    'Four ',
    'Five ',
    'Six ',
    'Seven ',
    'Eight ',
    'Nine ',
    'Ten ',
    'Eleven ',
    'Twelve ',
    'Thirteen ',
    'Fourteen ',
    'Fifteen ',
    'Sixteen ',
    'Seventeen ',
    'Eighteen ',
    'Nineteen ',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n) {
    if ((n = n.toString()).length > 9) return 'Overflow';
    const n_array = ('000000000' + n).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n_array) return '';
    let str = '';
    str += Number(n_array[1]) !== 0 ? (a[Number(n_array[1])] || b[n_array[1][0]] + ' ' + a[n_array[1][1]]) + 'Crore ' : '';
    str += Number(n_array[2]) !== 0 ? (a[Number(n_array[2])] || b[n_array[2][0]] + ' ' + a[n_array[2][1]]) + 'Lakh ' : '';
    str += Number(n_array[3]) !== 0 ? (a[Number(n_array[3])] || b[n_array[3][0]] + ' ' + a[n_array[3][1]]) + 'Thousand ' : '';
    str += Number(n_array[4]) !== 0 ? (a[Number(n_array[4])] || b[n_array[4][0]] + ' ' + a[n_array[4][1]]) + 'Hundred ' : '';
    str += Number(n_array[5]) !== 0 ? (str !== '' ? 'and ' : '') + (a[Number(n_array[5])] || b[n_array[5][0]] + ' ' + a[n_array[5][1]]) : '';
    return str.trim();
  }

  const parts = Math.abs(Number(num)).toFixed(2).split('.');
  const integerPart = Number(parts[0]);
  const decimalPart = Number(parts[1]);

  let result = inWords(integerPart);
  if (!result) result = 'Zero';

  if (decimalPart > 0) {
    result += ' and ' + inWords(decimalPart) + ' Paise';
  }
  return `Rupees ${result} Only`;
};

export const formatAmountNumber = (val) => {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(String(val).replace(/[₹'",]/g, '').trim());
  if (isNaN(num)) return String(val);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const formatRupeeAmount = (val) => {
  const formatted = formatAmountNumber(val);
  return formatted === '-' ? '-' : `₹ ${formatted}`;
};

export const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '—';
  if (typeof dateStr === 'string' && /^\d{2}-[A-Za-z]{3}-\d{4}$/.test(dateStr)) {
    return dateStr;
  }
  if (typeof dateStr === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, m, year] = dateStr.split('/');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[parseInt(m, 10) - 1] || m;
    return `${day}-${month}-${year}`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr).slice(0, 10);
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export const getCompanyMonogram = (name = '') => {
  const words = String(name)
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'KS';
};

export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const rasterizeImageToPngDataUri = (srcUrl, { crossOrigin = false, timeoutMs = 5000 } = {}) =>
  new Promise((resolve) => {
    const img = new window.Image();
    let settled = false;

    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);
    if (crossOrigin) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          finish(null);
          return;
        }
        const maxDim = 400;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/png'));
      } catch {
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = srcUrl;
  });

/**
 * Converts a remote or inline firm logo URL into a @react-pdf/renderer-compatible
 * PNG/JPEG Data URI. Uses `cache: 'no-store'` fetch + Blob ObjectURL to bypass
 * Chrome's non-CORS <img> cache collisions and convert WebP/SVG/AVIF cleanly to PNG.
 */
export const resolvePdfSafeLogoDataUri = async (logoUrl, timeoutMs = 5000) => {
  if (!logoUrl || typeof logoUrl !== 'string') return null;
  const trimmed = logoUrl.trim();
  if (!trimmed) return null;

  if (/^data:image\/(png|jpeg|jpg);base64,/i.test(trimmed)) {
    return trimmed;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const resolvedUrl = trimmed.startsWith('/') && window.location?.origin
    ? `${window.location.origin}${trimmed}`
    : trimmed;

  // Primary path: fresh CORS fetch (`cache: 'no-store'`) -> same-origin blob URL -> PNG canvas
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const res = await fetch(resolvedUrl, {
      mode: 'cors',
      cache: 'no-store',
      signal: controller?.signal,
    });
    if (timer) clearTimeout(timer);

    if (res.ok) {
      const blob = await res.blob();
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const objectUrl = URL.createObjectURL(blob);
        try {
          const pngUri = await rasterizeImageToPngDataUri(objectUrl, {
            crossOrigin: false,
            timeoutMs,
          });
          if (pngUri) return pngUri;
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      }

      if (/^image\/(png|jpeg|jpg)$/i.test(blob.type)) {
        const directUri = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
        if (directUri) return directUri;
      }
    }
  } catch {
    // Fall through to cache-busted Image CORS fallback
  }

  // Secondary fallback: cache-busted CORS <img> to bypass prior non-CORS browser cache entries
  const cacheBustedUrl = /^https?:\/\//i.test(resolvedUrl)
    ? `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}_pdf_cb=${Date.now()}`
    : resolvedUrl;

  return rasterizeImageToPngDataUri(cacheBustedUrl, {
    crossOrigin: true,
    timeoutMs,
  });
};
