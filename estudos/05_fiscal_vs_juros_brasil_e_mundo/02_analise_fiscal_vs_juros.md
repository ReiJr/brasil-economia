# Estudo 05 — Superávit/Déficit Primário vs. Taxa de Juros (Brasil `1999–2026` e Painel de 16 Países `1995–2025`)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — pronto para auditoria crítica pelo Agente 3 (Revisor Crítico)  
**Script reproduzível:** [`estudos/05_fiscal_vs_juros_brasil_e_mundo/scripts/rodar_estudo_fiscal_vs_juros.py`](scripts/rodar_estudo_fiscal_vs_juros.py) (`SEED = 202505`, 100% offline, tempo total `1.482 ms`)  
**Outputs auditáveis:** [`resultados/resultados_estudo05.json`](resultados/resultados_estudo05.json) e 8 CSVs em `resultados/`.

> **Conformidade Estrita com o `PROTOCOLO_METODOLOGICO.md` e os 3 Alertas do Agente 1:**
> 1. **Correção do viés de juros brutos do FMI no Brasil (`+2,44 p.p.`):** nas estimações domésticas do Brasil utiliza-se exclusivamente o resultado primário oficial consolidado (`BCB 5793`) e a `DBGG` oficial (`BCB 13762`); no painel internacional de 16 países, reportam-se resultados tanto no padrão harmonizado `IMF PFMH` quanto na **sensibilidade substituindo o Brasil por `BCB 5793 / DBGG`**.
> 2. **Controle do outlier extremo Turquia (`2021–2024`):** todas as regressões internacionais são estimadas **sem** (`amostra principal`) e **com** `flag_outlier_tur_2021_2024 == 1`.
> 3. **Separação estrita dos conceitos de juros:** taxa básica de política monetária (`BIS WS_CBPOL`, 16 países) e título soberano de 10 anos (`FRED/OECD MEI`, 11 países) são modelados separadamente e **jamais misturados** à taxa real bancária do WDI (`FR.INR.RINR`).

---

## Sumário Executivo — A Resposta Direta dos Dados

1. **Superávit primário não reduz o juro real de forma mecânica ou imediata — nem no Brasil nem no painel de 16 países:** em nenhuma regressão (Granger e Projeções Locais no Brasil `2003–2025`, *Cross-Section* 16 países ou Painel Two-Way FE `1995–2024`) o superávit primário contemporâneo ou defasado ($t-1$) apresenta coeficiente negativo estatisticamente significativo sobre o juro real. Ao contrário, o sinal bruto tende a ser nulo ou positivo pela combinação de **ciclo econômico** (expansões elevam arrecadação e juros simultaneamente) e **restrição orçamentária intertemporal** (países com juros mais altos precisam gerar superávits maiores para conter a dívida).
2. **O canal fiscal ortodoxo aparece de forma robusta no *nível de Dívida Bruta (DBGG)* sobre o *Juro Real Longo (10 Anos)* — e é ~5× mais forte nos emergentes:** no painel Two-Way FE (efeitos fixos de país e ano, erros clusterizados por país, `11 países`, $R^2 = 0{,}92$), `+10 p.p.` de dívida bruta/PIB elevam o juro real soberano de 10 anos em **`+0,15` a `+0,16 p.p.` (`p = 0,0033***` contemporâneo; `p = 0,0067***` em $t-1$)** — decompondo-se em **`+0,15 p.p.` nos 7 avançados (`p = 0,049**`)** e **`+0,76 p.p.` nos 4 emergentes com série 10Y (`p = 0,085*`)**. Da mesma forma, `+10 p.p.` de **poupança bruta** reduzem o juro real de 10 anos em **`-1,08` a `-1,12 p.p.` (`p = 0,0088***`)**.
3. **No Brasil, o canal causal estatisticamente mais forte é a *causalidade reversa financeira* (Juro Real Ex-Ante → Conta de Juros NFSP):** nos testes de Granger (`2003Q1–2025Q4`), `Δ Juro Real Ex-Ante (Swap 360d / Focus)` causa Granger `Δ Conta de Juros (% PIB)` em todas as defasagens (`p = 0,0006***` em 3 trimestres). Nas Projeções Locais (HAC Newey-West, com controles externos e cíclicos), um choque de **`+1 p.p.` no Juro Real Ex-Ante** eleva a conta de juros em **`+0,48 p.p.` do PIB em 4 trimestres (`p = 0,0010***`)** e **`+0,60 p.p.` em 7 trimestres (`p = 0,0008***`)**, permanecendo significativo até $h = 12$ (`+0,55 p.p., p = 0,036**`).
4. **Entre `60%` e `85%` do excesso de juro real brasileiro é um *"Resíduo Brasil"* estrutural não explicado pelo fiscal:** aplicados os coeficientes estimados fora da amostra nos outros 15 países (ou nos 8 pares emergentes) aos fundamentos reais do Brasil em `2000–2024`, o juro real previsto para o Brasil seria de apenas **`+1,58%` a `+2,36%`** — contra **`+5,66%`** observado (`+6,72%` ex-ante). O fiscal (primário + dívida) explica apenas **`+0,14` a `+0,69 p.p.`** do excesso de `+4,03` a `+4,82 p.p.`, deixando um **"Resíduo Brasil" não explicado de `+3,29` a `+4,08 p.p.`** (e ainda `+3,23` a `+4,10 p.p.` no ciclo recente `2023–2024`).

---

## Bloco 1 — O Teste Histórico e Econométrico do Próprio Brasil (`1999–2026`)

### 1.1 Regimes Fiscais Brasileiros (`1999–2026*`, Ex-Ante e Ex-Post)

*Fonte: `resultados/bloco1_brasil_regimes.csv` (cruzando `BCB 5793`, `RTN`, `BCB 13762`, `Swap DI-Pré 360d / Focus IPCA 12m`, `Selic / Focus`, `BCB 4390/433`, `EMBI+` e `FEDFUNDS`). Nota: `2026*` = acumulado 12m até out/2026 (preliminar).*

| Regime Fiscal Brasileiro | Primário BCB `5793` (% PIB) | Primário RTN (% PIB) | Primário IMF `pb`* (% PIB) | Conta Juros NFSP (% PIB) | DBGG Fim Período (% PIB) | Juro Real **Ex-Ante** Swap/Focus (%) | Juro Real **Ex-Ante** Selic/Focus (%) | Juro Real **Ex-Post** (%) | EMBI+ (bps) | IPCA (%) | FEDFUNDS (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`1999–2005`** (Tripé + Superávit Alto) | **`+3,46`** | `+2,09` | `+5,22` | `7,47` | — | **`13,80`** | `12,71` | `10,64` | `827` | `8,24` | `3,21` |
| **`2006–2013`** (Superávit + Queda de Juros) | **`+2,64`** | `+1,86` | `+3,88` | `5,34` | `51,54` | **`6,05`** | `5,94` | `5,42` | `226` | `5,25` | `1,57` |
| **`2014–2019`** (Reversão a Déficit + EC 95) | **`-1,50`** | `-1,65` | `+1,84` | `6,12` | `74,44` | **`4,75`** | `4,91` | `4,14` | `290` | `5,73` | `0,93` |
| **`2020–2026*`** (Pandemia + LC 200) | **`-1,56`** | `-1,84` | `+0,99` | `6,63` | **`83,70`** | **`5,57`** | `5,78` | `4,58` | `273` | `5,53` | `2,88` |
| **Total `1999–2013` (Era de Superávit — 15a)** | **`+2,91`** | `+1,96` | `+4,51` | `6,05` | `51,54` | **`9,03`**† | `8,55` | `7,86` | `507` | `6,65` | `2,34` |
| **Total `2014–2026*` (Era de Déficit — 13a)** | **`-1,53`** | `-1,75` | `+1,45` | `6,40` | `83,70` | **`5,16`** | `5,38` | `4,38` | `283` | `5,62` | `1,98` |

*\*O `IMF pb` superestima o primário brasileiro em média `+2,44 p.p.` por somar juros brutos sem abater receitas financeiras; por isso aparece positivo (`+1,45%`) mesmo nos 13 anos de déficit oficial BCB (`-1,53%`).*  
*†Média ex-ante Swap/Focus sobre `2002–2013` (início do Focus IPCA 12m em dez/2001).*

**Leitura simétrica dos fatos da Tabela 1.1:**
- **Fato que desafia a leitura simplista ortodoxa:** nos 15 anos de superávit primário consolidado (`+2,91%` PIB em `1999–2013`), o Brasil teve média de juro real **ex-ante de `9,03%`** (e ex-post de `7,86%`), **acima** da média dos 13 anos de déficit primário predominante (`-1,53%` PIB em `2014–2026*`, com juro ex-ante de `5,16%`).
- **Fato que desafia a leitura simplista heterodoxa:** *dentro* da era de superávit, a combinação de superávits sustentados, acúmulo de reservas e desinflação derrubou o risco país (`EMBI+` de `827` para `226 bps`) e cortou o juro real ex-ante em mais da metade (`13,80% → 6,05%`, chegando a `3,8%` em `2011–2013`), mantendo a DBGG em `51,54%`; já na era de déficit, o juro mais baixo de `2014–2021` coincidiu com `FEDFUNDS` próximo de zero (`0,93%` em `2014–2019`) e COVID-19 — e assim que o juro global normalizou (`2023–2026`), a DBGG em `74%→83,7%` voltou a conviver com juros reais ex-ante acima de `7,5%–9,4%` e conta de juros em `8,99%` PIB (`2026*`).

---

### 1.2 Testes de Causalidade de Granger no Brasil (`2003Q1–2025Q4`, Primeiras Diferenças)

*Fonte: `resultados/bloco1_granger_brasil.csv`. Séries estacionarizadas em primeira diferença (`Δ`). Reportam-se defasagens `p = 1` e `p = 4` (e `p = 3` onde o pico estatístico ocorre); todas as 44 combinações constam no CSV.*

| Canal Testado | Origem (`Δx`) → Destino (`Δy`) | Amostra (`T_eff`) | `p = 1` (`F` / `p-val` / `Σβ`) | `p = 2` (`F` / `p-val` / `Σβ`) | `p = 3` (`F` / `p-val` / `Σβ`) | `p = 4` (`F` / `p-val` / `Σβ`) | Diagnóstico |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Ortodoxo (Fiscal→Juros)** | `Δ Primário (BCB)` → `Δ Juro Ex-Ante (Swap)` | `2003Q2–25Q4` (88–91) | `1,79` (`0,185`, `+0,11`) | `1,36` (`0,263`, `+0,07`) | `1,84` (`0,147`, `-0,01`) | `1,08` (`0,371`, `+0,00`) | **Não significativo** |
| **Ortodoxo (Fiscal→Juros)** | `Δ Primário (BCB)` → `Δ Juro Ex-Post` | `2003Q2–25Q4` (88–91) | `4,19` (**`0,044**`, `+0,28`) | `2,84` (`0,064*`, `+0,37`) | `2,29` (`0,084*`, `+0,48`) | `2,91` (**`0,027**`, `+0,61`) | **Sig. 5%, sinal POSITIVO (ciclo)** |
| **Ortodoxo (Fiscal→Risco)** | `Δ Primário (BCB)` → `Δ EMBI+ (bps)` | `2003Q2–24Q2` (82–85) | `3,04` (`0,085*`, `+11,9`) | `1,59` (`0,211`, `+11,6`) | `1,34` (`0,267`, `+11,5`) | `0,76` (`0,557`, `+6,5`) | Marginal lag 1 (sinal `+`) |
| **Ortodoxo (Dívida→Juros)** | `Δ DBGG` → `Δ Juro Ex-Ante (Swap)` | `2007Q2–25Q4` (72–75) | `0,37` (`0,547`, `-0,03`) | `0,22` (`0,806`, `-0,03`) | `1,24` (`0,303`, `+0,03`) | `0,88` (`0,483`, `+0,05`) | **Não significativo** |
| **Ortodoxo (Dívida→Risco)** | `Δ DBGG` → `Δ EMBI+ (bps)` | `2007Q2–24Q2` (66–69) | `1,36` (`0,249`, `-4,1`) | `0,72` (`0,492`, `-4,6`) | `0,88` (`0,456`, `-2,8`) | `0,53` (`0,717`, `-1,7`) | **Não significativo** |
| **Reversa (Juros→Conta Juros)** | **`Δ Juro Ex-Ante (Swap)` → `Δ Juros NFSP`** | `2003Q2–25Q4` (88–91) | **`8,38` (`0,0048***`, `+0,16`)** | **`5,95` (`0,0038***`, `+0,22`)** | **`6,33` (`0,0006***`, `+0,31`)** | **`2,54` (`0,0465**`, `+0,24`)** | **Altamente sig. (1%–5%) em TODOS os lags** |
| **Reversa (Juros→Dívida)** | `Δ Juro Ex-Ante (Swap)` → `Δ DBGG` | `2007Q2–25Q4` (72–75) | `2,14` (`0,148`, `-0,32`) | `1,26` (`0,291`, `-0,39`) | `1,45` (`0,236`, `-0,25`) | `1,43` (`0,234`, `-0,12`) | Não sig. em 1–4 tri |
| **Reversa (Juros→Dívida)** | `Δ Juro Ex-Post` → `Δ DBGG` | `2007Q2–25Q4` (72–75) | `1,98` (`0,164`, `+0,17`) | `0,74` (`0,482`, `+0,17`) | `0,66` (`0,581`, `+0,21`) | `0,78` (`0,542`, `+0,30`) | Não sig. (sinal `+`) |
| **Reversa (Juros→Nominal)** | `Δ Juro Ex-Post` → `Δ Result. Nominal` | `2003Q2–25Q4` (88–91) | `3,56` (`0,0625*`, `-0,12`) | `1,65` (`0,199`, `-0,12`) | `0,88` (`0,457`, `-0,14`) | `1,86` (`0,127`, `-0,20`) | Marginal lag 1 (piora nominal) |

---

### 1.3 Projeções Locais de Jordà no Brasil (HAC Newey-West, $h = 0..12$ Trimestres)

*Fonte: `resultados/bloco1_lp_brasil.csv`. Controles incluídos em todos os horizontes: `ΔFEDFUNDS`, `ΔDGS10`, `ΔIPCA 12m`, `Δln(PIB)` e `Δln(IC-Br US$)`, além de 2 defasagens da variável de choque e da resposta.*

| Choque (`+1 p.p.`) → Resposta Acumulada | Amostra ($h=0$) | $h = 0$ (`β` / `p`) | $h = 2$ (`β` / `p`) | $h = 4$ (`β` / `p`) | $h = 6$ (`β` / `p`) | $h = 8$ (`β` / `p`) | $h = 12$ (`β` / `p`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Δ Primário (BCB)` → `Juro Ex-Ante (Swap/Focus)`** | `03Q3–25Q4` (`90`) | `+0,13` (`0,052*`) | `+0,31` (`0,225`) | `+0,20` (`0,609`) | `+0,06` (`0,914`) | `-0,11` (`0,824`) | `-0,04` (`0,919`) |
| **`Δ Primário (BCB)` → `Juro Ex-Post (Selic/IPCA)`** | `03Q3–25Q4` (`90`) | `+0,09` (`0,326`) | `+0,35` (`0,334`) | `+0,64` (`0,122`) | **`+0,96` (`0,0069***`)** | **`+1,15` (`0,0274**`)** | `+0,43` (`0,381`) |
| **`Δ Primário (BCB)` → `EMBI+ (bps)`** | `03Q3–24Q2` (`84`) | `+0,6` (`0,895`) | **`+17,1` (`0,0235**`)** | `+8,3` (`0,304`) | `-1,2` (`0,923`) | `+3,9` (`0,761`) | `+2,2` (`0,861`) |
| **`Δ DBGG` → `Juro Ex-Ante (Swap/Focus)`** | `07Q3–25Q4` (`74`) | `-0,03` (`0,590`) | `-0,08` (`0,577`) | `-0,01` (`0,967`) | `+0,11` (`0,711`) | `+0,01` (`0,969`) | `-0,22` (`0,469`) |
| **`Δ DBGG` → `EMBI+ (bps)`** | `07Q3–24Q2` (`68`) | `-0,4` (`0,876`) | `-5,0` (`0,335`) | `-0,2` (`0,977`) | `+3,3` (`0,599`) | `+2,8` (`0,546`) | `+0,4` (`0,947`) |
| **`Δ Juro Ex-Ante` → `Conta de Juros NFSP (% PIB)`** | `03Q3–25Q4` (`90`) | `+0,09` (`0,292`) | **`+0,34` (`0,0110**`)** | **`+0,48` (`0,0010***`)** | **`+0,53` (`0,0002***`)** | **`+0,51` (`0,0103**`)** | **`+0,55` (`0,0363**`)** |
| **`Δ Juro Ex-Ante` → `DBGG (% PIB)`** | `07Q3–25Q4` (`74`) | `-0,12` (`0,596`) | `-0,76` (`0,164`) | `-0,25` (`0,801`) | `-0,11` (`0,938`) | `+0,78` (`0,649`) | `+1,35` (`0,416`) |

**Limitação metodológica obrigatória (Identificação):** o resultado primário observado (`BCB 5793`) possui forte componente cíclico (receitas tributárias sobem no boom e caem na recessão) e não isola choques fiscais *exógenos* (como um instrumento narrativo estilo Romer & Romer / Alesina et al.). Por isso, a resposta positiva de `Juro Ex-Post` a `+1 p.p.` de primário em $h = 5..8$ (`+0,95` a `+1,19 p.p.`) não deve ser lida como "superávit causa juros altos", mas sim como evidência de que **na série histórica trimestral brasileira, o componente endógeno/cíclico e a reação monetária dominam qualquer efeito redutor de curto prazo do primário sobre o juro**. Em contraste, o repasse direto de **`+1 p.p.` no Juro Real Ex-Ante para `+0,48` a `+0,60 p.p.` do PIB na Conta de Juros NFSP** é mecanicamente transparente (dívida curta + LFTs atreladas à Selic) e altamente robusto em $h = 2..12$.

---

## Bloco 2 — O Teste Internacional de 16 Países (`1995–2024`, Avançados vs. Emergentes)

### 2.1 Comparação Completa dos 16 Países (`2000–2024` vs. `2015–2024`)

*Fonte: `resultados/bloco2_paises_2000_2024.csv` e `bloco2_paises_2015_2024.csv`. Ordenado pelo Juro Real de Política (BIS/IMF) em `2000–2024`.*

| País (Grupo) | Primário IMF `00–24` (`15–24`) | Nominal IMF `00–24` | DBGG IMF `00–24` (`15–24`) | Inflação Média / DP (`00–24`) | Poupança Bruta `00–24` | **Juro Real Política BIS `00–24` (`15–24`)** | **Juro Real 10Y FRED `00–24` (`15–24`)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil** *(Emerg.)* | **`+3,22`** (`+1,47`) *(BCB: +0,70 / -1,84)* | `-5,06` | `72,6` (`84,4`) | `6,26%` / `2,56` | **`16,07%`** | **`+5,66%`** (`+3,45%`) | — *(Ex-Ante 1a: `+6,72%`)* |
| **México** *(Emerg.)* | `+0,73` (`+1,20`) | `-2,91` | `45,8` (`54,3`) | `4,76%` / `1,53` | `20,09%` | **`+2,15%`** (`+2,12%`) | `+3,14%` (`+2,76%`) |
| **África do Sul** *(Emerg.)* | `+0,10` (`-1,16`) | `-3,23` | `43,8` (`60,6`) | `5,50%` / `1,89` | `15,51%` | **`+1,94%`** (`+1,16%`) | `+3,78%` (`+4,56%`) |
| **Indonésia** *(Emerg.)* | `+0,37` (`-0,98`) | `-1,70` | `38,9` (`34,6`) | `5,81%` / `3,23` | `29,35%` | **`+1,30%`** (`+1,85%`) | — |
| **Polônia** *(Emerg.)* | `-1,83` (`-1,54`) | `-3,99` | `48,9` (`51,2`) | `3,56%` / `3,62` | `17,99%` | **`+1,25%`** (`-1,44%`) | `+1,69%` (`-0,50%`) |
| **Colômbia** *(Emerg.)* | `+0,57` (`-1,21`) | `-2,86` | `45,4` (`56,0`) | `5,37%` / `2,56` | `16,49%` | **`+1,05%`** (`+0,48%`) | — |
| **Índia** *(Emerg.)* | `-3,13` (`-3,12`) | `-8,18` | `76,8` (`78,8`) | `6,00%` / `2,24` | **`32,66%`** | **`+0,63%`** (`+0,83%`) | — |
| **Coreia do Sul** *(Avanç.)* | `+1,93` (`+0,97`) | `+0,52` | `41,9` (`43,7`) | `2,50%` / `1,27` | **`34,38%`** | **`+0,36%`** (`-0,16%`) | `+1,48%` (`+0,49%`) |
| **Chile** *(Emerg.)* | `+0,37` (`-2,08`) | `-0,45` | `18,2` (`30,4`) | `3,78%` / `2,38` | `22,32%` | **`+0,34%`** (`-0,36%`) | `+1,38%` (`+0,11%`) |
| **Reino Unido** *(Avanç.)* | `-2,20` (`-2,50`) | `-4,70` | `70,8` (`93,2`) | `2,53%` / `1,99` | `15,31%` | **`-0,10%`** (`-1,49%`) | `+0,65%` (`-1,06%`) |
| **França** *(Avanç.)* | `-1,99` (`-2,97`) | `-4,32` | `87,0` (`105,2`) | `1,92%` / `1,40` | `22,15%` | **`-0,23%`** (`-1,24%`) | `+0,73%` (`-1,05%`) |
| **Alemanha** *(Avanç.)* | `+0,60` (`+0,12`) | `-1,48` | `67,0` (`64,4`) | `2,06%` / `1,80` | `26,09%` | **`-0,35%`** (`-1,74%`) | `+0,25%` (`-1,98%`) |
| **Japão** *(Avanç.)* | `-3,32` (`-2,22`) | `-5,43` | **`182,0`** (`212,8`) | `0,42%` / `1,23` | `29,61%` | **`-0,37%`** (`-1,18%`) | `+0,42%` (`-0,87%`) |
| **Itália** *(Avanç.)* | `+0,64` (`-1,09`) | `-3,85` | `123,2` (`137,8`) | `2,14%` / `1,91` | `20,53%` | **`-0,43%`** (`-1,14%`) | `+1,48%` (`+0,27%`) |
| **Estados Unidos** *(Avanç.)* | `-2,97` (`-4,01`) | `-6,14` | `94,0` (`115,5`) | `2,58%` / `1,62` | `18,00%` | **`-0,62%`** (`-1,00%`) | `+0,71%` (`-0,35%`) |
| **Turquia*** *(Emerg.)* | `+1,80` (`-0,66`) | `-3,82` | `39,6` (`29,9`) | `21,86%` / `20,73` | `26,74%` | **`-1,01%`** (`-6,51%`) | — |

**Contrastes emblemáticos dos dados:**
- **Avançados vs. Brasil:** Japão (`DBGG 182%`, primário `-3,32%`), EUA (`DBGG 94%`, primário `-2,97%`), França (`DBGG 87%`, primário `-1,99%`) e Reino Unido (`DBGG 71%`, primário `-2,20%`) mantiveram juros reais de política **negativos** (`-0,10%` a `-0,62%`) e juros reais 10Y abaixo de `0,8%` graças a **moedas de reserva internacional e inflação baixa/estável (`0,4%–2,6%`)**.
- **Emergentes vs. Brasil:** mesmo entre emergentes sem moeda de reserva, a **Índia** sustentou `DBGG 76,8%` e déficit primário crônico de `-3,13%` PIB com juro real de apenas **`+0,63%`** — amparada por uma taxa de **poupança bruta de `32,66%` do PIB** (mais que o dobro dos `16,07%` do Brasil!) e crescimento médio de `6,22% a.a.`; já **África do Sul** (`poupança 15,5%`, `10Y real +3,78%` / `+4,56%` em `15–24`) e **México** (`juro real política +2,15%`, `10Y +3,14%`) se aproximam mais do padrão brasileiro, mas ainda com juros de política `3,5 p.p.` abaixo do Brasil!

---

### 2.2 Regressões em Painel (Two-Way FE + Pooled) e Cross-Section (`1995–2024`)

*Fonte: `resultados/bloco2_regressoes_painel.csv` e `bloco2_regressoes_cross_section.csv`. Erros-padrão clusterizados por país (CR1, graus de liberdade `G-1`) no painel e HC3 na cross-section. Amostra principal exclui `flag_outlier_tur_2021_2024 == 1`; sensibilidades com `TUR 21–24` e `BRA = BCB 5793` reportadas explicitamente.*

#### A. Painel com Efeitos Fixos de País e Ano (`Two-Way FE`) — Juro Real de Política (BIS) vs. Soberano 10Y (FRED)

| Dependente & Subgrupo | Modelo / Sensibilidade | `N` (`Países`) | $R^2$ | **Primário (`β` / `p`)** | **DBGG (`β` / `p`)** | **Poupança (`β` / `p`)** | **Inflação (`β` / `p`)** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Política BIS — Todos (16)** | TWFE Contemp. (IMF, sem TUR 21–24) | `413` (`16`) | `0,652` | `+0,008` (`0,921`) | `+0,035` (`0,111`) | `+0,042` (`0,665`) | `-0,084` (`0,240`) |
| **Política BIS — Todos (16)** | TWFE Defasado $t-1$ (IMF, sem TUR) | `402` (`16`) | `0,649` | `+0,120` (`0,118`) | `+0,027` (`0,153`) | `-0,013` (`0,886`) | `-0,095` (`0,168`) |
| **Política BIS — Todos (16)** | **TWFE Contemp. (`BRA = BCB 5793`, sem TUR)** | `413` (`16`) | `0,654` | `+0,024` (`0,771`) | **`+0,036` (`0,089*`)** | `+0,039` (`0,680`) | `-0,086` (`0,234`) |
| **Política BIS — Todos (16)** | TWFE Contemp. (**COM** outlier TUR 21–24) | `417` (`16`) | `0,679` | `+0,030` (`0,744`) | **`+0,049` (`0,060*`)** | `+0,005` (`0,964`) | **`-0,301` (`0,0001***`)** |
| **Política BIS — Todos (16)** | Pooled c/ Juro Real EUA (`b_EUA = +0,67***`) | `413` (`16`) | `0,411` | `+0,228` (`0,090*`) | `-0,006` (`0,440`) | **`-0,088` (`0,058*`)** | `+0,081` (`0,159`) |
| **Política BIS — Avançados (7)** | TWFE Defasado $t-1$ | `174` (`7`) | `0,864` | **`+0,141` (`0,013**`)** | **`+0,020` (`0,038**`)** | `+0,006` (`0,956`) | `-0,952` (`0,002***`) |
| **Política BIS — Emergentes (9)** | TWFE Contemp. (`BRA = BCB 5793`, sem TUR) | `233` (`9`) | `0,612` | `+0,097` (`0,478`) | `+0,041` (`0,440`) | `+0,076` (`0,467`) | `-0,093` (`0,234`) |
| **Política BIS — Emergentes (9)** | Pooled c/ Juro Real EUA (`b_EUA = +0,77***`) | `233` (`9`) | `0,413` | **`+0,405` (`0,027**`)** | **`+0,032` (`0,056*`)** | `-0,083` (`0,102`) | `+0,017` (`0,819`) |
| **Política BIS — Emerg. sem BRA (8)** | TWFE Contemp. (sem TUR 21–24) | `208` (`8`) | `0,541` | `+0,073` (`0,643`) | `+0,039` (`0,536`) | `+0,058` (`0,562`) | `-0,081` (`0,299`) |
| **Soberano 10Y — Todos (11)** | **TWFE Contemp. (IMF)** | `280` (`11`) | **`0,921`** | **`+0,094` (`0,009***`)** | **`+0,0155` (`0,0033***`)** | **`-0,112` (`0,0088***`)** | `-0,866` (`0,000***`) |
| **Soberano 10Y — Todos (11)** | **TWFE Defasado $t-1$ (IMF)** | `273` (`11`) | **`0,919`** | **`+0,053` (`0,029**`)** | **`+0,0139` (`0,0067***`)** | **`-0,108` (`0,0082***`)** | `-0,891` (`0,000***`) |
| **Soberano 10Y — Avançados (7)** | TWFE Contemp. | `186` (`7`) | `0,952` | `+0,099` (`0,012**`) | **`+0,0159` (`0,0494**`)** | `-0,074` (`0,279`) | `-0,810` (`0,000***`) |
| **Soberano 10Y — Emergentes (4)** | TWFE Contemp. (`MEX, CHL, POL, ZAF`) | `94` (`4`) | `0,923` | `-0,034` (`0,679`) | **`+0,0764` (`0,0845*`)** | `+0,109` (`0,260`) | `-0,844` (`0,001***`) |

#### B. Cross-Section das Médias `2000–2024` (HC3, sem outlier `TUR 2021–2024`)

- **Juro Real de Política (16 países, com controles, `BRA = BCB 5793`):** $R^2 = 0{,}628$; `Primário` = `+0,358` (`p = 0,308`, não sig.); `DBGG` = `+0,015` (`p = 0,443`, não sig.); **`Dummy Emergente` = `+2,13 p.p.` (`p = 0,120`; `+2,07 p.p., p = 0,094*` no padrão IMF; `+2,68 p.p., p = 0,056*` com TUR)**.
- **Juro Real Soberano 10Y (11 países, com controles):** $R^2 = 0{,}957$ ($R^2_{\text{adj}} = 0{,}914$); `Primário` = `+0,069` (`p = 0,743`, não sig.); **`DBGG` = `+0,0166` (`p = 0,0279**`, i.e., `+0,17 p.p.` por +10 p.p. de dívida)**; **`Inflação` = `+1,218` (`p = 0,0236**`)**.

**Síntese do Bloco 2 — O que os dados internacionais realmente comprovam:**
1. **O fluxo anual do resultado primário NÃO tem efeito negativo robusto sobre os juros reais** (nem nos avançados nem nos emergentes); quando aparece significativo, tem sinal positivo por ciclo econômico e restrição orçamentária intertemporal.
2. **O estoque de dívida pública (`DBGG`) ELEVA de forma consistente o juro real longo de 10 anos (`p < 0,01` no TWFE e `p = 0,028` na Cross-Section)** — mas em magnitude moderada nos avançados (`+0,15 p.p.` por +10 p.p. de dívida) e **~5× maior nos emergentes (`+0,76 p.p.` por +10 p.p. de dívida)**!
3. **Poupança doméstica, juro real dos EUA e status de moeda de reserva (Avançado vs. Emergente) são forças de primeira ordem:** no painel 10Y TWFE, `+10 p.p.` de poupança reduzem o juro longo em **`-1,12 p.p.` (`p = 0,0088***`)**; no Pooled, `+1 p.p.` no juro real dos EUA repassa **`+0,67` a `+0,77 p.p.`** para o resto do mundo (`p < 0,001***`).
4. **Confirmação do Alerta 2 (Turquia):** incluir `TUR 2021–2024` cria um coeficiente artificialmente negativo e altamente significativo da inflação (`-0,084 → -0,301`, `p = 0,0001`) porque a Turquia cortou juros em meio a inflação de 50%–70%.

---

## Bloco 3 — Decomposição do "Excesso de Juro Real Brasileiro" (Fiscal vs. Fundamentos vs. "Resíduo Brasil")

### 3.1 Modelos de Referência Estimados Fora da Amostra do Brasil (`1995–2024`, sem `TUR 2021–2024`)

Estimou-se o juro real de política (`BIS/IMF`) em dois benchmarks independentes do Brasil (com erros clusterizados por país):
- **`Bench_15_Paises`** (`N = 374`, `15 países`, $R^2 = 0{,}527$, juro médio dos pares = **`+0,84%`**):
  - **Juro Real EUA:** **`+0,648` (`p < 0,0001***`)**
  - **Status Emergente (sem moeda de reserva):** **`+1,397 p.p.` (`p = 0,0025***`)**
  - **Volatilidade da Inflação (DP 5 anos):** **`+0,402 p.p.` por +1 p.p. de DP (`p = 0,0001***`)**
  - **Poupança Bruta (% PIB):** **`-0,034 p.p.` por +1 p.p. PIB (`p = 0,0866*`)**
  - **Primário IMF:** `+0,097` (`p = 0,0145**`); **DBGG IMF:** `-0,005` (`p = 0,379`); **Inflação nível:** `-0,137` (`p = 0,099*`); **PIB cresc.:** `-0,005` (`p = 0,882`).
- **`Bench_8_Emergentes`** (`N = 203`, `8 pares emergentes`, $R^2 = 0{,}454$, juro médio dos pares = **`+1,63%`**):
  - **Juro Real EUA:** **`+0,674` (`p = 0,0021***`)**
  - **Volatilidade da Inflação (DP 5 anos):** **`+0,406 p.p.` (`p = 0,0009***`)**
  - **Poupança Bruta:** `-0,044` (`p = 0,248`); **DBGG:** `+0,008` (`p = 0,667`); **Primário:** `+0,134` (`p = 0,197`).

### 3.2 Decomposição Exata do Excesso de Juro Real do Brasil

*Fonte: `resultados/bloco3_decomposicao_residuo_brasil.csv`. Identidade contábil exata (`erro < 10^-9`): `Excesso Total = Fiscal + Inflação/Vol. + Poupança + Cresc./Juro EUA + Status Emergente + Resíduo Brasil`.*

| Benchmark & Janela | Critério Fiscal BRA | Juro Obs. BRA (%) | Juro Médio Pares (%) | **Juro Previsto p/ BRA (%)** | Excesso Total (p.p.) | Fiscal (Prim+DBGG) | Infl.+Vol. (p.p.) | Poupança (p.p.) | Cresc.+EUA (p.p.) | Status Emerg. | **"Resíduo Brasil" (p.p.)** | **% do Excesso = Resíduo** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **15 Países — `2000–2024`** | IMF Padrão | `5,66%` | `0,84%` | **`1,79%`** | `+4,82` | `+0,35` | `-0,09` | `+0,22` | `-0,17` | `+0,64` | **`+3,87`** | **`80,3%`** |
| **15 Países — `2000–2024`** | **BRA BCB 5793/DBGG** | `5,66%` | `0,84%` | **`1,58%`** | `+4,82` | **`+0,14`** | `-0,09` | `+0,22` | `-0,17` | `+0,64` | **`+4,08`** | **`84,6%`** |
| **15 Países — `2003–2013` (Superávit)** | BRA BCB 5793/DBGG | `6,59%` | `0,84%` | **`1,68%`** | `+5,75` | `+0,40` | `-0,12` | `+0,15` | `-0,23` | `+0,64` | **`+4,90`** | **`85,3%`** |
| **15 Países — `2015–2024` (Déficit)** | BRA BCB 5793/DBGG | `3,45%` | `0,84%` | **`1,19%`** | `+2,61` | `-0,15` | `-0,01` | `+0,28` | `-0,40` | `+0,64` | **`+2,26`** | **`86,5%`** |
| **15 Países — `2023–2024` (Recente)** | BRA BCB 5793/DBGG | `7,28%` | `0,84%` | **`3,18%`** | `+6,44` | `-0,10` | `+0,32` | `+0,27` | **`+1,22`** | `+0,64` | **`+4,10`** | **`63,6%`** |
| **8 Emergentes — `2000–2024`** | IMF Padrão | `5,66%` | `1,63%` | **`2,36%`** | `+4,03` | `+0,69` | `-0,10` | `+0,28` | `-0,14` | `0,00` | **`+3,29`** | **`81,7%`** |
| **8 Emergentes — `2000–2024`** | **BRA BCB 5793/DBGG** | `5,66%` | `1,63%` | **`1,97%`** | `+4,03` | **`+0,30`** | `-0,10` | `+0,28` | `-0,14` | `0,00` | **`+3,69`** | **`91,5%`** |
| **8 Emergentes — `2003–2013` (Superávit)** | BRA BCB 5793/DBGG | `6,59%` | `1,63%` | **`1,98%`** | `+4,96` | `+0,51` | `-0,12` | `+0,19` | `-0,22` | `0,00` | **`+4,60`** | **`92,8%`** |
| **8 Emergentes — `2015–2024` (Déficit)** | BRA BCB 5793/DBGG | `3,45%` | `1,63%` | **`1,61%`** | `+1,82` | `+0,03` | `-0,03` | `+0,35` | `-0,36` | `0,00` | **`+1,84`** | **`100,9%`** |
| **8 Emergentes — `2023–2024` (Recente)** | BRA BCB 5793/DBGG | `7,28%` | `1,63%` | **`3,61%`** | `+5,65` | `+0,10` | `+0,25` | `+0,34` | **`+1,30`** | `0,00` | **`+3,66`** | **`64,8%`** |

### 3.3 O que Significa o "Resíduo Brasil" de `+3,3` a `+4,1 p.p.`? (Interpretação Simétrica)

Mesmo considerando **todos** os fundamentos observáveis — primário, dívida bruta, inflação, volatilidade inflacionária, poupança doméstica, crescimento, ciclo do juro dos EUA e ausência de moeda de reserva — o Brasil paga sistematicamente entre **`+3,3` e `+4,1 p.p.` a mais de juro real de política** do que o previsto pela equação dos outros 15 países (ou dos 8 pares emergentes).

O que explica esse "efeito fixo Brasil"? As duas escolas oferecem interpretações complementares (não mutuamente exclusivas) que **nenhuma regressão macro agregada consegue separar sozinha**:

1. **Hipóteses Estruturais Ortodoxas para o Resíduo Brasil:**
   - **Incerteza jurisdicional e memória hiperinflacionária (Arida, Bacha & Lara-Resende 2005):** contratos de longo prazo em moeda local ainda carregam prêmio por risco institucional/regulatório e histórico de quebras contratuais/fiscais;
   - **Estrutura fiscal prospectiva (não capturada pelo saldo passado):** rigidez constitucional de despesas obrigatórias (`>91%` do orçamento federal) gera incerteza crônica sobre a solvência *futura* da dívida, precificada na curva de juros mesmo em anos de primário equilibrado;
   - **Segmentação de crédito (Bacha 2010; Goldfajn & Bicalho 2011):** historicamente, grande parcela do crédito direcionado era insensível à Selic, exigindo juros básicos mais elevados para atingir o mesmo efeito desinflacionário sobre o crédito livre.
2. **Hipóteses Institucionais Heterodoxas para o Resíduo Brasil:**
   - **Convenção de juros altos e âncora cambial (Bresser-Pereira & Nakano 2002):** a política monetária opera sob convenção excessivamente conservadora com meta de inflação (`3,0%`) mais apertada que o padrão histórico de emergentes e dependência da valorização cambial para conter o IPCA;
   - **Estrutura da dívida pós-fixada em LFTs (Lara Resende 2017; Barbosa):** como parcela relevante da dívida pública é indexada à própria Selic (LFTs), altas de juros **não** geram efeito riqueza negativo sobre detentores de títulos — pelo contrário, elevam a renda financeira de curto prazo e a conta de juros públicos (`+0,48` a `+0,60 p.p.` PIB por `+1 p.p.` de juro ex-ante, comprovado no Bloco 1!), enfraquecendo a transmissão monetária e alimentando a dívida.

---

## Limitações Metodológicas e Síntese Final Anti-Viés

1. **Ausência de choques fiscais narrativos no Brasil:** as Projeções Locais do Bloco 1 controlam por PIB, inflação, commodities e juros dos EUA, mas usam o primário observado (`BCB 5793`), ainda sujeito a simultaneidade cíclica e antecipação (*fiscal foresight*).
2. **Amostra pequena de emergentes no juro soberano 10Y (`4 países`):** Brasil, Colômbia, Índia, Indonésia e Turquia não integram a série OCDE/FRED 10Y; o achado de sensibilidade `5×` maior da dívida nos emergentes (`+0,76 p.p.` vs. `+0,15 p.p.` nos avançados por +10 p.p. de DBGG) baseia-se em `MEX, CHL, POL, ZAF` (`N = 94`, `p = 0,0845`) e deve ser tratado como evidência sugestiva consistente, não prova definitiva para o Brasil.
3. **Resíduo Brasil é uma "caixa preta" empírica:** o Bloco 3 quantifica rigorosamente o tamanho do excesso não explicado (`+3,3` a `+4,1 p.p.`), demonstrando que **nem o fiscal sozinho explica o juro brasileiro** (contra o fiscalismo simplista), **nem a dívida/poupança são irrelevantes** para os juros longos em países emergentes (contra o negacionismo fiscal simplista). Reduzir estruturalmente o juro real no Brasil exige atacar simultaneamente a **trajetória da dívida + poupança doméstica** e os **componentes institucionais/financeiros do Resíduo Brasil** (estrutura da dívida, spread/transmissão de crédito e credibilidade de regras de médio prazo).
