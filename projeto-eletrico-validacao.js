/* ============================================================================
 * projeto-eletrico-validacao.js — Motor Puro de Validações de Obra (Fase 5)
 * ----------------------------------------------------------------------------
 * 100% puro (SEM DOM, SEM localStorage, SEM SVG/HTML, SEM mutação de entrada).
 * Testável em Node.js via require('./projeto-eletrico-validacao.js').
 *
 * Classificação:
 *   - ERRO  (impede a prancha):
 *       1. Caixa octogonal > 8 eletrodutos sem auxiliar resolvendo
 *       2. Cômodos sobrepostos
 *       3. Ponto (TUG, TUE ou interruptor) sobre porta, janela ou vão
 *       4. Luz sem interruptor ou interruptor sem retorno na legenda
 *       5. Circuito sem disjuntor dimensionado ou disjuntor <= Ib
 *       6. Demanda acima da capacidade da entrada escolhida (teto monofásico)
 *       7. TUE sem circuito dedicado
 *       8. Trecho de eletroduto sem legenda de fios
 *   - AVISO (eletricista decide):
 *       1. Ocupação de eletroduto acima de 40%
 *       2. Queda de tensão acima de 4% no circuito mais longo (com valor %)
 *       3. Caixa de parede com fios demais para 4x2 (sugere 4x4)
 *       4. Cômodo com luz sem porta definida (interruptor por estimativa)
 *       5. Circuito de tomadas com pontos demais para o disjuntor escolhido
 * ========================================================================== */
(function (root, factory) {
  var api = factory(
    root && root.ProjetoEletricoRoteamento ? root.ProjetoEletricoRoteamento : null
  );
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ProjetoEletricoValidacao = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (rotGlobal) {
  'use strict';

  var RESISTIVIDADE_COBRE = 0.0172; // ohm.mm2/m (cobre 20°C / referência prática NBR 5410)
  var LIMITE_QUEDA_TENSAO_PCT = 4.0;
  var LIMITE_OCUPACAO_PCT = 40.0;
  var LIMITE_FIOS_CAIXA_4X2 = 6; // acima de 6 condutores em caixa 4x2 -> sugerir 4x4

  function num(v, def) {
    var n = parseFloat(v);
    return isFinite(n) ? n : (def || 0);
  }

  function fmtBr(n, dec) {
    return Number(n || 0).toFixed(dec == null ? 1 : dec).replace('.', ',');
  }

  function obterRot() {
    if (rotGlobal) return rotGlobal;
    if (typeof require === 'function') {
      try { return require('./projeto-eletrico-roteamento.js'); } catch (_) {}
    }
    if (typeof globalThis !== 'undefined' && globalThis.ProjetoEletricoRoteamento) {
      return globalThis.ProjetoEletricoRoteamento;
    }
    return null;
  }

  /**
   * Calcula a queda de tensão percentual em circuito monofásico 220 V (cobre):
   * dV% = (2 * rho * L * Ib) / (S * V) * 100
   */
  function calcularQuedaTensaoPct(comprimentoM, correnteIb, bitolaMm2, tensaoV) {
    var L = num(comprimentoM, 0);
    var Ib = num(correnteIb, 0);
    var S = num(bitolaMm2, 0);
    var V = num(tensaoV, 220);
    if (L <= 0 || Ib <= 0 || S <= 0 || V <= 0) return 0;
    return +((2 * RESISTIVIDADE_COBRE * L * Ib) / (S * V) * 100).toFixed(2);
  }

  /**
   * Valida o projeto completo em linguagem de obra.
   * Não altera nenhum objeto de entrada.
   *
   * @param {Object} projeto - Projeto no modelo da Fase 1
   * @param {Object} resultado - Resultado do cálculo puro da Fase 1
   * @param {Object} roteamento - Saída do roteamento puro da Fase 2/4B
   * @param {Object} [ctxPlanta] - Geometria opcional da planta:
   *   { escala, offX, pad, comodosGeom: [{ origIdx, nome, tipo, x, y, w, h, aberturas, ilumVA, luzCmd }],
   *     pontosParede: [{ tipo, id, label, origIdx, x, y, parede }],
   *     interruptores: [{ idx, id, tipo, cmd, origIdx, x, y, parede }] }
   */
  function validarProjetoObra(projeto, resultado, roteamento, ctxPlanta) {
    var r = resultado || {};
    var rot = roteamento || {};
    var ctx = ctxPlanta || {};
    var motorRot = obterRot();
    var escala = num(ctx.escala || rot.escala, (motorRot && motorRot.ESCALA_PADRAO) || 75.5906);

    var itens = [];
    function addItem(codigo, severidade, titulo, mensagem, local, acao) {
      itens.push({
        codigo: codigo,
        severidade: severidade === 'erro' ? 'erro' : 'aviso',
        titulo: titulo,
        mensagem: mensagem,
        local: local || null,
        acao: acao || null
      });
    }

    var caixas = Array.isArray(rot.caixas) ? rot.caixas : [];
    var trechos = Array.isArray(rot.trechos) ? rot.trechos : [];
    var circuitos = Array.isArray(r.circuitos) ? r.circuitos.filter(Boolean) : [];
    var tues = Array.isArray(r.tues) ? r.tues.filter(Boolean) : [];
    var comodosRes = Array.isArray(r.comodos) ? r.comodos.filter(Boolean) : [];
    var qdcCx = null;
    for (var qi = 0; qi < caixas.length; qi++) {
      if (caixas[qi] && caixas[qi].id === 'QDC') { qdcCx = caixas[qi]; break; }
    }
    var qdcPos = (qdcCx && qdcCx.pos) ? { x: qdcCx.pos.x, y: qdcCx.pos.y } : null;

    var comGeom = Array.isArray(ctx.comodosGeom) ? ctx.comodosGeom : [];
    var comGeomPorIdx = Object.create(null);
    for (var gi0 = 0; gi0 < comGeom.length; gi0++) {
      comGeomPorIdx[comGeom[gi0].origIdx] = comGeom[gi0];
    }
    var pontosParede = Array.isArray(ctx.pontosParede) ? ctx.pontosParede : [];
    var pontosParedePorId = Object.create(null);
    for (var ppi = 0; ppi < pontosParede.length; ppi++) {
      if (pontosParede[ppi] && pontosParede[ppi].id) {
        pontosParedePorId[pontosParede[ppi].id] = pontosParede[ppi];
      }
    }
    var caixasPorId = Object.create(null);
    for (var cxi = 0; cxi < caixas.length; cxi++) {
      if (caixas[cxi] && caixas[cxi].id) {
        caixasPorId[caixas[cxi].id] = caixas[cxi];
      }
    }

    function preposicaoComodo(nomeCom) {
      var s = String(nomeCom || '').trim();
      if (!s) return '';
      var low = s.toLowerCase();
      if (/^(sala|cozinha|área|area|varanda|copa|despensa|lavanderia|suíte|suite|garagem|sacada|garag|oficina|loja|recep)/.test(low)) {
        return 'da ' + s;
      }
      if (/^(quarto|banheiro|corredor|escritório|escritorio|hall|depósito|deposito|terraço|terraco|quintal|lavabo|closet|porão|porao|sótão|sotao|jardim|pátio|patio)/.test(low)) {
        return 'do ' + s;
      }
      return 'de ' + s;
    }

    function nomeParedeObra(p) {
      var k = String(p || '').toLowerCase().trim();
      if (k === 'topo' || k === 'cima' || k === 'norte' || k === 't') return 'parede superior';
      if (k === 'base' || k === 'baixo' || k === 'sul' || k === 'b') return 'parede inferior';
      if (k === 'esq' || k === 'esquerda' || k === 'oeste' || k === 'l') return 'parede esquerda';
      if (k === 'dir' || k === 'direita' || k === 'leste' || k === 'r') return 'parede direita';
      return '';
    }

    function nomeAlturaObra(alt) {
      var a = String(alt || '').toLowerCase().trim();
      if (a === 'baixa') return 'baixa';
      if (a === 'media' || a === 'média') return 'média';
      if (a === 'alta') return 'alta';
      return '';
    }

    function inferirParedePorCoord(x, y, sala) {
      if (!sala || !isFinite(x) || !isFinite(y)) return '';
      var lx = x - sala.x;
      var ly = y - sala.y;
      var dT = Math.abs(ly);
      var dB = Math.abs(sala.h - ly);
      var dE = Math.abs(lx);
      var dD = Math.abs(sala.w - lx);
      var minD = Math.min(dT, dB, dE, dD);
      if (minD === dT) return 'parede superior';
      if (minD === dB) return 'parede inferior';
      if (minD === dE) return 'parede esquerda';
      return 'parede direita';
    }

    function nomeTipoObra(tp, ptRef, cxRef) {
      var t = String(tp || '').toLowerCase();
      if (t === 'qdc') return 'QDC';
      if (t === 'octogonal') return 'Caixa de teto';
      if (t === 'auxiliar') return 'Caixa auxiliar';
      if (t === 'tue') {
        var nmT = (ptRef && ptRef.tueNome) || (cxRef && cxRef.nome) || '';
        if (nmT && !/^(TUE_|TUG_|INT_|LUZ_|AUX_)/i.test(nmT)) return 'Tomada (' + nmT + ')';
        return 'Tomada específica';
      }
      if (t === 'tug') return 'Tomada';
      if (t === 'int' || t === 'interruptor') return 'Interruptor';
      return 'Ponto elétrico';
    }

    // Pré-calcula contagem de pontos iguais por cômodo para diferenciar pela parede/altura
    var contagemBasePonto = Object.create(null);
    var metaPontoPorId = Object.create(null);
    function registrarMetaPonto(id, tipo, origIdx, comodoNome, x, y, parede, alt, ptRef, cxRef) {
      if (!id || metaPontoPorId[id]) return;
      var tp = String(tipo || '').toLowerCase();
      if (!tp) {
        if (/^QDC/i.test(id)) tp = 'qdc';
        else if (/^AUX_/i.test(id)) tp = 'auxiliar';
        else if (/^LUZ_/i.test(id)) tp = 'octogonal';
        else if (/^INT_/i.test(id)) tp = 'interruptor';
        else if (/^TUE_/i.test(id)) tp = 'tue';
        else if (/^TUG_/i.test(id)) tp = 'tug';
      }
      var sala = (origIdx !== undefined && origIdx !== null && origIdx >= 0) ? comGeomPorIdx[origIdx] : null;
      var nmCom = String(comodoNome || (sala && sala.nome) || '').trim();
      if (!nmCom && origIdx >= 0 && comodosRes[origIdx] && comodosRes[origIdx].orig) {
        nmCom = String(comodosRes[origIdx].orig.nome || '').trim();
      }
      var base = nomeTipoObra(tp, ptRef, cxRef);
      if (tp !== 'qdc' && nmCom) base += ' ' + preposicaoComodo(nmCom);
      var parTxt = nomeParedeObra(parede) || ((tp === 'tug' || tp === 'tue' || tp === 'int' || tp === 'interruptor') ? inferirParedePorCoord(x, y, sala) : '');
      var altTxt = (tp === 'tug' || tp === 'tue') ? nomeAlturaObra(alt) : '';
      metaPontoPorId[id] = { id: id, tipo: tp, base: base, parede: parTxt, alt: altTxt, comodo: nmCom };
      contagemBasePonto[base] = (contagemBasePonto[base] || 0) + 1;
    }

    pontosParede.forEach(function (pt) {
      if (!pt || !pt.id) return;
      var cxR = caixasPorId[pt.id] || null;
      registrarMetaPonto(pt.id, pt.tipo, pt.origIdx, cxR && cxR.comodo, pt.x, pt.y, pt.parede, pt.alt, pt, cxR);
    });
    caixas.forEach(function (cx) {
      if (!cx || !cx.id) return;
      var ptR = pontosParedePorId[cx.id] || null;
      registrarMetaPonto(
        cx.id, cx.tipo, cx.origIdx, cx.comodo,
        cx.pos ? cx.pos.x : (ptR ? ptR.x : NaN),
        cx.pos ? cx.pos.y : (ptR ? ptR.y : NaN),
        ptR ? ptR.parede : '',
        ptR ? ptR.alt : '',
        ptR, cx
      );
    });

    function descreverPontoObra(ref) {
      if (!ref) return 'ponto elétrico';
      var id = (typeof ref === 'string') ? ref : (ref.id || '');
      var m = id ? metaPontoPorId[id] : null;
      if (!m && typeof ref === 'object') {
        var salaR = (ref.origIdx !== undefined && ref.origIdx >= 0) ? comGeomPorIdx[ref.origIdx] : null;
        var nmC = String(ref.comodo || (salaR && salaR.nome) || '').trim();
        var baseR = nomeTipoObra(ref.tipo, ref, ref);
        if (ref.tipo !== 'qdc' && nmC) baseR += ' ' + preposicaoComodo(nmC);
        var parR = nomeParedeObra(ref.parede) || inferirParedePorCoord(ref.x, ref.y, salaR);
        var altR = nomeAlturaObra(ref.alt);
        var detR = [parR, altR].filter(Boolean).join(', ');
        return detR ? (baseR + ' (' + detR + ')') : baseR;
      }
      if (!m) {
        if (/^QDC/i.test(id)) return 'QDC';
        if (/^AUX_/i.test(id)) return 'Caixa auxiliar';
        if (/^LUZ_/i.test(id)) return 'Caixa de teto';
        if (/^INT_/i.test(id)) return 'Interruptor';
        if (/^TUE_/i.test(id)) return 'Tomada específica';
        if (/^TUG_/i.test(id)) return 'Tomada';
        return 'Ponto elétrico';
      }
      if (m.tipo === 'qdc') return 'QDC';
      var repetido = (contagemBasePonto[m.base] || 0) > 1;
      var dets = [];
      if (repetido || m.tipo === 'tug' || m.tipo === 'tue') {
        if (m.parede) dets.push(m.parede);
        if (repetido && m.alt) dets.push(m.alt);
      } else if (m.parede && (m.tipo === 'int' || m.tipo === 'interruptor')) {
        dets.push(m.parede);
      }
      return dets.length ? (m.base + ' (' + dets.join(', ') + ')') : m.base;
    }

    // ------------------------------------------------------------------------
    // ERRO 1: Caixa octogonal acima de 8 portas sem caixa auxiliar resolvendo
    // ------------------------------------------------------------------------
    for (var ci = 0; ci < caixas.length; ci++) {
      var cx = caixas[ci];
      if (!cx || cx.tipo !== 'octogonal') continue;
      if (cx.estourada || num(cx.totalEletrodutos, 0) > 8) {
        var nmCxEst = cx.comodo ? String(cx.comodo).trim() : 'Cômodo';
        addItem(
          'ERR_CAIXA_ESTOURADA',
          'erro',
          'Caixa de teto sobrecarregada (' + nmCxEst + ')',
          'A caixa de teto (' + nmCxEst + ')' +
            ' está recebendo ' + cx.totalEletrodutos + ' eletrodutos (limite físico: 8 portas). Insira uma caixa auxiliar para redistribuir os ramais.',
          { tipo: 'caixa', id: cx.id, origIdx: cx.origIdx, x: cx.pos ? cx.pos.x : null, y: cx.pos ? cx.pos.y : null },
          { tipo: 'inserir_auxiliar', alvoId: cx.id, rotulo: '+ ⬡ Inserir caixa auxiliar (' + nmCxEst + ')' }
        );
      }
    }

    // ------------------------------------------------------------------------
    // ERRO 2: Cômodos sobrepostos
    // ------------------------------------------------------------------------
    var paresSobrepVistos = Object.create(null);
    for (var sa = 0; sa < comGeom.length; sa++) {
      for (var sb = sa + 1; sb < comGeom.length; sb++) {
        var cA = comGeom[sa], cB = comGeom[sb];
        var ox = Math.min(cA.x + cA.w, cB.x + cB.w) - Math.max(cA.x, cB.x);
        var oy = Math.min(cA.y + cA.h, cB.y + cB.h) - Math.max(cA.y, cB.y);
        if (ox > 2.5 && oy > 2.5) {
          var chavePar = cA.origIdx + '|' + cB.origIdx;
          if (!paresSobrepVistos[chavePar]) {
            paresSobrepVistos[chavePar] = true;
            var cxSob = (Math.max(cA.x, cB.x) + Math.min(cA.x + cA.w, cB.x + cB.w)) * 0.5;
            var cySob = (Math.max(cA.y, cB.y) + Math.min(cA.y + cA.h, cB.y + cB.h)) * 0.5;
            addItem(
              'ERR_COMODO_SOBREPOSTO',
              'erro',
              'Cômodos sobrepostos (' + cA.nome + ' × ' + cB.nome + ')',
              cA.nome + ' e ' + cB.nome + ' estão invadindo a área um do outro na planta. Arraste um dos cômodos para encostar parede com parede.',
              { tipo: 'comodo', id: 'SALA_' + cA.origIdx, origIdx: cA.origIdx, x: cxSob, y: cySob },
              null
            );
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // ERRO 3: Ponto (TUG, TUE ou interruptor) sobre porta ou janela
    // ------------------------------------------------------------------------
    if (motorRot && typeof motorRot.verificarColisaoAbertura === 'function') {
      for (var pi = 0; pi < pontosParede.length; pi++) {
        var pt = pontosParede[pi];
        if (!pt) continue;
        var salaPt = (pt.origIdx !== undefined && pt.origIdx >= 0) ? comGeomPorIdx[pt.origIdx] : null;
        if (!salaPt || !Array.isArray(salaPt.aberturas) || !salaPt.aberturas.length) continue;
        var lx = pt.x - salaPt.x;
        var ly = pt.y - salaPt.y;
        // Determina parede mais próxima
        var dT = Math.abs(ly), dB = Math.abs(salaPt.h - ly), dE = Math.abs(lx), dD = Math.abs(salaPt.w - lx);
        var minD = Math.min(dT, dB, dE, dD);
        if (minD > 20) continue; // ponto longe da parede
        var parPt = (minD === dT) ? 'topo' : (minD === dB ? 'base' : (minD === dE ? 'esq' : 'dir'));
        var coordPt = (parPt === 'topo' || parPt === 'base') ? lx : ly;
        if (motorRot.verificarColisaoAbertura(parPt, coordPt, salaPt.aberturas, salaPt.w, salaPt.h, escala)) {
          var nomePtAb = descreverPontoObra(pt);
          addItem(
            'ERR_PONTO_SOBRE_ABERTURA',
            'erro',
            'Ponto sobre porta ou janela — ' + nomePtAb,
            nomePtAb + ' está posicionado em cima de uma porta ou janela. Arraste o ponto para um trecho livre da parede.',
            { tipo: pt.tipo || 'tug', id: pt.id, origIdx: salaPt.origIdx, x: pt.x, y: pt.y },
            null
          );
        }
      }
    }

    // ------------------------------------------------------------------------
    // ERRO 4: Luz sem interruptor ou interruptor sem retorno na legenda
    // ------------------------------------------------------------------------
    var intsLista = Array.isArray(ctx.interruptores) ? ctx.interruptores : null;
    if (!intsLista) {
      // Fallback via caixas do roteamento (uso em Node puro sem ctxPlanta)
      intsLista = caixas.filter(function (c) { return c && c.tipo === 'interruptor'; }).map(function (c, idx) {
        return { idx: idx, id: c.id, cmd: c.cmd || '', origIdx: c.origIdx, x: c.pos ? c.pos.x : null, y: c.pos ? c.pos.y : null };
      });
    }
    var cmdsComInt = Object.create(null);
    for (var ii = 0; ii < intsLista.length; ii++) {
      var it = intsLista[ii];
      if (!it || !it.cmd) continue;
      String(it.cmd).toLowerCase().split(/[,;\s]+/).forEach(function (lt) {
        var k = lt.trim();
        if (k) cmdsComInt[k] = true;
      });
    }

    // 4a) Cada ponto de luz precisa de ao menos 1 interruptor com sua letra de comando
    var luzesCheck = comGeom.length ? comGeom.filter(function (c) { return c.ilumVA > 0; }) : caixas.filter(function (c) { return c && c.tipo === 'octogonal' && String(c.id).indexOf('LUZ_') === 0; });
    for (var li = 0; li < luzesCheck.length; li++) {
      var lz = luzesCheck[li];
      var cmdL = String(lz.luzCmd || lz.cmd || '').trim().toLowerCase();
      var luzId = lz.id || ('LUZ_' + lz.origIdx);
      var cxL = null;
      for (var cxl = 0; cxl < caixas.length; cxl++) {
        if (caixas[cxl] && caixas[cxl].id === luzId) { cxL = caixas[cxl]; break; }
      }
      if (cmdL && !cmdsComInt[cmdL]) {
        var nmComL = lz.nome || lz.comodo || 'cômodo';
        addItem(
          'ERR_LUZ_SEM_INTERRUPTOR',
          'erro',
          'Ponto de luz sem interruptor (' + nmComL + ')',
          'O ponto de luz "' + cmdL + '" em ' + nmComL + ' não tem nenhum interruptor associado na planta.',
          { tipo: 'caixa', id: luzId, origIdx: lz.origIdx, x: cxL && cxL.pos ? cxL.pos.x : (lz.x + (lz.w || 0) * 0.5), y: cxL && cxL.pos ? cxL.pos.y : (lz.y + (lz.h || 0) * 0.5) },
          null
        );
      }
    }

    // 4b) Cada interruptor precisa de trecho conectado com retorno (ou paralelo) na legenda
    for (var ij = 0; ij < intsLista.length; ij++) {
      var it2 = intsLista[ij];
      if (!it2) continue;
      var temRetornoNoTrecho = false;
      for (var ti = 0; ti < trechos.length; ti++) {
        var tr = trechos[ti];
        if (!tr) continue;
        var ligaInt = (tr.origem && (tr.origem.id === it2.id || (tr.origem.tipo === 'int' && Math.hypot((tr.caminho[0] ? tr.caminho[0].x : 0) - it2.x, (tr.caminho[0] ? tr.caminho[0].y : 0) - it2.y) < 18))) ||
          (tr.destino && (tr.destino.id === it2.id || (tr.destino.tipo === 'int' && Math.hypot((tr.caminho[tr.caminho.length - 1] ? tr.caminho[tr.caminho.length - 1].x : 0) - it2.x, (tr.caminho[tr.caminho.length - 1] ? tr.caminho[tr.caminho.length - 1].y : 0) - it2.y) < 18)));
        if (!ligaInt) continue;
        var conds = Array.isArray(tr.condutores) ? tr.condutores : [];
        for (var k = 0; k < conds.length; k++) {
          if ((Array.isArray(conds[k].retornos) && conds[k].retornos.length > 0) ||
              (Array.isArray(conds[k].paralelos) && conds[k].paralelos.length > 0)) {
            temRetornoNoTrecho = true;
            break;
          }
        }
        if (temRetornoNoTrecho) break;
      }
      if (!temRetornoNoTrecho) {
        var nomeIntR = descreverPontoObra({ id: it2.id, tipo: 'interruptor', origIdx: it2.origIdx, x: it2.x, y: it2.y, parede: it2.parede });
        addItem(
          'ERR_INTERRUPTOR_SEM_RETORNO',
          'erro',
          'Interruptor sem retorno na legenda — ' + nomeIntR,
          nomeIntR + (it2.cmd ? (' (comando "' + it2.cmd + '")') : '') + ' não possui fio de retorno ou paralelo identificado no eletroduto de ligação.',
          { tipo: 'int', id: it2.id || ('INT_' + ij), origIdx: it2.origIdx, x: it2.x, y: it2.y },
          null
        );
      }
    }

    // ------------------------------------------------------------------------
    // ERRO 5: Circuito sem disjuntor dimensionado ou disjuntor <= Ib
    // ------------------------------------------------------------------------
    for (var cj = 0; cj < circuitos.length; cj++) {
      var circ = circuitos[cj];
      var tagC = circ.tag || ('C' + circ.num);
      var disjC = num(circ.disj, 0);
      var ibC = num(circ.ib, 0);
      if (disjC <= 0) {
        addItem(
          'ERR_CIRCUITO_SEM_DISJUNTOR',
          'erro',
          'Circuito ' + tagC + ' sem disjuntor dimensionado',
          'O circuito ' + tagC + ' (' + (circ.nome || 'sem nome') + ') não possui disjuntor definido no quadro.',
          { tipo: 'qdc', id: 'QDC', x: qdcPos ? qdcPos.x : null, y: qdcPos ? qdcPos.y : null },
          null
        );
      } else if (ibC > 0 && disjC <= ibC) {
        addItem(
          'ERR_DISJUNTOR_ABAIXO_IB',
          'erro',
          'Disjuntor do ' + tagC + ' insuficiente (' + disjC + ' A ≤ Ib ' + fmtBr(ibC, 1) + ' A)',
          'O disjuntor de ' + disjC + ' A no circuito ' + tagC + ' (' + (circ.nome || '') + ') não oferece folga acima da corrente de projeto (' + fmtBr(ibC, 1) + ' A).',
          { tipo: 'qdc', id: 'QDC', x: qdcPos ? qdcPos.x : null, y: qdcPos ? qdcPos.y : null },
          null
        );
      }
    }

    // ------------------------------------------------------------------------
    // ERRO 6: Demanda acima da capacidade da entrada escolhida (monofásico 40 A)
    // ------------------------------------------------------------------------
    var disjEnt = num((r.enel && r.enel.disjEnel) || r.disjGeral, 40);
    if (r.foraDoMonofasico || (num(r.ibGeral, 0) > disjEnt && disjEnt > 0)) {
      addItem(
        'ERR_DEMANDA_ACIMA_ENTRADA',
        'erro',
        'Demanda acima do padrão de entrada (' + fmtBr(r.ibGeral, 1) + ' A > ' + disjEnt + ' A)',
        'A corrente geral de demanda (' + fmtBr(r.ibGeral, 1) + ' A / ' + Math.round(num(r.demandaVA, 0)) + ' VA) ultrapassa o limite do padrão monofásico Enel CE (40 A / 10 mm²). Reduza cargas simultâneas ou adote padrão bifásico.',
        { tipo: 'qdc', id: 'QDC', x: qdcPos ? qdcPos.x : null, y: qdcPos ? qdcPos.y : null },
        null
      );
    }

    // ------------------------------------------------------------------------
    // ERRO 7: TUE sem circuito dedicado
    // ------------------------------------------------------------------------
    var circsTue = circuitos.filter(function (c) {
      return String(c.categoria || c.tipo || '').toLowerCase() === 'tue';
    });
    if (tues.length > circsTue.length) {
      addItem(
        'ERR_TUE_SEM_CIRCUITO_DEDICADO',
        'erro',
        'TUE sem circuito dedicado no QDC',
        'Há ' + tues.length + ' TUE(s) cadastrada(s), mas apenas ' + circsTue.length + ' circuito(s) dedicado(s) no quadro. Pela NBR 5410, toda TUE deve ter circuito exclusivo.',
        { tipo: 'qdc', id: 'QDC', x: qdcPos ? qdcPos.x : null, y: qdcPos ? qdcPos.y : null },
        null
      );
    }

    // ------------------------------------------------------------------------
    // ERRO 8: Trecho sem legenda de fios
    // ------------------------------------------------------------------------
    for (var tk = 0; tk < trechos.length; tk++) {
      var trk = trechos[tk];
      if (!trk) continue;
      var temConds = Array.isArray(trk.condutores) && trk.condutores.length > 0 && num(trk.qtdFios, 0) > 0;
      if (!temConds) {
        var ptsK = Array.isArray(trk.caminho) ? trk.caminho : [];
        var midK = ptsK.length ? ptsK[Math.floor(ptsK.length / 2)] : null;
        var origKN = descreverPontoObra(trk.origem);
        var destKN = descreverPontoObra(trk.destino);
        addItem(
          'ERR_TRECHO_SEM_LEGENDA',
          'erro',
          'Trecho de eletroduto sem legenda de fios (' + origKN + ' → ' + destKN + ')',
          'O trecho ' + origKN + ' → ' + destKN + ' não possui condutores identificados na legenda.',
          { tipo: 'trecho', id: trk.id, x: midK ? midK.x : null, y: midK ? midK.y : null },
          null
        );
      }
    }

    // ------------------------------------------------------------------------
    // AVISO 1: Ocupação de eletroduto acima do limite NBR 5410 na bitola dimensionada
    // ------------------------------------------------------------------------
    for (var to = 0; to < trechos.length; to++) {
      var tro = trechos[to];
      if (!tro) continue;
      var limOcT = num(tro.limiteOcupPct, LIMITE_OCUPACAO_PCT);
      if (num(tro.ocupPct, 0) > limOcT) {
        var ptsO = Array.isArray(tro.caminho) ? tro.caminho : [];
        var midO = ptsO.length ? ptsO[Math.floor(ptsO.length / 2)] : null;
        var origON = descreverPontoObra(tro.origem);
        var destON = descreverPontoObra(tro.destino);
        addItem(
          'AVS_OCUPACAO_ELETRODUTO',
          'aviso',
          'Ocupação acima de ' + fmtBr(limOcT, 0) + '% no eletroduto DN ' + tro.dn + ' mm (' + fmtBr(tro.ocupPct, 0) + '%)',
          'O trecho ' + origON + ' → ' + destON +
            ' (DN ' + tro.dn + ' mm) atingiu ' + fmtBr(tro.ocupPct, 1) + '% de ocupação (limite NBR 5410: ' + fmtBr(limOcT, 0) + '%). Considere bitola maior ou eletroduto separado.',
          { tipo: 'trecho', id: tro.id, x: midO ? midO.x : null, y: midO ? midO.y : null },
          null
        );
      }
    }

    // ------------------------------------------------------------------------
    // AVISO 2: Queda de tensão acima de 4% no circuito mais longo
    // ------------------------------------------------------------------------
    var rotas = Array.isArray(rot.comprimentoRotaPorCircuito) ? rot.comprimentoRotaPorCircuito : [];
    var tensaoV = num(r.tensao, 220);
    var circPorTag = Object.create(null);
    circuitos.forEach(function (c) {
      circPorTag[String(c.tag || ('C' + c.num)).toUpperCase()] = c;
    });
    var piorQueda = null;
    for (var ri = 0; ri < rotas.length; ri++) {
      var rt = rotas[ri];
      if (!rt || !rt.tag) continue;
      var cMeta = circPorTag[String(rt.tag).toUpperCase()];
      if (!cMeta) continue;
      var dvPct = calcularQuedaTensaoPct(rt.metros, cMeta.ib, cMeta.cabo, tensaoV);
      if (dvPct > LIMITE_QUEDA_TENSAO_PCT && (!piorQueda || dvPct > piorQueda.dvPct)) {
        piorQueda = { tag: rt.tag, nome: cMeta.nome || rt.tag, metros: rt.metros, cabo: cMeta.cabo, ib: cMeta.ib, dvPct: dvPct, pontoMax: rt.pontoMaisDistante };
      }
    }
    if (piorQueda) {
      var cxDestQ = null;
      for (var cq = 0; cq < caixas.length; cq++) {
        if (caixas[cq] && caixas[cq].id === piorQueda.pontoMax) { cxDestQ = caixas[cq]; break; }
      }
      var nomeDestQ = descreverPontoObra(piorQueda.pontoMax);
      addItem(
        'AVS_QUEDA_TENSAO',
        'aviso',
        'Queda de tensão acima de 4% no ' + piorQueda.tag + ' (' + fmtBr(piorQueda.dvPct, 2) + '%)',
        'O circuito ' + piorQueda.tag + ' (' + piorQueda.nome + ') tem rota de ' + fmtBr(piorQueda.metros, 2) +
          ' m até ' + nomeDestQ + ' com cabo ' + fmtBr(piorQueda.cabo, 1) + ' mm² e Ib ' + fmtBr(piorQueda.ib, 1) +
          ' A, resultando em queda de tensão estimada de ' + fmtBr(piorQueda.dvPct, 2) + '% (limite NBR 5410: 4%). Avalie subir a bitola do cabo.',
        { tipo: 'caixa', id: piorQueda.pontoMax, x: cxDestQ && cxDestQ.pos ? cxDestQ.pos.x : (qdcPos ? qdcPos.x : null), y: cxDestQ && cxDestQ.pos ? cxDestQ.pos.y : (qdcPos ? qdcPos.y : null) },
        null
      );
    }

    // ------------------------------------------------------------------------
    // AVISO 3: Caixa de parede com fios demais para 4x2 (sugere 4x4)
    // ------------------------------------------------------------------------
    var fiosPorCaixaParede = Object.create(null);
    for (var tf = 0; tf < trechos.length; tf++) {
      var trf = trechos[tf];
      if (!trf) continue;
      var qf = num(trf.qtdFios, 0);
      if (trf.origem && (trf.origem.tipo === 'tug' || trf.origem.tipo === 'tue' || trf.origem.tipo === 'int')) {
        fiosPorCaixaParede[trf.origem.id] = (fiosPorCaixaParede[trf.origem.id] || 0) + qf;
      }
      if (trf.destino && (trf.destino.tipo === 'tug' || trf.destino.tipo === 'tue' || trf.destino.tipo === 'int')) {
        fiosPorCaixaParede[trf.destino.id] = (fiosPorCaixaParede[trf.destino.id] || 0) + qf;
      }
    }
    Object.keys(fiosPorCaixaParede).forEach(function (cidP) {
      var totF = fiosPorCaixaParede[cidP];
      if (totF > LIMITE_FIOS_CAIXA_4X2) {
        var cxP = caixasPorId[cidP] || null;
        var nomePtP = descreverPontoObra(cidP);
        addItem(
          'AVS_CAIXA_PAREDE_4X4',
          'aviso',
          'Caixa de parede carregada — ' + nomePtP,
          'Passam ' + totF + ' fios em ' + nomePtP +
            '. Para facilitar emendas e acomodação em obra, prefira caixa 4×4 no lugar de 4×2.',
          { tipo: cxP ? cxP.tipo : 'tug', id: cidP, origIdx: cxP ? cxP.origIdx : -1, x: cxP && cxP.pos ? cxP.pos.x : null, y: cxP && cxP.pos ? cxP.pos.y : null, pontoNome: nomePtP, qtdFios: totF },
          null
        );
      }
    });

    // ------------------------------------------------------------------------
    // AVISO 4: Cômodo com luz sem porta definida (interruptor por estimativa)
    // ------------------------------------------------------------------------
    for (var sp = 0; sp < comGeom.length; sp++) {
      var cg = comGeom[sp];
      if (!cg || !(cg.ilumVA > 0)) continue;
      var absG = Array.isArray(cg.aberturas) ? cg.aberturas : [];
      var temPorta = absG.some(function (ab) {
        return ab && (ab.tipo === 'porta' || ab.tipo === 'sanfonada' || ab.tipo === 'vao');
      });
      if (!temPorta) {
        addItem(
          'AVS_COMODO_SEM_PORTA',
          'aviso',
          'Cômodo sem porta definida (' + cg.nome + ')',
          cg.nome + ' não possui porta cadastrada; o interruptor foi posicionado por estimativa na entrada lógica. Confira na obra ou insira a porta.',
          { tipo: 'comodo', id: 'SALA_' + cg.origIdx, origIdx: cg.origIdx, x: cg.x + cg.w * 0.5, y: cg.y + cg.h * 0.5 },
          null
        );
      }
    }

    // ------------------------------------------------------------------------
    // AVISO 5: Circuito de tomadas com pontos demais para o disjuntor escolhido
    // ------------------------------------------------------------------------
    var ptsPorCat = { tug_seca: 0, tug_cozinha: 0, tug_servico: 0, tug_banheiro: 0 };
    comodosRes.forEach(function (item) {
      var o = item.orig || {};
      var c = item.calc || {};
      var tp = String(o.tipo || 'sala').toLowerCase();
      var q = num(c.qtdTugs, 0);
      if (tp === 'cozinha') ptsPorCat.tug_cozinha += q;
      else if (tp === 'servico') ptsPorCat.tug_servico += q;
      else if (tp === 'banheiro') ptsPorCat.tug_banheiro += q;
      else ptsPorCat.tug_seca += q;
    });
    circuitos.forEach(function (c) {
      var cat = String(c.categoria || c.tipo || '').toLowerCase();
      if (cat.indexOf('tug') !== 0) return;
      var qtdPts = ptsPorCat[cat] || 0;
      var limPts = num(c.disj, 16) <= 16 ? 10 : 12;
      if (qtdPts > limPts) {
        var tagT = c.tag || ('C' + c.num);
        addItem(
          'AVS_CIRCUITO_TUG_MUITOS_PONTOS',
          'aviso',
          'Muitas tomadas no ' + tagT + ' (' + qtdPts + ' pontos para ' + c.disj + ' A)',
          'O circuito ' + tagT + ' (' + (c.nome || '') + ') concentra ' + qtdPts + ' tomadas em um disjuntor de ' + c.disj + ' A. Considere dividir em dois circuitos na obra.',
          { tipo: 'qdc', id: 'QDC', x: qdcPos ? qdcPos.x : null, y: qdcPos ? qdcPos.y : null },
          null
        );
      }
    });

    // ------------------------------------------------------------------------
    // AVISO 6: Cômodo com tomadas (TUGs) abaixo do mínimo recomendado (NBR 5410)
    // ------------------------------------------------------------------------
    comodosRes.forEach(function (item, idxC) {
      var o = item.orig || {};
      var c = item.calc || {};
      var qtd = num(c.qtdTugs, 0);
      var minN = num(c.minTugs, 0);
      if (minN > 0 && qtd < minN) {
        var cgT = comGeomPorIdx[idxC] || null;
        addItem(
          'AVS_TUG_ABAIXO_MINIMO',
          'aviso',
          'Tomadas abaixo do mínimo NBR 5410 em ' + (o.nome || ('Cômodo ' + (idxC + 1))) + ' (' + qtd + ' de ' + minN + ')',
          (o.nome || 'Cômodo') + ' está com ' + qtd + ' tomada(s), abaixo do mínimo NBR 5410 (' + minN + '). Confirme se é intencional na obra.',
          cgT ? { tipo: 'comodo', id: 'SALA_' + cgT.origIdx, origIdx: cgT.origIdx, x: cgT.x + cgT.w * 0.5, y: cgT.y + cgT.h * 0.5 } : null,
          null
        );
      }
    });

    // ------------------------------------------------------------------------
    // ERRO 6 (Parte 6E): Ponto órfão — sem eletroduto ou sem caminho até o QDC
    // ------------------------------------------------------------------------
    if (caixas.length > 1) {
      var adjVal = Object.create(null);
      trechos.forEach(function (tr) {
        if (!tr || !tr.origem || !tr.destino) return;
        var aId = String(tr.origem.id || '');
        var bId = String(tr.destino.id || '');
        if (!aId || !bId) return;
        if (!adjVal[aId]) adjVal[aId] = [];
        if (!adjVal[bId]) adjVal[bId] = [];
        adjVal[aId].push(bId);
        adjVal[bId].push(aId);
      });
      var alcQdc = Object.create(null);
      var filaBfs = ['QDC'];
      alcQdc['QDC'] = true;
      for (var bi = 0; bi < filaBfs.length; bi++) {
        var uB = filaBfs[bi];
        var vizB = adjVal[uB] || [];
        for (var vi = 0; vi < vizB.length; vi++) {
          var vB = vizB[vi];
          if (!alcQdc[vB]) {
            alcQdc[vB] = true;
            filaBfs.push(vB);
          }
        }
      }
      var nomeTipoPonto = function (tp) {
        if (tp === 'interruptor') return 'Interruptor';
        if (tp === 'tug') return 'Tomada (TUG)';
        if (tp === 'tue') return 'Tomada específica (TUE)';
        if (tp === 'octogonal') return 'Caixa de teto';
        return 'Ponto elétrico';
      };
      caixas.forEach(function (cxO) {
        if (!cxO || cxO.tipo === 'qdc') return;
        var idO = String(cxO.id || '');
        if (!idO || alcQdc[idO]) return;
        var nmComO = String(cxO.comodo || '').trim();
        if (!nmComO && cxO.origIdx >= 0 && comodosRes[cxO.origIdx] && comodosRes[cxO.origIdx].orig) {
          nmComO = String(comodosRes[cxO.origIdx].orig.nome || '').trim();
        }
        var rotTipo = nomeTipoPonto(cxO.tipo);
        addItem(
          'ERR_PONTO_ORFAO',
          'erro',
          rotTipo + ' sem eletroduto' + (nmComO ? (' (' + nmComO + ')') : ''),
          rotTipo + (nmComO ? (' em ' + nmComO) : '') + ' não possui caminho de eletroduto conectado até a caixa de teto ou QDC. Reposicione o ponto ou confira o comando.',
          { tipo: cxO.tipo === 'octogonal' ? 'caixa' : cxO.tipo, id: idO, origIdx: cxO.origIdx, x: cxO.pos ? cxO.pos.x : null, y: cxO.pos ? cxO.pos.y : null },
          null
        );
      });
    }

    // ------------------------------------------------------------------------
    // AVISO 7 (Parte 6E): Motivo da caixa auxiliar mantida ou dispensada
    // ------------------------------------------------------------------------
    if (rot && rot.auxAudit) {
      (rot.auxAudit.mantidas || []).forEach(function (am) {
        var nmAm = am.comodo || descreverPontoObra(am.paiId);
        addItem(
          'AVS_AUX_MOTIVO',
          'aviso',
          'Caixa auxiliar necessária (' + nmAm + ')',
          am.motivo || 'Caixa auxiliar mantida por exceder limite físico de 8 portas da caixa octogonal.',
          null,
          null
        );
      });
      (rot.auxAudit.ignoradas || []).forEach(function (ig) {
        var nmIg = ig.comodo || descreverPontoObra(ig.paiId);
        addItem(
          'AVS_AUX_DESNECESSARIA',
          'aviso',
          'Caixa auxiliar dispensada (' + nmIg + ')',
          ig.motivo || 'Caixa de teto tem saídas livres suficientes; auxiliar não foi utilizada no roteamento.',
          null,
          null
        );
      });
    }

    var erros = itens.filter(function (it) { return it.severidade === 'erro'; });
    var avisos = itens.filter(function (it) { return it.severidade === 'aviso'; });
    var qCx = (rot.quantitativo && rot.quantitativo.caixas) || {};
    var totalPontos = num(qCx.octogonal, 0) + num(qCx.tug, 0) + num(qCx.tue, 0) + num(qCx.interruptor, 0);
    var metrosTot = (rot.quantitativo && rot.quantitativo.eletrodutos) ? num(rot.quantitativo.eletrodutos.totalM, 0) : 0;

    return {
      prontoParaPrancha: erros.length === 0,
      resumo: {
        erros: erros.length,
        avisos: avisos.length,
        circuitos: circuitos.length,
        pontos: totalPontos,
        metrosEletroduto: metrosTot
      },
      itens: itens
    };
  }

  return {
    LIMITE_QUEDA_TENSAO_PCT: LIMITE_QUEDA_TENSAO_PCT,
    LIMITE_OCUPACAO_PCT: LIMITE_OCUPACAO_PCT,
    LIMITE_FIOS_CAIXA_4X2: LIMITE_FIOS_CAIXA_4X2,
    calcularQuedaTensaoPct: calcularQuedaTensaoPct,
    validarProjetoObra: validarProjetoObra
  };
});
