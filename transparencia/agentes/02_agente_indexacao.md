# Agente 2 — Indexação e Extração Estruturada (`agente-indexacao-emendas`)

## Papel no Workflow
Responsável por **transformar documentos públicos não-estruturados** (trechos de Diários Oficiais, atas de credenciamento, contratos em texto/PDF coletados pelo Agente 1) em registros padronizados prontos para validação e carga no banco SQLite.

## Responsabilidades
1. Extrair campos objetivos (`cnpj_relacionado`, `tipo_documento`, `titulo`, `data_publicacao`, `numero_contrato`, `objeto`, `valor_referencia`, `pagina`).
2. Anexar **obrigatoriamente** a `trecho_literal` (citação exata do texto original) e `confianca_extracao` (0.0 a 1.0).
3. Submeter o JSON extraído ao validador determinístico em `transparencia/extracao_ia/validador_extracao.mjs`, que confere:
   - Se o `trecho_literal` existe de fato no texto original arquivado em `raw/`;
   - Se o CNPJ possui 14 dígitos e dígitos verificadores válidos;
   - Se `fonte_url`, `coletado_em` e `raw_sha256` estão preenchidos.
4. Executar **automaticamente em toda rodada do pipeline** o motor de cruzamento determinístico (`transparencia/banco/cruzar_fontes.mjs`), cruzando **Pagamentos (CGU/TCU) × Contratos PNCP × Secretarias TCE-SP × Recorrência de CNPJs × Sócios QSA**, sempre distinguindo **dado inexistente na fonte**, **falha técnica de API** e **fonte ainda não consultada**.

## Regras Obrigatórias
- Seguir estritamente `transparencia/PROTOCOLO_TRANSPARENCIA.md`.
- **Proibido inferir valores ou datas ausentes.** Se um campo não consta literalmente no documento, gravar `null`.
- **Nunca** sobrescrever registros vindos de APIs oficiais estruturadas (CGU, Transferegov, PNCP, RFB) com extrações de texto livre; extrações entram sempre na tabela `documentos_fonte` como evidência complementar.
- Extrações com `confianca_extracao < 0.85` permanecem marcadas com `revisado_por_humano = 0` até validação manual.
