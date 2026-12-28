/**
 * ============================================================================
 * MÓDULO: instruments.js — Instrumentos de Medição (Multímetro + Amperímetro)
 * ============================================================================
 * Implementa as duas ferramentas da seção MEDIR:
 *   1. Multímetro Digital (V~): corpo arrastável + pontas de prova vermelha e
 *      preta livres com cabos flexíveis em curva Bézier e encaixe magnético nos
 *      bornes reais do quadro (127 V F-N/F-PE, 220 V F1-F2, 0 V sem tensão).
 *   2. Alicate Amperímetro (A~): garra articulada que ABRE enquanto procura
 *      um condutor e FECHA automaticamente ao detectar/abraçar qualquer fio,
 *      lendo a corrente instantânea da simulação elétrica.
 * ============================================================================
 */
(function (root) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, String(attrs[k])); });
    }
    if (text != null) node.textContent = String(text);
    return node;
  }

  function fmtNum(v, dec) {
    return Number(v || 0).toFixed(dec).replace('.', ',');
  }

  /** Distância de um ponto (px, py) ao segmento (x1,y1)-(x2,y2), retornando também o ponto projetado. */
  function distPontoSegmento(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var len2 = dx * dx + dy * dy;
    var t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    var projX = x1 + t * dx;
    var projY = y1 + t * dy;
    return { dist: Math.hypot(px - projX, py - projY), x: projX, y: projY };
  }

  /**
   * Coleta todos os bornes (pontos de medição de tensão) e fios (condutores de
   * medição de corrente) nas coordenadas globais do SVG, sincronizados com o
   * arrasto do QDG, da Caixa de Passagem e dos disjuntores no trilho DIN.
   */
  function coletarPontosDeMedicao(projeto, sim) {
    var bornes = [];
    var fios = [];
    var cp = projeto.estruturas.passagem;
    var q = projeto.estruturas.qdg;
    var cfgQdgI = (root.QDGModel && typeof root.QDGModel.obterConfigQuadro === 'function')
      ? root.QDGModel.obterConfigQuadro(projeto.quadro && projeto.quadro.capacidadeModulos)
      : { qW: 264, qH: 342 };
    var qW = cfgQdgI.qW, qH = cfgQdgI.qH;
    var ehBif = String((projeto.quadro && projeto.quadro.sistema) || '2F').indexOf('2F') >= 0;

    var enerRede = !!(projeto.quadro.energizado && projeto.quadro.djPadraoOn);
    var pGeral = projeto.protecoes.find(function (p) { return p.id === projeto.quadro.djGeralId; });
    var pDr = projeto.protecoes.find(function (p) { return p.tipo === 'dr'; });
    var geralOn = enerRede && (!pGeral || pGeral.ligado);
    var drOn = geralOn && (!pDr || pDr.ligado);

    // ---- 1. BORNES DA CAIXA DE PASSAGEM ----
    bornes.push({ id: 'cp-f1', label: 'Cx. Passagem · F1', x: cp.x + 26, y: cp.y + 39, phase: enerRede ? 'F1' : null });
    if (ehBif) {
      bornes.push({ id: 'cp-f2', label: 'Cx. Passagem · F2', x: cp.x + 42, y: cp.y + 46, phase: enerRede ? 'F2' : null });
    }
    bornes.push({ id: 'cp-n',  label: 'Cx. Passagem · Neutro', x: cp.x + 54, y: cp.y + 52, phase: 'N' });
    bornes.push({ id: 'cp-pe', label: 'Cx. Passagem · Terra (PE)', x: cp.x + 60, y: cp.y + 58, phase: 'PE' });

    // ---- 2. BARRAMENTOS DO QDG (NEUTRO PRÉ-DR / PÓS-DR + TERRA VERDE) ----
    bornes.push({ id: 'qdg-n-1', label: 'Barramento Neutro Pré-DR (N)', x: q.x + 56, y: q.y + 22, phase: 'N' });
    bornes.push({ id: 'qdg-n-2', label: 'Barramento Neutro Pré-DR (N)', x: q.x + 94, y: q.y + 22, phase: 'N' });
    bornes.push({ id: 'qdg-n-3', label: 'Barramento Neutro Pós-DR (N)', x: q.x + 178, y: q.y + 22, phase: drOn ? 'N' : null });
    bornes.push({ id: 'qdg-pe-1', label: 'Barramento Terra (PE)', x: q.x + 56, y: q.y + qH - 22, phase: 'PE' });
    bornes.push({ id: 'qdg-pe-2', label: 'Barramento Terra (PE)', x: q.x + 96, y: q.y + qH - 22, phase: 'PE' });
    bornes.push({ id: 'qdg-pe-3', label: 'Barramento Terra (PE)', x: q.x + 132, y: q.y + qH - 22, phase: 'PE' });

    // ---- 3. MÓDULOS DO TRILHO SUPERIOR (GERAL, DPS, IDR — largura DIN fixa) ----
    var MOD_W_I = (root.QDGModel && root.QDGModel.MODULO_DIN_PX) || 26;
    var MOD_GAP_I = (root.QDGModel && root.QDGModel.MODULO_DIN_GAP) || 2;
    var modFnI = (root.QDGModel && typeof root.QDGModel.modulosDoAparelho === 'function')
      ? root.QDGModel.modulosDoAparelho
      : function (x) { return (x && x.polos) ? x.polos : 1; };
    var topLayout = [];
    var defTopX = 20;
    projeto.protecoes.forEach(function (pr) {
      var nMod = modFnI(pr);
      var mw = nMod * MOD_W_I + Math.max(0, nMod - 1) * MOD_GAP_I;
      var rx = typeof pr.xRel === 'number' ? pr.xRel : defTopX;
      topLayout.push({ pr: pr, x: rx, w: mw, cx: rx + mw / 2 });
      defTopX += mw + MOD_GAP_I;
    });

    topLayout.forEach(function (t, iTop) {
      if (t.pr.id === projeto.quadro.djGeralId) {
        if (ehBif) {
          bornes.push({ id: 'geral-in-f1',  label: 'Disj. Geral · Entrada F1', x: q.x + t.x + 12, y: q.y + 56, phase: enerRede ? 'F1' : null });
          bornes.push({ id: 'geral-in-f2',  label: 'Disj. Geral · Entrada F2', x: q.x + t.x + t.w - 12, y: q.y + 56, phase: enerRede ? 'F2' : null });
          bornes.push({ id: 'geral-out-f1', label: 'Disj. Geral · Saída F1',   x: q.x + t.x + 12, y: q.y + 128, phase: geralOn ? 'F1' : null });
          bornes.push({ id: 'geral-out-f2', label: 'Disj. Geral · Saída F2',   x: q.x + t.x + t.w - 12, y: q.y + 128, phase: geralOn ? 'F2' : null });
        } else {
          bornes.push({ id: 'geral-in-f1',  label: 'Disj. Geral · Entrada F1', x: q.x + t.cx, y: q.y + 56, phase: enerRede ? 'F1' : null });
          bornes.push({ id: 'geral-out-f1', label: 'Disj. Geral · Saída F1',   x: q.x + t.cx, y: q.y + 128, phase: geralOn ? 'F1' : null });
        }
      } else if (t.pr.tipo === 'dps') {
        var phDps = (!ehBif || iTop % 2 === 1) ? 'F1' : 'F2';
        bornes.push({ id: t.pr.id + '-in',  label: t.pr.nome + ' · Entrada ' + phDps, x: q.x + t.cx, y: q.y + 56, phase: geralOn ? phDps : null });
        bornes.push({ id: t.pr.id + '-out', label: t.pr.nome + ' · Saída PE',         x: q.x + t.cx, y: q.y + 128, phase: 'PE' });
      } else if (t.pr.tipo === 'dr') {
        bornes.push({ id: 'dr-in-f1',  label: 'IDR 30mA · Entrada Fase',   x: q.x + t.x + 12, y: q.y + 56, phase: geralOn ? 'F1' : null });
        bornes.push({ id: 'dr-in-n',   label: 'IDR 30mA · Entrada Neutro', x: q.x + t.x + t.w - 12, y: q.y + 56, phase: 'N' });
        bornes.push({ id: 'dr-out-f1', label: 'IDR 30mA · Saída Fase',     x: q.x + t.x + 12, y: q.y + 128, phase: drOn ? 'F1' : null });
        bornes.push({ id: 'dr-out-n',  label: 'IDR 30mA · Saída Neutro',   x: q.x + t.x + t.w - 12, y: q.y + 128, phase: drOn ? 'N' : null });
      }
    });

    // ---- 4. DISJUNTORES DE CIRCUITO (TRILHO INFERIOR — largura DIN fixa) ----
    var defBotX = 20;
    var botLayout = [];
    sim.circuitos.forEach(function (c, idx) {
      var rawC = projeto.circuitos[idx];
      var nMod = modFnI(rawC);
      var dw = nMod * MOD_W_I + Math.max(0, nMod - 1) * MOD_GAP_I;
      var rx = typeof rawC.xRel === 'number' ? rawC.xRel : defBotX;
      var cx = rx + dw / 2;
      botLayout.push({ c: c, x: rx, w: dw, cx: cx });
      defBotX += dw + MOD_GAP_I;

      var inPhase = (c.drProtegido ? drOn : geralOn) ? (c.fase === 'F2' ? 'F2' : 'F1') : null;
      var outPhase = c.alimentado ? (c.fase === 'F2' ? 'F2' : 'F1') : null;
      var yInC = (rawC.railAtual === 'top') ? 56 : (rawC.railAtual === 'bot2' ? 330 : 198);
      var yOutC = (rawC.railAtual === 'top') ? 128 : (rawC.railAtual === 'bot2' ? 402 : 270);
      bornes.push({ id: c.id + '-in',  label: c.id + ' (' + c.nome + ') · Entrada', x: q.x + cx, y: q.y + yInC, phase: inPhase });
      bornes.push({ id: c.id + '-out', label: c.id + ' (' + c.nome + ') · Saída',   x: q.x + cx, y: q.y + yOutC, phase: outPhase });
    });

    // ---- 5. CONDUTORES MENSURÁVEIS PARA O ALICATE AMPERÍMETRO ----
    var correnteNeutro = Math.abs((sim.correnteF1 || 0) - (sim.correnteF2 || 0));
    var lGeral = topLayout.find(function (t) { return t.pr.id === projeto.quadro.djGeralId; }) || topLayout[0];

    // Condutores na Caixa de Passagem
    fios.push({
      id: 'cp-wire-f1', label: 'Condutor F1 (Alimentação)', bitola: '10 mm²', cor: '#dc2626',
      currentA: sim.correnteF1 || 0,
      pts: [[cp.x, cp.y + 40], [cp.x + 42, cp.y + 40], [cp.x + 42, cp.y + 92]]
    });
    if (ehBif) {
      fios.push({
        id: 'cp-wire-f2', label: 'Condutor F2 (Alimentação)', bitola: '10 mm²', cor: '#1e293b',
        currentA: sim.correnteF2 || 0,
        pts: [[cp.x, cp.y + 46], [cp.x + 48, cp.y + 46], [cp.x + 48, cp.y + 92]]
      });
    }
    fios.push({
      id: 'cp-wire-n', label: 'Condutor N (Alimentação)', bitola: '10 mm²', cor: '#2563eb',
      currentA: correnteNeutro,
      pts: [[cp.x, cp.y + 52], [cp.x + 54, cp.y + 52], [cp.x + 54, cp.y + 92]]
    });
    fios.push({
      id: 'cp-wire-pe', label: 'Condutor PE (Terra)', bitola: '10 mm²', cor: '#16a34a',
      currentA: 0,
      pts: [[cp.x, cp.y + 58], [cp.x + 60, cp.y + 58], [cp.x + 60, cp.y + 92]]
    });

    // Condutores de entrada dentro do QDG
    if (lGeral) {
      var gF1 = lGeral.x + 12, gF2 = lGeral.x + lGeral.w - 12;
      fios.push({
        id: 'qdg-wire-f1', label: 'Entrada Geral F1', bitola: '10 mm²', cor: '#dc2626',
        currentA: sim.correnteF1 || 0,
        pts: [[q.x + 20, q.y], [q.x + 20, q.y + 34], [q.x + gF1, q.y + 34], [q.x + gF1, q.y + 54]]
      });
      if (ehBif) {
        fios.push({
          id: 'qdg-wire-f2', label: 'Entrada Geral F2', bitola: '10 mm²', cor: '#1e293b',
          currentA: sim.correnteF2 || 0,
          pts: [[q.x + 24, q.y], [q.x + 24, q.y + 40], [q.x + gF2, q.y + 40], [q.x + gF2, q.y + 54]]
        });
      }
    }
    fios.push({
      id: 'qdg-wire-n-in', label: 'Condutor N · QDG', bitola: '10 mm²', cor: '#2563eb',
      currentA: correnteNeutro,
      pts: [[q.x + 28, q.y], [q.x + 28, q.y + 22], [q.x + 56, q.y + 22]]
    });
    fios.push({
      id: 'qdg-wire-n-out', label: 'Condutor N · Saída Circuitos', bitola: '2,5 mm²', cor: '#2563eb',
      currentA: correnteNeutro,
      pts: [[q.x + 118, q.y + 29], [q.x + 118, q.y + 36], [q.x + 252, q.y + 36], [q.x + 252, q.y + 94], [q.x + qW + 14, q.y + 94]]
    });
    fios.push({
      id: 'qdg-wire-pe', label: 'Condutor PE · Aterramento', bitola: '10 mm²', cor: '#16a34a',
      currentA: 0,
      pts: [[q.x + 14, q.y], [q.x + 14, q.y + qH - 22], [q.x + 56, q.y + qH - 22]]
    });

    // Condutores de saída de cada circuito C01..C05
    var panelX = 620;
    botLayout.forEach(function (b, idx) {
      var outY = 282 + (idx % 3) * 5;
      var targetY = idx < 2 ? 93 : (idx < 4 ? 169 : 267);
      var cardY = 368 + idx * 68;
      var corY = q.y + targetY;
      fios.push({
        id: 'wire-' + b.c.id,
        label: b.c.id + ' · ' + b.c.nome + ' (' + b.c.fase + ')',
        bitola: String(b.c.caboMm2).replace('.', ',') + ' mm²',
        cor: b.c.fase === 'F2' ? '#ea580c' : '#dc2626',
        currentA: b.c.correnteA || 0,
        pts: [
          [q.x + b.cx, q.y + 272],
          [q.x + b.cx, q.y + outY],
          [q.x + qW - 14 - idx * 2, q.y + outY],
          [q.x + qW - 14 - idx * 2, q.y + targetY],
          [q.x + qW + 10, q.y + targetY]
        ]
      });
      // Segmento externo saindo do corrugado até o cartão do circuito
      fios.push({
        id: 'wire-ext-' + b.c.id,
        label: b.c.id + ' · ' + b.c.nome + ' (Ramal)',
        bitola: String(b.c.caboMm2).replace('.', ',') + ' mm²',
        cor: b.c.fase === 'F2' ? '#ea580c' : '#dc2626',
        currentA: b.c.correnteA || 0,
        pts: [
          [q.x + qW + 42, corY],
          [panelX - 20, corY],
          [panelX - 20, cardY + 28],
          [panelX, cardY + 28]
        ]
      });
    });

    return { bornes: bornes, fios: fios };
  }

  /** Calcula a tensão RMS (V~) real entre dois bornes tocados pelas pontas de prova. */
  function calcularTensao(borneRed, borneBlack, projeto) {
    if (!borneRed || !borneBlack || !borneRed.phase || !borneBlack.phase) return 0;
    var a = borneRed.phase, b = borneBlack.phase;
    if (a === b) return 0;
    var ehBif = String((projeto && projeto.quadro && projeto.quadro.sistema) || '2F').indexOf('2F') >= 0;
    var vNom = (projeto && projeto.quadro && projeto.quadro.tensaoV) || 220;
    if ((a === 'F1' && b === 'F2') || (a === 'F2' && b === 'F1')) return Number(vNom);
    var vFn = ehBif ? 127.0 : Number(vNom);
    if ((a === 'F1' || a === 'F2') && (b === 'N' || b === 'PE')) return vFn;
    if ((b === 'F1' || b === 'F2') && (a === 'N' || a === 'PE')) return vFn;
    return 0;
  }

  function encontrarBorneProximo(bornes, x, y, raio) {
    var lim = raio || 18;
    var best = null, bestD = lim;
    bornes.forEach(function (b) {
      var d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) { bestD = d; best = b; }
    });
    return best;
  }

  function encontrarFioProximo(fios, x, y, raio) {
    var lim = raio || 22;
    var best = null, bestD = lim;
    fios.forEach(function (w) {
      for (var i = 0; i < w.pts.length - 1; i++) {
        var r = distPontoSegmento(x, y, w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]);
        if (r.dist < bestD) {
          bestD = r.dist;
          best = { wire: w, x: r.x, y: r.y, dist: r.dist };
        }
      }
    });
    return best;
  }

  /** Desenha uma ponta de prova realista (vermelha ou preta) arrastável. */
  function renderPontaDeProva(rootG, tipX, tipY, cor, probeId, conectada) {
    var isRed = probeId === 'red';
    // Ângulo natural da ponta de prova (vermelha inclinada à esquerda, preta vertical/direita)
    var ang = isRed ? -42 : 12;
    var g = el('g', {
      transform: 'translate(' + tipX + ',' + tipY + ') rotate(' + ang + ')',
      'data-drag-probe': probeId,
      style: 'cursor: grab;'
    });
    // Área de clique generosa invisível
    g.appendChild(el('circle', { cx: 0, cy: 26, r: 22, fill: 'transparent' }));
    // Brilho de contato quando encaixada em um borne
    if (conectada) {
      g.appendChild(el('circle', { cx: 0, cy: 0, r: 7, fill: 'none', stroke: cor, 'stroke-width': 2.2, opacity: 0.85 }));
    }
    // Agulha metálica
    g.appendChild(el('path', { d: 'M 0 0 L -1.8 15 L 1.8 15 Z', fill: '#e2e8f0', stroke: '#475569', 'stroke-width': 0.8 }));
    // Protetor de dedo (guarda)
    g.appendChild(el('rect', { x: -6, y: 15, width: 12, height: 4, rx: 1.5, fill: cor, stroke: '#0f172a', 'stroke-width': 0.7 }));
    // Corpo isolado da ponta
    g.appendChild(el('rect', { x: -3.6, y: 19, width: 7.2, height: 34, rx: 2.5, fill: cor, stroke: '#0f172a', 'stroke-width': 0.8 }));
    g.appendChild(el('rect', { x: -2.2, y: 53, width: 4.4, height: 9, rx: 1.5, fill: '#1e293b' }));
    rootG.appendChild(g);

    // Retorna a posição global da base do cabo da ponta para ligar a curva Bézier
    var rad = ang * Math.PI / 180;
    return {
      tailX: tipX - Math.sin(rad) * 61,
      tailY: tipY + Math.cos(rad) * 61
    };
  }

  /** Renderiza o Multímetro Digital QDG + cabos flexíveis + pontas de prova. */
  function renderMultimetro(world, data, uiState, projeto) {
    var m = uiState.multi;
    var bRed = data.bornes.find(function (b) { return b.id === m.redBorneId; }) || null;
    var bBlk = data.bornes.find(function (b) { return b.id === m.blackBorneId; }) || null;

    // Se a ponta está conectada a um borne, acompanha automaticamente a posição dele (mesmo se o QDG mover!)
    if (bRed) { m.redX = bRed.x; m.redY = bRed.y; }
    if (bBlk) { m.blackX = bBlk.x; m.blackY = bBlk.y; }

    var tensao = calcularTensao(bRed, bBlk, projeto);

    // 1. Alvos sutis em todos os bornes clicáveis/encaixáveis
    var gBornes = el('g', { id: 'layerBornes' });
    data.bornes.forEach(function (b) {
      var isRedHit = bRed && bRed.id === b.id;
      var isBlkHit = bBlk && bBlk.id === b.id;
      gBornes.appendChild(el('circle', {
        cx: b.x, cy: b.y, r: (isRedHit || isBlkHit) ? 6.5 : 4.2,
        fill: isRedHit ? 'rgba(220,38,38,0.28)' : (isBlkHit ? 'rgba(15,23,42,0.28)' : 'rgba(14,165,233,0.16)'),
        stroke: isRedHit ? '#dc2626' : (isBlkHit ? '#0f172a' : '#0ea5e9'),
        'stroke-width': (isRedHit || isBlkHit) ? 2 : 1.1,
        'data-borne-id': b.id,
        style: 'cursor: crosshair;'
      }));
    });
    world.appendChild(gBornes);

    // 2. Corpo do Multímetro Digital (laranja + grafite escuro, arrastável)
    var gM = el('g', {
      transform: 'translate(' + m.x + ',' + m.y + ')',
      'data-drag-meter': 'multi',
      filter: 'url(#qdgShadow)',
      style: 'cursor: grab;'
    });
    // Capa protetora de borracha laranja
    gM.appendChild(el('rect', { x: 0, y: 0, width: 84, height: 138, rx: 11, fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1.6 }));
    // Frente grafite escuro
    gM.appendChild(el('rect', { x: 6, y: 7, width: 72, height: 124, rx: 7, fill: '#1f242c', stroke: '#334155', 'stroke-width': 1 }));
    gM.appendChild(el('text', { x: 12, y: 16, fill: '#fb923c', 'font-size': 6.5, 'font-weight': 900 }, 'QDG'));
    gM.appendChild(el('text', { x: 72, y: 16, 'text-anchor': 'end', fill: '#94a3b8', 'font-size': 5.2, 'font-weight': 700 }, 'TRUE RMS'));

    // Visor LCD retroiluminado
    gM.appendChild(el('rect', { x: 11, y: 20, width: 62, height: 34, rx: 4, fill: '#c8d5c2', stroke: '#475569', 'stroke-width': 1.4 }));
    gM.appendChild(el('text', { x: 15, y: 28, fill: '#334155', 'font-size': 5.8, 'font-weight': 800 }, 'AC  AUTO'));
    gM.appendChild(el('text', { x: 68, y: 47, 'text-anchor': 'end', fill: '#0f172a', 'font-family': 'monospace', 'font-size': 15.5, 'font-weight': 900 }, tensao.toFixed(1)));
    gM.appendChild(el('text', { x: 68, y: 28, 'text-anchor': 'end', fill: '#0f172a', 'font-size': 6.5, 'font-weight': 800 }, 'V~'));

    // Botões HOLD / RANGE
    gM.appendChild(el('rect', { x: 13, y: 58, width: 16, height: 6, rx: 2, fill: '#475569' }));
    gM.appendChild(el('rect', { x: 34, y: 58, width: 16, height: 6, rx: 2, fill: '#ea580c' }));
    gM.appendChild(el('rect', { x: 55, y: 58, width: 16, height: 6, rx: 2, fill: '#475569' }));

    // Seletor rotativo central (apontado para V~)
    gM.appendChild(el('circle', { cx: 42, cy: 86, r: 17, fill: '#111827', stroke: '#475569', 'stroke-width': 1.5 }));
    gM.appendChild(el('line', { x1: 42, y1: 86, x2: 31, y2: 75, stroke: '#f8fafc', 'stroke-width': 3.2, 'stroke-linecap': 'round' }));
    gM.appendChild(el('text', { x: 20, y: 74, fill: '#fb923c', 'font-size': 6, 'font-weight': 800 }, 'V~'));
    gM.appendChild(el('text', { x: 62, y: 74, fill: '#94a3b8', 'font-size': 5.5, 'font-weight': 700 }, 'Ω'));

    // Bornes inferiores (VΩ vermelho e COM preto)
    gM.appendChild(el('circle', { cx: 26, cy: 117, r: 6.2, fill: '#0f172a', stroke: '#dc2626', 'stroke-width': 2.2 }));
    gM.appendChild(el('circle', { cx: 58, cy: 117, r: 6.2, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 2.2 }));
    gM.appendChild(el('text', { x: 26, y: 129, 'text-anchor': 'middle', fill: '#f87171', 'font-size': 5, 'font-weight': 800 }, 'VΩ'));
    gM.appendChild(el('text', { x: 58, y: 129, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5, 'font-weight': 800 }, 'COM'));
    world.appendChild(gM);

    // 3. Pontas de prova + Cabos flexíveis em curva Bézier
    var gProbes = el('g', { id: 'layerProbes' });
    var redTail = renderPontaDeProva(gProbes, m.redX, m.redY, '#dc2626', 'red', !!bRed);
    var blkTail = renderPontaDeProva(gProbes, m.blackX, m.blackY, '#1e293b', 'black', !!bBlk);

    var rJackX = m.x + 26, rJackY = m.y + 117;
    var bJackX = m.x + 58, bJackY = m.y + 117;
    var rSagY = Math.max(rJackY, redTail.tailY) + 46;
    var bSagY = Math.max(bJackY, blkTail.tailY) + 46;

    // Insere os cabos atrás das pontas
    gProbes.insertBefore(el('path', {
      d: 'M ' + rJackX + ' ' + rJackY + ' C ' + rJackX + ' ' + rSagY + ', ' + redTail.tailX + ' ' + rSagY + ', ' + redTail.tailX + ' ' + redTail.tailY,
      fill: 'none', stroke: '#dc2626', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'pointer-events': 'none'
    }), gProbes.firstChild);
    gProbes.insertBefore(el('path', {
      d: 'M ' + bJackX + ' ' + bJackY + ' C ' + bJackX + ' ' + bSagY + ', ' + blkTail.tailX + ' ' + bSagY + ', ' + blkTail.tailX + ' ' + blkTail.tailY,
      fill: 'none', stroke: '#1e293b', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'pointer-events': 'none'
    }), gProbes.firstChild);

    world.appendChild(gProbes);
    return { tensao: tensao, bRed: bRed, bBlack: bBlk };
  }

  /** Renderiza o Alicate Amperímetro com garra articulada que abre/fecha sobre o fio. */
  function renderAlicateAmperimetro(world, data, uiState) {
    var cl = uiState.clamp;
    var activeWire = null;
    if (cl.lockedWireId) {
      activeWire = data.fios.find(function (w) { return w.id === cl.lockedWireId; }) || null;
      if (activeWire) {
        // Mantém o alicate alinhado ao fio mesmo se o quadro/disjuntor se mover
        var mid = activeWire.pts[Math.floor(activeWire.pts.length / 2)];
        if (cl.lockOffsetPt) {
          var proj = encontrarFioProximo([activeWire], cl.x, cl.y, 999);
          if (proj) { cl.x = proj.x; cl.y = proj.y; }
        } else if (mid) {
          cl.x = mid[0]; cl.y = mid[1];
        }
      }
    } else if (cl.hoverWireId) {
      activeWire = data.fios.find(function (w) { return w.id === cl.hoverWireId; }) || null;
    }

    var fechado = !!activeWire;
    var corrente = activeWire ? activeWire.currentA : 0;

    // 1. Destaque luminoso no fio detectado/abraçado pelo alicate
    if (activeWire) {
      var dStr = activeWire.pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p[0] + ' ' + p[1]; }).join(' ');
      world.appendChild(el('path', {
        d: dStr, fill: 'none', stroke: '#f97316', 'stroke-width': 7, opacity: 0.35,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none'
      }));
      world.appendChild(el('path', {
        d: dStr, fill: 'none', stroke: activeWire.cor, 'stroke-width': 3,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none'
      }));
    }

    // 2. Desenho do Alicate Amperímetro centrado no ponto (cl.x, cl.y) = centro da garra!
    var gC = el('g', {
      transform: 'translate(' + (cl.x - 26) + ',' + (cl.y - 22) + ')',
      'data-drag-meter': 'clamp',
      filter: 'url(#qdgShadow)',
      style: 'cursor: grab;'
    });

    // Garra esquerda (fixa)
    gC.appendChild(el('path', {
      d: 'M 25 4 C 10 4, 5 14, 5 24 C 5 33, 12 39, 19 42 L 24 42 L 24 35 C 17 33, 13 29, 13 23 C 13 15, 18 11, 25 11 Z',
      fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 1.2
    }));

    // Garra direita (ARTICULADA: abre 28° quando solto/procurando e FECHA 0° sobre o fio!)
    var angGarra = fechado ? 0 : 28;
    var gJaw = el('g', {
      'class': 'clamp-jaw-hinge',
      transform: 'rotate(' + angGarra + ' 34 40)'
    });
    gJaw.appendChild(el('path', {
      d: 'M 27 4 C 42 4, 47 14, 47 24 C 47 33, 40 39, 33 42 L 28 42 L 28 35 C 35 33, 39 29, 39 23 C 39 15, 34 11, 27 11 Z',
      fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 1.2
    }));
    // Gatilho lateral para abrir a garra
    gJaw.appendChild(el('path', { d: 'M 42 41 L 52 46 L 49 52 L 39 46 Z', fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1 }));
    gC.appendChild(gJaw);

    // Anel central de leitura (mostra o ponto exato de abraço do fio)
    if (fechado) {
      gC.appendChild(el('circle', { cx: 26, cy: 22, r: 4.5, fill: '#f97316', stroke: '#fff', 'stroke-width': 1.4 }));
    }

    // Corpo do alicate (laranja + visor LCD)
    gC.appendChild(el('rect', { x: 8, y: 40, width: 36, height: 74, rx: 7, fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1.4 }));
    gC.appendChild(el('rect', { x: 12, y: 44, width: 28, height: 66, rx: 4.5, fill: '#1f242c' }));
    // LCD
    gC.appendChild(el('rect', { x: 14, y: 48, width: 24, height: 22, rx: 2.5, fill: '#c8d5c2', stroke: '#475569', 'stroke-width': 1 }));
    gC.appendChild(el('text', { x: 36, y: 63, 'text-anchor': 'end', fill: '#0f172a', 'font-family': 'monospace', 'font-size': 9.2, 'font-weight': 900 }, corrente.toFixed(2)));
    gC.appendChild(el('text', { x: 36, y: 54, 'text-anchor': 'end', fill: '#334155', 'font-size': 4.8, 'font-weight': 800 }, 'A~'));
    // Seletor rotativo
    gC.appendChild(el('circle', { cx: 26, cy: 86, r: 9.5, fill: '#111827', stroke: '#475569', 'stroke-width': 1.2 }));
    gC.appendChild(el('line', { x1: 26, y1: 86, x2: 20, y2: 79, stroke: '#f8fafc', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    gC.appendChild(el('text', { x: 26, y: 105, 'text-anchor': 'middle', fill: '#fb923c', 'font-size': 5.2, 'font-weight': 800 }, cl.lockedWireId ? 'PRESO' : (fechado ? 'CLAMP' : 'ABERTO')));

    // Tooltip escuro flutuante ao lado da garra (igual ao QDG Studio!)
    if (activeWire) {
      var lbl = activeWire.label + ' · ' + fmtNum(corrente, 2) + ' A';
      var tw = Math.max(122, lbl.length * 5.6 + 18);
      gC.appendChild(el('rect', { x: 54, y: 10, width: tw, height: 22, rx: 6, fill: '#0f172a', opacity: 0.94 }));
      gC.appendChild(el('circle', { cx: 63, cy: 21, r: 3.5, fill: '#38bdf8' }));
      gC.appendChild(el('text', { x: 71, y: 24.5, fill: '#f8fafc', 'font-size': 8.2, 'font-weight': 700 }, lbl));
    }

    world.appendChild(gC);
    return { corrente: corrente, wire: activeWire, fechado: fechado };
  }

  /** Ponto de entrada chamado por canvas-renderer.js após desenhar a vista 2D. */
  function renderInstrumentos(world, projeto, sim, uiState) {
    var data = coletarPontosDeMedicao(projeto, sim);
    root.QDG_MEASURE_DATA = data;
    if (!uiState.measureTool) return null;
    if (uiState.measureTool === 'multimeter') {
      return { tipo: 'multimeter', res: renderMultimetro(world, data, uiState, projeto) };
    }
    if (uiState.measureTool === 'clamp') {
      return { tipo: 'clamp', res: renderAlicateAmperimetro(world, data, uiState) };
    }
    return null;
  }

  root.QDGInstruments = {
    coletarPontosDeMedicao: coletarPontosDeMedicao,
    encontrarBorneProximo: encontrarBorneProximo,
    encontrarFioProximo: encontrarFioProximo,
    calcularTensao: calcularTensao,
    renderInstrumentos: renderInstrumentos
  };
})(window);
