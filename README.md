# Academia Clautec — Plataforma Multi-Cursos Mobile (PWA)

Aplicativo web progressivo (PWA) leve e instalável para celular, derivado da plataforma educacional **Academia Clautec** (sem mídias pesadas de vídeo/áudio/imagens — apenas ~3,5 MB no total, com suporte offline).

- **App publicado (HTTPS / PWA):** https://claudio2556.github.io/academia-clautec-mobile/
- **Repositório:** https://github.com/Claudio2556/academia-clautec-mobile

---

## Stack & Arquitetura
- **100% Vanilla HTML5 + CSS3 + JavaScript** (zero build, zero dependências externas, roda diretamente em qualquer servidor estático ou GitHub Pages).
- **PWA Instalável & Offline:**
  - `manifest.json` — metadados do app, ícones (`icons/`) e modo `standalone`.
  - `sw.js` — Service Worker com cache offline (network-first para HTML, cache-first com revalidação para CSS/JS/ícones).
- **Camada Mobile Centralizada:**
  - `mobile-core.css` — adaptação responsiva, layout touch, remoção de controles exclusivos de Smart TV/USB e barras fixas de navegação.
  - `mobile-core.js` — registro do Service Worker, botão de instalação PWA, swipe entre tópicos das aulas, proteção contra imagens/áudios ausentes e helpers de orientação.

---

## Mapa dos Módulos e Arquivos Principais

### 1. Hub e Navegação
- `index.html` — Hub principal com acesso aos 4 cursos, ferramentas compartilhadas e botão **Sair do App**.
- `menu-curso.html` / `menu-aulas.html` / `menu-lavadora.html` — Menus do Curso 01 (Máquina de Lavar).
- `cursos/eletrica/menu.html` / `cursos/eletrica/menu-aulas.html` — Menus do Curso 03 (Eletricista Residencial).
- `cursos/microondas/menu.html` / `cursos/ar-condicionado/menu.html` — Estrutura pronta dos Cursos 02 e 04.

### 2. Motor de Aulas (20 aulas)
- `aulas-engine.js` + `aulas-base.css` — Motor compartilhado que renderiza os tópicos (Manhã/Tarde), cards de conteúdo, dicas do instrutor e navegação por toque/swipe.
- `aula-1.html` .. `aula-10.html` — 10 aulas de Máquina de Lavar (80h).
- `cursos/eletrica/aula-1.html` .. `aula-10.html` — 10 aulas de Eletricista Residencial (80h).

### 3. Avaliações & Quiz Master
- `avaliacao-tv.html` — Quiz interativo (estilo Show do Milhão) adaptado para 1 coluna no celular, usando síntese de voz nativa do navegador (`speechSynthesis`).
- `banco_questoes_tv.js`, `banco_eletrica.js`, `cursos/eletrica/banco_questoes_eletrica.js` — Bancos de questões.

### 4. Simuladores Interativos (100% vetoriais/HTML/JS)
- **Bancada Virtual Elétrica & Lavadora:** `bancada-eletrica.html`, `bancada-ui.js`, `bancada-motor.js`, `bancada-lavadora.js`, `bancada-recursos-avancados.js`, módulos de componentes (`*-modulo.js`), `demanda-nbr5410.js`, `planta-demanda.js`, `prancha-qdc-pro.js`, `padrao-enel-ce-modulos.js` e `qdc-studio-estudo/`.
  - No celular, ao entrar em *Montar na Hora* / *Ver Montado*, tenta travar automaticamente em tela cheia horizontal (`screen.orientation.lock('landscape')`).
- **Ciclo e Defeitos da Lavadora:** `maquina-lavar.html`, `defeito-nao-liga.html`, `defeito-nao-enche.html`, `defeito-nao-lava.html` (`render_nao_lava.js`), `defeito-nao-centrifuga.html`, `defeito-transbordando.html`.
- **Ferramentas Compartilhadas:** `multimetro.html`, `simulador-precificacao.html`, `calculadora_global.js`, `relogio_cronometro.js`.

---

## Como Rodar Localmente
Basta servir a pasta com qualquer servidor HTTP estático (não requer `npm install` nem compilação):

```bash
python -m http.server 8095
```
Acesse `http://localhost:8095`.

## Como Atualizar a Versão Publicada

### Estado atual das versões
- `hub-abertura.css?v=5` e `hub-abertura.js?v=5`
- `mobile-core.css?v=11`
- `mobile-core.js?v=12`
- `sw.js` → `CACHE_NAME = 'clautec-mobile-v16'` (88 arquivos pré-cacheados, ~3,58 MB)

### Regras de cache e versionamento
1. **Alterou CSS ou JS compartilhado** (`hub-abertura.*`, `mobile-core.*`, `aulas-engine.js`, etc.):
   - Suba o `?v=` dele em **todos os HTMLs** que o carregam;
   - Atualize o mesmo `?v=` dentro de `CORE_ASSETS` no `sw.js`;
   - Incremente `CACHE_NAME` no `sw.js` (`v16` → `v17`, etc.) — sempre juntos, para o celular não ficar com cache antigo.
2. **Alterou apenas HTML:** não precisa subir `CACHE_NAME` (o Service Worker usa estratégia *network-first* para HTML, então quem abrir online já recebe a página nova).
3. **Adicionou caminho novo em `CORE_ASSETS` (`sw.js`):** confirme antes que o arquivo existe em disco no caminho exato — um único caminho inexistente pode falhar a instalação do cache.
4. **Envie para o GitHub:**
   ```bash
   git add -A
   git commit -m "Descricao da melhoria"
   git push origin main
   ```
   O GitHub Pages publica automaticamente em ~1 minuto.
5. **Teste offline obrigatório após grandes mudanças:** instale o app no celular (ou atualize), ative o **Modo Avião** e abra o Hub, uma aula, um quiz e a **Bancada Virtual** para confirmar funcionamento sem internet.
