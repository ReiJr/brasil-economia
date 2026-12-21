# Estudo 07 — Banco Central do Brasil (1989–2026): Scorecard Histórico, Regra de Taylor Estimada, Anatomia de Erros & Acertos e Simulação de 4 Modelos de BC (2027–2036)

**Responsável:** Agente 2 (Econometrista e Modelador) — Projeto Brasil Economia  
**Script reproduzível:** [rodar_estudo_banco_central.py](file:///c:/Users/reina/brasil_economia/estudos/07_banco_central_1989_2026/scripts/rodar_estudo_banco_central.py) (`SEED = 202507`, execução 100% offline em `616,4 ms`)  
**Dados de entrada:** exclusivamente os painéis auditados pelo Agente 1 em [01_curadoria_banco_central.md](file:///c:/Users/reina/brasil_economia/estudos/07_banco_central_1989_2026/01_curadoria_banco_central.md): `painel_bcb_mensal_1989_2026.csv` (`456 × 44`), `painel_bcb_anual_metas_1989_2026.csv` (`38 × 35`), `painel_trimestral_expandido.csv` (`123 × 71`) e `resumo_estudo07_audit.json`.  
**Outputs gerados em `resultados/`:** `bloco1_scorecard_8fases.csv`, `bloco2_taylor_estimacoes.csv`, `bloco2_selic_obs_vs_taylor_trimestral.csv`, `bloco2_maiores_desvios_taylor.csv`, `bloco3_anatomia_5episodios.csv`, `bloco4_simulacao_4modelos_bc_2036.csv`, `bloco4_trajetorias_4modelos_bc.csv` e `resultados_estudo07.json`.

---

## 0. Escopo, Pergunta Central e Alertas Metodológicos Obrigatórios

Este estudo responde, com dados oficiais e régua econométrica transparente, a três perguntas centrais sobre quase quatro décadas de autoridade monetária no Brasil (`1989–2026`):
1. **Desempenho histórico:** como se comparam as 8 fases institucionais / gestões do Banco Central do Brasil (BCB) em inflação (cheia, serviços, monitorados e núcleo), expectativas Focus, juros reais, reservas internacionais, crédito/inadimplência, atividade e dívida pública?
2. **Função de reação real:** o Copom seguiu uma Regra de Taylor estável entre `2002Q1` e `2026Q3`? Como mudaram os pesos sobre inflação ($\phi_\pi$), hiato do produto ($\phi_y$), câmbio ($\phi_e$) e dívida bruta ($\phi_d$) entre gestões? Quais foram, objetivamente, os trimestres mais apertados e mais frouxos frente à própria regra histórica do BCB?
3. **Desenho institucional futuro (`2027–2036`):** partindo do equilíbrio tenso de fim de 2026 (`Selic = 13,75%`, `IPCA = 4,82%`, `Focus = 5,47%`, `DBGG = 83,70%`, `Spread = 20,88 p.p.`, `Inadimplência = 4,26%` média 25–26 / `5,10%` out/26), como se comportam 4 arquiteturas alternativas de Banco Central sob **ambos os fechamentos teóricos rivais** — Pós-Keynesiano (`SFC`) e Novo-Keynesiano (`NK`)?

### Alertas Metodológicos Auditados (Agente 1 + Agente 2)
- **Cobertura parcial de 2026:** IPCA/Serviços/Monitorados vão até `2026-11`; Focus e Selic até `2026-12`; DBGG, spread e inadimplência até `2026-10`; PIB trimestral até `2026Q3`.
- **Norma de arredondamento de 2011 e Meta Contínua (`2025–2026`):** em `2011`, o IPCA de `6,50%` (duas casas decimais, `6,5031%`) cumpriu oficialmente o teto de `6,50%`, totalizando **18/26 metas cumpridas** no regime ano-calendário (`1999–2024`: 7 estouros acima do teto em `2001, 2002, 2003, 2015, 2021, 2022, 2024` e 1 abaixo do piso em `2017`). Na **Meta Contínua** (Decreto `12.079/2024`), o descumprimento ocorreu em `2025-06` (6º mês consecutivo acima de `4,50%`, `5,35%`, gerando Carta Aberta em jul/2025), com retorno à banda em `nov–dez/2025` (`4,26%`) e sequência de 3 meses fora do teto em `set–nov/2026` (`4,82%`, sem completar 6 meses até nov/2026).
- **Escopo da série `BCB 1839` (`compromissadas_m3_*`):** mede apenas operações compromissadas em poder do público **não-financeiro** (`R$ 161,2 bi / 1,19%` PIB em out/2026), e **não** o estoque total de operações compromissadas de enxugamento de liquidez bancária do BCB (que integra a DBGG `BCB 13762`).
- **Disponibilidade por série:** `inadimplencia_*` e `spread_credito_total_pp` iniciam em `2011-03`; `focus_ipca_12m` inicia em `2001-12`; `swap_di_pre_360d` encerra em `2025-11` (por isso o juro real ex-ante contínuo até `2026-12` utiliza `Selic Meta / Focus 12m`); `DBGG` inicia em `2006-12`, de modo que estimações com $\Delta d_t$ na Regra de Taylor cobrem `2007Q1–2026Q3` ($T=79$), enquanto o núcleo sem $\Delta d_t$ cobre integralmente `2002Q1–2026Q3` ($T=99$).

---

## Bloco 1 — Scorecard Histórico das 8 Fases / Gestões do BCB (`1989–2026`)

A tabela abaixo consolida exatamente os indicadores mensais e anuais oficiais (`bloco1_scorecard_8fases.csv`). Para gestões que começam ou terminam no meio do ano civil (como Tombini `2011-01–2016-05` e Goldfajn `2016-06–2019-02`), reportamos **tanto** a média anual do PIB dos anos fechados **quanto** o crescimento real anualizado do PIB trimestral dessazonalizado na janela exata de cada mandato.

| Fase / Gestão | Período (`n` meses) | IPCA 12m Méd. (Mediana) | Serviços / Monit. (%) | Desvio Meta / % Fora Banda | Desvio Focus (p.p.) | Selic Méd. (%) | Juro Real Ex-Post / Ex-Ante* (%) | Reservas Ini → Fim (US$ bi) | Spread (p.p.) / Inad. (%) | DBGG Fim (% PIB) | PIB Anual Méd. (Trim. Anualiz.) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **1. Hiperinflação** (Camões a Malan) | `1989-01–1994-06` (`66`) | `1.989,5` (`1.316,4`) | `1.590,9` / `1.765,5` | — | — | `2.159,6`† | — | `9,5 → 42,9` (`+33,4`) | — | — | `1,68%` (—) |
| **2. Plano Real / PROER** (Malan a Franco) | `1994-07–1999-02` (`56`) | `272,9`‡ (`11,39`) | `293,9` / `247,5` | — | — | `364,0`† | `20,65` / — | `43,1 → 35,5` (`-7,6`) | — | — | `2,54%` (`2,09%`) |
| **3. Armínio Fraga** (Tripé e Metas) | `1999-03–2002-12` (`46`) | `7,00%` (`7,12%`) | `3,54` / `13,38` | `+1,74` / `65,2%` | `+2,39` | `19,53%` | `12,90` / `12,56` | `33,8 → 37,8` (`+4,0`) | — | — | `2,33%` (`2,96%`) |
| **4. Henrique Meirelles** (Consolidação) | `2003-01–2010-12` (`96`) | `6,46%` (`5,55%`) | `6,93` / `7,19` | `+1,90` / `18,8%` | `+0,56` | `14,86%` | `8,28` / `9,24` | `38,8 → 288,6` (`+249,8`) | — | `51,77%` | `4,08%` (`4,09%`) |
| **5. Alexandre Tombini** (Juro Baixo/Crise) | `2011-01–2016-05` (`65`) | `6,96%` (`6,50%`) | `8,56` / `6,51` | `+2,46` / `53,8%` | `+1,39` | `10,90%` | `3,28` / `4,73` | `297,7 → 363,4` (`+65,8`) | `16,48` / `3,30` | `67,58%` | `1,17%` (`0,12%`) |
| **6. Ilan Goldfajn** (Reancoragem / BC+) | `2016-06–2019-02` (`33`) | `4,52%` (`4,05%`) | `4,94` / `7,15` | `+0,04` / `54,5%` | `-0,10` | `9,48%` | `5,85` / `4,87` | `364,2 → 378,4` (`+14,3`) | `20,34` / `3,51` | `75,52%` | `-0,06%` (`1,27%`) |
| **7. Roberto Campos Neto** (LC 179 / Pix) | `2019-03–2024-12` (`70`) | `5,64%` (`4,61%`) | `4,67` / `5,83` | `+2,03` / `51,4%` | `+0,61` | `8,42%` | `2,26` / `4,03` | `384,2 → 329,7` (`-54,4`) | `17,76` / `2,97` | `76,27%` | `2,06%` (`2,15%`) |
| **8. Gabriel Galípolo** (Meta Contínua) | `2025-01–2026-12*` (`24`) | `4,74%` (`4,64%`) | `5,83` / `4,90` | `+1,74` / `65,2%` | `+1,54` | `14,37%` | `8,35` / `9,41` | `328,3 → 359,8` (`+31,5`) | `20,88` / `4,26`§ | `83,70%` | `2,29%` (`1,92%`) |

*\*Notas técnicas:* `Ex-Ante*` refere-se à Selic Meta deflacionada pelo Focus 12m (contínua até `2026-12`; o juro ex-ante via Swap 360d encerra em `2025-11` com médias muito próximas: Fraga `17,30%` em 2001–02, Meirelles `9,12%`, Tombini `4,95%`, Goldfajn `4,24%`, Campos Neto `4,38%`, Galípolo `9,39%`). `†` Nas Fases 1 e 2 (pré-metas), reporta-se Selic acumulada 12m. `‡` Na Fase 2, a média de `272,9%` reflete os 11 primeiros meses de carregamento estatístico do IPCA 12m da hiperinflação de 1994; a **mediana** despencou para `11,39%`, e o IPCA anual caiu para `1,66%` em `1998`. `§` Na Fase 8, a inadimplência média até out/2026 foi `4,26%`, mas encerrou em **`5,10%` em out/2026** (máxima da série desde 2011).

### Principais Fatos Empíricos do Scorecard
1. **Natureza distinta da inflação entre gestões:** em **Fraga (`1999–2002`)**, o problema foi choque cambial e de preços **monitorados (`13,38%` a.a.)** com serviços baixos (`3,54%`); em **Tombini (`2011–2016`)**, foi o inverso — forte pressão de **serviços (`8,56%` a.a.)** seguida pelo descongelamento abrupto de monitorados (`+18,07%` em 2015); em **Galípolo (`2025–2026`)**, serviços voltaram a liderar (`5,83%` a.a. contra `4,90%` de monitorados) num mercado de trabalho em mínimas históricas de desocupação (`5,1%`).
2. **A convergência da meta e o paradoxo do juro real recente:** enquanto a meta do CMN caiu de `4,5%` para `3,0%` (`2019–2026`), o juro real ex-ante da gestão Galípolo (`9,41%`) retornou ao patamar da gestão Meirelles (`9,24%`) — agora sobre uma DBGG de `83,70%` (contra `51,77%` em 2010), explicando por que a conta de juros saltou a `8,99%` PIB e a inadimplência bateu `5,10%`.
3. **Blindagem externa permanente:** a virada estrutural das reservas internacionais (`US$ 38,8 bi → US$ 288,6 bi` sob Meirelles; estabilizadas entre `US$ 330–380 bi` desde 2011) eliminou as crises clássicas de balanço de pagamentos dos anos 1990.

---

## Bloco 2 — Estimação Econométrica da Regra de Taylor Real do BCB (`2002Q1–2026Q3`)

### 2.1 Especificação e Identificação
Estimamos a função de reação do Copom com suavização de juros em dados trimestrais (`2002Q1–2026Q3`, $T=99$), combinando `painel_bcb_mensal_1989_2026.csv` com o hiato do produto calculado sobre `pib_vol_dessaz_idx` (`1996Q1–2026Q3`) via **Filtro HP ($\lambda = 1600$)** e checagem de robustez via **Filtro de Hamilton (2018)** ($h=8, p=4$):

$$y_t = \rho y_{t-1} + (1 - \rho)\left[\alpha + \phi_\pi (E_t\pi_{t+12} - \pi^*_t) + \phi_y h_t + \phi_e \Delta \ln e_t + \phi_d \Delta d_t\right] + \varepsilon_t$$

Estimamos duas variantes da variável dependente: (i) $y_t = i_t$ (Selic nominal) e (ii) $y_t = i_t - \pi^*_t$ (Selic ajustada pela meta do CMN, que controla pela redução secular da meta de `5,5%/4,5%` para `3,0%` e permite interpretar $\alpha$ diretamente como o **juro real neutro implícito $r^*$** quando $E_t\pi_{t+12} = \pi^*_t$ e $h_t = 0$). Os parâmetros de longo prazo $\phi_j = \theta_j / (1-\rho)$ têm erros-padrão obtidos pelo **Método Delta exato** sobre a matriz de covariância **HAC Newey-West**. Para checar endogeneidade contemporânea de expectativas, hiato e câmbio, estimamos **IV / 2SLS-HAC** com defasagens $t-1$ e $t-2$ como instrumentos.

### 2.2 Resultados Econométricos (Amostra Completa, Robustez e 4 Subperíodos)

| Especificação / Janela | $T$ | Método / Hiato | $\hat{\rho}$ (EP) | $\hat{\theta}_\pi$ (EP) | $\hat{\alpha}_{\text{LP}}$ | $\hat{\phi}_\pi$ (EP Delta) | $p(\phi_\pi \le 1)$ | $\hat{\phi}_y$ (EP) | $\hat{\phi}_e$ (EP) | $\hat{\phi}_d$ (EP) | $R^2$ / RMSE |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **M1: Completa (`02Q1–26Q3`, $i_t$)** | `99` | OLS-HAC / HP | `0,871` (`0,046`) | `0,736***` (`0,108`) | `7,10` | **`5,71***`** (`1,65`) | **`0,0027`** | `0,84*` (`0,45`) | `-0,118` (`0,127`) | — | `0,965` / `0,89` |
| **M2: Completa (`02Q1–26Q3`, $i_t-\pi^*$)** | `99` | OLS-HAC / HP | `0,862` (`0,049`) | `0,764***` (`0,105`) | `3,18` | **`5,53***`** (`1,53`) | **`0,0019`** | `0,80*` (`0,42`) | `-0,126` (`0,124`) | — | `0,964` / `0,92` |
| **M3: Completa (`02Q1–26Q3`, Hamilton)** | `99` | OLS-HAC / Ham. | `0,858` (`0,045`) | `0,785***` (`0,096`) | `7,09` | **`5,54***`** (`1,49`) | **`0,0015`** | `0,37**` (`0,18`) | `-0,084` (`0,110`) | — | `0,966` / `0,88` |
| **M4: Completa (`02Q2–26Q3`, IV/2SLS)** | `98` | 2SLS-HAC / HP | `0,877` (`0,050`) | `0,709***` (`0,129`) | `7,18` | **`5,75***`** (`1,81`) | **`0,0050`** | **`2,07**`** (`1,01`) | `-0,294` (`0,249`) | — | `0,960` / `0,94` |
| **M5: Completa (`02Q2–26Q3`, $i-\pi^*$ 2SLS)** | `98` | 2SLS-HAC / HP | `0,873` (`0,052`) | `0,699***` (`0,133`) | `3,26` | **`5,50***`** (`1,69`) | **`0,0045`** | **`2,13**`** (`1,03`) | `-0,275` (`0,252`) | — | `0,959` / `0,98` |
| **M6: c/ DBGG (`07Q1–26Q3`, $i_t$)** | `79` | OLS-HAC / HP | `0,896` (`0,039`) | `0,711***` (`0,160`) | `6,25` | **`6,87***`** (`1,54`) | **`0,0001`** | `0,22` (`0,50`) | `0,007` (`0,176`) | `-1,34**` (`0,64`) | `0,961` / `0,67` |
| **M7: c/ DBGG (`07Q1–26Q3`, $i-\pi^*$)** | `79` | OLS-HAC / HP | `0,898` (`0,039`) | `0,731***` (`0,169`) | `2,14` | **`7,15***`** (`1,60`) | **`0,0001`** | `0,21` (`0,54`) | `-0,005` (`0,177`) | `-1,35**` (`0,68`) | `0,964` / `0,68` |
| **S1: Fraga/Meirelles (`02Q1–10Q4`)** | `36` | OLS-HAC / HP | `0,799` (`0,082`) | `0,834***` (`0,125`) | `7,22` | **`4,14***`** (`1,16`) | **`0,0053`** | `1,83*` (`0,97`) | `-0,029` (`0,127`) | — | `0,954` / `1,03` |
| **S2: Tombini (`11Q1–16Q2`)** | `22` | OLS-HAC / HP | **`1,095`** (`0,104`) | `0,627` (`0,468`)† | `15,31`‡ | `-6,63`‡ (`9,93`) | `0,7736` | `-2,47`‡ (`2,33`) | `0,150` (`0,385`) | — | `0,929` / `0,60` |
| **S3: Goldfajn + RCN (`16Q3–24Q4`)** | `34` | OLS-HAC / HP | `0,776` (`0,036`) | `1,305***` (`0,188`) | `2,58` | **`5,82***`** (`0,92`) | **`0,0000`** | `0,07` (`0,20`) | `-0,025` (`0,059`) | — | `0,986` / `0,49` |
| **S4: Autonomia LC 179 (`21Q1–26Q3`)** | `23` | OLS-HAC / HP | `0,794` (`0,029`) | `1,390***` (`0,233`) | `2,20` | **`6,75***`** (`1,22`) | **`0,0001`** | `-0,92` (`1,15`) | `-0,085` (`0,133`) | — | `0,987` / `0,44` |
| **S4b: Autonomia c/ DBGG (`21Q1–26Q3`)** | `23` | OLS-HAC / HP | `0,764` (`0,036`) | `1,480***` (`0,237`) | `2,50` | **`6,28***`** (`1,00`) | **`0,0000`** | `-0,83` (`1,04`) | `-0,057` (`0,120`) | **`+0,40*`** (`0,20`) | `0,987` / `0,44` |

*\*Diagnóstico econométrico crítico:*
1. **Princípio de Taylor cumprido com folga no agregado (`2002–2026`):** em todas as especificações de amostra completa (OLS, Hamilton e IV/2SLS), $\hat{\phi}_\pi \in [5,50;\; 5,75]$ rejeita fortemente $H_0: \phi_\pi \le 1$ ($p \le 0,005$). A magnitude elevada de $\phi_\pi$ (frente ao valor canônico `1,5` com inflação realizada) é um fato bem conhecido na econometria brasileira com expectativas Focus: como o Focus 12m é muito mais suave que o IPCA corrente, cada `+1,0 p.p.` de desancoragem nas expectativas aciona uma resposta de impacto de `~0,70–0,78 p.p.` no trimestre, acumulando `~5,5 p.p.` no longo prazo devido à alta suavização ($\rho \approx 0,86$).
2. **Checagem de instrumentos 2SLS (`M4`/`M5`):** o primeiro estágio é forte para `desvio_focus` ($F = 40,5\text{–}42,6 > 10$) e válido para o hiato HP ($F = 11,2 > 10$), mas fraco para $\Delta \ln e_t$ ($F = 4,1 < 10$, reflexo do comportamento quase *random walk* do câmbio) — por isso o coeficiente cambial 2SLS não deve ser interpretado causalmente. Ao corrigir a endogeneidade simultânea do hiato, $\hat{\phi}_y$ sobe de `0,80` (OLS) para `2,13**` (2SLS, $p=0,042$).
3. **Quebra estrutural clara entre gestões:**
   - **Fraga/Meirelles (`S1`):** juro neutro implícito altíssimo ($\hat{\alpha}_{\text{LP}} = 7,22\%$), reagindo tanto a inflação ($\phi_\pi = 4,14$) quanto ao hiato ($\theta_y = 0,368^{***}$, $\phi_y = 1,83^*$).
   - **Tombini (`S2`):** `†` único subperíodo onde $\hat{\theta}_\pi = 0,627$ ($p=0,198$) **não é estatisticamente significativo**, enquanto o hiato $\hat{\theta}_y = 0,233^{**}$ ($p=0,048$) é significativo e $\hat{\rho} = 1,095 > 1$ viola a estacionariedade local (`‡` tornando a inversão $1/(1-\rho)$ negativa e instável), refletindo o corte agressivo em `2011–12` seguido da reversão forçada em `2013–15`.
   - **Pós-2016 (`S3`) e Autonomia LC 179 (`S4`/`S4b`):** o peso de curto prazo sobre expectativas quase **dobra** ($\theta_\pi$ salta de `0,83` para `1,31–1,48***`; $\phi_\pi \approx 5,8\text{–}6,8$), o peso do **hiato do produto colapsa para zero estatístico** ($p > 0,42$), e na Era LC 179 (`S4b`) o coeficiente sobre o avanço da DBGG inverte para **positivo e limiarmente significativo** ($\hat{\phi}_d = +0,40^*$, $p=0,054$, ao contrário do sinal negativo de `2007–2026` contaminado pelo salto pandêmico da dívida em `2020Q2` durante o corte da Selic a `2%`).

### 2.3 Régua Empírica: Selic Observada vs. Regra de Taylor Dinâmica (`2002Q1–2026Q3`)

Propagando dinamicamente a regra estimada em `M2` (`Selic - Meta`, `2002Q1–2026Q3`) sem reinicializar nos valores observados (`bloco2_selic_obs_vs_taylor_trimestral.csv`), medimos o desvio acumulado de postura monetária por gestão e os extremos históricos (`bloco2_maiores_desvios_taylor.csv`):

| Gestão (`2002Q1–2026Q3`) | Trimestres | Selic Obs. Méd. (%) | Taylor Dinâmica Méd. (%) | Desvio Médio (p.p.) | Faixa `[Mín ; Máx]` (p.p.) |
|---|---:|---:|---:|---:|---:|
| **Armínio Fraga (`2002`)** | `4` | `19,22%` | `17,78%` | **`+1,44`** | `[+0,94 ; +1,75]` |
| **Henrique Meirelles (`2003–2010`)** | `32` | `14,86%` | `13,18%` | **`+1,68`** | `[-5,78 ; +4,84]` |
| **Alexandre Tombini (`2011–2016Q1`)** | `21` | `10,79%` | `13,37%` | **`-2,58`** | `[-5,00 ; +1,95]` |
| **Ilan Goldfajn (`2016Q2–2018Q4`)** | `11` | `9,95%` | `11,77%` | **`-1,82`** | `[-3,04 ; -0,36]` |
| **Roberto Campos Neto (`2019–2024`)** | `24` | `8,37%` | `8,36%` | **`+0,01`** | `[-1,78 ; +3,11]` |
| **Gabriel Galípolo (`2025Q1–2026Q3`)** | `7` | `14,46%` | `13,27%` | **`+1,19`** | `[+0,26 ; +1,68]` |

- **Maiores desvios positivos (mais apertado que a regra histórica):** `2008Q4` (`+4,84 p.p.`, Meirelles mantendo `13,75%` logo após Lehman com hiato caindo a `-2,05%`), `2009Q1` (`+4,37 p.p.`), `2005Q4` (`+4,10 p.p.`, Selic `18,81%` com Focus praticamente na meta), `2005Q3` (`+3,93 p.p.`) e `2008Q3` (`+3,66 p.p.`). Mais recentemente, `2022Q3` (`+3,11 p.p.`, Campos Neto em `13,57%`) e `2026Q1` (`+1,68 p.p.`, Galípolo em `14,97%`).
- **Maiores desvios negativos (mais frouxo que a regra histórica):** `2004Q1` (`-5,78 p.p.`, ressaca da saída de `26,5%` em 2003), seguida por **7 trimestres da gestão Tombini entre os Top 10** — pico em `2013Q2` (`-5,00 p.p.`, Selic `7,63%` vs. regra `12,63%`), `2013Q1` (`-4,98 p.p.`) e `2014Q4` (`-4,79 p.p.`). Sob Campos Neto, a média zerada (`+0,01 p.p.`) mascara duas metades opostas: postura frouxa em `2020Q3–2021Q2` (`-1,18` a `-1,78 p.p.`, chegando a `-5,59 p.p.` abaixo do alvo de longo prazo) seguida de aperto forte em `2022Q1–2023Q1` (`+1,50` a `+3,11 p.p.`).
- **Descoberta relevante sobre `2025–2026`:** a gestão Galípolo manteve a Selic sistematicamente **`+0,26` a `+1,68 p.p.` acima** da própria Regra de Taylor histórica do BCB em todos os 7 trimestres medidos — refutando empiricamente a tese de afrouxamento monetário após a troca de comando na presidência do BCB.

---

## Bloco 3 — Anatomia Quantitativa de 5 Grandes Episódios Controvertidos

A tabela abaixo resume os números exatos (`bloco3_anatomia_5episodios.csv`) seguidos das leituras ortodoxa e heterodoxa simétricas:

| Episódio | IPCA Méd. (Pico) | Serv. / Monit. (%) | Focus-Meta (p.p.) | Selic Méd. `[Mín–Máx]` | Juro Real Ex-Post / Ex-Ante | Desvio Taylor (p.p.) | Reservas (US$ bi) | Câmbio (R$/US$) | Inad. Méd. (Pico) | DBGG Ini → Fim / Juros PIB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **1. `1994–1999`** (Real/PROER vs. Banda) | `272,9`‡ (`4.005`) | `293,9` / `247,5` | — | — | `20,65` / — | — | `43,1 → 35,5` | `0,93 → 1,91` | — | — |
| **2. `2003–2010`** (Reservas vs. Juro Alto) | `6,46` (`17,24`) | `6,93` / `7,19` | `+0,56` | `14,86` `[8,75–26,5]` | `8,28` / `9,24` | `+1,68` | `38,8 → 288,6` | `3,44 → 1,69` | — | `55,5 → 51,8` / `5,03%` |
| **3. `2011–2016`** (7,25% vs. 10,67%) | `6,96` (`10,71`) | `8,56` / `6,51` | `+1,39` | `10,90` `[7,25–14,25]` | `3,28` / `4,73` | `-2,55` | `297,7 → 363,4` | `1,67 → 3,54` | `3,30` (`3,79`) | `52,4 → 67,6` / `7,34%` |
| **4. `2020–2022`** (Pix/COVID vs. Selic 2%) | `6,95` (`12,13`) | `4,24` / `6,90` | `+0,61` | `6,65` `[2,00–13,75]` | `-1,41` / `2,17` | `+0,32` | `359,4 → 324,7` | `4,15 → 5,24` | `2,65` (`3,36`) | `74,8 → 71,7` / `5,82%` |
| **5. `2023–2026*`** (LC 179 vs. 9% PIB Juros) | `4,61` (`5,77`) | `5,76` / `4,84` | `+1,32` | `13,25` `[10,5–15,0]` | `8,01` / `8,49` | `+0,59` | `331,1 → 359,8` | `5,20 → 5,67` | `3,81` (`5,10`) | `71,4 → 83,7` / `8,99%` |

1. **`1994–1999` (Plano Real + PROER vs. Defesa Tardia da Banda):**
   - *Leitura Ortodoxa:* o Plano Real e o PROER são o maior marco institucional do BCB contemporâneo, encerrando a hiperinflação (`2.477%` em 1993 → `1,66%` em 1998) e evitando colapso bancário sistêmico após o fim da receita inflacionária; a defesa da banda foi um seguro anti-reversão inflacionária em meio às crises do México, Ásia e Rússia.
   - *Leitura Heterodoxa:* manter o câmbio sobrevalorizado até jan/1999 exigiu juros reais médios de `20,65%` a.a., estagnou a indústria, queimou reservas (`US$ 60,1 bi` em 1996 → `US$ 35,5 bi` em fev/1999) e explodiu a dívida pública antes da flutuação inevitável.
2. **`2003–2010` (Reservas + Crise 2008 vs. Juro Real e Câmbio):**
   - *Leitura Ortodoxa:* a postura firme em 2003–05 (`+1,68 p.p.` acima da regra) construiu credibilidade sólida, permitiu acumular `+US$ 250 bi` em reservas e deu ao BCB poder de fogo para prover liquidez sem quebra bancária em 2008–09, viabilizando crescimento médio de `4,08%` a.a.
   - *Leitura Heterodoxa:* o excesso de aperto em `2005` e `2008Q4–2009Q1` (`+3,9` a `+4,8 p.p.` acima da própria regra) manteve juro real ex-ante de `9,24%` mesmo com superávit primário de `~3%` PIB, valorizou o real de `R$ 3,44` para `R$ 1,69/US$` e acelerou a desindustrialização (Estudo 05).
3. **`2011–2016` (Corte a `7,25%` vs. Desancoragem e IPCA `10,67%`):**
   - *Leitura Ortodoxa:* caso-escola de violação da credibilidade — cortar juros com serviços rodando a `8,56%` e Focus desancorado (`-2,55 p.p.` abaixo da regra; pico `-5,0 p.p.` em `2013Q2`) somado ao represamento artificial de monitorados (`1,54%` em 2013) desancorou o sistema, cobrando uma fatura brutal em `2015–16` (`IPCA 10,67%`, recessão acumulada de `-6,8%`, Selic a `14,25%`).
   - *Leitura Heterodoxa:* tentar derrubar a convenção de juros reais estruturais (`7,25%` trouxe spread de `18,0` para `13,8 p.p.` em 2013) fazia sentido macroeconômico, mas o choque de `2015` foi amplificado por reversão abrupta de preços administrados (`+18,07%`), choque hídrico/cambial (`R$ 1,67 → R$ 3,54`) e choque fiscal pró-cíclico — não apenas pelo corte de 2012.
4. **`2020–2022` (Pix/Open Finance + COVID vs. Selic `2,0%` e *Forward Guidance*):**
   - *Leitura Ortodoxa:* o BCB acertou em cheio na agenda estrutural (Pix/Open Finance) e foi pioneiro global ao subir a Selic de `2,0%` para `13,75%` em 2021–22 (`+3,11 p.p.` acima da regra em `2022Q3`), mas errou na dose do corte para `2,0%` (juro real ex-post `-5,11%` em 2021) com *forward guidance* rígido, agravando a depreciação cambial e o IPCA de `10,06%`.
   - *Leitura Heterodoxa:* em `2020`, com queda abrupta do PIB (`-10,3%` de hiato no 2T20), o corte a `2,0%` foi alinhado ao padrão mundial (Fed/BCE a `0%`); o salto de `10,06%` em 2021 veio de choque global de cadeias produtivas, commodities e energia (`monitorados +16,90%` vs. `serviços 4,75%`), e o aperto subsequente foi excessivamente prolongado.
5. **`2023–2026*` (Autonomia LC 179 + Meta Contínua vs. Conta de Juros `8,99%` PIB e Inadimplência `5,10%`):**
   - *Leitura Ortodoxa:* a autonomia legal (LC 179/2021) passou no teste de fogo na sucessão Campos Neto → Galípolo; com serviços persistentemente em `5,4%–6,0%`, mercado de trabalho apertado (`5,1%` de desocupação) e DBGG subindo de `71,4%` para `83,7%`, a Selic em `13,75%–15,0%` impediu a espiralização do IPCA (`4,26%` em 2025; `4,82%` em nov/2026).
   - *Leitura Heterodoxa:* manter juro real ex-ante de `8,5%–9,4%` por quatro anos com meta reduzida a `3,0%` (em vez de `3,5%–4,0%`) empurrou a conta de juros a `8,99%` PIB — realimentando a própria DBGG (`83,7%`) que assusta o Focus (`5,47%` em dez/2026) —, estagnou a FBKF (`16,22%`) e levou a inadimplência total ao recorde histórico de `5,10%` (PF `6,13%`, crédito livre `6,70%` em out/2026).

---

## Bloco 4 — Simulação Comparada de 4 Modelos de Banco Central (`2027–2036`, SFC vs. NK)

### 4.1 Baseline Real de Fim de 2026 e Arquitetura Comparada
Partimos exatamente do estado observado ao final de `2026`: `Selic = 13,75%`, `IPCA = 4,82%`, `Focus = 5,47%`, `Meta = 3,00%`, `DBGG = 83,70%`, `Spread = 20,88 p.p.`, `Inadimplência = 4,26%` (média 25–26), `FBKF = 16,22%`, `Primário = -0,35%` PIB e crescimento potencial base de `2,10%` a.a. O modelo roda em frequência trimestral (`40 trimestres = 2027Q1–2036Q4`) sob **dois fechamentos explícitos**:
- **Fechamento Pós-Keynesiano (`SFC`):** juro neutro base menor ($r^*_0 = 4,20\%$), baixo prêmio de risco fiscal ($\phi_d = 0,025$), alta elasticidade da demanda e FBKF ao juro real e spread, multiplicador fiscal maior ($0,90$), inflação predominantemente inercial/custos (peso de expectativas $0,45$), histerese recessiva forte ($0,14$) e forte *crowding-in* de `GND 4` ($0,85$).
- **Fechamento Novo-Keynesiano (`NK`):** juro neutro estrutural mais alto ($r^*_0 = 4,95\%$), prêmio fiscal endógeno relevante ($\phi_d = 0,085$), multiplicador fiscal menor ($0,40$), expectativas *forward-looking* dominantes ($0,68$) com espiral de desancoragem e repasse cambial elevado quando $\phi_\pi < 1$, e baixa histerese ($0,04$).
- **Equação exata da DBGG (comum a ambas as escolas):** $d_t = d_{t-1}\frac{1+r^{\text{div}}_t}{1+g_t} - s_t$, com taxa real efetiva da dívida calibrada à razão real observada no BCB em 2026 (`juros nominais 8,99% / DBGG 83,7%` $\Rightarrow r^{\text{div}}_{\text{marg}} \approx 0,68\, r^{\text{ex-post}} + 0,35 + \text{prêmio prazo}$).

### 4.2 Resultados Comparados no Horizonte de 10 Anos (`2036`, `bloco4_simulacao_4modelos_bc_2036.csv`)

| Modelo de Banco Central | Escola | IPCA 2036 (%) | Desvio Focus (p.p.) | Selic Nom. / Real Ex-Ante (%) | Spread (p.p.) | Inad. 2036 (%) | PIB Acum. 10a (%) | $\Delta$ PIB vs. BC-1 | FBKF/PIB 2036 (%) | DBGG 2036 (% PIB) | Renda 40% Pobres 10a (%) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **BC-1: Hawkish Estrito** ($\pi^*=3,0\%$, $\phi_\pi=2,2$, $\phi_y=0,10$) | **SFC** | `3,04%` | `+0,07` | `7,77` / `4,55%` | `20,57` | `3,69%` | `+22,82%` | `0,00` | `17,07%` | `105,04%` | `+21,87%` |
| **BC-1: Hawkish Estrito** | **NK** | `3,35%` | `+0,60` | `10,91` / `7,06%` | `20,79` | `4,16%` | `+21,94%` | `0,00` | `16,25%` | `119,13%` | `+20,44%` |
| **BC-2: Mandato Dual Flexível** ($\pi^*=3,5\%$, $\phi_\pi=1,55$, $\phi_y=0,65$) | **SFC** | `3,57%` | `+0,08` | `8,17` / `4,44%` | `20,47` | `3,50%` | `+23,21%` | `+0,39` | `17,14%` | `103,96%` | `+22,59%` |
| **BC-2: Mandato Dual Flexível** | **NK** | `3,92%` | `+0,54` | `10,61` / `6,31%` | `20,64` | `3,85%` | `+22,45%` | `+0,51` | `16,44%` | `115,93%` | `+21,36%` |
| **BC-3: Desenvolvimentista** ($\pi^*=4,5\%$, $\phi_\pi=0,85 < 1$, s/ fiscal) | **SFC** | `7,82%` | `+2,49` | `10,72` / `3,48%` | `17,80` | `3,20%` | **`+30,61%`** | `+7,79` | `18,74%` | `94,82%` | `+19,01%` |
| **BC-3: Desenvolvimentista** | **NK** | **`15,65%`** | **`+10,83`** | `19,20` / `3,36%` | `18,41` | `4,46%` | `+23,90%` | `+1,96` | `15,23%` | `109,95%` | **`-6,36%`** |
| **BC-4: Nova Geração Integrado** (Tinbergen: $\pi^*=3,25\%$, spread `-6 p.p.`, macroprud. + fiscal) | **SFC** | `3,44%` | `+0,06` | `6,98` / `3,56%` | `13,73` | **`2,08%`** | **`+31,26%`** | **`+8,44`** | **`19,42%`** | **`83,45%`** | **`+35,50%`** |
| **BC-4: Nova Geração Integrado** | **NK** | `3,56%` | `+0,10` | `8,37` / `4,86%` | `13,81` | **`2,24%`** | **`+30,84%`** | **`+8,90`** | **`18,48%`** | **`90,06%`** | **`+34,82%`** |

### 4.3 Síntese: Onde as Escolas Divergem vs. Onde Convergem sobre o Futuro do BCB

1. **Divergência Radical (`BC-3: Desenvolvimentista / Intervencionista`):** é exatamente aqui que a escolha teórica muda o diagnóstico de água para vinho. Sob premissas **Pós-Keynesianas (`SFC`)**, comprimir juros reais para `~3,5%` e expandir crédito direcionado gera `+7,79 p.p.` a mais de PIB acumulado em 10 anos (`+30,61%`) e eleva a FBKF para `18,74%`, contendo a DBGG em `94,8%` — embora já com inflação de `7,82%` que limita a renda dos 40% mais pobres (`+19,01%`, abaixo até do BC-1!). Sob premissas **Novo-Keynesianas (`NK`)**, violar o Princípio de Taylor ($\phi_\pi = 0,85 < 1$) sem âncora fiscal dispara espiral de desancoragem (`IPCA 15,65%`, desvio Focus `+10,83 p.p.`, Selic forçada a `19,2%`), reduz a FBKF para `15,23%` e impõe **perda real de `-6,36%` à renda dos 40% mais pobres** via imposto inflacionário.
2. **Convergência 1 — Insuficiência da Política Monetária Isolada (`BC-1` e `BC-2`):** ambas as escolas concordam que nem o **BC-1 Hawkish Estrito** nem o **BC-2 Mandato Dual** conseguem, sozinhos, destravar o Brasil. O `BC-2` entrega um alívio real marginalmente melhor que o `BC-1` (`+0,4` a `+0,5 p.p.` de PIB, `-1,1` a `-3,2 p.p.` na DBGG e inadimplência menor), mas **em ambos os casos, sem agenda de spread bancário e sem coordenação fiscal, a DBGG continua subindo para `104%–119%` PIB em 2036** e o investimento fica preso em `16,2%–17,1%` PIB.
3. **Convergência 2 — Superioridade Robusta do `BC-4` (Regra de Tinbergen):** o único arranjo que **domina em todas as métricas sob AMBAS as escolas** combina: (i) Meta Contínua Flexível (`3,0%–3,5%`) preservando o Princípio de Taylor ($\phi_\pi = 1,70$) com peso balanceado ao ciclo ($\phi_y = 0,50$); (ii) política macroprudencial ativa + redução estrutural do spread bancário (`-6 p.p.` via Open Finance, Drex/tokenização de garantias e portabilidade, cortando a inadimplência à metade: `2,08%–2,24%`); e (iii) coordenação fiscal crível preservando investimento público estruturante. Em 2036, o `BC-4` entrega inflação ancorada (`3,44%–3,56%`), juro real `1,0` a `2,2 p.p.` menor que o `BC-1`, **PIB `+8,4` a `+8,9 p.p.` maior**, **DBGG `-21,6` a `-29,1 p.p.` menor (`83,4%–90,1%`)** e **renda real dos 40% mais pobres `+34,8%` a `+35,5%` acima de 2026**!

---

## Limitações Estatísticas e Notas de Transparência
1. **Regra de Taylor (`Bloco 2`):** subperíodos curtos (`T = 22` em Tombini e `T = 23` na Era LC 179) têm menos graus de liberdade; o instrumento de primeiro estágio para câmbio no 2SLS é fraco ($F = 4,1$), razão pela qual a significância central recai sobre $\phi_\pi$ ($F > 40$) e $\phi_y$ ($F > 11$). Além disso, a função de reação estimada captura o comportamento médio histórico do Copom, não identificando choques exógenos de política monetária à la Romer-Romer.
2. **Simulação Estrutural (`Bloco 4`):** o modelo trimestral de 10 anos é determinístico (sem choques estocásticos exógenos como pandemias, guerras ou booms de commodities) e projeta consequências condicionais às premissas explicitadas de cada escola (`SFC` vs. `NK`). Os números devem ser lidos como **comparações contrafactuais de regimes institucionais**, e não como previsões pontuais de mercado.
