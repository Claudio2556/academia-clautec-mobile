/* =============================================================================
   simulation-engine.js — Motor de Simulação Elétrica & Verificação NBR 5410
   Calcula em tempo real correntes por circuito, carregamento das fases F1/F2,
   potência ativa total (kW), fator de potência estimado e alertas normativos.
   ============================================================================= */
(function (root) {
  'use strict';

  /**
   * Executa o cálculo elétrico completo do estado atual do projeto.
   * Por quê? Mantém o cálculo puro e desacoplado da UI (DOM/SVG), facilitando
   * testes, recálculo instantâneo após cada edição e validação NBR 5410.
   */
  function calcularSimulacao(projeto) {
    var q = projeto.quadro;
    var vNom = q.tensaoV || 220;

    var djGeral = projeto.protecoes.find(function (p) { return p.id === q.djGeralId; });
    var drGeral = projeto.protecoes.find(function (p) { return p.tipo === 'dr'; });
    var dpsList = projeto.protecoes.filter(function (p) { return p.tipo === 'dps'; });

    var temEnergiaQdg = !!(q.energizado && q.djPadraoOn && (!djGeral || djGeral.ligado));
    var temDrOk = !drGeral || drGeral.ligado;

    var potenciaTotalW = 0;
    var sTotalVA = 0;
    var correnteF1 = 0;
    var correnteF2 = 0;
    var cargasAtivas = 0;

    var cfgQ = (root.QDGModel && typeof root.QDGModel.obterConfigQuadro === 'function')
      ? root.QDGModel.obterConfigQuadro(q.capacidadeModulos || 16)
      : { capacidadeModulos: 16, trilhos: 2, modulosPorTrilho: 8 };
    var capTotal = cfgQ.capacidadeModulos;
    var trilhosQ = cfgQ.trilhos;
    var capTrilho = cfgQ.modulosPorTrilho;
    var modFn = (root.QDGModel && typeof root.QDGModel.modulosDoAparelho === 'function')
      ? root.QDGModel.modulosDoAparelho
      : function (x) { return (x && x.polos) ? x.polos : 1; };
    var accTopSim = 0;
    projeto.protecoes.forEach(function (pr) { accTopSim += modFn(pr); });
    var accBotSim = 0;
    var accMidSim = 0;

    var circuitosCalc = projeto.circuitos.map(function (c) {
      var nModC = modFn(c);
      var foraDoQuadro = false;
      if (accBotSim + nModC <= capTrilho) {
        accBotSim += nModC;
      } else if (trilhosQ >= 3 && accMidSim + nModC <= capTrilho) {
        accMidSim += nModC;
      } else if (accTopSim + nModC <= capTrilho) {
        accTopSim += nModC;
      } else {
        foraDoQuadro = true;
      }
      var alimentado = !foraDoQuadro && temEnergiaQdg && (!c.drProtegido || temDrOk) && c.ligado && !c.desarmado;
      var fp = Math.max(0.5, Math.min(1, c.fp || 0.85));
      var pW = alimentado ? Math.max(0, Number(c.potenciaW) || 0) : 0;
      var sVA = pW > 0 ? (pW / fp) : 0;
      var iA = pW > 0 ? (sVA / vNom) : 0;
      var pct = c.In > 0 ? Math.round((iA / c.In) * 100) : 0;
      var sobrecarga = iA > c.In;

      if (alimentado && pW > 0) {
        cargasAtivas++;
        potenciaTotalW += pW;
        sTotalVA += sVA;
        if (c.fase === 'F2') correnteF2 += iA;
        else correnteF1 += iA;
      }

      return {
        id: c.id,
        nome: c.nome,
        fase: c.fase,
        In: c.In,
        curva: c.curva || 'C',
        caboMm2: c.caboMm2,
        potenciaW: pW,
        va: Math.round(sVA),
        fp: fp,
        correnteA: iA,
        pctDisjuntor: pct,
        alimentado: alimentado,
        foraDoQuadro: foraDoQuadro,
        sobrecarga: sobrecarga,
        ligado: c.ligado,
        desarmado: c.desarmado,
        drProtegido: !!c.drProtegido
      };
    });

    var inGeral = djGeral ? djGeral.In : 40;
    var maiorFaseA = Math.max(correnteF1, correnteF2);
    var fpEstimado = sTotalVA > 0 ? (potenciaTotalW / sTotalVA) : 1.0;

    // Contagem de peças (Padrão + Caixa Passagem + 2 Barramentos + Proteções + Circuitos)
    var totalPecas = 4 + projeto.protecoes.length + projeto.circuitos.length;
    var totalFios = 13 + (projeto.circuitos.length * 3);

    return {
      energizado: temEnergiaQdg,
      potenciaTotalW: potenciaTotalW,
      potenciaTotalKw: potenciaTotalW / 1000,
      correnteF1: correnteF1,
      correnteF2: correnteF2,
      pctF1: Math.min(150, Math.round((correnteF1 / inGeral) * 100)),
      pctF2: Math.min(150, Math.round((correnteF2 / inGeral) * 100)),
      maiorFaseA: maiorFaseA,
      inGeral: inGeral,
      fpEstimado: fpEstimado,
      cargasAtivas: cargasAtivas,
      dpsAtivos: dpsList.filter(function (d) { return d.ok; }).length,
      dpsTotal: dpsList.length,
      totalPecas: totalPecas,
      totalFios: totalFios,
      circuitos: circuitosCalc
    };
  }

  /**
   * Auditoria automatizada NBR 5410 para o botão "Verificação".
   */
  function verificarNbr5410(projeto, sim) {
    var itens = [];
    var temDr = projeto.protecoes.some(function (p) { return p.tipo === 'dr'; });
    var dpsQueimado = projeto.protecoes.some(function (p) { return p.tipo === 'dps' && !p.ok; });

    itens.push({
      ok: temDr,
      titulo: 'Proteção Diferencial Residual (DR 30 mA)',
      detalhe: temDr ? 'IDR 40A / 30 mA presente protegendo circuitos terminais.' : 'Ausência de DR/IDR obrigatório em áreas molhadas (NBR 5410).'
    });

    itens.push({
      ok: !dpsQueimado,
      titulo: 'Proteção contra Surtos (DPS Classe II)',
      detalhe: dpsQueimado ? 'Um ou mais DPS atuou/queimou após surto! Substitua o cartucho (bandeira vermelha).' : 'Todos os módulos DPS estão íntegros (bandeira verde OK).'
    });

    sim.circuitos.forEach(function (c) {
      if (c.sobrecarga) {
        itens.push({
          ok: false,
          titulo: c.id + ' (' + c.nome + ') em sobrecarga',
          detalhe: 'Corrente de ' + c.correnteA.toFixed(1) + ' A excede o disjuntor de ' + c.In + ' A (' + c.pctDisjuntor + '%).'
        });
      }
      var maxAmpCabo = c.caboMm2 >= 6 ? 36 : (c.caboMm2 >= 4 ? 28 : (c.caboMm2 >= 2.5 ? 21 : 15));
      if (c.In > maxAmpCabo) {
        itens.push({
          ok: false,
          titulo: 'Coordenação cabo × disjuntor em ' + c.id,
          detalhe: 'Disjuntor de ' + c.In + ' A acima da capacidade típica do cabo de ' + c.caboMm2 + ' mm² (' + maxAmpCabo + ' A).'
        });
      }
    });

    if (sim.maiorFaseA > sim.inGeral) {
      itens.push({
        ok: false,
        titulo: 'Sobrecarga no Disjuntor Geral (' + sim.inGeral + ' A)',
        detalhe: 'Maior fase atingiu ' + sim.maiorFaseA.toFixed(1) + ' A. Redistribua os circuitos entre F1 e F2.'
      });
    } else {
      itens.push({
        ok: true,
        titulo: 'Balanceamento e Geral (' + sim.inGeral + ' A)',
        detalhe: 'F1 = ' + sim.correnteF1.toFixed(1) + ' A (' + sim.pctF1 + '%) | F2 = ' + sim.correnteF2.toFixed(1) + ' A (' + sim.pctF2 + '%).'
      });
    }
    return itens;
  }

  root.QDGSim = {
    calcularSimulacao: calcularSimulacao,
    verificarNbr5410: verificarNbr5410
  };
})(window);
