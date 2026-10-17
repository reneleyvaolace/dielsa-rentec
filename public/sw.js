// Service Worker para Dielsa - Rentec PWA
// Proporciona soporte offline y caché para la app de captura de equipos

const CACHE_NAME = 'dielsa-rentec-v1';
const STATIC_ASSETS = [
  '/',
  '/login',
  '/operador',
  '/economico',
  '/dashboard',
  '/_next/static/css/',
  '/_next/static/js/',
];

// Instalar el Service Worker y cachear recursos estáticos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(STATIC_ASSETS)
          .catch((err) => {
            console.warn('No se pudieron cachear algunos recursos:', err);
          });
      })
  );
  self.skipWaiting();
});

// Activar el Service Worker y limpiar cachés antiguos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_NAME)
            .map((cacheName) => caches.delete(cacheName))
        );
      })
  );
  self.clients.claim();
});

// Interceptar peticiones de red para servir desde caché cuando esté offline
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Solo manejar peticiones del mismo origen
  if (url.origin !== self.location.origin) {
    return;
  }

  // Estrategia: Cache primero, luego red (Cache First)
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request)
          .then((networkResponse) => {
            // Clonar la respuesta para cachear
            if (networkResponse.ok && request.method === 'GET') {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(request, responseClone);
                });
            }
            return networkResponse;
          })
          .catch(() => {
            // Si está offline y no hay caché, mostrar página offline
            if (request.destination === 'document') {
              return caches.match('/login');
            }
            return new Response(
              JSON.stringify({ error: 'Sin conexión' }),
              { status: 503, headers: { 'Content-Type': 'application/json' } }
            );
          });
      })
  );
});

// Escuchar mensajes para actualizar el Service Worker
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
