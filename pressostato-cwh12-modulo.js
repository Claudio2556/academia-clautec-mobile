/* =============================================================================
   pressostato-cwh12-modulo.js — Módulo Isolado Fotorrealista
   Pressostato Consul CWH12AB V2 — 3 Contatos Reversíveis (C / NF / NA)
   Fiel à foto original da peça e ao código pressostato_consul_cwh12ab_v2_c_nf_na.html:
   suporte metálico galvanizado sextavado com furos estampados e parafuso Phillips,
   eixo seletor branco + came excêntrico, câmara inferior cinza-escuro com bico da
   mangueira (e fluxo de ar animado), tampa cinza-claro com marcações roxa/magenta/
   verde/preta e serigrafia W11258249, torre central com pistão branco + parafuso de
   calibração + lacre vermelho, e 3 terminais Faston de latão (C, NF, NA).
   CSS 100% escopado em .pres-cwh12-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var LEVELS = [
    { name: 'Extra Baixo', threshold: 0.35, angle: -18, camY: -5 },
    { name: 'Baixo',       threshold: 0.55, angle: -6,  camY: -2 },
    { name: 'Médio',       threshold: 0.78, angle: 6,   camY: 2 },
    { name: 'Alto',        threshold: 0.96, angle: 18,  camY: 5 }
  ];

  var VERBATIM_CSS = [
    '.pres-cwh12-modulo .pres-cwh12-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.pres-cwh12-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.pres-cwh12-modulo .hotspot:hover { filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.92)); }',
    '.pres-cwh12-modulo .pin-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 900; pointer-events: none; }',
    '.pres-cwh12-modulo .pres-air-flow { stroke-dasharray: 6 6; animation: presCwhAirDash 0.6s linear infinite; opacity: 0; transition: opacity 0.2s ease; }',
    '.pres-cwh12-modulo .pres-air-flow.on { opacity: 1; }',
    '@keyframes presCwhAirDash { from { stroke-dashoffset: 12; } to { stroke-dashoffset: 0; } }'
  ].join('\n');

  // SVG fotorrealista (viewBox="0 0 480 430") fiel à foto real da peça
  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <filter id="pcwShadow" x="-15%" y="-15%" width="135%" height="135%">',
    '    <feDropShadow dx="2" dy="6" stdDeviation="5" flood-color="#020617" flood-opacity="0.52" />',
    '  </filter>',
    '  <linearGradient id="pcwGalvMetal" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#e2e8f0" />',
    '    <stop offset="35%" stop-color="#b4becb" />',
    '    <stop offset="72%" stop-color="#8b97a8" />',
    '    <stop offset="100%" stop-color="#5c6777" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwGalvSide" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#cbd5e1" />',
    '    <stop offset="50%" stop-color="#8b97a8" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwBodyLight" x1="0" y1="0" x2="1" y2="0.4">',
    '    <stop offset="0%" stop-color="#eceef2" />',
    '    <stop offset="35%" stop-color="#d5d8e0" />',
    '    <stop offset="75%" stop-color="#b5bac6" />',
    '    <stop offset="100%" stop-color="#8c92a0" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwTopDisk" x1="0.1" y1="0" x2="0.9" y2="1">',
    '    <stop offset="0%" stop-color="#e8eaef" />',
    '    <stop offset="55%" stop-color="#cbd0d9" />',
    '    <stop offset="100%" stop-color="#9ca3af" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwBaseDark" x1="0" y1="0" x2="1" y2="0.2">',
    '    <stop offset="0%" stop-color="#7c828f" />',
    '    <stop offset="35%" stop-color="#616773" />',
    '    <stop offset="80%" stop-color="#484d57" />',
    '    <stop offset="100%" stop-color="#333740" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwBrassFaston" x1="0" y1="0" x2="1" y2="0.2">',
    '    <stop offset="0%" stop-color="#a16207" />',
    '    <stop offset="30%" stop-color="#fde047" />',
    '    <stop offset="68%" stop-color="#eab308" />',
    '    <stop offset="100%" stop-color="#713f12" />',
    '  </linearGradient>',
    '  <linearGradient id="pcwWhitePlastic" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="65%" stop-color="#f1f5f9" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '</defs>',
    '',
    '<g filter="url(#pcwShadow)">',
    '  <!-- ================= SUPORTE METÁLICO GALVANIZADO SEXTAVADO ================= -->',
    '  <g id="metalBracket">',
    '    <!-- Chapa metálica sextavada traseira (inclinação real da foto) -->',
    '    <path d="M250 28 L266 22 L392 86 L408 192 L392 232 L272 246 L262 54 L244 44 Z"',
    '          fill="url(#pcwGalvMetal)" stroke="#475569" stroke-width="1.6" />',
    '    <!-- Reflexo diagonal na chapa galvanizada -->',
    '    <path d="M270 34 L344 70 L328 228 L276 236 Z" fill="#ffffff" opacity="0.14" />',
    '    <!-- Furos roscados estampados com relevo 3D -->',
    '    <g>',
    '      <circle cx="308" cy="96" r="10" fill="#64748b" stroke="#cbd5e1" stroke-width="1.6" />',
    '      <circle cx="308" cy="96" r="6.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2" />',
    '      <circle cx="318" cy="184" r="10" fill="#64748b" stroke="#cbd5e1" stroke-width="1.6" />',
    '      <circle cx="318" cy="184" r="6.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2" />',
    '      <circle cx="368" cy="144" r="5.5" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.4" />',
    '      <ellipse cx="384" cy="198" rx="8.5" ry="12" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.5" />',
    '    </g>',
    '    <!-- Base horizontal dobrada do suporte -->',
    '    <path d="M254 236 L388 222 L396 230 L264 248 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.3" />',
    '    <!-- Aba metálica interna vertical (guia do came) -->',
    '    <path d="M252 96 L278 90 L278 242 L252 248 Z" fill="url(#pcwGalvSide)" stroke="#475569" stroke-width="1.3" />',
    '    <!-- Parafuso Phillips prateado de fixação na base do suporte -->',
    '    <g transform="translate(304 228)">',
    '      <ellipse cx="0" cy="0" rx="14" ry="7.5" fill="#f1f5f9" stroke="#475569" stroke-width="1.4" />',
    '      <ellipse cx="0" cy="-1.5" rx="9" ry="4.5" fill="#cbd5e1" />',
    '      <line x1="-6" y1="-2" x2="6" y2="2" stroke="#334155" stroke-width="1.6" />',
    '      <line x1="-4" y1="3" x2="4" y2="-3" stroke="#334155" stroke-width="1.6" />',
    '    </g>',
    '  </g>',
    '',
    '  <!-- ================= EIXO SELETOR BRANCO ================= -->',
    '  <g id="shaftWhite" class="hotspot" data-pin="EIXO SELETOR" data-info="Eixo seletor de níveis (Extra Baixo, Baixo, Médio, Alto): gira o came excêntrico branco alterando a carga da mola interna.">',
    '    <path d="M366 116 L442 104 C452 103 454 122 444 125 L368 138 Z" fill="url(#pcwWhitePlastic)" stroke="#94a3b8" stroke-width="1.3" />',
    '    <path d="M276 130 L328 122 C334 122 336 144 329 146 L276 154 Z" fill="url(#pcwWhitePlastic)" stroke="#94a3b8" stroke-width="1.3" />',
    '    <rect x="308" y="112" width="10" height="16" rx="3" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2" />',
    '  </g>',
    '',
    '  <!-- ================= CÂMARA INFERIOR CINZA ESCURO + BICO DA MANGUEIRA ================= -->',
    '  <g id="lowerChamber">',
    '    <path d="M34 286 L34 322 C34 362 104 390 190 390 C276 390 346 362 346 322 L346 286 Z"',
    '          fill="url(#pcwBaseDark)" stroke="#1e293b" stroke-width="1.8" />',
    '    <ellipse cx="190" cy="286" rx="156" ry="58" fill="#525866" stroke="#334155" stroke-width="1.6" />',
    '    <!-- Bico inferior esquerdo da mangueira -->',
    '    <g class="hotspot" data-pin="MANGUEIRA" data-info="Bico da mangueira (câmara de ar): recebe a coluna de ar comprimida pela água no tanque.">',
    '      <path d="M124 356 L68 400 C62 405 70 419 80 414 L138 369 Z" fill="#6b7280" stroke="#334155" stroke-width="1.5" />',
    '      <ellipse cx="73" cy="407" rx="7.5" ry="9.5" transform="rotate(-38 73 407)" fill="#111827" stroke="#9ca3af" stroke-width="1.3" />',
    '      <line class="pres-air-flow" id="airFlow" x1="75" y1="406" x2="132" y2="362" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" />',
    '    </g>',
    '  </g>',
    '',
    '  <!-- ================= TAMPA SUPERIOR CINZA-CLARO, TORRE E TERMINAIS ================= -->',
    '  <g id="diaphragmTop">',
    '    <path d="M44 266 L44 294 C44 330 109 356 190 356 C271 356 336 330 336 294 L336 266 Z"',
    '          fill="url(#pcwBodyLight)" stroke="#64748b" stroke-width="1.4" />',
    '    <ellipse cx="190" cy="266" rx="146" ry="52" fill="url(#pcwTopDisk)" stroke="#94a3b8" stroke-width="1.4" />',
    '',
    '    <!-- Marcações coloridas reais de fábrica na tampa -->',
    '    <path d="M78 246 L104 238 L113 245 L87 253 Z" fill="#7e22ce" opacity="0.82" />',
    '    <path d="M122 296 L154 304 L149 313 L117 305 Z" fill="#db2777" opacity="0.88" />',
    '    <rect x="198" y="294" width="14" height="7" rx="2" fill="#15803d" opacity="0.88" />',
    '    <rect x="218" y="292" width="14" height="7" rx="2" fill="#1e293b" opacity="0.88" />',
    '    <!-- Lacre vermelho perto de NA -->',
    '    <ellipse cx="228" cy="256" rx="9" ry="5" fill="#991b1b" opacity="0.9" />',
    '',
    '    <!-- Serigrafia técnica real -->',
    '    <g transform="translate(82 276) rotate(14)" opacity="0.72">',
    '      <text x="0" y="0" font-family="monospace" font-size="9.5" font-weight="800" fill="#334155">12(4)A 250V~</text>',
    '      <text x="0" y="10.5" font-family="monospace" font-size="8.5" font-weight="800" fill="#334155">W11258249</text>',
    '    </g>',
    '',
    '    <!-- Torre cilíndrica central cinza -->',
    '    <path d="M146 164 L146 258 C146 270 216 270 216 258 L216 164 Z"',
    '          fill="url(#pcwBodyLight)" stroke="#64748b" stroke-width="1.4" />',
    '    <ellipse cx="181" cy="164" rx="35" ry="12.5" fill="#94a3b8" stroke="#64748b" stroke-width="1.2" />',
    '',
    '    <!-- Pistão branco + resina vermelha + parafuso recartilhado de calibração -->',
    '    <g class="hotspot" data-pin="CALIBRAÇÃO" data-info="Parafuso central de calibração: ajusta a tensão da mola sobre o diafragma (não alterar em campo).">',
    '      <path d="M154 142 L154 164 C154 173 208 173 208 164 L208 142 Z" fill="url(#pcwWhitePlastic)" stroke="#94a3b8" stroke-width="1.2" />',
    '      <ellipse cx="181" cy="142" rx="27" ry="9.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2" />',
    '      <circle cx="181" cy="139" r="7" fill="#991b1b" />',
    '      <rect x="176.5" y="120" width="9" height="19" rx="2" fill="#94a3b8" stroke="#334155" stroke-width="1.1" />',
    '      <ellipse cx="181" cy="119" rx="7" ry="4.5" fill="#cbd5e1" stroke="#334155" stroke-width="1.2" />',
    '    </g>',
    '',
    '    <!-- Came excêntrico branco lateral (fiel à foto) -->',
    '    <g id="camPlate">',
    '      <path d="M214 78 C222 72 233 78 233 92 L233 102 L246 78 C254 72 262 80 262 96 L262 200 C262 214 247 218 243 206 L243 174 L214 162 Z"',
    '            fill="url(#pcwWhitePlastic)" stroke="#94a3b8" stroke-width="1.4" />',
    '    </g>',
    '',
    '    <!-- ================= 3 TERMINAIS FASTON DE LATÃO (C / NF / NA) ================= -->',
    '    <!-- Terminal C (Comum) -->',
    '    <g class="hotspot" data-pin="C (COMUM)" data-info="Terminal C (Comum): recebe alimentação da rede (CN6-2) e comuta entre NF (válvula) quando vazio e NA (CN6-3) quando atinge o nível.">',
    '      <rect x="106" y="214" width="24" height="36" rx="2" fill="url(#pcwBrassFaston)" stroke="#713f12" stroke-width="1.3" />',
    '      <circle cx="118" cy="226" r="3.2" fill="#f8fafc" />',
    '      <rect x="102" y="247" width="32" height="6" rx="1.5" fill="#475569" />',
    '      <rect x="97" y="190" width="42" height="19" rx="5" fill="#0f172a" stroke="#facc15" stroke-width="1.1" />',
    '      <text x="118" y="204" text-anchor="middle" fill="#facc15" class="pin-tag">C</text>',
    '    </g>',
    '',
    '    <!-- Terminal NF (Normalmente Fechado -> Válvula) -->',
    '    <g class="hotspot" data-pin="NF (VÁLVULA)" data-info="Terminal NF (Normalmente Fechado): fechado com C enquanto a lavadora está vazia, liberando alimentação para a válvula de entrada.">',
    '      <rect x="156" y="254" width="24" height="40" rx="2" fill="url(#pcwBrassFaston)" stroke="#713f12" stroke-width="1.3" />',
    '      <circle cx="168" cy="267" r="3.2" fill="#f8fafc" />',
    '      <rect x="152" y="290" width="32" height="7" rx="1.5" fill="#475569" />',
    '      <rect x="147" y="301" width="42" height="19" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.1" />',
    '      <text x="168" y="315" text-anchor="middle" fill="#38bdf8" class="pin-tag">NF</text>',
    '    </g>',
    '',
    '    <!-- Terminal NA (Normalmente Aberto -> CN6-3 Placa) -->',
    '    <g class="hotspot" data-pin="NA (CN6-3)" data-info="Terminal NA (Normalmente Aberto): fecha contato com C ao atingir o nível selecionado, enviando retorno ao pino 3 de CN6 da placa CWH12.">',
    '      <rect x="240" y="250" width="24" height="40" rx="2" fill="url(#pcwBrassFaston)" stroke="#713f12" stroke-width="1.3" />',
    '      <circle cx="252" cy="263" r="3.2" fill="#f8fafc" />',
    '      <rect x="236" y="286" width="32" height="7" rx="1.5" fill="#475569" />',
    '      <rect x="231" y="297" width="42" height="19" rx="5" fill="#0f172a" stroke="#4ade80" stroke-width="1.1" />',
    '      <text x="252" y="311" text-anchor="middle" fill="#4ade80" class="pin-tag">NA</text>',
    '    </g>',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'pres-cwh12-modulo-style';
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

  function montarPressostatoSVG(opts) {
    opts = opts || {};
    garantirEstilos();

    var wrap = createSvgEl('g', { 'class': 'pres-cwh12-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'pres-cwh12-svg',
      x: 0,
      y: 0,
      width: opts.width || 168,
      height: opts.height || 150,
      viewBox: '0 0 480 430',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var airFlow = innerSvg.querySelector('#airFlow');
    var camPlate = innerSvg.querySelector('#camPlate');
    var shaftWhite = innerSvg.querySelector('#shaftWhite');
    var diaphragmTop = innerSvg.querySelector('#diaphragmTop');

    var hotspots = innerSvg.querySelectorAll('.hotspot');
    for (var i = 0; i < hotspots.length; i++) (function (el) {
      el.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        e.stopPropagation();
        var pin = el.getAttribute('data-pin');
        var info = el.getAttribute('data-info');
        if (typeof opts.onHotspotClick === 'function') {
          opts.onHotspotClick(pin, info, e);
        }
      });
    })(hotspots[i]);

    function syncEstado(st, props) {
      st = st || {};
      props = props || {};
      var idx = typeof props.nivelSel === 'number' ? (props.nivelSel % LEVELS.length) : 2;
      var lv = LEVELS[idx] || LEVELS[2];
      var press = st.cheio ? 1 : (st.nivel || 0);
      if (airFlow) airFlow.classList.toggle('on', press > 0.05);
      // Usa atributo SVG transform (sem CSS transition de transform) para evitar desvio de pivô em WebView/Chrome
      if (shaftWhite) shaftWhite.setAttribute('transform', 'rotate(' + lv.angle + ' 315 145)');
      if (camPlate) camPlate.setAttribute('transform', 'translate(0 ' + lv.camY + ')');
      if (diaphragmTop) diaphragmTop.setAttribute('transform', 'translate(0 ' + (-(press * 4)).toFixed(2) + ')');
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.PressostatoCWH12Modulo = {
    LEVELS: LEVELS,
    montarPressostatoSVG: montarPressostatoSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
