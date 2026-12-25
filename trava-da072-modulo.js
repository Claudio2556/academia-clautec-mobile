/* =============================================================================
   trava-da072-modulo.js — Módulo Isolado 100% Fiel à
   trava_de_seguran_a_da072_lac13.html
   Preserva literalmente todo o SVG (viewBox="0 0 640 480", <defs>,
   #da072-root, #latch-bolt-group, #ptc-amber-glow, #status-led-dot,
   #fault-frame, conector 4 vias ECO/COM/IN0/AUX, microswitch LID_1/LID_2)
   e o CSS escopado para integração limpa na Bancada Virtual.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    ".da072-modulo .da072-svg { width: 100%; height: 100%; display: block; overflow: visible; }",
    ".da072-modulo .hotspot { cursor: pointer; transition: filter 0.15s ease; }",
    ".da072-modulo .hotspot:hover, .da072-modulo .hotspot.active { filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.95)); }",
    ".da072-modulo .pin-label-pill { fill: rgba(15, 23, 42, 0.88); stroke: rgba(148, 163, 184, 0.45); stroke-width: 1; transition: stroke 0.15s ease, fill 0.15s ease; }",
    ".da072-modulo .hotspot:hover .pin-label-pill, .da072-modulo .hotspot.active .pin-label-pill { fill: rgba(2, 132, 199, 0.92); stroke: #bae6fd; }",
    ".da072-modulo .pin-label-txt { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; fill: #e2e8f0; pointer-events: none; }",
    ".da072-modulo #latch-bolt-group { transform-box: fill-box; transform-origin: center; transition: transform 0.42s cubic-bezier(0.32, 1.08, 0.5, 1); }",
    ".da072-modulo.state-open #latch-bolt-group { transform: translate(0px, 0px); }",
    ".da072-modulo.state-closed #latch-bolt-group { transform: translate(16px, 0px); }",
    ".da072-modulo.state-locked #latch-bolt-group { transform: translate(28px, 0px); }",
    ".da072-modulo.state-fault #latch-bolt-group { transform: translate(10px, 0px); }",
    ".da072-modulo #ptc-amber-glow { opacity: 0; transition: opacity 0.35s ease; pointer-events: none; }",
    ".da072-modulo.state-locked #ptc-amber-glow { opacity: 1; animation: da072PtcPulse 1.2s ease-in-out infinite alternate; }",
    "@keyframes da072PtcPulse { from { opacity: 0.65; } to { opacity: 1; } }",
    ".da072-modulo #status-led-dot { fill: #334155; transition: fill 0.25s ease, filter 0.25s ease; }",
    ".da072-modulo.state-closed #status-led-dot { fill: #f59e0b; filter: drop-shadow(0 0 6px #f59e0b); }",
    ".da072-modulo.state-locked #status-led-dot { fill: #22c55e; filter: drop-shadow(0 0 8px #22c55e); }",
    ".da072-modulo.state-fault #status-led-dot { fill: #ef4444; filter: drop-shadow(0 0 8px #ef4444); }",
    ".da072-modulo #fault-frame { opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }",
    ".da072-modulo.state-fault #fault-frame { opacity: 0.9; animation: da072PulseAlert 0.85s infinite; }",
    "@keyframes da072PulseAlert { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }"
  ].join('\n');

  // SVG 100% literal de trava_de_seguran_a_da072_lac13.html (linhas 369-584)
  var VERBATIM_SVG_INNER = [
    '<defs>',
    '  <linearGradient id="creamBase" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="55%" stop-color="#eeecdf" />',
    '    <stop offset="100%" stop-color="#d2ceb9" />',
    '  </linearGradient>',
    '  <linearGradient id="slateBody" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#64748b" />',
    '    <stop offset="40%" stop-color="#4b5563" />',
    '    <stop offset="100%" stop-color="#334155" />',
    '  </linearGradient>',
    '  <linearGradient id="slateDark" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#475569" />',
    '    <stop offset="100%" stop-color="#293548" />',
    '  </linearGradient>',
    '  <linearGradient id="rustConn" x1="0%" y1="0%" x2="0%" y2="100%">',
    '    <stop offset="0%" stop-color="#b45309" />',
    '    <stop offset="42%" stop-color="#9a3412" />',
    '    <stop offset="100%" stop-color="#6c220c" />',
    '  </linearGradient>',
    '  <linearGradient id="goldBrass" x1="0%" y1="0%" x2="100%" y2="100%">',
    '    <stop offset="0%" stop-color="#fef08a" />',
    '    <stop offset="45%" stop-color="#eab308" />',
    '    <stop offset="100%" stop-color="#a16207" />',
    '  </linearGradient>',
    '  <radialGradient id="ptcGlowGrad" cx="50%" cy="50%" r="50%">',
    '    <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95" />',
    '    <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.72" />',
    '    <stop offset="100%" stop-color="#ea580c" stop-opacity="0" />',
    '  </radialGradient>',
    '  <filter id="dropShadow" x="-12%" y="-12%" width="128%" height="128%">',
    '    <feDropShadow dx="4" dy="10" stdDeviation="8" flood-color="#000000" flood-opacity="0.6" />',
    '  </filter>',
    '</defs>',
    '<ellipse cx="322" cy="282" rx="238" ry="118" fill="#000000" opacity="0.38" transform="rotate(30 322 282)" />',
    '<g id="da072-root" transform="translate(320, 232) rotate(32) translate(-290, -108)" filter="url(#dropShadow)">',
    '  <g id="cream-mount-left">',
    '    <path d="M 18 46 Q 18 22 44 22 L 152 22 L 152 174 L 44 174 Q 18 174 18 150 Z" fill="url(#creamBase)" stroke="#c7c3ad" stroke-width="1.6" />',
    '    <circle cx="52" cy="48" r="14" fill="#d8d4c2" stroke="#a8a29e" stroke-width="1.2" />',
    '    <circle cx="52" cy="48" r="9.5" fill="#0b1220" stroke="#94a3b8" stroke-width="1.4" />',
    '    <circle cx="52" cy="148" r="14" fill="#d8d4c2" stroke="#a8a29e" stroke-width="1.2" />',
    '    <circle cx="52" cy="148" r="9.5" fill="#0b1220" stroke="#94a3b8" stroke-width="1.4" />',
    '  </g>',
    '  <g id="black-latch-guide">',
    '    <path d="M 32 54 L 146 54 L 146 142 L 32 142 Z" fill="#18181b" stroke="#3f3f46" stroke-width="1.6" />',
    '    <rect x="64" y="42" width="38" height="12" rx="2" fill="#27272a" stroke="#3f3f46" stroke-width="1" />',
    '    <rect x="64" y="142" width="38" height="12" rx="2" fill="#27272a" stroke="#3f3f46" stroke-width="1" />',
    '    <rect x="54" y="68" width="76" height="60" rx="4" fill="#09090b" stroke="#27272a" stroke-width="1.5" />',
    '    <g id="latch-bolt-group">',
    '      <rect x="58" y="76" width="38" height="44" rx="4" fill="#334155" stroke="#94a3b8" stroke-width="1.4" />',
    '      <line x1="66" y1="84" x2="66" y2="112" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" opacity="0.7" />',
    '      <line x1="76" y1="84" x2="76" y2="112" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" opacity="0.7" />',
    '    </g>',
    '  </g>',
    '  <rect x="148" y="26" width="288" height="156" rx="8" fill="url(#creamBase)" stroke="#c7c3ad" stroke-width="1.4" />',
    '  <rect x="144" y="34" width="290" height="132" rx="6" fill="url(#rustConn)" stroke="#7c2d12" stroke-width="1.4" />',
    '  <g id="connector-4way">',
    '    <rect x="158" y="160" width="150" height="68" rx="4" fill="url(#rustConn)" stroke="#6c220c" stroke-width="1.6" />',
    '    <rect x="158" y="148" width="150" height="46" rx="3" fill="url(#slateDark)" stroke="#1e293b" stroke-width="1.4" />',
    '    <line x1="195.5" y1="150" x2="195.5" y2="226" stroke="#1e293b" stroke-width="2.2" />',
    '    <line x1="233" y1="150" x2="233" y2="226" stroke="#1e293b" stroke-width="2.2" />',
    '    <line x1="270.5" y1="150" x2="270.5" y2="226" stroke="#1e293b" stroke-width="2.2" />',
    '    <text x="176" y="172" text-anchor="middle" fill="#f1f5f9" font-family="ui-monospace, monospace" font-size="13" font-weight="700">1</text>',
    '    <text x="214" y="172" text-anchor="middle" fill="#f1f5f9" font-family="ui-monospace, monospace" font-size="13" font-weight="700">2</text>',
    '    <text x="251" y="172" text-anchor="middle" fill="#f1f5f9" font-family="ui-monospace, monospace" font-size="13" font-weight="700">3</text>',
    '    <text x="289" y="172" text-anchor="middle" fill="#f1f5f9" font-family="ui-monospace, monospace" font-size="13" font-weight="700">4</text>',
    '    <g id="slot-1-empty">',
    '      <rect x="163" y="192" width="26" height="32" rx="2" fill="rgba(0,0,0,0.45)" />',
    '    </g>',
    '    <g class="hotspot" data-pin="ECO">',
    '      <rect x="201" y="192" width="26" height="32" rx="2" fill="rgba(0,0,0,0.22)" />',
    '      <rect x="209" y="196" width="10" height="24" rx="1.5" fill="url(#goldBrass)" stroke="#713f12" stroke-width="1" />',
    '      <circle cx="214" cy="214" r="2.2" fill="#1e293b" />',
    '    </g>',
    '    <g class="hotspot" data-pin="COM">',
    '      <rect x="238" y="192" width="26" height="32" rx="2" fill="rgba(0,0,0,0.22)" />',
    '      <rect x="246" y="196" width="10" height="24" rx="1.5" fill="url(#goldBrass)" stroke="#713f12" stroke-width="1" />',
    '      <circle cx="251" cy="214" r="2.2" fill="#1e293b" />',
    '    </g>',
    '    <g class="hotspot" data-pin="IN0">',
    '      <rect x="276" y="192" width="26" height="32" rx="2" fill="rgba(0,0,0,0.22)" />',
    '      <rect x="284" y="196" width="10" height="24" rx="1.5" fill="url(#goldBrass)" stroke="#713f12" stroke-width="1" />',
    '      <circle cx="289" cy="214" r="2.2" fill="#1e293b" />',
    '    </g>',
    '  </g>',
    '  <g id="main-slate-body">',
    '    <rect x="150" y="38" width="278" height="122" rx="6" fill="url(#slateBody)" stroke="#1e293b" stroke-width="2" />',
    '    <ellipse id="ptc-amber-glow" cx="272" cy="96" rx="58" ry="38" fill="url(#ptcGlowGrad)" />',
    '    <rect id="fault-frame" x="150" y="38" width="278" height="122" rx="6" fill="none" stroke="#ef4444" stroke-width="4" />',
    '    <line x1="150" y1="62" x2="428" y2="62" stroke="#334155" stroke-width="2" />',
    '    <rect x="292" y="68" width="60" height="28" rx="6" fill="#3f4c5e" stroke="#1e293b" stroke-width="1.4" />',
    '    <circle id="status-led-dot" cx="322" cy="82" r="5.5" />',
    '    <g fill="#e2e8f0" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">',
    '      <text x="176" y="88" font-size="14" font-weight="700" letter-spacing="0.4">DA072</text>',
    '      <text x="176" y="106" font-size="12.5" font-weight="600" fill="#cbd5e1">43791221 B</text>',
    '      <text x="304" y="54" font-size="10.5" font-weight="700" fill="#cbd5e1" letter-spacing="0.6">DA SERIES</text>',
    '      <text x="176" y="129" font-size="9.2" font-weight="700" fill="#f1f5f9">T85</text>',
    '      <text x="218" y="129" font-size="9" font-weight="700" fill="#e2e8f0">16(6)A 250V~ CLOSING</text>',
    '      <text x="218" y="142" font-size="9" font-weight="700" fill="#e2e8f0">12(1)A 250V~ OPENING</text>',
    '      <text x="378" y="138" font-size="13" font-weight="800" fill="#cbd5e1">CE</text>',
    '    </g>',
    '  </g>',
    '  <g id="lid-microswitch-assembly">',
    '    <path d="M 432 42 L 548 42 Q 560 42 560 54 L 560 156 Q 560 168 548 168 L 432 168 Z" fill="url(#creamBase)" stroke="#c7c3ad" stroke-width="1.6" />',
    '    <rect x="444" y="56" width="96" height="96" rx="4" fill="#18181b" stroke="#3f3f46" stroke-width="1.6" />',
    '    <rect x="466" y="42" width="18" height="126" fill="url(#creamBase)" stroke="#c7c3ad" stroke-width="1.2" opacity="0.92" />',
    '    <g class="hotspot" data-pin="LID_1">',
    '      <rect x="476" y="156" width="28" height="58" rx="3" fill="url(#goldBrass)" stroke="#854d0e" stroke-width="1.6" />',
    '      <circle cx="490" cy="192" r="4.8" fill="#090f1d" stroke="#713f12" stroke-width="1" />',
    '    </g>',
    '    <g class="hotspot" data-pin="LID_2">',
    '      <rect x="518" y="132" width="28" height="58" rx="3" fill="url(#goldBrass)" stroke="#854d0e" stroke-width="1.6" />',
    '      <circle cx="532" cy="168" r="4.8" fill="#090f1d" stroke="#713f12" stroke-width="1" />',
    '    </g>',
    '  </g>',
    '</g>',
    '<g class="hotspot" data-pin="ECO">',
    '  <rect class="pin-label-pill" x="186" y="276" width="66" height="22" rx="6" />',
    '  <text class="pin-label-txt" x="219" y="290" text-anchor="middle">2: ECO</text>',
    '</g>',
    '<g class="hotspot" data-pin="COM">',
    '  <rect class="pin-label-pill" x="224" y="310" width="66" height="22" rx="6" />',
    '  <text class="pin-label-txt" x="257" y="324" text-anchor="middle">3: COM</text>',
    '</g>',
    '<g class="hotspot" data-pin="IN0">',
    '  <rect class="pin-label-pill" x="264" y="344" width="66" height="22" rx="6" />',
    '  <text class="pin-label-txt" x="297" y="358" text-anchor="middle">4: IN0</text>',
    '</g>',
    '<g class="hotspot" data-pin="LID_1">',
    '  <rect class="pin-label-pill" x="392" y="424" width="66" height="22" rx="6" />',
    '  <text class="pin-label-txt" x="425" y="438" text-anchor="middle">LID_1</text>',
    '</g>',
    '<g class="hotspot" data-pin="LID_2">',
    '  <rect class="pin-label-pill" x="476" y="402" width="66" height="22" rx="6" />',
    '  <text class="pin-label-txt" x="509" y="416" text-anchor="middle">LID_2</text>',
    '</g>'
  ].join('\n');

  var pinSpecs = {
    ECO:   { title: "Conector 2 — ECO (Lilás)", conn: "DA072 • PIN 2", desc: "Alimentação do PTC vinda do pino ECO (CN2) para aquecer e travar a tampa (cavidade 1 sem terminal).", note: "PTC (2 ↔ 3): ~850 Ω frio / ~1,1 kΩ aquecendo" },
    COM:   { title: "Conector 3 — COM (Cinza)", conn: "DA072 • PIN 3", desc: "Comum pós-tampa (fio Cinza): fecha o PTC (2↔3) e o contato de retorno da trava (3↔4).", note: "Fio Cinza • Comum pós-tampa" },
    IN0:   { title: "Conector 4 — IN0 (Amarelo)", conn: "DA072 • PIN 4", desc: "Retorno de confirmação para CN2 IN0: fecha continuidade com o Conector 3 (Cinza) quando travada.", note: "Fechada (~0,2 Ω) entre 3 e 4 quando travada" },
    LID_1: { title: "Interruptor LID_1 (Marrom)", conn: "MICROSWITCH", desc: "Entrada do interruptor da tampa ligada ao fio Marrom (ramal de AC1)." },
    LID_2: { title: "Interruptor LID_2 (Cinza)", conn: "CN2 • LID", desc: "Saída do interruptor da tampa (fio Cinza) para CN2 LID e barramento comum das cargas." }
  };

  function garantirCSS() {
    if (cssInjetado) return;
    var st = document.createElement('style');
    st.id = 'trava-da072-modulo-style';
    st.textContent = VERBATIM_CSS;
    document.head.appendChild(st);
    cssInjetado = true;
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function mostrarTooltip(e, pin) {
    var tt = document.getElementById('pinTooltip');
    var info = pinSpecs[pin];
    if (!tt || !info) return;
    document.getElementById('ttName').textContent = info.title;
    document.getElementById('ttConn').textContent = info.conn;
    document.getElementById('ttDesc').textContent = info.desc;
    var ttNote = document.getElementById('ttNote');
    if (info.note) { ttNote.textContent = info.note; ttNote.style.display = 'block'; }
    else { ttNote.style.display = 'none'; }
    var x = e.clientX, y = e.clientY - 12;
    if (x < 120) x = 120;
    if (x > window.innerWidth - 120) x = window.innerWidth - 120;
    if (y < 90) y = e.clientY + 95;
    tt.style.left = x + 'px';
    tt.style.top = y + 'px';
    tt.classList.add('visible');
  }

  function esconderTooltip() {
    var tt = document.getElementById('pinTooltip');
    if (tt) tt.classList.remove('visible');
  }

  function montarTravaSVG(opts) {
    opts = opts || {};
    garantirCSS();
    var wrap = createSvgEl('g', { 'class': 'da072-modulo state-closed' });
    var innerSvg = createSvgEl('svg', {
      'class': 'da072-svg',
      x: 0,
      y: 0,
      width: opts.width || 152,
      height: opts.height || 114,
      viewBox: '0 0 640 480',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = VERBATIM_SVG_INNER;

    var hotspots = innerSvg.querySelectorAll('.hotspot');
    for (var i = 0; i < hotspots.length; i++) (function (elH) {
      var pin = elH.getAttribute('data-pin');
      elH.addEventListener('mouseenter', function (e) { mostrarTooltip(e, pin); });
      elH.addEventListener('mousemove', function (e) { mostrarTooltip(e, pin); });
      elH.addEventListener('mouseleave', esconderTooltip);
    })(hotspots[i]);

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      setState: function (st) {
        wrap.setAttribute('class', 'da072-modulo state-' + (st || 'open'));
      }
    };
  }

  root.TravaDA072Modulo = {
    pinSpecs: pinSpecs,
    montarTravaSVG: montarTravaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
