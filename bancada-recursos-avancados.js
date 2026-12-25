/* ============================================================================
   bancada-recursos-avancados.js — Camada Modular de Novas Tecnologias (Clautec)
   ----------------------------------------------------------------------------
   Fase 1: Zoom Vetorial em Alta Nitidez (100% a 400%) via viewBox + Pan suave
           centrado no cursor, com controles acessíveis por mouse e controle TV.
   Fase 2: Imã Magnético entre Disjuntores e Módulos (encosta lado a lado com
           alinhamento de trilho + linhas-guia azuis tracejadas).
   Fase 3: Pontas de Prova Livres com Cabos Flexíveis (Multímetro Visual SVG)
           sincronizadas em tempo real com bancada-motor.js e controle remoto.
   Fase 4: Alicate Amperímetro Visual com Garra Articulada (abre ao procurar
           fio e fecha automaticamente ao detectar/abraçar qualquer condutor).
   Fase 5: Eletrodutos Rígidos Elásticos (PVC Ø 20/25 mm) que crescem e
           diminuem dinamicamente ao arrastar Pontalete, Caixa Padrão, Haste
           e QDC — acompanhando o enquadramento sem quebrar conexões.
   Fase 6: Termografia ao Vivo (Câmera Térmica NBR 5410) — gradiente térmico
           nos fios e disjuntores conforme I / I_max da bitola (25°C → 70°C+).
   ============================================================================ */
(function (root) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var baseW = 800;
  var baseH = 620;
  var zoom = 1;       // 1.0 a 4.0 (100% a 400%)
  var panX = 0;       // deslocamento do viewBox em coordenadas SVG (0 .. baseW - vbW)
  var panY = 0;       // deslocamento do viewBox em coordenadas SVG (0 .. baseH - vbH)
  var MIN_ZOOM = 1.0;
  var MAX_ZOOM = 4.0;

  var panAtivo = false;
  var panStartClientX = 0;
  var panStartClientY = 0;
  var panOrigX = 0;
  var panOrigY = 0;
  var inicializado = false;
  var guiasIma = [];  // [{ x1, y1, x2, y2 }] linhas-guia ativas durante arrasto com imã

  // Estado da Fase 3: Pontas de Prova Livres (Multímetro)
  var ctxAtual = null;
  var dragPonta = null; // 'red' | 'black' | null
  var pontasPos = {
    redX: null, redY: null, redLivre: false,
    blackX: null, blackY: null, blackLivre: false
  };

  // Estado da Fase 4: Alicate Amperímetro com Garra Articulada
  var dragAlicate = false;
  var alicatePos = {
    x: null, y: null,
    hoverFioId: null,
    travadoNoPonto: false
  };

  // Estado da Fase 6: Termografia ao Vivo (NBR 5410)
  var termografiaAtiva = false;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function obterSvg() {
    return document.getElementById('mesa');
  }

  function atualizarBotoesZoom() {
    var lbl = document.getElementById('zoom-pct');
    var btnOut = document.getElementById('btn-zoom-out');
    var btnIn = document.getElementById('btn-zoom-in');
    var btnReset = document.getElementById('btn-zoom-reset');
    var wrap = document.getElementById('mesa-wrap');

    if (lbl) lbl.textContent = Math.round(zoom * 100) + '%';
    if (btnOut) btnOut.disabled = zoom <= MIN_ZOOM + 0.001;
    if (btnIn) btnIn.disabled = zoom >= MAX_ZOOM - 0.001;
    if (btnReset) btnReset.classList.toggle('ativo', zoom > 1.01);
    if (wrap) wrap.classList.toggle('com-zoom', zoom > 1.01);
  }

  function aplicarViewBox() {
    var svg = obterSvg();
    if (!svg) return;
    zoom = clamp(Number(zoom.toFixed(3)), MIN_ZOOM, MAX_ZOOM);
    var vbW = baseW / zoom;
    var vbH = baseH / zoom;
    if (zoom <= 1.001) {
      panX = 0;
      panY = 0;
    } else {
      panX = clamp(panX, 0, Math.max(0, baseW - vbW));
      panY = clamp(panY, 0, Math.max(0, baseH - vbH));
    }
    svg.setAttribute('viewBox',
      panX.toFixed(1) + ' ' + panY.toFixed(1) + ' ' + vbW.toFixed(1) + ' ' + vbH.toFixed(1)
    );
    svg.setAttribute('shape-rendering', 'geometricPrecision');
    atualizarBotoesZoom();
  }

  /**
   * Altera o zoom mantendo fixo o ponto (focoX, focoY) em coordenadas SVG.
   * Se focoX/focoY não forem passados, mantém o centro atual da visão.
   */
  function definirZoom(novoZoom, focoSvgX, focoSvgY) {
    var zAntes = zoom;
    var zDepois = clamp(Number(novoZoom.toFixed(3)), MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(zDepois - zAntes) < 0.001) return;

    var vbWAntes = baseW / zAntes;
    var vbHAntes = baseH / zAntes;
    var vbWDepois = baseW / zDepois;
    var vbHDepois = baseH / zDepois;

    var fx = typeof focoSvgX === 'number' ? focoSvgX : (panX + vbWAntes / 2);
    var fy = typeof focoSvgY === 'number' ? focoSvgY : (panY + vbHAntes / 2);

    // Proporção relativa do ponto focal dentro da janela atual
    var rx = (fx - panX) / Math.max(1, vbWAntes);
    var ry = (fy - panY) / Math.max(1, vbHAntes);

    zoom = zDepois;
    panX = fx - rx * vbWDepois;
    panY = fy - ry * vbHDepois;
    aplicarViewBox();
  }

  function resetarZoom() {
    zoom = 1;
    panX = 0;
    panY = 0;
    aplicarViewBox();
  }

  /** Chamado por bancada-ui.js sempre que a prática ou tela cheia muda VB_W/VB_H. */
  function definirBaseViewBox(w, h) {
    baseW = w || 800;
    baseH = h || 620;
    // Ao trocar de prática ou largura base, volta para enquadramento limpo 100%
    zoom = 1;
    panX = 0;
    panY = 0;
    aplicarViewBox();
  }

  function clientParaSvg(clientX, clientY) {
    var svg = obterSvg();
    if (!svg || !svg.getScreenCTM) return { x: baseW / 2, y: baseH / 2 };
    var ctm = svg.getScreenCTM();
    if (!ctm) return { x: baseW / 2, y: baseH / 2 };
    var pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    return pt.matrixTransform(ctm.inverse());
  }

  function iniciarEventos() {
    if (inicializado) return;
    inicializado = true;

    var wrap = document.getElementById('mesa-wrap');
    var svg = obterSvg();
    if (!wrap || !svg) return;

    // 1. Zoom suave com a roda do mouse centrado exatamente no cursor
    wrap.addEventListener('wheel', function (e) {
      e.preventDefault();
      var fator = e.deltaY < 0 ? 1.2 : (1 / 1.2);
      var p = clientParaSvg(e.clientX, e.clientY);
      definirZoom(zoom * fator, p.x, p.y);
    }, { passive: false });

    // 2. Pan (arrastar a câmera) quando zoom > 1:
    //    - botão do meio, OU Alt + clique, OU clique no fundo vazio (#fundo-mesa / #mesa)
    svg.addEventListener('pointerdown', function (e) {
      // 2A. Fase 3: Arrastar ponta de prova livre do Multímetro
      if (e.button === 0 && e.target && e.target.closest) {
        var alvoP = e.target.closest('[data-av-probe]');
        if (alvoP) {
          dragPonta = alvoP.getAttribute('data-av-probe');
          try { svg.setPointerCapture(e.pointerId); } catch (_) {}
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        // 2B. Fase 4: Arrastar Alicate Amperímetro (destrava do fio para medir outro)
        var alvoCl = e.target.closest('[data-av-clamp]');
        if (alvoCl && ctxAtual) {
          dragAlicate = true;
          alicatePos.travadoNoPonto = false;
          if (ctxAtual.sonda && ctxAtual.sonda.fioAmp && ctxAtual.definirFioAmp) {
            ctxAtual.definirFioAmp(null);
          }
          try { svg.setPointerCapture(e.pointerId); } catch (_) {}
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      }
      // 2C. Fase 4: Se o alicate está solto detectando um fio, clicar prende no fio!
      if (e.button === 0 && ctxAtual && ctxAtual.ferramenta === 'medir' && ctxAtual.mmModo === 'AMP' &&
          !(ctxAtual.sonda && ctxAtual.sonda.fioAmp) && alicatePos.hoverFioId) {
        alicatePos.travadoNoPonto = true;
        if (ctxAtual.definirFioAmp) ctxAtual.definirFioAmp(alicatePos.hoverFioId);
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      if (zoom <= 1.01) return;
      var noFundo = (e.target === svg || e.target.id === 'fundo-mesa');
      var querPan = (e.button === 1) || (e.button === 0 && (e.altKey || noFundo));
      if (!querPan) return;
      panAtivo = true;
      panStartClientX = e.clientX;
      panStartClientY = e.clientY;
      panOrigX = panX;
      panOrigY = panY;
      wrap.classList.add('panning');
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    svg.addEventListener('pointermove', function (e) {
      if (dragPonta && ctxAtual) {
        var pt = clientParaSvg(e.clientX, e.clientY);
        var px = clamp(pt.x, 8, baseW - 8);
        var py = clamp(pt.y, 8, baseH - 8);
        var bornes = ctxAtual.listarBornes ? ctxAtual.listarBornes() : [];
        var hit = encontrarBorneProximo(bornes, px, py, 20);
        if (dragPonta === 'red') {
          pontasPos.redX = hit ? hit.x : px;
          pontasPos.redY = hit ? hit.y : py;
          pontasPos.redLivre = !hit;
          if (ctxAtual.definirSonda) ctxAtual.definirSonda('red', hit ? hit.id : null);
        } else {
          pontasPos.blackX = hit ? hit.x : px;
          pontasPos.blackY = hit ? hit.y : py;
          pontasPos.blackLivre = !hit;
          if (ctxAtual.definirSonda) ctxAtual.definirSonda('black', hit ? hit.id : null);
        }
        renderPontasMultimetro(ctxAtual);
        return;
      }
      if (dragAlicate && ctxAtual) {
        atualizarHoverAlicate(e.clientX, e.clientY);
        return;
      }
      // Fase 4: Alicate solto acompanha o cursor abrindo/fechando a garra sobre os fios
      if (!panAtivo && !dragPonta && ctxAtual && ctxAtual.ferramenta === 'medir' && ctxAtual.mmModo === 'AMP' &&
          !(ctxAtual.sonda && (ctxAtual.sonda.fioAmp || ctxAtual.sonda.verm || ctxAtual.sonda.preta))) {
        atualizarHoverAlicate(e.clientX, e.clientY);
        return;
      }
      if (!panAtivo) return;
      var rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var vbW = baseW / zoom;
      var vbH = baseH / zoom;
      // Escala real considerando preserveAspectRatio="xMidYMid meet"
      var scale = Math.min(rect.width / vbW, rect.height / vbH);
      if (scale <= 0) return;
      var dxSvg = (e.clientX - panStartClientX) / scale;
      var dySvg = (e.clientY - panStartClientY) / scale;
      panX = panOrigX - dxSvg;
      panY = panOrigY - dySvg;
      aplicarViewBox();
    });

    function encerrarPan() {
      if (dragPonta) { dragPonta = null; }
      if (dragAlicate) {
        dragAlicate = false;
        if (alicatePos.hoverFioId && ctxAtual && ctxAtual.definirFioAmp) {
          alicatePos.travadoNoPonto = true;
          ctxAtual.definirFioAmp(alicatePos.hoverFioId);
        }
      }
      if (!panAtivo) return;
      panAtivo = false;
      wrap.classList.remove('panning');
    }
    svg.addEventListener('pointerup', encerrarPan);
    svg.addEventListener('pointercancel', encerrarPan);
    window.addEventListener('blur', encerrarPan);

    // 3. Botões flutuantes (+ / − / 100%)
    var btnIn = document.getElementById('btn-zoom-in');
    var btnOut = document.getElementById('btn-zoom-out');
    var btnReset = document.getElementById('btn-zoom-reset');
    if (btnIn) btnIn.addEventListener('click', function () { definirZoom(zoom + 0.35); });
    if (btnOut) btnOut.addEventListener('click', function () { definirZoom(zoom - 0.35); });
    if (btnReset) btnReset.addEventListener('click', resetarZoom);

    // 4. Atalhos de teclado discretos (+, -, 0) quando não está em input
    window.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      var ov = document.getElementById('overlay');
      if (ov && !ov.classList.contains('oculto')) return;
      if (e.key === '+' || e.key === '=') { definirZoom(zoom + 0.35); }
      else if (e.key === '-') { definirZoom(zoom - 0.35); }
      else if (e.key === '0' && zoom > 1.01) { resetarZoom(); }
    });

    aplicarViewBox();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarEventos);
  } else {
    iniciarEventos();
  }

  /* ==================== FASE 2: IMÃ MAGNÉTICO ENTRE MÓDULOS ==================== */
  function snapGrade(v) {
    return Math.round(v / 10) * 10;
  }

  function aplicarImaComponente(comp, rawX, rawY, lista, GEO, vbW, vbH, desativarIma) {
    guiasIma = [];
    if (!comp || !GEO || !GEO[comp.tipo]) return null;
    var g = GEO[comp.tipo];
    var myW = g.w || 60, myH = g.h || 80;
    var minX = 10, maxX = (vbW || baseW) - myW - 10;
    var minY = 10, maxY = (vbH || baseH) - myH - 10;

    if (desativarIma || !Array.isArray(lista) || lista.length < 2) {
      return {
        x: clamp(snapGrade(rawX), minX, maxX),
        y: clamp(snapGrade(rawY), minY, maxY),
        colou: false
      };
    }

    var GAP = 4;          // folga uniforme lado a lado entre disjuntores/módulos
    var RAIO_X = 16;      // distância de atração lateral
    var RAIO_Y = 14;      // distância de alinhamento no mesmo trilho horizontal

    var cx = clamp(rawX, minX, maxX);
    var cy = clamp(rawY, minY, maxY);

    var bestDx = RAIO_X + 1, snapX = null, guiaV = null;
    var bestDy = RAIO_Y + 1, snapY = null, guiaH = null;

    for (var i = 0; i < lista.length; i++) {
      var o = lista[i];
      if (!o || o.id === comp.id) continue;
      var go = GEO[o.tipo];
      if (!go) continue;
      var oW = go.w || 60, oH = go.h || 80;

      // Só atrai lateralmente se estiverem aproximadamente na mesma faixa vertical
      var mesmoTrilho = Math.abs((cy + myH / 2) - (o.y + oH / 2)) < Math.max(myH, oH) * 0.95;
      if (mesmoTrilho) {
        // 1) Colar à DIREITA do vizinho
        var alvoDir = o.x + oW + GAP;
        var dDir = Math.abs(cx - alvoDir);
        if (dDir < bestDx && alvoDir <= maxX) {
          bestDx = dDir;
          snapX = alvoDir;
          guiaV = {
            x1: o.x + oW + GAP / 2,
            y1: Math.min(cy, o.y) - 10,
            x2: o.x + oW + GAP / 2,
            y2: Math.max(cy + myH, o.y + oH) + 10
          };
        }
        // 2) Colar à ESQUERDA do vizinho
        var alvoEsq = o.x - GAP - myW;
        var dEsq = Math.abs(cx - alvoEsq);
        if (dEsq < bestDx && alvoEsq >= minX) {
          bestDx = dEsq;
          snapX = alvoEsq;
          guiaV = {
            x1: o.x - GAP / 2,
            y1: Math.min(cy, o.y) - 10,
            x2: o.x - GAP / 2,
            y2: Math.max(cy + myH, o.y + oH) + 10
          };
        }
      }

      // 3) Alinhamento horizontal no mesmo trilho (topo ou centro vertical)
      var pertoEmX = Math.abs((cx + myW / 2) - (o.x + oW / 2)) < Math.max(myW, oW) * 3.5;
      if (pertoEmX) {
        var dTopo = Math.abs(cy - o.y);
        if (dTopo < bestDy && o.y >= minY && o.y <= maxY) {
          bestDy = dTopo;
          snapY = o.y;
          guiaH = {
            x1: Math.min(cx, o.x) - 12,
            y1: o.y,
            x2: Math.max(cx + myW, o.x + oW) + 12,
            y2: o.y
          };
        }
        var alvoCentroY = Math.round(o.y + (oH - myH) / 2);
        var dCentro = Math.abs(cy - alvoCentroY);
        if (dCentro < bestDy && alvoCentroY >= minY && alvoCentroY <= maxY) {
          bestDy = dCentro;
          snapY = alvoCentroY;
          guiaH = {
            x1: Math.min(cx, o.x) - 12,
            y1: o.y + oH / 2,
            x2: Math.max(cx + myW, o.x + oW) + 12,
            y2: o.y + oH / 2
          };
        }
      }
    }

    if (guiaV) guiasIma.push(guiaV);
    if (guiaH) guiasIma.push(guiaH);

    var finalX = snapX !== null ? Math.round(snapX) : clamp(snapGrade(cx), minX, maxX);
    var finalY = snapY !== null ? Math.round(snapY) : clamp(snapGrade(cy), minY, maxY);
    return { x: finalX, y: finalY, colou: !!(guiaV || guiaH) };
  }

  function limparGuiaIma() {
    var tinha = guiasIma.length > 0;
    guiasIma = [];
    if (tinha) {
      var g = document.getElementById('avancado-guias-ima');
      if (g) g.innerHTML = '';
    }
    return tinha;
  }

  /* ==================== FASE 3: PONTAS DE PROVA LIVRES (MULTÍMETRO) ==================== */
  function svgEl(tag, attrs, txt) {
    var n = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
    }
    if (txt != null) n.textContent = String(txt);
    return n;
  }

  function encontrarBorneProximo(bornes, x, y, raio) {
    var lim = raio || 20;
    var best = null, bestD = lim;
    for (var i = 0; i < bornes.length; i++) {
      var b = bornes[i];
      var d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  function desenharPontaSvg(container, tipX, tipY, cor, probeId, conectada, jackX, jackY) {
    var isRed = probeId === 'red';
    var ang = isRed ? 32 : 48; // inclinadas suavemente vindo do lado direito (multímetro)
    var rad = ang * Math.PI / 180;
    // Base do cabo na extremidade traseira da ponteira (64 px da ponta)
    var tailX = tipX + Math.sin(rad) * 64;
    var tailY = tipY + Math.cos(rad) * 64;

    // Cabo flexível em curva Bézier cúbica conectando ao painel do multímetro à direita
    var sagY = Math.max(tailY, jackY) + 42;
    var cp1x = jackX - 55;
    var cp2x = tailX + 45;
    container.appendChild(svgEl('path', {
      d: 'M ' + jackX + ' ' + jackY + ' C ' + cp1x + ' ' + sagY + ', ' + cp2x + ' ' + sagY + ', ' + tailX.toFixed(1) + ' ' + tailY.toFixed(1),
      fill: 'none', stroke: isRed ? '#ef4444' : '#334155', 'stroke-width': 3.4,
      'stroke-linecap': 'round', opacity: 0.92, 'pointer-events': 'none'
    }));

    var g = svgEl('g', {
      transform: 'translate(' + tipX.toFixed(1) + ',' + tipY.toFixed(1) + ') rotate(' + (-ang) + ')',
      'data-av-probe': probeId,
      style: 'cursor: grab;'
    });
    // Área de pegada generosa invisível
    g.appendChild(svgEl('circle', { cx: 0, cy: 28, r: 24, fill: 'transparent' }));
    // Anel luminoso quando encostada em um borne
    if (conectada) {
      g.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 9, fill: 'none', stroke: isRed ? '#f87171' : '#e2e8f0', 'stroke-width': 2.5, opacity: 0.9 }));
    }
    // Agulha metálica
    g.appendChild(svgEl('path', { d: 'M 0 0 L -2.2 16 L 2.2 16 Z', fill: '#f1f5f9', stroke: '#475569', 'stroke-width': 0.9 }));
    // Guarda-dedos
    g.appendChild(svgEl('rect', { x: -7, y: 16, width: 14, height: 4.5, rx: 2, fill: cor, stroke: '#0f172a', 'stroke-width': 0.9 }));
    // Corpo isolado
    g.appendChild(svgEl('rect', { x: -4.2, y: 20.5, width: 8.4, height: 36, rx: 3, fill: cor, stroke: '#0f172a', 'stroke-width': 0.9 }));
    // Etiqueta discreta VΩ / COM no corpo
    g.appendChild(svgEl('text', { x: 0, y: 42, 'text-anchor': 'middle', fill: '#fff', 'font-size': 5.8, 'font-weight': 900, 'pointer-events': 'none' }, isRed ? 'VΩ' : 'COM'));
    // Alívio de cabo
    g.appendChild(svgEl('rect', { x: -2.6, y: 56.5, width: 5.2, height: 9, rx: 1.5, fill: '#0f172a' }));
    container.appendChild(g);
  }

  function renderPontasMultimetro(ctx) {
    if (!ctx || !ctx.svg) return;
    ctxAtual = ctx;
    var svg = ctx.svg;
    var layer = document.getElementById('avancado-pontas-multimetro');
    if (!layer) {
      layer = svgEl('g', { id: 'avancado-pontas-multimetro' });
      svg.appendChild(layer);
    }
    layer.innerHTML = '';

    var modoPonta = ctx.ferramenta === 'medir' && (ctx.mmModo === 'VAC' || ctx.mmModo === 'VDC' || ctx.mmModo === 'OHM' || ctx.mmModo === 'CONT');
    if (!modoPonta) {
      pontasPos.redLivre = false;
      pontasPos.blackLivre = false;
      return;
    }

    var w = ctx.VB_W || baseW;
    var h = ctx.VB_H || baseH;
    var bornes = ctx.listarBornes ? ctx.listarBornes() : [];
    var bRed = ctx.sonda && ctx.sonda.verm ? bornes.find(function (b) { return b.id === ctx.sonda.verm; }) : null;
    var bBlk = ctx.sonda && ctx.sonda.preta ? bornes.find(function (b) { return b.id === ctx.sonda.preta; }) : null;

    // Posição padrão estacionada no canto direito (próximo ao multímetro do painel)
    var parkRedX = w - 82, parkRedY = h - 148;
    var parkBlkX = w - 42, parkBlkY = h - 108;

    if (bRed) {
      pontasPos.redX = bRed.x; pontasPos.redY = bRed.y; pontasPos.redLivre = false;
    } else if (!pontasPos.redLivre || pontasPos.redX === null) {
      pontasPos.redX = parkRedX; pontasPos.redY = parkRedY;
    }

    if (bBlk) {
      pontasPos.blackX = bBlk.x; pontasPos.blackY = bBlk.y; pontasPos.blackLivre = false;
    } else if (!pontasPos.blackLivre || pontasPos.blackX === null) {
      pontasPos.blackX = parkBlkX; pontasPos.blackY = parkBlkY;
    }

    // Conectores virtuais saindo da borda direita da mesa (direção do painel do Multímetro)
    var jackRedX = w + 12, jackRedY = h - 78;
    var jackBlkX = w + 12, jackBlkY = h - 42;

    desenharPontaSvg(layer, pontasPos.redX, pontasPos.redY, '#dc2626', 'red', !!bRed, jackRedX, jackRedY);
    desenharPontaSvg(layer, pontasPos.blackX, pontasPos.blackY, '#1e293b', 'black', !!bBlk, jackBlkX, jackBlkY);
  }

  /* ==================== FASE 4: ALICATE AMPERÍMETRO ARTICULADO ==================== */
  function distPontoSegmento(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var len2 = dx * dx + dy * dy;
    var t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    var projX = x1 + t * dx, projY = y1 + t * dy;
    return { dist: Math.hypot(px - projX, py - projY), x: projX, y: projY };
  }

  function encontrarFioProximo(fios, x, y, raio) {
    var lim = raio || 24;
    var best = null, bestD = lim;
    for (var i = 0; i < fios.length; i++) {
      var w = fios[i];
      if (!w.pts || w.pts.length < 2) continue;
      for (var j = 0; j < w.pts.length - 1; j++) {
        var r = distPontoSegmento(x, y, w.pts[j][0], w.pts[j][1], w.pts[j + 1][0], w.pts[j + 1][1]);
        if (r.dist < bestD) { bestD = r.dist; best = { wire: w, x: r.x, y: r.y, dist: r.dist }; }
      }
    }
    return best;
  }

  function fmtCorrenteAlicate(val) {
    var v = Math.abs(val || 0);
    if (v >= 0.0005 && v < 1) return { t: (v * 1000).toFixed(0), u: 'mA' };
    if (v >= 1 && v < 10) return { t: v.toFixed(2), u: 'A~' };
    if (v >= 10) return { t: v.toFixed(1), u: 'A~' };
    return { t: '0.00', u: 'A~' };
  }

  function atualizarHoverAlicate(clientX, clientY) {
    if (!ctxAtual || !ctxAtual.listarFios) return;
    var pt = clientParaSvg(clientX, clientY);
    var cx = clamp(pt.x, 12, baseW - 12);
    var cy = clamp(pt.y, 12, baseH - 12);
    var fios = ctxAtual.listarFios();
    var hit = encontrarFioProximo(fios, cx, cy, 24);
    alicatePos.x = hit ? hit.x : cx;
    alicatePos.y = hit ? hit.y : cy;
    alicatePos.hoverFioId = hit ? hit.wire.id : null;
    renderAlicate(ctxAtual);
  }

  function renderAlicate(ctx) {
    if (!ctx || !ctx.svg) return;
    ctxAtual = ctx;
    var svg = ctx.svg;
    var layer = document.getElementById('avancado-alicate');
    if (!layer) {
      layer = svgEl('g', { id: 'avancado-alicate' });
      svg.appendChild(layer);
    }
    layer.innerHTML = '';

    var modoAmp = ctx.ferramenta === 'medir' && ctx.mmModo === 'AMP' && !(ctx.sonda && (ctx.sonda.verm || ctx.sonda.preta));
    if (!modoAmp) {
      alicatePos.hoverFioId = null;
      alicatePos.travadoNoPonto = false;
      return;
    }

    var w = ctx.VB_W || baseW;
    var h = ctx.VB_H || baseH;
    var fios = ctx.listarFios ? ctx.listarFios() : [];
    var lockedId = ctx.sonda ? ctx.sonda.fioAmp : null;
    var activeWire = null;

    if (lockedId) {
      activeWire = fios.find(function (f) { return f.id === lockedId; }) || null;
      if (activeWire) {
        if (alicatePos.travadoNoPonto && alicatePos.x !== null) {
          var proj = encontrarFioProximo([activeWire], alicatePos.x, alicatePos.y, 999);
          if (proj) { alicatePos.x = proj.x; alicatePos.y = proj.y; }
        } else if (activeWire.pts && activeWire.pts.length >= 2) {
          var mIdx = Math.floor(activeWire.pts.length / 2);
          var p1 = activeWire.pts[mIdx - 1], p2 = activeWire.pts[mIdx];
          alicatePos.x = (p1[0] + p2[0]) / 2;
          alicatePos.y = (p1[1] + p2[1]) / 2;
        }
      }
    } else if (alicatePos.hoverFioId) {
      activeWire = fios.find(function (f) { return f.id === alicatePos.hoverFioId; }) || null;
    }

    var cx = alicatePos.x !== null ? alicatePos.x : (w - 70);
    var cy = alicatePos.y !== null ? alicatePos.y : (h - 140);
    var fechado = !!activeWire;
    var corrente = activeWire ? (activeWire.correnteA || 0) : 0;
    var fAmp = fmtCorrenteAlicate(corrente);

    // 1. Destaque suave no fio detectado/abraçado
    if (activeWire && activeWire.pts && activeWire.pts.length >= 2) {
      var dStr = activeWire.pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      layer.appendChild(svgEl('path', {
        d: dStr, fill: 'none', stroke: '#f97316', 'stroke-width': 9, opacity: 0.42,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none'
      }));
    }

    // 2. Desenho do Alicate Amperímetro centrado em (cx, cy) = centro da garra
    var gC = svgEl('g', {
      transform: 'translate(' + (cx - 26).toFixed(1) + ',' + (cy - 22).toFixed(1) + ')',
      'data-av-clamp': '1',
      style: 'cursor: grab;'
    });

    // Garra esquerda fixa
    gC.appendChild(svgEl('path', {
      d: 'M 25 4 C 10 4, 5 14, 5 24 C 5 33, 12 39, 19 42 L 24 42 L 24 35 C 17 33, 13 29, 13 23 C 13 15, 18 11, 25 11 Z',
      fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 1.3
    }));

    // Garra direita ARTICULADA: abre 28° procurando fio, fecha 0° quando identifica/abraça o fio!
    var angGarra = fechado ? 0 : 28;
    var gJaw = svgEl('g', {
      'class': 'av-clamp-jaw',
      transform: 'rotate(' + angGarra + ' 34 40)'
    });
    gJaw.appendChild(svgEl('path', {
      d: 'M 27 4 C 42 4, 47 14, 47 24 C 47 33, 40 39, 33 42 L 28 42 L 28 35 C 35 33, 39 29, 39 23 C 39 15, 34 11, 27 11 Z',
      fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 1.3
    }));
    // Gatilho laranja lateral
    gJaw.appendChild(svgEl('path', { d: 'M 42 41 L 52 46 L 49 52 L 39 46 Z', fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1 }));
    gC.appendChild(gJaw);

    if (fechado) {
      gC.appendChild(svgEl('circle', { cx: 26, cy: 22, r: 4.5, fill: '#f97316', stroke: '#fff', 'stroke-width': 1.4, 'pointer-events': 'none' }));
    }

    // Corpo do alicate (laranja + visor LCD)
    gC.appendChild(svgEl('rect', { x: 8, y: 40, width: 36, height: 74, rx: 7, fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1.4 }));
    gC.appendChild(svgEl('rect', { x: 12, y: 44, width: 28, height: 66, rx: 4.5, fill: '#1f242c' }));
    gC.appendChild(svgEl('rect', { x: 14, y: 48, width: 24, height: 22, rx: 2.5, fill: '#c8d5c2', stroke: '#475569', 'stroke-width': 1 }));
    gC.appendChild(svgEl('text', { x: 36, y: 63, 'text-anchor': 'end', fill: '#0f172a', 'font-family': 'monospace', 'font-size': 8.8, 'font-weight': 900 }, fAmp.t));
    gC.appendChild(svgEl('text', { x: 36, y: 54, 'text-anchor': 'end', fill: '#334155', 'font-size': 4.8, 'font-weight': 800 }, fAmp.u));
    gC.appendChild(svgEl('circle', { cx: 26, cy: 86, r: 9.5, fill: '#111827', stroke: '#475569', 'stroke-width': 1.2 }));
    gC.appendChild(svgEl('line', { x1: 26, y1: 86, x2: 20, y2: 79, stroke: '#f8fafc', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    gC.appendChild(svgEl('text', { x: 26, y: 105, 'text-anchor': 'middle', fill: '#fb923c', 'font-size': 5.2, 'font-weight': 800 }, lockedId ? 'PRESO' : (fechado ? 'CLAMP' : 'ABERTO')));

    // Tooltip flutuante ao lado da garra quando detecta um fio
    if (activeWire) {
      var bitStr = String(activeWire.bitola || 1.5).replace('.', ',') + ' mm²';
      var lbl = 'Fio ' + bitStr + ' • ' + fAmp.t.replace('.', ',') + ' ' + fAmp.u;
      var tw = Math.max(108, lbl.length * 5.6 + 18);
      var tipX = (cx + 54 + tw > w) ? -(tw + 8) : 54;
      gC.appendChild(svgEl('rect', { x: tipX, y: 10, width: tw, height: 22, rx: 6, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 1.2, opacity: 0.94, 'pointer-events': 'none' }));
      gC.appendChild(svgEl('circle', { cx: tipX + 10, cy: 21, r: 3.5, fill: '#f97316', 'pointer-events': 'none' }));
      gC.appendChild(svgEl('text', { x: tipX + 18, y: 24.5, fill: '#f8fafc', 'font-size': 8.2, 'font-weight': 800, 'pointer-events': 'none' }, lbl));
    }

    layer.appendChild(gC);
  }

  /* ==================== FASE 6: TERMOGRAFIA AO VIVO (NBR 5410) ==================== */
  function capacidadeCaboNbr5410(bitola) {
    var b = Number(bitola) || 1.5;
    if (b >= 10) return 50;
    if (b >= 6) return 36;
    if (b >= 4) return 28;
    if (b >= 2.5) return 21;
    return 15.5;
  }

  function corTermica(ratio) {
    if (ratio > 1.0) return { cor: '#ef4444', borda: '#fca5a5', pulso: true };
    if (ratio >= 0.8) return { cor: '#f97316', borda: '#fdba74', pulso: false };
    if (ratio >= 0.4) return { cor: '#facc15', borda: '#fef08a', pulso: false };
    return { cor: '#38bdf8', borda: '#bae6fd', pulso: false };
  }

  function renderTermografia(svg, ctx) {
    if (!svg) return;
    var layer = document.getElementById('avancado-termografia');
    if (!layer) {
      layer = svgEl('g', { id: 'avancado-termografia', 'pointer-events': 'none' });
      svg.appendChild(layer);
    }
    layer.innerHTML = '';

    var btnT = document.getElementById('btn-termografia');
    if (btnT) btnT.classList.toggle('on', termografiaAtiva);
    if (!termografiaAtiva || !ctx || !ctx.listarFios) return;

    var w = ctx.VB_W || baseW;
    // Leve véu azul-escuro de câmera térmica sobre a mesa
    layer.appendChild(svgEl('rect', {
      x: 0, y: 0, width: w, height: ctx.VB_H || baseH,
      fill: 'rgba(6, 12, 34, 0.28)'
    }));

    var fios = ctx.listarFios();
    fios.forEach(function (f) {
      if (!f.pts || f.pts.length < 2) return;
      var iAmp = Math.abs(f.correnteA || 0);
      var iMax = capacidadeCaboNbr5410(f.bitola);
      var ratio = iAmp / iMax;
      var tempC = Math.min(140, Math.round(25 + 45 * Math.pow(Math.max(0, ratio), 1.65)));
      var tc = corTermica(ratio);

      var dStr = f.pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      // Halo térmico externo
      layer.appendChild(svgEl('path', {
        'class': tc.pulso ? 'av-termo-pulso' : '',
        d: dStr, fill: 'none', stroke: tc.cor,
        'stroke-width': iAmp >= 0.05 ? (tc.pulso ? 15 : 11) : 6,
        opacity: iAmp >= 0.05 ? 0.58 : 0.24,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }));
      // Núcleo térmico
      if (iAmp >= 0.05) {
        layer.appendChild(svgEl('path', {
          d: dStr, fill: 'none', stroke: tc.borda, 'stroke-width': 3.2,
          opacity: 0.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        }));
        // Etiqueta de temperatura no meio do maior segmento do fio
        var bestIdx = 0, bestLen = -1;
        for (var j = 0; j < f.pts.length - 1; j++) {
          var l = Math.hypot(f.pts[j + 1][0] - f.pts[j][0], f.pts[j + 1][1] - f.pts[j][1]);
          if (l > bestLen) { bestLen = l; bestIdx = j; }
        }
        var mx = (f.pts[bestIdx][0] + f.pts[bestIdx + 1][0]) / 2;
        var my = (f.pts[bestIdx][1] + f.pts[bestIdx + 1][1]) / 2;
        var lbl = tempC + '°C';
        layer.appendChild(svgEl('rect', {
          x: (mx - 19).toFixed(1), y: (my - 17).toFixed(1), width: 38, height: 14, rx: 4,
          fill: '#0f172a', stroke: tc.cor, 'stroke-width': 1.2, opacity: 0.92
        }));
        layer.appendChild(svgEl('text', {
          x: mx.toFixed(1), y: (my - 7.5).toFixed(1), 'text-anchor': 'middle',
          fill: tc.borda, 'font-size': 8.2, 'font-weight': 900, 'font-family': 'monospace'
        }, lbl));
      }
    });

    // Legenda térmica compacta no canto superior direito do SVG
    var lx = w - 214, ly = 10;
    layer.appendChild(svgEl('rect', { x: lx, y: ly, width: 204, height: 34, rx: 8, fill: '#0f172a', stroke: '#f97316', 'stroke-width': 1.3, opacity: 0.93 }));
    layer.appendChild(svgEl('text', { x: lx + 8, y: ly + 12, fill: '#fde047', 'font-size': 8, 'font-weight': 900 }, '🌡 TERMOGRAFIA AO VIVO (NBR 5410)'));
    var coresLeg = ['#38bdf8', '#facc15', '#f97316', '#ef4444'];
    var txtsLeg = ['25°C', '45°C', '65°C', '70°C+'];
    for (var k = 0; k < 4; k++) {
      layer.appendChild(svgEl('rect', { x: lx + 8 + k * 48, y: ly + 18, width: 10, height: 8, rx: 2, fill: coresLeg[k] }));
      layer.appendChild(svgEl('text', { x: lx + 21 + k * 48, y: ly + 25, fill: '#e2e8f0', 'font-size': 7.5, 'font-weight': 700 }, txtsLeg[k]));
    }
  }

  function alternarTermografia() {
    termografiaAtiva = !termografiaAtiva;
    if (ctxAtual && ctxAtual.svg) renderTermografia(ctxAtual.svg, ctxAtual);
    return termografiaAtiva;
  }

  function atualizarInstrumentos(ctx) {
    renderPontasMultimetro(ctx);
    renderAlicate(ctx);
    if (ctx && ctx.svg) renderTermografia(ctx.svg, ctx);
  }

  function resetarPontasLivres() {
    pontasPos.redLivre = false;
    pontasPos.blackLivre = false;
    pontasPos.redX = null;
    pontasPos.blackX = null;
    alicatePos.x = null;
    alicatePos.y = null;
    alicatePos.hoverFioId = null;
    alicatePos.travadoNoPonto = false;
  }

  /* ==================== FASE 5: ELETRODUTOS RÍGIDOS ELÁSTICOS ==================== */
  function desenharEletrodutoRigido(layer, pts, largura, rotulo) {
    if (!pts || pts.length < 2) return;
    var d = pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var w = largura || 14;
    // Sombra/borda externa do tubo rígido PVC
    layer.appendChild(svgEl('path', {
      d: d, fill: 'none', stroke: '#0f172a', 'stroke-width': w + 4,
      'stroke-linecap': 'butt', 'stroke-linejoin': 'round', opacity: 0.72
    }));
    // Corpo do eletroduto PVC cinza-grafite
    layer.appendChild(svgEl('path', {
      d: d, fill: 'none', stroke: '#475569', 'stroke-width': w,
      'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
    }));
    // Brilho cilíndrico central 3D
    layer.appendChild(svgEl('path', {
      d: d, fill: 'none', stroke: '#94a3b8', 'stroke-width': Math.max(2, w * 0.28),
      'stroke-linecap': 'butt', 'stroke-linejoin': 'round', opacity: 0.65
    }));

    // Buchas / luvas de acoplamento nas extremidades
    var pIni = pts[0], pFim = pts[pts.length - 1];
    [pIni, pFim].forEach(function (pt) {
      layer.appendChild(svgEl('circle', {
        cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: (w / 2 + 2.5).toFixed(1),
        fill: '#334155', stroke: '#94a3b8', 'stroke-width': 1.4
      }));
    });

    // Etiqueta discreta no ponto médio do maior segmento
    if (rotulo) {
      var bestSeg = 0, bestLen = -1;
      for (var i = 0; i < pts.length - 1; i++) {
        var ln = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
        if (ln > bestLen) { bestLen = ln; bestSeg = i; }
      }
      if (bestLen > 38) {
        var mx = (pts[bestSeg][0] + pts[bestSeg + 1][0]) / 2;
        var my = (pts[bestSeg][1] + pts[bestSeg + 1][1]) / 2;
        var tw = rotulo.length * 5.2 + 12;
        layer.appendChild(svgEl('rect', {
          x: (mx - tw / 2).toFixed(1), y: (my - 8).toFixed(1), width: tw.toFixed(1), height: 15, rx: 4,
          fill: '#0f172a', stroke: '#64748b', 'stroke-width': 0.9, opacity: 0.88
        }));
        layer.appendChild(svgEl('text', {
          x: mx.toFixed(1), y: (my + 2.5).toFixed(1), 'text-anchor': 'middle',
          fill: '#cbd5e1', 'font-size': 7.8, 'font-weight': 800
        }, rotulo));
      }
    }
  }

  function renderEletrodutosElasticos(svg, ctx) {
    if (!svg || !ctx || !ctx.circ || !ctx.circ.componentes) return;
    var comps = ctx.circ.componentes;
    var GEO = ctx.GEO || {};
    var med = comps.find(function (c) { return c.tipo === 'medidor_enel'; });
    if (!med) return;

    var layer = document.getElementById('avancado-eletrodutos');
    if (!layer) {
      layer = svgEl('g', { id: 'avancado-eletrodutos', 'pointer-events': 'none' });
      var fundo = svg.querySelector('#fundo-mesa');
      if (fundo && fundo.nextSibling) svg.insertBefore(layer, fundo.nextSibling);
      else svg.appendChild(layer);
    }
    layer.innerHTML = '';

    var gMed = GEO.medidor_enel || { w: 320, h: 250 };
    var pont = comps.find(function (c) { return c.tipo === 'pontalete_enel'; });
    var haste = comps.find(function (c) { return c.tipo === 'haste_terra'; });

    // 1. Eletroduto Elástico: Pontalete → Caixa Padrão Enel CE (PVC Ø 20 mm)
    if (pont) {
      var gPont = GEO.pontalete_enel || { w: 154, h: 189 };
      var x1 = pont.x + 80, y1 = pont.y + gPont.h - 5;
      var x2 = med.x + 17, y2 = med.y + 18;
      var xMid = Math.round((x1 + x2) / 2);
      var yBase = Math.max(y1 + 26, y1);
      desenharEletrodutoRigido(layer, [
        [x1, y1],
        [x1, yBase],
        [xMid, yBase],
        [xMid, y2 - 14],
        [x2, y2 - 14],
        [x2, y2]
      ], 14, 'PVC Ø 20mm');
    }

    // 2. Eletroduto Elástico: Caixa Padrão Enel CE → Haste de Aterramento 1,50 m
    if (haste) {
      var hx = haste.x + 63, hy = haste.y + 52;
      var mxPE = med.x + 196.5, myPE = med.y + gMed.h - 14;
      if (Math.abs(mxPE - hx) < 12) {
        desenharEletrodutoRigido(layer, [[mxPE, myPE], [hx, hy]], 11, 'Terra Ø 20mm');
      } else {
        var midY = Math.round((myPE + hy) / 2);
        desenharEletrodutoRigido(layer, [[mxPE, myPE], [mxPE, midY], [hx, midY], [hx, hy]], 11, 'Terra Ø 20mm');
      }
    }

    // 3. Moldura dinâmica do QDC + Eletroduto Alimentador (Caixa Padrão → QDC)
    var qdcMods = comps.filter(function (c) {
      return c.id !== med.id && (!pont || c.id !== pont.id) && (!haste || c.id !== haste.id) &&
             c.tipo !== 'fonte' && (c.x > med.x + gMed.w - 40);
    });
    if (qdcMods.length >= 2) {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      qdcMods.forEach(function (m) {
        var gm = GEO[m.tipo] || { w: 80, h: 100 };
        if (m.x < minX) minX = m.x;
        if (m.y < minY) minY = m.y;
        if (m.x + gm.w > maxX) maxX = m.x + gm.w;
        if (m.y + gm.h > maxY) maxY = m.y + gm.h;
      });
      var qx = minX - 20, qy = minY - 30, qw = (maxX - minX) + 40, qh = (maxY - minY) + 48;
      // Carcaça translúcida do QDC que acompanha o rearranjo dos disjuntores
      layer.appendChild(svgEl('rect', {
        x: qx.toFixed(1), y: qy.toFixed(1), width: qw.toFixed(1), height: qh.toFixed(1), rx: 12,
        fill: 'rgba(15, 23, 42, 0.42)', stroke: '#475569', 'stroke-width': 2.2, 'stroke-dasharray': '8 5'
      }));
      layer.appendChild(svgEl('text', {
        x: (qx + 12).toFixed(1), y: (qy + 16).toFixed(1),
        fill: '#94a3b8', 'font-size': 10, 'font-weight': 900
      }, 'QDC RESIDENCIAL (NBR 5410)'));

      // Eletroduto Alimentador Elástico ligando saída direita da Caixa Padrão ao QDC
      var fx1 = med.x + gMed.w - 28, fy1 = med.y + gMed.h - 14;
      var fx2 = qx, fy2 = Math.max(qy + 36, Math.min(qy + qh - 36, fy1));
      var midFx = Math.round((fx1 + fx2) / 2);
      desenharEletrodutoRigido(layer, [
        [fx1, fy1],
        [fx1, fy1 + 26],
        [midFx, fy1 + 26],
        [midFx, fy2],
        [fx2, fy2]
      ], 16, 'PVC Ø 25mm');
    }
  }

  /* ==================== FASE 5B: ADAPTAÇÃO ORTOGONAL ELÁSTICA DOS FIOS ==================== */
  /**
   * Quando um componente se move por (dx, dy), ajusta os pontos intermediários (f.pontos)
   * de todos os fios ligados a ele preservando ângulos retos 90° e o espaçamento entre
   * condutores paralelos, sem embaralhar nem voltar para coordenadas antigas.
   */
  function adaptarFiosAoMover(compId, dx, dy, circ, bornePosFn) {
    if (!compId || (!dx && !dy) || !circ || !Array.isArray(circ.fios)) return;
    var prefixo = compId + '.';
    for (var i = 0; i < circ.fios.length; i++) {
      var f = circ.fios[i];
      if (!f || !Array.isArray(f.pontos) || !f.pontos.length) continue;
      var moveA = String(f.a || '').indexOf(prefixo) === 0;
      var moveB = String(f.b || '').indexOf(prefixo) === 0;
      if (!moveA && !moveB) continue;

      // Se ambas as pontas estão no mesmo componente, desloca toda a polilinha junto
      if (moveA && moveB) {
        for (var j = 0; j < f.pontos.length; j++) {
          f.pontos[j].x += dx;
          f.pontos[j].y += dy;
        }
        continue;
      }

      var pts = f.pontos;
      var k = pts.length;

      if (moveA && bornePosFn) {
        var newPA = bornePosFn(f.a);
        var oldPAx = newPA.x - dx, oldPAy = newPA.y - dy;
        var p0 = pts[0];
        var segVert = Math.abs(oldPAx - p0.x) <= Math.abs(oldPAy - p0.y);
        if (k === 1) {
          if (segVert) p0.x += dx;
          else p0.y += dy;
        } else {
          var p1 = pts[1];
          if (segVert) {
            p0.x += dx;
            // Se o próximo segmento era horizontal, acompanha dy para manter folga da caixa
            if (Math.abs(p0.y - p1.y) <= 4) { p0.y += dy; p1.y += dy; }
          } else {
            p0.y += dy;
            if (Math.abs(p0.x - p1.x) <= 4) { p0.x += dx; p1.x += dx; }
          }
        }
      }

      if (moveB && bornePosFn) {
        var newPB = bornePosFn(f.b);
        var oldPBx = newPB.x - dx, oldPBy = newPB.y - dy;
        var pLast = pts[k - 1];
        var segVertB = Math.abs(oldPBx - pLast.x) <= Math.abs(oldPBy - pLast.y);
        if (k === 1) {
          if (segVertB) pLast.x += dx;
          else pLast.y += dy;
        } else {
          var pPrev = pts[k - 2];
          if (segVertB) {
            pLast.x += dx;
            if (Math.abs(pLast.y - pPrev.y) <= 4) { pLast.y += dy; pPrev.y += dy; }
          } else {
            pLast.y += dy;
            if (Math.abs(pLast.x - pPrev.x) <= 4) { pLast.x += dx; pPrev.x += dx; }
          }
        }
      }
    }
  }

  /** Gancho chamado ao final de renderMesa() para desenhar camadas extras (eletrodutos + guias do imã + pontas + alicate). */
  function posRenderMesa(svg, ctx) {
    if (!svg) return;
    if (ctx) renderEletrodutosElasticos(svg, ctx);
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('id', 'avancado-guias-ima');
    g.setAttribute('pointer-events', 'none');
    for (var i = 0; i < guiasIma.length; i++) {
      var ln = guiasIma[i];
      var lEl = document.createElementNS(NS, 'line');
      lEl.setAttribute('x1', String(Math.round(ln.x1)));
      lEl.setAttribute('y1', String(Math.round(ln.y1)));
      lEl.setAttribute('x2', String(Math.round(ln.x2)));
      lEl.setAttribute('y2', String(Math.round(ln.y2)));
      lEl.setAttribute('stroke', '#38bdf8');
      lEl.setAttribute('stroke-width', '2.2');
      lEl.setAttribute('stroke-dasharray', '5 4');
      lEl.setAttribute('opacity', '0.92');
      g.appendChild(lEl);
    }
    svg.appendChild(g);
    if (ctx) atualizarInstrumentos(ctx);
  }

  root.BancadaAvancada = {
    definirBaseViewBox: definirBaseViewBox,
    definirZoom: definirZoom,
    resetarZoom: resetarZoom,
    obterEstadoZoom: function () { return { zoom: zoom, panX: panX, panY: panY, baseW: baseW, baseH: baseH }; },
    aplicarImaComponente: aplicarImaComponente,
    limparGuiaIma: limparGuiaIma,
    adaptarFiosAoMover: adaptarFiosAoMover,
    alternarTermografia: alternarTermografia,
    termografiaAtiva: function () { return termografiaAtiva; },
    posRenderMesa: posRenderMesa,
    atualizarInstrumentos: atualizarInstrumentos,
    resetarPontasLivres: resetarPontasLivres
  };
})(window);
