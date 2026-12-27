/* ==========================================================================
   ACADEMIA CLAUTEC MOBILE — SERVICE WORKER (PWA OFFLINE)
   ========================================================================== */
const CACHE_NAME = 'clautec-mobile-v57';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg?v=2',
  './icons/icon-192.png?v=2',
  './icons/icon-512.png?v=2',
  './mobile-core.css?v=15',
  './mobile-core.js?v=13',
  './hub-abertura.css?v=7',
  './hub-abertura.js?v=7',
  './ui-improvements.css',
  './aulas-base.css',
  './demanda-planta.css?v=55',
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
  './avaliacao-aula-1.html',
  './avaliacao-aula-2.html',
  './avaliacao-aula-3.html',
  './avaliacao-aula-4.html',
  './avaliacao-aula-5.html',
  './avaliacao-aula-6.html',
  './avaliacao-aula-7.html',
  './avaliacao-aula-8.html',
  './avaliacao-aula-9.html',
  './avaliacao-aula-10.html',
  './avaliacao-tv.html',
  './banco_questoes_tv.js',
  './banco_eletrica.js',
  './multimetro.html',
  './simulador-precificacao.html',
  './maquina-lavar.html',
  './bancada-eletrica.html',
  './bancada-motor.js',
  './bancada-lavadora.js',
  './bancada-recursos-avancados.js',
  './bancada-ui.js?v=114',
  './projeto-eletrico-modelo.js?v=51',
  './projeto-eletrico-roteamento.js?v=52',
  './projeto-eletrico-validacao.js?v=51',
  './projeto-eletrico-prancha.js?v=51',
  './demanda-mobile-wizard.js?v=57',
  './demanda-nbr5410.js?v=57',
  './planta-demanda.js?v=55',
  './prancha-qdc-pro.js?v=51',
  './padrao-enel-ce-modulos.js',
  './atuador-consul-modulo.js',
  './capacitor-12uf-modulo.js',
  './interruptor-simples-modulo.js',
  './interruptor-duplo-modulo.js',
  './tomada-modular-modulo.js',
  './eletroboia-modulo.js',
  './microswitch-tampa-cwh11-modulo.js',
  './placa-bwl11-cp3621500-modulo.js',
  './placa-cp3631575-modulo.js',
  './placa-cwh11-cp3611548-modulo.js',
  './placa-cwh12-cp3611543-modulo.js',
  './placa-interface-bwl11-modulo.js',
  './placa-interface-lac13-modulo.js',
  './pressostato-cwh12-modulo.js',
  './trava-da072-modulo.js',
  './qdc-studio-estudo/index.html',
  './qdc-studio-estudo/styles.css',
  './qdc-studio-estudo/js/model-casa-basica.js',
  './qdc-studio-estudo/js/simulation-engine.js',
  './qdc-studio-estudo/js/prancha-qdc-pro.js',
  './qdc-studio-estudo/js/demanda-nbr5410.js',
  './qdc-studio-estudo/js/demanda-workspace.js',
  './qdc-studio-estudo/js/instruments.js',
  './qdc-studio-estudo/js/canvas-renderer.js',
  './qdc-studio-estudo/js/ui-panels.js',
  './qdc-studio-estudo/js/app.js',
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
        .catch(() =>
          caches.match(event.request, { ignoreSearch: true }).then((c) => c || caches.match('./index.html'))
        )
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
        .catch(() => cached || caches.match(event.request, { ignoreSearch: true }));
      return cached || fetchPromise;
    })
  );
});
