const CACHE_NAME = 'ytu-macka-hazirlik-c-shell-v2';

function getScopeBasePath() {
  const scopeUrl = new URL(self.registration.scope);
  return scopeUrl.pathname.endsWith('/')
    ? scopeUrl.pathname
    : `${scopeUrl.pathname}/`;
}

self.addEventListener('install', (event) => {
  const basePath = getScopeBasePath();
  const appShellAssets = [
    basePath,
    `${basePath}index.html`,
    `${basePath}manifest.webmanifest`,
  ];

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(appShellAssets))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // GÜVENLİK KURALI: Supabase Auth, REST API veya özel Storage imzalı URL isteklerini ASLA Service Worker önbelleğine alma!
  if (
    url.hostname.endsWith('.supabase.co') ||
    url.hostname.includes('accounts.google.com')
  ) {
    return;
  }

  // Gezinme (HTML) istekleri: Önce ağ, çevrimdışıysa uygulama kabuğu (App Shell)
  if (request.mode === 'navigate') {
    const indexKey = `${getScopeBasePath()}index.html`;
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(indexKey, copy));
          }
          return response;
        })
        .catch(() => caches.match(indexKey))
    );
    return;
  }

  // Statik varlıklar (JS/CSS/Font/Logo): Stale-While-Revalidate
  if (
    url.origin === self.location.origin ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'i.ibb.co'
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});
