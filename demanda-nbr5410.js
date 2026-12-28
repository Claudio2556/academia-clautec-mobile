/* ============================================================================
 * demanda-nbr5410.js — Adaptador de Interface (DOM / Storage) para o Projeto Elétrico
 * Escopo Fase 1.1: Monofásico 220 V (F+N) — delega modelagem e cálculo puro
 * a ProjetoEletricoModelo.
 * ========================================================================== */
(function (root) {
  'use strict';

  var M = root.ProjetoEletricoModelo;
  if (!M) {
    throw new Error('ProjetoEletricoModelo deve ser carregado antes de demanda-nbr5410.js');
  }

  var TIPOS_COMODO = M.TIPOS_COMODO;
  var PRESETS_TUE = M.PRESETS_TUE;

  function fmtBR(n, dec) {
    return Number(n || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: dec || 0,
      maximumFractionDigits: dec || 0
    });
  }

  /* ========================== PERSISTÊNCIA (v2 com migração) ============== */
  var ESTADO_STORAGE_KEY = 'clautec_demanda_estado_v1';
  var ULTIMO_PROJETO_KEY = 'clautec_demanda_ultimo_projeto_v1';
  var BACKUP_MIGRACAO_KEY = 'clautec_demanda_backup_migracao_v1';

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

  function salvarBackupPreMigracao(raw) {
    if (!raw || typeof raw !== 'string') return;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(BACKUP_MIGRACAO_KEY, raw);
    } catch (_) {}
  }

  function carregarEstadoSalvo() {
    var raw = lerChaveStorage(ESTADO_STORAGE_KEY);
    if (raw) salvarBackupPreMigracao(raw);
    return M.migrarProjeto(raw);
  }

  function carregarUltimoProjeto() {
    var raw = lerChaveStorage(ULTIMO_PROJETO_KEY);
    if (raw) salvarBackupPreMigracao(raw);
    return M.migrarProjeto(raw);
  }

  function carregarBackupMigracao() {
    return M.migrarProjeto(lerChaveStorage(BACKUP_MIGRACAO_KEY));
  }

  function carregarEstadoInicial() {
    return carregarUltimoProjeto() || carregarEstadoSalvo() || carregarBackupMigracao() || M.exemploCasa5945();
  }

  function obterLayoutAtualPlanta(rOpcional) {
    try {
      if (root.PlantaDemandaLayout && typeof root.PlantaDemandaLayout.exportar === 'function') {
        return root.PlantaDemandaLayout.exportar(rOpcional);
      }
    } catch (_) {}
    return null;
  }

  function salvarEstadoSalvo(projeto) {
    var norm = M.migrarProjeto(projeto);
    if (!norm) return false;
    var lay = norm.layout || obterLayoutAtualPlanta();
    var limpo = M.criarProjeto(norm.entrada, lay, norm.salvoEm);
    var raw;
    try { raw = JSON.stringify(limpo); } catch (_) { return false; }
    return gravarChaveStorage(ESTADO_STORAGE_KEY, raw);
  }

  function salvarUltimoProjeto(projeto) {
    var norm = M.migrarProjeto(projeto);
    if (!norm) return null;
    var lay = obterLayoutAtualPlanta() || norm.layout || null;
    var payload = M.criarProjeto(norm.entrada, lay, formatarIsoLocal(new Date()));
    var raw;
    try { raw = JSON.stringify(payload); } catch (_) { return null; }
    gravarChaveStorage(ULTIMO_PROJETO_KEY, raw);
    gravarChaveStorage(ESTADO_STORAGE_KEY, raw);
    salvarBackupPreMigracao(raw);
    return payload;
  }

  /* ========================== INTERFACE DOM =============================== */
  function initUI() {
    if (typeof document === 'undefined') return;
    var cursoParam = '';
    try {
      cursoParam = (typeof location !== 'undefined' && location.search)
        ? (new URLSearchParams(location.search).get('curso') || '').toLowerCase()
        : '';
    } catch (_) {}
    if (cursoParam === 'lavadora') {
      if (document.body) document.body.classList.add('curso-lavadora');
      var btnDemLav = document.getElementById('btn-demanda');
      if (btnDemLav && btnDemLav.parentNode) btnDemLav.parentNode.removeChild(btnDemLav);
      return;
    }
    var modal = document.getElementById('modal-demanda');
    if (!modal) return;

    var projeto = carregarEstadoInicial();
    var avisoMigracaoPendente = projeto.migracaoAviso || null;
    var ultimoResultado = null;
    var mobWizard = null;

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
    var btnExportar = document.getElementById('dem-exportar');
    var btnImportar = document.getElementById('dem-importar');
    var inputImportarArq = document.getElementById('dem-importar-arquivo');
    var btnLimpar = document.getElementById('dem-limpar');
    var btnAddCom = document.getElementById('dem-add-comodo');
    var btnAddTue = document.getElementById('dem-add-tue');
    var selPresetTue = document.getElementById('dem-preset-tue');
    var btnCopiar = document.getElementById('dem-copiar');
    var btnImprimir = document.getElementById('dem-imprimir');
    var btnImprimirTudo = document.getElementById('dem-imprimir-tudo');
    var toastDem = document.getElementById('dem-toast');

    function avisar(msg) {
      if (!toastDem && modal) {
        toastDem = document.createElement('div');
        toastDem.id = 'dem-toast';
        toastDem.className = 'dem-toast no-print';
        toastDem.setAttribute('role', 'status');
        modal.appendChild(toastDem);
      }
      if (!toastDem) return;
      toastDem.textContent = msg;
      toastDem.classList.add('vis');
      clearTimeout(avisar._t);
      avisar._t = setTimeout(function () { toastDem.classList.remove('vis'); }, 3500);
    }

    function escapeAttr(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    }

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
      projeto.entrada.comodos.forEach(function (c, idx) {
        var r = M.calcularComodo(c);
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
      if (!projeto.entrada.tues.length) {
        var emptyTr = document.createElement('tr');
        emptyTr.innerHTML = '<td colspan="6" style="text-align:center;color:#94a3b8;padding:10px;">Nenhuma TUE adicionada (opcional: Chuveiro, Ar-Condicionado, Forno...).</td>';
        tbodyTue.appendChild(emptyTr);
        return;
      }
      projeto.entrada.tues.forEach(function (t, idx) {
        var va = M.calcularVaTue(t);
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

    function cardResumo(rotulo, valor, sub, extraCls) {
      return '<div class="dem-card ' + (extraCls || '') + '">' +
        '<div class="dem-card-lbl">' + rotulo + '</div>' +
        '<div class="dem-card-val">' + valor + '</div>' +
        '<div class="dem-card-sub">' + sub + '</div>' +
        '</div>';
    }

    function atualizarResultados() {
      var par = projeto.entrada.parametros;
      var parsedFd = parseFloat(String(elFd ? elFd.value : '').replace(',', '.'));
      par.fatorDemanda = (isFinite(parsedFd) && parsedFd > 0) ? parsedFd : 0.80;

      salvarEstadoSalvo(projeto);

      // Cálculo 100% puro
      var r = M.calcularProjeto(projeto);
      ultimoResultado = r;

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

      var tueRows = tbodyTue.querySelectorAll('tr');
      r.tues.forEach(function (lt, i) {
        var tr = tueRows[i];
        if (!tr) return;
        var cell = tr.querySelector('[data-cell="tueva"]');
        if (cell) cell.textContent = fmtBR(lt.va, 0) + ' VA';
      });

      var subCorrente = r.foraDoMonofasico
        ? '⚠️ Fora do padrão monofásico (máx. 40 A)'
        : ('Disjuntor NBR: ' + r.disjGeral + ' A (1P)');

      boxResumo.innerHTML =
        cardResumo('Área Total', fmtBR(r.areaTotal, 2) + ' m²', projeto.entrada.comodos.length + ' cômodo(s)') +
        cardResumo('Iluminação', fmtBR(r.totalIlum, 0) + ' VA', 'Cabo mín. 1,5 mm²') +
        cardResumo('TUGs', fmtBR(r.totalTugVA, 0) + ' VA', r.totalTugQtd + ' ponto(s) • 2,5 mm²') +
        cardResumo('TUEs', fmtBR(r.totalTueVA, 0) + ' VA', projeto.entrada.tues.length + ' equip. • ' + fmtBR(r.totalTueW, 0) + ' W') +
        cardResumo('Potência Instalada', fmtBR(r.potenciaInstalada, 0) + ' VA', 'Demanda: ' + fmtBR(r.demandaVA, 0) + ' VA (FD global didático ' + fmtBR(r.fatorDemanda, 2) + ')', 'destaque') +
        cardResumo('Corrente Geral (Ib)', fmtBR(r.ibGeral, 1) + ' A', subCorrente, 'destaque');

      var avisoMigHtml = avisoMigracaoPendente
        ? '<div data-migracao-aviso style="margin-bottom:6px;padding:6px 10px;border-radius:6px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.45);color:#fde68a;">ℹ️ ' + escapeHtml(avisoMigracaoPendente) + '</div>'
        : '';

      if (r.foraDoMonofasico) {
        boxEnel.innerHTML = avisoMigHtml +
          '<div data-fora-monofasico="1" style="padding:8px 10px;border-radius:6px;background:rgba(239,68,68,0.18);border:1px solid rgba(239,68,68,0.55);color:#fecaca;">' +
          '<strong>⚠️ FORA DO PADRÃO MONOFÁSICO (Enel Ceará — Teto 40 A / 10 mm²):</strong> ' +
          escapeHtml(r.avisoMonofasico) +
          ' <br><span style="font-size:11.5px;color:#fca5a5;">Os circuitos abaixo continuam calculados para você identificar onde está o peso da carga.</span></div>';
      } else {
        boxEnel.innerHTML = avisoMigHtml +
          '<div><strong>⚡ Padrão de Entrada (Enel Ceará):</strong> ' + escapeHtml(r.enel.tipo) +
          ' • Disjuntor Entrada: <b>' + r.enel.disjEnel + ' A (1P)</b>' +
          ' • Fase: <b>' + r.enel.fase + ' mm²</b>' +
          ' • Neutro: <b>' + r.enel.neutro + ' mm²</b>' +
          ' • Terra (PE): <b>mín. ' + r.enel.terra + ' mm²</b></div>' +
          '<div><strong>🛡️ Proteção Obrigatória no QDC:</strong> IDR <b>' + escapeHtml(r.idr) + '</b> (áreas molhadas) + DPS <b>' + escapeHtml(r.dps) + '</b></div>';
      }

      tbodyCirc.innerHTML = '';
      if (!r.circuitos.length) {
        tbodyCirc.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:10px;">Adicione cômodos ou TUEs para gerar os circuitos.</td></tr>';
      } else {
        r.circuitos.forEach(function (c) {
          var tr = document.createElement('tr');
          var motivoHtml = c.motivoDisjuntor
            ? '<div style="font-size:10px;color:#94a3b8;font-weight:400;">' + escapeHtml(c.motivoDisjuntor) + '</div>'
            : '';
          tr.innerHTML =
            '<td class="mono"><b>C' + c.num + '</b></td>' +
            '<td>' + escapeHtml(c.nome) + (c.idr ? ' <span class="dem-tag-idr">IDR</span>' : '') + '</td>' +
            '<td class="mono">' + fmtBR(c.va, 0) + ' VA</td>' +
            '<td class="mono">' + fmtBR(c.ib, 1) + ' A</td>' +
            '<td class="mono">' + String(c.cabo).replace('.', ',') + ' mm²</td>' +
            '<td class="mono"><b>' + c.disj + ' A</b> (Curva ' + c.curva + ')' + motivoHtml + '</td>';
          tbodyCirc.appendChild(tr);
        });
      }

      if (typeof root.renderizarPlantaEUnifilar === 'function') {
        try {
          root.renderizarPlantaEUnifilar(r);
        } catch (errPlanta) {
          var ctxComodos = (projeto && projeto.entrada && Array.isArray(projeto.entrada.comodos))
            ? projeto.entrada.comodos.map(function (c) { return (c.nome || c.tipo) + '(' + c.largura + 'x' + c.comprimento + ')'; }).join(', ')
            : 'sem-comodos';
          if (typeof console !== 'undefined' && console.error) {
            console.error('[DemandaNBR5410] Falha em renderizarPlantaEUnifilar(r) | comodos=[' + ctxComodos + '] | layout=' + (projeto && projeto.layout ? 'presente' : 'null'), errPlanta);
          }
          avisar('⚠️ Planta temporariamente indisponível para estes dados. Confira as medidas dos cômodos.');
        }
      }
      if (mobWizard) mobWizard.atualizarChip(r);

      // qdc-studio-estudo segue com cálculo antigo até a Fase 7
      var qdgFrame = document.getElementById('dem-qdg-studio-frame');
      if (qdgFrame && qdgFrame.contentWindow && !initUI._silenciarPostQdg) {
        try {
          qdgFrame.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: r }, '*');
        } catch (_) {}
      }
      if (!initUI._qdgEmbedLigado) {
        initUI._qdgEmbedLigado = true;
        window.addEventListener('message', function (ev) {
          if (ev && ev.data && ev.data.type === 'QDG_IFRAME_PRONTO') {
            var frP = document.getElementById('dem-qdg-studio-frame');
            if (frP && frP.contentWindow && ultimoResultado) {
              try {
                frP.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: ultimoResultado }, '*');
              } catch (_) {}
            }
          } else if (ev && ev.data && ev.data.type === 'QDG_TAMANHO_QUADRO') {
            var capNovo = parseInt(ev.data.capacidadeModulos, 10);
            if ([12, 16, 24, 36].indexOf(capNovo) >= 0 && projeto && projeto.entrada && projeto.entrada.parametros) {
              if (projeto.entrada.parametros.quadroModulos !== capNovo) {
                projeto.entrada.parametros.quadroModulos = capNovo;
                salvarEstadoSalvo(projeto);
                initUI._silenciarPostQdg = true;
                try {
                  atualizarResultados();
                } finally {
                  initUI._silenciarPostQdg = false;
                }
              }
            }
          }
        });
        if (qdgFrame) {
          qdgFrame.addEventListener('load', function () {
            if (ultimoResultado && qdgFrame.contentWindow) {
              try {
                qdgFrame.contentWindow.postMessage({ type: 'QDG_APLICAR_DEMANDA', dados: ultimoResultado }, '*');
              } catch (_) {}
            }
          });
        }
      }
    }

    function sincronizarCamposTopo() {
      if (elFd) elFd.value = Number(projeto.entrada.parametros.fatorDemanda || 0.80).toFixed(2);
    }

    function renderTudo() {
      sincronizarCamposTopo();
      renderComodos();
      renderTues();
      atualizarResultados();
      if (mobWizard) mobWizard.render();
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

    function liberarOrientacaoTela() {
      try {
        if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.unlock === 'function') {
          screen.orientation.unlock();
        }
      } catch (_) {}
      try {
        if (typeof document !== 'undefined' && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(function () {});
        }
      } catch (_) {}
    }

    function abrirModal() {
      liberarOrientacaoTela();
      var tipPaisagem = document.getElementById('clautec-landscape-tip');
      if (tipPaisagem) tipPaisagem.remove();
      if (mobWizard && typeof mobWizard.resetarNavegacao === 'function') {
        mobWizard.resetarNavegacao();
      }
      document.body.classList.add('demanda-aberta');
      document.body.classList.remove('ferramentas-abertas');
      var bfDem = document.getElementById('btn-ferr');
      if (bfDem) bfDem.setAttribute('aria-expanded', 'false');
      atualizarBarraUltimoProjeto();
      renderTudo();
      modal.classList.add('aberto');
      if (avisoMigracaoPendente) avisar('ℹ️ ' + avisoMigracaoPendente);
      if (btnFechar && !(typeof window !== 'undefined' && window.innerWidth <= 767)) btnFechar.focus();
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

    tbodyCom.addEventListener('input', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      var coms = projeto.entrada.comodos;
      if (isNaN(i) || !coms[i]) return;
      if (el.classList.contains('dem-nome')) coms[i].nome = el.value;
      else if (el.classList.contains('dem-larg')) coms[i].largura = el.value;
      else if (el.classList.contains('dem-comp')) coms[i].comprimento = el.value;
      else if (el.classList.contains('dem-tugs')) coms[i].tugsManual = el.value;
      atualizarResultados();
    });

    tbodyCom.addEventListener('change', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      var coms = projeto.entrada.comodos;
      if (isNaN(i) || !coms[i]) return;
      if (el.classList.contains('dem-tipo')) {
        coms[i].tipo = el.value;
        atualizarResultados();
      }
    });

    tbodyCom.addEventListener('click', function (e) {
      var del = e.target.getAttribute('data-del-com');
      if (del !== null) {
        projeto.entrada.comodos.splice(parseInt(del, 10), 1);
        renderComodos();
        atualizarResultados();
      }
    });

    tbodyTue.addEventListener('input', function (e) {
      var el = e.target;
      var i = parseInt(el.getAttribute('data-i'), 10);
      var tues = projeto.entrada.tues;
      if (isNaN(i) || !tues[i]) return;
      if (el.classList.contains('dem-tue-nome')) tues[i].nome = el.value;
      else if (el.classList.contains('dem-tue-qtd')) tues[i].qtd = el.value;
      else if (el.classList.contains('dem-tue-w')) tues[i].w = el.value;
      else if (el.classList.contains('dem-tue-fp')) tues[i].fp = el.value;
      atualizarResultados();
    });

    tbodyTue.addEventListener('click', function (e) {
      var del = e.target.getAttribute('data-del-tue');
      if (del !== null) {
        projeto.entrada.tues.splice(parseInt(del, 10), 1);
        renderTues();
        atualizarResultados();
      }
    });

    if (elFd) elFd.addEventListener('input', atualizarResultados);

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
      var salvo = salvarUltimoProjeto(projeto);
      avisoMigracaoPendente = null;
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

    var ultimoAvisoImportacaoLayoutVazio = false;

    function importarProjetoExterno(dadosBrutos) {
      ultimoAvisoImportacaoLayoutVazio = false;
      var parsed = dadosBrutos;
      if (typeof parsed === 'string') {
        try { parsed = JSON.parse(parsed); } catch (_) { return false; }
      }
      if (!parsed || typeof parsed !== 'object') return false;
      var norm = M.migrarProjeto(parsed);
      if (!norm || !norm.entrada || !Array.isArray(norm.entrada.comodos)) return false;
      var layBruto = norm.layout || parsed.layout || null;
      if (norm.entrada.comodos.length > 0 && (!layBruto || !Array.isArray(layBruto.comodos) || layBruto.comodos.length === 0)) {
        ultimoAvisoImportacaoLayoutVazio = true;
      }
      // Backup do estado anterior antes de importar
      var antRaw = lerChaveStorage(ULTIMO_PROJETO_KEY) || lerChaveStorage(ESTADO_STORAGE_KEY);
      if (antRaw) salvarBackupPreMigracao(antRaw);
      projeto = M.criarProjeto(norm.entrada, layBruto, formatarIsoLocal(new Date()));
      avisoMigracaoPendente = null;
      if (parsed.pranchaMeta && typeof localStorage !== 'undefined') {
        try { localStorage.setItem('clautec_prancha_meta_v1', JSON.stringify(parsed.pranchaMeta)); } catch (_) {}
      }
      renderTudo();
      if (projeto.layout && root.PlantaDemandaLayout && typeof root.PlantaDemandaLayout.aplicar === 'function') {
        try {
          root.PlantaDemandaLayout.aplicar(ultimoResultado, projeto.layout);
          if (typeof root.PlantaDemandaLayout.salvar === 'function') {
            root.PlantaDemandaLayout.salvar(ultimoResultado);
          }
          atualizarResultados();
        } catch (_) {}
      }
      salvarUltimoProjeto(projeto);
      atualizarBarraUltimoProjeto();
      return true;
    }

    if (btnExportar) btnExportar.addEventListener('click', function () {
      // Força sincronização do cálculo e da planta antes de montar o JSON (mesmo sem abrir a aba da planta)
      atualizarResultados();
      var qtdComodosEntrada = (projeto && projeto.entrada && Array.isArray(projeto.entrada.comodos)) ? projeto.entrada.comodos.length : 0;
      var layExp = obterLayoutAtualPlanta(ultimoResultado);
      if (qtdComodosEntrada > 0 && (!layExp || !Array.isArray(layExp.comodos) || layExp.comodos.length === 0)) {
        if (projeto && projeto.layout && Array.isArray(projeto.layout.comodos) && projeto.layout.comodos.length > 0) {
          layExp = projeto.layout;
        }
      }
      // Trava de segurança: nunca gera arquivo incompleto calado se houver cômodos na entrada
      if (qtdComodosEntrada > 0 && (!layExp || !Array.isArray(layExp.comodos) || layExp.comodos.length === 0)) {
        avisar('⚠️ Exportação bloqueada: a planta dos cômodos não foi sincronizada. Abra a planta, confira o desenho e tente exportar de novo.');
        return;
      }
      var pranchaMeta = null;
      try {
        var rawPm = typeof localStorage !== 'undefined' ? localStorage.getItem('clautec_prancha_meta_v1') : null;
        if (rawPm) pranchaMeta = JSON.parse(rawPm);
      } catch (_) {}
      var pacote = {
        schemaVersion: 2,
        tipo: 'clautec-projeto-eletrico',
        exportadoEm: formatarIsoLocal(new Date()),
        entrada: projeto.entrada,
        layout: layExp,
        pranchaMeta: pranchaMeta
      };
      var jsonTxt = JSON.stringify(pacote, null, 2);
      var blob = new Blob([jsonTxt], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var dtStr = formatarIsoLocal(new Date()).slice(0, 10);
      a.href = url;
      a.download = 'projeto-eletrico-clautec-' + dtStr + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 1500);
      avisar('⬇ Projeto exportado em arquivo (.json) com planta e medidas!');
    });

    if (btnImportar && inputImportarArq) {
      btnImportar.addEventListener('click', function () {
        inputImportarArq.value = '';
        inputImportarArq.click();
      });
      inputImportarArq.addEventListener('change', function () {
        var arq = inputImportarArq.files && inputImportarArq.files[0];
        if (!arq) return;
        var reader = new FileReader();
        reader.onload = function () {
          var okImp = importarProjetoExterno(String(reader.result || ''));
          if (okImp) {
            if (ultimoAvisoImportacaoLayoutVazio) {
              avisar('⚠️ Projeto importado (' + projeto.entrada.comodos.length + ' cômodos), mas o arquivo veio sem o desenho salvo dos cômodos (layout vazio). A planta foi remontada no padrão — confira portas, interruptores e medidas antes de gerar a prancha.');
            } else {
              avisar('✅ Projeto importado e salvo com sucesso (' + projeto.entrada.comodos.length + ' cômodos)!');
            }
          } else {
            avisar('⚠️ Arquivo inválido. Selecione um arquivo .json exportado do Projeto Elétrico Clautec.');
          }
        };
        reader.readAsText(arq, 'utf-8');
      });
    }

    if (btnExemplo) btnExemplo.addEventListener('click', function () {
      var msgConf = 'Carregar o exemplo da Casa 59,45 m²? Seu último projeto salvo será mantido e você pode voltar para ele depois.';
      if (typeof window !== 'undefined' && typeof window.confirm === 'function' && !window.confirm(msgConf)) {
        return;
      }
      projeto = M.exemploCasa5945();
      avisoMigracaoPendente = null;
      salvarEstadoSalvo(projeto);
      renderTudo();
      atualizarBarraUltimoProjeto();
      avisar('✅ Exemplo carregado (Casa 59,45 m² • 220 V F+N • FD global didático ' + fmtBR(projeto.entrada.parametros.fatorDemanda, 2) + ').');
    });

    if (btnLimpar) btnLimpar.addEventListener('click', function () {
      projeto = M.criarProjeto({ parametros: { fatorDemanda: 0.80 }, comodos: [], tues: [] }, null, null);
      avisoMigracaoPendente = null;
      renderTudo();
      atualizarBarraUltimoProjeto();
      avisar('🗑 Formulário limpo (último projeto salvo preservado).');
    });

    if (btnAddCom) btnAddCom.addEventListener('click', function () {
      var coms = projeto.entrada.comodos;
      coms.push({ nome: 'Cômodo ' + (coms.length + 1), tipo: 'quarto', largura: 3, comprimento: 3, tugsManual: '' });
      renderComodos();
      atualizarResultados();
    });

    if (btnAddTue) btnAddTue.addEventListener('click', function () {
      var idx = parseInt(selPresetTue.value, 10) || 0;
      var p = PRESETS_TUE[idx] || PRESETS_TUE[0];
      projeto.entrada.tues.push({
        nome: p.nome === 'Personalizado' ? 'Equipamento' : p.nome,
        qtd: 1,
        w: p.w,
        fp: p.fp
      });
      renderTues();
      atualizarResultados();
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

    function copiarResumoAtual() {
      if (!ultimoResultado) return;
      var txt = root.DemandaNBR5410.gerarTextoResumo(ultimoResultado);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          avisar('📋 Resumo técnico copiado!');
        }, function () {
          copiarFallback(txt);
        });
      } else {
        copiarFallback(txt);
      }
    }

    if (btnCopiar) btnCopiar.addEventListener('click', copiarResumoAtual);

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

    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('aberto')) return;
      if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') {
        e.preventDefault();
        e.stopImmediatePropagation();
        fecharModal();
      }
    }, true);

    if (root.DemandaMobileWizard && typeof root.DemandaMobileWizard.criar === 'function') {
      mobWizard = root.DemandaMobileWizard.criar({
        getProjeto: function () { return projeto; },
        getResultado: function () { return ultimoResultado; },
        getAvisoMigracao: function () { return avisoMigracaoPendente; },
        onMutate: function () {
          sincronizarCamposTopo();
          renderComodos();
          renderTues();
          atualizarResultados();
        },
        onCopiar: copiarResumoAtual
      });
    }

    popularPresetsTue();
    atualizarBarraUltimoProjeto();
    renderTudo();

    root.DemandaNBR5410.abrir = abrirModal;
    root.DemandaNBR5410.fechar = fecharModal;
    root.DemandaNBR5410.estaAberta = function () { return modal.classList.contains('aberto'); };
    root.DemandaNBR5410.recalcular = function () {
      renderComodos();
      atualizarResultados();
      if (mobWizard) mobWizard.render();
    };
    root.DemandaNBR5410.atualizarComodo = function (idx, patch) {
      var coms = projeto && projeto.entrada && projeto.entrada.comodos;
      if (!coms || !coms[idx] || !patch) return false;
      if (patch.largura !== undefined) coms[idx].largura = patch.largura;
      if (patch.comprimento !== undefined) coms[idx].comprimento = patch.comprimento;
      if (patch.nome !== undefined) coms[idx].nome = patch.nome;
      if (patch.tugsManual !== undefined) coms[idx].tugsManual = patch.tugsManual;
      if (patch.ilumManual !== undefined) coms[idx].ilumManual = patch.ilumManual;
      renderComodos();
      atualizarResultados();
      if (mobWizard) mobWizard.render();
      return true;
    };
    root.DemandaNBR5410.adicionarTue = function (tueObj) {
      if (!projeto || !projeto.entrada || !Array.isArray(projeto.entrada.tues) || !tueObj) return -1;
      projeto.entrada.tues.push(tueObj);
      var idxNovo = projeto.entrada.tues.length - 1;
      renderTues();
      atualizarResultados();
      if (mobWizard) mobWizard.render();
      return idxNovo;
    };
    root.DemandaNBR5410.removerTue = function (idx) {
      if (!projeto || !projeto.entrada || !Array.isArray(projeto.entrada.tues)) return false;
      if (idx < 0 || idx >= projeto.entrada.tues.length) return false;
      projeto.entrada.tues.splice(idx, 1);
      renderTues();
      atualizarResultados();
      if (mobWizard) mobWizard.render();
      return true;
    };
    root.DemandaNBR5410.importarProjetoJson = function (dados) {
      return importarProjetoExterno(dados);
    };
  }

  function gerarTextoResumoCompleto(r, roteamentoOpcional) {
    var base = M.gerarTextoResumo(r);
    var rot = roteamentoOpcional || (root.__plantaDemanda && typeof root.__plantaDemanda.obterRoteamento === 'function' ? root.__plantaDemanda.obterRoteamento() : null);
    var bloco = (rot && root.ProjetoEletricoRoteamento && typeof root.ProjetoEletricoRoteamento.formatarBlocoQuantitativo === 'function')
      ? root.ProjetoEletricoRoteamento.formatarBlocoQuantitativo(rot)
      : '';
    return bloco ? (base + '\n' + bloco) : base;
  }

  root.DemandaNBR5410 = {
    calcularComodo: M.calcularComodo,
    calcularProjeto: M.calcularProjeto,
    exemploCasa5945: M.exemploCasa5945,
    migrarProjeto: M.migrarProjeto,
    gerarTextoResumo: gerarTextoResumoCompleto
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
    else initUI();
  }
})(typeof window !== 'undefined' ? window : globalThis);
