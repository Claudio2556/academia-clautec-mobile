/**
 * CALCULADORA GLOBAL FLUTUANTE CLAUTEC — MODELO MASTERPRINT MP-1031
 * (SMART TV, PROJETOR, DESKTOP & MOBILE)
 *
 * Funcionalidades:
 * - Botão compacto no topo ao lado do relógio ("🧮 CALC") e atalho tecla [K]
 * - Corpo flutuante realista (Masterprint MP-1031) em position: fixed SEM bloquear a visualização da aula atrás
 * - Arrastável livremente pela barra superior (mouse e touch) sem sair dos limites da tela
 * - Visor LCD estilo 8 dígitos com indicadores M (Memória) e E (Erro)
 * - Funções completas: ON/CE, OFF, MRC, M-, M+, √, %, ÷, ×, −, +, =, ponto decimal
 * - Navegação 2D completa via Controle Remoto (D-Pad Setas, OK, Voltar/ESC e tecla OFF)
 * - Restauração automática do foco ao elemento de origem ao fechar
 * - Desativada automaticamente na aula/simulador de precificação (que mantém sua calculadora + maquininha própria)
 */

(function () {
  'use strict';

  if (window.ClautecCalc) return; // Evita dupla inicialização

  function isTelaPrecificacao() {
    if (document.body && document.body.classList.contains('pg-simulador-precificacao')) return true;
    var path = (window.location && window.location.pathname ? window.location.pathname : '').toLowerCase();
    return path.indexOf('simulador-precificacao.html') !== -1 || path.indexOf('precificacao.html') !== -1;
  }

  // Na aula/simulador de precificação, mantém exclusivamente a calculadora + maquininha nativa da tela
  if (isTelaPrecificacao()) return;

  // ESTADO DA CALCULADORA (EXPRESSÃO COMPLETA NO TOPO + SUBTOTAL AO VIVO EMBAIXO)
  var current = '0';
  var prev = null;
  var operator = null;
  var exprTokens = [];
  var resetNext = false;
  var lastExpr = '';
  var memory = 0;
  var mrcPressedOnce = false;
  var errorState = false;
  var elementoFocadoAntes = null;
  var dragInicializado = false;

  function simboloOp(op) {
    if (op === '*') return '×';
    if (op === '/') return '÷';
    if (op === '-') return '−';
    return '+';
  }

  // INJEÇÃO DOS ESTILOS
  function injetarEstilos() {
    if (document.getElementById('clautec-calc-style')) return;
    var style = document.createElement('style');
    style.id = 'clautec-calc-style';
    style.textContent = `
      /* BOTÃO COMPACTO DA BARRA SUPERIOR (AO LADO DO RELÓGIO) */
      .btn-calc-top {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.3vw;
        background: linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%);
        border: 2px solid #38bdf8;
        border-radius: 999px;
        color: #7dd3fc;
        padding: 0.35vh 0.65vw;
        font-size: clamp(10.5px, 0.8vw, 14px);
        font-weight: 900;
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        flex-shrink: 0;
        box-sizing: border-box;
        height: fit-content;
        align-self: center;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
        transition: transform 0.15s, border-color 0.15s, color 0.15s;
        text-decoration: none;
      }
      .btn-calc-top:hover, .btn-calc-top:focus {
        transform: scale(1.05);
        border-color: #ffd700 !important;
        box-shadow: 0 0 18px rgba(255, 215, 0, 0.75) !important;
        outline: 4px solid #ffd700 !important;
        color: #fff !important;
      }

      /* CORPO FLUTUANTE MASTERPRINT MP-1031 (SEM ESCURECER A AULA ATRÁS) */
      #clautec-calc-widget {
        position: fixed;
        top: clamp(66px, 11vh, 102px);
        right: clamp(18px, 2.4vw, 40px);
        width: clamp(248px, 18vw, 316px);
        z-index: 999999;
        display: none;
        flex-direction: column;
        background: linear-gradient(160deg, #32373d 0%, #23272c 55%, #191c20 100%);
        border-radius: 26px 26px 34px 34px;
        padding: 15px 15px 20px 15px;
        box-shadow:
          0 24px 50px rgba(0, 0, 0, 0.85),
          0 0 0 2px rgba(56, 189, 248, 0.35),
          inset 0 2px 3px rgba(255, 255, 255, 0.18),
          inset 0 -4px 8px rgba(0, 0, 0, 0.65);
        border: 2px solid #141619;
        font-family: Arial, Helvetica, sans-serif;
        user-select: none;
        box-sizing: border-box;
      }
      #clautec-calc-widget.open {
        display: flex;
        animation: clautecCalcPopIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes clautecCalcPopIn {
        from { opacity: 0; transform: scale(0.92) translateY(8px); }
        to   { opacity: 1; transform: scale(1) translateY(0); }
      }

      /* TOPO: PAINEL SOLAR + MARCA (ÁREA DE ARRASTE) */
      #clautec-calc-widget .mp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 11px;
        cursor: grab;
        padding: 2px 4px;
        touch-action: none;
      }
      #clautec-calc-widget .mp-header:active {
        cursor: grabbing;
      }
      #clautec-calc-widget .mp-solar {
        width: 90px;
        height: 23px;
        background: linear-gradient(135deg, #4b382a 0%, #2b1f17 50%, #3d2d22 100%);
        border-radius: 5px;
        border: 2px solid #121417;
        box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.8);
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        overflow: hidden;
        flex-shrink: 0;
      }
      #clautec-calc-widget .mp-solar span {
        border-right: 1px solid rgba(255, 200, 150, 0.15);
      }
      #clautec-calc-widget .mp-solar span:last-child {
        border-right: none;
      }
      #clautec-calc-widget .mp-brand {
        text-align: right;
        color: #e2e8f0;
        line-height: 1.1;
      }
      #clautec-calc-widget .mp-brand-name {
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.04em;
      }
      #clautec-calc-widget .mp-brand-model {
        font-size: 9px;
        font-weight: 700;
        color: #cbd5e1;
      }

      /* MOLDURA E VISOR LCD */
      #clautec-calc-widget .mp-screen-bezel {
        background: #181b1f;
        padding: 7px 9px;
        border-radius: 10px;
        box-shadow: inset 0 3px 6px rgba(0, 0, 0, 0.9), 0 1px 1px rgba(255, 255, 255, 0.1);
        margin-bottom: 14px;
      }
      #clautec-calc-widget .mp-lcd {
        position: relative;
        height: 58px;
        background: linear-gradient(180deg, #9ea899 0%, #adb7a8 100%);
        border-radius: 4px;
        border: 2px solid #5c6359;
        box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.45);
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        justify-content: space-between;
        padding: 4px 10px 3px 22px;
        overflow: hidden;
      }
      #clautec-calc-widget .mp-lcd-indicators {
        position: absolute;
        left: 6px;
        top: 5px;
        display: flex;
        flex-direction: column;
        font-size: 9px;
        font-weight: 900;
        color: #1c221b;
        line-height: 1.15;
      }
      #clautec-calc-widget .mp-lcd-expr {
        font-family: 'Courier New', Consolas, Courier, monospace;
        font-size: 13px;
        font-weight: 900;
        color: #232b21;
        line-height: 1.15;
        min-height: 15px;
        width: 100%;
        text-align: right;
        white-space: nowrap;
        overflow: hidden;
      }
      #clautec-calc-widget .mp-lcd-value {
        font-family: 'Courier New', Consolas, Courier, monospace;
        font-size: clamp(24px, 1.75vw, 30px);
        font-weight: 900;
        color: #111610;
        letter-spacing: 0.5px;
        line-height: 1.08;
        text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.15);
        white-space: nowrap;
      }
      #clautec-calc-widget .mp-lcd-value.len-md {
        font-size: clamp(19px, 1.4vw, 23px);
        letter-spacing: 0;
      }
      #clautec-calc-widget .mp-lcd-value.len-sm {
        font-size: clamp(15px, 1.1vw, 18px);
        letter-spacing: 0;
      }
      #clautec-calc-widget .mp-lcd-value.len-xs {
        font-size: clamp(13px, 0.95vw, 15px);
        letter-spacing: 0;
      }

      /* GRADE DE TECLAS */
      #clautec-calc-widget .mp-keypad {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 9px 8px;
        align-items: center;
      }
      #clautec-calc-widget .mp-btn {
        border: none;
        cursor: pointer;
        font-weight: 900;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.06s, filter 0.1s;
        box-shadow:
          0 3px 0 #0e1013,
          0 4px 6px rgba(0, 0, 0, 0.55),
          inset 0 1px 1px rgba(255, 255, 255, 0.35);
        padding: 0;
        box-sizing: border-box;
      }
      #clautec-calc-widget .mp-btn:hover {
        filter: brightness(1.12);
      }
      #clautec-calc-widget .mp-btn:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 #0e1013, 0 2px 3px rgba(0, 0, 0, 0.55);
      }
      #clautec-calc-widget .mp-btn:focus {
        outline: 4px solid #ffd700 !important;
        outline-offset: 2px !important;
        filter: brightness(1.18);
        position: relative;
        z-index: 2;
      }

      /* BOTÃO AZUL REDONDO ON/CE */
      #clautec-calc-widget .mp-btn-once {
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #29b6f6, #0277bd);
        font-size: 11px;
        line-height: 1.05;
        text-align: center;
        justify-self: center;
        flex-direction: column;
      }

      /* TECLAS LARANJAS DE MEMÓRIA */
      #clautec-calc-widget .mp-mem-group {
        grid-column: span 3;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      #clautec-calc-widget .mp-mem-labels {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        text-align: center;
        font-size: 10px;
        font-weight: 800;
        color: #e2e8f0;
        letter-spacing: 0.03em;
      }
      #clautec-calc-widget .mp-mem-keys {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }
      #clautec-calc-widget .mp-btn-mem {
        height: 17px;
        border-radius: 999px;
        background: linear-gradient(180deg, #ffb74d 0%, #ef6c00 100%);
      }

      /* TECLAS PRETAS PADRÃO */
      #clautec-calc-widget .mp-btn-dark {
        height: 34px;
        border-radius: 10px;
        background: linear-gradient(180deg, #2c3036 0%, #16181b 100%);
        font-size: 17px;
      }
      #clautec-calc-widget .mp-btn-dark.small-txt {
        font-size: 11.5px;
        letter-spacing: 0.03em;
      }

      /* BOTÃO AZUL GRANDE (+) */
      #clautec-calc-widget .mp-btn-plus {
        grid-row: span 2;
        height: 77px;
        border-radius: 12px;
        background: linear-gradient(180deg, #29b6f6 0%, #0277bd 100%);
        font-size: 24px;
      }

      /* AJUSTE COMPACTO PARA TV 960x540 (SEM CORTAR NEM COBRIR RODAPÉ) */
      @media (max-height: 600px) {
        #clautec-calc-widget {
          top: 66px;
          right: 22px;
          width: 248px;
          padding: 12px 13px 16px 13px;
          border-radius: 22px 22px 28px 28px;
        }
        #clautec-calc-widget .mp-header {
          margin-bottom: 8px;
        }
        #clautec-calc-widget .mp-screen-bezel {
          padding: 6px 8px;
          margin-bottom: 10px;
        }
        #clautec-calc-widget .mp-lcd {
          height: 50px;
        }
        #clautec-calc-widget .mp-lcd-expr {
          font-size: 11.5px;
          min-height: 13px;
        }
        #clautec-calc-widget .mp-lcd-value {
          font-size: 23px;
        }
        #clautec-calc-widget .mp-lcd-value.len-md {
          font-size: 18px;
        }
        #clautec-calc-widget .mp-lcd-value.len-sm {
          font-size: 14.5px;
        }
        #clautec-calc-widget .mp-lcd-value.len-xs {
          font-size: 12.5px;
        }
        #clautec-calc-widget .mp-keypad {
          gap: 7px 7px;
        }
        #clautec-calc-widget .mp-btn-once {
          width: 42px;
          height: 42px;
          font-size: 10px;
        }
        #clautec-calc-widget .mp-btn-dark {
          height: 30px;
          font-size: 15px;
        }
        #clautec-calc-widget .mp-btn-plus {
          height: 67px;
          font-size: 22px;
        }
      }

      @media (max-width: 1100px) {
        .btn-calc-top {
          font-size: 8.5px !important;
          padding: 0.35vh 0.5vw !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // FORMATAÇÃO PARA EXIBIÇÃO NO VISOR LCD
  function formatarNumeroLCD(val) {
    var text = String(val);
    if (text.length > 9) {
      var parsed = parseFloat(text);
      text = isNaN(parsed) ? '0' : Number(parsed.toPrecision(7)).toString();
    }
    return text;
  }

  // ATUALIZAÇÃO DO VISOR LCD (EXPRESSÃO COMPLETA NO TOPO + SUBTOTAL AO VIVO EMBAIXO)
  function updateDisplay() {
    var displayEl = document.getElementById('mp-display');
    var exprEl = document.getElementById('mp-expr');
    var indM = document.getElementById('mp-ind-m');
    var indE = document.getElementById('mp-ind-e');
    if (!displayEl) return;

    if (indM) indM.style.visibility = memory !== 0 ? 'visible' : 'hidden';
    if (indE) indE.style.visibility = errorState ? 'visible' : 'hidden';

    var topText = '';
    var mainText = '';

    if (errorState) {
      topText = lastExpr || exprTokens.join(' ');
      mainText = 'Erro';
    } else if (operator && prev !== null) {
      var prefix = exprTokens.length ? exprTokens.join(' ') : (formatarNumeroLCD(prev) + ' ' + simboloOp(operator));
      if (resetNext) {
        // Logo após apertar um operador: ex. topo "7 + 7 +" e embaixo subtotal "14"
        topText = prefix;
        mainText = formatarNumeroLCD(prev);
      } else {
        // Digitando o próximo número: ex. topo "7 + 7 + 7" e embaixo subtotal ao vivo "21"
        topText = prefix + ' ' + formatarNumeroLCD(current);
        var valAtual = parseFloat(current);
        if (operator === '/' && valAtual === 0) {
          mainText = formatarNumeroLCD(current);
        } else {
          var parcial = calcularSemErro(prev, isNaN(valAtual) ? 0 : valAtual, operator);
          mainText = (parcial !== null) ? formatarResultadoParcial(parcial) : formatarNumeroLCD(current);
        }
      }
    } else {
      topText = lastExpr || '';
      mainText = formatarNumeroLCD(current);
    }

    if (exprEl) {
      exprEl.textContent = topText;
      exprEl.scrollLeft = exprEl.scrollWidth;
    }

    displayEl.textContent = mainText;
    displayEl.classList.remove('len-md', 'len-sm', 'len-xs');
    if (mainText.length > 14) displayEl.classList.add('len-xs');
    else if (mainText.length > 11) displayEl.classList.add('len-sm');
    else if (mainText.length > 8) displayEl.classList.add('len-md');
  }

  // INJEÇÃO DO CORPO FLUTUANTE MP-1031 NO DOM
  function injetarWidget() {
    if (document.getElementById('clautec-calc-widget')) return;

    var calc = document.createElement('div');
    calc.id = 'clautec-calc-widget';
    calc.setAttribute('role', 'dialog');
    calc.setAttribute('aria-label', 'Calculadora Masterprint MP-1031');
    calc.innerHTML = `
      <div class="mp-header" id="mp-drag-handle" title="Arraste para mover • ESC ou OFF fecha">
        <div class="mp-solar"><span></span><span></span><span></span><span></span></div>
        <div class="mp-brand">
          <div class="mp-brand-name">MASTERPRINT<sup>®</sup></div>
          <div class="mp-brand-model">MP-1031</div>
        </div>
      </div>

      <div class="mp-screen-bezel">
        <div class="mp-lcd">
          <div class="mp-lcd-indicators">
            <span id="mp-ind-m" style="visibility:hidden;">M</span>
            <span id="mp-ind-e" style="visibility:hidden;">E</span>
          </div>
          <div class="mp-lcd-expr" id="mp-expr"></div>
          <div class="mp-lcd-value" id="mp-display">0</div>
        </div>
      </div>

      <div class="mp-keypad">
        <button type="button" class="mp-btn mp-btn-once nav-calc-global" data-action="once" tabindex="0"><span>ON</span><span style="border-top:1px solid #fff;padding-top:1px;">CE</span></button>
        <div class="mp-mem-group">
          <div class="mp-mem-labels">
            <span>MRC</span>
            <span>M-</span>
            <span>M+</span>
          </div>
          <div class="mp-mem-keys">
            <button type="button" class="mp-btn mp-btn-mem nav-calc-global" data-action="mrc" aria-label="MRC" title="MRC" tabindex="0"></button>
            <button type="button" class="mp-btn mp-btn-mem nav-calc-global" data-action="m-minus" aria-label="M-" title="M-" tabindex="0"></button>
            <button type="button" class="mp-btn mp-btn-mem nav-calc-global" data-action="m-plus" aria-label="M+" title="M+" tabindex="0"></button>
          </div>
        </div>

        <button type="button" class="mp-btn mp-btn-dark small-txt nav-calc-global" data-action="off" tabindex="0">OFF</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-action="sqrt" tabindex="0">√</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-action="percent" tabindex="0">%</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-op="/" tabindex="0">÷</button>

        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="7" tabindex="0">7</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="8" tabindex="0">8</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="9" tabindex="0">9</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-op="*" tabindex="0">×</button>

        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="4" tabindex="0">4</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="5" tabindex="0">5</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="6" tabindex="0">6</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-op="-" tabindex="0">−</button>

        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="1" tabindex="0">1</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="2" tabindex="0">2</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="3" tabindex="0">3</button>
        <button type="button" class="mp-btn mp-btn-plus nav-calc-global" data-op="+" tabindex="0">+</button>

        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-num="0" tabindex="0">0</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-action="dot" tabindex="0">•</button>
        <button type="button" class="mp-btn mp-btn-dark nav-calc-global" data-action="equals" tabindex="0">=</button>
      </div>
    `;
    document.body.appendChild(calc);

    // Eventos dos botões da calculadora
    calc.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;

      if (btn.dataset.num !== undefined) inputDigit(btn.dataset.num);
      else if (btn.dataset.op) handleOperator(btn.dataset.op);
      else if (btn.dataset.action === 'dot') inputDot();
      else if (btn.dataset.action === 'equals') handleEquals();
      else if (btn.dataset.action === 'percent') handlePercent();
      else if (btn.dataset.action === 'sqrt') handleSqrt();
      else if (btn.dataset.action === 'once') handleOnce();
      else if (btn.dataset.action === 'off') fechar();
      else if (btn.dataset.action === 'm-plus') {
        if (!errorState) {
          memory += parseFloat(current) || 0;
          resetNext = true;
          mrcPressedOnce = false;
          updateDisplay();
        }
      } else if (btn.dataset.action === 'm-minus') {
        if (!errorState) {
          memory -= parseFloat(current) || 0;
          resetNext = true;
          mrcPressedOnce = false;
          updateDisplay();
        }
      } else if (btn.dataset.action === 'mrc') {
        if (mrcPressedOnce) {
          memory = 0;
          mrcPressedOnce = false;
        } else {
          current = String(parseFloat(memory.toFixed(7)));
          if (!operator) {
            lastExpr = '';
            resetNext = true;
          } else {
            resetNext = false;
          }
          mrcPressedOnce = true;
        }
        updateDisplay();
      }
    });

    inicializarDrag(calc);
    updateDisplay();
  }

  // ARRASTAR (DRAG & DROP MOUSE E TOUCH COM TRAVA DENTRO DA TELA)
  function manterDentroDaTela(calc) {
    if (!calc || !calc.classList.contains('open')) return;
    if (calc.style.left) {
      var curLeft = parseFloat(calc.style.left) || 0;
      var curTop = parseFloat(calc.style.top) || 0;
      var maxLeft = Math.max(0, window.innerWidth - calc.offsetWidth);
      var maxTop = Math.max(0, window.innerHeight - calc.offsetHeight);
      calc.style.left = Math.max(0, Math.min(maxLeft, curLeft)) + 'px';
      calc.style.top = Math.max(0, Math.min(maxTop, curTop)) + 'px';
    }
  }

  function inicializarDrag(calc) {
    if (dragInicializado) return;
    dragInicializado = true;

    var handle = calc.querySelector('#mp-drag-handle');
    if (!handle) return;

    var isDragging = false;
    var startX = 0, startY = 0, origLeft = 0, origTop = 0;

    function startDrag(clientX, clientY) {
      isDragging = true;
      var rect = calc.getBoundingClientRect();
      calc.style.right = 'auto';
      calc.style.left = rect.left + 'px';
      calc.style.top = rect.top + 'px';
      startX = clientX;
      startY = clientY;
      origLeft = rect.left;
      origTop = rect.top;
    }

    function onDrag(clientX, clientY) {
      if (!isDragging) return;
      var dx = clientX - startX;
      var dy = clientY - startY;
      var maxLeft = Math.max(0, window.innerWidth - calc.offsetWidth);
      var maxTop = Math.max(0, window.innerHeight - calc.offsetHeight);
      calc.style.left = Math.max(0, Math.min(maxLeft, origLeft + dx)) + 'px';
      calc.style.top = Math.max(0, Math.min(maxTop, origTop + dy)) + 'px';
    }

    handle.addEventListener('mousedown', function (e) {
      startDrag(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', function (e) {
      onDrag(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', function () {
      isDragging = false;
    });

    handle.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (isDragging && e.touches.length === 1) onDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchend', function () {
      isDragging = false;
    });

    window.addEventListener('resize', function () {
      manterDentroDaTela(calc);
    });
  }

  // INJEÇÃO E POSICIONAMENTO DO BOTÃO SEMPRE AO LADO DO RELÓGIO NO TOPO
  function posicionarAoLadoRelogio() {
    if (isTelaPrecificacao()) return;

    var btn = document.getElementById('btn-calc-global');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'btn-calc-global';
      btn.className = 'btn-calc-top nav-calc-trigger';
      btn.setAttribute('tabindex', '0');
      btn.title = 'Abrir/Fechar Calculadora Flutuante [K]';
      btn.onclick = function () { window.ClautecCalc.alternar(); };
      btn.innerHTML = '🧮 CALC';
    } else {
      btn.onclick = function () { window.ClautecCalc.alternar(); };
      btn.title = 'Abrir/Fechar Calculadora Flutuante [K]';
    }

    // Prioridade 1: encaixa imediatamente ao lado direito do relógio (#clautec-top-widget) na barra superior
    var widget = document.getElementById('clautec-top-widget');
    if (widget && widget.parentElement && !widget.classList.contains('pos-fixed') && !widget.closest('.footer-actions')) {
      if (widget.nextElementSibling !== btn) {
        widget.parentElement.insertBefore(btn, widget.nextSibling);
      }
      return;
    }

    // Se o botão já estiver montado no DOM (ex.: menu-aulas.html), mantém onde está até o relógio carregar
    if (btn.parentElement) return;

    // Prioridade 2: containers de topo caso o relógio ainda não tenha sido injetado
    var periodTabs = document.querySelector('.period-tabs');
    var btnQuizTop = document.getElementById('btn-quiz-top');
    var topControls = document.querySelector('.top-controls');
    var topActions = document.querySelector('.top-actions');
    var stageTopBar = document.querySelector('.stage-top-bar');
    var stageButtons = stageTopBar ? (stageTopBar.querySelector('div[style*="display:flex"]') || stageTopBar.querySelector('div:last-child')) : null;

    if (periodTabs) {
      if (btnQuizTop) {
        periodTabs.insertBefore(btn, btnQuizTop);
      } else {
        periodTabs.appendChild(btn);
      }
    } else if (topControls) {
      topControls.appendChild(btn);
    } else if (topActions) {
      topActions.appendChild(btn);
    } else if (stageButtons) {
      stageButtons.appendChild(btn);
    }
  }

  function injetarBotao() {
    posicionarAoLadoRelogio();
  }

  // OPERAÇÕES DA CALCULADORA MP-1031
  function inputDigit(digit) {
    if (errorState) return;
    mrcPressedOnce = false;
    if (resetNext) {
      if (!operator) lastExpr = '';
      current = digit;
      resetNext = false;
    } else {
      if (current.replace('.', '').replace('-', '').length >= 8) return;
      current = current === '0' ? digit : current + digit;
    }
    updateDisplay();
  }

  function inputDot() {
    if (errorState) return;
    mrcPressedOnce = false;
    if (resetNext) {
      if (!operator) lastExpr = '';
      current = '0.';
      resetNext = false;
    } else if (current.indexOf('.') === -1) {
      current += '.';
    }
    updateDisplay();
  }

  function calcularSemErro(a, b, op) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') {
      if (b === 0) return null;
      return a / b;
    }
    return b;
  }

  function calculate(a, b, op) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') {
      if (b === 0) {
        errorState = true;
        return 0;
      }
      return a / b;
    }
    return b;
  }

  function formatarResultadoParcial(res) {
    if (!Number.isFinite(res)) return 'Erro';
    var fixed = parseFloat(res.toFixed(7));
    if (Math.abs(fixed) >= 1e8) return String(Number(fixed.toPrecision(7)));
    return String(fixed);
  }

  function formatarResultado(res) {
    if (!Number.isFinite(res)) {
      errorState = true;
      return '0';
    }
    var fixed = parseFloat(res.toFixed(7));
    if (Math.abs(fixed) >= 1e8) {
      errorState = true;
      return String(Number(fixed.toPrecision(7)));
    }
    return String(fixed);
  }

  function handleOperator(nextOp) {
    if (errorState) return;
    mrcPressedOnce = false;
    lastExpr = '';
    var inputVal = parseFloat(current);

    if (operator && !resetNext) {
      exprTokens.push(formatarNumeroLCD(current));
      var result = calculate(prev, inputVal, operator);
      current = formatarResultado(result);
      prev = result;
      exprTokens.push(simboloOp(nextOp));
    } else if (operator && resetNext) {
      // Troca o operador pendente na expressão (ex.: "7 +" -> "7 ×")
      if (exprTokens.length > 0) {
        exprTokens[exprTokens.length - 1] = simboloOp(nextOp);
      } else {
        exprTokens = [formatarNumeroLCD(prev), simboloOp(nextOp)];
      }
    } else {
      prev = inputVal;
      exprTokens = [formatarNumeroLCD(current), simboloOp(nextOp)];
    }
    operator = nextOp;
    resetNext = true;
    updateDisplay();
  }

  function handleEquals() {
    if (errorState || !operator) return;
    mrcPressedOnce = false;
    var inputVal = parseFloat(current);
    var prefix = exprTokens.length ? exprTokens.join(' ') : (formatarNumeroLCD(prev) + ' ' + simboloOp(operator));
    var exprFinal = prefix + ' ' + formatarNumeroLCD(inputVal) + ' =';
    var result = calculate(prev, inputVal, operator);
    lastExpr = exprFinal;
    current = formatarResultado(result);
    exprTokens = [];
    prev = null;
    operator = null;
    resetNext = true;
    updateDisplay();
  }

  function handlePercent() {
    if (errorState) return;
    var val = parseFloat(current);
    if (prev !== null && (operator === '+' || operator === '-')) {
      current = formatarResultado((prev * val) / 100);
      resetNext = false;
    } else if (prev !== null && operator) {
      current = formatarResultado(val / 100);
      resetNext = false;
    } else {
      lastExpr = formatarNumeroLCD(val) + '% =';
      current = formatarResultado(val / 100);
      resetNext = true;
    }
    updateDisplay();
  }

  function handleSqrt() {
    if (errorState) return;
    var val = parseFloat(current);
    if (val < 0) {
      errorState = true;
      current = '0';
      lastExpr = '√' + formatarNumeroLCD(val);
      exprTokens = [];
      prev = null;
      operator = null;
      resetNext = true;
    } else {
      var res = formatarResultado(Math.sqrt(val));
      if (!operator) {
        lastExpr = '√' + formatarNumeroLCD(val) + ' =';
        resetNext = true;
      } else {
        resetNext = false;
      }
      current = res;
    }
    updateDisplay();
  }

  function handleOnce() {
    mrcPressedOnce = false;
    if (errorState) {
      current = '0';
      prev = null;
      operator = null;
      exprTokens = [];
      lastExpr = '';
      errorState = false;
      resetNext = false;
    } else if (operator && !resetNext) {
      // Limpa apenas o último número digitado mantendo a expressão anterior (ex.: "7 + 7 +")
      current = '0';
      resetNext = true;
    } else {
      current = '0';
      prev = null;
      operator = null;
      exprTokens = [];
      lastExpr = '';
      resetNext = false;
    }
    updateDisplay();
  }

  // MÉTODOS DE COMPATIBILIDADE DA API GLOBAL
  function num(n) {
    if (n === '.' || n === ',') inputDot();
    else inputDigit(String(n));
  }

  function op(o) {
    handleOperator(o);
  }

  function limpar() {
    current = '0';
    prev = null;
    operator = null;
    exprTokens = [];
    lastExpr = '';
    resetNext = false;
    errorState = false;
    mrcPressedOnce = false;
    updateDisplay();
  }

  function apagar() {
    if (errorState) {
      limpar();
      return;
    }
    if (resetNext) return;
    current = current.length > 1 ? current.slice(0, -1) : '0';
    if (current === '-' || current === '') current = '0';
    updateDisplay();
  }

  function igual() {
    handleEquals();
  }

  // CONTROLE DE ABERTURA, FECHAMENTO E FOCO
  function abrir() {
    if (isTelaPrecificacao()) return;
    injetarWidget();
    var calc = document.getElementById('clautec-calc-widget');
    if (!calc) return;

    if (document.activeElement && document.activeElement !== document.body && !calc.contains(document.activeElement)) {
      elementoFocadoAntes = document.activeElement;
    }

    calc.classList.add('open');
    manterDentroDaTela(calc);
    setTimeout(function () {
      var firstBtn = calc.querySelector('[data-action="once"]');
      if (firstBtn) firstBtn.focus();
    }, 40);
  }

  function fechar() {
    var calc = document.getElementById('clautec-calc-widget');
    if (!calc) return;

    calc.classList.remove('open');

    if (elementoFocadoAntes && document.body.contains(elementoFocadoAntes) && elementoFocadoAntes.offsetParent !== null) {
      try { elementoFocadoAntes.focus(); } catch (e) {}
    } else {
      var btn = document.getElementById('btn-calc-global');
      if (btn) btn.focus();
    }
  }

  function alternar(forcarEstado) {
    var aberto = isAberto();
    var proximo = typeof forcarEstado === 'boolean' ? forcarEstado : !aberto;
    if (proximo) abrir();
    else fechar();
  }

  function isAberto() {
    var calc = document.getElementById('clautec-calc-widget');
    return Boolean(calc && calc.classList.contains('open'));
  }

  // NAVEGAÇÃO ESPACIAL 2D DENTRO DA CALCULADORA (CONTROLE REMOTO TV D-PAD)
  function moverFocoCalc(direcao) {
    var calc = document.getElementById('clautec-calc-widget');
    if (!calc) return;

    var items = Array.prototype.slice.call(calc.querySelectorAll('.nav-calc-global')).filter(function (el) {
      return el.offsetParent !== null && !el.disabled;
    });

    var atual = document.activeElement;
    if (!atual || items.indexOf(atual) === -1) {
      if (items[0]) items[0].focus();
      return;
    }

    var r1 = atual.getBoundingClientRect();
    var cx1 = r1.left + r1.width / 2;
    var cy1 = r1.top + r1.height / 2;

    var melhor = null;
    var menorScore = Infinity;

    for (var i = 0; i < items.length; i++) {
      var cand = items[i];
      if (cand === atual) continue;
      var r2 = cand.getBoundingClientRect();
      var cx2 = r2.left + r2.width / 2;
      var cy2 = r2.top + r2.height / 2;

      var dx = cx2 - cx1;
      var dy = cy2 - cy1;

      var valido = false;
      var score = Infinity;

      if (direcao === 'right' && dx > 8) {
        valido = true;
        score = dx + Math.abs(dy) * 3.0;
      } else if (direcao === 'left' && dx < -8) {
        valido = true;
        score = Math.abs(dx) + Math.abs(dy) * 3.0;
      } else if (direcao === 'down' && dy > 8) {
        valido = true;
        score = dy + Math.abs(dx) * 1.8;
      } else if (direcao === 'up' && dy < -8) {
        valido = true;
        score = Math.abs(dy) + Math.abs(dx) * 1.8;
      }

      if (valido && score < menorScore) {
        menorScore = score;
        melhor = cand;
      }
    }

    if (melhor) melhor.focus();
  }

  // INTERCEPTOR GLOBAL DE TECLADO E CONTROLE REMOTO (CAPTURE PHASE)
  window.addEventListener('keydown', function (e) {
    if (isTelaPrecificacao()) return;

    var k = e.key || '';
    var code = e.keyCode || e.which || 0;

    var isRight = k === 'ArrowRight' || k === 'Right' || code === 39 || code === 22;
    var isLeft  = k === 'ArrowLeft'  || k === 'Left'  || code === 37 || code === 21;
    var isDown  = k === 'ArrowDown'  || k === 'Down'  || code === 40 || code === 20;
    var isUp    = k === 'ArrowUp'    || k === 'Up'    || code === 38 || code === 19;
    var isOk    = k === 'Enter'      || k === 'Select'|| code === 13 || code === 23 || code === 66;
    var isBack  = k === 'Escape'     || k === 'Backspace' || k === 'Back' || code === 27 || code === 8 || code === 4 || code === 10009 || code === 461;

    var activeEl = document.activeElement;

    // SE A CALCULADORA FLUTUANTE ESTIVER ABERTA: TRAVA O FOCO E OS EVENTOS DENTRO DELA
    if (isAberto()) {
      var calc = document.getElementById('clautec-calc-widget');

      // Tecla [K] também alterna (fecha) quando aberta
      if (k === 'k' || k === 'K') {
        e.preventDefault();
        e.stopImmediatePropagation();
        fechar();
        return;
      }

      e.stopPropagation();

      if (isBack) {
        e.preventDefault();
        fechar();
        return;
      }

      if (isRight) { e.preventDefault(); moverFocoCalc('right'); return; }
      if (isLeft)  { e.preventDefault(); moverFocoCalc('left');  return; }
      if (isDown)  { e.preventDefault(); moverFocoCalc('down');  return; }
      if (isUp)    { e.preventDefault(); moverFocoCalc('up');    return; }

      if (isOk) {
        e.preventDefault();
        if (activeEl && calc && calc.contains(activeEl) && typeof activeEl.click === 'function') {
          activeEl.click();
        } else {
          handleEquals();
        }
        return;
      }

      // Digitação numérica e de operadores direta no teclado/controle
      if (/^[0-9]$/.test(k)) {
        e.preventDefault();
        inputDigit(k);
        return;
      }
      if (k === '.' || k === ',') {
        e.preventDefault();
        inputDot();
        return;
      }
      if (k === '+' || k === '-' || k === '*' || k === '/') {
        e.preventDefault();
        handleOperator(k);
        return;
      }
      if (k === '%') {
        e.preventDefault();
        handlePercent();
        return;
      }
      if (k === '=') {
        e.preventDefault();
        handleEquals();
        return;
      }
      if (k === 'Delete') {
        e.preventDefault();
        handleOnce();
        return;
      }
      return;
    }

    // SE ESTIVER FECHADA: CONFIRMAÇÃO [OK] NO BOTÃO DO TOPO OU ATALHO UNIVERSAL [K]
    if (activeEl && activeEl.id === 'btn-calc-global' && isOk) {
      e.preventDefault();
      e.stopPropagation();
      alternar(true);
      return;
    }

    if (k === 'k' || k === 'K') {
      if (!activeEl || (activeEl.tagName !== 'INPUT' && activeEl.tagName !== 'TEXTAREA')) {
        e.preventDefault();
        e.stopPropagation();
        alternar(true);
        return;
      }
    }
  }, true); // useCapture: true garante prioridade absoluta e isolamento

  function envolverVoltarNativo() {
    if (typeof window.voltar === 'function' && !window.voltar.__clautecCalcWrapped) {
      var origVoltar = window.voltar;
      var wrapped = function () {
        if (isAberto()) {
          fechar();
          return true;
        }
        return origVoltar.apply(this, arguments);
      };
      wrapped.__clautecCalcWrapped = true;
      window.voltar = wrapped;
    }
  }

  // API GLOBAL
  window.ClautecCalc = {
    abrir: abrir,
    fechar: fechar,
    alternar: alternar,
    isAberto: isAberto,
    num: num,
    op: op,
    limpar: limpar,
    apagar: apagar,
    igual: igual,
    percent: handlePercent,
    sqrt: handleSqrt,
    injetarBotao: injetarBotao,
    posicionarAoLadoRelogio: posicionarAoLadoRelogio
  };

  if (typeof window.abrirCalculadora === 'undefined') {
    window.abrirCalculadora = abrir;
  }
  if (typeof window.fecharCalculadora === 'undefined') {
    window.fecharCalculadora = fechar;
  }

  // INICIALIZAÇÃO AUTOMÁTICA
  function inicializar() {
    if (isTelaPrecificacao()) return;
    injetarEstilos();
    injetarWidget();
    posicionarAoLadoRelogio();
    envolverVoltarNativo();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }
  window.addEventListener('load', function () {
    if (isTelaPrecificacao()) return;
    posicionarAoLadoRelogio();
    envolverVoltarNativo();
  });
})();
