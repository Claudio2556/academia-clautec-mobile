/* =============================================================================
   model-casa-basica.js — Modelo de Dados Estruturado (?modelo=casa-basica)
   Separa completamente o estado do projeto (JSON puro) da camada de renderização,
   permitindo clonagem, Undo/Redo, exportação JSON e troca de modelos via URL.
   ============================================================================= */
(function (root) {
  'use strict';

  /**
   * Biblioteca de peças disponíveis no painel esquerdo ("Componentes").
   * Cada entrada define tipo, marca, categoria, corrente padrão e preço unitário
   * para cálculo automático de orçamento.
   */
  var COMPONENT_LIBRARY = [
    { id: 'dj_1p_10', tipo: 'disjuntor', polos: 1, nome: 'Disjuntor 1P 10A', marca: 'STECK', cat: 'protecao', In: 10, curva: 'C', preco: 14.90, ico: '1P' },
    { id: 'dj_1p_16', tipo: 'disjuntor', polos: 1, nome: 'Disjuntor 1P 16A', marca: 'STECK', cat: 'protecao', In: 16, curva: 'C', preco: 15.90, ico: '1P' },
    { id: 'dj_1p_20', tipo: 'disjuntor', polos: 1, nome: 'Disjuntor 1P 20A', marca: 'STECK', cat: 'protecao', In: 20, curva: 'C', preco: 16.50, ico: '1P' },
    { id: 'dj_1p_32', tipo: 'disjuntor', polos: 1, nome: 'Disjuntor 1P 32A', marca: 'STECK', cat: 'protecao', In: 32, curva: 'C', preco: 18.90, ico: '1P' },
    { id: 'dj_2p_40', tipo: 'disjuntor', polos: 2, nome: 'Disjuntor 2P 40A', marca: 'STECK', cat: 'protecao', In: 40, curva: 'C', preco: 42.00, ico: '2P' },
    { id: 'dj_3p_63', tipo: 'disjuntor', polos: 3, nome: 'Disjuntor 3P 63A', marca: 'STECK', cat: 'protecao', In: 63, curva: 'C', preco: 79.00, ico: '3P' },
    { id: 'idr_2p_40', tipo: 'dr',       polos: 2, nome: 'DR / IDR 40A 30mA', marca: 'STECK', cat: 'seguranca', In: 40, sensMa: 30, preco: 118.00, ico: 'DR' },
    { id: 'dps_275',   tipo: 'dps',      polos: 1, nome: 'DPS Cl. II 275V',   marca: 'STECK', cat: 'seguranca', vnom: 275, preco: 54.00, ico: '⚡' },
    { id: 'bar_n',     tipo: 'barramento', polos: 1, nome: 'Barramento Neutro', marca: 'STECK', cat: 'infra', papel: 'neutro', preco: 19.00, ico: 'N' },
    { id: 'bar_pe',    tipo: 'barramento', polos: 1, nome: 'Barramento Terra',  marca: 'STECK', cat: 'infra', papel: 'terra',  preco: 19.00, ico: '⏚' }
  ];

  /**
   * Modelo oficial "casa-basica" mapeado da aplicação de estudo:
   * - Quadro: QDG · Casa básica (Steck Ouro Box · 271 × 325 mm)
   * - Fornecimento: Bifásico 220V (F1 + F2 + N + PE), Disjuntor Geral 40 A
   * - 13 peças, 5 circuitos (C01 a C05), 28 fios
   */
  function criarModeloCasaBasica() {
    return {
      slug: 'casa-basica',
      titulo: 'Casa básica · 1 quarto',
      quadro: {
        nome: 'QDG · Casa básica',
        modelo: 'Steck Ouro Box · 271 × 325 mm (16 mód. DIN)',
        capacidadeModulos: 16,
        trilhos: 2,
        modulosPorTrilho: 8,
        tensaoV: 220,
        fases: 2,
        energizado: true,
        djPadraoOn: true,
        djGeralId: 'dj_geral',
        qtdFiosBase: 28
      },
      // Blocos estruturais externos no canvas (posições X/Y em coordenadas SVG)
      estruturas: {
        padrao:   { id: 'padrao',   x: 42,  y: 44,  w: 120, h: 244, label: 'Padrão de Entrada 40A' },
        passagem: { id: 'passagem', x: 248, y: 122, w: 96,  h: 92,  label: 'Caixa de Passagem' },
        qdg:      { id: 'qdg',      x: 274, y: 284, w: 230, h: 316, label: 'QDG · Steck Ouro Box' }
      },
      // Peças no Trilho DIN Superior (Proteção Geral + DPS + DR)
      protecoes: [
        { id: 'dj_geral', tipo: 'disjuntor', nome: 'Disjuntor Geral', marca: 'STECK', polos: 2, In: 40, curva: 'C', ligado: true,  rail: 'top', slot: 0, preco: 42.00 },
        { id: 'dps_1',    tipo: 'dps',       nome: 'DPS F1 (275V)',   marca: 'STECK', polos: 1, vnom: 275,        ok: true,      rail: 'top', slot: 2, preco: 54.00 },
        { id: 'dps_2',    tipo: 'dps',       nome: 'DPS F2 (275V)',   marca: 'STECK', polos: 1, vnom: 275,        ok: true,      rail: 'top', slot: 3, preco: 54.00 },
        { id: 'dr_geral', tipo: 'dr',        nome: 'IDR 40A 30mA',    marca: 'STECK', polos: 2, In: 40, sensMa: 30, ligado: true, rail: 'top', slot: 4, preco: 118.00 }
      ],
      // 5 Circuitos Parciais no Trilho DIN Inferior (C01 a C05)
      circuitos: [
        { id: 'C01', nome: 'Iluminação',               fase: 'F1', In: 10, curva: 'B', caboMm2: 1.5, potenciaW: 120,  fp: 0.92, ligado: true,  desarmado: false, drProtegido: true, preco: 14.90 },
        { id: 'C02', nome: 'Tomadas sala e quarto',    fase: 'F2', In: 16, curva: 'C', caboMm2: 2.5, potenciaW: 850,  fp: 0.82, ligado: true,  desarmado: false, drProtegido: true, preco: 15.90 },
        { id: 'C03', nome: 'Tomadas cozinha',          fase: 'F1', In: 20, curva: 'C', caboMm2: 2.5, potenciaW: 2500, fp: 0.80, ligado: true,  desarmado: false, drProtegido: true, preco: 16.50 },
        { id: 'C04', nome: 'Tomadas área de serviço',  fase: 'F2', In: 20, curva: 'C', caboMm2: 2.5, potenciaW: 0,    fp: 0.85, ligado: false, desarmado: false, drProtegido: true, preco: 16.50 },
        { id: 'C05', nome: 'Chuveiro elétrico',        fase: 'F1', In: 32, curva: 'C', caboMm2: 6.0, potenciaW: 5500, fp: 1.00, ligado: false, desarmado: false, drProtegido: true, preco: 18.90 }
      ]
    };
  }

  /**
   * Lê o parâmetro ?modelo=... da URL. Se for "casa-basica" (ou ausente),
   * retorna o modelo inicial completo para estudo.
   */
  function carregarModeloPorUrl() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get('modelo') || 'casa-basica';
    var m = criarModeloCasaBasica();
    m.slug = slug;
    return m;
  }

  /**
   * Fase 6.4.2: Tamanhos de quadro disponíveis (módulos DIN).
   * - 16 módulos: Steck Ouro Box · 271 × 325 mm (modelo real já presente no projeto)
   * - 12, 24 e 36 módulos: tamanhos genéricos em módulos DIN (sem inventar marca)
   */
  var QUADRO_TAMANHOS = {
    12: { capacidadeModulos: 12, trilhos: 2, modulosPorTrilho: 6,  qW: 216, qH: 342, modelo: 'Quadro de Distribuição · 12 módulos DIN (2×6)' },
    16: { capacidadeModulos: 16, trilhos: 2, modulosPorTrilho: 8,  qW: 264, qH: 342, modelo: 'Steck Ouro Box · 271 × 325 mm (16 mód. DIN)' },
    24: { capacidadeModulos: 24, trilhos: 2, modulosPorTrilho: 12, qW: 376, qH: 342, modelo: 'Quadro de Distribuição · 24 módulos DIN (2×12)' },
    36: { capacidadeModulos: 36, trilhos: 3, modulosPorTrilho: 12, qW: 376, qH: 468, modelo: 'Quadro de Distribuição · 36 módulos DIN (3×12)' }
  };

  function normalizarTamanhoQuadro(cap) {
    var n = Number(cap);
    return QUADRO_TAMANHOS[n] ? n : 16;
  }

  function obterConfigQuadro(cap) {
    return QUADRO_TAMANHOS[normalizarTamanhoQuadro(cap)];
  }

  function modulosDoAparelho(item) {
    if (!item) return 1;
    if (item.tipo === 'barramento') return 0;
    if (item.tipo === 'dr') return Math.max(2, Number(item.polos) || 2);
    if (item.tipo === 'dps') return Math.max(1, Number(item.polos) || 1);
    if (typeof item.polos === 'number' && item.polos >= 1) return Math.round(item.polos);
    return 1;
  }

  function calcularCapacidadeModulos(projeto) {
    var q = (projeto && projeto.quadro) || {};
    var cfg = obterConfigQuadro(q.capacidadeModulos || 16);
    var capTotal = cfg.capacidadeModulos;
    var trilhos = cfg.trilhos;
    var capTrilho = cfg.modulosPorTrilho;
    var usadosTop = 0;
    var usadosBot = 0;
    var prots = (projeto && Array.isArray(projeto.protecoes)) ? projeto.protecoes : [];
    var circs = (projeto && Array.isArray(projeto.circuitos)) ? projeto.circuitos : [];
    prots.forEach(function (pr) { usadosTop += modulosDoAparelho(pr); });
    circs.forEach(function (c) { usadosBot += modulosDoAparelho(c); });
    var usadosTotal = usadosTop + usadosBot;
    var faltam = Math.max(0, usadosTotal - capTotal);
    return {
      capacidadeTotal: capTotal,
      capacidadePorTrilho: capTrilho,
      trilhos: trilhos,
      qW: cfg.qW,
      qH: cfg.qH,
      modelo: cfg.modelo,
      usadosTop: usadosTop,
      usadosBot: usadosBot,
      usadosTotal: usadosTotal,
      faltamModulos: faltam,
      lotado: faltam > 0
    };
  }

  root.QDGModel = {
    COMPONENT_LIBRARY: COMPONENT_LIBRARY,
    QUADRO_TAMANHOS: QUADRO_TAMANHOS,
    MODULO_DIN_PX: 26,
    MODULO_DIN_GAP: 2,
    normalizarTamanhoQuadro: normalizarTamanhoQuadro,
    obterConfigQuadro: obterConfigQuadro,
    modulosDoAparelho: modulosDoAparelho,
    calcularCapacidadeModulos: calcularCapacidadeModulos,
    criarModeloCasaBasica: criarModeloCasaBasica,
    carregarModeloPorUrl: carregarModeloPorUrl
  };
})(window);
