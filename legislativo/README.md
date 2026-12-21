# Módulo Dia Legislativo Federal (`legislativo/`)

Módulo consultivo, aberto, apartidário e auditável do **Movimento Brasil Conhece (MBC)** para acompanhar o **Congresso Nacional** (Câmara dos Deputados e Senado Federal): pautas do plenário, votações nominais, orientações de bancada, lacunas de transparência legislativa e cruzamento direto com **Emendas Parlamentares** e **Economia**.

> Leia o protocolo obrigatório antes de contribuir: [`PROTOCOLO_LEGISLATIVO.md`](PROTOCOLO_LEGISLATIVO.md).

## Pré-requisitos
- **Node.js 22.5+ / 24+** (usa `node:sqlite`, `fetch` e `node:crypto` nativos — **zero dependências npm externas**).
- Nenhuma chave de API é necessária: as APIs oficiais da **Câmara dos Deputados (v2)** e do **Senado Federal (Dados Abertos)** são públicas e abertas.

## Fluxo de Execução (1 comando por etapa)

1. **(Com internet) Coletar dados oficiais da Câmara e do Senado (janela configurável):**
   ```bash
   node legislativo/conectores/coletar_dia_legislativo.mjs --dias=45
   ```
2. **Rodar o pipeline determinístico completo (SQLite → Cruzamentos → Lacunas & LAI → Bundle Web):**
   ```bash
   node legislativo/rodar_pipeline.mjs
   ```
3. **Recompilar o Portal MBC unificado (`dist/mbc/` + API v1 + MCP):**
   ```bash
   node portal_mbc/scripts/build_portal.mjs
   ```
4. **Rodar toda a suíte de testes e validações:**
   ```bash
   node legislativo/testes/rodar_testes.mjs
   node saidas/congresso_web/validar_congresso.js
   node portal_mbc/scripts/validar_portal.mjs
   node portal_mbc/scripts/testar_mcp.mjs
   ```

## Arquitetura dos 5 Agentes (`legislativo/agentes/`)
- `01_agente_busca_legislativa.md` — Coleta determinística na Câmara/Senado e descoberta de pareceres/atas.
- `02_agente_indexacao_legislativa.md` — Extração estruturada de pareceres/atas com citação literal obrigatória + cruzamento cross-pilar.
- `03_agente_codigo_conectores_leg.md` — Engenharia e manutenção de conectores, fixtures offline e testes.
- `04_agente_lacunas_legislativas.md` — Detector de lacunas objetivas de transparência legislativa e minutas LAI (e-SIC Câmara/Senado).
- `05_agente_publicacao_congresso.md` — Compilação do portal web estático (`saidas/congresso_web/`), integração ao Portal MBC e tools MCP.
