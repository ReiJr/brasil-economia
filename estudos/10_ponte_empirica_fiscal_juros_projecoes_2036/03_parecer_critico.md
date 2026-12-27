# Parecer Crítico e Auditoria Anti-Viés — Estudo 10 (`Ponte Empírica: Fiscal vs. Juros × Projeções 2027–2036`)

**Auditor:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor (`revisor-critico-economia`)  
**Data da Auditoria:** 27/12/2026  
**Objetos Auditados:**
- [`02_analise_ponte_empirica_2036.md`](02_analise_ponte_empirica_2036.md)
- [`scripts/rodar_estudo10_ancora_empirica.py`](scripts/rodar_estudo10_ancora_empirica.py)
- [`resultados/resultados_estudo10.json`](resultados/resultados_estudo10.json) e os 4 CSVs em `resultados/`
- Validação cruzada 1:1 com [`saidas/simulador_web/validar_simulador.js`](../../saidas/simulador_web/validar_simulador.js) (`app.js` v6.2)

---

## Veredito Formal

> **VEREDITO: APROVADO COM RESSALVAS OBRIGATÓRIAS**

O **Estudo 10** cumpre com mérito técnico elevado o objetivo de construir uma ponte auditável entre a evidência histórica brasileira/internacional (`Estudos 05, 07 e 09`) e o motor dual de projeções (`SFC` vs. `NK`, `2027–2036`). A reprodutibilidade computacional (`SEED = 202510`), o determinismo bit-a-bit (hashes SHA-256 validados), a paridade exata `1:1` com o simulador web (`app.js` v6.2) e a decomposição contábil de Shapley (`erro máximo = 7,11 × 10⁻¹⁵`) atendem ao mais alto padrão do projeto.

Entretanto, a passagem para publicação final em `saidas/` e a integração à interface web ficam **condicionadas ao cumprimento obrigatório das ressalvas registradas nas Seções 1, 2 e 5 abaixo**, em especial:
1. **Correção de 4 pequenas inconsistências numéricas/editoriais** no texto de `02_analise_ponte_empirica_2036.md` frente aos outputs reais do script;
2. **Enquadramento anti-viés obrigatório no site**: jamais apresentar a `Âncora Empírica (EMP)` como "verdade absoluta", nem rotular o Score `0–100` como "nota de verdade" ou "placar geral de escolas" — usar obrigatoriamente o rótulo **"Aderência ao Padrão Histórico Brasileiro (1999–2026)"**;
3. **Transparência sobre escolhas de calibração e circularidade parcial** (especialmente o truncamento do piso `r_star_floor >= 3,10%` no Monte Carlo, a convexidade *ad hoc* acima de `110%` de DBGG e o viés de Jensen entre `EMP` determinístico e mediana MC).

---

## 1. Auditoria do Checklist Obrigatório (`PROTOCOLO_METODOLOGICO.md` §5)

| # | Critério do Protocolo | Status | Evidência Verificada e Pendências |
| :---: | :--- | :---: | :--- |
| **1** | **Fontes verificadas & Consistência Numérica** | **Parcial (Ressalva)** | Séries oficiais auditadas nos 5 CSVs de `dados/processed/` e paridade `1:1` confirmada contra `node validar_simulador.js` (`0` falhas). **Pendência:** 4 divergências pontuais entre o texto de `02_analise_ponte_empirica_2036.md` e `resultados_estudo10.json` / `bloco1.csv` (detalhadas na Seção 1.1). |
| **2** | **Simetria Anti-Viés (Ortodoxia vs. Heterodoxia)** | **Parcial (Ressalva Crítica)** | O estudo expõe erros de ambas as escolas (`L1` no `NK`; `P5` no `SFC`). **Pendência:** falta aprofundar o contraste *steelman* contra o próprio `EMP` (Crítica de Lucas ortodoxa + endogeneidade da Selic/qualidade do investimento heterodoxa) e explicar de forma transparente por que a média de score dá `SFC 75,4` vs. `NK 67,3` (Seção 2). |
| **3** | **Premissas explícitas** | **Aprovado com Ressalva** | Tabela 2.1 declara os 4 blocos de parâmetros de forma clara. **Ressalva:** declarar explicitamente que `convex_d110 = 0,036` e o piso `r_star_floor >= 3,45%` (`3,10%` MC) são escolhas de calibração estrutural, não coeficientes estimados diretamente no Módulo 1. |
| **4** | **Reprodutibilidade** | **Aprovado (100%)** | Script re-executado no sandbox (`EXIT_CODE = 0`, `1.285,8 ms` totais; `566,0 ms` MC 5.000). **Hashes SHA-256 idênticos bit-a-bit nos 4 CSVs** antes e depois da re-execução; erro Shapley = `7,11e-15`. |
| **5** | **Limitações declaradas** | **Parcial (Ressalva)** | Declara que `EMP` não é verdade revelada e que a amostra 10Y emergente tem apenas 4 países. **Pendência:** incluir explicitamente a Crítica de Lucas, a extrapolação fora do suporte histórico (`DBGG > 110%`), a circularidade parcial de `P(r < 3,0%) = 0,0%` e o viés de Jensen no Monte Carlo. |
| **6** | **Trade-offs mapeados** | **Aprovado com Ressalva** | Mapeia corretamente o dilema central ("nenhuma agenda unilateral estabiliza dívida com alto crescimento"). **Ressalva:** explicitar custos políticos/institucionais dos cenários convergentes (`P6` e `L3`) e destacar que mesmo em `P6` há `37%` de chance de `DBGG >= 100%` em 2036 (`70%` em `L3`). |

### 1.1 Verificação de Reprodutibilidade e Divergências Numéricas Encontradas

#### A) Reprodutibilidade e Paridade 1:1 (Aprovado com 100% de Exatidão)
- **Execução no sandbox:** `C:\Users\reina\AppData\Local\Python\bin\python.exe estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/scripts/rodar_estudo10_ancora_empirica.py` → `EXIT_CODE = 0`, tempo total `1.285,8 ms` (`566,0 ms` para 5.000 sorteios × 9 presets × 10 anos). O parecer de hardware (CPU local sobra; zero necessidade de GPU/Colab) é 100% verídico.
- **Determinismo SHA-256 (`SEED = 202510`):**
  - `bloco1_parametros_empiricos_estudo05_09.csv`: `903FD7BABE7A1365...` (`MATCH = True`)
  - `bloco2_comparacao_9presets_sfc_nk_empirico.csv`: `8813D732051EBF0E...` (`MATCH = True`)
  - `bloco3_trajetorias_2026_2036_empirico.csv`: `675C1912D26527C2...` (`MATCH = True`)
  - `bloco4_decomposicao_divergencia_escolas.csv`: `1C792BB1BA601060...` (`MATCH = True`)
- **Paridade 1:1 com `app.js` (v6.2):** `node saidas/simulador_web/validar_simulador.js` rodou com `0` falhas e todos os 9 presets (`P1` a `L3`) para `SFC` e `NK` coincidem exatamente com `bloco2_comparacao_9presets_sfc_nk_empirico.csv`.
- **Decomposição Shapley Exata:** erro contábil máximo entre soma dos 4 blocos e `gap_total` = **`7,11 × 10⁻¹⁵`** (zero exato em `float64`).

#### B) Divergências Numéricas e Pequenas Imprecisões Detectadas (Correção Obrigatória)
1. **Tabela 1.1 de `02_analise_ponte_empirica_2036.md` vs. `resultados_estudo10.json`:**
   - Linha `Ex-Post Anual (1999–2013 Era de Superávit)`: o texto reporta `DP = 3,96` e `% Obs. < 2,5% = 6,7%`; o JSON gerado pelo script reporta **`DP = 4,04`** e **`% Obs. < 2,5% = 13,3%`** (`2` de `15` anos).
   - Linha `Ex-Post Anual (2014–2026* Era de Déficit)`: o texto reporta `DP = 4,23`; o JSON gerado pelo script reporta **`DP = 4,34`**.
2. **Tabela 1.2 de `02_analise_ponte_empirica_2036.md` vs. `bloco1_parametros_empiricos_estudo05_09.csv`:**
   - Na linha `β_prim → r_exante (h=4 / h=8)`, o texto funde os ICs 90% em `[-0,88 ; +0,84]` (misturando o limite inferior de `h=8` com o superior de `h=4`) e informa a amostra `03Q3–24Q4` para ambos, quando em `bloco1.csv` o horizonte `h=4` tem IC `[-0,44 ; +0,84]` (`03Q3–24Q4`, `T = 86`) e `h=8` tem IC `[-0,88 ; +0,67]` (`03Q3–23Q4`, `T = 82`).
   - Na linha `Resíduo Brasil`, o IC `[+2,35 ; +4,99]` também é a união dos dois benchmarks (`8emg`: `[+2,35 ; +4,23]`; `15p`: `[+3,11 ; +4,99]`). Convém separar explicitamente.
3. **Mistura não explicada entre `EMP` Determinístico e `EMP` Mediana Monte Carlo no Sumário Executivo (`L1`):**
   - No Sumário Executivo, o texto cita `mediana EMP = 4,88%` (MC) e logo em seguida cita a decomposição Shapley (`-2,62 p.p.` no Bloco A), que decompõe o gap **determinístico** (`NK 2,34% − EMP_det 4,63% = -2,29 p.p.`), não o gap contra a mediana MC (`2,34% − 4,88% = -2,54 p.p.`).
   - **Causa estatística relevante (Viés de Jensen):** em `L1` (`4,63%` det vs. `4,88%` MC) e `P6` (`4,20%` det vs. `4,49%` MC), a mediana Monte Carlo fica sistematicamente `+0,25` a `+0,29 p.p.` **acima** do `EMP` determinístico porque o truncamento assimétrico no piso `r_star_floor` corta os choques negativos de juros mas deixa os choques positivos passarem integralmente ($\mathbb{E}[\max(X, c)] > \max(\mathbb{E}[X], c)$). Isso precisa ser explicado em nota técnica.
4. **Detalhes menores de rigor estatístico no script (`bloco1.csv`):**
   - Nas linhas `residuo_brasil_15p_bcb` e `residuo_brasil_8emg_imf` (linhas 603 e 618 do script), `p_valor = 0.0001` está *hardcoded* em vez de computado via estatística $t$ (`t = 4,05 / 0,57 = 7,11`, $p < 0,0001$ realmente, mas o cálculo deveria ser explícito). Nas linhas de percentil `P10`, `p_valor = 0.0` deveria ser `NA` (não há teste de hipótese aplicável).
   - Em `beta_juro_pib_hac_brasil` (linhas 682–683), o erro-padrão da soma `beta[2] + beta[3]` foi calculado via `hypot(se2, se3)` (omitindo `2·Cov(β2, β3)`) e o p-valor via `min(p2, p3)` em vez de teste Wald/F da combinação linear. Como o coeficiente é estatisticamente nulo (`-0,05`, `p = 0,89`) e não altera a calibração, trata-se de ajuste secundário de higiene econométrica.

---

## 2. Auditoria Anti-Viés ("Advogado do Diabo") — Critério 2 (CRÍTICO)

> **Princípio Central:** A `Âncora Empírica (EMP)` **NÃO é a "verdade absoluta"** nem uma terceira escola superior. Ela é uma **projeção condicional à continuidade aproximada das elasticidades e do regime macrofinanceiro brasileiro observado entre 1999 e 2026**. Tanto um economista ortodoxo rigoroso quanto um heterodoxo rigoroso têm objeções sérias e legítimas contra ela.

### 2.1 O Melhor Advogado do Diabo Ortodoxo (Crítica Mainstream / Novo-Keynesiana ao `EMP`)

Se um economista ortodoxo de referência (ex.: tradição de Lucas, Sargent, Blanchard, Bacha, Arida, Pessôa) auditasse o Estudo 10, sua crítica mais forte teria quatro pilares:

1. **Crítica de Lucas (1976) e Invariância de Parâmetros sob Quebra de Regime:**
   - Estimar médias e pisos de juros sobre `1999–2026` (um período marcado por saída recente da hiperinflação, indexação pesada em LFTs, expansão de crédito direcionado, quebra fiscal pós-2014 e apenas uma grande reforma estrutural de gastos obrigatórios) captura o comportamento da economia **sob credibilidade fiscal incompleta**, não o comportamento sob uma **quebra estrutural de regime**.
   - Em economias emergentes que de fato aprovaram âncoras fiscais duradouras somadas a reformas microeconômicas e abertura (ex.: **Chile nos anos 1990–2000**, **Polônia na convergência europeia**, **México pós-1995**), o prêmio soberano e o juro real neutro caíram permanentemente **abaixo** do que a distribuição histórica pré-reforma sugeria. Impor um piso quase intransponível baseado no passado brasileiro de `2002–2013` transforma uma patologia institucional histórica em uma "lei eterna" do modelo.
2. **Viés de Endogeneidade nas Projeções Locais (`β_prim → r_exante`):**
   - No Brasil, grandes aumentos do resultado primário (1999, 2003, 2015–16) frequentemente ocorreram **em resposta emergencial a crises cambiais/fiscais** — justamente quando o prêmio de risco e o juro real já estavam disparando. Sem uma estratégia narrativa de choques fiscais exógenos (estilo Romer & Romer / Devries et al.), o coeficiente reduzido de Projeção Local sofre viés para cima/atenuação. Logo, um `p > 0,60` em `LP Brasil` **não prova** que reformas fiscais críveis deixem de derrubar `r*`; prova apenas que superávits reativos em crises não baixam o juro de curto prazo sozinhos.
3. **Circularidade Parcial no Resultado "`P(r < 3,0%) = 0,0%`":**
   - O Sumário Executivo destaca com ênfase que, nos 5.000 sorteios Monte Carlo do `EMP`, a probabilidade de o juro real cair abaixo de `3,0%` em `L1` ou `P6` é **`0,0%`**.
   - Contudo, auditando o código (`rodar_estudo10_ancora_empirica.py`, linha 1397), verifica-se que `r_star_floor` tem **truncamento duro explícito em `3,10%`** (`np.maximum(3.10, ...)`), somado a uma inflação que converge para `3,1%–3,3%` (acima da meta `3,0%`, adicionando `phi_pi * (pi - 3,0) > 0`). Portanto, `P(r < 3,0%) = 0,0%` **não é uma descoberta livre da simulação — é, em grande parte, uma consequência mecânica do piso codificado no `EMP`!**
4. **Assimetria na Punição de Reformas de Oferta + Credibilidade (`L1`):**
   - No cenário `L1`, o país aprova 100% da reforma fiscal da EC 143, eleva a PTF em `+0,70 p.p./ano` e reduz o spread bancário em `-4,5 p.p.`. Ainda assim, o `EMP` mantém o juro real em `4,88%`, a DBGG subindo de `83,7%` para `102,5%` e o gatilho da EC 143 travado até 2036 (`asfixia_EMP = 1`). Um ortodoxo objetaria que a própria redução consistente do risco de insolvência e a queda da volatilidade macro destruiriam parte maior do Resíduo Brasil do que o desconto mecânico `0,18·|spread| + 0,42·PTF`.

### 2.2 O Melhor Advogado do Diabo Heterodoxo (Crítica Pós-Keynesiana / Desenvolvimentista / MMT ao `EMP`)

Se um economista heterodoxo rigoroso (ex.: tradição de Godley, Lavoie, Serrano, Oreiro, Marconi, Bresser-Pereira, Wray) auditasse o Estudo 10, sua crítica mais forte seria igualmente contundente:

1. **A Selic é uma Variável de Política Monetária, Não uma Lei da Física:**
   - No cenário `P5 (Impulso Desenvolvimentista)`, o `EMP` projeta `Juro Real = 9,25% [7,43%–11,30%]` e `DBGG = 155,2% [141,0%–172,8%]`. Um pós-keynesiano / MMT apontaria que o Brasil emite dívida soberana em **sua própria moeda fiduciária (Real)**, detém reservas internacionais elevadas (`> US$ 350 bi`) e tem dívida pública majoritariamente doméstica.
   - Assim, o salto da DBGG de `127,1%` (`SFC`) para `155,2%` (`EMP`) em `P5` não decorre de "falta de poupança" ou "calote inevitável", mas da decisão política embutida na função de reação do BCB (`phi_pi = 1,15` + `eff_phi_d = 0,062` + `convex_d110 = 0,036`), que retroalimenta a conta de juros (o próprio **Efeito Bumerangue** de `+0,60***` confirmado no Módulo 1!). Em outras palavras, o `EMP` naturaliza uma convenção conservadora do Banco Central como restrição exógena.
2. **Fragilidade Econométrica do Prêmio Emergente e Calibração *Ad Hoc* da Convexidade (`> 110%`):**
   - O principal coeficiente que pune `P5` no `EMP` (`beta_dbgg_r10y_emergentes = +0,0764`) foi estimado com **apenas 4 países emergentes** (`MEX, CHL, POL, ZAF`, `N = 94`) e apresenta **`p = 0,0845`** (não significativo a 5%!). Na taxa de política dos 9 emergentes (`TWFE Pol Emerg`), o coeficiente cai para `+0,0405` com **`p = 0,4404`** (estatisticamente zero), e na Projeção Local do próprio Brasil (`dbgg → r_exante`), o **`p = 0,711`**.
   - Mais ainda: o termo de **convexidade `convex_d110 = 0,036`** acima de `110%` de DBGG (que adiciona **`+1,6 p.p.`** extras ao juro quando a dívida chega a `155%`, criando bola de neve!) **não foi estimado em nenhuma regressão do Módulo 1** — é uma hipótese calibrada fora do suporte empírico brasileiro (o Brasil jamais teve `DBGG > 110%` em `1999–2026`).
3. **Efeito Oferta do Investimento Público Direcionado e Natureza Histórica da Restrição Externa:**
   - O `EMP` aplica um freio automático de pleno emprego (`full_emp_pi = 0,14`) e de restrição externa (`ext_drag_coef = 0,24`, ancorado em `β_FBKF → TC = -0,85***`) a qualquer expansão de obras (`GND 4 = 1,65%` PIB).
   - Um desenvolvimentista argumentaria que a elasticidade histórica `FBKF → TC` reflete um período de **câmbio sobrevalorizado e ausência de política industrial/conteúdo local** (`2003–2014`). Investimentos públicos focados em **gargalos estruturais** (logística ferroviária/portuária, transmissão de energia limpa, armazenamento, infraestrutura digital) ampliam a capacidade produtiva e **reduzem custos unitários (efeito desinflacionário de oferta)**, além de expandir exportações de maior valor agregado quando combinados com câmbio competitivo (`+10%` em `P5`).
4. **Subestimação do Papel Institucional/Financeiro do Resíduo Brasil:**
   - Se o próprio Estudo 05 demonstra que o Brasil paga `+3,3` a `+4,1 p.p.` de juro real acima de pares com os mesmos fundamentos fiscais, um heterodoxo questionaria por que o `EMP` aceita que esse excesso só possa ser reduzido pela via de reformas de mercado (`spread` e `PTF`) em vez de instrumentos diretos de coordenação financeira (desindexação das LFTs, regulação de spreads oligopolizados, crédito de desenvolvimento de longo prazo e convenção de meta de inflação mais flexível).

---

### 2.3 Auditoria Matemática da Diferença no Score Médio (`SFC 75,4` vs. `NK 67,3`) — Por Que NÃO Pode Ser Usado Como "Placar de Verdade"

A diferença de **`+8,1 pontos`** na média do Score nos 9 presets (`SFC 75,4` vs. `NK 67,3`) **não significa que a escola heterodoxa (`SFC`) seja "mais verdadeira" que a ortodoxa (`NK`)**. A auditoria algébrica de `compute_adherence_score` e `bloco2_comparacao_9presets_sfc_nk_empirico.csv` revela **4 mecanismos estruturais exatos** que produzem essa diferença:

1. **Concentração em apenas 3 cenários de ajuste (`P6`, `L1`, `L3`):**
   - Dos `+72,9` pontos somados de vantagem do `SFC` nos 9 presets (`+8,1 × 9`), **`+49,0` pontos (`67,2%`) vêm exclusivamente de 3 cenários**: `P6 (+18,4)`, `L1 (+17,6)` e `L3 (+13,0)`.
   - Nos demais cenários, o padrão é de **virtual empate ou falha mútua**: em **`P5 (Desenvolvimentista)` ambos recebem notas igualmente ruins (`SFC 56,4` vs. `NK 53,4`)**; em `L2` empatam (`77,5` vs. `77,2`); em `P3` (`74,1` vs. `72,3`) e `P4` (`77,8` vs. `74,0`) ficam muito próximos.
2. **Herança do Piso do Resíduo Brasil (`Estudo 05`) + Viés de Jensen:**
   - Em `L1` e `P6`, o `NK` joga o juro real abaixo de `3,0%` (`2,34%` e `2,86%`). Como o `EMP` herda do Estudo 05 o piso do Resíduo Brasil (`r_star_floor`) — e o truncamento no Monte Carlo ainda empurra a mediana MC para cima (`4,88%` em `L1`; `4,49%` em `P6`) — o `NK` é penalizado simultaneamente em **3 frentes**: na distância `z` do juro (`peso 30%`), na `DBGG` menor induzida por esse juro (`peso 25%`) e na penalidade histórica `score_hist` (`26 × gap`).
3. **Assimetria de Pesos e Penalidades no Desenho do Score:**
   - As variáveis financeiras/fiscais (`r` `30%` + `DBGG` `25%` = **`55%`**) têm quase o dobro do peso das variáveis reais/distributivas (`ΔPIB` `20%` + `ΔRenda 40%` `10%` = **`30%`**).
   - Além disso, a penalidade histórica para o `NK` por furar o piso do juro (`26 × gap`, teto `55 pts`) é quase o dobro da penalidade histórica para o `SFC` por anular reformas de PTF/spread em `L1` (`14 × gap`, teto `30 pts`) — mesmo quando o erro do `SFC` no PIB (`-4,52 p.p.`) e na Renda 40% (`-5,18 p.p.`) em `L1` é enorme!
4. **Efeito de Composição do Portfólio de 9 Presets:**
   - Dos 9 presets existentes no simulador, **6 envolvem aperto fiscal moderado ou forte** (`P2, P4, P6, L1, L2, L3`), **2 são de inércia/asfixia** (`P1, P3`) e **apenas 1 (`P5`) é expansionista desenvolvimentista puro**. Caso o conjunto tivesse 3 presets expansionistas heterodoxos, o `SFC` sofreria repetidamente a penalidade do Bloco B (`~56/100`) e a média global empataria ou se inverteria.

> **CONCLUSÃO DE AUDITORIA SOBRE O SCORE:** O Score `0–100` é uma métrica diagnóstica **útil cenário a cenário** para mostrar *onde* cada escola se afasta do padrão histórico brasileiro (`1999–2026`), mas a **média agregada (`75,4` vs. `67,3`) é sensível à composição dos presets e aos pesos da função de perda** e **NÃO** pode ser exibida como "vitória de uma escola".

---

## 3. Auditoria de Limitações e Trade-offs (Critérios 5 e 6)

### 3.1 Limitações Adicionais que Devem Constar Explicitamente
Além das duas limitações já declaradas em `02_analise_ponte_empirica_2036.md` (EMP não é verdade revelada; amostra curta de 4 emergentes no 10Y), devem ser explicitadas:
1. **Crítica de Lucas / Invariância de Regime:** O `EMP` extrapola relações de `1999–2026` e não captura eventuais quebras institucionais inéditas (para melhor, como redução estrutural do Resíduo Brasil via reforma crível; ou para pior, como crise cambial/fiscal aguda).
2. **Extrapolação Fora do Suporte Empírico Histórico (`DBGG > 110%`):** O Brasil nunca operou com `DBGG` entre `110%` e `190%` do PIB no período `1999–2026`. Toda a dinâmica acima de `110%` (incluindo `convex_d110 = 0,036`) é projeção estrutural sob alta incerteza, não observação direta.
3. **Circularidade Parcial no Piso de Juros (`P(r < 3,0%) = 0,0%`):** Explicitar que a probabilidade nula de `r < 3,0%` no Monte Carlo decorre tanto da evidência do Estudo 05 quanto do piso mínimo `3,10%` imposto ao `r_star` no algoritmo.
4. **Viés de Jensen no Monte Carlo:** Explicitar que a mediana MC supera o determinístico `EMP` em `+0,25` a `+0,29 p.p.` nos cenários de juro baixo (`L1`, `P6`) devido ao piso assimétrico.

### 3.2 Trade-offs de Política Econômica (O Custo dos Cenários de Convergência)
O Estudo 10 demonstra com clareza que nenhuma agenda unilateral resolve o dilema brasileiro sob a Âncora Empírica. Contudo, os cenários mais bem avaliados (`P6 — Pacto Híbrido` e `L3 — Equipe Plural Lula IV`) **não são "almoço grátis"** e carregam trade-offs reais que precisam ficar visíveis ao leitor:
- **Custo Político-Congressual:** Exigem `95%–100%` de execução fiscal estrutural (corte de renúncias tributárias, supersalários e revisão de gastos obrigatórios), historicamente sujeita a forte resistência de grupos organizados.
- **Risco de Maturação Lenta do Spread e da PTF:** Reduzir o spread bancário em `-5,5` a `-6,0 p.p.` e elevar a PTF em `+0,65` a `+0,85 p.p./ano` demanda reformas microeconômicas complexas (garantias, concorrência bancária, reforma tributária plena, educação e abertura comercial) cujo retorno pode atrasar além de 4 anos.
- **Risco Residual de Dívida Elevada:** Mesmo em `P6` (o melhor cenário), a probabilidade de a DBGG ainda ficar **acima de `100%` PIB em 2036 é de `37,0%`** (`P90 = 106,4%`); em `L3`, o risco de `DBGG >= 100%` sobe para **`70,2%`** (`mediana = 103,3%`, `P90 = 112,6%`), mantendo o gatilho da EC 143 ativo até 2036 no `EMP` determinístico (`custeio = 0,35%`, risco de compressão administrativa).

---

## 4. Diretrizes Editoriais Obrigatórias para o Site (`saidas/simulador_web/`) e `saidas/`

Para integrar o **Estudo 10** ao simulador web (`Aba 2` e ponte com `Aba 3`) em estrita conformidade com o `PROTOCOLO_METODOLOGICO.md`, aplicam-se as seguintes **5 regras editoriais obrigatórias**:

1. **Rótulo Obrigatório da 3ª Lente:** Nomear sempre como **`Âncora Empírica (Dados BR 1999–2026)`** — nunca como *"Modelo Real"*, *"Modelo Correto"* ou *"Verdade"*.
2. **Rótulo Obrigatório do Score `0–100`:** Nomear sempre como **`Aderência ao Padrão Histórico Brasileiro (1999–2026)`** — nunca como *"Nota de Verdade"*, *"Score de Acerto"* ou *"Ranking de Escolas"*.
3. **Proibição de "Placar Geral" Fora de Contexto:** Não exibir a média agregada `SFC 75,4 vs. NK 67,3` como manchete de superioridade de escola. Exibir o score **por cenário selecionado**, acompanhado dos alertas simétricos e da Decomposição Shapley ("por que `NK` e `SFC` divergem aqui?").
4. **Selo Obrigatório de Condicionalidade:** Junto ao gráfico de bandas `[P10–P90]` e ao indicador `P(r < 3,0%)`, exibir micro-aviso claro: *"Faixa calibrada pelo histórico brasileiro 1999–2026 (com piso estrutural do Resíduo Brasil). Quebras inéditas de regime — reformas institucionais profundas ou mudanças na convenção monetária — podem levar a economia fora desta banda."*
5. **Correção Prévia do Relatório Técnico:** Antes de gerar qualquer resumo em `saidas/`, atualizar em `02_analise_ponte_empirica_2036.md` os 3 valores da Tabela 1.1 (`DP = 4,04`, `% < 2,5% = 13,3%` em `1999–2013`; `DP = 4,34` em `2014–2026*`), separar os ICs 90% individuais na Tabela 1.2 e explicitar a distinção `EMP_det` vs. `EMP_MC_med` no Sumário Executivo.
