# Exportações CSV do Painel das Transferências e Emendas (TCU)

Como o **Painel das Transferências e Emendas – Versão Cidadão** do TCU é publicado em Power BI (sem API REST pública para os extratos bancários das contas exclusivas), esta pasta automatiza a ingestão de qualquer tabela exportada do painel.

## Como importar uma emenda do Painel TCU em 3 passos

1. No Painel do TCU, clique na linha da transferência desejada (com conta bancária exclusiva) e, na tabela inferior (**Pagamentos realizados até a data de atualização do painel**), clique em `...` → **Exportar dados** (formato `.csv`).
2. Salve o arquivo nesta pasta (`transparencia/dados/tcu_exports/`) usando como nome o **ID do repasse** no nosso banco (ex.: `REP-SP-78582.csv` para Osasco, ou `REP-SP-84276.csv` para Embu das Artes).
   - As colunas esperadas são as padrão do painel do TCU: `Beneficiário;CPF/CNPJ;Total Pago` (aceita separador `;` ou `,`).
3. Execute o pipeline local:
   ```bash
   node transparencia/rodar_pipeline.mjs
   ```
   O sistema automaticamente:
   - Valida os dígitos verificadores de cada CNPJ (módulo 11) e arquiva cópia imutável com hash `SHA-256` em `dados/raw/tcu/`;
   - Carrega os fornecedores na ponta no SQLite (`pagamentos_ponta` + `entidades_cnpj`);
   - Atualiza `auditoria_buscas` para `BUSCADO_ENCONTRADO (TCU_PAINEL_CIDADAO)` e recalcula as lacunas e minutas LAI.
   - Depois você pode rodar `node transparencia/conectores/enriquecer_ao_vivo.mjs` para enriquecer automaticamente todos os novos CNPJs com CNAE e QSA na Receita Federal (BrasilAPI).
