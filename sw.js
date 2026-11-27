// SIPCE · la app siempre se pide primero a la red, así cada deploy llega sin cambiar nada acá
const CACHE = "sipce-v2";
const BASE = ["/", "/manifest.webmanifest", "/icon-192.png", "/favicon.ico", "/favicon-96.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sipce-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const pedido = e.request, url = new URL(pedido.url);
  if (pedido.method !== "GET") return;
  const propio = url.origin === self.location.origin;
  const libreria = url.hostname === "cdn.jsdelivr.net";
  if (!propio && !libreria) return; // Firebase y los datos nunca se guardan en esta caché

  const traer = () => fetch(pedido).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(pedido, copia)); }
    return r;
  });
  e.respondWith(libreria
    ? caches.match(pedido).then(g => g || traer())            // versiones fijas: primero la caché
    : traer().catch(() => caches.match(pedido).then(g => g || (pedido.mode === "navigate" ? caches.match("/") : Response.error()))));
});
