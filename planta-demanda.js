/* ============================================================================
 * planta-demanda.js — Planta Baixa esquemática + Diagrama Unifilar do QDC
 * Expõe: window.renderizarPlantaEUnifilar(r)
 *   r = retorno de DemandaNBR5410.calcularProjeto(...)
 * Desenha em #dem-planta e #dem-unifilar usando SVG leve (sem filtros).
 * Usa currentColor para texto/linhas: funciona no tema escuro e na impressão.
 * ========================================================================== */
(function (root) {
  'use strict';

  var COR_TIPO = {
    sala: '#38bdf8',
    quarto: '#a78bfa',
    cozinha: '#fbbf24',
    servico: '#34d399',
    banheiro: '#22d3ee',
    corredor: '#94a3b8',
    varanda: '#f472b6'
  };
  var COR_PADRAO = '#94a3b8';
  var FILL_CAIXA = 'rgba(148,163,184,0.12)';
  var STORAGE_KEY = 'clautec_planta_layout_v1';
  var BACKUP_KEY = 'clautec_planta_backup_v1';
  var resetConfirmPendente = false;
  var resetConfirmTimer = null;
  var qdcPosMem = null;
  var legendaPosMem = null;
  var interruptoresMem = [];
  var caixasAuxMem = []; // Fase 4B: caixas octogonais auxiliares para redistribuir overflow (>8 portas)
  var intTipoSel = 'simples';
  var intCmdSel = 'a';
  var abComodoSel = 0;
  var abTipoSel = 'porta';
  var abParedeSel = 'base';
  var abLargSel = 0.8;
  var abLadoSel = 1; // 1 = recolhe esquerda, -1 = recolhe direita
  var mostrarConduites = true;
  var mostrarFios = true;
  var mostrarNomes = true;
  var visaoPlanta = 'tudo'; // 'iluminacao' | 'tomadas' | 'eletrodutos' | 'tudo'
  var modoEdicaoPlanta = 'pontos'; // Parte 5C: 'pontos' | 'comodos' | 'aberturas'
  var focoComodoIdx = -1; // Parte 5D: índice do cômodo em Modo Foco (-1 = planta inteira)
  var camadasFolhaAberta = false; // Parte 5E: folha inferior de Camadas sob demanda no celular
  var aguardandoParParalelo = null; // Parte 5F: { intIdx, cmd, origIdx, circ } aguardando toque na parede do 2º paralelo
  var confirmarSimplesIntIdx = -1;  // Parte 5F: confirmação antes de remover par paralelo ao voltar para Simples
  var convertendoTugParaTue = false; // Parte 5F: formulário inline para converter TUG em Específica (TUE)
  var inspetorExpandido = false; // Parte 5H: no celular, tocar mostra faixa fina (nome + Editar); opções só abrem ao tocar Editar
  function ehViewportCelular() {
    return typeof window !== 'undefined' && (
      window.innerWidth <= 767 ||
      (window.innerHeight <= 500 && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
    );
  }
  var salaSelIdx = -1; // Fase 4A: índice do cômodo selecionado (alças de redimensionamento, girar, aberturas)
  var paredeTocada = 'base'; // Fase 4A: última parede tocada no cômodo selecionado para porta/janela
  var inspetorPlanta = null; // Fase 4A: cartão de inspeção somente leitura ao tocar em caixa/ponto/eletroduto
  var conferenciaAberta = false; // Fase 5: painel "Conferir projeto" aberto/fechado
  var ultimaValidacao = null; // Fase 5: resultado do motor puro ProjetoEletricoValidacao
  var destaqueLocal = null; // Fase 5: { x, y, severidade } para anel pulsante na planta
  var modoPrancha = false; // Fase 6: gera SVG limpo para Prancha A4 (sem alças/guias/legenda móvel)
  var modoPranchaCamada = 'tudo'; // Parte 6A: 'tudo' | 'iluminacao' | 'tomadas' para folhas separadas na Prancha A4
  var ultimosIntsPlanta = []; // Fase 6: lista efetiva de interruptores na planta (auto + manuais)
  var ultimasDimensoesCasaM = { larguraM: 0, comprimentoM: 0 }; // Fase 6.1: dimensões reais da casa (m) para escala no carimbo A4
  var PRANCHA_META_KEY = 'clautec_prancha_meta_v1';
  var modoDiagramaQdc = 'unifilar'; // '2d' | 'unifilar' | 'multifilar'
  var qdcSimboloSel = null;
  var zoomQdc = 1;
  var ultimoDados2D = null;
  var listener2DInstalado = false;
  var notasPlantaAbertas = false;
  var inserirPlantaAberto = false;
  var ultimasNotasPlantaHtml = '';
  var zoomPlanta = 1;
  var ZOOM_NIVEIS = [1, 1.4, 1.8, 2.3, 3.0, 4.0];
  var modoNavegarPlanta = false;
  var ultimoResumoConduites = { metrosTotais: 0, porCircuito: [], porBitola: [] };
  var ultimoRoteamento = null;
  var ultimoResultadoPlanta = null;
  var ultimoResultadoQdc = null;
  var itemSel = null; // { tipo: 'abertura', origIdx, abIdx } | { tipo: 'int', idx } | { tipo: 'tug', ... } | { tipo: 'tue', idx }
  var hidratouMemoria = false;
  var ultimaChaveProjeto = null;
  var seqIdComodo = 0;
  var WNAME_PREFIX = 'CLAUTEC_PLANTA_V1:';

  function garantirIdComodo(o) {
    if (!o || typeof o !== 'object') return '';
    if (o.id !== undefined && o.id !== null && String(o.id).trim() !== '') {
      return String(o.id).trim();
    }
    seqIdComodo++;
    var novoId = 'cmd_' + Date.now().toString(36) + '_' + seqIdComodo.toString(36) + '_' + Math.floor(Math.random() * 1000000).toString(36);
    try { o.id = novoId; } catch (_) {}
    return novoId;
  }

  var LETRAS_CMD = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];

  function proximaLetraCmd(atual, tipo) {
    var cur = String(atual || '').trim().toLowerCase();
    if (tipo === 'duplo') {
      var pares = ['a,b', 'b,c', 'c,d', 'd,e', 'e,f', 'f,g', 'g,h'];
      var ip = pares.indexOf(cur);
      return pares[(ip + 1) % pares.length];
    }
    if (tipo === 'triplo') {
      var trios = ['a,b,c', 'd,e,f', 'g,h,i'];
      var it = trios.indexOf(cur);
      return trios[(it + 1) % trios.length];
    }
    var idx = LETRAS_CMD.indexOf(cur);
    return LETRAS_CMD[(idx + 1) % LETRAS_CMD.length];
  }

  var TIPOS_INT = {
    simples:  { sigla: 'S',  nome: 'Simples' },
    duplo:    { sigla: '2S', nome: 'Duplo' },
    triplo:   { sigla: '3S', nome: 'Triplo' },
    threeway: { sigla: '3W', nome: 'Three-Way' },
    fourway:  { sigla: '4W', nome: 'Four-Way' }
  };

  function simboloInterruptorSvg(tipo, cx, cy, rad) {
    var rr = rad || 5;
    var cor = '#a78bfa';
    if (tipo === 'duplo') {
      return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '" fill="none" stroke="' + cor + '" stroke-width="1.6"/>' +
        '<line x1="' + r1(cx) + '" y1="' + r1(cy - rr) + '" x2="' + r1(cx) + '" y2="' + r1(cy + rr) + '" stroke="' + cor + '" stroke-width="1.4"/>';
    }
    if (tipo === 'triplo') {
      var dx = rr * 0.866, dy = rr * 0.5;
      return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '" fill="none" stroke="' + cor + '" stroke-width="1.6"/>' +
        '<line x1="' + r1(cx) + '" y1="' + r1(cy) + '" x2="' + r1(cx) + '" y2="' + r1(cy - rr) + '" stroke="' + cor + '" stroke-width="1.3"/>' +
        '<line x1="' + r1(cx) + '" y1="' + r1(cy) + '" x2="' + r1(cx + dx) + '" y2="' + r1(cy + dy) + '" stroke="' + cor + '" stroke-width="1.3"/>' +
        '<line x1="' + r1(cx) + '" y1="' + r1(cy) + '" x2="' + r1(cx - dx) + '" y2="' + r1(cy + dy) + '" stroke="' + cor + '" stroke-width="1.3"/>';
    }
    if (tipo === 'threeway') {
      return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '" fill="' + cor + '" stroke="currentColor" stroke-width="1"/>';
    }
    if (tipo === 'fourway') {
      // 4 quadrantes alternados (símbolo NBR 5444 para intermediário / four-way)
      return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '" fill="none" stroke="' + cor + '" stroke-width="1.5"/>' +
        '<path d="M ' + r1(cx) + ' ' + r1(cy) + ' L ' + r1(cx) + ' ' + r1(cy - rr) + ' A ' + r1(rr) + ' ' + r1(rr) + ' 0 0 1 ' + r1(cx + rr) + ' ' + r1(cy) + ' Z" fill="' + cor + '"/>' +
        '<path d="M ' + r1(cx) + ' ' + r1(cy) + ' L ' + r1(cx) + ' ' + r1(cy + rr) + ' A ' + r1(rr) + ' ' + r1(rr) + ' 0 0 1 ' + r1(cx - rr) + ' ' + r1(cy) + ' Z" fill="' + cor + '"/>';
    }
    // simples (círculo vazado NBR 5444)
    return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '" fill="none" stroke="' + cor + '" stroke-width="1.6"/>';
  }

  function parseLayoutSeguro(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
      return obj;
    } catch (_) { return null; }
  }

  function layoutTemDados(lay) {
    if (!lay || typeof lay !== 'object') return false;
    return !!(
      (Array.isArray(lay.comodos) && lay.comodos.length) ||
      (Array.isArray(lay.interruptores) && lay.interruptores.length) ||
      (Array.isArray(lay.tues) && lay.tues.length) ||
      lay.qdc || lay.legenda
    );
  }

  function hashTextoEstavel(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) >>> 0);
    }
    return (h >>> 0).toString(36);
  }

  function sanitizarIdProjeto(val) {
    return String(val).trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  }

  function getStorageKey(base, projeto) {
    var baseKey = String(base || STORAGE_KEY);
    var p = projeto || ultimoResultadoPlanta;
    if (!p || typeof p !== 'object') return baseKey;

    if (p.id !== undefined && p.id !== null && String(p.id).trim() !== '') {
      var idLimpo = sanitizarIdProjeto(p.id);
      if (idLimpo) return baseKey + '__' + idLimpo;
    }
    if (p.projetoId !== undefined && p.projetoId !== null && String(p.projetoId).trim() !== '') {
      var pidLimpo = sanitizarIdProjeto(p.projetoId);
      if (pidLimpo) return baseKey + '__' + pidLimpo;
    }

    if (Array.isArray(p.comodos) && p.comodos.length) {
      var contagem = Object.create(null);
      var qtdValidos = 0;
      for (var i = 0; i < p.comodos.length; i++) {
        var c = p.comodos[i];
        if (!c) continue;
        var o = c.orig || c;
        var nm = String(o.nome || '').trim().toLowerCase();
        var tp = String(o.tipo || '').trim().toLowerCase();
        if (!nm && !tp) continue;
        var chaveItem = nm + '|' + tp;
        contagem[chaveItem] = (contagem[chaveItem] || 0) + 1;
        qtdValidos++;
      }
      var chaves = Object.keys(contagem).sort();
      if (chaves.length) {
        var assinatura = 'n=' + qtdValidos + ';' + chaves.map(function (k) {
          return k + ':' + contagem[k];
        }).join(';');
        return baseKey + '__h_' + hashTextoEstavel(assinatura);
      }
    }

    return baseKey;
  }

  function layoutLegadoCompativel(lay, projeto) {
    if (!layoutTemDados(lay)) return false;
    if (!projeto || !Array.isArray(projeto.comodos) || !projeto.comodos.length) return true;
    if (!Array.isArray(lay.comodos) || !lay.comodos.length) return true;
    var nomesProjeto = Object.create(null);
    for (var i = 0; i < projeto.comodos.length; i++) {
      var c = projeto.comodos[i];
      var o = (c && c.orig) ? c.orig : c;
      var nm = String((o && o.nome) || '').trim().toLowerCase();
      if (nm) nomesProjeto[nm] = true;
    }
    for (var j = 0; j < lay.comodos.length; j++) {
      var lc = lay.comodos[j];
      var lnm = String((lc && lc.nome) || '').trim().toLowerCase();
      if (lnm && nomesProjeto[lnm]) return true;
    }
    return false;
  }

  function lerChaveStorageBruta(chave, usarWindowName, prefixoWn) {
    var lay = null;
    try {
      if (typeof localStorage !== 'undefined') {
        lay = parseLayoutSeguro(localStorage.getItem(chave));
      }
    } catch (_) {}
    if (!layoutTemDados(lay)) {
      try {
        if (typeof sessionStorage !== 'undefined') {
          var sLay = parseLayoutSeguro(sessionStorage.getItem(chave));
          if (layoutTemDados(sLay)) lay = sLay;
        }
      } catch (_) {}
    }
    if (usarWindowName && !layoutTemDados(lay)) {
      try {
        if (typeof window !== 'undefined' && typeof window.name === 'string' && prefixoWn && window.name.indexOf(prefixoWn) === 0) {
          var wLay = parseLayoutSeguro(window.name.slice(prefixoWn.length));
          if (layoutTemDados(wLay)) lay = wLay;
        }
      } catch (_) {}
    }
    return layoutTemDados(lay) ? lay : null;
  }

  function lerStorage(projeto) {
    var chave = getStorageKey(STORAGE_KEY, projeto);
    var wnPrefix = WNAME_PREFIX + chave + ':';
    var lay = lerChaveStorageBruta(chave, true, wnPrefix);
    // Migração segura da chave legada na primeira abertura (sem apagar a chave antiga)
    if (!lay && chave !== STORAGE_KEY) {
      var legado = lerChaveStorageBruta(STORAGE_KEY, true, WNAME_PREFIX);
      if (legado && layoutLegadoCompativel(legado, projeto)) {
        gravarStorage(legado, projeto);
        lay = legado;
      }
    }
    return lay;
  }

  function gravarStorage(obj, projeto) {
    if (!layoutTemDados(obj)) return false;
    var chave = getStorageKey(STORAGE_KEY, projeto);
    var wnPrefix = WNAME_PREFIX + chave + ':';
    var raw;
    try { raw = JSON.stringify(obj); } catch (_) { return false; }
    var ok = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(chave, raw);
        ok = true;
      }
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(chave, raw);
        ok = true;
      }
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string') {
        if (!window.name || window.name.indexOf(WNAME_PREFIX) === 0) {
          window.name = wnPrefix + raw;
          ok = true;
        }
      }
    } catch (_) {}
    return ok;
  }

  function removerStorage(projeto) {
    var chave = getStorageKey(STORAGE_KEY, projeto);
    var wnPrefix = WNAME_PREFIX + chave + ':';
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(chave); } catch (_) {}
    try { if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(chave); } catch (_) {}
    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.indexOf(wnPrefix) === 0) {
        window.name = '';
      }
    } catch (_) {}
  }

  function lerBackupStorage(projeto) {
    var chave = getStorageKey(BACKUP_KEY, projeto);
    var lay = lerChaveStorageBruta(chave, false, null);
    // Migração segura do backup legado na primeira abertura (sem apagar a chave antiga)
    if (!lay && chave !== BACKUP_KEY) {
      var legado = lerChaveStorageBruta(BACKUP_KEY, false, null);
      if (legado && layoutLegadoCompativel(legado, projeto)) {
        gravarBackupStorage(legado, projeto);
        lay = legado;
      }
    }
    return lay;
  }

  function temBackupPlanta(projeto) {
    return !!lerBackupStorage(projeto);
  }

  function gravarBackupStorage(obj, projeto) {
    if (!layoutTemDados(obj)) return false;
    var chave = getStorageKey(BACKUP_KEY, projeto);
    var raw;
    try { raw = JSON.stringify(obj); } catch (_) { return false; }
    var ok = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(chave, raw);
        ok = true;
      }
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(chave, raw);
        ok = true;
      }
    } catch (_) {}
    return ok;
  }

  function cancelarConfirmacaoReset() {
    if (resetConfirmTimer) {
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
    resetConfirmPendente = false;
  }

  function notificarPlanta(msg) {
    if (typeof document === 'undefined' || !msg) return;
    var toastEl = document.getElementById('dem-toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('vis');
    clearTimeout(notificarPlanta._t);
    notificarPlanta._t = setTimeout(function () {
      toastEl.classList.remove('vis');
    }, 3200);
  }

  var ALTURAS_TOM = {
    baixa: { nome: 'Baixa', m: '0,30 m', prox: 'media' },
    media: { nome: 'Média', m: '1,10 m', prox: 'alta'  },
    alta:  { nome: 'Alta',  m: '2,20 m', prox: 'baixa' }
  };

  function normAlturaTom(a, def) {
    return ALTURAS_TOM[a] ? a : (ALTURAS_TOM[def] ? def : 'baixa');
  }

  function alturaPadraoTug(tipoComodo) {
    return (tipoComodo === 'cozinha' || tipoComodo === 'banheiro' || tipoComodo === 'servico') ? 'media' : 'baixa';
  }

  function ehArCond(ln) {
    return /(^|[\s-])ar([\s-]|$)|ar-?cond|split/.test(ln);
  }

  function alturaPadraoTue(nome) {
    var ln = String(nome || '').toLowerCase();
    if (ln.indexOf('chuveiro') >= 0 || ehArCond(ln)) return 'alta';
    return 'media';
  }

  function simboloTomadaSvg(alt, cor, ehTue) {
    var a = normAlturaTom(alt, 'baixa');
    var out = '';
    if (ehTue) {
      // Borda dupla concêntrica de destaque para TUE (circuito dedicado)
      out += '<polygon points="0,-7.1 -6.2,4.5 6.2,4.5" fill="none" stroke="' + cor + '" stroke-width="0.95" stroke-opacity="0.92"/>';
    }
    if (a === 'alta') {
      out += '<polygon points="0,-4.8 -4.2,3.2 4.2,3.2" fill="' + cor + '" stroke="' + cor + '" stroke-width="1.15"/>';
    } else if (a === 'media') {
      out += '<polygon points="0,-4.8 -4.2,3.2 0,3.2" fill="' + cor + '"/>' +
        '<polygon points="0,-4.8 -4.2,3.2 4.2,3.2" fill="none" stroke="' + cor + '" stroke-width="1.35"/>';
    } else {
      // baixa (0,30 m): triângulo vazado NBR 5444
      out += '<polygon points="0,-4.8 -4.2,3.2 4.2,3.2" fill="none" stroke="' + cor + '" stroke-width="1.35"/>';
    }
    return out;
  }

  function clonarPos(p) {
    if (!p || !isFinite(parseFloat(p.rx)) || !isFinite(parseFloat(p.ry))) return null;
    var obj = { rx: +parseFloat(p.rx).toFixed(4), ry: +parseFloat(p.ry).toFixed(4) };
    if (ALTURAS_TOM[p.alt]) obj.alt = p.alt;
    return obj;
  }

  function opcoesLargAberturaHtml(tipo) {
    if (tipo === 'sanfonada') {
      return '<option value="0.6">0,60m</option>' +
        '<option value="0.8">0,80m</option>' +
        '<option value="1">1,00m</option>';
    }
    if (tipo === 'portao') {
      return '<option value="2">2,00m</option>' +
        '<option value="2.5" selected>2,50m</option>' +
        '<option value="3">3,00m</option>' +
        '<option value="3.5">3,50m</option>' +
        '<option value="4">4,00m</option>';
    }
    return '<option value="0.6">0,60m</option>' +
      '<option value="0.8">0,80m</option>' +
      '<option value="0.9">0,90m</option>' +
      '<option value="1">1,00m</option>' +
      '<option value="1.2">1,20m</option>' +
      '<option value="1.5">1,50m</option>' +
      '<option value="2">2,00m</option>' +
      '<option value="2.5">2,50m</option>';
  }

  function normalizarAbertura(ab) {
    return obterMotorRoteamento().normalizarAbertura(ab);
  }

  function ciclarAberturaPorta(ab) {
    var s = parseInt(ab.sentido, 10) === -1 ? -1 : 1;
    var g = parseInt(ab.giro, 10) === -1 ? -1 : 1;
    // 4 combinações: (1,1) -> (-1,1) -> (1,-1) -> (-1,-1) -> (1,1)
    if (s === 1 && g === 1)       { ab.sentido = -1; ab.giro = 1; }
    else if (s === -1 && g === 1) { ab.sentido = 1;  ab.giro = -1; }
    else if (s === 1 && g === -1) { ab.sentido = -1; ab.giro = -1; }
    else                          { ab.sentido = 1;  ab.giro = 1; }
  }

  function aberturasPadraoComodo(tipo, largM, compM) {
    return obterMotorRoteamento().aberturasPadraoComodo(tipo, largM, compM);
  }

  function geomAbertura(ab, w, h, escala) {
    return obterMotorRoteamento().geomAbertura(ab, w, h, escala);
  }

  function desenharAberturaSvg(ab, w, h, escala, origIdx, abIdx, salaX, salaY) {
    var g = geomAbertura(ab, w, h, escala);
    var half = g.half, L = g.L;
    var ax = (salaX || 0) + g.cx;
    var ay = (salaY || 0) + g.cy;
    var ehSel = !!(itemSel && itemSel.tipo === 'abertura' && itemSel.origIdx === origIdx && itemSel.abIdx === abIdx);
    var sentTxt = (ab.sentido === -1 ? 'Dir' : 'Esq') + ' • ' + (ab.giro === -1 ? 'Fora' : 'Dentro');
    var titulo = ab.tipo === 'porta'
      ? ('Porta ' + fmt(ab.larg, 2) + ' m (' + ab.parede + ' • ' + sentTxt + ') — Arraste na parede • Clique seleciona/alterna abertura • Botão direito remove')
      : (ab.tipo === 'portao'
        ? ('Portão de correr ' + fmt(ab.larg, 2) + ' m + social 0,80 m (' + ab.parede + ' • Corre ' + (ab.sentido === -1 ? 'Esq' : 'Dir') + ' • Social ' + (ab.giro === -1 ? 'Fora' : 'Dentro') + ') — Arraste na parede • Clique seleciona/alterna • Botão direito remove')
        : (ab.tipo === 'sanfonada'
          ? ('Porta sanfonada ' + fmt(ab.larg, 2) + ' m (' + ab.parede + ' • Recolhe ' + (ab.sentido === -1 ? 'Dir' : 'Esq') + ') — Arraste na parede • Clique seleciona/inverte recolhimento • Botão direito remove')
          : (ab.tipo === 'vao'
            ? ('Vão livre ' + fmt(ab.larg, 2) + ' m (' + ab.parede + ') — Arraste na parede • Clique alterna largura • Botão direito remove')
            : ('Janela ' + fmt(ab.larg, 2) + ' m (' + ab.parede + ') — Arraste ao longo da parede • Clique alterna largura • Botão direito remove'))));
    var hitYTop = -18, hitYBot = 18;
    if (ab.tipo === 'porta') {
      var giroHit = ab.giro === -1 ? -1 : 1;
      var leafYHit = giroHit * L;
      hitYTop = Math.min(-18, leafYHit - 8);
      hitYBot = Math.max(18, leafYHit + 8);
    } else if (ab.tipo === 'portao') {
      var lSocHit = Math.min(0.8 * escala, L * 0.45);
      var giroSocHit = ab.giro === -1 ? -1 : 1;
      var leafYSocHit = giroSocHit * lSocHit;
      hitYTop = Math.min(-18, leafYSocHit - 8);
      hitYBot = Math.max(18, leafYSocHit + 8);
    }
    var out = '<g class="dem-abertura" data-orig-idx="' + origIdx + '" data-ab-idx="' + abIdx +
      '" data-ab-tipo="' + ab.tipo + '" data-ab-parede="' + ab.parede + '" data-ax="' + r1(ax) + '" data-ay="' + r1(ay) + '" data-ang="' + g.ang +
      '" transform="translate(' + r1(ax) + ',' + r1(ay) + ') rotate(' + g.ang + ')" style="cursor:move;touch-action:none;">' +
      '<title>' + esc(titulo) + '</title>' +
      '<rect x="' + r1(-half - 10) + '" y="' + r1(hitYTop) + '" width="' + r1(L + 20) + '" height="' + r1(hitYBot - hitYTop) + '" fill="transparent" pointer-events="all"/>' +
      // Parte 6G: recorte amplo (8,4 px) acima de todas as paredes — branco na prancha A4, escuro na tela
      '<line class="dem-ab-recorte" x1="' + r1(-half) + '" y1="0" x2="' + r1(half) + '" y2="0" stroke="' + (modoPrancha ? '#ffffff' : '#0f172a') + '" stroke-width="8.4" stroke-linecap="butt"/>';
    if (ab.tipo === 'porta') {
      var sent = ab.sentido === -1 ? -1 : 1;
      var giro = ab.giro === -1 ? -1 : 1;
      var hx = sent === 1 ? -half : half;
      var ox = sent === 1 ? half : -half;
      var leafY = giro * L;
      var sweep = (sent * giro === 1) ? 0 : 1;
      var corFolha = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#f8fafc');
      var corArco = ehSel ? '#facc15' : (modoPrancha ? '#475569' : '#94a3b8');
      var corBat = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#e2e8f0');
      out += '<line x1="' + r1(-half) + '" y1="-3.4" x2="' + r1(-half) + '" y2="3.4" stroke="' + corBat + '" stroke-width="1.8"/>' +
        '<line x1="' + r1(half) + '" y1="-3.4" x2="' + r1(half) + '" y2="3.4" stroke="' + corBat + '" stroke-width="1.8"/>' +
        '<line x1="' + r1(hx) + '" y1="0" x2="' + r1(hx) + '" y2="' + r1(leafY) + '" stroke="' + corFolha + '" stroke-width="' + (ehSel ? '2.4' : '2') + '"/>' +
        '<path d="M ' + r1(hx) + ' ' + r1(leafY) + ' A ' + r1(L) + ' ' + r1(L) + ' 0 0 ' + sweep + ' ' + r1(ox) + ' 0" ' +
        'fill="none" stroke="' + corArco + '" stroke-width="' + (ehSel ? '1.4' : '1.15') + '" stroke-dasharray="3 2"/>';
    } else if (ab.tipo === 'portao') {
      var dirP = ab.sentido === -1 ? -1 : 1;
      var giroP = ab.giro === -1 ? -1 : 1;
      var corPortao = ehSel ? '#ffd700' : (modoPrancha ? '#d97706' : '#f59e0b');
      var corPilar = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#e2e8f0');
      var corSocFolha = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#f8fafc');
      var corSocArco = ehSel ? '#facc15' : (modoPrancha ? '#475569' : '#94a3b8');
      // Portinha social embutida de 0,80 m (no lado oposto ao sentido de deslizamento)
      var lSoc = Math.max(10, Math.min(0.8 * escala, L * 0.45));
      var hxSoc = dirP === 1 ? (-half + 2) : (half - 2);
      var oxSoc = dirP === 1 ? (hxSoc + lSoc) : (hxSoc - lSoc);
      var leafYSoc = giroP * lSoc;
      var sweepSoc = (dirP * giroP === 1) ? 0 : 1;
      // Seta de deslizamento posicionada na parte principal do portão (fora da portinha social)
      var xCentroMain = dirP === 1 ? ((oxSoc + (half - 2)) / 2) : (((-half + 2) + oxSoc) / 2);
      var meiaSeta = Math.max(8, Math.min(18, (L - lSoc) * 0.28));
      var setaX1 = xCentroMain - dirP * meiaSeta;
      var setaX2 = xCentroMain + dirP * meiaSeta;
      var ponta1 = setaX2 - dirP * 5;
      var ySeta = giroP === 1 ? -6.8 : 6.8;
      out += '<rect x="' + r1(-half - 2) + '" y="-4.5" width="4" height="9" rx="0.8" fill="' + corPilar + '"/>' +
        '<rect x="' + r1(half - 2) + '" y="-4.5" width="4" height="9" rx="0.8" fill="' + corPilar + '"/>' +
        // Trilho + folha do portão de correr
        '<line x1="' + r1(-half + 2) + '" y1="-2.2" x2="' + r1(half - 2) + '" y2="-2.2" stroke="' + corPortao + '" stroke-width="' + (ehSel ? '2.4' : '2') + '"/>' +
        '<line x1="' + r1(-half + 2) + '" y1="2.2" x2="' + r1(half - 2) + '" y2="2.2" stroke="' + corPortao + '" stroke-width="1.3" stroke-dasharray="4 2"/>' +
        // Batente interno da portinha social (0,80 m) + folha e arco 90°
        '<line x1="' + r1(oxSoc) + '" y1="-3.4" x2="' + r1(oxSoc) + '" y2="3.4" stroke="' + corPilar + '" stroke-width="1.6"/>' +
        '<line x1="' + r1(hxSoc) + '" y1="0" x2="' + r1(hxSoc) + '" y2="' + r1(leafYSoc) + '" stroke="' + corSocFolha + '" stroke-width="' + (ehSel ? '2.2' : '1.8') + '"/>' +
        '<path d="M ' + r1(hxSoc) + ' ' + r1(leafYSoc) + ' A ' + r1(lSoc) + ' ' + r1(lSoc) + ' 0 0 ' + sweepSoc + ' ' + r1(oxSoc) + ' 0" ' +
        'fill="none" stroke="' + corSocArco + '" stroke-width="' + (ehSel ? '1.35' : '1.1') + '" stroke-dasharray="3 2"/>' +
        // Seta indicando sentido de correr do portão
        '<line x1="' + r1(setaX1) + '" y1="' + r1(ySeta) + '" x2="' + r1(setaX2) + '" y2="' + r1(ySeta) + '" stroke="' + corPortao + '" stroke-width="1.2"/>' +
        '<polyline points="' + r1(ponta1) + ',' + r1(ySeta - 2.4) + ' ' + r1(setaX2) + ',' + r1(ySeta) + ' ' + r1(ponta1) + ',' + r1(ySeta + 2.4) + '" fill="none" stroke="' + corPortao + '" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (ab.tipo === 'sanfonada') {
      var sentS = ab.sentido === -1 ? -1 : 1;
      var dirS = sentS === 1 ? 1 : -1;
      var startX = sentS === 1 ? -half : half;
      var endX = -startX;
      var spanS = L * 0.68;
      var tipX = startX + dirS * spanS;
      var nDobras = clamp(Math.round(L / 10), 4, 8);
      var stepX = spanS / nDobras;
      var amp = 4.2;
      var pts = [r1(startX) + ',0'];
      for (var di = 0; di < nDobras; di++) {
        var midX = startX + dirS * (di + 0.5) * stepX;
        var peakY = (di % 2 === 0) ? -amp : amp;
        pts.push(r1(midX) + ',' + r1(peakY));
      }
      pts.push(r1(tipX) + ',0');
      var corSanf = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#f8fafc');
      var corBatS = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#e2e8f0');
      var corTrilho = ehSel ? '#facc15' : (modoPrancha ? '#475569' : '#94a3b8');
      out += '<line x1="' + r1(startX) + '" y1="-3.6" x2="' + r1(startX) + '" y2="3.6" stroke="' + corBatS + '" stroke-width="2.4"/>' +
        '<line x1="' + r1(endX) + '" y1="-3.4" x2="' + r1(endX) + '" y2="3.4" stroke="' + corBatS + '" stroke-width="1.6"/>' +
        '<line x1="' + r1(tipX) + '" y1="0" x2="' + r1(endX) + '" y2="0" stroke="' + corTrilho + '" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
        '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + corSanf + '" stroke-width="' + (ehSel ? '2.1' : '1.7') + '" stroke-linejoin="miter" stroke-linecap="round"/>' +
        '<line x1="' + r1(tipX) + '" y1="-2.8" x2="' + r1(tipX) + '" y2="2.8" stroke="' + corSanf + '" stroke-width="1.5"/>';
    } else if (ab.tipo === 'vao') {
      var corVao = ehSel ? '#ffd700' : (modoPrancha ? '#0f172a' : '#e2e8f0');
      out += '<line x1="' + r1(-half) + '" y1="-3.8" x2="' + r1(-half) + '" y2="3.8" stroke="' + corVao + '" stroke-width="2"/>' +
        '<line x1="' + r1(half) + '" y1="-3.8" x2="' + r1(half) + '" y2="3.8" stroke="' + corVao + '" stroke-width="2"/>' +
        '<line x1="' + r1(-half + 1.5) + '" y1="-2.4" x2="' + r1(half - 1.5) + '" y2="-2.4" stroke="' + corVao + '" stroke-opacity="' + (ehSel ? '0.9' : '0.68') + '" stroke-width="1.1" stroke-dasharray="3 2.5"/>' +
        '<line x1="' + r1(-half + 1.5) + '" y1="2.4" x2="' + r1(half - 1.5) + '" y2="2.4" stroke="' + corVao + '" stroke-opacity="' + (ehSel ? '0.9' : '0.68') + '" stroke-width="1.1" stroke-dasharray="3 2.5"/>';
    } else {
      var corJan = ehSel ? '#ffd700' : (modoPrancha ? '#0284c7' : '#38bdf8');
      var corVidro = modoPrancha ? '#0369a1' : '#e0f2fe';
      out += '<line x1="' + r1(-half) + '" y1="-2.1" x2="' + r1(half) + '" y2="-2.1" stroke="' + corJan + '" stroke-width="' + (ehSel ? '1.6' : '1.2') + '"/>' +
        '<line x1="' + r1(-half) + '" y1="2.1" x2="' + r1(half) + '" y2="2.1" stroke="' + corJan + '" stroke-width="' + (ehSel ? '1.6' : '1.2') + '"/>' +
        '<line x1="' + r1(-half) + '" y1="0" x2="' + r1(half) + '" y2="0" stroke="' + corVidro + '" stroke-width="1.2"/>' +
        '<line x1="' + r1(-half) + '" y1="-2.8" x2="' + r1(-half) + '" y2="2.8" stroke="' + corJan + '" stroke-width="1.5"/>' +
        '<line x1="' + r1(half) + '" y1="-2.8" x2="' + r1(half) + '" y2="2.8" stroke="' + corJan + '" stroke-width="1.5"/>';
    }
    out += '</g>';
    return out;
  }

  function exportarLayout(r) {
    var ref = r || ultimoResultadoPlanta;
    if (!ref || !Array.isArray(ref.comodos) || !ref.comodos.length) {
      var salvoLay = lerStorage(ref);
      if (salvoLay && Array.isArray(salvoLay.comodos) && salvoLay.comodos.length) {
        return salvoLay;
      }
    }
    var comodos = (ref && Array.isArray(ref.comodos)) ? ref.comodos.map(function (c, origIdx) {
      var o = (c && c.orig) || {};
      var cid = garantirIdComodo(o);
      return {
        id: cid || null,
        nome: o.nome || '',
        tipo: o.tipo || '',
        ordem: origIdx,
        x: isFinite(parseFloat(o.x)) ? +parseFloat(o.x).toFixed(2) : null,
        y: isFinite(parseFloat(o.y)) ? +parseFloat(o.y).toFixed(2) : null,
        luzPos: clonarPos(o.luzPos),
        luzCmd: o.luzCmd ? String(o.luzCmd).slice(0, 10) : null,
        luzExtras: Array.isArray(o.luzExtras) ? o.luzExtras.filter(Boolean).map(function (le) {
          var rx = parseFloat(le.rx), ry = parseFloat(le.ry);
          return {
            rx: isFinite(rx) ? +clamp(rx, 0.08, 0.92).toFixed(3) : 0.65,
            ry: isFinite(ry) ? +clamp(ry, 0.12, 0.88).toFixed(3) : 0.5,
            cmd: le.cmd ? String(le.cmd).slice(0, 10) : (o.luzCmd ? String(o.luzCmd).slice(0, 10) : 'a')
          };
        }) : null,
        rotuloPos: clonarPos(o.rotuloPos),
        tugsPos: Array.isArray(o.tugsPos) ? (function (arr) {
          var res = [];
          for (var ti = 0; ti < arr.length; ti++) res.push(clonarPos(arr[ti]));
          return res;
        })(o.tugsPos) : null,
        aberturas: Array.isArray(o.aberturas) ? o.aberturas.map(normalizarAbertura).filter(Boolean) : null
      };
    }) : [];
    var tues = (ref && Array.isArray(ref.tues)) ? ref.tues.map(function (t) {
      var o = (t && t.orig) || {};
      return {
        nome: o.nome || '',
        x: isFinite(parseFloat(o.x)) ? +parseFloat(o.x).toFixed(4) : null,
        y: isFinite(parseFloat(o.y)) ? +parseFloat(o.y).toFixed(4) : null,
        alt: ALTURAS_TOM[o.alt] ? o.alt : null
      };
    }) : [];
    var qdc = (ref && ref.qdcPos && isFinite(parseFloat(ref.qdcPos.x)) && isFinite(parseFloat(ref.qdcPos.y)))
      ? { x: +parseFloat(ref.qdcPos.x).toFixed(2), y: +parseFloat(ref.qdcPos.y).toFixed(2) }
      : (qdcPosMem ? { x: +qdcPosMem.x.toFixed(2), y: +qdcPosMem.y.toFixed(2) } : null);
    var legenda = (ref && ref.legendaPos && isFinite(parseFloat(ref.legendaPos.x)) && isFinite(parseFloat(ref.legendaPos.y)))
      ? { x: +parseFloat(ref.legendaPos.x).toFixed(2), y: +parseFloat(ref.legendaPos.y).toFixed(2) }
      : (legendaPosMem ? { x: +legendaPosMem.x.toFixed(2), y: +legendaPosMem.y.toFixed(2) } : null);
    var intsSrc = (ref && Array.isArray(ref.interruptores)) ? ref.interruptores : interruptoresMem;
    var interruptores = Array.isArray(intsSrc) ? intsSrc.filter(Boolean).map(function (it) {
      return {
        id: it.id || null,
        tipo: TIPOS_INT[it.tipo] ? it.tipo : 'simples',
        cmd: String(it.cmd || 'a').slice(0, 10),
        circ: String(it.circ || ''),
        origIdx: isFinite(parseInt(it.origIdx, 10)) ? parseInt(it.origIdx, 10) : undefined,
        parede: it.parede || '',
        auto: !!it.auto,
        x: isFinite(parseFloat(it.x)) ? +parseFloat(it.x).toFixed(3) : 0,
        y: isFinite(parseFloat(it.y)) ? +parseFloat(it.y).toFixed(3) : 0
      };
    }) : [];
    var auxSrc = (ref && Array.isArray(ref.caixasAuxiliares)) ? ref.caixasAuxiliares : caixasAuxMem;
    var caixasAuxiliares = Array.isArray(auxSrc) ? auxSrc.filter(Boolean).map(function (ax) {
      return {
        id: String(ax.id || 'AUX_0'),
        paiId: String(ax.paiId || 'LUZ_0'),
        origIdx: isFinite(parseInt(ax.origIdx, 10)) ? parseInt(ax.origIdx, 10) : 0,
        nome: String(ax.nome || ('Auxiliar ' + (ax.paiId || 'LUZ_0'))),
        x: isFinite(parseFloat(ax.x)) ? +parseFloat(ax.x).toFixed(3) : 0.5,
        y: isFinite(parseFloat(ax.y)) ? +parseFloat(ax.y).toFixed(3) : 0.5
      };
    }) : [];
    return { qdc: qdc, legenda: legenda, conduites: mostrarConduites, fios: mostrarFios, nomes: mostrarNomes, interruptores: interruptores, caixasAuxiliares: caixasAuxiliares, comodos: comodos, tues: tues };
  }

  function salvarLayout(r) {
    var lay = exportarLayout(r);
    // Proteção contra sobrescrita acidental: não grava layout vazio por cima de dados válidos
    if (!lay.comodos.length && !lay.interruptores.length) return lay;
    var anterior = lerStorage(r);
    if (anterior) {
      // Preserva TUEs salvas anteriormente se o formulário atual ainda não as recarregou
      if (!lay.tues.length && Array.isArray(anterior.tues) && anterior.tues.length) {
        lay.tues = anterior.tues;
      }
      if (!lay.qdc && anterior.qdc) lay.qdc = anterior.qdc;
      if (!lay.legenda && anterior.legenda) lay.legenda = anterior.legenda;
    }
    gravarStorage(lay, r);
    return lay;
  }

  function aplicarLayout(r, lay) {
    if (!r || !lay || typeof lay !== 'object') return false;
    var aplicou = false;
    if (lay.qdc && isFinite(parseFloat(lay.qdc.x)) && isFinite(parseFloat(lay.qdc.y))) {
      qdcPosMem = { x: +parseFloat(lay.qdc.x).toFixed(2), y: +parseFloat(lay.qdc.y).toFixed(2) };
      r.qdcPos = { x: qdcPosMem.x, y: qdcPosMem.y };
      aplicou = true;
    }
    if (lay.legenda && isFinite(parseFloat(lay.legenda.x)) && isFinite(parseFloat(lay.legenda.y))) {
      legendaPosMem = { x: +parseFloat(lay.legenda.x).toFixed(2), y: +parseFloat(lay.legenda.y).toFixed(2) };
      r.legendaPos = { x: legendaPosMem.x, y: legendaPosMem.y };
      aplicou = true;
    }
    if (typeof lay.conduites === 'boolean') {
      mostrarConduites = lay.conduites;
      aplicou = true;
    }
    if (typeof lay.fios === 'boolean') {
      mostrarFios = lay.fios;
      aplicou = true;
    }
    if (typeof lay.nomes === 'boolean') {
      mostrarNomes = lay.nomes;
      aplicou = true;
    }
    if (Array.isArray(lay.interruptores)) {
      interruptoresMem = lay.interruptores.filter(Boolean).map(function (it) {
        return {
          id: it.id || null,
          tipo: TIPOS_INT[it.tipo] ? it.tipo : 'simples',
          cmd: String(it.cmd || 'a').slice(0, 10),
          circ: String(it.circ || ''),
          origIdx: isFinite(parseInt(it.origIdx, 10)) ? parseInt(it.origIdx, 10) : undefined,
          parede: it.parede || '',
          auto: !!it.auto,
          x: isFinite(parseFloat(it.x)) ? +parseFloat(it.x).toFixed(3) : 0,
          y: isFinite(parseFloat(it.y)) ? +parseFloat(it.y).toFixed(3) : 0
        };
      });
      r.interruptores = interruptoresMem;
      if (interruptoresMem.length) aplicou = true;
    }
    if (Array.isArray(r.comodos) && Array.isArray(lay.comodos)) {
      // Casamento lay.comodos x r.comodos:
      // Critério preferencial: id estável do cômodo (`c.orig.id === lc.id`).
      // Fallback principal: nome + tipo normalizados.
      // Critério secundário (desempate quando há dois cômodos com mesmo nome + tipo):
      // ordem original preservada (campo `ordem` do layout salvo ou índice no array, respeitando a ordem relativa sem reuso).
      var usadosLayComodos = Object.create(null);
      var normNomeCom = function (v) { return String(v || '').trim().toLowerCase(); };
      var normTipoCom = function (v) { return String(v || '').trim().toLowerCase(); };
      var normIdCom = function (v) { return (v !== undefined && v !== null) ? String(v).trim() : ''; };
      var escolherMelhorCand = function (cands) {
        if (!cands.length) return -1;
        if (cands.length === 1) return cands[0];
        // Critério secundário estável: preserva a ordem relativa original (menor `ordem` ainda não utilizada)
        var melhorIdx = cands[0];
        var melhorOrd = Infinity;
        for (var ci = 0; ci < cands.length; ci++) {
          var jCand = cands[ci];
          var itemCand = lay.comodos[jCand];
          var ordCand = (itemCand && isFinite(parseInt(itemCand.ordem, 10))) ? parseInt(itemCand.ordem, 10) : jCand;
          if (ordCand < melhorOrd) {
            melhorOrd = ordCand;
            melhorIdx = jCand;
          }
        }
        return melhorIdx;
      };

      r.comodos.forEach(function (c, idx) {
        if (!c || !c.orig) return;
        var idAlvo = normIdCom(c.orig.id);
        var nmAlvo = normNomeCom(c.orig.nome);
        var tpAlvo = normTipoCom(c.orig.tipo);
        var matchIdx = -1;

        // 0) Critério preferencial: id estável do cômodo
        if (idAlvo) {
          for (var j0 = 0; j0 < lay.comodos.length; j0++) {
            if (usadosLayComodos[j0] || !lay.comodos[j0]) continue;
            if (normIdCom(lay.comodos[j0].id) === idAlvo) {
              matchIdx = j0;
              break;
            }
          }
        }

        // 1) Fallback principal: nome + tipo
        if (matchIdx < 0) {
          var candsNT = [];
          for (var j = 0; j < lay.comodos.length; j++) {
            if (usadosLayComodos[j] || !lay.comodos[j]) continue;
            var lc = lay.comodos[j];
            var lNm = normNomeCom(lc.nome);
            var lTp = normTipoCom(lc.tipo);
            if (lNm === nmAlvo && lTp && lTp === tpAlvo) {
              candsNT.push(j);
            }
          }
          matchIdx = escolherMelhorCand(candsNT);
        }

        // 2) Compatibilidade com layouts legados que não gravavam `tipo`: casa por nome
        if (matchIdx < 0 && nmAlvo) {
          var candsNome = [];
          for (var j2 = 0; j2 < lay.comodos.length; j2++) {
            if (usadosLayComodos[j2] || !lay.comodos[j2]) continue;
            var lc2 = lay.comodos[j2];
            if (normNomeCom(lc2.nome) === nmAlvo && !normTipoCom(lc2.tipo)) {
              candsNome.push(j2);
            }
          }
          matchIdx = escolherMelhorCand(candsNome);
        }

        // 3) Último fallback: mesmo índice (somente se ainda não usado e sem conflito de tipo)
        if (matchIdx < 0 && !usadosLayComodos[idx] && lay.comodos[idx]) {
          var lcIdx = lay.comodos[idx];
          var lTpIdx = normTipoCom(lcIdx.tipo);
          if (!lTpIdx || !tpAlvo || lTpIdx === tpAlvo) {
            matchIdx = idx;
          }
        }

        if (matchIdx < 0) {
          garantirIdComodo(c.orig);
          return;
        }
        usadosLayComodos[matchIdx] = true;
        var src = lay.comodos[matchIdx];
        if (!src) return;
        if (!idAlvo && normIdCom(src.id)) {
          try { c.orig.id = normIdCom(src.id); } catch (_) {}
        } else {
          garantirIdComodo(c.orig);
        }
        if (src.x !== null && src.x !== undefined && isFinite(parseFloat(src.x))) { c.orig.x = +parseFloat(src.x).toFixed(2); aplicou = true; }
        if (src.y !== null && src.y !== undefined && isFinite(parseFloat(src.y))) { c.orig.y = +parseFloat(src.y).toFixed(2); aplicou = true; }
        if (src.luzPos) { c.orig.luzPos = clonarPos(src.luzPos); aplicou = true; }
        if (src.luzCmd) { c.orig.luzCmd = String(src.luzCmd).slice(0, 10); aplicou = true; }
        if (Array.isArray(src.luzExtras)) {
          c.orig.luzExtras = src.luzExtras.filter(Boolean).map(function (le) {
            var rx = parseFloat(le.rx), ry = parseFloat(le.ry);
            return {
              rx: isFinite(rx) ? +clamp(rx, 0.08, 0.92).toFixed(3) : 0.65,
              ry: isFinite(ry) ? +clamp(ry, 0.12, 0.88).toFixed(3) : 0.5,
              cmd: le.cmd ? String(le.cmd).slice(0, 10) : 'a'
            };
          });
          if (c.orig.luzExtras.length) aplicou = true;
        }
        if (src.rotuloPos) { c.orig.rotuloPos = clonarPos(src.rotuloPos); aplicou = true; }
        if (Array.isArray(src.tugsPos)) {
          var tugsRest = [];
          for (var ti2 = 0; ti2 < src.tugsPos.length; ti2++) tugsRest.push(clonarPos(src.tugsPos[ti2]));
          c.orig.tugsPos = tugsRest;
          aplicou = true;
        }
        if (Array.isArray(src.aberturas)) { c.orig.aberturas = src.aberturas.map(normalizarAbertura).filter(Boolean); aplicou = true; }
      });
    }
    if (Array.isArray(r.tues) && Array.isArray(lay.tues)) {
      r.tues.forEach(function (t, idx) {
        if (!t || !t.orig) return;
        var src = lay.tues[idx];
        if (!src || (src.nome && t.orig.nome && src.nome !== t.orig.nome)) {
          src = null;
          for (var j = 0; j < lay.tues.length; j++) {
            if (lay.tues[j] && lay.tues[j].nome === t.orig.nome) { src = lay.tues[j]; break; }
          }
        }
        if (!src) return;
        if (src.x !== null && src.x !== undefined && isFinite(parseFloat(src.x))) { t.orig.x = +parseFloat(src.x).toFixed(4); aplicou = true; }
        if (src.y !== null && src.y !== undefined && isFinite(parseFloat(src.y))) { t.orig.y = +parseFloat(src.y).toFixed(4); aplicou = true; }
        if (ALTURAS_TOM[src.alt]) { t.orig.alt = src.alt; aplicou = true; }
      });
    }
    if (Array.isArray(lay.caixasAuxiliares)) {
      caixasAuxMem = lay.caixasAuxiliares.filter(Boolean).map(function (ax, ai) {
        return {
          id: String(ax.id || ('AUX_' + ai)),
          paiId: String(ax.paiId || 'LUZ_0'),
          origIdx: isFinite(parseInt(ax.origIdx, 10)) ? parseInt(ax.origIdx, 10) : 0,
          nome: String(ax.nome || ('Auxiliar ' + (ax.paiId || 'LUZ_0'))),
          x: isFinite(parseFloat(ax.x)) ? +parseFloat(ax.x).toFixed(3) : 0.5,
          y: isFinite(parseFloat(ax.y)) ? +parseFloat(ax.y).toFixed(3) : 0.5
        };
      });
      r.caixasAuxiliares = caixasAuxMem;
      if (caixasAuxMem.length) aplicou = true;
    }
    return aplicou;
  }

  function restaurarLayout(r) {
    var lay = lerStorage(r);
    if (!lay) return false;
    return aplicarLayout(r, lay);
  }

  function salvarBackupLayout(r) {
    var snap = exportarLayout(r);
    if (!layoutTemDados(snap)) {
      snap = lerStorage(r);
    }
    if (!layoutTemDados(snap)) return false;
    snap.salvoEm = new Date().toISOString();
    return gravarBackupStorage(snap, r);
  }

  function restaurarBackupLayout(r) {
    var bak = lerBackupStorage(r);
    if (!bak) return false;
    itemSel = null;
    hidratouMemoria = true;
    var ok = aplicarLayout(r, bak);
    if (ok) {
      salvarLayout(r);
    }
    return ok;
  }

  function limparLayout(r) {
    qdcPosMem = null;
    legendaPosMem = null;
    interruptoresMem = [];
    caixasAuxMem = [];
    intTipoSel = 'simples';
    intCmdSel = 'a';
    mostrarConduites = true;
    mostrarFios = true;
    mostrarNomes = true;
    itemSel = null;
    hidratouMemoria = true;
    if (r) {
      delete r.qdcPos;
      delete r.legendaPos;
      delete r.interruptores;
      delete r.caixasAuxiliares;
      if (Array.isArray(r.comodos)) {
        r.comodos.forEach(function (c) {
          if (c && c.orig) {
            delete c.orig.x; delete c.orig.y;
            delete c.orig.luzPos; delete c.orig.luzCmd; delete c.orig.luzExtras; delete c.orig.rotuloPos; delete c.orig.tugsPos; delete c.orig.aberturas;
          }
        });
      }
      if (Array.isArray(r.tues)) {
        r.tues.forEach(function (t) {
          if (t && t.orig) { delete t.orig.x; delete t.orig.y; delete t.orig.alt; }
        });
      }
    }
    removerStorage(r);
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function num(v, def) {
    var n = parseFloat(v);
    return isFinite(n) ? n : (def === undefined ? 0 : def);
  }

  function fmt(n, dec) {
    return num(n, 0).toLocaleString('pt-BR', {
      minimumFractionDigits: dec || 0,
      maximumFractionDigits: dec || 0
    });
  }

  function r1(n) { return Math.round(n * 10) / 10; }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function quebrarTexto(texto, maxChars, maxLinhas) {
    var palavras = String(texto || '').split(/\s+/).filter(Boolean);
    var linhas = [], atual = '';
    palavras.forEach(function (p) {
      if ((atual + ' ' + p).trim().length <= maxChars) {
        atual = (atual + ' ' + p).trim();
      } else {
        if (atual) linhas.push(atual);
        atual = p;
      }
    });
    if (atual) linhas.push(atual);
    if (linhas.length > maxLinhas) {
      linhas = linhas.slice(0, maxLinhas);
      var ult = linhas[maxLinhas - 1];
      linhas[maxLinhas - 1] = (ult.length > maxChars - 1 ? ult.slice(0, maxChars - 1) : ult) + '…';
    }
    return linhas;
  }

  function linha(x1, y1, x2, y2, extra) {
    return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) +
      '" stroke="currentColor" stroke-width="1.6"' + (extra || '') + '/>';
  }

  function texto(x, y, t, opts) {
    opts = opts || {};
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="' + (opts.anchor || 'middle') +
      '" font-size="' + (opts.fs || 11) + '" font-weight="' + (opts.b ? 700 : 400) +
      '" fill="' + (opts.fill || 'currentColor') + '">' + esc(t) + '</text>';
  }

  function caixa(x, y, w, h, linhas, stroke) {
    var s = '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) +
      '" rx="6" fill="' + FILL_CAIXA + '" stroke="' + (stroke || 'currentColor') + '" stroke-width="1.5"/>';
    var lh = 13;
    var ty = y + (h - linhas.length * lh) / 2 + 10;
    linhas.forEach(function (l, i) {
      s += texto(x + w / 2, ty + i * lh, l.t, { fs: l.fs, b: l.b, fill: l.fill });
    });
    return s;
  }

  function vazio(msg) {
    return '<div style="padding:14px;text-align:center;opacity:.75;font-size:13px;">' + esc(msg) + '</div>';
  }

  function mapearCircuitos(r) {
    return obterMotorRoteamento().mapearCircuitos(r);
  }

  function obterInfoConcessionaria(r) {
    var enelObj = (r && r.enel && typeof r.enel === 'object') ? r.enel
      : (r && r.concessionaria && typeof r.concessionaria === 'object') ? r.concessionaria
      : (r && r.rede && typeof r.rede === 'object') ? r.rede
      : {};
    var nomeCustom = '';
    if (r) {
      if (typeof r.rede === 'string' && r.rede.trim()) nomeCustom = r.rede.trim();
      else if (r.rede && typeof r.rede === 'object' && r.rede.nome) nomeCustom = String(r.rede.nome).trim();
      else if (typeof r.concessionaria === 'string' && r.concessionaria.trim()) nomeCustom = r.concessionaria.trim();
      else if (r.concessionaria && typeof r.concessionaria === 'object' && r.concessionaria.nome) nomeCustom = String(r.concessionaria.nome).trim();
      else if (typeof r.enel === 'string' && r.enel.trim()) nomeCustom = r.enel.trim();
      else if (enelObj.concessionaria || enelObj.nome || enelObj.rede) {
        nomeCustom = String(enelObj.concessionaria || enelObj.nome || enelObj.rede).trim();
      }
    }
    var tituloRede = 'REDE ENEL CEARÁ';
    var nomeCurto = 'Enel';
    if (nomeCustom) {
      var semPrefixo = nomeCustom.replace(/^rede\s+/i, '').trim() || nomeCustom;
      tituloRede = /^rede\s+/i.test(nomeCustom) ? nomeCustom.toUpperCase() : ('REDE ' + nomeCustom.toUpperCase());
      nomeCurto = semPrefixo;
    }
    return {
      dados: enelObj,
      tituloRede: tituloRede,
      nomeCurto: nomeCurto
    };
  }

  function circuitoDoComodo(tipo, mapa) {
    if (tipo === 'cozinha') return mapa.cozinha;
    if (tipo === 'servico') return mapa.servico;
    if (tipo === 'banheiro') return mapa.banheiro;
    return mapa.seca;
  }

  function vaDaTug(tipo, idx) {
    return root.ProjetoEletricoModelo.vaDaTug(tipo, idx);
  }

  function orientacaoParede(rx, ry, largM, compM, w, h, halfLbl) {
    return obterMotorRoteamento().orientacaoParede(rx, ry, largM, compM, w, h, halfLbl);
  }

  var QDC_REC_PAREDE = 6;   // 4,5 px (meia espessura do símbolo 9 px) + 1,5 px (meia linha da parede 2,6 px)
  var QDC_REC_CANTO = 11.5; // 10 px (meio comprimento do símbolo 20 px) + 1,5 px (meia linha da parede)

  function orientacaoQdc(qx, qy, salas, halfLbl) {
    var hl = halfLbl || 22;
    var list = Array.isArray(salas) ? salas : [];
    // 1) Prioriza estritamente o cômodo que contém (qx, qy) para não confundir com o ambiente vizinho
    var salaDentro = null;
    for (var i = 0; i < list.length; i++) {
      var sl = list[i];
      if (qx >= sl.x && qx <= sl.x + sl.w && qy >= sl.y && qy <= sl.y + sl.h) {
        salaDentro = sl;
        break;
      }
    }
    if (salaDentro) {
      var o = orientacaoParede((qx - salaDentro.x) / salaDentro.w, (qy - salaDentro.y) / salaDentro.h,
        salaDentro.lm, salaDentro.cm, salaDentro.w, salaDentro.h, hl);
      if (o.parede === 'base') return { parede: 'base', ang: 0,   lx: o.lx, ly: -8.5, anchor: o.anchor, sala: salaDentro };
      if (o.parede === 'topo') return { parede: 'topo', ang: 180, lx: o.lx, ly: 13.5, anchor: o.anchor, sala: salaDentro };
      if (o.parede === 'esq')  return { parede: 'esq',  ang: 90,  lx: 9.5,  ly: 2.8,  anchor: 'start',  sala: salaDentro };
      return { parede: 'dir', ang: -90, lx: -9.5, ly: 2.8, anchor: 'end', sala: salaDentro };
    }
    // 2) Fora de todos os cômodos: busca o segmento de parede mais próximo
    var melhor = null, bestD = Infinity;
    for (var j = 0; j < list.length; j++) {
      var s = list[j];
      var cx = clamp(qx, s.x, s.x + s.w);
      var cy = clamp(qy, s.y, s.y + s.h);
      var cands = [
        { p: 'topo', d: Math.hypot(qx - cx, qy - s.y),         ang: 0,   lx: 0,    ly: -8.5, anchor: 'middle' },
        { p: 'base', d: Math.hypot(qx - cx, qy - (s.y + s.h)), ang: 180, lx: 0,    ly: 13.5, anchor: 'middle' },
        { p: 'esq',  d: Math.hypot(qx - s.x, qy - cy),         ang: -90, lx: -9.5, ly: 2.8,  anchor: 'end'    },
        { p: 'dir',  d: Math.hypot(qx - (s.x + s.w), qy - cy), ang: 90,  lx: 9.5,  ly: 2.8,  anchor: 'start'  }
      ];
      for (var k = 0; k < cands.length; k++) {
        if (cands[k].d < bestD) { bestD = cands[k].d; melhor = cands[k]; }
      }
    }
    if (melhor) return { parede: melhor.p, ang: melhor.ang, lx: melhor.lx, ly: melhor.ly, anchor: melhor.anchor, sala: null };
    return { parede: 'base', ang: 0, lx: 0, ly: -8.5, anchor: 'middle', sala: null };
  }

  function ajustarQdcFaceInterna(rawQx, rawQy, salas, escala, aplicarSnap) {
    var list = Array.isArray(salas) ? salas : [];
    var tolQ = clamp((escala || 75) * 0.18, 7, 14);
    var passoQ = Math.max(2, (escala || 75) * 0.05);
    var nx = rawQx, ny = rawQy, guiaQx = null, guiaQy = null;

    // Identifica o cômodo que contém o ponteiro (face interna)
    var sl = null;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (rawQx >= s.x && rawQx <= s.x + s.w && rawQy >= s.y && rawQy <= s.y + s.h) {
        sl = s;
        break;
      }
    }

    if (sl) {
      if (aplicarSnap) {
        var alvoE = sl.x + QDC_REC_PAREDE;
        var alvoD = sl.x + sl.w - QDC_REC_PAREDE;
        var alvoT = sl.y + QDC_REC_PAREDE;
        var alvoB = sl.y + sl.h - QDC_REC_PAREDE;
        var dE = Math.abs(rawQx - alvoE), dD = Math.abs(rawQx - alvoD);
        var dT = Math.abs(rawQy - alvoT), dB = Math.abs(rawQy - alvoB);
        var minH = Math.min(dE, dD), minV = Math.min(dT, dB);
        if (minH <= tolQ && minH <= minV) {
          nx = dE <= dD ? alvoE : alvoD;
          guiaQx = dE <= dD ? sl.x : (sl.x + sl.w);
          ny = Math.round(rawQy / passoQ) * passoQ;
        } else if (minV <= tolQ) {
          ny = dT <= dB ? alvoT : alvoB;
          guiaQy = dT <= dB ? sl.y : (sl.y + sl.h);
          nx = Math.round(rawQx / passoQ) * passoQ;
        } else {
          nx = Math.round(rawQx / passoQ) * passoQ;
          ny = Math.round(rawQy / passoQ) * passoQ;
        }
      }
      // Garante que todo o corpo do QDC (H ou V) fique 100% dentro da face interna das 4 paredes do cômodo
      var ori = orientacaoQdc(nx, ny, [sl], 22);
      var ehVert = (ori.parede === 'esq' || ori.parede === 'dir');
      var recX = Math.min(ehVert ? QDC_REC_PAREDE : QDC_REC_CANTO, sl.w / 2);
      var recY = Math.min(ehVert ? QDC_REC_CANTO : QDC_REC_PAREDE, sl.h / 2);
      nx = clamp(nx, sl.x + recX, sl.x + sl.w - recX);
      ny = clamp(ny, sl.y + recY, sl.y + sl.h - recY);
      return { x: nx, y: ny, guiaX: guiaQx, guiaY: guiaQy };
    }

    // Fora dos cômodos: encaixe suave pelo lado externo com a mesma folga de 6 px (sem invadir a parede)
    if (aplicarSnap) {
      var bestDxQ = tolQ + 1, snapQx = null;
      var bestDyQ = tolQ + 1, snapQy = null;
      for (var j = 0; j < list.length; j++) {
        var sq = list[j];
        if (rawQy >= sq.y - tolQ && rawQy <= sq.y + sq.h + tolQ) {
          var extE = sq.x - QDC_REC_PAREDE, extD = sq.x + sq.w + QDC_REC_PAREDE;
          if (Math.abs(rawQx - extE) <= tolQ && Math.abs(rawQx - extE) < bestDxQ) { bestDxQ = Math.abs(rawQx - extE); snapQx = extE; guiaQx = sq.x; }
          if (Math.abs(rawQx - extD) <= tolQ && Math.abs(rawQx - extD) < bestDxQ) { bestDxQ = Math.abs(rawQx - extD); snapQx = extD; guiaQx = sq.x + sq.w; }
        }
        if (rawQx >= sq.x - tolQ && rawQx <= sq.x + sq.w + tolQ) {
          var extT = sq.y - QDC_REC_PAREDE, extB = sq.y + sq.h + QDC_REC_PAREDE;
          if (Math.abs(rawQy - extT) <= tolQ && Math.abs(rawQy - extT) < bestDyQ) { bestDyQ = Math.abs(rawQy - extT); snapQy = extT; guiaQy = sq.y; }
          if (Math.abs(rawQy - extB) <= tolQ && Math.abs(rawQy - extB) < bestDyQ) { bestDyQ = Math.abs(rawQy - extB); snapQy = extB; guiaQy = sq.y + sq.h; }
        }
      }
      nx = Math.max(QDC_REC_PAREDE, snapQx !== null ? snapQx : Math.round(rawQx / passoQ) * passoQ);
      ny = Math.max(QDC_REC_PAREDE, snapQy !== null ? snapQy : Math.round(rawQy / passoQ) * passoQ);
    }
    return { x: nx, y: ny, guiaX: guiaQx, guiaY: guiaQy };
  }

  /* ===================== ROTEAMENTO AUTOMÁTICO DE CONDUÍTES ================= */
  function obterMotorRoteamento() {
    if (!root.ProjetoEletricoRoteamento) {
      throw new Error('ProjetoEletricoRoteamento deve ser carregado antes de planta-demanda.js');
    }
    return root.ProjetoEletricoRoteamento;
  }

  function posPadraoTug(i, total, w, h) {
    return obterMotorRoteamento().posPadraoTug(i, total, w, h);
  }

  function corCircuitoConduite(tag, tipo, idx) {
    return obterMotorRoteamento().corCircuitoConduite(tag, tipo, idx);
  }

  function segInterceptaCaixa(x1, y1, x2, y2, bx1, by1, bx2, by2) {
    return obterMotorRoteamento().segInterceptaCaixa(x1, y1, x2, y2, bx1, by1, bx2, by2);
  }

  function dimensionarEletrodutoTrecho(circsInfo, mapaCabos, tagIlum) {
    return obterMotorRoteamento().dimensionarEletrodutoTrecho(circsInfo, mapaCabos, tagIlum);
  }

  function formatarBlocoEletrodutosResumo(resumo) {
    if (ultimoRoteamento && root.ProjetoEletricoRoteamento) {
      return root.ProjetoEletricoRoteamento.formatarBlocoQuantitativo(ultimoRoteamento);
    }
    if (!resumo || !resumo.metrosTotais || resumo.metrosTotais <= 0) return '';
    return '\n〰 ELETRODUTOS NA PLANTA\n• Total oficial em planta: ' + fmt(resumo.metrosTotais, 2) + ' m';
  }

  /**
   * Fase 2: Leitor puro de ProjetoEletricoRoteamento.rotearPlanta(ctx).
   * Não calcula ocupação, portas nem condutores — apenas desenha o SVG
   * a partir dos dados retornados pelo módulo puro de roteamento.
   */
  function rotearConduitesSvg(ctx) {
    var rot = obterMotorRoteamento().rotearPlanta(ctx);
    var luminarias = ctx.luminarias || [];
    var salas = ctx.salas || [];
    var textosComodos = ctx.textosComodos || [];
    var aberturas = ctx.aberturas || [];
    var derivacoes = ctx.derivacoes || [];
    var qdcCaixa = ctx.qdcCaixa || null;
    var qdcBadgeCaixa = ctx.qdcBadgeCaixa || null;
    var cor = ctx.cor || '#f59e0b';
    var tag = ctx.tag || 'C1';
    var qdc = ctx.qdc;

    if (!rot || !rot.trechos || !rot.trechos.length) {
      return {
        svg: '',
        metrosTotais: 0,
        porCircuito: [],
        porBitola: [],
        redeIluminacao: rot ? rot.redeIluminacao : null,
        roteamento: rot
      };
    }

    var trechosDesenhados = [];
    for (var ti0 = 0; ti0 < rot.trechos.length; ti0++) {
      var pts0 = rot.trechos[ti0].caminho || [];
      for (var si0 = 1; si0 < pts0.length; si0++) {
        var p1 = pts0[si0 - 1], p2 = pts0[si0];
        trechosDesenhados.push({
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          ehH: Math.abs(p2.y - p1.y) < 0.25,
          minX: Math.min(p1.x, p2.x), maxX: Math.max(p1.x, p2.x),
          minY: Math.min(p1.y, p2.y), maxY: Math.max(p1.y, p2.y)
        });
      }
    }
    var obstsCruzamentos = rot.obstsCruzamentos || [];
    var caixasSimbCond = [];

    // Obstáculos fixos separados por severidade: textos de cômodos, luminárias e rótulos NUNCA devem ser cobertos
    var obstsTextos = textosComodos.slice();
    if (qdcBadgeCaixa) obstsTextos.push(qdcBadgeCaixa);
    var obstsRotulosPts = [];
    var obstsAbertQdc = aberturas.slice();
    if (qdcCaixa) obstsAbertQdc.push(qdcCaixa);
    if (qdcBadgeCaixa) obstsAbertQdc.push(qdcBadgeCaixa);
    var obstsLuminarias = [];
    for (var lsf = 0; lsf < luminarias.length; lsf++) {
      var l0f = luminarias[lsf];
      var r0f = (l0f.raio || 15) + 8;
      obstsLuminarias.push({ x1: l0f.x - r0f, y1: l0f.y - r0f, x2: l0f.x + r0f, y2: l0f.y + r0f });
    }
    for (var dsf = 0; dsf < derivacoes.length; dsf++) {
      var d0f = derivacoes[dsf];
      if (!d0f) continue;
      obstsRotulosPts.push({ x1: d0f.x - 10, y1: d0f.y - 10, x2: d0f.x + 10, y2: d0f.y + 10 });
      if (d0f.rotCaixa) {
        obstsRotulosPts.push({
          x1: d0f.rotCaixa.x1 - 4,
          y1: d0f.rotCaixa.y1 - 4,
          x2: d0f.rotCaixa.x2 + 4,
          y2: d0f.rotCaixa.y2 + 4
        });
      }
    }
    var paredesSegs = [];
    for (var psi = 0; psi < salas.length; psi++) {
      var slP = salas[psi];
      paredesSegs.push(
        { x1: slP.x, y1: slP.y, x2: slP.x + slP.w, y2: slP.y },
        { x1: slP.x, y1: slP.y + slP.h, x2: slP.x + slP.w, y2: slP.y + slP.h },
        { x1: slP.x, y1: slP.y, x2: slP.x, y2: slP.y + slP.h },
        { x1: slP.x + slP.w, y1: slP.y, x2: slP.x + slP.w, y2: slP.y + slP.h }
      );
    }

    function pontoDentroSalas(px, py) {
      for (var i = 0; i < salas.length; i++) {
        var sl = salas[i];
        if (px >= sl.x + 3 && px <= sl.x + sl.w - 3 && py >= sl.y + 3 && py <= sl.y + sl.h - 3) return true;
      }
      return false;
    }

    function caixaDentroDaPlanta(b) {
      if (!salas.length) return true;
      return pontoDentroSalas(b.x1, b.y1) &&
        pontoDentroSalas(b.x2, b.y1) &&
        pontoDentroSalas(b.x1, b.y2) &&
        pontoDentroSalas(b.x2, b.y2) &&
        pontoDentroSalas((b.x1 + b.x2) * 0.5, (b.y1 + b.y2) * 0.5);
    }

    var pedidosCondutores = [];

    function caixaSobreposta(a, b) {
      return !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
    }

    var caixasRotulosCirc = [];

    // Verificador anti-colisão compartilhado por tentarPosicionarRotuloCirc e pelos demais rótulos (FNT, etc.)
    function boxColideAntiColisao(box, opts) {
      opts = opts || {};
      for (var c1 = 0; c1 < caixasRotulosCirc.length; c1++) {
        if (caixaSobreposta(box, caixasRotulosCirc[c1])) return true;
      }
      for (var c1b = 0; c1b < caixasSimbCond.length; c1b++) {
        if (caixaSobreposta(box, caixasSimbCond[c1b])) return true;
      }
      for (var c2 = 0; c2 < obstsLuminarias.length; c2++) {
        if (caixaSobreposta(box, obstsLuminarias[c2])) return true;
      }
      for (var c3 = 0; c3 < obstsTextos.length; c3++) {
        if (caixaSobreposta(box, obstsTextos[c3])) return true;
      }
      for (var c4 = 0; c4 < obstsRotulosPts.length; c4++) {
        if (caixaSobreposta(box, obstsRotulosPts[c4])) return true;
      }
      for (var c4b = 0; c4b < obstsCruzamentos.length; c4b++) {
        if (caixaSobreposta(box, obstsCruzamentos[c4b])) return true;
      }
      if (!opts.relaxarBorda) {
        for (var c5 = 0; c5 < obstsAbertQdc.length; c5++) {
          if (caixaSobreposta(box, obstsAbertQdc[c5])) return true;
        }
      }
      if (opts.checarTrechos) {
        for (var c6 = 0; c6 < trechosDesenhados.length; c6++) {
          var tr = trechosDesenhados[c6];
          if (segInterceptaCaixa(tr.x1, tr.y1, tr.x2, tr.y2, box.x1, box.y1, box.x2, box.y2)) return true;
        }
      }
      return false;
    }

    function desenharSimboloCondutores(pts, circsInfo, arco, opts) {
      opts = opts || {};
      var segsListaExt = Array.isArray(opts.segsLista) && opts.segsLista.length ? opts.segsLista : null;
      if (!segsListaExt && (!pts || pts.length < 2) && !arco) return '';
      if (!circsInfo || !circsInfo.length) return '';

      // Pontos de ancoragem candidatos: prioriza o meio (0.5) do trecho reto mais longo da corrida inteira
      var ancoras = [];
      if (arco) {
        var frArc = [0.5, 0.36, 0.64, 0.24, 0.76];
        for (var fa = 0; fa < frArc.length; fa++) {
          var tA = frArc[fa];
          var mtA = 1 - tA;
          ancoras.push({
            x: mtA * mtA * arco.p0.x + 2 * mtA * tA * arco.c.x + tA * tA * arco.p1.x,
            y: mtA * mtA * arco.p0.y + 2 * mtA * tA * arco.c.y + tA * tA * arco.p1.y,
            penAnc: fa === 0 ? 0 : (fa <= 2 ? 2 : 5)
          });
        }
      } else {
        var segsCand = [];
        if (segsListaExt) {
          for (var sx = 0; sx < segsListaExt.length; sx++) {
            var se = segsListaExt[sx];
            if (se && se.a && se.b && se.len >= 6) segsCand.push({ a: se.a, b: se.b, len: se.len });
          }
          if (!segsCand.length && segsListaExt[0] && segsListaExt[0].a && segsListaExt[0].b) {
            segsCand.push(segsListaExt[0]);
          }
        } else {
          for (var si = 1; si < pts.length; si++) {
            var a = pts[si - 1], b = pts[si];
            var l = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
            if (l >= 6) segsCand.push({ a: a, b: b, len: l });
          }
          if (!segsCand.length) {
            segsCand.push({ a: pts[0], b: pts[pts.length - 1], len: 8 });
          }
        }
        segsCand.sort(function (u, v) { return v.len - u.len; });
        var fracs = [0.5, 0.38, 0.62, 0.26, 0.74, 0.15, 0.85];
        for (var sg = 0; sg < segsCand.length; sg++) {
          var seg = segsCand[sg];
          for (var fi2 = 0; fi2 < fracs.length; fi2++) {
            var fr = fracs[fi2];
            ancoras.push({
              x: seg.a.x + (seg.b.x - seg.a.x) * fr,
              y: seg.a.y + (seg.b.y - seg.a.y) * fr,
              penAnc: (fr !== 0.5 ? 2 : 0) + (sg * 6)
            });
          }
        }
      }

      var comFios = opts.mostrarFios !== false;
      var tickStep = 5.6;
      var gapCirc = 10.5;
      var gruposBase = [];
      for (var gi = 0; gi < circsInfo.length; gi++) {
        var ci = circsInfo[gi];
        var ticks = [];
        var temRetG = false;
        if (comFios) {
          for (var fi = 0; fi < ci.fases; fi++) ticks.push({ tipo: 'F' });
          for (var ni = 0; ni < ci.neutro; ni++) ticks.push({ tipo: 'N' });
          for (var ti = 0; ti < ci.terra; ti++) ticks.push({ tipo: 'T' });
          var porLetraTick = Object.create(null);
          var ordemLetrasTick = [];
          var parsArr = Array.isArray(ci.paralelos) ? ci.paralelos : [];
          for (var pi = 0; pi < parsArr.length; pi++) {
            var lp = String(parsArr[pi] || '').trim().toLowerCase();
            if (!lp) continue;
            if (!porLetraTick[lp]) { porLetraTick[lp] = { p: 0, r: 0 }; ordemLetrasTick.push(lp); }
            porLetraTick[lp].p++;
          }
          var retsArr = Array.isArray(ci.retornos) ? ci.retornos : [];
          var retsUnicosSvg = [];
          var retsVistosSvg = Object.create(null);
          for (var ri = 0; ri < retsArr.length; ri++) {
            var ltsR = String(retsArr[ri] || '').toLowerCase().split(/[,;\s]+/).filter(Boolean);
            for (var rj = 0; rj < ltsR.length; rj++) {
              var lr = ltsR[rj];
              if (!retsVistosSvg[lr]) {
                retsVistosSvg[lr] = true;
                retsUnicosSvg.push(lr);
              }
            }
          }
          for (var ru = 0; ru < retsUnicosSvg.length; ru++) {
            var lrU = retsUnicosSvg[ru];
            if (!porLetraTick[lrU]) { porLetraTick[lrU] = { p: 0, r: 0 }; ordemLetrasTick.push(lrU); }
            porLetraTick[lrU].r = 1;
          }
          for (var oi = 0; oi < ordemLetrasTick.length; oi++) {
            var ltK = ordemLetrasTick[oi];
            var grpL = porLetraTick[ltK];
            for (var kp = 0; kp < grpL.p; kp++) {
              ticks.push({ tipo: 'P', letra: ltK });
              temRetG = true;
            }
            if (grpL.r > 0) {
              ticks.push({ tipo: 'R', letra: ltK });
              temRetG = true;
            }
          }
        }
        var cTagG = ci.tag || ('C' + ci.num);
        gruposBase.push({ tag: cTagG, num: ci.num, cor: corCircuitoConduite(cTagG) || ci.cor, ticks: ticks, temRet: temRetG });
      }
      if (!gruposBase.length) return '';

      var splitIdx = gruposBase.length >= 4 ? Math.ceil(gruposBase.length / 2) : gruposBase.length;
      var linhasRaw = splitIdx < gruposBase.length
        ? [gruposBase.slice(0, splitIdx), gruposBase.slice(splitIdx)]
        : [gruposBase];

      var linhasLayout = [];
      var barW = 22;
      var rowStep = comFios ? 24 : 15;
      for (var liR = 0; liR < linhasRaw.length; liR++) {
        var rowGrupos = linhasRaw[liR];
        var curX = 6;
        var rowTemRet = false;
        var rowOut = [];
        for (var g0 = 0; g0 < rowGrupos.length; g0++) {
          var gr0 = rowGrupos[g0];
          if (gr0.temRet) rowTemRet = true;
          var xIniG = curX;
          var tks = [];
          if (comFios && gr0.ticks.length) {
            for (var k = 0; k < gr0.ticks.length; k++) {
              tks.push({ tipo: gr0.ticks[k].tipo, letra: gr0.ticks[k].letra, ox: curX });
              curX += tickStep;
            }
            var spanTk = Math.max((gr0.ticks.length - 1) * tickStep, gr0.tag.length * 6.4);
            var xFimG = xIniG + spanTk;
            curX = xFimG + tickStep;
            rowOut.push({ tag: gr0.tag, num: gr0.num, cor: gr0.cor, midX: (xIniG + xFimG) * 0.5, ticks: tks });
          } else {
            var lblW0 = Math.max(16, gr0.tag.length * 6.8);
            rowOut.push({ tag: gr0.tag, num: gr0.num, cor: gr0.cor, midX: xIniG + lblW0 * 0.5, ticks: [] });
            curX = xIniG + lblW0;
          }
          curX += gapCirc;
        }
        var rowW = Math.max(22, curX - gapCirc + 6);
        if (rowW > barW) barW = rowW;
        linhasLayout.push({ grupos: rowOut, temRet: rowTemRet, yOff: liR * rowStep });
      }

      var hTop = comFios ? (linhasLayout[0].temRet ? 15.0 : 9.0) : 7.5;
      var hBot = comFios ? ((linhasLayout.length - 1) * rowStep + 16.5) : ((linhasLayout.length - 1) * rowStep + 8.5);

      // Busca ampla dentro do perímetro da planta, sem invadir luminárias nem sair para fora das paredes externas
      var candsPos = [
        // Alcance compacto (ideal para ambientes pequenos como banheiros/corredor)
        { dx: 8, dy: -10, dir: 1 },   { dx: -8, dy: -10, dir: -1 },
        { dx: 8, dy: 10, dir: 1 },    { dx: -8, dy: 10, dir: -1 },
        { dx: 0, dy: -13, dir: 0 },   { dx: 0, dy: 13, dir: 0 },
        { dx: 0, dy: -21, dir: 0 },   { dx: 0, dy: 21, dir: 0 },
        { dx: 18, dy: 0, dir: 1 },    { dx: -18, dy: 0, dir: -1 },
        { dx: 28, dy: 0, dir: 1 },    { dx: -28, dy: 0, dir: -1 },
        { dx: 26, dy: -6, dir: 1 },   { dx: -26, dy: -6, dir: -1 },
        // Alcance curto (45°)
        { dx: 12, dy: -12, dir: 1 },  { dx: -12, dy: -12, dir: -1 },
        { dx: 12, dy: 12, dir: 1 },   { dx: -12, dy: 12, dir: -1 },
        // Alcance médio (45° e inclinações suaves)
        { dx: 19, dy: -19, dir: 1 },  { dx: -19, dy: -19, dir: -1 },
        { dx: 19, dy: 19, dir: 1 },   { dx: -19, dy: 19, dir: -1 },
        { dx: 10, dy: -22, dir: 1 },  { dx: -10, dy: -22, dir: -1 },
        { dx: 10, dy: 22, dir: 1 },   { dx: -10, dy: 22, dir: -1 },
        { dx: 24, dy: -10, dir: 1 },  { dx: -24, dy: -10, dir: -1 },
        { dx: 24, dy: 10, dir: 1 },   { dx: -24, dy: 10, dir: -1 },
        // Alcance longo (mantendo-se dentro do cômodo, com folga para sair de textos de topo como COZINHA)
        { dx: 28, dy: -28, dir: 1 },  { dx: -28, dy: -28, dir: -1 },
        { dx: 28, dy: 28, dir: 1 },   { dx: -28, dy: 28, dir: -1 },
        { dx: 0, dy: -34, dir: 0 },   { dx: 0, dy: 34, dir: 0 },
        { dx: 0, dy: -46, dir: 0 },   { dx: 0, dy: 46, dir: 0 },
        { dx: 36, dy: -22, dir: 1 },  { dx: -36, dy: -22, dir: -1 },
        { dx: 36, dy: 22, dir: 1 },   { dx: -36, dy: 22, dir: -1 },
        { dx: 18, dy: -36, dir: 1 },  { dx: -18, dy: -36, dir: -1 },
        { dx: 18, dy: 36, dir: 1 },   { dx: -18, dy: 36, dir: -1 },
        { dx: 28, dy: -44, dir: 1 },  { dx: -28, dy: -44, dir: -1 },
        { dx: 28, dy: 44, dir: 1 },   { dx: -28, dy: 44, dir: -1 },
        // Alcance extra para cômodos compactos (Banheiro 1/2, Corredor, Área de Serviço e ramais curtos)
        { dx: 38, dy: 0, dir: 1 },    { dx: -38, dy: 0, dir: -1 },
        { dx: 48, dy: 0, dir: 1 },    { dx: -48, dy: 0, dir: -1 },
        { dx: 0, dy: -56, dir: 0 },   { dx: 0, dy: 56, dir: 0 },
        { dx: 44, dy: -32, dir: 1 },  { dx: -44, dy: -32, dir: -1 },
        { dx: 44, dy: 32, dir: 1 },   { dx: -44, dy: 32, dir: -1 },
        { dx: 64, dy: -26, dir: 1 },  { dx: 64, dy: -10, dir: 1 },
        { dx: 64, dy: 24, dir: 1 },   { dx: 0, dy: 68, dir: 0 },
        { dx: 50, dy: -46, dir: 1 },  { dx: 42, dy: -46, dir: 1 },
        { dx: 34, dy: -52, dir: 1 },  { dx: 56, dy: -40, dir: 1 }
      ];
      function buscarPosLegenda(relaxar) {
        var best = null, bestPen = Infinity;
        for (var ai0 = 0; ai0 < ancoras.length && bestPen > 0; ai0++) {
          var anc = ancoras[ai0];
          var mx = anc.x, my = anc.y;
          for (var cp = 0; cp < candsPos.length; cp++) {
            var c = candsPos[cp];
            var kx = mx + c.dx, ky = my + c.dy;
            var bx0 = c.dir === 1 ? kx : (c.dir === -1 ? (kx - barW) : (kx - barW * 0.5));
            var bx1 = bx0 + barW;
            var box = { x1: bx0 - 2.5, y1: ky - hTop - 0.5, x2: bx1 + 2.5, y2: ky + hBot + 0.5 };
            var distAlc = Math.abs(c.dx) + Math.abs(c.dy);
            var pen = (distAlc > 26 ? Math.round((distAlc - 24) * 0.22) : 0) + anc.penAnc;

            if (box.x1 < 4 || box.y1 < 4) continue;
            if (!caixaDentroDaPlanta(box)) continue;
            if (pen >= bestPen) continue;

            // Reutiliza anti-colisão compartilhada (nunca sobrepor outro rótulo, caixa, nome, tomada ou cruzamento)
            if (boxColideAntiColisao(box, { checarTrechos: !relaxar, relaxarBorda: relaxar })) continue;

            for (var cui = 0; cui < caixasSimbCond.length; cui++) {
              var cu = caixasSimbCond[cui];
              if (segInterceptaCaixa(mx, my, kx, ky, cu.x1, cu.y1, cu.x2, cu.y2)) pen += 350;
            }
            if (pen >= bestPen) continue;

            for (var oli = 0; oli < obstsLuminarias.length; oli++) {
              var ol = obstsLuminarias[oli];
              var ancDentroOl = (mx >= ol.x1 && mx <= ol.x2 && my >= ol.y1 && my <= ol.y2);
              if (!ancDentroOl && segInterceptaCaixa(mx, my, kx, ky, ol.x1, ol.y1, ol.x2, ol.y2)) pen += 280;
            }
            if (pen >= bestPen) continue;

            for (var oti = 0; oti < obstsTextos.length; oti++) {
              var ot = obstsTextos[oti];
              if (segInterceptaCaixa(mx, my, kx, ky, ot.x1, ot.y1, ot.x2, ot.y2)) pen += 240;
            }
            if (pen >= bestPen) continue;

            if (!relaxar) {
              for (var pwi = 0; pwi < paredesSegs.length; pwi++) {
                var pw = paredesSegs[pwi];
                if (segInterceptaCaixa(pw.x1, pw.y1, pw.x2, pw.y2, box.x1, box.y1, box.x2, box.y2)) { pen += 120; break; }
                var pwH = Math.abs(pw.y2 - pw.y1) < 0.5;
                var cruzaPar = pwH
                  ? ((my - pw.y1) * (ky - pw.y1) < 0 && Math.max(mx, kx) >= pw.x1 && Math.min(mx, kx) <= pw.x2)
                  : ((mx - pw.x1) * (kx - pw.x1) < 0 && Math.max(my, ky) >= pw.y1 && Math.min(my, ky) <= pw.y2);
                if (cruzaPar) { pen += 420; break; }
              }
              if (pen >= bestPen) continue;
            }

            if (pen < bestPen) {
              bestPen = pen;
              best = { mx: mx, my: my, kx: kx, ky: ky, bx0: bx0, bx1: bx1, box: box };
              if (pen === 0) break;
            }
          }
        }
        return (!relaxar && bestPen >= 1000) ? null : best;
      }

      function buscarPosLegendaAmpla(exigirDentro) {
        var dxs = [56, 68, 80, 96, -56, -68, -80, 0];
        var dys = [-48, -32, -16, 0, 16, 32, 48, -64, 64];
        for (var ai1 = 0; ai1 < ancoras.length; ai1++) {
          var anc1 = ancoras[ai1];
          for (var yi = 0; yi < dys.length; yi++) {
            for (var xi = 0; xi < dxs.length; xi++) {
              var kx1 = anc1.x + dxs[xi], ky1 = anc1.y + dys[yi];
              var dir1 = dxs[xi] > 0 ? 1 : (dxs[xi] < 0 ? -1 : 0);
              var bx01 = dir1 === 1 ? kx1 : (dir1 === -1 ? (kx1 - barW) : (kx1 - barW * 0.5));
              var bx11 = bx01 + barW;
              var box1 = { x1: bx01 - 2.5, y1: ky1 - hTop - 0.5, x2: bx11 + 2.5, y2: ky1 + hBot + 0.5 };
              if (box1.x1 < 4 || box1.y1 < 4) continue;
              if (exigirDentro && !caixaDentroDaPlanta(box1)) continue;
              if (boxColideAntiColisao(box1, { checarTrechos: false, relaxarBorda: true })) continue;
              return { mx: anc1.x, my: anc1.y, kx: kx1, ky: ky1, bx0: bx01, bx1: bx11, box: box1 };
            }
          }
        }
        return null;
      }

      var melhorPos = buscarPosLegenda(false) || buscarPosLegendaAmpla(true) || buscarPosLegenda(true);
      if (!melhorPos && ancoras.length) {
        var ancFb = ancoras[0];
        var salaFb = null;
        for (var sfi = 0; sfi < salas.length; sfi++) {
          var sf = salas[sfi];
          if (ancFb.x >= sf.x - 4 && ancFb.x <= sf.x + sf.w + 4 && ancFb.y >= sf.y - 4 && ancFb.y <= sf.y + sf.h + 4) {
            salaFb = sf; break;
          }
        }
        var minBx = salaFb ? (salaFb.x + 4) : 6;
        var maxBx = salaFb ? Math.max(minBx, salaFb.x + salaFb.w - barW - 4) : Math.max(6, ancFb.x - barW * 0.5);
        var minKy = salaFb ? (salaFb.y + hTop + 4) : (hTop + 6);
        var maxKy = salaFb ? Math.max(minKy, salaFb.y + salaFb.h - hBot - 4) : Math.max(minKy, ancFb.y);
        var bx0Fb = clamp(ancFb.x - barW * 0.5, minBx, maxBx);
        var kyFb = clamp(ancFb.y, minKy, maxKy);
        melhorPos = {
          mx: ancFb.x, my: ancFb.y,
          kx: bx0Fb + barW * 0.5, ky: kyFb,
          bx0: bx0Fb, bx1: bx0Fb + barW,
          box: { x1: bx0Fb - 2.5, y1: kyFb - hTop - 0.5, x2: bx0Fb + barW + 2.5, y2: kyFb + hBot + 0.5 }
        };
      }
      if (!melhorPos) return '';
      // Reserva a área da pílula da legenda com margem de folga (+3 px) no registro anti-colisão compartilhado
      var boxResCond = {
        x1: melhorPos.box.x1 - 3,
        y1: melhorPos.box.y1 - 3,
        x2: melhorPos.box.x2 + 3,
        y2: melhorPos.box.y2 + 3
      };
      caixasSimbCond.push(boxResCond);
      caixasRotulosCirc.push(boxResCond);

      var mxF = melhorPos.mx, myF = melhorPos.my;
      var kxF = melhorPos.kx, kyF = melhorPos.ky, bx0F = melhorPos.bx0, bx1F = melhorPos.bx1;
      var tagsStr = gruposBase.map(function (g) { return g.tag; }).join(',');
      var corBordaLeg = gruposBase.length === 1 ? gruposBase[0].cor : '#64748b';
      var outS = '<g data-corrida-leg="1" data-corrida-circs="' + esc(tagsStr) + '"' +
        (opts.corridaId ? (' data-corrida-id="' + esc(opts.corridaId) + '"') : '') +
        (comFios ? ' data-condutores-simb="1"' : ' data-rotulo-circ="' + esc(tagsStr) + '"') + '>' +
        '<line x1="' + r1(mxF) + '" y1="' + r1(myF) + '" x2="' + r1(kxF) + '" y2="' + r1(kyF) + '" stroke="' + corBordaLeg + '" stroke-opacity="0.88" stroke-width="1.05"/>' +
        '<circle cx="' + r1(mxF) + '" cy="' + r1(myF) + '" r="2.2" fill="' + corBordaLeg + '" stroke="#0f172a" stroke-width="0.6"/>' +
        '<rect x="' + r1(bx0F - 2) + '" y="' + r1(kyF - hTop) + '" width="' + r1(barW + 4) + '" height="' + r1(hTop + hBot) +
        '" rx="3.5" fill="#0f172a" fill-opacity="0.94" stroke="' + corBordaLeg + '" stroke-opacity="0.92" stroke-width="1.0"/>';

      for (var l2 = 0; l2 < linhasLayout.length; l2++) {
        var rowL = linhasLayout[l2];
        var kyR = kyF + rowL.yOff;
        if (comFios) {
          outS += '<line x1="' + r1(bx0F) + '" y1="' + r1(kyR) + '" x2="' + r1(bx1F) + '" y2="' + r1(kyR) + '" stroke="currentColor" stroke-opacity="0.78" stroke-width="0.95"/>';
        }
        for (var g2 = 0; g2 < rowL.grupos.length; g2++) {
          var gr = rowL.grupos[g2];
          if (comFios) {
            for (var t2 = 0; t2 < gr.ticks.length; t2++) {
              var tk = gr.ticks[t2];
              var tx = bx0F + tk.ox;
              if (tk.tipo === 'F') {
                outS += '<line x1="' + r1(tx) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx) + '" y2="' + r1(kyR + 4.2) + '" stroke="currentColor" stroke-width="1.1"/>';
              } else if (tk.tipo === 'N') {
                outS += '<line x1="' + r1(tx) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx) + '" y2="' + r1(kyR + 4.2) + '" stroke="#38bdf8" stroke-width="1.05"/>' +
                  '<line x1="' + r1(tx) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx + 2.5) + '" y2="' + r1(kyR - 4.2) + '" stroke="#38bdf8" stroke-width="1.05"/>';
              } else if (tk.tipo === 'T') {
                outS += '<line x1="' + r1(tx) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx) + '" y2="' + r1(kyR + 4.2) + '" stroke="#4ade80" stroke-width="1.05"/>' +
                  '<line x1="' + r1(tx - 2.1) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx + 2.1) + '" y2="' + r1(kyR - 4.2) + '" stroke="#4ade80" stroke-width="1.05"/>';
              } else if (tk.tipo === 'P' || tk.tipo === 'R') {
                outS += '<line x1="' + r1(tx) + '" y1="' + r1(kyR - 4.2) + '" x2="' + r1(tx) + '" y2="' + r1(kyR) + '" stroke="' + (tk.tipo === 'P' ? '#f59e0b' : '#c4b5fd') + '" stroke-width="1.05"/>';
              }
            }
            var letrasDesenhadasG = Object.create(null);
            var tIdxL = 0;
            while (tIdxL < gr.ticks.length) {
              var tkL = gr.ticks[tIdxL];
              if (tkL.tipo === 'P' || tkL.tipo === 'R') {
                var ltRun = String(tkL.letra || '').trim().toLowerCase();
                var tFimL = tIdxL;
                var temRetRun = (tkL.tipo === 'R');
                while (tFimL + 1 < gr.ticks.length &&
                  (gr.ticks[tFimL + 1].tipo === 'P' || gr.ticks[tFimL + 1].tipo === 'R') &&
                  String(gr.ticks[tFimL + 1].letra || '').trim().toLowerCase() === ltRun) {
                  tFimL++;
                  if (gr.ticks[tFimL].tipo === 'R') temRetRun = true;
                }
                if (ltRun && !letrasDesenhadasG[ltRun]) {
                  letrasDesenhadasG[ltRun] = true;
                  var xMidL = bx0F + (gr.ticks[tIdxL].ox + gr.ticks[tFimL].ox) * 0.5;
                  var corLtr = temRetRun ? '#c4b5fd' : '#f59e0b';
                  outS += '<text x="' + r1(xMidL) + '" y="' + r1(kyR - 6.2) + '" text-anchor="middle" font-size="6.4" font-weight="700" fill="' + corLtr + '">' + esc(ltRun) + '</text>';
                }
                tIdxL = tFimL + 1;
              } else {
                tIdxL++;
              }
            }
            outS += '<text data-circ-lbl="' + esc(gr.tag) + '" x="' + r1(bx0F + gr.midX) + '" y="' + r1(kyR + 12.2) + '" text-anchor="middle" font-size="8.6" font-weight="700" fill="' + gr.cor + '">' + esc(gr.tag) + '</text>';
          } else {
            outS += '<text data-circ-lbl="' + esc(gr.tag) + '" x="' + r1(bx0F + gr.midX) + '" y="' + r1(kyR + 3.2) + '" text-anchor="middle" font-size="9.0" font-weight="700" fill="' + gr.cor + '">' + esc(gr.tag) + '</text>';
          }
        }
      }
      outS += '</g>';
      return outS;
    }

    var COR_ELETRODUTO = '#94a3b8'; // Cor única neutra para todos os eletrodutos (cores ficam nas legendas de circuitos/iluminação/tomadas)
    function desenharPolylineConduite(pts, corL, sw, op, ehEntreTomadas, bitola, extraAttrs) {
      var pStr = pts.map(function (p) { return r1(p.x) + ',' + r1(p.y); }).join(' ');
      return '<polyline data-conduite-zona="' + (ehEntreTomadas ? 'parede' : 'teto') + '" data-bitola="' + (bitola || 25) + '"' + (extraAttrs || '') + ' points="' + pStr +
        '" fill="none" stroke="' + COR_ELETRODUTO + '" stroke-width="' + sw +
        '" stroke-opacity="' + op + '" stroke-linejoin="round" stroke-linecap="round"' +
        (ehEntreTomadas ? ' stroke-dasharray="3.5 2.4"' : '') + '/>';
    }

    // Renderiza polylines lendo diretamente rot.trechos (sem recalcular rotas ou portas)
    var svgPorCirc = Object.create(null);
    var ordemTags = [];
    function acumularSvg(cTag, frag) {
      if (!svgPorCirc[cTag]) {
        svgPorCirc[cTag] = '';
        ordemTags.push(cTag);
      }
      svgPorCirc[cTag] += frag;
    }

    var prFiltro = (modoPrancha && (modoPranchaCamada === 'iluminacao' || modoPranchaCamada === 'tomadas')) ? modoPranchaCamada : '';
    var ilumTagsSet = Object.create(null);
    if (ctx.circsIlumMap) {
      Object.keys(ctx.circsIlumMap).forEach(function (kIl) { ilumTagsSet[String(kIl).trim().toUpperCase()] = true; });
    }
    if (!Object.keys(ilumTagsSet).length) ilumTagsSet['C1'] = true;
    function ehCondIlum(c) {
      if (!c) return false;
      var tpC = String(c.funcao || c.tipo || '').toLowerCase();
      if (tpC === 'retorno' || tpC === 'paralelo') return true;
      var tgC = String(c.circuito || c.circ || c.tag || '').trim().toUpperCase();
      return !!ilumTagsSet[tgC];
    }
    function classificarCamadasTrecho(tr) {
      var cList = Array.isArray(tr.circuitos) ? tr.circuitos : [];
      var temIlum = false, temTom = false;
      for (var ciT = 0; ciT < cList.length; ciT++) {
        var tgT = String(cList[ciT] || '').trim().toUpperCase();
        if (ilumTagsSet[tgT]) temIlum = true;
        else if (tgT) temTom = true;
      }
      if (!temIlum && !temTom) {
        if (tr.destino && tr.destino.tipo === 'interruptor') temIlum = true;
        else if (tr.ehEntreTomadas || tr.ehTue || (tr.destino && (tr.destino.tipo === 'tug' || tr.destino.tipo === 'tue'))) temTom = true;
      }
      return { temIlum: temIlum, temTom: temTom };
    }
    function trechoPertenceCamada(tr) {
      if (!prFiltro) return true;
      var fl = classificarCamadasTrecho(tr);
      return prFiltro === 'iluminacao' ? fl.temIlum : fl.temTom;
    }

    // Parte 6F: identifica pontos que servem de descida cruzada (tomada alimentando interruptor ou interruptor alimentando tomada)
    var caixasPorIdRot = Object.create(null);
    for (var cbi = 0; cbi < rot.caixas.length; cbi++) {
      if (rot.caixas[cbi] && rot.caixas[cbi].id) caixasPorIdRot[rot.caixas[cbi].id] = rot.caixas[cbi];
    }
    var descidaTomIlumMap = Object.create(null);
    var descidaIntTomMap = Object.create(null);
    for (var triD = 0; triD < rot.trechos.length; triD++) {
      var trD = rot.trechos[triD];
      var flD = classificarCamadasTrecho(trD);
      var idsP = [trD.origem && trD.origem.id, trD.destino && trD.destino.id];
      for (var ipD = 0; ipD < idsP.length; ipD++) {
        var cxD = idsP[ipD] ? caixasPorIdRot[idsP[ipD]] : null;
        if (!cxD) continue;
        if (flD.temIlum && (cxD.tipo === 'tug' || cxD.tipo === 'tue')) {
          descidaTomIlumMap[cxD.id] = cxD;
        }
        if (flD.temTom && cxD.tipo === 'interruptor') {
          descidaIntTomMap[cxD.id] = cxD;
        }
      }
    }

    var descidasSvg = '';
    Object.keys(descidaTomIlumMap).forEach(function (kId) {
      var cxI = descidaTomIlumMap[kId];
      if (!cxI || !cxI.pos) return;
      var dx = r1(cxI.pos.x), dy = r1(cxI.pos.y);
      if (prFiltro === 'iluminacao') {
        descidasSvg += '<g class="dem-pt-descida-ref dem-descida-tom-em-ilum" data-descida-ilum="1" data-descida-id="' + esc(cxI.id) + '" transform="translate(' + dx + ',' + dy + ')" opacity="0.52">' +
          '<circle cx="0" cy="0" r="8.5" fill="#f8fafc" fill-opacity="0.72" stroke="#0284c7" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
          '<polygon points="-5,0 4,-4.5 4,4.5" fill="none" stroke="#0284c7" stroke-width="1.3"/>' +
          '<text x="0" y="-10" text-anchor="middle" font-size="6.8" font-weight="700" fill="#0369a1">↓TUG</text>' +
          '</g>';
      } else if (!prFiltro) {
        descidasSvg += '<g class="dem-descida-anel dem-descida-ilum" data-descida-ilum="1" transform="translate(' + dx + ',' + dy + ')">' +
          '<circle cx="0" cy="0" r="9.5" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
          '<text x="0" y="-11" text-anchor="middle" font-size="7" font-weight="700" fill="#38bdf8">↓</text>' +
          '</g>';
      }
    });
    Object.keys(descidaIntTomMap).forEach(function (kId) {
      var cxT = descidaIntTomMap[kId];
      if (!cxT || !cxT.pos) return;
      var dx = r1(cxT.pos.x), dy = r1(cxT.pos.y);
      if (prFiltro === 'tomadas') {
        descidasSvg += '<g class="dem-pt-descida-ref dem-descida-int-em-tom" data-descida-tom="1" data-descida-id="' + esc(cxT.id) + '" transform="translate(' + dx + ',' + dy + ')" opacity="0.52">' +
          '<circle cx="0" cy="0" r="8.5" fill="#f8fafc" fill-opacity="0.72" stroke="#7c3aed" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
          '<circle cx="0" cy="0" r="4.2" fill="none" stroke="#7c3aed" stroke-width="1.3"/>' +
          '<text x="0" y="-10" text-anchor="middle" font-size="6.8" font-weight="700" fill="#6d28d9">↓INT</text>' +
          '</g>';
      } else if (!prFiltro) {
        descidasSvg += '<g class="dem-descida-anel dem-descida-tom" data-descida-tom="1" transform="translate(' + dx + ',' + dy + ')">' +
          '<circle cx="0" cy="0" r="9.5" fill="none" stroke="#a78bfa" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
          '<text x="0" y="-11" text-anchor="middle" font-size="7" font-weight="700" fill="#a78bfa">↓</text>' +
          '</g>';
      }
    });

    for (var tri = 0; tri < rot.trechos.length; tri++) {
      var tr = rot.trechos[tri];
      if (!trechoPertenceCamada(tr)) continue;
      var flTr = classificarCamadasTrecho(tr);
      var pts = tr.caminho;
      if (!pts || pts.length < 2) continue;
      var ehDeriv = tr.origem && tr.origem.tipo !== 'qdc' && (!tr.destino || tr.destino.tipo !== 'octogonal');
      var sw = ehDeriv ? (tr.ehTue ? '1.4' : '1.25') : '1.5';
      var op = ehDeriv ? '0.86' : '0.88';
      var extraAttrs = ' data-trecho-id="' + esc(tr.id || ('TR_' + tri)) + '" data-fios-qtd="' + (tr.qtdFios || 0) + '" data-ocup-pct="' + (tr.ocupPct || 0) + '"' +
        ' data-trecho-ilum="' + (flTr.temIlum ? '1' : '0') + '" data-trecho-tom="' + (flTr.temTom ? '1' : '0') + '" data-trecho-parede="' + (tr.ehEntreTomadas ? '1' : '0') + '"' +
        (tr.portaSaida ? (' data-porta-a="' + tr.portaSaida.caixaId + ':' + tr.portaSaida.porta + '"') : '') +
        (tr.portaChegada ? (' data-porta-b="' + tr.portaChegada.caixaId + ':' + tr.portaChegada.porta + '"') : '') +
        ' style="pointer-events:stroke;cursor:pointer;"';
      var frag = desenharPolylineConduite(pts, COR_ELETRODUTO, sw, op, !!tr.ehEntreTomadas, tr.dn, extraAttrs);
      var pIni = pts[0], pFim = pts[pts.length - 1];
      if (!ehDeriv) {
        frag += '<circle cx="' + r1(pIni.x) + '" cy="' + r1(pIni.y) + '" r="' + (tr.ehSaidaQdc ? '2.1' : '1.5') + '" fill="' + COR_ELETRODUTO + '" fill-opacity="0.95"/>' +
          '<circle cx="' + r1(pFim.x) + '" cy="' + r1(pFim.y) + '" r="1.5" fill="' + COR_ELETRODUTO + '" fill-opacity="0.9"/>';
      } else if (tr.mostrarDotOrigem) {
        frag += '<circle cx="' + r1(pIni.x) + '" cy="' + r1(pIni.y) + '" r="1.3" fill="' + COR_ELETRODUTO + '" fill-opacity="0.88"/>';
      }
      acumularSvg(tr.tagGrupo || tag, frag);
    }

    // Renderiza legendas de condutores lendo diretamente rot.corridas (não recalcula condutores)
    var condutoresSvg = '';
    for (var cri = 0; cri < rot.corridas.length; cri++) {
      var corr = rot.corridas[cri];
      if (!corr || !corr.condutores || !corr.condutores.length || !corr.segs || !corr.segs.length) continue;
      var condsExibir = corr.condutores;
      if (prFiltro) {
        condsExibir = corr.condutores.filter(function (c) {
          return prFiltro === 'iluminacao' ? ehCondIlum(c) : !ehCondIlum(c);
        });
        if (!condsExibir.length) continue;
      }
      condutoresSvg += desenharSimboloCondutores(null, condsExibir, null, {
        segsLista: corr.segs,
        mostrarFios: ctx.mostrarFios !== false,
        corridaId: corr.id
      });
    }

    // Destaque visual de alerta em caixas octogonais estouradas (> 8 eletrodutos)
    var alertasSvg = '';
    for (var cxi = 0; cxi < rot.caixas.length; cxi++) {
      var cxA = rot.caixas[cxi];
      if (!cxA || !cxA.estourada) continue;
      alertasSvg += '<g data-alerta-estourada="1" data-alerta-caixa="' + esc(cxA.id) + '">' +
        '<circle cx="' + r1(cxA.pos.x) + '" cy="' + r1(cxA.pos.y) + '" r="22" fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 2"/>' +
        '<rect x="' + r1(cxA.pos.x + 12) + '" y="' + r1(cxA.pos.y - 26) + '" width="36" height="14" rx="4" fill="#dc2626" stroke="#fecaca" stroke-width="0.9"/>' +
        '<text x="' + r1(cxA.pos.x + 30) + '" y="' + r1(cxA.pos.y - 16) + '" text-anchor="middle" font-size="8.2" font-weight="800" fill="#ffffff">!' + cxA.totalEletrodutos + '/8</text>' +
        '</g>';
    }

    ordemTags.sort(function (a, b) {
      return (parseInt(String(a).replace(/\D+/g, ''), 10) || 999) - (parseInt(String(b).replace(/\D+/g, ''), 10) || 999);
    });

    var svgOut = '';
    if (descidasSvg) {
      svgOut += '<g class="dem-camada-descidas">' + descidasSvg + '</g>';
    }
    for (var oi2 = 0; oi2 < ordemTags.length; oi2++) {
      var tg = ordemTags[oi2];
      svgOut += '<g data-conduite-circ="' + esc(tg) + '">' + svgPorCirc[tg] + '</g>';
    }
    if (condutoresSvg) {
      svgOut += '<g class="dem-camada-condutores" data-corridas-total="' + rot.corridas.length + '">' + condutoresSvg + '</g>';
    }
    if (alertasSvg) {
      svgOut += '<g class="dem-camada-alertas-caixas">' + alertasSvg + '</g>';
    }

    var qEl = rot.quantitativo.eletrodutos;
    return {
      svg: svgOut ? ('<g class="dem-camada-conduites">' + svgOut + '</g>') : '',
      metrosTotais: qEl.totalM,
      porCircuito: qEl.porCircuito,
      porBitola: qEl.porBitola,
      redeIluminacao: rot.redeIluminacao,
      roteamento: rot
    };
  }

  /* ============================ PLANTA BAIXA ============================== */
  function desenharPlanta(r) {
    var lista = (r && Array.isArray(r.comodos)) ? r.comodos : [];
    var comodos = [];
    lista.forEach(function (c, origIdx) {
      if (!c) return;
      var o = c.orig || {}, k = c.calc || {};
      garantirIdComodo(o);
      var larg = num(o.largura, 0), comp = num(o.comprimento, 0);
      if (larg > 0 && comp > 0) {
        comodos.push({
          orig: o, origIdx: origIdx,
          nome: o.nome || 'Cômodo', tipo: o.tipo || '', larg: larg, comp: comp,
          area: num(k.area, larg * comp), ilumVA: num(k.ilumVA, 0),
          qtdTugs: Math.max(0, Math.round(num(k.qtdTugs, 0))), tugVA: num(k.tugVA, 0)
        });
      }
    });

    var tues = (r && Array.isArray(r.tues)) ? r.tues : [];
    var mapaCirc = mapearCircuitos(r);

    if (!comodos.length) {
      // Após "Limpar Tudo" ou remoção de todos os cômodos, zera resíduos de QDC/conduítes/layout antigo
      ultimoResumoConduites = { metrosTotais: 0, porCircuito: [], redeIluminacao: null };
      qdcPosMem = null;
      legendaPosMem = null;
      interruptoresMem = [];
      itemSel = null;
      abComodoSel = 0;
      hidratouMemoria = true;
      removerStorage(r);
      return vazio('Adicione cômodos com largura e comprimento para ver a planta baixa.');
    }

    var chaveProjetoAtual = getStorageKey(STORAGE_KEY, r);
    if (ultimaChaveProjeto !== null && ultimaChaveProjeto !== chaveProjetoAtual) {
      qdcPosMem = null;
      legendaPosMem = null;
      interruptoresMem = [];
      itemSel = null;
      hidratouMemoria = false;
    }
    ultimaChaveProjeto = chaveProjetoAtual;

    // Restaura automaticamente após F5 (hidrata interruptores, QDC, legenda, cômodos e TUEs mesmo quando o formulário já trouxe x/y)
    var algumComPos = comodos.some(function (c) {
      return c.orig && c.orig.x !== undefined && c.orig.x !== null && c.orig.x !== '';
    });
    if (!hidratouMemoria || !algumComPos) {
      hidratouMemoria = true;
      restaurarLayout(r);
    } else if (tues.length) {
      var algumaTueSemPos = tues.some(function (t) {
        return t && t.orig && (t.orig.x === undefined || t.orig.x === null || t.orig.x === '');
      });
      if (algumaTueSemPos) {
        var layPrev = lerStorage(r);
        if (layPrev && Array.isArray(layPrev.tues) && layPrev.tues.length) {
          aplicarLayout({ tues: tues }, { tues: layPrev.tues });
        }
      }
    }

    // Escala técnica real 1:50 (1 m real = 2 cm na impressão/PDF; 96 dpi => 1 cm = 37,7953 px)
    var PX_POR_CM = 96 / 2.54;
    var escala = 2 * PX_POR_CM; // 75,5906 px/m => proporção geométrica exata 1:1 em 1:50
    var gapX = 0, gapY = 0, pad = 20;

    comodos.forEach(function (c) {
      c.pw = +(c.larg * escala).toFixed(2);
      c.ph = +(c.comp * escala).toFixed(2);
    });

    var maxLargPx = 0;
    comodos.forEach(function (c) { maxLargPx = Math.max(maxLargPx, c.pw); });
    // Limite de fileira ~8,5 m (~17 cm na escala 1:50) para caber limpo em A4 sem cortes
    var limiteRowPx = Math.max(maxLargPx, Math.round(8.5 * escala));

    var fileiras = [], cur = { itens: [], w: 0, h: 0 };
    comodos.forEach(function (c) {
      var proxW = cur.itens.length ? (cur.w + gapX + c.pw) : c.pw;
      if (cur.itens.length && proxW > limiteRowPx) {
        fileiras.push(cur);
        cur = { itens: [], w: 0, h: 0 };
      }
      c.autoPx = cur.itens.length ? (cur.w + gapX) : 0;
      cur.itens.push(c);
      cur.w = c.autoPx + c.pw;
      cur.h = Math.max(cur.h, c.ph);
    });
    if (cur.itens.length) fileiras.push(cur);

    var autoH = 0;
    fileiras.forEach(function (f, idx) {
      var fy = idx > 0 ? (autoH + gapY) : 0;
      f.itens.forEach(function (c) { c.autoPy = fy; });
      autoH = fy + f.h;
    });

    // Aplica posição livre (x, y em metros) se já existir em orig; senão usa o padrão automático
    var plantaW = 0, plantaH = 0;
    comodos.forEach(function (c) {
      var o = c.orig;
      var temX = o && o.x !== undefined && o.x !== null && o.x !== '' && isFinite(parseFloat(o.x));
      var temY = o && o.y !== undefined && o.y !== null && o.y !== '' && isFinite(parseFloat(o.y));
      if (temX && temY) {
        c.px = Math.max(0, +(parseFloat(o.x) * escala).toFixed(2));
        c.py = Math.max(0, +(parseFloat(o.y) * escala).toFixed(2));
      } else {
        c.px = c.autoPx;
        c.py = c.autoPy;
        if (o && typeof o === 'object') {
          try {
            o.x = +(c.px / escala).toFixed(2);
            o.y = +(c.py / escala).toFixed(2);
          } catch (_) {}
        }
      }
      plantaW = Math.max(plantaW, c.px + c.pw);
      plantaH = Math.max(plantaH, c.py + c.ph);
    });

    // Posição livre do QDC (símbolo técnico compacto NBR 5444 embutido na parede)
    var qdcW = 22, qdcH = 10;
    var qdcObj = (r && r.qdcPos && isFinite(parseFloat(r.qdcPos.x)) && isFinite(parseFloat(r.qdcPos.y)))
      ? r.qdcPos
      : qdcPosMem;
    var qdcPx, qdcPy;
    if (qdcObj && isFinite(parseFloat(qdcObj.x)) && isFinite(parseFloat(qdcObj.y))) {
      qdcPx = Math.max(0, Math.round(parseFloat(qdcObj.x) * escala));
      qdcPy = Math.max(0, Math.round(parseFloat(qdcObj.y) * escala));
    } else {
      // Encaixa inicialmente na parede do Corredor, Sala ou 1º cômodo disponível
      var salaQdc = null;
      for (var qci = 0; qci < comodos.length; qci++) {
        if (comodos[qci].tipo === 'corredor') { salaQdc = comodos[qci]; break; }
      }
      if (!salaQdc) {
        for (var qcj = 0; qcj < comodos.length; qcj++) {
          if (comodos[qcj].tipo === 'sala') { salaQdc = comodos[qcj]; break; }
        }
      }
      if (!salaQdc && comodos.length) salaQdc = comodos[0];
      if (salaQdc) {
        qdcPx = Math.round(salaQdc.px + QDC_REC_PAREDE);
        qdcPy = Math.round(salaQdc.py + salaQdc.ph * 0.5);
      } else {
        qdcPx = 20;
        qdcPy = 12;
      }
      qdcPosMem = { x: +(qdcPx / escala).toFixed(2), y: +(qdcPy / escala).toFixed(2) };
    }
    if (r && typeof r === 'object') {
      try { r.qdcPos = { x: +(qdcPx / escala).toFixed(2), y: +(qdcPy / escala).toFixed(2) }; } catch (_) {}
    }
    plantaW = Math.max(plantaW, qdcPx + 28);
    plantaH = Math.max(plantaH, qdcPy + 18);

    // Fase 5.2: pré-semeia mapa de pontos ocupados por cômodo (com posição dos interruptores)
    // para que desviarPontoDeAberturas nunca sobreponha TUG/TUE sobre interruptor ou outra tomada
    var motorDesv = obterMotorRoteamento();
    var ocupLocalPorComodo = Object.create(null);
    comodos.forEach(function (cPre) {
      var listO = [];
      if (cPre.ilumVA > 0 && motorDesv && typeof motorDesv.posicionarInterruptorAutomatico === 'function') {
        var absPre = (cPre.orig && Array.isArray(cPre.orig.aberturas)) ? cPre.orig.aberturas : aberturasPadraoComodo(cPre.tipo, cPre.larg, cPre.comp);
        var pIntPre = motorDesv.posicionarInterruptorAutomatico(cPre, absPre, qdcPx, qdcPy, escala);
        listO.push({ x: pIntPre.x * escala - cPre.px, y: pIntPre.y * escala - cPre.py });
      }
      ocupLocalPorComodo[cPre.origIdx] = listO;
    });

    // Posições livres das TUEs na planta (símbolo compacto de tomada dedicada na parede + circuito curto)
    var tuePins = [];
    var tueFallbackIdx = 0;
    var utilMinX = Infinity, utilMinY = Infinity, utilMaxX = 0, utilMaxY = 0;
    comodos.forEach(function (cmU) {
      if (cmU.px < utilMinX) utilMinX = cmU.px;
      if (cmU.py < utilMinY) utilMinY = cmU.py;
      if (cmU.px + cmU.pw > utilMaxX) utilMaxX = cmU.px + cmU.pw;
      if (cmU.py + cmU.ph > utilMaxY) utilMaxY = cmU.py + cmU.ph;
    });
    if (!isFinite(utilMinX)) { utilMinX = 0; utilMinY = 0; utilMaxX = Math.max(120, plantaW); utilMaxY = Math.max(120, plantaH); }

    tues.forEach(function (t, tIdx) {
      if (!t) return;
      var to = t.orig || {};
      var nomeCompleto = String(to.nome || 'TUE').trim();
      var altTue = normAlturaTom(to.alt, alturaPadraoTue(nomeCompleto));
      var altTueInfo = ALTURAS_TOM[altTue];
      var circTag = (mapaCirc.tues[tIdx] && mapaCirc.tues[tIdx].tag) ? mapaCirc.tues[tIdx].tag : ('TUE' + (tIdx + 1));
      var wTotal = num(t.w, 0) * num(t.qtd, 1);
      var tipTxt = 'TUE: ' + nomeCompleto + ' — ' + (wTotal > 0 ? (fmt(wTotal, 0) + ' W (' + fmt(t.va, 0) + ' VA)') : (fmt(t.va, 0) + ' VA')) +
        ' • ' + circTag + ' • ' + altTueInfo.nome + ' (' + altTueInfo.m + ') — Clique para detalhes/altura • Arraste para mover';
      var temTX = to.x !== undefined && to.x !== null && to.x !== '' && isFinite(parseFloat(to.x));
      var temTY = to.y !== undefined && to.y !== null && to.y !== '' && isFinite(parseFloat(to.y));
      var tx, ty;
      if (temTX && temTY) {
        tx = Math.max(8, +(parseFloat(to.x) * escala).toFixed(2));
        ty = Math.max(8, +(parseFloat(to.y) * escala).toFixed(2));
      } else {
        var ln = nomeCompleto.toLowerCase();
        var alvoTipo = ln.indexOf('chuveiro') >= 0 ? 'banheiro'
          : (ln.indexOf('forno') >= 0 || ln.indexOf('micro') >= 0 || ln.indexOf('torneira') >= 0) ? 'cozinha'
          : ln.indexOf('lavar') >= 0 ? 'servico'
          : ehArCond(ln) ? 'quarto' : '';
        var salaAlvo = null;

        // 1) Palavras-chave conhecidas (compatibilidade total com TUEs existentes)
        if (alvoTipo) {
          for (var si = 0; si < comodos.length; si++) {
            if (comodos[si].tipo === alvoTipo) { salaAlvo = comodos[si]; break; }
          }
        }

        // 2a) Fallback inteligente: se a TUE informar cômodo/tipo compatível, encostar nesse cômodo
        if (!salaAlvo) {
          var refComodo = String(to.comodo || to.comodoNome || to.ambiente || to.local || to.sala || '').trim().toLowerCase();
          var refTipo = String(to.tipoComodo || to.tipoAmbiente || '').trim().toLowerCase();
          var refId = (to.comodoId !== undefined && to.comodoId !== null) ? String(to.comodoId).trim() : '';
          for (var si2 = 0; si2 < comodos.length; si2++) {
            var cmC = comodos[si2];
            var cmNomeL = String(cmC.nome || '').trim().toLowerCase();
            var cmTipoL = String(cmC.tipo || '').trim().toLowerCase();
            if (refId && cmC.orig && cmC.orig.id !== undefined && String(cmC.orig.id) === refId) {
              salaAlvo = cmC; break;
            }
            if (refComodo && cmNomeL && (cmNomeL === refComodo || cmNomeL.indexOf(refComodo) >= 0 || refComodo.indexOf(cmNomeL) >= 0)) {
              salaAlvo = cmC; break;
            }
            if (refTipo && cmTipoL && cmTipoL === refTipo) {
              salaAlvo = cmC; break;
            }
            if (!refComodo && !refTipo && cmNomeL.length >= 4 && ln.indexOf(cmNomeL) >= 0) {
              salaAlvo = cmC; break;
            }
          }
        }

        if (salaAlvo) {
          // Fase 5.2: desvia TUE automática de portas/janelas (margem 16 cm) sem sobrepor interruptor/tomada
          var rawTueLx = 10;
          var rawTueLy = clamp(salaAlvo.ph * (0.42 + (tIdx % 3) * 0.18), 32, Math.max(32, salaAlvo.ph - 26));
          var absTueA = (salaAlvo.orig && Array.isArray(salaAlvo.orig.aberturas)) ? salaAlvo.orig.aberturas : aberturasPadraoComodo(salaAlvo.tipo, salaAlvo.larg, salaAlvo.comp);
          var ocupTueA = ocupLocalPorComodo[salaAlvo.origIdx] || [];
          var desvTueA = (motorDesv && typeof motorDesv.desviarPontoDeAberturas === 'function')
            ? motorDesv.desviarPontoDeAberturas(rawTueLx, rawTueLy, salaAlvo.pw, salaAlvo.ph, absTueA, ocupTueA, escala)
            : { x: rawTueLx, y: rawTueLy };
          ocupTueA.push({ x: desvTueA.x, y: desvTueA.y });
          ocupLocalPorComodo[salaAlvo.origIdx] = ocupTueA;
          tx = +(salaAlvo.px + desvTueA.x).toFixed(2);
          ty = +(salaAlvo.py + desvTueA.y).toFixed(2);
        } else {
          // 2b/c) Fallback ordenado dentro da área útil da planta, sem sair do viewBox e sem sobreposição inclicável
          var minX = Math.max(14, Math.round(utilMinX + 16));
          var maxX = Math.max(minX + 24, Math.round(utilMaxX - 18));
          var minY = Math.max(24, Math.round(utilMinY + 24));
          var maxY = Math.max(minY + 28, Math.round(utilMaxY - 18));
          var passoY = 28;
          var passoX = 34;
          var linhasPorCol = Math.max(1, Math.floor((maxY - minY) / passoY) + 1);
          var colocado = false;
          var tentativa = tueFallbackIdx;
          for (var tTry = 0; tTry < 24; tTry++) {
            var col = Math.floor(tentativa / linhasPorCol);
            var lin = tentativa % linhasPorCol;
            var candX = clamp(maxX - col * passoX, minX, maxX);
            var candY = clamp(minY + lin * passoY, minY, maxY);
            var sobreposto = false;
            for (var pk = 0; pk < tuePins.length; pk++) {
              if (Math.hypot(candX - tuePins[pk].px, candY - tuePins[pk].py) < 20) {
                sobreposto = true;
                break;
              }
            }
            if (!sobreposto) {
              tx = Math.round(candX);
              ty = Math.round(candY);
              colocado = true;
              break;
            }
            tentativa++;
          }
          if (!colocado) {
            tx = Math.round(clamp(maxX - (tueFallbackIdx % 4) * 24, minX, maxX));
            ty = Math.round(clamp(minY + (tueFallbackIdx % linhasPorCol) * passoY, minY, maxY));
          }
          tueFallbackIdx++;
        }
        if (to && typeof to === 'object') {
          try {
            to.x = +(tx / escala).toFixed(4);
            to.y = +(ty / escala).toFixed(4);
          } catch (_) {}
        }
      }
      plantaW = Math.max(plantaW, tx + 24);
      plantaH = Math.max(plantaH, ty + 18);
      tuePins.push({ tIdx: tIdx, orig: to, nome: nomeCompleto, alt: altTue, circTag: circTag, tipTxt: tipTxt, px: tx, py: ty });
    });

    var legW = Math.max(plantaW, 520);
    var svgW = Math.max(legW + pad * 2, 576);
    var offX = (svgW - plantaW) / 2;

    // Detecta sobreposição de retângulos de cômodos (tolerância 2 px para parede compartilhada)
    var sobrepostosMap = Object.create(null);
    for (var sA = 0; sA < comodos.length; sA++) {
      for (var sB = sA + 1; sB < comodos.length; sB++) {
        var cA = comodos[sA], cB = comodos[sB];
        var ox = Math.min(cA.px + cA.pw, cB.px + cB.pw) - Math.max(cA.px, cB.px);
        var oy = Math.min(cA.py + cA.ph, cB.py + cB.ph) - Math.max(cA.py, cB.py);
        if (ox > 2.5 && oy > 2.5) {
          sobrepostosMap[cA.origIdx] = true;
          sobrepostosMap[cB.origIdx] = true;
        }
      }
    }

    // Fase 4A: sempre desenha todas as camadas no SVG e destaca/esmaece via CSS sem recalcular o roteamento
    var verIlum = true;
    var verTomadas = true;
    var circsIlumMap = Object.create(null);
    circsIlumMap[String(mapaCirc.ilum || 'C1').trim().toUpperCase()] = true;
    if (Array.isArray(mapaCirc.ilums)) {
      mapaCirc.ilums.forEach(function (tIl) {
        if (tIl) circsIlumMap[String(tIl).trim().toUpperCase()] = true;
      });
    }
    if (r && Array.isArray(r.circuitos)) {
      r.circuitos.forEach(function (cc) {
        if (cc && String(cc.nome || '').toLowerCase().indexOf('ilumina') >= 0) {
          circsIlumMap['C' + fmt(cc.num, 0)] = true;
        }
      });
    }

    var defs = '<defs><style>@media print{.dem-camada-condutores line{stroke:#111827!important;stroke-opacity:1!important}.dem-camada-condutores text{fill:#111827!important}}</style>', s = '', aberturasSvg = '', idxSala = 0, pontosOcupados = [];
    var luminariasRot = [], textosComodosRot = [], aberturasRot = [], derivacoesRot = [], aberturasItens = [];
    comodos.forEach(function (c) {
      idxSala++;
      var x = offX + c.px, y = pad + c.py;
      var w = c.pw, h = c.ph;
      var cor = COR_TIPO[c.tipo] || COR_PADRAO;
      var cpId = (modoPrancha ? 'dem-cp-pr-' : 'dem-cp-') + idxSala;
      var areaMolhada = (c.tipo === 'banheiro' || c.tipo === 'cozinha' || c.tipo === 'servico');
      var circTug = circuitoDoComodo(c.tipo, mapaCirc);

      // ClipPath em coordenadas locais do grupo (acompanha o translate ao arrastar)
      defs += '<clipPath id="' + cpId + '"><rect x="4" y="4" width="' + r1(w - 8) +
        '" height="' + r1(h - 8) + '"/></clipPath>';

      var ehSalaSel = (salaSelIdx === c.origIdx);
      var ehSobrep = !!sobrepostosMap[c.origIdx];
      s += '<g class="dem-sala' + (ehSalaSel ? ' selecionada' : '') + (ehSobrep ? ' sobreposta' : '') +
        '" data-orig-idx="' + c.origIdx + '" data-x="' + (+x.toFixed(2)) + '" data-y="' + (+y.toFixed(2)) +
        '" data-w="' + (+w.toFixed(2)) + '" data-h="' + (+h.toFixed(2)) + '" data-lm="' + r1(c.larg) + '" data-cm="' + r1(c.comp) +
        '" data-sobreposto="' + (ehSobrep ? '1' : '0') +
        '" transform="translate(' + r1(x) + ',' + r1(y) +
        ')" style="cursor:grab;touch-action:none;">';

      // Paredes arquitetônicas técnicas (destaque vermelho imediato se sobreposto; azul se selecionado)
      var strokeExt = ehSobrep ? '#ef4444' : (ehSalaSel ? '#38bdf8' : 'currentColor');
      var fillSala = ehSobrep ? '#ef4444' : (areaMolhada ? cor : 'currentColor');
      var fillOpSala = ehSobrep ? '0.16' : (areaMolhada ? '0.07' : '0.03');
      s += '<rect x="0" y="0" width="' + r1(w) + '" height="' + r1(h) +
        '" fill="' + fillSala + '" fill-opacity="' + fillOpSala +
        '" stroke="' + strokeExt + '" stroke-width="' + (ehSalaSel || ehSobrep ? '3.4' : '3') + '"/>';
      s += '<rect x="3.5" y="3.5" width="' + r1(w - 7) + '" height="' + r1(h - 7) +
        '" fill="none" stroke="' + (ehSobrep ? '#f87171' : cor) + '" stroke-opacity="0.55" stroke-width="1"/>';

      // Coleta portas, janelas e vãos livres para camada superior (acima de todas as paredes, inclusive divisas encostadas)
      if (c.orig && c.orig.aberturas === undefined) {
        try { c.orig.aberturas = aberturasPadraoComodo(c.tipo, c.larg, c.comp); } catch (_) {}
      }
      var abList = (c.orig && Array.isArray(c.orig.aberturas)) ? c.orig.aberturas : [];
      for (var abi = 0; abi < abList.length; abi++) {
        var abNorm = normalizarAbertura(abList[abi]);
        if (abNorm) {
          var fragAb = desenharAberturaSvg(abNorm, w, h, escala, c.origIdx, abi, x, y);
          aberturasSvg += fragAb;
          var gAb = geomAbertura(abNorm, w, h, escala);
          var axAb = x + gAb.cx, ayAb = y + gAb.cy;
          aberturasItens.push({ html: fragAb, origIdx: c.origIdx, ax: axAb, ay: ayAb });
          if (abNorm.parede === 'topo' || abNorm.parede === 'base') {
            aberturasRot.push({ x1: axAb - gAb.half - 4, y1: ayAb - 7, x2: axAb + gAb.half + 4, y2: ayAb + 7 });
          } else {
            aberturasRot.push({ x1: axAb - 7, y1: ayAb - gAb.half - 4, x2: axAb + 7, y2: ayAb + gAb.half + 4 });
          }
        }
      }

      s += '<g clip-path="url(#' + cpId + ')">';

      // Identificação técnica do ambiente e cotas (L × C m • área) — sem vazar em cômodos estreitos
      var padTxt = w < 80 ? 5 : 8;
      var maxTxtW = Math.max(20, w - padTxt * 2 - 2);
      var nomeUp = c.nome.toUpperCase();
      var estreitoVert = (w < 78 && h > w * 1.15);
      var cabFimY = 30;
      var rotInner = '', rotW = 0, rotH = 26;
      if (estreitoVert) {
        // Cômodo estreito vertical (ex.: Corredor 0,8×1,5 m): gira o texto 90° para caber no comprimento sem vazar
        var maxLenV = Math.max(28, h - 14);
        var fsNV = clamp(maxLenV / (Math.max(4, nomeUp.length) * 0.64), 6.8, 10.5);
        var dimV = fmt(c.larg, 1) + '×' + fmt(c.comp, 1) + 'm • ' + fmt(c.area, 2) + 'm²';
        var fsDV = clamp(maxLenV / (dimV.length * 0.58), 6.2, 8.6);
        rotInner += '<g transform="translate(10,' + r1(Math.min(h - 10, maxLenV)) + ') rotate(-90)">' +
          texto(0, 0, nomeUp, { anchor: 'start', fs: r1(fsNV), b: true }) +
          texto(0, 10.5, dimV, { anchor: 'start', fs: r1(fsDV), fill: '#cbd5e1' }) +
          '</g>';
        rotW = Math.min(w - 10, 24);
        rotH = Math.min(h - 10, Math.ceil(Math.max(nomeUp.length * fsNV * 0.62, dimV.length * fsDV * 0.58)));
        cabFimY = w < 165 ? 43 : 35;
      } else {
        var fsNome = clamp(maxTxtW / (Math.max(4, nomeUp.length) * 0.64), 6.5, 13.0);
        rotInner += texto(0, 11, nomeUp, { anchor: 'start', fs: r1(fsNome), b: true });
        if (w < 165) {
          var dim1 = fmt(c.larg, 1) + '×' + fmt(c.comp, 1) + (w < 72 ? 'm' : ' m');
          var dim2 = fmt(c.area, 2) + ' m²';
          var fsD1 = clamp(maxTxtW / (Math.max(dim1.length, dim2.length) * 0.58), 6.2, 10.2);
          rotInner += texto(0, 22, dim1, { anchor: 'start', fs: r1(fsD1), fill: '#cbd5e1' });
          rotInner += texto(0, 32, dim2, { anchor: 'start', fs: r1(Math.max(6.0, fsD1 - 0.2)), fill: '#cbd5e1' });
          rotW = Math.min(w - 10, Math.ceil(Math.max(nomeUp.length * fsNome * 0.62, Math.max(dim1.length, dim2.length) * fsD1 * 0.58)));
          rotH = 35;
          cabFimY = 43;
        } else {
          var dimTxt = fmt(c.larg, 1) + '×' + fmt(c.comp, 1) + ' m (' + fmt(c.area, 2) + ' m²)';
          var fsDim = clamp(maxTxtW / (dimTxt.length * 0.58), 7.5, 10.8);
          rotInner += texto(0, 24, dimTxt, { anchor: 'start', fs: r1(fsDim), fill: '#cbd5e1' });
          rotW = Math.min(w - 12, Math.ceil(Math.max(nomeUp.length * fsNome * 0.62, dimTxt.length * fsDim * 0.58)));
          rotH = 27;
          cabFimY = 35;
        }
      }
      var margRot = 5;
      var rp = c.orig && clonarPos(c.orig.rotuloPos);
      var maxRotX = Math.max(margRot, w - rotW - margRot);
      var maxRotY = Math.max(margRot, h - rotH - margRot);
      var rx0 = rp ? clamp(rp.rx * w, margRot, maxRotX) : clamp(padTxt, margRot, maxRotX);
      var ry0 = rp ? clamp(rp.ry * h, margRot, maxRotY) : margRot;
      if (mostrarNomes) {
        textosComodosRot.push({ x1: x + rx0 - 5, y1: y + ry0 - 4, x2: x + rx0 + rotW + 6, y2: y + ry0 + rotH + 5 });
        s += '<g class="dem-pt dem-pt-rotulo" data-orig-idx="' + c.origIdx + '" data-px="' + r1(rx0) + '" data-py="' + r1(ry0) +
          '" data-rw="' + r1(rotW) + '" data-rh="' + r1(rotH) +
          '" transform="translate(' + r1(rx0) + ',' + r1(ry0) + ')" style="cursor:move;touch-action:none;">' +
          '<rect x="-2" y="-2" width="' + r1(rotW + 4) + '" height="' + r1(rotH + 4) + '" fill="transparent"/>' +
          rotInner + '</g>';
      }

      // Ponto de luz técnico NBR 5444 (círculo dividido: esq. sup = comando, esq. inf = circuito, direita = VA)
      if (c.ilumVA > 0) {
        var luzCmd = (c.orig && c.orig.luzCmd) ? String(c.orig.luzCmd).trim() : LETRAS_CMD[(idxSala - 1) % LETRAS_CMD.length];
        if (c.orig && typeof c.orig === 'object' && !c.orig.luzCmd) {
          try { c.orig.luzCmd = luzCmd; } catch (_) {}
        }
        var circLuz = (c.orig && (c.orig.circIlum || c.orig.luzCirc))
          ? String(c.orig.circIlum || c.orig.luzCirc).trim().toUpperCase()
          : (mapaCirc.ilum || 'C1');
        var circNum = String(circLuz).replace(/^C/i, '') || '1';
        var potLuzTxt = String(Math.round(c.ilumVA));
        var luzTip = 'Ponto de luz (' + potLuzTxt + ' VA • cmd ' + luzCmd + ' • ' + circLuz + ') — Arraste para mover • Clique para trocar letra de comando';
        var radLuz = r1(clamp(Math.min(w, h) * 0.24, 13, 16.5));
        var minDefY = cabFimY + radLuz + 4;
        var maxDefY = Math.max(minDefY, h - (c.qtdTugs > 0 ? (radLuz + 26) : (radLuz + 8)));
        var defCx = w / 2;
        var defCy = clamp(minDefY + (maxDefY - minDefY) / 2, minDefY, maxDefY);
        var lp = c.orig && clonarPos(c.orig.luzPos);
        var margLuz = radLuz + 2;
        var cx = lp ? clamp(lp.rx * w, margLuz, Math.max(margLuz, w - margLuz)) : defCx;
        var cy = lp ? clamp(lp.ry * h, margLuz, Math.max(margLuz, h - margLuz)) : defCy;
        luminariasRot.push({
          id: 'LUZ_' + c.origIdx,
          origIdx: c.origIdx,
          nome: c.nome,
          cmd: luzCmd,
          circ: circLuz,
          x: x + cx,
          y: y + cy,
          raio: radLuz + 1
        });
        // Caixa octogonal de passagem no teto (8 lados / 8 portas): desenhada nas 3 visões na mesma posição e tamanho;
        // em Tomadas aparece vazia (passagem), em Iluminação/Tudo mostra lâmpada + comando + circuito + VA
        var corCaixaTeto = verIlum ? '#f59e0b' : '#94a3b8';
        var tipCaixaTeto = verIlum ? luzTip : ('Caixa octogonal de passagem no teto (' + c.nome + ') — Arraste para mover');
        var rOctVert = radLuz / Math.cos(Math.PI / 8);
        var octPts = [];
        for (var ok = 0; ok < 8; ok++) {
          var angV = (ok + 0.5) * (Math.PI / 4);
          octPts.push(r1(Math.cos(angV) * rOctVert) + ',' + r1(Math.sin(angV) * rOctVert));
        }
        s += '<g class="dem-pt dem-pt-luz" data-orig-idx="' + c.origIdx + '" data-px="' + r1(cx) + '" data-py="' + r1(cy) +
          '" data-def-cy="' + (+defCy.toFixed(3)) +
          '" data-rad="' + r1(radLuz) + '" data-caixa-vazia="' + (verIlum ? '0' : '1') +
          '" transform="translate(' + r1(cx) + ',' + r1(cy) + ')" style="cursor:move;touch-action:none;">' +
          '<title>' + esc(tipCaixaTeto) + '</title>' +
          '<circle cx="0" cy="0" r="' + r1(radLuz + 3) + '" fill="transparent"/>' +
          '<polygon points="' + octPts.join(' ') + '" fill="' + (verIlum ? 'none' : '#0f172a') + '" fill-opacity="' + (verIlum ? '0' : '0.45') + '" stroke="' + corCaixaTeto + '" stroke-width="1.6"/>';
        if (verIlum) {
          var fsCmd = luzCmd.length > 2 ? (radLuz * 0.34) : (luzCmd.length > 1 ? (radLuz * 0.44) : (radLuz * 0.56));
          var fsCirc = circNum.length > 1 ? (radLuz * 0.44) : (radLuz * 0.54);
          var fsPot = potLuzTxt.length >= 4 ? (radLuz * 0.46) : (radLuz * 0.60);
          s += '<line x1="0" y1="' + r1(-radLuz) + '" x2="0" y2="' + r1(radLuz) + '" stroke="#f59e0b" stroke-width="1.2"/>' +
            '<line x1="' + r1(-radLuz) + '" y1="0" x2="0" y2="0" stroke="#f59e0b" stroke-width="1.2"/>' +
            '<text data-luz-cmd transform="translate(' + r1(-radLuz * 0.42) + ',' + r1(-radLuz * 0.42) + ') rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsCmd) + '" font-weight="700" fill="currentColor">' + esc(luzCmd) + '</text>' +
            '<text data-luz-circ transform="translate(' + r1(-radLuz * 0.42) + ',' + r1(radLuz * 0.42) + ') rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsCirc) + '" font-weight="700" fill="currentColor">' + esc(circNum) + '</text>' +
            '<text data-luz-va transform="translate(' + r1(radLuz * 0.44) + ',0) rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsPot) + '" font-weight="700" fill="currentColor">' + esc(potLuzTxt) + '</text>';
        }
        s += '</g>';

        // Pontos de luz extras adicionados manualmente pelo usuário no cômodo
        var luzExtrasArr = (c.orig && Array.isArray(c.orig.luzExtras)) ? c.orig.luzExtras : [];
        for (var lei = 0; lei < luzExtrasArr.length; lei++) {
          var le = luzExtrasArr[lei];
          if (!le) continue;
          var leCmd = String(le.cmd || luzCmd).trim().slice(0, 10) || luzCmd;
          var leCx = clamp(num(le.rx, 0.68) * w, margLuz, Math.max(margLuz, w - margLuz));
          var leCy = clamp(num(le.ry, 0.5) * h, margLuz, Math.max(margLuz, h - margLuz));
          luminariasRot.push({
            id: 'LUZ_' + c.origIdx + '_E' + lei,
            origIdx: c.origIdx,
            nome: c.nome,
            cmd: leCmd,
            circ: circLuz,
            x: x + leCx,
            y: y + leCy,
            raio: radLuz + 1
          });
          var leSel = !!(itemSel && itemSel.tipo === 'luz' && itemSel.origIdx === c.origIdx && itemSel.extraIdx === lei);
          var leTip = 'Ponto de luz extra (' + potLuzTxt + ' VA • cmd ' + leCmd + ' • ' + circLuz + ') — Arraste para mover • Clique para selecionar/editar • Botão direito para remover';
          s += '<g class="dem-pt dem-pt-luz" data-orig-idx="' + c.origIdx + '" data-luz-extra-idx="' + lei + '" data-px="' + r1(leCx) + '" data-py="' + r1(leCy) +
            '" data-rad="' + r1(radLuz) + '" data-caixa-vazia="' + (verIlum ? '0' : '1') +
            '" transform="translate(' + r1(leCx) + ',' + r1(leCy) + ')" style="cursor:move;touch-action:none;">' +
            '<title>' + esc(leTip) + '</title>' +
            '<circle cx="0" cy="0" r="' + r1(radLuz + 3) + '" fill="' + (leSel ? 'rgba(245,158,11,0.22)' : 'transparent') + '" stroke="' + (leSel ? '#fbbf24' : 'none') + '" stroke-width="1.5" stroke-dasharray="3,2"/>' +
            '<polygon points="' + octPts.join(' ') + '" fill="' + (verIlum ? 'none' : '#0f172a') + '" fill-opacity="' + (verIlum ? '0' : '0.45') + '" stroke="' + corCaixaTeto + '" stroke-width="1.6"/>';
          if (verIlum) {
            var fsCmdE = leCmd.length > 2 ? (radLuz * 0.34) : (leCmd.length > 1 ? (radLuz * 0.44) : (radLuz * 0.56));
            s += '<line x1="0" y1="' + r1(-radLuz) + '" x2="0" y2="' + r1(radLuz) + '" stroke="#f59e0b" stroke-width="1.2"/>' +
              '<line x1="' + r1(-radLuz) + '" y1="0" x2="0" y2="0" stroke="#f59e0b" stroke-width="1.2"/>' +
              '<text data-luz-cmd transform="translate(' + r1(-radLuz * 0.42) + ',' + r1(-radLuz * 0.42) + ') rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsCmdE) + '" font-weight="700" fill="currentColor">' + esc(leCmd) + '</text>' +
              '<text data-luz-circ transform="translate(' + r1(-radLuz * 0.42) + ',' + r1(radLuz * 0.42) + ') rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsCirc) + '" font-weight="700" fill="currentColor">' + esc(circNum) + '</text>' +
              '<text data-luz-va transform="translate(' + r1(radLuz * 0.44) + ',0) rotate(90)" text-anchor="middle" dy="0.35em" font-size="' + r1(fsPot) + '" font-weight="700" fill="currentColor">' + esc(potLuzTxt) + '</text>';
          }
          s += '</g>';
        }
      }

      // Tomadas técnicas (TUGs) — rótulo curto (apenas circuito, ex.: C2); potência VA no tooltip e na barra ao selecionar
      if (verTomadas && c.qtdTugs > 0) {
        var maxSimb = Math.min(c.qtdTugs, 8);
        var savedTugs = (c.orig && Array.isArray(c.orig.tugsPos)) ? c.orig.tugsPos : [];
        var fsTug = w < 105 ? 8.8 : 9.6;
        var absComTug = (c.orig && Array.isArray(c.orig.aberturas)) ? c.orig.aberturas : aberturasPadraoComodo(c.tipo, c.larg, c.comp);
        var ocupTugC = ocupLocalPorComodo[c.origIdx] || [];
        for (var i = 0; i < maxSimb; i++) {
          var vaTug = vaDaTug(c.tipo, i);
          var defPRaw = posPadraoTug(i, maxSimb, w, h);
          // Fase 5.2: desvia TUG automática de aberturas (margem 16 cm) sem sobrepor interruptor nem outra tomada
          var defP = (motorDesv && typeof motorDesv.desviarPontoDeAberturas === 'function')
            ? motorDesv.desviarPontoDeAberturas(defPRaw.x, defPRaw.y, w, h, absComTug, ocupTugC, escala)
            : defPRaw;
          var tp = clonarPos(savedTugs[i]);
          var altTug = normAlturaTom(tp && tp.alt, alturaPadraoTug(c.tipo));
          var altTugInfo = ALTURAS_TOM[altTug];
          var altCurtaTug = altTug === 'alta' ? '2,20' : (altTug === 'media' ? '1,10' : '0,30');
          var tugLbl = (modoPrancha && modoPranchaCamada === 'tomadas')
            ? ((circTug || ('T' + (i + 1))) + ' ' + altCurtaTug)
            : (circTug || ('T' + (i + 1)));
          var fsTugUso = (modoPrancha && modoPranchaCamada === 'tomadas') ? Math.max(fsTug, 9.8) : fsTug;
          var tugTip = 'TUG ' + fmt(vaTug, 0) + ' VA' + (circTug ? (' • ' + circTug) : '') + ' • ' + altTugInfo.nome + ' (' + altTugInfo.m + ') — Clique para detalhes/altura • Arraste para mover';
          var rawTx = tp ? (tp.rx * w) : defP.x;
          var rawTy = tp ? (tp.ry * h) : defP.y;
          var halfLbl = Math.ceil((tugLbl.length * fsTugUso * 0.68) / 2) + 4;
          var ori = orientacaoParede(rawTx / w, rawTy / h, c.larg, c.comp, w, h, halfLbl);
          var minX = 10;
          var maxX = Math.max(10, w - 10);
          var minY = ori.parede === 'base' ? 18 : 10;
          var maxY = ori.parede === 'topo' ? Math.max(10, h - 18) : Math.max(10, h - 10);
          var tx = clamp(rawTx, minX, maxX);
          var ty = clamp(rawTy, minY, maxY);
          ori = orientacaoParede(tx / w, ty / h, c.larg, c.comp, w, h, halfLbl);
          ocupTugC.push({ x: tx, y: ty });
          var ehTugSel = !!(itemSel && itemSel.tipo === 'tug' && itemSel.origIdx === c.origIdx && itemSel.tugIdx === i);
          var tugCircTag = circTug || 'TUG';
          var corTugCirc = corCircuitoConduite(tugCircTag, 'tug', i);
          var corTug = ehTugSel ? '#ffd700' : corTugCirc;
          pontosOcupados.push({ x: x + tx, y: y + ty, r: 8 });
          pontosOcupados.push({ x: x + tx + ori.lx, y: y + ty + ori.ly, r: 12 });
          derivacoesRot.push({
            tipo: 'tug',
            tag: tugCircTag,
            cor: corTugCirc,
            origIdx: c.origIdx,
            posManual: !!tp,
            parede: ori.parede,
            x: x + tx,
            y: y + ty,
            raio: 6.5,
            rotCaixa: {
              x1: x + tx + ori.lx - (halfLbl + 3),
              y1: y + ty + ori.ly - 7,
              x2: x + tx + ori.lx + (halfLbl + 3),
              y2: y + ty + ori.ly + 7
            }
          });
          if (!(modoPrancha && modoPranchaCamada === 'iluminacao')) {
            s += '<g class="dem-pt dem-pt-tug" data-orig-idx="' + c.origIdx + '" data-tug-idx="' + i +
              '" data-px="' + (+tx.toFixed(2)) + '" data-py="' + (+ty.toFixed(2)) + '" data-def-px="' + (+defP.x.toFixed(2)) + '" data-def-py="' + (+defP.y.toFixed(2)) + '" data-hlx="' + r1(halfLbl) + '" data-alt="' + altTug +
              '" transform="translate(' + r1(tx) + ',' + r1(ty) + ')" style="cursor:move;touch-action:none;">' +
              '<title>' + esc(tugTip) + '</title>' +
              '<circle cx="0" cy="0" r="18" fill="transparent"/>' +
              '<g data-tug-tri transform="rotate(' + ori.ang + ')">' + simboloTomadaSvg(altTug, corTug, false) + '</g>' +
              '<text data-tug-txt x="' + r1(ori.lx) + '" y="' + r1(ori.ly) + '" text-anchor="' + ori.anchor +
              '" font-size="' + fsTugUso + '" font-weight="700" fill="' + (ehTugSel ? '#ffd700' : corTugCirc) + '">' + esc(tugLbl) + '</text>' +
              '</g>';
          }
        }
        if (c.qtdTugs > maxSimb) {
          s += texto(w - 7, 15, '+' + (c.qtdTugs - maxSimb) + ' TUG', { anchor: 'end', fs: 7.4, b: true, fill: '#38bdf8' });
        }
      }

      s += '</g></g>';
    });

    // Parte 6G: aberturas serão emitidas POR ÚLTIMO no SVG (acima das paredes dos dois cômodos e da máscara de foco)
    s += '<!--CONDUITES_SLOT-->';

    function temColisaoRotulo(ax, ay) {
      for (var p = 0; p < pontosOcupados.length; p++) {
        var o = pontosOcupados[p];
        if (Math.abs(ax - o.x) < (o.r + 7) && Math.abs(ay - o.y) < 11) return true;
      }
      return false;
    }

    // Marcadores técnicos compactos das TUEs (tomada dedicada laranja orientada na parede + circuito curto, ex.: C6)
    if (verTomadas) tuePins.forEach(function (tp) {
      var x = offX + tp.px, y = pad + tp.py;
      var hlTue = Math.ceil((tp.circTag.length * 9.6 * 0.68) / 2) + 4;
      var oriT = { parede: 'esq', ang: 90, lx: 8.5, ly: 2.8, anchor: 'start' };
      var cmTueOrig = -1;
      for (var ci = 0; ci < comodos.length; ci++) {
        var cm = comodos[ci];
        if (tp.px >= cm.px - 6 && tp.px <= cm.px + cm.pw + 6 && tp.py >= cm.py - 6 && tp.py <= cm.py + cm.ph + 6) {
          cmTueOrig = cm.origIdx;
          oriT = orientacaoParede((tp.px - cm.px) / cm.pw, (tp.py - cm.py) / cm.ph, cm.larg, cm.comp, cm.pw, cm.ph, hlTue);
          break;
        }
      }
      if (temColisaoRotulo(x + oriT.lx, y + oriT.ly)) {
        var candsT = (oriT.parede === 'esq' || oriT.parede === 'dir')
          ? [{ lx: oriT.lx, ly: -8.5, anchor: oriT.anchor }, { lx: oriT.lx, ly: 12.5, anchor: oriT.anchor }]
          : [{ lx: 10, ly: oriT.ly, anchor: 'start' }, { lx: -10, ly: oriT.ly, anchor: 'end' }];
        for (var kt = 0; kt < candsT.length; kt++) {
          if (!temColisaoRotulo(x + candsT[kt].lx, y + candsT[kt].ly)) {
            oriT = { parede: oriT.parede, ang: oriT.ang, lx: candsT[kt].lx, ly: candsT[kt].ly, anchor: candsT[kt].anchor };
            break;
          }
        }
      }
      pontosOcupados.push({ x: x, y: y, r: 8 });
      pontosOcupados.push({ x: x + oriT.lx, y: y + oriT.ly, r: 12 });
      var corTueCirc = corCircuitoConduite(tp.circTag, 'tue', tp.tIdx);
      derivacoesRot.push({
        tipo: 'tue',
        tag: tp.circTag,
        cor: corTueCirc,
        origIdx: cmTueOrig,
        posManual: !!(tp.orig && tp.orig.posManual),
        parede: oriT.parede,
        x: x,
        y: y,
        raio: 7,
        rotCaixa: {
          x1: x + oriT.lx - (hlTue + 3),
          y1: y + oriT.ly - 7,
          x2: x + oriT.lx + (hlTue + 3),
          y2: y + oriT.ly + 7
        }
      });
      var ehTueSel = !!(itemSel && itemSel.tipo === 'tue' && itemSel.idx === tp.tIdx);
      var corTue = ehTueSel ? '#ffd700' : corTueCirc;
      if (!(modoPrancha && modoPranchaCamada === 'iluminacao')) {
        var altCurtaTue = tp.alt === 'alta' ? '2,20' : (tp.alt === 'media' ? '1,10' : '0,30');
        var tueLblExib = (modoPrancha && modoPranchaCamada === 'tomadas')
          ? (tp.circTag + ' ' + altCurtaTue)
          : tp.circTag;
        s += '<g class="dem-tue-pin" data-tue-idx="' + tp.tIdx + '" data-x="' + r1(x) + '" data-y="' + r1(y) +
          '" data-hlx="' + r1(hlTue) + '" data-alt="' + tp.alt + '" transform="translate(' + r1(x) + ',' + r1(y) + ')" style="cursor:move;touch-action:none;">' +
          '<title>' + esc(tp.tipTxt) + '</title>' +
          '<circle cx="0" cy="0" r="18" fill="transparent"/>' +
          '<g data-tue-tri transform="rotate(' + oriT.ang + ')">' + simboloTomadaSvg(tp.alt, corTue, true) + '</g>' +
          '<text data-tue-txt x="' + r1(oriT.lx) + '" y="' + r1(oriT.ly) + '" text-anchor="' + oriT.anchor +
          '" font-size="' + ((modoPrancha && modoPranchaCamada === 'tomadas') ? '9.8' : '9.6') + '" font-weight="700" fill="' + (ehTueSel ? '#ffd700' : corTueCirc) + '">' + esc(tueLblExib) + '</text>' +
          '</g>';
      }
    });

    // Caixa visível do QDC (símbolo NBR 5444 na parede + placa legível "QDC 40A" com anti-colisão)
    var salasQdcGeom = comodos.map(function (cm) {
      return { origIdx: cm.origIdx, x: offX + cm.px, y: pad + cm.py, w: cm.pw, h: cm.ph, lm: cm.larg, cm: cm.comp };
    });
    var qdcPosAj = ajustarQdcFaceInterna(offX + qdcPx, pad + qdcPy, salasQdcGeom, escala, false);
    var qx = qdcPosAj.x, qy = qdcPosAj.y;
    var disjTxt = num(r && r.disjGeral, 0) > 0 ? (fmt(r.disjGeral, 0) + 'A') : '';
    var qdcLbl = 'QDC' + (disjTxt ? (' ' + disjTxt) : '');
    var qdcBadgeW = Math.max(58, Math.ceil(qdcLbl.length * 6.8 + 14));
    var qdcBadgeH = 18;
    var hlQdc = Math.ceil(qdcBadgeW * 0.5);
    var oriQdc = orientacaoQdc(qx, qy, salasQdcGeom, hlQdc);

    // Posiciona a caixa de texto "QDC 40A" sem colidir com nomes de cômodos, caixas octogonais, tomadas ou bordas
    var qdcBadgePos = (function posicionarBadgeQdc() {
      var makeBox = function (cxRel, cyRel) {
        var bx1 = qx + cxRel - qdcBadgeW * 0.5;
        var by1 = qy + cyRel - qdcBadgeH * 0.5;
        return { cx: cxRel, cy: cyRel, x1: bx1, y1: by1, x2: bx1 + qdcBadgeW, y2: by1 + qdcBadgeH };
      };
      var colideB = function (b) {
        if (b.x1 < 6 || b.y1 < 6) return true;
        // Evita cobrir o próprio símbolo do QDC
        if (!(b.x2 < qx - 13 || b.x1 > qx + 13 || b.y2 < qy - 13 || b.y1 > qy + 13)) return true;
        for (var i = 0; i < textosComodosRot.length; i++) {
          var t = textosComodosRot[i];
          if (!(b.x2 < t.x1 - 2 || b.x1 > t.x2 + 2 || b.y2 < t.y1 - 2 || b.y1 > t.y2 + 2)) return true;
        }
        for (var j = 0; j < luminariasRot.length; j++) {
          var lm = luminariasRot[j];
          var rr = (lm.raio || 15) + 5;
          if (!(b.x2 < lm.x - rr || b.x1 > lm.x + rr || b.y2 < lm.y - rr || b.y1 > lm.y + rr)) return true;
        }
        for (var k = 0; k < derivacoesRot.length; k++) {
          var dv = derivacoesRot[k];
          if (!dv) continue;
          if (!(b.x2 < dv.x - 10 || b.x1 > dv.x + 10 || b.y2 < dv.y - 10 || b.y1 > dv.y + 10)) return true;
          if (dv.rotCaixa && !(b.x2 < dv.rotCaixa.x1 - 2 || b.x1 > dv.rotCaixa.x2 + 2 || b.y2 < dv.rotCaixa.y1 - 2 || b.y1 > dv.rotCaixa.y2 + 2)) return true;
        }
        return false;
      };
      var defCx = oriQdc.anchor === 'start'
        ? (oriQdc.lx + qdcBadgeW * 0.5 + 4)
        : (oriQdc.anchor === 'end' ? (oriQdc.lx - qdcBadgeW * 0.5 - 4) : oriQdc.lx);
      var defCy = oriQdc.ly - 2;
      var candsB = [
        { cx: defCx, cy: defCy },
        { cx: defCx, cy: -18 },
        { cx: defCx, cy: 20 },
        { cx: 0, cy: -22 },
        { cx: 0, cy: 24 },
        { cx: qdcBadgeW * 0.5 + 18, cy: 0 },
        { cx: -(qdcBadgeW * 0.5 + 18), cy: 0 },
        { cx: qdcBadgeW * 0.5 + 62, cy: -6 },
        { cx: qdcBadgeW * 0.5 + 62, cy: 6 },
        { cx: -(qdcBadgeW * 0.5 + 62), cy: 0 }
      ];
      for (var ci = 0; ci < candsB.length; ci++) {
        var bCand = makeBox(candsB[ci].cx, candsB[ci].cy);
        if (!colideB(bCand)) return bCand;
      }
      return makeBox(qdcBadgeW * 0.5 + 62, -6);
    })();

    var qdcCaixaRot = {
      x1: qx - 14,
      y1: qy - 14,
      x2: qx + 14,
      y2: qy + 14
    };
    var qdcBadgeCaixaRot = {
      x1: qdcBadgePos.x1 - 4,
      y1: qdcBadgePos.y1 - 4,
      x2: qdcBadgePos.x2 + 4,
      y2: qdcBadgePos.y2 + 4
    };
    var distQdcBadge = Math.hypot(qdcBadgePos.cx, qdcBadgePos.cy);
    var bxEdge = clamp(0, qdcBadgePos.cx - qdcBadgeW * 0.5, qdcBadgePos.cx + qdcBadgeW * 0.5);
    var byEdge = clamp(0, qdcBadgePos.cy - qdcBadgeH * 0.5, qdcBadgePos.cy + qdcBadgeH * 0.5);
    var qdcSvgHtml = '<g class="dem-qdc" data-x="' + r1(qx) + '" data-y="' + r1(qy) +
      '" data-w="' + qdcW + '" data-h="' + qdcH + '" data-hlx="' + r1(hlQdc) +
      '" transform="translate(' + r1(qx) + ',' + r1(qy) + ')" style="cursor:move;touch-action:none;">' +
      '<title>' + esc(qdcLbl + ' (h≈1,40–1,60 m) — Arraste para encaixar em qualquer parede') + '</title>' +
      '<circle cx="0" cy="0" r="16" fill="transparent"/>' +
      (distQdcBadge > 24
        ? '<line data-qdc-haste x1="0" y1="0" x2="' + r1(bxEdge) + '" y2="' + r1(byEdge) + '" stroke="#ffd700" stroke-opacity="0.72" stroke-width="1.1" stroke-dasharray="2.5 2"/>'
        : '') +
      '<g data-qdc-simb transform="rotate(' + oriQdc.ang + ')">' +
      '<rect x="-12" y="-5.5" width="24" height="11" rx="1.5" fill="#0f172a" stroke="#ffd700" stroke-width="1.6"/>' +
      '<polygon points="-12,5.5 12,-5.5 12,5.5" fill="#ffd700"/>' +
      '</g>' +
      '<g data-qdc-badge transform="translate(' + r1(qdcBadgePos.cx) + ',' + r1(qdcBadgePos.cy) + ')">' +
      '<rect x="' + r1(-qdcBadgeW * 0.5) + '" y="' + r1(-qdcBadgeH * 0.5) + '" width="' + r1(qdcBadgeW) + '" height="' + r1(qdcBadgeH) +
      '" rx="4" fill="#0f172a" fill-opacity="0.98" stroke="#ffd700" stroke-width="1.5"/>' +
      '<text data-qdc-txt x="0" y="0" text-anchor="middle" dy="0.35em" font-size="10.0" font-weight="700" fill="#ffd700">' + esc(qdcLbl) + '</text>' +
      '</g>' +
      '</g>';

    // Fase 4B: Interruptor automático por ponto de luz (1 simples perto da porta ou entrada lógica)
    var listaInts = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
    if (!Array.isArray(listaInts)) listaInts = [];
    var motorRotInt = obterMotorRoteamento();
    var cmdsComIntMap = Object.create(null);
    var origComIntMap = Object.create(null);
    var comodoPorOrigInt = Object.create(null);
    comodos.forEach(function (cM) { comodoPorOrigInt[cM.origIdx] = cM; });
    listaInts.forEach(function (itE) {
      if (!itE) return;
      var oiE = isFinite(parseInt(itE.origIdx, 10)) ? parseInt(itE.origIdx, 10) : -1;
      if (oiE >= 0 && comodoPorOrigInt[oiE]) {
        var cDono = comodoPorOrigInt[oiE];
        var ipxE = num(itE.x, -999) * escala;
        var ipyE = num(itE.y, -999) * escala;
        var foraDono = (ipxE < cDono.px - 8 || ipxE > cDono.px + cDono.pw + 8 ||
                        ipyE < cDono.py - 8 || ipyE > cDono.py + cDono.ph + 8);
        if (foraDono) {
          if (itE.auto) {
            var absD = (cDono.orig && Array.isArray(cDono.orig.aberturas)) ? cDono.orig.aberturas : aberturasPadraoComodo(cDono.tipo, cDono.larg, cDono.comp);
            var pNew = (motorRotInt && typeof motorRotInt.posicionarInterruptorAutomatico === 'function')
              ? motorRotInt.posicionarInterruptorAutomatico(cDono, absD, qdcPx, qdcPy, escala)
              : { parede: 'esq', x: +((cDono.px + 8) / escala).toFixed(3), y: +((cDono.py + cDono.ph * 0.5) / escala).toFixed(3) };
            itE.x = pNew.x;
            itE.y = pNew.y;
            itE.parede = pNew.parede;
          } else {
            // Interruptor manual (ex.: 2º paralelo) fora do cômodo após redimensionar: projeta na parede do cômodo
            var parD = itE.parede || 'base';
            var cxCl = clamp(ipxE, cDono.px + 8, cDono.px + cDono.pw - 8);
            var cyCl = clamp(ipyE, cDono.py + 8, cDono.py + cDono.ph - 8);
            if (parD === 'esq') cxCl = cDono.px + 6;
            else if (parD === 'dir') cxCl = cDono.px + cDono.pw - 6;
            else if (parD === 'topo') cyCl = cDono.py + 6;
            else cyCl = cDono.py + cDono.ph - 6;
            itE.x = Math.max(0, +(cxCl / escala).toFixed(3));
            itE.y = Math.max(0, +(cyCl / escala).toFixed(3));
          }
        }
      }
      if (oiE >= 0) {
        origComIntMap[oiE] = true;
      }
      if (itE.cmd) {
        String(itE.cmd).toLowerCase().split(',').forEach(function (lt) {
          var k = lt.trim();
          if (k) cmdsComIntMap[k] = true;
        });
      }
    });
    comodos.forEach(function (cI) {
      if (cI.ilumVA <= 0) return;
      var cmdI = (cI.orig && cI.orig.luzCmd) ? String(cI.orig.luzCmd).trim().toLowerCase() : LETRAS_CMD[cI.origIdx % LETRAS_CMD.length];
      if (cmdsComIntMap[cmdI] || origComIntMap[cI.origIdx]) return;
      var absI = (cI.orig && Array.isArray(cI.orig.aberturas)) ? cI.orig.aberturas : aberturasPadraoComodo(cI.tipo, cI.larg, cI.comp);
      var posAuto = (motorRotInt && typeof motorRotInt.posicionarInterruptorAutomatico === 'function')
        ? motorRotInt.posicionarInterruptorAutomatico(cI, absI, qdcPx, qdcPy, escala)
        : { parede: 'esq', x: +((cI.px + 8) / escala).toFixed(3), y: +((cI.py + cI.ph * 0.5) / escala).toFixed(3) };
      listaInts.push({
        id: 'INT_AUTO_' + cI.origIdx,
        tipo: 'simples',
        cmd: cmdI,
        circ: mapaCirc.ilum || 'C1',
        origIdx: cI.origIdx,
        parede: posAuto.parede,
        x: posAuto.x,
        y: posAuto.y,
        auto: true
      });
      cmdsComIntMap[cmdI] = true;
    });
    interruptoresMem = listaInts;
    if (r && typeof r === 'object') {
      try { r.interruptores = listaInts; } catch (_) {}
    }
    if (verIlum) listaInts.forEach(function (it, iIdx) {
      if (!it) return;
      var info = TIPOS_INT[it.tipo] || TIPOS_INT.simples;
      var ipx = Math.max(0, +(num(it.x, 0.3) * escala).toFixed(2));
      var ipy = Math.max(0, +(num(it.y, 0.3) * escala).toFixed(2));
      var ix = offX + ipx, iy = pad + ipy;
      var circStr = it.circ || mapaCirc.ilum || 'C1';
      var lblInt = String(it.cmd || 'a').trim();
      var fullInt = info.sigla + (lblInt ? ('•' + lblInt) : '') + (circStr ? ('•' + circStr) : '');
      var hlInt = Math.ceil((lblInt.length * 8.2 * 0.66) / 2) + 3;
      // Prioriza estritamente o cômodo que contém o interruptor (evita confundir com parede do ambiente vizinho)
      var cmInt = null;
      for (var ci0 = 0; ci0 < comodos.length; ci0++) {
        var c0 = comodos[ci0];
        if (ipx >= c0.px && ipx <= c0.px + c0.pw && ipy >= c0.py && ipy <= c0.py + c0.ph) { cmInt = c0; break; }
      }
      if (!cmInt) {
        for (var ci = 0; ci < comodos.length; ci++) {
          var cm = comodos[ci];
          if (ipx >= cm.px - 6 && ipx <= cm.px + cm.pw + 6 && ipy >= cm.py - 6 && ipy <= cm.py + cm.ph + 6) { cmInt = cm; break; }
        }
      }
      var oriI = { parede: 'esq', lx: 8.5, ly: 3, anchor: 'start' };
      if (cmInt) {
        var oP = orientacaoParede((ipx - cmInt.px) / cmInt.pw, (ipy - cmInt.py) / cmInt.ph, cmInt.larg, cmInt.comp, cmInt.pw, cmInt.ph, hlInt);
        if (oP.parede === 'base')      oriI = { parede: 'base', lx: 0,    ly: -8.5, anchor: 'middle' };
        else if (oP.parede === 'topo') oriI = { parede: 'topo', lx: 0,    ly: 13.5, anchor: 'middle' };
        else if (oP.parede === 'esq')  oriI = { parede: 'esq',  lx: 8.5,  ly: 3,    anchor: 'start'  };
        else                           oriI = { parede: 'dir',  lx: -8.5, ly: 3,    anchor: 'end'    };
      }
      // Se o rótulo colidir com tomada/interruptor vizinho, escolhe outro lado à mesma distância limpa da bolinha
      if (temColisaoRotulo(ix + oriI.lx, iy + oriI.ly)) {
        var candsI = (oriI.parede === 'esq' || oriI.parede === 'dir')
          ? [
              { lx: 0, ly: -8.5, anchor: 'middle' },
              { lx: 0, ly: 13.5, anchor: 'middle' },
              { lx: (oriI.parede === 'esq' ? -8.5 : 8.5), ly: 3, anchor: (oriI.parede === 'esq' ? 'end' : 'start') }
            ]
          : [
              { lx: 8.5,  ly: 3, anchor: 'start' },
              { lx: -8.5, ly: 3, anchor: 'end'   },
              { lx: 0, ly: (oriI.parede === 'topo' ? -8.5 : 13.5), anchor: 'middle' }
            ];
        for (var kc = 0; kc < candsI.length; kc++) {
          if (!temColisaoRotulo(ix + candsI[kc].lx, iy + candsI[kc].ly)) {
            oriI = { parede: oriI.parede, lx: candsI[kc].lx, ly: candsI[kc].ly, anchor: candsI[kc].anchor };
            break;
          }
        }
      }
      pontosOcupados.push({ x: ix, y: iy, r: 7 });
      pontosOcupados.push({ x: ix + oriI.lx, y: iy + oriI.ly, r: 9 });
      derivacoesRot.push({
        tipo: 'int',
        intTipo: it.tipo || 'simples',
        tag: circStr,
        cor: corCircuitoConduite(circStr, 'ilum', 0),
        cmd: lblInt,
        origIdx: cmInt ? cmInt.origIdx : (isFinite(parseInt(it.origIdx, 10)) ? parseInt(it.origIdx, 10) : -1),
        posManual: !it.auto,
        parede: cmInt ? oriI.parede : '',
        x: ix,
        y: iy,
        raio: 6,
        rotCaixa: {
          x1: ix + oriI.lx - (hlInt + 3),
          y1: iy + oriI.ly - 7,
          x2: ix + oriI.lx + (hlInt + 3),
          y2: iy + oriI.ly + 7
        }
      });
      if (modoPrancha) {
        if (!cmInt && isFinite(parseInt(it.origIdx, 10))) {
          for (var ciF = 0; ciF < comodos.length; ciF++) {
            if (comodos[ciF].origIdx === parseInt(it.origIdx, 10)) { cmInt = comodos[ciF]; break; }
          }
        }
        if (cmInt) {
          ix = clamp(ix, offX + cmInt.px + 8, offX + cmInt.px + cmInt.pw - 8);
          iy = clamp(iy, pad + cmInt.py + 8, pad + cmInt.py + cmInt.ph - 8);
        } else {
          ix = clamp(ix, offX + 8, offX + plantaW - 8);
          iy = clamp(iy, pad + 8, pad + plantaH - 8);
        }
      }
      var ehIntSel = !!(itemSel && itemSel.tipo === 'int' && itemSel.idx === iIdx);
      if (!(modoPrancha && modoPranchaCamada === 'tomadas')) {
        s += '<g class="dem-int" data-int-idx="' + iIdx + '" data-x="' + r1(ix) + '" data-y="' + r1(iy) +
          '" data-hlx="' + r1(hlInt) + '" transform="translate(' + r1(ix) + ',' + r1(iy) + ')" style="cursor:move;touch-action:none;">' +
          '<title>' + esc(info.nome + ' (' + fullInt + ' • h≈1,10 m) — Clique para selecionar/trocar letra • Arraste para mover • Botão direito remove') + '</title>' +
          '<circle cx="0" cy="0" r="18" fill="transparent"/>' +
          (ehIntSel ? '<circle cx="0" cy="0" r="8.2" fill="none" stroke="#ffd700" stroke-width="1.4" stroke-dasharray="2.5 2"/>' : '') +
          simboloInterruptorSvg(it.tipo, 0, 0, 5.2) +
          '<text data-int-txt x="' + r1(oriI.lx) + '" y="' + r1(oriI.ly) + '" text-anchor="' + oriI.anchor +
          '" font-size="' + (modoPrancha ? '9.8' : '8.2') + '" font-weight="700" fill="' + (ehIntSel ? '#ffd700' : '#c4b5fd') + '">' + esc(lblInt) + '</text>' +
          '</g>';
      }
    });

    // Mapa de bitola real de cabo por circuito (a partir do dimensionamento NBR 5410)
    var mapaCabos = {};
    var circsR = (r && Array.isArray(r.circuitos)) ? r.circuitos : [];
    for (var mci = 0; mci < circsR.length; mci++) {
      if (circsR[mci]) mapaCabos['C' + fmt(circsR[mci].num, 0)] = parseFloat(circsR[mci].cabo) || 2.5;
    }

    var mapaCircMeta = Object.create(null);
    if (r && Array.isArray(r.circuitos)) {
      r.circuitos.forEach(function (c) {
        if (!c) return;
        var tgM = 'C' + fmt(c.num, 0);
        mapaCircMeta[tgM] = {
          fases: typeof c.fases === 'number' ? c.fases : 1,
          temNeutro: typeof c.temNeutro === 'boolean' ? c.temNeutro : true
        };
      });
    }

    // Fase 4B: Caixas auxiliares para redistribuição de overflow (> 8 eletrodutos)
    var listaAux = (r && Array.isArray(r.caixasAuxiliares)) ? r.caixasAuxiliares : caixasAuxMem;
    if (!Array.isArray(listaAux)) listaAux = [];
    caixasAuxMem = listaAux;
    if (r && typeof r === 'object') {
      try { r.caixasAuxiliares = listaAux; } catch (_) {}
    }
    var caixasAuxRot = listaAux.filter(Boolean).map(function (ax, ai) {
      var axPx = Math.max(0, +(num(ax.x, 0.5) * escala).toFixed(2));
      var ayPx = Math.max(0, +(num(ax.y, 0.5) * escala).toFixed(2));
      return {
        id: ax.id || ('AUX_' + ai),
        paiId: ax.paiId || 'LUZ_0',
        origIdx: isFinite(parseInt(ax.origIdx, 10)) ? parseInt(ax.origIdx, 10) : 0,
        nome: ax.nome || ('Auxiliar ' + (ax.paiId || 'LUZ_0')),
        x: offX + axPx,
        y: pad + ayPx,
        raio: 13
      };
    });

    // Roteamento automático de conduítes: arcos suaves + derivações + simbologia NBR 5444 + ocupação máx. 40% NBR 5410
    var resConduites = rotearConduitesSvg({
      qdc: { x: qx, y: qy, raio: 12 },
      luminarias: luminariasRot,
      caixasAuxiliares: caixasAuxRot,
      salas: salasQdcGeom,
      textosComodos: textosComodosRot,
      aberturas: aberturasRot,
      derivacoes: derivacoesRot,
      qdcCaixa: qdcCaixaRot,
      qdcBadgeCaixa: qdcBadgeCaixaRot,
      tag: mapaCirc.ilum || 'C1',
      cor: corCircuitoConduite(mapaCirc.ilum || 'C1', 'ilum', 0),
      mapaCabos: mapaCabos,
      mapaCircMeta: mapaCircMeta,
      sistema: (r && r.sistema) || 'F+N',
      mostrarFios: mostrarFios,
      visao: 'tudo',
      circsIlum: circsIlumMap,
      escala: escala
    });
    ultimoResumoConduites = {
      metrosTotais: resConduites.metrosTotais,
      porCircuito: resConduites.porCircuito,
      porBitola: resConduites.porBitola,
      redeIluminacao: resConduites.redeIluminacao
    };
    ultimoRoteamento = resConduites.roteamento || null;
    ultimoResultadoPlanta = r;
    s = s.replace('<!--CONDUITES_SLOT-->', mostrarConduites ? resConduites.svg : '');
    if (qdcSvgHtml) s += qdcSvgHtml;

    // Fase 4B / Parte 6E: desenha apenas caixas octogonais auxiliares ativas no roteamento (nunca AUX desnecessária)
    if (caixasAuxRot.length) {
      var auxMapEst = Object.create(null);
      var auxAtivasSet = Object.create(null);
      if (ultimoRoteamento && Array.isArray(ultimoRoteamento.caixas)) {
        ultimoRoteamento.caixas.forEach(function (cxA) {
          if (!cxA) return;
          if (String(cxA.id || '').indexOf('AUX_') === 0) auxAtivasSet[cxA.id] = true;
          if (cxA.estourada) auxMapEst[cxA.id] = true;
        });
      }
      caixasAuxRot.forEach(function (axR, axIdx) {
        if (!auxAtivasSet[axR.id]) return;
        var rAux = 13;
        var rAuxV = rAux / Math.cos(Math.PI / 8);
        var ptsAux = [];
        for (var okA = 0; okA < 8; okA++) {
          var angA = (okA + 0.5) * (Math.PI / 4);
          ptsAux.push(r1(Math.cos(angA) * rAuxV) + ',' + r1(Math.sin(angA) * rAuxV));
        }
        var estA = !!auxMapEst[axR.id];
        s += '<g class="dem-pt dem-caixa-aux" data-aux-id="' + esc(axR.id) + '" data-aux-idx="' + axIdx +
          '" data-x="' + r1(axR.x) + '" data-y="' + r1(axR.y) +
          '" transform="translate(' + r1(axR.x) + ',' + r1(axR.y) + ')" style="cursor:move;touch-action:none;">' +
          '<title>' + esc(axR.nome + ' (' + axR.id + ') — Arraste para mover • Toque para inspecionar/remover') + '</title>' +
          '<circle cx="0" cy="0" r="18" fill="transparent"/>' +
          (estA ? '<circle cx="0" cy="0" r="16.5" fill="rgba(239,68,68,0.18)" stroke="#ef4444" stroke-width="2" stroke-dasharray="3 2"/>' : '') +
          '<polygon points="' + ptsAux.join(' ') + '" fill="#0f172a" fill-opacity="0.92" stroke="' + (estA ? '#ef4444' : '#38bdf8') + '" stroke-width="1.8" stroke-dasharray="3 1.5"/>' +
          '<text x="0" y="3" text-anchor="middle" font-size="7.2" font-weight="800" fill="' + (estA ? '#fca5a5' : '#7dd3fc') + '" style="pointer-events:none;">AUX</text>' +
        '</g>';
      });
    }

    // Fase 5: Validações de obra no motor puro (não altera projeto nem metragem)
    if (root.ProjetoEletricoValidacao && typeof root.ProjetoEletricoValidacao.validarProjetoObra === 'function') {
      var comGeomVal = comodos.map(function (cg) {
        var absG = (cg.orig && Array.isArray(cg.orig.aberturas)) ? cg.orig.aberturas : aberturasPadraoComodo(cg.tipo, cg.larg, cg.comp);
        return {
          origIdx: cg.origIdx,
          nome: cg.nome,
          tipo: cg.tipo,
          x: offX + cg.px,
          y: pad + cg.py,
          w: cg.pw,
          h: cg.ph,
          aberturas: absG,
          ilumVA: cg.ilumVA,
          luzCmd: (cg.orig && cg.orig.luzCmd) ? String(cg.orig.luzCmd).trim() : LETRAS_CMD[cg.origIdx % LETRAS_CMD.length]
        };
      });
      var pontosParVal = derivacoesRot.map(function (dv) {
        var lblD = dv.tipo === 'tug' ? ('Tomada ' + (dv.tag || '')) : (dv.tipo === 'tue' ? (dv.nome || ('Tomada específica ' + (dv.tag || ''))) : ('Interruptor "' + (dv.cmd || '') + '"'));
        return {
          tipo: dv.tipo,
          id: dv.id || '',
          label: lblD,
          origIdx: dv.origIdx,
          x: dv.x,
          y: dv.y,
          parede: dv.parede || '',
          alt: dv.alt || '',
          tueNome: dv.nome || '',
          posManual: dv.posManual !== false
        };
      });
      var intsVal = listaInts.filter(Boolean).map(function (itV, iV) {
        var ixV = offX + Math.max(0, +(num(itV.x, 0.3) * escala).toFixed(2));
        var iyV = pad + Math.max(0, +(num(itV.y, 0.3) * escala).toFixed(2));
        return {
          idx: iV,
          id: itV.id || ('INT_' + iV),
          tipo: itV.tipo || 'simples',
          cmd: itV.cmd || '',
          origIdx: isFinite(parseInt(itV.origIdx, 10)) ? parseInt(itV.origIdx, 10) : -1,
          x: ixV,
          y: iyV,
          parede: itV.parede || ''
        };
      });
      ultimosIntsPlanta = intsVal;
      ultimaValidacao = root.ProjetoEletricoValidacao.validarProjetoObra(null, r, ultimoRoteamento, {
        escala: escala,
        offX: offX,
        pad: pad,
        comodosGeom: comGeomVal,
        pontosParede: pontosParVal,
        interruptores: intsVal
      });
    } else {
      ultimaValidacao = null;
    }

    // Fase 6: Na prancha limpa, indica explicitamente o ramal de entrada chegando ao QDC
    if (modoPrancha && qdcCaixaRot) {
      var exQ = (qdcCaixaRot.x1 + qdcCaixaRot.x2) * 0.5;
      var eyQ = qdcCaixaRot.y1;
      var entradaTxt = 'ENTRADA ' + ((r && r.enel && r.enel.disjEnel) ? (r.enel.disjEnel + 'A ') : '') + ((r && r.sistema) || 'F+N');
      s += '<g class="prancha-entrada-qdc" style="pointer-events:none;">' +
        '<line x1="' + r1(exQ) + '" y1="' + r1(Math.max(4, eyQ - 16)) + '" x2="' + r1(exQ) + '" y2="' + r1(eyQ - 2) + '" stroke="#0f172a" stroke-width="1.6" stroke-dasharray="3 1.5"/>' +
        '<polygon points="' + r1(exQ) + ',' + r1(eyQ) + ' ' + r1(exQ - 3.5) + ',' + r1(eyQ - 6) + ' ' + r1(exQ + 3.5) + ',' + r1(eyQ - 6) + '" fill="#0f172a"/>' +
        '<rect x="' + r1(exQ - 34) + '" y="' + r1(Math.max(1, eyQ - 27)) + '" width="68" height="11" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="0.9"/>' +
        '<text x="' + r1(exQ) + '" y="' + r1(Math.max(9, eyQ - 19)) + '" text-anchor="middle" font-size="6.8" font-weight="800" fill="#0f172a">' + esc(entradaTxt) + '</text>' +
      '</g>';
    }

    // Fase 5: Anel de destaque pulsante na planta ao tocar em item da conferência (omitido na prancha limpa)
    if (!modoPrancha) {
      var temDestP = destaqueLocal && isFinite(destaqueLocal.x) && isFinite(destaqueLocal.y);
      var corDestP = (destaqueLocal && destaqueLocal.severidade === 'aviso') ? '#f59e0b' : '#ef4444';
      s += '<g class="dem-destaque-pulso" data-destaque-pulso="1" transform="translate(' +
        r1(temDestP ? destaqueLocal.x : 0) + ',' + r1(temDestP ? destaqueLocal.y : 0) +
        ')" style="' + (temDestP ? '' : 'display:none;') + 'pointer-events:none;">' +
        '<circle class="dem-pulso-anel" cx="0" cy="0" r="24" fill="' + corDestP + '" fill-opacity="0.18" stroke="' + corDestP + '" stroke-width="2.6"/>' +
        '<circle cx="0" cy="0" r="8" fill="none" stroke="' + corDestP + '" stroke-width="2"/>' +
        '</g>';
    }

    // Fase 4A: Cotas gerais externas da casa (largura total no topo e comprimento total na lateral)
    if (comodos.length) {
      var cgMinX = Infinity, cgMaxX = -Infinity, cgMinY = Infinity, cgMaxY = -Infinity;
      for (var cgi = 0; cgi < comodos.length; cgi++) {
        var cgc = comodos[cgi];
        var cgx = offX + cgc.px, cgy = pad + cgc.py;
        if (cgx < cgMinX) cgMinX = cgx;
        if (cgx + cgc.pw > cgMaxX) cgMaxX = cgx + cgc.pw;
        if (cgy < cgMinY) cgMinY = cgy;
        if (cgy + cgc.ph > cgMaxY) cgMaxY = cgy + cgc.ph;
      }
      var cgW = cgMaxX - cgMinX;
      var cgH = cgMaxY - cgMinY;
      if (cgW > 40 && cgH > 40) {
        var cotaG = '<g class="dem-cotas-gerais" data-cota-geral="1" style="pointer-events:none;">';
        var yTopC = Math.max(10, cgMinY - 12);
        var txtLargG = fmt(cgW / escala, 2) + ' m';
        cotaG += '<line x1="' + r1(cgMinX) + '" y1="' + r1(yTopC) + '" x2="' + r1(cgMaxX) + '" y2="' + r1(yTopC) + '" stroke="#94a3b8" stroke-width="0.9" stroke-opacity="0.75"/>' +
          '<line x1="' + r1(cgMinX) + '" y1="' + r1(yTopC - 3.5) + '" x2="' + r1(cgMinX) + '" y2="' + r1(yTopC + 3.5) + '" stroke="#94a3b8" stroke-width="1"/>' +
          '<line x1="' + r1(cgMaxX) + '" y1="' + r1(yTopC - 3.5) + '" x2="' + r1(cgMaxX) + '" y2="' + r1(yTopC + 3.5) + '" stroke="#94a3b8" stroke-width="1"/>' +
          '<rect x="' + r1((cgMinX + cgMaxX) * 0.5 - 22) + '" y="' + r1(yTopC - 6.5) + '" width="44" height="12" rx="3" fill="#0f172a" fill-opacity="0.88"/>' +
          '<text x="' + r1((cgMinX + cgMaxX) * 0.5) + '" y="' + r1(yTopC + 2.8) + '" text-anchor="middle" font-size="8.6" font-weight="700" fill="#cbd5e1">' + esc(txtLargG) + '</text>';
        var xLatC = cgMinX >= 18 ? (cgMinX - 12) : (cgMaxX + 12);
        var txtCompG = fmt(cgH / escala, 2) + ' m';
        cotaG += '<line x1="' + r1(xLatC) + '" y1="' + r1(cgMinY) + '" x2="' + r1(xLatC) + '" y2="' + r1(cgMaxY) + '" stroke="#94a3b8" stroke-width="0.9" stroke-opacity="0.75"/>' +
          '<line x1="' + r1(xLatC - 3.5) + '" y1="' + r1(cgMinY) + '" x2="' + r1(xLatC + 3.5) + '" y2="' + r1(cgMinY) + '" stroke="#94a3b8" stroke-width="1"/>' +
          '<line x1="' + r1(xLatC - 3.5) + '" y1="' + r1(cgMaxY) + '" x2="' + r1(xLatC + 3.5) + '" y2="' + r1(cgMaxY) + '" stroke="#94a3b8" stroke-width="1"/>' +
          '<g transform="translate(' + r1(xLatC) + ',' + r1((cgMinY + cgMaxY) * 0.5) + ') rotate(-90)">' +
            '<rect x="-22" y="-6.5" width="44" height="12" rx="3" fill="#0f172a" fill-opacity="0.88"/>' +
            '<text x="0" y="2.8" text-anchor="middle" font-size="8.6" font-weight="700" fill="#cbd5e1">' + esc(txtCompG) + '</text>' +
          '</g>';
        cotaG += '</g>';
        s += cotaG;
      }
    }

    // Fase 4A: Alças grandes de redimensionamento no cômodo selecionado (omitidas na prancha limpa)
    if (!modoPrancha && salaSelIdx >= 0) {
      var cSelH = null;
      for (var shi = 0; shi < comodos.length; shi++) {
        if (comodos[shi].origIdx === salaSelIdx) { cSelH = comodos[shi]; break; }
      }
      if (cSelH) {
        var hx = offX + cSelH.px, hy = pad + cSelH.py, hw = cSelH.pw, hh = cSelH.ph;
        s += '<g class="dem-resize-handles" data-resize-group="' + cSelH.origIdx + '">' +
          '<rect data-resize-preview x="' + r1(hx) + '" y="' + r1(hy) + '" width="' + r1(hw) + '" height="' + r1(hh) +
          '" rx="3" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 3" style="display:none;pointer-events:none;"/>' +
          '<text data-resize-lbl x="' + r1(hx + hw / 2) + '" y="' + r1(hy - 8) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#38bdf8" style="display:none;pointer-events:none;"></text>' +
          '<g data-resize-handle="e" data-orig-idx="' + cSelH.origIdx + '" transform="translate(' + r1(hx + hw) + ',' + r1(hy + hh / 2) + ')" style="cursor:ew-resize;touch-action:none;">' +
            '<title>Arraste para alterar a largura (grade 0,10 m)</title>' +
            '<circle cx="0" cy="0" r="22" fill="transparent"/>' +
            '<circle cx="0" cy="0" r="8.5" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>' +
            '<text x="0" y="3.2" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0f172a" style="pointer-events:none;">↔</text>' +
          '</g>' +
          '<g data-resize-handle="s" data-orig-idx="' + cSelH.origIdx + '" transform="translate(' + r1(hx + hw / 2) + ',' + r1(hy + hh) + ')" style="cursor:ns-resize;touch-action:none;">' +
            '<title>Arraste para alterar o comprimento (grade 0,10 m)</title>' +
            '<circle cx="0" cy="0" r="22" fill="transparent"/>' +
            '<circle cx="0" cy="0" r="8.5" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>' +
            '<text x="0" y="3.2" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0f172a" style="pointer-events:none;">↕</text>' +
          '</g>' +
          '<g data-resize-handle="se" data-orig-idx="' + cSelH.origIdx + '" transform="translate(' + r1(hx + hw) + ',' + r1(hy + hh) + ')" style="cursor:nwse-resize;touch-action:none;">' +
            '<title>Arraste para redimensionar largura e comprimento (grade 0,10 m)</title>' +
            '<circle cx="0" cy="0" r="22" fill="transparent"/>' +
            '<circle cx="0" cy="0" r="9.5" fill="#ffd700" stroke="#0f172a" stroke-width="2"/>' +
            '<text x="0" y="3.4" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a" style="pointer-events:none;">⤡</text>' +
          '</g>' +
        '</g>';
      }
    }

    // Guias de alinhamento magnético e mira do centro do cômodo (omitidas na prancha limpa)
    if (!modoPrancha) {
      s += '<line data-guia-x x1="0" y1="0" x2="0" y2="0" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 3" style="display:none;pointer-events:none;"/>';
      s += '<line data-guia-y x1="0" y1="0" x2="0" y2="0" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 3" style="display:none;pointer-events:none;"/>';
      s += '<g data-guia-centro style="display:none;pointer-events:none;">' +
        '<line x1="-10" y1="0" x2="10" y2="0" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
        '<line x1="0" y1="-10" x2="0" y2="10" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="2.5 2"/>' +
        '<circle data-guia-centro-pt cx="0" cy="0" r="3" fill="#38bdf8" stroke="#0f172a" stroke-width="1"/>' +
        '</g>';
    }

    defs += '</defs>';
    s = defs + s;

    // Legenda técnica móvel sempre visível num canto da planta (cores reais dos circuitos + símbolos gráficos + Escala 1:50)
    var tueLinhas = tues.filter(Boolean);
    var temBitolasLeg = mostrarConduites && Array.isArray(resConduites.porBitola) && resConduites.porBitola.length > 0;
    var circsLeg = circsR.filter(Boolean).map(function (cCirc) {
      var tagC = 'C' + fmt(cCirc.num, 0);
      var corC = corCircuitoConduite(tagC);
      var nomeC = String(cCirc.nome || '').trim();
      return { tag: tagC, cor: corC, nome: nomeC };
    });
    var legWReal = Math.max(legW, 580);
    var nColsCirc = 2;
    var nRowsCirc = circsLeg.length ? Math.ceil(circsLeg.length / nColsCirc) : 0;
    var circSecH = nRowsCirc ? (22 + nRowsCirc * 16 + 10) : 0;
    var legH = circSecH + 98;
    var legObj = (r && r.legendaPos && isFinite(parseFloat(r.legendaPos.x)) && isFinite(parseFloat(r.legendaPos.y)))
      ? r.legendaPos
      : legendaPosMem;
    var legX, legY;
    if (legObj && isFinite(parseFloat(legObj.x)) && isFinite(parseFloat(legObj.y))) {
      legX = offX + Math.max(0, Math.round(parseFloat(legObj.x) * escala));
      legY = pad + Math.max(0, Math.round(parseFloat(legObj.y) * escala));
    } else {
      legX = Math.max(pad, offX);
      legY = pad + plantaH + 18;
    }

    var legS = '<g class="dem-legenda" data-x="' + r1(legX) + '" data-y="' + r1(legY) +
      '" data-w="' + r1(legWReal) + '" data-h="' + r1(legH) +
      '" transform="translate(' + r1(legX) + ',' + r1(legY) + ')" style="cursor:move;touch-action:none;">';

    legS += '<rect x="0" y="0" width="' + r1(legWReal) + '" height="' + r1(legH) +
      '" rx="6" fill="#0f172a" fill-opacity="0.94" stroke="currentColor" stroke-opacity="0.32" stroke-width="1.1"/>';

    var lx = 14;
    if (circsLeg.length) {
      legS += texto(lx, 17, 'LEGENDA DE CIRCUITOS (COR = CIRCUITO)', { anchor: 'start', fs: 9.2, b: true });
      var colWLeg = (legWReal - lx * 2) / nColsCirc;
      var maxCharsLeg = Math.max(42, Math.floor((colWLeg - 24) / 4.2));
      for (var cli = 0; cli < circsLeg.length; cli++) {
        var cIt = circsLeg[cli];
        var colI = cli % nColsCirc;
        var rowI = Math.floor(cli / nColsCirc);
        var cxL = lx + colI * colWLeg;
        var cyL = 33 + rowI * 16;
        var descLeg = cIt.nome ? (cIt.tag + ' = ' + cIt.nome) : cIt.tag;
        if (descLeg.length > maxCharsLeg) descLeg = descLeg.slice(0, maxCharsLeg - 1) + '…';
        legS += '<line x1="' + r1(cxL) + '" y1="' + r1(cyL - 3) + '" x2="' + r1(cxL + 18) + '" y2="' + r1(cyL - 3) +
          '" stroke="' + cIt.cor + '" stroke-width="2.6" stroke-linecap="round"/>' +
          '<circle cx="' + r1(cxL + 9) + '" cy="' + r1(cyL - 3) + '" r="2.2" fill="' + cIt.cor + '"/>' +
          '<text x="' + r1(cxL + 24) + '" y="' + r1(cyL) + '" text-anchor="start" font-size="9.2" font-weight="700" fill="' + cIt.cor + '">' +
          esc(cIt.tag) + '</text>' +
          '<text x="' + r1(cxL + 24 + cIt.tag.length * 6.0 + 3) + '" y="' + r1(cyL) + '" text-anchor="start" font-size="9.0" font-weight="400" fill="currentColor">' +
          esc(cIt.nome ? ('= ' + (descLeg.slice(cIt.tag.length + 3))) : '') + '</text>';
      }
      legS += '<line x1="' + r1(lx) + '" y1="' + r1(circSecH - 3) + '" x2="' + r1(legWReal - lx) + '" y2="' + r1(circSecH - 3) +
        '" stroke="currentColor" stroke-opacity="0.18" stroke-width="1"/>';
    }

    var yOffLeg = circSecH;
    var ly = yOffLeg + 20;
    // Linha 1: Ponto de luz (círculo dividido NBR 5444), QDC e Escala 1:50
    var corLuzLeg = corCircuitoConduite(mapaCirc.ilum || 'C1', 'ilum', 0);
    legS += '<circle cx="' + r1(lx + 6) + '" cy="' + r1(ly - 3) + '" r="6" fill="none" stroke="' + corLuzLeg + '" stroke-width="1.5"/>' +
      '<line x1="' + r1(lx + 6) + '" y1="' + r1(ly - 9) + '" x2="' + r1(lx + 6) + '" y2="' + r1(ly + 3) + '" stroke="' + corLuzLeg + '" stroke-width="1.1"/>' +
      '<line x1="' + r1(lx) + '" y1="' + r1(ly - 3) + '" x2="' + r1(lx + 6) + '" y2="' + r1(ly - 3) + '" stroke="' + corLuzLeg + '" stroke-width="1.1"/>' +
      texto(lx + 16, ly, 'Luz (Cmd/Circ/VA)', { anchor: 'start', fs: 9.8 });

    var lx3 = lx + 148;
    legS += '<rect x="' + r1(lx3) + '" y="' + r1(ly - 9) + '" width="12" height="10" fill="none" stroke="#ffd700" stroke-width="1.3"/>' +
      '<polygon points="' + r1(lx3) + ',' + r1(ly + 1) + ' ' + r1(lx3 + 12) + ',' + r1(ly - 9) + ' ' + r1(lx3 + 12) + ',' + r1(ly + 1) + '" fill="#ffd700"/>' +
      texto(lx3 + 17, ly, 'QDC', { anchor: 'start', fs: 9.8 });

    var metrosLeg = (ultimoResumoConduites && ultimoResumoConduites.metrosTotais > 0)
      ? ultimoResumoConduites.metrosTotais
      : resConduites.metrosTotais;
    if (mostrarConduites && metrosLeg > 0) {
      var lx4 = lx3 + 48;
      legS += '<line x1="' + r1(lx4) + '" y1="' + r1(ly - 3.5) + '" x2="' + r1(lx4 + 12) + '" y2="' + r1(ly - 3.5) + '" stroke="currentColor" stroke-width="1.5"/>' +
        texto(lx4 + 15, ly, 'Teto', { anchor: 'start', fs: 8.8, b: true });
      var lx5 = lx4 + 40;
      legS += '<line x1="' + r1(lx5) + '" y1="' + r1(ly - 3.5) + '" x2="' + r1(lx5 + 12) + '" y2="' + r1(ly - 3.5) + '" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3.5 2"/>' +
        texto(lx5 + 15, ly, 'Entre tomadas (~' + fmt(metrosLeg, 1) + ' m)', { anchor: 'start', fs: 8.8, b: true });
    }

    legS += texto(legWReal - 14, ly, 'Escala 1:50 (1 m = 2 cm)', { anchor: 'end', fs: 9.8, b: true });

    // Linha 2: Tomadas por altura (NBR 5444) + TUE destacada
    var tyL = yOffLeg + 39;
    legS += texto(lx, tyL, 'Tomadas:', { anchor: 'start', fs: 9.2, b: true });
    var tomLeg = [
      { alt: 'baixa', cor: '#0ea5e9', tue: false, txt: 'Baixa (0,30 m)', off: 64  },
      { alt: 'media', cor: '#0ea5e9', tue: false, txt: 'Média (1,10 m)', off: 162 },
      { alt: 'alta',  cor: '#0ea5e9', tue: false, txt: 'Alta (2,20 m)',  off: 262 },
      { alt: 'media', cor: '#fb923c', tue: true,  txt: 'TUE (dedic.)',   off: 356 }
    ];
    tomLeg.forEach(function (tl) {
      legS += '<g transform="translate(' + r1(lx + tl.off) + ',' + r1(tyL - 2.5) + ')">' +
        simboloTomadaSvg(tl.alt, tl.cor, tl.tue) + '</g>' +
        texto(lx + tl.off + 9, tyL, tl.txt, { anchor: 'start', fs: 8.8 });
    });

    // Linha 3: Símbolos dos 5 tipos de interruptores
    var iyL = yOffLeg + 58;
    legS += texto(lx, iyL, 'Interruptores:', { anchor: 'start', fs: 9.2, b: true });
    var intLeg = [
      { tipo: 'simples',  txt: 'Simples (S)',    off: 78  },
      { tipo: 'duplo',    txt: 'Duplo (2S)',     off: 162 },
      { tipo: 'triplo',   txt: 'Triplo (3S)',    off: 244 },
      { tipo: 'threeway', txt: 'Three-Way (3W)', off: 326 },
      { tipo: 'fourway',  txt: 'Four-Way (4W)',  off: 432 }
    ];
    intLeg.forEach(function (il) {
      legS += simboloInterruptorSvg(il.tipo, lx + il.off, iyL - 3, 4.4) +
        texto(lx + il.off + 8, iyL, il.txt, { anchor: 'start', fs: 8.8 });
    });

    // Linha 4: Barra de escala gráfica real 1:50 (0 — 1 m — 2 m) + Porta / Janela
    var sbY = yOffLeg + 72;
    var umM = escala;
    var doisM = escala * 2;
    legS += texto(lx, sbY + 9, 'Escala:', { anchor: 'start', fs: 9.2, b: true });
    var sbX = lx + 44;
    legS += '<rect x="' + r1(sbX) + '" y="' + r1(sbY + 2) + '" width="' + r1(umM) + '" height="5.5" fill="currentColor" stroke="currentColor" stroke-width="1"/>' +
      '<rect x="' + r1(sbX + umM) + '" y="' + r1(sbY + 2) + '" width="' + r1(umM) + '" height="5.5" fill="none" stroke="currentColor" stroke-width="1"/>' +
      texto(sbX, sbY + 18, '0', { anchor: 'middle', fs: 8.2 }) +
      texto(sbX + umM, sbY + 18, '1 m', { anchor: 'middle', fs: 8.2, b: true }) +
      texto(sbX + doisM, sbY + 18, '2 m', { anchor: 'middle', fs: 8.2, b: true });
    // Símbolos de Porta (90°), Janela, Vão livre e Porta sanfonada ao lado da barra de escala
    var pxLeg = sbX + doisM + 18;
    legS += '<line x1="' + r1(pxLeg) + '" y1="' + r1(sbY + 10) + '" x2="' + r1(pxLeg) + '" y2="' + r1(sbY) + '" stroke="#f8fafc" stroke-width="1.8"/>' +
      '<path d="M ' + r1(pxLeg) + ' ' + r1(sbY) + ' A 10 10 0 0 1 ' + r1(pxLeg + 10) + ' ' + r1(sbY + 10) + '" fill="none" stroke="#94a3b8" stroke-width="1.1" stroke-dasharray="2.5 1.8"/>' +
      texto(pxLeg + 14, sbY + 9, 'Porta (90°)', { anchor: 'start', fs: 8.8 });
    var jxLeg = pxLeg + 72;
    legS += '<line x1="' + r1(jxLeg) + '" y1="' + r1(sbY + 3) + '" x2="' + r1(jxLeg + 15) + '" y2="' + r1(sbY + 3) + '" stroke="#38bdf8" stroke-width="1.2"/>' +
      '<line x1="' + r1(jxLeg) + '" y1="' + r1(sbY + 5.5) + '" x2="' + r1(jxLeg + 15) + '" y2="' + r1(sbY + 5.5) + '" stroke="#e0f2fe" stroke-width="1.1"/>' +
      '<line x1="' + r1(jxLeg) + '" y1="' + r1(sbY + 8) + '" x2="' + r1(jxLeg + 15) + '" y2="' + r1(sbY + 8) + '" stroke="#38bdf8" stroke-width="1.2"/>' +
      texto(jxLeg + 19, sbY + 9, 'Janela', { anchor: 'start', fs: 8.8 });
    var vxLeg = jxLeg + 56;
    legS += '<line x1="' + r1(vxLeg) + '" y1="' + r1(sbY + 2) + '" x2="' + r1(vxLeg) + '" y2="' + r1(sbY + 9) + '" stroke="currentColor" stroke-width="1.6"/>' +
      '<line x1="' + r1(vxLeg + 13) + '" y1="' + r1(sbY + 2) + '" x2="' + r1(vxLeg + 13) + '" y2="' + r1(sbY + 9) + '" stroke="currentColor" stroke-width="1.6"/>' +
      '<line x1="' + r1(vxLeg + 2) + '" y1="' + r1(sbY + 5.5) + '" x2="' + r1(vxLeg + 11) + '" y2="' + r1(sbY + 5.5) + '" stroke="currentColor" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2.5 2"/>' +
      texto(vxLeg + 17, sbY + 9, 'Vão livre', { anchor: 'start', fs: 8.8 });
    var sxLeg = vxLeg + 64;
    legS += '<line x1="' + r1(sxLeg) + '" y1="' + r1(sbY + 2) + '" x2="' + r1(sxLeg) + '" y2="' + r1(sbY + 9) + '" stroke="#e2e8f0" stroke-width="2"/>' +
      '<line x1="' + r1(sxLeg + 18) + '" y1="' + r1(sbY + 2) + '" x2="' + r1(sxLeg + 18) + '" y2="' + r1(sbY + 9) + '" stroke="#e2e8f0" stroke-width="1.4"/>' +
      '<polyline points="' + r1(sxLeg) + ',' + r1(sbY + 5.5) + ' ' + r1(sxLeg + 2.5) + ',' + r1(sbY + 2.5) + ' ' + r1(sxLeg + 5.8) + ',' + r1(sbY + 8.5) + ' ' + r1(sxLeg + 9.1) + ',' + r1(sbY + 2.5) + ' ' + r1(sxLeg + 12.2) + ',' + r1(sbY + 8.5) + ' ' + r1(sxLeg + 13.5) + ',' + r1(sbY + 5.5) + '" fill="none" stroke="#f8fafc" stroke-width="1.4" stroke-linejoin="miter" stroke-linecap="round"/>' +
      '<line x1="' + r1(sxLeg + 13.5) + '" y1="' + r1(sbY + 5.5) + '" x2="' + r1(sxLeg + 18) + '" y2="' + r1(sbY + 5.5) + '" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 1.5"/>' +
      texto(sxLeg + 22, sbY + 9, 'Porta sanfonada', { anchor: 'start', fs: 8.8 });

    legS += '</g>';
    if (!modoPrancha) {
      s += legS;
    }

    // Monta dinamicamente o conteúdo das notas (alturas, eletrodutos NBR 5410 ≤40% e TUEs) para o bloco recolhível
    var notasLinhas = [];
    notasLinhas.push(
      '<div style="font-weight:700;">Alturas ref. (piso acabado): Interruptores 1,10 m • TUG baixa 0,30 m • média 1,10 m • alta 2,20 m • QDC 1,40–1,60 m</div>'
    );
    notasLinhas.push(
      '<div style="color:#94a3b8;font-size:10.5px;margin-top:2px;">Nota: A NBR 5410 não fixa altura única obrigatória; valores usuais de projeto / acessibilidade (NBR 9050: comandos 0,40–1,00 m).</div>'
    );
    if (temBitolasLeg) {
      var bitTxt = resConduites.porBitola.map(function (b) {
        return 'DN ' + b.bitola + ' mm (' + b.pol + '): ~' + fmt(b.metros, 1) + ' m';
      }).join(' • ');
      notasLinhas.push(
        '<div style="font-weight:700;color:#7dd3fc;margin-top:5px;">Eletrodutos (NBR 5410 ≤40%): ' + esc(bitTxt) + ' • Total: ~' + esc(fmt(resConduites.metrosTotais, 1)) + ' m</div>'
      );
    }
    if (tueLinhas.length) {
      var tuesItens = tueLinhas.map(function (t, tiL) {
        var o = t.orig || {};
        var altL = ALTURAS_TOM[normAlturaTom(o.alt, alturaPadraoTue(o.nome))];
        var tagL = (mapaCirc.tues[tiL] && mapaCirc.tues[tiL].tag) ? (mapaCirc.tues[tiL].tag + ' — ') : '';
        return '<div style="padding-left:10px;">• ' + esc(tagL + (o.nome || 'Equipamento') + ' — ' + num(t.qtd, 1) + '× ' + fmt(t.w, 0) +
          ' W (FP ' + fmt(t.fp, 2) + ') = ' + fmt(t.va, 0) + ' VA • h≈' + altL.m) + '</div>';
      }).join('');
      notasLinhas.push(
        '<div style="margin-top:5px;"><div style="font-weight:700;">TUEs (circuitos dedicados):</div>' + tuesItens + '</div>'
      );
    } else {
      notasLinhas.push('<div style="margin-top:5px;font-weight:700;">TUEs: nenhuma cadastrada.</div>');
    }
    ultimasNotasPlantaHtml = notasLinhas.join('');

    if (modoPrancha) {
      var pMinX = Infinity, pMaxX = -Infinity, pMinY = Infinity, pMaxY = -Infinity;
      for (var pbi = 0; pbi < comodos.length; pbi++) {
        var pbc = comodos[pbi];
        var px1 = offX + pbc.px, py1 = pad + pbc.py;
        if (px1 < pMinX) pMinX = px1;
        if (px1 + pbc.pw > pMaxX) pMaxX = px1 + pbc.pw;
        if (py1 < pMinY) pMinY = py1;
        if (py1 + pbc.ph > pMaxY) pMaxY = py1 + pbc.ph;
      }
      if (!isFinite(pMinX)) { pMinX = offX; pMaxX = offX + plantaW; pMinY = pad; pMaxY = pad + plantaH; }
      ultimasDimensoesCasaM = {
        larguraM: +((pMaxX - pMinX) / escala).toFixed(2),
        comprimentoM: +((pMaxY - pMinY) / escala).toFixed(2)
      };
      var vbMinX = Math.max(0, Math.min(pMinX - 24, qdcBadgeCaixaRot.x1 - 14));
      var vbMinY = Math.max(0, Math.min(pMinY - 26, qdcBadgeCaixaRot.y1 - 28));
      var vbMaxX = Math.max(pMaxX + 20, qdcBadgeCaixaRot.x2 + 14);
      var vbMaxY = Math.max(pMaxY + 20, qdcBadgeCaixaRot.y2 + 14);
      var vbW = Math.max(200, vbMaxX - vbMinX);
      var vbH = Math.max(160, vbMaxY - vbMinY);
      if (aberturasSvg) s += '<g class="dem-camada-aberturas">' + aberturasSvg + '</g>';
      return '<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision" class="prancha-planta-svg" data-planta-prancha-svg="1" data-camada-ativa="' + esc(modoPranchaCamada || 'tudo') + '" data-escala="' + r1(escala) +
        '" viewBox="' + r1(vbMinX) + ' ' + r1(vbMinY) + ' ' + r1(vbW) + ' ' + r1(vbH) +
        '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Planta baixa elétrica limpa para prancha"><title>Planta baixa elétrica — Escala 1:50</title>' + s + '</svg>';
    }

    svgW = Math.max(svgW, legX + legWReal + pad, qdcBadgeCaixaRot.x2 + pad);
    var svgH = Math.max(pad + plantaH + pad, legY + legH + pad, qdcBadgeCaixaRot.y2 + pad);
    var larguraCm = +(svgW / PX_POR_CM).toFixed(2);
    var alturaCm = +(svgH / PX_POR_CM).toFixed(2);
    var vbXOut = 0, vbYOut = 0, vbWOut = svgW, vbHOut = svgH;
    var focoAttr = '';
    if (focoComodoIdx >= 0) {
      var cFoco = null;
      for (var fi = 0; fi < comodos.length; fi++) {
        if (comodos[fi].origIdx === focoComodoIdx) { cFoco = comodos[fi]; break; }
      }
      if (cFoco) {
        var fx0 = offX + cFoco.px, fy0 = pad + cFoco.py, fw0 = cFoco.pw, fh0 = cFoco.ph;
        var padF = 28;
        vbXOut = Math.max(0, fx0 - padF);
        vbYOut = Math.max(0, fy0 - padF);
        vbWOut = fw0 + padF * 2;
        vbHOut = fh0 + padF * 2;
        focoAttr = ' data-foco-comodo="' + focoComodoIdx + '"';
        // Máscara externa sutil para eletrodutos que saem para outros cômodos aparecerem cortados e esmaecidos na borda
        s += '<path class="dem-foco-mask" fill-rule="evenodd" d="M ' + r1(vbXOut - 10) + ' ' + r1(vbYOut - 10) +
          ' H ' + r1(vbXOut + vbWOut + 10) + ' V ' + r1(vbYOut + vbHOut + 10) + ' H ' + r1(vbXOut - 10) + ' Z' +
          ' M ' + r1(fx0 - 2) + ' ' + r1(fy0 - 2) + ' h ' + r1(fw0 + 4) + ' v ' + r1(fh0 + 4) + ' h ' + r1(-(fw0 + 4)) + ' Z"' +
          ' fill="rgba(15,23,42,0.80)" style="pointer-events:none;"/>';
        // Parte 6G: aberturas do cômodo em foco E de paredes compartilhadas com vizinhos desenhadas ACIMA da máscara
        if (aberturasItens.length) {
          var abFocoSvg = '';
          for (var afi = 0; afi < aberturasItens.length; afi++) {
            var itAf = aberturasItens[afi];
            var ehDoFoco = (itAf.origIdx === focoComodoIdx);
            var naParedeFoco = (itAf.ax >= fx0 - 8 && itAf.ax <= fx0 + fw0 + 8 && itAf.ay >= fy0 - 8 && itAf.ay <= fy0 + fh0 + 8);
            if (ehDoFoco || naParedeFoco) {
              abFocoSvg += itAf.html.replace('class="dem-abertura"', 'class="dem-abertura" data-foco-visivel="1"');
            }
          }
          if (abFocoSvg) s += '<g class="dem-camada-aberturas">' + abFocoSvg + '</g>';
        }
      } else {
        focoComodoIdx = -1;
        if (aberturasSvg) s += '<g class="dem-camada-aberturas">' + aberturasSvg + '</g>';
      }
    } else if (aberturasSvg) {
      s += '<g class="dem-camada-aberturas">' + aberturasSvg + '</g>';
    }
    var taSvg = (zoomPlanta > 1 && modoNavegarPlanta) ? 'pan-x pan-y' : 'none';
    var estiloZoomSvg = (zoomPlanta > 1 && focoComodoIdx < 0)
      ? ('--planta-w-cm:' + larguraCm + 'cm;--planta-h-cm:' + alturaCm + 'cm;width:' + Math.round(zoomPlanta * 100) + '%;max-width:none;height:auto;display:block;touch-action:' + taSvg + ';user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;')
      : ('--planta-w-cm:' + larguraCm + 'cm;--planta-h-cm:' + alturaCm + 'cm;width:100%;max-width:' + larguraCm + 'cm;height:auto;display:block;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;');
    return '<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision" data-planta-svg="1"' + focoAttr + ' data-camada-ativa="' + esc(visaoPlanta) + '" data-zoom-ativo="' + ((zoomPlanta > 1 && focoComodoIdx < 0) ? '1' : '0') + '" data-escala="' + r1(escala) +
      '" data-offx="' + r1(offX) + '" data-pad="' + pad + '" viewBox="' + r1(vbXOut) + ' ' + r1(vbYOut) + ' ' + r1(vbWOut) + ' ' + r1(vbHOut) +
      '" style="' + estiloZoomSvg + '" ' +
      'role="img" aria-label="Planta baixa técnica escala 1:50"><title>Planta baixa técnica — Escala 1:50</title>' + s + '</svg>';
  }

  /* ============================ UNIFILAR QDC ============================== */
  function obterDadosDemandaQdc(r) {
    var potInst = num(r && r.potenciaInstalada, 0);
    if (potInst <= 0 && r && Array.isArray(r.circuitos)) {
      for (var ci = 0; ci < r.circuitos.length; ci++) {
        potInst += num(r.circuitos[ci] && r.circuitos[ci].va, 0);
      }
    }
    var fdRaw = (r && r.fatorDemanda !== undefined && r.fatorDemanda !== null && r.fatorDemanda !== '')
      ? parseFloat(String(r.fatorDemanda).replace(',', '.'))
      : NaN;
    if (!isFinite(fdRaw) || fdRaw <= 0) {
      try {
        var elFdDom = (typeof document !== 'undefined') ? document.getElementById('dem-fd') : null;
        if (elFdDom && elFdDom.value !== '') {
          var fdDom = parseFloat(String(elFdDom.value).replace(',', '.'));
          if (isFinite(fdDom) && fdDom > 0) fdRaw = fdDom;
        }
      } catch (_) {}
    }
    var demRaw = (r && r.demandaVA !== undefined && r.demandaVA !== null && isFinite(parseFloat(r.demandaVA)))
      ? parseFloat(r.demandaVA)
      : NaN;
    var fdVal = (isFinite(fdRaw) && fdRaw > 0)
      ? fdRaw
      : ((potInst > 0 && isFinite(demRaw) && demRaw > 0) ? (demRaw / potInst) : 0.80);
    var demEsperada = Math.round(potInst * fdVal);
    var demVA = (isFinite(demRaw) && demRaw > 0 && Math.abs(demRaw - demEsperada) <= 2)
      ? Math.round(demRaw)
      : demEsperada;
    return { potInst: potInst, demVA: demVA, fdVal: fdVal };
  }

  function desenharUnifilar(r) {
    if (!r) return vazio('Sem dados para o diagrama unifilar.');

    var circuitos = Array.isArray(r.circuitos) ? r.circuitos.filter(Boolean) : [];
    var conc = obterInfoConcessionaria(r);
    var enel = conc.dados;
    var n = circuitos.length;
    var colW = 130;
    var W = Math.max(760, n * colW + 40);
    var cx = W / 2;
    var bw = 250;                       // largura das caixas centrais
    var s = '';

    var demInfoU = obterDadosDemandaQdc(r);
    var potInstU = demInfoU.potInst;
    var demVaU = demInfoU.demVA;
    var fdValU = demInfoU.fdVal;
    var tituloUnif = 'DIAGRAMA UNIFILAR DO QDC — ' + fmt(r.tensao, 0) + ' V (' + (r.sistema || 'F+N') + ') • Pot. Instalada: ' +
      fmt(potInstU, 0) + ' VA • Demanda: ' + fmt(demVaU, 0) + ' VA (FD global didático ' + fmt(fdValU, 2) + ')';
    s += texto(cx, 18, tituloUnif, { fs: 10.8, b: true });

    // Cadeia principal (de cima para baixo)
    s += caixa(cx - bw / 2, 32, bw, 44, [
      { t: conc.tituloRede, b: true },
      { t: String(enel.tipo || 'Baixa tensão'), fs: 10 },
      { t: fmt(r.tensao, 0) + ' V • ' + (r.sistema || 'F+N'), fs: 10 }
    ], '#fbbf24');
    s += linha(cx, 76, cx, 102);

    s += caixa(cx - bw / 2, 102, bw, 50, [
      { t: 'Disjuntor de Entrada (' + conc.nomeCurto + ')', b: true },
      { t: fmt(enel.disjEnel, 0) + ' A', fs: 12, b: true },
      { t: 'Ramal ' + fmt(enel.cabo, 0) + ' mm² • Terra mín. ' + fmt(enel.terra, 0) + ' mm²', fs: 9.5 }
    ]);
    s += linha(cx, 152, cx, 178);

    s += caixa(cx - 70, 178, 140, 34, [{ t: 'Medidor (kWh)', b: true }]);
    s += linha(cx, 212, cx, 238);

    s += caixa(cx - bw / 2, 238, bw, 52, [
      { t: 'Disjuntor Geral — ' + fmt(r.disjGeral, 0) + ' A', b: true, fs: 11.5 },
      { t: 'Pot. Instalada: ' + fmt(potInstU, 0) + ' VA', fs: 9.5 },
      { t: 'Demanda: ' + fmt(demVaU, 0) + ' VA (FD global didático ' + fmt(fdValU, 2) + ')', fs: 8.8 }
    ], '#ffd700');

    // Haste de terra (lado esquerdo, na altura do disjuntor de entrada)
    var hx = cx - bw / 2 - 30 - 190;
    s += linha(cx - bw / 2, 127, cx - bw / 2 - 30, 127, ' stroke-dasharray="5 3"');
    s += caixa(hx, 108, 190, 38, [
      { t: 'Haste de aterramento 2,40 m', b: true, fs: 10 },
      { t: 'Terra mín. ' + fmt(enel.terra, 0) + ' mm² (PE)', fs: 9.5 }
    ], '#22c55e');

    // DPS (lado direito, logo após o disjuntor geral, antes do barramento QDC)
    s += linha(cx, 308, cx + bw / 2 + 30, 308, ' stroke-dasharray="5 3"');
    s += caixa(cx + bw / 2 + 30, 289, 190, 38, [
      { t: 'DPS', b: true, fs: 10 },
      { t: String(r.dps || '—'), fs: 9.5 }
    ], '#f87171');

    // Ligação direta do Disjuntor Geral ao Barramento QDC (sem passar C1/C2 pelo IDR)
    var busY = 338;
    s += linha(cx, 290, cx, busY);

    if (!n) {
      s += linha(cx - 80, busY, cx + 80, busY, ' stroke-width="3"');
      s += texto(cx, busY + 30, 'Nenhum circuito: adicione cômodos ou TUEs.', { fs: 11 });
      var Hv = busY + 56;
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r1(W) + ' ' + Hv +
        '" width="100%" style="max-width:' + Math.round(W) + 'px;height:auto;display:block;margin:0 auto;" ' +
        'role="img" aria-label="Diagrama unifilar do QDC">' + s + '</svg>';
    }

    var x0 = (W - n * colW) / 2 + colW / 2;
    var xsDiretos = [];
    var xsIdr = [];
    for (var iu = 0; iu < n; iu++) {
      if (circuitos[iu].idr) xsIdr.push(x0 + iu * colW);
      else xsDiretos.push(x0 + iu * colW);
    }
    var temIdrU = xsIdr.length > 0;
    var idrCxU = temIdrU ? ((Math.min.apply(null, xsIdr) + Math.max.apply(null, xsIdr)) * 0.5) : cx;

    // Barramento QDC: conecta DJ Geral, circuitos diretos (sem IDR, ex.: C1/C2) e a derivação para o IDR
    var pontosBusQdc = [cx].concat(xsDiretos);
    if (temIdrU) pontosBusQdc.push(idrCxU);
    var busIni = Math.min.apply(null, pontosBusQdc);
    var busFim = Math.max.apply(null, pontosBusQdc);
    if (busFim - busIni < 80) {
      busIni = Math.min(busIni, cx - 40);
      busFim = Math.max(busFim, cx + 40);
    }
    s += linha(busIni, busY, busFim, busY, ' stroke-width="3.5"');
    s += texto(busIni, busY - 8, 'Barramento QDC', { anchor: 'start', fs: 9.5, b: true });

    // Ramo do IDR alimentando exclusivamente os circuitos com proteção diferencial (ex.: C3 a C6)
    var busIdrY = busY + 86;
    if (temIdrU) {
      var idrW = Math.min(230, Math.max(170, (Math.max.apply(null, xsIdr) - Math.min.apply(null, xsIdr)) + 40));
      var idrMinX = Math.min.apply(null, xsIdr);
      var idrMaxX = Math.max.apply(null, xsIdr);
      s += linha(idrCxU, busY, idrCxU, busY + 22, ' stroke="#34d399"');
      s += caixa(idrCxU - idrW / 2, busY + 22, idrW, 38, [
        { t: 'IDR ' + String(r.idr || '40 A / 30 mA'), b: true, fs: 10.5, fill: '#34d399' },
        { t: 'Proteção diferencial (circuitos c/ IDR)', fs: 8.6 }
      ], '#34d399');
      s += linha(idrCxU, busY + 60, idrCxU, busIdrY, ' stroke="#34d399"');
      var idrBarIni = Math.min(idrMinX, idrCxU - 24);
      var idrBarFim = Math.max(idrMaxX, idrCxU + 24);
      s += linha(idrBarIni, busIdrY, idrBarFim, busIdrY, ' stroke="#34d399" stroke-width="3.2"');
      s += texto(idrBarIni, busIdrY - 7, 'Barramento Pós-IDR', { anchor: 'start', fs: 9, b: true, fill: '#34d399' });
    }

    var yDisjU = temIdrU ? (busIdrY + 22) : (busY + 18);
    var maxY = yDisjU;
    circuitos.forEach(function (c, i) {
      var x = x0 + i * colW;
      var bx = x - 52;
      var yOrigC = c.idr ? busIdrY : busY;
      // Alimentação do disjuntor a partir do barramento correspondente (Direto QDC ou Pós-IDR)
      s += linha(x, yOrigC, x, yDisjU, c.idr ? ' stroke="#34d399"' : '');
      s += caixa(bx, yDisjU, 104, 34, [
        { t: fmt(c.disj, 0) + ' A • Curva ' + (c.curva || '—'), b: true, fs: 10 }
      ], c.idr ? '#34d399' : 'currentColor');
      if (c.idr) {
        s += '<rect x="' + r1(bx + 70) + '" y="' + r1(yDisjU - 7) + '" width="30" height="13" rx="4" fill="#064e3b" stroke="#34d399" stroke-width="1"/>' +
          texto(bx + 85, yDisjU + 3, 'IDR', { fs: 8.5, b: true, fill: '#6ee7b7' });
      }
      // Condutor
      s += linha(x, yDisjU + 34, x, yDisjU + 64);
      s += texto(x + 5, yDisjU + 52, fmt(c.cabo, 1) + ' mm²', { anchor: 'start', fs: 9.5 });
      // Carga
      var nomeL = quebrarTexto(c.nome, 17, 3);
      var linhasCarga = [{ t: 'C' + fmt(c.num, 0), b: true, fs: 11 }];
      nomeL.forEach(function (t) { linhasCarga.push({ t: t, fs: 9.5 }); });
      linhasCarga.push({ t: fmt(c.va, 0) + ' VA • ' + fmt(c.ib, 1) + ' A', fs: 10.5 });
      var h = 13 * linhasCarga.length + 12;
      s += caixa(x - 58, yDisjU + 64, 116, h, linhasCarga);
      maxY = Math.max(maxY, yDisjU + 64 + h);
    });

    var H = maxY + 24;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r1(W) + ' ' + r1(H) +
      '" width="100%" style="min-width:' + Math.round(Math.min(W, 1100) * 0.8) + 'px;max-width:' + Math.round(W) +
      'px;height:auto;display:block;margin:0 auto;" role="img" aria-label="Diagrama unifilar do QDC">' + s + '</svg>';
  }

  /* ============================ MULTIFILAR QDC ============================ */
  function desenharMultifilar(r) {
    if (!r) return vazio('Sem dados para o diagrama multifilar do QDC.');

    var circuitos = Array.isArray(r.circuitos) ? r.circuitos.filter(Boolean) : [];
    var concM = obterInfoConcessionaria(r);
    var enel = concM.dados;
    var n = circuitos.length;
    var sysRaw = String(r.sistema || 'F+N');
    var ehTrifasico = /3f|trif/i.test(sysRaw);
    var ehBifasicoSemNeutro = !ehTrifasico && /(^|\b)(2f|f\+f)(\b|$)/i.test(sysRaw) && !/\+n/i.test(sysRaw);
    var ehBifasicoComNeutro = !ehTrifasico && !ehBifasicoSemNeutro && (/2f|f\+f|bif/i.test(sysRaw));
    var nFases = ehTrifasico ? 3 : ((ehBifasicoSemNeutro || ehBifasicoComNeutro) ? 2 : 1);
    var temNeutro = !ehBifasicoSemNeutro;

    var COR_FASES = ['#ef4444', '#f59e0b', '#a855f7'];
    var NOME_FASES = nFases === 1 ? ['F'] : (nFases === 2 ? ['F1', 'F2'] : ['F1', 'F2', 'F3']);
    var COR_N = '#38bdf8';
    var COR_N_IDR = '#0ea5e9';
    var COR_PE = '#22c55e';

    var colW = 148;
    var padLat = 76;
    var W = Math.max(880, n * colW + padLat * 2);
    var cx = W / 2;
    var qdcX = 18;
    var qdcW = W - 36;
    var s = '';

    function fio(x1, y1, x2, y2, corF, sw, dash) {
      return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) +
        '" stroke="' + corF + '" stroke-width="' + (sw || 2) + '" stroke-linecap="round"' +
        (dash ? (' stroke-dasharray="' + dash + '"') : '') + '/>';
    }
    function noFio(x, y, corF, rad) {
      return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + (rad || 3.1) + '" fill="' + corF + '"/>';
    }
    function simboloPoloDisj(x, yTop, yBot, corF) {
      var ym = (yTop + yBot) * 0.5;
      return fio(x, yTop, x, ym - 6, corF, 2) +
        '<line x1="' + r1(x) + '" y1="' + r1(ym - 6) + '" x2="' + r1(x - 5.5) + '" y2="' + r1(ym + 5) + '" stroke="' + corF + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="' + r1(x) + '" cy="' + r1(ym - 6) + '" r="1.8" fill="' + corF + '"/>' +
        '<circle cx="' + r1(x) + '" cy="' + r1(ym + 6) + '" r="1.8" fill="' + corF + '"/>' +
        fio(x, ym + 6, x, yBot, corF, 2);
    }

    // Cabeçalho e legenda de condutores NBR 5410 (Potência Instalada + Demanda com Fator de Demanda)
    var demInfoM = obterDadosDemandaQdc(r);
    var potInst = demInfoM.potInst;
    var demVA = demInfoM.demVA;
    var fdVal = demInfoM.fdVal;
    var tituloMult = 'DIAGRAMA MULTIFILAR DO QDC — ' + fmt(r.tensao, 0) + ' V (' + sysRaw + ') • Pot. Instalada: ' +
      fmt(potInst, 0) + ' VA • Demanda: ' + fmt(demVA, 0) + ' VA (FD global didático ' + fmt(fdVal, 2) + ')';
    s += texto(qdcX + 6, 18, tituloMult, {
      anchor: 'start', fs: 11.2, b: true
    });
    var legItems = [];
    for (var lf = 0; lf < nFases; lf++) legItems.push({ cor: COR_FASES[lf], txt: 'Fase (' + NOME_FASES[lf] + ')' });
    if (temNeutro) legItems.push({ cor: COR_N, txt: 'Neutro (N)' });
    legItems.push({ cor: COR_PE, txt: 'Proteção / Terra (PE)' });
    var lxCur = qdcX + 6;
    for (var li = 0; li < legItems.length; li++) {
      s += fio(lxCur, 34, lxCur + 20, 34, legItems[li].cor, 2.8);
      s += texto(lxCur + 26, 37.5, legItems[li].txt, { anchor: 'start', fs: 9.8 });
      lxCur += 26 + legItems[li].txt.length * 6.2 + 16;
    }

    // Cálculo das cotas verticais do QDC
    var yQdcTop = 50;
    var yEntTop = 62;
    var yEntBot = 102;
    var yDjTop = 132;
    var yDjBot = 186;
    var yBusPE = 230;
    var yBusN = 256;
    var yBusF0 = temNeutro ? 282 : 258;
    var gapBusF = 16;
    var yAfterBusF = yBusF0 + (nFases - 1) * gapBusF;

    var temAlgumIdr = false;
    var idrCols = [];
    var x0 = n ? ((W - n * colW) / 2 + colW / 2) : cx;
    for (var ic = 0; ic < n; ic++) {
      if (circuitos[ic].idr) {
        temAlgumIdr = true;
        idrCols.push(x0 + ic * colW);
      }
    }

    var yIdrTop = yAfterBusF + 26;
    var yIdrBot = yIdrTop + 44;
    var yBusFIdr0 = yIdrBot + 24;
    var yBusNIdr = yBusFIdr0 + (nFases - 1) * 14 + 20;
    var yDisjCirc = temAlgumIdr
      ? ((temNeutro ? yBusNIdr : (yBusFIdr0 + (nFases - 1) * 14)) + 30)
      : (yAfterBusF + 34);
    var hDisjCirc = 42;
    var yQdcBot = n ? (yDisjCirc + hDisjCirc + 30) : (yAfterBusF + 90);

    // Moldura do Quadro de Distribuição (QDC)
    s += '<rect x="' + r1(qdcX) + '" y="' + r1(yQdcTop) + '" width="' + r1(qdcW) + '" height="' + r1(yQdcBot - yQdcTop) +
      '" rx="10" fill="rgba(148,163,184,0.04)" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.3" stroke-dasharray="6 4"/>';
    s += texto(qdcX + qdcW - 10, yQdcTop + 14, 'INTERIOR DO QDC', { anchor: 'end', fs: 9, b: true });

    // 1) Bloco de Entrada do Quadro (Ramal Concessionária / Medidor -> QDC)
    var entW = 290;
    s += caixa(cx - entW / 2, yEntTop, entW, yEntBot - yEntTop, [
      { t: 'ENTRADA QDC — Ramal ' + concM.nomeCurto + ' ' + fmt(enel.disjEnel, 0) + ' A', b: true, fs: 10.5 },
      { t: 'Condutores: ' + fmt(enel.cabo, 0) + ' mm² • Terra (PE): ' + fmt(enel.terra, 0) + ' mm²', fs: 9.5 }
    ], '#fbbf24');

    // Posições horizontais dos condutores de entrada
    var djX = cx - 70;
    var djW = Math.max(124, nFases * 28 + 68);
    var faseXIn = [];
    for (var f0 = 0; f0 < nFases; f0++) {
      faseXIn.push(djX + 22 + f0 * 24);
    }
    var xNIn = djX + djW + 26;
    var xPeIn = qdcX + 128;

    // Bloco Haste / BEP à esquerda
    var bepW = 166;
    var bepX = Math.max(qdcX + 14, Math.min(djX - bepW - 36, xPeIn - bepW / 2));
    xPeIn = bepX + bepW / 2;
    s += caixa(bepX, yDjTop + 4, bepW, 44, [
      { t: 'Aterramento / BEP', b: true, fs: 10 },
      { t: 'PE ' + fmt(enel.terra, 0) + ' mm² (Haste 2,40 m)', fs: 9 }
    ], COR_PE);
    s += fio(xPeIn, yDjTop + 48, xPeIn, yBusPE, COR_PE, 2.4);
    s += noFio(xPeIn, yBusPE, COR_PE, 3.6);
    s += texto(xPeIn + 6, yDjTop + 62, 'PE ' + fmt(enel.terra, 0) + 'mm²', { anchor: 'start', fs: 8.5, fill: COR_PE });

    // Condutores de Fase entrando no Disjuntor Geral
    for (var fi = 0; fi < nFases; fi++) {
      var xf = faseXIn[fi];
      s += fio(xf, yEntBot, xf, yDjTop, COR_FASES[fi], 2.4);
      s += texto(xf - 4, yEntBot + 17, NOME_FASES[fi], { anchor: 'end', fs: 8.5, b: true, fill: COR_FASES[fi] });
    }
    s += texto(faseXIn[0] - 8, yEntBot + 27, fmt(enel.cabo, 0) + 'mm²', { anchor: 'end', fs: 8, fill: COR_FASES[0] });

    // Condutor Neutro entrando direto até Barramento N Geral
    if (temNeutro) {
      s += fio(xNIn, yEntBot, xNIn, yBusN, COR_N, 2.4);
      s += noFio(xNIn, yBusN, COR_N, 3.6);
      s += texto(xNIn + 6, yEntBot + 17, 'N ' + fmt(enel.cabo, 0) + 'mm²', { anchor: 'start', fs: 8.5, b: true, fill: COR_N });
    }

    // 2) Disjuntor Geral (DJ Geral) — polos individuais para cada Fase
    s += '<rect x="' + r1(djX) + '" y="' + r1(yDjTop) + '" width="' + r1(djW) + '" height="' + r1(yDjBot - yDjTop) +
      '" rx="6" fill="' + FILL_CAIXA + '" stroke="#ffd700" stroke-width="1.6"/>';
    for (var fp = 0; fp < nFases; fp++) {
      s += simboloPoloDisj(faseXIn[fp], yDjTop, yDjBot, COR_FASES[fp]);
    }
    var djTxtX = faseXIn[nFases - 1] + 16;
    s += texto(djTxtX, yDjTop + 20, 'DJ Geral', { anchor: 'start', fs: 10, b: true, fill: '#ffd700' });
    s += texto(djTxtX, yDjTop + 34, fmt(r.disjGeral, 0) + ' A (' + nFases + 'P)', { anchor: 'start', fs: 10.5, b: true });
    s += texto(djTxtX, yDjTop + 46, fmt(enel.cabo, 0) + ' mm²', { anchor: 'start', fs: 8.5 });

    // Saída do Disjuntor Geral até os Barramentos de Fase
    for (var fo = 0; fo < nFases; fo++) {
      var xfo = faseXIn[fo];
      var ybf = yBusF0 + fo * gapBusF;
      s += fio(xfo, yDjBot, xfo, ybf, COR_FASES[fo], 2.4);
      s += noFio(xfo, ybf, COR_FASES[fo], 3.6);
    }

    // 3) DPS (Proteção contra Surtos) ligado em paralelo após DJ Geral -> Barramento PE
    var dpsW = 196;
    var dpsX = Math.min(qdcX + qdcW - dpsW - 14, Math.max(xNIn + 36, cx + 130));
    var dpsY = yDjTop + 4;
    var dpsH = 44;
    s += caixa(dpsX, dpsY, dpsW, dpsH, [
      { t: 'DPS ' + (nFases + (temNeutro ? 1 : 0)) + 'P', b: true, fs: 10, fill: '#f87171' },
      { t: String(r.dps || 'Classe II'), fs: 9 }
    ], '#f87171');
    // Derivações das Fases (e Neutro se aplicável) até o topo do DPS
    for (var fd = 0; fd < nFases; fd++) {
      var yTapD = yDjBot + 9 + fd * 7;
      var xDpsIn = dpsX + 24 + fd * 22;
      s += noFio(faseXIn[fd], yTapD, COR_FASES[fd], 2.6);
      s += fio(faseXIn[fd], yTapD, xDpsIn, yTapD, COR_FASES[fd], 1.5, '4 2');
      s += fio(xDpsIn, yTapD, xDpsIn, dpsY + dpsH, COR_FASES[fd], 1.5, '4 2');
    }
    if (temNeutro) {
      var yTapND = yDjBot + 9 + nFases * 7;
      var xDpsN = dpsX + 24 + nFases * 22;
      s += noFio(xNIn, yTapND, COR_N, 2.6);
      s += fio(xNIn, yTapND, xDpsN, yTapND, COR_N, 1.5, '4 2');
      s += fio(xDpsN, yTapND, xDpsN, dpsY + dpsH, COR_N, 1.5, '4 2');
    }
    // Descida de terra do DPS direto e claramente identificada até o Barramento PE
    var xDpsPe = dpsX + dpsW - 22;
    var yDpsBot = dpsY + dpsH;
    s += noFio(xDpsPe, yDpsBot, COR_PE, 2.8);
    s += fio(xDpsPe, yDpsBot, xDpsPe, yBusPE, COR_PE, 2.6);
    s += '<polygon points="' + r1(xDpsPe - 4) + ',' + r1(yBusPE - 10) + ' ' + r1(xDpsPe + 4) + ',' + r1(yBusPE - 10) + ' ' + r1(xDpsPe) + ',' + r1(yBusPE - 3) + '" fill="' + COR_PE + '"/>';
    s += noFio(xDpsPe, yBusPE, COR_PE, 4.0);
    s += texto(xDpsPe - 8, (yDpsBot + yBusPE) * 0.5 + 3, 'DPS → Barr. PE', { anchor: 'end', fs: 8.8, b: true, fill: COR_PE });

    // 4) Barramentos Principais (PE, Neutro Geral, Fase Geral)
    var busIni = qdcX + 78;
    var busFim = qdcX + qdcW - 18;
    s += fio(busIni, yBusPE, busFim, yBusPE, COR_PE, 3.6);
    s += texto(busIni - 6, yBusPE + 3.5, 'Barr. PE', { anchor: 'end', fs: 9.2, b: true, fill: COR_PE });

    if (temNeutro) {
      s += fio(busIni, yBusN, busFim, yBusN, COR_N, 3.6);
      s += texto(busIni - 6, yBusN + 3.5, 'Barr. N', { anchor: 'end', fs: 9.2, b: true, fill: COR_N });
    }

    for (var fb = 0; fb < nFases; fb++) {
      var ybf2 = yBusF0 + fb * gapBusF;
      s += fio(busIni, ybf2, busFim, ybf2, COR_FASES[fb], 3.4);
      s += texto(busIni - 6, ybf2 + 3.5, 'Barr. ' + NOME_FASES[fb], { anchor: 'end', fs: 9.2, b: true, fill: COR_FASES[fb] });
    }

    if (!n) {
      s += texto(cx, yAfterBusF + 48, 'Nenhum circuito: adicione cômodos ou TUEs.', { fs: 11 });
      var HvM = yQdcBot + 24;
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r1(W) + ' ' + r1(HvM) +
        '" width="100%" style="max-width:' + Math.round(W) + 'px;height:auto;display:block;margin:0 auto;" ' +
        'role="img" aria-label="Diagrama multifilar do QDC">' + s + '</svg>';
    }

    // 5) Bloco IDR e Barramentos Pós-IDR (quando há circuitos protegidos por IDR)
    if (temAlgumIdr) {
      var idrMinX = Math.min.apply(null, idrCols);
      var idrMaxX = Math.max.apply(null, idrCols);
      var idrW = Math.max(185, nFases * 24 + 135);
      var idrCx = clamp((idrMinX + idrMaxX) * 0.5, qdcX + 95 + idrW / 2, qdcX + qdcW - 24 - idrW / 2);
      var idrX = idrCx - idrW / 2;

      var idrFasesX = [];
      for (var fi2 = 0; fi2 < nFases; fi2++) idrFasesX.push(idrX + 20 + fi2 * 22);
      var idrNX = idrFasesX[nFases - 1] + 24;

      // Conexão de entrada do IDR a partir dos barramentos gerais
      for (var fi3 = 0; fi3 < nFases; fi3++) {
        var ybfIn = yBusF0 + fi3 * gapBusF;
        s += noFio(idrFasesX[fi3], ybfIn, COR_FASES[fi3], 3.2);
        s += fio(idrFasesX[fi3], ybfIn, idrFasesX[fi3], yIdrTop, COR_FASES[fi3], 2.2);
      }
      if (temNeutro) {
        s += noFio(idrNX, yBusN, COR_N, 3.2);
        s += fio(idrNX, yBusN, idrNX, yIdrTop, COR_N, 2.2);
      }

      // Caixa do IDR com polos individuais
      s += '<rect x="' + r1(idrX) + '" y="' + r1(yIdrTop) + '" width="' + r1(idrW) + '" height="' + r1(yIdrBot - yIdrTop) +
        '" rx="6" fill="rgba(16,185,129,0.12)" stroke="#34d399" stroke-width="1.6"/>';
      for (var fi4 = 0; fi4 < nFases; fi4++) {
        s += simboloPoloDisj(idrFasesX[fi4], yIdrTop, yIdrBot, COR_FASES[fi4]);
      }
      if (temNeutro) {
        s += simboloPoloDisj(idrNX, yIdrTop, yIdrBot, COR_N);
      }
      var idrLblX = (temNeutro ? idrNX : idrFasesX[nFases - 1]) + 14;
      s += texto(idrLblX, yIdrTop + 18, 'IDR ' + (nFases + (temNeutro ? 1 : 0)) + 'P', { anchor: 'start', fs: 10, b: true, fill: '#34d399' });
      s += texto(idrLblX, yIdrTop + 32, String(r.idr || '30 mA'), { anchor: 'start', fs: 9.2 });

      // Barramentos Pós-IDR (isolados dos barramentos gerais conforme NBR 5410)
      var idrBusIni = Math.min(idrMinX - 54, idrX);
      var idrBusFim = Math.max(idrMaxX + 54, idrX + idrW);
      for (var fi5 = 0; fi5 < nFases; fi5++) {
        var ybfIdr = yBusFIdr0 + fi5 * 14;
        s += fio(idrFasesX[fi5], yIdrBot, idrFasesX[fi5], ybfIdr, COR_FASES[fi5], 2.2);
        s += noFio(idrFasesX[fi5], ybfIdr, COR_FASES[fi5], 3.2);
        s += fio(idrBusIni, ybfIdr, idrBusFim, ybfIdr, COR_FASES[fi5], 3.0);
      }
      s += texto(idrBusIni - 6, yBusFIdr0 + 3, 'F (IDR)', { anchor: 'end', fs: 8.5, b: true, fill: COR_FASES[0] });
      if (temNeutro) {
        s += fio(idrNX, yIdrBot, idrNX, yBusNIdr, COR_N_IDR, 2.2);
        s += noFio(idrNX, yBusNIdr, COR_N_IDR, 3.2);
        s += fio(idrBusIni, yBusNIdr, idrBusFim, yBusNIdr, COR_N_IDR, 3.2);
        s += texto(idrBusIni - 6, yBusNIdr + 3, 'N (IDR)', { anchor: 'end', fs: 8.5, b: true, fill: COR_N_IDR });
      }
    }

    // 6) Disjuntores Divisionais e Saídas Fio a Fio de cada Circuito (C1, C2...)
    var ySaidaBox = yQdcBot + 24;
    var maxY = ySaidaBox;

    circuitos.forEach(function (c, i) {
      var x = x0 + i * colW;
      var usaIdr = !!c.idr;
      var eh2P = ehBifasicoSemNeutro;
      var fIdx = eh2P ? 0 : (i % nFases);
      var corF1 = COR_FASES[fIdx];
      var nomeF1 = NOME_FASES[fIdx];

      // Lê disjuntor e bitola diretamente da fonte única calculada em demanda-nbr5410.js
      var disjExib = num(c.disj, 0);
      var caboExib = num(c.cabo, 1.5);

      var yOrigemF1 = usaIdr ? (yBusFIdr0 + fIdx * 14) : (yBusF0 + fIdx * gapBusF);
      var yOrigemN = usaIdr ? yBusNIdr : yBusN;
      var corNCirc = usaIdr ? COR_N_IDR : COR_N;

      if (eh2P) {
        // Circuito bifásico sem neutro (2P: F1 + F2 + PE)
        var xF1 = x - 34;
        var xF2 = x - 6;
        var xPE = x + 42;
        var yOrigemF2 = usaIdr ? (yBusFIdr0 + 14) : (yBusF0 + gapBusF);

        // Alimentação dos 2 polos a partir dos barramentos
        s += noFio(xF1, yOrigemF1, COR_FASES[0], 3.0);
        s += fio(xF1, yOrigemF1, xF1, yDisjCirc, COR_FASES[0], 1.9);
        s += noFio(xF2, yOrigemF2, COR_FASES[1], 3.0);
        s += fio(xF2, yOrigemF2, xF2, yDisjCirc, COR_FASES[1], 1.9);

        // Disjuntor Divisional 2P
        var djBx2 = x - 52;
        var djBw2 = 72;
        s += '<rect x="' + r1(djBx2) + '" y="' + r1(yDisjCirc) + '" width="' + djBw2 + '" height="' + hDisjCirc +
          '" rx="5" fill="' + FILL_CAIXA + '" stroke="' + (usaIdr ? '#34d399' : 'currentColor') + '" stroke-width="1.4"/>';
        s += simboloPoloDisj(xF1, yDisjCirc, yDisjCirc + hDisjCirc, COR_FASES[0]);
        s += simboloPoloDisj(xF2, yDisjCirc, yDisjCirc + hDisjCirc, COR_FASES[1]);
        s += texto(x - 16, yDisjCirc - 5, fmt(disjExib, 0) + ' A • ' + (c.curva || 'C') + ' (2P)', { fs: 8.8, b: true });

        // PE direto do Barramento PE
        s += noFio(xPE, yBusPE, COR_PE, 3.0);
        s += fio(xPE, yBusPE, xPE, ySaidaBox, COR_PE, 1.8);

        // Saída dos fios após o disjuntor até a caixa do circuito
        s += fio(xF1, yDisjCirc + hDisjCirc, xF1, ySaidaBox, COR_FASES[0], 1.9);
        s += fio(xF2, yDisjCirc + hDisjCirc, xF2, ySaidaBox, COR_FASES[1], 1.9);

        // Bornes na borda do QDC + identificação individual de cada fio
        s += noFio(xF1, yQdcBot, COR_FASES[0], 2.5) + noFio(xF2, yQdcBot, COR_FASES[1], 2.5) + noFio(xPE, yQdcBot, COR_PE, 2.5);
        s += texto(xF1, yQdcBot + 14, 'F1', { fs: 8.2, b: true, fill: COR_FASES[0] });
        s += texto(xF2, yQdcBot + 14, 'F2', { fs: 8.2, b: true, fill: COR_FASES[1] });
        s += texto(xPE, yQdcBot + 14, 'PE', { fs: 8.2, b: true, fill: COR_PE });
      } else {
        // Circuito monofásico (1P): APENAS Fase passa no disjuntor unipolar; Neutro e PE passam por fora/direto
        var xF = x - 48;
        var xN = x + 22;
        var xPE1 = x + 46;

        // Fase do barramento -> reta direto pelo polo do Disjuntor 1P -> carga
        s += noFio(xF, yOrigemF1, corF1, 3.0);
        s += fio(xF, yOrigemF1, xF, yDisjCirc, corF1, 1.9);

        // Disjuntor Divisional Unipolar (1P) — totalmente à esquerda do fio Neutro
        var djBx = x - 62;
        var djBw = 62;
        s += '<rect x="' + r1(djBx) + '" y="' + r1(yDisjCirc) + '" width="' + djBw + '" height="' + hDisjCirc +
          '" rx="5" fill="' + FILL_CAIXA + '" stroke="' + (usaIdr ? '#34d399' : 'currentColor') + '" stroke-width="1.4"/>';
        s += simboloPoloDisj(xF, yDisjCirc, yDisjCirc + hDisjCirc, corF1);
        s += texto(x - 21, yDisjCirc + 18, fmt(disjExib, 0) + ' A (1P)', { anchor: 'middle', fs: 9.2, b: true });
        s += texto(x - 21, yDisjCirc + 31, 'Curva ' + (c.curva || '—'), { anchor: 'middle', fs: 8.0 });

        // Neutro (N) passa por fora do disjuntor unipolar: direto do barramento (Geral ou Pós-IDR) até a carga
        if (temNeutro) {
          s += noFio(xN, yOrigemN, corNCirc, 3.0);
          s += fio(xN, yOrigemN, xN, ySaidaBox, corNCirc, 1.9);
          s += texto(xN - 4, yDisjCirc + 24, 'N', { anchor: 'end', fs: 7.4, b: true, fill: corNCirc });
        }
        // Terra (PE) direto do Barramento PE até a carga
        s += noFio(xPE1, yBusPE, COR_PE, 3.0);
        s += fio(xPE1, yBusPE, xPE1, ySaidaBox, COR_PE, 1.8);

        // Saída da Fase após o disjuntor até o borne e caixa do circuito
        s += fio(xF, yDisjCirc + hDisjCirc, xF, ySaidaBox, corF1, 1.9);

        // Bornes na saída do QDC + identificação fio a fio
        s += noFio(xF, yQdcBot, corF1, 2.5);
        s += texto(xF, yQdcBot + 14, nomeF1, { fs: 8.2, b: true, fill: corF1 });
        if (temNeutro) {
          s += noFio(xN, yQdcBot, corNCirc, 2.5);
          s += texto(xN, yQdcBot + 14, 'N', { fs: 8.2, b: true, fill: corNCirc });
        }
        s += noFio(xPE1, yQdcBot, COR_PE, 2.5);
        s += texto(xPE1, yQdcBot + 14, 'PE', { fs: 8.2, b: true, fill: COR_PE });
      }

      // Badge IDR posicionado sobre o disjuntor (nunca cruza o fio de Neutro)
      if (usaIdr) {
        var bxIdrTag = eh2P ? (x - 18) : (x - 32);
        s += '<rect x="' + r1(bxIdrTag) + '" y="' + r1(yDisjCirc - 8) + '" width="28" height="12" rx="4" fill="#064e3b" stroke="#34d399" stroke-width="1"/>' +
          texto(bxIdrTag + 14, yDisjCirc + 1, 'IDR', { fs: 8, b: true, fill: '#6ee7b7' });
      }

      // Caixa de Saída do Circuito (C1, C2..., seção mm², corrente nominal e carga)
      var nomeL = quebrarTexto(c.nome, 18, 2);
      var linhasSaida = [
        { t: 'C' + fmt(c.num, 0) + ' • ' + fmt(disjExib, 0) + ' A • ' + fmt(caboExib, 1) + ' mm²', b: true, fs: 10.2, fill: '#ffd700' }
      ];
      nomeL.forEach(function (t) { linhasSaida.push({ t: t, fs: 9.2 }); });
      linhasSaida.push({ t: fmt(c.va, 0) + ' VA • Ib ' + fmt(c.ib, 1) + ' A', fs: 10 });
      linhasSaida.push({ t: (eh2P ? '2F + PE' : (temNeutro ? (nomeF1 + ' + N direto + PE') : (nomeF1 + ' + PE'))) + (usaIdr ? ' (IDR)' : ''), fs: 8.3 });
      var hS = 13 * linhasSaida.length + 12;
      s += caixa(x - 66, ySaidaBox, 132, hS, linhasSaida, usaIdr ? '#34d399' : 'currentColor');
      maxY = Math.max(maxY, ySaidaBox + hS);
    });

    var H = maxY + 24;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r1(W) + ' ' + r1(H) +
      '" width="100%" style="min-width:' + Math.round(Math.min(W, 1180) * 0.82) + 'px;max-width:' + Math.round(W) +
      'px;height:auto;display:block;margin:0 auto;" role="img" aria-label="Diagrama multifilar do QDC">' + s + '</svg>';
  }

  /* ======================== ARRASTE LIVRE NA PLANTA ======================= */
  function ligarArrastePlanta(container, r) {
    var btnToggleInserir = container.querySelector('[data-planta-inserir-toggle]');
    if (btnToggleInserir) {
      btnToggleInserir.addEventListener('click', function () {
        inserirPlantaAberto = !inserirPlantaAberto;
        renderizarPlantaNoEl(container, r);
      });
    }

    var btnsReset = container.querySelectorAll('[data-planta-reset]');
    for (var ri = 0; ri < btnsReset.length; ri++) {
      (function (btnReset) {
        btnReset.addEventListener('click', function () {
          if (!resetConfirmPendente) {
            resetConfirmPendente = true;
            btnReset.textContent = 'Confirmar Reset?';
            btnReset.classList.add('perigo');
            btnReset.title = 'Clique novamente em até 4s para confirmar o reset (um snapshot será salvo antes de limpar)';
            btnReset.setAttribute('aria-label', 'Confirmar reset da planta baixa');
            if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
            resetConfirmTimer = setTimeout(function () {
              resetConfirmPendente = false;
              resetConfirmTimer = null;
              if (btnReset && btnReset.isConnected) {
                btnReset.textContent = '↺ Resetar';
                btnReset.classList.remove('perigo');
                btnReset.title = 'Voltar ao layout padrão (pede confirmação e salva backup)';
                btnReset.setAttribute('aria-label', 'Resetar layout da planta baixa');
              }
            }, 4000);
            return;
          }
          cancelarConfirmacaoReset();
          camadasFolhaAberta = false;
          var salvouBak = salvarBackupLayout(r);
          limparLayout(r);
          renderizarPlantaNoEl(container, r);
          notificarPlanta(salvouBak
            ? '↺ Planta resetada. Snapshot salvo — use ↩ Restaurar se precisar.'
            : '↺ Planta resetada para o layout padrão.');
        });
      })(btnsReset[ri]);
    }

    var btnRestaurarBak = container.querySelector('[data-planta-restaurar-backup]');
    if (btnRestaurarBak) {
      btnRestaurarBak.addEventListener('click', function () {
        cancelarConfirmacaoReset();
        if (restaurarBackupLayout(r)) {
          renderizarPlantaNoEl(container, r);
          notificarPlanta('↩ Layout anterior restaurado do backup!');
        } else {
          notificarPlanta('Nenhum backup válido encontrado para restaurar.');
        }
      });
    }

    var btnsConduites = container.querySelectorAll('[data-planta-conduites]');
    for (var bci = 0; bci < btnsConduites.length; bci++) {
      btnsConduites[bci].addEventListener('click', function () {
        mostrarConduites = !mostrarConduites;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsFios = container.querySelectorAll('[data-planta-fios]');
    for (var bfi = 0; bfi < btnsFios.length; bfi++) {
      btnsFios[bfi].addEventListener('click', function () {
        mostrarFios = !mostrarFios;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsNomes = container.querySelectorAll('[data-planta-nomes]');
    for (var bni = 0; bni < btnsNomes.length; bni++) {
      btnsNomes[bni].addEventListener('click', function () {
        mostrarNomes = !mostrarNomes;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsVisao = container.querySelectorAll('[data-planta-visao]');
    for (var vi = 0; vi < btnsVisao.length; vi++) {
      btnsVisao[vi].addEventListener('click', function () {
        var nv = this.getAttribute('data-planta-visao');
        if (nv === 'iluminacao' || nv === 'tomadas' || nv === 'eletrodutos' || nv === 'tudo') {
          var eraFolha = camadasFolhaAberta;
          camadasFolhaAberta = false;
          if (nv !== visaoPlanta) {
            visaoPlanta = nv;
            var svgCam = container.querySelector('svg[data-planta-svg]');
            if (svgCam) svgCam.setAttribute('data-camada-ativa', visaoPlanta);
            for (var vj = 0; vj < btnsVisao.length; vj++) {
              var bv = btnsVisao[vj];
              var ativaV = bv.getAttribute('data-planta-visao') === visaoPlanta;
              bv.classList.toggle('ouro', ativaV);
              bv.setAttribute('aria-pressed', ativaV ? 'true' : 'false');
            }
          }
          if (eraFolha) renderizarPlantaNoEl(container, r);
        }
      });
    }

    // Fase 4A: ações da barra do cômodo selecionado (girar, adicionar porta/janela na parede, fechar)
    var btnSalaGirar = container.querySelector('[data-sala-girar]');
    if (btnSalaGirar) {
      btnSalaGirar.addEventListener('click', function () {
        if (salaSelIdx < 0 || !r || !Array.isArray(r.comodos) || !r.comodos[salaSelIdx] || !r.comodos[salaSelIdx].orig) return;
        var origG = r.comodos[salaSelIdx].orig;
        var lAtual = num(origG.largura, 3);
        var cAtual = num(origG.comprimento, 3);
        if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
          root.DemandaNBR5410.atualizarComodo(salaSelIdx, { largura: cAtual, comprimento: lAtual });
        } else {
          origG.largura = cAtual;
          origG.comprimento = lAtual;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var selSalaPar = container.querySelector('[data-sala-ab-parede]');
    if (selSalaPar) {
      selSalaPar.value = paredeTocada || 'base';
      selSalaPar.addEventListener('change', function () {
        paredeTocada = selSalaPar.value || 'base';
      });
    }
    var btnsSalaAddAb = container.querySelectorAll('[data-sala-add-ab]');
    for (var sbi = 0; sbi < btnsSalaAddAb.length; sbi++) {
      btnsSalaAddAb[sbi].addEventListener('click', function () {
        if (salaSelIdx < 0 || !r || !Array.isArray(r.comodos) || !r.comodos[salaSelIdx] || !r.comodos[salaSelIdx].orig) return;
        var tipoAb = this.getAttribute('data-sala-add-ab') === 'janela' ? 'janela' : 'porta';
        var cmS = r.comodos[salaSelIdx].orig;
        if (!Array.isArray(cmS.aberturas)) cmS.aberturas = [];
        var parEscolhida = selSalaPar ? selSalaPar.value : (paredeTocada || 'base');
        var largInput = container.querySelector('[data-sala-ab-larg]');
        var largVal = largInput ? parseFloat(String(largInput.value || '').replace(',', '.')) : NaN;
        if (!isFinite(largVal) || largVal < 0.4) largVal = (tipoAb === 'janela' ? 1.2 : 0.8);
        var novaAb = normalizarAbertura({
          tipo: tipoAb,
          parede: parEscolhida,
          pos: 0.5,
          larg: clamp(largVal, 0.4, 4.0),
          sentido: 1,
          giro: 1
        });
        if (novaAb) {
          cmS.aberturas.push(novaAb);
          itemSel = { tipo: 'abertura', origIdx: salaSelIdx, abIdx: cmS.aberturas.length - 1 };
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var btnSalaFoco = container.querySelector('[data-sala-foco]');
    if (btnSalaFoco) {
      btnSalaFoco.addEventListener('click', function () {
        if (salaSelIdx < 0) return;
        focoComodoIdx = salaSelIdx;
        salaSelIdx = -1;
        itemSel = null;
        inspetorPlanta = null;
        inspetorExpandido = false;
        inserirPlantaAberto = false;
        zoomPlanta = 1;
        modoNavegarPlanta = false;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnFocoVoltar = container.querySelector('[data-foco-voltar]');
    if (btnFocoVoltar) {
      btnFocoVoltar.addEventListener('click', function () {
        focoComodoIdx = -1;
        itemSel = null;
        inspetorPlanta = null;
        inspetorExpandido = false;
        salaSelIdx = -1;
        var demBodyF = document.querySelector('#modal-demanda .dem-body');
        if (demBodyF) demBodyF.scrollTop = 0;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsFocoAdd = container.querySelectorAll('[data-foco-add]');
    for (var fiA = 0; fiA < btnsFocoAdd.length; fiA++) {
      btnsFocoAdd[fiA].addEventListener('click', function () {
        if (focoComodoIdx < 0 || !r || !Array.isArray(r.comodos) || !r.comodos[focoComodoIdx] || !r.comodos[focoComodoIdx].orig) return;
        var tipoAdd = this.getAttribute('data-foco-add');
        var cIdxF = focoComodoIdx;
        var itemCF = r.comodos[cIdxF];
        if (tipoAdd === 'tug') {
          var atualQF = (itemCF.calc && isFinite(itemCF.calc.qtdTugs)) ? itemCF.calc.qtdTugs : 0;
          var novaQF = atualQF + 1;
          itemCF.orig.tugsManual = String(novaQF);
          if (!Array.isArray(itemCF.orig.tugsPos)) itemCF.orig.tugsPos = [];
          itemCF.orig.tugsPos[novaQF - 1] = {
            rx: 0.94,
            ry: +(0.22 + ((novaQF * 13) % 32) / 100).toFixed(3),
            alt: alturaPadraoTug(String(itemCF.orig.tipo || 'sala').toLowerCase())
          };
          itemSel = { tipo: 'tug', origIdx: cIdxF, tugIdx: novaQF - 1 };
          inspetorPlanta = construirInspetorTug(cIdxF, novaQF - 1);
          inspetorExpandido = false;
          salvarLayout(r);
          if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
            root.DemandaNBR5410.atualizarComodo(cIdxF, { tugsManual: String(novaQF) });
          } else {
            recalcularComDemanda();
          }
          return;
        }
        if (tipoAdd === 'luz') {
          if (!Array.isArray(itemCF.orig.luzExtras)) itemCF.orig.luzExtras = [];
          var nExF = itemCF.orig.luzExtras.length;
          itemCF.orig.luzExtras.push({
            rx: +(clamp(0.32 + ((nExF % 3) * 0.22), 0.18, 0.82)).toFixed(3),
            ry: +(clamp(0.36 + (Math.floor(nExF / 3) * 0.22), 0.22, 0.78)).toFixed(3),
            cmd: itemCF.orig.luzCmd || String.fromCharCode(97 + (cIdxF % 26))
          });
          var exIdxF = itemCF.orig.luzExtras.length - 1;
          itemSel = { tipo: 'luz', origIdx: cIdxF, extraIdx: exIdxF };
          inspetorPlanta = construirInspetorCaixa(cIdxF, exIdxF);
          inspetorExpandido = false;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
          return;
        }
        if (tipoAdd === 'int') {
          var mapaCF = mapearCircuitos(r);
          var listaIF = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
          var idxNF = listaIF.length;
          var svgF = container.querySelector('svg[data-planta-svg]');
          var salaDomF = svgF ? svgF.querySelector('.dem-sala[data-orig-idx="' + cIdxF + '"]') : null;
          var offXF = svgF ? (parseFloat(svgF.getAttribute('data-offx')) || 20) : 20;
          var padSF = svgF ? (parseFloat(svgF.getAttribute('data-pad')) || 20) : 20;
          var escF = svgF ? (parseFloat(svgF.getAttribute('data-escala')) || 75.59) : 75.59;
          var sxF = salaDomF ? (parseFloat(salaDomF.getAttribute('data-x')) || offXF) : offXF;
          var syF = salaDomF ? (parseFloat(salaDomF.getAttribute('data-y')) || padSF) : padSF;
          var shF = salaDomF ? (parseFloat(salaDomF.getAttribute('data-h')) || 120) : 120;
          var cmdF = itemCF.orig.luzCmd || String.fromCharCode(97 + (cIdxF % 26));
          listaIF.push({
            tipo: 'simples',
            cmd: cmdF,
            circ: mapaCF.ilum || 'C1',
            origIdx: cIdxF,
            parede: 'esq',
            x: Math.max(0, +((sxF + 10 - offXF) / escF).toFixed(3)),
            y: Math.max(0, +((syF + shF * 0.55 - padSF) / escF).toFixed(3))
          });
          interruptoresMem = listaIF;
          if (r) r.interruptores = listaIF;
          itemSel = { tipo: 'int', idx: idxNF };
          inspetorPlanta = construirInspetorInt(idxNF);
          inspetorExpandido = false;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
          return;
        }
        if (tipoAdd === 'porta' || tipoAdd === 'sanfonada' || tipoAdd === 'vao' || tipoAdd === 'janela' || tipoAdd === 'portao') {
          if (!Array.isArray(itemCF.orig.aberturas)) {
            try { itemCF.orig.aberturas = aberturasPadraoComodo(String(itemCF.orig.tipo || 'sala').toLowerCase(), num(itemCF.orig.largura, 3), num(itemCF.orig.comprimento, 3)); } catch (_) { itemCF.orig.aberturas = []; }
          }
          var largF = tipoAdd === 'portao' ? 2.5 : (tipoAdd === 'janela' ? 1.2 : (tipoAdd === 'vao' ? 1.0 : 0.8));
          var paredeF = (tipoAdd === 'janela' || tipoAdd === 'portao') ? 'topo' : 'base';
          var novaAbF = normalizarAbertura({ tipo: tipoAdd, parede: paredeF, pos: 0.5, larg: largF, sentido: 1 });
          if (novaAbF) {
            itemCF.orig.aberturas.push(novaAbF);
            var abIdxNF = itemCF.orig.aberturas.length - 1;
            itemSel = { tipo: 'abertura', origIdx: cIdxF, abIdx: abIdxNF };
            inspetorPlanta = construirInspetorAbertura(cIdxF, abIdxNF);
            inspetorExpandido = false;
            salvarLayout(r);
            renderizarPlantaNoEl(container, r);
          }
        }
      });
    }
    var btnSalaFechar = container.querySelector('[data-sala-fechar]');
    if (btnSalaFechar) {
      btnSalaFechar.addEventListener('click', function () {
        salaSelIdx = -1;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnCamadas = container.querySelector('[data-planta-camadas-btn]');
    if (btnCamadas) {
      btnCamadas.addEventListener('click', function () {
        camadasFolhaAberta = !camadasFolhaAberta;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsCamadasFechar = container.querySelectorAll('[data-camadas-fechar]');
    for (var cfI = 0; cfI < btnsCamadasFechar.length; cfI++) {
      btnsCamadasFechar[cfI].addEventListener('click', function () {
        camadasFolhaAberta = false;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnVoltarEt = container.querySelector('[data-planta-voltar-etapas]');
    if (btnVoltarEt) {
      btnVoltarEt.addEventListener('click', function () {
        camadasFolhaAberta = false;
        var btnWizVolt = document.querySelector('#dem-mob-wizard [data-mob-voltar-rev]');
        if (btnWizVolt) btnWizVolt.click();
      });
    }
    // Fase 5: Toggle do painel "Conferir projeto" e clique em item -> leva planta até o local com destaque pulsante
    var btnsConferir = container.querySelectorAll('[data-planta-conferir]');
    for (var bcfI = 0; bcfI < btnsConferir.length; bcfI++) {
      btnsConferir[bcfI].addEventListener('click', function () {
        camadasFolhaAberta = false;
        conferenciaAberta = !conferenciaAberta;
        if (!conferenciaAberta) destaqueLocal = null;
        renderizarPlantaNoEl(container, r);
      });
    }
    // Fase 6: Trava e abertura da Prancha A4 + Lista de Material
    var btnsPrancha = container.querySelectorAll('[data-planta-prancha]');
    for (var bpi = 0; bpi < btnsPrancha.length; bpi++) {
      btnsPrancha[bpi].addEventListener('click', function () {
        if (!ultimaValidacao || !ultimaValidacao.prontoParaPrancha) {
          conferenciaAberta = true;
          renderizarPlantaNoEl(container, r);
          var painelVal = container.querySelector('[data-planta-conferencia="1"]');
          if (painelVal && typeof painelVal.scrollIntoView === 'function') {
            painelVal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
          return;
        }
        abrirPranchaModal(r, container);
      });
    }
    var btnsValItem = container.querySelectorAll('[data-val-idx]');
    for (var bvi = 0; bvi < btnsValItem.length; bvi++) {
      btnsValItem[bvi].addEventListener('click', function (ev) {
        // Não intercepta clique no botão de ação interna (ex.: Inserir caixa auxiliar)
        if (ev.target && ev.target.closest && ev.target.closest('[data-aux-add]')) return;
        var idxV = parseInt(this.getAttribute('data-val-idx'), 10);
        if (!ultimaValidacao || !Array.isArray(ultimaValidacao.itens) || !ultimaValidacao.itens[idxV]) return;
        var itV = ultimaValidacao.itens[idxV];
        if (itV.local && isFinite(itV.local.x) && isFinite(itV.local.y)) {
          destaqueLocal = { x: itV.local.x, y: itV.local.y, severidade: itV.severidade };
          var svgElP = container.querySelector('svg[data-planta-svg]');
          var pulsoEl = svgElP && svgElP.querySelector('[data-destaque-pulso="1"]');
          if (pulsoEl) {
            var corP = itV.severidade === 'aviso' ? '#f59e0b' : '#ef4444';
            pulsoEl.setAttribute('transform', 'translate(' + r1(destaqueLocal.x) + ',' + r1(destaqueLocal.y) + ')');
            pulsoEl.style.display = '';
            var circsP = pulsoEl.querySelectorAll('circle');
            for (var cp = 0; cp < circsP.length; cp++) {
              circsP[cp].setAttribute('stroke', corP);
              if (cp === 0) circsP[cp].setAttribute('fill', corP);
            }
          }
          if (svgElP && typeof svgElP.scrollIntoView === 'function') {
            svgElP.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    }

    var btnInspEditar = container.querySelector('[data-insp-editar]');
    if (btnInspEditar) {
      btnInspEditar.addEventListener('click', function () {
        inspetorExpandido = true;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnInspRecolher = container.querySelector('[data-insp-recolher]');
    if (btnInspRecolher) {
      btnInspRecolher.addEventListener('click', function () {
        inspetorExpandido = false;
        aguardandoParParalelo = null;
        confirmarSimplesIntIdx = -1;
        convertendoTugParaTue = false;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnInspFechar = container.querySelector('[data-insp-fechar]');
    if (btnInspFechar) {
      btnInspFechar.addEventListener('click', function () {
        inspetorPlanta = null;
        inspetorExpandido = false;
        itemSel = null;
        aguardandoParParalelo = null;
        confirmarSimplesIntIdx = -1;
        convertendoTugParaTue = false;
        renderizarPlantaNoEl(container, r);
      });
    }

    // Fase 4B: Redistribuir pontos do cômodo selecionado (volta luz, TUGs e interruptor ao automático)
    var btnSalaRedist = container.querySelector('[data-sala-redistribuir]');
    if (btnSalaRedist) {
      btnSalaRedist.addEventListener('click', function () {
        if (salaSelIdx < 0 || !r || !Array.isArray(r.comodos) || !r.comodos[salaSelIdx] || !r.comodos[salaSelIdx].orig) return;
        var cmR = r.comodos[salaSelIdx].orig;
        delete cmR.luzPos;
        delete cmR.tugsPos;
        var cmdAlvo = String(cmR.luzCmd || LETRAS_CMD[salaSelIdx % LETRAS_CMD.length]).trim().toLowerCase();
        var listaIR = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        for (var ir = listaIR.length - 1; ir >= 0; ir--) {
          var itR = listaIR[ir];
          if (itR && (itR.origIdx === salaSelIdx || String(itR.cmd || '').trim().toLowerCase() === cmdAlvo)) {
            listaIR.splice(ir, 1);
          }
        }
        interruptoresMem = listaIR;
        if (r) r.interruptores = listaIR;
        // Garante ordem determinística por origIdx ao recriar interruptor automático
        desenharPlanta(r);
        listaIR.sort(function (a, b) {
          var oa = isFinite(parseInt(a && a.origIdx, 10)) ? parseInt(a.origIdx, 10) : 999;
          var ob = isFinite(parseInt(b && b.origIdx, 10)) ? parseInt(b.origIdx, 10) : 999;
          return oa - ob;
        });
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
        notificarPlanta('↺ Pontos de ' + (cmR.nome || 'Cômodo') + ' redistribuídos automaticamente.');
      });
    }

    // Fase 4B: Inserir caixa auxiliar no alerta de overflow (> 8 eletrodutos)
    var btnsAuxAdd = container.querySelectorAll('[data-aux-add]');
    for (var bai = 0; bai < btnsAuxAdd.length; bai++) {
      btnsAuxAdd[bai].addEventListener('click', function () {
        var paiId = this.getAttribute('data-aux-add');
        if (!paiId || !ultimoRoteamento || !Array.isArray(ultimoRoteamento.caixas)) return;
        var cxPai = null;
        for (var ci = 0; ci < ultimoRoteamento.caixas.length; ci++) {
          if (ultimoRoteamento.caixas[ci].id === paiId) { cxPai = ultimoRoteamento.caixas[ci]; break; }
        }
        if (!cxPai || !cxPai.pos) return;
        var listaA = (r && Array.isArray(r.caixasAuxiliares)) ? r.caixasAuxiliares : caixasAuxMem;
        if (!Array.isArray(listaA)) listaA = [];
        var nExist = listaA.length;
        var offXM = (nExist % 2 === 0 ? 0.75 : -0.75);
        var offYM = (nExist < 2 ? 0.45 : -0.45);
        var axX = Math.max(0.2, +(((cxPai.pos.x - offX) / escala) + offXM).toFixed(3));
        var axY = Math.max(0.2, +(((cxPai.pos.y - pad) / escala) + offYM).toFixed(3));
        listaA.push({
          id: 'AUX_' + nExist + '_' + paiId,
          paiId: paiId,
          origIdx: cxPai.origIdx >= 0 ? cxPai.origIdx : 0,
          nome: 'Auxiliar ' + (cxPai.comodo || paiId),
          x: axX,
          y: axY
        });
        caixasAuxMem = listaA;
        if (r) r.caixasAuxiliares = listaA;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
        notificarPlanta('⬡ Caixa auxiliar inserida junto a ' + paiId + ' — ramais redistribuídos!');
      });
    }

    // Fase 4B: Remover caixa auxiliar (volta o alerta se estourar)
    var btnAuxDel = container.querySelector('[data-aux-del]');
    if (btnAuxDel) {
      btnAuxDel.addEventListener('click', function () {
        var auxId = this.getAttribute('data-aux-del');
        var listaA = (r && Array.isArray(r.caixasAuxiliares)) ? r.caixasAuxiliares : caixasAuxMem;
        if (!Array.isArray(listaA)) return;
        for (var i = listaA.length - 1; i >= 0; i--) {
          if (listaA[i] && listaA[i].id === auxId) listaA.splice(i, 1);
        }
        caixasAuxMem = listaA;
        if (r) r.caixasAuxiliares = listaA;
        inspetorPlanta = null;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
        notificarPlanta('🗑 Caixa auxiliar ' + auxId + ' removida.');
      });
    }

    // Fase 4B: Adicionar segundo interruptor paralelo (Three-Way) para a mesma luz
    var btnSelPar = container.querySelector('[data-sel-paralelo]');
    if (btnSelPar) {
      btnSelPar.addEventListener('click', function () {
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        if (!Array.isArray(listaI)) return;
        var cmdAlvo = '', origAlvo = -1, circAlvo = 'C1', swExist = null;
        if (itemSel && itemSel.tipo === 'int' && listaI[itemSel.idx]) {
          swExist = listaI[itemSel.idx];
          cmdAlvo = String(swExist.cmd || 'a').split(',')[0].trim().toLowerCase();
          origAlvo = isFinite(parseInt(swExist.origIdx, 10)) ? parseInt(swExist.origIdx, 10) : -1;
          circAlvo = swExist.circ || 'C1';
        } else if (itemSel && itemSel.tipo === 'luz' && r && r.comodos && r.comodos[itemSel.origIdx]) {
          origAlvo = itemSel.origIdx;
          var cmL0 = r.comodos[origAlvo].orig;
          cmdAlvo = String((cmL0 && cmL0.luzCmd) || LETRAS_CMD[origAlvo % LETRAS_CMD.length]).trim().toLowerCase();
          for (var si0 = 0; si0 < listaI.length; si0++) {
            if (listaI[si0] && String(listaI[si0].cmd || '').split(',')[0].trim().toLowerCase() === cmdAlvo) {
              swExist = listaI[si0];
              circAlvo = swExist.circ || 'C1';
              break;
            }
          }
        }
        if (!cmdAlvo) return;
        if (swExist) swExist.tipo = 'threeway';
        // Posiciona 2º interruptor three-way na parede oposta do cômodo
        var salaElP = (origAlvo >= 0) ? container.querySelector('.dem-sala[data-orig-idx="' + origAlvo + '"]') : null;
        var nx2 = swExist ? num(swExist.x, 0.5) + 0.8 : 0.8;
        var ny2 = swExist ? num(swExist.y, 0.5) : 0.5;
        var parOp = 'topo';
        if (salaElP) {
          var sxP = parseFloat(salaElP.getAttribute('data-x')) || 0;
          var syP = parseFloat(salaElP.getAttribute('data-y')) || 0;
          var swP = parseFloat(salaElP.getAttribute('data-w')) || 120;
          var shP = parseFloat(salaElP.getAttribute('data-h')) || 120;
          var parAtual = (swExist && swExist.parede) || 'base';
          parOp = parAtual === 'base' ? 'topo' : (parAtual === 'topo' ? 'base' : (parAtual === 'esq' ? 'dir' : 'esq'));
          var px2 = (parOp === 'esq') ? (sxP + 8) : (parOp === 'dir' ? (sxP + swP - 8) : (sxP + swP * 0.5));
          var py2 = (parOp === 'topo') ? (syP + 8) : (parOp === 'base' ? (syP + shP - 8) : (syP + shP * 0.5));
          nx2 = Math.max(0, +((px2 - offX) / escala).toFixed(3));
          ny2 = Math.max(0, +((py2 - pad) / escala).toFixed(3));
        }
        listaI.push({
          id: 'INT_3W_' + cmdAlvo + '_' + listaI.length,
          tipo: 'threeway',
          cmd: cmdAlvo,
          circ: circAlvo,
          origIdx: origAlvo,
          parede: parOp,
          x: nx2,
          y: ny2
        });
        interruptoresMem = listaI;
        if (r) r.interruptores = listaI;
        itemSel = { tipo: 'int', idx: listaI.length - 1 };
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
        notificarPlanta('🔀 Interruptor paralelo (Three-Way) adicionado para o comando "' + cmdAlvo + '".');
      });
    }

    // Fase 4B: Trocar parede do interruptor selecionado
    var btnSelIntPar = container.querySelector('[data-sel-int-parede]');
    if (btnSelIntPar) {
      btnSelIntPar.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI[itemSel.idx];
        if (!it) return;
        var oIdx = isFinite(parseInt(it.origIdx, 10)) ? parseInt(it.origIdx, 10) : -1;
        var salaElI = (oIdx >= 0) ? container.querySelector('.dem-sala[data-orig-idx="' + oIdx + '"]') : null;
        if (!salaElI) return;
        var sxI = parseFloat(salaElI.getAttribute('data-x')) || 0;
        var syI = parseFloat(salaElI.getAttribute('data-y')) || 0;
        var swI = parseFloat(salaElI.getAttribute('data-w')) || 120;
        var shI = parseFloat(salaElI.getAttribute('data-h')) || 120;
        var ordemP = ['topo', 'dir', 'base', 'esq'];
        var proxP = ordemP[(ordemP.indexOf(it.parede || 'base') + 1) % 4];
        var lx = (proxP === 'esq') ? 8 : (proxP === 'dir' ? swI - 8 : swI * 0.5);
        var ly = (proxP === 'topo') ? 8 : (proxP === 'base' ? shI - 8 : shI * 0.5);
        it.parede = proxP;
        it.x = Math.max(0, +((sxI + lx - offX) / escala).toFixed(3));
        it.y = Math.max(0, +((syI + ly - pad) / escala).toFixed(3));
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }

    var selTipoEl = container.querySelector('[data-int-tipo]');
    var inCmdEl = container.querySelector('[data-int-cmd]');
    if (selTipoEl) {
      selTipoEl.value = intTipoSel;
      selTipoEl.addEventListener('change', function () {
        intTipoSel = TIPOS_INT[selTipoEl.value] ? selTipoEl.value : 'simples';
        if (intTipoSel === 'duplo' && intCmdSel.indexOf(',') < 0) intCmdSel = 'a,b';
        else if (intTipoSel === 'triplo' && intCmdSel.split(',').length < 3) intCmdSel = 'a,b,c';
        else if ((intTipoSel === 'simples' || intTipoSel === 'threeway' || intTipoSel === 'fourway') && intCmdSel.indexOf(',') >= 0) intCmdSel = intCmdSel.split(',')[0] || 'a';
        if (inCmdEl) inCmdEl.value = intCmdSel;
      });
    }
    if (inCmdEl) {
      inCmdEl.value = intCmdSel;
      inCmdEl.addEventListener('input', function () {
        intCmdSel = inCmdEl.value.trim().slice(0, 10) || 'a';
      });
    }

    var btnAddInt = container.querySelector('[data-int-add]');
    if (btnAddInt) {
      btnAddInt.addEventListener('click', function () {
        var tipo = (selTipoEl && TIPOS_INT[selTipoEl.value]) ? selTipoEl.value : intTipoSel;
        var cmd = (inCmdEl && inCmdEl.value.trim()) ? inCmdEl.value.trim().slice(0, 10) : (intCmdSel || 'a');
        intTipoSel = tipo;
        var mapaC = mapearCircuitos(r);
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var idxNovo = listaI.length;
        listaI.push({
          tipo: tipo,
          cmd: cmd,
          circ: mapaC.ilum || 'C1',
          x: +(0.3 + (idxNovo % 5) * 0.45).toFixed(2),
          y: +(0.5 + Math.floor(idxNovo / 5) * 0.45).toFixed(2)
        });
        intCmdSel = (tipo === 'threeway' || tipo === 'fourway') ? cmd : proximaLetraCmd(cmd, tipo);
        interruptoresMem = listaI;
        if (r) r.interruptores = listaI;
        itemSel = { tipo: 'int', idx: idxNovo };
        inspetorPlanta = construirInspetorInt(idxNovo);
        inserirPlantaAberto = false;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }

    // Controles de Inserção rápida de Tomadas (TUG) e Pontos de Luz extras por cômodo
    var selPtCom = container.querySelector('[data-pt-comodo]');
    var btnAddTug = container.querySelector('[data-pt-add-tug]');
    var btnAddLuz = container.querySelector('[data-pt-add-luz]');
    if (selPtCom) {
      selPtCom.value = String(abComodoSel);
      selPtCom.addEventListener('change', function () {
        abComodoSel = Math.max(0, parseInt(selPtCom.value, 10) || 0);
      });
    }
    function recalcularComDemanda() {
      salvarLayout(r);
      if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.recalcular === 'function') {
        root.DemandaNBR5410.recalcular();
      } else {
        renderizarPlantaNoEl(container, r);
      }
    }
    if (btnAddTug) {
      btnAddTug.addEventListener('click', function () {
        var cIdx = selPtCom ? (parseInt(selPtCom.value, 10) || 0) : abComodoSel;
        var itemC = (r && Array.isArray(r.comodos)) ? r.comodos[cIdx] : null;
        if (!itemC || !itemC.orig) return;
        abComodoSel = cIdx;
        var atualQtd = (itemC.calc && isFinite(itemC.calc.qtdTugs)) ? itemC.calc.qtdTugs : 0;
        var novaQtd = atualQtd + 1;
        itemC.orig.tugsManual = String(novaQtd);
        if (!Array.isArray(itemC.orig.tugsPos)) itemC.orig.tugsPos = [];
        itemC.orig.tugsPos[novaQtd - 1] = {
          rx: +(0.25 + ((novaQtd * 17) % 55) / 100).toFixed(3),
          ry: 0.90,
          alt: alturaPadraoTug(String(itemC.orig.tipo || 'sala').toLowerCase())
        };
        itemSel = { tipo: 'tug', origIdx: cIdx, tugIdx: novaQtd - 1 };
        inspetorPlanta = construirInspetorTug(cIdx, novaQtd - 1);
        inserirPlantaAberto = false;
        notificarPlanta('🔌 Tomada (TUG) adicionada em ' + (itemC.orig.nome || 'Cômodo') + ' (total: ' + novaQtd + ') — Módulos 4–7 atualizados!');
        salvarLayout(r);
        if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
          root.DemandaNBR5410.atualizarComodo(cIdx, { tugsManual: String(novaQtd) });
        } else {
          recalcularComDemanda();
        }
      });
    }
    if (btnAddLuz) {
      btnAddLuz.addEventListener('click', function () {
        var cIdx = selPtCom ? (parseInt(selPtCom.value, 10) || 0) : abComodoSel;
        var itemC = (r && Array.isArray(r.comodos)) ? r.comodos[cIdx] : null;
        if (!itemC || !itemC.orig) return;
        abComodoSel = cIdx;
        if (!Array.isArray(itemC.orig.luzExtras)) itemC.orig.luzExtras = [];
        var nEx = itemC.orig.luzExtras.length;
        var rxN = +(clamp(0.32 + ((nEx % 3) * 0.22), 0.18, 0.82)).toFixed(3);
        var ryN = +(clamp(0.36 + (Math.floor(nEx / 3) * 0.22), 0.22, 0.78)).toFixed(3);
        itemC.orig.luzExtras.push({ rx: rxN, ry: ryN, cmd: itemC.orig.luzCmd || String.fromCharCode(97 + (cIdx % 26)) });
        itemSel = { tipo: 'luz', origIdx: cIdx, extraIdx: itemC.orig.luzExtras.length - 1 };
        inspetorPlanta = construirInspetorCaixa(cIdx, itemC.orig.luzExtras.length - 1);
        inserirPlantaAberto = false;
        salvarLayout(r);
        notificarPlanta('💡 Ponto de luz extra adicionado em ' + (itemC.orig.nome || 'Cômodo') + ' — arraste para posicionar!');
        renderizarPlantaNoEl(container, r);
      });
    }

    // Controles de Portas e Janelas (vinculadas às paredes de cada cômodo)
    var selAbCom = container.querySelector('[data-ab-comodo]');
    var selAbTipo = container.querySelector('[data-ab-tipo]');
    var selAbPar = container.querySelector('[data-ab-parede]');
    var selAbLarg = container.querySelector('[data-ab-larg]');
    var selAbLado = container.querySelector('[data-ab-lado]');
    var btnAddAb = container.querySelector('[data-ab-add]');
    if (selAbCom) {
      selAbCom.value = String(abComodoSel);
      selAbCom.addEventListener('change', function () {
        abComodoSel = Math.max(0, parseInt(selAbCom.value, 10) || 0);
      });
    }
    if (selAbTipo) {
      selAbTipo.value = abTipoSel;
      selAbTipo.addEventListener('change', function () {
        abTipoSel = (selAbTipo.value === 'janela' || selAbTipo.value === 'vao' || selAbTipo.value === 'sanfonada' || selAbTipo.value === 'portao') ? selAbTipo.value : 'porta';
        abLargSel = abTipoSel === 'portao' ? 2.5 : (abTipoSel === 'janela' ? 1.2 : (abTipoSel === 'vao' ? 1.0 : 0.8));
        if (selAbLarg) {
          selAbLarg.innerHTML = opcoesLargAberturaHtml(abTipoSel);
          selAbLarg.value = String(abLargSel);
        }
        if (selAbLado) {
          selAbLado.style.display = abTipoSel === 'sanfonada' ? '' : 'none';
        }
      });
    }
    if (selAbPar) {
      selAbPar.value = abParedeSel;
      selAbPar.addEventListener('change', function () {
        abParedeSel = selAbPar.value || 'base';
      });
    }
    if (selAbLarg) {
      selAbLarg.value = String(abLargSel);
      selAbLarg.addEventListener('change', function () {
        abLargSel = clamp(parseFloat(selAbLarg.value) || 0.8, 0.4, 4.5);
      });
    }
    if (selAbLado) {
      selAbLado.value = String(abLadoSel);
      selAbLado.addEventListener('change', function () {
        abLadoSel = parseInt(selAbLado.value, 10) === -1 ? -1 : 1;
      });
    }
    if (btnAddAb) {
      btnAddAb.addEventListener('click', function () {
        var cIdx = selAbCom ? (parseInt(selAbCom.value, 10) || 0) : abComodoSel;
        var itemC = (r && Array.isArray(r.comodos)) ? r.comodos[cIdx] : null;
        if (!itemC || !itemC.orig) return;
        abComodoSel = cIdx;
        if (!Array.isArray(itemC.orig.aberturas)) itemC.orig.aberturas = [];
        var tipoNovo = selAbTipo ? selAbTipo.value : abTipoSel;
        var sentidoNovo = (tipoNovo === 'sanfonada' && selAbLado)
          ? (parseInt(selAbLado.value, 10) === -1 ? -1 : 1)
          : 1;
        var nova = normalizarAbertura({
          tipo: tipoNovo,
          parede: selAbPar ? selAbPar.value : abParedeSel,
          pos: 0.5,
          larg: selAbLarg ? parseFloat(selAbLarg.value) : abLargSel,
          sentido: sentidoNovo
        });
        if (nova) {
          itemC.orig.aberturas.push(nova);
          var abNovoIdx = itemC.orig.aberturas.length - 1;
          itemSel = { tipo: 'abertura', origIdx: cIdx, abIdx: abNovoIdx };
          inspetorPlanta = construirInspetorAbertura(cIdx, abNovoIdx);
          inserirPlantaAberto = false;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }

    // Parte 5F + v71: Trocar letra de comando de forma isolada (sem efeito dominó em outros cômodos)
    // - No interruptor: muda SOMENTE este interruptor (e seu par paralelo/intermediário no MESMO cômodo).
    // - Na caixa de teto: muda a caixa e acompanha SOMENTE os interruptores deste cômodo vinculados à letra antiga.
    function aplicarLetraInterruptorIsolado(listaI, idxInt, oldCmd, newCmd) {
      var oldBase = String(oldCmd || 'a').split(',')[0].trim().toLowerCase();
      var newBase = String(newCmd || 'a').split(',')[0].trim().toLowerCase();
      if (!newBase || !listaI || !listaI[idxInt]) return;
      var itAlvo = listaI[idxInt];
      var oIdxAlvo = isFinite(parseInt(itAlvo.origIdx, 10)) ? parseInt(itAlvo.origIdx, 10) : -1;
      var ehParTipo = (itAlvo.tipo === 'threeway' || itAlvo.tipo === 'fourway');
      itAlvo.cmd = newBase;
      if (ehParTipo && oldBase) {
        for (var siS = 0; siS < listaI.length; siS++) {
          if (siS === idxInt || !listaI[siS]) continue;
          var mesmoComodo = (oIdxAlvo < 0) || (parseInt(listaI[siS].origIdx, 10) === oIdxAlvo);
          if (mesmoComodo && (listaI[siS].tipo === 'threeway' || listaI[siS].tipo === 'fourway') &&
              String(listaI[siS].cmd || '').split(',')[0].trim().toLowerCase() === oldBase) {
            listaI[siS].cmd = newBase;
          }
        }
      }
    }
    function aplicarLetraCaixaTeto(origIdx, extraIdx, newCmd) {
      if (!r || !Array.isArray(r.comodos) || !r.comodos[origIdx] || !r.comodos[origIdx].orig) return;
      var cmL = r.comodos[origIdx];
      var newBase = String(newCmd || '').split(',')[0].trim().toLowerCase().slice(0, 4);
      if (!newBase) return;
      var oldBase = '';
      if (extraIdx >= 0 && Array.isArray(cmL.orig.luzExtras) && cmL.orig.luzExtras[extraIdx]) {
        oldBase = String(cmL.orig.luzExtras[extraIdx].cmd || '').split(',')[0].trim().toLowerCase();
        cmL.orig.luzExtras[extraIdx].cmd = newBase;
      } else {
        oldBase = String(cmL.orig.luzCmd || String.fromCharCode(97 + (origIdx % 26))).split(',')[0].trim().toLowerCase();
        cmL.orig.luzCmd = newBase;
        // Atualiza apenas os interruptores DESTE cômodo vinculados à letra antiga da caixa principal
        var listaIL = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        if (Array.isArray(listaIL) && oldBase) {
          for (var iiL = 0; iiL < listaIL.length; iiL++) {
            var itL = listaIL[iiL];
            if (!itL) continue;
            if (parseInt(itL.origIdx, 10) === origIdx &&
                String(itL.cmd || '').split(',')[0].trim().toLowerCase() === oldBase) {
              itL.cmd = newBase;
            }
          }
        }
      }
    }
    var btnsInspIntTipo = container.querySelectorAll('[data-insp-int-tipo]');
    for (var itT = 0; itT < btnsInspIntTipo.length; itT++) {
      btnsInspIntTipo[itT].addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var novoTp = this.getAttribute('data-insp-int-tipo');
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI && listaI[itemSel.idx];
        if (!it) return;
        var cmdB = String(it.cmd || 'a').split(',')[0].trim().toLowerCase();
        var pares = [];
        for (var pi = 0; pi < listaI.length; pi++) {
          if (pi !== itemSel.idx && listaI[pi] && String(listaI[pi].cmd || '').split(',')[0].trim().toLowerCase() === cmdB) {
            pares.push(pi);
          }
        }
        if (novoTp === 'threeway') {
          confirmarSimplesIntIdx = -1;
          it.tipo = 'threeway';
          if (pares.length > 0) {
            for (var p2 = 0; p2 < pares.length; p2++) {
              if (listaI[pares[p2]].tipo === 'simples') listaI[pares[p2]].tipo = 'threeway';
            }
            aguardandoParParalelo = null;
          } else {
            var oIdx = isFinite(parseInt(it.origIdx, 10)) ? parseInt(it.origIdx, 10) : (focoComodoIdx >= 0 ? focoComodoIdx : -1);
            aguardandoParParalelo = { intIdx: itemSel.idx, cmd: cmdB, origIdx: oIdx, circ: it.circ || 'C1' };
            inspetorExpandido = false;
          }
          inspetorPlanta = construirInspetorInt(itemSel.idx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        } else if (novoTp === 'fourway') {
          confirmarSimplesIntIdx = -1;
          aguardandoParParalelo = null;
          it.tipo = 'fourway';
          inspetorPlanta = construirInspetorInt(itemSel.idx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        } else if (novoTp === 'simples') {
          aguardandoParParalelo = null;
          if (pares.length > 0 && confirmarSimplesIntIdx !== itemSel.idx) {
            confirmarSimplesIntIdx = itemSel.idx;
            renderizarPlantaNoEl(container, r);
            return;
          }
          confirmarSimplesIntIdx = -1;
          it.tipo = 'simples';
          for (var rp = pares.length - 1; rp >= 0; rp--) {
            var rmIdx = pares[rp];
            listaI.splice(rmIdx, 1);
            if (rmIdx < itemSel.idx) itemSel.idx--;
          }
          interruptoresMem = listaI;
          if (r) r.interruptores = listaI;
          inspetorPlanta = construirInspetorInt(itemSel.idx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var btnParCancel = container.querySelector('[data-insp-par-cancel]');
    if (btnParCancel) {
      btnParCancel.addEventListener('click', function () {
        aguardandoParParalelo = null;
        renderizarPlantaNoEl(container, r);
      });
    }
    var inInspIntCmd = container.querySelector('[data-insp-int-cmd]');
    if (inInspIntCmd) {
      inInspIntCmd.addEventListener('change', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI && listaI[itemSel.idx];
        if (!it) return;
        var nv = String(inInspIntCmd.value || '').trim().toLowerCase().slice(0, 4);
        if (!nv) return;
        aplicarLetraInterruptorIsolado(listaI, itemSel.idx, it.cmd, nv);
        inspetorPlanta = construirInspetorInt(itemSel.idx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnInspIntProx = container.querySelector('[data-insp-int-prox]');
    if (btnInspIntProx) {
      btnInspIntProx.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI && listaI[itemSel.idx];
        if (!it) return;
        var nv = proximaLetraCmd(it.cmd || 'a', it.tipo);
        aplicarLetraInterruptorIsolado(listaI, itemSel.idx, it.cmd, nv);
        inspetorPlanta = construirInspetorInt(itemSel.idx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var inInspLuzCmd = container.querySelector('[data-insp-luz-cmd]');
    if (inInspLuzCmd) {
      inInspLuzCmd.addEventListener('change', function () {
        if (!itemSel || itemSel.tipo !== 'luz') return;
        var nvL = String(inInspLuzCmd.value || '').trim().toLowerCase().slice(0, 4);
        if (!nvL) return;
        aplicarLetraCaixaTeto(itemSel.origIdx, itemSel.extraIdx, nvL);
        inspetorPlanta = construirInspetorCaixa(itemSel.origIdx, itemSel.extraIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsInspTomAlt = container.querySelectorAll('[data-insp-tom-alt]');
    for (var taI = 0; taI < btnsInspTomAlt.length; taI++) {
      btnsInspTomAlt[taI].addEventListener('click', function () {
        if (!itemSel) return;
        var novaAlt = this.getAttribute('data-insp-tom-alt');
        if (!ALTURAS_TOM[novaAlt]) return;
        if (itemSel.tipo === 'tug' && r && Array.isArray(r.comodos) && r.comodos[itemSel.origIdx]) {
          var cmA = r.comodos[itemSel.origIdx];
          if (!Array.isArray(cmA.orig.tugsPos)) cmA.orig.tugsPos = [];
          var tpA = cmA.orig.tugsPos[itemSel.tugIdx];
          if (!tpA || !isFinite(parseFloat(tpA.rx))) {
            var elTugA = container.querySelector('svg[data-planta-svg] .dem-sala[data-orig-idx="' + itemSel.origIdx + '"] .dem-pt-tug[data-tug-idx="' + itemSel.tugIdx + '"]');
            var sElA = container.querySelector('svg[data-planta-svg] .dem-sala[data-orig-idx="' + itemSel.origIdx + '"]');
            var swA = sElA ? (parseFloat(sElA.getAttribute('data-w')) || 120) : 120;
            var shA = sElA ? (parseFloat(sElA.getAttribute('data-h')) || 120) : 120;
            var pxA = elTugA ? (parseFloat(elTugA.getAttribute('data-px')) || swA * 0.5) : swA * 0.5;
            var pyA = elTugA ? (parseFloat(elTugA.getAttribute('data-py')) || shA * 0.5) : shA * 0.5;
            tpA = { rx: +(pxA / swA).toFixed(4), ry: +(pyA / shA).toFixed(4) };
          }
          tpA.alt = novaAlt;
          cmA.orig.tugsPos[itemSel.tugIdx] = tpA;
          inspetorPlanta = construirInspetorTug(itemSel.origIdx, itemSel.tugIdx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        } else if (itemSel.tipo === 'tue' && r && Array.isArray(r.tues) && r.tues[itemSel.idx] && r.tues[itemSel.idx].orig) {
          r.tues[itemSel.idx].orig.alt = novaAlt;
          inspetorPlanta = construirInspetorTue(itemSel.idx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var btnsInspTomTipo = container.querySelectorAll('[data-insp-tom-tipo]');
    for (var ttI = 0; ttI < btnsInspTomTipo.length; ttI++) {
      btnsInspTomTipo[ttI].addEventListener('click', function () {
        if (!itemSel) return;
        var alvoTipo = this.getAttribute('data-insp-tom-tipo');
        if (alvoTipo === 'tue' && itemSel.tipo === 'tug') {
          convertendoTugParaTue = true;
          renderizarPlantaNoEl(container, r);
        } else if (alvoTipo === 'tug' && itemSel.tipo === 'tug') {
          convertendoTugParaTue = false;
          renderizarPlantaNoEl(container, r);
        } else if (alvoTipo === 'tug' && itemSel.tipo === 'tue' && r && Array.isArray(r.tues) && r.tues[itemSel.idx]) {
          // Voltar TUE para TUG no cômodo de origem (desfaz conversão)
          var tueObj = r.tues[itemSel.idx].orig;
          var idxDest = (tueObj && isFinite(parseInt(tueObj.__origemTugIdx, 10))) ? parseInt(tueObj.__origemTugIdx, 10) : (focoComodoIdx >= 0 ? focoComodoIdx : 0);
          var cmDest = (r.comodos && r.comodos[idxDest]) ? r.comodos[idxDest] : null;
          var novaQtdR = cmDest && cmDest.calc ? (num(cmDest.calc.qtdTugs, 0) + 1) : 1;
          if (cmDest && cmDest.orig && tueObj && tueObj.__origemTugPos) {
            if (!Array.isArray(cmDest.orig.tugsPos)) cmDest.orig.tugsPos = [];
            cmDest.orig.tugsPos[novaQtdR - 1] = clonarPos(tueObj.__origemTugPos);
          }
          var tueIdxRm = itemSel.idx;
          itemSel = { tipo: 'tug', origIdx: idxDest, tugIdx: novaQtdR - 1 };
          inspetorPlanta = null;
          convertendoTugParaTue = false;
          salvarLayout(r);
          if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.removerTue === 'function') {
            root.DemandaNBR5410.removerTue(tueIdxRm);
          }
          if (cmDest && root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
            root.DemandaNBR5410.atualizarComodo(idxDest, { tugsManual: String(novaQtdR) });
          }
        }
      });
    }
    var btnTueOk = container.querySelector('[data-insp-tue-ok]');
    if (btnTueOk) {
      btnTueOk.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'tug' || !r || !Array.isArray(r.comodos) || !r.comodos[itemSel.origIdx]) return;
        var inNomeT = container.querySelector('[data-insp-tue-nome]');
        var inWT = container.querySelector('[data-insp-tue-w]');
        var nomeT = (inNomeT && inNomeT.value.trim()) ? inNomeT.value.trim() : 'Equipamento Específico';
        var wT = inWT ? parseFloat(String(inWT.value || '').replace(',', '.')) : NaN;
        if (!(wT > 0)) {
          if (inWT) inWT.focus();
          return;
        }
        var cIdxT = itemSel.origIdx;
        var tIdxT = itemSel.tugIdx;
        var cmT = r.comodos[cIdxT];
        var qtdAtual = (cmT.calc && isFinite(cmT.calc.qtdTugs)) ? cmT.calc.qtdTugs : 1;
        var svgT = container.querySelector('svg[data-planta-svg]');
        var elTugT = svgT ? svgT.querySelector('.dem-sala[data-orig-idx="' + cIdxT + '"] .dem-pt-tug[data-tug-idx="' + tIdxT + '"]') : null;
        var sElT = svgT ? svgT.querySelector('.dem-sala[data-orig-idx="' + cIdxT + '"]') : null;
        var offXT = svgT ? (parseFloat(svgT.getAttribute('data-offx')) || 20) : 20;
        var padT = svgT ? (parseFloat(svgT.getAttribute('data-pad')) || 20) : 20;
        var escT = svgT ? (parseFloat(svgT.getAttribute('data-escala')) || 75.59) : 75.59;
        var sxT = sElT ? (parseFloat(sElT.getAttribute('data-x')) || offXT) : offXT;
        var syT = sElT ? (parseFloat(sElT.getAttribute('data-y')) || padT) : padT;
        var swT = sElT ? (parseFloat(sElT.getAttribute('data-w')) || 120) : 120;
        var shT = sElT ? (parseFloat(sElT.getAttribute('data-h')) || 120) : 120;
        var pxT = elTugT ? (parseFloat(elTugT.getAttribute('data-px')) || swT * 0.5) : swT * 0.5;
        var pyT = elTugT ? (parseFloat(elTugT.getAttribute('data-py')) || shT * 0.5) : shT * 0.5;
        var tpOrig = (Array.isArray(cmT.orig.tugsPos) && cmT.orig.tugsPos[tIdxT])
          ? clonarPos(cmT.orig.tugsPos[tIdxT])
          : { rx: +(pxT / swT).toFixed(4), ry: +(pyT / shT).toFixed(4), alt: alturaPadraoTug(String(cmT.orig.tipo || 'sala').toLowerCase()) };
        if (Array.isArray(cmT.orig.tugsPos) && tIdxT >= 0 && tIdxT < cmT.orig.tugsPos.length) {
          cmT.orig.tugsPos.splice(tIdxT, 1);
        }
        var novoTue = {
          nome: nomeT,
          qtd: 1,
          w: Math.round(wT),
          fp: 1.00,
          comodo: cmT.orig.nome || '',
          x: Math.max(0, +((sxT + pxT - offXT) / escT).toFixed(3)),
          y: Math.max(0, +((syT + pyT - padT) / escT).toFixed(3)),
          alt: tpOrig.alt || 'media',
          __origemTugIdx: cIdxT,
          __origemTugPos: tpOrig
        };
        convertendoTugParaTue = false;
        salvarLayout(r);
        var novoTueIdx = (root.DemandaNBR5410 && typeof root.DemandaNBR5410.adicionarTue === 'function')
          ? root.DemandaNBR5410.adicionarTue(novoTue)
          : -1;
        if (novoTueIdx >= 0) {
          itemSel = { tipo: 'tue', idx: novoTueIdx };
          inspetorPlanta = null;
        }
        if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
          root.DemandaNBR5410.atualizarComodo(cIdxT, { tugsManual: String(Math.max(0, qtdAtual - 1)) });
        }
      });
    }
    var btnTueCancel = container.querySelector('[data-insp-tue-cancel]');
    if (btnTueCancel) {
      btnTueCancel.addEventListener('click', function () {
        convertendoTugParaTue = false;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnLuzVaOk = container.querySelector('[data-insp-luz-va-ok]');
    if (btnLuzVaOk) {
      btnLuzVaOk.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'luz' || !r || !Array.isArray(r.comodos) || !r.comodos[itemSel.origIdx]) return;
        var inVa = container.querySelector('[data-insp-luz-va]');
        var vVa = inVa ? parseFloat(String(inVa.value || '').replace(',', '.')) : NaN;
        if (!(vVa > 0)) { if (inVa) inVa.focus(); return; }
        var cIdxL = itemSel.origIdx;
        inspetorPlanta = null;
        if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
          root.DemandaNBR5410.atualizarComodo(cIdxL, { ilumManual: String(Math.round(vVa)) });
        }
      });
    }

    // Parte 5C: Botão ✕ do painel Inserir, seletor de modo de edição e largura da abertura no inspetor
    var btnInsFechar = container.querySelector('[data-planta-inserir-fechar]');
    if (btnInsFechar) {
      btnInsFechar.addEventListener('click', function () {
        inserirPlantaAberto = false;
        var pnI = container.querySelector('.dem-planta-inserir-panel');
        var btI = container.querySelector('[data-planta-inserir-toggle]');
        if (pnI) pnI.hidden = true;
        if (btI) { btI.setAttribute('aria-expanded', 'false'); btI.classList.remove('primario'); }
      });
    }
    var btnsModoEd = container.querySelectorAll('[data-planta-modo]');
    for (var miEd = 0; miEd < btnsModoEd.length; miEd++) {
      btnsModoEd[miEd].addEventListener('click', function () {
        var m = this.getAttribute('data-planta-modo');
        if (m === 'pontos' || m === 'comodos' || m === 'aberturas') {
          modoEdicaoPlanta = m;
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var selInspAbTipo = container.querySelector('[data-insp-ab-tipo]');
    if (selInspAbTipo) {
      selInspAbTipo.addEventListener('change', function () {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cmT = r.comodos[itemSel.origIdx];
        var abT = (cmT && cmT.orig && Array.isArray(cmT.orig.aberturas)) ? cmT.orig.aberturas[itemSel.abIdx] : null;
        if (!abT) return;
        var novoTp = selInspAbTipo.value;
        if (novoTp === 'porta' || novoTp === 'sanfonada' || novoTp === 'vao' || novoTp === 'janela' || novoTp === 'portao') {
          abT.tipo = novoTp;
          if (novoTp === 'portao' && abT.larg < 2) abT.larg = 2.5;
          else if (novoTp === 'sanfonada' && abT.larg > 1) abT.larg = 0.8;
          else if (novoTp === 'porta' && abT.larg > 1.5) abT.larg = 0.8;
          inspetorPlanta = construirInspetorAbertura(itemSel.origIdx, itemSel.abIdx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var selInspAbLarg = container.querySelector('[data-insp-ab-larg]');
    if (selInspAbLarg) {
      selInspAbLarg.addEventListener('change', function () {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cmA = r.comodos[itemSel.origIdx];
        var abA = (cmA && cmA.orig && Array.isArray(cmA.orig.aberturas)) ? cmA.orig.aberturas[itemSel.abIdx] : null;
        if (!abA) return;
        var vL = parseFloat(selInspAbLarg.value);
        if (isFinite(vL) && vL >= 0.4 && vL <= 4.5) {
          abA.larg = +vL.toFixed(2);
          inspetorPlanta = construirInspetorAbertura(itemSel.origIdx, itemSel.abIdx);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    // Barra contextual do item selecionado (porta, sanfonada, janela, vão ou interruptor)
    var btnsSelGirar = container.querySelectorAll('[data-sel-girar]');
    for (var giS = 0; giS < btnsSelGirar.length; giS++) {
      btnsSelGirar[giS].addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cm = r.comodos[itemSel.origIdx];
        var ab = (cm && cm.orig && Array.isArray(cm.orig.aberturas)) ? cm.orig.aberturas[itemSel.abIdx] : null;
        if (!ab || (ab.tipo !== 'porta' && ab.tipo !== 'sanfonada' && ab.tipo !== 'portao')) return;
        if (ab.tipo === 'sanfonada') {
          ab.sentido = parseInt(ab.sentido, 10) === -1 ? 1 : -1;
        } else {
          ciclarAberturaPorta(ab);
        }
        inspetorPlanta = construirInspetorAbertura(itemSel.origIdx, itemSel.abIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsSelMover = container.querySelectorAll('[data-sel-mover]');
    for (var bmi = 0; bmi < btnsSelMover.length; bmi++) {
      btnsSelMover[bmi].addEventListener('click', function (ev) {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cm = r.comodos[itemSel.origIdx];
        var ab = (cm && cm.orig && Array.isArray(cm.orig.aberturas)) ? cm.orig.aberturas[itemSel.abIdx] : null;
        if (!ab) return;
        var dirM = parseFloat(ev.currentTarget.getAttribute('data-sel-mover')) || 0;
        var horizM = (ab.parede === 'topo' || ab.parede === 'base');
        var parM = Math.max(0.6, horizM ? num(cm.orig.largura, 3) : num(cm.orig.comprimento, 3));
        var largM = Math.min(num(ab.larg, 0.8), Math.max(0.4, parM - 0.1));
        var halfFrac = Math.min(0.45, (largM / 2 + 0.05) / parM);
        var passoFrac = 0.15 / parM;
        var novoPos = clamp(num(ab.pos, 0.5) + dirM * passoFrac, halfFrac, 1 - halfFrac);
        ab.pos = +novoPos.toFixed(3);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnSelParede = container.querySelector('[data-sel-parede]');
    if (btnSelParede) {
      btnSelParede.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cm = r.comodos[itemSel.origIdx];
        var ab = (cm && cm.orig && Array.isArray(cm.orig.aberturas)) ? cm.orig.aberturas[itemSel.abIdx] : null;
        if (!ab) return;
        var ordemPar = ['topo', 'dir', 'base', 'esq'];
        var idxP = ordemPar.indexOf(ab.parede);
        ab.parede = ordemPar[(idxP + 1) % ordemPar.length];
        ab.pos = 0.5;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnSelLarg = container.querySelector('[data-sel-larg]');
    if (btnSelLarg) {
      btnSelLarg.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'abertura' || !r || !Array.isArray(r.comodos)) return;
        var cm = r.comodos[itemSel.origIdx];
        var ab = (cm && cm.orig && Array.isArray(cm.orig.aberturas)) ? cm.orig.aberturas[itemSel.abIdx] : null;
        if (!ab || (ab.tipo !== 'janela' && ab.tipo !== 'vao' && ab.tipo !== 'sanfonada' && ab.tipo !== 'portao')) return;
        var largsJ = ab.tipo === 'portao' ? [2.0, 2.5, 3.0, 3.5, 4.0] : (ab.tipo === 'vao' ? [0.8, 1.0, 1.2, 1.5, 2.0, 2.5] : (ab.tipo === 'sanfonada' ? [0.6, 0.8, 1.0] : [0.6, 1.0, 1.2, 1.5]));
        var curIdx = largsJ.indexOf(Number(ab.larg));
        var proxL = largsJ[(curIdx + 1) % largsJ.length];
        var horizJ = (ab.parede === 'topo' || ab.parede === 'base');
        var parM = horizJ ? num(cm.orig.largura, 3) : num(cm.orig.comprimento, 3);
        ab.larg = Math.min(proxL, Math.max(0.5, +(parM - 0.15).toFixed(2)));
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var inSelIntCmd = container.querySelector('[data-sel-int-cmd]');
    if (inSelIntCmd) {
      inSelIntCmd.addEventListener('change', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI[itemSel.idx];
        if (!it) return;
        var novo = inSelIntCmd.value.trim().slice(0, 10) || 'a';
        it.cmd = novo;
        intCmdSel = novo;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnSelIntProx = container.querySelector('[data-sel-int-prox]');
    if (btnSelIntProx) {
      btnSelIntProx.addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'int') return;
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var it = listaI[itemSel.idx];
        if (!it) return;
        it.cmd = proximaLetraCmd(it.cmd, it.tipo);
        intCmdSel = it.cmd;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnSelAlt = container.querySelector('[data-sel-alt]');
    if (btnSelAlt) {
      btnSelAlt.addEventListener('click', function () {
        if (!itemSel || !r) return;
        if (itemSel.tipo === 'tug' && Array.isArray(r.comodos)) {
          var cmA = r.comodos[itemSel.origIdx];
          if (!cmA || !cmA.orig) return;
          if (!Array.isArray(cmA.orig.tugsPos)) cmA.orig.tugsPos = [];
          var tpA = cmA.orig.tugsPos[itemSel.tugIdx];
          var curA = normAlturaTom(tpA && tpA.alt, alturaPadraoTug(String(cmA.orig.tipo || 'sala').toLowerCase()));
          var proxA = ALTURAS_TOM[curA].prox;
          if (!tpA || !isFinite(parseFloat(tpA.rx))) {
            var elT = container.querySelector('.dem-pt-tug[data-orig-idx="' + itemSel.origIdx + '"][data-tug-idx="' + itemSel.tugIdx + '"]');
            var salaT = elT && elT.closest('.dem-sala');
            var wT = salaT ? (parseFloat(salaT.getAttribute('data-w')) || 120) : 120;
            var hT = salaT ? (parseFloat(salaT.getAttribute('data-h')) || 120) : 120;
            var pxT = elT ? (parseFloat(elT.getAttribute('data-px')) || wT / 2) : wT / 2;
            var pyT = elT ? (parseFloat(elT.getAttribute('data-py')) || hT / 2) : hT / 2;
            tpA = { rx: +(pxT / wT).toFixed(3), ry: +(pyT / hT).toFixed(3) };
          }
          tpA.alt = proxA;
          cmA.orig.tugsPos[itemSel.tugIdx] = tpA;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        } else if (itemSel.tipo === 'tue' && Array.isArray(r.tues)) {
          var tuA = r.tues[itemSel.idx];
          if (!tuA || !tuA.orig) return;
          var curTu = normAlturaTom(tuA.orig.alt, alturaPadraoTue(tuA.orig.nome));
          tuA.orig.alt = ALTURAS_TOM[curTu].prox;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
      });
    }
    var btnSelFechar = container.querySelector('[data-sel-fechar]');
    if (btnSelFechar) {
      btnSelFechar.addEventListener('click', function () {
        if (!itemSel) return;
        itemSel = null;
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsSelApagar = container.querySelectorAll('[data-sel-apagar]');
    for (var aiS = 0; aiS < btnsSelApagar.length; aiS++) {
      btnsSelApagar[aiS].addEventListener('click', function () {
        if (!itemSel) return;
        if (itemSel.tipo === 'abertura' && r && Array.isArray(r.comodos)) {
          var cm = r.comodos[itemSel.origIdx];
          if (cm && cm.orig && Array.isArray(cm.orig.aberturas) && itemSel.abIdx >= 0 && itemSel.abIdx < cm.orig.aberturas.length) {
            cm.orig.aberturas.splice(itemSel.abIdx, 1);
          }
        } else if (itemSel.tipo === 'int') {
          var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
          if (itemSel.idx >= 0 && itemSel.idx < listaI.length) {
            var itRem = listaI[itemSel.idx];
            var cmdRem = itRem ? String(itRem.cmd || '').split(',')[0].trim().toLowerCase() : '';
            listaI.splice(itemSel.idx, 1);
            // Parte 5F.1: se restou apenas 1 paralelo/intermediário do mesmo comando, volta a Simples sem órfão
            if (cmdRem) {
              var restPar = [];
              for (var rpi = 0; rpi < listaI.length; rpi++) {
                if (listaI[rpi] && String(listaI[rpi].cmd || '').split(',')[0].trim().toLowerCase() === cmdRem) {
                  restPar.push(listaI[rpi]);
                }
              }
              if (restPar.length === 1 && (restPar[0].tipo === 'threeway' || restPar[0].tipo === 'fourway')) {
                restPar[0].tipo = 'simples';
                notificarPlanta('ℹ️ Par removido — interruptor restante do comando "' + cmdRem + '" voltou para Simples.');
              }
            }
            interruptoresMem = listaI;
            if (r) r.interruptores = listaI;
          }
        } else if (itemSel.tipo === 'tug' && r && Array.isArray(r.comodos)) {
          var cmTug = r.comodos[itemSel.origIdx];
          if (cmTug && cmTug.orig) {
            var qtdT = (cmTug.calc && isFinite(cmTug.calc.qtdTugs)) ? cmTug.calc.qtdTugs : 0;
            if (qtdT > 0) {
              if (Array.isArray(cmTug.orig.tugsPos) && itemSel.tugIdx >= 0 && itemSel.tugIdx < cmTug.orig.tugsPos.length) {
                cmTug.orig.tugsPos.splice(itemSel.tugIdx, 1);
              }
              var idxComTug = itemSel.origIdx;
              var novaQtdDel = String(Math.max(0, qtdT - 1));
              cmTug.orig.tugsManual = novaQtdDel;
              itemSel = null;
              inspetorPlanta = null;
              notificarPlanta('🗑 Tomada (TUG) removida de ' + (cmTug.orig.nome || 'Cômodo') + ' — Módulos 4–7 atualizados!');
              salvarLayout(r);
              if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
                root.DemandaNBR5410.atualizarComodo(idxComTug, { tugsManual: novaQtdDel });
              } else {
                recalcularComDemanda();
              }
              return;
            }
          }
        } else if (itemSel.tipo === 'tue' && r && Array.isArray(r.tues) && r.tues[itemSel.idx]) {
          var idxTueRm = itemSel.idx;
          var nomeTueRm = (r.tues[idxTueRm].orig && r.tues[idxTueRm].orig.nome) ? r.tues[idxTueRm].orig.nome : 'TUE';
          itemSel = null;
          inspetorPlanta = null;
          notificarPlanta('🗑 Tomada específica "' + nomeTueRm + '" removida.');
          if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.removerTue === 'function') {
            root.DemandaNBR5410.removerTue(idxTueRm);
          } else {
            r.tues.splice(idxTueRm, 1);
            salvarLayout(r);
            renderizarPlantaNoEl(container, r);
          }
          return;
        } else if (itemSel.tipo === 'luz' && itemSel.extraIdx >= 0 && r && Array.isArray(r.comodos)) {
          var cmLz = r.comodos[itemSel.origIdx];
          if (cmLz && cmLz.orig && Array.isArray(cmLz.orig.luzExtras) && itemSel.extraIdx < cmLz.orig.luzExtras.length) {
            cmLz.orig.luzExtras.splice(itemSel.extraIdx, 1);
          }
        }
        itemSel = null;
        inspetorPlanta = null;
        inspetorExpandido = false;
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }
    var btnsSelLuzProx = container.querySelectorAll('[data-sel-luz-prox]');
    for (var liS = 0; liS < btnsSelLuzProx.length; liS++) {
      btnsSelLuzProx[liS].addEventListener('click', function () {
        if (!itemSel || itemSel.tipo !== 'luz' || !r || !Array.isArray(r.comodos)) return;
        var cmL = r.comodos[itemSel.origIdx];
        if (!cmL || !cmL.orig) return;
        var curCmdL = (itemSel.extraIdx >= 0 && Array.isArray(cmL.orig.luzExtras) && cmL.orig.luzExtras[itemSel.extraIdx])
          ? (cmL.orig.luzExtras[itemSel.extraIdx].cmd || 'a')
          : (cmL.orig.luzCmd || String.fromCharCode(97 + (itemSel.origIdx % 26)));
        aplicarLetraCaixaTeto(itemSel.origIdx, itemSel.extraIdx, proximaLetraCmd(curCmdL, 'simples'));
        inspetorPlanta = construirInspetorCaixa(itemSel.origIdx, itemSel.extraIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      });
    }

    var svg = container.querySelector('svg[data-planta-svg]');
    if (!svg || !r || !Array.isArray(r.comodos)) return;

    var escala = parseFloat(svg.getAttribute('data-escala')) || 40;
    var offX = parseFloat(svg.getAttribute('data-offx')) || 26;
    var pad = parseFloat(svg.getAttribute('data-pad')) || 26;
    var guiaXEl = svg.querySelector('[data-guia-x]');
    var guiaYEl = svg.querySelector('[data-guia-y]');
    var guiaCentroEl = svg.querySelector('[data-guia-centro]');
    var guiaCentroPt = svg.querySelector('[data-guia-centro-pt]');
    var drag = null;
    var ultimoPointerType = 'mouse';
    if (typeof container.__plantaDragCleanup === 'function') {
      try { container.__plantaDragCleanup(); } catch (_) {}
      container.__plantaDragCleanup = null;
    }

    function esconderGuias() {
      if (guiaXEl) guiaXEl.style.display = 'none';
      if (guiaYEl) guiaYEl.style.display = 'none';
      if (guiaCentroEl) guiaCentroEl.style.display = 'none';
    }

    function coletarVizinhos(ignorarEl) {
      var list = [];
      var salas = svg.querySelectorAll('.dem-sala');
      for (var i = 0; i < salas.length; i++) {
        if (salas[i] === ignorarEl) continue;
        list.push({
          x: parseFloat(salas[i].getAttribute('data-x')) || 0,
          y: parseFloat(salas[i].getAttribute('data-y')) || 0,
          w: parseFloat(salas[i].getAttribute('data-w')) || 0,
          h: parseFloat(salas[i].getAttribute('data-h')) || 0
        });
      }
      return list;
    }

    // Encaixe magnético em paredes e quinas próximas (tolerância ~0,22 m; fallback grid 0,1 m)
    function aplicarSnapMagnetico(rawX, rawY, dw, dh, vizinhos) {
      var tol = clamp(escala * 0.22, 8, 16);
      var passo = Math.max(2, escala * 0.1);
      var bestDx = tol + 1, snapX = null, guiaX = null;
      var bestDy = tol + 1, snapY = null, guiaY = null;

      vizinhos.forEach(function (v) {
        var alvosX = [
          { cand: v.x,           linha: v.x },
          { cand: v.x + v.w,     linha: v.x + v.w },
          { cand: v.x - dw,      linha: v.x },
          { cand: v.x + v.w - dw,linha: v.x + v.w }
        ];
        alvosX.forEach(function (a) {
          var d = Math.abs(rawX - a.cand);
          if (d <= tol && d < bestDx) { bestDx = d; snapX = a.cand; guiaX = a.linha; }
        });

        var alvosY = [
          { cand: v.y,           linha: v.y },
          { cand: v.y + v.h,     linha: v.y + v.h },
          { cand: v.y - dh,      linha: v.y },
          { cand: v.y + v.h - dh,linha: v.y + v.h }
        ];
        alvosY.forEach(function (a) {
          var d = Math.abs(rawY - a.cand);
          if (d <= tol && d < bestDy) { bestDy = d; snapY = a.cand; guiaY = a.linha; }
        });
      });

      var nx = snapX !== null ? snapX : (offX + Math.round((rawX - offX) / passo) * passo);
      var ny = snapY !== null ? snapY : (pad + Math.round((rawY - pad) / passo) * passo);
      return {
        x: Math.max(4, nx),
        y: Math.max(4, ny),
        guiaX: guiaX,
        guiaY: guiaY
      };
    }

    function clientParaSvg(ev) {
      var rect = svg.getBoundingClientRect();
      var vb = svg.viewBox && svg.viewBox.baseVal;
      var vbX = (vb && isFinite(vb.x)) ? vb.x : 0;
      var vbY = (vb && isFinite(vb.y)) ? vb.y : 0;
      var vbW = (vb && vb.width) ? vb.width : (rect.width || 1);
      var vbH = (vb && vb.height) ? vb.height : (rect.height || 1);
      return {
        x: vbX + ((ev.clientX - rect.left) / (rect.width || 1)) * vbW,
        y: vbY + ((ev.clientY - rect.top) / (rect.height || 1)) * vbH
      };
    }

    function removerElementoAlvo(tgt) {
      if (!tgt || !tgt.closest) return false;
      var abEl = tgt.closest('.dem-abertura');
      if (abEl) {
        var oIdx = parseInt(abEl.getAttribute('data-orig-idx'), 10);
        var aIdx = parseInt(abEl.getAttribute('data-ab-idx'), 10);
        var itemC = (r && Array.isArray(r.comodos)) ? r.comodos[oIdx] : null;
        if (itemC && itemC.orig && Array.isArray(itemC.orig.aberturas) && aIdx >= 0 && aIdx < itemC.orig.aberturas.length) {
          itemC.orig.aberturas.splice(aIdx, 1);
          if (itemSel && itemSel.tipo === 'abertura' && itemSel.origIdx === oIdx) itemSel = null;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
          return true;
        }
      }
      var intEl = tgt.closest('.dem-int');
      if (intEl) {
        var iIdx = parseInt(intEl.getAttribute('data-int-idx'), 10);
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        if (iIdx >= 0 && iIdx < listaI.length) {
          var itRemE = listaI[iIdx];
          var cmdRemE = itRemE ? String(itRemE.cmd || '').split(',')[0].trim().toLowerCase() : '';
          listaI.splice(iIdx, 1);
          if (cmdRemE) {
            var restParE = [];
            for (var rpe = 0; rpe < listaI.length; rpe++) {
              if (listaI[rpe] && String(listaI[rpe].cmd || '').split(',')[0].trim().toLowerCase() === cmdRemE) {
                restParE.push(listaI[rpe]);
              }
            }
            if (restParE.length === 1 && (restParE[0].tipo === 'threeway' || restParE[0].tipo === 'fourway')) {
              restParE[0].tipo = 'simples';
              notificarPlanta('ℹ️ Par removido — interruptor restante do comando "' + cmdRemE + '" voltou para Simples.');
            }
          }
          interruptoresMem = listaI;
          if (r) r.interruptores = listaI;
          if (itemSel && itemSel.tipo === 'int') itemSel = null;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
          return true;
        }
      }
      var tugEl = tgt.closest('.dem-pt-tug');
      if (tugEl) {
        var oIdxT = parseInt(tugEl.getAttribute('data-orig-idx'), 10);
        var tIdxR = parseInt(tugEl.getAttribute('data-tug-idx'), 10);
        var itemCT = (r && Array.isArray(r.comodos)) ? r.comodos[oIdxT] : null;
        if (itemCT && itemCT.orig) {
          var qtdAtualT = (itemCT.calc && isFinite(itemCT.calc.qtdTugs)) ? itemCT.calc.qtdTugs : 0;
          if (qtdAtualT > 0) {
            if (Array.isArray(itemCT.orig.tugsPos) && tIdxR >= 0 && tIdxR < itemCT.orig.tugsPos.length) {
              itemCT.orig.tugsPos.splice(tIdxR, 1);
            }
            itemCT.orig.tugsManual = String(Math.max(0, qtdAtualT - 1));
            if (itemSel && itemSel.tipo === 'tug') itemSel = null;
            notificarPlanta('🗑 Tomada (TUG) removida de ' + (itemCT.orig.nome || 'Cômodo') + ' — Módulos 4–7 atualizados!');
            recalcularComDemanda();
            return true;
          }
        }
      }
      var luzExEl = tgt.closest('.dem-pt-luz[data-luz-extra-idx]');
      if (luzExEl) {
        var oIdxL = parseInt(luzExEl.getAttribute('data-orig-idx'), 10);
        var leIdx = parseInt(luzExEl.getAttribute('data-luz-extra-idx'), 10);
        var itemCL = (r && Array.isArray(r.comodos)) ? r.comodos[oIdxL] : null;
        if (itemCL && itemCL.orig && Array.isArray(itemCL.orig.luzExtras) && leIdx >= 0 && leIdx < itemCL.orig.luzExtras.length) {
          itemCL.orig.luzExtras.splice(leIdx, 1);
          if (itemSel && itemSel.tipo === 'luz') itemSel = null;
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
          return true;
        }
      }
      return false;
    }

    // Fase 4A: construtores do cartão de inspeção somente leitura (lê dados de ultimoRoteamento / r)
    function construirInspetorTrecho(trechoId) {
      if (!trechoId || !ultimoRoteamento || !Array.isArray(ultimoRoteamento.trechos)) return null;
      var tr = null;
      for (var ti = 0; ti < ultimoRoteamento.trechos.length; ti++) {
        if (ultimoRoteamento.trechos[ti].id === trechoId) { tr = ultimoRoteamento.trechos[ti]; break; }
      }
      if (!tr) return null;
      var fiosTxt = (Array.isArray(tr.condutores) && tr.condutores.length)
        ? tr.condutores.map(function (f) {
            return String(f.funcao || '').toUpperCase() + (f.circuito ? (' (' + f.circuito + ')') : '') +
              (f.bitola ? (' ' + fmt(f.bitola, 1) + ' mm²') : '');
          }).join(' • ')
        : (tr.legenda || '—');
      return {
        titulo: '〰 Eletroduto DN ' + fmt(tr.dnMm, 0) + ' mm (' + (tr.dnPol || '') + ')',
        subtitulo: String(tr.origem || '') + ' → ' + String(tr.destino || '') + ' • ' + fmt(tr.comprimentoM, 2) + ' m',
        circuitos: (Array.isArray(tr.circuitos) && tr.circuitos.length) ? tr.circuitos.join(', ') : '—',
        detalhe: 'Fios que passam: ' + fiosTxt
      };
    }
    function construirInspetorCaixa(origIdx, extraIdx) {
      var cm = (r && Array.isArray(r.comodos)) ? r.comodos[origIdx] : null;
      var nomeC = (cm && cm.orig && cm.orig.nome) ? cm.orig.nome : ('Cômodo ' + (origIdx + 1));
      var caixaId = (extraIdx >= 0) ? ('LUZ_' + origIdx + '_EX_' + extraIdx) : ('LUZ_' + origIdx);
      var cxDados = null;
      if (ultimoRoteamento && Array.isArray(ultimoRoteamento.caixas)) {
        for (var ci = 0; ci < ultimoRoteamento.caixas.length; ci++) {
          if (ultimoRoteamento.caixas[ci].id === caixaId) { cxDados = ultimoRoteamento.caixas[ci]; break; }
        }
      }
      var mcI = mapearCircuitos(r);
      var circI = mcI.ilum || 'C1';
      var nOcup = (cxDados && Array.isArray(cxDados.portasOcupadas)) ? cxDados.portasOcupadas.length : 0;
      var nLivres = (cxDados && Array.isArray(cxDados.portasLivres)) ? cxDados.portasLivres.length : Math.max(0, 8 - nOcup);
      var capP = (cxDados && isFinite(cxDados.capacidadePortas)) ? cxDados.capacidadePortas : (nOcup + nLivres || 8);
      var detalheC = cxDados
        ? ('Caixa octogonal • ' + nOcup + ' de ' + capP + ' portas ocupadas (' + nLivres + ' livres)' + (cxDados.estourada ? ' — ALERTA: acima de 8 eletrodutos' : ''))
        : ('Ponto de luz • ' + fmt(cm && cm.calc ? cm.calc.ilumVA : 0, 0) + ' VA');
      return {
        titulo: '💡 Caixa de Teto — ' + nomeC,
        subtitulo: caixaId + (cm && cm.calc ? (' • ' + fmt(cm.calc.ilumVA, 0) + ' VA') : ''),
        circuitos: circI,
        detalhe: detalheC
      };
    }
    function construirInspetorQdc() {
      var nC = (r && Array.isArray(r.circuitos)) ? r.circuitos.length : 0;
      return {
        titulo: '⚡ QDC — Quadro de Distribuição',
        subtitulo: 'Disjuntor geral ' + fmt(r && r.disjGeral, 0) + ' A • ' + nC + ' circuitos',
        circuitos: (r && Array.isArray(r.circuitos)) ? r.circuitos.map(function (c) { return 'C' + c.num; }).join(', ') : '—',
        detalhe: 'Demanda: ' + fmt(r && r.demandaVA, 0) + ' VA • Ib: ' + fmt(r && r.ibGeral, 1) + ' A'
      };
    }
    function construirInspetorTug(origIdx, tugIdx) {
      var cm = (r && Array.isArray(r.comodos)) ? r.comodos[origIdx] : null;
      if (!cm || !cm.orig) return null;
      var tipoT = String(cm.orig.tipo || 'sala').toLowerCase();
      var mcT = mapearCircuitos(r);
      var circT = circuitoDoComodo(tipoT, mcT) || 'TUG';
      var vaT = vaDaTug(tipoT, tugIdx || 0);
      return {
        titulo: '🔌 Tomada (TUG) — ' + (cm.orig.nome || ('Cômodo ' + (origIdx + 1))),
        subtitulo: fmt(vaT, 0) + ' VA • F + N + PE',
        circuitos: circT,
        detalhe: 'Fios: Fase + Neutro + Terra (PE) • ' + circT
      };
    }
    function construirInspetorTue(tueIdx) {
      var tu = (r && Array.isArray(r.tues)) ? r.tues[tueIdx] : null;
      if (!tu || !tu.orig) return null;
      var mcTu = mapearCircuitos(r);
      var tagTu = (mcTu.tues[tueIdx] && mcTu.tues[tueIdx].tag) ? mcTu.tues[tueIdx].tag : ('TUE ' + (tueIdx + 1));
      return {
        titulo: '⚡ TUE — ' + (tu.orig.nome || 'Equipamento'),
        subtitulo: fmt(tu.va, 0) + ' VA • Circuito dedicado',
        circuitos: tagTu,
        detalhe: 'Fios: Fase + Neutro + Terra (PE) • ' + tagTu
      };
    }
    function construirInspetorInt(intIdx) {
      var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
      var it = listaI[intIdx];
      if (!it) return null;
      var inf = TIPOS_INT[it.tipo] || TIPOS_INT.simples;
      var cmdBaseI = String(it.cmd || 'a').split(',')[0].trim().toLowerCase();
      var qtdParI = 0;
      for (var piI = 0; piI < listaI.length; piI++) {
        if (piI !== intIdx && listaI[piI] && String(listaI[piI].cmd || '').split(',')[0].trim().toLowerCase() === cmdBaseI) {
          qtdParI++;
        }
      }
      var parTxt = qtdParI > 0 ? (' • Par vinculado (' + (qtdParI + 1) + ' pontos)') : '';
      return {
        titulo: '○ Interruptor ' + inf.nome,
        subtitulo: 'Comando "' + (it.cmd || 'a') + '"' + parTxt,
        circuitos: it.circ || 'C1',
        detalhe: 'Fios: Fase + Retorno(s) de comando "' + (it.cmd || 'a') + '"'
      };
    }

    function construirInspetorAbertura(origIdx, abIdx) {
      var cm = (r && Array.isArray(r.comodos)) ? r.comodos[origIdx] : null;
      var ab = (cm && cm.orig && Array.isArray(cm.orig.aberturas)) ? cm.orig.aberturas[abIdx] : null;
      if (!ab) return null;
      var nomeC = (cm.orig.nome || ('Cômodo ' + (origIdx + 1)));
      var rotTipo = ab.tipo === 'portao' ? '🚪 Portão de Correr' : (ab.tipo === 'janela' ? '🪟 Janela' : (ab.tipo === 'vao' ? '▭ Vão Livre' : (ab.tipo === 'sanfonada' ? '🚪 Porta Sanfonada' : '🚪 Porta')));
      var parMap = { topo: 'Topo', base: 'Base', esq: 'Esquerda', dir: 'Direita' };
      var sentAbTxt = '';
      if (ab.tipo === 'porta') {
        sentAbTxt = ' • ' + (ab.sentido === -1 ? 'Dir' : 'Esq') + '/' + (ab.giro === -1 ? 'Fora' : 'Dentro');
      } else if (ab.tipo === 'portao') {
        sentAbTxt = ' • Corre ' + (ab.sentido === -1 ? 'Esq' : 'Dir') + ' • Social ' + (ab.giro === -1 ? 'Fora' : 'Dentro');
      } else if (ab.tipo === 'sanfonada') {
        sentAbTxt = ' • Recolhe ' + (ab.sentido === -1 ? 'Dir' : 'Esq');
      }
      return {
        tipo: 'abertura',
        abTipo: ab.tipo,
        abLarg: ab.larg,
        titulo: rotTipo + ' — ' + nomeC,
        subtitulo: 'Parede: ' + (parMap[ab.parede] || ab.parede) + ' • Largura: ' + fmt(ab.larg, 2) + ' m' + sentAbTxt,
        circuitos: 'Abertura',
        detalhe: 'Arraste ao longo da parede ou ajuste a largura abaixo.'
      };
    }

    function construirInspetorAux(auxId) {
      var cxDados = null;
      if (ultimoRoteamento && Array.isArray(ultimoRoteamento.caixas)) {
        for (var ci = 0; ci < ultimoRoteamento.caixas.length; ci++) {
          if (ultimoRoteamento.caixas[ci].id === auxId) { cxDados = ultimoRoteamento.caixas[ci]; break; }
        }
      }
      var nOcup = (cxDados && Array.isArray(cxDados.portasOcupadas)) ? cxDados.portasOcupadas.length : 0;
      var nLivres = (cxDados && Array.isArray(cxDados.portasLivres)) ? cxDados.portasLivres.length : Math.max(0, 8 - nOcup);
      return {
        titulo: '⬡ Caixa Auxiliar — ' + auxId,
        subtitulo: 'Passagem octogonal de teto • ' + (cxDados && cxDados.comodo ? cxDados.comodo : 'Redistribuição'),
        circuitos: 'Múltiplos',
        detalhe: 'Caixa auxiliar • ' + nOcup + ' de 8 portas ocupadas (' + nLivres + ' livres)' + (cxDados && cxDados.estourada ? ' — ALERTA: acima de 8 eletrodutos' : ''),
        auxId: auxId
      };
    }

    // Fase 4B: projeta ponto na parede interna do cômodo (grade 0,10 m) e verifica colisão com porta/janela
    function projetarNaParedeComAberturas(rawX, rawY, salaW, salaH, origIdx, insetPx) {
      var inset = insetPx || 10;
      var passo = Math.max(2, escala * 0.1);
      var dTop = Math.abs(rawY);
      var dBot = Math.abs(salaH - rawY);
      var dEsq = Math.abs(rawX);
      var dDir = Math.abs(salaW - rawX);
      var m = Math.min(dTop, dBot, dEsq, dDir);
      var parede = (m === dTop) ? 'topo' : (m === dBot ? 'base' : (m === dEsq ? 'esq' : 'dir'));
      var horiz = (parede === 'topo' || parede === 'base');
      var lenWall = horiz ? salaW : salaH;
      var rawCoord = horiz ? rawX : rawY;
      var coordSnap = clamp(Math.round(rawCoord / passo) * passo, inset, Math.max(inset, lenWall - inset));
      var cmObj = (r && Array.isArray(r.comodos) && origIdx >= 0 && r.comodos[origIdx]) ? r.comodos[origIdx].orig : null;
      var absSala = (cmObj && Array.isArray(cmObj.aberturas)) ? cmObj.aberturas
        : (cmObj ? aberturasPadraoComodo(String(cmObj.tipo || 'sala').toLowerCase(), num(cmObj.largura, 3), num(cmObj.comprimento, 3)) : []);
      var motorR = obterMotorRoteamento();
      var colisao = (motorR && typeof motorR.verificarColisaoAbertura === 'function')
        ? motorR.verificarColisaoAbertura(parede, coordSnap, absSala, salaW, salaH, escala)
        : false;
      var nx = (parede === 'esq') ? inset : (parede === 'dir' ? Math.max(inset, salaW - inset) : coordSnap);
      var ny = (parede === 'topo') ? inset : (parede === 'base' ? Math.max(inset, salaH - inset) : coordSnap);
      return { x: nx, y: ny, parede: parede, colisaoAbertura: colisao };
    }

    var activePointers = Object.create(null);
    var pinchGuard = false;
    function ehMobileViewport() {
      return typeof window !== 'undefined' && (
        window.innerWidth <= 767 ||
        (window.innerHeight <= 500 && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
      );
    }
    function cancelarDragAtual() {
      if (!drag) return;
      if (drag.el) drag.el.style.cursor = '';
      if (guiaXEl) guiaXEl.style.display = 'none';
      if (guiaYEl) guiaYEl.style.display = 'none';
      drag = null;
      desligarWindowDrag();
    }
    container.__cancelarDragPlanta = function () {
      pinchGuard = true;
      cancelarDragAtual();
    };
    function liberarPointer(pid) {
      if (pid !== undefined && pid !== null) delete activePointers[pid];
      if (Object.keys(activePointers).length === 0) pinchGuard = false;
    }
    svg.addEventListener('pointerup', function (ev) { if (ev.pointerType === 'touch') liberarPointer(ev.pointerId); }, true);
    svg.addEventListener('pointercancel', function (ev) { if (ev.pointerType === 'touch') liberarPointer(ev.pointerId); }, true);
    function encontrarMaisProximo(seletor, cx, cy, raioMax, filtroFn) {
      var els = svg.querySelectorAll(seletor);
      var bestEl = null, bestD = raioMax + 0.001;
      for (var i = 0; i < els.length; i++) {
        if (filtroFn && !filtroFn(els[i])) continue;
        var rEl = els[i].getBoundingClientRect();
        if (!rEl || (rEl.width === 0 && rEl.height === 0)) continue;
        var mx = rEl.left + rEl.width * 0.5;
        var my = rEl.top + rEl.height * 0.5;
        var d = Math.hypot(cx - mx, cy - my);
        if (d < bestD) { bestD = d; bestEl = els[i]; }
      }
      return bestEl ? { el: bestEl, dist: bestD } : null;
    }
    function encontrarAberturaProxima(cx, cy, raioMax, origIdxFiltro) {
      var selAb = (isFinite(origIdxFiltro) && origIdxFiltro >= 0)
        ? ('.dem-abertura[data-orig-idx="' + origIdxFiltro + '"], .dem-abertura[data-foco-visivel="1"]')
        : '.dem-abertura';
      var els = svg.querySelectorAll(selAb);
      var bestEl = null, bestD = raioMax + 0.001;
      for (var i = 0; i < els.length; i++) {
        var rEl = els[i].getBoundingClientRect();
        if (!rEl || (rEl.width === 0 && rEl.height === 0)) continue;
        var dxR = Math.max(rEl.left - cx, 0, cx - rEl.right);
        var dyR = Math.max(rEl.top - cy, 0, cy - rEl.bottom);
        var d = Math.hypot(dxR, dyR);
        if (d < bestD) { bestD = d; bestEl = els[i]; }
      }
      return bestEl ? { el: bestEl, dist: bestD } : null;
    }
    function encontrarAlvoPrioritario(ev) {
      var tgt = ev.target;
      var cx = ev.clientX, cy = ev.clientY;
      var ehTouch = (ev.pointerType === 'touch') || ehMobileViewport();
      var ehMob = ehMobileViewport();
      var rPt = ehTouch ? 16 : 10;
      var rCx = ehTouch ? 14 : 11;
      var rProtSala = ehTouch ? 14 : 8;

      // Parte 5D + 5G: No Modo Foco do Cômodo, nunca seleciona/arrasta o cômodo nem elementos de vizinhos mascarados.
      // Prioridade: pontos pequenos (centro <= 14px) > aberturas (distância ao retângulo <= 14px) > caixa de teto/QDC > eletroduto.
      if (focoComodoIdx >= 0) {
        var salaFocoEl = svg.querySelector('.dem-sala[data-orig-idx="' + focoComodoIdx + '"]');
        var rFoco = salaFocoEl ? salaFocoEl.getBoundingClientRect() : null;
        var pertenceAoFoco = function (el) {
          if (!el) return false;
          if (el.hasAttribute('data-orig-idx')) {
            return parseInt(el.getAttribute('data-orig-idx'), 10) === focoComodoIdx;
          }
          if (!rFoco) return true;
          var rE = el.getBoundingClientRect();
          if (!rE || (rE.width === 0 && rE.height === 0)) return false;
          var ex = rE.left + rE.width * 0.5;
          var ey = rE.top + rE.height * 0.5;
          return ex >= rFoco.left - 18 && ex <= rFoco.right + 18 && ey >= rFoco.top - 18 && ey <= rFoco.bottom + 18;
        };
        var nearPtF = encontrarMaisProximo('.dem-pt-tug, .dem-tue-pin, .dem-int', cx, cy, 14, pertenceAoFoco);
        var dirPtF = tgt.closest('.dem-pt-tug') || tgt.closest('.dem-int') || tgt.closest('.dem-tue-pin');
        if (dirPtF && !pertenceAoFoco(dirPtF)) dirPtF = null;
        var elPtF = nearPtF ? nearPtF.el : dirPtF;
        if (elPtF) {
          if (elPtF.classList.contains('dem-pt-tug')) return { ptTug: elPtF };
          if (elPtF.classList.contains('dem-int')) return { intEl: elPtF };
          if (elPtF.classList.contains('dem-tue-pin')) return { tuePin: elPtF };
        }
        var dirAbF = tgt.closest('.dem-abertura[data-orig-idx="' + focoComodoIdx + '"], .dem-abertura[data-foco-visivel="1"]');
        var nearAbF = encontrarAberturaProxima(cx, cy, 14, focoComodoIdx);
        var elAbF = dirAbF || (nearAbF ? nearAbF.el : null);
        if (elAbF) return { ptAb: elAbF };

        var nearT2F = encontrarMaisProximo('.dem-pt-luz, .dem-caixa-aux, .dem-qdc', cx, cy, 20, pertenceAoFoco);
        var dirT2F = tgt.closest('.dem-pt-luz') || tgt.closest('.dem-caixa-aux') || tgt.closest('.dem-qdc');
        if (dirT2F && !pertenceAoFoco(dirT2F)) dirT2F = null;
        var elT2F = nearT2F ? nearT2F.el : dirT2F;
        if (elT2F) {
          if (elT2F.classList.contains('dem-caixa-aux')) return { auxEl: elT2F };
          if (elT2F.classList.contains('dem-pt-luz')) return { ptLuz: elT2F };
          if (elT2F.classList.contains('dem-qdc')) return { qdcEl: elT2F };
        }
        var trechoF = tgt.closest('polyline[data-trecho-id]');
        if (trechoF) return { trechoEl: trechoF };
        return {};
      }

      // Parte 5C + v83: No modo Cômodos, tocar no NOME seleciona o cômodo; no modo Pontos, libera selecionar/arrastar o nome do cômodo
      if (ehMob && modoEdicaoPlanta === 'comodos') {
        var rotHit = tgt.closest('.dem-pt-rotulo');
        if (!rotHit) {
          var rotsAll = svg.querySelectorAll('.dem-pt-rotulo');
          for (var riH = 0; riH < rotsAll.length; riH++) {
            var rR = rotsAll[riH].getBoundingClientRect();
            if (rR && rR.width > 0 && cx >= rR.left - 2 && cx <= rR.right + 2 && cy >= rR.top - 2 && cy <= rR.bottom + 2) {
              rotHit = rotsAll[riH];
              break;
            }
          }
        }
        if (rotHit) {
          var salaDoRot = rotHit.closest('.dem-sala');
          if (salaDoRot) return { sala: salaDoRot };
        }
      }

      // 0) Alças de redimensionamento quando cômodo selecionado
      var resizeH = tgt.closest('[data-resize-handle]');
      if (!resizeH && ehTouch) {
        var nearRh = encontrarMaisProximo('[data-resize-handle]', cx, cy, 12);
        if (nearRh) resizeH = nearRh.el;
      }
      if (resizeH) return { resizeH: resizeH };

      // Parte 5C: Modo Cômodos no celular — toque vai direto para o cômodo, ignorando pontos/aberturas
      if (ehMob && modoEdicaoPlanta === 'comodos') {
        var salaDireta = tgt.closest('.dem-sala');
        if (salaDireta) return { sala: salaDireta };
        var legCom = tgt.closest('.dem-legenda');
        if (legCom) return { legEl: legCom };
        return {};
      }

      // Parte 5C + 5G: Modo Aberturas no celular — toque dedicado a portas, portões e janelas (distância ao retângulo)
      if (ehMob && modoEdicaoPlanta === 'aberturas') {
        var dirAbM = tgt.closest('.dem-abertura');
        var nearAbM = encontrarAberturaProxima(cx, cy, 16, -1);
        if (dirAbM || nearAbM) return { ptAb: dirAbM || nearAbM.el };
        return {};
      }

      // 1) Pontos e interruptores (prioridade máxima: vale o mais próximo do dedo), seguidos de aberturas (distância ao retângulo)
      var nearTier1 = encontrarMaisProximo('.dem-pt-tug, .dem-tue-pin, .dem-int', cx, cy, rPt);
      var dirTug = tgt.closest('.dem-pt-tug');
      var dirTue = tgt.closest('.dem-tue-pin');
      var dirInt = tgt.closest('.dem-int');
      var elT1 = nearTier1 ? nearTier1.el : (dirTug || dirInt || dirTue);
      if (elT1) {
        if (elT1.classList.contains('dem-pt-tug')) return { ptTug: elT1 };
        if (elT1.classList.contains('dem-int')) return { intEl: elT1 };
        if (elT1.classList.contains('dem-tue-pin')) return { tuePin: elT1 };
      }
      // 1b) v83: Nome do cômodo (rótulo) no modo Pontos — prioridade sobre abertura vizinha na parede superior
      var dirRotDireto = tgt.closest('.dem-pt-rotulo');
      if (!dirRotDireto && ehTouch) {
        var rotsHit = svg.querySelectorAll('.dem-pt-rotulo');
        for (var rh = 0; rh < rotsHit.length; rh++) {
          var rBox = rotsHit[rh].getBoundingClientRect();
          if (rBox && rBox.width > 0 && cx >= rBox.left - 4 && cx <= rBox.right + 4 && cy >= rBox.top - 4 && cy <= rBox.bottom + 4) {
            dirRotDireto = rotsHit[rh];
            break;
          }
        }
      }
      if (dirRotDireto) return { ptRotulo: dirRotDireto };

      var dirAb = tgt.closest('.dem-abertura');
      var nearAb = encontrarAberturaProxima(cx, cy, ehTouch ? 14 : 8, -1);
      if (dirAb || nearAb) return { ptAb: dirAb || nearAb.el };

      // 2) Caixas de teto, caixas auxiliares e QDC
      var nearTier2 = encontrarMaisProximo('.dem-pt-luz, .dem-caixa-aux, .dem-qdc', cx, cy, rCx);
      var dirLuz = tgt.closest('.dem-pt-luz');
      var dirAux = tgt.closest('.dem-caixa-aux');
      var dirQdc = tgt.closest('.dem-qdc');
      var elT2 = nearTier2 ? nearTier2.el : (dirAux || dirLuz || dirQdc);
      if (elT2) {
        if (elT2.classList.contains('dem-caixa-aux')) return { auxEl: elT2 };
        if (elT2.classList.contains('dem-pt-luz')) return { ptLuz: elT2 };
        if (elT2.classList.contains('dem-qdc')) return { qdcEl: elT2 };
        if (elT2.classList.contains('dem-pt-rotulo')) return { ptRotulo: elT2 };
      }

      // 3) Legenda e eletrodutos
      var legEl = tgt.closest('.dem-legenda');
      if (legEl) return { legEl: legEl };
      var trechoEl = tgt.closest('polyline[data-trecho-id]');
      if (trechoEl) return { trechoEl: trechoEl };

      // 4) Cômodo — somente na área livre, longe de pontos e caixas
      var sala = tgt.closest('.dem-sala');
      if (sala) {
        var pertoPonto = encontrarMaisProximo('.dem-pt-tug, .dem-tue-pin, .dem-int, .dem-pt-luz, .dem-caixa-aux, .dem-qdc', cx, cy, rProtSala);
        if (pertoPonto) {
          var pEl = pertoPonto.el;
          if (pEl.classList.contains('dem-pt-tug')) return { ptTug: pEl };
          if (pEl.classList.contains('dem-int')) return { intEl: pEl };
          if (pEl.classList.contains('dem-tue-pin')) return { tuePin: pEl };
          if (pEl.classList.contains('dem-caixa-aux')) return { auxEl: pEl };
          if (pEl.classList.contains('dem-pt-luz')) return { ptLuz: pEl };
          if (pEl.classList.contains('dem-qdc')) return { qdcEl: pEl };
        }
        return { sala: sala };
      }
      return {};
    }

    svg.addEventListener('pointerdown', function (ev) {
      ultimoPointerType = ev.pointerType || 'mouse';
      if (ev.pointerType === 'touch') {
        activePointers[ev.pointerId] = true;
        if (Object.keys(activePointers).length >= 2) {
          pinchGuard = true;
          cancelarDragAtual();
          return;
        }
      }
      if (pinchGuard) return;
      // Parte 5F: Se estiver aguardando toque na parede para posicionar o 2º interruptor paralelo
      if (aguardandoParParalelo) {
        ev.preventDefault();
        var ptPar = clientParaSvg(ev);
        var salaAlvoPar = (aguardandoParParalelo.origIdx >= 0)
          ? svg.querySelector('.dem-sala[data-orig-idx="' + aguardandoParParalelo.origIdx + '"]')
          : (ev.target && ev.target.closest ? ev.target.closest('.dem-sala') : null);
        if (!salaAlvoPar) salaAlvoPar = svg.querySelector('.dem-sala');
        if (salaAlvoPar) {
          var sOrigP = parseInt(salaAlvoPar.getAttribute('data-orig-idx'), 10);
          var sxP2 = parseFloat(salaAlvoPar.getAttribute('data-x')) || offX;
          var syP2 = parseFloat(salaAlvoPar.getAttribute('data-y')) || pad;
          var swP2 = parseFloat(salaAlvoPar.getAttribute('data-w')) || 120;
          var shP2 = parseFloat(salaAlvoPar.getAttribute('data-h')) || 120;
          var projP2 = projetarNaParedeComAberturas(ptPar.x - sxP2, ptPar.y - syP2, swP2, shP2, sOrigP, 8);
          var listaIP = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
          var idxParNovo = listaIP.length;
          listaIP.push({
            id: 'INT_PAR_' + Date.now() + '_' + idxParNovo,
            tipo: 'threeway',
            cmd: aguardandoParParalelo.cmd,
            circ: aguardandoParParalelo.circ || 'C1',
            origIdx: sOrigP,
            parede: projP2.parede,
            x: Math.max(0, +((sxP2 + projP2.x - offX) / escala).toFixed(3)),
            y: Math.max(0, +((syP2 + projP2.y - pad) / escala).toFixed(3))
          });
          interruptoresMem = listaIP;
          if (r) r.interruptores = listaIP;
          itemSel = { tipo: 'int', idx: idxParNovo };
          aguardandoParParalelo = null;
          inspetorExpandido = false;
          inspetorPlanta = construirInspetorInt(idxParNovo);
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        }
        return;
      }
      // No modo explícito "Rolar Tela" (desktop), deixa o ponteiro navegar a planta; no celular, toque seleciona mesmo com zoom > 100%
      if (zoomPlanta > 1 && modoNavegarPlanta) return;
      // Ignora botão direito/meio para não interferir no contextmenu (deletar)
      if (ev.button !== undefined && ev.button !== 0) return;
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;

      // Parte 5B: tocar na planta fecha o painel + Inserir se estiver aberto
      if (inserirPlantaAberto) {
        inserirPlantaAberto = false;
        var pnIns = container.querySelector('.dem-planta-inserir-panel');
        var btIns = container.querySelector('[data-planta-inserir-toggle]');
        if (pnIns) pnIns.hidden = true;
        if (btIns) { btIns.setAttribute('aria-expanded', 'false'); btIns.classList.remove('primario'); }
      }

      var alvo = encontrarAlvoPrioritario(ev);
      var resizeH = alvo.resizeH || null;
      var auxEl = alvo.auxEl || null;
      var ptLuz = alvo.ptLuz || null;
      var ptTug = alvo.ptTug || null;
      var ptRotulo = alvo.ptRotulo || null;
      var ptAb = alvo.ptAb || null;
      var intEl = alvo.intEl || null;
      var tuePin = alvo.tuePin || null;
      var qdcEl = alvo.qdcEl || null;
      var legEl = alvo.legEl || null;
      var trechoEl = alvo.trechoEl || null;
      var sala = alvo.sala || null;

      if (trechoEl) {
        ev.preventDefault();
        var trId = trechoEl.getAttribute('data-trecho-id');
        inspetorPlanta = construirInspetorTrecho(trId);
        inspetorExpandido = false;
        renderizarPlantaNoEl(container, r);
        return;
      }

      if (!resizeH && !auxEl && !ptLuz && !ptTug && !ptRotulo && !ptAb && !intEl && !tuePin && !qdcEl && !legEl && !sala) {
        if (itemSel || salaSelIdx >= 0 || inspetorPlanta) {
          itemSel = null;
          salaSelIdx = -1;
          inspetorPlanta = null;
          inspetorExpandido = false;
          renderizarPlantaNoEl(container, r);
        }
        return;
      }
      ev.preventDefault();
      var pt = clientParaSvg(ev);

      if (auxEl) {
        var axIdx = parseInt(auxEl.getAttribute('data-aux-idx'), 10);
        var listaA = (r && Array.isArray(r.caixasAuxiliares)) ? r.caixasAuxiliares : caixasAuxMem;
        var axObj = listaA[axIdx];
        if (!axObj) return;
        var ax0 = parseFloat(auxEl.getAttribute('data-x')) || 0;
        var ay0 = parseFloat(auxEl.getAttribute('data-y')) || 0;
        drag = {
          tipo: 'aux',
          el: auxEl,
          auxIdx: axIdx,
          auxId: auxEl.getAttribute('data-aux-id') || axObj.id,
          orig: axObj,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: ax0, y0: ay0, nx: ax0, ny: ay0,
          moveu: false
        };
      } else if (resizeH) {
        var rOrigIdx = parseInt(resizeH.getAttribute('data-orig-idx'), 10);
        var salaR = svg.querySelector('.dem-sala[data-orig-idx="' + rOrigIdx + '"]');
        var itemR = r.comodos[rOrigIdx];
        if (!itemR || !itemR.orig || !salaR) return;
        var sxR = parseFloat(salaR.getAttribute('data-x')) || 0;
        var syR = parseFloat(salaR.getAttribute('data-y')) || 0;
        var swR = parseFloat(salaR.getAttribute('data-w')) || 80;
        var shR = parseFloat(salaR.getAttribute('data-h')) || 80;
        drag = {
          tipo: 'resize',
          el: resizeH,
          handle: resizeH.getAttribute('data-resize-handle') || 'se',
          origIdx: rOrigIdx,
          orig: itemR.orig,
          previewEl: svg.querySelector('[data-resize-preview]'),
          lblEl: svg.querySelector('[data-resize-lbl]'),
          sx: sxR, sy: syR, w0: swR, h0: shR, nw: swR, nh: shR,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          moveu: false
        };
      } else if (ptAb) {
        var origAbIdx = parseInt(ptAb.getAttribute('data-orig-idx'), 10);
        var abIdx = parseInt(ptAb.getAttribute('data-ab-idx'), 10);
        var salaAb = svg.querySelector('.dem-sala[data-orig-idx="' + origAbIdx + '"]');
        var itemAb = r.comodos[origAbIdx];
        if (!itemAb || !itemAb.orig || !Array.isArray(itemAb.orig.aberturas) || !itemAb.orig.aberturas[abIdx] || !salaAb) return;
        var sAbX = parseFloat(salaAb.getAttribute('data-x')) || 0;
        var sAbY = parseFloat(salaAb.getAttribute('data-y')) || 0;
        var sAbW = parseFloat(salaAb.getAttribute('data-w')) || 136;
        var sAbH = parseFloat(salaAb.getAttribute('data-h')) || 118;
        var gAb0 = geomAbertura(itemAb.orig.aberturas[abIdx], sAbW, sAbH, escala);
        drag = {
          tipo: 'abertura',
          el: ptAb,
          orig: itemAb.orig,
          origIdx: origAbIdx,
          abIdx: abIdx,
          ab: itemAb.orig.aberturas[abIdx],
          salaX: sAbX,
          salaY: sAbY,
          w: sAbW,
          h: sAbH,
          ax0: parseFloat(ptAb.getAttribute('data-ax')) || (sAbX + gAb0.cx),
          ay0: parseFloat(ptAb.getAttribute('data-ay')) || (sAbY + gAb0.cy),
          parede: itemAb.orig.aberturas[abIdx].parede,
          pos: num(itemAb.orig.aberturas[abIdx].pos, 0.5),
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          moveu: false
        };
      } else if (ptLuz || ptTug || ptRotulo) {
        var elPt = ptLuz || ptTug || ptRotulo;
        var salaPai = elPt.closest('.dem-sala');
        var origIdx = parseInt(elPt.getAttribute('data-orig-idx'), 10);
        var item = r.comodos[origIdx];
        if (!item || !item.orig || !salaPai) return;
        var w = parseFloat(salaPai.getAttribute('data-w')) || 136;
        var h = parseFloat(salaPai.getAttribute('data-h')) || 118;
        var salaX = parseFloat(salaPai.getAttribute('data-x')) || 0;
        var salaY = parseFloat(salaPai.getAttribute('data-y')) || 0;
        var largM = parseFloat(salaPai.getAttribute('data-lm')) || num(item.orig.largura, 3);
        var compM = parseFloat(salaPai.getAttribute('data-cm')) || num(item.orig.comprimento, 3);
        var px0 = parseFloat(elPt.getAttribute('data-px')) || (w / 2);
        var py0 = parseFloat(elPt.getAttribute('data-py')) || (h / 2);
        var rotWReal = ptRotulo ? (parseFloat(ptRotulo.getAttribute('data-rw')) || 60) : 0;
        var rotHReal = ptRotulo ? (parseFloat(ptRotulo.getAttribute('data-rh')) || 24) : 0;
        if (ptRotulo) {
          try {
            var txts = ptRotulo.querySelectorAll('text');
            var maxTw = 0, maxTh = 0;
            for (var ti = 0; ti < txts.length; ti++) {
              var bb = txts[ti].getBBox();
              if (bb) {
                maxTw = Math.max(maxTw, bb.x + bb.width);
                maxTh = Math.max(maxTh, bb.y + bb.height);
              }
            }
            if (maxTw > 0) rotWReal = Math.ceil(maxTw);
            if (maxTh > 0) rotHReal = Math.ceil(maxTh);
          } catch (_) {}
        }
        drag = {
          tipo: ptLuz ? 'luz' : (ptTug ? 'tug' : 'rotulo'),
          el: elPt,
          orig: item.orig,
          origIdx: origIdx,
          tugIdx: ptTug ? parseInt(ptTug.getAttribute('data-tug-idx'), 10) : -1,
          luzExtraIdx: (ptLuz && ptLuz.hasAttribute('data-luz-extra-idx')) ? parseInt(ptLuz.getAttribute('data-luz-extra-idx'), 10) : -1,
          w: w, h: h, salaX: salaX, salaY: salaY, largM: largM, compM: compM,
          triEl: ptTug ? elPt.querySelector('[data-tug-tri]') : null,
          txtEl: ptTug ? elPt.querySelector('[data-tug-txt]') : (ptLuz ? elPt.querySelector('[data-luz-txt]') : null),
          hlx: ptTug ? (parseFloat(elPt.getAttribute('data-hlx')) || 22) : 0,
          defPx: ptTug ? parseFloat(elPt.getAttribute('data-def-px')) : NaN,
          defPy: ptTug ? parseFloat(elPt.getAttribute('data-def-py')) : NaN,
          rad: ptLuz ? (parseFloat(elPt.getAttribute('data-rad')) || 16) : 0,
          defCy: ptLuz ? (parseFloat(elPt.getAttribute('data-def-cy')) || (h / 2)) : (h / 2),
          rw: rotWReal,
          rh: rotHReal,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: px0, y0: py0, nx: px0, ny: py0,
          moveu: false
        };
      } else if (intEl) {
        var iIdx = parseInt(intEl.getAttribute('data-int-idx'), 10);
        var listaI = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var itObj = listaI[iIdx];
        if (!itObj) return;
        var ix0 = parseFloat(intEl.getAttribute('data-x')) || 0;
        var iy0 = parseFloat(intEl.getAttribute('data-y')) || 0;
        var salasInt = [];
        var allS = svg.querySelectorAll('.dem-sala');
        for (var si = 0; si < allS.length; si++) {
          salasInt.push({
            origIdx: parseInt(allS[si].getAttribute('data-orig-idx'), 10),
            x: parseFloat(allS[si].getAttribute('data-x')) || 0,
            y: parseFloat(allS[si].getAttribute('data-y')) || 0,
            w: parseFloat(allS[si].getAttribute('data-w')) || 0,
            h: parseFloat(allS[si].getAttribute('data-h')) || 0,
            lm: parseFloat(allS[si].getAttribute('data-lm')) || 3,
            cm: parseFloat(allS[si].getAttribute('data-cm')) || 3
          });
        }
        drag = {
          tipo: 'int',
          el: intEl,
          intIdx: iIdx,
          orig: itObj,
          txtEl: intEl.querySelector('[data-int-txt]'),
          hlx: parseFloat(intEl.getAttribute('data-hlx')) || 22,
          salas: salasInt,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: ix0, y0: iy0, nx: ix0, ny: iy0,
          moveu: false
        };
        if (intEl.parentNode) intEl.parentNode.appendChild(intEl);
      } else if (tuePin) {
        var tIdx = parseInt(tuePin.getAttribute('data-tue-idx'), 10);
        var tItem = Array.isArray(r.tues) ? r.tues[tIdx] : null;
        if (!tItem || !tItem.orig) return;
        var tx0 = parseFloat(tuePin.getAttribute('data-x')) || 0;
        var ty0 = parseFloat(tuePin.getAttribute('data-y')) || 0;
        var salasTue = [];
        var allSt = svg.querySelectorAll('.dem-sala');
        for (var sti = 0; sti < allSt.length; sti++) {
          salasTue.push({
            origIdx: parseInt(allSt[sti].getAttribute('data-orig-idx'), 10),
            x: parseFloat(allSt[sti].getAttribute('data-x')) || 0,
            y: parseFloat(allSt[sti].getAttribute('data-y')) || 0,
            w: parseFloat(allSt[sti].getAttribute('data-w')) || 0,
            h: parseFloat(allSt[sti].getAttribute('data-h')) || 0,
            lm: parseFloat(allSt[sti].getAttribute('data-lm')) || 3,
            cm: parseFloat(allSt[sti].getAttribute('data-cm')) || 3
          });
        }
        drag = {
          tipo: 'tue',
          el: tuePin,
          tueIdx: tIdx,
          orig: tItem.orig,
          triEl: tuePin.querySelector('[data-tue-tri]'),
          txtEl: tuePin.querySelector('[data-tue-txt]'),
          hlx: parseFloat(tuePin.getAttribute('data-hlx')) || 16,
          salas: salasTue,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: tx0, y0: ty0, nx: tx0, ny: ty0,
          moveu: false
        };
        if (tuePin.parentNode) tuePin.parentNode.appendChild(tuePin);
      } else if (qdcEl) {
        var qx0 = parseFloat(qdcEl.getAttribute('data-x')) || 0;
        var qy0 = parseFloat(qdcEl.getAttribute('data-y')) || 0;
        var salasQ = [];
        var allSq = svg.querySelectorAll('.dem-sala');
        for (var sqi = 0; sqi < allSq.length; sqi++) {
          salasQ.push({
            x: parseFloat(allSq[sqi].getAttribute('data-x')) || 0,
            y: parseFloat(allSq[sqi].getAttribute('data-y')) || 0,
            w: parseFloat(allSq[sqi].getAttribute('data-w')) || 0,
            h: parseFloat(allSq[sqi].getAttribute('data-h')) || 0,
            lm: parseFloat(allSq[sqi].getAttribute('data-lm')) || 3,
            cm: parseFloat(allSq[sqi].getAttribute('data-cm')) || 3
          });
        }
        drag = {
          tipo: 'qdc',
          el: qdcEl,
          simbEl: qdcEl.querySelector('[data-qdc-simb]'),
          txtEl: qdcEl.querySelector('[data-qdc-txt]'),
          hlx: parseFloat(qdcEl.getAttribute('data-hlx')) || 22,
          salas: salasQ,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: qx0, y0: qy0, nx: qx0, ny: qy0,
          moveu: false
        };
        if (qdcEl.parentNode) qdcEl.parentNode.appendChild(qdcEl);
      } else if (legEl) {
        var lx0 = parseFloat(legEl.getAttribute('data-x')) || 0;
        var ly0 = parseFloat(legEl.getAttribute('data-y')) || 0;
        drag = {
          tipo: 'legenda',
          el: legEl,
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: lx0, y0: ly0, nx: lx0, ny: ly0,
          moveu: false
        };
        if (legEl.parentNode) legEl.parentNode.appendChild(legEl);
      } else if (sala) {
        var sIdx = parseInt(sala.getAttribute('data-orig-idx'), 10);
        var sItem = r.comodos[sIdx];
        if (!sItem || !sItem.orig) return;
        var sx0 = parseFloat(sala.getAttribute('data-x')) || 0;
        var sy0 = parseFloat(sala.getAttribute('data-y')) || 0;
        var abElsSala = [];
        var allAbS = svg.querySelectorAll('.dem-abertura[data-orig-idx="' + sIdx + '"]');
        for (var abiS = 0; abiS < allAbS.length; abiS++) {
          abElsSala.push({
            el: allAbS[abiS],
            ax0: parseFloat(allAbS[abiS].getAttribute('data-ax')) || 0,
            ay0: parseFloat(allAbS[abiS].getAttribute('data-ay')) || 0,
            ang: parseFloat(allAbS[abiS].getAttribute('data-ang')) || 0
          });
        }
        drag = {
          tipo: 'sala',
          el: sala,
          origIdx: sIdx,
          orig: sItem.orig,
          abEls: abElsSala,
          w: parseFloat(sala.getAttribute('data-w')) || 148,
          h: parseFloat(sala.getAttribute('data-h')) || 122,
          vizinhos: coletarVizinhos(sala),
          pointerId: ev.pointerId,
          startSvgX: pt.x, startSvgY: pt.y,
          x0: sx0, y0: sy0, nx: sx0, ny: sy0,
          moveu: false
        };
        if (sala.parentNode) sala.parentNode.appendChild(sala);
      }

      if (drag) {
        drag.startClientX = ev.clientX;
        drag.startClientY = ev.clientY;
        drag.jaSelecionado = (
          (drag.tipo === 'tug' && itemSel && itemSel.tipo === 'tug' && itemSel.origIdx === drag.origIdx && itemSel.tugIdx === drag.tugIdx) ||
          (drag.tipo === 'tue' && itemSel && itemSel.tipo === 'tue' && itemSel.idx === drag.tueIdx) ||
          (drag.tipo === 'int' && itemSel && itemSel.tipo === 'int' && itemSel.idx === drag.intIdx) ||
          (drag.tipo === 'luz' && itemSel && itemSel.tipo === 'luz' && itemSel.origIdx === drag.origIdx && itemSel.extraIdx === drag.luzExtraIdx) ||
          (drag.tipo === 'abertura' && itemSel && itemSel.tipo === 'abertura' && itemSel.origIdx === drag.origIdx && itemSel.abIdx === drag.abIdx) ||
          (drag.tipo === 'aux' && inspetorPlanta && inspetorPlanta.auxId === drag.auxId) ||
          (drag.tipo === 'qdc' && inspetorPlanta && inspetorPlanta.tipo === 'qdc') ||
          (drag.tipo === 'sala' && salaSelIdx === drag.origIdx) ||
          drag.tipo === 'resize' || drag.tipo === 'rotulo' || drag.tipo === 'legenda'
        );
        drag.el.style.cursor = 'grabbing';
        try { svg.setPointerCapture(ev.pointerId); } catch (_) {}
        ligarWindowDrag();
      }
    });

    function onTouchMoveDrag(ev) {
      if (drag && ev.cancelable) ev.preventDefault();
    }
    svg.addEventListener('touchmove', onTouchMoveDrag, { passive: false });

    function desligarWindowDrag() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointermove', onPointerMoveDrag);
        window.removeEventListener('pointerup', finalizarDrag);
        window.removeEventListener('pointercancel', finalizarDrag);
        window.removeEventListener('touchmove', onTouchMoveDrag);
      }
    }

    function ligarWindowDrag() {
      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onPointerMoveDrag);
        window.addEventListener('pointerup', finalizarDrag);
        window.addEventListener('pointercancel', finalizarDrag);
        window.addEventListener('touchmove', onTouchMoveDrag, { passive: false });
      }
      container.__plantaDragCleanup = desligarWindowDrag;
    }

    function onPointerMoveDrag(ev) {
      if (pinchGuard || Object.keys(activePointers).length >= 2) {
        cancelarDragAtual();
        return;
      }
      if (!drag || ev.pointerId !== drag.pointerId) return;
      if (ev.cancelable) ev.preventDefault();
      var pt = clientParaSvg(ev);
      var dx = pt.x - drag.startSvgX;
      var dy = pt.y - drag.startSvgY;
      if (!drag.moveu) {
        var tolPx = (ev.pointerType === 'touch') ? 10 : 4;
        var distTela = Math.hypot(ev.clientX - (drag.startClientX || 0), ev.clientY - (drag.startClientY || 0));
        if (distTela <= tolPx) return;
        // Parte 5B + 5H + v72: no celular, na planta inteira só arrasta o já selecionado; com zoom > 100%, arrastar sem selecionar faz pan da planta
        if (ehMobileViewport() && focoComodoIdx < 0 && !drag.jaSelecionado) {
          if (zoomPlanta > 1) {
            var scPan = container.querySelector('.dem-planta-scroll');
            if (scPan) {
              if (!drag.panning) {
                drag.panning = true;
                drag.panSL = scPan.scrollLeft;
                drag.panST = scPan.scrollTop;
                drag.panX0 = ev.clientX;
                drag.panY0 = ev.clientY;
              }
              scPan.scrollLeft = drag.panSL - (ev.clientX - drag.panX0);
              scPan.scrollTop = drag.panST - (ev.clientY - drag.panY0);
            }
          }
          return;
        }
        drag.moveu = true;
      }

      if (drag.tipo === 'resize') {
        var passoR = Math.max(2, escala * 0.1);
        var minPxR = Math.max(20, escala * 0.6);
        var nwR = drag.w0;
        var nhR = drag.h0;
        if (drag.handle === 'e' || drag.handle === 'se') {
          nwR = Math.max(minPxR, Math.round((drag.w0 + dx) / passoR) * passoR);
        }
        if (drag.handle === 's' || drag.handle === 'se') {
          nhR = Math.max(minPxR, Math.round((drag.h0 + dy) / passoR) * passoR);
        }
        drag.nw = nwR;
        drag.nh = nhR;
        if (drag.previewEl) {
          drag.previewEl.setAttribute('width', r1(nwR));
          drag.previewEl.setAttribute('height', r1(nhR));
          drag.previewEl.style.display = '';
        }
        if (drag.lblEl) {
          var lmR = +(Math.round((nwR / escala) * 10) / 10).toFixed(2);
          var cmR = +(Math.round((nhR / escala) * 10) / 10).toFixed(2);
          drag.lblEl.setAttribute('x', r1(drag.sx + nwR / 2));
          drag.lblEl.setAttribute('y', r1(Math.max(12, drag.sy - 8)));
          drag.lblEl.textContent = fmt(lmR, 2) + ' × ' + fmt(cmR, 2) + ' m';
          drag.lblEl.style.display = '';
        }
        return;
      }

      if (drag.tipo === 'abertura') {
        var curAx = drag.ax0 + dx;
        var curAy = drag.ay0 + dy;
        var lxA = curAx - drag.salaX;
        var lyA = curAy - drag.salaY;
        var dT = Math.abs(lyA), dB = Math.abs(lyA - drag.h), dE = Math.abs(lxA), dD = Math.abs(lxA - drag.w);
        var distsP = { topo: dT, base: dB, esq: dE, dir: dD };
        var minP = Math.min(dT, dB, dE, dD);
        var candPar = minP === dT ? 'topo' : (minP === dB ? 'base' : (minP === dE ? 'esq' : 'dir'));
        var novaPar = drag.parede;
        var distAtual = distsP[drag.parede];
        if (candPar !== drag.parede && (distAtual === undefined || minP < distAtual - 18)) {
          novaPar = candPar;
        }
        var horizA = (novaPar === 'topo' || novaPar === 'base');
        var wallLenA = horizA ? drag.w : drag.h;
        var passoA = Math.max(2, escala * 0.05);
        var rawCoord = horizA ? lxA : lyA;
        var coordSnap = Math.round(rawCoord / passoA) * passoA;
        var Lpx = Math.max(12, Math.min(num(drag.ab.larg, 0.8) * escala, Math.max(12, wallLenA - 8)));
        var centroA = clamp(coordSnap, Lpx / 2 + 4, Math.max(Lpx / 2 + 4, wallLenA - Lpx / 2 - 4));
        drag.parede = novaPar;
        drag.pos = +(centroA / Math.max(1, wallLenA)).toFixed(3);
        var gTmp = geomAbertura({ parede: novaPar, pos: drag.pos, larg: drag.ab.larg }, drag.w, drag.h, escala);
        drag.el.setAttribute('transform', 'translate(' + r1(drag.salaX + gTmp.cx) + ',' + r1(drag.salaY + gTmp.cy) + ') rotate(' + gTmp.ang + ')');
        return;
      }

      var nx, ny;
      if (drag.tipo === 'luz') {
        var mLuz = (drag.rad || 16) + 2;
        nx = clamp(drag.x0 + dx, mLuz, Math.max(mLuz, drag.w - mLuz));
        ny = clamp(drag.y0 + dy, mLuz, Math.max(mLuz, drag.h - mLuz));
        var cxSala = drag.w / 2;
        var cySala = isFinite(drag.defCy) ? drag.defCy : (drag.h / 2);
        var tolC = 6;
        var snapCx = Math.abs(nx - cxSala) <= tolC;
        var snapCy = Math.abs(ny - cySala) <= tolC;
        if (snapCx) nx = cxSala;
        if (snapCy) ny = cySala;
        var absCx = (drag.salaX || 0) + cxSala;
        var absCy = (drag.salaY || 0) + cySala;
        if (guiaCentroEl) {
          guiaCentroEl.setAttribute('transform', 'translate(' + r1(absCx) + ',' + r1(absCy) + ')');
          guiaCentroEl.style.display = '';
          if (guiaCentroPt) {
            guiaCentroPt.setAttribute('fill', (snapCx && snapCy) ? '#22c55e' : '#38bdf8');
            guiaCentroPt.setAttribute('r', (snapCx && snapCy) ? '4' : '3');
          }
        }
        if (guiaXEl) {
          if (snapCx) {
            guiaXEl.setAttribute('x1', r1(absCx)); guiaXEl.setAttribute('x2', r1(absCx));
            guiaXEl.setAttribute('y1', r1(drag.salaY || 0)); guiaXEl.setAttribute('y2', r1((drag.salaY || 0) + drag.h));
            guiaXEl.style.display = '';
          } else guiaXEl.style.display = 'none';
        }
        if (guiaYEl) {
          if (snapCy) {
            guiaYEl.setAttribute('y1', r1(absCy)); guiaYEl.setAttribute('y2', r1(absCy));
            guiaYEl.setAttribute('x1', r1(drag.salaX || 0)); guiaYEl.setAttribute('x2', r1((drag.salaX || 0) + drag.w));
            guiaYEl.style.display = '';
          } else guiaYEl.style.display = 'none';
        }
      } else if (drag.tipo === 'tug') {
        // Fase 4B: desliza pela parede do cômodo com encaixe 0,10 m e bloqueio sobre porta/janela
        var projT = projetarNaParedeComAberturas(drag.x0 + dx, drag.y0 + dy, drag.w, drag.h, drag.origIdx, 10);
        nx = projT.x;
        ny = projT.y;
        if (isFinite(drag.defPx) && isFinite(drag.defPy) && Math.hypot((drag.x0 + dx) - drag.defPx, (drag.y0 + dy) - drag.defPy) <= 6) {
          nx = drag.defPx;
          ny = drag.defPy;
          projT.colisaoAbertura = false;
        }
        drag.colisaoAbertura = projT.colisaoAbertura;
        drag.el.setAttribute('data-colisao-abertura', projT.colisaoAbertura ? '1' : '0');
        drag.el.style.opacity = projT.colisaoAbertura ? '0.55' : '';
        var oriT = orientacaoParede(nx / drag.w, ny / drag.h, drag.largM, drag.compM, drag.w, drag.h, drag.hlx || 20);
        if (drag.triEl) drag.triEl.setAttribute('transform', 'rotate(' + oriT.ang + ')');
        if (drag.txtEl) {
          drag.txtEl.setAttribute('x', r1(oriT.lx));
          drag.txtEl.setAttribute('y', r1(oriT.ly));
          drag.txtEl.setAttribute('text-anchor', oriT.anchor);
          if (projT.colisaoAbertura) drag.txtEl.setAttribute('fill', '#ef4444');
        }
      } else if (drag.tipo === 'int') {
        // Fase 4B: interruptor desliza pela parede interna do cômodo com encaixe 0,10 m e guarda de abertura
        var rawIx = Math.max(6, drag.x0 + dx);
        var rawIy = Math.max(6, drag.y0 + dy);
        nx = rawIx;
        ny = rawIy;
        drag.colisaoAbertura = false;
        if (Array.isArray(drag.salas)) {
          var slInt = null;
          for (var ki0 = 0; ki0 < drag.salas.length; ki0++) {
            var s0 = drag.salas[ki0];
            if (rawIx >= s0.x && rawIx <= s0.x + s0.w && rawIy >= s0.y && rawIy <= s0.y + s0.h) { slInt = s0; break; }
          }
          if (!slInt) {
            for (var ki = 0; ki < drag.salas.length; ki++) {
              var sl = drag.salas[ki];
              if (rawIx >= sl.x - 16 && rawIx <= sl.x + sl.w + 16 && rawIy >= sl.y - 16 && rawIy <= sl.y + sl.h + 16) { slInt = sl; break; }
            }
          }
          if (slInt) {
            var projI = projetarNaParedeComAberturas(rawIx - slInt.x, rawIy - slInt.y, slInt.w, slInt.h, slInt.origIdx, 8);
            nx = slInt.x + projI.x;
            ny = slInt.y + projI.y;
            drag.paredeAtual = projI.parede;
            drag.origIdxAtual = slInt.origIdx;
            drag.colisaoAbertura = projI.colisaoAbertura;
            drag.el.setAttribute('data-colisao-abertura', projI.colisaoAbertura ? '1' : '0');
            drag.el.style.opacity = projI.colisaoAbertura ? '0.55' : '';
          }
          if (drag.txtEl && slInt) {
            var oriInt = { lx: 8.5, ly: 3, anchor: 'start' };
            var oM = orientacaoParede((nx - slInt.x) / slInt.w, (ny - slInt.y) / slInt.h, slInt.lm, slInt.cm, slInt.w, slInt.h, drag.hlx || 14);
            if (oM.parede === 'base')      oriInt = { lx: 0,    ly: -8.5, anchor: 'middle' };
            else if (oM.parede === 'topo') oriInt = { lx: 0,    ly: 13.5, anchor: 'middle' };
            else if (oM.parede === 'esq')  oriInt = { lx: 8.5,  ly: 3,    anchor: 'start'  };
            else                           oriInt = { lx: -8.5, ly: 3,    anchor: 'end'    };
            drag.txtEl.setAttribute('x', r1(oriInt.lx));
            drag.txtEl.setAttribute('y', r1(oriInt.ly));
            drag.txtEl.setAttribute('text-anchor', oriInt.anchor);
          }
        }
      } else if (drag.tipo === 'aux') {
        var passoAux = Math.max(2, escala * 0.1);
        nx = Math.max(offX + 10, offX + Math.round((drag.x0 + dx - offX) / passoAux) * passoAux);
        ny = Math.max(pad + 10, pad + Math.round((drag.y0 + dy - pad) / passoAux) * passoAux);
      } else if (drag.tipo === 'rotulo') {
        var margR = 6;
        nx = clamp(drag.x0 + dx, margR, Math.max(margR, drag.w - drag.rw - margR));
        ny = clamp(drag.y0 + dy, margR, Math.max(margR, drag.h - drag.rh - margR));
      } else if (drag.tipo === 'legenda') {
        var passoL = Math.max(2, escala * 0.1);
        nx = Math.max(0, Math.round((drag.x0 + dx) / passoL) * passoL);
        ny = Math.max(0, Math.round((drag.y0 + dy) / passoL) * passoL);
      } else if (drag.tipo === 'qdc') {
        // Encaixe magnético na face interna da parede (sem atravessar a linha da parede nem invadir o vizinho)
        var sListQ = drag.salas || [];
        var ajQ = ajustarQdcFaceInterna(drag.x0 + dx, drag.y0 + dy, sListQ, escala, true);
        nx = ajQ.x;
        ny = ajQ.y;
        var vbQ = svg.viewBox && svg.viewBox.baseVal;
        var vbWQ = (vbQ && vbQ.width) ? vbQ.width : 800;
        var vbHQ = (vbQ && vbQ.height) ? vbQ.height : 600;
        if (guiaXEl) {
          if (ajQ.guiaX !== null) {
            guiaXEl.setAttribute('x1', r1(ajQ.guiaX)); guiaXEl.setAttribute('x2', r1(ajQ.guiaX));
            guiaXEl.setAttribute('y1', '0'); guiaXEl.setAttribute('y2', r1(vbHQ));
            guiaXEl.style.display = '';
          } else guiaXEl.style.display = 'none';
        }
        if (guiaYEl) {
          if (ajQ.guiaY !== null) {
            guiaYEl.setAttribute('y1', r1(ajQ.guiaY)); guiaYEl.setAttribute('y2', r1(ajQ.guiaY));
            guiaYEl.setAttribute('x1', '0'); guiaYEl.setAttribute('x2', r1(vbWQ));
            guiaYEl.style.display = '';
          } else guiaYEl.style.display = 'none';
        }
        var oriQD = orientacaoQdc(nx, ny, sListQ, drag.hlx || 22);
        if (drag.simbEl) drag.simbEl.setAttribute('transform', 'rotate(' + oriQD.ang + ')');
        var badgeQEl = drag.el.querySelector('[data-qdc-badge]');
        var hasteQEl = drag.el.querySelector('[data-qdc-haste]');
        if (badgeQEl) {
          var hlB = drag.hlx || 30;
          var bcx = oriQD.anchor === 'start' ? (oriQD.lx + hlB + 4) : (oriQD.anchor === 'end' ? (oriQD.lx - hlB - 4) : oriQD.lx);
          var bcy = oriQD.ly - 2;
          badgeQEl.setAttribute('transform', 'translate(' + r1(bcx) + ',' + r1(bcy) + ')');
          if (hasteQEl) hasteQEl.style.display = 'none';
        } else if (drag.txtEl) {
          drag.txtEl.setAttribute('x', r1(oriQD.lx));
          drag.txtEl.setAttribute('y', r1(oriQD.ly));
          drag.txtEl.setAttribute('text-anchor', oriQD.anchor);
        }
      } else if (drag.tipo === 'sala') {
        var sn = aplicarSnapMagnetico(drag.x0 + dx, drag.y0 + dy, drag.w, drag.h, drag.vizinhos || []);
        nx = sn.x;
        ny = sn.y;
        var vb = svg.viewBox && svg.viewBox.baseVal;
        var vbW = (vb && vb.width) ? vb.width : 800;
        var vbH = (vb && vb.height) ? vb.height : 600;
        if (guiaXEl) {
          if (sn.guiaX !== null) {
            guiaXEl.setAttribute('x1', r1(sn.guiaX)); guiaXEl.setAttribute('x2', r1(sn.guiaX));
            guiaXEl.setAttribute('y1', '0'); guiaXEl.setAttribute('y2', r1(vbH));
            guiaXEl.style.display = '';
          } else guiaXEl.style.display = 'none';
        }
        if (guiaYEl) {
          if (sn.guiaY !== null) {
            guiaYEl.setAttribute('y1', r1(sn.guiaY)); guiaYEl.setAttribute('y2', r1(sn.guiaY));
            guiaYEl.setAttribute('x1', '0'); guiaYEl.setAttribute('x2', r1(vbW));
            guiaYEl.style.display = '';
          } else guiaYEl.style.display = 'none';
        }
        // Fase 4A: sinaliza sobreposição em tempo real durante o arraste sem bloquear o movimento
        var temSobrepDrag = false;
        var vizD = drag.vizinhos || [];
        for (var viS = 0; viS < vizD.length; viS++) {
          var vz = vizD[viS];
          var oxD = Math.min(nx + drag.w, vz.x + vz.w) - Math.max(nx, vz.x);
          var oyD = Math.min(ny + drag.h, vz.y + vz.h) - Math.max(ny, vz.y);
          if (oxD > 2.5 && oyD > 2.5) { temSobrepDrag = true; break; }
        }
        drag.el.classList.toggle('sobreposta', temSobrepDrag);
        drag.el.setAttribute('data-sobreposto', temSobrepDrag ? '1' : '0');
        var rectSalaD = drag.el.querySelector('rect');
        if (rectSalaD) {
          rectSalaD.setAttribute('stroke', temSobrepDrag ? '#ef4444' : '#38bdf8');
        }
      } else if (drag.tipo === 'tue') {
        var rawTx = Math.max(6, drag.x0 + dx);
        var rawTy = Math.max(6, drag.y0 + dy);
        nx = rawTx;
        ny = rawTy;
        drag.colisaoAbertura = false;
        if (Array.isArray(drag.salas)) {
          var oriTu = { ang: 90, lx: 8.5, ly: 2.8, anchor: 'start' };
          for (var kt2 = 0; kt2 < drag.salas.length; kt2++) {
            var slt = drag.salas[kt2];
            if (rawTx >= slt.x - 12 && rawTx <= slt.x + slt.w + 12 && rawTy >= slt.y - 12 && rawTy <= slt.y + slt.h + 12) {
              var projTu = projetarNaParedeComAberturas(rawTx - slt.x, rawTy - slt.y, slt.w, slt.h, slt.origIdx, 10);
              nx = slt.x + projTu.x;
              ny = slt.y + projTu.y;
              drag.colisaoAbertura = projTu.colisaoAbertura;
              drag.el.setAttribute('data-colisao-abertura', projTu.colisaoAbertura ? '1' : '0');
              drag.el.style.opacity = projTu.colisaoAbertura ? '0.55' : '';
              oriTu = orientacaoParede((nx - slt.x) / slt.w, (ny - slt.y) / slt.h, slt.lm, slt.cm, slt.w, slt.h, drag.hlx || 16);
              break;
            }
          }
          if (drag.triEl) drag.triEl.setAttribute('transform', 'rotate(' + oriTu.ang + ')');
          if (drag.txtEl) {
            drag.txtEl.setAttribute('x', r1(oriTu.lx));
            drag.txtEl.setAttribute('y', r1(oriTu.ly));
            drag.txtEl.setAttribute('text-anchor', oriTu.anchor);
          }
        }
      } else {
        var passo = Math.max(2, escala * 0.1);
        nx = Math.max(4, Math.round((drag.x0 + dx) / passo) * passo);
        ny = Math.max(4, Math.round((drag.y0 + dy) / passo) * passo);
      }
      drag.nx = nx;
      drag.ny = ny;
      drag.el.setAttribute('transform', 'translate(' + r1(nx) + ',' + r1(ny) + ')');
      if (drag.tipo === 'sala' && Array.isArray(drag.abEls) && drag.abEls.length) {
        var ddxS = nx - drag.x0, ddyS = ny - drag.y0;
        for (var ks = 0; ks < drag.abEls.length; ks++) {
          var ae = drag.abEls[ks];
          ae.el.setAttribute('transform', 'translate(' + r1(ae.ax0 + ddxS) + ',' + r1(ae.ay0 + ddyS) + ') rotate(' + ae.ang + ')');
        }
      }
    }

    svg.addEventListener('pointermove', onPointerMoveDrag);

    function finalizarDrag(ev) {
      if (ev && ev.pointerType === 'touch') liberarPointer(ev.pointerId);
      if (pinchGuard) { cancelarDragAtual(); return; }
      if (!drag || (ev && ev.pointerId !== drag.pointerId)) return;
      var d = drag;
      drag = null;
      desligarWindowDrag();
      esconderGuias();
      d.el.style.cursor = (d.tipo === 'sala') ? 'grab' : 'move';
      try { svg.releasePointerCapture(d.pointerId); } catch (_) {}
      if (ev && ev.type === 'pointercancel' && !d.moveu) {
        return;
      }
      if (d.tipo === 'resize') {
        if (d.previewEl) d.previewEl.style.display = 'none';
        if (d.lblEl) d.lblEl.style.display = 'none';
        if (d.moveu && d.orig) {
          var novaLargR = Math.max(0.6, +(Math.round((d.nw / escala) * 10) / 10).toFixed(2));
          var novoCompR = Math.max(0.6, +(Math.round((d.nh / escala) * 10) / 10).toFixed(2));
          if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.atualizarComodo === 'function') {
            root.DemandaNBR5410.atualizarComodo(d.origIdx, { largura: novaLargR, comprimento: novoCompR });
          } else {
            d.orig.largura = novaLargR;
            d.orig.comprimento = novoCompR;
            salvarLayout(r);
            renderizarPlantaNoEl(container, r);
          }
        }
        return;
      }
      if (d.panning) return;
      if (!d.moveu) {
        inspetorExpandido = false;
        // Clique simples sem arrastar: troca a letra de comando do interruptor ou do ponto de luz
        if (d.tipo === 'int' && d.orig) {
          inspetorPlanta = construirInspetorInt(d.intIdx);
          var jaIntSel = !!(itemSel && itemSel.tipo === 'int' && itemSel.idx === d.intIdx);
          itemSel = { tipo: 'int', idx: d.intIdx };
          if (jaIntSel && !ehMobileViewport()) {
            var oldCmd = String(d.orig.cmd || 'a').trim();
            var newCmd = proximaLetraCmd(oldCmd, d.orig.tipo);
            d.orig.cmd = newCmd;
            intCmdSel = newCmd;
            salvarLayout(r);
          }
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'luz' && d.orig) {
          inspetorPlanta = construirInspetorCaixa(d.origIdx, d.luzExtraIdx);
          var jaLuzSel = !!(itemSel && itemSel.tipo === 'luz' && itemSel.origIdx === d.origIdx && itemSel.extraIdx === d.luzExtraIdx);
          itemSel = { tipo: 'luz', origIdx: d.origIdx, extraIdx: d.luzExtraIdx };
          if (jaLuzSel && !ehMobileViewport()) {
            var curCmdTap = (d.luzExtraIdx >= 0 && Array.isArray(d.orig.luzExtras) && d.orig.luzExtras[d.luzExtraIdx])
              ? (d.orig.luzExtras[d.luzExtraIdx].cmd || 'a')
              : (d.orig.luzCmd || String.fromCharCode(97 + (d.origIdx % 26)));
            aplicarLetraCaixaTeto(d.origIdx, d.luzExtraIdx, proximaLetraCmd(curCmdTap, 'simples'));
            inspetorPlanta = construirInspetorCaixa(d.origIdx, d.luzExtraIdx);
            salvarLayout(r);
          }
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'tug' && d.orig) {
          inspetorPlanta = construirInspetorTug(d.origIdx, d.tugIdx);
          var jaTugSel = !!(itemSel && itemSel.tipo === 'tug' && itemSel.origIdx === d.origIdx && itemSel.tugIdx === d.tugIdx);
          itemSel = { tipo: 'tug', origIdx: d.origIdx, tugIdx: d.tugIdx };
          if (jaTugSel) {
            if (!Array.isArray(d.orig.tugsPos)) d.orig.tugsPos = [];
            var tpC = d.orig.tugsPos[d.tugIdx];
            var curC = normAlturaTom(tpC && tpC.alt, alturaPadraoTug(String(d.orig.tipo || 'sala').toLowerCase()));
            if (!tpC || !isFinite(parseFloat(tpC.rx))) {
              tpC = { rx: +(d.x0 / d.w).toFixed(3), ry: +(d.y0 / d.h).toFixed(3) };
            }
            tpC.alt = ALTURAS_TOM[curC].prox;
            d.orig.tugsPos[d.tugIdx] = tpC;
            salvarLayout(r);
          }
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'tue' && d.orig) {
          inspetorPlanta = construirInspetorTue(d.tueIdx);
          var jaTueSel = !!(itemSel && itemSel.tipo === 'tue' && itemSel.idx === d.tueIdx);
          itemSel = { tipo: 'tue', idx: d.tueIdx };
          if (jaTueSel) {
            var curTuC = normAlturaTom(d.orig.alt, alturaPadraoTue(d.orig.nome));
            d.orig.alt = ALTURAS_TOM[curTuC].prox;
            salvarLayout(r);
          }
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'abertura' && d.ab) {
          var jaAbSel = !!(itemSel && itemSel.tipo === 'abertura' && itemSel.origIdx === d.origIdx && itemSel.abIdx === d.abIdx);
          itemSel = { tipo: 'abertura', origIdx: d.origIdx, abIdx: d.abIdx };
          inspetorPlanta = construirInspetorAbertura(d.origIdx, d.abIdx);
          if (jaAbSel) {
            if (d.ab.tipo === 'porta' || d.ab.tipo === 'portao') {
              ciclarAberturaPorta(d.ab);
            } else if (d.ab.tipo === 'sanfonada') {
              d.ab.sentido = parseInt(d.ab.sentido, 10) === -1 ? 1 : -1;
            } else {
              var largsJ = d.ab.tipo === 'vao' ? [0.8, 1.0, 1.2, 1.5, 2.0] : [0.6, 1.0, 1.2, 1.5];
              var curIdx = largsJ.indexOf(Number(d.ab.larg));
              var proxL = largsJ[(curIdx + 1) % largsJ.length];
              var horizJ = (d.ab.parede === 'topo' || d.ab.parede === 'base');
              var maxLM = Math.max(0.5, +((horizJ ? d.w : d.h) / escala - 0.15).toFixed(2));
              d.ab.larg = Math.min(proxL, maxLM);
            }
            inspetorPlanta = construirInspetorAbertura(d.origIdx, d.abIdx);
          }
          salvarLayout(r);
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'aux') {
          itemSel = null;
          inspetorPlanta = construirInspetorAux(d.auxId);
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'qdc') {
          itemSel = null;
          inspetorPlanta = construirInspetorQdc();
          renderizarPlantaNoEl(container, r);
        } else if (d.tipo === 'sala') {
          var locX = d.startSvgX - d.x0;
          var locY = d.startSvgY - d.y0;
          var dT = Math.abs(locY), dB = Math.abs(d.h - locY), dE = Math.abs(locX), dD = Math.abs(d.w - locX);
          var minW = Math.min(dT, dB, dE, dD);
          var parCl = (minW === dT) ? 'topo' : (minW === dB ? 'base' : (minW === dE ? 'esq' : 'dir'));
          // Fase 4B: se um interruptor está selecionado e o usuário toca na parede destino do mesmo cômodo, move o interruptor para lá
          if (itemSel && itemSel.tipo === 'int' && minW <= 26) {
            var listaIT = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
            var itSelT = listaIT[itemSel.idx];
            if (itSelT && (!isFinite(parseInt(itSelT.origIdx, 10)) || parseInt(itSelT.origIdx, 10) === d.origIdx)) {
              var projTap = projetarNaParedeComAberturas(locX, locY, d.w, d.h, d.origIdx, 8);
              if (projTap.colisaoAbertura) {
                notificarPlanta('⚠ Interruptor não pode ficar sobre porta ou janela.');
              } else {
                itSelT.origIdx = d.origIdx;
                itSelT.parede = projTap.parede;
                itSelT.x = Math.max(0, +((d.x0 + projTap.x - offX) / escala).toFixed(3));
                itSelT.y = Math.max(0, +((d.y0 + projTap.y - pad) / escala).toFixed(3));
                salvarLayout(r);
                renderizarPlantaNoEl(container, r);
                return;
              }
            }
          }
          // Fase 4A: tocar num cômodo seleciona-o (mostra alças de redimensionamento, girar e porta/janela)
          salaSelIdx = d.origIdx;
          itemSel = null;
          inspetorPlanta = null;
          if (minW <= 26) paredeTocada = parCl;
          renderizarPlantaNoEl(container, r);
        } else if (itemSel || salaSelIdx >= 0 || inspetorPlanta) {
          itemSel = null;
          salaSelIdx = -1;
          inspetorPlanta = null;
          renderizarPlantaNoEl(container, r);
        }
        return;
      }

      inspetorExpandido = false;
      if (d.tipo === 'abertura' && d.ab) {
        d.ab.parede = d.parede;
        d.ab.pos = d.pos;
        itemSel = { tipo: 'abertura', origIdx: d.origIdx, abIdx: d.abIdx };
        inspetorPlanta = construirInspetorAbertura(d.origIdx, d.abIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'luz') {
        if (d.luzExtraIdx >= 0 && Array.isArray(d.orig.luzExtras) && d.orig.luzExtras[d.luzExtraIdx]) {
          d.orig.luzExtras[d.luzExtraIdx].rx = +(d.nx / d.w).toFixed(4);
          d.orig.luzExtras[d.luzExtraIdx].ry = +(d.ny / d.h).toFixed(4);
          itemSel = { tipo: 'luz', origIdx: d.origIdx, extraIdx: d.luzExtraIdx };
        } else {
          d.orig.luzPos = { rx: +(d.nx / d.w).toFixed(4), ry: +(d.ny / d.h).toFixed(4) };
          itemSel = { tipo: 'luz', origIdx: d.origIdx, extraIdx: -1 };
        }
        d.el.setAttribute('data-px', r1(d.nx));
        d.el.setAttribute('data-py', r1(d.ny));
        inspetorPlanta = construirInspetorCaixa(d.origIdx, itemSel.extraIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'tug') {
        if (d.colisaoAbertura) {
          notificarPlanta('⚠ Tomada não pode ficar sobre porta ou janela — posição restaurada.');
          renderizarPlantaNoEl(container, r);
          return;
        }
        if (!Array.isArray(d.orig.tugsPos)) d.orig.tugsPos = [];
        var prevAlt = (d.orig.tugsPos[d.tugIdx] && ALTURAS_TOM[d.orig.tugsPos[d.tugIdx].alt]) ? d.orig.tugsPos[d.tugIdx].alt : null;
        var novoTugPos = { rx: +(d.nx / d.w).toFixed(4), ry: +(d.ny / d.h).toFixed(4) };
        if (prevAlt) novoTugPos.alt = prevAlt;
        d.orig.tugsPos[d.tugIdx] = novoTugPos;
        itemSel = { tipo: 'tug', origIdx: d.origIdx, tugIdx: d.tugIdx };
        inspetorPlanta = construirInspetorTug(d.origIdx, d.tugIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'rotulo') {
        d.orig.rotuloPos = { rx: +(d.nx / d.w).toFixed(3), ry: +(d.ny / d.h).toFixed(3) };
        d.el.setAttribute('data-px', r1(d.nx));
        d.el.setAttribute('data-py', r1(d.ny));
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'int') {
        if (d.colisaoAbertura) {
          notificarPlanta('⚠ Interruptor não pode ficar sobre porta ou janela — posição restaurada.');
          renderizarPlantaNoEl(container, r);
          return;
        }
        d.orig.x = Math.max(0, +((d.nx - offX) / escala).toFixed(3));
        d.orig.y = Math.max(0, +((d.ny - pad) / escala).toFixed(3));
        if (d.paredeAtual) d.orig.parede = d.paredeAtual;
        if (isFinite(d.origIdxAtual)) d.orig.origIdx = d.origIdxAtual;
        itemSel = { tipo: 'int', idx: d.intIdx };
        inspetorPlanta = construirInspetorInt(d.intIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'tue') {
        if (d.colisaoAbertura) {
          notificarPlanta('⚠ TUE não pode ficar sobre porta ou janela — posição restaurada.');
          renderizarPlantaNoEl(container, r);
          return;
        }
        d.orig.x = Math.max(0, +((d.nx - offX) / escala).toFixed(3));
        d.orig.y = Math.max(0, +((d.ny - pad) / escala).toFixed(3));
        itemSel = { tipo: 'tue', idx: d.tueIdx };
        inspetorPlanta = construirInspetorTue(d.tueIdx);
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'aux') {
        d.orig.x = Math.max(0, +((d.nx - offX) / escala).toFixed(3));
        d.orig.y = Math.max(0, +((d.ny - pad) / escala).toFixed(3));
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'qdc') {
        qdcPosMem = {
          x: Math.max(0, +((d.nx - offX) / escala).toFixed(2)),
          y: Math.max(0, +((d.ny - pad) / escala).toFixed(2))
        };
        r.qdcPos = { x: qdcPosMem.x, y: qdcPosMem.y };
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'legenda') {
        legendaPosMem = {
          x: Math.max(0, +((d.nx - offX) / escala).toFixed(2)),
          y: Math.max(0, +((d.ny - pad) / escala).toFixed(2))
        };
        r.legendaPos = { x: legendaPosMem.x, y: legendaPosMem.y };
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      } else if (d.tipo === 'sala') {
        d.orig.x = Math.max(0, +((d.nx - offX) / escala).toFixed(2));
        d.orig.y = Math.max(0, +((d.ny - pad) / escala).toFixed(2));
        salvarLayout(r);
        renderizarPlantaNoEl(container, r);
      }
    }

    svg.addEventListener('pointerup', finalizarDrag);
    svg.addEventListener('pointercancel', finalizarDrag);

    // Botão direito (somente mouse) em interruptor ou abertura remove o elemento; no touch (segurar o dedo) apenas bloqueia o menu nativo
    svg.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
      var ehTouch = (ev.pointerType === 'touch') ||
        (ev.pointerType === 'pen') ||
        (ultimoPointerType === 'touch') ||
        !!drag ||
        (ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents);
      if (ehTouch) return;
      removerElementoAlvo(ev.target);
    });
  }

  function renderizarPlantaNoEl(elPlanta, r) {
    var temComodos = r && Array.isArray(r.comodos) && r.comodos.some(function (c) {
      return c && c.orig && num(c.orig.largura, 0) > 0 && num(c.orig.comprimento, 0) > 0;
    });
    if (r && Array.isArray(r.comodos) && r.comodos.length) {
      abComodoSel = clamp(abComodoSel, 0, r.comodos.length - 1);
    } else {
      abComodoSel = 0;
    }
    var optsComodos = (r && Array.isArray(r.comodos)) ? r.comodos.map(function (c, idx) {
      var nm = (c && c.orig && c.orig.nome) ? c.orig.nome : ('Cômodo ' + (idx + 1));
      return '<option value="' + idx + '">' + esc(nm) + '</option>';
    }).join('') : '';

    // Linha 2 (contextual): aparece somente quando há uma porta, janela ou interruptor selecionado
    var barraSel = '';
    var btnFecharSel = '<button type="button" class="dem-btn" data-sel-fechar title="Fechar seleção" style="margin-left:auto;padding:3px 9px;font-size:11px;">✕</button>';
    if (itemSel && itemSel.tipo === 'abertura' && r && Array.isArray(r.comodos)) {
      var cmS = r.comodos[itemSel.origIdx];
      var abS = (cmS && cmS.orig && Array.isArray(cmS.orig.aberturas)) ? cmS.orig.aberturas[itemSel.abIdx] : null;
      if (abS) {
        var nmS = cmS.orig.nome || ('Cômodo ' + (itemSel.origIdx + 1));
        var horizSel = (abS.parede === 'topo' || abS.parede === 'base');
        var btnsMoverSel =
          '<button type="button" class="dem-btn" data-sel-mover="-1" style="padding:3px 9px;font-size:12px;">' + (horizSel ? '◀' : '▲') + '</button>' +
          '<button type="button" class="dem-btn" data-sel-mover="1" style="padding:3px 9px;font-size:12px;">' + (horizSel ? '▶' : '▼') + '</button>' +
          '<button type="button" class="dem-btn" data-sel-parede style="padding:3px 8px;font-size:11px;">🔁 Parede</button>';
        if (abS.tipo === 'porta') {
          var ldS = parseInt(abS.sentido, 10) === -1 ? 'Dir' : 'Esq';
          var grS = parseInt(abS.giro, 10) === -1 ? 'Fora' : 'Dentro';
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(250,204,21,0.1);border:1px solid rgba(250,204,21,0.35);color:#fde047;">' +
            '<span>🚪 <b>' + esc(nmS) + '</b> (' + esc(abS.parede) + ' • ' + ldS + '/' + grS + ')</span>' +
            btnsMoverSel +
            '<button type="button" class="dem-btn ouro" data-sel-girar style="padding:3px 8px;font-size:11px;">↻ Girar abertura</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
            btnFecharSel +
          '</div>';
        } else if (abS.tipo === 'portao') {
          var ldPt = parseInt(abS.sentido, 10) === -1 ? 'Esq' : 'Dir';
          var grPt = parseInt(abS.giro, 10) === -1 ? 'Fora' : 'Dentro';
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);color:#fcd34d;">' +
            '<span>🚧 <b>' + esc(nmS) + '</b> (Portão de correr ' + fmt(abS.larg, 2) + ' m + social 0,80 m • ' + esc(abS.parede) + ' • Corre ' + ldPt + ' / Social ' + grPt + ')</span>' +
            btnsMoverSel +
            '<button type="button" class="dem-btn ouro" data-sel-girar style="padding:3px 8px;font-size:11px;">↻ Girar lado/social</button>' +
            '<button type="button" class="dem-btn" data-sel-larg style="padding:3px 8px;font-size:11px;">↔ Largura</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
            btnFecharSel +
          '</div>';
        } else if (abS.tipo === 'sanfonada') {
          var ldSf = parseInt(abS.sentido, 10) === -1 ? 'Dir' : 'Esq';
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(250,204,21,0.1);border:1px solid rgba(250,204,21,0.35);color:#fde047;">' +
            '<span>🚪 <b>' + esc(nmS) + '</b> (Sanfonada • ' + esc(abS.parede) + ' • ' + fmt(abS.larg, 2) + ' m • Recolhe ' + ldSf + ')</span>' +
            btnsMoverSel +
            '<button type="button" class="dem-btn ouro" data-sel-girar style="padding:3px 8px;font-size:11px;">⇄ Inverter lado (' + ldSf + ')</button>' +
            '<button type="button" class="dem-btn" data-sel-larg style="padding:3px 8px;font-size:11px;">↔ Largura</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
            btnFecharSel +
          '</div>';
        } else if (abS.tipo === 'vao') {
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(148,163,184,0.14);border:1px solid rgba(148,163,184,0.42);color:#e2e8f0;">' +
            '<span>⬜ <b>' + esc(nmS) + '</b> (Vão livre • ' + esc(abS.parede) + ' • ' + fmt(abS.larg, 2) + ' m)</span>' +
            btnsMoverSel +
            '<button type="button" class="dem-btn" data-sel-larg style="padding:3px 8px;font-size:11px;">↔ Largura</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
            btnFecharSel +
          '</div>';
        } else {
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.35);color:#7dd3fc;">' +
            '<span>🪟 <b>' + esc(nmS) + '</b> (' + esc(abS.parede) + ' • ' + fmt(abS.larg, 2) + ' m)</span>' +
            btnsMoverSel +
            '<button type="button" class="dem-btn" data-sel-larg style="padding:3px 8px;font-size:11px;">↔ Largura</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
            btnFecharSel +
          '</div>';
        }
      } else {
        itemSel = null;
      }
    } else if (itemSel && itemSel.tipo === 'tug' && r && Array.isArray(r.comodos)) {
      var cmT = r.comodos[itemSel.origIdx];
      if (cmT && cmT.orig) {
        var tipoT = String(cmT.orig.tipo || 'sala').toLowerCase();
        var vaT = vaDaTug(tipoT, itemSel.tugIdx || 0);
        var mcT = mapearCircuitos(r);
        var circT = circuitoDoComodo(tipoT, mcT) || 'TUG';
        var nmT = cmT.orig.nome || ('Cômodo ' + (itemSel.origIdx + 1));
        var tpSel = (Array.isArray(cmT.orig.tugsPos) && cmT.orig.tugsPos[itemSel.tugIdx]) ? cmT.orig.tugsPos[itemSel.tugIdx] : null;
        var altTInfo = ALTURAS_TOM[normAlturaTom(tpSel && tpSel.alt, alturaPadraoTug(tipoT))];
        barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(14,165,233,0.12);border:1px solid rgba(14,165,233,0.38);color:#7dd3fc;">' +
          '<span>🔌 <b>' + esc(nmT) + '</b> • TUG ' + fmt(vaT, 0) + ' VA • <b>' + esc(circT) + '</b> • ' + altTInfo.nome + ' (' + altTInfo.m + ')</span>' +
          '<button type="button" class="dem-btn" data-sel-alt style="padding:3px 8px;font-size:11px;">↕ Altura (' + altTInfo.m + ')</button>' +
          '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Remover TUG</button>' +
          btnFecharSel +
        '</div>';
      } else {
        itemSel = null;
      }
    } else if (itemSel && itemSel.tipo === 'luz' && r && Array.isArray(r.comodos)) {
      var cmL = r.comodos[itemSel.origIdx];
      if (cmL && cmL.orig) {
        var ehExtraL = itemSel.extraIdx >= 0 && Array.isArray(cmL.orig.luzExtras) && cmL.orig.luzExtras[itemSel.extraIdx];
        var cmdL = ehExtraL ? (cmL.orig.luzExtras[itemSel.extraIdx].cmd || 'a') : (cmL.orig.luzCmd || String.fromCharCode(97 + (itemSel.origIdx % 26)));
        barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.42);color:#fde68a;">' +
          '<span>💡 <b>' + esc(cmL.orig.nome || ('Cômodo ' + (itemSel.origIdx + 1))) + '</b> • ' + (ehExtraL ? 'Lâmpada extra' : 'Ponto de luz NBR 5410') + ' • Cmd <b>' + esc(cmdL) + '</b></span>' +
          '<button type="button" class="dem-btn ouro" data-sel-luz-prox style="padding:3px 8px;font-size:11px;">↻ Letra</button>' +
          '<button type="button" class="dem-btn primario" data-sel-paralelo="1" style="padding:3px 8px;font-size:11px;" title="Adicionar segundo comando paralelo (Three-Way) para esta luz">+ 🔀 Paralelo (3W)</button>' +
          (ehExtraL ? '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' : '') +
          btnFecharSel +
        '</div>';
      } else {
        itemSel = null;
      }
    } else if (itemSel && itemSel.tipo === 'tue' && r && Array.isArray(r.tues)) {
      var tuS = r.tues[itemSel.idx];
      if (tuS && tuS.orig) {
        var mcTu = mapearCircuitos(r);
        var tagTu = (mcTu.tues[itemSel.idx] && mcTu.tues[itemSel.idx].tag) ? mcTu.tues[itemSel.idx].tag : ('TUE ' + (itemSel.idx + 1));
        var wTu = num(tuS.w, 0) * num(tuS.qtd, 1);
        var altTuInfo = ALTURAS_TOM[normAlturaTom(tuS.orig.alt, alturaPadraoTue(tuS.orig.nome))];
        barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(251,146,60,0.14);border:1px solid rgba(251,146,60,0.42);color:#fed7aa;">' +
          '<span>⚡ <b>TUE: ' + esc(tuS.orig.nome || 'Equipamento') + '</b> • ' +
          (wTu > 0 ? (fmt(wTu, 0) + ' W (' + fmt(tuS.va, 0) + ' VA)') : (fmt(tuS.va, 0) + ' VA')) +
          ' • <b>' + esc(tagTu) + '</b> • ' + altTuInfo.nome + ' (' + altTuInfo.m + ')</span>' +
          '<button type="button" class="dem-btn ouro" data-sel-alt style="padding:3px 8px;font-size:11px;">↕ Altura (' + altTuInfo.m + ')</button>' +
          btnFecharSel +
        '</div>';
      } else {
        itemSel = null;
      }
    } else if (itemSel && itemSel.tipo === 'int') {
      var listaIS = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
      var itS = listaIS[itemSel.idx];
      if (itS) {
        var infS = TIPOS_INT[itS.tipo] || TIPOS_INT.simples;
          barraSel = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:3px 8px;border-radius:6px;background:rgba(167,139,250,0.12);border:1px solid rgba(167,139,250,0.38);color:#ddd6fe;">' +
          '<span>○ <b>' + esc(infS.nome) + '</b> (' + esc(itS.circ || 'C1') + ')</span>' +
          '<input type="text" class="dem-in" data-sel-int-cmd value="' + esc(itS.cmd || 'a') + '" maxlength="10" title="Letra do comando" style="width:52px;padding:2px 6px;font-size:11px;">' +
          '<button type="button" class="dem-btn" data-sel-int-parede="1" style="padding:3px 8px;font-size:11px;">🔁 Parede</button>' +
          '<button type="button" class="dem-btn primario" data-sel-paralelo="1" style="padding:3px 8px;font-size:11px;" title="Adicionar segundo comando paralelo (Three-Way) para a mesma luz">+ 🔀 Paralelo (3W)</button>' +
          '<button type="button" class="dem-btn ouro" data-sel-int-prox style="padding:3px 8px;font-size:11px;">↻ Letra</button>' +
          '<button type="button" class="dem-btn perigo" data-sel-apagar style="padding:3px 8px;font-size:11px;">🗑 Apagar</button>' +
          btnFecharSel +
        '</div>';
      } else {
        itemSel = null;
      }
    }

    var svgPlanta = desenharPlanta(r);

    // Fase 4A: barra contextual do cômodo selecionado (girar, porta/janela com largura editável)
    var barraSalaHtml = '';
    if (salaSelIdx >= 0 && r && Array.isArray(r.comodos) && r.comodos[salaSelIdx] && r.comodos[salaSelIdx].orig) {
      var cmSelObj = r.comodos[salaSelIdx].orig;
      var nomeSalaSel = cmSelObj.nome || ('Cômodo ' + (salaSelIdx + 1));
      var lSel = num(cmSelObj.largura, 3);
      var cSel = num(cmSelObj.comprimento, 3);
      var temSobrepSala = svgPlanta.indexOf('data-orig-idx="' + salaSelIdx + '"') >= 0 &&
        svgPlanta.indexOf('sobreposta" data-orig-idx="' + salaSelIdx + '"') >= 0;
      barraSalaHtml =
        '<div class="dem-sala-barra" data-sala-barra="1">' +
          '<div class="dem-sala-barra-info">' +
            '<strong>▢ ' + esc(nomeSalaSel) + '</strong> ' +
            '<span>' + fmt(lSel, 2) + ' × ' + fmt(cSel, 2) + ' m (' + fmt(lSel * cSel, 2) + ' m²)</span>' +
            (temSobrepSala ? ' <span class="dem-sala-badge-sobrep">⚠ Sobreposto</span>' : '') +
          '</div>' +
          '<div class="dem-sala-barra-acoes">' +
            '<button type="button" class="dem-btn primario" data-sala-foco="1" title="Abrir este cômodo grande na tela para editar pontos e aberturas">🔍 Editar cômodo</button>' +
            '<button type="button" class="dem-btn ouro" data-sala-girar="1" title="Trocar largura e comprimento">↻ Girar</button>' +
            '<select class="dem-in" data-sala-ab-parede aria-label="Parede para abertura">' +
              '<option value="topo"' + (paredeTocada === 'topo' ? ' selected' : '') + '>Parede: Topo</option>' +
              '<option value="base"' + (paredeTocada === 'base' ? ' selected' : '') + '>Parede: Base</option>' +
              '<option value="esq"' + (paredeTocada === 'esq' ? ' selected' : '') + '>Parede: Esq</option>' +
              '<option value="dir"' + (paredeTocada === 'dir' ? ' selected' : '') + '>Parede: Dir</option>' +
            '</select>' +
            '<input type="text" inputmode="decimal" class="dem-in" data-sala-ab-larg value="0,80" aria-label="Largura da abertura em metros" title="Largura (m)" style="width:62px;">' +
            '<button type="button" class="dem-btn primario" data-sala-add-ab="porta">+ 🚪 Porta</button>' +
            '<button type="button" class="dem-btn" data-sala-add-ab="janela">+ 🪟 Janela</button>' +
            '<button type="button" class="dem-btn" data-sala-redistribuir="1" title="Voltar pontos deste cômodo ao posicionamento automático">↺ Redistribuir pontos</button>' +
            '<button type="button" class="dem-btn" data-sala-fechar="1" aria-label="Fechar seleção do cômodo">✕</button>' +
          '</div>' +
        '</div>';
    }

    // Fase 4A + 5C + 5F: cartão de inspeção com troca de tipo (interruptor, tomada, lâmpada) e ações rápidas
    if (!inspetorPlanta && itemSel) {
      if (itemSel.tipo === 'tue' && r && Array.isArray(r.tues) && r.tues[itemSel.idx]) {
        var tuRef = r.tues[itemSel.idx];
        var mcTuR = mapearCircuitos(r);
        var tagTuR = (mcTuR.tues[itemSel.idx] && mcTuR.tues[itemSel.idx].tag) ? mcTuR.tues[itemSel.idx].tag : ('TUE ' + (itemSel.idx + 1));
        inspetorPlanta = {
          titulo: '⚡ TUE — ' + ((tuRef.orig && tuRef.orig.nome) || 'Equipamento'),
          subtitulo: fmt(tuRef.va, 0) + ' VA • Circuito dedicado',
          circuitos: tagTuR,
          detalhe: 'Fios: Fase + Neutro + Terra (PE) • ' + tagTuR
        };
      } else if (itemSel.tipo === 'tug' && r && Array.isArray(r.comodos) && r.comodos[itemSel.origIdx]) {
        var cmRef = r.comodos[itemSel.origIdx];
        var tipoTR = String((cmRef.orig && cmRef.orig.tipo) || 'sala').toLowerCase();
        var mcTR = mapearCircuitos(r);
        var circTR = circuitoDoComodo(tipoTR, mcTR) || 'TUG';
        var vaTR = vaDaTug(tipoTR, itemSel.tugIdx || 0);
        inspetorPlanta = {
          titulo: '🔌 Tomada (TUG) — ' + ((cmRef.orig && cmRef.orig.nome) || ('Cômodo ' + (itemSel.origIdx + 1))),
          subtitulo: fmt(vaTR, 0) + ' VA • F + N + PE',
          circuitos: circTR,
          detalhe: 'Fios: Fase + Neutro + Terra (PE) • ' + circTR
        };
      } else if (itemSel.tipo === 'luz' && r && Array.isArray(r.comodos) && r.comodos[itemSel.origIdx]) {
        var cmLR = r.comodos[itemSel.origIdx];
        var nomeLR = (cmLR.orig && cmLR.orig.nome) ? cmLR.orig.nome : ('Cômodo ' + (itemSel.origIdx + 1));
        var caixaIdR = (itemSel.extraIdx >= 0) ? ('LUZ_' + itemSel.origIdx + '_EX_' + itemSel.extraIdx) : ('LUZ_' + itemSel.origIdx);
        var mcLR = mapearCircuitos(r);
        var vaLR = (cmLR.calc && isFinite(cmLR.calc.ilumVA)) ? cmLR.calc.ilumVA : 100;
        inspetorPlanta = {
          titulo: '💡 Caixa de Teto — ' + nomeLR,
          subtitulo: caixaIdR + ' • ' + fmt(vaLR, 0) + ' VA',
          circuitos: mcLR.ilum || 'C1',
          detalhe: 'Caixa octogonal • Iluminação do cômodo'
        };
      }
    }
    var inspetorHtml = '';
    if (inspetorPlanta) {
      var acoesInsp = '';
      if (inspetorPlanta.auxId) {
        acoesInsp = '<button type="button" class="dem-btn perigo" data-aux-del="' + esc(inspetorPlanta.auxId) + '">🗑 Remover caixa auxiliar</button>';
      } else if (itemSel && itemSel.tipo === 'abertura') {
        var tpAbCur = inspetorPlanta.abTipo || 'porta';
        var optsLargInsp = opcoesLargAberturaHtml(tpAbCur)
          .replace(/\s+selected\b/g, '')
          .replace('value="' + String(inspetorPlanta.abLarg) + '"', 'value="' + String(inspetorPlanta.abLarg) + '" selected');
        acoesInsp =
          '<div class="dem-insp-linha">' +
            '<select class="dem-in" data-insp-ab-tipo aria-label="Tipo da abertura" style="flex:1;">' +
              '<option value="porta"' + (tpAbCur === 'porta' ? ' selected' : '') + '>🚪 Porta</option>' +
              '<option value="sanfonada"' + (tpAbCur === 'sanfonada' ? ' selected' : '') + '>▤ Porta sanfonada</option>' +
              '<option value="vao"' + (tpAbCur === 'vao' ? ' selected' : '') + '>▭ Vão livre</option>' +
              '<option value="janela"' + (tpAbCur === 'janela' ? ' selected' : '') + '>🪟 Janela</option>' +
              '<option value="portao"' + (tpAbCur === 'portao' ? ' selected' : '') + '>🚧 Portão</option>' +
            '</select>' +
            '<select class="dem-in" data-insp-ab-larg aria-label="Largura da abertura" style="width:92px;">' + optsLargInsp + '</select>' +
          '</div>' +
          '<div class="dem-insp-linha">' +
            ((tpAbCur === 'porta' || tpAbCur === 'portao' || tpAbCur === 'sanfonada')
              ? '<button type="button" class="dem-btn ouro" data-sel-girar style="flex:1;">↻ Girar</button>'
              : '') +
            '<button type="button" class="dem-btn perigo" data-sel-apagar style="flex:1;">🗑 Remover</button>' +
          '</div>';
      } else if (itemSel && itemSel.tipo === 'int') {
        var listaII = (r && Array.isArray(r.interruptores)) ? r.interruptores : interruptoresMem;
        var itI = listaII && listaII[itemSel.idx];
        var tpI = itI ? (itI.tipo || 'simples') : 'simples';
        var cmdI = itI ? (itI.cmd || 'a') : 'a';
        var confSimp = (confirmarSimplesIntIdx === itemSel.idx);
        acoesInsp =
          '<div class="dem-insp-seg3">' +
            '<button type="button" class="dem-btn' + (tpI === 'simples' ? ' primario' : (confSimp ? ' perigo' : '')) + '" data-insp-int-tipo="simples">' + (confSimp ? 'Confirmar Simples?' : 'Simples') + '</button>' +
            '<button type="button" class="dem-btn' + (tpI === 'threeway' ? ' primario' : '') + '" data-insp-int-tipo="threeway">Paralelo</button>' +
            '<button type="button" class="dem-btn' + (tpI === 'fourway' ? ' primario' : '') + '" data-insp-int-tipo="fourway">Intermed.</button>' +
          '</div>' +
          (aguardandoParParalelo
            ? '<div class="dem-insp-alerta">📍 Toque na parede onde fica o 2º interruptor paralelo <button type="button" class="dem-btn" data-insp-par-cancel="1">Cancelar</button></div>'
            : '') +
          '<div class="dem-insp-linha">' +
            '<span class="dem-insp-lbl">Cmd (mude na caixa de teto):</span>' +
            '<input type="text" class="dem-in" data-insp-int-cmd value="' + esc(cmdI) + '" maxlength="4" aria-label="Letra de comando deste interruptor" style="width:50px;text-align:center;">' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar>🗑 Remover</button>' +
          '</div>';
      } else if (itemSel && (itemSel.tipo === 'tug' || itemSel.tipo === 'tue')) {
        var altCur = 'baixa';
        if (itemSel.tipo === 'tug' && r && r.comodos && r.comodos[itemSel.origIdx]) {
          var cmTI = r.comodos[itemSel.origIdx];
          var tpTI = Array.isArray(cmTI.orig.tugsPos) ? cmTI.orig.tugsPos[itemSel.tugIdx] : null;
          altCur = normAlturaTom(tpTI && tpTI.alt, alturaPadraoTug(String(cmTI.orig.tipo || 'sala').toLowerCase()));
        } else if (itemSel.tipo === 'tue' && r && r.tues && r.tues[itemSel.idx] && r.tues[itemSel.idx].orig) {
          altCur = normAlturaTom(r.tues[itemSel.idx].orig.alt, alturaPadraoTue(r.tues[itemSel.idx].orig.nome));
        }
        acoesInsp =
          '<div class="dem-insp-seg3">' +
            '<button type="button" class="dem-btn' + (altCur === 'baixa' ? ' primario' : '') + '" data-insp-tom-alt="baixa">Baixa 0,30</button>' +
            '<button type="button" class="dem-btn' + (altCur === 'media' ? ' primario' : '') + '" data-insp-tom-alt="media">Média 1,10</button>' +
            '<button type="button" class="dem-btn' + (altCur === 'alta' ? ' primario' : '') + '" data-insp-tom-alt="alta">Alta 2,20</button>' +
          '</div>' +
          '<div class="dem-insp-linha">' +
            '<button type="button" class="dem-btn' + (itemSel.tipo === 'tug' && !convertendoTugParaTue ? ' primario' : '') + '" data-insp-tom-tipo="tug">TUG</button>' +
            '<button type="button" class="dem-btn' + (itemSel.tipo === 'tue' || convertendoTugParaTue ? ' primario' : '') + '" data-insp-tom-tipo="tue">Específica</button>' +
            '<button type="button" class="dem-btn perigo" data-sel-apagar>🗑 Remover</button>' +
          '</div>' +
          (itemSel.tipo === 'tug' && convertendoTugParaTue
            ? '<div class="dem-insp-tue-form">' +
                '<input type="text" class="dem-in" data-insp-tue-nome placeholder="Nome (ex.: Micro-ondas)" value="Equipamento Específico" aria-label="Nome do equipamento">' +
                '<input type="text" inputmode="decimal" class="dem-in" data-insp-tue-w placeholder="Potência (W)" value="1500" aria-label="Potência em watts" style="width:96px;">' +
                '<button type="button" class="dem-btn verde" data-insp-tue-ok="1">✓ Aplicar</button>' +
                '<button type="button" class="dem-btn" data-insp-tue-cancel="1">Cancelar</button>' +
              '</div>'
            : '');
      } else if (itemSel && itemSel.tipo === 'luz' && r && r.comodos && r.comodos[itemSel.origIdx]) {
        var cmLI = r.comodos[itemSel.origIdx];
        var cmdLI = (itemSel.extraIdx >= 0 && Array.isArray(cmLI.orig.luzExtras) && cmLI.orig.luzExtras[itemSel.extraIdx])
          ? (cmLI.orig.luzExtras[itemSel.extraIdx].cmd || 'a')
          : (cmLI.orig.luzCmd || String.fromCharCode(97 + (itemSel.origIdx % 26)));
        var vaLI = (cmLI.calc && isFinite(cmLI.calc.ilumVA)) ? Math.round(cmLI.calc.ilumVA) : 100;
        acoesInsp =
          '<div class="dem-insp-linha">' +
            '<span class="dem-insp-lbl">Letra (Cmd):</span>' +
            '<input type="text" class="dem-in" data-insp-luz-cmd value="' + esc(cmdLI) + '" maxlength="4" aria-label="Letra de comando da caixa de teto" style="width:54px;text-align:center;">' +
            '<button type="button" class="dem-btn ouro" data-sel-luz-prox style="flex:1;">↻ Próxima letra</button>' +
          '</div>' +
          '<div class="dem-insp-linha">' +
            '<span class="dem-insp-lbl">Potência (VA):</span>' +
            '<input type="text" inputmode="numeric" class="dem-in" data-insp-luz-va value="' + vaLI + '" aria-label="Potência da lâmpada em VA" style="width:74px;text-align:center;">' +
            '<button type="button" class="dem-btn primario" data-insp-luz-va-ok="1" style="flex:1;">✓ Aplicar VA</button>' +
            (itemSel.extraIdx >= 0 ? '<button type="button" class="dem-btn perigo" data-sel-apagar>🗑</button>' : '') +
          '</div>';
      }
      var usarFaixaLeve = ehViewportCelular() && !inspetorExpandido;
      if (usarFaixaLeve) {
        if (aguardandoParParalelo) {
          inspetorHtml =
            '<div class="dem-planta-sel-faixa alerta" data-planta-sel-faixa="1" role="region" aria-label="Escolher segundo paralelo">' +
              '<span class="dem-sel-faixa-nome"><strong>📍 Toque na parede do 2º paralelo</strong></span>' +
              '<div class="dem-sel-faixa-acoes">' +
                '<button type="button" class="dem-btn" data-insp-par-cancel="1">Cancelar</button>' +
              '</div>' +
            '</div>';
        } else {
          inspetorHtml =
            '<div class="dem-planta-sel-faixa" data-planta-sel-faixa="1" role="region" aria-label="Elemento selecionado">' +
              '<span class="dem-sel-faixa-nome"><strong>' + esc(inspetorPlanta.titulo) + '</strong></span>' +
              '<div class="dem-sel-faixa-acoes">' +
                '<button type="button" class="dem-btn primario" data-insp-editar="1">✎ Editar</button>' +
                '<button type="button" class="dem-btn" data-insp-fechar="1" aria-label="Desmarcar elemento">✕</button>' +
              '</div>' +
            '</div>';
        }
      } else {
        var btnFecharSheetAttr = ehViewportCelular() ? 'data-insp-recolher="1" aria-label="Fechar opções"' : 'data-insp-fechar="1" aria-label="Fechar cartão de informação"';
        inspetorHtml =
          '<div class="dem-planta-inspetor" data-planta-inspetor="1" role="region" aria-label="Informações do elemento">' +
            '<div class="dem-planta-insp-head">' +
              '<strong>' + esc(inspetorPlanta.titulo) + '</strong>' +
              '<button type="button" class="dem-btn" ' + btnFecharSheetAttr + '>✕</button>' +
            '</div>' +
            '<div class="dem-planta-insp-sub">' + esc(inspetorPlanta.subtitulo) + ' • Circuito: <strong>' + esc(inspetorPlanta.circuitos) + '</strong></div>' +
            '<div class="dem-planta-insp-det">' + esc(inspetorPlanta.detalhe) + '</div>' +
            (acoesInsp ? '<div class="dem-planta-insp-acoes">' + acoesInsp + '</div>' : '') +
          '</div>';
      }
    }
    var metrosTxt = fmt(ultimoResumoConduites.metrosTotais || 0, 2) + ' m';
    var bitolasTip = (ultimoResumoConduites.porBitola && ultimoResumoConduites.porBitola.length)
      ? (' • NBR 5410 (≤40%): ' + ultimoResumoConduites.porBitola.map(function (b) { return 'DN ' + b.bitola + ' mm (' + b.pol + '): ' + fmt(b.metros, 2) + ' m'; }).join(' | '))
      : '';
    var rateioTipLista = (ultimoRoteamento && ultimoRoteamento.quantitativo && ultimoRoteamento.quantitativo.eletrodutos && ultimoRoteamento.quantitativo.eletrodutos.metrosRateioPorCircuito)
      || ultimoResumoConduites.porCircuito || [];
    var tipMetros = 'Eletrodutos na planta (escala 1:50 • soma oficial dos trechos)' + bitolasTip +
      (rateioTipLista.length
        ? (' • Rateio por circuito (material): ' + rateioTipLista.map(function (c) { return c.tag + ': ' + fmt(c.metros, 2) + ' m'; }).join(' | '))
        : '');

    var temBackup = temBackupPlanta(r);
    var painelInserirHtml =
      '<div class="dem-planta-inserir-panel"' + (inserirPlantaAberto ? '' : ' hidden') + '>' +
        '<div class="dem-planta-inserir-head">' +
          '<strong>Inserir na planta</strong>' +
          '<button type="button" class="dem-btn" data-planta-inserir-fechar="1" aria-label="Fechar painel inserir">✕</button>' +
        '</div>' +
        '<div class="dem-planta-subgrupo">' +
          '<select class="dem-in" data-pt-comodo aria-label="Cômodo para adicionar ponto" style="width:auto;padding:3px 6px;font-size:11px;">' + optsComodos + '</select>' +
          '<button type="button" class="dem-btn primario" data-pt-add-tug style="padding:3px 8px;font-size:11px;" title="Acrescenta uma tomada (TUG) neste cômodo e recalcula os Módulos 4–7">+ 🔌 Tomada</button>' +
          '<button type="button" class="dem-btn ouro" data-pt-add-luz style="padding:3px 8px;font-size:11px;" title="Acrescenta um ponto de luz extra neste cômodo">+ 💡 Lâmpada</button>' +
        '</div>' +
        '<div class="dem-planta-subgrupo">' +
          '<select class="dem-in" data-int-tipo aria-label="Tipo de interruptor" style="width:auto;padding:3px 6px;font-size:11px;">' +
            '<option value="simples">○ Simples (S)</option>' +
            '<option value="duplo">⊘ Duplo (2S)</option>' +
            '<option value="triplo">⊗ Triplo (3S)</option>' +
            '<option value="threeway">● 3-Way (3W)</option>' +
            '<option value="fourway">◐ 4-Way (4W)</option>' +
          '</select>' +
          '<input type="text" class="dem-in" data-int-cmd value="' + esc(intCmdSel) + '" maxlength="10" placeholder="a" title="Letra do comando" aria-label="Letra do comando" style="width:46px;padding:3px 6px;font-size:11px;">' +
          '<button type="button" class="dem-btn ouro" data-int-add style="padding:3px 8px;font-size:11px;">+ Interruptor</button>' +
        '</div>' +
        '<div class="dem-planta-subgrupo">' +
          '<select class="dem-in" data-ab-comodo aria-label="Cômodo da abertura" style="width:auto;padding:3px 6px;font-size:11px;">' + optsComodos + '</select>' +
          '<select class="dem-in" data-ab-tipo aria-label="Tipo de abertura" style="width:auto;padding:3px 6px;font-size:11px;">' +
            '<option value="porta">Porta</option>' +
            '<option value="portao">Portão de correr (2,50m + social 0,80m)</option>' +
            '<option value="sanfonada">Porta sanfonada</option>' +
            '<option value="janela">Janela</option>' +
            '<option value="vao">Vão livre</option>' +
          '</select>' +
          '<select class="dem-in" data-ab-parede aria-label="Parede da abertura" style="width:auto;padding:3px 6px;font-size:11px;">' +
            '<option value="topo">Topo</option>' +
            '<option value="base">Base</option>' +
            '<option value="esq">Esq</option>' +
            '<option value="dir">Dir</option>' +
          '</select>' +
          '<select class="dem-in" data-ab-larg aria-label="Largura da abertura" style="width:auto;padding:3px 6px;font-size:11px;">' +
            opcoesLargAberturaHtml(abTipoSel) +
          '</select>' +
          '<select class="dem-in" data-ab-lado title="Lado de recolhimento da porta sanfonada" aria-label="Lado de recolhimento" style="width:auto;padding:3px 6px;font-size:11px;' + (abTipoSel === 'sanfonada' ? '' : 'display:none;') + '">' +
            '<option value="1">Recolhe: Esq</option>' +
            '<option value="-1">Recolhe: Dir</option>' +
          '</select>' +
          '<button type="button" class="dem-btn" data-ab-add style="padding:3px 8px;font-size:11px;">+ Abertura</button>' +
        '</div>' +
      '</div>';

    var barra = temComodos
      ? '<div class="no-print dem-planta-toolbar">' +
          '<div class="dem-planta-grupos">' +
            '<div class="dem-planta-grupo dem-planta-modo-bar" role="group" aria-label="Modo de edição">' +
              '<button type="button" class="dem-btn' + (modoEdicaoPlanta === 'pontos' ? ' ouro' : '') + '" data-planta-modo="pontos" aria-pressed="' + (modoEdicaoPlanta === 'pontos' ? 'true' : 'false') + '">🔌 Pontos</button>' +
              '<button type="button" class="dem-btn' + (modoEdicaoPlanta === 'comodos' ? ' ouro' : '') + '" data-planta-modo="comodos" aria-pressed="' + (modoEdicaoPlanta === 'comodos' ? 'true' : 'false') + '">▢ Cômodos</button>' +
              '<button type="button" class="dem-btn' + (modoEdicaoPlanta === 'aberturas' ? ' ouro' : '') + '" data-planta-modo="aberturas" aria-pressed="' + (modoEdicaoPlanta === 'aberturas' ? 'true' : 'false') + '">🚪 Aberturas</button>' +
            '</div>' +
            '<div class="dem-planta-grupo dem-planta-grupo-ver" role="group" aria-label="Camadas visíveis">' +
              '<span class="dem-planta-grupo-lbl">Ver</span>' +
              '<div class="dem-planta-seg" role="group" aria-label="Filtro de visão da planta">' +
                '<button type="button" id="dem-visao-iluminacao" class="dem-btn' + (visaoPlanta === 'iluminacao' ? ' ouro' : '') + '" data-planta-visao="iluminacao" aria-pressed="' + (visaoPlanta === 'iluminacao' ? 'true' : 'false') + '" title="Destacar iluminação (pontos de luz e interruptores)">💡 Iluminação</button>' +
                '<button type="button" id="dem-visao-tomadas" class="dem-btn' + (visaoPlanta === 'tomadas' ? ' ouro' : '') + '" data-planta-visao="tomadas" aria-pressed="' + (visaoPlanta === 'tomadas' ? 'true' : 'false') + '" title="Destacar tomadas (TUGs e TUEs)">🔌 Tomadas</button>' +
                '<button type="button" id="dem-visao-eletrodutos" class="dem-btn' + (visaoPlanta === 'eletrodutos' ? ' ouro' : '') + '" data-planta-visao="eletrodutos" aria-pressed="' + (visaoPlanta === 'eletrodutos' ? 'true' : 'false') + '" title="Destacar eletrodutos e fios">〰 Eletrodutos</button>' +
                '<button type="button" id="dem-visao-tudo" class="dem-btn' + (visaoPlanta === 'tudo' ? ' ouro' : '') + '" data-planta-visao="tudo" aria-pressed="' + (visaoPlanta === 'tudo' ? 'true' : 'false') + '" title="Mostrar todas as camadas juntas">👁 Tudo</button>' +
              '</div>' +
              '<div class="dem-planta-seg">' +
                '<button type="button" class="dem-btn' + (mostrarConduites ? ' ouro' : '') + '" data-planta-conduites title="Mostrar ou ocultar conduítes automáticos">' + (mostrarConduites ? '〰 Conduítes: ON' : '〰 Conduítes: OFF') + '</button>' +
                '<button type="button" class="dem-btn' + (mostrarFios ? ' ouro' : '') + '" data-planta-fios title="Mostrar ou ocultar símbolos e legendas de condutores (fase, neutro, retorno e terra)">' + (mostrarFios ? '⚡ Fios (FNT): ON' : '⚡ Fios (FNT): OFF') + '</button>' +
                '<button type="button" class="dem-btn' + (mostrarNomes ? ' ouro' : '') + '" data-planta-nomes title="Mostrar ou ocultar nomes e medidas dos cômodos">' + (mostrarNomes ? '🏷 Nomes: ON' : '🏷 Nomes: OFF') + '</button>' +
              '</div>' +
              (ultimoResumoConduites.metrosTotais > 0
                ? '<span class="dem-planta-metros" data-conduites-metros title="' + esc(tipMetros) + '">📏 ~' + esc(metrosTxt) + '</span>'
                : '') +
            '</div>' +
            '<div class="dem-planta-grupo dem-planta-grupo-zoom" role="group" aria-label="Zoom da planta">' +
              '<span class="dem-planta-grupo-lbl">Zoom</span>' +
              '<div class="dem-planta-seg">' +
                '<button type="button" class="dem-btn" data-planta-zoom="-" title="Diminuir zoom da planta">🔍−</button>' +
                '<button type="button" class="dem-btn' + (zoomPlanta > 1 ? ' ouro' : '') + '" data-planta-zoom="reset" title="Voltar zoom para 100%" style="min-width:44px;">' + Math.round(zoomPlanta * 100) + '%</button>' +
                '<button type="button" class="dem-btn" data-planta-zoom="+" title="Aumentar zoom da planta para enxergar e selecionar melhor">🔍+</button>' +
              '</div>' +
            '</div>' +
            '<div class="dem-planta-grupo dem-planta-grupo-editar" role="group" aria-label="Editar planta">' +
              '<span class="dem-planta-grupo-lbl">Editar</span>' +
              '<div class="dem-planta-seg">' +
                '<button type="button" class="dem-btn' + (inserirPlantaAberto ? ' primario' : '') + '" data-planta-inserir-toggle aria-expanded="' + (inserirPlantaAberto ? 'true' : 'false') + '" title="Inserir interruptores, portas ou janelas na planta">➕ Inserir</button>' +
                (ultimaValidacao
                  ? '<button type="button" class="dem-btn' + (ultimaValidacao.prontoParaPrancha ? ' verde' : ' perigo') + '" data-planta-conferir="1" aria-expanded="' + (conferenciaAberta ? 'true' : 'false') + '" title="Abrir lista de conferência de obra (erros e avisos)">' +
                    (ultimaValidacao.prontoParaPrancha
                      ? ('✓ Conferir<span class="dem-lbl-desk"> projeto</span> (' + (ultimaValidacao.resumo.avisos ? (ultimaValidacao.resumo.avisos + ' av.') : 'OK') + ')')
                      : ('⛔ Conferir<span class="dem-lbl-desk"> projeto</span> (' + ultimaValidacao.resumo.erros + ' erro' + (ultimaValidacao.resumo.erros > 1 ? 's' : '') + ')')) +
                    '</button>' +
                    '<button type="button" class="dem-btn' + (ultimaValidacao.prontoParaPrancha ? ' primario' : '') + '" data-planta-prancha="1" data-prancha-bloqueada="' + (ultimaValidacao.prontoParaPrancha ? '0' : '1') + '" title="' + (ultimaValidacao.prontoParaPrancha ? 'Gerar Prancha A4 paisagem e Lista de Material' : 'Bloqueada: corrija os erros na conferência antes de gerar a prancha') + '">' +
                    (ultimaValidacao.prontoParaPrancha
                      ? '📐 Prancha<span class="dem-lbl-desk"> &amp; Lista</span>'
                      : ('🔒 Prancha (' + ultimaValidacao.resumo.erros + ' erro' + (ultimaValidacao.resumo.erros > 1 ? 's' : '') + ')')) +
                    '</button>'
                  : '') +
                (zoomPlanta > 1
                  ? '<button type="button" class="dem-btn' + (modoNavegarPlanta ? ' primario' : ' verde') + '" data-planta-pan title="Alternar entre arrastar peças e rolar a planta ampliada">' + (modoNavegarPlanta ? '🧭 Rolar Tela' : '✋ Mover Peças') + '</button>'
                  : '') +
                (temBackup
                  ? '<button type="button" class="dem-btn verde" data-planta-restaurar-backup title="Restaurar o último snapshot salvo antes do reset">↩ Restaurar</button>'
                  : '') +
                '<button type="button" class="dem-btn' + (resetConfirmPendente ? ' perigo' : '') + '" data-planta-reset title="' + (resetConfirmPendente ? 'Clique novamente em até 4s para confirmar o reset (um snapshot será salvo antes de limpar)' : 'Voltar ao layout padrão (pede confirmação e salva backup)') + '" aria-label="' + (resetConfirmPendente ? 'Confirmar reset da planta baixa' : 'Resetar layout da planta baixa') + '">' + (resetConfirmPendente ? 'Confirmar Reset?' : '↺<span class="dem-lbl-desk"> Resetar</span>') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          painelInserirHtml +
          (conferenciaAberta && ultimaValidacao
            ? (function () {
                var rV = ultimaValidacao.resumo;
                var errosV = ultimaValidacao.itens.filter(function (x) { return x.severidade === 'erro'; });
                var avisosV = ultimaValidacao.itens.filter(function (x) { return x.severidade === 'aviso'; });
                var renderItemV = function (it) {
                  var gIdx = ultimaValidacao.itens.indexOf(it);
                  return '<div class="dem-val-item ' + it.severidade + '" data-val-idx="' + gIdx + '" role="button" tabindex="0">' +
                    '<div class="dem-val-item-head">' +
                      '<span class="dem-val-badge ' + it.severidade + '">' + (it.severidade === 'erro' ? 'ERRO' : 'AVISO') + '</span>' +
                      '<strong>' + esc(it.titulo) + '</strong>' +
                    '</div>' +
                    '<div class="dem-val-item-msg">' + esc(it.mensagem) + '</div>' +
                    (it.acao && it.acao.tipo === 'inserir_auxiliar'
                      ? '<div class="dem-val-item-acao"><button type="button" class="dem-btn primario" data-aux-add="' + esc(it.acao.alvoId) + '">' + esc(it.acao.rotulo) + '</button></div>'
                      : '') +
                  '</div>';
                };
                var renderListaAgrupada = function (lista, sev) {
                  var grupos = [];
                  var mapaGrp = Object.create(null);
                  lista.forEach(function (it) {
                    var chave = String(it.codigo || it.titulo || 'OUTRO');
                    if (!mapaGrp[chave]) {
                      mapaGrp[chave] = { codigo: chave, itens: [] };
                      grupos.push(mapaGrp[chave]);
                    }
                    mapaGrp[chave].itens.push(it);
                  });
                  var tituloGrupoObra = function (cod, qtd, prim) {
                    if (cod === 'AVS_CAIXA_PAREDE_4X4') return qtd + ' caixas de parede carregadas — prefira caixa 4×4 nesses pontos';
                    if (cod === 'AVS_OCUPACAO_ELETRODUTO') return qtd + ' trechos de eletroduto acima de 40% de ocupação';
                    if (cod === 'AVS_COMODO_SEM_PORTA') return qtd + ' cômodos sem porta definida — confira os interruptores';
                    if (cod === 'AVS_TUG_ABAIXO_MINIMO') return qtd + ' cômodos com tomadas abaixo do mínimo NBR 5410';
                    if (cod === 'AVS_CIRCUITO_TUG_MUITOS_PONTOS') return qtd + ' circuitos de tomadas com muitos pontos';
                    if (cod === 'AVS_AUX_MOTIVO') return qtd + ' caixas auxiliares mantidas por limite de 8 portas';
                    if (cod === 'AVS_AUX_DESNECESSARIA') return qtd + ' caixas auxiliares dispensadas (há portas livres)';
                    var baseTit = String((prim && prim.titulo) || 'Avisos semelhantes').replace(/\s*[—(].*$/, '').trim();
                    return qtd + ' × ' + baseTit;
                  };
                  return grupos.map(function (g) {
                    if (g.itens.length === 1) return renderItemV(g.itens[0]);
                    var titG = tituloGrupoObra(g.codigo, g.itens.length, g.itens[0]);
                    var itensHtml = g.itens.map(function (itG) {
                      var gIdx = ultimaValidacao.itens.indexOf(itG);
                      var rotCurto = (itG.local && itG.local.pontoNome)
                        ? (itG.local.pontoNome + (itG.local.qtdFios ? (' — ' + itG.local.qtdFios + ' fios') : ''))
                        : itG.titulo;
                      return '<div class="dem-val-grupo-item" data-val-idx="' + gIdx + '" role="button" tabindex="0">' +
                        '<strong>• ' + esc(rotCurto) + '</strong>' +
                        (itG.local && itG.local.pontoNome ? '' : ('<span>' + esc(itG.mensagem) + '</span>')) +
                      '</div>';
                    }).join('');
                    return '<details class="dem-val-grupo ' + sev + '" data-val-grupo="' + esc(g.codigo) + '">' +
                      '<summary class="dem-val-grupo-head">' +
                        '<span class="dem-val-badge ' + sev + '">' + (sev === 'erro' ? 'ERRO' : 'AVISO') + '</span>' +
                        '<strong>' + esc(titG) + '</strong>' +
                        '<span class="dem-val-grupo-toggle">Ver lista ▾</span>' +
                      '</summary>' +
                      '<div class="dem-val-grupo-lista">' + itensHtml + '</div>' +
                    '</details>';
                  }).join('');
                };
                return '<div class="dem-val-painel" data-planta-conferencia="1" role="region" aria-label="Conferência de obra do projeto">' +
                  '<div class="dem-val-selo ' + (ultimaValidacao.prontoParaPrancha ? 'pronto' : 'bloqueado') + '" data-val-selo="' + (ultimaValidacao.prontoParaPrancha ? 'pronto' : 'bloqueado') + '">' +
                    '<strong>' + (ultimaValidacao.prontoParaPrancha ? '✓ Pronto para prancha' : ('⛔ ' + rV.erros + ' erro' + (rV.erros > 1 ? 's impedem' : ' impede') + ' a prancha')) + '</strong>' +
                    '<span>' + rV.circuitos + ' circuitos • ' + rV.pontos + ' pontos • ' + fmt(rV.metrosEletroduto, 2) + ' m de eletroduto</span>' +
                    (ultimaValidacao.prontoParaPrancha ? '<button type="button" class="dem-btn primario" data-planta-prancha="1" style="margin-left:auto;">📐 Gerar Prancha &amp; Lista</button>' : '') +
                  '</div>' +
                  (errosV.length ? ('<div class="dem-val-sec-tit erro">Erros (impedem a prancha)</div>' + errosV.map(renderItemV).join('')) : '') +
                  (avisosV.length ? ('<div class="dem-val-sec-tit aviso">Avisos (decisão do eletricista)</div>' + renderListaAgrupada(avisosV, 'aviso')) : '') +
                  (!errosV.length && !avisosV.length ? '<div class="dem-val-vazio">Nenhuma pendência encontrada. Projeto conferido!</div>' : '') +
                '</div>';
              })()
            : '') +
          barraSalaHtml +
          barraSel +
          inspetorHtml +
          (ultimoRoteamento && Array.isArray(ultimoRoteamento.alertas) && ultimoRoteamento.alertas.length
            ? '<div data-planta-alertas style="margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.55);color:#fecaca;font-size:11.5px;line-height:1.4;display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
              '<span><strong>⚠️ Alerta de Roteamento:</strong> ' +
              ultimoRoteamento.alertas.map(function (al) { return esc(al.detalhe); }).join(' • ') + '</span>' +
              ultimoRoteamento.alertas.filter(function (al) { return al && String(al.tipo || '').toUpperCase().indexOf('ESTOURADA') >= 0 && al.onde; }).map(function (al) {
                return '<button type="button" class="dem-btn primario" data-aux-add="' + esc(al.onde) + '">+ ⬡ Inserir caixa auxiliar (' + esc(al.comodo || 'cômodo') + ')</button>';
              }).join('') +
              '</div>'
            : '') +
        '</div>'
      : '';
    var blocoNotas = (temComodos && ultimasNotasPlantaHtml)
      ? '<div class="dem-notas-acc' + (notasPlantaAbertas ? ' aberto' : '') + '" id="dem-notas-acc">' +
          '<button type="button" class="dem-notas-btn" id="dem-notas-toggle" aria-expanded="' + (notasPlantaAbertas ? 'true' : 'false') + '" aria-controls="dem-notas-corpo">' +
            '<span>ⓘ Alturas e eletrodutos — tocar para ver</span>' +
            '<span class="dem-notas-seta" aria-hidden="true">▾</span>' +
          '</button>' +
          '<div class="dem-notas-corpo" id="dem-notas-corpo">' +
            '<div class="dem-notas-inner">' + ultimasNotasPlantaHtml + '</div>' +
          '</div>' +
        '</div>'
      : '';
    var prevScrollEl = elPlanta.querySelector('.dem-planta-scroll');
    var prevSL = prevScrollEl ? prevScrollEl.scrollLeft : 0;
    var prevST = prevScrollEl ? prevScrollEl.scrollTop : 0;
    var modoRolarPlanta = (zoomPlanta > 1 && modoNavegarPlanta);
    var estiloScrollPlanta = zoomPlanta > 1
      ? ('overflow:auto;' + (modoRolarPlanta ? '-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;' : 'touch-action:none;') + 'max-height:70vh;border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:4px;')
      : 'overflow:hidden;touch-action:none;';
    var zoomFlutuanteHtml = temComodos
      ? '<div class="no-print dem-planta-zoom-float" role="group" aria-label="Zoom da planta">' +
          '<button type="button" class="dem-btn" data-planta-zoom="-" aria-label="Diminuir zoom">−</button>' +
          '<button type="button" class="dem-btn' + (zoomPlanta > 1 ? ' ativo' : '') + '" data-planta-zoom="reset" aria-label="Voltar zoom para 100%">' + Math.round(zoomPlanta * 100) + '%</button>' +
          '<button type="button" class="dem-btn" data-planta-zoom="+" aria-label="Aumentar zoom">+</button>' +
        '</div>'
      : '';
    // Parte 5D: Cabeçalho e barra inferior do Modo Foco do Cômodo
    var modalDemFoco = document.getElementById('modal-demanda');
    var emFoco = (focoComodoIdx >= 0 && r && Array.isArray(r.comodos) && r.comodos[focoComodoIdx] && r.comodos[focoComodoIdx].orig);
    if (modalDemFoco) modalDemFoco.classList.toggle('dem-foco-ativo', !!emFoco);
    var focoHeadHtml = '';
    var focoBarHtml = '';
    if (emFoco) {
      var cmF = r.comodos[focoComodoIdx];
      var origF = cmF.orig;
      var calcF = cmF.calc || {};
      var qtdTugF = num(calcF.qtdTugs, 0);
      var minTugF = num(calcF.minTugs, 0);
      var abaixoMinF = (minTugF > 0 && qtdTugF < minTugF);
      var avisoCircF = '';
      if (ultimaValidacao && Array.isArray(ultimaValidacao.itens)) {
        for (var viF = 0; viF < ultimaValidacao.itens.length; viF++) {
          if (ultimaValidacao.itens[viF].codigo === 'AVS_CIRCUITO_TUG_MUITOS_PONTOS') {
            avisoCircF = ultimaValidacao.itens[viF].titulo + ' — considere dividir em 2 circuitos.';
            break;
          }
        }
      }
      focoHeadHtml =
        '<div class="no-print dem-foco-head" data-foco-head="1">' +
          '<div class="dem-foco-head-row">' +
            '<div class="dem-foco-tit">' +
              '<strong>' + esc(origF.nome || ('Cômodo ' + (focoComodoIdx + 1))) + '</strong>' +
              '<span>' + fmt(num(origF.largura, 3), 2) + ' × ' + fmt(num(origF.comprimento, 3), 2) + ' m (' + fmt(num(calcF.area, num(origF.largura, 3) * num(origF.comprimento, 3)), 2) + ' m²)</span>' +
            '</div>' +
            '<span class="dem-foco-tug-badge' + (abaixoMinF ? ' alerta' : '') + '" data-foco-tug-count="1">🔌 Tomadas: ' + qtdTugF + ' de no mínimo ' + minTugF + '</span>' +
          '</div>' +
          (abaixoMinF ? '<div class="dem-foco-aviso">⚠️ Abaixo do mínimo NBR 5410 — ficará marcado como aviso na conferência.</div>' : '') +
          (avisoCircF ? '<div class="dem-foco-aviso">⚠️ ' + esc(avisoCircF) + '</div>' : '') +
        '</div>';
      focoBarHtml =
        '<div class="no-print dem-foco-bar" data-foco-bar="1">' +
          '<div class="dem-foco-bar-grid">' +
            '<button type="button" class="dem-btn" data-foco-add="tug">🔌 Tomada</button>' +
            '<button type="button" class="dem-btn" data-foco-add="int">○ Interrup.</button>' +
            '<button type="button" class="dem-btn" data-foco-add="luz">💡 Luz</button>' +
            '<button type="button" class="dem-btn" data-foco-add="porta">🚪 Porta</button>' +
            '<button type="button" class="dem-btn" data-foco-add="sanfonada">▤ Sanfon.</button>' +
            '<button type="button" class="dem-btn" data-foco-add="vao">▭ Vão</button>' +
            '<button type="button" class="dem-btn" data-foco-add="janela">🪟 Janela</button>' +
            '<button type="button" class="dem-btn" data-foco-add="portao">🚧 Portão</button>' +
          '</div>' +
          '<button type="button" class="dem-btn primario dem-foco-voltar" data-foco-voltar="1">← Voltar para a planta inteira</button>' +
        '</div>';
    }
    // Parte 5E: Barra inferior compacta na planta inteira mobile (Etapas | Camadas | Conferir | Prancha) + Folha de Camadas
    var nomeVisaoAtual = visaoPlanta === 'iluminacao' ? 'Ilum.' : (visaoPlanta === 'tomadas' ? 'Tomadas' : (visaoPlanta === 'eletrodutos' ? 'Eletrod.' : 'Camadas'));
    var mobPlantaBarHtml = (!emFoco && temComodos)
      ? '<div class="no-print dem-planta-mob-bar" data-planta-mob-bar="1">' +
          '<button type="button" class="dem-btn" data-planta-voltar-etapas="1" aria-label="Voltar às etapas">← Etapas</button>' +
          '<button type="button" class="dem-btn' + (camadasFolhaAberta || visaoPlanta !== 'tudo' ? ' ouro' : '') + '" data-planta-camadas-btn="1" aria-expanded="' + (camadasFolhaAberta ? 'true' : 'false') + '">👁 ' + nomeVisaoAtual + '</button>' +
          (ultimaValidacao
            ? '<button type="button" class="dem-btn' + (ultimaValidacao.prontoParaPrancha ? ' verde' : ' perigo') + '" data-planta-conferir="1" aria-expanded="' + (conferenciaAberta ? 'true' : 'false') + '">' +
                (ultimaValidacao.prontoParaPrancha ? '✓ Conferir' : ('⛔ ' + ultimaValidacao.resumo.erros + ' erro(s)')) +
              '</button>' +
              '<button type="button" class="dem-btn' + (ultimaValidacao.prontoParaPrancha ? ' primario' : '') + '" data-planta-prancha="1" data-prancha-bloqueada="' + (ultimaValidacao.prontoParaPrancha ? '0' : '1') + '">' +
                (ultimaValidacao.prontoParaPrancha ? '📐 Prancha' : '🔒 Prancha') +
              '</button>'
            : '') +
        '</div>' +
        (camadasFolhaAberta
          ? '<div class="no-print dem-camadas-backdrop" data-camadas-fechar="1"></div>' +
            '<div class="no-print dem-camadas-sheet" data-camadas-sheet="1" role="dialog" aria-label="Camadas da planta">' +
              '<div class="dem-camadas-head">' +
                '<strong>Camadas da planta</strong>' +
                '<button type="button" class="dem-btn" data-camadas-fechar="1" aria-label="Fechar camadas">✕</button>' +
              '</div>' +
              '<div class="dem-camadas-grid">' +
                '<button type="button" class="dem-btn' + (visaoPlanta === 'tudo' ? ' primario' : '') + '" data-planta-visao="tudo">👁 Tudo</button>' +
                '<button type="button" class="dem-btn' + (visaoPlanta === 'iluminacao' ? ' primario' : '') + '" data-planta-visao="iluminacao">💡 Iluminação</button>' +
                '<button type="button" class="dem-btn' + (visaoPlanta === 'tomadas' ? ' primario' : '') + '" data-planta-visao="tomadas">🔌 Tomadas</button>' +
                '<button type="button" class="dem-btn' + (visaoPlanta === 'eletrodutos' ? ' primario' : '') + '" data-planta-visao="eletrodutos">〰 Eletrodutos</button>' +
              '</div>' +
              '<div class="dem-camadas-extras">' +
                '<button type="button" class="dem-btn' + (mostrarConduites ? ' ouro' : '') + '" data-planta-conduites>' + (mostrarConduites ? '〰 Conduítes: ON' : '〰 Conduítes: OFF') + '</button>' +
                '<button type="button" class="dem-btn' + (mostrarFios ? ' ouro' : '') + '" data-planta-fios>' + (mostrarFios ? '⚡ Fios: ON' : '⚡ Fios: OFF') + '</button>' +
                '<button type="button" class="dem-btn' + (mostrarNomes ? ' ouro' : '') + '" data-planta-nomes>' + (mostrarNomes ? '🏷 Nomes: ON' : '🏷 Nomes: OFF') + '</button>' +
                '<button type="button" class="dem-btn' + (resetConfirmPendente ? ' perigo' : '') + '" data-planta-reset>' + (resetConfirmPendente ? 'Confirmar Reset?' : '↺ Resetar') + '</button>' +
              '</div>' +
            '</div>'
          : '')
      : '';
    var wrapPlanta = temComodos
      ? ('<div class="dem-planta-stage"><div class="dem-planta-scroll" style="' + (emFoco ? 'overflow:hidden;touch-action:none;' : estiloScrollPlanta) + '">' + svgPlanta + '</div>' + (emFoco ? '' : zoomFlutuanteHtml) + '</div>' + (emFoco ? focoBarHtml : mobPlantaBarHtml))
      : svgPlanta;
    elPlanta.innerHTML = (emFoco ? (focoHeadHtml + inspetorHtml) : barra) + wrapPlanta + (emFoco ? '' : blocoNotas);
    var newScrollEl = elPlanta.querySelector('.dem-planta-scroll');
    if (newScrollEl && zoomPlanta > 1) {
      newScrollEl.scrollLeft = prevSL;
      newScrollEl.scrollTop = prevST;
    }
    // Fase 2 (Zoom Vetorial Nítido + Pan suave na Planta Elétrica):
    // Ctrl + Roda do Mouse faz zoom centrado no cursor (100% a 400%); arrastar com botão do meio / Alt (ou modo Rolar Tela) faz pan suave.
    if (newScrollEl) {
      newScrollEl.addEventListener('wheel', function (e) {
        if (!e.ctrlKey) return;
        e.preventDefault();
        var rect = newScrollEl.getBoundingClientRect();
        var mx = e.clientX - rect.left;
        var my = e.clientY - rect.top;
        var oldZ = zoomPlanta;
        var fator = e.deltaY < 0 ? 1.2 : (1 / 1.2);
        var novoZ = Math.max(1, Math.min(4, +(oldZ * fator).toFixed(2)));
        if (Math.abs(novoZ - oldZ) < 0.01) return;
        var ratioX = (newScrollEl.scrollLeft + mx) / Math.max(1, newScrollEl.scrollWidth);
        var ratioY = (newScrollEl.scrollTop + my) / Math.max(1, newScrollEl.scrollHeight);
        zoomPlanta = novoZ;
        if (zoomPlanta <= 1) {
          modoNavegarPlanta = false;
          var demBodyZ = document.querySelector('#modal-demanda .dem-body');
          if (demBodyZ) demBodyZ.scrollTop = 0;
        }
        renderizarPlantaNoEl(elPlanta, r);
        var afterEl = elPlanta.querySelector('.dem-planta-scroll');
        if (afterEl && zoomPlanta > 1) {
          afterEl.scrollLeft = Math.max(0, ratioX * afterEl.scrollWidth - mx);
          afterEl.scrollTop = Math.max(0, ratioY * afterEl.scrollHeight - my);
        }
      }, { passive: false });

      var panPlanta = null;
      newScrollEl.addEventListener('pointerdown', function (e) {
        if (zoomPlanta <= 1) return;
        var ehMobPan = typeof window !== 'undefined' && window.innerWidth <= 767;
        var panLivreMob = ehMobPan && (e.target === newScrollEl || (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'svg'));
        var querPan = (e.button === 1) || (e.button === 0 && (e.altKey || modoNavegarPlanta || panLivreMob));
        if (!querPan) return;
        panPlanta = { x: e.clientX, y: e.clientY, sl: newScrollEl.scrollLeft, st: newScrollEl.scrollTop, moveu: false };
        newScrollEl.style.cursor = 'grabbing';
        try { newScrollEl.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault();
      });
      newScrollEl.addEventListener('pointermove', function (e) {
        if (!panPlanta) return;
        var dxP = e.clientX - panPlanta.x, dyP = e.clientY - panPlanta.y;
        if (!panPlanta.moveu && Math.hypot(dxP, dyP) <= 8) return;
        panPlanta.moveu = true;
        newScrollEl.scrollLeft = panPlanta.sl - dxP;
        newScrollEl.scrollTop = panPlanta.st - dyP;
      });
      var fimPanPlanta = function () {
        if (!panPlanta) return;
        panPlanta = null;
        newScrollEl.style.cursor = modoNavegarPlanta ? 'grab' : '';
      };
      newScrollEl.addEventListener('pointerup', fimPanPlanta);
      newScrollEl.addEventListener('pointercancel', fimPanPlanta);
      if (zoomPlanta > 1 && modoNavegarPlanta) newScrollEl.style.cursor = 'grab';

      // Fase 4A: Pinça para zoom com 2 dedos + arraste (pan) com 2 dedos preservando o centro do toque
      var pinchState = null;
      newScrollEl.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 2) return;
        e.preventDefault();
        if (typeof elPlanta.__cancelarDragPlanta === 'function') elPlanta.__cancelarDragPlanta();
        var t1 = e.touches[0], t2 = e.touches[1];
        var rectP = newScrollEl.getBoundingClientRect();
        var mx0 = ((t1.clientX + t2.clientX) * 0.5) - rectP.left;
        var my0 = ((t1.clientY + t2.clientY) * 0.5) - rectP.top;
        pinchState = {
          dist0: Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)),
          zoom0: zoomPlanta,
          novoZ: zoomPlanta,
          mx0: mx0, my0: my0,
          mx: mx0, my: my0,
          ratioX: (newScrollEl.scrollLeft + mx0) / Math.max(1, newScrollEl.scrollWidth),
          ratioY: (newScrollEl.scrollTop + my0) / Math.max(1, newScrollEl.scrollHeight)
        };
      }, { passive: false });
      newScrollEl.addEventListener('touchmove', function (e) {
        if (!pinchState || !e.touches || e.touches.length !== 2) return;
        e.preventDefault();
        var t1 = e.touches[0], t2 = e.touches[1];
        var dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
        var rectP = newScrollEl.getBoundingClientRect();
        var mx = ((t1.clientX + t2.clientX) * 0.5) - rectP.left;
        var my = ((t1.clientY + t2.clientY) * 0.5) - rectP.top;
        var novoZ = clamp(pinchState.zoom0 * (dist / pinchState.dist0), 1, 4);
        pinchState.novoZ = novoZ;
        pinchState.mx = mx;
        pinchState.my = my;
        var svgP = newScrollEl.querySelector('svg[data-planta-svg]');
        if (svgP) {
          svgP.setAttribute('data-zoom-ativo', novoZ > 1.02 ? '1' : '0');
          svgP.style.width = Math.round(novoZ * 100) + '%';
          svgP.style.maxWidth = novoZ > 1.02 ? 'none' : '';
          newScrollEl.style.overflow = novoZ > 1.02 ? 'auto' : 'hidden';
          newScrollEl.scrollLeft = Math.max(0, pinchState.ratioX * newScrollEl.scrollWidth - mx);
          newScrollEl.scrollTop = Math.max(0, pinchState.ratioY * newScrollEl.scrollHeight - my);
        }
      }, { passive: false });
      var finalizarPinch = function (e) {
        if (!pinchState) return;
        if (e.touches && e.touches.length >= 2) return;
        var ps = pinchState;
        pinchState = null;
        var finalZ = +(clamp(ps.novoZ, 1, 4)).toFixed(2);
        if (Math.abs(finalZ - zoomPlanta) >= 0.03) {
          zoomPlanta = finalZ;
          if (zoomPlanta <= 1) {
          modoNavegarPlanta = false;
          var demBodyZ = document.querySelector('#modal-demanda .dem-body');
          if (demBodyZ) demBodyZ.scrollTop = 0;
        }
          renderizarPlantaNoEl(elPlanta, r);
          var afterElP = elPlanta.querySelector('.dem-planta-scroll');
          if (afterElP && zoomPlanta > 1) {
            afterElP.scrollLeft = Math.max(0, ps.ratioX * afterElP.scrollWidth - ps.mx);
            afterElP.scrollTop = Math.max(0, ps.ratioY * afterElP.scrollHeight - ps.my);
          }
        }
      };
      newScrollEl.addEventListener('touchend', finalizarPinch);
      newScrollEl.addEventListener('touchcancel', finalizarPinch);
    }
    var zoomBtns = elPlanta.querySelectorAll('[data-planta-zoom]');
    for (var zi = 0; zi < zoomBtns.length; zi++) {
      zoomBtns[zi].addEventListener('click', function () {
        var acao = this.getAttribute('data-planta-zoom');
        var idxZ = 0;
        for (var k = 0; k < ZOOM_NIVEIS.length; k++) {
          if (Math.abs(ZOOM_NIVEIS[k] - zoomPlanta) < 0.05) { idxZ = k; break; }
        }
        if (acao === '+') zoomPlanta = ZOOM_NIVEIS[Math.min(ZOOM_NIVEIS.length - 1, idxZ + 1)];
        else if (acao === '-') zoomPlanta = ZOOM_NIVEIS[Math.max(0, idxZ - 1)];
        else zoomPlanta = 1;
        if (zoomPlanta <= 1) {
          modoNavegarPlanta = false;
          var demBodyZ = document.querySelector('#modal-demanda .dem-body');
          if (demBodyZ) demBodyZ.scrollTop = 0;
        }
        renderizarPlantaNoEl(elPlanta, r);
      });
    }
    var btnPan = elPlanta.querySelector('[data-planta-pan]');
    if (btnPan) {
      btnPan.addEventListener('click', function () {
        modoNavegarPlanta = !modoNavegarPlanta;
        renderizarPlantaNoEl(elPlanta, r);
      });
    }
    var btnNotas = elPlanta.querySelector('#dem-notas-toggle');
    var accNotas = elPlanta.querySelector('#dem-notas-acc');
    if (btnNotas && accNotas) {
      btnNotas.addEventListener('click', function () {
        notasPlantaAbertas = !notasPlantaAbertas;
        accNotas.classList.toggle('aberto', notasPlantaAbertas);
        btnNotas.setAttribute('aria-expanded', notasPlantaAbertas ? 'true' : 'false');
      });
    }
    if (temComodos) ligarArrastePlanta(elPlanta, r);
  }

  /* ============================== API PÚBLICA ============================= */
  function instalarListener2D() {
    if (listener2DInstalado || typeof window === 'undefined') return;
    listener2DInstalado = true;
    window.addEventListener('message', function (ev) {
      var msg = ev && ev.data;
      if (!msg || msg.type !== 'QDG_2D_SNAPSHOT') return;
      if (msg.svg2d) {
        var printBox = document.getElementById('dem-qdc-2d-print');
        if (printBox) {
          printBox.innerHTML =
            '<div style="font-size:11px;font-weight:800;margin:8px 0 4px;color:#0f172a;">Montagem Física 2D do Padrão + QDC</div>' +
            msg.svg2d;
        }
      }
      if (msg.dadosPrancha && Array.isArray(msg.dadosPrancha.circuitos) && msg.dadosPrancha.circuitos.length) {
        ultimoDados2D = msg.dadosPrancha;
        // Se o usuário estiver visualizando Unifilar ou Multifilar, atualiza na hora com as mudanças do 2D
        if (modoDiagramaQdc !== '2d') {
          var elU = document.getElementById('dem-unifilar');
          if (elU && ultimoResultadoQdc) renderizarDiagramasQdcNoEl(elU, ultimoResultadoQdc, true);
        }
      }
    });
  }

  function renderizarDiagramasQdcNoEl(elUnif, r) {
    if (!elUnif) return;
    instalarListener2D();
    ultimoResultadoQdc = r;
    // Fonte única de verdade (Fase 1): Unifilar e Multifilar consomem sempre `r` do cálculo puro.
    // (qdc-studio-estudo segue com cálculo antigo até a Fase 7 e não sobrescreve os diagramas.)
    var dadosAtivos = r;
    var eh2d = (modoDiagramaQdc === '2d');
    var ehMulti = (modoDiagramaQdc === 'multifilar');
    var nCircs = (dadosAtivos && Array.isArray(dadosAtivos.circuitos)) ? dadosAtivos.circuitos.filter(Boolean).length : 0;
    var demBarra = r ? obterDadosDemandaQdc(r) : null;
    var infoTxt = r
      ? (fmt(r.tensao, 0) + ' V • ' + String(r.sistema || 'F+N') + ' • FD ' + fmt(demBarra.fdVal, 2) + ' • ' + nCircs + (nCircs === 1 ? ' circuito' : ' circuitos'))
      : '';
    var barraQdc = '<div data-qdc-barra style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;font-size:11px;">' +
      '<button type="button" class="dem-btn' + (eh2d ? ' ouro' : '') + '" data-qdc-modo="2d" style="padding:4px 10px;font-size:11.5px;">⊞ 2D (Montar QDC)</button>' +
      '<button type="button" class="dem-btn' + (!ehMulti && !eh2d ? ' ouro' : '') + '" data-qdc-modo="unifilar" style="padding:4px 10px;font-size:11.5px;">📐 Unifilar</button>' +
      '<button type="button" class="dem-btn' + (ehMulti ? ' ouro' : '') + '" data-qdc-modo="multifilar" style="padding:4px 10px;font-size:11.5px;">🔌 Multifilar</button>' +
      (!eh2d ? (
        '<div class="dem-planta-seg" style="margin-left:4px;">' +
          '<button type="button" class="dem-btn" data-qdc-zoom="-" title="Diminuir zoom da prancha" style="padding:3px 8px;">−</button>' +
          '<button type="button" class="dem-btn' + (zoomQdc > 1 ? ' ouro' : '') + '" data-qdc-zoom="reset" title="Ajustar prancha" style="padding:3px 8px;">' + (zoomQdc > 1 ? Math.round(zoomQdc * 100) + '%' : 'Ajustar') + '</button>' +
          '<button type="button" class="dem-btn" data-qdc-zoom="+" title="Ampliar prancha até 300%" style="padding:3px 8px;">+</button>' +
        '</div>' +
        '<div class="dem-planta-seg" style="margin-left:4px;">' +
          '<button type="button" class="dem-btn verde" data-qdc-export="png" title="Baixar prancha em imagem PNG de alta resolução (2× HD)" style="padding:3px 9px;">🖼 PNG</button>' +
          '<button type="button" class="dem-btn primario" data-qdc-export="svg" title="Baixar prancha vetorial em arquivo SVG" style="padding:3px 9px;">⬇ SVG</button>' +
        '</div>'
      ) : '') +
      (infoTxt ? '<span style="margin-left:auto;opacity:0.78;font-size:11px;white-space:nowrap;">' + esc(infoTxt) + '</span>' : '') +
      '</div>';
    var svgUnif = (root.PranchaQDCPro && typeof root.PranchaQDCPro.gerarSvgUnifilarPro === 'function')
      ? root.PranchaQDCPro.gerarSvgUnifilarPro(dadosAtivos, qdcSimboloSel)
      : desenharUnifilar(dadosAtivos);
    var svgMult = (root.PranchaQDCPro && typeof root.PranchaQDCPro.gerarSvgMultifilarPro === 'function')
      ? root.PranchaQDCPro.gerarSvgMultifilarPro(dadosAtivos, qdcSimboloSel)
      : desenharMultifilar(dadosAtivos);
    var inspHtml = (!eh2d && root.PranchaQDCPro && typeof root.PranchaQDCPro.descreverSimbolo === 'function')
      ? '<div id="dem-qdc-inspetor" class="no-print" style="margin:6px 0 8px;padding:7px 11px;border-radius:8px;background:rgba(15,23,42,0.88);border:1px solid ' + (qdcSimboloSel ? '#38bdf8' : 'rgba(148,163,184,0.28)') + ';color:#e2e8f0;font-size:11.5px;line-height:1.35;">' + esc(root.PranchaQDCPro.descreverSimbolo(dadosAtivos, qdcSimboloSel)) + '</div>'
      : '';
    var circsQdc = (dadosAtivos && Array.isArray(dadosAtivos.circuitos)) ? dadosAtivos.circuitos.filter(Boolean) : [];
    var cardsQdcHtml = '';
    if (!eh2d && circsQdc.length) {
      cardsQdcHtml = '<div class="dem-qdc-cards" id="dem-qdc-cards">' +
        circsQdc.map(function (c) {
          var tagC = 'C' + fmt(c.num, 0);
          return '<button type="button" class="dem-qdc-card' + (c.idr ? ' com-idr' : '') + '" data-qdc-card="' + esc(tagC) + '">' +
            '<div class="dem-qdc-card-head">' +
              '<span class="dem-qdc-card-tag">' + esc(tagC) + '</span>' +
              (c.idr ? '<span class="dem-tag-idr">IDR</span>' : '') +
            '</div>' +
            '<div class="dem-qdc-card-nome">' + esc(c.nome || '') + '</div>' +
            '<div class="dem-qdc-card-carga">' +
              '<span class="dem-qdc-card-va">' + esc(fmt(c.va, 0) + ' VA') + '</span>' +
              '<span class="dem-qdc-card-ib">' + esc('Ib ' + fmt(c.ib, 1) + ' A') + '</span>' +
            '</div>' +
            '<div class="dem-qdc-card-prot">' + esc(fmt(c.disj, 0) + ' A • Curva ' + (c.curva || '—') + ' • ' + fmt(c.cabo, 1) + ' mm²') + '</div>' +
          '</button>';
        }).join('') +
        '</div>';
    }
    var estiloZoomQdc = zoomQdc > 1 ? ('width:' + Math.round(zoomQdc * 100) + '%;max-width:none;') : 'width:100%;';
    elUnif.style.overflowX = 'visible';
    elUnif.innerHTML = barraQdc +
      '<div id="dem-qdc-unifilar" data-qdc-svg-wrap style="overflow:auto;max-height:72vh;' + ((ehMulti || eh2d) ? 'display:none;' : '') + '"><div style="' + estiloZoomQdc + '">' + svgUnif + '</div></div>' +
      '<div id="dem-multifilar" data-qdc-svg-wrap style="overflow:auto;max-height:72vh;' + ((!ehMulti || eh2d) ? 'display:none;' : '') + '"><div style="' + estiloZoomQdc + '">' + svgMult + '</div></div>' +
      inspHtml +
      cardsQdcHtml;

    var host2d = document.getElementById('dem-qdc-2d-host');
    if (host2d) host2d.style.display = eh2d ? 'block' : 'none';

    var btns = elUnif.querySelectorAll('[data-qdc-modo]');
    for (var bi = 0; bi < btns.length; bi++) {
      btns[bi].addEventListener('click', function () {
        var m = this.getAttribute('data-qdc-modo');
        var novoModo = (m === '2d' || m === 'multifilar') ? m : 'unifilar';
        if (novoModo !== modoDiagramaQdc) {
          modoDiagramaQdc = novoModo;
          renderizarDiagramasQdcNoEl(elUnif, ultimoResultadoQdc || r, true);
        }
      });
    }

    var zQdcBtns = elUnif.querySelectorAll('[data-qdc-zoom]');
    for (var zq = 0; zq < zQdcBtns.length; zq++) {
      zQdcBtns[zq].addEventListener('click', function () {
        var ac = this.getAttribute('data-qdc-zoom');
        if (ac === '+') zoomQdc = Math.min(3, +(zoomQdc + 0.4).toFixed(2));
        else if (ac === '-') zoomQdc = Math.max(1, +(zoomQdc - 0.4).toFixed(2));
        else zoomQdc = 1;
        renderizarDiagramasQdcNoEl(elUnif, ultimoResultadoQdc || r);
      });
    }

    var expBtns = elUnif.querySelectorAll('[data-qdc-export]');
    for (var ei = 0; ei < expBtns.length; ei++) {
      expBtns[ei].addEventListener('click', function () {
        if (!root.PranchaQDCPro) return;
        var fmtExp = this.getAttribute('data-qdc-export');
        var wrapAtivo = elUnif.querySelector(ehMulti ? '#dem-multifilar svg' : '#dem-qdc-unifilar svg');
        var nomeBase = ehMulti ? 'diagrama-multifilar-qdc' : 'diagrama-unifilar-qdc';
        if (fmtExp === 'svg') root.PranchaQDCPro.exportarSvg(wrapAtivo, nomeBase);
        else if (fmtExp === 'png') root.PranchaQDCPro.exportarPng(wrapAtivo, nomeBase);
      });
    }

    var symEls = elUnif.querySelectorAll('[data-qdc-sym]');
    for (var si = 0; si < symEls.length; si++) {
      symEls[si].addEventListener('click', function () {
        var sid = this.getAttribute('data-qdc-sym');
        qdcSimboloSel = (qdcSimboloSel === sid) ? null : sid;
        renderizarDiagramasQdcNoEl(elUnif, ultimoResultadoQdc || r);
      });
    }

    var qdcCards = elUnif.querySelectorAll('[data-qdc-card]');
    for (var qi = 0; qi < qdcCards.length; qi++) {
      qdcCards[qi].addEventListener('click', function () {
        var cardEl = this;
        cardEl.classList.add('destaque');
        clearTimeout(cardEl._destTimer);
        cardEl._destTimer = setTimeout(function () {
          cardEl.classList.remove('destaque');
        }, 1500);
      });
    }
  }

  function renderizarPlantaEUnifilar(r) {
    if (typeof document === 'undefined') return;
    var elPlanta = document.getElementById('dem-planta');
    var elUnif = document.getElementById('dem-unifilar');

    if (elPlanta) {
      try {
        renderizarPlantaNoEl(elPlanta, r);
      } catch (e) {
        elPlanta.innerHTML = vazio('Não foi possível desenhar a planta baixa.');
      }
    }
    if (elUnif) {
      try {
        renderizarDiagramasQdcNoEl(elUnif, r);
      } catch (e) {
        elUnif.innerHTML = vazio('Não foi possível desenhar o diagrama do QDC.');
      }
    }
  }

  /* ==================== FASE 6: PRANCHA A4 E LISTA DE MATERIAL ============ */

  function lerMetaPrancha() {
    var def = { responsavel: '', revisao: 'R00' };
    try {
      var raw = localStorage.getItem(PRANCHA_META_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (typeof o.responsavel === 'string') def.responsavel = o.responsavel;
          if (typeof o.revisao === 'string' && o.revisao.trim()) def.revisao = o.revisao.trim();
        }
      }
    } catch (_) {}
    return def;
  }

  function salvarMetaPrancha(meta) {
    try {
      localStorage.setItem(PRANCHA_META_KEY, JSON.stringify({
        responsavel: String((meta && meta.responsavel) || ''),
        revisao: String((meta && meta.revisao) || 'R00').trim() || 'R00'
      }));
    } catch (_) {}
  }

  function gerarSvgPlantaLimpa(r, camada) {
    var bakVisao = visaoPlanta;
    var bakCond = mostrarConduites;
    var bakFios = mostrarFios;
    var bakNomes = mostrarNomes;
    var bakSala = salaSelIdx;
    var bakDest = destaqueLocal;
    var bakZoom = zoomPlanta;
    var bakModo = modoPrancha;
    var bakCamada = modoPranchaCamada;
    var bakRot = ultimoRoteamento;
    var bakRes = ultimoResumoConduites;
    var bakVal = ultimaValidacao;
    try {
      visaoPlanta = camada || 'tudo';
      mostrarConduites = true;
      mostrarFios = true;
      mostrarNomes = true;
      salaSelIdx = -1;
      destaqueLocal = null;
      zoomPlanta = 1;
      modoPrancha = true;
      modoPranchaCamada = camada || 'tudo';
      return desenharPlanta(r);
    } finally {
      visaoPlanta = bakVisao;
      mostrarConduites = bakCond;
      mostrarFios = bakFios;
      mostrarNomes = bakNomes;
      salaSelIdx = bakSala;
      destaqueLocal = bakDest;
      zoomPlanta = bakZoom;
      modoPrancha = bakModo;
      modoPranchaCamada = bakCamada;
      if (bakRot) ultimoRoteamento = bakRot;
      if (bakRes) ultimoResumoConduites = bakRes;
      if (bakVal) ultimaValidacao = bakVal;
    }
  }

  function abrirPranchaModal(r, containerPlanta) {
    if (typeof document === 'undefined') return null;
    if (!root.ProjetoEletricoPrancha) return null;
    var resAtivo = r || ultimoResultadoPlanta;
    if (!resAtivo) return null;

    // Trava dupla: nunca abre prancha se houver erros na conferência da Fase 5
    if (!ultimaValidacao || !ultimaValidacao.prontoParaPrancha) {
      conferenciaAberta = true;
      if (containerPlanta) renderizarPlantaNoEl(containerPlanta, resAtivo);
      return null;
    }

    var meta = lerMetaPrancha();
    var nomeInput = document.getElementById('dem-nome');
    var nomeProj = (nomeInput && nomeInput.value && nomeInput.value.trim())
      ? nomeInput.value.trim()
      : 'Projeto Elétrico Residencial';

    var svgIlum = gerarSvgPlantaLimpa(resAtivo, 'iluminacao');
    var svgTom = gerarSvgPlantaLimpa(resAtivo, 'tomadas');
    var svgsPrancha = { iluminacao: svgIlum, tomadas: svgTom };
    var dadosPrancha = root.ProjetoEletricoPrancha.montarDadosPrancha(
      null,
      resAtivo,
      ultimoRoteamento,
      ultimaValidacao,
      {
        nomeProjeto: nomeProj,
        responsavel: meta.responsavel,
        revisao: meta.revisao,
        interruptores: ultimosIntsPlanta,
        dimensoesPlantaM: ultimasDimensoesCasaM
      }
    );
    if (!dadosPrancha || dadosPrancha.bloqueado) {
      conferenciaAberta = true;
      if (containerPlanta) renderizarPlantaNoEl(containerPlanta, resAtivo);
      return null;
    }

    var modal = document.getElementById('modal-prancha-obra');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-prancha-obra';
      modal.className = 'prancha-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Prancha A4 Paisagem e Lista de Material');
      document.body.appendChild(modal);
    }

    var htmlFolhas = root.ProjetoEletricoPrancha.gerarHtmlPrancha(dadosPrancha, svgsPrancha);
    modal.innerHTML =
      '<div class="prancha-modal-bar no-print">' +
        '<div class="prancha-bar-top">' +
          '<div class="prancha-bar-tit">' +
            '<strong>📐 Prancha A4<span class="dem-lbl-desk"> &amp; Lista de Material</span></strong>' +
            '<span>5 folhas (A4 paisagem: Iluminação, Tomadas, Unifilar, QDC e Material) • Conferida com 0 erros</span>' +
          '</div>' +
          '<div class="prancha-bar-acoes">' +
            '<button type="button" class="dem-btn primario" data-prancha-imprimir="1">🖨️ Imprimir<span class="dem-lbl-desk"> / PDF</span></button>' +
            '<button type="button" class="dem-btn verde" data-prancha-whatsapp="1">📲 WhatsApp</button>' +
            '<button type="button" class="dem-btn perigo" data-prancha-fechar="1" aria-label="Fechar prancha">✕<span class="dem-lbl-desk"> Fechar</span></button>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="prancha-carimbo-toggle" data-prancha-carimbo-toggle="1" aria-expanded="false">' +
          '<span class="prancha-carimbo-resumo" data-carimbo-resumo="1">✎ ' + esc(dadosPrancha.carimbo.nomeProjeto) + ' • ' + esc(dadosPrancha.carimbo.revisao) + '</span>' +
          '<span class="prancha-carimbo-seta" aria-hidden="true">▾</span>' +
        '</button>' +
        '<div class="prancha-bar-carimbo">' +
          '<label><span>Projeto</span><input type="text" data-carimbo-in="nomeProjeto" value="' + esc(dadosPrancha.carimbo.nomeProjeto) + '" placeholder="Nome do projeto"></label>' +
          '<label><span>Responsável técnico</span><input type="text" data-carimbo-in="responsavel" value="' + esc(dadosPrancha.carimbo.responsavel) + '" placeholder="Ex.: João Silva — CFT/CREA"></label>' +
          '<label class="rev"><span>Revisão</span><input type="text" data-carimbo-in="revisao" value="' + esc(dadosPrancha.carimbo.revisao) + '" maxlength="12" placeholder="R00"></label>' +
        '</div>' +
      '</div>' +
      '<div class="prancha-modal-scroll" data-prancha-scroll="1">' +
        htmlFolhas +
      '</div>' +
      '<div class="prancha-zoom-float no-print" role="group" aria-label="Zoom da prévia da prancha">' +
        '<button type="button" class="dem-btn" data-prancha-zoom="-" aria-label="Diminuir zoom da prancha">−</button>' +
        '<button type="button" class="dem-btn" data-prancha-zoom="reset" aria-label="Voltar zoom da prancha para 100%">100%</button>' +
        '<button type="button" class="dem-btn" data-prancha-zoom="+" aria-label="Aumentar zoom da prancha">+</button>' +
      '</div>';

    modal.classList.add('aberto');

    function fecharPrancha() {
      modal.classList.remove('aberto');
      document.body.classList.remove('imprimindo-prancha-obra');
    }

    var btnFechar = modal.querySelector('[data-prancha-fechar]');
    if (btnFechar) btnFechar.addEventListener('click', fecharPrancha);

    var modalBar = modal.querySelector('.prancha-modal-bar');
    var btnCarToggle = modal.querySelector('[data-prancha-carimbo-toggle]');
    if (btnCarToggle && modalBar) {
      btnCarToggle.addEventListener('click', function () {
        var abriu = modalBar.classList.toggle('carimbo-aberto');
        btnCarToggle.setAttribute('aria-expanded', abriu ? 'true' : 'false');
      });
    }

    var zoomPrancha = 1;
    var folhasWrap = modal.querySelector('[data-prancha-folhas]');
    var btnZoomReset = modal.querySelector('[data-prancha-zoom="reset"]');
    function aplicarZoomPrancha(novoZ) {
      zoomPrancha = Math.max(1, Math.min(2.5, +Number(novoZ || 1).toFixed(2)));
      if (folhasWrap) {
        if (zoomPrancha > 1) {
          folhasWrap.style.width = Math.round(zoomPrancha * 100) + '%';
          folhasWrap.style.maxWidth = 'none';
        } else {
          folhasWrap.style.width = '';
          folhasWrap.style.maxWidth = '';
        }
      }
      if (btnZoomReset) {
        btnZoomReset.textContent = Math.round(zoomPrancha * 100) + '%';
        btnZoomReset.classList.toggle('ativo', zoomPrancha > 1);
      }
    }
    var btnsZPr = modal.querySelectorAll('[data-prancha-zoom]');
    for (var zi = 0; zi < btnsZPr.length; zi++) {
      btnsZPr[zi].addEventListener('click', function () {
        var ac = this.getAttribute('data-prancha-zoom');
        if (ac === '+') aplicarZoomPrancha(zoomPrancha + 0.35);
        else if (ac === '-') aplicarZoomPrancha(zoomPrancha - 0.35);
        else aplicarZoomPrancha(1);
      });
    }

    var inputsCar = modal.querySelectorAll('[data-carimbo-in]');
    for (var ci = 0; ci < inputsCar.length; ci++) {
      inputsCar[ci].addEventListener('input', function () {
        var campo = this.getAttribute('data-carimbo-in');
        var valor = this.value;
        dadosPrancha.carimbo[campo] = valor;
        if (campo === 'responsavel' || campo === 'revisao') {
          salvarMetaPrancha({ responsavel: dadosPrancha.carimbo.responsavel, revisao: dadosPrancha.carimbo.revisao });
        }
        var alvos = modal.querySelectorAll('[data-carimbo-campo="' + campo + '"]');
        for (var ai = 0; ai < alvos.length; ai++) {
          alvos[ai].textContent = (campo === 'responsavel' && !valor.trim()) ? 'Não informado (editável)' : (valor || '—');
        }
        var resumoCar = modal.querySelector('[data-carimbo-resumo]');
        if (resumoCar) {
          resumoCar.textContent = '✎ ' + (dadosPrancha.carimbo.nomeProjeto || 'Projeto') + ' • ' + (dadosPrancha.carimbo.revisao || 'R00');
        }
      });
    }

    var btnImp = modal.querySelector('[data-prancha-imprimir]');
    if (btnImp) {
      btnImp.addEventListener('click', function () {
        var zAntes = zoomPrancha;
        aplicarZoomPrancha(1);
        document.body.classList.add('imprimindo-prancha-obra');
        var limparApos = function () {
          document.body.classList.remove('imprimindo-prancha-obra');
          if (zAntes > 1) aplicarZoomPrancha(zAntes);
          window.removeEventListener('afterprint', limparApos);
        };
        window.addEventListener('afterprint', limparApos);
        window.print();
      });
    }

    var btnWpp = modal.querySelector('[data-prancha-whatsapp]');
    if (btnWpp) {
      btnWpp.addEventListener('click', function () {
        var txtWpp = root.ProjetoEletricoPrancha.gerarTextoWhatsApp(dadosPrancha);
        if (navigator.share) {
          navigator.share({
            title: 'Prancha & Lista — ' + dadosPrancha.carimbo.nomeProjeto,
            text: txtWpp
          }).catch(function () {});
        } else {
          var url = 'https://wa.me/?text=' + encodeURIComponent(txtWpp);
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
    }

    return dadosPrancha;
  }

  root.renderizarPlantaEUnifilar = renderizarPlantaEUnifilar;
  root.PlantaDemandaLayout = {
    getStorageKey: getStorageKey,
    exportar: exportarLayout,
    salvar: salvarLayout,
    restaurar: restaurarLayout,
    aplicar: aplicarLayout,
    limpar: limparLayout,
    salvarBackup: salvarBackupLayout,
    restaurarBackup: restaurarBackupLayout,
    temBackup: temBackupPlanta
  };
  root.__plantaDemanda = {
    mapearCircuitos: mapearCircuitos,
    desenharPlanta: desenharPlanta,
    gerarSvgPlantaLimpa: gerarSvgPlantaLimpa,
    abrirPrancha: function () {
      var elP = typeof document !== 'undefined' ? document.getElementById('dem-planta') : null;
      return abrirPranchaModal(ultimoResultadoPlanta, elP);
    },
    obterInterruptores: function () { return ultimosIntsPlanta.slice(); },
    desenharUnifilar: desenharUnifilar,
    desenharMultifilar: desenharMultifilar,
    dimensionarEletrodutoTrecho: dimensionarEletrodutoTrecho,
    obterRoteamento: function () { return ultimoRoteamento; },
    obterValidacao: function () { return ultimaValidacao; },
    obterResumoConduites: function () { return ultimoResumoConduites; },
    formatarBlocoEletrodutosResumo: function () { return formatarBlocoEletrodutosResumo(ultimoResumoConduites); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
