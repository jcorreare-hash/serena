/* Serena (antes Cuentas Claras): guarda la app en el celular para que abra sin señal.
   Los datos nunca pasan por aquí: van directo a la hoja de Google. */
const VERSION = 'serena-v18-0-2';
/* 18 · El caché lleva la dirección de la app: si en el mismo dominio hay dos copias (la de siempre y una de prueba),
   ninguna borra la de la otra. Al activarse, borra solo los cachés viejos que guardaban archivos de su propia dirección. */
const ALCANCE = self.registration.scope;
const CACHE = VERSION + ' ' + new URL(ALCANCE).pathname;
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './fonts/geist.woff2',
  './fonts/manrope.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.open(k).then((c) => c.keys())
        .then((reqs) => (reqs.some((r) => r.url.indexOf(ALCANCE) === 0) ? caches.delete(k) : null)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // La página: primero la red (para recibir actualizaciones) y, sin señal, la copia guardada.
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    e.respondWith(
      fetch(req)
        .then((res) => { const copia = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copia)); return res; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }
  // Íconos, letras y manifiesto: la copia guardada primero.
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
