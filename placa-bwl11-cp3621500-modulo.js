/* =============================================================================
   placa-bwl11-cp3621500-modulo.js — Módulo Isolado Fotorrealista
   Placa de Potência Bivolt — Brastemp BWL11AB / BWL11AR / BWB11AB
   (CP 3621500 • Compatível W10446927 / Interfaces 326064442 / W10301604 / W10356413)
   PCB âmbar-fenolite, dissipador central em alumínio com 2 TRIACs laterais,
   etiqueta CP 3621500 Bivolt, 4 capacitores eletrolíticos, CI fonte DIP-8,
   capacitor X2 amarelo, varistor verde, conector CN2 (8 vias → Interface),
   conector CN3 (2 vias Sensor Tampa W10356413) e 8 terminais Faston laterais
   (VA2, TAM, MTH, MAH, BOM, VA1, AC1, AC2). CSS 100% escopado em .bwl11-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.bwl11-modulo .bwl11-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.bwl11-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.bwl11-modulo .hotspot:hover { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.92)); }',
    '.bwl11-modulo .bwl11-led { transition: fill 0.16s ease, filter 0.16s ease; }'
  ].join('\n');

  // viewBox="0 0 440 240" -> exibido em GEO como w: 264, h: 144 (escala exata 0.6)
  // Conectores:
  //   Fastons na borda direita (x=426 no viewBox -> 255.6 em GEO):
  //     VA2: y=36, TAM: y=60, MTH: y=84, MAH: y=108, BOM: y=132, VA1: y=156, AC1: y=180, AC2: y=204
  //   CN2 (8 vias no topo, y=14 no viewBox -> 8.4 em GEO):
  //     CN2_1..CN2_8 em x = 132, 144, 156, 168, 180, 192, 204, 216
  //   CN3 (2 vias na esquerda, x=14 no viewBox -> 8.4 em GEO): y=44, 58
  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <filter id="b11Drop" x="-10%" y="-10%" width="124%" height="128%">',
    '    <feDropShadow dx="2" dy="6" stdDeviation="5" flood-color="#020617" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="b11Part" x="-18%" y="-18%" width="140%" height="140%">',
    '    <feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#1c1917" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="b11LedGlow" x="-120%" y="-120%" width="340%" height="340%">',
    '    <feGaussianBlur stdDeviation="4" result="b" />',
    '    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '  <linearGradient id="b11PcbGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#d49424" />',
    '    <stop offset="35%" stop-color="#b97714" />',
    '    <stop offset="75%" stop-color="#9e620c" />',
    '    <stop offset="100%" stop-color="#7c4a08" />',
    '  </linearGradient>',
    '  <radialGradient id="b11PcbSheen" cx="35%" cy="28%" r="70%">',
    '    <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.28" />',
    '    <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.06" />',
    '    <stop offset="100%" stop-color="#451a03" stop-opacity="0.26" />',
    '  </radialGradient>',
    '  <linearGradient id="b11AluGrad" x1="0" y1="0" x2="1" y2="0.15">',
    '    <stop offset="0%" stop-color="#cbd5e1" />',
    '    <stop offset="18%" stop-color="#f8fafc" />',
    '    <stop offset="52%" stop-color="#e2e8f0" />',
    '    <stop offset="86%" stop-color="#94a3b8" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </linearGradient>',
    '  <linearGradient id="b11FastonGrad" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#cbd5e1" />',
    '    <stop offset="50%" stop-color="#f8fafc" />',
    '    <stop offset="100%" stop-color="#94a3b8" />',
    '  </linearGradient>',
    '  <radialGradient id="b11CapBody" cx="35%" cy="30%" r="70%">',
    '    <stop offset="0%" stop-color="#334155" />',
    '    <stop offset="55%" stop-color="#0f172a" />',
    '    <stop offset="100%" stop-color="#020617" />',
    '  </radialGradient>',
    '  <radialGradient id="b11CapTop" cx="40%" cy="35%" r="65%">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="55%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </radialGradient>',
    '  <linearGradient id="b11YelCap" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#fef08a" />',
    '    <stop offset="45%" stop-color="#facc15" />',
    '    <stop offset="100%" stop-color="#ca8a04" />',
    '  </linearGradient>',
    '  <linearGradient id="b11Header" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="60%" stop-color="#e2e8f0" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '</defs>',

    '<!-- Corpo da placa fenolite âmbar BWL11 -->',
    '<g filter="url(#b11Drop)">',
    '  <rect x="10" y="10" width="420" height="220" rx="8" fill="url(#b11PcbGrad)" stroke="#713f12" stroke-width="2.2" />',
    '  <rect x="10" y="10" width="420" height="220" rx="8" fill="url(#b11PcbSheen)" />',
    '  <rect x="14" y="14" width="412" height="212" rx="6" fill="none" stroke="rgba(254,243,199,0.22)" stroke-width="1" />',
    '</g>',

    '<!-- Trilhas sutis sob a resina -->',
    '<g stroke="#78350f" stroke-opacity="0.32" stroke-width="2" fill="none" stroke-linecap="round">',
    '  <path d="M 132 34 L 132 95 L 200 95" />',
    '  <path d="M 156 34 L 156 120 L 220 120" />',
    '  <path d="M 285 90 L 385 90" />',
    '  <path d="M 285 114 L 385 114" />',
    '  <path d="M 285 138 L 385 138" />',
    '  <path d="M 285 162 L 385 162" />',
    '  <path d="M 90 190 L 220 190 L 350 190" />',
    '</g>',

    '<!-- Torres plásticas brancas de fixação (3 pontos iguais à foto real) -->',
    '<g filter="url(#b11Part)">',
    '  <circle cx="106" cy="96" r="14" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="106" cy="96" r="6" fill="#334155" />',
    '  <circle cx="384" cy="24" r="12" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="384" cy="24" r="5" fill="#334155" />',
    '  <circle cx="382" cy="214" r="12" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="382" cy="214" r="5" fill="#334155" />',
    '</g>',

    '<!-- Conector CN3 (Esquerda: Sensor Tampa Magnético W10356413) -->',
    '<g class="hotspot" data-pin="CN3" data-info="CN3 (2 vias): Sensor de tampa magnético (usado na versão W10356413)" filter="url(#b11Part)">',
    '  <rect x="2" y="34" width="24" height="36" rx="3" fill="url(#b11Header)" stroke="#94a3b8" stroke-width="1.4" />',
    '  <circle cx="12" cy="44" r="3" fill="#475569" />',
    '  <circle cx="12" cy="58" r="3" fill="#475569" />',
    '  <text x="32" y="55" fill="#fef3c7" font-family="Arial,sans-serif" font-size="8.5" font-weight="700">CN3</text>',
    '</g>',

    '<!-- Conector CN2 (Topo: Chicote 8 vias → Placa Interface BWL11) -->',
    '<g class="hotspot" data-pin="CN2" data-info="CN2 (8 vias): Chicote flat para a Placa Interface BWL11 (CN3)" filter="url(#b11Part)">',
    '  <rect x="122" y="8" width="104" height="24" rx="3" fill="url(#b11Header)" stroke="#94a3b8" stroke-width="1.4" />',
    '  <rect x="126" y="13" width="96" height="14" rx="2" fill="#cbd5e1" />',
    '  <circle cx="132" cy="20" r="2.6" fill="#dc2626" />',
    '  <circle cx="144" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="156" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="168" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="180" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="192" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="204" cy="20" r="2.6" fill="#475569" />',
    '  <circle cx="216" cy="20" r="2.6" fill="#475569" />',
    '  <text x="174" y="42" text-anchor="middle" fill="#fef3c7" font-family="Arial,sans-serif" font-size="8.5" font-weight="700">CN2 (8 VIAS → INTERFACE)</text>',
    '</g>',

    '<!-- Dissipador de Alumínio Central + 2 TRIACs laterais + Etiqueta CP 3621500 -->',
    '<g class="hotspot" data-pin="TRIACS" data-info="Dissipador com TRIACs de potência (Motor MTH/MAH, Válvulas VA1/VA2 e Bomba/Atuador)" filter="url(#b11Part)">',
    '  <!-- TRIAC esquerdo -->',
    '  <rect x="200" y="88" width="16" height="32" rx="2" fill="#0f172a" stroke="#334155" stroke-width="1.2" />',
    '  <circle cx="208" cy="104" r="3" fill="#94a3b8" />',
    '  <!-- TRIAC direito -->',
    '  <rect x="302" y="64" width="16" height="32" rx="2" fill="#0f172a" stroke="#334155" stroke-width="1.2" />',
    '  <circle cx="310" cy="80" r="3" fill="#94a3b8" />',
    '  <!-- Corpo alumínio -->',
    '  <rect x="214" y="28" width="90" height="122" rx="4" fill="url(#b11AluGrad)" stroke="#64748b" stroke-width="1.6" />',
    '  <!-- Etiqueta rosa/branca CP 3621500 -->',
    '  <rect x="221" y="36" width="76" height="106" rx="3" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />',
    '  <rect x="221" y="36" width="76" height="22" rx="3" fill="#ec4899" />',
    '  <text x="259" y="51" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="11" font-weight="900">CP 3621500</text>',
    '  <text x="259" y="72" text-anchor="middle" fill="#0f172a" font-family="Arial,sans-serif" font-size="9" font-weight="800">BWL11 V1/2/3</text>',
    '  <text x="259" y="85" text-anchor="middle" fill="#334155" font-family="Arial,sans-serif" font-size="7.5" font-weight="700">BWL11AB • BWB11</text>',
    '  <text x="259" y="100" text-anchor="middle" fill="#b91c1c" font-family="Arial,sans-serif" font-size="8.5" font-weight="900">BIVOLT 127/220V</text>',
    '  <text x="259" y="116" text-anchor="middle" fill="#475569" font-family="monospace" font-size="7">W10446927</text>',
    '  <text x="259" y="131" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="6.8">POTÊNCIA DIGITAL</text>',
    '</g>',

    '<!-- Resistores esquerda e centro -->',
    '<g filter="url(#b11Part)">',
    '  <rect x="48" y="108" width="12" height="34" rx="4" fill="#d6b483" stroke="#78350f" stroke-width="1" />',
    '  <rect x="48" y="114" width="12" height="3" fill="#b91c1c" />',
    '  <rect x="48" y="122" width="12" height="3" fill="#1e293b" />',
    '  <rect x="48" y="130" width="12" height="3" fill="#ca8a04" />',
    '  <rect x="94" y="122" width="32" height="10" rx="4" fill="#d6b483" stroke="#78350f" stroke-width="1" />',
    '  <rect x="102" y="122" width="3" height="10" fill="#7c2d12" />',
    '  <rect x="110" y="122" width="3" height="10" fill="#1e293b" />',
    '  <rect x="118" y="122" width="3" height="10" fill="#ef4444" />',
    '</g>',

    '<!-- Fileira inferior: Capacitores Eletrolíticos + CI Fonte DIP-8 + Regulador -->',
    '<g filter="url(#b11Part)">',
    '  <!-- Regulador + Cap pequeno esquerda -->',
    '  <rect x="64" y="176" width="22" height="28" rx="2" fill="#0f172a" stroke="#475569" stroke-width="1" />',
    '  <circle cx="52" cy="196" r="14" fill="url(#b11CapBody)" stroke="#475569" stroke-width="1" />',
    '  <circle cx="52" cy="196" r="8" fill="url(#b11CapTop)" />',
    '  <!-- Cap grande 470uF -->',
    '  <circle cx="110" cy="186" r="20" fill="url(#b11CapBody)" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="110" cy="186" r="12" fill="url(#b11CapTop)" />',
    '  <line x1="103" y1="186" x2="117" y2="186" stroke="#64748b" stroke-width="1" />',
    '  <line x1="110" y1="179" x2="110" y2="193" stroke="#64748b" stroke-width="1" />',
    '  <!-- Cap médio -->',
    '  <circle cx="150" cy="172" r="14" fill="url(#b11CapBody)" stroke="#475569" stroke-width="1" />',
    '  <circle cx="150" cy="172" r="8" fill="url(#b11CapTop)" />',
    '  <!-- CI Fonte DIP-8 (LNK/TNY) -->',
    '  <rect x="200" y="176" width="24" height="32" rx="2" fill="#0f172a" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="206" cy="182" r="2" fill="#94a3b8" />',
    '  <!-- 2 Caps direita -->',
    '  <circle cx="248" cy="198" r="18" fill="url(#b11CapBody)" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="248" cy="198" r="10" fill="url(#b11CapTop)" />',
    '  <circle cx="310" cy="202" r="15" fill="url(#b11CapBody)" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="310" cy="202" r="9" fill="url(#b11CapTop)" />',
    '</g>',

    '<!-- Capacitor Poliéster X2 Amarelo + Varistor Verde (igual à foto real) -->',
    '<g filter="url(#b11Part)">',
    '  <rect x="336" y="124" width="26" height="58" rx="3" fill="url(#b11YelCap)" stroke="#a16207" stroke-width="1.3" />',
    '  <text x="349" y="156" text-anchor="middle" fill="#713f12" font-family="monospace" font-size="6.5" font-weight="800" transform="rotate(-90 349 156)">0.47µF X2</text>',
    '  <ellipse cx="350" cy="194" rx="9" ry="12" fill="#15803d" stroke="#14532d" stroke-width="1.2" />',
    '</g>',

    '<!-- LED indicador de energia da Placa Potência -->',
    '<circle id="ledPwrBwl11" class="bwl11-led" cx="38" cy="166" r="5" fill="#334155" stroke="#1e293b" stroke-width="1" />',
    '<text x="38" y="156" text-anchor="middle" fill="#fef3c7" font-family="Arial,sans-serif" font-size="7" font-weight="700">PWR</text>',

    '<!-- 8 Terminais Faston na borda direita (VA2, TAM, MTH, MAH, BOM, VA1, AC1, AC2) -->',
    '<g font-family="Arial,sans-serif" font-size="8.5" font-weight="900">',
    '  <g class="hotspot" data-pin="VA2" data-info="VA2: Saída TRIAC Válvula Amaciante (220V/127V)">',
    '    <rect x="394" y="31" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="39" text-anchor="end" fill="#fef3c7">VA2</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="TAM" data-info="TAM: Retorno da Microchave da Tampa (em série com AC1)">',
    '    <rect x="394" y="55" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="63" text-anchor="end" fill="#fef3c7">TAM</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="MTH" data-info="MTH: Motor Sentido Horário (CW) + Centrifugação">',
    '    <rect x="394" y="79" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="87" text-anchor="end" fill="#fef3c7">MTH</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="MAH" data-info="MAH: Motor Sentido Anti-Horário (CCW)">',
    '    <rect x="394" y="103" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="111" text-anchor="end" fill="#fef3c7">MAH</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="BOM" data-info="BOM: Eletrobomba de Drenagem // Atuador de Freio (paralelo)">',
    '    <rect x="394" y="127" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="135" text-anchor="end" fill="#fef3c7">BOM</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="VA1" data-info="VA1: Saída TRIAC Válvula Principal / Sabão">',
    '    <rect x="394" y="151" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="159" text-anchor="end" fill="#fef3c7">VA1</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="AC1" data-info="AC1: Entrada Rede 127V/220V (Comum → Microchave da Tampa)">',
    '    <rect x="394" y="175" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="183" text-anchor="end" fill="#bae6fd">AC1</text>',
    '  </g>',
    '  <g class="hotspot" data-pin="AC2" data-info="AC2: Entrada Rede 127V/220V (Linha chaveada pelos TRIACs)">',
    '    <rect x="394" y="199" width="36" height="10" rx="2" fill="url(#b11FastonGrad)" stroke="#475569" stroke-width="1" />',
    '    <text x="390" y="207" text-anchor="end" fill="#fca5a5">AC2</text>',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (cssInjetado || typeof document === 'undefined') return;
    if (!document.getElementById('bwl11-modulo-styles')) {
      var st = document.createElement('style');
      st.id = 'bwl11-modulo-styles';
      st.textContent = VERBATIM_CSS;
      document.head.appendChild(st);
      cssInjetado = true;
    }
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    }
    return el;
  }

  function montarPlacaSVG(opts) {
    opts = opts || {};
    garantirEstilos();

    var wrap = createSvgEl('g', { 'class': 'bwl11-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'bwl11-svg',
      x: 0,
      y: 0,
      width: opts.width || 264,
      height: opts.height || 144,
      viewBox: '0 0 440 240',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var led = innerSvg.querySelector('#ledPwrBwl11');

    var hotspots = innerSvg.querySelectorAll('.hotspot');
    for (var j = 0; j < hotspots.length; j++) (function (el) {
      el.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        e.stopPropagation();
        var pin = el.getAttribute('data-pin');
        var info = el.getAttribute('data-info');
        if (typeof opts.onHotspotClick === 'function') {
          opts.onHotspotClick(pin, info, e);
        }
      });
    })(hotspots[j]);

    function syncEstado(st) {
      st = st || {};
      if (!led) return;
      if (st.alimentada && st.tampaAberta && st.rodando) {
        led.setAttribute('fill', '#ef4444');
        led.setAttribute('filter', 'url(#b11LedGlow)');
      } else if (st.alimentada && st.rodando) {
        led.setAttribute('fill', '#22c55e');
        led.setAttribute('filter', 'url(#b11LedGlow)');
      } else if (st.alimentada) {
        led.setAttribute('fill', '#facc15');
        led.setAttribute('filter', 'url(#b11LedGlow)');
      } else {
        led.setAttribute('fill', '#334155');
        led.removeAttribute('filter');
      }
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.PlacaBWL11Modulo = {
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
