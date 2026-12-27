# Estudo 09 — Parecer Crítico Formal, Auditoria Anti-Viés ("Advogado do Diabo") e Especificação Editorial

**Estudo Auditado:** Estudo 09 — *Pluralismo Teórico: MMT, Moeda Endógena, Financiamento vs. Poupança e Novas Teorias Macroeconômicas*  
**Documentos e Dados Auditados:**
- [`01_curadoria_mmt_e_heterodoxia.md`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/01_curadoria_mmt_e_heterodoxia.md) (Agente 1)
- [`02_analise_balancos_setoriais_financiamento.md`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/02_analise_balancos_setoriais_financiamento.md) (Agente 2)
- [`rodar_estudo09_balancos_financiamento.py`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_balancos_financiamento.py), [`resultados_estudo09.json`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json) e os 5 CSVs de resultados em `resultados/`
- Interface web a ser corrigida: [`saidas/simulador_web/index.html`](file:///c:/Users/reina/brasil_economia/saidas/simulador_web/index.html) e [`saidas/simulador_web/app.js`](file:///c:/Users/reina/brasil_economia/saidas/simulador_web/app.js)

**Responsável:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Data:** Dezembro/2026  
**Referência Normativa:** [`PROTOCOLO_METODOLOGICO.md`](file:///c:/Users/reina/brasil_economia/PROTOCOLO_METODOLOGICO.md)

---

## 1. Veredito Formal e Checklist do Protocolo Metodológico

### Veredito Formal: **APROVADO COM RESSALVAS**

O **Estudo 09** cumpre com alto rigor científico sua missão corretiva: **desmonta a "cilada neoclássica" e a atribuição imprecisa a Robert Solow (1956)** presentes na versão anterior da Aba 4 do simulador web, **sem cometer o erro simétrico** de transformar o projeto em peça panfletária de MMT ou de heterodoxia acrítica. Tanto a curadoria do Agente 1 quanto a modelagem contábil-econométrica do Agente 2 preservam a separação entre **identidade contábil**, **fato empírico observado** e **interpretação teórica condicional**, reportando honestamente resultados que tensionam teses ortodoxas *e* resultados que tensionam teses heterodoxas.

A aprovação é concedida **com ressalvas obrigatórias** (Seção 3) que devem acompanhar qualquer publicação derivada em `saidas/` — incluindo a correção de divergências pontuais de transcrição detectadas na auditoria da Tabela 2.1 frente ao CSV oficial `bloco2_moeda_endogena_brasil.csv`, a preservação explícita das limitações econométricas de persistência/amostra e o mapeamento integral de trade-offs de política econômica.

### Checklist de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`, Seção 5)

| # | Critério do Protocolo | Status | Auditoria Detalhada (Agente 3) |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **Aprovado** *(corrigido)* | Referências bibliográficas primárias verificadas em `01_curadoria` (Solow 1956, Lerner 1943, Keynes 1937, Kalecki 1954/71, Godley 1999, Godley & Lavoie 2007, Graziani 2003, Wray 2012/15, Mitchell-Wray-Watts 2019, Kelton 2020, Dalto-Deccache-Conceição 2020, Rezende 2009, Borio & Disyatat BIS 2011/15, McLeay et al. BoE 2014, Serrano 1995, Freitas & Serrano 2015, Thirlwall 1979, Bresser-Oreiro-Marconi 2014/15, Fritz-Paula-Prates 2017/18/24, Vernengo & Caldentey 2020, Sylla 2020/23, Mazzucato 2013/21, Dafermos et al. 2017/18). Séries oficiais de `dados/processed/` (IBGE, BCB, STN, WDI, PWT) conferem 100% com `resultados_estudo09.json`. **Correção aplicada pós-auditoria:** a divergência menor de transcrição na Tabela 2.1 (e `2013` na Tabela 1.3) de `02_analise` foi alinhada integralmente ao CSV oficial `bloco2_moeda_endogena_brasil.csv`. |
| **2** | **Simetria respeitada** | **Aprovado** | O estudo confronta 5 paradigmas teóricos (Fundos Emprestáveis/NK, Moeda Endógena/BoE-BIS, MMT/Godley, Supermultiplicador e Restrição Externa/Hierarquia Monetária) e reporta com franqueza resultados incômodos para ambos os lados (ex.: nulidade de aperto primário sobre FBKF, mas também nulidade de consumo corrente do governo, perda de significância de `GND 4` e crédito direcionado em `M5`, e sinal negativo de depreciação cambial real no curto prazo). O presente Parecer reforça a simetria com **Steelmanning Triplo** (Seção 2). |
| **3** | **Premissas explícitas** | **Aprovado** | Convenções de sinais da identidade de Godley, método de deflação independente do crédito (IPCA), especificação de defasagens `L1`, kernel Newey-West HAC, decomposição exata de Shapley/LMG e matriz de hipóteses testáveis estão integralmente declarados. |
| **4** | **Reprodutibilidade** | **Aprovado (100% SHA-256)** | Script [`rodar_estudo09_balancos_financiamento.py`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_balancos_financiamento.py) é 100% offline, determinístico (`SEED = 202509`), autossuficiente e documentado; **re-executado independentemente** via `C:\Users\reina\AppData\Local\Python\bin\python.exe` confirmando **paridade bit-a-bit (`SHA-256 match = True` nos 5 CSVs)**: `bloco1_godley` (`4E845516C8B2`), `bloco1_fases` (`75565CC93219`), `bloco2_moeda` (`FF91AEAA18F9`), `bloco3_granger` (`CE0060D01D52`) e `bloco4_horse_race` (`6B3C0D11B402`), com erro Godley = `0,00` e identidade WDI = `6,22e-15`. |
| **5** | **Limitações declaradas** | **Aprovado** | `02_analise` (Seção 5) declara corretamente que precedência temporal ≠ causalidade estrutural, sinaliza a não-estacionariedade ADF de crédito real YoY e juros nominais `Δ₄`, expõe o sinal espúrio de `US10Y`, distingue `compromissadas_m3` do estoque total BCB e exclui `2026*` de regressões anuais. Este parecer formaliza 6 ressalvas técnicas obrigatórias (Seção 3). |
| **6** | **Trade-offs mapeados** | **Aprovado c/ complementação** | A etapa 02 concentrou-se no diagnóstico empírico e na correção editorial; para fechamento completo do Critério 6 antes da publicação em `saidas/`, a Seção 3.7 deste Parecer incorpora a **Matriz de Trade-Offs de Política Econômica** comparando as prescrições de cada paradigma (benefícios esperados, custos, riscos e pré-condições). |

---

## 2. Steelmanning Triplo Rigoroso ("Advogado do Diabo")

Para blindar o projeto tanto contra a **cilada neoclássica** anterior quanto contra o risco oposto de adesão acrítica a uma única corrente heterodoxa, formulamos abaixo as **três melhores objeções técnicas possíveis** ao debate Poupança–Financiamento–Investimento e aos próprios achados do Estudo 09.

---

### (A) A Crítica Heterodoxa / MMT / Circuito Monetário Mais Forte
*Autores de referência: David Deccache, Fabiano Dalto & Daniel Conceição (2020); L. Randall Wray (2015); Stephanie Kelton (2020); Abba Lerner (1943); Wynne Godley & Marc Lavoie (2007); Augusto Graziani (2003); Fernando Cardim de Carvalho (2012); Claudio Borio & Piti Disyatat (BIS, 2011/2015); Michael McLeay, Amar Radia & Ryland Thomas (Bank of England, 2014); Franklin Serrano & Fabio Freitas (1995/2015).*

**Qual é o argumento mais forte desta matriz contra o viés anterior do site e contra a teoria dos fundos emprestáveis?**

1. **Erro categorial entre *Saving* (Contas Nacionais) e *Financing* (Criação de Poder de Compra):**
   Na economia monetária contemporânea, **poupança não financia investimento** — quem financia o gasto em capital físico é a **criação líquida de crédito bancário (*initial finance*)** ou o **gasto soberano em moeda própria**. Conforme demonstrado oficialmente pelo Bank of England (2014) e pelo BIS (2011, 2015), bancos comerciais não esperam receber depósitos de poupadores para emprestar: **empréstimos criam depósitos ex nihilo**, e o banco central acomoda reservas para defender sua meta de taxa de juros básica (no Brasil, a Selic). Os dados do Bloco 2 confirmam essa realidade operacional de forma contundente: entre `2002` e `2026*`, enquanto a Base Monetária caiu de `4,92%` para `3,24%` do PIB, o M4 saltou de `53,74%` para `119,53%` do PIB (`M4/Base` triplicou de `10,91x` para `36,92x`), sem nenhuma precedência estatística de $\Delta\text{Base}$ sobre $\Delta\text{M4}$ (`p = 0,398`) ou $\Delta\text{Crédito}$ (`p = 0,319`).
2. **A "Cilada Neoclássica" escondida na retórica da "despoupança pública":**
   Como alertou corretamente David Deccache, dizer que "o Brasil investe pouco porque o governo despoupa `-8,96%` do PIB e destrói a poupança nacional" reproduz intacta a estrutura causal dos fundos emprestáveis — mesmo quando o autor critica os juros altos. Pela contabilidade de **Balanços Setoriais de Godley** ($SF_{\text{priv}} \equiv -SF_{\text{pub}} - SF_{\text{ext}}$), o déficit nominal público **não subtrai ativos financeiros do setor privado**; ao contrário, é a fonte contábil da acumulação líquida de ativos financeiros privados (`+5,38%` PIB em `2025` e `+7,15%` PIB em `2026*`). Em economias com déficit em transações correntes (`-2,36%` a `-2,96%` PIB), perseguir superávit fiscal para "aumentar a poupança pública" obriga aritmeticamente o setor privado a reduzir seu superávit financeiro ou mergulhar em déficit/endividamento — derrubando a demanda efetiva, o acelerador de investimento (Supermultiplicador) e a própria arrecadação.
3. **O que o Bloco 3 e o Bloco 4 provam a favor desta crítica — e onde ela pressiona o próprio Estudo 09:**
   - A re-auditoria do Bloco 3 prova algebricamente que o teste `ΔS → ΔFBKF | ΔTC` no painel de 11 países (`F = 25,551`) é **matematicamente idêntico** ao teste do resíduo de estoques (`F = 25,551`). Ademais — **achado adicional desta auditoria no CSV oficial `bloco3_reauditoria_granger_11paises.csv`** —, no painel de 11 países, ao controlar por `ΔTC`, a precedência `ΔS → g_PIB` **desaparece completamente (`p = 0,2002`)**, enquanto o sentido keynesiano `ΔFBKF → ΔS` **passa a ser significante a 5%** (`p = 0,0143` controlado por `g_PIB`; `p = 0,0360` controlado por `g_PIB + ΔTC`, `β = +0,1607`)!
   - No Bloco 4 (`A2`), aperto primário puro (`d4_primario_L1`) tem efeito nulo/negativo sobre a FBKF (`-0,566, p = 0,327`), enquanto os dois maiores motores empíricos da FBKF no Brasil são justamente **Acelerador de Demanda (`36,4%` do $R^2$)** e **Crédito Livre Real + Juro Real (`28,5%`)**, com a conta de juros nominais (`-1,979, p = 0,0037`) operando como freio direto.
   - **Crítica heterodoxa residual ao próprio Estudo 09:** Um pesquisador MMT/Sraffiano rigoroso ainda apontaria duas limitações do Estudo 09: (i) o modelo econométrico do Bloco 4 ainda testa o gasto público apenas via `Consumo Gov` e a minúscula rubrica federal `GND 4` (`0,55%` PIB), deixando de fora investimentos de estatais (Petrobras/Eletrobras) e entes subnacionais, o que explica a perda de precisão de `GND 4` em `M5`; e (ii) o simulador web (Estudo 06) ainda preserva internamente o código `Modelo_A_SFC` com `poup_r_bonus` e `P2` baseado em aperto primário (`+1,85 p.p.` PIB) — exigindo aviso metodológico explícito na interface enquanto uma futura versão do simulador não refatora integralmente o fechamento SFC.

---

### (B) A Crítica Ortodoxa / Novo-Keynesiana Mais Forte
*Autores de referência: Robert M. Solow (1956, corretamente interpretado); Olivier Blanchard (2019, 2023); Kenneth Rogoff (2019); N. Gregory Mankiw (2020); Edmar Bacha, Samuel Pessôa, Marcos Lisboa & Fabio Giambiagi.*

**Qual é a objeção mais forte de um economista ortodoxo/novo-keynesiano moderno aos achados do Estudo 09?**

1. **Moeda endógena é trivialmente aceita pelo mainstream moderno — e NÃO elimina a restrição de recursos reais:**
   A macroeconomia Novo-Keynesiana contemporânea (Woodford, Galí, Blanchard, BCB, Fed) há décadas abandona o "multiplicador monetário fixo" ($M = m \cdot B$): o banco central fixa a taxa de juros básica (Regra de Taylor) e fornece reservas endogenamente. Logo, provar no Bloco 2 que `M4/Base` triplicou (`10,9x → 36,9x`) refuta um livro-texto desatualizado dos anos 1970, mas **não invalida** o núcleo da restrição macroeconômica moderna. Quando a economia opera próxima do pleno emprego — exatamente o caso brasileiro de `2024–2026*`, com taxa de desemprego nas mínimas históricas (`5,1%–5,9%`) e IPCA acima da meta (`4,26%–4,63%`) —, o limite vinculante não é "falta de cédulas de reais", mas **escassez de recursos reais** (trabalho qualificado, capacidade instalada, energia, logística). Em pleno emprego, a identidade real $Y = C + I + G + (X - M)$ impõe um **trade-off intertemporal inescapável**: expandir consumo corrente (público ou privado) comprime os recursos físicos disponíveis para a FBKF ou derruba o saldo externo, gerando inflação de demanda. É nesse sentido *real* — e não monetário-bancário — que Solow (1956) e os economistas mainstream falam em elevar a poupança real (alocação intertemporal de recursos) para atingir um maior estoque de capital por trabalhador ($k^*$).
2. **A taxa de juros não é "arbitrária" em uma economia com memória inflacionária e dívida indexada à Selic:**
   Um economista Novo-Keynesiano (Blanchard, Rogoff, Mankiw, Bacha/Pessôa) objetaria que o Bloco 4 do Estudo 09 **confirma parcialmente a visão ortodoxa por uma via indireta**: o preditor negativo mais robusto em **todas** as especificações — inclusive o **único estatisticamente significante a 5% na rigorosa especificação estacionária `QoQ` (`Spec F`, `-0,855, p = 0,0179`)** — é justamente o **juro real** (somado à conta de juros nominais em `A2`, `-1,979, p = 0,0037`). Porém, a regressão em forma reduzida do Bloco 4 **não responde** *por que* o juro real brasileiro está em `9,6%–9,7%` e a conta de juros atingiu `8,99%` do PIB com a DBGG saltando a `83,7%` PIB em `2026*`. Na leitura ortodoxa mais forte, o juro real neutro ($r^*$) e a curva longa sobem **justamente** porque déficits nominais crônicos (`-8,3%` a `-9,5%` PIB), despesas obrigatórias rígidas (`91%` do orçamento federal) e desconfiança fiscal desancoram as expectativas de inflação e elevam o prêmio de risco soberano. Tentar derrubar a Selic "na canetada" sem âncora fiscal crível, nessa visão, depreciaria o câmbio, dispararia o IPCA e elevaria ainda mais os juros longos (crowding-out financeiro via expectativas).
3. **Limites de identificação no Horse Race (Bloco 4) e resultados incômodos para o intervencionismo fiscal:**
   - **Endogeneidade de expectativas no crédito livre:** O fato de `Crédito Livre Real (L1)` (`β_std = +0,560, p < 0,0001`) e `PIB (L1)` (`β_std = +0,445, p = 0,002`) dominarem `M5` não prova que "basta empurrar demanda ou crédito para criar investimento": em modelos com expectativas racionais (*forward-looking*), empresas contratam crédito bancário em $t-1$ **porque** já identificaram projetos rentáveis e um ambiente de negócios/confiança favorável para investir em $t$. Além disso, a série `dln_cred_livre_yoy` falha no teste ADF (`-1,556`), e na especificação limpa `QoQ` (`Spec F`) o crédito livre perde totalmente significância estatística (`p = 0,289`)!
   - **Desempenho fraco das alavancas fiscais heterodoxas no Bloco 4:** O consumo corrente do governo nunca ajuda a FBKF (`-0,257, p = 0,289` em `M5`; negativo a 10% em `M1`, `p = 0,059`); o crédito direcionado (BNDES/subsidiado) não tem efeito estatisticamente significativo em `M5` (`+0,080, p = 0,451`; negativo em `Spec B` e `E`); e o investimento público `GND 4` perde significância assim que se controla por PIB e crédito (`p = 0,933`). Para um ortodoxo (Bacha, Pessôa, Lisboa), isso demonstra que **qualidade da alocação, reforma tributária, segurança jurídica, redução de spreads e consolidação fiscal crível** são muito mais eficazes do que expansão de gasto corrente ou crédito subsidiado.

---

### (C) A Crítica Intra-Heterodoxa Mais Forte — Restrição Externa e Hierarquia Monetária na Periferia
*Autores de referência: Matías Vernengo & Esteban Pérez Caldentey (2020); Ndongo Samba Sylla (2020, 2023); Barbara Fritz, Luiz Fernando de Paula & Daniela M. Prates (2017, 2018, 2024); A. P. Thirlwall (1979); Luiz Carlos Bresser-Pereira, José Luis Oreiro & Nelson Marconi (2014, 2015).*

**Qual é a crítica mais incisiva vinda de *dentro* do próprio campo heterodoxo contra aplicações simplificadas da MMT em países periféricos — e como os dados do Estudo 09 a confirmam?**

1. **Soberania monetária em reais NÃO equivale a soberania em divisas internacionais:**
   Embora o Brasil emita moeda fiduciária soberana (logo, não sofra risco técnico de insolvência involuntária em reais), o **Real ocupa uma posição subordinada na hierarquia monetária internacional** (Fritz, Paula & Prates 2018, 2024). Diferentemente do Dólar (emissor de reserva global que sustenta déficits em conta corrente crônicos de `-2,85%` PIB sem fuga estrutural de capitais), economias periféricas precisam oferecer um **prêmio de liquidez/juros** maior para reter portfólios em moeda local em momentos de aversão global ao risco. Como enfatizam Vernengo & Pérez Caldentey (2020) e Ndongo Samba Sylla (2020, 2023), na periferia **o teto vinculante ao crescimento e à expansão fiscal quase sempre aparece primeiro no Balanço de Pagamentos e na taxa de câmbio (repasse inflacionário)** — muito antes do pleno emprego de recursos domésticos.
2. **A prova empírica contundente no próprio Bloco 1 do Estudo 09 (`2010–2013`):**
   Os Balanços Setoriais de Godley calculados no Bloco 1 trazem um alerta empírico que nenhuma versão ingênua da MMT pode ignorar: **o único ciclo recente em que a taxa de investimento brasileira ultrapassou `20,5%` do PIB (`2010–2013`: `20,53%`, `20,61%`, `20,72%` e `20,91%`) gerou imediatamente déficits elevados em transações correntes de `-3,20%` a `-3,92%` do PIB (chegando a `-4,50%` PIB em `2014`)**, acompanhados de déficits financeiros privados consecutivos (`SF_priv` entre `-0,62%` e `-1,51%` PIB). Mais ainda: na retomada de `2024–2025`, mesmo com `FBKF` modesta (`16,91%` e `16,68%` PIB), o déficit em transações correntes já voltou a **`-2,99%` e `-2,96%` PIB** (`-2,36%` em `2026*`).
3. **Evidência adicional nos Blocos 3 e 4 do Estudo 09:**
   - No Bloco 3, o famoso sinal negativo de `g_PIB → ΔS` no Brasil (`-0,2300, p = 0,0294`) **desaparece ao controlar por `ΔTC` e `Termos de Troca` (`p = 0,1960`)**: isso mostra que booms de crescimento no Brasil vazam rapidamente para importações (alta elasticidade-renda das importações $\pi$ na **Lei de Thirlwall**), ampliando o déficit externo e reduzindo a poupança doméstica ex-post.
   - No Bloco 4 (`M4`), a restrição externa responde por **`19,4%` do $R^2$** na especificação principal (`25,6%` em `Spec D`, `Δ4 FBKF/PIB`, superando o bloco fiscal e o acelerador!). E o sinal negativo a 10% da depreciação real do câmbio (`dln_reer_yoy_L1 = -0,259, p = 0,062` em `A`; `-0,171, p = 0,093` em `F`) expõe o **dilema estrutural da periferia desindustrializada**: como o Brasil depende de máquinas, insumos químicos e bens de capital importados, depreciações cambiais encarecem a FBKF no curto prazo (efeito Díaz-Alejandro), dificultando a saída novo-desenvolvimentista pura via desvalorização cambial sem política industrial e tecnológica que reduza $\pi$ e eleve a complexidade das exportações ($x$).

---

## 3. Ressalvas Técnicas Obrigatórias (Auditoria Econométrica, Contábil e Editorial)

Nenhuma divulgação ou visualização derivada do Estudo 09 poderá omitir as **7 ressalvas técnicas** abaixo:

### 3.1 Identidades Contábeis de Godley Não São Causalidade
A equação $SF_{\text{pub}} + SF_{\text{ext}} + SF_{\text{priv}} \equiv 0$ é uma **tautologia contábil ex-post** (erro = `0,00` por construção). Ela é poderosa como *filtro de consistência* — pois desmente erros lógicos como afirmar que "o déficit público subtrai riqueza financeira do setor privado" ou que "é possível fazer superávit público e superávit privado simultaneamente sob déficit externo" —, mas **não determina por si só a direção causal** nem a resposta comportamental de preços, câmbio ou investimento. A correlação anual positiva `FBKF` vs. `SF_pub` (`r = +0,611`) e negativa `FBKF` vs. `SF_priv` (`r = -0,775`) reflete regimes históricos e endogeneidade cíclica, não uma lei mecânica unilateral.

### 3.2 Persistência ADF em Séries `YoY` (`Δ₄`) vs. Robustez `QoQ` (`Spec F`)
Nos testes ADF prévios do Bloco 4, três variáveis-chave em variação interanual (`Δ₄`) **não rejeitam raiz unitária** na janela disponível: `dln_cred_livre_yoy` (`ADF = -1,556`, CV 5% `-2,905`), `dln_cred_dir_yoy` (`-2,023`) e `d4_juros_nom` (`-2,270`), além de `dln_fbkf_yoy` (`-2,786`) e `dln_pib_yoy` (`-2,742`) serem apenas limítrofes (estacionárias a 10%, não a 5%, devido à sobreposição de 4 trimestres). Embora os erros-padrão Newey-West HAC (`maxlags = 4`) mitiguem a autocorrelação residual, a inferência em `Δ₄` pode superestimar a precisão estatística do crédito livre. Na especificação rigorosamente estacionária na margem (`Spec F`, `QoQ`, onde `dln_fbkf_qoq` tem `ADF = -8,302***` e `d1_cred_livre_real` tem `ADF = -2,973**`), o $R^2_{\text{adj}}$ cai de `0,760` para `0,197` e o **único preditor individual significante a 5% em `M5` é o juro real (`-0,855, p = 0,0179`)**, embora o bloco `M2` (Financiamento/Crédito & Juros) mantenha liderança na decomposição de Shapley (`28,85%`, Wald-F `p = 0,0083`). Logo, a conclusão correta deve enfatizar o **conjunto do canal financeiro (juro real + crédito)** e nunca supervender a magnitude pontual de `dln_cred_livre_yoy` como elasticidade causal estrutural.

### 3.3 Amostra Trimestral Curta (`T = 67`) e Um Único Grande Ciclo Estrutural
A especificação principal `A` (`2010Q1–2026Q3`, `T = 67`, `13` regressores em `M5` $\implies$ `53` graus de liberdade) cobre essencialmente **um único superciclo macroeconômico longo** marcado por quebras estruturais severas: fim do boom de commodities (`2014`), recessão fiscal-política (`2015–2016`), reforma do BNDES/TLP (`2017–2018`), pandemia (`2020`) e ciclo de Selic a `13,75%–15%` (`2022–2026*`). Regressões OLS-HAC lineares com parâmetros constantes não capturam mudanças de regime nem efeitos não lineares (ex.: diferença entre estímulo fiscal com ociosidade elevada vs. pleno emprego). Além disso, variáveis defasadas em `t-1` continuam sujeitas a **causalidade reversa via expectativas** (como ilustra o coeficiente positivo espúrio de `d4_us10y_L1 = +3,28, p = 0,0023`).

### 3.4 Separação Estrita entre `compromissadas_m3` e Estoque Total de Compromissadas do BCB
No Bloco 2, a série `compromissadas_m3_pct_pib` (variando entre `0,75%` e `3,36%` do PIB) mede **exclusivamente** as operações compromissadas com títulos privados / setor não financeiro que compõem o agregado M3 — **não** devendo jamais ser confundida na comunicação pública com o **estoque total de operações compromissadas do Banco Central com títulos públicos federais** usadas no gerenciamento diário de liquidez (que historicamente atingiu `12%–20%` do PIB e integra a contabilidade da DBGG).

### 3.5 Divergência Menor de Transcrição na Tabela 2.1 vs. CSV Oficial (`bloco2_moeda_endogena_brasil.csv`) — **CORRIGIDA**
A auditoria direta dos CSVs contra o texto original de `02_analise_balancos_setoriais_financiamento.md` detectou pequenas discrepâncias de transcrição nas colunas `Crédito Livre (% PIB)` e `Crédito Direcionado (% PIB)` da **Tabela 2.1** (além de `0,01 p.p.` em `Crédito Total 2013` na Tabela 1.3), **já corrigidas integralmente em `02_analise_balancos_setoriais_financiamento.md`**:

| Ano | `02_analise` Tab. 2.1 (Total / Livre / Dir.) | CSV Oficial `bloco2_moeda_endogena_brasil.csv` (Total / Livre / Dir.) | Impacto nas Conclusões |
| :-: | :---: | :---: | :--- |
| `2007` | `34,70 / 23,37 / 11,33` | **`34,70 / 23,07 / 11,63`** | Nulo (`Total`, `M4/Base`, correlações e regressões intactos) |
| `2010` | `44,08 / 28,11 / 15,97` | **`44,08 / 27,17 / 16,91`** | Nulo |
| `2015` | `53,85 / 27,25 / 26,60` | **`53,85 / 27,38 / 26,46`** | Nulo |
| `2019` | `47,09 / 26,95 / 20,14` | **`47,04 / 27,21 / 19,83`** | Nulo |
| `2020` | `52,85 / 30,27 / 22,58` | **`52,85 / 30,45 / 22,39`** | Nulo |
| `2023` | `53,09 / 31,26 / 21,83` | **`53,05 / 31,02 / 22,03`** | Nulo |
| `2025` e `2026*` | `56,03 / 32,17 / 23,86` e `55,51 / 31,18 / 24,33` | **Idêntico (`100%` conferido)** | Exato |

**Regra editorial obrigatória:** Ao publicar dados do Estudo 09 em `saidas/simulador_web/` ou artigos, extrair sempre diretamente de `resultados_estudo09.json` e dos CSVs oficiais (jamais transcrever manualmente da Tabela 2.1).

### 3.6 Achado Adicional de Auditoria no Bloco 3 (`bloco3_reauditoria_granger_11paises.csv`)
O relatório `02_analise` omitiu no texto principal dois resultados relevantes presentes no próprio CSV `bloco3_reauditoria_granger_11paises.csv` que reforçam a correção do card da Aba 4:
1. No painel de 11 países, o resultado bivariado `ΔS → g_PIB (p = 0,0113)` exibido no site anterior **perde completamente significância estatística ao controlar por `ΔTC`** (`F = 1,648, p = 0,2002` no lag 1; `p = 0,3653` no lag 2; `p = 0,3678` no lag 3).
2. Inversamente, o resultado `ΔFBKF → ΔS`, que parecia nulo no bivariado (`p = 0,1667`), **torna-se estatisticamente significante a 5% com sinal positivo ao controlar por `g_PIB` (`F = 6,062, p = 0,0143, β = +0,1454`) e por `g_PIB + ΔTC` (`F = 4,434, p = 0,0360, β = +0,1607`)**. Isso reforça que o card binário anterior distorcia o próprio painel internacional!

### 3.7 Matriz de Trade-Offs de Política Econômica (Cumprimento do Critério 6 do Protocolo)

| Estratégia / Proposta de Política | Escola Associada | Benefícios Esperados | Custos e Riscos de Implementação | Pré-Condições de Sucesso |
| :--- | :--- | :--- | :--- | :--- |
| **1. Aperto Primário Rápido ("Criar Poupança Pública")** | Ortodoxia / Fundos Emprestáveis | Sinalização fiscal, potencial redução de prêmio de risco e queda gradual de $r^*$ se houver credibilidade plena | **Custo imediato sobre FBKF e PIB** (no Bloco 4 `A2`, aperto primário tem sinal negativo `-0,566`, n.s.); em contexto de déficit externo (`-2,4%` a `-3%` PIB), comprime o saldo financeiro privado (Godley) e tende a cortar `GND 4` | Corte concentrado em renúncias ineficientes/privilégios (e não em `GND 4`), acompanhado de queda rápida da Selic e do spread bancário |
| **2. Expansão Fiscal Funcional & Investimento Público (`GND 4` / Missões)** | MMT / Supermultiplicador / Mazzucato | Ativa o acelerador de demanda (`36,4%` do $R^2$ da FBKF), gera *crowding-in* de infraestrutura e eleva capacidade produtiva de longo prazo | **Risco inflacionário e cambial em pleno emprego** (desemprego `~5,5%` em `2026*`); risco de aumento de déficit em transações correntes (`-3%` a `-4,5%` como em `2010–2014`) e alta do juro longo se expectativas desancorarem | Existência de ociosidade produtiva ou direcionamento estrito a gargalos de oferta/logística/energia que elevem a produtividade e as exportações |
| **3. Reforma do Crédito, Queda de Spread e Reversão do Juro Real** | Moeda Endógena / BoE-BIS / Convergência Plural | Ataca diretamente os preditores mais robustos da FBKF no Bloco 4 (`Crédito Livre`, `Juro Real` e redução da conta de juros de `8,99%` PIB), destravando investimento privado sem arrochar consumo | Resistência de bancos/setores beneficiários de spreads altos; risco de bolhas de crédito/inadimplência (exige regulação macroprudencial) e risco cambial se a Selic cair abaixo do prêmio de liquidez global | Coordenação monetário-fiscal crível, agenda pró-concorrência/garantias no crédito, regulação macroprudencial ativa e colchão elevado de reservas |
| **4. Câmbio Competitivo + Política Industrial / Complexidade** | Novo Desenvolvimentismo / Thirlwall / Periferia | Alivia a restrição externa no médio/longo prazo (eleva $x/\pi$), reduz dependência de commodities e permite sustentar `FBKF > 20%` sem crises de balanço de pagamentos | **Efeito contracionista de curto prazo sobre a FBKF** (encarecimento de máquinas importadas: `dln_reer = -0,259, p = 0,062`) e repasse inflacionário temporário ao IPCA, reduzindo salário real no curto prazo | Combinação com crédito de longo prazo para bens de capital, neutralização de choques de alimentos/energia e seleção rigorosa com metas de exportação/PTF |

---

## 4. Especificação Editorial Cirúrgica para o Site (`saidas/simulador_web/`)

As alterações abaixo corrigem cirurgicamente a "cilada neoclássica" e o rótulo equivocado de Solow na **Aba 4** (`index.html` e `app.js`), preservando a clareza cidadã e o pluralismo rigoroso do projeto.

### 4.1 Substituição Integral do Card `#e06-granger-card` em `saidas/simulador_web/app.js`

Substituir integralmente a função `renderE06GrangerCard()` (atualmente nas linhas `3142–3163` de `saidas/simulador_web/app.js`) pelo bloco abaixo — 100% neutro, auditado pelos Blocos 1–4 do Estudo 09 e livre da atribuição incorreta a Solow (1956):

```javascript
  function renderE06GrangerCard() {
    document.getElementById("e06-granger-card").innerHTML = `
      <span class="badge badge-indigo">Re-auditoria · Estudo 09 (11 Países &amp; Brasil)</span>
      <h4 style="margin:.55rem 0 .4rem;font-family:var(--font-serif)">Poupança Prévia ou Financiamento &amp; Demanda? O que os Dados Realmente Mostram</h4>
      <p style="font-size:.82rem;color:#3a4650;margin:0 0 .6rem">
        <strong>Nota de rigor (Estudo 09):</strong> a tese de que "poupança prévia financia investimento" é dos <em>Fundos Emprestáveis</em> — e <strong>não</strong> de Solow (1956), que modela efeitos <em>reais de nível</em> sem moeda nem bancos. Re-auditamos o teste de Granger (1992–2025) e o cruzamos com os motores trimestrais da FBKF no Brasil (<code>2010Q1–2026Q3</code>):
      </p>
      <div class="case-stats" style="background:var(--bg);padding:.75rem;border-radius:8px;border:1px solid var(--border)">
        <div><span>Brasil Isolado (IBGE / WDI):</span><br/><strong style="color:${COLORS.coral}">Δ Poupança → Δ FBKF é NULO (p = 0,869 / 0,187)</strong></div>
        <div><span>Painel 11 Países (ctrl. ΔTC):</span><br/><strong style="color:${COLORS.teal}">ΔS → PIB some (p = 0,200); ΔFBKF → ΔS vira + (p = 0,036*)</strong></div>
        <div><span>Identidade Contábil (11p):</span><br/><strong>ΔS → ΔFBKF | ΔTC (F=25,6) = ΔEstoques (F=25,6)</strong></div>
        <div><span>Horse Race FBKF Brasil (M5):</span><br/><strong style="color:${COLORS.emerald}">Demanda (36,4%) + Crédito/Juros (28,5%) lideram</strong></div>
      </div>
      <p style="font-size:.80rem;color:#3a4650;margin:.6rem 0 0">
        <strong>Síntese plural:</strong> no Brasil, <em>poupança prévia</em> não precede investimento, e aperto primário puro não elevou a FBKF (<code>p = 0,327</code>). Já <strong>juros nominais/reais altos</strong> (<code>p = 0,004</code>), <strong>crédito livre</strong> e <strong>demanda</strong> dominam o ciclo. <em>Contrapontos:</em> em pleno emprego, recursos reais e expectativas ainda limitam o gasto (visão NK), e booms de FBKF acima de 20% (<code>2010–2013</code>) geraram déficits externos de <code>3,2%–3,9%</code> PIB (restrição externa).
      </p>
    `;
  }
```

### 4.2 Correções Cirúrgicas de Texto na Aba 4 (`saidas/simulador_web/index.html` e `app.js`)

| Local Exato | Texto Atual (com viés / cilada neoclássica) | Texto Revisado (100% Neutro, Rigoroso e Plural) |
| :--- | :--- | :--- |
| **`index.html`, linha 1152** *(Resumo 3 Pontos — Visão Cidadã, ponto 2)* | `Poupança baixa não é culpa de consumo popular excessivo: famílias e empresas poupam 23,6% do PIB, mas o governo despoupa -8,96% por causa da conta de juros.` | `Por que o Brasil investe pouco? Não é por "falta de sacrifício" no consumo popular: os juros públicos (8,99% do PIB) inflaram o saldo financeiro privado (+7,15% PIB em 2026*) enquanto encareceram o crédito produtivo e travaram a FBKF em 16,2% PIB.` |
| **`index.html`, linha 1163** *(Contexto Técnico — Modo Técnico, item 2)* | `2. Poupança não significa apertar o cinto do consumo popular: na decomposição Poupança Pública vs. Privada (?), vemos que o setor privado brasileiro poupa 23,6% do PIB — mas o governo despoupa -8,96% por causa dos juros, derrubando a poupança total a 14,65%. Arrochar o consumo dos mais pobres gera o Paradoxo da Parcimônia (?).` | `2. Poupança contábil vs. Financiamento do Investimento: na decomposição de Contas Nacionais (Poupança Pública vs. Privada), o déficit nominal público (-9,51% PIB em 2026*, dos quais 8,99% são juros) reduz a poupança agregada contábil a 14,65% PIB. Pela ótica dos Balanços Setoriais (Wynne Godley) e da Moeda Endógena (BoE/BIS), porém, o déficit público não "destrói" fundos financeiros privados — ele gera superávit financeiro privado (+7,15% PIB). O gargalo central é que juros reais extremos redirecionam renda para aplicações financeiras em vez de crédito produtivo e FBKF; e arrochar o consumo popular dispara o Paradoxo da Parcimônia.` |
| **`index.html`, linhas 1203–1205 e 1212** *(Subseção 2: Título, subtítulo e takeaway)* | Título: `2. Poupança no Brasil: Espelho Contábil & Paradoxo da Parcimônia`<br>Sub: `A poupança pública despencou de -1,55% para -8,96% PIB junto à conta de juros (8,99%), enquanto a privada "inflou" a 23,6% sem virar FBKF.`<br>Takeaway: `A poupança do país cai porque o governo despoupa quase 9% do PIB em juros — arrochar o consumo popular piora tudo (Paradoxo da Parcimônia).` | Título: `2. Poupança Contábil, Financiamento & Balanços Setoriais no Brasil`<br>Sub: `Contabilmente, os juros públicos (8,99% PIB) derrubam a poupança pública a -8,96% e inflacionam a acumulação financeira privada (+7,15% PIB em Godley) sem virar máquinas (FBKF = 16,2%).`<br>Takeaway: `Juros altos criam um paradoxo: geram superávit financeiro rentista no setor privado enquanto encarecem o crédito e travam o investimento real — e arrochar o consumo popular piora tudo.` |
| **`index.html`, linha 1270** *(Conclusões Aba 4 — Onde Há Convergência)* | `Arrochar o consumo popular (P1) fracassa em ambas as escolas (Paradoxo da Parcimônia); estancar a despoupança pública (baixando juros) + reinvestimento produtivo (P2) leva a poupança e a FBKF a ~20% PIB com forte ganho social.` | `Arrochar o consumo popular (P1) fracassa em todas as escolas (Paradoxo da Parcimônia), e reduzir juros reais + spreads bancários destrava a FBKF. Ressalva metodológica (Estudo 09): no Estudo 06, o cenário P2 combinou queda de juros/spread e obras com aperto primário (+1,85 p.p.); a re-auditoria empírica (2010–2026) mostra que o motor real do investimento é a queda dos juros + crédito + demanda, e não o aperto primário isolado (p = 0,327).` |
| **`app.js`, linhas 3106 e 3124** *(Subtítulos dinâmicos em `renderE06Poup`)* | `...P2 leva Poupança Bruta e FBKF a ~20% PIB em ambas as escolas!` | `Simulação 2036 (Estudo 06): P1 (arrocho popular) gera Paradoxo da Parcimônia; P2 combina queda de juros/spread + obras + ajuste primário — ver ressalva do Estudo 09 sobre o papel de juros/crédito vs. aperto primário.` |
| **`app.js`, linhas 409–415** *(Glossário existente: `Poupança Pública vs. Poupança Privada`)* | `debate: "Juros altos criam uma ilusão contábil: inflam a poupança financeira privada de detentores de títulos públicos enquanto destroem a poupança pública e travam a FBKF física."` | `debate: "Na visão de fundos emprestáveis/NK, a despoupança pública pressiona juros e recursos reais em pleno emprego. Na visão de Balanços Setoriais (Godley/MMT/BoE), déficits públicos não destroem fundos privados — criam ativos financeiros privados; o travamento da FBKF vem dos juros altos, do custo do crédito e da restrição externa."` |

> **Recomendação editorial adicional (Evolução da Interface):** Sempre que viável na próxima atualização do painel web, adicionar uma sub-aba ou seção dedicada ao **Estudo 09** com os 3 gráficos nativos gerados em `resultados_estudo09.json`: (1) **Balanços Setoriais de Wynne Godley (`2002–2026*`)** destacando `2010–2013` vs. `2023–2026*`; (2) **Moeda Endógena (`Base/PIB` vs. `M4/PIB` e `M4/Base: 10,9x → 36,9x`)**; e (3) **Placar Shapley dos 4 Motores da FBKF (`Demanda 36,4%`, `Crédito/Juros 28,5%`, `Externo 19,4%`, `Fiscal 15,7%`)**.

---

### 4.3 Os 6 Novos Termos Prontos para o Glossário (`saidas/simulador_web/app.js`)

Os 6 verbetes abaixo seguem **exatamente** o esquema JSON/JS de `GLOSSARY` em `saidas/simulador_web/app.js` (`termo`, `cat`, `oquee`, `exemplo`, `debate`), utilizando exclusivamente categorias já existentes no filtro do simulador (`"Modelos & Estatística"`, `"Fiscal & Dívida"`, `"Juros & Moeda"`, `"Crescimento & Indústria"`) e respeitando 100% a simetria ortodoxia vs. heterodoxia + periferia:

```javascript
    {
      termo: "MMT (Teoria Monetária Moderna)",
      cat: "Modelos & Estatística",
      oquee: "Corrente macroeconômica (Lerner, Wray, Kelton, Dalto/Deccache) segundo a qual um Estado emissor de moeda fiduciária soberana não enfrenta risco técnico de insolvência na própria moeda; impostos e títulos regulam a demanda e os juros, não 'financiam' o gasto prévio.",
      exemplo: "No Brasil, o Tesouro gasta em reais via Conta Única e o BCB administra reservas para sustentar a Selic — logo, o limite real do gasto público não é 'falta de reais', mas capacidade produtiva, inflação e divisas estrangeiras.",
      debate: "Ortodoxos (Blanchard/Rogoff/Mankiw) alertam para inflação em pleno emprego, expectativas e prêmio de risco; críticos intra-heterodoxos (Vernengo/Fritz) destacam que na periferia a restrição externa (dólares) bate antes do pleno emprego.",
    },
    {
      termo: "Balanços Setoriais (Wynne Godley)",
      cat: "Fiscal & Dívida",
      oquee: "Identidade contábil exata da macroeconomia SFC: a soma dos saldos financeiros líquidos do Setor Público, do Setor Privado e do Resto do Mundo é sempre zero (SF_pub + SF_priv + SF_ext ≡ 0).",
      exemplo: "No Brasil em 2026*, o déficit público (-9,51% PIB) menos o déficit externo (-2,36% PIB) gerou superávit financeiro privado de +7,15% PIB. Já no auge da FBKF (2010–2013, >20,5% PIB), o setor privado operou em déficit financeiro (-0,6% a -1,5% PIB).",
      debate: "Refuta o mito de que déficit público 'destrói' riqueza financeira privada, mas por ser uma identidade contábil ex-post não define sozinha a causalidade nem elimina riscos inflacionários ou de balanço de pagamentos.",
    },
    {
      termo: "Moeda Endógena (Empréstimos Criam Depósitos)",
      cat: "Juros & Moeda",
      oquee: "Princípio operacional confirmado pelo Bank of England (2014) e pelo BIS (2015): bancos comerciais não esperam captar poupança prévia nem reservas para emprestar — ao conceder um empréstimo, criam simultaneamente um novo depósito bancário.",
      exemplo: "No Brasil (2002–2026*), a Base Monetária caiu de 4,92% para 3,24% PIB enquanto o M4 saltou de 53,7% para 119,5% PIB (razão M4/Base triplicou de 10,9x para 36,9x), sem precedência estatística da Base sobre M4 ou Crédito.",
      debate: "Hoje há amplo consenso operacional de que o 'multiplicador monetário fixo' não existe; o debate real deslocou-se para o custo do crédito (Selic e spread de ~21 p.p.) e os limites de recursos reais e inflação.",
    },
    {
      termo: "Finance vs. Funding (Keynes)",
      cat: "Juros & Moeda",
      oquee: "Distinção de Keynes (1937) e do BIS (Borio & Disyatat): 'Finance' é o crédito de curto prazo que viabiliza iniciar o investimento ANTES de existir renda adicional; 'Funding' é a consolidação posterior dessa dívida em prazos longos com a poupança gerada depois.",
      exemplo: "No Estudo 09 (2010–2026), o volume de crédito livre real e o juro real explicam 28,5%–32,4% da variação da FBKF brasileira, enquanto a taxa de poupança prévia (IBGE) tem efeito estatisticamente nulo (p = 0,869).",
      debate: "Explica por que elevar a poupança cortando consumo não cria investimento automaticamente; por outro lado, economias com mercado de capitais curto e juros altos sofrem gargalos de funding para obras de longa maturação.",
    },
    {
      termo: "Supermultiplicador Sraffiano",
      cat: "Crescimento & Indústria",
      oquee: "Teoria heterodoxa de crescimento (Serrano 1995; Freitas & Serrano 2015) na qual a expansão de longo prazo é liderada por gastos autônomos que não criam capacidade (gasto público, exportações, crédito), enquanto a FBKF privada é induzida pelo ajuste da capacidade à demanda.",
      exemplo: "No Horse Race do Estudo 09 (2010–2026), o bloco Acelerador/Demanda liderou o poder explicativo da FBKF brasileira (36,4% do R² na amostra principal e 52,1% em 2004–2026).",
      debate: "Explica bem ciclos de desaceleração pós-austeridade (2011–2016), mas encontra tensão no Brasil quando o consumo corrente do governo não puxa FBKF diretamente e quando booms de demanda vazam rapidamente para importações.",
    },
    {
      termo: "Hierarquia Monetária Internacional & Restrição Externa",
      cat: "Juros & Moeda",
      oquee: "Conceito estruturalista/pós-keynesiano (Thirlwall; Fritz, Paula & Prates; Vernengo) que ordena as moedas pelo seu grau de aceitação e liquidez global: moedas periféricas como o Real sofrem maior volatilidade cambial e limite do balanço de pagamentos do que o Dólar ou o Euro.",
      exemplo: "No Brasil, o único ciclo recente com FBKF acima de 20,5% PIB (2010–2013) elevou o déficit em transações correntes para 3,2%–3,9% PIB (4,5% em 2014), e o bloco externo explica 19,4%–25,6% da dinâmica da FBKF no Estudo 09.",
      debate: "Serve de ponte crítica entre MMT e desenvolvimentismo: ter moeda soberana afasta calote técnico em reais, mas não dispensa reservas internacionais (US$ 360 bi), competitividade exportadora nem gestão prudente de juros e câmbio.",
    },
```

---

## 5. Despacho Editorial Final (Próximos Passos Autorizados)

Com base neste Parecer Crítico (`APROVADO COM RESSALVAS`), o Agente 3 **autoriza a aplicação imediata das correções editoriais** na interface [`saidas/simulador_web/`](file:///c:/Users/reina/brasil_economia/saidas/simulador_web/) obedecendo estritamente às especificações da Seção 4 (substituição do card `#e06-granger-card`, revisão dos textos da Aba 4 e do verbete de Poupança Pública/Privada, e inserção dos 6 novos termos no Glossário), bem como a criação dos módulos visuais nativos do Estudo 09 alimentados exclusivamente pelos CSVs/JSON oficiais auditados e acompanhados das ressalvas técnicas da Seção 3.

---

## 6. Adendo de Auditoria v2 (Atualização Empírica & Visual — Dezembro/2026)

Após a aprovação v1, duas das principais lacunas empíricas apontadas nas Seções 2(A) e 3.4 foram resolvidas diretamente com dados oficiais auditados em [`rodar_estudo09_v2_enriquecido.py`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_v2_enriquecido.py) (execução 100% determinística em CPU local, `<15 s`, sem necessidade de GPU/Colab):

1. **Ressalva 3.4 — Resolvida com séries oficiais do BCB (`SGS 4516` e `4481`):** O painel de Moeda Endógena (`bloco2_moeda_endogena_brasil.csv`) e o novo gráfico interativo **2B** da Aba 4 agora exibem separadamente o **Passivo Interno Líquido do BCB (`SGS 4516 = 13,02%` PIB / `R$ 1,76 tri` em `2026*`, pico `20,61%` em `2015`, cobrindo Compromissadas do BCB + Depósitos Voluntários Remunerados + Base)**, o enxugamento remunerado estimado (`4516 - Base = 9,78%` PIB), a Base Monetária (`3,24%`) e as Compromissadas Privadas M3 (`1,19%`), eliminando qualquer ambiguidade conceitual.
2. **Crítica Heterodoxa Residual (`GND 4` federal isolado) — Resolvida com Bloco 5 (`FGV IBRE 1947–2025`):** A incorporação do Investimento Público Consolidado (`GG + Estatais Federais`, [`bloco5_investimento_publico_amplo_fgv.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco5_investimento_publico_amplo_fgv.csv) e [`bloco5_crowding_in_out_regressoes.csv`](file:///c:/Users/reina/brasil_economia/estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/bloco5_crowding_in_out_regressoes.csv)) e do novo gráfico interativo **2C** na Aba 4 preserva rigorosamente a simetria anti-viés:
   - Mostra que o investimento público consolidado (`4,72%` em `2010` $\to$ `1,94%–2,00%` em `2017/2021` $\to$ `2,71%–3,05%` em `2024–25`) co-move positivamente com o privado em nível (`r = +0,630, p = 0,0001`) e **não gera *crowding-out* estatisticamente significante** em nenhuma regressão OLS-HAC (`p ≥ 0,114`);
   - Mas declara com igual transparência que em primeiras diferenças anuais (`1997–2025`, $T=29$) o efeito defasado é estatisticamente impreciso (`+0,167, p = 0,651`), só atingindo significância marginal a 10% pós-2008 (`+0,648, p = 0,068`, $T = 18$), enquanto **juro real defasado (`-0,124, p = 0,0033`)** e **termos de troca (`p ≤ 0,039`)** permanecem os determinantes mais robustos do investimento privado.
3. **Veredito atualizado:** **APROVADO (v2 auditada)** — mantidas como notas permanentes de método as Ressalvas 3.1 (identidade contábil ≠ causalidade), 3.2 (persistência ADF em `YoY` vs. `QoQ`), 3.3 (amostra curta `T = 67` / `T = 29` / `T = 18`) e 3.7 (matriz de trade-offs).
