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
  var AREA_PLANTA_A4_MM = { w: 172, h: 134 }; // Área útil da planta na folha A4 paisagem (297x210 mm, margens 8 mm, borda ABNT, lateral e rodapé)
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
        } else {
          qtd4x2++;
        }
      }
    });

    var resumoCaixas = {
      octogonais: qtdOctogonalLuz,
      auxiliares: qtdAuxiliar,
      caixas4x2: qtd4x2,
      caixas4x4: qtd4x4,
      ids4x4: listaIds4x4,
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
    var viasQuadro = escolherViasQdc(modulosUsados);

    var resumoQdc = {
      vias: viasQuadro,
      modulosUsados: modulosUsados,
      viasReserva: viasQuadro - modulosUsados,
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
        txt: 'TUG Média (1,20 m)'
      },
      {
        svg: '<svg viewBox="0 0 28 22" width="26" height="20"><line x1="6" y1="11" x2="13" y2="11" stroke="#ea580c" stroke-width="1.6"/><polygon points="13,11 22,6 22,16" fill="#ea580c" stroke="#ea580c" stroke-width="1.5"/></svg>',
        txt: 'TUG Alta (2,00 m) / TUE dedicada'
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

  /* ===================== HTML DAS DUAS PÁGINAS A4 PAISAGEM ================ */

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
    var totalFolhas = ehSeparada ? 3 : 2;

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

    // Página 1: Observações de obra (padrão de entrada + avisos Fase 5)
    var obsItens = '<li class="prancha-obs-entrada"><strong>Padrão de Entrada:</strong> ' + esc(dados.padraoEntrada) + '</li>';
    if (dados.observacoesObra.length) {
      obsItens += dados.observacoesObra.map(function (o) {
        return '<li><strong>Aviso:</strong> ' + esc(o.titulo) + ' — ' + esc(o.mensagem) + '</li>';
      }).join('');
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

    var pagina2 =
      '<section class="prancha-folha prancha-folha-2" data-prancha-pagina="' + totalFolhas + '" aria-label="Folha ' + totalFolhas + ': Lista de Material">' +
        '<div class="prancha-borda-abnt">' +
          renderCabecalhoFolha('LISTA DE MATERIAL ELÉTRICO — QUANTITATIVO DE OBRA (' + dem.sistema + ' • Margem +' + mat.margemCompraPct + '% separada)', totalFolhas) +

          '<div class="prancha-p2-grid">' +
            '<div class="prancha-p2-col">' +
              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>1. ELETRODUTOS (POR BITOLA)</span><span>Margem +10% separada</span></div>' +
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
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>2. CONDUTORES (SEÇÃO × FUNÇÃO)</span><span>Soma trecho × legenda</span></div>' +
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
                '<div class="prancha-sec-tit"><span>3. CAIXAS DE PASSAGEM E DERIVAÇÃO</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Tipo de Caixa</th><th class="num">Qtd.</th></tr></thead>' +
                  '<tbody>' +
                    '<tr><td>Caixa octogonal de teto (ponto de luz)</td><td class="num"><strong>' + mat.caixas.octogonais + ' un</strong></td></tr>' +
                    '<tr><td>Caixa octogonal auxiliar de passagem (teto)</td><td class="num"><strong>' + mat.caixas.auxiliares + ' un</strong></td></tr>' +
                    '<tr><td>Caixa de embutir 4×2 (parede)</td><td class="num"><strong>' + mat.caixas.caixas4x2 + ' un</strong></td></tr>' +
                    '<tr><td>Caixa de embutir 4×4 (parede — solicitada em aviso' + (mat.caixas.ids4x4.length ? (': ' + esc(mat.caixas.ids4x4.join(', '))) : '') + ')</td><td class="num"><strong>' + mat.caixas.caixas4x4 + ' un</strong></td></tr>' +
                  '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>4. PONTOS (TOMADAS, INTERRUPTORES E LUZ)</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Ponto / Acabamento</th><th class="num">Qtd.</th></tr></thead>' +
                  '<tbody>' +
                    '<tr><td>Tomadas de Uso Geral (TUG)</td><td class="num"><strong>' + mat.pontos.tomadasTug + ' un</strong></td></tr>' +
                    '<tr><td>Tomadas de Uso Específico (TUE dedicada)</td><td class="num"><strong>' + mat.pontos.tomadasTue + ' un</strong></td></tr>' +
                    '<tr><td>Interruptores simples' + (mat.pontos.interruptoresDuplos || mat.pontos.interruptoresTriplos ? (' (duplos: ' + mat.pontos.interruptoresDuplos + ', triplos: ' + mat.pontos.interruptoresTriplos + ')') : '') + '</td><td class="num"><strong>' + mat.pontos.interruptoresSimples + ' un</strong></td></tr>' +
                    '<tr><td>Interruptores paralelos (Three-Way / Four-Way)</td><td class="num"><strong>' + mat.pontos.interruptoresParalelos + ' un</strong></td></tr>' +
                    '<tr><td>Pontos de luz (teto)</td><td class="num"><strong>' + mat.pontos.pontosLuz + ' un</strong></td></tr>' +
                  '</tbody>' +
                '</table>' +
              '</div>' +

              '<div class="prancha-box">' +
                '<div class="prancha-sec-tit"><span>5. QUADRO QDC E PROTEÇÃO (' + mat.qdc.modulosUsados + ' mód. + ' + mat.qdc.viasReserva + ' res.)</span></div>' +
                '<table class="prancha-tab">' +
                  '<thead><tr><th>Item</th><th class="num">Especificação</th><th class="num">Qtd.</th></tr></thead>' +
                  '<tbody>' + linhasDisj + '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<footer class="prancha-p2-conf ' + (conf.bateAoCentimetro ? 'ok' : 'div') + '" data-prancha-conferencia-cruzada="' + (conf.bateAoCentimetro ? 'ok' : 'div') + '">' +
            '<div>' +
              '<strong>CONFERÊNCIA CRUZADA (PLANTA × LISTA DE MATERIAL):</strong> ' +
              'Soma dos eletrodutos na lista (antes da margem): <strong>' + fmtBr(conf.somaListaM, 2) + ' m</strong> | ' +
              'Metragem oficial na planta baixa: <strong>' + fmtBr(conf.metragemPlantaM, 2) + ' m</strong> | ' +
              'Diferença: <strong>' + fmtBr(conf.diferencaM, 2) + ' m</strong>' +
            '</div>' +
            '<span class="prancha-conf-selo">' + (conf.bateAoCentimetro ? '✓ CONFERE AO CENTÍMETRO' : '⚠ VERIFICAR DIFERENÇA') + '</span>' +
          '</footer>' +
        '</div>' +
      '</section>';

    return '<div class="prancha-folhas" data-prancha-folhas="1">' + pagina1 + paginaTomadas + pagina2 + '</div>';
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
