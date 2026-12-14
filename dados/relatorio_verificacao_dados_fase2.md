# Relatório de Verificação e Auditoria de Dados — Fase 2 (Painel Expandido, 1989–2026)

**Responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data da extração auditada:** 14/12/2026 (UTC)  
**Scripts reproduzíveis:**
- Coleta bruta (APIs oficiais, sem sobrescrever Fase 1): `dados/coletar_painel_expandido.py` → `dados/raw/fase2/` + `dados/raw/fase2/manifesto_extracao_fase2.json`
- Processamento, validação cruzada e consolidação (offline): `dados/processar_painel_expandido.py` → `dados/processed/` (`painel_trimestral_expandido.csv`, `painel_anual_expandido.csv`, `painel_internacional_wdi_pwt.csv`, `painel_trabalho_estrutural_ibge.csv`, `resumo_validacao_fase2.json`)

> **Nota de Protocolo Metodológico:** Todos os números neste documento são **fatos empíricos verificados** em fontes primárias oficiais (BCB, IBGE, Tesouro Nacional, Ipeadata, Banco Mundial e FRED/Penn World Table), calculados integralmente por código reproduzível. Não há inferências causais nem juízos ideológicos.

---

## 1. Resumo Executivo da Fase 2

- **Taxa de sucesso na coleta:** **40 de 40 séries coletadas com sucesso (`100% ok`, 0 parciais, 0 erros)** distribuídas em 6 fontes oficiais (16 BCB SGS, 1 Tesouro Transparente CKAN/RTN, 3 IBGE SIDRA, 2 Ipeadata OData v4, 9 World Bank WDI e 9 FRED CSV público).
- **Integridade da Fase 1 preservada:** Nenhum arquivo em `dados/raw/` ou dos painéis base da Fase 1 foi sobrescrito.
- **Painéis consolidados prontos para modelagem econométrica (Agente 2):**
  1. `painel_trimestral_expandido.csv`: **123 trimestres × 71 colunas** (`1996Q1`–`2026Q3`), integrando atividade/estrutura (IBGE), juros/inflação/câmbio (BCB), fiscal/RTN/crédito (BCB + Tesouro), commodities/externo/EUA (BCB + Ipeadata + FRED) e trabalho estrutural (IBGE).
  2. `painel_anual_expandido.csv`: **37 anos completos × 62 colunas** (`1989`–`2025`), combinando todo o painel nacional com produtividade (WDI + PWT PTF Brasil).
  3. `painel_internacional_wdi_pwt.csv`: **259 linhas × 14 colunas** (`1989`–`2025`, 7 países: Brasil, Coreia do Sul, China, Polônia, Chile, México e EUA).
  4. `painel_trabalho_estrutural_ibge.csv`: **59 trimestres × 29 colunas** (`2012Q1`–`2026Q3`), com força de trabalho, posição na ocupação, formalidade, sem carteira, conta própria e informalidade oficial IBGE.

---

## 2. Status de Coleta por Bloco e Série

### 2.1 Bloco A — Fiscal Detalhado, Crédito e Investimento Público

| Fonte | Código / Recurso | Indicador | Periodicidade | Cobertura Efetiva | Obs. Válidas | Status |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| BCB SGS | `5793` | NFSP — Resultado Primário 12m (% PIB, Setor Público Consolidado)* | Mensal | `2002-11` a `2026-10` | 288 | **OK** |
| BCB SGS | `5760` | NFSP — Juros Nominais 12m (% PIB, Setor Público Consolidado) | Mensal | `2002-11` a `2026-10` | 288 | **OK** |
| BCB SGS | `5727` | NFSP — Resultado Nominal 12m (% PIB, Setor Público Consolidado) | Mensal | `2002-11` a `2026-10` | 288 | **OK** |
| BCB SGS | `4513` | DLSP — Dívida Líquida do Setor Público (% PIB) | Mensal | `2001-12` a `2026-10` | 299 | **OK** |
| Tesouro (CKAN) | `RTN` (`1.1`/`2.2-A`) | Receita Líquida, Despesa Primária e Resultado Primário Gov. Central | Mensal / Anual | `1997-01` a `2026-10` (`1997`–`2025`) | 358 m / 29 a | **OK** |
| Tesouro (CKAN) | `RTN` (`1.3`/`2.3-A`) | Investimento Público Federal Total e GND 4 (R$ mi e % PIB) | Mensal / Anual | `2008-01` a `2026-10` (`2008`–`2025`) | 226 m / 18 a | **OK** |
| BCB SGS | `20622` | Saldo da carteira de crédito Total (% PIB) | Mensal | `2007-01` a `2026-10` | 238 | **OK** |
| BCB SGS | `20625` | Saldo da carteira de crédito com Recursos Livres (% PIB) | Mensal | `2007-03` a `2026-10` | 236 | **OK** |
| BCB SGS | `20628` | Saldo da carteira de crédito com Recursos Direcionados (% PIB) | Mensal | `2007-03` a `2026-10` | 236 | **OK** |
| BCB SGS | `20714` | Taxa média de juros das operações de crédito — Total (% a.a.) | Mensal | `2011-03` a `2026-10` | 188 | **OK** |
| BCB SGS | `20783` | Spread médio das operações de crédito — Total (p.p.) | Mensal | `2011-03` a `2026-10` | 188 | **OK** |

### 2.2 Bloco B — Setor Externo, Commodities e Liquidez Global

| Fonte | Código | Indicador | Periodicidade | Cobertura Efetiva | Obs. Válidas | Status |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| BCB SGS | `27574` | IC-Br Geral (em Reais) | Mensal | `1998-01` a `2026-11` | 347 | **OK** |
| BCB SGS | `29042` | IC-Br Geral (em Dólares — exógeno ao câmbio) | Mensal | `1998-01` a `2026-11` | 347 | **OK** |
| BCB SGS | `27575` / `27576` / `27577` | IC-Br Agropecuária, Metal e Energia (em Reais) | Mensal | `1998-01` a `2026-11` | 347 cada | **OK** |
| BCB SGS | `23079` | Transações Correntes acumuladas 12m (% PIB) | Mensal | `1995-01` a `2026-10` | 382 | **OK** |
| BCB SGS | `23080` | Investimento Direto no País (IDP) acumulado 12m (% PIB) | Mensal | `1995-01` a `2026-10` | 382 | **OK** |
| Ipeadata | `FUNCEX12_TTR12` | Termos de Troca — índice (Funcex, média 2018=100) | Mensal | `1978-01` a `2026-09` (`453` pós-89) | 585 | **OK** |
| Ipeadata | `JPM366_EMBI366` | EMBI+ Risco-Brasil (JP Morgan, bps) | Diária→Mensal | `1994-04-29` a `2024-07-30` | 7.756 d (364 m) | **OK** *(descontinuada em jul/2024)* |
| FRED | `FEDFUNDS` | Effective Federal Funds Rate (% a.a.) | Mensal | `1954-07` a `2026-11` (`455` pós-89) | 869 | **OK** |
| FRED | `DGS10` | US Treasury 10-Year Constant Maturity Yield (% a.a.) | Diária→Mensal | `1962-01` a `2026-12` (`456` m pós-89) | 16.220 d | **OK** |

### 2.3 Bloco C — Mercado de Trabalho Estrutural (IBGE SIDRA)

| Tabela SIDRA | Descrição Oficial | Periodicidade | Cobertura Efetiva | Nº Trimestres | Status |
| :---: | :--- | :---: | :---: | :---: | :---: |
| `4092` | Pessoas de 14+ por condição na força de trabalho e ocupação (`v/1641`, `c629/all`) | Trimestral | `2012Q1` a `2026Q3` | 59 | **OK** |
| `4097` | Ocupados por posição na ocupação e categoria do emprego (`v/4090`, `c11913/all`, 14 cat.) | Trimestral | `2012Q1` a `2026Q3` | 59 | **OK** |
| `8529` | Taxa de informalidade das pessoas ocupadas (definição oficial IBGE com filtro CNPJ) | Trimestral | `2015Q4` a `2026Q3` | 44 | **OK** |

### 2.4 Bloco D — Produtividade e Comparação Internacional (7 países: BRA, KOR, CHN, POL, CHL, MEX, USA)

| Fonte | Códigos | Cobertura Efetiva | Obs. Válidas | Status |
| :--- | :--- | :---: | :---: | :---: |
| World Bank WDI | `NY.GDP.PCAP.PP.KD` (PIB pc PPC), `SL.GDP.PCAP.EM.KD` (PIB/ocupado), `NE.GDI.FTOT.ZS` (FBKF), `NY.GNS.ICTR.ZS` (Poupança), `NV.IND.MANF.ZS` (Ind. Transf.), `TX.VAL.MANF.ZS.UN` (Exp. Manuf.), `TX.VAL.TECH.MF.ZS` (Alta Tec.), `NE.TRD.GNFS.ZS` (Abertura), `GB.XPD.RSDV.GD.ZS` (P&D) | `1989`–`2025` *(varia por série: P&D `1996`–`2024`; Alta Tec. `2007`–`2024`; PIB pc `1990`–`2025`)* | 125 a 252 por indicador | **OK (9/9)** |
| FRED / PWT 11.0 | `RTFPNA{BRA,KRA,CNA,PLA,CLA,MXA,USA}632NRUG` (PTF a preços nacionais constantes, base `2021=1`) | `1954`/`1974` a `2023` (`35` anos cada em `1989`–`2023`) | 50 a 70 por país | **OK (7/7)** |

---

## 3. Validações Cruzadas e Alertas Metodológicos Críticos

### 3.1 Validações Cruzadas Executadas por Código

| Checagem Cruzada | Sobreposição | Diferença Máxima Absoluta | Conclusão |
| :--- | :---: | :---: | :--- |
| **Identidade NFSP:** `5727 (Nominal) == 5793 (Primário) + 5760 (Juros)` | 288 meses (`2002-11`–`2026-10`) | **0,01 p.p.** | Exata (apenas arredondamento na 2ª decimal). |
| **Soma do Crédito:** `20622 (Total) == 20625 (Livre) + 20628 (Direcionado)` | 236 meses (`2007-03`–`2026-10`) | **0,01 p.p.** | Exata (apenas arredondamento). |
| **RTN Investimento Público:** soma 4 tri Q4 (`Aba 1.3 / PIB IBGE 1846`) vs. `Aba 2.3-A` oficial | 18 anos (`2008`–`2025`) | **0,004 p.p.** | Aderência virtualmente exata entre cálculo trimestral e anual oficial. |
| **IBGE Ocupados:** `4092` (Força de trabalho ocupada) vs. `4097` (Total ocupados) | 59 trimestres (`2012Q1`–`2026Q3`) | **0,0000 mil** | Idênticas em 100% dos trimestres. |
| **Brasil FBKF (% PIB):** IBGE `1846` vs. World Bank WDI `NE.GDI.FTOT.ZS` | 30 anos (`1996`–`2025`) | **0,16 p.p.** *(média abs.: 0,0054 p.p.)* | Aderência muito alta (pequena revisão no ano mais recente). |
| **Brasil Indústria Transf. (% PIB):** IBGE `1846` vs. World Bank WDI `NV.IND.MANF.ZS` | 30 anos (`1996`–`2025`) | **0,1005 p.p.** *(média abs.: 0,0034 p.p.)* | Aderência muito alta. |

### 3.2 Alertas Metodológicos Obrigatórios para Modelagem (Agente 2)

1. **Investimento Público Federal RTN — Total (`1.`) vs. GND 4 (`1.1`):**  
   A linha `1. INVESTIMENTO TOTAL (1 + 2 + 3)` do RTN inclui **Inversões Financeiras (GND 5)**, o que gera um salto atípico em **2020 (1,38% do PIB)** decorrente de aportes extraordinários em fundos garantidores/crédito durante a pandemia. Já **`1.1 Investimentos (GND 4)`** (obras, infraestrutura e equipamentos públicos) retrata com fidelidade a formação de capital fixo federal: pico de **1,15% do PIB em 2010**, patamar de **0,89%–0,99% em 2011–2014**, queda a **0,55% em 2020**, piso histórico de **0,40% em 2021–2022** e **0,55% em 2025**. **Recomenda-se usar GND 4 (`rtn_investimento_gnd4_*`) em testes sobre investimento físico público e apresentar o Total como sensibilidade.**
2. **Convenção de Sinal da NFSP (`BCB 5793` vs. `RTN`):**  
   No BCB SGS (`5793`, "abaixo da linha", setor público consolidado), **sinal positivo = déficit** e **sinal negativo = superávit**. No Tesouro Nacional (`RTN`, "acima da linha", governo central), **sinal positivo = superávit** e **sinal negativo = déficit**. No painel expandido, criamos a coluna explícita `resultado_primario_conv_* = -nfsp_primario_*` para evitar qualquer inversão acidental de sinal em regressões/VARs.
3. **Inícios assimétricos para estimação de SVAR/BVAR:**  
   - Amostra longa com controles externos + PIB/IPCA/Selic/Câmbio/TC/IDP/TTR/FedFunds: **`1996Q1`–`2026Q3`** (123 trimestres; IC-Br entra em `1998Q1` → 115 tri).
   - Amostra com fiscal consolidado (`DLSP`/`NFSP`): a partir de **`2002Q4`** (`2003Q1`–`2026Q3`, 95 trimestres).
   - Amostra com `DBGG` e `Crédito (% PIB)`: a partir de **`2007Q1`/`2007Q2`** (78 trimestres).
   - Amostra com `RTN Investimento Público`: a partir de **`2008Q4`** (acumulado 4 tri) ou **`2008Q1`** (fluxo).
   - Amostra com `Juros/Spread bancário`: a partir de **`2011Q2`** (62 trimestres).
   - `EMBI+` (`JPM366_EMBI366`) foi **descontinuada pelo JP Morgan em 30/07/2024** (cobre até `2024Q2` completo / jul/2024). Para modelos até 2026, usar amostra até `2024Q2` ou substituir/complementar por CDS/Treasury 10Y (`DGS10`).
4. **Mercado de Trabalho e Definição Oficial de Informalidade:**  
   A tabela `4097` (`2012Q1`–`2026Q3`) não desagrega Conta Própria nem Empregador por posse de CNPJ. A **Taxa de Informalidade Oficial do IBGE** (`8529`, que exclui conta própria e empregadores com CNPJ) inicia apenas em **`2015Q4`**. Por isso, `painel_trabalho_estrutural_ibge.csv` preserva separadamente a série oficial `taxa_informalidade_oficial_ibge_pct` (`2015Q4`+) e os componentes de `4097` (`2012Q1`+: `assalariados_formais_pct`, `privado_com_carteira_pct`, `sem_carteira_priv_dom_pct` e `conta_propria_pct`).
5. **Penn World Table (`PWT 11.0`) e WDI:**  
   As séries `RTFPNA*` (PTF a preços nacionais constantes) terminam em **`2023`** e medem a trajetória **ao longo do tempo dentro de cada país** (não comparam o *nível* absoluto de produtividade entre países — para nível comparado entre países, usar `SL.GDP.PCAP.EM.KD`, PIB por ocupado em PPC constante).

---

## 4. Quadros Panorâmicos Factuais (Sem Interpretação Ideológica)

### 4.1 Fiscal, Investimento Público, Crédito e Setor Externo por Período (Médias Anuais, 1997–2025)

| Período | Rec. Líq. RTN (% PIB) | Desp. Prim. RTN (% PIB) | Res. Prim. Consol. (% PIB)* | Juros Nom. (% PIB) | Inv. Púb. RTN Total / GND4 (% PIB) | DLSP Dez. (% PIB) | Crédito Tot. / Dir. (% PIB) | Spread Créd. (p.p.) | Termos de Troca (idx) | EMBI+ (bps) | Trans. Corr. (% PIB) | Fed Funds (% a.a.) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1997–2002** | 16,34 | 14,95 | 3,19 *(1)* | 7,61 *(1)* | — | 55,71 *(2)* | — | — | 89,90 | 876,7 | -3,75 | 4,60 |
| **2003–2010** | 18,72 | 16,61 | 3,12 | 6,30 | 1,03 / 0,98 *(3)* | 44,98 | 40,27 / 14,24 *(4)* | — | 93,54 | 375,8 | -0,49 | 2,24 |
| **2011–2014** | 18,49 | 17,29 | 1,57 | 4,98 | 1,24 / 0,95 | 32,44 | 49,68 / 21,52 | 15,80 | 111,81 | 203,2 | -3,76 | 0,11 |
| **2015–2016** | 17,40 | 19,69 | -2,17 | 7,43 | 0,98 / 0,71 | 40,89 | 51,78 / 25,62 | 19,84 | 94,67 | 364,3 | -2,61 | 0,26 |
| **2017–2019** | 17,79 | 19,42 | -1,36 | 5,49 | 0,74 / 0,56 | 52,95 | 46,92 / 21,40 | 19,45 | 100,47 | 260,5 | -2,48 | 1,66 |
| **2020–2025** | 17,63 | 19,74 | -1,73 | 6,24 | 0,76 / 0,49 | 59,93 | 53,67 / 22,25 | 18,03 | 109,47 | 273,4 *(5)* | -2,22 | 2,75 |

*\*Convenção convencional: `+` = superávit primário, `-` = déficit primário. Valores entre parênteses indicam nº de anos disponíveis no subperíodo. Marcos pontuais: EMBI+ pico mensal em `2002-10` (**2.034 bps**) e vale em `2013-01` (**146 bps**); Termos de Troca vale em `1990-11` (**62,4**) e pico em `2021-06` (**122,4**).*

### 4.2 Estrutura do Mercado de Trabalho — Formalidade, Sem Carteira e Conta Própria (2012–2026Q3)

| Ano / Trimestre | Desocupação (%) | Assalariados Formais (%)* | Setor Privado c/ Carteira (%) | Sem Carteira (Priv.+Dom., %) | Conta Própria (%) | Taxa Informalidade Oficial IBGE (%)** |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2012** (média) | 7,39 | 51,21 | 39,24 | 17,09 | 22,37 | — |
| **2014** (média) | 6,89 | 52,44 | 40,70 | 15,71 | 22,66 | — |
| **2016** (média) | 11,62 | 50,82 | 38,82 | 15,85 | 24,46 | 38,62 |
| **2019** (média) | 11,99 | 47,76 | 36,43 | 17,31 | 25,49 | 40,77 |
| **2020** (média) | 13,75 | 49,04 | 36,76 | 15,64 | 25,83 | 38,35 |
| **2022** (média) | 9,27 | 47,34 | 36,58 | 17,65 | 26,05 | 39,65 |
| **2025** (média) | 5,85 | 48,98 | 38,29 | 17,33 | 25,26 | 37,80 |
| **2026Q3** (último) | 5,15 | 48,52 | 38,03 | 17,23 | 25,21 | 37,50 |

*\*Assalariados formais = setor privado c/ carteira + doméstico c/ carteira + setor público c/ carteira + militar/estatutário (`IBGE 4097`). \*\*Definição oficial IBGE (`8529`, disponível a partir de `2015Q4`): exclui conta própria e empregadores com CNPJ.*

**Fato empírico observável:** Entre **2014** e **2025/2026Q3**, mesmo com a taxa de desocupação recuando abaixo do nível de 2014 (`6,89%` → `5,15%`), a fatia de **trabalhadores por conta própria** manteve-se ~2,6 p.p. acima de 2014 (`22,66%` → `25,21%`, após pico de `27,30%` em 2021), enquanto a fatia de **assalariados formais** ficou ~3,9 p.p. abaixo do pico de 2014 (`52,44%` → `48,52%`) e a **informalidade oficial IBGE** recuou de `40,77%` (2019) para `37,50%` (2026Q3).

### 4.3 Comparação Internacional — Brasil vs. Pares Selecionados (1990 vs. 2005 vs. 2023/2024)

*Fontes: World Bank WDI (último ano disponível `2024`, exceto P&D `2023` / Chile `2022`) e Penn World Table 11.0 via FRED (`PTF`, base `1990 = 100`, último ano `2023`).*

| País | PIB pc PPC (US$ const.) `1990 → 2005 → 2024` | PIB/Ocupado PPC (US$ const.) `1991 → 2024` | PTF PWT (`1990=100`) `2005 → 2023` | FBKF (% PIB) `1990 → 2005 → 2024` | Poupança Bruta (% PIB) `2005 → 2024` | Ind. Transf. (% PIB) `1990 → 2005 → 2024` | Exp. Manufat. (% merc.) `1990 → 2005 → 2024` | Gasto P&D (% PIB) `2005 → 2023` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil** | 12.633 → 15.221 → **19.652** | 32.042 → **41.441** | 91,6 → **76,0** | 20,7 → 17,1 → **16,9** | 18,1 → **14,1** | 22,8 → 14,7 → **12,1** | 51,8 → 52,2 → **23,2** | 1,00 → **1,19** |
| **Coreia do Sul** | 14.378 → 32.886 → **55.071** | 35.978 → **98.259** | 123,6 → **137,4** | 36,8 → 30,5 → **30,0** | 33,8 → **35,0** | 25,2 → 26,1 → **26,6** | 93,2 → 90,8 → **87,3** | 2,43 → **4,94** |
| **China** | 1.667 → 6.298 → **23.841** | 3.280 → **45.834** | 168,3 → **288,1** | 23,9 → 39,3 → **39,7** | 45,5 → **42,7** | — → 31,7 → **24,8** | 78,7* → 91,9 → **91,2** | 1,29 → **2,58** |
| **Polônia** | 12.821 → 21.569 → **45.153** | 29.750 → **92.968** | 124,4 → **140,6** | — → 19,1 → **17,0** | 16,8 → **18,1** | — → 16,4 → **16,1** | 58,6* → 78,2 → **78,1** | 0,56 → **1,56** |
| **Chile** | 10.955 → 20.923 → **30.268** | 32.690 → **64.104** | 122,7 → **103,5** | 23,8 → 23,4 → **23,7** | 25,1 → **22,0** | 18,4 → 12,8 → **9,4** | 9,7 → 14,6 → **12,6** | — → **0,39** *(22)* |
| **México** | 17.170 → 20.277 → **21.970** | 50.430 → **48.518** | 92,5 → **78,5** | 18,0 → 20,7 → **23,8** | 19,7 → **18,4** | 19,1 → 18,1 → **20,1** | 43,3 → 77,0 → **79,0** | 0,38 → **0,25** *(24)* |
| **Estados Unidos** | 44.384 → 59.612 → **75.698** | 92.238 → **153.969** | 115,0 → **122,7** | 21,3 → 22,9 → **21,4** | 18,1 → **16,6** | — → 13,0 → — | 74,1 → 73,2 → **55,7** | 2,50 → **3,45** |

*\*China e Polônia: primeiro dado disponível de exportações de manufaturados em `1992`.*

**Síntese estritamente factual do quadro comparado:** Em 1990, Brasil (`$12.633`), Polônia (`$12.821`), Coreia do Sul (`$14.378`) e Chile (`$10.955`) partiam de faixas relativamente próximas de PIB per capita em PPC, enquanto a China estava em `$1.667`. Entre 1990 e 2024, Coreia do Sul (+283%), Polônia (+252%), Chile (+176%) e China (+1.330%) apresentaram ganhos expressivos de renda per capita, produtividade por ocupado e PTF; no mesmo intervalo, Brasil (+56% no PIB pc PPC; PTF de 100 para 76 em 2023) e México (+28%; PTF de 100 para 78,5) registraram convergência muito mais lenta e queda acumulada da PTF medida pela PWT. Em termos estruturais, o Brasil combina taxa de investimento (16,9% em 2024) e poupança bruta (14,1%) abaixo das médias dos pares asiáticos e andino, além da maior contração relativa nas exportações de manufaturados entre os 7 países (`51,8%` em 1990 → `23,2%` em 2024).
