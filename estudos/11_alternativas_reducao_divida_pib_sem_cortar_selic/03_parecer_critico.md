# Estudo 11 — Parecer Crítico Independente: Auditoria Anti-Viés, Reprodutibilidade e Teste de Estresse das 7 Alternativas de Desalavancagem

**Etapa:** 03 — Revisão Crítica ("Advogado do Diabo") e Auditoria Técnica Independente  
**Responsável:** Agente 3 (`revisor-critico-economia`)  
**Data:** Dezembro/2026  
**Escopo Auditado:**
1. [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md)
2. [`01_curadoria_desalavancagem_e_divida.md`](01_curadoria_desalavancagem_e_divida.md)
3. [`02_analise_alternativas_divida_pib.md`](02_analise_alternativas_divida_pib.md)
4. [`scripts/rodar_estudo11_alternativas_divida.py`](scripts/rodar_estudo11_alternativas_divida.py)
5. [`resultados/resultados_estudo11.json`](resultados/resultados_estudo11.json) e os 4 CSVs (`bloco1` a `bloco4`).

**Veredicto Formal:** **`APROVADO COM RESSALVAS`** *(alta solidez computacional, reprodutibilidade bit-a-bit verificada e excelente separação contábil DBGG vs. DLSP; requer correção pontual de erros de transcrição na Tabela 4.2 e na linha 227 de `02_analise_alternativas_divida_pib.md`, além de explicitação das ressalvas de premissa em `A1`, `A3`, `A5`, `A6` e `A7` antes da publicação final em `saidas/`).*

---

## 1. Auditoria de Reprodutibilidade Independente (SHA-256), Fechamento Contábil e Conferência de Transcrição

### 1.1 Reexecução Independente e Comparação SHA-256

O script [`rodar_estudo11_alternativas_divida.py`](scripts/rodar_estudo11_alternativas_divida.py) foi reexecutado de forma 100% independente via `C:\Users\reina\AppData\Local\Python\bin\python.exe` (Python `3.14.7`, offline, `SEED = 202511`), finalizando com **código de saída `0`** em **`1.069,94 ms`** (vs. `1.088,22 ms` na rodada original do Agente 2).

| Arquivo em `resultados/` | Tamanho (bytes) | SHA-256 Antes | SHA-256 Depois | Status Bit-a-Bit |
| :--- | :---: | :--- | :--- | :---: |
| `bloco1_episodios_desalavancagem_internacional.csv` | `4.549` | `EDA8D435B2F482976663B8AD21565B586F0358B974FCF16C141B40F7DAA58AE7` | `EDA8D435B2F482976663B8AD21565B586F0358B974FCF16C141B40F7DAA58AE7` | **IDÊNTICO (`MATCH`)** |
| `bloco2_auditoria_balanco_brasil_2026.csv` | `4.237` | `E1BFBA80DD1825D951769A94CCE0A89569C3645BCA091F3F2173D09BA576DBAC` | `E1BFBA80DD1825D951769A94CCE0A89569C3645BCA091F3F2173D09BA576DBAC` | **IDÊNTICO (`MATCH`)** |
| `bloco3_simulacao_7alternativas_fed_alto.csv` | `9.777` | `D585E689685666225080A9D5A81D556F13DDC0B99922490CB81B3ED634FEF1F2` | `D585E689685666225080A9D5A81D556F13DDC0B99922490CB81B3ED634FEF1F2` | **IDÊNTICO (`MATCH`)** |
| `bloco4_fronteira_pareto_fed_alto.csv` | `677.111` | `463682A5AAFF85792ABEB1D339C97FAC7BC590EEB08108315775BF783172E2B2` | `463682A5AAFF85792ABEB1D339C97FAC7BC590EEB08108315775BF783172E2B2` | **IDÊNTICO (`MATCH`)** |
| `resultados_estudo11.json` | `93.541` | `D41953B5A329D003D44433040A3A4B3F14DA038775E0FC2C4C09DC86F69F4215` | `F21CD55B62126777018A039F2EF6F77003E36FB93449F65A1BF906FC358DA885` | **EXATO NOS DADOS*** |

*\*Auditoria estrutural do JSON:* Removidos exclusivamente os campos voláteis de tempo de CPU (`tempo_ms`, `tempos_ms` e a string `parecer_cpu_vs_gpu_colab` que interpola os milissegundos), a comparação recursiva de todas as chaves e valores numéricos resultou em **`JSON_NON_VOLATILE_EXACT_MATCH = True`**.

### 1.2 Verificação de Fechamento Contábil (`< 1e-9`)

| Bloco | Identidade Auditada | Erro Máximo Verificado | Critério (`< 1e-9`) |
| :--- | :--- | :---: | :---: |
| **Bloco 1 (Anual)** | $\Delta d_t = (+i) + (-\pi) + (-g) + (-s) + \text{SFA}$ (`744` obs.) | `1,42 × 10⁻¹⁴` | **APROVADO** |
| **Bloco 1 (Episódios)** | Acumulado nos `18` episódios (máx. em `ARG`) | `2,84 × 10⁻¹⁴` | **APROVADO** |
| **Bloco 3 (MC `330.000` traj.)** | $\text{DLSP}_t \equiv \text{DBGG}_t + \text{DVR}_t - \text{Ativos}_t$ vs. equação decomposta | `1,71 × 10⁻¹³` | **APROVADO** |
| **Bloco 4 (`9.888` sim.)** | Identidade contábil nas `3.296` combinações × `3` lentes | `7,11 × 10⁻¹⁴` | **APROVADO** |

### 1.3 Auditoria de Transcrição (`02_analise_alternativas_divida_pib.md` vs. CSVs/JSON) — Erros Encontrados!

A conferência cruzada integral identificou **100% de fidelidade** nos Blocos 1, 2, 3 (Tabelas 1.2, 1.3, 2.1, 2.2, 2.3, 3.2, 3.3 e banda `P90–P10` de juros de `7,36` vs. `5,29 p.p.`) e na Tabela 4.1 (os 4 pontos Pareto `432, 864, 1287, 1296`), **bem como na linha principal da DME (`comb_id = 198`)**.  
**Contudo, a auditoria independente detectou 3 incorreções objetivas que devem ser corrigidas:**

1. **Erros de transcrição em 25 células dos Ranks 2 a 5 da Tabela 4.2 (`02_analise`, linhas 219–222):** provavelmente remanescentes de uma rodada preliminar antes do ajuste final do modelo. Abaixo constam os valores divergentes e os **valores exatos auditados em `bloco4_fronteira_pareto_fed_alto.csv`**:

| Rank / `comb_id` | Campo | Transcrito em `02_analise` | **Valor Exato no CSV (`bloco4`)** |
| :--- | :--- | :---: | :---: |
| **2 (`comb_id = 99`)** | `DBGG` (`SFC/EMP/NK`) | `77,8 / 74,3 / 69,8%` | **`78,3 / 74,3 / 69,1%`** (`78,34 / 74,29 / 69,11`) |
| **2 (`comb_id = 99`)** | `DLSP` (`SFC/EMP/NK`) | `67,2 / 63,4 / 59,1%` | **`67,2 / 63,4 / 58,4%`** (`67,22 / 63,38 / 58,44`) |
| **2 (`comb_id = 99`)** | `PIB` (`SFC/EMP/NK`) | `+7,0 / +10,1 / +16,3%` | **`+7,0 / +11,4 / +18,3%`** (`+7,01 / +11,40 / +18,28`) |
| **2 (`comb_id = 99`)** | `Renda 40%` (`SFC/EMP/NK`) | `+7,8 / +11,1 / +18,0%` | **`+7,8 / +12,6 / +20,2%`** (`+7,77 / +12,58 / +20,24`) |
| **3 (`comb_id = 630`)** | `DBGG` / `DLSP` (`NK`) | `72,1%` / `64,6%` | **`72,3%` (`72,28`) / `64,4%` (`64,38`)** |
| **3 (`comb_id = 630`)** | `PIB` / `Renda 40%` (`EMP`, `NK`) | `+14,2/+20,3%` / `+16,3/+23,1%` | **`+14,3/+20,6%` / `+16,4/+23,3%`** |
| **4 (`comb_id = 306`)** | `DBGG` (`SFC`, `NK`) / `DLSP` (`NK`) | `78,6%`, `74,1%` / `64,4%` | **`78,0%` (`77,95`), `74,9%` (`74,94`) / `65,1%` (`65,12`)** |
| **4 (`comb_id = 306`)** | `PIB` (`EMP`) / `Renda 40%` (`EMP`, `NK`) | `+16,8%` / `+19,6%`, `+25,6%` | **`+16,5%` (`16,46`) / `+19,1%` (`19,11`), `+25,4%` (`25,39`)** |
| **5 (`comb_id = 2945`)**| `DBGG` (`SFC`, `NK`) / `DLSP` (`NK`) | `78,4%`, `72,0%` / `62,6%` | **`79,1%` (`79,09`), `70,8%` (`70,80`) / `61,3%` (`61,28`)** |
| **5 (`comb_id = 2945`)**| `PIB` / `Renda 40%` (`EMP`, `NK`) | `+11,5/+17,5%` / `+12,8/+19,7%` | **`+12,3/+19,0%` / `+13,8/+21,3%`** |

2. **Imprecisão na probabilidade Monte Carlo citada para a DME (`02_analise`, linha 227):** o texto afirma que adicionar `A1 = 0,5` ou `A4 = 0,5` eleva `P(DLSP ≤ 70%)` de *"~55% (na borda da DME determinística)"* para `>85%`. Em verificação independente executada com o próprio gerador oficial (`N = 10.000`, `SEED = 202511`), como o Monte Carlo embute fator de risco de execução política com média `0,94` (`-6%` de entrega média), a probabilidade real de `DLSP ≤ 70%` na **`DME (comb_id = 198)`** é de apenas **`43,1%` em `EMP`** (`35,2%` em `SFC` e `56,4%` em `NK`), com mediana de `DLSP = 71,3%` em `EMP` (`72,4%` em `SFC`). Mesmo `comb_id = 630` (`A1 = 0,5`) entrega apenas **`44,5%` em `EMP`** (`35,0%` em `SFC`) e `comb_id = 2945` entrega **`51,7%` em `EMP`** (`35,9%` em `SFC`). Ou seja, a DME determinística fica **abaixo de 50% de sucesso probabilístico sob incerteza** nas lentes `EMP` e `SFC` — fato fundamental para evitar falsa sensação de segurança!
3. **Inconsistência de calibração inter-etapas em Imóveis SPU (`01_curadoria` vs. `02_analise`):** na Etapa 1 (Seção 3.6), o Agente 1 advertiu corretamente que a renda realista de venda/concessão de imóveis urbanos ociosos da SPU seria de **`0,1%–0,3%` do PIB acumulados em vários anos**. No código da Etapa 2 (`venda_spu_t = 0.30 * a5_e` nos anos 1–8 e `0,15` nos anos 9–10), o Agente 2 converteu esse intervalo acumulado em **`0,30%` do PIB *por ano*** — totalizando **`2,70%` do PIB acumulados em 10 anos** (~`R$ 365 bilhões` a valores de 2026), cerca de **10x acima** da cautela da Curadoria.

*(Nota menor de consistência: na Tabela 0 do Bloco 1, `1,42 × 10⁻¹⁴` refere-se ao erro anual máximo, enquanto na Seção 6 `2,84 × 10⁻¹⁴` refere-se ao erro acumulado máximo por episódio — ambos excelentes, mas convém padronizar a legenda.)*

---

## 2. Separação Rigorosa: Solvência Real (DLSP e Juros) vs. Queda Contábil/Pontual (DBGG / DVR / Venda de Ativos)

Este é um dos pontos mais fortes do Estudo 11 — **mas também onde residem riscos econômicos sutis que precisam ser explicitados**:

### 2.1 Auditoria de `A1` (Migração para DVR vs. Desindexação de LFTs)
- **O que o estudo acertou com rigor exemplar:** tanto `01_curadoria` quanto `02_analise` (Blocos 2 e 3) desmascaram sem ambiguidade a ilusão do DVR puro (Lei nº 14.185/2021): migrar `6,00%` a `9,78%` do PIB de compromissadas do BCB para DVR derruba a **DBGG estatística** em `-6,00` a `-9,78 p.p.`, mas gera exatamente **`0,00 p.p.` na DLSP (`69,34%`)** e **`R$ 0` de economia na conta de juros (`8,99%` PIB)**. No Bloco 3, o fechamento contábil garante cancelamento exato (`erro < 2e-13`) do `d_dvr_step` na equação da `DLSP`.
- **Onde a modelagem de `A1` merece ressalva crítica:** no cenário isolado `A1`, a queda da `DBGG` em `EMP` é `-15,21 p.p.` (`154,13% → 138,92%`), dos quais `5,05 p.p.` são puro estoque de `DVR` remanescente em 2036; os outros **`-9,72 p.p.` reais na `DLSP`** (`136,69% → 126,97%`) vêm da premissa de que reduzir LFTs (`51,5% → 25%`) simultaneamente **derruba `r_star` em `-0,40 p.p.`** (`a1_potencia_r`) e **reduz o prêmio a termo dos prefixados em `-0,30 p.p.`** — mesmo quando a `DLSP` está em trajetória explosiva (`>120%` PIB) sem ajuste fiscal! Como detalhado no *Triple Steelmanning* abaixo, tentar forçar a saída de LFTs *antes* de resolver o risco fiscal tende a **elevar** (e não reduzir) o prêmio a termo exigido pelo mercado.

### 2.2 Auditoria de `A5` (Reservas Internacionais >100% ARA e Imóveis SPU)
- **Separação contábil validada:** no modelo, a venda de `2,70%` PIB de reservas (`US$ 57,37 bi`) reduz `DBGG` e `Ativos` no mesmo montante (`ΔDLSP = 0` no dia zero), gerando melhora real apenas via redução recorrente do *carry cost* líquido (`0,196%–0,250%` PIB/ano). Já a venda de imóveis/concessões (`venda_spu_t`, ativo real fora da DLSP financeira) reduz simultaneamente `DBGG` e `DLSP`.
- **Dois riscos econômicos subestimados no código de `A5`:**
  1. **Risco de *fire-sale* e irrealismo de liquidez em imóveis da SPU:** alienar `0,30%` do PIB **todos os anos por 8 anos** (`2,70%` PIB acumulados) esbarra na realidade jurídica e operacional documentada pelo TCU e pela própria Etapa 1: a maioria dos `742–800 mil` imóveis da União são operacionais, terrenos de marinha, áreas de preservação ou imóveis com pendências cartoriais/ocupação irregular. Forçar liquidação acelerada gera **deságios severos (*fire-sale*)**, judicialização e retorno líquido muito inferior ao valor contábil — salvo se a maior parte desse fluxo vier de leilões extraordinários de outorgas/petróleo (que são receitas *one-off* finitas, não recorrentes por uma década). Na DME (`comb_id = 198`), essa premissa otimista de SPU responde por mais de `~3,5 p.p.` da melhora de DLSP em 2036 (com juros compostos)!
  2. **Risco cambial e reputacional de tocar em reservas sob Fed alto (`US10Y = 4,75%`):** o código penaliza a venda de `US$ 57,4 bi` em reservas com apenas **`+1,0%`/ano de depreciação cambial real por 3 anos (`efeito_res_fx`)** e **zero impacto no prêmio soberano `r_star`**. Embora o Bloco 2 alerte acertadamente que furar `<100%` ARA e disparar `+1,0 p.p.` de prêmio custaria `+0,539%` PIB/ano (`2,1x` a economia de *carry*), os mercados financeiros são *forward-looking*: sob juros americanos de `4,75%` e déficit em conta corrente de `-2,4%` a `-3,0%` PIB, anunciar venda de `US$ 57 bi` de reservas **antes** de entregar superávit primário crível pode ser interpretado como perda de colchão prudencial e acionar depreciação cambial + alta do risco-país **muito antes** de a métrica ARA cruzar o piso de `100%`.

---

## 3. Auditoria de Premissas, Testes de Estresse Independentes e *Triple Steelmanning*

### 3.1 Testes de Estresse Quantitativos Independentes (Monte Carlo `N = 10.000`, `SEED = 202511`)

Para testar a fragilidade do `P3` e da `DME (comb_id = 198)` às premissas mais otimistas do Bloco 3/4 (`A7` quebrando o Resíduo Brasil de `+4,05` para `+1,50 p.p.` sob Fed a `4,75%`; `A3` aprovando `-30%` de corte nas renúncias tributárias; `A2` entregando `+0,75 p.p.`/ano de PTF em 10 anos), executamos **5 testes de estresse independentes** sobre o próprio motor do Estudo 11 (em memória, sem alterar arquivos):

| Cenário de Estresse Independente (`US10Y = 4,75%`, `N = 10.000`) | `DLSP 2036` (`SFC / EMP / NK`) | `DBGG 2036` (`SFC / EMP / NK`) | **`P(DLSP ≤ 70%)` (`SFC / EMP / NK`)** | Diagnóstico Crítico |
| :--- | :---: | :---: | :---: | :--- |
| *Referência: `P3` Completo (Original)* | `63,9 / 62,1 / 59,1%` | `69,5 / 67,7 / 64,7%` | **`83,5% / 86,6% / 91,2%`** | Convergência robusta sob execução plena. |
| *Referência: `DME (198)` no Monte Carlo Real* | `72,4 / 71,3 / 68,6%` | `83,1 / 81,9 / 79,1%` | **`35,2% / 43,1% / 56,4%`** | **Fica abaixo de 50% em SFC e EMP** (texto dizia `~55%`). |
| **Estresse 1: `P3` SEM `A7` (100% Fiscal/Ativos/PTF, Resíduo intacto)** | `80,4 / 80,1 / 77,2%` | `86,9 / 86,7 / 83,8%` | **`3,9% / 7,1% / 19,2%`** | **Dependência extrema de `A7`:** sem comprimir Resíduo Brasil, pacote fiscal pleno falha >80% das vezes! |
| **Estresse 2: `P3` com `A3 = 0,5` (`-15%` DGT) e `A7 = 0,5` (`-1,28 p.p.`)** | `80,6 / 81,2 / 80,4%` | `86,6 / 87,4 / 86,5%` | **`3,0% / 4,3% / 9,9%`** | **Risco congressual real:** aprovação parcial derruba probabilidade de sucesso de `87%` para **`4,3%`**! |
| **Estresse 3: `P3` Meia-Execução Geral (`0,5` em todas as alavancas)** | `90,6 / 92,2 / 92,8%` | `100,6 / 102,3 / 103,0%` | **`0,0% / 0,0% / 0,3%`** | Meias-reformas não estabilizam a dívida sob Fed alto. |
| **Estresse 4: `DME (198)` com `A7 = 0,5` (metade do Resíduo Brasil)** | `82,1 / 82,1 / 80,3%` | `93,4 / 93,4 / 91,6%` | **`1,9% / 4,3% / 12,2%`** | A DME colapsa se `A7` entregar metade do previsto. |
| **Estresse 5: `DME (198)` com `A3 = 0,5` (`-15%` renúncias)** | `81,2 / 82,4 / 82,9%` | `91,9 / 93,1 / 93,7%` | **`2,3% / 3,3% / 6,2%`** | A DME colapsa se o Congresso diluir `A3` pela metade. |

**Três alertas substantivos sobre otimismo de premissas nos Blocos 3 e 4:**
1. **Aritmética política de `A3` (`-30%` do DGT = `+1,33%` PIB + `+0,45%` progressividade = `+1,78%` PIB/ano):** segundo a própria tabela oficial do DGT PLOA 2026 na Etapa 1, as rubricas constitucionalmente protegidas ou com veto parlamentar quase intransponível — **Simples Nacional (`21,9%`), Agro (`13,0%`), Entidades Imunes/Isentas (`9,1%`), Zona Franca de Manaus (`5,9%`), Benefícios do Trabalhador (`4,0%`) e Medicamentos (`3,6%`)** — somam **`57,5%` de todo o estoque**. Cortar `30%` do total em 4 anos significa cortar **`~70%` de TODA a fatia remanescente** (`IRPF isentos/deduções`, `LCI/LCA/CRI/CRA`, `SUDAM/SUDENE` e desonerações setoriais) — um choque legislativo inédito na história pós-1988, bem acima da estimativa prudente da própria Curadoria (`15%–25%` do DGT).
2. **Viabilidade de `A7` (`Resíduo Brasil +4,05 → +1,50 p.p.` em 6 anos sob Fed a `4,75%`):** comprimir `2,55 p.p.` do piso estrutural de juro real em 6 anos (em ambiente global restritivo) exige simultaneamente reforma profunda de recuperação de crédito/garantias, redução do spread (`20,3 p.p.`), dessegmentação de crédito direcionado, reforma do contencioso tributário e estabilidade institucional-fiscal. Na Era de Superávit (`2002–2013`), o Brasil gerou `+2,9%` a `+4,4%` PIB de primário por uma década e ainda assim o juro real ex-ante mediano permaneceu em `7,69%`. O teste de estresse acima prova que `A7` é o **calcanhar de Aquiles** do modelo: se `A7` entregar metade (`-1,28 p.p.`), nem `P3` nem a `DME` estabilizam a DLSP em `≤ 70%`.
3. **Cronograma de maturação de `A2` (PTF da Reforma Tributária em 10 anos):** a transição da EC 132/2023 + LC 214/2025 ocorre entre `2026` e `2033` (com coexistência de dois sistemas tributários durante o período de transição, o que gera custo operacional temporário) e as estimativas citadas (Borges/CCiF; IPEA: `+10%` a `+20%` no nível do PIB) referem-se a um horizonte de **15 anos pós-implantação**, sob a premissa de poucas exceções setoriais. Modelar `g_ptf` de `+0,75 p.p.`/ano já atingindo rampa plena por volta de `2032` é defensável como cenário central otimista, mas merece ressalva de risco de atraso e diluição regulatória.

### 3.2 Auditoria de `A6` (Repressão Financeira): Refutação Justa ou Caricatura?

- **No Bloco 2 (Análise de Impacto de 1º Ano):** a refutação é **rigorosa, justa e irrefutável** sob o regime institucional brasileiro atual. Com `57,17%` da DBGG indexada à Selic e `77,92%` indexada à Selic ou ao IPCA, inflação surpresa (`+3 p.p.`) em regime de conta aberta com BCB reagindo (`Taylor 1,15`) **aumenta** a dívida (`+0,033 p.p.`) no Ano 1, em contraste direto com a OCDE (`-1,525 p.p.` no Ano 1; `-5,04 p.p.` em 3 anos nos prefixados).
- **No Bloco 3 (Simulação 2027–2036):** a especificação de `A6` empilha **7 choques exógenos simultâneos** (`+18,5 p.p.` LFT, `-1,6` ano ATM, `-0,40%` PIB Olivera-Tanzi, `+7,5%`/ano câmbio nos anos 1–3, `+3,0 p.p.` inflação exógena, `+4,8 p.p.` de penalidade de juro pós-ano 3, `-0,70 p.p.`/ano PTF e perda de `70%` do efeito cambial positivo das reservas), produzindo números extremos (`DBGG = 245,9%`, `Conta de Juros = 45,4%` PIB em `EMP`). Embora o sinal esteja correto, **empilhar penalidades exógenas corre o risco de parecer espantalho** se não explicitar o **contrafactual extremo de Reinhart & Sbrancia (2015)**.
- **Explicitação rigorosa das condições sob as quais `A6` funcionaria aritmeticamente — e por que são proibitivas no Brasil:** a repressão financeira *poderia* derrubar a razão Dívida/PIB brasileira **apenas** se o Estado impusesse simultaneamente: **(i) fechamento draconiano da conta de capitais** (controle cambial/racionamento de divisas); **(ii) conversão compulsória ou alongamento forçado de LFTs e NTN-Bs** em títulos prefixados longos com taxa nominal travada abaixo da inflação (ou imposição de compulsórios bancários/regras cativas a fundos de pensão com remuneração real negativa). Contudo, no Brasil — com memória hiperinflacionária viva, mercado financeiro doméstico altamente líquido e trauma institucional do Plano Collor (1990) — **essas condições configuram um calote doméstico disfarçado (*default* interno)**: destruiriam a intermediação financeira, colapsariam o crédito privado e o investimento, gerariam ágio explosivo no dólar paralelo e desencadeariam fuga inflacionária de altíssimo custo social e institucional. Explicitar esse contrafactual fecha qualquer brecha metodológica na análise de `A6`.

---

### 3.3 *Triple Steelmanning* Obrigatório (As 3 Melhores Objeções ao Estudo 11)

#### 1. Melhor Objeção Ortodoxa / Fiscalista
> *"O Estudo 11 acerta ao mostrar que LFTs, DVR e inflação não substituem solvência, mas **subestima a endogeneidade do prêmio de risco e superestima o que pode ser obtido sem uma reforma dura das despesas obrigatórias**. Sob juros dos EUA a `4,75%`, a compressão do Resíduo Brasil (`A7: -2,55 p.p.`), a queda da curva longa para desindexar LFTs (`A1`) e a própria estabilidade cambial ao vender reservas (`A5`) **não são variáveis independentes que podem ser acionadas em paralelo com `A4 = 0`** (como sugere a DME `comb_id = 198`). No Brasil, despesas obrigatórias (Previdência, BPC, pisos constitucionais de saúde/educação e vinculação ao salário mínimo) crescem estruturalmente acima da inflação e da receita recorrente. Tentar equilibrar as contas quase só pelo lado da receita (`A3 = +1,78%` PIB em corte de renúncias/tributos) com carga tributária já em `32%–33%` PIB contradiz a evidência de Alesina, Favero & Giavazzi (2019), tende a sofrer reversão ou judicialização no Congresso e não ancora as expectativas de longo prazo. Sem uma âncora crível que desacelere o gasto obrigatório (`A4` estrutural, muito além de supersalários), o mercado não validará a queda de juros de `A7`, tornando a DME `comb_id = 198` inalcançável na prática."*

#### 2. Melhor Objeção Heterodoxa / Desenvolvimentista / MMT
> *"O Estudo 11 avança ao incluir a lente `SFC`, ao reconhecer o papel de `g`, do investimento público (`GND 4`) e da progressividade tributária (`A3`), mas **ainda aprisiona o diagnóstico numa métrica ortodoxa de solvência que confunde gestão de liquidez em moeda soberana com risco de calote**. Primeiro, em um país emissor de sua própria moeda com `>95%` da dívida denominada em Reais e superávit estrutural de reservas internacionais (`US$ 358 bi`), não existe restrição técnica de solvência em moeda local: a restrição real é **inflação e balança de pagamentos (divisas)**, não um número mágico de `DBGG ≤ 80%` ou `DLSP ≤ 70%`. Segundo, o modelo trata a Selic elevada (`r_star ≥ r_eua + 1,25` + `Resíduo Brasil +4,05`) como uma lei quase natural de mercado, quando na realidade o juro básico brasileiro é uma **variável de decisão política/institucional do Banco Central** retroalimentada pela própria convenção rentista das LFTs e compromissadas. Terceiro, a própria calibração do modelo limita o investimento público (`A2`) a apenas `+0,55%` PIB e penaliza gastos correntes via prêmio de dívida (`phi_d`), subestimando que em países em desenvolvimento **a desalavancagem duradoura historicamente nasce de ciclos de transformação produtiva, industrialização verde, coordenação BCB–Tesouro e expansão do denominador `g`** — e que queimar reservas internacionais (`A5`) justamente para baixar a DBGG enfraquece a única verdadeira restrição externa do país (divisas)!"*

#### 3. Melhor Objeção de Gestão de Dívida / Mercado de Capitais (Sequenciamento Técnico)
> *"O Estudo 11 captura bem a vulnerabilidade das `51,5%` de LFTs e o neutro contábil dos DVR, mas **erra no sequenciamento dinâmico de `A1` ao simular a desindexação de LFTs em paralelo com juros longos ainda estressados**. Na gestão soberana real (Tesouro Nacional / PAF), **você não derruba o prêmio a termo tentando forçar leilões de LTNs e NTN-Fs longas antes de ancorar o risco fiscal e a inflação**. Se o Tesouro tentar migrar `26,5 p.p.` da dívida de LFT para prefixado e NTN-B sob `US10Y = 4,75%` e `DLSP` ainda subindo (como no cenário isolado `A1`, ou nos primeiros anos de `P3`), o mercado exigirá prêmios a termo elevados (`150–300 bps` acima do normal) — **cristalizando um juro real altíssimo por 5 a 10 anos** justamente na véspera da convergência fiscal! O sequenciamento tecnicamente ótimo é o inverso: **(1) primeiro**, entregar âncora fiscal (`A3 + A4`), avanço da Reforma Tributária (`A2`) e reformas micro de crédito/Resíduo Brasil (`A7`), usando LFTs e DVR taticamente como amortecedor enquanto os prêmios longos caem; **(2) só depois**, aproveitar a curva de juros já fechada para alongar e prefixar agressivamente o estoque (`A1`), travando juros reais baixos por uma década (como México, Colômbia e Chile fizeram após ancorarem seus regimes)."*

---

## 4. Matriz de Viabilidade Política, Institucional e Trade-Offs das 7 Alternativas

| Alternativa | (i) Ganho Real de Solvência (`DLSP` / Juros) | (ii) Efeito Contábil `DBGG` | (iii) Risco Cambial / Inflacionário sob Fed Alto | (iv) Viabilidade Política (Congresso / Executivo / BC) | (v) Tempo de Maturação | Trade-Off Central |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **`A1`. Gestão de Passivo (LFT↓ + Along. + DVR)** | **Baixo/Médio** (DVR = **ZERO**; desindexação de LFT reduz risco de cauda e restaura potência monetária *se* bem sequenciada) | **Alto** (`-6,0` a `-9,8 p.p.` via DVR, puramente estatístico) | **Baixo** (desde que não force leilões prefixados sob estresse) | **Alta no BC/Tesouro** (DVR já tem Lei 14.185/2021 e Res. 606/2026; LFT depende de demanda de mercado) | Médio (`3–7 anos`) | DVR sem ajuste real vira "maquiagem"; prefixar cedo demais trava juros altos por anos. |
| **`A2`. Crescimento `g` (Reforma Trib. + PTF + Obras)** | **Médio/Alto no longo prazo** (alarga base tributária e reduz `r - g` estruturalmente) | **Médio/Alto** (via denominador `g`) | **Moderado** (baixo se via PTF/CBS-IBS; **alto** se via obras sem financiamento sob desemprego `5,1%`, por $\beta_{\text{FBKF}\to\text{TC}}=-0,85$) | **Média/Alta** (EC 132 e LC 214 já aprovadas; risco de exceções na regulamentação e execução de PPPs) | Longo (`4–12 anos`) | Transição tributária longa (`2026–2033`) não alivia o fluxo fiscal de curto prazo. |
| **`A3`. Corte de Renúncias (`DGT`) + Progressividade** | **Muito Alto** (fluxo recorrente direto no primário `s` + melhora alocativa ao encerrar LCI/LCA isentas) | **Muito Alto** (reduz DBGG e DLSP igualmente) | **Muito Baixo** (desinflacionário; reduz prêmio fiscal e alivia câmbio) | **Baixa/Média** (`57,5%` do DGT é blindado — Simples, Agro, ZFM; lobbies fortes no Congresso) | Curto/Médio (`1–4 anos`) | Cortar `15%–20%` é factível com coalizão forte; `30%` exige capital político extraordinário. |
| **`A4`. Revisão de Gastos, Eficiência & Supersalários** | **Alto** (melhora recorrente de `s` + forte sinalizador de credibilidade na ponta longa) | **Alto** (reduz DBGG e DLSP igualmente) | **Muito Baixo** (desinflacionário; ajuda a ancorar expectativas) | **Baixa** (supersalários têm forte veto corporativo/Judiciário; despesas obrigatórias exigem PEC) | Curto/Médio (`1–5 anos`) | Risco social e recessivo se virar corte linear de obras `GND 4` ou proteção social eficaz. |
| **`A5`. Gestão Ativa de Ativos (ARA + PGFN + SPU)** | **Baixo/Médio** (PGFN `+0,25%`/a é sólido; reservas `>100%` ARA economizam apenas `~0,20%` PIB/a de *carry*; SPU tem liquidez muito menor que `0,30%`/a) | **Médio** (`-2,7 p.p.` *one-off* ARA + fluxos PGFN/SPU) | **Alto nas reservas** (tocar no colchão de `121%` ARA sob Fed alto arrisca estresse cambial/prêmio); **Baixo** em PGFN/SPU | **Média** (PGFN/transação já funciona no Executivo; venda de reservas gera forte resistência no BC e mercado; SPU trava em cartórios/TCU) | Curto/Médio (`1–5 anos`) | Efeito majoritariamente *one-off*; risco de *fire-sale* em imóveis e perda de seguro externo em reservas. |
| **`A6`. Repressão Financeira / Inflação Surpresa** | **Negativo / Destrutivo** (sob `77,9%` indexado Selic+IPCA, eleva dívida real e juros) | **Negativo** (explode DBGG e DLSP) | **Catastrófico** (fuga cambial, desancoragem de expectativas, imposto inflacionário sobre os 40% mais pobres) | **Nula em democracia aberta** (exigiria controles de capital + conversão compulsória tipo confisco) | Imediato (dano rápido) | Só reduziria dívida sob calote branco/confisco institucional — custo econômico e social proibitivo. |
| **`A7`. Quebra do *Resíduo Brasil* (`+4,05 → +1,50`)** | **Máximo** (cada `-1 p.p.` estrutural no juro real economiza `~0,8%` PIB/ano sem cortar Selic "na marra") | **Máximo** (ataca diretamente `r - g` independente do Fed) | **Muito Baixo / Benéfico** (atrai capital produtivo e aprecia câmbio real via produtividade financeira) | **Baixa/Média** (exige reformas micro difíceis: garantias/execução judicial, crédito direcionado, spread bancário, contencioso tributário + credibilidade fiscal) | Médio/Longo (`3–10 anos`) | Alavanca mais potente sob Fed alto, mas **não opera isoladamente** sem âncora fiscal mínima (`A3/A4`). |

---

## 5. Checklist do Protocolo Metodológico, Veredicto Final e Recomendações Objetivas

### 5.1 Verificação dos 6 Critérios do [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md)

| Critério do Protocolo | Status | Observação da Auditoria Independente |
| :--- | :---: | :--- |
| **1. Fontes verificadas** | **APROVADO** | Fontes primárias oficiais (BCB SGS, IBGE, STN/RMD, RFB/DGT, PGFN, SPU, FMI WEO/PSBS/ARA, OCDE) e literatura internacional completa e verificável. |
| **2. Simetria respeitada** | **APROVADO** | Excelente contraste entre 3 lentes (`SFC`, `NK`, `EMP`) e *steelmanning* das escolas em `01_curadoria`; reforçado agora pelo *Triple Steelmanning* (incluindo Gestão de Dívida) neste parecer. |
| **3. Premissas explícitas** | **RESSALVA LEVE** | Parâmetros bem declarados em tabela, mas há salto não justificado de `0,1%–0,3%` PIB acumulados (Etapa 1) para `0,30%`/ano (`2,70%` acumulados) em SPU na Etapa 2, e otimismo em `A1`, `A3` e `A7` sob Fed alto. |
| **4. Reprodutibilidade** | **APROVADO (CÓDIGO) / RESSALVA (TEXTO)** | Script sai com código `0`, 4 CSVs **100% idênticos em SHA-256**, JSON exato nos dados e erros contábeis `< 2e-13`; porém **25 células da Tabela 4.2** (Ranks 2–5) e o `~55%` da linha 227 em `02_analise` divergem dos artefatos gerados. |
| **5. Limitações declaradas** | **APROVADO** | Seção 5 de `02_analise` e Seção 5.1 de `01_curadoria` separam bem correlação vs. causalidade e quebras metodológicas (DBGG vs. DLSP vs. DPF vs. M3). |
| **6. Trade-offs mapeados** | **RESSALVA LEVE** | Trade-offs bem mapeados no geral, mas precisam incorporar explicitamente: (i) risco de *lock-in* no sequenciamento de `A1`, (ii) risco reputacional pré-100% ARA em `A5`, e (iii) contrafactual extremo de `A6` (controles de capital + conversão compulsória). |

### 5.2 Veredicto Final e Recomendações Objetivas para Publicação em `saidas/`

**VEREDICTO FORMAL: `APROVADO COM RESSALVAS`**

O Estudo 11 constitui uma das peças técnicas mais robustas do projeto `brasil_economia`: prova de forma matematicamente reprodutível que não há bala de prata sob juros externos altos (`Fed` a `4,75%`), desmonta com precisão contábil duas ilusões recorrentes no debate brasileiro (DVR como ganho de solvência e inflação/repressão como redutor de dívida sob `77,9%` de indexação), e mostra que apenas uma estratégia combinada de fluxo fiscal estrutural (`A3`/`A4`), ganho de oferta (`A2`) e compressão doméstica do *Resíduo Brasil* (`A7`) estabiliza a DLSP nas três escolas.

**Antes de editar e publicar a versão final em `saidas/` (ou em revisão rápida de `02_analise_alternativas_divida_pib.md`), recomendam-se 5 ajustes objetivos:**

1. **[Obrigatório — Correção de Transcrição]** Atualizar as 4 linhas secundárias da Tabela 4.2 (`comb_id = 99, 630, 306, 2945`) com os valores exatos do CSV `bloco4_fronteira_pareto_fed_alto.csv` listados na Seção 1.3 deste parecer.
2. **[Obrigatório — Correção Probabilística]** Substituir na linha 227 de `02_analise` a menção a `~55%` pelo dado exato auditado no Monte Carlo oficial: a DME determinística (`comb_id = 198`) entrega **`P(DLSP ≤ 70%) = 43,1%` em `EMP` (`35,2%` em `SFC`; `56,4%` em `NK`)**, reforçando ainda mais a conclusão de que a margem de segurança (`A4` parcial + `A1` bem sequenciado) é necessária sob incerteza externa.
3. **[Obrigatório — Alinhamento SPU / `A5`]** Explicitar no texto que a premissa de `0,30%` PIB/ano em `A5` (`2,70%` PIB em 10 anos) engloba **concessões/outorgas plurianuais e não apenas alienação de imóveis da SPU** (cuja liquidez isolada sem *fire-sale* é da ordem de `0,1%–0,3%` PIB acumulados, conforme a Etapa 1), e adicionar nota explícita sobre o risco cambial/reputacional de vender reservas sob Fed alto *antes* de ancorar o primário.
4. **[Recomendado — Teste de Estresse Político e Sequenciamento de `A1`]** Incorporar na versão publicada a tabela de sensibilidade da Seção 3.1 mostrando que **execução parcial (`50%`) em `A3` e `A7` derruba a probabilidade de estabilização de `86,6%` para `4,3%` (`EMP`)**, e explicitar o **sequenciamento correto de `A1`** (primeiro âncora fiscal e compressão de risco; depois prefixação/alongamento de LFTs, evitando *lock-in* de juros reais altos).
5. **[Recomendado — Blindagem Anti-Espantalho em `A6`]** Incluir um parágrafo explícito distinguindo a repressão financeira sob o marco atual (refutada no Bloco 2) do caso extremo de Reinhart & Sbrancia (controles de capital + conversão compulsória de LFTs/NTN-Bs), deixando claro que a inviabilidade no Brasil decorre tanto da aritmética de indexadores quanto do custo institucional/inflacionário proibitivo de impor um calote branco doméstico.
