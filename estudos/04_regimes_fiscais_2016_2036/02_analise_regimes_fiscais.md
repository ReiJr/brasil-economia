# Estudo 04 — Contrafactuais dos Regimes Fiscais Brasileiros (`2016–2026`) e Projeção da PEC 26/2026 / EC 143/2026 (`2027–2036`)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — pronto para auditoria crítica pelo Agente 3 (Revisor Crítico)  
**Script reproduzível:** [`estudos/04_regimes_fiscais_2016_2036/scripts/simular_regimes_fiscais.py`](scripts/simular_regimes_fiscais.py) (`SEED = 202504`, 100% offline, tempo `477 ms`)  
**Outputs auditáveis:** [`resultados/resultados_estudo04.json`](resultados/resultados_estudo04.json), 7 CSVs em `resultados/` e painel visual interativo autocontido [`resultados/painel_visual_estudo04.html`](resultados/painel_visual_estudo04.html).

> **Conformidade com o `PROTOCOLO_METODOLOGICO.md`:**  
> 1. Todos os dados históricos (`2015–2026_12m_out`) vêm exclusivamente do painel auditado pelo Agente 1 (`dados/processed/painel_regimes_fiscais_rtn_2015_2026.csv`, valores reais em **R$ bilhões constantes de Out/2026** pelo IPCA oficial do Tesouro Nacional, com erro contábil máximo `R$ 0,000000 mi`).  
> 2. **Simetria Estrita de Escolas:** Todo contrafactual histórico (Blocos 2 e 3) e toda projeção prospectiva (Bloco 4) é executada simultaneamente sob dois fechamentos rivais explícitos: **Modelo A (Pós-Keynesiano / SFC)** e **Modelo B (Novo-Keynesiano estilo BCB)**, acompanhados de estimativa distributiva transparente sobre a **renda dos 40% mais pobres** e do **risco operacional de *shutdown* / asfixia das discricionárias**.

---

## Parâmetros Explícitos dos Dois Fechamentos Teóricos Rivais

| Parâmetro Estrutural | Modelo A (Pós-Keynesiano / SFC) | Modelo B (Novo-Keynesiano / BCB) | Mecanismo Econômico |
| :--- | :---: | :---: | :--- |
| Multiplicador `GND 4` / Transferências / Custeio | `1,55` / `1,30` / `0,85` | `0,85` / `0,65` / `0,45` | Impacto de curto prazo da composição do gasto sobre o hiato do produto |
| Multiplicador de Receita (renúncias / CIDE) | `-0,55` | `-0,45` | Impacto contracionista menor por incidir sobre rendas/lucros com menor MPC |
| Prêmio de Risco Fiscal ($\phi_d$ / $\phi_{\text{prim}}$) | `0,03` / `0,05` | `0,16` / `0,35` | Sensibilidade do juro neutro $r^*$ à DBGG e ao impulso primário |
| Regra de Taylor ($\phi_\pi$) / Phillips ($\kappa_\pi$) | `0,45` / `0,14` | `1,65` / `0,26` | Intensidade da resposta monetária à inflação e desancoragem de expectativas |
| Elasticidade-juros da FBKF ($\eta_r$) / *Crowding-in* `GND 4` | `0,18` / `0,45` | `0,30` / `0,15` | Canal financeiro de juros vs. atração de investimento privado por obras públicas |
| Histerese no PIB Potencial / Ganho Potencial `GND 4` | `0,14` / `0,28` | `0,04` / `0,18` | Cicatriz de recessões sobre oferta potencial (Fatás-Summers) |
| Estabilizador Automático da Receita ($\tau$) | `0,28` | `0,28` | Mesmo estabilizador contábil e mesma identidade exata da DBGG nos dois modelos |

---

## Bloco 1 — O Que REALMENTE Aconteceu no Brasil (`2016–2026`) por Regime Fiscal

*Fonte empírica pura (sem simulação): `resultados/bloco1_regimes_realizados_2017_2026.csv` e `painel_regimes_fiscais_rtn_2015_2026.csv`.*

| Subperíodo / Regime Fiscal Real | Rec. Líq. (% PIB) | Desp. Prim. (% PIB / R$ bi) | Obrig. (% Desp.) | Discric. (R$ bi) | Custeio Adm. (R$ bi) | Inv. `GND 4` (% PIB / R$ bi) | Prim. RTN (% PIB) | Prim. BCB (% PIB) | Juros Nom. BCB (% PIB) | DBGG Fim (% PIB) | PIB Real Méd. (%) | FBKF Méd. (% PIB) | Juro Real Méd. (%) | Desocup. Fim (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2017–2019** (EC 95 Pré-COVID) | 17,79 | 19,42 (`2.078,2`) | 89,96 | 208,2 | 70,4 | 0,56 (`59,6`) | -1,63 | -1,36 | 5,49 | **74,44** | +1,44 | 15,04 | 3,65 | 12,03 |
| **2020–2022** (EC 95 Pand. + Waivers) | 17,25 | 20,48 (`2.370,8`) | 92,78 | 166,5 | 62,4 | **0,45** (`51,9`) | -3,23 | -2,42 | 4,97 | **71,68** | +1,50 | 17,43 | -0,19 | 9,51 |
| **2023** (EC 126 PEC Transição) | 17,38 | 19,46 (`2.460,6`) | 91,39 | 211,3 | 65,8 | 0,54 (`67,7`) | -2,09 | -2,28 | 6,56 | **73,83** | +3,24 | 16,41 | 8,04 | 8,04 |
| **2024–2026_12m_out** (LC 200 Arcab.) | **18,51** | 18,89 (`2.532,4`) | 91,38 | 218,2 | 71,8 | 0,54 (`71,8`) | **-0,37** | **-0,45** | **8,32** | **83,70** | +2,57 | 16,60 | **8,21** | **5,10** |

**Quatro fatos empíricos irrefutáveis do período `2016–2026`:**
1. **EC 95 Pré-COVID (`2017–2019`):** conteve o gasto real perto de `R$ 2.078 bi` e reduziu o déficit primário RTN (`-2,57%` em 2016 → `-1,29%` em 2019), mas comprimiu o investimento público `GND 4` (`0,77% → 0,51%` PIB) e conviveu com crescimento fraco (`1,44% a.a.`), FBKF no piso (`15,0%`) e desemprego acima de `12%`.
2. **Pandemia + Waivers (`2020–2022`):** em `2020`, `R$ 616,2 bi` (`5,65%` PIB) em créditos extraordinários levaram a DBGG a `86,94%`, mas o choque inflacionário + juro real negativo (`-5,11%` em 2021) + retorno a superávit primário em 2022 derrubaram a DBGG para `71,68%`, ao custo do piso histórico do `GND 4` (`0,40%` PIB em 2021–2022) e do custeio administrativo (`0,51%` PIB).
3. **PEC da Transição (`2023`):** a despesa primária real saltou **`+R$ 272,4 bi` (`+12,45%`)** de `R$ 2.188,2 bi` (2022) para `R$ 2.460,6 bi` (2023), mas **`+R$ 103,0 bi`** desse salto foi a **quitação única de precatórios represados** das ECs 113–114 (`R$ 70,8 bi → R$ 173,8 bi`). Excluindo esses precatórios extraordinários, a expansão recorrente foi de **`+7,74%` reais (`R$ 2.357,6 bi`)**, liderada por Bolsa Família (`+R$ 85,8 bi`), RGPS (`+R$ 75,7 bi`), `GND 4` (`+R$ 18,7 bi`, `+38,3%`) e BPC (`+R$ 11,8 bi`), compensada parcialmente pela saída de `-R$ 53,6 bi` em créditos extraordinários.
4. **O Paradoxo do Arcabouço Fiscal (`LC 200/2023`, `2024–2026_12m_out`):** em `2026_12m_out`, o déficit primário RTN encolheu para apenas **`-0,27%` PIB** (com receita líquida recorde de **`18,88%` PIB**), o desemprego atingiu o piso histórico (`5,10%`) e a informalidade recuou (`37,50%`). **Contudo, a DBGG saltou de `73,83%` (2023) e `78,64%` (2025) para `83,70%` (out/2026)** porque: (i) a conta de **juros nominais consolidados disparou para `8,99%` PIB** sob juro real acima de `9%`; e (ii) as despesas obrigatórias mantiveram forte expansão real (`BPC/LOAS` saltou **`+55,9%` reais** de `R$ 89,6 bi` em 2021 para `R$ 139,6 bi` em 2026; `RGPS` subiu **`+R$ 179,0 bi`** e `Fundeb` **`+R$ 38,7 bi`** no mesmo período), levando a despesa primária total a crescer `+3,37%` em 2025 e `+4,03%` em `2026_12m_out`.

---

## Bloco 2 — Contrafactual 1: Extrapolação da EC 95/2016 (`2016–2026`) — "E se o Teto Tivesse Sido Mantido Rigidamente?"

### 2.1 Aritmética da Compressão das Discricionárias e Ano do *Shutdown* Operacional
*Fonte: `resultados/bloco2_ec95_compressao_shutdown.csv`. Teto congelado em `0%` real a partir de 2016 (`R$ 2.054,5 bi` de Out/2026) somado apenas à exceção constitucional original do aumento do Fundeb (`+R$ 45,3 bi` até 2026 → `R$ 2.099,8 bi`). Limiar de **shutdown operacional** = discricionárias abaixo de `R$ 80 bi` (soma mínima de custeio adm. + saúde/educação discricionária).*

| Ano | Teto EC 95 c/ Fundeb (R$ bi) | Desp. Realizada (R$ bi) | Corte Exigido vs. Real (R$ bi) | Discric. Realizada (R$ bi) | Sobra Discric. c/ Obrig. (sem extraord.) | Sobra Discric. **mesmo SEM Bolsa Fam. ampliado** | *Shutdown* Operacional? |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2017** | 2.054,5 | 2.032,8 | 0,0 | 186,0 | +208,9 | +208,9 | Não |
| **2019** | 2.055,0 | 2.129,0 | 73,9 | 241,0 | +172,0 | +172,0 | Não |
| **2020** | 2.054,5 | 2.790,9 | **736,5** | 154,6 | **+34,3** *(-581,8 c/ obrig. totais)* | **+34,3** | **SIM (colapso)** |
| **2021** | 2.061,0 | 2.133,2 | 72,2 | 161,7 | +244,1 *(s/ créd. extra)* | +244,1 | Não |
| **2022** | 2.071,8 | 2.188,2 | 116,4 | 183,3 | +123,7 | +181,7 | Aperto agudo |
| **2023** | 2.075,4 | 2.460,6 | 385,2 | 211,3 | **-67,7** *(negativo!)* | **+76,0** | **SIM (2023)** |
| **2024** | 2.084,7 | 2.443,6 | 358,9 | 203,2 | **-127,5** | **+10,1** | **SIM (2024)** |
| **2025** | 2.095,1 | 2.525,9 | 430,8 | 215,6 | **-208,6** | **-90,3** *(negativo!)* | **SIM (inviável)** |
| **2026** | 2.099,8 | 2.627,7 | **528,0** | 235,9 | **-262,3** | **-151,9** *(negativo!)* | **SIM (inviável)** |

**Conclusão aritmética irrefutável:** Manter a EC 95/2016 rigidamente até 2026 **sem uma segunda reforma estrutural nas despesas obrigatórias** (RGPS, BPC/LOAS e desvinculações) era **matematicamente impossível sem paralisação (*shutdown*) da máquina federal**: com o Bolsa Família ampliado, as discricionárias zerariam já em **2023 (`-R$ 67,7 bi`)**; e **mesmo cancelando integralmente o Auxílio Brasil / Bolsa Família ampliado** (voltando ao nível real de 2019 = `R$ 48,7 bi`), o crescimento orgânico de RGPS + BPC + Sentenças levaria as discricionárias a **`R$ 10,1 bi` em 2024** e **`-R$ 90,3 bi` em 2025**!

### 2.2 Resultados Macro e Distributivos das Variantes 2A e 2B (Modelo A SFC vs. Modelo B NK)
*Fonte: `resultados/bloco2_contrafactual_ec95_sfc_vs_nk.csv`.*

| Variante & Marco | Modelo | Δ PIB vs. Real (%) | PIB Real no Ano (%) | FBKF (% PIB) vs. Real | IPCA (%) vs. Real | Juro Real (%) vs. Real | Primário RTN (% PIB) | DBGG (% PIB) vs. Real (`Δ p.p.`) | **Δ Renda 40% Pobres (%)** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2A: EC 95 s/ Orç. Guerra (`2020`)** | **A (SFC)** | **-5,25%** | -7,82 *(vs -3,28)* | 15,60 *(16,56)* | 3,87 *(4,52)* | -2,57 *(-1,69)* | -3,53 *(-9,77)* | 83,28 *(86,94; **-3,66**)* | **-26,61%** |
| **2A: EC 95 s/ Orç. Guerra (`2020`)** | **B (NK)** | **-2,70%** | -5,61 *(vs -3,28)* | 16,90 *(16,56)* | 3,81 *(4,52)* | -5,17 *(-1,69)* | -3,28 *(-9,77)* | 78,66 *(86,94; **-8,28**)* | **-24,42%** |
| **2A: EC 95 Rígida Absoluta (`2026`)** | **A (SFC)** | **-6,60%** | +0,99 *(vs +2,01)* | 15,34 *(16,22)* | 3,80 *(4,63)* | 8,34 *(9,18)* | +2,93 *(-0,27)* | **64,96** *(83,70; **-18,74**)* | **-10,52%** |
| **2A: EC 95 Rígida Absoluta (`2026`)** | **B (NK)** | **+0,77%** | +2,37 *(vs +2,01)* | **17,86** *(16,22)* | 3,34 *(4,63)* | **3,18** *(9,18)* | +3,65 *(-0,27)* | **41,75** *(83,70; **-41,95**)* | **-4,09%** |
| **2B: EC 95 Pós-2020 (`2026`)** | **A (SFC)** | **-5,38%** | +0,95 *(vs +2,01)* | 15,30 *(16,22)* | 3,87 *(4,63)* | 8,51 *(9,18)* | +3,05 *(-0,27)* | **72,64** *(83,70; **-11,06**)* | **-9,51%** |
| **2B: EC 95 Pós-2020 (`2026`)** | **B (NK)** | **-0,58%** | +2,19 *(vs +2,01)* | **17,20** *(16,22)* | 3,72 *(4,63)* | **4,60** *(9,18)* | +3,52 *(-0,27)* | **59,64** *(83,70; **-24,06**)* | **-5,38%** |

**Onde SFC e NK concordam vs. divergem no Bloco 2:**
- **Convergência forte:** (i) Em **2020**, sem o Orçamento de Guerra (`2A`), **ambos os modelos** projetam choque social catastrófico nos 40% mais pobres (**`-24,4%` a `-26,6%`**) e recessão muito mais funda (`-5,6%` a `-7,8%` vs. `-3,28%` realizado); (ii) Em **2026**, sob retorno rígido ao teto pós-pandemia (`2B`), **ambos** projetam DBGG substancialmente menor (`59,6%` no NK; `72,6%` no SFC vs. `83,7%` realizado) **E ambos** projetam perda permanente de renda real dos 40% mais pobres (`-5,4%` a `-9,5%`) e *shutdown* operacional sem reforma paralela das obrigatórias.
- **Divergência radical:** No **Modelo B (NK)**, o superávit de `+3,5%` PIB derruba o juro real de `9,18%` para `4,60%` (`3,18%` em `2A`), promovendo forte *crowding-in* da FBKF (`17,2%–17,9%`) que praticamente anula a perda de PIB em 2026 (`-0,58%` em `2B`; `+0,77%` em `2A`); já no **Modelo A (SFC)**, sem queda forte de juros e com multiplicador/histerese altos, o PIB acumulado de 2026 fica **`-5,4%` a `-6,6%` abaixo do realizado**!

---

## Bloco 3 — Contrafactual 2: PEC da Transição Extrapolada (`2024–2026`) vs. LC 200 Realizada

Partindo da base recorrente de 2023 (excluindo os `R$ 103,0 bi` de precatórios represados → **`R$ 2.357,6 bi`**), extrapolamos em `2024–2026` dois ritmos de expansão caso a LC 200/2023 não tivesse existido:
- **Variante 3A (`+6,0%` real a.a.):** despesa chega a `R$ 2.807,9 bi` em 2026 (`+R$ 180,2 bi` ou `+1,31%` PIB acima da LC 200 realizada);
- **Variante 3B (`+10,0%` real a.a.):** despesa chega a `R$ 3.137,9 bi` em 2026 (`+R$ 510,2 bi` ou `+3,72%` PIB acima da LC 200 realizada).

*Fonte: `resultados/bloco3_contrafactual_transicao_vs_lc200.csv`. Valores em `2026` comparados diretamente ao Realizado sob LC 200/2023 (`DBGG = 83,70%`, `Juro Real = 9,18%`, `IPCA = 4,63%`, `Primário RTN = -0,27%`, `FBKF = 16,22%`).*

| Variante (Ano `2026`) | Modelo | Excesso Gasto 2026 (R$ bi / % PIB) | Δ PIB 2026 vs. LC 200 (%) | FBKF 2026 (% PIB) | IPCA 2026 (%) | Juro Real 2026 (%) | Primário RTN 2026 (% PIB) | **DBGG 2026 (% PIB / Δ p.p.)** | Δ Renda 40% Pobres (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Realizado (LC 200/2023)** | *Observado* | `0,0` (`0,00%`) | `0,00%` | 16,22 | 4,63 | 9,18 | -0,27 | **83,70** (`0,00`) | `0,00%` |
| **3A: Transição `+6%` a.a.** | **A (SFC)** | +180,2 (`+1,31%`) | **+1,41%** | 16,77 | 4,84 | 9,38 | -1,44 | **85,32** (`+1,62`) | +4,37% |
| **3A: Transição `+6%` a.a.** | **B (NK)** | +180,2 (`+1,31%`) | +0,59% | 16,32 | 4,85 | **10,12** | -1,53 | **87,18** (`+3,48`) | +3,68% |
| **3B: Transição `+10%` a.a.** | **A (SFC)** | +510,2 (`+3,72%`) | **+3,92%** | 17,78 | 5,21 | 9,75 | -3,60 | **88,14** (`+4,44`) | +12,33% |
| **3B: Transição `+10%` a.a.** | **B (NK)** | +510,2 (`+3,72%`) | +1,68% | 16,52 | 5,24 | **11,79** | -3,82 | **93,25** (`+9,55`) | +10,41% |

**Quanto a LC 200/2023 realmente conteve?** Em comparação à continuidade da lógica expansionista da PEC da Transição (`+6%` a `+10%` reais a.a. em 2024–2026), o Arcabouço Fiscal da LC 200/2023 **evitou um déficit primário de `-1,4%` a `-3,8%` PIB em 2026**, **conteve a DBGG entre `-1,6` e `-9,6 p.p.` do PIB** (evitando que já batesse `87%–93%` PIB em 2026!) e **evitou que o juro real escalasse para `10,1%–11,8%` a.a.** (no fechamento NK), ao custo de um crescimento acumulado de `2024–2026` entre `0,6%` e `1,4%` menor frente à variante `+6%` (ou `1,7%` a `3,9%` menor frente à variante extrema `+10%`).

---

## Bloco 4 — Projeção Prospectiva (`2027–2036`, 10 Anos): O Que a PEC 26/2026 (EC 143/2026) Pode Causar?

**Ponto de partida verificado (`2026_12m_out`):** `DBGG = 83,70%` (alta de `+5,06 p.p.` sobre `78,64%` de dez/2025 → **o gatilho automático da EC 143/2026 dispara imediatamente em 2027!**), `Despesa Primária = R$ 2.627,7 bi` (`19,15%` PIB), `Receita Líquida = 18,88%` PIB, `Custeio Adm. = R$ 75,6 bi` (`0,55%` PIB), `GND 4 = R$ 75,6 bi` (`0,55%` PIB), `Juro Real = 9,18%`, `IPCA = 4,63%`.

*Fonte: `resultados/bloco4_resumo_2036_sfc_vs_nk.csv` e `resultados/bloco4_projecoes_ec143_2027_2036.csv`.*

| Cenário (`2027–2036`) | Modelo | Econ. Primária 10a vs. Base (R$ bi)* | Anos Gatilho Ativo (em 10) | Ano Estab. DBGG | Δ PIB 2036 vs. Base (%) | FBKF 2036 (% PIB) | Ind./VA 2036 (%) | Juro Real 2036 (%) | Primário RTN 2036 (% PIB) | **DBGG 2036 (% PIB / Δ p.p.)** | Custeio Adm. / `GND 4` 2036 (% PIB) | **Δ Renda 40% Pobres 2036 (%)** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base: LC 200 sem EC 143** | **A (SFC)** | `0` | 0 | Não estab. | `0,00%` | 16,08 | 13,49 | 6,37 | -0,38 | **134,56** (`0,0`) | 0,50 / 0,53 | `0,00%` |
| **Base: LC 200 sem EC 143** | **B (NK)** | `0` | 0 | Não estab. | `0,00%` | 15,06 | 12,96 | **9,71** | -0,51 | **162,51** (`0,0`) | 0,50 / 0,53 | `0,00%` |
| **4A: EC 143 Execução Plena** | **A (SFC)** | +1.535 | **10** | Não estab. | **+1,85%** | 17,09 | 14,12 | 5,32 | **+1,13** | **112,80** (`-21,8`) | **0,32**† / 0,83 | +1,10% |
| **4A: EC 143 Execução Plena** | **B (NK)** | +1.497 | **10** | Não estab. | **+2,34%** | 17,01 | 14,11 | **5,54** | **+1,12** | **112,86** (`-49,7`) | **0,32**† / 0,83 | +2,50% |
| **4B: EC 143 Parcial / Asfixia** | **A (SFC)** | +486 | **10** | Não estab. | **-2,70%** | 15,99 | 13,50 | 6,16 | -0,19 | **131,95** (`-2,6`) | **0,33**† / **0,41** | **-2,24%** |
| **4B: EC 143 Parcial / Asfixia** | **B (NK)** | +566 | **10** | Não estab. | **-2,21%** | 15,24 | 13,12 | **8,85** | -0,22 | **150,55** (`-12,0`) | **0,33**† / **0,41** | **-1,52%** |
| **4C: EC 143 + PTF & Crédito** | **A (SFC)** | +2.400 | 10 | Não estab.‡ | **+8,42%** | **18,08** | **15,01** | 5,06 | **+2,12** | **99,76** (`-34,8`) | 0,30† / **0,92** | **+6,58%** |
| **4C: EC 143 + PTF & Crédito** | **B (NK)** | +2.249 | **7** | **2033** | **+8,82%** | **18,41** | **15,20** | **3,56** | **+1,89** | **93,67** (`-68,8`) | 0,34 / **0,92** | **+8,17%** |

*\*Economia primária acumulada em 10 anos (R$ bi de Out/2026) inclui tanto o esforço fiscal direto (~R$ 0,95–1,05 tri em 4A; ~R$ 400–450 bi em 4B) quanto os efeitos endógenos de segunda ordem do crescimento do PIB sobre a receita. †Alerta operacional: custeio administrativo abaixo do piso histórico de `0,51%` PIB (`2021`). ‡Em 4C-SFC, a DBGG desacelera drasticamente (subindo apenas +0,6 p.p./ano no fim da década, chegando perto da estabilização em 99,8%).*

### 4.1 Diagnóstico Crítico dos 4 Achados do Bloco 4 (`2027–2036`)
1. **A Aritmética Implacável do Gatilho da DBGG:** Partindo de `DBGG = 83,70%` e `Juro Real = 9,18%`, para desligar o gatilho da EC 143/2026 (fazer $\Delta d \le 0$) sob crescimento de `2%` e juro real de `5,5%`, o setor público consolidado precisa de um superávit primário de **`~+3,2%` do PIB**! Por isso, **mesmo na Execução Plena (`4A`)** — que reverte o primário RTN para `+1,12%` PIB, derruba o juro real em `-3,6` a `-3,9 p.p.` e corta a DBGG em **`-22` a `-50 p.p.` frente à Base LC 200** —, a dívida desacelera drasticamente mas **ainda não para de subir até 2036**, mantendo o gatilho ativo nos 10 anos!
2. **O Grande Perigo da EC 143/2026 (`4B` — Risco de "Asfixia Administrativa"):** Em **ambos os modelos**, se o Congresso e o STF desidratarem o corte de `-20%` nos gastos tributários e as regras de perícias do INSS/BPC (~40% de execução), o país paga **o pior preço possível**: a dívida segue subindo para `132%–151%` PIB, o gatilho fica preso ligado a década inteira, o **custeio administrativo desaba para `0,33%` PIB** (muito abaixo do piso histórico de `0,51%` de 2021, gerando risco real de paralisia em universidades, fiscalização e manutenção), `GND 4` cai a `0,41%`, o **PIB encolhe `-2,2%` a `-2,7%`** e a **renda dos 40% mais pobres recua `-1,5%` a `-2,2%`**.
3. **O Papel Decisivo do Fundo de Investimentos Estruturantes e da Agenda de Oferta (`4A` e `4C`):** O motivo pelo qual `4A` consegue entregar PIB positivo (`+1,85%` SFC / `+2,34%` NK) apesar do aperto fiscal é a **composição inteligente**: cortar renúncias tributárias (menor multiplicador) e travar crescimento de pessoal/emendas **enquanto protege e recompõe `GND 4` (`0,55% → 0,83%` PIB)**! E apenas quando acoplada a **produtividade + queda de spread bancário (`4C`)** a economia fecha a equação $r - g$, **estabiliza a DBGG em `2033` e desliga o gatilho** (no NK), entregando `+8,4%` a `+8,8%` de PIB, FBKF acima de `18%`, reindustrialização (`15,0%–15,2%` VA) e `+6,6%` a `+8,2%` de renda real na base da pirâmide!
4. **Risco Institucional Declarado:** O corte linear de `-30%` no custeio administrativo (sobre uma base já espremida de `0,55%` PIB / `R$ 75,6 bi`) economiza apenas `~R$ 22,7 bi/ano` (`0,16%` PIB), mas carrega desproporcional risco de ineficiência estatal — enquanto a verdadeira potência fiscal da EC 143/2026 está no corte de **gastos tributários** e na contenção do ritmo de crescimento das **obrigatórias**.

---

## Tabela Síntese Final — Fatos Comprovados vs. Consensos e Divergências entre Escolas

| Camada de Conclusão | Síntese Objetiva Auditada |
| :--- | :--- |
| **1. O que os DADOS HISTÓRICOS (`2016–2026`) comprovam** | • A EC 95/2016 rígida sem reforma adicional das obrigatórias levaria a ***shutdown* operacional das discricionárias em 2023** (ou **2024–2025 mesmo sem o Bolsa Família ampliado**).<br>• O salto de `+12,45%` reais de 2023 mistura `R$ 103,0 bi` de precatórios represados (não recorrente) com `+7,74%` de expansão recorrente (Bolsa Família + RGPS + `GND 4`).<br>• Na LC 200 (`2024–2026`), o primário melhorou a `-0,27%` PIB com receita recorde (`18,88%`), mas **juros nominais de `8,99%` PIB** e rigidez obrigatória (`BPC +55,9%` desde 2021) empurraram a DBGG de `78,64%` para `83,70%` — disparando o gatilho da EC 143/2026 já em 2027. |
| **2. Onde AMBOS os modelos (SFC e NK) CONCORDAM sobre `2016–2036`** | • **2020 sem Orçamento de Guerra (`2A`):** teria sido catastrófico para os 40% mais pobres (`-24%` a `-27%`) e aprofundado a recessão.<br>• **LC 200 vs. PEC Transição (`Bloco 3`):** a LC 200 evitou forte deterioração fiscal (`-1,6` a `-9,6 p.p.` na DBGG já em 2026).<br>• **Inércia LC 200 (`2027–2036`):** sem reformas, a DBGG escala para `135%–163%` PIB em 2036.<br>• **EC 143 Parcial (`4B`):** é o **pior cenário em ambos os modelos** — contrai PIB (`-2,2%` a `-2,7%`), piora renda dos mais pobres (`-1,5%` a `-2,2%`), asfixia custeio (`0,33%` PIB) e **não estabiliza a dívida**.<br>• **EC 143 Plena + PTF & Crédito (`4C`):** é o **cenário claramente dominante em ambos os modelos** (`+8,4%` a `+8,8%` PIB, `-35` a `-69 p.p.` na DBGG, `+6,6%` a `+8,2%` na renda dos 40% mais pobres). |
| **3. Onde SFC e NK DIVERGEM (por construção teórica)** | • **Custo em PIB da EC 95 Pós-Pandemia (`2B`):** SFC vê perda permanente severa de `-5,38%` no PIB em 2026; NK vê queda mínima (`-0,58%`) compensada pelo corte de juros (`9,18% → 4,60%`) e *crowding-in* da FBKF.<br>• **Potência da queda de juros sob EC 143 (`4A` e `4C`):** NK projeta grande dividendo de credibilidade (juro real cai para `3,56%` em `4C` e **desliga o gatilho em 2033**; DBGG `-50` a `-69 p.p.` vs. Base); SFC projeta queda mais modesta do juro real (`5,06%–5,32%`) e redução menor da DBGG (`-22` a `-35 p.p.`), exigindo ação monetária/institucional explícita para derrubar $r^*$. |
