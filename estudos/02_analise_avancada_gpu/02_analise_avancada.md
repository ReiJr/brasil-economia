# Estudo 02 — Análise Econométrica Expandida (Fase 2) e Arquitetura de Modelagem Profunda em GPU (Brasil, 1989–2026)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — Entregável 1 executado e auditado localmente; Entregável 2 (`colab_gpu_macro_brasil.ipynb` + `colab_bundle.zip`) 100% validado localmente na CPU e pronto para execução em GPU (A100/L4/T4) no Google Colab Pro.  
**Scripts reproduzíveis:**
- Entregável 1 (Econometria Expandida, 4 Blocos + HTML/SVG): [`scripts/rodar_econometria_expandida.py`](scripts/rodar_econometria_expandida.py)
- Núcleo GPU PyTorch + Validação Local: [`scripts/testar_nucleo_gpu_local.py`](scripts/testar_nucleo_gpu_local.py)
- Gerador do Notebook Colab Pro + Bundle ZIP: [`scripts/gerar_colab_notebook_e_bundle.py`](scripts/gerar_colab_notebook_e_bundle.py)
- Painel Visual Autocontido (SVG puro): [`resultados/painel_visual_estudo02.html`](resultados/painel_visual_estudo02.html)

> **Rigor do `PROTOCOLO_METODOLOGICO.md`:** Todos os números neste relatório são reproduzidos diretamente por código offline (`SEED = 202502`) sobre as 40/40 séries validadas pelo Agente 1 na Fase 2 (`dados/processed/`). O ano parcial `2026` é excluído das estimações macroeconômicas (Blocos 1, 2 e 3) e incluído com sinalização explícita e teste de sensibilidade fechado (`<= 2025Q4`) na análise estrutural da PNAD Contínua (Bloco 4). Correlações e projeções locais reduzidas nunca são apresentadas como prova causal irrestrita.

---

## Sumário Executivo dos Novos Achados (O Que Mudou com os Dados da Fase 2)

1. **Bloco 1 — Viés de Variável Omitida Resolvido (Controles Externos + EMBI+):** No Estudo Piloto 01 (sem controles externos), depreciações reais pareciam contrair a FBKF (`-2,79%` a `-5,41%`) e a Indústria (`-1,07%`). Ao introduzir `IC-Br US$`, `Termos de Troca`, `FEDFUNDS` e **`EMBI+`** na **mesma amostra (`1998Q1–2024Q2`)**, a contração espúria da FBKF **desaparece** e o efeito de uma depreciação real limpa de crises de risco-país sobre a **Indústria de Transformação inverte radicalmente de sinal e torna-se positivo e estatisticamente significativo a 5% nas Projeções Locais**: **`+2,80%`** ($h=4$, $p=0{,}023$) e **`+3,53%`** ($h=8$, $p=0{,}024$) por `+10%` de câmbio real (e inverte de `-0,36%` para `+0,29%` no SVAR-X). *Síntese anti-viés:* desvalorizações causadas por explosão de risco-país continuam contracionistas; câmbio competitivo com risco controlado estimula a indústria.
2. **Bloco 2 — Investimento Público `GND 4` vs. Contaminação `GND 5` e Canal de Crédito:** O Investimento Público Total do RTN salta artificialmente para `1,38%` do PIB em 2020 por causa de `+0,83 p.p.` de inversões financeiras (`GND 5`), enquanto `GND 4` (obras/capital fixo) ficou em `0,55%` (`0,40%` em 2021–2022; `0,55%` em 2025). Nas Projeções Locais (`2008Q4–2025Q4`, $n=59\text{–}66$, sujeitas a endogeneidade fiscal), `GND 4` tem associação com PIB e FBKF quase duas vezes maior que o Total contaminado, enquanto aperto no **Resultado Primário (+1 p.p. PIB)** reduz a DBGG rapidamente (`-1,16 p.p.` em $h=1$, $p=0{,}0002$) com custo cíclico de curto prazo na FBKF (`-2,32%` em $h=2$, $p=0{,}0000$). No **Canal de Crédito**, `+1 p.p.` no juro real **amplifica o spread bancário** em `+0,92 p.p.` ($h=4$, $p=0{,}0058$) e contrai o **Crédito Livre** (`-0,37 p.p. PIB`, $p=0{,}035$), mas não o **Direcionado** ($p=0{,}75$); e `+1 p.p.` no **Spread Bancário** comprime a FBKF em **`-5,16%`** ($h=4$, $p=0{,}0009$) a **`-6,45%`** ($h=6$, $p=0{,}0004$).
3. **Bloco 3 — Convergência Internacional (`1990–2024`, 7 Países):** O Brasil recuou de **`28,5%`** para **`26,0%`** do PIB per capita PPC dos EUA (`-2,5 p.p.`), ficando em **último lugar (`7º/7`) em quatro pilares simultâneos**: crescimento da **PTF (PWT 11.0)** (`-0,83% a.a.`, correlação `r = +0,949`), **FBKF média** (`18,20%` vs. `25,98%` nos 6 pares), **Poupança Bruta** (`16,22%` vs. `26,38%`) e **Abertura Comercial** (`24,93%` vs. `56,17%`), além de `6º/7` em exportações de manufaturados. No painel quinquenal com Efeitos Fixos de país ($R^2 = 0{,}88$), **crescimento da PTF** ($\beta = 0{,}65$ a $0{,}96$, $p < 0{,}0001$) e **FBKF** ($\beta = 0{,}085$ a $0{,}139$) explicam a quase totalidade da divergência.
4. **Bloco 4 — Mercado de Trabalho Estrutural (`2012Q1–2026Q3`):** Controlando pelo hiato do PIB e sazonalidade (HAC), após a Reforma Trabalhista (`2017Q4`) ocorreu uma **mudança estrutural persistente de composição**: queda de **`-3,19 p.p.`** nos assalariados formais ($p=0{,}0000$) e alta de **`+2,03 p.p.`** na conta própria ($p=0{,}0000$; `+2,31 p.p.` acumulado pós-2020). Ao mesmo tempo, após 2020 a **desocupação** despencou (`-4,59 p.p.`, $p=0{,}0002$, atingindo `5,15%` em `2026Q3`), a **informalidade oficial IBGE 8529** (que exclui MEI/CNPJ) caiu **`-1,55 p.p.`** ($p=0{,}0022$, para `37,4%` em 2026) e o **rendimento real habitual** subiu `+5,4%` acumulado.
5. **Entregável 2 — Núcleo GPU (BVAR Minnesota + ABM/HANK) Validado 100% Sem Erros:** O teste local na CPU (`10.000` famílias, `1.000` firmas, `400` draws BVAR) executou em `0,79 s` sem NaN nem instabilidade (`100%` draws estáveis no BVAR; baseline e 4 pacotes coerentes no ABM/HANK). O BVAR já indica mudança de regime (`2003–2014` vs. `2015–2025`), e o notebook `colab_gpu_macro_brasil.ipynb` está pronto para escalar para `500.000` famílias e `10.000` draws em **GPU A100** no Colab Pro.

---

## Bloco 1 — SVAR-X e Projeções Locais com Controles Externos (`IC-Br US$`, `Termos de Troca`, `FEDFUNDS`, `EMBI+`)

### 1.1 Desenho do Teste (Comparação Maçã-com-Maçã)
Para eliminar o viés de variável omitida diagnosticado no Piloto 01, reestimamos o SVAR doméstico `[dlog_pib, dlog_fbkf, dlog_ind_transf, d_juro_real, dlog_cambio_real]` (Ordem A) e as Projeções Locais de Jordà (HAC Newey-West, 2 defasagens) **exatamente nas mesmas amostras**, comparando **Sem Controles Externos** vs. **Com Controles Externos**:
- **Janela A (`1998Q2–2025Q4`, $T = 111$):** 3 controles externos sem truncamento (`dlog_icbr_usd`, `dlog_ttr`, `d_fed_funds`);
- **Janela B (`1998Q2–2024Q2`, $T = 105$):** todos os **4 controles externos**, incluindo **`dlog_embi`** (respeitando a descontinuação do EMBI+ pelo JP Morgan em jul/2024).

### 1.2 Comparação Direta: Efeito de +10% no Câmbio Efetivo Real (Sem vs. Com Controles Externos)
*Fontes: `resultados/bloco1_svarx_comparacao.csv` e `resultados/bloco1_lp_externo_comparacao.csv`.*

| Método & Amostra | Especificação | Resposta FBKF $h=4$ | Resposta FBKF $h=8$ | Resposta Indústria $h=4$ | Resposta Indústria $h=8$ | Resposta PIB $h=4$ | Resposta PIB $h=8$ |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **SVAR-X** (`98Q2–25Q4`, norm. +10%) | Sem Controles Ext. | **-0,89%** *(IC68 < 0)* | -0,85% *(h=12)* | -0,34% | -0,33% *(h=12)* | -0,21% | -0,21% *(h=12)* |
| **SVAR-X** (`98Q2–25Q4`, norm. +10%) | **Com 3 Controles (IC-Br+TTR+Fed)** | **-0,05%** *(zera!)* | -0,05% *(h=12)* | **+0,20%** *(inverte!)* | **+0,20%** *(h=12)* | **+0,08%** | **+0,07%** *(h=12)* |
| **SVAR-X** (`98Q2–24Q2`, norm. +10%) | Sem Controles Ext. | **-0,98%** *(IC68 < 0)* | -0,95% *(h=12)* | -0,36% | -0,35% *(h=12)* | -0,21% | -0,21% *(h=12)* |
| **SVAR-X** (`98Q2–24Q2`, norm. +10%) | **Com 4 Controles (+EMBI+)** | **-0,41%** *(NS)* | -0,41% *(h=12, NS)* | **+0,29%** *(inverte!)* | **+0,28%** *(h=12)* | **+0,06%** | **+0,05%** *(h=12)* |
| **LP Jordà HAC** (`98Q1–25Q4`, +10%) | Sem Controles Ext. | **-2,82%** *(p=0,006)* | **-3,04%** *(p=0,045)* | -0,52% *(p=0,44)* | -0,40% *(p=0,74)* | **-0,79%** *(p=0,026)* | -0,67% *(p=0,26)* |
| **LP Jordà HAC** (`98Q1–25Q4`, +10%) | **Com 3 Controles (IC-Br+TTR+Fed)** | -2,59% *(p=0,044)* | -2,12% *(p=0,31, NS)* | -0,09% *(p=0,91)* | +0,51% *(p=0,71)* | -0,54% *(p=0,27, NS)* | -0,09% *(p=0,91)* |
| **LP Jordà HAC** (`98Q1–24Q2`, +10%) | Sem Controles Ext. | **-2,79%** *(p=0,007)* | **-3,13%** *(p=0,056)* | -0,52% *(p=0,45)* | -0,32% *(p=0,79)* | **-0,80%** *(p=0,027)* | -0,71% *(p=0,26)* |
| **LP Jordà HAC** (`98Q1–24Q2`, +10%) | **Com 4 Controles (+EMBI+)** | **+1,15%** *(p=0,55, NS)* | **+1,25%** *(p=0,68, NS)* | **+2,80%** *(**p=0,023**)* | **+3,53%** *(**p=0,024**)* | **+0,88%** *(p=0,22)* | **+1,58%** *(p=0,115)* |

**Interpretação simétrica e rigorosa:**
- **O que a inclusão de `EMBI+` revela:** Grande parte da associação negativa entre depreciação cambial e investimento/indústria vista no Piloto 01 era **viés de variável omitida** — o câmbio depreciava justamente nos trimestres em que o risco-país (`EMBI+`) disparava e os termos de troca caíam. Quando mantemos o risco-país, as commodities em US$, os termos de troca e o juro dos EUA constantes, a contração da FBKF **some completamente** e a **Indústria de Transformação responde positivamente e de modo estatisticamente significativo (`+2,80%` em 4 tri e `+3,53%` em 8 tri, $p < 0{,}025$)**!
- **A contrapartida ortodoxa preservada:** O fato de o resultado positivo depender de **controlar pelo `EMBI+`** confirma um alerta ortodoxo fundamental: na prática, *depreciações cambiais que vêm acompanhadas de aumento do risco-país (ex.: crise fiscal ou perda de credibilidade monetária)* continuam derrubando a FBKF e o PIB. Apenas depreciações reais em ambiente de risco estável geram estímulo industrial líquido.
- **Sobre o juro real (`+1 p.p.` na LP):** Controlando pelos choques externos, o ponto estimado sobre FBKF continua negativo em $h=4$ (`-0,64%` com 3 controles; `-0,31%` a `-0,57%` em $h=4..8$ com 4 controles), porém com erros-padrão amplos ($p > 0{,}35$), reforçando a necessidade de identificação monetária de alta frequência em estudos futuros.

---

## Bloco 2 — Política Fiscal Real (`GND 4` vs. Total, Primário) e Canal de Crédito

### 2.1 Por Que `GND 4` Deve Ser Separado do Investimento Total do RTN
*Fonte: `resultados/bloco2_gnd4_vs_total_anual.csv`.*  
A série `rtn_investimento_pub_4tri_pct_pib` (Total) inclui **Inversões Financeiras (`GND 5`)**, criando distorções graves: em **2020**, o Investimento Total saltou para **`1,38%` do PIB** devido a aportes em fundos garantidores/crédito emergencial (`+0,83 p.p.` de `GND 5`), enquanto o investimento físico em obras e equipamentos (**`GND 4`**) ficou em apenas **`0,55%` do PIB** (caindo para o piso histórico de **`0,40%` em 2021–2022** e fechando **2025 em `0,55%`**, menos da metade do pico de **`1,15%` em 2010**).

### 2.2 Projeções Locais Fiscais (HAC Newey-West, $h = 0 \dots 8$)
*Fonte: `resultados/bloco2_lp_fiscal.csv`. Controles: ciclo (`dlog_pib`, `dlog_fbkf`), `d_juro_real` e choques externos (`dlog_icbr_usd`, `d_fed_funds`). Atenção à escala: como o desvio-padrão trimestral de `Δ GND 4` (acum. 4 tri) é pequeno (~`0,08 p.p. PIB`), reportamos abaixo tanto o coeficiente por `+1,0 p.p. PIB` quanto o efeito equivalente para um choque realista de **`+0,10 p.p. PIB`**.*

| Choque Fiscal | Janela ($n_{\text{obs}}$) | Resposta | $h=1$ (`p-val`) | $h=2$ (`p-val`) | $h=4$ (`p-val`) | $h=8$ (`p-val`) | Escala Realista (`+0,10 p.p.` em $h=4$) |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **Inv. Público `GND 4`** (`+1 p.p. PIB`) | `2008Q4–2025Q4` *(59–66)* | **PIB (%)** | +9,00 *(0,048)* | +16,75 *(0,010)* | **+25,39** *(0,005)* | +17,98 *(0,091)* | `+2,54%` *(c/ viés pró-cíclico)* |
| **Inv. Público `GND 4`** (`+1 p.p. PIB`) | `2008Q4–2025Q4` *(59–66)* | **FBKF (%)** | +21,61 *(0,176)* | +44,69 *(0,053)* | **+62,29** *(0,020)* | +58,67 *(0,058)* | `+6,23%` *(c/ viés pró-cíclico)* |
| **Inv. Público `GND 4`** (`+1 p.p. PIB`) | `2008Q4–2025Q4` *(59–66)* | **DBGG (p.p.)** | -4,74 *(0,373)* | -3,56 *(0,634)* | -12,83 *(0,263)* | -15,94 *(0,283)* | `-1,28 p.p.` *(NS)* |
| **Inv. Total c/ `GND 5`** (`+1 p.p. PIB`) | `2008Q4–2025Q4` *(59–66)* | **PIB (%)** | +7,64 *(0,002)* | +9,70 *(0,011)* | **+12,56** *(0,010)* | +12,77 *(0,019)* | `+1,26%` *(diluído por GND 5)* |
| **Inv. Total c/ `GND 5`** (`+1 p.p. PIB`) | `2008Q4–2025Q4` *(59–66)* | **FBKF (%)** | +18,73 *(0,011)* | +29,31 *(0,008)* | **+36,02** *(0,016)* | +45,92 *(0,002)* | `+3,60%` *(diluído por GND 5)* |
| **Res. Primário Consol.** (`+1 p.p. PIB` = aperto) | `2002Q4–2025Q4` *(83–90)* | **PIB (%)** | -0,27 *(0,299)* | **-0,67** *(0,004)* | -0,48 *(0,102)* | -0,43 *(0,407)* | *(já em escala +1,0 p.p.)* |
| **Res. Primário Consol.** (`+1 p.p. PIB` = aperto) | `2002Q4–2025Q4` *(83–90)* | **FBKF (%)** | -0,85 *(0,233)* | **-2,32** *(0,000)* | **-1,84** *(0,009)* | **-2,06** *(0,049)* | *(já em escala +1,0 p.p.)* |
| **Res. Primário Consol.** (`+1 p.p. PIB` = aperto) | `2006Q4–2025Q4` *(68–75)* | **DBGG (p.p.)** | **-1,16** *(0,000)* | **-0,99** *(0,000)* | -0,24 *(0,689)* | -1,11 *(0,112)* | *(já em escala +1,0 p.p.)* |

**Limitações metodológicas declaradas com máxima transparência:**
1. **Amostra curta ($n = 59\text{–}66$ trimestres efetivos em `2008Q4–2025Q4`):** reduz o poder estatístico e impede adicionar muitos controles simultâneos.
2. **Endogeneidade fiscal e ausência de identificação narrativa:** os coeficientes enormes de `d_gnd4` (`+25,4` por `+1 p.p. PIB`) **NÃO devem ser lidos literalmente como "multiplicador causal de 25"!** Como `GND 4` foi fortemente **pró-cíclico** no Brasil (cresceu no boom de 2009–2010 e foi cortado drasticamente nas recessões de 2015–2016 e 2020–2021), a projeção local captura tanto o efeito real de obras sobre a FBKF quanto causalidade reversa do ciclo econômico sobre o orçamento de obras. Mesmo assim, a comparação relativa confirma dois fatos robustos: (a) usar `GND 4` limpo mostra associação muito mais nítida com capital fixo do que o Total contaminado por `GND 5`; (b) o **BVAR Bayesiano de 10 variáveis** (com encolhimento de Minnesota, Seção 5) reduz o ruído e indica efeito bem mais moderado e crível de `+1,43%` na FBKF por choque de `+1 DP` em `GND 4`.
3. **Aperto primário (`+1 p.p. PIB`):** reduz a DBGG imediatamente (`-1,16 p.p.` em $h=1$, $p=0{,}0002$), mas com custo estatisticamente significativo de curto prazo sobre a FBKF (`-2,32%` em $h=2$, $p=0{,}0000$) — ilustrando o trade-off clássico entre consolidação fiscal rápida e preservação do investimento.

### 2.3 Canal de Crédito: Amplificação via Spread e Assimetria Livre vs. Direcionado
*Fonte: `resultados/bloco2_lp_credito.csv`. Amostras: `2007Q1–2025Q4` (Crédito Livre/Direcionado, $n = 66\text{–}74$) e `2011Q2–2025Q4` (Spread Bancário, $n = 49\text{–}57$).*

| Canal Dinâmico (Projeções Locais HAC) | $h=1$ (`p-val`) | $h=2$ (`p-val`) | $h=4$ (`p-val`) | $h=6$ (`p-val`) | $h=8$ (`p-val`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **+1 p.p. Juro Real → Spread Bancário (p.p.)** | **+0,65** *(0,000)* | **+0,79** *(0,000)* | **+0,92** *(0,006)* | +0,66 *(0,098)* | +0,44 *(0,227)* |
| **+1 p.p. Juro Real → Crédito Livre (% PIB)** | -0,10 *(0,314)* | -0,19 *(0,107)* | **-0,31** *(0,046)* | **-0,37** *(0,035)* | -0,37 *(0,072)* |
| **+1 p.p. Juro Real → Crédito Direcionado (% PIB)** | -0,05 *(0,551)* | -0,08 *(0,487)* | -0,08 *(0,641)* | -0,06 *(0,753)* | -0,04 *(0,847)* |
| **+1 p.p. Spread Bancário → FBKF (%)** | **-1,76** *(0,020)* | **-2,86** *(0,015)* | **-5,16** *(0,001)* | **-6,45** *(0,000)* | **-4,64** *(0,038)* |
| **+1 p.p. PIB Crédito Livre → FBKF (%)** | +2,28 *(0,090)* | +2,05 *(0,301)* | +3,27 *(0,087)* | +3,44 *(0,217)* | **+7,29** *(0,017)* |
| **+1 p.p. PIB Crédito Direcionado → FBKF (%)** | **+4,44** *(0,031)* | **+5,62** *(0,011)* | +5,06 *(0,077)* | +2,51 *(0,421)* | +2,89 *(0,480)* |

**Achado estrutural chave:** O **spread bancário** (`21,0 p.p.` em 2025Q4!) atua como potente **amplificador da política monetária** no Brasil: uma alta de `+1 p.p.` no juro real eleva o spread em quase `+1 p.p.` adicional em 4 trimestres (`+0,92 p.p.`, $p=0{,}0058$), e cada `+1 p.p.` de alta no spread associa-se a queda de **`-5,16%` a `-6,45%` na FBKF** ($p < 0{,}001$). Além disso, o **Crédito Direcionado** mostra-se imune no curto prazo à Selic (amortecedor anticíclico com forte associação de curto prazo na FBKF em $h=1..2$), mas sua expansão excessiva sem critério fiscal carrega trade-offs de subsídio implícito e obstrução da potência monetária — razão pela qual redução estrutural do spread (Pacotes 3 e 4 do ABM/HANK) desponta como alavanca consensual.

---

## Bloco 3 — Diagnóstico Internacional Comparado (`1990–2024`, Brasil vs. 6 Pares)

### 3.1 Convergência de Renda e Decomposição Descritiva (`1990–2024`)
*Fontes: `resultados/bloco3_convergencia_internacional.csv` e `resultados/bloco3_scorecard_brasil.csv` (World Bank WDI + Penn World Table 11.0 via FRED).*

| País | PIB pc PPC `1990 → 2024` (US$) | % EUA `1990 → 2024` (Δ p.p.) | CAGR PIB pc (`90–24`) | CAGR PTF PWT (`90–23`) | Resíduo Cap.+Demog. | FBKF Méd. (% PIB) | Poupança Méd. (% PIB) | Ind. Transf. (% PIB) | Exp. Manuf. (% merc.) | Abertura (% PIB) | P&D (% PIB) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil** | 12.633 → 19.652 | 28,5% → **26,0%** (**-2,5**) | **1,31%** | **-0,83%** | +2,13% | **18,20** | **16,22** | 14,03 | 42,75 | **24,93** | 1,12 |
| **Coreia do Sul** | 14.378 → 55.071 | 32,4% → **72,8%** (**+40,4**) | 4,03% | +0,97% | +3,06% | 31,86 | 35,35 | 26,37 | 89,02 | 69,88 | 3,22 |
| **China** | 1.667 → 23.842 | 3,8% → **31,5%** (**+27,7**) | 8,14% | +3,26% | +4,88% | 37,77 | 43,27 | 28,98 | 90,39 | 41,14 | 1,58 |
| **Polônia** | 12.822 → 45.153 | 28,9% → **59,6%** (**+30,8**) | 3,77% | +1,04% | +2,73% | 19,79 | 18,54 | 16,68 | 77,28 | 81,04 | 0,85 |
| **Chile** | 10.955 → 30.268 | 24,7% → **40,0%** (**+15,3**) | 3,03% | +0,11% | +2,93% | 24,12 | 22,68 | 12,79 | 13,91 | 62,61 | 0,36 |
| **México** | 17.170 → 21.970 | 38,7% → **29,0%** (**-9,7**) | 0,73% | -0,73% | +1,46% | 21,27 | 20,10 | 19,68 | 76,31 | 57,26 | 0,34 |
| **EUA** | 44.384 → 75.698 | 100% → 100% (0,0) | 1,58% | +0,62% | +0,96% | 21,10 | 18,33 | 12,61 | 70,03 | 25,08 | 2,79 |

### 3.2 Scorecard do Brasil e Regressões de Painel Quinquenal (`1990–2024`, $N = 45\text{–}48$)
*Fonte: `resultados/bloco3_scorecard_brasil.csv` e `resultados/bloco3_regressoes_painel.csv`.*
- **Onde o Brasil fica em último (`7º/7`) frente aos pares:**
  1. **PTF (PWT 11.0):** `-0,83% a.a.` vs. média dos 6 pares `+0,88% a.a.` (hiato `-1,71 p.p. a.a.`; $r = +0,949$ com crescimento!);
  2. **FBKF média (% PIB):** `18,20%` vs. `25,98%` nos pares (hiato `-7,79 p.p.`; $r = +0,868$);
  3. **Poupança Bruta (% PIB):** `16,22%` vs. `26,38%` nos pares (hiato `-10,16 p.p.`; $r = +0,874$);
  4. **Abertura Comercial (% PIB):** `24,93%` vs. `56,17%` nos pares (hiato `-31,24 p.p.`, economia mais fechada da amostra!).
- **Nuance importante sobre P&D e Indústria:** O Brasil aparece em `4º/7` em **gasto bruto em P&D (`1,12%` PIB)** — acima de Polônia (`0,85%`), Chile (`0,36%`) e México (`0,34%`) — mas com PTF negativa, sinalizando baixa eficiência na conversão de P&D em produtividade empresarial. Nas regressões de painel quinquenal:
  - **Pooled Base ($N=48, R^2=0,847$):** convergência condicional `log_y_inicial` = `-1,17` ($p=0,000$), **`g_tfp` = `+0,87`** ($p=0,000$), **`FBKF` = `+0,085`** ($p=0,000$) e **`Abertura` = `+0,015`** ($p=0,046$).
  - **Efeitos Fixos de País ($N=48, R^2=0,883$):** mesmo dentro de cada país ao longo do tempo, **`g_tfp` (`+0,65`, $p=0,0001$)** e convergência (`-1,85`, $p=0,006$) permanecem altamente significativos, com `FBKF` (`+0,123`, $p=0,15$) e `Abertura` (`+0,026`, $p=0,12$) positivos.
  - **Tensão entre pares (antídoto contra dogmas):** O **México** manteve indústria forte (`19,7%` PIB) e exportou `76%` de manufaturados, mas teve PTF negativa (`-0,73% a.a.`) e cresceu menos que o Brasil (`0,73% a.a.`). O **Chile** teve pouca indústria (`12,8%`), mas combinou alta FBKF (`24,1%`), abertura (`62,6%`) e PTF positiva, convergindo `+15,3 p.p.` aos EUA. Já **Coreia, China e Polônia** (os campeões absolutos de convergência: `+28` a `+40 p.p.`) combinaram **PTF alta + investimento elevado + integração externa competitiva + manufatura de maior valor agregado**.

---

## Bloco 4 — Mercado de Trabalho Estrutural (`2012Q1–2026Q3`): Formalidade, Conta Própria e Reformas

*Fontes: `resultados/bloco4_trabalho_regimes.csv` e `resultados/bloco4_trabalho_quebras_estruturais.csv`. Regressões com dummies de quebra em `>= 2017Q4` (Reforma Trabalhista, Lei 13.467/2017) e `>= 2020Q2` (Pandemia/pós-pandemia), controlando por hiato do PIB (filtro HP), `dlog_pib` e sazonalidade trimestral, com erros-padrão HAC Newey-West (`bw = 4`). Nota: os resultados são virtualmente idênticos quando truncados na amostra fechada até `2025Q4`.*

| Variável Dependente | Média `2012Q1–17Q3` | Média `2022Q1–25Q4` | Média `2026Q1–Q3` *(parcial)* | Quebra Pós-2017Q4 (`p-val`) | Quebra Adic. Pós-2020Q2 (`p-val`) | Efeito Total Pós-2020 vs. Pré-2017 | Sensib. Hiato PIB (`p-val`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Assalariados Formais (% ocup.)** | 51,25% | 48,16% | 48,77% | **-3,19 p.p.** *(0,000)* | +0,29 p.p. *(0,431)* | **-2,89 p.p.** | +0,06 *(0,671)* |
| **Privado c/ Carteira (% ocup.)** | 39,44% | 37,51% | 38,23% | **-2,93 p.p.** *(0,000)* | **+0,96 p.p.** *(0,027)* | **-1,97 p.p.** | **+0,23** *(0,016)* |
| **Sem Carteira Priv.+Dom. (% ocup.)** | 16,17% | 17,68% | 17,17% | **+0,84 p.p.** *(0,011)* | +0,22 p.p. *(0,355)* | **+1,06 p.p.** | +0,18 *(0,108)* |
| **Conta Própria (% ocup.)** | 23,32% | 25,45% | 25,33% | **+2,03 p.p.** *(0,000)* | +0,28 p.p. *(0,474)* | **+2,31 p.p.** | **-0,22** *(0,033)* |
| **Informalidade Oficial IBGE 8529 (%)** | 39,01% *(15Q4+)* | 38,83% | 37,40% | **+0,89 p.p.** *(0,028)* | **-1,55 p.p.** *(0,002)* | **-0,66 p.p.** | **+0,20** *(0,004)* |
| **Taxa de Desocupação (%)** | 8,97% | 7,48% | 5,53% | **+3,75 p.p.** *(0,000)* | **-4,59 p.p.** *(0,000)* | **-0,85 p.p.** | **-1,01** *(0,000)* |
| **Rendimento Real Habitual (R$ / 100ln)** | R$ 3.284 | R$ 3.438 | R$ 3.788 | **+2,16%** *(0,006)* | +3,27% *(0,208)* | **+5,43%** | +0,13 *(0,683)* |

**Leitura equilibrada (sem viés ideológico):**
- **O que explica a tese crítica / estruturalista:** Mesmo após controlar pelo ciclo econômico e atingir o menor desemprego da série (`5,15%` em `2026Q3`), o mercado de trabalho brasileiro **não retornou à estrutura CLT de 2012–2014**: a fatia de assalariados formais permanece **`-2,89 p.p.`** abaixo do regime pré-2017 e a conta própria ("uberização"/PJ/MEI) permanece **`+2,31 p.p.`** acima (quebra altamente significativa exatamente em `2017Q4`, embora confundida em parte com a ressaca da recessão de 2015–2016 e a difusão de plataformas digitais).
- **O que explica a tese pró-reforma / de dinamismo recente:** A **desocupação** despencou pós-2020 (`-4,59 p.p.`), o **rendimento médio real habitual** atingiu o recorde da série (`R$ 3.788` na média `2026Q1–Q3`, `+5,4%` líquido) e a **informalidade oficial do IBGE (`8529`)** caiu **`-1,55 p.p.`** pós-2020 (para `37,40%` em 2026) — reflexo de que grande parte da expansão da conta própria ocorreu via **MEI / CNPJ formalizado**, que conta como formal na definição do IBGE mas não como CLT.

---

## Seção 5 — Entregável 2: Validação Local dos 2 Módulos GPU e Arquitetura para Google Colab Pro

Antes de entregar o notebook [`colab_gpu_macro_brasil.ipynb`](colab_gpu_macro_brasil.ipynb), o seu núcleo exato em PyTorch foi executado e auditado localmente em modo reduzido via [`scripts/testar_nucleo_gpu_local.py`](scripts/testar_nucleo_gpu_local.py) (`resultados/validacao_local_gpu.json`). **Resultado: `VALIDADO_100PCT_SEM_ERROS` (0 NaNs, 0 erros de shape, 100% draws BVAR estáveis, execução local em `0,79 s`).**

### 5.1 Prévia Validada do Módulo GPU 1 — BVAR Bayesiano Minnesota (`float64`)
No teste local (`400` draws em CPU; escalará automaticamente para **`10.000` draws em `float64` na GPU A100/L4**):
- **Mudança de Regime (`2003–2014` vs. `2015–2025`, BVAR 9 variáveis):**
  - Choque de `+1 DP` no Câmbio Efetivo Real sobre FBKF em $h=8$: passou de **`-0,49%`** `[-0,87; -0,18]` em `2003–2014` para **`+0,39%`** `[-0,15; +1,07]` em `2015–2025` (inversão de sinal entre regimes!).
  - Choque de `+1 DP` no Juro Real sobre FBKF em $h=8$: ficou mais contracionista no regime recente (`-0,14%` em `2003–2014` → **`-0,41%`** `[-0,99; +0,10]` em `2015–2025`).
- **Extensão de 10 Variáveis (`2009–2025` com `GND 4` e `Crédito Total`):**
  - Choque `+1 DP` em `GND 4` → FBKF em $h=8$: **`+1,43%`** (`[+0,67; +2,25]`, 100% positivo na banda de credibilidade 68%).
  - Choque `+1 DP` em `Crédito Total` → FBKF em $h=8$: **`+0,64%`** (`[+0,13; +1,21]`, 100% positivo na banda de credibilidade 68%).

### 5.2 Prévia Validada do Módulo GPU 2 — ABM/HANK Heterogêneo (Calibrado em `2025Q4`)
No teste local (`10.000` famílias + `1.000` firmas; escalará automaticamente para **`500.000` famílias + `20.000` firmas na A100** ou **`200.000` famílias + `10.000` firmas na L4/T4**, além da **grade de sensibilidade de 36 simulações** $\phi_d \times \lambda_{\text{infra}}$):

| Cenário no ABM/HANK ($T+20$, teste local `10k` famílias) | Δ PIB vs. Base (%) | FBKF (% PIB) | Ind./VA (%) | IPCA (%) | Juro Real (%) | DBGG (% PIB) | Δ DBGG (p.p.) | Gini | Renda 40% Pobres | Formal (%) | Desocup. (%) | Falência Ind. (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline (Inércia 2025)** | 0,00% | 17,20 | 12,71 | 1,80 | 4,55 | 108,92 | 0,00 | 0,5027 | 101,86 | 41,91 | 8,85 | **2,86%** |
| **Pacote 1 — Austeridade Pura** | -0,65% | 17,16 | 12,73 | 1,80 | 3,85 | 102,62 | **-6,30** | 0,5060 | 97,45 | 40,24 | 9,96 | 2,14% |
| **Pacote 2 — Desenvolvimentista** ($\phi_d=0{,}10$) | +4,20% | 18,66 | **15,32** | 3,26 | 7,99 | 113,93 | **+5,02** | 0,4962 | 116,08 | 49,56 | 5,09 | 0,00% |
| *↳ Pacote 2 (sensib. $\phi_d=0{,}02, \lambda_{\text{infra}}=0{,}16$)* | *+5,22%* | *19,05* | *15,33* | *3,40* | *6,08* | *107,51* | ***-1,41*** | *0,4950* | *119,54* | *50,26* | *4,63* | *0,00%* |
| *↳ Pacote 2 (sensib. $\phi_d=0{,}20, \lambda_{\text{infra}}=0{,}04$)* | *+3,07%* | *17,98* | *15,35* | *3,14* | ***11,63*** | *124,05* | ***+15,13*** | *0,4983* | *112,31* | *48,80* | *5,60* | ***1,43%*** |
| **Pacote 3 — Produtividade & Crédito** | +6,90% | 18,31 | 14,28 | 1,80 | 4,02 | 91,92 | **-17,00** | **0,4957** | 115,19 | **50,83** | 5,54 | 0,00% |
| **Pacote 4 — Híbrido ("Pacto de Saída")** | **+6,93%** | **19,03** | 14,62 | 2,13 | 4,83 | 94,36 | **-14,56** | 0,4969 | **116,75** | 49,96 | 5,32 | 0,00% |

**Síntese da arquitetura GPU:** A tabela acima já demonstra o poder analítico de combinar agentes heterogêneos e sensibilidade estrutural:
- A **Austeridade Pura (Pacote 1)** melhora a dívida (`-6,3 p.p.`), mas cobra preço social e cíclico (queda de renda dos 40% mais pobres e alta do Gini e do desemprego).
- O **Impulso Desenvolvimentista (Pacote 2)** promove a maior reindustrialização (`15,32%` VA), mas sua sustentabilidade fiscal depende criticamente de **dois parâmetros incertos** ($\phi_d$ e $\lambda_{\text{infra}}$): vai de `-1,41 p.p.` na DBGG (se risco for baixo e obras tiverem alto retorno) até **`+15,13 p.p.` na DBGG com juro real de `11,6%` e volta das falências industriais** (se risco fiscal disparar e obras tiverem baixo retorno)!
- Os **Pacotes 3 (Produtividade & Crédito)** e **4 (Pacto Híbrido)** dominam em robustez fiscal-social simultânea — e o notebook Colab Pro permitirá confirmar essa fronteira com **500.000 famílias, 20.000 firmas e 36 pontos completos da grade** na GPU A100, exportando `resultados_colab_gpu.zip` pronto para a auditoria final do **Agente 3**.
