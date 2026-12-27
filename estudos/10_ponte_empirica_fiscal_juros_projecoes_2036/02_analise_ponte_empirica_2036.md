# Estudo 10 — Ponte Empírica (`Fiscal vs. Juros` × `Projeções 2027–2036`)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 27/12/2026  
**Status:** Concluído e revisado pós-auditoria do Agente 3 (`03_parecer_critico.md`)  
**Script reproduzível:** [`estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/scripts/rodar_estudo10_ancora_empirica.py`](scripts/rodar_estudo10_ancora_empirica.py) (`SEED = 202510`, 100% offline, `N = 5.000` sorteios Monte Carlo, tempo total de CPU `~1,17 s`)  
**Outputs auditáveis:** [`resultados/resultados_estudo10.json`](resultados/resultados_estudo10.json) e 4 CSVs limpos em `resultados/`:
- [`bloco1_parametros_empiricos_estudo05_09.csv`](resultados/bloco1_parametros_empiricos_estudo05_09.csv)
- [`bloco2_comparacao_9presets_sfc_nk_empirico.csv`](resultados/bloco2_comparacao_9presets_sfc_nk_empirico.csv)
- [`bloco3_trajetorias_2026_2036_empirico.csv`](resultados/bloco3_trajetorias_2026_2036_empirico.csv)
- [`bloco4_decomposicao_divergencia_escolas.csv`](resultados/bloco4_decomposicao_divergencia_escolas.csv)

> **Conformidade Estrita com `PROTOCOLO_METODOLOGICO.md`:**  
> Este estudo nasceu de uma auditoria metodológica interna comparando a **Aba 3 (`Estudo 05 — Fiscal vs. Juros`)** com a **Aba 2 (`Projeções 2027–2036`, motor dual `SFC` vs. `NK` de `app.js` v6.2)**. Separa-se estritamente **(1) Fato Empírico** (elasticidades estimadas em `1995–2026`), **(2) Premissa de Escola** (parâmetros estruturais próprios de `NK` e `SFC`) e **(3) Diagnóstico / Trade-off**, expondo de forma simétrica **onde o modelo Ortodoxo (`NK`) exagera e onde o modelo Heterodoxo (`SFC`) exagera**.

---

## Sumário Executivo — A Ponte Entre os Dados Históricos e as Projeções 2036

1. **A tensão identificada entre as Abas 2 e 3 é real e mensurável nos dados:**
   - **Tensão no Modelo Ortodoxo (`NK`):** no Cenário 7 (`L1 — Agenda Liberal-Ortodoxa / Samuel Pessôa`), o `NK` projeta o juro real brasileiro desabando de **`9,18%`** (`2026*`) para **`2,34%`** em `2036` (`-6,84 p.p.`). Nos **5.000 sorteios Monte Carlo da Âncora Empírica (`EMP`)**, a probabilidade de o juro real cair abaixo de `3,0%` em `L1` é **`0,0%`** (`EMP determinístico = 4,63%`; `mediana MC = 4,88% [P10: 3,94% | P90: 6,30%]` — a diferença de `+0,25 p.p.` entre mediana MC e determinístico reflete o viés de Jensen do piso estrutural assimétrico do Resíduo Brasil). Pela decomposição Shapley exata frente ao `EMP` determinístico (`gap total = -2,29 p.p.`), **`-2,62 p.p.`** de queda extra de juro do `NK` (e **`-16,54 p.p.`** de redução extra da DBGG) vêm exclusivamente da premissa teórica do Bloco A — assumir que aperto fiscal + credibilidade evaporam quase todo o **"Resíduo Brasil" (`+3,29` a `+4,05 p.p.`)**, algo jamais observado nos 15 anos de superávit (`1999–2013`, juro ex-ante médio de `8,49%`, mediana `7,69%`, `P10 = 3,29%`).
   - **Tensão no Modelo Heterodoxo (`SFC`):** no Cenário 5 (`P5 — Impulso Desenvolvimentista`), o `SFC` triplica obras (`1,65%` PIB) com aperto mínimo (`15%`) e câmbio `+10%`, mantendo em `2036` o juro real em apenas **`5,72%`**, IPCA em **`3,33%`** e DBGG em `127,1%`. Sob a **Âncora Empírica (`EMP`)** — que incorpora o prêmio emergente de dívida estimado no Estudo 05 (`+0,76 p.p.` por +10 p.p. DBGG em 10Y emergentes; `+0,41 p.p.` na taxa curta), a restrição externa estimada no Brasil (`β = -0,85***` em Transações Correntes por +1 p.p. de FBKF/PIB) e o ponto de partida de pleno emprego (`5,1%` de desocupação em `2026`) — o juro real sobe/fica em **`9,25% [7,43%–11,30%]`**, o IPCA vai a **`4,09% [3,98%–4,22%]`** e a DBGG atinge **`155,2% [141,0%–172,8%]`**. Pela decomposição Shapley, **`-3,17 p.p.`** da subestimação de juro do `SFC` e **`-23,55 p.p.`** de DBGG vêm de minimizar o prêmio emergente/inflação/restrição externa (Bloco B).
2. **Nenhuma das duas escolas vence sozinha — ambas esticam premissas nos extremos e convergem no centro:**
   - A média global do **Score de Aderência Empírica (`0–100`)** nos 9 presets fica em **`75,4` (`SFC`) vs. `67,3` (`NK`)**, mas essa média esconde **falhas graves e simétricas**:
     - Em **`L1 (Agenda Samuel Pessôa)`**, o `NK` registra a **pior aderência de todo o estudo (`43,5 / 100`)** ao evaporar o Resíduo Brasil (`2,34%`), enquanto o `SFC` também cai para **`61,1 / 100`** ao aplicar uma Lei de Kaldor-Verdoorn extrema que anula quase todo o ganho de PTF e spread (`ΔPIB` de apenas `+0,47%`, `-4,52 p.p.` abaixo do `EMP = +4,99%`);
     - Em **`P5 (Impulso Desenvolvimentista)`**, **ambas** recebem notas baixas e quase empatadas (**`SFC 56,4`** vs. **`NK 53,4`**): o `SFC` ignora prêmio emergente e pleno emprego (`juro -3,53 p.p.` abaixo do `EMP`), enquanto o `NK` acentua uma bola de neve extrema (`DBGG 191,8%`, `+36,7 p.p.` acima do `EMP`, `juro 12,26%`).
   - Em contraste, **`P6 (Pacto Híbrido + Produtividade)`** e **`L3 (Equipe Plural Lula IV)`** exibem a **maior convergência empírica** entre as três lentes: no `EMP`, vencem a Inércia em **`100,0%`** dos 5.000 sorteios (`ΔPIB +11,38% [+10,1% a +12,6%]` em `P6`; `+8,26% [+7,3% a +9,3%]` em `L3`), com `Renda 40%` avançando `+10,43%` e `+6,84%`, respectivamente — embora o `EMP` alerte que **estabilizar a DBGG abaixo de `100%` continua difícil** (`63,0%` de probabilidade em `P6`; `29,8%` em `L3`) justamente pela persistência do Resíduo Brasil!
3. **Eficiência computacional (Parecer honesto de Hardware — CPU vs. GPU/Colab):**
   - Todo o estudo (estimações econométricas HAC/TWFE/LP + replicação dos 9 presets + **`5.000` sorteios Monte Carlo × 9 presets × 10 anos = `450.000` passos** vetorizados em NumPy + 432 simulações da Decomposição Shapley Exata) rodou em **`~1,14 segundo` (`1.137 ms`)** na CPU local (`Python 3.14.7`, 100% offline), sendo **`598 ms`** para o Monte Carlo completo. **Não há qualquer necessidade de GPU ou Google Colab** — enviar arrays pequenos de 5.000 elementos para GPU acrescentaria apenas overhead de transferência sem ganho estatístico.

---

## Módulo 1 — Re-estimação Empírica Integrada (`1999–2026` Brasil + `16 Países`)

*Fonte: `resultados/bloco1_parametros_empiricos_estudo05_09.csv`, estimado diretamente sobre `painel_trimestral_expandido.csv`, `painel_brasil_juro_real_exante_mensal.csv`, `painel_anual_expandido.csv` e `painel_fiscal_vs_juros_16paises.csv` (sem outlier `TUR 2021–24`, com Brasil = `BCB 5793 / DBGG 13762`).*

### 1.1 Distribuição Histórica do Juro Real Brasileiro (`1999–2026`)

| Série e Subperíodo Histórico | `n` | Média (%) | DP (p.p.) | **P10 (%)** | **P25 (%)** | **Mediana (%)** | **P75 (%)** | **P90 (%)** | % Obs. `< 2,5%` | % Obs. `< 3,0%` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ex-Ante Swap/Focus Mensal (`2002–2026` Total)** | `288` | `6,85` | `4,11` | `1,81` | `4,10` | **`6,72`** | `8,90` | `12,49` | `15,6%` | `18,4%` |
| **Ex-Ante Mensal (`2002–2026` excl. COVID `20–21`)** | `264` | `7,36` | `3,85` | **`2,67`** | `4,80` | **`7,04`** | `9,23` | `12,58` | `9,8%` | `12,9%` |
| **Ex-Ante Mensal — Era de Superávit (`2002–2013`)** | `144` | **`8,49`** | `4,41` | **`3,29`** | `5,51` | **`7,69`** | `11,11` | `13,75` | **`9,0%`** | `9,7%` |
| **Ex-Ante Mensal — Era de Déficit (`2014–2026`)** | `143` | `5,13` | `2,89` | `0,79` | `2,79` | `6,01` | `7,32` | `8,35` | `22,4%` | `27,3%` |
| **Ex-Ante Anual Fechado (`2002–2025` excl. `20–21`)** | `22` | `7,34` | `3,76` | **`3,05`** | `5,08` | **`7,11`** | `9,13` | `12,24` | **`9,1%`** | `9,1%` |
| **Ex-Post Anual (`1999–2013` Era de Superávit)** | `15` | `7,86` | `4,04` | `2,96` | `5,09` | `7,08` | `11,20` | `12,76` | `13,3%` | `13,3%` |
| **Ex-Post Anual (`2014–2026*` Era de Déficit)** | `13` | `4,38` | `4,34` | `-1,04` | `2,36` | `5,78` | `7,28` | `8,95` | `30,8%` | `38,5%` |

**Fato observado:** fora a anomalia pandêmica de `2020–2021`, o Brasil registrou juro real ex-ante médio anual abaixo de `2,5%` em apenas **`9,1%` dos anos (`2` de `22`: `2012` e `2019`, ambos com `FEDFUNDS` próximo de zero ou em ciclo global de cortes)**, e na Era de Superávit (`2002–2013`, superávit médio `+2,91%` PIB no BCB `5793`), o percentil `P10` mensal foi **`3,29%`** e a mediana **`7,69%`**.

### 1.2 Elasticidades Estimadas que Calibram o Modelo C (`EMP — Âncora Empírica`)

| Parâmetro Empírico (ID) | Método & Amostra | Estimativa | SE | `p-valor` | IC 90% | Como Disciplina o Modelo `EMP` |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **`β_prim → r_exante` (`h=4` / `h=8`)** | LP HAC Brasil (`03Q3–24Q4` / `03Q3–23Q4`, `T=86/82`) | `+0,1988` / `-0,1055` | `0,387` / `0,473` | `0,609` / `0,824` | `h=4: [-0,44; +0,84]` · `h=8: [-0,88; +0,67]` | Impede `prim_bonus` agressivo do `NK` (`0,55`); fixa `0,16` (modesto) |
| **`β_r_exante → Conta Juros` (`h=7`)** | LP HAC Brasil (`03Q3–24Q1`, `T=83`) | **`+0,6001***`** | `0,172` | **`0,0008`** | `[+0,32 ; +0,88]` | Confirma Efeito Bumerangue na identidade de dívida |
| **`β_dbgg → r_10Y` (Emergentes `4p`)** | TWFE Cluster (`1995–2024`, `N=94`) | **`+0,0764*`** | `0,030` | `0,0845` | `[+0,027 ; +0,126]` | Junto c/ `TWFE Pol Emerg` (`+0,0405`), calibra `eff_phi_d = 0,062` (60/40) |
| **`β_dbgg → r_10Y` (Todos `11p`)** | TWFE Cluster (`1995–2024`, `N=280`) | **`+0,0155***`** | `0,004` | **`0,0033`** | `[+0,009 ; +0,022]` | Mostra prêmio `~5×` maior em emergentes que em avançados |
| **`β_poup → r_10Y` (Todos `11p`)** | TWFE Cluster (`1995–2024`, `N=280`) | **`-0,1115***`** | `0,034` | **`0,0088`** | `[-0,168 ; -0,055]` | Explica pressão estrutural de baixa poupança (`16,1%` PIB) |
| **Resíduo Brasil (`15p` BCB / `8emg` IMF)** | Out-of-Sample OLS-Cluster (`00–24`) | **`+4,05` / `+3,29 p.p.`** | `0,57` | **`<0,0001`** | `[+2,35 ; +4,99]` | Impõe piso dinâmico do Resíduo Brasil (`5,05%` base, só cede c/ spread + PTF) |
| **`β_juro_EUA` (Repasse Global)** | OLS-Cluster (`15p`, `1995–2024`, `N=374`) | **`+0,6475***`** | `0,096` | **`<0,0001`** | `[+0,49 ; +0,80]` | Alimenta choques externos `AR(1)` (`σ_EUA = 1,41 p.p./ano`) no MC |
| **`β_r → Δln FBKF` (`L1`)** | OLS-HAC Brasil (`03Q2–25Q4`, `T=91`) | `-0,2549` | `0,551` | `0,6449` | `[-1,16 ; +0,65]` | Junto ao Estudo 09 (`p=0,018**` pós-2009), fixa `eta_r_fbkf = 0,26` |
| **`β_prim → Δln FBKF` (`L1`)** | OLS-HAC Brasil (`03Q2–25Q4`, `T=91`) | `-0,7222` | `0,774` | `0,3532` | `[-1,99 ; +0,55]` | Confirma Estudo 09: aperto primário puro não gera boom automático de FBKF |
| **`β_FBKF → Δ TC (% PIB)` (Restr. Ext.)** | OLS-HAC Brasil (`03Q1–25Q4`, `T=92`) | **`-0,8481***`** | `0,150` | **`<0,0001`** | `[-1,09 ; -0,60]` | Cada `+1 p.p.` de FBKF/PIB piora TC em `-0,85 p.p.` → freio externo no `EMP` |

*Nota de transparência (Protocolo §3.4):* em `2003Q1–2025Q4`, a regressão reduzida de `ΔIPCA` sobre `Δln PIB L1` (`+0,021`, `p = 0,60`) e `Δln REER` (`+0,017`, `p = 0,57`) sofre forte atenuação pela endogeneidade da resposta monetária do BCB (quando atividade ou câmbio aceleram, a Selic sobe preventivamente). Por isso, a Curva de Phillips de `EMP` (`kappa_pi = 0,21`, `el_fx_pi = 0,08`) posiciona-se no ponto médio disciplinado entre `SFC` (`0,13` / `0,05`) e `NK` (`0,25` / `0,11`), somada à assimetria de pleno emprego (`5,1%` de desocupação em `2026`).

---

## Módulo 2 — Construção do Modelo C (`EMP: Âncora Empírica`) e Comparação nos 9 Presets (`2027–2036`)

### 2.1 Tabela Transparente de Premissas (`SFC` vs. `NK` vs. `EMP`)

Todas as 3 famílias compartilham **exatamente** as mesmas condições iniciais (`2026*`: DBGG `83,70%`, Juro Real `9,18%`, IPCA `4,63%`, FBKF `16,68%`, GND 4 `0,55%`, Custeio `0,55%`), a mesma identidade contábil de dívida ($d_t = d_{t-1}\frac{1+r_t}{1+g_t} - s_t + 0{,}25$) e os mesmos 9 vetores de política de `app.js` (`v6.2`). As diferenças residem exclusivamente nos 4 blocos de premissas abaixo:

| Bloco de Premissa | Parâmetro-Chave | `SFC` (`app.js` v6.2) | `NK` (`app.js` v6.2) | **`EMP` (Âncora Empírica)** | Justificativa Empírica (Estudos 03, 05, 07 e 09) |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **A. Resíduo Brasil & Canal Fiscal-Juros** | `cred_r_cut_max` / `prim_bonus` | `0,30` / `0,07` | **`2,25` / `0,55`** | **`0,90` / `0,16`** | LP Brasil nulo para primário; credibilidade evita estresse mas não zera o Resíduo Brasil |
| **A. Resíduo Brasil & Canal Fiscal-Juros** | Piso estrutural de `r*` (`r_star_floor`) | `2,00%` (fixo) | **`2,00%` (fixo)** | **`max(3,45%, 5,05% − 0,18·|spread| − 0,42·PTF)`** | Resíduo Brasil (`+3,29` a `+4,05 p.p.`) só cede atacando segmentação de crédito (spread) e PTF |
| **B. Prêmio Emergente, Taylor & Restrição Externa** | `eff_phi_d` / convexidade `DBGG>110%` | **`0,030`** / `0,000` | `0,104` / `0,000` | **`0,062`** / **`+0,036`** | Ponderação `60%` TWFE 10Y Emerg (`0,0764`) + `40%` Pol Emerg (`0,0405`) + estresse `>110%` |
| **B. Prêmio Emergente, Taylor & Restrição Externa** | `phi_pi` / `kappa_pi` / pleno emprego / freio externo | **`0,45`** / `0,13` / `0` / `0` | `1,65` / `0,25` / `0` / `0` | **`1,15`** / **`0,21`** / **`+0,14`** / **`0,24`** | Princípio de Taylor (Estudo 07) + desocupação `5,1%` + `β_FBKF→TC = -0,85***` (Estudo 09) |
| **C. Kaldor-Verdoorn & Oferta** | `ptf_eff_mult` (base sem obras extras) | **`0,30–0,42`** | **`1,00`** | **`0,60–0,68`** | Reformas geram PTF mesmo sem mega-obras, mas austeridade/asfixia reduz parte do retorno (Estudo 03) |
| **C. Kaldor-Verdoorn & Oferta** | `lambda_infra` / `histerese` | `0,14` / `0,16` | `0,08` / `0,04` | **`0,11` / `0,09`** | Intermediário disciplinado (Estudo 03 e Bloco 5 FGV do Estudo 09) |
| **D. Multiplicador & Demanda/FBKF** | `k_mult` / `eta_y_r` / `eta_r_fbkf` / `crowding_in` | `1,45` / `0,16` / `0,18` / `0,45` | `0,80` / `0,30` / `0,32` / `0,16` | **`1,05` / `0,23` / `0,26` / `0,28`** | Multiplicador menor em pleno emprego; `Δr` contrai FBKF (Estudo 09); crowding-in moderado |

### 2.2 Tabela Comparativa dos 9 Presets em `2036` (`SFC` vs. `NK` vs. `EMP [P10–P90]`, `N = 5.000`)

*Fonte: `resultados/bloco2_comparacao_9presets_sfc_nk_empirico.csv`. Os resultados de `SFC` e `NK` replicam com exatidão `0,00` os outputs auditados por `validar_simulador.js` (`v6.2`).*

| Preset (`2036`) | ΔPIB vs. Inércia (%) (`SFC` \| `NK` \| **`EMP [P10–P90]`**) | DBGG % PIB (`SFC` \| `NK` \| **`EMP [P10–P90]`**) | Juro Real % (`SFC` \| `NK` \| **`EMP [P10–P90]`**) | IPCA % (`SFC` \| `NK` \| **`EMP`**) | ΔRenda 40% (`SFC` \| `NK` \| **`EMP`**) | Score Aderência (`SFC` \| `NK`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **P1. Inércia (LC 200)** | `0,0` \| `0,0` \| **`0,0`** | `139,3` \| `187,4` \| **`161,4 [146–180]`** | `6,83` \| `12,03` \| **`9,91 [8,0–12,0]`** | `3,23` \| `4,76` \| **`3,77`** | `0,0` \| `0,0` \| **`0,0`** | `74,7` \| `68,2` |
| **P2. EC 143 Plena** | `+0,2` \| `+3,5` \| **`+1,7 [+1,3; +2,1]`** | `115,0` \| `106,7` \| **`117,6 [109–130]`** | `5,78` \| `5,18` \| **`6,37 [5,0–8,5]`** | `3,08` \| `3,38` \| **`3,32`** | `-1,2` \| `+2,2` \| **`+0,3`** | `87,5` \| `79,0` |
| **P3. EC 143 Asfixia (40%)** | `-4,3` \| `-3,3` \| **`-3,8 [-3,9; -3,7]`** | `140,1` \| `179,4` \| **`159,4 [145–178]`** | `6,78` \| `11,44` \| **`9,68 [7,8–11,7]`** | `3,22` \| `4,54` \| **`3,71`** | `-7,8` \| `-6,8` \| **`-7,3`** | `74,1` \| `72,3` |
| **P4. Suécia/Canadá** | `+1,4` \| `+7,7` \| **`+4,5 [+3,9; +5,1]`** | `111,1` \| `103,5` \| **`110,4 [102–122]`** | `5,46` \| `5,05` \| **`5,67 [4,5–7,5]`** | `3,21` \| `3,69` \| **`3,55`** | `-2,2` \| `+5,4` \| **`+1,7`** | `77,8` \| `74,0` |
| **P5. Desenvolvimentista** | `+8,2` \| `+6,5` \| **`+7,5 [+6,7; +8,4]`** | `127,1` \| `191,8` \| **`155,2 [141–173]`** | **`5,72`** \| **`12,26`** \| **`9,25 [7,4–11,3]`** | **`3,33`** \| **`5,39`** \| **`4,09`** | `+10,3` \| `+8,4` \| **`+9,7`** | **`56,4`** \| **`53,4`** |
| **P6. Pacto Híbrido** | `+10,3` \| `+13,5` \| **`+11,4 [+10,1; +12,6]`** | `92,2` \| `88,7` \| **`97,9 [91–106]`** | `3,81` \| `2,86` \| **`4,49 [3,7–5,8]`** | `3,02` \| `3,30` \| **`3,27`** | `+10,0` \| `+13,1` \| **`+10,4`** | **`84,7`** \| `66,3` |
| **L1. Agenda Samuel Pessôa** | **`+0,5`** \| **`+10,3`** \| **`+5,0 [+4,1; +6,0]`** | `110,1` \| **`83,8`** \| **`102,5 [95–112]`** | `5,41` \| **`2,34`** \| **`4,88 [3,9–6,3]`** | `3,04` \| `3,15` \| **`3,18`** | **`-3,1`** \| **`+8,7`** \| **`+2,0`** | **`61,1`** \| **`43,5`** |
| **L2. Ortodoxa Travada** | `-3,6` \| `-1,5` \| **`-2,5 [-2,7; -2,4]`** | `132,5` \| `159,1` \| **`145,4 [132–162]`** | `6,59` \| `10,41` \| **`8,81 [7,0–10,8]`** | `3,18` \| `4,16` \| **`3,56`** | `-7,2` \| `-5,3` \| **`-6,3`** | `77,5` \| `77,2` |
| **L3. Equipe Plural Lula IV** | `+6,3` \| `+10,9` \| **`+8,3 [+7,3; +9,3]`** | `100,8` \| `94,5` \| **`103,3 [96–113]`** | `4,52` \| `3,66` \| **`4,93 [4,0–6,4]`** | `3,05` \| `3,23` \| **`3,27`** | `+4,9` \| `+10,0` \| **`+6,8`** | **`84,6`** \| `71,6` |

**Probabilidades-chave nos `5.000` sorteios Monte Carlo (`EMP`):**
- **Probabilidade de o juro real cair abaixo de `3,0%` em 2036:** **`0,0%` em TODOS os 9 presets** (inclusive em `L1` e `P6`!), refletindo o piso empírico do Resíduo Brasil + choques externos dos EUA.
- **Probabilidade de estabilizar a DBGG abaixo de `100%` PIB em 2036:** `63,0%` em `P6` (Pacto Híbrido — único cenário onde o gatilho da EC 143 desliga no determinístico `EMP`, em `2034`), `34,0%` em `L1`, `29,8%` em `L3`, `4,8%` em `P4` e `0,0%` em `P1`, `P3`, `P5` e `L2`.
- **Probabilidade de vencer a Inércia em PIB (`ΔPIB > 0`):** `100,0%` em `P2`, `P4`, `P5`, `P6`, `L1` e `L3`; e **`0,0%`** em `P3` (`EC 143 Asfixia`) e `L2` (`Ortodoxa Travada`).

---

## Módulo 3 — Auditoria "Fato Empírico vs. Premissa de Escola" (Decomposição Shapley Exata)

*Fonte: `resultados/bloco4_decomposicao_divergencia_escolas.csv`. Decomposição exata via média das `4! = 24` permutações de substituição dos 4 blocos de premissas (erro contábil máximo `< 10^-14`).*

### 3.1 Decomposição da Divergência nos 4 Cenários Emblemáticos (`2036`, p.p. em relação ao `EMP` determinístico)

| Cenário & Comparação | Variável (`2036`) | Gap Total (`Escola − EMP`) | **Bloco A: Resíduo Brasil / Juros** | **Bloco B: Prêmio Emerg. / Infl. / Ext.** | **Bloco C: Kaldor-Verdoorn / PTF** | **Bloco D: Multiplicador / Demanda** | Diagnóstico Principal |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`L1 (Samuel Pessôa)`: `NK − EMP`** | **Juro Real** | **`-2,29`** | **`-2,62`** | `+0,79` | `-0,55` | `+0,09` | **114% da queda extra de juro do NK vem de evaporar o Resíduo Brasil (Bloco A)** |
| **`L1 (Samuel Pessôa)`: `NK − EMP`** | **DBGG** | **`-16,49`** | **`-16,54`** | `+6,54` | `-6,19` | `-0,30` | **100% da queda extra de dívida do NK nasce da aposta no Bloco A (+PTF)** |
| **`L1 (Samuel Pessôa)`: `NK − EMP`** | **ΔPIB** | **`+5,27`** | `+1,14` | `+0,29` | **`+2,91`** | `+0,93` | **55% do otimismo de PIB do NK vem de PTF 100% automática sem obras (Bloco C)** |
| **`L1 (Samuel Pessôa)`: `SFC − EMP`** | **ΔPIB** | **`-4,54`** | `-0,30` | `-0,32` | **`-2,95`** | `-0,97` | **65% do pessimismo de PIB do SFC vem do travamento extremo de PTF (Bloco C)** |
| **`L1 (Samuel Pessôa)`: `SFC − EMP`** | **DBGG** | **`+9,84`** | **`+9,63`** | `-7,07` | `+6,38` | `+0,90` | Juro mais rígido (Bloco A) + menor PIB (Bloco C) elevam DBGG em +9,8 p.p. |
| **`P5 (Desenvolv.)`: `SFC − EMP`** | **Juro Real** | **`-3,54`** | `-0,34` | **`-3,17`** | `-0,04` | `0,00` | **90% da subestimação de juro do SFC vem de ignorar prêmio emergente/inflação (Bloco B)** |
| **`P5 (Desenvolv.)`: `SFC − EMP`** | **DBGG** | **`-28,03`** | `-3,25` | **`-23,55`** | `-1,22` | `0,00` | **84% da DBGG menor do SFC nasce do mesmo Bloco B (sem prêmio emergente)** |
| **`P5 (Desenvolv.)`: `SFC − EMP`** | **IPCA** | **`-0,75`** | `-0,02` | **`-0,71`** | `-0,02` | `0,00` | **95% da inflação "comportada" (3,3%) do SFC vem de ignorar pleno emprego 5,1% + fiscal** |
| **`P5 (Desenvolv.)`: `NK − EMP`** | **Juro Real / DBGG** | **`+3,00` / `+36,72`** | `+0,54` / `+6,45` | **`+2,42` / `+28,19`** | `+0,07` / `+2,01` | `-0,02` / `+0,07` | **81%/77% da explosão extrema do NK (191,8% DBGG) vem de Taylor/prêmio muito agressivos (Bloco B)** |
| **`L3 (Equipe Plural)`: `NK − EMP`** | **Juro / DBGG / ΔPIB** | `-1,09` / `-7,02` / `+2,57` | **`-2,18`** / **`-13,26`** / `+0,80` | `+1,30` / `+8,79` / `+0,24` | `-0,26` / `-2,39` / `+0,83` | `+0,06` / `-0,16` / `+0,71` | Divergência cai à metade vs. L1; Bloco A ainda puxa juro NK para baixo |
| **`L3 (Equipe Plural)`: `SFC − EMP`** | **Juro / DBGG / ΔPIB** | `-0,23` / `-0,71` / `-1,96` | `+0,66` / `+4,70` / `-0,19` | `-1,01` / `-7,83` / `-0,28` | `+0,16` / `+2,09` / **`-0,88`** | `-0,03` / `+0,33` / `-0,61` | Juro e DBGG quase idênticos ao `EMP`; diferença pequena só em PTF/multiplicador |
| **`P6 (Pacto Híbrido)`: `NK − EMP`** | **Juro / DBGG / ΔPIB** | `-1,34` / `-6,77` / `+1,99` | **`-2,25`** / **`-13,71`** / `+0,87` | `+0,96` / `+8,20` / `+0,23` | `-0,12` / `-1,09` / `+0,18` | `+0,06` / `-0,17` / `+0,71` | Mesmo no melhor cenário, NK fura piso do Resíduo Brasil (`2,86%`) via Bloco A |
| **`P6 (Pacto Híbrido)`: `SFC − EMP`** | **Juro / DBGG / ΔPIB** | `-0,39` / `-3,31` / `-1,20` | `+0,30` / `+2,50` / `-0,18` | `-0,74` / `-7,13` / `-0,10` | `+0,08` / `+1,02` / `-0,34` | `-0,03` / `+0,29` / `-0,58` | Alta aderência (`84,7/100`): 4 de 5 variáveis caem dentro da banda `[P10–P90]` do `EMP` |

### 3.2 Síntese Simétrica — Onde Cada Escola Acerta e Onde Estica Premissas

1. **Melhor argumento do `NK` (onde acerta) vs. seu ponto cego empírico:**
   - *Acerta* ao mostrar que deixar a DBGG disparar sem âncora fiscal (`P1`, `P3`, `P5`, `L2`) em um país emergente sem moeda de reserva eleva juros longos e inflação (`TWFE 10Y Emergentes` do Estudo 05) e que reformas de produtividade/spread podem elevar o PIB mesmo sem mega-expansão fiscal (`L1` ganha `+5,0%` no `EMP`, não apenas `+0,5%`).
   - *Estica premissas* ao presumir que ajuste fiscal + credibilidade derrubam o juro real para **`2,3%–2,9%`** (`L1`, `P6`), evaporando o **Resíduo Brasil (`+3,3` a `+4,1 p.p.`)** — um salto que não tem respaldo nem nos 15 anos de superávit primário brasileiro (`1999–2013`), nem nas Projeções Locais (`p > 0,60`). Também exagera a explosão de DBGG para `187%–192%` em `P1`/`P5` ao aplicar `φ_π = 1,65` e prêmio linear elevado simultaneamente.
2. **Melhor argumento do `SFC` (onde acerta) vs. seu ponto cego empírico:**
   - *Acerta* ao capturar a rigidez histórica do juro real brasileiro diante de apertos primários puros (Estudo 05) e a importância da demanda agregada e do investimento físico complementar (`GND 4`) para a FBKF e a distribuição de renda (`Renda 40%`), o que eleva sua aderência média nos cenários de ajuste (`P2`, `P6`, `L3`).
   - *Estica premissas* em dois extremos simétricos ao `NK`: (i) em **`P5` (`Desenvolvimentista`)** e **`P1` (`Inércia`)**, mantém juros reais em `5,7%–6,8%` e IPCA em `3,2%–3,3%` mesmo com DBGG acima de `127%–140%`, déficit primário, obras triplicadas e desemprego inicial de **`5,1%`**, ignorando o prêmio emergente do Estudo 05 (`+0,76 p.p./10 p.p. DBGG`), o Princípio de Taylor do BCB (Estudo 07) e a restrição externa (`β = -0,85***` em TC por +1 p.p. FBKF, Estudo 09); (ii) em **`L1` (`Samuel Pessôa`)**, comprime o retorno das reformas de PTF/spread a quase zero (`ΔPIB +0,47%`), penalizando excessivamente o cenário ortodoxo.

---

## Limitações Metodológicas e Trade-offs Declarados (`PROTOCOLO_METODOLOGICO.md` §5)

1. **O Modelo `EMP` é uma Âncora Disciplinada — não uma "verdade revelada":** ainda que seus parâmetros-chave sejam ancorados nas estimações dos Estudos 05, 07 e 09, a tradução de elasticidades de curto/médio prazo (trimestrais/anuais) para uma trajetória estrutural de 10 anos envolve hipóteses de calibração (por exemplo, o limiar de convexidade em `DBGG > 110%` e o peso relativo `60/40` entre 10Y e taxa de política). Por isso o `EMP` é sempre reportado com **bandas probabilísticas `[P10–P90]` de `5.000` sorteios Monte Carlo**, nunca como ponto único determinístico.
2. **Amostra pequena de emergentes no 10Y (`4 países`):** o coeficiente `+0,0764` (`p = 0,0845`) vem de `MEX, CHL, POL, ZAF` (`N = 94`); no Monte Carlo, a incerteza desse coeficiente (`SE = 0,030`) foi amostrada diretamente, alargando honestamente as bandas de DBGG e juro real em `P1`, `P3` e `P5`.
3. **Implicação de Política (Trade-off central revelado pela Ponte Empírica):** se o Resíduo Brasil (`+3,3` a `+4,1 p.p.`) não evapora apenas com corte primário (`L1`), **e** se expandir gastos sem âncora esbarra em prêmio emergente + pleno emprego + restrição externa (`P5`), então **nenhuma agenda unilateral estabiliza a dívida com alto crescimento social**. A janela estreita que funciona sob a Âncora Empírica (`P6` e `L3`) exige atacar **simultaneamente** a trajetória fiscal (corte de renúncias/privilégios), a estrutura financeira do Resíduo Brasil (redução real do spread bancário de `21 p.p.` e menor indexação da dívida em LFTs), a produtividade (`PTF`) e obras físicas financiadas (`GND 4` / PPPs).
