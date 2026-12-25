/* =============================================================================
   placa-cwh11-cp3611548-modulo.js — Módulo Isolado Fotorrealista
   Placa Controladora Digital de Processo — Consul CWB08AB / CWB09AB / CWH11BB
   (CP 3611548 / W11458014 / W11458016)
   Sem interface externa e sem chicote CN2; possui LED indicador "LIGADO",
   pinos de gravação CN1, resina âmbar-oliva translúcida, dissipador jateado
   com 2 TRIACs, capacitores eletrolíticos, resistor verde-menta, 2 varistores
   azuis e conectores creme 3D CN5 (4 vias), CN6 (3 vias com CN6-1 = Tampa) e
   CN7 (2 vias). CSS 100% escopado em .cwh11-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.cwh11-modulo .cwh11-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.cwh11-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.cwh11-modulo .hotspot:hover { filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.92)); }',
    '.cwh11-modulo .cwh11-led { transition: fill 0.16s ease, filter 0.16s ease; }'
  ].join('\n');

  // SVG fotorrealista (viewBox="195 82 400 476" -> 400 x 476)
  // Conectores em coordenadas do viewBox original (mesma geometria da carcaça real):
  // CN5: x=292..408, y=388..424  | CN6: x=420..504, y=384..424 | CN7: x=512..556, y=384..424
  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <filter id="c11DropShadow" x="-12%" y="-12%" width="128%" height="128%">',
    '    <feDropShadow dx="3" dy="8" stdDeviation="6" flood-color="#020617" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="c11PartShadow" x="-20%" y="-20%" width="145%" height="145%">',
    '    <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#1c1917" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="c11LedGlow" x="-140%" y="-140%" width="380%" height="380%">',
    '    <feGaussianBlur stdDeviation="5" result="b" />',
    '    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '  <linearGradient id="c11CaseGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#f1f5f9" />',
    '    <stop offset="35%" stop-color="#e2e8f0" />',
    '    <stop offset="75%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#94a3b8" />',
    '  </linearGradient>',
    '  <linearGradient id="c11CavityGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#64748b" />',
    '    <stop offset="50%" stop-color="#94a3b8" />',
    '    <stop offset="100%" stop-color="#475569" />',
    '  </linearGradient>',
    '  <linearGradient id="c11ResinGrad" x1="0.1" y1="0" x2="0.9" y2="1">',
    '    <stop offset="0%" stop-color="#a8ae42" />',
    '    <stop offset="30%" stop-color="#c4c75c" />',
    '    <stop offset="65%" stop-color="#a3a43c" />',
    '    <stop offset="100%" stop-color="#7c7a24" />',
    '  </linearGradient>',
    '  <radialGradient id="c11ResinSheen" cx="38%" cy="28%" r="65%">',
    '    <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.34" />',
    '    <stop offset="45%" stop-color="#d9f99d" stop-opacity="0.08" />',
    '    <stop offset="100%" stop-color="#422006" stop-opacity="0.28" />',
    '  </radialGradient>',
    '  <linearGradient id="c11AluGrad" x1="0" y1="0" x2="0.15" y2="1">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="14%" stop-color="#dbe3ec" />',
    '    <stop offset="50%" stop-color="#cbd5e1" />',
    '    <stop offset="86%" stop-color="#9aa7b8" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </linearGradient>',
    '  <pattern id="c11AluGrain" width="6" height="6" patternUnits="userSpaceOnUse">',
    '    <circle cx="1.5" cy="1.5" r="0.6" fill="#ffffff" opacity="0.22" />',
    '    <circle cx="4.5" cy="3.5" r="0.5" fill="#475569" opacity="0.14" />',
    '    <circle cx="2.5" cy="5.0" r="0.5" fill="#ffffff" opacity="0.15" />',
    '  </pattern>',
    '  <radialGradient id="c11CapBody" cx="35%" cy="30%" r="70%">',
    '    <stop offset="0%" stop-color="#334155" />',
    '    <stop offset="55%" stop-color="#0f172a" />',
    '    <stop offset="100%" stop-color="#020617" />',
    '  </radialGradient>',
    '  <radialGradient id="c11CapTop" cx="40%" cy="35%" r="65%">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="55%" stop-color="#cbd5e1" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </radialGradient>',
    '  <linearGradient id="c11VarBlue" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#60a5fa" />',
    '    <stop offset="35%" stop-color="#2563eb" />',
    '    <stop offset="100%" stop-color="#1e3a8a" />',
    '  </linearGradient>',
    '  <linearGradient id="c11ResMint" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#a7f3d0" />',
    '    <stop offset="45%" stop-color="#5eead4" />',
    '    <stop offset="100%" stop-color="#0f766e" />',
    '  </linearGradient>',
    '  <linearGradient id="c11ConnCream" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#faf6ec" />',
    '    <stop offset="60%" stop-color="#ece4d0" />',
    '    <stop offset="100%" stop-color="#cfc3a8" />',
    '  </linearGradient>',
    '  <linearGradient id="c11PinBrass" x1="0" y1="0" x2="1" y2="0">',
    '    <stop offset="0%" stop-color="#fef08a" />',
    '    <stop offset="50%" stop-color="#eab308" />',
    '    <stop offset="100%" stop-color="#854d0e" />',
    '  </linearGradient>',
    '</defs>',
    '',
    '<!-- ================= CARCAÇA PLÁSTICA CINZA CWH11BB / CWB08AB (CP 3611548) ================= -->',
    '<g filter="url(#c11DropShadow)">',
    '  <rect x="234" y="216" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="200" y="388" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="572" y="218" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <rect x="572" y="394" width="12" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.2" />',
    '  <path d="M 484 514 L 548 514 Q 560 514 556 528 L 544 544 Q 538 552 522 552 L 486 552 Q 478 552 478 542 Z"',
    '        fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="518" cy="534" r="6" fill="#475569" opacity="0.6" />',
    '  <path d="M 274 120 L 328 120 L 332 98 Q 332 90 342 90 L 368 90 Q 378 90 378 98 L 382 120 L 548 120 Q 574 120 574 146 L 574 494 Q 574 522 546 522 L 404 522 Q 396 522 392 528 L 378 534 Q 368 538 342 538 Q 326 538 320 526 L 314 520 L 254 520 Q 228 520 228 494 L 228 474 Q 228 462 218 456 Q 208 450 208 434 L 208 358 Q 208 340 222 332 L 236 324 Q 244 318 244 304 L 244 146 Q 244 120 274 120 Z"',
    '        fill="url(#c11CaseGrad)" stroke="#94a3b8" stroke-width="2" />',
    '  <path d="M 276 130 L 326 130 L 330 144 Q 334 156 355 156 Q 376 156 380 144 L 384 130 L 542 130 Q 562 130 562 150 L 562 488 Q 562 508 542 508 L 406 508 Q 396 508 390 494 Q 382 478 356 478 Q 330 478 322 494 L 316 506 L 258 506 Q 240 506 240 488 L 240 468 Q 240 456 230 450 Q 220 444 220 432 L 220 360 Q 220 348 232 341 L 246 333 Q 254 327 254 312 L 254 150 Q 254 130 276 130 Z"',
    '        fill="url(#c11CavityGrad)" stroke="#e2e8f0" stroke-width="2.2" />',
    '  <rect x="262" y="138" width="292" height="44" rx="4" fill="#64748b" opacity="0.45" />',
    '  <rect x="272" y="144" width="52" height="32" rx="3" fill="#475569" opacity="0.65" />',
    '  <rect x="386" y="142" width="156" height="34" rx="3" fill="#475569" opacity="0.55" />',
    '  <!-- Nervuras estruturais inferiores -->',
    '  <g>',
    '    <rect x="250" y="446" width="302" height="58" rx="6" fill="#cbd5e1" />',
    '    <rect x="256" y="454" width="38" height="44" rx="3" fill="#334155" />',
    '    <rect x="300" y="454" width="28" height="44" rx="3" fill="#1e293b" />',
    '    <rect x="386" y="454" width="36" height="44" rx="3" fill="#1e293b" />',
    '    <rect x="428" y="454" width="44" height="44" rx="3" fill="#334155" />',
    '    <rect x="478" y="454" width="34" height="44" rx="3" fill="#475569" />',
    '    <rect x="518" y="454" width="28" height="44" rx="3" fill="#64748b" />',
    '    <rect x="294" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="422" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="472" y="448" width="6" height="54" fill="#e2e8f0" />',
    '    <rect x="512" y="448" width="6" height="54" fill="#e2e8f0" />',
    '  </g>',
    '  <!-- Orelhas de fixação superior e inferior -->',
    '  <g>',
    '    <circle cx="355" cy="136" r="18" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="355" cy="136" r="12" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.2" />',
    '    <circle cx="355" cy="136" r="7.5" fill="#1e293b" stroke="#475569" stroke-width="1.2" />',
    '  </g>',
    '  <g>',
    '    <circle cx="355" cy="502" r="20" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="355" cy="502" r="13" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.2" />',
    '    <circle cx="355" cy="502" r="7.5" fill="#1e293b" stroke="#475569" stroke-width="1.2" />',
    '  </g>',
    '  <!-- LED verde indicador "LIGADO" (Pág. 1 e 3 do Manual CP 3611548) -->',
    '  <g class="hotspot" data-pin="LED LIGADO" data-info="LED verde do painel CWH11BB / CWB08AB: acende ao energizar e depois apaga; acende durante o ciclo ativo.">',
    '    <circle cx="288" cy="160" r="11" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.8" />',
    '    <circle class="cwh11-led" id="ledLigadoC11" cx="288" cy="160" r="7.5" fill="#334155" />',
    '  </g>',
    '  <!-- Etiqueta roxa CP 3611548 -->',
    '  <g transform="translate(394 146)">',
    '    <rect x="0" y="0" width="144" height="24" rx="4" fill="#4f46e5" stroke="#a5b4fc" stroke-width="1" />',
    '    <text x="72" y="10.5" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="8.2" font-weight="800">CP 3611548 • BIVOLT</text>',
    '    <text x="72" y="20" text-anchor="middle" fill="#e0e7ff" font-family="monospace" font-size="7.2" font-weight="700">CWB08AB / CWH11BB</text>',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= RESINA EPÓXI ÂMBAR-OLIVA TRANSLÚCIDA ================= -->',
    '<g>',
    '  <path d="M 264 176 L 552 176 L 552 434 Q 552 442 544 442 L 268 442 Q 258 442 252 448 L 240 448 Q 230 448 230 436 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 L 262 184 Q 262 176 264 176 Z"',
    '        fill="url(#c11ResinGrad)" stroke="#656623" stroke-width="1.5" />',
    '  <path d="M 264 176 L 298 176 L 298 442 L 240 442 Q 230 442 230 434 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 Z"',
    '        fill="#574e12" opacity="0.24" />',
    '  <!-- Pinos de gravação CN1 (Manual Pág. 2) -->',
    '  <g fill="#423d0d" opacity="0.72">',
    '    <text x="278" y="200" font-family="monospace" font-size="9" font-weight="800">CN1</text>',
    '    <circle cx="282" cy="212" r="2.6" />',
    '    <circle cx="290" cy="212" r="2.6" />',
    '    <circle cx="298" cy="212" r="2.6" />',
    '    <circle cx="306" cy="212" r="2.6" />',
    '  </g>',
    '  <path d="M 264 176 L 552 176 L 552 434 Q 552 442 544 442 L 268 442 Q 258 442 252 448 L 240 448 Q 230 448 230 436 L 230 356 Q 230 346 242 339 L 254 331 Q 262 325 262 312 L 262 184 Q 262 176 264 176 Z"',
    '        fill="url(#c11ResinSheen)" />',
    '  <path d="M 272 184 L 420 184 L 392 222 L 272 222 Z" fill="#fefce8" opacity="0.14" />',
    '</g>',
    '',
    '<!-- ================= DISSIPADOR DE ALUMÍNIO JATEADO + 2 TRIACS ================= -->',
    '<g filter="url(#c11PartShadow)">',
    '  <rect x="276" y="340" width="116" height="14" rx="2" fill="#0f172a" stroke="#1e293b" stroke-width="1" />',
    '  <circle cx="302" cy="347" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="1" />',
    '  <circle cx="302" cy="347" r="1.8" fill="#334155" />',
    '  <circle cx="366" cy="347" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="1" />',
    '  <circle cx="366" cy="347" r="1.8" fill="#334155" />',
    '  <rect x="272" y="252" width="124" height="90" rx="4" fill="url(#c11AluGrad)" stroke="#64748b" stroke-width="1.4" />',
    '  <rect x="272" y="252" width="124" height="90" rx="4" fill="url(#c11AluGrain)" />',
    '  <rect x="273" y="253" width="122" height="9" rx="2" fill="#ffffff" opacity="0.65" />',
    '  <line x1="273" y1="263" x2="395" y2="263" stroke="#94a3b8" stroke-width="1.2" />',
    '  <line x1="273" y1="333" x2="395" y2="333" stroke="#f8fafc" stroke-width="1.2" opacity="0.7" />',
    '  <line x1="273" y1="335" x2="395" y2="335" stroke="#475569" stroke-width="1.2" />',
    '</g>',
    '',
    '<!-- ================= CAPACITORES, INDUTOR, RESISTOR E VARISTORES ================= -->',
    '<g filter="url(#c11PartShadow)">',
    '  <g transform="translate(486, 200)">',
    '    <circle cx="0" cy="0" r="12" fill="url(#c11CapBody)" stroke="#475569" stroke-width="1" />',
    '    <circle cx="0" cy="0" r="9.5" fill="url(#c11CapTop)" />',
    '    <path d="M -6 -2 L 6 -2 M 0 -6 L 0 6" stroke="#64748b" stroke-width="0.9" />',
    '  </g>',
    '  <g transform="translate(524, 204)">',
    '    <circle cx="0" cy="0" r="18" fill="url(#c11CapBody)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="12.5" fill="#1e293b" stroke="#475569" stroke-width="0.9" />',
    '  </g>',
    '  <g transform="translate(526, 282)">',
    '    <circle cx="0" cy="0" r="20" fill="url(#c11CapBody)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="15.5" fill="url(#c11CapTop)" />',
    '    <path d="M -11 0 L 11 0 M -2 -11 L -2 11 M 0 0 L 9 -9 M 0 0 L 9 9" stroke="#475569" stroke-width="1" />',
    '  </g>',
    '  <g transform="translate(482, 312)">',
    '    <circle cx="0" cy="0" r="18" fill="url(#c11CapBody)" stroke="#334155" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="14" fill="url(#c11CapTop)" />',
    '    <path d="M -10 0 L 10 0 M 0 -10 L 0 10" stroke="#475569" stroke-width="1" />',
    '  </g>',
    '  <g transform="translate(432, 368)">',
    '    <circle cx="0" cy="0" r="16" fill="#0f172a" stroke="#475569" stroke-width="1.2" />',
    '    <circle cx="0" cy="0" r="12.5" fill="#1e293b" />',
    '    <text x="0" y="3" text-anchor="middle" fill="#cbd5e1" font-family="monospace" font-size="6.5" font-weight="700">102</text>',
    '  </g>',
    '  <g transform="translate(462, 336)">',
    '    <line x1="-10" y1="9" x2="72" y2="9" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" />',
    '    <rect x="0" y="0" width="62" height="18" rx="7" fill="url(#c11ResMint)" stroke="#0f766e" stroke-width="1" />',
    '    <rect x="11" y="0.5" width="4.5" height="17" fill="#1e293b" />',
    '    <rect x="21" y="0.5" width="4.5" height="17" fill="#7c2d12" />',
    '    <rect x="31" y="0.5" width="4.5" height="17" fill="#1e293b" />',
    '    <rect x="46" y="0.5" width="4.5" height="17" fill="#d97706" />',
    '    <rect x="4" y="2.5" width="54" height="3.5" rx="2" fill="#ffffff" opacity="0.38" />',
    '  </g>',
    '  <g transform="translate(342, 364) rotate(20)">',
    '    <ellipse cx="0" cy="0" rx="11.5" ry="21" fill="url(#c11VarBlue)" stroke="#1e3a8a" stroke-width="1.2" />',
    '    <ellipse cx="-3.5" cy="-5" rx="3.2" ry="9" fill="#93c5fd" opacity="0.45" />',
    '  </g>',
    '  <g transform="translate(510, 368) rotate(8)">',
    '    <ellipse cx="0" cy="0" rx="35" ry="11.5" fill="url(#c11VarBlue)" stroke="#1e3a8a" stroke-width="1.2" />',
    '    <ellipse cx="-8" cy="-3.5" rx="18" ry="3" fill="#93c5fd" opacity="0.45" />',
    '  </g>',
    '</g>',
    '',
    '<!-- ================= CONECTORES CREME 3D INTERATIVOS (CN5, CN6, CN7) ================= -->',
    '<g class="hotspot" data-pin="CN5" data-info="CN5 (4 vias): (1) Motor, (2) Motor, (3) Bomba / Atuador, (4) Fase comum cargas (AC1).">',
    '  <rect x="330" y="382" width="40" height="7" rx="1.5" fill="#e8e0cc" stroke="#9c8f73" stroke-width="1" />',
    '  <rect x="292" y="388" width="116" height="36" rx="2.5" fill="url(#c11ConnCream)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <rect x="297" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="324" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="351" y="393" width="23" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="378" y="393" width="24" height="25" rx="1.5" fill="#5c4f3c" />',
    '  <rect x="306" y="397" width="5" height="17" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="333" y="397" width="5" height="17" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="360" y="397" width="5" height="17" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="387" y="397" width="5" height="17" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="336" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="350" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN5</text>',
    '</g>',
    '<g class="hotspot" data-pin="CN6" data-info="CN6 (3 vias): (1) Tampa (fecha contato com AC1), (2) Entrada tensão de rede (AC1), (3) Leitura pressostato.">',
    '  <rect x="420" y="384" width="84" height="40" rx="2.5" fill="url(#c11ConnCream)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <rect x="425" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="451" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="477" y="389" width="22" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="434" y="394" width="4.5" height="19" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="460" y="394" width="4.5" height="19" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="486" y="394" width="4.5" height="19" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="448" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="462" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN6</text>',
    '</g>',
    '<g class="hotspot" data-pin="CN7" data-info="CN7 (2 vias): (1) Válvula de sabão, (2) Entrada de tensão de rede (AC2).">',
    '  <rect x="512" y="384" width="44" height="40" rx="2.5" fill="url(#c11ConnCream)" stroke="#8b7d65" stroke-width="1.4" />',
    '  <rect x="516" y="389" width="16" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="536" y="389" width="16" height="29" rx="1.5" fill="#70624c" />',
    '  <rect x="522" y="394" width="4" height="19" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="542" y="394" width="4" height="19" rx="0.8" fill="url(#c11PinBrass)" />',
    '  <rect x="520" y="424.5" width="28" height="11" rx="3" fill="rgba(15,23,42,0.82)" />',
    '  <text x="534" y="432.5" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="8.5" font-weight="800">CN7</text>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'cwh11-modulo-style';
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

    var wrap = createSvgEl('g', { 'class': 'cwh11-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'cwh11-svg',
      x: 0,
      y: 0,
      width: opts.width || 200,
      height: opts.height || 238,
      viewBox: '195 82 400 476',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var led = innerSvg.querySelector('#ledLigadoC11');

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
      if ((st.autotesteTimer || 0) > 0) {
        led.setAttribute('fill', '#22c55e');
        led.setAttribute('filter', 'url(#c11LedGlow)');
      } else if (st.alimentada && st.rodando && st.tampaAberta) {
        led.setAttribute('fill', '#ef4444');
        led.setAttribute('filter', 'url(#c11LedGlow)');
      } else if (st.alimentada && st.rodando) {
        led.setAttribute('fill', '#22c55e');
        led.setAttribute('filter', 'url(#c11LedGlow)');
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

  root.PlacaCWH11Modulo = {
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
