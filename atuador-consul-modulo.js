/* =============================================================================
   atuador-consul-modulo.js — Módulo Isolado Fotorrealista
   Atuador de Freio 220V — Consul / Brastemp (CWH11BB / CWB08AB / CWH12AB)
   Fiel à foto real da peça original: corpo moldado em polímero bege-cinza
   (taupe) em perspectiva 3D, losango nervurado em estrela no topo, etiqueta
   técnica amarelo-âmbar, travas laterais, 2 torres de fixação inferiores,
   2 receptáculos de conector Faston à direita com lâminas metálicas internas,
   e braço branco de garfo duplo à esquerda que ENCOLHE (retrai para dentro do
   corpo) ao ser energizado em 220V/127V. CSS 100% escopado em .atu-consul-modulo.
   ============================================================================= */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var cssInjetado = false;

  var VERBATIM_CSS = [
    '.atu-consul-modulo .atu-consul-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
    '.atu-consul-modulo .hotspot { cursor: pointer; transition: filter 0.14s ease; }',
    '.atu-consul-modulo .hotspot:hover { filter: drop-shadow(0 0 7px rgba(56, 189, 248, 0.9)); }'
  ].join('\n');

  // SVG fotorrealista (viewBox="0 0 540 310") fiel à foto real do Atuador Consul
  var REALISTIC_SVG_INNER = [
    '<defs>',
    '  <filter id="atcShadow" x="-10%" y="-15%" width="124%" height="135%">',
    '    <feDropShadow dx="2" dy="7" stdDeviation="5" flood-color="#020617" flood-opacity="0.52" />',
    '  </filter>',
    '  <!-- Polímero bege-cinza (taupe) original Consul/Brastemp -->',
    '  <linearGradient id="atcTopGrad" x1="0" y1="0" x2="0.8" y2="1">',
    '    <stop offset="0%" stop-color="#cecbc0" />',
    '    <stop offset="50%" stop-color="#b6b2a4" />',
    '    <stop offset="100%" stop-color="#9b9687" />',
    '  </linearGradient>',
    '  <linearGradient id="atcFrontGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#a8a496" />',
    '    <stop offset="55%" stop-color="#8d887a" />',
    '    <stop offset="100%" stop-color="#6d695c" />',
    '  </linearGradient>',
    '  <linearGradient id="atcDarkGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#7c786a" />',
    '    <stop offset="100%" stop-color="#524f45" />',
    '  </linearGradient>',
    '  <!-- Braço branco-leitoso de nylon -->',
    '  <linearGradient id="atcArmGrad" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#f8fafc" />',
    '    <stop offset="50%" stop-color="#e2e4e8" />',
    '    <stop offset="100%" stop-color="#b8bcc4" />',
    '  </linearGradient>',
    '  <linearGradient id="atcArmBack" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#d4d7dc" />',
    '    <stop offset="100%" stop-color="#9ca3af" />',
    '  </linearGradient>',
    '  <!-- Etiqueta técnica amarelo-âmbar -->',
    '  <linearGradient id="atcLabelGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#eab308" />',
    '    <stop offset="100%" stop-color="#ca8a04" />',
    '  </linearGradient>',
    '  <!-- Clip para o braço entrar fisicamente dentro do bocal esquerdo -->',
    '  <clipPath id="atcArmClip">',
    '    <rect x="0" y="95" width="136" height="90" />',
    '  </clipPath>',
    '</defs>',
    '',
    '<g filter="url(#atcShadow)">',
    '  <!-- ================= BRAÇO BRANCO RETRÁTIL (GARFO DUPLO) ================= -->',
    '  <g clip-path="url(#atcArmClip)">',
    '    <g id="atcArmGroup" class="hotspot" data-pin="BRAÇO FREIO" data-info="Braço retrátil do atuador: estendido em repouso (freio acionado); ENCOLHE para dentro do corpo quando energizado em 220V (libera o freio para centrifugar).">',
    '      <!-- Aba traseira superior do garfo -->',
    '      <path d="M 38 118 L 88 118 Q 100 118 104 128 L 104 146 L 42 146 Q 28 144 28 132 Q 28 118 38 118 Z"',
    '            fill="url(#atcArmBack)" stroke="#9ca3af" stroke-width="1.2" />',
    '      <!-- Furo da aba traseira -->',
    '      <ellipse cx="66" cy="132" rx="9" ry="5.5" fill="#1e293b" opacity="0.55" />',
    '      <!-- Pescoço / Haste cilíndrica conectada ao corpo -->',
    '      <rect x="92" y="131" width="70" height="30" rx="4" fill="url(#atcArmGrad)" stroke="#9ca3af" stroke-width="1.2" />',
    '      <!-- Aba frontal do garfo duplo -->',
    '      <path d="M 24 134 L 92 134 Q 104 134 106 146 L 106 156 Q 104 168 92 168 L 28 168 Q 10 166 10 151 Q 10 135 24 134 Z"',
    '            fill="url(#atcArmGrad)" stroke="#94a3b8" stroke-width="1.4" />',
    '      <!-- Furo oblongo frontal (engate do pino do freio) -->',
    '      <ellipse cx="56" cy="151" rx="10" ry="6.2" fill="#0f172a" stroke="#94a3b8" stroke-width="1.1" />',
    '      <!-- Brilho sutil no nylon branco -->',
    '      <line x1="22" y1="139" x2="96" y2="139" stroke="#ffffff" stroke-width="2" opacity="0.8" stroke-linecap="round" />',
    '    </g>',
    '  </g>',
    '',
    '  <!-- ================= PERNAS / TORRES DE FIXAÇÃO INFERIORES ================= -->',
    '  <!-- Torre esquerda com nervuras -->',
    '  <g>',
    '    <path d="M 164 192 L 210 192 L 207 254 Q 204 260 198 256 L 172 256 Q 166 258 165 250 Z"',
    '          fill="url(#atcFrontGrad)" stroke="#524f45" stroke-width="1.4" />',
    '    <line x1="178" y1="194" x2="177" y2="255" stroke="#524f45" stroke-width="1.4" />',
    '    <line x1="194" y1="194" x2="193" y2="255" stroke="#b6b2a4" stroke-width="1.2" opacity="0.6" />',
    '  </g>',
    '  <!-- Peça central cinza-escura saliente sob o corpo -->',
    '  <path d="M 230 188 L 260 188 L 258 232 Q 256 236 248 236 L 234 236 Q 229 236 229 230 Z"',
    '        fill="#94a3b8" stroke="#475569" stroke-width="1.3" />',
    '  <!-- Torre direita com nervuras -->',
    '  <g>',
    '    <path d="M 336 210 L 386 210 L 382 264 Q 378 270 370 266 L 344 266 Q 338 268 336 260 Z"',
    '          fill="url(#atcFrontGrad)" stroke="#524f45" stroke-width="1.4" />',
    '    <line x1="352" y1="212" x2="350" y2="265" stroke="#524f45" stroke-width="1.4" />',
    '    <line x1="368" y1="212" x2="366" y2="265" stroke="#b6b2a4" stroke-width="1.2" opacity="0.6" />',
    '  </g>',
    '',
    '  <!-- ================= CORPO PRINCIPAL MOLDADO (BASE + TAMPA 3D) ================= -->',
    '  <!-- Bocal guia esquerdo onde entra o braço -->',
    '  <path d="M 118 124 L 164 114 L 164 186 L 122 184 Q 116 184 116 176 L 116 132 Q 116 125 118 124 Z"',
    '        fill="url(#atcFrontGrad)" stroke="#524f45" stroke-width="1.5" />',
    '  <rect x="122" y="130" width="38" height="44" rx="2" fill="url(#atcDarkGrad)" stroke="#524f45" stroke-width="1.1" />',
    '  <!-- Pino cilíndrico guia superior esquerdo -->',
    '  <g>',
    '    <path d="M 130 108 L 130 124 C 130 129 156 129 156 124 L 156 108 Z" fill="url(#atcTopGrad)" stroke="#524f45" stroke-width="1.2" />',
    '    <ellipse cx="143" cy="108" rx="13" ry="5.5" fill="#b6b2a4" stroke="#524f45" stroke-width="1.2" />',
    '    <ellipse cx="143" cy="108" rx="6" ry="2.6" fill="#3f3d36" />',
    '  </g>',
    '',
    '  <!-- Face superior principal (tampa moldada em perspectiva) -->',
    '  <path d="M 162 84 L 416 96 L 468 148 L 468 176 L 160 156 L 160 92 Z"',
    '        fill="url(#atcTopGrad)" stroke="#5c584d" stroke-width="1.5" />',
    '  <!-- Pininho guia fino atrás à esquerda -->',
    '  <rect x="184" y="68" width="5" height="18" rx="2" fill="#9b9687" stroke="#524f45" stroke-width="1" />',
    '',
    '  <!-- Degrau interno elevado da tampa (com o losango e a etiqueta amarela) -->',
    '  <path d="M 212 96 L 414 106 L 424 148 L 210 136 Z"',
    '        fill="#bebaa9" stroke="#7c786a" stroke-width="1.4" />',
    '',
    '  <!-- Losango nervurado em estrela (marca registrada do atuador original!) -->',
    '  <g transform="translate(248 104)" stroke="#5c584d" stroke-width="1.6" fill="none">',
    '    <polygon points="0,-16 32,0 0,16 -32,0" fill="#c5c2b6" />',
    '    <line x1="-26" y1="0" x2="26" y2="0" />',
    '    <line x1="0" y1="-13" x2="0" y2="13" />',
    '    <line x1="-15" y1="-7.5" x2="15" y2="7.5" />',
    '    <line x1="-15" y1="7.5" x2="15" y2="-7.5" />',
    '    <circle cx="0" cy="0" r="4" fill="#9b9687" />',
    '  </g>',
    '  <!-- Nervura frontal descendo do losango -->',
    '  <line x1="248" y1="120" x2="244" y2="160" stroke="#7c786a" stroke-width="3.5" stroke-linecap="round" />',
    '',
    '  <!-- Etiqueta técnica amarelo-âmbar no topo direito -->',
    '  <g transform="translate(348 106) skewX(12)">',
    '    <rect x="0" y="0" width="38" height="24" rx="2" fill="url(#atcLabelGrad)" stroke="#a16207" stroke-width="0.9" />',
    '    <text x="19" y="9" text-anchor="middle" fill="#713f12" font-family="monospace" font-size="5.5" font-weight="800">220V 60Hz</text>',
    '    <text x="19" y="16" text-anchor="middle" fill="#713f12" font-family="monospace" font-size="5" font-weight="700">CONSUL</text>',
    '    <text x="19" y="22" text-anchor="middle" fill="#713f12" font-family="monospace" font-size="4.8" font-weight="700">W10625246</text>',
    '  </g>',
    '',
    '  <!-- Bloco elevado traseiro direito + pino guia oco -->',
    '  <path d="M 398 84 L 444 74 L 478 112 L 478 152 L 430 148 L 398 110 Z"',
    '        fill="url(#atcTopGrad)" stroke="#5c584d" stroke-width="1.5" />',
    '  <path d="M 398 84 L 430 116 L 430 148 L 398 114 Z" fill="url(#atcDarkGrad)" />',
    '  <ellipse cx="412" cy="84" rx="11" ry="4.8" fill="#b6b2a4" stroke="#524f45" stroke-width="1.2" />',
    '  <ellipse cx="412" cy="84" rx="5.5" ry="2.2" fill="#3f3d36" />',
    '',
    '  <!-- Parede frontal inferior principal com linha de emenda e travas plásticas -->',
    '  <path d="M 160 156 L 486 176 L 486 218 L 160 198 Z"',
    '        fill="url(#atcFrontGrad)" stroke="#524f45" stroke-width="1.5" />',
    '  <!-- Linha de encaixe da tampa -->',
    '  <line x1="160" y1="166" x2="484" y2="186" stroke="#49463e" stroke-width="1.8" />',
    '  <!-- Trava plástica frontal com janela -->',
    '  <g transform="translate(280 172)">',
    '    <rect x="0" y="0" width="26" height="34" rx="2" fill="#a8a496" stroke="#49463e" stroke-width="1.3" />',
    '    <rect x="5" y="7" width="16" height="14" rx="1.5" fill="#524f45" />',
    '    <rect x="7" y="10" width="12" height="8" rx="1" fill="#8d887a" />',
    '  </g>',
    '  <!-- Fenda vertical frontal e rebaixo retangular -->',
    '  <rect x="332" y="156" width="8" height="14" rx="1" fill="#3f3d36" />',
    '  <rect x="314" y="188" width="66" height="22" rx="2" fill="#7c786a" stroke="#524f45" stroke-width="1.1" />',
    '',
    '  <!-- ================= 2 RECEPTÁCULOS DE CONECTOR À DIREITA (A / B) ================= -->',
    '  <!-- Aba triangular de apoio sob os conectores -->',
    '  <polygon points="432,238 456,238 446,270" fill="#6d695c" stroke="#49463e" stroke-width="1.2" />',
    '  <polygon points="462,238 486,238 474,270" fill="#6d695c" stroke="#49463e" stroke-width="1.2" />',
    '',
    '  <!-- Conector A (Esquerdo — BOM / Marrom) -->',
    '  <g class="hotspot" data-pin="TERMINAL A (BOM)" data-info="Terminal A do Atuador 220V: recebe retorno Marrom do pino CN5(3) em paralelo com a Eletrobomba.">',
    '    <path d="M 412 184 L 460 184 L 468 202 L 468 240 L 418 240 L 406 222 L 406 196 Z"',
    '          fill="url(#atcTopGrad)" stroke="#49463e" stroke-width="1.5" />',
    '    <rect x="422" y="206" width="38" height="28" rx="2" fill="#1c1917" stroke="#524f45" stroke-width="1.2" />',
    '    <!-- Pino metálico Faston interno -->',
    '    <rect x="439" y="211" width="4" height="18" rx="0.8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.6" />',
    '  </g>',
    '',
    '  <!-- Conector B (Direito — AC2 / Azul) -->',
    '  <g class="hotspot" data-pin="TERMINAL B (COM)" data-info="Terminal B do Atuador 220V: ligado na linha comum Azul AC2 (CN5-4) junto com a Eletrobomba e o Motor.">',
    '    <path d="M 474 186 L 520 186 L 530 204 L 530 242 L 480 242 L 468 224 L 468 198 Z"',
    '          fill="url(#atcTopGrad)" stroke="#49463e" stroke-width="1.5" />',
    '    <rect x="484" y="208" width="38" height="28" rx="2" fill="#1c1917" stroke="#524f45" stroke-width="1.2" />',
    '    <!-- Pino metálico Faston interno -->',
    '    <rect x="501" y="213" width="4" height="18" rx="0.8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.6" />',
    '  </g>',
    '',
    '  <!-- Overlay sutil vermelho quando bobina queimada -->',
    '  <rect id="atcFaultGlow" x="158" y="84" width="320" height="134" rx="10" fill="#ef4444" opacity="0" pointer-events="none" />',
    '</g>'
  ].join('\n');

  function garantirEstilos() {
    if (!cssInjetado) {
      var st = document.createElement('style');
      st.id = 'atu-consul-modulo-style';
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

  function montarAtuadorSVG(opts) {
    opts = opts || {};
    garantirEstilos();

    var wrap = createSvgEl('g', { 'class': 'atu-consul-modulo' });
    var innerSvg = createSvgEl('svg', {
      'class': 'atu-consul-svg',
      x: 0,
      y: 0,
      width: opts.width || 162,
      height: opts.height || 93,
      viewBox: '0 0 540 310',
      preserveAspectRatio: 'xMidYMid meet'
    });
    innerSvg.innerHTML = REALISTIC_SVG_INNER;

    var armGroup = innerSvg.querySelector('#atcArmGroup');
    var faultGlow = innerSvg.querySelector('#atcFaultGlow');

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

    function syncEstado(st) {
      st = st || {};
      // progresso: 0 = totalmente estendido (freio ativo), 1 = totalmente encolhido/retraído (freio liberado!)
      var prog = typeof st.progresso === 'number' ? st.progresso : (st.puxado ? 1 : 0);
      if (prog < 0) prog = 0;
      if (prog > 1) prog = 1;
      var dx = (prog * 62).toFixed(1);
      if (armGroup) armGroup.setAttribute('transform', 'translate(' + dx + ' 0)');
      if (faultGlow) faultGlow.setAttribute('opacity', st.queimado ? '0.32' : '0');
    }

    wrap.appendChild(innerSvg);
    return {
      group: wrap,
      svg: innerSvg,
      syncEstado: syncEstado
    };
  }

  root.AtuadorConsulModulo = {
    montarAtuadorSVG: montarAtuadorSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
