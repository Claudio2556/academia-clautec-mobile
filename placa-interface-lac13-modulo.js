/* =============================================================================
   placa-interface-lac13-modulo.js — Módulo Isolado 100% Fiel à
   placa_interface_electrolux_lac13_64503043.html
   (HT-PCB-008-08213B-D-V01C / LIA-HW-0007 V03 / Código 64503043)
   Preserva literalmente todo o SVG (viewBox="0 0 680 390", <defs>, gradientes,
   filtros, sombras, serigrafias, Frente Verde, Verso Fenolite, conector CN1,
   chicote 6 vias e pinos data-pin para CN3), escopando o CSS apenas dentro
   de .lac13-if-modulo sem alterar o CSS global da bancada.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var STAGE_NAMES = ['CENTRIFUGAÇÃO', 'ENXÁGUE', 'CURTO', 'NORMAL', 'LONGO'];

  var PIN_SPECS = {
    '+5V': {
      title: 'Pino +5V — Alimentação Lógica',
      desc: 'Tensão regulada de +5V DC fornecida pela placa de potência (CN3) para alimentar os CIs 74HC595 e os LEDs SMD.',
      okVal: '+5.0V DC',
      okSub: 'Regulação +5V normal',
      faultVal: '0.0V DC',
      faultSub: 'Sem +5V / Cabo rompido'
    },
    COM: {
      title: 'Pino COM — Referência / GND',
      desc: 'Malha comum de referência (0V / GND) compartilhada entre a placa interface e a placa de potência.',
      okVal: '0.0V (GND)',
      okSub: 'Referência comum OK',
      faultVal: 'OL / Aberto',
      faultSub: 'Mau contato no chicote'
    },
    DATA: {
      title: 'Pino DATA — Dados Seriais (DS)',
      desc: 'Linha de dados seriais enviada aos registradores U1/U2 para acionar os 9 LEDs indicadores do painel.',
      okVal: 'Pulsando 5V',
      okSub: 'Barramento serial ativo',
      faultVal: '0.0V DC',
      faultSub: 'Sem sinal DATA'
    },
    CLK: {
      title: 'Pino CLK — Clock Serial (SHCP)',
      desc: 'Pulso de sincronismo (clock) que desloca os bits de controle pelos registradores da interface.',
      okVal: 'Pulsando 5V',
      okSub: 'Clock de sincronismo OK',
      faultVal: '0.0V DC',
      faultSub: 'Sem pulso CLK'
    },
    SW: {
      title: 'Pino SW — Leitura das 5 Teclas',
      desc: 'Retorno das microchaves táteis (Ligada, Turbo Agitação, Turbo Secagem, Reutilização de Água e Avançar Etapas).',
      okVal: 'Pulsando 5V',
      okSub: 'Varredura de teclas OK',
      faultVal: '0.0V DC',
      faultSub: 'Teclas inoperantes'
    },
    LATCH: {
      title: 'Pino LATCH — Trava de Registro (STCP)',
      desc: 'Pulso de latch que atualiza simultaneamente todas as saídas dos LEDs sem cintilação.',
      okVal: 'Pulsando 5V',
      okSub: 'Atualização de LEDs OK',
      faultVal: '0.0V DC',
      faultSub: 'Sem pulso LATCH'
    }
  };

  // CSS escopado exclusivamente para .lac13-if-modulo (preserva estilos literais da placa)
  var VERBATIM_CSS = [
    '.lac13-if-modulo .lac13-if-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.lac13-if-modulo .tact-btn { cursor: pointer; transition: filter 0.15s ease; }',
    '.lac13-if-modulo .tact-btn:hover { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.9)); }',
    '.lac13-if-modulo .tact-btn:active .btn-cap { fill: #38bdf8; }',
    '.lac13-if-modulo .smd-led-body { fill: #fef08a; stroke: #94a3b8; stroke-width: 0.8; transition: fill 0.18s ease, filter 0.18s ease; }',
    '.lac13-if-modulo .smd-led.on .smd-led-body { fill: #38bdf8; stroke: #e0f2fe; filter: url(#ledGlowBlue); }',
    '.lac13-if-modulo .smd-led.on-green .smd-led-body { fill: #4ade80; stroke: #dcfce7; filter: url(#ledGlowGreen); }',
    '.lac13-if-modulo .smd-led.on-amber .smd-led-body { fill: #fbbf24; stroke: #fef3c7; filter: url(#ledGlowAmber); }',
    '.lac13-if-modulo .pin-hotspot { cursor: pointer; transition: filter 0.15s ease; }',
    '.lac13-if-modulo .pin-hotspot:hover, .lac13-if-modulo .pin-hotspot.active { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.95)); }',
    '.lac13-if-modulo .pin-hotspot:hover .pin-pad, .lac13-if-modulo .pin-hotspot.active .pin-pad { fill: #38bdf8; stroke: #ffffff; }',
    '.lac13-if-modulo .pin-hotspot:hover .pin-pill, .lac13-if-modulo .pin-hotspot.active .pin-pill { fill: rgba(2, 132, 199, 0.95); stroke: #bae6fd; }',
    '.lac13-if-modulo .pin-pill { fill: rgba(15, 23, 42, 0.9); stroke: rgba(148, 163, 184, 0.45); stroke-width: 1; }',
    '.lac13-if-modulo .pin-txt { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9.5px; font-weight: 700; fill: #f1f5f9; pointer-events: none; }'
  ].join('\n');

  // SVG 100% literal de placa_interface_electrolux_lac13_64503043.html (linhas 372-808)
  var VERBATIM_SVG_INNER = [
    '<defs>',
    '  <!-- Front Green Solder-Mask PCB -->',
    '  <linearGradient id="greenPcbGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#16a34a" />',
    '    <stop offset="45%" stop-color="#059669" />',
    '    <stop offset="100%" stop-color="#047857" />',
    '  </linearGradient>',
    '',
    '  <!-- Lighter copper traces under green mask -->',
    '  <linearGradient id="traceGreenGrad" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#34d399" />',
    '    <stop offset="100%" stop-color="#10b981" />',
    '  </linearGradient>',
    '',
    '  <!-- Back Beige Phenolic Substrate -->',
    '  <linearGradient id="phenolicGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#efe3c6" />',
    '    <stop offset="55%" stop-color="#e3d3ae" />',
    '    <stop offset="100%" stop-color="#d2be93" />',
    '  </linearGradient>',
    '',
    '  <!-- Electrolux Orange Specification Sticker -->',
    '  <linearGradient id="orangeLabelGrad" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#fb923c" />',
    '    <stop offset="100%" stop-color="#f97316" />',
    '  </linearGradient>',
    '',
    '  <!-- White Connector Plastic -->',
    '  <linearGradient id="plugWhiteGrad" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#ffffff" />',
    '    <stop offset="65%" stop-color="#e2e8f0" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '',
    '  <!-- LED Glow Filters -->',
    '  <filter id="ledGlowBlue" x="-120%" y="-120%" width="340%" height="340%">',
    '    <feGaussianBlur stdDeviation="4" result="blur" />',
    '    <feMerge>',
    '      <feMergeNode in="blur" />',
    '      <feMergeNode in="SourceGraphic" />',
    '    </feMerge>',
    '  </filter>',
    '',
    '  <filter id="ledGlowGreen" x="-120%" y="-120%" width="340%" height="340%">',
    '    <feGaussianBlur stdDeviation="4" result="blur" />',
    '    <feMerge>',
    '      <feMergeNode in="blur" />',
    '      <feMergeNode in="SourceGraphic" />',
    '    </feMerge>',
    '  </filter>',
    '',
    '  <filter id="ledGlowAmber" x="-120%" y="-120%" width="340%" height="340%">',
    '    <feGaussianBlur stdDeviation="4" result="blur" />',
    '    <feMerge>',
    '      <feMergeNode in="blur" />',
    '      <feMergeNode in="SourceGraphic" />',
    '    </feMerge>',
    '  </filter>',
    '',
    '  <filter id="boardShadow" x="-8%" y="-8%" width="118%" height="118%">',
    '    <feDropShadow dx="3" dy="8" stdDeviation="6" flood-color="#000000" flood-opacity="0.55" />',
    '  </filter>',
    '',
    '  <!-- Reusable 16-pin SMD Shift Register IC -->',
    '  <g id="smdIc16">',
    '    <g fill="#e2e8f0">',
    '      <rect x="4"  y="-4" width="3" height="5" />',
    '      <rect x="10" y="-4" width="3" height="5" />',
    '      <rect x="16" y="-4" width="3" height="5" />',
    '      <rect x="22" y="-4" width="3" height="5" />',
    '      <rect x="28" y="-4" width="3" height="5" />',
    '      <rect x="34" y="-4" width="3" height="5" />',
    '      <rect x="40" y="-4" width="3" height="5" />',
    '      <rect x="46" y="-4" width="3" height="5" />',
    '    </g>',
    '    <g fill="#e2e8f0">',
    '      <rect x="4"  y="21" width="3" height="5" />',
    '      <rect x="10" y="21" width="3" height="5" />',
    '      <rect x="16" y="21" width="3" height="5" />',
    '      <rect x="22" y="21" width="3" height="5" />',
    '      <rect x="28" y="21" width="3" height="5" />',
    '      <rect x="34" y="21" width="3" height="5" />',
    '      <rect x="40" y="21" width="3" height="5" />',
    '      <rect x="46" y="21" width="3" height="5" />',
    '    </g>',
    '    <rect x="0" y="0" width="53" height="22" rx="2" fill="#18181b" stroke="#3f3f46" stroke-width="1" />',
    '    <circle cx="7" cy="15" r="2.2" fill="#3f3f46" />',
    '  </g>',
    '',
    '  <!-- Reusable Tactile Micro-switch -->',
    '  <g id="tactSwitchShape">',
    '    <rect x="-4" y="4"  width="5" height="4" fill="#e2e8f0" />',
    '    <rect x="-4" y="18" width="5" height="4" fill="#e2e8f0" />',
    '    <rect x="25" y="4"  width="5" height="4" fill="#e2e8f0" />',
    '    <rect x="25" y="18" width="5" height="4" fill="#e2e8f0" />',
    '    <rect x="0" y="0" width="26" height="26" rx="3" fill="#27272a" stroke="#52525b" stroke-width="1.2" />',
    '    <circle cx="4" cy="4" r="1.3" fill="#94a3b8" />',
    '    <circle cx="22" cy="4" r="1.3" fill="#94a3b8" />',
    '    <circle cx="4" cy="22" r="1.3" fill="#94a3b8" />',
    '    <circle cx="22" cy="22" r="1.3" fill="#94a3b8" />',
    '    <circle class="btn-cap" cx="13" cy="13" r="6.8" fill="#18181b" stroke="#71717a" stroke-width="1.2" />',
    '  </g>',
    '</defs>',
    '',
    '<!-- ================= FRONT VIEW: GREEN SOLDER-MASK PCB (180° CLOCKWISE) ================= -->',
    '<g id="front-pcb-view" filter="url(#boardShadow)">',
    '  <!-- Green PCB positioned on the right (x=230..645, y=34..354) with beveled top-right corner -->',
    '  <path d="M 230 46 Q 230 34 242 34 L 615 34 L 645 64 L 645 342 Q 645 354 633 354 L 242 354 Q 230 354 230 342 Z"',
    '        fill="url(#greenPcbGrad)" stroke="#065f46" stroke-width="2" />',
    '',
    '  <!-- Subtle copper traces -->',
    '  <g stroke="url(#traceGreenGrad)" stroke-width="2" fill="none" opacity="0.52">',
    '    <path d="M 272 64 L 330 64 L 368 112 L 485 112" />',
    '    <path d="M 272 154 L 348 154 L 392 192 L 460 192" />',
    '    <path d="M 272 244 L 352 244 L 388 214 L 478 214" />',
    '    <path d="M 380 284 L 442 284 L 478 242 L 548 242" />',
    '    <path d="M 480 86 L 548 86" />',
    '    <path d="M 480 162 L 548 162" />',
    '    <path d="M 480 306 L 548 306" />',
    '  </g>',
    '',
    '  <!-- White-ring mounting holes -->',
    '  <g>',
    '    <circle cx="386" cy="96" r="13" fill="none" stroke="#ecfdf5" stroke-width="2" opacity="0.9" />',
    '    <circle cx="386" cy="96" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="496" cy="96" r="13" fill="none" stroke="#ecfdf5" stroke-width="2" opacity="0.9" />',
    '    <circle cx="496" cy="96" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="384" cy="272" r="13" fill="none" stroke="#ecfdf5" stroke-width="2" opacity="0.9" />',
    '    <circle cx="384" cy="272" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="496" cy="284" r="13" fill="none" stroke="#ecfdf5" stroke-width="2" opacity="0.9" />',
    '    <circle cx="496" cy="284" r="8.5" fill="#090f1d" />',
    '  </g>',
    '',
    '  <!-- Central 16-pin SMD Shift-Register ICs (U1 and U2) -->',
    '  <g transform="translate(382, 186)">',
    '    <use href="#smdIc16" />',
    '    <text x="26" y="36" text-anchor="middle" fill="#d1fae5" font-family="ui-monospace, monospace" font-size="8" font-weight="700">U1</text>',
    '  </g>',
    '  <g transform="translate(454, 186)">',
    '    <use href="#smdIc16" />',
    '    <text x="26" y="36" text-anchor="middle" fill="#d1fae5" font-family="ui-monospace, monospace" font-size="8" font-weight="700">U2</text>',
    '  </g>',
    '',
    '  <!-- SMD Resistors & Capacitors -->',
    '  <g fill="#18181b" stroke="#cbd5e1" stroke-width="0.8">',
    '    <rect x="404" y="146" width="12" height="6" rx="1" />',
    '    <rect x="432" y="146" width="12" height="6" rx="1" />',
    '    <rect x="460" y="146" width="12" height="6" rx="1" />',
    '    <rect x="404" y="242" width="12" height="6" rx="1" />',
    '    <rect x="432" y="242" width="12" height="6" rx="1" />',
    '    <rect x="460" y="242" width="12" height="6" rx="1" />',
    '  </g>',
    '',
    '  <!-- LADO ESQUERDO DA PLACA (JUNTO AO CONECTOR CN1/CN3): 5 LEDS + AVANÇAR -->',
    '  <g class="smd-led" id="led-stg-0" transform="translate(262, 52)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '    <text x="15" y="10.5" text-anchor="start" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">CENTRIFUGAÇÃO</text>',
    '  </g>',
    '',
    '  <g class="smd-led" id="led-stg-1" transform="translate(262, 96)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '    <text x="15" y="10.5" text-anchor="start" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">ENXÁGUE</text>',
    '  </g>',
    '',
    '  <g class="smd-led" id="led-stg-2" transform="translate(262, 140)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '    <text x="15" y="10.5" text-anchor="start" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">CURTO</text>',
    '  </g>',
    '',
    '  <g class="smd-led" id="led-stg-3" transform="translate(262, 184)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '    <text x="15" y="10.5" text-anchor="start" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">NORMAL</text>',
    '  </g>',
    '',
    '  <g class="smd-led" id="led-stg-4" transform="translate(262, 228)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '    <text x="15" y="10.5" text-anchor="start" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">LONGO</text>',
    '  </g>',
    '',
    '  <!-- BOTÃO ABAIXO DOS 5 LEDS: AVANÇAR ETAPAS (SW5) -->',
    '  <g class="tact-btn" data-btn="advance" transform="translate(268, 276)">',
    '    <use href="#tactSwitchShape" />',
    '    <text x="13" y="38" text-anchor="middle" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">AVANÇAR</text>',
    '    <text x="13" y="47" text-anchor="middle" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">ETAPAS</text>',
    '  </g>',
    '',
    '  <!-- LADO DIREITO DA PLACA: 4 PARES VERTICAIS DE BOTÃO + LED DEDICADO -->',
    '  <g class="tact-btn" data-btn="ligada" transform="translate(558, 66)">',
    '    <use href="#tactSwitchShape" />',
    '    <text x="-8" y="16" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="8" font-weight="700">LIGADA</text>',
    '  </g>',
    '  <g class="smd-led" id="led-ligada" transform="translate(606, 72)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '  </g>',
    '',
    '  <g class="tact-btn" data-btn="turboAgit" transform="translate(558, 138)">',
    '    <use href="#tactSwitchShape" />',
    '    <text x="-8" y="12" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">TURBO</text>',
    '    <text x="-8" y="21" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">AGITAÇÃO</text>',
    '  </g>',
    '  <g class="smd-led" id="led-turbo-agit" transform="translate(606, 144)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '  </g>',
    '',
    '  <g class="tact-btn" data-btn="turboSec" transform="translate(558, 210)">',
    '    <use href="#tactSwitchShape" />',
    '    <text x="-8" y="12" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">TURBO</text>',
    '    <text x="-8" y="21" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">SECAGEM</text>',
    '  </g>',
    '  <g class="smd-led" id="led-turbo-sec" transform="translate(606, 216)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '  </g>',
    '',
    '  <g class="tact-btn" data-btn="reuso" transform="translate(558, 282)">',
    '    <use href="#tactSwitchShape" />',
    '    <text x="-8" y="12" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">REUTILIZ.</text>',
    '    <text x="-8" y="21" text-anchor="end" fill="#ecfdf5" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">DE ÁGUA</text>',
    '  </g>',
    '  <g class="smd-led" id="led-reuso" transform="translate(606, 288)">',
    '    <rect class="smd-led-body" x="0" y="0" width="9" height="14" rx="2" />',
    '  </g>',
    '',
    '  <!-- White 6-pin header CN1 on the LEFT edge of the PCB -->',
    '  <rect x="220" y="152" width="16" height="72" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" />',
    '</g>',
    '',
    '<!-- ================= BACK VIEW: BEIGE PHENOLIC PCB (180° CLOCKWISE) ================= -->',
    '<g id="back-pcb-view" style="display:none;" filter="url(#boardShadow)">',
    '  <path d="M 230 46 Q 230 34 242 34 L 615 34 L 645 64 L 645 342 Q 645 354 633 354 L 242 354 Q 230 354 230 342 Z"',
    '        fill="url(#phenolicGrad)" stroke="#bfa87a" stroke-width="2" />',
    '',
    '  <g fill="#c8b080" opacity="0.35" font-family="serif" font-size="22" font-weight="700">',
    '    <text x="315" y="195">73</text>',
    '    <text x="515" y="195">73</text>',
    '    <text x="425" y="336">73</text>',
    '  </g>',
    '',
    '  <g>',
    '    <circle cx="336" cy="84" r="14" fill="none" stroke="#78716c" stroke-width="1.3" />',
    '    <circle cx="336" cy="84" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="486" cy="104" r="14" fill="none" stroke="#78716c" stroke-width="1.3" />',
    '    <circle cx="486" cy="104" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="336" cy="284" r="14" fill="none" stroke="#78716c" stroke-width="1.3" />',
    '    <circle cx="336" cy="284" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="442" cy="300" r="14" fill="none" stroke="#78716c" stroke-width="1.3" />',
    '    <circle cx="442" cy="300" r="8.5" fill="#090f1d" />',
    '',
    '    <circle cx="486" cy="284" r="14" fill="none" stroke="#78716c" stroke-width="1.3" />',
    '    <circle cx="486" cy="284" r="8.5" fill="#090f1d" />',
    '  </g>',
    '',
    '  <g stroke="#57534e" stroke-width="1.1" fill="none" font-family="ui-monospace, monospace" font-size="10" font-weight="700">',
    '    <rect x="536" y="256" width="26" height="28" />',
    '    <text x="549" y="274" text-anchor="middle" fill="#44403c" stroke="none">QC</text>',
    '',
    '    <rect x="572" y="256" width="26" height="28" />',
    '    <text x="585" y="274" text-anchor="middle" fill="#44403c" stroke="none">QC</text>',
    '',
    '    <rect x="554" y="206" width="44" height="32" />',
    '    <text x="576" y="226" text-anchor="middle" fill="#44403c" stroke="none">CODE</text>',
    '',
    '    <rect x="522" y="212" width="22" height="18" />',
    '    <text x="533" y="224" text-anchor="middle" fill="#44403c" stroke="none" font-size="8.5">ICT</text>',
    '',
    '    <rect x="484" y="216" width="28" height="14" />',
    '    <text x="498" y="226" text-anchor="middle" fill="#44403c" stroke="none" font-size="8.5">PbF</text>',
    '  </g>',
    '',
    '  <g fill="#44403c" font-family="ui-monospace, monospace" font-weight="700">',
    '    <text x="320" y="58" font-size="11.5" letter-spacing="0.5">LIA - HW-0007 V03</text>',
    '    <text x="320" y="324" font-size="11.5" letter-spacing="0.4">HT-PCB-008-08213B-D-V01C</text>',
    '    <text x="320" y="340" font-size="11.5" letter-spacing="0.4">DATE: 2014.12.25</text>',
    '  </g>',
    '',
    '  <g transform="translate(504, 154)">',
    '    <rect x="0" y="0" width="94" height="32" rx="2" fill="#ffffff" stroke="#d6d3d1" stroke-width="0.8" />',
    '    <text x="47" y="11" text-anchor="middle" fill="#18181b" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">027216251381504</text>',
    '    <g fill="#18181b">',
    '      <rect x="8"  y="14" width="2" height="14" />',
    '      <rect x="12" y="14" width="1" height="14" />',
    '      <rect x="15" y="14" width="3" height="14" />',
    '      <rect x="20" y="14" width="1" height="14" />',
    '      <rect x="24" y="14" width="2" height="14" />',
    '      <rect x="28" y="14" width="3" height="14" />',
    '      <rect x="33" y="14" width="1" height="14" />',
    '      <rect x="36" y="14" width="2" height="14" />',
    '      <rect x="41" y="14" width="3" height="14" />',
    '      <rect x="46" y="14" width="1" height="14" />',
    '      <rect x="49" y="14" width="2" height="14" />',
    '      <rect x="54" y="14" width="1" height="14" />',
    '      <rect x="57" y="14" width="3" height="14" />',
    '      <rect x="62" y="14" width="2" height="14" />',
    '      <rect x="66" y="14" width="1" height="14" />',
    '      <rect x="69" y="14" width="3" height="14" />',
    '      <rect x="74" y="14" width="2" height="14" />',
    '      <rect x="78" y="14" width="1" height="14" />',
    '      <rect x="81" y="14" width="3" height="14" />',
    '      <rect x="86" y="14" width="1" height="14" />',
    '    </g>',
    '  </g>',
    '',
    '  <g transform="translate(332, 152)">',
    '    <rect x="0" y="0" width="136" height="76" rx="2" fill="url(#orangeLabelGrad)" stroke="#c2410c" stroke-width="1" />',
    '    <g stroke="#431407" stroke-width="0.7" fill="none">',
    '      <rect x="4" y="4" width="128" height="68" />',
    '      <line x1="4" y1="16" x2="132" y2="16" />',
    '      <line x1="4" y1="27" x2="132" y2="27" />',
    '      <line x1="4" y1="38" x2="132" y2="38" />',
    '      <line x1="4" y1="49" x2="132" y2="49" />',
    '      <line x1="4" y1="60" x2="132" y2="60" />',
    '      <line x1="56" y1="16" x2="56" y2="72" />',
    '    </g>',
    '    <g fill="#290d04" font-family="system-ui, sans-serif" font-size="7.5" font-weight="700">',
    '      <text x="10" y="13" font-size="8.5" font-weight="800">Electrolux</text>',
    '      <text x="8" y="24">Tensao</text>',
    '      <text x="62" y="24" font-family="ui-monospace, monospace">127V/220V</text>',
    '      <text x="8" y="35">Freq</text>',
    '      <text x="62" y="35" font-family="ui-monospace, monospace">50/60Hz</text>',
    '      <text x="8" y="46">Cod</text>',
    '      <text x="62" y="46" font-family="ui-monospace, monospace">64503043</text>',
    '      <text x="8" y="57">Ver Soft</text>',
    '      <text x="62" y="57" font-family="ui-monospace, monospace">V01C</text>',
    '      <text x="8" y="68">Data</text>',
    '      <text x="62" y="68" font-family="ui-monospace, monospace">25/06/2018</text>',
    '    </g>',
    '  </g>',
    '',
    '  <g fill="#292524" font-family="ui-monospace, monospace" font-size="8" font-weight="800">',
    '    <text x="242" y="146" text-anchor="start">CN1</text>',
    '    <text x="244" y="161" text-anchor="start">+5V</text>',
    '    <text x="244" y="172" text-anchor="start">COM</text>',
    '    <text x="244" y="183" text-anchor="start">DATA</text>',
    '    <text x="244" y="194" text-anchor="start">CLK</text>',
    '    <text x="244" y="205" text-anchor="start">SW</text>',
    '    <text x="244" y="216" text-anchor="start">LATCH</text>',
    '  </g>',
    '',
    '  <rect x="220" y="152" width="16" height="72" rx="2" fill="#f8fafc" stroke="#a8a29e" stroke-width="1.2" />',
    '</g>',
    '',
    '<!-- ================= 6-WIRE RIBBON HARNESS & CN3 PLUG ON THE LEFT SIDE ================= -->',
    '<g id="ribbon-and-plug">',
    '  <g fill="none" stroke-linecap="round">',
    '    <path d="M 220 160 C 122 142, 62 192, 62 302" stroke="#cbd5e1" stroke-width="3.6" />',
    '    <path d="M 220 160 C 122 142, 62 192, 62 302" stroke="#f8fafc" stroke-width="1.4" />',
    '',
    '    <path d="M 220 171 C 128 154, 77 200, 77 302" stroke="#94a3b8" stroke-width="3.6" />',
    '    <path d="M 220 171 C 128 154, 77 200, 77 302" stroke="#e2e8f0" stroke-width="1.4" />',
    '',
    '    <path d="M 220 182 C 134 166, 92 208, 92 302" stroke="#cbd5e1" stroke-width="3.6" />',
    '    <path d="M 220 182 C 134 166, 92 208, 92 302" stroke="#f8fafc" stroke-width="1.4" />',
    '',
    '    <path d="M 220 193 C 140 178, 107 216, 107 302" stroke="#94a3b8" stroke-width="3.6" />',
    '    <path d="M 220 193 C 140 178, 107 216, 107 302" stroke="#e2e8f0" stroke-width="1.4" />',
    '',
    '    <path d="M 220 204 C 146 190, 122 224, 122 302" stroke="#cbd5e1" stroke-width="3.6" />',
    '    <path d="M 220 204 C 146 190, 122 224, 122 302" stroke="#f8fafc" stroke-width="1.4" />',
    '',
    '    <path d="M 220 215 C 152 202, 137 232, 137 302" stroke="#94a3b8" stroke-width="3.6" />',
    '    <path d="M 220 215 C 152 202, 137 232, 137 302" stroke="#e2e8f0" stroke-width="1.4" />',
    '  </g>',
    '',
    '  <g id="cn3-plug" filter="url(#boardShadow)">',
    '    <rect x="48" y="300" width="104" height="44" rx="4" fill="url(#plugWhiteGrad)" stroke="#94a3b8" stroke-width="1.5" />',
    '    <rect x="82" y="296" width="36" height="8" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1" />',
    '    <text x="100" y="336" text-anchor="middle" fill="#475569" font-family="ui-monospace, monospace" font-size="9" font-weight="800">CONECTOR → CN3</text>',
    '  </g>',
    '',
    '  <!-- Interactive Pin Hotspots (data-pin) -->',
    '  <g class="pin-hotspot" data-pin="+5V">',
    '    <rect class="pin-pad" x="57" y="308" width="10" height="16" rx="2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1" />',
    '    <rect class="pin-pill" x="14" y="256" width="44" height="18" rx="5" />',
    '    <text class="pin-txt" x="36" y="268" text-anchor="middle">+5V</text>',
    '  </g>',
    '',
    '  <g class="pin-hotspot" data-pin="COM">',
    '    <rect class="pin-pad" x="72" y="308" width="10" height="16" rx="2" fill="#64748b" stroke="#1e293b" stroke-width="1" />',
    '    <rect class="pin-pill" x="14" y="280" width="44" height="18" rx="5" />',
    '    <text class="pin-txt" x="36" y="292" text-anchor="middle">COM</text>',
    '  </g>',
    '',
    '  <g class="pin-hotspot" data-pin="DATA">',
    '    <rect class="pin-pad" x="87" y="308" width="10" height="16" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="1" />',
    '    <rect class="pin-pill" x="24" y="352" width="48" height="18" rx="5" />',
    '    <text class="pin-txt" x="48" y="364" text-anchor="middle">DATA</text>',
    '  </g>',
    '',
    '  <g class="pin-hotspot" data-pin="CLK">',
    '    <rect class="pin-pad" x="102" y="308" width="10" height="16" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="1" />',
    '    <rect class="pin-pill" x="78" y="352" width="44" height="18" rx="5" />',
    '    <text class="pin-txt" x="100" y="364" text-anchor="middle">CLK</text>',
    '  </g>',
    '',
    '  <g class="pin-hotspot" data-pin="SW">',
    '    <rect class="pin-pad" x="117" y="308" width="10" height="16" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1" />',
    '    <rect class="pin-pill" x="128" y="352" width="40" height="18" rx="5" />',
    '    <text class="pin-txt" x="148" y="364" text-anchor="middle">SW</text>',
    '  </g>',
    '',
    '  <g class="pin-hotspot" data-pin="LATCH">',
    '    <rect class="pin-pad" x="132" y="308" width="10" height="16" rx="2" fill="#22c55e" stroke="#14532d" stroke-width="1" />',
    '    <rect class="pin-pill" x="142" y="276" width="52" height="18" rx="5" />',
    '    <text class="pin-txt" x="168" y="288" text-anchor="middle">LATCH</text>',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilosETooltip() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'lac13-if-modulo-style';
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
          '<span class="pin-tooltip-name" id="ttName">+5V</span>' +
          '<span class="pin-tooltip-conn" id="ttConn">CN3</span>' +
        '</div>' +
        '<div class="pin-tooltip-desc" id="ttDesc"></div>' +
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
    var tt = document.getElementById('pinTooltip');
    if (tt) tt.classList.remove('visible');
  }

  function positionTooltip(e) {
    var tt = document.getElementById('pinTooltip');
    if (!tt) return;
    var x = e.clientX;
    var y = e.clientY;
    var pad = 140;
    if (x < pad) x = pad;
    if (x > window.innerWidth - pad) x = window.innerWidth - pad;
    if (y < 110) {
      tt.style.transform = 'translate(-50%, 18px) scale(1)';
    } else {
      tt.style.transform = 'translate(-50%, -115%) scale(1)';
    }
    tt.style.left = x + 'px';
    tt.style.top = y + 'px';
  }

  /**
   * Monta o SVG 100% literal (viewBox="0 0 680 390") dentro de um container SVG da bancada.
   * @param {Object} opts { width, height, getState, onButton, onPinInspect }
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

    var wrap = createSvgEl('g', { 'class': 'lac13-if-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'lac13-if-svg',
      x: 0,
      y: 0,
      width: opts.width || 256,
      height: opts.height || 147,
      viewBox: '0 0 680 390',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = VERBATIM_SVG_INNER;

    var frontView = innerSvg.querySelector('#front-pcb-view');
    var backView = innerSvg.querySelector('#back-pcb-view');
    var allLeds = innerSvg.querySelectorAll('.smd-led');
    var ledLigada = innerSvg.querySelector('#led-ligada');
    var ledTurboAgit = innerSvg.querySelector('#led-turbo-agit');
    var ledTurboSec = innerSvg.querySelector('#led-turbo-sec');
    var ledReuso = innerSvg.querySelector('#led-reuso');
    var stageLeds = [
      innerSvg.querySelector('#led-stg-0'),
      innerSvg.querySelector('#led-stg-1'),
      innerSvg.querySelector('#led-stg-2'),
      innerSvg.querySelector('#led-stg-3'),
      innerSvg.querySelector('#led-stg-4')
    ];

    // Botões táteis da face verde
    var tactBtns = innerSvg.querySelectorAll('.tact-btn');
    for (var i = 0; i < tactBtns.length; i++) (function (btnEl) {
      btnEl.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        e.stopPropagation();
        var action = btnEl.getAttribute('data-btn');
        if (typeof opts.onButton === 'function') opts.onButton(action);
      });
    })(tactBtns[i]);

    // Hotspots dos 6 pinos CN3 (+5V, COM, DATA, CLK, SW, LATCH)
    var pinHotspots = innerSvg.querySelectorAll('.pin-hotspot');
    function showPinTooltip(e, pin) {
      var spec = PIN_SPECS[pin];
      if (!spec) return;
      var st = (typeof opts.getState === 'function') ? opts.getState() : null;
      var fault = st ? !st.alimentada : false;
      var tt = garantirEstilosETooltip();
      document.getElementById('ttName').textContent = pin;
      document.getElementById('ttConn').textContent = 'CN3';
      document.getElementById('ttDesc').textContent = spec.desc;
      var ttNote = document.getElementById('ttNote');
      ttNote.textContent = fault
        ? ('Leitura: ' + spec.faultVal + ' • ' + spec.faultSub)
        : ('Leitura: ' + spec.okVal + ' • ' + spec.okSub);
      ttNote.style.display = 'block';
      positionTooltip(e);
      tt.classList.add('visible');
    }

    for (var j = 0; j < pinHotspots.length; j++) (function (pinEl) {
      var pin = pinEl.getAttribute('data-pin');
      pinEl.addEventListener('mouseenter', function (e) { showPinTooltip(e, pin); });
      pinEl.addEventListener('mousemove', function (e) { positionTooltip(e); });
      pinEl.addEventListener('mouseleave', function () {
        if (activePinEl !== pinEl) hideTooltip();
      });
      pinEl.addEventListener('click', function (e) {
        if (typeof opts.onPinClick === 'function' && opts.onPinClick(pin, e)) return;
        e.stopPropagation();
        if (activePinEl && activePinEl !== pinEl) activePinEl.classList.remove('active');
        if (activePinEl === pinEl) {
          pinEl.classList.remove('active');
          activePinEl = null;
          hideTooltip();
        } else {
          pinEl.classList.add('active');
          activePinEl = pinEl;
          showPinTooltip(e, pin);
        }
      });
    })(pinHotspots[j]);

    function syncEstado(st) {
      st = st || {};
      var side = st.viewSide === 'back' ? 'back' : 'front';
      if (frontView) frontView.style.display = side === 'front' ? 'block' : 'none';
      if (backView) backView.style.display = side === 'back' ? 'block' : 'none';

      for (var k = 0; k < allLeds.length; k++) {
        allLeds[k].classList.remove('on', 'on-green', 'on-amber');
      }
      if (!st.alimentada) return;

      // Autoteste real de energização: acende TODOS os 9 LEDs SMD e depois apaga (Standby)
      if ((st.bootTimer || 0) > 0) {
        if (ledLigada) ledLigada.classList.add('on-green');
        if (ledTurboAgit) ledTurboAgit.classList.add('on-amber');
        if (ledTurboSec) ledTurboSec.classList.add('on-amber');
        if (ledReuso) ledReuso.classList.add('on');
        for (var s = 0; s < stageLeds.length; s++) {
          if (stageLeds[s]) stageLeds[s].classList.add('on');
        }
        return;
      }

      if (!st.ligada) return;

      if (ledLigada) ledLigada.classList.add('on-green');
      if (st.turboAgit && ledTurboAgit) ledTurboAgit.classList.add('on-amber');
      if (st.turboSec && ledTurboSec) ledTurboSec.classList.add('on-amber');
      if (st.reusoAgua && ledReuso) ledReuso.classList.add('on');
      var idx = typeof st.etapaIdx === 'number' ? st.etapaIdx : 3;
      if (stageLeds[idx]) stageLeds[idx].classList.add('on');
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.PlacaInterfaceLAC13Modulo = {
    STAGE_NAMES: STAGE_NAMES,
    PIN_SPECS: PIN_SPECS,
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
