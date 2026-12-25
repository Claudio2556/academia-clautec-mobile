/* ==========================================================================
   ACADEMIA CLAUTEC MOBILE — MOTOR TOUCH, PWA E LIMPEZA DE MÍDIA PESADA
   Arquivo: mobile-core.js
   ========================================================================== */
(function () {
  'use strict';

  // Marca global para scripts detectarem modo mobile
  window.CLAUTEC_MOBILE = true;

  // 1. Descobrir caminho base relativo (raiz ou cursos/<curso>/)
  function getBasePath() {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (path.indexOf('/cursos/') !== -1) {
      return '../../';
    }
    return './';
  }
  var BASE = getBasePath();

  // 2. Interceptar Audio para arquivos .mp3/.wav ausentes (evita erros 404 no console)
  var NativeAudio = window.Audio;
  if (typeof NativeAudio === 'function') {
    window.Audio = function (src) {
      if (typeof src === 'string' && (src.indexOf('audios_voz') !== -1 || src.indexOf('arquivos/') !== -1 || /\.(mp3|wav|ogg)(\?|$)/i.test(src))) {
        return {
          src: src,
          volume: 1,
          currentTime: 0,
          paused: true,
          play: function () {
            var self = this;
            setTimeout(function () {
              if (typeof self.onerror === 'function') self.onerror(new Event('error'));
            }, 0);
            return Promise.resolve();
          },
          pause: function () {},
          load: function () {},
          addEventListener: function () {},
          removeEventListener: function () {}
        };
      }
      return new NativeAudio(src);
    };
    window.Audio.prototype = NativeAudio.prototype;
  }

  // Também neutralizar <audio> elementos no DOM que apontem para .mp3 ausentes
  if (typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype) {
    var origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      var s = this.getAttribute('src') || this.src || '';
      if (!s || /\.(mp3|wav|ogg)(\?|$)/i.test(s) || s.indexOf('audios_voz') !== -1) {
        return Promise.resolve();
      }
      return origPlay.apply(this, arguments);
    };
  }

  // 3. Registrar Service Worker (PWA Offline)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(BASE + 'sw.js').catch(function () {});
    });
  }

  // 4. Suporte a botão "Instalar App" (PWA beforeinstallprompt)
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    injectInstallButton();
  });

  function injectInstallButton() {
    if (!deferredPrompt) return;
    if (document.getElementById('btn-clautec-pwa-install')) return;
    var footerActions = document.querySelector('body.pg-hub-cursos .footer-actions');
    if (!footerActions) return;

    var btn = document.createElement('button');
    btn.id = 'btn-clautec-pwa-install';
    btn.className = 'btn-tool btn-pwa-install';
    btn.style.gridColumn = '1 / -1';
    btn.innerHTML = '📲 Instalar App no Celular';
    btn.onclick = function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        btn.remove();
      });
    };
    footerActions.appendChild(btn);
  }

  // 5. Ocultar automaticamente qualquer imagem quebrada (mídias pesadas removidas)
  function setupBrokenImageGuard() {
    document.addEventListener('error', function (e) {
      var target = e.target;
      if (target && target.tagName === 'IMG') {
        target.classList.add('mobile-img-hidden');
        var parent = target.parentElement;
        if (parent && parent.classList && (parent.classList.contains('card-img-wrap') || parent.classList.contains('modal-img-wrap'))) {
          parent.style.display = 'none';
        }
      }
    }, true);
  }

  // 6. Adaptar textos exclusivos de TV para celular
  function cleanTvCopy() {
    var replacements = [
      [/Selecione com o controle remoto e aperte\s*<b>OK<\/b>\s*para abrir o curso ou ferramenta:?/gi, 'Toque no curso ou ferramenta que deseja abrir:'],
      [/Selecione uma opção para iniciar na sua TV:?/gi, 'Escolha o que deseja estudar ou simular:'],
      [/Show de Perguntas Widescreen TV 1080p:/gi, 'Quiz Interativo:'],
      [/Meça tensão, resistência e continuidade na TV/gi, 'Meça tensão, resistência e continuidade no celular'],
      [/PLATAFORMA MULTI-CURSOS TV/gi, 'PLATAFORMA MULTI-CURSOS MOBILE'],
      [/\[OK \/ Voltar\]/gi, ''],
      [/\[OK\]/gi, '']
    ];

    var selectors = ['.subtitle', '.btn-desc', '.btn-fechar-modal', '.badge-top'];
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        var html = el.innerHTML;
        var changed = false;
        replacements.forEach(function (pair) {
          if (pair[0].test(html)) {
            html = html.replace(pair[0], pair[1]);
            changed = true;
          }
        });
        if (changed) el.innerHTML = html;
      });
    });

    // Encurtar rótulos da barra inferior das aulas em celulares estreitos
    if (window.innerWidth < 520) {
      var btnQuiz = document.getElementById('btn-quiz-nav');
      if (btnQuiz) btnQuiz.textContent = '🏆 Quiz';
      var btnPrev = document.getElementById('btn-prev');
      if (btnPrev) btnPrev.textContent = '◀ Ant.';
      var btnNext = document.getElementById('btn-next');
      if (btnNext) btnNext.textContent = 'Próx. ▶';
    }
  }

  // 7. Gestos de deslizar (swipe) nas aulas + auto-scroll do tópico ativo
  function setupLessonTouchEnhancements() {
    var mainSlide = document.getElementById('main-slide-container');
    if (!mainSlide) return;

    var startX = 0;
    var startY = 0;
    mainSlide.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches.length) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    mainSlide.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0 && typeof window.nextTopic === 'function') {
          window.nextTopic();
        } else if (dx > 0 && typeof window.prevTopic === 'function') {
          window.prevTopic();
        }
      }
    }, { passive: true });

    // Centralizar o tópico ativo na barra horizontal sempre que mudar
    var sidebar = document.getElementById('sidebar-topics');
    if (sidebar && typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        var active = sidebar.querySelector('.topic-item.active');
        if (active && typeof active.scrollIntoView === 'function') {
          active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
      obs.observe(sidebar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    // Injetar botão "⚒ Menu" na barra inferior e a gaveta deslizável unificada nas aulas
    setupLessonMenuDrawer();
  }

  function setupLessonMenuDrawer() {
    var footer = document.querySelector('.app-screen footer.bottom-nav');
    if (!footer || document.getElementById('btn-mobile-menu-aula')) return;

    var path = (window.location.pathname || '').replace(/\\/g, '/');
    var file = (path.split('/').pop() || '').toLowerCase();
    var aulaMatch = file.match(/^aula-([1-9]|10)\.html$/);
    if (!aulaMatch) return;

    var btnVoltar = document.getElementById('btn-voltar-menu');
    if (btnVoltar) btnVoltar.textContent = '‹ Aulas';

    // Encurtar botões do modal de card expandido para caberem elegantes em 1 linha
    var btnFecharCard = document.getElementById('btn-fechar-card');
    if (btnFecharCard) btnFecharCard.textContent = '✖ Fechar';
    var btnExpPrev = document.getElementById('btn-exp-prev');
    if (btnExpPrev) btnExpPrev.textContent = '◀ Anterior';
    var btnExpNext = document.getElementById('btn-exp-next');
    if (btnExpNext) btnExpNext.textContent = 'Próximo ▶';

    var btnMenu = document.createElement('button');
    btnMenu.id = 'btn-mobile-menu-aula';
    btnMenu.type = 'button';
    btnMenu.className = 'nav-btn btn-mobile-menu-aula';
    btnMenu.textContent = '⚒ Ferramentas';
    footer.appendChild(btnMenu);

    var isEletrica = path.indexOf('/cursos/eletrica/') !== -1;
    var numAula = aulaMatch[1];
    var numInt = parseInt(numAula, 10);
    var retornoRel = isEletrica ? ('cursos/eletrica/' + file) : file;

    var quizHref = isEletrica
      ? (BASE + 'avaliacao-tv.html?modo=eletrica_aula_' + numAula + '&retorno=' + encodeURIComponent(retornoRel))
      : (BASE + 'avaliacao-tv.html?aula=' + numAula);
    var bancadaHref = isEletrica
      ? (BASE + 'bancada-eletrica.html?retorno=' + encodeURIComponent(retornoRel))
      : (BASE + 'bancada-eletrica.html?curso=lavadora&retorno=' + encodeURIComponent(retornoRel));

    // Card Próxima Aula: Lavadora (Parte 3) e Elétrica (Parte 4)
    var proximaAulaCard = '';
    if (!isEletrica) {
      if (numInt >= 1 && numInt <= 9) {
        proximaAulaCard = '<a id="m-aula-proxima" href="aula-' + (numInt + 1) + '.html"><span>▶</span><b>Próxima Aula (Aula ' + (numInt + 1) + ')</b><small>Avançar no curso</small></a>';
      } else if (numInt === 10) {
        proximaAulaCard = '<a id="m-aula-proxima" href="avaliacao-tv.html?aula=10"><span>★</span><b>Avaliação da Aula 10</b><small>Quiz final do curso</small></a>';
      }
    } else {
      if (numInt >= 1 && numInt <= 9) {
        proximaAulaCard = '<a id="m-aula-proxima" href="aula-' + (numInt + 1) + '.html"><span>▶</span><b>Próxima Aula (Aula ' + (numInt + 1) + ')</b><small>Avançar no curso</small></a>';
      } else if (numInt === 10) {
        proximaAulaCard = '<a id="m-aula-proxima" href="' + quizHref + '"><span>★</span><b>Avaliação da Aula 10</b><small>Quiz final do curso</small></a>';
      }
    }

    var veu = document.createElement('div');
    veu.id = 'clautec-aula-veu';
    veu.hidden = true;

    var folha = document.createElement('section');
    folha.id = 'clautec-aula-folha';
    folha.setAttribute('role', 'dialog');
    folha.setAttribute('aria-modal', 'true');
    folha.hidden = true;

    var simuladoresHtml = isEletrica
      ? proximaAulaCard +
        (numInt === 10 ? '' : '<a href="' + quizHref + '"><span>★</span><b>Quiz da Aula ' + numAula + '</b><small>Avaliação desta aula</small></a>') +
        '<a href="' + bancadaHref + '"><span>ϟ</span><b>Bancada Elétrica</b><small>QDC, DR, DPS e circuitos</small></a>' +
        '<a data-ret="multimetro" href="' + BASE + 'multimetro.html"><span>◉</span><b>Multímetro</b><small>Tensão e continuidade</small></a>' +
        '<a data-ret="precificacao" href="' + BASE + 'simulador-precificacao.html"><span>R$</span><b>Precificação</b><small>Orçamentos e MEI</small></a>'
      : proximaAulaCard +
        (numInt === 10 ? '' : '<a href="' + quizHref + '"><span>★</span><b>Quiz da Aula ' + numAula + '</b><small>Avaliação desta aula</small></a>') +
        '<a href="' + BASE + 'menu-lavadora.html"><span>⚙</span><b>Funcionamento</b><small>Ciclo normal e defeitos</small></a>' +
        '<a href="' + bancadaHref + '"><span>ϟ</span><b>Bancada Virtual</b><small>Válvula, bomba e placa</small></a>' +
        '<a data-ret="multimetro" href="' + BASE + 'multimetro.html"><span>◉</span><b>Multímetro</b><small>Medir tensões e peças</small></a>';

    folha.innerHTML =
      '<div class="alca" aria-hidden="true"><span></span></div>' +
      '<h2>Ferramentas — Aula ' + numAula + '</h2>' +
      '<p class="folha-sub">Simuladores, avaliação e ferramentas da bancada</p>' +
      '<div class="folha-secao">Navegação, Simuladores &amp; Quiz</div>' +
      '<nav class="ferramentas">' + simuladoresHtml + '</nav>' +
      '<div class="folha-secao">Ferramentas</div>' +
      '<nav class="ferramentas">' +
        (isEletrica ? '' : '<a data-ret="precificacao" href="' + BASE + 'simulador-precificacao.html"><span>R$</span><b>Precificação</b><small>Orçamento e MEI</small></a>') +
        '<button type="button" id="m-aula-calc"><span>▦</span><b>Calculadora</b><small>Contas rápidas</small></button>' +
        '<button type="button" id="m-aula-cron"><span>◷</span><b>Cronômetro</b><small>Tempo de teste</small></button>' +
        '<a href="' + BASE + 'index.html"><span>▦</span><b>4 Cursos</b><small>Tela inicial</small></a>' +
      '</nav>' +
      '<button type="button" class="sair-folha" id="m-aula-fechar">✖&nbsp; Fechar</button>';

    document.body.appendChild(veu);
    document.body.appendChild(folha);

    function abrir() { veu.hidden = false; folha.hidden = false; }
    function fechar() { veu.hidden = true; folha.hidden = true; }

    btnMenu.addEventListener('click', abrir);
    veu.addEventListener('click', fechar);
    folha.querySelector('#m-aula-fechar').addEventListener('click', fechar);

    folha.querySelector('#m-aula-calc').addEventListener('click', function () {
      fechar();
      setTimeout(function () {
        if (window.ClautecCalc && typeof window.ClautecCalc.abrir === 'function') window.ClautecCalc.abrir();
      }, 150);
    });
    folha.querySelector('#m-aula-cron').addEventListener('click', function () {
      fechar();
      setTimeout(function () {
        if (window.ClautecArena && typeof window.ClautecArena.alternar === 'function') window.ClautecArena.alternar(true);
      }, 150);
    });

    folha.querySelectorAll('a[data-ret="multimetro"]').forEach(function (a) {
      a.addEventListener('click', function () {
        try {
          sessionStorage.setItem('multimetro_retorno_url', retornoRel);
          sessionStorage.setItem('multimetro_retorno_titulo', 'Aula ' + numAula);
        } catch (e) {}
      });
    });
    folha.querySelectorAll('a[data-ret="precificacao"]').forEach(function (a) {
      a.addEventListener('click', function () {
        try { sessionStorage.setItem('precificacao_retorno_url', retornoRel); } catch (e) {}
      });
    });
  }

  // 8. Barra auxiliar em simuladores complexos (botão Voltar + dica de paisagem)
  function setupSimulatorHelpers() {
    var file = (window.location.pathname.split('/').pop() || '').toLowerCase();
    var heavySimulators = [
      'bancada-eletrica.html',
      'maquina-lavar.html',
      'multimetro.html',
      'defeito-nao-liga.html',
      'defeito-nao-enche.html',
      'defeito-nao-lava.html',
      'defeito-nao-centrifuga.html',
      'defeito-transbordando.html'
    ];
    if (heavySimulators.indexOf(file) === -1) return;

    // Dica discreta para girar o celular se estiver em retrato estreito
    function checkLandscapeTip() {
      var existing = document.getElementById('clautec-landscape-tip');
      var dismissed = sessionStorage.getItem('clautec_landscape_tip_ok') === '1';
      var isNarrowPortrait = window.innerWidth < 680 && window.innerHeight > window.innerWidth;
      if (isNarrowPortrait && !dismissed && !existing) {
        var tip = document.createElement('div');
        tip.id = 'clautec-landscape-tip';
        tip.innerHTML = '<span>📱 Dica: gire o celular na horizontal para visualizar melhor este simulador.</span><button type="button">OK</button>';
        tip.querySelector('button').onclick = function () {
          sessionStorage.setItem('clautec_landscape_tip_ok', '1');
          tip.remove();
        };
        document.body.appendChild(tip);
      } else if (!isNarrowPortrait && existing) {
        existing.remove();
      }
    }

    checkLandscapeTip();
    window.addEventListener('resize', checkLandscapeTip);
  }

  // 9. Evitar salto de scroll por foco automático de Smart TV ao abrir a página
  function preventTvFocusJump() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      setTimeout(function () {
        if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        window.scrollTo(0, 0);
      }, 60);
    }
  }

  setupBrokenImageGuard();

  window.addEventListener('DOMContentLoaded', function () {
    cleanTvCopy();
    setupLessonTouchEnhancements();
    setupSimulatorHelpers();
    preventTvFocusJump();
    injectInstallButton();
  });
})();
