/* tomada-modular-modulo.js — Tomada Modular 2P+T NBR 14136 (HTML/CSS/JS exato)
   Fidelidade absoluta ao HTML, CSS, proporções (140x360), cores, sombras, poço
   hexagonal, contorno de foco D-Pad #ffd700 e evento customizado tomada-estado.
   Montada via <foreignObject> dentro da bancada SVG; bornes ancorados via
   getBoundingClientRect() diretamente nos elementos [data-borne="fase"],
   [data-borne="terra"] e [data-borne="neutro"]. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var cssInjected = false;

  var CSS = [
    '.tomada-component {',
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
    '.tomada-component * { box-sizing: border-box; margin: 0; padding: 0; }',
    '.tomada-component:focus-visible {',
    '  outline: 3px solid #ffd700;',
    '  outline-offset: 8px;',
    '  border-radius: 12px;',
    '}',
    '.tomada-component .corpo-traseiro {',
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
    '.tomada-component .aleta {',
    '  width: 100%;',
    '  height: 7px;',
    '  background: linear-gradient(180deg, #f3f4f5 0%, #c6cacd 100%);',
    '  border-top: 1px solid #ffffff;',
    '  border-bottom: 1px solid #9da2a7;',
    '  border-radius: 2px 0 0 2px;',
    '}',
    '.tomada-component .borne {',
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
    '.tomada-component .borne::after {',
    '  content: "";',
    '  position: absolute;',
    '  top: 50%;',
    '  left: 2px;',
    '  right: 2px;',
    '  height: 2px;',
    '  background: #0a0a0a;',
    '  transform: translateY(-50%) rotate(25deg);',
    '}',
    '.tomada-component .borne-fase { top: 10px; }',
    '.tomada-component .borne-terra { top: 45px; }',
    '.tomada-component .borne-neutro { bottom: 10px; }',
    '.tomada-component.energizada .borne {',
    '  border-color: #22c55e;',
    '  box-shadow: 0 0 8px rgba(34, 197, 94, 0.65);',
    '}',
    '.tomada-component .chassi-lateral {',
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
    '.tomada-component .suporte {',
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
    '.tomada-component .furo-oblongo {',
    '  width: 24px;',
    '  height: 10px;',
    '  background: #1e242b;',
    '  border-radius: 5px;',
    '  box-shadow: inset 2px 2px 4px rgba(0, 0, 0, 0.7), 0 1px 0 rgba(255, 255, 255, 0.6);',
    '}',
    '.tomada-component .furo-redondo {',
    '  width: 10px;',
    '  height: 10px;',
    '  background: #1e242b;',
    '  border-radius: 50%;',
    '  box-shadow: inset 2px 2px 3px rgba(0, 0, 0, 0.7), 0 1px 0 rgba(255, 255, 255, 0.6);',
    '}',
    '.tomada-component .grupo-furos {',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  gap: 24px;',
    '}',
    '.tomada-component .moldura {',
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
    '}',
    '.tomada-component .cavidade-hex {',
    '  width: 46px;',
    '  height: 98px;',
    '  background: linear-gradient(180deg, #b8bec4 0%, #d4d8dc 100%);',
    '  clip-path: polygon(50% 0%, 100% 18%, 100% 82%, 50% 100%, 0% 82%, 0% 18%);',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  padding: 3px;',
    '}',
    '.tomada-component .face-tomada {',
    '  position: relative;',
    '  width: 40px;',
    '  height: 90px;',
    '  background: linear-gradient(180deg, #e5e8eb 0%, #f5f6f8 50%, #dcdfe3 100%);',
    '  clip-path: polygon(50% 0%, 100% 18%, 100% 82%, 50% 100%, 0% 82%, 0% 18%);',
    '}',
    '.tomada-component .pino-furo {',
    '  position: absolute;',
    '  width: 11px;',
    '  height: 11px;',
    '  border-radius: 50%;',
    '  background: radial-gradient(circle at 40% 40%, #2a2f36, #090b0e);',
    '  box-shadow: inset 1px 1px 3px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.7);',
    '}',
    '.tomada-component .pino-fase { left: 11px; top: 18px; }',
    '.tomada-component .pino-terra { left: 21px; top: 39.5px; }',
    '.tomada-component .pino-neutro { left: 11px; bottom: 18px; }'
  ].join('\n');

  var HTML_COMP = [
    '<div class="tomada-component" id="tomada" role="button" aria-pressed="false" aria-label="Tomada 2P+T" tabindex="0">',
    '  <div class="corpo-traseiro">',
    '    <div class="borne borne-fase" data-borne="fase" title="Borne Fase (F)"></div>',
    '    <div class="borne borne-terra" data-borne="terra" title="Borne Terra (PE)"></div>',
    '    <div class="borne borne-neutro" data-borne="neutro" title="Borne Neutro (N)"></div>',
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
    '    <div class="cavidade-hex">',
    '      <div class="face-tomada">',
    '        <div class="pino-furo pino-fase" title="Fase"></div>',
    '        <div class="pino-furo pino-terra" title="Terra"></div>',
    '        <div class="pino-furo pino-neutro" title="Neutro"></div>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function injectStyles() {
    if (cssInjected) return;
    var s = document.createElement('style');
    s.id = 'tom-modular-modulo-style';
    s.textContent = CSS;
    document.head.appendChild(s);
    cssInjected = true;
  }

  function montar(opts) {
    opts = opts || {};
    injectStyles();

    var scale = typeof opts.scale === 'number' ? opts.scale : 0.44;
    var ox = typeof opts.offsetX === 'number' ? opts.offsetX : 22;
    var oy = typeof opts.offsetY === 'number' ? opts.offsetY : -21;

    var wrap = document.createElementNS(NS, 'g');
    wrap.setAttribute('class', 'tom-modular-modulo');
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

    var tomada = host.firstElementChild;
    var energizada = false;

    function dispararEstado() {
      tomada.dispatchEvent(new CustomEvent('tomada-estado', {
        detail: { energizada: energizada },
        bubbles: true
      }));
    }

    function syncEstado(st) {
      var nova = !!(st && (st.ativa || st.energizada));
      var mudou = (nova !== energizada);
      energizada = nova;
      tomada.classList.toggle('energizada', energizada);
      tomada.setAttribute('aria-pressed', String(energizada));
      if (mudou) dispararEstado();
    }

    function acionarTomada() {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      if (typeof opts.onToggle === 'function') opts.onToggle();
      dispararEstado();
    }

    tomada.addEventListener('click', function (e) {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      e.stopPropagation();
      acionarTomada();
    });

    tomada.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        event.preventDefault();
        event.stopPropagation();
        acionarTomada();
      }
    });

    fo.appendChild(host);
    wrap.appendChild(fo);

    return {
      group: wrap,
      el: tomada,
      borneFase: tomada.querySelector('.borne.borne-fase[data-borne="fase"]'),
      borneTerra: tomada.querySelector('.borne.borne-terra[data-borne="terra"]'),
      borneNeutro: tomada.querySelector('.borne.borne-neutro[data-borne="neutro"]'),
      syncEstado: syncEstado
    };
  }

  root.TomadaModularModulo = { montarTomadaSVG: montar };
})(typeof window !== 'undefined' ? window : globalThis);
