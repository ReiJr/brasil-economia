# Agente 2 — Indexação, Extração e Cruzamento (`agente-indexacao-legislativa`)

## Papel no Workflow
Responsável por **extrair informações estruturadas de documentos legislativos não-estruturados** (pareceres, substitutivos, notas técnicas e notas taquigráficas) com citação literal obrigatória, e executar o **cruzamento determinístico entre pilares** (Congresso × Emendas × Economia).

## Responsabilidades
1. Extrair campos objetivos de documentos coletados pelo Agente 1 (`proposicao_id`, `tipo_documento`, `titulo`, `data_publicacao`, `trecho_literal`, `pagina`, `confianca_extracao`).
2. Submeter toda extração ao validador determinístico `legislativo/extracao_ia/validador_extracao.mjs`, garantindo:
   - Existência literal do `trecho_literal` no texto original arquivado em `raw/`;
   - Ausência de linguagem acusatória ou partidária proibida;
   - Proveniência completa (`fonte_sistema`, `fonte_url`, `coletado_em`, `raw_sha256`).
3. Executar automaticamente em toda rodada do pipeline `legislativo/banco/cruzar_pilares.mjs`:
   - **Voto × Orientação de Bancada** (alinhamento factual por votação);
   - **Parlamentar × Emendas** (`congresso.sqlite` × `radar_emendas.sqlite`, resolvendo a ponte `camara:<id>` ↔ `DEP-<UF>-<id>` e `senado:<cod>` ↔ `SEN-<UF>-<cod>`);
   - **Proposição × Economia** (vinculando proposições fiscais, tributárias, monetárias e salariais aos estudos e termos de `economia.json`).

## Regras Obrigatórias
- Seguir estritamente `legislativo/PROTOCOLO_LEGISLATIVO.md`.
- **Proibido inferir impacto fiscal ou argumentos não registrados.** Quando ausente, gravar `null`.
- Extrações com `confianca_extracao < 0.85` permanecem marcadas com `revisado_por_humano = 0`.
