# Estudo 06 — Produtividade (*Growth Accounting* & *Shift-Share*), Poupança (Pública vs. Privada & Granger) e Salário Mínimo (Econometria & 5 Regras `2027–2036`)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — pronto para auditoria crítica pelo Agente 3 (Revisor Crítico)  
**Script reproduzível:** [`estudos/06_produtividade_poupanca_salario_minimo/scripts/rodar_estudo06.py`](scripts/rodar_estudo06.py) (`SEED = 202506`, 100% offline, tempo `2.308 ms`)  
**Outputs auditáveis:** [`resultados/resultados_estudo06.json`](resultados/resultados_estudo06.json) e 9 CSVs em `resultados/`.

> **Conformidade com o `PROTOCOLO_METODOLOGICO.md`:**  
> Todos os dados empíricos provêm exclusivamente das bases auditadas pelo Agente 1 (`85/85` séries validadas: PWT 11.0 via FRED, World Bank WDI, IBGE SIDRA `2072` e PNAD-C, BCB SGS, Ipeadata e Tesouro RTN). Toda simulação prospectiva (`2027–2036`) roda sob **ambos os fechamentos teóricos rivais** (**Modelo A Pós-Keynesiano / SFC** vs. **Modelo B Novo-Keynesiano / BCB**), explicitando equações, limitações estatísticas e *trade-offs*.

---

## Sumário Executivo — Os 3 Achados Centrais

1. **Produtividade (Bloco 1):** O Brasil exibe o maior **paradoxo do capital humano** entre 11 países — **1º lugar** em contribuição de escolaridade (`+1,11 p.p. a.a.` em `1991–2023`), mas **11º (último)** em Produtividade Total dos Fatores (`-0,87 p.p.` resíduo / `-0,83%` PWT oficial; `-1,94 p.p.` em `2014–2023`) e **10º de 11** em eficiência de conversão de P&D em patentes (`22,7` patentes/milhão por `1%` PIB de P&D vs. `765,3` na Coreia e `460,4` na China). A decomposição **Shift-Share (McMillan & Rodrik 2011, `1991–2024`)** revela que o Brasil falhou nos dois lados do debate: teve **baixo ganho intra-setorial** (*Within* = `+0,80 p.p. a.a.` na média de 33 anos, contra `+5,29` na China, `+3,25` na Coreia e `+2,72` na Polônia — dando razão a Veloso/Bonelli) **e** perdeu o motor da **mudança estrutural** (*Between* = `-0,01 p.p. a.a.`, tornando-se regressivo em `2015–2024`: `-0,05 p.p.`, com queda do emprego industrial e serviços de produtividade cadente — dando razão a Gala/Rodrik). Nas simulações `2027–2036`, apenas o **Pacote Completo (Reforma Tributária + `GND 4` + Spread `-6 p.p.` + P&D/Educação Técnica)** gera salto consensual de **`+14,6%` a `+15,7%` no PIB**, derrubando a DBGG em **`-42` a `-86 p.p.`**!
2. **Poupança (Bloco 2):** No Brasil, a Poupança Bruta caiu de `18,06%` (`2003–2010`) para `14,65%` (`2026*`) porque a **Poupança Pública (limite inferior `GND 4`) desabou de `-1,55%` para `-8,96%` PIB** junto à explosão da **Conta de Juros (`8,99%` PIB)** — enquanto a **Poupança Privada Implícita "inflou" de `19,34%` para `23,61%` PIB** como espelho contábil financeiro que não virou máquinas (`FBKF = 16,22%`). Nos testes de **Causalidade de Granger (`11 países`, `1991–2025`)**, o painel agrupado com Efeitos Fixos favorece fortemente o sentido **Solow (`Δ Poupança → Δ FBKF`, `p < 0,0003***`; `Δ Poupança → PIB`, `p = 0,011**`)**, mas no **Brasil isolado** a relação dominante foi `PIB → Δ Poupança` (`p = 0,029**`). Na simulação `2027–2036`, **arrochar o consumo popular (`P1`) aciona o Paradoxo da Parcimônia** (derruba PIB `-1,4%` a `-4,2%` e Renda 40% `-11%` a `-13%`, sem elevar a poupança total!), enquanto **reduzir a despoupança pública + incentivar reinvestimento produtivo (`P2`)** eleva a Poupança Bruta a **`~20%` PIB**, a FBKF a **`19,5%–19,9%`** e o PIB em **`+8,2%` a `+9,9%`** em **ambas as escolas**!
3. **Salário Mínimo (Bloco 3):** Entre `1995` e `2026*`, o SM Real saltou **`+167,2%`** (`R$ 617 → R$ 1.648`) contra **`+26,5%`** da produtividade do trabalho (`1995–2025`), dobrando a razão `SM/Produtividade` (`205,8`), reduzindo o Gini (`59,5 → 50,3`) e elevando o bloco fiscal indexado (`RGPS + BPC + Abono/Seguro`) para **`9,87%` do PIB** (base direta indexada `~7,02%` PIB $\implies +0{,}0702\%$ PIB por `+1%` real no SM). Na econometria trimestral (`2013Q1–2026Q3`, HAC), `+1%` no SM Real eleva significativamente o rendimento médio (`+1,30%, p = 0,0004***`) e o bloco fiscal (`+1,11% real, p = 0,0008***`), **sem evidência de aumento do desemprego (`p = 0,697`)** (com a ressalva de endogeneidade pró-cíclica da regra atual). Nas **5 Regras simuladas (`2027–2036`)**, congelar o SM (`Regra 1`) economiza dívida mas derruba em `-8,9%` a `-10,9%` a renda dos 40% mais pobres; subir `+4%` real a.a. (`Regra 3`) explode o Kaitz (`54%–55%`), o bloco fiscal (`11,65%` PIB) e a DBGG (`+26,2 p.p.` no NK); já a **Regra 4A (Produtividade com vinculação)** estabiliza o Kaitz (`44,3%`) e alivia a DBGG (`-5` a `-13 p.p.`), enquanto a **Regra 4B (Produtividade + Desvinculação Parcial 50% com metade da economia indo para `GND 4`/Creches)** entrega mais PIB (`+1,4%` a `+2,0%`), muito menos dívida (`-13` a `-30 p.p.`) e quase nenhuma perda na renda dos 40% (`-0,6%` a `-1,5%`), explicitando o *trade-off* político do piso previdenciário.

---

## Bloco 1 — Produtividade: *Growth Accounting*, *Shift-Share* Setorial e 4 Motores (`2027–2036`)

### 1.1 *Growth Accounting* (`1991–2023`, PWT 11.0) e Eficiência de Inovação (`P&D → Patentes`)

*Fonte: `resultados/bloco1_growth_accounting_11paises.csv`.*

| País | PIB Log (% a.a.) | Emprego (p.p.) | **Cap. Humano (p.p.)** | Capital Físico (p.p.) | **Resíduo PTF (p.p.)** | PTF Oficial PWT (% a.a.) | PTF `2023` (`1990=100`) | P&D (% PIB) | Patentes / Milhão Hab. | **Patentes por `1%` P&D** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **China (`CHN`)** | `8,53` | `+0,26` | `+0,60` | `+4,35` | **`+3,33`** | `+3,21` | `288,1` | `2,58` | `1.186,7` | **`460,4`** |
| **Índia (`IND`)** | `5,86` | `+1,13` | `+0,74` | `+2,92` | **`+1,08`** | `+0,78` | `129,3` | `0,65` | `43,6` | `67,5` |
| **Coreia do Sul (`KOR`)** | `4,57` | `+0,74` | `+0,51` | `+2,69` | `+0,64` | `+0,96` | `137,4` | `4,94` | `3.783,2` | **`765,3`** |
| **Chile (`CHL`)** | `4,25` | `+0,88` | `+0,28` | `+2,86` | `+0,23` | `+0,11` | `103,5` | `0,39` | `19,7` | `50,3` |
| **Polônia (`POL`)** | `3,57` | `+0,23` | `+0,44` | `+1,70` | **`+1,20`** | `+1,03` | `140,6` | `1,56` | `92,0` | `59,1` |
| **EUA (`USA`)** | `2,46` | `+0,55` | `+0,20` | `+0,85` | `+0,86` | `+0,62` | `122,7` | `3,45` | `795,0` | `230,6` |
| **África do Sul (`ZAF`)** | `2,28` | `+0,66` | `+0,70` | `+0,96` | `-0,03` | `-0,09` | `97,1` | `0,61` | `5,5` | `8,9` |
| **Brasil (`BRA`, `91–23`)** | **`2,24`** | `+0,77` | **`+1,11` (1º/11)** | `+1,23` | **`-0,87` (11º/11)** | **`-0,83`** | **`76,0`** | **`1,19`** | **`27,1`** | **`22,7` (10º/11)** |
| **México (`MEX`)** | `2,12` | `+0,81` | `+0,29` | `+1,59` | `-0,57` | `-0,73` | `78,5` | `0,25` | `9,0` | `35,3` |
| **Alemanha (`DEU`)** | `1,35` | `+0,27` | `+0,15` | `+0,58` | `+0,35` | `+0,57` | `120,7` | `3,15` | `480,0` | `152,2` |
| **Japão (`JPN`)** | `0,82` | `+0,09` | `+0,24` | `+0,68` | `-0,19` | `-0,05` | `98,4` | `3,44` | `1.913,0` | `555,9` |
| *Brasil (`2014–2023`)* | *`0,53`* | *`+0,43`* | *`+1,25`* | *`+0,80`* | ***`-1,94`*** | *`-1,75`* | *`76,1`* | *`1,19`* | *`27,1`* | *`22,8`* |

**Diagnóstico de Inovação (`P&D → Patentes`):** o Brasil **não** gasta pouco em P&D frente a emergentes (`1,19%` do PIB — quase o dobro da Índia e 3× o Chile), mas converte esse esforço em apenas **`22,7` patentes por milhão de habitantes para cada `1%` de P&D** — **34× menos eficiente que a Coreia do Sul (`765,3`)**, **20× menos que a China (`460,4`)** e menos da metade do Chile (`50,3`) e da Polônia (`59,1`), refletindo P&D fortemente concentrado no setor público/acadêmico desconectado de empresas industriais competitivas.

---

### 1.2 Decomposição *Shift-Share* Setorial (`1991–2024`, McMillan & Rodrik 2011)

Identidade exata sobre Agropecuária, Indústria Total e Serviços ($\text{Within} + \text{Between} \equiv \Delta Y$, erro `< 10^-4`):
$$\Delta Y = \underbrace{\sum_{s} \theta_{s,0} \Delta y_s}_{\text{Intra-Setorial (Within)}} + \underbrace{\sum_{s} y_{s,1} \Delta \theta_s}_{\text{Mudança Estrutural (Between)}}$$

*Fonte: `resultados/bloco1_shift_share_11paises.csv`.*

| País / Subperíodo | Prod. Inicial → Final (US$ PPC) | Cresc. Total (%) | CAGR (% a.a.) | **Efeito *Within* (p.p. a.a. / %)** | **Efeito *Between* (p.p. a.a. / %)** | *Within* Agro / Ind. / Serv. (% acum.) | $\Delta$ Emprego Ind. / Serv. (p.p.) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **China (`1991–2024`)** | `3.280 → 45.834` | `+1.297,3%` | **`+8,32%`** | **`+5,29`** (`63,6%`) | **`+3,03`** (`36,4%`) | `+231%` / **`+303%`** / `+291%` | **`+10,2`** / `+27,2` |
| **Índia (`1991–2024`)** | `6.411 → 23.430` | `+265,4%` | **`+4,01%`** | **`+2,98`** (`74,3%`) | **`+1,03`** (`25,7%`) | `+75%` / `+30%` / `+92%` | **`+10,8`** / `+10,0` |
| **Polônia (`1995–2024`)** | `36.400 → 92.968` | `+155,4%` | **`+3,29%`** | **`+2,72`** (`82,8%`) | **`+0,57`** (`17,2%`) | `+20%` / `+44%` / `+65%` | `-1,6` / `+18,7` |
| **Coreia (`1991–2024`)** | `35.978 → 98.259` | `+173,1%` | **`+3,09%`** | **`+3,25`** (`105,1%`) | `-0,16` (`-5,1%`) | `+6%` / **`+116%`** / `+60%` | `-13,5` / `+23,8` |
| **Chile (`1991–2024`)** | `32.690 → 64.104` | `+96,1%` | **`+2,06%`** | **`+2,13`** (`103,5%`) | `-0,07` (`-3,5%`) | `+12%` / `+42%` / `+45%` | `-5,1` / `+15,6` |
| **EUA (`1997–2021`)** | `101.499 → 149.936` | `+47,7%` | `+1,64%` | `+1,60` (`97,9%`) | `+0,03` (`2,1%`) | `+1%` / `+9%` / `+36%` | `-4,1` / `+5,2` |
| **Alemanha (`1991–2024`)** | `93.525 → 123.669` | `+32,2%` | `+0,85%` | `+0,89` (`104,6%`) | `-0,04` (`-4,6%`) | `+3%` / `+18%` / `+12%` | `-12,1` / `+14,7` |
| **Brasil (`1991–2024`)** | **`32.042 → 41.441`** | **`+29,3%`** | **`+0,78%`** | **`+0,80`** (`101,7%`) | **`-0,01`** (`-1,7%`) | **`+11,2%`** / **`+6,8%`** / **`+11,9%`** | **`-4,7`** / **`+13,1`** |
| **México (`1991–2024`)** | `50.430 → 48.518` | `-3,8%` | `-0,12%` | `-0,41` | `+0,30` | `+1,9%` / `+0,7%` / `-15,9%` | `+2,6` / `+11,7` |
| *Brasil `1991–2002`* | *`32.042 → 33.447`* | *`+4,4%`* | *`+0,39%`* | *`+0,28`* (`72,6%`) | *`+0,11`* (`27,4%`) | *`+0,7%` / `-3,0%` / `+5,5%`* | *`-1,3` / `+3,2`* |
| *Brasil `2003–2014`* | *`33.406 → 41.621`* | *`+24,6%`* | *`+2,02%`* | *`+1,75`* (`86,8%`) | *`+0,27`* (`13,2%`) | *`+2,5%` / `+2,1%` / `+16,8%`* | *`+0,5` / `+4,6`* |
| *Brasil `2015–2024`* | *`40.241 → 41.441`* | *`+3,0%`* | *`+0,33%`* | *`+0,38`* (`116,2%`) | ***`-0,05`*** (`-16,2%`) | *`+3,3%` / `+5,7%` / **`-5,6%`*** | ***`-2,5`*** / *`+4,1`* |

**Veredito Empírico sobre Veloso/Bonelli (*Within*) vs. Gala/Rodrik (*Between*):**
- **Veloso/Bonelli acertam no diagnóstico de longo prazo do Brasil:** quase toda a distância do Brasil frente a Coreia, Polônia e Chile está no **baixíssimo ganho *Within* dentro da Indústria (`+6,8%` em 33 anos vs. `+116,2%` na Coreia e `+44,2%` na Polônia) e dos Serviços (`+11,9%` em 33 anos; negativo `-5,6%` em `2015–2024`)**, contrastando com o desempenho positivo da Agropecuária (`+11,2%`).
- **Gala/Rodrik acertam no contraste com a Ásia/Polônia e na década recente:** China (`Between = +3,03 p.p. a.a.`), Índia (`+1,03 p.p.`) e Polônia (`+0,57 p.p.`) ganharam enorme impulso via mudança estrutural virtuosa, enquanto o Brasil teve mudança estrutural **nula em 33 anos (`-0,01 p.p.`) e regressiva em `2015–2024` (`-0,05 p.p.`)**, transferindo emprego da indústria (`-4,7 p.p.`) para serviços urbanos cuja produtividade caiu!

---

### 1.3 Simulação `2027–2036` (SFC vs. NK): Os 4 Motores de Produtividade no Brasil

*Fonte: `resultados/bloco1_simulacao_4motores_2036.csv`. Baseline fim de 2026: `DBGG = 83,70%`, `FBKF = 16,68%`, `Ind./VA = 13,81%`, `Juro Real = 9,18%`, `GND 4 = 0,55%`, `Spread = 21,0 p.p.`.*

| Cenário (`2036`) | $\Delta$ PIB SFC / NK (%) | FBKF SFC / NK (% PIB) | Ind. VA SFC / NK (%) | Juro Real SFC / NK (%) | DBGG SFC / NK (% PIB) | $\Delta$ DBGG SFC / NK (p.p.) | $\Delta$ Renda 40% SFC / NK (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base Inércia (`PTF = 0%`)** | `0,00%` / `0,00%` | `16,69` / `15,98` | `13,81` / `13,50` | `6,83` / `10,30` | `139,0` / `177,9` | `0,0` / `0,0` | `0,00%` / `0,00%` |
| **Motor 1 — Reforma Trib. & Alocação (`+0,35 p.p.` PTF)** | `+2,96%` / `+3,27%` | `16,86` / `16,30` | `14,04` / `13,84` | `6,42` / `9,43` | `130,5` / `159,3` | `-8,5` / `-18,7` | `+2,61%` / `+2,87%` |
| **Motor 2 — Infraestrutura `GND 4` (`0,55→1,25%`, s/ âncora)** | `+2,02%` / `+1,14%` | `17,70` / `16,77` | `14,05` / `13,73` | `6,84` / `10,37` | `142,3` / `184,9` | **`+3,2`** / **`+7,0`** | `+3,37%` / `+2,59%` |
| **Motor 3 — Crédito Produtivo (`Spread -6 p.p.`)** | **`+4,95%`** / **`+5,34%`** | `17,88` / `17,28` | `14,56` / `14,35` | `6,27` / `9,60` | `126,5` / `156,0` | `-12,5` / `-21,9` | `+4,36%` / `+4,70%` |
| **Motor 4 — Pacote Completo (`+1,0 p.p.` PTF + GND4 + Spread + Âncora)** | **`+14,60%`** / **`+15,73%`** | **`19,40`** / **`19,67`** | **`15,35`** / **`15,35`** | **`4,37`** / **`3,00`** | **`96,7`** / **`92,4`** | **`-42,3`** / **`-85,6`** | **`+14,53%`** / **`+15,51%`** |

---

## Bloco 2 — Poupança: Pública vs. Privada, Causalidade de Granger e Paradoxo da Parcimônia

### 2.1 O Espelho Contábil da Poupança no Brasil (`2000–2026*`, % do PIB)

*Fonte: `resultados/bloco2_poupanca_brasil_decomposicao.csv` (IBGE `2072`, BCB SGS e RTN). Nota: Poupança Pública usa investimento `GND 4` federal (limite inferior conservador; ver Alerta 1 do Agente 1).*

| Subperíodo | Poupança Bruta Total (IBGE) | **Poupança Pública Est. (`Nom + GND4`)** | **Poupança Privada Implícita** | Poupança Externa (`-TC`) | FBC / FBKF (% PIB) | Primário BCB (% PIB) | **Conta de Juros BCB (% PIB)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `2000–2002` | `14,34` | — | — | `3,45` | `18,36` / `18,22` | `+3,19` | `7,61` |
| `2003–2010` | **`18,06`** | **`-1,55`** | `19,34` | `0,50` | `18,98` / `18,15` | `+3,12` | `6,30` |
| `2011–2014` | `17,63` | `-2,46` | `20,09` | `3,76` | `21,37` / **`20,53`** | `+1,57` | `4,98` |
| `2015–2019` | `13,28` | `-7,33` | `20,61` | `2,54` | `15,52` / `15,70` | `-1,68` | `6,27` |
| `2020–2022` | `15,91` | `-6,94` | `22,85` | `2,05` | `17,91` / `17,43` | `-2,42` | `4,97` |
| `2023–2025` | `14,57` | `-8,02` | `22,59` | `2,39` | `16,62` / `16,67` | `-1,04` | `7,51` |
| **`2026*`** | **`14,65`** | **`-8,96`** | **`23,61`** | — | `16,76` / `16,22` | `-0,52` | **`8,99`** |

**Explicação do Espelho Contábil:** entre `2003–2010` e `2026*`, a Poupança Privada Implícita saltou **`+4,27 p.p.`** (`19,34% → 23,61%`), mas a FBKF *caiu* (`18,15% → 16,22%`). Por quê? Porque grande parte da **despoupança pública (`-8,96%` PIB)** decorre da **Conta de Juros (`8,99%` PIB)** paga ao setor privado detentor de títulos públicos: contabilmente, essa transferência negativa no governo vira "poupança financeira" no setor privado, sem gerar uma única fábrica ou máquina adicional!

---

### 2.2 Testes de Causalidade de Granger (`1991–2025`, 11 Países, em Primeiras Diferenças)

*Fonte: `resultados/bloco2_granger_poupanca_11paises.csv`. Painel agrupado utiliza Efeitos Fixos de País (`T = 319–360`). Reportam-se lags `1` e `2` (todos os 3 lags dos 11 países constam no CSV).*

| Escopo | Solow: `Δ Poupança → Δ FBKF` (`p` lag1 / lag2 / `Σβ`) | Keynes: `Δ FBKF → Δ Poupança` (`p` lag1 / lag2 / `Σβ`) | Solow: `Δ Poupança → PIB` (`p` lag1 / lag2 / `Σβ`) | Keynes: `PIB → Δ Poupança` (`p` lag1 / lag2 / `Σβ`) |
| :--- | :---: | :---: | :---: | :---: |
| **Painel 11 Países (FE)** | **`0,0003***` / `<0,0001***`** (`+0,29`) | `0,167` / `0,210` (`+0,07`) | **`0,0113**` / `0,0199**`** (`+0,39`) | `0,138` / `0,507` (`-0,04`) |
| **Brasil (`BRA`)** | `0,187` / `0,656` (`+0,14`) | `0,073*` / `0,362` (`-0,46`) | `0,463` / `0,522` (`+0,51`) | **`0,0294**`** / `0,115` (`-0,23`) |
| **China (`CHN`)** | **`0,0539*` / `0,0884*`** (`+0,47`) | `0,302` / `0,152` (`-0,08`) | `0,187` / `0,351` (`+0,38`) | `0,665` / `0,236` (`-0,06`) |
| **Coreia do Sul (`KOR`)** | `0,864` / `0,185` (`+0,36`) | `0,849` / `0,843` (`+0,09`) | `0,852` / `0,739` (`+0,60`) | `0,336` / `0,504` (`-0,12`) |
| **Polônia (`POL`)** | `0,884` / `0,920` (`+0,12`) | `0,444` / **`0,0161**`** (`-0,16`) | `0,432` / `0,447` (`+0,57`) | `0,664` / `0,589` (`-0,07`) |

**Leitura Honesta dos Testes:** no **painel internacional agregado (`360` obs.)**, há forte precedência temporal no sentido **Solow (`Poupança → FBKF` e `Poupança → PIB`, `p < 0,02` em todos os lags `1..3`)**, corroborando que economias com poupança doméstica robusta financiam ciclos mais longos de investimento. Contudo, em **amostras nacionais curtas (`T = 30–34`)**, a dinâmica varia por país (na China prevalece `Poupança → FBKF`; no Brasil prevalece `PIB → Δ Poupança` em lag 1, refletindo ciclos de renda e conta corrente).

---

### 2.3 Simulação `2027–2036` (SFC vs. NK): Paradoxo da Parcimônia (`P1`) vs. Poupança Virtuosa (`P2`)

*Fonte: `resultados/bloco2_simulacao_poupanca_2036.csv`.*

| Cenário (`2036`) | $\Delta$ PIB SFC / NK (%) | Poupança Bruta SFC / NK (% PIB) | Poupança Pública SFC / NK (% PIB) | FBKF SFC / NK (% PIB) | Juro Real SFC / NK (%) | DBGG SFC / NK (% PIB) | $\Delta$ Renda 40% SFC / NK (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Base Inércia** | `0,00%` / `0,00%` | `14,45` / `12,00` | `-9,38` / `-15,64` | `16,69` / `15,98` | `6,83` / `10,30` | `139,0` / `177,9` | `0,00%` / `0,00%` |
| **P1 — Poupança Forçada (Arrocho Consumo `-2%` PIB)** | **`-4,17%`** / **`-1,43%`** | **`13,97`** / **`12,02`** | `-10,17` / `-15,44` | `16,66` / `16,04` | `6,82` / `10,13` | `147,3` / `176,8` | **`-13,22%`** / **`-11,01%`** |
| **P2 — Poupança Pública Virtuosa + Reinvestimento** | **`+8,19%`** / **`+9,85%`** | **`19,59`** / **`20,01`** | **`-2,79`** / **`-1,71`** | **`19,48`** / **`19,87`** | **`4,48`** / **`3,04`** | **`95,6`** / **`89,3`** | **`+7,91%`** / **`+9,37%`** |

**Conclusão do Bloco 2:** **COMO se aumenta a poupança importa mais do que a meta abstrata de poupar.** Forçar famílias de baixa renda a consumir menos (`P1`) dispara o **Paradoxo da Parcimônia** — destrói demanda e renda dos 40% mais pobres (`-11%` a `-13%`) sem sequer elevar a poupança agregada em 2036! Já **zerar a despoupança pública via queda de juros + âncora crível + reinvestimento corporativo em máquinas (`P2`)** entrega poupança de `~20%` PIB, FBKF de `~20%` e fortes ganhos sociais em **ambas as escolas**.

---

## Bloco 3 — Salário Mínimo: Kaitz, Econometria Brasil (`1995–2026`) e 5 Regras (`2027–2036`)

### 3.1 Fatos Históricos (`1995–2026*`) e Testes Econométricos Transparentes (HAC)

Entre `1995` e `2026*`, o SM real cresceu **`+167,2%`** (`R$ 617,04 → R$ 1.648,45`), superando largamente a produtividade do trabalho (`+26,5%` até 2025 $\implies$ razão `SM / Produtividade = 205,8`), enquanto o Gini caiu de `59,5` (`1995`) para `50,3` (`2024`), o Índice de Kaitz ficou em `43,5%` (`2026*`) e o bloco fiscal indexado (`RGPS + BPC + Abono/Seguro`) alcançou **`9,87%` do PIB** (`bloco3_sm_evolucao_1995_2026.csv`).

*Fonte: `resultados/bloco3_econometria_sm_brasil.csv`. Regressões em diferenças controlando pelo crescimento do PIB real (HAC Newey-West).*

| Frequência & Amostra (`T`) | Variável Dependente | Coef. `+1%` SM Real (`β`) | Erro-Padrão HAC | `p-valor` | $R^2$ | Leitura Honesta |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Anual** `1996–2024` (`25` obs. consec.) | `Δ Gini (WDI)` | `-0,1090` | `0,1054` | `0,3124` | `0,101` | Sinal negativo esperado, **não sig.** em diff anual simples |
| **Anual RTN** `2016–2025` (`10` obs.) | **`Δ Bloco Fiscal SM (% PIB)`** | **`+0,1533`** | `0,0312` | **`0,0017***`** | `0,830` | **Altamente sig.** (indexação direta + concessões BPC/RGPS) |
| **Anual RTN** `2016–2025` (`10` obs.) | **`Δln Bloco Fiscal SM Real (%)`** | **`+1,1057`** | `0,1950` | **`0,0008***`** | `0,734` | **Altamente sig.** (elasticidade unitária no bloco vinculado) |
| **Trimestral YoY** `13Q1–26Q3` (`55`) | **`Δ4 ln Rendimento Real (%)`** | **`+1,2962`** | `0,3454` | **`0,0004***`** | `0,520` | **Altamente sig.** (forte efeito farol sobre a renda média) |
| **Trimestral YoY** `13Q1–26Q3` (`55`) | `Δ4 Desocupação (p.p.)` | `+0,0526` | `0,1343` | `0,6966` | `0,322` | **Inconclusivo / nulo** (sem choque visível no desemprego agregado) |
| **Trimestral YoY** `13Q1–26Q3` (`55`) | `Δ4 Assalariados Formais (p.p.)` | **`+0,2062`** | `0,0747` | **`0,0080***`** | `0,232` | Positivo na amostra (atenção: regra do SM é pró-cíclica!) |
| **Trimestral YoY** `13Q1–26Q3` (`55`) | `Δ4 Conta Própria (p.p.)` | **`-0,1508`** | `0,0547` | **`0,0080***`** | `0,243` | Queda concomitante (coerente com ciclo aquecido/Engbom-Moser) |
| **Trimestral YoY** `16Q4–26Q3` (`40`) | `Δ4 Informalidade Oficial (p.p.)` | `-0,1760` | `0,0887` | `0,0547*` | `0,431` | Marginalmente negativo (sujeito a endogeneidade cíclica) |

> **Ressalva econométrica obrigatória:** os testes em séries agregadas confirmam fortemente o **efeito farol sobre rendimentos** e a **pressão fiscal direta sobre `RGPS+BPC+Abono`**, e **não** encontram elevação agregada do desemprego — mas **não identificam causalidade pura sobre emprego/informalidade** porque a regra brasileira do SM (`PIB t-2`) concede maiores ganhos reais justamente em fases de aquecimento econômico e porque a série anual fiscal (`T = 10`) é curta.

---

### 3.2 Simulação `2027–2036` (SFC vs. NK): 5 Regras de Salário Mínimo

**Equação Fiscal Explícita (calibrada ao RTN `2026*`):** o bloco fiscal indexado soma `9,87%` do PIB (`RGPS = 8,15%`, dos quais `~65%` atrelados ao piso = `5,30%`; `BPC/LOAS = 1,02%`; `Abono/Seguro = 0,70%`) $\implies$ **base direta indexada $= 7,02\%$ do PIB**, ou seja, **`+1%` real permanente no SM eleva a despesa obrigatória em `+0,0702%` do PIB** (multiplicado por `0,50` na Regra 4B de desvinculação parcial, onde metade da economia vai para `GND 4` / creches e metade reduz DBGG).

*Fonte: `resultados/bloco3_simulacao_5regras_sm_2036.csv`. Desvios calculados contra a **Regra 2 (Fórmula Atual vigente)**.*

| Regra do SM (`2036`) | SM Real `2036` (R$ nov/26) | Kaitz `2036` (%) | Bloco SM / `GND 4` (% PIB) | **$\Delta$ PIB SFC / NK (%)** | **DBGG SFC / NK (% PIB)** | $\Delta$ DBGG SFC / NK (p.p.) | $\Delta$ Gini (p.p.) | $\Delta$ Informal SFC / NK (p.p.) | **$\Delta$ Renda 40% SFC / NK (%)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Regra 1 — Congelamento (`0%` real)** | `R$ 1.648` | `40,1%` | `8,85` / `0,55` | `-1,77%` / `-0,02%` | `130,5` / `155,0` | `-11,0` / `-27,5` | **`+1,21` / `+1,13`** | `0,0` / `0,0` | **`-10,87%`** / **`-8,90%`** |
| **Regra 2 — Fórmula Atual (`PIB t-2`, `0,6–2,5%`)** | `R$ 1.987–2.013` | `46,3%` | `10,2` / `0,55` | `0,00%` / `0,00%` | `141,5` / `182,5` | `0,0` / `0,0` | `0,00` | `+0,7` / `+1,7` | `0,00%` / `0,00%` |
| **Regra 3 — Agressiva (`+4,0%` real, vinc. plena)** | **`R$ 2.440`** | **`53,5–55,1%`** | **`11,65`** / `0,55` | **`+0,95%`** / **`-2,00%`** | `150,0` / **`208,6`** | `+8,5` / **`+26,2`** | `-1,22` / `-1,27` | `+3,0` / **`+8,2`** | `+11,07%` / `+8,94%` |
| **Regra 4A — Produtividade (`0–2,5%`) c/ Vinculação** | `R$ 1.877–1.894` | **`44,3%`** | `9,80` / `0,55` | `-0,35%` / `+0,18%` | `136,5` / `169,2` | `-5,0` / `-13,3` | `+0,37` / `+0,35` | `+0,0` / `+0,1` | `-3,27%` / `-2,67%` |
| **Regra 4B — Produtiv. + Desvinc. Parcial 50% → `GND 4`** | `R$ 1.907–1.923` | **`44,3%`** | **`9,37`** / **`0,80`** | **`+1,39%`** / **`+2,03%`** | **`128,6`** / **`152,5`** | **`-12,9`** / **`-30,0`** | `+0,48` | `+0,0` / `+0,1` | **`-1,47%`** / **`-0,61%`** |

---

## Síntese Final Anti-Viés — Trade-offs Reais dos 3 Pilares

1. **Na Produtividade:** nenhuma bala de prata isolada resolve o atraso brasileiro; é preciso combinar **melhora intra-setorial** (reforma tributária, redução do spread bancário, conversão de P&D em inovação empresarial) com **recomposição de infraestrutura física (`GND 4`)** sob âncora fiscal crível.
2. **Na Poupança:** cortar consumo popular em recessão falha (Paradoxo da Parcimônia); a saída consensual entre ortodoxos e heterodoxos é **estancar a despoupança pública (baixando a conta de juros de `8,99%` PIB)** e canalizar poupança corporativa para máquinas e equipamentos.
3. **No Salário Mínimo:** extremos falham — congelar (`Regra 1`) penaliza duramente os 40% mais pobres (`-9%` a `-11%`) e agrava o Gini, enquanto reajustes muito acima da produtividade (`Regra 3`) pressionam fortemente o bloco previdenciário (`11,65%` PIB), o Kaitz (`>53%`) e a dívida pública no NK (`+26,2 p.p.`). As regras ancoradas em produtividade (`4A` e `4B`) oferecem o melhor equilíbrio — cabendo à sociedade escolher conscientemente o **trade-off entre `4A` (preservar ganho integral nos pisos previdenciários) e `4B` (alocar metade do espaço fiscal em obras/creches e redução de juros/dívida)**.
