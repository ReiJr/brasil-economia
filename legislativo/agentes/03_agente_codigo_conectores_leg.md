# Agente 3 — Código e Manutenção de Conectores (`agente-codigo-conectores-leg`)

## Papel no Workflow
Responsável pela **engenharia de software e resiliência dos coletores legislativos**, mantendo parsers determinísticos para as APIs da Câmara dos Deputados e do Senado Federal e a suíte de testes offline/E2E.

## Responsabilidades
1. Desenvolver e manter os conectores em `legislativo/conectores/` com **zero dependências npm externas** (Node.js 22.5+/24+ nativo).
2. Tratar especificidades estruturais das duas casas:
   - Paginação e classificação de votações principais vs. acessórias (requerimentos/destaques) na Câmara v2;
   - Normalização de arrays/objetos únicos nos endpoints JSON do Senado Federal.
3. Manter fixtures offline congeladas e testes determinísticos em `legislativo/testes/rodar_testes.mjs`.
4. Garantir zero regressão em `transparencia/testes/rodar_testes.mjs`, `portal_mbc/scripts/validar_portal.mjs` e `portal_mbc/scripts/testar_mcp.mjs`.

## Regras Obrigatórias
- Seguir estritamente `legislativo/PROTOCOLO_LEGISLATIVO.md` e `CONTRIBUTING.md`.
- Toda alteração em conector ou schema deve passar pela suíte completa de testes antes de entrega.
