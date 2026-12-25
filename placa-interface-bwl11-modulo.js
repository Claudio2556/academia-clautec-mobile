/* =============================================================================
   placa-interface-bwl11-modulo.js — Módulo Isolado Fotorrealista
   Placa Interface Brastemp BWL11 (326064442 / W10301604 / W10356413)
   PCB verde longa com:
   - Chave rotativa central (Encoder de 7 programas, clicável)
   - 5 teclas táteis: NÍVEL, TURBO, ENX. ECON., ENX. AMAC., INICIA/DESL.
   - 4 LEDs de Nível (E.Baixo, Baixo, Médio, Alto)
   - 5 LEDs de Etapas (Molho Longo, Molho Curto, Lavar, Enxaguar, Centrifugar)
   - 7 LEDs em arco ao redor da chave rotativa
   - Conector CN3 (8 vias flat vindo da Placa Potência CN2)
   - Conector CN2 (3 vias Pressostato: C, NF/Vazio, NA/Cheio)
   CSS 100% escopado em .bwl11-if-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.bwl11-if-modulo .bwl11-if-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.bwl11-if-modulo .tact-btn { cursor: pointer; transition: filter 0.14s ease; }',
    '.bwl11-if-modulo .tact-btn:hover { filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.95)); }',
    '.bwl11-if-modulo .bwl-led { fill: #1e293b; stroke: #475569; stroke-width: 1; transition: fill 0.15s ease, filter 0.15s ease; }',
    '.bwl11-if-modulo .bwl-led.on { fill: #22c55e; stroke: #bbf7d0; filter: url(#b11IfGlowG); }',
    '.bwl11-if-modulo .bwl-led.on-amber { fill: #facc15; stroke: #fef08a; filter: url(#b11IfGlowA); }',
    '.bwl11-if-modulo .bwl-led.on-red { fill: #ef4444; stroke: #fecaca; filter: url(#b11IfGlowR); }'
  ].join('\n');

  // viewBox="0 0 680 200" -> exibido em GEO como w: 374, h: 110 (escala 0.55)
  // Conectores no topo (y=12 no viewBox -> 6.6 em GEO):
  //   CN3 (8 vias → Potência CN2): x = 350, 362, 374, 386, 398, 410, 422, 434
  //   CN2 (Pressostato): x = 512 (C), 532 (NF), 552 (NA)
  var VERBATIM_SVG_INNER = [
    '<defs>',
    '  <filter id="b11IfDrop" x="-6%" y="-10%" width="114%" height="128%">',
    '    <feDropShadow dx="2" dy="6" stdDeviation="5" flood-color="#020617" flood-opacity="0.55" />',
    '  </filter>',
    '  <filter id="b11IfGlowG" x="-140%" y="-140%" width="380%" height="380%">',
    '    <feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '  <filter id="b11IfGlowA" x="-140%" y="-140%" width="380%" height="380%">',
    '    <feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '  <filter id="b11IfGlowR" x="-140%" y="-140%" width="380%" height="380%">',
    '    <feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>',
    '  </filter>',
    '  <linearGradient id="b11IfPcb" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#15803d" />',
    '    <stop offset="45%" stop-color="#166534" />',
    '    <stop offset="100%" stop-color="#14532d" />',
    '  </linearGradient>',
    '  <linearGradient id="b11IfHeader" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="100%" stop-color="#cbd5e1" />',
    '  </linearGradient>',
    '</defs>',

    '<!-- Corpo da Placa Interface Verde BWL11 -->',
    '<g filter="url(#b11IfDrop)">',
    '  <path d="M 10 18 L 670 18 L 670 186 L 10 186 L 10 120 L 24 120 L 24 88 L 10 88 Z" fill="url(#b11IfPcb)" stroke="#052e16" stroke-width="2.5" />',
    '  <path d="M 14 22 L 666 22 L 666 182 L 14 182" fill="none" stroke="rgba(187,247,208,0.22)" stroke-width="1.2" />',
    '</g>',

    '<!-- Trilhas de cobre sob a máscara verde -->',
    '<g stroke="#22c55e" stroke-opacity="0.28" stroke-width="1.8" fill="none">',
    '  <path d="M 48 92 L 170 92 L 240 130 L 340 130 L 420 96 L 620 96" />',
    '  <path d="M 70 156 L 200 156 L 260 162 L 420 162" />',
    '  <path d="M 350 28 L 350 76 L 315 76" />',
    '  <path d="M 410 28 L 410 80 L 470 80" />',
    '</g>',

    '<!-- Furos de fixação -->',
    '<circle cx="152" cy="112" r="7" fill="#0f172a" stroke="#eab308" stroke-width="2" />',
    '<circle cx="492" cy="112" r="7" fill="#0f172a" stroke="#eab308" stroke-width="2" />',

    '<!-- Etiqueta CP rosa (igual à foto real) -->',
    '<g transform="translate(174, 118)">',
    '  <rect x="0" y="0" width="54" height="30" rx="3" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.2" />',
    '  <text x="27" y="12" text-anchor="middle" fill="#831843" font-family="Arial,sans-serif" font-size="8.5" font-weight="900">CP</text>',
    '  <text x="27" y="21" text-anchor="middle" fill="#0f172a" font-family="Arial,sans-serif" font-size="6.5" font-weight="800">BWL11 IF</text>',
    '  <text x="27" y="28" text-anchor="middle" fill="#475569" font-family="monospace" font-size="5.5">326064442</text>',
    '</g>',

    '<!-- Conector CN3 (8 vias flat vindo da Placa Potência CN2) -->',
    '<g>',
    '  <rect x="342" y="6" width="100" height="22" rx="3" fill="url(#b11IfHeader)" stroke="#94a3b8" stroke-width="1.3" />',
    '  <circle cx="350" cy="17" r="2.6" fill="#dc2626" />',
    '  <circle cx="362" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="374" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="386" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="398" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="410" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="422" cy="17" r="2.6" fill="#475569" />',
    '  <circle cx="434" cy="17" r="2.6" fill="#475569" />',
    '  <text x="392" y="40" text-anchor="middle" fill="#dcfce7" font-family="Arial,sans-serif" font-size="8.5" font-weight="800">CN3 (8P)</text>',
    '</g>',

    '<!-- Conector CN2 (Pressostato 3 Níveis) -->',
    '<g>',
    '  <rect x="498" y="6" width="68" height="22" rx="3" fill="url(#b11IfHeader)" stroke="#94a3b8" stroke-width="1.3" />',
    '  <circle cx="512" cy="17" r="3" fill="#475569" />',
    '  <circle cx="532" cy="17" r="3" fill="#475569" />',
    '  <circle cx="552" cy="17" r="3" fill="#475569" />',
    '  <text x="532" y="40" text-anchor="middle" fill="#fef08a" font-family="Arial,sans-serif" font-size="8.5" font-weight="800">CN2 (PRESSOST.)</text>',
    '</g>',

    '<!-- Microcontrolador SMD -->',
    '<rect x="358" y="68" width="28" height="18" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="1" />',

    '<!-- BLOCO ESQUERDO: 4 LEDs de Nível + Botão NÍVEL -->',
    '<g font-family="Arial,sans-serif" font-size="7.5" font-weight="700" fill="#dcfce7">',
    '  <circle id="ledNiv0" class="bwl-led" cx="48"  cy="66" r="5" />',
    '  <circle id="ledNiv1" class="bwl-led" cx="76"  cy="66" r="5" />',
    '  <circle id="ledNiv2" class="bwl-led" cx="104" cy="66" r="5" />',
    '  <circle id="ledNiv3" class="bwl-led" cx="132" cy="66" r="5" />',
    '  <text x="90" y="54" text-anchor="middle" font-size="8">NÍVEL DE ÁGUA</text>',
    '  <g class="tact-btn" data-btn="nivel">',
    '    <rect x="74" y="88" width="32" height="32" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6" />',
    '    <circle cx="90" cy="104" r="8" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.4" />',
    '    <text x="90" y="134" text-anchor="middle" fill="#ffffff" font-size="8.5" font-weight="900">NÍVEL</text>',
    '  </g>',
    '</g>',

    '<!-- BLOCO CENTRAL: Chave Rotativa (Programas) + 7 LEDs em arco -->',
    '<g>',
    '  <circle id="ledProg0" class="bwl-led" cx="250" cy="102" r="4.5" />',
    '  <circle id="ledProg1" class="bwl-led" cx="258" cy="74"  r="4.5" />',
    '  <circle id="ledProg2" class="bwl-led" cx="280" cy="54"  r="4.5" />',
    '  <circle id="ledProg3" class="bwl-led" cx="306" cy="50"  r="4.5" />',
    '  <circle id="ledProg4" class="bwl-led" cx="332" cy="62"  r="4.5" />',
    '  <circle id="ledProg5" class="bwl-led" cx="342" cy="88"  r="4.5" />',
    '  <circle id="ledProg6" class="bwl-led" cx="332" cy="112" r="4.5" />',
    '  <!-- Encoder Rotativo clicável -->',
    '  <g class="tact-btn" data-btn="programa">',
    '    <rect x="275" y="72" width="44" height="44" rx="6" fill="#0f172a" stroke="#cbd5e1" stroke-width="2" />',
    '    <circle cx="297" cy="94" r="15" fill="#334155" stroke="#94a3b8" stroke-width="1.5" />',
    '    <line id="knobPtrBwl11" x1="297" y1="94" x2="297" y2="81" stroke="#facc15" stroke-width="3" stroke-linecap="round" />',
    '  </g>',
    '  <text x="297" y="130" text-anchor="middle" fill="#fef08a" font-family="Arial,sans-serif" font-size="8" font-weight="900">PROGRAMAS ↻</text>',
    '</g>',

    '<!-- 5 LEDs de Etapas na base (Molho Longo, Molho Curto, Lavar, Enxaguar, Centrifugar) -->',
    '<g font-family="Arial,sans-serif" font-size="7" font-weight="800" fill="#dcfce7">',
    '  <circle id="ledEt0" class="bwl-led" cx="218" cy="160" r="5" /><text x="218" y="176" text-anchor="middle">M.LONGO</text>',
    '  <circle id="ledEt1" class="bwl-led" cx="266" cy="160" r="5" /><text x="266" y="176" text-anchor="middle">M.CURTO</text>',
    '  <circle id="ledEt2" class="bwl-led" cx="312" cy="160" r="5" /><text x="312" y="176" text-anchor="middle">LAVAR</text>',
    '  <circle id="ledEt3" class="bwl-led" cx="360" cy="160" r="5" /><text x="360" y="176" text-anchor="middle">ENXÁGUE</text>',
    '  <circle id="ledEt4" class="bwl-led" cx="412" cy="160" r="5" /><text x="412" y="176" text-anchor="middle">CENTRIF.</text>',
    '</g>',

    '<!-- BLOCO DIREITO: 4 Botões Táteis (TURBO, ENX. ECON., ENX. AMAC., INICIA/DESL.) -->',
    '<g font-family="Arial,sans-serif" font-size="7.5" font-weight="900" fill="#ffffff">',
    '  <!-- TURBO -->',
    '  <circle id="ledTurbo" class="bwl-led" cx="468" cy="70" r="5" />',
    '  <g class="tact-btn" data-btn="turbo">',
    '    <rect x="454" y="88" width="28" height="28" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="468" cy="102" r="7" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.2" />',
    '    <text x="468" y="130" text-anchor="middle">TURBO</text>',
    '  </g>',
    '  <!-- ENX. ECONÔMICO -->',
    '  <circle id="ledEcon" class="bwl-led" cx="522" cy="70" r="5" />',
    '  <g class="tact-btn" data-btn="econ">',
    '    <rect x="508" y="88" width="28" height="28" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="522" cy="102" r="7" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.2" />',
    '    <text x="522" y="130" text-anchor="middle">ENX.ECON</text>',
    '  </g>',
    '  <!-- ENX. AMACIANTE -->',
    '  <circle id="ledAmac" class="bwl-led" cx="576" cy="70" r="5" />',
    '  <g class="tact-btn" data-btn="amac">',
    '    <rect x="562" y="88" width="28" height="28" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5" />',
    '    <circle cx="576" cy="102" r="7" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.2" />',
    '    <text x="576" y="130" text-anchor="middle">AMAC.</text>',
    '  </g>',
    '  <!-- INICIA / DESLIGA -->',
    '  <g class="tact-btn" data-btn="inicia">',
    '    <rect x="614" y="82" width="38" height="38" rx="6" fill="#0284c7" stroke="#bae6fd" stroke-width="2" />',
    '    <circle cx="633" cy="101" r="10" fill="#0f172a" stroke="#e0f2fe" stroke-width="1.6" />',
    '    <text x="633" y="134" text-anchor="middle" fill="#bae6fd" font-size="8.2">INICIA/DESL</text>',
    '  </g>',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (cssInjetado || typeof document === 'undefined') return;
    if (!document.getElementById('bwl11-if-modulo-styles')) {
      var st = document.createElement('style');
      st.id = 'bwl11-if-modulo-styles';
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

    var wrap = createSvgEl('g', { 'class': 'bwl11-if-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'bwl11-if-svg',
      x: 0,
      y: 0,
      width: opts.width || 374,
      height: opts.height || 110,
      viewBox: '0 0 680 200',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = VERBATIM_SVG_INNER;

    var btns = innerSvg.querySelectorAll('.tact-btn');
    for (var i = 0; i < btns.length; i++) (function (b) {
      b.addEventListener('click', function (e) {
        if (typeof opts.canInteract === 'function' && !opts.canInteract()) return;
        e.stopPropagation();
        var acao = b.getAttribute('data-btn');
        if (typeof opts.onButtonClick === 'function') opts.onButtonClick(acao, e);
      });
    })(btns[i]);

    var knobPtr = innerSvg.querySelector('#knobPtrBwl11');
    var ledsNiv = [0, 1, 2, 3].map(function (n) { return innerSvg.querySelector('#ledNiv' + n); });
    var ledsProg = [0, 1, 2, 3, 4, 5, 6].map(function (n) { return innerSvg.querySelector('#ledProg' + n); });
    var ledsEt = [0, 1, 2, 3, 4].map(function (n) { return innerSvg.querySelector('#ledEt' + n); });
    var ledTurbo = innerSvg.querySelector('#ledTurbo');
    var ledEcon = innerSvg.querySelector('#ledEcon');
    var ledAmac = innerSvg.querySelector('#ledAmac');

    function setLed(el, cls) {
      if (!el) return;
      el.setAttribute('class', cls ? ('bwl-led ' + cls) : 'bwl-led');
    }

    function syncEstado(st) {
      st = st || {};
      var alim = !!st.alimentada;
      var boot = (st.bootTimer || 0) > 0;
      var rodando = !!st.rodando;
      var tampaAb = !!st.tampaAberta;
      var etapa = st.etapa || 0;
      var prog = (st.programa || 0) % 7;
      var nivel = (st.nivel != null ? st.nivel : 2) % 4;

      if (knobPtr) {
        var ang = -120 + prog * 40;
        knobPtr.setAttribute('transform', 'rotate(' + ang + ' 297 94)');
      }

      if (!alim) {
        ledsNiv.forEach(function (l) { setLed(l, ''); });
        ledsProg.forEach(function (l) { setLed(l, ''); });
        ledsEt.forEach(function (l) { setLed(l, ''); });
        setLed(ledTurbo, ''); setLed(ledEcon, ''); setLed(ledAmac, '');
        return;
      }

      if (boot) {
        // Autoteste CP 3621500: todos os LEDs piscam 2x!
        var piscaOn = Math.floor((st.bootTimer || 0) * 6) % 2 === 0;
        var cAll = piscaOn ? 'on' : '';
        ledsNiv.forEach(function (l) { setLed(l, cAll); });
        ledsProg.forEach(function (l) { setLed(l, cAll); });
        ledsEt.forEach(function (l) { setLed(l, cAll); });
        setLed(ledTurbo, cAll); setLed(ledEcon, cAll); setLed(ledAmac, cAll);
        return;
      }

      if (!rodando) {
        // Standby (pronta para operar)
        ledsNiv.forEach(function (l, idx) { setLed(l, idx === nivel ? 'on' : ''); });
        ledsProg.forEach(function (l, idx) { setLed(l, idx === prog ? 'on-amber' : ''); });
        ledsEt.forEach(function (l) { setLed(l, ''); });
        setLed(ledTurbo, st.turbo ? 'on' : '');
        setLed(ledEcon, st.econ ? 'on' : '');
        setLed(ledAmac, st.amac ? 'on' : '');
        return;
      }

      // Rodando ciclo
      ledsNiv.forEach(function (l, idx) { setLed(l, idx === nivel ? 'on' : ''); });
      ledsProg.forEach(function (l, idx) { setLed(l, idx === prog ? 'on-amber' : ''); });
      setLed(ledTurbo, st.turbo ? 'on' : '');
      setLed(ledEcon, st.econ ? 'on' : '');
      setLed(ledAmac, st.amac ? 'on' : '');

      var corEt = tampaAb ? 'on-red' : 'on';
      // etapa: 1=Enchendo p/ Lavar, 2=Lavando/Agitação, 3=Enxágue(VA2)/Drenagem, 4=Centrifugação
      ledsEt.forEach(function (l, idx) {
        var ativo = false;
        if ((etapa === 1 || etapa === 2) && idx === 2) ativo = true;
        else if (etapa === 3 && idx === 3) ativo = true;
        else if (etapa === 4 && idx === 4) ativo = true;
        setLed(l, ativo ? corEt : '');
      });
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.PlacaInterfaceBWL11Modulo = {
    montarPlacaSVG: montarPlacaSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
