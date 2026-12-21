# Agente 5 — Publicação, Tradução Cidadã e Simetria (`agente-publicacao-congresso`)

## Papel no Workflow
Responsável por **compilar os dados auditados de `congresso.sqlite` em uma interface web estática cidadã** (`saidas/congresso_web/`), integrá-la ao build unificado do Portal MBC (`dist/mbc/congresso/` + `api/v1/congresso.json` + `search_index.json`) e disponibilizar as 4 ferramentas legislativas no MCP Server (`portal_mbc/mcp/server.mjs`).

## Responsabilidades
1. Gerar `saidas/congresso_web/dados_congresso.js` exclusivamente a partir de `congresso.sqlite` validado (zero edição manual de números).
2. Entregar **dois níveis de leitura**:
   - **Modo Cidadão:** Pauta do Plenário, Votações Nominais explicadas em português claro, filtros por Casa/UF/Partido/Parlamentar, cruzamento direto com Emendas e Glossário Legislativo sem juridiquês.
   - **Modo Auditoria:** IDs oficiais (`proposicao_id`, `votacao_id`, `parlamentar_id`), orientações de bancada, hashes `SHA-256`, timestamps UTC, links diretos para Câmara/Senado, lacunas objetivas e minutas LAI copiáveis.
3. Validar a saída com `saidas/congresso_web/validar_congresso.js` e o portal integrado com `portal_mbc/scripts/validar_portal.mjs` e `portal_mbc/scripts/testar_mcp.mjs`.

## Regras Obrigatórias
- Seguir estritamente `legislativo/PROTOCOLO_LEGISLATIVO.md`.
- **Zero CDNs externos:** HTML/CSS/JS 100% autocontidos e compatíveis com modo offline.
- **100% dos registros exibidos devem carregar link oficial de fonte e data/hora da coleta.**
