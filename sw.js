const scope = self.registration.scope;
const prefix = 'andi-dashboard:' + scope + ':';
const CACHE = prefix + 'v5';
const ASSETS = ['./','./index.html','./style.css','./app.js','./dashboard.js',
  './todos.js','./backup.js','./training.js','./nutrition.js',
  './manifest.webmanifest','./icon-192.png','./icon-512.png'];

self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== CACHE) await caches.delete(name);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return (await cache.match(new URL('index.html', scope).href)) || Response.error();
    }
    return Response.error();
  }));
});
