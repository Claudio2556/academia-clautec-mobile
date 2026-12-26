/* interruptor-simples-modulo.js — Interruptor Simples Modular (Bancada Virtual)
   Visual fiel ao modelo modular: corpo traseiro com 6 aletas e 2 bornes com
   parafusos fenda (brilho verde quando ligado), chassi lateral, suporte vertical
   com furos oblongos e redondos, moldura frontal, cavidade e tecla basculante 3D.
   Uso: InterruptorSimplesModulo.montarInterruptorSVG({width,height,onToggle,onHotspotClick,canInteract})
   Retorna {group, svg, syncEstado({ligado})} */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var cssInjected = false;

  var CSS = [
    '.int-simples-modulo .int-svg{width:100%;height:100%;display:block;overflow:visible}',
    '.int-simples-modulo .hotspot{cursor:pointer;transition:filter .14s ease}',
    '.int-simples-modulo .hotspot:hover{filter:drop-shadow(0 0 6px rgba(56,189,248,.9))}',
    '.int-simples-modulo .int-borne-ring{transition:stroke .2s ease,filter .2s ease}',
    '.int-simples-modulo.ligado .int-borne-ring{stroke:#22c55e;filter:drop-shadow(0 0 5px rgba(34,197,94,.85))}',
    '.int-simples-modulo #intTecla{transition:transform .14s cubic-bezier(0.22,1,0.36,1);transform-origin:75px 180px}',
    '.int-simples-modulo #intTeclaSombraBot,.int-simples-modulo #intTeclaSombraTop{transition:opacity .14s ease}'
  ].join('\n');

  var INNER = [
    '<defs>',
    '<linearGradient id="imCorpo" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b8bcc0"/><stop offset="100%" stop-color="#dcdedf"/></linearGradient>',
    '<linearGradient id="imAleta" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3f4f5"/><stop offset="100%" stop-color="#c6cacd"/></linearGradient>',
    '<linearGradient id="imChassi" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#cfd2d5"/><stop offset="100%" stop-color="#e4e6e8"/></linearGradient>',
    '<linearGradient id="imSuporte" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d7d9dc"/><stop offset="55%" stop-color="#eceef0"/><stop offset="100%" stop-color="#dcdfe2"/></linearGradient>',
    '<linearGradient id="imMoldura" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7f8f9"/><stop offset="100%" stop-color="#e1e3e6"/></linearGradient>',
    '<linearGradient id="imTeclaOff" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e7e9ec"/><stop offset="45%" stop-color="#f5f6f7"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>',
    '<linearGradient id="imTeclaOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#f4f5f6"/><stop offset="100%" stop-color="#dfe2e6"/></linearGradient>',
    '<radialGradient id="imBorne" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#555555"/><stop offset="100%" stop-color="#181818"/></radialGradient>',
    '<filter id="imShadow" x="-25%" y="-10%" width="150%" height="125%"><feDropShadow dx="3" dy="6" stdDeviation="5" flood-color="#000000" flood-opacity=".48"/></filter>',
    '<filter id="imMoldShadow" x="-20%" y="-15%" width="145%" height="135%"><feDropShadow dx="4" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity=".35"/></filter>',
    '</defs>',
    '<g filter="url(#imShadow)">',
    /* Corpo traseiro com 6 aletas e 2 bornes (fase / retorno) */
    '<g class="hotspot" data-pin="TERMINAIS" data-info="Terminais do interruptor simples: fase entra em um borne e o retorno da lâmpada sai no outro. Nunca ligar neutro no interruptor.">',
    '<rect x="16" y="128" width="34" height="104" rx="4" fill="url(#imCorpo)" stroke="#9da2a7" stroke-width="1"/>',
    '<rect x="16" y="134" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    '<rect x="16" y="150" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    '<rect x="16" y="166" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    '<rect x="16" y="182" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    '<rect x="16" y="198" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    '<rect x="16" y="214" width="34" height="7" rx="2" fill="url(#imAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
    /* Borne superior (Fase) */
    '<g transform="translate(33,151)">',
    '<circle class="int-borne-ring" cx="0" cy="0" r="7" fill="url(#imBorne)" stroke="#2b2b2b" stroke-width="1.6"/>',
    '<line x1="-4.5" y1="-2" x2="4.5" y2="2" stroke="#0a0a0a" stroke-width="2" stroke-linecap="round"/>',
    '</g>',
    /* Borne inferior (Retorno) */
    '<g transform="translate(33,207)">',
    '<circle class="int-borne-ring" cx="0" cy="0" r="7" fill="url(#imBorne)" stroke="#2b2b2b" stroke-width="1.6"/>',
    '<line x1="-4.5" y1="-2" x2="4.5" y2="2" stroke="#0a0a0a" stroke-width="2" stroke-linecap="round"/>',
    '</g>',
    '</g>',
    /* Chassi lateral intermediário */
    '<rect x="42" y="86" width="18" height="188" rx="4" fill="url(#imChassi)" stroke="#b8bcc0" stroke-width="1"/>',
    /* Suporte vertical com furos oblongos e redondos */
    '<rect x="49" y="15" width="58" height="330" rx="4" fill="url(#imSuporte)" stroke="#c5c9cd" stroke-width="1.2"/>',
    '<line x1="50.5" y1="17" x2="50.5" y2="343" stroke="#ffffff" stroke-width="1.2" opacity="0.85"/>',
    /* Furos superiores */
    '<rect x="66" y="43" width="24" height="10" rx="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
    '<circle cx="78" cy="82" r="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
    /* Furos inferiores */
    '<circle cx="78" cy="278" r="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
    '<rect x="66" y="307" width="24" height="10" rx="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
    /* Moldura frontal do módulo + cavidade + tecla basculante */
    '<g filter="url(#imMoldShadow)">',
    '<rect x="45" y="120" width="60" height="120" rx="6" fill="url(#imMoldura)" stroke="#c9cdd1" stroke-width="1.2"/>',
    '<rect x="54" y="131" width="42" height="98" rx="4" fill="#cfd3d7" stroke="#aeb3b8" stroke-width="1"/>',
    '<g class="hotspot" data-pin="TECLA" data-info="Tecla basculante do interruptor simples: para cima liga, para baixo desliga. Clique para alternar.">',
    '<g id="intTecla">',
    '<rect id="intTeclaBody" x="56" y="133" width="38" height="94" rx="3" fill="url(#imTeclaOff)" stroke="#d0d4d8" stroke-width="1"/>',
    '<rect id="intTeclaSombraBot" x="57" y="218" width="36" height="8" rx="2" fill="#0f172a" opacity="0.22"/>',
    '<rect id="intTeclaSombraTop" x="57" y="134" width="36" height="8" rx="2" fill="#0f172a" opacity="0"/>',
    '<line id="intTeclaBrilho" x1="59" y1="136" x2="91" y2="136" stroke="#ffffff" stroke-width="2" opacity="0.9"/>',
    '</g>',
    '</g>',
    '</g>',
    '</g>'
  ].join('\n');

  function injectStyles() {
    if (cssInjected) return;
    var s = document.createElement('style');
    s.id = 'int-simples-modulo-style';
    s.textContent = CSS;
    document.head.appendChild(s);
    cssInjected = true;
  }

  function el(t, a) {
    var e = document.createElementNS(NS, t);
    for (var k in a) e.setAttribute(k, a[k]);
    return e;
  }

  function montar(opts) {
    opts = opts || {};
    injectStyles();
    var wrap = el('g', { 'class': 'int-simples-modulo' });
    var svg = el('svg', {
      'class': 'int-svg',
      x: 0,
      y: 0,
      width: opts.width || 90,
      height: opts.height || 108,
      viewBox: '0 0 140 360',
      preserveAspectRatio: 'xMidYMid meet'
    });
    svg.innerHTML = INNER;

    svg.querySelectorAll('.hotspot').forEach(function (h) {
      h.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        var pin = h.getAttribute('data-pin');
        var info = h.getAttribute('data-info');
        if (pin === 'TECLA' && typeof opts.onToggle === 'function') {
          e.stopPropagation();
          opts.onToggle();
        } else if (typeof opts.onHotspotClick === 'function') {
          e.stopPropagation();
          opts.onHotspotClick(pin, info, e);
        }
      });
    });

    var tecla = svg.querySelector('#intTecla');
    var body = svg.querySelector('#intTeclaBody');
    var sBot = svg.querySelector('#intTeclaSombraBot');
    var sTop = svg.querySelector('#intTeclaSombraTop');
    var brilho = svg.querySelector('#intTeclaBrilho');

    function syncEstado(st) {
      var ligado = !!(st && st.ligado);
      wrap.classList.toggle('ligado', ligado);
      if (tecla) {
        tecla.style.transform = ligado
          ? 'perspective(420px) rotateX(-16deg) translateY(-2px)'
          : 'perspective(420px) rotateX(16deg) translateY(2px)';
      }
      if (body) body.setAttribute('fill', ligado ? 'url(#imTeclaOn)' : 'url(#imTeclaOff)');
      if (sBot) sBot.setAttribute('opacity', ligado ? '0' : '0.22');
      if (sTop) sTop.setAttribute('opacity', ligado ? '0.18' : '0');
      if (brilho) {
        brilho.setAttribute('y1', ligado ? '224' : '136');
        brilho.setAttribute('y2', ligado ? '224' : '136');
      }
    }

    syncEstado({ ligado: false });
    wrap.appendChild(svg);
    return { group: wrap, svg: svg, syncEstado: syncEstado };
  }

  root.InterruptorSimplesModulo = { montarInterruptorSVG: montar };
})(typeof window !== 'undefined' ? window : globalThis);
