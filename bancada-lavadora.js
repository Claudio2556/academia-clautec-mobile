/* =============================================================================
   bancada-lavadora.js — Perfil Modular da Bancada Virtual: Máquina de Lavar
   Padrão regional: 220 V (com suporte a 127 V via barra superior / Ajustar)
   Ativado via URL: bancada-eletrica.html?curso=lavadora
   ============================================================================= */
(function (root) {
  'use strict';
  root.BANCADA_PERFIS = root.BANCADA_PERFIS || {};

  var PRATICAS_LAVADORA = [
    { id: 'lav_valvula', icone: '💧', titulo: 'Teste Direto: Válvula de Entrada',
      resumo: 'Cabo de teste na bancada: meça a bobina em Ω (3,4 a 4,5 kΩ em 220 V) e energize para ver a água entrar.',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'disj', tipo: 'disjuntor', x: 230, y: 110, props: { In: 10 } },
        { id: 'sw', tipo: 'interruptor', x: 400, y: 130 },
        { id: 'val', tipo: 'valvula', x: 580, y: 110, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    txt: 'Fase: Rede F → Disjuntor 10 A (ENT cima)',
          pontos: [{ x: 190, y: 255 }, { x: 190, y: 70 }, { x: 276, y: 70 }] },
        { a: 'disj.out', b: 'sw.a',    cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ baixo) → Chave de Teste (A)',
          pontos: [{ x: 276, y: 275 }, { x: 365, y: 275 }, { x: 365, y: 175 }] },
        { a: 'sw.b',     b: 'val.a',   cor: 'retorno', txt: 'Retorno: Chave (B) → Válvula (borne A)',
          pontos: [{ x: 530, y: 175 }, { x: 530, y: 165 }] },
        { a: 'val.b',    b: 'fonte.N', cor: 'neutro',  txt: 'Neutro: Válvula (borne B) → Rede N',
          pontos: [{ x: 725, y: 165 }, { x: 725, y: 300 }] }
      ],
      passos: ['1) Com a bancada DESLIGADA, escolha 📟 Medir → Ω nos bornes da Válvula: ~3,90 kΩ (faixa boa: 3,4 a 4,5 kΩ).',
               '2) Aperte ⚡ ENERGIZAR, ligue o Disjuntor e a Chave: a válvula abre com água azul (~12 W)!',
               '3) Use 🧲 A (Alicate) no fio: ~56 mA em 220 V.',
               '4) Use 🔧 Ajustar na Válvula se quiser alternar entre 220 V e 127 V.'],
      dica: 'Bobina boa de válvula 220 V mede 3,4 a 4,5 kΩ (5 a 15 W). Se der OL, está queimada!' },

    { id: 'lav_bomba', icone: '🌀', titulo: 'Eletrobomba + Atuador de Freio',
      resumo: 'Ligação em paralelo igual à centrifugação real em 220 V: bomba drena enquanto o atuador libera o freio.',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 215 },
        { id: 'disj', tipo: 'disjuntor', x: 220, y: 110, props: { In: 10 } },
        { id: 'bom', tipo: 'eletrobomba', x: 430, y: 80, props: { vnom: 220 } },
        { id: 'atu', tipo: 'atuador', x: 430, y: 320, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    txt: 'Fase: Rede F → Disjuntor 10 A (ENT cima)',
          pontos: [{ x: 185, y: 255 }, { x: 185, y: 70 }, { x: 266, y: 70 }] },
        { a: 'disj.out', b: 'bom.a',   cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ) → Eletrobomba (A)',
          pontos: [{ x: 266, y: 270 }, { x: 380, y: 270 }, { x: 380, y: 140 }] },
        { a: 'bom.a',    b: 'atu.a',   cor: 'fase',    txt: 'Paralelo Fase: Eletrobomba (A) → Atuador (A)',
          pontos: [{ x: 380, y: 140 }, { x: 380, y: 375 }] },
        { a: 'bom.b',    b: 'fonte.N', cor: 'neutro',  txt: 'Neutro: Eletrobomba (B) → Rede N',
          pontos: [{ x: 615, y: 140 }, { x: 615, y: 500 }, { x: 185, y: 500 }, { x: 185, y: 300 }] },
        { a: 'atu.b',    b: 'bom.b',   cor: 'neutro',  txt: 'Paralelo Neutro: Atuador (B) → Eletrobomba (B)',
          pontos: [{ x: 615, y: 375 }, { x: 615, y: 140 }] }
      ],
      passos: ['1) Desligado: meça Ω na Eletrobomba 220 V (~120 Ω • faixa 95–150 Ω) e no Atuador (~1,50 kΩ • faixa 1050–1950 Ω).',
               '2) Aperte ⚡ ENERGIZAR e ligue o Disjuntor: bomba gira (~34 W) e atuador puxa o braço (~6 W)!',
               '3) Ligue 👁 Raio-X para ver a corrente e potência de cada peça em paralelo.',
               '4) Aperte 🐞 Defeito para simular bobina aberta e ache com o Multímetro!'],
      dica: 'Na maioria das Brastemp/Consul, Eletrobomba e Atuador trabalham em PARALELO ligados no mesmo triac da placa!' },

    { id: 'lav_presso', icone: '🎯', titulo: 'Pressostato (11–12–13) + Trava da Tampa',
      resumo: 'Trava da Tampa em série com Pressostato em 220 V: VAZIO (11→12) abre a Válvula; CHEIO (11→13) libera a Lavagem.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 220 },
        { id: 'trava', tipo: 'trava_tampa', x: 195, y: 110 },
        { id: 'pres', tipo: 'pressostato', x: 365, y: 95 },
        { id: 'val', tipo: 'valvula', x: 585, y: 55, props: { vnom: 220 } },
        { id: 'lamp', tipo: 'lampada', x: 585, y: 270, props: { vnom: 220, P: 60 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'trava.a',  cor: 'fase',    txt: 'Fase: Rede F → Trava da Tampa (A)',
          pontos: [{ x: 170, y: 260 }, { x: 170, y: 158 }] },
        { a: 'trava.b',  b: 'pres.11',  cor: 'fase',    txt: 'Segurança: Trava (B) → Pressostato Comum (11)' },
        { a: 'pres.12',  b: 'val.a',    cor: 'retorno', txt: 'Vazio (NF): Pressostato (12) → Válvula de Água (A)',
          pontos: [{ x: 530, y: 127 }, { x: 530, y: 110 }] },
        { a: 'pres.13',  b: 'lamp.c',   cor: 'retorno', txt: 'Cheio (NA): Pressostato (13) → Sinal de Lavagem (Lâmpada)',
          pontos: [{ x: 530, y: 179 }, { x: 530, y: 365 }] },
        { a: 'val.b',    b: 'fonte.N',  cor: 'neutro',  txt: 'Neutro: Válvula (B) → Rede N',
          pontos: [{ x: 745, y: 110 }, { x: 745, y: 490 }, { x: 170, y: 490 }, { x: 170, y: 305 }] },
        { a: 'lamp.r',   b: 'val.b',    cor: 'neutro',  txt: 'Neutro: Lâmpada (rosca) → Neutro comum',
          pontos: [{ x: 745, y: 365 }, { x: 745, y: 110 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR: com o cesto VAZIO (11→12), a Válvula de água abre!',
               '2) Aperte OK no Pressostato (simula encher/assoprar): ele comuta para 11→13, fecha a água e libera a Lavagem!',
               '3) Aperte OK na Trava da Tampa (abrir tampa): o circuito de segurança corta tudo na hora!',
               '4) Teste em Cont. (BIP) com a bancada desligada os pinos 11–12 e 11–13.'],
      dica: 'Pressostato mecânico: 11 = Comum, 12 = NF (Vazio → enche água), 13 = NA (Cheio → libera agitação)!' },

    { id: 'lav_motor', icone: '⚙️', titulo: 'Motor de Lavadora + Capacitor (C / H / AH)',
      resumo: 'O teste mais famoso da oficina em 220 V! Meça C–H (20 Ω), C–AH (20 Ω) e H–AH (40 Ω), e inverta o giro.',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 220 },
        { id: 'disj', tipo: 'disjuntor', x: 195, y: 75, props: { In: 16 } },
        { id: 'sw', tipo: 'threeway', x: 350, y: 88 },
        { id: 'cap', tipo: 'cap_lav', x: 535, y: 375, props: { uF: 15 } },
        { id: 'ml', tipo: 'motor_lav', x: 530, y: 80, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'disj.in', cor: 'fase',    txt: 'Fase: Rede F → Disjuntor 16 A (ENT cima)',
          pontos: [{ x: 170, y: 260 }, { x: 170, y: 35 }, { x: 241, y: 35 }] },
        { a: 'disj.out', b: 'sw.c',    cor: 'fase',    txt: 'Fase: Disjuntor (SAÍ) → Chave Seletora (C)',
          pontos: [{ x: 241, y: 240 }, { x: 320, y: 240 }, { x: 320, y: 144 }] },
        { a: 'sw.a',     b: 'ml.H',    cor: 'fase',    txt: 'Sentido Horário: Chave (A) → Motor (H)',
          pontos: [{ x: 485, y: 120 }, { x: 485, y: 130 }] },
        { a: 'sw.b',     b: 'ml.AH',   cor: 'retorno', txt: 'Sentido Anti-horário: Chave (B) → Motor (AH)',
          pontos: [{ x: 485, y: 168 }, { x: 485, y: 190 }] },
        { a: 'ml.H',     b: 'cap.a',   cor: 'fase',    txt: 'Capacitor 15 µF: Motor (H) → Capacitor (A)',
          pontos: [{ x: 500, y: 130 }, { x: 500, y: 418 }] },
        { a: 'ml.AH',    b: 'cap.b',   cor: 'retorno', txt: 'Capacitor 15 µF: Motor (AH) → Capacitor (B)',
          pontos: [{ x: 715, y: 190 }, { x: 715, y: 418 }] },
        { a: 'ml.C',     b: 'fonte.N', cor: 'neutro',  txt: 'Neutro: Motor Comum (C) → Rede N',
          pontos: [{ x: 600, y: 48 }, { x: 755, y: 48 }, { x: 755, y: 505 }, { x: 170, y: 505 }, { x: 170, y: 305 }] }
      ],
      passos: ['1) Desligado: meça Ω no Motor 220 V: C–H = 20 Ω, C–AH = 20 Ω (faixa 17–24 Ω) e H–AH = 40 Ω (soma!).',
               '2) ⚡ ENERGIZAR e ligar Disjuntor 16 A: motor gira HORÁRIO (↻) com ~1,85 A (~405 W)!',
               '3) Aperte OK na Chave 3-Way: o motor inverte para ANTI-HORÁRIO (↺)!',
               '4) Aperte OK no Capacitor 15 µF para abrir ele: veja o motor RONCAR sem força para partir!'],
      dica: 'Em 220 V, o capacitor de lavadora é de 15 µF / 400 V (em 127 V costuma ser 45 µF / 250 V). H–AH = (C–H) + (C–AH)!' },

    { id: 'lav_placa', icone: '🧠', titulo: 'Diagrama 6.4: Placa Completa (Oficial)',
      resumo: 'Esquema oficial da lavadora do curso (220 V): Trava da Tampa no comum CZ, Pressostato em PRE, Bomba+Freio em paralelo!',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 10, y: 20 },
        { id: 'trava', tipo: 'trava_tampa', x: 15, y: 245 },
        { id: 'pres', tipo: 'pressostato', x: 15, y: 390 },
        { id: 'placa', tipo: 'placa_lav', x: 255, y: 20 },
        { id: 'val', tipo: 'valvula', x: 560, y: 12, props: { vnom: 220 } },
        { id: 'bom', tipo: 'eletrobomba', x: 560, y: 138, props: { vnom: 220 } },
        { id: 'atu', tipo: 'atuador', x: 560, y: 274, props: { vnom: 220 } },
        { id: 'ml', tipo: 'motor_lav', x: 545, y: 405, props: { vnom: 220 } },
        { id: 'cap', tipo: 'cap_lav', x: 275, y: 465, props: { uF: 15 } }
      ],
      fios: [
        { a: 'fonte.F',   b: 'placa.AC1', cor: 'fase',    txt: 'Rede F (MR) → Placa AC1 (CN1-8)',
          pontos: [{ x: 180, y: 60 }, { x: 180, y: 56 }] },
        { a: 'fonte.N',   b: 'placa.AC2', cor: 'neutro',  txt: 'Rede N (AZ) → Placa AC2 (CN1-10)',
          pontos: [{ x: 215, y: 105 }, { x: 215, y: 112 }] },
        { a: 'fonte.N',   b: 'trava.a',   cor: 'neutro',  txt: 'Comum Rede → Interruptor da Tampa (A)',
          pontos: [{ x: 165, y: 105 }, { x: 165, y: 222 }, { x: 6, y: 222 }, { x: 6, y: 293 }] },
        { a: 'trava.b',   b: 'placa.TMP', cor: 'fase2',   txt: 'Saída Tampa (CZ) → Placa TMP (CN2-7)',
          pontos: [{ x: 195, y: 293 }, { x: 195, y: 168 }] },
        { a: 'fonte.F',   b: 'pres.11',   cor: 'fase',    txt: 'Pressostato (CN1-3 PR) → Pressostato (11)',
          pontos: [{ x: 180, y: 60 }, { x: 180, y: 370 }, { x: 6, y: 370 }, { x: 6, y: 448 }] },
        { a: 'pres.13',   b: 'placa.PRE', cor: 'retorno', txt: 'Pressostato (13) → Placa PRE (CN1-4 LI)',
          pontos: [{ x: 220, y: 474 }, { x: 220, y: 220 }] },
        { a: 'placa.VAL', b: 'val.a',     cor: 'retorno', txt: 'Placa VAL (CN1-6 BR) → Válvula Enchimento (A)',
          pontos: [{ x: 515, y: 48 }, { x: 515, y: 67 }] },
        { a: 'placa.BOM', b: 'bom.a',     cor: 'retorno', txt: 'Placa BOM (CN2-1 LI) → Eletrobomba (A)',
          pontos: [{ x: 495, y: 94 }, { x: 495, y: 198 }] },
        { a: 'bom.a',     b: 'atu.a',     cor: 'retorno', txt: 'Paralelo (CNI-2): Eletrobomba (A) → Freio/Atuador (A)',
          pontos: [{ x: 495, y: 198 }, { x: 495, y: 329 }] },
        { a: 'placa.HOR', b: 'ml.H',      cor: 'retorno', txt: 'Placa HOR (CN2-3 AM) → Motor Horário (H)',
          pontos: [{ x: 455, y: 186 }, { x: 455, y: 455 }] },
        { a: 'placa.ANT', b: 'ml.AH',     cor: 'fase',    txt: 'Placa ANT (CN2-5 VM) → Motor Anti-horário (AH)',
          pontos: [{ x: 435, y: 228 }, { x: 435, y: 515 }] },
        { a: 'ml.H',      b: 'cap.a',     cor: 'retorno', txt: 'Capacitor 15 µF: Motor (H) → Capacitor (A)',
          pontos: [{ x: 455, y: 455 }, { x: 455, y: 435 }, { x: 255, y: 435 }, { x: 255, y: 508 }] },
        { a: 'ml.AH',     b: 'cap.b',     cor: 'fase',    txt: 'Capacitor 15 µF: Motor (AH) → Capacitor (B)',
          pontos: [{ x: 435, y: 515 }, { x: 435, y: 508 }] },
        { a: 'trava.b',   b: 'val.b',     cor: 'fase2',   txt: 'Comum pós-Tampa (CZ) → Válvula (B)',
          pontos: [{ x: 195, y: 293 }, { x: 195, y: 590 }, { x: 750, y: 590 }, { x: 750, y: 67 }] },
        { a: 'bom.b',     b: 'val.b',     cor: 'fase2',   txt: 'Comum pós-Tampa (CZ) → Eletrobomba (B)',
          pontos: [{ x: 750, y: 198 }, { x: 750, y: 67 }] },
        { a: 'atu.b',     b: 'bom.b',     cor: 'fase2',   txt: 'Comum pós-Tampa (CZ) → Freio/Atuador (B)',
          pontos: [{ x: 750, y: 329 }, { x: 750, y: 198 }] },
        { a: 'ml.C',      b: 'atu.b',     cor: 'fase2',   txt: 'Comum pós-Tampa (CZ) → Motor Comum (C)',
          pontos: [{ x: 615, y: 392 }, { x: 750, y: 392 }, { x: 750, y: 329 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e ligue 👁 Raio-X (esquema oficial Diagrama 6.4 em 220 V).',
               '2) Aperte OK na PLACA: Válvula enche o Pressostato (CN1-4) → Agita ↻↺ (AM/VM) → Drena + Freio em paralelo (LI) → Centrifuga!',
               '3) Abra o Interruptor da Tampa (OK): corta fisicamente o fio comum CZ de TODAS as cargas e pausa a Placa (⚠ TAMPA ABERTA)!',
               '4) Feche a Tampa para retomar o ciclo automaticamente até concluir os 20 s!'],
      dica: 'Fiel ao Diagrama 6.4: Interruptor da Tampa no fio comum CZ de todas as cargas; Bomba + Freio em paralelo no CN2-1 (LI); Motor em AM/VM com Capacitor!' },

    { id: 'lav_cp3631575', icone: '🟨', titulo: 'LAC13 Completa: Potência + Interface',
      resumo: 'Lavadora Electrolux LAC13 completa em mesa ampla 16:9: CP 3631575 + Placa Interface 64503043 (CN3) + Trava DA072, Pressostato, Válvula, Bomba, Atuador, Motor WEG e Capacitor.',
      rede: '220', mostrarCorrente: true, vbW: 1160, ampliarAuto: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 18 },
        { id: 'trava', tipo: 'trava_da072_lac13', x: 16, y: 230 },
        { id: 'pres', tipo: 'pressostato_emicol_lac13', x: 20, y: 404, props: { nivelSel: 2 } },
        { id: 'placa', tipo: 'placa_cp3631575', x: 232, y: 168, props: { jp1: false, jp3: false } },
        { id: 'cap', tipo: 'capacitor_12uf_lac13', x: 248, y: 432, props: { uF: 12 } },
        { id: 'iface', tipo: 'placa_interface_lac13', x: 590, y: 245, props: {} },
        { id: 'val', tipo: 'valvula_dupla_lac13', x: 948, y: 14, props: { vnom: 220 } },
        { id: 'bom', tipo: 'bomba_emicol_lac13', x: 950, y: 150, props: { vnom: 220 } },
        { id: 'atu', tipo: 'atuador_lac13', x: 952, y: 282, props: { vnom: 220 } },
        { id: 'ml', tipo: 'motor_weg_lac13', x: 930, y: 414, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',     b: 'placa.AC2',   cor: 'azul',     txt: 'AC2 (Azul): Rede F → CN1 AC2',
          pontos: [{ x: 263.7, y: 58 }] },
        { a: 'fonte.N',     b: 'placa.AC1',   cor: 'marrom',   txt: 'AC1 (Marrom): Rede N → CN1 AC1',
          pontos: [{ x: 278.5, y: 103 }] },
        { a: 'fonte.N',     b: 'trava.LID_1', cor: 'marrom',   txt: 'AC1 (Marrom): Ramal AC1 → Chave da Tampa (LID_1)',
          pontos: [{ x: 174, y: 103 }, { x: 174, y: 214 }, { x: 117, y: 214 }, { x: 117, y: 334 }] },
        { a: 'trava.LID_2', b: 'placa.LID',   cor: 'cinza',    txt: 'LID (Cinza): Saída Chave Tampa (LID_2) → CN2 LID',
          pontos: [{ x: 196, y: 328 }, { x: 196, y: 146 }, { x: 436.7, y: 146 }] },
        { a: 'placa.TMR',   b: 'pres.TMR',    cor: 'azul',     txt: 'TMR (Azul): CN2 TMR → Pressostato Emicol (TMR)',
          pontos: [{ x: 456.9, y: 134 }, { x: 188, y: 134 }, { x: 188, y: 382 }, { x: 10, y: 382 }, { x: 10, y: 462 }] },
        { a: 'pres.PRS',    b: 'placa.PRS',   cor: 'preto',    txt: 'PRS (Preto): Pressostato Emicol (PRS) → CN2 PRS',
          pontos: [{ x: 204, y: 482 }, { x: 204, y: 122 }, { x: 477.1, y: 122 }] },
        { a: 'placa.CLD',   b: 'val.CLD',     cor: 'branco',   txt: 'CLD (Branco): CN2 CLD → Válvula Sabão (CLD)',
          pontos: [{ x: 386.3, y: 56 }] },
        { a: 'placa.SFT',   b: 'val.SFT',     cor: 'laranja',  txt: 'SFT (Laranja): CN2 SFT → Válvula Amaciante (SFT)',
          pontos: [{ x: 396.4, y: 10 }, { x: 1106, y: 10 }, { x: 1106, y: 56 }] },
        { a: 'placa.PMP',   b: 'bom.PMP',     cor: 'lilas',    txt: 'PMP (Lilás): CN2 PMP → Bomba Emicol (PMP)',
          pontos: [{ x: 376.2, y: 94 }, { x: 912, y: 94 }, { x: 912, y: 210 }] },
        { a: 'placa.BRK',   b: 'atu.BRK',     cor: 'rosa',     txt: 'BRK (Rosa): CN1 BRK → Atuador LAC13 (BRK)',
          pontos: [{ x: 322.8, y: 78 }, { x: 900, y: 78 }, { x: 900, y: 322 }] },
        { a: 'atu.IN1',     b: 'placa.IN1',   cor: 'azul',     txt: 'IN1 (Azul): Retorno Atuador (IN1) → CN2 IN1',
          pontos: [{ x: 888, y: 356 }, { x: 888, y: 158 }, { x: 426.7, y: 158 }] },
        { a: 'placa.ECO',   b: 'trava.ECO',   cor: 'lilas',    txt: 'ECO (Lilás): CN2 ECO → Trava DA072 Conector 2 (PTC)',
          pontos: [{ x: 406.5, y: 112 }, { x: 182, y: 112 }, { x: 182, y: 204 }, { x: 60, y: 204 }, { x: 60, y: 298 }] },
        { a: 'trava.IN0',   b: 'placa.IN0',   cor: 'amarelo',  txt: 'IN0 (Amarelo): Trava DA072 Conector 4 → CN2 IN0',
          pontos: [{ x: 79, y: 364 }, { x: 212, y: 364 }, { x: 212, y: 152 }, { x: 416.6, y: 152 }] },
        { a: 'placa.CCW',   b: 'ml.CCW',      cor: 'vermelho', txt: 'CCW (Vermelho): CN1 CCW → Motor WEG CCW',
          pontos: [{ x: 293.3, y: 28 }, { x: 874, y: 28 }, { x: 874, y: 522 }] },
        { a: 'placa.CW',    b: 'ml.CW',       cor: 'amarelo',  txt: 'CW (Amarelo): CN1 CW → Motor WEG CW',
          pontos: [{ x: 308.1, y: 42 }, { x: 862, y: 42 }, { x: 862, y: 574 }] },
        { a: 'ml.CCW',      b: 'cap.CAP_A',   cor: 'vermelho', txt: 'Capacitor 12 µF (Vermelho): Motor CCW → CAP_A',
          pontos: [{ x: 874, y: 522 }, { x: 874, y: 586 }, { x: 286.4, y: 586 }] },
        { a: 'ml.CW',       b: 'cap.CAP_B',   cor: 'amarelo',  txt: 'Capacitor 12 µF (Amarelo): Motor CW → CAP_B',
          pontos: [{ x: 862, y: 574 }, { x: 317.6, y: 574 }] },
        { a: 'trava.LID_2', b: 'val.COM_SFT', cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Válvula Amaciante (N)',
          pontos: [{ x: 196, y: 328 }, { x: 196, y: 598 }, { x: 1126, y: 598 }, { x: 1126, y: 88 }] },
        { a: 'val.COM_CLD', b: 'val.COM_SFT', cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Válvula Sabão (N)',
          pontos: [{ x: 932, y: 88 }, { x: 932, y: 140 }, { x: 1126, y: 140 }, { x: 1126, y: 88 }] },
        { a: 'bom.COM',     b: 'val.COM_SFT', cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Bomba Emicol (COM)',
          pontos: [{ x: 1126, y: 210 }, { x: 1126, y: 88 }] },
        { a: 'atu.COM',     b: 'bom.COM',     cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Atuador LAC13 (COM)',
          pontos: [{ x: 1126, y: 322 }, { x: 1126, y: 210 }] },
        { a: 'ml.COM',      b: 'atu.COM',     cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Motor WEG (COM/Térmico — pino central)',
          pontos: [{ x: 912, y: 548 }, { x: 912, y: 598 }, { x: 1126, y: 598 }, { x: 1126, y: 322 }] },
        { a: 'trava.COM',   b: 'trava.LID_2', cor: 'cinza',    txt: 'Comum pós-Tampa (Cinza) → Trava DA072 Conector 3 (COM)',
          pontos: [{ x: 69, y: 328 }] },
        { a: 'fonte.T',     b: 'ml.GND',      cor: 'terra',    txt: 'Terra (Verde-Amarelo): Rede T → Carcaça do Motor WEG (GND)',
          pontos: [{ x: 162, y: 144 }, { x: 162, y: 608 }, { x: 1142, y: 608 }, { x: 1142, y: 556 }] },
        // Chicote 6 vias CN3 (Placa de Potência CP 3631575 → Placa Interface LAC13) — 6 fios brancos como no flat cable original
        { a: 'placa.CN3_5V',    b: 'iface.+5V',   cor: 'branco', txt: 'CN3 (+5V • Branco): Alimentação lógica +5V DC para Interface',
          pontos: [{ x: 400.7, y: 468 }, { x: 613.3, y: 468 }] },
        { a: 'placa.CN3_COM',   b: 'iface.COM',   cor: 'branco', txt: 'CN3 (COM • Branco): Referência GND entre Potência e Interface',
          pontos: [{ x: 409.3, y: 458 }, { x: 619.0, y: 458 }] },
        { a: 'placa.CN3_DATA',  b: 'iface.DATA',  cor: 'branco', txt: 'CN3 (DATA • Branco): Dados seriais dos 9 LEDs SMD',
          pontos: [{ x: 418.0, y: 448 }, { x: 624.6, y: 448 }] },
        { a: 'placa.CN3_CLK',   b: 'iface.CLK',   cor: 'branco', txt: 'CN3 (CLK • Branco): Clock serial (SHCP)',
          pontos: [{ x: 426.7, y: 438 }, { x: 630.3, y: 438 }] },
        { a: 'placa.CN3_SW',    b: 'iface.SW',    cor: 'branco', txt: 'CN3 (SW • Branco): Leitura das 5 microchaves táteis',
          pontos: [{ x: 435.3, y: 428 }, { x: 635.9, y: 428 }] },
        { a: 'placa.CN3_LATCH', b: 'iface.LATCH', cor: 'branco', txt: 'CN3 (LATCH • Branco): Trava de registro dos LEDs (STCP)',
          pontos: [{ x: 444.0, y: 418 }, { x: 641.6, y: 418 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR: a Placa CP 3631575 dá o BIP sonoro e a Interface acende TODOS os LEDs e apaga (Standby)!',
               '2) Clique no botão LIGADA na Placa Interface: a Válvula Dupla abre e começa a entrar água na hora!',
               '3) Acompanhe o ciclo automático: Encher (Pressostato enche) → Agitar (Motor WEG) → Drenar → Centrifugar!',
               '4) Use 🎯 Guiado no topo para o tour passo a passo com Holofote em cada etapa!'],
      dica: 'Funcionamento real LAC13: Energizar → BIP + autoteste de todos os LEDs → Standby → Apertar LIGADA → Válvula abre e inicia o ciclo!',
      guiaPassos: [
        { id: 'ac_rede', titulo: '1. Alimentação 220 V (CN1 Pinos 9 e 7)',
          oQueAcontece: 'Os 220 V chegam pelo conector CN1: Fase (Azul) no pino 9 (AC2) e Neutro (Marrom) no pino 7 (AC1), alimentando a fonte interna da placa.',
          oQueObservar: 'Observe o fio Azul no pino 9 e o Marrom no pino 7 do conector CN1.',
          comps: ['fonte', 'placa'], alvo: 'placa', posCard: 'dir',
          fios: [['fonte.F', 'placa.AC2'], ['fonte.N', 'placa.AC1']],
          tracoSeq: [
            { a: 'fonte.F', b: 'placa.AC2', atraso: 5.0, dur: 3.0 },
            { a: 'fonte.N', b: 'placa.AC1', atraso: 8.2, dur: 3.0 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p1.mp3',
          acao: 'rede_ac' },
        { id: 'boot_cn3', titulo: '2. Autoteste CN3 + BIP Inicial',
          oQueAcontece: 'A placa envia +5 V DC e sinais digitais pelo chicote branco de 6 vias (CN3) até a Interface, libera o BIP sonoro e acende e apaga os 9 LEDs (modo de espera).',
          oQueObservar: 'Veja o chicote branco de 6 vias (CN3) correndo até a Interface e os 9 LEDs piscando.',
          comps: ['placa', 'iface'], alvo: 'iface', posCard: 'esq',
          fios: [['placa.CN3_5V', 'iface.+5V'], ['placa.CN3_COM', 'iface.COM'], ['placa.CN3_DATA', 'iface.DATA'], ['placa.CN3_CLK', 'iface.CLK'], ['placa.CN3_SW', 'iface.SW'], ['placa.CN3_LATCH', 'iface.LATCH']],
          tracoSeq: [
            { a: 'placa.CN3_5V',    b: 'iface.+5V',   atraso: 2.5, dur: 2.4 },
            { a: 'placa.CN3_COM',   b: 'iface.COM',   atraso: 3.0, dur: 2.4 },
            { a: 'placa.CN3_DATA',  b: 'iface.DATA',  atraso: 3.6, dur: 2.4 },
            { a: 'placa.CN3_CLK',   b: 'iface.CLK',   atraso: 4.1, dur: 2.4 },
            { a: 'placa.CN3_SW',    b: 'iface.SW',    atraso: 4.6, dur: 2.4 },
            { a: 'placa.CN3_LATCH', b: 'iface.LATCH', atraso: 5.1, dur: 2.4 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p2.mp3',
          acao: 'boot_cn3' },
        { id: 'chave_lid', titulo: '3. Chave da Tampa (CN2 Pino 5) e Comum Cinza',
          oQueAcontece: 'Uma derivação do fio Marrom (CN1 pino 7) entra na Trava DA072. Com a tampa fechada, sai Cinza para CN2 pino 5 (LID) e alimenta o comum de todas as cargas.',
          oQueObservar: 'Veja o fio Marrom chegando na Trava e saindo Cinza até CN2 pino 5.',
          comps: ['fonte', 'trava', 'placa'], alvo: 'trava', posCard: 'dir',
          fios: [['fonte.N', 'trava.LID_1'], ['trava.LID_2', 'placa.LID'], ['trava.COM', 'trava.LID_2']],
          tracoSeq: [
            { a: 'fonte.N',     b: 'trava.LID_1', atraso: 1.5, dur: 3.0 },
            { a: 'trava.LID_2', b: 'placa.LID',   atraso: 6.5, dur: 3.5 },
            { a: 'trava.LID_2', b: 'trava.COM',   atraso: 9.8, dur: 2.2 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p3.mp3',
          acao: 'chave_lid' },
        { id: 'encher_val', titulo: '4. Lavagem → Válvula Sabão (CN2 Pino 10)',
          oQueAcontece: 'Ao ligar na Interface, a placa aciona APENAS CN2 pino 10 (fio Branco) para a via do sabão da Válvula Dupla. O fio Laranja (CN2 pino 9, amaciante) só entra no enxágue.',
          oQueObservar: 'Veja apenas o fio Branco (CN2 pino 10) abrindo a via do sabão na Válvula Dupla!',
          comps: ['iface', 'placa', 'val'], alvo: 'val', posCard: 'esq',
          fios: [['placa.CLD', 'val.CLD'], ['val.COM_CLD', 'val.COM_SFT'], ['trava.LID_2', 'val.COM_SFT']],
          tracoSeq: [
            { a: 'placa.CLD', b: 'val.CLD', atraso: 6.5, dur: 3.8 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p4.mp3',
          acao: 'encher' },
        { id: 'nivel_pres', titulo: '5. Pressostato (CN2 Pinos 3 e 1)',
          oQueAcontece: 'Com a água subindo, o Pressostato Emicol fecha continuidade entre CN2 pino 3 (Azul) e CN2 pino 1 (Preto), enviando o sinal de nível cheio para a placa.',
          oQueObservar: 'Veja o sinal percorrendo o fio Azul (CN2 pino 3) e retornando pelo Preto (CN2 pino 1).',
          comps: ['pres', 'placa'], alvo: 'pres', posCard: 'dir',
          fios: [['placa.TMR', 'pres.TMR'], ['pres.PRS', 'placa.PRS']],
          tracoSeq: [
            { a: 'placa.TMR', b: 'pres.TMR',  atraso: 4.5, dur: 3.0 },
            { a: 'pres.PRS',  b: 'placa.PRS', atraso: 7.8, dur: 3.5 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p5.mp3',
          acao: 'pressostato' },
        { id: 'agitar_mot', titulo: '6. Agitação: Motor WEG (CN1 Pinos 5 e 3)',
          oQueAcontece: 'Com CN2 pino 1 confirmado, a placa alterna CN1 pino 5 (Vermelho • anti-horário) e CN1 pino 3 (Amarelo • horário) no Motor WEG com o Capacitor (~295 V AC nos bornes).',
          oQueObservar: 'Observe Vermelho (CN1 pino 5) e Amarelo (CN1 pino 3) no Motor WEG e no Capacitor!',
          comps: ['placa', 'ml', 'cap'], alvo: 'ml', posCard: 'esq',
          fios: [['placa.CCW', 'ml.CCW'], ['placa.CW', 'ml.CW'], ['ml.CCW', 'cap.CAP_A'], ['ml.CW', 'cap.CAP_B'], ['ml.COM', 'atu.COM'], ['fonte.T', 'ml.GND']],
          tracoSeq: [
            { a: 'placa.CCW', b: 'ml.CCW',    atraso: 6.5, dur: 3.5 },
            { a: 'ml.CCW',    b: 'cap.CAP_A', atraso: 9.5, dur: 2.5 },
            { a: 'placa.CW',  b: 'ml.CW',     atraso: 11.5, dur: 3.5 },
            { a: 'ml.CW',     b: 'cap.CAP_B', atraso: 14.5, dur: 2.5 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p6.mp3',
          acao: 'agitar' },
        { id: 'drenar_atu', titulo: '7. Bomba (CN2 Pino 11) + Atuador (CN1 Pino 1 → CN2 Pino 6)',
          oQueAcontece: 'Primeiro a placa libera a Eletrobomba em CN2 pino 11 (Lilás). Em seguida, pulsa CN1 pino 1 (Rosa) para o Atuador procurar a posição de centrifugar e fechar o retorno Azul em CN2 pino 6.',
          oQueObservar: 'Veja Lilás (CN2 pino 11) na Bomba, Rosa (CN1 pino 1) no Atuador e retorno Azul em CN2 pino 6!',
          comps: ['placa', 'bom', 'atu'], alvo: 'atu', posCard: 'esq',
          fios: [['placa.PMP', 'bom.PMP'], ['placa.BRK', 'atu.BRK'], ['atu.IN1', 'placa.IN1'], ['bom.COM', 'val.COM_SFT'], ['atu.COM', 'bom.COM']],
          tracoSeq: [
            { a: 'placa.PMP', b: 'bom.PMP',   atraso: 2.2, dur: 3.2 },
            { a: 'placa.BRK', b: 'atu.BRK',   atraso: 7.5, dur: 3.4 },
            { a: 'atu.IN1',   b: 'placa.IN1', atraso: 13.5, dur: 3.6 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p7.mp3',
          acao: 'drenar_atuador' },
        { id: 'trava_in0', titulo: '8. Trava da Tampa (CN2 Pino 8 → Pino 7)',
          oQueAcontece: 'Com a bomba drenando e o atuador acoplado, a placa energiza a pastilha térmica da Trava em CN2 pino 8 (Lilás) e confirma o travamento pelo fio Amarelo em CN2 pino 7.',
          oQueObservar: 'Veja o fio Lilás (CN2 pino 8) travando a tampa e o retorno Amarelo voltando a CN2 pino 7!',
          comps: ['placa', 'trava'], alvo: 'trava', posCard: 'dir',
          fios: [['placa.ECO', 'trava.ECO'], ['trava.IN0', 'placa.IN0'], ['trava.COM', 'trava.LID_2']],
          tracoSeq: [
            { a: 'placa.ECO', b: 'trava.ECO', atraso: 3.5, dur: 3.5 },
            { a: 'trava.IN0', b: 'placa.IN0', atraso: 10.5, dur: 3.8 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p8.mp3',
          acao: 'trava_in0' },
        { id: 'centrif_total', titulo: '9. Centrifugação (CN1 Pino 3 + Sistema Completo)',
          oQueAcontece: 'Com o atuador (CN2 pino 6) e a trava (CN2 pino 7) confirmados, a placa aciona CN1 pino 3 (Amarelo) e o Motor WEG acelera em ↻ CW 1620 RPM junto com a Bomba.',
          oQueObservar: 'Sistema completo ativo: CN1 pino 3 (Amarelo) acelerando o Motor WEG em 1620 RPM!',
          todosAtivos: true, alvo: 'ml', posCard: 'esq',
          tracoSeq: [
            { a: 'placa.CW', b: 'ml.CW', atraso: 5.0, dur: 3.5 }
          ],
          audio: 'audios_voz/guia_lac13_v2_p9.mp3',
          acao: 'centrifugar' }
      ] },

    { id: 'lav_interface_lac13', icone: '🟩', titulo: 'Interface LAC13 + Potência CP 3631575',
      resumo: 'Ligação completa do chicote 6 vias CN3 (+5V, COM, DATA, CLK, SW, LATCH) entre a Placa de Potência CP 3631575 e a Interface 64503043.',
      rede: '220', mostrarCorrente: false,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 16, y: 120 },
        { id: 'placa', tipo: 'placa_cp3631575', x: 185, y: 80, props: { jp1: false, jp3: false } },
        { id: 'iface', tipo: 'placa_interface_lac13', x: 525, y: 210, props: {} }
      ],
      fios: [
        { a: 'fonte.F',       b: 'placa.AC2',       cor: 'azul',     txt: 'AC2 (Azul): Rede F → CN1 AC2',
          pontos: [{ x: 216.7, y: 160 }] },
        { a: 'fonte.N',       b: 'placa.AC1',       cor: 'marrom',   txt: 'AC1 (Marrom): Rede N → CN1 AC1',
          pontos: [{ x: 231.5, y: 205 }] },
        { a: 'placa.CN3_5V',    b: 'iface.+5V',     cor: 'branco', txt: 'CN3 Pino 1 (+5V • Branco): Alimentação lógica +5V DC',
          pontos: [{ x: 353.7, y: 382 }, { x: 548.3, y: 382 }] },
        { a: 'placa.CN3_COM',   b: 'iface.COM',     cor: 'branco', txt: 'CN3 Pino 2 (COM • Branco): Referência comum / GND',
          pontos: [{ x: 362.3, y: 394 }, { x: 554.0, y: 394 }] },
        { a: 'placa.CN3_DATA',  b: 'iface.DATA',    cor: 'branco', txt: 'CN3 Pino 3 (DATA • Branco): Dados seriais dos 9 LEDs',
          pontos: [{ x: 371.0, y: 406 }, { x: 559.6, y: 406 }] },
        { a: 'placa.CN3_CLK',   b: 'iface.CLK',     cor: 'branco', txt: 'CN3 Pino 4 (CLK • Branco): Clock serial (SHCP)',
          pontos: [{ x: 379.7, y: 418 }, { x: 565.3, y: 418 }] },
        { a: 'placa.CN3_SW',    b: 'iface.SW',      cor: 'branco', txt: 'CN3 Pino 5 (SW • Branco): Leitura das 5 microchaves táteis',
          pontos: [{ x: 388.3, y: 430 }, { x: 570.9, y: 430 }] },
        { a: 'placa.CN3_LATCH', b: 'iface.LATCH',   cor: 'branco', txt: 'CN3 Pino 6 (LATCH • Branco): Trava de registro (STCP)',
          pontos: [{ x: 397.0, y: 442 }, { x: 576.6, y: 442 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR para alimentar AC1/AC2 da Placa de Potência CP 3631575.',
               '2) Os LEDs SMD da Placa Interface LAC13 acendem via CN3 (+5V e barramento serial)!',
               '3) Clique nos botões táteis (Ligada, Avançar Etapas, Turbo Agitação, Turbo Secagem, Reutiliz. de Água).',
               '4) Clique em 🟨 Ver Verso abaixo da interface para inspecionar a etiqueta 64503043 e a pinagem CN1!'],
      dica: 'Se qualquer fio de +5V ou COM do chicote CN3 abrir, todos os LEDs da interface apagam imediatamente!' },

    { id: 'lav_cwh11_cp3611548', icone: '🟣', titulo: 'Consul CWH11BB / CWB08 (CP 3611548)',
      resumo: 'Placa sem interface com Interruptor da Tampa em CN6(1), Pressostato 3 contatos (C/NF/NA), Válvula Simples (1 via), Bomba Emicol, Atuador e Motor WEG (Manual CP 3611548).',
      rede: '220', mostrarCorrente: true, vbW: 1160, ampliarAuto: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 30, y: 40 },
        { id: 'tampa', tipo: 'microswitch_tampa_cwh11', x: 105, y: 235 },
        { id: 'placa', tipo: 'placa_cwh11', x: 375, y: 65 },
        { id: 'pres',  tipo: 'pressostato_cwh12', x: 40, y: 365, props: { nivelSel: 2 } },
        { id: 'cap',   tipo: 'capacitor_12uf_lac13', x: 345, y: 465, props: { uF: 12 } },
        { id: 'val',   tipo: 'valvula_simples_cwh11', x: 855, y: 20, props: { vnom: 220 } },
        { id: 'bom',   tipo: 'bomba_emicol_lac13', x: 840, y: 160, props: { vnom: 220 } },
        { id: 'atu',   tipo: 'atuador_consul', x: 825, y: 312, props: { vnom: 220 } },
        { id: 'ml',    tipo: 'motor_weg_lac13', x: 825, y: 420, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',     b: 'placa.CN7_2', cor: 'marrom',  txt: 'Rede Fase → CN7(2) AC2 (Marrom • linha chaveada pelos TRIACs)',
          pontos: [{ x: 268, y: 80 }, { x: 268, y: 354 }, { x: 550.0, y: 354 }] },
        { a: 'fonte.N',     b: 'placa.CN6_2', cor: 'azul',    txt: 'Rede Neutro → CN6(2) AC1/Comum (Azul • comum cargas, tampa e pressostato)',
          pontos: [{ x: 282, y: 125 }, { x: 282, y: 368 }, { x: 508.5, y: 368 }] },
        { a: 'placa.CN6_2', b: 'tampa.a',     cor: 'azul',    txt: 'AC2 Azul CN6(2) → Interruptor Tampa V52 (Terminal A)',
          pontos: [{ x: 508.5, y: 368 }, { x: 88, y: 368 }, { x: 88, y: 296.1 }] },
        { a: 'tampa.b',     b: 'placa.CN6_1', cor: 'lilas',   txt: 'Interruptor Tampa V52 (Terminal B • Violeta) → CN6(1) Retorno Tampa',
          pontos: [{ x: 150.6, y: 340 }, { x: 494.5, y: 340 }] },
        { a: 'tampa.b',     b: 'pres.C',      cor: 'lilas',   txt: 'Saída da Tampa V52 (Violeta) → Pressostato Comum (C)',
          pontos: [{ x: 150.6, y: 340 }, { x: 81.3, y: 340 }] },
        { a: 'pres.NF',     b: 'val.COM',     cor: 'azul',    txt: 'Pressostato Vazio (NF • Azul) → Válvula Simples (N/COM)',
          pontos: [{ x: 98.8, y: 545 }, { x: 295, y: 545 }, { x: 295, y: 326 }, { x: 710, y: 326 }, { x: 710, y: 94 }] },
        { a: 'pres.NA',     b: 'placa.CN6_3', cor: 'fase2',   txt: 'Pressostato Cheio (NA • Preto) → CN6(3) PRS Leitura pressostato',
          pontos: [{ x: 128.2, y: 558 }, { x: 312, y: 558 }, { x: 312, y: 382 }, { x: 522.5, y: 382 }] },
        { a: 'placa.CN7_1', b: 'val.V1',      cor: 'retorno', txt: 'CN7(1) V1 (Amarelo) → Válvula Simples (L/V1)',
          pontos: [{ x: 539.0, y: 312 }, { x: 690, y: 312 }, { x: 690, y: 62 }] },
        { a: 'placa.CN5_3', b: 'bom.PMP',     cor: 'marrom',  txt: 'CN5(3) BOM (Marrom) → Bomba Emicol (PMP)',
          pontos: [{ x: 460.0, y: 398 }, { x: 745, y: 398 }, { x: 745, y: 220 }] },
        { a: 'bom.PMP',     b: 'atu.a',       cor: 'marrom',  txt: 'Paralelo BOM (Marrom): Bomba Emicol (PMP) → Atuador Consul (A)',
          pontos: [{ x: 745, y: 220 }, { x: 745, y: 406 }, { x: 957.3, y: 406 }] },
        { a: 'placa.CN5_4', b: 'bom.COM',     cor: 'azul',    txt: 'CN5(4) AC2 Comum cargas (Azul) → Bomba Emicol (COM)',
          pontos: [{ x: 474.5, y: 388 }, { x: 665, y: 388 }, { x: 665, y: 150 }, { x: 1030, y: 150 }, { x: 1030, y: 220 }] },
        { a: 'bom.COM',     b: 'atu.b',       cor: 'azul',    txt: 'Comum AC2 (Azul): Bomba Emicol (COM) → Atuador Consul (B)',
          pontos: [{ x: 1030, y: 220 }, { x: 1030, y: 406 }, { x: 975.9, y: 406 }] },
        { a: 'atu.b',       b: 'ml.COM',      cor: 'azul',    txt: 'Comum AC2 (Azul): Atuador Consul (B) → Motor WEG (COM central)',
          pontos: [{ x: 975.9, y: 406 }, { x: 1030, y: 406 }, { x: 1030, y: 602 }, { x: 750, y: 602 }, { x: 750, y: 554 }] },
        { a: 'placa.CN5_1', b: 'ml.CW',       cor: 'fase',    txt: 'CN5(1) MTH Horário (Vermelho) → Motor WEG (CW)',
          pontos: [{ x: 431.0, y: 420 }, { x: 785, y: 420 }, { x: 785, y: 580 }] },
        { a: 'placa.CN5_2', b: 'ml.CCW',      cor: 'retorno', txt: 'CN5(2) MAH Anti-horário (Amarelo) → Motor WEG (CCW)',
          pontos: [{ x: 445.5, y: 434 }, { x: 770, y: 434 }, { x: 770, y: 528 }] },
        { a: 'ml.CW',       b: 'cap.CAP_B',   cor: 'fase',    txt: 'Capacitor 12 µF (Vermelho): Motor WEG (CW) → Capacitor (CAP_B)',
          pontos: [{ x: 785, y: 580 }, { x: 785, y: 420 }, { x: 414.6, y: 420 }] },
        { a: 'ml.CCW',      b: 'cap.CAP_A',   cor: 'retorno', txt: 'Capacitor 12 µF (Amarelo): Motor WEG (CCW) → Capacitor (CAP_A)',
          pontos: [{ x: 770, y: 528 }, { x: 770, y: 434 }, { x: 383.4, y: 434 }] },
        { a: 'fonte.T',     b: 'ml.GND',      cor: 'terra',   txt: 'Aterramento PE (Verde): Rede T → Carcaça Motor WEG (GND)',
          pontos: [{ x: 244, y: 170 }, { x: 244, y: 214 }, { x: 18, y: 214 }, { x: 18, y: 612 }, { x: 1055, y: 612 }, { x: 1055, y: 562 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR: na CWH11BB / CWB08AB (CP 3611548), o LED verde "LIGADO" acende e apaga!',
               '2) Aperte ⚡ Ligar/Desl. (ou OK na placa): com a Tampa FECHADA (CN6-1 fechado com AC1), a Válvula abre via CN7(1) e Pressostato C↔NF!',
               '3) Clique no Interruptor da Tampa (abrir tampa): CN6(1) abre de AC1 e a placa pausa imediatamente com ⚠ TAMPA ABERTA!',
               '4) Use 🎯 Guiado no topo para o tour passo a passo com Holofote em cada etapa!'],
      dica: 'Na Consul CWH11BB / CWB08AB (CP 3611548), não há interface separada e o pino CN6(1) recebe o retorno do Interruptor da Tampa fechado com AC2 (Azul)!',
      guiaPassos: [
        { id: 'c11_p1', titulo: '1. Plugue na Tomada (Rede 220 V + LED)',
          oQueAcontece: 'Os pinos 2 de CN7 (Marrom) e 2 de CN6 (Azul) recebem 220 V. A placa acende o LED verde e apaga em modo de espera.',
          oQueObservar: 'Acompanhe os fios Marrom e Azul saindo da Rede até CN7(2) e CN6(2) enquanto o LED verde pisca.',
          comps: ['fonte', 'placa'], alvo: 'placa', posCard: 'dir',
          fios: [['fonte.F', 'placa.CN7_2'], ['fonte.N', 'placa.CN6_2']],
          tracoSeq: [
            { a: 'fonte.F', b: 'placa.CN7_2', atraso: 2.2, dur: 2.8 },
            { a: 'fonte.N', b: 'placa.CN6_2', atraso: 4.8, dur: 2.8 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p1.mp3',
          acao: 'c11_rede' },
        { id: 'c11_p2', titulo: '2. Tampa, Pressostato NF e Comum Azul',
          oQueAcontece: 'O Azul de CN6(2) passa pelo Interruptor da Tampa (Violeta → CN6-1 e Pressostato C), segue pelo contato NF (Azul) até a Válvula, e CN5(4) alimenta o comum azul das demais cargas.',
          oQueObservar: 'Veja o caminho completo da alimentação em repouso antes de o usuário acionar o ciclo!',
          comps: ['tampa', 'placa', 'pres', 'val', 'bom', 'atu', 'ml'], alvo: 'tampa', posCard: 'dir',
          fios: [
            ['placa.CN6_2', 'tampa.a'], ['tampa.b', 'placa.CN6_1'], ['tampa.b', 'pres.C'],
            ['pres.NF', 'val.COM'], ['placa.CN5_4', 'bom.COM'], ['bom.COM', 'atu.b'], ['atu.b', 'ml.COM']
          ],
          tracoSeq: [
            { a: 'placa.CN6_2', b: 'tampa.a',     atraso: 1.4, dur: 3.0 },
            { a: 'tampa.b',     b: 'placa.CN6_1', atraso: 7.5, dur: 3.2 },
            { a: 'tampa.b',     b: 'pres.C',      atraso: 10.5, dur: 3.0 },
            { a: 'pres.NF',     b: 'val.COM',     atraso: 16.0, dur: 4.5 },
            { a: 'placa.CN5_4', b: 'bom.COM',     atraso: 23.5, dur: 3.5 },
            { a: 'bom.COM',     b: 'atu.b',       atraso: 26.5, dur: 2.2 },
            { a: 'atu.b',       b: 'ml.COM',      atraso: 28.2, dur: 2.8 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p2.mp3',
          acao: 'chave_lid' },
        { id: 'c11_p3', titulo: '3. Início do Ciclo → Válvula de Água',
          oQueAcontece: 'Ao escolher a programação, o LED acende e a placa libera o triac de CN7(1), enviando tensão pelo fio Amarelo até a Válvula Simples.',
          oQueObservar: 'Veja o fio Amarelo saindo de CN7(1) até a Válvula e a água azul começando a entrar!',
          comps: ['placa', 'pres', 'val'], alvo: 'val', posCard: 'esq',
          fios: [['tampa.b', 'pres.C'], ['pres.NF', 'val.COM'], ['placa.CN7_1', 'val.V1']],
          tracoSeq: [
            { a: 'placa.CN7_1', b: 'val.V1', atraso: 6.2, dur: 4.2 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p3.mp3',
          acao: 'encher' },
        { id: 'c11_p4', titulo: '4. Nível Cheio (NA) → Agitação do Motor',
          oQueAcontece: 'O pressostato abre NF e fecha NA (Preto → CN6-3). A placa corta a válvula e alterna os triacs CN5(1) Vermelho e CN5(2) Amarelo no Motor WEG com o Capacitor 12 µF.',
          oQueObservar: 'Veja o sinal Preto chegando em CN6(3) e depois Vermelho/Amarelo indo ao Motor WEG e Capacitor!',
          comps: ['pres', 'placa', 'ml', 'cap'], alvo: 'ml', posCard: 'esq',
          fios: [
            ['pres.NA', 'placa.CN6_3'], ['placa.CN5_1', 'ml.CW'], ['placa.CN5_2', 'ml.CCW'],
            ['ml.CW', 'cap.CAP_B'], ['ml.CCW', 'cap.CAP_A'], ['atu.b', 'ml.COM']
          ],
          tracoSeq: [
            { a: 'pres.NA',     b: 'placa.CN6_3', atraso: 5.5, dur: 4.5 },
            { a: 'placa.CN5_1', b: 'ml.CW',       atraso: 16.5, dur: 3.5 },
            { a: 'ml.CW',       b: 'cap.CAP_B',   atraso: 19.5, dur: 2.8 },
            { a: 'placa.CN5_2', b: 'ml.CCW',      atraso: 21.8, dur: 3.2 },
            { a: 'ml.CCW',      b: 'cap.CAP_A',   atraso: 24.5, dur: 2.8 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p4.mp3',
          acao: 'agitar' },
        { id: 'c11_p5', titulo: '5. Drenagem + Atuador Consul em Paralelo',
          oQueAcontece: 'A placa corta o motor e aciona CN5(3) (Marrom): Eletrobomba Emicol drena a água e Atuador Consul recolhe o braço liberando o freio.',
          oQueObservar: 'Veja o fio Marrom saindo de CN5(3) até a Bomba Emicol e o Atuador retraindo o braço branco!',
          comps: ['placa', 'bom', 'atu'], alvo: 'atu', posCard: 'esq',
          fios: [['placa.CN5_3', 'bom.PMP'], ['bom.PMP', 'atu.a'], ['placa.CN5_4', 'bom.COM'], ['bom.COM', 'atu.b']],
          tracoSeq: [
            { a: 'placa.CN5_3', b: 'bom.PMP', atraso: 6.5, dur: 3.8 },
            { a: 'bom.PMP',     b: 'atu.a',   atraso: 10.0, dur: 2.8 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p5.mp3',
          acao: 'drenar_atuador' },
        { id: 'c11_p6', titulo: '6. Centrifugação e Encerramento',
          oQueAcontece: 'A placa aciona apenas CN5(1) (Vermelho) junto com a Bomba e o Atuador retraído, acelerando o Motor WEG em alta rotação até o fim do ciclo.',
          oQueObservar: 'Veja o fio Vermelho de CN5(1) acionando o Motor WEG em 1620 RPM com todo o sistema integrado!',
          todosAtivos: true, alvo: 'ml', posCard: 'esq',
          tracoSeq: [
            { a: 'placa.CN5_1', b: 'ml.CW', atraso: 1.5, dur: 3.8 }
          ],
          audio: 'audios_voz/guia_cwh11_v2_p6.mp3',
          acao: 'centrifugar' }
      ] },

    { id: 'lav_defeitos', icone: '🐞', titulo: 'Oficina: Caça aos Defeitos na Lavadora',
      resumo: 'Circuito 220 V pronto para apertar 🐞 Defeito e diagnosticar falhas reais usando o Multímetro!',
      rede: '220', mostrarCorrente: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 20, y: 220 },
        { id: 'trava', tipo: 'trava_tampa', x: 195, y: 80 },
        { id: 'pres', tipo: 'pressostato', x: 365, y: 75 },
        { id: 'val', tipo: 'valvula', x: 585, y: 45, props: { vnom: 220 } },
        { id: 'bom', tipo: 'eletrobomba', x: 585, y: 220, props: { vnom: 220 } },
        { id: 'atu', tipo: 'atuador', x: 585, y: 390, props: { vnom: 220 } }
      ],
      fios: [
        { a: 'fonte.F',  b: 'trava.a',  cor: 'fase',    txt: 'Fase: Rede F → Trava da Tampa (A)',
          pontos: [{ x: 170, y: 260 }, { x: 170, y: 128 }] },
        { a: 'trava.b',  b: 'pres.11',  cor: 'fase',    txt: 'Fase: Trava (B) → Pressostato (11)' },
        { a: 'pres.12',  b: 'val.a',    cor: 'retorno', txt: 'Vazio: Pressostato (12) → Válvula (A)',
          pontos: [{ x: 530, y: 107 }, { x: 530, y: 100 }] },
        { a: 'pres.13',  b: 'bom.a',    cor: 'retorno', txt: 'Cheio: Pressostato (13) → Eletrobomba (A)',
          pontos: [{ x: 530, y: 159 }, { x: 530, y: 280 }] },
        { a: 'bom.a',    b: 'atu.a',    cor: 'retorno', txt: 'Paralelo: Eletrobomba (A) → Atuador (A)',
          pontos: [{ x: 530, y: 280 }, { x: 530, y: 445 }] },
        { a: 'val.b',    b: 'fonte.N',  cor: 'neutro',  txt: 'Neutro: Válvula (B) → Rede N',
          pontos: [{ x: 750, y: 100 }, { x: 750, y: 535 }, { x: 170, y: 535 }, { x: 170, y: 305 }] },
        { a: 'bom.b',    b: 'val.b',    cor: 'neutro',  txt: 'Neutro: Eletrobomba (B) → Neutro',
          pontos: [{ x: 750, y: 280 }, { x: 750, y: 100 }] },
        { a: 'atu.b',    b: 'bom.b',    cor: 'neutro',  txt: 'Neutro: Atuador (B) → Neutro',
          pontos: [{ x: 750, y: 445 }, { x: 750, y: 280 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e teste normal em 220 V (Válvula aberta; OK no Pressostato liga Bomba + Atuador).',
               '2) Aperte 🐞 Defeito no topo para injetar uma falha oculta!',
               '3) Use o Multímetro (VAC, Ω ou Cont.) para achar se queimou a bobina ou rompeu o fio.',
               '4) Clique em 🐞 Revelar Defeito para conferir a resposta com a turma!'],
      dica: 'Método de oficina: 1) Chega 220 V na peça? Se SIM e não liga → peça queimada! Se NÃO → falha na trava, pressostato ou chicote!' },

    { id: 'lav_giga_lac13', icone: '🎛️', titulo: 'Giga de Testes LAC13 Completa (CN1 5P + CN2 11P)',
      resumo: 'Giga de testes profissional 220 V da Electrolux LAC13: Botão Geral, 7 cargas, Botão+LED do Pressostato e 3 LEDs monitores (Porta LID, Trava IN0 e Atuador IN1) via CN1 (5P) e CN2 (11P)!',
      rede: '220', mostrarCorrente: true, vbW: 1540, ampliarAuto: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 12, y: 14 },

        // ---- SUB-COLUNA A: Botão Geral + Cargas CN2 + Pressostato ----
        // Linha 1 — Botão Geral LIGA GIGA + LED Piloto
        { id: 'sw_ger', tipo: 'gangorra',     x: 186, y: 14,  props: { rotulo: 'LIGA GIGA' } },
        { id: 'r_ger',  tipo: 'resistor',     x: 304, y: 36,  props: { valor: 47000 } },
        { id: 'd_ger',  tipo: 'diodo_1n4007', x: 386, y: 42,  props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_ger',  tipo: 'led_vermelho', x: 466, y: 18,  props: { vf: 2.0, Pmax: 0.2, rotulo: 'GIGA' } },

        // Linha 2 — Válvula Sabão (CLD • CN2)
        { id: 'sw_cld', tipo: 'gangorra',     x: 186, y: 112, props: { rotulo: 'SABÃO' } },
        { id: 'r_cld',  tipo: 'resistor',     x: 304, y: 134, props: { valor: 47000 } },
        { id: 'd_cld',  tipo: 'diodo_1n4007', x: 386, y: 140, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_cld',  tipo: 'led_vermelho', x: 466, y: 116, props: { vf: 2.0, Pmax: 0.2, rotulo: 'CLD' } },

        // Linha 3 — Válvula Amaciante (SFT • CN2)
        { id: 'sw_sft', tipo: 'gangorra',     x: 186, y: 210, props: { rotulo: 'AMACIANTE' } },
        { id: 'r_sft',  tipo: 'resistor',     x: 304, y: 232, props: { valor: 47000 } },
        { id: 'd_sft',  tipo: 'diodo_1n4007', x: 386, y: 238, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_sft',  tipo: 'led_vermelho', x: 466, y: 214, props: { vf: 2.0, Pmax: 0.2, rotulo: 'SFT' } },

        // Linha 4 — Eletrobomba Drenagem (PMP • CN2)
        { id: 'sw_pmp', tipo: 'gangorra',     x: 186, y: 308, props: { rotulo: 'BOMBA' } },
        { id: 'r_pmp',  tipo: 'resistor',     x: 304, y: 330, props: { valor: 47000 } },
        { id: 'd_pmp',  tipo: 'diodo_1n4007', x: 386, y: 336, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_pmp',  tipo: 'led_vermelho', x: 466, y: 312, props: { vf: 2.0, Pmax: 0.2, rotulo: 'PMP' } },

        // Linha 5 — Trava da Porta PTC (ECO • CN2)
        { id: 'sw_eco', tipo: 'gangorra',     x: 186, y: 406, props: { rotulo: 'TRAVA ECO' } },
        { id: 'r_eco',  tipo: 'resistor',     x: 304, y: 428, props: { valor: 47000 } },
        { id: 'd_eco',  tipo: 'diodo_1n4007', x: 386, y: 434, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_eco',  tipo: 'led_vermelho', x: 466, y: 410, props: { vf: 2.0, Pmax: 0.2, rotulo: 'ECO' } },

        // Linha 6 — Botão + LED Teste do Pressostato (TMR → PRS • CN2)
        { id: 'sw_prs', tipo: 'gangorra',     x: 186, y: 504, props: { rotulo: 'PRESSOST.' } },
        { id: 'r_prs',  tipo: 'resistor',     x: 304, y: 526, props: { valor: 47000 } },
        { id: 'd_prs',  tipo: 'diodo_1n4007', x: 386, y: 532, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_prs',  tipo: 'led_vermelho', x: 466, y: 508, props: { vf: 2.0, Pmax: 0.2, rotulo: 'NÍVEL PRS' } },

        // ---- SUB-COLUNA B: 3 Monitores de Retorno (LID, IN0, IN1) + 3 Cargas CN1 ----
        // Monitor 1 — Porta Fechada / Aberta (LID • CN2)
        { id: 'r_lid',  tipo: 'resistor',     x: 694, y: 36,  props: { valor: 47000 } },
        { id: 'd_lid',  tipo: 'diodo_1n4007', x: 776, y: 42,  props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_lid',  tipo: 'led_vermelho', x: 856, y: 18,  props: { vf: 2.0, Pmax: 0.2, rotulo: 'PORTA LID' } },

        // Monitor 2 — Retorno Trava Travada (IN0 • CN2)
        { id: 'r_in0',  tipo: 'resistor',     x: 694, y: 134, props: { valor: 47000 } },
        { id: 'd_in0',  tipo: 'diodo_1n4007', x: 776, y: 140, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_in0',  tipo: 'led_vermelho', x: 856, y: 116, props: { vf: 2.0, Pmax: 0.2, rotulo: 'TRAVA IN0' } },

        // Monitor 3 — Retorno Atuador Acoplado (IN1 • CN2)
        { id: 'r_in1',  tipo: 'resistor',     x: 694, y: 232, props: { valor: 47000 } },
        { id: 'd_in1',  tipo: 'diodo_1n4007', x: 776, y: 238, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_in1',  tipo: 'led_vermelho', x: 856, y: 214, props: { vf: 2.0, Pmax: 0.2, rotulo: 'ATUAD. IN1' } },

        // Canal CN1 — Atuador de Acoplamento (BRK • CN1)
        { id: 'sw_brk', tipo: 'gangorra',     x: 576, y: 308, props: { rotulo: 'ATUADOR' } },
        { id: 'r_brk',  tipo: 'resistor',     x: 694, y: 330, props: { valor: 47000 } },
        { id: 'd_brk',  tipo: 'diodo_1n4007', x: 776, y: 336, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_brk',  tipo: 'led_vermelho', x: 856, y: 312, props: { vf: 2.0, Pmax: 0.2, rotulo: 'BRK' } },

        // Canal CN1 — Motor Horário (CW • CN1)
        { id: 'sw_cw',  tipo: 'gangorra',     x: 576, y: 406, props: { rotulo: 'MOTOR CW' } },
        { id: 'r_cw',   tipo: 'resistor',     x: 694, y: 428, props: { valor: 47000 } },
        { id: 'd_cw',   tipo: 'diodo_1n4007', x: 776, y: 434, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_cw',   tipo: 'led_vermelho', x: 856, y: 410, props: { vf: 2.0, Pmax: 0.2, rotulo: 'CW' } },

        // Canal CN1 — Motor Anti-Horário (CCW • CN1)
        { id: 'sw_ccw', tipo: 'gangorra',     x: 576, y: 504, props: { rotulo: 'MOTOR CCW' } },
        { id: 'r_ccw',  tipo: 'resistor',     x: 694, y: 526, props: { valor: 47000 } },
        { id: 'd_ccw',  tipo: 'diodo_1n4007', x: 776, y: 532, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_ccw',  tipo: 'led_vermelho', x: 856, y: 508, props: { vf: 2.0, Pmax: 0.2, rotulo: 'CCW' } },

        // Conectores Macho (Giga) ↔ Fêmea (Chicote LAC13): CN2 (11 pinos) e CN1 (5 pinos)
        { id: 'cn2', tipo: 'conector_cn2_lac13', x: 954, y: 18 },
        { id: 'cn1', tipo: 'conector_cn1_lac13', x: 954, y: 392 },

        // ---- Lado Direito (Chicote Fêmea LAC13): Sensores, Capacitor e Cargas Reais ----
        { id: 'trava', tipo: 'trava_da072_lac13',        x: 1122, y: 104 },
        { id: 'pres',  tipo: 'pressostato_emicol_lac13', x: 1134, y: 274, props: { nivelSel: 2 } },
        { id: 'cap',   tipo: 'capacitor_12uf_lac13',     x: 1136, y: 454, props: { uF: 12 } },

        { id: 'val', tipo: 'valvula_dupla_lac13', x: 1350, y: 14,  props: { vnom: 220 } },
        { id: 'bom', tipo: 'bomba_emicol_lac13',  x: 1352, y: 150, props: { vnom: 220 } },
        { id: 'atu', tipo: 'atuador_lac13',       x: 1354, y: 282, props: { vnom: 220, modoPulso: true } },
        { id: 'ml',  tipo: 'motor_weg_lac13',     x: 1332, y: 414, props: { vnom: 220 } }
      ],
      fios: [
        // ---- Alimentação Geral da Giga: Rede F → Botão LIGA GIGA → Barramento AC2 da Giga ----
        { a: 'fonte.F',  b: 'sw_ger.a', cor: 'fase', txt: 'AC2 Fase → Botão Geral LIGA GIGA' },
        { a: 'sw_ger.b', b: 'r_ger.a',  cor: 'fase', txt: 'Saída LIGA GIGA → R 47 kΩ Piloto' },
        { a: 'r_ger.b',  b: 'd_ger.A',  cor: 'fase', txt: 'Piloto: R 47 kΩ → 1N4007' },
        { a: 'd_ger.K',  b: 'l_ger.A',  cor: 'fase', txt: 'Piloto: 1N4007 → LED GIGA (+)', pontos: [{ x: 460, y: 58 }, { x: 460, y: 78 }] },
        { a: 'l_ger.K',  b: 'fonte.N',  cor: 'neutro', txt: 'Neutro LEDs Coluna A → Rede N', pontos: [{ x: 522, y: 64 }, { x: 522, y: 8 }, { x: 162, y: 8 }, { x: 162, y: 99 }] },

        // Barramento AC2 pós-Geral para os 5 botões da Coluna A
        { a: 'sw_ger.b', b: 'sw_cld.a', cor: 'fase', txt: 'Barramento AC2 → Botão Sabão',
          pontos: [{ x: 292, y: 58 }, { x: 292, y: 102 }, { x: 174, y: 102 }, { x: 174, y: 156 }] },
        { a: 'sw_cld.a', b: 'sw_sft.a', cor: 'fase', txt: 'Barramento AC2 → Botão Amaciante', pontos: [{ x: 174, y: 156 }, { x: 174, y: 254 }] },
        { a: 'sw_sft.a', b: 'sw_pmp.a', cor: 'fase', txt: 'Barramento AC2 → Botão Bomba',     pontos: [{ x: 174, y: 254 }, { x: 174, y: 352 }] },
        { a: 'sw_pmp.a', b: 'sw_eco.a', cor: 'fase', txt: 'Barramento AC2 → Botão Trava ECO', pontos: [{ x: 174, y: 352 }, { x: 174, y: 450 }] },
        { a: 'sw_eco.a', b: 'sw_prs.a', cor: 'fase', txt: 'Barramento AC2 → Botão Pressost.', pontos: [{ x: 174, y: 450 }, { x: 174, y: 548 }] },

        // Barramento AC2 pós-Geral para os 3 Monitores (LID, IN0, IN1) e os 3 Botões CN1 da Coluna B
        { a: 'sw_ger.b', b: 'r_lid.a',  cor: 'fase', txt: 'Barramento AC2 → Monitor Porta (LID)',
          pontos: [{ x: 292, y: 58 }, { x: 292, y: 16 }, { x: 562, y: 16 }, { x: 562, y: 58 }] },
        { a: 'r_lid.a',  b: 'r_in0.a',  cor: 'fase', txt: 'Barramento AC2 → Monitor Trava (IN0)',  pontos: [{ x: 562, y: 58 }, { x: 562, y: 156 }] },
        { a: 'r_in0.a',  b: 'r_in1.a',  cor: 'fase', txt: 'Barramento AC2 → Monitor Atuador (IN1)',pontos: [{ x: 562, y: 156 }, { x: 562, y: 254 }] },
        { a: 'r_in1.a',  b: 'sw_brk.a', cor: 'fase', txt: 'Barramento AC2 → Botão Atuador BRK',    pontos: [{ x: 562, y: 254 }, { x: 562, y: 352 }] },
        { a: 'sw_brk.a', b: 'sw_cw.a',  cor: 'fase', txt: 'Barramento AC2 → Botão Motor CW',       pontos: [{ x: 562, y: 352 }, { x: 562, y: 450 }] },
        { a: 'sw_cw.a',  b: 'sw_ccw.a', cor: 'fase', txt: 'Barramento AC2 → Botão Motor CCW',      pontos: [{ x: 562, y: 450 }, { x: 562, y: 548 }] },

        // ---- Indicadores Coluna A (47 kΩ + 1N4007 + LED 5mm) ----
        { a: 'sw_cld.b', b: 'r_cld.a', cor: 'branco',  txt: 'Canal Sabão → R 47 kΩ' },
        { a: 'r_cld.b',  b: 'd_cld.A', cor: 'branco',  txt: 'Canal Sabão: R → 1N4007' },
        { a: 'd_cld.K',  b: 'l_cld.A', cor: 'branco',  txt: 'Canal Sabão: 1N4007 → LED', pontos: [{ x: 460, y: 156 }, { x: 460, y: 176 }] },
        { a: 'l_cld.K',  b: 'l_ger.K', cor: 'neutro',  txt: 'Neutro LED CLD', pontos: [{ x: 522, y: 162 }, { x: 522, y: 64 }] },

        { a: 'sw_sft.b', b: 'r_sft.a', cor: 'laranja', txt: 'Canal Amaciante → R 47 kΩ' },
        { a: 'r_sft.b',  b: 'd_sft.A', cor: 'laranja', txt: 'Canal Amaciante: R → 1N4007' },
        { a: 'd_sft.K',  b: 'l_sft.A', cor: 'laranja', txt: 'Canal Amaciante: 1N4007 → LED', pontos: [{ x: 460, y: 254 }, { x: 460, y: 274 }] },
        { a: 'l_sft.K',  b: 'l_cld.K', cor: 'neutro',  txt: 'Neutro LED SFT', pontos: [{ x: 522, y: 260 }, { x: 522, y: 162 }] },

        { a: 'sw_pmp.b', b: 'r_pmp.a', cor: 'lilas',   txt: 'Canal Bomba → R 47 kΩ' },
        { a: 'r_pmp.b',  b: 'd_pmp.A', cor: 'lilas',   txt: 'Canal Bomba: R → 1N4007' },
        { a: 'd_pmp.K',  b: 'l_pmp.A', cor: 'lilas',   txt: 'Canal Bomba: 1N4007 → LED', pontos: [{ x: 460, y: 352 }, { x: 460, y: 372 }] },
        { a: 'l_pmp.K',  b: 'l_sft.K', cor: 'neutro',  txt: 'Neutro LED PMP', pontos: [{ x: 522, y: 358 }, { x: 522, y: 260 }] },

        { a: 'sw_eco.b', b: 'r_eco.a', cor: 'lilas',   txt: 'Canal Trava ECO → R 47 kΩ' },
        { a: 'r_eco.b',  b: 'd_eco.A', cor: 'lilas',   txt: 'Canal Trava ECO: R → 1N4007' },
        { a: 'd_eco.K',  b: 'l_eco.A', cor: 'lilas',   txt: 'Canal Trava ECO: 1N4007 → LED', pontos: [{ x: 460, y: 450 }, { x: 460, y: 470 }] },
        { a: 'l_eco.K',  b: 'l_pmp.K', cor: 'neutro',  txt: 'Neutro LED ECO', pontos: [{ x: 522, y: 456 }, { x: 522, y: 358 }] },

        // Pressostato: Botão envia AC2 para CN2 TMR; retorno CN2 PRS acende LED via R 47 kΩ + 1N4007!
        { a: 'sw_prs.b', b: 'cn2.G_TMR', cor: 'azul',  txt: 'Botão Pressostato → CN2 Macho TMR',
          pontos: [{ x: 292, y: 548 }, { x: 292, y: 590 }, { x: 542, y: 590 }, { x: 542, y: 292 }, { x: 934, y: 292 }, { x: 934, y: 262 }] },
        { a: 'cn2.G_PRS', b: 'r_prs.a',  cor: 'preto', txt: 'Retorno Pressostato CN2 PRS → R 47 kΩ',
          pontos: [{ x: 926, y: 314 }, { x: 926, y: 300 }, { x: 548, y: 300 }, { x: 548, y: 598 }, { x: 298, y: 598 }, { x: 298, y: 548 }] },
        { a: 'r_prs.b',  b: 'd_prs.A', cor: 'preto',   txt: 'Pressostato: R 47 kΩ → 1N4007' },
        { a: 'd_prs.K',  b: 'l_prs.A', cor: 'preto',   txt: 'Pressostato: 1N4007 → LED Nível', pontos: [{ x: 460, y: 548 }, { x: 460, y: 568 }] },
        { a: 'l_prs.K',  b: 'l_eco.K', cor: 'neutro',  txt: 'Neutro LED Pressostato', pontos: [{ x: 522, y: 554 }, { x: 522, y: 456 }] },

        // ---- 3 Monitores de Retorno CN2 (Coluna B topo): AC2 → 47 kΩ → 1N4007 → LED → Pino CN2 ----
        { a: 'r_lid.b', b: 'd_lid.A',   cor: 'cinza',   txt: 'Monitor Porta: R 47 kΩ → 1N4007' },
        { a: 'd_lid.K', b: 'l_lid.A',   cor: 'cinza',   txt: 'Monitor Porta: 1N4007 → LED LID', pontos: [{ x: 850, y: 58 }, { x: 850, y: 78 }] },
        { a: 'l_lid.K', b: 'cn2.G_LID', cor: 'cinza',   txt: 'Monitor Porta LED (−) → CN2 Macho LID', pontos: [{ x: 928, y: 64 }, { x: 928, y: 210 }] },

        { a: 'r_in0.b', b: 'd_in0.A',   cor: 'amarelo', txt: 'Monitor Trava: R 47 kΩ → 1N4007' },
        { a: 'd_in0.K', b: 'l_in0.A',   cor: 'amarelo', txt: 'Monitor Trava: 1N4007 → LED IN0', pontos: [{ x: 850, y: 156 }, { x: 850, y: 176 }] },
        { a: 'l_in0.K', b: 'cn2.G_IN0', cor: 'amarelo', txt: 'Monitor Trava LED (−) → CN2 Macho IN0', pontos: [{ x: 922, y: 162 }, { x: 922, y: 158 }] },

        { a: 'r_in1.b', b: 'd_in1.A',   cor: 'azul',    txt: 'Monitor Atuador: R 47 kΩ → 1N4007' },
        { a: 'd_in1.K', b: 'l_in1.A',   cor: 'azul',    txt: 'Monitor Atuador: 1N4007 → LED IN1', pontos: [{ x: 850, y: 254 }, { x: 850, y: 274 }] },
        { a: 'l_in1.K', b: 'cn2.G_IN1', cor: 'azul',    txt: 'Monitor Atuador LED (−) → CN2 Macho IN1', pontos: [{ x: 916, y: 260 }, { x: 916, y: 184 }] },

        // ---- Indicadores Coluna B base (Atuador BRK, Motor CW, Motor CCW) ----
        { a: 'sw_brk.b', b: 'r_brk.a', cor: 'rosa',     txt: 'Canal Atuador → R 47 kΩ' },
        { a: 'r_brk.b',  b: 'd_brk.A', cor: 'rosa',     txt: 'Canal Atuador: R → 1N4007' },
        { a: 'd_brk.K',  b: 'l_brk.A', cor: 'rosa',     txt: 'Canal Atuador: 1N4007 → LED', pontos: [{ x: 850, y: 352 }, { x: 850, y: 372 }] },
        { a: 'l_brk.K',  b: 'l_cw.K',  cor: 'neutro',   txt: 'Neutro LED BRK', pontos: [{ x: 916, y: 358 }, { x: 916, y: 456 }] },

        { a: 'sw_cw.b',  b: 'r_cw.a',  cor: 'amarelo',  txt: 'Canal Motor CW → R 47 kΩ' },
        { a: 'r_cw.b',   b: 'd_cw.A',  cor: 'amarelo',  txt: 'Canal Motor CW: R → 1N4007' },
        { a: 'd_cw.K',   b: 'l_cw.A',  cor: 'amarelo',  txt: 'Canal Motor CW: 1N4007 → LED', pontos: [{ x: 850, y: 450 }, { x: 850, y: 470 }] },
        { a: 'l_cw.K',   b: 'l_ccw.K', cor: 'neutro',   txt: 'Neutro LED CW', pontos: [{ x: 916, y: 456 }, { x: 916, y: 554 }] },

        { a: 'sw_ccw.b', b: 'r_ccw.a', cor: 'vermelho', txt: 'Canal Motor CCW → R 47 kΩ' },
        { a: 'r_ccw.b',  b: 'd_ccw.A', cor: 'vermelho', txt: 'Canal Motor CCW: R → 1N4007' },
        { a: 'd_ccw.K',  b: 'l_ccw.A', cor: 'vermelho', txt: 'Canal Motor CCW: 1N4007 → LED', pontos: [{ x: 850, y: 548 }, { x: 850, y: 568 }] },
        { a: 'l_ccw.K',  b: 'l_prs.K', cor: 'neutro',   txt: 'Neutro LEDs Coluna B → Barra N', pontos: [{ x: 916, y: 554 }, { x: 916, y: 604 }, { x: 522, y: 604 }, { x: 522, y: 554 }] },

        // ---- Saídas dos Canais da Giga → Conectores MACHO CN2 (11P) e CN1 (5P) ----
        { a: 'sw_cld.b', b: 'cn2.G_CLD', cor: 'branco',   txt: 'Giga Sabão (Branco) → CN2 Macho CLD',
          pontos: [{ x: 292, y: 156 }, { x: 292, y: 106 }, { x: 534, y: 106 }, { x: 534, y: 4 }, { x: 938, y: 4 }, { x: 938, y: 80 }] },
        { a: 'sw_sft.b', b: 'cn2.G_SFT', cor: 'laranja',  txt: 'Giga Amaciante (Laranja) → CN2 Macho SFT',
          pontos: [{ x: 292, y: 254 }, { x: 292, y: 204 }, { x: 538, y: 204 }, { x: 538, y: 106 }, { x: 944, y: 106 }] },
        { a: 'sw_pmp.b', b: 'cn2.G_PMP', cor: 'lilas',    txt: 'Giga Bomba (Lilás) → CN2 Macho PMP',
          pontos: [{ x: 292, y: 352 }, { x: 292, y: 302 }, { x: 530, y: 302 }, { x: 530, y: 10 }, { x: 944, y: 10 }, { x: 944, y: 54 }] },
        { a: 'sw_eco.b', b: 'cn2.G_ECO', cor: 'lilas',    txt: 'Giga Trava ECO (Lilás) → CN2 Macho ECO',
          pontos: [{ x: 292, y: 450 }, { x: 292, y: 400 }, { x: 554, y: 400 }, { x: 554, y: 200 }, { x: 936, y: 200 }, { x: 936, y: 132 }] },
        { a: 'sw_brk.b', b: 'cn1.G_BRK', cor: 'rosa',     txt: 'Giga Atuador (Rosa) → CN1 Macho BRK',
          pontos: [{ x: 682, y: 352 }, { x: 682, y: 398 }, { x: 930, y: 398 }, { x: 930, y: 542 }] },
        { a: 'sw_cw.b',  b: 'cn1.G_CW',  cor: 'amarelo',  txt: 'Giga Motor CW (Amarelo) → CN1 Macho CW',
          pontos: [{ x: 682, y: 450 }, { x: 682, y: 496 }, { x: 936, y: 496 }, { x: 936, y: 514 }] },
        { a: 'sw_ccw.b', b: 'cn1.G_CCW', cor: 'vermelho', txt: 'Giga Motor CCW (Vermelho) → CN1 Macho CCW',
          pontos: [{ x: 682, y: 548 }, { x: 682, y: 594 }, { x: 942, y: 594 }, { x: 942, y: 486 }] },
        { a: 'fonte.N',  b: 'cn1.G_AC1', cor: 'marrom',   txt: 'AC1 Neutro (Marrom) → CN1 Macho AC1',
          pontos: [{ x: 162, y: 99 }, { x: 162, y: 608 }, { x: 948, y: 608 }, { x: 948, y: 458 }] },

        // ---- Chicote FÊMEA LAC13: CN2 (11P) e CN1 (5P) → Sensores e Cargas da Lavadora ----
        { a: 'cn2.C_CLD', b: 'val.CLD',     cor: 'branco',   txt: 'Chicote CN2 CLD → Válvula Sabão',
          pontos: [{ x: 1096, y: 80 }, { x: 1096, y: 56 }] },
        { a: 'cn2.C_SFT', b: 'val.SFT',     cor: 'laranja',  txt: 'Chicote CN2 SFT → Válvula Amaciante',
          pontos: [{ x: 1084, y: 106 }, { x: 1084, y: 8 }, { x: 1506, y: 8 }, { x: 1506, y: 56 }] },
        { a: 'cn2.C_PMP', b: 'bom.PMP',     cor: 'lilas',    txt: 'Chicote CN2 PMP → Bomba Emicol 34W',
          pontos: [{ x: 1090, y: 54 }, { x: 1090, y: 32 }, { x: 1318, y: 32 }, { x: 1318, y: 210 }] },
        { a: 'cn2.C_ECO', b: 'trava.ECO',   cor: 'lilas',    txt: 'Chicote CN2 ECO → Trava DA072 (PTC)',
          pontos: [{ x: 1104, y: 132 }, { x: 1104, y: 250 }, { x: 1166, y: 250 }] },
        { a: 'trava.IN0', b: 'cn2.C_IN0',   cor: 'amarelo',  txt: 'Retorno Trava DA072 (IN0) → CN2 Fêmea IN0',
          pontos: [{ x: 1185, y: 258 }, { x: 1098, y: 258 }, { x: 1098, y: 158 }] },
        { a: 'atu.IN1',   b: 'cn2.C_IN1',   cor: 'azul',     txt: 'Retorno Atuador (IN1) → CN2 Fêmea IN1',
          pontos: [{ x: 1308, y: 356 }, { x: 1308, y: 84 }, { x: 1106, y: 84 }, { x: 1106, y: 184 }] },
        { a: 'cn2.C_TMR', b: 'pres.TMR',    cor: 'azul',     txt: 'Chicote CN2 TMR → Pressostato Emicol (TMR)',
          pontos: [{ x: 1112, y: 262 }, { x: 1112, y: 332 }] },
        { a: 'pres.PRS',  b: 'cn2.C_PRS',   cor: 'preto',    txt: 'Pressostato Emicol (PRS) → CN2 Fêmea PRS',
          pontos: [{ x: 1280, y: 352 }, { x: 1280, y: 418 }, { x: 1102, y: 418 }, { x: 1102, y: 314 }] },
        { a: 'cn1.C_BRK', b: 'atu.BRK',     cor: 'rosa',     txt: 'Chicote CN1 BRK → Atuador LAC13',
          pontos: [{ x: 1090, y: 542 }, { x: 1090, y: 426 }, { x: 1300, y: 426 }, { x: 1300, y: 322 }] },
        { a: 'cn1.C_CCW', b: 'ml.CCW',      cor: 'vermelho', txt: 'Chicote CN1 CCW → Motor WEG CCW',
          pontos: [{ x: 1098, y: 486 }, { x: 1098, y: 434 }, { x: 1286, y: 434 }, { x: 1286, y: 522 }] },
        { a: 'cn1.C_CW',  b: 'ml.CW',       cor: 'amarelo',  txt: 'Chicote CN1 CW → Motor WEG CW',
          pontos: [{ x: 1106, y: 514 }, { x: 1106, y: 442 }, { x: 1278, y: 442 }, { x: 1278, y: 574 }] },
        { a: 'ml.CCW',    b: 'cap.CAP_A',   cor: 'vermelho', txt: 'Capacitor 12 µF (Vermelho): Motor CCW → CAP_A',
          pontos: [{ x: 1286, y: 522 }, { x: 1286, y: 434 }, { x: 1174.4, y: 434 }] },
        { a: 'ml.CW',     b: 'cap.CAP_B',   cor: 'amarelo',  txt: 'Capacitor 12 µF (Amarelo): Motor CW → CAP_B',
          pontos: [{ x: 1278, y: 574 }, { x: 1278, y: 442 }, { x: 1205.6, y: 442 }] },

        // Alimentação AC1 (Marrom) via CN1 → Trava DA072 (LID_1 → LID_2) → CN2 LID e Comum Cinza de todas as cargas
        { a: 'cn1.C_AC1',   b: 'trava.LID_1', cor: 'marrom', txt: 'Chicote CN1 AC1 (Marrom) → Chave da Tampa (LID_1)',
          pontos: [{ x: 1082, y: 458 }, { x: 1082, y: 266 }, { x: 1223, y: 266 }] },
        { a: 'trava.LID_2', b: 'cn2.C_LID',   cor: 'cinza',  txt: 'Comum pós-Tampa (Cinza): LID_2 → CN2 Fêmea LID',
          pontos: [{ x: 1251, y: 242 }, { x: 1090, y: 242 }, { x: 1090, y: 210 }] },
        { a: 'trava.COM',   b: 'trava.LID_2', cor: 'cinza',  txt: 'Comum pós-Tampa (Cinza) → Trava DA072 (COM)',
          pontos: [{ x: 1175, y: 202 }] },
        { a: 'trava.LID_2', b: 'val.COM_SFT', cor: 'cinza',  txt: 'Comum pós-Tampa (Cinza) → Válvula Amaciante (N)',
          pontos: [{ x: 1292, y: 202 }, { x: 1292, y: 142 }, { x: 1516, y: 142 }, { x: 1516, y: 88 }] },
        { a: 'val.COM_CLD', b: 'val.COM_SFT', cor: 'cinza',  txt: 'Comum (Cinza) → Válvula Sabão (N)',
          pontos: [{ x: 1334, y: 88 }, { x: 1334, y: 142 }, { x: 1516, y: 142 }, { x: 1516, y: 88 }] },
        { a: 'bom.COM',     b: 'val.COM_SFT', cor: 'cinza',  txt: 'Comum (Cinza) → Bomba Emicol (COM)',
          pontos: [{ x: 1516, y: 210 }, { x: 1516, y: 88 }] },
        { a: 'atu.COM',     b: 'bom.COM',     cor: 'cinza',  txt: 'Comum (Cinza) → Atuador LAC13 (COM)',
          pontos: [{ x: 1516, y: 322 }, { x: 1516, y: 210 }] },
        { a: 'ml.COM',      b: 'atu.COM',     cor: 'cinza',  txt: 'Comum (Cinza) → Motor WEG (COM)',
          pontos: [{ x: 1314, y: 548 }, { x: 1314, y: 604 }, { x: 1516, y: 604 }, { x: 1516, y: 322 }] },
        { a: 'fonte.T',     b: 'ml.GND',      cor: 'terra',  txt: 'Terra (Verde): Rede T → Carcaça Motor WEG (GND)',
          pontos: [{ x: 152, y: 140 }, { x: 152, y: 614 }, { x: 1528, y: 614 }, { x: 1528, y: 556 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e ligue o Botão Geral LIGA GIGA: o LED GIGA e o LED PORTA LID acendem na hora!',
               '2) Abra a Trava DA072 (OK): o LED PORTA LID apaga na hora e corta todas as cargas por segurança!',
               '3) Feche a tampa e acione TRAVA ECO → LED TRAVA IN0 acende; acione ATUADOR → conte o LED ATUAD. IN1: 3s aceso (LAVAR) → apaga ~1s → 9s aceso (CENTRIFUGAR)!',
               '4) Ligue PRESSOST. e clique no Pressostato (CHEIO) → LED NÍVEL PRS acende! Teste também Sabão, Amaciante, Bomba, Motor CW/CCW!'],
      dica: 'Giga Completa LAC13: Botão Geral + 7 cargas + Botão/LED Pressostato + 3 LEDs monitores de retorno (PORTA LID, TRAVA IN0, ATUAD. IN1)!' },

    { id: 'lav_giga_placa_lac13', icone: '🧪', titulo: 'Testar Placa LAC13 na Giga (Simulador)',
      resumo: 'Modo 2 da Giga: plugue a Placa CP 3631575 + Interface nos conectores CN1 (5P) e CN2 (11P) — a Giga simula a lavadora inteira com 7 LEDs de cargas e 4 botões de sensores!',
      rede: '220', mostrarCorrente: true, vbW: 1460, ampliarAuto: true,
      comps: [
        // ---- Lado Esquerdo: Rede 220V + Botão Geral + Placa CP 3631575 + Interface LAC13 ----
        { id: 'fonte',  tipo: 'fonte', x: 12, y: 12 },
        { id: 'sw_ger', tipo: 'gangorra', x: 24, y: 214, props: { rotulo: 'LIGA GIGA' } },
        { id: 'r_ger',  tipo: 'resistor', x: 18, y: 326, props: { valor: 47000 } },
        { id: 'd_ger',  tipo: 'diodo_1n4007', x: 18, y: 382, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_ger',  tipo: 'led_vermelho', x: 30, y: 444, props: { vf: 2.0, Pmax: 0.2, rotulo: 'GIGA' } },

        { id: 'placa', tipo: 'placa_cp3631575', x: 160, y: 54, props: { jp1: false, jp3: false } },
        { id: 'iface', tipo: 'placa_interface_lac13', x: 188, y: 328, props: {} },

        // ---- Centro: Conectores CN2 (11 pinos) e CN1 (5 pinos) ----
        { id: 'cn2', tipo: 'conector_cn2_lac13', x: 512, y: 18 },
        { id: 'cn1', tipo: 'conector_cn1_lac13', x: 512, y: 392 },

        // ---- Direita Coluna 1: 7 LEDs simulando as Cargas da LAC13 (acionados pela Placa!) ----
        { id: 'r_cld', tipo: 'resistor',     x: 688, y: 22,  props: { valor: 47000 } },
        { id: 'd_cld', tipo: 'diodo_1n4007', x: 770, y: 28,  props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_cld', tipo: 'led_vermelho', x: 850, y: 6,   props: { vf: 2.0, Pmax: 0.2, rotulo: 'SABÃO CLD' } },

        { id: 'r_sft', tipo: 'resistor',     x: 688, y: 108, props: { valor: 47000 } },
        { id: 'd_sft', tipo: 'diodo_1n4007', x: 770, y: 114, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_sft', tipo: 'led_vermelho', x: 850, y: 92,  props: { vf: 2.0, Pmax: 0.2, rotulo: 'AMAC. SFT' } },

        { id: 'r_pmp', tipo: 'resistor',     x: 688, y: 194, props: { valor: 47000 } },
        { id: 'd_pmp', tipo: 'diodo_1n4007', x: 770, y: 200, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_pmp', tipo: 'led_vermelho', x: 850, y: 178, props: { vf: 2.0, Pmax: 0.2, rotulo: 'BOMBA PMP' } },

        { id: 'r_eco', tipo: 'resistor',     x: 688, y: 280, props: { valor: 47000 } },
        { id: 'd_eco', tipo: 'diodo_1n4007', x: 770, y: 286, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_eco', tipo: 'led_vermelho', x: 850, y: 264, props: { vf: 2.0, Pmax: 0.2, rotulo: 'TRAVA ECO' } },

        { id: 'r_brk', tipo: 'resistor',     x: 688, y: 366, props: { valor: 47000 } },
        { id: 'd_brk', tipo: 'diodo_1n4007', x: 770, y: 372, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_brk', tipo: 'led_vermelho', x: 850, y: 350, props: { vf: 2.0, Pmax: 0.2, rotulo: 'ATUAD. BRK' } },

        { id: 'r_cw',  tipo: 'resistor',     x: 688, y: 452, props: { valor: 47000 } },
        { id: 'd_cw',  tipo: 'diodo_1n4007', x: 770, y: 458, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_cw',  tipo: 'led_vermelho', x: 850, y: 436, props: { vf: 2.0, Pmax: 0.2, rotulo: 'MOTOR CW' } },

        { id: 'r_ccw', tipo: 'resistor',     x: 688, y: 538, props: { valor: 47000 } },
        { id: 'd_ccw', tipo: 'diodo_1n4007', x: 770, y: 544, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_ccw', tipo: 'led_vermelho', x: 850, y: 522, props: { vf: 2.0, Pmax: 0.2, rotulo: 'MOTOR CCW' } },

        // ---- Direita Coluna 2: 4 Botões Simuladores de Sensores + LEDs de Retorno ----
        { id: 'sw_lid', tipo: 'gangorra',     x: 1014, y: 30,  props: { rotulo: 'TAMPA LID', ligadoInicial: true } },
        { id: 'r_lid',  tipo: 'resistor',     x: 1140, y: 52,  props: { valor: 47000 } },
        { id: 'd_lid',  tipo: 'diodo_1n4007', x: 1222, y: 58,  props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_lid',  tipo: 'led_vermelho', x: 1304, y: 34,  props: { vf: 2.0, Pmax: 0.2, rotulo: 'PORTA LID' } },

        { id: 'sw_prs', tipo: 'gangorra',     x: 1014, y: 174, props: { rotulo: 'PRESSOST.' } },

        { id: 'sw_in0', tipo: 'gangorra',     x: 1014, y: 318, props: { rotulo: 'TRAVA IN0' } },
        { id: 'r_in0',  tipo: 'resistor',     x: 1140, y: 340, props: { valor: 47000 } },
        { id: 'd_in0',  tipo: 'diodo_1n4007', x: 1222, y: 346, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_in0',  tipo: 'led_vermelho', x: 1304, y: 322, props: { vf: 2.0, Pmax: 0.2, rotulo: 'TRAVA IN0' } },

        { id: 'sw_in1', tipo: 'gangorra',     x: 1014, y: 462, props: { rotulo: 'ATUAD. IN1' } },
        { id: 'r_in1',  tipo: 'resistor',     x: 1140, y: 484, props: { valor: 47000 } },
        { id: 'd_in1',  tipo: 'diodo_1n4007', x: 1222, y: 490, props: { vf: 0.7, Imax: 1.0 } },
        { id: 'l_in1',  tipo: 'led_vermelho', x: 1304, y: 466, props: { vf: 2.0, Pmax: 0.2, rotulo: 'ATUAD. IN1' } }
      ],
      fios: [
        // Alimentação 220V via Botão Geral LIGA GIGA → Placa CP 3631575 e CN1
        { a: 'fonte.F',  b: 'sw_ger.a',  cor: 'fase',   txt: 'Rede F → Botão Geral LIGA GIGA', pontos: [{ x: 150, y: 52 }, { x: 150, y: 196 }, { x: 8, y: 196 }, { x: 8, y: 258 }] },
        { a: 'sw_ger.b', b: 'placa.AC2', cor: 'azul',   txt: 'AC2 pós-Geral (Azul) → Placa CN1 AC2', pontos: [{ x: 132, y: 258 }, { x: 132, y: 34 }, { x: 191.7, y: 34 }] },
        { a: 'sw_ger.b', b: 'cn1.G_AC2', cor: 'azul',   txt: 'AC2 pós-Geral → Conector CN1 AC2', pontos: [{ x: 132, y: 258 }, { x: 132, y: 556 }, { x: 492, y: 556 }, { x: 492, y: 430 }] },
        { a: 'sw_ger.b', b: 'r_ger.a',   cor: 'fase',   txt: 'Piloto Giga: Geral → R 47 kΩ', pontos: [{ x: 120, y: 258 }, { x: 120, y: 312 }, { x: 8, y: 312 }, { x: 8, y: 348 }] },
        { a: 'r_ger.b',  b: 'd_ger.A',   cor: 'fase',   txt: 'Piloto Giga: R 47 kΩ → 1N4007', pontos: [{ x: 96, y: 348 }, { x: 96, y: 374 }, { x: 8, y: 374 }, { x: 8, y: 398 }] },
        { a: 'd_ger.K',  b: 'l_ger.A',   cor: 'fase',   txt: 'Piloto Giga: 1N4007 → LED (+)', pontos: [{ x: 96, y: 398 }, { x: 96, y: 528 }, { x: 48, y: 528 }] },
        { a: 'l_ger.K',  b: 'fonte.N',   cor: 'neutro', txt: 'Neutro LED Piloto → Rede N', pontos: [{ x: 112, y: 490 }, { x: 112, y: 580 }, { x: 154, y: 580 }, { x: 154, y: 97 }] },
        { a: 'fonte.N',  b: 'placa.AC1', cor: 'marrom', txt: 'AC1 Neutro (Marrom) → Placa CN1 AC1', pontos: [{ x: 154, y: 97 }, { x: 154, y: 44 }, { x: 206.5, y: 44 }] },
        { a: 'fonte.N',  b: 'cn1.G_AC1', cor: 'marrom', txt: 'AC1 Neutro (Marrom) → Conector CN1 AC1', pontos: [{ x: 154, y: 97 }, { x: 154, y: 572 }, { x: 498, y: 572 }, { x: 498, y: 458 }] },

        // Chicote CN3 (6 fios brancos): Placa CP 3631575 ↔ Placa Interface LAC13
        { a: 'placa.CN3_5V',    b: 'iface.+5V',   cor: 'branco', txt: 'CN3 (+5V) → Interface',    pontos: [{ x: 328.7, y: 300 }, { x: 211.3, y: 300 }] },
        { a: 'placa.CN3_COM',   b: 'iface.COM',   cor: 'branco', txt: 'CN3 (COM) → Interface',    pontos: [{ x: 337.3, y: 306 }, { x: 217.0, y: 306 }] },
        { a: 'placa.CN3_DATA',  b: 'iface.DATA',  cor: 'branco', txt: 'CN3 (DATA) → Interface',   pontos: [{ x: 346.0, y: 312 }, { x: 222.6, y: 312 }] },
        { a: 'placa.CN3_CLK',   b: 'iface.CLK',   cor: 'branco', txt: 'CN3 (CLK) → Interface',    pontos: [{ x: 354.7, y: 318 }, { x: 228.3, y: 318 }] },
        { a: 'placa.CN3_SW',    b: 'iface.SW',    cor: 'branco', txt: 'CN3 (SW) → Interface',     pontos: [{ x: 363.3, y: 324 }, { x: 233.9, y: 324 }] },
        { a: 'placa.CN3_LATCH', b: 'iface.LATCH', cor: 'branco', txt: 'CN3 (LATCH) → Interface',  pontos: [{ x: 372.0, y: 330 }, { x: 239.6, y: 330 }] },

        // Placa CP 3631575 → Lado Esquerdo dos Conectores CN2 (11P) e CN1 (5P)
        { a: 'placa.PMP', b: 'cn2.G_PMP', cor: 'lilas',    txt: 'Placa PMP → CN2 PMP', pontos: [{ x: 304.2, y: 12 }, { x: 484, y: 12 }, { x: 484, y: 54 }] },
        { a: 'placa.CLD', b: 'cn2.G_CLD', cor: 'branco',   txt: 'Placa CLD → CN2 CLD', pontos: [{ x: 314.3, y: 20 }, { x: 478, y: 20 }, { x: 478, y: 80 }] },
        { a: 'placa.SFT', b: 'cn2.G_SFT', cor: 'laranja',  txt: 'Placa SFT → CN2 SFT', pontos: [{ x: 324.4, y: 28 }, { x: 472, y: 28 }, { x: 472, y: 106 }] },
        { a: 'placa.ECO', b: 'cn2.G_ECO', cor: 'lilas',    txt: 'Placa ECO → CN2 ECO', pontos: [{ x: 334.5, y: 36 }, { x: 466, y: 36 }, { x: 466, y: 132 }] },
        { a: 'placa.IN0', b: 'cn2.G_IN0', cor: 'amarelo',  txt: 'Placa IN0 → CN2 IN0', pontos: [{ x: 344.6, y: 44 }, { x: 460, y: 44 }, { x: 460, y: 158 }] },
        { a: 'placa.IN1', b: 'cn2.G_IN1', cor: 'azul',     txt: 'Placa IN1 → CN2 IN1', pontos: [{ x: 354.7, y: 50 }, { x: 454, y: 50 }, { x: 454, y: 184 }] },
        { a: 'placa.LID', b: 'cn2.G_LID', cor: 'cinza',    txt: 'Placa LID → CN2 LID', pontos: [{ x: 364.7, y: 56 }, { x: 448, y: 56 }, { x: 448, y: 210 }] },
        { a: 'placa.TMR', b: 'cn2.G_TMR', cor: 'azul',     txt: 'Placa TMR → CN2 TMR', pontos: [{ x: 384.9, y: 38 }, { x: 492, y: 38 }, { x: 492, y: 262 }] },
        { a: 'placa.PRS', b: 'cn2.G_PRS', cor: 'preto',    txt: 'Placa PRS → CN2 PRS', pontos: [{ x: 405.1, y: 46 }, { x: 498, y: 46 }, { x: 498, y: 314 }] },

        { a: 'placa.CCW', b: 'cn1.G_CCW', cor: 'vermelho', txt: 'Placa CCW → CN1 CCW', pontos: [{ x: 221.3, y: 24 }, { x: 476, y: 24 }, { x: 476, y: 486 }] },
        { a: 'placa.CW',  b: 'cn1.G_CW',  cor: 'amarelo',  txt: 'Placa CW → CN1 CW',   pontos: [{ x: 236.1, y: 30 }, { x: 482, y: 30 }, { x: 482, y: 514 }] },
        { a: 'placa.BRK', b: 'cn1.G_BRK', cor: 'rosa',     txt: 'Placa BRK → CN1 BRK', pontos: [{ x: 250.8, y: 36 }, { x: 488, y: 36 }, { x: 488, y: 542 }] },

        // ---- Giga: 7 LEDs simulando Cargas (Saída CN2/CN1 → 47 kΩ → 1N4007 → LED → Comum Pós-Tampa LID) ----
        { a: 'cn2.C_CLD', b: 'r_cld.a', cor: 'branco',  txt: 'CN2 CLD → LED Sabão (R 47 kΩ)', pontos: [{ x: 642, y: 80 }, { x: 642, y: 44 }] },
        { a: 'r_cld.b',   b: 'd_cld.A', cor: 'branco',  txt: 'Sabão: R → 1N4007' },
        { a: 'd_cld.K',   b: 'l_cld.A', cor: 'branco',  txt: 'Sabão: 1N4007 → LED (+)', pontos: [{ x: 844, y: 44 }, { x: 844, y: 66 }] },

        { a: 'cn2.C_SFT', b: 'r_sft.a', cor: 'laranja', txt: 'CN2 SFT → LED Amaciante (R 47 kΩ)', pontos: [{ x: 650, y: 106 }, { x: 650, y: 130 }] },
        { a: 'r_sft.b',   b: 'd_sft.A', cor: 'laranja', txt: 'Amaciante: R → 1N4007' },
        { a: 'd_sft.K',   b: 'l_sft.A', cor: 'laranja', txt: 'Amaciante: 1N4007 → LED (+)', pontos: [{ x: 844, y: 130 }, { x: 844, y: 152 }] },

        { a: 'cn2.C_PMP', b: 'r_pmp.a', cor: 'lilas',   txt: 'CN2 PMP → LED Bomba (R 47 kΩ)', pontos: [{ x: 658, y: 54 }, { x: 658, y: 216 }] },
        { a: 'r_pmp.b',   b: 'd_pmp.A', cor: 'lilas',   txt: 'Bomba: R → 1N4007' },
        { a: 'd_pmp.K',   b: 'l_pmp.A', cor: 'lilas',   txt: 'Bomba: 1N4007 → LED (+)', pontos: [{ x: 844, y: 216 }, { x: 844, y: 238 }] },

        { a: 'cn2.C_ECO', b: 'r_eco.a', cor: 'lilas',   txt: 'CN2 ECO → LED Trava (R 47 kΩ)', pontos: [{ x: 666, y: 132 }, { x: 666, y: 302 }] },
        { a: 'r_eco.b',   b: 'd_eco.A', cor: 'lilas',   txt: 'Trava: R → 1N4007' },
        { a: 'd_eco.K',   b: 'l_eco.A', cor: 'lilas',   txt: 'Trava: 1N4007 → LED (+)', pontos: [{ x: 844, y: 302 }, { x: 844, y: 324 }] },

        { a: 'cn1.C_BRK', b: 'r_brk.a', cor: 'rosa',    txt: 'CN1 BRK → LED Atuador (R 47 kΩ)', pontos: [{ x: 642, y: 542 }, { x: 642, y: 388 }] },
        { a: 'r_brk.b',   b: 'd_brk.A', cor: 'rosa',    txt: 'Atuador: R → 1N4007' },
        { a: 'd_brk.K',   b: 'l_brk.A', cor: 'rosa',    txt: 'Atuador: 1N4007 → LED (+)', pontos: [{ x: 844, y: 388 }, { x: 844, y: 410 }] },

        { a: 'cn1.C_CW',  b: 'r_cw.a',  cor: 'amarelo', txt: 'CN1 CW → LED Motor CW (R 47 kΩ)', pontos: [{ x: 654, y: 514 }, { x: 654, y: 474 }] },
        { a: 'r_cw.b',    b: 'd_cw.A',  cor: 'amarelo', txt: 'Motor CW: R → 1N4007' },
        { a: 'd_cw.K',    b: 'l_cw.A',  cor: 'amarelo', txt: 'Motor CW: 1N4007 → LED (+)', pontos: [{ x: 844, y: 474 }, { x: 844, y: 496 }] },

        { a: 'cn1.C_CCW', b: 'r_ccw.a', cor: 'vermelho',txt: 'CN1 CCW → LED Motor CCW (R 47 kΩ)', pontos: [{ x: 666, y: 486 }, { x: 666, y: 560 }] },
        { a: 'r_ccw.b',   b: 'd_ccw.A', cor: 'vermelho',txt: 'Motor CCW: R → 1N4007' },
        { a: 'd_ccw.K',   b: 'l_ccw.A', cor: 'vermelho',txt: 'Motor CCW: 1N4007 → LED (+)', pontos: [{ x: 844, y: 560 }, { x: 844, y: 582 }] },

        // Barramento Comum Pós-Tampa (Cinza) dos 7 LEDs de Carga → Saída da Chave Tampa (sw_lid.b)
        { a: 'l_cld.K', b: 'l_sft.K', cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 52 }, { x: 932, y: 138 }] },
        { a: 'l_sft.K', b: 'l_pmp.K', cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 138 }, { x: 932, y: 224 }] },
        { a: 'l_pmp.K', b: 'l_eco.K', cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 224 }, { x: 932, y: 310 }] },
        { a: 'l_eco.K', b: 'l_brk.K', cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 310 }, { x: 932, y: 396 }] },
        { a: 'l_brk.K', b: 'l_cw.K',  cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 396 }, { x: 932, y: 482 }] },
        { a: 'l_cw.K',  b: 'l_ccw.K', cor: 'cinza', txt: 'Comum LEDs Carga', pontos: [{ x: 932, y: 482 }, { x: 932, y: 568 }] },
        { a: 'l_cld.K', b: 'sw_lid.b', cor: 'cinza', txt: 'Comum Pós-Tampa → Chave TAMPA LID', pontos: [{ x: 932, y: 52 }, { x: 932, y: 12 }, { x: 1122, y: 12 }, { x: 1122, y: 74 }] },

        // ---- 4 Botões Simuladores de Sensores da Lavadora ----
        // 1) Botão TAMPA LID: fecha AC1 (Marrom) ↔ CN2 LID (Cinza) e acende LED PORTA LID
        { a: 'cn1.C_AC1', b: 'sw_lid.a', cor: 'marrom', txt: 'CN1 AC1 → Botão Simulador TAMPA LID',
          pontos: [{ x: 634, y: 458 }, { x: 634, y: 604 }, { x: 974, y: 604 }, { x: 974, y: 74 }] },
        { a: 'sw_lid.b',  b: 'cn2.C_LID', cor: 'cinza', txt: 'Saída TAMPA LID → CN2 LID (Placa)',
          pontos: [{ x: 1122, y: 74 }, { x: 1122, y: 12 }, { x: 954, y: 12 }, { x: 954, y: 600 }, { x: 676, y: 600 }, { x: 676, y: 210 }] },
        { a: 'cn1.C_AC2', b: 'r_lid.a',   cor: 'azul',  txt: 'AC2 → Monitor PORTA LID (R 47 kΩ)',
          pontos: [{ x: 626, y: 430 }, { x: 626, y: 612 }, { x: 1412, y: 612 }, { x: 1412, y: 16 }, { x: 1132, y: 16 }, { x: 1132, y: 74 }] },
        { a: 'r_lid.b',   b: 'd_lid.A',   cor: 'cinza', txt: 'Monitor Porta: R → 1N4007' },
        { a: 'd_lid.K',   b: 'l_lid.A',   cor: 'cinza', txt: 'Monitor Porta: 1N4007 → LED', pontos: [{ x: 1296, y: 74 }, { x: 1296, y: 94 }] },
        { a: 'l_lid.K',   b: 'sw_lid.b',  cor: 'cinza', txt: 'LED Porta (−) → Saída TAMPA LID', pontos: [{ x: 1364, y: 80 }, { x: 1364, y: 134 }, { x: 1122, y: 134 }, { x: 1122, y: 74 }] },

        // 2) Botão PRESSOSTATO: fecha contato seco CN2 TMR ↔ CN2 PRS (simula nível cheio!)
        { a: 'cn2.C_TMR', b: 'sw_prs.a',  cor: 'azul',  txt: 'CN2 TMR → Botão Simulador PRESSOST.',
          pontos: [{ x: 672, y: 262 }, { x: 672, y: 344 }, { x: 984, y: 344 }, { x: 984, y: 218 }] },
        { a: 'sw_prs.b',  b: 'cn2.C_PRS', cor: 'preto', txt: 'Botão PRESSOST. → CN2 PRS (Nível Cheio)',
          pontos: [{ x: 1122, y: 218 }, { x: 1122, y: 280 }, { x: 992, y: 280 }, { x: 992, y: 350 }, { x: 668, y: 350 }, { x: 668, y: 314 }] },

        // 3) Botão TRAVA IN0: fecha Comum (AC1 pós-tampa) → CN2 IN0 e acende LED TRAVA IN0
        { a: 'sw_lid.b',  b: 'sw_in0.a',  cor: 'cinza',   txt: 'Comum → Botão Retorno TRAVA IN0',
          pontos: [{ x: 1122, y: 134 }, { x: 998, y: 134 }, { x: 998, y: 362 }] },
        { a: 'sw_in0.b',  b: 'cn2.C_IN0', cor: 'amarelo', txt: 'Retorno TRAVA IN0 → CN2 IN0 (Placa)',
          pontos: [{ x: 1122, y: 362 }, { x: 1122, y: 294 }, { x: 966, y: 294 }, { x: 966, y: 158 }, { x: 678, y: 158 }] },
        { a: 'r_lid.a',   b: 'r_in0.a',   cor: 'azul',    txt: 'AC2 → Monitor TRAVA IN0', pontos: [{ x: 1132, y: 74 }, { x: 1132, y: 362 }] },
        { a: 'r_in0.b',   b: 'd_in0.A',   cor: 'amarelo', txt: 'Monitor Trava: R → 1N4007' },
        { a: 'd_in0.K',   b: 'l_in0.A',   cor: 'amarelo', txt: 'Monitor Trava: 1N4007 → LED', pontos: [{ x: 1296, y: 362 }, { x: 1296, y: 382 }] },
        { a: 'l_in0.K',   b: 'sw_in0.b',  cor: 'amarelo', txt: 'LED Trava (−) → Saída TRAVA IN0', pontos: [{ x: 1364, y: 368 }, { x: 1364, y: 422 }, { x: 1122, y: 422 }, { x: 1122, y: 362 }] },

        // 4) Botão ATUADOR IN1: fecha Comum (AC1 pós-tampa) → CN2 IN1 e acende LED ATUAD. IN1
        { a: 'sw_in0.a',  b: 'sw_in1.a',  cor: 'cinza', txt: 'Comum → Botão Retorno ATUAD. IN1', pontos: [{ x: 998, y: 362 }, { x: 998, y: 506 }] },
        { a: 'sw_in1.b',  b: 'cn2.C_IN1', cor: 'azul',  txt: 'Retorno ATUAD. IN1 → CN2 IN1 (Placa)',
          pontos: [{ x: 1122, y: 506 }, { x: 1122, y: 438 }, { x: 960, y: 438 }, { x: 960, y: 184 }, { x: 682, y: 184 }] },
        { a: 'r_in0.a',   b: 'r_in1.a',   cor: 'azul',  txt: 'AC2 → Monitor ATUAD. IN1', pontos: [{ x: 1132, y: 362 }, { x: 1132, y: 506 }] },
        { a: 'r_in1.b',   b: 'd_in1.A',   cor: 'azul',  txt: 'Monitor Atuador: R → 1N4007' },
        { a: 'd_in1.K',   b: 'l_in1.A',   cor: 'azul',  txt: 'Monitor Atuador: 1N4007 → LED', pontos: [{ x: 1296, y: 506 }, { x: 1296, y: 526 }] },
        { a: 'l_in1.K',   b: 'sw_in1.b',  cor: 'azul',  txt: 'LED Atuador (−) → Saída ATUAD. IN1', pontos: [{ x: 1364, y: 512 }, { x: 1364, y: 566 }, { x: 1122, y: 566 }, { x: 1122, y: 506 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR e ligue LIGA GIGA: a Placa CP 3631575 dá o BIP, pisca os LEDs da Interface e acende PORTA LID!',
               '2) Aperte LIGADA na Placa Interface: a Placa acende o LED SABÃO CLD da Giga (simulando a válvula enchendo)!',
               '3) Ligue o Botão PRESSOST. na Giga: a Placa detecta nível cheio, apaga SABÃO CLD e alterna MOTOR CW / MOTOR CCW!',
               '4) Use ⏭ Próx. Etapa (base) para Drenagem/Centrifugação: acione TRAVA IN0 e ATUAD. IN1 para liberar a centrifugação (ou deixe abertos para testar erro A03/A04a)!'],
      dica: 'Modo 2 da Giga (Simulador de Lavadora): a Placa CP 3631575 comanda os 7 LEDs de carga enquanto os 4 botões simulam Tampa, Pressostato, Trava e Atuador!' },

    { id: 'lav_bwl11_cp3621500', icone: '🔵', titulo: 'Brastemp BWL11 / BWB11 (CP 3621500)',
      resumo: 'Conjunto completo Brastemp BWL11AB / BWL11AR / BWB11AB (Manual CP 3621500): Placa Potência Bivolt + Interface Verde com Chave Rotativa + Chicote 8 vias + Pressostato no CN2 + Microchave da Tampa em TAM!',
      rede: '220', mostrarCorrente: true, vbW: 1180, ampliarAuto: true,
      comps: [
        { id: 'fonte', tipo: 'fonte', x: 18, y: 18 },
        { id: 'tampa', tipo: 'microswitch_tampa_cwh11', x: 24, y: 222 },
        { id: 'pres',  tipo: 'pressostato_cwh12', x: 22, y: 400, props: { nivelSel: 2 } },
        { id: 'placa', tipo: 'placa_bwl11', x: 344, y: 54 },
        { id: 'iface', tipo: 'placa_interface_bwl11', x: 256, y: 274 },
        { id: 'cap',   tipo: 'capacitor_12uf_lac13', x: 420, y: 446, props: { uF: 12 } },
        { id: 'val',   tipo: 'valvula_dupla_lac13', x: 944, y: 14,  props: { vnom: 220 } },
        { id: 'bom',   tipo: 'bomba_emicol_lac13',  x: 946, y: 150, props: { vnom: 220 } },
        { id: 'atu',   tipo: 'atuador_consul',      x: 920, y: 294, props: { vnom: 220 } },
        { id: 'ml',    tipo: 'motor_weg_lac13',     x: 924, y: 414, props: { vnom: 220 } }
      ],
      fios: [
        // Alimentação Rede 127V/220V Bivolt → Placa Potência AC2 (Fase) e AC1 (Neutro/Comum)
        { a: 'fonte.F', b: 'placa.AC2', cor: 'fase',   txt: 'Rede Fase → Placa BWL11 AC2 (linha chaveada pelos TRIACs)',
          pontos: [{ x: 196, y: 58 }, { x: 196, y: 210 }, { x: 656, y: 210 }, { x: 656, y: 176.4 }] },
        { a: 'fonte.N', b: 'placa.AC1', cor: 'neutro', txt: 'Rede Neutro → Placa BWL11 AC1 (Comum)',
          pontos: [{ x: 184, y: 103 }, { x: 184, y: 202 }, { x: 646, y: 202 }, { x: 646, y: 162.0 }] },

        // Microchave da Tampa em série com AC1 → TAM e Comum pós-Tampa de todas as cargas!
        { a: 'fonte.N', b: 'tampa.a',   cor: 'neutro', txt: 'AC1 Comum → Microchave da Tampa (Terminal A)',
          pontos: [{ x: 184, y: 103 }, { x: 184, y: 208 }, { x: 12, y: 208 }, { x: 12, y: 283.1 }] },
        { a: 'tampa.b', b: 'placa.TAM', cor: 'lilas',  txt: 'Retorno Microchave da Tampa → Placa BWL11 TAM',
          pontos: [{ x: 69.6, y: 344 }, { x: 208, y: 344 }, { x: 208, y: 218 }, { x: 668, y: 218 }, { x: 668, y: 90.0 }] },
        { a: 'tampa.b', b: 'val.COM_CLD', cor: 'lilas', txt: 'Comum pós-Tampa → Válvula Principal (N)',
          pontos: [{ x: 69.6, y: 344 }, { x: 208, y: 344 }, { x: 208, y: 598 }, { x: 1126, y: 598 }, { x: 1126, y: 140 }, { x: 926, y: 140 }, { x: 926, y: 88 }] },
        { a: 'val.COM_CLD', b: 'val.COM_SFT', cor: 'lilas', txt: 'Comum pós-Tampa → Válvula Amaciante (N)',
          pontos: [{ x: 926, y: 88 }, { x: 926, y: 140 }, { x: 1126, y: 140 }, { x: 1126, y: 88 }] },
        { a: 'bom.COM', b: 'val.COM_SFT', cor: 'lilas', txt: 'Comum pós-Tampa → Bomba Emicol (COM)',
          pontos: [{ x: 1126, y: 210 }, { x: 1126, y: 88 }] },
        { a: 'atu.b',   b: 'bom.COM',     cor: 'lilas', txt: 'Comum pós-Tampa → Atuador de Freio (B)',
          pontos: [{ x: 1070.9, y: 394 }, { x: 1126, y: 394 }, { x: 1126, y: 210 }] },
        { a: 'ml.COM',  b: 'atu.b',       cor: 'lilas', txt: 'Comum pós-Tampa → Motor WEG (COM)',
          pontos: [{ x: 904, y: 548 }, { x: 904, y: 598 }, { x: 1126, y: 598 }, { x: 1126, y: 394 }, { x: 1070.9, y: 394 }] },

        // Chicote Flat 8 vias: Placa Potência CN2 ↔ Placa Interface CN3 (Pino 1 Vermelho + Pinos 2..8 Brancos)
        { a: 'placa.CN2_1', b: 'iface.CN3_1', cor: 'fase',   txt: 'Chicote Flat CN2→CN3 (Via 1 • Vermelho)',
          pontos: [{ x: 423.2, y: 22 }, { x: 288, y: 22 }, { x: 288, y: 248 }, { x: 448.5, y: 248 }] },
        { a: 'placa.CN2_2', b: 'iface.CN3_2', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 2 • Branco)',
          pontos: [{ x: 430.4, y: 24.6 }, { x: 290.6, y: 24.6 }, { x: 290.6, y: 250.6 }, { x: 455.1, y: 250.6 }] },
        { a: 'placa.CN2_3', b: 'iface.CN3_3', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 3 • Branco)',
          pontos: [{ x: 437.6, y: 27.2 }, { x: 293.2, y: 27.2 }, { x: 293.2, y: 253.2 }, { x: 461.7, y: 253.2 }] },
        { a: 'placa.CN2_4', b: 'iface.CN3_4', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 4 • Branco)',
          pontos: [{ x: 444.8, y: 29.8 }, { x: 295.8, y: 29.8 }, { x: 295.8, y: 255.8 }, { x: 468.3, y: 255.8 }] },
        { a: 'placa.CN2_5', b: 'iface.CN3_5', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 5 • Branco)',
          pontos: [{ x: 452, y: 32.4 }, { x: 298.4, y: 32.4 }, { x: 298.4, y: 258.4 }, { x: 474.9, y: 258.4 }] },
        { a: 'placa.CN2_6', b: 'iface.CN3_6', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 6 • Branco)',
          pontos: [{ x: 459.2, y: 35 }, { x: 301, y: 35 }, { x: 301, y: 261 }, { x: 481.5, y: 261 }] },
        { a: 'placa.CN2_7', b: 'iface.CN3_7', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 7 • Branco)',
          pontos: [{ x: 466.4, y: 37.6 }, { x: 303.6, y: 37.6 }, { x: 303.6, y: 263.6 }, { x: 488.1, y: 263.6 }] },
        { a: 'placa.CN2_8', b: 'iface.CN3_8', cor: 'branco', txt: 'Chicote Flat CN2→CN3 (Via 8 • Branco)',
          pontos: [{ x: 473.6, y: 40.2 }, { x: 306.2, y: 40.2 }, { x: 306.2, y: 266.2 }, { x: 494.7, y: 266.2 }] },

        // Pressostato 3 Níveis → Placa Interface CN2 (conforme Diagrama Elétrico Pág. 5)
        { a: 'pres.C',  b: 'iface.CN2_C',  cor: 'azul',    txt: 'Pressostato Comum (C) → Interface CN2',
          pontos: [{ x: 63.3, y: 562 }, { x: 222, y: 562 }, { x: 222, y: 404 }, { x: 650, y: 404 }, { x: 650, y: 244 }, { x: 537.6, y: 244 }] },
        { a: 'pres.NF', b: 'iface.CN2_NF', cor: 'amarelo', txt: 'Pressostato Vazio (NF) → Interface CN2',
          pontos: [{ x: 80.8, y: 570 }, { x: 230, y: 570 }, { x: 230, y: 412 }, { x: 658, y: 412 }, { x: 658, y: 252 }, { x: 548.6, y: 252 }] },
        { a: 'pres.NA', b: 'iface.CN2_NA', cor: 'preto',   txt: 'Pressostato Cheio (NA) → Interface CN2',
          pontos: [{ x: 110.2, y: 578 }, { x: 238, y: 578 }, { x: 238, y: 420 }, { x: 666, y: 420 }, { x: 666, y: 260 }, { x: 559.6, y: 260 }] },

        // Saídas de Potência da Placa BWL11 → Cargas Reais
        { a: 'placa.VA1', b: 'val.CLD', cor: 'branco',  txt: 'Placa VA1 → Válvula Principal / Sabão',
          pontos: [{ x: 716, y: 147.6 }, { x: 716, y: 56 }] },
        { a: 'placa.VA2', b: 'val.SFT', cor: 'laranja', txt: 'Placa VA2 → Válvula Amaciante',
          pontos: [{ x: 704, y: 75.6 }, { x: 704, y: 8 }, { x: 1108, y: 8 }, { x: 1108, y: 56 }] },
        { a: 'placa.BOM', b: 'bom.PMP', cor: 'marrom',  txt: 'Placa BOM → Eletrobomba Emicol 34W',
          pontos: [{ x: 734, y: 133.2 }, { x: 734, y: 210 }] },
        { a: 'bom.PMP',   b: 'atu.a',   cor: 'marrom',  txt: 'Paralelo BOM: Eletrobomba → Atuador de Freio (A)',
          pontos: [{ x: 734, y: 210 }, { x: 734, y: 394 }, { x: 1052.3, y: 394 }] },
        { a: 'placa.MTH', b: 'ml.CW',   cor: 'fase',    txt: 'Placa MTH → Motor WEG Horário (CW)',
          pontos: [{ x: 760, y: 104.4 }, { x: 760, y: 574 }] },
        { a: 'placa.MAH', b: 'ml.CCW',  cor: 'retorno', txt: 'Placa MAH → Motor WEG Anti-Horário (CCW)',
          pontos: [{ x: 748, y: 118.8 }, { x: 748, y: 522 }] },
        { a: 'ml.CW',     b: 'cap.CAP_B', cor: 'fase',    txt: 'Capacitor 12 µF: Motor CW → CAP_B',
          pontos: [{ x: 760, y: 574 }, { x: 760, y: 432 }, { x: 489.6, y: 432 }] },
        { a: 'ml.CCW',    b: 'cap.CAP_A', cor: 'retorno', txt: 'Capacitor 12 µF: Motor CCW → CAP_A',
          pontos: [{ x: 748, y: 522 }, { x: 748, y: 440 }, { x: 458.4, y: 440 }] },
        { a: 'fonte.T',   b: 'ml.GND',    cor: 'terra',   txt: 'Terra PE (Verde): Rede T → Carcaça Motor WEG (GND)',
          pontos: [{ x: 168, y: 144 }, { x: 168, y: 608 }, { x: 1146, y: 608 }, { x: 1146, y: 556 }] }
      ],
      passos: ['1) Aperte ⚡ ENERGIZAR: todos os LEDs da Interface BWL11 piscam 2x (autoteste do Manual CP 3621500) e entram em Standby!',
               '2) Teste a Chave Rotativa (PROGRAMAS ↻), NÍVEL, TURBO e AMAC. na Interface verde e aperte INICIA/DESL!',
               '3) Acompanhe o ciclo: VA1 (Encher) → Pressostato (CN2) → Agitação (MTH/MAH) → VA2 (Amaciante) → BOM (Bomba//Atuador) → Centrifugação!',
               '4) Clique na Microchave da Tampa (abrir): corta TAM e o comum de todas as cargas, pausando a placa com ⚠ TAMPA ABERTA!'],
      dica: 'Na Brastemp BWL11 (CP 3621500), o Pressostato liga direto no CN2 da Placa Interface, e Bomba + Atuador trabalham em paralelo na saída BOM!' }
  ];

  var PECAS_LAVADORA = [
    { ico: '💧', nome: 'Válvula Dupla LAC13', tipo: 'valvula_dupla_lac13', props: { vnom: 220 } },
    { ico: '💧', nome: 'Válvula Simples (1 Via)', tipo: 'valvula_simples_cwh11', props: { vnom: 220 } },
    { ico: '🌀', nome: 'Bomba Emicol 34W',    tipo: 'bomba_emicol_lac13', props: { vnom: 220 } },
    { ico: '🦾', nome: 'Atuador LAC13',       tipo: 'atuador_lac13', props: { vnom: 220 } },
    { ico: '🦾', nome: 'Atuador Consul 220V', tipo: 'atuador_consul', props: { vnom: 220 } },
    { ico: '🎯', nome: 'Pressostato Emicol',  tipo: 'pressostato_emicol_lac13', props: { nivelSel: 2 } },
    { ico: '🎯', nome: 'Pressostato CWH12 (3P)', tipo: 'pressostato_cwh12', props: { nivelSel: 2 } },
    { ico: '🔒', nome: 'Trava DA072 LAC13',   tipo: 'trava_da072_lac13', props: {} },
    { ico: '🔒', nome: 'Microswitch Tampa V52', tipo: 'microswitch_tampa_cwh11', props: {} },
    { ico: '⚙️', nome: 'Motor WEG 1/4 CV',    tipo: 'motor_weg_lac13', props: { vnom: 220 } },
    { ico: '🔋', nome: 'Capacitor 12 µF LAC13', tipo: 'capacitor_12uf_lac13', props: { uF: 12 } },
    { ico: '🟨', nome: 'Placa CP 3631575',    tipo: 'placa_cp3631575', props: { jp1: false, jp3: false } },
    { ico: '🟩', nome: 'Placa Interface LAC13', tipo: 'placa_interface_lac13', props: {} },
    { ico: '🟢', nome: 'Placa Consul CWH12',  tipo: 'placa_cwh12', props: {} },
    { ico: '🟣', nome: 'Placa Consul CWH11',  tipo: 'placa_cwh11', props: {} },
    { ico: '🔵', nome: 'Placa Brastemp BWL11', tipo: 'placa_bwl11', props: {} },
    { ico: '🟩', nome: 'Interface BWL11',     tipo: 'placa_interface_bwl11', props: {} },
    { ico: '🔘', nome: 'Disjuntor 10 A',      tipo: 'disjuntor',   props: { In: 10 } },
    { ico: '🔘', nome: 'Disjuntor 16 A',      tipo: 'disjuntor',   props: { In: 16 } },
    { ico: '🎚️', nome: 'Chave de Teste',      tipo: 'interruptor', props: {} },
    { ico: '🔁', nome: 'Chave Inversora 3P',  tipo: 'threeway',    props: {} },
    { ico: '💡', nome: 'Lâmpada Teste 220V',  tipo: 'lampada',     props: { vnom: 220, P: 60 } },
    { ico: '🔵', nome: 'Barramento Neutro',   tipo: 'barramento',  props: { papel: 'neutro' } },
    { ico: '🟢', nome: 'Barramento Terra PE', tipo: 'barramento',  props: { papel: 'terra' } },
    { ico: '〰️', nome: 'Resistor 220 Ω',      tipo: 'resistor',    props: { valor: 220 } },
    { ico: '〰️', nome: 'Resistor 47 kΩ',      tipo: 'resistor',    props: { valor: 47000 } },
    { ico: '🔴', nome: 'LED Vermelho 5mm',    tipo: 'led_vermelho', props: { vf: 2.0, Pmax: 0.2 } },
    { ico: '🔘', nome: 'Botão Gangorra',      tipo: 'gangorra',    props: {} },
    { ico: '▶|', nome: 'Diodo 1N4007',        tipo: 'diodo_1n4007', props: { vf: 0.7, Imax: 1.0 } },
    { ico: '🔌', nome: 'Conector CN1 (5P)',   tipo: 'conector_cn1_lac13', props: {} },
    { ico: '🔌', nome: 'Conector CN2 (11P)',  tipo: 'conector_cn2_lac13', props: {} }
  ];

  root.BANCADA_PERFIS.lavadora = {
    titulo: '🧺 BANCADA VIRTUAL — MÁQUINA DE LAVAR (220 V)',
    sub: 'Testes reais de bancada em 220 V: Válvula, Eletrobomba, Atuador, Pressostato, Motor + Capacitor e Placa.',
    dicaLivre: 'Monte testes de bancada em 220 V com Motor 3 pinos + Capacitor 15 µF, Pressostato, Válvula, Bomba e Placa!',
    retornoPadrao: 'menu-curso.html',
    praticas: PRATICAS_LAVADORA,
    pecas: PECAS_LAVADORA
  };
})(typeof window !== 'undefined' ? window : globalThis);
