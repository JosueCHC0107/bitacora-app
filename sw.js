// Service worker: la app abre sin señal (en el traslado). Red primero (máximo 3 s), copia guardada si no hay red.
// Subir VERSION en cada publicación para que el teléfono tome los cambios.
// Las fotos (media/recetas) no se precargan: se guardan solas la primera vez que se ven.
// Los videos (.mp4) van directo a la red: Safari los pide por partes y esas respuestas no se pueden guardar.
// Sin señal, el video no aparece y el resto de la sesión funciona igual.
const VERSION = 'bitacora-2026-12-22b';
const FILES = ['./', './index.html', './app.js', './data.js', './plan.js', './media/media.js', './manifest.webmanifest', './manifest-yari.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!same && !font) return;
  if (url.pathname.endsWith('.mp4')) return;
  // Red primero, pero con señal débil no se espera más de 3 s: se sirve la copia guardada
  // y la descarga sigue en segundo plano para actualizar la copia.
  const net = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); return caches.open(VERSION).then((c) => c.put(req, copy)).then(() => res, () => res); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (!cached) {
      try { return await net; } catch (err) { return (await caches.match('./index.html')) || Response.error(); }
    }
    const late = new Promise((r) => setTimeout(() => r(null), 3000));
    try { const res = await Promise.race([net, late]); if (res) return res; } catch (err) {}
    return cached;
  })());
});
