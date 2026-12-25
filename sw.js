/* ==========================================================================
   ACADEMIA CLAUTEC MOBILE — SERVICE WORKER (PWA OFFLINE)
   ========================================================================== */
const CACHE_NAME = 'clautec-mobile-v11';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './mobile-core.css',
  './mobile-core.js',
  './hub-abertura.css',
  './hub-abertura.js',
  './ui-improvements.css',
  './aulas-base.css',
  './demanda-planta.css',
  './aulas-engine.js',
  './calculadora_global.js',
  './relogio_cronometro.js',
  './menu-curso.html',
  './menu-aulas.html',
  './menu-lavadora.html',
  './avaliacao-tv.html',
  './banco_questoes_tv.js',
  './banco_eletrica.js',
  './multimetro.html',
  './simulador-precificacao.html',
  './maquina-lavar.html',
  './bancada-eletrica.html',
  './defeito-nao-liga.html',
  './defeito-nao-enche.html',
  './defeito-nao-lava.html',
  './defeito-nao-centrifuga.html',
  './defeito-transbordando.html',
  './render_nao_lava.js',
  './cursos/eletrica/menu.html',
  './cursos/eletrica/menu-aulas.html',
  './cursos/eletrica/banco_questoes_eletrica.js',
  './cursos/microondas/menu.html',
  './cursos/ar-condicionado/menu.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {
        // Fallback: cache items individually so one missing item never blocks install
        return Promise.all(
          CORE_ASSETS.map((url) => cache.add(url).catch(() => null))
        );
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML, cache-first with background update for assets
  if (event.request.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
