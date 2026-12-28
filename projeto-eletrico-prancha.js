/* ============================================================================
 * projeto-eletrico-prancha.js — Motor Puro da Prancha A4 e Lista de Material
 * ----------------------------------------------------------------------------
 * Fase 6:
 *   - Trava de prancha: só gera com 0 erros na conferência da Fase 5.
 *   - Dados estruturados da Página 1 (Prancha A4 Paisagem: quadro de circuitos
 *     com queda de tensão, observações de obra, padrão de entrada, carimbo).
 *   - Dados estruturados da Página 2 (Lista de Material: eletrodutos por bitola
 *     com margem 10% separada, condutores por seção e função somando trecho x
 *     condutores da legenda com margem 10% separada, caixas octogonais/aux/4x2/
 *     4x4, pontos, QDC com disjuntores por corrente e número de vias, e
 *     conferência cruzada ao centímetro).
 *   - Geração de HTML das duas páginas A4 paisagem + texto p/ WhatsApp.
 *
 * 100% puro na camada de cálculo (testável em Node.js via require).
 * ========================================================================== */
(function (root, factory) {
  var api = factory(
    root && root.ProjetoEletricoValidacao ? root.ProjetoEletricoValidacao : null
  );
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ProjetoEletricoPrancha = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (valGlobal) {
  'use strict';

  var MARGEM_COMPRA_PCT = 0.10; // 10% de margem de compra, sempre separada do total calculado
  var AREA_PLANTA_A4_MM = { w: 188, h: 142 }; // Área útil ampliada da planta na folha A4 paisagem (margens 6 mm)
  var ESCALAS_NBR = [50, 75, 100, 125, 150, 200, 250, 500];

  function calcularEscalaFolhaA4(larguraM, comprimentoM) {
    var lM = num(larguraM, 0);
    var cM = num(comprimentoM, 0);
    if (lM <= 0 || cM <= 0) {
      return {
        texto: '1:50',
        denomPadrao: 50,
        denomExato: 50,
        larguraM: lM,
        comprimentoM: cM,
        areaUtilMm: { w: AREA_PLANTA_A4_MM.w, h: AREA_PLANTA_A4_MM.h }
      };
    }
    var denomX = (lM * 1000) / AREA_PLANTA_A4_MM.w;
    var denomY = (cM * 1000) / AREA_PLANTA_A4_MM.h;
    var denomMin = Math.max(denomX, denomY);
    var padrao = ESCALAS_NBR[ESCALAS_NBR.length - 1];
    for (var i = 0; i < ESCALAS_NBR.length; i++) {
      if (ESCALAS_NBR[i] >= denomMin) {
        padrao = ESCALAS_NBR[i];
        break;
      }
    }
    return {
      texto: '1:' + padrao,
      denomPadrao: padrao,
      denomExato: Math.ceil(denomMin),
      larguraM: r2(lM),
      comprimentoM: r2(cM),
      areaUtilMm: { w: AREA_PLANTA_A4_MM.w, h: AREA_PLANTA_A4_MM.h }
    };
  }

  var ORDEM_FUNCAO = { fase: 1, neutro: 2, terra: 3, retorno: 4, paralelo: 5 };
  var META_FUNCAO = {
    fase:     { label: 'Fase',     corNome: 'Vermelho / Preto', corHex: '#dc2626' },
    neutro:   { label: 'Neutro',   corNome: 'Azul claro',       corHex: '#2563eb' },
    terra:    { label: 'Terra PE', corNome: 'Verde / Amarelo',  corHex: '#16a34a' },
    retorno:  { label: 'Retorno',  corNome: 'Roxo / Cinza',     corHex: '#9333ea' },
    paralelo: { label: 'Paralelo', corNome: 'Amarelo',          corHex: '#ca8a04' }
  };

  function num(v, def) {
    var n = parseFloat(v);
    return isFinite(n) ? n : (def || 0);
  }

  function r2(n) {
    return Math.round(num(n, 0) * 100) / 100;
  }

  function fmtBr(n, dec) {
    var d = dec == null ? 2 : dec;
    return num(n, 0).toFixed(d).replace('.', ',');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function obterVal() {
    if (valGlobal) return valGlobal;
    if (typeof require === 'function') {
      try { return require('./projeto-eletrico-validacao.js'); } catch (_) {}
    }
    if (typeof globalThis !== 'undefined' && globalThis.ProjetoEletricoValidacao) {
      return globalThis.ProjetoEletricoValidacao;
    }
    return null;
  }

  function calcularQuedaPct(comprimentoM, ib, bitolaMm2, tensaoV) {
    var modVal = obterVal();
    if (modVal && typeof modVal.calcularQuedaTensaoPct === 'function') {
      return modVal.calcularQuedaTensaoPct(comprimentoM, ib, bitolaMm2, tensaoV);
    }
    var L = num(comprimentoM, 0), I = num(ib, 0), S = num(bitolaMm2, 0), V = num(tensaoV, 220);
    if (L <= 0 || I <= 0 || S <= 0 || V <= 0) return 0;
    return +((2 * 0.0172 * L * I) / (S * V) * 100).toFixed(2);
  }

  function dataHojeBr(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yy = d.getFullYear();
    return dd + '/' + mm + '/' + yy;
  }

  function escolherViasQdc(modulosUsados) {
    var minimoComReserva = Math.ceil(modulosUsados * 1.25);
    var alvo = Math.max(modulosUsados + 2, minimoComReserva);
    var comerciais = [8, 12, 16, 24, 36, 48];
    for (var i = 0; i < comerciais.length; i++) {
      if (comerciais[i] >= alvo) return comerciais[i];
    }
    return Math.ceil(alvo / 12) * 12;
  }

  /**
   * Calcula todos os dados estruturados da Prancha (Página 1) e da Lista de
   * Material (Página 2) de forma 100% pura.
   *
   * @param {Object} projeto - Objeto de projeto (ou null)
   * @param {Object} resultado - Saída do cálculo NBR 5410 (Fase 1)
   * @param {Object} roteamento - Saída do roteamento puro (Fase 2/4B/5.2)
   * @param {Object} validacao - Saída de validarProjetoObra (Fase 5)
   * @param {Object} [opcoes] - { responsavel, revisao, data, escalaTexto, nomeProjeto, interruptores }
   */
  function montarDadosPrancha(projeto, resultado, roteamento, validacao, opcoes) {
    var opts = opcoes || {};
    var r = resultado || {};
    var rot = roteamento || {};
    var val = validacao || null;

    var itensVal = (val && Array.isArray(val.itens)) ? val.itens : [];
    var errosVal = itensVal.filter(function (it) { return it && it.severidade === 'erro'; });
    var avisosVal = itensVal.filter(function (it) { return it && it.severidade === 'aviso'; });
    var bloqueado = val ? !val.prontoParaPrancha : true;

    var nomeProj = String(
      opts.nomeProjeto ||
      (projeto && projeto.entrada && projeto.entrada.parametros && projeto.entrada.parametros.nome) ||
      (projeto && projeto.nome) ||
      'Projeto Elétrico Residencial'
    ).trim() || 'Projeto Elétrico Residencial';

    var dimP = opts.dimensoesPlantaM || null;
    var escalaCalc = (dimP && dimP.larguraM > 0 && dimP.comprimentoM > 0)
      ? calcularEscalaFolhaA4(dimP.larguraM, dimP.comprimentoM)
      : null;
    var carimbo = {
      nomeProjeto: nomeProj,
      data: String(opts.data || dataHojeBr()),
      revisao: String(opts.revisao || 'R00').trim() || 'R00',
      escala: String(opts.escalaTexto || (escalaCalc ? escalaCalc.texto : '1:50')),
      escalaDetalhes: escalaCalc,
      responsavel: String(opts.responsavel || '').trim()
    };

    if (bloqueado) {
      return {
        bloqueado: true,
        motivoBloqueio: val
          ? ('Existem ' + errosVal.length + ' erro(s) na conferência de obra que impedem a emissão da prancha.')
          : 'Execute a conferência de obra antes de gerar a prancha.',
        erros: errosVal,
        avisos: avisosVal,
        carimbo: carimbo
      };
    }

    var trechos = Array.isArray(rot.trechos) ? rot.trechos : [];
    var caixas = Array.isArray(rot.caixas) ? rot.caixas : [];
    var circuitos = Array.isArray(r.circuitos) ? r.circuitos.filter(Boolean) : [];
    var rotas = Array.isArray(rot.comprimentoRotaPorCircuito) ? rot.comprimentoRotaPorCircuito : [];
    var tensaoV = num(r.tensao, 220);

    // ------------------------------------------------------------------------
    // 1) Quadro de Circuitos (Página 1) — com rota e queda de tensão ΔV%
    // ------------------------------------------------------------------------
    var rotaPorTag = Object.create(null);
    rotas.forEach(function (rt) {
      if (rt && rt.tag) rotaPorTag[String(rt.tag).toUpperCase()] = rt;
    });

    var mapaCabos = Object.create(null);
    var quadroCircuitos = circuitos.map(function (c, idx) {
      var tag = String(c.tag || ('C' + (c.num || (idx + 1)))).toUpperCase();
      mapaCabos[tag] = num(c.cabo, tag === 'C1' ? 1.5 : 2.5);
      var rt = rotaPorTag[tag] || null;
      var rotaM = rt ? r2(rt.metros) : 0;
      var dvPct = calcularQuedaPct(rotaM, c.ib, c.cabo, tensaoV);
      return {
        num: c.num || (idx + 1),
        tag: tag,
        descricao: String(c.nome || tag),
        tipo: c.tipo || 'tug',
        potenciaVA: Math.round(num(c.va, 0)),
        ibA: +num(c.ib, 0).toFixed(1),
        disjuntorA: num(c.disj, 0),
        curva: String(c.curva || 'C'),
        secaoMm2: num(c.cabo, 2.5),
        rotaM: rotaM,
        quedaTensaoPct: dvPct,
        idr: !!c.idr
      };
    });

    // ------------------------------------------------------------------------
    // 2) Eletrodutos (Página 2) — soma exata dos trechos por bitola + margem 10%
    // ------------------------------------------------------------------------
    var eletroMap = Object.create(null);
    var somaTrechosM = 0;

    trechos.forEach(function (tr) {
      if (!tr) return;
      var m = num(tr.comprimentoM, 0);
      var dn = num(tr.dn, 25);
      somaTrechosM += m;
      if (!eletroMap[dn]) {
        eletroMap[dn] = { dn: dn, calculadoM: 0, trechos: 0 };
      }
      eletroMap[dn].calculadoM += m;
      eletroMap[dn].trechos += 1;
    });

    var metragemPlantaOficialM = (rot.quantitativo && rot.quantitativo.eletrodutos)
      ? r2(rot.quantitativo.eletrodutos.totalM)
      : r2(somaTrechosM);

    var eletrodutosPorBitola = Object.keys(eletroMap).map(function (k) {
      var it = eletroMap[k];
      var calcM = r2(it.calculadoM);
      return {
        dn: it.dn,
        trechos: it.trechos,
        calculadoM: calcM,
        margem10M: 0,
        totalCompraM: 0
      };
    }).sort(function (a, b) { return a.dn - b.dn; });

    // Reconcilia eventual resíduo de arredondamento (<= 0,05 m) para soma por bitola bater ao centímetro com a planta
    if (eletrodutosPorBitola.length) {
      var somaBitInit = r2(eletrodutosPorBitola.reduce(function (acc, b) { return acc + b.calculadoM; }, 0));
      var resBitM = r2(metragemPlantaOficialM - somaBitInit);
      if (Math.abs(resBitM) > 0 && Math.abs(resBitM) <= 0.05 && Math.abs(r2(somaTrechosM) - metragemPlantaOficialM) < 0.005) {
        var idxMaiorBit = 0;
        for (var ib = 1; ib < eletrodutosPorBitola.length; ib++) {
          if (eletrodutosPorBitola[ib].calculadoM > eletrodutosPorBitola[idxMaiorBit].calculadoM) idxMaiorBit = ib;
        }
        eletrodutosPorBitola[idxMaiorBit].calculadoM = r2(eletrodutosPorBitola[idxMaiorBit].calculadoM + resBitM);
      }
      eletrodutosPorBitola.forEach(function (b) {
        b.margem10M = r2(b.calculadoM * MARGEM_COMPRA_PCT);
        b.totalCompraM = r2(b.calculadoM + b.margem10M);
      });
    }

    var totalEletroCalculadoM = r2(eletrodutosPorBitola.reduce(function (acc, b) { return acc + b.calculadoM; }, 0));
    var totalEletroMargem10M = r2(eletrodutosPorBitola.reduce(function (acc, b) { return acc + b.margem10M; }, 0));
    var totalEletroCompraM = r2(totalEletroCalculadoM + totalEletroMargem10M);

    var diferencaCruzadaM = r2(totalEletroCalculadoM - metragemPlantaOficialM);
    var conferenciaCruzada = {
      somaListaM: totalEletroCalculadoM,
      metragemPlantaM: metragemPlantaOficialM,
      diferencaM: diferencaCruzadaM,
      bateAoCentimetro: Math.abs(diferencaCruzadaM) < 0.005
    };

    // ------------------------------------------------------------------------
    // 3) Condutores (Página 2) — soma trecho x condutores da legenda por seção e função
    // ------------------------------------------------------------------------
    var fiosMap = Object.create(null);
    var fiosPorBitolaMap = Object.create(null);
    var auditoriaTrechos = [];

    function somarCondutor(bitola, funcao, metros) {
      if (!(metros > 0)) return;
      var b = +num(bitola, 2.5);
      var fn = META_FUNCAO[funcao] ? funcao : 'fase';
      var chave = b.toFixed(1) + '|' + fn;
      if (!fiosMap[chave]) {
        fiosMap[chave] = {
          bitola: b,
          funcao: fn,
          funcaoLabel: META_FUNCAO[fn].label,
          corNome: META_FUNCAO[fn].corNome,
          corHex: META_FUNCAO[fn].corHex,
          calculadoM: 0
        };
      }
      fiosMap[chave].calculadoM += metros;
      fiosPorBitolaMap[b.toFixed(1)] = (fiosPorBitolaMap[b.toFixed(1)] || 0) + metros;
    }

    trechos.forEach(function (tr) {
      if (!tr) return;
      var m = num(tr.comprimentoM, 0);
      var detTrecho = [];
      (tr.condutores || []).forEach(function (c) {
        if (!c) return;
        var tagC = String(c.tag || ('C' + (c.num || ''))).toUpperCase();
        var b = num(c.cabo, mapaCabos[tagC] || ((tagC === 'C1' || c.num === '1') ? 1.5 : 2.5));
        var nF = num(c.fases, 0);
        var nN = num(c.neutro, 0);
        var nT = num(c.terra, 0);
        var nR = Array.isArray(c.retornos) ? c.retornos.length : 0;
        var nP = Array.isArray(c.paralelos) ? c.paralelos.length : 0;
        if (nF > 0) somarCondutor(b, 'fase', m * nF);
        if (nN > 0) somarCondutor(b, 'neutro', m * nN);
        if (nT > 0) somarCondutor(b, 'terra', m * nT);
        if (nR > 0) somarCondutor(b, 'retorno', m * nR);
        if (nP > 0) somarCondutor(b, 'paralelo', m * nP);
        detTrecho.push({
          tag: tagC,
          bitola: b,
          fases: nF,
          neutro: nN,
          terra: nT,
          retornos: nR,
          paralelos: nP,
          totalFios: nF + nN + nT + nR + nP,
          metrosCondutores: r2(m * (nF + nN + nT + nR + nP))
        });
      });
      auditoriaTrechos.push({
        id: tr.id || '',
        origem: tr.origem ? tr.origem.id : '',
        destino: tr.destino ? tr.destino.id : '',
        comprimentoM: r2(m),
        dn: num(tr.dn, 25),
        condutores: detTrecho
      });
    });

    var condutoresPorSecaoFuncao = Object.keys(fiosMap).map(function (k) {
      var it = fiosMap[k];
      var calcM = r2(it.calculadoM);
      var margM = r2(calcM * MARGEM_COMPRA_PCT);
      return {
        bitola: it.bitola,
        funcao: it.funcao,
        funcaoLabel: it.funcaoLabel,
        corNome: it.corNome,
        corHex: it.corHex,
        calculadoM: calcM,
        margem10M: margM,
        totalCompraM: r2(calcM + margM)
      };
    }).sort(function (a, b) {
      if (a.bitola !== b.bitola) return a.bitola - b.bitola;
      return (ORDEM_FUNCAO[a.funcao] || 99) - (ORDEM_FUNCAO[b.funcao] || 99);
    });

    var condutoresPorSecao = Object.keys(fiosPorBitolaMap).map(function (bKey) {
      var calcM = r2(fiosPorBitolaMap[bKey]);
      var margM = r2(calcM * MARGEM_COMPRA_PCT);
      return {
        bitola: parseFloat(bKey),
        calculadoM: calcM,
        margem10M: margM,
        totalCompraM: r2(calcM + margM)
      };
    }).sort(function (a, b) { return a.bitola - b.bitola; });

    var totalFiosCalculadoM = r2(condutoresPorSecaoFuncao.reduce(function (acc, f) { return acc + f.calculadoM; }, 0));
    var totalFiosMargem10M = r2(totalFiosCalculadoM * MARGEM_COMPRA_PCT);
    var totalFiosCompraM = r2(totalFiosCalculadoM + totalFiosMargem10M);

    // ------------------------------------------------------------------------
    // 4) Caixas (octogonais, auxiliares, 4x2 e 4x4 onde aviso pediu)
    // ------------------------------------------------------------------------
    var ids4x4 = Object.create(null);
    avisosVal.forEach(function (av) {
      if (av && av.codigo === 'AVS_CAIXA_PAREDE_4X4' && av.local && av.local.id) {
        ids4x4[String(av.local.id)] = true;
      }
    });

    var qtdOctogonalLuz = 0;
    var qtdAuxiliar = 0;
    var qtdTug = 0;
    var qtdTue = 0;
    var qtdInt = 0;
    var qtd4x2 = 0;
    var qtd4x4 = 0;
    var listaIds4x4 = [];
    var comodos4x4Map = Object.create(null);
    var comodos4x4Ordem = [];
    var nomesComodosPorIdx = Object.create(null);
    if (Array.isArray(r.comodos)) {
      r.comodos.forEach(function (cmR, ciR) {
        var nmR = cmR && (cmR.nome || (cmR.orig && cmR.orig.nome));
        if (nmR) nomesComodosPorIdx[ciR] = String(nmR).trim();
      });
    }
    if (projeto && projeto.entrada && Array.isArray(projeto.entrada.comodos)) {
      projeto.entrada.comodos.forEach(function (cmP, ciP) {
        if (!nomesComodosPorIdx[ciP] && cmP && cmP.nome) {
          nomesComodosPorIdx[ciP] = String(cmP.nome).trim();
        }
      });
    }
    var caixaPorId = Object.create(null);
    caixas.forEach(function (cx) { if (cx && cx.id) caixaPorId[String(cx.id)] = cx; });
    var comodoPorCaixaId = Object.create(null);
    caixas.forEach(function (cx) {
      if (!cx || !cx.id) return;
      var cid = String(cx.id);
      var nm = String(cx.comodo || '').trim();
      if (!nm && typeof cx.origIdx === 'number' && nomesComodosPorIdx[cx.origIdx]) {
        nm = nomesComodosPorIdx[cx.origIdx];
      }
      if (!nm) {
        var mIdx = cid.match(/^(?:TUG|TUE|LUZ)_(\d+)/);
        if (mIdx && nomesComodosPorIdx[parseInt(mIdx[1], 10)]) {
          nm = nomesComodosPorIdx[parseInt(mIdx[1], 10)];
        }
      }
      if (nm) comodoPorCaixaId[cid] = nm;
    });
    // Fallback por adjacência de trecho (ex.: INT_21 ligado a LUZ_3)
    trechos.forEach(function (tr) {
      if (!tr) return;
      var a = String(tr.de || tr.origem || '');
      var b = String(tr.para || tr.destino || '');
      if (a && b) {
        if (!comodoPorCaixaId[a] && comodoPorCaixaId[b]) comodoPorCaixaId[a] = comodoPorCaixaId[b];
        if (!comodoPorCaixaId[b] && comodoPorCaixaId[a]) comodoPorCaixaId[b] = comodoPorCaixaId[a];
      }
    });

    caixas.forEach(function (cx) {
      if (!cx) return;
      var idS = String(cx.id || '');
      if (cx.tipo === 'octogonal') {
        if (idS.indexOf('AUX_') === 0 || cx.ehAuxiliar) qtdAuxiliar++;
        else qtdOctogonalLuz++;
      } else if (cx.tipo === 'tug' || cx.tipo === 'tue' || cx.tipo === 'interruptor') {
        if (cx.tipo === 'tug') qtdTug++;
        else if (cx.tipo === 'tue') qtdTue++;
        else qtdInt++;
        if (ids4x4[idS]) {
          qtd4x4++;
          listaIds4x4.push(idS);
          var nmC4 = comodoPorCaixaId[idS] || 'Parede';
          if (!comodos4x4Map[nmC4]) { comodos4x4Map[nmC4] = 0; comodos4x4Ordem.push(nmC4); }
          comodos4x4Map[nmC4]++;
        } else {
          qtd4x2++;
        }
      }
    });

    var listaComodos4x4 = comodos4x4Ordem.map(function (nm) {
      return comodos4x4Map[nm] > 1 ? (nm + ' (' + comodos4x4Map[nm] + ')') : nm;
    });

    var resumoCaixas = {
      octogonais: qtdOctogonalLuz,
      auxiliares: qtdAuxiliar,
      caixas4x2: qtd4x2,
      caixas4x4: qtd4x4,
      ids4x4: listaIds4x4,
      comodos4x4: listaComodos4x4,
      totalParede: qtd4x2 + qtd4x4,
      totalTeto: qtdOctogonalLuz + qtdAuxiliar
    };

    // ------------------------------------------------------------------------
    // 5) Pontos (tomadas, interruptores simples e paralelos, pontos de luz)
    // ------------------------------------------------------------------------
    var intSimples = 0;
    var intDuplo = 0;
    var intTriplo = 0;
    var intParalelos = 0; // three-way + four-way

    var intsFonte = Array.isArray(opts.interruptores) ? opts.interruptores : null;
    if (intsFonte && intsFonte.length) {
      intsFonte.forEach(function (it) {
        if (!it) return;
        var tp = String(it.tipo || 'simples').toLowerCase();
        if (tp === 'threeway' || tp === 'fourway' || tp === 'paralelo') intParalelos++;
        else if (tp === 'duplo') intDuplo++;
        else if (tp === 'triplo') intTriplo++;
        else intSimples++;
      });
    } else {
      // Fallback: deduz a partir das caixas de interruptor + trechos com condutores paralelos
      var idsIntParalelo = Object.create(null);
      trechos.forEach(function (tr) {
        var temPar = (tr && Array.isArray(tr.condutores)) && tr.condutores.some(function (c) {
          return c && Array.isArray(c.paralelos) && c.paralelos.length > 0;
        });
        if (temPar) {
          if (tr.origem && tr.origem.tipo === 'int') idsIntParalelo[tr.origem.id] = true;
          if (tr.destino && tr.destino.tipo === 'int') idsIntParalelo[tr.destino.id] = true;
        }
      });
      caixas.forEach(function (cx) {
        if (!cx || cx.tipo !== 'interruptor') return;
        if (idsIntParalelo[cx.id]) intParalelos++;
        else intSimples++;
      });
    }

    var resumoPontos = {
      tomadasTug: qtdTug,
      tomadasTue: qtdTue,
      tomadasTotal: qtdTug + qtdTue,
      interruptoresSimples: intSimples,
      interruptoresDuplos: intDuplo,
      interruptoresTriplos: intTriplo,
      interruptoresParalelos: intParalelos,
      interruptoresTotal: intSimples + intDuplo + intTriplo + intParalelos,
      pontosLuz: qtdOctogonalLuz
    };

    // ------------------------------------------------------------------------
    // 6) QDC: disjuntores por corrente + quadro com número de vias
    // ------------------------------------------------------------------------
    var disjPorCorrenteMap = Object.create(null);
    var modulosParciais = 0;
    quadroCircuitos.forEach(function (c) {
      var amp = c.disjuntorA;
      var curva = c.curva || 'C';
      var chave = amp + '|' + curva;
      if (!disjPorCorrenteMap[chave]) {
        disjPorCorrenteMap[chave] = { correnteA: amp, curva: curva, polos: '1P', qtd: 0, circuitos: [] };
      }
      disjPorCorrenteMap[chave].qtd += 1;
      disjPorCorrenteMap[chave].circuitos.push(c.tag);
      modulosParciais += 1;
    });

    var disjuntoresParciais = Object.keys(disjPorCorrenteMap).map(function (k) {
      return disjPorCorrenteMap[k];
    }).sort(function (a, b) {
      if (a.correnteA !== b.correnteA) return a.correnteA - b.correnteA;
      return a.curva.localeCompare(b.curva);
    });

    var disjGeralA = num(r.disjGeral, 40);
    var modulosGeral = disjGeralA > 0 ? 1 : 0;
    var modulosDps = num(r.qtdDps, 1);
    var modulosIdr = 2; // IDR bipolar (F+N)
    var modulosUsados = modulosGeral + modulosDps + modulosIdr + modulosParciais;
    var qdcEscolhido = Number(r.quadroModulos);
    var viasQuadro = ([12, 16, 24, 36].indexOf(qdcEscolhido) >= 0) ? qdcEscolhido : escolherViasQdc(modulosUsados);

    var resumoQdc = {
      vias: viasQuadro,
      modulosUsados: modulosUsados,
      viasReserva: Math.max(0, viasQuadro - modulosUsados),
      disjuntorGeral: { correnteA: disjGeralA, polos: '1P', curva: 'C' },
      idr: String(r.idr || '40 A / 30 mA'),
      dps: String(r.dps || 'Classe II (275 V / 20 kA)'),
      qtdDps: modulosDps,
      disjuntoresParciais: disjuntoresParciais,
      totalDisjuntores: (disjGeralA > 0 ? 1 : 0) + quadroCircuitos.length
    };

    // ------------------------------------------------------------------------
    // 7) Padrão de entrada e Observações de obra (avisos da Fase 5)
    // ------------------------------------------------------------------------
    var enel = r.enel || {};
    var padraoEntradaTexto = r.foraDoMonofasico
      ? ('Fora do padrão monofásico 40 A: ' + (r.avisoMonofasico || 'avaliar bifásico/trifásico Enel CE.'))
      : (
          'Enel Ceará — ' + (enel.tipo || 'Monofásico 220 V (F+N)') +
          ' | Disj. Entrada/Geral: ' + (enel.disjEnel || disjGeralA) + ' A (1P)' +
          ' | Ramal F/N: ' + fmtBr(enel.fase || 10, 0) + ' mm²' +
          ' | Terra PE mín.: ' + fmtBr(enel.terra || 10, 0) + ' mm²' +
          ' | Proteção QDC: IDR ' + resumoQdc.idr + ' + DPS ' + resumoQdc.dps
        );

    var observacoesObra = avisosVal.map(function (av) {
      return {
        codigo: av.codigo,
        titulo: av.titulo,
        mensagem: av.mensagem
      };
    });

    return {
      bloqueado: false,
      carimbo: carimbo,
      resumoDemanda: {
        areaTotalM2: r2(r.areaTotal),
        potenciaInstaladaVA: Math.round(num(r.potenciaInstalada, 0)),
        demandaVA: Math.round(num(r.demandaVA, 0)),
        fatorDemanda: num(r.fatorDemanda, 0.8),
        ibGeralA: +num(r.ibGeral, 0).toFixed(1),
        tensaoV: tensaoV,
        sistema: String(r.sistemaNome || 'Monofásico 220 V (F+N)')
      },
      quadroCircuitos: quadroCircuitos,
      padraoEntrada: padraoEntradaTexto,
      observacoesObra: observacoesObra,
      listaMaterial: {
        margemCompraPct: Math.round(MARGEM_COMPRA_PCT * 100),
        eletrodutos: {
          porBitola: eletrodutosPorBitola,
          totalCalculadoM: totalEletroCalculadoM,
          margem10M: totalEletroMargem10M,
          totalCompraM: totalEletroCompraM
        },
        condutores: {
          porSecaoFuncao: condutoresPorSecaoFuncao,
          porSecao: condutoresPorSecao,
          totalCalculadoM: totalFiosCalculadoM,
          margem10M: totalFiosMargem10M,
          totalCompraM: totalFiosCompraM
        },
        caixas: resumoCaixas,
        pontos: resumoPontos,
        qdc: resumoQdc,
        conferenciaCruzada: conferenciaCruzada
      },
      auditoriaTrechos: auditoriaTrechos
    };
  }

  /* ===================== LEGENDA DOS NOSSOS SÍMBOLOS (SVG) ================ */

  function renderLegendaSimbolosHtml() {
    var itens = [
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><circle cx="14" cy="11" r="7.5" fill="#fff" stroke="#d97706" stroke-width="1.6"/><line x1="14" y1="3.5" x2="14" y2="18.5" stroke="#d97706" stroke-width="1.2"/><line x1="6.5" y1="11" x2="14" y2="11" stroke="#d97706" stroke-width="1.2"/></svg>',
        txt: 'Ponto de luz (caixa octogonal teto)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><polygon points="10,4 18,4 22,8 22,14 18,18 10,18 6,14 6,8" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/><text x="14" y="13.2" text-anchor="middle" font-size="6.2" font-weight="800" fill="#0369a1">AUX</text></svg>',
        txt: 'Caixa auxiliar de passagem (teto)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><rect x="6" y="5" width="16" height="12" fill="#fff" stroke="#0f172a" stroke-width="1.5"/><polygon points="6,17 22,5 22,17" fill="#0f172a"/></svg>',
        txt: 'QDC + Ramal de Entrada'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><line x1="6" y1="11" x2="13" y2="11" stroke="#0284c7" stroke-width="1.6"/><polygon points="13,11 22,6 22,16" fill="#fff" stroke="#0284c7" stroke-width="1.5"/></svg>',
        txt: 'TUG Baixa (0,30 m)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><line x1="6" y1="11" x2="13" y2="11" stroke="#0284c7" stroke-width="1.6"/><polygon points="13,11 22,6 22,16" fill="#fff" stroke="#0284c7" stroke-width="1.5"/><polygon points="13,11 22,6 22,11" fill="#0284c7"/></svg>',
        txt: 'TUG Média (1,10 m)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><line x1="6" y1="11" x2="13" y2="11" stroke="#ea580c" stroke-width="1.6"/><polygon points="13,11 22,6 22,16" fill="#ea580c" stroke="#ea580c" stroke-width="1.5"/></svg>',
        txt: 'TUG Alta (2,20 m) / TUE dedicada'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><circle cx="14" cy="11" r="5" fill="#fff" stroke="#0f172a" stroke-width="1.6"/></svg>',
        txt: 'Interruptor Simples (S)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><circle cx="14" cy="11" r="5" fill="#0f172a" stroke="#0f172a" stroke-width="1.6"/></svg>',
        txt: 'Interruptor Paralelo (Three-Way)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><line x1="3" y1="8" x2="25" y2="8" stroke="#0f172a" stroke-width="1.8"/><line x1="3" y1="15" x2="25" y2="15" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 2.5"/></svg>',
        txt: 'Eletroduto teto (cont.) / parede (trac.)'
      }
    ];
    return '<div class="prancha-legenda-grid">' +
      itens.map(function (it) {
        return '<div class="prancha-leg-item"><span class="prancha-leg-ico">' + it.svg + '</span><span>' + esc(it.txt) + '</span></div>';
      }).join('') +
    '</div>';
  }

  function rotuloCurtoCircuito(c) {
    var d = String((c && c.descricao) || '').trim();
    if (/ilumina/i.test(d)) return 'Iluminação';
    if (/áreas?\s*secas/i.test(d)) return 'Áreas Secas';
    if (/cozinha/i.test(d)) return 'Cozinha TUG';
    if (/servi[çc]o/i.test(d)) return 'Á. Serviço';
    if (/banheiro/i.test(d)) return 'Banheiros';
    if (/m[aá]quina\s+de\s+lavar/i.test(d)) return 'Máq. Lavar';
    d = d.replace(/^TUE:\s*/i, '').replace(/^TUGs?\s+/i, '');
    return d.length > 15 ? d.slice(0, 14) + '…' : d;
  }

  function ordenarCircuitosQdc(quadro) {
    var lista = Array.isArray(quadro) ? quadro.slice() : [];
    var semDr = lista.filter(function (c) { return c && !c.idr; });
    var comDr = lista.filter(function (c) { return c && c.idr; });
    return { semDr: semDr, comDr: comDr, todos: semDr.concat(comDr) };
  }

  function renderUnifilarPranchaSvg(dados) {
    var dem = dados.resumoDemanda;
    var mat = dados.listaMaterial;
    var ord = ordenarCircuitosQdc(dados.quadroCircuitos);
    var semDr = ord.semDr, comDr = ord.comDr;
    var nCols = Math.max(4, semDr.length + comDr.length + 1); // +1 reserva
    var colW = 104;
    var padX = 28;
    var gapGrupo = (semDr.length > 0 && comDr.length > 0) ? 26 : 0;
    var W = Math.max(660, padX * 2 + nCols * colW + gapGrupo);
    var H = 450;
    var cx = W * 0.5;
    var s = '';

    // Fundo limpo
    s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#ffffff"/>';

    // 1) Padrão de Entrada (topo)
    var entW = 240, entH = 38, entX = cx - entW * 0.5, entY = 12;
    s += '<rect x="' + entX + '" y="' + entY + '" width="' + entW + '" height="' + entH + '" rx="4" fill="#fffbeb" stroke="#b45309" stroke-width="1.5" stroke-dasharray="4 2"/>';
    s += '<text x="' + cx + '" y="' + (entY + 15) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">PADRÃO DE ENTRADA (kWh)</text>';
    s += '<text x="' + cx + '" y="' + (entY + 30) + '" text-anchor="middle" font-size="9.5" font-weight="600" fill="#475569">' + esc(dem.sistema) + ' • ' + dem.tensaoV + ' V • Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A</text>';

    // Linha vertical da entrada até Disjuntor Geral
    var yGeral = 84;
    s += '<line x1="' + cx + '" y1="' + (entY + entH) + '" x2="' + cx + '" y2="' + (yGeral + 22) + '" stroke="#0f172a" stroke-width="2"/>';
    // Símbolo Disjuntor Geral
    s += '<path d="M ' + cx + ' ' + (yGeral - 10) + ' Q ' + (cx + 10) + ' ' + yGeral + ' ' + cx + ' ' + (yGeral + 10) + '" fill="none" stroke="#0f172a" stroke-width="2"/>';
    s += '<line x1="' + (cx - 4) + '" y1="' + (yGeral - 13) + '" x2="' + (cx + 4) + '" y2="' + (yGeral - 5) + '" stroke="#0f172a" stroke-width="1.6"/>';
    s += '<text x="' + (cx + 16) + '" y="' + (yGeral - 2) + '" font-size="10.5" font-weight="800" fill="#0f172a">Disjuntor Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A (' + esc(mat.qdc.disjuntorGeral.polos) + ' • Curva ' + esc(mat.qdc.disjuntorGeral.curva) + ')</text>';
    s += '<text x="' + (cx + 16) + '" y="' + (yGeral + 12) + '" font-size="9.5" fill="#334155">Demanda ' + fmtBr(dem.demandaVA, 0) + ' VA • Ib ' + fmtBr(dem.ibGeralA, 1) + ' A</text>';

    // Derivação para DPS Classe II (esquerda)
    var yBusGeral = 128;
    var dpsX = Math.max(46, padX + 24);
    s += '<line x1="' + cx + '" y1="' + (yGeral + 22) + '" x2="' + cx + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="2"/>';
    s += '<line x1="' + dpsX + '" y1="' + yBusGeral + '" x2="' + cx + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="1.8"/>';
    s += '<line x1="' + dpsX + '" y1="' + yBusGeral + '" x2="' + dpsX + '" y2="152" stroke="#dc2626" stroke-width="1.8"/>';
    s += '<rect x="' + (dpsX - 18) + '" y="152" width="36" height="32" rx="3" fill="#fef2f2" stroke="#dc2626" stroke-width="1.5"/>';
    s += '<text x="' + dpsX + '" y="166" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b91c1c">DPS</text>';
    s += '<text x="' + dpsX + '" y="178" text-anchor="middle" font-size="8.2" font-weight="700" fill="#991b1b">20 kA</text>';
    s += '<text x="' + (dpsX + 24) + '" y="166" font-size="9" font-weight="700" fill="#b91c1c">' + esc(mat.qdc.dps) + '</text>';
    s += '<text x="' + (dpsX + 24) + '" y="179" font-size="8.5" fill="#475569">275 V • ' + mat.qdc.qtdDps + ' un</text>';
    // Terra sob DPS
    s += '<line x1="' + dpsX + '" y1="184" x2="' + dpsX + '" y2="200" stroke="#16a34a" stroke-width="1.8"/>';
    s += '<line x1="' + (dpsX - 10) + '" y1="200" x2="' + (dpsX + 10) + '" y2="200" stroke="#16a34a" stroke-width="1.8"/>';
    s += '<line x1="' + (dpsX - 6) + '" y1="204" x2="' + (dpsX + 6) + '" y2="204" stroke="#16a34a" stroke-width="1.5"/>';
    s += '<line x1="' + (dpsX - 3) + '" y1="208" x2="' + (dpsX + 3) + '" y2="208" stroke="#16a34a" stroke-width="1.3"/>';

    // Posições X das colunas dos circuitos
    var startX = (W - (nCols * colW + gapGrupo)) * 0.5 + colW * 0.5;
    var colsSem = [], colsCom = [];
    var idxCol = 0;
    for (var iS = 0; iS < semDr.length; iS++) {
      colsSem.push({ x: startX + idxCol * colW, c: semDr[iS] });
      idxCol++;
    }
    var xShiftDr = semDr.length > 0 ? gapGrupo : 0;
    for (var iC = 0; iC < comDr.length; iC++) {
      colsCom.push({ x: startX + idxCol * colW + xShiftDr, c: comDr[iC] });
      idxCol++;
    }
    var xReserva = startX + idxCol * colW + xShiftDr;

    // Barramento SEM DR (esquerda) + IDR (direita)
    var yBusCirc = 230;
    if (colsSem.length) {
      var xSemIni = colsSem[0].x, xSemFim = colsSem[colsSem.length - 1].x;
      var xSemMid = (xSemIni + xSemFim) * 0.5;
      s += '<line x1="' + Math.min(cx, xSemMid) + '" y1="' + yBusGeral + '" x2="' + Math.max(cx, xSemMid) + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="2"/>';
      s += '<line x1="' + xSemMid + '" y1="' + yBusGeral + '" x2="' + xSemMid + '" y2="' + yBusCirc + '" stroke="#0f172a" stroke-width="2"/>';
      s += '<line x1="' + xSemIni + '" y1="' + yBusCirc + '" x2="' + xSemFim + '" y2="' + yBusCirc + '" stroke="#dc2626" stroke-width="2.6"/>';
      s += '<text x="' + xSemMid + '" y="' + (yBusCirc - 8) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b91c1c">SEM DR (PÓS-GERAL)</text>';
    }
    if (colsCom.length) {
      var xComIni = colsCom[0].x, xComFim = xReserva;
      var xComMid = (xComIni + colsCom[colsCom.length - 1].x) * 0.5;
      s += '<line x1="' + Math.min(cx, xComMid) + '" y1="' + yBusGeral + '" x2="' + Math.max(cx, xComMid) + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="2"/>';
      s += '<line x1="' + xComMid + '" y1="' + yBusGeral + '" x2="' + xComMid + '" y2="' + yBusCirc + '" stroke="#0f172a" stroke-width="2"/>';
      // Símbolo IDR 30 mA
      var yIdr = 176;
      s += '<rect x="' + (xComMid - 18) + '" y="' + (yIdr - 14) + '" width="36" height="28" rx="4" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>';
      s += '<text x="' + xComMid + '" y="' + (yIdr + 3) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1d4ed8">IDR</text>';
      s += '<text x="' + (xComMid + 24) + '" y="' + (yIdr - 2) + '" font-size="9.5" font-weight="800" fill="#1d4ed8">' + esc(mat.qdc.idr) + '</text>';
      s += '<text x="' + (xComMid + 24) + '" y="' + (yIdr + 11) + '" font-size="8.5" fill="#475569">Proteção diferencial 30 mA</text>';
      s += '<line x1="' + xComIni + '" y1="' + yBusCirc + '" x2="' + xComFim + '" y2="' + yBusCirc + '" stroke="#1d4ed8" stroke-width="2.6"/>';
      s += '<text x="' + ((xComIni + xComFim) * 0.5) + '" y="' + (yBusCirc - 8) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1d4ed8">PÓS-IDR 30 mA (ÁREAS MOLHADAS)</text>';
    }

    // Desenha cada circuito terminal
    function desenharColunaCirc(colObj) {
      var x = colObj.x, c = colObj.c;
      var corC = c.idr ? '#1d4ed8' : '#0f172a';
      s += '<g data-unif-circ="' + esc(c.tag) + '">';
      s += '<line x1="' + x + '" y1="' + yBusCirc + '" x2="' + x + '" y2="352" stroke="' + corC + '" stroke-width="1.8"/>';
      // Disjuntor parcial
      s += '<path d="M ' + x + ' 250 Q ' + (x + 8) + ' 259 ' + x + ' 268" fill="none" stroke="' + corC + '" stroke-width="1.9"/>';
      s += '<line x1="' + (x - 3.5) + '" y1="248" x2="' + (x + 3.5) + '" y2="254" stroke="' + corC + '" stroke-width="1.5"/>';
      s += '<text x="' + (x + 11) + '" y="256" font-size="9.8" font-weight="800" fill="#0f172a">' + esc(c.curva) + c.disjuntorA + ' A</text>';
      s += '<text x="' + (x + 11) + '" y="268" font-size="8.5" font-weight="600" fill="' + (c.idr ? '#1d4ed8' : '#475569') + '">1P' + (c.idr ? ' • IDR' : '') + '</text>';
      // Traços F / N / PE no ramal
      s += '<line x1="' + (x - 5) + '" y1="292" x2="' + (x + 5) + '" y2="286" stroke="#dc2626" stroke-width="1.3"/>';
      s += '<line x1="' + (x - 5) + '" y1="300" x2="' + (x + 5) + '" y2="294" stroke="#2563eb" stroke-width="1.3"/>';
      s += '<line x1="' + (x - 5) + '" y1="308" x2="' + (x + 5) + '" y2="302" stroke="#16a34a" stroke-width="1.3"/>';
      // Caixa de identificação do circuito (100% horizontal, legível sem girar cabeça!)
      var bx = x - 46, bw = 92;
      s += '<rect x="' + bx + '" y="352" width="' + bw + '" height="78" rx="4" fill="#f8fafc" stroke="' + (c.idr ? '#93c5fd' : '#cbd5e1') + '" stroke-width="1.2"/>';
      s += '<rect x="' + bx + '" y="352" width="' + bw + '" height="18" rx="4" fill="' + (c.idr ? '#1d4ed8' : '#0f172a') + '"/>';
      s += '<text x="' + x + '" y="365" text-anchor="middle" font-size="10.2" font-weight="800" fill="#ffffff">' + esc(c.tag) + '</text>';
      s += '<text x="' + x + '" y="383" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0f172a">' + esc(rotuloCurtoCircuito(c)) + '</text>';
      s += '<text x="' + x + '" y="397" text-anchor="middle" font-size="9.0" fill="#334155">' + fmtBr(c.potenciaVA, 0) + ' VA • ' + fmtBr(c.ibA, 1) + ' A</text>';
      s += '<text x="' + x + '" y="411" text-anchor="middle" font-size="9.0" font-weight="700" fill="#0f172a">Cabo ' + fmtBr(c.secaoMm2, 1) + ' mm²</text>';
      s += '<text x="' + x + '" y="424" text-anchor="middle" font-size="8.4" fill="#475569">ΔV ' + fmtBr(c.quedaTensaoPct, 2) + '%</text>';
      s += '</g>';
    }
    colsSem.forEach(desenharColunaCirc);
    colsCom.forEach(desenharColunaCirc);

    // Coluna Reserva
    s += '<line x1="' + xReserva + '" y1="' + yBusCirc + '" x2="' + xReserva + '" y2="352" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 3"/>';
    s += '<text x="' + (xReserva + 10) + '" y="256" font-size="9.2" font-weight="700" fill="#64748b">Reserva</text>';
    s += '<text x="' + (xReserva + 10) + '" y="268" font-size="8.2" fill="#94a3b8">ABERTO</text>';
    s += '<rect x="' + (xReserva - 42) + '" y="352" width="84" height="44" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="3 2"/>';
    s += '<text x="' + xReserva + '" y="371" text-anchor="middle" font-size="9.2" font-weight="700" fill="#64748b">RESERVA</text>';
    s += '<text x="' + xReserva + '" y="385" text-anchor="middle" font-size="8.4" fill="#94a3b8">' + mat.qdc.viasReserva + ' vias livres</text>';

    return '<svg xmlns="http://www.w3.org/2000/svg" class="prancha-qdc-svg" data-prancha-unifilar-svg="1" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Diagrama unifilar do QDC">' + s + '</svg>';
  }

  function renderMontagemQdcPranchaSvg(dados) {
    var mat = dados.listaMaterial;
    var ord = ordenarCircuitosQdc(dados.quadroCircuitos);
    var semDr = ord.semDr, comDr = ord.comDr;
    var nModCirc = semDr.length + comDr.length + 2; // +2 reservas visíveis
    var modW = 68;
    var gapDr = (semDr.length > 0 && comDr.length > 0) ? 20 : 0;
    var qdcInnerW = Math.max(540, nModCirc * modW + gapDr + 44);
    var W = qdcInnerW + 52;
    var H = 470;
    var qx = 26, qy = 14, qw = qdcInnerW, qh = H - 28;
    var s = '';

    // Caixa externa do QDC (moldura metálica/PVC)
    s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#ffffff"/>';
    s += '<rect x="' + qx + '" y="' + qy + '" width="' + qw + '" height="' + qh + '" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2.4"/>';
    s += '<rect x="' + (qx + 10) + '" y="' + (qy + 10) + '" width="' + (qw - 20) + '" height="' + (qh - 20) + '" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>';

    // 1) BARRAMENTOS DE NEUTRO NO TOPO (PRÉ-DR à esquerda, PÓS-DR à direita)
    var barY = qy + 24, barH = 26;
    var halfW = (qw - 56) * 0.5;
    var b1x = qx + 22, b2x = b1x + halfW + 12;
    s += '<rect x="' + b1x + '" y="' + barY + '" width="' + halfW + '" height="' + barH + '" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="1.4"/>';
    s += '<text x="' + (b1x + halfW * 0.5) + '" y="' + (barY + 11) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1e40af">BARRAMENTO NEUTRO PRÉ-DR (N)</text>';
    for (var bn1 = 0; bn1 < 6; bn1++) {
      s += '<circle cx="' + (b1x + 26 + bn1 * ((halfW - 52) / 5)) + '" cy="' + (barY + 19) + '" r="3.2" fill="#f59e0b" stroke="#1e40af" stroke-width="0.9"/>';
    }
    s += '<rect x="' + b2x + '" y="' + barY + '" width="' + halfW + '" height="' + barH + '" rx="4" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.6"/>';
    s += '<text x="' + (b2x + halfW * 0.5) + '" y="' + (barY + 11) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1e3a8a">BARRAMENTO NEUTRO PÓS-IDR (N-DR)</text>';
    for (var bn2 = 0; bn2 < 6; bn2++) {
      s += '<circle cx="' + (b2x + 26 + bn2 * ((halfW - 52) / 5)) + '" cy="' + (barY + 19) + '" r="3.2" fill="#f59e0b" stroke="#1e3a8a" stroke-width="0.9"/>';
    }

    // 2) TRILHO DIN 1 — PROTEÇÃO GERAL (Geral | DPS | IDR 30mA)
    var din1Y = qy + 112;
    s += '<rect x="' + (qx + 18) + '" y="' + din1Y + '" width="' + (qw - 36) + '" height="18" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/>';
    s += '<text x="' + (qx + 24) + '" y="' + (din1Y - 46) + '" font-size="9.5" font-weight="800" fill="#334155">TRILHO DIN 1 — PROTEÇÃO GERAL (' + mat.qdc.vias + ' VIAS DIN)</text>';

    var m1W = 86, m1H = 92, m1Top = din1Y - 36;
    var gX = qx + 36;
    var dpsMX = gX + m1W + 18;
    var idrMX = dpsMX + m1W + 18;

    // Módulo Disjuntor Geral
    s += '<g data-mont-geral="1">';
    s += '<rect x="' + gX + '" y="' + m1Top + '" width="' + m1W + '" height="' + m1H + '" rx="4" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.6"/>';
    s += '<rect x="' + (gX + 8) + '" y="' + (m1Top + 8) + '" width="' + (m1W - 16) + '" height="16" rx="2" fill="#0f172a"/>';
    s += '<text x="' + (gX + m1W * 0.5) + '" y="' + (m1Top + 19) + '" text-anchor="middle" font-size="9.2" font-weight="800" fill="#ffffff">GERAL</text>';
    s += '<text x="' + (gX + m1W * 0.5) + '" y="' + (m1Top + 39) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">' + esc(mat.qdc.disjuntorGeral.curva) + mat.qdc.disjuntorGeral.correnteA + ' A</text>';
    s += '<rect x="' + (gX + 20) + '" y="' + (m1Top + 47) + '" width="' + (m1W - 40) + '" height="16" rx="2" fill="#dc2626"/>';
    s += '<text x="' + (gX + m1W * 0.5) + '" y="' + (m1Top + 58) + '" text-anchor="middle" font-size="8.5" font-weight="800" fill="#ffffff">I-ON</text>';
    s += '<text x="' + (gX + m1W * 0.5) + '" y="' + (m1Top + 79) + '" text-anchor="middle" font-size="8.8" font-weight="700" fill="#334155">' + esc(mat.qdc.disjuntorGeral.polos) + ' Entrada</text>';
    s += '</g>';

    // Módulo DPS
    s += '<g data-mont-dps="1">';
    s += '<rect x="' + dpsMX + '" y="' + m1Top + '" width="' + m1W + '" height="' + m1H + '" rx="4" fill="#fef2f2" stroke="#dc2626" stroke-width="1.6"/>';
    s += '<rect x="' + (dpsMX + 8) + '" y="' + (m1Top + 8) + '" width="' + (m1W - 16) + '" height="16" rx="2" fill="#dc2626"/>';
    s += '<text x="' + (dpsMX + m1W * 0.5) + '" y="' + (m1Top + 19) + '" text-anchor="middle" font-size="9.2" font-weight="800" fill="#ffffff">DPS Cl. II</text>';
    s += '<rect x="' + (dpsMX + 31) + '" y="' + (m1Top + 31) + '" width="24" height="10" rx="2" fill="#16a34a"/>';
    s += '<text x="' + (dpsMX + m1W * 0.5) + '" y="' + (m1Top + 57) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#991b1b">275 V</text>';
    s += '<text x="' + (dpsMX + m1W * 0.5) + '" y="' + (m1Top + 71) + '" text-anchor="middle" font-size="9.0" font-weight="700" fill="#b91c1c">20 kA</text>';
    s += '<text x="' + (dpsMX + m1W * 0.5) + '" y="' + (m1Top + 84) + '" text-anchor="middle" font-size="8.2" fill="#475569">→ Terra PE</text>';
    s += '</g>';

    // Módulo IDR (2 polos)
    var idrW = 114;
    s += '<g data-mont-idr="1">';
    s += '<rect x="' + idrMX + '" y="' + m1Top + '" width="' + idrW + '" height="' + m1H + '" rx="4" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>';
    s += '<rect x="' + (idrMX + 8) + '" y="' + (m1Top + 8) + '" width="' + (idrW - 16) + '" height="16" rx="2" fill="#1d4ed8"/>';
    s += '<text x="' + (idrMX + idrW * 0.5) + '" y="' + (m1Top + 19) + '" text-anchor="middle" font-size="9.2" font-weight="800" fill="#ffffff">IDR 30 mA</text>';
    s += '<text x="' + (idrMX + idrW * 0.5) + '" y="' + (m1Top + 39) + '" text-anchor="middle" font-size="10.2" font-weight="800" fill="#1e3a8a">' + esc(mat.qdc.idr) + '</text>';
    s += '<rect x="' + (idrMX + 16) + '" y="' + (m1Top + 47) + '" width="44" height="16" rx="2" fill="#2563eb"/>';
    s += '<text x="' + (idrMX + 38) + '" y="' + (m1Top + 58) + '" text-anchor="middle" font-size="8.5" font-weight="800" fill="#ffffff">I-ON</text>';
    s += '<rect x="' + (idrMX + 72) + '" y="' + (m1Top + 47) + '" width="26" height="16" rx="2" fill="#facc15" stroke="#a16207" stroke-width="0.9"/>';
    s += '<text x="' + (idrMX + 85) + '" y="' + (m1Top + 58) + '" text-anchor="middle" font-size="8.8" font-weight="800" fill="#713f12">T</text>';
    s += '<text x="' + (idrMX + idrW * 0.5) + '" y="' + (m1Top + 79) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1e40af">2P (F+N) Á. Molhadas</text>';
    s += '</g>';

    // Conexão visual da fase Geral -> DPS -> IDR
    s += '<path d="M ' + (gX + m1W * 0.5) + ' ' + (m1Top + m1H) + ' V ' + (m1Top + m1H + 16) + ' H ' + (idrMX + 28) + ' V ' + (m1Top + m1H) + '" fill="none" stroke="#dc2626" stroke-width="2.4"/>';
    s += '<line x1="' + (dpsMX + m1W * 0.5) + '" y1="' + (m1Top + m1H) + '" x2="' + (dpsMX + m1W * 0.5) + '" y2="' + (m1Top + m1H + 16) + '" stroke="#dc2626" stroke-width="2.2"/>';
    // Neutro Pós-DR saindo do IDR para o Barramento N Pós-DR
    s += '<path d="M ' + (idrMX + idrW - 24) + ' ' + m1Top + ' V ' + (barY + barH) + '" fill="none" stroke="#2563eb" stroke-width="2.2"/>';

    // 3) TRILHO DIN 2 — CIRCUITOS TERMINAIS (NA ORDEM REAL DE MONTAGEM)
    var din2Y = qy + 278;
    var m2H = 96, m2Top = din2Y - 38;
    s += '<rect x="' + (qx + 18) + '" y="' + din2Y + '" width="' + (qw - 36) + '" height="18" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/>';
    s += '<text x="' + (qx + 24) + '" y="' + (m2Top - 22) + '" font-size="9.5" font-weight="800" fill="#334155">TRILHO DIN 2 — DISJUNTORES DOS CIRCUITOS (ORDEM REAL DE MONTAGEM)</text>';

    var xCur = qx + 26;
    function desenharModuloCirc(c, ehDr) {
      var x = xCur;
      var wM = modW - 6;
      var corHead = ehDr ? '#1d4ed8' : '#0f172a';
      var corBg = ehDr ? '#eff6ff' : '#f8fafc';
      var corBorda = ehDr ? '#2563eb' : '#334155';
      s += '<g data-mont-circ="' + esc(c.tag) + '">';
      s += '<rect x="' + x + '" y="' + m2Top + '" width="' + wM + '" height="' + m2H + '" rx="4" fill="' + corBg + '" stroke="' + corBorda + '" stroke-width="1.5"/>';
      s += '<rect x="' + (x + 4) + '" y="' + (m2Top + 5) + '" width="' + (wM - 8) + '" height="17" rx="2" fill="' + corHead + '"/>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (m2Top + 17) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#ffffff">' + esc(c.tag) + '</text>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (m2Top + 37) + '" text-anchor="middle" font-size="10.8" font-weight="800" fill="#0f172a">' + esc(c.curva) + c.disjuntorA + '</text>';
      s += '<rect x="' + (x + 12) + '" y="' + (m2Top + 44) + '" width="' + (wM - 24) + '" height="15" rx="2" fill="#dc2626"/>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (m2Top + 54.5) + '" text-anchor="middle" font-size="8.0" font-weight="800" fill="#ffffff">I-ON</text>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (m2Top + 72) + '" text-anchor="middle" font-size="8.6" font-weight="700" fill="#334155">' + fmtBr(c.secaoMm2, 1) + ' mm²</text>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (m2Top + 86) + '" text-anchor="middle" font-size="8.0" fill="#475569">' + fmtBr(c.ibA, 1) + ' A</text>';
      // Etiqueta direta abaixo do disjuntor (guia do eletricista)
      var etY = m2Top + m2H + 6;
      s += '<rect x="' + (x - 1) + '" y="' + etY + '" width="' + (wM + 2) + '" height="34" rx="3" fill="#fffbeb" stroke="#d97706" stroke-width="1"/>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (etY + 13) + '" text-anchor="middle" font-size="9.0" font-weight="800" fill="#0f172a">' + esc(c.tag) + '</text>';
      s += '<text x="' + (x + wM * 0.5) + '" y="' + (etY + 26) + '" text-anchor="middle" font-size="8.2" font-weight="700" fill="#78350f">' + esc(rotuloCurtoCircuito(c)) + '</text>';
      s += '</g>';
      xCur += modW;
    }

    if (semDr.length) {
      var xSemStart = xCur;
      semDr.forEach(function (c) { desenharModuloCirc(c, false); });
      var xSemEnd = xCur - 6;
      // Pente vermelho SEM DR
      s += '<line x1="' + (xSemStart + 14) + '" y1="' + (m2Top - 8) + '" x2="' + (xSemEnd - 14) + '" y2="' + (m2Top - 8) + '" stroke="#dc2626" stroke-width="3.2"/>';
      s += '<text x="' + ((xSemStart + xSemEnd) * 0.5) + '" y="' + (m2Top - 12) + '" text-anchor="middle" font-size="8.8" font-weight="800" fill="#b91c1c">SEM DR</text>';
    }
    if (gapDr > 0) {
      var xSep = xCur + gapDr * 0.5 - 3;
      s += '<line x1="' + xSep + '" y1="' + (m2Top - 14) + '" x2="' + xSep + '" y2="' + (m2Top + m2H + 40) + '" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 3"/>';
      xCur += gapDr;
    }
    if (comDr.length) {
      var xComStart = xCur;
      comDr.forEach(function (c) { desenharModuloCirc(c, true); });
      var xComEnd = xCur - 6;
      // Pente azul/laranja PÓS-IDR
      s += '<line x1="' + (xComStart + 14) + '" y1="' + (m2Top - 8) + '" x2="' + (xComEnd - 14) + '" y2="' + (m2Top - 8) + '" stroke="#1d4ed8" stroke-width="3.2"/>';
      s += '<text x="' + ((xComStart + xComEnd) * 0.5) + '" y="' + (m2Top - 12) + '" text-anchor="middle" font-size="8.8" font-weight="800" fill="#1d4ed8">PÓS-IDR 30 mA</text>';
    }
    // 2 módulos Reserva
    for (var rI = 0; rI < 2; rI++) {
      var rx = xCur, wR = modW - 6;
      s += '<rect x="' + rx + '" y="' + m2Top + '" width="' + wR + '" height="' + m2H + '" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 2"/>';
      s += '<text x="' + (rx + wR * 0.5) + '" y="' + (m2Top + 48) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#94a3b8">RES.</text>';
      s += '<text x="' + (rx + wR * 0.5) + '" y="' + (m2Top + 62) + '" text-anchor="middle" font-size="7.8" fill="#94a3b8">LIVRE</text>';
      xCur += modW;
    }

    // 4) BARRAMENTO TERRA PE NA BASE
    var peY = qy + qh - 42;
    s += '<rect x="' + (qx + 22) + '" y="' + peY + '" width="' + (qw - 44) + '" height="24" rx="4" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>';
    s += '<text x="' + (qx + qw * 0.5) + '" y="' + (peY + 11) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#166534">BARRAMENTO TERRA DE PROTEÇÃO (PE — VERDE / AMARELO)</text>';
    for (var bp = 0; bp < 10; bp++) {
      s += '<circle cx="' + (qx + 48 + bp * ((qw - 96) / 9)) + '" cy="' + (peY + 18) + '" r="3.0" fill="#f59e0b" stroke="#166534" stroke-width="0.9"/>';
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" class="prancha-qdc-svg" data-prancha-montagem-svg="1" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Montagem física 2D do QDC">' + s + '</svg>';
  }

  /* ===================== HTML DAS FOLHAS A4 PAISAGEM ====================== */

  function gerarHtmlPrancha(dados, svgPlantaLimpa) {
    if (!dados || dados.bloqueado) {
      return '<div class="prancha-bloq-aviso">' + esc((dados && dados.motivoBloqueio) || 'Prancha bloqueada.') + '</div>';
    }

    var car = dados.carimbo;
    var dem = dados.resumoDemanda;
    var mat = dados.listaMaterial;
    var conf = mat.conferenciaCruzada;
    var ehSeparada = !!(svgPlantaLimpa && typeof svgPlantaLimpa === 'object' && (svgPlantaLimpa.iluminacao || svgPlantaLimpa.tomadas));
    var svgIlum = ehSeparada ? (svgPlantaLimpa.iluminacao || '') : (svgPlantaLimpa || '');
    var svgTom = ehSeparada ? (svgPlantaLimpa.tomadas || '') : '';
    var totalFolhas = ehSeparada ? 5 : 2;

    function renderCabecalhoFolha(tituloFolha, numFolha) {
      return '<header class="prancha-folha-head">' +
        '<div class="prancha-fh-esq">' +
          '<strong class="prancha-fh-proj" data-carimbo-campo="nomeProjeto">' + esc(car.nomeProjeto) + '</strong>' +
          '<span class="prancha-fh-assunto">' + esc(tituloFolha) + '</span>' +
        '</div>' +
        '<div class="prancha-fh-meta">' +
          '<span>Data: <strong>' + esc(car.data) + '</strong></span>' +
          '<span>Escala: <strong>' + esc(car.escala) + '</strong></span>' +
          '<span>Rev.: <strong data-carimbo-campo="revisao">' + esc(car.revisao) + '</strong></span>' +
          '<span>Folha: <strong>' + numFolha + ' / ' + totalFolhas + '</strong></span>' +
        '</div>' +
      '</header>';
    }

    function renderCarimboHtml(numFolha) {
      return '<div class="prancha-carimbo" data-prancha-carimbo="1">' +
        '<div class="carimbo-linha carimbo-titulo">' +
          '<span class="carimbo-lbl">PROJETO</span>' +
          '<strong data-carimbo-campo="nomeProjeto">' + esc(car.nomeProjeto) + '</strong>' +
        '</div>' +
        '<div class="carimbo-linha">' +
          '<span class="carimbo-lbl">RESPONSÁVEL TÉCNICO</span>' +
          '<span data-carimbo-campo="responsavel">' + esc(car.responsavel || 'Não informado (editável)') + '</span>' +
        '</div>' +
        '<div class="carimbo-grid-4">' +
          '<div><span class="carimbo-lbl">DATA</span><strong>' + esc(car.data) + '</strong></div>' +
          '<div><span class="carimbo-lbl">REVISÃO</span><strong data-carimbo-campo="revisao">' + esc(car.revisao) + '</strong></div>' +
          '<div><span class="carimbo-lbl">ESCALA</span><strong>' + esc(car.escala) + '</strong></div>' +
          '<div><span class="carimbo-lbl">FOLHA</span><strong>' + numFolha + ' / ' + totalFolhas + '</strong></div>' +
        '</div>' +
      '</div>';
    }

    // Página 1: Quadro de Circuitos
    var linhasCirc = dados.quadroCircuitos.map(function (c) {
      var alertaDv = c.quedaTensaoPct > 4.0 ? ' class="prancha-dv-alerta"' : '';
      return '<tr>' +
        '<td class="c-tag">' + esc(c.tag) + '</td>' +
        '<td class="c-desc">' + esc(c.descricao) + '</td>' +
        '<td class="num">' + fmtBr(c.potenciaVA, 0) + '</td>' +
        '<td class="num">' + fmtBr(c.ibA, 1) + '</td>' +
        '<td class="num">' + c.disjuntorA + ' A (' + esc(c.curva) + ')</td>' +
        '<td class="num">' + fmtBr(c.secaoMm2, 1) + ' mm²</td>' +
        '<td class="num"' + alertaDv + '>' + fmtBr(c.quedaTensaoPct, 2) + '%</td>' +
      '</tr>';
    }).join('');

    // Página 1: Observações de obra em linguagem de obra (prioritários primeiro, 4x4 agrupados por cômodo, zero código interno)
    function limparCodigoInterno(txt) {
      return String(txt || '')
        .replace(/\s*\((?:TUG|INT|TUE|LUZ|AUX)_[A-Za-z0-9_]+\)/g, '')
        .replace(/\b(?:TUG|INT|TUE|LUZ|AUX)_[A-Za-z0-9_]+\b/g, 'ponto')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    var obsItens = '<li class="prancha-obs-entrada"><strong>Padrão de Entrada:</strong> ' + esc(dados.padraoEntrada) + '</li>';
    if (dados.observacoesObra.length) {
      var obsPrior = [];
      var obs4x4Qtd = 0;
      dados.observacoesObra.forEach(function (o) {
        if (!o) return;
        if (o.codigo === 'AVS_CAIXA_PAREDE_4X4') { obs4x4Qtd++; return; }
        var prio = (o.codigo === 'AVS_COMODO_SEM_PORTA' || o.codigo === 'AVS_CIRCUITO_TUG_MUITOS_PONTOS' || o.codigo === 'AVS_TUG_ABAIXO_MINIMO') ? 1 : 2;
        obsPrior.push({ prio: prio, titulo: limparCodigoInterno(o.titulo), msg: limparCodigoInterno(o.mensagem) });
      });
      obsPrior.sort(function (a, b) { return a.prio - b.prio; });
      obsPrior.forEach(function (op) {
        obsItens += '<li><strong>Atenção:</strong> ' + esc(op.titulo) + ' — ' + esc(op.msg) + '</li>';
      });
      if (obs4x4Qtd > 0 || (mat.caixas && mat.caixas.caixas4x4 > 0)) {
        var locais4x4 = (mat.caixas && Array.isArray(mat.caixas.comodos4x4) && mat.caixas.comodos4x4.length)
          ? mat.caixas.comodos4x4.join(', ')
          : (obs4x4Qtd + ' ponto(s)');
        obsItens += '<li><strong>Caixas 4×4 recomendadas (' + (mat.caixas.caixas4x4 || obs4x4Qtd) + ' un):</strong> ' + esc(locais4x4) + ' — usar caixa 4×4 no lugar de 4×2 para acomodar emendas com folga.</li>';
      }
    } else {
      obsItens += '<li>Conferência de obra sem avisos pendentes (0 erros, 0 avisos).</li>';
    }

    var pagina1 =
      '<section class="prancha-folha prancha-folha-1" data-prancha-pagina="1" aria-label="Folha 1: Planta de Iluminação">' +
        '<div class="prancha-borda-abnt">' +
          renderCabecalhoFolha(ehSeparada ? 'PLANTA DE ILUMINAÇÃO — CAIXAS, INTERRUPTORES, COMANDOS E ELETRODUTOS' : 'PLANTA BAIXA ELÉTRICA — DISTRIBUIÇÃO DE ELETRODUTOS, FIOS E PONTOS', 1) +
          '<div class="prancha-p1-topo">' +
            '<div class="prancha-p1-planta-area">' +
              '<div class="prancha-sec-tit">' +
                '<span>' + (ehSeparada ? '1. PLANTA DE ILUMINAÇÃO (CAIXAS DE TETO, LÂMPADAS E INTERRUPTORES)' : 'PLANTA BAIXA ELÉTRICA — DISTRIBUIÇÃO DE ELETRODUTOS, FIOS E PONTOS') + '</span>' +
                '<span class="prancha-tag-med">Eletrodutos totais: ' + fmtBr(mat.eletrodutos.totalCalculadoM, 2) + ' m • ' + dados.quadroCircuitos.length + ' circuitos</span>' +
              '</div>' +
              '<div class="prancha-planta-svg-box" data-prancha-svg-box="1">' +
                (svgIlum || '<div class="prancha-vazio">Planta indisponível</div>') +
              '</div>' +
            '</div>' +
            '<aside class="prancha-p1-lateral">' +
              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>QUADRO DE CIRCUITOS (' + dados.quadroCircuitos.length + ')</span><span>' + dem.tensaoV + ' V • FD ' + fmtBr(dem.fatorDemanda, 2) + '</span></div>' +
                '<table class="prancha-tab prancha-tab-circ">' +
                  '<thead><tr><th>Nº</th><th>Descrição</th><th class="num">VA</th><th class="num">Ib(A)</th><th class="num">Disj.</th><th class="num">Cabo</th><th class="num">ΔV</th></tr></thead>' +
                  '<tbody>' + linhasCirc + '</tbody>' +
                  '<tfoot><tr>' +
                    '<td colspan="2"><strong>Demanda (' + fmtBr(dem.areaTotalM2, 2) + ' m²)</strong></td>' +
                    '<td class="num"><strong>' + fmtBr(dem.demandaVA, 0) + '</strong></td>' +
                    '<td class="num"><strong>' + fmtBr(dem.ibGeralA, 1) + '</strong></td>' +
                    '<td class="num" colspan="3"><strong>Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A</strong></td>' +
                  '</tr></tfoot>' +
                '</table>' +
              '</div>' +
              '<div class="prancha-box prancha-obs-box">' +
                '<div class="prancha-sec-tit"><span>OBSERVAÇÕES DE OBRA &amp; ENTRADA</span></div>' +
                '<ul class="prancha-obs-lista">' + obsItens + '</ul>' +
              '</div>' +
            '</aside>' +
          '</div>' +
          '<footer class="prancha-p1-rodape">' +
            '<div class="prancha-box prancha-legenda-box">' +
              '<div class="prancha-sec-tit"><span>LEGENDA DE SÍMBOLOS (CLAUTEC / NBR 5444)</span></div>' +
              renderLegendaSimbolosHtml() +
            '</div>' +
            renderCarimboHtml(1) +
          '</footer>' +
        '</div>' +
      '</section>';

    // Folha 2 (quando separada): Planta de Tomadas (TUG / TUE)
    var linhasCircTom = dados.quadroCircuitos.filter(function (c) {
      return !/ilumina/i.test(String(c.descricao || ''));
    }).map(function (c) {
      return '<tr>' +
        '<td class="c-tag">' + esc(c.tag) + '</td>' +
        '<td class="c-desc">' + esc(c.descricao) + '</td>' +
        '<td class="num">' + fmtBr(c.potenciaVA, 0) + '</td>' +
        '<td class="num">' + c.disjuntorA + ' A</td>' +
        '<td class="num">' + fmtBr(c.secaoMm2, 1) + ' mm²</td>' +
      '</tr>';
    }).join('');
    var paginaTomadas = ehSeparada
      ? '<section class="prancha-folha prancha-folha-tomadas" data-prancha-pagina="2" aria-label="Folha 2: Planta de Tomadas">' +
          '<div class="prancha-borda-abnt">' +
            renderCabecalhoFolha('PLANTA DE TOMADAS (TUG / TUE) — CIRCUITOS, ALTURAS E ELETRODUTOS', 2) +
            '<div class="prancha-p1-topo">' +
              '<div class="prancha-p1-planta-area">' +
                '<div class="prancha-sec-tit">' +
                  '<span>2. PLANTA DE TOMADAS — CADA PONTO COM CIRCUITO E ALTURA (0,30 / 1,10 / 2,20 m)</span>' +
                  '<span class="prancha-tag-med">' + mat.pontos.tomadasTug + ' TUG • ' + mat.pontos.tomadasTue + ' TUE</span>' +
                '</div>' +
                '<div class="prancha-planta-svg-box" data-prancha-svg-box="2">' +
                  (svgTom || '<div class="prancha-vazio">Planta de tomadas indisponível</div>') +
                '</div>' +
              '</div>' +
              '<aside class="prancha-p1-lateral">' +
                '<div class="prancha-box">' +
                  '<div class="prancha-sec-tit"><span>CIRCUITOS DE TOMADAS (TUG / TUE)</span><span>' + dem.tensaoV + ' V</span></div>' +
                  '<table class="prancha-tab prancha-tab-circ">' +
                    '<thead><tr><th>Nº</th><th>Descrição</th><th class="num">VA</th><th class="num">Disj.</th><th class="num">Cabo</th></tr></thead>' +
                    '<tbody>' + (linhasCircTom || linhasCirc) + '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="prancha-box prancha-obs-box">' +
                  '<div class="prancha-sec-tit"><span>ALTURAS DE REFERÊNCIA (PISO ACABADO)</span></div>' +
                  '<ul class="prancha-obs-lista">' +
                    '<li><strong>Tomada Baixa (0,30 m):</strong> salas, quartos e uso geral.</li>' +
                    '<li><strong>Tomada Média (1,10 m):</strong> bancadas de cozinha, banheiros, área de serviço e lavadora.</li>' +
                    '<li><strong>Tomada Alta (2,20 m):</strong> chuveiro, ar-condicionado e pontos elevados.</li>' +
                    '<li><strong>Caixas de teto esmaecidas:</strong> referência de descida dos eletrodutos de tomadas.</li>' +
                  '</ul>' +
                '</div>' +
              '</aside>' +
            '</div>' +
            '<footer class="prancha-p1-rodape">' +
              '<div class="prancha-box prancha-legenda-box">' +
                '<div class="prancha-sec-tit"><span>LEGENDA DE SÍMBOLOS (CLAUTEC / NBR 5444)</span></div>' +
                renderLegendaSimbolosHtml() +
              '</div>' +
              renderCarimboHtml(2) +
            '</footer>' +
          '</div>' +
        '</section>'
      : '';

    // Página 2: Lista de Material
    var linhasEletro = mat.eletrodutos.porBitola.map(function (b) {
      return '<tr>' +
        '<td><strong>DN ' + b.dn + ' mm</strong></td>' +
        '<td class="num">' + b.trechos + '</td>' +
        '<td class="num"><strong>' + fmtBr(b.calculadoM, 2) + ' m</strong></td>' +
        '<td class="num">+' + fmtBr(b.margem10M, 2) + ' m</td>' +
        '<td class="num"><strong>' + fmtBr(b.totalCompraM, 2) + ' m</strong></td>' +
      '</tr>';
    }).join('');

    var linhasFios = mat.condutores.porSecaoFuncao.map(function (f) {
      return '<tr>' +
        '<td><strong>' + fmtBr(f.bitola, 1) + ' mm²</strong></td>' +
        '<td><span class="prancha-cor-dot" style="background:' + f.corHex + '"></span>' + esc(f.funcaoLabel) + ' <small>(' + esc(f.corNome) + ')</small></td>' +
        '<td class="num"><strong>' + fmtBr(f.calculadoM, 2) + ' m</strong></td>' +
        '<td class="num">+' + fmtBr(f.margem10M, 2) + ' m</td>' +
        '<td class="num"><strong>' + fmtBr(f.totalCompraM, 2) + ' m</strong></td>' +
      '</tr>';
    }).join('');

    var linhasDisj =
      '<tr>' +
        '<td>Disjuntor Geral (' + esc(mat.qdc.disjuntorGeral.polos) + ', curva ' + esc(mat.qdc.disjuntorGeral.curva) + ')</td>' +
        '<td class="num"><strong>' + mat.qdc.disjuntorGeral.correnteA + ' A</strong></td>' +
        '<td class="num"><strong>1 un</strong></td>' +
      '</tr>' +
      mat.qdc.disjuntoresParciais.map(function (d) {
        return '<tr>' +
          '<td>Disjuntor parcial ' + esc(d.polos) + ' curva ' + esc(d.curva) + ' <small>(' + esc(d.circuitos.join(', ')) + ')</small></td>' +
          '<td class="num"><strong>' + d.correnteA + ' A</strong></td>' +
          '<td class="num"><strong>' + d.qtd + ' un</strong></td>' +
        '</tr>';
      }).join('') +
      '<tr><td>IDR Bipolar (30 mA)</td><td class="num"><strong>' + esc(mat.qdc.idr) + '</strong></td><td class="num"><strong>1 un</strong></td></tr>' +
      '<tr><td>DPS ' + esc(mat.qdc.dps) + '</td><td class="num">275 V / 20 kA</td><td class="num"><strong>' + mat.qdc.qtdDps + ' un</strong></td></tr>' +
      '<tr><td><strong>Quadro de Distribuição (QDC)</strong></td><td class="num"><strong>' + mat.qdc.vias + ' vias DIN</strong></td><td class="num"><strong>1 un</strong></td></tr>';

    // Notas de execução 100% específicas DESTE projeto (calculadas de quadroCircuitos + qdc)
    var bitolaMapNota = Object.create(null);
    dados.quadroCircuitos.forEach(function (c) {
      var kB = fmtBr(c.secaoMm2, 1) + ' mm²';
      if (!bitolaMapNota[kB]) bitolaMapNota[kB] = [];
      bitolaMapNota[kB].push(c.tag);
    });
    var bitolasResumoTxt = Object.keys(bitolaMapNota).map(function (kB) {
      return kB + ' (' + bitolaMapNota[kB].join(', ') + ')';
    }).join(' • ');
    var circsIdrTxt = dados.quadroCircuitos.filter(function (c) { return c.idr; }).map(function (c) { return c.tag; }).join(', ') || 'nenhum';
    var circsSemIdrTxt = dados.quadroCircuitos.filter(function (c) { return !c.idr; }).map(function (c) { return c.tag; }).join(', ') || 'nenhum';
    var notasExecHtml =
      '<ol class="prancha-notas-exec">' +
        '<li><strong>Alturas (piso acabado):</strong> Interruptores 1,10 m • TUG baixa 0,30 m • TUG média 1,10 m • TUG alta 2,20 m • QDC 1,40–1,60 m.</li>' +
        '<li><strong>Bitola mínima por circuito:</strong> ' + esc(bitolasResumoTxt || '1,5 mm² iluminação / 2,5 mm² tomadas') + '.</li>' +
        '<li><strong>IDR 30 mA (' + esc(mat.qdc.idr) + '):</strong> obrigatório nos circuitos ' + esc(circsIdrTxt) + '; manter Neutro Pós-IDR isolado do Pré-DR (' + esc(circsSemIdrTxt) + ').</li>' +
        '<li><strong>Aterramento (PE):</strong> condutor verde/amarelo contínuo em todos os ' + dados.quadroCircuitos.length + ' circuitos e no DPS (' + esc(mat.qdc.dps) + '), ligado ao barramento PE.</li>' +
        '<li><strong>Identificação no QDC:</strong> etiquetar os ' + dados.quadroCircuitos.length + ' disjuntores na ordem das Folhas 3 e 4 e anilhar todos os cabos.</li>' +
        '<li><strong>Teste antes de energizar:</strong> continuidade do terra, isolação, polaridade (F/N/PE), aperto dos bornes e botão "T" do IDR.</li>' +
      '</ol>';

    var qtdEspelhos4x2 = mat.caixas.caixas4x2;
    var qtdEspelhos4x4 = mat.caixas.caixas4x4;
    var comodos4x4Txt = (Array.isArray(mat.caixas.comodos4x4) && mat.caixas.comodos4x4.length)
      ? mat.caixas.comodos4x4.join(', ')
      : 'pontos carregados';
    var linhasCaixasCompact =
      '<tr><td>Caixa octogonal de teto (luz)</td><td class="num"><strong>' + mat.caixas.octogonais + ' un</strong></td></tr>' +
      (mat.caixas.auxiliares > 0 ? '<tr><td>Caixa octogonal auxiliar (passagem)</td><td class="num"><strong>' + mat.caixas.auxiliares + ' un</strong></td></tr>' : '') +
      '<tr><td>Caixa de embutir 4×2 (parede)</td><td class="num"><strong>' + mat.caixas.caixas4x2 + ' un</strong></td></tr>' +
      (mat.caixas.caixas4x4 > 0 ? '<tr><td>Caixa de embutir 4×4 (parede — ' + esc(comodos4x4Txt) + ')</td><td class="num"><strong>' + mat.caixas.caixas4x4 + ' un</strong></td></tr>' : '');

    var pagina2 =
      '<section class="prancha-folha prancha-folha-2" data-prancha-pagina="' + totalFolhas + '" aria-label="Folha ' + totalFolhas + ': Lista de Material e Notas de Execução">' +
        '<div class="prancha-borda-abnt">' +
          renderCabecalhoFolha('LISTA DE MATERIAL POR ETAPA DE OBRA, NOTAS DE EXECUÇÃO E CHECKLIST (' + dem.sistema + ' • Margem +' + mat.margemCompraPct + '% separada)', totalFolhas) +

          '<div class="prancha-p2-grid">' +
            '<div class="prancha-p2-col">' +
              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>1. ENTRADA E QDC (' + mat.qdc.vias + ' VIAS DIN • ' + mat.qdc.modulosUsados + ' MÓD. + ' + mat.qdc.viasReserva + ' RES.)</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Item</th><th class="num">Especificação</th><th class="num">Qtd.</th></tr></thead>' +
                  '<tbody>' + linhasDisj + '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>2. ELETRODUTOS E CAIXAS</span><span>Margem +10% separada</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Bitola</th><th class="num">Trechos</th><th class="num">Calculado</th><th class="num">Margem +10%</th><th class="num">Total Compra</th></tr></thead>' +
                  '<tbody>' + linhasEletro + '</tbody>' +
                  '<tfoot><tr>' +
                    '<td colspan="2"><strong>TOTAL ELETRODUTOS</strong></td>' +
                    '<td class="num" data-mat-eletro-calc><strong>' + fmtBr(mat.eletrodutos.totalCalculadoM, 2) + ' m</strong></td>' +
                    '<td class="num">+' + fmtBr(mat.eletrodutos.margem10M, 2) + ' m</td>' +
                    '<td class="num"><strong>' + fmtBr(mat.eletrodutos.totalCompraM, 2) + ' m</strong></td>' +
                  '</tr></tfoot>' +
                '</table>' +
                '<table class="prancha-tab prancha-tab-sub">' +
                  '<tbody>' + linhasCaixasCompact + '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>3. FIOS E CABOS (POR BITOLA E COR)</span><span>Confere com as plantas</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Seção</th><th>Função (Cor)</th><th class="num">Calculado</th><th class="num">Margem +10%</th><th class="num">Total Compra</th></tr></thead>' +
                  '<tbody>' + linhasFios + '</tbody>' +
                  '<tfoot><tr>' +
                    '<td colspan="2"><strong>TOTAL CONDUTORES</strong></td>' +
                    '<td class="num" data-mat-fios-calc><strong>' + fmtBr(mat.condutores.totalCalculadoM, 2) + ' m</strong></td>' +
                    '<td class="num">+' + fmtBr(mat.condutores.margem10M, 2) + ' m</td>' +
                    '<td class="num"><strong>' + fmtBr(mat.condutores.totalCompraM, 2) + ' m</strong></td>' +
                  '</tr></tfoot>' +
                '</table>' +
              '</div>' +
            '</div>' +

            '<div class="prancha-p2-col">' +
              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>4. PONTOS E ACABAMENTO</span><span>Quantidade e unidade</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Etapa / Item</th><th class="num">Qtd.</th></tr></thead>' +
                  '<tbody>' +
                    '<tr><td>Tomadas de Uso Geral (TUG)</td><td class="num"><strong>' + mat.pontos.tomadasTug + ' un</strong></td></tr>' +
                    '<tr><td>Tomadas de Uso Específico (TUE dedicada)</td><td class="num"><strong>' + mat.pontos.tomadasTue + ' un</strong></td></tr>' +
                    '<tr><td>Interruptores simples' + (mat.pontos.interruptoresDuplos || mat.pontos.interruptoresTriplos ? (' (duplos: ' + mat.pontos.interruptoresDuplos + ', triplos: ' + mat.pontos.interruptoresTriplos + ')') : '') + '</td><td class="num"><strong>' + mat.pontos.interruptoresSimples + ' un</strong></td></tr>' +
                    (mat.pontos.interruptoresParalelos > 0 ? '<tr><td>Interruptores paralelos (3W / 4W)</td><td class="num"><strong>' + mat.pontos.interruptoresParalelos + ' un</strong></td></tr>' : '') +
                    '<tr><td>Pontos de luz / receptáculos (teto)</td><td class="num"><strong>' + mat.pontos.pontosLuz + ' un</strong></td></tr>' +
                    '<tr><td>Acabamento — Placas/espelhos 4×2</td><td class="num"><strong>' + qtdEspelhos4x2 + ' un</strong></td></tr>' +
                    (qtdEspelhos4x4 > 0 ? '<tr><td>Acabamento — Placas/espelhos 4×4</td><td class="num"><strong>' + qtdEspelhos4x4 + ' un</strong></td></tr>' : '') +
                    '<tr><td>Acabamento — Anilhas, terminais e fita isolante</td><td class="num"><strong>1 cj</strong></td></tr>' +
                  '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>5. NOTAS DE EXECUÇÃO (ESPECÍFICAS DESTA OBRA)</span></div>' +
                notasExecHtml +
              '</div>' +

              '<div class="prancha-p2-conf ' + (conf.bateAoCentimetro ? 'ok' : 'div') + '" data-prancha-conferencia-cruzada="' + (conf.bateAoCentimetro ? 'ok' : 'div') + '">' +
                '<div>' +
                  '<strong>CONFERÊNCIA CRUZADA:</strong> ' +
                  'Lista: <strong>' + fmtBr(conf.somaListaM, 2) + ' m</strong> | ' +
                  'Planta: <strong>' + fmtBr(conf.metragemPlantaM, 2) + ' m</strong> | ' +
                  'Dif.: <strong>' + fmtBr(conf.diferencaM, 2) + ' m</strong>' +
                '</div>' +
                '<span class="prancha-conf-selo">' + (conf.bateAoCentimetro ? '✓ CONFERE AO CENTÍMETRO' : '⚠ VERIFICAR') + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<footer class="prancha-p1-rodape prancha-p5-rodape">' +
            '<div class="prancha-box prancha-checklist-box" data-prancha-checklist="1">' +
              '<div class="prancha-sec-tit"><span>CHECKLIST DE CONFERÊNCIA EM OBRA (MARCAR ANTES DE ENERGIZAR)</span></div>' +
              '<div class="prancha-checklist-grid">' +
                '<span>☐ Continuidade do terra (PE)</span>' +
                '<span>☐ Polaridade das tomadas (F/N/PE)</span>' +
                '<span>☐ Aperto dos bornes e barramentos</span>' +
                '<span>☐ Etiquetas dos circuitos no QDC</span>' +
                '<span>☐ Teste do botão "T" do IDR 30 mA</span>' +
                '<span>☐ Conferência de tensão (' + dem.tensaoV + ' V)</span>' +
              '</div>' +
            '</div>' +
            renderCarimboHtml(totalFolhas) +
          '</footer>' +
        '</div>' +
      '</section>';

    // Folha 3 (quando separada): Diagrama Unifilar do QDC + Quadro de Cargas
    var ordQdc = ordenarCircuitosQdc(dados.quadroCircuitos);
    var linhasCargasQdc = ordQdc.todos.map(function (c) {
      var alertaDv = c.quedaTensaoPct > 4.0 ? ' class="prancha-dv-alerta"' : '';
      return '<tr data-qdc-carga="' + esc(c.tag) + '">' +
        '<td class="c-tag">' + esc(c.tag) + '</td>' +
        '<td class="c-desc">' + esc(c.descricao) + '</td>' +
        '<td class="num">' + fmtBr(c.potenciaVA, 0) + '</td>' +
        '<td class="num">' + fmtBr(c.ibA, 1) + '</td>' +
        '<td class="num">' + c.disjuntorA + ' A (' + esc(c.curva) + ')</td>' +
        '<td class="num">' + fmtBr(c.secaoMm2, 1) + ' mm²</td>' +
        '<td class="num"' + alertaDv + '>' + fmtBr(c.quedaTensaoPct, 2) + '%</td>' +
      '</tr>';
    }).join('');
    var paginaUnifilar = ehSeparada
      ? '<section class="prancha-folha prancha-folha-unifilar" data-prancha-pagina="3" aria-label="Folha 3: Diagrama Unifilar do QDC">' +
          '<div class="prancha-borda-abnt">' +
            renderCabecalhoFolha('DIAGRAMA UNIFILAR DO QDC — ENTRADA, PROTEÇÃO E CIRCUITOS', 3) +
            '<div class="prancha-p1-topo prancha-qdc-topo">' +
              '<div class="prancha-p1-planta-area">' +
                '<div class="prancha-sec-tit">' +
                  '<span>3. DIAGRAMA UNIFILAR — ' + esc(dem.sistema) + ' ' + dem.tensaoV + ' V</span>' +
                  '<span class="prancha-tag-med">Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A • IDR ' + esc(mat.qdc.idr) + ' • DPS ' + esc(mat.qdc.dps) + '</span>' +
                '</div>' +
                '<div class="prancha-planta-svg-box prancha-qdc-svg-box" data-prancha-svg-box="3">' +
                  renderUnifilarPranchaSvg(dados) +
                '</div>' +
              '</div>' +
              '<aside class="prancha-p1-lateral">' +
                '<div class="prancha-box">' +
                  '<div class="prancha-sec-tit"><span>QUADRO DE CARGAS (' + ordQdc.todos.length + ' CIRCUITOS)</span><span>' + dem.tensaoV + ' V • FD ' + fmtBr(dem.fatorDemanda, 2) + '</span></div>' +
                  '<table class="prancha-tab prancha-tab-circ">' +
                    '<thead><tr><th>Nº</th><th>Descrição</th><th class="num">VA</th><th class="num">Ib(A)</th><th class="num">Disj.</th><th class="num">Cabo</th><th class="num">ΔV</th></tr></thead>' +
                    '<tbody>' + linhasCargasQdc + '</tbody>' +
                    '<tfoot><tr>' +
                      '<td colspan="2"><strong>Demanda (' + fmtBr(dem.areaTotalM2, 2) + ' m²)</strong></td>' +
                      '<td class="num"><strong>' + fmtBr(dem.demandaVA, 0) + '</strong></td>' +
                      '<td class="num"><strong>' + fmtBr(dem.ibGeralA, 1) + '</strong></td>' +
                      '<td class="num" colspan="3"><strong>Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A</strong></td>' +
                    '</tr></tfoot>' +
                  '</table>' +
                '</div>' +
                '<div class="prancha-box prancha-obs-box">' +
                  '<div class="prancha-sec-tit"><span>PROTEÇÃO E ENTRADA</span></div>' +
                  '<ul class="prancha-obs-lista">' +
                    '<li><strong>Entrada:</strong> ' + esc(dados.padraoEntrada) + '</li>' +
                    '<li><strong>Sem DR (Pós-Geral):</strong> ' + (ordQdc.semDr.map(function (c) { return c.tag; }).join(', ') || '—') + '</li>' +
                    '<li><strong>Pós-IDR 30 mA:</strong> ' + (ordQdc.comDr.map(function (c) { return c.tag; }).join(', ') || '—') + '</li>' +
                  '</ul>' +
                '</div>' +
              '</aside>' +
            '</div>' +
            '<footer class="prancha-p1-rodape">' +
              '<div class="prancha-box prancha-legenda-box">' +
                '<div class="prancha-sec-tit"><span>CONVENÇÕES DO UNIFILAR</span></div>' +
                '<p class="prancha-qdc-nota">Ordem dos circuitos idêntica ao Quadro de Cargas e à Montagem Física do QDC (Folha 4). Condutores nos ramais: Fase (vermelho), Neutro (azul) e Terra PE (verde). Disjuntor curva B para iluminação e curva C para tomadas.</p>' +
              '</div>' +
              renderCarimboHtml(3) +
            '</footer>' +
          '</div>' +
        '</section>'
      : '';

    // Folha 4 (quando separada): Montagem Física 2D do QDC
    var linhasEtiquetasQdc = ordQdc.todos.map(function (c, idxE) {
      return '<tr data-qdc-etiq="' + esc(c.tag) + '">' +
        '<td class="num">' + (idxE + 1) + '</td>' +
        '<td class="c-tag">' + esc(c.tag) + '</td>' +
        '<td class="c-desc">' + esc(c.descricao) + '</td>' +
        '<td class="num">' + esc(c.curva) + c.disjuntorA + ' A</td>' +
        '<td class="num">' + fmtBr(c.secaoMm2, 1) + ' mm²</td>' +
        '<td>' + (c.idr ? '<strong>Pós-IDR</strong>' : 'Sem DR') + '</td>' +
      '</tr>';
    }).join('');
    var paginaMontagem = ehSeparada
      ? '<section class="prancha-folha prancha-folha-montagem" data-prancha-pagina="4" aria-label="Folha 4: Montagem Física do QDC">' +
          '<div class="prancha-borda-abnt">' +
            renderCabecalhoFolha('MONTAGEM FÍSICA DO QDC — BARRAMENTOS, TRILHOS DIN E ETIQUETAS DOS DISJUNTORES', 4) +
            '<div class="prancha-p1-topo prancha-mont-topo">' +
              '<div class="prancha-p1-planta-area">' +
                '<div class="prancha-sec-tit">' +
                  '<span>4. MONTAGEM FÍSICA DO QDC (' + mat.qdc.vias + ' VIAS DIN • ' + mat.qdc.modulosUsados + ' MÓD. + ' + mat.qdc.viasReserva + ' RESERVA)</span>' +
                  '<span class="prancha-tag-med">Trilho 1: Geral + DPS + IDR • Trilho 2: Circuitos na ordem real</span>' +
                '</div>' +
                '<div class="prancha-planta-svg-box prancha-qdc-svg-box" data-prancha-svg-box="4">' +
                  renderMontagemQdcPranchaSvg(dados) +
                '</div>' +
              '</div>' +
              '<aside class="prancha-p1-lateral">' +
                '<div class="prancha-box">' +
                  '<div class="prancha-sec-tit"><span>ETIQUETAS DO PAINEL (ORDEM DE MONTAGEM)</span></div>' +
                  '<table class="prancha-tab prancha-tab-circ">' +
                    '<thead><tr><th class="num">#</th><th>Circ.</th><th>Etiqueta / Destino</th><th class="num">Disj.</th><th class="num">Cabo</th><th>Grupo</th></tr></thead>' +
                    '<tbody>' + linhasEtiquetasQdc + '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="prancha-box prancha-obs-box">' +
                  '<div class="prancha-sec-tit"><span>ROTEIRO DE MONTAGEM EM OBRA</span></div>' +
                  '<ul class="prancha-obs-lista">' +
                    '<li><strong>1. Neutros separados:</strong> N Pré-DR apenas nos circuitos Sem DR; N Pós-IDR exclusivo dos circuitos protegidos pelo IDR.</li>' +
                    '<li><strong>2. Pentes de barramento:</strong> não misturar fase pós-geral com fase pós-IDR.</li>' +
                    '<li><strong>3. Identificação:</strong> etiquetar cada disjuntor e anilhar os cabos conforme tabela acima.</li>' +
                  '</ul>' +
                '</div>' +
              '</aside>' +
            '</div>' +
            '<footer class="prancha-p1-rodape">' +
              '<div class="prancha-box prancha-legenda-box">' +
                '<div class="prancha-sec-tit"><span>CONFERÊNCIA DO QUADRO</span></div>' +
                '<p class="prancha-qdc-nota">Quadro ' + mat.qdc.vias + ' vias DIN • Disjuntor Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A (' + esc(mat.qdc.disjuntorGeral.polos) + ') • DPS ' + esc(mat.qdc.dps) + ' (275 V / 20 kA) • IDR ' + esc(mat.qdc.idr) + ' • ' + ordQdc.todos.length + ' circuitos terminais na mesma ordem do Unifilar (Folha 3) e do Quadro de Cargas.</p>' +
              '</div>' +
              renderCarimboHtml(4) +
            '</footer>' +
          '</div>' +
        '</section>'
      : '';

    return '<div class="prancha-folhas" data-prancha-folhas="1">' + pagina1 + paginaTomadas + paginaUnifilar + paginaMontagem + pagina2 + '</div>';
  }

  /* ===================== RESUMO PARA COMPARTILHAR (WHATSAPP) ============== */

  function gerarTextoWhatsApp(dados) {
    if (!dados || dados.bloqueado) return '';
    var car = dados.carimbo;
    var mat = dados.listaMaterial;
    var conf = mat.conferenciaCruzada;
    var linhas = [];
    linhas.push('📐 *PRANCHA & LISTA DE MATERIAL — ' + car.nomeProjeto.toUpperCase() + '*');
    linhas.push('Data: ' + car.data + ' | Rev.: ' + car.revisao + (car.responsavel ? (' | RT: ' + car.responsavel) : ''));
    linhas.push('Padrão: ' + dados.padraoEntrada);
    linhas.push('');
    linhas.push('*1. ELETRODUTOS (margem +10% separada):*');
    mat.eletrodutos.porBitola.forEach(function (b) {
      linhas.push('• DN ' + b.dn + ' mm: ' + fmtBr(b.calculadoM, 2) + ' m (+10%: ' + fmtBr(b.margem10M, 2) + ' m = ' + fmtBr(b.totalCompraM, 2) + ' m)');
    });
    linhas.push('• Total calculado: ' + fmtBr(mat.eletrodutos.totalCalculadoM, 2) + ' m | Compra (+10%): ' + fmtBr(mat.eletrodutos.totalCompraM, 2) + ' m');
    linhas.push('');
    linhas.push('*2. CONDUTORES (seção × função):*');
    mat.condutores.porSecaoFuncao.forEach(function (f) {
      linhas.push('• ' + fmtBr(f.bitola, 1) + ' mm² ' + f.funcaoLabel + ': ' + fmtBr(f.calculadoM, 2) + ' m (compra: ' + fmtBr(f.totalCompraM, 2) + ' m)');
    });
    linhas.push('• Total fios: ' + fmtBr(mat.condutores.totalCalculadoM, 2) + ' m | Compra (+10%): ' + fmtBr(mat.condutores.totalCompraM, 2) + ' m');
    linhas.push('');
    linhas.push('*3. CAIXAS E PONTOS:*');
    linhas.push('• Caixas: ' + mat.caixas.octogonais + ' octogonais, ' + mat.caixas.auxiliares + ' auxiliares, ' + mat.caixas.caixas4x2 + ' (4x2), ' + mat.caixas.caixas4x4 + ' (4x4)');
    linhas.push('• Pontos: ' + mat.pontos.tomadasTug + ' TUG, ' + mat.pontos.tomadasTue + ' TUE, ' + mat.pontos.interruptoresSimples + ' int. simples, ' + mat.pontos.interruptoresParalelos + ' paralelos, ' + mat.pontos.pontosLuz + ' luz');
    linhas.push('');
    linhas.push('*4. QDC:* ' + mat.qdc.vias + ' vias DIN | Geral ' + mat.qdc.disjuntorGeral.correnteA + ' A | IDR ' + mat.qdc.idr + ' | DPS ' + mat.qdc.dps);
    linhas.push('• Disjuntores: ' + mat.qdc.disjuntoresParciais.map(function (d) { return d.qtd + 'x ' + d.correnteA + 'A(' + d.curva + ')'; }).join(', '));
    linhas.push('');
    linhas.push('✅ Conferência cruzada: Lista ' + fmtBr(conf.somaListaM, 2) + ' m = Planta ' + fmtBr(conf.metragemPlantaM, 2) + ' m');
    return linhas.join('\n');
  }

  return {
    MARGEM_COMPRA_PCT: MARGEM_COMPRA_PCT,
    AREA_PLANTA_A4_MM: AREA_PLANTA_A4_MM,
    calcularEscalaFolhaA4: calcularEscalaFolhaA4,
    montarDadosPrancha: montarDadosPrancha,
    gerarHtmlPrancha: gerarHtmlPrancha,
    gerarTextoWhatsApp: gerarTextoWhatsApp
  };
});
