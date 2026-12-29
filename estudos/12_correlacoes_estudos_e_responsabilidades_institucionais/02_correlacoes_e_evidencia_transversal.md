# Estudo 12 — Matriz Quantitativa de Correlações Entre os 11 Estudos e Evidência Histórica dos Marcos Institucionais (1989–2026*)

**Etapa 2 — Análise Econométrica, Síntese Transversal e Evidência Histórica**  
**Autor:** Agente 2 (`modelador-economia`)  
**Script reprodutível (100% offline, `SEED = 202513`):** [`rodar_estudo12_correlacoes_estudos.py`](scripts/rodar_estudo12_correlacoes_estudos.py)  
**Bases de saída auditadas:** [`bloco1_matriz_correlacoes_empiricas_brasil.csv`](resultados/bloco1_matriz_correlacoes_empiricas_brasil.csv), [`bloco2_elos_causais_entre_11_estudos.csv`](resultados/bloco2_elos_causais_entre_11_estudos.csv), [`bloco3_marcos_institucionais_1989_2026.csv`](resultados/bloco3_marcos_institucionais_1989_2026.csv), [`resultados_estudo12.json`](resultados/resultados_estudo12.json)

---

## 1. Resumo Executivo e Arquitetura Metodológica

Este relatório consolida **empiricamente** — sem julgamentos qualitativos soltos nem viés partidário — como os temas analisados nos Estudos `01` a `11` se conectam na economia brasileira real (`1989–2026*`) e qual foi o desempenho macroeconômico observado em cada grande marco institucional conduzido por Executivo, Congresso Nacional, Banco Central/CMN e condicionantes externos.

Em estrita observância ao `PROTOCOLO_METODOLOGICO.md`, o estudo separa rigorosamente três camadas:
1. **Dado Empírico (Fato Observado):** estatísticas calculadas diretamente das bases oficiais locais em `dados/processed/` (IBGE Contas Nacionais e PNAD Contínua, BCB SGS/NFSP/Metas, Tesouro Nacional RTN, FGV IBRE Investimento Público 1947–2025, FMI WEO/FM, Penn World Table e FRED) e coeficientes extraídos programaticamente dos JSONs auditados dos Estudos `01` a `11`.
2. **Mecanismo / Evidência Econométrica:** distinção explícita entre correlação em nível (sujeita a tendência comum espúria em séries $I(1)$), correlação em primeiras diferenças ($\Delta$), correlação parcial controlada por inflação (`IPCA`) e juro global (`US10Y`/`Fed Funds`), regressões OLS-HAC (Newey-West), Projeções Locais (Jordà) e painéis TWFE internacionais.
3. **Interpretação Plural e Trade-offs:** contraste simétrico (*steelmanning*) entre leituras ortodoxas/novo-keynesianas e heterodoxas/pós-keynesianas/estruturalistas, explicitando o que os dados corroboram e o que refutam em ambas as escolas.

### Desempenho Computacional e Reprodutibilidade

| Módulo | Escopo Executado | Tempo (ms) |
|---|---|---:|
| Carregamento e consolidação do painel Brasil | 38 anos (`1989–2026*`) integrando 8 bases locais | 122,72 |
| **Bloco 1 — Matriz Empírica de Correlações** | 45 pares core (`10×10`) + 46 pares de sensibilidade (`91` totais) + 14 testes ADF + 5 OLS-HAC | 2.451,16 |
| **Bloco 2 — Rede dos 12 Elos (Estudos 01–11)** | Extração auditada de 7 JSONs + 10 CSVs dos Estudos `01` a `11` | 127,18 |
| **Bloco 3 — 8 Marcos Institucionais (`1989–2026*`)** | Consolidação de 24 métricas oficiais por período + sensibilidade `2023–2025` fechado | 79,98 |
| **Total do Pipeline (`SEED = 202513`)** | **100% offline em CPU local (Python 3.14.7, NumPy/SciPy puros)** | **2.805,35** |

---

## 2. Bloco 1 — Matriz Empírica de Correlações do Brasil (`1996–2025`)

### 2.1. Construção do Painel e Diagnóstico de Raiz Unitária (ADF)

Para evitar distorções da hiperinflação pré-Real (`1989–1994`) e da parcialidade do ano em curso (`2026*`) nas primeiras diferenças, a matriz principal do Bloco 1 cobre os **30 anos calendário fechados de `1996–2025`** (janela máxima comum documentada par a par). Além das **10 variáveis nucleares** (45 pares únicos), incluímos **4 séries complementares de sensibilidade** (46 pares adicionais, totalizando 91 pares) para assegurar robustez e janela `N >= 24` mesmo onde há quebras metodológicas oficiais domésticas:
- **`dbgg_imf`** (`2000–2025`, $N=26$, FMI) complementa **`dbgg`** BCB (`2006–2025`, $N=20$, metodologia pós-2006), com correlação entre si de $r = 0,9852$ em nível e $r_\Delta = 0,8939$ em $\Delta$.
- **`juro_real_exante`** (Swap 360d − Focus, `2002–2025`, $N=24$) complementa **`juro_real`** ex-post (`1996–2025`, $N=30$).
- **`ptf`** (Penn World Table, base `1990 = 100`, `1996–2023`, $N=28$) complementa **`pib_real`** (`1996–2025`, $N=30$).
- **`desocupacao`** (PNAD Contínua IBGE, `2012–2025`, $N=14$, **sem emenda com a PME antiga**, conforme seção 4 do Protocolo Metodológico) complementa **`sm_real`** (`1996–2025`, $N=30$).

Os testes ADF com constante e superfície de resposta de MacKinnon (2010) revelam um alerta estatístico fundamental: **11 das 14 séries macroeconômicas brasileiras comportam-se como não estacionárias $I(1)$ (ou persistentes) em nível** na janela `1996–2025`:

| Variável | Janela ($N$) | ADF Nível (Crít. 5%) | ADF em $\Delta$ (Crít. 5%) | Ordem Aparente |
|---|---:|---:|---:|---|
| `juro_real` (Ex-Post % a.a.) | 1996–2025 (30) | `-4,394` (`-2,974`) | `-5,996` (`-2,979`) | **$I(0)$** |
| `pib_real` (Var. real % a.a.) | 1996–2025 (30) | `-3,987` (`-2,974`) | `-6,152` (`-2,979`) | **$I(0)$** |
| `dbgg` (DBGG BCB % PIB) | 2006–2025 (20) | `-0,934` (`-3,046`) | `-4,022` (`-3,059`) | **$I(1)$** |
| `juros_nfsp` (Juros NFSP % PIB) | 2002–2025 (24) | `-1,808` (`-3,009`) | `-4,311` (`-3,017`) | **$I(1)$** |
| `primario` (Primário BCB % PIB) | 2002–2025 (24) | `-1,235` (`-3,009`) | `-5,865` (`-3,017`) | **$I(1)$** |
| `inv_publico` (FGV Amplo % PIB) | 1996–2025 (30) | `-2,281` (`-2,974`) | `-6,326` (`-2,979`) | **$I(1)$** |
| `fbkf` (IBGE CNT % PIB) | 1996–2025 (30) | `-2,243` (`-2,974`) | `-3,866` (`-2,979`) | **$I(1)$** |
| `industria` (Ind. Transf. % VA) | 1996–2025 (30) | `-1,686` (`-2,974`) | `-3,616` (`-2,979`) | **$I(1)$** |
| `transacoes_correntes` (TC % PIB) | 1996–2025 (30) | `-1,992` (`-2,974`) | `-4,508` (`-2,979`) | **$I(1)$** |
| `sm_real` (SM Real R$ const.) | 1996–2025 (30) | `-1,267` (`-2,974`) | `-3,538` (`-2,979`) | **$I(1)$** |
| `juro_real_exante` (Swap-Focus) | 2002–2025 (24) | `-1,861` (`-3,009`) | `-3,798` (`-3,017`) | **$I(1)$** |
| `dbgg_imf` (FMI % PIB) | 2000–2025 (26) | `-0,117` (`-2,995`) | `-3,137` (`-3,002`) | **$I(1)$** |
| `ptf` (PWT 1990=100) | 1996–2023 (28) | `-0,213` (`-2,984`) | `-4,851` (`-2,989`) | **$I(1)$** |
| `desocupacao` (PNADc %) | 2012–2025 (14) | `-1,905` (`-3,159`) | `-1,769` (`-3,193`) | Persistente ($N$ curto) |

**Implicação metodológica direta:** calcular apenas Pearson em nível sobre séries $I(1)$ produz correlações infladas por tendências comuns de longo prazo. Por isso, todo par só recebe selo **`Elo Robusto (Nível + Δ)`** se for estatisticamente significativo ($p < 0,05$) **em nível (Pearson ou Spearman) E em primeiras diferenças ($\Delta$) com o mesmo sinal**.

### 2.2. Síntese da Classificação dos 45 Pares Principais (`10×10`)

Dos **45 pares** da matriz principal `10×10`:
- **6 pares (`13,3%`)** são **`Elo Robusto (Nível + Δ)`**;
- **14 pares (`31,1%`)** são **`Tendência Comum / Cautela (só Nível)`** — significativos em nível, mas desaparecem ou invertem de sinal em $\Delta$;
- **25 pares (`55,6%`)** são **`Sem Relação Linear Direta (ns)`** em nível — sendo que **4 deles** apresentam elo cíclico significativo *apenas em $\Delta$* (mascarado em nível por quebras de regime, como $\Delta\text{DBGG} \times \Delta\text{PIB}$ e $\Delta\text{FBKF} \times \Delta\text{PIB}$!).

#### Tabela 1A — Os 6 Elos Robustos (`Nível + Δ`) na Matriz Principal `10×10` (mais Destaques da Sensibilidade)

| Par (`var_a × var_b`) | $N$ (Janela) | Pearson $r$ ($p$) | Spearman $\rho$ ($p$) | $r$ em $\Delta$ ($p$) | Parcial ctrl `IPCA+US10Y` ($p$) | Leitura Técnica (Correlação ≠ Causalidade) |
|---|---:|---:|---:|---:|---:|---|
| **`inv_publico × fbkf`** | 30 (96–25) | `+0,854***` (0,0000) | `+0,809***` (0,0000) | `+0,538***` (0,0026) | `+0,875***` (0,0000) | Forte co-movimento; inclui parcela contábil direta (~15%–23% da FBKF) + efeito indutor condicional (testado isoladamente no Elo E07). |
| **`dbgg × fbkf`** | 20 (06–25) | `-0,796***` (0,0000) | `-0,758***` (0,0001) | `-0,474**` (0,0402) | `-0,816***` (0,0000) | Robusto também com `dbgg_imf` ($N=26$: $r=-0,718^{***}$, $r_\Delta=-0,400^{**}$): crises derrubam FBKF e elevam dívida/PIB simultaneamente. |
| **`dbgg × primario`** | 20 (06–25) | `-0,770***` (0,0001) | `-0,657***` (0,0016) | `-0,758***` (0,0002) | `-0,758***` (0,0003) | Robusto com `dbgg_imf` ($N=24$: $r=-0,683^{***}$, $r_\Delta=-0,554^{***}$): aritmética fiscal + estabilizadores automáticos. |
| **`primario × pib_real`** | 24 (02–25) | `+0,694***` (0,0002) | `+0,626***` (0,0011) | `+0,619***` (0,0016) | `+0,587***` (0,0041) | Forte pró-ciclicidade da receita/denominador (também $r = +0,483^{**}$ usando PIB $I(0)$ vs. $\Delta$ primário). |
| **`fbkf × transacoes_correntes`** | 30 (96–25) | `-0,399**` (0,0288) | `-0,476***` (0,0079) | `-0,506***` (0,0051) | `-0,397**` (0,0367) | **Restrição externa do investimento**: sobrevive a $\Delta$ e aos controles globais ($r_{\Delta,\text{parc}} = -0,513^{***}$). |
| **`industria × sm_real`** | 30 (96–25) | `-0,578***` (0,0008) | `-0,519***` (0,0033) | `-0,449**` (0,0145) | `-0,218` (0,2653, ns) | **Cautela:** perde significância na parcial com `IPCA+US10Y`; reflete desindustrialização simultânea à política de valorização do SM e preços relativos. |
| *Sensib.: `juro_real_exante × juros_nfsp`* | 24 (02–25) | `+0,761***` (0,0000) | `+0,799***` (0,0000) | `+0,525**` (0,0101) | `+0,425**` (0,0489) | **Efeito Bumerangue limpo:** sem o ruído contemporâneo do IPCA no ex-post, o elo entre juro real e conta de juros é robusto em nível, $\Delta$ e parcial. |
| *Sensib.: `inv_publico × ptf`* | 28 (96–23) | `+0,606***` (0,0006) | `+0,535***` (0,0034) | `+0,540***` (0,0036) | `+0,748***` (0,0000) | Forte associação entre ciclo de infraestrutura/investimento público amplo e PTF ($r_{\Delta,\text{parc}}=+0,507^{***}$). |
| *Sensib.: `fbkf × ptf`* | 28 (96–23) | `+0,575***` (0,0014) | `+0,598***` (0,0008) | `+0,543***` (0,0034) | `+0,713***` (0,0000) | Investimento físico e produtividade co-movem em nível, $\Delta$ e parcial ($r_{\Delta,\text{parc}}=+0,570^{***}$). |

#### Tabela 1B — Pares de `Tendência Comum / Cautela (só Nível)` e Mitos Desfeitos na Matriz `10×10`

| Par (`var_a × var_b`) | $N$ | $r$ Nível ($p$) | $r$ em $\Delta$ ($p$) | Parcial `IPCA+US10Y` ($p$) | Diagnóstico Anti-Espúrio |
|---|---:|---:|---:|---:|---|
| **`juro_real × primario`** | 24 | **`+0,448**`** (0,028) | **`-0,065`** (0,770, ns) | **`+0,027`** (0,904, ns) | **Inverte sinal em $\Delta$ e zera na parcial!** O sinal positivo em nível vinha apenas da coincidência entre superávits e US10Y/Fed altos nos anos 2000. |
| **`juro_real × juros_nfsp`** | 24 | `+0,636***` (0,001) | `+0,232` (0,287, ns) | `+0,514**` (0,014) | Choques de IPCA derrubam o ex-post e elevam juros nominais (NTN-B) no mesmo ano; **ao controlar por $\Delta\text{IPCA}$ e $\Delta\text{US10Y}$, $r_{\Delta,\text{parc}} = +0,608^{***}$ ($p=0,0034$)**! |
| **`dbgg × inv_publico`** | 20 | `-0,788***` (0,000) | `-0,116` (0,636, ns) | `-0,782***` (0,000) | Mudança de regime estrutural pós-2015 (alta da dívida + compressão orçamentária do investimento público), sem co-movimento ano a ano em $\Delta$. |
| **`juro_real × sm_real`** | 30 | `-0,726***` (0,000) | `-0,024` (0,900, ns) | `-0,450**` (0,016) | Duas tendências seculares opostas (queda secular do juro desde 1996 vs. alta secular do SM real); relação anual em $\Delta$ é rigorosamente nula. |
| **`dbgg × sm_real`** | 20 | `+0,733***` (0,000) | `+0,118` (0,630, ns) | `+0,711***` (0,001) | Tendência ascendente comum pós-2006; nenhuma variação anual direta ($\Delta$ ns). |
| **`primario × fbkf`** | 24 | `+0,456**` (0,025) | `+0,253` (0,244, ns) | `+0,595***` (0,004) | Coincidência do ciclo 2004–2013 (superávit + boom de investimento) vs. 2015–2019 (déficit + colapso da FBKF). |
| **`pib_real × industria`** | 30 | `+0,576***` (0,001) | `+0,312*` (0,100) | `+0,496***` (0,007) | Na série anual de participação `% VA`, o elo fica marginal em $\Delta$ ($p=0,10$); em volume real trimestral (`Estudo 01`), $\Delta\ln\text{Ind} \times \Delta\ln\text{PIB}$ chega a $r = +0,819^{***}$. |
| **`industria × transacoes_correntes`** | 30 | `+0,615***` (0,000) | `+0,282` (0,138, ns) | `+0,767***` (0,000) | Forte correlação parcial de longo prazo: maior participação industrial associa-se a contas externas menos deficitárias, mas variação anual em $\Delta$ é lenta. |
| *Sem relação em nível, mas cíclico em $\Delta$:* **`dbgg × pib_real`** | 20 | `-0,404*` (0,077) | **`-0,661***`** (0,002) | `-0,309` (0,212, ns) | **Efeito denominador $g$:** usando `pib_real` já $I(0)$ vs. $\Delta\text{DBGG}$, **$r = -0,781^{***}$ ($p=0,0001$)** (e `-0,694***` com `dbgg_imf`)! |
| *Sem relação em nível, mas cíclico em $\Delta$:* **`fbkf × pib_real`** | 30 | `+0,333*` (0,072) | **`+0,391**`** (0,036) | `+0,345*` (0,072) | Usando `pib_real` $I(0)$ vs. $\Delta\text{FBKF/PIB}$, **$r = +0,646^{***}$ ($p=0,0002$)** (acelerador de demanda/investimento). |
| *Sem relação direta:* **`juro_real × dbgg`** | 20 | `-0,233` (0,323, ns) | `-0,157` (0,522, ns) | `-0,169` (0,503, ns) | Ausência de relação linear direta entre estoque DBGG e taxa real curta anual no Brasil (confirmado em `dbgg_imf` $N=26$ e `juro_real_exante`). |
| *Sensib. Okun/SM:* **`sm_real × desocupacao`** | 14 | `-0,075` (0,800, ns) | `-0,026` (0,933, ns) | `+0,516*` (0,086) | Zero associação linear entre alta do SM real e desemprego agregado; já `pib_real` ($I(0)$) vs. $\Delta\text{desocupacao}$ confirma Lei de Okun: **`r = -0,705***` ($p=0,0071$)**. |

### 2.3. Revalidações Econométricas OLS-HAC Anuais (Newey-West, `maxlags = 2`)

Para checar a robustez multivariada dos principais canais diretamente no painel anual `1996–2025`:
1. **Determinantes do Juro Real Ex-Post (`2002–2025`, $N=24$, $R^2=0,619$):** `US10Y` apresenta **$\beta = +2,8075^{***}$ ($t=4,85$, $p=0,0001$)**, enquanto `Primário BCB` ($\beta = +0,0317$, $p=0,8250$, ns) e `IPCA` ($\beta = -0,2666$, $p=0,1651$, ns) são estatisticamente nulos.
2. **Determinantes do Juro Real Ex-Ante Swap-Focus (`2002–2025`, $N=24$, $R^2=0,635$):** `US10Y` apresenta **$\beta = +2,3819^{***}$ ($t=4,16$, $p=0,0005$)**, enquanto `Primário BCB` ($\beta = +0,3079$, $p=0,2876$, ns) e `Dívida Bruta FMI` ($\beta = +0,0353$, $p=0,5816$, ns) não alcançam significância estatística.
3. **Restrição Externa da FBKF (`1997–2025`, $N=29$, $R^2=0,258$):** $\Delta\text{FBKF/PIB} \to \Delta\text{TC/PIB}$ produz **$\beta = -0,5802^{**}$ ($t=-2,25$, $p=0,0333$)** controlando por $\Delta\text{PIB}$ (convergindo com o $\beta = -0,85^{***}$ trimestral do Estudo 10).
4. **Investimento Público e Juro Real sobre FBKF Total (`1997–2025`, $N=29$, $R^2=0,428$):** $\Delta\text{InvPub} \to \Delta\text{FBKF}$ apresenta **$\beta = +1,0789^{***}$ ($t=3,39$, $p=0,0022$)** (estatisticamente indistinguível de $1,0$, rejeitando *crowding-out* imediato 1-para-1 no agregado), enquanto $\Delta\text{JuroReal} \to \Delta\text{FBKF}$ confirma o freio monetário (**$\beta = -0,0838^{***}$, $t=-4,03$, $p=0,0004$**).

---

## 3. Bloco 2 — A Teia Real da Economia Brasileira: 12 Elos Auditados dos Estudos `01` a `11`

Os 12 elos abaixo foram consolidados programaticamente a partir dos arquivos JSON/CSV auditados dos Estudos `01` a `11` e formam a arquitetura causal/empírica transversal do portal: **5 elos `Forte/Positivo`**, **2 `Forte/Negativo`**, **3 `Moderado/Condicional`**, **1 `Refutado/Nulo`** e **1 `Identidade Contábil`**.

| ID | Elo (Origem → Destino) | Estudos | Métrica Oficial Auditada | Força / Tipo | Ator Principal |
|---|---|---|---|---|---|
| **E01** | **Fed EUA (`US10Y`) → Juro Real Brasil** | `05, 07, 10, 11` | Painel 15p (374 obs.): $\beta=+0,65^{***}$ ($p<0,0001$); Swap BR mensal ($N=228$): $\beta=+2,11^{***}$ ($R^2=0,78$) | `Forte/Positivo` | Externo (Fed) + BCB |
| **E02** | **Superávit Primário → Taxa Básica Curta (Selic)** | `05, 10, 11` | Brasil mensal: $\beta=-0,0068$ ($p=0,9653$, ns); 16 países TWFE ($N=414$): $\beta=+0,0243$ ($p=0,7246$, ns); LP $h=8$: $-0,11$ (ns) | **`Refutado/Nulo`** | Executivo + Congresso + BCB |
| **E03** | **Dívida/PIB → Curva Longa (10Y), EMBI+ e Câmbio** | `05, 10, 11` | Por $+10\text{ p.p.}$ Dívida/PIB: $+0,23\text{ p.p.}^{***}$ na 10Y ($p=0,0009$); $+0,26\text{ p.p.}^{**}$ no EMBI+ BR ($p=0,0117$); $-2,00\%^{***}$ no REER emerg. ($p=0,0019$) | `Moderado/Condicional` | Executivo + Congresso + Mercado/Externo |
| **E04** | **Selic + LFTs (`51,5%`) → Conta de Juros (% PIB)** | `05, 07, 10, 11` | Identidade de balanço: $+0,539\%$ PIB/ano ($+0,509\%$ ano 1) por $+1\text{ p.p.}$ Selic (`3,76×` OCDE); LP HAC BR ($h=7$): $+0,60\%$ PIB$^{***}$ ($p=0,0008$) | `Forte/Positivo` | BCB/CMN + Tesouro (Executivo) |
| **E05** | **Arquitetura Financeira/Spread → Resíduo Brasil** | `05, 07, 10, 11` | Sobrepreço não explicado: $+4,05\text{ p.p.}^{***}$ (BCB) / $+3,87\text{ p.p.}^{***}$ (FMI), explicando `80,3%–91,5%` do excesso vs. pares; `A7` reduz DLSP em `-23,6 p.p.` até 2036 | `Forte/Positivo` | Congresso + CMN/BCB + Sistema Financeiro |
| **E06** | **Regras Fiscais sem Proteção → Investimento Público** | `02, 04, 09` | Inv. Público FGV caiu de `4,72%` PIB (2010) para `1,94%` (2017) e `2,00%` (2021), em `2,71%` (2025); `GND 4` caiu de `1,15%` para `0,40%` (2021) e `0,55%` (2026*), c/ `91,0%` obrigatórias | `Forte/Negativo` | Congresso + Executivo |
| **E07** | **Investimento Público → Investimento Privado** | `02, 04, 09` | Nível 95–25: $r=+0,630^{***}$; $\Delta$ simples: $-0,050$ (ns); OLS-HAC pós-2008 c/ crédito/juros (`S6`): $\beta(\Delta\text{InvPub}_{t-1})=+0,65^{*}$ ($p=0,0683$) vs. 97–25 contemp. (`S1`): $-0,36$ (ns) | `Moderado/Condicional` | Executivo (3 esferas + Estatais) |
| **E08** | **Investimento (FBKF) → Saldo Externo (TC)** | `09, 10, 11` | OLS-HAC trim. 2003–25 ($T=92$): $\beta(\Delta\text{FBKF} \to \Delta\text{TC}) = -0,85^{***}$ ($p<0,0001$); exige diversificação exportadora (`A9`: $+2,37\%$ PIB em HET) | `Forte/Negativo` | Executivo (Ind./Comércio) + BCB + Externo |
| **E09** | **Indústria / PTF → Crescimento do PIB ($g$)** | `01, 02, 06, 11` | PTF Brasil em `76,0` (1990=100; `-0,87 p.p./ano`); $\Delta\text{Ind} \times \Delta\text{PIB}$: $r=+0,819^{***}$; em 17 desalavancagens globais, $g$ derrubou `-19,8 p.p.` (mediana) / `-21,7 p.p.` (média) da dívida | `Forte/Positivo` | Executivo + Congresso + Setor Privado |
| **E10** | **Crédito Endógeno & Demanda → Investimento (FBKF)** | `06, 09` | Shapley FBKF ($R^2=0,81$): Demanda (`36,4%`) + Crédito/Juros (`28,5%`) = `64,9%` vs. Poupança/Fiscal (`15,7%`); em $\Delta\text{FBKF/PIB}$ ($R^2=0,93$), Crédito/Juros = `46,7%`; $\beta(\text{Créd. Livre L1})=+0,87^{***}$ | `Forte/Positivo` | BCB/CMN + Bancos + Empresas |
| **E11** | **Salário Mínimo & Inflação → Renda 40% Mais Pobres** | `06, 08, 10, 11` | $+1\%$ SM Real $\to +1,30\%^{***}$ rendimento médio ($p=0,0004$), desemprego neutro ($p=0,70$), $+0,15\text{ p.p.}^{***}$ PIB no bloco RGPS/BPC; inflação (`A6`) destrói `-32,4%` da renda da base vs. `+18,1%` no Pacto Convergente | `Moderado/Condicional` | Executivo + Congresso + BCB |
| **E12** | **DVR (Lei 14.185) → DBGG vs. DLSP** | `09, 11` | Migração Compromissadas → DVR reduz DBGG em `-6,0` a `-9,78 p.p.` (alinha ao FMI `73,92%`), mas `0,00 p.p.` na DLSP e `R$ 0` de economia em juros | **`Identidade Contábil`** | BCB + Congresso (Lei 14.185/21) |

### Síntese Simétrica do Que os 12 Elos Provam e Refutam em Cada Escola

- **Onde a leitura Ortodoxa/Mainstream encontra forte respaldo empírico:**
  1. A trajetória da dívida/PIB realmente pressiona juros longos de 10 anos (`+0,23 p.p.***`), risco-país EMBI+ (`+0,26 p.p.**`) e deprecia o câmbio real em emergentes (`-2,00%***`) — **Elo E03**;
  2. Tentar reduzir a dívida por inflação surpresa / repressão financeira (`A6`) é matematicamente catastrófico no Brasil (77,9% da DBGG indexada) e destrói `-32,4%` da renda dos 40% mais pobres — **Elo E11**;
  3. Trocar compromissadas por DVR (Lei 14.185) não altera a solvência líquida (`0,00 p.p.` na DLSP) nem poupa juros — **Elo E12**;
  4. Investimento público não gera *crowding-in* automático em qualquer cenário (`r_Δ = -0,05` na janela simples 1995–2025) e acelerar FBKF sem poupança/exportações esbarra rapidamente na restrição externa (`-0,85***`) — **Elos E07 e E08**.

- **Onde a leitura Heterodoxa/Estruturalista encontra forte respaldo empírico:**
  1. Superávit primário isolado **não derruba a taxa básica curta (Selic)** (`p = 0,965` no Brasil mensal; `p = 0,725` em 16 países) — **Elo E02**;
  2. A política monetária domina a conta fiscal de curto prazo via **Efeito Bumerangue** (`+0,539%` PIB/ano por `+1 p.p.` Selic, `3,76×` a OCDE) e o **Resíduo Brasil** (`+4,05 p.p.`, `80%–91%` do excesso frente a pares) não se reduz apenas com corte de gasto primário — **Elos E04 e E05**;
  3. O investimento privado brasileiro é governado majoritariamente por **demanda esperada e crédito bancário endógeno (`64,9%` do Shapley)**, não por poupança prévia exógena (`15,7%`), e regras fiscais que travam gasto total sem blindar obras comprimem o investimento público (`4,72% → 2,00%` PIB) — **Elos E06 e E10**;
  4. A valorização do salário mínimo elevou a renda do trabalho (`+1,30%***`) sem elevar desemprego (`p = 0,70`), e em 17 desalavancagens internacionais o denominador crescimento ($g$) foi o maior redutor individual de dívida (`-19,8 p.p.` mediana) — **Elos E09 e E11**.

---

## 4. Bloco 3 — Evidência Empírica dos 8 Grandes Marcos Institucionais (`1989–2026*`)

A tabela abaixo apresenta exclusivamente **médias e posições finais oficiais observadas** em cada marco institucional dos últimos 38 anos, vinculando cada período ao conjunto real de atores que detinha competência legal/econômica sobre as decisões (sem atribuição partidária simplista).

| # | Período | Marco Institucional Principal | Atores Responsáveis | PIB Real (% a.a.) | IPCA Média (%)* | Selic Média (%) | Juro Real Ex-Post (%) | Primário BCB (% PIB) | Primário RTN (% PIB) | Juros NFSP (% PIB) | DBGG Fim BCB (% PIB) | FBKF (% PIB) | Inv. Pub. FGV (% PIB) | Desocup. PNADc (%) |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | **1989–1994** | Pré-Real / Hiperinflação (Collor, Itamar, URV) | Executivo + Congresso + BCB | `+1,68` | `1.429,87` | `1.643,36` | *N/D†* | *N/D* | *N/D* | *N/D* | *N/D* | `20,68` | `4,87` | *N/D‡* |
| 2 | **1995–1998** | Pós-Plano Real / Âncora Cambial e PROER | Executivo + CMN/BCB | `+2,54` | `9,71` | `33,51` | `+21,65` | *N/D* | `+0,47` *(n=2)* | *N/D* | *N/D* | `19,15` | `3,66` | *N/D‡* |
| 3 | **1999–2002** | Tripé Macroeconômico + LRF (LC 101/2000) | Executivo + Congresso + CMN/BCB | `+2,33` | `8,78` | `19,75` | `+10,24` | `+3,19` *(2002)* | `+1,84` | `7,61` *(2002)* | *N/D§* | `17,92` | `2,76` | *N/D‡* |
| 4 | **2003–2013** | Era do Superávit Primário + Boom Externo + Juro Alto | Executivo + BCB + Externo | **`+3,78`** | `5,87` | `13,42` | `+6,99` | **`+2,89`** | `+2,01` | `5,91` | **`51,54`** *(-3,94)* | `18,86` | `3,44` | `7,31` *(12–13)* |
| 5 | **2014–2016** | Deterioração Fiscal + Austeridade 2015–16 + Juros Altos | Executivo + Congresso + BCB | **`-2,11`** | `7,79` | `12,87` | `+4,62` | `-1,63` | `-1,66` | `6,75` | `69,84` *(+18,30)* | `17,74` | `3,06` | `8,88` |
| 6 | **2017–2019** | Teto de Gastos (EC 95/2016) + Corte Selic pré-COVID | Congresso + Executivo + BCB | `+1,44` | **`3,67`** | `7,60` | `+3,65` | `-1,36` | `-1,63` | `5,49` | `74,44` *(+4,60)* | **`15,04`** | **`2,19`** | **`12,43`** |
| 7 | **2020–2022** | Pandemia + Autonomia BCB (LC 179) + DVR (14.185) + Choque Selic | Congresso + Executivo + BCB + Externo | `+1,50` | `6,79` | **`6,65`** | **`-0,19`** | `-2,42` | `-3,23` | **`4,97`** | `71,68` *(-2,76)* | `17,43` | `2,38` | `12,16` |
| 8 | **2023–2026*** | Arcabouço (LC 200) + Ref. Tributária (EC 132) + Meta Contínua 3% + Fed Alto | Congresso + Executivo + CMN/BCB + Externo | `+2,74` | `4,63` | `13,25` | `+8,29` | `-0,91` | `-0,80` | **`7,88`** | **`83,70`** *(+12,02)* | `16,55` | `2,80` *(n=3)* | **`6,60`** *(5,50 fim)* |
| — | *Sensib.: `2023–2025` (Fechado)* | *Mesmo período excluindo `2026*` parcial* | *Idem* | *`+2,98`* | *`4,57`* | *`12,88`* | *`+7,82`* | *`-1,04`* | *`-0,98`* | *`7,51`* | *`78,64` (+6,96)* | *`16,67`* | *`2,80`* | *`6,97` (5,95 fim)* |

*Notas metodológicas oficiais:*  
\* `IPCA` em `1989–1994`: média `1.429,87%` (mediana `1.370,03%`).  
† Juro real ex-post anual em hiperinflação (`1989–1994`) não é estatisticamente comparável ao pós-Real (Protocolo Metodológico, seção 4).  
‡ PNAD Contínua inicia em 2012; não se emenda a PME metropolitana antiga na série nacional (em `2003–2013`, média refere-se a `2012–2013`).  
§ DBGG metodologia BCB atual inicia em dez/2006 (`55,48%` PIB); em `1999–2002`, a DLSP encerrou em `59,93%` PIB e a Dívida Bruta FMI em `76,10%` PIB (em `2003–2013`, DLSP caiu para `30,50%`, e em `2023–2026*` subiu para `70,00%` em 2026Q3).  
Entre parênteses na coluna `DBGG Fim`: variação acumulada no período ($\Delta$ em p.p., sendo `2006→2013` em `2003–2013`). Em `2023–2026*`, `2026*` incorpora dados parciais oficiais (IBGE 4T até Q3/2026; BCB/RTN 12m até out–nov/2026; `US10Y` médio 2023–2026* = `4,23%` vs. `1,76%` em 2020–2022 e `2,46%` em 2017–2019).

### Padrões Estruturais Revelados pela Sequência Histórica (1989–2026*)

1. **Estabilização monetária real foi conquista compartilhada de longo curso, mas ao custo crônico do juro real:** a transição de `1989–1994` (`IPCA` de 4 dígitos) para `1995–1998` (`9,71%`) e `1999–2002` (`8,78%`) exigiu juros reais médios de `21,65%` e `10,24%` — inaugurando o padrão de **Resíduo Brasil** que nunca desapareceu estruturalmente.
2. **A Era do Superávit (`2003–2013`) desmente visões unilaterais de ambos os lados:** entregou simultaneamente o maior crescimento médio (`+3,78%` a.a.), 11 anos de superávit primário consolidado (`+2,89%` PIB), queda da DLSP de `59,93%` para `30,50%` e DBGG em `51,54%`, com recuperação da FBKF (`18,86%`) e do investimento público FGV (`3,44%`, pico `4,72%` em 2010). Porém, **mesmo com `+2,89%` PIB de superávit**, o país pagou `6,99%` de juro real ex-post (`7,68%` ex-ante) e `5,91%` PIB/ano em juros — e viu a indústria começar a recuar no fim da década com o câmbio apreciado.
3. **O choque `2014–2016` e o Teto de Gastos (`2017–2019`) ilustram o dilema entre controle inflacionário e investimento:** `2014–2016` combinou deterioração fiscal, choque de preços administrados, recessão severa (`-2,11%` a.a.) e salto da DBGG (`+18,30 p.p.`). Já `2017–2019` (EC 95) ancorou o IPCA em `3,67%` e viabilizou corte da Selic para `4,5%` no fim de 2019, mas com crescimento fraco (`+1,44%`), desemprego acima de `12%`, continuidade de alta da DBGG (`+4,60 p.p.`) e **mínimos históricos de FBKF (`15,04%`) e investimento público FGV (`2,19%`)**.
4. **A anomalia `2020–2022` provou o poder de $r - g$ sobre a dívida:** apesar do maior déficit primário da história (`-9,24%` em 2020; média `-2,42%`), o juro real negativo (`-0,19%` ex-post médio) e a inflação sobre o PIB nominal derrubaram a DBGG de `86,94%` (2020) para `71,68%` (2022) — mas ao custo de `IPCA` em `10,06%` (2021) e perda de renda real da base.
5. **O ciclo atual `2023–2026*` expõe em estado puro a colisão dos 12 elos:** combinação inédita de mercado de trabalho aquecido (`desocupação` em `5,50%` em 2026* e `PIB` médio de `+2,74%`, ou `+2,98%` em 2023–25), déficit primário reduzido para `-0,4%` a `-0,5%` PIB em 2024–26*, e inflação ao redor de `4,6%`, **colidindo frontalmente** com Fed alto (`US10Y` média `4,23%`, `4,76%` em 2026Q3), meta contínua de `3,0%`, juro real ex-post de `8,29%` (`9,71%` em 2026*) e **conta de juros recorde de `7,88%` PIB na média (`8,99%` em 2026*)**, empurrando a DBGG para `83,70%` (`+12,02 p.p.` sobre 2022) apesar do esforço primário quase zerado em 2024–26* e mantendo `GND 4` travado em `0,54%` PIB.

---

## 5. Premissas, Limitações Estatísticas e O Que os Dados Não Permitem Concluir

1. **Correlação anual não identifica causalidade estrutural:** no Bloco 1, as correlações (mesmo em $\Delta$ e parciais) capturam co-movimento contemporâneo sob forte endogeneidade macroeconômica (juros afetam PIB e dívida, que afetam arrecadação e expectativas). A identificação causal parcial só emerge nos métodos dinâmicos (Projeções Locais, TWFE com efeitos fixos país+ano e auditoria de balanço) consolidados no Bloco 2.
2. **Tamanho amostral finito ($N = 14\text{ a }30$ anos):** no painel anual pós-Real, séries com início posterior (`dbgg` BCB $N=20$, `desocupacao` PNADc $N=14$) têm menor poder estatístico em primeiras diferenças. Para mitigar esse risco, foram reportadas sensibilidades explícitas com `dbgg_imf` ($N=26$), `juro_real_exante` ($N=24$) e resultados trimestrais/mensais ($N=67\text{ a }414$) no Bloco 2.
3. **Ausência de emendas artificiais de série:** respeitando o Protocolo Metodológico, **não** foram emendadas PME→PNAD Contínua nem séries nominais da hiperinflação sobre o pós-Real. Na FBKF (`1989–1995`), a concatenação com a série histórica FGV IBRE foi auditada contra o IBGE CNT em `1996–2025`, registrando discrepância máxima absoluta de apenas `0,16 p.p.` (em 2025 preliminar FGV vs. IBGE fechado; `0,0000 p.p.` em 1996–2024).
4. **Provisoriedade de `2026*`:** todos os números de `2026*` no Bloco 3 representam acumulados oficiais parciais (4T até Q3/2026 no IBGE e 12 meses até out–nov/2026 no BCB/RTN), devendo ser lidos em conjunto com a linha de sensibilidade `2023–2025 (Fechado)`.
5. **Responsabilidade institucional é colegiada e sequencial:** atribuir o resultado de um período de 3 ou 4 anos a um único poder ou partido viola a mecânica de defasagens (a política monetária age em 4–8 trimestres; reformas estruturais como a EC 132 atuam em 5–10 anos; choques do Fed e de commodities são exógenos). O Bloco 3 deve ser usado para diagnosticar **desenhos institucionais e trade-offs**, nunca para simplificações partidárias.
