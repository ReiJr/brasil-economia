# Estudo 03 — O "Pós" da Austeridade: Evidência Internacional Comparada (14 Episódios, 1985–2025) e Simulação de 15 Anos no Brasil

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — pronto para revisão crítica pelo Agente 3  
**Script reproduzível:** [`estudos/03_pos_austeridade_comparado/scripts/rodar_estudo_pos_austeridade.py`](scripts/rodar_estudo_pos_austeridade.py) (`SEED = 202503`, 100% offline, tempo total `16,73 s`)  
**Outputs auditáveis:** [`resultados/resultados_estudo03.json`](resultados/resultados_estudo03.json), 9 tabelas CSV em `resultados/` e painel visual interativo autocontido [`resultados/painel_visual_estudo03.html`](resultados/painel_visual_estudo03.html).

> **Conformidade Estrita com `PROTOCOLO_METODOLOGICO.md` e `01_curadoria.md`:**  
> 1. Todos os resultados internacionais são apresentados **excluindo Irlanda `2010–2014` pós-2015** (`alerta_irl_pos2015 = 1`, *"Leprechaun Economics"*) nas médias, medianas e testes estatísticos (`n = 13`), reportando também os números com os `14` episódios por transparência.  
> 2. Nos episódios iniciados em `2010–2011` (`IRL 2010`, `PRT 2011`, `GRC 2010`, `ITA 2011`, `GBR 2010`), separamos explicitamente o marco **pré-COVID (`2019`)** do marco `t0+10` (`2020–2021`).  
> 3. Para a **Suécia (`1993–1998`)**, a decomposição fiscal utiliza estritamente a série homogênea de Governo Geral `1993 → 1998` (evitando a quebra metodológica `1992 → 1993` no IMF PFMH).  
> 4. Para os dois episódios do **Brasil (`1999–2002` e `2015–2019`)**, cruzamos o painel IMF/WDI com as estatísticas domésticas oficiais (`DBGG-BCB 13762`, `Resultado Primário Consolidado BCB` e `Investimento Público GND 4` do RTN).  
> 5. **Convenção do Câmbio Real (`REER`, WDI `PX.REX.REER`):** na base WDI/FMI, valores **menores que `100`** indicam **depreciação real** (ganho de competitividade externa), ao contrário do índice BCB `11752` usado nos painéis domésticos do Brasil (onde valores maiores indicam depreciação).

---

## Sumário Executivo — O Que Realmente Acontece no "Pós" da Austeridade?

1. **Austeridade raramente reduz a dívida/PIB sozinha em 10 anos:** Nos **13 episódios válidos** (sem Irlanda 2010 pós-2015), a relação Dívida Bruta/PIB ficou **abaixo do nível pré-ajuste (`t0-1`) em apenas 3 de 13 casos (23,1%)** — tanto no corte pré-COVID quanto em `t+10`: **Suécia (`-16,6 p.p.`)**, **Canadá (`-22,8 p.p.`)** e **Irlanda 1987 (`-16,9 p.p.`)** *(com Irlanda 2010: 4/14 = 28,6%)*. Em **Brasil 1999–2002**, a dívida IMF estabilizou quase no mesmo nível (`+2,5 p.p.` vs. 2000, mas `-11,4 p.p.` abaixo do pico de 2002). Nos demais 9 casos, a dívida terminou entre `+4,3` e `+81,4 p.p.` acima do início.
2. **Soberania monetária e câmbio real são o divisor de águas mais estatisticamente robusto:** Países com **Moeda Própria Flutuante** ($n=7$) cresceram **`+1,94% a.a.`** (mediana) *durante* o ajuste (`tau = 0..3`) e mantiveram a taxa de investimento (**Δ FBKF = `+0,33 p.p.`**), enquanto países em **Zona do Euro / Câmbio Fixo** ($n=6$, ex-IRL 2010) sofreram recessão de **`-1,34% a.a.`** (teste Mann-Whitney **$p = 0,0047$**) e queda estrutural da FBKF de **`-4,60 p.p.`** (**$p = 0,0081$**).
3. **Houve reindustrialização relativa (e não desindustrialização) na maioria dos pós-ajustes:** Em **8 de 11 episódios válidos** com dados industriais completos (`72,7%`), o peso da **Indústria de Transformação (% PIB)** **subiu** no pós-ajuste — sendo o ganho quase quatro vezes maior em regimes de **Moeda Própria (`+2,07 p.p.` mediana)** do que em Euro/Câmbio Fixo (`+0,55 p.p.`, **$p = 0,0519$**), refletindo compressão de demanda doméstica combinada a depreciação real e avanço exportador.
4. **Histerese de PTF e Investimento é frequente, mas não inevitável:** Em **6 de 13 casos (`46,2%`)**, a PTF (`PWT 11.0`) permaneceu abaixo do nível pré-ajuste (`< 100`) após 8–10 anos, e em **9 de 13 (`69,2%`)** a FBKF/PIB permaneceu abaixo de `t0-1`. Ajustes **baseados em corte de gasto** ($n=6$) apresentaram medianas muito superiores (`PIB pc = 126,2`, `Δ Dívida = -6,15 p.p.`, `PTF = 108,3`) aos **baseados em receita** ($n=5$: `PIB pc = 109,5`, `Δ Dívida = +18,60 p.p.`, `PTF = 94,8`), mas esse padrão interage fortemente com moeda própria e ciclo externo.
5. **No Brasil em 15 anos (`60 trimestres` no ABM/HANK):**
   - **Inércia (`Baseline`) é insustentável:** sem ajuste, a DBGG escala de `78,6%` para `156,6%` (Ano 10) e `237,1%` (Ano 15), elevando desemprego (`11,6%`) e falências industriais (`3,66%`/tri).
   - **Austeridade mal desenhada (`Pacote 1A — Corte de GND 4 / Sem Reformas`) cai na armadilha de histerese:** contém a dívida frente à inércia (`-70,1 p.p.`), mas **nunca supera o Baseline em PIB (`-0,72%`), Renda dos 40% mais pobres (`-6,16%`) nem Formalidade (`30,9%`) até o Ano 15**.
   - **Austeridade crível preservando `GND 4` (`Pacote 1B — Modelo Suécia/Canadá`) atinge *crossover* positivo:** supera o Baseline em FBKF no **Ano 0,50**, em Formalidade no **Ano 3,00**, em PIB no **Ano 3,50 (`T+14`)** e na Renda dos 40% mais pobres no **Ano 5,00 (`T+20`)**, terminando o Ano 15 com PIB `+8,55%`, DBGG em `99,2%` e Renda dos 40% pobres `+11,34%`.
   - **Transição em 2 Fases (`Pacote 1C`) e Pacto Híbrido (`Pacote 4`) dominam no horizonte de 15 anos:** ambos derrubam a DBGG para **`84,4%–87,4%`**, elevam o PIB acumulado em **`+18,7%` a `+21,8%`**, expandem a Renda dos 40% mais pobres em **`+34,6%` a `+40,6%`** e reduzem o Gini para `~0,485`.

---

## Parte 1 — Estudo de Evento Internacional (`tau = -3..+10`, 14 Episódios Reais)

### 1.1 Tabela Master dos 14 Episódios ("Durante" $\tau = 0..3$ vs. "Pós" $\tau = 4..10$ / Pré-COVID `2019`)
*Fonte: `resultados/parte1_tabela_master_14_episodios.csv`. Índices de PIB per capita real e PTF em `t0-1 = 100`. Para episódios de `2010–2011`, reportamos explicitamente `2019` (pré-COVID) e `t+10` (`2020–21`). `REER < 100` indica depreciação real competitiva.*

| Episódio ($t_0$–$t_f$) | Regime | PIB Real (% a.a.) Dur. / Pós*(pré-CV)* | PIB pc (`t0-1=100`): `t+3` → `t+5` → `2019/t+10` (`t+10`) | Anos Recup. Pico | Dívida IMF (% PIB): Pré → Pico → `2019` (`t+10`) | Δ FBKF / Δ Ind. / Δ Exp. Pós vs. Pré (p.p.) | PTF (`t0-1=100`): `t+5` → `2019` (`t+10`) | Desemp. (%): Pré → Pico → `t+10` | REER mín. Dur. / Δ Gini (p.p.) | Ajuste (`ΔPrimExp` / `ΔRev`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **SWE 1993–98** | Moeda Pr. | 1,94 / **3,09** | 105,7 → 113,5 → **129,1** | **1** | 66,1* → 68,9 → **49,5** (`-16,6`) | -1,59 / **+3,35** / **+14,91** | 109,8 → **116,6** | 5,7 → 10,4 → **5,6** | **80,7** / +1,35 | **Gasto** (`-13,0` / `-1,5`)† |
| **CAN 1994–99** | Moeda Pr. | 3,29 / **3,42** | 109,1 → 117,3 → **129,3** | **0** | 94,7 → 100,2 → **71,9** (`-22,8`) | **+1,53** / — / **+11,20** | 103,2 → **105,5** | 11,4 → 10,4 → **7,2** | **88,4** / +1,85 | **Gasto** (`-8,0` / `+0,8`) |
| **IRL 1987–90** | Moeda Pr. | 6,04 / **5,97** | 127,3 → 132,4 → **182,1** | **0** | 78,5* → 78,5 → **61,6** (`-16,9`) | +0,33 / — / **+18,17** | 123,6 → **150,7** | 18,1 → 18,8 → **10,2** | 95,2 / — | **Gasto** (`-8,7` / `-2,4`) |
| **IRL 2010–14**‡ | Euro ‡ | 1,27 / *9,67*‡ | 103,2 → 138,3‡ → *164,6* (*174,2*)‡ | *0*‡ | 61,8 → 119,0 → *55,8* (*57,1*)‡ | *+10,87* / *+10,27* / *+32,55*‡ | *124,5* → *109,2* (*113,5*)‡ | 12,6 → 15,5 → **5,6** | 88,8 / -1,68 | **Gasto** (`-14,1` / `-1,7`) |
| **LVA 2009–12** | Euro/Fixo | -2,34 / **2,70** | 95,7 → 101,8 → **122,6** | **5** | 19,3 → 48,2 → **37,9** (`+18,6`) | **-10,81** / +0,86 / **+21,80** | 103,7 → **112,9** | 7,7 → 19,5 → **6,3** | 96,7 / -2,40 | Receita (`-0,8` / `+3,8`) |
| **EST 2009–11** | Euro/Fixo | -0,23 / **3,30** | 98,6 → 104,3 → **123,3** | **4** | 4,7 → 11,6 → **9,0** (`+4,3`) | **-5,49** / -0,28 / **+10,01** | 102,9 → **111,0** | 5,5 → 16,7 → **4,5** | — / -0,23 | Gasto (`-1,8` / `+1,1`) |
| **PRT 2011–14** | Euro/Fixo | -1,50 / **2,52** | 95,6 → 99,8 → **109,5** (105,3) | **6** | 99,9 → 134,1 → 116,1 (123,9) | -3,70 / +0,65 / **+12,23** | 97,9 → **99,6** (96,8) | 10,8 → 16,2 → **6,7** | 98,5 / -1,70 | Receita (`-1,5` / `+2,8`) |
| **GRC 2010–18** | Euro/Fixo | **-6,54** / 1,06 | 77,1 → 78,6 → **84,0** (76,4) | **Não** | 128,5 → 209,9 → 183,7 (209,9) | **-9,09** / -0,13 / **+16,08** | 83,5 → **83,8** (81,7) | 9,6 → **27,7** → 15,9 | 95,8 / +0,57 | Receita (`-4,5` / `+10,0`) |
| **ITA 2011–19** | Euro/Fixo | -1,06 / 1,00 | 95,0 → 97,3 → **100,8** (101,1) | **10** | 118,8 → 154,4 → 133,9 (145,8) | -2,63 / +0,54 / +5,05 | 96,3 → **95,7** (94,6) | 8,4 → 12,7 → 9,5 | 97,8 / +0,45 | Misto (`-0,8` / `+1,2`) |
| **GBR 2010–16** | Moeda Pr. | 1,59 / **2,22** | 103,4 → 107,4 → **113,6** (102,0) | **0** | 64,6 → 104,4 → 84,5 (104,4) | +1,37 / -0,12 / +3,32 | 101,5 → **101,6** (97,1) | 7,7 → 8,3 → **4,5** | 99,5 / -2,07 | **Gasto** (`-12,4` / `-3,7`) |
| **ARG 1998–01**§ | Fixo USD | -1,18 / **5,28**§ | 90,9 → 86,3 → **119,4**§ | **7**§ | 31,7 → 147,2 → **53,8**§ (`+22,1`) | -2,63 / +0,57 / **+13,61**§ | 86,8 → **101,2**§ | 14,8 → 19,6 → 7,8 | — / -1,60 | Misto (`+1,8` / `+0,3`) |
| **ARG 2018–19** | Moeda Pr. | -1,02 / 1,80 | 92,8 → 96,1 → **98,3** *(2025)* | **Não** | 57,0 → 153,4 → 80,1 *(2025)* | +1,84 / **+2,59** / +3,66 | 87,3 → **87,3** *(2023)* | 8,4 → 11,5 → 7,1 | — / +1,00 | Gasto (`-4,6` / `-0,8`) |
| **BRA 1999–02** | Moeda Pr. | 2,32 / **3,59** | 103,8 → 108,5 → **123,3** | **1** | 62,2* → 76,1 → **64,7** (`+2,5`) | -0,73 / **+2,07** / +7,12 | 94,0 → **94,8** | 10,2 → 11,2 → 9,4 | **57,1** / **-4,43** | Receita (`-1,6` / `+6,7`) |
| **BRA 2015–19** | Moeda Pr. | -0,93 / 2,10 | 93,4 → 90,3 → **104,4** *(2025)* | **9** | 61,6 → 96,0 → 93,3 *(2025)* | **-3,03** / +1,54 / +6,57 | 92,5 → **86,5** *(2023)* | 6,8 → 13,7 → **6,0** | **82,3** / -1,02 | Receita (`+1,9` / `+3,0`) |

*\*Dívida inicial disponível em `t+0` para SWE (`1993`), `t+1` para BRA 1999 (`2000`) e `t+8` para IRL 1987 (`1995`). †Suécia: variação homogênea de Governo Geral `1993–1998`. ‡Irlanda 2010–14: distorcida pós-2015 ("Leprechaun Economics"), excluída das médias/testes abaixo. §Argentina 1998–2001: a recuperação de 2003–2008 ocorre após o colapso do câmbio fixo e default soberano (2001–02).*

**Observação sobre Juros Soberanos Reais 10Y (FRED/OCDE, 7 países com cobertura):** Em todos os ajustes bem-sucedidos com moeda própria ou credibilidade reconstruída, o juro soberano real de 10 anos caiu drasticamente entre `t0-1` e `t+10`: **Suécia (`7,47% → 2,67%`)**, **Canadá (`5,28% → 2,67%`)**, **Irlanda 1987 (`7,29% → 4,70%`)** e **Reino Unido (`1,65% → -0,61%`)**. Em contraste, na **Grécia**, o juro real de 10 anos explodiu de `3,92%` em `t0-1` para **`11,59%` em `t+5` (`2015`)** devido à espiral deflação + risco de default, só cedendo após reestruturação e QE do BCE!

### 1.2 Tipologia Empírica — O Que Separa o "Pós Bem-Sucedido" da "Armadilha / Cicatriz"? (`n = 13`, sem IRL 2010 pós-2015)

#### Fator 1 — Soberania Monetária & Câmbio Real (Teste Mann-Whitney U)
*Fonte: `resultados/parte1_tipologia_fator1_regime.csv`.*

| Indicador (`n = 13`, ex-IRL 2010) | Moeda Própria (`n=7`) Mediana (Média) | Euro / Câmbio Fixo (`n=6`) Mediana (Média) | Diferença de Medianas | Teste Mann-Whitney ($p$-val) |
| :--- | :---: | :---: | :---: | :---: |
| **PIB real médio Durante (`tau 0..3`, % a.a.)** | **+1,94** (+1,89) | **-1,34** (-2,14) | **+3,28 p.p.** | **0,0047** *(sig. 1%)* |
| **PIB real médio Pós pré-COVID (`tau 4..10`)** | **+3,09** (+3,17) | +2,61 (+2,64) | +0,48 p.p. | 0,5338 |
| **PIB pc Real em `2019 / t+10` (`t0-1=100`)** | **123,31** (125,71) | 114,43 (109,92) | +8,88 pts | 0,2524 |
| **Δ Dívida/PIB pré-COVID (p.p.)** | **+2,50** (+2,99) | +17,40 (+21,92) | -14,90 p.p. | 0,3660 |
| **Δ Dívida/PIB em `t+10` / último (p.p.)** | **+2,50** (+5,83) | +23,05 (+29,57) | -20,55 p.p. | 0,2949 |
| **Δ FBKF/PIB Pós vs. pré-ajuste (p.p.)** | **+0,33** (-0,04) | **-4,60** (-5,73) | **+4,93 p.p.** | **0,0081** *(sig. 1%)* |
| **Δ Indústria/PIB Pós vs. pré-ajuste (p.p.)** | **+2,07** (+1,89) | +0,55 (+0,37) | **+1,51 p.p.** | **0,0519** *(sig. 10%)* |
| **PTF (`PWT 11.0`) em `2019 / t+10` (`t0-1=100`)** | **101,64** (106,15) | 100,40 (100,70) | +1,24 pts | 0,8357 |

**Achado central:** A diferença mais nítida e estatisticamente robusta entre os regimes ocorre na **travessia do ajuste** (`+3,28 p.p./ano` de PIB, $p=0{,}0047$) e na **proteção do investimento privado (`+4,93 p.p.` de FBKF/PIB**, $p=0{,}0081$) e da **indústria (`+1,51 p.p.`**, $p=0{,}052$). Países sem válvula cambial/monetária (Euro/conversibilidade) foram forçados a fazer "desvalorização interna" via deflação e desemprego em massa (`16%–28%`), comprimindo a FBKF em `-4,6` a `-10,8 p.p.` do PIB.

#### Fator 2 — Canal Exportador e Correlações Transversais (`n = 13`)
*Fonte: `resultados/parte1_tipologia_correlacoes_cs.csv`.*
- Em **100% dos 13 episódios válidos**, a participação das **exportações no PIB subiu** no pós-ajuste (de `+3,3 p.p.` no Reino Unido a `+21,8 p.p.` na Letônia, `+18,2 p.p.` na Irlanda 1987, `+14,9 p.p.` na Suécia e `+11,2 p.p.` no Canadá).
- A expansão exportadora (`Δ Exportações % PIB`) correlaciona-se positivamente com o **crescimento no pós-ajuste pré-COVID** ($r = +0{,}416$, Spearman $\rho = +0{,}423$, $p = 0{,}15$) e com o **nível de PIB per capita em `2019/t+10`** ($r = +0{,}426$, $\rho = +0{,}388$). Com apenas $n = 13$ episódios, a correlação tem magnitude econômica clara mas não atinge 5% de significância estatística isoladamente — reforçando que **exportações são condição facilitadora importante, mas não suficiente sem estabilização financeira** (a Grécia expandiu exportações em `+16,1 p.p.` do PIB e mesmo assim manteve PIB pc em `84,0` por causa do colapso doméstico!).

#### Fator 3 — Composição do Ajuste (Gasto vs. Receita) e Destaque Especial Brasil (`1999–2002` vs. `2015–2019`)
*Fontes: `resultados/parte1_tipologia_fator3_composicao.csv` e `resultados/parte1_brasil_1999_vs_2015.csv`.*

| Tipo de Ajuste (`n = 13`, ex-IRL 2010) | Episódios | Mediana PIB Dur. (% a.a.) | Mediana PIB Pós pré-CV | Mediana PIB pc `2019/t+10` | Mediana Δ Dívida pré-CV | Mediana PTF `2019/t+10` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Baseado em Gasto** ($n=6$) | `SWE`, `CAN`, `IRL 87`, `EST`, `GBR`, `ARG 18` | **+1,77** | **+3,19** | **126,21** | **-6,15 p.p.** | **108,25** |
| **Baseado em Receita** ($n=5$) | `LVA`, `PRT`, `GRC`, `BRA 99`, `BRA 15` | **-1,50** | +2,52 | 109,50 | **+18,60 p.p.** | **94,80** |
| **Misto / Incompleto** ($n=2$) | `ITA`, `ARG 98` | -1,12 | +3,14 | 110,08 | +18,60 p.p. | 98,46 |

*Alerta anti-viés obrigatório:* Embora o contraste a favor de ajustes baseados em gasto reproduza exatamente a previsão de **Alesina, Favero & Giavazzi (2019)**, note que há forte **colinearidade histórica** com o regime monetário e o ciclo global: 4 dos 6 ajustes baseados em gasto ocorreram com moeda própria e forte demanda externa dos anos 1990 (`SWE`, `CAN`, `IRL 87`) ou QE (`GBR`), enquanto 3 dos 5 baseados em receita ocorreram dentro da crise soberana da Zona do Euro (`GRC`, `PRT`, `LVA`).

**Destaque Especial — Brasil `1999–2002` vs. Brasil `2015–2019` (cruzado com DBGG-BCB e `GND 4` RTN):**

| Indicador Doméstico Oficial (`painel_anual_expandido.csv`) | Brasil `1999–2002` (Tripé Macro) | Brasil `2015–2019` (Recessão + Teto) |
| :--- | :---: | :---: |
| **PIB Real Médio (% a.a.): Ajuste / Pós** (`03–09` vs. `20–25`) | **+2,33%** / **+3,59%** | **-0,50%** / +2,24% |
| **Anos até recuperar PIB per capita pré-ajuste** | **1 ano** | **9 anos** *(só em 2024)* |
| **Taxa de Investimento FBKF/PIB (Pré → Fim Ajuste → Fim Pós)** | 18,54% → 17,93% → **19,10%** | 19,87% → **15,47%** → 16,68% |
| **Indústria de Transformação (% VA, Pré → Fim Pós)** | 13,81% → **15,27%** | 12,01% → 13,81% |
| **Juro Real ex-post (% a.a.): Pré → Méd. Ajuste → Méd. Pós** | 26,69% → 10,24% → 9,11% | 4,23% → 4,12% → 3,82% *(9,66% em 2025)* |
| **Câmbio Efetivo Real BCB `11752` (↑ = depreciação): Pré → Ajuste → Pós** | 70,5 → **113,8** → 107,1 | 91,2 → 106,2 → **131,7** |
| **Resultado Primário BCB Consol. / RTN Médio no Ajuste (% PIB)** | **+3,19%** / **+1,84%** *(superávit)* | **-1,68%** / **-1,89%** *(déficit persistente!)* |
| **Investimento Público Federal `GND 4` (% PIB): Pré → Fim Ajuste → 2025** | *(série RTN inicia em 2008; 0,96% em 2009)* | **0,99%** (2014) → **0,51%** (2019) → **0,55%** (2025) |
| **DBGG-BCB `13762` (% PIB): Pré → Fim Ajuste → Fim Pós** | *(inicia dez/2006; 59,21% em 2009)* | **56,28%** (2014) → **74,44%** (2019) → **78,64%** (2025) |
| **PTF Brasil (`PWT 11.0`, `1990=100`): Pré → Fim Pós** | 97,8 → 92,7 | 87,9 → **76,0** *(histerese severa!)* |

**Por que os dois ajustes brasileiros tiveram resultados tão distintos?** Em **1999–2002**, o Brasil saiu de um câmbio sobrevalorizado (`70,5`) com juro real de `26,7%`, entregou **superávit primário efetivo de `+3,2%` do PIB**, depreciou o câmbio real em `+61%` sem explosão inflacionária duradoura e surfou o superciclo global de commodities em `2003–2009`. Em **2015–2019**, o ajuste ocorreu em meio à pior recessão doméstica da história recente, **nunca gerou superávit primário** (média `-1,68%` PIB) porque a receita desabou e as despesas obrigatórias cresceram, levando o Estado a **cortar o investimento público `GND 4` pela metade (`0,99% → 0,51%` PIB)** — o retrato exato da **austeridade via esmagamento de investimento** com histerese de PTF (`87,9 → 76,0`) e 9 anos de perda de PIB per capita!

#### Fator 4 — Placar Empírico: Histerese (Fatás & Summers) vs. Dividendo de Credibilidade (Alesina et al.)
*Fonte: `resultados/resultados_estudo03.json` (`fator4_histerese_vs_cred`).*

| Pergunta Empírica de Longo Prazo (`t+8` a `t+10`) | 13 Episódios Válidos (ex-IRL 2010) | Todos os 14 Episódios (com IRL 2010) |
| :--- | :---: | :---: |
| **Em quantos casos a Dívida/PIB realmente caiu abaixo de `t0-1`?** | **3 / 13** (`23,1%`) *(SWE, CAN, IRL 87)* | **4 / 14** (`28,6%`) |
| **Em quantos casos houve histerese na PTF (`PTF < 100` pré-COVID)?** | **6 / 13** (`46,2%`) | **6 / 14** (`42,9%`) |
| **Em quantos casos a FBKF/PIB ficou abaixo do pré-ajuste?** | **9 / 13** (`69,2%`) | **9 / 14** (`64,3%`) |
| **Em quantos casos a Indústria/PIB SUBIU no pós-ajuste?** | **8 / 11** (`72,7%`) | **9 / 12** (`75,0%`) |
| **Em quantos casos o PIB pc levou `> 5 anos` (ou não recuperou) o pico?** | **5 / 13** (`38,5%`) *(PRT 6, ARG 98 7, BRA 15 9, ITA 10, GRC/ARG 18 não)* | **5 / 14** (`35,7%`) |

---

## Parte 2 — Simulação de Longo Prazo do Pacote 1 no Brasil (`15 Anos = 60 Trimestres`)

### 2.1 Equações Explícitas da Extensão de 15 Anos (Núcleo ABM/HANK: `20.000` Famílias × `2.000` Firmas)
Partindo exatamente do **Baseline empírico Brasil 2025Q4** (`DBGG = 78,64%`, `FBKF/PIB = 16,68%`, `Ind./VA = 13,81%`, `Juro Real = 9,66%`, `IPCA = 4,26%`, `GND 4 = 0,55%`, `Primário = -0,43%`, `Spread = 21,0 p.p.`, `Formais = 48,93%`, `Conta Própria = 25,35%`, `Desocupação = 5,07%`), estendemos o núcleo ABM/HANK do Estudo 02 para **60 trimestres** explicitando os dois canais disputados na literatura:

1. **Canal de Histerese (Fatás & Summers, 2018):**
   - Cada família $i$ desempregada (`status == 3`) sofre depreciação trimestral de capital humano/produtividade individual $z_{i,t} = z_{i,t-1}(1 - \delta_{\text{hist}})$ (base: $\delta_{\text{hist}} = 0{,}010$/tri; sensibilidade $\in [0{,}002; 0{,}022]$), enquanto trabalhadores formais recuperam qualificação lentamente (`+0,0012`/tri). A razão média de capital humano $\bar{z}_t / \bar{z}_0$ impacta a PTF efetiva e o produto potencial ($+1{,}6(\bar{z}_t/\bar{z}_0 - 1)$ p.p. a.a.).
   - Adicionalmente, comprimir `GND 4` abaixo do nível de reposição (`0,55%` → `0,25%` PIB no Pacote 1A) faz o estoque de capital público $K^{\text{pub}}_t$ cair abaixo do baseline, impondo arrasto estrutural na PTF ($\lambda_{\text{infra}} \ln(K^{\text{pub}}_t / K^{\text{pub,base}}_t)$, com $\lambda_{\text{infra}} = 0{,}10$).
2. **Canal de Dividendo de Credibilidade (Alesina, Favero & Giavazzi, 2019):**
   - Nos ajustes críveis baseados em corte de **gasto corrente** preservando `GND 4` (`Pacote 1B`, `1C` e `Pacote 4`), a credibilidade fiscal acumula gradualmente ($\text{cred}_t \in [0, 1]$), reduzindo o juro real neutro $r^*_t$ em até `cred_rstar_bonus = 1,50 p.p.` (sensibilidade $\in [0{,}50; 2{,}50]$) e o spread bancário em até `-4,50 p.p.` (além da queda endógena do prêmio de risco fiscal via $\phi_d = 0{,}10$ sobre a DBGG mais baixa).
   - Para evitar explosão artificial em 15 anos, o prêmio de risco da dívida segue função côncava saturada: $\text{prem}_t = 0{,}10 \min(\max(0, d_{t-1} - d_0), 45) + 0{,}025 \min(\max(0, d_{t-1} - 123{,}6), 60)$.

### 2.2 Comparação das 5 Trajetórias em 15 Anos (Marcos: Anos 3, 5, 10 e 15)
*Fonte: `resultados/parte2_marcos_15anos.csv`.*

| Cenário | Marco | PIB (`2025=100`) | Δ PIB vs. Base (%) | FBKF (% PIB) | Ind. (% VA) | Juro Real (%) | DBGG (% PIB) | Δ DBGG vs. Base (p.p.) | Gini | Renda 40% Pobres (Δ%) | Formal. (%) | Desocup. (%) | Falência Ind. (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline (Inércia 2025)** | Ano 3 (`T+12`) | 103,46 | 0,00% | 16,97 | 12,13 | 5,07 | 95,93 | 0,00 | 0,4956 | 102,09 (0,0%) | 45,00 | 7,01 | 3,30% |
| **Baseline (Inércia 2025)** | Ano 5 (`T+20`) | 106,63 | 0,00% | 17,02 | 11,62 | 5,29 | 108,29 | 0,00 | 0,4969 | 105,01 (0,0%) | 43,08 | 7,93 | 2,20% |
| **Baseline (Inércia 2025)** | Ano 10 (`T+40`) | 115,88 | 0,00% | 16,70 | 11,28 | 6,71 | **156,62** | 0,00 | 0,4995 | 111,16 (0,0%) | 36,10 | 10,47 | 4,03% |
| **Baseline (Inércia 2025)** | **Ano 15 (`T+60`)** | **127,18** | **0,00%** | **16,41** | **11,43** | **7,99** | **237,08** | **0,00** | **0,5004** | **119,45** (0,0%) | **31,75** | **11,61** | **3,66%** |
| **1A: Auster. c/ Histerese** | Ano 3 (`T+12`) | 101,56 | -1,84% | 17,02 | 12,23 | 3,51 | 90,56 | -5,37 | 0,5010 | 96,52 (-5,5%) | 43,14 | 8,47 | 1,47% |
| **1A: Auster. c/ Histerese** | Ano 5 (`T+20`) | 104,43 | -2,06% | 17,15 | 11,84 | 3,45 | 96,92 | -11,37 | 0,5031 | 97,48 (-7,2%) | 39,90 | 9,88 | 1,10% |
| **1A: Auster. c/ Histerese** | Ano 10 (`T+40`) | 115,04 | -0,72% | 16,82 | 11,55 | 5,17 | 121,77 | -34,85 | 0,5044 | 103,02 (-7,3%) | 33,69 | 11,37 | 1,83% |
| **1A: Auster. c/ Histerese** | **Ano 15 (`T+60`)** | **126,26** | **-0,72%** | **16,46** | **11,59** | **6,57** | **167,03** | **-70,05** | **0,5023** | **112,09 (-6,2%)** | **30,87** | **11,75** | **3,30%** |
| **1B: Auster. c/ Credibil.** | Ano 3 (`T+12`) | 103,15 | -0,30% | 17,78 | 12,88 | 3,09 | 88,94 | -6,99 | 0,4984 | 99,83 (-2,2%) | 45,09 | 7,44 | 1,47% |
| **1B: Auster. c/ Credibil.** | Ano 5 (`T+20`) | 107,86 | **+1,15%** | 18,54 | 13,01 | 2,18 | 90,14 | -18,15 | 0,4963 | 105,25 (+0,2%) | 44,54 | 7,70 | 0,00% |
| **1B: Auster. c/ Credibil.** | Ano 10 (`T+40`) | 121,37 | **+4,74%** | 18,70 | 13,37 | 2,04 | 93,52 | -63,10 | 0,4963 | 116,99 (+5,2%) | 41,39 | 8,84 | 0,00% |
| **1B: Auster. c/ Credibil.** | **Ano 15 (`T+60`)** | **138,06** | **+8,55%** | **18,62** | **13,81** | **2,57** | **99,19** | **-137,89** | **0,4939** | **133,00 (+11,3%)** | **40,68** | **8,65** | **0,00%** |
| **1C: Transição 2 Fases** | Ano 3 (`T+12`) | 102,74 | -0,70% | 17,65 | 12,65 | 2,84 | 88,93 | -7,00 | 0,4988 | 99,15 (-2,9%) | 44,61 | 7,67 | 1,83% |
| **1C: Transição 2 Fases** | Ano 5 (`T+20`) | 109,37 | **+2,57%** | 19,58 | 13,01 | 2,36 | 89,57 | -18,72 | 0,4951 | 107,45 (+2,3%) | 45,07 | 7,03 | 0,00% |
| **1C: Transição 2 Fases** | Ano 10 (`T+40`) | 127,80 | **+10,29%** | 19,89 | 13,57 | 2,54 | 89,89 | -66,73 | 0,4900 | 132,17 (+18,9%) | 46,61 | 6,24 | 0,00% |
| **1C: Transição 2 Fases** | **Ano 15 (`T+60`)** | **150,93** | **+18,67%** | **19,83** | **14,15** | **3,30** | **87,40** | **-149,68** | **0,4859** | **160,78 (+34,6%)** | **49,54** | **5,33** | **0,00%** |
| **Pacote 4: Híbrido Simult.** | Ano 3 (`T+12`) | 106,75 | **+3,18%** | 18,85 | 13,07 | 3,74 | 87,22 | -8,71 | 0,4932 | 108,04 (+5,8%) | 48,43 | 5,55 | 0,73% |
| **Pacote 4: Híbrido Simult.** | Ano 5 (`T+20`) | 113,00 | **+5,97%** | 19,44 | 13,18 | 3,07 | 88,01 | -20,28 | 0,4905 | 117,24 (+11,7%) | 49,48 | 5,51 | 0,00% |
| **Pacote 4: Híbrido Simult.** | Ano 10 (`T+40`) | 131,44 | **+13,43%** | 19,66 | 13,64 | 2,97 | 87,20 | -69,42 | 0,4889 | 139,18 (+25,2%) | 49,43 | 5,67 | 0,00% |
| **Pacote 4: Híbrido Simult.** | **Ano 15 (`T+60`)** | **154,90** | **+21,80%** | **19,60** | **14,15** | **3,72** | **84,44** | **-152,64** | **0,4848** | **167,91 (+40,6%)** | **51,31** | **4,83** | **0,00%** |

### 2.3 Pontos Exatos de *Crossover* (Quando o Ajuste Ultrapassa o Baseline?) e Sensibilidade
*Fontes: `resultados/parte2_crossovers_15anos.csv` e `resultados/parte2_sensibilidade_15anos.csv`.*

| Cenário vs. Baseline (Inércia) | Crossover do PIB | Crossover da FBKF | Crossover da Renda 40% Pobres | Crossover da Formalidade |
| :--- | :---: | :---: | :---: | :---: |
| **Pacote 1A — Austeridade c/ Histerese** | **Nunca supera (até Ano 15)** | Ano 2,50 (`T+10`) | **Nunca supera (até Ano 15)** | **Nunca supera (até Ano 15)** |
| **Pacote 1B — Austeridade c/ Credibilidade** | **Ano 3,50 (`T+14`)** | **Ano 0,50 (`T+2`)** | **Ano 5,00 (`T+20`)** | **Ano 3,00 (`T+12`)** |
| **Pacote 1C — Transição em 2 Fases** | **Ano 3,75 (`T+15`)** | **Ano 0,25 (`T+1`)** | **Ano 4,50 (`T+18`)** | **Ano 3,75 (`T+15`)** |
| **Pacote 4 — Pacto Híbrido Simultâneo** | **Ano 0,75 (`T+3`)** | **Ano 0,25 (`T+1`)** | **Ano 1,25 (`T+5`)** | **Ano 0,25 (`T+1`)** |

**Análise de Sensibilidade Paramétrica em $T+60$ (Ano 15):**
- **No Pacote 1A (variando a intensidade da histerese $\delta_{\text{hist}}$):**
  - Histerese baixa (`0,002`): Δ PIB = `-0,37%`, DBGG = `168,5%`, Renda 40% pobres = `120,5` (`Gini = 0,5048`).
  - Histerese base (`0,010`): Δ PIB = `-0,90%`, DBGG = `171,2%`, Renda 40% pobres = `112,9` (`Gini = 0,5060`).
  - Histerese alta (`0,022`): Δ PIB = **`-1,60%`**, DBGG = `174,4%`, Renda 40% pobres = **`103,8`** (`Gini = 0,5084`) — quase 15 anos de estagnação para a base da pirâmide!
- **No Pacote 1B (variando o dividendo de credibilidade sobre $r^*$):**
  - Credibilidade fraca (`-0,5 p.p.`): Δ PIB = `+7,40%`, DBGG = `125,6%`, juro real = `5,35%`.
  - Credibilidade base (`-1,5 p.p.`): Δ PIB = `+8,18%`, DBGG = `102,8%`, juro real = `2,79%`.
  - Credibilidade forte (`-2,5 p.p.`): Δ PIB = **`+8,40%`**, DBGG = **`94,5%`**, juro real = **`1,50%`**, FBKF = `18,85%`!

---

## Seção 3 — Síntese Balanceada, Trade-offs e Limitações Declaradas

1. **Onde a visão ortodoxa (Alesina et al.) acerta:** A inércia fiscal (`Baseline`) em um país com `DBGG = 78,6%` e $r - g > 3,5$ p.p. é aritmeticamente explosiva no horizonte de 15 anos (`237%` do PIB). Ajustes baseados em **corte de despesas correntes**, quando combinados a **moeda própria, queda crível de juros soberanos e avanço exportador** (`Suécia 1993`, `Canadá 1994`, `Pacote 1B`), conseguem estabilizar/reduzir a dívida e ultrapassar o baseline de PIB em ~3,5 anos e de renda dos mais pobres em ~5 anos.
2. **Onde a visão heterodoxa / crítica (Fatás & Summers; Blanchard & Leigh) acerta:** Na prática histórica real, **mais de 70% dos ajustes não conseguiram reduzir a dívida abaixo do patamar inicial em 10 anos**; ajustes que **esmagam investimento público (`Brasil 2015–19` cortando `GND 4` pela metade)** ou ocorrem sem válvula monetária/cambial (`Grécia`, `Itália`, `Pacote 1A`) geram **histerese persistente** em PTF, capital humano e renda dos mais pobres — sem jamais entregar o prometido "pós próspero".
3. **A síntese pragmática para o Brasil (`Pacote 1C` vs. `Pacote 4`):** O grande achado do horizonte de 15 anos é que **austeridade pura não é um destino, mas no máximo uma ponte — e só funciona se tiver "Fase 2"**. Se o país não consegue aprovar simultaneamente todas as reformas no Ano 1 (`Pacote 4`, que evita o vale recessivo inicial), a **Transição em 2 Fases (`Pacote 1C`)** — estabilizar gastos correntes preservando `GND 4` nos Anos 1–3 para destravar juros e, nos Anos 4–15, recompor `GND 4` a `1,5%` PIB + agenda de PTF e queda de spread — entrega quase o mesmo resultado no Ano 15 (`+18,7%` PIB, `DBGG = 87,4%`, `+34,6%` na renda dos 40% mais pobres), com custo concentrado em uma travessia de 3,5 a 4,5 anos.
4. **Limitações declaradas:**
   - A amostra internacional de `13` episódios válidos impede inferência causal isolada sobre uma variável única (regime cambial, composição fiscal e choques globais como o boom de commodities dos anos 2000 ou o QE europeu pós-2012 atuam simultaneamente);
   - A simulação de 15 anos (60 trimestres) mantém estrutura paramétrica fixa ao longo do tempo e não modela choques exógenos internacionais (crises globais, pandemias ou reversões de termos de troca) nem risco político de abandono do ajuste antes do ponto de *crossover* (Ano 3,5 a 5,0) — o que na prática é o maior risco de implementação do Pacote 1B/1C!
