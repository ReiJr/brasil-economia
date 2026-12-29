# Estudo 11 — Análise Quantitativa e Simulações Estruturais: Alternativas para Reduzir a Dívida/PIB do Brasil sem Depender Apenas de Cortar a Selic (sob Restrição Externa de Fed Alto)

**Etapa:** 02 — Modelagem Econométrica, Auditoria Contábil do Balanço, Simulações Monte Carlo (10.000 sorteios × 3 lentes) e Otimização Pareto Multi-Objetivo  
**Responsável:** Agente 2 (`modelador-economia`)  
**Data:** Dezembro/2026  
**Conformidade:** [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md) | Integração direta com a Curadoria Oficial da Etapa 1 ([`01_curadoria_desalavancagem_e_divida.md`](01_curadoria_desalavancagem_e_divida.md)) e os parâmetros econométricos auditados do Estudo 10 ([`resultados_estudo10.json`](../10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json)).  
**Reprodutibilidade:** 100% offline, determinístico (`SEED = 202511`), script versionado em [`scripts/rodar_estudo11_alternativas_divida.py`](scripts/rodar_estudo11_alternativas_divida.py).

---

## Sumário Executivo — Achados Quantitativos dos 4 Blocos

Sob uma **restrição externa dura de juros norte-americanos elevados (`US Treasury 10Y = 4,75%`, juro real EUA `~2,25%`)**, sem nenhum corte artificial da Selic "na canetada" e partindo dos números oficiais de `out–dez/2026` (`DBGG = 83,70%` PIB, `DLSP = 69,34%` PIB, `Juros NFSP = 8,99%` PIB, `Primário = -0,52%` PIB, `Selic = 13,75%`), a modelagem quantitativa dos 4 blocos produz **6 conclusões auditáveis**:

1. **Lição Empírica Internacional (`1995–2025`, 24 países únicos, 18 episódios de queda ≥ 10 p.p.):** não existe "bala de prata" isolada. Excluindo o outlier estatístico da Irlanda pós-2015 (`N = 17`), a desalavancagem mediana foi de **`-19,70 p.p.` em 9,0 anos**, sustentada simultaneamente por **superávit primário (`-17,65 p.p.` medianos; média `+1,58%` PIB/ano)** e **crescimento real (`-19,75 p.p.` medianos; PIB real `+4,35%`/ano)**, sob um juro real implícito mediano de apenas **`+0,55%` a.a.** O episódio brasileiro (`2002–2013`, `-16,50 p.p.`) foi o mais árduo da amostra: carregou o **maior juro real implícito médio de todos os 18 casos (`+5,25%` a.a.)**, exigindo `-48,05 p.p.` acumulados de esforço primário apenas para compensar `+35,74 p.p.` de juro real líquido e `+20,38 p.p.` de SFA.
2. **Anatomia do Passivo Brasileiro (`2026*`) — Por Que a Arquitetura Importa Tanto Quanto a Taxa:** com `57,17%` da DBGG indexada instantaneamente à Selic (`38,07%` PIB em LFTs + `9,78%` PIB em passivo remunerado do BCB) e `77,92%` indexada à Selic ou ao IPCA (`+17,37%` PIB em NTN-Bs), cada `+1,0 p.p.` na Selic eleva a conta de juros brasileira em **`+0,5390%` PIB** (anualizado em 12 meses; `+0,5087%` no fluxo do Ano 1) — **`3,76x` maior que na OCDE (`+0,1433%` PIB)** e **`3,22x` maior que no México (`+0,1674%` PIB)** sobre a mesma DBGG.
3. **Refutação Matemática de Dois Atalhos ("Repressão Financeira" e "DVR Puro"):**
   - **Inflação Surpresa (`+3,0 p.p.` IPCA no Ano 1):** enquanto na OCDE (`84%` prefixado, ATM `8,0` anos) o choque reduz a dívida em **`-1,525 p.p.`** no Ano 1 mesmo com reação do banco central (`Taylor 1,15`) e em **`-5,04 p.p.`** acumulados em 3 anos nos prefixados, **no Brasil o efeito líquido no Ano 1 com reação do BCB inverte o sinal para `+0,033 p.p.` (a dívida SOBE!)**. No horizonte 2027–2036 (Cenário `A6`), tentar repressão financeira explode a DBGG para **`198,5%` (SFC) / `245,9%` (EMP) / `285,2%` (NK)** e destrói a renda dos 40% mais pobres em **`-27,3%` a `-36,4%`**.
   - **Migração de Compromissadas → DVR (Lei nº 14.185/2021):** reduz a DBGG em **`-6,00 p.p.`** (parcial) a **`-9,78 p.p.`** (plena), mas gera exatamente **`0,00 p.p.` de melhora na DLSP (`69,34%`)** e **`0,00%` PIB de economia de juros (`8,99%`)**. É um alinhamento estatístico ao padrão FMI, nunca melhora de solvência.
4. **Capacidade Real vs. Ilusória no Balanço de Ativos:** as reservas internacionais (`US$ 358,23 bi = 16,86%` PIB; `121%` ARA) carregam um *carry cost* estrutural de **`1,560%` PIB/ano bruto** ou **`1,133%`–`1,222%` PIB/ano líquido** após paridade cambial esperada. O excedente estrito acima de `100%` ARA (`US$ 296,06 bi`) é de apenas **`US$ 62,17 bi` (`2,93%` PIB)**; usar a margem prudencial de **`2,70%` PIB (`US$ 57,37 bi`)** abate `-2,70 p.p.` na DBGG (neutro na DLSP no dia 0) e economiza **`0,196%`–`0,250%` PIB/ano** em juros. Porém, furar `<100%` ARA e disparar `+1,0 p.p.` de prêmio soberano custaria **`+0,539%` PIB/ano** imediatos — destruindo mais de `2,1x` a economia obtida.
5. **Nenhuma Alavanca Isolada Estabiliza a Dívida sob Fed Alto — Só a Combinação Estrutural (`P3`) Fecha a Conta nas 3 Lentes:** em `10.000` sorteios Monte Carlo (`330.000` trajetórias totais), a Inércia (`C0`) leva a DBGG para `141,5%` (SFC), `154,1%` (EMP) e `172,3%` (NK). Nenhuma das 7 alavancas isoladas (`A1`–`A7`) atinge `P(DLSP ≤ 70%) > 0%`. Os pactos unilaterais `P1` (Ortodoxo) e `P2` (Heterodoxo) derrubam fortemente a dívida frente à Inércia (`DLSP 83,4%` e `88,9%` em EMP), mas ainda ficam acima de `70%`. Apenas o **Pacto Estrutural Completo (`P3`)** converge nas **3 lentes simultaneamente** sem cortar a Selic artificialmente:
   - **`EMP`:** `DBGG = 67,65%` (`P10–P90: 57,80%–79,46%`), **`DLSP = 62,07%`**, `Juro Real Efetivo = 3,82%`, `Conta Juros = 4,33%` PIB, `PIB = +18,36%`, `Renda 40% = +21,28%`, `IPCA = 2,98%`, **`P(DBGG ≤ 85%) = 96,9%`**, **`P(DLSP ≤ 70%) = 86,6%`**.
   - **`SFC`:** `DBGG = 69,46%`, `DLSP = 63,88%`, `PIB = +15,05%`, `Renda 40% = +17,58%`, `P(DLSP ≤ 70%) = 83,5%`.
   - **`NK`:** `DBGG = 64,65%`, `DLSP = 59,13%`, `PIB = +24,38%`, `Renda 40% = +27,87%`, `P(DLSP ≤ 70%) = 91,2%`.
6. **Dose Mínima Eficaz (`DME`) sob Fed Alto (`3.296` combinações × 3 lentes):** entre `106` combinações que estabilizam `DLSP ≤ 70%` e `DBGG ≤ 80%` **simultaneamente em SFC, NK e EMP** com `PIB ≥ +7%`, `Renda 40% ≥ +6%` e `IPCA ≤ 3,8%`, a solução de menor custo político (`59,0/100`) combina **3 pilares indispensáveis em dose plena** — **`A3` (Corte de 30% das renúncias + progressividade = `+1,78%` PIB)**, **`A5` (Ativos: excesso ARA + PGFN + SPU)** e **`A7` (Quebra do Resíduo Brasil `+4,05 → +1,50 p.p.`)** — mais **dose moderada de `A2` (`40%`, Reforma Tributária + obras moderadas)**, entregando `DLSP_2036` entre `64,65%` (NK) e `69,46%` (SFC), `DBGG` entre `74,88%` e `79,92%`, `PIB` entre `+10,57%` e `+20,04%` e `Renda 40%` entre `+12,38%` e `+22,75%` **sem depender de DVR contábil (`A1 = 0`) nem de cortes fiscais recessivos (`A4 = 0`)**.

---

## 0. Governança Computacional, Tempos de Execução e Parecer CPU vs. GPU/Google Colab

| Bloco Computacional | Escopo / Carga de Trabalho | Tempo Exato (ms) | Erro Contábil Máximo |
| :--- | :--- | :---: | :---: |
| **Bloco 1 — Decomposição Internacional** | 24 países únicos (`1995–2025`, 744 obs.), busca exaustiva de episódios 4–12a + identidade exata | **`342,07 ms`** | `1,42 × 10⁻¹⁴` |
| **Bloco 2 — Auditoria Balanço 2026\*** | Pass-through Selic, teste inflação surpresa, DVR, carry cost/ARA e matriz de capacidade real | **`1,79 ms`** | `0,00` (exato) |
| **Bloco 3 — Monte Carlo 10.000 × 11 × 3** | **`330.000` trajetórias** de 10 anos (`3,3 milhões` de passos anuais) vetorizadas em NumPy | **`639,68 ms`** | `1,71 × 10⁻¹³` |
| **Bloco 4 — Pareto & DME (`3.296` × 3)** | `9.888` simulações estruturais + extração exata da fronteira não-dominada e DME | **`97,53 ms`** | `7,11 × 10⁻¹⁴` |
| **TOTAL (com serialização 4 CSVs + JSON)** | Execução integral determinística (`SEED = 202511`, Python `3.14.7`, Windows 11) | **`1.088,22 ms` (`1,09 s`)** | **`< 2 × 10⁻¹³`** |

> **Parecer Técnico Honesto — CPU Local vs. GPU / Google Colab:**  
> **ZERO necessidade de GPU ou Google Colab.** A CPU local executa todos os 4 blocos completos — incluindo `330.000` trajetórias Monte Carlo correlacionadas e `3.296` combinações multi-objetivo nas 3 lentes — em **`1,09 segundo` (`1.088,2 ms`)** via álgebra matricial vetorizada em NumPy (`float64`), cabendo integralmente na memória RAM e cache L3. Migrar este pipeline para GPU/CUDA ou Google Colab apenas adicionaria overhead de transferência de memória PCIe/nuvem, dependência de conectividade externa e perda de reprodutibilidade offline, com **zero ganho estatístico ou de precisão**. Só haveria justificativa para GPU se o problema envolvesse estimação bayesiana HMC/DSGE não-linear com milhões de avaliações sequenciais de filtro de partículas ou redes neurais profundas — o que não é o caso desta modelagem macro-fiscal.

---

## 1. Bloco 1 — Decomposição Empírica Histórica Internacional (`1995–2025`, 24 Países Únicos)

**Camada: Fato Empírico Observado + Identidade Contábil Exata.**  
**Bases locais unificadas:** [`painel_fiscal_vs_juros_16paises.csv`](../../dados/processed/painel_fiscal_vs_juros_16paises.csv) (16 países prioritários) + 8 países exclusivos de [`painel_austeridade_internacional.csv`](../../dados/processed/painel_austeridade_internacional.csv) (`SWE, CAN, IRL, PRT, GRC, LVA, EST, ARG`), totalizando **24 países únicos** e `744` país-ano em `1995–2025`, sem duplicatas.

### 1.1 Identidade Contábil Aplicada Ano a Ano

$$\Delta d_t \equiv +\underbrace{\frac{i_t}{1+\gamma_t}\,d_{t-1}}_{\text{Juros Nominais }(+i)} \;\underbrace{-\;\frac{\pi_t}{1+\gamma_t}\,d_{t-1}}_{\text{Inflação }(-\pi)} \;\underbrace{-\;\frac{g_t}{1+\gamma_t}\,d_{t-1}}_{\text{Crescimento }(-g)} \;-\; \underbrace{s_t}_{\text{Primário }(-s)} \;+\; \underbrace{\text{SFA}_t}_{\text{Ajuste Estoque-Fluxo}}$$

onde $\gamma_t = (1 + g_t)(1 + \pi_t) - 1$, $i_t = (\text{despesa\_juros\_imf}_t) / d_{t-1}$ (com fallback documentado para `juro_implicito_divida_imf_pct` — em todos os 18 episódios encontrados, a série primária `despesa_juros_imf/d_lag` esteve 100% disponível). O erro residual máximo em toda a amostra foi **`1,42 × 10⁻¹⁴`** (precisão de máquina).

Para classificar o **Motor Dominante** sem viés, agrupamos os dois termos nominais em seu efeito real líquido — **Efeito Juro Real Líquido** $= (+i) + (-\pi)$ — de modo que um episódio só é classificado como `Inflação/Repressão` quando juros reais negativos efetivamente explicam `≥ 45%` da redução real (evitando a armadilha de chamar de "inflação" casos em que a inflação apenas empatou com juros nominais altos, como na Turquia `2001–2013`).

### 1.2 Todos os 18 Episódios Reais de Queda Sustentável ≥ 10 p.p. (Janelas de 4 a 12 Anos)

*(Os 6 países sem episódio de queda sustentável ≥ 10 p.p. em 1995–2025 foram `EST, FRA, GBR, KOR, MEX, USA`. Arquivo completo: [`resultados/bloco1_episodios_desalavancagem_internacional.csv`](resultados/bloco1_episodios_desalavancagem_internacional.csv).)*

| País | Período (Anos) | Dívida Início → Fim | $\Delta d$ Total | Juros Nom. ($+i$) | Inflação ($-\pi$) | Juro Real Líq. ($i-\pi$) | Cresc. ($-g$) | Bola Neve Líq. | Primário ($-s$) | SFA | $g$ méd. | $r_{\text{impl}}$ méd. | Motor Dominante |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **ARG** | `2002–2011` (9a) | `147,2 → 38,9` | **`-108,3`** | `+11,27` | `-59,40` | `-48,13` | `-45,97` | `-94,10` | `-18,69` | `+4,49` | `6,46%` | `-6,56%` | Híbrido *(reestr. 2005)* |
| **IRL*** | `2012–2024` (12a) | `119,0 → 38,4` | **`-80,6`** | `+19,58` | `-9,12` | `+10,46` | `-63,08` | `-52,62` | `-9,96` | `-18,03` | `7,69%` | `+0,70%` | Crescimento *(CAUTELA)* |
| **IDN** | `2000–2012` (12a) | `87,4 → 23,0` | **`-64,4`** | `+24,31` | `-42,13` | `-17,83` | `-25,11` | `-42,94` | `-18,97` | `-2,49` | `5,51%` | `-2,71%` | Híbrido |
| **GRC** | `2020–2024` (4a) | `209,9 → 155,4` | **`-54,5`** | `+10,87` | `-28,90` | `-18,03` | `-32,98` | `-51,01` | `-1,74` | `-1,76` | `4,60%` | `-2,47%` | Crescimento *(pós-COVID)* |
| **TUR**† | `2001–2013` (12a) | `75,6 → 29,5` | **`-46,1`** | `+64,33` | `-67,32` | `-2,99` | `-29,79` | `-32,79` | `-40,42` | `+27,11` | `6,02%` | `+0,58%` | Primário |
| **PRT** | `2020–2024` (4a) | `134,1 → 93,5` | **`-40,6`** | `+7,71` | `-17,73` | `-10,02` | `-19,75` | `-29,77` | `-7,15` | `-3,68` | `4,47%` | `-2,26%` | Híbrido *(pós-COVID)* |
| **CAN** | `1996–2007` (11a) | `100,2 → 67,2` | **`-33,0`** | `+62,54` | `-17,60` | `+44,94` | `-28,93` | `+16,01` | `-76,97` | `+27,97` | `3,27%` | `+4,98%` | Primário |
| **SWE** | `1996–2008` (12a) | `68,9 → 38,0` | **`-30,9`** | `+31,49` | `-9,81` | `+21,68` | `-19,16` | `+2,53` | `-44,21` | `+10,78` | `2,98%` | `+3,24%` | Primário |
| **DEU** | `2010–2019` (9a) | `81,0 → 58,3` | **`-22,7`** | `+13,05` | `-9,25` | `+3,80` | `-11,49` | `-7,69` | `-20,06` | `+5,05` | `1,81%` | `+0,55%` | Primário |
| **ITA** | `2020–2024` (4a) | `154,4 → 134,7` | **`-19,7`** | `+13,89` | `-23,00` | `-9,11` | `-20,73` | `-29,84` | `+12,64` | `-2,49` | `3,85%` | `-1,63%` | Crescimento *(pós-COVID)* |
| **IND** | `2003–2014` (11a) | `85,9 → 67,6` | **`-18,3`** | `+48,45` | `-53,19` | `-4,73` | `-49,79` | `-54,53` | `+29,70` | `+6,52` | `6,87%` | `-0,73%` | Crescimento |
| **BRA** | `2002–2013` (11a) | `76,1 → 59,6` | **`-16,5`** | **`+77,76`** | `-42,02` | **`+35,74`** | `-24,57` | **`+11,17`** | **`-48,05`** | `+20,38` | `3,78%` | **`+5,25%`** | **Primário** |
| **JPN** | `2020–2024` (4a) | `228,8 → 213,6` | **`-15,2`** | `+5,76` | `-17,92` | `-12,16` | `-12,72` | `-24,88` | `+8,17` | `+1,52` | `1,45%` | `-1,37%` | Inflação/Repressão |
| **COL** | `2002–2008` (6a) | `47,5 → 32,4` | **`-15,1`** | `+20,49` | `-12,62` | `+7,86` | `-10,91` | `-3,04` | `-16,97` | `+4,92` | `5,05%` | `+3,57%` | Primário |
| **ZAF** | `2001–2008` (7a) | `38,0 → 24,0` | **`-14,0`** | `+17,92` | `-11,49` | `+6,43` | `-8,47` | `-2,04` | `-17,65` | `+5,68` | `4,39%` | `+3,08%` | Primário |
| **CHL** | `1995–2007` (12a) | `17,3 → 3,9` | **`-13,4`** | `+11,47` | `-5,37` | `+6,10` | `-6,21` | `-0,11` | `-34,25` | `+20,97` | `4,68%` | `+4,65%` | Primário |
| **POL** | `1995–2000` (5a) | `48,6 → 36,3` | **`-12,3`** | `+15,83` | `-23,04` | `-7,22` | `-9,68` | `-16,90` | `+1,00` | `+3,60` | `5,42%` | `-3,37%` | Crescimento |
| **LVA** | `2010–2019` (9a) | `48,2 → 37,9` | **`-10,3`** | `+11,66` | `-6,39` | `+5,27` | `-11,98` | `-6,71` | `-2,72` | `-0,87` | `3,26%` | `+1,44%` | Crescimento |

*\*Nota IRL pós-2015:* Flag de cautela preservada (`alerta_irl_pos2015 = 1`) devido ao salto estatístico do PIB irlandês por realocação de propriedade intelectual de multinacionais (*Leprechaun Economics*).  
*†Nota TUR pós-2021:* Embora a Turquia tenha sofrido queda secundária pós-2021 via inflação extrema (`38,9% → 23,6%` em `2021–2024`, CPI `58,5%` em `2024`), seu **maior episódio** na janela `1995–2025` foi `2001–2013` (`-46,1 p.p.`), ancorado por superávit primário médio de `+3,37%` PIB (`-40,42 p.p.`) e crescimento de `6,02%` (`-29,79 p.p.`).

### 1.3 Estatísticas Agregadas (Com e Sem Outliers / Pós-COVID)

| Recorte de Episódios | $N$ | $\Delta d$ Total | Juro Real Líq. ($i-\pi$) | Cresc. ($-g$) | Bola Neve Líq. | Primário ($-s$) | SFA | $g$ médio | Primário méd. | $r_{\text{impl}}$ méd. |
| :--- | :-: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Todos os episódios (Média / Mediana)** | 18 | `-34,22` / `-21,20` | `+0,67` / `+0,40` | `-23,96` / `-20,24` | `-23,29` / `-20,89` | `-17,02` / `-17,31` | `+6,09` / `+4,71` | `4,53%` / `4,54%` | `+1,54%` / `+1,94%` | `+0,39%` / `+0,56%` |
| **Sem outliers IRL pós-15 / TUR pós-21** | 17 | `-31,49` / `-19,70` | `+0,09` / `-2,99` | `-21,66` / `-19,75` | `-21,57` / `-16,90` | `-17,43` / `-17,65` | `+7,51` / `+4,92` | `4,35%` / `4,47%` | `+1,58%` / `+2,08%` | `+0,37%` / `+0,55%` |
| **Estruturais pré-COVID sem outliers** | 13 | `-31,18` / `-18,30` | **`+3,92` / `+5,27`** | **`-21,70` / `-19,16`** | `-17,78` / `-6,71` | **`-23,71` / `-18,97`** | `+10,32` / `+5,68` | `4,58%` / `4,68%` | **`+2,30%` / `+2,52%`** | `+1,07%` / `+1,44%` |

**Leitura estrutural para o Brasil:**
- Nos 4 episódios europeus/japonês pós-COVID (`GRC, PRT, ITA, JPN`, `2020–2024`), dívidas **prefixadas longas** permitiram erosão inflacionária real (`-9,1` a `-18,0 p.p.`) combinada ao rebote de `g`.
- Nos **13 episódios estruturais pré-COVID**, o juro real líquido foi **positivo (`+5,27 p.p.` mediano)** e o `SFA` pesou **contra (`+5,68 p.p.` mediano)**. A desalavancagem exigiu **simultaneamente** superávit primário sustentado (`-18,97 p.p.` medianos) **e** crescimento real vigoroso (`-19,16 p.p.` medianos) — e o Brasil `2002–2013` teve o **maior custo real implícito da história da amostra (`+5,25%` a.a.)**, comprovando que sem reduzir o *Resíduo Brasil* qualquer esforço fiscal precisa ser desproporcionalmente maior.

---

## 2. Bloco 2 — Auditoria Quantitativa do Balanço Público Brasileiro (`2026*`) e Pass-Through

**Camada: Identidade Contábil + Dados Oficiais Verificados na Etapa 1.**  
Arquivo completo: [`resultados/bloco2_auditoria_balanco_brasil_2026.csv`](resultados/bloco2_auditoria_balanco_brasil_2026.csv).

**Ponto de partida oficial (`2026*`):** `DBGG = 83,70%` PIB (BCB `SGS 13762`, out/2026; revisão `83,28%` documentada na Etapa 1), `DLSP = 69,34%` PIB (`SGS 4513`), `Juros NFSP = 8,99%` PIB (`SGS 5760`), `Primário = -0,52%` PIB (`SGS 5793`), `Selic = 13,75%`, `IPCA base = 4,50%` (`4,82%` nov/26), `Passivo Interno BCB = 13,02%` PIB (`SGS 4516`), `Base Monetária = 3,24%` PIB → **`Passivo Remunerado BCB = 9,78%` PIB** e **`Dívida Mobiliária/GG ex-BCB = 73,92%` PIB**.

### 2.1 Elasticidade de 1º Ano da Conta de Juros a `+1,0 p.p.` na Selic (Brasil vs. OCDE vs. México)

Comparando a **mesma DBGG de `83,70%` PIB** (*ceteris paribus* para isolar a arquitetura do passivo):

| Estrutura do Passivo (Base `DBGG = 83,70%` PIB) | Flutuante + BCB Rem. (% DBGG) | Indexada Selic+IPCA (% DBGG) | Prazo Médio (ATM) | Elasticidade Fluxo Ano 1 (% PIB) | Elasticidade Anualizada 12m (% PIB) | Razão vs. Brasil |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil `2026*`** (`51,5%` LFT, `23,5%` NTN-B, `21,0%` Pré, `4,0%` FX + `9,78%` BCB) | **`57,17%`** (`47,85%` PIB) | **`77,92%`** (`65,22%` PIB) | `4,0 anos` | **`+0,5087%`** | **`+0,5390%`** | `1,00x` |
| **México Benchmark** (`10%` Flut., `30%` Inf., `60%` Pré, `0%` BCB na dívida) | `10,00%` (`8,37%` PIB) | `40,00%` (`33,48%` PIB) | `7,5 anos` | `+0,1255%` | `+0,1674%` | **`3,22x` menor** |
| **OCDE Benchmark** (`6%` Flut., `10%` Inf., `84%` Pré, `0%` BCB na dívida) | `6,00%` (`5,02%` PIB) | `16,00%` (`13,39%` PIB) | `8,0 anos` | `+0,0968%` | `+0,1433%` | **`3,76x` menor** |

*Decomposição exata da elasticidade anualizada brasileira (`+0,5390%` PIB):* `+0,3807%` (LFTs) `+ 0,0978%` (compromissadas/DVR BCB) `+ 0,0388%` (rolagem 12m de prefixados) `+ 0,0217%` (rolagem NTN-B). Note que esse valor analítico (`+0,54%` PIB) valida diretamente a Projeção Local empírica do Estudo 10 (`beta_r_contajuros_h4 = +0,48`, `h7 = +0,60`).

### 2.2 Teste Matemático de Inflação Surpresa / Repressão Financeira (`+3,0 p.p.` IPCA no Ano 1)

| Estrutura (`DBGG = 83,70%` PIB) | Alívio Bruto Denominador | Anulação Auto. NTN-B + FX | (A) Repressão Pura Ano 1 (juro fixo) | Custo Reação BC (`Taylor 1,15` = `+3,45 p.p.`) + FX | **(B) Efeito Líquido Ano 1 c/ Reação BC** | Alívio 3 Anos nos Prefixados Travados |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil `2026*`** | `-2,187 p.p.` | `+0,555 p.p.` | `-1,632 p.p.` *(ilusório/efêmero)* | `+1,746 p.p.` (`+1,503` LFT/BCB + `+0,122` Pré + `+0,121` FX) | **`+0,033 p.p.` (SOBE!)** | `-0,95 p.p.` |
| **México Benchmark** | `-2,187 p.p.` | `+0,686 p.p.` | `-1,501 p.p.` | `+0,473 p.p.` | `-1,028 p.p.` | `-3,57 p.p.` |
| **EUA / OCDE Benchmark** | `-2,187 p.p.` | `+0,229 p.p.` | `-1,959 p.p.` | `+0,434 p.p.` | **`-1,525 p.p.` (CAI!)** | **`-5,04 p.p.`** |

**Prova matemática:** mesmo no experimento artificial em que o BCB congela a Selic por 12 meses, a indexação automática das NTN-Bs e do câmbio anula um quarto do alívio no Brasil. Assim que o BCB reage (`Taylor 1,15`), a indexação diária de `57,17%` da DBGG à Selic **reverte integralmente** o alívio do denominador (`+0,033 p.p.` já no Ano 1) — explicando por que a liquidação inflacionária de Reinhart & Sbrancia (2015) funciona na OCDE (`-5,04 p.p.` em 3 anos) e **falha aritmeticamente no Brasil**.

### 2.3 Efeito DVR, Reservas Internacionais (*Carry Cost* & ARA) e Tabela de Capacidade Real vs. Ilusória

| Item do Balanço Público Brasileiro (`2026*`) | Valor Bruto / Contábil Oficial | Capacidade Real Anual ou *One-Off* | Impacto DBGG | Impacto DLSP | Economia Juros (% PIB/a) | Classificação Rigorosa |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **DVR — Migração Parcial (`6,00%` PIB)** | `9,78%` PIB rem. BCB | `0,00%` PIB real | **`-6,00 p.p.`** | **`0,00 p.p.`** | **`0,00%`** | **Contábil / Neutro em Solvência** |
| **DVR — Migração Plena (`9,78%` PIB)** | `9,78%` PIB rem. BCB | `0,00%` PIB real | **`-9,78 p.p.`** | **`0,00 p.p.`** | **`0,00%`** | **Alinhamento FMI (`73,92%`) / Neutro** |
| **Reservas (`US$ 358,23 bi = 16,86%` PIB; `121%` ARA)** | *Carry* bruto `1,560%` PIB/a (`9,25 p.p.`) | *Carry* líq. paridade: **`1,133%`–`1,222%` PIB/a** | `0,00 p.p.` | `0,00 p.p.` | Custo de seguro | **Seguro Externo (Banda ARA `100–150%`)** |
| **Excedente Reservas >100% ARA (`US$ 57,4–62,2 bi`)** | Teto estrito `2,93%` PIB (`100%` ARA = `US$ 296,1 bi`) | Uso prudencial **`2,70%` PIB** (*one-off*) | **`-2,70 p.p.`** | **`0,00 p.p.` (dia 0)** | **`-0,196%` a `-0,250%`** | **Real Limitado** *(furar ARA custa `+0,539%`/a por `+1 p.p.` prêmio!)* |
| **Gastos Tributários (DGT PLOA 2026)** | `R$ 612,84 bi` (`4,43%` PIB) | Corte escalonado `30%` = **`+1,33%` PIB/a** | `-1,33 p.p./a` | `-1,33 p.p./a` | Cumulativo | **Real Estrutural (Alta Potência)** |
| **Dívida Ativa União (PGFN)** | `R$ 3,48 tri` bruto (`0,52%` PIB recup. 2025) | Ganho incremental **`+0,25%` PIB/a** | `-0,25 p.p./a` | `-0,25 p.p./a` | Cumulativo | **Real Estrutural (Coadjuvante)** |
| **Supersalários acima do Teto** | `R$ 20–24 bi` (`0,17%` PIB) | Corte pleno **`+0,17%` PIB/a** | `-0,17 p.p./a` | `-0,17 p.p./a` | Cumulativo | **Real Estrutural (Alto Sinalizador)** |
| **Imóveis SPU + Concessões/Outorgas** | `R$ 1,35–2,1 tri` contábil ilíquido | Alienação/outorgas **`+0,30%` PIB/a** | `-0,30 p.p./a` | `-0,30 p.p./a` | Cumulativo | **Real Limitado (Baixa Liquidez)** |

---

## 3. Bloco 3 — Simulação sob Restrição Externa Dura (`Fed Alto: US10Y = 4,75%`, `2027–2036`, 10.000 Sorteios Monte Carlo × 3 Lentes)

**Camada: Premissas Estruturais Explícitas + Identidades Contábeis Exatas (`erro ≤ 1,71 × 10⁻¹³`).**  
Arquivo completo: [`resultados/bloco3_simulacao_7alternativas_fed_alto.csv`](resultados/bloco3_simulacao_7alternativas_fed_alto.csv).

### 3.1 Arquitetura Contábil Fechada e Premissas das 3 Lentes (`SFC`, `NK`, `EMP`)

Para impedir qualquer "maquiagem contábil", o modelo rastreia **quatro estoques acoplados** em cada passo anual $t \in \{2027,\dots,2036\}$:
1. **`DBGG_t`**, `DVR_t`, **`Ativos_Financeiros_t`** (incluindo Reservas) e **`DLSP_t ≡ DBGG_t + DVR_t − Ativos_Financeiros_t`**.
2. **Prova de integridade:** migrar compromissadas para DVR (`d_dvr_step`) reduz `DBGG_t`, eleva `DVR_t` no mesmo valor e **cancela exatamente (`0,00 p.p.`) na `DLSP_t`**, com os juros reais do DVR continuando a onerar o setor público consolidado. Vender excesso de reservas (`venda_res_t`) abate `DBGG_t` e reduz `Ativos_t` igualmente no dia zero (`ΔDLSP_0 = 0`), mas reduz o *carry cost* líquido anualmente a partir dali. Já alienações de imóveis SPU/concessões (ativos **reais** fora da DLSP financeira) abatem **ambas** (`DBGG` e `DLSP`).
3. **Restrição externa fixa (`US10Y = 4,75%`, `r_eua = 2,25%`):** transmissão calibrada pelo Estudo 10 (`b_juro_eua = 0,6475`, `Resíduo Brasil_0 = +4,05 p.p.`), piso de paridade emergente (`r_star ≥ r_eua + 1,25 p.p.`) e **10.000 trajetórias Monte Carlo correlacionadas** via Cholesky (choques AR(1) de Fed, câmbio/risco, crescimento `g`, inflação e fator de risco de execução congressual centrado em `0,94`, dp `0,09`, com *Common Random Numbers*).

| Parâmetro Estrutural Disputado | Lente `SFC` (Pós-Keynesiana) | Lente `EMP` (Âncora Empírica Estudo 10) | Lente `NK` (Novo-Keynesiana) |
| :--- | :---: | :---: | :---: |
| Prêmio de dívida (`phi_d` por +1 p.p. DLSP / convexidade >105%) | `0,025` / `0,010` | **`0,052` / `0,022`** | `0,075` / `0,032` |
| Bônus de credibilidade fiscal estrutural (`cred_prim_cut`) | `0,45 p.p.` | **`0,88 p.p.`** | `1,45 p.p.` |
| Regra de Taylor (`phi_pi`) / Repasse cambial (`el_fx_pi`) | `0,80` / `0,050` | **`1,15` / `0,075`** | `1,55` / `0,100` |
| Multiplicadores fiscais (`Obras GND 4` / `Custeio` / `Renúncias-Topo`) | `1,40` / `0,70` / `0,28` | **`1,05` / `0,48` / `0,36`** | `0,75` / `0,35` / `0,46` |
| Sensibilidade PIB–juro (`eta_y_r`) / Kaldor-Verdoorn (`kv_ptf`) | `0,16` / `1,15` | **`0,22` / `1,00`** | `0,28` / `0,92` |
| Restrição externa (`ext_drag`) / Assimetria pleno emprego `5,1%` | `0,08` / `0,04` | **`0,18` / `0,12`** | `0,25` / `0,18` |

### 3.2 Resultados Completos — Lente Principal `EMP` (Âncora Empírica, Mediana e Banda `P10–P90` em `2036`)

| Cenário (`US10Y = 4,75%` fixo em todos) | DBGG 2036 Med (`P10–P90`) | **DLSP 2036 Med (`P10–P90`)** | Juro Real Efet. 2036 | Conta Juros 2036 (% PIB) | PIB 2036 vs. Inércia | Renda 40% vs. Inércia | IPCA 2036 | `P(DBGG ≤85%)` | `P(DLSP ≤70%)` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`C0`. Inércia (Fed Alto 4,75%)** | `154,13%` (`137,8–172,6`) | **`136,69%`** (`124,7–149,8`) | `9,50%` | `18,08%` | `0,00%` | `0,00%` | `4,40%` | `0,0%` | `0,0%` |
| **`A1`. Gestão Dívida (LFT→25%+DVR 6%)** | `138,92%` (`125,3–154,1`) | **`126,97%`** (`117,2–137,2`) | `7,97%` | `14,83%` | `+1,03%` | `+1,28%` | `4,18%` | `0,0%` | `0,0%` |
| **`A2`. Cresc. `g` (CBS/IBS+PTF+Obras)** | `147,11%` (`131,7–164,7`) | **`131,43%`** (`119,8–144,0`) | `9,26%` | `16,83%` | `+6,54%` | `+7,94%` | `4,21%` | `0,0%` | `0,0%` |
| **`A3`. Renúncias (-30%) + Progressiv.** | `122,32%` (`108,8–138,0`) | **`106,66%`** (`96,5–118,0`) | `7,55%` | `11,68%` | `+1,88%` | `+3,34%` | `3,55%` | `0,0%` | `0,0%` |
| **`A4`. Eficiência + Supersalários** | `139,16%` (`124,3–156,0`) | **`122,81%`** (`111,7–134,9`) | `8,59%` | `14,88%` | `+0,84%` | `+0,91%` | `3,94%` | `0,0%` | `0,0%` |
| **`A5`. Gestão Ativos (ARA+PGFN+SPU)** | `136,75%` (`122,1–153,5`) | **`122,91%`** (`111,7–135,1`) | `8,72%` | `14,87%` | `+1,78%` | `+2,25%` | `3,97%` | `0,0%` | `0,0%` |
| **`A6`. Repressão / Inflação Surpresa** | **`245,86%`** (`226,8–263,9`) | **`224,14%`** (`207,7–239,4`) | **`13,99%`** | **`45,44%`** | **`-12,85%`** | **`-32,36%`** | **`9,00%`** | `0,0%` | `0,0%` |
| **`A7`. Quebra Resíduo Brasil (+4,05→1,5)** | `119,84%` (`107,1–134,8`) | **`105,51%`** (`96,0–116,1`) | `6,05%` | `9,87%` | `+7,30%` | `+8,11%` | `3,56%` | `0,0%` | `0,0%` |
| **`P1`. Pacto Fiscal-Ortodoxo** | `93,63%` (`82,3–106,5`) | **`83,43%`** (`74,5–93,2`) | `5,52%` | `7,17%` | `+8,80%` | `+9,78%` | `3,05%` | `16,7%` | `2,4%` |
| **`P2`. Pacto Produtivo-Heterodoxo** | `96,80%` (`86,0–109,0`) | **`88,93%`** (`80,7–97,9`) | `5,42%` | `7,56%` | `+14,04%` | `+17,32%` | `3,14%` | `7,9%` | `0,1%` |
| **`P3`. Pacto Estrutural Completo** | **`67,65%`** (`57,8–79,5`) | **`62,07%`** (`54,1–71,4`) | **`3,82%`** | **`4,33%`** | **`+18,36%`** | **`+21,28%`** | **`2,98%`** | **`96,9%`** | **`86,6%`** |

### 3.3 Comparação Simétrica Entre as 3 Escolas (`SFC` vs. `EMP` vs. `NK`) — Onde Divergem e Onde Convergem

| Cenário-Chave | `DLSP 2036` (`SFC` / `EMP` / `NK`) | `DBGG 2036` (`SFC` / `EMP` / `NK`) | `PIB vs. Inércia` (`SFC` / `EMP` / `NK`) | `Renda 40%` (`SFC` / `EMP` / `NK`) | `P(DLSP ≤ 70%)` (`SFC` / `EMP` / `NK`) | Diagnóstico de Convergência |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`C0`. Inércia** | `124,8` / `136,7` / `153,8%` | `141,5` / `154,1` / `172,3%` | `0,0` / `0,0` / `0,0%` | `0,0` / `0,0` / `0,0%` | `0%` / `0%` / `0%` | **Consenso negativo:** trajetória explosiva sob Fed alto. |
| **`A1`. Gestão Dívida** | `119,8` / `127,0` / `137,0%` | `131,3` / `138,9` / `149,8%` | `+0,5` / `+1,0` / `+1,9%` | `+0,6` / `+1,3` / `+2,3%` | `0%` / `0%` / `0%` | **Alerta contábil:** `~5,0 p.p.` da queda de DBGG é DVR neutro; ganho real é blindagem. |
| **`A2`. Crescimento `g`** | `117,7` / `131,4` / `151,8%` | `132,3` / `147,1` / `169,1%` | `+7,9` / `+6,5` / `+5,3%` | `+9,6` / `+7,9` / `+6,3%` | `0%` / `0%` / `0%` | **Tensão escolar:** SFC premia Kaldor-Verdoorn; NK penaliza obras sem financiamento. |
| **`A6`. Repressão Inf.** | `178,2` / `224,1` / `261,8%` | `198,5` / `245,9` / `285,2%` | `-9,5` / `-12,9` / `-14,8%` | `-27,3` / `-32,4` / `-36,4%` | `0%` / `0%` / `0%` | **Rejeição unânime:** destrói solvência, PIB e renda dos mais pobres nas 3 lentes. |
| **`P1`. Pacto Ortodoxo** | `84,6` / `83,4` / `80,3%` | `94,9` / `93,6` / `90,4%` | `+5,9` / `+8,8` / `+14,1%` | `+6,3` / `+9,8` / `+15,9%` | `0,5%` / `2,4%` / `11,4%` | **Divergência no PIB:** NK premia queda de juros; SFC vê baixo dinamismo sem obras. |
| **`P2`. Pacto Heterodoxo**| `86,2` / `88,9` / `90,9%` | `93,9` / `96,8` / `99,0%` | `+12,8` / `+14,0` / `+17,4%` | `+15,9` / `+17,3` / `+21,1%` | `0,1%` / `0,1%` / `0,3%` | **Trade-off claro:** forte PIB/Renda 40%, mas sem `A4`/`A5` a DLSP não baixa de `85%`. |
| **`P3`. Pacto Estrutural**| **`63,9` / `62,1` / `59,1%`** | **`69,5` / `67,7` / `64,7%`** | **`+15,1` / `+18,4` / `+24,4%`** | **`+17,6` / `+21,3` / `+27,9%`** | **`83,5%` / `86,6%` / `91,2%`** | **CONVERGÊNCIA ROBUSTA:** derruba DBGG, DLSP e juros e acelera PIB/Renda nas 3 lentes! |

**Observação crucial sobre `A1` (`DVR 6% PIB` + desindexação de LFTs):** em `A1`, o estoque de `DVR_2036` chega a `5,05%` PIB em `EMP` (diluído pelo crescimento real sobre os `6,0%` migrados). Por isso, a queda aparente de `DBGG` frente à Inércia é `-15,21 p.p.` (`154,13% → 138,92%`), mas a queda real de `DLSP` é `-9,72 p.p.` (`136,69% → 126,97%`) — proveniente da **redução real de LFTs e alongamento** (que reduz o custo efetivo e o risco de rolagem sob choques do Fed, estreitando a banda `P90 − P10` da conta de juros de `7,36 p.p.` em C0 para `5,29 p.p.` em A1!), e **não** do DVR!

---

## 4. Bloco 4 — Fronteira de Pareto Multi-Objetivo e Dose Mínima Eficaz (`DME`) sob Fed Alto (`3.296` Combinações)

**Camada: Otimização Multi-Objetivo sobre Modelos Estruturais (`SFC`, `NK`, `EMP`).**  
Arquivo completo: [`resultados/bloco4_fronteira_pareto_fed_alto.csv`](resultados/bloco4_fronteira_pareto_fed_alto.csv).

Foram avaliadas **`3.296` combinações factíveis** (`1.296` do grid fatorial estruturado + `2.000` amostras LHS determinísticas em `[0,1]⁶`, excluindo `A6`) sob `US10Y = 4,75%` nas 3 lentes (`9.888` simulações, erro contábil máximo `7,11 × 10⁻¹⁴`). O **Índice de Custo Político Agregado (`0–100`)** atribui pesos explícitos conforme a fricção legislativa documentada na Etapa 1: `A3 (Renúncias/Prog.) = 25`, `A4 (Eficiência/Gasto) = 22`, `A7 (Resíduo Brasil) = 18`, `A2 (PTF/Obras) = 15`, `A1 (LFT/DVR) = 10`, `A5 (Ativos/ARA) = 10`.

### 4.1 Fronteira de Pareto Não-Dominada (`336` Viáveis com `IPCA ≤ 3,8%` e `DLSP_max_escolas ≤ 75%` → `4` Pontos Ótimos)

| `comb_id` | Perfil Pareto | `A1` | `A2` | `A3` | `A4` | `A5` | `A7` | Custo Pol. | `DBGG EMP` | `DLSP EMP` | `DLSP Max 3L` | `PIB EMP` | `Renda40 EMP` | `IPCA EMP` |
| :-: | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`432`** | **Menor DLSP (`EMP`)** | `0,0` | `1,0` | `1,0` | `1,0` | `1,0` | `1,0` | `90,0` | `66,93%` | **`57,38%`** | `59,60%` | `+18,94%` | `+21,51%` | `2,96%` |
| **`864`** | **Intermediário Dívida/PIB** | `0,5` | `1,0` | `1,0` | `1,0` | `1,0` | `1,0` | `95,0` | `64,82%` | `57,54%` | `59,74%` | `+19,26%` | `+21,84%` | `2,99%` |
| **`1287`** | **Maior Renda 40% (e menor custo na fronteira)** | `1,0` | `1,0` | `1,0` | `0,5` | `1,0` | `1,0` | `89,0` | `67,19%` | `62,15%` | `63,54%` | `+19,38%` | **`+22,23%`** | `2,98%` |
| **`1296`** | **Maior PIB (`EMP`) e Menor DBGG** | `1,0` | `1,0` | `1,0` | `1,0` | `1,0` | `1,0` | `100,0` | **`62,89%`** | `57,85%` | `59,93%` | **`+19,53%`** | `+22,11%` | `3,01%` |

*Insight econômico sutil capturado pelo modelo:* na comparação determinística sem choques (`432` vs. `1296`), `A1 = 1,0` reduz a `DBGG` em `-4,04 p.p.` (via DVR) e eleva o `PIB` em `+0,59 p.p.` (potência monetária), mas eleva ligeiramente a `DLSP` determinística em `+0,47 p.p.` (`57,38% → 57,85%`) porque alongar prefixados **durante uma trajetória de queda de juros** tem um pequeno custo de seguro de transição — exatamente o trade-off real enfrentado pelo Tesouro Nacional ao migrar de LFTs para prefixados!

### 4.2 Dose Mínima Eficaz (`DME`) — Robustez Simultânea nas 3 Lentes (`106` Candidatos Estritos)

Critério estrito simultâneo nas 3 escolas (`SFC`, `NK` e `EMP`): `DLSP_2036 ≤ 70,0%`, `DBGG_2036 ≤ 80,0%`, `PIB_2036 ≥ +7,0%`, `Renda 40% ≥ +6,0%` e `IPCA_2036 ≤ 3,8%`.

| Rank | `comb_id` | `A1` | `A2` | `A3` | `A4` | `A5` | `A7` | **Custo Pol. (0–100)** | `DBGG` (`SFC`/`EMP`/`NK`) | **`DLSP` (`SFC`/`EMP`/`NK`)** | `PIB vs. In.` (`SFC`/`EMP`/`NK`) | `Renda 40%` (`SFC`/`EMP`/`NK`) |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :---: | :---: | :---: | :---: | :---: |
| **1 (DME)** | **`198`** | `0,00` | **`0,40`** | **`1,00`** | `0,00` | **`1,00`** | **`1,00`** | **`59,00`** | `79,9` / `78,3` / `74,9%` | **`69,5` / `67,9` / `64,7%`** | `+10,6` / `+13,9` / `+20,0%` | `+12,4` / `+16,0` / `+22,8%` |
| 2 | `99` | `0,00` | `0,00` | `1,00` | `0,50` | `1,00` | `1,00` | `64,00` | `78,3` / `74,3` / `69,1%` | `67,2` / `63,4` / `58,4%` | `+7,0` / `+11,4` / `+18,3%` | `+7,8` / `+12,6` / `+20,2%` |
| 3 | `630` | `0,50` | `0,40` | `1,00` | `0,00` | `1,00` | `1,00` | `64,00` | `77,6` / `75,8` / `72,3%` | `69,5` / `67,8` / `64,4%` | `+10,8` / `+14,3` / `+20,6%` | `+12,6` / `+16,4` / `+23,3%` |
| 4 | `306` | `0,00` | `0,75` | `1,00` | `0,00` | `1,00` | `1,00` | `64,25` | `78,0` / `77,4` / `74,9%` | `68,0` / `67,4` / `65,1%` | `+13,7` / `+16,5` / `+22,2%` | `+16,1` / `+19,1` / `+25,4%` |
| 5 (contínua)| `2945` | `0,30` | `0,21` | `0,99` | `0,52` | `0,81` | `0,93` | `67,20` | `79,1` / `75,9` / `70,8%` | `69,2` / `66,1` / `61,3%` | `+8,3` / `+12,3` / `+19,0%` | `+9,4` / `+13,8` / `+21,3%` |

**Lição estratégica da DME (`comb_id = 198`, custo político `59,0/100`):**
- O "núcleo duro" que aparece em **100% das soluções de menor custo político** (tanto discretas quanto contínuas) é composto por **três pilares estruturais**: **(i) `A3` (revisão de renúncias tributárias + progressividade)**, **(ii) `A7` (quebra do *Resíduo Brasil*)** e **(iii) `A5` (gestão prudencial de ativos: excedente ARA + PGFN + concessões/outorgas/SPU)** — complementados por **`A2` moderado (`40%`, implantação da Reforma Tributária CBS/IBS + obras seletivas)** para garantir crescimento `> +10%` e `Renda 40% > +12%` em todas as lentes.
- **Ressalva crítica da auditoria probabilística (Agente 3, `N = 10.000` MC):** como o gerador estocástico inclui risco de execução política (média `0,94`, ou `-6%` de entrega média), a **`DME` determinística (`comb_id = 198`)** entrega probabilidade real `P(DLSP ≤ 70%)` de **`43,1%` em `EMP`** (`35,2%` em `SFC`; `56,4%` em `NK`, com mediana de `DLSP = 71,3%` em `EMP`), e `comb_id = 630` / `2945` ficam em `44,5%` / `51,7%` (`EMP`). Ou seja, a DME é o **piso mínimo determinístico**, mas sob choques externos e risco congressual exige margem de segurança ampliada (como em `P3`, que alcança **`86,6%`** em `EMP`).

---

## 5. Limitações Metodológicas, Premissas Críticas e Trade-Offs

1. **Correlação vs. Causalidade no Bloco 1:** a decomposição internacional é uma **identidade contábil ex-post**, não uma identificação causal. Em muitos episódios (`CAN`, `SWE`, `BRA`), superávits primários, ciclos de commodities e reformas institucionais ocorreram simultaneamente; o termo `SFA` captura tanto reestruturações quanto capitalizações de estatais e variações cambiais.
2. **Aproximação da Estrutura da DBGG no Bloco 2:** aplicamos a composição oficial da DPMFi/DPF (`51,5%` LFT, `23,5%` NTN-B, `21,0%` Pré, `4,0%` Câmbio) sobre a parcela da DBGG líquida do passivo remunerado do BCB (`73,92%` PIB), capturando o desconto estrutural de dívidas contratuais/subnacionais pelo parâmetro auditado `custo_impl_ajuste_dbgg = 0,85 p.p.` no Bloco 3. Mudanças abruptas na curva de juros podem alterar a proporção de emissões de prefixados pelo Tesouro.
3. **Condicionalidade das Simulações (Blocos 3 e 4):** os resultados não são previsões incondicionais, mas **projeções condicionais às premissas estruturais declaradas** sob o regime de `US10Y = 4,75%`. Em particular:
   - Se a reforma do *Resíduo Brasil* (`A7`) falhar por bloqueio institucional/judicial, o custo da dívida permanece `1,5–2,5 p.p.` mais alto e a estabilização da `DLSP ≤ 70%` exigirá esforço primário adicional (`A3 + A4`) politicamente muito mais severo;
   - A venda do excedente de reservas (`A5`, `2,70%` PIB) assume execução gradual em 3 anos, 100% vinculada ao abatimento de dívida e **sem violar o piso de `100%` ARA**; caso utilizada para gasto corrente, anunciada antes de superávit primário crível ou acima do limite ARA, o risco cambial/prêmio soberano pode anular a economia de *carry*. Da mesma forma, o fluxo anual de `0,30%` PIB/ano em `A5` (`SPU + Concessões`) depende majoritariamente de **outorgas/concessões plurianuais de infraestrutura e petróleo**, já que imóveis urbanos ociosos da SPU isoladamente rendem apenas `~0,1%–0,3%` PIB acumulados em vários anos e sofrem risco de *fire-sale*;
   - **Testes de estresse pós-auditoria (Agente 3, `03_parecer_critico.md`):** (i) `P3` **sem `A7`** (Resíduo Brasil intacto) derruba `P(DLSP ≤ 70%)` de `86,6%` para **`7,1%`** (`EMP`); (ii) `P3` com metade de `A3` (`-15%` DGT) e metade de `A7` derruba `P(DLSP ≤ 70%)` para **`4,3%`** (`EMP`), pois cortar `30%` do DGT total exige cortar `~70%` da parcela não-blindada (já que Simples, Agro, Entidades, ZFM, Trabalhador e Medicamentos somam `57,5%` do estoque); (iii) em `A6` (Repressão Financeira), o contrafactual extremo de Reinhart & Sbrancia (2015) só reduziria a dívida aritmeticamente mediante fechamento da conta de capitais + conversão compulsória de LFTs/NTN-Bs — equivalente a um *default* interno de custo institucional proibitivo no Brasil;
   - Os pesos do Índice de Custo Político (`0–100`) são normativos/transparentes; alterar os pesos relativos entre `A3` (renúncias) e `A4` (gastos) desloca a DME ao longo do conjunto de `106` combinações viáveis (`comb_id = 198` vs. `comb_id = 99` vs. `comb_id = 2945`), mas **não altera a conclusão central de que `A3 + A7` são indispensáveis**.

---

## 6. Arquivos Gerados e Reprodutibilidade

Comando de reprodução integral (`100%` offline, `SEED = 202511`):
```powershell
C:\Users\reina\AppData\Local\Python\bin\python.exe c:\Users\reina\brasil_economia\estudos\11_alternativas_reducao_divida_pib_sem_cortar_selic\scripts\rodar_estudo11_alternativas_divida.py
```

Artefatos auditados gerados em `estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/`:
1. [`bloco1_episodios_desalavancagem_internacional.csv`](resultados/bloco1_episodios_desalavancagem_internacional.csv) — 18 episódios (`1995–2025`, 24 países únicos), decomposição exata (erro `≤ 2,84e-14`) e flags de cautela.
2. [`bloco2_auditoria_balanco_brasil_2026.csv`](resultados/bloco2_auditoria_balanco_brasil_2026.csv) — 13 linhas de auditoria (pass-through Selic BR/OCDE/MEX, teste inflação surpresa, DVR, reservas/ARA, DGT, PGFN, supersalários, SPU).
3. [`bloco3_simulacao_7alternativas_fed_alto.csv`](resultados/bloco3_simulacao_7alternativas_fed_alto.csv) — 33 linhas (`11` cenários × `3` lentes, `10.000` sorteios MC cada, medianas, `P10`, `P90` e probabilidades).
4. [`bloco4_fronteira_pareto_fed_alto.csv`](resultados/bloco4_fronteira_pareto_fed_alto.csv) — `3.296` combinações avaliadas nas 3 lentes com indicadores `eh_pareto` (`4` pontos) e `eh_dme` (`comb_id = 198`).
5. [`resultados_estudo11.json`](resultados/resultados_estudo11.json) — consolidação integral estruturada com metadados, tempos em ms e parecer CPU vs. GPU/Colab.
