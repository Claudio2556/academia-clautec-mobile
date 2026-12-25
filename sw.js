/* ==========================================================================
   ACADEMIA CLAUTEC MOBILE — SERVICE WORKER (PWA OFFLINE)
   ========================================================================== */
const CACHE_NAME = 'clautec-mobile-v14';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './mobile-core.css?v=10',
  './mobile-core.js?v=12',
  './hub-abertura.css?v=5',
  './hub-abertura.js?v=5',
  './ui-improvements.css',
  './aulas-base.css',
  './demanda-planta.css',
  './aulas-engine.js',
  './calculadora_global.js',
  './relogio_cronometro.js',
  './menu-curso.html',
  './menu-aulas.html',
  './menu-lavadora.html',
  './aula-1.html',
  './aula-2.html',
  './aula-3.html',
  './aula-4.html',
  './aula-5.html',
  './aula-6.html',
  './aula-7.html',
  './aula-8.html',
  './aula-9.html',
  './aula-10.html',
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
  './cursos/eletrica/aula-1.html',
  './cursos/eletrica/aula-2.html',
  './cursos/eletrica/aula-3.html',
  './cursos/eletrica/aula-4.html',
  './cursos/eletrica/aula-5.html',
  './cursos/eletrica/aula-6.html',
  './cursos/eletrica/aula-7.html',
  './cursos/eletrica/aula-8.html',
  './cursos/eletrica/aula-9.html',
  './cursos/eletrica/aula-10.html',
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
