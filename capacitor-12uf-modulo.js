/* =============================================================================
   capacitor-12uf-modulo.js — Módulo Isolado 100% Fiel ao
   capacitor_permanente_12_f_lac13.html
   Preserva literalmente todo o SVG (viewBox="0 0 360 440", <defs>,
   corpo cilíndrico cinza em polipropileno, gravação vertical 12µF ±5% 400V~,
   tampa superior 3D com faixas azul-escuras, terminais Faston 6.3mm CAP_A/CAP_B
   e overlays visuais ok/weak/open/short) e CSS escopado.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    ".cap12uf-modulo .cap12uf-svg { width: 100%; height: 100%; display: block; overflow: visible; }",
    ".cap12uf-modulo .hotspot { cursor: pointer; transition: filter 0.15s ease; }",
    ".cap12uf-modulo .hotspot:hover, .cap12uf-modulo .hotspot.active { filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.92)); }",
    ".cap12uf-modulo .pin-label-pill { fill: rgba(15, 23, 42, 0.9); stroke: rgba(148, 163, 184, 0.45); stroke-width: 1; transition: all 0.15s ease; }",
    ".cap12uf-modulo .hotspot:hover .pin-label-pill, .cap12uf-modulo .hotspot.active .pin-label-pill { fill: rgba(2, 132, 199, 0.92); stroke: #bae6fd; }",
    ".cap12uf-modulo .pin-label-txt { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; fill: #e2e8f0; pointer-events: none; }",
    ".cap12uf-modulo #overlay-weak, .cap12uf-modulo #overlay-open, .cap12uf-modulo #overlay-short { opacity: 0; transition: opacity 0.25s ease; pointer-events: none; }",
    ".cap12uf-modulo.state-weak #overlay-weak { opacity: 1; }",
    ".cap12uf-modulo.state-open #overlay-open { opacity: 1; }",
    ".cap12uf-modulo.state-short #overlay-short { opacity: 1; animation: cap12PulseAlert 0.85s infinite; }",
    "@keyframes cap12PulseAlert { 0%, 100% { opacity: 1; } 50% { opacity: 0.42; } }"
  ].join('\n');

  // SVG 100% literal de capacitor_permanente_12_f_lac13.html (linhas 320-463)
  var VERBATIM_SVG_INNER = [
    '<defs>',
    '  <linearGradient id="bodyGray" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#6b6f6c" />',
    '    <stop offset="16%" stop-color="#a5a9a3" />',
    '    <stop offset="32%" stop-color="#b8bcb6" />',
    '    <stop offset="56%" stop-color="#8f938d" />',
    '    <stop offset="82%" stop-color="#767a75" />',
    '    <stop offset="100%" stop-color="#525652" />',
    '  </linearGradient>',
    '  <radialGradient id="topLidGrad" cx="42%" cy="38%" r="68%">',
    '    <stop offset="0%" stop-color="#e5e7e2" />',
    '    <stop offset="68%" stop-color="#c9ccc6" />',
    '    <stop offset="100%" stop-color="#9ca09a" />',
    '  </radialGradient>',
    '  <linearGradient id="rimDark" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#454845" />',
    '    <stop offset="35%" stop-color="#7d817c" />',
    '    <stop offset="70%" stop-color="#5c605c" />',
    '    <stop offset="100%" stop-color="#383b38" />',
    '  </linearGradient>',
    '  <linearGradient id="silverFaston" x1="0%" y1="0%" x2="100%" y2="0%">',
    '    <stop offset="0%" stop-color="#71717a" />',
    '    <stop offset="28%" stop-color="#f4f4f5" />',
    '    <stop offset="52%" stop-color="#a1a1aa" />',
    '    <stop offset="80%" stop-color="#e4e4e7" />',
    '    <stop offset="100%" stop-color="#52525b" />',
    '  </linearGradient>',
    '  <radialGradient id="shortGlow" cx="50%" cy="50%" r="50%">',
    '    <stop offset="0%" stop-color="#ef4444" stop-opacity="0.55" />',
    '    <stop offset="100%" stop-color="#ef4444" stop-opacity="0" />',
    '  </radialGradient>',
    '</defs>',
    '<ellipse cx="180" cy="402" rx="102" ry="20" fill="#000000" opacity="0.5" />',
    '<g class="hotspot" data-pin="BODY" id="bodyHotspot">',
    '  <path d="M 88 106 L 88 368 A 92 32 0 0 0 272 368 L 272 106 Z" fill="url(#bodyGray)" stroke="#4b4f4b" stroke-width="1.4" />',
    '  <path d="M 88 362 A 92 32 0 0 0 272 362 L 272 370 A 92 32 0 0 1 88 370 Z" fill="url(#rimDark)" opacity="0.82" />',
    '  <path d="M 88 118 A 92 30 0 0 0 272 118" fill="none" stroke="#5b5f5a" stroke-width="1.6" opacity="0.65" />',
    '  <g transform="translate(182, 250) rotate(90)" fill="#3f433e" opacity="0.82" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">',
    '    <text x="-78" y="-32" font-size="11.5" font-weight="800" letter-spacing="0.4">12µF ±5% 400V~</text>',
    '    <text x="-78" y="-16" font-size="9.2" font-weight="700">50/60Hz   SH   PO</text>',
    '    <text x="-78" y="-2" font-size="8.6" font-weight="700">IEC 60252-1  T25/70/21</text>',
    '    <text x="-78" y="13" font-size="8.6" font-weight="700">NO-PCB  NÃO POLARIZADO</text>',
    '    <text x="-78" y="34" font-size="22" font-weight="900" letter-spacing="1" fill="#323632">220V</text>',
    '    <text x="12" y="32" font-size="16" font-weight="900" fill="#323632">CE</text>',
    '  </g>',
    '  <g id="overlay-weak">',
    '    <path d="M 88 106 L 88 368 A 92 32 0 0 0 272 368 L 272 106 Z" fill="rgba(245, 158, 11, 0.14)" stroke="#f59e0b" stroke-width="3" />',
    '    <g transform="translate(180, 246)">',
    '      <rect x="-66" y="-20" width="132" height="40" rx="8" fill="rgba(15, 23, 42, 0.88)" stroke="#f59e0b" stroke-width="1.8" />',
    '      <text x="0" y="-2" text-anchor="middle" fill="#fbbf24" font-family="ui-monospace, monospace" font-size="11" font-weight="800">CAPACITÂNCIA BAIXA</text>',
    '      <text x="0" y="12" text-anchor="middle" fill="#fde68a" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">5.4 µF (-55%)</text>',
    '    </g>',
    '  </g>',
    '  <g id="overlay-open">',
    '    <path d="M 88 106 L 88 368 A 92 32 0 0 0 272 368 L 272 106 Z" fill="rgba(15, 23, 42, 0.28)" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="7 5" />',
    '    <g transform="translate(180, 246)">',
    '      <rect x="-60" y="-20" width="120" height="40" rx="8" fill="rgba(15, 23, 42, 0.9)" stroke="#94a3b8" stroke-width="1.6" />',
    '      <text x="0" y="-2" text-anchor="middle" fill="#e2e8f0" font-family="ui-monospace, monospace" font-size="11" font-weight="800">CIRCUITO ABERTO</text>',
    '      <text x="0" y="12" text-anchor="middle" fill="#94a3b8" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">0.0 µF • OL</text>',
    '    </g>',
    '  </g>',
    '  <g id="overlay-short">',
    '    <ellipse cx="180" cy="240" rx="115" ry="115" fill="url(#shortGlow)" />',
    '    <path d="M 88 106 L 88 368 A 92 32 0 0 0 272 368 L 272 106 Z" fill="rgba(239, 68, 68, 0.18)" stroke="#ef4444" stroke-width="3.5" />',
    '    <line x1="126" y1="196" x2="234" y2="296" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" />',
    '    <line x1="234" y1="196" x2="126" y2="296" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" />',
    '  </g>',
    '</g>',
    '<g id="top-lid">',
    '  <ellipse cx="180" cy="106" rx="92" ry="31" fill="url(#topLidGrad)" stroke="#5c605c" stroke-width="1.6" />',
    '  <ellipse cx="180" cy="106" rx="84" ry="26" fill="none" stroke="#858983" stroke-width="1.5" />',
    '  <line x1="104" y1="102" x2="220" y2="85" stroke="#312e81" stroke-width="5.2" stroke-linecap="round" opacity="0.88" />',
    '  <line x1="142" y1="127" x2="256" y2="110" stroke="#312e81" stroke-width="5.2" stroke-linecap="round" opacity="0.88" />',
    '  <g fill="#aeb2ac" stroke="#7d817b" stroke-width="1">',
    '    <rect x="156" y="102" width="48" height="4.5" rx="2" transform="rotate(-8 180 104)" />',
    '    <rect x="160" y="109" width="40" height="4" rx="2" transform="rotate(-8 180 111)" />',
    '    <circle cx="180" cy="104" r="3" fill="#c9ccc6" />',
    '  </g>',
    '</g>',
    '<g class="hotspot" data-pin="CAP_A" id="pinA">',
    '  <rect x="114" y="88" width="28" height="14" rx="3" fill="#9ca09a" stroke="#525652" stroke-width="1.1" />',
    '  <path d="M 118 92 L 118 42 Q 118 36 124 36 L 132 36 Q 138 36 138 42 L 138 92 Z" fill="url(#silverFaston)" stroke="#3f3f46" stroke-width="1.3" />',
    '  <circle cx="128" cy="54" r="3.6" fill="#0b1220" stroke="#52525b" stroke-width="0.9" />',
    '  <rect class="pin-label-pill" x="86" y="12" width="76" height="20" rx="6" />',
    '  <text class="pin-label-txt" x="124" y="25.5" text-anchor="middle">CAP_A</text>',
    '</g>',
    '<g class="hotspot" data-pin="CAP_B" id="pinB">',
    '  <rect x="218" y="88" width="28" height="14" rx="3" fill="#9ca09a" stroke="#525652" stroke-width="1.1" />',
    '  <path d="M 222 92 L 222 42 Q 222 36 228 36 L 236 36 Q 242 36 242 42 L 242 92 Z" fill="url(#silverFaston)" stroke="#3f3f46" stroke-width="1.3" />',
    '  <circle cx="232" cy="54" r="3.6" fill="#0b1220" stroke="#52525b" stroke-width="0.9" />',
    '  <rect class="pin-label-pill" x="198" y="12" width="76" height="20" rx="6" />',
    '  <text class="pin-label-txt" x="236" y="25.5" text-anchor="middle">CAP_B</text>',
    '</g>'
  ].join('\n');

  var pinSpecs = {
    CAP_A: {
      title: "Terminal CAP_A (Faston 6.3mm)",
      conn: "CAPACITOR • 12 µF",
      desc: "Lado ligado em paralelo ao enrolamento anti-horário (CCW) do motor WEG 1/4 CV — sem polaridade (CA).",
      note: "Fio Vermelho • Não polarizado"
    },
    CAP_B: {
      title: "Terminal CAP_B (Faston 6.3mm)",
      conn: "CAPACITOR • 12 µF",
      desc: "Lado ligado em paralelo ao enrolamento horário (CW) do motor WEG 1/4 CV — sem polaridade (CA).",
      note: "Fio Amarelo • Não polarizado"
    },
    BODY: {
      title: "Capacitor Permanente 12 µF ±5%",
      conn: "400V~ • IEC 60252-1",
      desc: "Corpo de polipropileno metalizado (SH), 220V (classe de isolação 400V~), 50/60Hz. Aperte OK para alternar Íntegro / Fraco / Aberto / Curto.",
      note: "12.0 µF (OK) • 5.4 µF (Fraco) • 0.0 µF (Aberto) • 0.0 Ω (Curto)"
    }
  };

  function garantirCSS() {
    if (cssInjetado) return;
    var st = document.createElement('style');
    st.id = 'capacitor-12uf-modulo-style';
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

  function montarCapacitorSVG(opts) {
    opts = opts || {};
    garantirCSS();
    var wrap = createSvgEl('g', { 'class': 'cap12uf-modulo state-ok' });
    var innerSvg = createSvgEl('svg', {
      'class': 'cap12uf-svg',
      x: 0,
      y: 0,
      width: opts.width || 108,
      height: opts.height || 132,
      viewBox: '0 0 360 440',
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
        wrap.setAttribute('class', 'cap12uf-modulo state-' + (st || 'ok'));
      }
    };
  }

  root.Capacitor12uFModulo = {
    pinSpecs: pinSpecs,
    montarCapacitorSVG: montarCapacitorSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
