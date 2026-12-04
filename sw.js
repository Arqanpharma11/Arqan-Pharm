// Arqan PWA v49: conditional network-first HTML, lightweight static shell, no bulk photo CacheStorage writes.
const CACHE_NAME = 'arkan-pharma-cloud-v49';
const SHELL = ['./icons/arqan-emerald-202612-192.png', './icons/arqan-emerald-202612-512.png', './icons/arqan-emerald-202612.svg', './index.html', './manifest.json', './arkan-logo.svg', './icons/arkan-192.png', './icons/arkan-512.png', './assets/arkan-platform-qr.svg', './marketing/arqan-logo-3d-fast.webp', './marketing/arqan-logo-3d-small.webp', './marketing/arqan-mark-3d-fast.webp', './assets/arkan-ui.css?v=fast49', './assets/arkan-cart-invoice.js?v=fast49', './assets/arkan-invoice-ui.js?v=1'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => Promise.allSettled(SHELL.map(path => cache.add(new Request(path, {cache:'reload'}))))));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('arkan-pharma-cloud-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (_) {} }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isHtml = request.mode === 'navigate' || /\/index\.html$/.test(url.pathname);
  if (isHtml) {
    event.respondWith((async () => {
      try {
        const preloaded = await event.preloadResponse;
        const response = preloaded || await fetch(new Request(request, { cache: 'no-cache' }));
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {}));
        }
        return response;
      } catch (_) {
        const cached = await caches.match(request);
        const root = new URL('./', self.registration.scope);
        const main = url.pathname === root.pathname || url.pathname === root.pathname + 'index.html';
        return cached || (main ? await caches.match('./index.html') : null) || Response.error();
      }
    })());
    return;
  }
  // Brand assets have immutable content within this cache release. Different
  // query strings point to the same image; normalize them to a single key.
  if (/\/(?:marketing\/arqan-(?:logo|mark)-3d(?:-fast|-small)?\.(?:png|webp)|arkan-logo\.svg|icons\/arkan-(?:192|512)\.png|icons\/arqan-emerald-202612(?:-192|-512)?\.(?:png|svg))$/.test(url.pathname)) {
    const key = new URL(url.pathname, url.origin).href;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(key);
      if (cached) return cached;
      const response = await fetch(key);
      if (response.ok) { try { await cache.put(key, response.clone()); } catch (_) {} }
      return response;
    })());
    return;
  }
  // Network-first for UI code; a release query busts stale CDN/browser copies.
  if (/\/assets\/arkan-(?:ui\.css|cart-invoice\.js|invoice-ui\.js)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = new URL(url.href);
        fresh.searchParams.set('arqan_release', '49');
        const response = await fetch(fresh.href, {cache:'no-cache', credentials:'same-origin'});
        if (response.ok) {
          try { await cache.put(request, response.clone()); } catch (_) {}
          return response;
        }
        return await cache.match(request) || response;
      } catch (_) { return await cache.match(request) || Response.error(); }
    })());
    return;
  }
  // Let the browser's native HTTP cache handle product photos. Caching every
  // full-resolution pharmacy image into the service-worker cache caused
  // excessive writes and memory pressure when browsing large lists.
  if (url.pathname.includes('/assets/product-images/')) return;
  // Static icons and manifest remain available offline without caching catalog media.
  const staticNames = ['/icons/arqan-emerald-202612-192.png', '/icons/arqan-emerald-202612-512.png', '/icons/arqan-emerald-202612.svg', '/manifest.json', '/arkan-logo.svg', '/icons/arkan-192.png', '/icons/arkan-512.png', '/assets/arkan-platform-qr.svg', '/assets/arkan-ui.css', '/marketing/arqan-logo-3d.png', '/marketing/arqan-mark-3d.png'];
  if (staticNames.some(name => url.pathname.endsWith(name))) {
    event.respondWith((async () => {
      try { return await fetch(new Request(request, {cache:'no-cache'})); }
      catch (_) { return await caches.match(request, {ignoreSearch:true}) || Response.error(); }
    })());
  }
});
