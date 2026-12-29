# Estudo 11 — Curadoria Bibliográfica e Empírica: Alternativas Reais para Reduzir a Relação Dívida/PIB no Brasil sem Depender Apenas de Cortar a Selic

**Etapa:** 01 — Curadoria de Literatura Internacional, Balanço Público Brasileiro (`2025–2026`) e Taxonomia das 7 Alavancas de Desalavancagem  
**Responsável:** Agente 1 (`curador-economia`)  
**Data:** Dezembro/2026  
**Conformidade:** [`PROTOCOLO_METODOLOGICO.md`](../../PROTOCOLO_METODOLOGICO.md) (separação estrita entre fato empírico verificado, premissa teórica/mecanismo causal e proposta de política com trade-offs; simetria rigorosa entre escolas ortodoxas e heterodoxas; documentação de quebras metodológicas).  
**Integração com Estudos Anteriores do Projeto:** Conecta diretamente os achados econométricos dos Estudos `04` (Regimes Fiscais), `05` (Fiscal vs. Juros e *Resíduo Brasil*), `07` (Banco Central `1989–2026`), `09` (Balanços Setoriais de Godley e Passivo Interno BCB `SGS 4516`) e `10` (Ponte Empírica `2027–2036`).

---

## Sumário Executivo — Respondendo à Pergunta Central com Rigor

**Pergunta de pesquisa:** *Diante de uma Dívida Bruta do Governo Geral (DBGG) em patamar elevado (`83,28%–83,70%` do PIB em `out/2026`) e de juros externos norte-americanos persistentemente altos (`FEDFUNDS` médio `4,21%` e `US 10Y` `4,29%` em `2025`), que limitam cortes abruptos da Selic pelo risco cambial e inflacionário, é possível reduzir ou estabilizar a razão Dívida/PIB por outros caminhos? Quais alternativas funcionam de fato, quais são ilusões contábeis e quais falham estruturalmente no Brasil?*

**Síntese dos fatos empíricos verificados (sem juízo de valor):**
1. **A álgebra da dívida oferece 4 alavancas além da taxa básica de juros (`Selic`):** na identidade exata $\Delta d_t = \frac{r_t - g_t}{1+g_t}d_{t-1} - s_t + \text{SFA}_t$, a razão dívida/PIB pode recuar sem cortar a Selic "na marra" por meio de: **(i) elevação do crescimento real do PIB (`g`)**; **(ii) melhora sustentada do resultado primário (`s`)** via corte de renúncias tributárias (`R$ 612,84 bi` / `4,43%` PIB no PLOA 2026) e revisão de gastos/privilégios; **(iii) redução do custo efetivo da dívida (`r_eff`) e do prêmio de risco sem forçar a taxa curta** (desindexação gradual de LFTs, que atingiram `51%–52%` da DPF no 2S/2026, e ataque ao *Resíduo Brasil* de `+3,29` a `+4,05 p.p.`); e **(iv) gestão ativa de ativos financeiros e reais (`SFA_t < 0`)** no balanço consolidado (recuperação de Dívida Ativa via transações, concessões/PPPs, imóveis selecionados e calibração prudente do *carry cost* das reservas internacionais).
2. **A literatura histórica internacional (IMF WEO abr/2023; Abbas et al. 2011/2013; Arslanalp & Eichengreen 2023) descarta "balas de prata":** consolidações fiscais puras falharam em reduzir a dívida/PIB em **cerca de metade dos episódios históricos** quando aplicadas em desaceleração ou sem reformas pró-crescimento, mas sua taxa de sucesso sobe para **`~75%`** quando bem cronometradas e combinadas com crescimento (`g`) e credibilidade institucional.
3. **Duas "soluções fáceis" falham ou são neutras na realidade institucional brasileira de `2026`:**
   - **Inflação surpresa / Repressão financeira (Reinhart & Sbrancia 2015):** funcionou no pós-1945 em países com dívida **prefixada longa** (liquidando `1%–5%` PIB/ano), mas **falha aritmeticamente no Brasil atual**, onde **`~75%–76%` da DPF está indexada instantaneamente à Selic (`51%–52%` em LFTs) ou ao IPCA (`23%–24%` em NTN-Bs)** e o prazo médio é curto (`~4,0–4,1 anos`).
   - **Troca pura de Operações Compromissadas por Depósitos Voluntários Remunerados (DVR, Lei nº 14.185/2021):** reduz **estatisticamente a DBGG** (alinhando-a ao padrão FMI, potencial contábil de até `~9,8%–13%` PIB conforme o passivo interno do BCB `SGS 4516`), mas é **100% neutra na DLSP (`69,34%` PIB)** e **não reduz em um centavo o pagamento de juros à Selic**.
4. **O espaço em Reservas Internacionais é real, porém muito menor do que supõe o debate popular:** com **`US$ 358,23 bilhões`** em `dez/2025` (`~US$ 359,8 bi` em `nov/2026`), o Brasil encontra-se em **`121%` da métrica ARA do FMI** (*IMF Article IV 2026*) — **dentro** da banda prudencial recomendada (`100%–150%` ARA). O excedente estrito acima do piso de `100%` ARA é de apenas `~US$ 60–62 bilhões` (`~2,6%–2,8%` PIB), e liquidar reservas abruptamente sob `Fed` alto arrisca depreciar o câmbio, pressionar inflação e encarecer o restante da dívida.

---

## 1. Fundamento Contábil: A Equação de Dinâmica da Dívida sob Restrição Externa (`Fed` Alto)

**Camada: Identidade Contábil (exata por definição; precede qualquer escola teórica).**

A variação anual da relação Dívida Pública / PIB ($d_t = D_t / Y_t$) obedece à identidade intertemporal padrão (Abbas et al. 2013; Blanchard 2023; IMF WEO 2023):

$$\Delta d_t \equiv \underbrace{\left(\frac{r_t^{\text{eff}} - g_t}{1 + g_t}\right) d_{t-1}}_{\text{Efeito Bola de Neve }(r - g)} \;-\; \underbrace{s_t}_{\text{Resultado Primário}} \;+\; \underbrace{\text{SFA}_t}_{\text{Ajuste Estoque-Fluxo}}$$

Onde:
- $r_t^{\text{eff}}$ é o **custo real efetivo** de carregamento do estoque da dívida (que depende **não apenas** da Selic de curto prazo, mas da composição entre LFT, NTN-B e Prefixados, do prêmio a termo da curva de juros e do *Resíduo Brasil*);
- $g_t$ é a **taxa de crescimento real do PIB** (o denominador da razão);
- $s_t$ é o **resultado primário** do setor público consolidado (`+` superávit, `-` déficit), composto por receitas (alíquotas + base + redução de gastos tributários) menos despesas primárias;
- $\text{SFA}_t$ (*Stock-Flow Adjustment*) captura variações patrimoniais "abaixo da linha" que alteram a dívida sem passar pelo resultado primário — tais como variação cambial sobre ativos/passivos externos, alienação de ativos (reservas, imóveis, participações), reconhecimento de passivos contingentes (*esqueletos*), capitalizações de estatais e reclassificações contábeis (como compromissadas vs. DVR).

**Por que a restrição externa (`Fed` alto) fecha o atalho monetário simples (fato verificado no Estudo 10):**
- No painel internacional de 15 países do projeto (`1995–2024`, $N=374$), o repasse do juro real dos EUA para as taxas domésticas foi estimado em **$\beta_{\text{juro EUA}} = +0{,}6475^{***}$ (`p < 0,0001`)**.
- Em `2025`, o `FEDFUNDS` médio permaneceu em **`4,21%`** e a `US Treasury 10Y` em **`4,29%`** (FRED, `painel_anual_expandido.csv`).
- Em um país emergente sem moeda de reserva global, com déficit em transações correntes (`-2,96%` PIB em `2025`; `-2,36%` em `2026Q3`) e mercado de trabalho apertado (desocupação em **`5,1%`** em `out/2026`, menor patamar da PNAD Contínua), cortar a Selic artificialmente abaixo do diferencial exigido tende a depreciar o câmbio, elevar expectativas de inflação e **aumentar o prêmio da ponta longa da curva**, neutralizando ou revertendo o ganho fiscal.
- Logo, a questão economicamente relevante é **como acionar $g_t$, $s_t$, $r_t^{\text{eff}}$ (estrutura de passivo/prêmio de risco) e $\text{SFA}_t$ sem depender de um corte forçado da taxa básica de curto prazo**.

---

## 2. Literatura Internacional de Desalavancagem Pública (Visão Comparada e Simétrica)

A tabela abaixo sintetiza os 8 referenciais internacionais obrigatórios verificados, separando **achados empíricos documentados** de **implicações específicas para o Brasil de `2026`**.

| Obra / Relatório (Autores e Ano) | Base Empírica / Escopo | Achado Central Verificado | O Que Diz Para o Brasil (DBGG ~83%, LFT >50%, Fed >4%) |
| :--- | :--- | :--- | :--- |
| **Arslanalp & Eichengreen (2023)** — *Living with High Public Debt* (Jackson Hole Symposium / IMF) | Avançados e emergentes, séries históricas longas e projeções pós-COVID | Dívidas altas "vieram para ficar": envelhecimento populacional, transição energética e menor crescimento tornam superávits primários gigantescos politicamente irrealistas; inflação e repressão financeira perderam eficácia em mercados abertos; volta de juros reais mais altos encerra o vento de cauda de $r < g$. | Rejeita tanto o "ajuste hercúleo irrealista" quanto o "atalho inflacionário". Exige convivência disciplinada: conter déficits crônicos, ancorar expectativas e evitar explosão de $r-g$. |
| **Eichengreen, El-Ganainy, Esteves & Mitchener (2021)** — *In Defense of Public Debt* (Oxford Univ. Press) | Dois milênios de história da dívida soberana | Dívida pública é historicamente ferramenta vital para enfrentar choques existenciais e financiar bens públicos (infraestrutura, educação, saúde) que elevam o crescimento de longo prazo — mas sua sustentabilidade exige capacidade institucional de estabilizar a trajetória após as emergências. | **Ponte plural:** distingue dívida que financia ativos produtivos (elevando $g$) de dívida que apenas rola juros correntes (no Brasil de `2026*`, `8,99%` PIB de juros vs. `0,55%` PIB de obras GND 4). |
| **IMF World Economic Outlook (abr/2023, Cap. 3)** — *Coming Down to Earth: How to Tackle Soaring Public Debt* | Economias avançadas, emergentes e de baixa renda (últimas duas décadas) | Consolidação fiscal típica (`0,4 p.p.` PIB) reduz dívida/PIB em `0,7 p.p.` no 1º ano e `2,1 p.p.` em 5 anos; porém **falhou em reduzir a dívida em ~50% dos casos históricos** (queda do PIB + choques "abaixo da linha"). Sucesso sobe para **`~75%`** quando feita em ciclos favoráveis + reformas pró-crescimento + regras fiscais críveis. Inflação não é estratégia viável. Reestruturações focam mais em reperfilamento de fluxo que corte de principal. | **Alerta direto para ambos os lados:** ajuste fiscal em recessão/sem crescimento falha metade das vezes; mas ajuste bem desenhado **em pleno emprego (`5,1%` de desocupação em `2026`)** combinado com reformas de oferta tem probabilidade histórica muito mais alta (`~75%`). |
| **Abbas, Belhocine, ElGanainy & Horton (2010/2011)** (*HPDD*, IMF WP 10/245 & *IMF Econ. Review*) e **Abbas et al. (2013)** (IMF SDN/13/07 — *Dealing with High Debt in an Era of Low Growth*) | *Historical Public Debt Database* (quase todos os membros do FMI desde 1880) | Decomposição histórica de grandes reversões de dívida mostra papel assimétrico: fora o período excepcional pós-1945 (onde $r<g$ e repressão dominaram), **superávits primários sustentados + crescimento robusto** explicam a maioria das desalavancagens bem-sucedidas, enquanto *Stock-Flow Adjustments* (SFA) positivos (resgates bancários, passivos fora do orçamento, câmbio) frequentemente sabotam o esforço fiscal. | Mostra que no Brasil — onde `r >> g` estruturalmente — depender apenas de `g` sem reduzir o déficit primário/SFA não fecha a conta, e vice-versa: é necessária **combinação de $s > 0$, maior $g$ e controle rigoroso de `SFA`**. |
| **Reinhart & Sbrancia (2015)** — *The Liquidation of Government Debt* (*Economic Policy* / NBER) | 12 economias avançadas, `1945–1980` | **Repressão financeira** (tetos de juros, controles de capital, demanda cativa doméstica) + inflação produziu juros reais negativos em metade dos anos e liquidou **`1% a 5%` do PIB por ano** de dívida (`3%–4%` PIB/ano em EUA e Reino Unido; `~5%` PIB/ano em Austrália e Itália). | **Contraste estrutural decisivo:** a "liquidação silenciosa" só funciona quando o governo trava juros nominais em títulos **prefixados longos** em mercados fechados. Sob **`51%–52%` LFT + `23%–24%` NTN-B** e conta de capitais aberta, inflação gera **efeito contrário** no Brasil (dispara remuneração da NTN-B e força alta da Selic sobre LFTs). |
| **Blanchard (2023)** — *Fiscal Policy under Low Interest Rates* (MIT Press) | Economias avançadas sob regime estrutural de $r < g$ | Quando a taxa real livre de risco é persistentemente menor que o crescimento ($r < g$), o custo fiscal e de bem-estar da dívida cai drasticamente, permitindo déficits primários moderados sem explosão da dívida e exigindo política fiscal mais ativa perto do limite zero de juros. | **Inversão para o caso brasileiro:** Blanchard explicitamente condiciona seu resultado a $r < g$. No Brasil (`2025–2026`), o juro real ex-post (`9,66%` em `2025`; `8,90%` em `nov/2026`) supera o crescimento real (`2,29%` em `2025`) em **`+6,6` a `+7,4 p.p.`** — exatamente o oposto do ambiente $r < g$, tornando a rolagem explosiva sem ataque a $r-g$. |
| **Alesina, Favero & Giavazzi (2019)** — *Austerity: When It Works and When It Doesn't* (Princeton Univ. Press) | Milhares de episódios de ajuste fiscal em economias da OCDE desde fim dos anos 1970 | **Composição do ajuste importa:** consolidações baseadas em **cortes de despesas correntes** foram historicamente menos recessivas e mais duradouras na queda da dívida/PIB do que consolidações baseadas em **aumentos de tributos** (sobretudo em países já com carga elevada). | **Contraponto simétrico obrigatório:** a literatura heterodoxa (e estudos sobre multiplicadores em emergentes e no Brasil, ver Estudo 03 e 09) pondera que o resultado de Alesina et al. vale sobretudo para cortes de gasto corrente ineficiente com acomodação monetária na OCDE, **não** para cortes de investimento público (`GND 4`, hoje em apenas `0,55%` PIB) nem para aumento de carga sobre consumo regressivo — enquanto **eliminar renúncias tributárias regressivas (`R$ 612,8 bi`)** melhora eficiência alocativa sem elevar alíquotas gerais! |
| **FMI — Public Sector Balance Sheet (PSBS, *Fiscal Monitor* out/2018 — *Managing Public Wealth*)** e **Métrica ARA** (*Assessing Reserve Adequacy*) | Base global de balanços patrimoniais do setor público consolidado + relatórios Artigo IV | Avaliar o Estado apenas pela dívida bruta ignora ativos financeiros, empresas públicas, terras/imóveis e passivos previdenciários implícitos. No Brasil, o PSBS destaca simultaneamente **forte presença de ativos corporativos/reservas** e **elevados passivos previdenciários atuariais**. Já a métrica **ARA** avalia adequação de reservas segundo 4 fatores (exportações, dívida externa de curto prazo, outros passivos externos e M2), com banda prudencial de **`100%–150%`**. | Fundamenta a **Gestão Ativa do Balanço** (olhar patrimônio líquido, liquidez real dos ativos e *carry cost*), mas alerta contra ilusões de "riqueza pronta para gastar": reservas do Brasil estão em **`121%` ARA** (dentro da banda, não em excesso massivo) e ativos imobiliários/estatais têm baixa liquidez e riscos de governança. |

---

## 3. Radiografia Oficial do Balanço Público Brasileiro (`2025–2026`)

**Camada: Dados Empíricos Verificados** (cruzamento de séries locais auditadas em `dados/processed/` e `dados/raw/` com relatórios oficiais do Tesouro Nacional, Receita Federal, BCB, PGFN, SPU e FMI).

### 3.1 Quadro Macro-Fiscal de Partida (`2024–2026*`)

| Indicador Oficial | `2024` (Fechado) | `2025` (Fechado) | `2026*` (Últ. Oficial) | Fonte / Código Verificado |
| :--- | :---: | :---: | :---: | :--- |
| **DBGG (% PIB — met. 2008 BCB)** | `76,27%` | `78,64%` | **`83,28%` / `83,70%`*** (`R$ 11,27 tri`) | BCB `SGS 13762` / `13761` (`out/2026`) |
| **DLSP (% PIB — Setor Público Consolidado)** | `61,30%` | `65,24%` | **`69,34%`** (`R$ 9,38 tri`) | BCB `SGS 4513` / `4478` (`out/2026`) |
| **Resultado Primário Consolidado 12m (% PIB)** | `-0,40%` | `-0,43%` | **`-0,52%`** | BCB `SGS 5793` (sinal conv.) / Estudo 09 |
| **Juros Nominais Consolidados 12m (% PIB)** | `8,07%` | `7,91%` | **`8,99%`** (`> R$ 1,0 tri`/ano) | BCB `SGS 5760` / Estudo 09 |
| **Resultado Nominal Consolidado 12m (% PIB)** | `-8,47%` | `-8,34%` | **`-9,51%`** | BCB `SGS 5727` (sinal conv.) |
| **Selic Meta (% a.a.) / Selic Efetiva 12m (%)** | `10,94%` / `10,89%` | `14,41%` / `14,33%` | **`13,75%`** (`dez/26`) / `14,14%` (`nov/26`) | BCB `SGS 432` / `4390` |
| **IPCA 12 meses (%)** | `4,83%` | `4,26%` | **`4,82%`** (`nov/26`) / `4,63%` (`out/26`) | IBGE `1737` / BCB `433` |
| **Juro Real Ex-Post 12m (%)** | `5,78%` | `9,66%` | **`8,90%`** (`nov/26`) / `9,18%` (`out/26`) | Calculado $(1+i)/(1+\pi)-1$ |
| **PIB Nominal (R$ trilhões) / Var. Real PIB (%)** | `R$ 11,78 tri` / `+3,42%` | `R$ 12,82 tri` / `+2,29%` | *~R$ 13,5 tri (est. 12m)* | IBGE `SIDRA 1846` / Ipeadata `SCN10_PIBG10` |
| **Taxa de Investimento FBKF (% PIB) / GND 4 (% PIB)** | `16,91%` / `0,51%` | `16,68%` / `0,55%` | `16,22%` / `0,55%` | IBGE `1846` / Tesouro `RTN 2.3-A` |
| **Taxa de Desocupação PNAD Contínua (%)** | `6,92%` (média) | `5,95%` (média) | **`5,10%`** (`out/2026`) | IBGE `SIDRA 6381` |
| **Transações Correntes 12m (% PIB) / IDP (% PIB)** | `-2,99%` / `3,39%` | `-2,96%` / `3,73%` | **`-2,36%`** (`2026Q3`) | BCB `SGS 23079` / `23080` |
| **Fed Funds Média (% a.a.) / US Treasury 10Y (%)** | `5,14%` / `4,21%` | **`4,21%` / `4,29%`** | *Patamar elevado pós-ciclo* | FRED `FEDFUNDS` / `DGS10` |
| **Spread Médio do Crédito Bancário (p.p.)** | `18,66 p.p.` | **`20,32 p.p.`** | *~20–21 p.p.* | BCB `SGS 20783` |

*\*Nota metodológica (revisão DBGG out/2026):* Na extração de `painel_mensal_bcb.csv` (`dados/processed/`), a DBGG de `out/2026` consta como `83,70%` do PIB; na re-extração posterior `dados/raw/estudo09_v2/check_sgs_dbgg.json` (`SGS 13762`), consta `83,28%` do PIB (`R$ 11.268,3 bilhões` em `SGS 13761`), refletindo revisão estatística rotineira do PIB nominal de 12 meses pelo IBGE/BCB (`0,42 p.p.`). Ambas as leituras confirmam o patamar acima de `83%` do PIB.

---

### 3.2 Composição da Dívida Pública Federal (DPF / DPMFi) e Comparação Internacional

**Fontes oficiais:** *Relatório Mensal da Dívida (RMD)* — Secretaria do Tesouro Nacional (`dez/2025` e `2S/2026`, incl. `set–out/2026`) e *OECD Global Debt Report* (`2024–2025`).

| Indicador da DPF (Tesouro Nacional) | Patamar Oficial Verificado (`dez/2025 – 2S/2026`) | Relevância para o Estudo 11 |
| :--- | :---: | :--- |
| **Estoque Total da DPF** | **`R$ 8,635 trilhões`** (`dez/2025`, exato: `R$ 8.635,09 bi`) | Nucleia o custo de financiamento mobiliário do governo federal (distinto da DBGG, que inclui compromissadas do BCB e entes subnacionais). |
| **Taxa Flutuante (`LFT` — Selic)** | **`~51%–52%` da DPF** no `2S/2026` (picos de `52%–53%` em relatórios `2025–2026`; até `59,9%` incluindo redefinição ampla pós-fixada em `dez/2025`) | **Anomalia estrutural brasileira:** mais da metade do passivo do Tesouro tem *duration* efetiva próxima de zero — cada `+1 p.p.` na Selic repassa instantaneamente ao orçamento e **anula o efeito riqueza** da política monetária. |
| **Índice de Preços (`NTN-B` — IPCA)** | **`~23%–24%` da DPF** (`2S/2026`, oscilando `20%–27%` em `2025–2026`) | Ancora investidores institucionais longos, mas **bloqueia erosão inflacionária** da dívida (inflação maior sobe automaticamente o principal indexado). |
| **Prefixados (`LTN` / `NTN-F`)** | **`~20%–21%` da DPF** (`2S/2026`) | Única fatia que sofre efeito riqueza com juros e cuja remuneração nominal fica travada; porém difícil de expandir sob prêmio fiscal alto sem travar taxas excessivas. |
| **Câmbio (DPFe + cambial)** | **`~3,8%–4,0%` da DPF** (`dez/2025 – 2S/2026`) | Muito baixa (a dívida pública brasileira é `>95%` em moeda local), protegendo contra crise clássica de "pecado original" (*original sin*). |
| **Prazo Médio do Estoque (DPF / DPMFi)** | **`~4,0–4,1 anos`** (DPF) / **`~3,9–4,0 anos`** (DPMFi); novas emissões **`> 5 anos`** | Prazo curto frente à média avançada, mantendo pressão contínua de rolagem nos 12 meses seguintes e exigindo alto colchão de liquidez do Tesouro. |

**Comparação internacional (*OECD Global Debt Report 2024–2025*):**
- **Média dos países da OCDE:** títulos **prefixados** respondem por cerca de **`84%`** do estoque soberano.
- **México:** dívida de **taxa flutuante** representa cerca de **`~10%`** do estoque do governo central (com `~30%` atrelada à inflação e maioria em títulos prefixados nominais em moeda local).
- **Chile (e Israel):** destacam-se por fatia relevante de títulos **indexados à inflação (`~30%+`)**, mas **sem** dependência massiva de títulos pós-fixados à taxa básica *overnight*.
- **Polônia e Colômbia:** priorizam títulos prefixados em moeda local e indexados à inflação, buscando alongar o *Average Time to Maturity (ATM)*; ainda que usem papéis curtos taticamente em ciclos voláteis, **nenhum dos pares emergentes comparáveis (`México, Chile, Polônia, Colômbia`) possui `>50%` da dívida mobiliária indexada diariamente à taxa básica do Banco Central como o Brasil**.

> **Nota sobre a soma de vulnerabilidades:** somando **`~51%–52%` em LFTs** + **`~23%–24%` em NTN-Bs**, cerca de **`~75%` da DPF brasileira** é imune à liquidação por inflação surpresa e altamente sensível à taxa Selic ou ao IPCA!

---

### 3.3 Operações Compromissadas do BCB vs. Depósitos Voluntários Remunerados (DVR)

**Marco legal e regulatório verificado:** **Lei nº 14.185/2021** (criou os DVR), **Resolução BCB nº 129/2021** (regulamentação), **Comunicado BCB nº 45.343 (jun/2026)** (depósitos diários no Selic/Ofpub) e **Resolução BCB nº 606 (nov/2026)** (ampliação do acesso a participantes não liquidantes e cooperativas via liquidante-padrão).

**Dados oficiais verificados (`dados/raw/estudo09_v2/` + Estatísticas Fiscais e de Mercado Aberto BCB):**
- **Passivo Interno Líquido do BCB (`SGS 4516` e `4481` — engloba Compromissadas do BCB + DVR + Base Monetária):**
  - Pico histórico recente: **`20,61%` do PIB** (`2015`) e `19,17%` (`2020`).
  - `2025`: **`12,66%` do PIB** (`R$ 1.613,5 bilhões`).
  - `out/2026`: **`13,02%` do PIB** (**`R$ 1.761,5 bilhões`**).
- **Enxugamento Remunerado Estimado acima da Base Monetária (`SGS 4516 − Base Monetária`):**
  - Como a Base Monetária recuou para **`3,24%` do PIB** em `2026*` (efeito Pix/digitalização), o enxugamento remunerado total do BCB soma **`~9,78%` do PIB** (**`~R$ 1,32 trilhão`** em `out/2026`), após oscilar historicamente na faixa de `10%–14%` PIB em compromissadas (`2024–2026`).
  - Os **DVR** já movimentam giros mensais acumulados de **`R$ 3,3 trilhões a R$ 4,3 trilhões`** (em operações *overnight* / curtíssimo prazo ao longo de `2026`), operando de forma complementar às compromissadas.
  - *Atenção à quebra metodológica:* não confundir o enxugamento do BCB (`~9,8%` PIB) com as **compromissadas privadas do M3** (`SGS 1839/27812`), que representam apenas **`1,19%` do PIB** em `2026*`.

**O impacto contábil real (DBGG vs. DLSP vs. Custo Fiscal):**

| Métrica | Operações Compromissadas BCB | Depósitos Voluntários Remunerados (DVR) | Efeito Líquido de Migrar Compromissadas → DVR |
| :--- | :--- | :--- | :--- |
| **Entra na DBGG (met. BCB 2008)?** | **SIM** (exige lastro em títulos públicos da carteira do BCB) | **NÃO** (passivo direto do balanço do BCB, sem títulos do Tesouro) | **Reduz estatisticamente a DBGG** (em até vários pontos percentuais do PIB, aproximando-a da definição padrão do FMI) |
| **Entra na DLSP (`69,34%` PIB)?** | **SIM** | **SIM** | **NEUTRO (`0,00 p.p.`)** — apenas troca um passivo do BCB por outro passivo idêntico |
| **Custo de Juros (Selic)?** | Paga **Selic** | Paga **Selic** | **NEUTRO (`R$ 0` de economia de juros)** — não altera o déficit nominal nem a trajetória real de solvência |

---

### 3.4 Gastos Tributários / Renúncias Fiscais Federais (Receita Federal — DGT)

**Fonte oficial:** *Demonstrativo de Gastos Tributários (DGT)* — Receita Federal do Brasil, anexos aos **PLOA 2025** e **PLOA 2026**.

- **Total Federal PLOA 2025:** **`R$ 544,47 bilhões`** (**`4,40%` do PIB**; `19,72%` das receitas administradas pela RFB).
- **Total Federal PLOA 2026:** **`R$ 612,84 bilhões`** (**`4,43%` do PIB**; `20,20%` das receitas administradas — alta nominal de **`+12,56%`**).
- **Esferas subnacionais (ICMS/outros):** estimativas fiscais indicam que, somados aos benefícios estaduais, os gastos tributários totais do país ultrapassam **`~7%` do PIB**.

**Top 10 Rubricas Oficiais de Gastos Tributários Federais (DGT — PLOA 2026):**

| # | Rubrica / Benefício Tributário (PLOA 2026) | Valor Estimado (R$ bi) | % do Total DGT | Perfil Econômico e Distributivo / Sensibilidade Política |
| :-: | :--- | :---: | :---: | :--- |
| 1 | **Simples Nacional** | **`R$ 134,3 bi`** | `21,9%` | Micro/pequenas empresas; altíssimo custo político e risco de pejotização/anão fiscal. |
| 2 | **Agricultura e Agroindústria** | **`R$ 79,5 bi`** | `13,0%` | Desonerações de insumos, cesta básica e exportações/setor primário. |
| 3 | **Rendimentos Isentos e Não Tributáveis (IRPF)** | **`R$ 63,7 bi`** | `10,4%` | Inclui lucros/dividendos e parcelas isentas — forte regressividade no topo da renda. |
| 4 | **Entidades sem Fins Lucrativos (Imunes / Isentas)** | **`R$ 55,5 bi`** | `9,1%` | Imunidades constitucionais e filantropia (educação/saúde/assistência). |
| 5 | **Deduções do Rendimento Tributável (IRPF)** | **`R$ 45,6 bi`** | `7,4%` | Despesas médicas (sem teto) e educação privada — concentradas nos decis superiores. |
| 6 | **Poupança e Títulos Isentos (LCI, LCA, CRI, CRA)** | **`R$ 36,9 bi`** | `6,0%` | Subsídio financeiro regressivo que encarece o próprio funding do Tesouro (concorre com títulos tributados!). |
| 7 | **Zona Franca de Manaus (ZFM) e ALCs** | **`R$ 36,0 bi`** | `5,9%` | Proteção constitucional (estendida na EC 132/2023); fortíssimo bloqueio federativo. |
| 8 | **Desenvolvimento Regional (SUDAM/SUDENE etc.)** | **`R$ 27,1 bi`** | `4,4%` | Incentivos regionais com baixa avaliação sistemática de custo-benefício (CMAP/TCU). |
| 9 | **Benefícios do Trabalhador (PAT, vale-transporte etc.)** | **`R$ 24,3 bi`** | `4,0%` | Benefícios trabalhistas formais. |
| 10 | **Medicamentos, Farmacêuticos e Equip. Médicos** | **`R$ 22,4 bi`** | `3,6%` | Alta sensibilidade social. |

*Nota de realismo fiscal:* a soma de `R$ 612,84 bilhões` (`4,43%` PIB) é um **teto contábil bruto** (muitas rubricas são imunidades constitucionais ou regimes estruturais como o Simples e a ZFM). A fatia **economicamente revisável** no médio prazo (títulos financeiros isentos LCI/LCA/CRI/CRA, deduções/isenções de topo no IRPF, incentivos setoriais ineficientes e benefícios infraconstitucionais como desonerações específicas) situa-se na ordem de **`0,5% a 1,5%` do PIB** — o que, mesmo parcial, já bastaria para inverter o resultado primário federal (`-0,43%` a `-0,52%` PIB) para superávit!

---

### 3.5 Reservas Internacionais, Métrica ARA do FMI e Custo de Carregamento (*Carry Cost*)

**Fontes oficiais:** *Relatório de Gestão das Reservas Internacionais* (BCB, dados de `dez/2025`, divulgado em `mar/2026`) e *IMF Article IV Consultation — Brazil* (`2025` e `2026`).

- **Estoque Oficial:**
  - `dez/2024`: **`US$ 329,73 bilhões`** (`126%` da métrica ARA — *IMF Article IV 2025*).
  - `dez/2025`: **`US$ 358,23 bilhões`** (**`121%` da métrica ARA** — *IMF Article IV 2026*; `~16%–17%` do PIB em reais).
  - `2S/2026`: oscilou entre `US$ 372,6 bi` (`ago/2026`) e **`~US$ 359,8 bilhões`** (`nov/2026`).
- **Composição da Carteira (`dez/2025`, BCB mar/2026):**
  - **Dólar norte-americano (USD):** **`72,0%`** (menor fatia em 10 anos);
  - **Ouro:** **`7,19%`** (**`~US$ 26 bilhões`** — dobrou frente a `3,55%` em `dez/2024`, assumindo o 2º lugar);
  - **Euro (EUR):** **`6,60%`** (3º lugar).
- **Rentabilidade Oficial em 2025 (em USD):** **`9,18%`** (maior em 10 anos), decomposta em **`5,26%`** de juros/marcação a mercado e **`3,92%`** de variação cambial de paridades frente ao USD.
- **Avaliação do *Carry Cost* (Fato Contábil vs. Risco Macro):**
  - *Custo de carregamento estrutural:* as reservas foram acumuladas com **esterilização em reais** (via títulos/compromissadas remunerados à Selic). Em termos de taxa de juros nominal bruta, enquanto o núcleo em Treasuries rende `~4,2%–4,5%` a.a. (`US 10Y` média `4,29%` em `2025`), o passivo marginal doméstico custa `13,75%–14,41%` a.a. — um diferencial bruto de **`~9,5` a `10,0 p.p.`** antes do ajuste cambial.
  - *Atenção ao ajuste cambial (que evita erros comuns):* quando o Real se deprecia (ex.: média `R$ 4,995` em `2023` $\to$ `R$ 5,390` em `2024` $\to$ `R$ 5,588` em `2025`), o BCB registra ganho contábil em reais sobre o estoque de dólares, reduzindo o custo efetivo *ex-post* naquele ano (e em `2025`, a rentabilidade excepcional de `9,18%` em USD também amortizou o *carry*). Contudo, em regime estacionário de longo prazo (se o câmbio apenas acompanha o diferencial de inflação `~2%–3%` a.a.), o diferencial de juros reais (`~6%–7 p.p.`) aplicado sobre `~16%` PIB de reservas implica um **custo estrutural de seguro de `~0,9% a 1,2%` do PIB por ano**.
  - *Limite prudencial (ARA):* como o Brasil está em **`121%` ARA** (dentro da banda recomendada de **`100%–150%`**), o "excesso estrito" acima do piso mínimo de `100%` ARA é de apenas **`~US$ 60–62 bilhões`** (`~2,6%–2,8%` PIB). Usar reservas abaixo de `100%` ARA fragilizaria o principal escudo contra crises externas; mesmo o uso do excedente acima de `100%` ARA exigiria venda estritamente gradual e vinculada exclusivamente ao abatimento de dívida (nunca gasto corrente).

---

### 3.6 Outros Ativos do Balanço Público Brasileiro (Estoque Bruto vs. Liquidez Real)

| Ativo do Balanço Público | Estoque Contábil / Bruto Oficial | Fluxo / Recuperação Real Verificada | Limitação / Quebra Metodológica Crítica |
| :--- | :--- | :--- | :--- |
| **Dívida Ativa da União (PGFN em Números `2025–2026`)** | **`R$ 3,23 tri`** (`fim 2025`) a **`R$ 3,48 tri`** (`2026`) | Recuperação recorde em `2025`: **`R$ 66,1 bilhões`** (`+10,4%` vs. 2024; `~0,52%` PIB), sendo **`R$ 30,8 bi`** via **transação tributária** (Lei 13.988/2020 / PTI), `+ R$ 1,9 bi` FGTS e **`R$ 462 bi`** em perdas evitadas no contencioso. | **Armadilha do estoque bruto:** parcela majoritária é classificada como Classe D (irrecuperável/empresas falidas); `~R$ 1 tri+` está parcelada/garantida/suspensa. Não é "R$ 3,5 tri em caixa", mas modernização de cobrança pode adicionar `0,2–0,4%` PIB/ano recorrente. |
| **Imóveis da União (SPU / BGU / TCU)** | **`R$ 1,35 tri a R$ 2,1 trilhões`** (~`742 mil a 800 mil` imóveis) | Alienação efetiva historicamente muito baixa (fração de bilhão/ano); TCU aponta custos de manutenção em ativos ociosos. | **Baixíssima liquidez:** inclui terrenos de marinha, áreas de preservação, imóveis operacionais e pendências registrais. Renda potencial realista vem de venda/concessão focada de imóveis urbanos ociosos (`0,1%–0,3%` PIB acumulados em vários anos, não trilhões imediatos). |
| **Estatais Federais — Dividendos e Participações (RTN / Tesouro)** | Forte peso no PSBS do FMI (Petrobras, BNDES, BB, Caixa etc.) | Receitas de dezenas de bilhões/ano, mas com **alta volatilidade cíclica** (notas do RTN `2024–2025` mostram quedas pontuais de `-R$ 8,0 bi` BNDES e `-R$ 6,8 bi` Petrobras em comparações de períodos, alternando com picos extraordinários). | Receita **volátil/cíclica** dependente de petróleo e ciclo de crédito; espremer dividendos excessivos de estatais pode reduzir investimento produtivo (`EPU` caiu fortemente pós-2014 no Estudo 09). |
| **Concessões, PPPs e Leilões de Recursos Naturais (RTN / Infraestrutura)** | Carteira plurianual de rodovias, portos, saneamento, energia e AIPs de petróleo | Outorgas e bônus de assinatura injetam bilhões pontuais no caixa (ex.: leilões de AIPs de petróleo no RTN), mas o maior ganho fiscal é indireto: **alavancar FBKF privada** sem emitir DBGG. | Outorgas são receitas **não recorrentes** (`one-off`); o ganho estrutural na dívida/PIB vem do efeito sobre o denominador **`g`** (infraestrutura e produtividade). |

---

## 4. Taxonomia das 7 Alternativas Reais de Desalavancagem (Simetria Ortodoxia vs. Heterodoxia)

Abaixo sistematizamos as **7 alternativas** para reduzir ou estabilizar a razão Dívida/PIB sem depender de um corte unilateral da Selic sob juros norte-americanos elevados. Para cada alavanca, aplicamos o **Princípio da Caridade (*Steelmanning*)** às duas vertentes teóricas e especificamos o canal exato na equação $\Delta d_t$.

### 4.1 Matriz Comparativa Consolidada das 7 Alavancas

| # | Alternativa | Canal na Equação $\Delta d_t$ | Impacto Potencial Realista (`5–10 anos`) | Prazo de Maturação | Funciona sob `Fed` Alto? | Risco / Trade-off Principal |
| :-: | :--- | :---: | :---: | :---: | :---: | :--- |
| **1** | **Gestão de Passivo (Reduzir LFTs + Alongar + Migrar Compromissadas → DVR)** | $r_t^{\text{eff}}$ (custo/transmissão) e $\text{SFA}_t$ (contábil DBGG) | **Contábil:** `-5` a `-10 p.p.` na DBGG (DVR, neutro na DLSP). **Econômico:** reduz sensibilidade da dívida à Selic e recupera potência monetária. | Médio (`3–7 anos`) | **Parcial** (DVR imediato; desindexar LFT exige prêmio menor) | DVR sem ajuste real pode ser lido como maquiagem; forçar prefixados sob estresse trava juros altos por anos. |
| **2** | **Crescimento do Denominador `g` (Reforma Tributária + PTF + Obras/PPPs)** | $+g_t$ (denominador e arrecadação endógena) | Reforma Tributária (EC 132/LC 214): estudos (Borges/CCiF, IPEA) estimam `+10%` a `+20%` no nível do PIB em 15 anos (`+0,6` a `+1,2 p.p.`/ano em `g` potencial) → `-10` a `-20 p.p.` DBGG em 10 anos. | Médio/Longo (`3–15 anos`) | **SIM** (independe do Fed se vier de oferta/PTF) | Transição lenta (`2026–2033`); estímulo puro de demanda sob desemprego `5,1%` gera inflação e déficit externo (`β_FBKF→TC = -0,85***`). |
| **3** | **Corte de Renúncias Fiscais (`R$ 612,8 bi`) & Progressividade Tributária** | $+s_t$ (receita estrutural sem elevar alíquota geral) | Revisão realista de `15%–25%` do DGT (`0,6%–1,1%` PIB/ano) + tributação de topo/títulos isentos → **`-7` a `-13 p.p.` DBGG em 10 anos** (além de efeito prêmio). | Curto/Médio (`1–4 anos`) | **SIM** (melhora `s` e reduz distorção alocativa) | Forte resistência de lobbies no Congresso (Simples, Agro, ZFM, mercado financeiro em LCI/LCA). |
| **4** | **Revisão de Gastos, Eficiência Alocativa & Supersalários (`R$ 20–24 bi`)** | $+s_t$ (despesa corrente) e credibilidade ($r_t^{\text{eff}}$) | Supersalários (`~0,15%–0,20%` PIB/ano) + revisão de cadastros/vinculações/CMAP (`0,5%–1,0%` PIB/ano) → **`-6` a `-12 p.p.` DBGG em 10 anos**. | Curto/Médio (`1–5 anos`) | **SIM** (condição de Alesina et al. e IMF 2023) | Risco social e político se cortar gasto social eficaz ou asfixiar obras `GND 4` (Estudo 04/10: cenário P3 Asfixia *piora* DBGG para `159%`). |
| **5** | **Gestão Ativa de Ativos (Reservas >100% ARA + PGFN + SPU + Concessões)** | $\text{SFA}_t < 0$ e redução de *carry cost* | Excedente ARA (`~2,6%` PIB *one-off*) + PGFN incremental (`0,2%–0,3%` PIB/ano) + imóveis/outorgas (`0,3%–0,5%` PIB acum.) → **`-4` a `-7 p.p.` DBGG** (mais economia de *carry* `~0,2–0,3%` PIB/ano). | Curto/Médio (`1–5 anos`) | **Cautela extrema** (venda de reservas sob Fed alto pode estressar câmbio) | Efeito em grande parte *one-off*; reduzir reservas abaixo de `100%` ARA aumenta vulnerabilidade externa e prêmio de risco. |
| **6** | **Repressão Financeira / Inflação Surpresa (Teste de Refutação)** | Tentativa de reduzir $r_t$ real artificialmente | **NEGATIVO / FALHA NO BRASIL** (`+` risco de **aumentar** DBGG real via NTN-B + Selic sobre LFTs + fuga cambial). | N/A | **NÃO** (catastrófico sob conta aberta e Fed alto) | `~75%` da DPF é indexada à Selic ou IPCA (zero efeito liquidação de Reinhart & Sbrancia 2015); destrói credibilidade e prazo da dívida. |
| **7** | **Quebra Estrutural do *Resíduo Brasil* (`+3,3` a `+4,1 p.p.`)** | Redução de $r_t^{\text{eff}}$ e $r^*$ **sem** corte forçado da Selic | Atacar spread bancário (`20,3 p.p.`), segmentação de crédito, insegurança jurídica e LFTs reduz piso estrutural de juro real em `1,0–1,6 p.p.` (Estudo 10) → **`-10` a `-15 p.p.` DBGG em 10 anos**. | Médio/Longo (`3–10 anos`) | **SIM** (ataca componente *idiossincrático* brasileiro, independente do Fed!) | Reformas microeconômicas e institucionais difíceis; sem apoio fiscal mínimo, o prêmio soberano compensa o ganho micro. |

---

### 4.2 Análise Simétrica Detalhada de Cada Alternativa (Ortodoxia vs. Heterodoxia)

#### Alternativa 1 — Gestão de Passivo: Desindexação de LFTs, Alongamento e Migração Compromissadas → DVR
- **Melhor argumento Ortodoxo / Mainstream (Márcio Garcia, Gustavo Loyola, Tesouro Nacional / PAF, OCDE):** o estoque de **`51%–52%` em LFTs** cria dupla fragilidade: (i) transmite instantaneamente qualquer choque de Selic à conta de juros (`8,99%` PIB em `2026*`); e (ii) neutraliza o **efeito riqueza** da política monetária (títulos de *duration* zero não perdem valor quando o juro sobe), obrigando o BCB a manter a Selic **ainda mais alta** para obter o mesmo controle inflacionário. Substituir gradualmente LFTs por prefixados/NTN-Bs (à medida que a âncora fiscal reduza prêmios longos) restaura a potência monetária e permite juros estruturalmente menores no futuro. Quanto aos DVR, a migração das compromissadas deve ser acompanhada de transparência total para não mascarar a DLSP.
- **Melhor argumento Heterodoxo / Crítico (André Lara Resende, pós-keynesianos, literatura sobre dívida soberana):** o peso das LFTs e das compromissadas (`SGS 4516 = 13,02%` PIB) é também sintoma de uma convenção financeira viciada que oferta "moeda remunerada à Selic com liquidez diária e risco zero", elevando artificialmente o custo de oportunidade do investimento produtivo e inflando estatisticamente a DBGG brasileira frente a pares internacionais que usam DVR (padrão FMI). Adotar plenamente os DVR (já previstos na Lei nº 14.185/2021 e ampliados pela Res. BCB nº 606/2026) elimina o ruído contábil na DBGG e separa gestão de liquidez monetária de dívida fiscal do Tesouro.
- **Tensão empírica e trade-off:** o Tesouro não consegue desindexar `R$ 4,5 trilhões` de LFTs por decreto — quando tenta forçar leilões de prefixados sob estresse fiscal (como documentado nas revisões do PAF em `2025–2026`), o mercado exige taxas longas elevadas, travando um custo fiscal ainda maior. E migrar compromissadas para DVR **não reduz a DLSP nem a despesa de juros**.

#### Alternativa 2 — Crescimento do Denominador (`g`): Produtividade (PTF), Reforma Tributária e Investimento Físico
- **Melhor argumento Ortodoxo (Braulio Borges / CCiF, IPEA, Veloso/Bonelli/Pinheiro FGV):** em um país em pleno emprego (`5,1%` de desocupação em `out/2026`), elevar `g` de forma sustentável sem inflação exige **choques positivos de oferta e PTF**. A implementação plena da **Reforma Tributária sobre o consumo (EC 132/2023 + LC 214/2025)** — eliminando cumulatividade, guerra fiscal e contencioso — tem potencial estimado entre `+10%` e `+20%` no PIB potencial em 15 anos (Borges/CCiF; IPEA). Somada à abertura comercial seletiva, infraestrutura via concessões/PPPs e melhoria educacional, eleva `g` em `+0,7` a `+1,2 p.p.`/ano, comprimindo `r - g` mesmo com o Fed alto.
- **Melhor argumento Heterodoxo (Eichengreen et al. 2021; Mazzucato; Serrano/Summa; Laura Carvalho; Estudo 09 Bloco 5):** o crescimento da PTF não cai do céu — depende de demanda sustentada e de **investimento público físico coordenado (`GND 4`, hoje em piso de `0,55%` PIB; setor público consolidado `2,71%` PIB em `2025` segundo FGV IBRE)** para gerar *crowding-in* do investimento privado (sinal positivo `p = 0,068` pós-2008 no Estudo 09) e destravar gargalos de logística, transição energética e complexidade industrial. Sem obras e política produtiva, a Reforma Tributária sozinha pode render menos que o projetado.
- **Tensão empírica e trade-off (Estudos 09 e 10):** estimular demanda sem ganho paralelo de oferta/exportações sob `5,1%` de desemprego esbarra na **restrição externa estimada no Brasil** ($\beta_{\text{FBKF}\to\text{TC}} = -0{,}85^{***}$, cada `+1 p.p.` de investimento piora transações correntes em `-0,85 p.p.` PIB), depreciando o câmbio e forçando alta da Selic. Por outro lado, o `g` via reformas de oferta leva anos para maturar (`2026–2033`), não resolvendo sozinho a pressão de curto prazo.

#### Alternativa 3 — Corte de Renúncias Fiscais (`R$ 612,84 bi`) e Progressividade Tributária
- **Melhor argumento Ortodoxo / Institucional (Marcos Mendes, Bernard Appy, Fazenda/RFB):** os gastos tributários federais atingiram **`R$ 612,84 bilhões` (`4,43%` PIB no PLOA 2026)**, crescendo `+12,56%` em um ano — um orçamento paralelo sem avaliação sistemática de retorno, que distorce preços relativos e obriga o restante da economia a pagar alíquotas mais altas. Em especial, a isenção de títulos privados (`LCI, LCA, CRI, CRA`, que junto à poupança somam `R$ 36,9 bi`) **encarece diretamente o custo de emissão do Tesouro**, pois compete com títulos públicos tributados!
- **Melhor argumento Heterodoxo / Social-Desenvolvimentista (IPEA, Gobetti/Orair, Laura Carvalho, Dweck):** o ajuste pelo lado da receita é macroeconômica e socialmente superior a cortes lineares de gasto social quando foca em **eliminar privilégios regressivos no topo da distribuição** (isenções de lucros/dividendos e rendimentos isentos no IRPF `R$ 63,7 bi`, deduções sem teto `R$ 45,6 bi`, fundos exclusivos/offshores e títulos financeiros isentos). Como a propensão marginal a consumir do `1%` mais rico é baixa, tributar rendas financeiras e patrimoniais de topo tem **menor multiplicador recessivo** sobre o PIB do que cortar transferências ou investimentos públicos, reduzindo simultaneamente a desigualdade e a DBGG.
- **Tensão empírica e trade-off:** as duas maiores rubricas do DGT (`Simples Nacional R$ 134,3 bi` e `Agro R$ 79,5 bi`, além de `ZFM R$ 36,0 bi`) têm proteção constitucional ou veto parlamentar maciço. Além disso, conforme Alesina et al. (2019), aumentos de tributos sobre produção/investimento (quando mal desenhados) contraem o PIB e reduzem a eficácia na queda da DBGG — logo, o alvo precisa ser estritamente **distorções regressivas e subsídios sem retorno comprovado**.

#### Alternativa 4 — Revisão Estrutural de Gastos, Eficiência Alocativa e Combate aos Supersalários
- **Melhor argumento Ortodoxo (Alesina, Favero & Giavazzi 2019; Samuel Pessôa; Marcos Lisboa; IFI; Movimento Pessoas à Frente):** com a carga tributária já próxima de `32%–33%` PIB (alta para um país de renda média), o ajuste fiscal mais crível e menos distorcivo passa por **conter o crescimento automático de despesas obrigatórias** (revisão de indexações, pente-fino de cadastros, avaliação CMAP) e encerrar privilégios explícitos — como os **supersalários acima do teto constitucional (`R$ 20 a R$ 24 bilhões`/ano nos três entes federativos)**, que equivalem a uma fração relevante do déficit primário federal e têm enorme efeito sinalizador sobre o prêmio de risco.
- **Melhor argumento Heterodoxo (Esther Dweck, Pedro Rossi, IMF WEO abr/2023):** "cortar gasto" de forma indiscriminada pode ser **contraproducente para a própria dívida/PIB** se atingir investimento público (`GND 4`), saúde, educação ou transferências de base com alto multiplicador fiscal (como o Estudo 10 demonstrou no cenário `P3 — EC 143 Asfixia`, onde cortar investimentos e custeio sem reformas eleva a DBGG para `159,4%` PIB em 2036!). Porém, **revisão de qualidade do gasto** (eliminar fraudes, sobreposições, subsídios empresariais ineficazes e supersalários da elite estatal) é defensável sob qualquer escola e abre espaço orçamentário para proteger `GND 4` e gasto social.
- **Tensão empírica e trade-off:** supersalários sozinhos (`~0,15%–0,20%` PIB) têm alto valor moral/político mas são insuficientes em volume para equilibrar contas; já desvinculações previdenciárias/constitucionais geram alto conflito distributivo e legislativo.

#### Alternativa 5 — Gestão Ativa do Balanço de Ativos (Reservas >100% ARA, PGFN, SPU, Concessões/Estatais)
- **Melhor argumento Pragma-Heterodoxo / PSBS (FMI Fiscal Monitor 2018; Nelson Barbosa; literatura de Balanço Público):** focar apenas na dívida bruta ignora o lado ativo do Estado brasileiro: **`US$ 358,2 bi` em reservas (`~16%–17%` PIB)** carregadas com pesado *carry cost* frente à Selic, **`R$ 3,23–3,48 trilhões` em Dívida Ativa** (onde a transação tributária já elevou a recuperação para o recorde de **`R$ 66,1 bi` em `2025`**), **`R$ 1,35–2,1 tri` em imóveis registrados na SPU** e participações societárias. Gerir ativamente esses ativos — recuperando créditos via CAPAG/transações, alienando/concedendo imóveis ociosos que hoje geram despesa de manutenção (TCU), e avaliando uso estritamente gradual de eventual excedente de reservas acima de `100%` ARA — reduz o estoque da dívida (`SFA < 0`) e o *carry cost* anual sem recessão.
- **Melhor argumento Ortodoxo / Prudencial (Marcos Mendes; Ilan Goldfajn; Felipe Salto; FMI Artigo IV 2026):** **ativos contábeis não são liquidez livre**. Primeiro, as reservas (`121%` ARA) estão **dentro** da banda prudencial do FMI (`100%–150%`), não em sobra gigantesca; vendê-las sob Fed alto e déficit externo de `-2,4%` a `-3,0%` PIB pode disparar pânico cambial e destruir o principal seguro que mantém o risco-país controlado (como ressaltou Ilan Goldfajn, qualquer uso eventual só seria concebível de forma gradual e **100% carimbado para abater dívida**, jamais gasto corrente). Segundo, a maioria da Dívida Ativa da PGFN é Classe D (irrecuperável) e os imóveis da SPU são em grande parte inalienáveis ou sem liquidez. Terceiro, vendas de ativos são **receitas *one-off***: sem zerar o déficit recorrente, a dívida volta a subir anos depois.
- **Síntese objetiva:** a gestão ativa de ativos é um **excelente coadjuvante** (especialmente transações tributárias da PGFN, imóveis urbanos ociosos e concessões pró-FBKF), mas **nunca substitui** o equilíbrio estrutural do fluxo fiscal e de `r - g`.

#### Alternativa 6 — Repressão Financeira e Inflação Surpresa (Por Que Falha no Brasil de `2026`)
- **O argumento histórico (Reinhart & Sbrancia 2015):** no pós-Segunda Guerra (`1945–1980`), EUA, Reino Unido, Austrália e Itália liquidaram `1%–5%` PIB/ano de dívida mantendo juros nominais artificialmente abaixo da inflação sobre dívidas **prefixadas de longo prazo**, sob controles rígidos de capitais (Bretton Woods) e bancos/fundos de pensão cativos.
- **Prova empírica e institucional de por que FALHA no Brasil atual (convergência quase total entre ortodoxos e heterodoxos sérios):**
  1. **Estrutura de indexadores (`RMD 2026`):** `~51%–52%` da DPF está em **LFTs** (reprecificadas diariamente pela Selic) e `~23%–24%` em **NTN-Bs** (corrigidas automaticamente pelo IPCA), restando apenas `~20%–21%` de prefixados de prazo curto/médio (prazo médio total `~4,0 anos`). Inflação surpresa **aumenta imediatamente o valor de face das NTN-Bs** e, ao desancorar expectativas, obriga o BCB a subir a Selic, **explodindo o custo das LFTs**!
  2. **Conta de capitais aberta e memória inflacionária:** ao contrário de 1945–1971, tentar impor controles de capital ou tetos administrativos sobre a Selic em 2026 dispara fuga para o dólar, desvalorização cambial rápida, inflação regressiva sobre os mais pobres e perda de acesso a financiamento longo (encurtando ainda mais o prazo da dívida).
  3. **Consenso verificado:** tanto Arslanalp & Eichengreen (2023) quanto o IMF WEO (abr/2023) e os economistas heterodoxos brasileiros ligados à restrição externa concordam que tentar "inflacionar a dívida" no Brasil é **ineficaz e socialmente destrutivo**.

#### Alternativa 7 — Quebra Estrutural do "Resíduo Brasil" (`+3,3` a `+4,1 p.p.`) sem Cortar Selic na Marra
- **Fato empírico verificado nos Estudos 05 e 10:** mesmo controlando por **dívida pública, resultado primário, inflação, poupança doméstica e juros dos EUA**, o Brasil carrega historicamente um sobrepreço idiossincrático — o **"Resíduo Brasil"** — de **`+3,29 p.p.`** (frente a 8 emergentes) a **`+4,05 p.p.`** (frente a 15 países) na sua taxa de juros real. Na Era de Superávit (`2002–2013`, superávit médio `+2,91%` PIB), o juro real ex-ante mediano ainda foi **`7,69%`** (`P10 = 3,29%`).
- **Melhor argumento Ortodoxo / Institucional (Arida, Bacha & Lara Resende 2005; Bacha; Fraga; Pessôa; BCB):** o *Resíduo Brasil* nasce de quatro fricções estruturais atacáveis **independentemente do Fed**: **(i) incerteza jurisdicional e contencioso tributário gigante** (recuperação de garantias lenta, insegurança de contratos); **(ii) segmentação do mercado de crédito** (crédito direcionado subsidiado + cunha tributária/compulsórios + inadimplência/recuperação judicial, produzindo spread bancário médio de **`20,32 p.p.`** em `2025`, `SGS 20783`); **(iii) baixa taxa de poupança doméstica** (`14,4%–14,6%` PIB em `2025`); e **(iv) persistência das LFTs**, que enfraquecem a transmissão monetária.
- **Melhor argumento Heterodoxo / Estrutural (Lara Resende 2017/2026; Bresser-Pereira; Oreiro; Paula/Prates):** o *Resíduo Brasil* também reflete **concentração bancária elevada**, **convenção rentista** alimentada por títulos líquidos indexados à Selic (LFTs + compromissadas), **ausência de títulos de longo prazo isentos de volatilidade excessiva** e **fragilidade da estrutura produtiva/exportadora** (baixa complexidade industrial eleva a vulnerabilidade cambial). Atacar concorrência financeira (Open Finance, portabilidade, desindexação gradual), coordenação Tesouro–BCB e sofisticação produtiva reduz o piso estrutural do juro real sem precisar decretar corte artificial da Selic.
- **Por que esta é a "peça que falta" (síntese do Estudo 10):** como o Fed pode permanecer alto por anos, **a única forma de reduzir o juro real efetivo brasileiro sem provocar fuga de capitais é comprimir o *Resíduo Brasil*** — que é 100% doméstico. Cada `-1,0 p.p.` permanente no piso estrutural do juro real reduz a despesa de juros em `~0,8%` PIB/ano sobre uma DBGG de `~83%` PIB!

---

## 5. Cuidados Metodológicos, Quebras de Série e Roteiro para a Etapa 2 (Modelagem — Agente 2)

### 5.1 Armadilhas Metodológicas Obrigatórias a Documentar no Estudo 11

1. **DBGG (BCB met. 2008) vs. DBGG (FMI) vs. DBGG (met. pré-2007) vs. DLSP vs. DPF:**
   - Em `out/2026`: **DBGG BCB met. 2008** = `83,28%–83,70%` PIB (`R$ 11,27 tri`, inclui compromissadas do BCB); **DBGG met. pré-2007** (`SGS 4537`) = `95,35%` PIB (inclui toda a carteira do BCB); **DLSP** (`SGS 4513`) = `69,34%` PIB (`R$ 9,38 tri`, desconta reservas e ativos); **DPF** (Tesouro) = `R$ 8,635 tri` (`dez/2025`, apenas dívida federal mobiliária + contratual, sem compromissadas BCB nem estados/municípios). **Jamais misturar esses conceitos na mesma equação!**
2. **Revisão do PIB nominal (IBGE/BCB):** pequenas revisões de `0,3–0,5 p.p.` na razão DBGG/PIB (como `83,70%` vs `83,28%` em `out/2026`) refletem atualização do denominador PIB 12m; manter sempre consistência de extração dentro da mesma tabela.
3. **Passivo Interno BCB (`SGS 4516`) vs. Compromissadas Privadas M3 (`SGS 1839/27812`):** o enxugamento remunerado do BCB (`SGS 4516 − Base`) é `~9,78%` PIB (`~R$ 1,32 tri`), enquanto compromissadas privadas do M3 são apenas `1,19%` PIB.
4. **Estoque Bruto vs. Valor Recuperável de Ativos:** Dívida Ativa PGFN (`R$ 3,48 tri`) e Imóveis SPU (`R$ 1,35–2,1 tri`) **não** podem ser subtraídos mecanicamente da DBGG; apenas fluxos recuperáveis verificados (ex.: `R$ 66,1 bi`/ano PGFN) ou fatias alienáveis realistas entram em simulações.
5. **Efeito *Carry Cost* das Reservas:** deve incorporar o retorno efetivo em moeda estrangeira (ex.: `~4,2%–4,5%` estrutural em Treasuries; `9,18%` atípico em `2025` por ouro/paridades) **e** o diferencial cambial esperado — nunca comparar apenas Selic nominal contra zero!

### 5.2 Roteiro Sugerido de Simulações Quantitativas para o Agente 2 (`02_modelagem_desalavancagem.md`)

Com base nos números oficiais verificados nesta curadoria, recomenda-se que a Etapa 2 execute **4 blocos reproduzíveis em Python** (com análise de sensibilidade e fechamentos rivais `NK` vs. `SFC` vs. `EMP` do Estudo 10):
1. **Bloco 1 — Decomposição Histórica Exata da DBGG Brasileira (`2007–2026*`):** decompor ano a ano $\Delta \text{DBGG}$ nos 4 termos: `(i) Efeito Juros Reais`, `(ii) Efeito Crescimento g`, `(iii) Resultado Primário` e `(iv) Ajuste Estoque-Fluxo (SFA)` — mostrando empiricamente quanto da escalada pós-2014 veio de `r - g` vs. primário vs. SFA.
2. **Bloco 2 — Anatomia do Passivo e Teste Contrafactual das LFTs e Repressão Financeira (`2026–2036`):** simular choques de `+2 p.p.` na inflação e `+2 p.p.` na Selic sob **(a) estrutura brasileira atual (`52%` LFT / `24%` NTN-B / `20%` Pré)** vs. **(b) estrutura tipo México/OCDE (`10%` Flutuante / `30%` Inflação / `60%` Pré)** — provando quantitativamente por que a repressão financeira de Reinhart & Sbrancia (2015) **falha no Brasil** e quanto a desindexação gradual economiza sob choques externos do Fed.
3. **Bloco 3 — Simulação das 7 Alavancas sob Cenário de `Fed Alto` (`US 10Y = 4,5%`, `Selic` sem corte artificial):** testar cada uma das 7 alternativas **isoladamente** e em **pacotes combinados** (ex.: *Pacote Misto Realista = Reforma Tributária + Revisão de 20% do DGT + Revisão de Gastos/Supersalários + Gestão PGFN/Ativos + Compressão Gradual do Resíduo Brasil* vs. *Atalho Contábil DVR puro* vs. *Liquidação de Reservas* vs. *Repressão Financeira*), reportando trajetórias de `DBGG`, `DLSP`, `PIB`, `Juro Real Efetivo` e bandas Monte Carlo (`N = 5.000`).
4. **Bloco 4 — Fronteira de Trade-offs (*Carry Cost* das Reservas vs. Seguro ARA):** quantificar o custo fiscal líquido anual de manter `121%` ARA vs. calibrar para `105%` ARA (liberando `~US$ 45–50 bi` gradualmente para abater DBGG), testando a sensibilidade ao risco de depreciação cambial induzida (`+5%`, `+10%`, `+20%` no USD/BRL).

---

## 6. Referências Verificadas

### Literatura Internacional
- **Abbas, S. M. A., Belhocine, N., ElGanainy, A., & Horton, M. (2010/2011).** *A Historical Public Debt Database*. IMF Working Paper WP/10/245; publicado em *IMF Economic Review*, 59(4), 717–742.
- **Abbas, S. A., Akitoby, B., Andritzky, J., Berger, H., Komatsuzaki, T., & Tyson, J. (2013).** *Dealing with High Debt in an Era of Low Growth*. IMF Staff Discussion Note SDN/13/07.
- **Alesina, A., Favero, C., & Giavazzi, F. (2019).** *Austerity: When It Works and When It Doesn't*. Princeton University Press.
- **Arslanalp, S., & Eichengreen, B. (2023).** *Living with High Public Debt*. Federal Reserve Bank of Kansas City — Jackson Hole Economic Policy Symposium (August 2023) / IMF.
- **Blanchard, O. (2023).** *Fiscal Policy under Low Interest Rates*. MIT Press.
- **Eichengreen, B., El-Ganainy, A., Esteves, R., & Mitchener, K. J. (2021).** *In Defense of Public Debt*. Oxford University Press.
- **IMF (2018).** *Fiscal Monitor: Managing Public Wealth* (October 2018) — Public Sector Balance Sheet (PSBS) Database.
- **IMF (2023).** *World Economic Outlook* (April 2023), Chapter 3: *Coming Down to Earth: How to Tackle Soaring Public Debt*.
- **IMF (2025; 2026).** *Brazil: Article IV Consultation Staff Reports* (Avaliação de Adequação de Reservas — Métrica ARA `126%` em `dez/2024` e `121%` em `dez/2025`).
- **OECD (2024; 2025).** *Global Debt Report / Sovereign Borrowing Outlook*. Organisation for Economic Co-operation and Development.
- **Reinhart, C. M., & Sbrancia, M. B. (2015).** *The Liquidation of Government Debt*. *Economic Policy*, 30(82), 291–333 (NBER WP 16893).

### Fontes Oficiais Brasileiras e Debate Nacional
- **Banco Central do Brasil (BCB).** *Estatísticas Fiscais* e *Sistema Gerenciador de Séries Temporais (SGS)* — séries `432`, `433`, `4390`, `1839`, `4478`, `4481`, `4513`, `4516`, `4537`, `5727`, `5760`, `5793`, `13761`, `13762`, `20783`, `23079`, `23080`, `27812` (auditadas em `dados/processed/` e `dados/raw/estudo09_v2/`).
- **Banco Central do Brasil (BCB, mar/2026).** *Relatório de Gestão das Reservas Internacionais* (exercício `2025`: estoque `US$ 358,23 bi`, rentabilidade `9,18%`, ouro `7,19%`, USD `72%`, EUR `6,60%`).
- **Banco Central do Brasil (BCB, 2021–2026).** *Lei nº 14.185/2021*, *Resolução BCB nº 129/2021*, *Comunicado BCB nº 45.343 (jun/2026)* e *Resolução BCB nº 606 (nov/2026)* — Depósitos Voluntários Remunerados.
- **IBGE.** *Contas Nacionais Trimestrais* (`SIDRA 1846`, `1621`), *IPCA* (`1737`) e *PNAD Contínua* (`6381`).
- **Procuradoria-Geral da Fazenda Nacional (PGFN, 2025–2026).** *PGFN em Números* (estoque da Dívida Ativa `R$ 3,23–3,48 tri`, recuperação recorde `R$ 66,1 bi` em `2025`, sendo `R$ 30,8 bi` via transação tributária — Lei nº 13.988/2020).
- **Receita Federal do Brasil (RFB, 2024–2025).** *Demonstrativo de Gastos Tributários (DGT) — PLOA 2025 (`R$ 544,47 bi` / `4,40%` PIB) e PLOA 2026 (`R$ 612,84 bi` / `4,43%` PIB)*.
- **Secretaria do Patrimônio da União (SPU) / Balanço Geral da União (BGU) / TCU.** Registros patrimoniais dos imóveis da União (`~742–800 mil` imóveis; valor contabilizado `R$ 1,35–2,1 tri`).
- **Secretaria do Tesouro Nacional (STN, 2025–2026).** *Relatório Mensal da Dívida (RMD — dez/2025 e 2S/2026)*, *Plano Anual de Financiamento (PAF)* e *Resultado do Tesouro Nacional (RTN)*.
- **Debate Econômico Brasileiro:** Arida, Bacha & Lara Resende (2005); Lara Resende (2017; 2026); Borges / CCiF & IPEA (impacto da Reforma Tributária EC 132/2023 + LC 214/2025 no PIB potencial); Movimento Pessoas à Frente & IFI (custo dos supersalários `R$ 20–24 bi`/ano); Barbosa, Mendes, Goldfajn, Salto, Garcia e Loyola (debates sobre reservas internacionais, LFTs e transmissão monetária).
