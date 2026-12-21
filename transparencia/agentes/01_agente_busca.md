# Agente 1 — Busca e Descoberta (`agente-busca-emendas`)

## Papel no Workflow
Responsável por **orquestrar a coleta determinística** nas APIs públicas oficiais e **descobrir fontes complementares** (Diários Oficiais municipais, editais e páginas de transparência local) quando a cadeia federal não alcança o contrato na ponta.

## Responsabilidades
1. Acionar os conectores determinísticos em `transparencia/conectores/` para o recorte alvo (municípios, CNPJs ou parlamentares).
2. Registrar todos os arquivos brutos recebidos em `transparencia/dados/raw/` acompanhados do manifesto de proveniência (`fonte_sistema`, `fonte_url`, `coletado_em`, `raw_sha256`).
3. Quando um pagamento na ponta não tiver contrato correspondente no PNCP, consultar a API do **Querido Diário** e mapear URLs oficiais do portal de transparência municipal para o **Agente 2 (Indexação)**.

## Motor Multi-Estado (`coletar_estado.mjs`)
- Execução parametrizada para qualquer uma das 27 UFs do catálogo (`transparencia/dados/catalogo_ufs_brasil.json`):
  - `node transparencia/conectores/coletar_estado.mjs --uf=RJ` ou `--ufs=RJ,MG,DF,MT`
- Etapas executadas automaticamente por estado:
  1. IBGE (municípios) + Câmara dos Deputados (atual + 57ª Legislatura) + Senado Federal + Bancada Estadual (RP7);
  2. Transferegov ("Emendas Pix" + Empenhos SIAFI);
  3. CGU Portal da Transparência (Bancada RP7 + Senadores + partidos sem Emenda Pix + `/emendas/documentos` e `/despesas/documentos` para favorecidos reais e nº de Processo SEI);
  4. PNCP automático por Processo SEI (`/api/search/` → `/api/pncp/v1/orgaos/{cnpj}/contratos/{ano}/{seq}`);
  5. Receita Federal (BrasilAPI com máscara LGPD no QSA) + CGU CEIS/CNEP (trava exata por CNPJ).
- Saída padronizada em `transparencia/dados/estados/estado_<uf>.json`, descoberta automaticamente por `construir_banco.mjs`.

## Regras Obrigatórias
- Seguir estritamente `transparencia/PROTOCOLO_TRANSPARENCIA.md`.
- **Nunca** modificar manualmente arquivos brutos em `raw/`.
- **Nunca** inventar URLs, burlar CAPTCHAs, autenticações restritas ou limites de requisição (*rate limits*).
- **Nunca** interpretar mérito político ou qualificar pagamentos como irregulares.
