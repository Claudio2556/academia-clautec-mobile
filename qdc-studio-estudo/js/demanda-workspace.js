/* ============================================================================
 * demanda-workspace.js — Aba "Demanda & Projeto (NBR 5410)" no QDG Studio
 * Usa o motor DemandaNBR5410 para calcular cômodos, TUGs, TUEs, demanda e
 * aplicar automaticamente os circuitos gerados no QDG 2D, Unifilar e Multifilar!
 * ========================================================================== */
(function (root) {
  'use strict';

  var estadoDemanda = {
    tensao: 220,
    sistema: 'F+N',
    fd: 0.80,
    comodos: [
      { nome: 'Sala', tipo: 'sala', largura: 3.5, comprimento: 4.5 },
      { nome: 'Quarto 1', tipo: 'quarto', largura: 3.0, comprimento: 3.5 },
      { nome: 'Cozinha', tipo: 'cozinha', largura: 3.0, comprimento: 3.5 },
      { nome: 'Banheiro', tipo: 'banheiro', largura: 1.8, comprimento: 2.4 },
      { nome: 'Área de Serviço', tipo: 'servico', largura: 2.0, comprimento: 2.5 }
    ],
    tues: [
      { nome: 'Chuveiro Elétrico 5500 W', qtd: 1, w: 5500, fp: 1.0 },
      { nome: 'Máquina de Lavar 1000 W', qtd: 1, w: 1000, fp: 0.85 }
    ]
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmt(v, d) {
    return Number(v || 0).toFixed(d == null ? 1 : d).replace('.', ',');
  }

  function calcular() {
    if (root.DemandaNBR5410 && typeof root.DemandaNBR5410.calcularProjeto === 'function') {
      return root.DemandaNBR5410.calcularProjeto(estadoDemanda);
    }
    return null;
  }

  function render(container, onAplicarNoQdg) {
    if (!container) return;
    var r = calcular();
    if (!r) {
      container.innerHTML = '<div style="padding:24px;color:#64748b">Motor DemandaNBR5410 indisponível.</div>';
      return;
    }

    var tipos = (root.DemandaNBR5410 && root.DemandaNBR5410.TIPOS_COMODO) || [
      { id: 'sala', nome: 'Sala' }, { id: 'quarto', nome: 'Quarto' }, { id: 'cozinha', nome: 'Cozinha' },
      { id: 'servico', nome: 'Área de Serviço' }, { id: 'banheiro', nome: 'Banheiro' }, { id: 'corredor', nome: 'Corredor' }
    ];

    var rowsComodos = estadoDemanda.comodos.map(function (c, i) {
      var rc = r.comodos[i] || {};
      var opts = tipos.map(function (t) {
        return '<option value="' + t.id + '"' + (t.id === c.tipo ? ' selected' : '') + '>' + esc(t.nome) + '</option>';
      }).join('');
      return '<tr>' +
        '<td><input class="dw-in" data-cmd-field="nome" data-idx="' + i + '" value="' + esc(c.nome) + '"/></td>' +
        '<td><select class="dw-in" data-cmd-field="tipo" data-idx="' + i + '">' + opts + '</select></td>' +
        '<td><input type="number" step="0.1" min="0.5" class="dw-in dw-num" data-cmd-field="largura" data-idx="' + i + '" value="' + c.largura + '"/></td>' +
        '<td><input type="number" step="0.1" min="0.5" class="dw-in dw-num" data-cmd-field="comprimento" data-idx="' + i + '" value="' + c.comprimento + '"/></td>' +
        '<td>' + fmt(rc.area, 2) + ' m²</td>' +
        '<td>' + fmt(rc.ilumVA, 0) + ' VA</td>' +
        '<td>' + (rc.qtdTugs || 0) + ' (' + fmt(rc.tugsVA, 0) + ' VA)</td>' +
        '<td><button class="dw-del" data-del-cmd="' + i + '" title="Remover cômodo">✕</button></td>' +
      '</tr>';
    }).join('');

    var rowsTues = estadoDemanda.tues.map(function (t, i) {
      var va = Math.round(((t.w || 0) * (t.qtd || 1)) / Math.max(0.5, t.fp || 1));
      return '<tr>' +
        '<td><input class="dw-in" data-tue-field="nome" data-idx="' + i + '" value="' + esc(t.nome) + '"/></td>' +
        '<td><input type="number" min="1" class="dw-in dw-num" data-tue-field="qtd" data-idx="' + i + '" value="' + (t.qtd || 1) + '"/></td>' +
        '<td><input type="number" step="100" min="100" class="dw-in dw-num" data-tue-field="w" data-idx="' + i + '" value="' + (t.w || 1000) + '"/></td>' +
        '<td>' + fmt(va, 0) + ' VA</td>' +
        '<td><button class="dw-del" data-del-tue="' + i + '" title="Remover TUE">✕</button></td>' +
      '</tr>';
    }).join('');

    var rowsCircs = (r.circuitos || []).map(function (c) {
      return '<tr>' +
        '<td><strong>C' + (c.num < 10 ? '0' : '') + c.num + '</strong></td>' +
        '<td>' + esc(c.nome) + '</td>' +
        '<td>' + fmt(c.va, 0) + ' VA</td>' +
        '<td>' + fmt(c.ib, 1) + ' A</td>' +
        '<td>' + fmt(c.cabo, 1) + ' mm²</td>' +
        '<td>' + esc(c.curva || 'C') + fmt(c.disj, 0) + ' A' + (c.idr ? ' • IDR' : '') + '</td>' +
      '</tr>';
    }).join('');

    container.innerHTML =
      '<div class="dw-shell">' +
        '<div class="dw-head">' +
          '<div>' +
            '<h2>📐 Levantamento de Cargas &amp; Demanda — NBR 5410 (Enel Ceará)</h2>' +
            '<p>Calcule cômodos, iluminação, TUGs e TUEs e envie automaticamente os circuitos para o QDG 2D, Unifilar e Multifilar.</p>' +
          '</div>' +
          '<div class="dw-actions">' +
            '<button class="btn-primary" id="dwAplicarQdg">⚡ Aplicar no QDG 2D, Unifilar e Multifilar</button>' +
          '</div>' +
        '</div>' +
        '<div class="dw-kpis">' +
          '<div class="dw-kpi"><span>Área Total</span><strong>' + fmt(r.areaTotal, 2) + ' m²</strong></div>' +
          '<div class="dw-kpi"><span>Potência Instalada</span><strong>' + fmt(r.potenciaTotalVA, 0) + ' VA</strong></div>' +
          '<div class="dw-kpi"><span>Demanda (FD ' + fmt(estadoDemanda.fd, 2) + ')</span><strong>' + fmt(r.demandaTotalVA, 0) + ' VA</strong></div>' +
          '<div class="dw-kpi"><span>Corrente Geral (Ib)</span><strong>' + fmt(r.correnteGeral, 1) + ' A</strong></div>' +
          '<div class="dw-kpi accent"><span>Padrão Enel CE</span><strong>DJ ' + fmt(r.enel.disjEnel, 0) + ' A • ' + fmt(r.enel.cabo, 0) + ' mm²</strong></div>' +
        '</div>' +
        '<div class="dw-grid">' +
          '<div class="dw-card">' +
            '<div class="dw-card-head"><h3>1. Cômodos (Iluminação + TUGs)</h3><button class="btn-ghost" id="dwAddCmd">+ Cômodo</button></div>' +
            '<table class="dw-table"><thead><tr><th>Cômodo</th><th>Tipo</th><th>Larg.</th><th>Comp.</th><th>Área</th><th>Ilum.</th><th>TUGs</th><th></th></tr></thead><tbody>' + rowsComodos + '</tbody></table>' +
          '</div>' +
          '<div class="dw-card">' +
            '<div class="dw-card-head"><h3>2. TUEs (Cargas Específicas)</h3><button class="btn-ghost" id="dwAddTue">+ TUE</button></div>' +
            '<table class="dw-table"><thead><tr><th>Equipamento</th><th>Qtd</th><th>Pot. (W)</th><th>VA</th><th></th></tr></thead><tbody>' + rowsTues + '</tbody></table>' +
          '</div>' +
        '</div>' +
        '<div class="dw-card">' +
          '<div class="dw-card-head"><h3>3. Divisão Automática de Circuitos (Pronto para o QDG)</h3></div>' +
          '<table class="dw-table"><thead><tr><th>Circ.</th><th>Descrição</th><th>Potência</th><th>Ib</th><th>Cabo</th><th>Disjuntor</th></tr></thead><tbody>' + rowsCircs + '</tbody></table>' +
        '</div>' +
      '</div>';

    // Bindings de edição
    container.querySelectorAll('[data-cmd-field]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-idx'));
        var f = this.getAttribute('data-cmd-field');
        estadoDemanda.comodos[idx][f] = (f === 'largura' || f === 'comprimento') ? (parseFloat(this.value) || 1) : this.value;
        render(container, onAplicarNoQdg);
      });
    });
    container.querySelectorAll('[data-del-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        estadoDemanda.comodos.splice(Number(this.getAttribute('data-del-cmd')), 1);
        render(container, onAplicarNoQdg);
      });
    });
    container.querySelectorAll('[data-tue-field]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-idx'));
        var f = this.getAttribute('data-tue-field');
        estadoDemanda.tues[idx][f] = (f === 'nome') ? this.value : (parseFloat(this.value) || 1);
        render(container, onAplicarNoQdg);
      });
    });
    container.querySelectorAll('[data-del-tue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        estadoDemanda.tues.splice(Number(this.getAttribute('data-del-tue')), 1);
        render(container, onAplicarNoQdg);
      });
    });

    var btnAddCmd = document.getElementById('dwAddCmd');
    if (btnAddCmd) btnAddCmd.onclick = function () {
      estadoDemanda.comodos.push({ nome: 'Quarto ' + (estadoDemanda.comodos.length + 1), tipo: 'quarto', largura: 3.0, comprimento: 3.0 });
      render(container, onAplicarNoQdg);
    };
    var btnAddTue = document.getElementById('dwAddTue');
    if (btnAddTue) btnAddTue.onclick = function () {
      estadoDemanda.tues.push({ nome: 'Ar-Condicionado 12000 BTU', qtd: 1, w: 1200, fp: 0.90 });
      render(container, onAplicarNoQdg);
    };
    var btnAplicar = document.getElementById('dwAplicarQdg');
    if (btnAplicar && onAplicarNoQdg) btnAplicar.onclick = function () { onAplicarNoQdg(r); };
  }

  root.QDGDemandaWorkspace = {
    render: render
  };
})(window);
