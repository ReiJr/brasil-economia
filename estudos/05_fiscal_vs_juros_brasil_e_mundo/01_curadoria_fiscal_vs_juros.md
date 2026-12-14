# Curadoria Bibliográfica e Auditoria de Dados — Estudo 05: Superávit/Déficit Primário vs. Taxa de Juros (Brasil 1997–2026 e 16 Países 1995–2025)

**Agente responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data de elaboração:** 14 de dezembro de 2026  
**Conformidade metodológica:** `PROTOCOLO_METODOLOGICO.md` (separação estrita entre fatos empíricos, premissas teóricas e interpretações; princípio da caridade / *steelmanning* entre escolas econômicas).  
**Bases entregues ao Agente 2:**
- `dados/processed/painel_fiscal_vs_juros_16paises.csv` (496 linhas × 41 colunas; 16 países × `1995–2025`, formato *tidy/long*)
- `dados/processed/painel_brasil_juro_real_exante_mensal.csv` (328 linhas × 14 colunas; Brasil mensal `1999-09` a `2026-12`, integrando BCB Olinda Focus IPCA 12m, Swap DI-Pré 360d B3/Ipeadata e BCB Selic/IPCA/DBGG)
- `dados/processed/resumo_fiscal_vs_juros_audit.json` (matriz de cobertura, validações cruzadas, quebras metodológicas e estatísticas descritivas auditadas)
- `dados/raw/estudo05/manifesto_extracao_estudo05.json` (rastreabilidade integral das URLs oficiais e carimbos UTC)

---

## 1. Pergunta de Pesquisa e Estrutura do Debate

No debate macroeconômico brasileiro, ocupa posição central a hipótese de que **a geração de superávits primários críveis (ou consolidação fiscal) é condição necessária e eficaz para reduzir a taxa de juros real neutra ($r^*$) e a taxa básica de juros da economia**. Este estudo prepara a base empírica e o mapeamento teórico simétrico para testar tal hipótese em duas dimensões complementares:

1. **História econômica recente do Brasil (`1995–2026`)**, confrontando ciclos de superávit primário persistente (`1999–2013`) e de déficit primário predominante (`2014–2025`) com taxas de juros reais *ex-post* e *ex-ante*, conta de juros e trajetória da dívida;
2. **Comparação internacional de 16 economias (`1995–2025`)**, equilibrando **9 países emergentes** (`BRA, MEX, CHL, COL, POL, IND, IDN, ZAF, TUR`) e **7 economias avançadas** (`USA, JPN, DEU, FRA, GBR, ITA, KOR`).

---

## 2. Mapeamento Teórico Simétrico (*Steelmanning*)

Em observância estrita ao princípio da simetria, apresentam-se abaixo os argumentos em sua versão mais forte das duas grandes tradições que disputam a explicação dos determinantes da taxa de juros real no Brasil e no mundo.

### 2.1 Vertente Ortodoxa / Mainstream: Canal Fiscal, Juro Neutro ($r^*$) e Dominância Fiscal

Na formulação mais rigorosa desta corrente, a taxa básica definida pelo Banco Central em regime de metas de inflação não é arbitrária no médio e longo prazo: para manter a inflação ancorada na meta, o juro real de política precisa convergir para a **taxa de juros real neutra ou de equilíbrio ($r^*$)**, determinada por fundamentos reais, institucionais e fiscais.

- **Restrição orçamentária, poupança doméstica e $r^*$:** Déficits públicos recorrentes reduzem a poupança agregada (quando não há equivalência ricardiana plena), elevando o custo real de equilíbrio do capital e exigindo juro real mais alto para conter a demanda agregada. **Bacha (2010, *Além da Tríade*)** e **Goldfajn & Bicalho (2011, *A Longa Travessia para a Normalidade*, BCB/Estudos)** modelam a taxa real de equilíbrio brasileira como função positiva da relação dívida/PIB, do risco soberano, do gasto/déficit público e da baixa poupança doméstica (além de distorções históricas de crédito direcionado que reduziam a potência da política monetária).
- **Incerteza jurisdicional e prêmio de risco:** **Arida, Bacha & Lara-Resende (2005, *Credit, Interest, and Jurisdictional Uncertainty*)** argumentam que a ausência de um mercado doméstico profundo de crédito de longo prazo em moeda local e a incerteza jurisdicional/contratual mantêm elevado o prêmio exigido pelos poupadores para financiar o setor público em reais, restringindo o espaço para quedas sustentáveis dos juros.
- **Dominância fiscal e expectativas:** **Blanchard (2004, *Fiscal Dominance and Inflation Targeting: Lessons from Brazil*)** demonstra que, sob dívida elevada, maturação curta e fragilidade fiscal percebida, aumentos da taxa de juros podem elevar a probabilidade percebida de *default* ou monetização, depreciar o câmbio e realimentar a inflação — cenário em que apenas uma âncora fiscal crível restaura a potência da política monetária e derruba o prêmio de risco na curva longa.
- **Debate fiscal contemporâneo (Marcos Mendes, Samuel Pessôa, relatórios do BCB e da IFI):** Argumenta-se que a trajetória esperada da dívida bruta (e não apenas o superávit de um ano isolado) governa as expectativas de inflação e os juros longos. Assim, para explicar por que o Brasil teve juros altos em `1999–2013` apesar dos superávits primários, esta vertente aponta: (i) a herança de vulnerabilidade externa/dívida indexada ao câmbio em `1999–2002`; (ii) a **tendência de queda** do juro real *ao longo* do ciclo de superávits (saindo de dois dígitos no início dos anos 2000 para ~3%–4% em `2011–2013`); (iii) a baixa taxa de poupança doméstica (~15%–16% do PIB vs. ~29%–34% na Ásia); e (iv) a compressão artificial/parafiscal ou a reversão do primário pós-2014, que teria reelevado $r^*$ e o prêmio fiscal.

**Predições testáveis desta vertente:**
1. Controlando por ciclo econômico, inflação, poupança doméstica, risco global e regime cambial/moeda de reserva, deteriorações fiscais estruturais (aumento da dívida/PIB esperada ou queda do primário estrutural) elevam o juro real de longo prazo (10Y / *ex-ante*) e o risco soberano (`EMBI+`).
2. Países avançados com moeda de reserva (`USA, JPN, DEU, FRA, GBR`) ou emergentes com poupança doméstica muito elevada (`IND, IDN`) possuem maior capacidade de absorção de dívida a juros baixos do que economias de baixa poupança e histórico inflacionário (`BRA, ZAF, MEX`).

---

### 2.2 Vertente Heterodoxa / Pós-Keynesiana / Crítica à Ortodoxia: Taxa Básica como Variável Exógena, Convenção e Canal Financeiro da Dívida

Na formulação mais forte desta corrente, a taxa básica de juros de curto prazo em países emissores de moeda soberana é uma **variável de decisão institucional (exógena) do Banco Central**, e a relação causal dominante entre fiscal e juros é frequentemente **reversa ou mediada por convenções institucionais**, e não mecânica no sentido "superávit → queda de juros".

- **Crítica à "convenção de juros altos" no Brasil:** **Bresser-Pereira & Nakano (2002, *Uma Estratégia de Desenvolvimento com Estabilidade*)** sustentam que o Brasil consolidou, após o Plano Real, um equilíbrio de múltiplos equilíbrios ("armadilha" ou convenção de juros altos): juros excessivos não decorrem de uma suposta escassez natural de poupança ou apenas de risco fiscal, mas de uma política monetária estruturalmente excessivamente restritiva para usar o câmbio apreciado como âncora inflacionária, agravada por indexação remanescente e pela estrutura de títulos públicos pós-fixados (LFTs) que eliminam o efeito riqueza negativo de altas da Selic.
- **Crítica à teoria quantitativa e à relação mecânica entre dívida, juros e inflação:** **André Lara Resende (2017, *Juros, Moeda e Ortodoxia*; e debates subsequentes)** — notável por ter sido coautor de Arida, Bacha & Lara-Resende (2005) — revê criticamente a visão ortodoxa convencional, argumentando que bancos centrais em moeda fiduciária soberana controlam diretamente a taxa nominal de curto prazo e que manter taxas reais muito acima do crescimento do produto por décadas gera um **ciclo vicioso financeiro**: o juro elevado infla a despesa financeira pública (déficit nominal), fazendo a dívida/PIB crescer pelo próprio serviço da dívida, o que por sua vez serve de justificativa para exigir mais austeridade e manter juros altos (efeito *neo-fisheriano* / armadilha fiscal-monetária).
- **Evidência histórica brasileira e contraponto internacional (Nelson Barbosa, Laura Carvalho, Pedro Rossi, Esther Dweck):** Aponta-se que o Brasil produziu **15 anos consecutivos de superávit primário no setor público consolidado (`1999–2013`)** — média oficial BCB de `+2,91%` do PIB — e, ainda assim, manteve a mais alta taxa de juros real entre grandes economias no período (`7,86%` *ex-post*; `8,49%` *ex-ante* em `2002–2013`). Paralelamente, destacam-se países com déficits primários crônicos e dívidas equivalentes ou muito superiores à brasileira (como **Japão**, **EUA**, **Reino Unido**, **França** e, entre emergentes, **Índia** e **Polônia**) que sustentaram juros reais próximos de zero ou negativos por longos períodos.

**Predições testáveis desta vertente:**
1. O superávit primário não é condição suficiente (nem historicamente dominante) para derrubar a taxa de juros real: no painel internacional e na série histórica brasileira, grandes superávits coexistem frequentemente com juros reais altos, enquanto déficits coexistem com juros reais baixos.
2. Choques exógenos de política monetária (alta da Selic) deterioram endogenamente o resultado nominal e a trajetória da DBGG via despesa de juros (efeito *snowball* $(r - g)b$) e retração da atividade/arrecadação, gerando causalidade no sentido **Juros $\rightarrow$ Dívida/Déficit Nominal**, e não apenas **Primário $\rightarrow$ Juros**.

---

## 3. Auditoria de Fontes, Cobertura e Qualidade dos Dados

### 3.1 Resumo da Coleta Oficial (`dados/raw/estudo05/`)

A extração reproduzível (`dados/coletar_fiscal_vs_juros.py`, executada em `2026-12-14T10:20:14Z`, duração `97,8 s`) realizou **33 consultas oficiais**: **28 concluídas com sucesso (`ok`)**, **5 indisponíveis com `HTTP 404` esperado** (títulos soberanos 10Y OCDE/FRED para países não-OCDE: `BRA, COL, IND, IDN, TUR`) e **0 erros**.

| Fonte Oficial | Indicadores / Códigos | Frequência Original | Cobertura Efetiva | Países Cobertos | Status |
|---|---|---|---|---|---|
| **IMF DataMapper (PFMH)** | `pb` (Primário % PIB), `ie` (Juros % PIB), `rev` (Receita % PIB), `prim_exp` (Despesa Primária % PIB) | Anual | `1995–2024` (`BRA`: `1996–2024`) | **16/16** | OK |
| **IMF DataMapper (WEO)** | `GGXCNL_NGDP` (Nominal % PIB), `GGXWDG_NGDP` (Dívida Bruta % PIB), `PCPIPCH` (CPI %), `NGDP_RPCH` (PIB real %) | Anual | `1995–2025` (Dívida `KOR` desde `2012`; `BRA/USA` nominal desde `2001`) | **16/16** | OK |
| **BIS SDMX API (`WS_CBPOL`)** | Taxas básicas de política monetária dos bancos centrais (% a.a., fim de mês; inclui Área do Euro `XM`) | Mensal | `1995-01` a `2026-11` (`5.002` obs; agregada `1995–2025`) | **16/16** (com emenda `XM` para `DEU, FRA, ITA` pós-1999) | OK |
| **FRED / OECD MEI** | `IRLTLT01{ISO2}M156N` (Juros soberanos 10 anos, % a.a.) | Mensal | Até `2026-10` (agregada `1995–2025`) | **11/16** (todos os 7 avançados + `MEX, CHL, POL, ZAF`) | OK (5 não-OCDE = 404 esperado) |
| **World Bank WDI** | `NY.GNS.ICTR.ZS` (Poupança Bruta % PIB), `FP.CPI.TOTL.ZG` (CPI %), `PX.REX.REER` (REER), `FR.INR.RINR` / `LEND` / `DPST` | Anual | `1995–2025` | Poupança & CPI: **16/16**; REER: **13/16**; Juro WDI: **12/16** | OK |
| **BCB Olinda (Focus)** | `ExpectativasMercadoInflacao12Meses` (`IPCA`, `Suavizada='S'`, Mediana e Média) | Diária | `2001-12-12` a `2026-12-04` (`9.513` obs; `6.269` datas únicas) | Brasil | OK |
| **Ipeadata OData v4 (B3)** | `BMF12_SWAPDI36012` (Swap DI × Pré 360 dias, média mensal % a.a.) | Mensal | `1999-09` a `2025-11` (`315` obs) | Brasil | OK |
| **Painel Interno Fases 1–2 (BCB/RTN)** | `BCB 5793` (Primário consolidado), `RTN` (Primário GC), `BCB 5760` (Juros NFSP), `BCB 13762` (DBGG), `BCB 4390/433` (Juro real ex-post), `EMBI+` | Mensal / Anual | `1995–2025` / `2026-12` | Brasil | OK (cross-check) |

### 3.2 Matriz de Cobertura Efetiva por País (`1995–2025`, máx. = 31 anos)

| ISO3 | País | Grupo | Primário IMF (`pb`) | Dívida Bruta IMF | Juro Política BIS | Juro Soberano 10Y (FRED) | Juro Real WDI (`RINR`) | Poupança Bruta WDI |
|---|---|---|---:|---:|---:|---:|---:|---:|
| `BRA` | Brasil | Emergente | 29 (`1996–2024`) | 26 (`2000–2025`) | 31 (`1995–2025`) | — (usa Swap 360d) | 29 (`1997–2025`) | 31 (`1995–2025`) |
| `MEX` | México | Emergente | 30 (`1995–2024`) | 30 (`1996–2025`) | 28 (`1998–2025`) | 25 (`2001–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) |
| `CHL` | Chile | Emergente | 30 (`1995–2024`) | 31 (`1995–2025`) | 29 (`1997–2025`) | 22 (`2004–2025`) | 24 (`1995–2018`) | 31 (`1995–2025`) |
| `COL` | Colômbia | Emergente | 30 (`1995–2024`) | 30 (`1996–2025`) | 31 (`1995–2025`) | — | 31 (`1995–2025`) | 31 (`1995–2025`) |
| `POL` | Polônia | Emergente | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 25 (`2001–2025`) | — | 31 (`1995–2025`) |
| `IND` | Índia | Emergente | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`) | — | 28 (`1995–2022`) | 31 (`1995–2025`) |
| `IDN` | Indonésia | Emergente | 30 (`1995–2024`) | 26 (`2000–2025`) | 21 (`2005–2025`) | — | 31 (`1995–2025`) | 31 (`1995–2025`) |
| `ZAF` | África do Sul | Emergente | 30 (`1995–2024`) | 26 (`2000–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) |
| `TUR` | Turquia | Emergente | 30 (`1995–2024`) | 26 (`2000–2025`) | 24 (`2002–2025`) | — | — | 31 (`1995–2025`) |
| `USA` | Estados Unidos | Avançado | 30 (`1995–2024`) | 25 (`2001–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 27 (`1995–2021`) | 30 (`1995–2024`) |
| `JPN` | Japão | Avançado | 30 (`1995–2024`) | 31 (`1995–2025`) | 25 (`1995–2025`*) | 31 (`1995–2025`) | 23 (`1995–2017`) | 29 (`1996–2024`) |
| `DEU` | Alemanha | Avançado | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`†) | 31 (`1995–2025`) | — | 31 (`1995–2025`) |
| `FRA` | França | Avançado | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`†) | 31 (`1995–2025`) | — | 31 (`1995–2025`) |
| `GBR` | Reino Unido | Avançado | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 31 (`1995–2025`) | 20 (`1995–2014`) | 31 (`1995–2025`) |
| `ITA` | Itália | Avançado | 30 (`1995–2024`) | 31 (`1995–2025`) | 31 (`1995–2025`†) | 31 (`1995–2025`) | 29 (`1995–2023`) | 31 (`1995–2025`) |
| `KOR` | Coreia do Sul | Avançado | 30 (`1995–2024`) | 14 (`2012–2025`) | 27 (`1999–2025`) | 26 (`2000–2025`) | 30 (`1996–2025`) | 31 (`1995–2025`) |

*\*Japão (`JPN`): entre abril/2013 e setembro/2016 o Banco do Japão substituiu a meta de taxa de juros pela meta de base monetária (QQE), motivo pelo qual o BIS registra ausência de policy rate oficial nesses anos (`25/31` anos no BIS; `31/31` no juro soberano 10Y).*  
*†Zona do Euro (`DEU, FRA, ITA`): séries nacionais do BIS (`1995–1998`) emendadas à taxa do BCE (`XM`, `1999–2025`), sinalizadas por `bis_euro_splice = 1`.*

### 3.3 Validações Cruzadas Executadas (`resumo_fiscal_vs_juros_audit.json`)

1. **Inflação IMF (`PCPIPCH`) vs. WDI (`FP.CPI.TOTL.ZG`):** $n = 495$, correlação $r = 0{,}99956$, erro absoluto médio $\text{MAE} = 0{,}1418\text{ p.p.}$ — consistência quase idêntica entre as duas bases internacionais.
2. **Identidade contábil IMF PFMH (`pb == rev - prim_exp`):** $n = 479$, erro máximo absoluto $= 0{,}000000\text{ p.p.}$
3. **BIS Brasil (`WS_CBPOL`) vs. BCB Selic Meta (`432`, `2000–2025`):** $n = 26$, $r = 0{,}99938$, $\text{MAE} = 0{,}1328\text{ p.p.}$ (diferença residual atribuível a fim de mês no BIS vs. média diária no BCB).
4. **Brasil Juro Real *Ex-Ante* (Swap DI-Pré 360d / Focus IPCA 12m) vs. *Ex-Post* (Selic 4390 / IPCA 433, `2002–2025`):** $n = 24$ anos fechados (`288` meses de `2001-12` a `2025-11`; série Selic/Focus cobre `301` meses até `2026-12`), $r = 0{,}7290$, diferença média $(\text{ex-ante} - \text{ex-post}) = +1{,}39\text{ p.p.}$ (refletindo prêmio a termo de 1 ano e surpresas inflacionárias positivas na média histórica).
5. **Auditoria de bases de cálculo no BCB Olinda Focus:** Pós-2021, o endpoint publica duas linhas por data (`baseCalculo=0`, últimos 30 dias, e `baseCalculo=1`, últimos 5 dias úteis) em `3.244` de `6.269` datas únicas. A dispersão média entre bases é de apenas `0,0619 p.p.` (máx. `0,4894 p.p.`); adotou-se a média diária antes da agregação mensal.

---

## 4. Alertas Metodológicos Obrigatórios para a Modelagem (Agente 2)

1. **Viés de Juros Brutos no `IMF pb` para o Brasil (`+2,44 p.p.` acima do BCB `5793`):**
   - Na comparação `2002–2024` ($n = 23$), a correlação entre `resultado_primario_imf_pct_pib` (PFMH) e `bra_resultado_primario_bcb_pct_pib` (`BCB 5793`, setor público consolidado) é $r = 0{,}9095$, porém com **diferença sistemática média de $+2{,}44\text{ p.p.}$ do PIB** (`IMF > BCB`).
   - **Causa técnica:** O FMI PFMH calcula o resultado primário somando ao resultado nominal as **despesas brutas de juros (`ie`)**, sem abater as receitas financeiras auferidas pelo setor público (reservas internacionais, remuneração da Conta Única, operações compromissadas/ativos). Como resultado, no período `2014–2025`, o critério oficial brasileiro (`BCB 5793`) registra **déficit primário médio de $-1{,}61\%$ do PIB**, enquanto o `IMF pb` apresenta saldo positivo de $+1{,}45\%$ do PIB!
   - **Recomendação obrigatória:** Para regressões de série temporal do Brasil, usar **exclusivamente `bra_resultado_primario_bcb_pct_pib` (`BCB 5793`) e `bra_rtn_resultado_prim_pct_pib` (RTN)**; no painel internacional de 16 países, usar `resultado_primario_imf_pct_pib` (padronizado) **e** rodar teste de sensibilidade substituindo `BRA` pelo primário BCB `5793` (e checando `divida_bruta_imf_pct_pib`, que no padrão FMI inclui títulos livres na carteira do BCB, ~13–15 p.p. acima da DBGG BCB `13762`).
2. **Outlier Extremo — Turquia (`2021–2024`, `flag_outlier_tur_2021_2024 = 1`):**
   - Entre 2021 e 2024, cortes não-ortodoxos da taxa básica pelo banco central turco em meio a inflação muito elevada (média `2015–2024` de `27,48%` a.a.) geraram juros reais de política profundamente negativos (`-6,51%` na média `2015–2024`), distorcendo estatísticas *pooled* e *cross-section* se não controlados. Todas as estimativas do Agente 2 devem ser reportadas **com e sem** `flag_outlier_tur_2021_2024`.
3. **Não Misturar os 3 Conceitos de Taxa de Juros:**
   - **Taxa básica de política monetária (BIS `WS_CBPOL`):** taxa overnight/curtíssimo prazo fixada pelo BC (`16/16` países).
   - **Juro soberano de 10 anos (FRED / OECD MEI):** taxa longa de mercado (`11/16` países); captura prêmio de risco fiscal/inflacionário e expectativas de longo prazo.
   - **Taxa real WDI (`FR.INR.RINR`):** derivada da **taxa de empréstimo bancário comercial (`FR.INR.LEND`)** deflacionada pelo deflator do PIB. No Brasil, apresenta média de **`34,81%` a.a.** em `2000–2024` devido ao elevado *spread* bancário — **não representa a Selic nem o custo soberano** e não deve ser misturada às taxas soberanas/de política.
4. **Quebras Institucionais no BIS (`WS_CBPOL`):**
   - **Chile (`CHL`):** nominalização da taxa básica em `09/08/2001` (antes disso era definida em unidade real UF indexada ao IPC defasado — atenção em análises pré-2002!).
   - **Indonésia (`IDN`):** mudança de instrumento em `19/08/2016` (`BI rate` 12m → `BI-7 day reverse repo`), com queda técnica de `6,50%` para `5,25%` sem flexibilização monetária equivalente.
   - **Brasil (`BRA`):** TBC (`jul/1996–mar/1999`) → Meta Selic (`mar/1999+`); **Índia (`IND`):** *bank rate* → *repo overnight* (`abr/2001+`); **Polônia (`POL`):** *Lombard rate* → *7-day bill* (`fev/1998+`); **México (`MEX`):** *funding rate* → *target overnight* (`jan/2008+`); **Zona do Euro (`DEU, FRA, ITA`):** emenda `XM` em `jan/1999`.
5. **Endogeneidade, Causalidade Reversa e Ciclo Econômico:**
   - Correlações contemporâneas simples entre primário e juro real sofrem de dupla endogeneidade severa: (i) **ciclo econômico** (em expansões, arrecadação melhora o primário e o BC eleva juros; em recessões como 2009 e 2020, o primário cai e o BC corta juros, induzindo correlação positiva contemporânea); e (ii) **restrição orçamentária intertemporal** (países que enfrentam juros reais mais altos precisam gerar superávits primários maiores para conter a dívida). A identificação causal exige efeitos fixos, defasagens, controles de hiato/inflação/poupança/juro global (`USA 10Y`), variáveis instrumentais ou SVAR/Local Projections no Agente 2.

---

## 5. Quadro Panorâmico Factual Auditado (Sem Interpretação Causal)

### 5.1 Brasil por Subperíodos Fiscais (`1999–2025`, Fontes Oficiais BCB / Focus / Swap / IMF)

| Subperíodo | Regime Fiscal Predominante (Factual) | Primário BCB `5793` (% PIB) | Primário IMF `pb` (% PIB)* | Juros NFSP BCB (% PIB) | Juro Real *Ex-Post* BCB (%) | Juro Real *Ex-Ante* Swap/Focus (%) | Juro Real Política BIS/IMF (%) | DBGG BCB Fim Período (% PIB) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `1999–2002` | Superávit primário inicial (tripé) | `+3,19` | `+4,89` | `7,61` | `10,24` | `17,45`† | `11,99` | — |
| `2003–2010` | Superávit primário elevado | `+3,12` | `+4,38` | `6,30` | `8,43` | `9,12` | `7,82` | `51,77` |
| `2011–2013` | Superávit primário moderado | `+2,28` | `+4,35` | `4,84` | `3,16` | `3,83` | `3,29` | `51,54` |
| **`1999–2013`** | **15 anos seguidos de superávit (BCB)** | **`+2,91`** | **`+4,51`** | **`6,05`** | **`7,86`** | **`8,49`**‡ | **`8,03`** | **`51,54`** |
| `2014–2019` | Reversão a déficit + Teto EC 95 | `-1,50` | `+1,84` | `6,12` | `4,14` | `4,75` | `4,15` | `74,44` |
| `2020–2022` | Pandemia (2020) e superávits 2021–22 | `-2,42` | `+0,81` | `4,97` | `-0,19` | `3,29` | `-0,18` | `71,68` |
| `2023–2025` | Transição EC 126 + Arcabouço LC 200 | `-1,04` | `+1,25` | `7,51` | `7,82` | `7,86` | `7,89` | `78,64` |
| **`2014–2025`** | **12 anos de déficit predominante (BCB)** | **`-1,61`** | **`+1,45`** | **`6,18`** | **`3,98`** | **`5,16`** | **`4,00`** | **`78,64`** |

*\*Diferença média IMF PFMH vs. BCB 5793 explicada na Seção 4 (juros brutos vs. líquidos).*  
*†Em `1999–2002`, a série Focus IPCA 12m começa em `dez/2001`, logo o valor de `17,45%` refere-se ao ano de `2002` (choque eleitoral/cambial).*  
*‡Média *ex-ante* sobre `2002–2013` (12 anos completos disponíveis).*  
*Leituras mais recentes no painel mensal Brasil (`painel_brasil_juro_real_exante_mensal.csv`): em `2025-11`, Juro Real Ex-Ante (Swap 360d/Focus) = `9,40%` vs. Ex-Post 12m = `9,14%` (DBGG `78,95%`); em `2026-12` (Selic Meta `13,75%` / Focus IPCA 12m `5,47%`), Juro Real Ex-Ante (Selic/Focus) = `7,85%`.*

### 5.2 Comparação Internacional dos 16 Países — Médias `2000–2024` (Ordenado por Juro Real de Política)

| ISO3 | País | Grupo | Primário IMF (% PIB) | Nominal IMF (% PIB) | Dívida Bruta IMF (% PIB) | Despesa Juros IMF (% PIB) | Inflação CPI IMF (%) | Juro Real Política (BIS/IMF, %) | Juro Real 10Y (FRED/IMF, %) | Poupança Bruta WDI (% PIB) |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **`BRA`** | **Brasil** | Emergente | **`+3,22`** *(BCB 02–24: +0,70)* | **`-5,06`** | **`72,60`** | **`8,20`** | **`6,26`** | **`+5,66`** | — *(Ex-Ante 1a 02–24: +6,72)* | **`16,07`** |
| `MEX` | México | Emergente | `+0,73` | `-2,91` | `45,75` | `3,63` | `4,76` | `+2,15` | `+3,14` | `20,09` |
| `ZAF` | África do Sul | Emergente | `+0,10` | `-3,23` | `43,84` | `3,34` | `5,50` | `+1,94` | `+3,78` | `15,51` |
| `IDN` | Indonésia | Emergente | `+0,37` | `-1,70` | `38,87` | `2,07` | `5,81` | `+1,30` | — | `29,35` |
| `POL` | Polônia | Emergente | `-1,83` | `-3,99` | `48,92` | `2,17` | `3,56` | `+1,25` | `+1,69` | `17,99` |
| `COL` | Colômbia | Emergente | `+0,57` | `-2,86` | `45,41` | `3,44` | `5,37` | `+1,05` | — | `16,49` |
| `IND` | Índia | Emergente | `-3,13` | `-8,18` | `76,84` | `5,21` | `6,00` | `+0,63` | — | `32,66` |
| `KOR` | Coreia do Sul | Avançado | `+1,93` | `+0,52` | `41,89` | `0,90` | `2,50` | `+0,36` | `+1,48` | `34,38` |
| `CHL` | Chile | Emergente | `+0,37` | `-0,45` | `18,22` | `0,82` | `3,78` | `+0,34` | `+1,38` | `22,32` |
| `GBR` | Reino Unido | Avançado | `-2,20` | `-4,70` | `70,82` | `2,54` | `2,53` | `-0,10` | `+0,65` | `15,31` |
| `FRA` | França | Avançado | `-1,99` | `-4,32` | `87,00` | `2,31` | `1,92` | `-0,23` | `+0,73` | `22,15` |
| `DEU` | Alemanha | Avançado | `+0,60` | `-1,48` | `67,00` | `1,96` | `2,06` | `-0,35` | `+0,25` | `26,09` |
| `JPN` | Japão | Avançado | `-3,32` | `-5,43` | `182,03` | `2,13` | `0,42` | `-0,37` | `+0,42` | `29,61` |
| `ITA` | Itália | Avançado | `+0,64` | `-3,85` | `123,17` | `4,51` | `2,14` | `-0,43` | `+1,48` | `20,53` |
| `USA` | Estados Unidos | Avançado | `-2,97` | `-6,14` | `93,98` | `2,79` | `2,58` | `-0,62` | `+0,71` | `18,00` |
| `TUR` | Turquia* | Emergente | `+1,80` | `-3,82` | `39,58` | `5,41` | `21,86` | `-1,01` | — | `26,74` |

*\*Turquia fortemente afetada pelo episódio não-ortodoxo de `2021–2024` (média de juro real de política em `2015–2024` = `-6,51%`).*

### 5.3 Fatos Estilizados Descritivos (NÃO Causais — Ponto de Partida para o Agente 2)

1. **Posição singular do Brasil:** Entre os 16 países analisados em `2000–2024`, o Brasil lidera simultaneamente o **juro real de política (`+5,66%`, mais de `3,5 p.p.` acima do 2º colocado, México `+2,15%`)** e a **despesa de juros públicos (`8,20%` do PIB no padrão IMF; `6,05%–6,18%` na NFSP BCB)**, mesmo apresentando uma das menores taxas de poupança bruta (`16,07%` do PIB, próxima apenas de `ZAF 15,51%`, `GBR 15,31%` e `COL 16,49%`).
2. **Correlações brutas não suportam relação negativa mecânica contemporânea:** No painel *pooled* `1995–2024` (excluindo o outlier `TUR 2021–2024`), a correlação simples de Pearson entre resultado primário (IMF) e juro real de política é **positiva** ($r = +0{,}3376$, $n = 443$; emergentes $r = +0{,}3177$; avançados $r = +0{,}3928$), o mesmo ocorrendo para o juro real soberano 10Y ($r = +0{,}3102$, $n = 304$) e na *cross-section* das médias `2000–2024` de 15 países sem Turquia ($r = +0{,}6039$). Entre dívida bruta e juro real de política, a correlação *pooled* sem outlier é negativa no agregado ($r = -0{,}2732$, puxada pelos avançados com $r = -0{,}3092$), mas ligeiramente positiva entre emergentes ($r = +0{,}1003$).
3. **Agenda econométrica para o Agente 2:** Como correlação bruta mistura causalidade reversa, ciclo econômico e heterogeneidade estrutural (moeda de reserva, poupança doméstica, histórico inflacionário), caberá ao Agente 2 decompor e testar rigorosamente:
   - Modelos em painel com efeitos fixos de país e tempo (`FE` / `TWFE`) e especificações dinâmicas/defasadas (`primário t-1, t-2`, `variação da dívida`, `poupança`, `inflação`, `crescimento`, `juro global EUA 10Y`), testando separadamente **emergentes vs. avançados** e **juro de política vs. juro soberano 10Y**;
   - Análise de séries temporais e causalidade (Granger, SVAR / Local Projections) no Brasil (`1997–2026`, tanto *ex-post* quanto *ex-ante* Swap/Focus `2002–2025`), utilizando o resultado primário oficial doméstico (`BCB 5793` / RTN) e a DBGG oficial (`BCB 13762`), contrastando os resultados com o teste de sensibilidade no critério FMI;
   - Decomposição da dinâmica da dívida ($\Delta b_t = \frac{r_t - g_t}{1+g_t} b_{t-1} - pb_t + \text{ajuste}_t$) para separar quanto da trajetória fiscal decorre do primário vs. do diferencial $(r - g)$.

---

## 6. Referências Bibliográficas Curadas (Base Simétrica)

- **Arida, P.; Bacha, E. L.; Lara-Resende, A. (2005).** *Credit, Interest, and Jurisdictional Uncertainty: Conjectures on the Case of Brazil.* In: Giavazzi, F.; Goldfajn, I.; Herrera, S. (eds.), *Inflation Targeting, Debt, and the Brazilian Experience, 1999 to 2003*. MIT Press.
- **Bacha, E. L. (2010).** *Além da Tríade: como reduzir os juros?* Rio de Janeiro: IEPE/Casa das Garças (Texto para Discussão).
- **Blanchard, O. (2004).** *Fiscal Dominance and Inflation Targeting: Lessons from Brazil.* NBER Working Paper nº 10389.
- **Bresser-Pereira, L. C.; Nakano, Y. (2002).** *Uma Estratégia de Desenvolvimento com Estabilidade.* Revista de Economia Política, v. 22, n. 3 (87), p. 146–180.
- **Carvalho, L. (2018).** *Valsa Brasileira: do boom ao caos econômico.* São Paulo: Todavia.
- **Goldfajn, I.; Bicalho, A. (2011).** *A Longa Travessia para a Normalidade: os juros reais no Brasil.* In: Bacha, E. L.; Oliveira Filho, L. C. (orgs.), *Mercado de Capitais e Dívida Pública*. Rio de Janeiro: Contracapa / ANBIMA.
- **Lara Resende, A. (2017).** *Juros, Moeda e Ortodoxia: teorias monetárias e controvérsias políticas.* São Paulo: Portfolio-Penguin.
- **Mendes, M. (2014).** *Por que o Brasil cresce pouco? Desigualdade, democracia e baixo crescimento no país do futuro.* Rio de Janeiro: Elsevier.
- **Fontes Estatísticas Oficiais:** IMF DataMapper (WEO & Public Finances in Modern History), Bank for International Settlements (`WS_CBPOL`), Federal Reserve Bank of St. Louis / OECD MEI (`IRLTLT01*`), World Bank WDI, Banco Central do Brasil (SGS & Olinda Focus) e Ipeadata/B3 (`BMF12_SWAPDI36012`).
