# Estudo 12 — Revisão Sem Viés dos 11 Estudos, Correlações Empíricas e Matriz de Responsabilidades & Ações

**Objetivo:** Revisitar todos os **11 estudos econômicos (`01` a `11`)** sob a lente da **realidade material sem viés**, calcular diretamente das bases oficiais a **matriz empírica de correlações** (`1996–2025`) e os **12 elos quantitativos** que conectam os estudos, e mapear constitucionalmente **quem é responsável** pelas políticas monetárias e fiscais (passadas `1989–2026*` e futuras `A1`–`A9`) para alimentar o novo subtópico **"Responsabilidades & Ações"** no Portal MBC.

---

## Fluxo de 3 Agentes e Arquivos do Estudo 12

| Etapa | Agente | Arquivo Principal | Conteúdo |
| :---: | :--- | :--- | :--- |
| **1** | Agente 1 (`curador-economia`) | [01_revisao_11_estudos_e_matriz_institucional.md](./01_revisao_11_estudos_e_matriz_institucional.md) | Revisão anti-viés dos 11 estudos (incluindo 4 grandes autocorreções) + Mapa Constitucional dos 6 Atores + Matriz `A1–A9 × Atores` |
| **2** | Agente 2 (`modelador-economia`) | [02_correlacoes_e_evidencia_transversal.md](./02_correlacoes_e_evidencia_transversal.md) | Matriz empírica `10×10` (`Nível`, `Δ`, `Parcial`, `ADF`), 12 elos auditados (`E01`–`E12`) e 8 marcos institucionais (`1989–2026*`) |
| **3** | Agente 3 (`revisor-critico-economia`) | [03_parecer_critico.md](./03_parecer_critico.md) | **APROVADO COM RESSALVAS** — 3 CSVs `SHA-256` 100% idênticos (`MATCH=True`), JSON exato nos dados; refinamentos incorporados no portal |
| **4** | Portal MBC (`designer-ui-ux`) | [saidas/simulador_web/index.html](../../saidas/simulador_web/index.html) → `/economia/responsabilidades-acoes/` | Novo subtópico interativo **Responsabilidades & Ações** com 6 Atores, Rede SVG dos 12 Elos, Heatmap `10×10`, Matriz Ações×Atores e Revisão dos 11 Estudos |

---

## Principais Achados Empíricos e Institucionais

1. **Autocorreção Metodológica Provada nos 11 Estudos:**
   - `01 → 02`: inclusão de controles externos (`EMBI+`, `IC-Br`, `TTR`, `FEDFUNDS`) corrigiu viés de variável omitida no câmbio industrial.
   - `06 → 09`: desmonte da "cilada neoclássica" de Poupança→Investimento (Granger `p = 0,869` no IBGE) + incorporação de Balanços Setoriais de Godley, Moeda Endógena (`Passivo BCB 13,02%` PIB) e Investimento Público FGV (`1947–2025`), preservando a restrição externa (`β_FBKF → ΔTC = -0,85***`).
   - `08 → 10`: ancoragem empírica `[P10–P90]` (`5.000` MC + Shapley exato) expondo excessos simétricos das escolas `NK` e `SFC`.
   - `11 v1 → v2`: eliminação de `47,7%` de viés "Selic mágica" em `A3`, prova econométrica de efeito **ZERO** do primário na taxa curta (`p = 0,965`) vs. efeito real na curva de 10 anos (`+0,23 p.p.***`) e câmbio emergente (`-2,00%***`), e inclusão das alavancas materiais `A8` e `A9`.
2. **Matriz Empírica `10×10` (`1996–2025`, `SEED = 202513`, `2,81 s` CPU):**
   - `12` de `14` séries macro são não estacionárias em nível (`11 I(1)` + `1` persistente, teste ADF), provando por que correlações em nível enganam — ex.: `juro_real × primario` tem `r = +0,448**` espúrio em nível, mas cai para **`r_Δ = -0,065` (`p = 0,770`)** e **`r_parcial = +0,027` (`p = 0,904`)**.
   - **6 elos robustos (`Nível + Δ`)**: `inv_publico × fbkf` (`r_Δ = +0,538***`; removendo a parte contábil, descarta *crowding-out* 1:1 sem provar *crowding-in* contemporâneo), `dbgg × fbkf` (`r_Δ = -0,474**`), `dbgg × primario` (`r_Δ = -0,758***`), `primario × pib_real` (`r_Δ = +0,619***`), `fbkf × transacoes_correntes` (`r_Δ = -0,506***`) e `inv_publico / fbkf × ptf` (`r_Δ = +0,54***`). Em `industria (% VA) × sm_real`, o teste no volume físico real da indústria zera (`r = +0,066, p = 0,73` — efeito de preços relativos).
3. **Nenhuma Solução Estrutural Viável Depende de Um Único Ator:**
   - Na matriz constitucional `A1–A9 × 6 Atores` (*Banco Central, Executivo/Tesouro, Congresso, CMN, Judiciário/TCU e Externo/Mercado*), **todas** as ações reais exigem coordenação entre `3` e `6` instituições (`A7` — Quebra do Resíduo Brasil — exige todos os `6` atores).

---

## Reprodutibilidade

- Script: [rodar_estudo12_correlacoes_estudos.py](./scripts/rodar_estudo12_correlacoes_estudos.py) (`SEED = 202513`, `100%` offline)
- Dados (`resultados/`): [bloco1_matriz_correlacoes_empiricas_brasil.csv](./resultados/bloco1_matriz_correlacoes_empiricas_brasil.csv), [bloco2_elos_causais_entre_11_estudos.csv](./resultados/bloco2_elos_causais_entre_11_estudos.csv), [bloco3_marcos_institucionais_1989_2026.csv](./resultados/bloco3_marcos_institucionais_1989_2026.csv), [resultados_estudo12.json](./resultados/resultados_estudo12.json)
