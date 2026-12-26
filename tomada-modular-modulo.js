/* tomada-modular-modulo.js — Tomada Modular 2P+T NBR 14136 (Bancada Virtual)
   Mesmo estilo modular do interruptor: suporte vertical branco com furos oblongos
   e redondos, corpo traseiro com aletas, moldura frontal com poço hexagonal
   NBR 14136 (10 A / 20 A) e 3 terminais reais alinhados aos furos (N esq, T centro, F dir).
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
    '.tom-modular-modulo.ativa .tom-borne-ring{stroke:#22c55e;filter:drop-shadow(0 0 4px rgba(34,197,94,.85))}'
  ].join('\n');

  function buildInner(corrente) {
    var eh20 = corrente === 20;
    var rFuro = eh20 ? 4.4 : 3.6;
    return [
      '<defs>',
      '<linearGradient id="tmCorpo" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b8bcc0"/><stop offset="100%" stop-color="#dcdedf"/></linearGradient>',
      '<linearGradient id="tmAleta" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3f4f5"/><stop offset="100%" stop-color="#c6cacd"/></linearGradient>',
      '<linearGradient id="tmSuporte" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d7d9dc"/><stop offset="55%" stop-color="#eceef0"/><stop offset="100%" stop-color="#dcdfe2"/></linearGradient>',
      '<linearGradient id="tmMoldura" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7f8f9"/><stop offset="100%" stop-color="#e1e3e6"/></linearGradient>',
      '<linearGradient id="tmPoco" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bfc4c9"/><stop offset="100%" stop-color="#dfe2e6"/></linearGradient>',
      '<radialGradient id="tmBorne" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#555555"/><stop offset="100%" stop-color="#181818"/></radialGradient>',
      '<filter id="tmShadow" x="-18%" y="-10%" width="136%" height="125%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity=".45"/></filter>',
      '<filter id="tmMoldShadow" x="-15%" y="-15%" width="130%" height="135%"><feDropShadow dx="1.5" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity=".3"/></filter>',
      '</defs>',
      '<g filter="url(#tmShadow)">',
      /* Aletas laterais do corpo traseiro (visíveis nas bordas esquerda e direita) */
      '<g class="hotspot" data-pin="TERMINAIS" data-info="Terminais da tomada NBR 14136 (2P+T): Neutro (azul) à esquerda, Terra/PE (verde) no centro e Fase (vermelho/preto) à direita.">',
      '<rect x="11" y="26" width="84" height="58" rx="4" fill="url(#tmCorpo)" stroke="#9da2a7" stroke-width="0.9"/>',
      '<rect x="9" y="31" width="88" height="4.5" rx="1.5" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.6"/>',
      '<rect x="9" y="42" width="88" height="4.5" rx="1.5" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.6"/>',
      '<rect x="9" y="53" width="88" height="4.5" rx="1.5" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.6"/>',
      '<rect x="9" y="64" width="88" height="4.5" rx="1.5" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.6"/>',
      '<rect x="9" y="75" width="88" height="4.5" rx="1.5" fill="url(#tmAleta)" stroke="#9da2a7" stroke-width="0.6"/>',
      '</g>',
      /* Suporte modular vertical com furos oblongos e redondos */
      '<rect x="19" y="2" width="68" height="108" rx="5" fill="url(#tmSuporte)" stroke="#c5c9cd" stroke-width="1.2"/>',
      '<line x1="20.5" y1="4" x2="20.5" y2="108" stroke="#ffffff" stroke-width="1" opacity="0.85"/>',
      /* Furos superiores de fixação */
      '<rect x="43" y="6" width="20" height="5.5" rx="2.75" fill="#1e242b" stroke="#9ea3a6" stroke-width="0.8"/>',
      '<circle cx="31" cy="11" r="2.6" fill="#1e242b" stroke="#9ea3a6" stroke-width="0.7"/>',
      '<circle cx="75" cy="11" r="2.6" fill="#1e242b" stroke="#9ea3a6" stroke-width="0.7"/>',
      /* Bloco de bornes traseiros na base (exatamente onde os fios N, T e F conectam) */
      '<g class="hotspot" data-pin="TERMINAIS" data-info="Terminais da tomada NBR 14136 (2P+T): Neutro (azul) à esquerda, Terra/PE (verde) no centro e Fase (vermelho/preto) à direita.">',
      '<rect x="18" y="88" width="70" height="22" rx="4" fill="url(#tmCorpo)" stroke="#94a3b8" stroke-width="1"/>',
      /* Parafuso/Borne N (esquerda: 26, 98) */
      '<g transform="translate(26,98)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6" fill="url(#tmBorne)" stroke="#38bdf8" stroke-width="1.5"/>',
      '<line x1="-3.5" y1="-1.5" x2="3.5" y2="1.5" stroke="#0a0a0a" stroke-width="1.6" stroke-linecap="round"/>',
      '</g>',
      /* Parafuso/Borne T (centro: 53, 102) */
      '<g transform="translate(53,102)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6" fill="url(#tmBorne)" stroke="#22c55e" stroke-width="1.5"/>',
      '<line x1="-3.5" y1="-1.5" x2="3.5" y2="1.5" stroke="#0a0a0a" stroke-width="1.6" stroke-linecap="round"/>',
      '</g>',
      /* Parafuso/Borne F (direita: 80, 98) */
      '<g transform="translate(80,98)">',
      '<circle class="tom-borne-ring" cx="0" cy="0" r="6" fill="url(#tmBorne)" stroke="#ef4444" stroke-width="1.5"/>',
      '<line x1="-3.5" y1="-1.5" x2="3.5" y2="1.5" stroke="#0a0a0a" stroke-width="1.6" stroke-linecap="round"/>',
      '</g>',
      '</g>',
      /* Moldura frontal modular + poço hexagonal NBR 14136 */
      '<g filter="url(#tmMoldShadow)" class="hotspot" data-pin="TOMADA" data-info="Tomada 2P+T NBR 14136: clique para plugar ou desplugar aparelho de teste (600 W / 1800 W).">',
      '<rect x="15" y="18" width="76" height="72" rx="6" fill="url(#tmMoldura)" stroke="#c9cdd1" stroke-width="1.2"/>',
      '<text id="tmAmpLbl" x="53" y="29" text-anchor="middle" fill="#475569" font-size="7.5" font-weight="900" font-family="Segoe UI, sans-serif">' + (eh20 ? '20 A • NBR 14136' : '10 A • NBR 14136') + '</text>',
      /* Poço hexagonal rebaixado */
      '<polygon points="33,34 73,34 84,56 73,78 33,78 22,56" fill="url(#tmPoco)" stroke="#94a3b8" stroke-width="1.8"/>',
      '<polygon points="35,37 71,37 80,56 71,75 35,75 26,56" fill="none" stroke="#ffffff" stroke-width="0.9" opacity="0.7"/>',
      /* 3 furos NBR 14136 alinhados aos terminais N (esq), T (centro baixo), F (dir) */
      '<circle id="tmFuroN" cx="35" cy="54" r="' + rFuro + '" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>',
      '<circle id="tmFuroT" cx="53" cy="65" r="' + rFuro + '" fill="#14532d" stroke="#22c55e" stroke-width="1.2"/>',
      '<circle id="tmFuroF" cx="71" cy="54" r="' + rFuro + '" fill="#450a0a" stroke="#ef4444" stroke-width="1.2"/>',
      /* Rótulos internos discretos N / T / F */
      '<text x="35" y="47" text-anchor="middle" fill="#0369a1" font-size="6.2" font-weight="900">N</text>',
      '<text x="53" y="57" text-anchor="middle" fill="#15803d" font-size="6.2" font-weight="900">T</text>',
      '<text x="71" y="47" text-anchor="middle" fill="#b91c1c" font-size="6.2" font-weight="900">F</text>',
      /* Plugue de carga conectado (oculto quando vazia) */
      '<g id="tmPlug" display="none">',
      '<rect id="tmPlugBox" x="24" y="38" width="58" height="36" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2.4"/>',
      '<text id="tmPlugTxt" x="53" y="60" text-anchor="middle" fill="#fde047" font-size="10.5" font-weight="900" font-family="Segoe UI, sans-serif">600 W</text>',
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
      height: opts.height || 116,
      viewBox: '0 0 106 116',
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
        ampLbl.textContent = eh20 ? '20 A • NBR 14136' : '10 A • NBR 14136';
        var r = eh20 ? '4.4' : '3.6';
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
