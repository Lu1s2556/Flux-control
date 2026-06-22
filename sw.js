// Service Worker – FeatureFlux Control (Offline-ready)
// Estrategia: Cache-First para estáticos, Network-First para API

const CACHE_NAME = 'featureflux-cache-v2';
const CACHE_API  = 'featureflux-api-v1';

const RECURSOS_ESTATICOS = [
  './',
  './index.html',
  './styles.css',
  './app.js'
];

// ── Instalación: pre-cachear recursos estáticos ─────────────────────
self.addEventListener('install', evento => {
  evento.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(RECURSOS_ESTATICOS))
      .then(() => console.log('[SW] Recursos estáticos cacheados correctamente'))
  );
  self.skipWaiting();
});

// ── Activación: limpiar cachés obsoletas ────────────────────────────
self.addEventListener('activate', evento => {
  const cachesValidas = [CACHE_NAME, CACHE_API];
  evento.waitUntil(
    caches.keys().then(nombres =>
      Promise.all(
        nombres
          .filter(nombre => !cachesValidas.includes(nombre))
          .map(nombre => {
            console.log(`[SW] Eliminando caché obsoleta: ${nombre}`);
            return caches.delete(nombre);
          })
      )
    )
  );
  self.clients.claim();
});

// ── Intercepción de peticiones ──────────────────────────────────────
self.addEventListener('fetch', evento => {
  const url = new URL(evento.request.url);

  // Solo interceptar peticiones GET (las mutaciones siempre van a la red)
  if (evento.request.method !== 'GET') {
    return;
  }

  // Peticiones al API: Network-First con fallback a caché
  if (url.pathname.startsWith('/api/')) {
    evento.respondWith(networkFirstConCache(evento.request));
    return;
  }

  // Recursos estáticos: Cache-First con fallback a red
  evento.respondWith(cacheFirstConRed(evento.request));
});

/**
 * Estrategia Network-First:
 * 1. Intenta obtener la respuesta de la red.
 * 2. Si tiene éxito, guarda una copia en la caché del API y la devuelve.
 * 3. Si falla (offline), devuelve la versión cacheada (modo lectura).
 */
async function networkFirstConCache(peticion) {
  try {
    const respuestaRed = await fetch(peticion);

    // Solo cachear respuestas exitosas de tipo GET
    if (respuestaRed.ok) {
      const clon = respuestaRed.clone();
      const cacheApi = await caches.open(CACHE_API);
      await cacheApi.put(peticion, clon);
      console.log(`[SW] API cacheada: ${peticion.url}`);
    }

    return respuestaRed;
  } catch (error) {
    console.warn(`[SW] Red no disponible para ${peticion.url}, buscando en caché...`);
    const respuestaCacheada = await caches.match(peticion);

    if (respuestaCacheada) {
      console.log(`[SW] Sirviendo desde caché API: ${peticion.url}`);
      return respuestaCacheada;
    }

    // Sin red y sin caché: devolver respuesta vacía con indicador offline
    console.error(`[SW] Sin datos disponibles para: ${peticion.url}`);
    return new Response(
      JSON.stringify([]),
      {
        status: 503,
        statusText: 'Sin conexión',
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Estrategia Cache-First:
 * 1. Busca en la caché primero.
 * 2. Si no encuentra, va a la red y guarda la respuesta.
 */
async function cacheFirstConRed(peticion) {
  const respuestaCacheada = await caches.match(peticion);

  if (respuestaCacheada) {
    return respuestaCacheada;
  }

  try {
    const respuestaRed = await fetch(peticion);
    if (respuestaRed.ok) {
      const clon = respuestaRed.clone();
      const cache = await caches.open(CACHE_NAME);
      await cache.put(peticion, clon);
    }
    return respuestaRed;
  } catch (error) {
    console.error(`[SW] Recurso no disponible: ${peticion.url}`);
    return new Response('Recurso no disponible offline', { status: 503 });
  }
}
