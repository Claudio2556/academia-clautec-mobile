/* ============================================================================
 * demanda-nbr5410.js — Levantamento de Carga e Demanda Residencial
 * NBR 5410 + Orientação Padrão de Entrada Enel Ceará (Clautec)
 * ========================================================================== */
(function (root) {
  'use strict';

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
    { nome: 'Chuveiro Elétrico 5500 W',          w: 5500, fp: 1.00 },
    { nome: 'Ar-Condicionado 9000 BTU (900 W)',  w: 900,  fp: 0.90 },
    { nome: 'Ar-Condicionado 12000 BTU (1200 W)',w: 1200, fp: 0.90 },
    { nome: 'Torneira Elétrica 4500 W',          w: 4500, fp: 1.00 },
    { nome: 'Forno Elétrico 2000 W',             w: 2000, fp: 1.00 },
    { nome: 'Micro-ondas 1400 W',                w: 1400, fp: 0.95 },
    { nome: 'Máquina de Lavar 1000 W',           w: 1000, fp: 0.85 },
    { nome: 'Personalizado',                     w: 1000, fp: 1.00 }
  ];

  var DISJUNTORES = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100];

  function disjuntorComercial(ib) {
    for (var i = 0; i < DISJUNTORES.length; i++) {
      if (DISJUNTORES[i] >= ib) return DISJUNTORES[i];
    }
    return DISJUNTORES[DISJUNTORES.length - 1];
  }

  function bitolaParaCorrente(ib, minimo) {
    var min = minimo || 2.5;
    // Ampacidades NBR 5410 método B1 (2 condutores carregados, PVC 70°C)
    var tabela = [
      { bitola: 1.5, iz: 15.5 },
      { bitola: 2.5, iz: 21.0 },
      { bitola: 4.0, iz: 28.0 },
      { bitola: 6.0, iz: 36.0 },
      { bitola: 10.0, iz: 50.0 },
      { bitola: 16.0, iz: 68.0 },
      { bitola: 25.0, iz: 89.0 }
    ];
    for (var i = 0; i < tabela.length; i++) {
      if (tabela[i].bitola >= min && tabela[i].iz >= ib) return tabela[i].bitola;
    }
    return 25;
  }

  function ramalEnelCeara(disjuntorGeral) {
    // Regra prática Enel Ceará (380/220V): 40A -> 10mm², 50A/63A -> 16mm², etc.
    if (disjuntorGeral <= 32) return { disjEnel: 40, cabo: 10, terra: 6, tipo: 'Monofásico 220 V (F+N)' };
    if (disjuntorGeral <= 40) return { disjEnel: 40, cabo: 10, terra: 6, tipo: 'Monofásico 220 V (F+N)' };
    if (disjuntorGeral <= 50) return { disjEnel: 50, cabo: 16, terra: 10, tipo: 'Monofásico/Bifásico (consultar Enel)' };
    if (disjuntorGeral <= 63) return { disjEnel: 63, cabo: 16, terra: 16, tipo: 'Bifásico ou Trifásico 380/220 V' };
    return { disjEnel: disjuntorGeral, cabo: 25, terra: 16, tipo: 'Trifásico 380/220 V (projeto Enel)' };
  }

  function calcularComodo(c) {
    var larg = Math.max(0, parseFloat(c.largura) || 0);
    var comp = Math.max(0, parseFloat(c.comprimento) || 0);
    var area = +(larg * comp).toFixed(4);
    var perim = +(2 * (larg + comp)).toFixed(4);

    // Iluminação mínima NBR 5410
    var ilumVA = 0;
    if (area > 0) {
      ilumVA = area <= 6 ? 100 : 100 + Math.floor((area - 6) / 4) * 60;
    }

    // TUGs mínimas NBR 5410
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

  function calcularProjeto(dados) {
    var tensao = parseFloat(dados.tensao) || 220;
    var sistema = dados.sistema || 'F+N';
    var rawFdCalc = parseFloat(String(dados.fatorDemanda !== undefined ? dados.fatorDemanda : 0.80).replace(',', '.'));
    var fd = Math.max(0.1, Math.min(1.5, (isFinite(rawFdCalc) && rawFdCalc > 0) ? rawFdCalc : 0.80));

    var areaTotal = 0, totalIlum = 0, totalTugQtd = 0, totalTugVA = 0;
    var vaSecas = 0, vaCozinha = 0, vaServico = 0, vaBanheiros = 0;
    var linhasComodos = [];

    (dados.comodos || []).forEach(function (c) {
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
    (dados.tues || []).forEach(function (t) {
      var qtd = Math.max(1, parseInt(t.qtd, 10) || 1);
      var w = Math.max(0, parseFloat(t.w) || 0);
      var fp = Math.max(0.5, Math.min(1.0, parseFloat(t.fp) || 1.0));
      var va = Math.round((w * qtd) / fp);
      totalTueW += w * qtd;
      totalTueVA += va;
      linhasTues.push({ orig: t, qtd: qtd, w: w, fp: fp, va: va });
    });

    // Divisão automática de circuitos (NBR 5410)
    var circuitos = [];
    var nCirc = 1;

    if (totalIlum > 0) {
      var ibIlum = totalIlum / tensao;
      circuitos.push({
        num: nCirc++,
        nome: 'Iluminação Geral',
        va: totalIlum,
        ib: ibIlum,
        cabo: bitolaParaCorrente(ibIlum, 1.5),
        disj: disjuntorComercial(ibIlum),
        curva: 'B',
        idr: false
      });
    }
    if (vaSecas > 0) {
      var ibSecas = vaSecas / tensao;
      circuitos.push({
        num: nCirc++,
        nome: 'TUGs Áreas Secas (Salas, Quartos, Corredor, Varanda)',
        va: vaSecas,
        ib: ibSecas,
        cabo: bitolaParaCorrente(ibSecas, 2.5),
        disj: disjuntorComercial(ibSecas),
        curva: 'C',
        idr: false
      });
    }
    if (vaCozinha > 0) {
      var ibCoz = vaCozinha / tensao;
      var caboCoz = bitolaParaCorrente(ibCoz, 2.5);
      // Folga didática (C3 Cozinha): 16 A quando Ib <= 16 A e cabo <= 2,5 mm²
      var disjCoz = (ibCoz <= 16 && caboCoz <= 2.5) ? 16 : disjuntorComercial(ibCoz);
      caboCoz = bitolaParaCorrente(disjCoz, caboCoz);
      circuitos.push({
        num: nCirc++,
        nome: 'TUGs Cozinha',
        va: vaCozinha,
        ib: ibCoz,
        cabo: caboCoz,
        disj: disjCoz,
        curva: 'C',
        idr: true
      });
    }
    if (vaServico > 0) {
      var ibServ = vaServico / tensao;
      var caboServ = bitolaParaCorrente(ibServ, 2.5);
      // Folga didática (C4 Área de Serviço): 16 A quando Ib <= 16 A e cabo <= 2,5 mm²
      var disjServ = (ibServ <= 16 && caboServ <= 2.5) ? 16 : disjuntorComercial(ibServ);
      caboServ = bitolaParaCorrente(disjServ, caboServ);
      circuitos.push({
        num: nCirc++,
        nome: 'TUGs Área de Serviço',
        va: vaServico,
        ib: ibServ,
        cabo: caboServ,
        disj: disjServ,
        curva: 'C',
        idr: true
      });
    }
    if (vaBanheiros > 0) {
      var ibBan = vaBanheiros / tensao;
      circuitos.push({
        num: nCirc++,
        nome: 'TUGs Banheiros',
        va: vaBanheiros,
        ib: ibBan,
        cabo: bitolaParaCorrente(ibBan, 2.5),
        disj: disjuntorComercial(ibBan),
        curva: 'C',
        idr: true
      });
    }

    linhasTues.forEach(function (lt) {
      if (lt.va <= 0) return;
      var ibT = lt.va / tensao;
      var caboT = bitolaParaCorrente(ibT, 2.5);
      var disjT = disjuntorComercial(ibT);
      // Garante que o cabo suporte o disjuntor escolhido
      caboT = bitolaParaCorrente(disjT, caboT);
      var curvaT = lt.fp >= 0.98 ? 'B' : 'C';
      circuitos.push({
        num: nCirc++,
        nome: 'TUE: ' + (lt.orig.nome || 'Equipamento') + (lt.qtd > 1 ? ' (' + lt.qtd + 'x)' : ''),
        va: lt.va,
        ib: ibT,
        cabo: caboT,
        disj: disjT,
        curva: curvaT,
        idr: true
      });
    });

    var potenciaInstalada = totalIlum + totalTugVA + totalTueVA;
    var demandaVA = Math.round(potenciaInstalada * fd);
    var ibGeral = demandaVA / tensao;
    // Coordenação com padrão Enel Ceará (mín. 40 A para ramal 10 mm² e IDR 40 A)
    var disjGeral = ibGeral > 0 ? Math.max(40, disjuntorComercial(ibGeral)) : 0;
    var enel = ramalEnelCeara(disjGeral || 40);
    var idrA = disjGeral > 40 ? 63 : 40;
    var dpsV = tensao >= 200 ? '275 V / 20 kA' : '175 V / 20 kA';

    return {
      tensao: tensao,
      sistema: sistema,
      fatorDemanda: fd,
      areaTotal: +areaTotal.toFixed(2),
      totalIlum: totalIlum,
      totalTugQtd: totalTugQtd,
      totalTugVA: totalTugVA,
      totalTueVA: totalTueVA,
      totalTueW: totalTueW,
      potenciaInstalada: potenciaInstalada,
      demandaVA: demandaVA,
      ibGeral: ibGeral,
      disjGeral: disjGeral,
      enel: enel,
      idr: idrA + ' A / 30 mA',
      dps: 'Classe II (' + dpsV + ')',
      comodos: linhasComodos,
      tues: linhasTues,
      circuitos: circuitos
    };
  }

  function exemploCasa5945() {
    return {
      tensao: 220,
      sistema: 'F+N',
      fatorDemanda: 0.80,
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
    linhas.push('• Tensão / Sistema: ' + r.tensao + ' V (' + r.sistema + ') | FD global didático: ' + fmtBR(r.fatorDemanda, 2));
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
    linhas.push('• Disjuntor Geral (NBR): ' + r.disjGeral + ' A');
    linhas.push('• Sugestão Enel Ceará: ' + r.enel.tipo + ' | Disjuntor ' + r.enel.disjEnel + ' A | Ramal ' + fmtBR(r.enel.cabo, 0) + ' mm² | Terra mín. ' + fmtBR(r.enel.terra, 0) + ' mm²');
    linhas.push('• Proteção QDC: IDR ' + r.idr + ' + DPS ' + r.dps);
    linhas.push('');
    linhas.push('🔌 DIVISÃO DE CIRCUITOS (' + r.circuitos.length + ')');
    r.circuitos.forEach(function (c) {
      linhas.push(
        'C' + c.num + ' — ' + c.nome + ': ' +
        fmtBR(c.va, 0) + ' VA | ' + fmtBR(c.ib, 1) + ' A | Cabo ' +
        String(c.cabo).replace('.', ',') + ' mm² | Disj. ' + c.disj + ' A (Curva ' + c.curva + ')' +
        (c.idr ? ' [IDR]' : '')
      );
    });
    return linhas.join('\n');
  }

  /* ========================== INTERFACE DOM =============================== */
  var ESTADO_STORAGE_KEY = 'clautec_demanda_estado_v1';
  var ULTIMO_PROJETO_KEY = 'clautec_demanda_ultimo_projeto_v1';

  function pad2(n) { return n < 10 ? ('0' + n) : String(n); }

  function formatarIsoLocal(d) {
    var dt = d || new Date();
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate()) +
      'T' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) + ':' + pad2(dt.getSeconds());
  }

  function formatarDataHoraBr(iso) {
    if (!iso) return '';
    var m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1] + ' ' + m[4] + ':' + m[5];
    return String(iso);
  }

  function clonarListaComodos(lista) {
    return (Array.isArray(lista) ? lista : []).map(function (c) {
      c = c || {};
      return {
        nome: c.nome !== undefined ? String(c.nome) : '',
        tipo: c.tipo || 'quarto',
        largura: c.largura !== undefined ? c.largura : 0,
        comprimento: c.comprimento !== undefined ? c.comprimento : 0,
        tugsManual: c.tugsManual !== undefined && c.tugsManual !== null ? c.tugsManual : ''
      };
    });
  }

  function clonarListaTues(lista) {
    return (Array.isArray(lista) ? lista : []).map(function (t) {
      t = t || {};
      return {
        nome: t.nome !== undefined ? String(t.nome) : '',
        qtd: t.qtd !== undefined ? t.qtd : 1,
        w: t.w !== undefined ? t.w : 0,
        fp: t.fp !== undefined ? t.fp : 1
      };
    });
  }

  function lerChaveStorage(chave) {
    var raw = null;
    try { if (typeof localStorage !== 'undefined') raw = localStorage.getItem(chave); } catch (_) {}
    if (!raw) {
      try { if (typeof sessionStorage !== 'undefined') raw = sessionStorage.getItem(chave); } catch (_) {}
    }
    return raw;
  }

  function gravarChaveStorage(chave, raw) {
    var ok = false;
    try {
      if (typeof localStorage !== 'undefined') { localStorage.setItem(chave, raw); ok = true; }
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') { sessionStorage.setItem(chave, raw); ok = true; }
    } catch (_) {}
    return ok;
  }

  function validarObjetoProjeto(raw) {
    if (!raw) return null;
    try {
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.comodos) || !Array.isArray(obj.tues)) return null;
      var fdSalvo = parseFloat(String(obj.fatorDemanda !== undefined ? obj.fatorDemanda : '').replace(',', '.'));
      return {
        versao: obj.versao || 1,
        salvoEm: obj.salvoEm || null,
        tensao: parseFloat(obj.tensao) || 220,
        sistema: obj.sistema || 'F+N',
        fatorDemanda: (isFinite(fdSalvo) && fdSalvo > 0) ? fdSalvo : 0.80,
        comodos: clonarListaComodos(obj.comodos),
        tues: clonarListaTues(obj.tues)
      };
    } catch (_) { return null; }
  }

  function carregarEstadoSalvo() {
    return validarObjetoProjeto(lerChaveStorage(ESTADO_STORAGE_KEY));
  }

  function carregarUltimoProjeto() {
    return validarObjetoProjeto(lerChaveStorage(ULTIMO_PROJETO_KEY));
  }

  function carregarEstadoInicial() {
    return carregarUltimoProjeto() || carregarEstadoSalvo() || exemploCasa5945();
  }

  function salvarEstadoSalvo(est) {
    if (!est || typeof est !== 'object') return false;
    var raw;
    try { raw = JSON.stringify(est); } catch (_) { return false; }
    return gravarChaveStorage(ESTADO_STORAGE_KEY, raw);
  }

  function salvarUltimoProjeto(est) {
    if (!est || typeof est !== 'object') return null;
    var fdNum = parseFloat(String(est.fatorDemanda !== undefined ? est.fatorDemanda : 0.80).replace(',', '.'));
    var payload = {
      versao: 1,
      salvoEm: formatarIsoLocal(new Date()),
      tensao: parseFloat(est.tensao) || 220,
      sistema: est.sistema || 'F+N',
      fatorDemanda: (isFinite(fdNum) && fdNum > 0) ? fdNum : 0.80,
      comodos: clonarListaComodos(est.comodos),
      tues: clonarListaTues(est.tues)
    };
    var raw;
    try { raw = JSON.stringify(payload); } catch (_) { return null; }
    gravarChaveStorage(ULTIMO_PROJETO_KEY, raw);
    gravarChaveStorage(ESTADO_STORAGE_KEY, raw);
    return payload;
  }

  function initUI() {
    if (typeof document === 'undefined') return;
    var modal = document.getElementById('modal-demanda');
    if (!modal) return;

    var estado = carregarEstadoInicial();
    var ultimoResultado = null;

    var elTensao = document.getElementById('dem-tensao');
    var elSistema = document.getElementById('dem-sistema');
    var elFd = document.getElementById('dem-fd');
    var tbodyCom = document.getElementById('dem-comodos-body');
    var tbodyTue = document.getElementById('dem-tues-body');
    var tbodyCirc = document.getElementById('dem-circuitos-body');
    var boxResumo = document.getElementById('dem-resumo-cards');
    var boxEnel = document.getElementById('dem-enel-box');
    var btnAbrir = document.getElementById('btn-demanda');
    var btnFechar = document.getElementById('dem-fechar');
    var btnSalvar = document.getElementById('dem-salvar');
    var elUltimoInfo = document.getElementById('dem-ultimo-info');
    var maisWrap = document.getElementById('dem-mais-wrap');
    var btnMaisAcoes = document.getElementById('dem-mais-acoes');
    var maisMenu = document.getElementById('dem-mais-menu');
    var btnExemplo = document.getElementById('dem-exemplo');
    var btnLimpar = document.getElementById('dem-limpar');
    var btnAddCom = document.getElementById('dem-add-comodo');
    var btnAddTue = document.getElementById('dem-add-tue');
    var selPresetTue = document.getElementById('dem-preset-tue');
    var btnCopiar = document.getElementById('dem-copiar');
    var btnImprimir = document.getElementById('dem-imprimir');
    var btnImprimirTudo = document.getElementById('dem-imprimir-tudo');
    var toastDem = document.getElementById('dem-toast');

    function avisar(msg) {
      if (!toastDem) return;
      toastDem.textContent = msg;
      toastDem.classList.add('vis');
      clearTimeout(avisar._t);
      avisar._t = setTimeout(function () { toastDem.classList.remove('vis'); }, 2800);
    }

    function popularPresetsTue() {
      if (!selPresetTue) return;
      selPresetTue.innerHTML = '';
      PRESETS_TUE.forEach(function (p, idx) {
        var opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = p.nome;
        selPresetTue.appendChild(opt);
      });
    }

    function renderComodos() {
      tbodyCom.innerHTML = '';
      estado.comodos.forEach(function (c, idx) {
        var r = calcularComodo(c);
        var tr = document.createElement('tr');
        var opts = TIPOS_COMODO.map(function (t) {
          return '<option value="' + t.id + '"' + (t.id === c.tipo ? ' selected' : '') + '>' + t.nome + '</option>';
        }).join('');
        tr.innerHTML =
          '<td><input type="text" class="dem-in dem-nome" data-i="' + idx + '" value="' + escapeAttr(c.nome) + '" placeholder="Ex.: Sala"></td>' +
          '<td><select class="dem-in dem-tipo" data-i="' + idx + '">' + opts + '</select></td>' +
          '<td><input type="number" step="0.1" min="0" class="dem-in dem-num dem-larg" data-i="' + idx + '" value="' + c.largura + '"></td>' +
          '<td><input type="number" step="0.1" min="0" class="dem-in dem-num dem-comp" data-i="' + idx + '" value="' + c.comprimento + '"></td>' +
          '<td class="mono" data-cell="area">' + fmtBR(r.area, 2) + '</td>' +
          '<td class="mono" data-cell="perim">' + fmtBR(r.perim, 2) + '</td>' +
          '<td class="mono" data-cell="ilum">' + fmtBR(r.ilumVA, 0) + '</td>' +
          '<td><input type="number" step="1" min="0" class="dem-in dem-num dem-tugs" data-i="' + idx + '" placeholder="' + r.minTugs + '" value="' + (c.tugsManual !== '' && c.tugsManual !== undefined ? c.tugsManual : '') + '" title="Mínimo NBR 5410: ' + r.minTugs + '"></td>' +
          '<td class="mono" data-cell="tugva">' + fmtBR(r.tugVA, 0) + '</td>' +
          '<td class="no-print"><button type="button" class="dem-del" data-del-com="' + idx + '" title="Remover cômodo">✕</button></td>';
        tbodyCom.appendChild(tr);
      });
    }

    function renderTues() {
      tbodyTue.innerHTML = '';
      if (!estado.tues.length) {
        var emptyTr = document.createElement('tr');
        emptyTr.innerHTML = '<td colspan="6" style="text-align:center;color:#94a3b8;padding:10px;">Nenhuma TUE adicionada (opcional: Chuveiro, Ar-Condicionado, Forno...).</td>';
        tbodyTue.appendChild(emptyTr);
        return;
      }
      estado.tues.forEach(function (t, idx) {
        var va = Math.round(((parseFloat(t.w) || 0) * (parseInt(t.qtd, 10) || 1)) / Math.max(0.5, parseFloat(t.fp) || 1));
        var tr = document.createElement('tr');
        tr.innerHTML =
          '<td><input type="text" class="dem-in dem-tue-nome" data-i="' + idx + '" value="' + escapeAttr(t.nome) + '"></td>' +
          '<td><input type="number" step="1" min="1" class="dem-in dem-num dem-tue-qtd" data-i="' + idx + '" value="' + t.qtd + '"></td>' +
          '<td><input type="number" step="50" min="0" class="dem-in dem-num dem-tue-w" data-i="' + idx + '" value="' + t.w + '"></td>' +
          '<td><input type="number" step="0.05" min="0.5" max="1" class="dem-in dem-num dem-tue-fp" data-i="' + idx + '" value="' + t.fp + '"></td>' +
          '<td class="mono" data-cell="tueva">' + fmtBR(va, 0) + ' VA</td>' +
          '<td class="no-print"><button type="button" class="dem-del" data-del-tue="' + idx + '" title="Remover TUE">✕</button></td>';
        tbodyTue.appendChild(tr);
      });
    }

    function atualizarResultados() {
      estado.tensao = parseFloat(elTensao.value) || 220;
      estado.sistema = elSistema.value || 'F+N';
      var parsedFd = parseFloat(String(elFd.value || '').replace(',', '.'));
      estado.fatorDemanda = (isFinite(parsedFd) && parsedFd > 0) ? parsedFd : 0.80;
      salvarEstadoSalvo(estado);

      var r = calcularProjeto(estado);
      ultimoResultado = r;

      // Atualiza células calculadas da tabela de cômodos sem perder foco do input
      var rows = tbodyCom.querySelectorAll('tr');
      r.comodos.forEach(function (item, i) {
        var tr = rows[i];
        if (!tr) return;
        var cArea = tr.querySelector('[data-cell="area"]');
        var cPerim = tr.querySelector('[data-cell="perim"]');
        var cIlum = tr.querySelector('[data-cell="ilum"]');
        var cTugVa = tr.querySelector('[data-cell="tugva"]');
        var inTug = tr.querySelector('.dem-tugs');
        if (cArea) cArea.textContent = fmtBR(item.calc.area, 2);
        if (cPerim) cPerim.textContent = fmtBR(item.calc.perim, 2);
        if (cIlum) cIlum.textContent = fmtBR(item.calc.ilumVA, 0);
        if (cTugVa) cTugVa.textContent = fmtBR(item.calc.tugVA, 0);
        if (inTug) {
          inTug.placeholder = String(item.calc.minTugs);
          inTug.title = 'Mínimo NBR 5410: ' + item.calc.minTugs;
        }
      });

      // Atualiza VA das TUEs sem perder foco
      var tueRows = tbodyTue.querySelectorAll('tr');
      r.tues.forEach(function (lt, i) {
        var tr = tueRows[i];
        if (!tr) return;
        var cell = tr.querySelector('[data-cell="tueva"]');
        if (cell) cell.textContent = fmtBR(lt.va, 0) + ' VA';
      });

      // Cards de resumo
      boxResumo.innerHTML =
        cardResumo('Área Total', fmtBR(r.areaTotal, 2) + ' m²', estado.comodos.length + ' cômodo(s)') +
        cardResumo('Iluminação', fmtBR(r.totalIlum, 0) + ' VA', 'Cabo mín. 1,5 mm²') +
        cardResumo('TUGs', fmtBR(r.totalTugVA, 0) + ' VA', r.totalTugQtd + ' ponto(s) • 2,5 mm²') +
        cardResumo('TUEs', fmtBR(r.totalTueVA, 0) + ' VA', estado.tues.length + ' equip. • ' + fmtBR(r.totalTueW, 0) + ' W') +
        cardResumo('Potência Instalada', fmtBR(r.potenciaInstalada, 0) + ' VA', 'Demanda: ' + fmtBR(r.demandaVA, 0) + ' VA (FD global didático ' + fmtBR(r.fatorDemanda, 2) + ')', 'destaque') +
        cardResumo('Corrente Geral (Ib)', fmtBR(r.ibGeral, 1) + ' A', 'Disjuntor NBR: ' + r.disjGeral + ' A', 'destaque');

      // Card Enel Ceará & Proteção QDC
      boxEnel.innerHTML =
        '<div><strong>⚡ Padrão de Entrada (Enel Ceará):</strong> ' + r.enel.tipo +
        ' • Disjuntor Entrada: <b>' + r.enel.disjEnel + ' A</b>' +
        ' • Ramal: <b>' + r.enel.cabo + ' mm²</b>' +
        ' • Terra (PE): <b>mín. ' + r.enel.terra + ' mm²</b></div>' +
        '<div><strong>🛡️ Proteção Obrigatória no QDC:</strong> IDR <b>' + r.idr + '</b> (áreas molhadas) + DPS <b>' + r.dps + '</b>' +
        (r.tensao === 127 ? ' <span style="color:#fbbf24;">(Obs.: no Ceará a rede Enel é 220 V F+N)</span>' : '') + '</div>';

      // Tabela de circuitos
      tbodyCirc.innerHTML = '';
      if (!r.circuitos.length) {
        tbodyCirc.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:10px;">Adicione cômodos ou TUEs para gerar os circuitos.</td></tr>';
      } else {
        r.circuitos.forEach(function (c) {
          var tr = document.createElement('tr');
          tr.innerHTML =
            '<td class="mono"><b>C' + c.num + '</b></td>' +
            '<td>' + escapeHtml(c.nome) + (c.idr ? ' <span class="dem-tag-idr">IDR</span>' : '') + '</td>' +
            '<td class="mono">' + fmtBR(c.va, 0) + ' VA</td>' +
            '<td class="mono">' + fmtBR(c.ib, 1) + ' A</td>' +
            '<td class="mono">' + String(c.cabo).replace('.', ',') + ' mm²</td>' +
            '<td class="mono"><b>' + c.disj + ' A</b> (Curva ' + c.curva + ')</td>';
          tbodyCirc.appendChild(tr);
        });
      }

      if (typeof window.renderizarPlantaEUnifilar === 'function') {
        window.renderizarPlantaEUnifilar(r);
      }

      // Sincroniza automaticamente o Estúdio QDG 2D embarcado (#dem-qdg-studio-frame)
      window.__ultimoResultadoDemandaQdg = r;
      var qdgFrame = document.getElementById('dem-qdg-studio-frame');
      if (qdgFrame && qdgFrame.contentWindow) {
        try {
          qdgFrame.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: r }, '*');
        } catch (_) {}
      }
      if (!window.__qdgStudioEmbedLigado) {
        window.__qdgStudioEmbedLigado = true;
        window.addEventListener('message', function (ev) {
          if (ev && ev.data && ev.data.type === 'QDG_IFRAME_PRONTO') {
            var frP = document.getElementById('dem-qdg-studio-frame');
            if (frP && frP.contentWindow && window.__ultimoResultadoDemandaQdg) {
              try {
                frP.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: window.__ultimoResultadoDemandaQdg }, '*');
              } catch (_) {}
            }
          }
        });
        if (qdgFrame) {
          qdgFrame.addEventListener('load', function () {
            if (window.__ultimoResultadoDemandaQdg && qdgFrame.contentWindow) {
              try {
                qdgFrame.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: window.__ultimoResultadoDemandaQdg }, '*');
              } catch (_) {}
            }
          });
        }
        var btnSyncQ = document.getElementById('dem-sync-qdg-studio');
        if (btnSyncQ) {
          btnSyncQ.addEventListener('click', function () {
            var fr = document.getElementById('dem-qdg-studio-frame');
            if (fr && fr.contentWindow && window.__ultimoResultadoDemandaQdg) {
              fr.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: window.__ultimoResultadoDemandaQdg }, '*');
            }
          });
        }
        var btnIrQ = document.getElementById('dem-ir-qdg-studio');
        if (btnIrQ) {
          btnIrQ.addEventListener('click', function () {
            var sec = document.getElementById('dem-sec-qdg-studio');
            if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }
        var btnExpQ = document.getElementById('dem-expand-qdg-studio');
        if (btnExpQ) {
          btnExpQ.addEventListener('click', function () {
            var wrap = document.getElementById('dem-qdg-studio-wrap');
            if (!wrap) return;
            var exp = wrap.getAttribute('data-exp') === '1';
            wrap.setAttribute('data-exp', exp ? '0' : '1');
            wrap.style.height = exp ? '76vh' : '90vh';
            btnExpQ.textContent = exp ? '⛶ Expandir' : '🗗 Reduzir';
          });
        }
      }
    }

    function cardResumo(rotulo, valor, sub, extraCls) {
      return '<div class="dem-card ' + (extraCls || '') + '">' +
        '<div class="dem-card-lbl">' + rotulo + '</div>' +
        '<div class="dem-card-val">' + valor + '</div>' +
        '<div class="dem-card-sub">' + sub + '</div>' +
        '</div>';
    }

    function escapeAttr(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    }

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function sincronizarCamposTopo() {
      elTensao.value = String(estado.tensao);
      elSistema.value = estado.sistema;
      var fdNum = parseFloat(String(estado.fatorDemanda !== undefined ? estado.fatorDemanda : 0.80).replace(',', '.'));
      elFd.value = (isFinite(fdNum) && fdNum > 0 ? fdNum : 0.80).toFixed(2);
    }

    function renderTudo() {
      sincronizarCamposTopo();
      renderComodos();
      renderTues();
      atualizarResultados();
    }

    function atualizarBarraUltimoProjeto() {
      if (!elUltimoInfo) return;
      var ult = carregarUltimoProjeto();
      if (ult && ult.salvoEm) {
        elUltimoInfo.textContent = 'Último projeto salvo: ' + formatarDataHoraBr(ult.salvoEm);
      } else {
        elUltimoInfo.textContent = 'Último projeto salvo: Nenhum projeto salvo ainda';
      }
    }

    function abrirModal() {
      modal.classList.add('aberto');
      document.body.classList.add('demanda-aberta');
      document.body.classList.remove('ferramentas-abertas');
      var bfDem = document.getElementById('btn-ferr');
      if (bfDem) bfDem.setAttribute('aria-expanded', 'false');
      atualizarBarraUltimoProjeto();
      renderTudo();
      if (btnFechar) btnFechar.focus();
    }

    function fecharMenuMais() {
      if (maisWrap) maisWrap.classList.remove('aberto');
      if (btnMaisAcoes) btnMaisAcoes.setAttribute('aria-expanded', 'false');
    }

    function fecharModal() {
      fecharMenuMais();
      modal.classList.remove('aberto');
      document.body.classList.remove('demanda-aberta');
      if (btnAbrir) btnAbrir.focus();
    }

    // Eventos de delegação nas tabelas
    tbodyCom.addEventListener('input', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      if (isNaN(i) || !estado.comodos[i]) return;
      if (el.classList.contains('dem-nome')) estado.comodos[i].nome = el.value;
      else if (el.classList.contains('dem-larg')) estado.comodos[i].largura = el.value;
      else if (el.classList.contains('dem-comp')) estado.comodos[i].comprimento = el.value;
      else if (el.classList.contains('dem-tugs')) estado.comodos[i].tugsManual = el.value;
      atualizarResultados();
    });

    tbodyCom.addEventListener('change', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      if (isNaN(i) || !estado.comodos[i]) return;
      if (el.classList.contains('dem-tipo')) {
        estado.comodos[i].tipo = el.value;
        atualizarResultados();
      }
    });

    tbodyCom.addEventListener('click', function (e) {
      var del = e.target.getAttribute('data-del-com');
      if (del !== null) {
        estado.comodos.splice(parseInt(del, 10), 1);
        renderComodos();
        atualizarResultados();
      }
    });

    tbodyTue.addEventListener('input', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      if (isNaN(i) || !estado.tues[i]) return;
      if (el.classList.contains('dem-tue-nome')) estado.tues[i].nome = el.value;
      else if (el.classList.contains('dem-tue-qtd')) estado.tues[i].qtd = el.value;
      else if (el.classList.contains('dem-tue-w')) estado.tues[i].w = el.value;
      else if (el.classList.contains('dem-tue-fp')) estado.tues[i].fp = el.value;
      atualizarResultados();
    });

    tbodyTue.addEventListener('click', function (e) {
      var del = e.target.getAttribute('data-del-tue');
      if (del !== null) {
        estado.tues.splice(parseInt(del, 10), 1);
        renderTues();
        atualizarResultados();
      }
    });

    elTensao.addEventListener('change', atualizarResultados);
    elSistema.addEventListener('change', atualizarResultados);
    elFd.addEventListener('input', atualizarResultados);

    if (btnAbrir) btnAbrir.addEventListener('click', abrirModal);
    if (btnFechar) btnFechar.addEventListener('click', fecharModal);

    if (btnMaisAcoes && maisWrap) {
      btnMaisAcoes.addEventListener('click', function (e) {
        e.stopPropagation();
        var abriu = maisWrap.classList.toggle('aberto');
        btnMaisAcoes.setAttribute('aria-expanded', abriu ? 'true' : 'false');
      });
      if (maisMenu) {
        maisMenu.addEventListener('click', function () {
          fecharMenuMais();
        }, true);
      }
      document.addEventListener('click', function (e) {
        if (maisWrap.classList.contains('aberto') && !maisWrap.contains(e.target)) {
          fecharMenuMais();
        }
      });
    }

    if (btnSalvar) btnSalvar.addEventListener('click', function () {
      var salvo = salvarUltimoProjeto(estado);
      atualizarBarraUltimoProjeto();
      if (salvo) {
        var instTxt = ultimoResultado ? fmtBR(ultimoResultado.potenciaInstalada, 0) : '0';
        var demTxt = ultimoResultado ? fmtBR(ultimoResultado.demandaVA, 0) : '0';
        avisar('✅ Projeto salvo! Último projeto: ' + formatarDataHoraBr(salvo.salvoEm) +
          ' — Instalada ' + instTxt + ' VA / Demanda ' + demTxt + ' VA');
      } else {
        avisar('⚠️ Não foi possível salvar o projeto no armazenamento local.');
      }
    });

    if (btnExemplo) btnExemplo.addEventListener('click', function () {
      var msgConf = 'Carregar o exemplo da Casa 59,45 m²? Seu último projeto salvo será mantido e você pode voltar para ele depois.';
      if (typeof window !== 'undefined' && typeof window.confirm === 'function' && !window.confirm(msgConf)) {
        return;
      }
      estado = exemploCasa5945();
      salvarEstadoSalvo(estado);
      renderTudo();
      atualizarBarraUltimoProjeto();
      avisar('✅ Exemplo carregado (Casa 59,45 m² • 220 V • FD global didático ' + fmtBR(estado.fatorDemanda, 2) + ').');
    });

    if (btnLimpar) btnLimpar.addEventListener('click', function () {
      estado = { tensao: 220, sistema: 'F+N', fatorDemanda: 0.80, comodos: [], tues: [] };
      renderTudo();
      atualizarBarraUltimoProjeto();
      avisar('🗑 Formulário limpo (último projeto salvo preservado).');
    });

    if (btnAddCom) btnAddCom.addEventListener('click', function () {
      estado.comodos.push({ nome: 'Cômodo ' + (estado.comodos.length + 1), tipo: 'quarto', largura: 3, comprimento: 3, tugsManual: '' });
      renderComodos();
      atualizarResultados();
    });

    if (btnAddTue) btnAddTue.addEventListener('click', function () {
      var idx = parseInt(selPresetTue.value, 10) || 0;
      var p = PRESETS_TUE[idx] || PRESETS_TUE[0];
      estado.tues.push({ nome: p.nome === 'Personalizado' ? 'Equipamento' : p.nome, qtd: 1, w: p.w, fp: p.fp });
      renderTues();
      atualizarResultados();
    });

    if (btnCopiar) btnCopiar.addEventListener('click', function () {
      if (!ultimoResultado) return;
      var txt = gerarTextoResumo(ultimoResultado);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          avisar('📋 Resumo técnico copiado!');
        }, function () {
          copiarFallback(txt);
        });
      } else {
        copiarFallback(txt);
      }
    });

    function copiarFallback(txt) {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        avisar('📋 Resumo técnico copiado!');
      } catch (_) {
        avisar('Não foi possível copiar automaticamente.');
      }
      document.body.removeChild(ta);
    }

    if (btnImprimir) btnImprimir.addEventListener('click', function () {
      document.body.classList.remove('imprimindo-tudo');
      atualizarResultados();
      window.print();
    });

    if (btnImprimirTudo) btnImprimirTudo.addEventListener('click', function () {
      fecharMenuMais();
      atualizarResultados();
      document.body.classList.add('imprimindo-tudo');
      window.print();
    });

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('beforeprint', function () {
        if (modal && modal.classList.contains('aberto')) {
          atualizarResultados();
        }
      });
      window.addEventListener('afterprint', function () {
        document.body.classList.remove('imprimindo-tudo');
      });
    }

    // Fecha com tecla Esc (captura antes do listener da bancada)
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('aberto')) return;
      if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') {
        e.preventDefault();
        e.stopImmediatePropagation();
        fecharModal();
      }
    }, true);

    popularPresetsTue();
    atualizarBarraUltimoProjeto();
    renderTudo();

    root.DemandaNBR5410.abrir = abrirModal;
    root.DemandaNBR5410.fechar = fecharModal;
    root.DemandaNBR5410.estaAberta = function () { return modal.classList.contains('aberto'); };
    root.DemandaNBR5410.recalcular = function () {
      renderComodos();
      atualizarResultados();
    };
  }

  root.DemandaNBR5410 = {
    calcularComodo: calcularComodo,
    calcularProjeto: calcularProjeto,
    exemploCasa5945: exemploCasa5945,
    gerarTextoResumo: gerarTextoResumo
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
    else initUI();
  }
})(typeof window !== 'undefined' ? window : globalThis);
