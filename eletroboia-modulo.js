/* eletroboia-modulo.js — Chave Boia Automática Realista (Caixa Superior e Cisterna/Poço)
   Fiel à foto real: reservatório em corte com nível d'água animado, cabo PP preto
   flexível, prensa-cabo laranja, flutuador azul/laranja inclinando conforme o nível,
   e 3 pontas de fio fora da caixa (PRETO + AZUL + ISOLAR MARROM na cisterna;
   PRETO + MARROM + ISOLAR AZUL na caixa superior). */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function el(t, a, txt) {
    var e = document.createElementNS(NS, t);
    for (var k in a) e.setAttribute(k, a[k]);
    if (txt !== undefined) e.textContent = txt;
    return e;
  }

  function montar(opts) {
    opts = opts || {};
    var ehCis = opts.papel === 'cisterna';
    var uid = 'eb_' + Math.random().toString(36).slice(2, 7);

    var wrap = el('g', { 'class': 'eletroboia-modulo' });
    var svg = el('svg', {
      x: 0, y: 0,
      width: opts.width || 168,
      height: opts.height || 124,
      viewBox: '0 0 168 124',
      overflow: 'visible'
    });

    var defs = el('defs');
    var lgBlue = el('linearGradient', { id: uid + '_bl', x1: '0', y1: '0', x2: '0', y2: '1' });
    lgBlue.appendChild(el('stop', { offset: '0%', 'stop-color': '#2563eb' }));
    lgBlue.appendChild(el('stop', { offset: '55%', 'stop-color': '#1d4ed8' }));
    lgBlue.appendChild(el('stop', { offset: '100%', 'stop-color': '#1e3a8a' }));
    defs.appendChild(lgBlue);

    var lgAgua = el('linearGradient', { id: uid + '_ag', x1: '0', y1: '0', x2: '0', y2: '1' });
    lgAgua.appendChild(el('stop', { offset: '0%', 'stop-color': '#38bdf8', 'stop-opacity': '0.55' }));
    lgAgua.appendChild(el('stop', { offset: '100%', 'stop-color': '#0284c7', 'stop-opacity': '0.78' }));
    defs.appendChild(lgAgua);

    var clip = el('clipPath', { id: uid + '_clip' });
    clip.appendChild(el('rect', { x: 56, y: 16, width: 106, height: 88, rx: 6 }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    /* ---- 3 pontas de fio fora da caixa (lado esquerdo: x=0..56) ---- */
    // Fio 1 (topo, y=24): PRETO (Comum) -> sempre conectado ao borne a (0,24)
    svg.appendChild(el('path', {
      d: 'M 0,24 L 28,24 L 54,50',
      fill: 'none', stroke: '#cbd5e1', 'stroke-width': 4.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    svg.appendChild(el('path', {
      d: 'M 0,24 L 28,24 L 54,50',
      fill: 'none', stroke: '#111827', 'stroke-width': 3.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    svg.appendChild(el('text', { x: 4, y: 18, fill: '#e2e8f0', 'font-size': 6.8, 'font-weight': 900 }, 'PRETO'));

    // Fio 2 (meio, y=50): AZUL na cisterna / MARROM na caixa -> conectado ao borne b (0,50)
    var corFio2 = ehCis ? '#38bdf8' : '#a16207';
    var txtFio2 = ehCis ? 'AZUL' : 'MARROM';
    svg.appendChild(el('path', {
      d: 'M 0,50 L 54,50',
      fill: 'none', stroke: corFio2, 'stroke-width': 3.4, 'stroke-linecap': 'round'
    }));
    svg.appendChild(el('text', { x: 4, y: 44, fill: ehCis ? '#7dd3fc' : '#f59e0b', 'font-size': 6.8, 'font-weight': 900 }, txtFio2));

    // Fio 3 (baixo, y=76): fio ISOLADO com fita isolante preta
    var corIso = ehCis ? '#a16207' : '#38bdf8';
    var txtIso = ehCis ? 'ISOLAR MARROM' : 'ISOLAR AZUL';
    svg.appendChild(el('path', {
      d: 'M 14,76 L 30,76 L 54,50',
      fill: 'none', stroke: corIso, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0.85'
    }));
    // Tampão de fita isolante preta na ponta isolada
    svg.appendChild(el('rect', { x: 8, y: 72.5, width: 11, height: 7, rx: 2, fill: '#090d16', stroke: '#64748b', 'stroke-width': 1 }));
    svg.appendChild(el('text', { x: 2, y: 88, fill: '#94a3b8', 'font-size': 5.8, 'font-weight': 800 }, txtIso));

    /* ---- Reservatório em corte (x=54..164, y=14..106) ---- */
    svg.appendChild(el('rect', {
      x: 54, y: 14, width: 110, height: 92, rx: 8,
      fill: '#0b1220', stroke: ehCis ? '#38bdf8' : '#22c55e', 'stroke-width': 2.2, 'stroke-dasharray': '7 4'
    }));

    // Água animada dentro do reservatório
    var gAgua = el('g', { 'clip-path': 'url(#' + uid + '_clip)' });
    var aguaRect = el('rect', { x: 56, y: 44, width: 106, height: 62, fill: 'url(#' + uid + '_ag)' });
    var aguaWave = el('path', { d: 'M 56,44 Q 82,40 109,44 T 162,44', fill: 'none', stroke: '#bae6fd', 'stroke-width': 1.8, opacity: '0.85' });
    gAgua.appendChild(aguaRect);
    gAgua.appendChild(aguaWave);
    svg.appendChild(gAgua);

    // Passa-cabo na parede esquerda da caixa (x=54, y=50)
    svg.appendChild(el('rect', { x: 50, y: 46, width: 8, height: 8, rx: 2, fill: '#334155', stroke: '#94a3b8', 'stroke-width': 1 }));

    // Cabo PP preto flexível dentro da caixa
    var caboPP = el('path', {
      d: 'M 55,50 C 70,56 82,64 112,42',
      fill: 'none', stroke: '#090d16', 'stroke-width': 4.4, 'stroke-linecap': 'round'
    });
    var caboHighlight = el('path', {
      d: 'M 55,50 C 70,56 82,64 112,42',
      fill: 'none', stroke: '#475569', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: '0.65'
    });
    svg.appendChild(caboPP);
    svg.appendChild(caboHighlight);

    // Flutuador realista (corpo azul + base laranja + prensa-cabo laranja)
    var flutG = el('g', { transform: 'translate(124, 34) rotate(-26)' });
    // Prensa-cabo laranja canelado
    flutG.appendChild(el('rect', { x: -24, y: -3.5, width: 11, height: 7, rx: 2, fill: '#f97316', stroke: '#9a3412', 'stroke-width': 1 }));
    // Base laranja inferior da boia
    flutG.appendChild(el('rect', { x: -13, y: 4, width: 34, height: 9, rx: 4, fill: '#ea580c', stroke: '#9a3412', 'stroke-width': 1 }));
    // Corpo azul superior da boia
    flutG.appendChild(el('rect', { x: -14, y: -11, width: 36, height: 18, rx: 6, fill: 'url(#' + uid + '_bl)', stroke: '#60a5fa', 'stroke-width': 1.2 }));
    // Reflexo plástico superior
    flutG.appendChild(el('rect', { x: -9, y: -8, width: 24, height: 3.5, rx: 1.8, fill: '#93c5fd', opacity: '0.55' }));
    svg.appendChild(flutG);

    // Rótulo superior do reservatório
    svg.appendChild(el('text', {
      x: 109, y: 10, 'text-anchor': 'middle',
      fill: ehCis ? '#7dd3fc' : '#86efac', 'font-size': 7.8, 'font-weight': 900
    }, ehCis ? 'CISTERNA / POÇO' : 'CAIXA SUPERIOR'));

    // Rodapé de estado (CHEIA / VAZIA + CONTATO FECHADO / ABERTO)
    var stTxt = el('text', { x: 109, y: 100, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 7.5, 'font-weight': 900 }, 'CHEIA');
    var ctBg = el('rect', { x: 58, y: 109, width: 102, height: 14, rx: 6, fill: 'rgba(15,23,42,0.94)', stroke: '#22c55e', 'stroke-width': 1 });
    var ctTxt = el('text', { x: 109, y: 118.5, 'text-anchor': 'middle', fill: '#4ade80', 'font-size': 6.4, 'font-weight': 900 }, 'CONTATO FECHADO');
    svg.appendChild(stTxt);
    svg.appendChild(ctBg);
    svg.appendChild(ctTxt);

    function syncEstado(st) {
      var cheia = !!(st && st.cheia);
      var fechada = !!(st && st.fechada);
      if (cheia) {
        aguaRect.setAttribute('y', '38');
        aguaRect.setAttribute('height', '68');
        aguaWave.setAttribute('d', 'M 56,38 Q 82,34 109,38 T 162,38');
        caboPP.setAttribute('d', 'M 55,50 C 70,58 84,56 108,38');
        caboHighlight.setAttribute('d', 'M 55,50 C 70,58 84,56 108,38');
        flutG.setAttribute('transform', 'translate(124, 32) rotate(-26)');
        stTxt.textContent = 'CHEIA (CLIQUE P/ ESVAZIAR)';
      } else {
        aguaRect.setAttribute('y', '84');
        aguaRect.setAttribute('height', '22');
        aguaWave.setAttribute('d', 'M 56,84 Q 82,81 109,84 T 162,84');
        caboPP.setAttribute('d', 'M 55,50 C 72,54 88,62 110,74');
        caboHighlight.setAttribute('d', 'M 55,50 C 72,54 88,62 110,74');
        flutG.setAttribute('transform', 'translate(124, 78) rotate(32)');
        stTxt.textContent = 'VAZIA (CLIQUE P/ ENCHER)';
      }
      ctTxt.textContent = fechada ? '● CONTATO FECHADO' : '○ CONTATO ABERTO';
      ctTxt.setAttribute('fill', fechada ? '#4ade80' : '#fca5a5');
      ctBg.setAttribute('stroke', fechada ? '#22c55e' : '#ef4444');
    }

    syncEstado({ cheia: ehCis, fechada: true });
    wrap.appendChild(svg);
    return { group: wrap, svg: svg, syncEstado: syncEstado };
  }

  root.EletroboiaModulo = { montarEletroboiaSVG: montar };
})(typeof window !== 'undefined' ? window : globalThis);
