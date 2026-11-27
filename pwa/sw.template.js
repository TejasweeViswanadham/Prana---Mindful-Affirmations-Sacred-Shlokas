/* Prana service worker — makes the installed app open and work without internet.
 *
 * Built from pwa/sw.template.js by the `pranaServiceWorker` plugin in vite.config.ts,
 * which fills in the list of app files for this build. Every build gets a new
 * version, so phones pick up updates (the app shows a "Refresh" prompt).
 *
 * What it does:
 * - Saves the app itself (code, styles, fonts, icons) when installed.
 * - Pages: tries the network first so you always get the latest app, falls back to the saved copy when offline.
 * - Built files (/assets/…): served from the saved copy (their names change whenever their content does).
 * - Photos and other files: shown from the saved copy, refreshed in the background.
 * - Never touches the voice API (/api/…) or other websites (YouTube, music links).
 */

const VERSION = '__VERSION__';
const PRECACHE = `prana-precache-${VERSION}`;
const RUNTIME = 'prana-runtime-v1';
const PRECACHE_URLS = __PRECACHE_URLS__;
const RUNTIME_LIMIT = 80;
const NAV_TIMEOUT_MS = 4000;

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then(cache => Promise.all(PRECACHE_URLS.map(url => precache(cache, url))))
  );
  // The first install takes over straight away; later versions wait until the user taps "Refresh"
});

/**
 * Some static hosts (Cloudflare Pages) redirect /index.html to /. Browsers refuse to
 * show a saved redirected response as a page, so store a plain copy instead.
 */
async function precache(cache, url) {
  const res = await fetch(new Request(url, { cache: 'reload' }));
  if (!res.ok) throw new Error(`Precache failed for ${url}: ${res.status}`);
  await cache.put(url, res.redirected ? await unredirect(res) : res);
}

async function unredirect(res) {
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter(n => n.startsWith('prana-precache-') && n !== PRECACHE).map(n => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  // The page lists what it already loaded before this worker existed, so it is saved too
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    event.waitUntil(cacheUrls(data.urls));
  }
});

function isCacheable(url) {
  return url.origin === self.location.origin && !url.pathname.startsWith('/api/') && url.pathname !== '/sw.js';
}

async function cacheUrls(urls) {
  const cache = await caches.open(RUNTIME);
  for (const raw of urls.slice(0, 200)) {
    try {
      const url = new URL(raw, self.location.origin);
      if (!isCacheable(url) || (await caches.match(url.href))) continue;
      const res = await fetch(url.href);
      if (res.ok && !isPageInsteadOfFile(new Request(url.href), res)) await cache.put(url.href, res);
    } catch {
      /* best effort */
    }
  }
  await trimRuntime();
}

async function trimRuntime() {
  const cache = await caches.open(RUNTIME);
  const keys = await cache.keys();
  for (const req of keys.slice(0, Math.max(0, keys.length - RUNTIME_LIMIT))) await cache.delete(req);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!isCacheable(url)) return; // voice API, YouTube, other sites: straight to the network
  if (request.headers.has('range')) return; // partial media requests are not cached

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});

/** Latest page when online; the saved app when offline or the network is very slow. */
async function networkFirstPage(request) {
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NAV_TIMEOUT_MS)),
    ]);
    if (res && res.ok) return res;
    throw new Error('bad response');
  } catch {
    const cached = (await caches.match('/')) || (await caches.match('/index.html'));
    if (cached) return cached;
    return new Response('<h1>Prana is offline</h1><p>Open the app once with internet to save it on this device.</p>', {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
}

/**
 * Static hosts answer a missing file with the app page (status 200). Never save that
 * page under a script, style or font address, or it would break the app for good.
 */
function isPageInsteadOfFile(request, res) {
  const type = res.headers.get('Content-Type') || '';
  return type.includes('text/html') && !new URL(request.url).pathname.endsWith('.html');
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok && !isPageInsteadOfFile(request, res)) {
    const cache = await caches.open(RUNTIME);
    await cache.put(request, res.clone());
    trimRuntime();
  }
  return res;
}

async function staleWhileRevalidate(request, event) {
  const cached = await caches.match(request);
  const refresh = fetch(request)
    .then(async res => {
      if (res.ok && !isPageInsteadOfFile(request, res)) {
        const cache = await caches.open(RUNTIME);
        await cache.put(request, res.clone());
        trimRuntime();
      }
      return res;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  const res = await refresh;
  return res || new Response('', { status: 504, statusText: 'Offline' });
}
