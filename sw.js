// La web anterior guardaba copias en el navegador con un service worker; esta no lo usa.
// Este archivo solo sirve para que quien ya la visitó se quede sin esas copias. No hay que registrarlo.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('jmagesp-')) await caches.delete(k);
    await self.registration.unregister();
  })());
});
