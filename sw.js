// La web funciona sin conexión una vez vista (como los juegos).
// Solo se ocupa de la portada (/ y /en/) y de sus archivos (css/, js/, img/):
// las páginas y los archivos se piden primero a la red y, si no hay, salen de
// lo guardado; las imágenes salen de lo guardado y se renuevan por detrás.
// Todo lo demás (la clasificación, los manuales, el vídeo, otros dominios…)
// va directo a la red, como si este archivo no existiera.

const V = '20261226f';
const CAJA = `jmagesp-${V}`;
const MODULOS = ['web', 'fondo', 'sonido', 'logros', 'capturas', 'ruleta', 'vivo'];
const PRECARGA = [
  './', './en/', `./css/web.css?v=${V}`, ...MODULOS.map((m) => `./js/${m}.js?v=${V}`),
  './favicon.svg', './img/app-180.png', './img/app-192.png', './manifest.webmanifest', './en/manifest.webmanifest',
  './img/eb-icon.png', './img/ma-icon.png', './img/cm-icon.png', './img/eb-arte-cerezos-960.webp', './img/ma-key-960.webp', './img/eb-video-poster.webp',
];
const NUESTRO = /^\/(?:(?:en\/)?(?:index\.html)?|(?:css|js|img)\/.+|(?:en\/)?manifest\.webmanifest|favicon\.svg)$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(PRECARGA)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('jmagesp-') && k !== CAJA) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !NUESTRO.test(url.pathname)) return;
  if (url.pathname.startsWith('/img/')) e.respondWith(guardadoPrimero(e, req));
  else e.respondWith(redPrimero(req));
});

async function redPrimero(req) {
  const caja = await caches.open(CAJA);
  try {
    const r = await fetch(req);
    if (r.ok) caja.put(req, r.clone());
    return r;
  } catch (err) {
    const g = await caja.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (g) return g;
    throw err;
  }
}

async function guardadoPrimero(e, req) {
  const caja = await caches.open(CAJA);
  const g = await caja.match(req);
  const nueva = fetch(req).then((r) => { if (r.ok) caja.put(req, r.clone()); return r; });
  if (g) {
    e.waitUntil(nueva.catch(() => {}));
    return g;
  }
  return nueva;
}
