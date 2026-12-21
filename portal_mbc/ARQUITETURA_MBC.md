# Arquitetura do Movimento Brasil Conhece (MBC)

> **Documento de Arquitetura (ADR-001)** — Portal Cívico Unificado para Educação Econômica, Rastreabilidade de Emendas Parlamentares e Dia Legislativo Federal.
>
> **Status:** Aprovado para MVP (Fase 1) · **Escopo:** Web/PWA → Mobile → API/MCP (ChatGPT, Claude e Assistentes Gemini/Android)

---

## 1. Visão e Princípios Inegociáveis

O **Movimento Brasil Conhece (MBC)** unifica projetos cívicos independentes sob uma experiência única, aberta, apartidária e verificável. Toda evolução técnica do portal deve obedecer aos dois protocolos já estabelecidos neste repositório:

1. **Protocolo Metodológico Anti-Viés** (`PROTOCOLO_METODOLOGICO.md`): separação estrita entre *Fato Empírico*, *Premissa Teórica* e *Interpretação*; simetria (*steelmanning*) entre escolas econômicas rivais.
2. **Protocolo de Transparência e Não-Acusação** (`transparencia/PROTOCOLO_TRANSPARENCIA.md`): caráter estritamente consultivo, proveniência obrigatória (`fonte_sistema`, `fonte_url`, `coletado_em`, `raw_sha256`), respeito à LGPD e separação rígida entre **núcleo determinístico** (código/SQLite) e **camada de IA** (linguagem natural).
3. **Zero Dependências Frágeis e Offline-First no MVP:** frontends leves, rápidos em conexões móveis 4G, sem CDNs externos e validáveis por CI determinístico.
4. **Dois Níveis de Leitura em Todos os Pilares:** *Modo Cidadão* (linguagem clara, sem jargões) e *Modo Aprofundado/Auditoria* (dados brutos, equações, hashes `SHA-256`, downloads CSV/JSON).

---

## 2. Arquitetura em Camadas (Web → Mobile → MCP/IA)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  FONTES OFICIAIS PRIMÁRIAS                                               │
│  BCB SGS/Olinda · IBGE SIDRA · Tesouro RTN · BIS/FMI/WDI/PWT             │
│  CGU · Transferegov · TCU · PNCP · Receita/BrasilAPI · TCE-SP · QD       │
│  [Fase 2] Câmara dos Deputados (Dados Abertos) · Senado Federal          │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  CAMADA 1 — PIPELINES DETERMINÍSTICOS (desacoplados por vertical)        │
│  • Economia    (Python)      -> dados/processed/ + dados_simulador.*     │
│  • Emendas     (Node+SQLite) -> radar_emendas.sqlite + dados_radar.js    │
│  • Legislativo (Fase 2)      -> legislativo.sqlite + dados_congresso.js  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  CAMADA 2 — CONTRATO ÚNICO "MBC CIVIC DATA" (dist/mbc/api/v1/*.json)     │
│  • catalog.json       (catálogo de pilares, versões e protocolos)        │
│  • resumo.json        (KPIs consolidados ao vivo de cada pilar)          │
│  • economia.json      (indicadores macro, estudos, 38 termos glossário)  │
│  • emendas.json       (resumo, UFs, bancada, lacunas, 12 termos)         │
│  • congresso.json     (roadmap e contrato do Dia Legislativo Federal)    │
│  • search_index.json  (índice global unificado com deep-links)           │
│  • openapi.json       (especificação OpenAPI 3.1 para API/ChatGPT)       │
└──────────────────┬───────────────────────────────────┬───────────────────┘
                   ▼                                   ▼
┌────────────────────────────────────┐  ┌──────────────────────────────────┐
│  CAMADA 3A — EXPERIÊNCIA CIDADÃ    │  │  CAMADA 3B — CORE DE CONSULTAS   │
│                                    │  │  (portal_mbc/mcp/domain_queries) │
│  Portal Web MBC + PWA (dist/mbc/)  │  │                                  │
│  ├── /              (Hub + Busca)  │  │  Adaptador 1: MCP Server         │
│  ├── /economia/     (Simulador)    │  │  • stdio (local/IDEs/Claude)     │
│  ├── /emendas/      (Radar)        │  │  • Streamable HTTP (ChatGPT/Web) │
│  ├── /congresso/    (Pilar 3)      │  │                                  │
│  └── /sobre/        (API & MCP)    │  │  Adaptador 2: REST API /api/v1   │
│                                    │  │  • Mobile (Capacitor / Expo)     │
│  Fase 2 Mobile:                    │  │  • ChatGPT OpenAPI Actions       │
│  • PWA instalável (já no MVP)      │  │  • Assistente Gemini (function   │
│  • Capacitor ou React Native/Expo  │  │    calling sobre as mesmas tools)│
└────────────────────────────────────┘  └──────────────────────────────────┘
```

---

## 3. Decisão Arquitetural: Por que "Portal Shell + Build Unificado (`dist/mbc`)"?

### Problema
O repositório já possui duas aplicações maduras, testadas e independentes:
- `saidas/simulador_web/` (Simulador Macroeconômico 1989–2036)
- `saidas/radar_emendas/` (Radar Consultivo de Emendas 2024–2026)

### Decisão
- **Preservar 100% intactos** `saidas/simulador_web/` e `saidas/radar_emendas/` (nenhuma reescrita arriscada, zero quebra nos validadores e fluxos existentes).
- Criar `portal_mbc/` com o código-fonte do Hub, design system cívico, scripts de build/validação e o protótipo do MCP Server.
- O script `node portal_mbc/scripts/build_portal.mjs` compila o artefato unificado em `dist/mbc/`, copiando os dois módulos para `/economia/` e `/emendas/` e injetando de forma não-invasiva a **barra global do MBC** (`mbc-shell.css` + `mbc-shell.js`) e a **ponte de deep-linking** (permitindo que a Busca Global da Home abra diretamente abas, municípios, parlamentares ou termos filtrados dentro de cada módulo).

### Consequências
- **Positivas:** entrega rápida do MVP, manutenção isolada por vertical, evolução incremental (*Strangler Fig Pattern*), compatibilidade total com `file://` e qualquer hospedagem estática futura.
- **Trade-off controlado:** quando uma vertical precisar de renderização dinâmica ou tempo real (ex.: votações ao vivo no Congresso), apenas essa vertical evoluirá para backend/SSR mantendo o mesmo contrato `api/v1` e a mesma barra do MBC.

---

## 4. Entidades Canônicas Compartilhadas (Preparação para o Dia Legislativo)

Para que o futuro pilar **Dia Legislativo Federal** se conecte diretamente a **Emendas** e **Economia** sem duplicidade de cadastros, o MBC adota chaves canônicas únicas:

| Entidade | Chave Canônica | Padrão Oficial | Uso Cruzado entre Pilares |
| :--- | :--- | :--- | :--- |
| **Parlamentar** | `parlamentar_id` | `camara:<id_camara>` / `senado:<codigo_senador>` | Cruza **votações nominais** (Congresso) + **emendas indicadas** (Emendas) + **bancada/partido** |
| **Município** | `municipio_ibge` | Código IBGE de 7 dígitos (ex.: `3550308`) | Cruza **emendas recebidas** + **despesas TCE** + **contratos PNCP** |
| **Proposição** *(Fase 2)* | `proposicao_id` | `camara_prop:<id>` / `senado_mat:<codigo>` | Liga PL/PEC/MP às votações, relatores e impacto fiscal/econômico |
| **Proveniência** | `proveniencia` | `{ fonte_sistema, fonte_url, coletado_em, raw_sha256 }` | Obrigatória em toda resposta da API e de toda tool do MCP Server |

---

## 5. Estratégia Multi-Canal: Web, Mobile, ChatGPT e Gemini no Android

### 5.1 Web & PWA (MVP — Pronto Agora)
- Portal responsivo + `manifest.webmanifest` + Service Worker (`sw.js`) com cache offline leve.
- O cidadão já pode adicionar o MBC à tela inicial do Android/iOS como aplicativo.

### 5.2 Mobile (Fase 2)
- **Caminho A — Capacitor (mais rápido):** empacota `dist/mbc/` com plugins nativos (notificações push de votações/emendas da cidade, compartilhamento nativo, Android App Actions).
- **Caminho B — React Native / Expo (experiência nativa completa):** consome diretamente `/api/v1/*` e o backend de consultas sem reescrever regras de negócio.

### 5.3 MCP Server & Assistentes de IA (ChatGPT, Claude e Gemini/Android)
Uma única biblioteca determinística (`portal_mbc/mcp/domain_queries.mjs`) alimenta:
- **MCP Server (`portal_mbc/mcp/server.mjs`):**
  - Modo `stdio` para uso local em clientes MCP (Claude Desktop, IDEs, agentes locais).
  - Modo `--http` (Streamable HTTP JSON-RPC 2.0 em `/mcp` + REST em `/api/v1/*`) pronto para publicação remota em **ChatGPT (MCP Connectors / Apps)** e **OpenAPI Actions**.
- **Integração com Gemini no Android:**
  - Como o app padrão do Gemini no Android ainda não libera servidores MCP customizados de terceiros para o público geral, a arquitetura prevê dois pontos de contato complementares:
    1. **Assistente MBC embarcado (Web/PWA e App Android):** usando a **Gemini API** com *function calling* apontando exatamente para as mesmas 6 ferramentas determinísticas de `domain_queries.mjs` (sempre citando fonte oficial e respeitando o Protocolo de Não-Acusação).
    2. **Android App Actions / App Functions (no App Mobile):** permite ao usuário dizer *"Ok Google, ver emendas de Osasco no Brasil Conhece"* e abrir diretamente a tela filtrada.

---

## 6. Roadmap do Pilar 3 — Dia Legislativo Federal (`legislativo/`)

Seguindo o mesmo desenho de `transparencia/`:
- **Fontes Oficiais:**
  - API Dados Abertos da Câmara dos Deputados (`https://dadosabertos.camara.leg.br/api/v2/`) — `/eventos`, `/votacoes`, `/votacoes/{id}/votos`, `/proposicoes`, `/deputados`
  - API Dados Abertos do Senado Federal (`https://legis.senado.leg.br/dadosabertos/`) — pauta do plenário, matérias, votações nominais e senadores
- **Banco Determinístico:** `legislativo/dados/processed/congresso.sqlite` com tabelas `sessoes_plenarias`, `proposicoes`, `votacoes`, `votos_parlamentares` (FK lógica para `parlamentar_id`) e `resumos_cidadaos` (com citação literal obrigatória da ementa oficial).
- **Novas Tools MCP previstas:** `mbc_pauta_congresso_hoje`, `mbc_votacoes_recentes`, `mbc_como_votou_parlamentar`.
