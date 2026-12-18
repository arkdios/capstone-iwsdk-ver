// backend-url.js
// Decides where John's backend is. Pure: give it the page address, it gives the /ask address.
//
// 1. `?backend=http://host:port` in the page address wins (the page also remembers it).
// 2. Then an address remembered from an earlier visit.
// 3. On `npm run dev` or `npm run preview` (localhost or a LAN address): `/rag/ask` on the page's
//    own address. Vite passes it on to http://127.0.0.1:8000 (vite.config.js), so no CORS is needed.
// 4. Anywhere else (GitHub Pages): http://127.0.0.1:8000, the backend on the same laptop.
//    Chrome may ask once to allow access to devices on the local network: allow it.

export const DIRECT_BACKEND = 'http://127.0.0.1:8000';
export const PROXY_BACKEND = '/rag';
export const STORAGE_KEY = 'lab5-backend-url';

// localhost, 127.x, ::1, and the private LAN ranges (a Quest on the same Wi-Fi as the dev laptop).
function isLocalHost(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '[::1]' ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

// Removes a trailing slash and a trailing /ask, so both "http://x:8000" and "http://x:8000/ask/" work.
function cleanBase(url) {
  return url.trim().replace(/\/+$/, '').replace(/\/ask$/, '');
}

/**
 * @param {{hostname: string, search: string, saved?: string | null}} page
 * @returns {{base: string, askUrl: string, healthUrl: string, fromQuery: boolean}}
 */
export function resolveBackend({ hostname, search, saved = null }) {
  const fromQuery = new URLSearchParams(search).get('backend');
  let base;
  if (fromQuery) base = cleanBase(fromQuery);
  else if (saved) base = cleanBase(saved);
  else base = isLocalHost(hostname) ? PROXY_BACKEND : DIRECT_BACKEND;
  return { base, askUrl: `${base}/ask`, healthUrl: `${base}/health`, fromQuery: Boolean(fromQuery) };
}
