/* =============================================================================
   padrao-enel-ce-modulos.js — Módulos Isolados Fotorrealistas
   Padrão de Entrada Monofásico 220 V — Enel Distribuição Ceará
   Norma: CNC/ONC-OMBR-MAT-18-0124-EDCE + Anexos (Desenhos 001.06 / 001.07)
   Componentes:
   1. PontaleteEnelModulo  (pontalete_enel) — Pontalete Tipo J + Bengala + Roldana (H >= 5,50m)
   2. MedidorEnelModulo    (medidor_enel)   — Caixa Policarbonato Enel CE + Medidor Digital kWh
   3. HasteTerraModulo     (haste_terra)    — Haste Aço Cobreado 1,50m + Caixa de Inspeção 200mm
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function createSvgEl(tag, attrs) {
    var e = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  /* -------------------------------------------------------------------------
     1. PONTALETE COM ARMAÇÃO DE ESTRIBO + ROLDANA + ELETRODUTO PVC + CURVA 180° (20 cm ACIMA)
     Fiel à norma Enel CE: os cabos da rede são ancorados na ROLDANA (estribo),
     fazem pingadeira e sobem os 20 cm para entrar por baixo da curva de 180°!
     viewBox="0 0 220 270" -> exibido em GEO w: 154, h: 189 (escala exata 0.7)
     Bornes em GEO:
       F_in:  (24, 88)   N_in:  (24, 98)    (chegam na Roldana/Armação de Estribo!)
       F_out: (76, 181)  N_out: (84, 181)   (saem na base do Eletroduto PVC 20mm)
     ------------------------------------------------------------------------- */
  var PONTALETE_SVG = [
    '<defs>',
    '  <linearGradient id="pntGalv" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#64748b" />',
    '    <stop offset="35%" stop-color="#f1f5f9" />',
    '    <stop offset="70%" stop-color="#94a3b8" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '  <linearGradient id="pntPvc" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#1e293b" />',
    '    <stop offset="35%" stop-color="#64748b" />',
    '    <stop offset="75%" stop-color="#334155" />',
    '    <stop offset="100%" stop-color="#0f172a" />',
    '  </linearGradient>',
    '  <linearGradient id="pntPorcMarrom" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#d97706" />',
    '    <stop offset="50%" stop-color="#92400e" />',
    '    <stop offset="100%" stop-color="#451a03" />',
    '  </linearGradient>',
    '  <linearGradient id="pntWall" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#475569" />',
    '    <stop offset="100%" stop-color="#1e293b" />',
    '  </linearGradient>',
    '</defs>',

    '<!-- Plaquinha superior com as 3 alturas normativas Enel CE -->',
    '<rect x="4" y="4" width="212" height="22" rx="5" fill="#0f172a" stroke="#f59e0b" stroke-width="1.3" />',
    '<text x="110" y="18" text-anchor="middle" fill="#fde047" font-family="Arial,sans-serif" font-size="7.8" font-weight="900">3,50m PED. • 4,50m VEÍC. • 5,50m RUA</text>',

    '<!-- Platibanda / Muro da fachada -->',
    '<rect x="6" y="188" width="208" height="74" rx="5" fill="url(#pntWall)" stroke="#64748b" stroke-width="1.4" />',
    '<line x1="6" y1="194" x2="214" y2="194" stroke="#94a3b8" stroke-width="1.5" opacity="0.6" />',
    '<text x="42" y="218" text-anchor="middle" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="8.5" font-weight="800">FACHADA</text>',
    '<text x="42" y="230" text-anchor="middle" fill="#94a3b8" font-family="Arial,sans-serif" font-size="7.2" font-weight="700">PLATIBANDA</text>',

    '<!-- Pontalete Metálico Galvanizado (vertical, preso na platibanda) -->',
    '<rect x="52" y="96" width="18" height="106" rx="2" fill="url(#pntGalv)" stroke="#475569" stroke-width="1.3" />',
    '<rect x="49" y="92" width="24" height="6" rx="2" fill="#cbd5e1" stroke="#475569" stroke-width="1.1" />',

    '<!-- Eletroduto PVC 20mm (1/2") ao lado do pontalete + Curva 180° (20 cm ACIMA da roldana!) -->',
    '<path d="M 114 258 L 114 54 C 114 34, 144 34, 144 54 L 144 70" fill="none" stroke="url(#pntPvc)" stroke-width="15" stroke-linecap="butt" />',
    '<path d="M 114 258 L 114 54 C 114 34, 144 34, 144 54 L 144 70" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-opacity="0.45" />',
    '<!-- Boca da curva 180° virada para baixo -->',
    '<rect x="135" y="68" width="18" height="6" rx="2" fill="#0f172a" stroke="#94a3b8" stroke-width="1.1" />',
    '<!-- Abraçadeira prendendo o eletroduto na fachada -->',
    '<rect x="102" y="202" width="24" height="8" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1.2" />',

    '<!-- Fios saindo da ROLDANA, fazendo pingadeira e subindo os 20 cm até entrar por baixo na Curva 180°! -->',
    '<path d="M 46 126 C 68 126, 78 156, 98 148 C 122 138, 138 106, 140 72" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round" />',
    '<path d="M 46 140 C 70 140, 82 166, 102 156 C 128 144, 146 112, 147 72" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" />',

    '<!-- Armação de Estribo + Isolador Roldana Marrom (ancoragem da rede Enel) -->',
    '<rect x="34" y="128" width="44" height="10" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1.2" />',
    '<ellipse cx="44" cy="133" rx="11" ry="13" fill="url(#pntPorcMarrom)" stroke="#451a03" stroke-width="1.4" />',
    '<line x1="33" y1="133" x2="55" y2="133" stroke="#fef3c7" stroke-width="1.5" stroke-opacity="0.55" />',
    '<text x="44" y="160" text-anchor="middle" fill="#fde047" font-family="Arial,sans-serif" font-size="7.5" font-weight="900">ROLDANA</text>',
    '<text x="44" y="170" text-anchor="middle" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="6.8" font-weight="700">(ESTRIBO)</text>',

    '<!-- COTA TÉCNICA DESTACADA: 20 cm entre a Roldana e a Curva 180° -->',
    '<g stroke="#f43f5e" stroke-width="2.2">',
    '  <line x1="170" y1="71" x2="170" y2="133" />',
    '  <line x1="162" y1="71" x2="178" y2="71" />',
    '  <line x1="162" y1="133" x2="178" y2="133" />',
    '</g>',
    '<rect x="174" y="88" width="42" height="28" rx="4" fill="#0f172a" stroke="#f43f5e" stroke-width="1.2" />',
    '<text x="195" y="100" text-anchor="middle" fill="#fde047" font-family="Arial,sans-serif" font-size="9.5" font-weight="900">20 cm</text>',
    '<text x="195" y="111" text-anchor="middle" fill="#fda4af" font-family="Arial,sans-serif" font-size="6.5" font-weight="800">ACIMA</text>',

    '<!-- Rótulo do eletroduto -->',
    '<rect x="132" y="218" width="76" height="28" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="1" />',
    '<text x="170" y="230" text-anchor="middle" fill="#bae6fd" font-family="Arial,sans-serif" font-size="7.2" font-weight="800">PVC 20 mm (1/2")</text>',
    '<text x="170" y="241" text-anchor="middle" fill="#94a3b8" font-family="Arial,sans-serif" font-size="6.5" font-weight="700">CURVA 180°</text>'
  ].join('\n');

  function montarPontaleteSVG(opts) {
    opts = opts || {};
    var wrap = createSvgEl('g', { 'class': 'enel-pontalete-modulo' });
    var inner = createSvgEl('svg', {
      x: 0, y: 0, width: opts.width || 154, height: opts.height || 189,
      viewBox: '0 0 220 270', preserveAspectRatio: 'xMidYMid meet'
    });
    inner.innerHTML = PONTALETE_SVG;
    wrap.appendChild(inner);
    return { group: wrap, svg: inner, syncEstado: function () {} };
  }

  /* -------------------------------------------------------------------------
     2. CAIXA PADRÃO ENEL CE (TAF • 33,7 × 20,2 cm) — 100% FIEL AO HTML ORIGINAL
     Policarbonato transparente, Curvas 90° Esq/Dir, Base Medidor 1Ø, Disjuntor
     DIN 40A clicável, Barramentos Neutro/Terra, Cabos 6 mm² e Portinhola!
     viewBox="0 0 640 500" -> exibido em GEO w: 320, h: 250 (escala exata 0.5)
     Bornes em GEO:
       L_in:   (14.5, 32)   N_in:   (19.0, 32)   (topo Curva 90° Entrada)
       PE:     (196.5, 226)                      (base Borne Terra → Haste 1,5m)
       PE_out: (283.5, 233) N_out:  (287.0, 233) L_out: (291.0, 233) (saída Curva 90° Dir.)
     ------------------------------------------------------------------------- */
  var tafCssInjetado = false;
  function garantirEstilosTaf() {
    if (tafCssInjetado || typeof document === 'undefined') return;
    if (!document.getElementById('enel-taf-styles')) {
      var st = document.createElement('style');
      st.id = 'enel-taf-styles';
      st.textContent = [
        '.enel-medidor-modulo .hotspot { cursor: pointer; transition: filter 0.15s ease; }',
        '.enel-medidor-modulo .hotspot:hover { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.9)); }',
        '.enel-medidor-modulo .pin-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9.5px; font-weight: 800; }',
        '.enel-medidor-modulo .power-flow { stroke-dasharray: 8 8; animation: enelFlowAnim 0.7s linear infinite; opacity: 0; transition: opacity 0.25s ease; }',
        '.enel-medidor-modulo .power-flow.on { opacity: 1; }',
        '@keyframes enelFlowAnim { from { stroke-dashoffset: 16; } to { stroke-dashoffset: 0; } }',
        '.enel-medidor-modulo .taf-door { transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease; transform-origin: 320px 286px; }',
        '.enel-medidor-modulo .taf-door.open { transform: scaleY(0.16) translateY(-18px); opacity: 0.35; }'
      ].join('\n');
      document.head.appendChild(st);
      tafCssInjetado = true;
    }
  }

  var MEDIDOR_SVG = [
    '<defs>',
    '  <linearGradient id="tafBoxBaseGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#e2e8f0" />',
    '    <stop offset="55%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#94a3b8" />',
    '  </linearGradient>',
    '  <linearGradient id="tafPolyCoverGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.46" />',
    '    <stop offset="45%" stop-color="#cbd5e1" stop-opacity="0.28" />',
    '    <stop offset="100%" stop-color="#64748b" stop-opacity="0.42" />',
    '  </linearGradient>',
    '  <linearGradient id="tafPvcPipeGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#94a3b8" />',
    '    <stop offset="40%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '  <linearGradient id="tafBreakerBodyGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="70%" stop-color="#f1f5f9" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '  <filter id="tafBoxShadow" x="-10%" y="-10%" width="120%" height="120%">',
    '    <feDropShadow dx="2" dy="6" stdDeviation="5" flood-color="#020617" flood-opacity="0.45" />',
    '  </filter>',
    '</defs>',

    '<!-- Cotas técnicas discretas (33,7 cm x 20,2 cm) -->',
    '<g stroke="#94a3b8" stroke-width="1" fill="#cbd5e1" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">',
    '  <line x1="196" y1="22" x2="444" y2="22" />',
    '  <line x1="196" y1="17" x2="196" y2="27" />',
    '  <line x1="444" y1="17" x2="444" y2="27" />',
    '  <text x="320" y="17" text-anchor="middle" stroke="none">20,2 cm (TAF ENEL CE)</text>',
    '  <line x1="176" y1="36" x2="176" y2="452" />',
    '  <line x1="171" y1="36" x2="181" y2="36" />',
    '  <line x1="171" y1="452" x2="181" y2="452" />',
    '  <text x="168" y="245" text-anchor="middle" transform="rotate(-90 168 245)" stroke="none">33,7 cm</text>',
    '</g>',

    '<!-- CURVA DE 90° LATERAL ESQUERDA (ENTRADA REDE ENEL) -->',
    '<g class="hotspot" data-pin="CURVA_ESQ">',
    '  <path d="M 48 64 L 48 250 Q 48 310 108 310 L 196 310 L 196 340 L 104 340 Q 18 340 18 254 L 18 64 Z" fill="url(#tafPvcPipeGrad)" stroke="#334155" stroke-width="1.6" />',
    '  <rect x="184" y="304" width="14" height="42" rx="3" fill="#475569" stroke="#1e293b" stroke-width="1.3" />',
    '  <path d="M 29 64 L 29 252 Q 29 321 104 321 L 196 321" fill="none" stroke="#dc2626" stroke-width="4" />',
    '  <path d="M 38 64 L 38 252 Q 38 330 104 330 L 196 330" fill="none" stroke="#2563eb" stroke-width="4" />',
    '  <rect x="14" y="352" width="144" height="28" rx="5" fill="#0f172a" opacity="0.92" />',
    '  <text x="86" y="364" text-anchor="middle" fill="#38bdf8" class="pin-tag">CURVA 90° ENTRADA</text>',
    '  <text x="86" y="375" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="8.2">REDE ENEL (F + N 6mm²)</text>',
    '</g>',

    '<!-- CURVA DE 90° LATERAL DIREITA (SAÍDA QUADRO INTERNO) -->',
    '<g class="hotspot" data-pin="CURVA_DIR">',
    '  <path d="M 444 310 L 532 310 Q 592 310 592 370 L 592 466 L 562 466 L 562 374 Q 562 340 528 340 L 444 340 Z" fill="url(#tafPvcPipeGrad)" stroke="#334155" stroke-width="1.6" />',
    '  <rect x="442" y="304" width="14" height="42" rx="3" fill="#475569" stroke="#1e293b" stroke-width="1.3" />',
    '  <path d="M 444 318 L 530 318 Q 582 318 582 370 L 582 466" fill="none" stroke="#dc2626" stroke-width="3.6" />',
    '  <path d="M 444 326 L 528 326 Q 574 326 574 370 L 574 466" fill="none" stroke="#2563eb" stroke-width="3.6" />',
    '  <path d="M 444 334 L 526 334 Q 567 334 567 370 L 567 466" fill="none" stroke="#16a34a" stroke-width="3.6" />',
    '  <rect x="468" y="268" width="156" height="28" rx="5" fill="#0f172a" opacity="0.92" />',
    '  <text x="546" y="280" text-anchor="middle" fill="#4ade80" class="pin-tag">CURVA 90° SAÍDA</text>',
    '  <text x="546" y="291" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="8.2">CARGA (F + N + T 6mm²)</text>',
    '</g>',

    '<!-- CORPO DA CAIXA PADRÃO ENEL CE (TAF 33,7 x 20,2 cm) -->',
    '<g filter="url(#tafBoxShadow)">',
    '  <path d="M 308 36 L 314 26 L 326 26 L 332 36 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.2" />',
    '  <path d="M 308 452 L 314 462 L 326 462 L 332 452 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.2" />',
    '  <rect x="196" y="36" width="248" height="416" rx="18" fill="url(#tafBoxBaseGrad)" stroke="#475569" stroke-width="2" />',
    '  <rect x="206" y="46" width="228" height="396" rx="13" fill="#cbd5e1" stroke="#64748b" stroke-width="1.2" />',

    '  <!-- Compartimento Superior do Medidor kWh -->',
    '  <g>',
    '    <rect x="234" y="64" width="172" height="148" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.4" />',
    '    <g stroke="#64748b" stroke-width="1.2" fill="#94a3b8">',
    '      <circle cx="332" cy="96" r="5" /><line x1="322" y1="96" x2="342" y2="96" /><line x1="332" y1="86" x2="332" y2="106" />',
    '      <circle cx="304" cy="122" r="5" /><line x1="294" y1="122" x2="314" y2="122" /><line x1="304" y1="112" x2="304" y2="132" />',
    '      <circle cx="304" cy="96" r="4.5" fill="#cbd5e1" /><circle cx="332" cy="122" r="4.5" fill="#cbd5e1" />',
    '    </g>',
    '    <!-- Visor LCD digital discreto integrado na base do medidor -->',
    '    <rect id="medLcdBg" x="248" y="132" width="144" height="38" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.2" />',
    '    <text id="medKwhTxt" x="320" y="149" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="900" fill="#64748b">0000.00 kWh</text>',
    '    <text id="medVoltTxt" x="320" y="164" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="#475569">0 V • 0.0 A • 0 W</text>',
    '    <!-- Bloco de bornes inferior do medidor -->',
    '    <rect x="262" y="176" width="116" height="26" rx="4" fill="#334155" stroke="#1e293b" stroke-width="1.2" />',
    '    <rect x="272" y="182" width="16" height="14" rx="2" fill="#facc15" />',
    '    <rect x="296" y="182" width="16" height="14" rx="2" fill="#facc15" />',
    '    <rect x="328" y="182" width="16" height="14" rx="2" fill="#facc15" />',
    '    <rect x="352" y="182" width="16" height="14" rx="2" fill="#facc15" />',
    '  </g>',

    '  <!-- Barramentos inferiores de Neutro (Azul) e Terra (Verde) -->',
    '  <g transform="translate(220 356)">',
    '    <rect x="0" y="0" width="38" height="20" rx="3" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1.2" />',
    '    <circle cx="11" cy="10" r="3.5" fill="#cbd5e1" /><circle cx="27" cy="10" r="3.5" fill="#cbd5e1" />',
    '    <text x="19" y="31" text-anchor="middle" font-family="monospace" font-size="8" font-weight="800" fill="#1e3a8a">NEUTRO</text>',
    '  </g>',
    '  <g transform="translate(382 356)">',
    '    <rect x="0" y="0" width="38" height="20" rx="3" fill="#15803d" stroke="#14532d" stroke-width="1.2" />',
    '    <circle cx="11" cy="10" r="3.5" fill="#facc15" /><circle cx="27" cy="10" r="3.5" fill="#facc15" />',
    '    <text x="19" y="31" text-anchor="middle" font-family="monospace" font-size="8" font-weight="800" fill="#14532d">TERRA</text>',
    '  </g>',

    '  <!-- Trilho DIN metálico 35 mm -->',
    '  <g>',
    '    <rect x="256" y="328" width="128" height="32" rx="3" fill="#94a3b8" stroke="#475569" stroke-width="1.3" />',
    '    <rect x="262" y="334" width="116" height="20" rx="2" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />',
    '  </g>',

    '  <!-- CABOS DE 6 MM² INTERNOS (FASE, NEUTRO E TERRA) -->',
    '  <g>',
    '    <path d="M 196 321 L 214 321 L 214 222 L 280 222 L 280 196" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '    <path d="M 304 196 L 304 268 L 320 268 L 320 294" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '    <path d="M 320 394 L 320 412 L 428 412 L 428 318 L 444 318" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '    <path id="tafFlowPhaseIn" class="power-flow" d="M 196 321 L 214 321 L 214 222 L 280 222 L 280 196 M 304 196 L 304 268 L 320 268 L 320 294" fill="none" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round" />',
    '    <path id="tafFlowPhaseOut" class="power-flow" d="M 320 394 L 320 412 L 428 412 L 428 318 L 444 318" fill="none" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round" />',
    '    <path d="M 196 330 L 224 330 L 224 234 L 336 234 L 336 196" fill="none" stroke="#2563eb" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '    <path d="M 360 196 L 360 246 L 232 246 L 232 366 L 247 366 M 247 366 L 247 422 L 436 422 L 436 326 L 444 326" fill="none" stroke="#2563eb" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '    <path id="tafFlowNeutral" class="power-flow" d="M 196 330 L 224 330 L 224 234 L 336 234 L 336 196 M 360 196 L 360 246 L 232 246 L 232 366 L 247 366 L 247 422 L 436 422 L 436 326 L 444 326" fill="none" stroke="#bae6fd" stroke-width="2.2" stroke-linecap="round" />',
    '    <path d="M 393 452 L 393 366 L 409 366 L 409 430 L 441 430 L 441 334 L 444 334" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />',
    '  </g>',

    '  <!-- DISJUNTOR MONOPOLAR DIN 40A (CURVA C) — CLICÁVEL -->',
    '  <g id="tafBreaker40A" class="hotspot" data-pin="DJ_40A">',
    '    <rect x="294" y="294" width="52" height="100" rx="5" fill="url(#tafBreakerBodyGrad)" stroke="#334155" stroke-width="1.6" />',
    '    <rect x="308" y="296" width="24" height="12" rx="2" fill="#94a3b8" stroke="#475569" stroke-width="1" />',
    '    <circle cx="320" cy="302" r="4" fill="#334155" />',
    '    <rect x="308" y="380" width="24" height="12" rx="2" fill="#94a3b8" stroke="#475569" stroke-width="1" />',
    '    <circle cx="320" cy="386" r="4" fill="#334155" />',
    '    <rect x="298" y="314" width="44" height="60" rx="3" fill="#ffffff" stroke="#94a3b8" stroke-width="1.1" />',
    '    <text x="320" y="325" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.5" font-weight="800" fill="#0f172a">C40</text>',
    '    <text x="320" y="334" text-anchor="middle" font-family="monospace" font-size="7" font-weight="700" fill="#475569">40A 220V~</text>',
    '    <rect id="tafBreakerFlag" x="311" y="338" width="18" height="6" rx="1.5" fill="#22c55e" stroke="#1e293b" stroke-width="0.8" />',
    '    <rect id="tafBreakerToggle" x="307" y="352" width="26" height="14" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1.2" />',
    '    <text id="tafBreakerStateTxt" x="320" y="362" text-anchor="middle" font-family="monospace" font-size="7.5" font-weight="800" fill="#f8fafc">OFF</text>',
    '  </g>',
    '</g>',

    '<!-- TAMPA FRONTAL EM POLICARBONATO TRANSPARENTE -->',
    '<g>',
    '  <rect x="196" y="36" width="248" height="416" rx="18" fill="url(#tafPolyCoverGrad)" stroke="#64748b" stroke-width="2.2" pointer-events="none" />',
    '  <rect x="234" y="64" width="172" height="148" rx="6" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.75" pointer-events="none" />',
    '  <rect x="288" y="228" width="64" height="28" rx="4" fill="#ffffff" fill-opacity="0.22" stroke="#64748b" stroke-width="1.4" pointer-events="none" />',
    '  <!-- Selo azul Enel CE + QR Code -->',
    '  <g transform="translate(212 372)" pointer-events="none">',
    '    <rect x="0" y="0" width="66" height="30" rx="4" fill="#1e3a8a" stroke="#1d4ed8" stroke-width="1" />',
    '    <rect x="4" y="4" width="22" height="22" rx="2" fill="#ffffff" />',
    '    <g fill="#0f172a"><rect x="6" y="6" width="6" height="6" /><rect x="18" y="6" width="6" height="6" /><rect x="6" y="18" width="6" height="6" /><rect x="14" y="14" width="4" height="4" /><rect x="19" y="19" width="4" height="4" /></g>',
    '    <circle cx="46" cy="12" r="6" fill="none" stroke="#38bdf8" stroke-width="2" />',
    '    <text x="46" y="25" text-anchor="middle" font-family="Arial, sans-serif" font-size="6.5" font-weight="800" fill="#ffffff">ENEL CE</text>',
    '  </g>',
    '  <!-- Selo vermelho TAF -->',
    '  <g transform="translate(214 408)" pointer-events="none">',
    '    <rect x="0" y="0" width="24" height="28" rx="3" fill="#dc2626" />',
    '    <text x="12" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-size="7.5" font-weight="800" fill="#ffffff">TAF</text>',
    '  </g>',
    '  <!-- PORTINHOLA INFERIOR ARTICULADA DO DISJUNTOR + LACRE -->',
    '  <g id="tafAccessDoor" class="hotspot taf-door open" data-pin="PORTINHOLA">',
    '    <rect x="274" y="286" width="92" height="114" rx="6" fill="#e2e8f0" fill-opacity="0.48" stroke="#475569" stroke-width="1.8" />',
    '    <rect x="282" y="294" width="76" height="96" rx="4" fill="#ffffff" fill-opacity="0.18" stroke="#94a3b8" stroke-width="1.1" />',
    '    <rect x="288" y="281" width="16" height="9" rx="2" fill="#64748b" stroke="#334155" stroke-width="1.1" />',
    '    <rect x="336" y="281" width="16" height="9" rx="2" fill="#64748b" stroke="#334155" stroke-width="1.1" />',
    '    <path d="M 308 400 L 332 400 L 336 436 L 304 436 Z" fill="#cbd5e1" stroke="#475569" stroke-width="1.4" />',
    '    <circle cx="320" cy="422" r="6" fill="#475569" stroke="#1e293b" stroke-width="1.2" />',
    '    <circle cx="320" cy="422" r="2.8" fill="#f8fafc" />',
    '  </g>',
    '</g>',

    '<!-- Legenda técnica inferior -->',
    '<text x="320" y="488" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="#cbd5e1" font-weight="700">',
    '  <tspan id="medPotTxt" fill="#38bdf8">CAIXA ENEL CE • ALTURA 1,40–1,50m • CLIQUE NO DJ 40A</tspan>',
    '</text>'
  ].join('\n');

  function montarMedidorSVG(opts) {
    opts = opts || {};
    garantirEstilosTaf();
    var wrap = createSvgEl('g', { 'class': 'enel-medidor-modulo' });
    var inner = createSvgEl('svg', {
      x: 0, y: 0, width: opts.width || 320, height: opts.height || 250,
      viewBox: '0 0 640 500', preserveAspectRatio: 'xMidYMid meet'
    });
    inner.innerHTML = MEDIDOR_SVG;

    var lcdBg = inner.querySelector('#medLcdBg');
    var kwhTxt = inner.querySelector('#medKwhTxt');
    var voltTxt = inner.querySelector('#medVoltTxt');
    var potTxt = inner.querySelector('#medPotTxt');
    var brkEl = inner.querySelector('#tafBreaker40A');
    var brkFlag = inner.querySelector('#tafBreakerFlag');
    var brkToggle = inner.querySelector('#tafBreakerToggle');
    var brkTxt = inner.querySelector('#tafBreakerStateTxt');
    var doorEl = inner.querySelector('#tafAccessDoor');
    var fIn = inner.querySelector('#tafFlowPhaseIn');
    var fOut = inner.querySelector('#tafFlowPhaseOut');
    var fNeu = inner.querySelector('#tafFlowNeutral');

    if (brkEl) {
      brkEl.addEventListener('click', function (ev) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        ev.stopPropagation();
        if (typeof opts.onToggleBreaker === 'function') opts.onToggleBreaker(ev);
      });
    }
    if (doorEl) {
      doorEl.addEventListener('click', function (ev) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        ev.stopPropagation();
        if (typeof opts.onToggleDoor === 'function') opts.onToggleDoor(ev);
      });
    }

    function syncEstado(st) {
      st = st || {};
      var v = Math.round(st.v || 0);
      var i = Math.abs(st.i || 0);
      var p = Math.round(st.p || 0);
      var kwh = st.kwh || 0;
      var alim = !!st.alimentado;
      var djOn = !!st.djLigado;
      var portaAb = st.portaAberta !== false;

      if (doorEl) doorEl.classList.toggle('open', portaAb);
      if (brkFlag) brkFlag.setAttribute('fill', djOn ? '#ef4444' : '#22c55e');
      if (brkToggle) brkToggle.setAttribute('y', djOn ? '346' : '354');
      if (brkTxt) {
        brkTxt.setAttribute('y', djOn ? '356' : '364');
        brkTxt.textContent = djOn ? 'ON' : 'OFF';
      }
      if (fIn) fIn.classList.toggle('on', alim);
      if (fNeu) fNeu.classList.toggle('on', alim);
      if (fOut) fOut.classList.toggle('on', alim && djOn);

      if (lcdBg) lcdBg.setAttribute('fill', alim ? '#064e3b' : '#0f172a');
      if (kwhTxt) {
        var sK = kwh.toFixed(2);
        while (sK.length < 7) sK = '0' + sK;
        kwhTxt.textContent = sK + ' kWh';
        kwhTxt.setAttribute('fill', alim ? '#6ee7b7' : '#64748b');
      }
      if (voltTxt) {
        voltTxt.textContent = alim ? (v + 'V • ' + i.toFixed(1) + 'A • ' + p + 'W') : '0 V • 0.0 A • 0 W';
        voltTxt.setAttribute('fill', alim ? (p > 0 ? '#fde047' : '#a7f3d0') : '#475569');
      }
      if (potTxt) {
        if (alim && djOn) {
          potTxt.textContent = '220V ATIVO • DJ 40A ON • ' + p + ' W (CABOS 6mm²)';
          potTxt.setAttribute('fill', '#4ade80');
        } else if (alim && !djOn) {
          potTxt.textContent = '220V NA ENTRADA • CLIQUE NO DISJUNTOR 40A PARA LIGAR';
          potTxt.setAttribute('fill', '#fbbf24');
        } else {
          potTxt.textContent = 'CAIXA TAF ENEL CE • ALTURA 1,40–1,50 m • DJ 40A + 6mm²';
          potTxt.setAttribute('fill', '#38bdf8');
        }
      }
    }

    wrap.appendChild(inner);
    return { group: wrap, svg: inner, syncEstado: syncEstado };
  }

  /* -------------------------------------------------------------------------
     3. HASTE DE ATERRAMENTO COBREADA (1,50 m) + CAIXA DE INSPEÇÃO (200 mm)
     viewBox="0 0 180 200" -> exibido em GEO w: 126, h: 140 (escala 0.7)
     Borne em GEO:
       PE: (63, 28)
     ------------------------------------------------------------------------- */
  var HASTE_SVG = [
    '<defs>',
    '  <linearGradient id="hstCopper" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#9a3412" />',
    '    <stop offset="40%" stop-color="#fb923c" />',
    '    <stop offset="75%" stop-color="#ea580c" />',
    '    <stop offset="100%" stop-color="#7c2d12" />',
    '  </linearGradient>',
    '  <linearGradient id="hstSoil" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#57534e" />',
    '    <stop offset="30%" stop-color="#44403c" />',
    '    <stop offset="100%" stop-color="#292524" />',
    '  </linearGradient>',
    '</defs>',
    '<!-- Solo / Calçada -->',
    '<rect x="8" y="66" width="164" height="126" rx="8" fill="url(#hstSoil)" stroke="#78716c" stroke-width="1.6" />',
    '<line x1="8" y1="66" x2="172" y2="66" stroke="#a8a29e" stroke-width="3" />',
    '<!-- Caixa de Inspeção 200mm (PVC / Concreto com tampa) -->',
    '<rect x="44" y="42" width="92" height="64" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="2" />',
    '<rect x="38" y="38" width="104" height="8" rx="3" fill="#475569" stroke="#cbd5e1" stroke-width="1.2" />',
    '<text x="90" y="58" text-anchor="middle" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="7.5" font-weight="800">CAIXA INSPEÇÃO 200mm</text>',
    '<!-- Haste de aço cobreado 1,50m cravada no solo -->',
    '<polygon points="84,64 96,64 96,174 90,186 84,174" fill="url(#hstCopper)" stroke="#431407" stroke-width="1.4" />',
    '<!-- Grampo/Conector GTDU de bronze -->',
    '<rect x="78" y="70" width="24" height="14" rx="3" fill="#f59e0b" stroke="#78350f" stroke-width="1.4" />',
    '<circle cx="90" cy="77" r="3" fill="#451a03" />',
    '<!-- Símbolo de terra -->',
    '<g stroke="#22c55e" stroke-width="2.2" stroke-linecap="round">',
    '  <line x1="26" y1="126" x2="26" y2="146" />',
    '  <line x1="16" y1="146" x2="36" y2="146" />',
    '  <line x1="20" y1="152" x2="32" y2="152" />',
    '  <line x1="23" y1="158" x2="29" y2="158" />',
    '</g>',
    '<!-- Etiqueta status -->',
    '<rect id="hstBadge" x="14" y="162" width="152" height="24" rx="5" fill="#0f172a" stroke="#22c55e" stroke-width="1.2" />',
    '<text id="hstTxt" x="90" y="177" text-anchor="middle" fill="#86efac" font-family="Arial,sans-serif" font-size="8.2" font-weight="900">HASTE COBREADA 1,50 m</text>'
  ].join('\n');

  function montarHasteSVG(opts) {
    opts = opts || {};
    var wrap = createSvgEl('g', { 'class': 'enel-haste-modulo' });
    var inner = createSvgEl('svg', {
      x: 0, y: 0, width: opts.width || 126, height: opts.height || 140,
      viewBox: '0 0 180 200', preserveAspectRatio: 'xMidYMid meet'
    });
    inner.innerHTML = HASTE_SVG;
    var badge = inner.querySelector('#hstBadge');
    var txt = inner.querySelector('#hstTxt');

    function syncEstado(st) {
      st = st || {};
      var ok = !!st.conectada;
      if (badge) badge.setAttribute('stroke', ok ? '#22c55e' : '#f59e0b');
      if (txt) {
        txt.textContent = ok ? '✓ ATERRADA • 1,50 m (OK)' : 'HASTE 1,50 m (LIGAR PE)';
        txt.setAttribute('fill', ok ? '#86efac' : '#fde047');
      }
    }

    wrap.appendChild(inner);
    return { group: wrap, svg: inner, syncEstado: syncEstado };
  }

  root.PadraoEnelCEModulos = {
    montarPontaleteSVG: montarPontaleteSVG,
    montarMedidorSVG: montarMedidorSVG,
    montarHasteSVG: montarHasteSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
