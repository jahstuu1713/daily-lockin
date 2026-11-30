/* Daily Lock-In service worker — offline app + cached photo backgrounds */
const CACHE_NAME = 'daily-lockin-v5';
const PHOTO_CACHE = 'daily-lockin-photos-v1';
const APP_FILES = ['./', './index.html', './manifest.json', './icon.svg'];
const PHOTO_URLS = [
  'https://images.unsplash.com/photo-1671159593357-ee577a598f71?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1658660854207-8886b1d69bb8?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1741671365539-f73f0654959e?auto=format&fit=crop&w=900&q=85',
  'https://divnil.com/wallpaper/ipad/img/app/f/l/flowing-gradient-1_20250418_raw.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const appCache = await caches.open(CACHE_NAME);
    await Promise.all(APP_FILES.map(async file => {
      try { await appCache.add(file); } catch (error) { /* optional app asset */ }
    }));
    const photoCache = await caches.open(PHOTO_CACHE);
    await Promise.all(PHOTO_URLS.map(async url => {
      try {
        const response = await fetch(url, { mode: 'no-cors', cache: 'reload' });
        if (response && (response.ok || response.type === 'opaque')) {
          await photoCache.put(url, response);
        }
      } catch (error) { /* the photo will be cached when it is next viewed online */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('daily-lockin-') && ![CACHE_NAME, PHOTO_CACHE].includes(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Cache photo requests (including cross-origin opaque image responses).
  if (request.destination === 'image' && url.origin !== self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(PHOTO_CACHE);
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504, statusText: 'Offline image unavailable' });
      }
    })());
    return;
  }

  // App shell: serve cached files immediately and refresh them in the background.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    })());
  }
});
