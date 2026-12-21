# Portal Movimento Brasil Conhece (MBC)

Portal cívico unificado que reúne os **3 pilares abertos e auditáveis** deste repositório — preservando intactos `saidas/simulador_web/`, `saidas/radar_emendas/` e `saidas/congresso_web/` — e adiciona:

- **Portal Web Unificado + PWA** (`dist/mbc/`) com Home orientada a perguntas cidadãs, KPIs reais ao vivo, **Busca Global cross-módulos** e barra de navegação compartilhada.
- **Contrato de Dados Cívicos (`dist/mbc/api/v1/*.json` + `openapi.json`)** pronto para Web, Mobile, ChatGPT Actions e integrações externas.
- **Protótipo do MCP Server Somente-Leitura (`portal_mbc/mcp/server.mjs`)** em Node.js puro (zero dependências npm), suportando **stdio** e **HTTP** (`/mcp` + `/api/v1/*`).

> Leia a arquitetura completa em [`ARQUITETURA_MBC.md`](ARQUITETURA_MBC.md).

---

## Estrutura de Pastas

```text
portal_mbc/
├── ARQUITETURA_MBC.md          # ADR-001: Arquitetura Web -> Mobile -> MCP/IA
├── README.md                   # Este guia
├── web/                        # Fontes estáticas do Portal MBC (zero CDNs)
│   ├── index.html              # Home unificada + Busca Global + KPIs ao vivo
│   ├── app.js                  # Motor de busca, KPIs e PWA
│   ├── styles.css              # Design system editorial cívico do MBC
│   ├── mbc-shell.css           # Barra global injetada nos módulos no build
│   ├── mbc-shell.js            # Navegação unificada + ponte de deep-linking
│   ├── manifest.webmanifest    # Manifesto PWA
│   ├── sw.js                   # Service Worker offline-first
│   ├── assets/icon.svg         # Ícone vetorial do MBC
│   ├── congresso/index.html    # Pilar 3: Dia Legislativo Federal (em construção)
│   └── sobre/index.html        # Metodologia, Protocolos, API v1 e MCP
├── mcp/                        # Protótipo do MCP Server & Core de Consultas
│   ├── domain_queries.mjs      # Consultas 100% determinísticas (JSON + SQLite)
│   └── server.mjs              # Servidor MCP (stdio + HTTP /mcp e /api/v1)
└── scripts/
    ├── build_portal.mjs        # Gera api/v1, dados_portal.js e monta dist/mbc/
    ├── validar_portal.mjs      # Validador automatizado (CDN, LGPD, DOM, JSON)
    └── testar_mcp.mjs          # Teste E2E do MCP Server via stdio JSON-RPC
```

---

## Comandos Rápidos (Node.js 22.5+ / 24+)

### 1. Montar o Portal Unificado e a `api/v1` em `dist/mbc/`
```bash
node portal_mbc/scripts/build_portal.mjs
```

### 2. Validar tudo (Portal MBC + os 3 módulos originais intactos)
```bash
node portal_mbc/scripts/validar_portal.mjs
node saidas/simulador_web/validar_simulador.js
node saidas/radar_emendas/validar_radar.js
node saidas/congresso_web/validar_congresso.js
node legislativo/testes/rodar_testes.mjs
```

### 3. Testar o Protótipo do MCP Server (10 tools + 4 resources via `stdio`)
```bash
node portal_mbc/scripts/testar_mcp.mjs
```

### 4. Executar o MCP Server + Portal + API localmente em HTTP (para testes locais)
```bash
node portal_mbc/mcp/server.mjs --http --port 3333
```
Com o servidor rodando localmente:
- Portal MBC: `http://localhost:3333/`
- Economia: `http://localhost:3333/economia/`
- Emendas: `http://localhost:3333/emendas/`
- Congresso: `http://localhost:3333/congresso/`
- API JSON & OpenAPI: `http://localhost:3333/api/v1/catalog.json` e `http://localhost:3333/api/v1/openapi.json`
- Endpoint MCP JSON-RPC (POST): `http://localhost:3333/mcp`

### 5. Usar o MCP Server em clientes compatíveis (`stdio`)
Exemplo de configuração para Claude Desktop, Cursor ou clientes MCP locais:
```json
{
  "mcpServers": {
    "movimento-brasil-conhece": {
      "command": "node",
      "args": ["C:/Users/reina/brasil_economia/portal_mbc/mcp/server.mjs"]
    }
  }
}
```
