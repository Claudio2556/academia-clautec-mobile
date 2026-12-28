/* ============================================================================
 * projeto-eletrico-modelo.js — Modelo Versionado e Cálculo Puro (NBR 5410 / Enel CE)
 * ----------------------------------------------------------------------------
 * Escopo Fase 1.1: Monofásico 220 V (F+N) — Padrão Enel Ceará (teto 40 A / 10 mm²).
 * Módulo 100% puro: SEM DOM, SEM localStorage, SEM window.* como canal.
 * ========================================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ProjetoEletricoModelo = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var SCHEMA_VERSION = 2;
  var TENSAO_PADRAO = 220;
  var TETO_MONOFASICO_A = 40;
  var SISTEMA_FIXO = {
    id: 'monofasico',
    nome: 'Monofásico 220 V (F+N)',
    sigla: 'F+N',
    polos: 1,
    tensao: TENSAO_PADRAO
  };

  var TIPOS_COMODO = [
    { id: 'sala',     nome: 'Sala',            grupo: 'seca' },
    { id: 'quarto',   nome: 'Quarto',          grupo: 'seca' },
    { id: 'cozinha',  nome: 'Cozinha',         grupo: 'cozinha' },
    { id: 'servico',  nome: 'Área de Serviço', grupo: 'servico' },
    { id: 'banheiro', nome: 'Banheiro',        grupo: 'banheiro' },
    { id: 'corredor', nome: 'Corredor/Hall',   grupo: 'seca' },
    { id: 'varanda',  nome: 'Varanda/Garagem', grupo: 'seca' }
  ];

  var PRESETS_TUE = [
    { nome: 'Chuveiro Elétrico 5500 W',           w: 5500, fp: 1.00 },
    { nome: 'Ar-Condicionado 9000 BTU (900 W)',   w: 900,  fp: 0.90 },
    { nome: 'Ar-Condicionado 12000 BTU (1200 W)', w: 1200, fp: 0.90 },
    { nome: 'Torneira Elétrica 4500 W',           w: 4500, fp: 1.00 },
    { nome: 'Forno Elétrico 2000 W',              w: 2000, fp: 1.00 },
    { nome: 'Micro-ondas 1400 W',                 w: 1400, fp: 0.95 },
    { nome: 'Máquina de Lavar 1000 W',            w: 1000, fp: 0.85 },
    { nome: 'Personalizado',                      w: 1000, fp: 1.00 }
  ];

  var DISJUNTORES = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100];

  // Ampacidades NBR 5410 Tabela 36 — Método B1, 2 condutores carregados, PVC 70 °C
  var AMPACIDADES_B1 = [
    { bitola: 1.5,  iz: 15.5 },
    { bitola: 2.5,  iz: 21.0 },
    { bitola: 4.0,  iz: 28.0 },
    { bitola: 6.0,  iz: 36.0 },
    { bitola: 10.0, iz: 50.0 },
    { bitola: 16.0, iz: 68.0 },
    { bitola: 25.0, iz: 89.0 }
  ];

  /* ======================= NORMALIZAÇÃO / MIGRAÇÃO ======================= */

  function parseNumBr(raw) {
    if (raw === undefined || raw === null || raw === '') return NaN;
    return parseFloat(String(raw).replace(',', '.'));
  }

  function normalizarFd(raw) {
    var v = parseNumBr(raw !== undefined && raw !== null ? raw : 0.80);
    if (!isFinite(v) || v <= 0) return 0.80;
    return Math.max(0.1, Math.min(1.5, v));
  }

  var QUADRO_MODULOS_OPCOES = [12, 16, 24, 36];

  function normalizarQuadroModulos(raw) {
    var n = parseInt(raw, 10);
    return QUADRO_MODULOS_OPCOES.indexOf(n) >= 0 ? n : 16;
  }

  function eraSistemaNaoMonofasico(rawSistema) {
    var s = String(rawSistema || '').trim().toLowerCase();
    return s === 'bifasico' || s === 'bifásico' || s === 'f+f' || s === '2f+n' || s === '2f' ||
      s === 'trifasico' || s === 'trifásico' || s === '3f+n' || s === '3f';
  }

  function clonarComodos(lista) {
    return (Array.isArray(lista) ? lista : []).map(function (c) {
      c = c || {};
      return {
        nome: c.nome !== undefined && c.nome !== null ? String(c.nome) : '',
        tipo: c.tipo || 'quarto',
        largura: c.largura !== undefined && c.largura !== null ? c.largura : 0,
        comprimento: c.comprimento !== undefined && c.comprimento !== null ? c.comprimento : 0,
        tugsManual: (c.tugsManual !== undefined && c.tugsManual !== null) ? c.tugsManual : '',
        ilumManual: (c.ilumManual !== undefined && c.ilumManual !== null) ? c.ilumManual : ''
      };
    });
  }

  function clonarTues(lista) {
    return (Array.isArray(lista) ? lista : []).map(function (t) {
      t = t || {};
      var item = {
        nome: t.nome !== undefined && t.nome !== null ? String(t.nome) : '',
        qtd: t.qtd !== undefined && t.qtd !== null ? t.qtd : 1,
        w: t.w !== undefined && t.w !== null ? t.w : 0,
        fp: t.fp !== undefined && t.fp !== null ? t.fp : 1
      };
      if (t.comodo !== undefined && t.comodo !== null && String(t.comodo).trim() !== '') {
        item.comodo = String(t.comodo);
      }
      if (t.minimo16A === true) item.minimo16A = true;
      return item;
    });
  }

  function clonarObjetoSimples(obj) {
    if (!obj || typeof obj !== 'object') return null;
    try { return JSON.parse(JSON.stringify(obj)); } catch (_) { return null; }
  }

  function criarProjeto(entrada, layout, salvoEm, migracaoAviso) {
    var ent = entrada || {};
    var par = ent.parametros || {};
    var fatorDemanda = normalizarFd(par.fatorDemanda !== undefined ? par.fatorDemanda : ent.fatorDemanda);
    var nomeProj = par.nome !== undefined && par.nome !== null ? String(par.nome) : (ent.nome !== undefined && ent.nome !== null ? String(ent.nome) : '');
    var quadroModulos = normalizarQuadroModulos(par.quadroModulos !== undefined ? par.quadroModulos : ent.quadroModulos);
    var proj = {
      schemaVersion: SCHEMA_VERSION,
      salvoEm: salvoEm || null,
      entrada: {
        parametros: {
          nome: nomeProj,
          sistema: SISTEMA_FIXO.id,
          tensao: TENSAO_PADRAO,
          fatorDemanda: fatorDemanda,
          quadroModulos: quadroModulos
        },
        comodos: clonarComodos(ent.comodos),
        tues: clonarTues(ent.tues)
      },
      layout: clonarObjetoSimples(layout)
    };
    if (migracaoAviso) proj.migracaoAviso = migracaoAviso;
    return proj;
  }

  /**
   * Migra automaticamente payloads v1 (legado) ou v2 (incluindo bifásico/trifásico
   * da Fase 1 ou TUEs 380 V) para Monofásico 220 V (F+N), sem perder cômodos nem TUEs.
   */
  function migrarProjeto(rawOuObj) {
    if (!rawOuObj) return null;
    var obj = rawOuObj;
    if (typeof rawOuObj === 'string') {
      try { obj = JSON.parse(rawOuObj); } catch (_) { return null; }
    }
    if (!obj || typeof obj !== 'object') return null;

    var rawSistema, rawTensao, rawFd, rawNome, rawQuadroModulos, rawComodos, rawTues, rawLayout, rawSalvoEm;
    if (obj.schemaVersion >= 2 && obj.entrada && typeof obj.entrada === 'object') {
      if (!Array.isArray(obj.entrada.comodos) || !Array.isArray(obj.entrada.tues)) return null;
      var par = obj.entrada.parametros || {};
      rawSistema = par.sistema;
      rawTensao = par.tensao;
      rawFd = par.fatorDemanda;
      rawNome = par.nome || '';
      rawQuadroModulos = par.quadroModulos;
      rawComodos = obj.entrada.comodos;
      rawTues = obj.entrada.tues;
      rawLayout = obj.layout || null;
      rawSalvoEm = obj.salvoEm || null;
    } else if (Array.isArray(obj.comodos) && Array.isArray(obj.tues)) {
      rawSistema = obj.sistema;
      rawTensao = obj.tensao;
      rawFd = obj.fatorDemanda;
      rawNome = obj.nome || '';
      rawQuadroModulos = obj.quadroModulos;
      rawComodos = obj.comodos;
      rawTues = obj.tues;
      rawLayout = obj.layout || null;
      rawSalvoEm = obj.salvoEm || null;
    } else {
      return null;
    }

    var tinhaTue380 = rawTues.some(function (t) { return t && parseFloat(t.tensao) === 380; });
    var eraNaoMono = eraSistemaNaoMonofasico(rawSistema);
    var eraOutraTensao = rawTensao !== undefined && parseFloat(rawTensao) !== TENSAO_PADRAO;
    var aviso = null;
    if (eraNaoMono || tinhaTue380 || eraOutraTensao) {
      aviso = 'Projeto convertido automaticamente para Monofásico 220 V (F+N). Todos os cômodos e TUEs foram preservados.';
    }

    return criarProjeto({
      parametros: { nome: rawNome, fatorDemanda: rawFd, quadroModulos: normalizarQuadroModulos(rawQuadroModulos) },
      comodos: rawComodos,
      tues: rawTues
    }, rawLayout, rawSalvoEm, aviso);
  }

  function exemploCasa5945() {
    return criarProjeto({
      parametros: { fatorDemanda: 0.80 },
      comodos: [
        { nome: 'Sala',            tipo: 'sala',     largura: 3,   comprimento: 5,   tugsManual: '' },
        { nome: 'Quarto 1',        tipo: 'quarto',   largura: 3,   comprimento: 3,   tugsManual: '' },
        { nome: 'Banheiro 1',      tipo: 'banheiro', largura: 1.5, comprimento: 1.5, tugsManual: '' },
        { nome: 'Corredor',        tipo: 'corredor', largura: 0.8, comprimento: 1.5, tugsManual: '' },
        { nome: 'Cozinha',         tipo: 'cozinha',  largura: 3,   comprimento: 4,   tugsManual: '' },
        { nome: 'Quarto 2',        tipo: 'quarto',   largura: 3,   comprimento: 4,   tugsManual: '' },
        { nome: 'Banheiro 2',      tipo: 'banheiro', largura: 2,   comprimento: 2,   tugsManual: '' },
        { nome: 'Área de Serviço', tipo: 'servico',  largura: 2,   comprimento: 2,   tugsManual: '' }
      ],
      tues: [
        { nome: 'Máquina de Lavar', qtd: 1, w: 1000, fp: 0.85 }
      ]
    }, null, null);
  }

  /* ======================= POLÍTICAS DE DIMENSIONAMENTO ================== */

  /** Disjuntor comercial estritamente acima de Ib (In > Ib). */
  function disjuntorComFolga(ib) {
    for (var i = 0; i < DISJUNTORES.length; i++) {
      if (DISJUNTORES[i] > ib) return DISJUNTORES[i];
    }
    return DISJUNTORES[DISJUNTORES.length - 1];
  }

  function disjuntorComercialSemFolga(ib) {
    for (var i = 0; i < DISJUNTORES.length; i++) {
      if (DISJUNTORES[i] >= ib) return DISJUNTORES[i];
    }
    return DISJUNTORES[DISJUNTORES.length - 1];
  }

  function bitolaParaCorrente(corrente, minimo) {
    var min = minimo || 2.5;
    for (var i = 0; i < AMPACIDADES_B1.length; i++) {
      if (AMPACIDADES_B1[i].bitola >= min && AMPACIDADES_B1[i].iz >= corrente) {
        return AMPACIDADES_B1[i].bitola;
      }
    }
    return 25;
  }

  /**
   * Identifica se uma TUE é de tomada em área molhada/serviço (mínimo 16 A).
   * Demais TUEs seguem apenas folga (próximo comercial acima de Ib).
   */
  function tueExigeMinimo16A(tueOrig) {
    if (!tueOrig) return false;
    if (tueOrig.minimo16A === true) return true;
    var nm = String(tueOrig.nome || '').toLowerCase();
    return nm.indexOf('máquina de lavar') >= 0 ||
      nm.indexOf('maquina de lavar') >= 0 ||
      nm.indexOf('lavadora') >= 0 ||
      nm.indexOf('secadora') >= 0 ||
      nm.indexOf('tanquinho') >= 0 ||
      nm.indexOf('lava-lou') >= 0 ||
      nm.indexOf('lava lou') >= 0;
  }

  /**
   * Dimensiona circuito terminal respeitando Ib < In <= Iz (NBR 5410):
   * - Iluminação: 10 A permitido (mín. 1,5 mm²), sempre In > Ib.
   * - TUGs e TUEs de tomada em área molhada/serviço: mínimo 16 A (mín. 2,5 mm²).
   * - Demais TUEs: somente folga In > Ib (mín. 2,5 mm²).
   */
  function dimensionarCircuitoTerminal(ib, exigeMin16A, minCabo) {
    var disjBase = disjuntorComercialSemFolga(ib);
    var disjFolga = disjuntorComFolga(ib);
    var disjFinal = exigeMin16A ? Math.max(16, disjFolga) : disjFolga;
    var cabo = bitolaParaCorrente(disjFinal, minCabo);

    var motivo = null;
    if (exigeMin16A && disjFinal === 16 && disjFolga < 16) {
      motivo = '16 A por mínimo de tomadas';
    } else if (disjFinal > disjBase) {
      motivo = disjFinal + ' A por folga acima de Ib (In > Ib)';
    }

    return {
      disj: disjFinal,
      cabo: cabo,
      motivoDisjuntor: motivo
    };
  }

  /**
   * Padrão de entrada Enel Ceará — Monofásico 220 V (F+N), teto 40 A / 10 mm².
   * Acima do teto: NÃO dimensiona ramal maior como se fosse monofásico.
   */
  function padraoMonofasicoEnelCeara(ibGeral, demandaVA) {
    var fora = ibGeral >= TETO_MONOFASICO_A;
    if (fora) {
      return {
        foraDoMonofasico: true,
        disjEnel: null,
        fase: null,
        neutro: null,
        terra: null,
        cabo: null,
        polos: 1,
        tipo: 'Fora do padrão monofásico (pede bifásico)',
        aviso: 'Carga acima do teto monofásico Enel CE (40 A / 10 mm²): Ib = ' +
          fmtBR(ibGeral, 1) + ' A (Demanda ' + fmtBR(demandaVA, 0) + ' VA) pede padrão bifásico.',
        condutores: { fases: 1, neutro: 1, terra: 1 }
      };
    }
    return {
      foraDoMonofasico: false,
      disjEnel: 40,
      fase: 10,
      neutro: 10,
      terra: 6,
      cabo: 10,
      polos: 1,
      tipo: 'Monofásico 220 V (F+N)',
      aviso: null,
      condutores: { fases: 1, neutro: 1, terra: 1 }
    };
  }

  /* ======================= CÁLCULO DE CÔMODO ============================= */

  function vaDaTug(tipo, idx) {
    if (tipo === 'banheiro') return 600;
    if (tipo === 'cozinha' || tipo === 'servico') return (idx || 0) < 3 ? 600 : 100;
    return 100;
  }

  function calcularVaTue(t) {
    t = t || {};
    var qtd = Math.max(1, parseInt(t.qtd, 10) || 1);
    var w = Math.max(0, parseNumBr(t.w) || 0);
    var fp = Math.max(0.5, Math.min(1.0, parseNumBr(t.fp) || 1.0));
    return Math.round((w * qtd) / fp);
  }

  function calcularComodo(c) {
    var larg = Math.max(0, parseNumBr(c.largura) || 0);
    var comp = Math.max(0, parseNumBr(c.comprimento) || 0);
    var area = +(larg * comp).toFixed(4);
    var perim = +(2 * (larg + comp)).toFixed(4);

    var ilumVA = 0;
    if (area > 0) {
      var ilumMan = (c.ilumManual !== null && c.ilumManual !== undefined && c.ilumManual !== '')
        ? parseFloat(String(c.ilumManual).replace(',', '.'))
        : NaN;
      ilumVA = (isFinite(ilumMan) && ilumMan > 0)
        ? Math.round(ilumMan)
        : (area <= 6 ? 100 : 100 + Math.floor((area - 6) / 4) * 60);
    }

    var minTugs = 0;
    if (area > 0) {
      switch (c.tipo) {
        case 'banheiro':
          minTugs = 1;
          break;
        case 'cozinha':
        case 'servico':
          minTugs = Math.max(1, Math.ceil(perim / 3.5));
          break;
        case 'sala':
        case 'quarto':
          minTugs = Math.max(1, Math.ceil(perim / 5.0));
          break;
        case 'varanda':
          minTugs = area < 2 ? 0 : 1;
          break;
        case 'corredor':
          if (area <= 2.25) minTugs = 0;
          else if (area <= 6) minTugs = 1;
          else minTugs = Math.ceil(perim / 5.0);
          break;
        default:
          minTugs = 1;
      }
    }

    var qtdTugs = (c.tugsManual !== null && c.tugsManual !== undefined && c.tugsManual !== '')
      ? Math.max(0, parseInt(c.tugsManual, 10) || 0)
      : minTugs;

    var tugVA = 0;
    if (c.tipo === 'banheiro') {
      tugVA = qtdTugs * 600;
    } else if (c.tipo === 'cozinha' || c.tipo === 'servico') {
      var ate3 = Math.min(3, qtdTugs);
      var exc = Math.max(0, qtdTugs - 3);
      tugVA = ate3 * 600 + exc * 100;
    } else {
      tugVA = qtdTugs * 100;
    }

    return {
      area: area,
      perim: perim,
      ilumVA: ilumVA,
      minTugs: minTugs,
      qtdTugs: qtdTugs,
      tugVA: tugVA
    };
  }

  /* ======================= CÁLCULO PURO DO PROJETO ======================= */

  function calcularProjeto(projetoOuLegado) {
    var proj = migrarProjeto(projetoOuLegado) || criarProjeto({}, null, null);
    var tensao = TENSAO_PADRAO;
    var fd = proj.entrada.parametros.fatorDemanda;

    var areaTotal = 0, totalIlum = 0, totalTugQtd = 0, totalTugVA = 0;
    var vaSecas = 0, vaCozinha = 0, vaServico = 0, vaBanheiros = 0;
    var linhasComodos = [];

    proj.entrada.comodos.forEach(function (c) {
      var r = calcularComodo(c);
      areaTotal += r.area;
      totalIlum += r.ilumVA;
      totalTugQtd += r.qtdTugs;
      totalTugVA += r.tugVA;
      if (c.tipo === 'cozinha') vaCozinha += r.tugVA;
      else if (c.tipo === 'servico') vaServico += r.tugVA;
      else if (c.tipo === 'banheiro') vaBanheiros += r.tugVA;
      else vaSecas += r.tugVA;
      linhasComodos.push({ orig: c, calc: r });
    });

    var totalTueVA = 0, totalTueW = 0;
    var linhasTues = [];
    proj.entrada.tues.forEach(function (t) {
      var qtd = Math.max(1, parseInt(t.qtd, 10) || 1);
      var w = Math.max(0, parseNumBr(t.w) || 0);
      var fp = Math.max(0.5, Math.min(1.0, parseNumBr(t.fp) || 1.0));
      var va = calcularVaTue(t);
      totalTueW += w * qtd;
      totalTueVA += va;
      linhasTues.push({
        orig: t,
        qtd: qtd,
        w: w,
        fp: fp,
        tensao: tensao,
        sistemaCircuito: 'F+N',
        va: va
      });
    });

    var circuitos = [];
    var nCirc = 1;

    function adicionarCircuito(opts) {
      var num = nCirc++;
      circuitos.push({
        num: num,
        tag: 'C' + num,
        nome: opts.nome,
        tipo: opts.tipo,
        categoria: opts.categoria,
        sistemaCircuito: 'F+N',
        fases: 1,
        temNeutro: true,
        polos: 1,
        tensao: tensao,
        va: opts.va,
        ib: opts.ib,
        cabo: opts.cabo,
        disj: opts.disj,
        curva: opts.curva,
        idr: opts.idr,
        motivoDisjuntor: opts.motivoDisjuntor || null
      });
    }

    if (totalIlum > 0) {
      var ibIlum = totalIlum / tensao;
      var dimIlum = dimensionarCircuitoTerminal(ibIlum, false, 1.5);
      adicionarCircuito({
        nome: 'Iluminação Geral',
        tipo: 'iluminacao',
        categoria: 'iluminacao',
        va: totalIlum,
        ib: ibIlum,
        cabo: dimIlum.cabo,
        disj: dimIlum.disj,
        curva: 'B',
        idr: false,
        motivoDisjuntor: dimIlum.motivoDisjuntor
      });
    }

    if (vaSecas > 0) {
      var ibSecas = vaSecas / tensao;
      var dimSecas = dimensionarCircuitoTerminal(ibSecas, true, 2.5);
      adicionarCircuito({
        nome: 'TUGs Áreas Secas (Salas, Quartos, Corredor, Varanda)',
        tipo: 'tug',
        categoria: 'tug_seca',
        va: vaSecas,
        ib: ibSecas,
        cabo: dimSecas.cabo,
        disj: dimSecas.disj,
        curva: 'C',
        idr: false,
        motivoDisjuntor: dimSecas.motivoDisjuntor
      });
    }

    if (vaCozinha > 0) {
      var ibCoz = vaCozinha / tensao;
      var dimCoz = dimensionarCircuitoTerminal(ibCoz, true, 2.5);
      adicionarCircuito({
        nome: 'TUGs Cozinha',
        tipo: 'tug',
        categoria: 'tug_cozinha',
        va: vaCozinha,
        ib: ibCoz,
        cabo: dimCoz.cabo,
        disj: dimCoz.disj,
        curva: 'C',
        idr: true,
        motivoDisjuntor: dimCoz.motivoDisjuntor
      });
    }

    if (vaServico > 0) {
      var ibServ = vaServico / tensao;
      var dimServ = dimensionarCircuitoTerminal(ibServ, true, 2.5);
      adicionarCircuito({
        nome: 'TUGs Área de Serviço',
        tipo: 'tug',
        categoria: 'tug_servico',
        va: vaServico,
        ib: ibServ,
        cabo: dimServ.cabo,
        disj: dimServ.disj,
        curva: 'C',
        idr: true,
        motivoDisjuntor: dimServ.motivoDisjuntor
      });
    }

    if (vaBanheiros > 0) {
      var ibBan = vaBanheiros / tensao;
      var dimBan = dimensionarCircuitoTerminal(ibBan, true, 2.5);
      adicionarCircuito({
        nome: 'TUGs Banheiros',
        tipo: 'tug',
        categoria: 'tug_banheiro',
        va: vaBanheiros,
        ib: ibBan,
        cabo: dimBan.cabo,
        disj: dimBan.disj,
        curva: 'C',
        idr: true,
        motivoDisjuntor: dimBan.motivoDisjuntor
      });
    }

    linhasTues.forEach(function (lt) {
      if (lt.va <= 0) return;
      var ibT = lt.va / tensao;
      var exige16 = tueExigeMinimo16A(lt.orig);
      var dimT = dimensionarCircuitoTerminal(ibT, exige16, 2.5);
      var curvaT = lt.fp >= 0.98 ? 'B' : 'C';
      adicionarCircuito({
        nome: 'TUE: ' + (lt.orig.nome || 'Equipamento') + (lt.qtd > 1 ? ' (' + lt.qtd + 'x)' : ''),
        tipo: 'tue',
        categoria: 'tue',
        va: lt.va,
        ib: ibT,
        cabo: dimT.cabo,
        disj: dimT.disj,
        curva: curvaT,
        idr: true,
        motivoDisjuntor: dimT.motivoDisjuntor
      });
    });

    var potenciaInstalada = totalIlum + totalTugVA + totalTueVA;
    var demandaVA = Math.round(potenciaInstalada * fd);
    var ibGeral = demandaVA > 0 ? (demandaVA / tensao) : 0;

    var enel = padraoMonofasicoEnelCeara(ibGeral, demandaVA);
    var foraDoMonofasico = enel.foraDoMonofasico;
    var disjGeral = foraDoMonofasico ? null : (ibGeral > 0 ? 40 : 0);
    var idrA = foraDoMonofasico ? null : 40;
    var idrTexto = foraDoMonofasico ? 'Fora do padrão monofásico' : '40 A / 30 mA';

    return {
      schemaVersion: SCHEMA_VERSION,
      tensao: tensao,
      sistemaId: SISTEMA_FIXO.id,
      sistema: SISTEMA_FIXO.sigla,
      sistemaNome: SISTEMA_FIXO.nome,
      polosEntrada: 1,
      fatorDemanda: fd,
      quadroModulos: normalizarQuadroModulos(proj.entrada.parametros.quadroModulos),
      areaTotal: +areaTotal.toFixed(2),
      totalIlum: totalIlum,
      totalTugQtd: totalTugQtd,
      totalTugVA: totalTugVA,
      totalTueVA: totalTueVA,
      totalTueW: totalTueW,
      potenciaInstalada: potenciaInstalada,
      demandaVA: demandaVA,
      ibGeral: ibGeral,
      tetoMonofasicoA: TETO_MONOFASICO_A,
      foraDoMonofasico: foraDoMonofasico,
      avisoMonofasico: enel.aviso,
      disjGeral: disjGeral,
      enel: enel,
      idrA: idrA,
      idr: idrTexto,
      qtdDps: 1,
      dps: 'Classe II (275 V / 20 kA)',
      migracaoAviso: proj.migracaoAviso || null,
      comodos: linhasComodos,
      tues: linhasTues,
      circuitos: circuitos
    };
  }

  function fmtBR(n, dec) {
    return Number(n || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: dec || 0,
      maximumFractionDigits: dec || 0
    });
  }

  function gerarTextoResumo(r) {
    var linhas = [];
    linhas.push('📐 LEVANTAMENTO DE CARGA E DEMANDA (NBR 5410)');
    linhas.push('Bancada Virtual Elétrica — Clautec');
    linhas.push('----------------------------------------');
    linhas.push('• Tensão / Sistema: 220 V (F+N) — Monofásico | FD global didático: ' + fmtBR(r.fatorDemanda, 2));
    linhas.push('• Área Total: ' + fmtBR(r.areaTotal, 2) + ' m²');
    linhas.push('• Iluminação: ' + fmtBR(r.totalIlum, 0) + ' VA');
    linhas.push('• TUGs: ' + r.totalTugQtd + ' pontos (' + fmtBR(r.totalTugVA, 0) + ' VA)');
    if (r.totalTueVA > 0) {
      linhas.push('• TUEs: ' + fmtBR(r.totalTueVA, 0) + ' VA (' + fmtBR(r.totalTueW, 0) + ' W)');
    }
    linhas.push('• Potência Instalada: ' + fmtBR(r.potenciaInstalada, 0) + ' VA');
    linhas.push('• Demanda Calculada: ' + fmtBR(r.demandaVA, 0) + ' VA');
    linhas.push('• Corrente de Projeto (Ib): ' + fmtBR(r.ibGeral, 1) + ' A');
    linhas.push('');
    linhas.push('⚡ PADRÃO DE ENTRADA (ENEL CEARÁ) & QDC');
    if (r.foraDoMonofasico) {
      linhas.push('• ATENÇÃO: FORA DO PADRÃO MONOFÁSICO (teto 40 A / 10 mm²)');
      linhas.push('• ' + r.avisoMonofasico);
    } else {
      linhas.push('• Disjuntor Geral (NBR): ' + r.disjGeral + ' A (1P)');
      linhas.push(
        '• Sugestão Enel Ceará: ' + r.enel.tipo +
        ' | Disjuntor ' + r.enel.disjEnel + ' A' +
        ' | Fase ' + fmtBR(r.enel.fase, 0) + ' mm²' +
        ' | Neutro ' + fmtBR(r.enel.neutro, 0) + ' mm²' +
        ' | Terra mín. ' + fmtBR(r.enel.terra, 0) + ' mm²'
      );
      linhas.push('• Proteção QDC: IDR ' + r.idr + ' + DPS ' + r.dps);
    }
    linhas.push('');
    linhas.push('🔌 DIVISÃO DE CIRCUITOS (' + r.circuitos.length + ')');
    r.circuitos.forEach(function (c) {
      var mot = c.motivoDisjuntor ? (' — ' + c.motivoDisjuntor) : '';
      linhas.push(
        'C' + c.num + ' — ' + c.nome + ': ' +
        fmtBR(c.va, 0) + ' VA | ' + fmtBR(c.ib, 1) + ' A | Cabo ' +
        String(c.cabo).replace('.', ',') + ' mm² | Disj. ' + c.disj + ' A (Curva ' + c.curva + ')' +
        (c.idr ? ' [IDR]' : '') + mot
      );
    });
    return linhas.join('\n');
  }

  return {
    SCHEMA_VERSION: SCHEMA_VERSION,
    TENSAO_PADRAO: TENSAO_PADRAO,
    TETO_MONOFASICO_A: TETO_MONOFASICO_A,
    SISTEMA_FIXO: SISTEMA_FIXO,
    TIPOS_COMODO: TIPOS_COMODO,
    PRESETS_TUE: PRESETS_TUE,
    DISJUNTORES: DISJUNTORES,
    criarProjeto: criarProjeto,
    migrarProjeto: migrarProjeto,
    exemploCasa5945: exemploCasa5945,
    disjuntorComFolga: disjuntorComFolga,
    bitolaParaCorrente: bitolaParaCorrente,
    tueExigeMinimo16A: tueExigeMinimo16A,
    dimensionarCircuitoTerminal: dimensionarCircuitoTerminal,
    padraoMonofasicoEnelCeara: padraoMonofasicoEnelCeara,
    vaDaTug: vaDaTug,
    calcularVaTue: calcularVaTue,
    calcularComodo: calcularComodo,
    calcularProjeto: calcularProjeto,
    gerarTextoResumo: gerarTextoResumo
  };
});
