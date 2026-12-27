/* ============================================================================
 * demanda-mobile-wizard.js — Fluxo Mobile por Etapas (<= 767px)
 * Fase 3: Entrada guiada em 4 etapas (Projeto -> Cômodos -> TUEs -> Revisão)
 * com cartões, gaveta de edição, toque >= 44px, zero rolagem lateral em 360px.
 * Desktop (> 767px) e impressão permanecem inalterados.
 * ========================================================================== */
(function (root) {
  'use strict';

  var ETAPAS = [
    { id: 0, num: '1', titulo: 'Projeto' },
    { id: 1, num: '2', titulo: 'Cômodos' },
    { id: 2, num: '3', titulo: 'TUEs' },
    { id: 3, num: '4', titulo: 'Revisão' }
  ];

  var ATALHOS_TUE = [
    { rotulo: '🚿 Chuveiro 5500W',  nome: 'Chuveiro Elétrico 5500 W',           w: 5500, fp: 1.00 },
    { rotulo: '❄️ Ar 9000 BTU',     nome: 'Ar-Condicionado 9000 BTU (900 W)',   w: 900,  fp: 0.90 },
    { rotulo: '❄️ Ar 12000 BTU',    nome: 'Ar-Condicionado 12000 BTU (1200 W)', w: 1200, fp: 0.90 },
    { rotulo: '🔥 Forno 2000W',     nome: 'Forno Elétrico 2000 W',              w: 2000, fp: 1.00 },
    { rotulo: '🧺 Máq. Lavar',      nome: 'Máquina de Lavar',                   w: 1000, fp: 0.85 },
    { rotulo: '📡 Micro-ondas',     nome: 'Micro-ondas 1400 W',                 w: 1400, fp: 0.95 }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtBR(n, dec) {
    return Number(n || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: dec || 0,
      maximumFractionDigits: dec || 0
    });
  }

  function parseDec(v) {
    if (v === undefined || v === null) return NaN;
    var s = String(v).trim().replace(',', '.');
    if (!s) return NaN;
    return parseFloat(s);
  }

  function fmtInputDec(v) {
    if (v === undefined || v === null || v === '') return '';
    return String(v).replace('.', ',');
  }

  function criarWizardMobile(opts) {
    var M = root.ProjetoEletricoModelo;
    var host = document.getElementById('dem-mob-wizard');
    var modal = document.getElementById('modal-demanda');
    if (!host || !modal || !M) return null;

    var etapaAtual = 0; // 0..3; 4 = visualizando Planta & QDC existentes
    var drawer = null;  // { tipo: 'comodo' | 'tue', idx: number, confirmarDel: boolean } | null
    var erroFd = '';
    var confirmDelTueIdx = -1;

    function ehMobile() {
      if (typeof window === 'undefined') return false;
      if (window.innerWidth <= 767) return true;
      var ehToqueCurto = window.innerHeight <= 500 &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      return !!ehToqueCurto;
    }

    function nomeTipoComodo(id) {
      var list = M.TIPOS_COMODO || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i].nome;
      }
      return id || 'Cômodo';
    }

    function aplicarModoModal() {
      if (!modal) return;
      var ativo = ehMobile();
      modal.classList.toggle('dem-mob-ativo', ativo);
      modal.classList.toggle('dem-mob-ver-prancha', ativo && etapaAtual === 4);
    }

    function atualizarChip(r) {
      var chip = host.querySelector('[data-mob-chip]');
      if (!chip || !r) return;
      var fora = !!r.foraDoMonofasico;
      chip.classList.toggle('alerta', fora);
      chip.innerHTML =
        '<div class="dem-mob-chip-vals">' +
          '<span>Demanda <b>' + fmtBR(r.demandaVA, 0) + ' VA</b></span>' +
          '<span class="dem-mob-chip-sep">•</span>' +
          '<span>Ib <b>' + fmtBR(r.ibGeral, 1) + ' A</b></span>' +
        '</div>' +
        '<span class="dem-mob-chip-badge ' + (fora ? 'perigo' : 'ok') + '">' +
          (fora ? '⚠️ Fora 40 A' : '✓ Mono 40 A') +
        '</span>';
    }

    function renderBarraEtapas() {
      return '<nav class="dem-mob-steps" aria-label="Etapas do projeto">' +
        ETAPAS.map(function (et) {
          var ativa = etapaAtual === et.id;
          var feita = etapaAtual > et.id;
          return '<button type="button" class="dem-mob-step' + (ativa ? ' ativa' : '') + (feita ? ' feita' : '') + '" data-mob-step="' + et.id + '" aria-current="' + (ativa ? 'step' : 'false') + '">' +
            '<span class="dem-mob-step-num">' + et.num + '</span>' +
            '<span class="dem-mob-step-lbl">' + et.titulo + '</span>' +
          '</button>';
        }).join('') +
      '</nav>';
    }

    function textoUltimoSalvo() {
      var el = typeof document !== 'undefined' ? document.getElementById('dem-ultimo-info') : null;
      var txt = el ? String(el.textContent || '').trim() : '';
      return txt || 'Último projeto salvo: Nenhum projeto salvo ainda';
    }

    function renderEtapaProjeto(proj, r) {
      var par = proj.entrada.parametros;
      var fdVal = fmtInputDec(par.fatorDemanda !== undefined ? Number(par.fatorDemanda).toFixed(2) : '0.80');
      var avisoMig = opts.getAvisoMigracao && opts.getAvisoMigracao();
      var txtSalvo = textoUltimoSalvo();
      var entradaResumo = r.foraDoMonofasico
        ? '⚠️ Acima de 40 A'
        : ('Mono ' + r.disjGeral + ' A • ' + r.enel.fase + ' mm²');
      return '<div class="dem-mob-sec" data-mob-etapa="0">' +
        (avisoMig ? '<div class="dem-mob-banner aviso">ℹ️ ' + esc(avisoMig) + '</div>' : '') +
        '<h3 class="dem-mob-h3">1. Dados do Projeto</h3>' +
        '<div class="dem-mob-card">' +
          '<div class="dem-mob-field">' +
            '<label for="mob-proj-nome">Nome do projeto (opcional)</label>' +
            '<input type="text" id="mob-proj-nome" class="dem-mob-in" data-mob-proj-nome value="' + esc(par.nome || '') + '" placeholder="Ex.: Casa Residencial 60 m²">' +
          '</div>' +
          '<div class="dem-mob-field">' +
            '<label>Sistema Elétrico (fixo Enel Ceará)</label>' +
            '<div class="dem-mob-static">Monofásico 220 V (F+N) • Teto 40 A / Ramal 10 mm²</div>' +
          '</div>' +
          '<div class="dem-mob-field">' +
            '<label for="mob-proj-fd">Fator de Demanda (FD global didático)</label>' +
            '<input type="text" inputmode="decimal" id="mob-proj-fd" class="dem-mob-in' + (erroFd ? ' invalido' : '') + '" data-mob-proj-fd value="' + esc(fdVal) + '" placeholder="0,80">' +
            '<div class="dem-mob-err" data-mob-err-fd>' + esc(erroFd) + '</div>' +
            '<div class="dem-mob-atalhos">' +
              '<button type="button" class="dem-mob-pill' + (Math.abs(par.fatorDemanda - 0.80) < 0.01 ? ' ativo' : '') + '" data-mob-fd-preset="0.80">0,80 Didático</button>' +
              '<button type="button" class="dem-mob-pill' + (Math.abs(par.fatorDemanda - 1.00) < 0.01 ? ' ativo' : '') + '" data-mob-fd-preset="1.00">1,00 Carga bruta</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="dem-mob-card dem-mob-resumo-e1">' +
          '<div class="dem-mob-resumo-tit">Resumo do projeto atual</div>' +
          '<div class="dem-mob-kpis">' +
            '<div class="dem-mob-kpi"><span>Área total</span><b>' + fmtBR(r.areaTotal, 2) + ' m²</b><small>' + proj.entrada.comodos.length + ' cômodo(s)</small></div>' +
            '<div class="dem-mob-kpi destaque"><span>Demanda (FD ' + fmtBR(r.fatorDemanda, 2) + ')</span><b>' + fmtBR(r.demandaVA, 0) + ' VA</b><small>Ib ' + fmtBR(r.ibGeral, 1) + ' A</small></div>' +
            '<div class="dem-mob-kpi"><span>Entrada escolhida</span><b>' + esc(entradaResumo) + '</b><small>220 V F+N (Enel)</small></div>' +
            '<div class="dem-mob-kpi"><span>Circuitos e TUEs</span><b>' + r.circuitos.length + ' circuito(s)</b><small>' + proj.entrada.tues.length + ' TUE(s)</small></div>' +
          '</div>' +
        '</div>' +
        '<div class="dem-mob-card dem-mob-salvo-card">' +
          '<div class="dem-mob-salvo-txt" data-mob-salvo-txt>💾 ' + esc(txtSalvo) + '</div>' +
          '<div class="dem-mob-row2">' +
            '<button type="button" class="dem-mob-btn secundario" data-mob-salvar-rapido>💾 Salvar agora</button>' +
            '<button type="button" class="dem-mob-btn secundario" data-mob-carregar-exemplo>🏠 Exemplo 59,45 m²</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function renderEtapaComodos(proj, r) {
      var coms = proj.entrada.comodos;
      var listaHtml = '';
      if (!coms.length) {
        listaHtml = '<div class="dem-mob-vazio">Nenhum cômodo adicionado ainda. Toque no botão acima para começar.</div>';
      } else {
        listaHtml = coms.map(function (c, idx) {
          var rc = (r.comodos[idx] && r.comodos[idx].calc) ? r.comodos[idx].calc : M.calcularComodo(c);
          var larg = fmtBR(parseDec(c.largura) || 0, 2);
          var comp = fmtBR(parseDec(c.comprimento) || 0, 2);
          return '<button type="button" class="dem-mob-item-card" data-mob-edit-com="' + idx + '">' +
            '<div class="dem-mob-item-top">' +
              '<span class="dem-mob-item-nome">' + esc(c.nome || ('Cômodo ' + (idx + 1))) + '</span>' +
              '<span class="dem-mob-badge">' + esc(nomeTipoComodo(c.tipo)) + '</span>' +
            '</div>' +
            '<div class="dem-mob-item-medidas">' +
              '<span>' + larg + ' × ' + comp + ' m</span>' +
              '<span class="dem-mob-area-pill">' + fmtBR(rc.area, 2) + ' m²</span>' +
            '</div>' +
            '<div class="dem-mob-item-meta">' +
              '<span>💡 ' + fmtBR(rc.ilumVA, 0) + ' VA • 🔌 ' + rc.qtdTugs + ' TUGs (' + fmtBR(rc.tugVA, 0) + ' VA)</span>' +
            '</div>' +
          '</button>';
        }).join('');
      }
      return '<div class="dem-mob-sec" data-mob-etapa="1">' +
        '<div class="dem-mob-sec-top">' +
          '<h3 class="dem-mob-h3">2. Cômodos (' + coms.length + ')</h3>' +
          '<span class="dem-mob-sub">' + fmtBR(r.areaTotal, 2) + ' m²</span>' +
        '</div>' +
        '<button type="button" class="dem-mob-btn primario bloco" data-mob-add-com>➕ Adicionar cômodo</button>' +
        '<div class="dem-mob-lista">' + listaHtml + '</div>' +
      '</div>';
    }

    function renderEtapaTues(proj, r) {
      var tues = proj.entrada.tues;
      var atalhosHtml = '<div class="dem-mob-atalhos-grid">' +
        ATALHOS_TUE.map(function (at, idx) {
          return '<button type="button" class="dem-mob-pill" data-mob-tue-atalho="' + idx + '">' + esc(at.rotulo) + '</button>';
        }).join('') +
      '</div>';

      var listaHtml = '';
      if (!tues.length) {
        listaHtml = '<div class="dem-mob-vazio">Nenhuma TUE adicionada (opcional). Use um atalho acima ou adicione uma personalizada.</div>';
      } else {
        listaHtml = tues.map(function (t, idx) {
          var lt = r.tues[idx];
          var va = lt ? lt.va : M.calcularVaTue(t);
          var qtd = parseInt(t.qtd, 10) || 1;
          var confirmando = confirmDelTueIdx === idx;
          return '<div class="dem-mob-tue-row">' +
            '<button type="button" class="dem-mob-item-card dem-mob-tue-main" data-mob-edit-tue="' + idx + '">' +
              '<div class="dem-mob-item-top">' +
                '<span class="dem-mob-item-nome">' + esc(t.nome || 'Equipamento') + '</span>' +
              '</div>' +
              '<div class="dem-mob-tue-specs">' +
                '<span>⚡ ' + fmtBR(parseDec(t.w) || 0, 0) + ' W</span>' +
                '<span class="dem-mob-badge">Qtd: ' + qtd + '×</span>' +
                '<b>' + fmtBR(va, 0) + ' VA</b>' +
              '</div>' +
              (t.comodo ? '<div class="dem-mob-item-meta"><span>📍 ' + esc(t.comodo) + '</span></div>' : '') +
            '</button>' +
            '<button type="button" class="dem-mob-tue-del' + (confirmando ? ' confirmando' : '') + '" data-mob-del-tue-card="' + idx + '" aria-label="' + (confirmando ? 'Confirmar remoção de ' : 'Remover ') + esc(t.nome || 'TUE') + '">' +
              (confirmando ? 'Confirmar' : '🗑') +
            '</button>' +
          '</div>';
        }).join('');
      }

      return '<div class="dem-mob-sec" data-mob-etapa="2">' +
        '<div class="dem-mob-sec-top">' +
          '<h3 class="dem-mob-h3">3. TUEs (' + tues.length + ')</h3>' +
          '<span class="dem-mob-sub">' + fmtBR(r.totalTueVA, 0) + ' VA • ' + fmtBR(r.totalTueW, 0) + ' W</span>' +
        '</div>' +
        '<div class="dem-mob-label-sm">Atalhos rápidos (valores editáveis):</div>' +
        atalhosHtml +
        '<button type="button" class="dem-mob-btn secundario bloco" data-mob-add-tue>➕ Adicionar TUE personalizada</button>' +
        '<div class="dem-mob-lista">' + listaHtml + '</div>' +
      '</div>';
    }

    function renderEtapaRevisao(proj, r) {
      var alertaHtml = r.foraDoMonofasico
        ? '<div class="dem-mob-banner perigo" data-mob-fora-mono="1"><strong>⚠️ FORA DO PADRÃO MONOFÁSICO (Teto 40 A / 10 mm²):</strong> ' + esc(r.avisoMonofasico) + '</div>'
        : '<div class="dem-mob-card dem-mob-enel-card">' +
            '<div class="dem-mob-enel-tit">⚡ Padrão Enel Ceará — ' + esc(r.enel.tipo) + '</div>' +
            '<div class="dem-mob-enel-grid">' +
              '<span>Disjuntor Geral: <b>' + r.disjGeral + ' A (1P)</b></span>' +
              '<span>Fase: <b>' + r.enel.fase + ' mm²</b></span>' +
              '<span>Neutro: <b>' + r.enel.neutro + ' mm²</b></span>' +
              '<span>Terra (PE): <b>mín. ' + r.enel.terra + ' mm²</b></span>' +
              '<span>IDR: <b>' + esc(r.idr) + '</b></span>' +
              '<span>DPS: <b>' + esc(r.dps) + '</b></span>' +
            '</div>' +
          '</div>';

      var circsHtml = !r.circuitos.length
        ? '<div class="dem-mob-vazio">Adicione cômodos ou TUEs para gerar os circuitos.</div>'
        : r.circuitos.map(function (c) {
            return '<div class="dem-mob-circ-card' + (c.idr ? ' com-idr' : '') + '">' +
              '<div class="dem-mob-circ-top">' +
                '<span class="dem-mob-circ-tag">C' + c.num + '</span>' +
                '<span class="dem-mob-circ-nome">' + esc(c.nome) + '</span>' +
                (c.idr ? '<span class="dem-tag-idr">IDR</span>' : '') +
              '</div>' +
              '<div class="dem-mob-circ-vals">' +
                '<span>' + fmtBR(c.va, 0) + ' VA</span>' +
                '<span>Ib ' + fmtBR(c.ib, 1) + ' A</span>' +
                '<span>Cabo ' + String(c.cabo).replace('.', ',') + ' mm²</span>' +
                '<b>' + c.disj + ' A (Curva ' + c.curva + ')</b>' +
              '</div>' +
              (c.motivoDisjuntor ? '<div class="dem-mob-circ-mot">' + esc(c.motivoDisjuntor) + '</div>' : '') +
            '</div>';
          }).join('');

      return '<div class="dem-mob-sec" data-mob-etapa="3">' +
        '<h3 class="dem-mob-h3">4. Revisão Geral</h3>' +
        '<div class="dem-mob-kpis">' +
          '<div class="dem-mob-kpi destaque"><span>Demanda (FD ' + fmtBR(r.fatorDemanda, 2) + ')</span><b>' + fmtBR(r.demandaVA, 0) + ' VA</b><small>Instalada ' + fmtBR(r.potenciaInstalada, 0) + ' VA</small></div>' +
          '<div class="dem-mob-kpi destaque"><span>Corrente Geral (Ib)</span><b>' + fmtBR(r.ibGeral, 1) + ' A</b><small>' + (r.foraDoMonofasico ? 'Fora do teto 40 A' : ('Disj. Geral ' + r.disjGeral + ' A')) + '</small></div>' +
          '<div class="dem-mob-kpi"><span>Área Total</span><b>' + fmtBR(r.areaTotal, 2) + ' m²</b><small>' + proj.entrada.comodos.length + ' cômodo(s)</small></div>' +
          '<div class="dem-mob-kpi"><span>Iluminação</span><b>' + fmtBR(r.totalIlum, 0) + ' VA</b><small>Cabo mín. 1,5 mm²</small></div>' +
          '<div class="dem-mob-kpi"><span>TUGs</span><b>' + fmtBR(r.totalTugVA, 0) + ' VA</b><small>' + r.totalTugQtd + ' ponto(s)</small></div>' +
          '<div class="dem-mob-kpi"><span>TUEs</span><b>' + fmtBR(r.totalTueVA, 0) + ' VA</b><small>' + fmtBR(r.totalTueW, 0) + ' W</small></div>' +
        '</div>' +
        alertaHtml +
        '<div class="dem-mob-rev-acoes">' +
          '<button type="button" class="dem-mob-btn primario" data-mob-abrir-planta>🗺️ Abrir Planta</button>' +
          '<button type="button" class="dem-mob-btn verde" data-mob-conferir>✓ Conferir Projeto</button>' +
        '</div>' +
        '<h4 class="dem-mob-h4">Circuitos do QDC (' + r.circuitos.length + ')</h4>' +
        '<div class="dem-mob-lista">' + circsHtml + '</div>' +
        '<button type="button" class="dem-mob-btn secundario bloco" data-mob-copiar>📋 Copiar Resumo Técnico</button>' +
      '</div>';
    }

    function renderDrawer(proj) {
      if (!drawer) return '';
      if (drawer.tipo === 'comodo') {
        var c = proj.entrada.comodos[drawer.idx];
        if (!c) { drawer = null; return ''; }
        var rc = M.calcularComodo(c);
        var optsTipo = M.TIPOS_COMODO.map(function (t) {
          return '<option value="' + t.id + '"' + (t.id === c.tipo ? ' selected' : '') + '>' + esc(t.nome) + '</option>';
        }).join('');
        var largV = parseDec(c.largura);
        var compV = parseDec(c.comprimento);
        var errL = !(largV > 0) ? 'Informe uma largura maior que zero.' : '';
        var errC = !(compV > 0) ? 'Informe um comprimento maior que zero.' : '';

        return '<div class="dem-mob-drawer-bg" data-mob-drawer="comodo">' +
          '<div class="dem-mob-drawer" role="dialog" aria-modal="true" aria-label="Editar cômodo">' +
            '<div class="dem-mob-drawer-head">' +
              '<h4>Editar Cômodo</h4>' +
              '<button type="button" class="dem-mob-btn-ico" data-mob-drawer-close aria-label="Fechar">✕</button>' +
            '</div>' +
            '<div class="dem-mob-drawer-body">' +
              '<div class="dem-mob-field">' +
                '<label for="mob-com-nome">Nome do cômodo</label>' +
                '<input type="text" id="mob-com-nome" class="dem-mob-in" data-d-com="nome" value="' + esc(c.nome) + '" placeholder="Ex.: Sala">' +
              '</div>' +
              '<div class="dem-mob-field">' +
                '<label for="mob-com-tipo">Tipo</label>' +
                '<select id="mob-com-tipo" class="dem-mob-in" data-d-com="tipo">' + optsTipo + '</select>' +
              '</div>' +
              '<div class="dem-mob-row2">' +
                '<div class="dem-mob-field">' +
                  '<label for="mob-com-larg">Largura (m)</label>' +
                  '<input type="text" inputmode="decimal" id="mob-com-larg" class="dem-mob-in' + (errL ? ' invalido' : '') + '" data-d-com="largura" value="' + esc(fmtInputDec(c.largura)) + '" placeholder="3,0">' +
                  '<div class="dem-mob-err" data-mob-err="largura">' + esc(errL) + '</div>' +
                '</div>' +
                '<div class="dem-mob-field">' +
                  '<label for="mob-com-comp">Comprimento (m)</label>' +
                  '<input type="text" inputmode="decimal" id="mob-com-comp" class="dem-mob-in' + (errC ? ' invalido' : '') + '" data-d-com="comprimento" value="' + esc(fmtInputDec(c.comprimento)) + '" placeholder="4,0">' +
                  '<div class="dem-mob-err" data-mob-err="comprimento">' + esc(errC) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="dem-mob-field">' +
                '<label for="mob-com-tugs">TUGs manual (opcional — mín. NBR: ' + rc.minTugs + ')</label>' +
                '<input type="text" inputmode="numeric" id="mob-com-tugs" class="dem-mob-in" data-d-com="tugsManual" value="' + esc(c.tugsManual !== '' && c.tugsManual !== undefined ? c.tugsManual : '') + '" placeholder="Automático (' + rc.minTugs + ')">' +
              '</div>' +
              '<div class="dem-mob-calc-live" data-mob-com-live>' +
                'Área: <b>' + fmtBR(rc.area, 2) + ' m²</b> • Ilum: <b>' + fmtBR(rc.ilumVA, 0) + ' VA</b> • TUGs: <b>' + rc.qtdTugs + ' (' + fmtBR(rc.tugVA, 0) + ' VA)</b>' +
              '</div>' +
            '</div>' +
            '<div class="dem-mob-drawer-foot">' +
              '<button type="button" class="dem-mob-btn primario bloco" data-mob-drawer-done>✓ Concluir</button>' +
              '<div class="dem-mob-row2">' +
                '<button type="button" class="dem-mob-btn secundario" data-mob-com-dup>📋 Duplicar</button>' +
                '<button type="button" class="dem-mob-btn perigo" data-mob-com-del>' + (drawer.confirmarDel ? 'Confirmar exclusão?' : '🗑 Excluir') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }

      if (drawer.tipo === 'tue') {
        var t = proj.entrada.tues[drawer.idx];
        if (!t) { drawer = null; return ''; }
        var wV = parseDec(t.w);
        var fpV = parseDec(t.fp);
        var qV = parseInt(t.qtd, 10);
        var errW = !(wV > 0) ? 'Informe potência maior que zero.' : '';
        var errQ = !(qV >= 1) ? 'Mínimo 1 unidade.' : '';
        var errFp = !(fpV >= 0.5 && fpV <= 1.0) ? 'Use entre 0,50 e 1,00.' : '';
        var vaLive = Math.round(((wV > 0 ? wV : 0) * (qV >= 1 ? qV : 1)) / Math.max(0.5, isFinite(fpV) ? fpV : 1));
        var optsCom = '<option value="">Automático (por equipamento)</option>' +
          proj.entrada.comodos.map(function (cm) {
            return '<option value="' + esc(cm.nome) + '"' + (t.comodo === cm.nome ? ' selected' : '') + '>' + esc(cm.nome) + '</option>';
          }).join('');

        return '<div class="dem-mob-drawer-bg" data-mob-drawer="tue">' +
          '<div class="dem-mob-drawer" role="dialog" aria-modal="true" aria-label="Editar TUE">' +
            '<div class="dem-mob-drawer-head">' +
              '<h4>Editar TUE (220 V F+N)</h4>' +
              '<button type="button" class="dem-mob-btn-ico" data-mob-drawer-close aria-label="Fechar">✕</button>' +
            '</div>' +
            '<div class="dem-mob-drawer-body">' +
              '<div class="dem-mob-field">' +
                '<label for="mob-tue-nome">Equipamento</label>' +
                '<input type="text" id="mob-tue-nome" class="dem-mob-in" data-d-tue="nome" value="' + esc(t.nome) + '" placeholder="Ex.: Máquina de Lavar">' +
              '</div>' +
              '<div class="dem-mob-field">' +
                '<label for="mob-tue-com">Cômodo (opcional)</label>' +
                '<select id="mob-tue-com" class="dem-mob-in" data-d-tue="comodo">' + optsCom + '</select>' +
              '</div>' +
              '<div class="dem-mob-row2">' +
                '<div class="dem-mob-field">' +
                  '<label for="mob-tue-w">Potência (W)</label>' +
                  '<input type="text" inputmode="decimal" id="mob-tue-w" class="dem-mob-in' + (errW ? ' invalido' : '') + '" data-d-tue="w" value="' + esc(fmtInputDec(t.w)) + '" placeholder="1000">' +
                  '<div class="dem-mob-err" data-mob-err="w">' + esc(errW) + '</div>' +
                '</div>' +
                '<div class="dem-mob-field">' +
                  '<label for="mob-tue-qtd">Quantidade</label>' +
                  '<input type="text" inputmode="numeric" id="mob-tue-qtd" class="dem-mob-in' + (errQ ? ' invalido' : '') + '" data-d-tue="qtd" value="' + esc(t.qtd) + '" placeholder="1">' +
                  '<div class="dem-mob-err" data-mob-err="qtd">' + esc(errQ) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="dem-mob-field">' +
                '<label for="mob-tue-fp">Fator de Potência (0,50 a 1,00)</label>' +
                '<input type="text" inputmode="decimal" id="mob-tue-fp" class="dem-mob-in' + (errFp ? ' invalido' : '') + '" data-d-tue="fp" value="' + esc(fmtInputDec(t.fp)) + '" placeholder="0,85">' +
                '<div class="dem-mob-err" data-mob-err="fp">' + esc(errFp) + '</div>' +
              '</div>' +
              '<div class="dem-mob-calc-live" data-mob-tue-live>' +
                'Potência aparente: <b>' + fmtBR(vaLive, 0) + ' VA</b>' +
              '</div>' +
            '</div>' +
            '<div class="dem-mob-drawer-foot">' +
              '<button type="button" class="dem-mob-btn primario bloco" data-mob-drawer-done>✓ Concluir</button>' +
              '<div class="dem-mob-row2">' +
                '<button type="button" class="dem-mob-btn secundario" data-mob-tue-dup>📋 Duplicar</button>' +
                '<button type="button" class="dem-mob-btn perigo" data-mob-tue-del>' + (drawer.confirmarDel ? 'Confirmar exclusão?' : '🗑 Excluir') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
      return '';
    }

    function renderRodape() {
      if (etapaAtual === 4) {
        return '<div class="dem-mob-footer" data-mob-footer>' +
          '<button type="button" class="dem-mob-btn secundario bloco" data-mob-voltar-rev>← Voltar à Revisão / Etapas</button>' +
        '</div>';
      }
      var temAnt = etapaAtual > 0;
      var txtProx = etapaAtual === 3 ? 'Planta e QDC →' : 'Continuar →';
      return '<div class="dem-mob-footer" data-mob-footer>' +
        '<button type="button" class="dem-mob-btn secundario" data-mob-prev' + (temAnt ? '' : ' disabled') + '>← Anterior</button>' +
        '<button type="button" class="dem-mob-btn primario" data-mob-next>' + txtProx + '</button>' +
      '</div>';
    }

    function render() {
      aplicarModoModal();
      var proj = opts.getProjeto();
      var r = opts.getResultado();
      if (!proj || !r) return;

      var corpoHtml = '';
      if (etapaAtual === 0) corpoHtml = renderEtapaProjeto(proj, r);
      else if (etapaAtual === 1) corpoHtml = renderEtapaComodos(proj, r);
      else if (etapaAtual === 2) corpoHtml = renderEtapaTues(proj, r);
      else if (etapaAtual === 3) corpoHtml = renderEtapaRevisao(proj, r);

      host.innerHTML =
        (etapaAtual < 4 ? (
          renderBarraEtapas() +
          '<div class="dem-mob-chip" data-mob-chip></div>' +
          '<div class="dem-mob-scroll">' + corpoHtml + '</div>'
        ) : (
          '<div class="dem-mob-chip" data-mob-chip></div>'
        )) +
        renderRodape() +
        renderDrawer(proj);

      atualizarChip(r);
      if (etapaAtual === 4 && typeof root.renderizarPlantaEUnifilar === 'function') {
        try { root.renderizarPlantaEUnifilar(r); } catch (_) {}
      }
    }

    // Delegação de eventos (sem perder foco ao digitar nos inputs)
    host.addEventListener('click', function (e) {
      var proj = opts.getProjeto();
      if (!proj) return;

      var stepBtn = e.target.closest('[data-mob-step]');
      if (stepBtn) {
        etapaAtual = parseInt(stepBtn.getAttribute('data-mob-step'), 10) || 0;
        drawer = null;
        confirmDelTueIdx = -1;
        render();
        return;
      }
      if (e.target.closest('[data-mob-prev]')) {
        if (etapaAtual > 0) { etapaAtual--; drawer = null; confirmDelTueIdx = -1; render(); }
        return;
      }
      if (e.target.closest('[data-mob-next]')) {
        if (etapaAtual < 4) { etapaAtual++; drawer = null; confirmDelTueIdx = -1; render(); }
        return;
      }
      if (e.target.closest('[data-mob-voltar-rev]')) {
        etapaAtual = 3; drawer = null; confirmDelTueIdx = -1; render();
        return;
      }
      if (e.target.closest('[data-mob-salvar-rapido]')) {
        var btnSalv = document.getElementById('dem-salvar');
        if (btnSalv) btnSalv.click();
        var elTxtS = host.querySelector('[data-mob-salvo-txt]');
        if (elTxtS) elTxtS.textContent = '💾 ' + textoUltimoSalvo();
        return;
      }
      if (e.target.closest('[data-mob-carregar-exemplo]')) {
        var btnEx = document.getElementById('dem-exemplo');
        if (btnEx) btnEx.click();
        return;
      }
      if (e.target.closest('[data-mob-abrir-planta]')) {
        etapaAtual = 4; drawer = null; confirmDelTueIdx = -1; render();
        return;
      }
      if (e.target.closest('[data-mob-conferir]')) {
        etapaAtual = 4; drawer = null; confirmDelTueIdx = -1; render();
        var btnConf = document.querySelector('#modal-demanda [data-planta-conferir="1"]');
        if (btnConf && btnConf.getAttribute('aria-expanded') !== 'true') {
          btnConf.click();
        }
        return;
      }
      var delTueCard = e.target.closest('[data-mob-del-tue-card]');
      if (delTueCard) {
        var dIdx = parseInt(delTueCard.getAttribute('data-mob-del-tue-card'), 10);
        if (confirmDelTueIdx !== dIdx) {
          confirmDelTueIdx = dIdx;
          render();
          return;
        }
        proj.entrada.tues.splice(dIdx, 1);
        confirmDelTueIdx = -1;
        opts.onMutate();
        render();
        return;
      }
      if (confirmDelTueIdx !== -1) {
        confirmDelTueIdx = -1;
      }
      var fdPreset = e.target.closest('[data-mob-fd-preset]');
      if (fdPreset) {
        proj.entrada.parametros.fatorDemanda = parseFloat(fdPreset.getAttribute('data-mob-fd-preset')) || 0.80;
        erroFd = '';
        opts.onMutate();
        render();
        return;
      }
      if (e.target.closest('[data-mob-add-com]')) {
        var n = proj.entrada.comodos.length + 1;
        proj.entrada.comodos.push({ nome: 'Cômodo ' + n, tipo: 'quarto', largura: 3, comprimento: 3, tugsManual: '' });
        opts.onMutate();
        drawer = { tipo: 'comodo', idx: proj.entrada.comodos.length - 1, confirmarDel: false };
        render();
        return;
      }
      var edCom = e.target.closest('[data-mob-edit-com]');
      if (edCom) {
        drawer = { tipo: 'comodo', idx: parseInt(edCom.getAttribute('data-mob-edit-com'), 10), confirmarDel: false };
        render();
        return;
      }
      var atTue = e.target.closest('[data-mob-tue-atalho]');
      if (atTue) {
        var at = ATALHOS_TUE[parseInt(atTue.getAttribute('data-mob-tue-atalho'), 10)];
        if (at) {
          proj.entrada.tues.push({ nome: at.nome, qtd: 1, w: at.w, fp: at.fp });
          opts.onMutate();
          drawer = { tipo: 'tue', idx: proj.entrada.tues.length - 1, confirmarDel: false };
          render();
        }
        return;
      }
      if (e.target.closest('[data-mob-add-tue]')) {
        proj.entrada.tues.push({ nome: 'Equipamento', qtd: 1, w: 1000, fp: 1.00 });
        opts.onMutate();
        drawer = { tipo: 'tue', idx: proj.entrada.tues.length - 1, confirmarDel: false };
        render();
        return;
      }
      var edTue = e.target.closest('[data-mob-edit-tue]');
      if (edTue) {
        drawer = { tipo: 'tue', idx: parseInt(edTue.getAttribute('data-mob-edit-tue'), 10), confirmarDel: false };
        render();
        return;
      }
      if (e.target.closest('[data-mob-drawer-close]') || e.target.classList.contains('dem-mob-drawer-bg')) {
        drawer = null;
        render();
        return;
      }
      if (e.target.closest('[data-mob-drawer-done]') && drawer) {
        var camposGaveta = host.querySelectorAll('.dem-mob-drawer [data-d-com], .dem-mob-drawer [data-d-tue]');
        var primeiroInv = null;
        for (var vi = 0; vi < camposGaveta.length; vi++) {
          if (!validarCampoNumerico(camposGaveta[vi])) {
            if (!primeiroInv) primeiroInv = camposGaveta[vi];
          }
        }
        if (primeiroInv) {
          primeiroInv.focus();
          return;
        }
        drawer = null;
        opts.onMutate();
        render();
        return;
      }
      if (e.target.closest('[data-mob-com-dup]') && drawer && drawer.tipo === 'comodo') {
        var origC = proj.entrada.comodos[drawer.idx];
        if (origC) {
          var copiaC = {
            nome: (origC.nome || 'Cômodo') + ' (cópia)',
            tipo: origC.tipo,
            largura: origC.largura,
            comprimento: origC.comprimento,
            tugsManual: origC.tugsManual !== undefined ? origC.tugsManual : ''
          };
          proj.entrada.comodos.splice(drawer.idx + 1, 0, copiaC);
          opts.onMutate();
          drawer = { tipo: 'comodo', idx: drawer.idx + 1, confirmarDel: false };
          render();
        }
        return;
      }
      if (e.target.closest('[data-mob-com-del]') && drawer && drawer.tipo === 'comodo') {
        if (!drawer.confirmarDel) {
          drawer.confirmarDel = true;
          render();
          return;
        }
        proj.entrada.comodos.splice(drawer.idx, 1);
        drawer = null;
        opts.onMutate();
        render();
        return;
      }
      if (e.target.closest('[data-mob-tue-dup]') && drawer && drawer.tipo === 'tue') {
        var origT = proj.entrada.tues[drawer.idx];
        if (origT) {
          var copiaT = { nome: (origT.nome || 'TUE') + ' (cópia)', qtd: origT.qtd, w: origT.w, fp: origT.fp };
          if (origT.comodo) copiaT.comodo = origT.comodo;
          proj.entrada.tues.splice(drawer.idx + 1, 0, copiaT);
          opts.onMutate();
          drawer = { tipo: 'tue', idx: drawer.idx + 1, confirmarDel: false };
          render();
        }
        return;
      }
      if (e.target.closest('[data-mob-tue-del]') && drawer && drawer.tipo === 'tue') {
        if (!drawer.confirmarDel) {
          drawer.confirmarDel = true;
          render();
          return;
        }
        proj.entrada.tues.splice(drawer.idx, 1);
        drawer = null;
        opts.onMutate();
        render();
        return;
      }
      if (e.target.closest('[data-mob-copiar]')) {
        if (opts.onCopiar) opts.onCopiar();
        return;
      }
    });

    function setErroCampo(el, errSel, msg) {
      var box = errSel ? host.querySelector(errSel) : null;
      if (msg) {
        el.classList.add('invalido');
        if (box) box.textContent = msg;
        return false;
      }
      el.classList.remove('invalido');
      if (box) box.textContent = '';
      return true;
    }

    function validarCampoNumerico(el) {
      if (!el) return true;
      var raw = String(el.value || '').trim();
      if (el.hasAttribute('data-mob-proj-fd')) {
        var vFd = parseDec(raw);
        if (!raw || !isFinite(vFd) || vFd < 0.1 || vFd > 1.5) {
          erroFd = 'Informe um valor entre 0,10 e 1,50.';
          return setErroCampo(el, '[data-mob-err-fd]', erroFd);
        }
        erroFd = '';
        return setErroCampo(el, '[data-mob-err-fd]', '');
      }
      var cField = el.getAttribute('data-d-com');
      if (cField === 'largura' || cField === 'comprimento') {
        var vM = parseDec(raw);
        if (!raw || !(vM > 0)) {
          return setErroCampo(el, '[data-mob-err="' + cField + '"]', 'Informe uma medida maior que zero.');
        }
        return setErroCampo(el, '[data-mob-err="' + cField + '"]', '');
      }
      var tField = el.getAttribute('data-d-tue');
      if (tField === 'w') {
        var vw = parseDec(raw);
        if (!raw || !(vw > 0)) {
          return setErroCampo(el, '[data-mob-err="w"]', 'Informe potência maior que zero.');
        }
        return setErroCampo(el, '[data-mob-err="w"]', '');
      }
      if (tField === 'qtd') {
        var vq = parseInt(raw, 10);
        if (!raw || !(vq >= 1)) {
          return setErroCampo(el, '[data-mob-err="qtd"]', 'Mínimo 1 unidade.');
        }
        return setErroCampo(el, '[data-mob-err="qtd"]', '');
      }
      if (tField === 'fp') {
        var vfp = parseDec(raw);
        if (!raw || !(vfp >= 0.5 && vfp <= 1.0)) {
          return setErroCampo(el, '[data-mob-err="fp"]', 'Use entre 0,50 e 1,00.');
        }
        return setErroCampo(el, '[data-mob-err="fp"]', '');
      }
      return true;
    }

    host.addEventListener('focusout', function (e) {
      var el = e.target;
      if (!el || el.tagName !== 'INPUT') return;
      validarCampoNumerico(el);
    });

    host.addEventListener('input', function (e) {
      var el = e.target;
      var proj = opts.getProjeto();
      if (!proj) return;

      if (el.hasAttribute('data-mob-proj-nome')) {
        proj.entrada.parametros.nome = el.value;
        opts.onMutate();
        return;
      }
      if (el.hasAttribute('data-mob-proj-fd')) {
        var rawFd = String(el.value || '').trim();
        if (!rawFd) {
          erroFd = '';
          setErroCampo(el, '[data-mob-err-fd]', '');
          return;
        }
        var vFd = parseDec(rawFd);
        if (isFinite(vFd) && vFd >= 0.1 && vFd <= 1.5) {
          erroFd = '';
          setErroCampo(el, '[data-mob-err-fd]', '');
          proj.entrada.parametros.fatorDemanda = vFd;
          opts.onMutate();
          atualizarChip(opts.getResultado());
        }
        return;
      }

      var cField = el.getAttribute('data-d-com');
      if (cField && drawer && drawer.tipo === 'comodo') {
        var c = proj.entrada.comodos[drawer.idx];
        if (!c) return;
        if (cField === 'nome') {
          c.nome = el.value;
        } else if (cField === 'largura' || cField === 'comprimento') {
          var rawM = String(el.value || '').trim();
          if (!rawM) {
            setErroCampo(el, '[data-mob-err="' + cField + '"]', '');
            return;
          }
          var vM = parseDec(rawM);
          if (!(vM > 0)) return;
          setErroCampo(el, '[data-mob-err="' + cField + '"]', '');
          c[cField] = vM;
        } else if (cField === 'tugsManual') {
          var rawT = el.value.trim();
          c.tugsManual = rawT === '' ? '' : Math.max(0, parseInt(rawT, 10) || 0);
        }
        opts.onMutate();
        var rc = M.calcularComodo(c);
        var liveC = host.querySelector('[data-mob-com-live]');
        if (liveC) liveC.innerHTML = 'Área: <b>' + fmtBR(rc.area, 2) + ' m²</b> • Ilum: <b>' + fmtBR(rc.ilumVA, 0) + ' VA</b> • TUGs: <b>' + rc.qtdTugs + ' (' + fmtBR(rc.tugVA, 0) + ' VA)</b>';
        atualizarChip(opts.getResultado());
        return;
      }

      var tField = el.getAttribute('data-d-tue');
      if (tField && drawer && drawer.tipo === 'tue') {
        var t = proj.entrada.tues[drawer.idx];
        if (!t) return;
        if (tField === 'nome') {
          t.nome = el.value;
        } else if (tField === 'w') {
          var rawW = String(el.value || '').trim();
          if (!rawW) { setErroCampo(el, '[data-mob-err="w"]', ''); return; }
          var vw = parseDec(rawW);
          if (!(vw > 0)) return;
          setErroCampo(el, '[data-mob-err="w"]', '');
          t.w = vw;
        } else if (tField === 'qtd') {
          var rawQ = String(el.value || '').trim();
          if (!rawQ) { setErroCampo(el, '[data-mob-err="qtd"]', ''); return; }
          var vq = parseInt(rawQ, 10);
          if (!(vq >= 1)) return;
          setErroCampo(el, '[data-mob-err="qtd"]', '');
          t.qtd = vq;
        } else if (tField === 'fp') {
          var rawFp = String(el.value || '').trim();
          if (!rawFp) { setErroCampo(el, '[data-mob-err="fp"]', ''); return; }
          var vfp = parseDec(rawFp);
          if (!(vfp >= 0.5 && vfp <= 1.0)) return;
          setErroCampo(el, '[data-mob-err="fp"]', '');
          t.fp = vfp;
        }
        opts.onMutate();
        var vaL = M.calcularVaTue(t);
        var liveT = host.querySelector('[data-mob-tue-live]');
        if (liveT) liveT.innerHTML = 'Potência aparente: <b>' + fmtBR(vaL, 0) + ' VA</b>';
        atualizarChip(opts.getResultado());
      }
    });

    host.addEventListener('change', function (e) {
      var el = e.target;
      var proj = opts.getProjeto();
      if (!proj || !drawer) return;
      if (el.getAttribute('data-d-com') === 'tipo' && drawer.tipo === 'comodo') {
        var c = proj.entrada.comodos[drawer.idx];
        if (!c) return;
        c.tipo = el.value;
        opts.onMutate();
        var rc = M.calcularComodo(c);
        var liveC = host.querySelector('[data-mob-com-live]');
        if (liveC) liveC.innerHTML = 'Área: <b>' + fmtBR(rc.area, 2) + ' m²</b> • Ilum: <b>' + fmtBR(rc.ilumVA, 0) + ' VA</b> • TUGs: <b>' + rc.qtdTugs + ' (' + fmtBR(rc.tugVA, 0) + ' VA)</b>';
        atualizarChip(opts.getResultado());
      } else if (el.getAttribute('data-d-tue') === 'comodo' && drawer.tipo === 'tue') {
        var t = proj.entrada.tues[drawer.idx];
        if (!t) return;
        if (el.value) t.comodo = el.value;
        else delete t.comodo;
        opts.onMutate();
      }
    });

    if (typeof window !== 'undefined') {
      var onViewportChange = function () {
        var eraAtivo = modal.classList.contains('dem-mob-ativo');
        aplicarModoModal();
        var agoraAtivo = modal.classList.contains('dem-mob-ativo');
        var ativoEl = typeof document !== 'undefined' ? document.activeElement : null;
        var focoEmCampo = !!(ativoEl && host.contains(ativoEl) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ativoEl.tagName));
        if (focoEmCampo) return;
        if (agoraAtivo && (!eraAtivo || !host.innerHTML)) render();
      };
      window.addEventListener('resize', onViewportChange);
      window.addEventListener('orientationchange', onViewportChange);
    }

    return {
      render: render,
      atualizarChip: atualizarChip,
      irParaEtapa: function (n) { etapaAtual = n; drawer = null; render(); },
      resetarNavegacao: function () { etapaAtual = 0; drawer = null; erroFd = ''; render(); }
    };
  }

  root.DemandaMobileWizard = {
    criar: criarWizardMobile
  };
})(typeof window !== 'undefined' ? window : globalThis);
