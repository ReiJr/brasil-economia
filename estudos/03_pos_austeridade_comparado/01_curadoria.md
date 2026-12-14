# Estudo 03 — Curadoria Bibliográfica e de Dados: O "Pós" da Austeridade (Análise Internacional Comparada, 1985–2025)

**Responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data da auditoria:** 14/12/2026  
**Scripts e bases geradas:**
- Coleta bruta: `dados/coletar_episodios_austeridade.py` → `dados/raw/estudo03/` + `manifesto_extracao_estudo03.json` (41/41 séries coletadas, 0 erros)
- Processamento e validação (offline): `dados/processar_episodios_austeridade.py` →
  - `dados/processed/painel_austeridade_internacional.csv` (451 linhas × 32 colunas: 11 países × 41 anos, `1985–2025`)
  - `dados/processed/painel_event_study_episodios.csv` (192 linhas × 22 colunas: 14 episódios em tempo de evento $\tau \in [-3, +10]$)
  - `dados/processed/resumo_episodios_austeridade.json`

> **Conformidade com o `PROTOCOLO_METODOLOGICO.md`:** Este documento separa estritamente (i) **fatos empíricos verificados** em bases internacionais oficiais (World Bank WDI, IMF DataMapper WEO/PFMH, Penn World Table 11.0 e OCDE via FRED), (ii) **premissas e mecanismos causais** das duas grandes vertentes da literatura econômica (*steelmanning* simétrico), e (iii) **alertas metodológicos** que restringem o que os dados permitem concluir.

---

## 1. Pergunta de Pesquisa e Recorte Temporal

Simulações macroeconômicas de curto/médio prazo (horizontes de 3 a 5 anos) tendem a capturar principalmente o **custo contracionista inicial** de consolidações fiscais puras. A questão central do Estudo 03 é empírica e de horizonte longo:

> **O que ocorre nos anos $t+4$ a $t+10$ após ajustes fiscais severos em economias reais? Quando a consolidação reduz a dívida/PIB e abre espaço para recuperação do investimento, do emprego e da produtividade — e quando produz estagnação prolongada, histerese ou alta paradoxal da relação dívida/PIB?**

---

## 2. Revisão Bibliográfica Simétrica (*Steelmanning*)

### 2.1 Vertente Ortodoxa — Consolidação Crível e Assimetria Gasto vs. Imposto

**Autores e obras centrais:**
- **Giavazzi & Pagano (1990)** — *"Can Severe Fiscal Contractions Be Expansionary? Tales of Two Small European Countries"*, *NBER Macroeconomics Annual*, vol. 5 (analisando Dinamarca 1983–86 e Irlanda 1987–89).
- **Alesina & Ardagna (2010)** — *"Large Changes in Fiscal Policy: Taxes versus Spending"*, *Tax Policy and the Economy* (NBER), vol. 24, pp. 35–68.
- **Alesina, Favero & Giavazzi (2019)** — *Austerity: When It Works and When It Doesn't* (Princeton University Press) e artigo-síntese *"Effects of Austerity: Expenditure- and Tax-Based Approaches"*, *Journal of Economic Perspectives*, vol. 33(2), pp. 141–162.

**Melhor versão da tese (mecanismos causais):**
1. **Composição importa decisivamente:** Planos plurianuais de consolidação baseados em **cortes de despesas correntes e transferências** (*expenditure-based*) têm custo recessivo muito menor (frequentemente próximo de zero na média de 3–5 anos) e maior probabilidade de estabilizar/reduzir a dívida/PIB do que planos baseados em **aumentos de impostos** (*tax-based*), que distorcem oferta de trabalho e retorno do capital, desencadeando recessões profundas.
2. **Canal de credibilidade, juros e expectativas:** Em países próximos de estresse fiscal, um ajuste crível reduz o prêmio de risco soberano e os juros longos, reancora expectativas de solvência (menor risco de tributação futura ou calote) e estimula o **investimento privado** (*crowding-in*), compensando parcial ou totalmente a retração da demanda pública no horizonte de médio/longo prazo ($t+3$ a $t+10$).
3. **Acompanhamento monetário e reformas de oferta:** Quando combinada com política monetária acomodatícia (queda de juros reais), câmbio flexível e reformas estruturais (mercado de trabalho/previdência/abertura), a consolidação tende a produzir recuperações sustentadas (casos clássicos: **Suécia 1993–98**, **Canadá 1994–99**, **Irlanda 1987–90**).

**O que a tese prevê nos dados ($t+4$ a $t+10$):** Queda persistente da relação dívida/PIB, compressão dos juros soberanos de 10 anos, recuperação da FBKF (% PIB) e retomada do PIB per capita acima da trajetória pré-crise, especialmente nos ajustes centrados em despesa.

**Onde encontra tensão empírica:** Em episódios sem moeda própria ou com juros já no limite inferior (*Zero Lower Bound*), mesmo cortes acentuados de gasto coexistiram com contrações severas e lentíssima recuperação do investimento e da PTF (**Grécia 2010–18**, **Itália 2011–19**, **Reino Unido 2010–16** com estagnação de PTF); além disso, críticos (Guajardo, Leigh & Pescatori, FMI 2014; Jordà & Taylor 2016) apontam que parte dos sucessos *expenditure-based* dos anos 1990 coincidiu com fortes desvalorizações cambiais e expansão externa dos parceiros comerciais.

---

### 2.2 Vertente Heterodoxa / Novo-Keynesiana Crítica — Multiplicadores Estado-Dependentes e Histerese

**Autores e obras centrais:**
- **Blanchard & Leigh (2013)** — *"Growth Forecast Errors and Fiscal Multipliers"*, IMF Working Paper 13/1 e *American Economic Review*, vol. 103(3), pp. 117–120.
- **Blyth (2013)** — *Austerity: The History of a Dangerous Idea* (Oxford University Press).
- **Jordà & Taylor (2016)** — *"The Time for Austerity: Estimating the Average Treatment Effect of Fiscal Policy"*, *The Economic Journal*, vol. 126(590), pp. 219–255.
- **Fatás & Summers (2018)** — *"The Permanent Effects of Fiscal Consolidations"*, *Journal of International Economics*, vol. 112, pp. 238–250.

**Melhor versão da tese (mecanismos causais):**
1. **Multiplicadores grandes em recessão e sob restrição monetária:** Blanchard & Leigh (2013) mostraram que, no pós-2008, o multiplicador fiscal efetivo superou amplamente 1 (entre ~0,9 e 1,7 contra ~0,5 assumido nas projeções oficiais), porque famílias/empresas estavam restritas ao crédito e os bancos centrais no ZLB (ou países presos a união monetária) não conseguiam compensar o choque fiscal. Jordà & Taylor (2016) estimaram perdas de PIB significativamente maiores quando a consolidação ocorre em *slumps* (recessões) do que em *booms*.
2. **Histerese e cicatrizes permanentes sobre o PIB potencial:** Fatás & Summers (2018) argumentam que contrações fiscais temporárias deixam sequelas permanentes no produto potencial via (i) desemprego de longa duração e perda de capital humano, (ii) corte no investimento público e privado (menor estoque de capital), e (iii) redução de P&D e inovação (menor PTF).
3. **Austeridade autoderrotada ("efeito denominador"):** Quando o multiplicador é alto e a contração do PIB nominal é profunda, a dívida/PIB **sobe em vez de cair** durante anos (e a perda de arrecadação exige novos cortes pró-cíclicos), criando espirais recessivas como na **Grécia (2010–18)**, **Argentina (1998–2001)** e estagnação prolongada na **Itália (2011–19)**.

**O que a tese prevê nos dados ($t+4$ a $t+10$):** PIB per capita abaixo da tendência pré-ajuste mesmo uma década depois, queda estrutural da FBKF (% PIB) e da PTF, desemprego elevado prolongado e dívida/PIB mais alta em $t+5$ / $t+10$ do que em $t_0-1$ (especialmente em regimes de câmbio fixo / Euro).

**Onde encontra tensão empírica:** Tem maior dificuldade para explicar a rápida reversão da dívida/PIB e forte recuperação do PIB per capita, emprego e PTF observadas em **Suécia (1993–98)**, **Canadá (1994–99)**, **Irlanda (1987–90)** e, após contração inicial severa sob câmbio fixo, a convergência pós-2012 de **Letônia** e **Estônia** (que contaram com baixíssima dívida inicial, fundos estruturais da UE e integração comercial nórdica/báltica).

---

### 2.3 Fator Mediador Central a Testar no Agente 2

A síntese das duas vertentes aponta **quatro dimensões empiricamente testáveis** no painel de 14 episódios coletado:
1. **Regime cambial e monetário:** Moeda própria com desvalorização real + corte de juros (`SWE`, `CAN`, `GBR`, `BRA`) vs. câmbio fixo / Zona do Euro (`GRC`, `ITA`, `PRT`, `IRL 2010`, `LVA`, `EST`, `ARG 1998`).
2. **Composição do ajuste:** Corte de despesa primária vs. aumento de receita (e proteção vs. corte do investimento).
3. **Condição inicial:** Dívida/PIB inicial, nível de juros soberanos e estado do ciclo (recessão sincronizada vs. expansão global).
4. **Horizonte temporal:** Contraste explícito entre o custo de curto prazo ($t_0 \dots t_f$) e o resultado de longo prazo ($t_0+5$ e $t_0+10$).

---

## 3. Quadro dos 14 Episódios Históricos (11 Países, 1985–2025)

*Todos os números abaixo foram calculados automaticamente por `dados/processar_episodios_austeridade.py` a partir dos arquivos brutos em `dados/raw/estudo03/`. PIB per capita (`NY.GDP.PCAP.KD`) e PTF (`PWT 11.0`) estão indexados em $t_0 - 1 = 100$.*

| Episódio ($t_0$–$t_f$) | Regime Cambial / Monetário | Vertente de Referência | Dívida Bruta IMF (% PIB): $t_0-1 \to t_f \to t_0+10$ | PIB Real Médio (% a.a.): Ajuste / Pós ($t_f+1..5$) | PIB pc Real ($t_0-1=100$): $t_f \to t_0+10$ | FBKF (% PIB): Pré / Ajuste / Pós | Desemprego (%): Pré / Pico / $t_0+10$ | Juro 10Y (%): Pré $\to t_f \to t_0+10$ | PTF PWT ($t_0-1=100$): $t_f \to t_0+10$ |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Suécia (1993–1998)** | Moeda própria / flutuante (pós-1992) | Ortodoxa | `66,1`* $\to$ 65,4 $\to$ **49,5** *(2003)* | 2,51 / **2,87** | 113,5 $\to$ **129,1** | 22,8 / 19,7 / 21,6 | 5,7 / 10,4 / **5,6** | 10,0 $\to$ 5,0 $\to$ **4,6** | 109,8 $\to$ **116,6** |
| **Canadá (1994–1999)** | Moeda própria / flutuante | Ortodoxa | 94,7 $\to$ 89,0 $\to$ **71,9** *(2004)* | 3,70 / **2,98** | 117,3 $\to$ **129,2** | 18,7 / 19,6 / 20,1 | 11,4 / 10,4 / **7,2** | 7,3 $\to$ 5,5 $\to$ **4,6** | 103,2 $\to$ **105,5** |
| **Irlanda (1987–1990)** | SME + desvalorização 1986 + UE | Ortodoxa | — $\to$ — $\to$ **61,6** *(1997)* | 6,04 / **4,67** | 127,3 $\to$ **182,1** | 17,8 / 17,7 / 17,2 | 18,1 / 18,8 / **10,2** | 11,4 $\to$ 10,4 $\to$ **6,3** | 117,3 $\to$ **150,7** |
| **Irlanda (2010–2014)**† | Zona do Euro | Mista *(alerta 2015+)* | 61,8 $\to$ 101,5 $\to$ **57,1**† *(2020)* | 2,89 / **9,72**† | 112,0 $\to$ **174,2**† | 21,2 / 18,4 / 34,4† | 12,6 / 15,5 / **5,6** | 5,2 $\to$ 2,4 $\to$ **-0,1** | 106,6 $\to$ **113,5**† |
| **Letônia (2009–2012)** | Câmbio fixo ao Euro (desval. interna) | Ortodoxa / Báltico | 19,3 $\to$ 44,4 $\to$ **37,9** *(2019)* | -2,34 / **2,79** | 95,7 $\to$ **122,6** | 33,4 / 23,3 / 22,5 | 7,7 / 19,5 / **6,3** | — | 101,7 $\to$ **112,9** |
| **Estônia (2009–2011)** | Currency board → Euro (2011) | Ortodoxa / Báltico | 4,7 $\to$ 7,6 $\to$ **9,0** *(2019)* | -1,52 / **2,74** | 94,8 $\to$ **123,3** | 31,1 / 23,4 / 25,9 | 5,5 / 16,7 / **4,5** | — | 99,4 $\to$ **111,0** |
| **Portugal (2011–2014)** | Zona do Euro (Troika → pós-2015) | Mista / Heterodoxa | 99,9 $\to$ 132,5 $\to$ **123,9** *(2021)* | -1,50 / **2,52** | 95,6 $\to$ **105,3** | 20,7 / 16,1 / 17,0 | 10,8 / 16,2 / **6,7** | 5,4 $\to$ 3,8 $\to$ **0,3** | 97,9 $\to$ **96,8** |
| **Grécia (2010–2018)** | Zona do Euro | Heterodoxa / Crítica | 128,5 $\to$ 189,6 $\to$ **209,9** *(2020)* | -2,46 / **1,88** | 82,0 $\to$ **76,4** | 20,4 / 12,4 / 13,7 | 9,6 / 27,7 / **15,9** | 5,2 $\to$ 4,2 $\to$ **1,3** | 82,1 $\to$ **81,7** |
| **Itália (2011–2019)** | Zona do Euro | Heterodoxa / Histerese | 118,8 $\to$ 133,9 $\to$ **145,8** *(2021)* | 0,08 / **1,32** | 100,8 $\to$ **101,1** | 20,2 / 17,8 / 21,0 | 8,4 / 12,7 / **9,5** | 4,0 $\to$ 2,0 $\to$ **0,8** | 95,7 $\to$ **94,6** |
| **Reino Unido (2010–2016)** | Moeda própria / flutuante + QE | Debate intenso | 64,6 $\to$ 87,2 $\to$ **104,4** *(2020)* | 1,98 / **0,87** | 108,9 $\to$ **102,0** | 17,0 / 17,1 / 18,7 | 7,7 / 8,3 / **4,5** | 3,7 $\to$ 1,3 $\to$ **0,4** | 101,4 $\to$ **97,1** |
| **Argentina (1998–2001)** | Conversibilidade / câmbio fixo USD | Heterodoxa / Crise | 31,7 $\to$ 48,0 $\to$ **53,8** *(2008; pico 125 em 2003)* | -1,18 / **4,77**‡ | 90,9 $\to$ **119,4**‡ | 19,4 / 17,1 / 15,7 | 14,8 / 17,3 / **7,8** | — | 89,0 $\to$ **101,2** |
| **Argentina (2018–2019)** | Moeda própria / FMI + desval. | Heterodoxa / Crise | 57,0 $\to$ 89,8 $\to$ **80,1** *(2025; pico 153 em 2023)* | -2,31 / **0,67** | 94,0 $\to$ **98,3** *(2025)* | 15,2 / 14,7 / 16,7 | 8,4 / 9,8 / **7,1** | — | 92,8 $\to$ **87,3** *(2023)* |
| **Brasil (1999–2002)** | Moeda própria / Tripé Macro | Ortodoxa moderada | `62,2`* $\to$ 76,1 $\to$ **64,7** *(2009)* | 2,32 / **4,03** | 103,8 $\to$ **123,3** | 18,5 / 17,9 / 17,2 | 10,2 / 11,1 / **9,4** | — | 94,3 $\to$ **94,8** |
| **Brasil (2015–2019)** | Moeda própria / Teto de Gastos | Debate central BR | 61,6 $\to$ 87,1 $\to$ **93,3**§ *(2025)* | -0,50 / **2,23** | 93,9 $\to$ **104,4** *(2025)* | 19,9 / 15,7 / 17,1 | 6,8 / 12,8 / **6,0** | — | 89,6 $\to$ **86,5** *(2023)* |

*\*Suécia: dívida IMF inicia em 1993 (`66,1%`); Brasil 1999–2002: dívida IMF inicia em 2000 (`62,2%`).*  
*†Irlanda pós-2015: **ALERTA METODOLÓGICO CRÍTICO** ("Leprechaun Economics") — ver Seção 4.2.*  
*‡Argentina 1998–2001: a recuperação de 2003–2008 ocorre **após** o colapso do câmbio fixo, default soberano (2001–02) e desvalorização massiva, não como continuidade do ajuste sob conversibilidade.*  
*§Brasil Dívida Bruta IMF (`GGXWDG_NGDP`): inclui títulos livres na carteira do BCB (~13–15 p.p. acima da DBGG-BCB `13762`: 74,4% em 2019 e 78,6% em 2025).*

---

## 4. Auditoria de Qualidade dos Dados e Alertas Metodológicos Obrigatórios

### 4.1 Cobertura e Validações Cruzadas (41/41 Séries OK)

| Fonte | Séries Coletadas | Cobertura Efetiva | Validação Cruzada / Observação |
| :--- | :---: | :---: | :--- |
| **World Bank WDI** | 13 indicadores × 11 países | `1985`–`2025` *(PIB pc PPC desde 1990; Desemprego OIT desde 1991; Gini até 2024)* | PIB real WDI vs. IMF WEO (434 obs comuns): mediana da diferença = **0,029 p.p.** Desemprego WDI vs. IMF (382 obs): mediana = **0,088 p.p.** |
| **IMF DataMapper (WEO + PFMH)** | 10 indicadores × 11 países | `1985`–`2025` *(PFMH `pb, rev, exp, prim_exp, ie` até `2024`)* | Identidade contábil `pb == rev - prim_exp` (408 obs comuns): diferença máxima absoluta = **0,0000 p.p.** |
| **FRED / Penn World Table 11.0** | 11 países (`RTFPNA{ISO2}A632NRUG`) | `1954`/`1994`–`2023` *(LVA/EST desde 1994)* | 11/11 países com cobertura contínua de PTF até `2023`. |
| **FRED / OECD MEI (Juros 10Y)** | 7 países (`IRLTLT01{ISO2}M156N`) | `SWE` (1986+), `CAN` (1955+), `IRL` (1970+), `PRT` (1993+), `GRC` (1997+), `ITA` (1991+), `GBR` (1960+) até `2026-10` | Suprimento crucial para a lacuna de `FR.INR.RINR` no WDI (que cobre apenas 6/11 países — ausente para países da Zona do Euro pós-1999 e Suécia pós-2006). Calculamos `juro_soberano_10y_real_pct` (Fisher ex-post). |

### 4.2 Seis Alertas Metodológicos Críticos para o Agente 2

1. **Irlanda pós-2015 ("Leprechaun Economics"):**  
   Em 2015, o PIB real oficial da Irlanda saltou ~25% em um único ano devido à relocalização contábil de propriedade intelectual (patentes) e aeronaves de leasing por corporações multinacionais atraídas pelo regime tributário irlandês. Isso inflaciona artificialmente `PIB`, `PIB per capita` e `FBKF/PIB` (que salta de `18,4%` para `34,4%`) e derruba artificialmente `Dívida/PIB` (`101,5%` em 2014 → `74,1%` em 2015). **A coluna `alerta_irl_pos2015 = 1` foi incluída nos CSVs; o Agente 2 deve obrigatoriamente apresentar médias de event-study COM e SEM Irlanda 2010–2014 pós-2015 (ou usar emprego/salários como validação doméstica).**
2. **Quebra de Cobertura Institucional na Suécia (`1992 → 1993`) no IMF PFMH:**  
   Nas séries `rev`, `exp` e `prim_exp` do IMF PFMH para a Suécia, até `1992` os dados referem-se ao **Governo Central** (`prim_exp = 40,3%`, `rev = 37,0%`), passando em `1993` para o **Governo Geral** (`prim_exp = 65,1%`, `rev = 58,8%`). **Não** se deve subtrair `1992` de `1998` nessas variáveis! Dentro da cobertura homogênea de Governo Geral (`1993` a `1998`), a Suécia cortou a despesa primária em **-13,0 p.p. do PIB** (`65,1% → 52,1%`) enquanto a receita recuou `-1,5 p.p.` (`58,8% → 57,3%`), confirmando um ajuste fortemente baseado em cortes de gasto.
3. **Diferença Metodológica no Brasil (IMF vs. BCB/RTN):**  
   - **Dívida Bruta:** `GGXWDG_NGDP` (FMI) inclui títulos livres na carteira do BCB (`87,1%` em 2019; `93,3%` em 2025), ficando ~13–15 p.p. acima da DBGG oficial do BCB (`13762`: `74,4%` em 2019; `78,6%` em 2025). Para comparações internacionais homogêneas, usar FMI; para leitura doméstica brasileira, referenciar ambos.
   - **Saldo Primário PFMH (`pb`) no Brasil:** O IMF PFMH usa `ie` = juros **brutos** pagos (sem abater juros recebidos sobre reservas/ativos), produzindo `pb` mais alto do que o primário líquido oficial do BCB (`5793` / RTN). Na análise específica do Brasil (1999–2002 e 2015–2019), o Agente 2 deve cruzar o painel internacional com `painel_anual_expandido.csv` (BCB/RTN).
4. **Choque Comum da COVID-19 (`2020`):**  
   Para episódios iniciados em `2010`–`2011` (`IRL 2010`, `PRT 2011`, `GRC 2010`, `ITA 2011`, `GBR 2010`), a janela `t0 + 9` / `t0 + 10` cai exatamente em **`2020–2021` (pandemia)**, elevando bruscamente dívida/PIB e reduzindo PIB em 2020 por um choque exógeno sanitário. **O Agente 2 deve reportar explicitamente tanto `t0+8 / t0+9` (2019 pré-COVID) quanto `t0+10` e `2023–2025` (pós-COVID) para separar o efeito da austeridade do choque pandêmico.**
5. **Cobertura de `PX.REX.REER` (WDI) e `FR.INR.RINR` (WDI):**  
   - `PX.REX.REER` cobre 9/11 países (ausente no WDI para Argentina e Estônia);
   - `FR.INR.RINR` cobre apenas 6/11 países (ausente na Zona do Euro pós-1999); por isso, para os países europeus/OCDE, o painel traz `juro_soberano_10y_nom_pct` e `juro_soberano_10y_real_pct` (FRED/OCDE).
6. **Correlação vs. Causalidade em *Event Studies* Históricos:**  
   Nenhum episódio real de austeridade ocorre *ceteris paribus*. O pós-austeridade reflete simultaneamente o ajuste fiscal, o regime cambial/monetário, o ciclo global (ex.: boom de commodities 2003–2010 no pós-ajuste do Brasil 1999–2002 e da Argentina pós-2002; QE do BCE/BoE pós-2012; choque COVID em 2020) e reformas estruturais paralelas. O estudo comparado identifica **condições de contexto associadas a trajetórias divergentes**, não causalidade isolada de uma variável única.
