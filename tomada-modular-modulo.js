/* tomada-modular-modulo.js — Tomada Modular 2P+T NBR 14136 (Bancada Virtual)
   Mesmo estilo do interruptor-simples-modulo.js: corpo traseiro com 6 aletas e
   3 bornes com parafusos fenda (brilho verde quando energizada), chassi lateral,
   suporte vertical com furos oblongos/redondos, moldura frontal modular e poço
   hexagonal NBR 14136 (10 A / 20 A) com plugue dinâmico de carga.
   Uso: TomadaModularModulo.montarTomadaSVG({width,height,corrente,onToggle,onHotspotClick,canInteract})
   Retorna {group, svg, syncEstado({ativa, carga, corrente})} */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var cssInjected = false;

  var CSS = [
    '.tom-modular-modulo .tom-svg{width:100%;height:100%;display:block;overflow:visible}',
    '.tom-modular-modulo .hotspot{cursor:pointer;transition:filter .14s ease}',
    '.tom-modular-modulo .hotspot:hover{filter:drop-shadow(0 0 6px rgba(56,189,248,.9))}',
    '.tom-modular-modulo .tom-borne-ring{transition:stroke .2s ease,filter .2s ease}',
    '.tom-modular-modulo.ativa .tom-borne-ring{stroke:#22c55e;filter:drop-shadow(0 0 5px rgba(34,197,94,.85))}'
  ].join('\n');

  function buildInner(corrente) {
    var eh20 = corrente === 20;
    var rFuro = eh20 ? 5.2 : 4.2;
    return [
      '<defs>',
      '<linearGradient id="tmCorpo" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b8bcc0"/><stop offset="100%" stop-color="#dcdedf"/></linearGradient>',
      '<linearGradient id="tmAleta" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3f4f5"/><stop offset="100%" stop-color="#c6cacd"/></linearGradient>',
      '<linearGradient id="tmChassi" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#cfd2d5"/><stop offset="100%" stop-color="#e4e6e8"/></linearGradient>',
      '<linearGradient id="tmSuporte" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d7d9dc"/><stop offset="55%" stop-color="#eceef0"/><stop offset="100%" stop-color="#dcdfe2"/></linearGradient>',
      '<linearGradient id="tmMoldura" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7f8f9"/><stop offset="100%" stop-color="#e1e3e6"/></linearGradient>',
      '<linearGradient id="tmPoco" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bfc4c9"/><stop offset="100%" stop-color="#dfe2e6"/></linearGradient>',
      '<radialGradient id="tmBorne" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#555555"/><stop offset="100%" stop-color="#181818"/></radialGradient>',
      '<filter id="tmShadow" x="-25%" y="-10%" width="150%" height="125%"><feDropShadow dx="3" dy="6" stdDeviation="5" flood-color="#000000" flood-opacity=".48"/></filter>',
      '<filter id="tmMoldShadow" x="-20%" y="-15%" width="145%" height="135%"><feDropShadow dx="4" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity=".35"/></filter>',
      '</defs>',
      '<g filter="url(#tmShadow)">',
      /* Corpo traseiro com 6 aletas e 3 bornes (N / T / F) */
      '<g class="hotspot" data-pin="TERMINAIS" data-info="Terminais da tomada NBR 14136 (2P+T): Neutro (azul) à esquerda, Terra/PE (verde) no centro e Fase (vermelho/preto) à direita.">',
      '<rect x="14" y="120" width="36" height="120" rx="4" fill="url(#tmCorpo)" stroke="#9da2a7" stroke-width="1"/>',
      '<rect x="14" y="126" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      '<rect x="14" y="146" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      '<rect x="14" y="166" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      '<rect x="14" y="186" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      '<rect x="14" y="206" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      '<rect x="14" y="226" width="36" height="7" rx="2" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.7"/>',
      /* Borne N (superior) */
      '<g transform="translate(31,140)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6.5" fill="url(#tmBorne)" stroke="#38bdf8" stroke-width="1.5"/>',
      '<line x1="-4" y1="-1.8" x2="4" y2="1.8" stroke="#0a0a0a" stroke-width="1.8" stroke-linecap="round"/>',
      '</g>',
      /* Borne T / PE (meio) */
      '<g transform="translate(31,180)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6.5" fill="url(#tmBorne)" stroke="#22c55e" stroke-width="1.5"/>',
      '<line x1="-4" y1="-1.8" x2="4" y2="1.8" stroke="#0a0a0a" stroke-width="1.8" stroke-linecap="round"/>',
      '</g>',
      /* Borne F (inferior) */
      '<g transform="translate(31,220)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6.5" fill="url(#tmBorne)" stroke="#ef4444" stroke-width="1.5"/>',
      '<line x1="-4" y1="-1.8" x2="4" y2="1.8" stroke="#0a0a0a" stroke-width="1.8" stroke-linecap="round"/>',
      '</g>',
      '</g>',
      /* Chassi lateral intermediário */
      '<rect x="42" y="84" width="18" height="192" rx="4" fill="url(#tmChassi)" stroke="#b8bcc0" stroke-width="1"/>',
      /* Suporte vertical com furos oblongos e redondos */
      '<rect x="49" y="15" width="66" height="330" rx="4" fill="url(#tmSuporte)" stroke="#c5c9cd" stroke-width="1.2"/>',
      '<line x1="50.5" y1="17" x2="50.5" y2="343" stroke="#ffffff" stroke-width="1.2" opacity="0.85"/>',
      /* Furos superiores */
      '<rect x="70" y="42" width="24" height="10" rx="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
      '<circle cx="82" cy="80" r="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
      /* Furos inferiores */
      '<circle cx="82" cy="280" r="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
      '<rect x="70" y="308" width="24" height="10" rx="5" fill="#1e242b" stroke="#9ea3a6" stroke-width="1"/>',
      /* Moldura frontal do módulo + poço hexagonal NBR 14136 */
      '<g filter="url(#tmMoldShadow)" class="hotspot" data-pin="TOMADA" data-info="Tomada 2P+T NBR 14136: clique para plugar ou desplugar aparelho de teste (600 W / 1800 W).">',
      '<rect x="45" y="114" width="76" height="132" rx="7" fill="url(#tmMoldura)" stroke="#c9cdd1" stroke-width="1.3"/>',
      '<text id="tmAmpLbl" x="83" y="131" text-anchor="middle" fill="#475569" font-size="11" font-weight="900" font-family="Segoe UI, sans-serif">' + (eh20 ? '20 A' : '10 A') + '</text>',
      /* Poço hexagonal rebaixado */
      '<polygon points="64,142 102,142 114,180 102,218 64,218 52,180" fill="url(#tmPoco)" stroke="#94a3b8" stroke-width="2"/>',
      '<polygon points="67,147 99,147 109,180 99,213 67,213 57,180" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.65"/>',
      /* 3 furos NBR 14136 (N esq, T centro deslocado, F dir) */
      '<circle id="tmFuroN" cx="67" cy="176" r="' + rFuro + '" fill="#0f172a" stroke="#475569" stroke-width="1.4"/>',
      '<circle id="tmFuroT" cx="83" cy="192" r="' + rFuro + '" fill="#14532d" stroke="#22c55e" stroke-width="1.4"/>',
      '<circle id="tmFuroF" cx="99" cy="176" r="' + rFuro + '" fill="#450a0a" stroke="#ef4444" stroke-width="1.4"/>',
      '<text x="83" y="236" text-anchor="middle" fill="#64748b" font-size="9.5" font-weight="800" font-family="Segoe UI, sans-serif">NBR 14136</text>',
      /* Plugue de carga conectado (oculto quando vazia) */
      '<g id="tmPlug" display="none">',
      '<rect id="tmPlugBox" x="50" y="154" width="66" height="52" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="2.6"/>',
      '<text id="tmPlugTxt" x="83" y="185" text-anchor="middle" fill="#fde047" font-size="14" font-weight="900" font-family="Segoe UI, sans-serif">600 W</text>',
      '</g>',
      '</g>',
      '</g>'
    ].join('\n');
  }

  function injectStyles() {
    if (cssInjected) return;
    var s = document.createElement('style');
    s.id = 'tom-modular-modulo-style';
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
    var wrap = el('g', { 'class': 'tom-modular-modulo' });
    var svg = el('svg', {
      'class': 'tom-svg',
      x: 0,
      y: 0,
      width: opts.width || 106,
      height: opts.height || 106,
      viewBox: '0 0 140 360',
      preserveAspectRatio: 'xMidYMid meet'
    });
    svg.innerHTML = buildInner(opts.corrente || 10);

    svg.querySelectorAll('.hotspot').forEach(function (h) {
      h.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        var pin = h.getAttribute('data-pin');
        var info = h.getAttribute('data-info');
        if (pin === 'TOMADA' && typeof opts.onToggle === 'function') {
          e.stopPropagation();
          opts.onToggle();
        } else if (typeof opts.onHotspotClick === 'function') {
          e.stopPropagation();
          opts.onHotspotClick(pin, info, e);
        }
      });
    });

    var plug = svg.querySelector('#tmPlug');
    var plugBox = svg.querySelector('#tmPlugBox');
    var plugTxt = svg.querySelector('#tmPlugTxt');
    var ampLbl = svg.querySelector('#tmAmpLbl');
    var fN = svg.querySelector('#tmFuroN');
    var fT = svg.querySelector('#tmFuroT');
    var fF = svg.querySelector('#tmFuroF');

    function syncEstado(st) {
      st = st || {};
      var ativa = !!st.ativa;
      var cg = st.carga || 0;
      wrap.classList.toggle('ativa', ativa);
      if (st.corrente && ampLbl) {
        var eh20 = st.corrente === 20;
        ampLbl.textContent = eh20 ? '20 A' : '10 A';
        var r = eh20 ? '5.2' : '4.2';
        if (fN) fN.setAttribute('r', r);
        if (fT) fT.setAttribute('r', r);
        if (fF) fF.setAttribute('r', r);
      }
      if (plug) {
        plug.setAttribute('display', cg > 0 ? 'inline' : 'none');
        if (cg > 0) {
          if (plugTxt) plugTxt.textContent = cg === 1 ? '600 W' : '1800 W';
          if (plugBox) plugBox.setAttribute('stroke', ativa ? (cg === 2 ? '#f97316' : '#22c55e') : '#64748b');
        }
      }
    }

    syncEstado({ ativa: false, carga: 0, corrente: opts.corrente || 10 });
    wrap.appendChild(svg);
    return { group: wrap, svg: svg, syncEstado: syncEstado };
  }

  root.TomadaModularModulo = { montarTomadaSVG: montar };
})(typeof window !== 'undefined' ? window : globalThis);
