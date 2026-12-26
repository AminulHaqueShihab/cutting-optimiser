/* Offline support. Uses the newest version when online and the saved copy
 * when there is no signal, or when the network takes longer than 3 seconds. */
const CACHE = 'cutting-plan';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? './' : req; // the app is a single page
  const network = fetch(req).then(async (res) => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  const slow = new Promise((resolve) => setTimeout(resolve, 3000));
  e.respondWith((async () => {
    const quick = await Promise.race([network.catch(() => null), slow]);
    return quick || (await caches.match(key)) || network;
  })());
});
