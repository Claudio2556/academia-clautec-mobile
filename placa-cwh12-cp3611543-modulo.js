/* =============================================================================
   placa-cwh12-cp3611543-modulo.js — Módulo Isolado Fotorrealista
   Placa Controladora Conjugada com Interface — Consul CWH12AB V2
   (CP 3611543 / W11366400)
   Reproduz fielmente a foto original da placa: caixa plástica injetada cinza
   com degrau esquerdo, nervuras inferiores, orelhas de fixação e travas;
   resina epóxi âmbar-oliva translúcida com reflexo vítreo; dissipador de
   alumínio jateado com 2 TRIACs TO-220; capacitores eletrolíticos com topo
   metálico em K; resistor verde-menta de potência com faixas; 2 varistores
   azuis; chicote CN2 (1 vermelho + 3 pretos) com fita preta; placa interface
   verde CT-30.282-B com chaves táteis metálicas e LEDs SMD; conectores 3D
   creme CN5 (4 vias), CN6 (3 vias) e CN7 (2 vias).
   CSS 100% escopado em .cwh12-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.cwh12-modulo .cwh12-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.cwh12-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.cwh12-modulo .hotspot:hover { filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.92)); }',
    '.cwh12-modulo .cwh-led { transition: fill 0.16s ease, filter 0.16s ease; }'
  ].join('\n');

  // SVG fotorrealista (viewBox="0 0 680 560") mantendo alinhamento exato dos
  // conectores CN5 (x=292..408, y=388..424), CN6 (x=420..504, y=388..424) e
  // CN7 (x=512..556, y=388..424) para encaixe perfeito dos 9 bornes da bancada.
  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <!-- Sombras suaves -->',
    '  <filter id="cwhDropShadow" x="-12%" y="-12%" width="128%" height="128%">',
    '    <feDropShadow dx="3" dy="8" stdDeviation="6" flood-color="#020617" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="cwhPartShadow" x="-20%" y="-20%" width="145%" height="145%">',
    '    <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#1c1917" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="cwhLedGlow" x="-120%" y="-120%" width="340%" height="340%">',
    '    <feGaussianBlur stdDeviation="4.5" result="b" />',
    '    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '',
    '  <!-- Plástico injetado cinza-claro da carcaça -->',
    '  <linearGradient id="caseGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#f1f5f9" />',
    '    <stop offset="35%" stop-color="#e2e8f0" />',
    '    <stop offset="75%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#94a3b8" />',
    '  </linearGradient>',
    '  <linearGradient id="caseWallGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#94a3b8" />',
    '    <stop offset="40%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </linearGradient>',
    '  <linearGradient id="caseCavityGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#64748b" />',
    '    <stop offset="50%" stop-color="#94a3b8" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '',
    '  <!-- Resina epóxi âmbar-oliva translúcida realista -->',
    '  <linearGradient id="resinGrad" x1="0.1" y1="0" x2="0.9" y2="1">',
    '    <stop offset="0%" stop-color="#9ca33a" />',
    '    <stop offset="28%" stop-color="#b5b94c" />',
    '    <stop offset="62%" stop-color="#9a9b35" />',
    '    <stop offset="100%" stop-color="#767420" />',
    '  </linearGradient>',
    '  <radialGradient id="resinSheen" cx="38%" cy="28%" r="65%">',
    '    <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.34" />',
    '    <stop offset="45%" stop-color="#d9f99d" stop-opacity="0.08" />',
    '    <stop offset="100%" stop-color="#422006" stop-opacity="0.28" />',
    '  </radialGradient>',
    '',
    '  <!-- Dissipador alumínio jateado 3D -->',
    '  <linearGradient id="aluGrad" x1="0" y1="0" x2="0.15" y2="1">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="12%" stop-color="#dbe3ec" />',
    '    <stop offset="48%" stop-color="#cbd5e1" />',
    '    <stop offset="86%" stop-color="#9aa7b8" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </linearGradient>',
    '  <pattern id="aluGrain" width="6" height="6" patternUnits="userSpaceOnUse">',
    '    <rect width="6" height="6" fill="none" />',
    '    <circle cx="1.5" cy="1.5" r="0.6" fill="#ffffff" opacity="0.22" />',
    '    <circle cx="4.5" cy="3.5" r="0.5" fill="#475569" opacity="0.14" />',
    '    <circle cx="2.5" cy="5.0" r="0.5" fill="#ffffff" opacity="0.15" />',
    '  </pattern>',
    '',
    '  <!-- Capacitor eletrolítico preto + topo prateado -->',
    '  <radialGradient id="capBodyGrad" cx="35%" cy="30%" r="70%">',
    '    <stop offset="0%" stop-color="#334155" />',
    '    <stop offset="55%" stop-color="#0f172a" />',
    '    <stop offset="100%" stop-color="#020617" />',
    '  </radialGradient>',
    '  <radialGradient id="capTopMetal" cx="40%" cy="35%" r="65%">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="55%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </radialGradient>',
    '',
    '  <!-- Varistor azul brilhante -->',
    '  <linearGradient id="varBlueGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#60a5fa" />',
    '    <stop offset="35%" stop-color="#2563eb" />',
    '    <stop offset="100%" stop-color="#1e3a8a" />',
    '  </linearGradient>',
    '',
    '  <!-- Resistor de potência verde-menta -->',
    '  <linearGradient id="resMintGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#a7f3d0" />',
    '    <stop offset="45%" stop-color="#5eead4" />',
    '    <stop offset="100%" stop-color="#0f766e" />',
    '  </linearGradient>',
    '',
    '  <!-- Conectores creme/marfim 3D -->',
    '  <linearGradient id="connCreamGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#faf6ec" />',
    '    <stop offset="60%" stop-color="#ece4d0" />',
    '    <stop offset="100%" stop-color="#cfc3a8" />',
    '  </linearGradient>',
    '  <linearGradient id="pinBrassGrad" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#fef08a" />',
    '    <stop offset="50%" stop-color="#eab308" />',
    '    <stop offset="100%" stop-color="#854d0e" />',
    '  </linearGradient>',
    '',
    '  <!-- PCB verde da interface CT-30.282-B -->',
    '  <linearGradient id="ifGreenGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#22c55e" />',
    '    <stop offset="48%" stop-color="#16a34a" />',
    '    <stop offset="100%" stop-color="#15803d" />',
    '  </linearGradient>',
    '</defs>',
    '',
    '<!-- ================= CARCAÇA PLÁSTICA CINZA REAL (COM DEGRAU ESQUERDO E NERVURAS) ================= -->',
    '<g filter="url(#cwhDropShadow)">',
    '  <!-- Travas plásticas laterais (clips de encaixe) -->',
    '  <rect x="234" y="216" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="200" y="388" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="572" y="218" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="572" y="394" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '',
    '  <!-- Aba inferior direita traseira -->',
    '  <path d="M 484 514 L 548 514 Q 560 514 556 528 L 544 544 Q 538 552 522 552 L 486 552 Q 478 552 478 542 Z"',
    '        fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="518" cy="534" r="6" fill="#475569" opacity="0.6" />',
    '',
    '  <!-- Contorno externo real da caixa com degrau inferior esquerdo -->',
    '  <path d="M 274 120 L 328 120 L 332 98 Q 332 90 342 90 L 368 90 Q 378 90 378 98 L 382 120 L 548 120 Q 574 120 574 146 L 574 494 Q 574 522 546 522 L 404 522 Q 396 522 392 528 L 378 534 Q 368 538 342 538 Q 326 538 320 526 L 314 520 L 254 520 Q 228 520 228 494 L 228 474 Q 228 462 218 456 Q 208 450 208 434 L 208 358 Q 208 340 222 332 L 236 324 Q 244 318 244 304 L 244 146 Q 244 120 274 120 Z"',
    '        fill="url(#caseGrad)" stroke="#94a3b8" stroke-width="2" />',
    '',
    '  <!-- Canaleta interna da parede moldada (profundidade 3D) -->',
    '  <path d="M 276 130 L 326 130 L 330 144 Q 334 156 355 156 Q 376 156 380 144 L 384 130 L 542 130 Q 562 130 562 150 L 562 488 Q 562 508 542 508 L 406 508 Q 396 508 390 494 Q 382 478 356 478 Q 330 478 322 494 L 316 506 L 258 506 Q 240 506 240 488 L 240 468 Q 240 456 230 450 Q 220 444 220 432 L 220 360 Q 220 348 232 341 L 246 333 Q 254 327 254 312 L 254 150 Q 254 130 276 130 Z"',
    '        fill="url(#caseCavityGrad)" stroke="#e2e8f0" stroke-width="2.2" />',
    '',
    '  <!-- Zona superior interna sombreada acima da resina -->',
    '  <rect x="262" y="138" width="292" height="44" rx="4" fill="#64748b" opacity="0.45" />',
    '  <rect x="272" y="144" width="52" height="32" rx="3" fill="#475569" opacity="0.65" />',
    '  <rect x="386" y="142" width="156" height="34" rx="3" fill="#475569" opacity="0.55" />',
    '',
    '  <!-- Zona inferior interna com nervuras estruturais moldadas (igual foto real) -->',
    '  <g>',
    '    <rect x="250" y="446" width="302" height="58" rx="6" fill="#cbd5e1" />',
    '    <rect x="256" y="454" width="38" height="44" rx="3" fill="#334155" />',
    '    <rect x="300" y="454" width="28" height="44" rx="3" fill="#1e293b" />',
    '    <rect x="386" y="454" width="36" height="44" rx="3" fill="#1e293b" />',
    '    <rect x="428" y="454" width="44" height="44" rx="3" fill="#334155" />',
    '    <rect x="478" y="454" width="34" height="44" rx="3" fill="#475569" />',
    '    <rect x="518" y="454" width="28" height="44" rx="3" fill="#64748b" />',
    '    <!-- Nervuras brancas/cinzas entre cavidades -->',
    '    <rect x="294" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="422" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="472" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="512" y="448" width="6" height="54" fill="#e2e8f0" />',
    '  </g>',
    '',
    '  <!-- Orelha / Furo de fixação superior (realista com anel em relevo) -->',
    '  <g>',
    '    <circle cx="355" cy="136" r="18" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="355" cy="136" r="12" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.2" />',
    '    <circle cx="355" cy="136" r="7.5" fill="#1e293b" stroke="#475569" stroke-width="1.2" />',
    '  </g>',
    '',
    '  <!-- Orelha / Furo de fixação inferior -->',
    '  <g>',
    '    <circle cx="355" cy="502" r="20" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="355" cy="502" r="13" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.2" />',
    '    <circle cx="355" cy="502" r="7.5" fill="#1e293b" stroke="#475569" stroke-width="1.2" />',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= RESINA EPÓXI ÂMBAR-OLIVA TRANSLÚCIDA ================= -->',
    '<g>',
    '  <path d="M 264 176 L 552 176 L 552 434 Q 552 442 544 442 L 268 442 Q 258 442 252 448 L 240 448 Q 230 448 230 436 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 L 262 184 Q 262 176 264 176 Z"',
    '        fill="url(#resinGrad)" stroke="#656623" stroke-width="1.5" />',
    '  <!-- Sombra mais escura na borda esquerda (degrau da resina) -->',
    '  <path d="M 264 176 L 298 176 L 298 442 L 240 442 Q 230 442 230 434 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 Z"',
    '        fill="#574e12" opacity="0.28" />',
    '  <!-- Elementos difusos sob a resina (MCU e trilhas internas) -->',
    '  <rect x="424" y="232" width="38" height="38" rx="3" fill="#525216" opacity="0.24" />',
    '  <rect x="330" y="218" width="52" height="16" rx="2" fill="#71711e" opacity="0.18" />',
    '  <!-- Pinos de gravação CN1 sob a resina no canto superior esquerdo -->',
    '  <g fill="#423d0d" opacity="0.55">',
    '    <circle cx="284" cy="196" r="2.2" />',
    '    <circle cx="284" cy="204" r="2.2" />',
    '    <circle cx="284" cy="212" r="2.2" />',
    '    <circle cx="284" cy="220" r="2.2" />',
    '  </g>',
    '  <!-- Brilho vítreo da resina -->',
    '  <path d="M 264 176 L 552 176 L 552 434 Q 552 442 544 442 L 268 442 Q 258 442 252 448 L 240 448 Q 230 448 230 436 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 L 262 184 Q 262 176 264 176 Z"',
    '        fill="url(#resinSheen)" />',
    '  <!-- Reflexo diagonal de luz na resina -->',
    '  <path d="M 272 184 L 408 184 L 382 222 L 272 222 Z" fill="#fefce8" opacity="0.14" />',
    '</g>',
    '',
    '<!-- ================= CONECTOR BRANCO CN2 NA RESINA ================= -->',
    '<g>',
    '  <rect x="406" y="176" width="66" height="18" rx="2.5" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="412" y="180" width="54" height="10" rx="1.5" fill="#e2e8f0" />',
    '  <g fill="#64748b">',
    '    <rect x="417" y="182" width="4" height="6" rx="0.8" />',
    '    <rect x="430" y="182" width="4" height="6" rx="0.8" />',
    '    <rect x="443" y="182" width="4" height="6" rx="0.8" />',
    '    <rect x="456" y="182" width="4" height="6" rx="0.8" />',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= DISSIPADOR DE ALUMÍNIO JATEADO + 2 TRIACS ================= -->',
    '<g filter="url(#cwhPartShadow)">',
    '  <!-- Base escura dos 2 TRIACs TO-220 fixados abaixo do dissipador -->',
    '  <rect x="276" y="340" width="116" height="14" rx="2" fill="#0f172a" stroke="#1e293b" stroke-width="1" />',
    '  <!-- Parafusos/rebites dos TRIACs -->',
    '  <circle cx="302" cy="347" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="1" />',
    '  <circle cx="302" cy="347" r="1.8" fill="#334155" />',
    '  <circle cx="366" cy="347" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="1" />',
    '  <circle cx="366" cy="347" r="1.8" fill="#334155" />',
    '  <!-- Corpo principal do dissipador de alumínio -->',
    '  <rect x="272" y="252" width="124" height="90" rx="4" fill="url(#aluGrad)" stroke="#64748b" stroke-width="1.4" />',
    '  <rect x="272" y="252" width="124" height="90" rx="4" fill="url(#aluGrain)" />',
    '  <!-- Vinco metálico superior e inferior (efeito chapa dobrada 3D) -->',
    '  <rect x="273" y="253" width="122" height="9" rx="2" fill="#ffffff" opacity="0.65" />',
    '  <line x1="273" y1="263" x2="395" y2="263" stroke="#94a3b8" stroke-width="1.2" />',
    '  <line x1="273" y1="333" x2="395" y2="333" stroke="#f8fafc" stroke-width="1.2" opacity="0.7" />',
    '  <line x1="273" y1="335" x2="395" y2="335" stroke="#475569" stroke-width="1.2" />',
    '</g>',
    '',
    '<!-- ================= CAPACITORES ELETROLÍTICOS, INDUTOR, RESISTOR E VARISTORES ================= -->',
    '<g filter="url(#cwhPartShadow)">',
    '  <!-- Par superior direito (cap pequeno prateado + cap maior preto) -->',
    '  <g transform="translate(486, 198)">',
    '    <circle cx="0" cy="0" r="12" fill="url(#capBodyGrad)" stroke="#475569" stroke-width="1" />',
    '    <circle cx="0" cy="0" r="9.5" fill="url(#capTopMetal)" />',
    '    <path d="M -6 -2 L 6 -2 M 0 -6 L 0 6" stroke="#64748b" stroke-width="0.9" />',
    '  </g>',
    '  <g transform="translate(524, 202)">',
    '    <circle cx="0" cy="0" r="18" fill="url(#capBodyGrad)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="12.5" fill="#1e293b" stroke="#475569" stroke-width="0.9" />',
    '    <path d="M -8 -3 Q 0 -10 8 -3" fill="none" stroke="#64748b" stroke-width="1.2" opacity="0.55" />',
    '  </g>',
    '',
    '  <!-- Cap pequeno verde/prata intermediário -->',
    '  <g transform="translate(486, 240)">',
    '    <circle cx="0" cy="0" r="10.5" fill="#14532d" stroke="#22c55e" stroke-width="1" />',
    '    <circle cx="0" cy="0" r="7.5" fill="url(#capTopMetal)" />',
    '    <line x1="-5" y1="0" x2="5" y2="0" stroke="#64748b" stroke-width="0.9" />',
    '  </g>',
    '',
    '  <!-- 3 Capacitores eletrolíticos grandes com topo metálico K-vent (iguais à foto) -->',
    '  <g transform="translate(526, 282)">',
    '    <circle cx="0" cy="0" r="20" fill="url(#capBodyGrad)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="15.5" fill="url(#capTopMetal)" />',
    '    <path d="M -11 0 L 11 0 M -2 -11 L -2 11 M 0 0 L 9 -9 M 0 0 L 9 9" stroke="#475569" stroke-width="1" />',
    '  </g>',
    '  <g transform="translate(482, 312)">',
    '    <circle cx="0" cy="0" r="18" fill="url(#capBodyGrad)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="14" fill="url(#capTopMetal)" />',
    '    <path d="M -10 0 L 10 0 M 0 -10 L 0 10 M 0 0 L 8 -7" stroke="#475569" stroke-width="1" />',
    '  </g>',
    '  <g transform="translate(528, 320)">',
    '    <circle cx="0" cy="0" r="18" fill="url(#capBodyGrad)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="13.5" fill="#0f172a" />',
    '    <circle cx="0" cy="0" r="11" fill="url(#capTopMetal)" opacity="0.88" />',
    '    <path d="M -8 0 L 8 0 M 0 -8 L 0 8" stroke="#475569" stroke-width="1" />',
    '  </g>',
    '',
    '  <!-- Ponte / Indutor redondo preto à esquerda de CN6 -->',
    '  <g transform="translate(432, 368)">',
    '    <circle cx="0" cy="0" r="16" fill="#0f172a" stroke="#475569" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="12.5" fill="#1e293b" />',
    '    <text x="0" y="3" text-anchor="middle" fill="#cbd5e1" font-family="monospace" font-size="6.5" font-weight="700">102</text>',
    '  </g>',
    '',
    '  <!-- Resistor de potência verde-menta com 4 faixas coloridas e terminais metálicos -->',
    '  <g transform="translate(462, 336)">',
    '    <line x1="-10" y1="9" x2="72" y2="9" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" />',
    '    <rect x="0" y="0" width="62" height="18" rx="7" fill="url(#resMintGrad)" stroke="#0f766e" stroke-width="1" />',
    '    <!-- Faixas coloridas do resistor -->',
    '    <rect x="11" y="0.5" width="4.5" height="17" fill="#1e293b" />',
    '    <rect x="21" y="0.5" width="4.5" height="17" fill="#7c2d12" />',
    '    <rect x="31" y="0.5" width="4.5" height="17" fill="#1e293b" />',
    '    <rect x="46" y="0.5" width="4.5" height="17" fill="#d97706" />',
    '    <!-- Reflexo cilíndrico -->',
    '    <rect x="4" y="2.5" width="54" height="3.5" rx="2" fill="#ffffff" opacity="0.38" />',
    '  </g>',
    '',
    '  <!-- Varistor azul 1 (inclinado abaixo do dissipador, acima de CN5) -->',
    '  <g transform="translate(342, 364) rotate(20)">',
    '    <ellipse cx="0" cy="0" rx="11.5" ry="21" fill="url(#varBlueGrad)" stroke="#1e3a8a" stroke-width="1.2" />',
    '    <ellipse cx="-3.5" cy="-5" rx="3.2" ry="9" fill="#93c5fd" opacity="0.45" />',
    '  </g>',
    '',
    '  <!-- Varistor azul 2 (horizontal abaixo do resistor verde, acima de CN6/CN7) -->',
    '  <g transform="translate(510, 368) rotate(8)">',
    '    <ellipse cx="0" cy="0" rx="35" ry="11.5" fill="url(#varBlueGrad)" stroke="#1e3a8a" stroke-width="1.2" />',
    '    <ellipse cx="-8" cy="-3.5" rx="18" ry="3" fill="#93c5fd" opacity="0.45" />',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= CONECTORES INFERIORES CREME 3D INTERATIVOS (CN5, CN6, CN7) ================= -->',
    '<!-- CN5 (4 vias): x=292..408, y=388..424 -->',
    '<g class="hotspot" data-pin="CN5" data-info="CN5 (4 vias): (1) Motor, (2) Motor, (3) Bomba / Atuador, (4) Fase comum cargas.">',
    '  <!-- Aba de trava superior -->',
    '  <rect x="330" y="382" width="40" height="7" rx="1.5" fill="#e8e0cc" stroke="#9c8f73" stroke-width="1" />',
    '  <!-- Corpo principal CN5 -->',
    '  <rect x="292" y="388" width="116" height="36" rx="2.5" fill="url(#connCreamGrad)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <!-- 4 cavidades com pinos metálicos -->',
    '  <rect x="297" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="324" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="351" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="378" y="393" width="24" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="306" y="397" width="5" height="17" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="333" y="397" width="5" height="17" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="360" y="397" width="5" height="17" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="387" y="397" width="5" height="17" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <!-- Etiqueta sutil CN5 -->',
    '  <rect x="336" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="350" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN5</text>',
    '</g>',
    '',
    '<!-- CN6 (3 vias): x=420..504, y=388..424 -->',
    '<g class="hotspot" data-pin="CN6" data-info="CN6 (3 vias): (1) Fase comum válvulas, (2) Entrada da tensão de rede, (3) Leitura pressostato.">',
    '  <rect x="420" y="384" width="84" height="40" rx="2.5" fill="url(#connCreamGrad)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <rect x="425" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="451" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="477" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="434" y="394" width="4.5" height="19" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="460" y="394" width="4.5" height="19" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="486" y="394" width="4.5" height="19" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="448" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="462" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN6</text>',
    '</g>',
    '',
    '<!-- CN7 (2 vias): x=512..556, y=388..424 -->',
    '<g class="hotspot" data-pin="CN7" data-info="CN7 (2 vias): (1) Válvula de sabão, (2) Entrada de tensão de rede.">',
    '  <rect x="512" y="384" width="44" height="40" rx="2.5" fill="url(#connCreamGrad)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <rect x="516" y="389" width="16" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="536" y="389" width="16" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="522" y="394" width="4" height="19" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="542" y="394" width="4" height="19" rx="0.8" fill="url(#pinBrassGrad)" />',
    '  <rect x="520" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="534" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN7</text>',
    '</g>',
    '',
    '<!-- ================= CHICOTE CN2 REAL (1 VERMELHO + 3 PRETOS + FITA ISOLANTE) ================= -->',
    '<g filter="url(#cwhPartShadow)">',
    '  <!-- Fio 4 (Preto inferior) -->',
    '  <path d="M 264 88 C 360 98, 430 102, 505 80 C 575 58, 598 48, 562 96 C 516 122, 482 146, 458 184" fill="none" stroke="#09090b" stroke-width="6.5" stroke-linecap="round" />',
    '  <path d="M 264 88 C 360 98, 430 102, 505 80 C 575 58, 598 48, 562 96 C 516 122, 482 146, 458 184" fill="none" stroke="#3f3f46" stroke-width="1.6" stroke-linecap="round" />',
    '  <!-- Fio 3 (Preto meio-baixo) -->',
    '  <path d="M 262 78 C 358 84, 434 90, 512 68 C 580 48, 602 44, 560 90 C 510 116, 472 144, 445 184" fill="none" stroke="#18181b" stroke-width="6.5" stroke-linecap="round" />',
    '  <path d="M 262 78 C 358 84, 434 90, 512 68 C 580 48, 602 44, 560 90 C 510 116, 472 144, 445 184" fill="none" stroke="#52525b" stroke-width="1.6" stroke-linecap="round" />',
    '  <!-- Fio 2 (Preto meio-alto) -->',
    '  <path d="M 260 68 C 354 70, 442 78, 520 56 C 584 38, 604 42, 558 84 C 504 110, 462 142, 432 184" fill="none" stroke="#09090b" stroke-width="6.5" stroke-linecap="round" />',
    '  <path d="M 260 68 C 354 70, 442 78, 520 56 C 584 38, 604 42, 558 84 C 504 110, 462 142, 432 184" fill="none" stroke="#3f3f46" stroke-width="1.6" stroke-linecap="round" />',
    '  <!-- Fio 1 (Vermelho superior) -->',
    '  <path d="M 258 58 C 352 56, 446 66, 524 46 C 586 30, 604 38, 554 78 C 498 104, 452 140, 419 184" fill="none" stroke="#dc2626" stroke-width="6.5" stroke-linecap="round" />',
    '  <path d="M 258 58 C 352 56, 446 66, 524 46 C 586 30, 604 38, 554 78 C 498 104, 452 140, 419 184" fill="none" stroke="#f87171" stroke-width="1.8" stroke-linecap="round" />',
    '  <!-- Fita isolante preta abraçando a curva direita do chicote (igual foto original) -->',
    '  <path d="M 550 38 Q 596 42 588 78 L 570 94 Q 574 62 544 52 Z" fill="#111827" stroke="#374151" stroke-width="1.2" />',
    '  <path d="M 564 46 Q 584 54 580 76" fill="none" stroke="#4b5563" stroke-width="2" opacity="0.65" />',
    '</g>',
    '',
    '<!-- ================= PLACA INTERFACE VERDE CONJUGADA (CT-30.282-B) ================= -->',
    '<g transform="translate(24 22) rotate(-11 115 70)" filter="url(#cwhPartShadow)">',
    '  <!-- Base PCB verde máscara de solda -->',
    '  <rect x="0" y="0" width="248" height="106" rx="4" fill="url(#ifGreenGrad)" stroke="#14532d" stroke-width="1.8" />',
    '  <!-- Trilhas sutis sob a máscara verde -->',
    '  <g stroke="#4ade80" stroke-width="1.4" fill="none" opacity="0.35">',
    '    <path d="M 22 44 L 22 76 L 106 76" />',
    '    <path d="M 114 44 L 114 70 L 210 70" />',
    '    <path d="M 210 44 L 238 44" />',
    '    <path d="M 62 24 L 178 24" />',
    '  </g>',
    '  <!-- Furos vazados brancos da interface (iguais à foto) -->',
    '  <circle cx="62" cy="60" r="10.5" fill="#0b1220" stroke="#dcfce7" stroke-width="2" />',
    '  <circle cx="164" cy="60" r="10.5" fill="#0b1220" stroke="#dcfce7" stroke-width="2" />',
    '  <!-- Logo estilizado e serigrafia branca CT-30.282-B -->',
    '  <ellipse cx="140" cy="62" rx="10" ry="16" fill="none" stroke="#ecfdf5" stroke-width="1.6" opacity="0.88" />',
    '  <text x="140" y="67" text-anchor="middle" fill="#ecfdf5" font-family="serif" font-size="18" font-style="italic" font-weight="700">t</text>',
    '  <text x="64" y="42" text-anchor="middle" fill="#dcfce7" font-family="monospace" font-size="9" font-weight="700">CT-30.282-B</text>',
    '  <text x="148" y="18" text-anchor="middle" fill="#bbf7d0" font-family="monospace" font-size="6.2" font-weight="700">W11366400 • REV 02</text>',
    '  <!-- Pads de solda do chicote na borda direita da interface -->',
    '  <g fill="#e2e8f0" stroke="#64748b" stroke-width="0.7">',
    '    <rect x="236" y="28" width="8" height="5" rx="1" />',
    '    <rect x="236" y="38" width="8" height="5" rx="1" />',
    '    <rect x="236" y="48" width="8" height="5" rx="1" />',
    '    <rect x="236" y="58" width="8" height="5" rx="1" />',
    '  </g>',
    '',
    '  <!-- 3 Botões táteis metálicos realistas + LEDs SMD (SW1, SW2, SW3) -->',
    '  <g class="hotspot" id="btnSvg1" data-pin="SW1" data-info="Tecla 1 (Nível / Seleção): alterna o nível de água no painel da CWH12.">',
    '    <rect x="6" y="14" width="28" height="28" rx="2.5" fill="#d1d5db" stroke="#475569" stroke-width="1.2" />',
    '    <rect x="9" y="17" width="22" height="22" rx="2" fill="#27272a" />',
    '    <circle cx="20" cy="28" r="7.5" fill="#18181b" stroke="#52525b" stroke-width="1.2" />',
    '    <circle cx="11" cy="19" r="1.5" fill="#9ca3af" /><circle cx="29" cy="19" r="1.5" fill="#9ca3af" />',
    '    <circle cx="11" cy="37" r="1.5" fill="#9ca3af" /><circle cx="29" cy="37" r="1.5" fill="#9ca3af" />',
    '    <!-- LED1 SMD com base branca -->',
    '    <rect x="14" y="64" width="12" height="16" rx="2" fill="#f8fafc" stroke="#14532d" stroke-width="0.9" />',
    '    <circle class="cwh-led" cx="20" cy="72" r="5" id="led1" fill="#334155" />',
    '  </g>',
    '',
    '  <g class="hotspot" id="btnSvg2" data-pin="SW2" data-info="Tecla 2 (Mais Secas / Etapa): avança etapas ou entra no modo de autoteste junto com Ligar.">',
    '    <rect x="98" y="14" width="28" height="28" rx="2.5" fill="#d1d5db" stroke="#475569" stroke-width="1.2" />',
    '    <rect x="101" y="17" width="22" height="22" rx="2" fill="#27272a" />',
    '    <circle cx="112" cy="28" r="7.5" fill="#18181b" stroke="#52525b" stroke-width="1.2" />',
    '    <circle cx="103" cy="19" r="1.5" fill="#9ca3af" /><circle cx="121" cy="19" r="1.5" fill="#9ca3af" />',
    '    <circle cx="103" cy="37" r="1.5" fill="#9ca3af" /><circle cx="121" cy="37" r="1.5" fill="#9ca3af" />',
    '    <!-- LED2 SMD -->',
    '    <rect x="106" y="64" width="12" height="16" rx="2" fill="#f8fafc" stroke="#14532d" stroke-width="0.9" />',
    '    <circle class="cwh-led" cx="112" cy="72" r="5" id="led2" fill="#334155" />',
    '  </g>',
    '',
    '  <g class="hotspot" id="btnSvg3" data-pin="SW3" data-info="Tecla 3 (Iniciar/Desligar): energiza ou desliga o ciclo da placa conjugada.">',
    '    <rect x="192" y="14" width="28" height="28" rx="2.5" fill="#d1d5db" stroke="#475569" stroke-width="1.2" />',
    '    <rect x="195" y="17" width="22" height="22" rx="2" fill="#27272a" />',
    '    <circle cx="206" cy="28" r="7.5" fill="#18181b" stroke="#52525b" stroke-width="1.2" />',
    '    <circle cx="197" cy="19" r="1.5" fill="#9ca3af" /><circle cx="215" cy="19" r="1.5" fill="#9ca3af" />',
    '    <circle cx="197" cy="37" r="1.5" fill="#9ca3af" /><circle cx="215" cy="37" r="1.5" fill="#9ca3af" />',
    '    <!-- LED3 SMD -->',
    '    <rect x="200" y="64" width="12" height="16" rx="2" fill="#f8fafc" stroke="#14532d" stroke-width="0.9" />',
    '    <circle class="cwh-led" cx="206" cy="72" r="5" id="led3" fill="#334155" />',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'cwh12-modulo-style';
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

    var wrap = createSvgEl('g', { 'class': 'cwh12-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'cwh12-svg',
      x: 0,
      y: 0,
      width: opts.width || 272,
      height: opts.height || 224,
      viewBox: '0 0 680 560',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var leds = [
      innerSvg.querySelector('#led1'),
      innerSvg.querySelector('#led2'),
      innerSvg.querySelector('#led3')
    ];

    function setLeds(colors) {
      for (var i = 0; i < leds.length; i++) {
        if (!leds[i]) continue;
        var col = colors[i] || '#334155';
        leds[i].setAttribute('fill', col);
        if (col !== '#334155') {
          leds[i].setAttribute('filter', 'url(#cwhLedGlow)');
        } else {
          leds[i].removeAttribute('filter');
        }
      }
    }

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
      if ((st.autotesteTimer || 0) > 0) {
        setLeds(['#22c55e', '#22c55e', '#22c55e']);
        return;
      }
      if (!st.alimentada || !st.rodando) {
        setLeds(['#334155', '#334155', '#334155']);
        return;
      }
      var c1 = st.nivelAlt ? '#38bdf8' : '#22c55e';
      var c2 = st.maisSecas ? '#facc15' : '#38bdf8';
      var c3 = '#22c55e';
      setLeds([c1, c2, c3]);
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      setLeds: setLeds,
      syncEstado: syncEstado
    };
  }

  root.PlacaCWH12Modulo = {
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
