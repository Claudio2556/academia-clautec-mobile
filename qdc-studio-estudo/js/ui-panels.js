/* =============================================================================
   ui-panels.js — Controladores dos Painéis Laterais, Inspetor e Modais
   - ComponentLibrary (painel esquerdo com busca, filtro e clique para adicionar)
   - InspectorPanel (KPIs ao vivo, barras F1/F2, lista de circuitos e editor)
   - Modais de Verificação NBR 5410 e Orçamento (BOM)
   ============================================================================= */
(function (root) {
  'use strict';

  function fmt(v, d) { return Number(v || 0).toFixed(d).replace('.', ','); }

  function thumbSvg(item) {
    if (item.tipo === 'dps') {
      return '<svg width="36" height="44" viewBox="0 0 36 44"><rect x="6" y="2" width="24" height="40" rx="3" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2"/><rect x="12" y="14" width="12" height="7" rx="1.5" fill="#22c55e" stroke="#fff" stroke-width="0.8"/><text x="18" y="33" text-anchor="middle" fill="#fff" font-size="6.5" font-weight="800">DPS</text></svg>';
    }
    if (item.tipo === 'dr') {
      return '<svg width="42" height="44" viewBox="0 0 42 44"><rect x="2" y="2" width="38" height="40" rx="3" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/><rect x="24" y="9" width="10" height="7" rx="1.5" fill="#2563eb"/><rect x="7" y="23" width="28" height="10" rx="2" fill="#2563eb"/><text x="21" y="30" text-anchor="middle" fill="#fff" font-size="6" font-weight="800">IDR</text></svg>';
    }
    if (item.tipo === 'barramento') {
      var col = item.papel === 'terra' ? '#16a34a' : '#2563eb';
      return '<svg width="44" height="44" viewBox="0 0 44 44"><rect x="2" y="15" width="40" height="14" rx="3" fill="' + col + '"/><rect x="7" y="18" width="30" height="8" rx="1" fill="#eab308"/><circle cx="12" cy="22" r="2" fill="#fef08a"/><circle cx="22" cy="22" r="2" fill="#fef08a"/><circle cx="32" cy="22" r="2" fill="#fef08a"/></svg>';
    }
    var w = item.polos === 3 ? 40 : (item.polos === 2 ? 32 : 22);
    var x0 = (44 - w) / 2;
    return '<svg width="44" height="44" viewBox="0 0 44 44"><rect x="' + x0 + '" y="2" width="' + w + '" height="40" rx="2.5" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/><rect x="' + (x0 + 3) + '" y="22" width="' + (w - 6) + '" height="10" rx="2" fill="#dc2626"/><text x="22" y="15" text-anchor="middle" fill="#0f172a" font-size="7" font-weight="800">C' + item.In + '</text></svg>';
  }

  function renderLibrary(container, searchTxt, catFilter, onAddComponent) {
    var q = (searchTxt || '').trim().toLowerCase();
    var lista = root.QDGModel.COMPONENT_LIBRARY.filter(function (item) {
      var okCat = catFilter === 'all' || item.cat === catFilter;
      var okTxt = !q || item.nome.toLowerCase().indexOf(q) >= 0 || item.marca.toLowerCase().indexOf(q) >= 0;
      return okCat && okTxt;
    });

    var pill = document.getElementById('libCountPill');
    if (pill) pill.textContent = lista.length + ' peças';

    container.innerHTML = '';
    lista.forEach(function (item) {
      var card = document.createElement('button');
      card.className = 'lib-item';
      card.title = 'Clique para adicionar ' + item.nome + ' ao QDG';
      card.innerHTML =
        '<div class="lib-thumb">' + thumbSvg(item) + '</div>' +
        '<div class="lib-name">' + item.nome + '</div>' +
        '<div class="lib-sub">' + item.marca + ' · R$ ' + fmt(item.preco, 2) + '</div>';
      card.addEventListener('click', function () { onAddComponent(item); });
      container.appendChild(card);
    });
  }

  function renderInspector(projeto, sim, uiState, callbacks) {
    document.getElementById('inspBoardName').textContent = projeto.quadro.nome;
    document.getElementById('inspBoardSpec').textContent = projeto.quadro.modelo;
    document.getElementById('badgePecas').textContent = sim.totalPecas + ' peças';
    document.getElementById('badgeCircuitos').textContent = projeto.circuitos.length + ' circuitos';
    document.getElementById('badgeFios').textContent = sim.totalFios + ' fios';

    // Fase 6.4: Contador de módulos DIN usados e aviso de quadro lotado
    var cap = (root.QDGModel && typeof root.QDGModel.calcularCapacidadeModulos === 'function')
      ? root.QDGModel.calcularCapacidadeModulos(projeto)
      : null;
    var badgeMod = document.getElementById('badgeModulos');
    var alertaCap = document.getElementById('alertaCapacidadeQdg');
    if (cap && badgeMod) {
      badgeMod.textContent = cap.usadosTotal + ' de ' + cap.capacidadeTotal + ' módulos usados';
      badgeMod.style.background = cap.lotado ? '#fee2e2' : '#e0f2fe';
      badgeMod.style.color = cap.lotado ? '#b91c1c' : '#0369a1';
      badgeMod.style.borderColor = cap.lotado ? '#f87171' : '#7dd3fc';
      badgeMod.style.fontWeight = '800';
    }
    if (cap && alertaCap) {
      if (cap.lotado) {
        var fTxt = cap.faltamModulos === 1 ? 'falta 1 módulo' : ('faltam ' + cap.faltamModulos + ' módulos');
        alertaCap.textContent = '⚠️ Quadro lotado, ' + cap.usadosTotal + ' de ' + cap.capacidadeTotal + ' módulos (' + fTxt + ') — excedentes FORA não energizam. Use um quadro maior na obra.';
        alertaCap.style.display = 'block';
      } else if (cap.usadosTotal < cap.capacidadeTotal) {
        alertaCap.style.display = 'none';
      }
    }

    var stPill = document.getElementById('simStatusPill');
    stPill.textContent = sim.energizado ? 'Energizado' : 'Desligado';
    stPill.className = 'status-pill ' + (sim.energizado ? 'on' : 'off');

    document.getElementById('kpiPotencia').textContent = fmt(sim.potenciaTotalKw, 2) + ' kW';
    document.getElementById('kpiCorrente').textContent = fmt(sim.maiorFaseA, 1) + ' A';
    document.getElementById('kpiFp').textContent = fmt(sim.fpEstimado, 2);
    document.getElementById('lblDjGeral').textContent = 'disjuntor geral ' + sim.inGeral + ' A';

    var ehBif = String((projeto && projeto.quadro && projeto.quadro.sistema) || '').indexOf('2F') >= 0;
    document.getElementById('barF1').style.width = Math.min(100, sim.pctF1) + '%';
    document.getElementById('txtF1').textContent = sim.pctF1 + '% · ' + fmt(sim.correnteF1, 1) + ' A';
    var barF2El = document.getElementById('barF2');
    var txtF2El = document.getElementById('txtF2');
    var rowF2El = barF2El && barF2El.closest ? barF2El.closest('.phase-row') : (barF2El ? barF2El.parentNode.parentNode : null);
    if (rowF2El) rowF2El.style.display = ehBif ? '' : 'none';
    if (ehBif && barF2El && txtF2El) {
      barF2El.style.width = Math.min(100, sim.pctF2) + '%';
      txtF2El.textContent = sim.pctF2 + '% · ' + fmt(sim.correnteF2, 1) + ' A';
    }

    document.getElementById('lblCircCount').textContent = 'Circuitos (' + sim.circuitos.length + ')';
    document.getElementById('canvasStatus').textContent =
      (sim.energizado ? 'Quadro energizado' : 'Quadro desligado') +
      ' · ' + sim.cargasAtivas + ' carga(s) funcionando · consumo ' + fmt(sim.maiorFaseA, 1) + ' A';

    var list = document.getElementById('circuitList');
    list.innerHTML = '';
    sim.circuitos.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'circuit-row' +
        (uiState.selectedId === c.id ? ' selected' : '') +
        (c.sobrecarga ? ' overload' : '');
      var dotCls = c.sobrecarga ? 'trip' : (c.alimentado ? 'on' : 'off');
      var barCls = c.pctDisjuntor > 95 ? 'danger' : (c.pctDisjuntor > 70 ? 'warn' : '');
      var stTxt = c.foraDoQuadro ? 'FORA (não energizado)' : (c.sobrecarga ? 'Sobrecarga!' : (c.alimentado ? 'Funcionando' : 'Desligado'));
      row.innerHTML =
        '<div class="c-top">' +
          '<span class="c-name"><span class="dot ' + dotCls + '"></span>' + c.id + ' ' + c.nome + '</span>' +
          '<span class="c-pct">' + c.pctDisjuntor + '%</span>' +
        '</div>' +
        '<div class="c-bar"><div class="c-bar-fill ' + barCls + '" style="width:' + Math.min(100, c.pctDisjuntor) + '%"></div></div>' +
        '<div class="c-bot"><span>' + stTxt + ' (' + c.fase + ')</span><span>' + fmt(c.correnteA, 1) + ' A / ' + c.In + ' A</span></div>';
      row.addEventListener('click', function () { callbacks.onSelect('circuito', c.id); });
      list.appendChild(row);
    });

    // Inspetor de Propriedades do item selecionado
    renderSelectedProperties(projeto, uiState, callbacks);
  }

  /**
   * Fase 6.4.1: Identifica pelo nome do circuito (normalizado sem acentos) se pertence
   * a área molhada ou TUE de área molhada (NBR 5410 — DR 30 mA obrigatório).
   * Retorna: { tipo: 'molhada'|'seca'|'indefinida', local: string }
   */
  function classificarAreaCircuitoDr(circ) {
    var nomeOrig = String((circ && circ.nome) || '').trim();
    var norm = nomeOrig.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!norm) return { tipo: 'indefinida', local: '' };
    // Checa primeiro áreas secas / iluminação explícitas (ex.: "TUGs Áreas Secas (Salas, Quartos, Corredor, Varanda)")
    if (/\b(iluminacao|ilum\b|areas?\s*secas?)\b/.test(norm)) {
      return { tipo: 'seca', local: '' };
    }
    var regrasMolhadas = [
      { re: /\b(banheiro|banho|lavabo|suite)\b/, local: 'Banheiro' },
      { re: /\b(cozinha|copa)\b/, local: 'Cozinha' },
      { re: /\b(area\s*de\s*servico|lavanderia)\b/, local: 'Área de serviço' },
      { re: /\b(area\s*externa|quintal|garagem|piscina|jardim|churrasqueira)\b/, local: 'Área externa' },
      { re: /\b(chuveiro|ducha)\b/, local: 'Chuveiro elétrico' },
      { re: /\b(maquina\s*de\s*lavar|lavadora|lava[\s-]*seca|lava[\s-]*louca)\b/, local: 'Máquina de Lavar' },
      { re: /\b(torneira\s*eletrica|hidromassagem|bomba|aquecedor\s*de\s*agua)\b/, local: nomeOrig || 'TUE de área molhada' }
    ];
    for (var i = 0; i < regrasMolhadas.length; i++) {
      if (regrasMolhadas[i].re.test(norm)) {
        return { tipo: 'molhada', local: regrasMolhadas[i].local };
      }
    }
    if (/\b(sala|quarto|dormitorio|corredor|hall|escritorio|ar[\s-]*condicionado|split)\b/.test(norm)) {
      return { tipo: 'seca', local: '' };
    }
    return { tipo: 'indefinida', local: nomeOrig };
  }

  function renderSelectedProperties(projeto, uiState, callbacks) {
    var box = document.getElementById('selectedInspector');
    var body = document.getElementById('selBody');
    var title = document.getElementById('selTitle');

    if (!uiState.selectedId) {
      box.style.display = 'none';
      return;
    }

    var circ = projeto.circuitos.find(function (x) { return x.id === uiState.selectedId; });
    var prot = projeto.protecoes.find(function (x) { return x.id === uiState.selectedId; });

    if (circ) {
      var ehBif = String((projeto && projeto.quadro && projeto.quadro.sistema) || '').indexOf('2F') >= 0;
      box.style.display = 'flex';
      title.textContent = 'Editar ' + circ.id + ' · ' + circ.nome;
      body.innerHTML =
        '<div class="prop-row"><label>Nome do Circuito</label><input id="edNome" value="' + circ.nome + '" /></div>' +
        '<div class="prop-row"><label>Disjuntor (A) / Fase</label>' +
          '<div style="display:flex;gap:6px">' +
            '<select id="edIn">' + [10, 16, 20, 25, 32, 40].map(function (v) { return '<option value="' + v + '"' + (circ.In === v ? ' selected' : '') + '>' + v + ' A</option>'; }).join('') + '</select>' +
            '<select id="edFase"><option value="F1"' + (circ.fase === 'F1' || !ehBif ? ' selected' : '') + '>Fase F1</option>' + (ehBif ? ('<option value="F2"' + (circ.fase === 'F2' ? ' selected' : '') + '>Fase F2</option>') : '') + '</select>' +
          '</div></div>' +
        '<div class="prop-row"><label>Potência da Carga (W)</label><input id="edPot" type="number" min="0" max="9000" step="50" value="' + circ.potenciaW + '" /></div>' +
        '<div class="prop-row" style="margin-top:2px">' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#0f172a;font-weight:700">' +
            '<input id="edDr" type="checkbox"' + (circ.drProtegido ? ' checked' : '') + ' style="width:15px;height:15px;accent-color:#2563eb;cursor:pointer" />' +
            'Protegido por IDR 30 mA (Áreas Molhadas)' +
          '</label>' +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-top:4px">' +
          '<button class="btn-primary" id="edToggleOn" style="flex:1">' + (circ.ligado ? 'Desligar DJ' : 'Ligar DJ') + '</button>' +
          '<button class="btn-outline" id="edRemove">Remover</button>' +
        '</div>';

      body.querySelector('#edNome').onchange = function (e) { callbacks.onEditCircuit(circ.id, { nome: e.target.value }); };
      body.querySelector('#edIn').onchange = function (e) { callbacks.onEditCircuit(circ.id, { In: Number(e.target.value) }); };
      body.querySelector('#edFase').onchange = function (e) { callbacks.onEditCircuit(circ.id, { fase: e.target.value }); };
      body.querySelector('#edPot').onchange = function (e) { callbacks.onEditCircuit(circ.id, { potenciaW: Number(e.target.value) }); };
      body.querySelector('#edDr').onchange = function (e) {
        var querLigar = !!e.target.checked;
        if (!querLigar) {
          var clsDr = classificarAreaCircuitoDr(circ);
          if (clsDr.tipo === 'molhada') {
            var msgDr = clsDr.local + ' exige DR de 30 mA pela NBR 5410. Tirar mesmo assim?';
            var confirmou = (typeof window !== 'undefined' && typeof window.confirm === 'function')
              ? window.confirm(msgDr)
              : false;
            if (!confirmou) {
              e.target.checked = true;
              return;
            }
          } else if (clsDr.tipo === 'indefinida') {
            var stEl = document.getElementById('canvasStatus');
            if (stEl) stEl.textContent = '⚠️ Atenção: confirme se este circuito é de área seca — áreas molhadas exigem DR de 30 mA (NBR 5410).';
          }
        }
        callbacks.onEditCircuit(circ.id, { drProtegido: querLigar });
      };
      body.querySelector('#edToggleOn').onclick = function () { callbacks.onToggleItem('circuito', circ.id); };
      body.querySelector('#edRemove').onclick = function () { callbacks.onRemoveCircuit(circ.id); };
    } else if (prot) {
      box.style.display = 'flex';
      title.textContent = 'Proteção: ' + prot.nome;
      body.innerHTML =
        '<div><strong>Marca:</strong> ' + prot.marca + ' · <strong>Polos:</strong> ' + prot.polos + 'P</div>' +
        (prot.tipo === 'dps'
          ? '<div><strong>Estado DPS:</strong> ' + (prot.ok ? '🟢 Íntegro (OK)' : '🔴 Atuado — Necessita troca') + '</div>' +
            '<button class="btn-primary" id="edProtAct">' + (prot.ok ? 'Simular Queima DPS' : 'Substituir Cartucho DPS') + '</button>'
          : '<div><strong>Estado:</strong> ' + (prot.ligado ? '🟢 LIGADO (ON)' : '⚪ DESLIGADO (OFF)') + '</div>' +
            '<button class="btn-primary" id="edProtAct">' + (prot.ligado ? 'Desligar ' + prot.nome : 'Ligar ' + prot.nome) + '</button>');
      body.querySelector('#edProtAct').onclick = function () { callbacks.onToggleItem('protecao', prot.id); };
    } else {
      box.style.display = 'none';
    }
  }

  function abrirModal(titulo, html) {
    document.getElementById('modalTitle').textContent = titulo;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalBackdrop').style.display = 'flex';
  }

  function mostrarVerificacao(projeto, sim) {
    var itens = root.QDGSim.verificarNbr5410(projeto, sim);
    var html = itens.map(function (it) {
      return '<div style="padding:8px 10px;border-radius:8px;margin-bottom:8px;border:1px solid ' +
        (it.ok ? '#86efac;background:#f0fdf4' : '#fca5a5;background:#fef2f2') + '">' +
        '<strong>' + (it.ok ? '✅ ' : '⚠ ') + it.titulo + '</strong><br>' +
        '<span style="color:#475569">' + it.detalhe + '</span></div>';
    }).join('');
    abrirModal('Verificação NBR 5410 — ' + projeto.quadro.nome, html);
  }

  function mostrarOrcamento(projeto) {
    var total = 185.00; // Caixa Steck Ouro Box + Barramentos + Fios base
    var rows = '<tr><td>Quadro Steck Ouro Box 271×325mm + Barramentos</td><td>1 un</td><td>R$ 185,00</td></tr>';
    projeto.protecoes.forEach(function (p) {
      total += p.preco || 40;
      rows += '<tr><td>' + p.nome + ' (' + p.marca + ')</td><td>1 un</td><td>R$ ' + fmt(p.preco || 40, 2) + '</td></tr>';
    });
    projeto.circuitos.forEach(function (c) {
      total += c.preco || 16;
      rows += '<tr><td>Disjuntor 1P ' + c.In + 'A (' + c.id + ' ' + c.nome + ')</td><td>1 un</td><td>R$ ' + fmt(c.preco || 16, 2) + '</td></tr>';
    });
    var html = '<table class="modal-table"><thead><tr><th>Item</th><th>Qtd</th><th>Estimativa</th></tr></thead><tbody>' +
      rows + '</tbody><tfoot><tr><th colspan="2">Total Estimado de Materiais</th><th>R$ ' + fmt(total, 2) + '</th></tr></tfoot></table>';
    abrirModal('Orçamento Automático — ' + projeto.quadro.nome, html);
  }

  root.QDGPanels = {
    renderLibrary: renderLibrary,
    renderInspector: renderInspector,
    abrirModal: abrirModal,
    mostrarVerificacao: mostrarVerificacao,
    mostrarOrcamento: mostrarOrcamento
  };
})(window);
