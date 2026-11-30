/* Daily Lock-In service worker — network-first app shell + offline photo cache */
const CACHE_NAME = 'daily-lockin-v6';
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
      } catch (error) { /* cache the photo when it is next viewed online */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('daily-lockin-') && ![CACHE_NAME, PHOTO_CACHE].includes(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Keep remote photo backgrounds available offline after they have been cached.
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

  // Same-origin app files: try the network first so deployed fixes appear promptly.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const appShell = await cache.match('./index.html') || await cache.match('./');
          if (appShell) return appShell;
        }
        return new Response('Daily Lock-In is unavailable offline. Reconnect and reload the app.', {
          status: 503,
          statusText: 'Offline'
        });
      }
    })());
  }
});
