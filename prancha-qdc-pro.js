/* ============================================================================
 * prancha-qdc-pro.js — Prancha Técnica Profissional (Unifilar & Multifilar)
 * Estilo QDG Studio / ABNT NBR 5444 + NBR 5410 (Clautec)
 * ----------------------------------------------------------------------------
 * Fase 3: Prancha Unifilar Profissional em fundo técnico branco com borda
 *         dupla ABNT, simbologia IEC/NBR 5444 (Padrão, Disjuntor Geral, DPS,
 *         IDR com toroide, disjuntores parciais, traços F/N/PE, símbolos de
 *         lâmpada/TUG/TUE + circuito reserva), zoom vetorial e clique no
 *         símbolo para inspecionar parâmetros técnicos.
 * Fase 4: Prancha Multifilar Profissional fio-a-fio (Rede → kWh → BEP/PE →
 *         Disjuntor Padrão → Geral → DPS → IDR → Barramentos F1/F2/N →
 *         Circuitos C01..Cn) + Exportação direta em SVG e PNG (2× HD).
 * ========================================================================== */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(v, dec) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    return n.toFixed(dec == null ? 1 : dec).replace('.', ',');
  }

  /** Símbolo de aterramento (PE) padrão IEC/NBR 5444. */
  function symTerra(x, y, cor) {
    var c = cor || '#16a34a';
    return '<g stroke="' + c + '" stroke-width="1.6" stroke-linecap="round">' +
      '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + 10) + '"/>' +
      '<line x1="' + (x - 8) + '" y1="' + (y + 10) + '" x2="' + (x + 8) + '" y2="' + (y + 10) + '"/>' +
      '<line x1="' + (x - 5) + '" y1="' + (y + 14) + '" x2="' + (x + 5) + '" y2="' + (y + 14) + '"/>' +
      '<line x1="' + (x - 2.2) + '" y1="' + (y + 18) + '" x2="' + (x + 2.2) + '" y2="' + (y + 18) + '"/>' +
      '</g>';
  }

  /** Símbolo de disjuntor termomagnético (IEC 60617) com marca "x" no topo. */
  function symDisjuntor(x, yTop, cor) {
    var c = cor || '#0f172a';
    return '<g stroke="' + c + '" stroke-width="1.7" fill="none" stroke-linecap="round">' +
      '<line x1="' + x + '" y1="' + yTop + '" x2="' + x + '" y2="' + (yTop + 8) + '"/>' +
      '<line x1="' + (x - 3) + '" y1="' + (yTop + 5) + '" x2="' + (x + 3) + '" y2="' + (yTop + 11) + '"/>' +
      '<line x1="' + (x + 3) + '" y1="' + (yTop + 5) + '" x2="' + (x - 3) + '" y2="' + (yTop + 11) + '"/>' +
      '<line x1="' + (x - 6) + '" y1="' + (yTop + 9) + '" x2="' + x + '" y2="' + (yTop + 26) + '"/>' +
      '<line x1="' + x + '" y1="' + (yTop + 26) + '" x2="' + x + '" y2="' + (yTop + 34) + '"/>' +
      '</g>';
  }

  /** Traços de condutores unifilares NBR 5444 (Fase, Neutro com gancho, Terra T). */
  function symCondutoresUnifilar(x, y, qtdFases, temNeutro, temTerra) {
    var out = '<g stroke="#0f172a" stroke-width="1.35" stroke-linecap="round">';
    var cy = y;
    for (var f = 0; f < qtdFases; f++) {
      // Traço de Fase (barra inclinada longa)
      out += '<line x1="' + (x - 5.5) + '" y1="' + (cy + 3.5) + '" x2="' + (x + 5.5) + '" y2="' + (cy - 3.5) + '"/>';
      cy += 6;
    }
    if (temNeutro) {
      // Traço de Neutro (barra com perninha superior)
      out += '<line x1="' + (x - 5.5) + '" y1="' + (cy + 3.5) + '" x2="' + (x + 5.5) + '" y2="' + (cy - 3.5) + '" stroke="#2563eb"/>' +
             '<line x1="' + (x + 5.5) + '" y1="' + (cy - 3.5) + '" x2="' + (x + 8.5) + '" y2="' + (cy - 1.5) + '" stroke="#2563eb"/>';
      cy += 6;
    }
    if (temTerra) {
      // Traço de Terra PE (barra com T)
      out += '<line x1="' + (x - 5.5) + '" y1="' + (cy + 3.5) + '" x2="' + (x + 5.5) + '" y2="' + (cy - 3.5) + '" stroke="#16a34a"/>' +
             '<line x1="' + (x + 3) + '" y1="' + (cy - 5.5) + '" x2="' + (x + 8) + '" y2="' + (cy - 1.5) + '" stroke="#16a34a"/>';
    }
    out += '</g>';
    return out;
  }

  /** Símbolo de carga na base do circuito (Lâmpada, Tomada TUG ou Chuveiro/TUE). */
  function symCarga(x, y, tipo, cor) {
    var c = cor || '#0f172a';
    if (tipo === 'ilum') {
      return '<g stroke="' + c + '" stroke-width="1.6" fill="#ffffff">' +
        '<circle cx="' + x + '" cy="' + (y + 11) + '" r="10"/>' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 4) + '" x2="' + (x + 7) + '" y2="' + (y + 18) + '"/>' +
        '<line x1="' + (x + 7) + '" y1="' + (y + 4) + '" x2="' + (x - 7) + '" y2="' + (y + 18) + '"/>' +
        '</g>';
    }
    if (tipo === 'tue') {
      // Símbolo de carga resistiva/específica (chuveiro/TUE) + terra
      return '<g stroke="' + c + '" stroke-width="1.6" fill="#ffffff">' +
        '<rect x="' + (x - 12) + '" y="' + (y + 3) + '" width="24" height="14" rx="2"/>' +
        '<path d="M ' + (x - 8) + ' ' + (y + 10) + ' L ' + (x - 5) + ' ' + (y + 6) + ' L ' + (x - 1) + ' ' + (y + 14) + ' L ' + (x + 3) + ' ' + (y + 6) + ' L ' + (x + 7) + ' ' + (y + 14) + ' L ' + (x + 9) + ' ' + (y + 10) + '" fill="none" stroke="#ea580c" stroke-width="1.4"/>' +
        '</g>' + symTerra(x + 17, y + 6, '#16a34a');
    }
    // Tomada TUG (semicírculo NBR 5444) + terra
    return '<g stroke="' + c + '" stroke-width="1.6" fill="#ffffff">' +
      '<path d="M ' + (x - 11) + ' ' + (y + 5) + ' L ' + (x + 11) + ' ' + (y + 5) + ' A 11 11 0 0 1 ' + (x - 11) + ' ' + (y + 5) + ' Z"/>' +
      '</g>' + symTerra(x + 16, y + 5, '#16a34a');
  }

  function classificarTipoCarga(c) {
    if (!c) return 'tug';
    var tp = String(c.tipo || c.categoria || '').toLowerCase();
    if (tp === 'iluminacao' || tp === 'ilum' || tp.indexOf('ilum') === 0) return 'ilum';
    if (tp === 'tue' || c.ehTue === true) return 'tue';
    if (tp === 'tug' || tp.indexOf('tug') === 0) return 'tug';
    // Fallback somente se objeto legado sem metadados
    var nm = String(c.nome || '').toLowerCase();
    if (nm.indexOf('ilumina') >= 0 || nm.indexOf('lâmp') >= 0) return 'ilum';
    if (nm.indexOf('tue:') === 0) return 'tue';
    return 'tug';
  }

  function resolverPolosEntrada(r) {
    if (r && r.enel && r.enel.polos) return r.enel.polos;
    if (r && r.polosEntrada) return r.polosEntrada;
    var sis = String((r && (r.sistemaId || r.sistema)) || 'monofasico').toLowerCase();
    if (sis === 'trifasico' || sis === '3f+n' || sis === '3f') return 3;
    if (sis === 'bifasico' || sis === '2f+n' || sis === 'f+f' || sis === '2f') return 2;
    return 1;
  }

  function circuitoEh2P(c) {
    if (!c) return false;
    if (typeof c.polos === 'number') return c.polos >= 2;
    if (typeof c.fases === 'number') return c.fases >= 2;
    if (c.sistemaCircuito === '2F') return true;
    return false;
  }

  /**
   * Gera a Prancha Unifilar Profissional em SVG branco estilo QDG Studio / ABNT.
   */
  function gerarSvgUnifilarPro(r, selecionadoId) {
    var circs = (r && Array.isArray(r.circuitos)) ? r.circuitos.filter(Boolean) : [];
    var tensao = (r && r.tensao) ? r.tensao : 220;
    var sistema = (r && r.sistema) ? r.sistema : 'F+N';
    var foraMono = !!(r && r.foraDoMonofasico);
    var polosEnt = resolverPolosEntrada(r);
    var bifasico = !foraMono && polosEnt >= 2;
    var enel = (r && r.enel) ? r.enel : { disjEnel: 40, fase: 10, neutro: 10, cabo: 10, terra: 6, polos: 1, tipo: 'Monofásico 220 V (F+N)' };
    var bitFase = enel.fase != null ? enel.fase : enel.cabo;
    var bitNeutro = enel.neutro != null ? enel.neutro : bitFase;
    var bitTerra = enel.terra;
    var djPadrao = foraMono ? null : ((r && r.djPadraoIn) ? r.djPadraoIn : (enel.disjEnel || 40));
    var djGeral = foraMono ? null : ((r && (r.disjuntorGeral || r.disjGeral)) ? (r.disjuntorGeral || r.disjGeral) : djPadrao);
    var ibGeral = (r && (r.ibGeral != null ? r.ibGeral : r.correnteGeral)) ? (r.ibGeral != null ? r.ibGeral : r.correnteGeral) : 0;
    var qtdDps = (r && typeof r.qtdDps === 'number') ? r.qtdDps : polosEnt;
    var temDr = !(r && r.temDr === false);
    var drIn = foraMono ? null : ((r && (r.idrA || r.drIn)) ? (r.idrA || r.drIn) : 40);
    var temReserva = !(r && r.temReserva === false);

    var colStep = 86;
    var totalCols = Math.max(4, circs.length + (temReserva ? 1 : 0));
    var semDrU = circs.filter(function (c) { return c.idr === false; });
    var comDrU = circs.filter(function (c) { return c.idr !== false; });
    var temSplitDr = temDr && semDrU.length > 0 && comDrU.length > 0;
    var dpsZoneW = qtdDps > 0 ? (qtdDps * 74 + 54) : 40;
    var W = Math.max(820, dpsZoneW + 90 + totalCols * colStep);
    var H = 610;
    var startX = Math.max(dpsZoneW + 52, Math.round((W - (totalCols - 1) * colStep) / 2) + 34);
    var cxEntrada = Math.round((startX + (startX + (totalCols - 1) * colStep)) / 2);
    var yBusGeral = 228;
    var yBusCirc = 344;

    var svg = [];
    svg.push('<svg xmlns="http://www.w3.org/2000/svg" data-qdc-pro-svg="unifilar" shape-rendering="geometricPrecision" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;background:#ffffff;border-radius:10px;border:1px solid #cbd5e1;">');

    // Moldura técnica dupla ABNT
    svg.push('<rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>');
    svg.push('<rect x="13" y="13" width="' + (W - 26) + '" height="' + (H - 26) + '" fill="none" stroke="#64748b" stroke-width="0.8"/>');

    // Cabeçalho técnico discreto no canto superior esquerdo
    var subHdrUnif = foraMono
      ? ('⚠ FORA DO PADRÃO MONOFÁSICO (teto 40 A / 10 mm²) • Ib ' + fmt(ibGeral, 1) + ' A • Demanda ' + fmt((r && r.demandaVA) || 0, 0) + ' VA — pede padrão bifásico')
      : ('Fornecimento: ' + enel.tipo + ' • Fase ' + fmt(bitFase, 0) + ' mm² • Neutro ' + fmt(bitNeutro, 0) + ' mm² • Terra ' + fmt(bitTerra, 0) + ' mm²');
    svg.push('<text x="24" y="32" fill="#0f172a" font-size="11.5" font-weight="900" font-family="Arial,sans-serif">DIAGRAMA UNIFILAR — QDC RESIDENCIAL (NBR 5410 / NBR 5444)</text>');
    svg.push('<text x="24" y="46" fill="' + (foraMono ? '#b91c1c' : '#475569') + '" font-size="9.5" font-weight="' + (foraMono ? '700' : '400') + '" font-family="Arial,sans-serif">' + esc(subHdrUnif) + '</text>');

    // 1. Caixa de Entrada / Padrão (tracejada âmbar no topo, igual ao QDG Studio)
    var selEnt = selecionadoId === 'entrada';
    svg.push('<g data-qdc-sym="entrada" style="cursor:pointer;">');
    svg.push('<rect x="' + (cxEntrada - 84) + '" y="56" width="168" height="32" rx="6" fill="' + (foraMono ? '#fef2f2' : (selEnt ? '#dbeafe' : '#fff7ed')) + '" stroke="' + (foraMono ? '#dc2626' : (selEnt ? '#2563eb' : '#d97706')) + '" stroke-width="' + (selEnt ? '2' : '1.4') + '" stroke-dasharray="5 3"/>');
    svg.push('<text x="' + cxEntrada + '" y="70" text-anchor="middle" fill="' + (foraMono ? '#991b1b' : '#9a3412') + '" font-size="9.5" font-weight="800" font-family="Arial,sans-serif">PADRÃO DE ENTRADA (kWh)</text>');
    svg.push('<text x="' + cxEntrada + '" y="82" text-anchor="middle" fill="' + (foraMono ? '#b91c1c' : '#475569') + '" font-size="8.2" font-family="monospace">' + (foraMono ? 'FORA DO MONOFÁSICO (pede bifásico)' : (esc(sistema) + ' • ' + fmt(tensao, 0) + ' V • Cabo ' + fmt(bitFase, 0) + ' mm²')) + '</text>');
    svg.push('</g>');

    // Alimentador vertical do Padrão → Disjuntor do Padrão → Disjuntor Geral do QDC
    svg.push('<line x1="' + cxEntrada + '" y1="88" x2="' + cxEntrada + '" y2="108" stroke="#0f172a" stroke-width="1.9"/>');
    svg.push(symCondutoresUnifilar(cxEntrada, 93, polosEnt, true, true));

    // 2A. Disjuntor do Padrão (clicável)
    var selPad = selecionadoId === 'padrao';
    svg.push('<g data-qdc-sym="padrao" style="cursor:pointer;">');
    if (selPad) svg.push('<rect x="' + (cxEntrada - 20) + '" y="104" width="136" height="40" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
    svg.push(symDisjuntor(cxEntrada, 108, foraMono ? '#dc2626' : (selPad ? '#2563eb' : '#0f172a')));
    svg.push('<text x="' + (cxEntrada + 14) + '" y="121" fill="' + (foraMono ? '#b91c1c' : (selPad ? '#1d4ed8' : '#0f172a')) + '" font-size="10" font-weight="900" font-family="Arial,sans-serif">' + (foraMono ? '> 40 A' : ('C' + fmt(djPadrao, 0) + ' A')) + '</text>');
    svg.push('<text x="' + (cxEntrada + 14) + '" y="133" fill="#475569" font-size="8.2" font-weight="700" font-family="Arial,sans-serif">' + (foraMono ? 'Fora do monofásico' : ('Disj. Padrão (' + polosEnt + 'P)')) + '</text>');
    svg.push('</g>');

    svg.push('<line x1="' + cxEntrada + '" y1="142" x2="' + cxEntrada + '" y2="164" stroke="#0f172a" stroke-width="1.9"/>');

    // 2B. Disjuntor Geral do QDC (clicável)
    var selGeral = selecionadoId === 'geral';
    svg.push('<g data-qdc-sym="geral" style="cursor:pointer;">');
    if (selGeral) svg.push('<rect x="' + (cxEntrada - 20) + '" y="160" width="132" height="44" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
    svg.push(symDisjuntor(cxEntrada, 164, foraMono ? '#dc2626' : (selGeral ? '#2563eb' : '#0f172a')));
    svg.push('<text x="' + (cxEntrada + 14) + '" y="176" fill="' + (foraMono ? '#b91c1c' : (selGeral ? '#1d4ed8' : '#0f172a')) + '" font-size="10.5" font-weight="900" font-family="Arial,sans-serif">' + (foraMono ? '> 40 A' : ('C' + fmt(djGeral, 0) + ' A')) + '</text>');
    svg.push('<text x="' + (cxEntrada + 14) + '" y="187" fill="' + (foraMono ? '#b91c1c' : '#2563eb') + '" font-size="8.5" font-weight="700" font-family="Arial,sans-serif">' + (foraMono ? 'Pede padrão bifásico' : ('Geral QDC ' + fmt(djGeral, 0) + ' A (' + polosEnt + 'P)')) + '</text>');
    svg.push('<text x="' + (cxEntrada + 14) + '" y="198" fill="#64748b" font-size="8" font-family="monospace">Ib ' + fmt(ibGeral, 1) + ' A</text>');
    svg.push('</g>');

    svg.push('<line x1="' + cxEntrada + '" y1="198" x2="' + cxEntrada + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="2"/>');

    // 3. Barramento Superior de Proteção (DPS em área livre à esquerda, sem nenhum fio cruzando!)
    var xDps1 = 54;
    var xIdr = temSplitDr
      ? Math.round(startX + (semDrU.length + (comDrU.length - 1) / 2) * colStep)
      : Math.min(W - 140, cxEntrada + 124);
    var xBarLeft = qtdDps > 0 ? xDps1 : Math.min(startX, cxEntrada);
    svg.push('<line x1="' + xBarLeft + '" y1="' + yBusGeral + '" x2="' + Math.max(xIdr, cxEntrada) + '" y2="' + yBusGeral + '" stroke="#0f172a" stroke-width="2.2"/>');

    // Desenha exatamente qtdDps módulos de DPS (em zona totalmente livre à esquerda)
    var dpsNomes = (r && Array.isArray(r.dpsNomes) && r.dpsNomes.length) ? r.dpsNomes : ['DPS L1', 'DPS L2', 'DPS L3'];
    for (var idxD = 0; idxD < qtdDps; idxD++) {
      var dpX = xDps1 + idxD * 72;
      var dpTag = dpsNomes[idxD] || ('DPS L' + (idxD + 1));
      var sid = 'dps' + (idxD + 1);
      var selD = selecionadoId === sid;
      svg.push('<g data-qdc-sym="' + sid + '" style="cursor:pointer;">');
      if (selD) svg.push('<rect x="' + (dpX - 16) + '" y="' + (yBusGeral + 8) + '" width="76" height="58" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
      svg.push('<line x1="' + dpX + '" y1="' + yBusGeral + '" x2="' + dpX + '" y2="' + (yBusGeral + 16) + '" stroke="#0f172a" stroke-width="1.6"/>');
      svg.push('<rect x="' + (dpX - 10) + '" y="' + (yBusGeral + 16) + '" width="20" height="24" rx="2" fill="#ffffff" stroke="' + (selD ? '#2563eb' : '#dc2626') + '" stroke-width="1.7"/>');
      svg.push('<line x1="' + dpX + '" y1="' + (yBusGeral + 20) + '" x2="' + dpX + '" y2="' + (yBusGeral + 34) + '" stroke="#dc2626" stroke-width="1.5"/>');
      svg.push('<path d="M ' + (dpX - 3.5) + ' ' + (yBusGeral + 30) + ' L ' + dpX + ' ' + (yBusGeral + 35) + ' L ' + (dpX + 3.5) + ' ' + (yBusGeral + 30) + '" fill="none" stroke="#dc2626" stroke-width="1.5"/>');
      svg.push(symTerra(dpX, yBusGeral + 40, '#16a34a'));
      svg.push('<text x="' + (dpX + 15) + '" y="' + (yBusGeral + 25) + '" fill="#0f172a" font-size="8.5" font-weight="800" font-family="Arial,sans-serif">20 kA</text>');
      svg.push('<text x="' + (dpX + 15) + '" y="' + (yBusGeral + 35) + '" fill="#475569" font-size="7.5" font-family="Arial,sans-serif">Cl. II 275V</text>');
      svg.push('<text x="' + (dpX + 15) + '" y="' + (yBusGeral + 45) + '" fill="#dc2626" font-size="7.8" font-weight="700" font-family="Arial,sans-serif">' + esc(dpTag) + '</text>');
      svg.push('</g>');
    }

    // 4. IDR Geral 30 mA (se existir no 2D)
    if (temDr) {
      var selIdr = selecionadoId === 'idr';
      svg.push('<g data-qdc-sym="idr" style="cursor:pointer;">');
      if (selIdr) svg.push('<rect x="' + (xIdr - 20) + '" y="' + (yBusGeral + 14) + '" width="136" height="58" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
      svg.push('<line x1="' + xIdr + '" y1="' + yBusGeral + '" x2="' + xIdr + '" y2="' + (yBusGeral + 24) + '" stroke="#0f172a" stroke-width="1.8"/>');
      svg.push(symDisjuntor(xIdr, yBusGeral + 24, selIdr ? '#2563eb' : '#0f172a'));
      svg.push('<ellipse cx="' + xIdr + '" cy="' + (yBusGeral + 62) + '" rx="9" ry="4.5" fill="none" stroke="#2563eb" stroke-width="1.6"/>');
      svg.push('<line x1="' + xIdr + '" y1="' + (yBusGeral + 58) + '" x2="' + xIdr + '" y2="' + yBusCirc + '" stroke="#0f172a" stroke-width="2"/>');
      svg.push('<text x="' + (xIdr + 14) + '" y="' + (yBusGeral + 35) + '" fill="' + (foraMono ? '#b91c1c' : (selIdr ? '#1d4ed8' : '#0f172a')) + '" font-size="10" font-weight="900" font-family="Arial,sans-serif">' + (foraMono ? '> 40 A • 30 mA' : (fmt(drIn, 0) + ' A • 30 mA')) + '</text>');
      svg.push('<text x="' + (xIdr + 14) + '" y="' + (yBusGeral + 46) + '" fill="#2563eb" font-size="8.2" font-weight="700" font-family="Arial,sans-serif">IDR ' + (polosEnt >= 2 ? '4P (2F+N)' : '2P (F+N)') + '</text>');
      svg.push('<text x="' + (xIdr + 14) + '" y="' + (yBusGeral + 57) + '" fill="#64748b" font-size="7.8" font-family="Arial,sans-serif">Proteção diferencial</text>');
      svg.push('</g>');
    } else {
      svg.push('<line x1="' + xIdr + '" y1="' + yBusGeral + '" x2="' + xIdr + '" y2="' + yBusCirc + '" stroke="#0f172a" stroke-width="2"/>');
    }

    // 5. Barramento de Distribuição: separa automaticamente SEM DR (pós-Geral) e PÓS-IDR 30 mA (Áreas Molhadas)!
    var circsOrdU = temSplitDr ? semDrU.concat(comDrU) : circs;

    if (temSplitDr) {
      var xSemIni = startX;
      var xSemFim = startX + (semDrU.length - 1) * colStep;
      var xComIni = startX + semDrU.length * colStep;
      var xComFim = startX + (totalCols - 1) * colStep;
      var xDescGeral = Math.round((xSemIni + xSemFim) / 2);
      // Descida direta do barramento pós-Geral (ANTES do IDR) para o barramento SEM DR
      svg.push('<circle cx="' + xDescGeral + '" cy="' + yBusGeral + '" r="3" fill="#b91c1c"/>');
      svg.push('<line x1="' + xDescGeral + '" y1="' + yBusGeral + '" x2="' + xDescGeral + '" y2="' + yBusCirc + '" stroke="#b91c1c" stroke-width="2"/>');
      svg.push('<line x1="' + xSemIni + '" y1="' + yBusCirc + '" x2="' + xSemFim + '" y2="' + yBusCirc + '" stroke="#b91c1c" stroke-width="2.6"/>');
      svg.push('<text x="' + xSemIni + '" y="' + (yBusCirc - 6) + '" fill="#b91c1c" font-size="8" font-weight="900" font-family="Arial,sans-serif">SEM DR (PÓS-GERAL)</text>');
      // Barramento PÓS-IDR 30 mA (Áreas Molhadas)
      svg.push('<line x1="' + Math.min(xComIni, xIdr) + '" y1="' + yBusCirc + '" x2="' + Math.max(xComFim, xIdr) + '" y2="' + yBusCirc + '" stroke="#1d4ed8" stroke-width="2.6"/>');
      svg.push('<text x="' + xComIni + '" y="' + (yBusCirc - 6) + '" fill="#1d4ed8" font-size="8" font-weight="900" font-family="Arial,sans-serif">PÓS-IDR 30 mA (ÁREAS MOLHADAS)</text>');
    } else {
      var xFirst = startX;
      var xLast = startX + (totalCols - 1) * colStep;
      svg.push('<line x1="' + Math.min(xFirst, xIdr) + '" y1="' + yBusCirc + '" x2="' + Math.max(xLast, xIdr) + '" y2="' + yBusCirc + '" stroke="#0f172a" stroke-width="2.6"/>');
    }

    // 6. Circuitos Terminais (C01..Cn)
    circsOrdU.forEach(function (c, idx) {
      var x = startX + idx * colStep;
      var cId = 'C' + (c.num < 10 ? '0' : '') + c.num;
      var selC = selecionadoId === cId;
      var tipoC = classificarTipoCarga(c);
      var corC = selC ? '#2563eb' : '#0f172a';
      var nomeCurto = String(c.nome || '').length > 18 ? String(c.nome).slice(0, 17) + '…' : String(c.nome || '');

      svg.push('<g data-qdc-sym="' + esc(cId) + '" style="cursor:pointer;">');
      if (selC) {
        svg.push('<rect x="' + (x - 24) + '" y="' + (yBusCirc + 6) + '" width="' + (colStep - 10) + '" height="226" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>');
      }
      // Descida do barramento + disjuntor parcial
      svg.push('<line x1="' + x + '" y1="' + yBusCirc + '" x2="' + x + '" y2="' + (yBusCirc + 18) + '" stroke="' + corC + '" stroke-width="1.7"/>');
      svg.push(symDisjuntor(x, yBusCirc + 18, corC));
      var eh2PC = circuitoEh2P(c);
      var tensaoC = c.tensao || tensao;
      var fasesC = typeof c.fases === 'number' ? c.fases : (eh2PC ? 2 : 1);
      var temNeutroC = typeof c.temNeutro === 'boolean' ? c.temNeutro : !eh2PC;
      // Dados do disjuntor ao lado
      svg.push('<text x="' + (x + 11) + '" y="' + (yBusCirc + 27) + '" fill="' + corC + '" font-size="9.5" font-weight="900" font-family="Arial,sans-serif">' + esc(c.curva || 'C') + fmt(c.disj, 0) + ' A</text>');
      svg.push('<text x="' + (x + 11) + '" y="' + (yBusCirc + 37) + '" fill="#64748b" font-size="7.5" font-family="Arial,sans-serif">' + (eh2PC ? '2P' : '1P') + (c.idr ? ' • IDR' : '') + '</text>');
      svg.push('<text x="' + (x + 11) + '" y="' + (yBusCirc + 47) + '" fill="#0284c7" font-size="7.8" font-weight="700" font-family="monospace">' + fmt(c.ib, 1) + ' A</text>');

      // Linha vertical até a carga + traços NBR 5444 (metadado explícito do circuito)
      svg.push('<line x1="' + x + '" y1="' + (yBusCirc + 52) + '" x2="' + x + '" y2="536" stroke="' + corC + '" stroke-width="1.6"/>');
      svg.push(symCondutoresUnifilar(x, yBusCirc + 68, fasesC, temNeutroC, true));

      // Etiqueta vertical rotacionada igual ao QDG Studio (com folga para não encostar no Ib do disjuntor)
      var tx = x + 13, ty = 532;
      svg.push('<g transform="translate(' + tx + ',' + ty + ') rotate(-90)">');
      svg.push('<text x="0" y="0" fill="' + corC + '" font-size="8.1" font-weight="900" font-family="Arial,sans-serif">' + esc(cId + ' · ' + nomeCurto) + '</text>');
      svg.push('<text x="0" y="10" fill="#475569" font-size="7.3" font-family="monospace">' + fmt(c.va, 0) + ' VA • ' + fmt(tensaoC, 0) + ' V • Cabo ' + fmt(c.cabo, 1) + ' mm²</text>');
      svg.push('</g>');

      // Símbolo de carga na base + corrente
      svg.push(symCarga(x, 536, tipoC, corC));
      svg.push('<text x="' + x + '" y="572" text-anchor="middle" fill="#0f172a" font-size="8.5" font-weight="800" font-family="monospace">' + fmt(c.ib, 1) + ' A</text>');
      svg.push('</g>');
    });

    // Circuito Reserva (apenas se habilitado; sincronizado com 2D não mostra reserva fantasma)
    if (temReserva) {
      var xRes = startX + circs.length * colStep;
      svg.push('<g data-qdc-sym="reserva" style="cursor:pointer;" opacity="0.72">');
      svg.push('<line x1="' + xRes + '" y1="' + yBusCirc + '" x2="' + xRes + '" y2="' + (yBusCirc + 18) + '" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3 2"/>');
      svg.push(symDisjuntor(xRes, yBusCirc + 18, '#64748b'));
      svg.push('<text x="' + (xRes + 11) + '" y="' + (yBusCirc + 27) + '" fill="#475569" font-size="9" font-weight="800" font-family="Arial,sans-serif">C16 A</text>');
      svg.push('<text x="' + (xRes + 11) + '" y="' + (yBusCirc + 37) + '" fill="#64748b" font-size="7.5" font-family="Arial,sans-serif">1P • Reserva</text>');
      svg.push('<text x="' + (xRes + 11) + '" y="' + (yBusCirc + 47) + '" fill="#94a3b8" font-size="7.2" font-family="monospace">ABERTO</text>');
      svg.push('</g>');
    }

    // Rodapé / Carimbo compacto ABNT
    svg.push('<text x="' + (W - 22) + '" y="' + (H - 18) + '" text-anchor="end" fill="#64748b" font-size="8.2" font-family="Arial,sans-serif">Clautec Engenharia Didática • Gerado automaticamente do Levantamento de Cargas NBR 5410</text>');
    svg.push('</svg>');
    return svg.join('');
  }

  /** Monta o texto do painel inspetor ao clicar em qualquer símbolo da prancha. */
  function descreverSimbolo(r, symId) {
    if (!symId || !r) return 'Clique em qualquer símbolo da prancha (Padrão, Geral, DPS, IDR ou Circuitos C01–Cn) para inspecionar os dados NBR 5410.';
    var enel = r.enel || { disjEnel: 40, fase: 10, neutro: 10, cabo: 10, terra: 6, polos: 1, tipo: 'Monofásico 220 V (F+N)' };
    var bitF = enel.fase != null ? enel.fase : (enel.cabo || 10);
    var bitN = enel.neutro != null ? enel.neutro : bitF;
    var bitT = enel.terra != null ? enel.terra : 6;
    if (symId === 'entrada') {
      return '⚡ PADRÃO DE ENTRADA: ' + enel.tipo + ' • Disjuntor Padrão ' + fmt(r.djPadraoIn || enel.disjEnel, 0) + ' A • Fase ' + fmt(bitF, 0) + ' mm² • Neutro ' + fmt(bitN, 0) + ' mm² • Terra mín. ' + fmt(bitT, 0) + ' mm².';
    }
    if (symId === 'padrao') {
      return '🔌 DISJUNTOR DO PADRÃO: C' + fmt(r.djPadraoIn || enel.disjEnel, 0) + ' A (' + (enel.polos || 1) + 'P) • Proteção geral na caixa de medição externa antes da entrada do QDC.';
    }
    if (symId === 'geral') {
      return '🛡 DISJUNTOR GERAL QDC: C' + fmt(r.disjuntorGeral || r.disjGeral || enel.disjEnel, 0) + ' A (' + (enel.polos || 1) + 'P) • Corrente de demanda Ib = ' + fmt(r.ibGeral != null ? r.ibGeral : (r.correnteGeral || 0), 1) + ' A • Potência demandada = ' + fmt(r.demandaVA || r.demandaTotalVA || r.potenciaInstalada || 0, 0) + ' VA.';
    }
    if (symId === 'dps1' || symId === 'dps2' || symId === 'dps3') {
      return '⛈ DPS CLASSE II (' + symId.toUpperCase() + '): ' + (r.dps || '275 V / 20 kA') + ' • Proteção contra surtos atmosféricos ligada ao Barramento de Terra (PE).';
    }
    if (symId === 'idr') {
      return '🔒 IDR GERAL (30 mA): ' + fmt(r.idrA || r.disjGeral || enel.disjEnel, 0) + ' A • Sensibilidade 30 mA contra choques elétricos e fugas à terra (obrigatório NBR 5410 para áreas molhadas).';
    }
    if (symId === 'reserva') {
      return '📦 CIRCUITO RESERVA: Disjuntor C16 A (aberto) previsto para expansão futura do QDC conforme boas práticas NBR 5410.';
    }
    var circs = Array.isArray(r.circuitos) ? r.circuitos.filter(Boolean) : [];
    var c = circs.find(function (item) {
      return ('C' + (item.num < 10 ? '0' : '') + item.num) === symId;
    });
    if (c) {
      return '🔌 ' + symId + ' — ' + (c.nome || '') + ' [' + fmt(c.tensao || r.tensao || 220, 0) + ' V ' + (c.sistemaCircuito || 'F+N') + ']: ' + fmt(c.va, 0) + ' VA • Ib = ' + fmt(c.ib, 1) + ' A • Disjuntor ' + (c.curva || 'C') + fmt(c.disj, 0) + ' A (' + (c.polos || 1) + 'P) • Cabo ' + fmt(c.cabo, 1) + ' mm²' + (c.idr ? ' • Protegido por IDR 30 mA' : '') + (c.motivoDisjuntor ? (' • ' + c.motivoDisjuntor) : '') + '.';
    }
    return '';
  }

  /**
   * Fase 4: Gera a Prancha Multifilar Profissional fio-a-fio estilo QDG Studio.
   * Mostra cada condutor separado em sua cor NBR 5410:
   *   F1 (#b91c1c), F2 (#b45309), Neutro N (#2563eb), Terra PE (#16a34a) + BEP.
   */
  function gerarSvgMultifilarPro(r, selecionadoId) {
    var circs = (r && Array.isArray(r.circuitos)) ? r.circuitos.filter(Boolean) : [];
    var tensao = (r && r.tensao) ? r.tensao : 220;
    var sistema = (r && r.sistema) ? r.sistema : 'F+N';
    var foraMonoM = !!(r && r.foraDoMonofasico);
    var polosEntM = resolverPolosEntrada(r);
    var bifasico = !foraMonoM && polosEntM >= 2;
    var enel = (r && r.enel) ? r.enel : { disjEnel: 40, fase: 10, neutro: 10, cabo: 10, terra: 6, polos: 1, tipo: 'Monofásico 220 V (F+N)' };
    var bitFaseM = enel.fase != null ? enel.fase : enel.cabo;
    var bitNeutroM = enel.neutro != null ? enel.neutro : bitFaseM;
    var bitTerraM = enel.terra;
    var djGeral = foraMonoM ? null : ((r && (r.disjuntorGeral || r.disjGeral)) ? (r.disjuntorGeral || r.disjGeral) : (enel.disjEnel || 40));
    var drInM = foraMonoM ? null : ((r && (r.idrA || r.drIn)) ? (r.idrA || r.drIn) : 40);
    var ibGeral = (r && (r.ibGeral != null ? r.ibGeral : r.correnteGeral)) ? (r.ibGeral != null ? r.ibGeral : r.correnteGeral) : 0;
    var qtdDpsM = (r && typeof r.qtdDps === 'number') ? r.qtdDps : polosEntM;
    var temReservaM = !(r && r.temReserva === false);

    var colStep = 94;
    var totalCols = Math.max(4, circs.length + (temReservaM ? 1 : 0));
    var semDrM = circs.filter(function (c) { return c.idr === false; });
    var comDrM = circs.filter(function (c) { return c.idr !== false; });
    var temSplitM = semDrM.length > 0 && comDrM.length > 0;
    var xBep = 52;
    var xDpsBaseM = xBep + 44;
    var dpsZoneWM = qtdDpsM > 0 ? (xDpsBaseM + qtdDpsM * 78 + 38) : (xBep + 60);
    var W = Math.max(880, dpsZoneWM + 80 + totalCols * colStep);
    var H = 610;
    var startX = Math.max(dpsZoneWM + 32, Math.round((W - (totalCols - 1) * colStep) / 2) + 40);
    var cxMid = Math.round((startX + (startX + (totalCols - 1) * colStep)) / 2);

    var corF1 = '#b91c1c';
    var corF2 = '#b45309';
    var corN  = '#2563eb';
    var corPE = '#16a34a';

    var xF1 = cxMid - 12;
    var xF2 = cxMid;
    var xN  = cxMid + 14;

    var yBusSupF1 = 236;
    var yBusSupF2 = 246;
    var yBusSupN  = 256;

    var yBusInfF1 = 368;
    var yBusInfF2 = 378;
    var yBusInfN  = 388;

    var svg = [];
    svg.push('<svg xmlns="http://www.w3.org/2000/svg" data-qdc-pro-svg="multifilar" shape-rendering="geometricPrecision" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;background:#ffffff;border-radius:10px;border:1px solid #cbd5e1;">');

    // Moldura técnica dupla ABNT
    svg.push('<rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>');
    svg.push('<rect x="13" y="13" width="' + (W - 26) + '" height="' + (H - 26) + '" fill="none" stroke="#64748b" stroke-width="0.8"/>');

    svg.push('<text x="24" y="31" fill="#0f172a" font-size="11.5" font-weight="900" font-family="Arial,sans-serif">DIAGRAMA MULTIFILAR (FIO A FIO) — QDC RESIDENCIAL (NBR 5410)</text>');
    var subHdrMult = foraMonoM
      ? ('⚠ FORA DO PADRÃO MONOFÁSICO (teto 40 A / 10 mm²) • Ib ' + fmt(ibGeral, 1) + ' A — pede padrão bifásico')
      : ('Entrada: Fase ' + fmt(bitFaseM, 0) + ' mm² • Neutro ' + fmt(bitNeutroM, 0) + ' mm² • Terra ' + fmt(bitTerraM, 0) + ' mm² | F1 (vermelho)' + (bifasico ? ' • F2 (marrom)' : '') + ' • N (azul) • PE (verde)');
    svg.push('<text x="24" y="45" fill="' + (foraMonoM ? '#b91c1c' : '#475569') + '" font-size="9.5" font-weight="' + (foraMonoM ? '700' : '400') + '" font-family="Arial,sans-serif">' + esc(subHdrMult) + '</text>');

    // 1. REDE DA CONCESSIONÁRIA + MEDIDOR kWh
    var selEnt = selecionadoId === 'entrada';
    svg.push('<g data-qdc-sym="entrada" style="cursor:pointer;">');
    svg.push('<rect x="' + (cxMid - 86) + '" y="54" width="172" height="24" rx="4" fill="' + (selEnt ? '#dbeafe' : '#f8fafc') + '" stroke="' + (selEnt ? '#2563eb' : '#0f172a') + '" stroke-width="1.5"/>');
    svg.push('<text x="' + cxMid + '" y="65" text-anchor="middle" fill="#0f172a" font-size="8.5" font-weight="900" font-family="Arial,sans-serif">REDE DA CONCESSIONÁRIA</text>');
    svg.push('<text x="' + cxMid + '" y="74" text-anchor="middle" fill="' + (foraMonoM ? '#b91c1c' : '#475569') + '" font-size="7.5" font-family="monospace">' + (foraMonoM ? 'FORA DO MONOFÁSICO (pede bifásico)' : (esc(sistema) + ' • ' + fmt(tensao, 0) + ' V • Ramal ' + fmt(bitFaseM, 0) + ' mm²')) + '</text>');

    // Fios da Rede → Medidor kWh
    svg.push('<line x1="' + xF1 + '" y1="78" x2="' + xF1 + '" y2="92" stroke="' + corF1 + '" stroke-width="1.8"/>');
    if (bifasico) svg.push('<line x1="' + xF2 + '" y1="78" x2="' + xF2 + '" y2="92" stroke="' + corF2 + '" stroke-width="1.8"/>');
    svg.push('<line x1="' + xN + '" y1="78" x2="' + xN + '" y2="92" stroke="' + corN + '" stroke-width="1.8"/>');

    // Medidor kWh
    svg.push('<rect x="' + (cxMid - 24) + '" y="92" width="48" height="24" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>');
    svg.push('<text x="' + cxMid + '" y="107" text-anchor="middle" fill="#0f172a" font-size="9" font-weight="900" font-family="monospace">kWh</text>');
    svg.push('<text x="' + (cxMid + 32) + '" y="107" fill="#64748b" font-size="8" font-family="Arial,sans-serif">Medidor</text>');
    svg.push('</g>');

    // 2. BEP (Barramento de Equipotencialização Principal) + Linha PE verde tracejada à esquerda
    svg.push('<g>');
    svg.push('<line x1="' + (xBep - 16) + '" y1="142" x2="' + (xBep + 16) + '" y2="142" stroke="#0f172a" stroke-width="3"/>');
    svg.push('<text x="' + xBep + '" y="135" text-anchor="middle" fill="#0f172a" font-size="8.5" font-weight="900" font-family="Arial,sans-serif">BEP</text>');
    svg.push(symTerra(xBep, 144, corPE));
    // Interligação PEN/PE do Neutro ao BEP (tracejada azul-verde)
    svg.push('<line x1="' + (xBep + 16) + '" y1="142" x2="' + xN + '" y2="142" stroke="' + corN + '" stroke-width="1.3" stroke-dasharray="4 3"/>');
    svg.push('<circle cx="' + xN + '" cy="142" r="2.6" fill="' + corN + '"/>');
    svg.push('<text x="' + Math.round((xBep + xN) / 2) + '" y="138" text-anchor="middle" fill="#475569" font-size="7.2" font-family="monospace">TN-S / Equipotencialização</text>');
    // Barramento vertical PE descendo pelo lado esquerdo + Barramento horizontal PE cruzando todos os circuitos (igual ao QDG Studio!)
    var yBusPe = 508;
    var xPeFim = startX + (totalCols - 1) * colStep + 22;
    svg.push('<line x1="' + xBep + '" y1="162" x2="' + xBep + '" y2="' + yBusPe + '" stroke="' + corPE + '" stroke-width="1.8" stroke-dasharray="5 3"/>');
    svg.push('<line x1="' + xBep + '" y1="' + yBusPe + '" x2="' + xPeFim + '" y2="' + yBusPe + '" stroke="' + corPE + '" stroke-width="2.2"/>');
    svg.push('<circle cx="' + xBep + '" cy="' + yBusPe + '" r="2.8" fill="' + corPE + '"/>');
    svg.push('<text x="' + (xBep - 14) + '" y="' + (yBusPe + 3) + '" fill="' + corPE + '" font-size="8" font-weight="900" font-family="monospace">PE</text>');
    svg.push('</g>');

    // Fios Medidor → Disjuntor Padrão → Disjuntor Geral
    svg.push('<line x1="' + xF1 + '" y1="116" x2="' + xF1 + '" y2="132" stroke="' + corF1 + '" stroke-width="1.8"/>');
    if (bifasico) svg.push('<line x1="' + xF2 + '" y1="116" x2="' + xF2 + '" y2="132" stroke="' + corF2 + '" stroke-width="1.8"/>');
    svg.push('<line x1="' + xN + '" y1="116" x2="' + xN + '" y2="' + yBusSupN + '" stroke="' + corN + '" stroke-width="1.8"/>');

    // Disjuntor do Padrão
    svg.push(symDisjuntor(xF1, 132, corF1));
    if (bifasico) {
      svg.push(symDisjuntor(xF2, 132, corF2));
      svg.push('<line x1="' + (xF1 - 4) + '" y1="149" x2="' + (xF2 - 2) + '" y2="149" stroke="#475569" stroke-width="1.2" stroke-dasharray="2 2"/>');
    }
    svg.push('<text x="' + (xN + 14) + '" y="146" fill="' + (foraMonoM ? '#b91c1c' : '#0f172a') + '" font-size="8.5" font-weight="800" font-family="Arial,sans-serif">' + (foraMonoM ? '> 40 A (fora mono)' : (fmt(enel.disjEnel, 0) + ' A • ' + (bifasico ? '2P' : '1P'))) + '</text>');
    svg.push('<text x="' + (xN + 14) + '" y="156" fill="#64748b" font-size="7.5" font-family="Arial,sans-serif">Disjuntor do padrão</text>');

    svg.push('<line x1="' + xF1 + '" y1="166" x2="' + xF1 + '" y2="184" stroke="' + corF1 + '" stroke-width="1.8"/>');
    if (bifasico) svg.push('<line x1="' + xF2 + '" y1="166" x2="' + xF2 + '" y2="184" stroke="' + corF2 + '" stroke-width="1.8"/>');

    // 3. DISJUNTOR GERAL DO QDC (clicável)
    var selGeral = selecionadoId === 'geral';
    svg.push('<g data-qdc-sym="geral" style="cursor:pointer;">');
    if (selGeral) svg.push('<rect x="' + (xF1 - 14) + '" y="180" width="124" height="42" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
    svg.push(symDisjuntor(xF1, 184, selGeral ? '#2563eb' : corF1));
    if (bifasico) {
      svg.push(symDisjuntor(xF2, 184, selGeral ? '#2563eb' : corF2));
      svg.push('<line x1="' + (xF1 - 4) + '" y1="201" x2="' + (xF2 - 2) + '" y2="201" stroke="#475569" stroke-width="1.2" stroke-dasharray="2 2"/>');
    }
    svg.push('<text x="' + (xN + 14) + '" y="198" fill="' + (foraMonoM ? '#b91c1c' : (selGeral ? '#1d4ed8' : '#0f172a')) + '" font-size="9.5" font-weight="900" font-family="Arial,sans-serif">' + (foraMonoM ? '> 40 A' : ('C' + fmt(djGeral, 0) + ' A')) + '</text>');
    svg.push('<text x="' + (xN + 14) + '" y="209" fill="#2563eb" font-size="8" font-weight="700" font-family="Arial,sans-serif">Geral QDC • Ib ' + fmt(ibGeral, 1) + ' A</text>');
    svg.push('</g>');

    svg.push('<line x1="' + xF1 + '" y1="218" x2="' + xF1 + '" y2="' + yBusSupF1 + '" stroke="' + corF1 + '" stroke-width="1.9"/>');
    if (bifasico) svg.push('<line x1="' + xF2 + '" y1="218" x2="' + xF2 + '" y2="' + yBusSupF2 + '" stroke="' + corF2 + '" stroke-width="1.9"/>');

    // 4. BARRAMENTO SUPERIOR (F1, F2, N) → DPS em zona 100% livre à esquerda e IDR à direita
    var xDps1 = xDpsBaseM;
    var xDps2 = xDps1 + 78;
    var xIdr = temSplitM
      ? Math.round(startX + (semDrM.length + (comDrM.length - 1) / 2) * colStep)
      : Math.min(W - 155, cxMid + 132);

    svg.push('<line x1="' + xDps1 + '" y1="' + yBusSupF1 + '" x2="' + (xIdr - 10) + '" y2="' + yBusSupF1 + '" stroke="' + corF1 + '" stroke-width="1.9"/>');
    svg.push('<text x="' + (xDps1 - 14) + '" y="' + (yBusSupF1 + 3) + '" fill="' + corF1 + '" font-size="7.5" font-weight="900" font-family="monospace">F1</text>');
    if (bifasico) {
      svg.push('<line x1="' + xDps2 + '" y1="' + yBusSupF2 + '" x2="' + xIdr + '" y2="' + yBusSupF2 + '" stroke="' + corF2 + '" stroke-width="1.9"/>');
      svg.push('<text x="' + (xDps1 - 14) + '" y="' + (yBusSupF2 + 3) + '" fill="' + corF2 + '" font-size="7.5" font-weight="900" font-family="monospace">F2</text>');
    }
    svg.push('<line x1="' + xN + '" y1="' + yBusSupN + '" x2="' + (xIdr + 12) + '" y2="' + yBusSupN + '" stroke="' + corN + '" stroke-width="1.9"/>');

    // DPS (quantidade exata do 2D, em zona dedicada à esquerda sem fios passando por cima!)
    var dpsMult = [];
    var dpsNomesM = (r && Array.isArray(r.dpsNomes) && r.dpsNomes.length) ? r.dpsNomes : ['DPS L1', 'DPS L2', 'DPS L3'];
    for (var dm = 0; dm < qtdDpsM; dm++) {
      var xDm = xDps1 + dm * 76;
      var yBusDm = (dm === 0) ? yBusSupF1 : (bifasico ? yBusSupF2 : yBusSupN);
      var corDm = (dm === 0) ? corF1 : (bifasico ? corF2 : corN);
      dpsMult.push({ x: xDm, yBus: yBusDm, cor: corDm, tag: dpsNomesM[dm] || ('DPS L' + (dm + 1)), sid: 'dps' + (dm + 1) });
    }
    if (qtdDpsM >= 2 && !bifasico) {
      // Estende linha do Neutro para a esquerda até o 2º DPS (DPS Neutro)
      svg.push('<line x1="' + dpsMult[1].x + '" y1="' + yBusSupN + '" x2="' + xN + '" y2="' + yBusSupN + '" stroke="' + corN + '" stroke-width="1.8"/>');
    }
    dpsMult.forEach(function (dp) {
      var selD = selecionadoId === dp.sid;
      svg.push('<g data-qdc-sym="' + dp.sid + '" style="cursor:pointer;">');
      if (selD) svg.push('<rect x="' + (dp.x - 16) + '" y="268" width="76" height="58" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
      svg.push('<circle cx="' + dp.x + '" cy="' + dp.yBus + '" r="2.6" fill="' + dp.cor + '"/>');
      svg.push('<line x1="' + dp.x + '" y1="' + dp.yBus + '" x2="' + dp.x + '" y2="278" stroke="' + dp.cor + '" stroke-width="1.7"/>');
      svg.push('<rect x="' + (dp.x - 9) + '" y="278" width="18" height="22" rx="2" fill="#ffffff" stroke="' + (selD ? '#2563eb' : '#dc2626') + '" stroke-width="1.6"/>');
      svg.push('<line x1="' + dp.x + '" y1="282" x2="' + dp.x + '" y2="295" stroke="#dc2626" stroke-width="1.4"/>');
      svg.push('<path d="M ' + (dp.x - 3) + ' 291 L ' + dp.x + ' 296 L ' + (dp.x + 3) + ' 291" fill="none" stroke="#dc2626" stroke-width="1.4"/>');
      svg.push(symTerra(dp.x, 300, corPE));
      svg.push('<text x="' + (dp.x + 14) + '" y="287" fill="#0f172a" font-size="8.2" font-weight="800" font-family="Arial,sans-serif">' + dp.tag + '</text>');
      svg.push('<text x="' + (dp.x + 14) + '" y="297" fill="#64748b" font-size="7.2" font-family="Arial,sans-serif">20 kA • 275 V</text>');
      svg.push('</g>');
    });

    // 5. IDR GERAL 30 mA (polos separados F1 + [F2] + N passando pelo toroide!)
    var selIdr = selecionadoId === 'idr';
    var ixF1 = xIdr - 10, ixF2 = xIdr, ixN = xIdr + 12;
    svg.push('<g data-qdc-sym="idr" style="cursor:pointer;">');
    if (selIdr) svg.push('<rect x="' + (ixF1 - 12) + '" y="274" width="136" height="64" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.4"/>');
    svg.push('<line x1="' + ixF1 + '" y1="' + yBusSupF1 + '" x2="' + ixF1 + '" y2="282" stroke="' + corF1 + '" stroke-width="1.8"/>');
    if (bifasico) svg.push('<line x1="' + ixF2 + '" y1="' + yBusSupF2 + '" x2="' + ixF2 + '" y2="282" stroke="' + corF2 + '" stroke-width="1.8"/>');
    svg.push('<line x1="' + ixN + '" y1="' + yBusSupN + '" x2="' + ixN + '" y2="282" stroke="' + corN + '" stroke-width="1.8"/>');

    svg.push(symDisjuntor(ixF1, 282, corF1));
    if (bifasico) svg.push(symDisjuntor(ixF2, 282, corF2));
    svg.push(symDisjuntor(ixN, 282, corN));
    // Toroide diferencial envolvendo TODOS os polos do IDR
    svg.push('<ellipse cx="' + (xIdr + 1) + '" cy="322" rx="18" ry="5.5" fill="none" stroke="#0f172a" stroke-width="1.5"/>');
    svg.push('<line x1="' + ixF1 + '" y1="316" x2="' + ixF1 + '" y2="' + yBusInfF1 + '" stroke="' + corF1 + '" stroke-width="1.9"/>');
    if (bifasico) svg.push('<line x1="' + ixF2 + '" y1="316" x2="' + ixF2 + '" y2="' + yBusInfF2 + '" stroke="' + corF2 + '" stroke-width="1.9"/>');
    svg.push('<line x1="' + ixN + '" y1="316" x2="' + ixN + '" y2="' + yBusInfN + '" stroke="' + corN + '" stroke-width="1.9"/>');
    svg.push('<text x="' + (ixN + 14) + '" y="296" fill="' + (foraMonoM ? '#b91c1c' : (selIdr ? '#1d4ed8' : '#0f172a')) + '" font-size="9.5" font-weight="900" font-family="Arial,sans-serif">' + (foraMonoM ? '> 40 A • 30 mA' : (fmt(drInM, 0) + ' A • 30 mA')) + '</text>');
    svg.push('<text x="' + (ixN + 14) + '" y="307" fill="#2563eb" font-size="8" font-weight="700" font-family="Arial,sans-serif">IDR ' + (bifasico ? '4P' : '2P') + ' (F+N)</text>');
    svg.push('</g>');

    // 6. BARRAMENTOS DE DISTRIBUIÇÃO PÓS-IDR (F1, [F2], N) — separa SEM DR (direto pré-IDR) e PÓS-IDR
    var circsOrdM = temSplitM ? semDrM.concat(comDrM) : circs;

    var xFirst = temSplitM ? (startX + semDrM.length * colStep - 10) : (startX - 10);
    var xLast = startX + (totalCols - 1) * colStep + 14;
    if (temSplitM) {
      // Estende barramento pré-IDR (F1/N) para alimentar os circuitos SEM DR à esquerda
      var xSemMIni = startX - 10;
      svg.push('<line x1="' + Math.min(xSemMIni, xDps1) + '" y1="' + yBusSupF1 + '" x2="' + (xIdr - 10) + '" y2="' + yBusSupF1 + '" stroke="' + corF1 + '" stroke-width="1.9"/>');
      svg.push('<line x1="' + Math.min(xSemMIni, xN) + '" y1="' + yBusSupN + '" x2="' + (xIdr + 12) + '" y2="' + yBusSupN + '" stroke="' + corN + '" stroke-width="1.9"/>');
      svg.push('<text x="' + xSemMIni + '" y="408" fill="#b91c1c" font-size="7.8" font-weight="900" font-family="Arial,sans-serif">SEM DR (PRÉ-IDR)</text>');
      svg.push('<text x="' + (xFirst + 10) + '" y="408" fill="#1d4ed8" font-size="7.8" font-weight="900" font-family="Arial,sans-serif">PÓS-IDR 30 mA</text>');
    }
    svg.push('<line x1="' + Math.min(xFirst, ixF1) + '" y1="' + yBusInfF1 + '" x2="' + Math.max(xLast, ixF1) + '" y2="' + yBusInfF1 + '" stroke="' + corF1 + '" stroke-width="2.1"/>');
    svg.push('<text x="' + (Math.min(xFirst, ixF1) - 14) + '" y="' + (yBusInfF1 + 3) + '" fill="' + corF1 + '" font-size="7.5" font-weight="900" font-family="monospace">F1</text>');
    if (bifasico) {
      svg.push('<line x1="' + Math.min(xFirst, ixF2) + '" y1="' + yBusInfF2 + '" x2="' + Math.max(xLast, ixF2) + '" y2="' + yBusInfF2 + '" stroke="' + corF2 + '" stroke-width="2.1"/>');
      svg.push('<text x="' + (Math.min(xFirst, ixF2) - 14) + '" y="' + (yBusInfF2 + 3) + '" fill="' + corF2 + '" font-size="7.5" font-weight="900" font-family="monospace">F2</text>');
    }
    svg.push('<line x1="' + Math.min(xFirst, ixN) + '" y1="' + yBusInfN + '" x2="' + Math.max(xLast, ixN) + '" y2="' + yBusInfN + '" stroke="' + corN + '" stroke-width="2.1"/>');
    svg.push('<text x="' + (Math.min(xFirst, ixN) - 14) + '" y="' + (yBusInfN + 3) + '" fill="' + corN + '" font-size="7.5" font-weight="900" font-family="monospace">N</text>');

    // 7. CIRCUITOS TERMINAIS FIO-A-FIO (Fase + Neutro + PE)
    circsOrdM.forEach(function (c, idx) {
      var x = startX + idx * colStep;
      var cId = 'C' + (c.num < 10 ? '0' : '') + c.num;
      var selC = selecionadoId === cId;
      var tipoC = classificarTipoCarga(c);
      var ehSemDr = temSplitM && c.idr === false;
      var eh2P = circuitoEh2P(c);
      var usaF2 = bifasico && !eh2P && (idx % 2 === 1);
      var corFaseC = usaF2 ? corF2 : corF1;
      var yBusC = ehSemDr ? (usaF2 ? yBusSupF2 : yBusSupF1) : (usaF2 ? yBusInfF2 : yBusInfF1);
      var yBusNC = ehSemDr ? yBusSupN : yBusInfN;
      var nomeCurto = String(c.nome || '').length > 16 ? String(c.nome).slice(0, 15) + '…' : String(c.nome || '');

      svg.push('<g data-qdc-sym="' + esc(cId) + '" style="cursor:pointer;">');
      if (selC) {
        svg.push('<rect x="' + (x - 18) + '" y="' + (yBusInfN + 8) + '" width="' + (colStep - 8) + '" height="176" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>');
      }

      // Derivação da(s) Fase(s) → Disjuntor → Saída para carga
      svg.push('<circle cx="' + x + '" cy="' + yBusC + '" r="2.6" fill="' + corFaseC + '"/>');
      svg.push('<line x1="' + x + '" y1="' + yBusC + '" x2="' + x + '" y2="418" stroke="' + corFaseC + '" stroke-width="1.7"/>');
      svg.push(symDisjuntor(x, 418, selC ? '#2563eb' : corFaseC));
      svg.push('<line x1="' + x + '" y1="452" x2="' + x + '" y2="532" stroke="' + corFaseC + '" stroke-width="1.7"/>');

      if (eh2P) {
        var xP2 = x + 11;
        svg.push('<circle cx="' + xP2 + '" cy="' + yBusInfF2 + '" r="2.6" fill="' + corF2 + '"/>');
        svg.push('<line x1="' + xP2 + '" y1="' + yBusInfF2 + '" x2="' + xP2 + '" y2="418" stroke="' + corF2 + '" stroke-width="1.7"/>');
        svg.push(symDisjuntor(xP2, 418, selC ? '#2563eb' : corF2));
        svg.push('<line x1="' + (x - 3) + '" y1="435" x2="' + (xP2 - 2) + '" y2="435" stroke="#475569" stroke-width="1.2" stroke-dasharray="2 2"/>');
        svg.push('<line x1="' + xP2 + '" y1="452" x2="' + xP2 + '" y2="532" stroke="' + corF2 + '" stroke-width="1.7"/>');
      } else {
        // Condutor Neutro (azul) descendo direto do barramento N (pré-IDR ou pós-IDR) até a carga
        var xNc = x + 12;
        svg.push('<circle cx="' + xNc + '" cy="' + yBusNC + '" r="2.5" fill="' + corN + '"/>');
        svg.push('<line x1="' + xNc + '" y1="' + yBusNC + '" x2="' + xNc + '" y2="532" stroke="' + corN + '" stroke-width="1.5"/>');
      }

      // Rótulos do circuito ao lado do disjuntor
      var tx = x + 20;
      svg.push('<text x="' + tx + '" y="430" fill="' + (selC ? '#1d4ed8' : '#0f172a') + '" font-size="9" font-weight="900" font-family="Arial,sans-serif">' + esc(c.curva || 'C') + fmt(c.disj, 0) + ' A</text>');
      svg.push('<text x="' + tx + '" y="440" fill="#64748b" font-size="7.2" font-family="Arial,sans-serif">' + (eh2P ? '2P' : '1P') + ' • ' + fmt(c.cabo, 1) + ' mm²</text>');
      svg.push('<text x="' + tx + '" y="450" fill="#0284c7" font-size="7.5" font-weight="700" font-family="monospace">' + fmt(c.ib, 1) + ' A</text>');

      // Condutor Terra PE (verde) derivando do barramento horizontal PE até todas as cargas (NBR 5410 item 5.1.2.2.3.6)
      var xPeC = x + 22;
      svg.push('<circle cx="' + xPeC + '" cy="508" r="2.5" fill="' + corPE + '"/>');
      svg.push('<line x1="' + xPeC + '" y1="508" x2="' + xPeC + '" y2="538" stroke="' + corPE + '" stroke-width="1.6"/>');

      // Carga na base + PE verde
      svg.push(symCarga(x + 6, 532, tipoC, selC ? '#2563eb' : '#0f172a'));
      svg.push('<text x="' + (x + 6) + '" y="566" text-anchor="middle" fill="#0f172a" font-size="8" font-weight="900" font-family="Arial,sans-serif">' + esc(cId) + '</text>');
      svg.push('<text x="' + (x + 6) + '" y="576" text-anchor="middle" fill="#475569" font-size="7.2" font-family="Arial,sans-serif">' + esc(nomeCurto) + '</text>');
      svg.push('</g>');
    });

    // Circuito Reserva (apenas se habilitado)
    if (temReservaM) {
      var xRes = startX + circs.length * colStep;
      svg.push('<g data-qdc-sym="reserva" style="cursor:pointer;" opacity="0.72">');
      svg.push('<circle cx="' + xRes + '" cy="' + yBusInfF1 + '" r="2.3" fill="#64748b"/>');
      svg.push('<line x1="' + xRes + '" y1="' + yBusInfF1 + '" x2="' + xRes + '" y2="418" stroke="#64748b" stroke-width="1.4" stroke-dasharray="3 2"/>');
      svg.push(symDisjuntor(xRes, 418, '#64748b'));
      svg.push('<text x="' + (xRes + 14) + '" y="430" fill="#475569" font-size="8.8" font-weight="800" font-family="Arial,sans-serif">C16 A</text>');
      svg.push('<text x="' + (xRes + 14) + '" y="440" fill="#64748b" font-size="7.2" font-family="Arial,sans-serif">Reserva</text>');
      svg.push('</g>');
    }

    svg.push('<text x="' + (W - 22) + '" y="' + (H - 18) + '" text-anchor="end" fill="#64748b" font-size="8.2" font-family="Arial,sans-serif">Clautec Engenharia Didática • Diagrama Multifilar Fio-a-Fio NBR 5410</text>');
    svg.push('</svg>');
    return svg.join('');
  }

  /** Exporta o SVG ativo da prancha como arquivo .svg vetorial limpo. */
  function exportarSvg(svgEl, nomeBase) {
    if (!svgEl) return false;
    var xml = new XMLSerializer().serializeToString(svgEl);
    if (xml.indexOf('xmlns=') < 0) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    var blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + xml], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (nomeBase || 'prancha-qdc') + '.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return true;
  }

  /** Exporta o SVG ativo da prancha como imagem .png em alta resolução (2× HD). */
  function exportarPng(svgEl, nomeBase) {
    if (!svgEl) return false;
    var vb = (svgEl.getAttribute('viewBox') || '0 0 900 600').split(/\s+/).map(Number);
    var w = vb[2] || 900, h = vb[3] || 600;
    var escala = 2; // 2x Retina / Alta resolução para slides e impressão
    var xml = new XMLSerializer().serializeToString(svgEl);
    if (xml.indexOf('xmlns=') < 0) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      try {
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(w * escala);
        canvas.height = Math.round(h * escala);
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        var pngUrl = canvas.toDataURL('image/png');
        var a = document.createElement('a');
        a.href = pngUrl;
        a.download = (nomeBase || 'prancha-qdc') + '.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
    return true;
  }

  /**
   * Converte o circuito 2D vivo da Bancada (circ + res) no formato de projeto
   * esperado por gerarSvgUnifilarPro / gerarSvgMultifilarPro — assim qualquer
   * alteração feita na bancada 2D atualiza o Unifilar e o Multifilar na hora!
   */
  function extrairModeloDoQuadro2D(circ, res) {
    var comps = (circ && Array.isArray(circ.componentes)) ? circ.componentes : [];
    var fios = (circ && Array.isArray(circ.fios)) ? circ.fios : [];
    var rede = (circ && circ.rede) ? String(circ.rede) : '220';
    var tensao = rede === '127' ? 127 : (rede === 'DC' ? (circ.vdc || 12) : 220);
    var sistema = (rede === '220b' || rede === 'FF') ? 'F+F' : 'F+N';

    var djs = comps.filter(function (c) { return c.tipo === 'disjuntor'; });
    var drs = comps.filter(function (c) { return c.tipo === 'dr'; });
    var dpss = comps.filter(function (c) { return c.tipo === 'dps'; });
    var med = comps.find(function (c) { return c.tipo === 'medidor_enel'; });

    // Ordena disjuntores por Y (trilho superior antes do inferior) e depois por X
    djs.sort(function (a, b) {
      if (Math.abs((a.y || 0) - (b.y || 0)) > 60) return (a.y || 0) - (b.y || 0);
      return (a.x || 0) - (b.x || 0);
    });

    // Identifica Disjuntor Geral (id 'dj_ger' ou primeiro disjuntor de maior corrente quando há >= 2)
    var djGeralComp = djs.find(function (d) { return d.id === 'dj_ger'; }) || null;
    if (!djGeralComp && djs.length >= 2) {
      djGeralComp = djs.reduce(function (best, cur) {
        var inB = (best.props && best.props.In) || 10;
        var inC = (cur.props && cur.props.In) || 10;
        return inC > inB ? cur : best;
      }, djs[0]);
    }
    var djGeralIn = (djGeralComp && djGeralComp.props && djGeralComp.props.In) ? djGeralComp.props.In : (med ? 40 : 32);
    var terminais = djGeralComp ? djs.filter(function (d) { return d.id !== djGeralComp.id; }) : djs;

    // Helper para descobrir bitola do fio ligado à saída de um componente e corrente real no motor
    function infoFioComp(compId) {
      var bit = 2.5, maxI = 0;
      for (var i = 0; i < fios.length; i++) {
        var f = fios[i];
        var aId = String(f.a || '').split('.')[0];
        var bId = String(f.b || '').split('.')[0];
        if (aId === compId || bId === compId) {
          if (f.bitola) bit = f.bitola;
          if (res && res.fios && res.fios[f.id] && typeof res.fios[f.id].corrente === 'number') {
            maxI = Math.max(maxI, Math.abs(res.fios[f.id].corrente));
          }
        }
      }
      return { bitola: bit, corrente: maxI };
    }

    var circuitos = [];
    if (terminais.length > 0) {
      terminais.forEach(function (d, idx) {
        var inAmp = (d.props && d.props.In) ? d.props.In : 16;
        var infoF = infoFioComp(d.id);
        var cabo = infoF.bitola || (inAmp >= 32 ? 6 : (inAmp >= 20 ? 2.5 : 1.5));
        var tipoSug = inAmp <= 10 ? 'ilum' : (inAmp >= 25 ? 'tue' : 'tug');
        var nomeSug = inAmp <= 10 ? 'Iluminação' : (inAmp >= 25 ? 'TUE / Chuveiro' : 'Tomadas (TUG)');
        var ib = infoF.corrente > 0.01 ? infoF.corrente : +(inAmp * 0.65).toFixed(1);
        circuitos.push({
          num: idx + 1,
          nome: nomeSug + ' (' + d.id + ')',
          tipo: tipoSug,
          va: Math.round(ib * tensao),
          ib: ib,
          cabo: cabo,
          disj: inAmp,
          curva: inAmp <= 10 ? 'B' : 'C',
          idr: drs.length > 0
        });
      });
    } else {
      // Fallback caso o usuário monte cargas diretas na bancada sem disjuntores parciais
      var cargas = comps.filter(function (c) {
        return c.tipo === 'lampada' || c.tipo === 'tomada' || c.tipo === 'chuveiro' || c.tipo === 'motor';
      });
      cargas.forEach(function (cg, idx) {
        var infoF = infoFioComp(cg.id);
        var potW = (cg.props && (cg.props.potencia || cg.props.W)) || (cg.tipo === 'chuveiro' ? 5500 : (cg.tipo === 'lampada' ? 100 : 600));
        var ib = infoF.corrente > 0.01 ? infoF.corrente : +(potW / Math.max(1, tensao)).toFixed(1);
        var dj = ib <= 10 ? 10 : (ib <= 16 ? 16 : (ib <= 20 ? 20 : 32));
        circuitos.push({
          num: idx + 1,
          nome: cg.tipo.toUpperCase() + ' (' + cg.id + ')',
          tipo: cg.tipo === 'lampada' ? 'ilum' : (cg.tipo === 'chuveiro' ? 'tue' : 'tug'),
          va: Math.round(potW),
          ib: ib,
          cabo: infoF.bitola || (dj >= 32 ? 6 : (dj >= 16 ? 2.5 : 1.5)),
          disj: dj,
          curva: cg.tipo === 'lampada' ? 'B' : 'C',
          idr: drs.length > 0
        });
      });
    }

    var ibTotal = (res && typeof res.correnteFonte === 'number' && res.correnteFonte > 0.01)
      ? res.correnteFonte
      : circuitos.reduce(function (acc, c) { return acc + (c.ib || 0); }, 0);

    return {
      tensao: tensao,
      sistema: sistema,
      disjuntorGeral: djGeralIn,
      correnteGeral: ibTotal,
      potenciaTotalVA: Math.round(ibTotal * tensao),
      demandaTotalVA: Math.round(ibTotal * tensao),
      temDps: dpss.length > 0,
      temDr: drs.length > 0,
      enel: {
        disjEnel: med ? 40 : djGeralIn,
        cabo: djGeralIn >= 50 ? 16 : (djGeralIn >= 40 ? (med ? 6 : 10) : 6),
        terra: 6,
        tipo: (sistema === 'F+F' ? 'Bifásico ' : 'Monofásico ') + tensao + ' V (' + sistema + ')'
      },
      circuitos: circuitos
    };
  }

  /** Abre uma janela de impressão limpa exclusivamente com a prancha SVG ativa. */
  function imprimirPranchaSvg(svgEl, titulo) {
    if (!svgEl) return false;
    var xml = new XMLSerializer().serializeToString(svgEl);
    var win = window.open('', '_blank', 'width=1024,height=720');
    if (!win) { window.print(); return false; }
    win.document.write(
      '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>' + esc(titulo || 'Prancha Elétrica QDC') + '</title>' +
      '<style>@page{size:landscape;margin:8mm;}body{margin:0;padding:12px;background:#fff;display:flex;justify-content:center;align-items:flex-start;}svg{width:100%;max-width:100%;height:auto;}</style>' +
      '</head><body>' + xml + '<script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script></body></html>'
    );
    win.document.close();
    return true;
  }

  /* ==================== SINCRONIZAÇÃO AO VIVO NA BANCADA 2D ==================== */
  var vistaBancada = '2d'; // '2d' | 'unifilar' | 'multifilar' | 'ambos'
  var ambosModo = 'unifilar'; // 'unifilar' | 'multifilar'
  var symLiveSel = null;
  var ultimoModeloLive = null;

  function renderizarVistaAoVivo(circ, res) {
    var wrap = document.getElementById('mesa-wrap');
    var pane = document.getElementById('mesa-prancha-pane');
    if (!wrap || !pane) return;

    // Atualiza estado visual dos botões 2D | Unifilar | Multifilar | Ambos
    var btns = document.querySelectorAll('#vista-bar [data-vista]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('ativo', btns[i].getAttribute('data-vista') === vistaBancada);
    }

    wrap.classList.remove('vista-prancha', 'vista-ambos');
    if (vistaBancada === '2d') {
      pane.style.display = 'none';
      return;
    }

    if (vistaBancada === 'ambos') wrap.classList.add('vista-ambos');
    else wrap.classList.add('vista-prancha');
    pane.style.display = 'flex';

    var modelo = extrairModeloDoQuadro2D(circ, res);
    ultimoModeloLive = modelo;
    var modoDesenho = vistaBancada === 'ambos' ? ambosModo : vistaBancada;
    var svgHtml = modoDesenho === 'multifilar'
      ? gerarSvgMultifilarPro(modelo, symLiveSel)
      : gerarSvgUnifilarPro(modelo, symLiveSel);

    pane.innerHTML =
      '<div class="prancha-live-head">' +
        '<span class="prancha-live-ttl">' + (modoDesenho === 'multifilar' ? '🔌 Multifilar ao Vivo' : '📐 Unifilar ao Vivo') + ' • ' + modelo.circuitos.length + ' circuito(s)</span>' +
        (vistaBancada === 'ambos'
          ? '<button type="button" class="vbtn" id="btn-ambos-alt">' + (ambosModo === 'unifilar' ? 'Ver Multifilar' : 'Ver Unifilar') + '</button>'
          : '') +
        '<button type="button" class="vbtn verde" id="btn-live-png" title="Baixar prancha em PNG 2× HD">🖼 PNG</button>' +
        '<button type="button" class="vbtn azul" id="btn-live-svg" title="Baixar prancha vetorial SVG">⬇ SVG</button>' +
        '<button type="button" class="vbtn" id="btn-live-print" title="Imprimir prancha limpa">🖨 Imprimir</button>' +
      '</div>' +
      '<div class="prancha-live-canvas">' + svgHtml + '</div>' +
      '<div class="prancha-live-insp">' + esc(descreverSimbolo(modelo, symLiveSel)) + '</div>';

    var btnAlt = document.getElementById('btn-ambos-alt');
    if (btnAlt) {
      btnAlt.onclick = function () {
        ambosModo = (ambosModo === 'unifilar') ? 'multifilar' : 'unifilar';
        renderizarVistaAoVivo(circ, res);
      };
    }
    var btnPng = document.getElementById('btn-live-png');
    if (btnPng) {
      btnPng.onclick = function () {
        exportarPng(pane.querySelector('svg'), 'qdc-bancada-' + modoDesenho);
      };
    }
    var btnSvg = document.getElementById('btn-live-svg');
    if (btnSvg) {
      btnSvg.onclick = function () {
        exportarSvg(pane.querySelector('svg'), 'qdc-bancada-' + modoDesenho);
      };
    }
    var btnPrt = document.getElementById('btn-live-print');
    if (btnPrt) {
      btnPrt.onclick = function () {
        imprimirPranchaSvg(pane.querySelector('svg'), 'Diagrama ' + modoDesenho.toUpperCase() + ' — Bancada Clautec');
      };
    }
    var syms = pane.querySelectorAll('[data-qdc-sym]');
    for (var s = 0; s < syms.length; s++) {
      syms[s].addEventListener('click', function () {
        var sid = this.getAttribute('data-qdc-sym');
        symLiveSel = (symLiveSel === sid) ? null : sid;
        renderizarVistaAoVivo(circ, res);
      });
    }
  }

  function definirVistaBancada(novaVista, circ, res) {
    vistaBancada = novaVista || '2d';
    renderizarVistaAoVivo(circ, res);
  }

  root.PranchaQDCPro = {
    gerarSvgUnifilarPro: gerarSvgUnifilarPro,
    gerarSvgMultifilarPro: gerarSvgMultifilarPro,
    descreverSimbolo: descreverSimbolo,
    exportarSvg: exportarSvg,
    exportarPng: exportarPng,
    imprimirPranchaSvg: imprimirPranchaSvg,
    extrairModeloDoQuadro2D: extrairModeloDoQuadro2D,
    renderizarVistaAoVivo: renderizarVistaAoVivo,
    definirVistaBancada: definirVistaBancada,
    obterVistaBancada: function () { return vistaBancada; }
  };
})(window);
