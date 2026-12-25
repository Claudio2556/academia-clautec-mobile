/**
 * RELÓGIO DIGITAL & ARENA DE COMPETIÇÕES CLAUTEC (CRONÔMETRO DE BANCADA)
 * 
 * Funcionalidades:
 * - Relógio digital permanente na tela em formato LED tecnológico (Hora real HH:MM:SS)
 * - Cronômetro progressivo de alta precisão (décimos de segundo) para testes práticos de bancada
 * - Temporizador regressivo (Desafios: 30s, 1m, 2m, 3m, 5m) com contagem regressiva e efeitos sonoros
 * - Registro de tempos e ranking dos alunos ("Quem descobre o defeito primeiro!")
 * - Modo Minimizado (Picture-in-Picture) que fica correndo no topo da tela enquanto o professor dá aula
 * - Compatibilidade 100% com Controle Remoto da TV (Setas, OK, Voltar/ESC e atalho tecla 'C')
 * - Persistência contínua: o tempo não zera se mudar de slide ou de página!
 */

(function () {
  'use strict';

  // Injeta estilos CSS avançados para TV e monitores
  const style = document.createElement('style');
  style.id = 'clautec-relogio-style';
  style.textContent = `
    /* FONTES LOCAIS 100% OFFLINE PARA TV E MONITORES - SEM BLOQUEIO DE REDE */

    /* BADGE COMPACTO DO TOPO */
    #clautec-top-widget {
      display: inline-flex;
      align-items: center;
      gap: 0.35vw;
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%);
      border: 2px solid #0284c7;
      border-radius: 999px;
      padding: 0.35vh 0.65vw;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
      cursor: pointer;
      user-select: none;
      font-family: 'Consolas', 'Courier New', monospace;
      white-space: nowrap;
      flex-shrink: 0;
      box-sizing: border-box;
      height: fit-content;
      align-self: center;
    }
    #clautec-top-widget.pos-fixed {
      position: fixed;
      top: 1.4vh;
      right: 2.2vw;
      z-index: 99999;
    }
    #clautec-top-widget:hover, #clautec-top-widget:focus {
      transform: scale(1.05);
      border-color: #ffd700 !important;
      box-shadow: 0 0 20px rgba(255, 215, 0, 0.8) !important;
      outline: 3px solid #ffd700 !important;
    }
    #clautec-top-widget.ativo-cronometro {
      border-color: #10b981;
      background: linear-gradient(135deg, rgba(6, 78, 59, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%);
    }
    .clautec-top-icon {
      font-size: clamp(11px, 0.95vw, 18px);
    }
    .clautec-top-relogio {
      font-size: clamp(10.5px, 0.92vw, 17px);
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 0.04em;
    }
    .clautec-top-cron-pill {
      display: none;
      background: #10b981;
      color: #064e3b;
      font-size: clamp(9px, 0.65vw, 12px);
      font-weight: 900;
      padding: 0.15vh 0.45vw;
      border-radius: 999px;
      letter-spacing: 0.03em;
    }
    .clautec-top-atalho {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffd700;
      font-size: clamp(8.5px, 0.6vw, 11.5px);
      font-weight: 800;
      padding: 0.12vh 0.38vw;
      border-radius: 6px;
      margin-left: 0.1vw;
    }

    /* MODAL ARENA DE COMPETIÇÕES */
    #clautec-arena-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(6, 9, 20, 0.96);
      z-index: 1000000;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 3vh 3vw;
      box-sizing: border-box;
      opacity: 0;
      transition: opacity 0.2s ease;
      font-family: Arial, Helvetica, sans-serif;
    }
    #clautec-arena-modal.aberto {
      display: flex;
      opacity: 1;
    }
    .arena-container {
      background: radial-gradient(circle at 50% 15%, #1e293b 0%, #0f172a 70%, #020617 100%);
      border: 3.5px solid #0284c7;
      border-radius: 28px;
      width: 90vw;
      max-width: 1100px;
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 80px rgba(0, 0, 0, 0.9), 0 0 50px rgba(2, 132, 199, 0.35);
      overflow: hidden;
      position: relative;
    }
    .arena-header {
      background: rgba(15, 23, 42, 0.85);
      border-bottom: 2px solid #334155;
      padding: 1.8vh 2.2vw;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1vw;
    }
    .arena-title-box {
      display: flex;
      align-items: center;
      gap: 0.9vw;
    }
    .arena-badge-trophy {
      font-size: clamp(28px, 2.4vw, 42px);
      animation: rotateTrophy 4s infinite ease-in-out;
    }
    @keyframes rotateTrophy {
      0%, 100% { transform: rotate(0deg); }
      25% { transform: rotate(-8deg); }
      75% { transform: rotate(8deg); }
    }
    .arena-title {
      font-size: clamp(20px, 1.6vw, 30px);
      font-weight: 900;
      color: #ffd700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      text-shadow: 0 2px 8px rgba(0,0,0,0.8);
    }
    .arena-sub {
      font-size: clamp(12px, 0.85vw, 15px);
      color: #94a3b8;
      font-weight: 600;
    }
    .arena-top-actions {
      display: flex;
      align-items: center;
      gap: 0.7vw;
    }
    .btn-arena-header {
      background: #1e293b;
      border: 2px solid #475569;
      color: #f8fafc;
      font-size: clamp(13px, 0.85vw, 16px);
      font-weight: 800;
      padding: 0.8vh 1.2vw;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-arena-header:focus, .btn-arena-header:hover {
      background: #334155;
      border-color: #ffd700 !important;
      outline: 3px solid #ffd700 !important;
      transform: scale(1.05);
    }
    .btn-arena-header.danger {
      background: linear-gradient(135deg, #ef4444, #b91c1c);
      border-color: #f87171;
    }

    /* SELETOR DE MODOS */
    .arena-mode-tabs {
      display: flex;
      background: #090d16;
      border-bottom: 2px solid #1e293b;
      padding: 0.8vh 2.2vw;
      gap: 1vw;
    }
    .mode-tab-btn {
      background: transparent;
      border: 2px solid transparent;
      color: #94a3b8;
      font-size: clamp(14px, 0.95vw, 18px);
      font-weight: 800;
      padding: 0.8vh 1.4vw;
      border-radius: 10px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5vw;
      transition: all 0.15s;
    }
    .mode-tab-btn:focus, .mode-tab-btn:hover {
      color: #ffd700;
      border-color: #ffd700 !important;
      outline: 3px solid #ffd700 !important;
      background: rgba(255, 255, 255, 0.08);
    }
    .mode-tab-btn.active {
      background: linear-gradient(135deg, #0284c7, #0369a1);
      color: #ffffff;
      border-color: #38bdf8;
      box-shadow: 0 4px 15px rgba(2, 132, 199, 0.4);
    }

    /* CORPO PRINCIPAL DA ARENA */
    .arena-body {
      padding: 2.5vh 3vw 2vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2vh;
      overflow-y: auto;
    }

    /* MOSTRADOR DIGITAL GIGANTE */
    .arena-display-stage {
      background: radial-gradient(circle at 50% 50%, #080f22 0%, #030712 100%);
      border: 3.5px solid #0284c7;
      border-radius: 22px;
      padding: 2vh 4vw 1.6vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.9), 0 0 30px rgba(2, 132, 199, 0.3);
      width: 100%;
      position: relative;
    }
    .arena-realtime-sub {
      font-family: 'Consolas', 'Courier New', monospace;
      color: #38bdf8;
      font-size: clamp(13px, 0.95vw, 17px);
      letter-spacing: 0.1em;
      margin-bottom: 0.5vh;
    }
    .arena-huge-digits {
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: clamp(52px, 5.8vw, 100px);
      font-weight: 900;
      color: #f8fafc;
      letter-spacing: 0.06em;
      text-shadow: 0 0 15px rgba(56, 189, 248, 0.6);
      line-height: 1;
      display: flex;
      align-items: baseline;
    }
    .arena-huge-digits.warning {
      color: #fbbf24;
      text-shadow: 0 0 25px rgba(251, 191, 36, 0.8);
    }
    .arena-huge-digits.danger {
      color: #ef4444;
      text-shadow: 0 0 35px rgba(239, 68, 68, 0.95);
      animation: blinkDanger 0.8s infinite alternate;
    }
    @keyframes blinkDanger {
      from { opacity: 1; transform: scale(1); }
      to { opacity: 0.85; transform: scale(1.02); }
    }
    .digits-millis {
      font-size: clamp(26px, 2.9vw, 50px);
      color: #38bdf8;
      margin-left: 0.3vw;
    }

    /* BARRA DE PROGRESSO DO TEMPO */
    .arena-progress-wrap {
      width: 100%;
      height: 14px;
      background: #1e293b;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 1.2vh;
      border: 1px solid #334155;
    }
    .arena-progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10b981, #38bdf8);
      transition: width 0.1s linear, background 0.3s;
    }
    .arena-progress-fill.warning {
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
    }
    .arena-progress-fill.danger {
      background: linear-gradient(90deg, #dc2626, #ef4444);
    }

    /* PRESETS DE TEMPO PARA DESAFIOS */
    .arena-presets-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.8vw;
      width: 100%;
      flex-wrap: wrap;
    }
    .btn-preset {
      background: #1e293b;
      border: 2px solid #475569;
      color: #cbd5e1;
      font-size: clamp(13px, 0.9vw, 17px);
      font-weight: 800;
      padding: 0.8vh 1.4vw;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-preset:focus, .btn-preset:hover {
      background: #0284c7;
      border-color: #ffd700 !important;
      outline: 3px solid #ffd700 !important;
      color: #fff;
      transform: scale(1.05);
    }
    .btn-preset.active {
      background: linear-gradient(135deg, #d97706, #b45309);
      border-color: #fbbf24;
      color: #fff;
      box-shadow: 0 0 15px rgba(245, 158, 11, 0.4);
    }

    /* BOTÕES DE CONTROLE PRINCIPAL */
    .arena-controls-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.2vw;
      width: 100%;
      margin-top: 0.5vh;
    }
    .btn-arena-action {
      font-size: clamp(16px, 1.2vw, 22px);
      font-weight: 900;
      padding: 1.4vh 2.6vw;
      border-radius: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.6vw;
      border: 3px solid transparent;
      transition: all 0.16s ease;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .btn-arena-action:focus, .btn-arena-action:hover {
      transform: scale(1.06);
      border-color: #ffd700 !important;
      outline: 4px solid #ffd700 !important;
      outline-offset: 3px !important;
      box-shadow: 0 0 35px rgba(255, 215, 0, 0.85) !important;
    }
    .btn-arena-action.play {
      background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
      color: #ffffff;
      box-shadow: 0 8px 25px rgba(22, 163, 74, 0.5);
      border-color: #4ade80;
    }
    .btn-arena-action.pause {
      background: linear-gradient(135deg, #eab308 0%, #ca8a04 100%);
      color: #0f172a;
      box-shadow: 0 8px 25px rgba(234, 179, 8, 0.5);
      border-color: #fde047;
    }
    .btn-arena-action.lap {
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
      color: #ffffff;
      box-shadow: 0 8px 25px rgba(2, 132, 199, 0.5);
      border-color: #38bdf8;
    }
    .btn-arena-action.reset {
      background: linear-gradient(135deg, #475569 0%, #334155 100%);
      color: #cbd5e1;
      border-color: #64748b;
    }

    /* PLACAR / TABELA DE RECORDES DOS ALUNOS */
    .arena-laps-box {
      width: 100%;
      background: #090d16;
      border: 2px solid #1e293b;
      border-radius: 16px;
      padding: 1.5vh 1.8vw;
      max-height: 22vh;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.8vh;
    }
    .arena-laps-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #94a3b8;
      font-size: clamp(12px, 0.8vw, 15px);
      font-weight: 800;
      border-bottom: 1px solid #1e293b;
      padding-bottom: 0.6vh;
      text-transform: uppercase;
    }
    .arena-lap-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.6vh 1vw;
      background: #111827;
      border-radius: 10px;
      font-size: clamp(13px, 0.9vw, 17px);
      font-weight: bold;
    }
    .arena-lap-row.recorde {
      background: linear-gradient(90deg, rgba(245, 158, 11, 0.25) 0%, rgba(17, 24, 39, 0.9) 100%);
      border-left: 4px solid #fbbf24;
      color: #fef08a;
    }
    .lap-num { color: #38bdf8; font-weight: 900; }
    .lap-time { font-family: 'Share Tech Mono', Consolas, monospace; font-size: 1.1em; }
    .lap-badge-rec {
      background: #fbbf24;
      color: #090d16;
      font-size: 0.75em;
      font-weight: 900;
      padding: 2px 8px;
      border-radius: 999px;
      margin-left: 0.5vw;
    }

    /* RODAPÉ E DICAS DE CONTROLE */
    .arena-footer {
      background: #090d16;
      border-top: 1px solid #1e293b;
      padding: 1vh 2.2vw;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: clamp(11.5px, 0.8vw, 14px);
      color: #94a3b8;
    }
    .arena-pill {
      background: #1e293b;
      border: 1px solid #475569;
      color: #ffd700;
      padding: 2px 7px;
      border-radius: 6px;
      font-weight: 800;
    }
  `;
  document.head.appendChild(style);

  // ESTADO GLOBAL DO CRONÔMETRO E TEMPORIZADOR
  const STORAGE_KEY_ESTADO = 'clautec_cronometro_estado';
  const STORAGE_KEY_HORAS = 'clautec_ajuste_horas';

  let modoAtual = 'cronometro'; // 'cronometro' | 'temporizador'
  let estadoExecucao = 'parado'; // 'parado' | 'rodando' | 'pausado'
  let tempoInicio = 0;
  let tempoDecorrido = 0; // em milissegundos
  let tempoAlvoTemporizador = 120000; // padrão: 2 minutos (120s)
  let timerInterval = null;
  let sonsAtivos = true;
  let voltasAlunos = [];
  let ultimoSegundoAlerta = -1;

  // SÍNTESE DE ÁUDIO VIA WEB AUDIO API (100% OFFLINE)
  let audioCtx = null;
  let audioFimCache = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function emitirBip(freq = 880, duracao = 0.1, tipo = 'sine') {
    if (!sonsAtivos) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracao);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (e) {}
      };
      osc.start();
      osc.stop(ctx.currentTime + duracao);
    } catch (e) {}
  }

  function somInicioCompeticao() {
    emitirBip(587.33, 0.1, 'triangle');
    setTimeout(() => emitirBip(880, 0.25, 'sine'), 120);
  }

  function somFimDeTempo() {
    // Toca som de apito longo / buzzer
    emitirBip(440, 0.15, 'sawtooth');
    setTimeout(() => emitirBip(330, 0.45, 'sawtooth'), 150);
    // Toca certa.mp3 reutilizando instância em cache
    try {
      if (!audioFimCache) {
        audioFimCache = new Audio('certa.mp3');
        audioFimCache.volume = 0.8;
      }
      audioFimCache.currentTime = 0;
      audioFimCache.play().catch(() => {});
    } catch (e) {}
  }

  function somAlertaContagem() {
    emitirBip(987.77, 0.08, 'sine');
  }

  function somMarcarVolta() {
    emitirBip(1174.66, 0.12, 'sine');
  }

  // FORMATAÇÃO DE TEMPO
  function formatarTempoDisplay(ms) {
    if (!Number.isFinite(ms) || ms < 0) ms = 0;
    const totalSeg = Math.floor(ms / 1000);
    const m = Math.floor(totalSeg / 60);
    const s = totalSeg % 60;
    const d = Math.floor((ms % 1000) / 100); // décimos de segundo
    const mStr = String(m).padStart(2, '0');
    const sStr = String(s).padStart(2, '0');
    return { principal: `${mStr}:${sStr}`, decimo: `.${d}` };
  }

  function lerAjusteHorasSeguro() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HORAS);
      const val = parseInt(raw !== null ? raw : '0', 10);
      return (Number.isFinite(val) && val >= -24 && val <= 24) ? val : 0;
    } catch (e) {
      return 0;
    }
  }

  let ajusteHoras = lerAjusteHorasSeguro();

  function ajustarHorasRelogio(delta) {
    ajusteHoras = Math.max(-24, Math.min(24, (Number.isFinite(ajusteHoras) ? ajusteHoras : 0) + delta));
    try {
      localStorage.setItem(STORAGE_KEY_HORAS, String(ajusteHoras));
    } catch (e) {}
    atualizarDisplay();
  }

  function formatarHoraReal() {
    const offsetSeg = Number.isFinite(ajusteHoras) ? ajusteHoras : 0;
    const d = new Date(Date.now() + (offsetSeg * 3600000));
    if (isNaN(d.getTime())) return '00:00:00';
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function sanitizarVoltas(lista) {
    if (!Array.isArray(lista)) return [];
    return lista
      .filter(v => v && Number.isFinite(Number(v.tempoMs)) && Number(v.tempoMs) >= 0)
      .slice(0, 50)
      .map((v, idx, arr) => {
        const ms = Number(v.tempoMs);
        const fmt = formatarTempoDisplay(ms);
        return {
          alunoNum: Number.isFinite(Number(v.alunoNum)) && Number(v.alunoNum) > 0 ? Number(v.alunoNum) : (arr.length - idx),
          tempoMs: ms,
          tempoFormatado: typeof v.tempoFormatado === 'string' && v.tempoFormatado.trim() ? v.tempoFormatado : `${fmt.principal}${fmt.decimo}s`
        };
      });
  }

  function salvarEstado() {
    try {
      const payload = JSON.stringify({
        modo: modoAtual === 'temporizador' ? 'temporizador' : 'cronometro',
        estadoExecucao: estadoExecucao,
        tempoDecorrido: Number.isFinite(tempoDecorrido) && tempoDecorrido >= 0 ? tempoDecorrido : 0,
        epochUltimoSave: Date.now(),
        tempoAlvo: Number.isFinite(tempoAlvoTemporizador) && tempoAlvoTemporizador >= 5000 ? tempoAlvoTemporizador : 120000,
        voltas: sanitizarVoltas(voltasAlunos)
      });
      localStorage.setItem(STORAGE_KEY_ESTADO, payload);
      sessionStorage.setItem(STORAGE_KEY_ESTADO, payload);
    } catch (e) {}
  }

  function carregarEstadoPersistido() {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY_ESTADO) || sessionStorage.getItem(STORAGE_KEY_ESTADO);
      if (!salvo) return;
      const parsed = JSON.parse(salvo);
      if (!parsed || typeof parsed !== 'object') return;

      modoAtual = parsed.modo === 'temporizador' ? 'temporizador' : 'cronometro';
      tempoAlvoTemporizador = (Number.isFinite(Number(parsed.tempoAlvo)) && Number(parsed.tempoAlvo) >= 5000)
        ? Number(parsed.tempoAlvo)
        : 120000;
      tempoDecorrido = (Number.isFinite(Number(parsed.tempoDecorrido)) && Number(parsed.tempoDecorrido) >= 0)
        ? Number(parsed.tempoDecorrido)
        : 0;
      voltasAlunos = sanitizarVoltas(parsed.voltas);

      if (parsed.estadoExecucao === 'rodando') {
        const deltaNavegacao = Number.isFinite(Number(parsed.epochUltimoSave))
          ? Math.max(0, Date.now() - Number(parsed.epochUltimoSave))
          : 0;
        tempoDecorrido += deltaNavegacao;

        if (modoAtual === 'temporizador' && tempoDecorrido >= tempoAlvoTemporizador) {
          tempoDecorrido = tempoAlvoTemporizador;
          estadoExecucao = 'parado';
        } else {
          estadoExecucao = 'pausado';
          window.__clautecRetomarAutomatico = true;
        }
      } else if (parsed.estadoExecucao === 'pausado') {
        estadoExecucao = 'pausado';
      }
    } catch (e) {
      modoAtual = 'cronometro';
      estadoExecucao = 'parado';
      tempoDecorrido = 0;
      tempoAlvoTemporizador = 120000;
      voltasAlunos = [];
    }
  }

  carregarEstadoPersistido();
  window.addEventListener('pagehide', salvarEstado);
  window.addEventListener('beforeunload', salvarEstado);

  // ATUALIZAÇÃO DA INTERFACE
  function atualizarDisplay() {
    try {
      const horaAgora = formatarHoraReal();
      const lblHoraTopo = document.getElementById('clautec-top-relogio-txt');
      if (lblHoraTopo) {
        if (estadoExecucao === 'rodando') {
          const tObj = modoAtual === 'cronometro' ? formatarTempoDisplay(tempoDecorrido) : formatarTempoDisplay(Math.max(0, tempoAlvoTemporizador - tempoDecorrido));
          lblHoraTopo.textContent = `⏰ ${horaAgora} ⏱️ ${tObj.principal}`;
        } else if (estadoExecucao === 'pausado') {
          const tObj = modoAtual === 'cronometro' ? formatarTempoDisplay(tempoDecorrido) : formatarTempoDisplay(Math.max(0, tempoAlvoTemporizador - tempoDecorrido));
          lblHoraTopo.textContent = `⏰ ${horaAgora} ⏸ ${tObj.principal}`;
        } else {
          lblHoraTopo.textContent = `⏰ ${horaAgora}`;
        }
      }

      const realTimeArena = document.getElementById('arena-realtime-lbl');
      if (realTimeArena) realTimeArena.textContent = `⏰ HORA: ${horaAgora}${ajusteHoras !== 0 ? ` (${ajusteHoras > 0 ? '+' : ''}${ajusteHoras}h)` : ''}`;

      const elNum = document.getElementById('arena-digits-num');
      const elDec = document.getElementById('arena-digits-dec');
      const digitosMain = document.getElementById('arena-digits-main');
      const progressFill = document.getElementById('arena-prog-fill');

      let msExibir = 0;
      let pct = 0;

      if (modoAtual === 'cronometro') {
        msExibir = tempoDecorrido;
        if (progressFill) progressFill.style.display = 'none';
        if (digitosMain) digitosMain.className = 'arena-huge-digits';
      } else {
        // Temporizador regressivo
        const restante = Math.max(0, tempoAlvoTemporizador - tempoDecorrido);
        msExibir = restante;
        pct = Math.min(100, (tempoDecorrido / tempoAlvoTemporizador) * 100);
        if (progressFill) {
          progressFill.style.display = 'block';
          progressFill.style.width = (100 - pct) + '%';
          if (restante <= 10000) {
            progressFill.className = 'arena-progress-fill danger';
          } else if (restante <= (tempoAlvoTemporizador * 0.35)) {
            progressFill.className = 'arena-progress-fill warning';
          } else {
            progressFill.className = 'arena-progress-fill';
          }
        }

        if (digitosMain) {
          if (restante <= 10000 && restante > 0) {
            digitosMain.className = 'arena-huge-digits danger';
            const segRest = Math.ceil(restante / 1000);
            if (segRest !== ultimoSegundoAlerta && estadoExecucao === 'rodando') {
              ultimoSegundoAlerta = segRest;
              somAlertaContagem();
            }
          } else if (restante <= (tempoAlvoTemporizador * 0.35)) {
            digitosMain.className = 'arena-huge-digits warning';
          } else {
            digitosMain.className = 'arena-huge-digits';
          }
        }
      }

      const fmt = formatarTempoDisplay(msExibir);
      if (elNum) {
        elNum.textContent = fmt.principal;
      } else if (digitosMain && digitosMain.childNodes && digitosMain.childNodes.length > 0) {
        if (digitosMain.childNodes[0].nodeType === 3) {
          digitosMain.childNodes[0].nodeValue = fmt.principal;
        } else {
          digitosMain.childNodes[0].textContent = fmt.principal;
        }
      }
      if (elDec) elDec.textContent = fmt.decimo;
    } catch (e) {
      console.warn("Erro ao atualizar relogio:", e);
    }
  }

  // AÇÕES DO CRONÔMETRO
  function iniciarOuPausar() {
    getAudioContext();
    const btnAction = document.getElementById('btn-arena-start');

    if (estadoExecucao === 'rodando') {
      // Pausa
      estadoExecucao = 'pausado';
      clearInterval(timerInterval);
      timerInterval = null;
      if (btnAction) {
        btnAction.className = 'btn-arena-action play';
        btnAction.innerHTML = '▶️ CONTINUAR [OK]';
      }
      atualizarBadgeTopo();
      salvarEstado();
    } else {
      // Inicia ou Continua
      if (modoAtual === 'temporizador' && tempoDecorrido >= tempoAlvoTemporizador) {
        tempoDecorrido = 0;
      }
      estadoExecucao = 'rodando';
      tempoInicio = performance.now() - tempoDecorrido;
      somInicioCompeticao();

      if (btnAction) {
        btnAction.className = 'btn-arena-action pause';
        btnAction.innerHTML = '⏸ PAUSAR [OK]';
      }

      timerInterval = setInterval(() => {
        try {
          tempoDecorrido = performance.now() - tempoInicio;

          if (modoAtual === 'temporizador' && tempoDecorrido >= tempoAlvoTemporizador) {
            tempoDecorrido = tempoAlvoTemporizador;
            clearInterval(timerInterval);
            timerInterval = null;
            estadoExecucao = 'parado';
            somFimDeTempo();
            if (btnAction) {
              btnAction.className = 'btn-arena-action play';
              btnAction.innerHTML = '▶️ REINICIAR [OK]';
            }
          }

          atualizarDisplay();
        } catch (e) {}
      }, 100);

      atualizarBadgeTopo();
      salvarEstado();
    }
  }

  function zerarTempo() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    estadoExecucao = 'parado';
    tempoDecorrido = 0;
    ultimoSegundoAlerta = -1;

    const btnAction = document.getElementById('btn-arena-start');
    if (btnAction) {
      btnAction.className = 'btn-arena-action play';
      btnAction.innerHTML = '▶️ INICIAR [OK]';
    }

    atualizarDisplay();
    atualizarBadgeTopo();
    salvarEstado();
  }

  function marcarVoltaAluno() {
    if (tempoDecorrido <= 0) return;
    somMarcarVolta();
    const tempoAtualMs = modoAtual === 'cronometro' ? tempoDecorrido : (tempoAlvoTemporizador - tempoDecorrido);
    const fmt = formatarTempoDisplay(tempoAtualMs);
    const tempoTexto = `${fmt.principal}${fmt.decimo}s`;

    const lapObj = {
      alunoNum: voltasAlunos.length + 1,
      tempoMs: tempoAtualMs,
      tempoFormatado: tempoTexto
    };
    voltasAlunos.unshift(lapObj);
    renderizarTabelaVoltas();
    salvarEstado();
  }

  function renderizarTabelaVoltas() {
    const container = document.getElementById('arena-laps-list');
    if (!container) return;

    voltasAlunos = sanitizarVoltas(voltasAlunos);

    if (voltasAlunos.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; color:#64748b; padding:1.2vh 0; font-size:14px;">
          Nenhum tempo marcado ainda. Clique em <b>🚩 MARCAR ALUNO</b> durante a prova prática!
        </div>
      `;
      return;
    }

    // Ordena tempos únicos do menor (mais rápido) para o maior para classificar 1º, 2º e 3º lugar
    const temposOrdenados = [...new Set(voltasAlunos.map(v => v.tempoMs))].sort((a, b) => a - b);

    const medalhas = [
      { label: '🏆 1º LUGAR', bg: '#fbbf24', color: '#090d16' },
      { label: '🥈 2º LUGAR', bg: '#cbd5e1', color: '#0f172a' },
      { label: '🥉 3º LUGAR', bg: '#d97706', color: '#ffffff' }
    ];

    let html = '';
    voltasAlunos.forEach(v => {
      const pos = temposOrdenados.indexOf(v.tempoMs);
      const podio = (pos >= 0 && pos <= 2) ? medalhas[pos] : null;
      const isFirst = (pos === 0);

      html += `
        <div class="arena-lap-row ${isFirst ? 'recorde' : ''}">
          <div>
            <span class="lap-num">ALUNO ${Number(v.alunoNum)}</span>
            ${podio ? `<span class="lap-badge-rec" style="background:${podio.bg};color:${podio.color};">${podio.label}</span>` : ''}
          </div>
          <div class="lap-time">${String(v.tempoFormatado).replace(/[<>&"']/g, '')}</div>
        </div>
      `;
    });
    container.innerHTML = html;
  }

  function limparRanking() {
    voltasAlunos = [];
    renderizarTabelaVoltas();
    salvarEstado();
  }

  function selecionarModo(modo) {
    if (modoAtual === modo) return;
    modoAtual = modo;

    const tabCron = document.getElementById('mode-tab-cron');
    const tabTimer = document.getElementById('mode-tab-timer');
    const presetsBar = document.getElementById('arena-presets-bar');
    const btnLap = document.getElementById('btn-arena-lap');

    if (modo === 'cronometro') {
      if (tabCron) tabCron.className = 'mode-tab-btn active';
      if (tabTimer) tabTimer.className = 'mode-tab-btn';
      if (presetsBar) presetsBar.style.display = 'none';
      if (btnLap) btnLap.style.display = 'inline-flex';
    } else {
      if (tabCron) tabCron.className = 'mode-tab-btn';
      if (tabTimer) tabTimer.className = 'mode-tab-btn active';
      if (presetsBar) presetsBar.style.display = 'flex';
      if (btnLap) btnLap.style.display = 'none';
    }

    zerarTempo();

    setTimeout(() => {
      const active = document.activeElement;
      const visible = getVisibleArenaButtons();
      if (!active || !visible.includes(active)) {
        const btnStart = document.getElementById('btn-arena-start');
        if (btnStart) btnStart.focus();
      }
    }, 40);
  }

  function selecionarPresetTempo(segundos, elementoBtn) {
    tempoAlvoTemporizador = segundos * 1000;
    zerarTempo();

    document.querySelectorAll('.btn-preset').forEach(b => b.classList.remove('active'));
    if (elementoBtn) elementoBtn.classList.add('active');
  }

  function atualizarBadgeTopo() {
    const widget = document.getElementById('clautec-top-widget');
    const cronPill = document.getElementById('clautec-cron-pill');
    if (!widget) return;

    if (estadoExecucao === 'rodando') {
      widget.classList.add('ativo-cronometro');
      if (cronPill) {
        cronPill.style.display = 'inline-block';
        cronPill.textContent = modoAtual === 'cronometro' ? 'CRONÔMETRO' : 'DESAFIO';
      }
    } else {
      widget.classList.remove('ativo-cronometro');
      if (cronPill) cronPill.style.display = 'none';
    }
  }

  function getVisibleArenaButtons() {
    const modal = document.getElementById('clautec-arena-modal');
    if (!modal) return [];
    const all = Array.from(modal.querySelectorAll('button'));
    return all.filter(b => {
      if (b.disabled) return false;
      if (b.offsetParent === null) return false;
      const s = window.getComputedStyle(b);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
      return true;
    });
  }

  function moverFocoArena(dir) {
    const btns = getVisibleArenaButtons();
    if (!btns.length) return;
    const atual = document.activeElement;

    if (!atual || !btns.includes(atual)) {
      const btnStart = document.getElementById('btn-arena-start');
      if (btnStart && btns.includes(btnStart)) {
        btnStart.focus();
      } else {
        btns[0].focus();
      }
      return;
    }

    const a = atual.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;

    let melhor = null;
    let melhorDist = Infinity;

    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      if (b === atual) continue;
      const r = b.getBoundingClientRect();
      const bx = r.left + r.width / 2;
      const by = r.top + r.height / 2;
      const dx = bx - ax;
      const dy = by - ay;

      let valido = false;
      if (dir === 'right' && dx > 8) valido = true;
      if (dir === 'left' && dx < -8) valido = true;
      if (dir === 'down' && dy > 8) valido = true;
      if (dir === 'up' && dy < -8) valido = true;

      if (!valido) continue;

      const dist = (dir === 'left' || dir === 'right')
        ? Math.abs(dx) + Math.abs(dy) * 2.5
        : Math.abs(dy) + Math.abs(dx) * 1.8;

      if (dist < melhorDist) {
        melhorDist = dist;
        melhor = b;
      }
    }

    if (melhor) {
      melhor.focus();
    } else {
      const idx = btns.indexOf(atual);
      if (dir === 'down' || dir === 'right') {
        btns[(idx + 1) % btns.length].focus();
      } else {
        btns[(idx - 1 + btns.length) % btns.length].focus();
      }
    }
  }

  let elementoFocadoAntesDaArena = null;

  function alternarArena(forcarAbrir = null) {
    const modal = document.getElementById('clautec-arena-modal');
    if (!modal) return;
    const abrir = forcarAbrir !== null ? forcarAbrir : !modal.classList.contains('aberto');

    if (abrir) {
      if (document.activeElement && document.activeElement !== document.body && !modal.contains(document.activeElement)) {
        elementoFocadoAntesDaArena = document.activeElement;
      }
      modal.classList.add('aberto');
      atualizarDisplay();
      renderizarTabelaVoltas();
      setTimeout(() => {
        const btnStart = document.getElementById('btn-arena-start');
        if (btnStart) {
          btnStart.focus();
        } else {
          const btns = getVisibleArenaButtons();
          if (btns.length) btns[0].focus();
        }
      }, 50);
    } else {
      modal.classList.remove('aberto');
      if (elementoFocadoAntesDaArena && document.body.contains(elementoFocadoAntesDaArena) && elementoFocadoAntesDaArena.offsetParent !== null) {
        elementoFocadoAntesDaArena.focus();
      } else {
        const widget = document.getElementById('clautec-top-widget');
        if (widget) widget.focus();
      }
    }
  }

  // INJEÇÃO DO WIDGET NO DOM
  function inicializarWidget() {
    if (document.getElementById('clautec-top-widget')) return;

    // 1. Badge do topo
    const widget = document.createElement('div');
    widget.id = 'clautec-top-widget';
    widget.className = 'focusable'; // Garante foco e navegação via controle remoto
    widget.setAttribute('role', 'button');
    widget.tabIndex = 0;
    widget.title = 'Clique ou aperte a tecla [C] para abrir a Arena de Competições';
    widget.onclick = () => alternarArena(true);
    widget.onkeydown = (e) => {
      const code = e.keyCode;
      const k = e.key;
      if (k === 'Enter' || k === ' ' || code === 13 || code === 23 || code === 66) {
        e.preventDefault();
        e.stopPropagation();
        alternarArena(true);
      }
    };
    widget.innerHTML = `
      <span class="clautec-top-icon">⏱️</span>
      <span class="clautec-top-relogio" id="clautec-top-relogio-txt">--:--:--</span>
      <span class="clautec-top-cron-pill" id="clautec-cron-pill">RODANDO</span>
      <span class="clautec-top-atalho">[OK] Cronômetro</span>
    `;

    // Inserção inteligente: coloca na barra de controles do topo NUNCA sobrepondo botões do sistema
    const stageTopBar = document.querySelector('.stage-top-bar');
    const stageButtons = stageTopBar ? (stageTopBar.querySelector('div[style*="display:flex"]') || stageTopBar.querySelector('div:last-child')) : null;
    const topControls = document.querySelector('.top-controls');
    const topActions = document.querySelector('.top-actions');
    const periodTabs = document.querySelector('.period-tabs');
    const btnQuiz = document.getElementById('btn-quiz-top');
    const topBar = document.querySelector('.top-bar');
    const btnArquivos = document.getElementById('btn-arquivos');
    const btnMenu = document.getElementById('btn-menu');
    const headerFlexRight = document.querySelector('.header div[style*="display:flex"]:last-child');
    const headerEl = document.querySelector('.header');

    if (stageButtons) {
      stageButtons.insertBefore(widget, stageButtons.firstChild);
    } else if (topControls) {
      topControls.insertBefore(widget, topControls.firstChild);
    } else if (topActions) {
      topActions.insertBefore(widget, topActions.firstChild);
    } else if (periodTabs) {
      if (btnQuiz) {
        periodTabs.insertBefore(widget, btnQuiz);
      } else {
        periodTabs.appendChild(widget);
      }
    } else if (btnArquivos && btnArquivos.parentElement && btnArquivos.parentElement !== document.body) {
      // Animações de máquina de lavar e defeitos: coloca dentro do grupo de botões do topo antes de Arquivos
      btnArquivos.parentElement.insertBefore(widget, btnArquivos);
    } else if (btnMenu && btnMenu.parentElement && btnMenu.parentElement !== document.body && btnMenu.parentElement.tagName !== 'MAIN') {
      btnMenu.parentElement.insertBefore(widget, btnMenu);
    } else if (headerFlexRight) {
      headerFlexRight.insertBefore(widget, headerFlexRight.firstChild);
    } else if (topBar) {
      topBar.appendChild(widget);
    } else if (headerEl && window.getComputedStyle(headerEl).display.includes('flex')) {
      headerEl.appendChild(widget);
    } else {
      widget.classList.add('pos-fixed');
      document.body.appendChild(widget);
      garantirSemSobreposicao(widget);
    }

    // Garante que a calculadora global fique imediatamente ao lado do relógio quando já carregada
    if (window.ClautecCalc && typeof window.ClautecCalc.posicionarAoLadoRelogio === 'function') {
      window.ClautecCalc.posicionarAoLadoRelogio();
    }

    // 2. Modal Completo da Arena
    const modal = document.createElement('div');
    modal.id = 'clautec-arena-modal';
    modal.innerHTML = `
      <div class="arena-container">
        <!-- CABEÇALHO -->
        <div class="arena-header">
          <div class="arena-title-box">
            <span class="arena-badge-trophy">🏆</span>
            <div>
              <div class="arena-title">ARENA DE DESAFIOS CLAUTEC</div>
              <div class="arena-sub">Cronômetro de Bancada • Competição Prática entre Alunos</div>
            </div>
          </div>
          <div class="arena-top-actions">
            <button class="btn-arena-header" title="Ajustar fuso -1 hora" onclick="window.ClautecArena.ajustarHora(-1)">-1h</button>
            <button class="btn-arena-header" title="Ajustar fuso +1 hora" onclick="window.ClautecArena.ajustarHora(1)">+1h</button>
            <button class="btn-arena-header" id="btn-arena-minimizar" onclick="window.ClautecArena.alternar(false)">📌 Minimizar na Tela</button>
            <button class="btn-arena-header danger" id="btn-arena-fechar" onclick="window.ClautecArena.alternar(false)">✖ Fechar [ESC]</button>
          </div>
        </div>

        <!-- ABAS DE MODO -->
        <div class="arena-mode-tabs">
          <button class="mode-tab-btn active" id="mode-tab-cron" onclick="window.ClautecArena.selecionarModo('cronometro')">
            ⏱️ Cronômetro Livre (Tempo de Prova)
          </button>
          <button class="mode-tab-btn" id="mode-tab-timer" onclick="window.ClautecArena.selecionarModo('temporizador')">
            ⏳ Desafio Contra o Relógio (Temporizador)
          </button>
        </div>

        <!-- CORPO -->
        <div class="arena-body">
          <!-- MOSTRADOR DIGITAL GIGANTE -->
          <div class="arena-display-stage">
            <div class="arena-realtime-sub" id="arena-realtime-lbl">⏰ HORA LOCAL: --:--:--</div>
            <div class="arena-huge-digits" id="arena-digits-main">
              <span id="arena-digits-num">00:00</span><span class="digits-millis" id="arena-digits-dec">.0</span>
            </div>
            <div class="arena-progress-wrap">
              <div class="arena-progress-fill" id="arena-prog-fill"></div>
            </div>
          </div>

          <!-- PRESETS DE TEMPO PARA DESAFIOS (Aparece no modo Temporizador) -->
          <div class="arena-presets-bar" id="arena-presets-bar" style="display:none;">
            <button class="btn-preset" onclick="window.ClautecArena.selecionarPreset(30, this)">⚡ 30s</button>
            <button class="btn-preset" onclick="window.ClautecArena.selecionarPreset(60, this)">⏱️ 1 Min</button>
            <button class="btn-preset active" onclick="window.ClautecArena.selecionarPreset(120, this)">🔥 2 Min (Desafio)</button>
            <button class="btn-preset" onclick="window.ClautecArena.selecionarPreset(180, this)">⚙️ 3 Min</button>
            <button class="btn-preset" onclick="window.ClautecArena.selecionarPreset(300, this)">🏆 5 Min (Prova)</button>
          </div>

          <!-- CONTROLES -->
          <div class="arena-controls-bar">
            <button class="btn-arena-action play" id="btn-arena-start" onclick="window.ClautecArena.iniciarOuPausar()">
              ▶️ INICIAR [OK]
            </button>
            <button class="btn-arena-action lap" id="btn-arena-lap" onclick="window.ClautecArena.marcarVolta()">
              🚩 MARCAR ALUNO
            </button>
            <button class="btn-arena-action reset" id="btn-arena-reset" onclick="window.ClautecArena.zerar()">
              🔄 ZERAR
            </button>
          </div>

          <!-- TABELA DE RECORDES DOS ALUNOS -->
          <div class="arena-laps-box">
            <div class="arena-laps-header">
              <span>📋 RANKING DE CONCLUSÃO DA ATIVIDADE</span>
              <button class="btn-arena-header" style="font-size:11px; padding:2px 8px;" onclick="window.ClautecArena.limparRanking()">Limpar Placar</button>
            </div>
            <div id="arena-laps-list"></div>
          </div>
        </div>

        <!-- RODAPÉ -->
        <div class="arena-footer">
          <div>
            Controle Remoto: <span class="arena-pill">Setas ◀ ▶</span> Alterna • <span class="arena-pill">OK</span> Dispara / Pausa • <span class="arena-pill">Voltar / ESC</span> Fecha
          </div>
          <div>
            Atalho rápido em qualquer aula: tecla <span class="arena-pill">C</span> abre esta arena
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Loop de atualização resiliente para Android TV (sem perda de ticks e sem travamentos)
    let ultimoSegundoTick = -1;
    function loopTickRelogio() {
      try {
        const seg = new Date().getSeconds();
        if (seg !== ultimoSegundoTick || estadoExecucao !== 'parado') {
          ultimoSegundoTick = seg;
          atualizarDisplay();
        }
      } catch (e) {}
    }

    // Intervalo de 250ms que detecta a virada do segundo com precisão absoluta
    setInterval(loopTickRelogio, 250);

    // Atualização imediata ao recuperar visibilidade/foco na TV
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        atualizarDisplay();
      }
    });
    window.addEventListener('focus', () => {
      atualizarDisplay();
    });

    // Sincroniza estado visual das abas caso o modo salvo seja temporizador ou pausado
    if (modoAtual === 'temporizador') {
      const tabCron = document.getElementById('mode-tab-cron');
      const tabTimer = document.getElementById('mode-tab-timer');
      const presetsBar = document.getElementById('arena-presets-bar');
      const btnLap = document.getElementById('btn-arena-lap');
      if (tabCron) tabCron.className = 'mode-tab-btn';
      if (tabTimer) tabTimer.className = 'mode-tab-btn active';
      if (presetsBar) presetsBar.style.display = 'flex';
      if (btnLap) btnLap.style.display = 'none';
    }
    if (estadoExecucao === 'pausado' && !window.__clautecRetomarAutomatico) {
      const btnAction = document.getElementById('btn-arena-start');
      if (btnAction) {
        btnAction.className = 'btn-arena-action play';
        btnAction.innerHTML = '▶️ CONTINUAR [OK]';
      }
    }

    atualizarDisplay();
    renderizarTabelaVoltas();

    if (window.__clautecRetomarAutomatico) {
      window.__clautecRetomarAutomatico = false;
      iniciarOuPausar();
    }
  }

  // CONTROLE REMOTO DA TV E TECLADO
  window.addEventListener('keydown', function (e) {
    // Se a Calculadora Global estiver aberta, não interfere nas teclas
    if (window.ClautecCalc && window.ClautecCalc.isAberto()) return;

    const k = e.key;
    const code = e.keyCode;
    const activeEl = document.activeElement;
    const isBack = (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || code === 27 || code === 8 || code === 4 || code === 10009);
    const isOk = (k === 'Enter' || k === ' ' || k === 'Select' || code === 13 || code === 23 || code === 66);

    const modal = document.getElementById('clautec-arena-modal');
    const isAberto = modal && modal.classList.contains('aberto');
    const widget = document.getElementById('clautec-top-widget');
    const tabTarde = document.getElementById('tab-tarde');
    const btnQuiz = document.getElementById('btn-quiz-top');

    // 1. Tecla '0' no controle da TV ou 'C' no teclado: atalho instantâneo de abrir/fechar
    if ((k === 'c' || k === 'C' || k === '0' || code === 48 || code === 96) && (!activeEl || activeEl.tagName !== 'INPUT')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      alternarArena();
      return;
    }

    // 2. Tecla Play/Pause do controle remoto
    if (k === 'MediaPlayPause' || code === 179) {
      e.preventDefault();
      e.stopImmediatePropagation();
      iniciarOuPausar();
      return;
    }

    // 3. SE A ARENA ESTIVER ABERTA (MODAL DE COMPETIÇÃO)
    if (isAberto) {
      if (isBack) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alternarArena(false);
        return;
      }

      // Navegação 2D fluida por Setas entre os botões visíveis
      if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const mapa = { ArrowRight: 'right', ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up' };
        moverFocoArena(mapa[k]);
        return;
      }

      // Confirmação com tecla OK / Enter / Espaço / DPAD_CENTER (code 23)
      if (isOk) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const btns = getVisibleArenaButtons();
        if (activeEl && btns.includes(activeEl)) {
          activeEl.click();
        } else {
          const btnStart = document.getElementById('btn-arena-start');
          if (btnStart) btnStart.click();
        }
        return;
      }
      return;
    }

    // 4. SE A ARENA NÃO ESTIVER ABERTA (NAVEGAÇÃO NA TELA PRINCIPAL)
    if (activeEl === widget && isOk) {
      e.preventDefault();
      e.stopImmediatePropagation();
      alternarArena(true);
      return;
    }

    // Na tela de Menu de Aulas e Hub de Cursos, a própria página gerencia o fluxo completo das setas entre Relógio, Calc e Grade
    if (document.body && (document.body.classList.contains('pg-menu-aulas') || document.body.classList.contains('pg-hub-cursos') || document.body.classList.contains('pg-bancada-eletrica'))) {
      return;
    }

    const isVisivelFocavel = (el) => {
      if (!el || el.disabled || el.offsetParent === null) return false;
      const tag = el.tagName;
      return tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || el.tabIndex >= 0;
    };

    const btnCalc = document.getElementById('btn-calc-global');
    const calcAoLado = Boolean(widget && btnCalc && btnCalc.parentElement === widget.parentElement && isVisivelFocavel(btnCalc));

    // Navegação nas aulas e telas com o widget no topo
    if (activeEl === tabTarde && k === 'ArrowRight' && widget) {
      e.preventDefault();
      e.stopImmediatePropagation();
      widget.focus();
      return;
    }

    const focarAbaixoTopo = () => {
      const btnSim = document.getElementById('btn-ver-simulador');
      const targetDown = (btnSim && btnSim.style.display !== 'none')
                           ? btnSim
                           : (document.getElementById('btn-apostila-oficial') ||
                              document.getElementById('btn-ver-apostila') ||
                              document.getElementById('sc-0') ||
                              document.getElementById('tab-todos') ||
                              document.getElementById('btn-toggle-lid') ||
                              document.querySelector('.topic-item.active') ||
                              document.getElementById('topic-btn-0') ||
                              document.getElementById('aula-1') ||
                              document.getElementById('btn-1') ||
                              document.getElementById('btn-prev') ||
                              document.getElementById('btn-pause') ||
                              document.getElementById('btn-next') ||
                              document.querySelector('button'));
      if (targetDown) targetDown.focus();
    };

    if (activeEl === widget) {
      if (k === 'ArrowRight') {
        const nextSibling = widget.nextElementSibling;
        const nextRight = (calcAoLado ? btnCalc : null) ||
                          (isVisivelFocavel(nextSibling) ? nextSibling : null) ||
                          document.getElementById('btn-quiz-top') ||
                          document.getElementById('btn-abrir-calc') ||
                          document.getElementById('btn-voltar-origem') ||
                          document.getElementById('btn-arquivos') ||
                          document.getElementById('btn-menu');
        if (nextRight && nextRight !== widget && isVisivelFocavel(nextRight)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          nextRight.focus();
          return;
        }
      }
      if (k === 'ArrowLeft') {
        const prevSibling = widget.previousElementSibling;
        const nextLeft = (isVisivelFocavel(prevSibling) ? prevSibling : null) ||
                         tabTarde ||
                         document.getElementById('tab-mp3') ||
                         document.getElementById('aula-1') ||
                         document.getElementById('btn-1');
        if (nextLeft && nextLeft !== widget && isVisivelFocavel(nextLeft)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          nextLeft.focus();
          return;
        }
      }
      if (k === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        focarAbaixoTopo();
        return;
      }
    }

    if (calcAoLado && activeEl === btnCalc) {
      if (k === 'ArrowLeft') {
        e.preventDefault();
        e.stopImmediatePropagation();
        widget.focus();
        return;
      }
      if (k === 'ArrowRight') {
        const nextAfterCalc = btnCalc.nextElementSibling;
        if (isVisivelFocavel(nextAfterCalc)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          nextAfterCalc.focus();
          return;
        }
      }
      if (k === 'ArrowDown' && !document.querySelector('.period-tabs')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        focarAbaixoTopo();
        return;
      }
    }

    // Ao apertar Seta Esquerda a partir do botão imediatamente à direita da Calc ou do Relógio
    if (activeEl && k === 'ArrowLeft' && widget && widget.parentElement === activeEl.parentElement) {
      if (calcAoLado && btnCalc.nextElementSibling === activeEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        btnCalc.focus();
        return;
      }
      if (!calcAoLado && widget.nextElementSibling === activeEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        widget.focus();
        return;
      }
    }
  }, true);

  // Garantia ativa contra sobreposição de qualquer botão caso o widget esteja pos-fixed
  function garantirSemSobreposicao(widget) {
    if (!widget || !widget.classList.contains('pos-fixed')) return;
    requestAnimationFrame(() => {
      const wRect = widget.getBoundingClientRect();
      const elementos = document.querySelectorAll('button, a, .btn, .card-btn, [role="button"], input, select');
      let sobrepos = false;
      for (let i = 0; i < elementos.length; i++) {
        const el = elementos[i];
        if (el === widget || widget.contains(el)) continue;
        const eRect = el.getBoundingClientRect();
        if (eRect.width === 0 || eRect.height === 0) continue;
        const bateu = !(wRect.right < eRect.left || wRect.left > eRect.right || wRect.bottom < eRect.top || wRect.top > eRect.bottom);
        if (bateu) {
          sobrepos = true;
          break;
        }
      }
      if (sobrepos) {
        widget.style.right = 'auto';
        widget.style.left = '2vw';
      }
    });
  }

  // Exporta API global para uso nos botões
  window.ClautecArena = {
    alternar: alternarArena,
    iniciarOuPausar: iniciarOuPausar,
    zerar: zerarTempo,
    marcarVolta: marcarVoltaAluno,
    limparRanking: limparRanking,
    selecionarModo: selecionarModo,
    selecionarPreset: selecionarPresetTempo,
    ajustarHora: ajustarHorasRelogio
  };

  // Inicializa quando a página estiver carregada
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarWidget);
  } else {
    inicializarWidget();
  }

  // BOOTSTRAP AUTOMÁTICO DA CALCULADORA GLOBAL (exceto na aula/simulador de precificação)
  (function() {
    if (typeof window.ClautecCalc !== 'undefined') return;
    var path = (window.location && window.location.pathname ? window.location.pathname : '').toLowerCase();
    if ((document.body && document.body.classList.contains('pg-simulador-precificacao')) ||
        path.indexOf('simulador-precificacao.html') !== -1 ||
        path.indexOf('precificacao.html') !== -1) {
      return;
    }
    var sc = document.createElement('script');
    sc.src = 'calculadora_global.js';
    sc.async = true;
    document.head.appendChild(sc);
  })();
})();
