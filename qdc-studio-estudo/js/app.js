/* =============================================================================
   app.js — Orquestrador Principal, Gerenciador de Estado, Undo e Pan/Zoom
   Conecta QDGModel → QDGSim → QDGRenderer → QDGPanels de forma unidirecional.
   ============================================================================= */
(function () {
  'use strict';

  var projeto = window.QDGModel.carregarModeloPorUrl();
  var historicoUndo = [];

  var uiState = {
    viewMode: '2d',       // '2d' | 'unifilar' | 'multifilar' | 'ambos'
    tool: 'select',       // 'select' | 'pan' | 'wire'
    measureTool: null,    // null | 'multimeter' | 'clamp'
    termografia: false,   // Termografia ao Vivo (NBR 5410)
    selectedId: null,
    snapGuide: null,      // { rail: 'top'|'bot', x: number } guia visual do imã ao arrastar
    zoom: 1,
    panX: 0,
    panY: 0,
    multi: {
      x: 196, y: 392,
      redX: 162, redY: 486,
      blackX: 300, blackY: 472,
      redBorneId: null,
      blackBorneId: null,
      nextClickProbe: 'red'
    },
    clamp: {
      x: 274, y: 290,
      lockedWireId: null,
      hoverWireId: null,
      lockOffsetPt: false
    }
  };

  var svgEl = document.getElementById('editorSvg');
  var libGrid = document.getElementById('libGrid');
  var libSearch = document.getElementById('libSearch');
  var libCategory = document.getElementById('libCategory');
  var toastTimer = null;

  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /** Salva snapshot JSON imutável para o botão Desfazer (Ctrl+Z). */
  function salvarUndo() {
    historicoUndo.push(JSON.stringify(projeto));
    if (historicoUndo.length > 25) historicoUndo.shift();
    document.getElementById('btnDesfazer').disabled = false;
  }

  function desfazer() {
    if (!historicoUndo.length) return;
    projeto = JSON.parse(historicoUndo.pop());
    document.getElementById('btnDesfazer').disabled = !historicoUndo.length;
    toast('Alteração desfeita.');
    atualizarTudo();
  }

  /** Atualiza o HUD flutuante inferior dos instrumentos (Multímetro / Alicate). */
  function atualizarHudMedicao(reading) {
    var hud = document.getElementById('measureHud');
    if (!hud) return;
    if (!uiState.measureTool || !reading) {
      hud.style.display = 'none';
      return;
    }
    hud.style.display = 'flex';
    if (reading.tipo === 'multimeter') {
      var r = reading.res;
      var vStr = r.tensao.toFixed(1).replace('.', ',') + ' V~';
      var redTxt = r.bRed ? r.bRed.label : 'Ponta vermelha solta';
      var blkTxt = r.bBlack ? r.bBlack.label : 'Ponta preta (COM) solta';
      var dica = !r.bRed
        ? 'Arraste a ponta vermelha ou clique em um borne'
        : (!r.bBlack ? 'Agora encoste a ponta preta (COM) em outro borne' : 'Leitura ativa — arraste as pontas livremente');
      hud.innerHTML =
        '<span class="measure-hud-title">📟 Multímetro</span>' +
        '<span class="measure-hud-val' + (r.tensao > 0 ? ' live' : '') + '">' + vStr + '</span>' +
        '<span class="measure-hud-probes">' +
          '<span><i class="measure-dot" style="background:#dc2626"></i>' + redTxt + '</span>' +
          '<span><i class="measure-dot" style="background:#0f172a"></i>' + blkTxt + '</span>' +
        '</span>' +
        '<span class="measure-hud-hint">' + dica + '</span>' +
        ((r.bRed || r.bBlack) ? '<button class="measure-hud-btn" id="btnHudReleaseProbes">Soltar pontas</button>' : '') +
        '<button class="measure-hud-close" id="btnHudCloseMeasure" title="Fechar instrumento">✕</button>';
      var btnRelP = document.getElementById('btnHudReleaseProbes');
      if (btnRelP) {
        btnRelP.onclick = function () {
          uiState.multi.redBorneId = null;
          uiState.multi.blackBorneId = null;
          uiState.multi.redX = uiState.multi.x - 34;
          uiState.multi.redY = uiState.multi.y + 94;
          uiState.multi.blackX = uiState.multi.x + 104;
          uiState.multi.blackY = uiState.multi.y + 80;
          uiState.multi.nextClickProbe = 'red';
          atualizarTudo();
        };
      }
    } else if (reading.tipo === 'clamp') {
      var rc = reading.res;
      var aStr = rc.corrente.toFixed(2).replace('.', ',') + ' A~';
      var wTxt = rc.wire ? (rc.wire.label + ' · ' + rc.wire.bitola) : 'Mova a garra aberta até um fio e clique para prender';
      hud.innerHTML =
        '<span class="measure-hud-title">🧲 Alicate amperímetro</span>' +
        '<span class="measure-hud-val' + (rc.corrente > 0 ? ' live' : '') + '">' + aStr + '</span>' +
        '<span class="measure-hud-hint">' + wTxt + '</span>' +
        (uiState.clamp.lockedWireId ? '<button class="measure-hud-btn" id="btnHudReleaseClamp">Soltar o alicate</button>' : '') +
        '<button class="measure-hud-close" id="btnHudCloseMeasure" title="Fechar instrumento">✕</button>';
      var btnRelC = document.getElementById('btnHudReleaseClamp');
      if (btnRelC) {
        btnRelC.onclick = function () {
          uiState.clamp.lockedWireId = null;
          uiState.clamp.hoverWireId = null;
          uiState.clamp.lockOffsetPt = false;
          atualizarTudo();
        };
      }
    }
    var btnClose = document.getElementById('btnHudCloseMeasure');
    if (btnClose) {
      btnClose.onclick = function () { selecionarInstrumento(null); };
    }
  }

  function selecionarInstrumento(tipo) {
    uiState.measureTool = (uiState.measureTool === tipo) ? null : tipo;
    document.querySelectorAll('.rail-btn[data-measure]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-measure') === uiState.measureTool);
    });
    if (uiState.measureTool === 'clamp') {
      uiState.clamp.lockedWireId = null;
      uiState.clamp.hoverWireId = null;
      toast('Alicate Amperímetro ativo: aproxime a garra de qualquer fio e clique para prender.');
    } else if (uiState.measureTool === 'multimeter') {
      toast('Multímetro ativo: arraste as pontas vermelha e preta ou clique nos bornes.');
    }
    atualizarTudo();
  }

  /** Loop reativo central: recalcula simulação e redesenha Canvas + Inspetor. */
  function atualizarTudo() {
    var sim = window.QDGSim.calcularSimulacao(projeto);
    var reading = window.QDGRenderer.renderCanvas(svgEl, projeto, sim, uiState);
    atualizarHudMedicao(reading);
    window.QDGPanels.renderInspector(projeto, sim, uiState, {
      onSelect: function (type, id) {
        uiState.selectedId = id;
        atualizarTudo();
      },
      onToggleItem: alternarItem,
      onEditCircuit: function (id, patch) {
        salvarUndo();
        var c = projeto.circuitos.find(function (x) { return x.id === id; });
        if (c) Object.assign(c, patch);
        atualizarTudo();
      },
      onRemoveCircuit: function (id) {
        salvarUndo();
        projeto.circuitos = projeto.circuitos.filter(function (x) { return x.id !== id; });
        if (uiState.selectedId === id) uiState.selectedId = null;
        toast('Circuito ' + id + ' removido.');
        atualizarTudo();
      }
    });
    document.getElementById('zoomPct').textContent = Math.round(uiState.zoom * 100) + '%';
    document.getElementById('topProjectTitle').textContent = projeto.titulo;
    document.getElementById('bannerQueryTag').textContent = '?modelo=' + projeto.slug;
    if (typeof notificarPai2D === 'function') notificarPai2D();
  }

  function alternarItem(type, id) {
    salvarUndo();
    if (type === 'padrao') {
      projeto.quadro.djPadraoOn = !projeto.quadro.djPadraoOn;
      toast('Disjuntor do Padrão ' + (projeto.quadro.djPadraoOn ? 'LIGADO' : 'DESLIGADO') + '.');
    } else if (type === 'protecao') {
      var p = projeto.protecoes.find(function (x) { return x.id === id; });
      if (p) {
        if (p.tipo === 'dps') { p.ok = !p.ok; toast(p.nome + ': ' + (p.ok ? 'Cartucho substituído (OK)' : 'Atuado!')); }
        else { p.ligado = !p.ligado; toast(p.nome + ' ' + (p.ligado ? 'LIGADO' : 'DESLIGADO') + '.'); }
      }
    } else if (type === 'circuito') {
      var c = projeto.circuitos.find(function (x) { return x.id === id; });
      if (c) {
        c.ligado = !c.ligado;
        c.desarmado = false;
        toast(c.id + ' (' + c.nome + ') ' + (c.ligado ? 'LIGADO' : 'DESLIGADO') + '.');
      }
    }
    atualizarTudo();
  }

  function adicionarCircuito(libItem) {
    if (window.QDGModel && typeof window.QDGModel.calcularCapacidadeModulos === 'function') {
      var capAtual = window.QDGModel.calcularCapacidadeModulos(projeto);
      var modNovo = window.QDGModel.modulosDoAparelho(libItem || { polos: 1 });
      if (capAtual.usadosTotal + modNovo > capAtual.capacidadeTotal) {
        var msgLot = 'Quadro lotado, ' + capAtual.usadosTotal + ' de ' + capAtual.capacidadeTotal + ' módulos, use um quadro maior na obra.';
        var alertaEl = document.getElementById('alertaCapacidadeQdg');
        if (alertaEl) {
          alertaEl.textContent = '⚠️ ' + msgLot;
          alertaEl.style.display = 'block';
        }
        toast('⚠️ ' + msgLot);
        return;
      }
    }
    salvarUndo();
    var proxNum = projeto.circuitos.length + 1;
    var novoId = 'C' + (proxNum < 10 ? '0' : '') + proxNum;
    var amp = (libItem && libItem.In) || 16;
    projeto.circuitos.push({
      id: novoId,
      nome: (libItem && libItem.nome) ? ('Novo (' + libItem.nome + ')') : ('Circuito ' + novoId),
      fase: (String((projeto.quadro && projeto.quadro.sistema) || '').indexOf('2F') >= 0 && proxNum % 2 === 0) ? 'F2' : 'F1',
      polos: (libItem && libItem.polos) ? libItem.polos : 1,
      In: amp,
      curva: 'C',
      caboMm2: amp >= 32 ? 6.0 : (amp >= 16 ? 2.5 : 1.5),
      potenciaW: amp >= 20 ? 1200 : 400,
      fp: 0.88,
      ligado: true,
      desarmado: false,
      drProtegido: true,
      preco: (libItem && libItem.preco) || 16.50
    });
    uiState.selectedId = novoId;
    toast('Adicionado ' + novoId + ' ao QDG!');
    atualizarTudo();
  }

  function aplicarSurto() {
    salvarUndo();
    var dps = projeto.protecoes.find(function (p) { return p.tipo === 'dps' && p.ok; });
    if (dps) {
      dps.ok = false;
      toast('⚡ Surto drenado para o Terra! ' + dps.nome + ' atuou (bandeira vermelha).');
    } else {
      toast('⚠ Todos os DPS já atuaram! Clique no DPS para substituir o cartucho.');
    }
    atualizarTudo();
  }

  // ---- Eventos de Clique no Canvas SVG ----
  var houveArrasto = false;
  svgEl.addEventListener('click', function (ev) {
    if (uiState.tool === 'pan' || houveArrasto) { houveArrasto = false; return; }
    // Se o Multímetro estiver ativo e clicar em um borne, encaixa a próxima ponta ali
    if (uiState.measureTool === 'multimeter') {
      var borneEl = ev.target.closest('[data-borne-id]');
      if (borneEl) {
        var bId = borneEl.getAttribute('data-borne-id');
        if (uiState.multi.nextClickProbe === 'red') {
          uiState.multi.redBorneId = bId;
          uiState.multi.nextClickProbe = 'black';
        } else {
          uiState.multi.blackBorneId = bId;
          uiState.multi.nextClickProbe = 'red';
        }
        atualizarTudo();
        return;
      }
    }
    // Se o Alicate Amperímetro estiver ativo e solto, clicar prende no fio detectado
    if (uiState.measureTool === 'clamp' && !uiState.clamp.lockedWireId && uiState.clamp.hoverWireId) {
      uiState.clamp.lockedWireId = uiState.clamp.hoverWireId;
      uiState.clamp.lockOffsetPt = true;
      toast('Alicate preso ao condutor! Agora você pode ligar/desligar disjuntores para ver a corrente mudar.');
      atualizarTudo();
      return;
    }
    var comp = ev.target.closest('.svg-comp');
    if (!comp) {
      uiState.selectedId = null;
      atualizarTudo();
      return;
    }
    var type = comp.getAttribute('data-item-type');
    var id = comp.getAttribute('data-item-id');
    if (uiState.selectedId === id) {
      alternarItem(type, id);
    } else {
      uiState.selectedId = id;
      atualizarTudo();
      toast('Selecionado: ' + id + ' (clique novamente para ligar/desligar)');
    }
  });

  // ---- Arrastar Estruturas (QDG / Passagem / Padrão) + Disjuntores no Trilho DIN com IMÃ + Instrumentos + Pan & Zoom ----
  var draggingPan = false, startX = 0, startY = 0;
  var dragStruct = null, dragOrigX = 0, dragOrigY = 0, dragMouseX = 0, dragMouseY = 0;
  var dragDin = null, dragDinType = null, dragDinOrigX = 0, dragDinMouseX = 0, dragDinUndoSaved = false;
  var dragProbe = null; // 'red' | 'black'
  var dragMeter = null, dragMeterOffX = 0, dragMeterOffY = 0; // 'multi' | 'clamp'
  var viewport = document.getElementById('canvasViewport');

  function clientToSvg(clientX, clientY) {
    if (svgEl && svgEl.getScreenCTM) {
      var ctm = svgEl.getScreenCTM();
      if (ctm) {
        var pt = svgEl.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        var res = pt.matrixTransform(ctm.inverse());
        return { x: res.x, y: res.y };
      }
    }
    var rect = svgEl.getBoundingClientRect();
    var vb = (svgEl.getAttribute('viewBox') || '0 0 1120 760').split(/\s+/).map(Number);
    return {
      x: vb[0] + ((clientX - rect.left) / Math.max(1, rect.width)) * vb[2],
      y: vb[1] + ((clientY - rect.top) / Math.max(1, rect.height)) * vb[3]
    };
  }

  function larguraModuloDin(type, item) {
    if (type === 'protecao') return item.polos === 2 ? 48 : 28;
    var cCount = Math.max(1, projeto.circuitos.length);
    var slotW = Math.min(34, Math.floor((264 - 56) / cCount) - 3);
    return item.In >= 32 ? Math.min(46, slotW + 12) : slotW;
  }

  /**
   * Imã magnético no trilho DIN: quando o disjuntor se aproxima (< 14 px)
   * de outro disjuntor do mesmo trilho, cola perfeitamente lado a lado (gap 2 px)
   * e exibe uma linha-guia magnética na junção.
   */
  function aplicarImaDin(type, item, xDesejado) {
    var qW = 264, GAP = 2, RAIO_IMA = 14;
    var myW = larguraModuloDin(type, item);
    var minX = 16, maxX = qW - 16 - myW;
    var x = Math.max(minX, Math.min(maxX, xDesejado));
    var lista = type === 'protecao' ? projeto.protecoes : projeto.circuitos;
    var melhorDist = RAIO_IMA + 1;
    var xSnap = x;
    var seamX = null;

    // Imã nas bordas esquerda/direita do trilho
    if (Math.abs(x - 22) <= 10) { xSnap = 22; melhorDist = Math.abs(x - 22); seamX = 22; }
    if (Math.abs(x - (qW - 22 - myW)) <= 10 && Math.abs(x - (qW - 22 - myW)) < melhorDist) {
      xSnap = qW - 22 - myW; melhorDist = Math.abs(x - xSnap); seamX = qW - 22;
    }

    // Imã nas laterais de cada disjuntor vizinho no mesmo trilho
    lista.forEach(function (outro) {
      if (outro.id === item.id || typeof outro.xRel !== 'number') return;
      var ow = larguraModuloDin(type, outro);
      // Colar à DIREITA do vizinho
      var alvoDir = outro.xRel + ow + GAP;
      var dDir = Math.abs(x - alvoDir);
      if (dDir < melhorDist && alvoDir <= maxX) {
        melhorDist = dDir; xSnap = alvoDir; seamX = outro.xRel + ow + GAP / 2;
      }
      // Colar à ESQUERDA do vizinho
      var alvoEsq = outro.xRel - GAP - myW;
      var dEsq = Math.abs(x - alvoEsq);
      if (dEsq < melhorDist && alvoEsq >= minX) {
        melhorDist = dEsq; xSnap = alvoEsq; seamX = outro.xRel - GAP / 2;
      }
    });

    uiState.snapGuide = seamX != null ? { rail: type === 'protecao' ? 'top' : 'bot', x: seamX } : null;
    return Math.round(xSnap);
  }

  function screenToSvgScale() {
    var rect = svgEl.getBoundingClientRect();
    var vb = (svgEl.getAttribute('viewBox') || '0 0 1120 760').split(/\s+/).map(Number);
    return { sx: vb[2] / Math.max(1, rect.width), sy: vb[3] / Math.max(1, rect.height) };
  }

  viewport.addEventListener('mousedown', function (ev) {
    if (ev.button === 0) {
      // 0A) Arrastar ponta de prova do Multímetro (livremente para onde quiser!)
      var alvoProbe = ev.target.closest('[data-drag-probe]');
      if (alvoProbe) {
        dragProbe = alvoProbe.getAttribute('data-drag-probe');
        houveArrasto = true;
        return;
      }
      // 0B) Arrastar corpo do Multímetro ou do Alicate Amperímetro
      var alvoMeter = ev.target.closest('[data-drag-meter]');
      if (alvoMeter) {
        dragMeter = alvoMeter.getAttribute('data-drag-meter');
        var ptM = clientToSvg(ev.clientX, ev.clientY);
        if (dragMeter === 'multi') {
          dragMeterOffX = ptM.x - uiState.multi.x;
          dragMeterOffY = ptM.y - uiState.multi.y;
        } else if (dragMeter === 'clamp') {
          uiState.clamp.lockedWireId = null;
          uiState.clamp.lockOffsetPt = false;
          dragMeterOffX = ptM.x - uiState.clamp.x;
          dragMeterOffY = ptM.y - uiState.clamp.y;
        }
        houveArrasto = true;
        return;
      }
    }
    // 1) Arrastar Disjuntor / DPS / IDR horizontalmente no Trilho DIN (com imã!)
    var alvoDin = (uiState.tool === 'select' && ev.button === 0) ? ev.target.closest('[data-drag-din-id]') : null;
    if (alvoDin) {
      var dType = alvoDin.getAttribute('data-drag-din-type');
      var dId = alvoDin.getAttribute('data-drag-din-id');
      var arr = dType === 'protecao' ? projeto.protecoes : projeto.circuitos;
      var item = arr.find(function (x) { return x.id === dId; });
      if (item) {
        dragDin = item;
        dragDinType = dType;
        dragDinOrigX = typeof item.xRel === 'number' ? item.xRel : 22;
        dragDinMouseX = ev.clientX;
        dragDinUndoSaved = false;
        houveArrasto = false;
        return;
      }
    }
    // 2) Arrastar a carcaça do QDG, Caixa de Passagem ou Padrão
    var alvoStruct = (uiState.tool === 'select' && ev.button === 0) ? ev.target.closest('[data-drag-struct]') : null;
    if (alvoStruct && !ev.target.closest('[data-item-type="protecao"], [data-item-type="circuito"]')) {
      var key = alvoStruct.getAttribute('data-drag-struct');
      var st = projeto.estruturas[key];
      if (st) {
        salvarUndo();
        dragStruct = st;
        dragOrigX = st.x; dragOrigY = st.y;
        dragMouseX = ev.clientX; dragMouseY = ev.clientY;
        houveArrasto = false;
        return;
      }
    }
    if (uiState.tool !== 'pan' && ev.button !== 1) return;
    draggingPan = true; startX = ev.clientX - uiState.panX; startY = ev.clientY - uiState.panY;
  });

  window.addEventListener('mousemove', function (ev) {
    // 0A) Arrastando ponta de prova do Multímetro
    if (dragProbe) {
      var ptP = clientToSvg(ev.clientX, ev.clientY);
      var bData = (window.QDG_MEASURE_DATA && window.QDG_MEASURE_DATA.bornes) || [];
      var hitB = window.QDGInstruments ? window.QDGInstruments.encontrarBorneProximo(bData, ptP.x, ptP.y, 16) : null;
      if (dragProbe === 'red') {
        uiState.multi.redX = hitB ? hitB.x : Math.round(ptP.x);
        uiState.multi.redY = hitB ? hitB.y : Math.round(ptP.y);
        uiState.multi.redBorneId = hitB ? hitB.id : null;
      } else {
        uiState.multi.blackX = hitB ? hitB.x : Math.round(ptP.x);
        uiState.multi.blackY = hitB ? hitB.y : Math.round(ptP.y);
        uiState.multi.blackBorneId = hitB ? hitB.id : null;
      }
      atualizarTudo();
      return;
    }
    // 0B) Arrastando corpo do Multímetro ou do Alicate
    if (dragMeter) {
      var ptDm = clientToSvg(ev.clientX, ev.clientY);
      if (dragMeter === 'multi') {
        uiState.multi.x = Math.round(ptDm.x - dragMeterOffX);
        uiState.multi.y = Math.round(ptDm.y - dragMeterOffY);
      } else if (dragMeter === 'clamp') {
        var cx = ptDm.x - dragMeterOffX, cy = ptDm.y - dragMeterOffY;
        var fDataD = (window.QDG_MEASURE_DATA && window.QDG_MEASURE_DATA.fios) || [];
        var hitFD = window.QDGInstruments ? window.QDGInstruments.encontrarFioProximo(fDataD, cx, cy, 22) : null;
        uiState.clamp.x = hitFD ? Math.round(hitFD.x) : Math.round(cx);
        uiState.clamp.y = hitFD ? Math.round(hitFD.y) : Math.round(cy);
        uiState.clamp.hoverWireId = hitFD ? hitFD.wire.id : null;
      }
      atualizarTudo();
      return;
    }
    // 0C) Alicate Amperímetro solto acompanha o cursor abrindo/fechando a garra sobre os fios
    if (uiState.measureTool === 'clamp' && !uiState.clamp.lockedWireId && !draggingPan && !dragDin && !dragStruct) {
      var rectC = svgEl.getBoundingClientRect();
      if (ev.clientX >= rectC.left && ev.clientX <= rectC.right && ev.clientY >= rectC.top && ev.clientY <= rectC.bottom) {
        var ptC = clientToSvg(ev.clientX, ev.clientY);
        var fData = (window.QDG_MEASURE_DATA && window.QDG_MEASURE_DATA.fios) || [];
        var hitF = window.QDGInstruments ? window.QDGInstruments.encontrarFioProximo(fData, ptC.x, ptC.y, 22) : null;
        uiState.clamp.x = hitF ? Math.round(hitF.x) : Math.round(ptC.x);
        uiState.clamp.y = hitF ? Math.round(hitF.y) : Math.round(ptC.y);
        uiState.clamp.hoverWireId = hitF ? hitF.wire.id : null;
        atualizarTudo();
        return;
      }
    }
    if (dragDin) {
      var dxDin = ev.clientX - dragDinMouseX;
      if (Math.abs(dxDin) > 4) {
        if (!dragDinUndoSaved) { salvarUndo(); dragDinUndoSaved = true; }
        houveArrasto = true;
        var scD = screenToSvgScale();
        var xBruto = dragDinOrigX + dxDin * scD.sx;
        dragDin.xRel = aplicarImaDin(dragDinType, dragDin, xBruto);
        atualizarTudo();
      }
      return;
    }
    if (dragStruct) {
      var dxPx = ev.clientX - dragMouseX;
      var dyPx = ev.clientY - dragMouseY;
      if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) houveArrasto = true;
      var sc = screenToSvgScale();
      dragStruct.x = Math.max(24, Math.min(820, Math.round(dragOrigX + dxPx * sc.sx)));
      dragStruct.y = Math.max(24, Math.min(410, Math.round(dragOrigY + dyPx * sc.sy)));
      atualizarTudo();
      return;
    }
    if (!draggingPan) return;
    uiState.panX = ev.clientX - startX;
    uiState.panY = ev.clientY - startY;
    atualizarTudo();
  });

  window.addEventListener('mouseup', function () {
    var tinhaSnap = !!uiState.snapGuide;
    draggingPan = false;
    dragStruct = null;
    dragDin = null;
    dragDinType = null;
    dragProbe = null;
    if (dragMeter === 'clamp' && uiState.clamp.hoverWireId) {
      uiState.clamp.lockedWireId = uiState.clamp.hoverWireId;
      uiState.clamp.lockOffsetPt = true;
    }
    dragMeter = null;
    uiState.snapGuide = null;
    if (tinhaSnap) atualizarTudo();
  });

  // Zoom suave vetorial (até 400%) centrado exatamente na direção do ponteiro do mouse!
  viewport.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    var zAntes = uiState.zoom || 1;
    var fator = ev.deltaY < 0 ? 1.18 : (1 / 1.18);
    var zDepois = Math.max(0.5, Math.min(4.0, +(zAntes * fator).toFixed(3)));
    if (Math.abs(zDepois - zAntes) < 0.001) return;

    var ehPranchaSo = uiState.viewMode === 'unifilar' || uiState.viewMode === 'multifilar';
    var baseW = ehPranchaSo ? 960 : (uiState.viewMode === 'ambos' ? 1960 : 1120);
    var baseH = uiState.viewMode === 'multifilar' ? 680 : 760;

    var vb1 = (svgEl.getAttribute('viewBox') || ('0 0 ' + baseW + ' ' + baseH)).split(/\s+/).map(Number);
    var foco = clientToSvg(ev.clientX, ev.clientY);
    var rx = (foco.x - vb1[0]) / Math.max(1, vb1[2]);
    var ry = (foco.y - vb1[1]) / Math.max(1, vb1[3]);

    var vbW2 = baseW / zDepois;
    var vbH2 = baseH / zDepois;
    var vbX2 = foco.x - rx * vbW2;
    var vbY2 = foco.y - ry * vbH2;

    uiState.zoom = zDepois;
    uiState.panX = ((baseW - vbW2) / 2 - vbX2) * zDepois;
    uiState.panY = ((baseH - vbH2) / 2 - vbY2) * zDepois;
    atualizarTudo();
  }, { passive: false });

  // ---- Ligações dos Botões da Toolbar / Sidebars ----
  document.querySelectorAll('.view-btn[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.view-btn[data-view]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      uiState.viewMode = btn.getAttribute('data-view');
      uiState.zoom = 1; uiState.panX = 0; uiState.panY = 0;
      atualizarTudo();
    });
  });

  // Exportar PNG (2x HD), SVG vetorial e Imprimir Prancha
  function obterSvgParaExportar() {
    var sim = window.QDGSim.calcularSimulacao(projeto);
    if ((uiState.viewMode === 'unifilar' || uiState.viewMode === 'multifilar') && window.PranchaQDCPro && window.QDGRenderer) {
      var dados = window.QDGRenderer.converterProjetoParaPrancha(projeto, sim);
      var str = uiState.viewMode === 'multifilar'
        ? window.PranchaQDCPro.gerarSvgMultifilarPro(dados, null)
        : window.PranchaQDCPro.gerarSvgUnifilarPro(dados, null);
      return new DOMParser().parseFromString(str, 'image/svg+xml').documentElement;
    }
    return svgEl;
  }
  var btnExpPng = document.getElementById('btnExportPng');
  if (btnExpPng) btnExpPng.onclick = function () {
    if (window.PranchaQDCPro) {
      window.PranchaQDCPro.exportarPng(obterSvgParaExportar(), 'qdg-' + uiState.viewMode);
      toast('🖼 Prancha exportada em PNG (2× HD)!');
    }
  };
  var btnExpSvg = document.getElementById('btnExportSvg');
  if (btnExpSvg) btnExpSvg.onclick = function () {
    if (window.PranchaQDCPro) {
      window.PranchaQDCPro.exportarSvg(obterSvgParaExportar(), 'qdg-' + uiState.viewMode);
      toast('⬇ Prancha vetorial exportada em SVG!');
    }
  };
  var btnPrintP = document.getElementById('btnPrintPrancha');
  if (btnPrintP) btnPrintP.onclick = function () {
    if (window.PranchaQDCPro) {
      window.PranchaQDCPro.imprimirPranchaSvg(obterSvgParaExportar(), 'QDG Studio — ' + uiState.viewMode.toUpperCase());
    }
  };

  // Termografia ao Vivo (NBR 5410)
  var btnTermo = document.getElementById('railBtnTermo');
  if (btnTermo) {
    btnTermo.onclick = function () {
      uiState.termografia = !uiState.termografia;
      btnTermo.classList.toggle('active', uiState.termografia);
      toast(uiState.termografia ? '🌡 Termografia NBR 5410 ATIVA nos condutores do QDG!' : 'Termografia desligada.');
      atualizarTudo();
    };
  }

  // Alternância de Workspace: Quadro ↔ Demanda / Projeto (NBR 5410)
  var mainWs = document.querySelector('main.workspace');
  var demWs = document.getElementById('demandaWorkspace');
  function abrirWorkspace(ws) {
    document.querySelectorAll('.mode-pills .pill').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-workspace') === ws);
    });
    if (ws === 'planta' && demWs && mainWs) {
      mainWs.style.display = 'none';
      demWs.style.display = 'block';
      if (window.QDGDemandaWorkspace) {
        window.QDGDemandaWorkspace.render(demWs, function (resDem) {
          salvarUndo();
          var gPr = projeto.protecoes.find(function (x) { return x.id === projeto.quadro.djGeralId; });
          if (gPr && resDem.disjuntorGeral) gPr.In = resDem.disjuntorGeral;
          projeto.circuitos = (resDem.circuitos || []).map(function (c, i) {
            var fpC = 0.92;
            return {
              id: 'C' + (c.num < 10 ? '0' : '') + c.num,
              nome: c.nome,
              fase: (i % 2 === 0) ? 'F1' : 'F2',
              In: c.disj || 16,
              curva: c.curva || 'C',
              caboMm2: c.cabo || 2.5,
              potenciaW: Math.round((c.va || 400) * fpC),
              fp: fpC,
              ligado: true,
              desarmado: false,
              drProtegido: c.idr !== false,
              preco: (c.disj >= 32) ? 34.90 : 16.50
            };
          });
          abrirWorkspace('quadro');
          toast('⚡ ' + projeto.circuitos.length + ' circuitos da Demanda NBR 5410 aplicados no QDG 2D, Unifilar e Multifilar!');
          atualizarTudo();
        });
      }
    } else if (mainWs && demWs) {
      demWs.style.display = 'none';
      mainWs.style.display = 'flex';
      if (ws === 'solar') toast('☀ Módulo Solar: em breve para estudo fotovoltaico.');
    }
  }
  document.querySelectorAll('.mode-pills .pill').forEach(function (p) {
    p.addEventListener('click', function () { abrirWorkspace(p.getAttribute('data-workspace')); });
  });

  document.querySelectorAll('.rail-btn[data-tool]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.rail-btn[data-tool]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      uiState.tool = btn.getAttribute('data-tool');
      viewport.classList.toggle('panning', uiState.tool === 'pan');
      atualizarTudo();
    });
  });

  document.querySelectorAll('.rail-btn[data-measure]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      selecionarInstrumento(btn.getAttribute('data-measure'));
    });
  });

  document.getElementById('btnZoomIn').onclick = function () { uiState.zoom = Math.min(4.0, +(uiState.zoom + 0.25).toFixed(2)); atualizarTudo(); };
  document.getElementById('btnZoomOut').onclick = function () { uiState.zoom = Math.max(0.5, +(uiState.zoom - 0.25).toFixed(2)); atualizarTudo(); };
  document.getElementById('btnZoomReset').onclick = document.getElementById('btnFitView').onclick = function () {
    uiState.zoom = 1; uiState.panX = 0; uiState.panY = 0; atualizarTudo();
  };

  document.getElementById('btnToggleLeft').onclick = function () {
    var s = document.getElementById('sidebarLeft');
    s.classList.toggle('collapsed');
    this.textContent = s.classList.contains('collapsed') ? '▶' : '◀';
  };
  document.getElementById('btnToggleRight').onclick = function () {
    var s = document.getElementById('sidebarRight');
    s.classList.toggle('collapsed');
    this.textContent = s.classList.contains('collapsed') ? '◀' : '▶';
  };

  function toggleEnergia() {
    salvarUndo();
    projeto.quadro.energizado = !projeto.quadro.energizado;
    toast(projeto.quadro.energizado ? '⚡ Quadro ENERGIZADO (220 V).' : '⏻ Quadro DESLIGADO.');
    atualizarTudo();
  }
  document.getElementById('btnToggleEnergia').onclick = toggleEnergia;
  document.getElementById('qaToggleEner').onclick = toggleEnergia;
  document.getElementById('simStatusPill').onclick = toggleEnergia;

  document.getElementById('btnDesfazer').onclick = desfazer;
  document.getElementById('qaAddCircuit').onclick = function () { adicionarCircuito(); };
  document.getElementById('btnAddBreakerQuick').onclick = function () { adicionarCircuito(); };
  document.getElementById('qaSurto').onclick = aplicarSurto;
  document.getElementById('railBtnSurge').onclick = aplicarSurto;

  document.getElementById('btnVerificacao').onclick = document.getElementById('railBtnVerify').onclick = function () {
    window.QDGPanels.mostrarVerificacao(projeto, window.QDGSim.calcularSimulacao(projeto));
  };
  document.getElementById('btnOrcamentoTop').onclick = document.getElementById('qaOrcamento').onclick = document.getElementById('railBtnBudget').onclick = function () {
    window.QDGPanels.mostrarOrcamento(projeto);
  };

  document.getElementById('btnBannerRestore').onclick = document.getElementById('btnResetModel').onclick = function () {
    salvarUndo();
    projeto = window.QDGModel.criarModeloCasaBasica();
    uiState.selectedId = null;
    toast('Modelo "Casa básica" restaurado ao original.');
    atualizarTudo();
  };
  document.getElementById('btnUseAsProject').onclick = function () {
    document.getElementById('modelBanner').style.display = 'none';
    toast('Modelo convertido em projeto local ativo!');
  };
  document.getElementById('btnExportJson').onclick = function () {
    var json = JSON.stringify(projeto, null, 2);
    window.QDGPanels.abrirModal('Modelo JSON — ' + projeto.slug, '<pre style="background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;overflow:auto;font-size:11px">' + json.replace(/</g, '&lt;') + '</pre>');
  };
  document.getElementById('btnHelp').onclick = document.getElementById('btnAprender').onclick = function () {
    window.QDGPanels.abrirModal('Estudo REA — QDG Studio (Casa básica)',
      '<p>Protótipo modular criado para estudo de arquitetura front-end de editores elétricos.</p>' +
      '<ul style="margin:8px 0 0 18px">' +
        '<li><strong>Clique 1×</strong> em qualquer disjuntor/circuito para abrir o Inspetor de Propriedades.</li>' +
        '<li><strong>Clique 2×</strong> (ou no botão do Inspetor) para ligar/desligar o disjuntor ao vivo.</li>' +
        '<li>Alterne entre <strong>2D</strong>, <strong>Unifilar</strong> e <strong>Ambos</strong> na barra superior.</li>' +
        '<li>Use <strong>Aplicar surto</strong> para testar a atuação do DPS e <strong>Verificação</strong> para checar a NBR 5410.</li>' +
      '</ul>');
  };
  document.getElementById('btnCloseSel').onclick = function () { uiState.selectedId = null; atualizarTudo(); };
  document.getElementById('btnCloseModal').onclick = function () { document.getElementById('modalBackdrop').style.display = 'none'; };
  document.getElementById('modalBackdrop').onclick = function (e) { if (e.target === this) this.style.display = 'none'; };

  // Biblioteca de Componentes (busca + filtro)
  function refreshLib() {
    window.QDGPanels.renderLibrary(libGrid, libSearch.value, libCategory.value, adicionarCircuito);
  }
  libSearch.addEventListener('input', refreshLib);
  libCategory.addEventListener('change', refreshLib);

  /** Alterna o quadro 2D entre Monofásico (1P Geral + 1 DPS + F1) e Bifásico (2P Geral + 2 DPS + F1/F2). */
  function aplicarSistemaEletrico(modo, silencioso) {
    var ehBi = (modo === 'bi');
    projeto.quadro.sistema = ehBi ? '2F + N + T' : '1F + N + T';
    var selEl = document.getElementById('selSistemaQdg');
    if (selEl) selEl.value = ehBi ? 'bi' : 'mono';

    // Ajusta Disjuntor Geral (1P no Monofásico, 2P no Bifásico)
    var gPr = projeto.protecoes.find(function (p) { return p.id === projeto.quadro.djGeralId; });
    if (gPr) {
      gPr.polos = ehBi ? 2 : 1;
      gPr.nome = 'Disjuntor Geral ' + (gPr.In || 40) + 'A ' + (ehBi ? '2P' : '1P');
    }

    // Ajusta quantidade de DPS (1 DPS no Monofásico, 2 DPS no Bifásico) e reorganiza posições X no trilho superior
    var dpsExistentes = projeto.protecoes.filter(function (p) { return p.tipo === 'dps'; });
    var drExistente = projeto.protecoes.find(function (p) { return p.tipo === 'dr'; });
    var novaLista = [];
    if (gPr) novaLista.push(gPr);
    if (ehBi) {
      novaLista.push(dpsExistentes[0] || { id: 'dps1', nome: 'DPS L1', tipo: 'dps', polos: 1, ok: true, preco: 54 });
      novaLista.push(dpsExistentes[1] || { id: 'dps2', nome: 'DPS L2', tipo: 'dps', polos: 1, ok: true, preco: 54 });
    } else {
      var d1 = dpsExistentes[0] || { id: 'dps1', nome: 'DPS F1', tipo: 'dps', polos: 1, ok: true, preco: 54 };
      d1.nome = 'DPS F1';
      novaLista.push(d1);
    }
    if (drExistente) novaLista.push(drExistente);
    // Limpa xRel para realinhar ordenadamente no trilho superior
    novaLista.forEach(function (p) { delete p.xRel; });
    projeto.protecoes = novaLista;

    // Ajusta fases dos circuitos (tudo F1 no Monofásico; alternado F1/F2 no Bifásico)
    projeto.circuitos.forEach(function (c, i) {
      c.fase = ehBi ? (i % 2 === 0 ? 'F1' : 'F2') : 'F1';
    });

    if (!silencioso) {
      toast(ehBi ? '⚡ Sistema alterado para BIFÁSICO (2F+N+T • Geral 2P + 2 DPS).' : '⚡ Sistema alterado para MONOFÁSICO (F+N+T • Geral 1P + 1 DPS).');
      atualizarTudo();
    }
  }

  /** Fase 6.4.2: Altera o tamanho físico do quadro (12, 16, 24 ou 36 módulos DIN) sem apagar circuitos. */
  function aplicarTamanhoQuadro(capMod, silencioso, notificarPai) {
    if (!window.QDGModel || typeof window.QDGModel.obterConfigQuadro !== 'function') return;
    var cfg = window.QDGModel.obterConfigQuadro(capMod);
    projeto.quadro.capacidadeModulos = cfg.capacidadeModulos;
    projeto.quadro.trilhos = cfg.trilhos;
    projeto.quadro.modulosPorTrilho = cfg.modulosPorTrilho;
    projeto.quadro.modelo = cfg.modelo;
    var selT = document.getElementById('selTamQuadro');
    if (selT) selT.value = String(cfg.capacidadeModulos);
    // Realinha posições horizontais para o novo trilho sem apagar nenhum circuito
    projeto.protecoes.forEach(function (p) { delete p.xRel; });
    projeto.circuitos.forEach(function (c) { delete c.xRel; delete c.railAtual; });
    if (notificarPai && window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'QDG_TAMANHO_QUADRO', capacidadeModulos: cfg.capacidadeModulos }, '*');
      } catch (_) {}
    }
    if (!silencioso) {
      var capNow = window.QDGModel.calcularCapacidadeModulos(projeto);
      if (capNow.lotado) {
        toast('⚠️ Quadro alterado para ' + cfg.capacidadeModulos + ' módulos: faltam ' + capNow.faltamModulos + ' módulo(s). Nenhum circuito foi apagado.');
      } else {
        toast('⊞ Quadro alterado para ' + cfg.capacidadeModulos + ' módulos DIN (' + capNow.usadosTotal + ' usados).');
      }
      atualizarTudo();
    }
  }

  var selTamQuadroEl = document.getElementById('selTamQuadro');
  if (selTamQuadroEl) {
    selTamQuadroEl.addEventListener('change', function () {
      salvarUndo();
      aplicarTamanhoQuadro(Number(this.value) || 16, false, true);
    });
  }

  var selSistema = document.getElementById('selSistemaQdg');
  if (selSistema) {
    selSistema.addEventListener('change', function () {
      salvarUndo();
      aplicarSistemaEletrico(this.value, false);
    });
  }

  // Inicialização
  refreshLib();
  atualizarTudo();

  // Modo embarcado (?embed=1 dentro da Seção 7 do Projeto/Demanda NBR 5410)
  var ehEmbed = new URLSearchParams(window.location.search).get('embed') === '1';
  if (ehEmbed) {
    document.body.classList.add('embed-mode');
  }

  var syncPaiTimer = null;
  var recebendoDoPai = false;
  function notificarPai2D() {
    if (!ehEmbed || recebendoDoPai || !window.parent || window.parent === window) return;
    clearTimeout(syncPaiTimer);
    syncPaiTimer = setTimeout(function () {
      try {
        var sim = window.QDGSim.calcularSimulacao(projeto);
        var dadosPrancha = window.QDGRenderer && window.QDGRenderer.converterProjetoParaPrancha
          ? window.QDGRenderer.converterProjetoParaPrancha(projeto, sim)
          : null;
        var svg2dStr = '';
        if (uiState.viewMode === '2d' && svgEl) {
          svg2dStr = new XMLSerializer().serializeToString(svgEl);
        }
        window.parent.postMessage({
          type: 'QDG_2D_SNAPSHOT',
          dadosPrancha: dadosPrancha,
          svg2d: svg2dStr
        }, '*');
      } catch (_) {}
    }, 180);
  }

  // Recebe os circuitos calculados pelo Levantamento de Cargas NBR 5410 via postMessage
  window.addEventListener('message', function (ev) {
    var msg = ev && ev.data;
    if (!msg || msg.type !== 'QDG_APLICAR_DEMANDA' || !msg.dados) return;
    recebendoDoPai = true;
    var resDem = msg.dados;
    var inGeral = Number(resDem.disjGeral || resDem.disjuntorGeral) || 40;
    var inPadrao = Number(resDem.enel && resDem.enel.disjEnel) || inGeral;
    var inDr = Math.max(inGeral, parseInt(resDem.idr, 10) || inGeral);

    projeto.quadro.djPadraoIn = inPadrao;
    if (resDem.tensao) projeto.quadro.tensaoV = Number(resDem.tensao) || 220;
    var modoSist = (resDem.sistema === 'F+F') ? 'bi' : 'mono';
    aplicarSistemaEletrico(modoSist, true);
    if (resDem.quadroModulos !== undefined && resDem.quadroModulos !== null) {
      aplicarTamanhoQuadro(Number(resDem.quadroModulos) || 16, true, false);
    } else {
      aplicarTamanhoQuadro(16, true, false);
    }

    var gPr = projeto.protecoes.find(function (x) { return x.id === projeto.quadro.djGeralId; });
    if (gPr) gPr.In = inGeral;
    var drPr = projeto.protecoes.find(function (x) { return x.tipo === 'dr'; });
    if (drPr) drPr.In = inDr;
    var vDps = (projeto.quadro.tensaoV >= 200) ? 275 : 175;
    projeto.protecoes.forEach(function (p) {
      if (p.tipo === 'dps') p.vnom = vDps;
    });

    if (Array.isArray(resDem.circuitos)) {
      // Ordena SEM DR à esquerda e PÓS-DR à direita para os barramentos pente nunca se cruzarem
      var ordenados = resDem.circuitos.slice().sort(function (a, b) {
        var da = a && a.idr !== false ? 1 : 0;
        var db = b && b.idr !== false ? 1 : 0;
        if (da !== db) return da - db;
        return (a.num || 0) - (b.num || 0);
      });
      projeto.circuitos = ordenados.map(function (c, i) {
        var fpC = 0.92;
        return {
          id: 'C' + (c.num < 10 ? '0' : '') + c.num,
          nome: c.nome || ('Circuito ' + (i + 1)),
          fase: modoSist === 'bi' ? ((i % 2 === 0) ? 'F1' : 'F2') : 'F1',
          In: c.disj || 16,
          curva: c.curva || 'C',
          caboMm2: c.cabo || 2.5,
          potenciaW: Math.round((c.va || 0) * fpC),
          fp: fpC,
          ligado: true,
          desarmado: false,
          drProtegido: c.idr !== false,
          preco: (c.disj >= 32) ? 34.90 : 16.50
        };
      });
    }
    atualizarTudo();
    recebendoDoPai = false;
    // Envia snapshot inicial 2D para impressão unificada
    notificarPai2D();
  });

  // Avisa a página pai que o Estúdio 2D está pronto para receber os dados automáticos dos Módulos 1-3
  if (window.parent && window.parent !== window) {
    try {
      window.parent.postMessage({ type: 'QDG_IFRAME_PRONTO' }, '*');
    } catch (_) {}
  }
})();
