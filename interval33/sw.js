/* Interval 33 - Service Worker（オフライン対応）
 * キャッシュ名は 'tabata-gp-' で始めない（ルートの SW に消されないように）。 */
const CACHE = 'interval33-v2';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  '../js/ios-audio.js',
  '../js/wakelock.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('interval33-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const ok = (res) => res && res.ok && (res.type === 'basic' || res.type === 'default');

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // network-first（オフライン時はキャッシュ）
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (ok(res)) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html')) ||
          new Response('offline', { status: 503 });
      }
    })());
    return;
  }

  // 静的ファイル: stale-while-revalidate
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    const net = fetch(req).then((res) => { if (ok(res)) cache.put(req, res.clone()).catch(() => {}); return res; }).catch(() => null);
    if (cached) { event.waitUntil(net); return cached; }
    return (await net) || new Response('', { status: 504 });
  })());
});
