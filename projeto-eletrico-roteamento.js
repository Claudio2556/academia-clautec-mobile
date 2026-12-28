/* ============================================================================
 * projeto-eletrico-roteamento.js — Roteamento Elétrico Puro (Dados, sem SVG)
 * ----------------------------------------------------------------------------
 * Fase 2: Módulo 100% puro (SEM DOM, SEM localStorage, SEM SVG/HTML, SEM mutação).
 * Testável em Node.js puro via require('./projeto-eletrico-roteamento.js').
 *
 * Responsabilidades:
 *   - Ocupação NBR 5410 (6.2.11.1.6: 53% 1 fio, 31% 2 fios, 40% >=3 fios)
 *   - Divisão em eletrodutos físicos DN 25 mm (3/4"), máx. 3 circuitos/eletroduto
 *   - Árvore mínima QDC <-> caixas octogonais (Prim-Dijkstra, alpha = 0,25)
 *   - Alocação de portas octogonais (8 portas) com alerta estruturado se > 8
 *   - Roteamento ortogonal com desvio de obstáculos e derivações por parede
 *   - Condutores por trecho (fase, neutro, terra, retorno, paralelo por circuito)
 *   - Medição oficial única: soma dos trechos = total exibido = quantitativo
 *   - Rateio proporcional por circuito em trechos compartilhados
 *   - Quantitativo de eletrodutos, fios (por bitola e função/cor) e caixas
 * ========================================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ProjetoEletricoRoteamento = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var PX_POR_CM = 96 / 2.54;
  var ESCALA_PADRAO = 2 * PX_POR_CM; // 75,590551... px/m (escala técnica 1:50)
  var QDC_REC_PAREDE = 6;
  var LIMITE_PORTAS_OCTOGONO = 8;
  var PORTAS_ANG = [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI, -Math.PI * 0.75, -Math.PI * 0.5, -Math.PI * 0.25];
  var LETRAS_CMD = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p'];

  var CORES_CIRCUITO = [
    '#f59e0b', // C1 (Iluminação)
    '#38bdf8', // C2 (TUGs Secas)
    '#34d399', // C3 (TUGs Cozinha)
    '#2dd4bf', // C4 (TUGs Serviço)
    '#a78bfa', // C5 (TUGs Banheiro)
    '#fb923c', // C6 (TUE 1)
    '#f472b6', // C7 (TUE 2)
    '#f87171', // C8 (TUE 3)
    '#818cf8'  // C9+
  ];

  var ELETRODUTOS_NBR5410 = [
    { bitola: 16, pol: '3/8"', areaInt: 102.1 },
    { bitola: 20, pol: '1/2"', areaInt: 165.1 },
    { bitola: 25, pol: '3/4"', areaInt: 268.8 },
    { bitola: 32, pol: '1"',   areaInt: 452.4 }
  ];
  var BITOLA_CONDUITE_PADRAO = 25;

  var COR_FUNCAO_FIO = {
    fase:     'vermelho',
    neutro:   'azul',
    terra:    'verde',
    retorno:  'roxo',
    paralelo: 'amarelo'
  };

  var METODO_MEDICAO = 'Soma dos comprimentos Manhattan em planta (escala 1:50) dos caminhos finais recortados de todos os trechos. Total exibido = soma exata dos trechos. Sem folga de obra (Fase 6).';

  function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function num(v, def) { var n = parseFloat(v); return isFinite(n) ? n : (def || 0); }

  function corCircuitoConduite(tag, tipo, idx) {
    var m = String(tag || '').match(/\d+/);
    if (m) {
      var n = Math.max(1, parseInt(m[0], 10));
      return CORES_CIRCUITO[(n - 1) % CORES_CIRCUITO.length];
    }
    if (tipo === 'ilum') return CORES_CIRCUITO[0];
    var i = isFinite(parseInt(idx, 10)) ? Math.max(0, parseInt(idx, 10)) : 0;
    return CORES_CIRCUITO[i % CORES_CIRCUITO.length];
  }

  /* ===================== OCUPAÇÃO E ELETRODUTOS NBR 5410 ================== */

  function areaCondutorMm2(caboMm2) {
    var b = parseFloat(caboMm2) || 2.5;
    if (b <= 1.5) return 7.07;
    if (b <= 2.5) return 10.18;
    if (b <= 4.0) return 13.85;
    if (b <= 6.0) return 18.10;
    if (b <= 10.0) return 30.19;
    if (b <= 16.0) return 43.01;
    return 66.48;
  }

  function obterEletrodutoPorBitola(bitola) {
    for (var i = 0; i < ELETRODUTOS_NBR5410.length; i++) {
      if (ELETRODUTOS_NBR5410[i].bitola === bitola) return ELETRODUTOS_NBR5410[i];
    }
    return ELETRODUTOS_NBR5410[0];
  }

  function calcularFiosAreaCircuito(c, mapaCabos, tagIlum) {
    if (!c) return { nFios: 0, area: 0, cabo: 2.5 };
    var nFios = (c.fases || 0) + (c.neutro || 0) + (c.terra || 0) +
      (Array.isArray(c.paralelos) ? c.paralelos.length : 0) +
      (Array.isArray(c.retornos) ? c.retornos.length : 0);
    var caboDef = (c.tag === tagIlum || c.num === '1') ? 1.5 : 2.5;
    var cabo = (mapaCabos && mapaCabos[c.tag]) ? mapaCabos[c.tag] : caboDef;
    if (nFios <= 0) return { nFios: 0, area: 0, cabo: cabo };
    return { nFios: nFios, area: nFios * areaCondutorMm2(cabo), cabo: cabo };
  }

  function dividirCircsEmConduites(circsInfo, mapaCabos, tagIlum, bitolaPadrao) {
    var list = Array.isArray(circsInfo) ? circsInfo.filter(Boolean) : [];
    if (!list.length) return [];
    var cond = obterEletrodutoPorBitola(bitolaPadrao || BITOLA_CONDUITE_PADRAO);
    var cap40 = cond.areaInt * 0.40;
    var grupos = [];

    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var mC = calcularFiosAreaCircuito(c, mapaCabos, tagIlum);
      if (mC.nFios <= 0) continue;

      var alocado = false;
      for (var g = 0; g < grupos.length; g++) {
        var gr = grupos[g];
        var novoFios = gr.qtdFios + mC.nFios;
        var novaArea = gr.areaFios + mC.area;
        var taxaLim = novoFios <= 1 ? 0.53 : (novoFios === 2 ? 0.31 : 0.40);
        if (gr.circs.length < 3 && novaArea <= cond.areaInt * taxaLim) {
          gr.circs.push(c);
          gr.qtdFios = novoFios;
          gr.areaFios = novaArea;
          alocado = true;
          break;
        }
      }
      if (!alocado) {
        grupos.push({
          circs: [c],
          qtdFios: mC.nFios,
          areaFios: mC.area,
          bitola: cond.bitola,
          pol: cond.pol,
          areaInt: cond.areaInt,
          cap40: cap40
        });
      }
    }
    return grupos.length ? grupos : [{ circs: list, qtdFios: 0, areaFios: 0, bitola: cond.bitola, pol: cond.pol, areaInt: cond.areaInt }];
  }

  /**
   * Fase 6.2: calcula a área ocupada pelos condutores da legenda de um trecho
   * (seção com isolação PVC 750 V) e escolhe a menor bitola comercial (DN 16, 20, 25 ou 32)
   * que respeita o limite de ocupação NBR 5410 (53% 1 fio, 31% 2 fios, 40% >=3 fios).
   */
  function escolherBitolaEletroduto(condutores, mapaCabos, tagIlum) {
    var lista = Array.isArray(condutores) ? condutores.filter(Boolean) : [];
    var qtdFios = 0;
    var areaFios = 0;
    for (var i = 0; i < lista.length; i++) {
      var m = calcularFiosAreaCircuito(lista[i], mapaCabos, tagIlum);
      qtdFios += m.nFios;
      areaFios += m.area;
    }
    var limTaxa = qtdFios <= 1 ? 0.53 : (qtdFios === 2 ? 0.31 : 0.40);
    var limPct = Math.round(limTaxa * 100);
    var escolhido = ELETRODUTOS_NBR5410[ELETRODUTOS_NBR5410.length - 1];
    for (var j = 0; j < ELETRODUTOS_NBR5410.length; j++) {
      var el = ELETRODUTOS_NBR5410[j];
      if (areaFios <= el.areaInt * limTaxa + 1e-6) {
        escolhido = el;
        break;
      }
    }
    var ocupPct = escolhido.areaInt > 0 ? Math.round((areaFios / escolhido.areaInt) * 1000) / 10 : 0;
    return {
      dn: escolhido.bitola,
      pol: escolhido.pol,
      areaIntMm2: escolhido.areaInt,
      areaFiosMm2: +areaFios.toFixed(2),
      qtdFios: qtdFios,
      ocupPct: ocupPct,
      limiteOcupPct: limPct
    };
  }

  function dimensionarEletrodutoTrecho(circsInfo, mapaCabos, tagIlum) {
    var cond = obterEletrodutoPorBitola(BITOLA_CONDUITE_PADRAO);
    var grupos = dividirCircsEmConduites(circsInfo, mapaCabos, tagIlum, cond.bitola);
    var qtdFios = 0;
    var areaFios = 0;
    var maxOcup = 0;
    for (var i = 0; i < grupos.length; i++) {
      qtdFios += grupos[i].qtdFios;
      areaFios += grupos[i].areaFios;
      var oc = (grupos[i].areaFios / cond.areaInt) * 100;
      if (oc > maxOcup) maxOcup = oc;
    }
    return {
      bitola: cond.bitola,
      pol: cond.pol,
      qtdConduites: Math.max(1, grupos.length),
      qtdFios: qtdFios,
      areaFios: +areaFios.toFixed(1),
      ocupPct: +maxOcup.toFixed(1)
    };
  }

  /* ===================== GEOMETRIA ORTOGONAL PURA ========================= */

  function simplificarOrtogonal(pts) {
    if (!pts || pts.length <= 2) return pts ? pts.map(function (p) { return { x: p.x, y: p.y }; }) : [];
    var out = [{ x: pts[0].x, y: pts[0].y }];
    for (var i = 1; i < pts.length; i++) {
      var prev = out[out.length - 1];
      var cur = { x: pts[i].x, y: pts[i].y };
      if (Math.abs(cur.x - prev.x) < 0.25 && Math.abs(cur.y - prev.y) < 0.25) continue;
      if (out.length >= 2) {
        var pp = out[out.length - 2];
        var mesmoX = Math.abs(pp.x - prev.x) < 0.25 && Math.abs(prev.x - cur.x) < 0.25;
        var mesmoY = Math.abs(pp.y - prev.y) < 0.25 && Math.abs(prev.y - cur.y) < 0.25;
        if (mesmoX || mesmoY) {
          out[out.length - 1] = cur;
          continue;
        }
      }
      out.push(cur);
    }
    return out;
  }

  function segInterceptaCaixa(x1, y1, x2, y2, bx1, by1, bx2, by2) {
    var minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
    var minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
    return !(maxX < bx1 || minX > bx2 || maxY < by1 || minY > by2);
  }

  function recortarExtremosCirculo(pts, centroA, raioA, centroB, raioB) {
    var out = simplificarOrtogonal(pts);
    if (out.length < 2) return out;

    function dentro(p, c, r) {
      var dx = p.x - c.x, dy = p.y - c.y;
      return (dx * dx + dy * dy) <= (r * r - 0.01);
    }

    function interSegCirculo(pIn, pOut, c, r) {
      if (Math.abs(pOut.y - pIn.y) < 0.25) {
        var dy = pIn.y - c.y;
        var disc = Math.max(0, r * r - dy * dy);
        var dx = Math.sqrt(disc);
        var ix = (pOut.x >= pIn.x) ? (c.x + dx) : (c.x - dx);
        var minX = Math.min(pIn.x, pOut.x), maxX = Math.max(pIn.x, pOut.x);
        return { x: clamp(ix, minX, maxX), y: pIn.y };
      }
      var dx2 = pIn.x - c.x;
      var disc2 = Math.max(0, r * r - dx2 * dx2);
      var dy2 = Math.sqrt(disc2);
      var iy = (pOut.y >= pIn.y) ? (c.y + dy2) : (c.y - dy2);
      var minY = Math.min(pIn.y, pOut.y), maxY = Math.max(pIn.y, pOut.y);
      return { x: pIn.x, y: clamp(iy, minY, maxY) };
    }

    if (centroA && raioA > 0) {
      while (out.length >= 2 && dentro(out[0], centroA, raioA) && dentro(out[1], centroA, raioA)) {
        out.shift();
      }
      if (out.length >= 2 && dentro(out[0], centroA, raioA) && !dentro(out[1], centroA, raioA)) {
        out[0] = interSegCirculo(out[0], out[1], centroA, raioA);
      }
    }

    if (centroB && raioB > 0) {
      while (out.length >= 2 && dentro(out[out.length - 1], centroB, raioB) && dentro(out[out.length - 2], centroB, raioB)) {
        out.pop();
      }
      if (out.length >= 2 && dentro(out[out.length - 1], centroB, raioB) && !dentro(out[out.length - 2], centroB, raioB)) {
        out[out.length - 1] = interSegCirculo(out[out.length - 1], out[out.length - 2], centroB, raioB);
      }
    }

    return simplificarOrtogonal(out);
  }

  function avaliarInteracaoTrechos(x1, y1, x2, y2, trechos) {
    var ehH = Math.abs(y2 - y1) < 0.25;
    var minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
    var minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
    var colinear = 0, cruz = 0;
    for (var i = 0; i < trechos.length; i++) {
      var s = trechos[i];
      if (ehH && s.ehH) {
        if (Math.abs(y1 - s.y1) < 5.5) {
          var ovX = Math.min(maxX, s.maxX) - Math.max(minX, s.minX);
          if (ovX > 1.5) colinear++;
        }
      } else if (!ehH && !s.ehH) {
        if (Math.abs(x1 - s.x1) < 5.5) {
          var ovY = Math.min(maxY, s.maxY) - Math.max(minY, s.minY);
          if (ovY > 1.5) colinear++;
        }
      } else if (ehH && !s.ehH) {
        if (s.x1 >= minX - 1.5 && s.x1 <= maxX + 1.5 && y1 >= s.minY - 1.5 && y1 <= s.maxY + 1.5) {
          var pontaNoMeio = (Math.abs(x1 - s.x1) < 2 || Math.abs(x2 - s.x1) < 2) && (y1 > s.minY + 3 && y1 < s.maxY - 3);
          if (pontaNoMeio) colinear++;
          else cruz++;
        }
      } else {
        if (x1 >= s.minX - 1.5 && x1 <= s.maxX + 1.5 && s.y1 >= minY - 1.5 && s.y1 <= maxY + 1.5) {
          var pontaNoMeioV = (Math.abs(y1 - s.y1) < 2 || Math.abs(y2 - s.y1) < 2) && (x1 > s.minX + 3 && x1 < s.maxX - 3);
          if (pontaNoMeioV) colinear++;
          else cruz++;
        }
      }
    }
    return { colinear: colinear, cruz: cruz };
  }

  /**
   * Comprimento oficial único de um caminho ortogonal (px): soma Manhattan dos
   * segmentos do caminho FINAL já recortado nos extremos das caixas.
   */
  function medirComprimentoCaminhoPx(pts) {
    if (!pts || pts.length < 2) return 0;
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y);
    }
    return total;
  }

  /* ===================== MOTOR PURO DE ROTEAMENTO ========================= */

  function rotearPlanta(ctx) {
    var qdc = ctx && ctx.qdc;
    var luminariasIn = (ctx && Array.isArray(ctx.luminarias)) ? ctx.luminarias : [];
    var luminarias = luminariasIn.slice();
    var caixasAuxIn = (ctx && Array.isArray(ctx.caixasAuxiliares)) ? ctx.caixasAuxiliares : [];
    var salasIn = (ctx && Array.isArray(ctx.salas)) ? ctx.salas : [];
    var salaBoundsPorOrig = Object.create(null);
    for (var sbi = 0; sbi < salasIn.length; sbi++) {
      var sb = salasIn[sbi];
      if (sb && isFinite(parseInt(sb.origIdx, 10)) && isFinite(sb.x) && isFinite(sb.y) && sb.w > 0 && sb.h > 0) {
        salaBoundsPorOrig[parseInt(sb.origIdx, 10)] = {
          x1: sb.x,
          y1: sb.y,
          x2: sb.x + sb.w,
          y2: sb.y + sb.h
        };
      }
    }
    var textosComodos = (ctx && Array.isArray(ctx.textosComodos)) ? ctx.textosComodos : [];
    var aberturas = (ctx && Array.isArray(ctx.aberturas)) ? ctx.aberturas : [];
    var derivacoesIn = (ctx && Array.isArray(ctx.derivacoes)) ? ctx.derivacoes : [];
    var qdcCaixa = (ctx && ctx.qdcCaixa) || null;
    var qdcBadgeCaixa = (ctx && ctx.qdcBadgeCaixa) || null;
    var cor = (ctx && ctx.cor) || '#f59e0b';
    var tag = (ctx && ctx.tag) || 'C1';
    var mapaCabos = (ctx && ctx.mapaCabos) || {};
    var mapaCircMeta = (ctx && ctx.mapaCircMeta) || {};
    var escala = Math.max(10, (ctx && ctx.escala) || ESCALA_PADRAO);
    var visao = (ctx && ctx.visao) || 'tudo';
    var circsIlum = (ctx && ctx.circsIlum) || null;
    var tagNormPad = String(tag || 'C1').trim().toUpperCase();

    function condutoresCircuito(cTag) {
      var k = String(cTag || '').trim().toUpperCase();
      var meta = mapaCircMeta[k];
      if (meta && typeof meta.fases === 'number') {
        return { fases: meta.fases, neutro: meta.temNeutro ? 1 : 0 };
      }
      return { fases: 1, neutro: 1 };
    }

    function ehTagIlum(cTag) {
      var k = String(cTag || '').trim().toUpperCase();
      if (!k) return false;
      if (circsIlum && circsIlum[k]) return true;
      return k === tagNormPad;
    }

    function passaFiltroVisao(cTag) {
      if (visao === 'iluminacao') return ehTagIlum(cTag);
      if (visao === 'tomadas') return !ehTagIlum(cTag);
      return true;
    }

    var vazioRes = {
      escala: escala,
      caixas: [],
      trechos: [],
      corridas: [],
      quantitativo: {
        metodoMedicao: METODO_MEDICAO,
        eletrodutos: { totalM: 0, porBitola: [], metrosRateioPorCircuito: [], porCircuito: [] },
        fios: { totalM: 0, porBitola: [], porBitolaFuncao: [] },
        caixas: { qdc: qdc ? 1 : 0, octogonal: 0, tug: 0, tue: 0, interruptor: 0 }
      },
      comprimentoRotaPorCircuito: [],
      alertas: [],
      redeIluminacao: null,
      obstsCruzamentos: []
    };

    if (!qdc || !luminarias.length) return vazioRes;

    // Clona derivações para nunca mutar a entrada (ex.: metadados de paralelo)
    var derivacoes = derivacoesIn.map(function (d, idx) {
      if (!d) return null;
      return {
        id: d.id || (d.tipo === 'tug' ? ('TUG_' + d.origIdx + '_' + idx) : (d.tipo === 'tue' ? ('TUE_' + idx) : ('INT_' + idx))),
        tipo: d.tipo,
        tag: d.tag,
        cor: d.cor,
        origIdx: d.origIdx,
        comodo: d.comodo || '',
        parede: d.parede || '',
        x: d.x,
        y: d.y,
        raio: d.raio || 6.5,
        rotCaixa: d.rotCaixa || null,
        cmd: d.cmd || '',
        circ: d.circ || '',
        intTipo: d.intTipo || ''
      };
    }).filter(Boolean);

    // 1) Árvore mínima Prim-Dijkstra (alpha = 0,25) QDC <-> Caixas octogonais principais
    var nodes = [{ id: 'QDC', x: qdc.x, y: qdc.y, raio: qdc.raio || 11, ehQdc: true, nome: 'QDC' }].concat(luminarias);
    var mBase = nodes.length;
    var inTree = new Uint8Array(mBase);
    var bestScore = new Float32Array(mBase);
    var bestP = new Int32Array(mBase);
    var distQdc = new Float32Array(mBase);
    var ALPHA_QDC = 0.25;
    inTree[0] = 1;
    distQdc[0] = 0;

    function distAresta(a, b) {
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    for (var i = 1; i < mBase; i++) {
      bestScore[i] = distAresta(nodes[0], nodes[i]);
      bestP[i] = 0;
    }

    var arestas = [];
    for (var stepM = 1; stepM < mBase; stepM++) {
      var u = -1, minS = Infinity;
      for (var j = 1; j < mBase; j++) {
        if (!inTree[j] && bestScore[j] < minS) {
          minS = bestScore[j];
          u = j;
        }
      }
      if (u === -1) break;
      inTree[u] = 1;
      var pIdx = bestP[u];
      var edgeLen = Math.hypot(nodes[u].x - nodes[pIdx].x, nodes[u].y - nodes[pIdx].y);
      distQdc[u] = distQdc[pIdx] + edgeLen;
      arestas.push({ idxA: pIdx, idxB: u, a: nodes[pIdx], b: nodes[u] });
      for (var v = 1; v < mBase; v++) {
        if (!inTree[v]) {
          var sc = distAresta(nodes[u], nodes[v]) + ALPHA_QDC * distQdc[u];
          if (sc < bestScore[v]) {
            bestScore[v] = sc;
            bestP[v] = u;
          }
        }
      }
    }

    // Parte 6E: só anexa caixa auxiliar se a caixa-pai realmente estourar 8 portas
    var auxNodesMeta = [];
    var auxAudit = { mantidas: [], ignoradas: [] };
    if (caixasAuxIn.length) {
      // Estima quantos eletrodutos (MST + clusters de derivações) chegariam em cada caixa sem AUX
      var grauMstPorNo = Object.create(null);
      arestas.forEach(function (ar) {
        grauMstPorNo[ar.idxA] = (grauMstPorNo[ar.idxA] || 0) + 1;
        grauMstPorNo[ar.idxB] = (grauMstPorNo[ar.idxB] || 0) + 1;
      });
      var gruposEstPorLum = Object.create(null);
      derivacoes.forEach(function (dv, dIdx) {
        if (!dv) return;
        var lumAlvo = null;
        if (dv.origIdx !== undefined && dv.origIdx >= 0) {
          for (var liE = 0; liE < luminarias.length; liE++) {
            if (luminarias[liE].origIdx === dv.origIdx) { lumAlvo = luminarias[liE]; break; }
          }
        }
        if (!lumAlvo && luminarias.length) {
          var bL = luminarias[0], bD = Infinity;
          for (var li2 = 0; li2 < luminarias.length; li2++) {
            var d2 = Math.abs(luminarias[li2].x - dv.x) + Math.abs(luminarias[li2].y - dv.y);
            if (d2 < bD) { bD = d2; bL = luminarias[li2]; }
          }
          lumAlvo = bL;
        }
        if (!lumAlvo) return;
        if (!gruposEstPorLum[lumAlvo.id]) gruposEstPorLum[lumAlvo.id] = Object.create(null);
        var chE = (dv.origIdx === lumAlvo.origIdx && dv.parede) ? ('P|' + dv.parede) : ('S|' + dIdx);
        gruposEstPorLum[lumAlvo.id][chE] = true;
      });
      for (var ai = 0; ai < caixasAuxIn.length; ai++) {
        var ax = caixasAuxIn[ai];
        if (!ax || !ax.paiId || !isFinite(ax.x) || !isFinite(ax.y)) continue;
        var paiIdx = -1;
        for (var ni = 1; ni < nodes.length; ni++) {
          if (nodes[ni].id === ax.paiId) { paiIdx = ni; break; }
        }
        if (paiIdx < 1) continue;
        var paiN = nodes[paiIdx];
        var nDevsEst = gruposEstPorLum[paiN.id] ? Object.keys(gruposEstPorLum[paiN.id]).length : 0;
        var nDevsBruto = derivacoes.filter(function (dv) {
          return dv && dv.origIdx === paiN.origIdx;
        }).length;
        // Considera também troncos paralelos (cada aresta MST pode gerar até 2 eletrodutos se > 40% ocupação)
        var estPortasMin = (grauMstPorNo[paiIdx] || 0) + nDevsEst;
        var estPortasMax = (grauMstPorNo[paiIdx] || 0) * 2 + nDevsBruto;
        if (estPortasMax <= LIMITE_PORTAS_OCTOGONO) {
          auxAudit.ignoradas.push({
            id: ax.id || ('AUX_' + ai),
            paiId: ax.paiId,
            comodo: paiN.nome || '',
            portasEstimadas: estPortasMin,
            motivo: 'Caixa de teto (' + (paiN.nome || paiN.id) + ') usa até ' + estPortasMax + ' de ' + LIMITE_PORTAS_OCTOGONO + ' portas — auxiliar desnecessária.'
          });
          continue;
        }
        var auxNode = {
          id: ax.id || ('AUX_' + ai),
          origIdx: ax.origIdx !== undefined ? ax.origIdx : paiN.origIdx,
          nome: ax.nome || ('Auxiliar ' + paiN.nome),
          cmd: '',
          circ: paiN.circ || tag,
          x: ax.x,
          y: ax.y,
          raio: ax.raio || 13,
          ehAuxiliar: true,
          paiId: ax.paiId
        };
        var auxIdx = nodes.length;
        luminarias.push(auxNode);
        nodes.push(auxNode);
        arestas.push({ idxA: paiIdx, idxB: auxIdx, a: paiN, b: auxNode });
        auxNodesMeta.push({ auxNode: auxNode, auxIdx: auxIdx, paiNode: paiN, paiIdx: paiIdx });
        auxAudit.mantidas.push({
          id: auxNode.id,
          paiId: ax.paiId,
          comodo: paiN.nome || '',
          portasEstimadas: estPortasMax,
          motivo: 'Caixa de teto (' + (paiN.nome || paiN.id) + ') receberia mais de ' + LIMITE_PORTAS_OCTOGONO + ' eletrodutos sem auxiliar.'
        });
      }
    }
    var m = nodes.length;

    var trechosDesenhados = [];
    var obstsCruzamentos = [];

    function registrarTrechos(pts) {
      for (var ti = 1; ti < pts.length; ti++) {
        var p1 = pts[ti - 1], p2 = pts[ti];
        var ehH = Math.abs(p2.y - p1.y) < 0.25;
        var segN = {
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          ehH: ehH,
          minX: Math.min(p1.x, p2.x), maxX: Math.max(p1.x, p2.x),
          minY: Math.min(p1.y, p2.y), maxY: Math.max(p1.y, p2.y)
        };
        for (var tj = 0; tj < trechosDesenhados.length; tj++) {
          var sPrev = trechosDesenhados[tj];
          if (ehH && !sPrev.ehH) {
            if (sPrev.x1 > segN.minX + 1.5 && sPrev.x1 < segN.maxX - 1.5 && segN.y1 > sPrev.minY + 1.5 && segN.y1 < sPrev.maxY - 1.5) {
              obstsCruzamentos.push({ x1: sPrev.x1 - 11, y1: segN.y1 - 11, x2: sPrev.x1 + 11, y2: segN.y1 + 11 });
            }
          } else if (!ehH && sPrev.ehH) {
            if (segN.x1 > sPrev.minX + 1.5 && segN.x1 < sPrev.maxX - 1.5 && sPrev.y1 > segN.minY + 1.5 && sPrev.y1 < segN.maxY - 1.5) {
              obstsCruzamentos.push({ x1: segN.x1 - 11, y1: sPrev.y1 - 11, x2: segN.x1 + 11, y2: sPrev.y1 + 11 });
            }
          }
        }
        trechosDesenhados.push(segN);
      }
    }

    function avaliarCaminho(rawPts, a, b, obsts, boundsComodo) {
      var cheio = simplificarOrtogonal(rawPts);
      var compCheio = medirComprimentoCaminhoPx(cheio);
      var rec = recortarExtremosCirculo(cheio, a, a.raio || 0, b, b.raio || 0);
      var curvas = Math.max(0, rec.length - 2);
      var colisoes = 0;
      var penSobrep = 0;
      var colineares = 0;
      var cruzamentos = 0;
      var foraComodo = 0;
      var mgB = 12;
      for (var si = 1; si < rec.length; si++) {
        var x1 = rec[si - 1].x, y1 = rec[si - 1].y;
        var x2 = rec[si].x, y2 = rec[si].y;
        if (boundsComodo) {
          var minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
          var minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
          if (minX < boundsComodo.x1 - mgB || maxX > boundsComodo.x2 + mgB ||
              minY < boundsComodo.y1 - mgB || maxY > boundsComodo.y2 + mgB) {
            foraComodo++;
          }
        }
        for (var oi = 0; oi < obsts.length; oi++) {
          var ob = obsts[oi];
          if (segInterceptaCaixa(x1, y1, x2, y2, ob.x1, ob.y1, ob.x2, ob.y2)) {
            colisoes++;
            var ox = Math.max(0, Math.min(Math.max(x1, x2), ob.x2) - Math.max(Math.min(x1, x2), ob.x1));
            var oy = Math.max(0, Math.min(Math.max(y1, y2), ob.y2) - Math.max(Math.min(y1, y2), ob.y1));
            penSobrep += ox + oy + 10;
          }
        }
        var inter = avaliarInteracaoTrechos(x1, y1, x2, y2, trechosDesenhados);
        colineares += inter.colinear;
        cruzamentos += inter.cruz;
      }
      var custo = foraComodo * 25000 + colisoes * 12000 + colineares * 20000 + cruzamentos * 120 + penSobrep * 50 + curvas * 36 + compCheio;
      return { pts: rec, comp: compCheio, colisoes: colisoes, colineares: colineares, curvas: curvas, custo: custo };
    }

    function buscarMelhorRotaOrtogonal(a, b, obsts, offsLista, margemLocal, boundsComodo) {
      var cands = [
        [a, { x: b.x, y: a.y }, b],
        [a, { x: a.x, y: b.y }, b]
      ];
      var melhor = null;
      for (var c0 = 0; c0 < cands.length; c0++) {
        var av0 = avaliarCaminho(cands[c0], a, b, obsts, boundsComodo);
        if (!melhor || av0.custo < melhor.custo) melhor = av0;
      }
      if (melhor && (melhor.colisoes > 0 || melhor.colineares > 0)) {
        var offs = offsLista || [-5, 5, -9, 9];
        var maxOffA = Math.max(0, (a.raio || 0) - 2);
        var maxOffB = Math.max(0, (b.raio || 0) - 2);
        for (var fi = 0; fi < offs.length; fi++) {
          var df = offs[fi];
          if (Math.abs(df) <= maxOffA) {
            var aOffY = { x: a.x, y: a.y + df };
            var aOffX = { x: a.x + df, y: a.y };
            var avOy = avaliarCaminho([aOffY, { x: b.x, y: aOffY.y }, b], a, b, obsts, boundsComodo);
            if (avOy.custo < melhor.custo) melhor = avOy;
            var avOx = avaliarCaminho([aOffX, { x: aOffX.x, y: b.y }, b], a, b, obsts, boundsComodo);
            if (avOx.custo < melhor.custo) melhor = avOx;
            var zFrs = [0.35, 0.5, 0.65];
            for (var zf = 0; zf < zFrs.length; zf++) {
              var zX = a.x + (b.x - a.x) * zFrs[zf], zY = a.y + (b.y - a.y) * zFrs[zf];
              var avZy = avaliarCaminho([aOffY, { x: zX, y: aOffY.y }, { x: zX, y: b.y }, b], a, b, obsts, boundsComodo);
              if (avZy.custo < melhor.custo) melhor = avZy;
              var avZx = avaliarCaminho([aOffX, { x: aOffX.x, y: zY }, { x: b.x, y: zY }, b], a, b, obsts, boundsComodo);
              if (avZx.custo < melhor.custo) melhor = avZx;
            }
          } else {
            var sgnDf = df >= 0 ? 1 : -1;
            var dfAUniq = sgnDf * Math.min(maxOffA, Math.max(1.5, Math.abs(df) * 0.25));
            var dfBUniq = sgnDf * Math.min(maxOffB, Math.max(1.5, Math.abs(df) * 0.25));
            var aInX = { x: a.x + dfAUniq, y: a.y };
            var aInY = { x: a.x, y: a.y + dfAUniq };
            var bInX = { x: b.x + dfBUniq, y: b.y };
            var bInY = { x: b.x, y: b.y + dfBUniq };
            var laneX = a.x + df;
            var laneY = a.y + df;
            var avLx = avaliarCaminho([aInY, { x: laneX, y: aInY.y }, { x: laneX, y: bInY.y }, bInY], a, b, obsts, boundsComodo);
            if (avLx.custo < melhor.custo) melhor = avLx;
            var avLy = avaliarCaminho([aInX, { x: aInX.x, y: laneY }, { x: bInX.x, y: laneY }, bInX], a, b, obsts, boundsComodo);
            if (avLy.custo < melhor.custo) melhor = avLy;
          }
          if (Math.abs(df) <= maxOffB) {
            var bOffY = { x: b.x, y: b.y + df };
            var bOffX = { x: b.x + df, y: b.y };
            var avBy = avaliarCaminho([a, { x: a.x, y: bOffY.y }, bOffY], a, b, obsts, boundsComodo);
            if (avBy.custo < melhor.custo) melhor = avBy;
            var avBx = avaliarCaminho([a, { x: bOffX.x, y: a.y }, bOffX], a, b, obsts, boundsComodo);
            if (avBx.custo < melhor.custo) melhor = avBx;
          }
        }
        var ml = margemLocal || 42;
        var minBx = Math.min(a.x, b.x) - ml, maxBx = Math.max(a.x, b.x) + ml;
        var minBy = Math.min(a.y, b.y) - ml, maxBy = Math.max(a.y, b.y) + ml;
        var xs = [a.x + (b.x - a.x) * 0.25, (a.x + b.x) * 0.5, a.x + (b.x - a.x) * 0.75];
        var ys = [a.y + (b.y - a.y) * 0.25, (a.y + b.y) * 0.5, a.y + (b.y - a.y) * 0.75];
        for (var oi = 0; oi < obsts.length; oi++) {
          var ob = obsts[oi];
          if (ob.x1 - 6 >= minBx && ob.x1 - 6 <= maxBx) xs.push(ob.x1 - 6);
          if (ob.x2 + 6 >= minBx && ob.x2 + 6 <= maxBx) xs.push(ob.x2 + 6);
          if (ob.y1 - 6 >= minBy && ob.y1 - 6 <= maxBy) ys.push(ob.y1 - 6);
          if (ob.y2 + 6 >= minBy && ob.y2 + 6 <= maxBy) ys.push(ob.y2 + 6);
        }
        for (var xi = 0; xi < xs.length; xi++) {
          var mx = xs[xi];
          var avX = avaliarCaminho([a, { x: mx, y: a.y }, { x: mx, y: b.y }, b], a, b, obsts, boundsComodo);
          if (avX.custo < melhor.custo) melhor = avX;
        }
        for (var yi = 0; yi < ys.length; yi++) {
          var my = ys[yi];
          var avY = avaliarCaminho([a, { x: a.x, y: my }, { x: b.x, y: my }, b], a, b, obsts, boundsComodo);
          if (avY.custo < melhor.custo) melhor = avY;
        }
      }
      return melhor;
    }

    // Mapeia derivações -> caixa octogonal e subárvores
    function escolherCaixaOrigem(dev) {
      if (dev.tipo === 'int' && dev.cmd) {
        var cmds = String(dev.cmd).toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        // Prioridade 1 (Parte 6E): caixa do próprio cômodo com o mesmo comando
        if (dev.origIdx !== undefined && dev.origIdx >= 0) {
          for (var iOwn = 0; iOwn < luminarias.length; iOwn++) {
            var lOwn = luminarias[iOwn];
            if (lOwn.ehAuxiliar) continue;
            var lcOwn = String(lOwn.cmd || '').toLowerCase().trim();
            if (lOwn.origIdx === dev.origIdx && lcOwn && cmds.indexOf(lcOwn) >= 0) {
              return lOwn;
            }
          }
        }
        var melhorCmd = null, distCmd = Infinity;
        for (var i0 = 0; i0 < luminarias.length; i0++) {
          var l0 = luminarias[i0];
          var lc = String(l0.cmd || '').toLowerCase().trim();
          if (lc && cmds.indexOf(lc) >= 0) {
            var d0 = Math.abs(l0.x - dev.x) + Math.abs(l0.y - dev.y) - (l0.origIdx === dev.origIdx ? 40 : 0);
            if (d0 < distCmd) { distCmd = d0; melhorCmd = l0; }
          }
        }
        if (melhorCmd) return melhorCmd;
      }
      if (dev.origIdx !== undefined && dev.origIdx >= 0) {
        for (var i1 = 0; i1 < luminarias.length; i1++) {
          if (luminarias[i1].origIdx === dev.origIdx) return luminarias[i1];
        }
      }
      var bestL = luminarias[0], bestDL = Infinity;
      for (var i2 = 0; i2 < luminarias.length; i2++) {
        var l2 = luminarias[i2];
        var d2 = Math.abs(l2.x - dev.x) + Math.abs(l2.y - dev.y);
        if (d2 < bestDL) { bestDL = d2; bestL = l2; }
      }
      return bestL;
    }

    var devsPorNo = [];
    var filhosNo = [];
    for (var ni0 = 0; ni0 < m; ni0++) {
      devsPorNo.push([]);
      filhosNo.push([]);
    }
    arestas.forEach(function (ar) { filhosNo[ar.idxA].push(ar.idxB); });

    var lumIdxMap = Object.create(null);
    for (var liM = 0; liM < luminarias.length; liM++) {
      lumIdxMap[luminarias[liM].id] = liM + 1;
    }

    var derivacoesMapeadas = [];
    derivacoes.forEach(function (dev) {
      var lumO = escolherCaixaOrigem(dev);
      if (!lumO) return;
      var nIdx = lumIdxMap[lumO.id];
      if (nIdx >= 1 && nIdx < m) devsPorNo[nIdx].push(dev);
      derivacoesMapeadas.push({ dev: dev, lum: lumO });
    });

    // Fase 4B: redistribui ramais (derivações e, se necessário, sub-troncos) entre caixa estourada e sua caixa auxiliar
    if (auxNodesMeta.length) {
      var contarCircsSubarvore = function (nIdx) {
        var setC = Object.create(null);
        var dfsC = function (u) {
          var lumU = nodes[u];
          if (lumU && !lumU.ehQdc && !lumU.ehAuxiliar) setC[normalizarTagCirc(lumU.circ || tag)] = true;
          var dU = devsPorNo[u] || [];
          for (var i = 0; i < dU.length; i++) setC[normalizarTagCirc(dU[i].tag || tag)] = true;
          var fs = filhosNo[u] || [];
          for (var j = 0; j < fs.length; j++) dfsC(fs[j]);
        };
        dfsC(nIdx);
        return Object.keys(setC).length;
      };
      var estimarPortasNo = function (nIdx) {
        // Troncos de entrada (divididos em até 3 circuitos/eletroduto) + troncos de saída para filhos + ramais locais
        var nEnt = Math.max(1, Math.ceil(contarCircsSubarvore(nIdx) / 3));
        var nSaidaFilhos = 0;
        var fs = filhosNo[nIdx] || [];
        for (var fi = 0; fi < fs.length; fi++) {
          var cFilho = contarCircsSubarvore(fs[fi]);
          if (cFilho > 0) nSaidaFilhos += Math.max(1, Math.ceil(cFilho / 3));
        }
        var devsN = devsPorNo[nIdx] || [];
        var paredesVistas = Object.create(null);
        var nRamais = 0;
        for (var di = 0; di < devsN.length; di++) {
          var dv = devsN[di];
          var kP = dv.parede ? (dv.parede + '|' + (dv.tag || '')) : ('solo_' + di);
          if (!paredesVistas[kP]) { paredesVistas[kP] = true; nRamais++; }
        }
        return nEnt + nSaidaFilhos + nRamais;
      };

      auxNodesMeta.forEach(function (am) {
        var paiIdx = am.paiIdx;
        var auxIdx = am.auxIdx;
        var paiNode = am.paiNode;
        var auxNode = am.auxNode;

        // 1) Move derivações (TUG/TUE/INT) do pai para a auxiliar (mais próximas da auxiliar primeiro),
        // agrupando por parede+circuito para liberar portas inteiras no pai
        var candsDev = derivacoesMapeadas.filter(function (dm) { return dm.lum.id === paiNode.id; });
        candsDev.sort(function (a, b) {
          var da = Math.hypot(a.dev.x - auxNode.x, a.dev.y - auxNode.y);
          var db = Math.hypot(b.dev.x - auxNode.x, b.dev.y - auxNode.y);
          return da - db;
        });

        for (var ci = 0; ci < candsDev.length; ci++) {
          if (estimarPortasNo(paiIdx) <= 7) break;
          if (estimarPortasNo(auxIdx) >= 7) break;
          var alvo = candsDev[ci];
          alvo.lum = auxNode;
          var arrPai = devsPorNo[paiIdx];
          var idxRem = arrPai.indexOf(alvo.dev);
          if (idxRem >= 0) arrPai.splice(idxRem, 1);
          devsPorNo[auxIdx].push(alvo.dev);
        }

        // 2) Se pai ainda estourar (> 8), reparenta sub-tronco(s) de cômodos filhos mais próximos da auxiliar
        if (estimarPortasNo(paiIdx) > 8 && estimarPortasNo(auxIdx) < 7) {
          var arestasFilhas = arestas.filter(function (ar) {
            return ar.idxA === paiIdx && ar.idxB !== auxIdx && !ar.b.ehAuxiliar;
          });
          arestasFilhas.sort(function (a, b) {
            var da = Math.hypot(a.b.x - auxNode.x, a.b.y - auxNode.y);
            var db = Math.hypot(b.b.x - auxNode.x, b.b.y - auxNode.y);
            return da - db;
          });
          for (var af = 0; af < arestasFilhas.length; af++) {
            if (estimarPortasNo(paiIdx) <= 8) break;
            if (estimarPortasNo(auxIdx) >= 7) break;
            var arM = arestasFilhas[af];
            arM.idxA = auxIdx;
            arM.a = auxNode;
            var fpIdx = filhosNo[paiIdx].indexOf(arM.idxB);
            if (fpIdx >= 0) filhosNo[paiIdx].splice(fpIdx, 1);
            filhosNo[auxIdx].push(arM.idxB);
          }
        }
      });
    }

    function coletarDevsSubarvore(nodeIdx, acc) {
      var loc = devsPorNo[nodeIdx] || [];
      for (var k = 0; k < loc.length; k++) acc.push(loc[k]);
      var fs = filhosNo[nodeIdx] || [];
      for (var f = 0; f < fs.length; f++) coletarDevsSubarvore(fs[f], acc);
      return acc;
    }

    function numCircTag(t) {
      var mt = String(t || '').match(/\d+/);
      return mt ? mt[0] : '1';
    }

    function normalizarTagCirc(cTag) {
      var raw = String(cTag || tag).trim().toUpperCase();
      return /^\d+$/.test(raw) ? ('C' + raw) : (raw || tag);
    }

    var profNo = Object.create(null);
    (function calcularProf(nIdx, p) {
      profNo[nIdx] = p;
      var fs = filhosNo[nIdx] || [];
      for (var f = 0; f < fs.length; f++) calcularProf(fs[f], p + 1);
    })(0, 0);

    var paresParalelo = Object.create(null);
    (function mapearParalelos() {
      var porChave = Object.create(null);
      for (var i = 0; i < derivacoesMapeadas.length; i++) {
        var dm = derivacoesMapeadas[i];
        if (!dm || !dm.dev || dm.dev.tipo !== 'int' || dm.dev.intTipo !== 'threeway') continue;
        var lt = String(dm.dev.cmd || 'a').toLowerCase().split(',')[0].trim() || 'a';
        var cTagP = normalizarTagCirc(dm.dev.tag || dm.dev.circ || tag);
        var chaveP = cTagP + '|' + lt;
        if (!porChave[chaveP]) porChave[chaveP] = [];
        porChave[chaveP].push(dm);
      }
      Object.keys(porChave).forEach(function (chaveP) {
        var lista = porChave[chaveP];
        var sep = chaveP.indexOf('|');
        var cTagP = sep >= 0 ? chaveP.slice(0, sep) : tag;
        var lt = sep >= 0 ? chaveP.slice(sep + 1) : chaveP;
        lista.sort(function (a, b) {
          var pa = profNo[lumIdxMap[a.lum.id]];
          var pb = profNo[lumIdxMap[b.lum.id]];
          if (pa !== pb) return (pa || 0) - (pb || 0);
          var da = Math.abs(a.dev.x - qdc.x) + Math.abs(a.dev.y - qdc.y);
          var db = Math.abs(b.dev.x - qdc.x) + Math.abs(b.dev.y - qdc.y);
          return da - db;
        });
        for (var k = 0; k < lista.length; k++) {
          lista[k].dev._cmdParalelo = lt;
          lista[k].dev._circParalelo = cTagP;
          lista[k].dev._papelParalelo = (k === 0) ? 'primeiro' : 'segundo';
        }
        paresParalelo[chaveP] = { circ: cTagP, letra: lt, sw1: lista[0], sw2: lista[1] || null, todos: lista };
      });
    })();

    function coletarNosSubarvore(nodeIdx, accSet) {
      accSet[nodeIdx] = true;
      var fs = filhosNo[nodeIdx] || [];
      for (var f = 0; f < fs.length; f++) coletarNosSubarvore(fs[f], accSet);
      return accSet;
    }

    function normalizarLetrasCmd(val) {
      var partes = String(val || '').toLowerCase().split(/[,;\s]+/);
      var out = [];
      var vistos = Object.create(null);
      for (var i = 0; i < partes.length; i++) {
        var lt = partes[i].trim();
        if (lt && !vistos[lt]) {
          vistos[lt] = true;
          out.push(lt);
        }
      }
      return out;
    }

    function retornosCruzandoAresta(childNodeIdx) {
      var subNos = coletarNosSubarvore(childNodeIdx, Object.create(null));
      var rets = [], pars = [];
      var porCirc = Object.create(null);
      var circsIlumSubMap = Object.create(null);
      var circsIlumSub = [];
      var vistosRet = Object.create(null);

      function garantirCircRet(cTag) {
        var k = normalizarTagCirc(cTag);
        if (!porCirc[k]) porCirc[k] = { retornos: [], paralelos: [] };
        return porCirc[k];
      }
      function registrarCircIlumSub(cTag) {
        var k = normalizarTagCirc(cTag);
        if (!circsIlumSubMap[k]) {
          circsIlumSubMap[k] = true;
          circsIlumSub.push(k);
        }
      }

      for (var jl = 0; jl < luminarias.length; jl++) {
        if (subNos[jl + 1]) registrarCircIlumSub(luminarias[jl].circ || luminarias[jl].tag || tag);
      }
      for (var di = 0; di < derivacoesMapeadas.length; di++) {
        var dmSub = derivacoesMapeadas[di];
        if (!dmSub || !dmSub.dev || dmSub.dev.tipo !== 'int') continue;
        if (subNos[lumIdxMap[dmSub.lum.id]]) registrarCircIlumSub(dmSub.dev.tag || dmSub.dev.circ || tag);
      }

      for (var i = 0; i < derivacoesMapeadas.length; i++) {
        var dm = derivacoesMapeadas[i];
        if (!dm || !dm.dev || dm.dev.tipo !== 'int' || !dm.dev.cmd) continue;
        if (dm.dev.intTipo === 'threeway' || dm.dev.intTipo === 'fourway') continue;
        var nInt = lumIdxMap[dm.lum.id];
        var intNoSub = !!subNos[nInt];
        var circInt = normalizarTagCirc(dm.dev.tag || dm.dev.circ || tag);
        var letras = normalizarLetrasCmd(dm.dev.cmd);
        for (var li = 0; li < letras.length; li++) {
          var lt = letras[li];
          var chaveRet = circInt + '|' + lt;
          if (vistosRet[chaveRet]) continue;
          for (var j = 0; j < luminarias.length; j++) {
            var lum = luminarias[j];
            if (String(lum.cmd || '').toLowerCase().trim() !== lt) continue;
            if (normalizarTagCirc(lum.circ || lum.tag || tag) !== circInt) continue;
            if (!!subNos[j + 1] !== intNoSub) {
              vistosRet[chaveRet] = true;
              rets.push(lt);
              garantirCircRet(circInt).retornos.push(lt);
              break;
            }
          }
        }
      }

      Object.keys(paresParalelo).forEach(function (chaveP) {
        var par = paresParalelo[chaveP];
        if (!par || !par.sw1) return;
        var ltP = par.letra;
        var circP = par.circ || tag;
        var chaveRetP = circP + '|' + ltP;
        var n1 = lumIdxMap[par.sw1.lum.id];
        if (par.sw2) {
          var n2 = lumIdxMap[par.sw2.lum.id];
          if (!!subNos[n1] !== !!subNos[n2]) {
            pars.push(ltP, ltP);
            garantirCircRet(circP).paralelos.push(ltP, ltP);
          }
          if (!vistosRet[chaveRetP]) {
            for (var j2 = 0; j2 < luminarias.length; j2++) {
              var lum2 = luminarias[j2];
              if (String(lum2.cmd || '').toLowerCase().trim() !== ltP) continue;
              if (normalizarTagCirc(lum2.circ || lum2.tag || tag) !== circP) continue;
              if (!!subNos[j2 + 1] !== !!subNos[n2]) {
                vistosRet[chaveRetP] = true;
                rets.push(ltP);
                garantirCircRet(circP).retornos.push(ltP);
                break;
              }
            }
          }
        } else if (!vistosRet[chaveRetP]) {
          for (var j3 = 0; j3 < luminarias.length; j3++) {
            var lum3 = luminarias[j3];
            if (String(lum3.cmd || '').toLowerCase().trim() !== ltP) continue;
            if (normalizarTagCirc(lum3.circ || lum3.tag || tag) !== circP) continue;
            if (!!subNos[j3 + 1] !== !!subNos[n1]) {
              vistosRet[chaveRetP] = true;
              rets.push(ltP);
              garantirCircRet(circP).retornos.push(ltP);
              break;
            }
          }
        }
      });

      return { retornos: rets, paralelos: pars, porCirc: porCirc, circsIlumSub: circsIlumSub };
    }

    function montarCondutoresLista(devsLista, incluirIlumTronco, extras) {
      var mapa = Object.create(null);
      var ordem = [];
      function garantir(cTag, cCor) {
        var rawK = String(cTag || tag).trim().toUpperCase();
        var k = /^\d+$/.test(rawK) ? ('C' + rawK) : (rawK || tag);
        if (!mapa[k]) {
          var caboDef = (k === tagNormPad || numCircTag(k) === '1') ? 1.5 : 2.5;
          mapa[k] = {
            tag: k,
            num: numCircTag(k),
            cor: corCircuitoConduite(k) || cCor || cor,
            cabo: (mapaCabos && mapaCabos[k]) ? mapaCabos[k] : caboDef,
            fases: 0,
            neutro: 0,
            terra: 0,
            paralelos: [],
            retornos: [],
            retSimplesVistos: Object.create(null)
          };
          ordem.push(k);
        }
        return mapa[k];
      }

      if (incluirIlumTronco) {
        var circsIlumLista = (extras && Array.isArray(extras.circsIlumSub) && extras.circsIlumSub.length)
          ? extras.circsIlumSub
          : [tag];
        for (var ciL = 0; ciL < circsIlumLista.length; ciL++) {
          var cTagIl = circsIlumLista[ciL];
          var cIl = garantir(cTagIl, corCircuitoConduite(cTagIl) || cor);
          var condIl = condutoresCircuito(cTagIl);
          cIl.fases = Math.max(cIl.fases, condIl.fases);
          cIl.neutro = Math.max(cIl.neutro, condIl.neutro);
          cIl.terra = Math.max(cIl.terra, 1);
        }

        if (extras && extras.porCirc && typeof extras.porCirc === 'object') {
          Object.keys(extras.porCirc).forEach(function (cTagR) {
            var infoR = extras.porCirc[cTagR];
            if (!infoR) return;
            var cAlvo = garantir(cTagR, corCircuitoConduite(cTagR) || cor);
            var parsC = Array.isArray(infoR.paralelos) ? infoR.paralelos : [];
            var retsC = Array.isArray(infoR.retornos) ? infoR.retornos : [];
            for (var pxc = 0; pxc < parsC.length; pxc++) {
              var plc = String(parsC[pxc] || '').trim().toLowerCase();
              if (plc) cAlvo.paralelos.push(plc);
            }
            for (var rxc = 0; rxc < retsC.length; rxc++) {
              var rListC = normalizarLetrasCmd(retsC[rxc]);
              for (var rxci = 0; rxci < rListC.length; rxci++) {
                var rlc = rListC[rxci];
                if (!cAlvo.retSimplesVistos[rlc]) {
                  cAlvo.retSimplesVistos[rlc] = true;
                  cAlvo.retornos.push(rlc);
                }
              }
            }
          });
        }
      }

      var parRolesNoTrecho = Object.create(null);
      for (var ip = 0; ip < devsLista.length; ip++) {
        var dp = devsLista[ip];
        if (dp && dp.tipo === 'int' && dp.intTipo === 'threeway') {
          var ltP0 = dp._cmdParalelo || (String(dp.cmd || 'a').toLowerCase().split(',')[0].trim() || 'a');
          var cP0 = dp._circParalelo || normalizarTagCirc(dp.tag || dp.circ || tag);
          var chavePar0 = cP0 + '|' + ltP0;
          if (!parRolesNoTrecho[chavePar0]) parRolesNoTrecho[chavePar0] = { primeiro: false, segundo: false, processado: false };
          if (dp._papelParalelo === 'segundo') parRolesNoTrecho[chavePar0].segundo = true;
          else parRolesNoTrecho[chavePar0].primeiro = true;
        }
      }

      for (var i = 0; i < devsLista.length; i++) {
        var d = devsLista[i];
        if (!d) continue;
        if (d.tipo === 'int') {
          var cI = garantir(d.tag || tag, cor);
          var letras = normalizarLetrasCmd(d.cmd);
          if (!letras.length) letras = ['a'];
          if (d.intTipo === 'fourway') {
            cI.paralelos.push(letras[0], letras[0], letras[0], letras[0]);
          } else if (d.intTipo === 'threeway') {
            var ltW = d._cmdParalelo || letras[0].toLowerCase();
            var cW = d._circParalelo || normalizarTagCirc(d.tag || d.circ || tag);
            var rInfo = parRolesNoTrecho[cW + '|' + ltW];
            if (rInfo && !rInfo.processado) {
              rInfo.processado = true;
              if (rInfo.primeiro && rInfo.segundo) {
                cI.fases = Math.max(cI.fases, 1);
                if (!cI.retSimplesVistos[ltW]) { cI.retSimplesVistos[ltW] = true; cI.retornos.push(ltW); }
              } else if (rInfo.primeiro) {
                cI.fases = Math.max(cI.fases, 1);
                cI.paralelos.push(ltW, ltW);
              } else {
                cI.paralelos.push(ltW, ltW);
                if (!cI.retSimplesVistos[ltW]) { cI.retSimplesVistos[ltW] = true; cI.retornos.push(ltW); }
              }
            }
          } else {
            cI.fases = Math.max(cI.fases, 1);
            for (var li = 0; li < letras.length; li++) {
              var lCur = letras[li];
              if (!cI.retSimplesVistos[lCur]) { cI.retSimplesVistos[lCur] = true; cI.retornos.push(lCur); }
            }
          }
        } else {
          var cT = garantir(d.tag || 'C2', d.cor || '#38bdf8');
          var condT = condutoresCircuito(cT.tag);
          cT.fases = Math.max(cT.fases, condT.fases);
          cT.neutro = Math.max(cT.neutro, condT.neutro);
          cT.terra = Math.max(cT.terra, 1);
        }
      }

      ordem.sort(function (a, b) {
        return (parseInt(numCircTag(a), 10) || 999) - (parseInt(numCircTag(b), 10) || 999);
      });
      return ordem.map(function (k) {
        var it = mapa[k];
        return {
          tag: it.tag,
          num: it.num,
          cor: it.cor,
          cabo: it.cabo,
          fases: it.fases,
          neutro: it.neutro,
          terra: it.terra,
          paralelos: it.paralelos.slice(),
          retornos: it.retornos.slice()
        };
      });
    }

    // Alocação de portas octogonais (8 portas; sinaliza empilhamento para alerta)
    var portasUsadas = Object.create(null);
    function ehCaixaOctogonal(node) {
      return !!(node && node.id && (String(node.id).indexOf('LUZ_') === 0 || String(node.id).indexOf('AUX_') === 0 || node.ehAuxiliar));
    }

    function alocarPortaOctogono(node, targetPt) {
      if (!ehCaixaOctogonal(node)) return null;
      if (!portasUsadas[node.id]) portasUsadas[node.id] = [0, 0, 0, 0, 0, 0, 0, 0];
      var usos = portasUsadas[node.id];
      var angAlvo = Math.atan2(targetPt.y - node.y, targetPt.x - node.x);
      var minUso = Infinity;
      for (var i = 0; i < LIMITE_PORTAS_OCTOGONO; i++) {
        if (usos[i] < minUso) minUso = usos[i];
      }
      var bestP = 0, bestDiff = Infinity;
      for (var p = 0; p < LIMITE_PORTAS_OCTOGONO; p++) {
        if (usos[p] !== minUso) continue;
        var diff = Math.abs(Math.atan2(Math.sin(PORTAS_ANG[p] - angAlvo), Math.cos(PORTAS_ANG[p] - angAlvo)));
        if (diff < bestDiff) {
          bestDiff = diff;
          bestP = p;
        }
      }
      var empilhada = usos[bestP] >= 1;
      usos[bestP]++;
      var r = node.raio || 16.5;
      var ca = Math.cos(PORTAS_ANG[bestP]), sa = Math.sin(PORTAS_ANG[bestP]);
      var px = node.x + ca * r;
      var py = node.y + sa * r;
      var sx = px, sy = py;
      var stubLen = 6;
      if (bestP === 0) sx = px + stubLen;
      else if (bestP === 4) sx = px - stubLen;
      else if (bestP === 2) sy = py + stubLen;
      else if (bestP === 6) sy = py - stubLen;
      else {
        if (Math.abs(targetPt.x - px) >= Math.abs(targetPt.y - py)) {
          sx = px + (ca >= 0 ? stubLen : -stubLen);
        } else {
          sy = py + (sa >= 0 ? stubLen : -stubLen);
        }
      }
      return { caixaId: node.id, portIdx: bestP, empilhada: empilhada, px: px, py: py, sx: sx, sy: sy, ca: ca, sa: sa, r: r };
    }

    function rotearEntrePortas(a, b, pA, pB, obstsBase, offsLista, margemLocal, boundsComodo) {
      var obstsR = obstsBase.slice();
      if (pA) {
        var rAi = Math.max(4, (a.raio || 16.5) - 2.5);
        obstsR.push({ x1: a.x - rAi, y1: a.y - rAi, x2: a.x + rAi, y2: a.y + rAi });
      }
      if (pB) {
        var rBi = Math.max(4, (b.raio || 16.5) - 2.5);
        obstsR.push({ x1: b.x - rBi, y1: b.y - rBi, x2: b.x + rBi, y2: b.y + rBi });
      }
      var startN = pA ? { x: pA.sx, y: pA.sy, raio: 0 } : a;
      var endN = pB ? { x: pB.sx, y: pB.sy, raio: 0 } : b;
      var rota = buscarMelhorRotaOrtogonal(startN, endN, obstsR, offsLista, margemLocal, boundsComodo);
      if (!rota || !rota.pts || rota.pts.length < 2) return null;
      var ptsF = rota.pts.slice();
      if (pA) ptsF.unshift({ x: pA.px, y: pA.py });
      if (pB) ptsF.push({ x: pB.px, y: pB.py });
      ptsF = simplificarOrtogonal(ptsF);
      return { pts: ptsF, colisoes: rota.colisoes, colineares: rota.colineares };
    }

    function extrairSegsPolyline(pts) {
      var res = [];
      if (!pts || pts.length < 2) return res;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i];
        var len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
        if (len >= 4) res.push({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, len: len });
      }
      return res;
    }

    function assinaturaCircs(circsLista) {
      if (!Array.isArray(circsLista) || !circsLista.length) return '';
      return circsLista.map(function (c) {
        var pars = Array.isArray(c.paralelos) ? c.paralelos.slice().sort().join(',') : '';
        var rets = Array.isArray(c.retornos) ? c.retornos.slice().sort().join(',') : '';
        return (c.tag || ('C' + c.num)) + ':' + (c.fases || 0) + 'F' + (c.neutro || 0) + 'N' + (c.terra || 0) + 'T' +
          (pars ? ('P' + pars) : '') + (rets ? ('R' + rets) : '');
      }).join('|');
    }

    function refNo(n) {
      if (!n) return { id: '', tipo: '', label: '' };
      if (n.ehQdc || n.id === 'QDC') return { id: 'QDC', tipo: 'qdc', label: 'QDC' };
      if (ehCaixaOctogonal(n)) return { id: n.id, tipo: 'octogonal', label: n.id + (n.nome ? (' (' + n.nome + ')') : '') };
      return { id: n.id || '', tipo: n.tipo || 'ponto', label: (n.id || '') + (n.tag ? (' [' + n.tag + ']') : '') };
    }

    var trechos = [];
    var corridas = [];
    var arestasSalvas = [];

    // 2) Rede principal de teto: QDC <-> Caixas octogonais
    arestas.forEach(function (ar) {
      var a = ar.a, b = ar.b;
      var obsts = textosComodos.slice();
      if (qdcBadgeCaixa) obsts.push(qdcBadgeCaixa);
      for (var ni = 1; ni < m; ni++) {
        if (ni === ar.idxA || ni === ar.idxB) continue;
        var ln = nodes[ni];
        var padL = (ln.raio || 15) + 6;
        obsts.push({ x1: ln.x - padL, y1: ln.y - padL, x2: ln.x + padL, y2: ln.y + padL });
      }
      if (qdcCaixa && ar.idxA !== 0 && ar.idxB !== 0) obsts.push(qdcCaixa);
      for (var dOb = 0; dOb < derivacoes.length; dOb++) {
        var d0Ob = derivacoes[dOb];
        obsts.push({ x1: d0Ob.x - 10, y1: d0Ob.y - 10, x2: d0Ob.x + 10, y2: d0Ob.y + 10 });
        if (d0Ob.rotCaixa) obsts.push(d0Ob.rotCaixa);
      }

      var devsSub = coletarDevsSubarvore(ar.idxB, []);
      var devsSemIntLocal = devsSub.filter(function (d) { return d && d.tipo !== 'int'; });
      var retsCruz = retornosCruzandoAresta(ar.idxB);
      var condInfoTronco = montarCondutoresLista(devsSemIntLocal, true, retsCruz);
      var circsArestaTodos = condInfoTronco.length
        ? condInfoTronco
        : [{ tag: tag, num: numCircTag(tag), cor: corCircuitoConduite(tag), cabo: (mapaCabos && mapaCabos[tag]) || 1.5, fases: 1, neutro: 1, terra: 1, paralelos: [], retornos: [] }];
      var circsArestaVis = circsArestaTodos.filter(function (cInfo) { return passaFiltroVisao(cInfo.tag || tag); });
      if (!circsArestaVis.length) return;

      var gruposFisicos = dividirCircsEmConduites(circsArestaVis, mapaCabos, tag, BITOLA_CONDUITE_PADRAO);
      if (!gruposFisicos.length) {
        gruposFisicos = [{ circs: circsArestaVis, qtdFios: 0, areaFios: 0, bitola: BITOLA_CONDUITE_PADRAO, pol: '3/4"', areaInt: 268.8 }];
      }

      var offsTronco = [-7, 7, -14, 14, -21, 21, -28, 28, -35, 35];
      var ehSaidaQdcAr = (ar.idxA === 0);
      var primeiraRotaAresta = null;

      for (var gf = 0; gf < gruposFisicos.length; gf++) {
        var grF = gruposFisicos[gf];
        var circsGr = (grF.circs || []).filter(Boolean);
        if (!circsGr.length) continue;

        var pA = alocarPortaOctogono(a, b);
        var pB = alocarPortaOctogono(b, a);
        var rotaGr = rotearEntrePortas(a, b, pA, pB, obsts, offsTronco, 64);
        if (!rotaGr || !rotaGr.pts || rotaGr.pts.length < 2) continue;
        if (!primeiraRotaAresta) primeiraRotaAresta = rotaGr;

        var ptsGr = rotaGr.pts;
        if (!pA) ptsGr = recortarExtremosCirculo(ptsGr, a, a.raio || 0, null, 0);
        if (!pB) ptsGr = recortarExtremosCirculo(ptsGr, null, 0, b, b.raio || 0);
        if (!ptsGr || ptsGr.length < 2) ptsGr = rotaGr.pts;

        registrarTrechos(ptsGr);

        // Medição oficial única: comprimento exato do caminho final recortado
        var compPxFinal = medirComprimentoCaminhoPx(ptsGr);
        var compMFinal = +(compPxFinal / escala).toFixed(2);
        var dimRealGr = escolherBitolaEletroduto(circsGr, mapaCabos, tag);
        var bitG = dimRealGr.dn;
        var polG = dimRealGr.pol;
        var ocupPctGr = dimRealGr.ocupPct;

        var segsGr = extrairSegsPolyline(ptsGr);
        var corridaId = null;
        if (segsGr.length) {
          corridaId = 'COR_' + corridas.length;
          corridas.push({
            id: corridaId,
            sig: assinaturaCircs(circsGr),
            condutores: circsGr,
            segs: segsGr,
            prio: ehSaidaQdcAr ? 1 : 2
          });
        }

        trechos.push({
          id: 'TR_' + trechos.length,
          origem: refNo(a),
          destino: refNo(b),
          zona: 'teto',
          ehSaidaQdc: ehSaidaQdcAr,
          ehEntreTomadas: false,
          caminho: ptsGr.map(function (pt) { return { x: r1(pt.x), y: r1(pt.y) }; }),
          dn: bitG,
          pol: polG,
          circuitos: circsGr.map(function (c) { return c.tag; }),
          tagGrupo: (circsGr[0] && circsGr[0].tag) || tag,
          condutores: circsGr,
          qtdFios: dimRealGr.qtdFios,
          areaFiosMm2: dimRealGr.areaFiosMm2,
          areaIntMm2: dimRealGr.areaIntMm2,
          ocupPct: ocupPctGr,
          limiteOcupPct: dimRealGr.limiteOcupPct,
          portaSaida: pA ? { caixaId: pA.caixaId, porta: pA.portIdx, empilhada: pA.empilhada } : null,
          portaChegada: pB ? { caixaId: pB.caixaId, porta: pB.portIdx, empilhada: pB.empilhada } : null,
          comprimentoPx: +compPxFinal.toFixed(1),
          comprimentoM: compMFinal,
          corridaId: corridaId
        });
      }

      if (primeiraRotaAresta) {
        arestasSalvas.push({ de: ar.idxA, para: ar.idxB, pts: primeiraRotaAresta.pts, bitola: BITOLA_CONDUITE_PADRAO });
      }
    });

    // 3) Derivações a partir das caixas octogonais para interruptores, TUGs e TUEs
    function obstaculosParaDeriv(lumOrig, devA, devB) {
      var obstsDev = textosComodos.concat(aberturas);
      if (qdcCaixa) obstsDev.push(qdcCaixa);
      for (var li = 0; li < luminarias.length; li++) {
        var lm = luminarias[li];
        if (lm === lumOrig) continue;
        var padLm = (lm.raio || 15) + 5;
        obstsDev.push({ x1: lm.x - padLm, y1: lm.y - padLm, x2: lm.x + padLm, y2: lm.y + padLm });
      }
      for (var di = 0; di < derivacoes.length; di++) {
        var dv = derivacoes[di];
        if (!dv || dv === devA || dv === devB) continue;
        obstsDev.push({ x1: dv.x - 9, y1: dv.y - 9, x2: dv.x + 9, y2: dv.y + 9 });
        if (dv.rotCaixa) obstsDev.push(dv.rotCaixa);
      }
      return obstsDev;
    }

    function trechoParedeLivre(p1, p2, ignorarTexto) {
      for (var ai = 0; ai < aberturas.length; ai++) {
        var ab = aberturas[ai];
        if (segInterceptaCaixa(p1.x, p1.y, p2.x, p2.y, ab.x1, ab.y1, ab.x2, ab.y2)) return false;
      }
      if (!ignorarTexto) {
        for (var ti = 0; ti < textosComodos.length; ti++) {
          var tc = textosComodos[ti];
          if (segInterceptaCaixa(p1.x, p1.y, p2.x, p2.y, tc.x1, tc.y1, tc.x2, tc.y2)) return false;
        }
      }
      return true;
    }

    function registrarTrechoDeriv(origNode, destDev, obstsDev, mostrarDotOrigem, devsAlimentados, corrAlvo) {
      var tagD = destDev.tag || tag;
      var listaAlim = Array.isArray(devsAlimentados) && devsAlimentados.length ? devsAlimentados : [destDev];
      var condInfoD = montarCondutoresLista(listaAlim, false).filter(function (cD) { return cD && passaFiltroVisao(cD.tag); });
      // Parte 6E: só oculta o trecho se NENHUM circuito alimentado por ele pertence à camada visível
      // (evita interruptor órfão na camada/folha de Iluminação quando compartilha parede com TUG)
      if (!condInfoD.length) return null;
      var ehEntreCaixasParede = !mostrarDotOrigem &&
        (origNode && (origNode.tipo === 'tug' || origNode.tipo === 'tue' || origNode.tipo === 'int')) &&
        (destDev && (destDev.tipo === 'tug' || destDev.tipo === 'tue' || destDev.tipo === 'int'));

      var dimD = dimensionarEletrodutoTrecho(condInfoD, mapaCabos, tag);
      var boundsLocal = (origNode && destDev &&
        origNode.origIdx !== undefined && origNode.origIdx >= 0 &&
        origNode.origIdx === destDev.origIdx &&
        salaBoundsPorOrig[origNode.origIdx]) ? salaBoundsPorOrig[origNode.origIdx] : null;

      var pADev = alocarPortaOctogono(origNode, destDev);
      var melhorR = pADev
        ? rotearEntrePortas(origNode, destDev, pADev, null, obstsDev, [-4, 4, -7, 7, -11, 11, -15, 15, -21, 21], ehEntreCaixasParede ? 40 : 52, boundsLocal)
        : buscarMelhorRotaOrtogonal(origNode, destDev, obstsDev, [-4, 4, -7, 7, -11, 11, -15, 15, -21, 21], ehEntreCaixasParede ? 40 : 52, boundsLocal);

      // Parte 6E: fallback geométrico garantido — nenhum ponto fica órfão sem eletroduto
      if (!melhorR || !melhorR.pts || melhorR.pts.length < 2) {
        var ptO = pADev ? { x: pADev.px, y: pADev.py } : { x: origNode.x, y: origNode.y };
        var ptD = { x: destDev.x, y: destDev.y };
        melhorR = { pts: simplificarOrtogonal([ptO, { x: ptD.x, y: ptO.y }, ptD]) };
        if (melhorR.pts.length < 2) melhorR.pts = [ptO, ptD];
      }

      if (melhorR && melhorR.pts && melhorR.pts.length >= 2) {
        registrarTrechos(melhorR.pts);
        var compPxD = medirComprimentoCaminhoPx(melhorR.pts);
        var compMD = +(compPxD / escala).toFixed(2);
        var dimRealD = escolherBitolaEletroduto(condInfoD, mapaCabos, tag);
        var segsD = extrairSegsPolyline(melhorR.pts);
        var sigD = assinaturaCircs(condInfoD);
        var corrUsada = null;

        if (corrAlvo && corrAlvo.sig === sigD) {
          for (var sd = 0; sd < segsD.length; sd++) corrAlvo.segs.push(segsD[sd]);
          corrUsada = corrAlvo;
        } else if (condInfoD.length) {
          corrUsada = {
            id: 'COR_' + corridas.length,
            sig: sigD,
            condutores: condInfoD,
            segs: segsD,
            prio: ehEntreCaixasParede ? 3 : 2
          };
          corridas.push(corrUsada);
        }

        trechos.push({
          id: 'TR_' + trechos.length,
          origem: refNo(origNode),
          destino: refNo(destDev),
          zona: ehEntreCaixasParede ? 'parede' : 'teto',
          ehSaidaQdc: false,
          ehEntreTomadas: ehEntreCaixasParede,
          ehTue: destDev.tipo === 'tue',
          mostrarDotOrigem: !!mostrarDotOrigem,
          caminho: melhorR.pts.map(function (pt) { return { x: r1(pt.x), y: r1(pt.y) }; }),
          dn: dimRealD.dn,
          pol: dimRealD.pol,
          circuitos: condInfoD.map(function (c) { return c.tag; }),
          tagGrupo: tagD,
          condutores: condInfoD,
          qtdFios: dimRealD.qtdFios,
          areaFiosMm2: dimRealD.areaFiosMm2,
          areaIntMm2: dimRealD.areaIntMm2,
          ocupPct: dimRealD.ocupPct,
          limiteOcupPct: dimRealD.limiteOcupPct,
          portaSaida: pADev ? { caixaId: pADev.caixaId, porta: pADev.portIdx, empilhada: pADev.empilhada } : null,
          portaChegada: null,
          comprimentoPx: +compPxD.toFixed(1),
          comprimentoM: compMD,
          corridaId: corrUsada ? corrUsada.id : null
        });

        return corrUsada;
      }
      return corrAlvo || null;
    }

    var gruposParede = Object.create(null);
    var ordemGrupos = [];
    derivacoesMapeadas.forEach(function (itemM, idxD) {
      var dev = itemM.dev;
      var lumOrig = itemM.lum;
      var mesmoComodo = (dev.origIdx !== undefined && dev.origIdx >= 0 && dev.origIdx === lumOrig.origIdx);
      var chave = (mesmoComodo && dev.parede)
        ? (lumOrig.id + '|' + dev.parede)
        : (lumOrig.id + '|solo_' + idxD);
      if (!gruposParede[chave]) {
        gruposParede[chave] = { lum: lumOrig, parede: (mesmoComodo && dev.parede) ? dev.parede : '', itens: [] };
        ordemGrupos.push(chave);
      }
      gruposParede[chave].itens.push(dev);
    });

    // Parte 6H: conta portas de tronco já usadas por cada caixa octogonal antes das derivações
    var portasTroncoPorLum = Object.create(null);
    trechos.forEach(function (trT) {
      if (trT.portaSaida && trT.portaSaida.caixaId) {
        portasTroncoPorLum[trT.portaSaida.caixaId] = (portasTroncoPorLum[trT.portaSaida.caixaId] || 0) + 1;
      }
      if (trT.portaChegada && trT.portaChegada.caixaId) {
        portasTroncoPorLum[trT.portaChegada.caixaId] = (portasTroncoPorLum[trT.portaChegada.caixaId] || 0) + 1;
      }
    });

    function agruparItensParede(itensOrig, parede, ignorarTexto, distMaxM) {
      var itens = itensOrig.slice();
      if (itens.length <= 1 || !parede) return itens.map(function (it) { return [it]; });
      var horizPar = (parede === 'topo' || parede === 'base');
      itens.sort(function (a, b) { return horizPar ? (a.x - b.x) : (a.y - b.y); });
      var clusters = [[itens[0]]];
      var distMaxCompart = escala * (distMaxM || 1.6);
      for (var ci = 1; ci < itens.length; ci++) {
        var prevIt = itens[ci - 1];
        var curIt = itens[ci];
        var curCluster = clusters[clusters.length - 1];
        var mesmoCirc = (prevIt.tag === curIt.tag);
        var livreParede = trechoParedeLivre(prevIt, curIt, !!ignorarTexto);
        var podeCompart = false;
        if (livreParede) {
          if (mesmoCirc) {
            podeCompart = true;
          } else {
            var distPts = Math.hypot(curIt.x - prevIt.x, curIt.y - prevIt.y);
            if (distPts <= distMaxCompart) {
              var candList = curCluster.concat([curIt]);
              var candCond = montarCondutoresLista(candList, false).filter(function (cD) { return cD && passaFiltroVisao(cD.tag); });
              var candDim = dimensionarEletrodutoTrecho(candCond, mapaCabos, tag);
              if (candCond.length <= 3 && candDim && candDim.qtdConduites <= 1 && (candDim.ocupPct || 0) <= 40) {
                podeCompart = true;
              }
            }
          }
        }
        if (podeCompart) curCluster.push(curIt);
        else clusters.push([curIt]);
      }
      return clusters;
    }

    // 1ª passada: calcula clusters padrão por grupo e soma saídas previstas por caixa
    var clustersPorGrupo = Object.create(null);
    var gruposPorLum = Object.create(null);
    var saidasPrevPorLum = Object.create(null);
    ordemGrupos.forEach(function (chaveG) {
      var grp = gruposParede[chaveG];
      var cls = agruparItensParede(grp.itens, grp.parede, false, 1.6);
      clustersPorGrupo[chaveG] = cls;
      var lid = grp.lum.id;
      if (!gruposPorLum[lid]) gruposPorLum[lid] = [];
      gruposPorLum[lid].push(chaveG);
      saidasPrevPorLum[lid] = (saidasPrevPorLum[lid] || 0) + cls.length;
    });

    // Parte 6H: se alguma caixa vai estourar > 8 portas, tenta agrupar melhor na obra ANTES de estourar/pedir AUX:
    // (a) ignora texto do cômodo como obstáculo na parede e amplia distância na mesma parede para 3,5 m;
    // (b) se ainda estourar, interliga clusters em paredes adjacentes pelo canto quando couberem em 1 eletroduto <= 40%.
    Object.keys(gruposPorLum).forEach(function (lid) {
      var totPrev = (portasTroncoPorLum[lid] || 0) + (saidasPrevPorLum[lid] || 0);
      if (totPrev <= LIMITE_PORTAS_OCTOGONO) return;
      var chavesL = gruposPorLum[lid];
      var novoTotalDeriv = 0;
      chavesL.forEach(function (ch) {
        var grp = gruposParede[ch];
        var clsRelax = agruparItensParede(grp.itens, grp.parede, true, 3.5);
        clustersPorGrupo[ch] = clsRelax;
        novoTotalDeriv += clsRelax.length;
      });
      if ((portasTroncoPorLum[lid] || 0) + novoTotalDeriv <= LIMITE_PORTAS_OCTOGONO) return;

      // (b) Tenta unir 2 clusters em paredes adjacentes pelo canto (mesmo circuito ou <= 3 circuitos e <= 40% ocupação)
      var ehAdj = function (p1, p2) {
        if (!p1 || !p2 || p1 === p2) return false;
        var h1 = (p1 === 'topo' || p1 === 'base');
        var h2 = (p2 === 'topo' || p2 === 'base');
        return h1 !== h2;
      };
      var mudouCanto = true;
      while (mudouCanto && ((portasTroncoPorLum[lid] || 0) + novoTotalDeriv > LIMITE_PORTAS_OCTOGONO)) {
        mudouCanto = false;
        var melhorPar = null, melhorDist = escala * 2.2;
        for (var iA = 0; iA < chavesL.length; iA++) {
          var gA = gruposParede[chavesL[iA]];
          if (!gA.parede) continue;
          var listA = clustersPorGrupo[chavesL[iA]];
          for (var iB = iA + 1; iB < chavesL.length; iB++) {
            var gB = gruposParede[chavesL[iB]];
            if (!ehAdj(gA.parede, gB.parede)) continue;
            var listB = clustersPorGrupo[chavesL[iB]];
            for (var ca = 0; ca < listA.length; ca++) {
              for (var cb = 0; cb < listB.length; cb++) {
                var clA = listA[ca], clB = listB[cb];
                if (!clA.length || !clB.length) continue;
                var endA = clA[clA.length - 1], iniB = clB[0];
                var dAB = Math.hypot(endA.x - iniB.x, endA.y - iniB.y);
                var iniA = clA[0], endB = clB[clB.length - 1];
                var dBA = Math.hypot(iniA.x - endB.x, iniA.y - endB.y);
                var dMin = Math.min(dAB, dBA);
                if (dMin < melhorDist) {
                  var candU = (dAB <= dBA) ? clA.concat(clB) : clB.concat(clA);
                  var condU = montarCondutoresLista(candU, false).filter(function (cD) { return cD && passaFiltroVisao(cD.tag); });
                  var dimU = dimensionarEletrodutoTrecho(condU, mapaCabos, tag);
                  if (condU.length <= 3 && dimU && dimU.qtdConduites <= 1 && (dimU.ocupPct || 0) <= 40) {
                    melhorDist = dMin;
                    melhorPar = { chA: chavesL[iA], ca: ca, chB: chavesL[iB], cb: cb, unido: candU };
                  }
                }
              }
            }
          }
        }
        if (melhorPar) {
          clustersPorGrupo[melhorPar.chA][melhorPar.ca] = melhorPar.unido;
          clustersPorGrupo[melhorPar.chB].splice(melhorPar.cb, 1);
          novoTotalDeriv--;
          mudouCanto = true;
        }
      }
    });

    ordemGrupos.forEach(function (chaveG) {
      var grp = gruposParede[chaveG];
      var lumOrig = grp.lum;
      var clusters = clustersPorGrupo[chaveG] || [];
      if (!clusters.length) return;

      clusters.forEach(function (cl) {
        if (!cl || !cl.length) return;
        if (cl.length === 1) {
          var dev0 = cl[0];
          registrarTrechoDeriv(lumOrig, dev0, obstaculosParaDeriv(lumOrig, null, dev0), true, [dev0], null);
          return;
        }
        var entIdx = 0, bestEntD = Infinity;
        for (var ei = 0; ei < cl.length; ei++) {
          var dEnt = Math.abs(cl[ei].x - lumOrig.x) + Math.abs(cl[ei].y - lumOrig.y);
          if (dEnt < bestEntD - 0.01) { bestEntD = dEnt; entIdx = ei; }
        }
        var pEntrada = cl[entIdx];
        var corrCluster = registrarTrechoDeriv(lumOrig, pEntrada, obstaculosParaDeriv(lumOrig, null, pEntrada), true, cl, null);

        for (var le = entIdx - 1; le >= 0; le--) {
          var uL = cl[le + 1], vL = cl[le];
          registrarTrechoDeriv(uL, vL, obstaculosParaDeriv(lumOrig, uL, vL), false, cl.slice(0, le + 1), corrCluster);
        }
        for (var re = entIdx + 1; re < cl.length; re++) {
          var uR = cl[re - 1], vR = cl[re];
          registrarTrechoDeriv(uR, vR, obstaculosParaDeriv(lumOrig, uR, vR), false, cl.slice(re), corrCluster);
        }
      });
    });

    // Ordena corridas por prioridade e maior segmento reto
    corridas.sort(function (a, b) {
      if (a.prio !== b.prio) return a.prio - b.prio;
      var la = a.segs.reduce(function (m0, s0) { return Math.max(m0, s0.len); }, 0);
      var lb = b.segs.reduce(function (m0, s0) { return Math.max(m0, s0.len); }, 0);
      return lb - la;
    });

    // 4) Inventário de caixas + Alertas estruturados (caixa octogonal > 8 eletrodutos)
    var caixas = [];
    var alertas = [];

    caixas.push({
      id: 'QDC',
      tipo: 'qdc',
      comodo: '',
      origIdx: -1,
      pos: { x: r1(qdc.x), y: r1(qdc.y), xM: +(qdc.x / escala).toFixed(2), yM: +(qdc.y / escala).toFixed(2) },
      portasTotais: null,
      portasOcupadas: [],
      portasLivres: [],
      usoPorPorta: null,
      totalEletrodutos: trechos.filter(function (t) { return t.origem.id === 'QDC' || t.destino.id === 'QDC'; }).length,
      estourada: false
    });

    // Conta portas realmente conectadas nos trechos emitidos (sem contar tentativas descartadas)
    var portasEmitidas = Object.create(null);
    trechos.forEach(function (tr) {
      if (tr.portaSaida && tr.portaSaida.caixaId) {
        if (!portasEmitidas[tr.portaSaida.caixaId]) portasEmitidas[tr.portaSaida.caixaId] = [0, 0, 0, 0, 0, 0, 0, 0];
        portasEmitidas[tr.portaSaida.caixaId][tr.portaSaida.porta]++;
      }
      if (tr.portaChegada && tr.portaChegada.caixaId) {
        if (!portasEmitidas[tr.portaChegada.caixaId]) portasEmitidas[tr.portaChegada.caixaId] = [0, 0, 0, 0, 0, 0, 0, 0];
        portasEmitidas[tr.portaChegada.caixaId][tr.portaChegada.porta]++;
      }
    });

    luminarias.forEach(function (lm) {
      var usos = portasEmitidas[lm.id] ? portasEmitidas[lm.id].slice() : [0, 0, 0, 0, 0, 0, 0, 0];
      var ocupadas = [];
      var livres = [];
      var totalEl = 0;
      for (var p = 0; p < LIMITE_PORTAS_OCTOGONO; p++) {
        totalEl += usos[p];
        if (usos[p] > 0) ocupadas.push(p);
        else livres.push(p);
      }
      var estourada = totalEl > LIMITE_PORTAS_OCTOGONO;
      if (estourada) {
        alertas.push({
          tipo: 'CAIXA_OCTOGONAL_ESTOURADA',
          severidade: 'alerta',
          onde: lm.id,
          comodo: lm.nome || '',
          totalEletrodutos: totalEl,
          limitePortas: LIMITE_PORTAS_OCTOGONO,
          detalhe: (lm.nome ? ('Caixa de teto (' + lm.nome + ')') : 'Caixa de teto') +
            ' recebeu ' + totalEl + ' eletrodutos (limite físico: ' + LIMITE_PORTAS_OCTOGONO + ' portas).'
        });
      }
      caixas.push({
        id: lm.id,
        tipo: 'octogonal',
        comodo: lm.nome || '',
        origIdx: lm.origIdx !== undefined ? lm.origIdx : -1,
        pos: { x: r1(lm.x), y: r1(lm.y), xM: +(lm.x / escala).toFixed(2), yM: +(lm.y / escala).toFixed(2) },
        portasTotais: LIMITE_PORTAS_OCTOGONO,
        portasOcupadas: ocupadas,
        portasLivres: livres,
        usoPorPorta: usos,
        totalEletrodutos: totalEl,
        estourada: estourada
      });
    });

    var cntCaixas = { qdc: 1, octogonal: luminarias.length, tug: 0, tue: 0, interruptor: 0 };
    derivacoes.forEach(function (dv) {
      var tp = dv.tipo === 'int' ? 'interruptor' : dv.tipo;
      if (cntCaixas[tp] !== undefined) cntCaixas[tp]++;
      caixas.push({
        id: dv.id,
        tipo: tp,
        comodo: dv.comodo || '',
        origIdx: dv.origIdx !== undefined ? dv.origIdx : -1,
        pos: { x: r1(dv.x), y: r1(dv.y), xM: +(dv.x / escala).toFixed(2), yM: +(dv.y / escala).toFixed(2) },
        portasTotais: null,
        portasOcupadas: [],
        portasLivres: [],
        usoPorPorta: null,
        totalEletrodutos: 0,
        estourada: false
      });
    });

    // 5) Quantitativo oficial único: soma dos trechos = total exibido = quantitativo
    var totalEletrodutoM = 0;
    var metrosPorBitola = Object.create(null);
    var metrosPorCircuito = Object.create(null);
    var fiosPorBitola = Object.create(null);
    var fiosPorBitolaFuncao = Object.create(null);

    function somarFio(bitola, funcao, metros) {
      if (metros <= 0) return;
      var bKey = String(bitola);
      fiosPorBitola[bKey] = (fiosPorBitola[bKey] || 0) + metros;
      var fKey = bKey + '|' + funcao;
      if (!fiosPorBitolaFuncao[fKey]) {
        fiosPorBitolaFuncao[fKey] = {
          bitola: parseFloat(bitola),
          funcao: funcao,
          cor: COR_FUNCAO_FIO[funcao] || 'cinza',
          metros: 0
        };
      }
      fiosPorBitolaFuncao[fKey].metros += metros;
    }

    trechos.forEach(function (tr) {
      var mT = tr.comprimentoM;
      totalEletrodutoM += mT;
      metrosPorBitola[tr.dn] = (metrosPorBitola[tr.dn] || 0) + mT;

      // Rateio proporcional entre os circuitos que compartilham o trecho
      var circsT = (tr.circuitos && tr.circuitos.length) ? tr.circuitos : [tr.tagGrupo || tag];
      var parcela = mT / circsT.length;
      for (var ci = 0; ci < circsT.length; ci++) {
        var tg = circsT[ci];
        metrosPorCircuito[tg] = (metrosPorCircuito[tg] || 0) + parcela;
      }

      // Quantitativo de fios: comprimento do trecho × condutores (sem folga inventada)
      (tr.condutores || []).forEach(function (c) {
        var b = c.cabo || ((mapaCabos && mapaCabos[c.tag]) ? mapaCabos[c.tag] : ((c.tag === tagNormPad || c.num === '1') ? 1.5 : 2.5));
        if (c.fases > 0) somarFio(b, 'fase', mT * c.fases);
        if (c.neutro > 0) somarFio(b, 'neutro', mT * c.neutro);
        if (c.terra > 0) somarFio(b, 'terra', mT * c.terra);
        if (Array.isArray(c.retornos) && c.retornos.length) somarFio(b, 'retorno', mT * c.retornos.length);
        if (Array.isArray(c.paralelos) && c.paralelos.length) somarFio(b, 'paralelo', mT * c.paralelos.length);
      });
    });

    totalEletrodutoM = +totalEletrodutoM.toFixed(2);

    var porBitolaArr = ELETRODUTOS_NBR5410.map(function (el) {
      return { bitola: el.bitola, dn: el.bitola, pol: el.pol, metros: +(metrosPorBitola[el.bitola] || 0).toFixed(2) };
    }).filter(function (b) { return b.metros > 0; });

    // Garante invariante exata: soma(porBitola) === totalEletrodutoM (diferença 0,00 m)
    if (porBitolaArr.length) {
      var somaBit = +porBitolaArr.reduce(function (acc, b) { return acc + b.metros; }, 0).toFixed(2);
      var resBit = +(totalEletrodutoM - somaBit).toFixed(2);
      if (Math.abs(resBit) > 0 && Math.abs(resBit) <= 0.05) {
        var idxMaiorB = 0;
        for (var ib = 1; ib < porBitolaArr.length; ib++) {
          if (porBitolaArr[ib].metros > porBitolaArr[idxMaiorB].metros) idxMaiorB = ib;
        }
        porBitolaArr[idxMaiorB].metros = +(porBitolaArr[idxMaiorB].metros + resBit).toFixed(2);
      }
    }

    var porCircArr = Object.keys(metrosPorCircuito).sort(function (a, b) {
      return (parseInt(numCircTag(a), 10) || 999) - (parseInt(numCircTag(b), 10) || 999);
    }).map(function (tg) {
      return { tag: tg, cor: corCircuitoConduite(tg), metros: +metrosPorCircuito[tg].toFixed(2) };
    });

    // Garante invariante exata: soma(metrosRateioPorCircuito) === totalEletrodutoM (diferença 0,00 m)
    if (porCircArr.length) {
      var somaRateio = +porCircArr.reduce(function (acc, c) { return acc + c.metros; }, 0).toFixed(2);
      var residuo = +(totalEletrodutoM - somaRateio).toFixed(2);
      if (Math.abs(residuo) > 0 && Math.abs(residuo) <= 0.05) {
        var idxMaior = 0;
        for (var im = 1; im < porCircArr.length; im++) {
          if (porCircArr[im].metros > porCircArr[idxMaior].metros) idxMaior = im;
        }
        porCircArr[idxMaior].metros = +(porCircArr[idxMaior].metros + residuo).toFixed(2);
      }
    }

    // 6) Comprimento de rota por circuito (QDC -> ponto mais distante, para queda de tensão futura; NÃO entra em lista de compra)
    var posNoMap = Object.create(null);
    caixas.forEach(function (cx) { posNoMap[cx.id] = cx.pos; });
    var tagsTodos = porCircArr.map(function (c) { return c.tag; });
    var comprimentoRotaPorCircuito = tagsTodos.map(function (tg) {
      var adj = Object.create(null);
      var nosSet = Object.create(null);
      function addEdge(u, v, w) {
        if (!u || !v) return;
        nosSet[u] = true;
        nosSet[v] = true;
        if (!adj[u]) adj[u] = [];
        if (!adj[v]) adj[v] = [];
        adj[u].push({ to: v, w: w });
        adj[v].push({ to: u, w: w });
      }
      trechos.forEach(function (tr) {
        if (tr.circuitos && tr.circuitos.indexOf(tg) >= 0) {
          addEdge(tr.origem.id, tr.destino.id, tr.comprimentoM);
        }
      });

      var dist = Object.create(null);
      var visit = Object.create(null);
      if (nosSet['QDC']) {
        dist['QDC'] = 0;
      } else {
        // Caso o 1º trecho direto do QDC tenha sido omitido por sobreposição física (ex.: LUZ_3 encostada ao QDC),
        // inicia no nó do circuito mais próximo ao QDC com a distância Manhattan até o QDC
        var bestSeed = null, bestSeedD = Infinity;
        Object.keys(nosSet).forEach(function (nid) {
          var pN = posNoMap[nid];
          if (!pN) return;
          var dQ = (Math.abs(pN.x - qdc.x) + Math.abs(pN.y - qdc.y)) / escala;
          if (dQ < bestSeedD) { bestSeedD = dQ; bestSeed = nid; }
        });
        if (bestSeed) dist[bestSeed] = +bestSeedD.toFixed(2);
      }

      // Dijkstra a partir da raiz do circuito
      while (true) {
        var uBest = null, dBest = Infinity;
        Object.keys(dist).forEach(function (nid) {
          if (!visit[nid] && dist[nid] < dBest) { dBest = dist[nid]; uBest = nid; }
        });
        if (uBest === null) break;
        visit[uBest] = true;
        var viz = adj[uBest] || [];
        for (var vi = 0; vi < viz.length; vi++) {
          var nd = +(dBest + viz[vi].w).toFixed(4);
          if (dist[viz[vi].to] === undefined || nd < dist[viz[vi].to]) {
            dist[viz[vi].to] = nd;
          }
        }
      }

      // Se ainda houver componente desconexo (ex.: ramo C1/C2 saindo de LUZ_3 enquanto outro sai de QDC->LUZ_2),
      // conecta pelo nó não visitado mais próximo do QDC
      var mudouComp = true;
      while (mudouComp) {
        mudouComp = false;
        var seed2 = null, seed2D = Infinity;
        Object.keys(nosSet).forEach(function (nid) {
          if (dist[nid] !== undefined) return;
          var pN = posNoMap[nid];
          if (!pN) return;
          var dQ = (Math.abs(pN.x - qdc.x) + Math.abs(pN.y - qdc.y)) / escala;
          if (dQ < seed2D) { seed2D = dQ; seed2 = nid; }
        });
        if (seed2) {
          mudouComp = true;
          dist[seed2] = +seed2D.toFixed(2);
          while (true) {
            var u2 = null, d2 = Infinity;
            Object.keys(dist).forEach(function (nid) {
              if (!visit[nid] && dist[nid] < d2) { d2 = dist[nid]; u2 = nid; }
            });
            if (u2 === null) break;
            visit[u2] = true;
            var viz2 = adj[u2] || [];
            for (var vi2 = 0; vi2 < viz2.length; vi2++) {
              var nd2 = +(d2 + viz2[vi2].w).toFixed(4);
              if (dist[viz2[vi2].to] === undefined || nd2 < dist[viz2[vi2].to]) {
                dist[viz2[vi2].to] = nd2;
              }
            }
          }
        }
      }

      var maxD = 0, pontoMax = 'QDC';
      Object.keys(dist).forEach(function (nid) {
        if (dist[nid] > maxD) { maxD = dist[nid]; pontoMax = nid; }
      });
      return {
        tag: tg,
        cor: corCircuitoConduite(tg),
        metros: +maxD.toFixed(2),
        pontoMaisDistante: pontoMax
      };
    });

    var fiosBitolaArr = Object.keys(fiosPorBitola).sort(function (a, b) {
      return parseFloat(a) - parseFloat(b);
    }).map(function (bKey) {
      return { bitola: parseFloat(bKey), metros: +fiosPorBitola[bKey].toFixed(2) };
    });

    var totalFiosM = +fiosBitolaArr.reduce(function (acc, f) { return acc + f.metros; }, 0).toFixed(2);

    var fiosFuncArr = Object.keys(fiosPorBitolaFuncao).map(function (k) {
      var o = fiosPorBitolaFuncao[k];
      return { bitola: o.bitola, funcao: o.funcao, cor: o.cor, metros: +o.metros.toFixed(2) };
    }).sort(function (a, b) {
      if (a.bitola !== b.bitola) return a.bitola - b.bitola;
      return a.funcao.localeCompare(b.funcao);
    });

    return {
      escala: escala,
      caixas: caixas,
      trechos: trechos,
      corridas: corridas,
      auxAudit: auxAudit,
      quantitativo: {
        metodoMedicao: METODO_MEDICAO,
        eletrodutos: {
          totalM: totalEletrodutoM,
          porBitola: porBitolaArr,
          metrosRateioPorCircuito: porCircArr,
          porCircuito: porCircArr
        },
        fios: {
          totalM: totalFiosM,
          porBitola: fiosBitolaArr,
          porBitolaFuncao: fiosFuncArr
        },
        caixas: cntCaixas
      },
      comprimentoRotaPorCircuito: comprimentoRotaPorCircuito,
      alertas: alertas,
      redeIluminacao: { qdc: nodes[0], luminarias: luminarias, arestas: arestasSalvas },
      obstsCruzamentos: obstsCruzamentos
    };
  }

  /* ===================== ENTRYPOINT PURO (PROJETO -> ROTEAMENTO) ========== */

  function normalizarAbertura(ab) {
    if (!ab || typeof ab !== 'object') return null;
    var tipo = (ab.tipo === 'janela' || ab.tipo === 'vao' || ab.tipo === 'sanfonada' || ab.tipo === 'portao') ? ab.tipo : 'porta';
    var parede = (ab.parede === 'topo' || ab.parede === 'base' || ab.parede === 'esq' || ab.parede === 'dir')
      ? ab.parede : 'base';
    var pos = isFinite(parseFloat(ab.pos)) ? clamp(+parseFloat(ab.pos).toFixed(3), 0.05, 0.95) : 0.5;
    var largDef = tipo === 'portao' ? 2.5 : (tipo === 'janela' ? 1.2 : (tipo === 'vao' ? 1.0 : 0.8));
    var larg = isFinite(parseFloat(ab.larg)) ? clamp(+parseFloat(ab.larg).toFixed(2), 0.4, 4.5) : largDef;
    var sentido = parseInt(ab.sentido, 10) === -1 ? -1 : 1;
    var giro = parseInt(ab.giro, 10) === -1 ? -1 : 1;
    return { tipo: tipo, parede: parede, pos: pos, larg: larg, sentido: sentido, giro: giro };
  }

  function aberturasPadraoComodo(tipo, largM, compM) {
    var l = Math.max(0.6, num(largM, 3));
    var c = Math.max(0.6, num(compM, 3));
    var arr = [];
    if (tipo === 'sala') {
      arr.push({ tipo: 'porta',  parede: 'base', pos: 0.24, larg: Math.min(0.8, +(l - 0.2).toFixed(2)), sentido: 1 });
      arr.push({ tipo: 'janela', parede: 'topo', pos: 0.50, larg: Math.min(1.4, +(l - 0.3).toFixed(2)), sentido: 1 });
    } else if (tipo === 'quarto') {
      arr.push({ tipo: 'porta',  parede: 'base', pos: 0.26, larg: Math.min(0.8, +(l - 0.2).toFixed(2)), sentido: 1 });
      arr.push({ tipo: 'janela', parede: 'topo', pos: 0.50, larg: Math.min(1.2, +(l - 0.3).toFixed(2)), sentido: 1 });
    } else if (tipo === 'cozinha') {
      arr.push({ tipo: 'porta',  parede: 'esq',  pos: 0.28, larg: Math.min(0.8, +(c - 0.2).toFixed(2)), sentido: 1 });
      arr.push({ tipo: 'janela', parede: 'base', pos: 0.55, larg: Math.min(1.2, +(l - 0.3).toFixed(2)), sentido: 1 });
    } else if (tipo === 'banheiro') {
      arr.push({ tipo: 'porta',  parede: 'base', pos: 0.34, larg: Math.min(0.6, +(l - 0.2).toFixed(2)), sentido: 1 });
      arr.push({ tipo: 'janela', parede: 'topo', pos: 0.50, larg: Math.min(0.6, +(l - 0.25).toFixed(2)), sentido: 1 });
    } else if (tipo === 'servico') {
      arr.push({ tipo: 'porta',  parede: 'esq',  pos: 0.34, larg: Math.min(0.8, +(c - 0.2).toFixed(2)), sentido: 1 });
      arr.push({ tipo: 'janela', parede: 'dir',  pos: 0.50, larg: Math.min(1.0, +(c - 0.3).toFixed(2)), sentido: 1 });
    }
    return arr.map(normalizarAbertura).filter(Boolean);
  }

  function geomAbertura(ab, w, h, escala) {
    var horiz = (ab.parede === 'topo' || ab.parede === 'base');
    var wallLen = horiz ? w : h;
    var L = Math.max(12, Math.min(num(ab.larg, 0.8) * escala, Math.max(12, wallLen - 8)));
    var half = L / 2;
    var centro = clamp(num(ab.pos, 0.5) * wallLen, half + 4, Math.max(half + 4, wallLen - half - 4));
    var cx, cy, ang;
    if (ab.parede === 'topo')      { cx = centro; cy = 0;      ang = 0; }
    else if (ab.parede === 'base') { cx = centro; cy = h;      ang = 180; }
    else if (ab.parede === 'esq')  { cx = 0;      cy = centro; ang = -90; }
    else                           { cx = w;      cy = centro; ang = 90; }
    return { L: L, half: half, cx: cx, cy: cy, ang: ang, wallLen: wallLen, horiz: horiz };
  }

  /**
   * Verifica se uma coordenada ao longo de uma parede colide com alguma abertura (porta/janela/vão).
   */
  function verificarColisaoAbertura(parede, coordPx, aberturas, w, h, escala) {
    if (!Array.isArray(aberturas) || !aberturas.length) return false;
    for (var i = 0; i < aberturas.length; i++) {
      var ab = aberturas[i];
      if (!ab || ab.parede !== parede) continue;
      var g = geomAbertura(ab, w, h, escala);
      var centroAb = g.horiz ? g.cx : g.cy;
      var meiaAb = g.L * 0.5 + 8;
      if (coordPx >= centroAb - meiaAb && coordPx <= centroAb + meiaAb) return true;
    }
    return false;
  }

  /**
   * Fase 4B: posiciona automaticamente 1 interruptor simples na parede interna do cômodo:
   * perto da porta quando houver porta; sem porta, na parede mais próxima da entrada lógica (QDC/centro).
   * Retorna { x, y, parede } em metros (sem mutar entrada).
   */
  function posicionarInterruptorAutomatico(comodo, aberturas, qdcPx, qdcPy, escala) {
    var esc = Math.max(10, escala || ESCALA_PADRAO);
    var w = comodo.pw || +(comodo.larg * esc).toFixed(2);
    var h = comodo.ph || +(comodo.comp * esc).toFixed(2);
    var passo = Math.max(2, esc * 0.1);
    var inset = 8;
    var abs = Array.isArray(aberturas) ? aberturas : [];

    // Procura primeira porta (ou vão/sanfonada) do cômodo
    var porta = null;
    for (var i = 0; i < abs.length; i++) {
      if (abs[i] && (abs[i].tipo === 'porta' || abs[i].tipo === 'sanfonada' || abs[i].tipo === 'vao')) {
        porta = abs[i];
        break;
      }
    }

    var parede = 'esq';
    var coord = 0;
    if (porta) {
      parede = porta.parede || 'base';
      var gP = geomAbertura(porta, w, h, esc);
      var lenWall = gP.horiz ? w : h;
      var cP = gP.horiz ? gP.cx : gP.cy;
      var folga = gP.L * 0.5 + Math.max(14, esc * 0.22);
      var candDir = Math.round((cP + folga) / passo) * passo;
      var candEsq = Math.round((cP - folga) / passo) * passo;
      var minC = 14, maxC = Math.max(14, lenWall - 14);
      var okDir = (candDir <= maxC && !verificarColisaoAbertura(parede, candDir, abs, w, h, esc));
      var okEsq = (candEsq >= minC && !verificarColisaoAbertura(parede, candEsq, abs, w, h, esc));
      if (okDir && okEsq) {
        coord = ((lenWall - candDir) >= candEsq) ? candDir : candEsq;
      } else if (okDir) {
        coord = candDir;
      } else if (okEsq) {
        coord = candEsq;
      } else {
        // Fallback: parede adjacente livre próxima da porta
        parede = gP.horiz ? (cP < w * 0.5 ? 'esq' : 'dir') : (cP < h * 0.5 ? 'topo' : 'base');
        var lenAdj = (parede === 'topo' || parede === 'base') ? w : h;
        coord = clamp(Math.round((lenAdj * 0.35) / passo) * passo, 14, Math.max(14, lenAdj - 14));
      }
    } else {
      // Sem porta (ex.: Corredor): escolhe parede mais próxima do QDC (entrada lógica)
      var cxCom = (comodo.px || 0) + w * 0.5;
      var cyCom = (comodo.py || 0) + h * 0.5;
      var qxRef = isFinite(qdcPx) ? qdcPx : cxCom;
      var qyRef = isFinite(qdcPy) ? qdcPy : cyCom;
      var dTop = Math.abs(qyRef - (comodo.py || 0));
      var dBot = Math.abs(qyRef - ((comodo.py || 0) + h));
      var dEsq = Math.abs(qxRef - (comodo.px || 0));
      var dDir = Math.abs(qxRef - ((comodo.px || 0) + w));
      var mD = Math.min(dTop, dBot, dEsq, dDir);
      // Evita encostar exatamente em cima do QDC: usa parede adjacente livre se QDC estiver na mesma parede
      parede = (mD === dEsq) ? 'dir' : (mD === dDir ? 'esq' : (mD === dTop ? 'base' : 'topo'));
      var lenW2 = (parede === 'topo' || parede === 'base') ? w : h;
      coord = clamp(Math.round((lenW2 * 0.35) / passo) * passo, 14, Math.max(14, lenW2 - 14));
      if (verificarColisaoAbertura(parede, coord, abs, w, h, esc)) {
        coord = clamp(Math.round((lenW2 * 0.72) / passo) * passo, 14, Math.max(14, lenW2 - 14));
      }
    }

    var lx = (parede === 'esq') ? inset : (parede === 'dir' ? Math.max(inset, w - inset) : clamp(coord, 12, Math.max(12, w - 12)));
    var ly = (parede === 'topo') ? inset : (parede === 'base' ? Math.max(inset, h - inset) : clamp(coord, 12, Math.max(12, h - 12)));
    return {
      parede: parede,
      x: +(((comodo.px || 0) + lx) / esc).toFixed(3),
      y: +(((comodo.py || 0) + ly) / esc).toFixed(3)
    };
  }

  /**
   * Fase 5.2: desvia ponto automático (TUG ou TUE) de aberturas (porta/janela/vão)
   * com margem de 16 cm do batente, buscando o trecho livre mais próximo na mesma parede
   * e, se não houver espaço, na parede adjacente livre — sem sobrepor outro ponto ou interruptor.
   * Função pura única usada pelo motor e pelo desenho.
   */
  function desviarPontoDeAberturas(rawX, rawY, w, h, aberturas, pontosOcupadosLocal, escala) {
    var esc = Math.max(10, escala || ESCALA_PADRAO);
    var abs = Array.isArray(aberturas) ? aberturas : [];
    var ocup = Array.isArray(pontosOcupadosLocal) ? pontosOcupadosLocal : [];
    var inset = 10;
    var margemBatentePx = Math.max(12, esc * 0.16); // 16 cm de folga do batente
    var minDistPtPx = 18; // ~24 cm de separação mínima de outra tomada ou interruptor

    function detectarParede(px, py) {
      var dT = Math.abs(py), dB = Math.abs(h - py), dE = Math.abs(px), dD = Math.abs(w - px);
      var m = Math.min(dT, dB, dE, dD);
      if (m === dT) return 'topo';
      if (m === dB) return 'base';
      if (m === dE) return 'esq';
      return 'dir';
    }

    function colideAberturaMargem(par, coord) {
      for (var i = 0; i < abs.length; i++) {
        var ab = abs[i];
        if (!ab || ab.parede !== par) continue;
        var g = geomAbertura(ab, w, h, esc);
        var centroAb = g.horiz ? g.cx : g.cy;
        var meia = g.L * 0.5 + margemBatentePx;
        if (coord >= centroAb - meia && coord <= centroAb + meia) return g;
      }
      return null;
    }

    function colideOutroPonto(px, py) {
      for (var i = 0; i < ocup.length; i++) {
        var o = ocup[i];
        if (!o) continue;
        if (Math.hypot(px - o.x, py - o.y) < minDistPtPx) return true;
      }
      return false;
    }

    function coordParaXY(par, coord) {
      if (par === 'topo') return { x: clamp(coord, inset, Math.max(inset, w - inset)), y: inset };
      if (par === 'base') return { x: clamp(coord, inset, Math.max(inset, w - inset)), y: Math.max(inset, h - inset) };
      if (par === 'esq')  return { x: inset, y: clamp(coord, inset, Math.max(inset, h - inset)) };
      return { x: Math.max(inset, w - inset), y: clamp(coord, inset, Math.max(inset, h - inset)) };
    }

    var parOrig = detectarParede(rawX, rawY);
    var horizOrig = (parOrig === 'topo' || parOrig === 'base');
    var coordOrig = horizOrig ? rawX : rawY;

    // Se já está livre de aberturas (com margem 16 cm) e livre de outros pontos, mantém exatamente onde nasceu
    var xyOrig = coordParaXY(parOrig, coordOrig);
    if (!colideAberturaMargem(parOrig, coordOrig) && !colideOutroPonto(xyOrig.x, xyOrig.y)) {
      return { x: rawX, y: rawY, parede: parOrig, desviado: false };
    }

    // 1) Busca o ponto livre mais próximo na mesma parede (varredura fina a cada 4 px + bordas exatas das aberturas)
    function buscarLivreNaParede(par, refCoord) {
      var horiz = (par === 'topo' || par === 'base');
      var lenWall = horiz ? w : h;
      var minC = 14, maxC = Math.max(14, lenWall - 14);
      var cands = [];
      for (var i = 0; i < abs.length; i++) {
        if (!abs[i] || abs[i].parede !== par) continue;
        var g = geomAbertura(abs[i], w, h, esc);
        var cAb = g.horiz ? g.cx : g.cy;
        var off = g.L * 0.5 + margemBatentePx + 2;
        if (cAb + off >= minC && cAb + off <= maxC) cands.push(cAb + off);
        if (cAb - off >= minC && cAb - off <= maxC) cands.push(cAb - off);
      }
      for (var p = minC; p <= maxC; p += 6) cands.push(p);
      var melhor = null, melhorDist = Infinity;
      for (var k = 0; k < cands.length; k++) {
        var c = cands[k];
        if (colideAberturaMargem(par, c)) continue;
        var xy = coordParaXY(par, c);
        if (colideOutroPonto(xy.x, xy.y)) continue;
        var d = Math.abs(c - refCoord);
        if (d < melhorDist) { melhorDist = d; melhor = { x: xy.x, y: xy.y, parede: par, desviado: true }; }
      }
      return melhor;
    }

    var naMesma = buscarLivreNaParede(parOrig, coordOrig);
    if (naMesma) return naMesma;

    // 2) Sem trecho livre na mesma parede: tenta paredes adjacentes mais próximas e depois a oposta
    var ordemAdj;
    if (parOrig === 'base' || parOrig === 'topo') {
      ordemAdj = (rawX >= w * 0.5) ? ['dir', 'esq', (parOrig === 'base' ? 'topo' : 'base')] : ['esq', 'dir', (parOrig === 'base' ? 'topo' : 'base')];
    } else {
      ordemAdj = (rawY >= h * 0.5) ? ['base', 'topo', (parOrig === 'esq' ? 'dir' : 'esq')] : ['topo', 'base', (parOrig === 'esq' ? 'dir' : 'esq')];
    }
    for (var ai = 0; ai < ordemAdj.length; ai++) {
      var pAdj = ordemAdj[ai];
      var refAdj = (pAdj === 'topo' || pAdj === 'base') ? rawX : rawY;
      var emAdj = buscarLivreNaParede(pAdj, refAdj);
      if (emAdj) return emAdj;
    }

    return { x: rawX, y: rawY, parede: parOrig, desviado: false };
  }

  function posPadraoTug(i, total, w, h) {
    var yBot = h - 10, xSide = 10;
    if (total === 1) return { x: w * 0.5, y: yBot, lado: 'b' };
    if (total === 2) return { x: w * (i === 0 ? 0.28 : 0.72), y: yBot, lado: 'b' };
    if (total === 3) {
      if (i === 0) return { x: w * 0.26, y: yBot, lado: 'b' };
      if (i === 1) return { x: w * 0.74, y: yBot, lado: 'b' };
      return { x: w - xSide, y: clamp(h * 0.54, 44, h - 26), lado: 'r' };
    }
    if (i === 0) return { x: w * 0.26, y: yBot, lado: 'b' };
    if (i === 1) return { x: w * 0.74, y: yBot, lado: 'b' };
    var rest = i - 2;
    var qtdSide = Math.ceil((total - 2) / 2);
    var slot = Math.floor(rest / 2);
    var frac = (slot + 1) / (qtdSide + 1);
    var ySide = clamp(42 + frac * (h - 70), 42, h - 26);
    if (rest % 2 === 0) return { x: w - xSide, y: ySide, lado: 'r' };
    return { x: xSide, y: ySide, lado: 'l' };
  }

  function orientacaoParede(rx, ry, largM, compM, w, h, halfLbl) {
    var l = Math.max(0.1, num(largM, 1));
    var c = Math.max(0.1, num(compM, 1));
    var rxc = clamp(rx, 0, 1);
    var ryc = clamp(ry, 0, 1);
    var dEsq = rxc * l;
    var dDir = (1 - rxc) * l;
    var dTopo = ryc * c;
    var dBase = (1 - ryc) * c;
    var minD = Math.min(dEsq, dDir, dTopo, dBase);
    var hl = halfLbl || 18;
    var px = (w || 120) * rxc;
    var ww = w || 120;
    if (minD === dBase) {
      var ancB = px < hl + 6 ? 'start' : (ww - px < hl + 6 ? 'end' : 'middle');
      var lxB = ancB === 'start' ? -4 : (ancB === 'end' ? 4 : 0);
      return { parede: 'base', ang: 0, lx: lxB, ly: -7.5, anchor: ancB };
    }
    if (minD === dTopo) {
      var ancT = px < hl + 6 ? 'start' : (ww - px < hl + 6 ? 'end' : 'middle');
      var lxT = ancT === 'start' ? -4 : (ancT === 'end' ? 4 : 0);
      return { parede: 'topo', ang: 180, lx: lxT, ly: 12.5, anchor: ancT };
    }
    if (minD === dEsq) return { parede: 'esq', ang: 90, lx: 8, ly: 2.5, anchor: 'start' };
    return { parede: 'dir', ang: -90, lx: -8, ly: 2.5, anchor: 'end' };
  }

  function mapearCircuitos(r) {
    var mapa = {
      ilum: '',
      ilums: [],
      seca: '',
      cozinha: '',
      servico: '',
      banheiro: '',
      tues: [],
      gerais: [],
      porTag: Object.create(null)
    };
    var circs = (r && Array.isArray(r.circuitos)) ? r.circuitos : [];
    circs.forEach(function (c) {
      if (!c) return;
      var tag = 'C' + num(c.num, 0).toFixed(0);
      var nm = String(c.nome || '').toLowerCase();
      var meta = String(c.categoria || c.tipo || c.grupo || c.uso || c.funcao || '').trim().toLowerCase();
      var cat = '';

      // 1) Metadados explícitos do circuito (prioridade)
      if (c.ehTue === true || c.tue === true || meta === 'tue' || meta === 'especifico' || meta === 'específico') {
        mapa.tues.push({ tag: tag, nome: nm });
        cat = 'tue';
      } else if (meta === 'ilum' || meta === 'iluminacao' || meta === 'iluminação' || meta === 'luz' || meta === 'lighting') {
        if (!mapa.ilum) mapa.ilum = tag;
        mapa.ilums.push(tag);
        cat = 'ilum';
      } else if (meta === 'cozinha' || meta === 'tug_cozinha') {
        if (!mapa.cozinha) mapa.cozinha = tag;
        cat = 'cozinha';
      } else if (meta === 'servico' || meta === 'serviço' || meta === 'area_servico' || meta === 'tug_servico') {
        if (!mapa.servico) mapa.servico = tag;
        cat = 'servico';
      } else if (meta === 'banheiro' || meta === 'wc' || meta === 'tug_banheiro') {
        if (!mapa.banheiro) mapa.banheiro = tag;
        cat = 'banheiro';
      } else if (meta === 'seca' || meta === 'secas' || meta === 'tug' || meta === 'tug_seca' || meta === 'tomadas' || meta === 'tomada' || meta === 'geral' || meta === 'tomadas_gerais' || meta === 'tug_geral') {
        if (!mapa.seca) mapa.seca = tag;
        mapa.gerais.push({ tag: tag, nome: String(c.nome || ''), categoria: 'tug_geral' });
        cat = 'seca';
      }

      // 2) Fallback por nome (compatibilidade)
      if (!cat) {
        if (nm.indexOf('ilumina') >= 0) {
          if (!mapa.ilum) mapa.ilum = tag;
          mapa.ilums.push(tag);
          cat = 'ilum';
        } else if (nm.indexOf('secas') >= 0) {
          if (!mapa.seca) mapa.seca = tag;
          cat = 'seca';
        } else if (nm.indexOf('cozinha') >= 0) {
          if (!mapa.cozinha) mapa.cozinha = tag;
          cat = 'cozinha';
        } else if (nm.indexOf('servi') >= 0) {
          if (!mapa.servico) mapa.servico = tag;
          cat = 'servico';
        } else if (nm.indexOf('banheiro') >= 0) {
          if (!mapa.banheiro) mapa.banheiro = tag;
          cat = 'banheiro';
        } else if (nm.indexOf('tue:') === 0) {
          mapa.tues.push({ tag: tag, nome: nm });
          cat = 'tue';
        }
      }

      // 3) Fallback seguro final para circuitos personalizados -> tomadas gerais
      if (!cat) {
        mapa.gerais.push({ tag: tag, nome: String(c.nome || ''), categoria: 'tug_geral' });
        if (!mapa.seca) mapa.seca = tag;
        cat = 'tug_geral';
      }

      mapa.porTag[tag] = { tag: tag, nome: String(c.nome || ''), categoria: cat };
    });
    return mapa;
  }

  /**
   * Entrypoint puro (testável em Node.js sem DOM):
   * recebe (projeto, resultado, layout) e devolve o objeto de roteamento completo
   * sem mutar nenhum argumento.
   */
  function calcularRoteamento(projeto, resultado, layout) {
    var r = resultado || {};
    var escala = ESCALA_PADRAO;
    var pad = 20;
    var lay = (layout && typeof layout === 'object') ? layout : (projeto && projeto.layout && typeof projeto.layout === 'object' ? projeto.layout : null);
    var layCom = (lay && Array.isArray(lay.comodos)) ? lay.comodos : [];
    var layTues = (lay && Array.isArray(lay.tues)) ? lay.tues : [];

    var comodos = (r.comodos || []).map(function (item, idx) {
      var o = item.orig || {};
      var c = item.calc || {};
      var lItem = layCom[idx] || {};
      var larg = num(o.largura, 0), comp = num(o.comprimento, 0);
      return {
        origIdx: idx,
        nome: o.nome || ('Cômodo ' + (idx + 1)),
        tipo: o.tipo || 'quarto',
        larg: larg,
        comp: comp,
        area: num(c.area, larg * comp),
        ilumVA: num(c.ilumVA, 0),
        qtdTugs: num(c.qtdTugs, 0),
        xSalvo: lItem.x !== undefined ? lItem.x : o.x,
        ySalvo: lItem.y !== undefined ? lItem.y : o.y,
        aberturas: Array.isArray(lItem.aberturas) ? lItem.aberturas : (Array.isArray(o.aberturas) ? o.aberturas : null),
        luzPos: lItem.luzPos || o.luzPos || null,
        tugsPos: Array.isArray(lItem.tugsPos) ? lItem.tugsPos : (Array.isArray(o.tugsPos) ? o.tugsPos : [])
      };
    }).filter(function (c) { return c.larg > 0 && c.comp > 0; });

    if (!comodos.length) return rotearPlanta({ qdc: null, luminarias: [], escala: escala });

    comodos.forEach(function (c) {
      c.pw = +(c.larg * escala).toFixed(2);
      c.ph = +(c.comp * escala).toFixed(2);
    });

    var maxLargPx = 0;
    comodos.forEach(function (c) { maxLargPx = Math.max(maxLargPx, c.pw); });
    var limiteRowPx = Math.max(maxLargPx, Math.round(8.5 * escala));
    var fileiras = [], cur = { itens: [], w: 0, h: 0 };
    comodos.forEach(function (c) {
      var proxW = cur.itens.length ? (cur.w + c.pw) : c.pw;
      if (cur.itens.length && proxW > limiteRowPx) {
        fileiras.push(cur);
        cur = { itens: [], w: 0, h: 0 };
      }
      c.autoPx = cur.itens.length ? cur.w : 0;
      cur.itens.push(c);
      cur.w = c.autoPx + c.pw;
      cur.h = Math.max(cur.h, c.ph);
    });
    if (cur.itens.length) fileiras.push(cur);

    var autoH = 0;
    fileiras.forEach(function (f, idx) {
      var fy = idx > 0 ? autoH : 0;
      f.itens.forEach(function (c) { c.autoPy = fy; });
      autoH = fy + f.h;
    });

    comodos.forEach(function (c) {
      var temX = c.xSalvo !== undefined && c.xSalvo !== null && c.xSalvo !== '' && isFinite(parseFloat(c.xSalvo));
      var temY = c.ySalvo !== undefined && c.ySalvo !== null && c.ySalvo !== '' && isFinite(parseFloat(c.ySalvo));
      c.px = temX ? Math.max(0, +(parseFloat(c.xSalvo) * escala).toFixed(2)) : c.autoPx;
      c.py = temY ? Math.max(0, +(parseFloat(c.ySalvo) * escala).toFixed(2)) : c.autoPy;
    });

    // Posição QDC
    var qdcObj = (lay && lay.qdc && isFinite(parseFloat(lay.qdc.x)) && isFinite(parseFloat(lay.qdc.y))) ? lay.qdc : null;
    var qdcPx, qdcPy;
    if (qdcObj) {
      qdcPx = Math.max(0, Math.round(parseFloat(qdcObj.x) * escala));
      qdcPy = Math.max(0, Math.round(parseFloat(qdcObj.y) * escala));
    } else {
      var salaQdc = null;
      for (var q1 = 0; q1 < comodos.length; q1++) { if (comodos[q1].tipo === 'corredor') { salaQdc = comodos[q1]; break; } }
      if (!salaQdc) { for (var q2 = 0; q2 < comodos.length; q2++) { if (comodos[q2].tipo === 'sala') { salaQdc = comodos[q2]; break; } } }
      if (!salaQdc) salaQdc = comodos[0];
      qdcPx = Math.round(salaQdc.px + QDC_REC_PAREDE);
      qdcPy = Math.round(salaQdc.py + salaQdc.ph * 0.5);
    }

    var mapaCirc = mapearCircuitos(r);
    var mapaCabos = Object.create(null);
    var mapaCircMeta = Object.create(null);
    (r.circuitos || []).forEach(function (c) {
      if (!c) return;
      var tg = c.tag || ('C' + c.num);
      mapaCabos[tg] = c.cabo || 2.5;
      mapaCircMeta[tg] = { fases: typeof c.fases === 'number' ? c.fases : 1, temNeutro: typeof c.temNeutro === 'boolean' ? c.temNeutro : true };
    });

    var luminariasRot = [];
    var derivacoesRot = [];
    var textosComodosRot = [];
    var aberturasRot = [];

    var intsPorComodoLocal = Object.create(null);
    comodos.forEach(function (c, idxSala) {
      if (c.ilumVA <= 0) return;
      var absI0 = c.aberturas || aberturasPadraoComodo(c.tipo, c.larg, c.comp);
      var pAuto0 = posicionarInterruptorAutomatico(c, absI0, qdcPx, qdcPy, escala);
      intsPorComodoLocal[c.origIdx] = [{
        x: pAuto0.x * escala - c.px,
        y: pAuto0.y * escala - c.py
      }];
    });

    comodos.forEach(function (c, idxSala) {
      var x = pad + c.px, y = pad + c.py, w = c.pw, h = c.ph;
      var circTug = c.tipo === 'cozinha' ? mapaCirc.cozinha
        : c.tipo === 'servico' ? mapaCirc.servico
        : c.tipo === 'banheiro' ? mapaCirc.banheiro
        : mapaCirc.seca;

      var abs = c.aberturas || aberturasPadraoComodo(c.tipo, c.larg, c.comp);
      abs.forEach(function (ab) {
        var g = geomAbertura(ab, w, h, escala);
        if (g.horiz) aberturasRot.push({ x1: x + g.cx - g.L / 2 - 4, y1: y + g.cy - 10, x2: x + g.cx + g.L / 2 + 4, y2: y + g.cy + 10 });
        else aberturasRot.push({ x1: x + g.cx - 10, y1: y + g.cy - g.L / 2 - 4, x2: x + g.cx + 10, y2: y + g.cy + g.L / 2 + 4 });
      });

      var cabFimY = (w < 155) ? 45 : 35;
      textosComodosRot.push({ x1: x + 2, y1: y + 1, x2: x + Math.min(w - 6, 130), y2: y + cabFimY });

      if (c.ilumVA > 0) {
        var radLuz = r1(clamp(Math.min(w, h) * 0.24, 13, 16.5));
        var minDefY = cabFimY + radLuz + 4;
        var maxDefY = Math.max(minDefY, h - (c.qtdTugs > 0 ? (radLuz + 26) : (radLuz + 8)));
        var defCx = w / 2;
        var defCy = clamp(minDefY + (maxDefY - minDefY) / 2, minDefY, maxDefY);
        var margLuz = radLuz + 2;
        var cx = c.luzPos ? clamp(c.luzPos.rx * w, margLuz, Math.max(margLuz, w - margLuz)) : defCx;
        var cy = c.luzPos ? clamp(c.luzPos.ry * h, margLuz, Math.max(margLuz, h - margLuz)) : defCy;
        luminariasRot.push({
          id: 'LUZ_' + c.origIdx,
          origIdx: c.origIdx,
          nome: c.nome,
          cmd: LETRAS_CMD[idxSala % LETRAS_CMD.length],
          circ: mapaCirc.ilum || 'C1',
          x: x + cx,
          y: y + cy,
          raio: radLuz + 1
        });
      }

      if (c.qtdTugs > 0) {
        var maxSimb = Math.min(c.qtdTugs, 8);
        var ocupLocalC = (intsPorComodoLocal[c.origIdx] || []).slice();
        for (var i = 0; i < maxSimb; i++) {
          var defP = posPadraoTug(i, maxSimb, w, h);
          var tp = c.tugsPos[i] || null;
          var rawTx, rawTy;
          if (tp) {
            rawTx = tp.rx * w;
            rawTy = tp.ry * h;
          } else {
            var desvT = desviarPontoDeAberturas(defP.x, defP.y, w, h, abs, ocupLocalC, escala);
            rawTx = desvT.x;
            rawTy = desvT.y;
          }
          var ori = orientacaoParede(rawTx / w, rawTy / h, c.larg, c.comp, w, h);
          var tx = clamp(rawTx, 10, Math.max(10, w - 10));
          var ty = clamp(rawTy, ori.parede === 'base' ? 18 : 10, ori.parede === 'topo' ? Math.max(10, h - 18) : Math.max(10, h - 10));
          ori = orientacaoParede(tx / w, ty / h, c.larg, c.comp, w, h);
          ocupLocalC.push({ x: tx, y: ty });
          var tugCircTag = circTug || 'TUG';
          derivacoesRot.push({
            id: 'TUG_' + c.origIdx + '_' + i,
            tipo: 'tug',
            tag: tugCircTag,
            cor: corCircuitoConduite(tugCircTag, 'tug', i),
            origIdx: c.origIdx,
            comodo: c.nome,
            parede: ori.parede,
            x: x + tx,
            y: y + ty,
            raio: 6.5
          });
        }
        intsPorComodoLocal[c.origIdx] = ocupLocalC;
      }
    });

    // TUEs
    (r.tues || []).forEach(function (t, tIdx) {
      if (!t) return;
      var to = t.orig || {};
      var lT = layTues[tIdx] || {};
      var nomeCompleto = String(to.nome || 'TUE').trim();
      var ln = nomeCompleto.toLowerCase();
      var circTag = (mapaCirc.tues[tIdx] && mapaCirc.tues[tIdx].tag) ? mapaCirc.tues[tIdx].tag : ('TUE' + (tIdx + 1));
      var tx, ty, salaAlvo = null;
      var temTX = lT.x !== undefined && isFinite(parseFloat(lT.x));
      var temTY = lT.y !== undefined && isFinite(parseFloat(lT.y));
      if (temTX && temTY) {
        tx = Math.max(8, Math.round(parseFloat(lT.x) * escala));
        ty = Math.max(8, Math.round(parseFloat(lT.y) * escala));
      } else {
        var alvoTipo = ln.indexOf('chuveiro') >= 0 ? 'banheiro'
          : (ln.indexOf('forno') >= 0 || ln.indexOf('micro') >= 0 || ln.indexOf('torneira') >= 0) ? 'cozinha'
          : ln.indexOf('lavar') >= 0 ? 'servico'
          : (ln.indexOf('ar-cond') >= 0 || ln.indexOf('ar cond') >= 0 || ln.indexOf('split') >= 0) ? 'quarto' : '';
        if (alvoTipo) {
          for (var si = 0; si < comodos.length; si++) {
            if (comodos[si].tipo === alvoTipo) { salaAlvo = comodos[si]; break; }
          }
        }
        if (!salaAlvo) salaAlvo = comodos[0];
        var rawTueLx = 10;
        var rawTueLy = clamp(salaAlvo.ph * (0.42 + (tIdx % 3) * 0.18), 32, Math.max(32, salaAlvo.ph - 26));
        var absTue = salaAlvo.aberturas || aberturasPadraoComodo(salaAlvo.tipo, salaAlvo.larg, salaAlvo.comp);
        var ocupTue = intsPorComodoLocal[salaAlvo.origIdx] || [];
        var desvTue = desviarPontoDeAberturas(rawTueLx, rawTueLy, salaAlvo.pw, salaAlvo.ph, absTue, ocupTue, escala);
        ocupTue.push({ x: desvTue.x, y: desvTue.y });
        intsPorComodoLocal[salaAlvo.origIdx] = ocupTue;
        tx = +(salaAlvo.px + desvTue.x).toFixed(2);
        ty = +(salaAlvo.py + desvTue.y).toFixed(2);
      }
      derivacoesRot.push({
        id: 'TUE_' + tIdx,
        tipo: 'tue',
        tag: circTag,
        cor: corCircuitoConduite(circTag, 'tue', tIdx),
        origIdx: salaAlvo ? salaAlvo.origIdx : -1,
        comodo: salaAlvo ? salaAlvo.nome : '',
        parede: 'esq',
        x: pad + tx,
        y: pad + ty,
        raio: 6.5
      });
    });

    // Fase 4B: interruptores automáticos (1 simples por ponto de luz) + interruptores salvos no layout
    var intsLayout = (lay && Array.isArray(lay.interruptores)) ? lay.interruptores.slice() : [];
    var cmdsComInt = Object.create(null);
    intsLayout.forEach(function (it) {
      if (it && it.cmd) {
        String(it.cmd).toLowerCase().split(',').forEach(function (lt) {
          var k = lt.trim();
          if (k) cmdsComInt[k] = true;
        });
      }
    });
    comodos.forEach(function (c, idxSala) {
      if (c.ilumVA <= 0) return;
      var cmdL = LETRAS_CMD[idxSala % LETRAS_CMD.length];
      if (cmdsComInt[cmdL]) return;
      var absI = c.aberturas || aberturasPadraoComodo(c.tipo, c.larg, c.comp);
      var pAuto = posicionarInterruptorAutomatico(c, absI, qdcPx, qdcPy, escala);
      intsLayout.push({
        id: 'INT_AUTO_' + c.origIdx,
        tipo: 'simples',
        cmd: cmdL,
        circ: mapaCirc.ilum || 'C1',
        origIdx: c.origIdx,
        parede: pAuto.parede,
        x: pAuto.x,
        y: pAuto.y,
        auto: true
      });
      cmdsComInt[cmdL] = true;
    });

    intsLayout.forEach(function (it, iIdx) {
      if (!it) return;
      var ipx = Math.max(0, +(num(it.x, 0.3) * escala).toFixed(2));
      var ipy = Math.max(0, +(num(it.y, 0.3) * escala).toFixed(2));
      var circStr = it.circ || mapaCirc.ilum || 'C1';
      derivacoesRot.push({
        id: it.id || ('INT_' + iIdx),
        tipo: 'int',
        intTipo: it.tipo || 'simples',
        tag: circStr,
        cor: corCircuitoConduite(circStr, 'ilum', 0),
        cmd: String(it.cmd || 'a').trim(),
        origIdx: it.origIdx !== undefined ? it.origIdx : -1,
        parede: it.parede || '',
        x: pad + ipx,
        y: pad + ipy,
        raio: 6
      });
    });

    // Caixas auxiliares salvas no layout (se houver)
    var caixasAuxRot = (lay && Array.isArray(lay.caixasAuxiliares)) ? lay.caixasAuxiliares.map(function (ax, ai) {
      return {
        id: ax.id || ('AUX_' + ai),
        paiId: ax.paiId,
        origIdx: ax.origIdx,
        nome: ax.nome || ('Auxiliar ' + ax.paiId),
        x: pad + Math.max(0, +(num(ax.x, 0.5) * escala).toFixed(2)),
        y: pad + Math.max(0, +(num(ax.y, 0.5) * escala).toFixed(2)),
        raio: 13
      };
    }) : [];

    return rotearPlanta({
      qdc: { x: pad + qdcPx, y: pad + qdcPy, raio: 12 },
      luminarias: luminariasRot,
      caixasAuxiliares: caixasAuxRot,
      textosComodos: textosComodosRot,
      aberturas: aberturasRot,
      derivacoes: derivacoesRot,
      qdcCaixa: { x1: pad + qdcPx - 14, y1: pad + qdcPy - 14, x2: pad + qdcPx + 14, y2: pad + qdcPy + 14 },
      tag: mapaCirc.ilum || 'C1',
      cor: corCircuitoConduite(mapaCirc.ilum || 'C1', 'ilum', 0),
      mapaCabos: mapaCabos,
      mapaCircMeta: mapaCircMeta,
      visao: 'tudo',
      escala: escala
    });
  }

  /* ===================== FORMATAÇÃO DO QUANTITATIVO (TEXTO) =============== */

  function fmtBr(n, dec) {
    return Number(n || 0).toFixed(dec == null ? 1 : dec).replace('.', ',');
  }

  function formatarBlocoQuantitativo(roteamento) {
    var q = roteamento && roteamento.quantitativo;
    if (!q || !q.eletrodutos || q.eletrodutos.totalM <= 0) return '';
    var linhas = [];
    linhas.push('');
    linhas.push('〰 ELETRODUTOS NA PLANTA (ESCALA 1:50 • NBR 5410 OCUPAÇÃO MÁX. 40%)');
    (q.eletrodutos.porBitola || []).forEach(function (b) {
      if (b && b.metros > 0) {
        linhas.push('• DN ' + b.bitola + ' mm (' + b.pol + '): ' + fmtBr(b.metros, 2) + ' m');
      }
    });
    linhas.push('• Total oficial em planta (soma dos trechos): ' + fmtBr(q.eletrodutos.totalM, 2) + ' m');
    var rateio = q.eletrodutos.metrosRateioPorCircuito || q.eletrodutos.porCircuito || [];
    if (rateio.length) {
      linhas.push('• Rateio de eletroduto por circuito (material): ' +
        rateio.map(function (c) { return c.tag + ': ' + fmtBr(c.metros, 2) + ' m'; }).join(' | '));
    }

    if (q.fios && q.fios.porBitola && q.fios.porBitola.length) {
      linhas.push('');
      linhas.push('🧵 FIOS NA PLANTA (SEM FOLGA DE OBRA)');
      q.fios.porBitola.forEach(function (f) {
        linhas.push('• Cabo ' + fmtBr(f.bitola, 1) + ' mm²: ' + fmtBr(f.metros, 2) + ' m');
      });
      linhas.push('• Total de condutores: ' + fmtBr(q.fios.totalM, 2) + ' m');
    }

    if (q.caixas) {
      linhas.push('');
      linhas.push('📦 CAIXAS NA PLANTA');
      linhas.push(
        '• QDC: ' + (q.caixas.qdc || 0) +
        ' | Octogonais (teto): ' + (q.caixas.octogonal || 0) +
        ' | TUG: ' + (q.caixas.tug || 0) +
        ' | TUE: ' + (q.caixas.tue || 0) +
        ' | Interruptores: ' + (q.caixas.interruptor || 0)
      );
    }

    if (Array.isArray(roteamento.alertas) && roteamento.alertas.length) {
      linhas.push('');
      linhas.push('⚠️ ALERTAS DE ROTEAMENTO (' + roteamento.alertas.length + ')');
      roteamento.alertas.forEach(function (al) {
        linhas.push('• ' + al.detalhe);
      });
    }
    return linhas.join('\n');
  }

  return {
    ESCALA_PADRAO: ESCALA_PADRAO,
    LIMITE_PORTAS_OCTOGONO: LIMITE_PORTAS_OCTOGONO,
    ELETRODUTOS_NBR5410: ELETRODUTOS_NBR5410,
    BITOLA_CONDUITE_PADRAO: BITOLA_CONDUITE_PADRAO,
    CORES_CIRCUITO: CORES_CIRCUITO,
    METODO_MEDICAO: METODO_MEDICAO,
    corCircuitoConduite: corCircuitoConduite,
    posPadraoTug: posPadraoTug,
    orientacaoParede: orientacaoParede,
    geomAbertura: geomAbertura,
    mapearCircuitos: mapearCircuitos,
    normalizarAbertura: normalizarAbertura,
    aberturasPadraoComodo: aberturasPadraoComodo,
    areaCondutorMm2: areaCondutorMm2,
    escolherBitolaEletroduto: escolherBitolaEletroduto,
    dividirCircsEmConduites: dividirCircsEmConduites,
    dimensionarEletrodutoTrecho: dimensionarEletrodutoTrecho,
    simplificarOrtogonal: simplificarOrtogonal,
    segInterceptaCaixa: segInterceptaCaixa,
    recortarExtremosCirculo: recortarExtremosCirculo,
    avaliarInteracaoTrechos: avaliarInteracaoTrechos,
    medirComprimentoCaminhoPx: medirComprimentoCaminhoPx,
    verificarColisaoAbertura: verificarColisaoAbertura,
    desviarPontoDeAberturas: desviarPontoDeAberturas,
    posicionarInterruptorAutomatico: posicionarInterruptorAutomatico,
    rotearPlanta: rotearPlanta,
    calcularRoteamento: calcularRoteamento,
    formatarBlocoQuantitativo: formatarBlocoQuantitativo
  };
});
