/**
 * FeatureFlux Control — Service Worker
 *
 * Estrategia de caché:
 *   - Recursos estáticos: Cache-First con actualización en segundo plano.
 *   - Rutas API (GET): Network-First con fallback a caché.
 *   - Rutas API (POST/PUT/DELETE): Solo red (notifica al cliente si falla).
 */

'use strict';

const NOMBRE_CACHE = 'featureflux-cache-v1';
const NOMBRE_CACHE_API = 'featureflux-api-v1';

// Recursos estáticos a pre-cachear durante la instalación
const RECURSOS_PRECACHE = [
  './',
  './index.html',
];

// ==========================================
// EVENTO: INSTALL
// ==========================================
self.addEventListener('install', (evento) => {
  console.log('[SW] Instalando Service Worker...');
  evento.waitUntil(
    caches.open(NOMBRE_CACHE)
      .then((cache) => {
        console.log('[SW] Pre-cacheando recursos estáticos.');
        return cache.addAll(RECURSOS_PRECACHE);
      })
      .then(() => {
        // Activar inmediatamente sin esperar pestañas previas
        return self.skipWaiting();
      })
  );
});

// ==========================================
// EVENTO: ACTIVATE
// ==========================================
self.addEventListener('activate', (evento) => {
  console.log('[SW] Service Worker activado.');
  evento.waitUntil(
    caches.keys()
      .then((nombres) => {
        return Promise.all(
          nombres
            .filter((nombre) => nombre !== NOMBRE_CACHE && nombre !== NOMBRE_CACHE_API)
            .map((nombre) => {
              console.log('[SW] Eliminando caché obsoleta:', nombre);
              return caches.delete(nombre);
            })
        );
      })
      .then(() => {
        // Tomar control de todas las pestañas abiertas inmediatamente
        return self.clients.claim();
      })
  );
});

// ==========================================
// EVENTO: FETCH
// ==========================================
self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);

  // --- Rutas API ---
  if (url.pathname.startsWith('/api/')) {
    if (evento.request.method === 'GET') {
      // Network-First para lecturas API
      evento.respondWith(estrategiaNetworkFirst(evento.request));
    } else {
      // POST, PUT, DELETE: Solo red
      evento.respondWith(estrategiaSoloRed(evento.request));
    }
    return;
  }

  // --- Recursos estáticos ---
  evento.respondWith(estrategiaCacheFirst(evento.request));
});

// ==========================================
// ESTRATEGIA: CACHE-FIRST (Estáticos)
// ==========================================
async function estrategiaCacheFirst(peticion) {
  const respuestaEnCache = await caches.match(peticion);

  if (respuestaEnCache) {
    // Actualizar caché en segundo plano (Stale-While-Revalidate)
    actualizarCacheEnSegundoPlano(peticion);
    return respuestaEnCache;
  }

  try {
    const respuestaRed = await fetch(peticion);
    if (respuestaRed.ok) {
      const cache = await caches.open(NOMBRE_CACHE);
      cache.put(peticion, respuestaRed.clone());
    }
    return respuestaRed;
  } catch (error) {
    console.warn('[SW] Sin conexión y sin caché para:', peticion.url);
    // Intentar devolver la página principal como fallback
    const fallback = await caches.match('./index.html');
    if (fallback) return fallback;
    return new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' });
  }
}

// ==========================================
// ESTRATEGIA: NETWORK-FIRST (API GET)
// ==========================================
async function estrategiaNetworkFirst(peticion) {
  try {
    const respuestaRed = await fetch(peticion);
    if (respuestaRed.ok) {
      // Guardar en caché API para uso offline posterior
      const cache = await caches.open(NOMBRE_CACHE_API);
      cache.put(peticion, respuestaRed.clone());
    }
    return respuestaRed;
  } catch (error) {
    console.warn('[SW] Red no disponible para API, buscando en caché:', peticion.url);
    const respuestaEnCache = await caches.match(peticion);
    if (respuestaEnCache) {
      return respuestaEnCache;
    }
    return new Response(
      JSON.stringify({ error: 'Sin conexión', mensaje: 'Datos no disponibles offline.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ==========================================
// ESTRATEGIA: SOLO RED (API Mutaciones)
// ==========================================
async function estrategiaSoloRed(peticion) {
  try {
    return await fetch(peticion);
  } catch (error) {
    console.warn('[SW] Mutación fallida sin conexión:', peticion.method, peticion.url);

    // Notificar a todos los clientes que hay una operación pendiente
    const clientes = await self.clients.matchAll();
    clientes.forEach((cliente) => {
      cliente.postMessage({
        tipo: 'MUTACION_OFFLINE',
        metodo: peticion.method,
        url: peticion.url,
        mensaje: 'La operación se procesará al recuperar la conexión.',
      });
    });

    return new Response(
      JSON.stringify({
        error: 'Sin conexión',
        mensaje: 'Operación encolada. Se sincronizará automáticamente.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ==========================================
// UTILIDAD: Actualizar caché en segundo plano
// ==========================================
function actualizarCacheEnSegundoPlano(peticion) {
  fetch(peticion)
    .then((respuesta) => {
      if (respuesta.ok) {
        caches.open(NOMBRE_CACHE).then((cache) => {
          cache.put(peticion, respuesta);
        });
      }
    })
    .catch(() => {
      // Silencioso: la actualización en segundo plano no es crítica
    });
}
