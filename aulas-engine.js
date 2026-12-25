/* ==========================================================================
   CLAUTEC — MOTOR COMPARTILHADO DE NAVEGAÇÃO E RENDERIZAÇÃO DAS AULAS (TV BOX)
   Arquivo: aulas-engine.js
   ========================================================================== */

let currentTopicIndex = 0;
let currentExpandedCardIndex = null; // 0, 1, 2, 3 ou 'tip'

function getAulaConfig() {
  const cfg = (typeof AULA_CONFIG !== 'undefined' && AULA_CONFIG) ? AULA_CONFIG : (window.AULA_CONFIG || {});
  const pathFile = (window.location.pathname.split('/').pop() || 'aula-1.html');
  const numMatch = (cfg.id || pathFile).match(/\d+/);
  const numero = cfg.numero || (numMatch ? parseInt(numMatch[0], 10) : 1);
  const id = cfg.id || `aula-${numero}.html`;
  return {
    numero: numero,
    id: id,
    titulo: cfg.titulo || '',
    subtitulo: cfg.subtitulo || '',
    cargaHoraria: cfg.cargaHoraria || '8 HORAS',
    simuladorPadrao: cfg.simuladorPadrao || null,
    simuladorNomePadrao: cfg.simuladorNomePadrao || 'Animação da Máquina',
    pastaImagensItens: cfg.pastaImagensItens || null,
    menuUrl: cfg.menuUrl || 'menu-aulas.html',
    arquivosUrl: cfg.arquivosUrl || 'arquivos.html',
    retornoUrl: cfg.retornoUrl || id,
    quizUrl: (cfg.quizUrl !== undefined) ? cfg.quizUrl : `avaliacao-tv.html?aula=${numero}`,
    apostilaOficialBase: cfg.apostilaOficialBase || 'img/apostila_sps/pag_',
    apostilaOficialExt: cfg.apostilaOficialExt || '.png',
    apostilaOficialPad: cfg.apostilaOficialPad || 0,
    totalPaginasOficial: cfg.totalPaginasOficial || 46,
    tituloApostilaOficial: cfg.tituloApostilaOficial || 'Apostila Oficial SPS / Instituto Maria da Hora',
    tituloApostilaClautec: cfg.tituloApostilaClautec || 'Apostila Oficial Clautec'
  };
}

const AULA_CFG = getAulaConfig();
const AULA_ATUAL_ID = AULA_CFG.id;

function aplicarConfiguracaoCabecalho() {
  const cfg = getAulaConfig();
  const badgeEl = document.querySelector('.badge-aula');
  if (badgeEl && cfg.numero) {
    badgeEl.textContent = `AULA ${cfg.numero} • ${cfg.cargaHoraria}`;
  }
  const titleEl = document.querySelector('.aula-title-main');
  if (titleEl && cfg.titulo) {
    titleEl.textContent = cfg.titulo;
  }
  const subEl = document.querySelector('.aula-sub-main');
  if (subEl && cfg.subtitulo) {
    subEl.textContent = cfg.subtitulo;
  }
  const btnQuizTop = document.getElementById('btn-quiz-top');
  if (btnQuizTop && cfg.numero) {
    if (cfg.quizUrl) {
      btnQuizTop.textContent = `🏆 AVALIAÇÃO DA AULA ${cfg.numero}`;
      btnQuizTop.onclick = () => { window.location.href = cfg.quizUrl; };
    } else {
      btnQuizTop.style.display = 'none';
    }
  }
  const btnQuizNav = document.getElementById('btn-quiz-nav');
  if (btnQuizNav && cfg.numero) {
    if (cfg.quizUrl) {
      btnQuizNav.textContent = (window.CLAUTEC_MOBILE && window.innerWidth < 520) ? `🏆 Quiz` : `🏆 Avaliação da Aula ${cfg.numero}`;
      btnQuizNav.onclick = () => { window.location.href = cfg.quizUrl; };
    } else {
      btnQuizNav.style.display = 'none';
    }
  }
}

function getCardImage(topic, cardIndex) {
  if (window.CLAUTEC_MOBILE) return null;
  if (!topic || !topic.cards) return null;
  const c = topic.cards[cardIndex];
  if (c && c.imagem) return c.imagem;
  if (topic.imagem) return topic.imagem;
  const cfg = getAulaConfig();
  if (cfg.pastaImagensItens) {
    return `${cfg.pastaImagensItens}/item_${topic.numero}/${cardIndex + 1}.jpg`;
  }
  return null;
}

function getTopicSimulador(topic) {
  if (topic && topic.simulador) return topic.simulador;
  const cfg = getAulaConfig();
  return cfg.simuladorPadrao || null;
}

function getTopicSimuladorNome(topic) {
  if (topic && topic.simuladorNome) return topic.simuladorNome;
  const cfg = getAulaConfig();
  return cfg.simuladorNomePadrao || 'Animação';
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar-topics');
  if (!sidebar || typeof topicos === 'undefined' || !topicos.length) return;
  const curTopic = topicos[currentTopicIndex];
  const periodoAtual = curTopic.periodo;

  const tabManha = document.getElementById('tab-manha');
  const tabTarde = document.getElementById('tab-tarde');
  if (tabManha) tabManha.className = 'tab-btn' + (periodoAtual === 'manha' ? ' active' : '');
  if (tabTarde) tabTarde.className = 'tab-btn' + (periodoAtual === 'tarde' ? ' active' : '');

  let titleEl = document.getElementById('sidebar-title');
  if (!titleEl) {
    titleEl = document.createElement('div');
    titleEl.className = 'sidebar-header';
    titleEl.id = 'sidebar-title';
    sidebar.prepend(titleEl);
  }
  titleEl.textContent = (periodoAtual === 'manha') ? '☀️ Tópicos da Manhã (4h)' : '🌙 Tópicos da Tarde (4h)';

  sidebar.querySelectorAll('.topic-item').forEach(el => el.remove());

  const filtrados = topicos.filter(t => t.periodo === periodoAtual);
  filtrados.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'topic-item' + (t.id === currentTopicIndex ? ' active' : '');
    btn.id = 'topic-btn-' + t.id;
    btn.onclick = () => selectTopic(t.id);
    btn.innerHTML = `
      <div class="topic-num">${t.numero}</div>
      <div class="topic-info-box">
        <div class="topic-name">${t.titulo.replace(/^\d+\.\s*/, '')}</div>
        <div class="topic-time">${t.horario.replace('⏱️ ', '')}</div>
      </div>
    `;
    sidebar.appendChild(btn);
  });
}

function renderSlide() {
  if (typeof topicos === 'undefined' || !topicos.length) return;
  const t = topicos[currentTopicIndex];

  const timeEl = document.getElementById('slide-time');
  const titleEl = document.getElementById('slide-title');
  const subEl = document.getElementById('slide-subtitle');
  if (timeEl) timeEl.textContent = t.horario;
  if (titleEl) titleEl.textContent = t.titulo;
  if (subEl) subEl.textContent = t.subtitulo;

  // Botão de Simulador no Topo do Slide (se a aula/tópico tiver simulador vinculado)
  const btnSimulador = document.getElementById('btn-ver-simulador');
  const simUrl = getTopicSimulador(t);
  if (btnSimulador) {
    if (simUrl) {
      btnSimulador.style.display = 'flex';
      const simTag = document.getElementById('simulador-tag-text');
      if (simTag) simTag.textContent = getTopicSimuladorNome(t);
    } else {
      btnSimulador.style.display = 'none';
    }
  }

  const cardsContainer = document.getElementById('slide-cards');
  if (cardsContainer) {
    cardsContainer.innerHTML = '';
    t.cards.forEach((c, cIdx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'info-card ' + (c.tipo || '');
      card.id = 'card-item-' + cIdx;
      card.onclick = () => expandirCard(cIdx);
      const imgPath = getCardImage(t, cIdx);
      const badgeLabel = imgPath ? '🔍 Ver Imagem [OK]' : '🔍 Expandir [OK]';

      card.innerHTML = `
        <div class="info-card-inner">
          <div class="info-card-content">
            <div class="info-card-top-row">
              <div class="info-card-title">${c.icon} ${c.title}</div>
              <span class="badge-expandir">${badgeLabel}</span>
            </div>
            <div class="info-card-text">${c.text}</div>
          </div>
          ${imgPath ? `
            <div class="info-card-thumb-wrap" id="card-thumb-wrap-${cIdx}">
              <img src="${encodeURI(imgPath)}" class="info-card-thumb-img" alt="Ponto ${cIdx + 1}" onerror="const w=document.getElementById('card-thumb-wrap-${cIdx}'); if(w) w.style.display='none';">
            </div>
          ` : ''}
        </div>
      `;
      cardsContainer.appendChild(card);
    });
  }

  const tipDesc = document.getElementById('slide-tip-desc');
  if (tipDesc) tipDesc.textContent = t.dicaInstrutor;

  // Atualiza etiqueta e imagem da Apostila
  const pageTag = document.getElementById('apostila-page-tag');
  if (pageTag) pageTag.textContent = t.paginaApostila;
  const oficialTag = document.getElementById('oficial-page-tag');
  if (oficialTag) {
    oficialTag.textContent = t.rotuloOficial || ('Pág. ' + (t.paginaOficial || 'Oficial'));
  }
  const modalImg = document.getElementById('modal-apostila-img');
  if (!window.CLAUTEC_MOBILE && modalImg) modalImg.src = t.imagemApostila;
  const modalTitulo = document.getElementById('modal-apostila-titulo-texto');
  if (modalTitulo) modalTitulo.textContent = 'Apostila Oficial Clautec — ' + t.paginaApostila + ' (' + t.titulo + ')';

  // Pontos de progresso
  const dotsContainer = document.getElementById('progress-dots');
  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    topicos.forEach(item => {
      const dot = document.createElement('div');
      dot.className = 'progress-dot' + (item.id === currentTopicIndex ? ' active' : '');
      dotsContainer.appendChild(dot);
    });
  }

  renderSidebar();
}

// ==========================================================================
// CONTROLE DO CARD EXPANDIDO EM TELA CHEIA
// ==========================================================================
function expandirCard(cIdx) {
  const t = topicos[currentTopicIndex];
  const c = t.cards[cIdx];
  if (!c) return;
  currentExpandedCardIndex = cIdx;

  const modal = document.getElementById('modal-card-expandido');
  if (!modal) return;
  const container = modal.querySelector('.card-expandido-container');
  if (container) container.className = 'card-expandido-container ' + (c.tipo || '');

  const tagEl = document.getElementById('card-exp-tag');
  const iconEl = document.getElementById('card-exp-icon');
  const titleEl = document.getElementById('card-exp-title');
  const textEl = document.getElementById('card-exp-text');
  if (tagEl) tagEl.textContent = `TÓPICO ${t.numero} • ITEM ${cIdx + 1} DE ${t.cards.length}`;
  if (iconEl) iconEl.textContent = c.icon;
  if (titleEl) titleEl.textContent = c.title;
  if (textEl) textEl.textContent = c.text;

  // Vinculação opcional da Foto do Ponto
  const imgPath = getCardImage(t, cIdx);
  const photoImg = document.getElementById('card-exp-photo');
  const imgCol = document.getElementById('card-exp-img-col');
  const textCol = document.getElementById('card-exp-text-col');

  if (photoImg && imgCol && textCol) {
    if (imgPath) {
      photoImg.onload = function() {
        imgCol.style.display = 'flex';
        textCol.className = 'card-exp-text-col';
        if (isModalCardExpandidoAberto() && currentExpandedCardIndex === cIdx) {
          const btnFoto = document.getElementById('btn-zoom-foto');
          if (btnFoto) btnFoto.focus();
        }
      };
      photoImg.onerror = function() {
        imgCol.style.display = 'none';
        textCol.className = 'card-exp-text-col full-width';
      };
      photoImg.src = encodeURI(imgPath);
    } else {
      photoImg.removeAttribute('src');
      imgCol.style.display = 'none';
      textCol.className = 'card-exp-text-col full-width';
    }
  }

  // Ação do Simulador se disponível
  const simAction = document.getElementById('card-exp-sim-action');
  const simUrl = getTopicSimulador(t);
  if (simAction) {
    if (simUrl) {
      simAction.style.display = 'block';
      const btnSimCard = document.getElementById('btn-simulador-card');
      if (btnSimCard) {
        btnSimCard.textContent = `⚙️ Abrir ${getTopicSimuladorNome(t)} [OK]`;
      }
    } else {
      simAction.style.display = 'none';
    }
  }

  modal.classList.add('aberto');
  salvarProgressoLocalAula();

  setTimeout(() => {
    const btnFoto = document.getElementById('btn-zoom-foto');
    if (btnFoto && imgCol && imgCol.style.display !== 'none' && imgPath) {
      btnFoto.focus();
    } else {
      const nextBtn = document.getElementById('btn-exp-next') || document.getElementById('btn-fechar-card');
      if (nextBtn) nextBtn.focus();
    }
  }, 40);
}

function expandirDica() {
  const t = topicos[currentTopicIndex];
  currentExpandedCardIndex = 'tip';

  const modal = document.getElementById('modal-card-expandido');
  if (!modal) return;
  const container = modal.querySelector('.card-expandido-container');
  if (container) container.className = 'card-expandido-container tip';

  const tagEl = document.getElementById('card-exp-tag');
  const iconEl = document.getElementById('card-exp-icon');
  const titleEl = document.getElementById('card-exp-title');
  const textEl = document.getElementById('card-exp-text');
  if (tagEl) tagEl.textContent = `TÓPICO ${t.numero} • DICA DE OURO PARA O ALUNO`;
  if (iconEl) iconEl.textContent = '💡';
  if (titleEl) titleEl.textContent = 'Dica de Ouro para o Aluno';
  if (textEl) textEl.textContent = t.dicaInstrutor;

  const imgCol = document.getElementById('card-exp-img-col');
  const textCol = document.getElementById('card-exp-text-col');
  const simAction = document.getElementById('card-exp-sim-action');
  if (imgCol) imgCol.style.display = 'none';
  if (textCol) textCol.className = 'card-exp-text-col full-width';
  if (simAction) simAction.style.display = 'none';

  modal.classList.add('aberto');
  salvarProgressoLocalAula();

  const btnNext = document.getElementById('btn-exp-next') || document.getElementById('btn-fechar-card');
  if (btnNext) btnNext.focus();
}

function fecharCardExpandido(e) {
  if (e && e.target && e.target !== e.currentTarget && e.target.id !== 'btn-fechar-card') return;
  const modal = document.getElementById('modal-card-expandido');
  if (modal) modal.classList.remove('aberto');

  // Retorna o foco exatamente para o item que estava aberto
  if (currentExpandedCardIndex === 'tip') {
    const tipBox = document.getElementById('slide-tip-box');
    if (tipBox) tipBox.focus();
  } else if (currentExpandedCardIndex !== null) {
    const cardEl = document.getElementById('card-item-' + currentExpandedCardIndex);
    if (cardEl) cardEl.focus();
  }
  currentExpandedCardIndex = null;
  salvarProgressoLocalAula();
}

function isModalCardExpandidoAberto() {
  const modal = document.getElementById('modal-card-expandido');
  return Boolean(modal && modal.classList.contains('aberto'));
}

function navCardExpandido(direcao) {
  const t = topicos[currentTopicIndex];
  if (currentExpandedCardIndex === 'tip') {
    if (direcao < 0) expandirCard(t.cards.length - 1);
    else expandirCard(0);
    return;
  }
  const nextIdx = currentExpandedCardIndex + direcao;
  if (nextIdx >= t.cards.length || nextIdx < 0) {
    expandirDica();
  } else {
    expandirCard(nextIdx);
  }
}

// ==========================================================================
// MODAL DE ZOOM 100% DA FOTO DO PONTO
// ==========================================================================
function abrirZoomFoto() {
  const photoImg = document.getElementById('card-exp-photo');
  if (!photoImg || !photoImg.getAttribute('src') || photoImg.naturalWidth === 0) return;
  const modalZoom = document.getElementById('modal-zoom-foto');
  if (!modalZoom) return;

  const t = topicos[currentTopicIndex];
  const pontoNum = (currentExpandedCardIndex !== null && currentExpandedCardIndex !== 'tip') ? (currentExpandedCardIndex + 1) : '';
  const zoomImg = document.getElementById('modal-zoom-img');
  const zoomCap = document.getElementById('modal-zoom-caption');
  const titleEl = document.getElementById('card-exp-title');

  if (zoomImg) zoomImg.src = photoImg.src;
  if (zoomCap) zoomCap.textContent = `Tópico ${t.numero} — Item ${pontoNum}: ${titleEl ? titleEl.textContent : ''}`;

  modalZoom.classList.add('aberto');
  const btnFechar = document.getElementById('btn-fechar-zoom');
  if (btnFechar) btnFechar.focus();
}

function fecharZoomFoto(e) {
  if (e && e.target && e.target !== e.currentTarget && e.target.id !== 'btn-fechar-zoom') return;
  const modalZoom = document.getElementById('modal-zoom-foto');
  if (modalZoom) modalZoom.classList.remove('aberto');
  const btnZoom = document.getElementById('btn-zoom-foto') || document.getElementById('btn-fechar-card');
  if (btnZoom) btnZoom.focus();
}

function isModalZoomFotoAberto() {
  const m = document.getElementById('modal-zoom-foto');
  return Boolean(m && m.classList.contains('aberto'));
}

// ==========================================================================
// SIMULADOR INTERATIVO VINCULADO À AULA / TÓPICO
// ==========================================================================
function abrirSimulador() {
  const t = topicos[currentTopicIndex];
  const simUrl = getTopicSimulador(t);
  if (!simUrl) return;
  try {
    const cfg = getAulaConfig();
    salvarProgressoLocalAula();
    sessionStorage.setItem('origem_retorno', cfg.retornoUrl);
    sessionStorage.setItem('precificacao_retorno_url', cfg.retornoUrl);
    sessionStorage.setItem('multimetro_retorno_url', cfg.retornoUrl);
    sessionStorage.setItem('origem_topico', String(currentTopicIndex));
    sessionStorage.setItem('origem_card', currentExpandedCardIndex !== null ? String(currentExpandedCardIndex) : '');
  } catch (e) {}
  window.location.href = simUrl;
}

function fecharSimulador() {}
function isModalSimuladorAberto() { return false; }

// ==========================================================================
// PERSISTÊNCIA DE PROGRESSO, ARQUIVOS E APOSTILA OFICIAL
// ==========================================================================
function salvarProgressoLocalAula() {
  try {
    sessionStorage.setItem('progresso_topico_' + AULA_ATUAL_ID, String(currentTopicIndex));
    sessionStorage.setItem('progresso_card_' + AULA_ATUAL_ID, currentExpandedCardIndex !== null ? String(currentExpandedCardIndex) : '');
  } catch (e) {}
}

function abrirCentralArquivos() {
  try {
    const cfg = getAulaConfig();
    salvarProgressoLocalAula();
    sessionStorage.setItem('arquivos_retorno_url', cfg.retornoUrl);
    const t = topicos[currentTopicIndex];
    sessionStorage.setItem('arquivos_retorno_titulo', `Aula ${cfg.numero} (Tópico ` + (t ? t.numero : (currentTopicIndex + 1)) + ')');
    sessionStorage.setItem('arquivos_retorno_topico', String(currentTopicIndex));
    sessionStorage.setItem('arquivos_retorno_card', currentExpandedCardIndex !== null ? String(currentExpandedCardIndex) : '');
  } catch (e) {}
  window.location.href = getAulaConfig().arquivosUrl;
}

function abrirApostila() {
  const t = topicos[currentTopicIndex];
  const cfg = getAulaConfig();
  const modalImg = document.getElementById('modal-apostila-img');
  if (!window.CLAUTEC_MOBILE && modalImg) modalImg.src = t.imagemApostila;
  const modalTitulo = document.getElementById('modal-apostila-titulo-texto');
  if (modalTitulo) modalTitulo.textContent = cfg.tituloApostilaClautec + ' — ' + t.paginaApostila + ' (' + t.titulo + ')';
  const modal = document.getElementById('modal-apostila');
  if (modal) modal.classList.add('aberto');
  const btnFechar = document.getElementById('btn-fechar-modal');
  if (btnFechar) btnFechar.focus();
}

function fecharApostila(e) {
  if (e && e.target && e.target !== e.currentTarget && e.target.id !== 'btn-fechar-modal') return;
  const modal = document.getElementById('modal-apostila');
  if (modal) modal.classList.remove('aberto');
  const btnApostila = document.getElementById('btn-ver-apostila') || document.getElementById('btn-apostila-nav');
  if (btnApostila) btnApostila.focus();
}

function isModalApostilaAberto() {
  const modal = document.getElementById('modal-apostila');
  return Boolean(modal && modal.classList.contains('aberto'));
}

// ==========================================================================
// NAVEGAÇÃO ENTRE TÓPICOS E PERÍODOS (MANHÃ / TARDE)
// ==========================================================================
function selectTopic(index) {
  if (typeof topicos === 'undefined') return;
  if (index >= 0 && index < topicos.length) {
    const prevActiveId = document.activeElement ? document.activeElement.id : null;
    currentTopicIndex = index;
    salvarProgressoLocalAula();
    renderSlide();

    const keepFocusIds = [
      'btn-next', 'btn-prev', 'btn-bancada-nav', 'btn-arquivos-nav',
      'btn-apostila-nav', 'btn-quiz-nav', 'btn-voltar-menu',
      'btn-ver-apostila', 'btn-ver-simulador', 'btn-apostila-oficial'
    ];
    if (prevActiveId && keepFocusIds.includes(prevActiveId)) {
      const el = document.getElementById(prevActiveId);
      if (el && el.style.display !== 'none') el.focus();
      else {
        const btnNext = document.getElementById('btn-next');
        if (btnNext) btnNext.focus();
      }
    } else {
      const activeBtn = document.getElementById('topic-btn-' + index);
      if (activeBtn && !isModalApostilaAberto() && !isModalCardExpandidoAberto() && !isModalZoomFotoAberto()) {
        activeBtn.focus();
      }
    }
  }
}

window.__aulaLoadedAt = Date.now();
function abrirBancadaVirtual() {
  if (typeof salvarProgressoLocalAula === 'function') salvarProgressoLocalAula();
  var ret = (typeof AULA_CONFIG !== 'undefined' && AULA_CONFIG.retornoUrl) ? AULA_CONFIG.retornoUrl : 'cursos/eletrica/menu.html';
  var base = (typeof AULA_CONFIG !== 'undefined' && AULA_CONFIG.arquivosUrl && AULA_CONFIG.arquivosUrl.indexOf('../../') === 0) ? '../../' : '';
  window.location.href = base + 'bancada-eletrica.html?retorno=' + encodeURIComponent(ret);
}

function selecionarPeriodo(periodo) {
  if (typeof topicos === 'undefined') return;
  const primeiro = topicos.find(t => t.periodo === periodo);
  if (primeiro !== undefined) {
    selectTopic(primeiro.id);
  } else {
    selectTopic(periodo === 'manha' ? 0 : 5);
  }
}

function nextTopic() {
  if (currentTopicIndex < topicos.length - 1) {
    selectTopic(currentTopicIndex + 1);
  } else {
    const btnQuiz = document.getElementById('btn-quiz-nav') || document.getElementById('btn-quiz-top');
    if (btnQuiz) btnQuiz.focus();
  }
}

function prevTopic() {
  if (currentTopicIndex > 0) {
    selectTopic(currentTopicIndex - 1);
  }
}

function verificarRetornoSimulador() {
  try {
    const origemUrl = sessionStorage.getItem('origem_retorno') || sessionStorage.getItem('arquivos_retorno_url');
    let savedTopic = sessionStorage.getItem('origem_topico');
    let savedCard = sessionStorage.getItem('origem_card');

    if (savedTopic !== null && (!origemUrl || origemUrl === AULA_ATUAL_ID)) {
      sessionStorage.removeItem('origem_topico');
      sessionStorage.removeItem('origem_card');
      sessionStorage.removeItem('origem_retorno');
    } else {
      savedTopic = sessionStorage.getItem('progresso_topico_' + AULA_ATUAL_ID);
      savedCard = sessionStorage.getItem('progresso_card_' + AULA_ATUAL_ID);
    }

    if (savedTopic !== null && typeof topicos !== 'undefined') {
      const tIdx = parseInt(savedTopic, 10);
      if (!isNaN(tIdx) && tIdx >= 0 && tIdx < topicos.length) {
        selectTopic(tIdx);
        if (savedCard !== null && savedCard !== '') {
          setTimeout(() => {
            if (savedCard === 'tip') {
              expandirDica();
            } else {
              const cIdx = parseInt(savedCard, 10);
              if (!isNaN(cIdx) && topicos[tIdx].cards[cIdx]) expandirCard(cIdx);
            }
          }, 80);
        }
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function voltar() {
  if (window.ClautecCalc && window.ClautecCalc.isAberto()) {
    window.ClautecCalc.fechar();
    return true;
  }
  const arenaModal = document.getElementById('clautec-arena-modal');
  if (window.ClautecArena && arenaModal && arenaModal.classList.contains('aberto')) {
    window.ClautecArena.alternar(false);
    return true;
  }
  if (isModalZoomFotoAberto()) {
    fecharZoomFoto();
    return true;
  }
  if (isModalCardExpandidoAberto()) {
    fecharCardExpandido();
    return true;
  }
  if (isModalApostilaOficialAberto()) {
    fecharApostilaOficial();
    return true;
  }

  if (isModalApostilaAberto()) {
    fecharApostila();
    return true;
  }
  window.location.href = getAulaConfig().menuUrl;
  return true;
}

// ==========================================================================
// CONTROLE REMOTO TOTAL (D-PAD TV BOX) & TECLADO
// ==========================================================================
document.onkeydown = function(e) {
  // Se a Calculadora Global estiver aberta, não interfere
  if (window.ClautecCalc && window.ClautecCalc.isAberto()) return;

  const k = e.key;
  const code = e.keyCode;
  const isOK = (k === 'Enter' || k === 'Select' || code === 13 || code === 23 || code === 66);
  const isBack = (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || code === 27 || code === 8 || code === 4);

  // 0A. SE O MODAL DE ZOOM DA FOTO ESTIVER ABERTO
  if (isModalZoomFotoAberto()) {
    e.preventDefault();
    fecharZoomFoto();
    return;
  }

  // 0B. SE O MODAL DO SIMULADOR ESTIVER ABERTO
  if (isModalSimuladorAberto()) {
    if (isBack) {
      e.preventDefault();
      fecharSimulador();
      return;
    }
    return;
  }

  // 1. SE O MODAL DO CARD EXPANDIDO ESTIVER ABERTO
  if (isModalCardExpandidoAberto()) {
    if (isBack) {
      e.preventDefault();
      fecharCardExpandido();
      return;
    }
    if (k === 'e' || k === 'E') {
      e.preventDefault();
      abrirCentralArquivos();
      return;
    }
    if (k === 'f' || k === 'F') {
      e.preventDefault();
      abrirZoomFoto();
      return;
    }
    if (k === 's' || k === 'S') {
      const t = topicos[currentTopicIndex];
      if (getTopicSimulador(t)) {
        e.preventDefault();
        abrirSimulador();
        return;
      }
    }

    const activeModalId = document.activeElement ? document.activeElement.id : '';
    const simEl = document.getElementById('card-exp-sim-action');
    const hasSimulador = Boolean(simEl && simEl.style.display !== 'none');
    const photoBtn = document.getElementById('btn-zoom-foto');
    const hasPhoto = Boolean(photoBtn && photoBtn.offsetParent !== null);

    // 1A. FOCO NA FOTO DO PONTO (btn-zoom-foto)
    if (activeModalId === 'btn-zoom-foto') {
      if (isOK) { e.preventDefault(); abrirZoomFoto(); return; }
      if (k === 'ArrowRight') {
        e.preventDefault();
        if (hasSimulador) document.getElementById('btn-simulador-card').focus();
        else document.getElementById('btn-exp-next').focus();
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); document.getElementById('btn-exp-prev').focus(); return; }
      if (k === 'ArrowUp') { e.preventDefault(); document.getElementById('btn-fechar-card').focus(); return; }
      if (k === 'ArrowLeft') { e.preventDefault(); navCardExpandido(-1); return; }
      return;
    }

    // 1B. FOCO NO BOTÃO DO SIMULADOR (btn-simulador-card)
    if (activeModalId === 'btn-simulador-card') {
      if (isOK) { e.preventDefault(); abrirSimulador(); return; }
      if (k === 'ArrowLeft') {
        e.preventDefault();
        if (hasPhoto) photoBtn.focus();
        else document.getElementById('btn-exp-prev').focus();
        return;
      }
      if (k === 'ArrowDown' || k === 'ArrowRight') {
        e.preventDefault();
        document.getElementById('btn-exp-next').focus();
        return;
      }
      if (k === 'ArrowUp') {
        e.preventDefault();
        document.getElementById('btn-fechar-card').focus();
        return;
      }
      return;
    }

    // 1C. FOCO NO BOTÃO ANTERIOR (btn-exp-prev)
    if (activeModalId === 'btn-exp-prev') {
      if (isOK || k === 'ArrowLeft') { e.preventDefault(); navCardExpandido(-1); return; }
      if (k === 'ArrowRight') { e.preventDefault(); document.getElementById('btn-exp-next').focus(); return; }
      if (k === 'ArrowUp') {
        e.preventDefault();
        if (hasPhoto) photoBtn.focus();
        else if (hasSimulador) document.getElementById('btn-simulador-card').focus();
        else document.getElementById('btn-fechar-card').focus();
        return;
      }
      return;
    }

    // 1D. FOCO NO BOTÃO PRÓXIMO (btn-exp-next)
    if (activeModalId === 'btn-exp-next') {
      if (isOK || k === 'ArrowRight') { e.preventDefault(); navCardExpandido(1); return; }
      if (k === 'ArrowLeft') { e.preventDefault(); document.getElementById('btn-exp-prev').focus(); return; }
      if (k === 'ArrowUp') {
        e.preventDefault();
        if (hasSimulador) document.getElementById('btn-simulador-card').focus();
        else if (hasPhoto) photoBtn.focus();
        else document.getElementById('btn-fechar-card').focus();
        return;
      }
      return;
    }

    // 1E. FOCO NO BOTÃO FECHAR (btn-fechar-card)
    if (activeModalId === 'btn-fechar-card') {
      if (isOK) { e.preventDefault(); fecharCardExpandido(); return; }
      if (k === 'ArrowDown') {
        e.preventDefault();
        if (hasPhoto) photoBtn.focus();
        else if (hasSimulador) document.getElementById('btn-simulador-card').focus();
        else document.getElementById('btn-exp-next').focus();
        return;
      }
      if (k === 'ArrowLeft') { e.preventDefault(); document.getElementById('btn-exp-prev').focus(); return; }
      if (k === 'ArrowRight') { e.preventDefault(); document.getElementById('btn-exp-next').focus(); return; }
      return;
    }

    // Fallback dentro do modal expandido
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); navCardExpandido(1); return; }
    if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); navCardExpandido(-1); return; }
    if (k === 'ArrowUp') { e.preventDefault(); document.getElementById('btn-fechar-card').focus(); return; }
    if (k === 'ArrowDown') { e.preventDefault(); document.getElementById('btn-exp-next').focus(); return; }
    if (isOK) {
      e.preventDefault();
      if (hasPhoto) photoBtn.focus();
      else fecharCardExpandido();
      return;
    }
    return;
  }

  // 2. SE O MODAL DA APOSTILA OFICIAL ESTIVER ABERTO
  if (isModalApostilaOficialAberto()) {
    if (isBack) {
      e.preventDefault();
      fecharApostilaOficial();
      return;
    }
    if (k === 'ArrowLeft' || k === 'PageUp') {
      e.preventDefault();
      mudarPaginaOficial(-1);
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown') {
      e.preventDefault();
      mudarPaginaOficial(1);
      return;
    }
    if (isOK) {
      const active = document.activeElement ? document.activeElement.id : '';
      if (active === 'btn-oficial-prev') { e.preventDefault(); mudarPaginaOficial(-1); return; }
      if (active === 'btn-oficial-next') { e.preventDefault(); mudarPaginaOficial(1); return; }
      if (active === 'btn-fechar-modal-oficial') { e.preventDefault(); fecharApostilaOficial(); return; }
      e.preventDefault();
      fecharApostilaOficial();
      return;
    }
    return;
  }

  if (isModalApostilaAberto()) {
    if (isBack || isOK || k === 'a' || k === 'A') {
      e.preventDefault();
      fecharApostila();
      return;
    }
    if (k === 'e' || k === 'E') {
      e.preventDefault();
      abrirCentralArquivos();
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown') {
      e.preventDefault();
      nextTopic();
      return;
    }
    if (k === 'ArrowLeft' || k === 'PageUp') {
      e.preventDefault();
      prevTopic();
      return;
    }
    return;
  }

  // Botão Voltar do controle remoto (Android keyCode 4 ou Escape/Backspace)
  if (isBack) {
    e.preventDefault();
    if (e.repeat || (Date.now() - (window.__aulaLoadedAt || 0)) < 380) return;
    voltar();
    return;
  }

  // Atalhos de teclado
  if (k === 'e' || k === 'E') { e.preventDefault(); abrirCentralArquivos(); return; }
  if (k === 'a' || k === 'A' || k === 'o' || k === 'O' || k === 'p' || k === 'P') { e.preventDefault(); abrirApostilaOficial(); return; }
  if (k === 'o' || k === 'O') { e.preventDefault(); abrirApostilaOficial(); return; }
  if (k === 's' || k === 'S') {
    const t = topicos[currentTopicIndex];
    if (getTopicSimulador(t)) {
      e.preventDefault();
      abrirSimulador();
      return;
    }
  }
  if (k === 'm' || k === 'M') {
    const cfg = getAulaConfig();
    if (cfg.quizUrl) {
      e.preventDefault();
      window.location.href = cfg.quizUrl;
    }
    return;
  }

  // MAPA DE ELEMENTOS FOCÁVEIS PARA CONTROLE REMOTO
  const activeId = document.activeElement ? document.activeElement.id : '';
  const isVisEl = id => { const el = document.getElementById(id); return el && el.style.display !== 'none'; };
  const bottomNavIds = ['btn-voltar-menu', 'btn-prev', 'btn-next', 'btn-bancada-nav', 'btn-arquivos-nav', 'btn-apostila-nav', 'btn-quiz-nav'].filter(isVisEl);
  const topNavOrder = ['tab-manha', 'tab-tarde', 'clautec-top-widget', 'btn-calc-global', 'btn-quiz-top'].filter(isVisEl);
  const curTopic = topicos[currentTopicIndex];
  const periodoAtual = curTopic.periodo;
  const topicsFiltrados = topicos.filter(t => t.periodo === periodoAtual);
  const topicBtnIds = topicsFiltrados.map(t => 'topic-btn-' + t.id);

  // 3. SE O FOCO ESTIVER NA BARRA INFERIOR (BOTTOM NAV)
  if (bottomNavIds.includes(activeId)) {
    const idx = bottomNavIds.indexOf(activeId);
    if (k === 'ArrowRight') {
      e.preventDefault();
      const nextId = bottomNavIds[Math.min(idx + 1, bottomNavIds.length - 1)];
      document.getElementById(nextId).focus();
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      const prevId = bottomNavIds[Math.max(idx - 1, 0)];
      document.getElementById(prevId).focus();
      return;
    }
    if (k === 'ArrowUp') {
      e.preventDefault();
      if (activeId === 'btn-voltar-menu' || activeId === 'btn-prev') {
        const lastId = topicBtnIds[topicBtnIds.length - 1];
        if (lastId && document.getElementById(lastId)) document.getElementById(lastId).focus();
      } else {
        const tipBox = document.getElementById('slide-tip-box');
        if (tipBox) tipBox.focus();
      }
      return;
    }
    return;
  }

  // 4. SE O FOCO ESTIVER NA CAIXA DE DICA DO INSTRUTOR
  if (activeId === 'slide-tip-box') {
    if (k === 'ArrowUp') {
      e.preventDefault();
      const c2 = document.getElementById('card-item-2');
      if (c2) c2.focus();
      return;
    }
    if (k === 'ArrowDown' || k === 'ArrowRight') {
      e.preventDefault();
      document.getElementById('btn-next').focus();
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      const c3 = document.getElementById('card-item-3');
      if (c3) c3.focus();
      return;
    }
    return;
  }

  // 5. SE O FOCO ESTIVER EM UM DOS 4 CARDS DA AULA (SEQUENCIAL 1 -> 2 -> 3 -> 4 -> DICA)
  if (activeId.startsWith('card-item-')) {
    const cIdx = parseInt(activeId.replace('card-item-', ''), 10);
    if (k === 'ArrowRight') {
      e.preventDefault();
      if (cIdx === 0) { const el = document.getElementById('card-item-1'); if (el) el.focus(); }
      else if (cIdx === 1) { const el = document.getElementById('card-item-2'); if (el) el.focus(); }
      else if (cIdx === 2) { const el = document.getElementById('card-item-3'); if (el) el.focus(); }
      else if (cIdx === 3) { const tip = document.getElementById('slide-tip-box'); if (tip) tip.focus(); }
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      if (cIdx === 3) { const el = document.getElementById('card-item-2'); if (el) el.focus(); }
      else if (cIdx === 2) { const el = document.getElementById('card-item-1'); if (el) el.focus(); }
      else if (cIdx === 1) { const el = document.getElementById('card-item-0'); if (el) el.focus(); }
      else {
        const curTopicBtn = document.getElementById('topic-btn-' + currentTopicIndex);
        if (curTopicBtn) curTopicBtn.focus();
      }
      return;
    }
    if (k === 'ArrowDown') {
      e.preventDefault();
      if (cIdx === 0) { const el = document.getElementById('card-item-2'); if (el) el.focus(); }
      else if (cIdx === 1) { const el = document.getElementById('card-item-3'); if (el) el.focus(); }
      else {
        const tip = document.getElementById('slide-tip-box');
        if (tip) tip.focus();
      }
      return;
    }
    if (k === 'ArrowUp') {
      e.preventDefault();
      if (cIdx === 2) { const el = document.getElementById('card-item-0'); if (el) el.focus(); }
      else if (cIdx === 3) { const el = document.getElementById('card-item-1'); if (el) el.focus(); }
      else if (cIdx === 1) {
        // Card 1 (topo direito / "Baixo Investimento Inicial"): sobe para o botão Apostila Oficial
        const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
        if (btnOficial) btnOficial.focus();
        else {
          const btnSim = document.getElementById('btn-ver-simulador');
          if (btnSim && btnSim.style.display !== 'none') btnSim.focus();
          else document.getElementById('btn-quiz-top').focus();
        }
      } else {
        // Card 0 (topo esquerdo): sobe para o simulador se houver, ou para a Apostila Oficial
        const btnSim = document.getElementById('btn-ver-simulador');
        if (btnSim && btnSim.style.display !== 'none') btnSim.focus();
        else {
          const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
          if (btnOficial) btnOficial.focus();
          else document.getElementById('btn-quiz-top').focus();
        }
      }
      return;
    }
    return;
  }

  // 6. SE O FOCO ESTIVER NA BARRA LATERAL (LISTA DE TÓPICOS)
  if (topicBtnIds.includes(activeId)) {
    const idx = topicBtnIds.indexOf(activeId);
    if (k === 'ArrowDown') {
      e.preventDefault();
      if (idx < topicBtnIds.length - 1) {
        document.getElementById(topicBtnIds[idx + 1]).focus();
      } else {
        document.getElementById('btn-prev').focus();
      }
      return;
    }
    if (k === 'ArrowUp') {
      e.preventDefault();
      if (idx > 0) {
        document.getElementById(topicBtnIds[idx - 1]).focus();
      } else {
        document.getElementById(periodoAtual === 'manha' ? 'tab-manha' : 'tab-tarde').focus();
      }
      return;
    }
    if (k === 'ArrowRight') {
      e.preventDefault();
      const c0 = document.getElementById('card-item-0');
      if (c0) c0.focus();
      else {
        const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
        if (btnOficial) btnOficial.focus();
      }
      return;
    }
    return;
  }

  // 6B. SE O FOCO ESTIVER NO BOTÃO "SIMULADOR" DO HEADER DO SLIDE
  if (activeId === 'btn-ver-simulador') {
    if (k === 'ArrowRight') {
      e.preventDefault();
      const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
      if (btnOficial) btnOficial.focus();
      return;
    }
    if (k === 'ArrowDown') {
      e.preventDefault();
      const c0 = document.getElementById('card-item-0');
      if (c0) c0.focus();
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      const curTopicBtn = document.getElementById('topic-btn-' + currentTopicIndex);
      if (curTopicBtn) curTopicBtn.focus();
      return;
    }
    if (k === 'ArrowUp') {
      e.preventDefault();
      document.getElementById('btn-quiz-top').focus();
      return;
    }
    if (isOK) {
      e.preventDefault();
      abrirSimulador();
      return;
    }
    return;
  }

  // 7. SE O FOCO ESTIVER NO BOTÃO "SUPERVISÃO SPS • APOSTILA OFICIAL" OU "VER APOSTILA"
  if (activeId === 'btn-apostila-oficial' || activeId === 'btn-ver-apostila') {
    if (isOK) {
      e.preventDefault();
      abrirApostilaOficial();
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      const btnSim = document.getElementById('btn-ver-simulador');
      if (btnSim && btnSim.style.display !== 'none') {
        btnSim.focus();
      } else {
        const c0 = document.getElementById('card-item-0');
        if (c0) c0.focus();
        else {
          const curTopicBtn = document.getElementById('topic-btn-' + currentTopicIndex);
          if (curTopicBtn) curTopicBtn.focus();
          else if (topicBtnIds.length > 0) document.getElementById(topicBtnIds[0]).focus();
        }
      }
      return;
    }
    if (k === 'ArrowRight') {
      e.preventDefault();
      const c1 = document.getElementById('card-item-1');
      if (c1) c1.focus();
      return;
    }
    if (k === 'ArrowDown') {
      e.preventDefault();
      // Desce diretamente para o card 1 (Baixo Investimento Inicial) se existir, ou card 0
      const c1 = document.getElementById('card-item-1');
      if (c1) c1.focus();
      else {
        const c0 = document.getElementById('card-item-0');
        if (c0) c0.focus();
        else document.getElementById('btn-apostila-nav').focus();
      }
      return;
    }
    if (k === 'ArrowUp') {
      e.preventDefault();
      const btnQuiz = document.getElementById('btn-quiz-top');
      if (btnQuiz) btnQuiz.focus();
      else document.getElementById('tab-tarde').focus();
      return;
    }
    return;
  }

  // 7B. SE O FOCO ESTIVER NO WIDGET DO TOPO OU CALCULADORA
  if (activeId === 'clautec-top-widget' || activeId === 'btn-calc-global') {
    if (k === 'ArrowDown') {
      e.preventDefault();
      const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
      if (btnOficial) btnOficial.focus();
      else {
        const c1 = document.getElementById('card-item-1') || document.getElementById('card-item-0');
        if (c1) c1.focus();
      }
      return;
    }
  }

  // 8. SE O FOCO ESTIVER NO CABEÇALHO (TOP NAV)
  if (topNavOrder.includes(activeId)) {
    const idx = topNavOrder.indexOf(activeId);
    if (k === 'ArrowRight') {
      e.preventDefault();
      const nextId = topNavOrder[Math.min(idx + 1, topNavOrder.length - 1)];
      document.getElementById(nextId).focus();
      return;
    }
    if (k === 'ArrowLeft') {
      e.preventDefault();
      const prevId = topNavOrder[Math.max(idx - 1, 0)];
      document.getElementById(prevId).focus();
      return;
    }
    if (k === 'ArrowDown') {
      e.preventDefault();
      if (activeId === 'btn-quiz-top' || activeId === 'clautec-top-widget' || activeId === 'btn-calc-global') {
        const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
        if (btnOficial) btnOficial.focus();
        else {
          const c1 = document.getElementById('card-item-1') || document.getElementById('card-item-0');
          if (c1) c1.focus();
        }
      } else {
        const firstId = topicBtnIds[0];
        if (firstId && document.getElementById(firstId)) document.getElementById(firstId).focus();
      }
      return;
    }
    return;
  }

  // 9. SE NENHUM ELEMENTO RECONHECIDO ESTIVER FOCADO
  if (k === 'ArrowRight' || k === 'PageDown') {
    e.preventDefault();
    document.getElementById('btn-next').focus();
  } else if (k === 'ArrowLeft' || k === 'PageUp') {
    e.preventDefault();
    document.getElementById('btn-prev').focus();
  } else if (k === 'ArrowDown') {
    e.preventDefault();
    document.getElementById('btn-next').focus();
  } else if (k === 'ArrowUp') {
    e.preventDefault();
    const activeTopicBtn = document.getElementById('topic-btn-' + currentTopicIndex);
    if (activeTopicBtn) activeTopicBtn.focus();
  }
};

window.addEventListener('DOMContentLoaded', () => {
  aplicarConfiguracaoCabecalho();
  const retornou = verificarRetornoSimulador();
  if (!retornou) {
    renderSlide();
    const b = document.getElementById('btn-next');
    if (b) b.focus();
  }
});


// =========================================================================
// FUNÇÕES DE SUPERVISÃO PEDAGÓGICA (APOSTILA OFICIAL SPS / MARIA DA HORA)
// =========================================================================
let paginaOficialAtual = 1;
const TOTAL_PAGINAS_OFICIAL = 46;

function abrirApostilaOficial(pagParam) {
  const cfg = getAulaConfig();
  const totalPags = cfg.totalPaginasOficial || TOTAL_PAGINAS_OFICIAL;
  const t = (typeof topicos !== 'undefined' && topicos[currentTopicIndex]) ? topicos[currentTopicIndex] : {};
  let pag = pagParam || t.paginaOficial || 1;
  if (pag < 1) pag = 1;
  if (pag > totalPags) pag = totalPags;
  paginaOficialAtual = pag;

  const pagStr = cfg.apostilaOficialPad > 0 ? String(pag).padStart(cfg.apostilaOficialPad, '0') : String(pag);
  const modal = document.getElementById('modal-apostila-oficial');
  const img = document.getElementById('modal-oficial-img');
  const iframe = document.getElementById('modal-oficial-iframe');
  const modalTitulo = document.getElementById('modal-oficial-titulo-texto');
  const pagIndicador = document.getElementById('modal-oficial-pag-indicador');

  if (modal) {
    if (img) {
      img.src = `${cfg.apostilaOficialBase}${pagStr}${cfg.apostilaOficialExt}`;
    }
    if (iframe) {
      iframe.src = `apostila-oficial-sps.pdf#page=${pag}`;
    }
    if (modalTitulo) {
      const rot = t.rotuloOficial || ('Página ' + pag);
      modalTitulo.textContent = `${cfg.tituloApostilaOficial} — ${rot}${t.titulo ? ' (' + t.titulo + ')' : ''}`;
    }
    if (pagIndicador) {
      pagIndicador.textContent = `Pág. ${pag} / ${totalPags}`;
    }
    modal.classList.add('aberto');
    const btnFechar = document.getElementById('btn-fechar-modal-oficial');
    if (btnFechar) btnFechar.focus();
  } else {
    window.open(`apostila-oficial-sps.pdf#page=${pag}`, '_blank');
  }
}

function mudarPaginaOficial(delta) {
  const totalPags = getAulaConfig().totalPaginasOficial || TOTAL_PAGINAS_OFICIAL;
  let novaPag = paginaOficialAtual + delta;
  if (novaPag < 1) novaPag = 1;
  if (novaPag > totalPags) novaPag = totalPags;
  abrirApostilaOficial(novaPag);
}

function abrirApostilaOficialAba() {
  window.open(`apostila-oficial-sps.pdf#page=${paginaOficialAtual}`, '_blank');
}

function fecharApostilaOficial(e) {
  if (e && e.target && e.target !== e.currentTarget && e.target.id !== 'btn-fechar-modal-oficial') return;
  const modal = document.getElementById('modal-apostila-oficial');
  if (modal) modal.classList.remove('aberto');
  const btnOficial = document.getElementById('btn-apostila-oficial') || document.getElementById('btn-ver-apostila');
  if (btnOficial) btnOficial.focus();
}

function isModalApostilaOficialAberto() {
  const modal = document.getElementById('modal-apostila-oficial');
  return Boolean(modal && modal.classList.contains('aberto'));
}
