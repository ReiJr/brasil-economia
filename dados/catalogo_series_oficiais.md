# Catálogo de Séries Oficiais (1989–Presente) — Fases 1 e 2

Todas as análises quantitativas do projeto utilizam **fontes públicas primárias** com coleta automatizada via API:
- **Fase 1 (Painel Base):** `dados/coletar_painel_base.py` → `dados/raw/` → `dados/processar_e_validar.py`
- **Fase 2 (Painel Expandido):** `dados/coletar_painel_expandido.py` → `dados/raw/fase2/` → `dados/processar_painel_expandido.py`

Todos os códigos listados abaixo foram **verificados diretamente nos metadados e APIs oficiais** em dez/2026.

---

## 1. Banco Central do Brasil — SGS (Sistema Gerenciador de Séries Temporais)

- **API padrão (JSON):**
  `https://api.bcb.gov.br/dados/serie/bcdata.sgs.{CODIGO}/dados?formato=json&dataInicial=01/01/1989&dataFinal=31/12/2026`
  *(Atenção: para séries diárias longas, fatiar em janelas de até 9 anos e aplicar pausa de ~2s + backoff para HTTP 503.)*

### 1.1 Política Monetária, Inflação e Câmbio (Fase 1)

| Indicador | Código SGS | Periodicidade | Início Verificado | Uso no Projeto |
| :--- | :---: | :---: | :---: | :--- |
| Taxa Selic — Meta definida pelo Copom (% a.a.) | `432` | Diária | `1999-03` | Regime de política monetária pós-1999 |
| Taxa Selic — Efetiva anualizada base 252 (% a.a.) | `1178` | Diária | `1989-01` | Referência diária de juros efetivos |
| Taxa Selic — Acumulada no mês (% a.m.) | `4390` | Mensal | `1989-01` | Base exata para composição 12m/anual e juro real ex-post |
| IPCA — Variação mensal (%) | `433` | Mensal | `1989-01` | Inflação acumulada em 12m e deflator (idêntica a IBGE `1737`) |
| Câmbio nominal USD/BRL — Venda | `1` | Diária | `1989-01` | Evolução nominal do câmbio (usar em R$ apenas pós-jul/1994) |
| Índice da taxa de câmbio real — Dólar americano (IPCA, Jun/1994=100) | `11753` | Mensal | `1989-01` | Câmbio real **bilateral** BRL/USD |
| Índice da taxa de câmbio efetiva real — Cesta de moedas (IPCA, Jun/1994=100) | `11752` | Mensal | `1989-01` | Competitividade cambial **multimoedas** e teste de doença holandesa |

### 1.2 Contas Fiscais, Dívida Pública e Crédito (Fases 1 e 2)

| Indicador | Código SGS | Periodicidade | Início Verificado | Uso no Projeto |
| :--- | :---: | :---: | :---: | :--- |
| Dívida Bruta do Governo Geral — DBGG (% PIB, met. 2008) | `13762` | Mensal | `2006-12` | Sustentabilidade fiscal e relação dívida/juros |
| Dívida Líquida do Setor Público — DLSP (% PIB, Setor Público Consolidado) | `4513` | Mensal | `2001-12` | Série fiscal longa pré-2006 e comparação com DBGG |
| NFSP — Resultado Primário acumulado 12m (% PIB, sem desv. cambial)* | `5793` | Mensal | `2002-11` | Esforço fiscal primário (`+` = déficit, `-` = superávit) |
| NFSP — Juros Nominais acumulados 12m (% PIB, sem desv. cambial) | `5760` | Mensal | `2002-11` | Conta de juros do setor público consolidado |
| NFSP — Resultado Nominal acumulado 12m (% PIB, sem desv. cambial) | `5727` | Mensal | `2002-11` | Identidade fiscal (`Nominal = Primário + Juros`) |
| Saldo da carteira de crédito em relação ao PIB — Total (%) | `20622` | Mensal | `2007-01` | Aprofundamento financeiro e canal de crédito |
| Saldo da carteira de crédito com recursos livres (% PIB) | `20625` | Mensal | `2007-03` | Crédito de mercado (teste de transmissão monetária) |
| Saldo da carteira de crédito com recursos direcionados (% PIB) | `20628` | Mensal | `2007-03` | Crédito direcionado/BNDES/habitação/rural |
| Taxa média de juros das operações de crédito — Total (% a.a.) | `20714` | Mensal | `2011-03` | Custo efetivo do crédito ao tomador final |
| Spread médio das operações de crédito — Total (p.p.) | `20783` | Mensal | `2011-03` | Cunha financeira e transmissão bancária |

*\*Nota de convenção BCB:* Na metodologia NFSP ("abaixo da linha"), valores positivos indicam necessidade de financiamento (**déficit**) e valores negativos indicam **superávit**. Nos painéis processados disponibilizamos ambas as convenções (`nfsp_primario_*` e `resultado_primario_conv_* = -nfsp_primario_*`).

### 1.3 Commodities (IC-Br) e Setor Externo (Fase 2)

| Indicador | Código SGS | Periodicidade | Início Verificado | Uso no Projeto |
| :--- | :---: | :---: | :---: | :--- |
| Índice de Commodities — Brasil (IC-Br) Geral — em Reais | `27574` | Mensal | `1998-01` | Pressão de custos / commodities em moeda local |
| Índice de Commodities — Brasil (IC-Br) Geral — em Dólares | `29042` | Mensal | `1998-01` | Choque externo exógeno de commodities (sem efeito cambial) |
| IC-Br Agropecuária (em Reais) | `27575` | Mensal | `1998-01` | Subíndice agrícola |
| IC-Br Metal (em Reais) | `27576` | Mensal | `1998-01` | Subíndice metálico |
| IC-Br Energia (em Reais) | `27577` | Mensal | `1998-01` | Subíndice energético |
| Transações correntes acumuladas em 12 meses (% PIB) | `23079` | Mensal | `1995-01` | Restrição externa e poupança externa |
| Investimento Direto no País — IDP acumulado em 12 meses (% PIB) | `23080` | Mensal | `1995-01` | Financiamento externo de longo prazo |

---

## 2. IBGE — SIDRA (Contas Nacionais, IPCA e Mercado de Trabalho)

- **API Metadados:** `https://servicodados.ibge.gov.br/api/v3/agregados/{TABELA}/metadados`
- **API Valores:** `https://apisidra.ibge.gov.br/values/t/{TABELA}/n1/all/...`

### 2.1 Contas Nacionais Trimestrais e IPCA (Fase 1)

| Tabela SIDRA | Variável / Classificação Verificada | Periodicidade | Início Verificado | Uso no Projeto |
| :---: | :--- | :---: | :---: | :--- |
| `1846` | `v/585`, `c11255/all` (23 setores, R$ milhões correntes) | Trimestral | `1996Q1` | Taxa de investimento (`FBKF/PIB`) e participação da indústria (`90693/90705`) |
| `1621` | `v/584`, `c11255/all` (21 setores, vol. dessazonalizado 1995=100) | Trimestral | `1996Q1` | Crescimento na margem (QoQ) e ciclos (PIB, Indústria, FBKF) |
| `1737` | `v/63` (IPCA variação mensal %) | Mensal | `1980-01` | Fonte primária direta do IPCA (validação cruzada de BCB `433`) |

*Códigos-chave verificados em `c11255`:* `90707` (PIB preços de mercado), `90705` (VA preços básicos), `90691` (Indústria total), `90693` (Indústrias de transformação), `90687` (Agropecuária), `90696` (Serviços), `93406` (FBKF), `93404` (Consumo famílias), `93405` (Consumo governo), `93407` (Exportações), `93408` (Importações).

### 2.2 Mercado de Trabalho — PNAD Contínua (Fases 1 e 2)

| Tabela SIDRA | Variável / Classificação Verificada | Periodicidade | Início Verificado | Uso no Projeto |
| :---: | :--- | :---: | :---: | :--- |
| `6381` | `v/4099` (Taxa de desocupação, %) | Trim. móvel | `2012-03` | Ciclo de desemprego e curva de Phillips |
| `6387` | `v/5935` (Rendimento médio real **efetivamente** recebido, R$) | Trim. móvel | `2012-03` | Salário real efetivo de todos os trabalhos |
| `6390` | `v/5933` (Rendimento médio real **habitualmente** recebido, R$) | Trim. móvel | `2012-03` | Salário real habitual de todos os trabalhos |
| `4092` | `v/1641`, `c629/all` (Força de trabalho, ocupados, desocupados, fora da força) | Trimestral | `2012Q1` | Participação, ocupação e desocupação trimestral |
| `4097` | `v/4090`, `c11913/all` (14 posições na ocupação / categoria do emprego) | Trimestral | `2012Q1` | Formalidade CLT/estatutária, sem carteira, conta própria ("uberização") |
| `8529` | Taxa de informalidade das pessoas ocupadas (definição oficial IBGE com CNPJ) | Trimestral | `2015Q4` | Informalidade oficial (sem carteira + empregador/conta própria sem CNPJ + aux.) |

---

## 3. Tesouro Nacional (CKAN — Tesouro Transparente)

- **Endpoint CKAN:** `https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show?id=resultado-do-tesouro-nacional`
- **Arquivo oficial baixado:** `tesouro_rtn_serie_historica.xlsx` (*Resultado do Tesouro Nacional — Série Histórica — Mensal*)

| Abas Utilizadas | Conteúdo Verificado | Periodicidade | Início Verificado | Uso no Projeto |
| :--- | :--- | :---: | :---: | :--- |
| `1.1` / `2.2-A` | Receita Líquida (`3.`), Despesa Primária Total (`4.`) e Resultado Primário Governo Central (`5.`) | Mensal / Anual (% PIB) | `1997-01` / `1997` | Fiscal "acima da linha" do Governo Central |
| `1.3` / `2.3-A` | Investimento Total do Governo Central (`1.`) e Investimentos GND 4 (`1.1`) | Mensal / Anual (% PIB) | `2008-01` / `2008` | Investimento público federal (obras/capital fixo vs. inversões financeiras) |

---

## 4. Ipeadata (API OData v4)

- **Endpoint direto verificado:** `http://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='{COD}')` e `Metadados('{COD}')`

| `SERCODIGO` | Descrição Oficial | Periodicidade | Cobertura Verificada | Uso no Projeto |
| :--- | :--- | :---: | :---: | :--- |
| `SCN10_PIBG10` | PIB — preços de mercado — var. real anual (% a.a.) | Anual | `1901`–`2025` | Crescimento real longo (cobre 1989–1995) |
| `SCN10_VAITG10` | Indústria de transformação — var. real anual (% a.a.) | Anual | `1948`–`2025` | Dinâmica industrial longa (cobre 1989–1995) |
| `SCN10_PIBPBG10` | PIB — preços básicos — var. real anual (% a.a.) | Anual | `1996`–`2025` | Checagem do valor adicionado total |
| `SCN10_FBKFG10` | Formação bruta de capital fixo — var. real anual (% a.a.) | Anual | `1971`–`2025` | Ciclo real de investimento (cobre 1989–1995) |
| `SCN10_FBKFPIBV10` | Taxa de investimento — FBKF/PIB a preços correntes (%) | Anual | `1995`–`2022` | Validação cruzada de IBGE `1846` + ponto de 1995 |
| `GAC12_SALMINRE12` | Salário mínimo real (R$ constantes, deflacionado pelo INPC) | Mensal | `1940-07`–`2026-11` | Política de valorização salarial e renda de base |
| `BM12_TJOVER12` | Taxa Over/Selic acumulada no mês (% a.m.) | Mensal | `1974-01`–`2026-12` | Espelho oficial BCB para validação cruzada |
| `BM12_ERC12` | Taxa de câmbio comercial média mensal (R$/US$) | Mensal | `1953-01`–`2026-11` | Referência cambial mensal histórica |
| `FUNCEX12_TTR12` | Termos de troca — índice (Funcex, média 2018=100) | Mensal | `1978-01`–`2026-09` | Choque externo de termos de troca |
| `JPM366_EMBI366` | EMBI+ Risco-Brasil (JP Morgan, pontos-base — *inativa pós-jul/2024*) | Diária | `1994-04`–`2024-07` | Prêmio de risco soberano (controles SVAR/BVAR) |

---

## 5. Fontes Internacionais — World Bank (WDI) e FRED (EUA + Penn World Table)

### 5.1 World Bank WDI API (Países: `BRA;KOR;CHN;POL;CHL;MEX;USA`, 1989–2025)
- **URL:** `https://api.worldbank.org/v2/country/BRA;KOR;CHN;POL;CHL;MEX;USA/indicator/{IND}?date=1989:2025&format=json&per_page=1000`

| Código WDI | Indicador | Cobertura Verificada | Uso no Projeto |
| :--- | :--- | :---: | :--- |
| `NY.GDP.PCAP.PP.KD` | PIB per capita, PPC (US$ internacionais constantes) | `1990`–`2025` | Convergência / armadilha da renda média |
| `SL.GDP.PCAP.EM.KD` | PIB por pessoa ocupada (PPC constante) | `1991`–`2025` | Produtividade do trabalho comparada |
| `NE.GDI.FTOT.ZS` | Formação bruta de capital fixo (% PIB) | `1989`–`2025` | Taxa de investimento comparada |
| `NY.GNS.ICTR.ZS` | Poupança bruta (% PIB) | `1989`–`2025` | Restrição de poupança doméstica |
| `NV.IND.MANF.ZS` | Indústria de transformação, valor adicionado (% PIB) | `1989`–`2025` | Desindustrialização precoce comparada |
| `TX.VAL.MANF.ZS.UN` | Exportações de manufaturados (% mercadorias) | `1989`–`2025` | Sofisticação / reprimarização da pauta exportadora |
| `TX.VAL.TECH.MF.ZS` | Exportações de alta tecnologia (% manufaturados) | `2007`–`2024` | Conteúdo tecnológico das exportações |
| `NE.TRD.GNFS.ZS` | Comércio exterior — exportações + importações (% PIB) | `1989`–`2025` | Grau de abertura comercial |
| `GB.XPD.RSDV.GD.ZS` | Gastos em Pesquisa e Desenvolvimento — P&D (% PIB) | `1996`–`2024` | Esforço inovativo comparado |

### 5.2 FRED CSV Público (`https://fred.stlouisfed.org/graph/fredgraph.csv?id={ID}`)

| Série FRED | Descrição | Periodicidade | Cobertura Verificada | Uso no Projeto |
| :--- | :--- | :---: | :---: | :--- |
| `FEDFUNDS` | Effective Federal Funds Rate (% a.a.) | Mensal | `1954-07`–`2026-11` | Controle exógeno de liquidez global |
| `DGS10` | 10-Year Treasury Constant Maturity Yield (% a.a.) | Diária | `1962-01`–`2026-12` | Juro longo global / apetite a risco |
| `RTFPNABRA632NRUG` | PWT 11.0 TFP at Constant National Prices — Brasil | Anual | `1954`–`2023` | Produtividade Total dos Fatores (PTF) Brasil |
| `RTFPNAKRA632NRUG` | PWT 11.0 TFP — Coreia do Sul | Anual | `1957`–`2023` | Benchmark asiático de PTF |
| `RTFPNACNA632NRUG` | PWT 11.0 TFP — China | Anual | `1956`–`2023` | Benchmark asiático de PTF |
| `RTFPNAPLA632NRUG` | PWT 11.0 TFP — Polônia | Anual | `1974`–`2023` | Benchmark Leste Europeu de PTF |
| `RTFPNACLA632NRUG` | PWT 11.0 TFP — Chile | Anual | `1955`–`2023` | Benchmark latino-americano de PTF |
| `RTFPNAMXA632NRUG` | PWT 11.0 TFP — México | Anual | `1954`–`2023` | Benchmark latino-americano de PTF |
| `RTFPNAUSA632NRUG` | PWT 11.0 TFP — Estados Unidos | Anual | `1954`–`2023` | Fronteira tecnológica mundial |

---

## 6. Cuidados Obrigatórios de Emenda e Quebras Metodológicas

1. **Pré vs. Pós-Plano Real (1989–1994 vs. 1995–atual):** jamais concatenar valores nominais pré-jul/1994 sem conversão e deflação; juro real ex-post calculado apenas pós-Real (`1995-07`+ mensal / `1995`+ anual).
2. **Contas Nacionais (Referência 2010):** séries trimestrais oficiais (`1846`/`1621`) começam em `1996Q1`; 1989–1995 coberto pelas séries anuais encadeadas `SCN10_*` do Ipeadata.
3. **Fiscal (DLSP, NFSP, DBGG e RTN):** `RTN 1.1/2.2-A` começa em `1997`; `DLSP 4513` em `2001-12`; `NFSP 5793/5760/5727` em `2002-11`; `DBGG 13762` em `2006-12`; `RTN Investimento 1.3/2.3-A` em `2008` (distinguir sempre **Investimento Total** que inclui inversões financeiras GND 5 — pico artificial em 2020 na pandemia — de **Investimentos GND 4**, que mede formação de capital fixo/obras!).
4. **Crédito BCB:** saldos % PIB (`20622/20625/20628`) começam em `2007-01`/`2007-03`; taxas de juros e spread (`20714/20783`) começam em `2011-03`.
5. **Mercado de Trabalho:** PNAD Contínua (`4092/4097`) inicia em `2012Q1`; a taxa de informalidade oficial com filtro de CNPJ (`8529`) inicia em `2015Q4`.
6. **EMBI+ e PWT:** `JPM366_EMBI366` foi descontinuada pelo JP Morgan em `2024-07-30`; PWT 11.0 (`RTFPNA*`) cobre até `2023`.
