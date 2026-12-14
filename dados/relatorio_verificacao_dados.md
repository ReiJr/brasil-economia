# Relatório de Verificação e Auditoria de Dados — Painel Macroeconômico Base (1989–2026)

**Responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data da extração auditada:** 14/12/2026 (UTC)  
**Scripts reproduzíveis:**
- Coleta bruta (APIs oficiais): `dados/coletar_painel_base.py` → `dados/raw/` + `dados/raw/manifesto_extracao.json`
- Processamento e validação (offline, a partir de `dados/raw/`): `dados/processar_e_validar.py` → `dados/processed/` (`painel_mensal_bcb.csv`, `painel_trimestral_ibge.csv`, `painel_anual_consolidado.csv`, `resumo_validacao.json`)

> **Nota de Protocolo Metodológico:** Este relatório apresenta estritamente **fatos empíricos verificados** em fontes públicas primárias (BCB, IBGE e Ipeadata), metadados de cobertura, validações cruzadas e alertas de quebras metodológicas. Não contém inferências causais nem juízos teóricos/ideológicos.

---

## 1. Resumo Executivo da Coleta e Qualidade

- **Total de séries coletadas:** 22 séries de 3 fontes oficiais (8 BCB SGS, 6 IBGE SIDRA, 8 Ipeadata OData v4).
- **Status global:** **21 séries completas (`ok`)**, **1 série parcial (`parcial`: BCB `1178`, por instabilidade HTTP 502/503 do servidor BCB em duas janelas)** e **0 erros fatais**.
- **Integridade dos dados válidos:** 0 valores nulos/corrompidos na janela analítica 1989–2026 em todas as séries completas.
- **Painéis consolidados gerados em `dados/processed/`:**
  1. `painel_mensal_bcb.csv`: **456 meses** (`1989-01` a `2026-12`), integrando inflação, juros, juro real ex-post (1995-07+), câmbio nominal/real, DBGG, desocupação, rendimento real e salário mínimo real.
  2. `painel_trimestral_ibge.csv`: **123 trimestres** (`1996Q1` a `2026Q3`), com valores correntes (tabela `1846`), índices de volume dessazonalizados (tabela `1621`), taxa de investimento (trimestral e acumulada em 4 trimestres), participação da indústria de transformação no VA e no PIB, e variações QoQ.
  3. `painel_anual_consolidado.csv`: **38 anos** (`1989` a `2026`, com indicador `ano_completo_cnt` distinguindo anos completos até `2025` do ano parcial `2026`).

---

## 2. Tabela Resumo de Todas as Séries Coletadas

### 2.1 Banco Central do Brasil (BCB SGS)

| Código SGS | Indicador | Frequência | Período Efetivo | Nº Obs. Válidas | Lacunas | Status de Qualidade |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `432` | Taxa Selic — Meta definida pelo Copom (% a.a.) | Diária | `1999-03-05` a `2026-12-13` | 10.146 | 0 | **OK** (início oficial do regime de metas/Copom em mar/1999) |
| `1178` | Taxa Selic — Efetiva anualizada base 252 (% a.a.) | Diária | `1989-01-02` a `2023-12-29` | 8.266 | 1 bloco (`2007–2008`) + fim (`2024–2026`) | **PARCIAL** (HTTP 503/502 do BCB em 2 janelas; suprida no painel mensal/anual pela série oficial `4390`) |
| `4390` | Taxa Selic — Acumulada no mês (% a.m.) *[adicionada]* | Mensal | `1989-01` a `2026-12` | 456 | 0 | **OK** (base exata para composição 12m/anual e juro real ex-post) |
| `433` | IPCA — Variação mensal (%) | Mensal | `1989-01` a `2026-11` | 455 | 0 | **OK** (idêntica a IBGE `1737`, diff máx. = 0,0000 p.p.) |
| `1` | Taxa de câmbio nominal USD/BRL — Venda | Diária | `1989-01-02` a `2026-12-11` | 9.512 | 0 | **OK** (atenção: pré-jul/1994 em moedas anteriores ao Real) |
| `11753` | Índice taxa de câmbio real — Dólar americano (IPCA, Jun/1994=100) | Mensal | `1989-01` a `2026-09` | 453 | 0 | **OK** *(ver ajuste de descrição na Seção 3: bilateral USD)* |
| `11752` | Índice taxa de câmbio efetiva real — Cesta (IPCA, Jun/1994=100) *[adicionada]* | Mensal | `1989-01` a `2026-09` | 453 | 0 | **OK** *(cesta multimoedas de parceiros comerciais)* |
| `13762` | Dívida Bruta do Governo Geral — DBGG (% PIB, met. 2008) | Mensal | `2006-12` a `2026-10` | 239 | 0 | **OK** (início metodológico oficial em dez/2006) |

### 2.2 IBGE (API de Metadados + API SIDRA)

| Tabela SIDRA | Variável / Recorte | Frequência | Período Efetivo | Nº Obs. Válidas | Lacunas | Status de Qualidade |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `1846` | CNT — Valores a preços correntes (`v/585`, `c11255/all`, 23 setores, R$ mi) | Trimestral | `1996Q1` a `2026Q3` | 2.829 (123 tri × 23 cat.) | 0 | **OK** (início oficial do SCN trimestral ref. 2010 em 1996Q1) |
| `1621` | CNT — Índice de volume com ajuste sazonal (`v/584`, `c11255/all`, 21 setores, 1995=100) | Trimestral | `1996Q1` a `2026Q3` | 2.583 (123 tri × 21 cat.) | 0 | **OK** |
| `6381` | PNAD Contínua — Taxa de desocupação (`v/4099`, %) | Trim. móvel (mensal) | `2012-03` a `2026-10` | 176 | 0 | **OK** (início oficial da PNAD Contínua em mar/2012) |
| `6387` | PNAD Contínua — Rendimento médio real **efetivo** (`v/5935`, R$) | Trim. móvel (mensal) | `2012-03` a `2026-10` | 176 | 0 | **OK** *(ver nota na Seção 3: efetivo vs. habitual)* |
| `6390` | PNAD Contínua — Rendimento médio real **habitual** (`v/5933`, R$) *[adicionada]* | Trim. móvel (mensal) | `2012-03` a `2026-10` | 176 | 0 | **OK** *(rendimento habitualmente recebido de todos os trabalhos)* |
| `1737` | IPCA — Variação mensal (`v/63`, %) *[adicionada para validação cruzada]* | Mensal | `1980-01` a `2026-11` | 563 *(1 `"..."` em 1979-12)* | 0 | **OK** (fonte primária direta do IPCA) |

### 2.3 Ipeadata (API OData v4)

| `SERCODIGO` | Descrição Oficial (Metadados OData) | Frequência | Período Total (1989+) | Nº Obs. Total (1989+) | Lacunas (1989+) | Status de Qualidade |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `SCN10_PIBG10` | PIB — preços de mercado — var. real anual (% a.a.) | Anual | `1901`–`2025` (`1989`–`2025`) | 125 (37) | 0 | **OK** (cobre 1989–1995 via encadeamento oficial IPEA/IBGE) |
| `SCN10_VAITG10` | PIB — indústria de transformação — var. real anual (% a.a.) | Anual | `1948`–`2025` (`1989`–`2025`) | 78 (37) | 0 | **OK** |
| `SCN10_PIBPBG10` | PIB — preços básicos — var. real anual (% a.a.) | Anual | `1996`–`2025` (`1996`–`2025`) | 30 (30) | 0 | **OK** |
| `SCN10_FBKFG10` | Formação bruta de capital fixo — var. real anual (% a.a.) | Anual | `1971`–`2025` (`1989`–`2025`) | 55 (37) | 0 | **OK** |
| `SCN10_FBKFPIBV10` | Taxa de investimento — FBKF/PIB a preços correntes (%) | Anual | `1995`–`2022` (`1995`–`2022`) | 28 (28) | 0 | **OK** (defasada em relação às CNT 2023–2025; útil para checagem e ano 1995) |
| `GAC12_SALMINRE12` | Salário mínimo real (R$ constantes do último mês) | Mensal | `1940-07`–`2026-11` (`1989-01`+) | 1.037 (455) | 0 | **OK** (deflacionado pelo INPC desde abr/1979) |
| `BM12_TJOVER12` | Taxa de juros — Over/Selic — acumulada no mês (% a.m.) | Mensal | `1974-01`–`2026-12` (`1989-01`+) | 633 (456) | 0 *(3 nulos em 1986)* | **OK** (espelho oficial BCB via Ipeadata) |
| `BM12_ERC12` | Taxa de câmbio comercial — média mensal (R$/US$) | Mensal | `1953-01`–`2026-11` (`1989-01`+) | 887 (455) | 0 | **OK** (pré-1993 aparece como `0.0000` pelos cortes de zeros monetários) |

---

## 3. Séries que Exigiram Ajuste de Código, Consulta ou Contingência

1. **BCB `11753` vs. `11752` (Câmbio Real Bilateral vs. Efetivo Multimoedas):**  
   A verificação nos metadados do BCB mostrou que o código **`11753`** corresponde ao *Índice da taxa de câmbio real (IPCA) — Jun/1994=100 — Dólar americano* (bilateral), enquanto a taxa de câmbio **efetiva** real (cesta ponderada de moedas de parceiros comerciais, IPCA, Jun/1994=100) é o código **`11752`**. Ambas foram extraídas e incluídas nos painéis tratados.
2. **IBGE SIDRA `6387` vs. `6390` (Rendimento Efetivo vs. Habitual):**  
   A leitura direta da API de metadados do IBGE (`agregados/6387/metadados`) revelou que a tabela `6387` (variável `5935`) mede o rendimento médio real **efetivamente recebido** em todos os trabalhos, enquanto o rendimento **habitualmente recebido** corresponde à tabela **`6390`** (variável `5933`). Ambas foram coletadas e incorporadas aos painéis. Recomenda-se atualizar a descrição da tabela `6387` em `dados/catalogo_series_oficiais.md`.
3. **BCB `1178` (Instabilidade HTTP 503/502) e Inclusão de BCB `4390`:**  
   Durante a extração na API do BCB (`api.bcb.gov.br`), respostas intermitentes de indisponibilidade (`HTTP 503 Service Unavailable` / `HTTP 502 Bad Gateway`) impediram o fechamento completo de duas janelas da série diária `1178` (`2007–2008` e `2024–2026`), deixando-a com status **parcial** (8.266 observações, 1989–2006 e 2009–2023). Para evitar qualquer lacuna no cálculo do juro real ex-post, coletou-se a série oficial mensal **`BCB 4390`** (*Selic acumulada no mês, % a.m.*, 1989–2026, 456 meses sem falhas), cuja composição geométrica em 12 meses é inclusive metodologicamente mais precisa do que médias simples de taxas diárias anualizadas.
4. **Ipeadata OData v4 (`$filter` rejeitado pelo servidor):**  
   O servidor OData do Ipeadata retornou `HTTP 400/500` em consultas com filtros complexos (`startswith`/`contains` em `Metadados`), mas respondeu com 100% de estabilidade às consultas diretas por código (`Metadados('{SERCODIGO}')` e `ValoresSerie(SERCODIGO='{SERCODIGO}')`). Adicionalmente, a série de PIB per capita real anual em PPC/constantes será complementada em etapa posterior via Banco Mundial (WDI) / Penn World Table (PWT) para comparações internacionais.

---

## 4. Validações Cruzadas Entre Fontes Oficiais

Para assegurar consistência entre instituições antes do uso analítico dos painéis, `dados/processar_e_validar.py` executou quatro auditorias cruzadas automáticas:

| Checagem Cruzada | Sobreposição | Diferença Máxima Absoluta | Avaliação |
| :--- | :---: | :---: | :--- |
| **IPCA mensal:** BCB `433` vs. IBGE SIDRA `1737` | 455 meses (`1989-01` a `2026-11`) | **0,0000 p.p.** | Aderência exata (100% idênticas). |
| **Taxa de investimento anual (FBKF/PIB):** IBGE `1846` (soma 4 tri) vs. Ipeadata `SCN10_FBKFPIBV10` | 27 anos (`1996`–`2022`) | **0,0038 p.p.** | Aderência virtualmente exata; pequenas diferenças decimais refletem revisões do SCN Anual vs. Trimestral. |
| **Selic acumulada mensal:** BCB `4390` vs. Ipeadata `BM12_TJOVER12` | 456 meses (`1989-01` a `2026-12`) | **0,0500 p.p.** | Alta consistência (pequena diferença pontual de arredondamento/mês corrente em aberto). |
| **Selic anual:** composta BCB `4390` vs. média aritmética BCB `1178` | 27 anos completos (`1995`–`2023`, exceto `2007–2008`) | **1,8746 p.p.** *(média abs.: 0,2042 p.p.)* | Diferença esperada em anos de forte variação intra-anual das taxas (ex.: 1995/1999), devido à capitalização composta vs. média aritmética. |

---

## 5. Alertas Metodológicos Verificados na Prática

1. **Quebra Monetária e Hiperinflação Pré-Plano Real (`1989–1994`):**
   - O IPCA mensal atingiu pico de **82,39% em março de 1990**; a inflação anual média de 1989–1994 foi de **1.429,87% a.a.** (pico de **2.477,15%** em 1993).
   - A série bruta `BCB 1` (câmbio nominal) atinge **71.153,00** antes de julho de 1994 (em Cruzeiros/Cruzeiros Reais), caindo para **0,829–0,93** após a conversão para o Real. Já `BM12_ERC12` (convertida retroativamente para R$) zera (`0.0000`) antes de 1993.
   - **Regra aplicada nos painéis tratados:** `cambio_usd_brl_media` só é preenchida a partir de **jul/1994** (no painel mensal) e **1995** (no painel anual); `juro_real_expost_12m_pct` só é calculado a partir de **jul/1995** (primeiro ciclo completo de 12 meses pós-Plano Real) e `juro_real_expost_anual_pct` a partir de **1995**.
2. **Início das Contas Nacionais Trimestrais em `1996Q1` e Emenda 1989–1995:**
   - As tabelas SIDRA `1846` e `1621` (Referência 2010 / SNA 2008) cobrem **`1996Q1` a `2026Q3`** (123 trimestres). Portanto, `taxa_investimento` (via 1846) e `part_ind_transf_va` iniciam em **1996** (com ponto adicional de taxa de investimento em **1995** na série anual `SCN10_FBKFPIBV10`: 20,29%).
   - Para taxas de crescimento real de **1989–1995** (`SCN10_PIBG10`, `SCN10_VAITG10`, `SCN10_FBKFG10`), o Ipeadata encadeia três sistemas metodológicos históricos do IBGE (Contas Consolidadas até 1990; SCN Ref. 1985 de 1991–1995; SCN Ref. 2010 a partir de 1996).
   - **Ano de 2026 incompleto:** Os dados de 2026 cobrem até `2026Q3` (CNT), `2026-10` (PNAD Contínua e DBGG), `2026-11` (IPCA e salário mínimo real) e `2026-12` parcial (Selic/câmbio até 11–13/12). Por rigor estatístico, **2026 está sinalizado com `ano_completo_cnt = 0` e excluído das médias anuais fechadas (1989–2025)**.
3. **Início da DBGG (Metodologia 2008) em `dez/2006`:**
   - A série `BCB 13762` começa em **`2006-12`** (55,48% do PIB). Análises fiscais para 1989–2005 não podem usar esta série e demandarão DLSP ou estatísticas fiscais históricas compatibilizadas.
4. **Início da PNAD Contínua em `mar/2012`:**
   - As séries `6381`, `6387` e `6390` começam no trimestre móvel encerrado em **`2012-03`**. Note-se que a média anual de 2012 agrega 10 trimestres móveis (`2012-03` a `2012-12`). Comparações com o mercado de trabalho de 1989–2011 exigem fontes anteriores (PNAD anual antiga / PME) com quebra metodológica explícita.
5. **Convenção do Índice de Câmbio Efetivo Real (`BCB 11752` e `11753`):**
   - Base `Jun/1994 = 100`. Valores **mais altos** indicam **moeda brasileira mais depreciada em termos reais** (maior competitividade-preço externa), e valores **mais baixos** indicam **apreciação real**.

---

## 6. Quadro Panorâmico — Estatísticas Descritivas Verificadas (1989–2025)

*Todas as médias abaixo foram calculadas exclusivamente por código (`dados/processar_e_validar.py`) sobre anos civis completos (`1989–2025`). Números entre parênteses indicam o número de anos disponíveis quando a série não cobre todo o subperíodo.*

### 6.1 Médias por Período Histórico (Ciclos Macroeconômicos)

| Período | PIB Real (% a.a.) | Ind. Transf. (% a.a.) | Taxa Invest. FBKF/PIB (%) | Ind. Transf. (% VA) | IPCA Anual (% a.a.) | Juro Real ex-post (% a.a.) | Câmbio Efet. Real (idx) | DBGG Dez. (% PIB) | Desocupação Média (%) | Salário Mín. Real (R$ const.) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1989–1994** (Pré-Real) | 1,68 | 0,78 | — | — | 1.429,87 | — | 93,02 | — | — | 581,69 |
| **1995–2002** (Pós-Real / Tripé) | 2,43 | 0,80 | 18,28 *(7)* | 14,70 *(7)* | 9,25 | 15,95 | 92,10 | — | — | 699,98 |
| **2003–2010** (Expansão / Commodities) | 4,08 | 3,18 | 18,15 | 16,50 | 5,79 | 8,43 | 103,38 | 55,83 *(5)* | — | 1.027,36 |
| **2011–2014** (Desaceleração) | 2,35 | -0,45 | 20,53 | 12,67 | 6,17 | 3,43 | 85,03 | 53,19 | 7,16 *(3)* | 1.360,88 |
| **2015–2016** (Recessão) | -3,41 | -6,63 | 16,68 | 12,36 | 8,48 | 4,82 | 108,59 | 67,67 | 9,88 | 1.420,86 |
| **2017–2019** (Recuperação Lenta) | 1,44 | 1,09 | 15,04 | 12,24 | 3,67 | 3,65 | 104,62 | 74,48 | 12,42 | 1.478,20 |
| **2020–2025** (Pandemia e Pós-Pand.) | 2,24 | 0,17 | 17,05 | 14,07 | 5,68 | 3,82 | 131,75 | 77,45 | 9,57 | 1.514,55 |

### 6.2 Médias por Década Civil

| Década | PIB Real (% a.a.) | Ind. Transf. (% a.a.) | Taxa Invest. (% PIB) | Ind. Transf. (% VA) | IPCA Anual (% a.a.) | Juro Real ex-post (% a.a.) | Câmbio Efet. Real (idx) | DBGG Dez. (% PIB) | Desocupação (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1990–1999** | 1,75 | -0,03 | 18,33 *(4)* | 14,45 *(4)* | 665,41 | 20,38 *(5)* | 85,20 | — | — |
| **2000–2009** | 3,39 | 2,47 | 17,93 | 16,21 | 6,66 | 8,94 | 109,97 | 56,85 *(4)* | — |
| **2010–2019** | 1,44 | -0,26 | 18,11 | 12,71 | 5,85 | 3,80 | 94,82 | 62,33 | 9,81 *(8)* |
| **2020–2025** | 2,24 | 0,17 | 17,05 | 14,07 | 5,68 | 3,82 | 131,75 | 77,45 | 9,57 |

### 6.3 Oito Fatos Empíricos Verificados (Marcos da Série Histórica)

1. **Crescimento médio do PIB real (1989–2025):** média aritmética simples de **2,23% a.a.** em 1989–2025 (e **2,34% a.a.** no recorte pós-Real 1995–2025), com máximo em **2010 (+7,53%)** e mínimo em **1990 (-4,35%)**, seguido pelas recessões de **2015 (-3,55%)**, **2016 (-3,28%)** e **2020 (-3,28%)**.
2. **Desempenho e peso da Indústria de Transformação:** o crescimento real médio da indústria de transformação foi inferior ao do PIB em todos os subperíodos (inclusive negativo em 2011–2014 e 2015–2016). Sua participação no Valor Adicionado (IBGE 1846) partiu de **14,95% em 1996**, atingiu pico da série em **2004 (17,79%)**, recuou ao piso em **2019 (12,01%)** e registrou **13,81% em 2025**.
3. **Taxa de Investimento (FBKF/PIB a preços correntes, 1996–2025):** oscilou entre o máximo anual de **20,91% (2013)** e o mínimo de **14,56% (2017)**, permanecendo em **16,68% em 2025** (abaixo da média de 20,53% observada em 2011–2014).
4. **Juro Real ex-post (Selic composta anual deflacionada pelo IPCA, 1995–2025):** média de **8,13% a.a.** em 31 anos pós-Real, com trajetória decrescente entre **1995–2002 (15,95% a.a.)**, **2003–2010 (8,43% a.a.)** e **2011–2019 (~3,8% a.a.)**, atingindo terreno negativo em **2020 (-1,69%)** e **2021 (-5,11%)** e voltando a subir para **8,04% (2023)**, **5,78% (2024)** e **9,66% (2025)**.
5. **Trajetória da DBGG (% do PIB, BCB 13762, dez/2006–out/2026):** mínimo mensal em **dez/2011 (51,27%)**, salto acentuado a partir de 2014–2016 até o pico pandêmico de **87,66% em out/2020**, recuo para **71,68% em dez/2022** e nova alta até **78,64% em dez/2025** e **83,70% em out/2026**.
6. **Mercado de Trabalho (PNAD Contínua, mar/2012–out/2026):** a taxa de desocupação atingiu pico de **14,9% no trimestre móvel encerrado em set/2020** e recuou até o piso histórico da série de **5,1% em dez/2025 e out/2026**.
7. **Rendimento Real e Salário Mínimo Real:** o rendimento médio mensal real habitual (`IBGE 6390`) passou de média anual de **R$ 3.204 em 2012** para **R$ 3.654 em 2025** (atingindo R$ 3.791 na média jan–out/2026); já o salário mínimo real (`GAC12_SALMINRE12`, em R$ constantes de nov/2026) mais que dobrou da média de **R$ 617 em 1995** para **R$ 1.607 em 2025**.
8. **Câmbio Efetivo Real (BCB 11752, Jun/1994=100):** apresentou fases marcadas de apreciação real em **1995–1998 (~70)** e **2010–2014 (mínimo anual de 74,97 em 2011)** e de depreciação real em **2002–2004 (~133–137)** e **2020–2025 (média de 131,75; pico anual de 144,60 em 2021)**.

---

## 7. Próximas Expansões Recomendadas (para Estudos Temáticos)

Para estudos específicos conduzidos em conjunto com os Agentes 2 e 3, recomenda-se acoplar posteriormente ao painel base:
- **Tesouro Nacional (RTN):** resultado primário, despesas obrigatórias e **investimento público federal (% PIB)**;
- **FGV IBRE (Observatório da Produtividade):** produtividade do trabalho e PTF;
- **Comex Stat (MDIC):** exportações/importações por intensidade tecnológica;
- **Banco Mundial (WDI) / Penn World Table (PWT):** PIB per capita PPC e comparação internacional (Coreia do Sul, China, Polônia, Chile, México).
