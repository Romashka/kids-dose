const scope = self.registration.scope;
const cachePrefix = `kids-dose:${scope}:`;
const cacheName = `${cachePrefix}__SITE_VERSION__`;
const home = new URL('./index.html', scope).href;
const assets = [
  './index.html',
  './style.css',
  './app.mjs',
  './dose.mjs',
  './medicines.mjs',
  './app.webmanifest',
  './icons/app-192.png',
  './icons/app-512.png',
  './icons/apple-touch.png',
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(url => new Request(url, { cache: 'reload' }))),
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = request.mode === 'navigate' && url.href === scope ? home : url.href;
  if (!assets.includes(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) ?? fetch(request);
  })());
});
