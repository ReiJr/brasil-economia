# Estudo 12 — Parecer Crítico Independente: Auditoria Anti-Viés, Constitucional, Econométrica e de Reprodutibilidade

**Etapa:** 03 — Revisão Crítica ("Advogado do Diabo") e Auditoria Técnica Independente  
**Responsável:** Agente 3 (`revisor-critico-economia`)  
**Data:** Dezembro/2026  
**Conformidade Verificada:** [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md) · [`agentes/03_revisor_critico_editor.md`](../../agentes/03_revisor_critico_editor.md)  
**Escopo Auditado:**
1. [`01_revisao_11_estudos_e_matriz_institucional.md`](01_revisao_11_estudos_e_matriz_institucional.md)
2. [`02_correlacoes_e_evidencia_transversal.md`](02_correlacoes_e_evidencia_transversal.md)
3. [`scripts/rodar_estudo12_correlacoes_estudos.py`](scripts/rodar_estudo12_correlacoes_estudos.py)
4. [`resultados/bloco1_matriz_correlacoes_empiricas_brasil.csv`](resultados/bloco1_matriz_correlacoes_empiricas_brasil.csv), [`resultados/bloco2_elos_causais_entre_11_estudos.csv`](resultados/bloco2_elos_causais_entre_11_estudos.csv), [`resultados/bloco3_marcos_institucionais_1989_2026.csv`](resultados/bloco3_marcos_institucionais_1989_2026.csv) e [`resultados/resultados_estudo12.json`](resultados/resultados_estudo12.json)

---

## Veredicto Formal e Checklist do Protocolo Metodológico

> ### VEREDITO FORMAL: **`APROVADO COM RESSALVAS`**
>
> O Estudo 12 alcança **100% de reprodutibilidade independente bit-a-bit** nos 3 CSVs e **exatidão integral nos campos não-voláteis do JSON**, apresenta **zero erros de transcrição numérica nas tabelas principais** dos Blocos 1, 2 e 3, consolida com raro rigor as autocorreções científicas dos Estudos `01` a `11` e constrói uma arquitetura constitucional apartidária e instrutiva para o cidadão.
>
> Fica **aprovado para edição e publicação em `saidas/` condicionado à incorporação obrigatória das 4 famílias de ressalvas objetivas** documentadas neste parecer: **(1)** 4 micro-correções de texto/reporte (contagem ADF `12/14`, inclusão da 5ª OLS-HAC omitida, faixa real `11,1%–23,0%` de `inv_publico/fbkf` e harmonização da recessão `2015–16` em `-6,71%` composto); **(2)** simetria plena de fatores externos nos **8 períodos** do Bloco 3 (eliminando a assimetria da coluna `Atores Responsáveis`); **(3)** alertas explícitos de identidade contábil/preços relativos em `inv_publico × fbkf` (onde `ΔInvPub × ΔInvPriv` é nulo), `industria (% VA) × sm_real` (onde o volume real da indústria é nulo) e na condicionalidade de `E03`, `E05` e `E07`; e **(4)** 4 refinamentos de precisão constitucional em `01_revisao` (TCU auxiliar do Legislativo, `Art. 52, IX`, `EC 86/2015` e `EC 100/2019`, nota federativa de Estados/Municípios e enquadramento explícito da `EC 143/2026` como recém-promulgada em `11/12/2026` pendente de regulamentação em `2027`).

### Checklist dos 6 Critérios Obrigatórios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério | Status | Síntese da Auditoria Independente |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** *(c/ ajuste menor)* | Todas as séries oficiais locais (`dados/processed/`), 7 JSONs e 10 CSVs dos Estudos `01–11`, bem como a legislação e artigos da CF/88 conferem. Ressalvas pontuais em `Art. 52, IX`, natureza constitucional do TCU, recessão `2015–16` (`-6,71%` vs. `-6,3%`/`-6,8%`) e enquadramento temporal da `EC 143/2026`. |
| **2** | **Simetria respeitada** | **APROVADO** *(c/ ressalva no Bloco 3)* | Excelente simetria ortodoxia vs. heterodoxia no Bloco 2 (`E01`–`E12`) e na revisão dos 11 estudos. Ressalva na coluna `Atores Responsáveis` do Bloco 3, que lista `Externo` apenas em 3 dos 8 períodos (omitindo crises externas em `1995–2002`, queda de commodities em `2014–2016`, `US10Y` baixo em `2017–2019` e termos de troca recordes em `2023–2025`). |
| **3** | **Premissas explícitas** | **APROVADO** *(c/ ajuste menor)* | Controles parciais (`IPCA`, `US10Y`, `Fed`), ADF MacKinnon (2010), janelas par-a-par e sensibilidade `2023–2025` estão claros. Falta explicitar a 5ª regressão OLS-HAC omitida na Seção 2.3 e separar fato residual (`+4,05 p.p.`) de simulação condicional (`-23,6 p.p.`) em `E05`. |
| **4** | **Reprodutibilidade** | **APROVADO (100%)** | Execução independente via Python `3.14.7` (`SEED = 202513`, offline) retornou **Exit Code `0`**, **3/3 CSVs bit-a-bit idênticos (`MATCH = True`)** e **`JSON_NON_VOLATILE_EXACT_MATCH = True`**. |
| **5** | **Limitações declaradas** | **APROVADO** *(c/ ressalva em 2 pares)* | Seção 5 de `02_correlacoes` é rigorosa sobre endogeneidade, $N$ finito, ausência de emendas artificiais e parcialidade de `2026*`. Requer reforço explícito sobre identidade parte-todo em `inv_publico × fbkf` e efeito de preços relativos em `industria (% VA) × sm_real`. |
| **6** | **Trade-offs mapeados** | **APROVADO** | A matriz `10 Ações × 6 Atores` e a síntese dos 12 elos expõem custos fiscais, distributivos, inflacionários, cambiais e de veto institucional sem "almoço grátis" para nenhuma escola. |

---

## 1. Auditoria de Reprodutibilidade Independente (SHA-256) e Conferência de Transcrição

### 1.1 Reexecução Independente e Comparação SHA-256

O script [`rodar_estudo12_correlacoes_estudos.py`](scripts/rodar_estudo12_correlacoes_estudos.py) foi reexecutado de forma totalmente independente usando `C:\Users\reina\AppData\Local\Python\bin\python.exe` (Python `3.14.7`, 100% offline, `SEED = 202513`), finalizando com **Exit Code `0`** em **`2.860,38 ms`** (contra `2.805,35 ms` na rodada original do Agente 2).

| Arquivo em `resultados/` | Tamanho (bytes) | SHA-256 Antes | SHA-256 Depois | Status |
| :--- | :---: | :--- | :--- | :---: |
| `bloco1_matriz_correlacoes_empiricas_brasil.csv` | `34.956` | `EE7EC988572E31067B7AFD113C7D6487A98F2FFB29EA335354C48E92911BA42B` | `EE7EC988572E31067B7AFD113C7D6487A98F2FFB29EA335354C48E92911BA42B` | **`MATCH = True` (Bit-a-Bit)** |
| `bloco2_elos_causais_entre_11_estudos.csv` | `14.737` | `B1EF719625803CACA4E558F6FF832F689BD9421BE7F762C2B0175DD37B148E50` | `B1EF719625803CACA4E558F6FF832F689BD9421BE7F762C2B0175DD37B148E50` | **`MATCH = True` (Bit-a-Bit)** |
| `bloco3_marcos_institucionais_1989_2026.csv` | `4.018` | `0825725649B5B3E8448ED6F7418525F66DE15CE95A4C958C2B1383E0BBD39089` | `0825725649B5B3E8448ED6F7418525F66DE15CE95A4C958C2B1383E0BBD39089` | **`MATCH = True` (Bit-a-Bit)** |
| `resultados_estudo12.json` | `196.058` | `F02DC5444B453413F91B2C5E763E84BD2349F6BD1531480E7A7AD83F80D38A93` | `C509D04142B84D10CCFB50FDA24487C985C2A2C9CC5CB83A65D8CAA7929367D8` | **EXATO NOS DADOS*** |

*\*Auditoria estrutural do JSON:* Removidos exclusivamente os campos voláteis de tempo de relógio (`tempo_ms` e `tempos_ms`, que passaram de `2.805,35 ms` para `2.860,38 ms`), a comparação recursiva completa de todas as chaves, matrizes `10×10`, testes ADF, regressões OLS-HAC, 12 elos e 8 marcos + sensibilidade retornou **`JSON_NON_VOLATILE_EXACT_MATCH = True`**.

### 1.2 Conferência Integral de Transcrição (`02_correlacoes_e_evidencia_transversal.md` vs. CSVs/JSON)

A verificação programática linha a linha confirmou **100% de fidelidade numérica** em todas as tabelas do Bloco 1 (Tabela ADF, Tabela 1A, Tabela 1B), do Bloco 2 (`E01`–`E12`) e do Bloco 3 (todos os 8 períodos + linha de sensibilidade `2023–2025` + `US10Y` em `2026Q3 = 4,76%`).

**Entretanto, a auditoria detectou 4 imprecisões pontuais de redação/reporte que devem ser corrigidas:**

| # | Localização | Texto Atual | Valor / Fato Exato Auditado | Ação Requerida |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `02_correlacoes`, Seção 2.1 (linha 40) | *"11 das 14 séries macroeconômicas brasileiras comportam-se como não estacionárias $I(1)$ (ou persistentes) em nível"* | São **12 de 14 séries** não estacionárias em nível (**11** $I(1)$ + **1** persistente `desocupacao`), contra apenas **2** $I(0)$ (`juro_real` e `pib_real`). | Corrigir para *"12 das 14 séries não rejeitam raiz unitária em nível (11 $I(1)$ e 1 persistente por amostra curta)"*. |
| **2** | `02_correlacoes`, Seção 2.3 vs. Seção 1 (linha 22 e linhas 99–103) | Seção 1 anuncia `"5 OLS-HAC"`, mas a Seção 2.3 reporta apenas **4** equações | A **5ª OLS-HAC** existe no JSON (`d_juro_real_para_d_juros_nfsp`, $N=23, R^2=0,060$): `β(ΔJuroReal) = +0,0663 (p=0,2787, ns)` e `β(ΔDBGG_IMF) = +0,0197 (p=0,7764, ns)`. | Reportar explicitamente a 5ª OLS-HAC na Seção 2.3 (evitando aparência de reporte seletivo), explicando o ruído de `ΔIPCA` no ex-post anual (já notado na Tabela 1B). |
| **3** | `02_correlacoes`, Tabela 1A (linha 70) | `inv_publico × fbkf`: *"inclui parcela contábil direta (`~15%–23%` da FBKF)"* | Na janela `1996–2025`, a razão `inv_publico / fbkf` variou de **`11,14%`** (em 2021: `2,00% / 17,92%`) a **`22,97%`** (média **`16,88%`**). | Corrigir o intervalo para **`11,1%–23,0%` (média `16,9%`)**. |
| **4** | `bloco3` nota do Marco 5 vs. `01_revisao` (Parte II, Seção 2) | `bloco3` cita `recessão acumulada (-6,3% em 2015–16)`; `01_revisao` cita `(-6,8%)`; também `01_revisao` cita juro real `20,65%` em `1994–95` vs. `21,65%` em `1995–98` no `bloco3` | Em `painel_anual_expandido.csv`, o PIB caiu `-3,55%` (2015) e `-3,28%` (2016) → queda acumulada **composta = `-6,71%`** (soma simples `-6,82%`). Já na emenda FBKF `1996–2024`, a diferença máxima é `0,0001 p.p.` (2001–02), não `0,0000`. | Harmonizar para **`-6,71%` (acumulado composto `2015–16`)**, esclarecer janelas distintas (`1994–99` mensal vs. `1995–98` anual) e usar `<0,0001 p.p.` na nota da FBKF. |

---

## 2. Auditoria de Viés Político-Partidário e Atribuição Causal (Bloco 3 — 8 Marcos `1989–2026*`)

### 2.1 Avaliação Geral de Imparcialidade
O Bloco 3 demonstra **alta disciplina apartidária na narrativa principal**: os 8 períodos refletem marcos institucionais reconhecidos (e não mandatos partidários), incluem linha de sensibilidade `2023–2025 (Fechado)` para transparência sobre `2026*`, e a síntese textual (Seção 4) apresenta tanto entregas quanto custos estruturais em cada ciclo (de FHC a Lula I–II, Dilma, Temer, Bolsonaro e Lula III).

### 2.2 Ressalva Crítica: Assimetria no Enquadramento de Fatores Externos e `Atores Responsáveis`

A auditoria cruzada do CSV `bloco3_marcos_institucionais_1989_2026.csv` com as variáveis externas de `painel_anual_expandido.csv` revelou uma **assimetria metodológica importante**: a coluna **`Atores Responsáveis`** (e os títulos dos marcos) inclui **`Externo`** apenas em **3 dos 8 períodos** (`2003–2013`, `2020–2022` e `2023–2026*`), omitindo choques externos igualmente decisivos nos demais períodos — além de omitir o `Congresso` em `2003–2013` e `1995–1998` e omitir os **termos de troca recordes de `2023–2025`** ao lado do `Fed Alto`!

A tabela abaixo, auditada diretamente em `painel_anual_expandido.csv`, evidencia os condicionantes externos reais de **todos os 8 ciclos**:

| # | Período | `Atores` Atual no Bloco 3 | `US10Y` Média (%) | `IC-Br US$` / `TTR` Média | Fatores Externos & Institucionais Omitidos ou Assimetrias a Corrigir |
| :-: | :--- | :--- | :---: | :---: | :--- |
| **1** | `1989–1994` | `Exec + Cong + BCB` | `7,48%` | *N/D* / `74,8` | **Falta `Externo`:** renegociação da dívida externa (**Plano Brady**), `US10Y` em `7,48%` e reabertura de liquidez global em `1992–94`. |
| **2** | `1995–1998` | `Exec + CMN/BCB` | `6,16%` | *N/D* / `95,5` | **Faltam `Externo` e `Congresso`:** **Crises do México (1995), Ásia (1997) e Rússia (1998)** (`EMBI+ 763 bps`, `Fed 5,49%`), além de reformas constitucionais econômicas e renegociação das dívidas estaduais no Congresso. |
| **3** | `1999–2002` | `Exec + Cong + CMN/BCB` | `5,32%` | `63,3` / `86,1` | **Falta `Externo`:** **Crise da Argentina (2001)**, bolha pontocom (2000), `11/09/2001`, `EMBI+ 1.003 bps`, commodities na mínima (`IC-Br 63,3`) e choque energético doméstico (apagão 2001). |
| **4** | `2003–2013` | `Exec + BCB + Externo` | `3,55%` | `113,5` *(144,5 em 11–13)* / `99,1` | **Falta `Congresso`:** aprovou reformas de 2003, PAC, desonerações e Lei do SM (2011). No `Externo`, incluir também a **Crise Financeira Global de 2008** e o QE do Fed (não só o boom de commodities). |
| **5** | `2014–2016` | `Exec + Cong + BCB` | `2,17%` | **`118,2`** *(-18,2% vs 11–13)* / `98,4` | **Falta `Externo`:** **fim abrupto do superciclo de commodities** (`IC-Br US$` desabou de `144,5` em `2011–13` para `109,5` em `2016`; `TTR` caiu `-13,5%`), em contraste com `US10Y` muito baixo (`2,17%`, `Fed 0,21%`) — além da crise política/impeachment e crise hídrica/tarifária de 2015. |
| **6** | `2017–2019` | `Cong + Exec + BCB` | `2,46%` | `114,7` / `100,5` | **Falta `Externo`:** juro global ainda baixo (`US10Y 2,46%`) e commodities moderadas ajudaram a desinflação (`IPCA 3,67%`), enquanto a guerra comercial EUA–China (2018–19) e choques locais (greve dos caminhoneiros 2018, Brumadinho 2019) pesaram sobre o PIB. |
| **7** | `2020–2022` | `Cong + Exec + BCB + Externo` | `1,76%` | `144,4` / `107,7` | **Bom enquadramento**, mas convém citar explicitamente a **guerra na Ucrânia (2022)**, o choque global de alimentos/energia e o **salto de commodities (`IC-Br +26%`)** junto com `US10Y` na mínima histórica (`1,76%`). |
| **8** | `2023–2026*` | `Cong + Exec + CMN/BCB + Externo` | `4,23%` | **`171,8`** / **`111,2`** *(2023–25)* | **Dupla cautela necessária:** o título destaca corretamente `+ Fed Alto` (`US10Y 4,23%`), mas omite o **vento de cauda simultâneo de commodities/termos de troca recordes (`IC-Br 171,8`, `TTR 111,2`)** que impulsionaram exportações e PIB (`+2,98%` em `2023–25`). Esclarecer também que a `EC 143/2026` só gera efeitos a partir de `2027`. |

**Recomendação obrigatória para `saidas/`:** em vez de alternar o rótulo `Externo` de forma seletiva, manter **em todos os 8 períodos** uma coluna dedicada **`Contexto Externo (Fed/US10Y + Commodities/Choques Globais)`** ao lado dos atores domésticos — blindando o painel contra qualquer leitura partidária de "alívio de culpa" seletivo!

---

## 3. Auditoria de Correlação vs. Causalidade (Bloco 1 e Bloco 2)

### 3.1 Auditoria Rigorosa dos 4 Pares Sensíveis do Bloco 1

A arquitetura `Nível (I(1)) vs. Primeiras Diferenças (Δ) vs. Correlação Parcial` adotada no Bloco 1 é metodologicamente louvável e desarma mitos clássicos (como `juro_real × sm_real`, `dbgg × sm_real` e `juro_real × primario`). **Contudo, testes econométricos independentes realizados pelo Agente 3 revelaram fragilidades críticas de interpretação em 2 dos 6 pares rotulados como `Elo Robusto (Nível + Δ)`:**

1. **`inv_publico × fbkf` (`r = +0,854***`, `r_Δ = +0,538***`) — Viés de Identidade Contábil Parte-Todo (*Part-Whole Correlation*):**
   - Por definição contábil, $\text{FBKF}_t \equiv \text{InvPub}_t + \text{InvPriv}_t$, sendo `InvPub` entre **`11,1%` e `23,0%`** da FBKF (`1996–2025`, média `16,9%`).
   - **Teste independente do Agente 3 (removendo a parcela contábil):** substituindo `fbkf` pelo **Investimento Privado Implícito** (`inv_priv = fbkf - inv_publico`, mesma amostra `1996–2025`, $N=30$):
     - Em **Nível:** `r = +0,6306*** (p = 0,0002)` (co-movimento de ciclo/regime de longo prazo);
     - Em **Primeiras Diferenças ($\Delta$):** **`r_Δ = -0,0108 (p = 0,9558 — rigorosamente NULO!)`** (`-0,0143, p = 0,9412` usando `inv_privado_impl_pct_pib` da FGV).
   - **Auditoria da Regressão OLS-HAC nº 4 da Seção 2.3 (`ΔFBKF ~ ΔInvPub + ΔJuroReal`):** o texto reporta `β(ΔInvPub → ΔFBKF) = +1,0789*** (t = 3,39, p = 0,0022)` como se fosse um efeito forte, observando ser *"indistinguível de 1,0, rejeitando crowding-out imediato 1-para-1"*. Contudo, pela identidade $\Delta\text{FBKF} \equiv \Delta\text{InvPub} + \Delta\text{InvPriv}$, estimar diretamente **`ΔInvPriv ~ ΔInvPub + ΔJuroReal`** (mesma amostra $N=29$, mesmo Newey-West `L=2`) produz exatamente $\hat{\beta}_{\text{priv}} = \hat{\beta}_{\text{fbkf}} - 1$:
     - **`β(ΔInvPub → ΔInvPriv) = +0,0789` (`SE = 0,3183`, `t = 0,248`, `p = 0,8062`, IC 95% = `[-0,575; +0,733]`)**;
     - **`β(ΔJuroReal → ΔInvPriv) = -0,0838***` (`SE = 0,0208`, `t = -4,032`, `p = 0,0004`)**.
   - **Conclusão técnica:** o `p = 0,0022` da Seção 2.3 **apenas rejeita *crowding-out total* (`β_priv = -1,0`)**, não prova *crowding-in* contemporâneo e nem sequer descarta estatisticamente *crowding-out parcial* de até `-0,58`. Manter `inv_publico × fbkf` como `Elo Robusto (Nível + Δ)` exige a legenda explícita **"inclui identidade parte-todo; sem ela, `ΔInvPub × ΔInvPriv` é nulo (`p = 0,96`)"**.

2. **`industria (% VA) × sm_real` (`r = -0,578***`, `r_Δ = -0,449**`, `r_parc(IPCA+US10Y) = -0,218 ns`) — Efeito de Preços Relativos (Fatia Nominal vs. Volume Real):**
   - A Tabela 1A acertadamente aponta cautela porque a parcial em nível perde significância com `IPCA+US10Y`. Porém, um leitor desatento pode olhar `r_Δ = -0,449**` (que inclusive permanece significativo na parcial em `Δ`: `r = -0,454**` com `ΔIPCA+ΔUS10Y` e `r = -0,507***` com `ΔRER+ΔTTR+ΔIPCA+PIB`) e concluir erroneamente que *"aumentar o salário mínimo derrubou a produção industrial"*.
   - **Teste independente do Agente 3 (substituindo fatia `% VA` por volume físico real da Indústria de Transformação IBGE, `ind_transf_var_real_anual_pct`, `1996–2025`, $N=29$):**
     - `ind_vol_real × Δln(sm_real)`: **`r = +0,0664 (p = 0,7322 — rigorosamente NULO!)`**;
     - Controlando pelo `PIB real`: **`r = -0,2543 (p = 0,1915, ns)`**.
   - **Conclusão técnica:** a associação negativa em `Δ` em `industria (% VA) × sm_real` reflete **mudança de composição nominal / preços relativos no Valor Adicionado** (anos de valorização real do SM coincidem com encarecimento relativo de serviços/não-transacionáveis e boom de commodities/câmbio apreciado, reduzindo a *participação percentual* da indústria no VA total, sem redução da *produção física industrial*). Essa explicação é indispensável em `saidas/`.

3. **`dbgg × primario` (`r = -0,770***`, `r_Δ = -0,758***`, `r_parc = -0,758***`):**
   - **Diagnóstico:** relação robusta e corretamente atribuída a *"aritmética fiscal + estabilizadores automáticos"*. Convém reforçar que há **dupla endogeneidade contemporânea**: (i) identidade direta ($\Delta d_t$ contém $-s_t$ no mesmo ano); e (ii) choques de PIB afetam simultaneamente o denominador da dívida e a arrecadação. Portanto, `r_Δ = -0,758` **não mede eficácia causal de austeridade discricionária** (que falha ~50% das vezes em recessão, conforme Estudos `03` e `11`).

4. **`juro_real × primario` (`r = +0,448**`, `r_Δ = -0,065 ns`, `r_parc = +0,027 ns`):**
   - **Diagnóstico:** tratamento **impecável** no Bloco 1, demonstrando que o sinal positivo em nível era pura coincidência de regime (`US10Y` alto nos anos 2000). A única ressalva obrigatória (alinhada ao Estudo 05) é declarar que séries anuais contemporâneas não testam **surpresas fiscais narrativas nem expectativas fiscais futuras (*forward-looking*)**.

### 3.2 Auditoria de Honestidade e Condicionalidade nos 12 Elos (`E01`–`E12`)

Os 12 elos do Bloco 2 mantêm notável rigor e equilíbrio entre escolas. Quatro pontos específicos exigem atenção redobrada na tradução para `saidas/`:

- **`E07` (*Crowding-in* Condicional, `p = 0,0683`):** classificado com honestidade como **`Moderado/Condicional`**, explicitando que em `Δ` simples (`-0,050`) e na janela `1997–2025` contemporânea (`-0,36`) o efeito é nulo, e que o `+0,65*` (`p = 0,0683`) aparece **apenas na subamostra pós-2008 (`~16 obs.`), com defasagem $t-1$ e apenas a 10% de significância (não passa no corte de 5%)**. Em `saidas/`, evitar apresentar `0,65` como elasticidade consolidada: o achado mais robusto do Estudo 09 é a **ausência de *crowding-out* automático**, enquanto o *crowding-in* defasado é **evidência sugestiva/marginal dependente da qualidade da obra e de juros/crédito**.
- **`E03` (Dívida/PIB → Curva Longa 10Y, EMBI+ e Câmbio):** classificado com rigor como **`Moderado/Condicional`**. Ressalva obrigatória: o coeficiente `+0,23 p.p.***` na `10Y` provém do painel misto de `11 países` (7 avançados + apenas **4 emergentes**: `MEX, CHL, POL, ZAF`); isolando os 4 emergentes no Estudo 05, a inclinação sobe para `+0,76 p.p.` por `+10 p.p.` dívida, porém com maior incerteza amostral (`p = 0,0845*`), e especificações lineares não capturam possíveis **não-linearidades de confiança** em patamares extremos de dívida.
- **`E05` (Arquitetura Financeira/Spread → Resíduo Brasil):** **alerta epistemológico importante.** O sobrepreço de **`+3,87` a `+4,05 p.p.***`** é um **resíduo econométrico verificado** (fato empírico), mas sua **causa exata** permanece uma "caixa-preta" disputada entre escolas (como a própria Etapa 1 reconhece na Ficha do Estudo 05), e a queda de **`-23,6 p.p.` na DLSP via `A7`** é resultado de **simulação condicional** (assumindo reformas bem-sucedidas), não um efeito causal estimado nos dados históricos. O título e o texto em `saidas/` devem separar essas duas camadas.
- **Precisão complementar em `E01`, `E04` e `E11`:**
  - Em `E01`, alertar que `β = +2,11***` (`Swap 360d` mensal em nível) é amplificado por tendências seculares comuns; o repasse em `Δ12m` (`+1,26***`, Estudo 11 v2) e no painel TWFE (`+0,65***`) oferece estimativas mais limpas de transmissão.
  - Em `E04`, explicitar sempre a base do percentual: **`51,5%` da DPMFi (LFTs)** vs. **`57,2%` da DBGG (LFTs + passivo remunerado BCB)**.
  - Em `E11`, esclarecer a diferença entre o impacto contábil direto de `+1%` real no SM sobre benefícios indexados (`+0,0702%` PIB, Etapa 1) e o coeficiente da regressão anual agregada (`+0,15 p.p.` PIB, Etapa 2, que absorve inércia demográfica/benefícios correlacionados).

---

## 4. Auditoria Constitucional & Institucional (Etapa 1 — 6 Atores e `EC 143/2026`)

### 4.1 Verificação Factual das Competências e Normas Citadas

Todas as normas estruturantes citadas em `01_revisao_11_estudos_e_matriz_institucional.md` foram verificadas contra o texto constitucional/legal vigente e contra o corpus auditado dos Estudos `01`–`11`:

| Norma / Dispositivo | Verificação Constitucional / Factual | Enquadramento e Eventual Ajuste |
| :--- | :---: | :--- |
| **`CF/88` Arts. `37 XI`, `48`, `49`, `60`, `61 §§1º–2º`, `84`, `92`, `99–100`, `102`, `105`, `163–169`, `170`, `192`** | **VERIFICADO** | Competências de Executivo, Congresso, BCB (`Art. 164 §1º` veda empréstimo ao Tesouro), Judiciário (precatórios `Art. 100`, STF `102`, STJ `105`) e iniciativa popular (`Art. 61 §2º`) estão corretas. |
| **`CF/88 Art. 52` (`III d`, `V`, `VI`, `VII–IX`)** | **AJUSTE PONTUAL** | `01_revisao` agrupa `V, VII–IX` como "operações de crédito". Na literalidade, `Art. 52, IX` trata de limites da **dívida mobiliária dos Estados, DF e Municípios** (enquanto a dívida mobiliária **federal** está no `Art. 48, XIV`); `V, VII, VIII` cobrem crédito externo/interno e garantias. |
| **`CF/88 Arts. 70–71` (TCU no Ator 5)** | **AJUSTE PONTUAL** | Agrupar Judiciário e TCU no Ator 5 é didático, mas é obrigatório explicitar que **o TCU NÃO integra o Poder Judiciário** — é órgão de controle externo auxiliar do **Poder Legislativo (`Art. 71`)**, com autonomia administrativa própria. |
| **`LC 101/2000 (LRF)`, `Lei 4.595/1964`, `Lei 9.069/1995`, `Decreto 3.088/1999`, `Lei 13.988/2020`, `Lei 14.600/2023`** | **VERIFICADO** | Todas as competências legais (LRF, CMN com 3 assentos pela `Lei 14.600/2023`, Metas de Inflação, Transação Tributária PGFN) estão exatas. |
| **`LC 179/2021` (Autonomia BCB) & `Decreto 12.079/2024` (Meta Contínua) & `Res. CMN 5.091/2023`** | **VERIFICADO** | Mandatos fixos não coincidentes (`Art. 4º`), objetivo fundamental + secundários (`Art. 1º` e parágrafo único), exoneração via CMN + maioria absoluta do Senado (`Art. 5º, IV` e `§1º`), arguição semestral no Senado (`Art. 11`) e Meta Contínua `3,00% ± 1,50 p.p.` (6 meses fora da banda) estão **100% exatos**. |
| **`Lei 14.185/2021` (DVR) + `Res. BCB 129/2021`, `Com. 45.343/2026`, `Res. BCB 606/2026`** | **VERIFICADO** | Integralmente consistente com a curadoria e auditoria contábil do Estudo 11 (alinhamento estatístico da DBGG, neutralidade na DLSP e juros). |
| **`EC 95/2016`, `EC 103/2019`, `EC 105/2019`, `EC 106/2020`, `EC 109/2021`, `ECs 113–114/2021`, `EC 123/2022`, `EC 126/2022`, `LC 200/2023`, `EC 132/2023`, `LC 214/2025`** | **VERIFICADO** *(c/ complemento)* | Corretas. Ao mencionar orçamento impositivo (`Art. 166` e `166-A`), convém citar também **`EC 86/2015`** e **`EC 100/2019`** (emendas individuais e de bancada impositivas), e não apenas `EC 105/2019` (Emendas Pix). |
| **`EC 143/2026` (`PEC 26/2026`)** | **CONSISTENTE COM O CORPUS** *(c/ nota obrigatória)* | **Plenamente coerente com os Estudos `04` e `08` do portal** (promulgada em `11/12/2026` no histórico do projeto, com gatilho automático vinculado à alta anual da DBGG a partir de `2027`). **Ressalva editorial:** explicitar já no Sumário Executivo (e em `saidas/`) que se trata de norma **recém-promulgada em `dez/2026`**, sem histórico empírico realizado e **dependente de regulamentação por leis complementares em `2027`** (conforme o Parecer Crítico do Estudo 04). |

### 4.2 Equilíbrio entre Atores e Lacunas Estruturais Menores
- **Zero demonização e zero isenção indevida:** todos os 6 atores têm suas competências reais, limitações jurídicas e mitos de ambos os campos políticos desmontados com simetria exemplar.
- **Dois ajustes finos recomendados para a Matriz `10 Ações × 6 Atores`:**
  1. **Linha `A6` (Repressão Financeira):** corrigir o parêntese da coluna `Executivo` — hoje diz `B (vedação Art. 164 §1º)`. Como o `Art. 164 §1º` veda especificamente ao **BCB** conceder empréstimos ao Tesouro, o bloqueio do `Executivo` em `A6` deve constar como *"restrição legal/constitucional na relação com o BCB + custo político-reputacional de default doméstico"*, mantendo o `Art. 164 §1º` ancorado no `BCB` e no controle do `STF`.
  2. **Nota Federativa (Estados e Municípios):** embora o foco nos 6 Atores federais seja justificado, convém incluir um breve quadro sobre **Governos Estaduais e Municipais**, pois eles executam parcela majoritária do Investimento Público Amplo FGV (`E06`/`E07`), administram a educação básica (central para a `RP` e o paradoxo PISA/PTF do Estudo 06) e integram o Comitê Gestor do `IBS` (`EC 132/2023`).

---

## 5. "Advogado do Diabo" Obrigatório (*Steelmanning*: Melhor Objeção Ortodoxa vs. Melhor Objeção Heterodoxa)

Em cumprimento estrito à Seção 2 do [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md) e ao papel do Agente 3 ([`agentes/03_revisor_critico_editor.md`](../../agentes/03_revisor_critico_editor.md)), formulam-se abaixo as duas objeções técnicas mais fortes — em suas melhores versões acadêmicas — ao Estudo 12:

### 5.1 Qual seria a crítica mais forte de um economista ortodoxo / mainstream ao Estudo 12?

> *"O Estudo 12 merece reconhecimento por testar estacionariedade ($I(1)$), evitar atribuições partidárias e reconhecer o canal fiscal na curva longa (`E03`) e a ilusão do DVR (`E12`), mas **enfraquece indevidamente a centralidade da âncora fiscal intertemporal ao tratar correlações contemporâneas como prova contra o papel do fiscal nos juros e ao diluir responsabilidades igualmente entre 6 atores**.
>
> Primeiro, classificar `E02` (`Superávit Primário → Taxa Curta`) como **`Refutado/Nulo`** com base em regressões lineares contemporâneas (`N=24` anuais e `N=228` mensais) desconsidera a **teoria moderna de expectativas racionais e dominância fiscal** (Sargent & Wallace 1981; Blanchard 2004; Favero & Giavazzi 2005). Bancos centrais e mercados não reagem ao superávit primário *passado ou contemporâneo* — que é altamente pró-cíclico (`primario × pib_real: r = +0,694***`) —, mas à **solvência intertemporal esperada** de um orçamento com `91%` de despesas obrigatórias indexadas crescendo acima do PIB potencial. Em `2023–2026*`, mesmo com primário próximo de `-0,5%`, a economia operou em pleno emprego (`desocupação 5,5%`), com gasto real ainda acelerando (`+3,4%` a `+4,0%` em `2025–26`) e Focus desancorado em `5,47%`: exigir que o Copom corte a Selic nesse ambiente sem reforma dura das obrigatórias ignora a restrição de oferta.
>
> Segundo, manter **`inv_publico × fbkf`** entre os 6 elos 'robustos' quando a correlação em `Δ` entre investimento público e **privado** é estatisticamente zero (`r = -0,011, p = 0,956`), e nomear o resíduo econométrico de `+4,05 p.p.` como **`Arquitetura Financeira/Spread → Resíduo Brasil` (`E05`)**, induz a leitura confortável de que o juro alto brasileiro é um defeito bancário independente da credibilidade fiscal — quando, na realidade, baixa poupança doméstica, incerteza fiscal recorrente e crédito direcionado explicam boa parte desse prêmio (Bacha, Holland & Gonçalves; Segura-Ubiergo). Por fim, a matriz `10×10` do Bloco 1 omite indicadores estruturais de oferta (abertura comercial, complexidade tributária, segurança jurídica) e extrapola relações médias de `1996–2025`, sujeitas à **Crítica de Lucas** diante de uma verdadeira mudança de regime fiscal."*

### 5.2 Qual seria a crítica mais forte de um economista heterodoxo / pós-keynesiano / desenvolvimentista ao Estudo 12?

> *"O Estudo 12 avança de maneira rara no debate brasileiro ao confirmar empiricamente a moeda endógena (`E10`), a ineficácia de superávit isolado sobre a Selic (`E02`), o Efeito Bumerangue (`E04`) e o erro de desenho de tetos fiscais que esmagam obras (`E06`), mas **cai em uma falsa simetria institucional que oculta a assimetria real de poder da política monetária e naturaliza regras fiscais-monetárias historicamente contingentes**.
>
> Primeiro, colocar os 6 atores em pé de igualdade na conclusão de que 'ninguém resolve sozinho' escamoteia uma **assimetria brutal de velocidade e poder decisório**: um colegiado de 9 dirigentes do Copom — operando sob a `LC 179/2021` com peso estatístico **zero** para emprego/atividade (`φ_y ≈ 0`, Estudo 07) — define unilateralmente, a cada 45 dias, uma taxa básica que transfere instantaneamente `+0,539%` do PIB/ano em juros públicos (`8,99%` do PIB em `2026*`), derruba o investimento privado (`ΔJuroReal: β = -0,084***`) e leva a inadimplência ao recorde (`5,10%`). Em contraste, aprovar reformas tributárias ou de garantias exige construir coalizões em 594 cadeiras do Congresso. Equiparar esses dois graus de agência dilui a responsabilidade real pela trava de curto prazo da economia.
>
> Segundo, manter **`industria (% VA) × sm_real`** com selo **`Elo Robusto (Nível + Δ)`** é perigoso e tecnicamente enganoso: como a própria auditoria provou, o volume real da produção industrial tem correlação **nula (`r = +0,066, p = 0,732`)** com o salário mínimo real! A queda da participação nominal da indústria no VA reflete **doença holandesa, câmbio apreciado por juros extremos e preços relativos de serviços**, não 'custo salarial'. Do mesmo modo, avaliar o impacto do investimento público sobre o privado por correlações anuais contemporâneas (`Δ` sem defasagens nem desagregação setorial de infraestrutura/estatais) subestima o efeito estrutural de cadeias produtivas e compras públicas sobre o denominador $g$ e sobre a superação da restrição externa (`E08`).
>
> Terceiro, ao enquadrar `LC 179/2021`, `LC 200/2023`, `EC 143/2026` e a meta contínua de `3,0%` como 'regras constitucionais dadas do jogo' — e ao destacar a DBGG BCB como termômetro central no Bloco 3 apesar de `E12` demonstrar distorção estatística de quase 10 p.p. via compromissadas/DVR — o estudo estreita o horizonte democrático, desestimulando a discussão legítima sobre recalibrar a meta de inflação (`3,5%–4,0%`), criar regra de ouro para investimento público (`GND 4`), reformar a liquidez remunerada (LFTs/compromissadas) e tributar grandes patrimônios/dividendos."*

---

## 6. Recomendações Objetivas para a Edição Final em `saidas/`

Para liberar e maximizar o rigor da versão pública do Estudo 12 em `saidas/` (e eventuais atualizações no Portal MBC), recomendam-se as **6 ações objetivas** abaixo — ordenadas por prioridade:

1. **Corrigir as 4 micro-imprecisões factuais/de reporte:** atualizar `"11 das 14"` para **`"12 das 14"`** séries não estacionárias em nível no Bloco 1; incluir a **5ª OLS-HAC** (`d_juro_real → d_juros_nfsp`, explicando o ruído de `ΔIPCA`); corrigir a faixa contábil de `inv_publico/fbkf` para **`11,1%–23,0%`** (média `16,9%`); e harmonizar a recessão `2015–16` em **`-6,71%` (composto)** e o recorte `1994–95` vs. `1995–98`.
2. **Simetrizar os fatores externos nos 8 Marcos do Bloco 3:** adicionar uma coluna fixa **`Contexto Externo (US10Y + Commodities/Choques)`** para todos os 8 períodos (`1989–2026*`), registrando explicitamente as crises de `1995–98` e `1999–2002`, a queda de `-18,2%` nas commodities em `2014–2016`, o `US10Y` baixo em `2017–2019`, a guerra na Ucrânia em `2022` e os termos de troca recordes (`TTR 111,2`) lado a lado com o `Fed Alto` (`US10Y 4,23%`) em `2023–2026*`.
3. **Blindar os 2 pares sensíveis contra leitura causal indevida:** em `inv_publico × fbkf`, exibir em destaque o teste sem identidade contábil (`ΔInvPub × ΔInvPriv: r = -0,011, p = 0,956`; `β_priv = +0,079, p = 0,806`), esclarecendo que `β_fbkf = +1,079***` apenas rejeita *crowding-out total 1:1*; em `industria (% VA) × sm_real`, exibir o teste em volume físico real (`r = +0,066, p = 0,732`), atribuindo o sinal negativo em `% VA` à mudança de preços relativos/serviços.
4. **Reforçar a fronteira entre fato, incerteza e simulação em `E03`, `E05` e `E07`:** destacar que `E07` (`+0,65*`, `p = 0,0683`) é evidência **marginal a 10% pós-2008** (não consolidada a 5%); que `E03` combina 7 avançados e apenas 4 emergentes (`+0,76 p.p.*` nesses 4); e que em `E05` o `+4,05 p.p.` é um **resíduo empírico disputado** enquanto o `-23,6 p.p.` via `A7` é uma **simulação condicional**.
5. **Aplicar os 4 refinamentos constitucionais da Etapa 1:** explicitar que o **TCU** é órgão auxiliar do Poder Legislativo (`Arts. 70–71`), não do Judiciário; precisar `Art. 52, IX` (dívida mobiliária subnacional) vs. `Art. 48, XIV` (federal); incluir `EC 86/2015` e `EC 100/2019` junto à `EC 105/2019` e uma breve nota federativa sobre **Estados e Municípios**; ajustar o parêntese do `Executivo` na linha `A6`; e enquadrar a `EC 143/2026` explicitamente como emenda **recém-promulgada em `11/12/2026`**, com vigência prática e regulamentação dependentes de `2027`.
6. **Manter no texto final o quadro "O Que os Dados Provam / O Que Sugerem / O Que Permanece em Aberto":** incorporando o essencial das duas objeções (*steelmanning* ortodoxo e heterodoxo da Seção 5) para que o leitor cidadão compreenda não apenas *quem decide o quê*, mas *por que economistas sérios ainda divergem* sobre o peso relativo de cada instrumento.

---

**Conclusão do Gate do Agente 3:** Estudo 12 **`APROVADO COM RESSALVAS`** — apto para publicação em `saidas/` e integração ao Portal MBC mediante incorporação das 6 recomendações objetivas acima.
