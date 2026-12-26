/* =============================================================================
   bancada-motor.js — Motor de Simulação Elétrica (MNA / Análise Nodal) — Clautec
   Fase 3: Todos os componentes das Fases 1–2 + Motor Monofásico (capacitor OK /
   capacitor aberto / rotor bloqueado), Chave Boia (caixa superior e cisterna),
   Pulsador, Campainha e suporte a fios com defeito oculto (rompido).
   ============================================================================= */
(function (root) {
  'use strict';

  var RHO_CU = 0.0172;
  var R_ABERTO = 1e7;
  var R_FECHADO = 0.002;
  var R_DISJ = 0.003;
  var R_BARRA = 0.001;
  var R_CONTATO_FIO = 0.001;
  var GMIN = 1e-9;
  var RS_FONTE = 0.05;
  var R_NEUTRO_TERRA = 0.02;
  var R_TERRA = 0.01;
  var K_FRIO_LAMPADA = 0.1;
  var FATOR_QUEIMA = 1.3;
  var DR_SENSIBILIDADE = 0.030;

  var BITOLAS = [1.5, 2.5, 4, 6, 10];
  var AMPACIDADE = { '1.5': 15.5, '2.5': 21, '4': 28, '6': 36, '10': 50 };

  var TIPOS = {
    fonte:       { bornes: ['F', 'N', 'T'] },
    disjuntor:   { bornes: ['in', 'out'] },
    dr:          { bornes: ['f1', 'n1', 'f2', 'n2'] },
    dps:         { bornes: ['in', 'pe'] },
    barramento:  { bornes: ['p1', 'p2', 'p3', 'p4'] },
    interruptor: { bornes: ['a', 'b'] },
    gangorra:    { bornes: ['a', 'b'] },
    interruptor_duplo: { bornes: ['r1', 'fase', 'r2'] },
    threeway:    { bornes: ['c', 'a', 'b'] },
    fourway:     { bornes: ['a1', 'b1', 'a2', 'b2'] },
    pulsador:    { bornes: ['a', 'b'] },
    boia:        { bornes: ['a', 'b'] },
    tomada:      { bornes: ['N', 'T', 'F'] },
    lampada:     { bornes: ['c', 'r'] },
    campainha:   { bornes: ['a', 'b'] },
    resistor:    { bornes: ['a', 'b'] },
    led_vermelho:{ bornes: ['A', 'K'] },
    diodo_1n4007:{ bornes: ['A', 'K'] },
    chuveiro:    { bornes: ['f1', 'f2', 'pe'] },
    motor:       { bornes: ['l1', 'l2', 'pe'] },
    valvula:     { bornes: ['a', 'b'] },
    valvula_dupla_lac13: { bornes: ['CLD', 'COM_CLD', 'SFT', 'COM_SFT'] },
    valvula_simples_cwh11: { bornes: ['V1', 'COM'] },
    eletrobomba: { bornes: ['a', 'b'] },
    bomba_emicol_lac13: { bornes: ['PMP', 'COM'] },
    atuador:     { bornes: ['a', 'b'] },
    atuador_lac13: { bornes: ['BRK', 'COM', 'IN1'] },
    atuador_consul: { bornes: ['a', 'b'] },
    pressostato: { bornes: ['11', '12', '13'] },
    pressostato_emicol_lac13: { bornes: ['TMR', 'PRS'] },
    pressostato_cwh12: { bornes: ['C', 'NF', 'NA'] },
    trava_tampa: { bornes: ['a', 'b'] },
    microswitch_tampa_cwh11: { bornes: ['a', 'b'] },
    trava_da072_lac13: { bornes: ['ECO', 'COM', 'IN0', 'LID_1', 'LID_2'] },
    cap_lav:     { bornes: ['a', 'b'] },
    capacitor_12uf_lac13: { bornes: ['CAP_A', 'CAP_B'] },
    motor_lav:   { bornes: ['C', 'H', 'AH'] },
    motor_weg_lac13: { bornes: ['CCW', 'CW', 'COM', 'GND'] },
    placa_lav:   { bornes: ['AC1', 'AC2', 'TMP', 'PRE', 'VAL', 'BOM', 'ATU', 'HOR', 'ANT'] },
    placa_cp3631575: { bornes: ['AC2', 'AC1', 'CCW', 'CW', 'BRK', 'PMP', 'CLD', 'SFT', 'ECO', 'IN0', 'IN1', 'LID', 'HT2', 'TMR', 'HT1', 'PRS', 'CN3_5V', 'CN3_COM', 'CN3_DATA', 'CN3_CLK', 'CN3_SW', 'CN3_LATCH'] },
    placa_interface_lac13: { bornes: ['+5V', 'COM', 'DATA', 'CLK', 'SW', 'LATCH'] },
    placa_cwh12: { bornes: ['CN5_1', 'CN5_2', 'CN5_3', 'CN5_4', 'CN6_1', 'CN6_2', 'CN6_3', 'CN7_1', 'CN7_2'] },
    placa_cwh11: { bornes: ['CN5_1', 'CN5_2', 'CN5_3', 'CN5_4', 'CN6_1', 'CN6_2', 'CN6_3', 'CN7_1', 'CN7_2'] },
    placa_bwl11: { bornes: ['VA2', 'TAM', 'MTH', 'MAH', 'BOM', 'VA1', 'AC1', 'AC2', 'CN2_1', 'CN2_2', 'CN2_3', 'CN2_4', 'CN2_5', 'CN2_6', 'CN2_7', 'CN2_8', 'CN3_1', 'CN3_2'] },
    placa_interface_bwl11: { bornes: ['CN3_1', 'CN3_2', 'CN3_3', 'CN3_4', 'CN3_5', 'CN3_6', 'CN3_7', 'CN3_8', 'CN2_C', 'CN2_NF', 'CN2_NA'] },
    pontalete_enel: { bornes: ['F_in', 'N_in', 'F_out', 'N_out'] },
    medidor_enel: { bornes: ['L_in', 'N_in', 'PE', 'PE_out', 'N_out', 'L_out'] },
    haste_terra: { bornes: ['PE'] },
    conector_cn1_lac13: { bornes: ['G_AC2', 'G_AC1', 'G_CCW', 'G_CW', 'G_BRK', 'C_AC2', 'C_AC1', 'C_CCW', 'C_CW', 'C_BRK'] },
    conector_cn2_lac13: { bornes: ['G_PMP', 'G_CLD', 'G_SFT', 'G_ECO', 'G_IN0', 'G_IN1', 'G_LID', 'G_HT2', 'G_TMR', 'G_HT1', 'G_PRS', 'C_PMP', 'C_CLD', 'C_SFT', 'C_ECO', 'C_IN0', 'C_IN1', 'C_LID', 'C_HT2', 'C_TMR', 'C_HT1', 'C_PRS'] }
  };

  var POT_CHUVEIRO = [0, 2200, 4000, 5500];

  function finito(x) { return (typeof x === 'number' && isFinite(x)) ? x : 0; }
  function ampacidade(bitola) { return AMPACIDADE[String(bitola)] || 15.5; }
  function resistenciaFio(bitola, comprimento) {
    return RHO_CU * Math.max(0.1, comprimento) / bitola + R_CONTATO_FIO;
  }

  /* ------------------------------ criação ---------------------------------- */
  function novoCircuito() {
    return { rede: '220', vdc: 12, energizado: false, permiteFogoFio: true, componentes: [], fios: [], _seq: 0 };
  }

  function criarComponente(tipo, id, props) {
    var p = props || {};
    var c = { id: id, tipo: tipo, props: p, estado: {} };
    if (tipo === 'disjuntor') {
      p.In = p.In || 16;
      c.estado = { ligado: false, desarmado: false, calor: 0 };
    } else if (tipo === 'dr') {
      p.In = p.In || 40; p.sens = p.sens || DR_SENSIBILIDADE;
      c.estado = { ligado: false, desarmado: false, fugaMa: 0 };
    } else if (tipo === 'dps') {
      p.vnom = p.vnom || 275;
      c.estado = { queimado: false };
    } else if (tipo === 'barramento') {
      p.papel = p.papel || 'neutro';
    } else if (tipo === 'interruptor') {
      c.estado = { ligado: false };
    } else if (tipo === 'gangorra') {
      c.estado = { ligado: !!p.ligadoInicial };
    } else if (tipo === 'interruptor_duplo') {
      c.estado = { t1: false, t2: false };
    } else if (tipo === 'threeway') {
      c.estado = { pos: 0 };
    } else if (tipo === 'fourway') {
      c.estado = { pos: 0 };
    } else if (tipo === 'pulsador') {
      c.estado = { pressionado: false, tempo: 0 };
    } else if (tipo === 'boia') {
      p.papel = p.papel || 'caixa'; // 'caixa' (fecha vazia) | 'cisterna' (fecha cheia)
      // Estado inicial: cisterna CHEIA (com água) e caixa VAZIA (pedindo água) => pronto para bombear!
      c.estado = { cheia: p.papel === 'cisterna' };
    } else if (tipo === 'tomada') {
      p.In = p.In || 10;
      c.estado = { carga: 0 }; // 0=vazia, 1=Furadeira 600W, 2=Secador 1800W
    } else if (tipo === 'lampada') {
      p.vnom = p.vnom || 127; p.P = p.P || 60;
      c.estado = { queimada: false };
    } else if (tipo === 'campainha') {
      p.vnom = p.vnom || 127; p.P = p.P || 15;
      c.estado = { tocando: false, queimada: false };
    } else if (tipo === 'resistor') {
      p.valor = p.valor || 220;
      c.estado = { aberto: false };
    } else if (tipo === 'led_vermelho') {
      p.vf = p.vf || 2.0; p.Pmax = p.Pmax || 0.2;
      c.estado = { aceso: false, brilho: 0, iMa: 0, queimado: false, motivoQueima: null };
    } else if (tipo === 'diodo_1n4007') {
      p.vf = p.vf || 0.7; p.Imax = p.Imax || 1.0; p.Vrmax = p.Vrmax || 1000;
      c.estado = { conduzindo: false, iMa: 0, queimado: false, emCurto: false };
    } else if (tipo === 'chuveiro') {
      p.vnom = p.vnom || 220;
      c.estado = { nivel: 0, queimado: false, fuga: false };
    } else if (tipo === 'motor') {
      p.vnom = p.vnom || 220; p.P = p.P || 750; // ~1 CV
      c.estado = { capOk: true, queimado: false, girando: false, roncando: false };
    } else if (tipo === 'valvula' || tipo === 'valvula_simples_cwh11') {
      p.vnom = p.vnom || 220;
      c.estado = { aberta: false, queimada: false };
    } else if (tipo === 'valvula_dupla_lac13') {
      p.vnom = p.vnom || 220;
      c.estado = { aberta: false, abertaCLD: false, abertaSFT: false, queimadaCLD: false, queimadaSFT: false };
    } else if (tipo === 'eletrobomba') {
      p.vnom = p.vnom || 220;
      c.estado = { drenando: false, queimada: false };
    } else if (tipo === 'bomba_emicol_lac13') {
      p.vnom = p.vnom || 220;
      c.estado = { drenando: false, travada: false, energizada: false, queimada: false };
    } else if (tipo === 'atuador') {
      p.vnom = p.vnom || 220;
      c.estado = { puxado: false, queimado: false };
    } else if (tipo === 'atuador_consul') {
      p.vnom = p.vnom || 220;
      c.estado = { puxado: false, queimado: false, progresso: 0 };
    } else if (tipo === 'atuador_lac13') {
      p.vnom = p.vnom || 220;
      p.modoPulso = !!p.modoPulso;
      c.estado = {
        puxado: false, queimado: false, angulo: 0, girando: false, girosRest: 0,
        faseTempo: -1, fasePos: 'repouso', in1Fechado: false, crono: 0
      };
    } else if (tipo === 'pressostato') {
      c.estado = { cheio: false, nivel: 0 };
    } else if (tipo === 'pressostato_emicol_lac13' || tipo === 'pressostato_cwh12') {
      p.nivelSel = p.nivelSel != null ? p.nivelSel : 2; // 0=Extra Baixo, 1=Baixo, 2=Médio, 3=Alto
      c.estado = { cheio: false, nivel: 0, travadoAberto: false };
    } else if (tipo === 'trava_tampa') {
      c.estado = { fechada: true };
    } else if (tipo === 'microswitch_tampa_cwh11') {
      c.estado = { fechada: true, defeito: null };
    } else if (tipo === 'trava_da072_lac13') {
      c.estado = { fechada: true, travada: false, defeito: false };
    } else if (tipo === 'cap_lav') {
      p.uF = p.uF || 15;
      c.estado = { aberto: false };
    } else if (tipo === 'capacitor_12uf_lac13') {
      p.uF = p.uF || 12;
      c.estado = { modo: 'ok', aberto: false };
    } else if (tipo === 'motor_lav') {
      p.vnom = p.vnom || 220;
      c.estado = { sentido: 0, roncando: false, queimado: false };
    } else if (tipo === 'motor_weg_lac13') {
      p.vnom = p.vnom || 220;
      c.estado = { sentido: 0, roncando: false, queimado: false, termicoAberto: false };
    } else if (tipo === 'placa_lav') {
      c.estado = { etapa: 0, rodando: false, pausado: false, tampaAberta: false, tempoCiclo: 0, tempoAgita: 0, ladoAgita: 1 };
    } else if (tipo === 'placa_cp3631575') {
      p.jp1 = !!p.jp1;
      p.jp3 = !!p.jp3;
      c.estado = { etapa: 0, rodando: false, pausado: false, tampaAberta: false, tempoCiclo: 0, tempoAgita: 0, ladoAgita: 1, in0Ok: false, in1Ok: false, erro: null, usaIn1: false, tempoBuscaAtu: 0 };
    } else if (tipo === 'placa_interface_lac13') {
      c.estado = {
        viewSide: 'front', ligada: false, bootTimer: 0, etapaIdx: 3,
        turboAgit: false, turboSec: false, reusoAgua: false,
        alimentada: false, serialOk: false, cpId: null,
        ultimaEtapaCp: 0, pausaReusoFeita: false
      };
    } else if (tipo === 'placa_cwh12' || tipo === 'placa_cwh11') {
      c.estado = {
        etapa: 0, rodando: false, pausado: false, tampaAberta: false,
        tempoCiclo: 0, tempoAgita: 0, ladoAgita: 1,
        alimentada: false, autotesteTimer: 0,
        nivelAlt: false, maisSecas: false,
        infoAtiva: tipo === 'placa_cwh11'
          ? 'CWH11BB / CWB08AB (CP 3611548): clique em CN5, CN6, CN7 ou no LED.'
          : 'Clique em CN5, CN6, CN7 ou nas teclas da interface verde.'
      };
    } else if (tipo === 'placa_bwl11') {
      c.estado = {
        etapa: 0, rodando: false, pausado: false, tampaAberta: false,
        tempoCiclo: 0, tempoAgita: 0, ladoAgita: 0,
        alimentada: false, autotesteTimer: 0,
        turboAgit: false, amacAtivo: true
      };
    } else if (tipo === 'placa_interface_bwl11') {
      c.estado = {
        alimentada: false, serialOk: false, bootTimer: 0, ligada: false,
        nivel: 2, programa: 0, turbo: false, econ: false, amac: true, cpId: null
      };
    } else if (tipo === 'pontalete_enel') {
      c.estado = {};
    } else if (tipo === 'medidor_enel') {
      c.estado = { alimentado: false, djLigado: false, portaAberta: true, v: 0, i: 0, p: 0, kwh: 0, pulso: 0 };
    } else if (tipo === 'haste_terra') {
      c.estado = { conectada: false };
    } else if (tipo === 'conector_cn1_lac13' || tipo === 'conector_cn2_lac13') {
      c.estado = { conectado: true };
    }
    return c;
  }

  function boiaFechada(c) {
    if (c.props.papel === 'cisterna') return !!c.estado.cheia;
    return !c.estado.cheia; // caixa superior fecha quando vazia
  }

  function adicionarComponente(circ, comp) { circ.componentes.push(comp); return comp; }
  function obterComponente(circ, id) {
    for (var i = 0; i < circ.componentes.length; i++) if (circ.componentes[i].id === id) return circ.componentes[i];
    return null;
  }
  function removerComponente(circ, id) {
    circ.componentes = circ.componentes.filter(function (c) { return c.id !== id; });
    circ.fios = circ.fios.filter(function (f) {
      return f.a.split('.')[0] !== id && f.b.split('.')[0] !== id;
    });
  }
  function adicionarFio(circ, fio) {
    circ._seq++;
    fio.id = fio.id || ('w' + circ._seq);
    fio.bitola = fio.bitola || 1.5;
    fio.comprimento = fio.comprimento || 2;
    fio.temp = (typeof fio.temp === 'number') ? fio.temp : 25;
    fio.pegandoFogo = !!fio.pegandoFogo;
    fio.queimado = !!fio.queimado;
    fio.tempoFogo = fio.tempoFogo || 0;
    circ.fios.push(fio);
    return fio;
  }
  function removerFio(circ, id) { circ.fios = circ.fios.filter(function (f) { return f.id !== id; }); }

  /* ---------------------------- montagem da rede ---------------------------- */
  function tensaoFonte(circ) {
    if (circ.rede === '220') return 220;
    if (circ.rede === 'DC') return Math.max(0, Math.min(24, circ.vdc));
    return 127;
  }

  function montarRede(circ, opts) {
    opts = opts || {};
    var idx = {}, n = 0, i, j;
    circ.componentes.forEach(function (c) {
      TIPOS[c.tipo].bornes.forEach(function (b) { idx[c.id + '.' + b] = n++; });
    });
    var G = [], I = [];
    for (i = 0; i < n; i++) { G.push(new Array(n)); for (j = 0; j < n; j++) G[i][j] = 0; I.push(0); G[i][i] += GMIN; }

    function no(b) { return (b in idx) ? idx[b] : -2; }
    function estampa(a, b, R) {
      if (a === -2 || b === -2 || a === b) return;
      var g = 1 / Math.max(R, 1e-6);
      if (a >= 0) G[a][a] += g;
      if (b >= 0) G[b][b] += g;
      if (a >= 0 && b >= 0) { G[a][b] -= g; G[b][a] -= g; }
    }

    var elementos = [];
    var drPolos = [];

    circ.fios.forEach(function (f) {
      var R = f.rompido ? R_ABERTO : resistenciaFio(f.bitola, f.comprimento);
      estampa(no(f.a), no(f.b), R);
      elementos.push({ fio: f.id, a: no(f.a), b: no(f.b), R: R });
    });

    var fonte = null;
    circ.componentes.forEach(function (c) {
      var t = c.id + '.';
      if (c.tipo === 'disjuntor') {
        var R = (c.estado.ligado && !c.estado.desarmado) ? R_DISJ : R_ABERTO;
        estampa(no(t + 'in'), no(t + 'out'), R);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'in'), b: no(t + 'out'), R: R });
      } else if (c.tipo === 'dr') {
        var Rdr = (c.estado.ligado && !c.estado.desarmado) ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'f1'), no(t + 'f2'), Rdr);
        estampa(no(t + 'n1'), no(t + 'n2'), Rdr);
        drPolos.push({ comp: c.id, f1: no(t + 'f1'), f2: no(t + 'f2'), n1: no(t + 'n1'), n2: no(t + 'n2'), R: Rdr });
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'f1'), b: no(t + 'f2'), R: Rdr });
      } else if (c.tipo === 'dps') {
        estampa(no(t + 'in'), no(t + 'pe'), R_ABERTO);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'in'), b: no(t + 'pe'), R: R_ABERTO });
      } else if (c.tipo === 'barramento') {
        estampa(no(t + 'p1'), no(t + 'p2'), R_BARRA);
        estampa(no(t + 'p2'), no(t + 'p3'), R_BARRA);
        estampa(no(t + 'p3'), no(t + 'p4'), R_BARRA);
      } else if (c.tipo === 'interruptor' || c.tipo === 'gangorra') {
        var Rsw = c.estado.ligado ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a'), no(t + 'b'), Rsw);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rsw });
      } else if (c.tipo === 'interruptor_duplo') {
        var Rsw1 = c.estado.t1 ? R_FECHADO : R_ABERTO;
        var Rsw2 = c.estado.t2 ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'fase'), no(t + 'r1'), Rsw1);
        estampa(no(t + 'fase'), no(t + 'r2'), Rsw2);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'fase'), b: no(t + 'r1'), R: Rsw1 });
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'fase'), b: no(t + 'r2'), R: Rsw2 });
      } else if (c.tipo === 'pulsador') {
        var Rpu = c.estado.pressionado ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a'), no(t + 'b'), Rpu);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rpu });
      } else if (c.tipo === 'boia') {
        var Rbo = boiaFechada(c) ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a'), no(t + 'b'), Rbo);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rbo });
      } else if (c.tipo === 'threeway') {
        estampa(no(t + 'c'), no(t + 'a'), c.estado.pos === 0 ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'c'), no(t + 'b'), c.estado.pos === 1 ? R_FECHADO : R_ABERTO);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'c'), b: no(t + (c.estado.pos === 0 ? 'a' : 'b')), R: R_FECHADO });
      } else if (c.tipo === 'fourway') {
        var Rret = c.estado.pos === 0 ? R_FECHADO : R_ABERTO;
        var Rcru = c.estado.pos === 1 ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a1'), no(t + 'a2'), Rret);
        estampa(no(t + 'b1'), no(t + 'b2'), Rret);
        estampa(no(t + 'a1'), no(t + 'b2'), Rcru);
        estampa(no(t + 'b1'), no(t + 'a2'), Rcru);
      } else if (c.tipo === 'tomada') {
        var potTom = c.estado.carga === 1 ? 600 : (c.estado.carga === 2 ? 1800 : 0);
        var vRef = circ.rede === '220' ? 220 : 127;
        var Rtom = potTom > 0 ? (vRef * vRef) / potTom : R_ABERTO;
        estampa(no(t + 'F'), no(t + 'N'), Rtom);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'F'), b: no(t + 'N'), R: Rtom });
      } else if (c.tipo === 'lampada') {
        var quente = (c.props.vnom * c.props.vnom) / c.props.P;
        var Rlp = c.estado.queimada ? R_ABERTO : (opts.lampFrio ? quente * K_FRIO_LAMPADA : quente);
        estampa(no(t + 'c'), no(t + 'r'), Rlp);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'c'), b: no(t + 'r'), R: Rlp });
      } else if (c.tipo === 'campainha') {
        var Rcp = c.estado.queimada ? R_ABERTO : ((c.props.vnom * c.props.vnom) / (c.props.P || 15));
        estampa(no(t + 'a'), no(t + 'b'), Rcp);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rcp });
      } else if (c.tipo === 'resistor') {
        var Rr = c.estado.aberto ? R_ABERTO : Math.max(0.001, c.props.valor);
        estampa(no(t + 'a'), no(t + 'b'), Rr);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rr });
      } else if (c.tipo === 'led_vermelho') {
        var nA_led = no(t + 'A'), nK_led = no(t + 'K');
        if (c.estado.queimado) {
          estampa(nA_led, nK_led, R_ABERTO);
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_led, b: nK_led, R: R_ABERTO, vf: 0 });
        } else if (opts.diodoEst && opts.diodoEst[c.id]) {
          var vfLed = c.props.vf || 2.0, rfLed = 15.0, gLed = 1 / rfLed;
          estampa(nA_led, nK_led, rfLed);
          if (nA_led >= 0) I[nA_led] += gLed * vfLed;
          if (nK_led >= 0) I[nK_led] -= gLed * vfLed;
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_led, b: nK_led, R: rfLed, vf: vfLed });
        } else {
          var rRevLed = 3e6;
          estampa(nA_led, nK_led, rRevLed);
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_led, b: nK_led, R: rRevLed, vf: 0 });
        }
      } else if (c.tipo === 'diodo_1n4007') {
        var nA_d = no(t + 'A'), nK_d = no(t + 'K');
        if (c.estado.queimado) {
          estampa(nA_d, nK_d, R_ABERTO);
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_d, b: nK_d, R: R_ABERTO, vf: 0 });
        } else if (c.estado.emCurto) {
          estampa(nA_d, nK_d, R_FECHADO);
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_d, b: nK_d, R: R_FECHADO, vf: 0 });
        } else if (opts.diodoEst && opts.diodoEst[c.id]) {
          var vfD = c.props.vf || 0.7, rfD = 1.0, gD = 1 / rfD;
          estampa(nA_d, nK_d, rfD);
          if (nA_d >= 0) I[nA_d] += gD * vfD;
          if (nK_d >= 0) I[nK_d] -= gD * vfD;
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_d, b: nK_d, R: rfD, vf: vfD });
        } else {
          var rRevD = 1.5e8;
          estampa(nA_d, nK_d, rRevD);
          elementos.push({ comp: c.id, tipo: c.tipo, a: nA_d, b: nK_d, R: rRevD, vf: 0 });
        }
      } else if (c.tipo === 'chuveiro') {
        var pot = POT_CHUVEIRO[c.estado.nivel || 0] || 0;
        var Rch = (c.estado.queimado || pot <= 0) ? R_ABERTO : ((c.props.vnom * c.props.vnom) / pot);
        estampa(no(t + 'f1'), no(t + 'f2'), Rch);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'f1'), b: no(t + 'f2'), R: Rch });
        if (c.estado.fuga && !c.estado.queimado && pot > 0) {
          estampa(no(t + 'f1'), no(t + 'pe'), 2600);
          estampa(no(t + 'f1'), -1, 2600);
        }
      } else if (c.tipo === 'motor') {
        var Rnom = (c.props.vnom * c.props.vnom) / (c.props.P || 750);
        // Com capacitor aberto, rotor bloqueado puxa ~2.5x a corrente nominal!
        var Rm = c.estado.queimado ? R_ABERTO : (c.estado.capOk === false ? Rnom / 2.5 : Rnom);
        estampa(no(t + 'l1'), no(t + 'l2'), Rm);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'l1'), b: no(t + 'l2'), R: Rm });
      } else if (c.tipo === 'valvula') {
        var Rval = c.estado.queimada ? R_ABERTO : (c.props.vnom >= 200 ? 3900 : 1100);
        estampa(no(t + 'a'), no(t + 'b'), Rval);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rval });
      } else if (c.tipo === 'valvula_dupla_lac13') {
        // Manual oficial LAC12/LAC13 (págs. 51-52): Principal (CLD) ~3700 Ω / 1145 Ω; Amaciante (SFT) ~3600 Ω / 1133 Ω
        var Rcld = c.estado.queimadaCLD ? R_ABERTO : (c.props.vnom >= 200 ? 3700 : 1145);
        var Rsft = c.estado.queimadaSFT ? R_ABERTO : (c.props.vnom >= 200 ? 3600 : 1133);
        estampa(no(t + 'CLD'), no(t + 'COM_CLD'), Rcld);
        estampa(no(t + 'SFT'), no(t + 'COM_SFT'), Rsft);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'CLD'), b: no(t + 'COM_CLD'), R: Rcld });
      } else if (c.tipo === 'valvula_simples_cwh11') {
        var Rvs = c.estado.queimada ? R_ABERTO : (c.props.vnom >= 200 ? 3700 : 1145);
        estampa(no(t + 'V1'), no(t + 'COM'), Rvs);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'V1'), b: no(t + 'COM'), R: Rvs });
      } else if (c.tipo === 'eletrobomba') {
        var Rbom = c.estado.queimada ? R_ABERTO : (opts.semFonte ? (c.props.vnom >= 200 ? 120 : 32) : (c.props.vnom >= 200 ? 1424 : 474));
        estampa(no(t + 'a'), no(t + 'b'), Rbom);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rbom });
      } else if (c.tipo === 'bomba_emicol_lac13') {
        // Manual oficial LAC12/LAC13 (pág. 53): 220V ~123,2 Ω | 127V ~35,9 Ω
        var Rem = c.estado.queimada ? R_ABERTO : (opts.semFonte ? (c.props.vnom >= 200 ? 123.2 : 35.9) : (c.props.vnom >= 200 ? (c.estado.travada ? 890 : 1424) : (c.estado.travada ? 296 : 474)));
        estampa(no(t + 'PMP'), no(t + 'COM'), Rem);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'PMP'), b: no(t + 'COM'), R: Rem });
      } else if (c.tipo === 'atuador' || c.tipo === 'atuador_consul') {
        var Ratu = c.estado.queimado ? R_ABERTO : (opts.semFonte ? (c.props.vnom >= 200 ? 1500 : 480) : (c.props.vnom >= 200 ? 8067 : 2688));
        estampa(no(t + 'a'), no(t + 'b'), Ratu);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Ratu });
      } else if (c.tipo === 'atuador_lac13') {
        // Manual oficial LAC12/LAC13 (pág. 52): 220V ~9380 Ω | 127V ~3650 Ω
        var Rlac = c.estado.queimado ? R_ABERTO : (c.props.vnom >= 200 ? 9380 : 3650);
        estampa(no(t + 'BRK'), no(t + 'COM'), Rlac);
        var fechaIn1 = c.props.modoPulso ? !!c.estado.in1Fechado : !!c.estado.puxado;
        estampa(no(t + 'IN1'), no(t + 'COM'), (fechaIn1 && !c.estado.queimado) ? R_FECHADO : R_ABERTO);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'BRK'), b: no(t + 'COM'), R: Rlac });
      } else if (c.tipo === 'pressostato') {
        var R12 = c.estado.cheio ? R_ABERTO : R_FECHADO;
        var R13 = c.estado.cheio ? R_FECHADO : R_ABERTO;
        estampa(no(t + '11'), no(t + '12'), R12);
        estampa(no(t + '11'), no(t + '13'), R13);
      } else if (c.tipo === 'pressostato_emicol_lac13') {
        var Rpr = (c.estado.cheio && !c.estado.travadoAberto) ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'TMR'), no(t + 'PRS'), Rpr);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'TMR'), b: no(t + 'PRS'), R: Rpr });
      } else if (c.tipo === 'pressostato_cwh12') {
        // Contato reversível C / NF / NA (Consul CWH12AB V2)
        var RnfCw = (!c.estado.cheio && !c.estado.travadoAberto) ? R_FECHADO : R_ABERTO;
        var RnaCw = (c.estado.cheio && !c.estado.travadoAberto) ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'C'), no(t + 'NF'), RnfCw);
        estampa(no(t + 'C'), no(t + 'NA'), RnaCw);
      } else if (c.tipo === 'trava_tampa') {
        var Rtr = c.estado.fechada ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a'), no(t + 'b'), Rtr);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rtr });
      } else if (c.tipo === 'microswitch_tampa_cwh11') {
        var fechadoMsw = c.estado.defeito === 'short' ? true : (c.estado.defeito === 'open' ? false : !!c.estado.fechada);
        var Rmsw = fechadoMsw ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'a'), no(t + 'b'), Rmsw);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rmsw });
      } else if (c.tipo === 'trava_da072_lac13') {
        // Manual oficial LAC13 (pág. 52): 220V ~8800 Ω | 127V ~1138 Ω
        var is220Tr = circ.rede !== '127';
        var Rptc = c.estado.defeito ? R_ABERTO : (is220Tr ? (c.estado.travada ? 9500 : 8800) : (c.estado.travada ? 1350 : 1138));
        var Rlid = (c.estado.fechada && !c.estado.defeito) ? R_FECHADO : R_ABERTO;
        var Rin0 = (c.estado.travada && !c.estado.defeito) ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'ECO'), no(t + 'COM'), Rptc);
        estampa(no(t + 'LID_1'), no(t + 'LID_2'), Rlid);
        estampa(no(t + 'COM'), no(t + 'IN0'), Rin0);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'ECO'), b: no(t + 'COM'), R: Rptc });
      } else if (c.tipo === 'cap_lav') {
        // Em medição DC (Ω): circuito aberto; em AC 60Hz: reatância capacitiva Xc = 1/(2*pi*f*C)
        var Xc = 1 / (2 * Math.PI * 60 * (c.props.uF || 45) * 1e-6);
        var Rcap = (c.estado.aberto || opts.semFonte || circ.rede === 'DC') ? R_ABERTO : Xc;
        estampa(no(t + 'a'), no(t + 'b'), Rcap);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'a'), b: no(t + 'b'), R: Rcap });
      } else if (c.tipo === 'capacitor_12uf_lac13') {
        var modoCap = c.estado.modo || (c.estado.aberto ? 'open' : 'ok');
        var uFReal = modoCap === 'weak' ? 5.4 : (c.props.uF || 12);
        var Rcap12;
        if (modoCap === 'short') {
          Rcap12 = R_FECHADO; // Curto-circuito interno: 0.0 Ω (bipe no multímetro e curto CW-CCW)
        } else if (modoCap === 'open' || opts.semFonte || circ.rede === 'DC') {
          Rcap12 = R_ABERTO;
        } else {
          Rcap12 = 1 / (2 * Math.PI * 60 * uFReal * 1e-6);
        }
        estampa(no(t + 'CAP_A'), no(t + 'CAP_B'), Rcap12);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'CAP_A'), b: no(t + 'CAP_B'), R: Rcap12 });
      } else if (c.tipo === 'motor_lav') {
        var Rbob = c.estado.queimado ? R_ABERTO : (opts.semFonte ? (c.props.vnom >= 200 ? 20 : 8) : (c.props.vnom >= 200 ? 118 : 38));
        estampa(no(t + 'C'), no(t + 'H'), Rbob);
        estampa(no(t + 'C'), no(t + 'AH'), Rbob);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'C'), b: no(t + 'H'), R: Rbob });
      } else if (c.tipo === 'motor_weg_lac13') {
        // Protetor térmico em série com COM: se aberto, COM-CW e COM-CCW dão OL, mas CW-CCW mantém ~40 Ω!
        var Rw = c.estado.queimado ? R_ABERTO : (opts.semFonte ? (c.props.vnom >= 200 ? 20 : 8) : (c.props.vnom >= 200 ? 129 : 42));
        if (c.estado.termicoAberto && !c.estado.queimado) {
          estampa(no(t + 'COM'), no(t + 'CW'), R_ABERTO);
          estampa(no(t + 'COM'), no(t + 'CCW'), R_ABERTO);
          estampa(no(t + 'CW'), no(t + 'CCW'), 2 * Rw);
        } else {
          estampa(no(t + 'COM'), no(t + 'CW'), Rw);
          estampa(no(t + 'COM'), no(t + 'CCW'), Rw);
        }
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'COM'), b: no(t + 'CW'), R: c.estado.termicoAberto ? R_ABERTO : Rw });
      } else if (c.tipo === 'placa_lav') {
        var et = c.estado.tampaAberta ? 0 : (c.estado.etapa || 0);
        var lado = c.estado.ladoAgita || 0;
        estampa(no(t + 'AC1'), no(t + 'AC2'), 4500);
        // Entradas de sensor de alta impedância: TMP aceita retorno tanto de AC1 quanto de AC2 (divisor 200k/200k)
        estampa(no(t + 'TMP'), no(t + 'AC1'), 200000);
        estampa(no(t + 'TMP'), no(t + 'AC2'), 200000);
        estampa(no(t + 'PRE'), no(t + 'AC2'), 200000);
        estampa(no(t + 'AC1'), no(t + 'VAL'), et === 1 ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC1'), no(t + 'BOM'), (et === 3 || et === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC1'), no(t + 'ATU'), (et === 3 || et === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC1'), no(t + 'HOR'), ((et === 2 && lado === 1) || et === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC1'), no(t + 'ANT'), (et === 2 && lado === -1) ? R_FECHADO : R_ABERTO);
      } else if (c.tipo === 'placa_cp3631575') {
        // Manual oficial CP 3631575 (LAC12/LAC13):
        // Triacs chaveiam AC2 para as cargas; AC1 passa pela chave TAMPA (LID) até o comum de todas as cargas!
        var etCp = c.estado.tampaAberta ? 0 : (c.estado.etapa || 0);
        var ladoCp = c.estado.ladoAgita || 0;
        var temTravaEco = !c.props.jp3; // Somente LAC12 e LAC13
        estampa(no(t + 'AC1'), no(t + 'AC2'), 4500);
        estampa(no(t + 'LID'), no(t + 'AC1'), 200000);
        estampa(no(t + 'LID'), no(t + 'AC2'), 200000);
        estampa(no(t + 'TMR'), no(t + 'AC2'), 47000);
        estampa(no(t + 'PRS'), no(t + 'AC1'), 200000);
        estampa(no(t + 'IN0'), no(t + 'AC2'), 200000);
        estampa(no(t + 'IN1'), no(t + 'AC2'), 200000);
        estampa(no(t + 'AC2'), no(t + 'CLD'), etCp === 1 ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'SFT'), R_ABERTO); // Via do amaciante (fio laranja, CN2 pino 9) só é liberada no enxágue!
        estampa(no(t + 'AC2'), no(t + 'ECO'), (temTravaEco && etCp === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'PMP'), (etCp === 3 || etCp === 4) ? R_FECHADO : R_ABERTO);
        var acionaBrk;
        if (temTravaEco && c.estado.usaIn1) {
          // Atuador 3 fios LAC12/LAC13:
          // - Na Drenagem/Centrifugação (3/4): energiza BRK até fechar IN1 (posição Centrifugação)
          // - Ao finalizar (0) ou Encher (1): NÃO energiza BRK (permanece na posição em que parou!)
          // - Na hora de Agitar (2), se ainda estiver em Centrifugação (IN1 fechado): energiza BRK até abrir IN1 (posição Agitação)
          acionaBrk = !c.estado.tampaAberta && (
            ((etCp === 3 || etCp === 4) && !c.estado.in1Ok) ||
            (etCp === 2 && c.estado.in1Ok)
          );
        } else {
          acionaBrk = (etCp === 3 || etCp === 4);
        }
        estampa(no(t + 'AC2'), no(t + 'BRK'), acionaBrk ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'HT2'), acionaBrk ? R_FECHADO : R_ABERTO);
        var podeAgitar = (etCp === 2 && (!c.estado.usaIn1 || !temTravaEco || !c.estado.in1Ok));
        var podeCentrif = (etCp === 4 && !c.estado.erro && (!c.estado.usaIn1 || !temTravaEco || c.estado.in1Ok));
        estampa(no(t + 'AC2'), no(t + 'CW'), ((podeAgitar && ladoCp === 1) || podeCentrif) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'CCW'), (podeAgitar && ladoCp === -1) ? R_FECHADO : R_ABERTO);
      } else if (c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11') {
        // CWH12 (CP 3611543): CN6(1) é fase comum válvulas (ligado a CN6_2).
        // CWH11 (CP 3611548): CN6(1) é Interruptor da Tampa (fecha contato com AC1/CN6_2); se aberta, corta todas as cargas!
        var isCwh11 = c.tipo === 'placa_cwh11';
        var etCw = (c.estado.rodando && !(isCwh11 && c.estado.tampaAberta)) ? (c.estado.etapa || 0) : 0;
        var ladoCw = c.estado.ladoAgita || 0;
        estampa(no(t + 'CN6_2'), no(t + 'CN7_2'), 4500);
        estampa(no(t + 'CN6_2'), no(t + 'CN5_4'), R_FECHADO);
        if (isCwh11) {
          estampa(no(t + 'CN6_1'), no(t + 'CN7_2'), 200000);
        } else {
          estampa(no(t + 'CN6_2'), no(t + 'CN6_1'), R_FECHADO);
        }
        estampa(no(t + 'CN6_3'), no(t + 'CN7_2'), 200000);
        estampa(no(t + 'CN7_2'), no(t + 'CN7_1'), etCw === 1 ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'CN7_2'), no(t + 'CN5_3'), (etCw === 3 || etCw === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'CN7_2'), no(t + 'CN5_1'), ((etCw === 2 && ladoCw === 1) || etCw === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'CN7_2'), no(t + 'CN5_2'), (etCw === 2 && ladoCw === -1) ? R_FECHADO : R_ABERTO);
      } else if (c.tipo === 'placa_bwl11') {
        // Manual oficial CP 3621500 (Brastemp BWL11AB / BWL11AR / BWB11AB):
        // AC2 chaveado pelos TRIACs para VA1, VA2, BOM (Bomba//Atuador), MTH e MAH; AC1 passa pela Microchave da Tampa → TAM e comum cargas!
        var etB = (c.estado.rodando && !c.estado.tampaAberta) ? (c.estado.etapa || 0) : 0;
        var ladoB = c.estado.ladoAgita || 0;
        var tcB = c.estado.tempoCiclo || 0;
        estampa(no(t + 'AC1'), no(t + 'AC2'), 4500);
        estampa(no(t + 'TAM'), no(t + 'AC1'), 200000);
        estampa(no(t + 'AC2'), no(t + 'VA1'), etB === 1 ? R_FECHADO : R_ABERTO);
        var abreVa2 = (etB === 3 && c.estado.amacAtivo !== false && tcB < 38.0);
        var ligaBomB = ((etB === 3 && !abreVa2) || etB === 4);
        estampa(no(t + 'AC2'), no(t + 'VA2'), abreVa2 ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'BOM'), ligaBomB ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'MTH'), ((etB === 2 && ladoB === 1) || etB === 4) ? R_FECHADO : R_ABERTO);
        estampa(no(t + 'AC2'), no(t + 'MAH'), (etB === 2 && ladoB === -1) ? R_FECHADO : R_ABERTO);
      } else if (c.tipo === 'pontalete_enel') {
        estampa(no(t + 'F_in'), no(t + 'F_out'), R_FECHADO);
        estampa(no(t + 'N_in'), no(t + 'N_out'), R_FECHADO);
      } else if (c.tipo === 'medidor_enel') {
        var rDjM = c.estado.djLigado ? R_FECHADO : R_ABERTO;
        estampa(no(t + 'L_in'), no(t + 'L_out'), rDjM);
        estampa(no(t + 'N_in'), no(t + 'N_out'), R_FECHADO);
        estampa(no(t + 'PE'), no(t + 'PE_out'), R_FECHADO);
        estampa(no(t + 'L_in'), no(t + 'N_in'), 200000);
        elementos.push({ comp: c.id, tipo: c.tipo, a: no(t + 'L_in'), b: no(t + 'L_out'), R: rDjM });
      } else if (c.tipo === 'haste_terra') {
        var fRef = circ.componentes.find(function (x) { return x.tipo === 'fonte'; });
        if (fRef) estampa(no(t + 'PE'), no(fRef.id + '.T'), 10);
      } else if (c.tipo === 'conector_cn1_lac13') {
        var Rcn1 = c.estado.conectado !== false ? R_BARRA : R_ABERTO;
        ['AC2', 'AC1', 'CCW', 'CW', 'BRK'].forEach(function (pin) {
          estampa(no(t + 'G_' + pin), no(t + 'C_' + pin), Rcn1);
        });
      } else if (c.tipo === 'conector_cn2_lac13') {
        var Rcn2 = c.estado.conectado !== false ? R_BARRA : R_ABERTO;
        ['PMP', 'CLD', 'SFT', 'ECO', 'IN0', 'IN1', 'LID', 'HT2', 'TMR', 'HT1', 'PRS'].forEach(function (pin) {
          estampa(no(t + 'G_' + pin), no(t + 'C_' + pin), Rcn2);
        });
      } else if (c.tipo === 'fonte') {
        fonte = c;
      }
    });

    var ativa = !!(fonte && circ.energizado && !opts.semFonte);
    var vSinal = (opts.vSinal === -1) ? -1 : 1;
    var V = tensaoFonte(circ) * vSinal, nF = -2;
    if (ativa) {
      var tf = fonte.id + '.';
      nF = no(tf + 'F');
      var dc = circ.rede === 'DC';
      G[nF][nF] += 1 / RS_FONTE; I[nF] += V / RS_FONTE;
      estampa(no(tf + 'N'), -1, dc ? 0.001 : R_NEUTRO_TERRA);
      if (!dc) estampa(no(tf + 'T'), -1, R_TERRA);
    }
    if (opts.inj && opts.inj.a in idx && opts.inj.b in idx) {
      I[idx[opts.inj.a]] += opts.inj.I;
      I[idx[opts.inj.b]] -= opts.inj.I;
    }
    var shuntEl = null;
    if (!opts.semFonte && circ.shunt && circ.shunt.a && circ.shunt.b && circ.shunt.a !== circ.shunt.b) {
      var sa = no(circ.shunt.a), sb = no(circ.shunt.b);
      if (sa !== undefined && sb !== undefined) {
        var Rsh = 0.05; // Shunt interno do amperímetro em série (50 mΩ)
        estampa(sa, sb, Rsh);
        shuntEl = { a: sa, b: sb, R: Rsh };
      }
    }
    return { idx: idx, n: n, G: G, I: I, elementos: elementos, drPolos: drPolos, shuntEl: shuntEl, ativa: ativa, V: V, nF: nF, fonte: fonte };
  }

  /* --------------------------- eliminação de Gauss -------------------------- */
  function resolverSistema(G, I) {
    var n = I.length, i, j, k;
    var A = G.map(function (l, r) { return l.slice().concat([I[r]]); });
    for (i = 0; i < n; i++) {
      var p = i, maxv = Math.abs(A[i][i]);
      for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > maxv) { maxv = Math.abs(A[k][i]); p = k; }
      if (maxv < 1e-30) continue;
      if (p !== i) { var t = A[i]; A[i] = A[p]; A[p] = t; }
      for (k = i + 1; k < n; k++) {
        var f = A[k][i] / A[i][i];
        if (f === 0) continue;
        for (j = i; j <= n; j++) A[k][j] -= f * A[i][j];
      }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = A[i][n];
      for (j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = (Math.abs(A[i][i]) < 1e-30) ? 0 : finito(s / A[i][i]);
    }
    return x.map(finito);
  }

  function tensaoNo(x, no) { return no >= 0 ? x[no] : 0; }

  /* ------------------------------- resolver --------------------------------- */
  function diodosAtivos(circ) {
    return circ.componentes.filter(function (c) {
      if (c.tipo === 'led_vermelho') return !c.estado.queimado;
      if (c.tipo === 'diodo_1n4007') return !c.estado.queimado && !c.estado.emCurto;
      return false;
    });
  }

  function resolverIterativo(circ, optsBase) {
    var diodos = diodosAtivos(circ);
    if (!diodos.length) {
      var rede0 = montarRede(circ, optsBase || {});
      return { rede: rede0, x: resolverSistema(rede0.G, rede0.I) };
    }
    var diodoEst = {};
    diodos.forEach(function (c) { diodoEst[c.id] = false; });
    var rede = null, x = null;
    for (var it = 0; it < 12; it++) {
      var opts = {};
      if (optsBase) for (var k in optsBase) opts[k] = optsBase[k];
      opts.diodoEst = diodoEst;
      rede = montarRede(circ, opts);
      x = resolverSistema(rede.G, rede.I);
      var mudou = false;
      for (var j = 0; j < diodos.length; j++) {
        var c = diodos[j];
        var vf = c.tipo === 'led_vermelho' ? (c.props.vf || 2.0) : (c.props.vf || 0.7);
        var rf = c.tipo === 'led_vermelho' ? 15.0 : 1.0;
        var dv = tensaoNo(x, rede.idx[c.id + '.A']) - tensaoNo(x, rede.idx[c.id + '.K']);
        if (!diodoEst[c.id]) {
          if (dv > vf + 1e-4) { diodoEst[c.id] = true; mudou = true; }
        } else {
          var iD = (dv - vf) / rf;
          if (iD < -1e-7) { diodoEst[c.id] = false; mudou = true; }
        }
      }
      if (!mudou) break;
    }
    return { rede: rede, x: x };
  }

  function resolverSimples(circ, optsBase) {
    var sol = resolverIterativo(circ, optsBase);
    var rede = sol.rede, x = sol.x;
    var res = { tensoes: {}, compI: {}, compV: {}, diodoInfo: {}, drFuga: {}, fioI: {}, fioRazao: {}, correnteFonte: 0, correnteShunt: 0, energizado: rede.ativa, avisos: [] };
    Object.keys(rede.idx).forEach(function (b) { res.tensoes[b] = x[rede.idx[b]]; });
    rede.elementos.forEach(function (e) {
      var dv = tensaoNo(x, e.a) - tensaoNo(x, e.b);
      var i = finito((dv - (e.vf || 0)) / Math.max(e.R, 1e-6));
      if (e.fio) {
        res.fioI[e.fio] = i;
        var f = circ.fios.filter(function (w) { return w.id === e.fio; })[0];
        res.fioRazao[e.fio] = Math.abs(i) / ampacidade(f.bitola);
      } else {
        res.compI[e.comp] = i; res.compV[e.comp] = dv;
        if (e.tipo === 'led_vermelho' || e.tipo === 'diodo_1n4007') {
          res.diodoInfo[e.comp] = { iFwd: Math.max(0, i), vFwd: Math.max(0, dv), vRev: Math.max(0, -dv) };
        }
      }
    });
    rede.drPolos.forEach(function (d) {
      var If = finito((tensaoNo(x, d.f1) - tensaoNo(x, d.f2)) / Math.max(d.R, 1e-6));
      var In = finito((tensaoNo(x, d.n1) - tensaoNo(x, d.n2)) / Math.max(d.R, 1e-6));
      res.drFuga[d.comp] = Math.abs(If + In);
    });
    if (rede.shuntEl) {
      var dvs = tensaoNo(x, rede.shuntEl.a) - tensaoNo(x, rede.shuntEl.b);
      res.correnteShunt = Math.abs(finito(dvs / rede.shuntEl.R));
    }
    if (rede.ativa) res.correnteFonte = finito((rede.V - x[rede.nF]) / RS_FONTE);
    return res;
  }

  function resolver(circ) {
    var temDiodo = circ.componentes.some(function (c) { return c.tipo === 'led_vermelho' || c.tipo === 'diodo_1n4007'; });
    var resPos = resolverSimples(circ, { vSinal: 1 });
    if (!temDiodo || !resPos.energizado || circ.rede === 'DC') return resPos;
    // Em rede AC com diodo/LED, resolve também o semiciclo negativo (retificação de meia onda e tensão reversa real)
    var resNeg = resolverSimples(circ, { vSinal: -1 });
    Object.keys(resPos.compI).forEach(function (id) {
      var ip = resPos.compI[id] || 0, ineg = resNeg.compI[id] || 0;
      resPos.compI[id] = Math.sqrt(0.5 * (ip * ip + ineg * ineg));
      var vp = resPos.compV[id] || 0, vn = resNeg.compV[id] || 0;
      resPos.compV[id] = Math.max(Math.abs(vp), Math.abs(vn));
    });
    Object.keys(resPos.fioI).forEach(function (id) {
      var ip = resPos.fioI[id] || 0, ineg = resNeg.fioI[id] || 0;
      var irms = Math.sqrt(0.5 * (ip * ip + ineg * ineg));
      resPos.fioI[id] = irms;
      var f = circ.fios.filter(function (w) { return w.id === id; })[0];
      if (f) resPos.fioRazao[id] = irms / ampacidade(f.bitola);
    });
    Object.keys(resPos.diodoInfo).forEach(function (id) {
      var dp = resPos.diodoInfo[id], dn = resNeg.diodoInfo[id] || { iFwd: 0, vFwd: 0, vRev: 0 };
      resPos.diodoInfo[id] = {
        iFwd: Math.max(dp.iFwd, dn.iFwd),
        vFwd: Math.max(dp.vFwd, dn.vFwd),
        vRev: Math.max(dp.vRev, dn.vRev)
      };
    });
    resPos.correnteFonte = Math.sqrt(0.5 * (resPos.correnteFonte * resPos.correnteFonte + resNeg.correnteFonte * resNeg.correnteFonte));
    resPos.correnteShunt = Math.sqrt(0.5 * (resPos.correnteShunt * resPos.correnteShunt + resNeg.correnteShunt * resNeg.correnteShunt));
    return resPos;
  }

  /* -------------------------- proteções e passo de tempo --------------------- */
  function avaliaDisjuntor(est, I, In, dt) {
    var r = Math.abs(I) / In;
    if (r >= 7.5) return 'magnetico';
    if (r > 1.13) { est.calor = (est.calor || 0) + dt * (r * r - 1) / 14; }
    else { est.calor = Math.max(0, (est.calor || 0) - dt / 25); }
    if (est.calor >= 1) return 'termico';
    return null;
  }

  function passo(circ, dt) {
    // Atualiza mola do pulsador, nível automático do pressostato e ciclo de 20s da placa completa
    var eventosPre = [];
    var temValAberta = circ.componentes.some(function (x) { return (x.tipo === 'valvula' || x.tipo === 'valvula_dupla_lac13' || x.tipo === 'valvula_simples_cwh11') && x.estado.aberta; });
    var temBomDren = circ.componentes.some(function (x) { return (x.tipo === 'eletrobomba' || x.tipo === 'bomba_emicol_lac13') && x.estado.drenando; });
    function temFioNoBorne(bid) {
      return circ.fios.some(function (f) { return !f.rompido && (f.a === bid || f.b === bid); });
    }
    // BFS leve (<0,03 ms) para checar continuidade direta via fios e chaves fechadas (ideal para HY320)
    function conectadoDireto(origem, alvo1, alvo2) {
      var vis = {}, fila = [origem];
      vis[origem] = true;
      function add(b) { if (b && !vis[b]) { vis[b] = true; fila.push(b); } }
      while (fila.length) {
        var cur = fila.shift();
        if (cur === alvo1 || cur === alvo2) return true;
        for (var i = 0; i < circ.fios.length; i++) {
          var f = circ.fios[i];
          if (f.rompido) continue;
          if (f.a === cur) add(f.b);
          else if (f.b === cur) add(f.a);
        }
        var sp = cur.split('.'), comp = obterComponente(circ, sp[0]), b = sp[1];
        if (!comp) continue;
        var t = comp.id + '.';
        if (comp.tipo === 'trava_tampa' && comp.estado.fechada) add(b === 'a' ? t + 'b' : t + 'a');
        else if (comp.tipo === 'microswitch_tampa_cwh11' && (comp.estado.defeito === 'short' || (comp.estado.defeito !== 'open' && comp.estado.fechada))) add(b === 'a' ? t + 'b' : t + 'a');
        else if (comp.tipo === 'trava_da072_lac13' && comp.estado.fechada && !comp.estado.defeito && (b === 'LID_1' || b === 'LID_2')) add(b === 'LID_1' ? t + 'LID_2' : t + 'LID_1');
        else if ((comp.tipo === 'interruptor' || comp.tipo === 'gangorra') && comp.estado.ligado) add(b === 'a' ? t + 'b' : t + 'a');
        else if (comp.tipo === 'interruptor_duplo') {
          if (comp.estado.t1 && (b === 'fase' || b === 'r1')) add(b === 'fase' ? t + 'r1' : t + 'fase');
          if (comp.estado.t2 && (b === 'fase' || b === 'r2')) add(b === 'fase' ? t + 'r2' : t + 'fase');
        }
        else if (comp.tipo === 'disjuntor' && comp.estado.ligado && !comp.estado.desarmado) add(b === 'in' ? t + 'out' : t + 'in');
        else if ((comp.tipo === 'conector_cn1_lac13' || comp.tipo === 'conector_cn2_lac13') && comp.estado.conectado !== false) {
          if (b.indexOf('G_') === 0) add(t + 'C_' + b.slice(2));
          else if (b.indexOf('C_') === 0) add(t + 'G_' + b.slice(2));
        }
        else if (comp.tipo === 'barramento') ['p1', 'p2', 'p3', 'p4'].forEach(function (p) { add(t + p); });
        else if (comp.tipo === 'pressostato') {
          var fech = comp.estado.cheio ? '13' : '12';
          if (b === '11') add(t + fech);
          else if (b === fech) add(t + '11');
        }
        else if (comp.tipo === 'pressostato_emicol_lac13' && comp.estado.cheio && !comp.estado.travadoAberto) {
          add(b === 'TMR' ? t + 'PRS' : t + 'TMR');
        }
        else if (comp.tipo === 'pressostato_cwh12' && !comp.estado.travadoAberto) {
          var fechCw = comp.estado.cheio ? 'NA' : 'NF';
          if (b === 'C') add(t + fechCw);
          else if (b === fechCw) add(t + 'C');
        }
      }
      return false;
    }

    var temPlacaRodando = circ.energizado && circ.componentes.some(function (x) {
      return (x.tipo === 'placa_lav' || x.tipo === 'placa_cp3631575' || x.tipo === 'placa_cwh12' || x.tipo === 'placa_cwh11' || x.tipo === 'placa_bwl11') && x.estado.rodando;
    });
    var resPre = temPlacaRodando ? resolver(circ) : null;

    circ.componentes.forEach(function (c) {
      if (c.tipo === 'pulsador' && c.estado.pressionado) {
        c.estado.tempo = (c.estado.tempo || 0) - dt;
        if (c.estado.tempo <= 0) { c.estado.pressionado = false; c.estado.tempo = 0; }
      } else if (c.tipo === 'pressostato' || c.tipo === 'pressostato_emicol_lac13' || c.tipo === 'pressostato_cwh12') {
        var limsP = c.tipo === 'pressostato_cwh12' ? [0.35, 0.55, 0.78, 0.96] : [0.55, 0.72, 0.88, 1.0];
        var limAlvo = (c.tipo === 'pressostato_emicol_lac13' || c.tipo === 'pressostato_cwh12') ? (limsP[c.props.nivelSel || 0] || 0.78) : 1.0;
        if (temValAberta && !temBomDren) {
          c.estado.nivel = Math.min(1, (c.estado.nivel || 0) + dt / 14.0);
          if (c.estado.nivel >= limAlvo) c.estado.cheio = true;
        } else if (temBomDren) {
          c.estado.nivel = Math.max(0, (c.estado.nivel || 0) - dt / 10.0);
          if (c.estado.nivel <= 0.02) { c.estado.nivel = 0; c.estado.cheio = false; }
        }
      } else if ((c.tipo === 'placa_lav' || c.tipo === 'placa_cp3631575' || c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11' || c.tipo === 'placa_bwl11') && c.estado.rodando && circ.energizado && resPre) {
        var isCP = c.tipo === 'placa_cp3631575';
        var isCWH = (c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11');
        var isCWH11 = c.tipo === 'placa_cwh11';
        var isBWL11 = c.tipo === 'placa_bwl11';
        var pinTmp = isBWL11 ? '.TAM' : (isCWH11 ? '.CN6_1' : (isCP ? '.LID' : '.TMP'));
        var pinPre = isCWH ? '.CN6_3' : (isCP ? '.PRS' : '.PRE');
        var pinAc1 = isCWH ? '.CN6_2' : '.AC1';
        var pinAc2 = isCWH ? '.CN7_2' : '.AC2';
        var vAC = Math.abs((resPre.tensoes[c.id + pinAc1] || 0) - (resPre.tensoes[c.id + pinAc2] || 0));
        if (vAC < 60) { c.estado.tampaAberta = false; return; }
        var usaTmp = (isCWH11 || isBWL11 || !isCWH) && temFioNoBorne(c.id + pinTmp);
        if (usaTmp && !conectadoDireto(c.id + pinTmp, c.id + pinAc1, (isCWH11 || isBWL11) ? null : (c.id + pinAc2))) {
          c.estado.tampaAberta = true;
          return;
        }
        c.estado.tampaAberta = false;

        // Se o professor pausou o ciclo didático, mantém a etapa e cargas atuais congeladas para medição!
        if (c.estado.pausado) {
          if (c.estado.etapa === 2) {
            c.estado.tempoAgita = ((c.estado.tempoAgita || 0) + dt) % 3.0;
            var tgp = c.estado.tempoAgita;
            if (tgp < 1.25) c.estado.ladoAgita = 1;
            else if (tgp < 1.50) c.estado.ladoAgita = 0;
            else if (tgp < 2.75) c.estado.ladoAgita = -1;
            else c.estado.ladoAgita = 0;
          }
          return;
        }

        var usaPre = false;
        var sinalCheio = false;
        if (isBWL11) {
          // Na BWL11 (Manual Pág. 5), o Pressostato liga no CN2 da Placa Interface!
          var ifBwl = circ.componentes.find(function (x) { return x.tipo === 'placa_interface_bwl11'; });
          if (ifBwl && temFioNoBorne(ifBwl.id + '.CN2_C') && temFioNoBorne(ifBwl.id + '.CN2_NA')) {
            usaPre = true;
            sinalCheio = conectadoDireto(ifBwl.id + '.CN2_C', ifBwl.id + '.CN2_NA', null);
          }
        } else {
          usaPre = temFioNoBorne(c.id + pinPre);
          if (isCP && temFioNoBorne(c.id + '.TMR') && usaPre) {
            // Manual oficial CP 3631575: Pressostato fecha continuidade entre CN2 TMR e CN2 PRS
            sinalCheio = conectadoDireto(c.id + '.TMR', c.id + '.PRS', null);
          } else if (isCWH && usaPre) {
            // Manual oficial CP 3611543: Pressostato fecha continuidade entre linha comum CN6(2)/CN5(4) e CN6(3)
            sinalCheio = conectadoDireto(c.id + '.CN6_3', c.id + '.CN6_2', c.id + '.CN5_4');
          } else {
            var vPre = Math.abs((resPre.tensoes[c.id + pinPre] || 0) - (resPre.tensoes[c.id + pinAc2] || 0));
            sinalCheio = vPre >= 60;
          }
        }

        var tc = c.estado.tempoCiclo || 0;
        if (c.estado.etapa === 1 && usaPre) {
          // Aguarda sinal real do Pressostato (que enche sozinho em ~14s com a válvula aberta!)
          if (sinalCheio) { tc = 15.0; }
          else { tc = Math.min(14.9, tc + dt); }
        } else if (c.estado.etapa === 2 && usaPre && !sinalCheio) {
          // Comportamento real da placa: se o pressostato abrir durante a agitação, corta o motor e reabre a válvula!
          tc = 10.0;
        } else {
          tc = tc + dt;
        }

        if (tc >= 60.0) {
          c.estado.rodando = false; c.estado.pausado = false; c.estado.etapa = 0; c.estado.tempoCiclo = 0; c.estado.ladoAgita = 0;
          eventosPre.push({ tipo: 'placa-fim', alvo: c.id, texto: '✅ Ciclo automático de 60 s concluído! Aperte LIGADA na Interface ou OK na Placa para iniciar novamente.' });
        } else {
          c.estado.tempoCiclo = tc;
          if (tc < 15.0) {
            c.estado.etapa = 1; c.estado.ladoAgita = 0;
          } else if (tc < 33.0) {
            c.estado.etapa = 2;
            var perAg = c.estado.turboAgit ? 1.8 : 3.0;
            var tg = (tc - 15.0) % perAg;
            c.estado.tempoAgita = tg;
            if (tg < perAg * 0.42) c.estado.ladoAgita = 1;
            else if (tg < perAg * 0.50) c.estado.ladoAgita = 0;
            else if (tg < perAg * 0.92) c.estado.ladoAgita = -1;
            else c.estado.ladoAgita = 0;
          } else if (tc < 45.0) {
            c.estado.etapa = 3; c.estado.ladoAgita = 0;
          } else {
            c.estado.etapa = 4; c.estado.ladoAgita = 1;
          }
        }
      }
    });

    var eventos = eventosPre, res = null, laco;
    for (laco = 0; laco < 6; laco++) {
      res = resolver(circ);
      var mudou = false;
      // 1) DR 30 mA
      circ.componentes.forEach(function (c) {
        if (c.tipo === 'dr' && c.estado.ligado && !c.estado.desarmado) {
          var fuga = res.drFuga[c.id] || 0;
          c.estado.fugaMa = Math.round(fuga * 1000);
          if (fuga >= (c.props.sens || DR_SENSIBILIDADE)) {
            c.estado.desarmado = true; c.estado.ligado = false; mudou = true;
            eventos.push({ tipo: 'desarme-dr', alvo: c.id, fugaMa: c.estado.fugaMa,
              texto: '🛡️ DR 30 mA DESARMOU! Fuga à terra de ' + c.estado.fugaMa + ' mA detectada (acima de 30 mA). O DR salvou uma vida!' });
          }
        }
      });
      if (mudou) continue;
      // 2) Sobretensão em lâmpadas, chuveiros, campainhas e motores
      circ.componentes.forEach(function (c) {
        var vc = Math.abs(res.compV[c.id] || 0);
        if (!res.energizado) return;
        if (c.tipo === 'lampada' && !c.estado.queimada && vc > c.props.vnom * FATOR_QUEIMA) {
          c.estado.queimada = true; mudou = true;
          eventos.push({ tipo: 'lampada-queimou', alvo: c.id, v: vc,
            texto: '💥 A lâmpada de ' + c.props.vnom + ' V recebeu ' + Math.round(vc) + ' V e queimou! Confira sempre a tensão da rede.' });
        } else if (c.tipo === 'chuveiro' && !c.estado.queimado && (c.estado.nivel || 0) > 0 && vc > c.props.vnom * FATOR_QUEIMA) {
          c.estado.queimado = true; mudou = true;
          eventos.push({ tipo: 'chuveiro-queimou', alvo: c.id, v: vc,
            texto: '💥 O chuveiro de ' + c.props.vnom + ' V recebeu ' + Math.round(vc) + ' V e queimou a resistência!' });
        } else if (c.tipo === 'campainha' && !c.estado.queimada && vc > c.props.vnom * FATOR_QUEIMA) {
          c.estado.queimada = true; mudou = true;
          eventos.push({ tipo: 'campainha-queimou', alvo: c.id, v: vc,
            texto: '💥 A campainha de ' + c.props.vnom + ' V recebeu ' + Math.round(vc) + ' V e queimou a bobina!' });
        } else if (c.tipo === 'motor' && !c.estado.queimado && vc > c.props.vnom * FATOR_QUEIMA) {
          c.estado.queimado = true; mudou = true;
          eventos.push({ tipo: 'motor-queimou', alvo: c.id, v: vc,
            texto: '💥 O motor de ' + c.props.vnom + ' V recebeu ' + Math.round(vc) + ' V e queimou o enrolamento!' });
        } else if (c.tipo === 'led_vermelho' && !c.estado.queimado) {
          var diLed = (res.diodoInfo && res.diodoInfo[c.id]) || { iFwd: 0, vFwd: 0, vRev: 0 };
          var iMaxLed = (c.props.Pmax || 0.2) / (c.props.vf || 2.0); // 0,2W / 2,0V = 100 mA
          if (diLed.iFwd > iMaxLed) {
            c.estado.queimado = true; c.estado.motivoQueima = 'corrente'; c.estado.aceso = false; c.estado.brilho = 0; mudou = true;
            eventos.push({ tipo: 'led-queimou', alvo: c.id, i: diLed.iFwd,
              texto: '💥 O LED vermelho 5mm (0,2 W) recebeu corrente excessiva (' + Math.round(diLed.iFwd * 1000) + ' mA > 100 mA) e queimou! Use um resistor limitador (ex: 47 kΩ em AC ou 470 Ω em 12 V).' });
          } else if (diLed.vRev > 30) {
            c.estado.queimado = true; c.estado.motivoQueima = 'reversa'; c.estado.aceso = false; c.estado.brilho = 0; mudou = true;
            eventos.push({ tipo: 'led-queimou', alvo: c.id, v: diLed.vRev,
              texto: '💥 O LED vermelho 5mm recebeu tensão reversa alta (' + Math.round(diLed.vRev) + ' V) sem diodo 1N4007 de proteção e queimou!' });
          }
        } else if (c.tipo === 'diodo_1n4007' && !c.estado.queimado && !c.estado.emCurto) {
          var di1n = (res.diodoInfo && res.diodoInfo[c.id]) || { iFwd: 0, vFwd: 0, vRev: 0 };
          if (di1n.iFwd > (c.props.Imax || 1.0) * 1.5) {
            c.estado.queimado = true; c.estado.conduzindo = false; mudou = true;
            eventos.push({ tipo: 'diodo-queimou', alvo: c.id, i: di1n.iFwd,
              texto: '💥 O Diodo 1N4007 recebeu corrente acima de 1 A (' + (Math.round(di1n.iFwd * 10) / 10) + ' A) e queimou (aberto)!' });
          }
        }
      });
      if (mudou) continue;
      // 3) Disjuntores (magnético com seletividade: desarma primeiro o mais sensível / maior I/In)
      var melhorDisj = null, melhorRazao = 0, melhorI = 0;
      circ.componentes.forEach(function (c) {
        if (c.tipo === 'disjuntor' && c.estado.ligado && !c.estado.desarmado) {
          var I = Math.abs(res.compI[c.id] || 0);
          var razao = I / c.props.In;
          if (razao >= 7.5) {
            if (!melhorDisj || razao > melhorRazao + 0.001 || (Math.abs(razao - melhorRazao) <= 0.001 && c.props.In < melhorDisj.props.In)) {
              melhorDisj = c; melhorRazao = razao; melhorI = I;
            }
          }
        }
      });
      if (melhorDisj) {
        melhorDisj.estado.desarmado = true; melhorDisj.estado.ligado = false; melhorDisj.estado.calor = 0; mudou = true;
        eventos.push({ tipo: 'desarme-magnetico', alvo: melhorDisj.id, i: melhorI,
          texto: '⚡ CURTO-CIRCUITO! O disjuntor de ' + melhorDisj.props.In + ' A desarmou na hora (' + Math.round(melhorI) + ' A, acima de ' + (7.5 * melhorDisj.props.In) + ' A). Ache o curto antes de religar.' });
      }
      if (mudou) continue;
      // 4) Proteção geral da fonte (ou incêndio imediato em curto direto sem disjuntor!)
      if (res.energizado) {
        var lim = circ.rede === 'DC' ? 5 : 320;
        if (res.correnteFonte > lim) {
          var queimouCurto = false;
          if (circ.permiteFogoFio !== false && circ.rede !== 'DC') {
            circ.fios.forEach(function (f) {
              if (!f.rompido && !f.queimado && Math.abs(res.fioI[f.id] || 0) > ampacidade(f.bitola) * 1.5) {
                f.temp = 230;
                f.pegandoFogo = true;
                f.queimado = true;
                f.rompido = true;
                f.tempoFogo = 4.2;
                queimouCurto = true;
                eventos.push({
                  tipo: 'fio-fogo',
                  alvo: f.id,
                  bitola: f.bitola,
                  i: Math.abs(res.fioI[f.id] || 0),
                  temp: 230,
                  texto: '🔥 CURTO DIRETO SEM DISJUNTOR! O fio de ' + String(f.bitola).replace('.', ',') + ' mm² pegou fogo e derreteu na hora (' + Math.round(Math.abs(res.fioI[f.id] || 0)) + ' A)!'
                });
              }
            });
          }
          if (queimouCurto) {
            mudou = true;
          } else {
            circ.energizado = false; mudou = true;
            eventos.push({ tipo: 'fonte-desarmou', alvo: 'fonte',
              texto: circ.rede === 'DC' ? '⛔ A fonte DC se protegeu (limite de 5 A): há curto-circuito na bancada.'
                                         : '⛔ O disjuntor geral da rede desarmou: curto-circuito sem proteção no circuito!' });
          }
        }
      }
      if (!mudou) break;
    }

    // 5) Térmico + estado de motor/campainha + aquecimento de fios
    circ.componentes.forEach(function (c) {
      if (c.tipo === 'disjuntor' && c.estado.ligado && !c.estado.desarmado) {
        var I = res.compI[c.id] || 0;
        if (avaliaDisjuntor(c.estado, I, c.props.In, dt) === 'termico') {
          c.estado.desarmado = true; c.estado.ligado = false; c.estado.calor = 0;
          eventos.push({ tipo: 'desarme-termico', alvo: c.id, i: Math.abs(I),
            texto: '🔥 SOBRECARGA! O disjuntor de ' + c.props.In + ' A desarmou por aquecimento (' + (Math.round(Math.abs(I) * 10) / 10) + ' A).' });
        }
      } else if (c.tipo === 'disjuntor' && !c.estado.ligado) {
        c.estado.calor = Math.max(0, (c.estado.calor || 0) - dt / 25);
      } else if (c.tipo === 'motor') {
        var vm = Math.abs(res.compV[c.id] || 0);
        var temTensao = res.energizado && !c.estado.queimado && vm >= c.props.vnom * 0.65;
        c.estado.girando = temTensao && c.estado.capOk !== false;
        c.estado.roncando = temTensao && c.estado.capOk === false;
      } else if (c.tipo === 'campainha') {
        var vcp = Math.abs(res.compV[c.id] || 0);
        c.estado.tocando = res.energizado && !c.estado.queimada && vcp >= c.props.vnom * 0.6;
      } else if (c.tipo === 'led_vermelho') {
        var dLed = (res.diodoInfo && res.diodoInfo[c.id]) || { iFwd: 0, vFwd: 0, vRev: 0 };
        var iLed = res.energizado && !c.estado.queimado ? dLed.iFwd : 0;
        c.estado.iMa = Math.round(iLed * 10000) / 10;
        c.estado.aceso = iLed >= 0.0005;
        c.estado.brilho = c.estado.aceso ? Math.min(1, Math.max(0.35, 0.35 + (iLed / 0.012) * 0.65)) : 0;
      } else if (c.tipo === 'diodo_1n4007') {
        var d1n = (res.diodoInfo && res.diodoInfo[c.id]) || { iFwd: 0, vFwd: 0, vRev: 0 };
        var i1n = res.energizado && !c.estado.queimado ? (c.estado.emCurto ? Math.abs(res.compI[c.id] || 0) : d1n.iFwd) : 0;
        c.estado.iMa = Math.round(i1n * 10000) / 10;
        c.estado.conduzindo = i1n >= 0.0005;
      } else if (c.tipo === 'valvula' || c.tipo === 'valvula_simples_cwh11') {
        var vv = Math.abs(res.compV[c.id] || 0);
        c.estado.aberta = res.energizado && !c.estado.queimada && vv >= c.props.vnom * 0.6;
      } else if (c.tipo === 'valvula_dupla_lac13') {
        var vCld = Math.abs((res.tensoes[c.id + '.CLD'] || 0) - (res.tensoes[c.id + '.COM_CLD'] || 0));
        var vSft = Math.abs((res.tensoes[c.id + '.SFT'] || 0) - (res.tensoes[c.id + '.COM_SFT'] || 0));
        var limV = c.props.vnom * 0.6;
        c.estado.abertaCLD = res.energizado && !c.estado.queimadaCLD && vCld >= limV;
        c.estado.abertaSFT = res.energizado && !c.estado.queimadaSFT && vSft >= limV;
        c.estado.aberta = c.estado.abertaCLD || c.estado.abertaSFT;
      } else if (c.tipo === 'eletrobomba') {
        var vb = Math.abs(res.compV[c.id] || 0);
        c.estado.drenando = res.energizado && !c.estado.queimada && vb >= c.props.vnom * 0.6;
      } else if (c.tipo === 'bomba_emicol_lac13') {
        var vem = Math.abs(res.compV[c.id] || 0);
        c.estado.energizada = res.energizado && !c.estado.queimada && vem >= c.props.vnom * 0.6;
        c.estado.drenando = c.estado.energizada && !c.estado.travada;
      } else if (c.tipo === 'atuador') {
        var va = Math.abs(res.compV[c.id] || 0);
        c.estado.puxado = res.energizado && !c.estado.queimado && va >= c.props.vnom * 0.6;
      } else if (c.tipo === 'atuador_consul') {
        var vaC = Math.abs(res.compV[c.id] || 0);
        c.estado.puxado = res.energizado && !c.estado.queimado && vaC >= c.props.vnom * 0.6;
        if (c.estado.puxado) {
          c.estado.progresso = Math.min(1, (c.estado.progresso || 0) + dt / 1.1);
        } else {
          c.estado.progresso = Math.max(0, (c.estado.progresso || 0) - dt / 0.7);
        }
      } else if (c.tipo === 'atuador_lac13') {
        var vaL = Math.abs(res.compV[c.id] || 0);
        var eraGir = !!c.estado.girando;
        var energL = res.energizado && !c.estado.queimado && vaL >= c.props.vnom * 0.6;
        c.estado.girando = energL;
        if (c.props.modoPulso) {
          // Modo Giga de Testes real (ciclo 14s): 3s aceso (Lavar) → 1s apagado → 9s aceso (Centrifugar) → 1s apagado
          if (energL) {
            if (c.estado.faseTempo == null || c.estado.faseTempo < 0) c.estado.faseTempo = 0;
            else c.estado.faseTempo = (c.estado.faseTempo + dt) % 14.0;
            c.estado.angulo = ((c.estado.angulo || 0) + 120 * dt) % 360;
            var ft = c.estado.faseTempo;
            if (ft < 3.0) {
              c.estado.fasePos = 'lavar';
              c.estado.puxado = false;
              c.estado.in1Fechado = true;
              c.estado.crono = ft;
            } else if (ft < 4.0) {
              c.estado.fasePos = 'trans_centrif';
              c.estado.in1Fechado = false;
              c.estado.crono = ft - 3.0;
            } else if (ft < 13.0) {
              c.estado.fasePos = 'centrif';
              c.estado.puxado = true;
              c.estado.in1Fechado = true;
              c.estado.crono = ft - 4.0;
            } else {
              c.estado.fasePos = 'trans_lavar';
              c.estado.in1Fechado = false;
              c.estado.crono = ft - 13.0;
            }
          } else {
            if (c.estado.fasePos === 'lavar') c.estado.angulo = 0;
            else if (c.estado.fasePos === 'centrif') c.estado.angulo = 180;
          }
        } else if (energL) {
          // Ao iniciar busca de posição, programa 3 voltas completas + 180° (1260°) até acoplar na nova posição!
          if (!eraGir || (c.estado.girosRest || 0) <= 0.1) {
            c.estado.girosRest = 1260;
          }
          var stepA = Math.min(c.estado.girosRest, 400 * dt);
          c.estado.angulo = ((c.estado.angulo || 0) + stepA) % 360;
          c.estado.girosRest = Math.max(0, c.estado.girosRest - stepA);
          if (c.estado.girosRest <= 0.1) {
            c.estado.puxado = !c.estado.puxado;
            c.estado.angulo = c.estado.puxado ? 180 : 0;
            c.estado.girosRest = 0;
          }
        } else {
          c.estado.girosRest = 0;
        }
      } else if (c.tipo === 'trava_da072_lac13') {
        var vEco = Math.abs((res.tensoes[c.id + '.ECO'] || 0) - (res.tensoes[c.id + '.COM'] || 0));
        c.estado.travada = res.energizado && c.estado.fechada && !c.estado.defeito && vEco >= 60;
      } else if (c.tipo === 'placa_cp3631575') {
        var vIn0 = Math.abs((res.tensoes[c.id + '.IN0'] || 0) - (res.tensoes[c.id + '.AC2'] || 0));
        var vIn1 = Math.abs((res.tensoes[c.id + '.IN1'] || 0) - (res.tensoes[c.id + '.AC2'] || 0));
        c.estado.usaIn1 = temFioNoBorne(c.id + '.IN1');
        c.estado.in0Ok = !!(res.energizado && vIn0 >= 60);
        c.estado.in1Ok = !!(res.energizado && vIn1 >= 60);
        var querIn1 = !!(res.energizado && c.estado.rodando && (c.estado.etapa === 3 || c.estado.etapa === 4) && !c.estado.tampaAberta);
        if (querIn1 && !c.estado.in1Ok) c.estado.tempoBuscaAtu = (c.estado.tempoBuscaAtu || 0) + dt;
        else c.estado.tempoBuscaAtu = 0;
        var erroAnt = c.estado.erro || null;
        var novoErro = null;
        if (res.energizado && c.estado.rodando && c.estado.etapa === 4 && !c.estado.tampaAberta && !c.props.jp3) {
          var temTrava = circ.componentes.some(function (x) { return x.tipo === 'trava_da072_lac13'; });
          var temAtu = circ.componentes.some(function (x) { return x.tipo === 'atuador_lac13'; });
          if (temTrava && !c.estado.in0Ok && (c.estado.tempoCiclo || 0) >= 45.6) novoErro = 'A03';
          else if (temAtu && !c.estado.in1Ok && (c.estado.tempoBuscaAtu || 0) >= 5.5) novoErro = 'A04a';
        }
        c.estado.erro = novoErro;
        if (novoErro && novoErro !== erroAnt) {
          eventos.push({
            tipo: 'placa-aviso',
            alvo: c.id,
            texto: novoErro === 'A03'
              ? '⚠ Código A03 (Manual Pág. 44): Sem retorno IN0 da Trava DA072! Centrifugação bloqueada por segurança.'
              : '⚠ Código A04a (Manual Pág. 44): Tempo esgotado para o Atuador (sem retorno IN1)! Centrifugação bloqueada.'
          });
        }
      } else if (c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11') {
        var eraAlimCw = !!c.estado.alimentada;
        var vAcCw = Math.abs((res.tensoes[c.id + '.CN6_2'] || 0) - (res.tensoes[c.id + '.CN7_2'] || 0));
        var alimCw = !!(res.energizado && vAcCw >= 60);
        c.estado.alimentada = alimCw;
        if (alimCw && !eraAlimCw) {
          c.estado.autotesteTimer = c.tipo === 'placa_cwh11' ? 2.0 : 3.0;
          c.estado.rodando = false; c.estado.pausado = false; c.estado.etapa = 0; c.estado.tempoCiclo = 0;
          eventos.push({
            tipo: 'placa-boot', alvo: c.id,
            texto: c.tipo === 'placa_cwh11'
              ? '🟣 CWH11BB / CWB08AB energizada: LED "LIGADO" acende e apaga (Manual CP 3611548).'
              : '🟢 CWH12AB V2 energizada: os 3 LEDs da interface acendem por 3 s (autoteste inicial do manual CP 3611543).'
          });
        } else if (!alimCw) {
          c.estado.autotesteTimer = 0;
          c.estado.rodando = false; c.estado.pausado = false; c.estado.etapa = 0; c.estado.tempoCiclo = 0;
        } else if ((c.estado.autotesteTimer || 0) > 0) {
          c.estado.autotesteTimer = Math.max(0, c.estado.autotesteTimer - dt);
        }
      } else if (c.tipo === 'medidor_enel') {
        var vMed = Math.abs((res.tensoes[c.id + '.L_in'] || 0) - (res.tensoes[c.id + '.N_in'] || 0));
        var iMed = Math.abs(res.compI[c.id] || 0);
        var alimM = !!(res.energizado && vMed >= 60);
        var pMed = alimM ? (vMed * iMed) : 0;
        c.estado.alimentado = alimM;
        c.estado.v = alimM ? vMed : 0;
        c.estado.i = alimM ? iMed : 0;
        c.estado.p = pMed;
        if (alimM && pMed > 1) {
          c.estado.kwh = (c.estado.kwh || 0) + (pMed / 1000) * (dt / 3600) * 120;
          c.estado.pulso = (c.estado.pulso || 0) + dt * Math.min(8, Math.max(1, pMed / 400));
        }
      } else if (c.tipo === 'haste_terra') {
        c.estado.conectada = temFioNoBorne(c.id + '.PE');
      } else if (c.tipo === 'placa_bwl11') {
        var vAcB = Math.abs((res.tensoes[c.id + '.AC1'] || 0) - (res.tensoes[c.id + '.AC2'] || 0));
        var alimB = !!(res.energizado && vAcB >= 60);
        c.estado.alimentada = alimB;
        if (!alimB) {
          c.estado.rodando = false; c.estado.pausado = false; c.estado.etapa = 0; c.estado.tempoCiclo = 0;
        }
      } else if (c.tipo === 'placa_interface_bwl11') {
        var eraAlimB = !!c.estado.alimentada;
        var bwlLig = null, cabOk = false, alimIfB = false;
        var bwls = circ.componentes.filter(function (x) { return x.tipo === 'placa_bwl11'; });
        for (var ib = 0; ib < bwls.length; ib++) {
          var bw = bwls[ib];
          if (conectadoDireto(c.id + '.CN3_1', bw.id + '.CN2_1', null) && conectadoDireto(c.id + '.CN3_2', bw.id + '.CN2_2', null)) {
            bwlLig = bw;
            var vAcBw = Math.abs((res.tensoes[bw.id + '.AC1'] || 0) - (res.tensoes[bw.id + '.AC2'] || 0));
            alimIfB = !!(res.energizado && vAcBw >= 60);
            cabOk = alimIfB;
            for (var k = 3; k <= 8 && cabOk; k++) {
              if (!conectadoDireto(c.id + '.CN3_' + k, bw.id + '.CN2_' + k, null)) cabOk = false;
            }
            break;
          }
        }
        c.estado.cpId = bwlLig ? bwlLig.id : null;
        c.estado.alimentada = alimIfB;
        c.estado.serialOk = cabOk;
        if (!eraAlimB && alimIfB) {
          c.estado.bootTimer = 1.6;
          c.estado.ligada = false;
          eventos.push({
            tipo: 'placa-boot', alvo: c.id,
            texto: '🔵 BWL11 (CP 3621500) energizada: todos os LEDs piscam 2x (autoteste) e entram em Standby. Aperte INICIA/DESL na Interface!'
          });
        } else if (alimIfB && (c.estado.bootTimer || 0) > 0) {
          c.estado.bootTimer = Math.max(0, c.estado.bootTimer - dt);
        } else if (!alimIfB) {
          c.estado.bootTimer = 0;
          c.estado.ligada = false;
        }
      } else if (c.tipo === 'placa_interface_lac13') {
        var eraAlim = !!c.estado.alimentada;
        var cpLigada = null, serialOk = false, alim = false;
        var cps = circ.componentes.filter(function (x) { return x.tipo === 'placa_cp3631575'; });
        for (var icp = 0; icp < cps.length; icp++) {
          var cp = cps[icp];
          var tem5v = conectadoDireto(c.id + '.+5V', cp.id + '.CN3_5V', null);
          var temCom = conectadoDireto(c.id + '.COM', cp.id + '.CN3_COM', null);
          if (tem5v && temCom) {
            cpLigada = cp;
            var vACcp = Math.abs((res.tensoes[cp.id + '.AC1'] || 0) - (res.tensoes[cp.id + '.AC2'] || 0));
            alim = !!(res.energizado && vACcp >= 60);
            serialOk = alim &&
              conectadoDireto(c.id + '.DATA', cp.id + '.CN3_DATA', null) &&
              conectadoDireto(c.id + '.CLK', cp.id + '.CN3_CLK', null) &&
              conectadoDireto(c.id + '.SW', cp.id + '.CN3_SW', null) &&
              conectadoDireto(c.id + '.LATCH', cp.id + '.CN3_LATCH', null);
            break;
          }
        }
        if (!cpLigada && res.energizado && circ.rede === 'DC') {
          var vdcIf = Math.abs((res.tensoes[c.id + '.+5V'] || 0) - (res.tensoes[c.id + '.COM'] || 0));
          if (vdcIf >= 3.5) { alim = true; serialOk = true; }
        }
        c.estado.cpId = cpLigada ? cpLigada.id : null;
        c.estado.alimentada = alim;
        c.estado.serialOk = serialOk;

        // Sequência real Electrolux LAC13 ao energizar: BIP na potência + acende todos os LEDs (~0,9s) e apaga (Standby)
        if (!eraAlim && alim) {
          c.estado.bootTimer = 0.9;
          c.estado.ligada = false;
          c.estado.ultimaEtapaCp = 0;
          c.estado.pausaReusoFeita = false;
          eventos.push({
            tipo: 'placa-boot',
            alvo: c.id,
            texto: '🔊 BIP! Placa energizada — todos os LEDs piscam no autoteste e entram em Standby. Aperte LIGADA na interface!'
          });
        } else if (alim && (c.estado.bootTimer || 0) > 0) {
          c.estado.bootTimer = Math.max(0, c.estado.bootTimer - dt);
        } else if (!alim) {
          c.estado.bootTimer = 0;
          c.estado.ligada = false;
          c.estado.ultimaEtapaCp = 0;
          c.estado.pausaReusoFeita = false;
        }

        // Sincronização bidirecional com a Placa de Potência CP 3631575
        if (cpLigada && alim && serialOk) {
          cpLigada.estado.turboAgit = !!c.estado.turboAgit;
          var etAtual = cpLigada.estado.rodando ? (cpLigada.estado.etapa || 0) : 0;
          if (etAtual !== (c.estado.ultimaEtapaCp || 0)) {
            if (etAtual === 0 && (c.estado.ultimaEtapaCp || 0) > 0) {
              c.estado.ligada = false;
              c.estado.pausaReusoFeita = false;
            } else if (etAtual === 1 || etAtual === 2) {
              c.estado.ligada = true;
              if (c.estado.etapaIdx < 2) c.estado.etapaIdx = 3;
            } else if (etAtual === 3) {
              c.estado.ligada = true;
              c.estado.etapaIdx = 1; // ENXÁGUE / DRENAGEM
              if (c.estado.reusoAgua && !c.estado.pausaReusoFeita) {
                cpLigada.estado.pausado = true;
                c.estado.pausaReusoFeita = true;
                eventos.push({
                  tipo: 'placa-aviso',
                  alvo: c.id,
                  texto: '💧 Reutilização de Água ativa! Máquina pausada antes de drenar — desative Reutiliz. de Água ou clique ⏸ para drenar.'
                });
              }
            } else if (etAtual === 4) {
              c.estado.ligada = true;
              c.estado.etapaIdx = 0; // CENTRIFUGAÇÃO
            }
            c.estado.ultimaEtapaCp = etAtual;
          }
        }
      } else if (c.tipo === 'motor_lav' || c.tipo === 'motor_weg_lac13') {
        var isWeg = c.tipo === 'motor_weg_lac13';
        var tC = res.tensoes[c.id + (isWeg ? '.COM' : '.C')] || 0;
        var tH = res.tensoes[c.id + (isWeg ? '.CW' : '.H')] || 0;
        var tAH = res.tensoes[c.id + (isWeg ? '.CCW' : '.AH')] || 0;
        var vCH = Math.abs(tH - tC), vCAH = Math.abs(tAH - tC);
        var limOn = c.props.vnom * 0.6, limAux = c.props.vnom * 0.25;
        var defasado = Math.abs(vCH - vCAH) >= 5;
        if (!res.energizado || c.estado.queimado || (isWeg && c.estado.termicoAberto) || (vCH < limOn && vCAH < limOn)) {
          c.estado.sentido = 0; c.estado.roncando = false;
        } else if (defasado && vCH >= limOn && vCAH >= limAux && vCH >= vCAH) {
          c.estado.sentido = 1; c.estado.roncando = false;
        } else if (defasado && vCAH >= limOn && vCH >= limAux && vCAH > vCH) {
          c.estado.sentido = -1; c.estado.roncando = false;
        } else {
          c.estado.sentido = 0; c.estado.roncando = true;
        }
      }
    });
    if (eventos.some(function (e) { return e.tipo === 'desarme-termico'; })) res = resolver(circ);
    // 6) Modelo térmico e incêndio dos fios (NBR 5410: PVC 70 °C -> ignição 150 °C -> derrete 240 °C)
    var disjAquecendo = circ.componentes.some(function (c) {
      return c.tipo === 'disjuntor' && c.estado.ligado && !c.estado.desarmado && (c.estado.calor || 0) > 0.04;
    });
    var algumFioDerreteu = false;
    circ.fios.forEach(function (f) {
      if (typeof f.temp !== 'number') f.temp = 25;
      var iFio = res.energizado ? Math.abs(res.fioI[f.id] || 0) : 0;
      var amp = ampacidade(f.bitola);
      var razao = res.energizado ? (res.fioRazao[f.id] || 0) : 0;

      if (f.queimado) {
        // Fio já derreteu: mantém chama residual pelo tempoFogo e depois esfria com fumaça
        if ((f.tempoFogo || 0) > 0) {
          f.tempoFogo = Math.max(0, f.tempoFogo - dt);
          f.pegandoFogo = f.tempoFogo > 0;
        } else {
          f.pegandoFogo = false;
          f.temp = Math.max(25, f.temp - 22 * dt);
        }
      } else if (res.energizado && !f.rompido && razao > 1.0 && circ.permiteFogoFio !== false) {
        // Se há disjuntor dimensionado aquecendo, o cabo aquece mais devagar para o disjuntor desarmar antes;
        // se está direto na rede (sem proteção) ou disjuntor superdimensionado, aquece rápido até pegar fogo!
        var fatorVel = disjAquecendo ? 5.5 : 22.0;
        var taxa = Math.min(95, (razao * razao - 0.85) * fatorVel);
        f.temp = Math.min(260, f.temp + Math.max(2, taxa) * dt);
        if (f.temp >= 150 && !f.pegandoFogo) {
          f.pegandoFogo = true;
          eventos.push({
            tipo: 'fio-fogo',
            alvo: f.id,
            bitola: f.bitola,
            i: iFio,
            temp: Math.round(f.temp),
            texto: '🔥 INCÊNDIO NO CABO! Fio de ' + String(f.bitola).replace('.', ',') + ' mm² atingiu ' + Math.round(f.temp) + ' °C (' + (Math.round(iFio * 10) / 10) + ' A > ' + amp + ' A) sem proteção e pegou fogo!'
          });
        }
        if (f.temp >= 240) {
          f.queimado = true;
          f.rompido = true;
          f.pegandoFogo = true;
          f.tempoFogo = 2.8;
          algumFioDerreteu = true;
          eventos.push({
            tipo: 'fio-derreteu',
            alvo: f.id,
            bitola: f.bitola,
            texto: '💀 CABO DERRETIDO! O fio de ' + String(f.bitola).replace('.', ',') + ' mm² se rompeu pelo fogo. Substitua com Ajustar ou apague com Borracha.'
          });
        }
      } else {
        f.pegandoFogo = false;
        f.temp = Math.max(25, f.temp - 20 * dt);
      }

      if (f.pegandoFogo) {
        res.avisos.push('🔥 FIO PEGANDO FOGO (' + Math.round(f.temp) + ' °C)! Cabo ' + String(f.bitola).replace('.', ',') + ' mm² sem proteção!');
      } else if (f.queimado) {
        res.avisos.push('💀 Cabo ' + String(f.bitola).replace('.', ',') + ' mm² derretido pelo incêndio (circuito aberto).');
      } else if (razao > 1 || f.temp >= 70) {
        res.avisos.push('Cabo de ' + String(f.bitola).replace('.', ',') + ' mm² superaquecendo (' + Math.round(f.temp) + ' °C • limite ' + amp + ' A)!');
      }
    });
    if (algumFioDerreteu) res = resolver(circ);
    return { res: res, eventos: eventos };
  }

  /* ------------------------------- medições --------------------------------- */
  function medirTensao(circ, res, a, b, modo) {
    if (!res || !(a in res.tensoes) || !(b in res.tensoes)) return 0;
    var dv = finito(res.tensoes[a] - res.tensoes[b]);
    if (!res.energizado) return 0;
    var ac = circ.rede !== 'DC';
    if (modo === 'VAC') {
      if (!ac) return 0;
      var vAbs = Math.abs(dv);
      // Efeito fasorial real LC no capacitor de marcha (CAP_A↔CAP_B ou CW↔CCW com motor girando):
      // Em 220 V, a defasagem bobina auxiliar + capacitor eleva a tensão nos bornes para ~295 V AC!
      if (vAbs > 20) {
        var pa = String(a).split('.'), pb = String(b).split('.');
        if (pa[0] === pb[0] && pa[1] !== pb[1]) {
          var cpMed = obterComponente(circ, pa[0]);
          var ehParCap = cpMed && (
            ((cpMed.tipo === 'capacitor_12uf_lac13' || cpMed.tipo === 'cap_lav') && (pa[1] !== pb[1])) ||
            (cpMed.tipo === 'motor_weg_lac13' && ((pa[1] === 'CW' && pb[1] === 'CCW') || (pa[1] === 'CCW' && pb[1] === 'CW'))) ||
            (cpMed.tipo === 'motor_lav' && ((pa[1] === 'H' && pb[1] === 'AH') || (pa[1] === 'AH' && pb[1] === 'H')))
          );
          if (ehParCap) {
            var motGir = circ.componentes.some(function (x) {
              return (x.tipo === 'motor_weg_lac13' || x.tipo === 'motor_lav') && x.estado.sentido !== 0;
            });
            var capObj = (cpMed.tipo === 'capacitor_12uf_lac13' || cpMed.tipo === 'cap_lav')
              ? cpMed
              : circ.componentes.filter(function (x) { return x.tipo === 'capacitor_12uf_lac13' || x.tipo === 'cap_lav'; })[0];
            if (motGir && capObj) {
              var mCap = capObj.estado.modo || (capObj.estado.aberto ? 'open' : 'ok');
              var vNet = tensaoFonte(circ);
              if (mCap === 'ok') return vNet * 1.34;       // ~295 V AC em 220 V | ~170 V AC em 127 V
              if (mCap === 'weak') return vNet * 1.10;     // ~242 V AC (capacitor cansado)
              if (mCap === 'open') return vNet;            // ~220 V AC (sem efeito LC)
            }
          }
        }
      }
      return vAbs;
    }
    if (modo === 'VDC') return ac ? 0 : dv;
    return 0;
  }

  function medirResistencia(circ, a, b) {
    if (a === b) return 0;
    var It = 1e-3;
    var sol = resolverIterativo(circ, { semFonte: true, lampFrio: true, inj: { a: a, b: b, I: It } });
    var rede = sol.rede, x = sol.x;
    if (!(a in rede.idx) || !(b in rede.idx)) return Infinity;
    return Math.max(0, finito((x[rede.idx[a]] - x[rede.idx[b]]) / It));
  }

  function medirCorrenteFio(res, fioId) {
    if (!res || !res.energizado || !(fioId in res.fioI)) return 0;
    return Math.abs(finito(res.fioI[fioId]));
  }

  function detectarFase(circ, res, bid) {
    if (!res || !res.energizado || circ.rede === 'DC' || !(bid in res.tensoes)) return { fase: false, v: 0 };
    var v = Math.abs(finito(res.tensoes[bid]));
    return { fase: v >= 45, v: v };
  }

  /* -------------------------------- autoteste ------------------------------- */
  function autoteste() {
    var out = [];
    function t(nome, ok, det) { out.push({ nome: nome, ok: !!ok, detalhe: det }); }
    function perto(v, alvo, tol) { return Math.abs(v - alvo) <= tol; }
    function base(rede) {
      var c = novoCircuito(); c.rede = rede;
      adicionarComponente(c, criarComponente('fonte', 'fonte'));
      return c;
    }
    // 1) Motor Bomba + 2 Chaves Boia em Série (Cisterna + Caixa)
    var c = base('220'); c.energizado = true;
    var bCis = adicionarComponente(c, criarComponente('boia', 'bCis', { papel: 'cisterna' })); // inicia cheia (fechada)
    var bCxa = adicionarComponente(c, criarComponente('boia', 'bCxa', { papel: 'caixa' }));    // inicia vazia (fechada)
    var mot = adicionarComponente(c, criarComponente('motor', 'mot', { vnom: 220, P: 750 }));
    var wf = adicionarFio(c, { a: 'fonte.F', b: 'bCis.a', bitola: 2.5 });
    adicionarFio(c, { a: 'bCis.b', b: 'bCxa.a', bitola: 2.5 });
    adicionarFio(c, { a: 'bCxa.b', b: 'mot.l1', bitola: 2.5 });
    adicionarFio(c, { a: 'mot.l2', b: 'fonte.N', bitola: 2.5 });
    var p = passo(c, 0.1);
    t('Bomba (cisterna cheia + caixa vazia): GIRANDO (~3.4 A)', mot.estado.girando && perto(medirCorrenteFio(p.res, wf.id), 750 / 220, 0.3), medirCorrenteFio(p.res, wf.id));
    bCxa.estado.cheia = true; p = passo(c, 0.1);
    t('Bomba (caixa encheu): PAROU automaticamente', !mot.estado.girando && medirCorrenteFio(p.res, wf.id) < 0.01);
    bCxa.estado.cheia = false; bCis.estado.cheia = false; p = passo(c, 0.1);
    t('Bomba (cisterna secou): PROTEGIDA contra trabalho a seco', !mot.estado.girando);
    // 2) Defeito capacitor aberto => motor ronca parado com corrente alta
    bCis.estado.cheia = true; mot.estado.capOk = false; p = passo(c, 0.1);
    t('Motor com capacitor aberto: RONCANDO com corrente alta (> 7 A)', mot.estado.roncando && !mot.estado.girando && medirCorrenteFio(p.res, wf.id) > 7, medirCorrenteFio(p.res, wf.id));
    // 3) Pulsador + Campainha (mola de retorno)
    c = base('127'); c.energizado = true;
    var pu = adicionarComponente(c, criarComponente('pulsador', 'pu'));
    var cp = adicionarComponente(c, criarComponente('campainha', 'cp', { vnom: 127, P: 15 }));
    adicionarFio(c, { a: 'fonte.F', b: 'pu.a' }); adicionarFio(c, { a: 'pu.b', b: 'cp.a' }); adicionarFio(c, { a: 'cp.b', b: 'fonte.N' });
    p = passo(c, 0.1);
    t('Campainha em repouso: silenciosa', !cp.estado.tocando);
    pu.estado.pressionado = true; pu.estado.tempo = 1.0; p = passo(c, 0.1);
    t('Pulsador pressionado: campainha TOCANDO', cp.estado.tocando);
    p = passo(c, 1.2);
    t('Pulsador soltou pela mola: campainha parou', !pu.estado.pressionado && !cp.estado.tocando);
    // 4) Fio rompido oculto (Injetar Defeito)
    c = base('127'); c.energizado = true;
    adicionarComponente(c, criarComponente('lampada', 'lp', { vnom: 127, P: 60 }));
    adicionarFio(c, { a: 'fonte.F', b: 'lp.c' });
    var wn = adicionarFio(c, { a: 'lp.r', b: 'fonte.N', rompido: true });
    p = passo(c, 0.1);
    t('Fio neutro rompido oculto: lâmpada apagada (~0 V) sem NaN', Math.abs(p.res.compV.lp) < 0.1 && isFinite(p.res.compV.lp));
    wn.rompido = false; p = passo(c, 0.1);
    t('Fio neutro consertado: lâmpada acende (~127 V)', perto(Math.abs(p.res.compV.lp), 127, 2));
    // 5) Indicador AC 220V: Botão Gangorra + Diodo 1N4007 + Resistor 47kΩ + LED Vermelho 5mm 0,2W
    c = base('220'); c.energizado = true;
    var swg = adicionarComponente(c, criarComponente('gangorra', 'swg'));
    var d1 = adicionarComponente(c, criarComponente('diodo_1n4007', 'd1'));
    var r47 = adicionarComponente(c, criarComponente('resistor', 'r47', { valor: 47000 }));
    var led = adicionarComponente(c, criarComponente('led_vermelho', 'led'));
    adicionarFio(c, { a: 'fonte.F', b: 'swg.a' });
    adicionarFio(c, { a: 'swg.b', b: 'd1.A' });
    adicionarFio(c, { a: 'd1.K', b: 'r47.a' });
    adicionarFio(c, { a: 'r47.b', b: 'led.A' });
    adicionarFio(c, { a: 'led.K', b: 'fonte.N' });
    p = passo(c, 0.1);
    t('Gangorra OFF: LED apagado', !led.estado.aceso && !led.estado.queimado);
    swg.estado.ligado = true; p = passo(c, 0.1);
    t('220V + Gangorra ON + 1N4007 + 47kΩ + LED: LED acende (~4.6 mA) protegido', led.estado.aceso && !led.estado.queimado && perto(led.estado.iMa, 4.6, 0.4), led.estado.iMa + ' mA');
    // 6) LED 5mm + 47kΩ em 220V AC SEM 1N4007 => queima por tensão reversa
    c = base('220'); c.energizado = true;
    adicionarComponente(c, criarComponente('resistor', 'r47', { valor: 47000 }));
    var ledSemD = adicionarComponente(c, criarComponente('led_vermelho', 'led'));
    adicionarFio(c, { a: 'fonte.F', b: 'r47.a' });
    adicionarFio(c, { a: 'r47.b', b: 'led.A' });
    adicionarFio(c, { a: 'led.K', b: 'fonte.N' });
    p = passo(c, 0.1);
    t('220V + 47kΩ + LED sem 1N4007: LED queima por tensão reversa', ledSemD.estado.queimado && ledSemD.estado.motivoQueima === 'reversa');
    // 7) LED 5mm direto em 12V DC sem resistor => queima por sobrecorrente (> 0,2W)
    c = base('DC'); c.vdc = 12; c.energizado = true;
    var ledDir = adicionarComponente(c, criarComponente('led_vermelho', 'led'));
    adicionarFio(c, { a: 'fonte.F', b: 'led.A' });
    adicionarFio(c, { a: 'led.K', b: 'fonte.N' });
    p = passo(c, 0.1);
    t('12V DC direto no LED sem resistor: queima por sobrecorrente', ledDir.estado.queimado && ledDir.estado.motivoQueima === 'corrente');
    // 8) Teste de polaridade do Diodo 1N4007 e LED no Multímetro (Ω)
    c = novoCircuito();
    adicionarComponente(c, criarComponente('diodo_1n4007', 'd1'));
    adicionarComponente(c, criarComponente('led_vermelho', 'led'));
    var rD_dir = medirResistencia(c, 'd1.A', 'd1.K'), rD_rev = medirResistencia(c, 'd1.K', 'd1.A');
    var rL_dir = medirResistencia(c, 'led.A', 'led.K'), rL_rev = medirResistencia(c, 'led.K', 'led.A');
    t('Multímetro 1N4007: direto ~700 Ω, reverso OL', perto(rD_dir, 701, 20) && rD_rev >= 2e6, rD_dir.toFixed(0) + ' / ' + rD_rev.toExponential(1));
    t('Multímetro LED 5mm: direto ~2015 Ω, reverso OL', perto(rL_dir, 2015, 40) && rL_rev >= 2e6, rL_dir.toFixed(0) + ' / ' + rL_rev.toExponential(1));
    return out;
  }

  var api = {
    BITOLAS: BITOLAS, AMPACIDADE: AMPACIDADE, TIPOS: TIPOS, R_ABERTO: R_ABERTO, POT_CHUVEIRO: POT_CHUVEIRO,
    boiaFechada: boiaFechada,
    novoCircuito: novoCircuito, criarComponente: criarComponente, adicionarComponente: adicionarComponente,
    obterComponente: obterComponente, removerComponente: removerComponente,
    adicionarFio: adicionarFio, removerFio: removerFio,
    resolver: resolver, passo: passo, medirTensao: medirTensao, medirResistencia: medirResistencia,
    medirCorrenteFio: medirCorrenteFio, detectarFase: detectarFase,
    tensaoFonte: tensaoFonte, ampacidade: ampacidade, resistenciaFio: resistenciaFio, autoteste: autoteste
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BancadaMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
