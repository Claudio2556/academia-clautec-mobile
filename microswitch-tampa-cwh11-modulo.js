/* =============================================================================
   microswitch-tampa-cwh11-modulo.js — Módulo Isolado Fotorrealista
   Interruptor da Tampa (Microswitch V52) — Consul CWH11BB / CWB08AB / CWH12
   Preserva fielmente o SVG de interruptor_da_tampa_microswitch_v52_consul_cwh11_cwh12.html:
   corpo branco-gelo/creme, rebaixos com furos de fixação, serigrafias técnicas
   (V52, CN, 1222, cRUus, 16A 125/250VAC, CQC, CE, ENEC 17), alavanca metálica
   articulada + pino atuador branco que abaixa ao fechar a tampa, e 2 terminais
   metálicos (A lateral esquerdo e B inferior dobrado).
   CSS 100% escopado em .msw-cwh11-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.msw-cwh11-modulo .msw-cwh11-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.msw-cwh11-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.msw-cwh11-modulo .hotspot:hover { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.92)); }'
  ].join('\n');

  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <linearGradient id="mswBody" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#e5e5e0" />',
    '    <stop offset="55%" stop-color="#d6d6d0" />',
    '    <stop offset="100%" stop-color="#c2c2bc" />',
    '  </linearGradient>',
    '  <linearGradient id="mswSteel" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#cbd5e1" />',
    '    <stop offset="45%" stop-color="#94a3b8" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '  <filter id="mswShadow" x="-15%" y="-15%" width="130%" height="130%">',
    '    <feDropShadow dx="1" dy="5" stdDeviation="4" flood-color="#020617" flood-opacity="0.48" />',
    '  </filter>',
    '</defs>',
    '',
    '<!-- ================= ALAVANCA METÁLICA SUPERIOR E PINO ATUADOR ================= -->',
    '<g class="hotspot" id="mswLeverHotspot" data-pin="ALAVANCA V52" data-info="Alavanca metálica do Microswitch V52: pressionada pelo pino da tampa quando fechada, fechando contato entre A (AC2 Azul) e B (Violeta CN6-1 / Pressostato C).">',
    '  <rect id="mswPlungerPin" x="322" y="92" width="18" height="22" rx="4" fill="#d6d6d0" stroke="#9ca3af" stroke-width="1.3" />',
    '  <g id="mswLeverArm">',
    '    <path d="M224 118 L224 104 C224 98 228 96 234 96 L354 88 L466 44 C470 43 473 47 470 50 L356 97 L232 104 L232 118 Z"',
    '          fill="url(#mswSteel)" stroke="#475569" stroke-width="1.3" stroke-linejoin="round" />',
    '    <line x1="252" y1="99" x2="252" y2="103" stroke="#334155" stroke-width="1.2" />',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= TERMINAIS METÁLICOS (A ESQUERDA E B INFERIOR) ================= -->',
    '<g class="hotspot" data-pin="TERMINAL A (AC2)" data-info="Terminal A (Lateral esquerdo): recebe AC2 Azul da rede (CN6-2).">',
    '  <path d="M126 196 L108 196 L102 201 L28 201 C25 201 25 206 28 206 L104 206 L111 201 L126 201 Z"',
    '        fill="url(#mswSteel)" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="38" cy="203.5" r="2" fill="#334155" />',
    '</g>',
    '<g class="hotspot" data-pin="TERMINAL B (CN6-1)" data-info="Terminal B (Inferior dobrado): saída Violeta para CN6(1) da placa e Comum (C) do pressostato.">',
    '  <path d="M244 234 L244 256 C244 261 241 264 235 264 L146 264 C143 264 143 269 146 269 L238 269 C246 269 250 264 250 256 L250 234 Z"',
    '        fill="url(#mswSteel)" stroke="#475569" stroke-width="1.2" />',
    '  <circle cx="156" cy="266.5" r="2" fill="#334155" />',
    '</g>',
    '',
    '<!-- ================= CORPO PRINCIPAL DO MICROSWITCH V52 ================= -->',
    '<g filter="url(#mswShadow)">',
    '  <rect x="124" y="106" width="268" height="130" rx="14" fill="url(#mswBody)" stroke="#b5b5ae" stroke-width="1.5" />',
    '  <path d="M124 106 L172 106 L172 138 Q172 152 158 152 L124 152 Z" fill="#ccccc5" stroke="#b5b5ae" stroke-width="1" />',
    '  <circle cx="150" cy="130" r="13" fill="#475569" stroke="#78716c" stroke-width="1.5" />',
    '  <circle cx="150" cy="130" r="10.5" fill="#292524" />',
    '  <path d="M342 236 L342 204 Q342 190 356 190 L392 190 L392 236 Z" fill="#ccccc5" stroke="#b5b5ae" stroke-width="1" />',
    '  <circle cx="364" cy="212" r="13" fill="#475569" stroke="#78716c" stroke-width="1.5" />',
    '  <circle cx="364" cy="212" r="10.5" fill="#292524" />',
    '  <circle cx="262" cy="122" r="8.5" fill="#e5e5e0" stroke="#78716c" stroke-width="1.4" />',
    '  <!-- Serigrafias técnicas fiéis à peça original -->',
    '  <g fill="#262626" font-family="Arial, Helvetica, sans-serif">',
    '    <text x="195" y="150" font-size="14" font-weight="700" letter-spacing="-0.3">V52</text>',
    '    <text x="262" y="146" text-anchor="middle" font-size="13" font-weight="700">CN</text>',
    '    <text x="340" y="138" font-size="13.5" font-weight="700">1222</text>',
    '    <g transform="translate(320 146)">',
    '      <text x="0" y="13" font-size="9" font-weight="800">C</text>',
    '      <path d="M9 3 L19 3 Q23 3 23 7 Q23 10 19 10 L13 10 L22 16 M13 3 L13 16" fill="none" stroke="#262626" stroke-width="2" />',
    '      <text x="25" y="13" font-size="8.5" font-weight="800">US</text>',
    '    </g>',
    '    <g transform="translate(362 164)">',
    '      <circle cx="8" cy="8" r="7.5" fill="none" stroke="#9ca3af" stroke-width="1" />',
    '      <text x="8" y="11.5" text-anchor="middle" font-size="9" font-weight="700" fill="#737373">V</text>',
    '    </g>',
    '    <text x="142" y="166" font-size="10.2" font-weight="700" letter-spacing="-0.2">16A 125/250VAC</text>',
    '    <text x="142" y="180" font-size="10.2" font-weight="700" letter-spacing="-0.2">1/2HP 125VAC</text>',
    '    <text x="142" y="194" font-size="10.2" font-weight="700" letter-spacing="-0.2">3/4HP 250VAC</text>',
    '    <text x="248" y="166" font-size="10.2" font-weight="700" letter-spacing="-0.2">0.4A 125VDC</text>',
    '    <text x="248" y="180" font-size="10.2" font-weight="700" letter-spacing="-0.2">0.2A 250VDC</text>',
    '    <text x="248" y="194" font-size="10.2" font-weight="700" letter-spacing="-0.2">10.1A 125VL</text>',
    '    <line x1="142" y1="199" x2="322" y2="199" stroke="#262626" stroke-width="1.3" />',
    '    <text x="142" y="212" font-size="10" font-weight="700" letter-spacing="-0.2">16(4)A 125/250VAC</text>',
    '    <text x="142" y="226" font-size="10" font-weight="700" letter-spacing="-0.2">40T125 5E4 µ</text>',
    '    <g transform="translate(222 214)">',
    '      <ellipse cx="14" cy="8" rx="13" ry="7.5" fill="none" stroke="#262626" stroke-width="1.3" />',
    '      <text x="14" y="11" text-anchor="middle" font-size="7.5" font-weight="800">CQC</text>',
    '    </g>',
    '    <text x="256" y="228" font-size="18" font-weight="800" letter-spacing="-1">CE</text>',
    '    <g transform="translate(284 211)">',
    '      <polygon points="16,0 32,9 16,18 0,9" fill="none" stroke="#262626" stroke-width="1.4" />',
    '      <text x="16" y="8.5" text-anchor="middle" font-size="6.5" font-weight="800">EN</text>',
    '      <text x="16" y="15" text-anchor="middle" font-size="6.5" font-weight="800">EC</text>',
    '      <text x="35" y="14" font-size="10.5" font-weight="800">17</text>',
    '    </g>',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'msw-cwh11-modulo-style';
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

  function montarMicroswitchSVG(opts) {
    opts = opts || {};
    garantirEstilos();

    var wrap = createSvgEl('g', { 'class': 'msw-cwh11-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'msw-cwh11-svg',
      x: 0,
      y: 0,
      width: opts.width || 150,
      height: opts.height || 90,
      viewBox: '0 0 500 300',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var leverArm = innerSvg.querySelector('#mswLeverArm');
    var plungerPin = innerSvg.querySelector('#mswPlungerPin');

    var hotspots = innerSvg.querySelectorAll('.hotspot');
    for (var i = 0; i < hotspots.length; i++) (function (el) {
      el.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        var pin = el.getAttribute('data-pin');
        var info = el.getAttribute('data-info');
        if (pin === 'ALAVANCA V52' && typeof opts.onToggle === 'function') {
          e.stopPropagation();
          opts.onToggle();
        } else if (typeof opts.onHotspotClick === 'function') {
          e.stopPropagation();
          opts.onHotspotClick(pin, info, e);
        }
      });
    })(hotspots[i]);

    function syncEstado(st) {
      st = st || {};
      var pressionada = !!st.fechada;
      if (leverArm) leverArm.setAttribute('transform', pressionada ? 'rotate(10 226 116)' : 'rotate(0 226 116)');
      if (plungerPin) plungerPin.setAttribute('transform', pressionada ? 'translate(0 7)' : 'translate(0 0)');
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.MicroswitchTampaCWH11Modulo = {
    montarMicroswitchSVG: montarMicroswitchSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
