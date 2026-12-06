/* Gee's Recipes service worker. Scope: this folder only (e.g. /geesrecipes/).
   Versioned cache so a future deploy replaces it. Never caches the rest of the site. */
const VERSION = 'cd-261205-4';
const SHELL = 'geesrecipes-shell-' + VERSION;
const PHOTOS = 'geesrecipes-photos-' + VERSION;
const PHOTO_CAP = 80;

const SHELL_URLS = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './base_d3.css',
  './scale.js',
  './static-api.js',
  './data/fixture.js',
  './Gees_recipes_QR.png',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon-180.png',
  './fonts/Fraunces.ttf',
  './fonts/Fraunces-Italic.ttf',
  './fonts/Nunito.ttf'
];

function inScope(url) {
  try {
    const u = new URL(url, self.location.href);
    if (u.origin !== self.location.origin) return false;
    const scopePath = new URL('./', self.registration.scope).pathname;
    return u.pathname.startsWith(scopePath);
  } catch (e) {
    return false;
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(SHELL_URLS.map(u => new Request(u, { cache: 'reload' })));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, PHOTOS]);
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(k => k.startsWith('geesrecipes-') && !keep.has(k))
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(SHELL);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch (e) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const index = await cache.match('./index.html', { ignoreSearch: true }) || await cache.match('./');
      if (index) return index;
    }
    throw e;
  }
}

async function cacheFirst(request, cacheName, cap) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) {
    await cache.put(request, fresh.clone());
    if (cap) {
      const keys = await cache.keys();
      if (keys.length > cap) {
        await Promise.all(keys.slice(0, keys.length - cap).map(k => cache.delete(k)));
      }
    }
  }
  return fresh;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (!inScope(req.url)) return;
  const url = new URL(req.url);
  const path = url.pathname;
  const isDoc = req.mode === 'navigate' || path.endsWith('/') || path.endsWith('/index.html') || path.endsWith('fixture.js');
  const isPhoto = /\/photos\//.test(path);
  if (isDoc) {
    event.respondWith(networkFirst(req));
    return;
  }
  if (isPhoto) {
    event.respondWith(cacheFirst(req, PHOTOS, PHOTO_CAP));
    return;
  }
  event.respondWith(cacheFirst(req, SHELL));
});
