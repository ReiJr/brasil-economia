# Estudo 09 — Modelagem Empírica e Contábil: Balanços Setoriais de Wynne Godley, Moeda Endógena, Re-auditoria do Granger e Determinantes da FBKF no Brasil

**Etapa:** 02 — Análise Empírica, Contabilidade Macroeconômica e Econometria Comparada  
**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data:** Dezembro/2026  
**Scripts Reproduzíveis (`SEED = 202509`, 100% offline):** [`rodar_estudo09_balancos_financiamento.py`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_balancos_financiamento.py) (Blocos 1–4) e [`rodar_estudo09_v2_enriquecido.py`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_v2_enriquecido.py) (enriquecimento v2: Passivo Interno BCB `SGS 4516/4481` e Bloco 5 FGV IBRE)  
**Resultados Gerados:** [`resultados_estudo09.json`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json) e 8 arquivos CSV em `estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/`  
**Conformidade:** [`PROTOCOLO_METODOLOGICO.md`](file:///c:/Users/reina/brasil_economia/PROTOCOLO_METODOLOGICO.md) (separação estrita entre identidade contábil, fato empírico observado e inferência causal; simetria rigorosa entre escolas; declaração explícita de limitações e resultados inconclusivos).

---

## Sumário Executivo

Este relatório testa empiricamente, sobre as séries oficiais auditadas de `dados/processed/` (IBGE, BCB, STN, WDI e PWT), os quatro pilares que desmontam a chamada **"cilada neoclássica"** na seção *Poupança vs. Investimento* do projeto — sem substituí-la por dogmatismo heterodoxo. Todos os resultados — favoráveis ou desfavoráveis a hipóteses ortodoxas e heterodoxas — são reportados com transparência integral.

### Síntese das 4 Evidências Centrais

1. **Balanços Setoriais de Wynne Godley (`2002–2026*`, erro contábil = `0,00` exato):**
   - **Identidade contábil:** $SF_{\text{pub}} + SF_{\text{ext}} + SF_{\text{priv}} \equiv 0$, de modo que o saldo financeiro líquido do setor privado ($SF_{\text{priv}} = S_{\text{priv}} - I_{\text{priv}}$) é **aritmeticamente igual** a $\text{Déficit Nominal Público} + \text{Transações Correntes}$.
   - **Fato empírico:** Nos cinco únicos anos de déficit financeiro privado do período (`2008`, `2010–2013`: $SF_{\text{priv}}$ entre `-0,11%` e `-1,51%` PIB), a taxa de investimento (`FBKF`) atingiu o **auge histórico de `19,39%–20,91%` PIB**. Inversamente, em `2023–2026*`, a `FBKF` patinou em `16,55%` PIB enquanto o setor privado acumulou o maior superávit financeiro médio fora da pandemia (**`+6,40%` PIB**, chegando a **`+7,15%` PIB em `2026*`**), espelhando quase integralmente a conta de **juros nominais públicos (`7,88%` média; `8,99%` em `2026*`)**. Entre `2002–2025`, a correlação entre `FBKF` e `SF_priv` é fortemente **negativa (`r = -0,775, p < 0,0001`)**.

2. **Moeda Endógena vs. Multiplicador de Reservas (`1995–2026*`):**
   - **Fato empírico:** Entre `2002` e `2026*`, a **Base Monetária** caiu de `4,92%` para **`3,24%` PIB** (pico de `5,39%` em `2007` e `5,67%` em `2020`), enquanto a moeda ampla **M4** mais que dobrou (`53,74%` $\to$ **`119,53%` PIB**) e o **Crédito Total** saltou de `34,70%` (`2007`) para **`55,51%` PIB** (`2026*`).
   - O "multiplicador aparente" `M4/Base` **mais que triplicou**, saltando de **`10,91x` (`2002`) para `36,92x` (`2026*`)** (`CV = 32,16%`, tendência linear de `+0,768x/ano`, $p < 0,0001$, $R^2 = 0,880$). Em nível (`2007–2025`), Base Monetária e Crédito têm correlação **negativa (`r = -0,597, p = 0,0069`)**, enquanto M4 e Crédito têm forte correlação positiva (`r = +0,785, p = 0,0001`). Nos testes de Granger anuais em primeiras diferenças, $\Delta\text{Base}$ **não** precede $\Delta\text{M4}$ ($p = 0,398$) nem $\Delta\text{Crédito}$ ($p = 0,319$) — corroborando empiricamente a literatura de moeda endógena (BoE 2014; BIS 2011/2015; Lavoie; MMT).

3. **Re-auditoria Crítica do Teste de Granger (`11 Países + Brasil`):**
   - **Prova algébrica da cilada contábil:** Nas Contas Nacionais WDI, a identidade $\Delta S \equiv \Delta\text{FBKF} + \Delta\text{TC} + \Delta(\text{Resíduo Estoques})$ fecha com erro máximo de `6,22e-15`. Por construção matemática, o teste de Granger condicional $\Delta S_{t-1} \to \Delta\text{FBKF}_t \mid \Delta\text{TC}_{t-1}$ no painel de 11 países (`F = 25,551, p < 0,0001, β = 0,3270`) é **identicamente igual até a quarta casa decimal** ao teste de $\Delta(\text{Resíduo Estoques}_{t-1}) \to \Delta\text{FBKF}_t \mid \Delta\text{TC}_{t-1}$ (`F = 25,551, p < 0,0001, β = 0,3270`). Logo, a significância em painel captura maturação de estoques/FBC e lucros retidos em contas nacionais — **jamais** "fundos emprestáveis prévios" nem o modelo de Solow (1956).
   - **Caso Brasil isolado:** $\Delta S \to \Delta\text{FBKF}$ **nunca é estatisticamente significante** em nenhum lag (`1–3`) nem especificação — seja no WDI (`1992–2025`, bivariado `p = 0,1870`; controlado `p = 0,1709–0,9746`), seja no **IBGE Oficial** (`2002–2025`, bivariado `F = 0,028, p = 0,8690`; controlado `p = 0,6151`). Já `g_PIB → ΔS` (lag 1, WDI, `p = 0,0294`) tem **sinal NEGATIVO (`-0,2300`)** — também negativo no IBGE (`-0,1881, p = 0,1085`) — refletindo o vazamento de booms brasileiros para déficit em transações correntes.

4. **Horse Race dos Determinantes da FBKF no Brasil (`2004Q1–2026Q3` e `2010Q1–2026Q3`, OLS-HAC):**
   - Na especificação principal com Crédito + GND 4 (`2010Q1–2026Q3`, $T = 67$, todos os regressores defasados em $t-1$), o ranking isolado de poder explicativo ($R^2_{\text{adj}}$) e de importância relativa exata (Decomposição de Shapley/LMG no modelo abrangente `M5`, $R^2_{\text{adj}} = 0,7601$) é:
     1. **M1 — Acelerador / Demanda (Supermultiplicador/Keynes):** $R^2_{\text{adj}} = \mathbf{0,5374}$ | Shapley = **`36,41%`** (sobe para **`52,09%`** na janela longa `2004Q1–2026Q3`, $T = 91$).
     2. **M2 — Financiamento / Crédito e Juros (BoE/BIS/Finance):** $R^2_{\text{adj}} = \mathbf{0,3295}$ | Shapley = **`28,52%`** (sobe para **`32,39%`** com spread bancário `2012Q3–2026Q3`, **`46,67%`** liderando o ranking para $\Delta_4(\text{FBKF/PIB})$, e **`28,85%`** liderando em QoQ).
     3. **M4 — Restrição Externa / Hierarquia Monetária (Thirlwall/Periferia):** $R^2_{\text{adj}} = \mathbf{0,2438}$ | Shapley = **`19,40%`**.
     4. **M3 — Poupança Prévia / Fiscal (Fundos Emprestáveis/Ortodoxia):** $R^2_{\text{adj}} = \mathbf{0,2002}$ | Shapley = **`15,67%`**.
   - **Descoberta fiscal crucial (reparametrização exata de M3):** Quando se separa o resultado nominal em **Resultado Primário** vs. **Juros Nominais**, **aperto primário ($\Delta\text{Primário} > 0$) NÃO eleva a FBKF** — tem coeficiente pontual negativo e não significante (`-0,566, p = 0,327` em M5; `-0,811, p = 0,205` em M3). O que realmente pesa negativamente dentro do bloco fiscal é o **aumento da conta de juros nominais (`-1,979, p = 0,0037` em M5; `-3,020, p = 0,0232` em M3)**!
   - **Tensões empíricas também para teses heterodoxas (reporte simétrico):** (i) **Consumo corrente do governo** não exibe efeito positivo sobre FBKF (`-0,257, p = 0,289` em M5); (ii) **Investimento público `GND 4`** é fortemente positivo e significante em M1 isolado (`+25,63, p = 0,0287`), mas perde significância estatística em M5 (`+0,74, p = 0,933`); (iii) **Crédito direcionado** perde significância em M5 (`+0,080, p = 0,451`), enquanto **Crédito Livre Real** é o preditor individual mais forte do estudo (`β_std = +0,560, p < 0,0001`); (iv) **Depreciação real do câmbio** tem sinal **negativo** a 10% no curto prazo (`-0,259, p = 0,062`), refletindo encarecimento de bens de capital importados.

5. **Enriquecimento Empírico v2 — Passivo de Enxugamento do BCB (`SGS 4516/4481`) e Investimento Público Amplo (FGV IBRE `1947–2025`):**
   - **Separação rigorosa das compromissadas do BCB:** Enquanto as compromissadas privadas do M3 (`SGS 1839/27812`) representam apenas `1,19%` PIB em `2026*`, o **Passivo Interno Líquido do BCB (`SGS 4516`, DLSP Interna BCB — que engloba Compromissadas do BCB + Depósitos Voluntários Remunerados + Base Monetária)** atingiu pico de **`20,61%` PIB em `2015`** (`19,17%` em `2020`) e fecha `2026*` em **`13,02%` PIB (`R$ 1,76 trilhão`, `SGS 4481`)** — correspondendo a **`~9,78%` PIB** de enxugamento remunerado de liquidez acima da Base Monetária (`3,24%`).
   - **Investimento Público Consolidado (`FGV IBRE 1995–2025`) e Teste de *Crowding-In* vs. *Crowding-Out* (Bloco 5):** Incluindo União, Estados, Municípios (`GG`) e Estatais Federais (`EPU`), o investimento público total (`SP = GG + EPU`) atingiu o auge de **`4,72%` PIB em `2010`** (`23,0%` de toda a FBKF), tombou ao piso de **`1,94%` (`2017`) / `2,00%` (`2021`, `11,1%` da FBKF)** e reagiu para **`3,05%` (`2024`) / `2,71%` (`2025`)**. Em nível (`1995–2025`, $n=31$), `SP` e Investimento Privado Implícito (`FBCF - SP`) têm forte correlação positiva (`r = +0,630, p = 0,0001`). Nas regressões anuais em primeiras diferenças (OLS-HAC, `1997–2025`, $T=29$), **não há evidência estatística de *crowding-out* nem de *crowding-in* imediato contemporâneo** (`d_sp = -0,357, p = 0,114`; defasado `d_sp_L1 = +0,167, p = 0,651`). Já na janela pós-2008 controlada por crédito e juros reais (`2008–2025`, $T=18$), surge **sinal positivo de *crowding-in* defasado a 10% (`d_sp_L1 = +0,648, p = 0,068`)**, enquanto o **juro real defasado é o freio mais forte sobre o investimento privado (`-0,124, p = 0,0033`)**.

---

## 1. Bloco 1 — Balanços Setoriais de Wynne Godley para o Brasil (`2002–2026*`)

### 1.1 Identidade Contábil e Convenção Uniforme de Sinais

**Camada: Identidade Contábil (exata por definição; não pressupõe teoria causal).**

Em contabilidade macroeconômica consistente de estoques e fluxos (Godley 1999; Godley & Lavoie 2007), cada real gasto por um setor é recebido por outro; logo, a soma dos saldos financeiros líquidos dos três macrosetores da economia é identicamente nula:

$$SF_{\text{pub}} + SF_{\text{ext}} + SF_{\text{priv}} \equiv 0$$

Onde adotamos a convenção uniforme (em `% do PIB`, com **`+` = superávit financeiro líquido / aquisição líquida de ativos financeiros** e **`-` = déficit financeiro líquido / emissão líquida de passivos**):

- $SF_{\text{pub}} = \text{Resultado Nominal Convencional do Setor Público Consolidado (BCB)} = \text{Primário}_{\text{conv}} - \text{Juros Nominais}$.
- $SF_{\text{ext}} = -\text{Transações Correntes (BCB)} = \text{Poupança Externa (BCB)}$. Quando o Brasil registra déficit em transações correntes (`TC < 0`), o Resto do Mundo acumula ativos financeiros líquidos contra o Brasil ($SF_{\text{ext}} > 0$). Para `2026*`, utiliza-se a leitura oficial BCB 12 meses até `2026Q3` (`TC = -2,36%`, logo $SF_{\text{ext}} = +2,36\%$), com comparação paralela frente à Poupança Externa implícita da Tabela IBGE `2072` (`+2,11%` em `2026*`).
- $SF_{\text{priv}} \equiv -(SF_{\text{pub}} + SF_{\text{ext}}) = (-\text{Primário}_{\text{conv}}) + \text{Juros Nominais} + \text{TC}$.

**Auditoria de precisão:** Na série anual completa (`2002–2026*`, salva em [`bloco1_balancos_setoriais_godley_brasil.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco1_balancos_setoriais_godley_brasil.csv)), o erro contábil máximo absoluto de $SF_{\text{pub}} + SF_{\text{ext}} + SF_{\text{priv}}$ é **`0,00e+00`**. A comparação metodológica entre $SF_{\text{ext}}$ (BCB 23079) e a Poupança Externa implícita do IBGE (Tabela 2072) em `2002–2025` revela alta coerência (`r = 0,9779`, `p < 0,0001`), viés médio desprezível (`-0,008 p.p.`), `MAE = 0,291 p.p.` e discrepância máxima de `0,819 p.p.` (devida a revisões de contas nacionais e diferenças de contabilização de lucros reinvestidos/balanço de pagamentos).

> **Distinção conceitual obrigatória:** $SF_{\text{priv}} = S_{\text{priv}} - I_{\text{priv}}$ é o **saldo financeiro líquido** do setor privado (excesso de poupança privada sobre investimento privado), **não** a poupança privada bruta ($S_{\text{priv}}$). Diferentemente da estimativa de "poupança pública" do Estudo 06 (`Nominal + GND 4`), os Balanços Setoriais de Godley **não dependem da proxy federal `GND 4`**, pois utilizam o resultado nominal total do setor público consolidado — eliminando ruído de abrangência subnacional/estatal.

### 1.2 Evolução por Fases Macroeconômicas (`2002–2026*`)

**Camada: Fato Empírico Observado** (fonte: [`bloco1_fases_godley_brasil.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco1_fases_godley_brasil.csv)).

| Fase Macroeconômica | Anos | $SF_{\text{pub}}$ (% PIB) | Primário (% PIB) | Juros Nom. (% PIB) | $SF_{\text{ext}}$ BCB (% PIB) | $SF_{\text{ext}}$ IBGE 2072 (% PIB) | $SF_{\text{priv}}$ (% PIB) | Anos $SF_{\text{priv}}<0$ | FBKF (% PIB) | Poupança Bruta IBGE (% PIB) | Crédito Total (% PIB) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Ajuste Macro & Superávit Ext.** | `2002–2005` | `-4,00` | `+3,46` | `7,47` | `-0,30` | `+0,15` | **`+4,30`** | `0 / 4` | `17,23` | `17,20` | *n/d* |
| **2. Ciclo Crédito & Auge FBKF** | `2006–2013` | `-2,70` | `+2,64` | `5,34` | `+2,19` | `+2,40` | **`+0,51`** | **`5 / 8`** | **`19,56`** | `18,19` | `43,94` |
| **3. Recessão, Juros/Teto & Desalav.** | `2014–2019` | `-7,62` | `-1,50` | `6,12` | `+2,86` | `+2,59` | **`+4,75`** | `0 / 6` | `16,39` | `13,76` | `49,42` |
| **4. Pandemia & Juro Negativo** | `2020–2022` | `-7,39` | `-2,42` | `4,97` | `+2,05` | `+1,90` | **`+5,34`** | `0 / 3` | `17,43` | `15,91` | `52,68` |
| **5. Juros ~8–9% & Rentismo** | `2023–2026*` | `-8,79` | `-0,91` | **`7,88`** | `+2,39` | `+2,05` | **`+6,40`** | `0 / 4` | `16,55` | `14,59` | `54,87` |

*Nota: `2026*` refere-se a dados parciais oficiais (IBGE 4T até `2026Q3`; BCB 12m até `out/2026` ou `2026Q3`). Em todas as fases, $SF_{\text{pub}} + SF_{\text{ext,BCB}} + SF_{\text{priv}} = 0,00$ exatamente.*

### 1.3 Anos-Chave e Contraste Estrutural: 2010 vs. 2025–2026*

| Indicador (% PIB) | `2010` (Auge FBKF) | `2013` (Pico FBKF) | `2020` (Choque COVID) | `2025` (Fechado) | `2026*` (Parcial) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **$SF_{\text{pub}}$ (Nominal Consolidado)** | `-2,41` | `-2,96` | `-13,34` | `-8,34` | `-9,51` |
| — Decomposição: **Primário** | `+2,62` | `+1,71` | `-9,24` | `-0,43` | `-0,52` |
| — Decomposição: **Juros Nominais** (`-` p/ Gov; `+` p/ Priv) | `5,03` | `4,67` | `4,11` | `7,91` | **`8,99`** |
| **$SF_{\text{ext}}$ (Resto do Mundo = `-TC` BCB)** | `+3,92` | `+3,58` | `+1,64` | `+2,96` | `+2,36` |
| **$SF_{\text{priv}}$ (Saldo Financeiro Privado = $S_{\text{priv}} - I_{\text{priv}}$)** | **`-1,51`** | **`-0,62`** | **`+11,70`** | **`+5,38`** | **`+7,15`** |
| *Rob. IBGE 2072:* $SF_{\text{priv}}$ usando $SF_{\text{ext,IBGE}}$ | `-1,59` | `-0,93` | `+12,48` | `+5,86` | `+7,40` |
| **FBKF (% PIB, IBGE 1846)** | **`20,53`** | **`20,91`** | `16,56` | `16,68` | `16,22` |
| **Poupança Bruta Doméstica (% PIB, IBGE 2072)** | `17,79` | `18,14` | `14,78` | `14,63` | `14,65` |
| **Crédito Total (% PIB, BCB)** | `44,08` | `50,84` | `52,85` | `56,03` | `55,51` |

### 1.4 Leitura Analítica e Limites (Fato vs. Interpretação)

1. **Correlações em anos fechados (`2002–2025`, $n = 24$):**
   - `FBKF` vs. `SF_priv`: **`r = -0,775` (`p < 0,0001`)** — os ciclos de alto investimento no Brasil coincidiram com **déficit financeiro ou superávit próximo de zero do setor privado** (empresas e famílias tomando crédito e investindo acima da sua poupança corrente em `2008` e `2010–2013`), e **não** com acúmulo de superávit financeiro privado.
   - `FBKF` vs. `SF_pub`: `r = +0,611` (`p = 0,0015`); `FBKF` vs. `Primário`: `r = +0,456` (`p = 0,0250`); `FBKF` vs. `Juros Nominais`: `r = -0,377` (`p = 0,0696`); `FBKF` vs. `SF_ext`: `r = +0,409` (`p = 0,0473`); `FBKF` vs. `Poupança Bruta`: `r = +0,691` (`p = 0,0002`).
2. **Por que a leitura ortodoxa simples e a leitura MMT ingênua precisam de nuance aqui:**
   - **Contra a leitura de "despoupança pública destrói poupança privada":** Os Balanços Setoriais mostram sem ambiguidade que o déficit nominal de `-8,34%` (`2025`) e `-9,51%` (`2026*`) **não** subtraiu riqueza financeira líquida do setor privado — ao contrário, gerou superávit financeiro privado de `+5,38%` (`2025`) e `+7,15%` (`2026*`)! E **95% do déficit público de `2026*`** (`8,99%` de `9,51%`) vem de transferências de juros nominais, não de gasto primário (`-0,52%`).
   - **Tensão empírica para teses heterodoxas sem restrição externa:** O auge da FBKF (`2010–2013`, `> 20,5%` PIB) ocorreu simultaneamente a déficits em transações correntes elevados (`TC = -3,20%` a `-3,92%`, atingindo `-4,50%` em `2014`) e a déficits financeiros privados (`-0,62%` a `-1,51%`). Isso confirma a advertência de Godley (1999) e da escola de Restrição Externa (Thirlwall; Bresser-Pereira/Oreiro; Fritz-Paula-Prates): quando um país periférico apresenta déficit externo crônico de `~2,4%–3,9%` PIB, um aperto fiscal agressivo rumo a superávit nominal empurra aritmeticamente o setor privado para déficit financeiro mais profundo (fragilidade financeira minskyana) ou recessão; inversamente, um boom liderado por crédito sem ganho de competitividade externa esbarra rapidamente no balanço de pagamentos.
   - **Cuidado causal:** A correlação positiva `FBKF` vs. `SF_pub` (`+0,611`) em séries anuais **não** prova que superávits fiscais causam FBKF — em grande parte, reflete que no superciclo de `2006–2013` o PIB e a arrecadação cresceram forte (melhorando o primário) enquanto os juros reais/nominais caíram (`5,34%` PIB vs. `7,88%` em `2023–2026*`), ao passo que em `2015–2016` e `2020` a recessão derrubou arrecadação e FBKF simultaneamente.

---

## 2. Bloco 2 — Evidência Empírica de Moeda Endógena vs. Multiplicador de Reservas (`1995–2026*`)

### 2.1 Trajetória Histórica: Base Monetária, M4, Crédito e Compromissadas M3

**Camada: Fato Empírico Observado** (fonte: [`bloco2_moeda_endogena_brasil.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco2_moeda_endogena_brasil.csv), a partir de `painel_bcb_anual_metas_1989_2026.csv`, `painel_anual_expandido.csv` e `painel_trimestral_expandido.csv`).

| Ano | Base Monetária (% PIB) | M4 (% PIB) | Crédito Total (% PIB) | Crédito Livre (% PIB) | Crédito Direcionado (% PIB) | Compromissadas M3* (% PIB) | Razão `M4 / Base` (Multiplicador Aparente) | Razão `Crédito / Base` |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `1995` | `3,07` | *n/d* | *n/d* | *n/d* | *n/d* | `0,00` | *n/d* | *n/d* |
| `2002` | `4,92` | `53,74` | *n/d* | *n/d* | *n/d* | `0,75` | **`10,91x`** *(mín.)* | *n/d* |
| `2007` | `5,39` | `67,19` | `34,70` | `23,07` | `11,63` | `1,56` | `12,47x` | `6,44x` |
| `2010` | `5,32` | `76,61` | `44,08` | `27,17` | `16,91` | `1,82` | `14,39x` | `8,28x` |
| `2015` | `4,26` | `88,60` | `53,85` | `27,38` | `26,46` | `3,27` | `20,81x` | `12,65x` |
| `2019` | `4,28` | `98,20` | `47,04` | `27,21` | `19,83` | `1,83` | `22,92x` | `10,98x` |
| `2020` | `5,67` | `111,00` | `52,85` | `30,45` | `22,39` | `2,01` | `19,57x` | `9,32x` |
| `2023` | `3,86` | `109,10` | `53,05` | `31,02` | `22,03` | `0,86` | `28,24x` | `13,73x` |
| `2025` | `3,49` | `115,59` | `56,03` | `32,17` | `23,86` | `0,95` | `33,14x` | `16,06x` |
| **`2026*`** | **`3,24`** | **`119,53`** | **`55,51`** | **`31,18`** | **`24,33`** | `1,19` | **`36,92x`** *(máx.)* | **`17,15x`** |

*\*Nota metodológica sobre `compromissadas_m3_pct_pib`: a série disponível em `painel_bcb_anual_metas_1989_2026.csv` mede exclusivamente as operações compromissadas de títulos privados / setor não financeiro que integram o agregado M3 (`0,75%` a `3,36%` PIB), sendo distinta do estoque total de operações compromissadas de enxugamento de liquidez do Banco Central junto ao sistema bancário.*

### 2.2 Testes Estatísticos da Hipótese de Moeda Endógena (`2001–2025`, Anos Fechados)

1. **Colapso empírico do "multiplicador monetário" estável ($M = m \cdot B$):**
   - Entre `2001` e `2025`, a razão `M4/Base` variou de **`10,91x` (`2002`) a `33,14x` (`2025`)** — chegando a **`36,92x` em `2026*`**, um salto superior a **3,3 vezes**.
   - Média `2001–2025` = `18,74x`, desvio-padrão = `6,03x`, coeficiente de variação (`CV`) = **`32,16%`**.
   - Regressão OLS-HAC contra tendência temporal (`2001–2025`): `+0,768x por ano` (`p < 0,0001`, $R^2 = 0,8804$). Não existe nenhum parâmetro constante de "multiplicador de reservas".

2. **Correlações em nível e em primeiras diferenças (anos fechados):**
   - **Nível `Base/PIB` vs. `M4/PIB` (`2001–2025`, $n=25$):** `r = -0,3807` (`p = 0,0604`) — sinal **oposto** ao previsto por controle exógeno da base.
   - **Nível `Base/PIB` vs. `Crédito/PIB` (`2007–2025`, $n=19$):** **`r = -0,5974` (`p = 0,0069`)** — enquanto o crédito subiu `+21,3 p.p.` PIB (`34,7% → 56,0%`), a Base Monetária caiu `-1,90 p.p.` PIB (`5,39% → 3,49%`).
   - **Nível `M4/PIB` vs. `Crédito/PIB` (`2007–2025`, $n=19$):** **`r = +0,7850` (`p = 0,0001`)** — moeda ampla e crédito co-evoluem estreitamente.
   - **Primeiras diferenças (`Δ` anual):** `ΔBase` vs. `ΔCrédito` (`2008–2025`, $n=18$) é **estatisticamente indistinguível de zero (`r = +0,2791, p = 0,2620`)**, enquanto `ΔM4` vs. `ΔCrédito` mantém correlação positiva a 10% (`r = +0,4368, p = 0,0700`). A correlação contemporânea positiva em `ΔBase` vs. `ΔM4` (`r = +0,5049, p = 0,0119`) é fortemente influenciada pelo choque de preferência por liquidez em `2020` (pandemia: papel-moeda em poder do público e depósitos à vista saltaram simultaneamente, com `Base` subindo `+1,39 p.p.` e `M4` `+12,79 p.p.`).

3. **Testes de precedência temporal de Granger anuais (lags 1 e 2):**
   - $\Delta\text{Base} \to \Delta\text{M4}$: lag 1 `F = 0,745, p = 0,3984` (sinal `-1,28`); lag 2 `F = 0,619, p = 0,5503`. **Não significante.**
   - $\Delta\text{Base} \to \Delta\text{Crédito}$: lag 1 `F = 1,069, p = 0,3187` (sinal `-1,17`); lag 2 `F = 0,308, p = 0,7413`. **Não significante.**
   - $\Delta\text{M4} \to \Delta\text{Base}$ (`p = 0,8519`) e $\Delta\text{Crédito} \to \Delta\text{Base}$ (`p = 0,5100`): tampouco são significantes em frequência anual — coerente com o fato operacional de que o BCB acomoda reservas **intradiariamente** para fixar a Selic (logo, a acomodação de reservas ocorre em alta frequência diária, não com defasagem de 1–2 anos, e a queda estrutural da Base/PIB reflete digitalização de meios de pagamento como o Pix, reduzindo papel-moeda em poder do público).

**Veredito do Bloco 2:** Os dados oficiais brasileiros refutam integralmente o modelo didático do multiplicador de reservas fixo e são plenamente consistentes com a descrição operacional de moeda endógena adotada tanto por pós-keynesianos/MMT (Lavoie, Wray, Graziani) quanto por bancos centrais modernos (McLeay, Radia & Thomas, BoE 2014; Borio & Disyatat, BIS 2015): em regime de metas para a taxa de juros (Selic), **crédito e moeda ampla (`M4`) expandem-se endogenamente** segundo a demanda por financiamento, condições de risco/spread e acumulação de passivos remunerados (incluindo títulos públicos e depósitos), sem depender de expansão prévia da Base Monetária.

### 2.3 Upgrade v2 — Passivo Interno Líquido do Banco Central (`SGS 4516` e `4481`) vs. Compromissadas Privadas M3 (`2002–2026*`)

Para atender integralmente à **Ressalva 3.4** do Parecer Crítico (Agente 3), incorporamos as séries oficiais do BCB confirmadas via metadados SOAP (`FachadaWSSGS`): **`SGS 4516`** (*Dívida Líquida do Setor Público — Interna — Banco Central, % PIB*) e **`SGS 4481`** (*R\$ milhões*), que capturam o **passivo doméstico consolidado do BCB** — incluindo **Operações Compromissadas do BCB**, **Depósitos Voluntários Remunerados (DVR, criados em 2021)** e **Base Monetária** — em contraste direto com as operações compromissadas de títulos privados que integram o M3 (`SGS 1839/27812`).

| Ano | Base Monetária (% PIB) | Compromissadas Privadas M3 (% PIB) | **Passivo Interno BCB `SGS 4516` (% PIB)** | **Enxugamento Remunerado Est. (`4516 - Base`, % PIB)** | **Passivo Interno BCB `SGS 4481` (R\$ bi)** |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `2002` | `4,92` | `0,75` | `3,58` | `-1,34`* | `52,4` |
| `2007` | `5,39` | `1,56` | `12,05` | `+6,66` | `327,6` |
| `2010` | `5,32` | `1,82` | `11,07` | `+5,75` | `429,8` |
| **`2015`** | `4,26` | `3,27` | **`20,61`** *(pico)* | **`+16,35`** | `1.236,3` |
| `2019` | `4,28` | `1,83` | `15,92` | `+11,64` | `1.176,5` |
| `2020` | `5,67` | `2,01` | `19,17` | `+13,50` | `1.458,8` |
| `2023` | `3,86` | `0,86` | `15,31` | `+11,45` | `1.674,9` |
| `2025` | `3,49` | `0,95` | `12,66` | `+9,17` | `1.613,5` |
| **`2026*`** | **`3,24`** | **`1,19`** | **`13,02`** | **`+9,78`** | **`1.761,5`** |

*\*Nota técnica: em 2002, o estoque de ativos domésticos do BCB (como títulos públicos em carteira líquida antes da acumulação maciça de reservas internacionais pós-2006) fazia `SGS 4516` ficar abaixo da Base Monetária. A partir de 2007, a compra de reservas internacionais (~US\$ 360 bi) esterilizada em reais pelo BCB elevou estruturalmente o passivo remunerado de enxugamento para a faixa de `9%–16%` do PIB — evidência operacional direta do mecanismo descrito por MMT/BoE: para defender a taxa básica Selic acima de zero, o Banco Central precisa continuamente remunerar o excesso de reservas bancárias via compromissadas e depósitos voluntários (R\$ 1,76 trilhão no total interno do BCB em out/2026).*

---

## 3. Bloco 3 — Re-auditoria Crítica do Teste de Granger (`11 Países + Brasil`: Desmontando a "Cilada Neoclássica")

### 3.1 Prova Algébrica e Empírica do Resíduo Contábil entre $S$ e $\text{FBKF}$

**Camada: Identidade Contábil + Diagnóstico Estatístico** (fonte: `painel_estudo06_produtividade_poupanca_11paises.csv`, `1990–2025`, 11 países: `DEU, JPN, CHN, KOR, IND, ZAF, MEX, BRA, CHL, POL, USA` — *nota: o painel oficial contém `CHL` e `JPN` no lugar de `TUR` e `GBR`*).

Nas Contas Nacionais (WDI/SNA), vale a identidade ex-post exata:

$$S_{\text{bruta}} + S_{\text{ext}} \equiv \text{FBC} = \text{FBKF} + \Delta\text{Estoques} + \text{Discrepância}$$

Como $S_{\text{ext}} \equiv -\text{TC}$, em primeiras diferenças anuais temos:

$$\Delta S_{i,t} \equiv \Delta\text{FBKF}_{i,t} + \Delta\text{TC}_{i,t} + \Delta\text{ResíduoEstoques}_{i,t}$$

**Verificação no painel de 11 países:** O erro máximo absoluto dessa identidade em todas as `371` observações válidas é **`6,22 × 10⁻¹⁵`** (zero exato de máquina!). Além disso, o hiato contábil entre $S$ e $\text{FBKF}$ **não é pequeno**:

| Métrica no Painel Global (11 Países, `n = 371` diffs) | Valor | Significado Metodológico |
| :--- | :---: | :--- |
| `MAE` de $|S - \text{FBKF}|$ | **`3,08 p.p. PIB`** | Desvio médio absoluto entre poupança e investimento fixo |
| `MAE` de $|\text{Resíduo Estoques + Discrep}|$ | **`1,54 p.p. PIB`** | Metade do hiato é variação de estoques / discrepância FBC–FBKF |
| Desvio-padrão de $\Delta S$ / $\Delta\text{FBKF}$ | `1,28` / `1,32 p.p.` | Volatilidades anuais comparáveis |
| Desvio-padrão de $\Delta\text{TC}$ / $\Delta\text{ResíduoEstoques}$ | **`1,75` / `1,24 p.p.`** | Os dois termos de "cunha" contábil são tão ou mais voláteis que $\Delta S$! |
| Razão $\text{Var}(\Delta\text{Gap}) / \text{Var}(\Delta S)$ | **`1,726`** | A variância do hiato contábil é **73% maior** que a da própria $\Delta S$ |
| Correlação contemporânea $\text{corr}(\Delta S, \Delta\text{FBKF})$ | `0,165` | Mais fraca do que as correlações com as cunhas contábeis! |
| Correlação $\text{corr}(\Delta S, \Delta\text{TC})$ / $\text{corr}(\Delta S, \Delta\text{ResíduoEstoques})$ | **`0,385` / `0,314`** | Flutuações de $\Delta S$ refletem sobretudo $\Delta\text{TC}$ e $\Delta\text{Estoques}$ |

**A Prova Matemática da "Cilada Contábil":**
Quando estimamos o teste de Granger condicional no painel FE de 11 países:
$$\Delta\text{FBKF}_{i,t} = \alpha_i + \phi \Delta\text{FBKF}_{i,t-1} + \gamma \Delta\text{TC}_{i,t-1} + \beta \Delta S_{i,t-1} + \varepsilon_{i,t}$$
substituindo a identidade exata $\Delta S_{i,t-1} = \Delta\text{FBKF}_{i,t-1} + \Delta\text{TC}_{i,t-1} + \Delta\text{ResíduoEstoques}_{i,t-1}$, o teste $H_0: \beta = 0$ é **matematicamente idêntico** ao teste de precedência do **resíduo de estoques/FBC** ($\Delta\text{ResíduoEstoques}_{i,t-1} \to \Delta\text{FBKF}_{i,t} \mid \Delta\text{TC}_{i,t-1}$)! A confirmação numérica em [`bloco3_reauditoria_granger_11paises.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco3_reauditoria_granger_11paises.csv) é exata até a quarta casa decimal:

- `ΔS → ΔFBKF` (controlado por `ΔTC`, lag 1, 11 países): **`F = 25,551`**, **`p = 0,0000`**, **`β = +0,3270`**
- `ΔResíduoEstoques → ΔFBKF` (controlado por `ΔTC`, lag 1, 11 países): **`F = 25,551`**, **`p = 0,0000`**, **`β = +0,3270`**

**O que isso demonstra rigorosamente:** O resultado `ΔS → ΔFBKF` em painel de Contas Nacionais **não** pode ser interpretado como prova da teoria dos Fundos Emprestáveis (nem de Solow 1956). Ele reflete mecanicamente que, quando em $t-1$ a economia acumula estoques / lucros retidos / superávit comercial (elevando $S_{t-1}$ acima de $\text{FBKF}_{t-1}$), parte desse ciclo produtivo e de encomendas converte-se em formação bruta de capital fixo contabilizada em $t$.

### 3.2 Re-auditoria por Regime Externo (Superavitários Crônicos vs. Deficitários) e Controles

A classificação empírica pela média de Transações Correntes (`1990–2025`) divide os 11 países de forma limpa em dois regimes estruturais:
- **Superavitários Crônicos (`TC média > +2,2% PIB`):** `DEU (+3,66%)`, `JPN (+2,92%)`, `CHN (+2,69%)`, `KOR (+2,29%)` (também reportamos o subconjunto estrito `{CHN, KOR, DEU}`).
- **Emergentes / Deficitários (`TC média < -1,2% PIB`):** `IND (-1,24%)`, `ZAF (-1,43%)`, `MEX (-1,66%)`, `BRA (-2,01%)`, `CHL (-2,10%)`, `POL (-2,61%)`, `USA (-2,85%)` (também reportamos os 6 emergentes sem os EUA).

| Escopo / Subgrupo (Lag 1) | Especificação | Par Testado | $T_{\text{eff}}$ | `F-stat` | `p-valor` | Soma Coefs (`β`) | Signif. 5%? |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Painel 11 Países FE** | Bivariado (Estudo 06) | `ΔS → ΔFBKF` | `360` | `13,549` | `0,0003` | `+0,1952` | Sim |
| **Painel 11 Países FE** | Controlado `g_PIB + ΔTC` | `ΔS → ΔFBKF` | `341` | `19,003` | `0,0000` | `+0,3094` | Sim *(idêntico a `ΔResidEst`)* |
| **Painel 11 Países FE** | Controlado `ΔTC` | `ΔS → g_PIB` | `341` | `1,648` | **`0,2002`** | `+0,0953` | **Não** *(some ao controlar `ΔTC`!)* |
| **Painel 11 Países FE** | Controlado `g_PIB + ΔTC` | `ΔFBKF → ΔS` | `341` | **`4,434`** | **`0,0360*`** | **`+0,1607`** | **Sim (5%)** *(vira positivo significante!)* |
| **Painel 11 Países FE** | Prova Identidade `ΔTC` | `ΔResidEst → ΔFBKF` | `360` | **`25,551`** | **`0,0000`** | **`+0,3270`** | Sim *(prova algébrica)* |
| **Superavitários 4p** (`CHN,KOR,DEU,JPN`) | Bivariado | `ΔS → ΔFBKF` | `128` | `6,956` | `0,0094` | `+0,2150` | Sim |
| **Superavitários 4p** (`CHN,KOR,DEU,JPN`) | Controlado `g_PIB + ΔTC` | `ΔS → ΔFBKF` | `122` | `10,547` | `0,0015` | **`+0,4464`** | Sim *(coef. quase 2x maior)* |
| **Superavitários 3p** (`CHN,KOR,DEU`) | Bivariado / Ctrl `g_PIB+ΔTC` | `ΔS → ΔFBKF` | `101 / 96` | `4,836 / 8,669` | `0,0303 / 0,0041` | `+0,214 / +0,459` | Sim |
| **Superavitários 4p** (`CHN,KOR,DEU,JPN`) | Bivariado | `ΔS → g_PIB` | `122` | `0,964` | **`0,3282`** | `+0,1763` | **Não** |
| **Deficitários 7p** (`BRA,CHL,MEX,IND,ZAF,POL,USA`) | Bivariado / Ctrl `g_PIB+ΔTC` | `ΔS → ΔFBKF` | `232 / 219` | `6,547 / 9,329` | `0,0112 / 0,0026` | `+0,176 / +0,259` | Sim *(coef. menor)* |
| **Emergentes 6p** (sem EUA) | Bivariado / Ctrl `g_PIB+ΔTC` | `ΔS → ΔFBKF` | `199 / 187` | `4,376 / 6,731` | `0,0378 / 0,0103` | `+0,161 / +0,248` | Sim *(puxado por estoques)* |

**Transparência honesta sobre o painel:** Diferentemente de uma expectativa apressada de que "controlar por `g_PIB` e `ΔTC` zeraria `ΔS → ΔFBKF`", o teste mostra que o coeficiente **aumenta** (`+0,195 → +0,309` no painel; `+0,215 → +0,446` nos superavitários) — e a álgebra explica **exatamente por quê**: ao fixar `ΔTC` e `ΔFBKF` defasados, isola-se integralmente a transição contábil de **estoques/FBC em $t-1$ para FBKF em $t$**, efeito quase duas vezes mais intenso nas potências industriais exportadoras (`CHN, KOR, DEU, JPN`, `β = +0,446`) do que nos emergentes deficitários (`β = +0,248`). Além disso, nos próprios superavitários crônicos, `ΔS → g_PIB` **não é significante** (`p = 0,3282` nos 4p; `p = 0,1622` nos 3p), refutando qualquer leitura de que "poupança gera crescimento permanente do PIB".

### 3.3 Caso Brasil Isolado: WDI (`1992–2025`) e IBGE Oficial (`2002–2025`)

| Fonte & Especificação (Brasil Isolado) | Par Testado | Lag | $T_{\text{eff}}$ | `F-stat` | `p-valor` | Soma Coefs (`β`) | Conclusão Estatística |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **WDI** — Bivariado (Original Estudo 06) | `ΔS → ΔFBKF` | `1` | `34` | `1,821` | **`0,1870`** | `+0,1697` | **Não significante** |
| **WDI** — Bivariado | `ΔS → ΔFBKF` | `2` / `3` | `33 / 32` | `0,428 / 0,281` | **`0,6561 / 0,8383`** | `+0,136 / +0,119` | **Não significante** |
| **WDI** — Controlado `g_PIB + ΔTC` | `ΔS → ΔFBKF` | `1` | `32` | `1,979` | **`0,1709`** | `+0,2451` | **Não significante** |
| **WDI** — Controlado `g_PIB + ΔTC + Δln ToT` | `ΔS → ΔFBKF` | `1` / `2` / `3` | `32 / 31 / 30` | `1,919 / 0,295 / 0,071` | **`0,1777 / 0,7478 / 0,9746`** | `+0,246 / +0,112 / +0,179` | **Não significante** |
| **IBGE Oficial (2072/1846)** — Bivariado | `ΔS → ΔFBKF` | `1` | `24` | **`0,028`** | **`0,8690`** | `+0,0277` | **Totalmente nulo** |
| **IBGE Oficial (2072/1846)** — Ctrl `g_PIB + ΔTC` | `ΔS → ΔFBKF` | `1` | `24` | `0,261` | **`0,6151`** | `-0,1372` | **Não significante (sinal negativo)** |
| **WDI** — Bivariado | `ΔS → g_PIB` | `1` | `32` | `0,554` | **`0,4626`** | `+0,2346` | **Não significante** |
| **WDI** — Controlado `ΔTC + Δln ToT` | `ΔS → g_PIB` | `1` | `32` | `0,000` | **`0,9853`** | `-0,0074` | **Totalmente nulo** |
| **WDI** — Bivariado *(destaque do Estudo 06)* | **`g_PIB → ΔS`** | **`1`** | `32` | **`5,253`** | **`0,0294*`** | **`-0,2300`** | **Signif. 5%, MAS COM SINAL NEGATIVO!** |
| **WDI** — Controlado `ΔTC + Δln ToT` | `g_PIB → ΔS` | `1` | `32` | `1,758` | `0,1960` | `-0,2038` | Perde significância ao controlar `ΔTC` e `ToT` |
| **IBGE Oficial (2072/1846)** — Bivariado | `g_PIB → ΔS` | `1` | `24` | `2,811` | `0,1085` | **`-0,1881`** | Sinal igualmente **negativo** |

**Síntese para o Brasil:**
1. Não existe **nenhuma evidência estatística** de que aumentos prévios na taxa de poupança precedam aumentos na `FBKF` ou no `PIB` brasileiro (no IBGE oficial `2002–2025`, `F = 0,028, p = 0,8690`).
2. O único teste significativo a 5% no Estudo 06 para o Brasil (`g_PIB → ΔS`, `p = 0,0294`) tinha **sinal negativo (`-0,2300`)** — e **perde significância (`p = 0,1960`) assim que controlamos por `ΔTC` e `Termos de Troca`**, confirmando que o mecanismo não era "crescimento gera poupança doméstica positiva", mas sim o fato de acelerações do PIB brasileiro piorarem a conta corrente (`S = FBC + TC`) no ano seguinte!

---

## 4. Bloco 4 — O Que Realmente Move o Investimento (`FBKF`) no Brasil (`2004Q1–2026Q3`): Confronto Empírico das 5 Hipóteses Rivais

### 4.1 Estratégia Econométrica e Testes ADF Prévios de Estacionariedade

Para evitar regressão espúria, tautologia contemporânea (pois $\text{FBKF}_t$ compõe $\text{PIB}_t$) e comparação enviesada entre amostras diferentes, adotamos quatro salvaguardas estritas sobre [`painel_trimestral_expandido.csv`](file:///c:/Users/reina/brasil_economia/dados/processed/painel_trimestral_expandido.csv):

1. **Estimação em variações com todos os regressores defasados em $t-1$ (`L1`):** Variável dependente principal = crescimento real interanual da FBKF dessazonalizada (`dln_fbkf_yoy = 100 · Δ₄ ln FBKF_vol_dessaz`), com robustez em `d4_taxa_inv` ($\Delta_4\text{FBKF/PIB}$), amostra sem pandemia (`excluindo 2020Q2–2021Q2`) e variação trimestral na margem **`dln_fbkf_qoq` (`Δ₁ ln FBKF`, 100% livre de sobreposição de 4 trimestres)**.
2. **Deflação independente do PIB real para o bloco de Crédito:** Para evitar injetar mecanicamente `PIB_vol` no bloco `M2`, reconstruímos o estoque nominal de crédito (`credito_%PIB × PIB_4tri_nominal`) e o deflacionamos exclusivamente pelo índice acumulado do **IPCA** (`cred_livre_real`, `cred_dir_real`).
3. **Erros-padrão robustos à heterocedasticidade e autocorrelação (OLS-HAC Newey-West):** `maxlags = 4` nas especificações YoY e `maxlags = 3` em QoQ, acompanhados de testes Wald-F HAC conjuntos por bloco e **Decomposição Exata de Shapley / LMG do $R^2$** sobre os 4 blocos ($2^4 = 16$ submodelos, garantindo invariância à ordem e soma exata ao $R^2$ de `M5`).
4. **Amostra rigorosamente idêntica entre `M1`, `M2`, `M3`, `M4` e `M5`** dentro de cada especificação.

**Diagnóstico Prévio de Raiz Unitária (ADF com constante, seleção de lags por AIC, valores críticos exatos de MacKinnon 2010, pós-`2003Q1`):**

| Variável | $T_{\text{eff}}$ | Lags (AIC) | `ADF stat` | CV 5% / 10% | Diagnóstico |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `dln_fbkf_yoy` (`Δ4 ln FBKF`) | `88` | `6` | `-2,786` | `-2,895 / -2,585` | Estacionária a 10% (limítrofe a 5% por sobreposição `Δ4`) |
| `dln_fbkf_qoq` (`Δ1 ln FBKF`) | `88` | `0` | **`-8,302`** | `-2,895 / -2,585` | **Estacionária a 1%** |
| `d4_taxa_inv` (`Δ4 FBKF/PIB`) | `88` | `5` | `-2,785` | `-2,895 / -2,585` | Estacionária a 10% |
| `dln_pib_yoy` (`Δ4 ln PIB`) | `88` | `5` | `-2,742` | `-2,895 / -2,585` | Estacionária a 10% |
| `dln_g_real_yoy` (`Δ4 ln Cons. Gov`) | `88` | `1` | **`-3,025`** | `-2,895 / -2,585` | **Estacionária a 5%** |
| `d4_gnd4` (`Δ4 GND 4`) | `61` | `6` | **`-3,173`** | `-2,910 / -2,593` | **Estacionária a 5%** |
| `dln_cred_livre_yoy` (`Δ4 ln Créd. Livre`) | `68` | `5` | `-1,556` | `-2,905 / -2,590` | **Alta persistência cíclica (não rejeita $H_0$ em YoY)** |
| `d1_cred_livre_real` (`Δ1 ln Créd. Livre`) | `71` | `4` | **`-2,973`** | `-2,903 / -2,589` | **Estacionária a 5% em QoQ** |
| `dln_cred_dir_yoy` / `d1_cred_dir_real` | `68 / 71` | `4 / 4` | `-2,023 / -1,974` | `-2,905 / -2,590` | **Quebra estrutural BNDES/TLP (não rejeita $H_0$)** |
| `d4_juro_real` (`Δ4 Juro Real`) | `88` | `5` | **`-4,361`** | `-2,895 / -2,585` | **Estacionária a 1%** |
| `d4_spread` (`Δ4 Spread Bancário`) | `51` | `5` | `-2,862` | `-2,920 / -2,598` | Estacionária a 10% |
| `d4_primario` / `d4_nominal` | `85 / 85` | `6 / 5` | **`-5,617 / -5,132`** | `-2,896 / -2,585` | **Estacionárias a 1%** |
| `d4_juros_nom` (`Δ4 Juros Nominais NFSP`) | `85` | `4` | `-2,270` | `-2,896 / -2,585` | Persistente em `Δ4` (não rejeita $H_0$ a 10%) |
| `d4_dbgg` (`Δ4 DBGG`) | `69` | `5` | **`-3,012`** | `-2,904 / -2,590` | **Estacionária a 5%** |
| `dln_tot_yoy` / `dln_reer_yoy` | `88 / 88` | `5 / 5` | **`-3,871 / -3,171`** | `-2,895 / -2,585` | **Estacionárias a 1% / 5%** |
| `d4_us10y` / `d4_tc` | `88 / 88` | `5 / 5` | **`-4,120 / -3,598`** | `-2,895 / -2,585` | **Estacionárias a 1%** |

> **Nota de rigor estatístico:** Como `dln_cred_livre_yoy` e `dln_cred_dir_yoy` apresentam ciclos lentos em `Δ₄` sobre `T = 68` (não rejeitando raiz unitária no ADF), a validação cruzada com a **Especificação F (`QoQ`)**, onde `dln_fbkf_qoq` (`-8,30`) e `d1_cred_livre_real` (`-2,97`) são estacionárias, é essencial para blindar as conclusões contra viés de persistência.

### 4.2 Tabela Comparativa do Horse Race (`M1` a `M5`) em Todas as Especificações

Fonte: [`bloco4_horse_race_fbkf_brasil.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco4_horse_race_fbkf_brasil.csv) e [`resultados_estudo09.json`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json).

| Especificação (Variável Dep., Janela, $T$) | `M1` Acelerador / Demanda ($R^2_{\text{adj}}$ \| Shapley) | `M2` Crédito & Juros ($R^2_{\text{adj}}$ \| Shapley) | `M3` Poupança / Fiscal ($R^2_{\text{adj}}$ \| Shapley) | `M4` Restrição Externa ($R^2_{\text{adj}}$ \| Shapley) | `M5` Horse Race Completo ($R^2$ / $R^2_{\text{adj}}$) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **A. Principal: Crédito + GND 4** (`Δ4 ln FBKF`, `2010Q1–2026Q3`, $T=67$) | **`0,5374`** \| **`36,41%`** | **`0,3295`** \| **`28,52%`** | `0,2002` \| `15,67%` | `0,2438` \| `19,40%` | `0,8074` / **`0,7601`** |
| **B. Com Spread Bancário** (`Δ4 ln FBKF`, `2012Q3–2026Q3`, $T=57$) | **`0,5033`** \| **`35,80%`** | **`0,4080`** \| **`32,39%`** | `0,1814` \| `12,30%` | `0,2422` \| `19,51%` | `0,7989` / **`0,7319`** |
| **C. Janela Longa** *(sem crédito/GND 4)* (`Δ4 ln FBKF`, `2004Q1–2026Q3`, $T=91$) | **`0,4765`** \| **`52,09%`** | `0,1271` \| `11,69%` | `0,1450` \| `15,52%` | `0,2239` \| `20,70%` | `0,6334` / **`0,5823`** |
| **D. Robustez: `Δ4 FBKF/PIB`** (`2010Q1–2026Q3`, $T=67$) | `0,3517` \| `16,20%` | **`0,7753`** \| **`46,67%`** | `0,2504` \| `11,56%` | **`0,4878`** \| **`25,58%`** | `0,9257` / **`0,9074`** |
| **E. Robustez: Sem Pandemia** (`ex-20Q2..21Q2`, $T=62$) | **`0,6624`** \| **`39,21%`** | **`0,3899`** \| **`26,67%`** | `0,2486` \| `14,73%` | `0,3131` \| `19,39%` | `0,8342` / **`0,7893`** |
| **F. Robustez: `QoQ` (`Δ1 ln FBKF`)** (`2009Q2–2026Q3`, $T=70$) | **`0,0991`** \| `25,12%` | `0,0596` \| **`28,85%`** | `0,0480` \| `24,13%` | `0,0039` \| `21,90%` | `0,3368` / **`0,1972`** |

**Leitura imediata do Horse Race:**
- **Domínio combinado de Acelerador (`M1`) + Financiamento (`M2`):** Juntos, `M1` e `M2` respondem por **`64,9%`** do $R^2$ total na Especificação A, **`68,2%`** na Especificação B (com spread bancário), **`65,9%`** sem pandemia e **`62,9%`** para $\Delta_4(\text{FBKF/PIB})$!
- **Acréscimo dramático de poder explicativo ao incluir Crédito (`A` vs. `C`):** Na janela longa `C` (que só dispõe de juro real em `M2`), `M2` explica apenas `11,7%` do $R^2$ (`R²_adj = 0,127`); ao introduzir o **volume de crédito real** (`A` e `B`), o poder explicativo de `M2` salta para `28,5%–32,4%` do $R^2$ (e `46,7%` em `Δ4 FBKF/PIB`), elevando o $R^2_{\text{adj}}$ global de `0,582` para `0,760` — evidência direta em favor de **Borio & Disyatat (BIS)** e **BoE (2014)** de que *financiamento bancário* (e não apenas a taxa básica ou poupança prévia) é central no ciclo de investimento!
- **`M3` (Poupança Prévia / Fiscal) ocupa o último lugar (`#4`) em 4 das 6 especificações (`A, B, D, E`)**, explicando entre `11,6%` e `15,7%` do $R^2$ nas especificações YoY.

### 4.3 Coeficientes Estimados em `M5` (Especificação Principal `A` e Reparametrização Exata `A2`, `2010Q1–2026Q3`, $T = 67$)

| Bloco Teórico (Wald-F HAC em M5) | Variável (todas defasadas em `t-1`) | Coef. em Bloco Isolado (`M1..M4`) | `p-HAC` Isolado | Coef. em `M5` Abrangente | `SE-HAC` (`M5`) | `p-HAC` (`M5`) | `β Padronizado` (`M5`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **M1 — Acelerador / Demanda** (`F = 5,73, p = 0,0018`) | `dln_pib_yoy_L1` (PIB real YoY) | `+1,7522` | **`0,0000`** | **`+1,1966`** | `0,3675` | **`0,0020`** | **`+0,4446`** |
| | `dln_g_real_yoy_L1` (Consumo Gov real) | `-0,5584` | `0,0591` | `-0,2574` | `0,2401` | `0,2887` | `-0,1008` |
| | `d4_gnd4_L1` (Invest. Público GND 4) | **`+25,6270`** | **`0,0287`** | `+0,7412` | `8,8289` | `0,9334` | `+0,0097` |
| **M2 — Financiamento / Crédito** (`F = 9,79, p < 0,0001`) | `dln_cred_livre_yoy_L1` (Crédito Livre real) | `+0,5269` | `0,1041` | **`+0,8653`** | `0,1743` | **`0,0000`** | **`+0,5600`** |
| | `dln_cred_dir_yoy_L1` (Crédito Direcionado real) | `+0,2352` | `0,2068` | `+0,0797` | `0,1050` | `0,4514` | `+0,0748` |
| | `d4_juro_real_L1` (Δ Juro Real Ex-Post) | **`-0,6888`** | **`0,0045`** | **`-0,7010`** | `0,2494` | **`0,0069`** | **`-0,3223`** |
| **M3 — Fiscal (Base `A`: Primário + Nominal)** (`F = 6,47, p = 0,0008`) | `d4_primario_L1` (Δ Primário, dado Nominal) | `-3,8240` | `0,0137` | `-2,5429` | `0,7897` | `0,0022` | `-0,8489` |
| | `d4_nominal_L1` (Δ Nominal, dado Primário) | `+3,0146` | `0,0234` | `+1,9768` | `0,6533` | `0,0038` | `+0,6685` |
| | `d4_dbgg_L1` (Δ DBGG % PIB) | `-0,7853` | `0,0920` | `+0,7738` | `0,3835` | `0,0487` | `+0,3997` |
| **M3 — Reparametrização Exata `A2`:** *(idêntico $R^2_{\text{adj}} = 0,7601$)* | **`d4_primario_L1`** *(aperto primário puro, juros const.)* | **`-0,8106`** | **`0,2045`** | **`-0,5656`** | `0,5719` | **`0,3272`** | `-0,1888` |
| | **`d4_juros_nom_L1`** *(alta da conta de juros, prim. const.)* | **`-3,0197`** | **`0,0232`** | **`-1,9794`** | `0,6520` | **`0,0037`** | **`-0,2423`** |
| **M4 — Restrição Externa** (`F = 3,09, p = 0,0232`) | `dln_tot_yoy_L1` (Δ Termos de Troca) | **`+0,6109`** | **`0,0033`** | `-0,0936` | `0,1208` | `0,4419` | `-0,0813` |
| | `dln_reer_yoy_L1` (Δ Câmbio Real; `+`=deprec.) | `+0,0428` | `0,7956` | `-0,2588` | `0,1358` | `0,0622` | `-0,3735` |
| | `d4_us10y_L1` (Δ US Treasury 10Y) | `+1,7972` | `0,0890` | `+3,2827` | `1,0243` | `0,0023` | `+0,2881` |
| | `d4_tc_L1` (Δ Transações Correntes % PIB) | `-1,3370` | `0,2984` | `+0,0593` | `0,8767` | `0,9463` | `+0,0073` |

### 4.4 Desconstrução Honesta dos Resultados: Onde Cada Escola Acerta e Onde Encontra Tensão

1. **Vitória Empírica do Canal Financiamento + Acelerador (BoE/BIS + Supermultiplicador):**
   - Os três preditores individuais mais consistentes e robustos em `M5` (mantendo sinal e significância em `A`, `B`, `D`, `E`) são: **(i) Crédito Livre Real (`+0,865, p < 0,0001, β_std = +0,560`)**, **(ii) Acelerador do PIB (`+1,197, p = 0,0020, β_std = +0,445`)** e **(iii) Juro Real (`-0,701, p = 0,0069, β_std = -0,322`; também único significativo a 5% no teste rigoroso `QoQ`: `-0,855, p = 0,0179`)**.
   - Em `Spec B` (`2012Q3–2026Q3`), a adição de `d4_spread_L1` eleva o `R²_adj` de `M2` isolado de `0,330` para `0,408` (embora em `M5` o spread apresente sinal negativo esperado `-0,288` sem significância isolada, `p = 0,357`, por colinearidade com juro real e crédito livre).

2. **A Revelação Fiscal da Reparametrização `A2` (Desarmando o Equívoco da "Poupança Pública"):**
   - Na parametrização bruta (`A`), colocar `d4_primario_L1` e `d4_nominal_L1` juntos gera colinearidade algébrica ($\text{Nominal} \equiv \text{Primário} - \text{Juros Nominais}$). A rotação linear exata `A2` para `(d4_primario_L1, d4_juros_nom_L1)` preserva 100% do ajuste (`R²_adj = 0,7601`) e expõe o mecanismo real:
     - **Aperto primário (`d4_primario_L1`) não estimula a FBKF:** coeficiente pontual negativo e estatisticamente nulo (`-0,566, p = 0,327` em `M5`; `-0,811, p = 0,205` em `M3`). **Isso contradiz diretamente a tese de que gerar superávit primário ("poupança pública") libera fundos emprestáveis e acelera o investimento no curto/médio prazo.**
     - **Alta da conta de juros nominais (`d4_juros_nom_L1`) derruba fortemente a FBKF:** `-1,979` (`p = 0,0037`) em `M5` e `-3,020` (`p = 0,0232`) em `M3`. Isto converge com o diagnóstico central do Estudo 09: o veneno fiscal brasileiro sobre o investimento é a **conta de juros (`7,9%–9,0%` PIB) e o juro real elevado**, não a ausência de superávit primário!
   - *Tensão para a visão "dívida nunca importa":* Em `M3` isolado, a alta da `DBGG` (`d4_dbgg_L1`) associa-se negativamente à FBKF a 10% (`-0,785, p = 0,092`, capturando crises fiscais-recessivas como `2015–2016`), embora inverta o sinal em `M5` (`+0,774, p = 0,048`) quando PIB e juro real já estão controlados (e perca significância em `D`, `E` e `F`).

3. **Tensões Empíricas para Teses Heterodoxas (Reporte Simétrico Obrigatório):**
   - **Consumo Corrente do Governo (`dln_g_real_yoy_L1`):** Não apresenta efeito positivo em nenhuma especificação (`-0,257, p = 0,289` em `M5`; `-0,558, p = 0,059` em `M1`). Logo, a evidência brasileira favorece o **acelerador geral de demanda (`PIB`)** e o **investimento público (`GND 4` em `M1`)**, mas **não** valida a ideia simplista de que expandir consumo corrente governamental puxe diretamente a FBKF.
   - **Investimento Público Federal (`GND 4`):** Exibe forte associação positiva em `M1` isolado (`+25,63, p = 0,0287, β_std = +0,335`, coerente com *crowding-in*), mas perde precisão em `M5` (`+0,74, SE = 8,83, p = 0,933`) devido à escala comprimida de `GND 4` (`0,5%–1,1%` PIB) e colinearidade com o ciclo econômico e creditício.
   - **Crédito Direcionado (`dln_cred_dir_yoy_L1`):** Embora positivo em `M2` isolado (`+0,235, p = 0,207`), mostra-se estatisticamente nulo em `M5` (`+0,080, p = 0,451`; `-0,119, p = 0,374` em `B`), indicando que a quebra de regime do BNDES pós-2016 (TLP) e a expansão posterior de linhas habitacionais/rurais impedem uma relação linear estável no período `2010–2026`, ao passo que o **crédito livre real** domina o canal financeiro.
   - **Câmbio Real Depreciado (`dln_reer_yoy_L1`):** Apresenta sinal **negativo** a 10% em `M5` (`-0,259, p = 0,062` em `A`; `-0,268, p = 0,097` em `E`; `-0,171, p = 0,093` em `F`), apontando um efeito contracionista de curto prazo da depreciação cambial sobre a FBKF (encarecimento de máquinas e equipamentos importados — efeito Díaz-Alejandro), o que impõe uma tensão empírica de curto prazo à tese novo-desenvolvimentista (cujo ganho industrial, se existir, opera em horizontes mais longos).
   - **Sinal positivo de `d4_us10y_L1` (`+3,28, p = 0,0023`):** Ilustra perfeitamente por que **regressão defasada não equivale a choque causal estrutural**: no período `2010–2026`, altas do juro americano de 10 anos coincidiram frequentemente com fases de reabertura e aquecimento global (`2010`, `2013`, `2021–2023`) que elevaram demanda global e commodities, gerando associação positiva espúria se interpretada como "choque de aperto monetário do Fed".

---

## 5. Bloco 5 (Upgrade v2) — Investimento Público Amplo (FGV IBRE `1947–2025`) e Teste Empírico de *Crowding-In* vs. *Crowding-Out*

### 5.1 Superando a Limitação do `GND 4` Federal Isolado

Uma limitação legítima apontada no Bloco 4 (e destacada pelo Agente 3 na crítica heterodoxa residual) é que `rtn_investimento_gnd4` cobre **apenas o Governo Central** (`0,25%–0,84%` do PIB), deixando de fora **Estados, Municípios e Empresas Estatais Federais** (como a Petrobras). Para superar essa lacuna com dado oficial auditado, incorporamos integralmente a **Série Histórica de Investimentos Públicos (`1947–2025`, % PIB)** do **Observatório de Política Fiscal — FGV IBRE** (salva em [`painel_fgv_investimento_publico_1947_2025.csv`](file:///c:/Users/reina/brasil_economia/dados/processed/painel_fgv_investimento_publico_1947_2025.csv) e [`bloco5_investimento_publico_amplo_fgv.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco5_investimento_publico_amplo_fgv.csv)), decompondo o Setor Público Total (`SP = GG + EPU`) e o **Investimento Privado Implícito (`FBCF - SP`)**.

| Ano-Marco | Governo Central (`GC`) | Estados (`GE`) | Municípios (`GM`) | **Governo Geral (`GG`)** | **Estatais Fed. (`EPU`)** | **Setor Público Total (`SP`)** | **Invest. Privado Implícito (`FBCF - SP`)** | **FBCF Total** | Peso Público na FBCF |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `1995` | `0,57` | `0,53` | `1,14` | `2,24` | `1,25` | `3,48` | `16,80` | `20,29` | `17,2%` |
| `2002` | `0,45` | `0,73` | `0,95` | `2,13` | `1,11` | `3,25` | `14,68` | `17,93` | `18,1%` |
| **`2010` *(Auge SP)*** | **`0,84`** | **`1,11`** | `0,89` | **`2,85`** | `1,87` | **`4,72`** | `15,82` | `20,53` | **`23,0%`** |
| **`2013` *(Pico FBCF)*** | `0,66` | `0,93` | `0,64` | `2,23` | **`1,92`** | `4,15` | **`16,77`** | **`20,91`** | `19,8%` |
| **`2017` *(Piso SP)*** | `0,38` | `0,50` | `0,37` | `1,26` | `0,68` | **`1,94`** | `12,62` | `14,56` | `13,3%` |
| **`2021` *(Piso GC/Peso)*** | **`0,25`** | `0,56` | `0,55` | `1,36` | `0,64` | **`2,00`** | `15,92` | `17,92` | **`11,1%`** |
| `2024` | `0,31` | `0,73` | **`1,19`** | `2,23` | `0,82` | `3,05` | `13,86` | `16,91` | `18,0%` |
| **`2025` *(Fechado)*** | `0,28` | `0,74` | `0,78` | `1,80` | `0,91` | **`2,71`** | **`14,13`** | **`16,84`** | `16,1%` |

**Fatos estruturais imediatos:**
1. O Governo Central (`0,28%` PIB em `2025`) responde hoje por apenas **`10,4%`** do investimento público total (`2,71%` PIB) — Estados (`0,74%`), Municípios (`0,78%`) e Estatais Federais (`0,91%`) representam quase **90%** do esforço público de capital.
2. O colapso de investimento público entre `2010–2013` (`4,15%–4,72%` PIB) e `2017–2021` (`1,94%–2,00%` PIB) foi puxado simultaneamente pela queda das Estatais (`1,92% → 0,51%` em `2022`) e do Governo Geral (`2,85% → 1,26%`), acompanhado de queda paralela do investimento privado (`16,77% → 12,52%` em `2018`).

### 5.2 Teste Empírico de *Crowding-In* vs. *Crowding-Out* (OLS-HAC, `1997–2025` e `2008–2025`)

Fonte: [`bloco5_crowding_in_out_regressoes.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco5_crowding_in_out_regressoes.csv). Em nível (`1995–2025`, $n = 31$), há forte co-movimento positivo entre Investimento Público Amplo (`SP`) e Investimento Privado Implícito (`r = +0,6302, p = 0,0001`), assim como entre Estatais (`EPU`) e Privado (`r = +0,5450, p = 0,0015`). Em primeiras diferenças brutas (`ΔSP` vs. `ΔPriv`), a correlação simples é nula (`r = -0,0495, p = 0,7949`). Para testar *crowding-in* (`β > 0`) vs. *crowding-out* (`β < 0`) controlando por ciclo (`g_PIB_{t-1}`), política monetária (`ΔJuroReal_{t-1}`), choque externo (`Δln ToT_t`) e crédito (`ΔCrédito_t` pós-2008), estimamos 6 especificações OLS-HAC (Newey-West, `maxlags = 2`):

| Especificação (`y` = variação em p.p. PIB) | Janela ($T$) | Regressor-Chave | Coef. (`β`) | `SE-HAC` | `p-HAC` | `R²` / `R²_adj` | Leitura Honesta |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **S1. Contemporânea (`ΔPriv`)** | `1997–2025` (`29`) | `ΔSP_t` (Público Total) | `-0,3565` | `0,2173` | `0,1139` | `0,382 / 0,279` | Negativo, **não significante** (p > 0,10); `Δln ToT` domina (`+0,072***`) |
| **S2. Defasada (`ΔPriv`)** | `1997–2025` (`29`) | `ΔSP_{t-1}` (Público Total) | `+0,1672` | `0,3651` | `0,6512` | `0,348 / 0,240` | Sinal positivo, **estatisticamente nulo** na amostra longa |
| **S3. Decomposta Contemp. (`ΔPriv`)** | `1997–2025` (`29`) | `ΔGG_t` / `ΔEPU_t` | `-0,478` / `-0,151` | `0,325 / 0,483` | `0,154 / 0,757` | `0,386 / 0,253` | Nenhum dos dois gera *crowding-out* estatisticamente significante |
| **S4. Decomposta Defasada (`ΔPriv`)** | `1997–2025` (`29`) | `ΔGG_{t-1}` / `ΔEPU_{t-1}` | `+0,067` / `+0,321` | `0,643 / 0,570` | `0,918 / 0,579` | `0,350 / 0,209` | Sinais positivos (maior em estatais), mas imprecisos em $T=29$ |
| **S5. FBCF Total (`ΔFBCF`)** | `1997–2025` (`29`) | `ΔSP_{t-1}` | `-0,2649` | `0,3075` | `0,3974` | `0,476 / 0,388` | Nulo em $t-1$; `Δln ToT` (`+0,097***`) é principal determinante anual |
| **S6. Pós-2008 com Crédito (`ΔPriv`)** | **`2008–2025` (`18`)** | **`ΔSP_{t-1}`** *(e `ΔSP_t`)* | **`+0,6478`** *(`-0,040`)* | `0,3259` | **`0,0683*`** *(`0,900`)* | **`0,489 / 0,332`** | **Sinal de *crowding-in* defasado a 10%**; `ΔSP_t` contemp. = zero |
| *S6 (mesma regressão)* | `2008–2025` (`18`) | **`ΔJuroReal_{t-1}`** | **`-0,1236`** | `0,0345` | **`0,0033***`** | `0,489 / 0,332` | **Juro real defasado é o freio mais forte sobre o investimento privado** |

**Síntese plural e anti-viés do Bloco 5:**
1. **Contra a tese de *crowding-out* mecânico (ortodoxia simplista):** Em **nenhuma** das 6 especificações anuais (`1997–2025` ou `2008–2025`) o investimento público amplo (`GG` ou `EPU`) expulsou estatisticamente o investimento privado (`p ≥ 0,114` em todas). Em nível de longo prazo (`1995–2025`), investimento público e privado movem-se **juntos** (`r = +0,630, p = 0,0001`).
2. **Contra a tese de *crowding-in* automático e imediato (heterodoxia simplista):** Na amostra anual longa (`1997–2025`, $T = 29$), o efeito defasado de `ΔSP` sobre `ΔPriv` é pequeno e estatisticamente impreciso (`+0,167, p = 0,651`), só ganhando força a 10% no período pós-2008 controlado por crédito e juros (`+0,648, p = 0,068`, $T = 18$, amostra reduzida). Além disso, em dados anuais, **termos de troca (`Δln ToT`, `p ≤ 0,039`)** e **juro real defasado (`-0,124, p = 0,0033` pós-2008)** mostram poder explicativo muito mais robusto do que qualquer rubrica fiscal isolada — reforçando a convergência com o Bloco 4: **investimento público bem selecionado é complementar, mas não substitui juro real baixo, crédito produtivo e alívio da restrição externa**.

---

## 6. Limitações Metodológicas Declaradas (O Que os Dados *Não* Permitem Concluir)

1. **Correlação / Precedência Preditiva ≠ Causalidade Estrutural:** Tanto os testes de Granger (Blocos 2 e 3) quanto as regressões OLS-HAC com variáveis em `t-1` (Bloco 4) medem **precedência temporal condicional**, não efeitos causais estruturais identificados por choques exógenos (como instrumentos de alta frequência de política monetária, narrativas fiscais estilo Romer-Romer ou SVAR com restrições de sinais). Expectativas empresariais podem mover simultaneamente crédito em `t-1` e FBKF em `t`.
2. **Persistência em Séries YoY (`Δ₄`) e Quebras Estruturais:** Em `T = 67` trimestres (`2010Q1–2026Q3`), o crescimento YoY do crédito real e a variação YoY dos juros nominais exibem alta persistência (ADF não rejeita $H_0$), e o período concentra quebras severas (`2015–2016`, TLP/BNDES `2017–2018`, COVID-19 `2020`, choque de juros `2022–2026*`). Embora a robustez `E` (sem pandemia) e `F` (`QoQ`, com menor $R^2_{\text{adj}} = 0,197$ pelo ruído trimestral) preserve os sinais centrais de juro real, crédito livre e acelerador, extrapolações lineares exigem cautela.
3. **Limitação de Frequência no Investimento Público Amplo e Estoque vs. Fluxo de Crédito:** Embora o Bloco 5 (v2) tenha superado a restrição do `GND 4` federal ao incorporar a série FGV IBRE consolidada (`GG + Estatais`, `1947–2025`), essa base é **anual** (`T = 29` em `1997–2025` e `T = 18` pós-2008), mantendo baixo poder estatístico para distinguir efeitos moderados de *crowding-in/out* em primeiras diferenças. Já na base trimestral (Bloco 4), `credito_*_pct_pib` mede estoques (e não novas concessões brutas de crédito PJ para investimento).
4. **Ano Parcial `2026*`:** Nos Blocos 1 e 2, `2026*` é apresentado apenas em tabelas descritivas (devidamente marcado com `*`), sendo **excluído** de todas as correlações, tendências e testes de Granger anuais (que utilizam estritamente anos fechados até `2025`).

---

## 7. Recomendações Objetivas para Correção e Enriquecimento da Seção "Poupança vs. Investimento" do Site

1. **Substituir o card binário "Solow vs. Keynes (Granger)" pela re-auditoria completa do Bloco 3:**
   - Corrigir o rótulo equivocado de Solow (1956) para **Fundos Emprestáveis**;
   - Mostrar explicitamente que no **Brasil isolado** `ΔS → ΔFBKF` é **nulo** (`p = 0,187` WDI; `p = 0,869` IBGE) e que `g_PIB → ΔS` tem **sinal negativo (`-0,23`)**;
   - Expor a prova algébrica de que `ΔS → ΔFBKF | ΔTC` no painel de 11 países (`F = 25,551`) é matematicamente idêntico a `Δ(Resíduo Estoques) → ΔFBKF | ΔTC` (`F = 25,551`).
2. **Incorporar o gráfico interativo dos Balanços Setoriais de Wynne Godley do Brasil (`2002–2026*`) do Bloco 1:**
   - Mostrar lado a lado as 5 fases: o contraste visual entre `2006–2013` (`FBKF = 19,6%`, `SF_priv = +0,5%`, 5 anos negativos) e `2023–2026*` (`FBKF = 16,6%`, `SF_priv = +6,4%`, `Juros = 7,9%–9,0%`) desfaz visualmente o mito de que "déficit público destrói poupança financeira privada" sem esconder a restrição externa (`SF_ext = +2,1%–3,9%`).
3. **Adicionar o painel de Moeda Endógena (`M4/Base: 10,9x → 36,9x`) do Bloco 2:**
   - Evidência empírica brasileira cristalina da tese BoE (2014) / BIS (2015) / MMT de que crédito e M4 não são limitados pela Base Monetária.
4. **Adicionar o "Placar dos 4 Motores da FBKF no Brasil" (Horse Race Shapley do Bloco 4):**
   - Exibir o ranking empírico transparente (`Acelerador 36,4%` + `Crédito/Juros 28,5%` + `Restrição Externa 19,4%` + `Fiscal 15,7%`), destacando o achado central da reparametrização `A2`: **não é aperto primário que destrava o investimento brasileiro (`p = 0,327`, sinal negativo), mas sim a combinação de demanda aquecida, crédito livre acessível e queda estrutural dos juros reais e da conta de juros nominais (`p = 0,0037`)**.
