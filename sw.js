// Mi Furgo: la app se guarda en el móvil para abrirse aunque la Raspberry esté
// apagada. Siempre intenta primero la versión nueva (3 s); si no llega, usa la guardada.
// Los datos (nevera, batería) van en directo por internet, no se guardan aquí.
const CACHE = 'mifurgo-v29';
const BASICO = ['./', './index.html', './manifest.json', './logo.svg', './icono-192.png', './icono-512.png',
  './icono-512-maskable.png', './apple-touch-icon.png', './logo-windcamper.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.pathname.endsWith('/gps.json') || u.pathname.endsWith('/aparcado')) return;   // la posición, siempre en directo
  const propio = u.origin === location.origin && u.port === location.port;
  const libreria = u.hostname === 'cdnjs.cloudflare.com' || u.hostname === 'unpkg.com' || u.hostname === 'cdn.jsdelivr.net';
  if (!propio && !libreria) return;            // vídeo, fotos y mensajes: en directo
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 3000);
      const resp = await fetch(r, { signal: ctl.signal });
      clearTimeout(t);
      if (resp.ok || resp.type === 'opaque') c.put(r, resp.clone());
      return resp;
    } catch (err) {
      const g = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await c.match('./index.html') : null);
      if (g) return g;
      throw err;
    }
  })());
});
