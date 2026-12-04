const CACHE = 'aowu-mobile-github-v1';
const BASE = new URL('./', self.location.href).pathname;
const STATIC = [BASE, BASE + 'index.html', BASE + 'manifest.webmanifest', BASE + 'assets/mascot.png', BASE + 'assets/memory.png', BASE + 'assets/icon.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(STATIC))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('aowu-mobile-') && key !== CACHE).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !STATIC.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
