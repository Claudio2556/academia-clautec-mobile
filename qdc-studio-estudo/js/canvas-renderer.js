/* =============================================================================
   canvas-renderer.js — Renderizador SVG Fotorrealista (2D, Unifilar e Ambos)
   Reconstrói em SVG vetorial de alta fidelidade os componentes do QDG:
   - Barramento de Neutro Azul e Terra Verde com parafusos dourados
   - Trilhos DIN 35mm metálicos perfurados com furos oblongos
   - Disjuntores STECK 1P / 2P fotorrealistas (parafusos, manopla vermelha, diagrama)
   - DPS Classe II STECK vermelhos (cartucho plug-in, janela verde/vermelha)
   - Barramento Pente no topo do trilho inferior + anilhas F1/F2/PE
   - Eletrodutos corrugados amarelos (E01/E02/E03 DN 25) saindo pela lateral direita
   ============================================================================= */
(function (root) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, txt) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    }
    if (txt != null) node.textContent = txt;
    return node;
  }

  function fmtNum(v, dec) {
    return Number(v || 0).toFixed(dec).replace('.', ',');
  }

  /** Definições de gradientes e sombras reutilizáveis no SVG. */
  function criarDefs() {
    var defs = el('defs');
    defs.innerHTML = [
      '<filter id="qdgShadow" x="-8%" y="-8%" width="120%" height="120%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.5" flood-color="#0f172a" flood-opacity="0.22"/></filter>',
      '<linearGradient id="dinMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="22%" stop-color="#64748b"/><stop offset="50%" stop-color="#475569"/><stop offset="80%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>',
      '<linearGradient id="djBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#cbd5e1"/></linearGradient>',
      '<linearGradient id="dpsRed" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b91c1c"/><stop offset="30%" stop-color="#dc2626"/><stop offset="75%" stop-color="#ef4444"/><stop offset="100%" stop-color="#991b1b"/></linearGradient>',
      '<linearGradient id="corrYellow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ca8a04"/><stop offset="30%" stop-color="#facc15"/><stop offset="65%" stop-color="#eab308"/><stop offset="100%" stop-color="#854d0e"/></linearGradient>',
      '<linearGradient id="pvcDark" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#0f172a"/><stop offset="35%" stop-color="#475569"/><stop offset="70%" stop-color="#1e293b"/><stop offset="100%" stop-color="#020617"/></linearGradient>',
      '<linearGradient id="qdgCase" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#cbd5e1"/></linearGradient>'
    ].join('');
    return defs;
  }

  /** Desenha um Trilho DIN 35 mm metálico perfurado realista. */
  function renderTrilhoDin(x, y, w) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ')' });
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: 26, rx: 1.5, fill: 'url(#dinMetal)', stroke: '#1e293b', 'stroke-width': 0.9 }));
    g.appendChild(el('line', { x1: 0, y1: 5, x2: w, y2: 5, stroke: '#94a3b8', 'stroke-width': 0.8 }));
    g.appendChild(el('line', { x1: 0, y1: 21, x2: w, y2: 21, stroke: '#0f172a', 'stroke-width': 0.8 }));
    // Furos oblongos ao longo do trilho DIN
    for (var sx = 16; sx < w - 18; sx += 22) {
      g.appendChild(el('rect', { x: sx, y: 10, width: 12, height: 6, rx: 3, fill: '#f1f5f9', stroke: '#334155', 'stroke-width': 0.6 }));
    }
    // Parafusos nas extremidades
    g.appendChild(el('circle', { cx: 6, cy: 13, r: 3, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': 0.8 }));
    g.appendChild(el('circle', { cx: w - 6, cy: 13, r: 3, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': 0.8 }));
    return g;
  }

  /** Desenha Barramento Azul (Neutro) ou Verde (Terra) com parafusos de latão. */
  function renderBarramento(x, y, w, corHex, corBorda, qtdFuros) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ')', filter: 'url(#qdgShadow)' });
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: 15, rx: 3, fill: corHex, stroke: corBorda, 'stroke-width': 1 }));
    // Régua metálica interna dourada
    g.appendChild(el('rect', { x: 12, y: 3, width: w - 24, height: 9, rx: 1.5, fill: '#ca8a04', stroke: '#713f12', 'stroke-width': 0.6 }));
    var step = (w - 30) / Math.max(1, qtdFuros - 1);
    for (var i = 0; i < qtdFuros; i++) {
      var bx = 15 + i * step;
      g.appendChild(el('circle', { cx: bx, cy: 7.5, r: 2.7, fill: '#fef08a', stroke: '#713f12', 'stroke-width': 0.6 }));
      g.appendChild(el('line', { x1: bx - 1.8, y1: 7.5, x2: bx + 1.8, y2: 7.5, stroke: '#713f12', 'stroke-width': 0.7 }));
    }
    return g;
  }

  /** Desenha eletroduto corrugado amarelo saindo pela lateral do QDG. */
  function renderCorrugado(x, y, w, label) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ')' });
    // Etiqueta técnica acima (ex.: E01 • DN 25)
    g.appendChild(el('text', { x: w / 2, y: -5, 'text-anchor': 'middle', fill: '#475569', 'font-size': 7.5, 'font-weight': 700, 'font-family': 'monospace' }, label));
    // Bucha de entrada metálica/cinza na parede do QDG
    g.appendChild(el('rect', { x: -3, y: -2, width: 8, height: 26, rx: 1.5, fill: '#94a3b8', stroke: '#475569', 'stroke-width': 0.8 }));
    // Corpo do corrugado amarelo
    g.appendChild(el('rect', { x: 4, y: 0, width: w, height: 22, rx: 2, fill: 'url(#corrYellow)', stroke: '#854d0e', 'stroke-width': 1 }));
    // Anéis corrugados
    for (var rx = 8; rx < w + 2; rx += 5) {
      g.appendChild(el('line', { x1: rx, y1: 1, x2: rx, y2: 21, stroke: '#a16207', 'stroke-width': 1.2, opacity: 0.75 }));
      g.appendChild(el('line', { x1: rx + 1.6, y1: 2, x2: rx + 1.6, y2: 20, stroke: '#fef9c3', 'stroke-width': 0.7, opacity: 0.55 }));
    }
    return g;
  }

  /** Desenha Disjuntor STECK 1P/2P, DPS STECK Vermelho ou IDR fotorrealista. */
  function renderModuloDin(cfg) {
    var g = el('g', {
      'class': 'svg-comp' + (cfg.selected ? ' selected' : ''),
      transform: 'translate(' + cfg.x + ',' + cfg.y + ')',
      'data-item-type': cfg.itemType,
      'data-item-id': cfg.id,
      filter: 'url(#qdgShadow)'
    });

    var w = cfg.w, h = cfg.h;
    var polos = cfg.polos || 1;
    var isOn = !!cfg.on;
    var isDps = cfg.tipo === 'dps';
    var isDr = cfg.tipo === 'dr';

    if (isDps) {
      // ---- DPS CLASSE II STECK VERMELHO FOTORREALISTA ----
      g.appendChild(el('rect', { 'class': 'comp-outline', x: 0, y: 0, width: w, height: h, rx: 2.5, fill: 'url(#dpsRed)', stroke: '#7f1d1d', 'stroke-width': 1.1 }));
      // Base cinza superior/inferior dos bornes
      g.appendChild(el('rect', { x: 1, y: 1, width: w - 2, height: 11, rx: 1.5, fill: '#b91c1c' }));
      g.appendChild(el('rect', { x: 1, y: h - 12, width: w - 2, height: 11, rx: 1.5, fill: '#b91c1c' }));
      g.appendChild(el('circle', { cx: w / 2, cy: 6.5, r: 3.2, fill: '#cbd5e1', stroke: '#475569', 'stroke-width': 0.7 }));
      g.appendChild(el('circle', { cx: w / 2, cy: h - 6.5, r: 3.2, fill: '#cbd5e1', stroke: '#475569', 'stroke-width': 0.7 }));
      // Cartucho plug-in destacado
      g.appendChild(el('rect', { x: 2.5, y: 15, width: w - 5, height: h - 30, rx: 2, fill: '#dc2626', stroke: '#fca5a5', 'stroke-width': 0.6 }));
      g.appendChild(el('text', { x: w / 2, y: 24, 'text-anchor': 'middle', fill: '#fff', 'font-size': 5.8, 'font-weight': 900 }, 'STECK'));
      // Janela indicadora verde (OK) ou vermelha (Atuado)
      g.appendChild(el('rect', { x: w / 2 - 6, y: 28, width: 12, height: 9, rx: 1.5, fill: cfg.ok ? '#22c55e' : '#7f1d1d', stroke: '#ffffff', 'stroke-width': 0.8 }));
      g.appendChild(el('text', { x: w / 2, y: 46, 'text-anchor': 'middle', fill: '#fee2e2', 'font-size': 5.4, 'font-weight': 800 }, 'DPS Cl.II'));
      g.appendChild(el('text', { x: w / 2, y: 54, 'text-anchor': 'middle', fill: '#fecaca', 'font-size': 5.2, 'font-family': 'monospace', 'font-weight': 700 }, '275V 20kA'));
      g.appendChild(el('text', { x: w / 2, y: 63, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 5.2, 'font-weight': 800 }, cfg.ok ? '● OK' : '✕ TROCAR'));
    } else {
      // ---- DISJUNTOR DIN STECK (1P / 2P) ou IDR 2P FOTORREALISTA ----
      g.appendChild(el('rect', { 'class': 'comp-outline', x: 0, y: 0, width: w, height: h, rx: 2.5, fill: 'url(#djBody)', stroke: '#94a3b8', 'stroke-width': 1 }));
      // Divisória entre polos (se bipolar)
      if (polos === 2) {
        g.appendChild(el('line', { x1: w / 2, y1: 1, x2: w / 2, y2: h - 1, stroke: '#cbd5e1', 'stroke-width': 0.9 }));
      }
      // Parafusos Phillips metálicos em cada polo
      for (var p = 0; p < polos; p++) {
        var px = (w / polos) * (p + 0.5);
        [6.5, h - 6.5].forEach(function (py) {
          g.appendChild(el('circle', { cx: px, cy: py, r: 3.4, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': 0.7 }));
          g.appendChild(el('line', { x1: px - 2, y1: py, x2: px + 2, y2: py, stroke: '#475569', 'stroke-width': 0.8 }));
          g.appendChild(el('line', { x1: px, y1: py - 2, x2: px, y2: py + 2, stroke: '#475569', 'stroke-width': 0.8 }));
        });
      }
      // Ressalto central frontal
      g.appendChild(el('rect', { x: 2, y: 15, width: w - 4, height: h - 30, rx: 1.5, fill: '#ffffff', stroke: '#e2e8f0', 'stroke-width': 0.7 }));
      // Marca STECK + especificação
      g.appendChild(el('text', { x: 5, y: 23, fill: isDr ? '#1d4ed8' : '#dc2626', 'font-size': 5.6, 'font-weight': 900 }, 'STECK'));
      g.appendChild(el('text', { x: 5, y: 31, fill: '#0f172a', 'font-size': 6.6, 'font-weight': 900, 'font-family': 'monospace' }, isDr ? ('IDR ' + cfg.inAmp + 'A') : ((cfg.curva || 'C') + cfg.inAmp)));
      if (isDr) {
        // Botão de teste azul "T" do IDR
        g.appendChild(el('rect', { x: w - 16, y: 19, width: 12, height: 10, rx: 2, fill: '#2563eb' }));
        g.appendChild(el('text', { x: w - 10, y: 26, 'text-anchor': 'middle', fill: '#fff', 'font-size': 6.5, 'font-weight': 900 }, 'T'));
      }
      // Janela indicadora verde/vermelha
      g.appendChild(el('rect', { x: w / 2 - 7, y: 34, width: 14, height: 4.5, rx: 1, fill: isOn ? '#dc2626' : '#16a34a' }));
      // Manopla vermelha (ou azul no IDR) com relevo 3D
      var corMan = isOn ? (isDr ? '#2563eb' : '#dc2626') : '#475569';
      var yMan = isOn ? 41 : 48;
      g.appendChild(el('rect', { x: 3.5, y: yMan, width: w - 7, height: 14, rx: 2.5, fill: corMan, stroke: '#0f172a', 'stroke-width': 0.8 }));
      g.appendChild(el('line', { x1: 6, y1: yMan + 3, x2: w - 6, y2: yMan + 3, stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.45 }));
      g.appendChild(el('text', { x: w / 2, y: yMan + 10, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 5.8, 'font-weight': 900, 'font-family': 'monospace' }, isOn ? 'I·ON' : 'O·OFF'));
    }

    if (cfg.bottomTag) {
      g.appendChild(el('text', { x: w / 2, y: h + 10, 'text-anchor': 'middle', fill: '#1e293b', 'font-size': cfg.bottomFontSize || 6.8, 'font-weight': 800, 'font-family': 'monospace' }, cfg.bottomTag));
    }
    return g;
  }

  /** Renderiza a Vista 2D Fotorrealista completa. */
  function renderVista2D(rootG, projeto, sim, uiState) {
    var est = projeto.estruturas;
    var wireHl = uiState.tool === 'wire';
    var wCls = wireHl ? 'wire-hl' : '';

    // Moldura terracota do projeto
    rootG.appendChild(el('rect', {
      x: 16, y: 16, width: 1088, height: 728, rx: 4,
      fill: 'rgba(255,255,255,0.34)', stroke: '#c2410c', 'stroke-width': 2.2
    }));

    // ---- 1. PADRÃO DE ENTRADA (Arrastável!) ----
    var ehBif = String((projeto.quadro && projeto.quadro.sistema) || '2F').indexOf('2F') >= 0;
    var inPadrao = (projeto.quadro && projeto.quadro.djPadraoIn) || (sim && sim.inGeral) || 40;
    var pd = est.padrao;
    var gPad = el('g', {
      'class': 'svg-comp' + (uiState.selectedId === 'padrao' ? ' selected' : ''),
      transform: 'translate(' + pd.x + ',' + pd.y + ')',
      'data-item-type': 'padrao', 'data-item-id': 'padrao',
      'data-drag-struct': 'padrao',
      style: 'cursor: grab;',
      filter: 'url(#qdgShadow)'
    });
    gPad.appendChild(el('rect', { 'class': 'comp-outline', x: 0, y: 0, width: pd.w, height: pd.h, rx: 10, fill: '#334155', stroke: '#1e293b', 'stroke-width': 2 }));
    gPad.appendChild(el('rect', { x: 10, y: 12, width: pd.w - 20, height: 112, rx: 6, fill: '#f1f5f9', stroke: '#64748b', 'stroke-width': 1.2 }));
    gPad.appendChild(el('rect', { x: 20, y: 32, width: pd.w - 40, height: 38, rx: 4, fill: sim.energizado ? '#064e3b' : '#1e293b' }));
    gPad.appendChild(el('text', { x: pd.w / 2, y: 49, 'text-anchor': 'middle', fill: sim.energizado ? '#6ee7b7' : '#94a3b8', 'font-family': 'monospace', 'font-size': 10.5, 'font-weight': 800 }, fmtNum(sim.potenciaTotalKw, 2) + ' kW'));
    gPad.appendChild(el('text', { x: pd.w / 2, y: 63, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-family': 'monospace', 'font-size': 8 }, projeto.quadro.tensaoV + 'V • ' + fmtNum(sim.maiorFaseA, 1) + 'A'));
    gPad.appendChild(el('text', { x: pd.w / 2, y: 114, 'text-anchor': 'middle', fill: '#334155', 'font-size': 7.5, 'font-weight': 800 }, ehBif ? 'MEDIDOR BIFÁSICO' : 'MEDIDOR MONOFÁSICO'));
    gPad.appendChild(renderModuloDin({
      id: 'padrao', itemType: 'padrao', tipo: 'disjuntor', polos: ehBif ? 2 : 1,
      x: ehBif ? 34 : 44, y: 140, w: ehBif ? 52 : 32, h: 78, inAmp: inPadrao, on: projeto.quadro.djPadraoOn, selected: false
    }));
    gPad.appendChild(el('text', { x: pd.w / 2, y: pd.h + 15, 'text-anchor': 'middle', fill: '#334155', 'font-size': 9.2, 'font-weight': 700 }, 'Padrão de Entrada ' + inPadrao + 'A (' + (ehBif ? '2P' : '1P') + ')'));

    // Haste de Aterramento / BEP junto ao Padrão de Entrada (NBR 5410 / Enel CE)
    var gBep = el('g', { transform: 'translate(' + (pd.w / 2) + ',' + (pd.h + 26) + ')' });
    gBep.appendChild(el('line', { x1: 0, y1: -26, x2: 0, y2: 14, stroke: '#16a34a', 'stroke-width': 2.4 }));
    gBep.appendChild(el('rect', { x: -16, y: 8, width: 32, height: 11, rx: 2, fill: '#dcfce7', stroke: '#15803d', 'stroke-width': 1.2 }));
    gBep.appendChild(el('text', { x: 0, y: 16, 'text-anchor': 'middle', fill: '#14532d', 'font-size': 6.5, 'font-weight': 900, 'font-family': 'monospace' }, 'BEP'));
    gBep.appendChild(el('line', { x1: 0, y1: 19, x2: 0, y2: 32, stroke: '#16a34a', 'stroke-width': 2.2 }));
    gBep.appendChild(el('line', { x1: -12, y1: 32, x2: 12, y2: 32, stroke: '#16a34a', 'stroke-width': 2.2 }));
    gBep.appendChild(el('line', { x1: -8, y1: 36, x2: 8, y2: 36, stroke: '#16a34a', 'stroke-width': 2.0 }));
    gBep.appendChild(el('line', { x1: -4, y1: 40, x2: 4, y2: 40, stroke: '#16a34a', 'stroke-width': 1.8 }));
    gBep.appendChild(el('text', { x: 0, y: 51, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 7.2, 'font-weight': 800 }, 'Haste Terra (PE)'));
    gPad.appendChild(gBep);
    rootG.appendChild(gPad);

    // ---- 2. ELETRODUTOS RÍGIDOS ELÁSTICOS (crescem/diminuem ao arrastar!) ----
    var cp = est.passagem;
    var q = est.qdg;
    var cfgQdgR = (root.QDGModel && typeof root.QDGModel.obterConfigQuadro === 'function')
      ? root.QDGModel.obterConfigQuadro(projeto.quadro && projeto.quadro.capacidadeModulos)
      : { capacidadeModulos: 16, trilhos: 2, modulosPorTrilho: 8, qW: 264, qH: 342 };
    var qW = cfgQdgR.qW, qH = cfgQdgR.qH;

    // Eletroduto 1: Padrão (saída direita) → Caixa de Passagem (entrada esquerda)
    var p1x = pd.x + pd.w, p1y = pd.y + 162;
    var c1x = cp.x,        c1y = cp.y + cp.h * 0.45;
    var mid1x = Math.round((p1x + c1x) / 2);
    rootG.appendChild(el('path', {
      d: 'M ' + p1x + ' ' + p1y + ' L ' + mid1x + ' ' + p1y + ' L ' + mid1x + ' ' + c1y + ' L ' + c1x + ' ' + c1y,
      fill: 'none', stroke: '#1e293b', 'stroke-width': 15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    rootG.appendChild(el('path', {
      d: 'M ' + p1x + ' ' + p1y + ' L ' + mid1x + ' ' + p1y + ' L ' + mid1x + ' ' + c1y + ' L ' + c1x + ' ' + c1y,
      fill: 'none', stroke: '#475569', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.45
    }));

    // Eletroduto 2: Caixa de Passagem (base) → QDG (topo esquerdo x = q.x + 24)
    var e2x1 = cp.x + cp.w / 2, e2y1 = cp.y + cp.h;
    var e2x2 = q.x + 24,        e2y2 = q.y;
    var mid2y = Math.round((e2y1 + e2y2) / 2);
    var dE2 = Math.abs(e2x1 - e2x2) < 4
      ? ('M ' + e2x2 + ' ' + e2y1 + ' L ' + e2x2 + ' ' + e2y2)
      : ('M ' + e2x1 + ' ' + e2y1 + ' L ' + e2x1 + ' ' + mid2y + ' L ' + e2x2 + ' ' + mid2y + ' L ' + e2x2 + ' ' + e2y2);
    rootG.appendChild(el('path', {
      d: dE2, fill: 'none', stroke: '#1e293b', 'stroke-width': 16, 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
    }));
    rootG.appendChild(el('path', {
      d: dE2, fill: 'none', stroke: '#64748b', 'stroke-width': 3.2, 'stroke-linejoin': 'round', opacity: 0.45
    }));
    // Bucha / arruela sextavada entrando no topo do QDG (acompanha o QDG!)
    rootG.appendChild(el('rect', { x: e2x2 - 14, y: e2y2 - 7, width: 28, height: 8, rx: 1.5, fill: '#94a3b8', stroke: '#475569', 'stroke-width': 0.9 }));
    // Cota dinâmica do comprimento do eletroduto rígido (cresce ao descer, diminui ao subir!)
    var lenPx = Math.abs(e2y2 - e2y1) + Math.abs(e2x2 - e2x1);
    var lenCm = Math.max(5, Math.round(lenPx * 0.42));
    rootG.appendChild(el('rect', { x: e2x2 + 16, y: mid2y - 10, width: 46, height: 17, rx: 4, fill: 'rgba(15,23,42,0.86)' }));
    rootG.appendChild(el('text', { x: e2x2 + 39, y: mid2y + 2, 'text-anchor': 'middle', fill: '#fde047', 'font-family': 'monospace', 'font-size': 8.5, 'font-weight': 800 }, lenCm + ' cm'));

    // ---- 3. CAIXA DE PASSAGEM LARANJA (Arrastável!) ----
    var gCp = el('g', {
      transform: 'translate(' + cp.x + ',' + cp.y + ')',
      'data-drag-struct': 'passagem',
      style: 'cursor: grab;',
      filter: 'url(#qdgShadow)'
    });
    gCp.appendChild(el('rect', { x: 0, y: 0, width: cp.w, height: cp.h, rx: 6, fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 2 }));
    gCp.appendChild(el('rect', { x: 8, y: 8, width: cp.w - 16, height: cp.h - 16, rx: 4, fill: '#fb923c', opacity: 0.45 }));
    gCp.appendChild(el('path', { d: 'M 0 40 L 42 40 L 42 92', fill: 'none', stroke: '#dc2626', 'stroke-width': 2.6 }));
    if (ehBif) {
      gCp.appendChild(el('path', { d: 'M 0 46 L 48 46 L 48 92', fill: 'none', stroke: '#1e293b', 'stroke-width': 2.6 }));
    }
    gCp.appendChild(el('path', { d: 'M 0 52 L 54 52 L 54 92', fill: 'none', stroke: '#2563eb', 'stroke-width': 2.6 }));
    gCp.appendChild(el('path', { d: 'M 0 58 L 60 58 L 60 92', fill: 'none', stroke: '#16a34a', 'stroke-width': 2.6 }));
    gCp.appendChild(el('text', { x: cp.w / 2, y: 24, 'text-anchor': 'middle', fill: '#fff', 'font-size': 7.5, 'font-weight': 800 }, 'CX. PASSAGEM'));
    rootG.appendChild(gCp);

    // ---- 4. QDG · STECK OURO BOX (Fotorrealista + Disjuntores Arrastáveis no Trilho DIN) ----
    var gQdg = el('g', { transform: 'translate(' + q.x + ',' + q.y + ')' });
    // Carcaça externa cinza-claro com borda 3D (arraste aqui para mover o QDG!)
    gQdg.appendChild(el('rect', { x: 0, y: 0, width: qW, height: qH, rx: 8, fill: 'url(#qdgCase)', stroke: '#64748b', 'stroke-width': 2.2, filter: 'url(#qdgShadow)', 'data-drag-struct': 'qdg', style: 'cursor: grab;' }));
    gQdg.appendChild(el('rect', { x: 9, y: 9, width: qW - 18, height: qH - 18, rx: 4, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 1.2, 'data-drag-struct': 'qdg', style: 'cursor: grab;' }));
    gQdg.appendChild(el('text', { 'class': 'no-print-svg', x: qW - 14, y: 23, 'text-anchor': 'end', fill: '#94a3b8', 'font-size': 7.2, 'font-weight': 700, 'pointer-events': 'none' }, '✥ ARRASTAR QDG / DISJUNTORES'));

    // ---- Calcula posições X atuais com LARGURA DIN FIXA (1 módulo = 26 px, passo 28 px; NUNCA afina!) ----
    var MOD_W = (root.QDGModel && root.QDGModel.MODULO_DIN_PX) || 26;
    var MOD_GAP = (root.QDGModel && root.QDGModel.MODULO_DIN_GAP) || 2;
    var capInfo = (root.QDGModel && typeof root.QDGModel.calcularCapacidadeModulos === 'function')
      ? root.QDGModel.calcularCapacidadeModulos(projeto)
      : { capacidadeTotal: 16, capacidadePorTrilho: 8, usadosTop: 0, usadosBot: 0, usadosTotal: 0, faltamModulos: 0, lotado: false };
    var modFn = (root.QDGModel && typeof root.QDGModel.modulosDoAparelho === 'function')
      ? root.QDGModel.modulosDoAparelho
      : function (x) { return (x && x.polos) ? x.polos : 1; };

    var topLayout = [];
    var defTopX = 20;
    var accTopMod = 0;
    projeto.protecoes.forEach(function (pr) {
      var nMod = modFn(pr);
      var mw = nMod * MOD_W + Math.max(0, nMod - 1) * MOD_GAP;
      accTopMod += nMod;
      var excedeTop = accTopMod > capInfo.capacidadePorTrilho;
      if (typeof pr.xRel !== 'number' || excedeTop) pr.xRel = defTopX;
      var rx = excedeTop ? defTopX : Math.max(16, Math.min(qW - 16 - mw, pr.xRel));
      pr.xRel = rx;
      topLayout.push({ pr: pr, x: rx, w: mw, cx: rx + mw / 2, nMod: nMod, excedente: excedeTop });
      defTopX += mw + MOD_GAP;
    });

    // ---- Calcula posições X atuais no Trilho Inferior, 3º Trilho (se 36 mód.) e espaço livre do Trilho Superior ----
    var botLayout = [];
    var defBotX = 20;
    var accBotMod = 0;
    var defBot2X = 20;
    var accBot2Mod = 0;
    var defOverflowX = 20 + capInfo.capacidadePorTrilho * (MOD_W + MOD_GAP);
    sim.circuitos.forEach(function (c, idx) {
      var rawC = projeto.circuitos[idx];
      var nMod = modFn(rawC);
      var isBip = nMod >= 2;
      var dw = nMod * MOD_W + Math.max(0, nMod - 1) * MOD_GAP;
      var railDest = 'bot';
      var yDest = 194;
      var rx = defBotX;
      var excede = false;

      if (accBotMod + nMod <= capInfo.capacidadePorTrilho) {
        railDest = 'bot';
        yDest = 194;
        if (typeof rawC.xRel === 'number' && rawC.railAtual === 'bot' && rawC.xRel >= 16 && rawC.xRel + dw <= qW - 14) {
          rx = rawC.xRel;
        } else {
          rx = defBotX;
        }
        accBotMod += nMod;
        defBotX += dw + MOD_GAP;
      } else if (capInfo.trilhos >= 3 && accBot2Mod + nMod <= capInfo.capacidadePorTrilho) {
        railDest = 'bot2';
        yDest = 326;
        rx = defBot2X;
        accBot2Mod += nMod;
        defBot2X += dw + MOD_GAP;
      } else if (accTopMod + nMod <= capInfo.capacidadePorTrilho) {
        railDest = 'top';
        yDest = 52;
        rx = defTopX;
        accTopMod += nMod;
        defTopX += dw + MOD_GAP;
      } else {
        railDest = 'bot';
        yDest = 194;
        rx = defOverflowX;
        defOverflowX += dw + MOD_GAP;
        excede = true;
      }
      rawC.xRel = rx;
      rawC.railAtual = railDest;
      botLayout.push({ c: c, raw: rawC, x: rx, y: yDest, w: dw, cx: rx + dw / 2, isBip: isBip, nMod: nMod, rail: railDest, excedente: excede });
    });

    var lGeral = topLayout.find(function (t) { return t.pr.id === projeto.quadro.djGeralId; }) || topLayout[0];
    var lDr = topLayout.find(function (t) { return t.pr.tipo === 'dr'; });
    var lDps = topLayout.filter(function (t) { return t.pr.tipo === 'dps'; });
    var semDr = botLayout.filter(function (b) { return !b.raw.drProtegido && b.rail === 'bot'; });
    var comDr = botLayout.filter(function (b) { return !!b.raw.drProtegido && b.rail === 'bot'; });
    var temSplitDr = !!(lDr && botLayout.some(function (b) { return !b.raw.drProtegido; }) && botLayout.some(function (b) { return !!b.raw.drProtegido; }));

    // Barramentos de Neutro (separados Pré-DR e Pós-DR conforme NBR 5410) e Terra Verde (base)
    if (temSplitDr) {
      gQdg.appendChild(renderBarramento(38, 14, 78, '#2563eb', '#1e3a8a', 4));
      gQdg.appendChild(el('text', { x: 77, y: 12, 'text-anchor': 'middle', fill: '#1e40af', 'font-size': 5.8, 'font-weight': 900, 'pointer-events': 'none' }, 'N · PRÉ-DR'));
      gQdg.appendChild(renderBarramento(142, 14, 96, '#0284c7', '#075985', 5));
      gQdg.appendChild(el('text', { x: 190, y: 12, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 5.8, 'font-weight': 900, 'pointer-events': 'none' }, 'N · PÓS-DR'));
    } else if (lDr && comDr.length > 0) {
      gQdg.appendChild(renderBarramento(134, 14, 104, '#0284c7', '#075985', 6));
      gQdg.appendChild(el('text', { x: 186, y: 12, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 5.8, 'font-weight': 900, 'pointer-events': 'none' }, 'N · PÓS-DR'));
    } else {
      gQdg.appendChild(renderBarramento(42, 14, 108, '#2563eb', '#1e3a8a', 8));
    }
    gQdg.appendChild(renderBarramento(42, qH - 29, 108, '#16a34a', '#14532d', 8));

    // Trilhos DIN 35mm metálicos perfurados (2 trilhos em 12/16/24 mód.; 3 trilhos em 36 mód.)
    gQdg.appendChild(renderTrilhoDin(16, 82, qW - 32));
    gQdg.appendChild(renderTrilhoDin(16, 224, qW - 32));
    if (capInfo.trilhos >= 3) {
      gQdg.appendChild(renderTrilhoDin(16, 356, qW - 32));
    }

    // ---- Fiação Interna DINÂMICA (ajusta-se em tempo real ao arrastar qualquer disjuntor!) ----
    // Entrada pelo eletroduto (x=24) → Terra PE (base) + Neutro (Pré-DR ou direto ao IDR)
    gQdg.appendChild(el('path', { 'class': wCls, d: 'M 14 0 L 14 ' + (qH - 22) + ' L 56 ' + (qH - 22), fill: 'none', stroke: '#16a34a', 'stroke-width': 2.6 }));

    if (temSplitDr || !lDr || comDr.length === 0) {
      gQdg.appendChild(el('path', { 'class': wCls, d: 'M 28 0 L 28 22 L 54 22', fill: 'none', stroke: '#2563eb', 'stroke-width': 2.4 }));
    }

    if (lGeral) {
      var gF1 = lGeral.pr.polos === 2 ? (lGeral.x + 12) : lGeral.cx;
      var gF2 = lGeral.x + lGeral.w - 12;
      gQdg.appendChild(el('path', { 'class': wCls, d: 'M 20 0 L 20 34 L ' + gF1 + ' 34 L ' + gF1 + ' 54', fill: 'none', stroke: '#dc2626', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      if (ehBif && lGeral.pr.polos === 2) {
        gQdg.appendChild(el('path', { 'class': wCls, d: 'M 24 0 L 24 40 L ' + gF2 + ' 40 L ' + gF2 + ' 54', fill: 'none', stroke: '#1e293b', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      }

      // Saída INFERIOR do Disjuntor Geral (y=130) → DPS (pós-Geral, coerente com Unifilar/Multifilar NBR 5410)
      lDps.forEach(function (dp, iD) {
        var srcX = (iD === 0 || !ehBif) ? gF1 : gF2;
        var corDps = (iD === 0 || !ehBif) ? '#dc2626' : '#1e293b';
        var yBot = 136 + iD * 4;
        var xUp = dp.x - 3;
        var yTop = 46 - iD * 4;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + srcX + ' 130 L ' + srcX + ' ' + yBot + ' L ' + xUp + ' ' + yBot + ' L ' + xUp + ' ' + yTop + ' L ' + dp.cx + ' ' + yTop + ' L ' + dp.cx + ' 54',
          fill: 'none', stroke: corDps, 'stroke-width': 2.1, 'stroke-linejoin': 'round'
        }));
        // Descida verde do DPS (PE) para o Barramento Terra na base
        var peY = 148 + iD * 5;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + dp.cx + ' 130 L ' + dp.cx + ' ' + peY + ' L ' + (88 + iD * 14) + ' ' + peY + ' L ' + (88 + iD * 14) + ' ' + (qH - 22),
          fill: 'none', stroke: '#16a34a', 'stroke-width': 2.2, 'stroke-linejoin': 'round'
        }));
      });

      // Saída inferior do Disjuntor Geral → borne SUPERIOR do IDR (Fase),
      // Entrada de Neutro no IDR (do Barramento Pré-DR ou direto da entrada),
      // e SAÍDA INFERIOR de Neutro do IDR → Barramento Neutro PÓS-DR!
      if (lDr) {
        var drInF = lDr.x + 12, drInN = lDr.x + lDr.w - 12;
        var xCanalDr = lDr.x - 4;
        var xCanalDrN = Math.min(qW - 22, lDr.x + lDr.w + 7);
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + gF1 + ' 130 L ' + gF1 + ' 142 L ' + xCanalDr + ' 142 L ' + xCanalDr + ' 46 L ' + drInF + ' 46 L ' + drInF + ' 54',
          fill: 'none', stroke: '#dc2626', 'stroke-width': 2.4, 'stroke-linejoin': 'round'
        }));
        if (temSplitDr) {
          // Neutro Pré-DR → borne superior direito do IDR
          gQdg.appendChild(el('path', { 'class': wCls, d: 'M 94 29 L 94 40 L ' + drInN + ' 40 L ' + drInN + ' 54', fill: 'none', stroke: '#2563eb', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
        } else {
          // Entrada de Neutro → direto ao borne superior direito do IDR
          gQdg.appendChild(el('path', { 'class': wCls, d: 'M 28 0 L 28 38 L ' + drInN + ' 38 L ' + drInN + ' 54', fill: 'none', stroke: '#2563eb', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
        }
        // SAÍDA INFERIOR de Neutro do IDR (y=130) → sobe para o Barramento Neutro PÓS-DR (y=29)
        var xBarPosDrIn = temSplitDr ? 158 : 152;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + drInN + ' 130 L ' + drInN + ' 142 L ' + xCanalDrN + ' 142 L ' + xCanalDrN + ' 38 L ' + xBarPosDrIn + ' 38 L ' + xBarPosDrIn + ' 29',
          fill: 'none', stroke: '#0284c7', 'stroke-width': 2.4, 'stroke-linejoin': 'round'
        }));
      }
    }

    // Saída Neutro (azul) indo do barramento correto (Pré-DR ou Pós-DR) para os 3 corrugados (E01, E02, E03)
    var condGrupos = [
      { targetY: 98,  chX: qW - 12, circs: botLayout.slice(0, 2) },
      { targetY: 174, chX: qW - 18, circs: botLayout.slice(2, 4) },
      { targetY: 272, chX: qW - 24, circs: botLayout.slice(4) }
    ];
    condGrupos.forEach(function (cg, gi) {
      var temSem = cg.circs.some(function (b) { return !b.raw.drProtegido; });
      var temCom = cg.circs.some(function (b) { return !!b.raw.drProtegido; });
      if (!lDr) {
        var bxN = 118 + gi * 12;
        gQdg.appendChild(el('path', { 'class': wCls, d: 'M ' + bxN + ' 29 L ' + bxN + ' ' + (36 + gi * 5) + ' L ' + cg.chX + ' ' + (36 + gi * 5) + ' L ' + cg.chX + ' ' + cg.targetY + ' L ' + (qW + 14) + ' ' + cg.targetY, fill: 'none', stroke: '#2563eb', 'stroke-width': 2.1 }));
      } else {
        if (temSem && temSplitDr) {
          var bxPre = 72 + gi * 14;
          var yPre = 35 + gi * 3;
          gQdg.appendChild(el('path', { 'class': wCls, d: 'M ' + bxPre + ' 29 L ' + bxPre + ' ' + yPre + ' L ' + cg.chX + ' ' + yPre + ' L ' + cg.chX + ' ' + cg.targetY + ' L ' + (qW + 14) + ' ' + cg.targetY, fill: 'none', stroke: '#2563eb', 'stroke-width': 2.1 }));
        }
        if (temCom || (!temSem && comDr.length > 0)) {
          var bxPos = (temSplitDr ? 182 : 174) + gi * 16;
          var yPos = 39 + gi * 4;
          var yOff = (temSem && temSplitDr) ? 3 : 0;
          gQdg.appendChild(el('path', { 'class': wCls, d: 'M ' + bxPos + ' 29 L ' + bxPos + ' ' + yPos + ' L ' + (cg.chX - yOff) + ' ' + yPos + ' L ' + (cg.chX - yOff) + ' ' + (cg.targetY + yOff) + ' L ' + (qW + 14) + ' ' + (cg.targetY + yOff), fill: 'none', stroke: '#0284c7', 'stroke-width': 2.1 }));
        }
      }
    });

    // Saída Terra PE (verde) indo do Barramento Terra inferior para TODOS os 3 corrugados da direita (E01, E02, E03)
    gQdg.appendChild(el('path', { 'class': wCls, d: 'M 122 ' + (qH - 22) + ' L ' + (qW - 8) + ' ' + (qH - 22) + ' L ' + (qW - 8) + ' 102 L ' + (qW + 14) + ' 102', fill: 'none', stroke: '#16a34a', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
    gQdg.appendChild(el('path', { 'class': wCls, d: 'M 134 ' + (qH - 22) + ' L ' + (qW - 14) + ' ' + (qH - 22) + ' L ' + (qW - 14) + ' 178 L ' + (qW + 14) + ' 178', fill: 'none', stroke: '#16a34a', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
    gQdg.appendChild(el('path', { 'class': wCls, d: 'M 144 ' + (qH - 22) + ' L ' + (qW - 20) + ' ' + (qH - 22) + ' L ' + (qW - 20) + ' 276 L ' + (qW + 14) + ' 276', fill: 'none', stroke: '#16a34a', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));

    // ---- Barramento Pente dinâmico SEPARADO: Grupo Sem DR (pós-Geral) + Grupo Com DR (Áreas Molhadas) ----
    if (botLayout.length > 0) {
      var gFeedX = lGeral ? (lGeral.pr.polos === 2 ? (lGeral.x + 12) : lGeral.cx) : 40;
      var gFeedX2 = (lGeral && ehBif && lGeral.pr.polos === 2) ? (lGeral.x + lGeral.w - 12) : null;
      var drFeedX = lDr ? (lDr.x + 12) : gFeedX;

      if (semDr.length > 0) {
        var minS = Math.min.apply(null, semDr.map(function (b) { return b.x; }));
        var maxS = Math.max.apply(null, semDr.map(function (b) { return b.x + b.w; }));
        // Fio vermelho direto da saída do Disjuntor Geral → Pente SEM DR (Iluminação / Áreas Secas)
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + gFeedX + ' 130 L ' + gFeedX + ' 158 L ' + (minS + 10) + ' 158 L ' + (minS + 10) + ' 184',
          fill: 'none', stroke: '#dc2626', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
        }));
        gQdg.appendChild(el('rect', { x: minS - 2, y: 180, width: (maxS - minS) + 4, height: 14, rx: 2, fill: '#fee2e2', stroke: '#dc2626', 'stroke-width': 1.1 }));
        gQdg.appendChild(el('text', { x: (minS + maxS) / 2, y: 177, 'text-anchor': 'middle', fill: '#b91c1c', 'font-size': 6.3, 'font-weight': 800, 'pointer-events': 'none' }, 'SEM DR'));
      }

      if (comDr.length > 0) {
        var minD = Math.min.apply(null, comDr.map(function (b) { return b.x; }));
        var maxD = Math.max.apply(null, comDr.map(function (b) { return b.x + b.w; }));
        // Fio laranja saindo do IDR 30 mA → Pente PÓS-DR (Áreas Molhadas)
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + drFeedX + ' 130 L ' + drFeedX + ' 166 L ' + (minD + 10) + ' 166 L ' + (minD + 10) + ' 184',
          fill: 'none', stroke: '#ea580c', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
        }));
        // No modo Bifásico (2F), leva também F2 (preto) da saída do Geral ao pente dos circuitos F2
        if (gFeedX2) {
          gQdg.appendChild(el('path', {
            'class': wCls,
            d: 'M ' + gFeedX2 + ' 130 L ' + gFeedX2 + ' 170 L ' + (maxD - 10) + ' 170 L ' + (maxD - 10) + ' 184',
            fill: 'none', stroke: '#1e293b', 'stroke-width': 2.3, 'stroke-linejoin': 'round'
          }));
        }
        gQdg.appendChild(el('rect', { x: minD - 2, y: 180, width: (maxD - minD) + 4, height: 14, rx: 2, fill: '#dbeafe', stroke: '#2563eb', 'stroke-width': 1.1 }));
        gQdg.appendChild(el('text', { x: (minD + maxD) / 2, y: 177, 'text-anchor': 'middle', fill: '#1d4ed8', 'font-size': 6.3, 'font-weight': 800, 'pointer-events': 'none' }, 'PÓS-DR 30mA'));
      }
    }

    // ---- Fios de saída de cada disjuntor (trilho inferior, 3º trilho e espaço livre do trilho superior) ----
    botLayout.forEach(function (b, idx) {
      var corOut = b.c.alimentado ? (b.c.fase === 'F2' ? '#ea580c' : '#dc2626') : '#94a3b8';
      var targetY = idx < 2 ? 93 : (idx < 4 ? 169 : 267);
      if (b.rail === 'top') {
        var topFeedSrc = (b.raw.drProtegido && lDr) ? (lDr.x + 12) : (lGeral ? (lGeral.pr.polos === 2 ? (lGeral.x + 12) : lGeral.cx) : 40);
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + topFeedSrc + ' 130 L ' + topFeedSrc + ' 146 L ' + b.cx + ' 146 L ' + b.cx + ' 46 L ' + b.cx + ' 54',
          fill: 'none', stroke: b.raw.drProtegido ? '#ea580c' : '#dc2626', 'stroke-width': 1.8, 'stroke-linejoin': 'round'
        }));
        var outTopY = 136 + (idx % 3) * 4;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + b.cx + ' 130 L ' + b.cx + ' ' + outTopY + ' L ' + (qW - 14 - (idx % 4) * 2) + ' ' + outTopY + ' L ' + (qW - 14 - (idx % 4) * 2) + ' ' + targetY + ' L ' + (qW + 10) + ' ' + targetY,
          fill: 'none', stroke: corOut, 'stroke-width': 1.9, 'stroke-linejoin': 'round'
        }));
      } else if (b.rail === 'bot2') {
        var b2FeedSrc = (b.raw.drProtegido && lDr) ? (lDr.x + 12) : (lGeral ? (lGeral.pr.polos === 2 ? (lGeral.x + 12) : lGeral.cx) : 40);
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + b2FeedSrc + ' 130 L ' + b2FeedSrc + ' 312 L ' + b.cx + ' 312 L ' + b.cx + ' 326',
          fill: 'none', stroke: b.raw.drProtegido ? '#ea580c' : '#dc2626', 'stroke-width': 1.8, 'stroke-linejoin': 'round'
        }));
        var outB2Y = 412 + (idx % 3) * 4;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + b.cx + ' 404 L ' + b.cx + ' ' + outB2Y + ' L ' + (qW - 14 - (idx % 5) * 2) + ' ' + outB2Y + ' L ' + (qW - 14 - (idx % 5) * 2) + ' ' + targetY + ' L ' + (qW + 10) + ' ' + targetY,
          fill: 'none', stroke: corOut, 'stroke-width': 1.9, 'stroke-linejoin': 'round'
        }));
      } else {
        var outY = 282 + (idx % 3) * 5;
        gQdg.appendChild(el('path', {
          'class': wCls,
          d: 'M ' + b.cx + ' 272 L ' + b.cx + ' ' + outY + ' L ' + (qW - 14 - (idx % 6) * 2) + ' ' + outY + ' L ' + (qW - 14 - (idx % 6) * 2) + ' ' + targetY + ' L ' + (qW + 10) + ' ' + targetY,
          fill: 'none', stroke: corOut, 'stroke-width': 2.0, 'stroke-linejoin': 'round'
        }));
      }
    });

    // ---- Desenha módulos do Trilho Superior (com arrasto horizontal no trilho!) ----
    topLayout.forEach(function (t) {
      var modP = renderModuloDin({
        id: t.pr.id, itemType: 'protecao', tipo: t.pr.tipo, polos: t.pr.polos,
        x: t.x, y: 52, w: t.w, h: 80,
        inAmp: t.pr.In || 40, on: t.pr.ligado, ok: t.pr.ok,
        bottomTag: t.pr.tipo === 'dps' ? t.pr.nome.split(' ')[1] : (t.pr.tipo === 'dr' ? 'IDR 30mA' : ('GERAL ' + (t.pr.In || 40) + 'A')),
        selected: uiState.selectedId === t.pr.id
      });
      modP.setAttribute('data-drag-din-type', 'protecao');
      modP.setAttribute('data-drag-din-id', t.pr.id);
      modP.style.cursor = 'ew-resize';
      gQdg.appendChild(modP);
    });

    // ---- Desenha disjuntores de circuitos (trilho inferior + espaço livre no superior; excedente >16 em vermelho!) ----
    botLayout.forEach(function (b) {
      var fora = !!(b.excedente || (b.c && b.c.foraDoQuadro));
      var modC = renderModuloDin({
        id: b.c.id, itemType: 'circuito', tipo: 'disjuntor', polos: b.nMod || 1,
        x: b.x, y: b.y, w: b.w, h: 78,
        inAmp: b.c.In, curva: b.c.curva || 'C', on: !fora && b.c.ligado && !b.c.desarmado,
        bottomTag: b.c.id + '·' + b.c.fase,
        bottomFontSize: 5.6,
        selected: uiState.selectedId === b.c.id
      });
      modC.setAttribute('data-drag-din-type', 'circuito');
      modC.setAttribute('data-drag-din-id', b.c.id);
      modC.setAttribute('data-din-w', String(b.w));
      modC.setAttribute('data-din-rail', b.rail);
      modC.setAttribute('data-mod-excedente', b.excedente ? '1' : '0');
      modC.style.cursor = 'ew-resize';
      if (b.excedente) {
        modC.appendChild(el('rect', { x: -1.5, y: -1.5, width: b.w + 3, height: 81, rx: 4, fill: 'rgba(220,38,38,0.18)', stroke: '#dc2626', 'stroke-width': 2.2, 'stroke-dasharray': '4 2', 'pointer-events': 'none' }));
        modC.appendChild(el('rect', { x: 0, y: -13, width: b.w, height: 11, rx: 2, fill: '#dc2626', 'pointer-events': 'none' }));
        modC.appendChild(el('text', { x: b.w / 2, y: -5, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 5.6, 'font-weight': 900, 'pointer-events': 'none' }, 'FORA'));
      }
      gQdg.appendChild(modC);
    });

    // ---- Linha-guia visual do IMÃ quando um disjuntor cola no vizinho ----
    if (uiState.snapGuide) {
      var gy1 = uiState.snapGuide.rail === 'top' ? 46 : 186;
      var gy2 = uiState.snapGuide.rail === 'top' ? 138 : 278;
      gQdg.appendChild(el('line', {
        x1: uiState.snapGuide.x, y1: gy1, x2: uiState.snapGuide.x, y2: gy2,
        stroke: '#0ea5e9', 'stroke-width': 1.8, 'stroke-dasharray': '3 2', 'pointer-events': 'none'
      }));
    }

    // ---- 3 Eletrodutos Corrugados Amarelos saindo pela lateral direita do QDG ----
    gQdg.appendChild(renderCorrugado(qW, 82, 42, 'E01 · DN 25'));
    gQdg.appendChild(renderCorrugado(qW, 158, 42, 'E02 · DN 25'));
    gQdg.appendChild(renderCorrugado(qW, 256, 42, 'E03 · DN 25'));

    rootG.appendChild(gQdg);

    // ---- 5. PAINEL DE TELEMETRIA AO VIVO + CARTÕES DE CIRCUITOS À DIREITA ----
    var panelX = Math.max(620, q.x + qW + 82);
    var gTel = el('g', { transform: 'translate(' + panelX + ', 286)', filter: 'url(#qdgShadow)' });
    gTel.appendChild(el('rect', { x: 0, y: 0, width: 210, height: 68, rx: 8, fill: '#0f172a', stroke: '#334155', 'stroke-width': 1.4 }));
    gTel.appendChild(el('text', { x: 12, y: 17, fill: '#94a3b8', 'font-size': 8, 'font-weight': 700 }, 'CIRCUITOS · POTÊNCIA AGORA'));
    gTel.appendChild(el('text', { x: 12, y: 40, fill: '#38bdf8', 'font-family': 'monospace', 'font-size': 17, 'font-weight': 800 }, fmtNum(sim.potenciaTotalKw, 2) + ' kW'));
    gTel.appendChild(el('text', { x: 198, y: 40, 'text-anchor': 'end', fill: '#f8fafc', 'font-family': 'monospace', 'font-size': 12.5, 'font-weight': 800 }, fmtNum(sim.maiorFaseA, 1) + ' A'));
    gTel.appendChild(el('rect', { x: 12, y: 50, width: 186, height: 6, rx: 3, fill: '#1e293b' }));
    gTel.appendChild(el('rect', { x: 12, y: 50, width: Math.min(186, (sim.pctF1 / 100) * 186), height: 6, rx: 3, fill: sim.pctF1 > 85 ? '#ef4444' : '#22c55e' }));
    rootG.appendChild(gTel);

    sim.circuitos.forEach(function (c, idx) {
      var cardY = 368 + idx * 68;
      var corY = q.y + (idx < 2 ? 93 : (idx < 4 ? 169 : 267));
      var corNExt = c.drProtegido ? '#0284c7' : '#2563eb';
      // Fase (vermelho/laranja) + Neutro (azul Pré/Pós-DR) + Terra PE (verde obrigatório NBR 5410 em todos os circuitos)
      rootG.appendChild(el('path', {
        d: 'M ' + (q.x + qW + 42) + ' ' + (corY - 3) + ' L ' + (panelX - 24) + ' ' + (corY - 3) + ' L ' + (panelX - 24) + ' ' + (cardY + 21) + ' L ' + panelX + ' ' + (cardY + 21),
        fill: 'none', stroke: c.alimentado ? (c.fase === 'F2' ? '#ea580c' : '#dc2626') : '#94a3b8',
        'stroke-width': wireHl ? 3.0 : 2, 'stroke-dasharray': c.alimentado ? '' : '4 3'
      }));
      rootG.appendChild(el('path', {
        d: 'M ' + (q.x + qW + 42) + ' ' + (corY + 2) + ' L ' + (panelX - 18) + ' ' + (corY + 2) + ' L ' + (panelX - 18) + ' ' + (cardY + 28) + ' L ' + panelX + ' ' + (cardY + 28),
        fill: 'none', stroke: corNExt,
        'stroke-width': wireHl ? 2.6 : 1.7
      }));
      rootG.appendChild(el('path', {
        d: 'M ' + (q.x + qW + 42) + ' ' + (corY + 7) + ' L ' + (panelX - 12) + ' ' + (corY + 7) + ' L ' + (panelX - 12) + ' ' + (cardY + 35) + ' L ' + panelX + ' ' + (cardY + 35),
        fill: 'none', stroke: '#16a34a',
        'stroke-width': wireHl ? 2.6 : 1.7
      }));

      var gCard = el('g', {
        'class': 'svg-comp' + (uiState.selectedId === c.id ? ' selected' : ''),
        transform: 'translate(' + panelX + ',' + cardY + ')',
        'data-item-type': 'circuito', 'data-item-id': c.id
      });
      gCard.appendChild(el('rect', {
        'class': 'comp-outline', x: 0, y: 0, width: 290, height: 56, rx: 8,
        fill: '#ffffff', stroke: c.sobrecarga ? '#dc2626' : (c.alimentado ? '#86efac' : '#cbd5e1'), 'stroke-width': 1.4
      }));
      gCard.appendChild(el('circle', { cx: 16, cy: 20, r: 5, fill: c.sobrecarga ? '#dc2626' : (c.alimentado ? '#16a34a' : '#94a3b8') }));
      var nomeCard = String(c.nome || '');
      if (nomeCard.length > 24) nomeCard = nomeCard.slice(0, 23) + '…';
      gCard.appendChild(el('text', { x: 28, y: 23, fill: '#0f172a', 'font-size': 10.5, 'font-weight': 800 }, c.id + ' · ' + nomeCard));
      gCard.appendChild(el('text', { x: 278, y: 23, 'text-anchor': 'end', 'font-family': 'monospace', 'font-size': 10.5, 'font-weight': 800, fill: c.sobrecarga ? '#dc2626' : '#0f172a' }, fmtNum(c.correnteA, 1) + ' A / ' + c.In + ' A'));
      gCard.appendChild(el('text', { x: 28, y: 40, fill: '#64748b', 'font-size': 9.5, 'font-weight': 600 }, c.fase + ' · Cabo ' + c.caboMm2 + ' mm² · ' + Math.round(c.potenciaW) + ' W'));
      gCard.appendChild(el('rect', { x: 188, y: 33, width: 90, height: 7, rx: 3.5, fill: '#e2e8f0' }));
      gCard.appendChild(el('rect', { x: 188, y: 33, width: Math.min(90, (c.pctDisjuntor / 100) * 90), height: 7, rx: 3.5, fill: c.pctDisjuntor > 95 ? '#dc2626' : (c.pctDisjuntor > 70 ? '#d97706' : '#16a34a') }));
      rootG.appendChild(gCard);
    });
  }

  /** Converte o modelo JSON do QDG Studio + simulação ao vivo para o formato da PranchaQDCPro. */
  function converterProjetoParaPrancha(projeto, sim) {
    var tensao = (projeto.quadro && projeto.quadro.tensaoV) || 220;
    var bifasico = !!(projeto.quadro && String(projeto.quadro.sistema || '').indexOf('2F') >= 0);
    var inGeral = (sim && sim.inGeral) || 40;
    var protecoes = Array.isArray(projeto.protecoes) ? projeto.protecoes : [];
    var dpsLista = protecoes.filter(function (p) { return p.tipo === 'dps'; });
    var drItem = protecoes.find(function (p) { return p.tipo === 'dr'; });
    var djPadraoIn = (projeto.quadro && projeto.quadro.djPadraoIn) || inGeral;
    return {
      tensao: tensao,
      sistema: bifasico ? 'F+F' : 'F+N',
      djPadraoIn: djPadraoIn,
      disjuntorGeral: inGeral,
      correnteGeral: (sim && sim.maiorFaseA) || 0,
      potenciaTotalVA: Math.round(((sim && sim.potenciaTotalKw) || 0) * 1000),
      demandaTotalVA: Math.round(((sim && sim.potenciaTotalKw) || 0) * 1000),
      qtdDps: dpsLista.length,
      dpsNomes: dpsLista.map(function (d, i) { return d.nome || ('DPS L' + (i + 1)); }),
      temDr: !!drItem,
      drIn: (drItem && drItem.In) || inGeral,
      temReserva: false,
      enel: {
        disjEnel: djPadraoIn,
        cabo: inGeral >= 50 ? 16 : 10,
        terra: 6,
        tipo: (bifasico ? 'Bifásico 220/127 V (2F+N+T)' : 'Monofásico ' + tensao + ' V (F+N+T)')
      },
      circuitos: (sim && sim.circuitos ? sim.circuitos : []).map(function (c, idx) {
        var nmL = String(c.nome || '').toLowerCase();
        var tipoC = (nmL.indexOf('ilumina') >= 0 || nmL.indexOf('lâmp') >= 0 || nmL.indexOf('lamp') >= 0)
          ? 'ilum'
          : ((nmL.indexOf('tue') >= 0 || nmL.indexOf('chuveiro') >= 0 || nmL.indexOf('máquina') >= 0 || nmL.indexOf('maquina') >= 0 || nmL.indexOf('ar-') >= 0 || nmL.indexOf('forno') >= 0 || nmL.indexOf('torneira') >= 0)
            ? 'tue'
            : 'tug');
        return {
          num: idx + 1,
          nome: c.nome || c.id,
          tipo: tipoC,
          va: Math.round(c.va || c.potenciaW || 0),
          ib: c.correnteA || 0,
          cabo: c.caboMm2 || 2.5,
          disj: c.In || 16,
          curva: c.curva || 'C',
          idr: c.drProtegido !== false
        };
      })
    };
  }

  /** Renderiza a Prancha Unifilar ou Multifilar Profissional (estilo QDG Studio / ABNT). */
  function renderPranchaPro(rootG, projeto, sim, modo, uiState, offsetX) {
    if (!root.PranchaQDCPro) return;
    var dados = converterProjetoParaPrancha(projeto, sim);
    var svgStr = modo === 'multifilar'
      ? root.PranchaQDCPro.gerarSvgMultifilarPro(dados, uiState.selectedId)
      : root.PranchaQDCPro.gerarSvgUnifilarPro(dados, uiState.selectedId);
    var parser = new DOMParser();
    var doc = parser.parseFromString(svgStr, 'image/svg+xml');
    var innerSvg = doc.documentElement;
    if (!innerSvg || innerSvg.nodeName.toLowerCase() !== 'svg') return;

    var gP = el('g', { transform: 'translate(' + (offsetX || 40) + ', 36)', 'data-prancha-wrap': modo });
    // Copia o conteúdo vetorial da prancha para dentro do worldGroup (mantendo zoom/pan nativos!)
    Array.prototype.slice.call(innerSvg.childNodes).forEach(function (ch) {
      gP.appendChild(document.importNode(ch, true));
    });
    rootG.appendChild(gP);
  }

  /** Camada de Termografia ao Vivo (NBR 5410) sobre os condutores do QDG 2D. */
  function renderTermografiaQdg(rootG, uiState) {
    if (!uiState.termografia || !root.QDG_MEASURE_DATA || !root.QDG_MEASURE_DATA.fios) return;
    var gT = el('g', { id: 'layerTermografia', 'pointer-events': 'none' });
    gT.appendChild(el('rect', { x: 0, y: 0, width: 1120, height: 760, fill: 'rgba(15, 23, 42, 0.22)' }));

    function capCabo(bitStr) {
      var b = parseFloat(String(bitStr || '2.5').replace(',', '.')) || 2.5;
      if (b >= 10) return 50;
      if (b >= 6) return 36;
      if (b >= 4) return 28;
      if (b >= 2.5) return 21;
      return 15.5;
    }

    root.QDG_MEASURE_DATA.fios.forEach(function (f) {
      if (!f.pts || f.pts.length < 2) return;
      var iAmp = Math.abs(f.currentA || 0);
      var ratio = iAmp / capCabo(f.bitola);
      var tempC = Math.min(140, Math.round(25 + 45 * Math.pow(Math.max(0, ratio), 1.65)));
      var cor = ratio > 1 ? '#ef4444' : (ratio >= 0.8 ? '#f97316' : (ratio >= 0.4 ? '#facc15' : '#38bdf8'));
      var dStr = f.pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      gT.appendChild(el('path', {
        d: dStr, fill: 'none', stroke: cor,
        'stroke-width': iAmp >= 0.1 ? (ratio > 1 ? 11 : 8) : 4.5,
        opacity: iAmp >= 0.1 ? 0.56 : 0.22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }));
      if (iAmp >= 0.5) {
        var mid = f.pts[Math.floor(f.pts.length / 2)];
        gT.appendChild(el('rect', { x: mid[0] - 18, y: mid[1] - 15, width: 36, height: 13, rx: 4, fill: '#0f172a', stroke: cor, 'stroke-width': 1.1 }));
        gT.appendChild(el('text', { x: mid[0], y: mid[1] - 6, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 7.5, 'font-weight': 900, 'font-family': 'monospace' }, tempC + '°C'));
      }
    });

    // Legenda térmica
    gT.appendChild(el('rect', { x: 878, y: 16, width: 222, height: 34, rx: 8, fill: '#0f172a', stroke: '#f97316', 'stroke-width': 1.3 }));
    gT.appendChild(el('text', { x: 888, y: 28, fill: '#fde047', 'font-size': 8.2, 'font-weight': 900 }, '🌡 TERMOGRAFIA AO VIVO (NBR 5410)'));
    [['#38bdf8', '25°C'], ['#facc15', '45°C'], ['#f97316', '65°C'], ['#ef4444', '70°C+']].forEach(function (it, k) {
      gT.appendChild(el('rect', { x: 888 + k * 52, y: 34, width: 10, height: 8, rx: 2, fill: it[0] }));
      gT.appendChild(el('text', { x: 901 + k * 52, y: 41, fill: '#e2e8f0', 'font-size': 7.5, 'font-weight': 700 }, it[1]));
    });
    rootG.appendChild(gT);
  }

  function renderCanvas(svgEl, projeto, sim, uiState) {
    svgEl.innerHTML = '';
    svgEl.setAttribute('shape-rendering', 'geometricPrecision');
    svgEl.appendChild(criarDefs());

    // Zoom vetorial nativo via viewBox (alta nitidez real até 400% sem borrar!)
    var ehPranchaSo = uiState.viewMode === 'unifilar' || uiState.viewMode === 'multifilar';
    var baseW = ehPranchaSo ? 960 : (uiState.viewMode === 'ambos' ? 1960 : 1120);
    var baseH = uiState.viewMode === 'multifilar' ? 680 : 760;
    var z = Math.max(0.5, Math.min(4.0, uiState.zoom || 1));
    var vbW = baseW / z;
    var vbH = baseH / z;
    var vbX = (baseW - vbW) / 2 - (uiState.panX || 0) / z;
    var vbY = (baseH - vbH) / 2 - (uiState.panY || 0) / z;
    svgEl.setAttribute('viewBox', vbX.toFixed(1) + ' ' + vbY.toFixed(1) + ' ' + vbW.toFixed(1) + ' ' + vbH.toFixed(1));

    var world = el('g', { id: 'worldGroup' });
    if (uiState.viewMode === 'unifilar' || uiState.viewMode === 'multifilar') {
      renderPranchaPro(world, projeto, sim, uiState.viewMode, uiState, 40);
    } else if (uiState.viewMode === 'ambos') {
      renderVista2D(world, projeto, sim, uiState);
      renderPranchaPro(world, projeto, sim, 'unifilar', uiState, 1080);
    } else {
      renderVista2D(world, projeto, sim, uiState);
    }

    var measureReading = null;
    if (!ehPranchaSo && root.QDGInstruments) {
      measureReading = root.QDGInstruments.renderInstrumentos(world, projeto, sim, uiState);
    }
    if (!ehPranchaSo && uiState.termografia) {
      renderTermografiaQdg(world, uiState);
    }

    svgEl.appendChild(world);
    return measureReading;
  }

  root.QDGRenderer = {
    renderCanvas: renderCanvas,
    converterProjetoParaPrancha: converterProjetoParaPrancha
  };
})(window);
