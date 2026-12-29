const CACHE_NAME = "roxter-estado-v1";
const ASSETS = [
  "./",
  "app-estado.html",
  "estilo.css",
  "config.js",
  "img/icono.png",
  "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=Outfit:wght@400;600&display=swap"
];

// Instalación: guardar en caché los recursos esenciales
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch((err) => {
        console.warn("SW: algunos recursos no se pudieron cachear:", err);
      });
    })
  );
  self.skipWaiting();
});

// Activación: limpiar cachés antiguas
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Estrategia: cache-first para assets estáticos, network-first para la API del servidor
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // API de estado del servidor: siempre intentar la red, fallback a caché
  if (url.hostname.includes("api.mcsrvstat.us")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Demás recursos: caché primero, luego red
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (event.request.method === "GET" && response.ok) {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        }
        return response;
      });
    })
  );
});
