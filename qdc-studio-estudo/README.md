# Estudo REA — Editor QDC Modular (`casa-basica`)

Reconstrução modular e comentada, para fins de estudo técnico de arquitetura front-end, inspirada no layout e no fluxo do modelo **`casa-basica`** (`?modelo=casa-basica`) do QDG Studio.

## Estrutura de Arquivos

```text
qdc-studio-estudo/
├── index.html                  # Shell HTML5 (5 zonas: Topbar, Subbar, Banner, Workspace, Modais)
├── styles.css                  # Tema CAD claro em CSS Grid/Flexbox, sem dependências externas
├── README.md                   # Documentação da arquitetura e do modelo de dados
└── js/
    ├── model-casa-basica.js    # Estado inicial JSON (?modelo=casa-basica) e biblioteca de peças
    ├── simulation-engine.js    # Motor elétrico puro (kW, correntes F1/F2, FP, NBR 5410)
    ├── canvas-renderer.js      # Renderizador SVG (Vista 2D realista, Unifilar NBR 5410 e Ambos)
    ├── ui-panels.js            # Biblioteca filtrável, Inspetor, Verificação NBR 5410 e Orçamento
    └── app.js                  # Estado reativo unidirecional, pilha de Undo e Pan/Zoom
```

## Estrutura de Dados do Modelo `casa-basica`

```json
{
  "slug": "casa-basica",
  "titulo": "Casa básica · 1 quarto",
  "quadro": { "nome": "QDG · Casa básica", "modelo": "Steck Ouro Box · 271 × 325 mm", "tensaoV": 220, "fases": 2 },
  "estruturas": {
    "padrao":   { "x": 42,  "y": 44,  "w": 120, "h": 244 },
    "passagem": { "x": 248, "y": 122, "w": 96,  "h": 92  },
    "qdg":      { "x": 274, "y": 284, "w": 230, "h": 316 }
  },
  "protecoes": [
    { "id": "dj_geral", "tipo": "disjuntor", "polos": 2, "In": 40, "ligado": true },
    { "id": "dps_1",    "tipo": "dps",       "polos": 1, "vnom": 275, "ok": true },
    { "id": "dps_2",    "tipo": "dps",       "polos": 1, "vnom": 275, "ok": true },
    { "id": "dr_geral", "tipo": "dr",        "polos": 2, "In": 40, "sensMa": 30, "ligado": true }
  ],
  "circuitos": [
    { "id": "C01", "nome": "Iluminação",              "fase": "F1", "In": 10, "caboMm2": 1.5, "potenciaW": 120,  "ligado": true  },
    { "id": "C02", "nome": "Tomadas sala e quarto",   "fase": "F2", "In": 16, "caboMm2": 2.5, "potenciaW": 850,  "ligado": true  },
    { "id": "C03", "nome": "Tomadas cozinha",         "fase": "F1", "In": 20, "caboMm2": 2.5, "potenciaW": 2500, "ligado": true  },
    { "id": "C04", "nome": "Tomadas área de serviço", "fase": "F2", "In": 20, "caboMm2": 2.5, "potenciaW": 0,    "ligado": false },
    { "id": "C05", "nome": "Chuveiro elétrico",       "fase": "F1", "In": 32, "caboMm2": 6.0, "potenciaW": 5500, "ligado": false }
  ]
}
```

## Como Abrir
Basta abrir `index.html?modelo=casa-basica` diretamente no navegador (ou via `http://localhost:8000/qdc-studio-estudo/index.html?modelo=casa-basica`).
