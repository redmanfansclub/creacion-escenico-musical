// =====================================================================
//  CEM · sw.js — guarda la app en el dispositivo para abrirla sin conexión.
//  Al publicar una versión nueva, cambia VERSION para que se actualice.
//  · La app (HTML, estilos, scripts, iconos): se guarda al instalar.
//  · Letras y librería de Supabase: se guardan la primera vez que se usan.
//  · Los datos (Supabase) NUNCA se guardan aquí: van siempre a la red.
// =====================================================================
const VERSION = 'cem-8.2.1';
const APP = [
  './', './index.html', './manifest.json', './icono.svg',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon.ico', './favicon-32.png',
  './css/cem.css', './css/forma.css', './css/estado.css',
  './js/app.js',
  ...['arranque','calculo','red','datos','sesion','marco','hoy','evaluar','pdf','fichas','produccion','config','acciones','cambios','formularios','utiles','escaleta','musical','guion','diario','canciones','escenografia','lectura','planifica','notas','ensayo','funcion','estadisticas','eventos','estado','mapa','repertorio','presentaciones','arrastre','panel','duraciones','hojaalumno','regiduria','classroom','mes'].map(n => `./js/${n}.js`),
];
const LIBS = 'cem-librerias';   // letras y Supabase: no se borran al actualizar la app
const esLibreria = u => /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.hostname);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(APP.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== LIBS && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('.supabase.co')) return;            // datos: siempre a la red
  if (esLibreria(u)) {                                         // letras y librería: del dispositivo, y se renuevan detrás
    e.respondWith(caches.open(LIBS).then(async c => {
      const guardada = await c.match(r);
      const red = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => guardada);
      return guardada || red;
    }));
    return;
  }
  if (u.origin === location.origin) {                          // la app: primero la red (siempre lo último), si no hay, la guardada
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(r, copia)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('./index.html'))));
  }
});
