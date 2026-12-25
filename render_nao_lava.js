function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const isPluggedIn = (stage > 0);
      const switchClosed = (lidAngle <= 0.08);
      const commonEnergized = isPluggedIn && switchClosed;
      const pressClosed = waterLevel >= 0.95;
      const valveOn = isPluggedIn && switchClosed && (stage === 2 && !pressClosed);
      const yellowOn = commonEnergized && ((stage === 3 && motorDir === 1) || (stage === 5 && actuatorPos >= 0.85));
      const redOn = commonEnergized && (stage === 3 && motorDir === -1);
      const motorActive = yellowOn || redOn;
      const parallelPumpActuatorOn = commonEnergized && (stage === 4 || stage === 5 || actuatorTarget === 1);
      const basketCoupled = (actuatorPos >= 0.85);
      const anyLoadActive = valveOn || motorActive || parallelPumpActuatorOn;

      // ==========================================
      // TIER 1: REDE ELÉTRICA, PLACA E PRESSOSTATO
      // ==========================================

      // 1. TOMADA AC E PLUGUE
      const plugX = 14, plugY = 12, plugW = 96, plugH = 46;
      ctx.fillStyle = isPluggedIn ? '#1e1b4b' : '#1e293b';
      ctx.strokeStyle = isPluggedIn ? '#6366f1' : '#475569';
      ctx.lineWidth = 1.8;
      drawRoundedRect(plugX, plugY, plugW, plugH, 6);
      ctx.fillStyle = isPluggedIn ? '#e0e7ff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isPluggedIn ? 'TOMADA AC' : 'TOMADA (LIVRE)', plugX + plugW / 2, plugY + 16);
      ctx.fillStyle = isPluggedIn ? '#38bdf8' : '#ef4444';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(isPluggedIn ? '127V / 220V' : 'DESCONECTADA', plugX + plugW / 2, plugY + 30);
      // Orifícios da Tomada
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(plugX + 18, plugY + 38, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(plugX + plugW - 18, plugY + 38, 3, 0, Math.PI * 2); ctx.fill();

      // Ilustração do Plugue macho quando DESCONECTADO (Passo 0)
      if (!isPluggedIn) {
        const plugMachoX = plugX + plugW + 16, plugMachoY = 22;
        // Pino 1 e 2 de metal
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(plugMachoX - 10, plugMachoY + 3, 10, 4);
        ctx.fillRect(plugMachoX - 10, plugMachoY + 19, 10, 4);
        // Corpo plástico do plugue
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        drawRoundedRect(plugMachoX, plugMachoY, 28, 26, 4);
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PLUG', plugMachoX + 14, plugMachoY + 16);
        drawWireLabel(plugMachoX + 14, plugMachoY - 8, '❌ FORA DA TOMADA', '#ef4444', '#ffffff');
      }

      // 2. PLACA PRINCIPAL (Controle Eletrônico)
      const pcbX = 245, pcbY = 12, pcbW = 210, pcbH = 50;
      const isTriacDefect = (cause === 5);
      ctx.fillStyle = isTriacDefect ? '#450a0a' : (isPluggedIn ? '#064e3b' : '#1e293b');
      ctx.strokeStyle = isTriacDefect ? '#ef4444' : (isPluggedIn ? '#10b981' : '#475569');
      ctx.lineWidth = 2.2;
      drawRoundedRect(pcbX, pcbY, pcbW, pcbH, 6);
      ctx.fillStyle = isTriacDefect ? '#fca5a5' : (isPluggedIn ? '#a7f3d0' : '#94a3b8');
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PLACA PRINCIPAL', pcbX + pcbW / 2, pcbY + 20);
      ctx.fillStyle = isTriacDefect ? '#ef4444' : (isPluggedIn ? '#6ee7b7' : '#64748b');
      ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText(isTriacDefect ? '💥 TRIAC ABERTO (0V NAS SAÍDAS)' : (isPluggedIn ? '(Comando e Controle)' : '(APAGADA - 0V)'), pcbX + pcbW / 2, pcbY + 36);

      // Fios da Rede (Entrando na Placa pela esquerda de forma 100% reta e limpa)
      // Se estiver fora da tomada (stage 0), o cabo sai do plugue solto e ambos os fios estão INATIVOS (sem corrente)
      const wireStartX = isPluggedIn ? (plugX + plugW) : (plugX + plugW + 44);
      // Fio Marrom (Fase L)
      drawCurrentWire([[wireStartX, 25], [pcbX, 25]], isPluggedIn, '#b45309', '#fef08a', 3.5);

      // Fio Azul (Neutro N)
      drawCurrentWire([[wireStartX, 45], [pcbX, 45]], isPluggedIn, '#0284c7', '#bae6fd', 3.5);

      // Derivação do Fio Azul da Rede até o conector do Interruptor de Tampa (Corrente só chega se estiver na tomada)
      const derivX = 145;
      const swInX = 535, swInY = 119 + 38; // Borne de Entrada da Chave de Tampa (baixado 25px)
      drawCurrentWire([[derivX, 45], [derivX, 6], [swInX, 6], [swInX, swInY]], isPluggedIn, '#0284c7', '#bae6fd', 3.5);

      // Ponto de derivação / emenda visual no Fio Azul da Rede
      ctx.fillStyle = isPluggedIn ? '#38bdf8' : '#475569';
      ctx.beginPath();
      ctx.arc(derivX, 45, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // 3. PRESSOSTATO (Sensor de Nível)
      const px = 590, py = 12, pw = 150, ph = 52;
      ctx.fillStyle = pressClosed ? '#0c4a6e' : '#1e293b';
      ctx.strokeStyle = pressClosed ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 2;
      drawRoundedRect(px, py, pw, ph, 6);
      ctx.fillStyle = pressClosed ? '#bae6fd' : '#cbd5e1';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PRESSOSTATO', px + pw / 2, py + 16);
      ctx.font = '9px sans-serif';
      ctx.fillStyle = pressClosed ? '#7dd3fc' : '#94a3b8';
      ctx.fillText('(Sensor de Pressão)', px + pw / 2, py + 28);

      // Contato e diafragma interno do pressostato
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 78, py + 34, 18, 3);
      const diagPush = waterLevel * 8;
      ctx.strokeStyle = pressClosed ? '#4ade80' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px + 35, py + 42);
      ctx.lineTo(px + 90, py + 42 - diagPush);
      ctx.stroke();

      if (pressClosed || (clickFlash > 0 && waterLevel >= 0.95)) {
        drawWireLabel(px + pw / 2, py + 42, '💥 CLICK! FECHOU', '#f59e0b', '#090d16');
      }

      // 2 Fios Azuis de Sinal (Placa <-> Pressostato)
      // 1º Fio Azul (Ida do Sinal): Placa manda corrente de teste para o pressostato sempre que a máquina estiver ligada (a partir do Passo 3 de enchimento)
      const pressSignalIn = isPluggedIn && (stage >= 2);
      drawCurrentWire([[pcbX + pcbW, 25], [px, 25]], pressSignalIn, '#0284c7', '#7dd3fc', 3);

      // 2º Fio Azul (Retorno do Sinal): Quando o pressostato fecha o contato pelo ar comprimido (no Passo 3), a corrente RETORNA para a placa avisando que encheu e desligando a válvula!
      const pressSignalReturn = isPluggedIn && pressClosed && (stage >= 2);
      drawCurrentWire([[px, 45], [pcbX + pcbW, 45]], pressSignalReturn, '#0284c7', '#7dd3fc', 3);

      // ========================================================
      // TIER 2: VÁLVULA, BOCA DO TANQUE, TAMPA E CHAVE DE TAMPA
      // ========================================================

      // 4. VÁLVULA SOLENOIDE DE ENTRADA DE ÁGUA (Compacta, espaçada do fio amarelo)
      const vx = 95, vy = 108, vw = 64, vh = 46;

      // Cano de água da torneira da rua (sempre pressurizado)
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      drawRoundedRect(22, vy + 24, 73, 12, 3);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TORNEIRA ➔', 58, vy + 33);

      // Câmara Hidráulica inferior da Válvula
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = valveOn ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 2;
      drawRoundedRect(vx, vy + 20, vw, 24, 4);

      // Passagem de água interna
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(vx + 3, vy + 24, 25, 12);
      if (valveOn) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(vx + 28, vy + 24, vw - 31, 12);
      }

      // Bobina Solenoide no topo da Válvula
      ctx.fillStyle = valveOn ? '#0284c7' : '#0f172a';
      ctx.strokeStyle = valveOn ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 2;
      drawRoundedRect(vx + 5, vy, vw - 10, 22, 4);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VÁLVULA', vx + vw / 2, vy + 11);
      ctx.fillStyle = valveOn ? '#fef08a' : '#94a3b8';
      ctx.font = 'bold 8.5px sans-serif';
      ctx.fillText(valveOn ? 'ABERTA' : 'FECHADA', vx + vw / 2, vy + 20);

      // Êmbolo / Diafragma móvel
      const plungerY = valveOn ? (vy + 18) : (vy + 23);
      ctx.fillStyle = valveOn ? '#facc15' : '#ef4444';
      ctx.fillRect(vx + 27, plungerY, 6, 12);

      // Bico de Saída de Água vertendo para o cesto
      ctx.fillStyle = valveOn ? '#0284c7' : '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(vx + vw, vy + 24);
      ctx.lineTo(236, vy + 24);
      ctx.lineTo(236, 170);
      ctx.lineTo(226, 170);
      ctx.lineTo(226, vy + 34);
      ctx.lineTo(vx + vw, vy + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fio Branco (Fase da Válvula vindo da Placa no Borne Direito - Só energiza com tampa fechada!)
      drawCurrentWire([[255, pcbY + pcbH], [255, 68], [145, 68], [145, vy]], valveOn, '#64748b', '#ffffff', 3.8);

      // Terminais de conexão do Fio Branco da Válvula (Borne Direito)
      ctx.fillStyle = valveOn ? '#ffffff' : '#cbd5e1';
      ctx.beginPath(); ctx.arc(255, pcbY + pcbH, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(145, vy, 4, 0, Math.PI * 2); ctx.fill();

      // 5. BOCA DO TANQUE E TAMPA ARTICULADA
      const rimX = 215, rimY = 162, rimW = 275, rimH = 12;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      drawRoundedRect(rimX, rimY, rimW, rimH, 3);

      const openRad = lidAngle * 0.92;
      const lidLen = 245;
      ctx.save();
      ctx.translate(230, 166);
      ctx.rotate(-openRad);

      // Corpo da tampa de acrílico translúcido
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      drawRoundedRect(0, -7, lidLen, 7, 2);

      // Puxador central da tampa
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(lidLen * 0.44, -11, 34, 4);

      // Pino / Haste acionadora na ponta direita da tampa
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(lidLen - 10, 0, 9, 12);
      ctx.restore();

      // Dobradiça esquerda
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(230, 166, 4.5, 0, Math.PI * 2); ctx.fill();

      // Rótulo da Tampa
      if (lidAngle > 0.3) {
        const endX = 230 + Math.cos(-openRad) * lidLen;
        const endY = 166 + Math.sin(-openRad) * lidLen;
        drawWireLabel(endX + 42, endY - 6, '🚪 Tampa Aberta (Clique p/ Fechar)', '#d97706', '#ffffff');
      } else {
        drawWireLabel(352, 156, '🚪 Tampa Fechada ✓', '#0284c7', '#ffffff');
      }

      // 6. INTERRUPTOR DE TAMPA (CHAVE DE SEGURANÇA - Baixado 25px: sy=119)
      const sx = 515, sy = 119, sw = 155, sh = 56;
      ctx.fillStyle = '#090d16';
      ctx.strokeStyle = switchClosed ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 2.2;
      drawRoundedRect(sx, sy, sw, sh, 5);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('INTERRUPTOR DE TAMPA', sx + sw / 2, sy + 14);

      ctx.fillStyle = switchClosed ? '#4ade80' : '#f87171';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(switchClosed ? 'FECHADO (CONDUZINDO) ✓' : 'ABERTO (DESLIGADO) ✗', sx + sw / 2, sy + 25);

      // Bornes do Switch:
      const bInX = sx + 20, bInY = sy + 38;
      const bOutX = sx + sw - 20, bOutY = sy + 38;

      // Borne 1: Entrada Azul (Neutro da Rede - Sempre energizado ao estar na tomada)
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(bInX, bInY, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.font = '8px sans-serif';
      ctx.fillText('Entrada Azul', bInX, bInY + 12);

      // Borne 2: Saída Cinza (Comum - Só energiza ao fechar a tampa)
      ctx.fillStyle = commonEnergized ? '#f8fafc' : '#334155';
      ctx.beginPath(); ctx.arc(bOutX, bOutY, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = commonEnergized ? '#e2e8f0' : '#64748b';
      ctx.fillText('Saída Comum', bOutX, bOutY + 12);

      // Lâmina de contato da chave (ligada à entrada azul, aguardando fechar a porta)
      ctx.strokeStyle = switchClosed ? '#22c55e' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bInX, bInY);
      if (switchClosed) {
        ctx.lineTo(bOutX, bOutY); // Contato fechado encostado no borne 2!
      } else {
        ctx.lineTo(bInX + 35, bInY - 14); // Lâmina aberta suspensa, aguardando fechar a porta!
      }
      ctx.stroke();

      // Faísca / Efeito de acionamento
      if (clickFlash > 0 && switchClosed) {
        ctx.fillStyle = 'rgba(250, 204, 21, ' + Math.min(1, clickFlash) + ')';
        ctx.beginPath(); ctx.arc(bOutX, bOutY, 11, 0, Math.PI * 2); ctx.fill();
        drawWireLabel(sx + sw / 2, sy + 38, '💥 CLICK!', '#f59e0b', '#090d16');
      }

      // ========================================================
      // TIER 3: TANQUE, TRANSMISSÃO E BARRAMENTO DO FIO CINZA
      // ========================================================

      // 7. BARRAMENTO DO FIO CINZA (COMUM)
      // Sai do Borne do Interruptor de Tampa, desce pela direita até o fundo e distribui para Válvula, Motor, Atuador e Bomba!
      const grayBusY = 452;
      const wireGrayBase = commonEnergized ? '#9ca3af' : '#334155';
      const wireGrayActive = commonEnergized ? '#f8fafc' : '#475569';

      // Tronco Principal do Fio Cinza
      drawCurrentWire([[bOutX, bOutY], [720, bOutY], [720, grayBusY], [95, grayBusY]], commonEnergized, wireGrayBase, wireGrayActive, 3.5);

      // Derivações do Comum para cada um dos 4 componentes:
      // A) Para a Válvula de Entrada (sobe pela esquerda e conecta no Borne Esquerdo sem cruzar a fase)
      drawCurrentWire([[95, grayBusY], [95, vy], [vx + 14, vy]], commonEnergized, wireGrayBase, wireGrayActive, 3.5);
      // B) Para o Motor
      drawCurrentWire([[180, grayBusY], [180, 395]], commonEnergized, wireGrayBase, wireGrayActive, 3.5);
      // C) Para o Atuador
      drawCurrentWire([[425, grayBusY], [425, 348]], commonEnergized, wireGrayBase, wireGrayActive, 3.5);
      // D) Para a Eletrobomba
      drawCurrentWire([[525, grayBusY], [525, 395]], commonEnergized, wireGrayBase, wireGrayActive, 3.5);

      // Terminais de contato do Fio Cinza em cada componente (Borne Esquerdo na Válvula)
      ctx.fillStyle = commonEnergized ? '#f8fafc' : '#64748b';
      ctx.beginPath(); ctx.arc(vx + 14, vy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(180, 395, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(425, 348, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(525, 395, 3.5, 0, Math.PI * 2); ctx.fill();

      // Fios de Fase para o Motor (Vermelho e Amarelo descendo da Placa pela esquerda)
      const capY = 250;
      const isTriacBurned = (cause === 5);
      const isWireCut = (cause === 4);
      const isCapacitorDefective = (cause === 1);

      // Sinais de fase reais saindo da placa:
      const actualRedOut = !isTriacBurned && redOn;
      const actualYellowOut = !isTriacBurned && yellowOn;

      // Fio Vermelho
      drawCurrentWire([[285, pcbY + pcbH], [285, 80], [24, 80], [24, 350], [156, 350]], actualRedOut, '#dc2626', '#fca5a5', 3.5);

      // Fio Amarelo com tratamento de corte de fio (Causa 5)
      if (isWireCut) {
        // Da placa até o ponto de corte Y=220
        drawCurrentWire([[315, pcbY + pcbH], [315, 88], [42, 88], [42, 218]], actualYellowOut, '#eab308', '#fef08a', 3.5);
        // Ruptura
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(42, 218, 3, 0, Math.PI * 2);
        ctx.arc(42, 236, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawWireLabel(95, 227, '✂️ FIO PARTIDO (0V)', '#dc2626', '#ffffff');
        // Do corte até o motor (sem corrente)
        drawCurrentWire([[42, 236], [42, 370], [156, 370]], false, '#475569', '#64748b', 3.0);
      } else {
        drawCurrentWire([[315, pcbY + pcbH], [315, 88], [42, 88], [42, 370], [156, 370]], actualYellowOut, '#eab308', '#fef08a', 3.5);
      }

      // Capacitor do Motor
      const capActive = actualRedOut || actualYellowOut;
      drawCurrentWire([[24, capY], [32, capY]], capActive, '#dc2626', '#fca5a5', 2.5);
      drawCurrentWire([[42, capY], [42, capY]], capActive, '#eab308', '#fef08a', 2.5);

      ctx.fillStyle = isCapacitorDefective ? '#450a0a' : (capActive ? '#1e293b' : '#0f172a');
      ctx.strokeStyle = isCapacitorDefective ? '#ef4444' : (capActive ? '#facc15' : '#64748b');
      ctx.lineWidth = isCapacitorDefective ? 2.5 : 2;
      drawRoundedRect(22, capY - 20, 28, 40, 5);
      ctx.strokeStyle = isCapacitorDefective ? '#ef4444' : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(27, capY - 4); ctx.lineTo(45, capY - 4);
      ctx.moveTo(27, capY + 4); ctx.lineTo(45, capY + 4);
      ctx.stroke();

      if (isCapacitorDefective) {
        drawWireLabel(36, capY - 28, '❌ 0 µF (FRACO)', '#dc2626', '#ffffff');
      } else {
        drawWireLabel(36, capY - 28, 'Capacitor', '#334155', '#f8fafc');
      }

      // Fios de Fase para Atuador e Bomba (Rosa e Roxo)
      drawCurrentWire([[365, pcbY + pcbH], [365, 74], [500, 74], [500, 315]], parallelPumpActuatorOn, '#c084fc', '#f3e8ff', 3.5);
      drawCurrentWire([[500, 315], [445, 315]], parallelPumpActuatorOn, '#f472b6', '#fbcfe8', 3.5);
      drawCurrentWire([[500, 315], [500, 365]], parallelPumpActuatorOn, '#9333ea', '#e9d5ff', 3.5);

      ctx.fillStyle = parallelPumpActuatorOn ? '#f472b6' : '#64748b';
      ctx.beginPath(); ctx.arc(500, 315, 4, 0, Math.PI * 2); ctx.fill();

      // 8. O TANQUE, CESTO PERFURADO E NÍVEL DE ÁGUA
      const tubX = 220, tubY = 168, tubW = 265, tubH = 135;
      const agCenterX = tubX + tubW / 2;

      ctx.fillStyle = '#090d16';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      drawRoundedRect(tubX, tubY, tubW, tubH, [4, 4, 14, 14]);

      const maxWaterH = 110;
      const curWaterH = waterLevel * maxWaterH;
      const waterTopY = tubY + tubH - curWaterH;

      // Jato de Água caindo da Válvula
      if (valveOn) {
        const streamEndY = Math.max(172, waterTopY + 3);
        const jetGrad = ctx.createLinearGradient(0, 168, 0, streamEndY);
        jetGrad.addColorStop(0, 'rgba(125, 211, 252, 0.95)');
        jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0.70)');
        ctx.fillStyle = jetGrad;
        ctx.fillRect(230, 168, 7, streamEndY - 168);

        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -performance.now() * 0.14;
        ctx.beginPath();
        ctx.moveTo(233, 168);
        ctx.lineTo(233, streamEndY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Respingos na superfície
        const splashT = performance.now() * 0.012;
        ctx.fillStyle = '#bae6fd';
        for (let s = -2; s <= 2; s++) {
          const sx = 233 + s * 4.5 + Math.sin(splashT + s) * 2;
          const sy = streamEndY - 1 - Math.abs(Math.cos(splashT * 1.3 + s * 2)) * 4;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Nível de Água no Tanque
      if (waterLevel > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(tubX + 2, tubY + 2, tubW - 4, tubH - 4, [2, 2, 12, 12]);
        ctx.clip();

        const grad = ctx.createLinearGradient(0, waterTopY, 0, tubY + tubH);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        grad.addColorStop(1, 'rgba(2, 132, 199, 0.78)');
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(tubX, tubY + tubH);
        const waveAmp = (stage === 3 && motorDir !== 0) ? 5.5 : (valveOn ? 2.5 : 1.0);
        const phase = performance.now() * 0.008;
        for (let x = tubX; x <= tubX + tubW; x += 6) {
          const wy = waterTopY + Math.sin(x * 0.07 + phase) * waveAmp;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(tubX + tubW, tubY + tubH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Cesto Interno Perfurado
      const drumX = 236, drumY = 175, drumW = 233, drumH = 120;
      ctx.strokeStyle = basketCoupled ? '#f472b6' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(drumX, drumY, drumW, drumH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(drumX + 2, drumY + 2, drumW - 4, drumH - 4);
      ctx.clip();

      const numCols = 11;
      for (let col = 0; col < numCols; col++) {
        const a = drumAngle + (col / numCols) * Math.PI * 2;
        const sinA = Math.sin(a);
        const cosA = Math.cos(a);
        if (cosA > -0.2) {
          const hx = agCenterX + sinA * (drumW * 0.46);
          ctx.fillStyle = cosA > 0 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.25)';
          for (let row = 0; row < 4; row++) {
            const hy = drumY + 18 + row * 25;
            ctx.beginPath();
            ctx.ellipse(hx, hy, Math.max(1.2, 3.2 * Math.abs(cosA)), 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      for (let i = 0; i < clothes.length; i++) {
        const c = clothes[i];
        let ca = c.baseA + (stage === 5 ? drumAngle : agitatorAngle * 0.85);
        let radius = (stage === 5 && spinSpeed > 0.2) ? 78 : c.r;
        const cx = agCenterX + Math.sin(ca) * radius;
        const baseCy = drumY + drumH * c.yOff;
        const bob = (stage === 2 && motorDir !== 0) ? Math.sin(performance.now() * 0.01 + i) * 5 : 0;
        const cy = Math.max(waterTopY + 10, baseCy + bob);

        if (waterLevel > 0.15 || stage >= 2) {
          ctx.fillStyle = c.color;
          ctx.beginPath();
          ctx.ellipse(cx, Math.min(drumY + drumH - 10, cy), 14, 8, Math.sin(ca) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (stage === 5) {
        ctx.fillStyle = '#38bdf8';
        for (const d of droplets) {
          ctx.globalAlpha = Math.max(0, d.life);
          ctx.beginPath();
          ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;
      }

      // Agitador Central
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      drawRoundedRect(agCenterX - 9, drumY + 20, 18, drumH - 20, 4);

      ctx.beginPath();
      ctx.moveTo(agCenterX - 38, drumY + drumH - 2);
      ctx.lineTo(agCenterX - 9, drumY + drumH - 24);
      ctx.lineTo(agCenterX + 9, drumY + drumH - 24);
      ctx.lineTo(agCenterX + 38, drumY + drumH - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let f = 0; f < 4; f++) {
        const fa = agitatorAngle + (f * Math.PI / 2);
        const finX = agCenterX + Math.sin(fa) * 18;
        if (Math.cos(fa) > 0) {
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(agCenterX, drumY + 28 + f * 18);
          ctx.lineTo(finX, drumY + 40 + f * 18);
          ctx.stroke();
        }
      }

      // Destaque de Estrias Espanadas (Causa 3)
      if (cause === 2) {
        const splineY = drumY + drumH - 12;
        const pulse = 1 + Math.sin(stageTimer * 8) * 0.25;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(agCenterX, splineY, 14 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawWireLabel(agCenterX, splineY - 26, '⚠️ ESTRIAS PLÁSTICAS ESPANADAS!', '#dc2626', '#ffffff');
      }

      // Banner sobre o Agitador
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      drawRoundedRect(agCenterX - 110, drumY + 4, 220, 24, 12);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚨 AGITADOR PARADO (NÃO BATE)', agCenterX, drumY + 20);

      // Mangueira de Ar / Água do Pressostato
      // Câmara lateral na base do tanque
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      drawRoundedRect(485, 265, 15, 28, 4);
      if (waterLevel > 0.01) {
        const chH = Math.min(24, waterLevel * 24);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(487, 291 - chH, 11, chH);
      }

      // Tubo de ar subindo da câmara (493, 265) até o pressostato (665, 64)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(493, 265);
      ctx.lineTo(493, 87);
      ctx.lineTo(665, 87);
      ctx.lineTo(665, 64);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(493, 265);
      ctx.lineTo(493, 87);
      ctx.lineTo(665, 87);
      ctx.lineTo(665, 64);
      ctx.stroke();

      // Coluna de ar / água comprimida subindo
      if (waterLevel > 0.005) {
        const totalLen = (265 - 87) + (665 - 493) + (87 - 64); // 178 + 172 + 23 = 373px
        const dist = Math.min(totalLen, waterLevel * totalLen);
        let curX = 493, curY = 265;
        ctx.strokeStyle = pressClosed ? '#38bdf8' : '#0284c7';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(493, 265);

        const d1 = Math.min(dist, 178);
        curY = 265 - d1;
        ctx.lineTo(493, curY);

        if (dist > 178) {
          const d2 = Math.min(dist - 178, 172);
          curX = 493 + d2;
          curY = 87;
          ctx.lineTo(curX, 87);
        }

        if (dist > 350) {
          const d3 = Math.min(dist - 350, 23);
          curX = 665;
          curY = 87 - d3;
          ctx.lineTo(665, curY);
        }
        ctx.stroke();

        ctx.fillStyle = '#bae6fd';
        ctx.beginPath(); ctx.arc(curX, curY, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 9. MECÂNICA INFERIOR: TRANSMISSÃO, POLIA, ATUADOR, MOTOR E BOMBA
      const pulleyX = agCenterX, pulleyY = 365;
      const motorX = 180, motorY = 365;
      const pumpX = 525, pumpY = 365;
      const actX = 405, actY = 312, actW = 75, actH = 36;

      // Suporte e Freio do Cesto
      ctx.fillStyle = basketCoupled ? '#db2777' : '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.fillRect(pulleyX - 14, tubY + tubH, 28, 48);
      ctx.strokeRect(pulleyX - 14, tubY + tubH, 28, 48);

      const brakeOpenOffset = actuatorPos * 9;
      ctx.fillStyle = basketCoupled ? '#334155' : '#ef4444';
      ctx.strokeStyle = basketCoupled ? '#64748b' : '#fca5a5';
      ctx.lineWidth = 1.5;
      drawRoundedRect(pulleyX - 22 - brakeOpenOffset, tubY + tubH + 4, 7, 18, 2);
      drawRoundedRect(pulleyX + 15 + brakeOpenOffset, tubY + tubH + 4, 7, 18, 2);

      ctx.fillStyle = basketCoupled ? '#86efac' : '#fca5a5';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(basketCoupled ? '🔓 FREIO LIVRE' : '🔒 FREIO', pulleyX - 25 - brakeOpenOffset, tubY + tubH + 18);

      // Eixo do Agitador
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pulleyX - 5, tubY + tubH, 10, 102);

      // Coroa Dentada Central
      const pulleyCrownY = pulleyY - 28;
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.fillRect(pulleyX - 17, pulleyCrownY, 34, 8);
      for (let t = -12; t <= 8; t += 10) {
        ctx.fillRect(pulleyX + t, pulleyCrownY - 6, 5, 6);
      }

      // Luva Móvel Dentada do Atuador
      const sleeveY = 320 + actuatorPos * 18;
      ctx.fillStyle = basketCoupled ? '#db2777' : '#1e293b';
      ctx.strokeStyle = basketCoupled ? '#fbcfe8' : '#cbd5e1';
      ctx.lineWidth = 2;
      drawRoundedRect(pulleyX - 18, sleeveY, 36, 18, 3);
      ctx.fillStyle = basketCoupled ? '#fbcfe8' : '#facc15';
      for (let t = -17; t <= 13; t += 10) {
        ctx.fillRect(pulleyX + t, sleeveY + 18, 5, 7);
      }

      // Atuador + Garfo Articulado com Pino Pivotante
      const rodX = actX - (1 - actuatorPos) * 16;
      ctx.strokeStyle = parallelPumpActuatorOn ? '#f472b6' : '#94a3b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(actX, actY + 18);
      ctx.lineTo(rodX, actY + 18);
      ctx.lineTo(pulleyX + 18, sleeveY + 9);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(385, 330, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = parallelPumpActuatorOn ? '#831843' : '#1e293b';
      ctx.strokeStyle = parallelPumpActuatorOn ? '#f472b6' : '#64748b';
      ctx.lineWidth = 2;
      drawRoundedRect(actX, actY, actW, actH, 5);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ATUADOR', actX + actW / 2, actY + 15);
      ctx.fillStyle = parallelPumpActuatorOn ? '#fbcfe8' : '#94a3b8';
      ctx.fillText(basketCoupled ? 'ACOPLADO' : 'SOLTO', actX + actW / 2, actY + 29);

      // ==========================================
      // CORREIA MOTOR <-> POLIA CENTRAL
      // ==========================================
      const motorActX = motorX + motorJitter;
      const motorActY = motorY + (motorJitter * 0.4);

      if (cause === 0) {
        // Causa 1: Correia Arrebentada / Solta
        ctx.save();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 3.5;
        // Ponta solta na polia do motor
        ctx.beginPath();
        ctx.moveTo(motorActX, motorActY - 15);
        ctx.quadraticCurveTo(motorActX + 22, motorActY - 10, motorActX + 26, motorActY + 18);
        ctx.stroke();
        // Ponta caída no chão do gabinete
        ctx.beginPath();
        ctx.moveTo(motorActX + 35, motorActY + 45);
        ctx.quadraticCurveTo(pulleyX - 40, motorActY + 48, pulleyX - 15, pulleyY + 22);
        ctx.stroke();
        ctx.restore();
        drawWireLabel((motorActX + pulleyX) / 2, pulleyY - 24, '⚠️ CORREIA PARTIDA / SOLTA', '#dc2626', '#ffffff');
      } else if (cause === 3) {
        // Causa 4: Mecânica travada - Correia sob tensão máxima
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(motorActX, motorActY - 15);
        ctx.lineTo(pulleyX, pulleyY - 19);
        ctx.moveTo(motorActX, motorActY + 15);
        ctx.lineTo(pulleyX, pulleyY + 19);
        ctx.stroke();
        ctx.restore();
        drawWireLabel((motorActX + pulleyX) / 2, pulleyY - 24, '⚠️ CORREIA SOB TENSÃO MÁXIMA', '#ea580c', '#ffffff');
      } else if (cause === 2) {
        // Causa 3: Estrias espanadas - Correia traciona perfeitamente
        ctx.save();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -beltOffset;
        ctx.beginPath();
        ctx.moveTo(motorActX, motorActY - 15);
        ctx.lineTo(pulleyX, pulleyY - 19);
        ctx.moveTo(motorActX, motorActY + 15);
        ctx.lineTo(pulleyX, pulleyY + 19);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        // Correia normal estática
        ctx.save();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(motorActX, motorActY - 15);
        ctx.lineTo(pulleyX, pulleyY - 19);
        ctx.moveTo(motorActX, motorActY + 15);
        ctx.lineTo(pulleyX, pulleyY + 19);
        ctx.stroke();
        ctx.restore();
      }

      // ==========================================
      // POLIA CENTRAL GIRATÓRIA
      // ==========================================
      ctx.save();
      ctx.translate(pulleyX, pulleyY);
      ctx.rotate(pulleyAngle);
      ctx.fillStyle = (cause === 3) ? '#450a0a' : '#1e293b';
      ctx.strokeStyle = (cause === 3) ? '#ef4444' : ((cause === 2) ? '#38bdf8' : '#94a3b8');
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let s = 0; s < 4; s++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(18, 0);
        ctx.stroke();
      }
      ctx.restore();

      if (cause === 2) {
        drawWireLabel(pulleyX + 62, pulleyY + 24, '✅ EIXO GIRANDO 100%', '#0284c7', '#ffffff');
      } else if (cause === 3) {
        drawWireLabel(pulleyX + 68, pulleyY + 24, '🔒 ENGRENAGENS TRAVADAS', '#dc2626', '#ffffff');
      }

      // ==========================================
      // MOTOR PRINCIPAL
      // ==========================================
      ctx.save();
      ctx.translate(motorActX, motorActY);
      const isBuzzing = (cause === 1 && motorActive);
      const isOverheating = (cause === 3 && motorActive);

      ctx.fillStyle = isBuzzing ? '#713f12' : (isOverheating ? '#7f1d1d' : (motorActive ? (yellowOn ? '#713f12' : '#7f1d1d') : '#0f172a'));
      ctx.strokeStyle = isBuzzing ? '#facc15' : (isOverheating ? '#f97316' : (motorActive ? (yellowOn ? '#facc15' : '#ef4444') : '#475569'));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(motorAngle);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      for (let m = 0; m < 3; m++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.stroke();
      }
      ctx.restore();

      if (cause === 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 1.8;
        const waveR = 27 + (Math.sin(stageTimer * 30) * 4);
        ctx.beginPath();
        ctx.arc(motorActX, motorActY, waveR, -Math.PI * 0.75, Math.PI * 0.75);
        ctx.stroke();
        ctx.restore();
        drawWireLabel(motorActX, motorActY - 32, '⚡ ZUMBIDO (SEM PARTIDA)', '#dc2626', '#ffffff');
      } else if (cause === 3) {
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        const heatOffset = Math.sin(stageTimer * 12) * 3;
        ctx.beginPath();
        ctx.moveTo(motorActX - 10, motorActY - 26);
        ctx.quadraticCurveTo(motorActX - 6 + heatOffset, motorActY - 36, motorActX - 10, motorActY - 44);
        ctx.moveTo(motorActX + 10, motorActY - 26);
        ctx.quadraticCurveTo(motorActX + 14 - heatOffset, motorActY - 36, motorActX + 10, motorActY - 44);
        ctx.stroke();
        ctx.restore();
        drawWireLabel(motorActX, motorActY - 32, '♨️ MOTOR AQUECENDO', '#ea580c', '#ffffff');
      } else if (cause === 0) {
        drawWireLabel(motorActX, motorActY - 32, 'MOTOR GIRA EM FALSO', '#eab308', '#0f172a');
      } else if (cause === 4 || cause === 5) {
        drawWireLabel(motorActX, motorActY - 32, 'MOTOR INERTE (0V)', '#475569', '#f8fafc');
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MOTOR', motorActX, motorActY - 28);
      }

      // Tubulação de Drenagem + Eletrobomba
      ctx.fillStyle = (waterLevel > 0.02 || parallelPumpActuatorOn) ? '#0284c7' : '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(435, tubY + tubH);
      ctx.lineTo(435, 340);
      ctx.lineTo(485, 340);
      ctx.lineTo(485, pumpY + 6);
      ctx.lineTo(pumpX - 22, pumpY + 6);
      ctx.lineTo(pumpX - 22, pumpY - 6);
      ctx.lineTo(495, pumpY - 6);
      ctx.lineTo(495, 330);
      ctx.lineTo(445, 330);
      ctx.lineTo(445, tubY + tubH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(pumpX, pumpY);
      ctx.fillStyle = parallelPumpActuatorOn ? '#4c1d95' : '#1e293b';
      ctx.strokeStyle = parallelPumpActuatorOn ? '#a855f7' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(pumpAngle);
      ctx.strokeStyle = parallelPumpActuatorOn ? '#e9d5ff' : '#94a3b8';
      ctx.lineWidth = 2.5;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(8, -6, 15, 0);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOMBA', pumpX, pumpY - 28);
    }

    