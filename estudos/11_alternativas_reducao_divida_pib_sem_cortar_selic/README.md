# Estudo 11 — Alternativas para Reduzir a Dívida/PIB do Brasil sem Depender Apenas de Cortar a Selic

**Pergunta de pesquisa:** Sob restrição externa dura (juros dos EUA elevados, `US10Y = 4,75%`, risco de repasse cambial e inflação), é possível estabilizar ou reduzir a relação Dívida/PIB brasileira (`DBGG = 83,70%` PIB; `DLSP = 69,34%` PIB em `out/2026*`) sem depender apenas de cortes artificiais da Selic? Quais canais funcionam na solvência real (`DLSP` e conta de juros), quais são apenas contábeis (`DBGG`/DVR) e quais falham estruturalmente no Brasil?

---

## Fluxo de 3 Agentes e Status de Auditoria

| Etapa | Agente | Arquivo Principal | Status |
| :---: | :--- | :--- | :---: |
| **1** | Agente 1 (`curador-economia`) | [01_curadoria_desalavancagem_e_divida.md](./01_curadoria_desalavancagem_e_divida.md) | Concluído |
| **2** | Agente 2 (`modelador-economia`) | [02_analise_alternativas_divida_pib.md](./02_analise_alternativas_divida_pib.md) | Concluído + Ajustes pós-auditoria aplicados |
| **3** | Visualização Editorial (`260 DPI`) | [figuras/](./figuras/) (`4` gráficos `PNG` + `SVG`) | Concluído e inspecionado visualmente |
| **4** | Agente 3 (`revisor-critico-economia`) | [03_parecer_critico.md](./03_parecer_critico.md) | **APROVADO COM RESSALVAS** (4 CSVs `SHA-256` 100% idênticos; ajustes textuais incorporados) |
| **5 (v2)** | Agente 2 (`modelador-economia`) | [04_estudo11_v2_realidade_material_sem_vies.md](./04_estudo11_v2_realidade_material_sem_vies.md) | **Revisão Anti-Viés Concluída** (`114` regressões reais + `300.000` MC sem "Selic mágica" + novas alavancas `A8`/`A9` + `fig5`/`fig6`) |

---

## Principais Conclusões Auditadas

1. **Evidência Histórica (24 países, 18 episódios de queda `≥ 10 p.p.`, 1995–2025):**
   - Na mediana dos 17 episódios sem o outlier pós-2015 da Irlanda, a dívida caiu **`-19,7 p.p.` em 9 anos** combinando **Crescimento Real (`-19,8 p.p.`) + Superávit Primário (`-17,7 p.p.`)**, sob juro real implícito mediano de apenas **`+0,55%` a.a.**
   - O **Brasil (2002–2013, `-16,5 p.p.`)** foi uma anomalia global: carregou o **maior juro real implícito da amostra (`+5,25%` a.a.)**, sofrendo arrasto de `+35,7 p.p.` e exigindo um superávit primário acumulado de `-48,1 p.p.` apenas para vencer juros e SFA (`+20,4 p.p.`).
2. **Anatomia do Balanço Brasileiro (`2026*`) — Solvência Real vs. Ilusão Contábil:**
   - **Sensibilidade à Selic (`+1 p.p.`):** no Brasil (`51,5%` LFT + `9,78%` PIB em passivo remunerado BCB = `57,2%` indexado à Selic; prazo médio `4,0a`), o impacto na conta de juros é **`+0,539%` PIB/ano** (`+0,509%` no fluxo do Ano 1) — **`3,76x` maior que a OCDE** (`+0,143%`) e **`3,22x` maior que o México** (`+0,167%`).
   - **Por que Inflação Surpresa / Repressão Financeira (`A6`) falha no Brasil:** como **`77,9%` da DBGG** é indexada à Selic ou ao IPCA (`LFT + BCB + NTN-B`), um choque de `+3 p.p.` de inflação com reação realista do BC (`Taylor 1,15`) **faz a DBGG SUBIR (`+0,033 p.p.`) no Ano 1** — enquanto na OCDE (`84%` prefixado longo) derruba `-1,525 p.p.` no Ano 1 e `-5,04 p.p.` em 3 anos.
   - **DVR (Lei nº 14.185/2021):** migrar `6,0%` a `9,78%` PIB de compromissadas para DVR reduz estatisticamente a `DBGG` (`77,7%` a `73,9%`), mas tem efeito **`0,00 p.p.` na `DLSP` (`69,34%`)** e **`R$ 0` na conta de juros (`8,99%` PIB)**.
   - **Reservas Internacionais (`US$ 358,2 bi`, `16,86%` PIB, `121%` ARA FMI):** *carry cost* estrutural líquido de **`1,13%–1,22%` PIB/ano** (`1,56%` bruto). O excedente prudencial estrito acima de `100%` ARA (`~US$ 57–62 bi` = `2,7%–2,9%` PIB) economiza **`~0,20%–0,25%` PIB/ano** em juros, mas furar `<100%` ARA gerando `+1 p.p.` de prêmio custa `+0,539%` PIB/ano (`>2,1x` a economia).
3. **Simulação sob Fed Alto (`US10Y = 4,75%`, `10.000` sorteios MC × 3 lentes `SFC`/`NK`/`EMP`):**
   - **Nenhuma alavanca isolada (`A1` a `A7`) estabiliza a dívida (`P(DLSP ≤ 70%) = 0,0%` em todas).**
   - **`A6` (Repressão Financeira)** é catástrofe unânime nas 3 escolas (`DLSP 224,1%`, `IPCA 9,0%`, `PIB -12,9%`, `Renda 40% -32,4%`).
   - **Pacotes unilaterais (`P1` Ortodoxo `DLSP 83,4%`; `P2` Heterodoxo `DLSP 88,9%`) não bastam** sob Fed alto.
   - **`P3` (Pacto Estrutural Completo: `A1+A2+A3+A4+A5 prud.+A7`, sem `A6`)** converge nas 3 escolas (`EMP`: `DBGG 67,7%`, `DLSP 62,1%`, `Juro Real Efetivo 3,82%`, `PIB +18,4%`, `Renda 40% +21,3%`, **`P(DLSP ≤ 70%) = 86,6%`**; `SFC = 83,5%`; `NK = 91,2%`).
   - **Testes de estresse da Auditoria (Agente 3):** sem comprimir o *Resíduo Brasil* (`A7`), a chance de sucesso de `P3` despenca de `86,6%` para **`7,1%`**; e com metade de `A3` + metade de `A7`, cai para **`4,3%`**.
4. **Parecer de Hardware (CPU vs. GPU/Google Colab):**
   - Pipeline completo (`330.000` trajetórias MC + `3.296` combinações Pareto × 3 lentes) executado em **`1,09 segundo`** na CPU local (`float64`, determinístico, offline). **ZERO necessidade de GPU ou Google Colab.**

---

## Estrutura de Arquivos e Reprodutibilidade

- **Scripts:**
  - [rodar_estudo11_alternativas_divida.py](./scripts/rodar_estudo11_alternativas_divida.py) (`SEED = 202511`, `100%` offline)
  - [gerar_figuras_estudo11.py](./scripts/gerar_figuras_estudo11.py)
- **Dados Auditados (`resultados/` — 4 CSVs `SHA-256` verificados bit-a-bit):**
  - [bloco1_episodios_desalavancagem_internacional.csv](./resultados/bloco1_episodios_desalavancagem_internacional.csv)
  - [bloco2_auditoria_balanco_brasil_2026.csv](./resultados/bloco2_auditoria_balanco_brasil_2026.csv)
  - [bloco3_simulacao_7alternativas_fed_alto.csv](./resultados/bloco3_simulacao_7alternativas_fed_alto.csv)
  - [bloco4_fronteira_pareto_fed_alto.csv](./resultados/bloco4_fronteira_pareto_fed_alto.csv)
  - [resultados_estudo11.json](./resultados/resultados_estudo11.json)
- **Figuras de Alta Resolução (`figuras/`, `260 DPI` PNG + SVG):**
  - [fig1_decomposicao_historica_desalavancagens.png](./figuras/fig1_decomposicao_historica_desalavancagens.png)
  - [fig2_balanco_brasil_lft_dvr_reservas_renuncias.png](./figuras/fig2_balanco_brasil_lft_dvr_reservas_renuncias.png)
  - [fig3_7_alternativas_sob_fed_alto_2036.png](./figuras/fig3_7_alternativas_sob_fed_alto_2036.png)
  - [fig4_fronteira_pareto_fed_alto.png](./figuras/fig4_fronteira_pareto_fed_alto.png)
  - [fig5_econometria_risco_fiscal_real.png](./figuras/fig5_econometria_risco_fiscal_real.png) *(v2: onde o risco fiscal aparece vs. não aparece nos dados reais)*
  - [fig6_auditoria_v1_vs_v2_sem_vies.png](./figuras/fig6_auditoria_v1_vs_v2_sem_vies.png) *(v2: auditoria `v1 vs. v2` de `A3` e placar dos pacotes com `A8`+`A9`)*
- **Scripts & Dados v2 (`SEED = 202512`, `1,03 s` CPU):**
  - [rodar_estudo11_v2_realidade_material.py](./scripts/rodar_estudo11_v2_realidade_material.py) | [gerar_figuras_estudo11_v2.py](./scripts/gerar_figuras_estudo11_v2.py)
  - [v2_blocoE1_econometria_risco_fiscal_real.csv](./resultados/v2_blocoE1_econometria_risco_fiscal_real.csv) | [v2_blocoE2_rotas_materiais_historicas.csv](./resultados/v2_blocoE2_rotas_materiais_historicas.csv) | [v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv](./resultados/v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv) | [resultados_estudo11_v2.json](./resultados/resultados_estudo11_v2.json)

### Como Reproduzir
```powershell
& "C:\Users\reina\AppData\Local\Python\bin\python.exe" "estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/scripts/rodar_estudo11_alternativas_divida.py"
& "C:\Users\reina\AppData\Local\Python\bin\python.exe" "estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/scripts/gerar_figuras_estudo11.py"
```
