/* interruptor-simples-modulo.js — Interruptor Simples Modular (HTML/CSS/JS exato)
   Fidelidade absoluta ao HTML, CSS, proporções (140x360), cores, sombras,
   ângulo da tecla (rotateX ±16deg), áudio Web Audio API e evento interruptor-toggle.
   Montado via <foreignObject> dentro da bancada SVG; bornes ancorados via
   getBoundingClientRect() diretamente nos elementos [data-borne="fase"] e [data-borne="retorno"]. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var cssInjected = false;

  var CSS = [
    '/* Container do componente na bancada */',
    '.interruptor-component {',
    '  position: relative;',
    '  width: 140px;',
    '  height: 360px;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  cursor: pointer;',
    '  user-select: none;',
    '  outline: none;',
    '  transition: transform 0.15s ease;',
    '  box-sizing: border-box;',
    '}',
    '.interruptor-component * { box-sizing: border-box; margin: 0; padding: 0; }',
    '.interruptor-component:focus-visible {',
    '  outline: 3px solid #38bdf8;',
    '  outline-offset: 8px;',
    '  border-radius: 12px;',
    '}',
    '/* Parte traseira (corpo com aletas e bornes) */',
    '.interruptor-component .corpo-traseiro {',
    '  position: absolute;',
    '  left: 16px;',
    '  top: 128px;',
    '  width: 34px;',
    '  height: 104px;',
    '  background: linear-gradient(90deg, #b8bcc0 0%, #dcdedf 100%);',
    '  border-radius: 4px 0 0 4px;',
    '  box-shadow: -4px 4px 10px rgba(0, 0, 0, 0.35);',
    '  display: flex;',
    '  flex-direction: column;',
    '  justify-content: space-between;',
    '  padding: 6px 0;',
    '  z-index: 1;',
    '}',
    '/* Aletas horizontais traseiras */',
    '.interruptor-component .aleta {',
    '  width: 100%;',
    '  height: 7px;',
    '  background: linear-gradient(180deg, #f3f4f5 0%, #c6cacd 100%);',
    '  border-top: 1px solid #ffffff;',
    '  border-bottom: 1px solid #9da2a7;',
    '  border-radius: 2px 0 0 2px;',
    '}',
    '/* Parafusos/Bornes visíveis na lateral */',
    '.interruptor-component .borne {',
    '  position: absolute;',
    '  left: 10px;',
    '  width: 14px;',
    '  height: 14px;',
    '  border-radius: 50%;',
    '  background: radial-gradient(circle at 35% 35%, #555, #181818);',
    '  border: 1.5px solid #2b2b2b;',
    '  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.2);',
    '  z-index: 2;',
    '  transition: box-shadow 0.2s ease, border-color 0.2s ease;',
    '}',
    '.interruptor-component .borne::after {',
    '  content: "";',
    '  position: absolute;',
    '  top: 50%;',
    '  left: 2px;',
    '  right: 2px;',
    '  height: 2px;',
    '  background: #0a0a0a;',
    '  transform: translateY(-50%) rotate(25deg);',
    '}',
    '.interruptor-component .borne-superior { top: 16px; }',
    '.interruptor-component .borne-inferior { bottom: 18px; }',
    '.interruptor-component.paralelo .borne-superior { top: 10px; }',
    '.interruptor-component.paralelo .borne-meio { top: 45px; }',
    '.interruptor-component.paralelo .borne-inferior { bottom: 10px; }',
    '/* Indicador visual quando o circuito está energizado/ligado */',
    '.interruptor-component.ligado .borne {',
    '  border-color: #22c55e;',
    '  box-shadow: 0 0 8px rgba(34, 197, 94, 0.65);',
    '}',
    '.interruptor-component.paralelo .borne-meio,',
    '.interruptor-component.paralelo.pos-a .borne-superior,',
    '.interruptor-component.paralelo.pos-b .borne-inferior {',
    '  border-color: #22c55e;',
    '  box-shadow: 0 0 8px rgba(34, 197, 94, 0.65);',
    '}',
    '.interruptor-component.intermediario .corpo-traseiro-dir {',
    '  position: absolute;',
    '  left: 106px;',
    '  top: 128px;',
    '  width: 34px;',
    '  height: 104px;',
    '  background: linear-gradient(90deg, #dcdedf 0%, #b8bcc0 100%);',
    '  border-radius: 0 4px 4px 0;',
    '  box-shadow: 4px 4px 10px rgba(0, 0, 0, 0.35);',
    '  display: flex;',
    '  flex-direction: column;',
    '  justify-content: space-between;',
    '  padding: 6px 0;',
    '  z-index: 1;',
    '}',
    '.interruptor-component.intermediario .corpo-traseiro-dir .borne { left: 10px; }',
    '.interruptor-component.intermediario .borne {',
    '  border-color: #14b8a6;',
    '  box-shadow: 0 0 6px rgba(20, 184, 166, 0.55);',
    '}',
    '.interruptor-component.intermediario.ligado .borne {',
    '  border-color: #f59e0b;',
    '  box-shadow: 0 0 8px rgba(245, 158, 11, 0.7);',
    '}',
    '/* Bloco intermediário (chassi) */',
    '.interruptor-component .chassi-lateral {',
    '  position: absolute;',
    '  left: 42px;',
    '  top: 86px;',
    '  width: 18px;',
    '  height: 188px;',
    '  background: linear-gradient(90deg, #cfd2d5 0%, #e4e6e8 100%);',
    '  border-radius: 4px 0 0 4px;',
    '  box-shadow: -2px 3px 6px rgba(0, 0, 0, 0.25);',
    '  z-index: 2;',
    '}',
    '/* Haste / Aba vertical de fixação (suporte) */',
    '.interruptor-component .suporte {',
    '  position: relative;',
    '  width: 58px;',
    '  height: 330px;',
    '  margin-left: 16px;',
    '  background: linear-gradient(90deg, #d7d9dc 0%, #eceef0 55%, #dcdfe2 100%);',
    '  border-radius: 4px;',
    '  border: 1px solid #c5c9cd;',
    '  box-shadow: 4px 8px 18px rgba(0, 0, 0, 0.45), inset 1px 0 0 #ffffff;',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  padding: 28px 0;',
    '  z-index: 3;',
    '}',
    '/* Furos oblongos (rasgos de parafuso) */',
    '.interruptor-component .furo-oblongo {',
    '  width: 24px;',
    '  height: 10px;',
    '  background: #1e242b;',
    '  border-radius: 5px;',
    '  box-shadow: inset 2px 2px 4px rgba(0, 0, 0, 0.7), 0 1px 0 rgba(255, 255, 255, 0.6);',
    '}',
    '/* Furos redondos menores */',
    '.interruptor-component .furo-redondo {',
    '  width: 10px;',
    '  height: 10px;',
    '  background: #1e242b;',
    '  border-radius: 50%;',
    '  box-shadow: inset 2px 2px 3px rgba(0, 0, 0, 0.7), 0 1px 0 rgba(255, 255, 255, 0.6);',
    '}',
    '.interruptor-component .grupo-furos {',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  gap: 24px;',
    '}',
    '/* Moldura frontal do módulo */',
    '.interruptor-component .moldura {',
    '  position: absolute;',
    '  left: 50%;',
    '  top: 50%;',
    '  transform: translate(-42%, -50%);',
    '  width: 60px;',
    '  height: 120px;',
    '  background: linear-gradient(135deg, #f7f8f9 0%, #e1e3e6 100%);',
    '  border-radius: 6px;',
    '  border: 1px solid #c9cdd1;',
    '  box-shadow: 6px 6px 14px rgba(0, 0, 0, 0.35), inset 1px 1px 2px #ffffff, inset -2px -2px 4px rgba(0, 0, 0, 0.08);',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  z-index: 4;',
    '  perspective: 420px;',
    '}',
    '/* Recorte interno onde a tecla se encaixa */',
    '.interruptor-component .cavidade {',
    '  width: 42px;',
    '  height: 98px;',
    '  background: #cfd3d7;',
    '  border-radius: 4px;',
    '  padding: 2px;',
    '  box-shadow: inset 2px 2px 5px rgba(0, 0, 0, 0.25);',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '}',
    '/* Tecla basculante */',
    '.interruptor-component .tecla {',
    '  width: 100%;',
    '  height: 100%;',
    '  border-radius: 3px;',
    '  background: linear-gradient(180deg, #e7e9ec 0%, #f5f6f7 45%, #ffffff 100%);',
    '  border: 1px solid #d0d4d8;',
    '  box-shadow: 0 6px 8px rgba(0, 0, 0, 0.28), inset 0 2px 2px rgba(255, 255, 255, 0.9);',
    '  transform-origin: center center;',
    '  transform: rotateX(16deg) translateY(2px);',
    '  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.14s ease, background 0.14s ease;',
    '}',
    '/* Estado LIGADO (tecla inclinada para cima) */',
    '.interruptor-component.ligado .tecla {',
    '  transform: rotateX(-16deg) translateY(-2px);',
    '  background: linear-gradient(180deg, #ffffff 0%, #f4f5f6 55%, #dfe2e6 100%);',
    '  box-shadow: 0 -6px 8px rgba(0, 0, 0, 0.22), inset 0 -2px 2px rgba(255, 255, 255, 0.9);',
    '}'
  ].join('\n');

  var HTML_COMP = [
    '<div class="interruptor-component" id="interruptor" role="switch" aria-checked="false" aria-label="Interruptor simples" tabindex="0">',
    '  <div class="corpo-traseiro">',
    '    <div class="borne borne-superior" data-borne="fase" title="Borne 1 (Fase)"></div>',
    '    <div class="borne borne-inferior" data-borne="retorno" title="Borne 2 (Retorno)"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '  </div>',
    '  <div class="chassi-lateral"></div>',
    '  <div class="suporte">',
    '    <div class="grupo-furos">',
    '      <div class="furo-oblongo"></div>',
    '      <div class="furo-redondo"></div>',
    '    </div>',
    '    <div class="grupo-furos">',
    '      <div class="furo-redondo"></div>',
    '      <div class="furo-oblongo"></div>',
    '    </div>',
    '  </div>',
    '  <div class="moldura">',
    '    <div class="cavidade">',
    '      <div class="tecla"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function injectStyles() {
    if (cssInjected) return;
    var s = document.createElement('style');
    s.id = 'int-simples-modulo-style';
    s.textContent = CSS;
    document.head.appendChild(s);
    cssInjected = true;
  }

  function tocarClique(estado) {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      var ctx = new AudioCtx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(estado ? 950 : 620, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {}
  }

  function montar(opts) {
    opts = opts || {};
    injectStyles();

    var scale = typeof opts.scale === 'number' ? opts.scale : 0.44;
    var ox = typeof opts.offsetX === 'number' ? opts.offsetX : 14;
    var oy = typeof opts.offsetY === 'number' ? opts.offsetY : -34;

    var wrap = document.createElementNS(NS, 'g');
    wrap.setAttribute('class', 'int-simples-modulo');
    wrap.setAttribute('transform', 'translate(' + ox + ',' + oy + ') scale(' + scale + ')');

    var fo = document.createElementNS(NS, 'foreignObject');
    fo.setAttribute('x', '0');
    fo.setAttribute('y', '0');
    fo.setAttribute('width', '140');
    fo.setAttribute('height', '360');
    fo.setAttribute('style', 'overflow:visible;');

    var host = document.createElement('div');
    host.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    host.style.width = '140px';
    host.style.height = '360px';
    host.innerHTML = HTML_COMP;

    var interruptor = host.firstElementChild;
    var ligado = false;

    function syncEstado(st) {
      ligado = !!(st && st.ligado);
      interruptor.classList.toggle('ligado', ligado);
      interruptor.setAttribute('aria-checked', String(ligado));
    }

    function alternarInterruptor() {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      ligado = !ligado;
      interruptor.classList.toggle('ligado', ligado);
      interruptor.setAttribute('aria-checked', String(ligado));
      tocarClique(ligado);
      interruptor.dispatchEvent(new CustomEvent('interruptor-toggle', {
        detail: { ligado: ligado },
        bubbles: true
      }));
    }

    interruptor.addEventListener('click', function (e) {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      e.stopPropagation();
      alternarInterruptor();
    });

    interruptor.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        event.preventDefault();
        event.stopPropagation();
        alternarInterruptor();
      }
    });

    if (typeof opts.onToggle === 'function') {
      interruptor.addEventListener('interruptor-toggle', function (e) {
        opts.onToggle(e.detail.ligado, e);
      });
    }

    fo.appendChild(host);
    wrap.appendChild(fo);

    return {
      group: wrap,
      el: interruptor,
      borneFase: interruptor.querySelector('.borne.borne-superior[data-borne="fase"]'),
      borneRetorno: interruptor.querySelector('.borne.borne-inferior[data-borne="retorno"]'),
      syncEstado: syncEstado
    };
  }

  var HTML_PARALELO = [
    '<div class="interruptor-component paralelo pos-a" role="switch" aria-checked="false" aria-label="Interruptor paralelo (3 vias)" tabindex="0">',
    '  <div class="corpo-traseiro">',
    '    <div class="borne borne-superior" data-borne="a" title="Borne A (Retorno Paralelo 1)"></div>',
    '    <div class="borne borne-meio" data-borne="c" title="Borne C (Comum: Fase ou Retorno Lâmpada)"></div>',
    '    <div class="borne borne-inferior" data-borne="b" title="Borne B (Retorno Paralelo 2)"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '  </div>',
    '  <div class="chassi-lateral"></div>',
    '  <div class="suporte">',
    '    <div class="grupo-furos">',
    '      <div class="furo-oblongo"></div>',
    '      <div class="furo-redondo"></div>',
    '    </div>',
    '    <div class="grupo-furos">',
    '      <div class="furo-redondo"></div>',
    '      <div class="furo-oblongo"></div>',
    '    </div>',
    '  </div>',
    '  <div class="moldura">',
    '    <div class="cavidade">',
    '      <div class="tecla"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function montarParalelo(opts) {
    opts = opts || {};
    injectStyles();

    var scale = typeof opts.scale === 'number' ? opts.scale : 0.44;
    var ox = typeof opts.offsetX === 'number' ? opts.offsetX : 17;
    var oy = typeof opts.offsetY === 'number' ? opts.offsetY : -23;

    var wrap = document.createElementNS(NS, 'g');
    wrap.setAttribute('class', 'int-simples-modulo int-paralelo-modulo');
    wrap.setAttribute('transform', 'translate(' + ox + ',' + oy + ') scale(' + scale + ')');

    var fo = document.createElementNS(NS, 'foreignObject');
    fo.setAttribute('x', '0');
    fo.setAttribute('y', '0');
    fo.setAttribute('width', '140');
    fo.setAttribute('height', '360');
    fo.setAttribute('style', 'overflow:visible;');

    var host = document.createElement('div');
    host.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    host.style.width = '140px';
    host.style.height = '360px';
    host.innerHTML = HTML_PARALELO;

    var interruptor = host.firstElementChild;
    var pos = 0;

    function syncEstado(st) {
      pos = (st && st.pos === 1) ? 1 : 0;
      interruptor.classList.toggle('ligado', pos === 1);
      interruptor.classList.toggle('pos-a', pos === 0);
      interruptor.classList.toggle('pos-b', pos === 1);
      interruptor.setAttribute('aria-checked', String(pos === 1));
    }

    function alternar() {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      pos = pos === 0 ? 1 : 0;
      syncEstado({ pos: pos });
      tocarClique(pos === 1);
      if (typeof opts.onToggle === 'function') opts.onToggle(pos);
    }

    interruptor.addEventListener('click', function (e) {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      e.stopPropagation();
      alternar();
    });

    interruptor.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        event.preventDefault();
        event.stopPropagation();
        alternar();
      }
    });

    fo.appendChild(host);
    wrap.appendChild(fo);

    return {
      group: wrap,
      el: interruptor,
      borneA: interruptor.querySelector('.borne.borne-superior[data-borne="a"]'),
      borneC: interruptor.querySelector('.borne.borne-meio[data-borne="c"]'),
      borneB: interruptor.querySelector('.borne.borne-inferior[data-borne="b"]'),
      syncEstado: syncEstado
    };
  }

  var HTML_INTERMEDIARIO = [
    '<div class="interruptor-component intermediario" role="switch" aria-checked="false" aria-label="Interruptor intermediário (4 vias)" tabindex="0">',
    '  <div class="corpo-traseiro">',
    '    <div class="borne borne-superior" data-borne="a1" title="Borne 1 (Entrada A)"></div>',
    '    <div class="borne borne-inferior" data-borne="b1" title="Borne 2 (Entrada B)"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '  </div>',
    '  <div class="corpo-traseiro-dir">',
    '    <div class="borne borne-superior" data-borne="a2" title="Borne 3 (Saída A)"></div>',
    '    <div class="borne borne-inferior" data-borne="b2" title="Borne 4 (Saída B)"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '  </div>',
    '  <div class="chassi-lateral"></div>',
    '  <div class="suporte">',
    '    <div class="grupo-furos">',
    '      <div class="furo-oblongo"></div>',
    '      <div class="furo-redondo"></div>',
    '    </div>',
    '    <div class="grupo-furos">',
    '      <div class="furo-redondo"></div>',
    '      <div class="furo-oblongo"></div>',
    '    </div>',
    '  </div>',
    '  <div class="moldura">',
    '    <div class="cavidade">',
    '      <div class="tecla"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function montarIntermediario(opts) {
    opts = opts || {};
    injectStyles();

    var scale = typeof opts.scale === 'number' ? opts.scale : 0.44;
    var ox = typeof opts.offsetX === 'number' ? opts.offsetX : 21;
    var oy = typeof opts.offsetY === 'number' ? opts.offsetY : -23;

    var wrap = document.createElementNS(NS, 'g');
    wrap.setAttribute('class', 'int-simples-modulo int-intermediario-modulo');
    wrap.setAttribute('transform', 'translate(' + ox + ',' + oy + ') scale(' + scale + ')');

    var fo = document.createElementNS(NS, 'foreignObject');
    fo.setAttribute('x', '0');
    fo.setAttribute('y', '0');
    fo.setAttribute('width', '156');
    fo.setAttribute('height', '360');
    fo.setAttribute('style', 'overflow:visible;');

    var host = document.createElement('div');
    host.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    host.style.width = '156px';
    host.style.height = '360px';
    host.innerHTML = HTML_INTERMEDIARIO;

    var interruptor = host.firstElementChild;
    var pos = 0;

    function syncEstado(st) {
      pos = (st && st.pos === 1) ? 1 : 0;
      interruptor.classList.toggle('ligado', pos === 1);
      interruptor.setAttribute('aria-checked', String(pos === 1));
    }

    function alternar() {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      pos = pos === 0 ? 1 : 0;
      syncEstado({ pos: pos });
      tocarClique(pos === 1);
      if (typeof opts.onToggle === 'function') opts.onToggle(pos);
    }

    interruptor.addEventListener('click', function (e) {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      e.stopPropagation();
      alternar();
    });

    interruptor.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        event.preventDefault();
        event.stopPropagation();
        alternar();
      }
    });

    fo.appendChild(host);
    wrap.appendChild(fo);

    return {
      group: wrap,
      el: interruptor,
      borneA1: interruptor.querySelector('.borne[data-borne="a1"]'),
      borneB1: interruptor.querySelector('.borne[data-borne="b1"]'),
      borneA2: interruptor.querySelector('.borne[data-borne="a2"]'),
      borneB2: interruptor.querySelector('.borne[data-borne="b2"]'),
      syncEstado: syncEstado
    };
  }

  root.InterruptorSimplesModulo = {
    montarInterruptorSVG: montar,
    montarParaleloSVG: montarParalelo,
    montarIntermediarioSVG: montarIntermediario
  };
})(typeof window !== 'undefined' ? window : globalThis);
