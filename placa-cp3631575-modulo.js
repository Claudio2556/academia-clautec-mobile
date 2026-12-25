/* =============================================================================
   placa-cp3631575-modulo.js — Módulo Isolado 100% Fiel à
   placa_controladora_cp_3631575_lac09_11_12_13 (1).html
   Preserva literalmente todo o SVG (viewBox 0 0 860 610, <defs>, filtros,
   componentes, conectores CN1–CN4, pinData, jumpers JP1/JP3, modelBadge e
   pinTooltip), apenas escopando o CSS/JS para integração na Bancada Virtual.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap');",
    ".cp3631575-modulo .pcb-svg { width: 100%; height: 100%; display: block; overflow: visible; }",
    ".cp3631575-modulo .pcb-svg text { font-family: 'Inter', sans-serif; }",
    ".cp3631575-modulo .pin-hitbox { cursor: pointer; transition: transform 0.15s ease; }",
    ".cp3631575-modulo .pin-pad { transition: fill 0.15s ease, stroke 0.15s ease, filter 0.15s ease; }",
    ".cp3631575-modulo .pin-hitbox:hover .pin-pad, .cp3631575-modulo .pin-hitbox.active .pin-pad { fill: #38bdf8; stroke: #e0f2fe; stroke-width: 1.5; filter: url(#glowBlue); }",
    ".cp3631575-modulo .pin-hitbox:hover .pin-metal, .cp3631575-modulo .pin-hitbox.active .pin-metal { fill: #bae6fd; }",
    ".cp3631575-modulo .pin-hitbox:hover .pin-label, .cp3631575-modulo .pin-hitbox.active .pin-label { fill: #ffffff; font-weight: 700; }",
    ".cp3631575-modulo .jumper-group { cursor: pointer; }",
    ".cp3631575-modulo .jumper-wire { transition: stroke 0.2s ease, opacity 0.2s ease; }",
    ".cp3631575-modulo .jumper-group:hover .jumper-hit-bg { fill: rgba(56, 189, 248, 0.2); stroke: rgba(56, 189, 248, 0.8); }",
    ".cp3631575-modulo .jumper-cut-mark { opacity: 0; transition: opacity 0.2s ease; }",
    ".cp3631575-modulo .jumper-group.cut .jumper-wire-intact { opacity: 0; }",
    ".cp3631575-modulo .jumper-group.cut .jumper-cut-mark { opacity: 1; }",
    ".pin-tooltip { position: fixed; z-index: 90; pointer-events: none; opacity: 0; transform: translate(-50%, -115%) scale(0.96); transition: opacity 0.14s ease, transform 0.14s ease; background: rgba(15, 23, 42, 0.96); border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 10px; padding: 10px 13px; color: #f8fafc; min-width: 210px; max-width: 270px; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px); font-family: 'Inter', sans-serif; }",
    ".pin-tooltip.visible { opacity: 1; transform: translate(-50%, -115%) scale(1); }",
    ".pin-tooltip-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }",
    ".pin-tooltip-conn { font-family: 'JetBrains Mono', monospace; font-size: 0.7rem; font-weight: 700; color: #38bdf8; background: rgba(56, 189, 248, 0.15); padding: 2px 6px; border-radius: 4px; }",
    ".pin-tooltip-name { font-family: 'JetBrains Mono', monospace; font-size: 0.9rem; font-weight: 700; color: #ffffff; }",
    ".pin-tooltip-desc { font-size: 0.78rem; line-height: 1.35; color: #cbd5e1; font-family: 'Inter', sans-serif; }",
    ".pin-tooltip-note { margin-top: 6px; font-size: 0.7rem; font-weight: 600; color: #fbbf24; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 5px; font-family: 'Inter', sans-serif; }"
  ].join('\n');

  // SVG 100% literal de placa_controladora_cp_3631575_lac09_11_12_13 (1).html (linhas 220-613)
  var VERBATIM_SVG_INNER = [
    '<defs>',
    '  <linearGradient id="pcbResin" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#dfb260" />',
    '    <stop offset="45%" stop-color="#cfa04d" />',
    '    <stop offset="100%" stop-color="#bd8d3b" />',
    '  </linearGradient>',
    '  <linearGradient id="resinGloss" x1="0%" y1="0%" x2="18%" y2="100%">',
    '    <stop offset="0%" stop-color="rgba(255,255,255,0.28)" />',
    '    <stop offset="22%" stop-color="rgba(255,255,255,0.05)" />',
    '    <stop offset="55%" stop-color="rgba(255,255,255,0)" />',
    '    <stop offset="100%" stop-color="rgba(255,245,220,0.12)" />',
    '  </linearGradient>',
    '  <linearGradient id="heatsinkMetal" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#e5e7eb" />',
    '    <stop offset="30%" stop-color="#cbd5e1" />',
    '    <stop offset="65%" stop-color="#e2e8f0" />',
    '    <stop offset="100%" stop-color="#94a3b8" />',
    '  </linearGradient>',
    '  <linearGradient id="connPlastic" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="70%" stop-color="#e2e8f0" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '  <linearGradient id="pinMetalGrad" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#94a3b8" />',
    '    <stop offset="50%" stop-color="#f1f5f9" />',
    '    <stop offset="100%" stop-color="#64748b" />',
    '  </linearGradient>',
    '  <radialGradient id="blueCap" cx="35%" cy="30%" r="70%">',
    '    <stop offset="0%" stop-color="#38bdf8" />',
    '    <stop offset="60%" stop-color="#0284c7" />',
    '    <stop offset="100%" stop-color="#075985" />',
    '  </radialGradient>',
    '  <radialGradient id="blackCap" cx="38%" cy="35%" r="68%">',
    '    <stop offset="0%" stop-color="#475569" />',
    '    <stop offset="50%" stop-color="#1e293b" />',
    '    <stop offset="100%" stop-color="#090d16" />',
    '  </radialGradient>',
    '  <linearGradient id="resistorBody" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#f3d5a5" />',
    '    <stop offset="50%" stop-color="#d8ab6f" />',
    '    <stop offset="100%" stop-color="#a87c45" />',
    '  </linearGradient>',
    '  <linearGradient id="pinkResistor" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#d49399" />',
    '    <stop offset="40%" stop-color="#efb2b7" />',
    '    <stop offset="100%" stop-color="#b37278" />',
    '  </linearGradient>',
    '  <filter id="glowBlue" x="-50%" y="-50%" width="200%" height="200%">',
    '    <feGaussianBlur stdDeviation="3.5" result="blur" />',
    '    <feMerge>',
    '      <feMergeNode in="blur" />',
    '      <feMergeNode in="SourceGraphic" />',
    '    </feMerge>',
    '  </filter>',
    '  <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">',
    '    <feDropShadow dx="2" dy="4" stdDeviation="3.5" flood-color="#000" flood-opacity="0.35" />',
    '  </filter>',
    '</defs>',
    '<g id="pcb-base">',
    '  <rect x="30" y="56" width="772" height="492" rx="16" ry="16" fill="#9c732e" opacity="0.55" />',
    '  <rect x="34" y="60" width="764" height="484" rx="14" ry="14" fill="url(#pcbResin)" stroke="#b38436" stroke-width="2" />',
    '  <rect x="34" y="60" width="764" height="484" rx="14" ry="14" fill="url(#resinGloss)" pointer-events="none" />',
    '  <g stroke="#a87b31" stroke-width="3" fill="none" opacity="0.45">',
    '    <path d="M90 120 L90 210 L185 210" />',
    '    <path d="M135 120 L135 280 L230 280" />',
    '    <path d="M225 120 L225 190 L330 190" />',
    '    <path d="M440 120 L440 195 L530 195" />',
    '    <path d="M510 120 L510 225 L625 225" />',
    '    <path d="M620 120 L620 265 L720 265" />',
    '    <path d="M480 480 L480 410 L560 410" />',
    '    <path d="M540 480 L540 430 L640 430" />',
    '  </g>',
    '  <circle cx="718" cy="150" r="21" fill="#181e28" stroke="#a37a32" stroke-width="2" />',
    '  <text x="698" y="218" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" opacity="0.82" transform="rotate(-90 698 218)">POT_UNIVERSAL</text>',
    '  <text x="765" y="205" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" opacity="0.82" transform="rotate(-90 765 205)">5858_ST5K6_R04</text>',
    '  <text x="198" y="534" fill="#fef3c7" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" opacity="0.9">www.cpplacaseletronicas.com.br</text>',
    '  <g transform="translate(115, 505)" opacity="0.8">',
    '    <rect x="0" y="0" width="38" height="22" rx="3" fill="none" stroke="#fef3c7" stroke-width="1.5" />',
    '    <text x="19" y="15" text-anchor="middle" fill="#fef3c7" font-family="Inter, sans-serif" font-size="12" font-weight="700">CP</text>',
    '  </g>',
    '  <g transform="translate(528, 305)" opacity="0.85">',
    '    <rect x="0" y="0" width="84" height="54" fill="none" stroke="#fef3c7" stroke-width="1.2" />',
    '    <line x1="0" y1="14" x2="84" y2="14" stroke="#fef3c7" stroke-width="1" />',
    '    <line x1="0" y1="27" x2="84" y2="27" stroke="#fef3c7" stroke-width="1" />',
    '    <line x1="0" y1="40" x2="84" y2="40" stroke="#fef3c7" stroke-width="1" />',
    '    <line x1="38" y1="0" x2="38" y2="54" stroke="#fef3c7" stroke-width="1" />',
    '    <text x="19" y="10.5" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-family="Inter, sans-serif">Mm</text>',
    '    <text x="61" y="10.5" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-family="Inter, sans-serif">Rev</text>',
    '    <text x="19" y="23.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">J F M A</text>',
    '    <text x="61" y="23.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">02/2026</text>',
    '    <text x="19" y="36.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">M J J A</text>',
    '    <text x="61" y="36.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">CP36315</text>',
    '    <text x="19" y="49.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">S O N D</text>',
    '    <text x="61" y="49.5" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-family="JetBrains Mono, monospace">REV00</text>',
    '  </g>',
    '</g>',
    '<g id="components" filter="url(#softShadow)">',
    '  <g transform="translate(88, 152) rotate(-8)">',
    '    <ellipse cx="0" cy="0" rx="40" ry="15" fill="url(#blueCap)" stroke="#0369a1" stroke-width="1.5" />',
    '    <text x="-8" y="18" fill="#fef3c7" font-size="9" font-family="JetBrains Mono, monospace">VR1</text>',
    '  </g>',
    '  <g transform="translate(128, 170)">',
    '    <line x1="12" y1="-12" x2="12" y2="108" stroke="#cbd5e1" stroke-width="3.5" />',
    '    <rect x="0" y="0" width="24" height="94" rx="10" fill="url(#pinkResistor)" stroke="#9e5f65" stroke-width="1.2" />',
    '    <rect x="0" y="18" width="24" height="8" fill="#7c2d12" />',
    '    <rect x="0" y="38" width="24" height="8" fill="#111827" />',
    '    <rect x="0" y="58" width="24" height="8" fill="#b91c1c" />',
    '    <rect x="0" y="76" width="24" height="5" fill="#d97706" />',
    '  </g>',
    '  <g transform="translate(75, 280)">',
    '    <circle cx="0" cy="0" r="28" fill="url(#blackCap)" stroke="#334155" stroke-width="2" />',
    '    <circle cx="0" cy="0" r="21" fill="#e2e8f0" opacity="0.92" />',
    '    <line x1="-15" y1="-15" x2="15" y2="15" stroke="#475569" stroke-width="1.8" />',
    '    <line x1="15" y1="-15" x2="-15" y2="15" stroke="#475569" stroke-width="1.8" />',
    '    <circle cx="0" cy="0" r="19" fill="none" stroke="#64748b" stroke-width="1" />',
    '  </g>',
    '  <g transform="translate(68, 342)">',
    '    <rect x="0" y="0" width="54" height="36" rx="3" fill="#18181b" stroke="#3f3f46" stroke-width="1.2" />',
    '    <circle cx="10" cy="18" r="4" fill="#27272a" />',
    '    <rect x="6" y="-4" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="18" y="-4" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="30" y="-4" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="42" y="-4" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="6" y="35" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="18" y="35" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="30" y="35" width="6" height="5" fill="#cbd5e1" />',
    '    <rect x="42" y="35" width="6" height="5" fill="#cbd5e1" />',
    '    <text x="-12" y="22" fill="#fef3c7" font-size="9" font-family="JetBrains Mono, monospace">U1</text>',
    '  </g>',
    '  <g transform="translate(154, 464)">',
    '    <circle cx="0" cy="0" r="16" fill="url(#blackCap)" />',
    '    <circle cx="0" cy="0" r="11" fill="#cbd5e1" opacity="0.85" />',
    '  </g>',
    '  <g transform="translate(222, 488)">',
    '    <circle cx="0" cy="0" r="15" fill="url(#blackCap)" />',
    '    <circle cx="0" cy="0" r="10" fill="#cbd5e1" opacity="0.85" />',
    '  </g>',
    '  <g transform="translate(76, 485)">',
    '    <circle cx="0" cy="0" r="16" fill="url(#blackCap)" />',
    '    <circle cx="0" cy="0" r="11" fill="#cbd5e1" opacity="0.85" />',
    '  </g>',
    '  <g transform="translate(120, 485)">',
    '    <circle cx="0" cy="0" r="20" fill="#1e293b" stroke="#475569" stroke-width="1.5" />',
    '    <circle cx="0" cy="0" r="13" fill="#0f172a" />',
    '  </g>',
    '  <g transform="translate(162, 484)">',
    '    <rect x="0" y="0" width="40" height="22" rx="2" fill="#18181b" stroke="#3f3f46" />',
    '    <rect x="8" y="-5" width="24" height="6" fill="#cbd5e1" />',
    '  </g>',
    '  <g transform="translate(302, 478)">',
    '    <line x1="-10" y1="5" x2="40" y2="5" stroke="#cbd5e1" stroke-width="2.5" />',
    '    <rect x="0" y="0" width="30" height="10" rx="2" fill="#1e293b" />',
    '    <rect x="22" y="0" width="4" height="10" fill="#cbd5e1" />',
    '  </g>',
    '  <g transform="translate(302, 498)">',
    '    <line x1="-10" y1="5" x2="40" y2="5" stroke="#cbd5e1" stroke-width="2.5" />',
    '    <rect x="0" y="0" width="30" height="10" rx="2" fill="#1e293b" />',
    '    <rect x="22" y="0" width="4" height="10" fill="#cbd5e1" />',
    '  </g>',
    '  <g transform="translate(76, 405)">',
    '    <line x1="-10" y1="5" x2="38" y2="5" stroke="#cbd5e1" stroke-width="2.5" />',
    '    <rect x="0" y="0" width="28" height="10" rx="2" fill="#1e293b" />',
    '    <rect x="20" y="0" width="4" height="10" fill="#cbd5e1" />',
    '  </g>',
    '  <ellipse cx="364" cy="158" rx="18" ry="26" fill="url(#blueCap)" transform="rotate(-28 364 158)" />',
    '  <ellipse cx="222" cy="222" rx="10" ry="20" fill="url(#blueCap)" transform="rotate(-12 222 222)" />',
    '  <ellipse cx="372" cy="225" rx="9" ry="18" fill="url(#blueCap)" transform="rotate(-16 372 225)" />',
    '  <ellipse cx="578" cy="212" rx="10" ry="20" fill="url(#blueCap)" transform="rotate(-15 578 212)" />',
    '  <ellipse cx="608" cy="212" rx="10" ry="20" fill="url(#blueCap)" transform="rotate(-15 608 212)" />',
    '  <ellipse cx="638" cy="212" rx="10" ry="20" fill="url(#blueCap)" transform="rotate(-15 638 212)" />',
    '  <g transform="translate(292, 192)">',
    '    <line x1="5" y1="-8" x2="5" y2="42" stroke="#cbd5e1" stroke-width="2" />',
    '    <rect x="0" y="0" width="10" height="32" rx="3" fill="url(#resistorBody)" />',
    '    <rect x="0" y="6" width="10" height="3" fill="#7c2d12" />',
    '    <rect x="0" y="13" width="10" height="3" fill="#111827" />',
    '    <rect x="0" y="20" width="10" height="3" fill="#ea580c" />',
    '  </g>',
    '  <g transform="translate(328, 192)">',
    '    <line x1="5" y1="-8" x2="5" y2="42" stroke="#cbd5e1" stroke-width="2" />',
    '    <rect x="0" y="0" width="10" height="32" rx="3" fill="url(#resistorBody)" />',
    '    <rect x="0" y="6" width="10" height="3" fill="#b91c1c" />',
    '    <rect x="0" y="13" width="10" height="3" fill="#111827" />',
    '    <rect x="0" y="20" width="10" height="3" fill="#b91c1c" />',
    '  </g>',
    '  <g transform="translate(432, 232)">',
    '    <line x1="5" y1="-8" x2="5" y2="38" stroke="#cbd5e1" stroke-width="2" />',
    '    <rect x="0" y="0" width="10" height="28" rx="3" fill="url(#resistorBody)" />',
    '    <rect x="0" y="6" width="10" height="3" fill="#15803d" />',
    '    <rect x="0" y="14" width="10" height="3" fill="#111827" />',
    '  </g>',
    '  <g transform="translate(476, 232)">',
    '    <line x1="5" y1="-8" x2="5" y2="38" stroke="#cbd5e1" stroke-width="2" />',
    '    <rect x="0" y="0" width="10" height="28" rx="3" fill="url(#resistorBody)" />',
    '    <rect x="0" y="6" width="10" height="3" fill="#15803d" />',
    '    <rect x="0" y="14" width="10" height="3" fill="#111827" />',
    '  </g>',
    '  <g transform="translate(550, 196)">',
    '    <line x1="5" y1="-8" x2="5" y2="38" stroke="#cbd5e1" stroke-width="2" />',
    '    <rect x="0" y="0" width="10" height="28" rx="3" fill="url(#resistorBody)" />',
    '    <rect x="0" y="5" width="10" height="3" fill="#b91c1c" />',
    '    <rect x="0" y="13" width="10" height="3" fill="#b91c1c" />',
    '    <rect x="0" y="20" width="10" height="3" fill="#7c2d12" />',
    '  </g>',
    '  <g transform="translate(675, 314)">',
    '    <rect x="-4" y="-4" width="14" height="58" rx="3" fill="#18181b" />',
    '    <circle cx="3" cy="6" r="3" fill="#e2e8f0" />',
    '    <circle cx="3" cy="18" r="3" fill="#e2e8f0" />',
    '    <circle cx="3" cy="30" r="3" fill="#e2e8f0" />',
    '    <circle cx="3" cy="42" r="3" fill="#e2e8f0" />',
    '    <text x="-12" y="34" fill="#fef3c7" font-size="9" font-family="JetBrains Mono, monospace" transform="rotate(-90 -12 34)">CN5</text>',
    '  </g>',
    '  <g transform="translate(705, 488)">',
    '    <circle cx="0" cy="0" r="36" fill="url(#blackCap)" stroke="#334155" stroke-width="2" />',
    '    <circle cx="0" cy="0" r="29" fill="none" stroke="#1e293b" stroke-width="1.5" />',
    '    <circle cx="0" cy="0" r="6" fill="#020617" stroke="#475569" stroke-width="1" />',
    '    <text x="0" y="-14" text-anchor="middle" fill="#64748b" font-size="8" font-family="Inter, sans-serif">BUZZER</text>',
    '  </g>',
    '  <g transform="translate(752, 452) rotate(90)">',
    '    <line x1="-8" y1="5" x2="36" y2="5" stroke="#cbd5e1" stroke-width="2.5" />',
    '    <rect x="0" y="0" width="28" height="10" rx="2" fill="#1e293b" />',
    '    <rect x="20" y="0" width="4" height="10" fill="#cbd5e1" />',
    '  </g>',
    '</g>',
    '<g id="config-jumpers" transform="translate(598, 438)">',
    '  <rect x="-12" y="-18" width="90" height="72" rx="6" fill="rgba(0,0,0,0.12)" stroke="#fef3c7" stroke-width="1.2" stroke-dasharray="4 3" />',
    '  <text x="33" y="-6" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-weight="700" font-family="JetBrains Mono, monospace">CONFIG MODELO</text>',
    '  <g class="jumper-group" id="jumperJP3" data-jumper="JP3" transform="translate(6, 4)">',
    '    <rect class="jumper-hit-bg" x="-8" y="-4" width="30" height="44" rx="5" fill="transparent" stroke="transparent" stroke-width="1.5" />',
    '    <circle cx="7" cy="2" r="4" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />',
    '    <circle cx="7" cy="30" r="4" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />',
    '    <line class="jumper-wire jumper-wire-intact" x1="7" y1="2" x2="7" y2="30" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round" />',
    '    <g class="jumper-cut-mark">',
    '      <line x1="7" y1="2" x2="7" y2="11" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />',
    '      <line x1="7" y1="21" x2="7" y2="30" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />',
    '      <line x1="2" y1="12" x2="12" y2="20" stroke="#ef4444" stroke-width="2" />',
    '      <line x1="12" y1="12" x2="2" y2="20" stroke="#ef4444" stroke-width="2" />',
    '    </g>',
    '    <text x="7" y="45" text-anchor="middle" fill="#fef3c7" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">JP3</text>',
    '  </g>',
    '  <g class="jumper-group" id="jumperJP1" data-jumper="JP1" transform="translate(46, 4)">',
    '    <rect class="jumper-hit-bg" x="-8" y="-4" width="30" height="44" rx="5" fill="transparent" stroke="transparent" stroke-width="1.5" />',
    '    <circle cx="7" cy="2" r="4" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />',
    '    <circle cx="7" cy="30" r="4" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />',
    '    <line class="jumper-wire jumper-wire-intact" x1="7" y1="2" x2="7" y2="30" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round" />',
    '    <g class="jumper-cut-mark">',
    '      <line x1="7" y1="2" x2="7" y2="11" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />',
    '      <line x1="7" y1="21" x2="7" y2="30" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />',
    '      <line x1="2" y1="12" x2="12" y2="20" stroke="#ef4444" stroke-width="2" />',
    '      <line x1="12" y1="12" x2="2" y2="20" stroke="#ef4444" stroke-width="2" />',
    '    </g>',
    '    <text x="7" y="45" text-anchor="middle" fill="#fef3c7" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">JP1</text>',
    '  </g>',
    '</g>',
    '<g id="heatsink" transform="translate(245, 270)" filter="url(#softShadow)">',
    '  <rect x="-12" y="44" width="14" height="32" rx="2" fill="#18181b" />',
    '  <rect x="-12" y="104" width="14" height="32" rx="2" fill="#18181b" />',
    '  <rect x="0" y="0" width="270" height="196" rx="5" fill="url(#heatsinkMetal)" stroke="#94a3b8" stroke-width="1.5" />',
    '  <circle cx="24" cy="48" r="10" fill="#64748b" opacity="0.55" />',
    '  <circle cx="24" cy="148" r="10" fill="#64748b" opacity="0.55" />',
    '  <circle cx="236" cy="46" r="15" fill="#475569" opacity="0.7" />',
    '  <rect x="52" y="6" width="54" height="22" rx="3" fill="#b9935a" opacity="0.75" />',
    '  <circle cx="122" cy="96" r="30" fill="#111827" stroke="#334155" stroke-width="2" />',
    '  <circle cx="122" cy="96" r="18" fill="#1f2937" stroke="#475569" stroke-width="1.5" />',
    '  <path d="M114 86 A13 13 0 1 1 114 106 Z" fill="#334155" />',
    '  <line x1="115" y1="90" x2="128" y2="102" stroke="#94a3b8" stroke-width="2" />',
    '  <g transform="translate(182, 34)">',
    '    <rect x="0" y="0" width="84" height="128" rx="4" fill="#0066cc" />',
    '    <rect x="0" y="0" width="84" height="128" rx="4" fill="none" stroke="#38bdf8" stroke-width="1" opacity="0.5" />',
    '    <text x="42" y="28" text-anchor="middle" fill="#020617" font-family="Inter, sans-serif" font-size="24" font-weight="900" letter-spacing="-1">CP</text>',
    '    <line x1="10" y1="36" x2="74" y2="36" stroke="#020617" stroke-width="1.5" />',
    '    <text x="42" y="54" text-anchor="middle" fill="#020617" font-family="Inter, sans-serif" font-size="8.2" font-weight="700">PLACA CONTROLADORA</text>',
    '    <text x="42" y="68" text-anchor="middle" fill="#020617" font-family="Inter, sans-serif" font-size="8.2" font-weight="700">PROCESSO</text>',
    '    <text x="42" y="88" text-anchor="middle" fill="#020617" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">CP 3631575</text>',
    '    <text x="42" y="106" text-anchor="middle" fill="#020617" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700">LAC 09/11/12/13</text>',
    '    <text x="42" y="120" text-anchor="middle" fill="#020617" font-family="Inter, sans-serif" font-size="7.5" font-weight="700">BIVOLT</text>',
    '  </g>',
    '</g>',
    '<g id="connector-CN1">',
    '  <rect x="64" y="34" width="212" height="52" rx="4" fill="url(#connPlastic)" stroke="#cbd5e1" stroke-width="1.5" filter="url(#softShadow)" />',
    '  <text x="58" y="86" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CN1</text>',
    '</g>',
    '<g id="connector-CN2">',
    '  <rect x="380" y="34" width="320" height="52" rx="4" fill="url(#connPlastic)" stroke="#cbd5e1" stroke-width="1.5" filter="url(#softShadow)" />',
    '  <text x="372" y="86" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CN2</text>',
    '</g>',
    '<g id="connector-CN3">',
    '  <rect x="448" y="514" width="160" height="54" rx="4" fill="url(#connPlastic)" stroke="#cbd5e1" stroke-width="1.5" filter="url(#softShadow)" />',
    '  <text x="426" y="534" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CN3</text>',
    '</g>',
    '<g id="connector-CN4">',
    '  <rect x="772" y="252" width="52" height="120" rx="4" fill="url(#connPlastic)" stroke="#cbd5e1" stroke-width="1.5" filter="url(#softShadow)" />',
    '  <text x="760" y="388" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">CN4</text>',
    '</g>'
  ].join('\n');

  // Definição completa e literal dos pinos conforme o manual CP 3631575
  var pinData = {
    CN1: [
      { x: 88,  y: 88, label: "AC2", desc: "Entrada de tensão da rede" },
      { x: 129, y: 88, label: "AC1", desc: "Entrada de tensão da rede" },
      { x: 170, y: 88, label: "CCW", desc: "Motor (sentido anti-horário)" },
      { x: 211, y: 88, label: "CW",  desc: "Motor (sentido horário)" },
      { x: 252, y: 88, label: "BRK", desc: "Atuador de freio" }
    ],
    CN2: [
      { x: 400, y: 88, label: "PMP", desc: "Bomba de drenagem" },
      { x: 428, y: 88, label: "CLD", desc: "Válvula principal (sabão)" },
      { x: 456, y: 88, label: "SFT", desc: "Válvula amaciante" },
      { x: 484, y: 88, label: "ECO", desc: "Trava da tampa", note: "Somente LAC12 e LAC13" },
      { x: 512, y: 88, label: "IN0", desc: "Retorno trava da tampa", note: "Somente LAC12 e LAC13" },
      { x: 540, y: 88, label: "IN1", desc: "Retorno do atuador", note: "Somente LAC12 e LAC13" },
      { x: 568, y: 88, label: "LID", desc: "Chave de tampa" },
      { x: 596, y: 88, label: "HT2", desc: "Atuador de freio" },
      { x: 624, y: 88, label: "TMR", desc: "Entrada pressostato" },
      { x: 652, y: 88, label: "HT1", desc: "Não utilizado" },
      { x: 680, y: 88, label: "PRS", desc: "Entrada pressostato" }
    ],
    CN3: [
      { x: 468, y: 512, label: "P1", desc: "Comunicação com placa interface (Pino 1)" },
      { x: 492, y: 512, label: "P2", desc: "Comunicação com placa interface (Pino 2)" },
      { x: 516, y: 512, label: "P3", desc: "Comunicação com placa interface (Pino 3)" },
      { x: 540, y: 512, label: "P4", desc: "Comunicação com placa interface (Pino 4)" },
      { x: 564, y: 512, label: "P5", desc: "Comunicação com placa interface (Pino 5)" },
      { x: 588, y: 512, label: "P6", desc: "Comunicação com placa interface (Pino 6)" }
    ],
    CN4: [
      { x: 770, y: 274, label: "TX",  desc: "Transmissão — Comunicação com monitor de autoteste" },
      { x: 770, y: 300, label: "RX",  desc: "Recepção — Comunicação com monitor de autoteste" },
      { x: 770, y: 326, label: "+5V", desc: "Alimentação +5V — Monitor de autoteste" },
      { x: 770, y: 352, label: "COM", desc: "Comum (GND) — Monitor de autoteste" }
    ]
  };

  function garantirEstilosETooltip() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'cp3631575-modulo-style';
      st.textContent = VERBATIM_CSS;
      document.head.appendChild(st);
      cssInjetado = true;
    }
    var tt = document.getElementById('pinTooltip');
    if (!tt) {
      tt = document.createElement('div');
      tt.className = 'pin-tooltip';
      tt.id = 'pinTooltip';
      tt.innerHTML =
        '<div class="pin-tooltip-header">' +
          '<span class="pin-tooltip-name" id="ttName">AC2</span>' +
          '<span class="pin-tooltip-conn" id="ttConn">CN1</span>' +
        '</div>' +
        '<div class="pin-tooltip-desc" id="ttDesc">Entrada de tensão da rede</div>' +
        '<div class="pin-tooltip-note" id="ttNote" style="display:none;"></div>';
      document.body.appendChild(tt);
    }
    return tt;
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    }
    return el;
  }

  var activePinEl = null;
  var docClickBound = false;

  function hideTooltip() {
    var tooltip = document.getElementById('pinTooltip');
    if (tooltip) tooltip.classList.remove('visible');
  }

  function positionTooltip(e) {
    var tooltip = document.getElementById('pinTooltip');
    if (!tooltip) return;
    var x = e.clientX;
    var y = e.clientY - 12;
    if (x < 120) x = 120;
    if (x > window.innerWidth - 120) x = window.innerWidth - 120;
    if (y < 90) y = e.clientY + 95;
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
  }

  function showTooltip(e, conn, pin) {
    var tooltip = garantirEstilosETooltip();
    document.getElementById('ttName').textContent = pin.label;
    document.getElementById('ttConn').textContent = conn;
    document.getElementById('ttDesc').textContent = pin.desc;
    var ttNote = document.getElementById('ttNote');
    if (pin.note) {
      ttNote.textContent = pin.note;
      ttNote.style.display = 'block';
    } else {
      ttNote.style.display = 'none';
    }
    positionTooltip(e);
    tooltip.classList.add('visible');
  }

  function attachPinEvents(group, conn, pin) {
    group.addEventListener('mouseenter', function (e) { showTooltip(e, conn, pin); });
    group.addEventListener('mousemove', function (e) { positionTooltip(e); });
    group.addEventListener('mouseleave', function () {
      if (activePinEl !== group) hideTooltip();
    });
    group.addEventListener('click', function (e) {
      e.stopPropagation();
      if (activePinEl && activePinEl !== group) {
        activePinEl.classList.remove('active');
      }
      if (activePinEl === group) {
        group.classList.remove('active');
        activePinEl = null;
        hideTooltip();
      } else {
        group.classList.add('active');
        activePinEl = group;
        showTooltip(e, conn, pin);
      }
    });
  }

  function modeloPorJumpers(jp1Cut, jp3Cut) {
    if (!jp1Cut && !jp3Cut) {
      return { nome: 'LAC13', regra: 'Não cortar jumpers (JP1 e JP3 intactos)', cor: '#22c55e' };
    } else if (jp1Cut && !jp3Cut) {
      return { nome: 'LAC12', regra: 'Somente JP1 cortado', cor: '#38bdf8' };
    } else if (!jp1Cut && jp3Cut) {
      return { nome: 'LAC11', regra: 'Somente JP3 cortado', cor: '#f59e0b' };
    }
    return { nome: 'LAC09', regra: 'JP1 e JP3 cortados', cor: '#a855f7' };
  }

  /**
   * Monta o SVG 100% fiel (viewBox="0 0 860 610") dentro de um container SVG da bancada.
   * @param {Object} opts { width, height, jp1, jp3, onJumperChange }
   */
  function montarPlacaSVG(opts) {
    opts = opts || {};
    garantirEstilosETooltip();
    if (!docClickBound) {
      document.addEventListener('click', function () {
        if (activePinEl) {
          activePinEl.classList.remove('active');
          activePinEl = null;
        }
        hideTooltip();
      });
      docClickBound = true;
    }

    var wrap = createSvgEl('g', { 'class': 'cp3631575-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'pcb-svg',
      x: 0,
      y: 0,
      width: opts.width || 310,
      height: opts.height || 220,
      viewBox: '0 0 860 610',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = VERBATIM_SVG_INNER;

    // Renderiza CN1 e CN2 (conectores superiores verticais) — literal
    ['CN1', 'CN2'].forEach(function (conn) {
      var container = innerSvg.querySelector('#connector-' + conn);
      pinData[conn].forEach(function (pin) {
        var g = createSvgEl('g', { 'class': 'pin-hitbox', 'data-pin': conn + '.' + pin.label });
        var pad = createSvgEl('circle', {
          'class': 'pin-pad',
          cx: pin.x, cy: pin.y + 18, r: 8,
          fill: 'rgba(255,255,255,0.12)', stroke: '#94a3b8', 'stroke-width': 1
        });
        var metal = createSvgEl('rect', {
          'class': 'pin-metal',
          x: pin.x - 3, y: pin.y - 6, width: 6, height: 24, rx: 1.5,
          fill: 'url(#pinMetalGrad)'
        });
        var label = createSvgEl('text', {
          'class': 'pin-label',
          x: pin.x, y: pin.y + 38,
          'text-anchor': 'middle',
          fill: '#fef3c7',
          'font-family': 'JetBrains Mono, monospace',
          'font-size': conn === 'CN1' ? '11' : '9.5',
          'font-weight': '600'
        });
        label.textContent = pin.label;
        g.appendChild(pad); g.appendChild(metal); g.appendChild(label);
        attachPinEvents(g, conn, pin);
        container.appendChild(g);
      });
    });

    // Renderiza CN3 (conector inferior) — literal
    var cn3 = innerSvg.querySelector('#connector-CN3');
    pinData.CN3.forEach(function (pin) {
      var g = createSvgEl('g', { 'class': 'pin-hitbox', 'data-pin': 'CN3.' + pin.label });
      var pad = createSvgEl('circle', {
        'class': 'pin-pad',
        cx: pin.x, cy: pin.y - 8, r: 7.5,
        fill: 'rgba(255,255,255,0.12)', stroke: '#94a3b8', 'stroke-width': 1
      });
      var metal = createSvgEl('rect', {
        'class': 'pin-metal',
        x: pin.x - 3, y: pin.y - 10, width: 6, height: 20, rx: 1.5,
        fill: 'url(#pinMetalGrad)'
      });
      g.appendChild(pad); g.appendChild(metal);
      attachPinEvents(g, 'CN3', pin);
      cn3.appendChild(g);
    });

    // Renderiza CN4 (conector lateral direito horizontal) — literal
    var cn4 = innerSvg.querySelector('#connector-CN4');
    pinData.CN4.forEach(function (pin) {
      var g = createSvgEl('g', { 'class': 'pin-hitbox', 'data-pin': 'CN4.' + pin.label });
      var pad = createSvgEl('circle', {
        'class': 'pin-pad',
        cx: pin.x - 14, cy: pin.y, r: 7.5,
        fill: 'rgba(255,255,255,0.12)', stroke: '#94a3b8', 'stroke-width': 1
      });
      var metal = createSvgEl('rect', {
        'class': 'pin-metal',
        x: pin.x - 16, y: pin.y - 3, width: 22, height: 6, rx: 1.5,
        fill: 'url(#pinMetalGrad)'
      });
      var label = createSvgEl('text', {
        'class': 'pin-label',
        x: pin.x - 28, y: pin.y + 3.5,
        'text-anchor': 'end',
        fill: '#fef3c7',
        'font-family': 'JetBrains Mono, monospace',
        'font-size': '10',
        'font-weight': '600'
      });
      label.textContent = pin.label;
      g.appendChild(pad); g.appendChild(metal); g.appendChild(label);
      attachPinEvents(g, 'CN4', pin);
      cn4.appendChild(g);
    });

    // Jumpers JP1 e JP3 — literal
    var jp1El = innerSvg.querySelector('#jumperJP1');
    var jp3El = innerSvg.querySelector('#jumperJP3');
    if (opts.jp1) jp1El.classList.add('cut');
    if (opts.jp3) jp3El.classList.add('cut');

    function bindJumper(elJp, key) {
      elJp.addEventListener('click', function (e) {
        e.stopPropagation();
        var cortado = !elJp.classList.contains('cut');
        elJp.classList.toggle('cut', cortado);
        if (typeof opts.onJumperChange === 'function') {
          opts.onJumperChange(key, cortado, jp1El.classList.contains('cut'), jp3El.classList.contains('cut'));
        }
      });
    }
    bindJumper(jp1El, 'JP1');
    bindJumper(jp3El, 'JP3');

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      jp1El: jp1El,
      jp3El: jp3El,
      syncJumpers: function (jp1Cut, jp3Cut) {
        jp1El.classList.toggle('cut', !!jp1Cut);
        jp3El.classList.toggle('cut', !!jp3Cut);
      }
    };
  }

  root.PlacaCP3631575Modulo = {
    pinData: pinData,
    modeloPorJumpers: modeloPorJumpers,
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
