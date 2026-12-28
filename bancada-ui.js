/* =============================================================================
   bancada-ui.js — Interface da Bancada Virtual Elétrica (Clautec) — Fase 2
   Mesa SVG 16:9 • 100% operável por Setas + OK + Voltar (sem teclas de letra)
   Fiação ortogonal 90° no mouse e no controle remoto • Multímetro + Alicate + Fase
   ============================================================================= */
(function () {
  'use strict';
  var M = window.BancadaMotor;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, txt) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (txt != null) e.textContent = txt;
    return e;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snap(v) { return Math.round(v / 10) * 10; }
  function fmtN(v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }

  /* ------------------------------ geometria -------------------------------- */
  var VB_W = 800, VB_H = 620;
  var GEO = {
    fonte:       { w: 130, h: 170, bornes: {
      F: { x: 130, y: 40,  lab: 'F', dx: -18, dy: 4, anc: 'end' },
      N: { x: 130, y: 85,  lab: 'N', dx: -18, dy: 4, anc: 'end' },
      T: { x: 130, y: 126, lab: 'T', dx: -18, dy: 4, anc: 'end' } } },
    disjuntor:   { w: 92, h: 136, bornes: {
      'in':  { x: 46, y: 0,   lab: 'ENT', dx: 14, dy: -4, anc: 'start' },
      'out': { x: 46, y: 136, lab: 'SAÍ', dx: 14, dy: 12, anc: 'start' } } },
    dr:          { w: 120, h: 148, bornes: {
      f1: { x: 34, y: 0,   lab: 'F1', dx: -14, dy: -4, anc: 'end' },
      n1: { x: 86, y: 0,   lab: 'N1', dx: 14,  dy: -4, anc: 'start' },
      f2: { x: 34, y: 148, lab: 'F2', dx: -14, dy: 12, anc: 'end' },
      n2: { x: 86, y: 148, lab: 'N2', dx: 14,  dy: 12, anc: 'start' } } },
    dps:         { w: 86, h: 120, bornes: {
      'in': { x: 43, y: 0,   lab: 'L',  dx: 16, dy: -4, anc: 'start' },
      pe:   { x: 43, y: 120, lab: 'PE', dx: 16, dy: 12, anc: 'start' } } },
    barramento:  { w: 144, h: 46, bornes: {
      p1: { x: 20,  y: 23, lab: '', dx: 0, dy: 0, anc: 'middle' },
      p2: { x: 55,  y: 23, lab: '', dx: 0, dy: 0, anc: 'middle' },
      p3: { x: 90,  y: 23, lab: '', dx: 0, dy: 0, anc: 'middle' },
      p4: { x: 125, y: 23, lab: '', dx: 0, dy: 0, anc: 'middle' } } },
    interruptor: { w: 90, h: 90, bornes: {
      a: { x: 28.5, y: 32.4, lab: 'F', dx: -16, dy: -6, anc: 'end' },
      b: { x: 28.5, y: 57.1, lab: 'R', dx: -16, dy: 12, anc: 'end' } } },
    gangorra:    { w: 96, h: 88, bornes: {
      a: { x: 0,  y: 44, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 96, y: 44, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    interruptor_duplo: { w: 100, h: 118, bornes: {
      r1:   { x: 33.5, y: 43.8, lab: 'R1', dx: -16, dy: -4, anc: 'end' },
      fase: { x: 33.5, y: 59.2, lab: 'F',  dx: -16, dy: 4,  anc: 'end' },
      r2:   { x: 33.5, y: 74.6, lab: 'R2', dx: -16, dy: 12, anc: 'end' } } },
    threeway:    { w: 96, h: 112, bornes: {
      a: { x: 31.5, y: 40.8, lab: 'A', dx: -16, dy: -4, anc: 'end' },
      c: { x: 31.5, y: 56.2, lab: 'C', dx: -16, dy: 4,  anc: 'end' },
      b: { x: 31.5, y: 71.6, lab: 'B', dx: -16, dy: 12, anc: 'end' } } },
    fourway:     { w: 104, h: 112, bornes: {
      a1: { x: 35.5, y: 43.4, lab: '1', dx: -16, dy: -4, anc: 'end' },
      b1: { x: 35.5, y: 68.1, lab: '2', dx: -16, dy: 12, anc: 'end' },
      a2: { x: 75.1, y: 43.4, lab: '3', dx: 16,  dy: -4, anc: 'start' },
      b2: { x: 75.1, y: 68.1, lab: '4', dx: 16,  dy: 12, anc: 'start' } } },
    tomada:      { w: 106, h: 116, bornes: {
      F: { x: 36.5, y: 42.8, lab: 'F', dx: -16, dy: -4, anc: 'end' },
      T: { x: 36.5, y: 58.2, lab: 'T', dx: -16, dy: 4,  anc: 'end' },
      N: { x: 36.5, y: 73.6, lab: 'N', dx: -16, dy: 10, anc: 'end' } } },
    lampada:     { w: 100, h: 148, bornes: {
      c: { x: 0,   y: 95, lab: 'centro', dx: -14, dy: 24, anc: 'end' },
      r: { x: 100, y: 95, lab: 'rosca',  dx: 14,  dy: 24, anc: 'start' } } },
    resistor:    { w: 68, h: 44, bornes: {
      a: { x: 0,  y: 22, lab: '', dx: 0, dy: 0, anc: 'start' },
      b: { x: 68, y: 22, lab: '', dx: 0, dy: 0, anc: 'end' } } },
    led_vermelho:{ w: 48, h: 74, bornes: {
      A: { x: 18, y: 60, lab: '+', dx: -9, dy: 3, anc: 'end' },
      K: { x: 30, y: 46, lab: '−', dx: 9,  dy: 3, anc: 'start' } } },
    diodo_1n4007:{ w: 68, h: 42, bornes: {
      A: { x: 0,  y: 16, lab: 'A', dx: -8, dy: -6, anc: 'end' },
      K: { x: 68, y: 16, lab: 'K', dx: 8,  dy: -6, anc: 'start' } } },
    chuveiro:    { w: 126, h: 148, bornes: {
      f1: { x: 26,  y: 0, lab: 'F',  dx: -14, dy: -6, anc: 'end' },
      f2: { x: 63,  y: 0, lab: 'N',  dx: 0,   dy: -14, anc: 'middle' },
      pe: { x: 100, y: 0, lab: 'PE', dx: 14,  dy: -6, anc: 'start' } } },
    pulsador:    { w: 90, h: 90, bornes: {
      a: { x: 0,  y: 45, lab: 'A', dx: -14, dy: -14, anc: 'end' },
      b: { x: 90, y: 45, lab: 'B', dx: 14,  dy: -14, anc: 'start' } } },
    boia:        { w: 168, h: 124, bornes: {
      a: { x: 0, y: 24, lab: '', dx: -10, dy: -6, anc: 'end' },
      b: { x: 0, y: 50, lab: '', dx: -10, dy: 10, anc: 'end' } } },
    campainha:   { w: 96, h: 100, bornes: {
      a: { x: 0,  y: 72, lab: 'A', dx: -14, dy: 16, anc: 'end' },
      b: { x: 96, y: 72, lab: 'B', dx: 14,  dy: 16, anc: 'start' } } },
    motor:       { w: 128, h: 138, bornes: {
      l1: { x: 26,  y: 0, lab: 'L1', dx: -14, dy: -6, anc: 'end' },
      l2: { x: 64,  y: 0, lab: 'L2', dx: 0,   dy: -14, anc: 'middle' },
      pe: { x: 102, y: 0, lab: 'PE', dx: 14,  dy: -6, anc: 'start' } } },
    valvula:     { w: 116, h: 110, bornes: {
      a: { x: 0,   y: 55, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 116, y: 55, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    valvula_dupla_lac13: { w: 138, h: 122, bornes: {
      CLD:     { x: 0,   y: 42, lab: 'CLD', dx: -8, dy: -8, anc: 'end' },
      COM_CLD: { x: 0,   y: 74, lab: 'N',   dx: -8, dy: 12, anc: 'end' },
      SFT:     { x: 138, y: 42, lab: 'SFT', dx: 8,  dy: -8, anc: 'start' },
      COM_SFT: { x: 138, y: 74, lab: 'N',   dx: 8,  dy: 12, anc: 'start' } } },
    valvula_simples_cwh11: { w: 108, h: 122, bornes: {
      V1:  { x: 0, y: 42, lab: 'V1', dx: -8, dy: -8, anc: 'end' },
      COM: { x: 0, y: 74, lab: 'N',  dx: -8, dy: 12, anc: 'end' } } },
    eletrobomba: { w: 122, h: 120, bornes: {
      a: { x: 0,   y: 60, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 122, y: 60, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    bomba_emicol_lac13: { w: 132, h: 124, bornes: {
      PMP: { x: 0,   y: 60, lab: 'PMP', dx: -4, dy: -16, anc: 'end' },
      COM: { x: 132, y: 60, lab: 'COM', dx: 12, dy: -10, anc: 'start' } } },
    atuador:     { w: 122, h: 110, bornes: {
      a: { x: 0,   y: 55, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 122, y: 55, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    atuador_lac13: { w: 126, h: 122, bornes: {
      BRK: { x: 0,   y: 40, lab: 'BRK', dx: -8, dy: -8, anc: 'end' },
      COM: { x: 126, y: 40, lab: 'COM', dx: 8,  dy: -8, anc: 'start' },
      IN1: { x: 0,   y: 74, lab: 'IN1', dx: -8, dy: 10, anc: 'end' } } },
    atuador_consul: { w: 162, h: 93, bornes: {
      a: { x: 132.3, y: 66.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      b: { x: 150.9, y: 66.6, lab: '', dx: 0, dy: 10, anc: 'middle' } } },
    pressostato: { w: 114, h: 116, bornes: {
      '11': { x: 0,   y: 58, lab: '11', dx: -14, dy: -12, anc: 'end' },
      '12': { x: 114, y: 32, lab: '12', dx: 14,  dy: -10, anc: 'start' },
      '13': { x: 114, y: 84, lab: '13', dx: 14,  dy: 18,  anc: 'start' } } },
    pressostato_emicol_lac13: { w: 130, h: 120, bornes: {
      TMR: { x: 0,   y: 58, lab: 'TMR', dx: 8,  dy: -16, anc: 'start' },
      PRS: { x: 130, y: 78, lab: 'PRS', dx: 10, dy: -8,  anc: 'start' } } },
    pressostato_cwh12: { w: 168, h: 150.5, bornes: {
      C:  { x: 41.3, y: 79.1, lab: '', dx: 0, dy: -10, anc: 'middle' },
      NF: { x: 58.8, y: 93.5, lab: '', dx: 0, dy: 10,  anc: 'middle' },
      NA: { x: 88.2, y: 92.1, lab: '', dx: 0, dy: 10,  anc: 'middle' } } },
    trava_tampa: { w: 108, h: 96, bornes: {
      a: { x: 0,   y: 48, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 108, y: 48, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    microswitch_tampa_cwh11: { w: 150, h: 90, bornes: {
      a: { x: 10.2, y: 61.1, lab: '', dx: 0, dy: -10, anc: 'middle' },
      b: { x: 45.6, y: 80.0, lab: '', dx: 0, dy: 10,  anc: 'middle' } } },
    trava_da072_lac13: { w: 152, h: 114, bornes: {
      ECO:   { x: 44,  y: 68,  lab: '', dx: 0, dy: -10, anc: 'middle' },
      COM:   { x: 53,  y: 76,  lab: '', dx: 0, dy: -10, anc: 'middle' },
      IN0:   { x: 63,  y: 84,  lab: '', dx: 0, dy: -10, anc: 'middle' },
      LID_1: { x: 101, y: 104, lab: '', dx: 0, dy: 12,  anc: 'middle' },
      LID_2: { x: 129, y: 98,  lab: '', dx: 0, dy: -10, anc: 'middle' } } },
    cap_lav:     { w: 108, h: 86, bornes: {
      a: { x: 0,   y: 43, lab: 'A', dx: -14, dy: -12, anc: 'end' },
      b: { x: 108, y: 43, lab: 'B', dx: 14,  dy: -12, anc: 'start' } } },
    capacitor_12uf_lac13: { w: 108, h: 132, bornes: {
      CAP_A: { x: 38.4, y: 16.2, lab: '', dx: -10, dy: -8, anc: 'end' },
      CAP_B: { x: 69.6, y: 16.2, lab: '', dx: 10,  dy: -8, anc: 'start' } } },
    motor_lav:   { w: 140, h: 146, bornes: {
      C:  { x: 70, y: 0,   lab: 'C',  dx: 14,  dy: -4,  anc: 'start' },
      H:  { x: 0,  y: 50,  lab: 'H',  dx: -14, dy: -10, anc: 'end' },
      AH: { x: 0,  y: 110, lab: 'AH', dx: -14, dy: 16,  anc: 'end' } } },
    motor_weg_lac13: { w: 158, h: 175, bornes: {
      CCW: { x: 0,   y: 108, lab: 'CCW', dx: -12, dy: -4, anc: 'end' },
      COM: { x: 0,   y: 134, lab: 'COM', dx: -12, dy: -2, anc: 'end' },
      CW:  { x: 0,   y: 160, lab: 'CW',  dx: -12, dy: 8,  anc: 'end' },
      GND: { x: 158, y: 142, lab: 'GND', dx: 12,  dy: 4,  anc: 'start' } } },
    placa_lav:   { w: 146, h: 230, bornes: {
      AC1: { x: 0,   y: 36,  lab: 'AC1', dx: -14, dy: -8,  anc: 'end' },
      AC2: { x: 0,   y: 92,  lab: 'AC2', dx: -14, dy: -8,  anc: 'end' },
      TMP: { x: 0,   y: 148, lab: 'TMP', dx: -14, dy: -8,  anc: 'end' },
      PRE: { x: 0,   y: 200, lab: 'PRE', dx: -14, dy: 14,  anc: 'end' },
      VAL: { x: 146, y: 28,  lab: 'VAL', dx: 14,  dy: -6,  anc: 'start' },
      BOM: { x: 146, y: 74,  lab: 'BOM', dx: 14,  dy: -6,  anc: 'start' },
      ATU: { x: 146, y: 120, lab: 'ATU', dx: 14,  dy: -6,  anc: 'start' },
      HOR: { x: 146, y: 166, lab: 'HOR', dx: 14,  dy: -6,  anc: 'start' },
      ANT: { x: 146, y: 208, lab: 'ANT', dx: 14,  dy: 14,  anc: 'start' } } },
    placa_cp3631575: { w: 310, h: 220, bornes: {
      AC2: { x: 31.7,  y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      AC1: { x: 46.5,  y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      CCW: { x: 61.3,  y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      CW:  { x: 76.1,  y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      BRK: { x: 90.8,  y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      PMP: { x: 144.2, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      CLD: { x: 154.3, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      SFT: { x: 164.4, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      ECO: { x: 174.5, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      IN0: { x: 184.6, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      IN1: { x: 194.7, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      LID: { x: 204.7, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      HT2: { x: 214.8, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      TMR: { x: 224.9, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      HT1: { x: 235.0, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      PRS: { x: 245.1, y: 12.3, lab: '', dx: 0, dy: -10, anc: 'middle' },
      CN3_5V:    { x: 168.7, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' },
      CN3_COM:   { x: 177.3, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' },
      CN3_DATA:  { x: 186.0, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' },
      CN3_CLK:   { x: 194.7, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' },
      CN3_SW:    { x: 203.3, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' },
      CN3_LATCH: { x: 212.0, y: 184.7, lab: '', dx: 0, dy: 12, anc: 'middle' } } },
    placa_interface_lac13: { w: 256, h: 147, bornes: {
      '+5V':  { x: 23.3, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' },
      'COM':  { x: 29.0, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' },
      'DATA': { x: 34.6, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' },
      'CLK':  { x: 40.3, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' },
      'SW':   { x: 45.9, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' },
      'LATCH':{ x: 51.6, y: 119.1, lab: '', dx: 0, dy: 10, anc: 'middle' } } },
    placa_cwh12: { w: 272, h: 224, bornes: {
      CN5_1: { x: 122.8, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_2: { x: 134.4, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_3: { x: 146.0, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_4: { x: 157.6, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_1: { x: 173.6, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_2: { x: 184.8, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_3: { x: 196.0, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN7_1: { x: 209.2, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN7_2: { x: 218.0, y: 169.6, lab: '', dx: 0, dy: 10, anc: 'middle' } } },
    placa_cwh11: { w: 200, h: 238, bornes: {
      CN5_1: { x: 56.0,  y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_2: { x: 70.5,  y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_3: { x: 85.0,  y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN5_4: { x: 99.5,  y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_1: { x: 119.5, y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_2: { x: 133.5, y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN6_3: { x: 147.5, y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN7_1: { x: 164.0, y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' },
      CN7_2: { x: 175.0, y: 171.0, lab: '', dx: 0, dy: 10, anc: 'middle' } } },
    placa_bwl11: { w: 264, h: 144, bornes: {
      VA2:   { x: 260.0, y: 21.6,  lab: '', dx: 10, dy: 0, anc: 'start' },
      TAM:   { x: 260.0, y: 36.0,  lab: '', dx: 10, dy: 0, anc: 'start' },
      MTH:   { x: 260.0, y: 50.4,  lab: '', dx: 10, dy: 0, anc: 'start' },
      MAH:   { x: 260.0, y: 64.8,  lab: '', dx: 10, dy: 0, anc: 'start' },
      BOM:   { x: 260.0, y: 79.2,  lab: '', dx: 10, dy: 0, anc: 'start' },
      VA1:   { x: 260.0, y: 93.6,  lab: '', dx: 10, dy: 0, anc: 'start' },
      AC1:   { x: 260.0, y: 108.0, lab: '', dx: 10, dy: 0, anc: 'start' },
      AC2:   { x: 260.0, y: 122.4, lab: '', dx: 10, dy: 0, anc: 'start' },
      CN2_1: { x: 79.2,  y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_2: { x: 86.4,  y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_3: { x: 93.6,  y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_4: { x: 100.8, y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_5: { x: 108.0, y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_6: { x: 115.2, y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_7: { x: 122.4, y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_8: { x: 129.6, y: 7.2,   lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_1: { x: 7.2,   y: 26.4,  lab: '', dx: -10, dy: 0, anc: 'end' },
      CN3_2: { x: 7.2,   y: 34.8,  lab: '', dx: -10, dy: 0, anc: 'end' } } },
    placa_interface_bwl11: { w: 374, h: 110, bornes: {
      CN3_1:  { x: 192.5, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_2:  { x: 199.1, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_3:  { x: 205.7, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_4:  { x: 212.3, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_5:  { x: 218.9, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_6:  { x: 225.5, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_7:  { x: 232.1, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN3_8:  { x: 238.7, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_C:  { x: 281.6, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_NF: { x: 292.6, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' },
      CN2_NA: { x: 303.6, y: 9.4, lab: '', dx: 0, dy: -8, anc: 'middle' } } },
    pontalete_enel: { w: 154, h: 189, bornes: {
      F_in:  { x: 24,  y: 88,  lab: 'F', dx: -10, dy: -6, anc: 'end' },
      N_in:  { x: 24,  y: 98,  lab: 'N', dx: -10, dy: 10, anc: 'end' },
      F_out: { x: 76,  y: 181, lab: 'F', dx: -10, dy: 12, anc: 'end' },
      N_out: { x: 84,  y: 181, lab: 'N', dx: 10,  dy: 12, anc: 'start' } } },
    medidor_enel: { w: 320, h: 250, bornes: {
      L_in:   { x: 14.5,  y: 32,  lab: '', dx: -10, dy: -6, anc: 'end' },
      N_in:   { x: 19.0,  y: 32,  lab: '', dx: 10,  dy: -6, anc: 'start' },
      PE:     { x: 196.5, y: 226, lab: '', dx: 0,   dy: 12, anc: 'middle' },
      PE_out: { x: 283.5, y: 233, lab: '', dx: -10, dy: 12, anc: 'end' },
      N_out:  { x: 287.0, y: 233, lab: '', dx: 0,   dy: 14, anc: 'middle' },
      L_out:  { x: 291.0, y: 233, lab: '', dx: 10,  dy: 12, anc: 'start' } } },
    haste_terra: { w: 126, h: 140, bornes: {
      PE:    { x: 63,  y: 54,  lab: 'PE', dx: 12, dy: -8, anc: 'start' } } },
    conector_cn1_lac13: { w: 112, h: 186, bornes: {
      G_AC2: { x: 0,   y: 38,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_AC1: { x: 0,   y: 66,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_CCW: { x: 0,   y: 94,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_CW:  { x: 0,   y: 122, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_BRK: { x: 0,   y: 150, lab: '', dx: 0, dy: 0, anc: 'end' },
      C_AC2: { x: 112, y: 38,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_AC1: { x: 112, y: 66,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_CCW: { x: 112, y: 94,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_CW:  { x: 112, y: 122, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_BRK: { x: 112, y: 150, lab: '', dx: 0, dy: 0, anc: 'start' } } },
    conector_cn2_lac13: { w: 112, h: 336, bornes: {
      G_PMP: { x: 0,   y: 36,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_CLD: { x: 0,   y: 62,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_SFT: { x: 0,   y: 88,  lab: '', dx: 0, dy: 0, anc: 'end' },
      G_ECO: { x: 0,   y: 114, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_IN0: { x: 0,   y: 140, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_IN1: { x: 0,   y: 166, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_LID: { x: 0,   y: 192, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_HT2: { x: 0,   y: 218, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_TMR: { x: 0,   y: 244, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_HT1: { x: 0,   y: 270, lab: '', dx: 0, dy: 0, anc: 'end' },
      G_PRS: { x: 0,   y: 296, lab: '', dx: 0, dy: 0, anc: 'end' },
      C_PMP: { x: 112, y: 36,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_CLD: { x: 112, y: 62,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_SFT: { x: 112, y: 88,  lab: '', dx: 0, dy: 0, anc: 'start' },
      C_ECO: { x: 112, y: 114, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_IN0: { x: 112, y: 140, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_IN1: { x: 112, y: 166, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_LID: { x: 112, y: 192, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_HT2: { x: 112, y: 218, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_TMR: { x: 112, y: 244, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_HT1: { x: 112, y: 270, lab: '', dx: 0, dy: 0, anc: 'start' },
      C_PRS: { x: 112, y: 296, lab: '', dx: 0, dy: 0, anc: 'start' } } }
  };

  var CORES = [
    { id: 'fase',    nome: 'Fase',    longo: 'Fase • vermelho',    hex: '#ef4444' },
    { id: 'fase2',   nome: 'Preto',   longo: 'Fase/− • preto',     hex: '#374151' },
    { id: 'neutro',  nome: 'Neutro',  longo: 'Neutro • azul-claro', hex: '#38bdf8' },
    { id: 'retorno', nome: 'Retorno', longo: 'Retorno • amarelo',  hex: '#facc15' },
    { id: 'terra',   nome: 'Terra',   longo: 'Terra • verde',      hex: '#22c55e' }
  ];
  var CORES_EXTRA = {
    azul:     { id: 'azul',     nome: 'Azul',     longo: 'Azul',     hex: '#38bdf8' },
    marrom:   { id: 'marrom',   nome: 'Marrom',   longo: 'Marrom',   hex: '#b45309' },
    vermelho: { id: 'vermelho', nome: 'Vermelho', longo: 'Vermelho', hex: '#ef4444' },
    amarelo:  { id: 'amarelo',  nome: 'Amarelo',  longo: 'Amarelo',  hex: '#facc15' },
    rosa:     { id: 'rosa',     nome: 'Rosa',     longo: 'Rosa',     hex: '#f472b6' },
    lilas:    { id: 'lilas',    nome: 'Lilás',    longo: 'Lilás',    hex: '#c084fc' },
    branco:   { id: 'branco',   nome: 'Branco',   longo: 'Branco',   hex: '#f8fafc' },
    laranja:  { id: 'laranja',  nome: 'Laranja',  longo: 'Laranja',  hex: '#f97316' },
    cinza:    { id: 'cinza',    nome: 'Cinza',    longo: 'Cinza',    hex: '#94a3b8' },
    preto:    { id: 'preto',    nome: 'Preto',    longo: 'Preto',    hex: '#374151' }
  };
  function corPorId(id) {
    for (var i = 0; i < CORES.length; i++) if (CORES[i].id === id) return CORES[i];
    if (CORES_EXTRA[id]) return CORES_EXTRA[id];
    return CORES[0];
  }

  var VALORES_R = [10, 22, 47, 100, 220, 330, 470, 680, 1000, 2200, 4700, 10000, 22000, 47000, 100000];
  var COR_DIGITO = ['#111111', '#7c2d12', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#9ca3af', '#f8fafc'];
  function faixasResistor(v) {
    var exp = Math.floor(Math.log(v) / Math.LN10) - 1, mant = Math.round(v / Math.pow(10, exp));
    if (mant >= 100) { mant = Math.round(mant / 10); exp++; }
    return [COR_DIGITO[Math.floor(mant / 10)], COR_DIGITO[mant % 10], COR_DIGITO[clamp(exp, 0, 9)]];
  }
  function fmtR(v) { return v >= 1000 ? (v / 1000) + ' kΩ' : v + ' Ω'; }
  var NIVEL_CHUV = ['DESLIGADO', 'MORNO 2200W', 'QUENTE 4000W', 'INVERNO 5500W'];

  /* ------------------------------- práticas -------------------------------- */
  var PRATICAS = [
    { id: 'interruptor', icone: '💡', titulo: 'Instalar Interruptor Simples',
      resumo: 'Disjuntor → interruptor → lâmpada em 220 V. Fase no interruptor e Neutro direto na rosca.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'disj', tipo: 'disjuntor', x: 230, y: 110, props: { In: 10 } },
        { id: 'sw', tipo: 'interruptor', x: 410, y: 125 },
        { id: 'lamp', tipo: 'lampada', x: 590, y: 75, props: { vnom: 220, P: 60 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in',  cor: 'fase',    txt: 'Fase: Rede F → Disjuntor (ENT cima)',
          pontos: [{ x: 195, y: 255 }, { x: 195, y: 70 }, { x: 276, y: 70 }] },
        { a: 'disj.out', b: 'sw.a',     cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ baixo) → Interruptor (Borne 1 Fase)',
          pontos: [{ x: 276, y: 275 }, { x: 372, y: 275 }, { x: 372, y: 157 }] },
        { a: 'sw.b',     b: 'lamp.c',   cor: 'retorno', txt: 'Retorno: Interruptor (Borne 2 Retorno) → Lâmpada (centro)',
          pontos: [{ x: 392, y: 182 }, { x: 392, y: 266 }, { x: 525, y: 266 }, { x: 525, y: 170 }] },
        { a: 'lamp.r',   b: 'fonte.N',  cor: 'neutro',  txt: 'Neutro: Lâmpada (rosca) → Rede N',
          pontos: [{ x: 730, y: 170 }, { x: 730, y: 300 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR.', '2) OK no disjuntor e no interruptor: lâmpada 220 V acende.',
               '3) 📟 Medir em VAC na lâmpada: ~220 V.', '4) Teste 🖊 Fase: acende no centro, apaga na rosca.',
               '5) Use 🔧 Ajustar na lâmpada para 127 V e veja ela queimar na rede 220 V!'],
      dica: 'Regra de ouro: interruptor sempre corta a FASE; neutro vai direto à rosca do soquete.' },

    { id: 'interruptor_duplo', icone: '🎛️', titulo: 'Interruptor Duplo (2 Lâmpadas)',
      resumo: 'Comande 2 lâmpadas independentes com 1 Fase comum e 2 Retornos (R1 e R2).',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 225 },
        { id: 'disj', tipo: 'disjuntor', x: 195, y: 120, props: { In: 10 } },
        { id: 'swd', tipo: 'interruptor_duplo', x: 380, y: 140 },
        { id: 'lamp1', tipo: 'lampada', x: 585, y: 35, props: { vnom: 220, P: 60 } },
        { id: 'lamp2', tipo: 'lampada', x: 585, y: 235, props: { vnom: 220, P: 60 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in',  cor: 'fase',    txt: 'Fase: Rede F → Disjuntor (ENT cima)',
          pontos: [{ x: 170, y: 265 }, { x: 170, y: 80 }, { x: 241, y: 80 }] },
        { a: 'disj.out', b: 'swd.fase', cor: 'fase',    txt: 'Fase Comum: Disjuntor (SAÍ) → Interruptor Duplo (Fase)',
          pontos: [{ x: 241, y: 285 }, { x: 335, y: 285 }, { x: 335, y: 199 }] },
        { a: 'swd.r1',   b: 'lamp1.c',  cor: 'retorno', txt: 'Retorno 1: Tecla Superior (R1) → Lâmpada 1 (centro)',
          pontos: [{ x: 355, y: 184 }, { x: 355, y: 90 }, { x: 530, y: 90 }, { x: 530, y: 130 }] },
        { a: 'swd.r2',   b: 'lamp2.c',  cor: 'retorno', txt: 'Retorno 2: Tecla Inferior (R2) → Lâmpada 2 (centro)',
          pontos: [{ x: 355, y: 215 }, { x: 355, y: 330 }] },
        { a: 'lamp1.r',  b: 'lamp2.r',  cor: 'neutro',  txt: 'Neutro: Lâmpada 1 (rosca) → Lâmpada 2 (rosca)',
          pontos: [{ x: 725, y: 130 }, { x: 725, y: 330 }] },
        { a: 'lamp2.r',  b: 'fonte.N',  cor: 'neutro',  txt: 'Neutro: Lâmpada 2 (rosca) → Rede N',
          pontos: [{ x: 725, y: 330 }, { x: 725, y: 425 }, { x: 165, y: 425 }, { x: 165, y: 310 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e ligue o Disjuntor.', '2) Clique na Tecla Superior (R1): Lâmpada 1 acende.',
               '3) Clique na Tecla Inferior (R2): Lâmpada 2 acende independente.', '4) Meça 220 V em cada lâmpada com o Multímetro.'],
      dica: 'A Fase entra no borne central (Comum) e cada tecla envia um Retorno independente (R1 / R2) para sua lâmpada.' },

    { id: 'threeway', icone: '🔁', titulo: 'Interruptor Paralelo (Three-Way)',
      resumo: 'Comande a mesma lâmpada 220 V de 2 pontos usando 2 paralelos (3 bornes) e 2 fios alternativos.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 230 },
        { id: 'disj', tipo: 'disjuntor', x: 190, y: 70, props: { In: 10 } },
        { id: 'sw1', tipo: 'threeway', x: 340, y: 74 },
        { id: 'sw2', tipo: 'threeway', x: 510, y: 74 },
        { id: 'lamp', tipo: 'lampada', x: 660, y: 260, props: { vnom: 220, P: 60 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    txt: 'Fase: Rede F → Disjuntor (ENT cima)',
          pontos: [{ x: 170, y: 270 }, { x: 170, y: 35 }, { x: 236, y: 35 }] },
        { a: 'disj.out', b: 'sw1.c',   cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ baixo) → Paralelo 1 (C - Comum)',
          pontos: [{ x: 236, y: 235 }, { x: 315, y: 235 }, { x: 315, y: 130 }] },
        { a: 'sw1.a',    b: 'sw2.a',   cor: 'retorno', txt: 'Retorno Paralelo 1: Paralelo 1 (A) → Paralelo 2 (A)',
          pontos: [{ x: 335, y: 115 }, { x: 335, y: 42 }, { x: 485, y: 42 }, { x: 485, y: 115 }] },
        { a: 'sw1.b',    b: 'sw2.b',   cor: 'retorno', txt: 'Retorno Paralelo 2: Paralelo 1 (B) → Paralelo 2 (B)',
          pontos: [{ x: 335, y: 146 }, { x: 335, y: 230 }, { x: 485, y: 230 }, { x: 485, y: 146 }] },
        { a: 'sw2.c',    b: 'lamp.c',  cor: 'retorno', txt: 'Retorno Lâmpada: Paralelo 2 (C - Comum) → Lâmpada (centro)',
          pontos: [{ x: 505, y: 130 }, { x: 505, y: 355 }] },
        { a: 'lamp.r',   b: 'fonte.N', cor: 'neutro',  txt: 'Neutro: Lâmpada (rosca) → Rede N',
          pontos: [{ x: 780, y: 355 }, { x: 780, y: 460 }, { x: 170, y: 460 }, { x: 170, y: 315 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR e ligar o Disjuntor.', '2) OK no Paralelo 1: acende ou apaga a lâmpada.',
               '3) OK no Paralelo 2: acende ou apaga pelo outro lado!', '4) Teste 🖊 Fase nos 2 fios alternativos conforme muda a tecla.'],
      dica: 'Paralelo (3 bornes): Fase no centro do 1º, Retorno no centro do 2º e 2 alternativos nas laterais!' },

    { id: 'fourway', icone: '🔀', titulo: 'Intermediário (Four-Way)',
      resumo: 'Comande a mesma lâmpada 220 V de 3 pontos com 1 intermediário (4 bornes) entre 2 paralelos.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 230 },
        { id: 'sw1', tipo: 'threeway', x: 200, y: 80 },
        { id: 'fw', tipo: 'fourway', x: 370, y: 80 },
        { id: 'sw2', tipo: 'threeway', x: 560, y: 80 },
        { id: 'lamp', tipo: 'lampada', x: 430, y: 340, props: { vnom: 220, P: 60 } }
      ],
      fios: [
        { a: 'fonte.F', b: 'sw1.c',  cor: 'fase',    txt: 'Fase: Rede F → Paralelo 1 (C)',
          pontos: [{ x: 175, y: 270 }, { x: 175, y: 136 }] },
        { a: 'sw1.a',   b: 'fw.a1',  cor: 'retorno', txt: 'Alt. 1: Paralelo 1 (A) → Interm. (1)',
          pontos: [{ x: 198, y: 121 }, { x: 198, y: 42 }, { x: 350, y: 42 }, { x: 350, y: 123 }] },
        { a: 'sw1.b',   b: 'fw.b1',  cor: 'retorno', txt: 'Alt. 2: Paralelo 1 (B) → Interm. (2)',
          pontos: [{ x: 198, y: 152 }, { x: 198, y: 228 }, { x: 350, y: 228 }, { x: 350, y: 148 }] },
        { a: 'fw.a2',   b: 'sw2.a',  cor: 'retorno', txt: 'Alt. 3: Interm. (3) → Paralelo 2 (A)',
          pontos: [{ x: 525, y: 123 }, { x: 525, y: 121 }] },
        { a: 'fw.b2',   b: 'sw2.b',  cor: 'retorno', txt: 'Alt. 4: Interm. (4) → Paralelo 2 (B)',
          pontos: [{ x: 525, y: 148 }, { x: 525, y: 152 }] },
        { a: 'sw2.c',   b: 'lamp.c', cor: 'retorno', txt: 'Retorno: Paralelo 2 (C) → Lâmpada (centro)',
          pontos: [{ x: 540, y: 136 }, { x: 540, y: 270 }, { x: 390, y: 270 }, { x: 390, y: 435 }] },
        { a: 'lamp.r',  b: 'fonte.N', cor: 'neutro', txt: 'Neutro: Lâmpada (rosca) → Rede N',
          pontos: [{ x: 560, y: 435 }, { x: 560, y: 510 }, { x: 175, y: 510 }, { x: 175, y: 315 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR.', '2) Aperte OK no Paralelo 1, no Intermediário ou no Paralelo 2.',
               '3) Qualquer dos 3 pontos acende ou apaga a lâmpada!', '4) Repare o símbolo reto (═) e cruzado (✕) no Four-Way.'],
      dica: 'O intermediário (4 bornes) entra SEMPRE no meio entre dois paralelos!' },

    { id: 'tomada', icone: '🔌', titulo: 'Instalar Tomada NBR 14136',
      resumo: 'Disjuntor 20 A + Tomada 2P+T polarizada em 220 V: Neutro à esquerda, Terra no centro, Fase à direita.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 200 },
        { id: 'disj', tipo: 'disjuntor', x: 250, y: 110, props: { In: 20 } },
        { id: 'tom', tipo: 'tomada', x: 500, y: 160, props: { In: 20 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',   txt: 'Fase: Rede F → Disjuntor 20 A (ENT cima)',
          pontos: [{ x: 200, y: 240 }, { x: 200, y: 70 }, { x: 296, y: 70 }] },
        { a: 'disj.out', b: 'tom.F',   cor: 'fase',   txt: 'Fase: Disjuntor (SAÍ baixo) → Tomada (Borne Fase)',
          pontos: [{ x: 296, y: 268 }, { x: 430, y: 268 }, { x: 430, y: 203 }] },
        { a: 'fonte.N',  b: 'tom.N',   cor: 'neutro', txt: 'Neutro: Rede N → Tomada (Borne Neutro)',
          pontos: [{ x: 475, y: 285 }, { x: 475, y: 234 }] },
        { a: 'fonte.T',  b: 'tom.T',   cor: 'terra',  txt: 'Terra: Rede T → Tomada (Borne Terra PE)',
          pontos: [{ x: 455, y: 326 }, { x: 455, y: 218 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR e ligar o Disjuntor 20 A.', '2) 📟 Medir em VAC: F–N (~220 V), F–T (~220 V) e N–T (~0 V).',
               '3) Selecione 🖊 Fase: confirme FASE à direita (F) e 0 V em N e T!', '4) Aperte OK na tomada para plugar Furadeira 600 W ou Secador 1800 W!'],
      dica: 'NBR 14136 de frente com o Terra embaixo: Neutro à ESQUERDA, Terra no CENTRO, Fase à DIREITA!' },

    { id: 'qdc', icone: '🛡️', titulo: 'QDC: Geral + DPS + DR 30 mA + Chuveiro',
      resumo: 'Quadro completo em 220 V: Geral → DPS → DR 30 mA → Disjuntor 32 A → Chuveiro 5.500 W (25 A).',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 15, y: 210 },
        { id: 'dps', tipo: 'dps', x: 185, y: 395, props: { vnom: 275 } },
        { id: 'dr', tipo: 'dr', x: 210, y: 75, props: { In: 40 } },
        { id: 'disj', tipo: 'disjuntor', x: 395, y: 75, props: { In: 32 } },
        { id: 'barT', tipo: 'barramento', x: 340, y: 535, props: { papel: 'terra' } },
        { id: 'chuv', tipo: 'chuveiro', x: 615, y: 280, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'dr.f1',   cor: 'fase',   bitola: 4, txt: 'Fase: Rede F → DR (F1 cima)',
          pontos: [{ x: 175, y: 250 }, { x: 175, y: 35 }, { x: 244, y: 35 }] },
        { a: 'fonte.N',  b: 'dr.n1',   cor: 'neutro', bitola: 4, txt: 'Neutro: Rede N → DR (N1 cima)',
          pontos: [{ x: 192, y: 295 }, { x: 192, y: 20 }, { x: 296, y: 20 }] },
        { a: 'fonte.F',  b: 'dps.in',  cor: 'fase',   bitola: 4, txt: 'DPS: Fase entrada → DPS (L cima)',
          pontos: [{ x: 175, y: 250 }, { x: 175, y: 365 }, { x: 228, y: 365 }] },
        { a: 'fonte.T',  b: 'barT.p1', cor: 'terra',  bitola: 4, txt: 'Terra: Rede T → Barramento PE',
          pontos: [{ x: 160, y: 336 }, { x: 160, y: 558 }] },
        { a: 'dps.pe',   b: 'barT.p2', cor: 'terra',  bitola: 4, txt: 'Terra DPS: DPS (PE baixo) → Barramento PE',
          pontos: [{ x: 228, y: 535 }, { x: 395, y: 535 }] },
        { a: 'dr.f2',    b: 'disj.in', cor: 'fase',   bitola: 4, txt: 'Saída DR: DR (F2 baixo) → Disjuntor 32 A (ENT cima)',
          pontos: [{ x: 244, y: 245 }, { x: 360, y: 245 }, { x: 360, y: 35 }, { x: 441, y: 35 }] },
        { a: 'disj.out', b: 'chuv.f1', cor: 'fase',   bitola: 4, txt: 'Chuveiro F: Disjuntor 32 A (SAÍ baixo) → Chuveiro (F)',
          pontos: [{ x: 441, y: 232 }, { x: 641, y: 232 }] },
        { a: 'dr.n2',    b: 'chuv.f2', cor: 'neutro', bitola: 4, txt: 'Chuveiro N: DR (N2 baixo) → Chuveiro (N)',
          pontos: [{ x: 296, y: 262 }, { x: 678, y: 262 }] },
        { a: 'barT.p4',  b: 'chuv.pe', cor: 'terra',  bitola: 4, txt: 'Chuveiro PE: Barramento PE → Chuveiro (PE)',
          pontos: [{ x: 765, y: 558 }, { x: 765, y: 232 }, { x: 715, y: 232 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR, ligar DR 30 mA e Disjuntor 32 A.', '2) OK no Chuveiro até INVERNO (5500 W).',
               '3) Escolha 🧲 A (Alicate) e clique no fio do chuveiro: ~25 A!',
               '4) Aperte ⚡ Simular Fuga no topo: o DR 30 mA desarma na hora!',
               '5) Clique no DPS para simular raio (janela fica vermelha!).'],
      dica: 'Ordem no QDC: Entrada → DPS (ao PE) → DR 30 mA → Disjuntor 32 A → Chuveiro! Terra NUNCA passa pelo DR.' },

    { id: 'bomba', icone: '💧', titulo: 'Motor Bomba + Chaves Boia',
      resumo: 'Automação completa em 220 V: Cisterna + Caixa Superior em série protegendo contra trabalho a seco.',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 18, y: 220 },
        { id: 'disj', tipo: 'disjuntor', x: 195, y: 75, props: { In: 16 } },
        { id: 'bCis', tipo: 'boia', x: 350, y: 380, props: { papel: 'cisterna' } },
        { id: 'bCxa', tipo: 'boia', x: 350, y: 70, props: { papel: 'caixa' } },
        { id: 'mot', tipo: 'motor', x: 600, y: 230, props: { vnom: 220, P: 750 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    bitola: 2.5, txt: 'Fase: Rede F → Disjuntor 16 A (ENT cima)',
          pontos: [{ x: 170, y: 260 }, { x: 170, y: 38 }, { x: 241, y: 38 }] },
        { a: 'disj.out', b: 'bCis.a',  cor: 'fase',    bitola: 2.5, txt: 'Série 1: Disjuntor (SAÍ) → Boia Cisterna (PRETO)',
          pontos: [{ x: 241, y: 404 }] },
        { a: 'bCis.b',   b: 'bCxa.a',  cor: 'retorno', bitola: 2.5, txt: 'Série 2: Boia Cisterna (AZUL) → Boia Caixa (PRETO)',
          pontos: [{ x: 288, y: 430 }, { x: 288, y: 94 }] },
        { a: 'bCxa.b',   b: 'mot.l1',  cor: 'retorno', bitola: 2.5, txt: 'Saída: Boia Caixa (MARROM) → Motor (L1)',
          pontos: [{ x: 318, y: 120 }, { x: 318, y: 205 }, { x: 626, y: 205 }] },
        { a: 'mot.l2',   b: 'fonte.N', cor: 'neutro',  bitola: 2.5, txt: 'Neutro: Motor (L2) → Rede N',
          pontos: [{ x: 664, y: 195 }, { x: 560, y: 195 }, { x: 560, y: 305 }] },
        { a: 'fonte.T',  b: 'mot.pe',  cor: 'terra',   bitola: 2.5, txt: 'Terra: Rede T → Motor (PE)',
          pontos: [{ x: 170, y: 346 }, { x: 170, y: 545 }, { x: 755, y: 545 }, { x: 755, y: 180 }, { x: 702, y: 180 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR e ligar Disjuntor 16 A: motor gira (~3,4 A)!',
               '2) OK na Boia Caixa (enche): bomba PARA sozinha.', '3) Esvazie a Caixa e seque a Cisterna: proteção a seco!',
               '4) Ligue 👁 Raio-X para ver a corrente e potência (W) ao vivo.', '5) Aperte 🐞 Defeito para testar capacitor aberto (motor ronca!).'],
      dica: 'Duas boias em SÉRIE: a bomba só liga se houver água na cisterna E falta na caixa superior!' },

    { id: 'campainha', icone: '🔔', titulo: 'Campainha Com Pulsador',
      resumo: 'Interruptor pulsador (tecla com mola) acionando campainha residencial em 220 V.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'disj', tipo: 'disjuntor', x: 220, y: 110, props: { In: 10 } },
        { id: 'pu', tipo: 'pulsador', x: 395, y: 125 },
        { id: 'cp', tipo: 'campainha', x: 580, y: 100, props: { vnom: 220, P: 15 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    txt: 'Fase: Rede F → Disjuntor (ENT cima)',
          pontos: [{ x: 190, y: 255 }, { x: 190, y: 70 }, { x: 266, y: 70 }] },
        { a: 'disj.out', b: 'pu.a',    cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ baixo) → Pulsador (A)',
          pontos: [{ x: 266, y: 275 }, { x: 355, y: 275 }, { x: 355, y: 170 }] },
        { a: 'pu.b',     b: 'cp.a',    cor: 'retorno', txt: 'Retorno: Pulsador (B) → Campainha (A)' },
        { a: 'cp.b',     b: 'fonte.N', cor: 'neutro',  txt: 'Neutro: Campainha (B) → Rede N',
          pontos: [{ x: 720, y: 172 }, { x: 720, y: 300 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR e ligar o Disjuntor 10 A.', '2) Aperte OK no Pulsador: a campainha toca e a mola desliga sozinha!',
               '3) Ligue 👁 Raio-X para ver a corrente pulsar no circuito.'],
      dica: 'O pulsador tem mola interna que retorna ao repouso assim que você solta o dedo!' },

    { id: 'ohm', icone: '🔋', titulo: 'Lei de Ohm',
      resumo: 'Fonte DC de 12 V e um resistor. Meça V e R e confirme I = V ÷ R.',
      rede: 'DC', vdc: 12, mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'r1', tipo: 'resistor', x: 400, y: 245, props: { valor: 220 } }
      ],
      fios: [
        { a: 'fonte.F', b: 'r1.a',    cor: 'fase',  txt: '+ (vermelho): Fonte + → Resistor A',
          pontos: [{ x: 260, y: 255 }, { x: 260, y: 267 }] },
        { a: 'r1.b',    b: 'fonte.N', cor: 'fase2', txt: '− (preto): Resistor B → Fonte −',
          pontos: [{ x: 560, y: 267 }, { x: 560, y: 340 }, { x: 220, y: 340 }, { x: 220, y: 300 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR a fonte DC.', '2) 📟 VDC nas pontas do resistor: ~12 V.', '3) Desligue e meça Ω no resistor: ~220 Ω.',
               '4) Conta: I = V ÷ R ≈ 54,5 mA (confira no painel).', '5) OK no resistor troca o valor: veja I mudar!'],
      dica: 'Lei de Ohm: V = R × I. Dobrar a resistência corta a corrente pela metade.' },

    { id: 'serieparalelo', icone: '⚡', titulo: 'Série vs. Paralelo',
      resumo: 'Dois circuitos na mesma fonte: R1+R2 em série e R3∥R4 em paralelo. Compare V e Ω.',
      rede: 'DC', vdc: 12, mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'r1', tipo: 'resistor', x: 250, y: 60,  props: { valor: 100 } },
        { id: 'r2', tipo: 'resistor', x: 470, y: 60,  props: { valor: 220 } },
        { id: 'r3', tipo: 'resistor', x: 330, y: 390, props: { valor: 330 } },
        { id: 'r4', tipo: 'resistor', x: 330, y: 500, props: { valor: 330 } }
      ],
      fios: [
        { a: 'fonte.F', b: 'r1.a',    cor: 'fase',  txt: 'Série: Fonte + → R1 (A)',
          pontos: [{ x: 200, y: 255 }, { x: 200, y: 82 }] },
        { a: 'r1.b',    b: 'r2.a',    cor: 'fase',  txt: 'Série: R1 (B) → R2 (A)' },
        { a: 'r2.b',    b: 'fonte.N', cor: 'fase2', txt: 'Série: R2 (B) → Fonte −',
          pontos: [{ x: 650, y: 82 }, { x: 650, y: 300 }] },
        { a: 'fonte.F', b: 'r3.a',    cor: 'fase',  txt: 'Paralelo: Fonte + → R3 (A)',
          pontos: [{ x: 220, y: 255 }, { x: 220, y: 412 }] },
        { a: 'r3.a',    b: 'r4.a',    cor: 'fase',  txt: 'Paralelo: R3 (A) → R4 (A)',
          pontos: [{ x: 280, y: 412 }, { x: 280, y: 522 }] },
        { a: 'r3.b',    b: 'fonte.N', cor: 'fase2', txt: 'Paralelo: R3 (B) → Fonte −',
          pontos: [{ x: 540, y: 412 }, { x: 540, y: 300 }] },
        { a: 'r4.b',    b: 'r3.b',    cor: 'fase2', txt: 'Paralelo: R4 (B) → R3 (B)',
          pontos: [{ x: 500, y: 522 }, { x: 500, y: 412 }] }
      ],
      passos: ['1) ⚡ ENERGIZAR. 📟 VDC em R1 e R2: a tensão se DIVIDE (série).',
               '2) VDC em R3 e R4: 12 V nos dois (paralelo).', '3) Desligue e meça Ω: os 2 ramos juntos dão 320∥165 ≈ 109 Ω.',
               '4) Apague 1 fio da fonte para medir isolado: série = 320 Ω; paralelo = 165 Ω.', '5) Compare a corrente total no painel.'],
      dica: 'Série: resistências SOMAM. Paralelo com valores iguais: a resistência cai pela metade.' },

    { id: 'padrao_enel_ce', icone: '🏠', titulo: 'Padrão Enel CE + QDC (Geral, DPS, DR + 2 DJs)',
      resumo: 'Norma ONC/CNC-OMBR-MAT-18-0124-EDCE + NBR 5410: Pontalete (20 cm acima da roldana) + Caixa TAF Enel CE (40 A • 6 mm²) + Haste 1,50 m alimentando um QDC completo com Disjuntor Geral 40 A, DPS 275 V, DR 30 mA, 2 Disjuntores (10 A e 20 A) e Barramentos N/PE!',
      rede: '220', mostrarCorrente: true, vbW: 1340, ampliarAuto: true,
      comps: [
        { id: 'fonte',  tipo: 'fonte',          x: 16,    y: 36 },
        { id: 'pont',   tipo: 'pontalete_enel', x: 194,   y: 20 },
        { id: 'med',    tipo: 'medidor_enel',   x: 400,   y: 56 },
        { id: 'haste',  tipo: 'haste_terra',    x: 533.5, y: 432 },
        { id: 'dj_ger', tipo: 'disjuntor',      x: 774,   y: 74,  props: { In: 40 } },
        { id: 'dps',    tipo: 'dps',            x: 896,   y: 82,  props: { vnom: 275 } },
        { id: 'dr',     tipo: 'dr',             x: 1012,  y: 68,  props: { In: 40 } },
        { id: 'dj_c1',  tipo: 'disjuntor',      x: 844,   y: 312, props: { In: 10 } },
        { id: 'dj_c2',  tipo: 'disjuntor',      x: 988,   y: 312, props: { In: 20 } },
        { id: 'bn_qdc', tipo: 'barramento',     x: 1164,  y: 336, props: { papel: 'neutro' } },
        { id: 'bt_qdc', tipo: 'barramento',     x: 1164,  y: 486, props: { papel: 'terra' } }
      ],
      fios: [
        // Padrão de Entrada Enel CE (Rede → Roldana → Curva 180° → Caixa TAF → Haste 1,50 m)
        { a: 'fonte.F',    b: 'pont.F_in',  cor: 'fase',   bitola: 6, txt: 'Ramal de Ligação (Ancorado na Roldana): Poste Enel F → Roldana (F)',
          pontos: [{ x: 176, y: 76 }, { x: 176, y: 108 }] },
        { a: 'fonte.N',    b: 'pont.N_in',  cor: 'neutro', bitola: 6, txt: 'Ramal de Ligação (Ancorado na Roldana): Poste Enel N → Roldana (N)',
          pontos: [{ x: 168, y: 121 }, { x: 168, y: 118 }] },
        { a: 'pont.F_out', b: 'med.L_in',   cor: 'fase',   bitola: 6, txt: 'Ramal de Entrada 6 mm² (PVC 20 mm): Pontalete → Curva 90° Esq. Caixa TAF (F)',
          pontos: [{ x: 270, y: 244 }, { x: 368, y: 244 }, { x: 368, y: 44 }, { x: 414.5, y: 44 }] },
        { a: 'pont.N_out', b: 'med.N_in',   cor: 'neutro', bitola: 6, txt: 'Ramal de Entrada 6 mm² (PVC 20 mm): Pontalete → Curva 90° Esq. Caixa TAF (N)',
          pontos: [{ x: 278, y: 230 }, { x: 380, y: 230 }, { x: 380, y: 58 }, { x: 419.0, y: 58 }] },
        { a: 'med.PE',     b: 'haste.PE',   cor: 'terra',  bitola: 6, txt: 'Aterramento Padrão Enel CE (6 mm²): Borne Terra Caixa TAF → Haste 1,50 m' },

        // Alimentador Caixa TAF (Curva 90° Dir. F + N + T 6 mm²) → QDC Residencial
        { a: 'med.L_out',  b: 'dj_ger.in',  cor: 'fase',   bitola: 6, txt: 'Alimentador Fase 6 mm²: Caixa TAF (pós-DJ 40 A) → Disjuntor Geral QDC (40 A)',
          pontos: [{ x: 691, y: 318 }, { x: 744, y: 318 }, { x: 744, y: 36 }, { x: 820, y: 36 }] },
        { a: 'med.N_out',  b: 'dr.n1',      cor: 'neutro', bitola: 6, txt: 'Alimentador Neutro 6 mm²: Caixa TAF → Entrada Neutro do DR (N1)',
          pontos: [{ x: 687, y: 334 }, { x: 756, y: 334 }, { x: 756, y: 20 }, { x: 1098, y: 20 }] },
        { a: 'med.PE_out', b: 'bt_qdc.p1',  cor: 'terra',  bitola: 6, txt: 'Condutor Proteção PE 6 mm²: Caixa TAF → Barramento Terra PE do QDC',
          pontos: [{ x: 683.5, y: 509 }] },

        // Interligação Interna do QDC (Geral 40A → DPS 275V + DR 30mA → 2 Disjuntores Parciais + Barramentos)
        { a: 'dj_ger.out', b: 'dps.in',     cor: 'fase',   bitola: 6, txt: 'QDC: Saída Disjuntor Geral 40 A → Entrada DPS 275 V (L)',
          pontos: [{ x: 820, y: 248 }, { x: 882, y: 248 }, { x: 882, y: 48 }, { x: 939, y: 48 }] },
        { a: 'dps.in',     b: 'dr.f1',      cor: 'fase',   bitola: 6, txt: 'QDC: Derivação pós-Geral → Entrada Fase do DR (F1)',
          pontos: [{ x: 939, y: 48 }, { x: 1046, y: 48 }] },
        { a: 'dps.pe',     b: 'bt_qdc.p2',  cor: 'terra',  bitola: 6, txt: 'QDC: Saída DPS (PE) → Barramento Terra PE (descarga de surtos)',
          pontos: [{ x: 939, y: 264 }, { x: 1144, y: 264 }, { x: 1144, y: 470 }, { x: 1219, y: 470 }] },
        { a: 'dr.f2',      b: 'dj_c1.in',   cor: 'fase',   bitola: 4, txt: 'QDC: Saída Fase DR (F2) → Disjuntor Circuito 1 (10 A • Iluminação)',
          pontos: [{ x: 1046, y: 282 }, { x: 890, y: 282 }] },
        { a: 'dj_c1.in',   b: 'dj_c2.in',   cor: 'fase',   bitola: 4, txt: 'QDC: Barramento Fase pós-DR → Disjuntor Circuito 2 (20 A • Tomadas)',
          pontos: [{ x: 890, y: 282 }, { x: 1034, y: 282 }] },
        { a: 'dr.n2',      b: 'bn_qdc.p1',  cor: 'neutro', bitola: 6, txt: 'QDC: Saída Neutro DR (N2) → Barramento Neutro do QDC',
          pontos: [{ x: 1098, y: 282 }, { x: 1184, y: 282 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e ligue o Disjuntor 40 A dentro da Caixa TAF Enel CE: os 220 V chegam ao Disjuntor Geral do QDC!',
               '2) Ligue o Disjuntor Geral 40 A do QDC e o DR 30 mA: o DPS protege contra surtos e o DR alimenta os 2 disjuntores parciais (10 A e 20 A) e o Barramento Neutro!',
               '3) Ligue os Disjuntores 10 A (Circuito 1) e 20 A (Circuito 2) e use o Multímetro (VAC) na saída deles contra o Barramento Neutro para confirmar 220 V!',
               '4) Use o botão Teste (T) do DR ou desligue o Geral para demonstrar o seccionamento completo em sala!'],
      dica: 'Sequência NBR 5410 + Enel CE: Padrão (40 A / 6 mm²) → Disjuntor Geral QDC (40 A) → DPS 275 V + DR 30 mA → Disjuntores Parciais (10 A e 20 A) + Barramentos Neutro e Terra PE!' }
  ];

  var PECAS = [
    { ico: '🔘', nome: 'Disjuntor 10 A',      tipo: 'disjuntor',   props: { In: 10 } },
    { ico: '🔘', nome: 'Disjuntor 16 A',      tipo: 'disjuntor',   props: { In: 16 } },
    { ico: '🔘', nome: 'Disjuntor 20 A',      tipo: 'disjuntor',   props: { In: 20 } },
    { ico: '🔘', nome: 'Disjuntor 32 A',      tipo: 'disjuntor',   props: { In: 32 } },
    { ico: '🔘', nome: 'Disjuntor 40 A',      tipo: 'disjuntor',   props: { In: 40 } },
    { ico: '🏗️', nome: 'Pontalete Enel 5,5m', tipo: 'pontalete_enel', props: {} },
    { ico: '📟', nome: 'Medidor Enel CE 220V',tipo: 'medidor_enel',   props: {} },
    { ico: '⏚',  nome: 'Haste Terra 1,50 m',  tipo: 'haste_terra',    props: {} },
    { ico: '🛡️', nome: 'DR / IDR 30 mA',      tipo: 'dr',          props: { In: 40 } },
    { ico: '⛈️', nome: 'DPS 275 V',           tipo: 'dps',         props: { vnom: 275 } },
    { ico: '🔵', nome: 'Barramento Neutro',   tipo: 'barramento',  props: { papel: 'neutro' } },
    { ico: '🟢', nome: 'Barramento Terra PE', tipo: 'barramento',  props: { papel: 'terra' } },
    { ico: '🔌', nome: 'Tomada 10 A NBR',     tipo: 'tomada',      props: { In: 10 } },
    { ico: '🔌', nome: 'Tomada 20 A NBR',     tipo: 'tomada',      props: { In: 20 } },
    { ico: '🎚️', nome: 'Interruptor Simples', tipo: 'interruptor', props: {} },
    { ico: '🎛️', nome: 'Interruptor Duplo',   tipo: 'interruptor_duplo', props: {} },
    { ico: '🔁', nome: 'Paralelo (3-Way)',    tipo: 'threeway',    props: {} },
    { ico: '🔀', nome: 'Intermed. (4-Way)',   tipo: 'fourway',     props: {} },
    { ico: '💡', nome: 'Lâmpada 220 V',       tipo: 'lampada',     props: { vnom: 220, P: 60 } },
    { ico: '💡', nome: 'Lâmpada 127 V',       tipo: 'lampada',     props: { vnom: 127, P: 60 } },
    { ico: '🚿', nome: 'Chuveiro 220V 5500W', tipo: 'chuveiro',    props: { vnom: 220 } },
    { ico: '⚙️', nome: 'Motor Bomba 220V',    tipo: 'motor',       props: { vnom: 220, P: 750 } },
    { ico: '💧', nome: 'Boia Caixa Sup.',     tipo: 'boia',        props: { papel: 'caixa' } },
    { ico: '🌊', nome: 'Boia Cisterna Inf.',  tipo: 'boia',        props: { papel: 'cisterna' } },
    { ico: '🔘', nome: 'Pulsador (Mola)',     tipo: 'pulsador',    props: {} },
    { ico: '🔔', nome: 'Campainha 220 V',     tipo: 'campainha',   props: { vnom: 220, P: 15 } },
    { ico: '〰️', nome: 'Resistor 220 Ω',      tipo: 'resistor',     props: { valor: 220 } },
    { ico: '〰️', nome: 'Resistor 47 kΩ',      tipo: 'resistor',     props: { valor: 47000 } },
    { ico: '🔴', nome: 'LED Vermelho 5mm',    tipo: 'led_vermelho', props: { vf: 2.0, Pmax: 0.2 } },
    { ico: '🔘', nome: 'Botão Gangorra',      tipo: 'gangorra',     props: {} },
    { ico: '▶|', nome: 'Diodo 1N4007',        tipo: 'diodo_1n4007', props: { vf: 0.7, Imax: 1.0 } }
  ];

  /* -------------------------------- estado --------------------------------- */
  var params = new URLSearchParams(location.search);
  var CURSO = params.get('curso') || 'eletrica';
  var PERFIL = (window.BANCADA_PERFIS && window.BANCADA_PERFIS[CURSO]) || null;
  if (PERFIL) {
    if (PERFIL.praticas) PRATICAS = PERFIL.praticas;
    if (PERFIL.pecas) PECAS = PERFIL.pecas;
  }
  var RETORNO = params.get('retorno') || (PERFIL && PERFIL.retornoPadrao) || 'cursos/eletrica/menu.html';
  var circ = M.novoCircuito(), res = null;
  var modo = 'livre', pratica = null, ferramenta = 'fio';
  var corIdx = 0, bitIdx = 0;
  var fioPend = null, fioPontos = [], fioCursor = null, fioAlvoBorne = null, fioMoveu = false, moverId = null, selecaoMesa = null;
  var sonda = { verm: null, preta: null, prox: 'verm', fioAmp: null, borneFase: null };
  var mmModo = 'VAC';
  var raioX = false, defeitoAtual = null, telaCheia = false;
  var estadoGuia = { ativo: false, passo: 0, raioXAnterior: false, ultimoPassoTs: 0 };
  var historico = [], seqComp = 0, jaTemMesa = false, concluiuMsg = false;
  var dyn = {}, fioDyn = {}, borneDyn = {};
  var telaAtual = 'modos', modoEscolhido = 'montar';
  var drag = null, ultimoArrasto = 0, toastTimer = null, ultimaListaHTML = '', ultimoRaioXKey = '', ultimoEsqStatus = '', ultimoMedidorKey = '';
  var modoNome = { montar: '🔧 Montar na hora', montado: '✅ Ver montado', livre: '🧪 Bancada livre' };

  function obter(id) { return M.obterComponente(circ, id); }
  function rotPt(px, py, cx, cy, rot) {
    var r = ((rot || 0) % 360 + 360) % 360, dx = px - cx, dy = py - cy;
    if (r === 90)  return { x: cx - dy, y: cy + dx };
    if (r === 180) return { x: cx - dx, y: cy - dy };
    if (r === 270) return { x: cx + dy, y: cy - dx };
    return { x: px, y: py };
  }
  function rotVec(dx, dy, rot) {
    var r = ((rot || 0) % 360 + 360) % 360;
    if (r === 90)  return { dx: -dy, dy: dx };
    if (r === 180) return { dx: -dx, dy: -dy };
    if (r === 270) return { dx: dy, dy: -dx };
    return { dx: dx, dy: dy };
  }
  function bornePos(bid) {
    var p = bid.split('.'), c = obter(p[0]);
    if (!c) return { x: 0, y: 0 };
    if (c.tipo === 'interruptor' && dyn[c.id] && dyn[c.id].intMod) {
      var mod = dyn[c.id].intMod;
      var bEl = (p[1] === 'a') ? mod.borneFase : (p[1] === 'b' ? mod.borneRetorno : null);
      var svg = $('mesa');
      if (bEl && svg && typeof svg.getScreenCTM === 'function') {
        var rect = bEl.getBoundingClientRect();
        var ctm = svg.getScreenCTM();
        if (rect && rect.width > 0 && rect.height > 0 && ctm) {
          var pt = svg.createSVGPoint();
          pt.x = rect.left + rect.width / 2;
          pt.y = rect.top + rect.height / 2;
          var loc = pt.matrixTransform(ctm.inverse());
          return { x: Math.round(loc.x * 10) / 10, y: Math.round(loc.y * 10) / 10 };
        }
      }
    }
    if (c.tipo === 'tomada' && dyn[c.id] && dyn[c.id].tomMod) {
      var tmod = dyn[c.id].tomMod;
      var tbEl = (p[1] === 'F') ? tmod.borneFase : (p[1] === 'T' ? tmod.borneTerra : (p[1] === 'N' ? tmod.borneNeutro : null));
      var tsvg = $('mesa');
      if (tbEl && tsvg && typeof tsvg.getScreenCTM === 'function') {
        var trect = tbEl.getBoundingClientRect();
        var tctm = tsvg.getScreenCTM();
        if (trect && trect.width > 0 && trect.height > 0 && tctm) {
          var tpt = tsvg.createSVGPoint();
          tpt.x = trect.left + trect.width / 2;
          tpt.y = trect.top + trect.height / 2;
          var tloc = tpt.matrixTransform(tctm.inverse());
          return { x: Math.round(tloc.x * 10) / 10, y: Math.round(tloc.y * 10) / 10 };
        }
      }
    }
    if (c.tipo === 'interruptor_duplo' && dyn[c.id] && dyn[c.id].duploMod) {
      var dmod = dyn[c.id].duploMod;
      var dbEl = (p[1] === 'r1') ? dmod.borneRetorno1 : (p[1] === 'fase' ? dmod.borneFase : (p[1] === 'r2' ? dmod.borneRetorno2 : null));
      var dsvg = $('mesa');
      if (dbEl && dsvg && typeof dsvg.getScreenCTM === 'function') {
        var drect = dbEl.getBoundingClientRect();
        var dctm = dsvg.getScreenCTM();
        if (drect && drect.width > 0 && drect.height > 0 && dctm) {
          var dpt = dsvg.createSVGPoint();
          dpt.x = drect.left + drect.width / 2;
          dpt.y = drect.top + drect.height / 2;
          var dloc = dpt.matrixTransform(dctm.inverse());
          return { x: Math.round(dloc.x * 10) / 10, y: Math.round(dloc.y * 10) / 10 };
        }
      }
    }
    if (c.tipo === 'threeway' && dyn[c.id] && dyn[c.id].twMod) {
      var twm = dyn[c.id].twMod;
      var twEl = (p[1] === 'a') ? twm.borneA : (p[1] === 'c' ? twm.borneC : (p[1] === 'b' ? twm.borneB : null));
      var twsvg = $('mesa');
      if (twEl && twsvg && typeof twsvg.getScreenCTM === 'function') {
        var twrect = twEl.getBoundingClientRect();
        var twctm = twsvg.getScreenCTM();
        if (twrect && twrect.width > 0 && twrect.height > 0 && twctm) {
          var twpt = twsvg.createSVGPoint();
          twpt.x = twrect.left + twrect.width / 2;
          twpt.y = twrect.top + twrect.height / 2;
          var twloc = twpt.matrixTransform(twctm.inverse());
          return { x: Math.round(twloc.x * 10) / 10, y: Math.round(twloc.y * 10) / 10 };
        }
      }
    }
    if (c.tipo === 'fourway' && dyn[c.id] && dyn[c.id].fwMod) {
      var fwm = dyn[c.id].fwMod;
      var fwEl = (p[1] === 'a1') ? fwm.borneA1 : (p[1] === 'b1' ? fwm.borneB1 : (p[1] === 'a2' ? fwm.borneA2 : (p[1] === 'b2' ? fwm.borneB2 : null)));
      var fwsvg = $('mesa');
      if (fwEl && fwsvg && typeof fwsvg.getScreenCTM === 'function') {
        var fwrect = fwEl.getBoundingClientRect();
        var fwctm = fwsvg.getScreenCTM();
        if (fwrect && fwrect.width > 0 && fwrect.height > 0 && fwctm) {
          var fwpt = fwsvg.createSVGPoint();
          fwpt.x = fwrect.left + fwrect.width / 2;
          fwpt.y = fwrect.top + fwrect.height / 2;
          var fwloc = fwpt.matrixTransform(fwctm.inverse());
          return { x: Math.round(fwloc.x * 10) / 10, y: Math.round(fwloc.y * 10) / 10 };
        }
      }
    }
    var g = GEO[c.tipo], b = g.bornes[p[1]];
    var rp = rotPt(b.x, b.y, g.w / 2, g.h / 2, c.rot);
    return { x: Math.round(c.x + rp.x), y: Math.round(c.y + rp.y) };
  }
  function comprimentoFio(a, b, pontos) {
    var pts = [bornePos(a)].concat(pontos || []).concat([bornePos(b)]);
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
      total += Math.sqrt(dx * dx + dy * dy);
    }
    return 1 + total / 150;
  }
  function modeloCP3631575(props) {
    var jp1 = !!(props && props.jp1), jp3 = !!(props && props.jp3);
    if (!jp1 && !jp3) return { nome: 'LAC13', cor: '#22c55e', regra: 'JP1 e JP3 intactos' };
    if (jp1 && !jp3) return { nome: 'LAC12', cor: '#38bdf8', regra: 'Somente JP1 cortado' };
    if (!jp1 && jp3) return { nome: 'LAC11', cor: '#f59e0b', regra: 'Somente JP3 cortado' };
    return { nome: 'LAC09', cor: '#a855f7', regra: 'JP1 e JP3 cortados' };
  }
  function nomeComp(c) {
    var base = {
      fonte: circ.rede === 'DC' ? 'Fonte DC' : 'Rede',
      disjuntor: 'Disjuntor ' + c.props.In + 'A',
      dr: 'DR 30mA',
      dps: 'DPS',
      barramento: c.props.papel === 'terra' ? 'Barra PE' : 'Barra N',
      interruptor: 'Interruptor',
      gangorra: 'Botão Gangorra',
      interruptor_duplo: 'Interruptor Duplo',
      threeway: 'Paralelo',
      fourway: 'Intermediário',
      tomada: 'Tomada ' + c.props.In + 'A',
      lampada: 'Lâmpada',
      resistor: 'Resistor',
      led_vermelho: 'LED Vermelho 5mm',
      diodo_1n4007: 'Diodo 1N4007',
      chuveiro: 'Chuveiro',
      pulsador: 'Pulsador',
      boia: c.props.papel === 'cisterna' ? 'Boia Cisterna' : 'Boia Caixa',
      campainha: 'Campainha',
      motor: 'Motor Bomba',
      valvula: 'Válvula Água',
      valvula_dupla_lac13: 'Válvula Dupla LAC13',
      valvula_simples_cwh11: 'Válvula Simples (1 Via)',
      eletrobomba: 'Eletrobomba',
      bomba_emicol_lac13: 'Bomba Emicol 34W',
      atuador: 'Atuador Freio',
      atuador_lac13: 'Atuador Acopl. LAC13',
      atuador_consul: 'Atuador Freio Consul (220V)',
      pressostato: 'Pressostato',
      pressostato_emicol_lac13: 'Pressostato Emicol',
      pressostato_cwh12: 'Pressostato CWH12 (C / NF / NA)',
      trava_tampa: 'Trava Tampa',
      microswitch_tampa_cwh11: 'Interruptor Tampa V52 (Consul)',
      trava_da072_lac13: 'Trava DA072 LAC13',
      cap_lav: 'Capacitor ' + (c.props.uF || 45) + 'µF',
      capacitor_12uf_lac13: 'Capacitor 12 µF (LAC13)',
      motor_lav: 'Motor Lavadora',
      motor_weg_lac13: 'Motor WEG 1/4 CV (LAC13)',
      placa_lav: 'Placa Eletrônica',
      placa_cp3631575: 'Placa CP 3631575 (' + modeloCP3631575(c.props).nome + ')',
      placa_interface_lac13: 'Placa Interface LAC13 (64503043)',
      placa_cwh12: 'Placa Consul CWH12AB V2 (CP 3611543)',
      placa_cwh11: 'Placa Consul CWH11BB / CWB08 (CP 3611548)',
      placa_bwl11: 'Placa Brastemp BWL11 (CP 3621500)',
      placa_interface_bwl11: 'Placa Interface BWL11 (326064442)',
      pontalete_enel: 'Pontalete Tipo J • Enel CE (H ≥ 5,50 m)',
      medidor_enel: 'Caixa + Medidor Monofásico Enel CE (220 V)',
      haste_terra: 'Haste Aterramento 1,50 m + Caixa Inspeção',
      conector_cn1_lac13: 'Conector CN1 LAC13 (5 Pinos)',
      conector_cn2_lac13: 'Conector CN2 LAC13 (11 Pinos)'
    }[c.tipo];
    var mesmos = circ.componentes.filter(function (x) { return x.tipo === c.tipo; });
    if (mesmos.length > 1 && c.tipo !== 'fonte' && c.tipo !== 'resistor') base += ' ' + (mesmos.indexOf(c) + 1);
    if (c.tipo === 'resistor') base = 'R' + (mesmos.indexOf(c) + 1) + ' (' + fmtR(c.props.valor) + ')';
    return base;
  }
  function nomeBorne(bid) {
    var p = bid.split('.'), c = obter(p[0]);
    if (!c) return bid;
    var dc = circ.rede === 'DC';
    var map = {
      F: (c.tipo === 'fonte' && dc) ? '+' : 'F (fase)',
      N: (c.tipo === 'fonte' && dc) ? '−' : 'N (neutro)',
      T: 'T (terra)', 'in': 'ENT', out: 'SAÍ',
      f1: 'F1', n1: 'N1', f2: 'F2', n2: 'N2', pe: 'PE',
      l1: 'L1', l2: 'L2',
      c: c.tipo === 'lampada' ? 'centro' : 'C (central)', r: 'rosca',
      a: 'A', b: 'B',
      r1: 'R1 (Retorno 1 — Tecla Superior)',
      fase: 'Fase (Comum)',
      r2: 'R2 (Retorno 2 — Tecla Inferior)',
      p1: '1', p2: '2', p3: '3', p4: '4',
      AC2: c.tipo === 'placa_cp3631575' ? 'AC2 (CN1 Rede)' : 'AC2',
      AC1: c.tipo === 'placa_cp3631575' ? 'AC1 (CN1 Rede)' : 'AC1',
      CCW: c.tipo === 'motor_weg_lac13' ? 'Pino 1 CCW (Fio Vermelho)' : 'CCW (CN1 Motor AH)',
      CW:  c.tipo === 'motor_weg_lac13' ? 'Pino 3 CW (Fio Amarelo)' : 'CW (CN1 Motor H)',
      COM: c.tipo === 'placa_interface_lac13' ? 'COM (CN3 Referência/GND)' : (c.tipo === 'bomba_emicol_lac13' ? 'Terminal 2 N/COM (Neutro)' : (c.tipo === 'atuador_lac13' ? 'Via 2 COM (Neutro/Retorno)' : 'Pino 2 COM (Branco / Térmico — Central)')),
      GND: 'GND (Terra Carcaça)',
      BRK: c.tipo === 'atuador_lac13' ? 'Via 1 BRK (Motorzinho 220V)' : 'BRK (CN1 Atuador Freio)',
      IN1: c.tipo === 'placa_cp3631575' ? 'IN1 (CN2 Retorno Atuador • LAC12/13)' : 'Via 3 IN1 (Retorno Posição)',
      ECO: c.tipo === 'trava_da072_lac13' ? 'Conector 2 ECO (Lilás • PTC)' : 'ECO (CN2 Trava Tampa • LAC12/13)',
      IN0: c.tipo === 'trava_da072_lac13' ? 'Conector 4 IN0 (Amarelo • Retorno)' : 'IN0 (CN2 Retorno Trava • LAC12/13)',
      LID_1: 'Interruptor LID_1 (Marrom • AC1)',
      LID_2: 'Interruptor LID_2 (Cinza • Comum/LID)',
      HT2: 'HT2 (CN2 Atuador de Freio)',
      HT1: 'HT1 (CN2 Não utilizado)',
      PMP: c.tipo === 'bomba_emicol_lac13' ? 'Terminal 1 PMP (Fase/Placa)' : 'PMP (CN2 Bomba Drenagem)',
      CLD: c.tipo === 'valvula_dupla_lac13' ? 'Faston CLD (Bobina Sabão)' : 'CLD (CN2 Válv. Sabão)',
      SFT: c.tipo === 'valvula_dupla_lac13' ? 'Faston SFT (Bobina Amaciante)' : 'SFT (CN2 Válv. Amaciante)',
      COM_CLD: 'Faston COM (N) — Sabão',
      COM_SFT: 'Faston COM (N) — Amaciante',
      V1: 'Faston V1 (Bobina Principal)',
      LID: 'LID (CN2 Chave Tampa)',
      TMR: c.tipo === 'placa_cp3631575' ? 'TMR (CN2 Entrada Pressostato)' : 'Faston TMR (Entrada Pressostato)',
      PRS: c.tipo === 'pressostato_emicol_lac13' ? 'Faston PRS (Saída Nível Cheio)' : 'PRS (CN2 Pressostato)',
      CAP_A: 'Terminal CAP_A (Faston 6.3mm • Lado CCW)',
      CAP_B: 'Terminal CAP_B (Faston 6.3mm • Lado CW)',
      CN3_5V: 'CN3 P1 (+5V Interface)',
      CN3_COM: 'CN3 P2 (COM / GND Interface)',
      CN3_DATA: 'CN3 P3 (DATA Serial)',
      CN3_CLK: 'CN3 P4 (CLK Serial)',
      CN3_SW: 'CN3 P5 (SW Teclas)',
      CN3_LATCH: 'CN3 P6 (LATCH LEDs)',
      '+5V': '+5V (CN3 Alimentação Lógica)',
      DATA: 'DATA (CN3 Dados Seriais)',
      CLK: 'CLK (CN3 Clock Serial)',
      SW: 'SW (CN3 Leitura Teclas)',
      LATCH: 'LATCH (CN3 Trava LEDs)',
      CN5_1: 'CN5 (1) Motor (Horário / Centríf.)',
      CN5_2: 'CN5 (2) Motor (Anti-horário)',
      CN5_3: 'CN5 (3) Bomba / Atuador',
      CN5_4: 'CN5 (4) Fase comum cargas',
      CN6_1: c.tipo === 'placa_cwh11' ? 'CN6 (1) Interruptor da Tampa (AC1)' : 'CN6 (1) Fase comum válvulas',
      CN6_2: 'CN6 (2) Entrada da tensão de rede',
      CN6_3: 'CN6 (3) Leitura pressostato',
      CN7_1: 'CN7 (1) Válvula de sabão',
      CN7_2: 'CN7 (2) Entrada de tensão de rede',
      C: c.tipo === 'pressostato_cwh12' ? 'Terminal C (Comum • Rede)' : 'C (Comum)',
      NF: 'Terminal NF (Vazio → Válvula)',
      NA: 'Terminal NA (Cheio → CN6-3)',
      A: c.tipo === 'led_vermelho' ? 'Anodo (+)' : (c.tipo === 'diodo_1n4007' ? 'Anodo (A)' : 'A'),
      K: c.tipo === 'led_vermelho' ? 'Catodo (−)' : (c.tipo === 'diodo_1n4007' ? 'Catodo (K • faixa)' : 'K')
    };
    if (c.tipo === 'conector_cn1_lac13' || c.tipo === 'conector_cn2_lac13') {
      var ladoCon = p[1].indexOf('G_') === 0 ? 'Macho (Giga)' : 'Fêmea (Chicote)';
      return nomeComp(c) + ' – ' + p[1].slice(2) + ' [' + ladoCon + ']';
    }
    return nomeComp(c) + ' – ' + (map[p[1]] || p[1]);
  }
  function bornaVisivel(bid) { return !(circ.rede === 'DC' && bid === 'fonte.T'); }

  /* ------------------------------- áudio ----------------------------------- */
  var ac = null, osc = null;
  function ativarAudio() {
    try {
      if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); }
      if (ac && ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function bip(on) {
    try {
      if (!ac) return;
      if (on && !osc) {
        osc = ac.createOscillator(); var g = ac.createGain();
        osc.type = 'square'; osc.frequency.value = 1800; g.gain.value = 0.04;
        osc.connect(g); g.connect(ac.destination); osc.start();
      } else if (!on && osc) { osc.stop(); osc.disconnect(); osc = null; }
    } catch (e) { osc = null; }
  }
  function somDesarme() {
    try {
      if (!ac) return;
      var n = Math.floor(ac.sampleRate * 0.35), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * 0.5;
      var s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start();
    } catch (e) {}
  }
  function somFogoFio() {
    try {
      ativarAudio();
      if (!ac) return;
      var dur = 0.9, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) {
        var env = Math.sin(Math.min(1, i / (n * 0.12)) * Math.PI * 0.5) * Math.pow(1 - i / n, 1.3);
        var pop = (Math.random() < 0.008) ? ((Math.random() * 2 - 1) * 1.6) : 0;
        d[i] = ((Math.random() * 2 - 1) * 0.32 + pop) * env;
      }
      var src = ac.createBufferSource(); src.buffer = buf;
      var flt = ac.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 950; flt.Q.value = 0.7;
      src.connect(flt); flt.connect(ac.destination); src.start();
    } catch (e) {}
  }
  function somCliqueDisjuntor(ligando) {
    try {
      ativarAudio();
      if (!ac) return;
      var now = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(ligando ? 220 : 170, now);
      o.frequency.exponentialRampToValueAtTime(45, now + 0.045);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.05);
    } catch (e) {}
  }
  function somCliqueInterruptor(ligando) {
    try {
      ativarAudio();
      if (!ac) return;
      var now = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(ligando ? 520 : 420, now);
      o.frequency.exponentialRampToValueAtTime(95, now + 0.028);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.03);
    } catch (e) {}
  }
  function somCliqueDuplo(ligando) {
    try {
      ativarAudio();
      if (!ac) return;
      var now = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(ligando ? 540 : 440, now);
      o.frequency.exponentialRampToValueAtTime(90, now + 0.026);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.03);
    } catch (e) {}
  }
  var campOsc = null;
  function somCampainha(on) {
    try {
      if (!ac) return;
      if (on && !campOsc) {
        campOsc = ac.createOscillator(); var g = ac.createGain();
        campOsc.type = 'triangle'; campOsc.frequency.value = 880; g.gain.value = 0.06;
        campOsc.connect(g); g.connect(ac.destination); campOsc.start();
      } else if (!on && campOsc) { campOsc.stop(); campOsc.disconnect(); campOsc = null; }
    } catch (e) { campOsc = null; }
  }
  function somBipPlaca(freq, dur) {
    try {
      ativarAudio();
      if (!ac) return;
      var now = ac.currentTime, d = dur || 0.14;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq || 2600, now);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + d);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + d + 0.01);
    } catch (e) {}
  }

  /* -------------------------------- toast ---------------------------------- */
  function toast(txt, tipo, ms) {
    var t = $('toast');
    t.textContent = txt; t.className = 'vis' + (tipo ? ' ' + tipo : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, ms || 5500);
  }

  /* ------------------------------ desenho SVG ------------------------------ */
  function desenharComp(c) {
    var geo = GEO[c.tipo], d = {};
    var rot = ((c.rot || 0) % 360 + 360) % 360;
    var tr = 'translate(' + c.x + ',' + c.y + ')' + (rot ? ' rotate(' + rot + ',' + (geo.w / 2) + ',' + (geo.h / 2) + ')' : '');
    var g = el('g', { 'class': 'fx comp', tabindex: '0', 'data-key': 'c:' + c.id, 'data-comp': c.id, transform: tr });
    g.appendChild(el('rect', { 'class': 'anel', x: -8, y: -8, width: geo.w + 16, height: geo.h + 16, rx: 14 }));

    if (c.tipo === 'fonte') {
      var dc = circ.rede === 'DC';
      g.appendChild(el('rect', { x: 0, y: 0, width: 130, height: 170, rx: 14, fill: '#1e293b', stroke: '#64748b', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 58, y: 26, 'text-anchor': 'middle', fill: '#fbbf24', 'font-size': 12, 'font-weight': 900 }, dc ? 'FONTE DC' : 'REDE ELÉTRICA'));
      d.v = el('text', { x: 56, y: 74, 'text-anchor': 'middle', fill: '#fff', 'font-size': 23, 'font-weight': 900 }, '');
      g.appendChild(d.v);
      g.appendChild(el('text', { x: 54, y: 96, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 10 }, dc ? 'corrente contínua' : 'F + N + T • 60 Hz'));
      d.led = el('circle', { cx: 18, cy: 150, r: 7, fill: '#475569', stroke: '#0f172a', 'stroke-width': 2 });
      g.appendChild(d.led);
      d.st = el('text', { x: 30, y: 154, fill: '#e2e8f0', 'font-size': 10.5, 'font-weight': 800 }, '');
      g.appendChild(d.st);
    } else if (c.tipo === 'disjuntor') {
      // Terminais metálicos ligados aos bornes ENT (46,0) e SAÍ (46,136)
      g.appendChild(el('line', { x1: 46, y1: 0, x2: 46, y2: 6, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 46, y1: 130, x2: 46, y2: 136, stroke: '#94a3b8', 'stroke-width': 6 }));

      // Carcaça externa DIN 1P STECK SD
      g.appendChild(el('rect', { x: 15, y: 4, width: 62, height: 128, rx: 4, fill: 'url(#steck-block)', stroke: '#94a3b8', 'stroke-width': 1.4 }));

      // Encaixes laterais superior e inferior
      g.appendChild(el('rect', { x: 15, y: 8.5, width: 5.5, height: 3.5, rx: 1, fill: '#64748b' }));
      g.appendChild(el('rect', { x: 15, y: 124, width: 5.5, height: 3.5, rx: 1, fill: '#64748b' }));

      // Parafusos metálicos Philips/Fenda (Bornes 1 e 2)
      [16, 120].forEach(function (cy) {
        g.appendChild(el('circle', { cx: 46, cy: cy, r: 9.5, fill: 'url(#steck-recess)', stroke: '#9aa1ac', 'stroke-width': 0.8 }));
        g.appendChild(el('circle', { cx: 46, cy: cy, r: 7.2, fill: 'url(#steck-screw)', stroke: '#6b7280', 'stroke-width': 0.7 }));
        g.appendChild(el('rect', { x: 45.1, y: cy - 5.6, width: 1.8, height: 11.2, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: 40.8, y: cy - 0.8, width: 10.4, height: 1.6, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: 44.3, y: cy - 1.7, width: 3.4, height: 3.4, rx: 0.4, fill: '#374151', transform: 'rotate(45 46 ' + cy + ')' }));
      });

      // Corpo Central Frontal Saliente
      g.appendChild(el('rect', { x: 14, y: 28, width: 64, height: 80, rx: 1.5, fill: 'url(#steck-body)', stroke: '#cbd5e1', 'stroke-width': 1 }));
      g.appendChild(el('line', { x1: 15, y1: 29, x2: 77, y2: 29, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.85 }));
      g.appendChild(el('line', { x1: 15, y1: 107.5, x2: 77, y2: 107.5, stroke: '#94a3b8', 'stroke-width': 1, opacity: 0.6 }));

      // Serigrafia Técnica STECK SD 1P + Corrente Nominal Dinâmica
      g.appendChild(el('text', { x: 46, y: 39.5, 'text-anchor': 'middle', fill: '#dc2626', 'font-size': 11.5, 'font-weight': 900, 'letter-spacing': 0.9 }, 'STECK'));
      g.appendChild(el('text', { x: 18, y: 47.5, 'text-anchor': 'start', fill: '#374151', 'font-size': 7.2, 'font-weight': 800 }, 'SD'));
      g.appendChild(el('text', { x: 46, y: 47.5, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 7.5, 'font-weight': 900 }, 'C' + c.props.In));
      g.appendChild(el('text', { x: 74, y: 47.5, 'text-anchor': 'end', fill: '#374151', 'font-size': 7.2, 'font-weight': 800 }, '1P'));

      // Especificações técnicas (esquerda)
      g.appendChild(el('text', { x: 18, y: 55.5, fill: '#4b5563', 'font-size': 4.8, 'font-weight': 700 }, '230/400V~'));
      g.appendChild(el('text', { x: 18, y: 60.5, fill: '#4b5563', 'font-size': 4.8, 'font-weight': 700 }, '50/60Hz'));
      g.appendChild(el('text', { x: 18, y: 65.5, fill: '#4b5563', 'font-size': 4.5, 'font-weight': 700 }, 'NBR NM 60898'));
      g.appendChild(el('text', { x: 18, y: 70.5, fill: '#4b5563', 'font-size': 4.8, 'font-weight': 700 }, '3000A'));

      // Diagrama Elétrico Unifilar (direita)
      var sch = el('g', { transform: 'translate(58, 49.5) scale(0.58)', fill: 'none', stroke: '#374151', 'stroke-width': 1.5 });
      sch.appendChild(el('text', { x: 0, y: 9, 'font-size': 8, fill: '#374151', stroke: 'none', 'font-weight': 800 }, '1'));
      sch.appendChild(el('line', { x1: 12, y1: 2, x2: 12, y2: 9 }));
      sch.appendChild(el('line', { x1: 9.5, y1: 6, x2: 14.5, y2: 6 }));
      sch.appendChild(el('line', { x1: 9.5, y1: 8.5, x2: 14.5, y2: 8.5 }));
      sch.appendChild(el('line', { x1: 7, y1: 10, x2: 12, y2: 18 }));
      sch.appendChild(el('line', { x1: 12, y1: 18, x2: 12, y2: 22 }));
      sch.appendChild(el('polyline', { points: '12,22 16,22 16,26 12,26' }));
      sch.appendChild(el('path', { d: 'M12,27 C17,27 17,32 12,32' }));
      sch.appendChild(el('line', { x1: 12, y1: 32, x2: 12, y2: 38 }));
      sch.appendChild(el('text', { x: 0, y: 37, 'font-size': 8, fill: '#374151', stroke: 'none', 'font-weight': 800 }, '2'));
      g.appendChild(sch);

      // Cavidade da Alavanca + Tambor Vermelho
      g.appendChild(el('rect', { x: 27, y: 74, width: 38, height: 30, rx: 2.5, fill: '#1f2937', stroke: '#9ca3af', 'stroke-width': 0.8 }));
      g.appendChild(el('rect', { x: 29, y: 76, width: 34, height: 26, rx: 1.5, fill: 'url(#steck-drum)' }));

      // Indicadores O • OFF (topo do tambor) e I • ON (base do tambor)
      d.indOff = el('text', { x: 46, y: 84, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 5.8, 'font-weight': 900, 'letter-spacing': 0.3 }, 'O • OFF');
      d.indOn = el('text', { x: 46, y: 99.5, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 5.8, 'font-weight': 900, 'letter-spacing': 0.3 }, 'I • ON');
      g.appendChild(d.indOff);
      g.appendChild(d.indOn);

      // Manopla Vermelha Saliente (Alavanca 3D animada)
      d.leverGrp = el('g', { 'class': 'steck-lever' });
      d.leverGrp.appendChild(el('rect', { x: 30.5, y: 78.5, width: 31, height: 13.5, rx: 2.2, fill: '#000000', opacity: 0.38 }));
      d.lever = el('rect', { x: 30.5, y: 77, width: 31, height: 13.5, rx: 2.2, fill: 'url(#steck-handle)', stroke: '#7f1d1d', 'stroke-width': 0.7 });
      d.leverGrp.appendChild(d.lever);
      d.leverGrp.appendChild(el('line', { x1: 32.5, y1: 78.4, x2: 59.5, y2: 78.4, stroke: '#fecaca', 'stroke-width': 1, opacity: 0.75 }));
      d.leverGrp.appendChild(el('line', { x1: 32.5, y1: 89.2, x2: 59.5, y2: 89.2, stroke: '#450a0a', 'stroke-width': 1.1, opacity: 0.65 }));
      g.appendChild(d.leverGrp);

      // Faixa de alerta visível apenas quando DESARMADO por curto/sobrecarga
      d.tripBadge = el('g', { display: 'none' });
      d.tripBadge.appendChild(el('rect', { x: 16, y: 83, width: 60, height: 12, rx: 3, fill: '#f59e0b', stroke: '#78350f', 'stroke-width': 1.2 }));
      d.tripBadge.appendChild(el('text', { x: 46, y: 91.5, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 6.6, 'font-weight': 900 }, '⚡ DESARMOU'));
      g.appendChild(d.tripBadge);
    } else if (c.tipo === 'dr') {
      // Terminais metálicos ligados aos 4 bornes: F1 (34,0), N1 (86,0), F2 (34,148), N2 (86,148)
      g.appendChild(el('line', { x1: 34, y1: 0, x2: 34, y2: 6, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 86, y1: 0, x2: 86, y2: 6, stroke: '#38bdf8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 34, y1: 142, x2: 34, y2: 148, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 86, y1: 142, x2: 86, y2: 148, stroke: '#38bdf8', 'stroke-width': 6 }));

      // Carcaça externa DIN 2P STECK SDR (104x140)
      g.appendChild(el('rect', { x: 8, y: 4, width: 104, height: 140, rx: 4, fill: 'url(#steck-block)', stroke: '#94a3b8', 'stroke-width': 1.4 }));
      // Divisória sutil dos 2 módulos nos blocos de bornes
      g.appendChild(el('line', { x1: 60, y1: 5, x2: 60, y2: 30, stroke: '#cbd5e1', 'stroke-width': 1 }));
      g.appendChild(el('line', { x1: 60, y1: 118, x2: 60, y2: 143, stroke: '#cbd5e1', 'stroke-width': 1 }));
      // Encaixes laterais DIN
      g.appendChild(el('rect', { x: 8, y: 9, width: 5.5, height: 3.5, rx: 1, fill: '#64748b' }));
      g.appendChild(el('rect', { x: 8, y: 135.5, width: 5.5, height: 3.5, rx: 1, fill: '#64748b' }));

      // 4 Parafusos metálicos Philips/Fenda (F1, N1, F2, N2)
      [{ cx: 34, cy: 17, n: false }, { cx: 86, cy: 17, n: true }, { cx: 34, cy: 131, n: false }, { cx: 86, cy: 131, n: true }].forEach(function (sc) {
        g.appendChild(el('circle', { cx: sc.cx, cy: sc.cy, r: 9.2, fill: 'url(#steck-recess)', stroke: '#9aa1ac', 'stroke-width': 0.8 }));
        g.appendChild(el('circle', { cx: sc.cx, cy: sc.cy, r: 6.9, fill: 'url(#steck-screw)', stroke: '#6b7280', 'stroke-width': 0.7 }));
        g.appendChild(el('rect', { x: sc.cx - 0.9, y: sc.cy - 5.3, width: 1.8, height: 10.6, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: sc.cx - 5, y: sc.cy - 0.8, width: 10, height: 1.6, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: sc.cx - 1.6, y: sc.cy - 1.6, width: 3.2, height: 3.2, rx: 0.4, fill: '#374151', transform: 'rotate(45 ' + sc.cx + ' ' + sc.cy + ')' }));
        if (sc.n) {
          g.appendChild(el('text', { x: sc.cx + 14.5, y: sc.cy + 2.5, 'text-anchor': 'middle', fill: '#0284c7', 'font-size': 7.5, 'font-weight': 900 }, 'N'));
        }
      });

      // Corpo Central Frontal Saliente
      g.appendChild(el('rect', { x: 7, y: 30, width: 106, height: 88, rx: 1.5, fill: 'url(#steck-body)', stroke: '#cbd5e1', 'stroke-width': 1 }));
      g.appendChild(el('line', { x1: 8, y1: 31, x2: 112, y2: 31, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.85 }));
      g.appendChild(el('line', { x1: 8, y1: 117.5, x2: 112, y2: 117.5, stroke: '#94a3b8', 'stroke-width': 1, opacity: 0.6 }));

      // Cabeçalho: STECK + SDR 2P
      g.appendChild(el('text', { x: 12, y: 42, 'text-anchor': 'start', fill: '#dc2626', 'font-size': 11, 'font-weight': 900, 'letter-spacing': 0.8 }, 'STECK'));
      g.appendChild(el('text', { x: 108, y: 41.5, 'text-anchor': 'end', fill: '#0369a1', 'font-size': 7.4, 'font-weight': 900 }, 'IDR • 2P'));

      // Serigrafia Técnica (esquerda)
      g.appendChild(el('text', { x: 12, y: 50.5, fill: '#0f172a', 'font-size': 6.6, 'font-weight': 900 }, c.props.In + 'A • IΔn 30mA'));
      g.appendChild(el('text', { x: 12, y: 56.5, fill: '#4b5563', 'font-size': 4.8, 'font-weight': 700 }, '230V~ 50/60Hz'));
      g.appendChild(el('text', { x: 12, y: 61.5, fill: '#4b5563', 'font-size': 4.6, 'font-weight': 700 }, 'NBR NM 61008'));
      g.appendChild(el('text', { x: 12, y: 66.5, fill: '#4b5563', 'font-size': 4.6, 'font-weight': 700 }, 'TIPO AC • 6000A'));

      // Botão Interativo Azul de Teste Mensal (T)
      var btnT = el('g', { style: 'cursor:pointer', 'data-dr-teste': '1' });
      btnT.appendChild(el('rect', { x: 78, y: 45, width: 29, height: 19, rx: 3, fill: '#0f172a', opacity: 0.25, transform: 'translate(0,1.2)' }));
      btnT.appendChild(el('rect', { x: 78, y: 45, width: 29, height: 19, rx: 3, fill: 'url(#dr-btn-t)', stroke: '#0369a1', 'stroke-width': 1 }));
      btnT.appendChild(el('line', { x1: 80, y1: 46.5, x2: 105, y2: 46.5, stroke: '#bae6fd', 'stroke-width': 0.9, opacity: 0.75 }));
      btnT.appendChild(el('text', { x: 92.5, y: 58.2, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 10.5, 'font-weight': 900 }, 'T'));
      btnT.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        if (!c.estado.ligado || c.estado.desarmado) {
          toast('Ligue o DR 30 mA antes de apertar o botão de Teste (T).', 'info', 2500);
          return;
        }
        c.estado.desarmado = true;
        c.estado.ligado = false;
        somDesarme();
        toast('🧪 Botão T acionado! O DR 30 mA desarmou corretamente (teste de proteção OK).', 'ok', 4200);
        passoAgora(0.001);
      });
      g.appendChild(btnT);
      g.appendChild(el('text', { x: 92.5, y: 70.2, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 4.3, 'font-weight': 800 }, 'TESTE MENSAL'));

      // Diagrama Unifilar Diferencial (esquerda da alavanca)
      var dSch = el('g', { transform: 'translate(13, 74) scale(0.56)', fill: 'none', stroke: '#374151', 'stroke-width': 1.5 });
      dSch.appendChild(el('text', { x: 0, y: 8, 'font-size': 7.5, fill: '#374151', stroke: 'none', 'font-weight': 800 }, '1'));
      dSch.appendChild(el('text', { x: 24, y: 8, 'font-size': 7.5, fill: '#0284c7', stroke: 'none', 'font-weight': 800 }, 'N'));
      dSch.appendChild(el('line', { x1: 8, y1: 2, x2: 8, y2: 14 }));
      dSch.appendChild(el('line', { x1: 22, y1: 2, x2: 22, y2: 14 }));
      dSch.appendChild(el('line', { x1: 4, y1: 14, x2: 8, y2: 24 }));
      dSch.appendChild(el('line', { x1: 18, y1: 14, x2: 22, y2: 24 }));
      dSch.appendChild(el('line', { x1: 8, y1: 24, x2: 8, y2: 42 }));
      dSch.appendChild(el('line', { x1: 22, y1: 24, x2: 22, y2: 42 }));
      // Núcleo toroidal diferencial
      dSch.appendChild(el('ellipse', { cx: 15, cy: 33, rx: 11, ry: 4.2, stroke: '#0369a1', 'stroke-width': 1.6 }));
      dSch.appendChild(el('text', { x: 0, y: 42, 'font-size': 7.5, fill: '#374151', stroke: 'none', 'font-weight': 800 }, '2'));
      dSch.appendChild(el('text', { x: 24, y: 42, 'font-size': 7.5, fill: '#0284c7', stroke: 'none', 'font-weight': 800 }, 'N'));
      g.appendChild(dSch);

      // Janela indicadora mecânica (Verde = Desligado / Vermelho = Ligado)
      g.appendChild(el('rect', { x: 38, y: 85, width: 13, height: 8, rx: 1.5, fill: '#1f2937', stroke: '#9ca3af', 'stroke-width': 0.7 }));
      d.flag = el('rect', { x: 39.4, y: 86.4, width: 10.2, height: 5.2, rx: 0.8, fill: '#22c55e' });
      g.appendChild(d.flag);
      g.appendChild(el('text', { x: 44.5, y: 100, 'text-anchor': 'middle', fill: '#475569', 'font-size': 4.1, 'font-weight': 800 }, 'STATUS'));

      // Cavidade da Alavanca + Tambor Azul STECK IDR
      g.appendChild(el('rect', { x: 56, y: 74, width: 51, height: 32, rx: 2.5, fill: '#1f2937', stroke: '#9ca3af', 'stroke-width': 0.8 }));
      g.appendChild(el('rect', { x: 58, y: 76, width: 47, height: 28, rx: 1.5, fill: 'url(#dr-drum)' }));

      // Indicadores O • OFF e I • ON
      d.indOff = el('text', { x: 81.5, y: 84.5, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 6, 'font-weight': 900, 'letter-spacing': 0.3 }, 'O • OFF');
      d.indOn = el('text', { x: 81.5, y: 101, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 6, 'font-weight': 900, 'letter-spacing': 0.3 }, 'I • ON');
      g.appendChild(d.indOff);
      g.appendChild(d.indOn);

      // Manopla Azul 3D Animada (Alavanca Bipolar)
      d.leverGrp = el('g', { 'class': 'steck-lever' });
      d.leverGrp.appendChild(el('rect', { x: 59.5, y: 78.6, width: 44, height: 14.5, rx: 2.2, fill: '#000000', opacity: 0.38 }));
      d.lever = el('rect', { x: 59.5, y: 77, width: 44, height: 14.5, rx: 2.2, fill: 'url(#dr-handle)', stroke: '#0c4a6e', 'stroke-width': 0.7 });
      d.leverGrp.appendChild(d.lever);
      d.leverGrp.appendChild(el('line', { x1: 61.5, y1: 78.5, x2: 101.5, y2: 78.5, stroke: '#bae6fd', 'stroke-width': 1, opacity: 0.75 }));
      d.leverGrp.appendChild(el('line', { x1: 61.5, y1: 90.2, x2: 101.5, y2: 90.2, stroke: '#082f49', 'stroke-width': 1.1, opacity: 0.65 }));
      g.appendChild(d.leverGrp);

      // Faixa de alerta visível apenas quando DESARMADO por fuga > 30 mA ou Teste T
      d.tripBadge = el('g', { display: 'none' });
      d.tripBadge.appendChild(el('rect', { x: 48, y: 84, width: 62, height: 12.5, rx: 3, fill: '#f59e0b', stroke: '#78350f', 'stroke-width': 1.2 }));
      d.tripBadge.appendChild(el('text', { x: 79, y: 92.8, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 6.6, 'font-weight': 900 }, '⚡ DESARMOU'));
      g.appendChild(d.tripBadge);

      // Rodapé discreto
      g.appendChild(el('text', { x: 60, y: 114.5, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 4.8, 'font-weight': 800, 'letter-spacing': 0.4 }, 'PROTEGE VIDAS • 30 mA'));
    } else if (c.tipo === 'dps') {
      // Terminais metálicos ligados aos bornes L (43,0) e PE (43,120)
      g.appendChild(el('line', { x1: 43, y1: 0, x2: 43, y2: 6, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 43, y1: 114, x2: 43, y2: 120, stroke: '#22c55e', 'stroke-width': 6 }));

      // Carcaça externa DIN 1P STECK DPS Classe II (60x112)
      g.appendChild(el('rect', { x: 13, y: 4, width: 60, height: 112, rx: 4, fill: 'url(#steck-block)', stroke: '#94a3b8', 'stroke-width': 1.4 }));
      // Encaixes laterais DIN
      g.appendChild(el('rect', { x: 13, y: 8, width: 5, height: 3.2, rx: 1, fill: '#64748b' }));
      g.appendChild(el('rect', { x: 13, y: 108.8, width: 5, height: 3.2, rx: 1, fill: '#64748b' }));

      // Parafusos metálicos Philips/Fenda (L superior e PE inferior)
      [{ cy: 15.5, pe: false }, { cy: 104.5, pe: true }].forEach(function (sc) {
        g.appendChild(el('circle', { cx: 43, cy: sc.cy, r: 8.6, fill: 'url(#steck-recess)', stroke: '#9aa1ac', 'stroke-width': 0.8 }));
        g.appendChild(el('circle', { cx: 43, cy: sc.cy, r: 6.4, fill: 'url(#steck-screw)', stroke: '#6b7280', 'stroke-width': 0.7 }));
        g.appendChild(el('rect', { x: 42.2, y: sc.cy - 4.9, width: 1.6, height: 9.8, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: 38.4, y: sc.cy - 0.75, width: 9.2, height: 1.5, rx: 0.4, fill: '#4b5563' }));
        g.appendChild(el('rect', { x: 41.5, y: sc.cy - 1.5, width: 3, height: 3, rx: 0.4, fill: '#374151', transform: 'rotate(45 43 ' + sc.cy + ')' }));
        if (sc.pe) {
          // Símbolo de aterramento PE ao lado do parafuso inferior
          var tg = el('g', { stroke: '#15803d', 'stroke-width': 1.1, fill: 'none' });
          tg.appendChild(el('line', { x1: 63, y1: 100.5, x2: 63, y2: 104.5 }));
          tg.appendChild(el('line', { x1: 59, y1: 104.5, x2: 67, y2: 104.5 }));
          tg.appendChild(el('line', { x1: 60.4, y1: 106.5, x2: 65.6, y2: 106.5 }));
          tg.appendChild(el('line', { x1: 61.8, y1: 108.5, x2: 64.2, y2: 108.5 }));
          g.appendChild(tg);
        }
      });

      // Cartucho Removível (Refil) Central com Faixas Laranja Classe II
      g.appendChild(el('rect', { x: 12, y: 26, width: 62, height: 68, rx: 2, fill: 'url(#steck-body)', stroke: '#cbd5e1', 'stroke-width': 1 }));
      g.appendChild(el('rect', { x: 12, y: 26, width: 62, height: 4.2, rx: 1.2, fill: 'url(#dps-orange)' }));
      g.appendChild(el('rect', { x: 12, y: 89.8, width: 62, height: 4.2, rx: 1.2, fill: 'url(#dps-orange)' }));

      // Serigrafia Técnica STECK DPS Classe II
      g.appendChild(el('text', { x: 43, y: 39.2, 'text-anchor': 'middle', fill: '#dc2626', 'font-size': 10.5, 'font-weight': 900, 'letter-spacing': 0.8 }, 'STECK'));
      g.appendChild(el('text', { x: 16, y: 46, 'text-anchor': 'start', fill: '#c2410c', 'font-size': 6.8, 'font-weight': 900 }, 'DPS'));
      g.appendChild(el('text', { x: 43, y: 46, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 6.2, 'font-weight': 900 }, 'CL. II'));
      g.appendChild(el('text', { x: 70, y: 46, 'text-anchor': 'end', fill: '#374151', 'font-size': 6.6, 'font-weight': 800 }, '1P'));

      // Janela Indicadora Mecânica (Verde = OK / Vermelho = Trocar Refil)
      g.appendChild(el('rect', { x: 24, y: 49, width: 38, height: 13.5, rx: 2.2, fill: '#1f2937', stroke: '#9ca3af', 'stroke-width': 0.8 }));
      d.win = el('rect', { x: 25.8, y: 50.8, width: 34.4, height: 9.9, rx: 1.4, fill: 'url(#dps-ok)' });
      g.appendChild(d.win);
      g.appendChild(el('line', { x1: 27.5, y1: 52, x2: 58.5, y2: 52, stroke: '#ffffff', 'stroke-width': 0.8, opacity: 0.55 }));
      d.winTxt = el('text', { x: 43, y: 58, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 6.2, 'font-weight': 900, 'letter-spacing': 0.4 }, 'OK');
      g.appendChild(d.winTxt);

      // Especificações técnicas (esquerda)
      g.appendChild(el('text', { x: 15.5, y: 69, fill: '#4b5563', 'font-size': 4.5, 'font-weight': 700 }, 'Uc: 275V~'));
      g.appendChild(el('text', { x: 15.5, y: 74, fill: '#4b5563', 'font-size': 4.5, 'font-weight': 700 }, 'Imax: 20kA'));
      g.appendChild(el('text', { x: 15.5, y: 79, fill: '#4b5563', 'font-size': 4.3, 'font-weight': 700 }, 'Up: 1,5kV'));

      // Símbolo Varistor + Surto (direita)
      var vSch = el('g', { transform: 'translate(53, 64.5) scale(0.54)', fill: 'none', stroke: '#374151', 'stroke-width': 1.6 });
      vSch.appendChild(el('line', { x1: 12, y1: 0, x2: 12, y2: 7 }));
      vSch.appendChild(el('rect', { x: 7, y: 7, width: 10, height: 15, rx: 1 }));
      vSch.appendChild(el('polyline', { points: '4,20 9,20 15,9 20,9' }));
      vSch.appendChild(el('line', { x1: 12, y1: 22, x2: 12, y2: 29 }));
      vSch.appendChild(el('line', { x1: 7, y1: 29, x2: 17, y2: 29, stroke: '#15803d' }));
      vSch.appendChild(el('line', { x1: 9, y1: 31.5, x2: 15, y2: 31.5, stroke: '#15803d' }));
      g.appendChild(vSch);

      // Status inferior do cartucho
      d.st = el('text', { x: 43, y: 86.8, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 5.3, 'font-weight': 900 }, 'ATIVO • OK=SURTO');
      g.appendChild(d.st);
    } else if (c.tipo === 'barramento') {
      var ehTerra = c.props.papel === 'terra';
      g.appendChild(el('rect', { x: 0, y: 6, width: 144, height: 34, rx: 7, fill: ehTerra ? '#14532d' : '#0c4a6e', stroke: ehTerra ? '#22c55e' : '#38bdf8', 'stroke-width': 2.5 }));
      g.appendChild(el('line', { x1: 16, y1: 23, x2: 128, y2: 23, stroke: '#d97706', 'stroke-width': 8, 'stroke-linecap': 'round' }));
      g.appendChild(el('text', { x: 72, y: 2, 'text-anchor': 'middle', fill: ehTerra ? '#86efac' : '#7dd3fc', 'font-size': 9.5, 'font-weight': 900 }, ehTerra ? 'BARRAMENTO PE (TERRA)' : 'BARRAMENTO NEUTRO'));
    } else if (c.tipo === 'interruptor') {
      if (window.InterruptorSimplesModulo && typeof window.InterruptorSimplesModulo.montarInterruptorSVG === 'function') {
        var intMod = window.InterruptorSimplesModulo.montarInterruptorSVG({
          scale: 0.44, offsetX: 14, offsetY: -34,
          canInteract: function () {
            return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
          },
          onToggle: function (ligado) {
            c.estado.ligado = !!ligado;
            toast('Interruptor Simples ' + (c.estado.ligado ? 'LIGADO' : 'DESLIGADO') + '.', 'info', 2200);
            passoAgora(0.001);
          }
        });
        d.intMod = intMod;
        g.appendChild(intMod.group);
      }

      // Etiqueta discreta de estado no topo
      d.stBg = el('rect', { x: 15, y: -44, width: 60, height: 14, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#64748b', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 45, y: -34.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5.6, 'font-weight': 900 }, 'DESLIGADO');
      g.appendChild(d.st);
    } else if (c.tipo === 'gangorra') {
      // Terminais metálicos laterais (faston) ligados aos bornes A (0,44) e B (96,44)
      g.appendChild(el('line', { x1: 0, y1: 44, x2: 18, y2: 44, stroke: '#cbd5e1', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 78, y1: 44, x2: 96, y2: 44, stroke: '#cbd5e1', 'stroke-width': 6 }));
      // Presilhas laterais de encaixe do botão gangorra KCD1
      g.appendChild(el('path', { d: 'M16,20 L11,26 L16,32 M80,20 L85,26 L80,32', fill: 'none', stroke: '#475569', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
      // Moldura externa preta (bezel)
      g.appendChild(el('rect', { x: 16, y: 6, width: 64, height: 64, rx: 8, fill: 'url(#gng-bezel)', stroke: '#64748b', 'stroke-width': 2 }));
      g.appendChild(el('rect', { x: 23, y: 13, width: 50, height: 50, rx: 5, fill: '#090d16', stroke: '#1e293b', 'stroke-width': 1.5 }));
      // Tecla gangorra (rocker 3D vermelho-escuro/preto com marcação O / I)
      d.rocker = el('rect', { x: 26, y: 16, width: 44, height: 44, rx: 4, fill: 'url(#gng-off)', stroke: '#334155', 'stroke-width': 1.2 });
      g.appendChild(d.rocker);
      d.rkTop = el('rect', { x: 27, y: 17, width: 42, height: 7, rx: 2, fill: '#ffffff', opacity: 0.25 });
      d.rkBot = el('rect', { x: 27, y: 52, width: 42, height: 7, rx: 2, fill: '#000000', opacity: 0.45 });
      g.appendChild(d.rkTop);
      g.appendChild(d.rkBot);
      // Linha central do pivô da gangorra
      g.appendChild(el('line', { x1: 27, y1: 38, x2: 69, y2: 38, stroke: '#0f172a', 'stroke-width': 1.2, opacity: 0.7 }));
      // Símbolos I (liga) e O (desliga)
      d.symI = el('line', { x1: 48, y1: 22, x2: 48, y2: 31, stroke: '#f8fafc', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.65 });
      d.symO = el('circle', { cx: 48, cy: 49, r: 4.5, fill: 'none', stroke: '#f8fafc', 'stroke-width': 2.3, opacity: 0.95 });
      g.appendChild(d.symI);
      g.appendChild(d.symO);
      // Etiqueta de estado abaixo da moldura
      var rotGng = (c.props && c.props.rotulo) ? c.props.rotulo : 'GANGORRA';
      d.st = el('text', { x: 48, y: 83, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.8, 'font-weight': 900 }, rotGng + ' • O');
      g.appendChild(d.st);
    } else if (c.tipo === 'interruptor_duplo') {
      if (window.InterruptorDuploModulo && typeof window.InterruptorDuploModulo.montarInterruptorDuploSVG === 'function') {
        var duploMod = window.InterruptorDuploModulo.montarInterruptorDuploSVG({
          scale: 0.44, offsetX: 19, offsetY: -20,
          canInteract: function () {
            return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
          },
          onToggle: function (det) {
            c.estado.t1 = !!(det && det.estado ? det.estado.tecla1 : c.estado.t1);
            c.estado.t2 = !!(det && det.estado ? det.estado.tecla2 : c.estado.t2);
            toast('Interruptor Duplo — Tecla ' + det.tecla + ': ' + (det.ligado ? 'LIGADA' : 'DESLIGADA') + '.', 'info', 2200);
            passoAgora(0.001);
          }
        });
        d.duploMod = duploMod;
        g.appendChild(duploMod.group);
      }
      d.stBg = el('rect', { x: 14, y: -32, width: 72, height: 14, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#64748b', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 50, y: -22.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5.4, 'font-weight': 900 }, '1 OFF • 2 OFF');
      g.appendChild(d.st);
    } else if (c.tipo === 'threeway') {
      if (window.InterruptorSimplesModulo && typeof window.InterruptorSimplesModulo.montarParaleloSVG === 'function') {
        var twMod = window.InterruptorSimplesModulo.montarParaleloSVG({
          scale: 0.44, offsetX: 17, offsetY: -23,
          canInteract: function () {
            return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
          },
          onToggle: function (pos) {
            c.estado.pos = pos;
            toast('Paralelo (3-Way): posição ' + (pos === 0 ? 'C → A' : 'C → B') + '.', 'info', 2000);
            passoAgora(0.001);
          }
        });
        d.twMod = twMod;
        g.appendChild(twMod.group);
      }
      d.stBg = el('rect', { x: 18, y: -33, width: 60, height: 14, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#7c3aed', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 48, y: -23.5, 'text-anchor': 'middle', fill: '#c4b5fd', 'font-size': 5.6, 'font-weight': 900 }, 'C → A');
      g.appendChild(d.st);
    } else if (c.tipo === 'fourway') {
      if (window.InterruptorSimplesModulo && typeof window.InterruptorSimplesModulo.montarIntermediarioSVG === 'function') {
        var fwMod = window.InterruptorSimplesModulo.montarIntermediarioSVG({
          scale: 0.44, offsetX: 21, offsetY: -23,
          canInteract: function () {
            return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
          },
          onToggle: function (pos) {
            c.estado.pos = pos;
            toast('Intermediário (4-Way): ' + (pos === 0 ? 'RETO (═)' : 'CRUZADO (✕)') + '.', 'info', 2000);
            passoAgora(0.001);
          }
        });
        d.fwMod = fwMod;
        g.appendChild(fwMod.group);
      }
      d.stBg = el('rect', { x: 18, y: -33, width: 68, height: 14, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#0d9488', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 52, y: -23.5, 'text-anchor': 'middle', fill: '#5eead4', 'font-size': 5.6, 'font-weight': 900 }, 'RETO ═');
      g.appendChild(d.st);
    } else if (c.tipo === 'tomada') {
      if (window.TomadaModularModulo && typeof window.TomadaModularModulo.montarTomadaSVG === 'function') {
        var tomMod = window.TomadaModularModulo.montarTomadaSVG({
          scale: 0.44, offsetX: 22, offsetY: -21,
          corrente: c.props.In || 10,
          canInteract: function () {
            return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
          },
          onToggle: function () {
            operar(c);
          }
        });
        d.tomMod = tomMod;
        g.appendChild(tomMod.group);
      }

      d.stBg = el('rect', { x: 16, y: -32, width: 74, height: 14, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#64748b', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 53, y: -22.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5.6, 'font-weight': 900 }, 'TOMADA ' + (c.props.In || 10) + ' A');
      g.appendChild(d.st);
    } else if (c.tipo === 'lampada') {
      d.glow = el('circle', { cx: 50, cy: 42, r: 58, fill: 'url(#glow-lamp)', opacity: 0, 'pointer-events': 'none' });
      g.appendChild(d.glow);
      g.appendChild(el('line', { x1: 0, y1: 95, x2: 30, y2: 95, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 70, y1: 95, x2: 100, y2: 95, stroke: '#94a3b8', 'stroke-width': 6 }));
      d.bulb = el('circle', { cx: 50, cy: 42, r: 34, fill: '#fde047', 'fill-opacity': 0.12, stroke: '#cbd5e1', 'stroke-width': 3 });
      g.appendChild(d.bulb);
      d.fil = el('path', { d: 'M38,70 L42,48 L50,60 L58,48 L62,70', fill: 'none', stroke: '#94a3b8', 'stroke-width': 2.5 });
      g.appendChild(d.fil);
      g.appendChild(el('rect', { x: 30, y: 76, width: 40, height: 34, rx: 5, fill: '#94a3b8', stroke: '#475569', 'stroke-width': 2 }));
      g.appendChild(el('line', { x1: 30, y1: 88, x2: 70, y2: 88, stroke: '#64748b', 'stroke-width': 2 }));
      g.appendChild(el('line', { x1: 30, y1: 99, x2: 70, y2: 99, stroke: '#64748b', 'stroke-width': 2 }));
      d.st = el('text', { x: 50, y: 142, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 11, 'font-weight': 800 }, c.props.P + ' W • ' + c.props.vnom + ' V');
      g.appendChild(d.st);
    } else if (c.tipo === 'resistor') {
      g.appendChild(el('rect', { x: 4, y: 2, width: 60, height: 40, rx: 6, fill: 'rgba(0,0,0,0.001)' }));
      g.appendChild(el('line', { x1: 0, y1: 22, x2: 68, y2: 22, stroke: '#94a3b8', 'stroke-width': 2.8 }));
      g.appendChild(el('rect', { x: 16, y: 14, width: 36, height: 16, rx: 7, fill: '#d9b98a', stroke: '#78532d', 'stroke-width': 1.4 }));
      var fx = faixasResistor(c.props.valor);
      [23, 30, 37].forEach(function (x, i) { g.appendChild(el('rect', { x: x, y: 14, width: 4, height: 16, fill: fx[i] })); });
      g.appendChild(el('rect', { x: 44, y: 14, width: 3, height: 16, fill: '#d4af37' }));
      g.appendChild(el('text', { x: 34, y: 41, 'text-anchor': 'middle', fill: '#fde68a', 'font-size': 9.5, 'font-weight': 900 }, fmtR(c.props.valor)));
    } else if (c.tipo === 'led_vermelho') {
      g.appendChild(el('rect', { x: 4, y: 2, width: 40, height: 68, rx: 6, fill: 'rgba(0,0,0,0.001)' }));
      // Halo radial leve (sem feGaussianBlur, seguro para Smart TV/Projetor)
      d.glow = el('circle', { cx: 24, cy: 17, r: 26, fill: 'url(#glow-led-red)', opacity: 0, 'pointer-events': 'none' });
      g.appendChild(d.glow);
      // Duas pernas paralelas saindo por baixo: Anodo (+) MAIS LONGA à esquerda, Catodo (−) MAIS CURTA à direita
      g.appendChild(el('line', { x1: 18, y1: 29, x2: 18, y2: 60, stroke: '#cbd5e1', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      g.appendChild(el('line', { x1: 30, y1: 29, x2: 30, y2: 46, stroke: '#94a3b8', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      // Cúpula epóxi vermelha 5mm em pé (formato real de LED de placa)
      d.dome = el('path', {
        d: 'M14,27 L14,16 A10,10 0 0,1 34,16 L34,27 Z',
        fill: 'url(#led-red-off)', stroke: '#f87171', 'stroke-width': 1.4
      });
      g.appendChild(d.dome);
      // Base/flange do LED 5mm com lado direito (Catodo −) reto/chanfrado
      g.appendChild(el('path', { d: 'M11.5,26.5 L35,26.5 L35,29.8 L11.5,29.8 Z', fill: '#7f1d1d', stroke: '#ef4444', 'stroke-width': 1 }));
      // Estrutura interna metálica (poste fino do anodo à esquerda, bigorna/copa maior do catodo à direita)
      d.intern = el('path', { d: 'M18,26 L18,17 L21,17 M30,26 L30,19 L25,15 L25,21 L30,21', fill: 'none', stroke: '#450a0a', 'stroke-width': 1.5, opacity: 0.7 });
      g.appendChild(d.intern);
      // Núcleo luminoso central (aparece quando o LED acende)
      d.core = el('ellipse', { cx: 24, cy: 17, rx: 6, ry: 7, fill: '#fef2f2', opacity: 0, 'pointer-events': 'none' });
      g.appendChild(d.core);
      // Reflexo especular da cúpula de epóxi
      g.appendChild(el('path', { d: 'M17,15 A7,7 0 0,1 22,9.5', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.5 }));
      // Etiqueta compacta abaixo das pernas
      var rotLed = (c.props && c.props.rotulo) ? c.props.rotulo : 'LED 5mm';
      d.st = el('text', { x: 24, y: 72, 'text-anchor': 'middle', fill: '#fca5a5', 'font-size': 7.8, 'font-weight': 900 }, rotLed);
      g.appendChild(d.st);
    } else if (c.tipo === 'diodo_1n4007') {
      g.appendChild(el('rect', { x: 4, y: 2, width: 60, height: 38, rx: 6, fill: 'rgba(0,0,0,0.001)' }));
      // Terminais axiais metálicos compactos (A à esquerda, K à direita)
      g.appendChild(el('line', { x1: 0, y1: 16, x2: 68, y2: 16, stroke: '#cbd5e1', 'stroke-width': 2.6 }));
      // Corpo cilíndrico preto DO-41 compacto para placa eletrônica
      d.body = el('rect', { x: 16, y: 8, width: 36, height: 16, rx: 3, fill: 'url(#dio-body)', stroke: '#64748b', 'stroke-width': 1.2 });
      g.appendChild(d.body);
      // Faixa prata do Catodo (K) na extremidade direita
      g.appendChild(el('rect', { x: 43, y: 8.6, width: 5.5, height: 14.8, fill: 'url(#dio-band)' }));
      // Reflexo sutil superior do encapsulamento
      g.appendChild(el('line', { x1: 18, y1: 10.5, x2: 50, y2: 10.5, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.22 }));
      // Gravação "1N4007" no corpo
      g.appendChild(el('text', { x: 29.5, y: 18.4, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 6.6, 'font-weight': 900, 'letter-spacing': 0.2 }, '1N4007'));
      // Indicador discreto de condução
      d.ind = el('circle', { cx: 10, cy: 9, r: 2.2, fill: '#22c55e', opacity: 0 });
      g.appendChild(d.ind);
      // Etiqueta compacta abaixo do corpo
      d.st = el('text', { x: 34, y: 37, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 8, 'font-weight': 900 }, '1N4007');
      g.appendChild(d.st);
    } else if (c.tipo === 'conector_cn1_lac13' || c.tipo === 'conector_cn2_lac13') {
      var isCn1 = c.tipo === 'conector_cn1_lac13';
      var pinosCon = isCn1
        ? [
            { id: 'AC2', y: 38,  cor: '#38bdf8' },
            { id: 'AC1', y: 66,  cor: '#b45309' },
            { id: 'CCW', y: 94,  cor: '#ef4444' },
            { id: 'CW',  y: 122, cor: '#facc15' },
            { id: 'BRK', y: 150, cor: '#f472b6' }
          ]
        : [
            { id: 'PMP', y: 36,  cor: '#c084fc' },
            { id: 'CLD', y: 62,  cor: '#f8fafc' },
            { id: 'SFT', y: 88,  cor: '#f97316' },
            { id: 'ECO', y: 114, cor: '#c084fc' },
            { id: 'IN0', y: 140, cor: '#facc15' },
            { id: 'IN1', y: 166, cor: '#38bdf8' },
            { id: 'LID', y: 192, cor: '#94a3b8' },
            { id: 'HT2', y: 218, cor: '#64748b' },
            { id: 'TMR', y: 244, cor: '#38bdf8' },
            { id: 'HT1', y: 270, cor: '#64748b' },
            { id: 'PRS', y: 296, cor: '#374151' }
          ];
      var hBody = isCn1 ? 142 : 292;
      // Título superior do conector
      g.appendChild(el('rect', { x: 6, y: 2, width: 100, height: 18, rx: 5, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 1.2 }));
      g.appendChild(el('text', { x: 56, y: 14, 'text-anchor': 'middle', fill: '#7dd3fc', 'font-size': 8.2, 'font-weight': 900 }, isCn1 ? 'CN1 • 5 PINOS' : 'CN2 • 11 PINOS'));
      // Metade esquerda: Conector MACHO (Giga de Testes)
      d.macho = el('g', {});
      d.macho.appendChild(el('rect', { x: 10, y: 24, width: 45, height: hBody, rx: 6, fill: '#f1f5f9', stroke: '#64748b', 'stroke-width': 1.5 }));
      d.macho.appendChild(el('text', { x: 32, y: 31.5, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 5.6, 'font-weight': 900 }, 'MACHO'));
      // Metade direita: Conector FÊMEA (Chicote LAC13)
      d.femea = el('g', {});
      d.femea.appendChild(el('rect', { x: 57, y: 24, width: 45, height: hBody, rx: 6, fill: '#cbd5e1', stroke: '#475569', 'stroke-width': 1.5 }));
      d.femea.appendChild(el('text', { x: 79, y: 31.5, 'text-anchor': 'middle', fill: '#334155', 'font-size': 5.6, 'font-weight': 900 }, 'FÊMEA'));
      // Pinos, contatos metálicos e rótulos
      d.pontes = el('g', {});
      pinosCon.forEach(function (pn) {
        d.macho.appendChild(el('line', { x1: 0, y1: pn.y, x2: 14, y2: pn.y, stroke: '#94a3b8', 'stroke-width': 2.2 }));
        d.femea.appendChild(el('line', { x1: 98, y1: pn.y, x2: 112, y2: pn.y, stroke: '#94a3b8', 'stroke-width': 2.2 }));
        d.pontes.appendChild(el('line', { x1: 50, y1: pn.y, x2: 62, y2: pn.y, stroke: '#eab308', 'stroke-width': 3.2 }));
        d.macho.appendChild(el('circle', { cx: 18, cy: pn.y, r: 3, fill: pn.cor, stroke: '#0f172a', 'stroke-width': 0.8 }));
        d.macho.appendChild(el('text', { x: 24, y: pn.y + 3, fill: '#0f172a', 'font-size': 7.5, 'font-weight': 900 }, pn.id));
        d.femea.appendChild(el('text', { x: 86, y: pn.y + 3, 'text-anchor': 'end', fill: '#1e293b', 'font-size': 7.2, 'font-weight': 800 }, pn.id));
        d.femea.appendChild(el('circle', { cx: 94, cy: pn.y, r: 3, fill: pn.cor, stroke: '#0f172a', 'stroke-width': 0.8 }));
      });
      g.appendChild(d.macho);
      g.appendChild(d.femea);
      g.appendChild(d.pontes);
      // Status inferior (Plugado / Desplugado)
      var ySt = isCn1 ? 181 : 331;
      d.st = el('text', { x: 56, y: ySt, 'text-anchor': 'middle', fill: '#4ade80', 'font-size': 8.2, 'font-weight': 900 }, 'PLUGADO (OK)');
      g.appendChild(d.st);
    } else if (c.tipo === 'chuveiro') {
      g.appendChild(el('line', { x1: 26, y1: 0, x2: 26, y2: 18, stroke: '#ef4444', 'stroke-width': 5 }));
      g.appendChild(el('line', { x1: 63, y1: 0, x2: 63, y2: 18, stroke: '#38bdf8', 'stroke-width': 5 }));
      g.appendChild(el('line', { x1: 100, y1: 0, x2: 100, y2: 18, stroke: '#22c55e', 'stroke-width': 5 }));
      // Corpo do chuveiro
      g.appendChild(el('rect', { x: 10, y: 18, width: 106, height: 76, rx: 16, fill: '#f8fafc', stroke: '#64748b', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 63, y: 36, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 9.5, 'font-weight': 900 }, 'CHUVEIRO'));
      g.appendChild(el('text', { x: 63, y: 49, 'text-anchor': 'middle', fill: '#475569', 'font-size': 8.5, 'font-weight': 800 }, c.props.vnom + ' V • 5500W'));
      d.badge = el('rect', { x: 20, y: 57, width: 86, height: 24, rx: 6, fill: '#334155' });
      g.appendChild(d.badge);
      d.st = el('text', { x: 63, y: 73, 'text-anchor': 'middle', fill: '#fff', 'font-size': 8.2, 'font-weight': 900 }, 'DESLIGADO');
      g.appendChild(d.st);
      // Jatos de água
      d.agua = el('g', { opacity: 0 });
      [30, 46, 63, 80, 96].forEach(function (x) {
        d.agua.appendChild(el('line', { x1: x, y1: 98, x2: x, y2: 130, stroke: '#38bdf8', 'stroke-width': 3, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round' }));
      });
      g.appendChild(d.agua);
      d.fugaTag = el('text', { x: 63, y: 144, 'text-anchor': 'middle', fill: '#f87171', 'font-size': 9.5, 'font-weight': 900, display: 'none' }, '⚡ FUGA ATIVA!');
      g.appendChild(d.fugaTag);
    } else if (c.tipo === 'pulsador') {
      // Terminais laterais ligados aos bornes A (0,45) e B (90,45)
      g.appendChild(el('line', { x1: 0, y1: 45, x2: 14, y2: 45, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 76, y1: 45, x2: 90, y2: 45, stroke: '#94a3b8', 'stroke-width': 6 }));

      // Espelho 4x2 Exatronic idêntico ao interruptor simples
      g.appendChild(el('rect', { x: 13, y: -3, width: 64, height: 96, rx: 3, fill: 'url(#exa-plate)', stroke: '#94a3b8', 'stroke-width': 1.2 }));
      g.appendChild(el('line', { x1: 14.5, y1: -2, x2: 75.5, y2: -2, stroke: '#ffffff', 'stroke-width': 0.9, opacity: 0.9 }));
      g.appendChild(el('line', { x1: 14.5, y1: 92, x2: 75.5, y2: 92, stroke: '#94a3b8', 'stroke-width': 0.9, opacity: 0.55 }));

      // Marca em relevo "exatronic"
      g.appendChild(el('text', { x: 29.7, y: 4.3, fill: '#9ca3af', 'font-size': 4.4, 'font-weight': 700, 'letter-spacing': 0.2, opacity: 0.7 }, 'exatronic'));
      g.appendChild(el('text', { x: 30.2, y: 4.8, fill: '#ffffff', 'font-size': 4.4, 'font-weight': 700, 'letter-spacing': 0.2, opacity: 0.95 }, 'exatronic'));

      // Parafusos Cromados Superior e Inferior
      [{ cy: 13, ang: -12 }, { cy: 77, ang: 23 }].forEach(function (sc) {
        var sg = el('g', { transform: 'rotate(' + sc.ang + ' 45 ' + sc.cy + ')' });
        sg.appendChild(el('circle', { cx: 45, cy: sc.cy, r: 3.4, fill: 'url(#exa-screw)', stroke: '#64748b', 'stroke-width': 0.6 }));
        sg.appendChild(el('rect', { x: 44.55, y: sc.cy - 2.5, width: 0.9, height: 5, fill: '#1e293b' }));
        sg.appendChild(el('rect', { x: 42.6, y: sc.cy - 0.4, width: 4.8, height: 0.8, fill: '#1e293b' }));
        g.appendChild(sg);
      });

      // Moldura Central + Cavidade da Tecla
      g.appendChild(el('rect', { x: 34.5, y: 25.5, width: 21, height: 39, rx: 2.5, fill: 'url(#exa-bezel)', stroke: '#9ca3af', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 36.8, y: 27.8, width: 16.4, height: 34.4, rx: 1.5, fill: '#334155' }));

      // Tecla Pulsadora 3D (Rocker com mola)
      d.rocker = el('rect', { x: 37.8, y: 28.8, width: 14.4, height: 32.4, rx: 1.2, fill: 'url(#exa-rocker-off)', stroke: '#cbd5e1', 'stroke-width': 0.6 });
      g.appendChild(d.rocker);
      d.rkTop = el('rect', { x: 38.1, y: 29.1, width: 13.8, height: 3.8, rx: 0.8, fill: '#ffffff', opacity: 0.85 });
      d.rkBot = el('rect', { x: 38.1, y: 57.1, width: 13.8, height: 3.8, rx: 0.8, fill: '#0f172a', opacity: 0.25 });
      g.appendChild(d.rkTop);
      g.appendChild(d.rkBot);

      // Desenho gravado de um sino no botão indicando campainha
      d.sinoIco = el('g', { transform: 'translate(45, 45.2)', fill: 'none', stroke: '#475569', 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      d.sinoIco.appendChild(el('path', { d: 'M -3.8,2.6 L 3.8,2.6 C 3.2,1.6 3.0,0.4 3.0,-1.0 C 3.0,-2.8 1.7,-4.1 0,-4.1 C -1.7,-4.1 -3.0,-2.8 -3.0,-1.0 C -3.0,0.4 -3.2,1.6 -3.8,2.6 Z' }));
      d.sinoIco.appendChild(el('line', { x1: 0, y1: -5.1, x2: 0, y2: -4.1 }));
      d.sinoIco.appendChild(el('path', { d: 'M -1.1,2.9 A 1.2,1.2 0 0 0 1.1,2.9' }));
      g.appendChild(d.sinoIco);

      // Etiqueta discreta de estado na base do espelho
      d.st = el('text', { x: 45, y: 89.2, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 5.6, 'font-weight': 900 }, 'SOLTO');
      g.appendChild(d.st);
    } else if (c.tipo === 'boia') {
      if (window.EletroboiaModulo && typeof window.EletroboiaModulo.montarEletroboiaSVG === 'function') {
        var ebMod = window.EletroboiaModulo.montarEletroboiaSVG({
          width: 168, height: 124,
          papel: c.props.papel || 'caixa'
        });
        d.ebMod = ebMod;
        g.appendChild(ebMod.group);
      }
    } else if (c.tipo === 'campainha') {
      // Terminais laterais ligados aos bornes A (0,72) e B (96,72)
      g.appendChild(el('line', { x1: 0, y1: 72, x2: 16, y2: 72, stroke: '#94a3b8', 'stroke-width': 5.5 }));
      g.appendChild(el('line', { x1: 80, y1: 72, x2: 96, y2: 72, stroke: '#94a3b8', 'stroke-width': 5.5 }));

      // Espelho 4x2 Ilumi (cantos arredondados e bordas suavemente chanfradas)
      g.appendChild(el('rect', { x: 15, y: 1, width: 66, height: 98, rx: 4.5, fill: 'url(#ilumi-plate)', stroke: '#9ca3af', 'stroke-width': 1.2 }));
      g.appendChild(el('line', { x1: 18, y1: 2.2, x2: 78, y2: 2.2, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.92 }));
      g.appendChild(el('line', { x1: 18, y1: 97.8, x2: 78, y2: 97.8, stroke: '#94a3b8', 'stroke-width': 1, opacity: 0.55 }));

      // Parafusos Cromados Superior e Inferior em cavidade circular
      [{ cy: 19.5, ang: 18 }, { cy: 76.5, ang: -24 }].forEach(function (sc) {
        g.appendChild(el('circle', { cx: 48, cy: sc.cy, r: 4.6, fill: 'url(#steck-recess)', stroke: '#cbd5e1', 'stroke-width': 0.5 }));
        var sg = el('g', { transform: 'rotate(' + sc.ang + ' 48 ' + sc.cy + ')' });
        sg.appendChild(el('circle', { cx: 48, cy: sc.cy, r: 3.4, fill: 'url(#exa-screw)', stroke: '#64748b', 'stroke-width': 0.6 }));
        sg.appendChild(el('rect', { x: 47.55, y: sc.cy - 2.4, width: 0.9, height: 4.8, fill: '#1e293b' }));
        sg.appendChild(el('rect', { x: 45.6, y: sc.cy - 0.4, width: 4.8, height: 0.8, fill: '#1e293b' }));
        g.appendChild(sg);
      });

      // Grade Acústica Circular Central com Aletas Horizontais (vibra ao tocar)
      d.sino = el('g');
      d.sino.appendChild(el('circle', { cx: 48, cy: 48, r: 16.8, fill: '#d1d5db', stroke: '#9ca3af', 'stroke-width': 1.4 }));
      d.sino.appendChild(el('circle', { cx: 48, cy: 48, r: 15, fill: 'url(#ilumi-grille)', stroke: '#f8fafc', 'stroke-width': 0.9 }));
      [-10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2].forEach(function (dy) {
        var half = Math.sqrt(Math.max(0, 14.1 * 14.1 - dy * dy)) - 0.6;
        if (half <= 2) return;
        // Fresta escura superior + lâmina branca inferior (efeito veneziana 3D)
        d.sino.appendChild(el('line', { x1: 48 - half, y1: 48 + dy - 0.8, x2: 48 + half, y2: 48 + dy - 0.8, stroke: '#334155', 'stroke-width': 1.15 }));
        d.sino.appendChild(el('line', { x1: 48 - half, y1: 48 + dy + 0.5, x2: 48 + half, y2: 48 + dy + 0.5, stroke: '#ffffff', 'stroke-width': 1.1, opacity: 0.92 }));
      });
      // Ondas sonoras douradas visíveis apenas quando TOCANDO
      d.ondas = el('g', { display: 'none', fill: 'none', stroke: '#f59e0b', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
      d.ondas.appendChild(el('path', { d: 'M 28,42 A 22,22 0 0 0 28,54' }));
      d.ondas.appendChild(el('path', { d: 'M 24,39 A 26,26 0 0 0 24,57', opacity: 0.7 }));
      d.ondas.appendChild(el('path', { d: 'M 68,42 A 22,22 0 0 1 68,54' }));
      d.ondas.appendChild(el('path', { d: 'M 72,39 A 26,26 0 0 1 72,57', opacity: 0.7 }));
      d.sino.appendChild(d.ondas);
      g.appendChild(d.sino);

      // Marca em relevo "iLumi" no canto inferior direito
      g.appendChild(el('text', { x: 64.7, y: 88.2, 'text-anchor': 'middle', fill: '#9ca3af', 'font-size': 6.2, 'font-weight': 900, 'letter-spacing': 0.2, opacity: 0.55 }, 'iLumi'));
      g.appendChild(el('text', { x: 65.2, y: 88.6, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 6.2, 'font-weight': 900, 'letter-spacing': 0.2, opacity: 0.92 }, 'iLumi'));
      g.appendChild(el('path', { d: 'M 58.5,89.4 Q 65,91.8 71.5,89.4', fill: 'none', stroke: '#cbd5e1', 'stroke-width': 0.7, opacity: 0.8 }));

      // Status discreto na base do espelho
      d.st = el('text', { x: 48, y: 95.8, 'text-anchor': 'middle', fill: '#475569', 'font-size': 5.3, 'font-weight': 900 }, 'CAMPAINHA');
      g.appendChild(d.st);
    } else if (c.tipo === 'motor') {
      g.appendChild(el('line', { x1: 26, y1: 0, x2: 26, y2: 16, stroke: '#ef4444', 'stroke-width': 5 }));
      g.appendChild(el('line', { x1: 64, y1: 0, x2: 64, y2: 16, stroke: '#38bdf8', 'stroke-width': 5 }));
      g.appendChild(el('line', { x1: 102, y1: 0, x2: 102, y2: 16, stroke: '#22c55e', 'stroke-width': 5 }));
      g.appendChild(el('rect', { x: 8, y: 16, width: 112, height: 112, rx: 14, fill: '#1e3a5f', stroke: '#38bdf8', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 64, y: 31, 'text-anchor': 'middle', fill: '#e0f2fe', 'font-size': 8.5, 'font-weight': 900 }, 'MOTOR BOMBA 1CV'));
      // Rotor giratório
      g.appendChild(el('circle', { cx: 64, cy: 70, r: 28, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 2.5 }));
      d.rotor = el('g');
      d.rotor.appendChild(el('line', { x1: 42, y1: 70, x2: 86, y2: 70, stroke: '#38bdf8', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      d.rotor.appendChild(el('line', { x1: 64, y1: 48, x2: 64, y2: 92, stroke: '#38bdf8', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      d.rotor.appendChild(el('circle', { cx: 64, cy: 70, r: 7, fill: '#fde047' }));
      g.appendChild(d.rotor);
      d.st = el('text', { x: 64, y: 114, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'font-weight': 900 }, 'PARADO');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 64, y: 124, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 7.2, 'font-weight': 700 }, c.props.vnom + ' V • ' + c.props.P + ' W'));
    } else if (c.tipo === 'valvula') {
      g.appendChild(el('line', { x1: 0, y1: 55, x2: 12, y2: 55, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 104, y1: 55, x2: 116, y2: 55, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 12, y: 8, width: 92, height: 94, rx: 10, fill: '#1e293b', stroke: '#38bdf8', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 58, y: 24, 'text-anchor': 'middle', fill: '#7dd3fc', 'font-size': 8.2, 'font-weight': 900 }, 'VÁLVULA ÁGUA'));
      g.appendChild(el('rect', { x: 32, y: 31, width: 52, height: 26, rx: 5, fill: '#0284c7', stroke: '#7dd3fc', 'stroke-width': 2 }));
      g.appendChild(el('text', { x: 58, y: 48, 'text-anchor': 'middle', fill: '#fff', 'font-size': 8.5, 'font-weight': 900 }, c.props.vnom + ' V'));
      d.agua = el('g', { opacity: 0 });
      [44, 58, 72].forEach(function (ax) {
        d.agua.appendChild(el('line', { x1: ax, y1: 60, x2: ax, y2: 76, stroke: '#38bdf8', 'stroke-width': 3.5, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round' }));
      });
      g.appendChild(d.agua);
      d.st = el('text', { x: 58, y: 92, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8, 'font-weight': 900 }, 'FECHADA');
      g.appendChild(d.st);
    } else if (c.tipo === 'valvula_dupla_lac13') {
      // Corpo interno em Y translúcido
      g.appendChild(el('path', { d: 'M 54 32 L 84 32 L 90 50 L 98 84 L 82 84 L 69 60 L 56 84 L 40 84 L 48 50 Z', fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      // Entrada roscada 3/4" BSP + filtro PP rosa
      g.appendChild(el('rect', { x: 52, y: 3, width: 34, height: 24, rx: 3, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      g.appendChild(el('rect', { x: 56, y: 7, width: 26, height: 18, rx: 2, fill: 'url(#vd-pink)' }));
      [8, 12, 16, 20].forEach(function (ry) {
        g.appendChild(el('line', { x1: 51, y1: ry, x2: 87, y2: ry - 1, stroke: '#cbd5e1', 'stroke-width': 1.2, opacity: 0.85 }));
      });
      g.appendChild(el('rect', { x: 48, y: 25, width: 42, height: 7, rx: 3.5, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      g.appendChild(el('text', { x: 69, y: 21, 'text-anchor': 'middle', fill: '#ffe4e6', 'font-size': 5.2, 'font-weight': 900 }, 'PP'));

      // Saídas inferiores (Sabão CLD esq / Amaciante SFT dir)
      g.appendChild(el('rect', { x: 39, y: 81, width: 17, height: 22, rx: 2.5, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      d.wIntL = el('rect', { x: 43, y: 81, width: 9, height: 22, rx: 1.5, fill: '#0ea5e9', opacity: 0.18 });
      g.appendChild(d.wIntL);
      g.appendChild(el('rect', { x: 82, y: 81, width: 17, height: 22, rx: 2.5, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      d.wIntR = el('rect', { x: 86, y: 81, width: 9, height: 22, rx: 1.5, fill: '#0ea5e9', opacity: 0.18 });
      g.appendChild(d.wIntR);
      // Fluxos de água animados (CLD e SFT)
      d.aguaL = el('line', { x1: 47.5, y1: 103, x2: 47.5, y2: 120, stroke: '#38bdf8', 'stroke-width': 4, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round', display: 'none' });
      d.aguaR = el('line', { x1: 90.5, y1: 103, x2: 90.5, y2: 120, stroke: '#38bdf8', 'stroke-width': 4, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round', display: 'none' });
      g.appendChild(d.aguaL); g.appendChild(d.aguaR);

      // Terminais Faston dourados (CLD/COM_CLD esq e SFT/COM_SFT dir)
      g.appendChild(el('rect', { x: 0, y: 38, width: 19, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 0, y: 70, width: 19, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 119, y: 38, width: 19, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 119, y: 70, width: 19, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));

      // Bobina Esquerda (Sabão CLD)
      d.glowL = el('rect', { x: 17, y: 34, width: 44, height: 50, rx: 6, fill: 'none', stroke: '#38bdf8', 'stroke-width': 2.5, opacity: 0 });
      g.appendChild(d.glowL);
      g.appendChild(el('rect', { x: 19, y: 36, width: 40, height: 46, rx: 4.5, fill: 'url(#vd-coil)', stroke: '#475569', 'stroke-width': 1 }));
      d.faultL = el('rect', { x: 19, y: 36, width: 40, height: 46, rx: 4.5, fill: '#ef4444', opacity: 0 });
      g.appendChild(d.faultL);
      g.appendChild(el('circle', { cx: 39, cy: 59, r: 12, fill: '#cbd5e1', stroke: '#1e293b', 'stroke-width': 1.2 }));
      g.appendChild(el('path', { d: 'M 36.5 52 H 41.5 V 56.5 H 46 V 61.5 H 41.5 V 66 H 36.5 V 61.5 H 32 V 56.5 H 36.5 Z', fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.7 }));

      // Bobina Direita (Amaciante SFT)
      d.glowR = el('rect', { x: 77, y: 34, width: 44, height: 50, rx: 6, fill: 'none', stroke: '#38bdf8', 'stroke-width': 2.5, opacity: 0 });
      g.appendChild(d.glowR);
      g.appendChild(el('rect', { x: 79, y: 36, width: 40, height: 46, rx: 4.5, fill: 'url(#vd-coil)', stroke: '#475569', 'stroke-width': 1 }));
      d.faultR = el('rect', { x: 79, y: 36, width: 40, height: 46, rx: 4.5, fill: '#ef4444', opacity: 0 });
      g.appendChild(d.faultR);
      g.appendChild(el('circle', { cx: 99, cy: 59, r: 12, fill: '#cbd5e1', stroke: '#1e293b', 'stroke-width': 1.2 }));
      g.appendChild(el('path', { d: 'M 96.5 52 H 101.5 V 56.5 H 106 V 61.5 H 101.5 V 66 H 96.5 V 61.5 H 92 V 56.5 H 96.5 Z', fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.7 }));

      // Badge de status inferior
      d.stBg = el('rect', { x: 16, y: 105, width: 106, height: 15, rx: 6, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 69, y: 115.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 6.8, 'font-weight': 900 }, 'VÁLV. DUPLA ' + c.props.vnom + 'V');
      g.appendChild(d.st);
    } else if (c.tipo === 'valvula_simples_cwh11') {
      // Corpo interno 1 via translúcido (mesmo design realista da válvula dupla)
      g.appendChild(el('path', { d: 'M 47 32 L 77 32 L 77 50 L 75 84 L 49 84 L 47 50 Z', fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      // Entrada roscada 3/4" BSP + filtro PP rosa
      g.appendChild(el('rect', { x: 45, y: 3, width: 34, height: 24, rx: 3, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      g.appendChild(el('rect', { x: 49, y: 7, width: 26, height: 18, rx: 2, fill: 'url(#vd-pink)' }));
      [8, 12, 16, 20].forEach(function (ry) {
        g.appendChild(el('line', { x1: 44, y1: ry, x2: 80, y2: ry - 1, stroke: '#cbd5e1', 'stroke-width': 1.2, opacity: 0.85 }));
      });
      g.appendChild(el('rect', { x: 41, y: 25, width: 42, height: 7, rx: 3.5, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      g.appendChild(el('text', { x: 62, y: 21, 'text-anchor': 'middle', fill: '#ffe4e6', 'font-size': 5.2, 'font-weight': 900 }, 'PP'));

      // Saída inferior única (Principal)
      g.appendChild(el('rect', { x: 53, y: 81, width: 18, height: 22, rx: 2.5, fill: 'url(#vd-frosted)', stroke: '#94a3b8', 'stroke-width': 1 }));
      d.wInt = el('rect', { x: 57, y: 81, width: 10, height: 22, rx: 1.5, fill: '#0ea5e9', opacity: 0.18 });
      g.appendChild(d.wInt);
      d.agua = el('line', { x1: 62, y1: 103, x2: 62, y2: 120, stroke: '#38bdf8', 'stroke-width': 4.2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round', display: 'none' });
      g.appendChild(d.agua);

      // 2 Terminais Faston dourados (V1 e COM/N à esquerda)
      g.appendChild(el('rect', { x: 0, y: 38, width: 21, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 0, y: 70, width: 21, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#854d0e', 'stroke-width': 0.9 }));

      // Bobina Solenoide Única (Principal)
      d.glow = el('rect', { x: 19, y: 34, width: 46, height: 50, rx: 6, fill: 'none', stroke: '#38bdf8', 'stroke-width': 2.5, opacity: 0 });
      g.appendChild(d.glow);
      g.appendChild(el('rect', { x: 21, y: 36, width: 42, height: 46, rx: 4.5, fill: 'url(#vd-coil)', stroke: '#475569', 'stroke-width': 1 }));
      d.fault = el('rect', { x: 21, y: 36, width: 42, height: 46, rx: 4.5, fill: '#ef4444', opacity: 0 });
      g.appendChild(d.fault);
      g.appendChild(el('circle', { cx: 42, cy: 59, r: 12, fill: '#cbd5e1', stroke: '#1e293b', 'stroke-width': 1.2 }));
      g.appendChild(el('path', { d: 'M 39.5 52 H 44.5 V 56.5 H 49 V 61.5 H 44.5 V 66 H 39.5 V 61.5 H 35 V 56.5 H 39.5 Z', fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.7 }));

      // Badge de status inferior
      d.stBg = el('rect', { x: 4, y: 105, width: 100, height: 15, rx: 6, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 54, y: 115.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 6.6, 'font-weight': 900 }, 'VÁLV. SIMPLES ' + c.props.vnom + 'V');
      g.appendChild(d.st);
    } else if (c.tipo === 'eletrobomba') {
      g.appendChild(el('line', { x1: 0, y1: 60, x2: 12, y2: 60, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 110, y1: 60, x2: 122, y2: 60, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 12, y: 8, width: 98, height: 104, rx: 12, fill: '#1e293b', stroke: '#0ea5e9', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 61, y: 24, 'text-anchor': 'middle', fill: '#7dd3fc', 'font-size': 8, 'font-weight': 900 }, 'ELETROBOMBA'));
      g.appendChild(el('circle', { cx: 61, cy: 58, r: 22, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 2.5 }));
      d.helice = el('g', {});
      d.helice.appendChild(el('line', { x1: 45, y1: 58, x2: 77, y2: 58, stroke: '#38bdf8', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      d.helice.appendChild(el('line', { x1: 61, y1: 42, x2: 61, y2: 74, stroke: '#38bdf8', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      d.helice.appendChild(el('circle', { cx: 61, cy: 58, r: 5, fill: '#fde047' }));
      g.appendChild(d.helice);
      d.st = el('text', { x: 61, y: 95, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8, 'font-weight': 900 }, 'PARADA');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 61, y: 106, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 7, 'font-weight': 700 }, c.props.vnom + ' V • DRENO'));
    } else if (c.tipo === 'bomba_emicol_lac13') {
      // Terminais Faston laterais (PMP esq / COM dir)
      g.appendChild(el('line', { x1: 0, y1: 60, x2: 14, y2: 60, stroke: '#38bdf8', 'stroke-width': 5 }));
      g.appendChild(el('line', { x1: 118, y1: 60, x2: 132, y2: 60, stroke: '#e2e8f0', 'stroke-width': 5 }));
      // Bloco traseiro do estator (esquerda) com etiqueta Emicol
      g.appendChild(el('path', { d: 'M 10 54 L 48 48 L 48 102 L 12 100 Q 10 100 10 96 Z', fill: 'url(#emi-dark)', stroke: '#111827', 'stroke-width': 1.2 }));
      g.appendChild(el('rect', { x: 15, y: 59, width: 24, height: 34, rx: 2, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 0.7 }));
      g.appendChild(el('rect', { x: 18, y: 62, width: 18, height: 7, rx: 1, fill: 'none', stroke: '#0f172a', 'stroke-width': 0.8 }));
      g.appendChild(el('text', { x: 27, y: 67.5, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 4.4, 'font-weight': 900 }, 'Emicol'));
      g.appendChild(el('text', { x: 27, y: 76, 'text-anchor': 'middle', fill: '#1e293b', 'font-size': 3.6, 'font-weight': 700 }, 'CLASSE H'));
      g.appendChild(el('text', { x: 27, y: 83, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 3.8, 'font-weight': 800 }, c.props.vnom + 'VAC'));
      g.appendChild(el('text', { x: 27, y: 90, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 4.4, 'font-weight': 900 }, '34W'));

      // Bloco inferior da bobina de cobre com nervuras verticais
      g.appendChild(el('rect', { x: 44, y: 78, width: 66, height: 28, rx: 3, fill: 'url(#emi-dark)', stroke: '#111827', 'stroke-width': 1.2 }));
      g.appendChild(el('rect', { x: 50, y: 83, width: 54, height: 17, rx: 2, fill: '#0f172a' }));
      g.appendChild(el('rect', { x: 52, y: 85, width: 50, height: 13, rx: 1.5, fill: 'url(#emi-copper)' }));
      d.coilGlow = el('rect', { x: 52, y: 85, width: 50, height: 13, rx: 1.5, fill: '#ef4444', opacity: 0 });
      g.appendChild(d.coilGlow);
      [62, 74, 86, 98].forEach(function (rx) {
        g.appendChild(el('rect', { x: rx, y: 82, width: 4.5, height: 19, fill: '#2d333d', stroke: '#1b1f26', 'stroke-width': 0.6 }));
      });

      // Flange circular frontal + O-ring preto + cavidade interna
      g.appendChild(el('circle', { cx: 80, cy: 48, r: 42, fill: 'url(#emi-flange)', stroke: '#111827', 'stroke-width': 1.5 }));
      g.appendChild(el('rect', { x: 74, y: 4, width: 12, height: 6, rx: 1.5, fill: '#4b5563', stroke: '#1f2937', 'stroke-width': 0.8 }));
      g.appendChild(el('circle', { cx: 80, cy: 48, r: 34, fill: 'none', stroke: '#090d16', 'stroke-width': 3.5 }));
      g.appendChild(el('circle', { cx: 80, cy: 48, r: 30, fill: '#2c313a', stroke: '#1e242c', 'stroke-width': 1.2 }));

      // Fluxo circular de água (visível quando drenando)
      d.fluxo = el('circle', { cx: 80, cy: 48, r: 25, fill: 'none', stroke: '#38bdf8', 'stroke-width': 2.5, 'stroke-dasharray': '9 7', 'stroke-linecap': 'round', display: 'none' });
      g.appendChild(d.fluxo);

      // Impelidor branco de 4 pás (gira ao drenar / treme se travada)
      d.helice = el('g');
      d.helice.appendChild(el('circle', { cx: 80, cy: 48, r: 9, fill: '#cbd5e1', stroke: '#94a3b8', 'stroke-width': 1 }));
      d.helice.appendChild(el('rect', { x: 76.5, y: 24, width: 7, height: 18, rx: 2, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.8 }));
      d.helice.appendChild(el('rect', { x: 76.5, y: 54, width: 7, height: 18, rx: 2, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.8 }));
      d.helice.appendChild(el('rect', { x: 56, y: 44.5, width: 18, height: 7, rx: 2, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.8 }));
      d.helice.appendChild(el('rect', { x: 86, y: 44.5, width: 18, height: 7, rx: 2, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.8 }));
      d.helice.appendChild(el('circle', { cx: 80, cy: 48, r: 5, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 1 }));
      d.helice.appendChild(el('circle', { cx: 80, cy: 48, r: 2, fill: '#94a3b8' }));
      g.appendChild(d.helice);

      // Badge de status inferior
      d.stBg = el('rect', { x: 14, y: 106, width: 104, height: 15, rx: 6, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 66, y: 116.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 7, 'font-weight': 900 }, 'DESLIGADA • 34W');
      g.appendChild(d.st);
    } else if (c.tipo === 'atuador') {
      g.appendChild(el('line', { x1: 0, y1: 55, x2: 12, y2: 55, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 110, y1: 55, x2: 122, y2: 55, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 12, y: 8, width: 98, height: 94, rx: 10, fill: '#1e293b', stroke: '#f59e0b', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 61, y: 24, 'text-anchor': 'middle', fill: '#fcd34d', 'font-size': 8.2, 'font-weight': 900 }, 'ATUADOR FREIO'));
      g.appendChild(el('rect', { x: 26, y: 36, width: 70, height: 22, rx: 6, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 2 }));
      d.braco = el('rect', { x: 30, y: 40, width: 28, height: 14, rx: 4, fill: '#94a3b8' });
      g.appendChild(d.braco);
      d.st = el('text', { x: 61, y: 78, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8, 'font-weight': 900 }, 'FREIO ATIVO');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 61, y: 92, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 7.2, 'font-weight': 700 }, c.props.vnom + ' V'));
    } else if (c.tipo === 'atuador_lac13') {
      // Terminais laterais (BRK/IN1 esq, COM dir)
      g.appendChild(el('line', { x1: 0, y1: 40, x2: 18, y2: 40, stroke: '#38bdf8', 'stroke-width': 4.5 }));
      g.appendChild(el('line', { x1: 0, y1: 74, x2: 24, y2: 74, stroke: '#4ade80', 'stroke-width': 4 }));
      g.appendChild(el('line', { x1: 108, y1: 40, x2: 126, y2: 40, stroke: '#e2e8f0', 'stroke-width': 4.5 }));

      // Orelhas de fixação bege
      g.appendChild(el('rect', { x: 18, y: 14, width: 16, height: 14, rx: 4, fill: '#ead99b', stroke: '#b3a059', 'stroke-width': 1 }));
      g.appendChild(el('circle', { cx: 24, cy: 21, r: 3, fill: '#0f172a' }));
      g.appendChild(el('rect', { x: 92, y: 14, width: 16, height: 14, rx: 4, fill: '#ead99b', stroke: '#b3a059', 'stroke-width': 1 }));
      g.appendChild(el('circle', { cx: 102, cy: 21, r: 3, fill: '#0f172a' }));

      // Grade inferior creme translúcida
      g.appendChild(el('path', { d: 'M 36 52 L 90 52 L 96 98 Q 63 105 30 98 Z', fill: 'none', stroke: '#e8dea0', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }));
      g.appendChild(el('line', { x1: 48, y1: 54, x2: 45, y2: 98, stroke: '#e8dea0', 'stroke-width': 2 }));
      g.appendChild(el('line', { x1: 78, y1: 54, x2: 81, y2: 98, stroke: '#e8dea0', 'stroke-width': 2 }));
      g.appendChild(el('line', { x1: 34, y1: 74, x2: 92, y2: 74, stroke: '#e8dea0', 'stroke-width': 2 }));

      // Corpo superior branco do motorzinho síncrono + conector 3 vias no topo
      g.appendChild(el('rect', { x: 40, y: 2, width: 46, height: 14, rx: 2.5, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 1 }));
      [45, 59, 73].forEach(function (tx) {
        g.appendChild(el('rect', { x: tx, y: 6, width: 8, height: 6, rx: 1, fill: '#c2410c' }));
      });
      g.appendChild(el('path', { d: 'M 26 20 L 100 20 Q 108 20 108 28 L 108 42 Q 108 50 96 52 L 90 57 Q 63 68 36 57 L 30 52 Q 18 50 18 42 L 18 28 Q 18 20 26 20 Z', fill: 'url(#at-white)', stroke: '#94a3b8', 'stroke-width': 1.2 }));
      d.faultRing = el('path', { d: 'M 26 20 L 100 20 Q 108 20 108 28 L 108 42 Q 108 50 96 52 L 90 57 Q 63 68 36 57 L 30 52 Q 18 50 18 42 L 18 28 Q 18 20 26 20 Z', fill: 'none', stroke: '#ef4444', 'stroke-width': 2.5, opacity: 0 });
      g.appendChild(d.faultRing);
      // Parafusos laterais
      g.appendChild(el('circle', { cx: 28, cy: 38, r: 3, fill: '#94a3b8', stroke: '#334155', 'stroke-width': 0.8 }));
      g.appendChild(el('circle', { cx: 98, cy: 38, r: 3, fill: '#94a3b8', stroke: '#334155', 'stroke-width': 0.8 }));

      // Disco excêntrico verde acoplado ao motorzinho (centro exato 63,46 — sem CSS transition para não perder pivô)
      d.cam = el('g', { transform: 'rotate(0 63 46)' });
      d.cam.appendChild(el('circle', { cx: 63, cy: 46, r: 14, fill: 'url(#at-green)', stroke: '#14532d', 'stroke-width': 1.2 }));
      d.cam.appendChild(el('circle', { cx: 63, cy: 46, r: 9, fill: 'none', stroke: '#86efac', 'stroke-width': 0.8, 'stroke-dasharray': '2 2', opacity: 0.7 }));
      g.appendChild(d.cam);

      // Alavanca/haste de acoplamento encaixada no excêntrico (pivô exato em 63,84; gira -13° ↔ +13°)
      d.lever = el('g', { transform: 'rotate(-13 63 84)' });
      d.lever.appendChild(el('path', { d: 'M 55 34 Q 55 29 63 29 Q 71 29 71 34 L 70 84 Q 70 90 67 94 L 66 108 Q 66 112 63 112 Q 60 112 60 108 L 59 94 Q 56 90 56 84 Z', fill: '#ece2a4', stroke: '#a3944e', 'stroke-width': 1.1 }));
      d.lever.appendChild(el('rect', { x: 59, y: 34, width: 8, height: 24, rx: 4, fill: '#0f172a', 'fill-opacity': 0.72, stroke: '#a3944e', 'stroke-width': 0.8 }));
      d.lever.appendChild(el('circle', { cx: 63, cy: 84, r: 6.5, fill: '#ece2a4', stroke: '#a3944e', 'stroke-width': 1 }));
      g.appendChild(d.lever);

      // Pino excêntrico verde visível DENTRO da fenda guia (centro exato 63,46)
      d.camPin = el('g', { transform: 'rotate(0 63 46)' });
      d.camPin.appendChild(el('circle', { cx: 54, cy: 46, r: 3.4, fill: '#22c55e', stroke: '#14532d', 'stroke-width': 1 }));
      d.camPin.appendChild(el('circle', { cx: 54, cy: 46, r: 1.3, fill: '#dcfce7' }));
      g.appendChild(d.camPin);

      // Parafusos fixos do eixo (63,46) e pivô inferior (63,84)
      g.appendChild(el('circle', { cx: 63, cy: 46, r: 2.8, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': 0.8 }));
      g.appendChild(el('circle', { cx: 63, cy: 84, r: 2.8, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': 0.8 }));

      // Badge de status inferior
      d.stBg = el('rect', { x: 10, y: 106, width: 106, height: 15, rx: 6, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 63, y: 116.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 6.6, 'font-weight': 900 }, 'AGITAÇÃO • IN1 AB.');
      g.appendChild(d.st);
    } else if (c.tipo === 'pressostato') {
      g.appendChild(el('line', { x1: 0, y1: 58, x2: 14, y2: 58, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 100, y1: 32, x2: 114, y2: 32, stroke: '#38bdf8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 100, y1: 84, x2: 114, y2: 84, stroke: '#22c55e', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 14, y: 6, width: 86, height: 104, rx: 14, fill: '#f1f5f9', stroke: '#0284c7', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 57, y: 21, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 7.8, 'font-weight': 900 }, 'PRESSOSTATO'));
      g.appendChild(el('circle', { cx: 57, cy: 52, r: 20, fill: '#e0f2fe', stroke: '#0284c7', 'stroke-width': 2.5 }));
      d.br = el('line', { x1: 43, y1: 52, x2: 71, y2: 41, stroke: '#0f172a', 'stroke-width': 4, 'stroke-linecap': 'round' });
      g.appendChild(d.br);
      // Barra de nível de água (enche/esvazia automático com Válvula e Bomba!)
      g.appendChild(el('rect', { x: 24, y: 76, width: 66, height: 7, rx: 3, fill: '#cbd5e1' }));
      d.niv = el('rect', { x: 24, y: 76, width: 0, height: 7, rx: 3, fill: '#0284c7' });
      g.appendChild(d.niv);
      d.st = el('text', { x: 57, y: 95, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 8, 'font-weight': 900 }, 'VAZIO (11→12)');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 57, y: 105, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 6.6, 'font-weight': 700 }, 'AUTO / OK manual'));
    } else if (c.tipo === 'pressostato_emicol_lac13') {
      // Terminais Faston dourados laterais (TMR esq / PRS dir)
      g.appendChild(el('rect', { x: 0, y: 54, width: 22, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#713f12', 'stroke-width': 0.9 }));
      g.appendChild(el('rect', { x: 108, y: 74, width: 22, height: 8, rx: 1.5, fill: 'url(#vd-brass)', stroke: '#713f12', 'stroke-width': 0.9 }));

      // Bico branco da mangueira (câmara de pressão) + fluxo de ar animado
      g.appendChild(el('path', { d: 'M 96 86 L 122 100 C 125 102 124 106 120 106 L 92 92 Z', fill: '#e2e8f0', stroke: '#94a3b8', 'stroke-width': 0.9 }));
      d.airFlow = el('line', { x1: 120, y1: 102, x2: 94, y2: 88, stroke: '#38bdf8', 'stroke-width': 2.2, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round', display: 'none' });
      g.appendChild(d.airFlow);

      // Base circular branca inferior + diafragma grafite (sobe conforme a pressão)
      g.appendChild(el('ellipse', { cx: 72, cy: 82, rx: 38, ry: 20, fill: '#e2e8f0', stroke: '#cbd5e1', 'stroke-width': 1 }));
      d.diaph = el('g');
      d.diaph.appendChild(el('ellipse', { cx: 72, cy: 74, rx: 35, ry: 18, fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 1.2 }));
      d.diaph.appendChild(el('ellipse', { cx: 72, cy: 72, rx: 31, ry: 15, fill: '#334155', stroke: '#475569', 'stroke-width': 0.7 }));
      g.appendChild(d.diaph);

      // Aba de fixação creme (esquerda) + placa creme lateral
      g.appendChild(el('path', { d: 'M 22 36 C 14 36 10 42 10 48 C 10 54 14 60 22 60 L 34 60 L 34 36 Z', fill: '#e7e5e4', stroke: '#a8a29e', 'stroke-width': 1 }));
      g.appendChild(el('circle', { cx: 20, cy: 48, r: 3.5, fill: '#0b1220', stroke: '#78716c', 'stroke-width': 0.8 }));

      // Eixo seletor de nível (superior esquerdo)
      d.shaft = el('g', { style: 'transition: transform 0.25s ease', transform: 'rotate(6 32 30)' });
      d.shaft.appendChild(el('path', { d: 'M 10 18 L 34 28 L 32 34 L 8 24 Z', fill: '#334155', stroke: '#64748b', 'stroke-width': 0.9 }));
      d.shaft.appendChild(el('circle', { cx: 11, cy: 21, r: 2.2, fill: '#0f172a', stroke: '#94a3b8', 'stroke-width': 0.7 }));
      g.appendChild(d.shaft);

      // Caixa principal preta Emicol
      g.appendChild(el('path', { d: 'M 34 18 Q 35 11 44 10 L 76 13 Q 88 15 88 26 L 88 64 Q 87 70 79 71 L 38 69 Q 31 67 31 60 Z', fill: '#111827', stroke: '#334155', 'stroke-width': 1.3 }));
      g.appendChild(el('text', { x: 58, y: 31, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 7, 'font-weight': 900, transform: 'rotate(-10 58 31)' }, 'emicol'));

      // Torre central de regulagem + LED de contato interno
      g.appendChild(el('rect', { x: 63, y: 40, width: 18, height: 30, rx: 5, fill: '#334155', stroke: '#1e293b', 'stroke-width': 1 }));
      g.appendChild(el('ellipse', { cx: 72, cy: 42, rx: 8.5, ry: 4.5, fill: '#94a3b8', stroke: '#475569', 'stroke-width': 0.9 }));
      d.led = el('circle', { cx: 72, cy: 41.5, r: 3.2, fill: '#64748b', stroke: '#0f172a', 'stroke-width': 0.8 });
      g.appendChild(d.led);

      // Barra de pressão/nível de água
      g.appendChild(el('rect', { x: 16, y: 94, width: 88, height: 6, rx: 3, fill: '#1e293b', stroke: '#475569', 'stroke-width': 0.8 }));
      d.niv = el('rect', { x: 16, y: 94, width: 0, height: 6, rx: 3, fill: '#38bdf8' });
      g.appendChild(d.niv);

      // Badge de status inferior
      d.stBg = el('rect', { x: 8, y: 103, width: 114, height: 15, rx: 6, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 65, y: 113.5, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 6.6, 'font-weight': 900 }, 'VAZIO • MÉDIO (OL)');
      g.appendChild(d.st);
    } else if (c.tipo === 'trava_tampa') {
      g.appendChild(el('line', { x1: 0, y1: 48, x2: 12, y2: 48, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 96, y1: 48, x2: 108, y2: 48, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 12, y: 8, width: 84, height: 80, rx: 10, fill: '#f8fafc', stroke: '#475569', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 54, y: 23, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 7.8, 'font-weight': 900 }, 'TRAVA TAMPA'));
      d.led = el('rect', { x: 24, y: 32, width: 60, height: 22, rx: 6, fill: '#22c55e', stroke: '#0f172a', 'stroke-width': 2 });
      g.appendChild(d.led);
      d.ico = el('text', { x: 54, y: 46, 'text-anchor': 'middle', fill: '#fff', 'font-size': 8.5, 'font-weight': 900 }, 'FECHADA');
      g.appendChild(d.ico);
      d.st = el('text', { x: 54, y: 74, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 7.5, 'font-weight': 900 }, 'CONTATO FECHADO');
      g.appendChild(d.st);
    } else if (c.tipo === 'trava_da072_lac13') {
      var trMod = window.TravaDA072Modulo.montarTravaSVG({ width: 152, height: 114 });
      d.trMod = trMod;
      g.appendChild(trMod.group);
      d.stBg = el('rect', { x: 8, y: 112, width: 136, height: 15, rx: 6, fill: '#0f172a', stroke: '#f59e0b', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 76, y: 122.5, 'text-anchor': 'middle', fill: '#fbbf24', 'font-size': 6.5, 'font-weight': 900 }, 'DA072 • TAMPA FECHADA');
      g.appendChild(d.st);
    } else if (c.tipo === 'cap_lav') {
      g.appendChild(el('line', { x1: 0, y1: 43, x2: 14, y2: 43, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 94, y1: 43, x2: 108, y2: 43, stroke: '#94a3b8', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 14, y: 10, width: 80, height: 66, rx: 14, fill: '#e2e8f0', stroke: '#475569', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 54, y: 27, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 8.2, 'font-weight': 900 }, 'CAPACITOR'));
      g.appendChild(el('text', { x: 54, y: 44, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 11, 'font-weight': 900 }, (c.props.uF || 45) + ' µF'));
      d.st = el('text', { x: 54, y: 63, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 8, 'font-weight': 900 }, 'BOM (OK abre)');
      g.appendChild(d.st);
    } else if (c.tipo === 'capacitor_12uf_lac13') {
      var capMod = window.Capacitor12uFModulo.montarCapacitorSVG({ width: 108, height: 132 });
      d.capMod = capMod;
      g.appendChild(capMod.group);
      d.stBg = el('rect', { x: -4, y: 127, width: 116, height: 15, rx: 6, fill: '#0f172a', stroke: '#22c55e', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 54, y: 137.5, 'text-anchor': 'middle', fill: '#4ade80', 'font-size': 6.6, 'font-weight': 900 }, 'ÍNTEGRO • 12.0 µF');
      g.appendChild(d.st);
    } else if (c.tipo === 'motor_lav') {
      g.appendChild(el('line', { x1: 70, y1: 0, x2: 70, y2: 14, stroke: '#38bdf8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 0, y1: 50, x2: 14, y2: 50, stroke: '#ef4444', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 0, y1: 110, x2: 14, y2: 110, stroke: '#facc15', 'stroke-width': 6 }));
      g.appendChild(el('rect', { x: 14, y: 14, width: 118, height: 124, rx: 14, fill: '#1e293b', stroke: '#94a3b8', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 73, y: 31, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 8.5, 'font-weight': 900 }, 'MOTOR LAVADORA'));
      g.appendChild(el('circle', { cx: 73, cy: 74, r: 28, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 3 }));
      d.rotor = el('g', {});
      d.rotor.appendChild(el('line', { x1: 52, y1: 74, x2: 94, y2: 74, stroke: '#38bdf8', 'stroke-width': 4.5, 'stroke-linecap': 'round' }));
      d.rotor.appendChild(el('line', { x1: 73, y1: 53, x2: 73, y2: 95, stroke: '#38bdf8', 'stroke-width': 4.5, 'stroke-linecap': 'round' }));
      d.rotor.appendChild(el('circle', { cx: 73, cy: 74, r: 6.5, fill: '#fde047' }));
      g.appendChild(d.rotor);
      d.st = el('text', { x: 73, y: 118, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'font-weight': 900 }, 'PARADO');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 73, y: 131, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 7.2, 'font-weight': 700 }, c.props.vnom + ' V • C / H / AH'));
    } else if (c.tipo === 'motor_weg_lac13') {
      // Indicador animado de sentido de giro acima da polia
      d.dirInd = el('g', { display: 'none' });
      d.dirArc = el('path', { d: 'M 64 11 A 24 7 0 0 1 112 11', fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, 'stroke-dasharray': '5 3', 'stroke-linecap': 'round' });
      d.dirArrow = el('polygon', { points: '114,11 108,8 109,14', fill: '#38bdf8' });
      d.dirTxt = el('text', { x: 88, y: 1, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 6.8, 'font-weight': 900 }, '↻ CW');
      d.dirInd.appendChild(d.dirArc); d.dirInd.appendChild(d.dirArrow); d.dirInd.appendChild(d.dirTxt);
      g.appendChild(d.dirInd);

      d.corpo = el('g');
      // Fundo escuro das bobinas
      d.corpo.appendChild(el('rect', { x: 40, y: 50, width: 96, height: 28, rx: 4, fill: '#180804' }));
      d.corpo.appendChild(el('rect', { x: 48, y: 122, width: 80, height: 20, rx: 3, fill: '#180804' }));
      // Bobinas de cobre superiores com cordão creme
      [46, 62, 78, 94, 110].forEach(function (bx) {
        d.corpo.appendChild(el('path', { d: 'M ' + bx + ' 74 Q ' + (bx + 9) + ' 51 ' + (bx + 18) + ' 74 Z', fill: 'url(#weg-copper)', stroke: '#9a3412', 'stroke-width': 0.8 }));
      });
      d.corpo.appendChild(el('path', { d: 'M46 66 L62 63 L78 66 L94 63 L110 66 L128 64', fill: 'none', stroke: '#e7dfd1', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      // Bobinas inferiores
      d.corpo.appendChild(el('path', { d: 'M 52 140 Q 64 126 76 140 Z', fill: 'url(#weg-copper)' }));
      d.corpo.appendChild(el('path', { d: 'M 100 140 Q 112 126 124 140 Z', fill: 'url(#weg-copper)' }));
      // Núcleo do estator laminado escuro
      d.corpo.appendChild(el('path', { d: 'M 30 78 L 146 78 L 144 122 Q 88 129 32 122 Z', fill: 'url(#weg-stator)', stroke: '#0f172a', 'stroke-width': 1.4 }));
      // Etiqueta WEG / Electrolux fiel
      d.corpo.appendChild(el('rect', { x: 60, y: 84, width: 58, height: 32, rx: 2.5, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 0.8 }));
      d.corpo.appendChild(el('rect', { x: 63, y: 86.5, width: 14, height: 7, rx: 1, fill: '#b91c1c' }));
      d.corpo.appendChild(el('text', { x: 70, y: 92, 'text-anchor': 'middle', fill: '#fff', 'font-size': 5.2, 'font-weight': 900 }, 'weg'));
      d.corpo.appendChild(el('text', { x: 80, y: 91, fill: '#111827', 'font-size': 4.4, 'font-weight': 800 }, '1/4 CV ' + c.props.vnom + 'V'));
      d.corpo.appendChild(el('text', { x: 80, y: 97, fill: '#111827', 'font-size': 4.2, 'font-weight': 700 }, '1620RPM 1.7A'));
      d.corpo.appendChild(el('text', { x: 80, y: 103, fill: '#111827', 'font-size': 4.2, 'font-weight': 700 }, 'CAP 12µF 400V'));
      d.corpo.appendChild(el('text', { x: 89, y: 112, 'text-anchor': 'middle', fill: '#b91c1c', 'font-size': 4.3, 'font-weight': 900 }, 'PROT. TÉRMICA'));

      // Carcaça superior de alumínio (Endbell)
      d.corpo.appendChild(el('path', { d: 'M 28 70 L 148 70 L 147 81 Q 88 85 29 81 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 30 42 Q 30 35 38 35 L 46 35 L 47 72 L 29 72 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 130 35 L 138 35 Q 146 35 146 42 L 147 72 L 129 72 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 40 37 Q 88 28 136 37 L 134 46 Q 88 40 42 46 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      // Eixo e Polia Multi-V
      d.corpo.appendChild(el('rect', { x: 82, y: 29, width: 12, height: 8, fill: '#1e293b' }));
      d.corpo.appendChild(el('rect', { x: 60, y: 14, width: 56, height: 18, rx: 2.5, fill: 'url(#weg-pulley)', stroke: '#475569', 'stroke-width': 1.2 }));
      [18, 22, 26, 30].forEach(function (py) {
        d.corpo.appendChild(el('line', { x1: 60, y1: py, x2: 116, y2: py, stroke: '#334155', 'stroke-width': 1.2 }));
      });
      var clipP = el('clipPath', { id: 'weg-clip-' + c.id });
      clipP.appendChild(el('rect', { x: 60, y: 14, width: 56, height: 18, rx: 2.5 }));
      d.corpo.appendChild(clipP);
      var sheenWrap = el('g', { 'clip-path': 'url(#weg-clip-' + c.id + ')' });
      d.sheen = el('rect', { x: 64, y: 14, width: 14, height: 18, fill: 'rgba(255,255,255,0.6)', display: 'none' });
      sheenWrap.appendChild(d.sheen);
      d.corpo.appendChild(sheenWrap);

      // Carcaça inferior e suporte frontal com rasgo oval
      d.corpo.appendChild(el('path', { d: 'M 29 118 Q 88 126 147 118 L 146 131 Q 88 139 30 131 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 124 127 L 140 125 L 136 154 L 122 154 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 36 127 L 50 128 L 52 155 L 38 155 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('path', { d: 'M 32 132 Q 88 136 124 132 L 116 154 Q 108 160 88 160 L 50 159 Q 38 158 38 148 Z', fill: 'url(#weg-alu)', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('rect', { x: 62, y: 140, width: 36, height: 11, rx: 5.5, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1.2 }));

      // Conector Molex 3 vias (esquerda: CCW Vermelho, COM Branco NO MEIO, CW Amarelo)
      d.corpo.appendChild(el('line', { x1: 0, y1: 108, x2: 14, y2: 108, stroke: '#ef4444', 'stroke-width': 4.5 }));
      d.corpo.appendChild(el('line', { x1: 0, y1: 134, x2: 14, y2: 134, stroke: '#f8fafc', 'stroke-width': 4.5 }));
      d.corpo.appendChild(el('line', { x1: 0, y1: 160, x2: 14, y2: 160, stroke: '#facc15', 'stroke-width': 4.5 }));
      d.corpo.appendChild(el('rect', { x: 12, y: 98, width: 22, height: 70, rx: 3.5, fill: 'url(#cp-conn)', stroke: '#94a3b8', 'stroke-width': 1.2 }));
      d.corpo.appendChild(el('circle', { cx: 23, cy: 108, r: 4.5, fill: '#ef4444', stroke: '#7f1d1d', 'stroke-width': 1 }));
      d.corpo.appendChild(el('circle', { cx: 23, cy: 134, r: 4.5, fill: '#f8fafc', stroke: '#64748b', 'stroke-width': 1 }));
      d.corpo.appendChild(el('circle', { cx: 23, cy: 160, r: 4.5, fill: '#facc15', stroke: '#854d0e', 'stroke-width': 1 }));
      // Terminal GND (Terra) na carcaça direita
      d.corpo.appendChild(el('line', { x1: 138, y1: 142, x2: 158, y2: 142, stroke: '#22c55e', 'stroke-width': 4 }));
      d.corpo.appendChild(el('circle', { cx: 140, cy: 142, r: 4.5, fill: '#22c55e', stroke: '#14532d', 'stroke-width': 1 }));

      g.appendChild(d.corpo);
      // Badge de status / protetor térmico na base
      d.stBg = el('rect', { x: 38, y: 158, width: 104, height: 15, rx: 6, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 1.2 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 90, y: 168.5, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 7.2, 'font-weight': 900 }, 'PARADO • TÉRM. OK');
      g.appendChild(d.st);
    } else if (c.tipo === 'placa_lav') {
      g.appendChild(el('line', { x1: 0, y1: 36, x2: 12, y2: 36, stroke: '#ef4444', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 0, y1: 92, x2: 12, y2: 92, stroke: '#38bdf8', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 0, y1: 148, x2: 12, y2: 148, stroke: '#22c55e', 'stroke-width': 6 }));
      g.appendChild(el('line', { x1: 0, y1: 200, x2: 12, y2: 200, stroke: '#38bdf8', 'stroke-width': 6 }));
      [28, 74, 120, 166, 208].forEach(function (py) {
        g.appendChild(el('line', { x1: 134, y1: py, x2: 146, y2: py, stroke: '#facc15', 'stroke-width': 6 }));
      });
      g.appendChild(el('rect', { x: 12, y: 6, width: 122, height: 218, rx: 12, fill: '#064e3b', stroke: '#34d399', 'stroke-width': 3 }));
      g.appendChild(el('text', { x: 73, y: 24, 'text-anchor': 'middle', fill: '#a7f3d0', 'font-size': 8.5, 'font-weight': 900 }, 'PLACA ELETRÔNICA'));
      g.appendChild(el('rect', { x: 34, y: 36, width: 78, height: 40, rx: 6, fill: '#0f172a', stroke: '#34d399', 'stroke-width': 2 }));
      g.appendChild(el('text', { x: 73, y: 53, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 7.5, 'font-weight': 800 }, 'MCU + TRIACS'));
      g.appendChild(el('text', { x: 73, y: 67, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 6.6, 'font-weight': 700 }, 'TMP • PRE • ATU'));
      d.etapaBadge = el('rect', { x: 20, y: 92, width: 106, height: 34, rx: 8, fill: '#1e293b', stroke: '#38bdf8', 'stroke-width': 2 });
      g.appendChild(d.etapaBadge);
      d.st = el('text', { x: 73, y: 113, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 8.5, 'font-weight': 900 }, 'DESLIGADA');
      g.appendChild(d.st);
      g.appendChild(el('text', { x: 73, y: 152, 'text-anchor': 'middle', fill: '#a7f3d0', 'font-size': 7.5, 'font-weight': 800 }, 'OK = LIGAR / PARAR'));
      g.appendChild(el('text', { x: 73, y: 170, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 7, 'font-weight': 700 }, 'CICLO AUTO 60 s'));
      g.appendChild(el('text', { x: 73, y: 184, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 6.8, 'font-weight': 700 }, 'ENCHER • AGITAR'));
      g.appendChild(el('text', { x: 73, y: 197, 'text-anchor': 'middle', fill: '#6ee7b7', 'font-size': 6.8, 'font-weight': 700 }, 'DRENAR • CENTRIF.'));
    } else if (c.tipo === 'placa_cp3631575') {
      var modCP = modeloCP3631575(c.props);
      // Monta o SVG 100% literal de placa_controladora_cp_3631575_lac09_11_12_13 (1).html
      var cpMod = window.PlacaCP3631575Modulo.montarPlacaSVG({
        width: 310, height: 220,
        jp1: !!c.props.jp1, jp3: !!c.props.jp3,
        onJumperChange: function (key, cortado, jp1Cut, jp3Cut) {
          c.props.jp1 = jp1Cut; c.props.jp3 = jp3Cut;
          var m = modeloCP3631575(c.props);
          toast('✂️ Jumper ' + key + ' ' + (cortado ? 'CORTADO' : 'RESTAURADO') + ' → ' + m.nome + ' (' + m.regra + ')', 'ok', 2800);
          atualizarDinamico();
        }
      });
      d.cpMod = cpMod;
      g.appendChild(cpMod.group);
      // ModelBadge + sinais de retorno IN0/IN1 + status do ciclo abaixo da placa (0px sobrepostos ao SVG original)
      g.appendChild(el('rect', { x: 8, y: 214, width: 294, height: 18, rx: 9, fill: 'rgba(17,24,39,0.92)', stroke: 'rgba(255,255,255,0.2)', 'stroke-width': 1 }));
      d.modelDot = el('circle', { cx: 17, cy: 223, r: 3.3, fill: modCP.cor });
      g.appendChild(d.modelDot);
      d.modelTxt = el('text', { x: 24, y: 225.5, 'text-anchor': 'start', fill: '#f3f4f6', 'font-size': 6.4, 'font-weight': 700 }, modCP.nome + ' • ' + (c.props.jp1 ? 'JP1✗' : 'JP1') + '/' + (c.props.jp3 ? 'JP3✗' : 'JP3'));
      g.appendChild(d.modelTxt);

      // Indicadores ao vivo dos retornos IN0 (Trava) e IN1 (Atuador) em CN2 — posicionados à esquerda do chicote CN3 (0px sobrepostos)
      d.in0Bg = el('rect', { x: 82, y: 216.5, width: 38, height: 13, rx: 6, fill: '#1e293b', stroke: '#475569', 'stroke-width': 0.8 });
      d.in0Txt = el('text', { x: 101, y: 225.2, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 5.6, 'font-weight': 900 }, 'IN0: —');
      g.appendChild(d.in0Bg); g.appendChild(d.in0Txt);

      d.in1Bg = el('rect', { x: 123, y: 216.5, width: 38, height: 13, rx: 6, fill: '#1e293b', stroke: '#475569', 'stroke-width': 0.8 });
      d.in1Txt = el('text', { x: 142, y: 225.2, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 5.6, 'font-weight': 900 }, 'IN1: —');
      g.appendChild(d.in1Bg); g.appendChild(d.in1Txt);

      d.etapaBadge = el('rect', { x: 216, y: 216.5, width: 82, height: 13, rx: 6, fill: '#1e293b' });
      g.appendChild(d.etapaBadge);
      d.st = el('text', { x: 257, y: 225.5, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 6.3, 'font-weight': 900 }, 'DESLIGADA');
      g.appendChild(d.st);
    } else if (c.tipo === 'placa_interface_lac13') {
      // Monta o SVG 100% literal de placa_interface_electrolux_lac13_64503043.html
      var ifMod = window.PlacaInterfaceLAC13Modulo.montarPlacaSVG({
        width: 256, height: 147,
        getState: function () { return c.estado; },
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onButton: function (action) {
          var e = c.estado;
          if (!e.alimentada) {
            toast('⚠ Sem +5V em CN3! Energize a Placa CP 3631575 e ligue +5V e COM.', 'erro', 3200);
            return;
          }
          e.bootTimer = 0;
          somBipPlaca(action === 'ligada' ? 2400 : 2800, 0.08);
          var cp = e.cpId ? obter(e.cpId) : null;
          if (action === 'ligada') {
            e.ligada = !e.ligada;
            if (cp && e.serialOk) {
              if (e.ligada) {
                e.etapaIdx = (e.etapaIdx >= 2) ? e.etapaIdx : 3;
                e.pausaReusoFeita = false;
                e.ultimaEtapaCp = 1;
                cp.estado.rodando = true; cp.estado.pausado = false; cp.estado.etapa = 1; cp.estado.tempoCiclo = 0; cp.estado.ladoAgita = 0;
              } else {
                e.ultimaEtapaCp = 0;
                cp.estado.rodando = false; cp.estado.pausado = false; cp.estado.etapa = 0; cp.estado.tempoCiclo = 0; cp.estado.ladoAgita = 0;
              }
            }
            toast(e.ligada
              ? (cp && e.serialOk ? '💧 Máquina LIGADA! Válvula aberta entrando água (' + window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx] + ')...' : '🟩 Interface LAC13 LIGADA (' + window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx] + ')')
              : '⏻ Interface LAC13 DESLIGADA (Standby • +5V presente em CN3).', e.ligada ? 'ok' : 'info', 2800);
          } else {
            if (!e.ligada) e.ligada = true;
            if (action === 'advance') {
              e.etapaIdx = ((e.etapaIdx || 0) + 1) % 5;
              if (cp && e.serialOk) {
                cp.estado.rodando = true; cp.estado.pausado = false;
                var mapaCp = [4, 3, 1, 2, 2]; // CENTRIF->4, ENXAGUE->3, CURTO->1, NORMAL->2, LONGO->2
                cp.estado.etapa = mapaCp[e.etapaIdx] || 1;
                cp.estado.tempoCiclo = [46, 34, 1, 16, 16][e.etapaIdx] || 1;
                e.ultimaEtapaCp = cp.estado.etapa;
              }
              toast('⏭ Avançar Etapas: ' + window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx] + ' (pino SW → CN3)', 'ok', 2200);
            } else if (action === 'turboAgit') {
              e.turboAgit = !e.turboAgit;
              toast('🌀 Turbo Agitação: ' + (e.turboAgit ? 'ACESO (agitação mais rápida!)' : 'APAGADO'), 'info', 2000);
            } else if (action === 'turboSec') {
              e.turboSec = !e.turboSec;
              toast('💨 Turbo Secagem: ' + (e.turboSec ? 'ACESO' : 'APAGADO'), 'info', 2000);
            } else if (action === 'reuso') {
              e.reusoAgua = !e.reusoAgua;
              if (!e.reusoAgua && cp && cp.estado.pausado && cp.estado.etapa === 3) {
                cp.estado.pausado = false;
              }
              toast('💧 Reutilização de Água: ' + (e.reusoAgua ? 'ACESO (pausa antes de drenar)' : 'APAGADO'), 'info', 2200);
            }
          }
          passoAgora(0.001);
        }
      });
      d.ifMod = ifMod;
      g.appendChild(ifMod.group);

      // Barra compacta externa abaixo da placa (0px sobreposta ao SVG literal e livre do chicote CN3 à esquerda)
      var flipBtn = el('g', { style: 'cursor:pointer', 'data-if-flip': '1' });
      flipBtn.appendChild(el('rect', { x: 84, y: 149, width: 66, height: 16, rx: 8, fill: '#0284c7', stroke: '#38bdf8', 'stroke-width': 1 }));
      d.flipTxt = el('text', { x: 117, y: 159.8, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 6.2, 'font-weight': 800 }, '🟨 Ver Verso');
      flipBtn.appendChild(d.flipTxt);
      flipBtn.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        c.estado.viewSide = c.estado.viewSide === 'back' ? 'front' : 'back';
        somCliqueInterruptor(c.estado.viewSide === 'front');
        toast('🔄 Placa Interface LAC13: ' + (c.estado.viewSide === 'front' ? 'Frente (Verde • LEDs e Teclas)' : 'Verso (Fenolite • Etiqueta 64503043)'), 'info', 2200);
        atualizarDinamico();
      });
      g.appendChild(flipBtn);

      d.stBg = el('rect', { x: 154, y: 149, width: 98, height: 16, rx: 8, fill: 'rgba(15,23,42,0.92)', stroke: '#334155', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 203, y: 159.8, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 5.8, 'font-weight': 800 }, 'SEM +5V / CN3');
      g.appendChild(d.st);
    } else if (c.tipo === 'placa_cwh12') {
      // Monta o SVG 100% literal de placa_cwh12.html (Consul CWH12AB V2 — CP 3611543)
      var cwhMod = window.PlacaCWH12Modulo.montarPlacaSVG({
        width: 272, height: 224,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onHotspotClick: function (pin, info) {
          var e = c.estado;
          e.infoAtiva = pin + ': ' + info;
          if (pin === 'SW3') {
            if (!e.alimentada) {
              toast('⚠ Sem tensão em CN6(2)/CN7(2)! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2800);
            } else {
              e.autotesteTimer = 0;
              e.rodando = !e.rodando;
              e.pausado = false;
              e.etapa = e.rodando ? 1 : 0;
              e.tempoCiclo = 0;
              e.ladoAgita = 0;
              somBipPlaca(e.rodando ? 2400 : 1800, 0.08);
              toast(e.rodando ? '🟢 CWH12AB V2 LIGADA (SW3): Válvula acionada em CN7(1)!' : '⏻ CWH12AB V2 DESLIGADA (EM ESPERA).', e.rodando ? 'ok' : 'info', 2600);
            }
          } else if (pin === 'SW1') {
            e.nivelAlt = !e.nivelAlt;
            somBipPlaca(2600, 0.06);
            toast('🔵 SW1 (Nível / Seleção): ' + (e.nivelAlt ? 'Nível Alto' : 'Nível Padrão'), 'info', 2200);
          } else if (pin === 'SW2') {
            e.maisSecas = !e.maisSecas;
            somBipPlaca(2600, 0.06);
            if (e.rodando && e.alimentada) {
              var prox = ((e.etapa || 1) % 4) + 1;
              e.etapa = prox;
              e.tempoCiclo = [0, 1, 16, 34, 46][prox] || 1;
              toast('⏭ SW2 (Mais Secas / Etapa): avançou para etapa ' + prox + '!', 'ok', 2200);
            } else {
              toast('🟡 SW2 (Mais Secas / Etapa): ' + (e.maisSecas ? 'Ativado' : 'Desativado'), 'info', 2200);
            }
          } else {
            toast('🔌 ' + pin + ' — ' + info, 'info', 3400);
          }
          passoAgora(0.001);
        }
      });
      d.cwhMod = cwhMod;
      g.appendChild(cwhMod.group);

      // Barra externa acima do SVG literal (y=-22 e y=-40, 0px sobreposta à placa e livre dos fios inferiores CN5/CN6/CN7)
      var btnPw = el('g', { style: 'cursor:pointer', 'data-cwh-btn': 'power' });
      btnPw.appendChild(el('rect', { x: 6, y: -22, width: 64, height: 17, rx: 6, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 1 }));
      btnPw.appendChild(el('text', { x: 38, y: -10.8, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 6.2, 'font-weight': 800 }, '⚡ Ligar/Desl.'));
      btnPw.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        var e = c.estado;
        if (!e.alimentada) {
          toast('⚠ Sem tensão em CN6(2)/CN7(2)! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2800);
          return;
        }
        e.autotesteTimer = 0;
        e.rodando = !e.rodando; e.pausado = false; e.etapa = e.rodando ? 1 : 0; e.tempoCiclo = 0; e.ladoAgita = 0;
        e.infoAtiva = e.rodando ? 'Energizada: interface ativa via CN2; cargas prontas em CN5, CN6 e CN7.' : 'Desligada: sem tensão nas saídas.';
        somBipPlaca(e.rodando ? 2400 : 1800, 0.08);
        passoAgora(0.001);
      });
      g.appendChild(btnPw);

      var btnTs = el('g', { style: 'cursor:pointer', 'data-cwh-btn': 'autoteste' });
      btnTs.appendChild(el('rect', { x: 74, y: -22, width: 68, height: 17, rx: 6, fill: '#0f172a', stroke: '#22c55e', 'stroke-width': 1 }));
      btnTs.appendChild(el('text', { x: 108, y: -10.8, 'text-anchor': 'middle', fill: '#bbf7d0', 'font-size': 6.0, 'font-weight': 800 }, '🧪 Autoteste 3s'));
      btnTs.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        var e = c.estado;
        e.autotesteTimer = 3.0;
        e.infoAtiva = 'Autoteste CWH12AB V2: 3 LEDs acesos por 3s (manual CP 3611543).';
        somBipPlaca(2800, 0.09);
        toast('🧪 Autoteste CWH12AB V2: os 3 LEDs acesos por 3s!', 'ok', 3000);
        passoAgora(0.001);
      });
      g.appendChild(btnTs);

      var btnRs = el('g', { style: 'cursor:pointer', 'data-cwh-btn': 'reset' });
      btnRs.appendChild(el('rect', { x: 146, y: -22, width: 42, height: 17, rx: 6, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 1 }));
      btnRs.appendChild(el('text', { x: 167, y: -10.8, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 6.0, 'font-weight': 800 }, '↺ Reset'));
      btnRs.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        var e = c.estado;
        e.rodando = false; e.pausado = false; e.etapa = 0; e.tempoCiclo = 0; e.autotesteTimer = 0; e.nivelAlt = false; e.maisSecas = false;
        e.infoAtiva = 'Estado reiniciado.';
        toast('↺ CWH12AB V2 reiniciada (EM ESPERA).', 'info', 2000);
        passoAgora(0.001);
      });
      g.appendChild(btnRs);

      d.etapaBadge = el('rect', { x: 192, y: -22, width: 74, height: 17, rx: 8, fill: '#1e293b', stroke: '#38bdf8', 'stroke-width': 0.9 });
      g.appendChild(d.etapaBadge);
      d.st = el('text', { x: 229, y: -10.8, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 6.0, 'font-weight': 900 }, 'EM ESPERA');
      g.appendChild(d.st);

      // Mini barra de inspeção técnica dos pinos (data-pin / data-info)
      d.cwhInfoBg = el('rect', { x: 6, y: -40, width: 260, height: 15, rx: 5, fill: 'rgba(9,15,29,0.92)', stroke: '#334155', 'stroke-width': 0.8 });
      d.cwhInfoTxt = el('text', { x: 136, y: -30, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5.6, 'font-weight': 700 }, 'Clique em CN5, CN6, CN7 ou teclas da interface.');
      g.appendChild(d.cwhInfoBg);
      g.appendChild(d.cwhInfoTxt);
    } else if (c.tipo === 'pressostato_cwh12') {
      var presMod = window.PressostatoCWH12Modulo.montarPressostatoSVG({
        width: 168, height: 150.5,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onHotspotClick: function (pin, info) {
          if (pin === 'EIXO SELETOR') {
            c.props.nivelSel = ((c.props.nivelSel != null ? c.props.nivelSel : 2) + 1) % 4;
            var nmLv = window.PressostatoCWH12Modulo.LEVELS[c.props.nivelSel].name;
            toast('🎚️ Pressostato CWH12: Nível Seletor → ' + nmLv, 'ok', 2200);
            passoAgora(0.001);
          } else {
            toast('🎯 ' + pin + ' — ' + info, 'info', 3000);
          }
        }
      });
      d.presCwhMod = presMod;
      g.appendChild(presMod.group);
      d.stBg = el('rect', { x: 8, y: -16, width: 152, height: 16, rx: 7, fill: 'rgba(15,23,42,0.92)', stroke: '#38bdf8', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 84, y: -5.2, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 6.0, 'font-weight': 900 }, 'VAZIO (C↔NF) • MÉDIO');
      g.appendChild(d.st);
    } else if (c.tipo === 'placa_cwh11') {
      var c11Mod = window.PlacaCWH11Modulo.montarPlacaSVG({
        width: 200, height: 238,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onHotspotClick: function (pin, info) {
          c.estado.infoAtiva = pin + ': ' + info;
          toast('🔌 ' + pin + ' — ' + info, 'info', 3400);
          passoAgora(0.001);
        }
      });
      d.c11Mod = c11Mod;
      g.appendChild(c11Mod.group);

      // Barra externa acima da placa CWH11 (livre dos fios inferiores CN5/CN6/CN7)
      var btnPw11 = el('g', { style: 'cursor:pointer', 'data-cwh11-btn': 'power' });
      btnPw11.appendChild(el('rect', { x: -24, y: -22, width: 64, height: 17, rx: 6, fill: '#0f172a', stroke: '#818cf8', 'stroke-width': 1 }));
      btnPw11.appendChild(el('text', { x: 8, y: -10.8, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 6.2, 'font-weight': 800 }, '⚡ Ligar/Desl.'));
      btnPw11.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        var e = c.estado;
        if (!e.alimentada) {
          toast('⚠ Sem tensão em CN6(2)/CN7(2)! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2800);
          return;
        }
        e.autotesteTimer = 0;
        e.rodando = !e.rodando; e.pausado = false; e.etapa = e.rodando ? 1 : 0; e.tempoCiclo = 0; e.ladoAgita = 0;
        e.infoAtiva = e.rodando ? 'CWH11BB ligada: válvula acionada em CN7(1) se tampa fechada.' : 'Desligada (EM ESPERA).';
        somBipPlaca(e.rodando ? 2400 : 1800, 0.08);
        passoAgora(0.001);
      });
      g.appendChild(btnPw11);

      var btnTs11 = el('g', { style: 'cursor:pointer', 'data-cwh11-btn': 'autoteste' });
      btnTs11.appendChild(el('rect', { x: 44, y: -22, width: 58, height: 17, rx: 6, fill: '#0f172a', stroke: '#22c55e', 'stroke-width': 1 }));
      btnTs11.appendChild(el('text', { x: 73, y: -10.8, 'text-anchor': 'middle', fill: '#bbf7d0', 'font-size': 6.0, 'font-weight': 800 }, '🧪 Teste LED'));
      btnTs11.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        c.estado.autotesteTimer = 2.0;
        c.estado.infoAtiva = 'Autoteste CP 3611548: LED LIGADO acende e apaga.';
        somBipPlaca(2800, 0.09);
        passoAgora(0.001);
      });
      g.appendChild(btnTs11);

      var btnRs11 = el('g', { style: 'cursor:pointer', 'data-cwh11-btn': 'reset' });
      btnRs11.appendChild(el('rect', { x: 106, y: -22, width: 38, height: 17, rx: 6, fill: '#0f172a', stroke: '#64748b', 'stroke-width': 1 }));
      btnRs11.appendChild(el('text', { x: 125, y: -10.8, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 6.0, 'font-weight': 800 }, '↺ Reset'));
      btnRs11.addEventListener('click', function (ev) {
        if (ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'borracha') return;
        ev.stopPropagation();
        var e = c.estado;
        e.rodando = false; e.pausado = false; e.etapa = 0; e.tempoCiclo = 0; e.autotesteTimer = 0;
        e.infoAtiva = 'CWH11BB reiniciada (EM ESPERA).';
        passoAgora(0.001);
      });
      g.appendChild(btnRs11);

      d.etapaBadge = el('rect', { x: 148, y: -22, width: 78, height: 17, rx: 8, fill: '#1e293b', stroke: '#818cf8', 'stroke-width': 0.9 });
      g.appendChild(d.etapaBadge);
      d.st = el('text', { x: 187, y: -10.8, 'text-anchor': 'middle', fill: '#a5b4fc', 'font-size': 6.0, 'font-weight': 900 }, 'EM ESPERA');
      g.appendChild(d.st);

      d.c11InfoBg = el('rect', { x: -24, y: -40, width: 250, height: 15, rx: 5, fill: 'rgba(9,15,29,0.92)', stroke: '#334155', 'stroke-width': 0.8 });
      d.c11InfoTxt = el('text', { x: 101, y: -30, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 5.6, 'font-weight': 700 }, 'CWH11BB / CWB08AB (CP 3611548) • CN6(1) = Tampa');
      g.appendChild(d.c11InfoBg);
      g.appendChild(d.c11InfoTxt);
    } else if (c.tipo === 'placa_bwl11') {
      var b11Mod = window.PlacaBWL11Modulo.montarPlacaSVG({
        width: 264, height: 144,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onHotspotClick: function (pin, info) {
          toast('🔌 BWL11 ' + pin + ' — ' + info, 'info', 3400);
        }
      });
      d.b11Mod = b11Mod;
      g.appendChild(b11Mod.group);
      d.etapaBadge = el('rect', { x: 136, y: -18, width: 128, height: 15, rx: 7, fill: '#0f172a', stroke: '#f59e0b', 'stroke-width': 1 });
      g.appendChild(d.etapaBadge);
      d.st = el('text', { x: 200, y: -7.8, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 6.0, 'font-weight': 900 }, 'SEM REDE');
      g.appendChild(d.st);
    } else if (c.tipo === 'placa_interface_bwl11') {
      var ifB11Mod = window.PlacaInterfaceBWL11Modulo.montarPlacaSVG({
        width: 374, height: 110,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onButtonClick: function (acao) {
          var e = c.estado;
          if (!e.alimentada) {
            toast('⚠ Interface BWL11 sem alimentação! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2600);
            return;
          }
          var plB = e.cpId ? obter(e.cpId) : circ.componentes.find(function (x) { return x.tipo === 'placa_bwl11'; });
          if (acao === 'inicia') {
            if (!plB) return;
            e.bootTimer = 0;
            plB.estado.rodando = !plB.estado.rodando;
            plB.estado.pausado = false;
            plB.estado.etapa = plB.estado.rodando ? 1 : 0;
            plB.estado.tempoCiclo = 0;
            plB.estado.ladoAgita = 0;
            plB.estado.turboAgit = !!e.turbo;
            plB.estado.amacAtivo = !!e.amac;
            e.ligada = plB.estado.rodando;
            somBipPlaca(e.ligada ? 2400 : 1800, 0.08);
            toast(e.ligada ? '🔵 BWL11 LIGADA! Válvula Principal (VA1) aberta enchendo...' : '⏻ BWL11 DESLIGADA (Standby).', e.ligada ? 'ok' : 'info', 2800);
          } else if (acao === 'nivel') {
            e.nivel = ((e.nivel != null ? e.nivel : 2) + 1) % 4;
            var nmN = ['Extra Baixo', 'Baixo', 'Médio', 'Alto'];
            var prB = circ.componentes.find(function (x) { return x.tipo === 'pressostato_cwh12'; });
            if (prB) prB.props.nivelSel = e.nivel;
            somBipPlaca(2200, 0.05);
            toast('💧 Nível selecionado: ' + nmN[e.nivel], 'info', 2000);
          } else if (acao === 'programa') {
            e.programa = ((e.programa || 0) + 1) % 7;
            var nmP = ['Dia a Dia', 'Pesado', 'Tira Manchas', 'Delicado', 'Rápido', 'Edredom', 'Enxágue/Centrif.'];
            somBipPlaca(2100, 0.05);
            toast('🎛 Programa BWL11: ' + nmP[e.programa], 'info', 2000);
          } else if (acao === 'turbo') {
            e.turbo = !e.turbo;
            if (plB) plB.estado.turboAgit = e.turbo;
            somBipPlaca(2300, 0.05);
            toast('⚡ Turbo Lavagem: ' + (e.turbo ? 'ATIVADO' : 'DESATIVADO'), 'info', 2000);
          } else if (acao === 'econ') {
            e.econ = !e.econ;
            somBipPlaca(2300, 0.05);
            toast('🌿 Enxágue Econômico: ' + (e.econ ? 'ATIVADO' : 'DESATIVADO'), 'info', 2000);
          } else if (acao === 'amac') {
            e.amac = !e.amac;
            if (plB) plB.estado.amacAtivo = e.amac;
            somBipPlaca(2300, 0.05);
            toast('🧴 Enxágue Amaciante (VA2): ' + (e.amac ? 'ATIVADO' : 'DESATIVADO'), 'info', 2000);
          }
          passoAgora(0.001);
        }
      });
      d.ifB11Mod = ifB11Mod;
      g.appendChild(ifB11Mod.group);
    } else if (c.tipo === 'pontalete_enel') {
      var pntMod = window.PadraoEnelCEModulos.montarPontaleteSVG({ width: 154, height: 189 });
      d.pntMod = pntMod;
      g.appendChild(pntMod.group);
    } else if (c.tipo === 'medidor_enel') {
      var medMod = window.PadraoEnelCEModulos.montarMedidorSVG({
        width: 320, height: 250,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onToggleBreaker: function () {
          c.estado.djLigado = !c.estado.djLigado;
          somBipPlaca(c.estado.djLigado ? 2200 : 1600, 0.06);
          toast(c.estado.djLigado ? '🔘 Disjuntor 40 A da Caixa Enel CE LIGADO (ON)!' : '🔘 Disjuntor 40 A da Caixa Enel CE DESLIGADO (OFF).', c.estado.djLigado ? 'ok' : 'info', 2400);
          passoAgora(0.001);
        },
        onToggleDoor: function () {
          c.estado.portaAberta = c.estado.portaAberta === false ? true : false;
          toast(c.estado.portaAberta ? '🔓 Portinhola da Caixa Enel CE aberta.' : '🔒 Portinhola fechada (pronta para lacre Enel CE).', 'info', 2200);
          passoAgora(0.001);
        }
      });
      d.medMod = medMod;
      g.appendChild(medMod.group);
    } else if (c.tipo === 'haste_terra') {
      var hstMod = window.PadraoEnelCEModulos.montarHasteSVG({ width: 126, height: 140 });
      d.hstMod = hstMod;
      g.appendChild(hstMod.group);
    } else if (c.tipo === 'atuador_consul') {
      var atcMod = window.AtuadorConsulModulo.montarAtuadorSVG({
        width: 162, height: 93,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onHotspotClick: function (pin, info) {
          toast('🦾 ' + pin + ' — ' + info, 'info', 3000);
        }
      });
      d.atcMod = atcMod;
      g.appendChild(atcMod.group);
      d.stBg = el('rect', { x: 16, y: -12, width: 136, height: 15, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#f59e0b', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 84, y: -2, 'text-anchor': 'middle', fill: '#fde047', 'font-size': 5.8, 'font-weight': 900 }, 'REPOUSO • FREIO ATIVO');
      g.appendChild(d.st);
    } else if (c.tipo === 'microswitch_tampa_cwh11') {
      var mswMod = window.MicroswitchTampaCWH11Modulo.montarMicroswitchSVG({
        width: 150, height: 90,
        canInteract: function () {
          return !(ferramenta === 'mover' || ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha');
        },
        onToggle: function () {
          operar(c);
        },
        onHotspotClick: function (pin, info) {
          toast('🔒 ' + pin + ' — ' + info, 'info', 2800);
        }
      });
      d.mswMod = mswMod;
      g.appendChild(mswMod.group);
      d.stBg = el('rect', { x: 16, y: -12, width: 126, height: 15, rx: 6, fill: 'rgba(15,23,42,0.92)', stroke: '#22c55e', 'stroke-width': 1 });
      g.appendChild(d.stBg);
      d.st = el('text', { x: 79, y: -2, 'text-anchor': 'middle', fill: '#4ade80', 'font-size': 5.8, 'font-weight': 900 }, 'TAMPA FECHADA (0 Ω)');
      g.appendChild(d.st);
    }
    dyn[c.id] = d;
    return g;
  }

  /* -------------------------- traçado ortogonal 90° ------------------------ */
  function pontoOrtogonal(prev, alvo) {
    var tx = clamp(snap(alvo.x), 10, VB_W - 10), ty = clamp(snap(alvo.y), 10, VB_H - 10);
    if (Math.abs(tx - prev.x) >= Math.abs(ty - prev.y)) return { x: tx, y: prev.y };
    return { x: prev.x, y: ty };
  }

  function limparPontos(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!out.length || Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) >= 2) out.push(p);
    }
    return out;
  }

  function caminhoPolilinha(pts) {
    pts = limparPontos(pts);
    if (pts.length < 2) return '';
    if (pts.length === 2) return 'M' + pts[0].x + ',' + pts[0].y + ' L' + pts[1].x + ',' + pts[1].y;
    var d = 'M' + pts[0].x + ',' + pts[0].y;
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var d1 = Math.hypot(p1.x - p0.x, p1.y - p0.y), d2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      var r = Math.min(9, d1 * 0.4, d2 * 0.4);
      if (r < 1) { d += ' L' + p1.x + ',' + p1.y; continue; }
      var ax = p1.x - ((p1.x - p0.x) / d1) * r, ay = p1.y - ((p1.y - p0.y) / d1) * r;
      var bx = p1.x + ((p2.x - p1.x) / d2) * r, by = p1.y + ((p2.y - p1.y) / d2) * r;
      d += ' L' + ax.toFixed(1) + ',' + ay.toFixed(1) + ' Q' + p1.x + ',' + p1.y + ' ' + bx.toFixed(1) + ',' + by.toFixed(1);
    }
    var ult = pts[pts.length - 1];
    return d + ' L' + ult.x + ',' + ult.y;
  }

  function caminhoFio(pa, pb, pontos) {
    if (pontos && pontos.length) return caminhoPolilinha([pa].concat(pontos).concat([pb]));
    if (Math.abs(pa.x - pb.x) < 2 || Math.abs(pa.y - pb.y) < 2) return caminhoPolilinha([pa, pb]);
    var mx = snap((pa.x + pb.x) / 2);
    return caminhoPolilinha([pa, { x: mx, y: pa.y }, { x: mx, y: pb.y }, pb]);
  }

  function borneProximo(pt, ignorarBid, raioMax) {
    var melhor = null, bestD = raioMax || 26;
    circ.componentes.forEach(function (c) {
      M.TIPOS[c.tipo].bornes.forEach(function (b) {
        var bid = c.id + '.' + b;
        if (bid === ignorarBid || !bornaVisivel(bid)) return;
        var bp = bornePos(bid);
        var d = Math.hypot(bp.x - pt.x, bp.y - pt.y);
        if (d < bestD) { bestD = d; melhor = bid; }
      });
    });
    return melhor;
  }

  function atualizarPreviaFio(cursor, livre) {
    var elast = $('elastico'), nos = $('fio-preview-nos');
    if (!elast || !nos) return;
    while (nos.firstChild) nos.removeChild(nos.firstChild);
    if (!fioPend) { elast.setAttribute('display', 'none'); return; }
    var origem = bornePos(fioPend);
    var pts = [origem].concat(fioPontos);
    var ponta = null;
    if (cursor) {
      var prev = pts[pts.length - 1];
      if (livre === 'dedo') {
        var alvoP = fioAlvoBorne ? bornePos(fioAlvoBorne) : cursor;
        pts.push({ x: alvoP.x, y: alvoP.y });
        ponta = alvoP;
      } else if (livre) {
        if (Math.abs(cursor.x - prev.x) >= 2 && Math.abs(cursor.y - prev.y) >= 2) {
          var ant = pts.length > 1 ? pts[pts.length - 2] : null;
          var ultHoriz = ant ? Math.abs(prev.y - ant.y) < 2 : false;
          pts.push(ultHoriz ? { x: prev.x, y: cursor.y } : { x: cursor.x, y: prev.y });
        }
        pts.push({ x: cursor.x, y: cursor.y });
        ponta = cursor;
      } else {
        ponta = pontoOrtogonal(prev, cursor);
        pts.push(ponta);
      }
    }
    var cor = corPorId(CORES[corIdx].id);
    if (pts.length >= 2) {
      elast.setAttribute('d', caminhoPolilinha(pts));
      elast.setAttribute('stroke', cor.hex);
      elast.setAttribute('display', 'inline');
    } else {
      elast.setAttribute('display', 'none');
    }
    fioPontos.forEach(function (pt) {
      nos.appendChild(el('circle', { cx: pt.x, cy: pt.y, r: 5, fill: '#ffd700', stroke: '#0f172a', 'stroke-width': 2 }));
    });
    if (ponta && livre) {
      var col = fioAlvoBorne ? '#4ade80' : '#ffd700';
      nos.appendChild(el('circle', { cx: ponta.x, cy: ponta.y, r: fioAlvoBorne ? 18 : 9, fill: 'none', stroke: col, 'stroke-width': 4 }));
      if (!fioAlvoBorne) nos.appendChild(el('circle', { cx: ponta.x, cy: ponta.y, r: 3.5, fill: '#fff' }));
    }
  }

  function renderMesa() {
    var ativo = document.activeElement;
    var chave = (ativo && ativo.getAttribute) ? ativo.getAttribute('data-key') : null;
    var svg = $('mesa');
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    dyn = {}; fioDyn = {}; borneDyn = {};
    circ.fios.forEach(function (f) { f.comprimento = comprimentoFio(f.a, f.b, f.pontos); });

    var defs = el('defs');
    // Gradiente radial leve no lugar de feGaussianBlur (evita estouro de VRAM e piscada branca em projetores/TVs Android)
    var rg = el('radialGradient', { id: 'glow-lamp', cx: '50%', cy: '50%', r: '50%' });
    rg.appendChild(el('stop', { offset: '0%', 'stop-color': '#fde047', 'stop-opacity': '0.85' }));
    rg.appendChild(el('stop', { offset: '55%', 'stop-color': '#fde047', 'stop-opacity': '0.32' }));
    rg.appendChild(el('stop', { offset: '100%', 'stop-color': '#fde047', 'stop-opacity': '0' }));
    defs.appendChild(rg);
    var rgLed = el('radialGradient', { id: 'glow-led-red', cx: '50%', cy: '50%', r: '50%' });
    rgLed.appendChild(el('stop', { offset: '0%', 'stop-color': '#ff2a2a', 'stop-opacity': '0.95' }));
    rgLed.appendChild(el('stop', { offset: '45%', 'stop-color': '#ef4444', 'stop-opacity': '0.45' }));
    rgLed.appendChild(el('stop', { offset: '100%', 'stop-color': '#ef4444', 'stop-opacity': '0' }));
    defs.appendChild(rgLed);
    var pat = el('pattern', { id: 'grade', width: 20, height: 20, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(el('circle', { cx: 2, cy: 2, r: 1.3, fill: '#2b3f5f' }));
    defs.appendChild(pat);

    // Gradientes leves do Disjuntor STECK SD 1P (compatível com TV/Projetor sem blur)
    function addLinGrad(id, x1, y1, x2, y2, stops) {
      var lg = el('linearGradient', { id: id, x1: x1, y1: y1, x2: x2, y2: y2 });
      stops.forEach(function (s) { lg.appendChild(el('stop', { offset: s[0], 'stop-color': s[1] })); });
      defs.appendChild(lg);
    }
    addLinGrad('steck-body', '0%', '0%', '100%', '0%', [['0%', '#dfe2e7'], ['15%', '#f7f8fa'], ['85%', '#ffffff'], ['100%', '#cfd3da']]);
    addLinGrad('steck-block', '0%', '0%', '100%', '0%', [['0%', '#d5d9e0'], ['20%', '#eff1f4'], ['80%', '#f3f4f6'], ['100%', '#c4c9d2']]);
    addLinGrad('steck-screw', '0%', '0%', '100%', '100%', [['0%', '#e5e7eb'], ['32%', '#9ca3af'], ['65%', '#f3f4f6'], ['100%', '#6b7280']]);
    addLinGrad('steck-drum', '0%', '0%', '0%', '100%', [['0%', '#991b1b'], ['50%', '#dc2626'], ['100%', '#991b1b']]);
    addLinGrad('steck-handle', '0%', '0%', '0%', '100%', [['0%', '#f87171'], ['22%', '#ef4444'], ['62%', '#dc2626'], ['100%', '#991b1b']]);
    addLinGrad('steck-handle-trip', '0%', '0%', '0%', '100%', [['0%', '#fde68a'], ['45%', '#f59e0b'], ['100%', '#b45309']]);
    // Gradientes leves do DR / IDR STECK 2P (alavanca e botão T azuis)
    addLinGrad('dr-btn-t', '0%', '0%', '0%', '100%', [['0%', '#38bdf8'], ['30%', '#0284c7'], ['100%', '#0369a1']]);
    addLinGrad('dr-drum', '0%', '0%', '0%', '100%', [['0%', '#0c4a6e'], ['50%', '#0284c7'], ['100%', '#0c4a6e']]);
    addLinGrad('dr-handle', '0%', '0%', '0%', '100%', [['0%', '#38bdf8'], ['22%', '#0ea5e9'], ['62%', '#0284c7'], ['100%', '#075985']]);
    // Gradientes leves do DPS STECK Classe II (cartucho laranja e janela OK/TROCAR)
    addLinGrad('dps-orange', '0%', '0%', '100%', '0%', [['0%', '#ea580c'], ['50%', '#f97316'], ['100%', '#c2410c']]);
    addLinGrad('dps-ok', '0%', '0%', '0%', '100%', [['0%', '#4ade80'], ['35%', '#22c55e'], ['100%', '#15803d']]);
    addLinGrad('dps-fail', '0%', '0%', '0%', '100%', [['0%', '#f87171'], ['35%', '#ef4444'], ['100%', '#b91c1c']]);
    // Gradientes leves da Campainha Ilumi 4x2
    addLinGrad('ilumi-plate', '0%', '0%', '100%', '0%', [['0%', '#cfd3da'], ['6%', '#eff1f4'], ['20%', '#f8fafc'], ['82%', '#f3f4f6'], ['94%', '#e4e7ec'], ['100%', '#c8cdd6']]);
    addLinGrad('ilumi-grille', '0%', '0%', '0%', '100%', [['0%', '#cbd5e1'], ['25%', '#f1f5f9'], ['75%', '#e2e8f0'], ['100%', '#cbd5e1']]);
    var sRec = el('radialGradient', { id: 'steck-recess', cx: '35%', cy: '35%', r: '65%' });
    sRec.appendChild(el('stop', { offset: '0%', 'stop-color': '#cfd3da' }));
    sRec.appendChild(el('stop', { offset: '100%', 'stop-color': '#8d95a3' }));
    defs.appendChild(sRec);

    // Gradientes leves do Interruptor Simples Exatronic 4x2
    addLinGrad('exa-plate', '0%', '0%', '100%', '0%', [
      ['0%', '#d6d9df'], ['4%', '#eef0f3'], ['22%', '#f4f5f7'], ['23.5%', '#e6e8ed'],
      ['25%', '#fbfcfd'], ['75%', '#ffffff'], ['76.5%', '#e4e7ec'], ['78%', '#f2f4f7'],
      ['96%', '#e9ecf0'], ['100%', '#cfd3da']
    ]);
    addLinGrad('exa-bezel', '0%', '0%', '0%', '100%', [['0%', '#dcdfe5'], ['100%', '#f1f3f6']]);
    addLinGrad('exa-screw', '0%', '0%', '100%', '100%', [['0%', '#f8fafc'], ['30%', '#64748b'], ['58%', '#e2e8f0'], ['82%', '#334155'], ['100%', '#cbd5e1']]);
    addLinGrad('exa-rocker-off', '0%', '0%', '0%', '100%', [['0%', '#ffffff'], ['18%', '#f8fafc'], ['34%', '#e5e7eb'], ['78%', '#f3f4f6'], ['100%', '#b8bec8']]);
    addLinGrad('exa-rocker-on', '0%', '0%', '0%', '100%', [['0%', '#b8bec8'], ['22%', '#eef1f5'], ['68%', '#e5e7eb'], ['84%', '#f8fafc'], ['100%', '#ffffff']]);

    // Gradientes leves do Interruptor Duplo Tramontina Liz 4x2
    addLinGrad('liz-plate', '0%', '0%', '100%', '100%', [['0%', '#ffffff'], ['35%', '#fbfcfd'], ['75%', '#f2f4f7'], ['100%', '#e4e7ec']]);
    addLinGrad('liz-rocker-off', '0%', '0%', '100%', '0%', [['0%', '#ffffff'], ['72%', '#f8fafc'], ['100%', '#d5d9e2']]);
    addLinGrad('liz-rocker-on', '0%', '0%', '100%', '0%', [['0%', '#d5d9e2'], ['28%', '#f8fafc'], ['100%', '#ffffff']]);
    // Gradientes leves da Placa CP 3631575 (LAC09/11/12/13)
    addLinGrad('cp-resin', '0%', '0%', '100%', '100%', [['0%', '#dfb260'], ['48%', '#cfa04d'], ['100%', '#bd8d3b']]);
    addLinGrad('cp-gloss', '0%', '0%', '18%', '100%', [['0%', 'rgba(255,255,255,0.24)'], ['25%', 'rgba(255,255,255,0.03)'], ['60%', 'rgba(255,255,255,0)'], ['100%', 'rgba(255,245,220,0.10)']]);
    addLinGrad('cp-heatsink', '0%', '0%', '100%', '100%', [['0%', '#e5e7eb'], ['35%', '#cbd5e1'], ['70%', '#e2e8f0'], ['100%', '#94a3b8']]);
    addLinGrad('cp-conn', '0%', '0%', '0%', '100%', [['0%', '#f8fafc'], ['70%', '#e2e8f0'], ['100%', '#cbd5e1']]);
    addLinGrad('cp-pink', '0%', '0%', '100%', '0%', [['0%', '#d49399'], ['40%', '#efb2b7'], ['100%', '#b37278']]);
    addLinGrad('cp-blue', '0%', '0%', '100%', '100%', [['0%', '#38bdf8'], ['58%', '#0284c7'], ['100%', '#075985']]);
    addLinGrad('cp-res', '0%', '0%', '0%', '100%', [['0%', '#f3d5a5'], ['50%', '#d8ab6f'], ['100%', '#a87c45']]);
    // Gradientes leves do Motor WEG 1/4 CV (LAC13)
    addLinGrad('weg-alu', '0%', '0%', '100%', '0%', [['0%', '#8b99a8'], ['22%', '#d2dbe5'], ['50%', '#b8c4d1'], ['80%', '#d8e1eb'], ['100%', '#7c8a98']]);
    addLinGrad('weg-pulley', '0%', '0%', '100%', '0%', [['0%', '#4b5563'], ['25%', '#cbd5e1'], ['48%', '#f1f5f9'], ['72%', '#94a3b8'], ['100%', '#334155']]);
    addLinGrad('weg-stator', '0%', '0%', '100%', '0%', [['0%', '#111827'], ['20%', '#273140'], ['50%', '#1e2530'], ['80%', '#2a3444'], ['100%', '#0f172a']]);
    addLinGrad('weg-copper', '0%', '0%', '0%', '100%', [['0%', '#7c2d12'], ['50%', '#5c210e'], ['100%', '#2a0d05']]);
    // Gradientes leves da Eletrobomba Emicol 34W (LAC13)
    addLinGrad('emi-dark', '0%', '0%', '100%', '100%', [['0%', '#3f4652'], ['50%', '#2c323b'], ['100%', '#1b1f26']]);
    addLinGrad('emi-flange', '0%', '0%', '100%', '100%', [['0%', '#525a66'], ['55%', '#363c46'], ['100%', '#1f242c']]);
    addLinGrad('emi-copper', '0%', '0%', '100%', '0%', [['0%', '#7c2d12'], ['48%', '#c2410c'], ['100%', '#5c210e']]);
    // Gradientes leves da Válvula Solenoide Dupla (LAC13)
    addLinGrad('vd-frosted', '0%', '0%', '100%', '0%', [['0%', '#94a3b8'], ['28%', '#e2e8f0'], ['52%', '#f8fafc'], ['80%', '#cbd5e1'], ['100%', '#64748b']]);
    addLinGrad('vd-pink', '0%', '0%', '100%', '0%', [['0%', '#be123c'], ['50%', '#fb7185'], ['100%', '#9f1239']]);
    addLinGrad('vd-coil', '0%', '0%', '100%', '100%', [['0%', '#333942'], ['50%', '#1e2228'], ['100%', '#0f1216']]);
    addLinGrad('vd-brass', '0%', '0%', '0%', '100%', [['0%', '#fef08a'], ['48%', '#eab308'], ['100%', '#a16207']]);
    // Gradientes leves do Atuador de Acoplamento LAC13
    addLinGrad('at-white', '0%', '0%', '100%', '100%', [['0%', '#ffffff'], ['60%', '#f1f5f9'], ['100%', '#cbd5e1']]);
    addLinGrad('at-green', '0%', '0%', '100%', '100%', [['0%', '#4ade80'], ['55%', '#16a34a'], ['100%', '#14532d']]);
    // Gradientes leves: Botão Gangorra KCD1, LED Vermelho 5mm e Diodo 1N4007
    addLinGrad('gng-bezel', '0%', '0%', '100%', '100%', [['0%', '#334155'], ['45%', '#1e293b'], ['100%', '#0f172a']]);
    addLinGrad('gng-off', '0%', '0%', '0%', '100%', [['0%', '#475569'], ['35%', '#1e293b'], ['70%', '#111827'], ['100%', '#030712']]);
    addLinGrad('gng-on', '0%', '0%', '0%', '100%', [['0%', '#7f1d1d'], ['35%', '#b91c1c'], ['75%', '#dc2626'], ['100%', '#ef4444']]);
    addLinGrad('led-red-off', '0%', '0%', '0%', '100%', [['0%', '#dc2626'], ['40%', '#991b1b'], ['100%', '#450a0a']]);
    addLinGrad('led-red-on', '0%', '0%', '0%', '100%', [['0%', '#ff6b6b'], ['45%', '#ef4444'], ['100%', '#b91c1c']]);
    addLinGrad('dio-body', '0%', '0%', '0%', '100%', [['0%', '#334155'], ['30%', '#1e293b'], ['75%', '#0f172a'], ['100%', '#020617']]);
    addLinGrad('dio-band', '0%', '0%', '0%', '100%', [['0%', '#f8fafc'], ['45%', '#cbd5e1'], ['100%', '#64748b']]);

    svg.appendChild(defs);
    ultimoRaioXKey = '';
    var fundo = el('rect', { id: 'fundo-mesa', x: 0, y: 0, width: VB_W, height: VB_H, fill: 'url(#grade)' });
    fundo.addEventListener('click', function (e) { cliqueMesa(e); });
    svg.appendChild(fundo);

    circ.componentes.forEach(function (c) { svg.appendChild(desenharComp(c)); });

    // Amostragem geométrica leve de pontos ao longo da polilinha do fio (para chamas, fumaça e termômetro)
    function pontosFioAmostra(pA, pB, pts, fracs) {
      var poly = [pA].concat(pts || []).concat([pB]);
      var segs = [], total = 0;
      for (var si = 0; si < poly.length - 1; si++) {
        var dx = poly[si + 1].x - poly[si].x, dy = poly[si + 1].y - poly[si].y;
        var len = Math.hypot(dx, dy);
        segs.push({ a: poly[si], b: poly[si + 1], len: len, ini: total });
        total += len;
      }
      if (total < 1) return fracs.map(function () { return { x: pA.x, y: pA.y }; });
      return fracs.map(function (fr) {
        var alvo = total * fr;
        for (var sj = 0; sj < segs.length; sj++) {
          var sg = segs[sj];
          if (alvo <= sg.ini + sg.len || sj === segs.length - 1) {
            var k = sg.len > 0.01 ? clamp((alvo - sg.ini) / sg.len, 0, 1) : 0;
            return { x: sg.a.x + (sg.b.x - sg.a.x) * k, y: sg.a.y + (sg.b.y - sg.a.y) * k };
          }
        }
        return { x: pA.x, y: pA.y };
      });
    }

    // Fios focáveis na borracha, em Ajustar (troca bitola no lugar!) e no Alicate Amperímetro (medir + AMP)
    var fioTool = (ferramenta === 'medir' && mmModo === 'AMP') ? 'borracha,ajustar,medir' : 'borracha,ajustar';
    circ.fios.forEach(function (f) {
      if (!bornaVisivel(f.a) || !bornaVisivel(f.b)) return;
      var pA = bornePos(f.a), pB = bornePos(f.b);
      var d = caminhoFio(pA, pB, f.pontos);
      var fioInterativo = (ferramenta === 'borracha' || ferramenta === 'ajustar') || (ferramenta === 'medir' && mmModo === 'AMP');
      var g = el('g', { 'class': 'fx fiog', tabindex: '0', 'data-key': 'w:' + f.id, 'data-fio': f.id, 'data-tool': fioTool,
                        'pointer-events': fioInterativo ? 'auto' : 'none' });
      if (selecaoMesa && selecaoMesa.tipo === 'fio' && selecaoMesa.id === f.id) g.classList.add('selecionado');
      var esp = f.bitola >= 10 ? 9.5 : (f.bitola >= 6 ? 8 : (f.bitola >= 4 ? 7 : (f.bitola >= 2.5 ? 6 : 5)));
      // Chicote flat BWL11 (Potência CN2 ↔ Interface CN3): fios fininhos (26 AWG) como no cabo real
      var ehFlatBwl = (function () {
        var ca = obter(String(f.a).split('.')[0]), cb = obter(String(f.b).split('.')[0]);
        if (!ca || !cb) return false;
        var tA = ca.tipo, tB = cb.tipo;
        return ((tA === 'placa_bwl11' && tB === 'placa_interface_bwl11') || (tA === 'placa_interface_bwl11' && tB === 'placa_bwl11')) &&
               /\.CN[23]_[1-8]$/.test(f.a) && /\.CN[23]_[1-8]$/.test(f.b);
      })();
      if (ehFlatBwl) esp = 1.7;
      g.appendChild(el('path', { 'class': 'anel', d: d, 'stroke-width': ehFlatBwl ? 5 : 15 }));
      var ampMark = el('path', { d: d, fill: 'none', stroke: '#38bdf8', 'stroke-width': 13, 'stroke-linecap': 'round', opacity: 0, 'pointer-events': 'none' });
      g.appendChild(ampMark);
      var calor = el('path', { d: d, fill: 'none', stroke: '#fb923c', 'stroke-width': esp + 9, 'stroke-linecap': 'round', 'stroke-opacity': '0.65', display: 'none', 'pointer-events': 'none' });
      g.appendChild(calor);
      var capaBg = el('path', { d: d, fill: 'none', stroke: '#0b1220', 'stroke-width': ehFlatBwl ? esp + 0.9 : esp + 4, 'stroke-linecap': ehFlatBwl ? 'butt' : 'round', 'stroke-linejoin': ehFlatBwl ? 'round' : 'miter', 'pointer-events': 'none' });
      g.appendChild(capaBg);
      var cor = corPorId(f.cor);
      var linhaCor = el('path', { d: d, fill: 'none', stroke: cor.hex, 'stroke-width': esp, 'stroke-linecap': 'round', 'pointer-events': 'none' });
      g.appendChild(linhaCor);
      if (cor.id === 'fase2' || cor.id === 'preto') g.appendChild(el('path', { d: d, fill: 'none', stroke: '#94a3b8', 'stroke-width': 1.2, 'stroke-dasharray': '2 9', 'pointer-events': 'none' }));
      var fluxo = el('path', { d: d, fill: 'none', stroke: '#fef08a', 'stroke-width': ehFlatBwl ? 1 : 3.5, 'stroke-dasharray': ehFlatBwl ? '3 9' : '6 18', 'stroke-linecap': 'round', display: 'none', 'pointer-events': 'none' });
      g.appendChild(fluxo);

      // Efeitos térmicos do cabo: fumaça, chamas animadas e termômetro
      var ptsF = pontosFioAmostra(pA, pB, f.pontos, [0.24, 0.5, 0.76]);
      var fumacaG = el('g', { display: 'none', 'pointer-events': 'none' });
      var fogoG = el('g', { display: 'none', 'pointer-events': 'none' });
      ptsF.forEach(function (pt, idxF) {
        var clsD = idxF === 1 ? 'fumaca-puff d2' : (idxF === 2 ? 'fumaca-puff d3' : 'fumaca-puff');
        var fm = el('g', { transform: 'translate(' + Math.round(pt.x) + ',' + Math.round(pt.y - 4) + ')' });
        fm.appendChild(el('circle', { 'class': clsD, cx: 0, cy: 0, r: 7, fill: '#94a3b8' }));
        fm.appendChild(el('circle', { 'class': clsD, cx: 4, cy: -3, r: 5.5, fill: '#64748b' }));
        fumacaG.appendChild(fm);

        var fg = el('g', { transform: 'translate(' + Math.round(pt.x) + ',' + Math.round(pt.y) + ')' });
        fg.appendChild(el('path', {
          'class': 'chama-ext',
          d: 'M-9,2 C-11,-9 -4,-16 0,-26 C4,-16 11,-9 9,2 C6,7 -6,7 -9,2 Z',
          fill: '#ef4444', stroke: '#f97316', 'stroke-width': 1.2
        }));
        fg.appendChild(el('path', {
          'class': 'chama-int',
          d: 'M-5,2 C-6,-6 -2,-11 0,-18 C2,-11 6,-6 5,2 C3,5 -3,5 -5,2 Z',
          fill: '#fde047'
        }));
        fogoG.appendChild(fg);
      });
      g.appendChild(fumacaG);
      g.appendChild(fogoG);

      var midPt = ptsF[1];
      var tempTag = el('g', { transform: 'translate(' + Math.round(midPt.x) + ',' + Math.round(midPt.y - 26) + ')', display: 'none', 'pointer-events': 'none' });
      var tempRect = el('rect', { x: -34, y: -11, width: 68, height: 18, rx: 6, fill: '#450a0a', stroke: '#f97316', 'stroke-width': 1.5 });
      var tempTxt = el('text', { x: 0, y: 1.5, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 9.5, 'font-weight': 900 }, '70°C');
      tempTag.appendChild(tempRect); tempTag.appendChild(tempTxt);
      g.appendChild(tempTag);

      g.appendChild(el('path', { d: d, fill: 'none', stroke: 'rgba(0,0,0,0.001)', 'stroke-width': 18 }));
      g.addEventListener('click', function () { cliqueFio(f.id); });
      fioDyn[f.id] = {
        calor: calor, ampMark: ampMark, fluxo: fluxo, capaBg: capaBg, linhaCor: linhaCor, corHex: cor.hex,
        fumacaG: fumacaG, fogoG: fogoG, tempTag: tempTag, tempRect: tempRect, tempTxt: tempTxt
      };
      svg.appendChild(g);
    });

    // Bornes focáveis em fio e medir (inclusive na escala A, para medição em série com as 2 pontas!)
    var borneTool = 'fio,medir';
    circ.componentes.forEach(function (c) {
      M.TIPOS[c.tipo].bornes.forEach(function (b) {
        var bid = c.id + '.' + b;
        if (!bornaVisivel(bid)) return;
        var p = bornePos(bid), geo = GEO[c.tipo].bornes[b];
        var rotulo = geo.lab;
        if (c.tipo === 'fonte' && circ.rede === 'DC') rotulo = (b === 'F') ? '+' : (b === 'N' ? '−' : rotulo);
        if (rotulo) {
          var rv = rotVec(geo.dx, geo.dy, c.rot);
          var anc = rv.dx > 4 ? 'start' : (rv.dx < -4 ? 'end' : 'middle');
          svg.appendChild(el('text', { x: p.x + rv.dx, y: p.y + rv.dy, 'text-anchor': anc, fill: '#e2e8f0', 'font-size': 11, 'font-weight': 800, 'data-borne-comp': c.id }, rotulo));
        }
        var anelCor = '#d6b25e';
        if (c.tipo === 'fonte' || c.tipo === 'tomada') anelCor = (b === 'F') ? '#ef4444' : (b === 'N' ? (circ.rede === 'DC' && c.tipo === 'fonte' ? '#9ca3af' : '#38bdf8') : '#22c55e');
        if (b === 'pe' || b === 'GND') anelCor = '#22c55e';
        var g = el('g', { 'class': 'fx borne', tabindex: '0', 'data-key': 'b:' + bid, 'data-borne': bid, 'data-tool': borneTool });
        var bMicro = (c.tipo === 'interruptor' || c.tipo === 'interruptor_duplo' || c.tipo === 'threeway' || c.tipo === 'fourway' || c.tipo === 'tomada' || c.tipo === 'boia' || c.tipo === 'placa_cp3631575' || c.tipo === 'placa_interface_lac13' || c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11' || c.tipo === 'placa_bwl11' || c.tipo === 'placa_interface_bwl11' || c.tipo === 'pontalete_enel' || c.tipo === 'medidor_enel' || c.tipo === 'haste_terra' || c.tipo === 'pressostato_cwh12' || c.tipo === 'atuador_consul' || c.tipo === 'microswitch_tampa_cwh11' || c.tipo === 'trava_da072_lac13' || c.tipo === 'capacitor_12uf_lac13' || c.tipo === 'resistor' || c.tipo === 'led_vermelho' || c.tipo === 'diodo_1n4007' || c.tipo === 'conector_cn1_lac13' || c.tipo === 'conector_cn2_lac13');
        var bComp = (c.tipo === 'motor_weg_lac13' || c.tipo === 'valvula_dupla_lac13' || c.tipo === 'valvula_simples_cwh11' || c.tipo === 'atuador_lac13' || c.tipo === 'pressostato_emicol_lac13');
        g.appendChild(el('circle', { 'class': 'anel', cx: p.x, cy: p.y, r: bMicro ? 7 : (bComp ? 14 : 22) }));
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: bMicro ? 5 : (bComp ? 12 : 17), fill: 'rgba(0,0,0,0.001)' }));
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: bMicro ? 3.4 : (bComp ? 7.5 : 10), fill: '#fcd97d', stroke: anelCor, 'stroke-width': bMicro ? 1.5 : (bComp ? 2.6 : 3.5) }));
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: bMicro ? 1.2 : (bComp ? 2.6 : 3.5), fill: '#7c5a14' }));
        var pend = el('circle', { 'class': 'pendente', cx: p.x, cy: p.y, r: bMicro ? 6.5 : (bComp ? 13 : 20), fill: 'none', stroke: '#38bdf8', 'stroke-width': bMicro ? 2.2 : 3, display: 'none' });
        var sv = el('circle', { cx: p.x, cy: p.y, r: bMicro ? 6 : (bComp ? 11.5 : 16), fill: 'none', stroke: '#ef4444', 'stroke-width': bMicro ? 2.5 : 3.5, display: 'none' });
        var sp = el('circle', { cx: p.x, cy: p.y, r: bMicro ? 7.5 : (bComp ? 14 : 21), fill: 'none', stroke: '#f8fafc', 'stroke-width': bMicro ? 2 : 2.8, 'stroke-dasharray': '4 3', display: 'none' });
        var tv = el('text', { x: p.x, y: p.y - 24, 'text-anchor': 'middle', fill: '#fca5a5', 'font-size': 11, 'font-weight': 900, display: 'none' }, 'VΩ');
        var tp = el('text', { x: p.x, y: p.y + 34, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 11, 'font-weight': 900, display: 'none' }, 'COM');
        [pend, sv, sp, tv, tp].forEach(function (n) { g.appendChild(n); });
        g.addEventListener('click', function () { cliqueBorne(bid); });
        borneDyn[bid] = { pend: pend, sv: sv, sp: sp, tv: tv, tp: tp };
        svg.appendChild(g);
      });
    });

    var corpos = svg.querySelectorAll('.comp');
    for (var i = 0; i < corpos.length; i++) (function (n) {
      n.addEventListener('click', function (ev) { cliqueComp(n.getAttribute('data-comp'), false, ev); });
      n.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        var c = obter(n.getAttribute('data-comp'));
        if (!c) return;
        c.rot = (((c.rot || 0) + 90) % 360);
        toast('🔄 ' + nomeComp(c) + ': ' + c.rot + '°', 'info', 1400);
        renderMesa();
      });
      if (n.getAttribute('data-comp') === moverId) n.classList.add('pegado');
      if (selecaoMesa && selecaoMesa.tipo === 'comp' && selecaoMesa.id === n.getAttribute('data-comp')) n.classList.add('selecionado');
    })(corpos[i]);
    validarSelecaoMesa();
    atualizarContextuais();

    var el2 = el('path', { id: 'elastico', d: '', fill: 'none', stroke: '#38bdf8', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '10 6', display: 'none', 'pointer-events': 'none' });
    svg.appendChild(el2);
    svg.appendChild(el('g', { id: 'fio-preview-nos', 'pointer-events': 'none' }));
    svg.appendChild(el('g', { id: 'raiox-labels', 'pointer-events': 'none' }));
    svg.appendChild(el('g', { id: 'guia-overlay', 'pointer-events': 'none' }));
    if (window.BancadaAvancada && typeof window.BancadaAvancada.posRenderMesa === 'function') {
      window.BancadaAvancada.posRenderMesa(svg, obterCtxAvancado());
    }

    if (chave) {
      var alvo = svg.querySelector('[data-key="' + chave + '"]');
      if (alvo) { alvo.focus({ preventScroll: true }); }
      else if (chave.charAt(0) === 'w' || chave.charAt(0) === 'c') { focarPadrao(); }
    }
    atualizarDinamico();
  }

  /* ----------------------------- atualização viva -------------------------- */
  function atualizarDinamico() {
    if (!res) return;
    var temChuv = false, fugaAtiva = false;
    circ.componentes.forEach(function (c) {
      var d = dyn[c.id], e = c.estado;
      if (!d) return;
      if (c.tipo === 'fonte') {
        d.v.textContent = circ.rede === 'DC' ? fmtN(circ.vdc, 1) + ' V' : (circ.rede + ' V');
        d.led.setAttribute('fill', circ.energizado ? '#22c55e' : '#475569');
        d.st.textContent = circ.energizado ? 'ENERGIZADA' : 'DESLIGADA';
      } else if (c.tipo === 'disjuntor') {
        var ty = 0;
        if (e.desarmado) {
          ty = 5.2;
          d.lever.setAttribute('fill', 'url(#steck-handle-trip)');
          d.indOff.setAttribute('opacity', '0');
          d.indOn.setAttribute('opacity', '0');
          d.tripBadge.setAttribute('display', 'inline');
        } else if (e.ligado) {
          ty = 0;
          d.lever.setAttribute('fill', 'url(#steck-handle)');
          d.indOff.setAttribute('opacity', '0');
          d.indOn.setAttribute('opacity', '0.95');
          d.tripBadge.setAttribute('display', 'none');
        } else {
          ty = 10.5;
          d.lever.setAttribute('fill', 'url(#steck-handle)');
          d.indOff.setAttribute('opacity', '0.95');
          d.indOn.setAttribute('opacity', '0');
          d.tripBadge.setAttribute('display', 'none');
        }
        d.leverGrp.style.transform = 'translateY(' + ty + 'px)';
        d.leverGrp.setAttribute('transform', 'translate(0,' + ty + ')');
      } else if (c.tipo === 'dr') {
        var tyDr = 0;
        if (e.desarmado) {
          tyDr = 5.8;
          d.lever.setAttribute('fill', 'url(#steck-handle-trip)');
          d.indOff.setAttribute('opacity', '0');
          d.indOn.setAttribute('opacity', '0');
          d.flag.setAttribute('fill', '#f59e0b');
          d.tripBadge.setAttribute('display', 'inline');
        } else if (e.ligado) {
          tyDr = 0;
          d.lever.setAttribute('fill', 'url(#dr-handle)');
          d.indOff.setAttribute('opacity', '0');
          d.indOn.setAttribute('opacity', '0.95');
          d.flag.setAttribute('fill', '#ef4444');
          d.tripBadge.setAttribute('display', 'none');
        } else {
          tyDr = 11.5;
          d.lever.setAttribute('fill', 'url(#dr-handle)');
          d.indOff.setAttribute('opacity', '0.95');
          d.indOn.setAttribute('opacity', '0');
          d.flag.setAttribute('fill', '#22c55e');
          d.tripBadge.setAttribute('display', 'none');
        }
        d.leverGrp.style.transform = 'translateY(' + tyDr + 'px)';
        d.leverGrp.setAttribute('transform', 'translate(0,' + tyDr + ')');
      } else if (c.tipo === 'dps') {
        d.win.setAttribute('fill', e.queimado ? 'url(#dps-fail)' : 'url(#dps-ok)');
        d.winTxt.textContent = e.queimado ? 'TROCAR' : 'OK';
        d.st.textContent = e.queimado ? '⚡ TROCAR REFIL!' : 'ATIVO • OK=SURTO';
        d.st.setAttribute('fill', e.queimado ? '#b91c1c' : '#15803d');
      } else if (c.tipo === 'interruptor') {
        if (d.intMod) d.intMod.syncEstado({ ligado: !!e.ligado });
        d.st.textContent = e.ligado ? 'LIGADO' : 'DESLIGADO';
        d.st.setAttribute('fill', e.ligado ? '#4ade80' : '#94a3b8');
        if (d.stBg) d.stBg.setAttribute('stroke', e.ligado ? '#22c55e' : '#64748b');
      } else if (c.tipo === 'interruptor_duplo') {
        if (d.duploMod) d.duploMod.syncEstado(e);
        if (d.st) {
          d.st.textContent = '1 ' + (e.t1 ? 'ON' : 'OFF') + ' • 2 ' + (e.t2 ? 'ON' : 'OFF');
          d.st.setAttribute('fill', (e.t1 || e.t2) ? '#4ade80' : '#94a3b8');
        }
        if (d.stBg) d.stBg.setAttribute('stroke', (e.t1 || e.t2) ? '#22c55e' : '#64748b');
      } else if (c.tipo === 'gangorra') {
        d.rocker.setAttribute('fill', e.ligado ? 'url(#gng-on)' : 'url(#gng-off)');
        d.rkTop.setAttribute('fill', e.ligado ? '#000000' : '#ffffff');
        d.rkTop.setAttribute('opacity', e.ligado ? '0.32' : '0.25');
        d.rkBot.setAttribute('fill', e.ligado ? '#ffffff' : '#000000');
        d.rkBot.setAttribute('opacity', e.ligado ? '0.30' : '0.45');
        d.symI.setAttribute('opacity', e.ligado ? '1' : '0.5');
        d.symO.setAttribute('opacity', e.ligado ? '0.5' : '1');
        var rotGngDyn = (c.props && c.props.rotulo) ? c.props.rotulo : 'GANGORRA';
        d.st.textContent = e.ligado ? (rotGngDyn + ' • I') : (rotGngDyn + ' • O');
        d.st.setAttribute('fill', e.ligado ? '#4ade80' : '#cbd5e1');
      } else if (c.tipo === 'led_vermelho') {
        if (e.queimado) {
          d.glow.setAttribute('opacity', '0');
          d.dome.setAttribute('fill', '#334155');
          d.dome.setAttribute('stroke', '#94a3b8');
          d.core.setAttribute('opacity', '0');
          d.intern.setAttribute('stroke', '#0f172a');
          d.st.textContent = 'QUEIMADO';
          d.st.setAttribute('fill', '#fca5a5');
        } else if (e.aceso) {
          var br = e.brilho || 0.7;
          d.glow.setAttribute('opacity', (0.45 + 0.55 * br).toFixed(2));
          d.dome.setAttribute('fill', 'url(#led-red-on)');
          d.dome.setAttribute('stroke', '#fecaca');
          d.core.setAttribute('opacity', (0.35 + 0.55 * br).toFixed(2));
          d.intern.setAttribute('stroke', '#7f1d1d');
          var rotLedOn = (c.props && c.props.rotulo) ? (c.props.rotulo + ' • ON') : ((e.iMa || 0) + ' mA');
          d.st.textContent = rotLedOn;
          d.st.setAttribute('fill', '#4ade80');
        } else {
          d.glow.setAttribute('opacity', '0');
          d.dome.setAttribute('fill', 'url(#led-red-off)');
          d.dome.setAttribute('stroke', '#f87171');
          d.core.setAttribute('opacity', '0');
          d.intern.setAttribute('stroke', '#450a0a');
          d.st.textContent = (c.props && c.props.rotulo) ? c.props.rotulo : 'LED 5mm';
          d.st.setAttribute('fill', '#fca5a5');
        }
      } else if (c.tipo === 'diodo_1n4007') {
        if (e.queimado) {
          d.body.setAttribute('stroke', '#ef4444');
          d.ind.setAttribute('opacity', '0');
          d.st.textContent = 'ABERTO (OK)';
          d.st.setAttribute('fill', '#fca5a5');
        } else if (e.emCurto) {
          d.body.setAttribute('stroke', '#f97316');
          d.ind.setAttribute('opacity', '0');
          d.st.textContent = 'CURTO (0 Ω)';
          d.st.setAttribute('fill', '#fb923c');
        } else if (e.conduzindo) {
          d.body.setAttribute('stroke', '#22c55e');
          d.ind.setAttribute('opacity', '1');
          d.st.textContent = (e.iMa || 0) + ' mA';
          d.st.setAttribute('fill', '#4ade80');
        } else {
          d.body.setAttribute('stroke', '#64748b');
          d.ind.setAttribute('opacity', '0');
          d.st.textContent = '1N4007';
          d.st.setAttribute('fill', '#e2e8f0');
        }
      } else if (c.tipo === 'conector_cn1_lac13' || c.tipo === 'conector_cn2_lac13') {
        var conOk = e.conectado !== false;
        d.macho.setAttribute('transform', conOk ? '' : 'translate(-4, 0)');
        d.femea.setAttribute('transform', conOk ? '' : 'translate(4, 0)');
        d.pontes.setAttribute('opacity', conOk ? '1' : '0');
        d.st.textContent = conOk ? 'PLUGADO (OK)' : 'DESPLUGADO';
        d.st.setAttribute('fill', conOk ? '#4ade80' : '#fbbf24');
      } else if (c.tipo === 'threeway') {
        if (d.twMod) d.twMod.syncEstado(e);
        if (d.st) d.st.textContent = e.pos === 0 ? 'C → A' : 'C → B';
      } else if (c.tipo === 'fourway') {
        if (d.fwMod) d.fwMod.syncEstado(e);
        if (d.st) d.st.textContent = e.pos === 0 ? 'RETO ═' : 'CRUZADO ✕';
      } else if (c.tipo === 'tomada') {
        var vt = Math.abs(M.medirTensao(circ, res, c.id + '.F', c.id + '.N', 'VAC'));
        var cg = e.carga || 0;
        var ativa = res.energizado && vt > 30;
        if (d.tomMod) d.tomMod.syncEstado({ ativa: ativa, carga: cg, corrente: c.props.In || 10 });
        if (cg === 1) {
          d.st.textContent = ativa ? '🔌 FURADEIRA' : 'PLUG 600 W';
          d.st.setAttribute('fill', ativa ? '#4ade80' : '#94a3b8');
          if (d.stBg) d.stBg.setAttribute('stroke', ativa ? '#22c55e' : '#64748b');
        } else if (cg === 2) {
          d.st.textContent = ativa ? '🔌 SECADOR' : 'PLUG 1800 W';
          d.st.setAttribute('fill', ativa ? '#fb923c' : '#94a3b8');
          if (d.stBg) d.stBg.setAttribute('stroke', ativa ? '#f97316' : '#64748b');
        } else {
          d.st.textContent = ativa ? Math.round(vt) + ' V ATIVA' : ('TOMADA ' + (c.props.In || 10) + ' A');
          d.st.setAttribute('fill', ativa ? '#4ade80' : '#cbd5e1');
          if (d.stBg) d.stBg.setAttribute('stroke', ativa ? '#22c55e' : '#64748b');
        }
      } else if (c.tipo === 'lampada') {
        var v = Math.abs(res.compV[c.id] || 0), r = Math.pow(v / c.props.vnom, 2);
        if (e.queimada) {
          d.bulb.setAttribute('fill', '#475569'); d.bulb.setAttribute('fill-opacity', 0.45); d.glow.setAttribute('opacity', 0);
          d.fil.setAttribute('d', 'M38,70 L42,48 L47,56 M53,56 L58,48 L62,70'); d.fil.setAttribute('stroke', '#ef4444');
          d.st.textContent = 'QUEIMADA (OK troca)'; d.st.setAttribute('fill', '#fca5a5');
        } else {
          var k = Math.min(1, r);
          d.bulb.setAttribute('fill', r > 1.15 ? '#fff7ae' : '#fde047');
          d.bulb.setAttribute('fill-opacity', (0.12 + 0.88 * k).toFixed(2));
          d.glow.setAttribute('opacity', (k * 0.85).toFixed(2));
          d.fil.setAttribute('d', 'M38,70 L42,48 L50,60 L58,48 L62,70'); d.fil.setAttribute('stroke', k > 0.2 ? '#f59e0b' : '#94a3b8');
          d.st.textContent = c.props.P + ' W • ' + c.props.vnom + ' V'; d.st.setAttribute('fill', '#e2e8f0');
        }
      } else if (c.tipo === 'chuveiro') {
        temChuv = true; if (e.fuga) fugaAtiva = true;
        var vc = Math.abs(res.compV[c.id] || 0), ativoCh = res.energizado && !e.queimado && e.nivel > 0 && vc > 50;
        var coresNiv = ['#334155', '#0284c7', '#d97706', '#dc2626'];
        d.badge.setAttribute('fill', e.queimado ? '#7f1d1d' : coresNiv[e.nivel || 0]);
        d.st.textContent = e.queimado ? 'QUEIMOU (OK)' : NIVEL_CHUV[e.nivel || 0];
        d.agua.setAttribute('opacity', ativoCh ? '1' : '0');
        var corAgua = e.nivel === 3 ? '#f97316' : (e.nivel === 2 ? '#fbbf24' : '#38bdf8');
        for (var j = 0; j < d.agua.children.length; j++) d.agua.children[j].setAttribute('stroke', corAgua);
        d.fugaTag.setAttribute('display', e.fuga ? 'inline' : 'none');
      } else if (c.tipo === 'pulsador') {
        d.rocker.setAttribute('fill', e.pressionado ? 'url(#exa-rocker-on)' : 'url(#exa-rocker-off)');
        d.rkTop.setAttribute('fill', e.pressionado ? '#0f172a' : '#ffffff');
        d.rkTop.setAttribute('opacity', e.pressionado ? '0.26' : '0.88');
        d.rkBot.setAttribute('fill', e.pressionado ? '#ffffff' : '#0f172a');
        d.rkBot.setAttribute('opacity', e.pressionado ? '0.92' : '0.26');
        d.sinoIco.setAttribute('stroke', e.pressionado ? '#15803d' : '#475569');
        d.sinoIco.setAttribute('transform', e.pressionado ? 'translate(45, 46.2)' : 'translate(45, 45.2)');
        d.st.textContent = e.pressionado ? 'ATIVADO' : 'SOLTO';
        d.st.setAttribute('fill', e.pressionado ? '#15803d' : '#64748b');
      } else if (c.tipo === 'boia') {
        var fechada = M.boiaFechada(c);
        if (d.ebMod) d.ebMod.syncEstado({ cheia: !!e.cheia, fechada: fechada });
      } else if (c.tipo === 'campainha') {
        d.sino.setAttribute('class', e.tocando ? 'treme' : '');
        d.ondas.setAttribute('display', e.tocando ? 'inline' : 'none');
        d.st.textContent = e.queimada ? 'QUEIMOU (OK)' : (e.tocando ? '🔔 TOCANDO!' : 'CAMPAINHA');
        d.st.setAttribute('fill', e.queimada ? '#dc2626' : (e.tocando ? '#d97706' : '#475569'));
      } else if (c.tipo === 'motor') {
        d.rotor.setAttribute('class', e.girando ? 'rotor-gira' : (e.roncando ? 'treme' : ''));
        if (e.queimado) { d.st.textContent = 'QUEIMOU (OK)'; d.st.setAttribute('fill', '#fca5a5'); }
        else if (e.roncando) { d.st.textContent = '⚠ RONCANDO!'; d.st.setAttribute('fill', '#f97316'); }
        else if (e.girando) { d.st.textContent = '⚙ GIRANDO'; d.st.setAttribute('fill', '#4ade80'); }
        else { d.st.textContent = 'PARADO'; d.st.setAttribute('fill', '#cbd5e1'); }
      } else if (c.tipo === 'valvula') {
        d.agua.setAttribute('opacity', e.aberta ? '1' : '0');
        d.st.textContent = e.queimada ? 'QUEIMADA (OK)' : (e.aberta ? '💧 ENTRANDO ÁGUA' : 'FECHADA');
        d.st.setAttribute('fill', e.queimada ? '#fca5a5' : (e.aberta ? '#38bdf8' : '#cbd5e1'));
      } else if (c.tipo === 'valvula_dupla_lac13') {
        d.glowL.setAttribute('opacity', e.abertaCLD ? '0.9' : '0');
        d.glowR.setAttribute('opacity', e.abertaSFT ? '0.9' : '0');
        d.faultL.setAttribute('opacity', e.queimadaCLD ? '0.55' : '0');
        d.faultR.setAttribute('opacity', e.queimadaSFT ? '0.55' : '0');
        d.wIntL.setAttribute('opacity', e.abertaCLD ? '0.85' : '0.18');
        d.wIntR.setAttribute('opacity', e.abertaSFT ? '0.85' : '0.18');
        d.aguaL.setAttribute('display', e.abertaCLD ? 'inline' : 'none');
        d.aguaL.setAttribute('class', e.abertaCLD ? 'fluxo-corrente' : '');
        d.aguaR.setAttribute('display', e.abertaSFT ? 'inline' : 'none');
        d.aguaR.setAttribute('class', e.abertaSFT ? 'fluxo-corrente' : '');
        if (e.queimadaCLD || e.queimadaSFT) {
          d.st.textContent = e.queimadaCLD ? '⚠ CLD ABERTA (OL)' : '⚠ SFT ABERTA (OL)';
          d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.abertaCLD && e.abertaSFT) {
          d.st.textContent = '🌊 SABÃO + AMAC.'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else if (e.abertaCLD) {
          d.st.textContent = '💧 SABÃO (CLD)'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else if (e.abertaSFT) {
          d.st.textContent = '🧴 AMACIANTE (SFT)'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else {
          d.st.textContent = 'FECHADA • ' + c.props.vnom + 'V'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'valvula_simples_cwh11') {
        d.glow.setAttribute('opacity', e.aberta ? '0.9' : '0');
        d.fault.setAttribute('opacity', e.queimada ? '0.55' : '0');
        d.wInt.setAttribute('opacity', e.aberta ? '0.85' : '0.18');
        d.agua.setAttribute('display', e.aberta ? 'inline' : 'none');
        d.agua.setAttribute('class', e.aberta ? 'fluxo-corrente' : '');
        if (e.queimada) {
          d.st.textContent = '⚠ BOBINA ABERTA (OL)';
          d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.aberta) {
          d.st.textContent = '💧 ENTRANDO ÁGUA';
          d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else {
          d.st.textContent = 'FECHADA • ' + c.props.vnom + 'V';
          d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'eletrobomba') {
        d.helice.setAttribute('class', e.drenando ? 'rotor-gira' : '');
        d.st.textContent = e.queimada ? 'QUEIMADA (OK)' : (e.drenando ? '🌀 DRENANDO!' : 'PARADA');
        d.st.setAttribute('fill', e.queimada ? '#fca5a5' : (e.drenando ? '#4ade80' : '#cbd5e1'));
      } else if (c.tipo === 'bomba_emicol_lac13') {
        d.helice.setAttribute('class', e.drenando ? 'rotor-gira' : ((e.energizada && e.travada) ? 'treme' : ''));
        d.fluxo.setAttribute('display', e.drenando ? 'inline' : 'none');
        d.fluxo.setAttribute('class', e.drenando ? 'fluxo-corrente' : '');
        d.coilGlow.setAttribute('opacity', (e.energizada && e.travada) ? '0.68' : '0');
        if (e.queimada) {
          d.st.textContent = '💥 BOBINA ABERTA'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.travada) {
          d.st.textContent = e.energizada ? '⚠ TRAVADA (AQUECE)' : '⚠ HÉLICE TRAVADA';
          d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.drenando) {
          d.st.textContent = '💧 DRENANDO (34W)'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else {
          d.st.textContent = 'DESLIGADA • 34W'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'atuador') {
        d.braco.setAttribute('x', e.puxado ? '64' : '30');
        d.braco.setAttribute('fill', e.puxado ? '#22c55e' : '#94a3b8');
        d.st.textContent = e.queimada ? 'QUEIMADO (OK)' : (e.puxado ? 'FREIO LIBERADO' : 'FREIO ATIVO');
        d.st.setAttribute('fill', e.queimada ? '#fca5a5' : (e.puxado ? '#4ade80' : '#cbd5e1'));
      } else if (c.tipo === 'atuador_lac13') {
        var acop = !!(e.puxado && !e.queimado);
        var angA = (e.angulo != null) ? e.angulo : (acop ? 180 : 0);
        var levA = (-13 * Math.cos(angA * Math.PI / 180)).toFixed(1);
        d.cam.setAttribute('transform', 'rotate(' + angA.toFixed(1) + ' 63 46)');
        d.camPin.setAttribute('transform', 'rotate(' + angA.toFixed(1) + ' 63 46)');
        d.lever.setAttribute('transform', 'rotate(' + levA + ' 63 84)');
        d.faultRing.setAttribute('opacity', e.queimado ? '0.9' : '0');
        if (e.queimado) {
          d.st.textContent = '💥 BOBINA ABERTA'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (c.props && c.props.modoPulso) {
          var tCrono = (e.crono || 0).toFixed(1).replace('.', ',');
          if (e.girando) {
            if (e.fasePos === 'lavar') {
              d.st.textContent = 'LAVAR • ' + tCrono + 's / 3s'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#0ea5e9');
            } else if (e.fasePos === 'centrif') {
              d.st.textContent = 'CENTRIF. • ' + tCrono + 's / 9s'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
            } else if (e.fasePos === 'trans_centrif') {
              d.st.textContent = '🔄 INDO P/ CENTRIF.'; d.st.setAttribute('fill', '#fde047'); d.stBg.setAttribute('stroke', '#f59e0b');
            } else {
              d.st.textContent = '🔄 INDO P/ LAVAR'; d.st.setAttribute('fill', '#fde047'); d.stBg.setAttribute('stroke', '#f59e0b');
            }
          } else if (e.fasePos === 'lavar') {
            d.st.textContent = 'LAVAR (3s) • IN1 FECH.'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#0ea5e9');
          } else if (e.fasePos === 'centrif') {
            d.st.textContent = 'CENTRIF. (9s) • IN1 FECH.'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
          } else {
            d.st.textContent = 'AGITAÇÃO • IN1 AB.'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
          }
        } else if (e.girando) {
          d.st.textContent = '🔄 PROCURANDO POS...'; d.st.setAttribute('fill', '#fde047'); d.stBg.setAttribute('stroke', '#f59e0b');
        } else if (acop) {
          d.st.textContent = '⚙ CENTRIF. • IN1 FECH.'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else {
          d.st.textContent = 'AGITAÇÃO • IN1 AB.'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'atuador_consul') {
        if (d.atcMod) d.atcMod.syncEstado(e);
        if (e.queimado) {
          d.st.textContent = '💥 BOBINA ABERTA (OL)'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.puxado) {
          d.st.textContent = (e.progresso || 0) >= 0.92 ? '▶ BRAÇO RETRAÍDO • LIVRE' : '▶ ENCOLHENDO BRAÇO...';
          d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else {
          d.st.textContent = 'REPOUSO • FREIO ATIVO'; d.st.setAttribute('fill', '#fde047'); d.stBg.setAttribute('stroke', '#f59e0b');
        }
      } else if (c.tipo === 'pressostato') {
        d.br.setAttribute('y2', e.cheio ? '63' : '41');
        if (d.niv) d.niv.setAttribute('width', Math.round((e.nivel != null ? e.nivel : (e.cheio ? 1 : 0)) * 66));
        d.st.textContent = e.cheio ? 'CHEIO (11→13)' : 'VAZIO (11→12)';
        d.st.setAttribute('fill', e.cheio ? '#15803d' : '#0369a1');
      } else if (c.tipo === 'pressostato_emicol_lac13') {
        var nNomes = ['EX.BAIXO', 'BAIXO', 'MÉDIO', 'ALTO'];
        var nAngs = [-18, -6, 6, 18];
        var ns = c.props.nivelSel != null ? c.props.nivelSel : 2;
        var nv = e.nivel != null ? e.nivel : (e.cheio ? 1 : 0);
        d.shaft.setAttribute('transform', 'rotate(' + nAngs[ns] + ' 32 30)');
        d.diaph.setAttribute('transform', 'translate(0 ' + (-(nv * 2.5)).toFixed(1) + ')');
        d.niv.setAttribute('width', Math.round(nv * 88));
        d.airFlow.setAttribute('display', nv > 0.05 ? 'inline' : 'none');
        d.airFlow.setAttribute('class', nv > 0.05 ? 'fluxo-corrente' : '');
        if (e.travadoAberto) {
          d.led.setAttribute('fill', '#ef4444');
          d.st.textContent = '⚠ TRAVADO (OL)'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.cheio) {
          d.led.setAttribute('fill', '#22c55e');
          d.st.textContent = 'CHEIO • ' + nNomes[ns] + ' (0Ω)'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else {
          d.led.setAttribute('fill', '#64748b');
          d.st.textContent = (nv > 0.05 ? 'ENCHENDO ' + Math.round(nv * 100) + '%' : 'VAZIO • ' + nNomes[ns]);
          d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'pressostato_cwh12') {
        if (d.presCwhMod) d.presCwhMod.syncEstado(e, c.props);
        var nCw = ['EX.BAIXO', 'BAIXO', 'MÉDIO', 'ALTO'];
        var nsCw = c.props.nivelSel != null ? c.props.nivelSel : 2;
        var nvCw = e.nivel != null ? e.nivel : (e.cheio ? 1 : 0);
        if (e.travadoAberto) {
          d.st.textContent = '⚠ TRAVADO (C-NF/NA OL)'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.cheio) {
          d.st.textContent = 'CHEIO (C↔NA) • ' + nCw[nsCw]; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else {
          d.st.textContent = (nvCw > 0.05 ? 'ENCHENDO ' + Math.round(nvCw * 100) + '% (C↔NF)' : 'VAZIO (C↔NF) • ' + nCw[nsCw]);
          d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        }
      } else if (c.tipo === 'trava_tampa') {
        d.led.setAttribute('fill', e.fechada ? '#22c55e' : '#ef4444');
        d.ico.textContent = e.fechada ? 'FECHADA' : 'ABERTA';
        d.st.textContent = e.fechada ? 'CONTATO FECHADO' : 'CONTATO ABERTO';
        d.st.setAttribute('fill', e.fechada ? '#15803d' : '#b91c1c');
      } else if (c.tipo === 'microswitch_tampa_cwh11') {
        if (d.mswMod) d.mswMod.syncEstado(e);
        if (e.defeito === 'open') {
          d.st.textContent = '⚠ CONTATO ISOLADO (OL)'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.defeito === 'short') {
          d.st.textContent = '⚠ TRAVADO FECHADO (0Ω)'; d.st.setAttribute('fill', '#fde047'); d.stBg.setAttribute('stroke', '#f59e0b');
        } else if (e.fechada) {
          d.st.textContent = 'TAMPA FECHADA (0 Ω)'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else {
          d.st.textContent = 'TAMPA ABERTA (OL)'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        }
      } else if (c.tipo === 'trava_da072_lac13') {
        var stLock = e.defeito ? 'fault' : (e.travada ? 'locked' : (e.fechada ? 'closed' : 'open'));
        if (d.trMod) d.trMod.setState(stLock);
        if (stLock === 'fault') {
          d.st.textContent = '⚠ DA072 PTC ABERTO'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (stLock === 'locked') {
          d.st.textContent = '🔒 TRAVADA (PTC ON)'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else if (stLock === 'closed') {
          d.st.textContent = '🚪 FECHADA (LID OK)'; d.st.setAttribute('fill', '#fbbf24'); d.stBg.setAttribute('stroke', '#f59e0b');
        } else {
          d.st.textContent = '🔓 TAMPA ABERTA'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        }
      } else if (c.tipo === 'cap_lav') {
        d.st.textContent = e.aberto ? '⚠ ABERTO (OK)' : 'BOM (OK abre)';
        d.st.setAttribute('fill', e.aberto ? '#dc2626' : '#15803d');
      } else if (c.tipo === 'capacitor_12uf_lac13') {
        var mCap = e.modo || (e.aberto ? 'open' : 'ok');
        if (d.capMod) d.capMod.setState(mCap);
        if (mCap === 'weak') {
          d.st.textContent = '⚠ FRACO • 5.4 µF'; d.st.setAttribute('fill', '#fbbf24'); d.stBg.setAttribute('stroke', '#f59e0b');
        } else if (mCap === 'open') {
          d.st.textContent = '○ ABERTO • 0.0 µF'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#94a3b8');
        } else if (mCap === 'short') {
          d.st.textContent = '✕ EM CURTO • 0.0 Ω'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else {
          d.st.textContent = 'ÍNTEGRO • 12.0 µF'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        }
      } else if (c.tipo === 'motor_lav') {
        d.rotor.setAttribute('class', e.sentido === 1 ? 'rotor-gira' : (e.sentido === -1 ? 'rotor-gira-inv' : (e.roncando ? 'treme' : '')));
        if (e.queimado) { d.st.textContent = 'QUEIMADO (OK)'; d.st.setAttribute('fill', '#fca5a5'); }
        else if (e.roncando) { d.st.textContent = '⚠ RONCANDO!'; d.st.setAttribute('fill', '#f97316'); }
        else if (e.sentido === 1) { d.st.textContent = '↻ HORÁRIO'; d.st.setAttribute('fill', '#4ade80'); }
        else if (e.sentido === -1) { d.st.textContent = '↺ ANTI-HORÁRIO'; d.st.setAttribute('fill', '#38bdf8'); }
        else { d.st.textContent = 'PARADO'; d.st.setAttribute('fill', '#cbd5e1'); }
      } else if (c.tipo === 'motor_weg_lac13') {
        d.corpo.classList.toggle('treme', !!(e.roncando || e.sentido !== 0));
        d.sheen.classList.toggle('weg-sheen-cw', e.sentido === 1);
        d.sheen.classList.toggle('weg-sheen-ccw', e.sentido === -1);
        d.sheen.setAttribute('display', e.sentido !== 0 ? 'inline' : 'none');
        d.dirInd.setAttribute('display', e.sentido !== 0 ? 'inline' : 'none');
        if (e.sentido === 1) {
          d.dirTxt.textContent = '↻ CW (HORÁRIO)';
          d.dirArrow.setAttribute('points', '114,11 108,8 109,14');
          d.dirArc.setAttribute('stroke', '#38bdf8'); d.dirArrow.setAttribute('fill', '#38bdf8'); d.dirTxt.setAttribute('fill', '#38bdf8');
        } else if (e.sentido === -1) {
          d.dirTxt.textContent = '↺ CCW (ANTI-HOR.)';
          d.dirArrow.setAttribute('points', '62,11 68,8 67,14');
          d.dirArc.setAttribute('stroke', '#34d399'); d.dirArrow.setAttribute('fill', '#34d399'); d.dirTxt.setAttribute('fill', '#34d399');
        }
        if (e.queimado) {
          d.st.textContent = '💥 QUEIMADO'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.termicoAberto) {
          d.st.textContent = '⚠ TÉRMICO ABERTO'; d.st.setAttribute('fill', '#fca5a5'); d.stBg.setAttribute('stroke', '#ef4444');
        } else if (e.roncando) {
          d.st.textContent = '⚠ RONCANDO (CAP?)'; d.st.setAttribute('fill', '#fbbf24'); d.stBg.setAttribute('stroke', '#f59e0b');
        } else if (e.sentido === 1) {
          d.st.textContent = '↻ CW 1620 RPM'; d.st.setAttribute('fill', '#4ade80'); d.stBg.setAttribute('stroke', '#22c55e');
        } else if (e.sentido === -1) {
          d.st.textContent = '↺ CCW 1620 RPM'; d.st.setAttribute('fill', '#38bdf8'); d.stBg.setAttribute('stroke', '#38bdf8');
        } else {
          d.st.textContent = 'PARADO • TÉRM. OK'; d.st.setAttribute('fill', '#cbd5e1'); d.stBg.setAttribute('stroke', '#475569');
        }
      } else if (c.tipo === 'placa_lav' || c.tipo === 'placa_cp3631575') {
        if (e.rodando && e.tampaAberta) {
          d.st.textContent = '⚠ TAMPA ABERTA';
          d.st.setAttribute('fill', '#fca5a5');
          d.etapaBadge.setAttribute('fill', '#7f1d1d');
        } else if (e.rodando && (e.erro === 'A03' || e.erro === 'A04a')) {
          d.st.textContent = e.erro === 'A03' ? '⚠ A03 TRAVA' : '⚠ A04a ATUAD.';
          d.st.setAttribute('fill', '#fca5a5');
          d.etapaBadge.setAttribute('fill', '#7f1d1d');
        } else {
          var nomesEt = ['DESLIGADA', '1. ENCHENDO', '2. AGITA ↻↺', '3. DRENANDO', '4. CENTRIF.'];
          var rest = e.rodando ? (e.pausado ? ' ⏸' : (' ' + Math.max(0, Math.ceil(60 - (e.tempoCiclo || 0))) + 's')) : '';
          d.st.textContent = nomesEt[e.etapa || 0] + rest;
          d.st.setAttribute('fill', e.pausado ? '#fde047' : '#fde047');
          d.etapaBadge.setAttribute('fill', e.rodando ? (e.pausado ? '#92400e' : '#065f46') : '#1e293b');
        }
        if (c.tipo === 'placa_cp3631575') {
          var mCP = modeloCP3631575(c.props);
          if (d.modelTxt) d.modelTxt.textContent = mCP.nome + ' • ' + (c.props.jp1 ? 'JP1✗' : 'JP1') + '/' + (c.props.jp3 ? 'JP3✗' : 'JP3');
          if (d.modelDot) d.modelDot.setAttribute('fill', mCP.cor);
          if (d.cpMod) d.cpMod.syncJumpers(c.props.jp1, c.props.jp3);
          if (d.in0Bg && d.in0Txt) {
            var err0 = e.erro === 'A03';
            d.in0Bg.setAttribute('fill', err0 ? '#7f1d1d' : (e.in0Ok ? '#14532d' : '#1e293b'));
            d.in0Bg.setAttribute('stroke', err0 ? '#f87171' : (e.in0Ok ? '#22c55e' : '#475569'));
            d.in0Txt.setAttribute('fill', err0 ? '#fca5a5' : (e.in0Ok ? '#86efac' : '#94a3b8'));
            d.in0Txt.textContent = err0 ? 'IN0 ✗A03' : (e.in0Ok ? 'IN0 ✓' : 'IN0: —');
          }
          if (d.in1Bg && d.in1Txt) {
            var err1 = e.erro === 'A04a';
            d.in1Bg.setAttribute('fill', err1 ? '#7f1d1d' : (e.in1Ok ? '#14532d' : '#1e293b'));
            d.in1Bg.setAttribute('stroke', err1 ? '#f87171' : (e.in1Ok ? '#22c55e' : '#475569'));
            d.in1Txt.setAttribute('fill', err1 ? '#fca5a5' : (e.in1Ok ? '#86efac' : '#94a3b8'));
            d.in1Txt.textContent = err1 ? 'IN1 ✗A04' : (e.in1Ok ? 'IN1 ✓' : 'IN1: —');
          }
        }
      } else if (c.tipo === 'placa_interface_lac13') {
        if (d.ifMod) d.ifMod.syncEstado(e);
        if (d.flipTxt) d.flipTxt.textContent = e.viewSide === 'back' ? '🟩 Ver Frente' : '🟨 Ver Verso';
        if (d.st && d.stBg) {
          if (!e.alimentada) {
            d.st.textContent = '⚠ SEM +5V / CN3';
            d.st.setAttribute('fill', '#fca5a5');
            d.stBg.setAttribute('stroke', '#ef4444');
          } else if ((e.bootTimer || 0) > 0) {
            d.st.textContent = '🔊 BIP • TESTE LEDS';
            d.st.setAttribute('fill', '#fde047');
            d.stBg.setAttribute('stroke', '#f59e0b');
          } else if (!e.ligada) {
            d.st.textContent = 'STANDBY • +5V OK';
            d.st.setAttribute('fill', '#7dd3fc');
            d.stBg.setAttribute('stroke', '#38bdf8');
          } else {
            var stNm = window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx || 0] || 'NORMAL';
            d.st.textContent = 'LIGADA • ' + stNm + (e.serialOk ? ' • CN3 OK' : '');
            d.st.setAttribute('fill', '#4ade80');
            d.stBg.setAttribute('stroke', '#22c55e');
          }
        }
      } else if (c.tipo === 'placa_cwh12') {
        if (d.cwhMod) d.cwhMod.syncEstado(e);
        if (d.st && d.etapaBadge) {
          if ((e.autotesteTimer || 0) > 0) {
            d.st.textContent = 'AUTOTESTE ' + Math.ceil(e.autotesteTimer) + 's';
            d.st.setAttribute('fill', '#bbf7d0');
            d.etapaBadge.setAttribute('fill', '#14532d');
            d.etapaBadge.setAttribute('stroke', '#22c55e');
          } else if (!e.alimentada) {
            d.st.textContent = 'SEM REDE';
            d.st.setAttribute('fill', '#94a3b8');
            d.etapaBadge.setAttribute('fill', '#1e293b');
            d.etapaBadge.setAttribute('stroke', '#475569');
          } else if (!e.rodando) {
            d.st.textContent = 'EM ESPERA';
            d.st.setAttribute('fill', '#38bdf8');
            d.etapaBadge.setAttribute('fill', '#0f172a');
            d.etapaBadge.setAttribute('stroke', '#38bdf8');
          } else {
            var nmCw = ['EM ESPERA', '1. ENCHENDO', '2. AGITA ↻↺', '3. DRENANDO', '4. CENTRIF.'];
            var restCw = e.pausado ? ' ⏸' : (' ' + Math.max(0, Math.ceil(60 - (e.tempoCiclo || 0))) + 's');
            d.st.textContent = (nmCw[e.etapa || 0] || 'LIGADA') + restCw;
            d.st.setAttribute('fill', '#fde047');
            d.etapaBadge.setAttribute('fill', e.pausado ? '#92400e' : '#065f46');
            d.etapaBadge.setAttribute('stroke', '#22c55e');
          }
        }
        if (d.cwhInfoTxt && e.infoAtiva) {
          var txtInf = e.infoAtiva;
          if (txtInf.length > 64) txtInf = txtInf.slice(0, 61) + '...';
          d.cwhInfoTxt.textContent = txtInf;
        }
      } else if (c.tipo === 'placa_cwh11') {
        if (d.c11Mod) d.c11Mod.syncEstado(e);
        if (d.st && d.etapaBadge) {
          if ((e.autotesteTimer || 0) > 0) {
            d.st.textContent = 'LED TESTE ' + Math.ceil(e.autotesteTimer) + 's';
            d.st.setAttribute('fill', '#bbf7d0');
            d.etapaBadge.setAttribute('fill', '#14532d');
            d.etapaBadge.setAttribute('stroke', '#22c55e');
          } else if (!e.alimentada) {
            d.st.textContent = 'SEM REDE';
            d.st.setAttribute('fill', '#94a3b8');
            d.etapaBadge.setAttribute('fill', '#1e293b');
            d.etapaBadge.setAttribute('stroke', '#475569');
          } else if (e.rodando && e.tampaAberta) {
            d.st.textContent = '⚠ TAMPA ABERTA';
            d.st.setAttribute('fill', '#fca5a5');
            d.etapaBadge.setAttribute('fill', '#7f1d1d');
            d.etapaBadge.setAttribute('stroke', '#ef4444');
          } else if (!e.rodando) {
            d.st.textContent = 'EM ESPERA';
            d.st.setAttribute('fill', '#a5b4fc');
            d.etapaBadge.setAttribute('fill', '#0f172a');
            d.etapaBadge.setAttribute('stroke', '#818cf8');
          } else {
            var nm11 = ['EM ESPERA', '1. ENCHENDO', '2. AGITA ↻↺', '3. DRENANDO', '4. CENTRIF.'];
            var rest11 = e.pausado ? ' ⏸' : (' ' + Math.max(0, Math.ceil(60 - (e.tempoCiclo || 0))) + 's');
            d.st.textContent = (nm11[e.etapa || 0] || 'LIGADA') + rest11;
            d.st.setAttribute('fill', '#fde047');
            d.etapaBadge.setAttribute('fill', e.pausado ? '#92400e' : '#065f46');
            d.etapaBadge.setAttribute('stroke', '#22c55e');
          }
        }
        if (d.c11InfoTxt && e.infoAtiva) {
          var t11 = e.infoAtiva;
          if (t11.length > 62) t11 = t11.slice(0, 59) + '...';
          d.c11InfoTxt.textContent = t11;
        }
      } else if (c.tipo === 'medidor_enel') {
        if (d.medMod) d.medMod.syncEstado(e);
      } else if (c.tipo === 'haste_terra') {
        if (d.hstMod) d.hstMod.syncEstado(e);
      } else if (c.tipo === 'placa_bwl11') {
        if (d.b11Mod) d.b11Mod.syncEstado(e);
        if (d.st && d.etapaBadge) {
          if (!e.alimentada) {
            d.st.textContent = 'SEM REDE (127/220V)';
            d.st.setAttribute('fill', '#94a3b8'); d.etapaBadge.setAttribute('fill', '#1e293b'); d.etapaBadge.setAttribute('stroke', '#475569');
          } else if (e.rodando && e.tampaAberta) {
            d.st.textContent = '⚠ TAMPA ABERTA (TAM)';
            d.st.setAttribute('fill', '#fca5a5'); d.etapaBadge.setAttribute('fill', '#7f1d1d'); d.etapaBadge.setAttribute('stroke', '#ef4444');
          } else if (!e.rodando) {
            d.st.textContent = 'BWL11 • STANDBY (CP 3621500)';
            d.st.setAttribute('fill', '#fde047'); d.etapaBadge.setAttribute('fill', '#0f172a'); d.etapaBadge.setAttribute('stroke', '#f59e0b');
          } else {
            var nmB11 = ['STANDBY', '1. ENCHENDO (VA1)', '2. AGITAÇÃO ↻↺', '3. ENXÁGUE/DREN.', '4. CENTRIFUG.'];
            var restB11 = e.pausado ? ' ⏸' : (' ' + Math.max(0, Math.ceil(60 - (e.tempoCiclo || 0))) + 's');
            d.st.textContent = (nmB11[e.etapa || 0] || 'LIGADA') + restB11;
            d.st.setAttribute('fill', '#bbf7d0'); d.etapaBadge.setAttribute('fill', e.pausado ? '#92400e' : '#065f46'); d.etapaBadge.setAttribute('stroke', '#22c55e');
          }
        }
      } else if (c.tipo === 'placa_interface_bwl11') {
        if (d.ifB11Mod) {
          var plBw = e.cpId ? obter(e.cpId) : circ.componentes.find(function (x) { return x.tipo === 'placa_bwl11'; });
          d.ifB11Mod.syncEstado({
            alimentada: e.alimentada,
            bootTimer: e.bootTimer,
            rodando: plBw ? plBw.estado.rodando : false,
            tampaAberta: plBw ? plBw.estado.tampaAberta : false,
            etapa: plBw ? plBw.estado.etapa : 0,
            nivel: e.nivel,
            programa: e.programa,
            turbo: e.turbo,
            econ: e.econ,
            amac: e.amac
          });
        }
      }
    });
    var algumaCamp = circ.componentes.some(function (c) { return c.tipo === 'campainha' && c.estado.tocando; });
    somCampainha(algumaCamp);

    // Botão Simular Fuga visível se houver chuveiro na mesa
    var bf = $('btn-fuga');
    bf.style.display = temChuv ? 'inline-flex' : 'none';
    bf.classList.toggle('ativa', fugaAtiva);
    bf.textContent = fugaAtiva ? '⚡ Parar Fuga' : '⚡ Fuga';

    $('btn-raiox').classList.toggle('on', raioX);
    var bt = $('btn-telacheia');
    if (bt) {
      bt.classList.toggle('on', telaCheia);
      bt.textContent = telaCheia ? '⛶ Normal' : '⛶ Ampliar';
    }
    var bg = $('btn-guiado');
    if (bg) {
      var dispG = temGuiaAtiva();
      bg.style.display = dispG ? 'inline-flex' : 'none';
      bg.classList.toggle('on', estadoGuia.ativo);
      bg.textContent = estadoGuia.ativo ? '🎯 Sair Guiado' : '🎯 Guiado';
    }
    if (estadoGuia.ativo) aplicarHolofoteGuia();
    var plCtrl = $('placa-controles');
    if (plCtrl) {
      var plAtiva = circ.componentes.filter(function (c) { return c.tipo === 'placa_lav' || c.tipo === 'placa_cp3631575' || c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11' || c.tipo === 'placa_bwl11'; })[0];
      plCtrl.classList.toggle('vis', !!plAtiva);
      if (plAtiva) {
        var ep = plAtiva.estado;
        var nmEt = ['DESLIGADA', '1. ENCHENDO', '2. AGITAÇÃO', '3. DRENANDO', '4. CENTRIF.'];
        var restS = ep.rodando ? (ep.pausado ? ' (PAUSADA)' : (' • ' + Math.max(0, Math.ceil(60 - (ep.tempoCiclo || 0))) + 's')) : ' • 60s';
        $('placa-etapa-lbl').textContent = (ep.rodando && ep.tampaAberta) ? '⚠ TAMPA ABERTA' : (nmEt[ep.etapa || 0] + restS);
        var bp = $('btn-pl-pausa');
        bp.classList.toggle('pausado', !!(ep.rodando && ep.pausado));
        bp.textContent = (ep.rodando && ep.pausado) ? '▶ Retomar' : '⏸ Pausar';
      }
    }
    var bd = $('btn-defeito');
    bd.classList.toggle('ativo', !!defeitoAtual);
    bd.textContent = defeitoAtual ? '🐞 Revelar Defeito' : '🐞 Defeito';

    circ.fios.forEach(function (f) {
      var d = fioDyn[f.id];
      if (!d) return;
      var tempF = (typeof f.temp === 'number') ? f.temp : 25;
      var opCalor = clamp(Math.max(((res.fioRazao[f.id] || 0) - 0.7) * 1.4, (tempF - 45) / 80), 0, 1);
      if (opCalor > 0.02 || f.pegandoFogo) {
        d.calor.setAttribute('display', 'inline');
        d.calor.setAttribute('opacity', f.pegandoFogo ? '0.95' : opCalor.toFixed(2));
        d.calor.setAttribute('stroke', (f.pegandoFogo || tempF >= 115) ? '#ef4444' : '#fb923c');
      } else {
        d.calor.setAttribute('display', 'none');
      }
      if (d.linhaCor) {
        if (f.queimado) {
          d.linhaCor.setAttribute('stroke', '#27272a');
          d.linhaCor.setAttribute('stroke-dasharray', '9 4');
        } else {
          d.linhaCor.setAttribute('stroke', d.corHex || '#ef4444');
          d.linhaCor.removeAttribute('stroke-dasharray');
        }
      }
      if (d.fumacaG) d.fumacaG.setAttribute('display', (tempF >= 75 || f.pegandoFogo || (f.queimado && tempF > 40)) ? 'inline' : 'none');
      if (d.fogoG) d.fogoG.setAttribute('display', f.pegandoFogo ? 'inline' : 'none');
      if (d.tempTag) {
        var mostraTemp = tempF >= 58 || f.pegandoFogo || f.queimado;
        d.tempTag.setAttribute('display', mostraTemp ? 'inline' : 'none');
        if (mostraTemp) {
          if (f.queimado && !f.pegandoFogo) {
            d.tempTxt.textContent = '💀 DERRETIDO';
            d.tempRect.setAttribute('width', 82); d.tempRect.setAttribute('x', -41);
            d.tempRect.setAttribute('fill', '#1f2937'); d.tempRect.setAttribute('stroke', '#ef4444');
            d.tempTxt.setAttribute('fill', '#fca5a5');
          } else if (f.pegandoFogo) {
            d.tempTxt.textContent = '🔥 ' + Math.round(tempF) + '°C';
            d.tempRect.setAttribute('width', 68); d.tempRect.setAttribute('x', -34);
            d.tempRect.setAttribute('fill', '#7f1d1d'); d.tempRect.setAttribute('stroke', '#fde047');
            d.tempTxt.setAttribute('fill', '#fef08a');
          } else {
            d.tempTxt.textContent = '🌡 ' + Math.round(tempF) + '°C';
            d.tempRect.setAttribute('width', 66); d.tempRect.setAttribute('x', -33);
            d.tempRect.setAttribute('fill', '#431407'); d.tempRect.setAttribute('stroke', '#fb923c');
            d.tempTxt.setAttribute('fill', '#fed7aa');
          }
        }
      }
      d.ampMark.setAttribute('opacity', (mmModo === 'AMP' && sonda.fioAmp === f.id) ? '0.85' : '0');
      var ehSinal = /\.(IN0|IN1|LID|TMR|PRS)$/.test(f.a) || /\.(IN0|IN1|LID|TMR|PRS)$/.test(f.b);
      var passaI = raioX && res.energizado && Math.abs(res.fioI[f.id] || 0) > (ehSinal ? 0.0005 : 0.01);
      if (d.fluxo) {
        d.fluxo.setAttribute('display', passaI ? 'inline' : 'none');
        if (passaI) { if (!d.fluxo.classList.contains('fluxo-corrente')) d.fluxo.classList.add('fluxo-corrente'); }
        else { if (d.fluxo.classList.contains('fluxo-corrente')) d.fluxo.classList.remove('fluxo-corrente'); }
      }
    });

    // Etiquetas Raio-X (V, A, W ao vivo sobre as cargas — só redesenha se algo mudou!)
    var rxBox = $('raiox-labels');
    if (rxBox) {
      var rxItens = [], rxKey = raioX ? '1' : '0';
      if (raioX) {
        circ.componentes.forEach(function (c) {
          if (['lampada', 'chuveiro', 'motor', 'resistor', 'led_vermelho', 'diodo_1n4007', 'campainha', 'valvula', 'valvula_dupla_lac13', 'valvula_simples_cwh11', 'eletrobomba', 'bomba_emicol_lac13', 'atuador', 'atuador_lac13', 'atuador_consul', 'motor_lav', 'motor_weg_lac13'].indexOf(c.tipo) < 0 && !(c.tipo === 'tomada' && c.estado.carga > 0)) return;
          var vc = Math.abs(res.compV[c.id] || 0), ic = Math.abs(res.compI[c.id] || 0);
          if (c.tipo === 'motor_lav' || c.tipo === 'motor_weg_lac13') {
            var isW = c.tipo === 'motor_weg_lac13';
            var tC = res.tensoes[c.id + (isW ? '.COM' : '.C')] || 0, tH = res.tensoes[c.id + (isW ? '.CW' : '.H')] || 0, tAH = res.tensoes[c.id + (isW ? '.CCW' : '.AH')] || 0;
            var vCH = Math.abs(tH - tC), vCAH = Math.abs(tAH - tC);
            vc = Math.max(vCH, vCAH);
            var rb = isW ? (c.props.vnom >= 200 ? 129 : 42) : (c.props.vnom >= 200 ? 118 : 38);
            ic = (c.estado.queimado || (isW && c.estado.termicoAberto)) ? 0 : (vc / rb);
          }
          var pw = vc * ic;
          var g = GEO[c.tipo], lx = c.x + g.w / 2, ly = Math.max(16, c.y - 12);
          var txt = Math.round(vc) + 'V • ' + (ic < 1 ? Math.round(ic * 1000) + 'mA' : fmtN(ic, 1) + 'A') + ' • ' + Math.round(pw) + 'W';
          rxKey += '|' + c.id + ':' + lx + ',' + ly + ':' + txt;
          rxItens.push({ lx: lx, ly: ly, txt: txt });
        });
      }
      if (rxKey !== ultimoRaioXKey) {
        ultimoRaioXKey = rxKey;
        while (rxBox.firstChild) rxBox.removeChild(rxBox.firstChild);
        rxItens.forEach(function (it) {
          var w = it.txt.length * 6.5 + 14;
          rxBox.appendChild(el('rect', { x: it.lx - w / 2, y: it.ly - 12, width: w, height: 18, rx: 6, fill: '#0f172a', stroke: '#22d3ee', 'stroke-width': 1.5, opacity: 0.94 }));
          rxBox.appendChild(el('text', { x: it.lx, y: it.ly + 1, 'text-anchor': 'middle', fill: '#67e8f9', 'font-size': 10, 'font-weight': 900 }, it.txt));
        });
      }
    }
    Object.keys(borneDyn).forEach(function (bid) {
      var d = borneDyn[bid];
      d.pend.setAttribute('display', fioPend === bid ? 'inline' : 'none');
      var sv = (mmModo === 'FASE' && sonda.borneFase === bid) || (mmModo !== 'FASE' && sonda.verm === bid);
      var sp = (mmModo !== 'FASE' && sonda.preta === bid);
      d.sv.setAttribute('display', sv ? 'inline' : 'none'); d.tv.setAttribute('display', sv ? 'inline' : 'none');
      d.tv.textContent = mmModo === 'FASE' ? '🖊' : (mmModo === 'AMP' ? 'A' : 'VΩ');
      d.sp.setAttribute('display', sp ? 'inline' : 'none'); d.tp.setAttribute('display', sp ? 'inline' : 'none');
    });
    if (!fioPend) atualizarPreviaFio(null);
    atualizarTopo();
    atualizarPainelEsq();
    atualizarMedidor();
  }

  function atualizarTopo() {
    $('btn-r127').classList.toggle('on', circ.rede === '127');
    $('btn-r220').classList.toggle('on', circ.rede === '220');
    $('btn-rdc').classList.toggle('on', circ.rede === 'DC');
    $('grupo-dc').style.display = circ.rede === 'DC' ? 'flex' : 'none';
    $('vdc-label').textContent = fmtN(circ.vdc, 0) + ' V';
    var b = $('btn-energia');
    b.textContent = circ.energizado ? '⏻ DESLIGAR' : '⚡ ENERGIZAR';
    b.classList.toggle('ligada', circ.energizado);
  }

  function fioEntre(a, b) {
    return circ.fios.filter(function (f) { return (f.a === a && f.b === b) || (f.a === b && f.b === a); })[0];
  }

  function atualizarPainelEsq() {
    $('esq-modo').textContent = modoNome[modo];
    $('esq-titulo').textContent = pratica ? pratica.titulo : 'Mesa livre';
    var st = 'Rede: <b>' + (circ.rede === 'DC' ? fmtN(circ.vdc, 0) + ' V DC' : circ.rede + ' V') + '</b> • ' +
             (circ.energizado ? '<b style="color:#4ade80">⚡ ENERGIZADA</b>' : '⏻ desligada');
    if (pratica && pratica.mostrarCorrente) {
      var I = res ? res.correnteFonte : 0;
      st += '<br>Corrente da fonte: <b>' + (I < 1 ? fmtN(I * 1000, 1) + ' mA' : fmtN(I, 2) + ' A') + '</b>';
    }
    if (res && res.avisos.length) st += '<br><span style="color:#fb923c">🔥 ' + res.avisos[0] + '</span>';
    if (st !== ultimoEsqStatus) { $('esq-status').innerHTML = st; ultimoEsqStatus = st; }

    var html = '', ok = 0;
    var bp = $('btn-passo'), bpT = $('btn-passo-topo'), bEn = $('btn-energia');
    if (modo === 'montar' && pratica) {
      var totalFios = pratica.fios.length;
      pratica.fios.forEach(function (t) {
        var w = fioEntre(t.a, t.b), feito = !!w;
        if (feito) ok++;
        html += '<li class="' + (feito ? 'ok' : '') + '">' + (feito ? '✔ ' : '○ ') + t.txt +
                (feito && w.cor !== t.cor ? '<small>⚠ cor: ' + corPorId(t.cor).longo + '</small>' : '') + '</li>';
      });
      var montagemCompleta = totalFios > 0 && ok === totalFios;
      concluiuMsg = montagemCompleta;
      var txtPasso = montagemCompleta ? ('✔ Concluído (' + ok + '/' + totalFios + ')') : ('▶ Passo (' + ok + '/' + totalFios + ')');
      if (bp) { bp.textContent = txtPasso; bp.classList.toggle('concluido', montagemCompleta); }
      if (bpT) { bpT.textContent = txtPasso; bpT.classList.toggle('concluido', montagemCompleta); }
      if (bEn) bEn.classList.toggle('pronto', montagemCompleta && !circ.energizado);
      if (montagemCompleta) {
        st += '<br><b style="color:#4ade80">✔ Passo a passo concluído — pronto para ⚡ ENERGIZAR</b>';
        if (st !== ultimoEsqStatus) { $('esq-status').innerHTML = st; ultimoEsqStatus = st; }
      }
      $('esq-dica').textContent = pratica.dica;
    } else if (modo === 'montado' && pratica) {
      if (bp) bp.classList.remove('concluido');
      if (bpT) bpT.classList.remove('concluido');
      if (bEn) bEn.classList.remove('pronto');
      pratica.passos.forEach(function (s) { html += '<li>' + s + '</li>'; });
      $('esq-dica').textContent = pratica.dica;
    } else {
      if (bp) bp.classList.remove('concluido');
      if (bpT) bpT.classList.remove('concluido');
      if (bEn) bEn.classList.remove('pronto');
      ['1) ➕ Peça: Tomadas, DR, DPS, 3-Way, 4-Way, Chuveiro...', '2) 🔌 Fio: Setas + OK fazem curvas de 90°!',
       '3) OK na peça aciona (DR, Chuveiro, DPS, Disjuntor).', '4) 📟 Medir: Multímetro, 🧲 Alicate (A) e 🖊 Fase.', '5) 🧽 Apagar remove fios e peças.']
        .forEach(function (s) { html += '<li>' + s + '</li>'; });
      $('esq-dica').textContent = 'Monte seu QDC livre com DR 30 mA, DPS, Barramentos e Chuveiro!';
    }
    if (html !== ultimaListaHTML) { $('esq-lista').innerHTML = html; ultimaListaHTML = html; }
  }

  function fmtResistencia(R) {
    if (!isFinite(R) || R >= 2e6) return { t: 'OL', u: 'Ω' };
    if (R < 1000) return { t: fmtN(R, 1), u: 'Ω' };
    if (R < 1e6) return { t: fmtN(R / 1000, 2), u: 'kΩ' };
    return { t: fmtN(R / 1e6, 2), u: 'MΩ' };
  }

  function atualizarMedidor() {
    var mKey = mmModo + '|' + ferramenta + '|' + circ.energizado + '|' + (sonda.fioAmp || '') + '|' + (sonda.verm || '') + '|' + (sonda.preta || '') + '|' + (sonda.borneFase || '') + '|' + (res ? Math.round((res.correnteFonte || 0) * 1000) + ',' + Math.round((res.correnteShunt || 0) * 1000) : '');
    if (mKey === ultimoMedidorKey && mmModo !== 'OHM' && mmModo !== 'CONT' && mmModo !== 'VAC' && mmModo !== 'VDC') return;
    ultimoMedidorKey = mKey;
    var mapa = { vac: 'VAC', vdc: 'VDC', ohm: 'OHM', cont: 'CONT', amp: 'AMP', fase: 'FASE' };
    Object.keys(mapa).forEach(function (m) { $('btn-m-' + m).classList.toggle('on', mapa[m] === mmModo); });
    var tit = { VAC: '📟 MULTÍMETRO (VAC)', VDC: '📟 MULTÍMETRO (VDC)', OHM: '📟 MULTÍMETRO (Ω)', CONT: '📟 CONTINUIDADE', AMP: '🧲 ALICATE AMPERÍMETRO', FASE: '🖊 DETECTOR DE FASE' }[mmModo];
    $('mm-titulo').textContent = tit;
    var visor = $('mm-visor');
    visor.classList.remove('alerta-fase');

    var txt = '----', un = '', info = '', tocar = false;

    if (mmModo === 'AMP') {
      function fmtAmp(val) {
        if (val >= 0.0005 && val < 1) return { t: fmtN(val * 1000, 1), u: 'mA' };
        if (val >= 1 && val < 10) return { t: fmtN(val, 2), u: 'A' };
        if (val >= 10) return { t: fmtN(val, 1), u: 'A' };
        return { t: '0.00', u: 'A' };
      }
      un = 'A';
      if (sonda.fioAmp) {
        $('mm-titulo').textContent = '🧲 ALICATE AMPERÍMETRO';
        $('mm-l1').innerHTML = '<span class="pv">🧲 Fio medido:</span> <b>Fio selecionado</b>';
        $('mm-l2').innerHTML = '<span class="pp">Modo:</span> <b>Alicate (sem abrir fio)</b>';
        var Ia = M.medirCorrenteFio(res, sonda.fioAmp);
        var fa = fmtAmp(Ia);
        txt = fa.t; un = fa.u;
        info = circ.energizado ? 'Corrente real circulando neste fio (' + fa.t + ' ' + fa.u + ').' : 'Bancada desligada: corrente 0,00 A.';
      } else if (sonda.verm || sonda.preta) {
        $('mm-titulo').textContent = '📟 AMPERÍMETRO (SÉRIE)';
        $('mm-l1').innerHTML = '<span class="pv">● Ponta vermelha (A):</span> <b>' + (sonda.verm ? nomeBorne(sonda.verm) : '—') + '</b>';
        $('mm-l2').innerHTML = '<span class="pp">○ Ponta preta (COM):</span> <b>' + (sonda.preta ? nomeBorne(sonda.preta) : '—') + '</b>';
        if (!sonda.verm || !sonda.preta) {
          info = 'Encoste a 2ª ponta no outro borne para fechar o circuito em série e medir a corrente (A / mA).';
        } else {
          var Is = res ? (res.correnteShunt || 0) : 0;
          var fs = fmtAmp(Is);
          txt = fs.t; un = fs.u;
          info = circ.energizado ? 'Circuito fechado pelas pontas em série: ' + fs.t + ' ' + fs.u + '.' : 'Bancada desligada: corrente 0,00 A.';
        }
      } else {
        $('mm-titulo').textContent = '🧲 AMPERÍMETRO / ALICATE';
        $('mm-l1').innerHTML = '<span class="pv">🧲 Fio ou ● Ponta A:</span> <b>—</b>';
        $('mm-l2').innerHTML = '<span class="pp">○ Ponta COM:</span> <b>—</b>';
        info = 'Clique em um FIO (alicate) OU em 2 BORNES em série (com o fio aberto) para medir a corrente (A / mA).';
      }
    } else if (mmModo === 'FASE') {
      $('mm-l1').innerHTML = '<span class="pv">🖊 Ponta neon:</span> <b>' + (sonda.borneFase ? nomeBorne(sonda.borneFase) : '—') + '</b>';
      $('mm-l2').innerHTML = '<span class="pp">Função:</span> <b>Identifica Fase viva</b>';
      un = '';
      if (!sonda.borneFase) {
        info = 'Com 📟 Medir ativo, encoste em qualquer BORNE para detectar se há Fase viva!';
      } else {
        var det = M.detectarFase(circ, res, sonda.borneFase);
        if (det.fase) {
          txt = 'FASE ⚡'; visor.classList.add('alerta-fase'); tocar = true;
          info = 'ATENÇÃO: Potencial de FASE viva (' + Math.round(det.v) + ' V em relação à terra)!';
        } else {
          txt = '0 V';
          info = circ.energizado ? 'Sem fase (Neutro, Terra ou ponto desligado).' : 'Bancada desligada (0 V).';
        }
      }
    } else {
      $('mm-l1').innerHTML = '<span class="pv">● Ponta vermelha:</span> <b>' + (sonda.verm ? nomeBorne(sonda.verm) : '—') + '</b>';
      $('mm-l2').innerHTML = '<span class="pp">○ Ponta preta (COM):</span> <b>' + (sonda.preta ? nomeBorne(sonda.preta) : '—') + '</b>';
      if (!sonda.verm || !sonda.preta) {
        info = ferramenta === 'medir' ? 'OK em um borne coloca a ponta vermelha; OK em outro, a preta.' : 'Escolha 📟 Medir e aperte OK em dois bornes.';
        un = (mmModo === 'VAC' || mmModo === 'VDC') ? 'V' : 'Ω';
      } else if (mmModo === 'VAC' || mmModo === 'VDC') {
        var v = M.medirTensao(circ, res, sonda.verm, sonda.preta, mmModo);
        txt = (mmModo === 'VDC' && v < 0 ? '-' : '') + fmtN(Math.abs(v), mmModo === 'VAC' ? 1 : 2); un = 'V';
        if (circ.energizado && mmModo === 'VAC' && circ.rede === 'DC') info = 'A rede está em DC: use VDC para medir.';
        else if (circ.energizado && mmModo === 'VDC' && circ.rede !== 'DC') info = 'A rede é AC: use VAC para medir.';
        else if (!circ.energizado) info = 'Bancada desligada: sem tensão. Aperte ⚡ ENERGIZAR.';
      } else {
        if (circ.energizado) { txt = 'ERRO'; un = ''; info = '⚠ Desligue a energia antes de medir Ω ou continuidade!'; }
        else {
          var R = M.medirResistencia(circ, sonda.verm, sonda.preta), f = fmtResistencia(R);
          txt = f.t; un = f.u;
          if (mmModo === 'CONT') { tocar = R < 50; info = tocar ? 'Continuidade: há caminho elétrico (BIP).' : 'Sem continuidade (circuito aberto ou resistivo).'; }
          else info = R >= 2e6 ? 'OL = circuito aberto (resistência infinita).' : '';
        }
      }
    }
    $('mm-valor').textContent = txt; $('mm-unid').textContent = un; $('mm-info').textContent = info;
    $('mm-bip').classList.toggle('on', tocar);
    bip(tocar);
    if (window.BancadaAvancada && typeof window.BancadaAvancada.atualizarInstrumentos === 'function') {
      window.BancadaAvancada.atualizarInstrumentos(obterCtxAvancado());
    }
  }

  function obterCtxAvancado() {
    return {
      svg: $('mesa'),
      ferramenta: ferramenta,
      mmModo: mmModo,
      sonda: sonda,
      circ: circ,
      res: res,
      GEO: GEO,
      VB_W: VB_W,
      VB_H: VB_H,
      listarBornes: function () {
        var out = [];
        circ.componentes.forEach(function (c) {
          M.TIPOS[c.tipo].bornes.forEach(function (b) {
            var bid = c.id + '.' + b;
            if (!bornaVisivel(bid)) return;
            var p = bornePos(bid);
            out.push({ id: bid, x: p.x, y: p.y, nome: nomeBorne(bid) });
          });
        });
        return out;
      },
      definirSonda: function (cor, bid) {
        if (cor === 'red') sonda.verm = bid;
        else if (cor === 'black') sonda.preta = bid;
        ultimoMedidorKey = '';
        sincronizarShunt();
        atualizarDinamico();
      },
      listarFios: function () {
        var out = [];
        circ.fios.forEach(function (f) {
          if (!bornaVisivel(f.a) || !bornaVisivel(f.b)) return;
          var pA = bornePos(f.a), pB = bornePos(f.b);
          var pts;
          if (f.pontos && f.pontos.length) {
            pts = [pA].concat(f.pontos).concat([pB]).map(function (p) { return [p.x, p.y]; });
          } else if (Math.abs(pA.x - pB.x) < 2 || Math.abs(pA.y - pB.y) < 2) {
            pts = [[pA.x, pA.y], [pB.x, pB.y]];
          } else {
            var mx = snap((pA.x + pB.x) / 2);
            pts = [[pA.x, pA.y], [mx, pA.y], [mx, pB.y], [pB.x, pB.y]];
          }
          var cor = corPorId(f.cor);
          out.push({
            id: f.id,
            bitola: f.bitola || 1.5,
            corHex: cor ? cor.hex : '#ef4444',
            correnteA: res ? M.medirCorrenteFio(res, f.id) : 0,
            pts: pts
          });
        });
        return out;
      },
      definirFioAmp: function (fioId) {
        sonda.fioAmp = fioId || null;
        if (fioId) { sonda.verm = null; sonda.preta = null; }
        ultimoMedidorKey = '';
        sincronizarShunt();
        atualizarDinamico();
      }
    };
  }

  /* ------------------------------- ações ----------------------------------- */
  function passoAgora(dt) {
    var r = M.passo(circ, dt);
    res = r.res;
    r.eventos.forEach(function (ev) {
      if (ev.tipo === 'placa-fim') {
        somBipPlaca(2600, 0.18);
        toast(ev.texto, 'ok', 4500);
        return;
      }
      if (ev.tipo === 'placa-boot') {
        somBipPlaca(2600, 0.16);
        toast(ev.texto, 'ok', 4200);
        return;
      }
      if (ev.tipo === 'placa-aviso') {
        somBipPlaca(2200, 0.12);
        toast(ev.texto, 'info', 4500);
        return;
      }
      if (ev.tipo === 'fio-fogo') {
        toast(ev.texto, 'erro', 8500);
        var wf = $('mesa-wrap'); wf.classList.remove('flash'); void wf.offsetWidth; wf.classList.add('flash');
        somFogoFio();
        return;
      }
      if (ev.tipo === 'fio-derreteu') {
        toast(ev.texto, 'erro', 8500);
        somDesarme();
        return;
      }
      toast(ev.texto, 'erro', 8000);
      var w = $('mesa-wrap'); w.classList.remove('flash'); void w.offsetWidth; w.classList.add('flash');
      somDesarme();
    });
    atualizarDinamico();
  }

  function alternarEnergia() {
    circ.energizado = !circ.energizado;
    toast(circ.energizado ? '⚡ Bancada energizada (' + (circ.rede === 'DC' ? fmtN(circ.vdc, 0) + ' V DC' : circ.rede + ' V') + ').' : '⏻ Bancada desligada.', 'info', 3000);
    passoAgora(0.001);
  }

  function definirRede(id) {
    circ.rede = id; circ.energizado = false;
    toast('Rede ajustada para ' + (id === 'DC' ? 'fonte DC' : id + ' V') + '. Bancada desligada.', 'info', 3500);
    renderMesa(); passoAgora(0.001);
  }

  function alternarRaioX() {
    raioX = !raioX;
    toast(raioX ? '👁 Modo Raio-X ATIVO: fluxo de corrente nos fios + etiquetas V, A e W nas cargas!' : 'Modo Raio-X desligado.', 'info', 3500);
    atualizarDinamico();
  }

  function atualizarViewBox(w) {
    VB_W = w || 800;
    if (window.BancadaAvancada && typeof window.BancadaAvancada.definirBaseViewBox === 'function') {
      window.BancadaAvancada.definirBaseViewBox(VB_W, VB_H);
    } else {
      var svg = $('mesa');
      if (svg) svg.setAttribute('viewBox', '0 0 ' + VB_W + ' ' + VB_H);
    }
  }

  function alternarTelaCheia() {
    fecharMenusSecundarios(false);
    telaCheia = !telaCheia;
    document.body.classList.toggle('tela-cheia-bancada', telaCheia);
    var precisaRender = false;
    if (telaCheia && modo === 'livre' && VB_W < 1160) {
      atualizarViewBox(1160);
      precisaRender = true;
    } else if (!telaCheia && !(pratica && pratica.vbW) && VB_W > 800) {
      var cabe800 = circ.componentes.every(function (c) {
        var g = GEO[c.tipo];
        return (c.x + (g ? g.w : 100)) <= 790;
      });
      if (cabe800) { atualizarViewBox(800); precisaRender = true; }
    }
    toast(telaCheia ? '⛶ Bancada Ampliada (16:9)! Aperte ⛶ Normal para mostrar Roteiro e Multímetro.' : 'Visualização normal restaurada (Roteiro + Multímetro).', 'info', 2500);
    if (precisaRender) renderMesa();
    atualizarDinamico();
  }

  /* ==================== MODO GUIADO + HOLOFOTE (SPOTLIGHT) ==================== */
  function temGuiaAtiva() {
    return !!(pratica && pratica.guiaPassos && pratica.guiaPassos.length && modo === 'montado');
  }

  var rafFiosGuia = 0;
  function pararAnimacaoFiosGuia() {
    if (rafFiosGuia) { cancelAnimationFrame(rafFiosGuia); rafFiosGuia = 0; }
    Object.keys(fioDyn).forEach(function (fid) {
      var d = fioDyn[fid];
      if (!d) return;
      [d.capaBg, d.linhaCor].forEach(function (p) {
        if (!p) return;
        p.removeAttribute('stroke-dasharray');
        p.removeAttribute('stroke-dashoffset');
      });
    });
    var ov = $('guia-overlay');
    if (ov) {
      var pts = ov.querySelectorAll('.guia-ponta');
      for (var i = 0; i < pts.length; i++) pts[i].remove();
    }
  }

  function iniciarAnimacaoFiosGuia(st) {
    pararAnimacaoFiosGuia();
    if (!st || !st.tracoSeq || !st.tracoSeq.length) return;
    var ov = $('guia-overlay');
    var itens = [];
    st.tracoSeq.forEach(function (it) {
      var fObj = circ.fios.filter(function (w) {
        return (w.a === it.a && w.b === it.b) || (w.a === it.b && w.b === it.a);
      })[0];
      if (!fObj || !fioDyn[fObj.id] || !fioDyn[fObj.id].linhaCor) return;
      var d = fioDyn[fObj.id];
      var len = 0;
      try { len = d.linhaCor.getTotalLength(); } catch (e) { len = 0; }
      if (!len || !isFinite(len)) return;
      var invertido = (fObj.b === it.a);
      var dot = ov ? el('circle', { 'class': 'guia-ponta', r: 5.5, fill: '#fef08a', stroke: '#0f172a', 'stroke-width': 1.8, display: 'none' }) : null;
      if (dot && ov) ov.appendChild(dot);
      [d.capaBg, d.linhaCor].forEach(function (p) {
        if (!p) return;
        p.setAttribute('stroke-dasharray', len.toFixed(1));
        p.setAttribute('stroke-dashoffset', (invertido ? -len : len).toFixed(1));
      });
      itens.push({ d: d, len: len, invertido: invertido, atraso: it.atraso || 0, dur: Math.max(0.4, it.dur || 2.0), dot: dot });
    });
    if (!itens.length) return;
    var tInicio = performance.now();
    function tick() {
      if (!estadoGuia.ativo) { pararAnimacaoFiosGuia(); return; }
      var t = (audioGuiaAtual && !audioGuiaAtual.paused && audioGuiaAtual.currentTime > 0.05)
        ? audioGuiaAtual.currentTime
        : ((performance.now() - tInicio) / 1000);
      var todosConcluidos = true;
      for (var i = 0; i < itens.length; i++) {
        var x = itens[i];
        var prog = 0;
        if (t >= x.atraso + x.dur) { prog = 1; }
        else if (t > x.atraso) { prog = (t - x.atraso) / x.dur; todosConcluidos = false; }
        else { prog = 0; todosConcluidos = false; }
        var rest = x.len * (1 - prog);
        var off = x.invertido ? -rest : rest;
        if (prog >= 1) {
          if (x.d.capaBg) { x.d.capaBg.removeAttribute('stroke-dasharray'); x.d.capaBg.removeAttribute('stroke-dashoffset'); }
          if (x.d.linhaCor) { x.d.linhaCor.removeAttribute('stroke-dasharray'); x.d.linhaCor.removeAttribute('stroke-dashoffset'); }
          if (x.dot) x.dot.setAttribute('display', 'none');
        } else {
          if (x.d.capaBg) x.d.capaBg.setAttribute('stroke-dashoffset', off.toFixed(1));
          if (x.d.linhaCor) x.d.linhaCor.setAttribute('stroke-dashoffset', off.toFixed(1));
          if (x.dot) {
            if (prog > 0.01) {
              try {
                var distPt = x.invertido ? (x.len * (1 - prog)) : (x.len * prog);
                var pt = x.d.linhaCor.getPointAtLength(distPt);
                x.dot.setAttribute('cx', pt.x.toFixed(1));
                x.dot.setAttribute('cy', pt.y.toFixed(1));
                x.dot.setAttribute('display', 'inline');
              } catch (e) {}
            } else {
              x.dot.setAttribute('display', 'none');
            }
          }
        }
      }
      if (!todosConcluidos) rafFiosGuia = requestAnimationFrame(tick);
      else rafFiosGuia = 0;
    }
    rafFiosGuia = requestAnimationFrame(tick);
  }

  function limparHolofoteGuia() {
    pararAnimacaoFiosGuia();
    var svg = $('mesa');
    if (!svg) return;
    var nos = svg.querySelectorAll('.guia-dim, .guia-foco, .comp, .fiog, .borne');
    for (var i = 0; i < nos.length; i++) {
      nos[i].classList.remove('guia-dim', 'guia-foco');
      nos[i].removeAttribute('opacity');
    }
    var ov = $('guia-overlay');
    if (ov) while (ov.firstChild) ov.removeChild(ov.firstChild);
  }

  function fioPertencePasso(f, lista) {
    if (!lista || !lista.length) return false;
    for (var i = 0; i < lista.length; i++) {
      var par = lista[i];
      if ((f.a === par[0] && f.b === par[1]) || (f.a === par[1] && f.b === par[0])) return true;
    }
    return false;
  }

  function aplicarHolofoteGuia() {
    var card = $('guia-card'), svg = $('mesa'), ov = $('guia-overlay');
    if (!estadoGuia.ativo || !temGuiaAtiva() || !svg) {
      limparHolofoteGuia();
      if (card) card.classList.remove('vis');
      return;
    }
    var passos = pratica.guiaPassos;
    var idx = clamp(estadoGuia.passo, 0, passos.length - 1);
    estadoGuia.passo = idx;
    var st = passos[idx];

    // Atualiza texto e controles do card flutuante
    if (card) {
      $('guia-badge').textContent = 'PASSO ' + (idx + 1) + ' DE ' + passos.length;
      $('guia-titulo').textContent = st.titulo;
      $('guia-texto').textContent = st.oQueAcontece;
      $('guia-obs').textContent = '👀 ' + st.oQueObservar;
      $('btn-guia-ant').disabled = (idx === 0);
      $('btn-guia-prox').textContent = (idx === passos.length - 1) ? 'Concluir ✔' : 'Próximo ▶';
      if (document.activeElement === $('btn-guia-ant') && $('btn-guia-ant').disabled) {
        $('btn-guia-prox').focus({ preventScroll: true });
      }

      // Posicionamento adaptativo seguro (posCard: 'auto' | 'esq' | 'dir' | 'baixo')
      var pos = st.posCard || 'auto';
      if (pos === 'auto') {
        var cAlvoAuto = st.alvo ? obter(st.alvo) : null;
        if (cAlvoAuto) {
          var gAuto = GEO[cAlvoAuto.tipo] || { w: 100 };
          pos = (cAlvoAuto.x + gAuto.w / 2) > (VB_W * 0.5) ? 'esq' : 'dir';
        } else {
          pos = 'dir';
        }
      }
      card.classList.remove('pos-esq', 'pos-dir', 'pos-baixo');
      card.classList.add('pos-' + pos, 'vis');
    }

    // Blindagem Passo 9 (todosAtivos: true) — limpa .guia-dim de 100% dos componentes, fios e bornes
    var compsDom = svg.querySelectorAll('.comp');
    var fiosDom = svg.querySelectorAll('.fiog');
    var bornesDom = svg.querySelectorAll('.borne');
    if (st.todosAtivos) {
      for (var i0 = 0; i0 < compsDom.length; i0++) { compsDom[i0].classList.remove('guia-dim'); compsDom[i0].classList.add('guia-foco'); compsDom[i0].removeAttribute('opacity'); }
      for (var j0 = 0; j0 < fiosDom.length; j0++) { fiosDom[j0].classList.remove('guia-dim'); fiosDom[j0].classList.add('guia-foco'); fiosDom[j0].removeAttribute('opacity'); }
      for (var k0 = 0; k0 < bornesDom.length; k0++) { bornesDom[k0].classList.remove('guia-dim'); bornesDom[k0].classList.add('guia-foco'); bornesDom[k0].removeAttribute('opacity'); }
    } else {
      var setComps = {};
      (st.comps || []).forEach(function (cid) { setComps[cid] = true; });
      for (var i1 = 0; i1 < compsDom.length; i1++) {
        var cid = compsDom[i1].getAttribute('data-comp');
        var ativoC = !!setComps[cid];
        compsDom[i1].classList.toggle('guia-foco', ativoC);
        compsDom[i1].classList.toggle('guia-dim', !ativoC);
        if (ativoC) compsDom[i1].removeAttribute('opacity'); else compsDom[i1].setAttribute('opacity', '0.16');
      }
      for (var j1 = 0; j1 < fiosDom.length; j1++) {
        var fid = fiosDom[j1].getAttribute('data-fio');
        var fObj = circ.fios.filter(function (w) { return w.id === fid; })[0];
        var ativoF = !!(fObj && fioPertencePasso(fObj, st.fios));
        fiosDom[j1].classList.toggle('guia-foco', ativoF);
        fiosDom[j1].classList.toggle('guia-dim', !ativoF);
        if (ativoF) fiosDom[j1].removeAttribute('opacity'); else fiosDom[j1].setAttribute('opacity', '0.16');
      }
      for (var k1 = 0; k1 < bornesDom.length; k1++) {
        var bid = bornesDom[k1].getAttribute('data-borne') || '';
        var compB = bid.split('.')[0];
        var ativoB = !!setComps[compB];
        bornesDom[k1].classList.toggle('guia-foco', ativoB);
        bornesDom[k1].classList.toggle('guia-dim', !ativoB);
        if (ativoB) bornesDom[k1].removeAttribute('opacity'); else bornesDom[k1].setAttribute('opacity', '0.16');
      }
    }

    // Halo leve + linha guia sutil apontando para o componente principal do passo
    if (ov) {
      while (ov.firstChild) ov.removeChild(ov.firstChild);
      var cAlvo = st.alvo ? obter(st.alvo) : null;
      if (cAlvo) {
        var gAlvo = GEO[cAlvo.tipo] || { w: 100, h: 100 };
        ov.appendChild(el('rect', {
          'class': 'guia-halo',
          x: cAlvo.x - 7, y: cAlvo.y - 7,
          width: gAlvo.w + 14, height: gAlvo.h + 14, rx: 12
        }));
        var posCardAtual = (card && card.classList.contains('pos-esq')) ? 'esq' : ((card && card.classList.contains('pos-baixo')) ? 'baixo' : 'dir');
        var xOrig = posCardAtual === 'esq' ? Math.round(VB_W * 0.27) : (posCardAtual === 'baixo' ? Math.round(VB_W * 0.5) : Math.round(VB_W * 0.73));
        var yOrig = posCardAtual === 'baixo' ? VB_H - 92 : 98;
        var xDst = cAlvo.x + (xOrig < cAlvo.x ? -6 : (xOrig > cAlvo.x + gAlvo.w ? gAlvo.w + 6 : gAlvo.w / 2));
        var yDst = cAlvo.y + gAlvo.h * 0.42;
        if (Math.hypot(xDst - xOrig, yDst - yOrig) > 55) {
          ov.appendChild(el('line', {
            x1: xOrig, y1: yOrig, x2: xDst, y2: yDst,
            stroke: '#38bdf8', 'stroke-width': 2.2, 'stroke-dasharray': '5 5', opacity: 0.72
          }));
          ov.appendChild(el('circle', { cx: xDst, cy: yDst, r: 4.5, fill: '#38bdf8', stroke: '#0f172a', 'stroke-width': 1.5 }));
        }
      }
    }
  }

  function aplicarAcaoGuia(st) {
    if (!st || !st.acao) return;
    var pl = obter('placa'), inf = obter('iface'), tr = obter('trava'), tp = obter('tampa'), pr = obter('pres'), at = obter('atu');
    circ.energizado = true;
    if (tr) { tr.estado.fechada = true; tr.estado.defeito = false; }
    if (tp) { tp.estado.fechada = true; tp.estado.defeito = null; }
    if (st.acao === 'rede_ac') {
      if (pl) { pl.estado.rodando = false; pl.estado.pausado = false; pl.estado.etapa = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = false; }
    } else if (st.acao === 'c11_rede') {
      if (pl) { pl.estado.rodando = false; pl.estado.pausado = false; pl.estado.etapa = 0; pl.estado.autotesteTimer = 2.0; pl.estado.erro = null; }
    } else if (st.acao === 'c11_tampa_aberta') {
      if (tp) { tp.estado.fechada = false; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 4; pl.estado.tempoCiclo = 46; pl.estado.tampaAberta = true; }
      if (at) { at.estado.puxado = false; at.estado.progresso = 0; }
    } else if (st.acao === 'boot_cn3') {
      if (pl) { pl.estado.rodando = false; pl.estado.pausado = false; pl.estado.etapa = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = false; inf.estado.bootTimer = 0; inf.estado.ligada = false; }
    } else if (st.acao === 'chave_lid') {
      if (pl) { pl.estado.rodando = false; pl.estado.pausado = false; pl.estado.etapa = 0; pl.estado.autotesteTimer = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = false; }
    } else if (st.acao === 'encher') {
      if (pr) { pr.estado.cheio = false; pr.estado.nivel = 0.25; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 1; pl.estado.tempoCiclo = 2; pl.estado.autotesteTimer = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 3; inf.estado.ultimaEtapaCp = 1; }
      somBipPlaca(2400, 0.08);
    } else if (st.acao === 'pressostato') {
      if (pr) { pr.estado.cheio = true; pr.estado.nivel = 1.0; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 1; pl.estado.tempoCiclo = 14.5; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 3; }
    } else if (st.acao === 'agitar') {
      if (pr) { pr.estado.cheio = true; pr.estado.nivel = 1.0; }
      if (at) { at.estado.puxado = false; at.estado.angulo = 0; at.estado.girando = false; at.estado.girosRest = 0; at.estado.progresso = 0; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 2; pl.estado.tempoCiclo = 18; pl.estado.in1Ok = false; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 3; inf.estado.ultimaEtapaCp = 2; }
    } else if (st.acao === 'trava_in0') {
      if (at) { at.estado.puxado = false; at.estado.angulo = 0; at.estado.girando = false; at.estado.girosRest = 0; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 4; pl.estado.tempoCiclo = 45.2; pl.estado.tempoBuscaAtu = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 0; inf.estado.ultimaEtapaCp = 4; }
    } else if (st.acao === 'drenar_atuador') {
      if (at) { at.estado.puxado = false; at.estado.angulo = 0; at.estado.girando = false; at.estado.girosRest = 0; at.estado.progresso = 0; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 3; pl.estado.tempoCiclo = 35; pl.estado.in1Ok = false; pl.estado.tempoBuscaAtu = 0; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 1; inf.estado.ultimaEtapaCp = 3; }
    } else if (st.acao === 'centrifugar') {
      if (at) { at.estado.puxado = true; at.estado.angulo = 180; at.estado.girando = false; at.estado.girosRest = 0; at.estado.progresso = 1; }
      if (pl) { pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 4; pl.estado.tempoCiclo = 47; pl.estado.erro = null; }
      if (inf) { inf.estado.alimentada = true; inf.estado.bootTimer = 0; inf.estado.ligada = true; inf.estado.etapaIdx = 0; inf.estado.ultimaEtapaCp = 4; }
    }
    passoAgora(0.001);
  }

  var audioGuiaAtual = null;
  function pararAudioGuia() {
    if (audioGuiaAtual) {
      try { audioGuiaAtual.pause(); audioGuiaAtual.currentTime = 0; } catch (e) {}
      audioGuiaAtual = null;
    }
  }
  function tocarAudioGuia(st) {
    pararAudioGuia();
    if (!st || !st.audio) return;
    try {
      var a = new Audio(st.audio + '?v=2');
      a.volume = 1.0;
      audioGuiaAtual = a;
      var p = a.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function irPassoGuia(idx) {
    if (!temGuiaAtiva()) return;
    var agoraG = Date.now();
    if (agoraG - (estadoGuia.ultimoPassoTs || 0) < 160) return;
    estadoGuia.ultimoPassoTs = agoraG;
    var passos = pratica.guiaPassos;
    if (idx >= passos.length) {
      sairModoGuiado(false);
      toast('🎓 Tour guiado concluído! Agora você está no Modo Livre para testar e medir.', 'ok', 4000);
      return;
    }
    estadoGuia.passo = clamp(idx, 0, passos.length - 1);
    var stAtual = passos[estadoGuia.passo];
    aplicarAcaoGuia(stAtual);
    aplicarHolofoteGuia();
    tocarAudioGuia(stAtual);
    iniciarAnimacaoFiosGuia(stAtual);
    var actG = document.activeElement;
    var cardG = $('guia-card');
    if (!actG || !cardG || !cardG.contains(actG) || actG.disabled) {
      var bxG = $('btn-guia-prox') || $('btn-guia-rep') || $('guia-sair');
      if (bxG) bxG.focus({ preventScroll: true });
    }
  }

  function repetirPassoGuia() {
    if (!estadoGuia.ativo || !temGuiaAtiva()) return;
    var stAtual = pratica.guiaPassos[estadoGuia.passo];
    aplicarAcaoGuia(stAtual);
    aplicarHolofoteGuia();
    tocarAudioGuia(stAtual);
    iniciarAnimacaoFiosGuia(stAtual);
    var actG = document.activeElement;
    var cardG = $('guia-card');
    if (!actG || !cardG || !cardG.contains(actG) || actG.disabled) {
      var bxG = $('btn-guia-prox') || $('btn-guia-rep') || $('guia-sair');
      if (bxG) bxG.focus({ preventScroll: true });
    }
  }

  function entrarModoGuiado() {
    if (!temGuiaAtiva()) return;
    fecharMenusSecundarios(false);
    estadoGuia.ativo = true;
    estadoGuia.passo = 0;
    estadoGuia.raioXAnterior = raioX;
    raioX = true;
    if (!telaCheia && pratica && pratica.vbW >= 1000) {
      telaCheia = true;
      document.body.classList.add('tela-cheia-bancada');
    }
    irPassoGuia(0);
    var bx = $('btn-guia-prox');
    if (bx) bx.focus({ preventScroll: true });
  }

  function sairModoGuiado(silencioso) {
    pararAudioGuia();
    var estavaAtivo = estadoGuia.ativo;
    estadoGuia.ativo = false;
    limparHolofoteGuia();
    var card = $('guia-card');
    if (card) card.classList.remove('vis');
    if (estavaAtivo) {
      raioX = !!estadoGuia.raioXAnterior;
      var pl = obterPlacaBancada();
      if (pl && pl.estado.rodando) pl.estado.pausado = false;
      atualizarDinamico();
      if (!silencioso) {
        toast('Modo Livre restaurado.', 'info', 2200);
        var bgBtn = $('btn-guiado');
        if (bgBtn && bgBtn.offsetWidth > 0) focar(bgBtn);
        else focarPadrao();
      }
    }
  }

  function alternarModoGuiado() {
    if (estadoGuia.ativo) sairModoGuiado(false);
    else entrarModoGuiado();
  }

  function obterPlacaBancada() {
    return circ.componentes.filter(function (c) { return c.tipo === 'placa_lav' || c.tipo === 'placa_cp3631575' || c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11' || c.tipo === 'placa_bwl11'; })[0] || null;
  }

  function pausarRetomarPlaca() {
    var pl = obterPlacaBancada();
    if (!pl) return;
    if (!pl.estado.rodando) {
      if (!circ.energizado) { circ.energizado = true; }
      pl.estado.rodando = true; pl.estado.pausado = true; pl.estado.etapa = 1; pl.estado.tempoCiclo = 0; pl.estado.ladoAgita = 0;
      toast('⏸ Ciclo iniciado e PAUSADO na Etapa 1 (Enchendo) para medição!', 'info', 2800);
    } else {
      pl.estado.pausado = !pl.estado.pausado;
      toast(pl.estado.pausado ? '⏸ Ciclo PAUSADO nesta etapa — meça os pinos com calma!' : '▶ Ciclo retomado (60 s)!', 'info', 2500);
    }
    passoAgora(0.001);
  }

  function avancarEtapaPlaca() {
    var pl = obterPlacaBancada();
    if (!pl) return;
    if (!circ.energizado) { circ.energizado = true; }
    var pres = circ.componentes.filter(function (c) { return c.tipo === 'pressostato' || c.tipo === 'pressostato_emicol_lac13' || c.tipo === 'pressostato_cwh12'; })[0];
    var e = pl.estado;
    var prox = e.rodando ? ((e.etapa || 0) + 1) : 1;
    if (prox > 4) {
      e.rodando = false; e.pausado = false; e.etapa = 0; e.tempoCiclo = 0; e.ladoAgita = 0;
      toast('⏹ Ciclo finalizado (Placa desligada).', 'info', 2200);
    } else {
      var tempos = [0, 0, 15.0, 33.0, 45.0];
      var nomes = ['', '1. Enchendo (CLD/SFT)', '2. Agitação (CW/CCW)', '3. Drenagem + Atuador (PMP/BRK/IN1)', '4. Centrifugação + Trava (ECO/IN0/CW)'];
      e.rodando = true; e.etapa = prox; e.tempoCiclo = tempos[prox]; e.tempoAgita = 0;
      e.ladoAgita = (prox === 2 || prox === 4) ? 1 : 0;
      if (pres) {
        if (prox === 1) { pres.estado.cheio = false; pres.estado.nivel = 0; }
        else if (prox === 2) { pres.estado.cheio = true; pres.estado.nivel = 1; }
        else if (prox === 4) { pres.estado.cheio = false; pres.estado.nivel = 0; }
      }
      toast('⏭ Etapa ' + nomes[prox] + (e.pausado ? ' (PAUSADA)' : ''), 'ok', 2800);
    }
    passoAgora(0.001);
  }

  function limparDefeito() {
    if (!defeitoAtual) return;
    circ.fios.forEach(function (f) { f.rompido = false; });
    circ.componentes.forEach(function (c) {
      if (c.tipo === 'motor') c.estado.capOk = true;
      if (c.tipo === 'chuveiro') c.estado.fuga = false;
      if (c.tipo === 'resistor') c.estado.aberto = false;
      if (c.tipo === 'led_vermelho') { c.estado.queimado = false; c.estado.motivoQueima = null; }
      if (c.tipo === 'diodo_1n4007') { c.estado.queimado = false; c.estado.emCurto = false; }
      if (c.tipo === 'cap_lav') c.estado.aberto = false;
      if (c.tipo === 'capacitor_12uf_lac13') { c.estado.modo = 'ok'; c.estado.aberto = false; }
      if (c.tipo === 'valvula' || c.tipo === 'valvula_simples_cwh11' || c.tipo === 'eletrobomba' || c.tipo === 'bomba_emicol_lac13' || c.tipo === 'atuador' || c.tipo === 'atuador_lac13' || c.tipo === 'atuador_consul') c.estado.queimada = c.estado.queimado = false;
      if (c.tipo === 'valvula_dupla_lac13') { c.estado.queimadaCLD = false; c.estado.queimadaSFT = false; }
      if (c.tipo === 'bomba_emicol_lac13') c.estado.travada = false;
      if (c.tipo === 'trava_tampa') c.estado.fechada = true;
      if (c.tipo === 'microswitch_tampa_cwh11') { c.estado.fechada = true; c.estado.defeito = null; }
      if (c.tipo === 'trava_da072_lac13') { c.estado.fechada = true; c.estado.defeito = false; }
      if (c.tipo === 'pressostato_emicol_lac13' || c.tipo === 'pressostato_cwh12') c.estado.travadoAberto = false;
    });
    defeitoAtual = null;
  }

  function alternarDefeito() {
    if (defeitoAtual) {
      var msg = defeitoAtual;
      limparDefeito();
      toast('✅ Defeito revelado e consertado: ' + msg, 'ok', 6500);
      passoAgora(0.001);
      return;
    }
    // Escolhe defeito oculto realista conforme o circuito na mesa
    var mot = circ.componentes.filter(function (c) { return c.tipo === 'motor'; })[0];
    var capL = circ.componentes.filter(function (c) { return c.tipo === 'cap_lav' || c.tipo === 'capacitor_12uf_lac13'; })[0];
    var valL = circ.componentes.filter(function (c) { return c.tipo === 'valvula'; })[0];
    var bomL = circ.componentes.filter(function (c) { return c.tipo === 'eletrobomba'; })[0];
    var chuv = circ.componentes.filter(function (c) { return c.tipo === 'chuveiro'; })[0];
    var fioN = circ.fios.filter(function (f) { return f.cor === 'neutro'; })[0];
    var fioT = circ.fios.filter(function (f) { return f.cor === 'terra'; })[0];
    var res1 = circ.componentes.filter(function (c) { return c.tipo === 'resistor'; })[0];

    if (capL) {
      capL.estado.aberto = true;
      if (capL.tipo === 'capacitor_12uf_lac13') capL.estado.modo = 'open';
      defeitoAtual = 'Capacitor da lavadora ABERTO (0.0 µF — motor ronca sem força para partir!).';
    } else if (valL && Math.random() < 0.5) {
      valL.estado.queimada = true;
      defeitoAtual = 'Bobina da Válvula de Entrada ABERTA / queimada (mede OL em Ω — chega 127 V mas não entra água!).';
    } else if (bomL) {
      bomL.estado.queimada = true;
      defeitoAtual = 'Bobina da Eletrobomba ABERTA / queimada (mede OL em Ω — não drena a água!).';
    } else if (mot) {
      mot.estado.capOk = false;
      defeitoAtual = 'Capacitor de partida ABERTO no Motor Bomba (rotor ronca parado com corrente alta!).';
    } else if (chuv) {
      chuv.estado.fuga = true;
      defeitoAtual = 'Fuga oculta na resistência do Chuveiro para a terra (dispara DR 30 mA!).';
    } else if (fioT && circ.componentes.some(function (c) { return c.tipo === 'tomada'; })) {
      fioT.rompido = true;
      defeitoAtual = 'Fio Terra (PE) rompido internamente na tomada (F–N tem tensão, mas F–T = 0 V!).';
    } else if (fioN) {
      fioN.rompido = true;
      defeitoAtual = 'Fio Neutro rompido internamente (Fase chega no ponto, mas circuito não fecha!).';
    } else if (res1) {
      res1.estado.aberto = true;
      defeitoAtual = 'Resistor aberto / queimado internamente (corrente 0 mA e resistência OL!).';
    } else {
      toast('Monte um circuito com fios ou cargas primeiro para injetar um defeito!', 'info', 3500);
      return;
    }
    toast('🐞 DEFEITO OCULTO INJETADO! Use o Multímetro, Alicate ou Detector de Fase para descobrir com a turma!', 'erro', 6500);
    passoAgora(0.001);
  }

  function alternarFuga() {
    var chuvs = circ.componentes.filter(function (c) { return c.tipo === 'chuveiro'; });
    if (!chuvs.length) return;
    var nova = !chuvs[0].estado.fuga;
    chuvs.forEach(function (c) { c.estado.fuga = nova; if (nova && c.estado.nivel === 0) c.estado.nivel = 2; });
    toast(nova ? '⚡ Fuga à terra ativada na resistência do chuveiro!' : 'Fuga removida — resistência íntegra.', nova ? 'erro' : 'ok', 4000);
    passoAgora(0.001);
  }

  function operar(c) {
    var e = c.estado;
    if (c.tipo === 'disjuntor') {
      if (e.desarmado) { e.desarmado = false; e.ligado = false; somCliqueDisjuntor(false); toast('Disjuntor rearmado (desligado). Corrija a falha e ligue novamente.', 'info'); }
      else { e.ligado = !e.ligado; somCliqueDisjuntor(e.ligado); toast('Disjuntor STECK ' + c.props.In + ' A ' + (e.ligado ? 'LIGADO (I • ON)' : 'DESLIGADO (O • OFF)') + '.', 'info', 2500); }
    } else if (c.tipo === 'dr') {
      if (e.desarmado) { e.desarmado = false; e.ligado = false; somCliqueDisjuntor(false); toast('DR 30 mA rearmado! Remova a fuga antes de ligar novamente.', 'info', 3500); }
      else { e.ligado = !e.ligado; somCliqueDisjuntor(e.ligado); toast('DR STECK ' + c.props.In + ' A • 30 mA ' + (e.ligado ? 'LIGADO (I • ON)' : 'DESLIGADO (O • OFF)') + '.', 'info', 2500); }
    } else if (c.tipo === 'dps') {
      if (e.queimado) {
        e.queimado = false; somCliqueDisjuntor(true); toast('Refil do DPS STECK substituído — janela VERDE (proteção ativa!).', 'ok', 3500);
      } else {
        // Verifica se está conectado ao terra
        var temTerra = circ.fios.some(function (f) { return f.a === c.id + '.pe' || f.b === c.id + '.pe'; });
        e.queimado = true;
        somDesarme();
        toast(temTerra ? '⛈️ SURTO DE RAIO DESVIADO PARA O TERRA! O DPS salvou os equipamentos — janela VERMELHA (troque com OK).'
                       : '⚠ SURTO SEM TERRA NO DPS! Ligue o borne PE do DPS ao aterramento para escoar raios.', 'erro', 7000);
      }
    } else if (c.tipo === 'interruptor') {
      e.ligado = !e.ligado; somCliqueInterruptor(e.ligado); toast('Interruptor Simples ' + (e.ligado ? 'LIGADO' : 'DESLIGADO') + '.', 'info', 2200);
    } else if (c.tipo === 'gangorra') {
      e.ligado = !e.ligado; somCliqueInterruptor(e.ligado);
      var rotGngToast = (c.props && c.props.rotulo) ? (' (' + c.props.rotulo + ')') : '';
      toast('🔘 Botão Gangorra' + rotGngToast + ' ' + (e.ligado ? 'LIGADO (I)' : 'DESLIGADO (O)') + '.', 'info', 2400);
    } else if (c.tipo === 'conector_cn1_lac13' || c.tipo === 'conector_cn2_lac13') {
      e.conectado = !(e.conectado !== false);
      somCliqueInterruptor(e.conectado);
      var nmCon = c.tipo === 'conector_cn1_lac13' ? 'CN1 (5 pinos)' : 'CN2 (11 pinos)';
      toast('🔌 Conector ' + nmCon + ': ' + (e.conectado ? 'PLUGADO (Giga ↔ Chicote LAC13 conectados!)' : 'DESPLUGADO (Giga isolada do chicote!)'), e.conectado ? 'ok' : 'info', 2800);
    } else if (c.tipo === 'interruptor_duplo') {
      var estDuplo = (e.t1 ? 1 : 0) + (e.t2 ? 2 : 0);
      var prox = (estDuplo + 1) % 4;
      e.t1 = !!(prox & 1);
      e.t2 = !!(prox & 2);
      somCliqueDuplo(e.t1 || e.t2);
      toast('Interruptor Duplo — Tecla 1: ' + (e.t1 ? 'ON' : 'OFF') + ' | Tecla 2: ' + (e.t2 ? 'ON' : 'OFF') + '.', 'info', 2500);
    } else if (c.tipo === 'threeway') {
      e.pos = e.pos === 0 ? 1 : 0; toast('Paralelo (3-Way): posição ' + (e.pos === 0 ? 'C → A' : 'C → B') + '.', 'info', 2000);
    } else if (c.tipo === 'fourway') {
      e.pos = e.pos === 0 ? 1 : 0; toast('Intermediário (4-Way): ' + (e.pos === 0 ? 'RETO (═)' : 'CRUZADO (✕)') + '.', 'info', 2000);
    } else if (c.tipo === 'tomada') {
      e.carga = ((e.carga || 0) + 1) % 3;
      var nomesTom = ['Vazia (sem aparelho plugado)', 'Furadeira 600 W plugada!', 'Secador 1800 W plugado!'];
      toast('🔌 Tomada ' + c.props.In + ' A: ' + nomesTom[e.carga], e.carga ? 'ok' : 'info', 2200);
    } else if (c.tipo === 'barramento') {
      toast(c.props.papel === 'terra' ? 'Barramento de Terra (PE): todos os 4 bornes são interligados.' : 'Barramento de Neutro: todos os 4 bornes são interligados.', 'info', 3000);
    } else if (c.tipo === 'lampada') {
      if (e.queimada) { e.queimada = false; toast('Lâmpada nova instalada.', 'ok', 3000); }
      else toast('Lâmpada de ' + c.props.vnom + ' V • ' + c.props.P + ' W.', 'info', 2500);
    } else if (c.tipo === 'chuveiro') {
      if (e.queimado) { e.queimado = false; e.nivel = 0; toast('Resistência nova instalada no chuveiro!', 'ok', 3000); }
      else { e.nivel = (e.nivel + 1) % 4; toast('Chuveiro: ' + NIVEL_CHUV[e.nivel] + '.', 'info', 2500); }
    } else if (c.tipo === 'pulsador') {
      e.pressionado = true; e.tempo = 1.5; somCliqueInterruptor(true); toast('🔔 Pulsador acionado (mola retorna em 1,5 s)!', 'info', 1800);
    } else if (c.tipo === 'boia') {
      e.cheia = !e.cheia;
      var papel = c.props.papel === 'cisterna' ? 'Cisterna Inferior' : 'Caixa Superior';
      toast(papel + ': agora ' + (e.cheia ? 'CHEIA' : 'VAZIA') + ' (contato ' + (M.boiaFechada(c) ? 'FECHADO' : 'ABERTO') + ').', 'info', 3000);
    } else if (c.tipo === 'campainha') {
      if (e.queimada) { e.queimada = false; toast('Nova campainha instalada!', 'ok', 2500); }
      else toast('Campainha ' + c.props.vnom + ' V: acione pelo Pulsador.', 'info', 2500);
    } else if (c.tipo === 'motor') {
      if (e.queimado) { e.queimado = false; toast('Motor substituído!', 'ok', 2500); }
      else if (e.capOk === false) { e.capOk = true; defeitoAtual = null; toast('Capacitor de partida trocado! Motor pronto para girar!', 'ok', 3000); }
      else toast('Motor Bomba 1 CV (' + c.props.vnom + ' V): ' + (e.girando ? 'girando normalmente!' : 'aguardando comando das boias/disjuntor.'), 'info', 3000);
    } else if (c.tipo === 'resistor') {
      var i = VALORES_R.indexOf(c.props.valor);
      c.props.valor = VALORES_R[(i + 1) % VALORES_R.length];
      toast('Resistor agora vale ' + fmtR(c.props.valor) + '.', 'info', 2500);
      renderMesa();
    } else if (c.tipo === 'led_vermelho') {
      if (e.queimado) {
        e.queimado = false; e.motivoQueima = null;
        toast('🔴 LED Vermelho 5mm (0,2 W) novo instalado!', 'ok', 2600);
      } else {
        toast('🔴 LED Vermelho 5mm (0,2 W • Vf ≈ 2 V): ' + (e.aceso ? ('ACESO com ' + e.iMa + ' mA!') : 'apagado — confira polaridade (+ Anodo → − Catodo) e resistor limitador.'), e.aceso ? 'ok' : 'info', 3000);
      }
    } else if (c.tipo === 'diodo_1n4007') {
      if (e.queimado || e.emCurto) {
        e.queimado = false; e.emCurto = false;
        toast('▶| Diodo 1N4007 novo instalado (1 A • 1000 V • Vf ≈ 0,7 V)!', 'ok', 2600);
      } else {
        toast('▶| Diodo 1N4007 (1 A • 1000 V): conduz de A → K (faixa prata) e bloqueia K → A. Use 🔧 Ajustar para simular defeitos.', 'info', 3200);
      }
    } else if (c.tipo === 'valvula') {
      if (e.queimada) { e.queimada = false; toast('Válvula de entrada substituída!', 'ok', 2500); }
      else toast('Válvula de Entrada (' + c.props.vnom + ' V): ' + (e.aberta ? 'ABERTA (entrando água!).' : 'fechada.'), 'info', 2200);
    } else if (c.tipo === 'valvula_simples_cwh11') {
      e.queimada = !e.queimada;
      toast(e.queimada ? '⚠ Válvula Simples: Bobina ABERTA simulada (R = OL)!' : '💧 Válvula Simples (' + c.props.vnom + ' V): Bobina BOA (~3,7 kΩ em 220V)!', e.queimada ? 'erro' : 'ok', 2600);
    } else if (c.tipo === 'valvula_dupla_lac13') {
      if (!e.queimadaCLD && !e.queimadaSFT) {
        e.queimadaCLD = true;
        toast('⚠ Válvula Dupla: Bobina SABÃO (CLD) ABERTA simulada (R = OL)!', 'erro', 2800);
      } else if (e.queimadaCLD) {
        e.queimadaCLD = false; e.queimadaSFT = true;
        toast('⚠ Válvula Dupla: Bobina AMACIANTE (SFT) ABERTA simulada (R = OL)!', 'erro', 2800);
      } else {
        e.queimadaSFT = false;
        toast('💧 Válvula Dupla (' + c.props.vnom + ' V): Ambas as bobinas BOAS (~3,9 kΩ em 220V)!', 'ok', 2800);
      }
    } else if (c.tipo === 'eletrobomba') {
      if (e.queimada) { e.queimada = false; toast('Eletrobomba substituída!', 'ok', 2500); }
      else toast('Eletrobomba (' + c.props.vnom + ' V): ' + (e.drenando ? 'drenando água!' : 'parada.'), 'info', 2200);
    } else if (c.tipo === 'bomba_emicol_lac13') {
      if (e.queimada) {
        e.queimada = false; toast('Eletrobomba Emicol substituída!', 'ok', 2400);
      } else {
        e.travada = !e.travada;
        toast('🌀 Bomba Emicol 34W: ' + (e.travada ? 'TRAVADA (moeda/fiapo na hélice! Bobina aquece e não drena)' : 'LIVRE (hélice desobstruída, drenagem normal)'), e.travada ? 'erro' : 'ok', 3000);
      }
    } else if (c.tipo === 'atuador' || c.tipo === 'atuador_consul') {
      if (e.queimado) { e.queimado = false; toast('Atuador de freio substituído (~1,5 kΩ em 220V)!', 'ok', 2500); }
      else if (c.tipo === 'atuador_consul') {
        e.queimado = true;
        toast('⚠ Atuador Consul: Bobina ABERTA simulada (R = OL — não retrai o braço)!', 'erro', 2800);
      } else {
        toast('Atuador de Freio (' + c.props.vnom + ' V): ' + (e.puxado ? 'freio liberado!' : 'freio travado.'), 'info', 2200);
      }
    } else if (c.tipo === 'atuador_lac13') {
      e.queimado = !e.queimado;
      toast('🦾 Atuador Acoplamento LAC13: ' + (e.queimado ? 'BOBINA ABERTA simulada (BRK–COM = OL, não acopla centrifugação!)' : 'NORMAL (~8 kΩ em 220V • IN1 fecha na centrifugação)'), e.queimado ? 'erro' : 'ok', 3000);
    } else if (c.tipo === 'pressostato') {
      e.cheio = !e.cheio; e.nivel = e.cheio ? 1 : 0;
      toast('🎯 Pressostato: ' + (e.cheio ? 'CHEIO (11→13 fechado, 11→12 aberto)' : 'VAZIO (11→12 fechado, 11→13 aberto)'), 'ok', 2400);
    } else if (c.tipo === 'pressostato_emicol_lac13') {
      if (e.travadoAberto) {
        e.travadoAberto = false;
        toast('🎯 Pressostato Emicol: defeito removido (contato normalizado)!', 'ok', 2400);
      } else {
        e.cheio = !e.cheio; e.nivel = e.cheio ? 1 : 0;
        toast('🎯 Pressostato Emicol: ' + (e.cheio ? 'NÍVEL ATINGIDO (TMR↔PRS fechado • 0 Ω)' : 'VAZIO (TMR↔PRS aberto • OL)'), 'ok', 2600);
      }
    } else if (c.tipo === 'pressostato_cwh12') {
      if (e.travadoAberto) {
        e.travadoAberto = false;
        toast('🎯 Pressostato CWH12: defeito removido (contatos C↔NF/NA normalizados)!', 'ok', 2400);
      } else {
        e.cheio = !e.cheio; e.nivel = e.cheio ? 1 : 0;
        toast('🎯 Pressostato CWH12: ' + (e.cheio ? 'NÍVEL ATINGIDO (C↔NA fechado • CN6-3 ativo)' : 'VAZIO (C↔NF fechado • Válvula liberada)'), 'ok', 2600);
      }
    } else if (c.tipo === 'trava_tampa') {
      e.fechada = !e.fechada;
      toast('🔒 Trava da Tampa: ' + (e.fechada ? 'FECHADA (circuito liberado)' : 'ABERTA (segurança cortou o circuito!)'), e.fechada ? 'ok' : 'erro', 2400);
    } else if (c.tipo === 'microswitch_tampa_cwh11') {
      if (e.defeito) {
        e.defeito = null;
        toast('🔒 Microswitch V52: defeito removido (operação normal)!', 'ok', 2400);
      } else {
        e.fechada = !e.fechada;
        somCliqueInterruptor(e.fechada);
        toast('🔒 Interruptor Tampa V52: ' + (e.fechada ? 'FECHADA (alavanca pressionada • 0 Ω)' : 'ABERTA (alavanca livre • OL — lavadora pausada!)'), e.fechada ? 'ok' : 'erro', 2600);
      }
    } else if (c.tipo === 'trava_da072_lac13') {
      if (e.defeito) {
        e.defeito = false;
        toast('🔒 Trava DA072: PTC substituído — normalizada (~850 Ω frio)!', 'ok', 2600);
      } else {
        e.fechada = !e.fechada;
        if (!e.fechada) e.travada = false;
        toast('🔒 Trava DA072: ' + (e.fechada ? 'TAMPA FECHADA (LID_1↔LID_2 = 0 Ω, pronta para travar)' : 'TAMPA ABERTA (LID aberto, segurança pausou a lavadora!)'), e.fechada ? 'ok' : 'erro', 2600);
      }
    } else if (c.tipo === 'cap_lav') {
      e.aberto = !e.aberto;
      toast('🔋 Capacitor ' + (c.props.uF || 45) + ' µF: ' + (e.aberto ? 'ABERTO (defeito simulado!)' : 'BOM (funcionando)'), e.aberto ? 'erro' : 'ok', 2400);
    } else if (c.tipo === 'capacitor_12uf_lac13') {
      var ordCap = ['ok', 'weak', 'open', 'short'];
      var nxCap = ordCap[(ordCap.indexOf(e.modo || 'ok') + 1) % ordCap.length];
      e.modo = nxCap;
      e.aberto = (nxCap === 'open');
      var msgCap = {
        ok:    '✅ Capacitor 12 µF: ÍNTEGRO (12.0 µF • R: OL) — partida e torque normais!',
        weak:  '⚠ Capacitor 12 µF: FRACO / ESGOTADO (5.4 µF, -55%) — motor perde torque e ronca!',
        open:  '○ Capacitor 12 µF: ABERTO (0.0 µF • OL) — motor não parte, apenas zumbe!',
        short: '✕ Capacitor 12 µF: EM CURTO (0.0 Ω • Bipe no multímetro) — curto entre CCW e CW!'
      };
      toast(msgCap[nxCap], nxCap === 'ok' ? 'ok' : (nxCap === 'weak' ? 'info' : 'erro'), 3200);
    } else if (c.tipo === 'motor_lav') {
      if (e.queimado) { e.queimado = false; toast('Motor de lavadora substituído!', 'ok', 2500); }
      else toast('Motor Lavadora (' + c.props.vnom + ' V): ' + (e.sentido === 1 ? 'girando HORÁRIO ↻' : (e.sentido === -1 ? 'girando ANTI-HORÁRIO ↺' : (e.roncando ? 'RONCANDO (verifique o capacitor!)' : 'parado'))), 'info', 2600);
    } else if (c.tipo === 'motor_weg_lac13') {
      if (e.queimado) {
        e.queimado = false; toast('Motor WEG 1/4 CV substituído!', 'ok', 2500);
      } else {
        e.termicoAberto = !e.termicoAberto;
        toast('🛡 Protetor Térmico WEG: ' + (e.termicoAberto ? 'ABERTO (COM isolado! Meça COM-CW=OL e CW-CCW=40Ω)' : 'NORMAL (fechado, motor liberado)'), e.termicoAberto ? 'erro' : 'ok', 3200);
      }
    } else if (c.tipo === 'placa_lav' || c.tipo === 'placa_cp3631575') {
      var nmPl = c.tipo === 'placa_cp3631575' ? ('Placa CP 3631575 (' + modeloCP3631575(c.props).nome + ')') : 'Placa Eletrônica';
      if (e.rodando) {
        e.rodando = false; e.pausado = false; e.etapa = 0; e.tempoCiclo = 0; e.ladoAgita = 0;
        toast('🧠 ' + nmPl + ' DESLIGADA.', 'info', 2000);
      } else {
        e.rodando = true; e.pausado = false; e.etapa = 1; e.tempoCiclo = 0; e.tempoAgita = 0; e.ladoAgita = 0;
        toast('🧠 ' + nmPl + ': Ciclo didático 60 s iniciado (use ⏸ Pausar ou ⏭ Próx. Etapa na base)!', 'ok', 3200);
      }
    } else if (c.tipo === 'placa_interface_lac13') {
      if (e.viewSide === 'back') {
        e.viewSide = 'front';
        somCliqueInterruptor(true);
        toast('🟩 Placa Interface LAC13: Frente (Verde) exibida.', 'info', 2000);
      } else if (!e.alimentada) {
        toast('⚠ Sem +5V em CN3! Aperte ⚡ ENERGIZAR para alimentar a placa CP 3631575.', 'erro', 3000);
      } else {
        e.bootTimer = 0;
        e.ligada = !e.ligada;
        somBipPlaca(2400, 0.08);
        var cpIf = e.cpId ? obter(e.cpId) : null;
        if (cpIf && e.serialOk) {
          if (e.ligada) {
            e.etapaIdx = (e.etapaIdx >= 2) ? e.etapaIdx : 3;
            e.pausaReusoFeita = false;
            e.ultimaEtapaCp = 1;
            cpIf.estado.rodando = true; cpIf.estado.pausado = false; cpIf.estado.etapa = 1; cpIf.estado.tempoCiclo = 0; cpIf.estado.ladoAgita = 0;
          } else {
            e.ultimaEtapaCp = 0;
            cpIf.estado.rodando = false; cpIf.estado.pausado = false; cpIf.estado.etapa = 0; cpIf.estado.tempoCiclo = 0; cpIf.estado.ladoAgita = 0;
          }
        }
        toast(e.ligada
          ? (cpIf && e.serialOk ? '💧 Máquina LIGADA! Válvula aberta entrando água (' + window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx] + ')...' : '🟩 Interface LAC13 LIGADA (' + window.PlacaInterfaceLAC13Modulo.STAGE_NAMES[e.etapaIdx] + ')')
          : '⏻ Interface LAC13 DESLIGADA (Standby • +5V presente em CN3).', e.ligada ? 'ok' : 'info', 2800);
      }
    } else if (c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11') {
      var nmCw = c.tipo === 'placa_cwh11' ? 'Placa Consul CWH11BB (CP 3611548)' : 'Placa Consul CWH12AB V2';
      if (!e.alimentada) {
        toast('⚠ Sem tensão em CN6(2)/CN7(2)! Aperte ⚡ ENERGIZAR para alimentar a ' + nmCw + '.', 'erro', 3000);
      } else if (e.rodando) {
        e.rodando = false; e.pausado = false; e.etapa = 0; e.tempoCiclo = 0; e.ladoAgita = 0; e.autotesteTimer = 0;
        e.infoAtiva = 'Desligada: sem tensão nas saídas.';
        somBipPlaca(1800, 0.08);
        toast('⏻ ' + nmCw + ' DESLIGADA (EM ESPERA).', 'info', 2200);
      } else {
        e.autotesteTimer = 0;
        e.rodando = true; e.pausado = false; e.etapa = 1; e.tempoCiclo = 0; e.tempoAgita = 0; e.ladoAgita = 0;
        e.infoAtiva = 'Energizada: válvula acionada em CN7(1) se tampa fechada.';
        somBipPlaca(2400, 0.08);
        toast('🟢 ' + nmCw + ' LIGADA! Ciclo automático 60 s iniciado.', 'ok', 3000);
      }
    } else if (c.tipo === 'placa_bwl11') {
      if (!e.alimentada) {
        toast('⚠ Sem tensão em AC1/AC2! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2800);
      } else {
        e.rodando = !e.rodando; e.pausado = false; e.etapa = e.rodando ? 1 : 0; e.tempoCiclo = 0; e.ladoAgita = 0;
        somBipPlaca(e.rodando ? 2400 : 1800, 0.08);
        toast(e.rodando ? '🔵 Placa BWL11 (CP 3621500) LIGADA! Ciclo automático 60 s iniciado.' : '⏻ Placa BWL11 DESLIGADA (Standby).', e.rodando ? 'ok' : 'info', 2800);
      }
    } else if (c.tipo === 'placa_interface_bwl11') {
      var plB2 = e.cpId ? obter(e.cpId) : circ.componentes.find(function (x) { return x.tipo === 'placa_bwl11'; });
      if (!e.alimentada || !plB2) {
        toast('⚠ Interface BWL11 sem alimentação! Aperte ⚡ ENERGIZAR primeiro.', 'erro', 2800);
      } else {
        e.bootTimer = 0;
        plB2.estado.rodando = !plB2.estado.rodando; plB2.estado.pausado = false; plB2.estado.etapa = plB2.estado.rodando ? 1 : 0; plB2.estado.tempoCiclo = 0; plB2.estado.ladoAgita = 0;
        somBipPlaca(plB2.estado.rodando ? 2400 : 1800, 0.08);
        toast(plB2.estado.rodando ? '🔵 BWL11 LIGADA pela Interface!' : '⏻ BWL11 DESLIGADA (Standby).', plB2.estado.rodando ? 'ok' : 'info', 2800);
      }
    } else if (c.tipo === 'medidor_enel') {
      e.djLigado = !e.djLigado;
      somBipPlaca(e.djLigado ? 2200 : 1600, 0.06);
      toast(e.djLigado ? '🔘 Disjuntor 40 A da Caixa Enel CE LIGADO (ON)!' : '🔘 Disjuntor 40 A da Caixa Enel CE DESLIGADO (OFF).', e.djLigado ? 'ok' : 'info', 2400);
    } else if (c.tipo === 'fonte') { alternarEnergia(); return; }
    passoAgora(0.001);
  }

  function cliqueComp(id, ignorarArrasto, ev) {
    if (!ignorarArrasto && Date.now() - ultimoArrasto < 300) return;
    if (ferramenta === 'fio' && ehMobileLivre() && ev) {
      var alvoC = borneProximo(ptSvg(ev), fioPend || null, 38);
      if (alvoC) {
        cliqueBorne(alvoC, true);
        return;
      }
    }
    var c = obter(id);
    if (!c) return;
    selecaoMesa = { tipo: 'comp', id: id };
    atualizarContextuais();
    if (ferramenta === 'mover') {
      if (moverId === id) { moverId = null; toast('Posição fixada.', 'ok', 2000); }
      else { moverId = id; toast('Mova com as Setas ◀ ▲ ▼ ▶ e aperte OK para fixar.', 'info', 4000); }
      renderMesa();
    } else if (ferramenta === 'girar') {
      c.rot = (((c.rot || 0) + 90) % 360);
      toast('🔄 ' + nomeComp(c) + ': ' + c.rot + '°', 'info', 1400);
      renderMesa();
    } else if (ferramenta === 'ajustar') {
      if (c.tipo === 'disjuntor') {
        var valsD = [10, 16, 20, 25, 32, 40, 50];
        var idxD = valsD.indexOf(c.props.In);
        c.props.In = valsD[(idxD + 1) % valsD.length];
        c.estado.desarmado = false; c.estado.calor = 0;
        toast('🔧 Disjuntor alterado para ' + c.props.In + ' A • Curva C', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'dr') {
        var valsDr = [25, 40, 63];
        c.props.In = valsDr[(valsDr.indexOf(c.props.In) + 1) % valsDr.length];
        toast('🔧 DR / IDR alterado para ' + c.props.In + ' A • 30 mA', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'tomada') {
        c.props.In = c.props.In === 10 ? 20 : 10;
        toast('🔧 Tomada alterada para ' + c.props.In + ' A (NBR 14136)', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'lampada') {
        var opsL = [{ vnom: 127, P: 60 }, { vnom: 220, P: 60 }, { vnom: 127, P: 100 }, { vnom: 220, P: 100 }];
        var curL = opsL.findIndex(function (o) { return o.vnom === c.props.vnom && o.P === c.props.P; });
        var nxL = opsL[(curL + 1) % opsL.length];
        c.props.vnom = nxL.vnom; c.props.P = nxL.P; c.estado.queimada = false;
        toast('🔧 Lâmpada alterada para ' + nxL.vnom + ' V • ' + nxL.P + ' W', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'resistor') {
        var idxR = VALORES_R.indexOf(c.props.valor);
        c.props.valor = VALORES_R[(idxR + 1) % VALORES_R.length];
        toast('🔧 Resistor alterado para ' + fmtR(c.props.valor), 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'diodo_1n4007') {
        if (!c.estado.queimado && !c.estado.emCurto) {
          c.estado.queimado = true; c.estado.emCurto = false;
          toast('⚠ Diodo 1N4007: DEFEITO ABERTO simulado (mede OL nos dois sentidos)!', 'erro', 2800);
        } else if (c.estado.queimado) {
          c.estado.queimado = false; c.estado.emCurto = true;
          toast('⚠ Diodo 1N4007: DEFEITO EM CURTO simulado (0 Ω nos dois sentidos)!', 'erro', 2800);
        } else {
          c.estado.queimado = false; c.estado.emCurto = false;
          toast('✅ Diodo 1N4007: NORMAL (~700 Ω direto A→K, OL reverso K→A)!', 'ok', 2800);
        }
        passoAgora(0.001);
      } else if (c.tipo === 'valvula' || c.tipo === 'valvula_dupla_lac13' || c.tipo === 'valvula_simples_cwh11' || c.tipo === 'eletrobomba' || c.tipo === 'bomba_emicol_lac13' || c.tipo === 'atuador' || c.tipo === 'atuador_lac13' || c.tipo === 'atuador_consul' || c.tipo === 'motor_lav' || c.tipo === 'motor_weg_lac13') {
        c.props.vnom = c.props.vnom === 127 ? 220 : 127;
        c.estado.queimada = c.estado.queimado = c.estado.queimadaCLD = c.estado.queimadaSFT = false;
        toast('🔧 ' + nomeComp(c) + ' alterado para ' + c.props.vnom + ' V', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'cap_lav') {
        var ufs = [12, 15, 30, 45, 60];
        c.props.uF = ufs[(ufs.indexOf(c.props.uF || 45) + 1) % ufs.length];
        c.estado.aberto = false;
        toast('🔧 Capacitor alterado para ' + c.props.uF + ' µF', 'ok', 2000);
        renderMesa(); passoAgora(0.001);
      } else if (c.tipo === 'placa_cp3631575') {
        var comb = [
          { jp1: false, jp3: false },
          { jp1: true,  jp3: false },
          { jp1: false, jp3: true  },
          { jp1: true,  jp3: true  }
        ];
        var curJ = comb.findIndex(function (o) { return !!o.jp1 === !!c.props.jp1 && !!o.jp3 === !!c.props.jp3; });
        var nxJ = comb[(curJ + 1) % comb.length];
        c.props.jp1 = nxJ.jp1; c.props.jp3 = nxJ.jp3;
        var modJ = modeloCP3631575(c.props);
        toast('✂️ Jumpers CP 3631575 → ' + modJ.nome + ' (' + modJ.regra + ')', 'ok', 2800);
        atualizarDinamico();
      } else if (c.tipo === 'pressostato_emicol_lac13' || c.tipo === 'pressostato_cwh12') {
        var opsNiv = ['Extra Baixo', 'Baixo', 'Médio', 'Alto'];
        if (!c.estado.travadoAberto && (c.props.nivelSel || 0) === 3) {
          c.estado.travadoAberto = true;
          toast('⚠ Pressostato Emicol: DEFEITO simulado (travado aberto / mangueira furada — não envia sinal PRS)!', 'erro', 3000);
        } else if (c.estado.travadoAberto) {
          c.estado.travadoAberto = false; c.props.nivelSel = 0;
          toast('🔧 Pressostato Emicol: Nível Extra Baixo (Normal)', 'ok', 2200);
        } else {
          c.props.nivelSel = ((c.props.nivelSel != null ? c.props.nivelSel : 2) + 1) % 4;
          toast('🔧 Pressostato Emicol: Nível alterado para ' + opsNiv[c.props.nivelSel], 'ok', 2200);
        }
        passoAgora(0.001);
      } else if (c.tipo === 'capacitor_12uf_lac13') {
        operar(c);
      } else if (c.tipo === 'trava_da072_lac13') {
        c.estado.defeito = !c.estado.defeito;
        if (c.estado.defeito) c.estado.travada = false;
        toast('🔧 Trava DA072: ' + (c.estado.defeito ? 'DEFEITO simulado (PTC aberto = OL!)' : 'PTC normalizado (~850 Ω frio)'), c.estado.defeito ? 'erro' : 'ok', 2600);
        passoAgora(0.001);
      } else {
        toast('Clique em um Disjuntor, DR, Tomada, Lâmpada, Resistor ou FIO para ajustar o valor.', 'info', 2200);
      }
    } else if (ferramenta === 'borracha') {
      if (modo === 'livre' && c.tipo !== 'fonte') {
        selecaoMesa = null;
        M.removerComponente(circ, id); toast('Peça removida.', 'info', 2500); focarPadrao(); renderMesa(); passoAgora(0.001);
      } else toast(modo === 'livre' ? 'A fonte não pode ser apagada.' : 'Nesta prática só dá para apagar fios.', 'info', 3000);
    } else { operar(c); renderMesa(); }
  }

  function sincronizarShunt() {
    circ.shunt = (mmModo === 'AMP' && sonda.verm && sonda.preta && sonda.verm !== sonda.preta)
      ? { a: sonda.verm, b: sonda.preta } : null;
  }

  function cliqueFio(id) {
    selecaoMesa = { tipo: 'fio', id: id };
    atualizarContextuais();
    if (ferramenta === 'ajustar') {
      var f = circ.fios.filter(function (w) { return w.id === id; })[0];
      if (!f) return;
      if (f.queimado) {
        f.queimado = false; f.rompido = false; f.pegandoFogo = false; f.tempoFogo = 0; f.temp = 25;
        var ib = M.BITOLAS.indexOf(f.bitola);
        f.bitola = M.BITOLAS[Math.min(M.BITOLAS.length - 1, ib + 1)];
        toast('🔧 Cabo queimado substituído por ' + String(f.bitola).replace('.', ',') + ' mm² (suporta ' + M.ampacidade(f.bitola) + ' A)!', 'ok', 2800);
        renderMesa(); passoAgora(0.001);
        return;
      }
      var i = M.BITOLAS.indexOf(f.bitola);
      f.bitola = M.BITOLAS[(i + 1) % M.BITOLAS.length];
      toast('🔧 Cabo alterado para ' + String(f.bitola).replace('.', ',') + ' mm² (suporta ' + M.ampacidade(f.bitola) + ' A)', 'ok', 2000);
      renderMesa(); passoAgora(0.001);
      return;
    }
    if (ferramenta === 'medir' && mmModo === 'AMP') {
      sonda.fioAmp = id; sonda.verm = null; sonda.preta = null; sonda.prox = 'verm';
      sincronizarShunt();
      passoAgora(0.001);
      return;
    }
    if (ferramenta !== 'borracha') { renderMesa(); return; }
    selecaoMesa = null;
    M.removerFio(circ, id);
    if (sonda.fioAmp === id) sonda.fioAmp = null;
    toast('Fio removido.', 'info', 2000);
    renderMesa(); passoAgora(0.001);
  }

  function cancelarFio() {
    fioPend = null; fioPontos = []; fioCursor = null; fioAlvoBorne = null; fioMoveu = false;
  }

  function moverCursorFio(dir) {
    if (!fioPend) return;
    if (!fioCursor) { var o = bornePos(fioPend); fioCursor = { x: o.x, y: o.y }; }
    var passo = 20;
    var nx = fioCursor.x + (dir === 'R' ? passo : dir === 'L' ? -passo : 0);
    var ny = fioCursor.y + (dir === 'D' ? passo : dir === 'U' ? -passo : 0);
    nx = clamp(nx, 10, VB_W - 10); ny = clamp(ny, 10, VB_H - 10);
    fioMoveu = true;
    var alvo = borneProximo({ x: nx, y: ny }, fioPend);
    if (alvo) {
      var bp = bornePos(alvo);
      fioCursor = { x: bp.x, y: bp.y };
      fioAlvoBorne = alvo;
      toast('🎯 ' + nomeBorne(alvo) + ' — OK conecta', 'ok', 1800);
    } else {
      fioCursor = { x: nx, y: ny };
      fioAlvoBorne = null;
    }
    atualizarPreviaFio(fioCursor, true);
  }

  function confirmarCursorFio() {
    if (!fioPend) return;
    if (!fioMoveu) { cancelarFio(); atualizarDinamico(); toast('Ligação cancelada.', 'info', 2000); return; }
    if (fioAlvoBorne) { cliqueBorne(fioAlvoBorne); return; }
    var prev = fioPontos.length ? fioPontos[fioPontos.length - 1] : bornePos(fioPend);
    if (Math.abs(fioCursor.x - prev.x) >= 2 && Math.abs(fioCursor.y - prev.y) >= 2) {
      var ant = fioPontos.length > 1 ? fioPontos[fioPontos.length - 2] : null;
      var ultHoriz = ant ? Math.abs(prev.y - ant.y) < 2 : false;
      fioPontos.push(ultHoriz ? { x: prev.x, y: fioCursor.y } : { x: fioCursor.x, y: prev.y });
    }
    if (Math.hypot(fioCursor.x - prev.x, fioCursor.y - prev.y) >= 4) {
      fioPontos.push({ x: fioCursor.x, y: fioCursor.y });
      atualizarPreviaFio(fioCursor, true);
      toast('Curva 90° marcada (Voltar desfaz)', 'info', 1600);
    }
  }

  function cliqueMesa(e) {
    if (Date.now() - ultimoArrasto < 250) return;
    if (ferramenta !== 'fio' || !fioPend) return;
    var ptM = ptSvg(e);
    if (ehMobileLivre()) {
      var alvoM = borneProximo(ptM, fioPend, 38);
      if (alvoM && alvoM !== fioPend) {
        cliqueBorne(alvoM, true);
        return;
      }
    }
    var prev = fioPontos.length ? fioPontos[fioPontos.length - 1] : bornePos(fioPend);
    var p = pontoOrtogonal(prev, ptM);
    if (Math.hypot(p.x - prev.x, p.y - prev.y) < 8) return;
    fioPontos.push(p); fioCursor = { x: p.x, y: p.y }; fioAlvoBorne = null; fioMoveu = true;
    atualizarPreviaFio(null);
    toast('Curva 90° marcada (Voltar desfaz)', 'info', 1600);
  }

  var ultimoFioFechado = 0;
  function cliqueBorne(bid, ignorarDebounce) {
    if (!ignorarDebounce && Date.now() - ultimoFioFechado < 220) return;
    if (ferramenta === 'fio') {
      if (!fioPend) {
        var orig = bornePos(bid);
        fioPend = bid; fioPontos = []; fioCursor = { x: orig.x, y: orig.y }; fioAlvoBorne = null; fioMoveu = false;
        toast('Fio de ' + nomeBorne(bid) + ' → leve até o 2º borne e aperte OK', 'info', 2200);
      } else if (fioPend === bid) {
        cancelarFio(); toast('Ligação cancelada.', 'info', 2000);
      } else if (fioEntre(fioPend, bid)) {
        toast('Esses dois bornes já estão ligados.', 'info', 3000); cancelarFio();
      } else {
        var pts = fioPontos.slice();
        if (pts.length) {
          var ult = pts[pts.length - 1], pb = bornePos(bid);
          if (Math.abs(ult.x - pb.x) >= 2 && Math.abs(ult.y - pb.y) >= 2) {
            var ant = pts.length > 1 ? pts[pts.length - 2] : bornePos(fioPend);
            var ultEhHoriz = Math.abs(ult.y - ant.y) < 2;
            pts.push(ultEhHoriz ? { x: ult.x, y: pb.y } : { x: pb.x, y: ult.y });
          }
        }
        var f = M.adicionarFio(circ, { a: fioPend, b: bid, cor: CORES[corIdx].id, bitola: M.BITOLAS[bitIdx], pontos: pts, comprimento: comprimentoFio(fioPend, bid, pts) });
        historico.push({ t: 'fio', id: f.id });
        toast('Fio ' + CORES[corIdx].nome + ' • ' + String(M.BITOLAS[bitIdx]).replace('.', ',') + ' mm² ligado.', 'ok', 1600);
        cancelarFio(); renderMesa(); passoAgora(0.001);
        var alvoEl = document.querySelector('[data-key="b:' + bid + '"]');
        if (alvoEl) alvoEl.focus({ preventScroll: true });
        return;
      }
      atualizarDinamico();
    } else if (ferramenta === 'medir') {
      if (mmModo === 'FASE') {
        sonda.borneFase = bid;
      } else {
        if (mmModo === 'AMP') sonda.fioAmp = null;
        if (sonda.prox === 'verm') { sonda.verm = bid; sonda.prox = 'preta'; }
        else { sonda.preta = bid; sonda.prox = 'verm'; }
      }
      sincronizarShunt();
      if (mmModo === 'AMP') passoAgora(0.001);
      else atualizarDinamico();
    } else toast('Escolha a ferramenta 🔌 Fio ou 📟 Medir para usar os bornes.', 'info', 3000);
  }

  var FERRAMENTAS_SEC = ['mover', 'girar', 'ajustar', 'borracha'];

  function painelFerramentasAberto() { return document.body.classList.contains('ferramentas-abertas'); }
  function painelFioAberto() { return document.body.classList.contains('fio-painel-aberto'); }

  function atualizarDestaqueFerrSec() {
    var btnFerr = $('btn-ferr');
    if (!btnFerr) return;
    btnFerr.setAttribute('data-sec-ativa', FERRAMENTAS_SEC.indexOf(ferramenta) >= 0 ? '1' : '0');
  }

  function validarSelecaoMesa() {
    if (!selecaoMesa) return;
    if (selecaoMesa.tipo === 'comp') {
      if (!obter(selecaoMesa.id)) selecaoMesa = null;
    } else if (selecaoMesa.tipo === 'fio') {
      if (!circ.fios.some(function (f) { return f.id === selecaoMesa.id; })) selecaoMesa = null;
    } else {
      selecaoMesa = null;
    }
  }

  function atualizarContextuais() {
    var temSel = !!selecaoMesa;
    var configs = [
      { id: 'btn-t-girar',    tip: 'Girar peça selecionada (90°)' },
      { id: 'btn-t-ajustar',  tip: 'Ajustar valor/estado do item selecionado' },
      { id: 'btn-t-borracha', tip: 'Apagar peça ou fio selecionado' }
    ];
    for (var i = 0; i < configs.length; i++) {
      var b = $(configs[i].id);
      if (!b) continue;
      b.disabled = !temSel;
      b.title = temSel ? configs[i].tip : 'Selecione uma peça ou fio';
    }
    if (!temSel && (ferramenta === 'girar' || ferramenta === 'ajustar' || ferramenta === 'borracha')) {
      definirFerramenta('fio');
    }
  }

  function definirPainelFerramentas(abrir, opcoes) {
    var opts = opcoes || {};
    var btnFerr = $('btn-ferr');
    var painel = $('painel-ferramentas');
    var estavaAberto = painelFerramentasAberto();
    if (abrir) {
      if (painelFioAberto()) definirPainelFio(false, { semFoco: true });
      document.body.classList.add('ferramentas-abertas');
      if (btnFerr) btnFerr.setAttribute('aria-expanded', 'true');
      if (opts.focarPrimeiro && painel) {
        var botoes = painel.querySelectorAll('.fx');
        var alvo = null;
        for (var i = 0; i < botoes.length; i++) {
          var b = botoes[i], r = b.getBoundingClientRect();
          if (b.disabled || r.width < 2 || r.height < 2) continue;
          if (!alvo) alvo = b;
          if (b.classList.contains('on')) { alvo = b; break; }
        }
        if (alvo) focar(alvo);
      }
      return;
    }
    if (!estavaAberto) return;
    var focoEstavaDentro = !!(painel && document.activeElement && painel.contains(document.activeElement));
    document.body.classList.remove('ferramentas-abertas');
    if (btnFerr) btnFerr.setAttribute('aria-expanded', 'false');
    if ((opts.retornarFoco || focoEstavaDentro) && !opts.semFoco && btnFerr) focar(btnFerr);
  }

  function definirPainelFio(abrir, opcoes) {
    var opts = opcoes || {};
    var btnCor = $('btn-cor');
    var painel = $('painel-fio');
    var estavaAberto = painelFioAberto();
    if (abrir) {
      if (painelFerramentasAberto()) definirPainelFerramentas(false, { semFoco: true });
      document.body.classList.add('fio-painel-aberto');
      if (btnCor) btnCor.setAttribute('aria-expanded', 'true');
      if (opts.focarPrimeiro && painel) {
        var alvo = painel.querySelector('.fx.on') || painel.querySelector('.fx');
        if (alvo) focar(alvo);
      }
      return;
    }
    if (!estavaAberto) return;
    var focoEstavaDentro = !!(painel && document.activeElement && painel.contains(document.activeElement));
    document.body.classList.remove('fio-painel-aberto');
    if (btnCor) btnCor.setAttribute('aria-expanded', 'false');
    if ((opts.retornarFoco || focoEstavaDentro) && !opts.semFoco && btnCor) focar(btnCor);
  }

  function fecharMenusSecundarios(retornarFoco) {
    if (painelFerramentasAberto()) { definirPainelFerramentas(false, { retornarFoco: !!retornarFoco }); return true; }
    if (painelFioAberto()) { definirPainelFio(false, { retornarFoco: !!retornarFoco }); return true; }
    return false;
  }

  function definirFerramenta(f) {
    if (f) ferramenta = f;
    if (ferramenta !== 'fio') cancelarFio();
    if (ferramenta !== 'mover') moverId = null;
    ['mover', 'girar', 'ajustar', 'fio', 'medir', 'borracha'].forEach(function (t) { $('btn-t-' + t).classList.toggle('on', t === ferramenta); });
    atualizarDestaqueFerrSec();
  }

  function definirModoMedidor(m) {
    mmModo = m;
    if (ferramenta !== 'medir') definirFerramenta('medir');
    sincronizarShunt();
    renderMesa();
    passoAgora(0.001);
  }

  function montarPainelFio() {
    var boxCores = $('painel-fio-cores');
    var boxBitolas = $('painel-fio-bitolas');
    if (boxCores) {
      boxCores.innerHTML = '';
      CORES.forEach(function (c, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn fx cor-opt';
        b.setAttribute('data-cor-idx', String(idx));
        b.innerHTML = '<span class="ponto" style="background:' + c.hex + '"></span><span>' + c.nome + '</span>';
        b.addEventListener('click', function () {
          corIdx = idx;
          atualizarBotoesFio();
          definirPainelFio(false, { retornarFoco: true });
          toast('Cor do fio: ' + CORES[corIdx].longo, 'info', 2000);
        });
        boxCores.appendChild(b);
      });
    }
    if (boxBitolas) {
      boxBitolas.innerHTML = '';
      M.BITOLAS.forEach(function (bit, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn fx bitola-opt';
        b.setAttribute('data-bit-idx', String(idx));
        b.textContent = String(bit).replace('.', ',') + ' mm²';
        b.addEventListener('click', function () {
          bitIdx = idx;
          atualizarBotoesFio();
          definirPainelFio(false, { retornarFoco: true });
          toast('Bitola do fio: ' + String(M.BITOLAS[bitIdx]).replace('.', ',') + ' mm² (capacidade ' + M.ampacidade(M.BITOLAS[bitIdx]) + ' A).', 'info', 3000);
        });
        boxBitolas.appendChild(b);
      });
    }
  }

  function atualizarBotoesFio() {
    var bitTxt = String(M.BITOLAS[bitIdx]).replace('.', ',') + ' mm²';
    $('cor-nome').textContent = CORES[corIdx].nome;
    if ($('bitola-nome')) $('bitola-nome').textContent = bitTxt;
    $('btn-cor').querySelector('.ponto').style.background = CORES[corIdx].hex;
    if ($('btn-bitola')) $('btn-bitola').textContent = bitTxt;
    var corBtns = document.querySelectorAll('#painel-fio-cores .cor-opt');
    for (var i = 0; i < corBtns.length; i++) corBtns[i].classList.toggle('on', i === corIdx);
    var bitBtns = document.querySelectorAll('#painel-fio-bitolas .bitola-opt');
    for (var j = 0; j < bitBtns.length; j++) bitBtns[j].classList.toggle('on', j === bitIdx);
  }

  function desfazer() {
    cancelarAnimacaoFio();
    if (fioPend && fioPontos.length) {
      fioPontos.pop();
      var prev = fioPontos.length ? fioPontos[fioPontos.length - 1] : bornePos(fioPend);
      fioCursor = { x: prev.x, y: prev.y }; fioAlvoBorne = null;
      atualizarPreviaFio(fioCursor, true);
      toast('Última curva de 90° desfeita.', 'info', 2000);
      return;
    }
    while (historico.length) {
      var h = historico.pop();
      if (h.t === 'fio' && circ.fios.some(function (f) { return f.id === h.id; })) { M.removerFio(circ, h.id); toast('Último fio desfeito.', 'info', 2000); break; }
      if (h.t === 'comp' && obter(h.id)) { M.removerComponente(circ, h.id); toast('Última peça desfeita.', 'info', 2000); break; }
    }
    renderMesa(); passoAgora(0.001);
  }

  function limparFios() {
    cancelarAnimacaoFio();
    circ.fios = []; historico = historico.filter(function (h) { return h.t !== 'fio'; });
    cancelarFio(); sonda.fioAmp = null; toast('Todos os fios foram removidos.', 'info', 2500);
    renderMesa(); passoAgora(0.001);
  }

  /* ---- Animação passo a passo: monta 1 condutor por OK (ideal para TV!) ---- */
  var animFioAtiva = false, animCancelFn = null, animRafId = null, animGrupoEl = null;

  function cancelarAnimacaoFio() {
    animFioAtiva = false;
    animCancelFn = null;
    if (animRafId) { cancelAnimationFrame(animRafId); animRafId = null; }
    if (animGrupoEl && animGrupoEl.parentNode) animGrupoEl.parentNode.removeChild(animGrupoEl);
    animGrupoEl = null;
  }

  function pontosCompletosFio(f) {
    return [bornePos(f.a)].concat(f.pontos || []).concat([bornePos(f.b)]);
  }

  function tamanhoPolilinha(pts) {
    var total = 0;
    for (var i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    return Math.max(1, total);
  }

  function efetivarFioAnimado(spec) {
    if (fioEntre(spec.a, spec.b)) return;
    var pts = (spec.pontos || []).map(function (pt) { return { x: pt.x, y: pt.y }; });
    var f = M.adicionarFio(circ, {
      a: spec.a, b: spec.b, cor: spec.cor,
      bitola: spec.bitola || M.BITOLAS[bitIdx] || 1.5,
      pontos: pts, comprimento: comprimentoFio(spec.a, spec.b, pts)
    });
    historico.push({ t: 'fio', id: f.id });
    renderMesa();
    passoAgora(0.001);
  }

  function animarProximoCondutor(listaFios) {
    if (animFioAtiva && typeof animCancelFn === 'function') { animCancelFn(); return; }
    var pendente = null;
    for (var i = 0; i < listaFios.length; i++) {
      if (!fioEntre(listaFios[i].a, listaFios[i].b)) { pendente = listaFios[i]; break; }
    }
    if (!pendente) {
      if ($('btn-energia') && !circ.energizado) $('btn-energia').focus({ preventScroll: true });
      return;
    }
    cancelarFio();
    var svg = $('mesa');
    var pts = pontosCompletosFio(pendente);
    if (String(pendente.b).indexOf('fonte.') === 0 && String(pendente.a).indexOf('fonte.') !== 0) pts = pts.slice().reverse();
    var d = caminhoPolilinha(pts);
    var cor = corPorId(pendente.cor);
    var compTotal = tamanhoPolilinha(pts);
    var duracaoMs = Math.min(3400, Math.max(1200, compTotal * 6));
    var inicio = performance.now();

    var gAnim = el('g', { id: 'fio-animacao', 'pointer-events': 'none' });
    var pathAnim = el('path', {
      d: d, fill: 'none', stroke: cor.hex, 'stroke-width': 6,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'stroke-dasharray': compTotal, 'stroke-dashoffset': compTotal
    });
    var pontaAnim = el('circle', { cx: pts[0].x, cy: pts[0].y, r: 8, fill: '#ffd700', stroke: '#0f172a', 'stroke-width': 2.5 });
    gAnim.appendChild(pathAnim); gAnim.appendChild(pontaAnim);
    svg.appendChild(gAnim);

    animFioAtiva = true; animGrupoEl = gAnim;

    function concluir() { cancelarAnimacaoFio(); efetivarFioAnimado(pendente); }
    animCancelFn = concluir;

    function tick(agora) {
      if (!animFioAtiva) return;
      var t = clamp((agora - inicio) / duracaoMs, 0, 1);
      var ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      pathAnim.setAttribute('stroke-dashoffset', (compTotal * (1 - ease)).toFixed(1));
      var alvoDist = compTotal * ease, acum = 0, px = pts[pts.length - 1].x, py = pts[pts.length - 1].y;
      for (var k = 1; k < pts.length; k++) {
        var seg = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
        if (acum + seg >= alvoDist && seg > 0) {
          var fSeg = (alvoDist - acum) / seg;
          px = pts[k - 1].x + (pts[k].x - pts[k - 1].x) * fSeg;
          py = pts[k - 1].y + (pts[k].y - pts[k - 1].y) * fSeg;
          break;
        }
        acum += seg;
      }
      pontaAnim.setAttribute('cx', px.toFixed(1));
      pontaAnim.setAttribute('cy', py.toFixed(1));
      if (t < 1) animRafId = requestAnimationFrame(tick);
      else concluir();
    }
    animRafId = requestAnimationFrame(tick);
  }

  function slotLivre(tipo) {
    var g = GEO[tipo], xs = [190, 340, 490, 630, 790, 950], ys = [30, 190, 360, 490];
    for (var yi = 0; yi < ys.length; yi++) for (var xi = 0; xi < xs.length; xi++) {
      var x = xs[xi], y = ys[yi], livre = true;
      if (x + g.w > VB_W - 10 || y + g.h > VB_H - 10) continue;
      circ.componentes.forEach(function (c) {
        var o = GEO[c.tipo];
        if (x < c.x + o.w + 22 && x + g.w + 22 > c.x && y < c.y + o.h + 22 && y + g.h + 22 > c.y) livre = false;
      });
      if (livre) return { x: x, y: y };
    }
    return { x: 240, y: 240 };
  }

  function adicionarPeca(def) {
    seqComp++;
    var id = def.tipo.charAt(0) + 'x' + seqComp;
    var c = M.criarComponente(def.tipo, id, JSON.parse(JSON.stringify(def.props)));
    var s = slotLivre(def.tipo); c.x = s.x; c.y = s.y;
    M.adicionarComponente(circ, c);
    historico.push({ t: 'comp', id: id });
    fecharOverlay();
    definirFerramenta('mover'); moverId = id; selecaoMesa = { tipo: 'comp', id: id };
    renderMesa(); passoAgora(0.001);
    var n = document.querySelector('[data-key="c:' + id + '"]'); if (n) n.focus({ preventScroll: true });
    toast('Posicione a peça com as Setas e aperte OK para fixar.', 'info', 5000);
  }

  function moverComp(dir) {
    var c = obter(moverId); if (!c) { moverId = null; return; }
    var g = GEO[c.tipo], p = 20, oldX = c.x, oldY = c.y;
    if (dir === 'L') c.x -= p; if (dir === 'R') c.x += p; if (dir === 'U') c.y -= p; if (dir === 'D') c.y += p;
    c.x = clamp(snap(c.x), 10, VB_W - g.w - 10); c.y = clamp(snap(c.y), 10, VB_H - g.h - 10);
    if ((c.x !== oldX || c.y !== oldY) && window.BancadaAvancada && typeof window.BancadaAvancada.adaptarFiosAoMover === 'function') {
      window.BancadaAvancada.adaptarFiosAoMover(c.id, c.x - oldX, c.y - oldY, circ, bornePos);
    }
    renderMesa();
  }

  /* ------------------------------ práticas --------------------------------- */
  function carregarPratica(p, m) {
    circ = M.novoCircuito(); circ.rede = p.rede; circ.vdc = p.vdc || 12; circ.permiteFogoFio = !PERFIL; seqComp = 0;
    p.comps.forEach(function (def) {
      var c = M.criarComponente(def.tipo, def.id, JSON.parse(JSON.stringify(def.props || {})));
      c.x = def.x; c.y = def.y; M.adicionarComponente(circ, c);
    });
    if (m === 'montado') p.fios.forEach(function (f) {
      var pts = f.pontos ? f.pontos.map(function (pt) { return { x: pt.x, y: pt.y }; }) : [];
      M.adicionarFio(circ, { a: f.a, b: f.b, cor: f.cor, bitola: f.bitola || 1.5, pontos: pts, comprimento: comprimentoFio(f.a, f.b, pts) });
    });
    pratica = p; modo = m; historico = []; cancelarAnimacaoFio(); cancelarFio(); moverId = null; selecaoMesa = null; defeitoAtual = null;
    sairModoGuiado(true);
    fecharMenusSecundarios(false);
    atualizarViewBox(p.vbW || 800);
    telaCheia = !!(p.ampliarAuto && m === 'montado');
    document.body.classList.toggle('tela-cheia-bancada', telaCheia);
    sonda = { verm: null, preta: null, prox: 'verm', fioAmp: null, borneFase: null };
    mmModo = p.rede === 'DC' ? 'VDC' : 'VAC';
    concluiuMsg = false; jaTemMesa = true; ultimaListaHTML = '';
    $('btn-peca').hidden = true;
    if ($('btn-passo')) $('btn-passo').hidden = (m !== 'montar');
    if ($('btn-passo-topo')) $('btn-passo-topo').hidden = (m !== 'montar');
    definirFerramenta(m === 'montar' ? 'fio' : 'medir');
    fecharOverlay(); renderMesa(); passoAgora(0.001);
    if (m === 'montar') { var n = document.querySelector('[data-key="b:' + p.fios[0].a + '"]'); if (n) n.focus({ preventScroll: true }); }
    else $('btn-energia').focus();
    if (m !== 'montar') {
      toast(telaCheia ? '⛶ Mesa Ampliada (16:9): aperte ⚡ ENERGIZAR (use ⛶ Normal para abrir Multímetro/Roteiro).' : 'Circuito montado: siga a sequência de teste à esquerda.', 'info', 5000);
    }
  }

  function carregarLivre() {
    circ = M.novoCircuito(); circ.rede = '127'; circ.permiteFogoFio = !PERFIL; seqComp = 0;
    var f = M.criarComponente('fonte', 'fonte'); f.x = 30; f.y = 215; M.adicionarComponente(circ, f);
    pratica = null; modo = 'livre'; historico = []; cancelarAnimacaoFio(); cancelarFio(); moverId = null; selecaoMesa = null; defeitoAtual = null;
    sairModoGuiado(true);
    fecharMenusSecundarios(false);
    telaCheia = false;
    document.body.classList.remove('tela-cheia-bancada');
    atualizarViewBox(800);
    sonda = { verm: null, preta: null, prox: 'verm', fioAmp: null, borneFase: null };
    mmModo = 'VAC'; jaTemMesa = true; ultimaListaHTML = '';
    $('btn-peca').hidden = false;
    if ($('btn-passo')) $('btn-passo').hidden = true;
    if ($('btn-passo-topo')) $('btn-passo-topo').hidden = true;
    definirFerramenta('fio');
    fecharOverlay(); renderMesa(); passoAgora(0.001);
    $('btn-peca').focus();
  }

  /* ------------------------------ overlay/menus ---------------------------- */
  function overlayAberto() { return $('overlay').classList.contains('aberto'); }
  var bloqueioAte = 0;
  document.addEventListener('click', function (e) {
    if (Date.now() < bloqueioAte) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  function bloquearCliques() { bloqueioAte = Date.now() + 400; }

  function mostrarTela(id) {
    bloquearCliques();
    telaAtual = id;
    ['modos', 'praticas', 'pecas'].forEach(function (t) { $('tela-' + t).classList.toggle('ativa', t === id); });
    $('overlay').classList.add('aberto');
    var primeiro = document.querySelector('#tela-' + id + ' .fx');
    if (id === 'modos') primeiro = $('btn-modo-' + (jaTemMesa ? modo : 'montar'));
    if (primeiro) primeiro.focus();
  }
  function fecharOverlay() { bloquearCliques(); $('overlay').classList.remove('aberto'); }
  function abrirMenu() { mostrarTela('modos'); }

  function montarListaPraticas() {
    var box = $('lista-praticas'); box.innerHTML = '';
    PRATICAS.forEach(function (p) {
      var b = document.createElement('button');
      b.className = 'card fx linha'; b.setAttribute('data-pratica', p.id);
      b.innerHTML = window.CLAUTEC_MOBILE
        ? '<span class="ico">' + p.icone + '</span><span class="txt"><span class="tt">' + p.titulo + '</span></span>'
        : '<span class="ico">' + p.icone + '</span><span class="txt"><span class="tt">' + p.titulo + '</span><span class="ds">' + p.resumo + '</span></span>';
      b.addEventListener('click', function () {
        forcarHorizontalMobile();
        carregarPratica(p, modoEscolhido);
      });
      box.appendChild(b);
    });
    var lp = $('lista-pecas'); lp.innerHTML = '';
    PECAS.forEach(function (def) {
      var b = document.createElement('button');
      b.className = 'card fx linha compacto';
      b.innerHTML = '<span class="ico">' + def.ico + '</span><span class="txt"><span class="tt">' + def.nome + '</span></span>';
      b.addEventListener('click', function () { adicionarPeca(def); });
      lp.appendChild(b);
    });
  }

  function forcarHorizontalMobile() {
    if (!window.CLAUTEC_MOBILE) return;
    var ehToque = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
    if (!ehToque) return;
    try {
      var docEl = document.documentElement;
      var travar = function () {
        if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(function () {});
        }
      };
      if (!document.fullscreenElement && docEl && typeof docEl.requestFullscreen === 'function') {
        var p = docEl.requestFullscreen();
        if (p && typeof p.then === 'function') {
          p.then(travar).catch(travar);
        } else {
          travar();
        }
      } else {
        travar();
      }
    } catch (e) {}
  }

  function liberarOrientacaoMobile() {
    if (!window.CLAUTEC_MOBILE) return;
    try {
      if (screen && screen.orientation && typeof screen.orientation.unlock === 'function') {
        screen.orientation.unlock();
      }
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(function () {});
      }
    } catch (e) {}
  }

  function escolherModo(m) {
    modoEscolhido = m;
    forcarHorizontalMobile();
    if (m === 'livre') { carregarLivre(); return; }
    $('praticas-titulo').textContent = m === 'montar' ? '🔧 Montar na Hora' : '✅ Ver Montado';
    $('praticas-sub').textContent = m === 'montar' ? 'Toque na prática para montar na mesa:' : 'Toque na prática para testar pronta:';
    mostrarTela('praticas');
  }

  function sair() { liberarOrientacaoMobile(); window.location.href = RETORNO; }

  window.addEventListener('pagehide', liberarOrientacaoMobile);
  window.addEventListener('beforeunload', liberarOrientacaoMobile);

  function voltarAcao() {
    if (overlayAberto()) {
      if (telaAtual === 'praticas') mostrarTela('modos');
      else if (telaAtual === 'pecas') fecharOverlay();
      else if (jaTemMesa) fecharOverlay(); else sair();
      return;
    }
    if (fecharMenusSecundarios(true)) return;
    if (telaCheia) { alternarTelaCheia(); return; }
    if (moverId) { moverId = null; renderMesa(); toast('Posição fixada.', 'ok', 2000); return; }
    if (fioPend) {
      if (fioPontos.length) {
        fioPontos.pop();
        var prev = fioPontos.length ? fioPontos[fioPontos.length - 1] : bornePos(fioPend);
        fioCursor = { x: prev.x, y: prev.y }; fioAlvoBorne = null;
        atualizarPreviaFio(fioCursor, true);
        toast('Última curva de 90° desfeita.', 'info', 2000);
        return;
      }
      cancelarFio(); atualizarDinamico(); toast('Ligação cancelada.', 'info', 2000); return;
    }
    if (selecaoMesa) { selecaoMesa = null; atualizarContextuais(); renderMesa(); return; }
    sair();
  }

  /* ------------------------ navegação por controle remoto ------------------ */
  function candidatos() {
    var escopo = overlayAberto() ? document.querySelector('#overlay .tela.ativa')
               : (painelFerramentasAberto() ? $('painel-ferramentas')
               : (painelFioAberto() ? $('painel-fio') : $('app')));
    var lista = escopo.querySelectorAll('.fx'), out = [];
    for (var i = 0; i < lista.length; i++) {
      var n = lista[i], r = n.getBoundingClientRect();
      if (n.disabled || r.width < 2 || r.height < 2) continue;
      var dt = n.getAttribute('data-tool');
      if (dt && dt.split(',').indexOf(ferramenta) < 0) continue;
      out.push(n);
    }
    return out;
  }
  function focar(n) { n.focus({ preventScroll: true }); }
  function focarPadrao() { var l = candidatos(); if (l.length) { var b = $('btn-t-' + ferramenta); focar(l.indexOf(b) >= 0 ? b : l[0]); } }

  function navegar(dir) {
    var lista = candidatos(), atual = document.activeElement;
    if (!lista.length) return;
    if (lista.indexOf(atual) < 0) { focar(lista[0]); return; }
    var r = atual.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var melhor = null, ms = 1e12, minKey = 1e12, info = [];
    lista.forEach(function (n) {
      if (n === atual) return;
      var q = n.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, dx = x - cx, dy = y - cy, prim, cruz, key;
      if (dir === 'R') { prim = dx; cruz = Math.abs(dy); key = x; }
      else if (dir === 'L') { prim = -dx; cruz = Math.abs(dy); key = -x; }
      else if (dir === 'D') { prim = dy; cruz = Math.abs(dx); key = y; }
      else { prim = -dy; cruz = Math.abs(dx); key = -y; }
      info.push({ n: n, prim: prim, cruz: cruz, key: key });
      if (key < minKey) minKey = key;
      if (prim > 3) { var s = prim + cruz * 2.2; if (s < ms) { ms = s; melhor = n; } }
    });
    if (!melhor && info.length) {
      var bs = 1e12;
      info.forEach(function (o) { var s = (o.key - minKey) + o.cruz * 2.2; if (s < bs) { bs = s; melhor = o.n; } });
    }
    if (melhor) focar(melhor);
  }

  function ativar() {
    var n = document.activeElement;
    if (!n || !n.classList || !n.classList.contains('fx')) { var l = candidatos(); if (l.length) focar(l[0]); return; }
    if (typeof n.click === 'function') n.click();
    else n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }

  var __bancadaLoadedAt = Date.now();
  document.onkeydown = function (e) {
    var tg = e.target || document.activeElement;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
    var modDem = document.getElementById('modal-demanda');
    if (modDem && !modDem.classList.contains('oculto')) return;
    var modPr = document.getElementById('modal-prancha-obra');
    if (modPr && !modPr.classList.contains('oculto')) return;
    ativarAudio();
    var k = e.key || '', c = e.keyCode || 0;
    var isBack = k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack' || c === 4 || c === 27 || c === 8;
    var isOk = k === 'Enter' || k === 'Select' || c === 13 || c === 23 || c === 66;
    var dir = (k === 'ArrowLeft' || c === 21 || c === 37) ? 'L' : (k === 'ArrowRight' || c === 22 || c === 39) ? 'R' :
              (k === 'ArrowUp' || c === 19 || c === 38) ? 'U' : (k === 'ArrowDown' || c === 20 || c === 40) ? 'D' : null;
    if (isBack) {
      e.preventDefault();
      if (!e.repeat && (Date.now() - __bancadaLoadedAt) >= 350) voltarAcao();
      return;
    }
    if (isOk) {
      e.preventDefault();
      if (!e.repeat) {
        if (fioPend && !overlayAberto() && ferramenta === 'fio') confirmarCursorFio();
        else ativar();
      }
      return;
    }
    if (dir) {
      e.preventDefault();
      if (moverId && !overlayAberto()) moverComp(dir);
      else if (fioPend && !overlayAberto() && ferramenta === 'fio') moverCursorFio(dir);
      else navegar(dir);
    }
  };
  document.addEventListener('pointerdown', ativarAudio);

  /* --------------------------- mouse: arrastar / elástico ------------------ */
  function ptSvg(e) {
    var svg = $('mesa'), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function ehMobileLivre() {
    return !!(window.CLAUTEC_MOBILE || window.innerWidth <= 1024);
  }
  function ligarMouse() {
    var svg = $('mesa');
    var dragRafId = 0;
    var fioDrag = null;
    var fioRafId = 0;
    var fioPendingPt = null;

    function coletarElementosArraste(c, compEl) {
      var prefixo = c.id + '.';
      var borneEls = [];
      var allB = svg.querySelectorAll('g.borne[data-borne]');
      for (var i = 0; i < allB.length; i++) {
        if (String(allB[i].getAttribute('data-borne') || '').indexOf(prefixo) === 0) {
          borneEls.push(allB[i]);
        }
      }
      var labEls = Array.prototype.slice.call(svg.querySelectorAll('text[data-borne-comp="' + c.id + '"]'));
      var fioLinks = [];
      for (var j = 0; j < circ.fios.length; j++) {
        var f = circ.fios[j];
        if (String(f.a || '').indexOf(prefixo) === 0 || String(f.b || '').indexOf(prefixo) === 0) {
          var fg = svg.querySelector('g.fiog[data-fio="' + f.id + '"]');
          if (fg) {
            var paths = [];
            for (var k = 0; k < fg.children.length; k++) {
              if (fg.children[k].tagName && fg.children[k].tagName.toLowerCase() === 'path') {
                paths.push(fg.children[k]);
              }
            }
            fioLinks.push({ f: f, paths: paths });
          }
        }
      }
      var geo = GEO[c.tipo];
      var rot = ((c.rot || 0) % 360 + 360) % 360;
      var rotStr = rot ? (' rotate(' + rot + ',' + (geo.w / 2) + ',' + (geo.h / 2) + ')') : '';
      return { compEl: compEl, borneEls: borneEls, labEls: labEls, fioLinks: fioLinks, rotStr: rotStr };
    }

    function aplicarFrameArraste() {
      dragRafId = 0;
      if (!drag || !drag.pendingPt) return;
      var c = obter(drag.id);
      if (!c) return;
      var g = GEO[c.tipo];
      var p = drag.pendingPt;
      drag.pendingPt = null;
      var rawX = p.x - drag.dx;
      var rawY = p.y - drag.dy;
      var nx, ny;
      if (ehMobileLivre()) {
        nx = clamp(rawX, 10, VB_W - g.w - 10);
        ny = clamp(rawY, 10, VB_H - g.h - 10);
      } else {
        nx = clamp(snap(rawX), 10, VB_W - g.w - 10);
        ny = clamp(snap(rawY), 10, VB_H - g.h - 10);
        if (window.BancadaAvancada && typeof window.BancadaAvancada.aplicarImaComponente === 'function') {
          var im = window.BancadaAvancada.aplicarImaComponente(c, rawX, rawY, circ.componentes, GEO, VB_W, VB_H, drag.shiftKey);
          if (im) { nx = im.x; ny = im.y; }
        }
      }
      if (Math.abs(nx - c.x) < 0.05 && Math.abs(ny - c.y) < 0.05) return;
      var dxMove = nx - c.x, dyMove = ny - c.y;
      c.x = nx; c.y = ny; drag.moveu = true;
      if (window.BancadaAvancada && typeof window.BancadaAvancada.adaptarFiosAoMover === 'function') {
        window.BancadaAvancada.adaptarFiosAoMover(c.id, dxMove, dyMove, circ, bornePos);
      }
      // Durante o arraste, move apenas o componente, seus bornes e os paths dos fios conectados (ZERO renderMesa)
      var vis = drag.vis;
      if (vis && vis.compEl) {
        vis.compEl.setAttribute('transform', 'translate(' + nx.toFixed(1) + ',' + ny.toFixed(1) + ')' + vis.rotStr);
        var relTr = 'translate(' + (nx - drag.x0).toFixed(1) + ',' + (ny - drag.y0).toFixed(1) + ')';
        for (var i = 0; i < vis.borneEls.length; i++) vis.borneEls[i].setAttribute('transform', relTr);
        for (var l = 0; l < vis.labEls.length; l++) vis.labEls[l].setAttribute('transform', relTr);
        for (var j = 0; j < vis.fioLinks.length; j++) {
          var lk = vis.fioLinks[j];
          var d = caminhoFio(bornePos(lk.f.a), bornePos(lk.f.b), lk.f.pontos);
          for (var k = 0; k < lk.paths.length; k++) lk.paths[k].setAttribute('d', d);
        }
      }
    }

    function aplicarFrameFio() {
      fioRafId = 0;
      if (!fioPend || !fioPendingPt) return;
      var pt = fioPendingPt;
      fioPendingPt = null;
      if (ehMobileLivre()) {
        var cx = clamp(pt.x, 10, VB_W - 10), cy = clamp(pt.y, 10, VB_H - 10);
        fioCursor = { x: cx, y: cy };
        fioAlvoBorne = borneProximo(fioCursor, fioPend, 42);
        atualizarPreviaFio(fioCursor, 'dedo');
      } else {
        atualizarPreviaFio(pt);
      }
    }

    function encerrarArrasteComp(e) {
      if (!drag) return;
      if (dragRafId) { cancelAnimationFrame(dragRafId); dragRafId = 0; }
      if (drag.pendingPt) aplicarFrameArraste();
      var arrastou = drag.moveu;
      var arrastadoId = drag.id;
      var c = obter(arrastadoId);
      if (c && arrastou) {
        c.x = Math.round(c.x);
        c.y = Math.round(c.y);
      }
      if (e && e.pointerId != null) {
        try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      drag = null;
      if (window.BancadaAvancada && typeof window.BancadaAvancada.limparGuiaIma === 'function') {
        window.BancadaAvancada.limparGuiaIma();
      }
      if (arrastou) {
        ultimoArrasto = Date.now();
        selecaoMesa = { tipo: 'comp', id: arrastadoId };
        atualizarContextuais();
        renderMesa();
      }
    }

    function encontrarBorneAlvoSoltar(e, origem) {
      if (e && typeof document.elementFromPoint === 'function') {
        var elPt = document.elementFromPoint(e.clientX, e.clientY);
        var bDirect = elPt && elPt.closest ? elPt.closest('g.borne[data-borne]') : null;
        if (bDirect) {
          var bidDirect = bDirect.getAttribute('data-borne');
          if (bidDirect && bidDirect !== origem) return bidDirect;
        }
      }
      var pt = e ? ptSvg(e) : fioCursor;
      var perto = pt ? borneProximo(pt, origem, 42) : null;
      if (perto && perto !== origem) return perto;
      if (fioAlvoBorne && fioAlvoBorne !== origem) return fioAlvoBorne;
      return null;
    }

    function encerrarArrasteFio(e, cancelado) {
      if (!fioDrag) return;
      if (fioRafId) { cancelAnimationFrame(fioRafId); fioRafId = 0; }
      var eraAtivo = fioDrag.ativo;
      var origem = fioDrag.origem;
      var pid = fioDrag.pointerId;
      fioDrag = null;
      fioPendingPt = null;
      if (pid != null) {
        try { svg.releasePointerCapture(pid); } catch (_) {}
      }
      if (!eraAtivo) return;
      if (cancelado) {
        ultimoFioFechado = Date.now();
        cancelarFio();
        atualizarDinamico();
        return;
      }
      var alvo = encontrarBorneAlvoSoltar(e, origem);
      if (alvo && alvo !== origem) {
        ultimoArrasto = Date.now();
        ultimoFioFechado = Date.now();
        cliqueBorne(alvo, true);
      } else {
        var pt = e ? ptSvg(e) : fioCursor;
        if (pt) atualizarPreviaFio(pt, ehMobileLivre() ? 'dedo' : false);
      }
    }

    svg.addEventListener('pointerdown', function (e) {
      if (!e.target || !e.target.closest) return;
      if (ferramenta === 'mover') {
        var g = e.target.closest('.comp'); if (!g) return;
        var c = obter(g.getAttribute('data-comp')), p = ptSvg(e);
        if (!c) return;
        selecaoMesa = { tipo: 'comp', id: c.id };
        atualizarContextuais();
        drag = {
          id: c.id, x0: c.x, y0: c.y, dx: p.x - c.x, dy: p.y - c.y,
          moveu: false, pendingPt: null, shiftKey: !!e.shiftKey,
          vis: coletarElementosArraste(c, g)
        };
        try { svg.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }
      if (ferramenta === 'fio' && ehMobileLivre()) {
        if (!fioPend) {
          var bEl = e.target.closest('g.borne[data-borne]');
          var bid = bEl ? bEl.getAttribute('data-borne') : borneProximo(ptSvg(e), null, 38);
          if (bid) {
            fioDrag = {
              origem: bid, continuacao: false, pointerId: e.pointerId, ativo: false,
              startX: e.clientX, startY: e.clientY
            };
          }
        } else {
          // Fio já aberto (toque no 1º borne): permite arrastar o dedo até o 2º borne e soltar para colar
          fioDrag = {
            origem: fioPend, continuacao: true, pointerId: e.pointerId, ativo: false,
            startX: e.clientX, startY: e.clientY
          };
        }
      }
    });

    svg.addEventListener('pointermove', function (e) {
      if (drag) {
        drag.pendingPt = ptSvg(e);
        drag.shiftKey = !!e.shiftKey;
        if (!dragRafId) dragRafId = requestAnimationFrame(aplicarFrameArraste);
        return;
      }
      if (fioDrag) {
        if (!fioDrag.ativo) {
          if (Math.hypot(e.clientX - fioDrag.startX, e.clientY - fioDrag.startY) < 10) return;
          fioDrag.ativo = true;
          if (!fioDrag.continuacao) {
            var orig = bornePos(fioDrag.origem);
            fioPend = fioDrag.origem;
            fioPontos = [];
            fioCursor = { x: orig.x, y: orig.y };
            fioAlvoBorne = null;
            fioMoveu = true;
            if (borneDyn[fioPend] && borneDyn[fioPend].pend) {
              borneDyn[fioPend].pend.setAttribute('display', 'inline');
            }
          }
          try { svg.setPointerCapture(fioDrag.pointerId); } catch (_) {}
        }
        fioPendingPt = ptSvg(e);
        if (!fioRafId) fioRafId = requestAnimationFrame(aplicarFrameFio);
        return;
      }
      if (fioPend) {
        fioPendingPt = ptSvg(e);
        if (!fioRafId) fioRafId = requestAnimationFrame(aplicarFrameFio);
      }
    });

    svg.addEventListener('pointerup', function (e) {
      if (drag) encerrarArrasteComp(e);
      if (fioDrag) encerrarArrasteFio(e, false);
    });
    svg.addEventListener('pointercancel', function (e) {
      if (drag) encerrarArrasteComp(e);
      if (fioDrag) encerrarArrasteFio(e, true);
    });
    svg.addEventListener('click', function (e) {
      if (Date.now() - ultimoArrasto < 350) return;
      if (e.target === svg && !drag && !fioPend && selecaoMesa) {
        selecaoMesa = null;
        atualizarContextuais();
        renderMesa();
      }
    });
  }

  /* ---------------------------------- init --------------------------------- */
  function ligarBotoes() {
    function on(id, fn) { $(id).addEventListener('click', fn); }
    on('btn-menu', abrirMenu);
    if ($('btn-ferr')) {
      on('btn-ferr', function () {
        definirPainelFerramentas(!painelFerramentasAberto(), { focarPrimeiro: true, retornarFoco: true });
      });
    }
    on('btn-r127', function () { definirRede('127'); });
    on('btn-r220', function () { definirRede('220'); });
    on('btn-rdc', function () { definirRede('DC'); });
    on('btn-vmenos', function () { circ.vdc = clamp(circ.vdc - 1, 0, 24); passoAgora(0.001); });
    on('btn-vmais', function () { circ.vdc = clamp(circ.vdc + 1, 0, 24); passoAgora(0.001); });
    on('btn-raiox', function () { alternarRaioX(); definirPainelFerramentas(false, { retornarFoco: true }); });
    if ($('btn-termografia')) {
      on('btn-termografia', function () {
        if (window.BancadaAvancada && typeof window.BancadaAvancada.alternarTermografia === 'function') {
          var onT = window.BancadaAvancada.alternarTermografia();
          toast(onT ? '🌡 Modo Termografia ATIVO: aquecimento real dos condutores pela NBR 5410!' : 'Modo Termografia desligado.', 'info', 3200);
        }
        definirPainelFerramentas(false, { retornarFoco: true });
      });
    }
    on('btn-defeito', function () { alternarDefeito(); definirPainelFerramentas(false, { retornarFoco: true }); });
    on('btn-telacheia', alternarTelaCheia);
    if ($('btn-guiado')) on('btn-guiado', alternarModoGuiado);
    if ($('btn-guia-ant')) on('btn-guia-ant', function () { irPassoGuia(estadoGuia.passo - 1); });
    if ($('btn-guia-rep')) on('btn-guia-rep', repetirPassoGuia);
    if ($('btn-guia-prox')) on('btn-guia-prox', function () { irPassoGuia(estadoGuia.passo + 1); });
    if ($('guia-sair')) on('guia-sair', function () { sairModoGuiado(false); });

    // Blindagem D-Pad/Teclado exclusiva do Modo Guiado (capture phase):
    // Setas navegam entre [Anterior] [Repetir] [Próximo] [Sair]; OK aciona o botão focado; Voltar sai do guia.
    window.addEventListener('keydown', function (e) {
      if (!estadoGuia.ativo || e.repeat) return;
      var tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
      var k = e.key || '', kc = e.keyCode || 0;
      var isBack = k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack' || kc === 4 || kc === 27 || kc === 8;
      var isPrevBtn = k === 'ArrowLeft' || k === 'ArrowUp' || kc === 21 || kc === 37 || kc === 19 || kc === 38;
      var isNextBtn = k === 'ArrowRight' || k === 'ArrowDown' || kc === 22 || kc === 39 || kc === 20 || kc === 40;
      var isOk = k === 'Enter' || k === ' ' || k === 'Select' || kc === 13 || kc === 23 || kc === 66;
      if (!isBack && !isPrevBtn && !isNextBtn && !isOk) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      ativarAudio();
      if (isBack) { sairModoGuiado(false); return; }
      var btnsG = ['btn-guia-ant', 'btn-guia-rep', 'btn-guia-prox', 'guia-sair']
        .map(function (id) { return $(id); })
        .filter(function (b) { return b && !b.disabled; });
      if (!btnsG.length) return;
      var curIdx = btnsG.indexOf(document.activeElement);
      if (isPrevBtn) {
        var pi = curIdx < 0 ? btnsG.length - 1 : (curIdx - 1 + btnsG.length) % btnsG.length;
        btnsG[pi].focus({ preventScroll: true });
      } else if (isNextBtn) {
        var ni = curIdx < 0 ? 0 : (curIdx + 1) % btnsG.length;
        btnsG[ni].focus({ preventScroll: true });
      } else if (isOk) {
        var alvoBtn = curIdx >= 0 ? btnsG[curIdx] : ($('btn-guia-prox') || btnsG[0]);
        if (alvoBtn) {
          alvoBtn.focus({ preventScroll: true });
          if (alvoBtn.id === 'btn-guia-prox') irPassoGuia(estadoGuia.passo + 1);
          else if (alvoBtn.id === 'btn-guia-ant') irPassoGuia(estadoGuia.passo - 1);
          else if (alvoBtn.id === 'btn-guia-rep') repetirPassoGuia();
          else if (alvoBtn.id === 'guia-sair') sairModoGuiado(false);
        }
      }
    }, true);
    on('btn-pl-pausa', pausarRetomarPlaca);
    on('btn-pl-etapa', avancarEtapaPlaca);
    on('btn-fuga', function () { alternarFuga(); definirPainelFerramentas(false, { retornarFoco: true }); });
    on('btn-energia', alternarEnergia);
    on('btn-t-mover', function () { definirFerramenta('mover'); renderMesa(); definirPainelFerramentas(false, { retornarFoco: true }); });
    on('btn-t-girar', function () {
      if (!selecaoMesa) return;
      definirFerramenta('girar');
      definirPainelFerramentas(false, { retornarFoco: true });
      if (selecaoMesa.tipo === 'comp') cliqueComp(selecaoMesa.id, true);
      else { toast('Selecione uma peça para girar.', 'info', 2000); renderMesa(); }
    });
    on('btn-t-ajustar', function () {
      if (!selecaoMesa) return;
      definirFerramenta('ajustar');
      definirPainelFerramentas(false, { retornarFoco: true });
      if (selecaoMesa.tipo === 'comp') cliqueComp(selecaoMesa.id, true);
      else if (selecaoMesa.tipo === 'fio') cliqueFio(selecaoMesa.id);
      else renderMesa();
    });
    on('btn-t-fio', function () { definirFerramenta('fio'); renderMesa(); });
    on('btn-t-medir', function () { definirFerramenta('medir'); renderMesa(); });
    on('btn-t-borracha', function () {
      if (!selecaoMesa) return;
      definirFerramenta('borracha');
      definirPainelFerramentas(false, { retornarFoco: true });
      if (selecaoMesa.tipo === 'comp') cliqueComp(selecaoMesa.id, true);
      else if (selecaoMesa.tipo === 'fio') cliqueFio(selecaoMesa.id);
      else renderMesa();
    });
    on('btn-cor', function () {
      definirPainelFio(!painelFioAberto(), { focarPrimeiro: true, retornarFoco: true });
    });
    on('btn-desfazer', function () { desfazer(); definirPainelFerramentas(false, { retornarFoco: true }); });
    on('btn-limpar', function () { limparFios(); definirPainelFerramentas(false, { retornarFoco: true }); });
    document.addEventListener('pointerdown', function (ev) {
      var alvo = ev.target;
      if (painelFerramentasAberto()) {
        var bF = $('btn-ferr'), pF = $('painel-ferramentas');
        if ((!bF || !bF.contains(alvo)) && (!pF || !pF.contains(alvo))) definirPainelFerramentas(false, { semFoco: true });
      }
      if (painelFioAberto()) {
        var bC = $('btn-cor'), pC = $('painel-fio');
        if ((!bC || !bC.contains(alvo)) && (!pC || !pC.contains(alvo))) definirPainelFio(false, { semFoco: true });
      }
    });
    on('btn-peca', function () { mostrarTela('pecas'); });
    if ($('btn-passo')) on('btn-passo', function () { if (pratica && pratica.fios) animarProximoCondutor(pratica.fios); });
    if ($('btn-passo-topo')) on('btn-passo-topo', function () { if (pratica && pratica.fios) animarProximoCondutor(pratica.fios); });
    on('btn-voltar', voltarAcao);
    on('btn-m-vac', function () { definirModoMedidor('VAC'); });
    on('btn-m-vdc', function () { definirModoMedidor('VDC'); });
    on('btn-m-ohm', function () { definirModoMedidor('OHM'); });
    on('btn-m-cont', function () { definirModoMedidor('CONT'); });
    on('btn-m-amp', function () { definirModoMedidor('AMP'); });
    on('btn-m-fase', function () { definirModoMedidor('FASE'); });
    on('btn-soltar', function () {
      sonda = { verm: null, preta: null, prox: 'verm', fioAmp: null, borneFase: null };
      if (window.BancadaAvancada && typeof window.BancadaAvancada.resetarPontasLivres === 'function') {
        window.BancadaAvancada.resetarPontasLivres();
      }
      sincronizarShunt(); passoAgora(0.001);
    });
    on('btn-modo-montar', function () { escolherModo('montar'); });
    on('btn-modo-montado', function () { escolherModo('montado'); });
    on('btn-modo-livre', function () { escolherModo('livre'); });
    on('btn-ov-sair', sair);
    on('btn-ov-voltar', function () { mostrarTela('modos'); });
    on('btn-ov-fechar-pecas', fecharOverlay);
  }

  function init() {
    if (PERFIL) {
      var h1 = document.querySelector('#tela-modos h1');
      var sub = document.querySelector('#tela-modos .sub');
      if (h1 && PERFIL.titulo) h1.textContent = PERFIL.titulo;
      if (sub && PERFIL.sub) sub.textContent = PERFIL.sub;
      document.title = PERFIL.titulo || document.title;
    }
    ligarBotoes(); ligarMouse(); montarListaPraticas(); montarPainelFio(); atualizarBotoesFio(); atualizarDestaqueFerrSec(); atualizarContextuais();
    circ = M.novoCircuito();
    var f = M.criarComponente('fonte', 'fonte'); f.x = 30; f.y = 215; M.adicionarComponente(circ, f);
    renderMesa(); passoAgora(0.001);
    var pm = params.get('modo'), pp = params.get('pratica'), achada = null;
    PRATICAS.forEach(function (p) { if (p.id === pp) achada = p; });
    if (pm === 'livre') carregarLivre();
    else if ((pm === 'montar' || pm === 'montado') && achada) carregarPratica(achada, pm);
    else abrirMenu();
    var ultimo = performance.now();
    setInterval(function () {
      var agora = performance.now(), dt = Math.min(0.5, (agora - ultimo) / 1000);
      ultimo = agora;
      if (!jaTemMesa) return;
      var precisaTick = circ.energizado || circ.fios.some(function (f) {
        return (f.temp || 25) > 25.5 || f.pegandoFogo || (f.tempoFogo || 0) > 0;
      }) || circ.componentes.some(function (c) {
        return (c.tipo === 'pulsador' && c.estado.pressionado) ||
               (c.tipo === 'disjuntor' && (c.estado.calor || 0) > 0) ||
               ((c.tipo === 'placa_interface_lac13' || c.tipo === 'placa_interface_bwl11') && (c.estado.bootTimer || 0) > 0) ||
               ((c.tipo === 'placa_cwh12' || c.tipo === 'placa_cwh11') && (c.estado.autotesteTimer || 0) > 0) ||
               (c.tipo === 'atuador_consul' && ((c.estado.puxado && (c.estado.progresso || 0) < 1) || (!c.estado.puxado && (c.estado.progresso || 0) > 0)));
      });
      if (precisaTick) passoAgora(dt);
    }, 150);
  }

  init();
})();
