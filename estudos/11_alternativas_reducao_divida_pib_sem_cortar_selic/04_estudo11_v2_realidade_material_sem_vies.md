# Estudo 11 (v2) — Realidade Material, Econometria Direta do Risco Fiscal e Teste Sem Viés das Alternativas para a Dívida/PIB

**Data da Execução:** Dezembro de 2026 (base local auditada 1995–2026)  
**Autoria Técnica:** Agente 2 — Econometrista e Modelador (`brasil_economia`)  
**Script Reproduzível (100% offline, `SEED = 202512`):** [`scripts/rodar_estudo11_v2_realidade_material.py`](scripts/rodar_estudo11_v2_realidade_material.py)  
**Bases de Saída Auditadas:**
- [`resultados/v2_blocoE1_econometria_risco_fiscal_real.csv`](resultados/v2_blocoE1_econometria_risco_fiscal_real.csv) (114 estimativas econométricas)
- [`resultados/v2_blocoE2_rotas_materiais_historicas.csv`](resultados/v2_blocoE2_rotas_materiais_historicas.csv) (18 episódios + 5 consolidações de rotas materiais)
- [`resultados/v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv`](resultados/v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv) (300.000 trajetórias MC + auditoria `v1 vs. v2`)
- [`resultados/resultados_estudo11_v2.json`](resultados/resultados_estudo11_v2.json) (saída estruturada integral; tempo total: `1.028,98 ms`; erro contábil máximo: `1,14e-13`)

---

## 0. Por Que Esta Versão 2 Foi Necessária (Auditoria de Viés da v1)

Uma auditoria técnica do código da v1 ([`scripts/rodar_estudo11_alternativas_divida.py`](scripts/rodar_estudo11_alternativas_divida.py)) revelou **dois vieses estruturais mainstream** embutidos nos Blocos 3 e 4:

1. **Contaminação do canal de taxa curta (`Selic`) nas lentes `EMP` e `SFC`:** A v1 aplicou um termo automático de queda do juro real neutro por superávit primário (`cred_prim_cut = 0,88` na `EMP` e `0,45` na `SFC`) e de alta da Selic por nível da dívida (`phi_d = 0,052` na `EMP` e `0,025` na `SFC`). Esse mecanismo **contrariava nossa própria evidência empírica dos Estudos 05 e 10**, que mostrou que superávit primário não derruba automaticamente a Selic curta no Brasil. Como consequência, a v1 inflou artificialmente a eficácia de ajustes fiscais puros (`A3`) e subestimou a rigidez estrutural do juro brasileiro sob Fed Alto (`US10Y = 4,75%`).
2. **Assimetria no tratamento de alternativas materiais estruturais:** Na v1, a lente `SFC` punia parcialmente o investimento público (`A2`) no cálculo de credibilidade fiscal (`-0,5 * d_obras_level`), e o cardápio não incluía duas alavancas estruturais reais debatidas fora do receituário fiscal tradicional:
   - **`A8` — Arquitetura Monetária & Crédito Produtivo Direcionado** (compulsórios vinculados a crédito produtivo reduzindo remuneração diária de caixa ocioso no BCB + financiamento de longo prazo BNDES/Finep para gargalos físicos de oferta);
   - **`A9` — Blindagem Externa Prudencial & Diversificação Exportadora** (IOF regulatório anticíclico sobre capital especulativo curto, alinhado ao *Integrated Policy Framework* do FMI, + política industrial/exportadora mitigando o vazamento externo do investimento).

**Regra metodológica da v2 (Protocolo Anti-Viés):** Em vez de presumir dogmas ortodoxos (*"superávit derruba a Selic automaticamente"*) ou heterodoxos (*"dívida e balanço de pagamentos nunca impõem restrição"*), a v2 **estima diretamente nos dados reais (Bloco E1)** onde o risco fiscal existe e onde **não** existe, examina a **realidade material das 4 rotas históricas concretas (Bloco E2)** e recalibra as simulações com **3 lentes verdadeiramente puras** (`EMP_PURA`, `HET_PURA` e `ORT_PURA`), comparando explicitamente `v1 vs. v2` (Bloco E3).

---

## 1. Bloco E1 — Econometria Direta: Onde o "Risco Fiscal" Existe e Onde NÃO Existe?

> **Camada de Dado Empírico (Fato Observado):**  
> - **Brasil Mensal (`2002–2026`):** `painel_brasil_juro_real_exante_mensal.csv` + `painel_bcb_mensal_1989_2026.csv` + séries brutas oficiais BCB SGS `5793` (NFSP Primário 12m, sinal invertido para convenção `positivo = superávit` e validado em 100% contra `painel_anual_expandido.csv`), BCB SGS `4513` (DLSP % PIB), BCB SGS `13762` (DBGG % PIB), FRED `DGS10` (US10Y) e `FEDFUNDS`, e Ipeadata `JPM366_EMBI366` (EMBI+ Brasil em p.p., `100 bps = 1 p.p.`). Estimação via OLS com erros-padrão **Newey-West HAC (`12 lags`, kernel de Bartlett)** em nível, em diferenças de 12 meses (`Δ12m`) e em **Projeções Locais de Jordà (`h = 0, 3, 6, 12` meses)**.  
> - **Painel Internacional 16 Países (`1995–2025`):** `painel_fiscal_vs_juros_16paises.csv`, estimação **TWFE (efeitos fixos de país + ano)** com erros-padrão **clusterizados por país (CR1)** e inferência conservadora **$t(G-1)$** (Cameron & Miller), controlando por inflação (`CPI`) e crescimento real (`g`), com efeitos fixos de ano absorvendo choques globais (Fed/US10Y).

### 1.1. O Que NÃO Existe nos Dados Reais: O Canal "Superávit/Dívida → Taxa Básica Curta (Selic)"

Os dados brasileiros e internacionais **refutam categoricamente** a hipótese de que elevar o superávit primário ou reduzir a dívida derrube automaticamente a taxa básica real de curto prazo (`Selic` / `Swap 360d - Focus` / taxa de política do BC):

| Amostra / Modelo | Variável Dependente | Regressor Fiscal | $\hat{\beta}$ | $SE$ | $t$ | $p$-valor | Sig. | $N$ ($G$) | $R^2$ ($R^2_w$) |
|---|---|---|---:|---:|---:|---:|:---:|---:|---:|
| **Brasil Mensal** (Nível, HAC 12m, 2006–25) | Juro Real Curto (`Swap 360d - Focus`) | Primário 12m (% PIB) | `-0,0068` | `0,1555` | `-0,044` | `0,9653` | ns | 228 (1) | `0,7763` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–25) | Juro Real Curto (`Swap 360d - Focus`) | DBGG (% PIB) | `-0,0079` | `0,0306` | `-0,259` | `0,7958` | ns | 228 (1) | `0,7763` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–25) | Juro Real Curto (`Swap 360d - Focus`) | **US10Y (%) — Controle Externo** | **`+2,1063`** | `0,2089` | `10,083` | **`0,0000`** | **`***`** | 228 (1) | `0,7763` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–26) | Juro Real Curto (`Selic - Focus`) | Primário 12m (% PIB) | `-0,0099` | `0,2675` | `-0,037` | `0,9704` | ns | 239 (1) | `0,5980` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–26) | Juro Real Curto (`Selic - Focus`) | DBGG (% PIB) | `-0,0068` | `0,0503` | `-0,134` | `0,8931` | ns | 239 (1) | `0,5980` |
| **Brasil Mensal** (`Δ12m`, HAC 12m, 2007–25) | `Δ12m` Juro Real (`Swap 360d - Focus`) | `Δ12m` Primário (% PIB) | `+0,1429` | `0,1168` | `1,224` | `0,2224` | ns | 216 (1) | `0,6614` |
| **Brasil Mensal** (`Δ12m`, HAC 12m, 2007–25) | `Δ12m` Juro Real (`Swap 360d - Focus`) | `Δ12m` DBGG (% PIB) | `-0,0990` | `0,0830` | `-1,194` | `0,2340` | ns | 216 (1) | `0,6614` |
| **Brasil Mensal** (`Δ12m`, HAC 12m, 2007–25) | `Δ12m` Juro Real (`Swap 360d - Focus`) | **`Δ12m` US10Y (%)** | **`+1,2649`** | `0,2583` | `4,896` | **`0,0000`** | **`***`** | 216 (1) | `0,6614` |
| **Brasil Robustez** (2003–25, DLSP+FED) | Juro Real (`Swap 360d - Focus`) | Primário 12m (% PIB) | `+0,4899` | `0,1681` | `2,915` | `0,0039` | `***` | 275 (1) | `0,7449` |
| **Brasil Robustez** (2003–25, DLSP+FED) | Juro Real (`Swap 360d - Focus`) | DLSP (% PIB) | `+0,0237` | `0,0538` | `0,440` | `0,6604` | ns | 275 (1) | `0,7449` |
| **Painel 16 Países** (TWFE s/ TUR21, 95–24) | Taxa Básica Real Curta (%) | Primário (% PIB) | `+0,0243` | `0,0677` | `0,359` | `0,7246` | ns | 414 (16) | `0,6512` (`0,0539`) |
| **Painel 16 Países** (TWFE s/ TUR21, 95–24) | Taxa Básica Real Curta (%) | Dívida Bruta (% PIB) | `+0,0310` | `0,0178` | `1,743` | `0,1018` | ns | 414 (16) | `0,6512` (`0,0539`) |
| **Emergentes** (TWFE s/ TUR21, 95–24) | Taxa Básica Real Curta (%) | Primário (% PIB) | `+0,0883` | `0,1328` | `0,664` | `0,5251` | ns | 233 (9) | `0,6059` (`0,0268`) |
| **Emergentes** (TWFE s/ TUR21, 95–24) | Taxa Básica Real Curta (%) | Dívida Bruta (% PIB) | `+0,0182` | `0,0545` | `0,334` | `0,7472` | ns | 233 (9) | `0,6059` (`0,0268`) |
| **Avançados** (TWFE, 1995–2024) | Taxa Básica Real Curta (%) | Primário (% PIB) | `+0,1400` | `0,0794` | `1,763` | `0,1284` | ns | 181 (7) | `0,8620` (`0,4733`) |
| **Avançados** (TWFE, 1995–2024) | Taxa Básica Real Curta (%) | Dívida Bruta (% PIB) | `+0,0229` | `0,0107` | `2,130` | `0,0772` | `*` | 181 (7) | `0,8620` (`0,4733`) |

**Achado central 1:** Em **nenhuma** especificação (Brasil nível, Brasil `Δ12m`, Brasil 2003–2025 com DLSP/FEDFUNDS, Projeções Locais de Jordà `h = 0, 3, 6, 12m`, Painel 16 países ou subamostra Emergentes) o superávit primário derruba a taxa básica real curta. Pelo contrário, na amostra longa 2003–2025 (`N = 275`), o coeficiente de primário sobre `Swap - Focus` é positivo (`+0,4899***`, refletindo a coexistência histórica de superávits altos com juros reais extremos em 2003–2011), e nas Projeções Locais de Jordà para `Swap 360d - Focus` a resposta a `+1 p.p.` de choque mensal no primário é `+0,1825**` (`h=0`), `+0,4683**` (`h=3`), `+0,7036*` (`h=6`) e `+0,3558` (`p=0,6224`, ns em `h=12`). O determinante estatisticamente avassalador da taxa real curta brasileira é o **juro externo americano (`US10Y`: `+2,1063***` em nível; `+1,2649***` em `Δ12m`; `FEDFUNDS`: `+0,8573***`)**.

### 1.2. Onde o "Risco Fiscal" REALMENTE Existe nos Dados Materiais: Curva Longa (10Y), EMBI+ e Câmbio em Emergentes

Se a econometria refuta a "mágica de superávit derrubando a Selic", ela **também refuta** a visão ingênua de que a trajetória da dívida pública não tem preço na economia real. O risco fiscal aparece com alta significância estatística em **três canais específicos e mensuráveis**:

| Amostra / Modelo | Variável Dependente | Regressor Fiscal | $\hat{\beta}$ | $SE$ | $t$ | $p$-valor | Sig. | $N$ ($G$) | $R^2$ ($R^2_w$) |
|---|---|---|---:|---:|---:|---:|:---:|---:|---:|
| **Painel 16 Países** (TWFE s/ TUR21, 95–24) | **Título Soberano Longo 10Y Real (%)** | **Dívida Bruta (% PIB)** | **`+0,0231`** | `0,0050` | `4,624` | **`0,0009`** | **`***`** | 281 (11) | `0,9172` (`0,7088`) |
| **Avançados** (TWFE, 1995–2024) | **Título Soberano Longo 10Y Real (%)** | **Dívida Bruta (% PIB)** | **`+0,0231`** | `0,0042` | `5,453` | **`0,0016`** | **`***`** | 187 (7) | `0,9500` (`0,6653`) |
| **Emergentes** (TWFE s/ TUR21, 2000–24) | Título Soberano Longo 10Y Real (%) | Dívida Bruta (% PIB) | `+0,0629` | `0,0326` | `1,932` | `0,1489`† | ns† | 94 (4) | `0,9209` (`0,8256`) |
| **Brasil Mensal** (Nível, HAC 12m, 2006–24) | **Risco-País (`EMBI+ Brasil`, p.p.)** | **DBGG (% PIB)** | **`+0,0258`** | `0,0102` | `2,542` | **`0,0117`** | **`**`** | 212 (1) | `0,4903` |
| **Brasil Robustez** (2003–24, DLSP+FED) | **Risco-País (`EMBI+ Brasil`, p.p.)** | **DLSP (% PIB)** | **`+0,1036`** | `0,0321` | `3,231` | **`0,0014`** | **`***`** | 259 (1) | `0,6679` |
| **Emergentes** (TWFE s/ TUR21, 1996–24) | **Var. Câmbio Real Efetivo (`REER %`, WDI)**‡ | **Dívida Bruta (% PIB)** | **`-0,2001`** | `0,0336` | `-5,954` | **`0,0019`** | **`***`** | 166 (6) | `0,3991` (`0,0347`) |
| **Avançados** (TWFE, 1996–2024) | Var. Câmbio Real Efetivo (`REER %`, WDI)‡ | Dívida Bruta (% PIB) | `+0,0102` | `0,0208` | `0,489` | `0,6421` | ns | 179 (7) | `0,1550` (`0,0069`) |
| **Brasil Mensal** (Nível, HAC 12m, 2006–26) | **Câmbio Nominal (`100*ln USD/BRL`)** | **DBGG (% PIB)** | **`+3,7222`** | `0,4140` | `8,991` | **`0,0000`** | **`***`** | 239 (1) | `0,8760` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–26) | **Câmbio Efetivo Real (`100*ln REER BCB`)**‡ | **DBGG (% PIB)** | **`+1,5521`** | `0,2016` | `7,698` | **`0,0000`** | **`***`** | 238 (1) | `0,7902` |
| **Brasil Jordà LP** (`h = 0m`, HAC) | **Câmbio Nominal (`USD/BRL %`)** | **Choque `+1 p.p.` DBGG (`Δ1m`)** | **`+0,9653`** | `0,3667` | `2,632` | **`0,0091`** | **`***`** | 237 (1) | `0,1783` |
| **Brasil Jordà LP** (`h = 3m`, HAC) | **Câmbio Nominal (`USD/BRL %`)** | **Choque `+1 p.p.` DBGG (`Δ1m`)** | **`+2,2100`** | `0,8944` | `2,471` | **`0,0142`** | **`**`** | 236 (1) | `0,0749` |
| **Brasil Jordà LP** (`h = 6m`, HAC) | **Câmbio Nominal (`USD/BRL %`)** | **Choque `+1 p.p.` DBGG (`Δ1m`)** | **`+2,7544`** | `1,4045` | `1,961` | **`0,0511`** | **`*`** | 233 (1) | `0,0596` |
| **Brasil Jordà LP** (`h = 12m`, HAC) | Câmbio Nominal (`USD/BRL %`) | Choque `+1 p.p.` DBGG (`Δ1m`) | `+1,5543` | `1,8269` | `0,851` | `0,3958` | ns | 227 (1) | `0,0280` |
| **Brasil Mensal** (Nível, HAC 12m, 2006–26) | Inflação (`IPCA 12m`) | DBGG (% PIB) | `+0,0406` | `0,0831` | `0,489` | `0,6256` | ns | 239 (1) | `0,1707` |

*Notas metodológicas obrigatórias:*  
- † Em Emergentes `10Y Real`, há apenas `G = 4` países com série soberana 10Y contínua no painel IMF/BIS (`t(3) = 1,932 → p = 0,1489` conservador, embora o ponto estimado `+0,0629` seja quase 3× o global `+0,0231`).  
- ‡ **Atenção à convenção de sinal do câmbio real:** no WDI (`reer_wdi_idx`), **queda = depreciação real** (`-0,2001%***` em emergentes por `+1 p.p.` de dívida); no BCB SGS 11752 (`cambio_efetivo_real_idx`), **alta = depreciação real** (`+1,5521%***` no Brasil por `+1 p.p.` de DBGG). Ambos apontam **na mesma direção material**: mais dívida deprecia a moeda real em países emergentes, mas **não** em países avançados (`+0,0102%, p = 0,6421`).  
- **Cautela de identificação (Protocolo §3.4):** Regressões de séries temporais e TWFE medem **associações condicionais robustas**, não experimentos aleatórios perfeitos; choques comuns (recessões) elevam simultaneamente dívida e câmbio/spread. Ainda assim, a assimetria é estrutural e consistente entre metodologias independentes: **convergência quase exata entre `+0,0231 p.p.` na curva longa 10Y global (`p = 0,0009`) e `+0,0258 p.p.` no EMBI+ Brasil (`p = 0,0117`)**, enquanto o efeito direto na taxa curta (Selic) é estatisticamente indistinguível de zero.

### 1.3. Ponte Econométrica Direta (Bloco E1 → Lente `EMP_PURA` do Bloco E3)

O script extrai programaticamente os parâmetros de `EMP_PURA` aplicando uma regra sem viés (*entra na Selic apenas se `p < 0,10` com sinal econômico esperado; caso contrário, ZERO*):
- `cred_prim_cut_selic = 0,00` (Brasil `p = 0,9653`; Emergentes `p = 0,5251`);
- `phi_d_selic = 0,00` (Brasil `p = 0,7958`; Emergentes `p = 0,7472`; Todos s/ TUR21 `p = 0,1018`);
- `phi_d_long = 0,0245` p.p. na curva longa (`10Y` / NTN-B / prefixados) por `+1 p.p.` de dívida — média exata entre `0,0231` (10Y global, `p = 0,0009`) e `0,0258` (EMBI+ Brasil, `p = 0,0117`), com convexidade suave na curva longa acima de `105%` DBGG (`0,0192`, calibrada pela distância até o ponto estimado emergente `0,0629`);
- `sens_fx_div_fluxo = 0,2001%` de depreciação cambial real por `+1 p.p.` de aumento da dívida (TWFE Emergentes `REER`, `p = 0,0019`).

---

## 2. Bloco E2 — Evidência Material das 4 Rotas Históricas Concretas (`1995–2025`)

> **Camada de Dado Empírico (Fato Observado):** Cruzamento dos 18 episódios internacionais de queda sustentada de dívida (`>= 10 p.p.` em 4 a 12 anos, `bloco1_episodios_desalavancagem_internacional.csv`) com indicadores materiais de `painel_austeridade_internacional.csv`, `painel_fiscal_vs_juros_16paises.csv`, `painel_estudo06_produtividade_poupanca_11paises.csv` e `painel_fgv_investimento_publico_1947_2025.csv`.

### 2.1. Consolidação Comparada das 4 Rotas Materiais (+ Casos Especiais)

| Rota Material (Países) | Dur. (a) | `ΔDívida` (p.p.) | PIB Real (%) | Primário (% PIB) | Juro Real Impl. (%) | CPI (%) | FBKF (% PIB) | Indústria (% PIB) | Desemp. (%) (`Δ`) | Poupança (% PIB) | Var. REER (%) | Export. (% PIB) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Rota A — Ajuste Fiscal + Exportação/Câmbio** (`CAN, SWE, DEU, LVA`, `N=4`) | `10,25` | `-24,22` | `2,83` | `+3,30` | `+2,55` | `1,73` | `21,50` | `16,13` | `8,27` (`-6,65`) | `27,98`* | `+0,46` | `48,37` |
| **Rota B — Crescimento Produtivo/Industrial Forte** (`IDN, TUR, IND, COL, ZAF, CHL, POL`, `N=7`) | `9,29` | `-26,23` | **`5,42`** | `+1,46` | **`+0,72`** | `8,12` | **`24,07`** | **`16,19`** | N/D | `23,85` | `+7,90` | N/D |
| **Rota C — Superávit Pesado c/ Juro Extremo** (`BRA 2002–2013`, `N=1`) | `11,00` | `-16,50` | `3,78` | **`+4,37`** | **`+5,25`** | `6,35` | `18,86` | `13,20` | `8,98` (`-3,57`) | `18,09` | **`+41,88`** | **`13,19`** |
| **Rota D — Pós-COVID / Inflação sobre Prefixados** (`GRC, PRT, ITA, JPN`, `N=4`) | `4,00` | `-32,50` | `3,59` | `-0,74` | `-1,93` | `3,76` | `21,30` | `13,95` | `8,80` (`-2,97`) | `27,26` | `-7,99` | `40,95` |
| *Casos Especiais / Outliers* (`ARG 02–11, IRL 12–24`, `N=2`) | `10,50` | `-94,45` | `7,08` | `+1,46` | `-2,93` | `5,36` | `22,65` | `24,12` | `8,61` (`-11,78`) | N/D | `-7,28` | `76,09` |

*\*Poupança na Rota A disponível para `DEU` (`27,98%`); `FBKF` e `Indústria` na Rota B disponíveis para `IND, CHL, POL, ZAF` (`N=4`); `REER` na Rota B disponível para `COL, ZAF, CHL, POL` (`N=4`). Para o Brasil (`2003–2013`), o investimento público total FGV (`painel_fgv_investimento_publico_1947_2025.csv`) teve média de **`3,44%` PIB** (Governo Geral: `2,03%` PIB).*

### 2.2. Lições Materiais Concretas de Cada Rota para o Brasil de 2026

1. **Rota A (`CAN, SWE, DEU, LVA`) — Por que a "austeridade expansionista" funcionou lá e encontra barreira aqui:** Esses 4 países combinaram superávit primário alto (`+3,30%` PIB) com economias **hiper-exportadoras (`48,37%` PIB em exportações — 3,7× a abertura brasileira de `13,19%`)**, juro real implícito moderado (`+2,55%`) e câmbio real estável ou depreciado (`SWE -17,73%`, `DEU -4,46%`). Quando o Estado cortou gasto, a demanda externa absorveu a folga e o desemprego caiu `-6,65 p.p.`. No Brasil fechado (`13,2%` exportações/PIB) e com juro real de `~8%`, austeridade pura não conta com motor exportador automático equivalente.
2. **Rota B (`IDN, TUR 2001–13, IND, COL, ZAF, CHL, POL`) — O caminho real dos emergentes:** Esses 7 emergentes reduziram em média **`-26,23 p.p.`** da dívida/PIB — **mais que a Rota A** — com menos da metade do superávit primário (`+1,46%` PIB), incluindo casos de sucesso **com déficit primário estrutural** (**Índia 2003–2014:** `ΔDívida = -18,3 p.p.` com primário de **`-2,70%` PIB**, `PIB = 6,87%`, **`FBKF = 33,08%` PIB**, `Poupança = 35,22%` PIB; **Polônia 1995–2000:** `ΔDívida = -12,3 p.p.` com primário de `-0,20%` PIB, `PIB = 5,42%`, `FBKF = 22,79%` PIB). As **condições materiais indispensáveis** foram: (i) investimento muito alto (`FBKF 24,07%` PIB vs. `18,86%` no Brasil), (ii) indústria de transformação preservada (`16,19%` PIB vs. `13,20%` no Brasil), (iii) crescimento real acima de `5,4%` ao ano e (iv) **juro real implícito médio de apenas `+0,72%`** (contra `+5,25%` no Brasil!).
3. **Rota C (`BRA 2002–2013`) — O paradoxo brasileiro:** O Brasil realizou um esforço primário acumulado de **`-48,05 p.p.`** (`+4,37%` PIB/ano, conceito FMI) e cresceu `3,78%` ao ano (`-24,57 p.p.` no denominador), com apreciação cambial real acumulada de `+41,88%` no boom de commodities. Mesmo assim, a dívida caiu apenas `-16,50 p.p.` porque o **juro real implícito de `+5,25%`** — o mais alto dos 18 episódios mundiais — consumiu **`+35,74 p.p.`** (74% de todo o superávit!).
4. **Rota D (`GRC, PRT, ITA, JPN`) — Irreplicável sob a arquitetura do passivo brasileiro:** Reduções médias de `-32,50 p.p.` em apenas 4 anos ocorreram com déficit primário (`-0,74%` PIB) e juro real implícito negativo (`-1,93%`) porque a dívida desses países estava travada em **títulos prefixados longos (`ATM ~8a`)** quando veio o choque inflacionário pós-COVID. Como auditado no Bloco 2 da v1, no Brasil **`77,9%` da DBGG é indexada à Selic ou ao IPCA**, tornando a inflação surpresa contraproducente.

---

## 3. Bloco E3 — Simulação Descontaminada (`2027–2036`, `10.000` MC) e Auditoria `v1 vs. v2`

> **Camada de Premissas Estruturais (Transparência Total):**  
> Todas as simulações partem do balanço auditado de fim de 2026 (`DBGG = 83,70%`, `DLSP = 69,34%`, `Ativos = 14,36%`, `Reservas = 16,86%`, `Primário = -0,52%`, `LFT = 51,5%`, `ATM = 4,0a`), sob restrição externa dura **`US10Y = 4,75%`** (`r_eua = 2,25%`), `10.000` sorteios Monte Carlo correlacionados via Cholesky (`SEED = 202512`) e identidade contábil exata `DLSP = DBGG + DVR - Ativos` (erro máximo observado: `1,14e-13`).

### 3.1. Parâmetros-Chave das 3 Lentes Puras (Zero Contaminação Cruzada)

| Parâmetro Estrutural | `EMP_PURA` (Disciplinada pelo Bloco E1) | `HET_PURA` (Estruturalista Material) | `ORT_PURA` (Novo-Keynesiana Pura) |
|---|---:|---:|---:|
| `cred_prim_cut_selic` (Superávit derruba Selic curta) | **`0,00`** (E1: `p = 0,965`) | **`0,00`** (decisão política/inst.) | `1,45` (âncora fiscal completa) |
| `phi_d_selic` (Dívida sobe Selic curta) | **`0,00`** (E1: `p = 0,747`) | **`0,00`** (sem prêmio na curta) | `0,075` (+ `0,032` >105% DBGG) |
| `phi_d_long` (Dívida sobe curva longa 10Y/NTN-B) | **`0,0245`** (E1: `p = 0,001/0,012`) | `0,0150` (duração suave) | `0,0550` (+ `0,025` >105%) |
| `sens_fx_div_fluxo` (Dívida deprecia câmbio real) | **`0,2001`** (E1 EM: `p = 0,0019`) | `0,1200` (restrição externa) | `0,2500` (fuga de capital) |
| `full_emp_pi_obras` (Punição inflac. em obras `A2`) | `0,04` (baixo, gargalos) | **`0,00`** (zero punição) | `0,16` (pleno emprego rígido) |
| `obras_penal_cred` (Obras punem credibilidade) | **`0,00`** | **`0,00`** | `0,50` |
| `k_obras` / `kv_ptf_boost` (Multiplicador + Kaldor) | `1,15` / `1,05` | `1,45` / `1,20` | `0,75` / `0,92` |
| `ext_drag_base` / `ext_fx_leakage` (`β_FBKF→TC=-0,85`) | `0,22` / `0,85` | `0,30` / `1,15` *(restrição real!)* | `0,25` / `0,90` |
| `a8_eff_r` / `a8_eff_g` (Arquitetura Monet./Crédito) | `-0,75 p.p.` / `+0,28 p.p.` | `-1,25 p.p.` / `+0,45 p.p.` | `-0,35 p.p.` / `+0,10 p.p.` |
| `a9_ext_mitig` / `a9_reg_prem` (Blindagem Externa) | `-55%` vazam. / `+0,05` | `-70%` vazam. / `0,00` | `-35%` vazam. / `+0,20` |

*Custos fiscais explícitos em todas as 3 lentes (zero almoço grátis):* `A8` custa `-0,20%` PIB/ano no primário (equalização BNDES/Finep); `A9` custa `-0,05%` PIB/ano líquido (fomento exportador menos IOF regulatório); `A2` custa `-0,55%` PIB/ano (ou `-1,10%` PIB/ano no `P_HET_MAT`, levando GND 4 de `0,55%` para `1,65%` PIB).

### 3.2. Verificação de Transparência (`v1 vs. v2`): Quanto do Resultado de `A3` Era Aritmética Real vs. Viés de Selic?

| Lente (`v2` vs. `v1`) | Cenário | `DLSP 2036` (`v1`) | `DLSP 2036` (`v2`) | `ΔDLSP vs C0` (`v1`) | `ΔDLSP vs C0` (`v2`) | Dif. Efeito (`v2 - v1`) | `ΔSelic Real` (`v1` → `v2`) | `PIB vs C0` (`v1` → `v2`) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **`EMP_PURA`** (`EMP`) | **`A3_ARIT`** | `106,66%` | `104,87%` | **`-30,03 p.p.`** | **`-15,71 p.p.`** | **`+14,32 p.p.`** | **`-2,50` → `-0,08 p.p.`** | `+1,88%` → **`-0,52%`** |
| **`EMP_PURA`** (`EMP`) | `A2` | `131,43%` | `116,52%` | `-5,26 p.p.` | `-4,06 p.p.` | `+1,20 p.p.` | `-0,34` → `-0,05 p.p.` | `+6,54%` → `+6,23%` |
| **`EMP_PURA`** (`EMP`) | `A1` | `126,97%` | `117,19%` | `-9,72 p.p.` | `-3,39 p.p.` | `+6,33 p.p.` | `-1,01` → `-0,36 p.p.` | `+1,03%` → `+0,57%` |
| **`EMP_PURA`** (`EMP`) | `P_ORT` (`P1`) | `83,43%` | `85,94%` | `-53,26 p.p.` | `-34,64 p.p.` | `+18,62 p.p.` | `-5,02` → `-1,39 p.p.` | `+8,80%` → `+5,22%` |
| **`EMP_PURA`** (`EMP`) | `P_HET_MAT` (`P2`) | `88,93%` | `88,88%` | `-47,76 p.p.` | `-31,70 p.p.` | `+16,06 p.p.` | `-5,17` → `-2,22 p.p.` | `+14,04%` → **`+16,12%`** |
| **`EMP_PURA`** (`EMP`) | `P_CONV_V2` (`P3`) | `62,07%` | **`78,24%`** | `-74,62 p.p.` | `-42,34 p.p.` | `+32,28 p.p.` | `-7,41` → `-2,66 p.p.` | `+18,36%` → `+15,32%` |
| **`HET_PURA`** (`SFC`) | **`A3_ARIT`** | `104,22%` | `103,96%` | **`-20,56 p.p.`** | **`-15,85 p.p.`** | **`+4,71 p.p.`** | **`-0,88` → `-0,02 p.p.`** | `+0,26%` → **`-0,40%`** |
| **`HET_PURA`** (`SFC`) | `A2` | `117,65%` | `114,50%` | `-7,13 p.p.` | `-5,31 p.p.` | `+1,82 p.p.` | `-0,22` → `-0,01 p.p.` | `+7,93%` → `+6,95%` |
| **`HET_PURA`** (`SFC`) | `A1` | `119,75%` | `117,16%` | `-5,03 p.p.` | `-2,65 p.p.` | `+2,38 p.p.` | `-0,50` → `-0,29 p.p.` | `+0,48%` → `+0,34%` |
| **`HET_PURA`** (`SFC`) | `P_ORT` (`P1`) | `84,64%` | `86,89%` | `-40,14 p.p.` | `-32,92 p.p.` | `+7,22 p.p.` | `-2,61` → `-1,13 p.p.` | `+5,91%` → `+4,64%` |
| **`HET_PURA`** (`SFC`) | `P_HET_MAT` (`P2`) | `86,18%` | **`83,45%`** | `-38,60 p.p.` | `-36,36 p.p.` | `+2,24 p.p.` | `-3,13` → `-2,35 p.p.` | `+12,78%` → **`+19,41%`** |
| **`HET_PURA`** (`SFC`) | `P_CONV_V2` (`P3`) | `63,88%` | **`75,41%`** | `-60,90 p.p.` | `-44,40 p.p.` | `+16,50 p.p.` | `-4,67` → `-2,60 p.p.` | `+15,05%` → `+16,96%` |
| **`ORT_PURA`** (`NK`) | **`A3_ARIT`** | `107,46%` | `108,93%` | `-46,35 p.p.` | `-51,00 p.p.` | `-4,65 p.p.` | `-4,65` → `-4,57 p.p.` | `+5,14%` → `+5,36%` |
| **`ORT_PURA`** (`NK`) | `P_ORT` (`P1`) | `80,30%` | `80,30%` | `-73,51 p.p.` | `-79,63 p.p.` | `-6,12 p.p.` | `-8,04` → `-8,28 p.p.` | `+14,06%` → `+14,52%` |
| **`ORT_PURA`** (`NK`) | `P_HET_MAT` (`P2`) | `90,88%` | `110,89%` | `-62,93 p.p.` | `-49,04 p.p.` | `+13,89 p.p.` | `-7,51` → `-5,18 p.p.` | `+17,43%` → `+14,95%` |
| **`ORT_PURA`** (`NK`) | `P_CONV_V2` (`P3`) | `59,13%` | `84,39%` | `-94,68 p.p.` | `-75,54 p.p.` | `+19,14 p.p.` | `-10,33` → `-8,48 p.p.` | `+24,38%` → `+20,12%` |

**Decomposição exata do viés de `A3` (Renúncias `-30%` + Progressividade = `+1,78%` PIB/ano):**
- Na lente **`EMP_PURA`**: **`47,7%`** (`-14,32 p.p.`) da queda de DLSP atribuída a `A3` na v1 (`-30,03 p.p.`) era **viés artificial de "superávit derrubando Selic"** (`ΔSelic = -2,50 p.p.` na v1 vs. `-0,08 p.p.` na v2). Os **`52,3%`** restantes (**`-15,71 p.p.`**) são **aritmética fiscal material real** (fluxo `-s` acumulado + menor estoque rolando juros + alívio de `-0,54 p.p.` na curva longa `10Y/NTN-B`, que cai de `8,99%` para `8,45%`). Sem a queda mágica da Selic, o PIB de `A3_ARIT` deixa de ser "expansionista" (`+1,88%` na v1) e passa a ter leve custo contracionista real (**`-0,52%`**), embora a Renda dos 40% mais pobres ainda fique positiva (**`+0,21%`**) graças à progressividade tributária.
- Na lente **`HET_PURA`**: **`22,9%`** (`-4,71 p.p.`) do efeito de `A3` na `SFC` da v1 era contaminação ortodoxa; na aritmética real pura, `A3_ARIT` entrega **`-15,85 p.p.`** (`ΔSelic = -0,02 p.p.`, `PIB = -0,40%`, `Renda40 = +0,48%`).
- Na lente **`ORT_PURA`**: mantendo o dogma completo de credibilidade fiscal na Selic, `A3` derruba a Selic em `-4,57 p.p.` e a DLSP em `-51,00 p.p.` com expansão de `+5,36%` no PIB — demonstrando matematicamente que a "austeridade expansionista" depende 100% da premissa teórica `ORT_PURA`, que o Bloco E1 não confirma nos dados reais.

### 3.3. Resultados Completos dos 10 Cenários na v2 (`2036`, Mediana de 10.000 MC sob `US10Y = 4,75%`)

#### A. Lente `EMP_PURA` (Empírica Pura — 100% Calibrada pelo Bloco E1)

| Cenário | `DBGG 2036` (P10–P90) | `DLSP 2036` (P10–P90) | `ΔDLSP` vs `C0` | `rPol` (Selic) | `r10Y` (NTN-B) | Juros NFSP | Primário | `PIB` vs `C0` | `Renda40` vs `C0` | `IPCA` | `P(DLSP≤70)` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C0` Inércia** | `137,76` (`125,6–151,4`) | `120,58` (`112,3–129,5`) | `0,00` | `7,61%` | `8,99%` | `12,21%` | `-0,64%` | `0,00%` | `0,00%` | `3,25%` | `0,0%` |
| **`A1` Dívida LP** | `129,19` (`117,8–141,9`) | `117,19` (`109,3–125,4`) | `-3,39` | `7,25%` | `8,46%` | `11,47%` | `-0,59%` | `+0,57%` | `+0,58%` | `3,24%` | `0,0%` |
| **`A2` Crescimento** | `132,42` (`120,6–145,5`) | `116,52` (`108,4–125,1`) | `-4,06` | `7,56%` | `8,84%` | `11,63%` | `-0,51%` | `+6,23%` | `+7,58%` | `3,17%` | `0,0%` |
| **`A3_ARIT` Renún.+Prog.** | `121,24` (`109,5–134,3`) | `104,87` (`96,8–113,3`) | `-15,71` | `7,53%` | `8,45%` | `10,50%` | `+0,96%` | `-0,52%` | `+0,21%` | `3,13%` | `0,0%` |
| **`A7` Resíduo Brasil** | `111,50` (`101,0–123,1`) | `96,98` (`89,7–104,6`) | **`-23,60`** | `5,07%` | `5,81%` | `7,45%` | `-0,03%` | `+6,01%` | `+6,10%` | `3,11%` | `0,0%` |
| **`A8` Arq. Mon./Créd.** | `128,48` (`116,9–141,3`) | `111,83` (`104,1–120,0`) | `-8,75` | `6,81%` | `7,97%` | `10,14%` | `-0,54%` | `+2,83%` | `+3,93%` | `2,92%` | `0,0%` |
| **`A9` Blind. Externa** | `135,14` (`123,6–148,1`) | `119,38` (`111,0–128,5`) | `-1,20` | `7,58%` | `8,95%` | `11,90%` | `-0,53%` | `+1,56%` | `+1,61%` | `3,16%` | `0,0%` |
| **`P_ORT` Fiscal-Ort.** | `96,85` (`86,4–108,4`) | `85,94` (`78,3–94,0`) | `-34,64` | `6,22%` | `6,68%` | `7,52%` | `+1,64%` | `+5,22%` | `+5,30%` | `3,02%` | `0,3%` |
| **`P_HET_MAT` Estrut.** | `97,03` (`87,9–107,4`) | `88,88` (`82,1–96,3`) | `-31,70` | `5,39%` | `5,96%` | `6,92%` | `+0,90%` | **`+16,12%`** | **`+20,93%`** | `2,73%` | `0,0%` |
| **`P_CONV_V2` Converg.** | **`84,70`** (`75,5–95,0`) | **`78,24`** (`71,1–86,0`) | **`-42,34`** | **`4,95%`** | **`5,33%`** | **`5,84%`** | **`+1,69%`** | `+15,32%` | `+18,07%` | `2,72%` | **`6,8%`** |

#### B. Lente `HET_PURA` (Heterodoxa-Estrutural Material Pura — Com Restrição Externa Real)

| Cenário | `DBGG 2036` | `DLSP 2036` | `ΔDLSP` vs `C0` | `rPol` | `r10Y` | Juros NFSP | Primário | `PIB` vs `C0` | `Renda40` vs `C0` | `IPCA` | `P(DLSP≤70)` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C0` Inércia** | `135,79` | `119,81` | `0,00` | `7,48%` | `8,31%` | `11,61%` | `-0,63%` | `0,00%` | `0,00%` | `3,11%` | `0,0%` |
| **`A1` Dívida LP** | `128,16` | `117,16` | `-2,65` | `7,19%` | `7,94%` | `11,06%` | `-0,59%` | `+0,34%` | `+0,35%` | `3,10%` | `0,0%` |
| **`A2` Crescimento** | `129,45` | `114,50` | `-5,31` | `7,47%` | `8,22%` | `11,02%` | `-0,42%` | `+6,95%` | `+8,56%` | `3,05%` | `0,0%` |
| **`A3_ARIT` Renún.+Prog.** | `119,61` | `103,96` | `-15,85` | `7,46%` | `8,04%` | `10,14%` | `+1,00%` | `-0,40%` | `+0,48%` | `3,05%` | `0,0%` |
| **`A7` Resíduo Brasil** | `114,24` | `99,96` | `-19,85` | `5,28%` | `5,82%` | `7,69%` | `-0,16%` | `+4,55%` | `+4,61%` | `3,02%` | `0,0%` |
| **`A8` Arq. Mon./Créd.** | `122,32` | `106,83` | `-12,98` | `6,36%` | `6,93%` | `8,71%` | `-0,40%` | `+4,00%` | `+5,11%` | `2,52%` | `0,0%` |
| **`A9` Blind. Externa** | `131,44` | `117,35` | `-2,46` | `7,42%` | `8,24%` | `11,10%` | `-0,43%` | `+2,37%` | `+2,42%` | `2,99%` | `0,0%` |
| **`P_ORT` Fiscal-Ort.** | `97,64` | `86,89` | `-32,92` | `6,35%` | `6,69%` | `7,61%` | `+1,60%` | `+4,64%` | `+4,62%` | `2,97%` | `0,1%` |
| **`P_HET_MAT` Estrut.** | `90,61` | `83,45` | `-36,36` | `5,13%` | `5,41%` | `5,95%` | `+1,05%` | **`+19,41%`** | **`+24,98%`** | `2,31%` | `0,1%` |
| **`P_CONV_V2` Converg.** | **`81,43`** | **`75,41`** | **`-44,40`** | **`4,88%`** | **`5,08%`** | **`5,37%`** | **`+1,86%`** | `+16,96%` | `+20,00%` | `2,44%` | **`14,4%`** |

#### C. Lente `ORT_PURA` (Ortodoxa / Novo-Keynesiana Pura — Contraste Transparente)

| Cenário | `DBGG 2036` | `DLSP 2036` | `ΔDLSP` vs `C0` | `rPol` | `r10Y` | Juros NFSP | Primário | `PIB` vs `C0` | `Renda40` vs `C0` | `IPCA` | `P(DLSP≤70)` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C0` Inércia** | `180,75` | `159,93` | `0,00` | `14,14%` | `18,20%` | `26,20%` | `-1,27%` | `0,00%` | `0,00%` | `4,77%` | `0,0%` |
| **`A1` Dívida LP** | `157,38` | `142,29` | `-17,64` | `13,03%` | `16,44%` | `20,38%` | `-1,09%` | `+1,81%` | `+2,23%` | `4,59%` | `0,0%` |
| **`A2` Crescimento** | `178,73` | `158,35` | `-1,58` | `14,09%` | `18,15%` | `25,79%` | `-1,32%` | `+4,78%` | `+5,83%` | `4,69%` | `0,0%` |
| **`A3_ARIT` Renún.+Prog.** | `126,26` | `108,93` | `-51,00` | `9,57%` | `11,17%` | `13,17%` | `+0,88%` | `+5,36%` | `+7,59%` | `3,80%` | `0,0%` |
| **`A7` Resíduo Brasil** | `131,12` | `114,54` | `-45,39` | `8,88%` | `10,97%` | `13,29%` | `-0,33%` | `+10,03%` | `+11,54%` | `3,97%` | `0,0%` |
| **`A8` Arq. Mon./Créd.** | `177,03` | `155,77` | `-4,16` | `13,71%` | `17,70%` | `24,98%` | `-1,37%` | `+0,92%` | `+2,05%` | `4,70%` | `0,0%` |
| **`A9` Blind. Externa** | `183,28` | `163,11` | `+3,18` | `14,35%` | `18,48%` | `26,85%` | `-1,29%` | `+0,24%` | `+0,33%` | `4,75%` | `0,0%` |
| **`P_ORT` Fiscal-Ort.** | **`90,88`** | **`80,30`** | **`-79,63`** | `5,86%` | `6,27%` | `6,76%` | **`+1,80%`** | `+14,52%` | `+16,77%` | `3,11%` | **`12,3%`** |
| **`P_HET_MAT` Estrut.** | `122,48` | `110,89` | `-49,04` | `8,96%` | `10,73%` | `12,54%` | `+0,01%` | `+14,95%` | `+20,34%` | `3,97%` | `0,0%` |
| **`P_CONV_V2` Converg.** | `91,77` | `84,39` | `-75,54` | **`5,66%`** | `6,35%` | `7,01%` | `+1,34%` | **`+20,12%`** | **`+24,79%`** | `3,09%` | `3,7%` |

---

## 4. Síntese Sem Dogmatismo: O Que a Realidade Material Realmente Permite Concluir

### 4.1. O Que Cai por Terra dos Dois Lados (Refutações Empíricas)
1. **Cai a ilusão ortodoxa de "superávit derrubando Selic curta":** Sem o viés da v1, quase metade (`47,7%`) da eficácia atribuída a `A3` na lente empírica desaparece. O pacote `P_ORT` sem reformas estruturais de crédito/externo (`A8/A9`) fica preso em crescimento modesto (`+4,6%` a `+5,2%` em 10 anos nas lentes `HET_PURA`/`EMP_PURA`), Selic real acima de `6,2%` e `DLSP` ainda em `86%–87%`.
2. **Cai a ilusão heterodoxa de "crescer sem restrição externa nem âncora fiscal":** `A2` isolado entrega apenas `-4,06 p.p.` (`EMP_PURA`) a `-5,31 p.p.` (`HET_PURA`) na DLSP porque o juro real de `~7,5%` sobre `77,9%` de dívida indexada + o vazamento de importações (`β_FBKF → ΔTC = -0,85***`) corroem o ganho do denominador. Mesmo no `P_HET_MAT` completo (`A1 + A2 1,65% + A3 65% + A8 + A9`), a ausência de `A4` e de maior esforço fiscal deixa a DLSP em `83,45%–88,88%` (`110,89%` na `ORT_PURA`), ainda distante da estabilização abaixo de `70%`.

### 4.2. O Que Funciona de Verdade na Realidade Material (Consenso Robusto)
1. **A maior alavanca isolada sem viés é quebrar o Resíduo Brasil e a arquitetura monetária/creditícia (`A7 + A8`):** Em `EMP_PURA`, `A7` (`-23,60 p.p.`) e `A8` (`-8,75 p.p.`, ou `-12,98 p.p.` em `HET_PURA`) atacam diretamente o único motivo pelo qual o Brasil 2002–2013 teve juro real implícito de `+5,25%` enquanto emergentes da Rota B operaram a `+0,72%`.
2. **A combinação `A2 + A1 + A8 + A9` muda o patamar do lado real sem destruir contas externas:** No `P_HET_MAT`, essa agenda combinada com justiça tributária moderada (`A3 65%`, zero cortes sociais) entrega **`+16,12%` a `+19,41%` de PIB** e **`+20,93%` a `+24,98%` de Renda 40%**, derruba a Selic real para `5,13%–5,39%` e o IPCA para `2,31%–2,73%`, superando `P_ORT` na `HET_PURA` (`DLSP 83,45%` vs. `86,89%`) e empatando em DBGG na `EMP_PURA` (`97,03%` vs. `96,85%`) com **3× mais crescimento**. O papel de `A9` é estratégico: isoladamente reduz pouco a dívida (`-1,20` a `-2,46 p.p.`), mas impede que o boom de investimento exploda o câmbio real (`92,3–97,8` em 2036 vs. `113,8` na inércia).
3. **O alerta realista do `P_CONV_V2` sob Fed Alto (`US10Y = 4,75%`):** O `P_CONV_V2` vence simultaneamente nas lentes `EMP_PURA` (`DBGG 84,70%`, `DLSP 78,24%`, `PIB +15,32%`, `Renda40 +18,07%`) e `HET_PURA` (`DBGG 81,43%`, `DLSP 75,41%`, `PIB +16,96%`, `Renda40 +20,00%`), mantendo excelente desempenho também na `ORT_PURA` (`DLSP 84,39%`, `PIB +20,12%`). Contudo, **sem o viés mágico da v1**, mesmo esse pacto amplo apenas **estabiliza a DBGG no patamar atual (`81%–85%`)** e leva a DLSP à faixa `75%–78%` (`P(DLSP ≤ 70%) = 6,8%` a `14,4%`). Para empurrar a DLSP abaixo de `70%` com alta probabilidade sob Fed Alto, seria necessário combinar **todas** essas reformas estruturais (`A1 + A2 + A7 + A8 + A9`) com um primário estrutural ainda mais elevado (`~+2,2%` a `+2,5%` PIB via dose plena de `A3` e `A4`) — ou contar com alívio exógeno do ciclo de juros americanos.

---

## 5. Limitações Estatísticas, Premissas Disputadas e Trade-offs

1. **Endogeneidade e identificação causal (Bloco E1):** As regressões mensais (HAC) e o painel TWFE estimam relações parciais condicionais, não choques fiscais narrativos puros (estilo Romer & Romer). Recessões simultâneas podem puxar dívida para cima e taxas curtas para baixo (política anticíclica), atenuando o coeficiente da dívida sobre a Selic — mas essa mesma endogeneidade também afetaria a curva longa `10Y` e o `EMBI+`, onde o sinal positivo aparece forte e significativo (`p = 0,0009` e `p = 0,0117`).
2. **Pequeno número de clusters na 10Y de emergentes (`G = 4`):** Apenas 4 economias emergentes no painel IMF/BIS possuem série soberana de 10 anos contínua de 2000–2024; por isso a calibração de `EMP_PURA` ancora `phi_d_long` nas duas estimativas com maior poder estatístico (`10Y` global `N=281, G=11, p=0,0009` e `EMBI+` Brasil `N=212, p=0,0117`).
3. **Trade-offs de implementação de `A8` e `A9`:** Compulsórios vinculados a crédito produtivo (`A8`) exigem governança técnica rigorosa (evitando captura setorial, subsídios regressivos e má alocação de capital, risco explicitamente modelado na lente `ORT_PURA`); controles prudenciais de fluxo de capital (`A9`, IOF anticíclico) funcionam melhor como suavizadores de volatilidade (IMF IPF), não como substitutos permanentes de solvência fiscal ou de produtividade industrial exportadora.
4. **Cobertura parcial de indicadores materiais na Rota B (Bloco E2):** Nas bases locais processadas, `Desemprego` não está disponível para o grupo emergente da Rota B e `FBKF`/`Indústria` cobrem 4 dos 7 episódios (`IND, CHL, POL, ZAF`); todas as médias por rota foram computadas exclusivamente sobre observações válidas, sem imputação.

---

## 6. Auditoria de Reprodutibilidade e Desempenho

- **Ambiente:** Python `3.14.7` (Windows 11), NumPy/Pandas/SciPy puro, 100% offline, `SEED = 202512`.
- **Tempos de execução medidos:** Bloco E1 (`114` regressões/LP/TWFE) = **`333,03 ms`** | Bloco E2 (`18` episódios × 4 bases) = **`68,69 ms`** | Bloco E3 (`300.000` trajetórias MC + auditoria `v1 vs. v2`) = **`621,47 ms`** | **Total = `1.028,98 ms` (`1,03 s`)**.
- **Fechamento contábil verificado:** Erro máximo da identidade `DLSP = DBGG + DVR - Ativos` em todas as `300.000` trajetórias = **`1,14e-13`** (muito abaixo do limite obrigatório `< 1e-12`).
