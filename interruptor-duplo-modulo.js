/* interruptor-duplo-modulo.js — Interruptor Duplo Horizontal (HTML/CSS/JS exato)
   Fidelidade absoluta ao HTML, CSS, proporções (140x360), furos oblongos e
   triangulares, teclas horizontais com rotateY(±16deg), foco D-Pad #ffd700,
   áudio Web Audio API e evento customizado interruptor-duplo-toggle.
   Montado via <foreignObject> dentro da bancada SVG; bornes ancorados via
   getBoundingClientRect() em [data-borne="retorno1"], [data-borne="fase"]
   e [data-borne="retorno2"]. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var cssInjected = false;

  var CSS = [
    '.interruptor-duplo-h-component {',
    '  position: relative;',
    '  width: 140px;',
    '  height: 360px;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  user-select: none;',
    '  box-sizing: border-box;',
    '}',
    '.interruptor-duplo-h-component * { box-sizing: border-box; margin: 0; padding: 0; }',
    '.interruptor-duplo-h-component .corpo-traseiro {',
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
    '.interruptor-duplo-h-component .aleta {',
    '  width: 100%;',
    '  height: 7px;',
    '  background: linear-gradient(180deg, #f3f4f5 0%, #c6cacd 100%);',
    '  border-top: 1px solid #ffffff;',
    '  border-bottom: 1px solid #9da2a7;',
    '  border-radius: 2px 0 0 2px;',
    '}',
    '.interruptor-duplo-h-component .borne {',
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
    '.interruptor-duplo-h-component .borne::after {',
    '  content: "";',
    '  position: absolute;',
    '  top: 50%;',
    '  left: 2px;',
    '  right: 2px;',
    '  height: 2px;',
    '  background: #0a0a0a;',
    '  transform: translateY(-50%) rotate(25deg);',
    '}',
    '.interruptor-duplo-h-component .borne-retorno1 { top: 10px; }',
    '.interruptor-duplo-h-component .borne-fase { top: 45px; }',
    '.interruptor-duplo-h-component .borne-retorno2 { bottom: 10px; }',
    '.interruptor-duplo-h-component.ligado-1 .borne-retorno1,',
    '.interruptor-duplo-h-component.ligado-2 .borne-retorno2,',
    '.interruptor-duplo-h-component.ligado-1 .borne-fase,',
    '.interruptor-duplo-h-component.ligado-2 .borne-fase {',
    '  border-color: #22c55e;',
    '  box-shadow: 0 0 8px rgba(34, 197, 94, 0.65);',
    '}',
    '.interruptor-duplo-h-component .suporte {',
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
    '.interruptor-duplo-h-component .grupo-furos {',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  gap: 22px;',
    '}',
    '.interruptor-duplo-h-component .furo-oblongo {',
    '  width: 24px;',
    '  height: 10px;',
    '  background: #1e242b;',
    '  border-radius: 5px;',
    '  box-shadow: inset 2px 2px 4px rgba(0, 0, 0, 0.7), 0 1px 0 rgba(255, 255, 255, 0.6);',
    '}',
    '.interruptor-duplo-h-component .furo-triangulo {',
    '  width: 14px;',
    '  height: 12px;',
    '  background: #1e242b;',
    '  clip-path: polygon(50% 0%, 100% 100%, 0% 100%);',
    '}',
    '.interruptor-duplo-h-component .furo-triangulo.baixo {',
    '  clip-path: polygon(0% 0%, 100% 0%, 50% 100%);',
    '}',
    '.interruptor-duplo-h-component .moldura {',
    '  position: absolute;',
    '  left: 50%;',
    '  top: 50%;',
    '  transform: translate(-42%, -50%);',
    '  width: 66px;',
    '  height: 120px;',
    '  background: linear-gradient(135deg, #f7f8f9 0%, #e1e3e6 100%);',
    '  border-radius: 6px;',
    '  border: 1px solid #c9cdd1;',
    '  box-shadow: 6px 6px 14px rgba(0, 0, 0, 0.35), inset 1px 1px 2px #ffffff, inset -2px -2px 4px rgba(0, 0, 0, 0.08);',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  padding: 8px 6px;',
    '  gap: 6px;',
    '  z-index: 4;',
    '}',
    '.interruptor-duplo-h-component .cavidade {',
    '  width: 52px;',
    '  height: 48px;',
    '  background: #cfd3d7;',
    '  border-radius: 4px;',
    '  padding: 2px;',
    '  box-shadow: inset 2px 2px 5px rgba(0, 0, 0, 0.25);',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  perspective: 360px;',
    '}',
    '.interruptor-duplo-h-component .tecla {',
    '  width: 100%;',
    '  height: 100%;',
    '  border-radius: 3px;',
    '  cursor: pointer;',
    '  outline: none;',
    '  background: linear-gradient(90deg, #e7e9ec 0%, #f5f6f7 45%, #ffffff 100%);',
    '  border: 1px solid #d0d4d8;',
    '  box-shadow: 4px 2px 6px rgba(0, 0, 0, 0.26), inset 2px 0 2px rgba(255, 255, 255, 0.9);',
    '  transform-origin: center center;',
    '  transform: rotateY(16deg);',
    '  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.14s ease, background 0.14s ease;',
    '}',
    '.interruptor-duplo-h-component .tecla:focus-visible {',
    '  outline: 3px solid #ffd700;',
    '  outline-offset: 2px;',
    '}',
    '.interruptor-duplo-h-component .tecla.ligada {',
    '  transform: rotateY(-16deg);',
    '  background: linear-gradient(90deg, #ffffff 0%, #f4f5f6 55%, #dfe2e6 100%);',
    '  box-shadow: -4px 2px 6px rgba(0, 0, 0, 0.22), inset -2px 0 2px rgba(255, 255, 255, 0.9);',
    '}'
  ].join('\n');

  var HTML_COMP = [
    '<div class="interruptor-duplo-h-component" id="interruptorDuploH">',
    '  <div class="corpo-traseiro">',
    '    <div class="borne borne-retorno1" data-borne="retorno1" title="Borne Retorno 1"></div>',
    '    <div class="borne borne-fase" data-borne="fase" title="Borne Fase (Comum)"></div>',
    '    <div class="borne borne-retorno2" data-borne="retorno2" title="Borne Retorno 2"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '    <div class="aleta"></div>',
    '  </div>',
    '  <div class="suporte">',
    '    <div class="grupo-furos">',
    '      <div class="furo-oblongo"></div>',
    '      <div class="furo-triangulo"></div>',
    '    </div>',
    '    <div class="grupo-furos">',
    '      <div class="furo-triangulo baixo"></div>',
    '      <div class="furo-oblongo"></div>',
    '    </div>',
    '  </div>',
    '  <div class="moldura">',
    '    <div class="cavidade">',
    '      <div class="tecla" id="tecla1" role="switch" aria-checked="false" aria-label="Tecla Superior (Retorno 1)" tabindex="0"></div>',
    '    </div>',
    '    <div class="cavidade">',
    '      <div class="tecla" id="tecla2" role="switch" aria-checked="false" aria-label="Tecla Inferior (Retorno 2)" tabindex="0"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function injectStyles() {
    if (cssInjected) return;
    var s = document.createElement('style');
    s.id = 'int-duplo-h-modulo-style';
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
      osc.frequency.setValueAtTime(estado ? 980 : 640, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(145, ctx.currentTime + 0.03);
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
    var ox = typeof opts.offsetX === 'number' ? opts.offsetX : 19;
    var oy = typeof opts.offsetY === 'number' ? opts.offsetY : -20;

    var wrap = document.createElementNS(NS, 'g');
    wrap.setAttribute('class', 'int-duplo-h-modulo');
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

    var comp = host.firstElementChild;
    var tecla1 = comp.querySelector('#tecla1');
    var tecla2 = comp.querySelector('#tecla2');
    var estado = { tecla1: false, tecla2: false };

    function aplicarVisual() {
      tecla1.classList.toggle('ligada', estado.tecla1);
      tecla1.setAttribute('aria-checked', String(estado.tecla1));
      tecla2.classList.toggle('ligada', estado.tecla2);
      tecla2.setAttribute('aria-checked', String(estado.tecla2));
      comp.classList.toggle('ligado-1', estado.tecla1);
      comp.classList.toggle('ligado-2', estado.tecla2);
    }

    function syncEstado(st) {
      st = st || {};
      estado.tecla1 = !!st.t1;
      estado.tecla2 = !!st.t2;
      aplicarVisual();
    }

    function alternar(num) {
      if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
      var chave = num === 1 ? 'tecla1' : 'tecla2';
      estado[chave] = !estado[chave];
      aplicarVisual();
      tocarClique(estado[chave]);
      comp.dispatchEvent(new CustomEvent('interruptor-duplo-toggle', {
        detail: { tecla: num, ligado: estado[chave], estado: { tecla1: estado.tecla1, tecla2: estado.tecla2 } },
        bubbles: true
      }));
    }

    [{ el: tecla1, num: 1 }, { el: tecla2, num: 2 }].forEach(function (item) {
      item.el.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        e.stopPropagation();
        alternar(item.num);
      });
      item.el.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
          event.preventDefault();
          event.stopPropagation();
          alternar(item.num);
        }
      });
    });

    if (typeof opts.onToggle === 'function') {
      comp.addEventListener('interruptor-duplo-toggle', function (e) {
        opts.onToggle(e.detail, e);
      });
    }

    fo.appendChild(host);
    wrap.appendChild(fo);

    return {
      group: wrap,
      el: comp,
      borneRetorno1: comp.querySelector('.borne.borne-retorno1[data-borne="retorno1"]'),
      borneFase: comp.querySelector('.borne.borne-fase[data-borne="fase"]'),
      borneRetorno2: comp.querySelector('.borne.borne-retorno2[data-borne="retorno2"]'),
      syncEstado: syncEstado
    };
  }

  root.InterruptorDuploModulo = { montarInterruptorDuploSVG: montar };
})(typeof window !== 'undefined' ? window : globalThis);
