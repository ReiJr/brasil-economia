# Estudo Piloto 01 — Análise Econométrica, Simulações Estruturais Comparadas e Benchmark Computacional (Brasil, 1996–2025)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data da execução:** 14/12/2026  
**Status:** Concluído — pronto para auditoria crítica pelo Agente 3 (Revisor Crítico)  
**Script reproduzível:** [`estudos/01_piloto_painel_base/scripts/rodar_modelos_piloto.py`](scripts/rodar_modelos_piloto.py)  
**Outputs numéricos e visuais:** [`resultados/resultados_piloto.json`](resultados/resultados_piloto.json), tabelas CSV em `resultados/` e painel interativo autocontido [`resultados/painel_visual_piloto.html`](resultados/painel_visual_piloto.html).

> **Compromisso com o Protocolo Metodológico (`PROTOCOLO_METODOLOGICO.md`):** Todos os números citados neste relatório são reproduzidos diretamente pelo script versionado sobre os painéis validados em `dados/processed/` (execução 100% offline, semente fixa `SEED = 202501`). Fatos empíricos, premissas teóricas e interpretações condicionais são mantidos estritamente separados; correlações reduzidas nunca são tratadas como causalidade estrutural provada.

---

## Seção 1 — Pergunta, Escopo, Dados e Limitações

### 1.1 Pergunta do Estudo Piloto
Este estudo piloto valida o ferramental quantitativo do Agente 2 sobre o painel macroeconômico base do Brasil (1996–2025) para responder a duas perguntas complementares:

1. **Pergunta macroeconômica:** *Como se comportam o PIB, o investimento (FBKF) e a indústria de transformação brasileira diante de variações nos juros reais e no câmbio efetivo real nos dados trimestrais de 1996–2025, e onde convergem ou divergem as projeções de modelos estruturais rivais (Pós-Keynesiano/SFC vs. Novo-Keynesiano estilo BCB) calibrados ao ponto de partida de 2025?*
2. **Pergunta computacional:** *Qual é o custo computacional real dessas três camadas quantitativas no hardware local, e em que fronteira de modelagem econômica avançada o uso de GPUs deixa de ser desperdício e passa a ser tecnicamente necessário?*

### 1.2 Fontes de Dados e Janelas Analíticas
Foram utilizados **exclusivamente** os três arquivos processados e auditados pelo Agente 1 em `dados/processed/`:

| Arquivo Base | Recorte Utilizado no Piloto | Nº Obs. | Variáveis Utilizadas |
| :--- | :--- | :---: | :--- |
| `painel_anual_consolidado.csv` | `1996`–`2025` (`ano_completo_cnt = 1`; **2026 excluído** por estar incompleto) | 30 anos | PIB real, FBKF real, Ind. Transf. real, FBKF/PIB, Ind./VA, IPCA, Juro real ex-post, Câmbio efetivo real, DBGG dez. (`2006`–`2025`, 20 anos). |
| `painel_trimestral_ibge.csv` | `1996Q1`–`2025Q4` (janela fechada; exclui `2026Q1–Q3`) | 120 trimestres | Índices de volume dessazonalizados (`IBGE 1621`, 1995=100) de PIB, FBKF e Indústria de Transformação; participações correntes (`IBGE 1846`). |
| `painel_mensal_bcb.csv` | `1996-01`–`2025-12` (agregado por média trimestral em `1996Q1`–`2025Q4`) | 120 trimestres *(76 para DBGG)* | Juro real ex-post 12m (`Selic 4390 / IPCA 433`), Câmbio Efetivo Real (`BCB 11752`, Jun/1994=100, valores mais altos = moeda mais depreciada), DBGG (% PIB, `BCB 13762`, trimestres completos de `2007Q1`–`2025Q4`). |

### 1.3 Limitações Explícitas do Painel Base Atual
O rigor científico exige declarar desde o início **o que os dados atuais não contêm e o que, portanto, não pode ser concluído apenas com este painel**:

1. **Ausência de Produtividade Total dos Fatores (PTF) e produtividade do trabalho** (previstas para acoplamento futuro via FGV IBRE / Penn World Table): impede a contabilidade direta do crescimento (*Growth Accounting*) e obriga que o choque de produtividade na Camada 3 seja simulado estruturalmente, não estimado diretamente no SVAR.
2. **Ausência de investimento público e resultado primário (RTN / Tesouro Nacional):** o painel atual contém a **DBGG** (`2006-12`+), mas não separa FBKF pública de privada nem traz a série histórica do resultado primário. Assim, multiplicadores fiscais de investimento público são avaliados via simulação estrutural comparada (Camada 3), e o primário neutro do baseline (`s_0 = 0,0%` do PIB) entra como **premissa calibrada explícita**.
3. **Ausência de termos de troca, preços de commodities e risco global (VIX/EMBI):** no Brasil, fortes depreciações cambiais ocorrem frequentemente durante crises internacionais ou fiscais. Sem esses controles externos no SVAR e nas Projeções Locais, o choque "cambial" capturado econometricamente mistura choques puros de câmbio com choques de aversão ao risco e queda de termos de troca.
4. **Quebras estruturais e caudas pesadas (1999, 2008, 2015–2016, 2020Q2):** a pandemia de 2020 gerou saltos trimestrais extremos fora de qualquer distribuição normal. Para evitar *cherry-picking*, toda estimação principal usa a amostra fechada completa (`1996Q2`–`2025Q4`), acompanhada de checagem explícita de sensibilidade com dummies para `2020Q2`–`2020Q3`.

---

## Seção 2 — Metodologias e Equações Explícitas

Para tornar o estudo acessível a leitores não economistas sem abrir mão do rigor formal, cada método é apresentado primeiro em intuição econômica e, em seguida, em sua forma matemática exata.

### 2.1 Camada 1 — Estacionariedade (ADF) e Risco de Correlação Espúria
**Intuição:** Se duas séries crescem ou caem ao longo de décadas por tendências próprias (como o PIB brasileiro e a dívida pública, ou o nível de preços e o número de celulares), uma correlação simples entre seus **níveis** pode gerar coeficientes altíssimos ($r > 0{,}7$) mesmo que não exista relação causal alguma entre elas — fenômeno chamado de **correlação espúria** (Granger & Newbold, 1974). Por isso, antes de estimar modelos dinâmicos, testamos se cada série é **estacionária** (oscila em torno de uma média estável) ou se possui **raiz unitária** (acumula choques permanentemente, exigindo trabalhar com variações / primeiras diferenças).

**Equação do teste Augmented Dickey-Fuller (ADF):**
$$\Delta y_t = \alpha \; (+ \beta t) + \gamma y_{t-1} + \sum_{j=1}^{k} \delta_j \Delta y_{t-j} + \varepsilon_t$$
- Hipótese nula ($H_0$): $\gamma = 0$ (série não estacionária / raiz unitária).
- Seleção da defasagem $k \in \{0, \dots, 8\}$ por critério de informação AIC na mesma janela efetiva; valores críticos exatos da superfície de resposta de **MacKinnon (2010)** ajustados ao tamanho efetivo da amostra $T$.
- Testamos todas as séries em nível (com constante e com constante + tendência) e em primeira diferença (com constante).

### 2.2 Camada 2 — SVAR com Identificação Recursiva (Cholesky) e Projeções Locais de Jordà

#### A. Vetor Autorregressivo Estrutural — SVAR($p$)
**Intuição:** Um VAR trata todas as variáveis macroeconômicas como interdependentes (cada variável hoje depende do seu próprio passado e do passado das demais). Como os erros contemporâneos das equações são correlacionados entre si, precisamos de uma regra de identificação para isolar "choques puros" — por exemplo, um aumento de juros que não seja apenas reação automática ao PIB. A **decomposição de Cholesky** impõe uma ordenação causal dentro do mesmo trimestre: variáveis ordenadas antes não reagem contemporaneamente a choques nas variáveis ordenadas depois, mas podem reagir a partir do trimestre seguinte.

**Equações do VAR($p$) em forma reduzida e identificação estrutural:**
$$Y_t = c + \sum_{j=1}^{p} A_j Y_{t-j} + u_t, \qquad u_t \sim (0, \Sigma_u)$$
com $Y_t \in \mathbb{R}^5$ composto por séries estacionárias (confirmadas $I(0)$ após diferenciação na Camada 1):
- **Ordem A (Atividade Real Primeiro — Baseline):** $Y_t^A = [\Delta \ln \text{PIB}_t,\; \Delta \ln \text{FBKF}_t,\; \Delta \ln \text{Ind}_t,\; \Delta r_t,\; \Delta \ln e_t]'$ (variáveis de volume multiplicadas por 100, aproximando variação percentual QoQ; $r_t$ em p.p. a.a.). Premissa: produção e investimento físico têm rigidez de implementação dentro do trimestre, enquanto juros e câmbio reagem imediatamente a notícias de atividade.
- **Ordem B (Preços Financeiros Primeiro — Teste de Sensibilidade):** $Y_t^B = [\Delta \ln e_t,\; \Delta r_t,\; \Delta \ln \text{PIB}_t,\; \Delta \ln \text{FBKF}_t,\; \Delta \ln \text{Ind}_t]'$. Premissa alternativa: choques externos/cambiais e decisões de juros afetam a atividade já no mesmo trimestre.

Fatorando $\hat{\Sigma}_u = P P'$ ($P$ triangular inferior), os choques ortogonalizados são $\varepsilon_t = P^{-1} u_t$, a Função Impulso-Resposta (IRF) em diferenças no horizonte $h$ é $\Theta_h = \Phi_h P$ (com $\Phi_0 = I_5$ e $\Phi_h = \sum_{j=1}^{\min(h,p)} \Phi_{h-j} A_j$), e a **IRF acumulada** (efeito percentual/p.p. sobre o *nível* da variável após $h$ trimestres) é:
$$\Psi_h = \sum_{s=0}^{h} \Theta_s, \qquad h = 0, 1, \dots, 12$$
A **Decomposição da Variância do Erro de Previsão (FEVD)** da variável $i$ atribuída ao choque $j$ no horizonte $h$ é:
$$\text{FEVD}_{i,j}(h) = 100 \times \frac{\sum_{s=0}^{h-1} (\Theta_{s,ij})^2}{\sum_{s=0}^{h-1} \sum_{m=1}^{5} (\Theta_{s,im})^2}$$
Os intervalos de confiança de **68%** (percentis 16–84) e **90%** (percentis 5–95) são obtidos por **bootstrap residual não-paramétrico com 1.000 replicações**, preservando a correlação contemporânea entre os resíduos e descartando eventuais sorteios instáveis (módulo máximo dos autovalores da matriz companheira $\ge 1$).

#### B. Projeções Locais de Jordà (2005) com Erros-Padrão HAC (Newey-West)
**Intuição:** Enquanto o SVAR extrapola todos os horizontes futuros a partir de um único conjunto de coeficientes de curto prazo (o que amplifica erros se o modelo for mal especificado), as **Projeções Locais** estimam uma regressão direta separada para cada horizonte $h = 0, \dots, 12$.

**Equação estimada para cada horizonte $h$:**
$$y_{t+h} - y_{t-1} = \alpha_h + \beta_h x_t + \delta_h' Z_t + \sum_{\ell=1}^{2} \gamma_{h,\ell}' W_{t-\ell} + e_{t+h}$$
onde $y$ é $100 \ln(\text{FBKF})$, $100 \ln(\text{Ind. Transf.})$ ou $100 \ln(\text{PIB})$; $x_t$ é o choque ($\Delta r_t$ ou $\Delta \ln e_t$); $Z_t$ contém controles contemporâneos coerentes com a Ordem A; e $W_{t-\ell}$ inclui duas defasagens das 5 variáveis do sistema. Como a sobreposição de horizontes gera autocorrelação nos erros $e_{t+h}$, todos os erros-padrão usam o estimador **HAC de Newey-West** com kernel de Bartlett e largura de banda $M = \max(h + 1, \lfloor 4(T/100)^{2/9} \rfloor)$.

### 2.3 Camada 3 — Simulações Estruturais Comparadas (SFC vs. NK)
**Intuição:** Econometria sobre dados passados mede reações médias históricas, mas não responde diretamente a políticas novas (como um plano plurianual de investimento público) sem teoria econômica. Para evitar viés ideológico, simulamos **exatamente os mesmos 4 choques** em **dois modelos rivais transparentes**, ambos partindo dos dados verificados de 2025 e compartilhando **a mesma identidade contábil exata da dívida pública**.

#### Ponto de Partida Empírico (Baseline Brasil 2025) e Equação Comum da DBGG
Valores lidos diretamente de `painel_anual_consolidado.csv` (ano 2025):
- $\text{DBGG}_0 = 78{,}64\%$ do PIB (`dbgg_pct_pib_dez`);
- $\text{FBKF/PIB}_0 = 16{,}68\%$ (`taxa_investimento_ibge_pct`);
- $\text{Ind./VA}_0 = 13{,}81\%$ (`part_ind_transf_va_pct`);
- $r_0 = 9{,}66\%$ a.a. (`juro_real_expost_anual_pct`); $\pi_0 = 4{,}26\%$ a.a. (`ipca_anual_pct`); $g_{2025} = 2{,}29\%$ a.a.
- **Premissas de referência neutra comuns aos dois modelos (declaradas):** crescimento potencial inicial $g_{\text{pot},0} = 2{,}00\%$ a.a., juro real neutro inicial $r^*_0 = 5{,}50\%$ a.a., meta de inflação $\pi^* = 3{,}00\%$ a.a., resultado primário estrutural neutro $s_0 = 0{,}00\%$ do PIB, investimento público base $i^g_0 = 2{,}20\%$ do PIB e elasticidade/carga tributária $\tau = 0{,}32$.

**Identidade exata da dívida pública (comum aos Modelos A e B, em trimestres $t = 1, \dots, 20$):**
$$s_t = s_0 + \tau \cdot \text{hiato}_t - \Delta i^g_t, \qquad d_t = \frac{1 + r_{t-1}/400}{1 + g_t/400}\, d_{t-1} - \frac{s_t}{4}$$

#### Modelo A — Fechamento Pós-Keynesiano / SFC Simplificado (Guiado por Demanda)
- **Multiplicador keynesiano estrutural:** $k = \frac{1}{1 - c_1(1 - \tau) + \mu_m}$, com $c_1 = 0{,}65$, $\mu_m = 0{,}16 \implies k \approx 1{,}39$.
- **Investimento privado (% PIB) com acelerador convergente e *crowding-in*:**
  $$i^p_t = i^p_0 + \rho_I (i^p_{t-1} - i^p_0) + \alpha_u \text{gap}_{t-1} + \theta_{ci} \Delta i^g_t - \eta_r (r_{t-1} - r^{\text{base}}_{t-1}) + 0{,}25\,\Delta a_t$$
  com $\rho_I = 0{,}65$, $\alpha_u = 0{,}08$, $\theta_{ci} = 0{,}35$, $\eta_r = 0{,}25$; $\text{FBKF}_t = i^p_t + i^g_0 + \Delta i^g_t$.
- **Demanda agregada (desvio do produto):**
  $$\text{gap}_t = \rho_y \text{gap}_{t-1} + (1 - \rho_y)\, k \left[(i^p_t - i^p_0) + \Delta i^g_t + \beta_{nx} \tilde{e}_t\right]$$
  com $\rho_y = 0{,}55$, $\beta_{nx} = 0{,}08$.
- **Indústria (% VA) e crescimento potencial endógeno (efeito Kaldor-Verdoorn):**
  $$\text{ind}_t = \text{ind}_0 + 0{,}70(\text{ind}_{t-1} - \text{ind}_0) + 0{,}30\left[\psi_e \tilde{e}_t + \psi_I (\text{FBKF}_t - \text{FBKF}_0) + \psi_a \Delta a_t\right]$$
  $$g^{\text{pot}}_t = g_{\text{pot},0} + \Delta a_t + \lambda_{KV}\max\!\big(0, (\text{FBKF}_t - \text{FBKF}_0) + (\text{ind}_t - \text{ind}_0)\big)$$
  com $\psi_e = 0{,}070$, $\psi_I = 0{,}18$, $\psi_a = 0{,}35$, $\lambda_{KV} = 0{,}05$.
- **Inflação (custos + folga crítica) e juro real administrado:** inflação só acelera por demanda acima de folga crítica ($\text{gap}_t > 1{,}5\%$, $\kappa_{\text{SFC}} = 0{,}12$), com repasse cambial moderado ($\gamma_{\text{pt}} = 0{,}09$) e resposta quase nula do prêmio de risco à dívida doméstica ($\phi_{d,\text{SFC}} = 0{,}015$).

#### Modelo B — Fechamento Novo-Keynesiano de Pequena Economia Aberta (estilo BCB)
- **Prêmio de risco fiscal e juro neutro endógeno ($r^*_t$):**
  $$r^*_t = r^*_0 + \phi_d \max(0, d_{t-1} - d_0) + \phi_{\text{def}} \max(0, \Delta i^g_t) - 0{,}20\,\Delta a_t$$
  com $\phi_d = 0{,}12$ p.p. de juro neutro por +1 p.p. de DBGG acima de $d_0$ e $\phi_{\text{def}} = 0{,}25$.
- **Curva IS (hiato do produto):**
  $$h_t = \alpha_h h_{t-1} - \alpha_r (r_{t-1} - r^*_{t-1}) + \alpha_g \Delta i^g_t + \alpha_e \tilde{e}_{t-1}$$
  com $\alpha_h = 0{,}62$, $\alpha_r = 0{,}32$, $\alpha_g = 0{,}60$, $\alpha_e = 0{,}035$.
- **Expectativas e Curva de Phillips:**
  $$E_t[\pi_{t+1}] = \omega \pi^* + (1-\omega)\pi_{t-1} + \psi_{d\pi}\max(0, d_{t-1} - d_0)$$
  $$\pi_t = \beta_1 \pi_{t-1} + (1-\beta_1) E_t[\pi_{t+1}] + \kappa_{\text{NK}} h_t + \gamma_{\text{pt,NK}} \Delta \tilde{e}_t - \gamma_{a\pi,\text{NK}} \Delta a_t$$
  com $\omega = 0{,}65$, $\psi_{d\pi} = 0{,}025$, $\beta_1 = 0{,}45$, $\kappa_{\text{NK}} = 0{,}24$, $\gamma_{\text{pt,NK}} = 0{,}16$, $\gamma_{a\pi,\text{NK}} = 0{,}45$.
- **Regra de Taylor suavizada e UIP:**
  $$i^{\text{alvo}}_t = r^*_t + \pi^* + \phi_\pi (\pi_t - \pi^*) + \phi_y h_t + \varepsilon^m_t, \qquad i_t = \rho_i i_{t-1} + (1 - \rho_i) i^{\text{alvo}}_t, \qquad r_t = i_t - E_t[\pi_{t+1}]$$
  com $\rho_i = 0{,}68$, $\phi_\pi = 1{,}65 > 1$, $\phi_y = 0{,}40$. Nos cenários sem câmbio fixo exógeno, o câmbio real segue UIP suavizada ($\theta_{\text{uip}} = 0{,}80$). A FBKF sofre *crowding-out* quando $r_t > r^*_0$ ($\eta_r = 0{,}25$), e a indústria responde menos ao câmbio ($\psi_e = 0{,}045$) e sofre compressão por juros reais altos ($\psi_r = 0{,}12$).

---

## Seção 3 — Resultados da Camada 1: Ciclos, Correlações Espúrias e Estacionariedade

### 3.1 Desempenho e Volatilidade por Ciclo Macroeconômico (1996–2025)
*Fonte: `resultados/camada1_ciclos.csv`. Médias e desvios-padrão anuais (30 anos completos, excluindo 2026) + volatilidade trimestral (DP das taxas QoQ em `%`, 119 observações).*

| Ciclo Macroeconômico | PIB Real (% a.a.) Média ± DP | FBKF Real (% a.a.) Média ± DP | Ind. Transf. (% a.a.) Média ± DP | FBKF/PIB (%) Média | Ind./VA (%) Média | Juro Real (% a.a.) Média ± DP | Câmbio Efet. Real Média | DBGG Dez. (% PIB) Média *(n)* | DP Trim. PIB / FBKF / Ind. (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1996–2002** (Pós-Real/Tripé) | 2,18 ± 1,53 | 0,75 ± 5,39 | 0,62 ± 3,36 | 18,28 | 14,70 | 14,64 ± 6,92 | 94,70 | — *(0)* | 1,15 / 2,58 / 4,05 |
| **2003–2010** (Expansão/Comm.) | 4,08 ± 2,59 | 6,64 ± 7,57 | 3,18 ± 5,86 | 18,15 | 16,50 | 8,43 ± 3,51 | 103,38 | 55,83 *(5)* | 1,29 / 4,51 / 3,84 |
| **2011–2014** (Desaceleração) | 2,35 ± 1,49 | 2,30 ± 5,10 | -0,45 ± 3,69 | 20,53 | 12,68 | 3,43 ± 1,29 | 85,03 | 53,19 *(4)* | 0,96 / 2,27 / 2,09 |
| **2015–2016** (Recessão) | -3,41 ± 0,19 | -13,04 ± 1,29 | -6,63 ± 2,63 | 16,68 | 12,36 | 4,82 ± 3,48 | 108,59 | 67,67 *(2)* | 0,86 / 3,15 / 1,58 |
| **2017–2019** (Recup. Lenta) | 1,44 ± 0,30 | 2,23 ± 4,19 | 1,09 ± 1,39 | 15,04 | 12,24 | 3,65 ± 2,78 | 104,62 | 74,48 *(3)* | 0,43 / 3,14 / 1,36 |
| **2020–2025** (Pand./Pós-Pand.) | 2,24 ± 2,82 | 3,18 ± 5,91 | 0,17 ± 3,25 | 17,05 | 14,07 | 3,82 ± 5,86 | 131,75 | 77,45 *(6)* | 2,73 / 5,58 / 6,72 |
| **1996–2025 (Total 30 anos)** | **2,27 ± 2,63** | **2,24 ± 7,21** | **0,63 ± 4,46** | **17,87** | **14,38** | **7,57 ± 6,29** | **105,06** | **65,77 *(20)*** | **1,60 / 4,07 / 4,19** |

**Fatos estilizados observados (sem inferência causal):**
- A volatilidade da FBKF (`7,21 p.p.` anual; `4,07%` QoQ) e da Indústria de Transformação (`4,46 p.p.` anual; `4,19%` QoQ) é **2,5 a 2,7 vezes maior** do que a do PIB (`2,63 p.p.` anual; `1,60%` QoQ).
- Em todos os 6 ciclos, o crescimento real médio da Indústria de Transformação ficou abaixo do PIB (média de 30 anos: `0,63%` vs. `2,27%` a.a.).
- A volatilidade trimestral em `2020–2025` disparou para mais que o dobro da média histórica (`DP PIB = 2,73%`, `DP Indústria = 6,72%`), refletindo o choque exógeno da pandemia em `2020Q2–Q3`.

### 3.2 Testes de Estacionariedade (ADF — MacKinnon 2010)
*Fonte: `resultados/camada1_adf_estacionariedade.csv`. Janela `1996Q1`–`2025Q4` (120 tri; DBGG `2007Q1`–`2025Q4`, 76 tri).*

| Série Trimestral | Nível (constante): ADF (`lags`) | Nível (const. + tend.): ADF (`lags`) | 1ª Diferença (const.): ADF (`lags`) | Valor Crítico 5% / 1% (1ª Diff) | Ordem de Integração |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **PIB real** (`100*ln`) | -1,3085 *(0)* — NS | -1,4600 *(0)* — NS | **-8,7737** *(1)* — **1%** | -2,8866 / -3,4875 | **$I(1)$** |
| **FBKF real** (`100*ln`) | -1,4650 *(1)* — NS | -1,8771 *(1)* — NS | **-9,0610** *(0)* — **1%** | -2,8864 / -3,4870 | **$I(1)$** |
| **Ind. Transf.** (`100*ln`) | -2,4887 *(0)* — NS | -2,5096 *(0)* — NS | **-9,6928** *(1)* — **1%** | -2,8866 / -3,4875 | **$I(1)$** |
| **Juro Real ex-post** (% a.a.) | -2,6284 *(8)* — 10% *(limítrofe)* | -1,4434 *(8)* — NS | **-3,9494** *(8)* — **1%** | -2,8882 / -3,4912 | **$I(1)$** *(a 5%)* |
| **Câmbio Efet. Real** (`100*ln`) | -2,4659 *(1)* — NS | -2,5470 *(1)* — NS | **-8,4955** *(0)* — **1%** | -2,8864 / -3,4870 | **$I(1)$** |
| **DBGG** (% PIB, `2007Q1+`) | -0,7773 *(2)* — NS | -2,5253 *(1)* — NS | **-4,7361** *(1)* — **1%** | -2,9020 / -3,5233 | **$I(1)$** |

**Conclusão diagnóstica:** Nenhuma das 6 séries é estacionária em nível a 5% (apenas o juro real com constante rejeita $H_0$ na margem de 10%, falhando quando se inclui tendência), e **todas as 6 tornam-se fortemente estacionárias a 1% em primeira diferença**. Isso valida tecnicamente o uso de primeiras diferenças no SVAR da Camada 2.

### 3.3 Correlações em Níveis vs. Primeiras Diferenças (Evidência Prática de Correlação Espúria)
*Fonte: `resultados/camada1_correlacoes_nivel_vs_diff.csv`. Atenção: p-valores em nível são marcados como "ingênuos" porque testes $t$ padrão são estatisticamente inválidos para séries $I(1)$.*

| Par de Variáveis (Trimestral) | $r$ em Nível | $p$ ingênuo ($N$) | $r$ em 1ª Diferença | $p$ em Diferença ($N$) | Mudança $|\Delta r|$ | Inversão de Sinal? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **PIB vs. FBKF** | +0,9237 | 0,0000 (120) | **+0,7320** | 0,0000 (119) | 0,1917 | Não (co-movimento cíclico real) |
| **PIB vs. Ind. Transf.** | +0,6693 | 0,0000 (120) | **+0,8186** | 0,0000 (119) | 0,1493 | Não (co-movimento cíclico real) |
| **PIB vs. Juro Real** | -0,7583 | 0,0000 (120) | **-0,2096** | 0,0221 (119) | 0,5486 | Não (queda brusca de magnitude) |
| **FBKF vs. Juro Real** | -0,7031 | 0,0000 (120) | **-0,1877** | 0,0410 (119) | 0,5154 | Não (queda brusca de magnitude) |
| **Ind. Transf. vs. Juro Real** | -0,5967 | 0,0000 (120) | **-0,1899** | 0,0386 (119) | 0,4068 | Não (queda brusca de magnitude) |
| **PIB vs. Câmbio Efet. Real** | +0,2701 | 0,0029 (120) | **-0,2524** | 0,0056 (119) | 0,5225 | **SIM (inverte sinal!)** |
| **FBKF vs. Câmbio Efet. Real** | +0,0085 | 0,9265 (120) | **-0,1972** | 0,0316 (119) | 0,2057 | **SIM (inverte sinal!)** |
| **Ind. Transf. vs. Câmbio Real** | -0,1488 | 0,1047 (120) | **-0,2582** | 0,0046 (119) | 0,1094 | Não |
| **PIB vs. DBGG** (`2007Q1+`) | +0,4530 | 0,0000 (76) | **-0,1581** | 0,1756 (75) | 0,6111 | **SIM (e perde significância)** |
| **Ind. Transf. vs. DBGG** (`2007Q1+`) | -0,7741 | 0,0000 (76) | **+0,0509** | 0,6643 (75) | 0,8250 | **SIM (espúria clássica!)** |
| **Câmbio Real vs. DBGG** (`2007Q1+`) | +0,8690 | 0,0000 (76) | **+0,2807** | 0,0147 (75) | 0,5883 | Não (mas cai de 0,87 para 0,28) |

**Lição empírica central da Camada 1:** Quem olhasse apenas a correlação em níveis concluiria erroneamente que "dívida pública alta destrói a indústria" ($r = -0{,}774$) ou que "dívida pública alta aumenta o PIB" ($r = +0{,}453$). Ao remover as tendências estocásticas em primeiras diferenças, **ambas as correlações invertem de sinal e tornam-se estatisticamente indistinguíveis de zero** ($p = 0{,}66$ e $p = 0{,}18$). Já a correlação contemporânea negativa entre variações de juros reais e atividade (`-0,19` a `-0,21`, $p < 0{,}05$) e entre depreciação cambial abrupta e atividade (`-0,20` a `-0,26`, $p < 0{,}05$) sobrevive à diferenciação — exigindo análise dinâmica (Camada 2) para separar ordem temporal e endogeneidade.

---

## Seção 4 — Resultados da Camada 2: SVAR Trimestral e Projeções Locais de Jordà

### 4.1 Seleção de Defasagens, Estabilidade e Diagnósticos do SVAR (`1996Q2`–`2025Q4`, $T = 119$)
*Fonte: `resultados/resultados_piloto.json` (`camada2`). Comparação na mesma janela efetiva $T_{\text{eff}} = 115$.*

| Defasagem $p$ | AIC | BIC | HQIC | Módulo Máx. Autovalor | Estável ($<1$)? |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **$p = 1$ (selecionado)** | **8,3563** | **8,9531** | **8,5985** | **0,4932** | **Sim** |
| $p = 2$ | 8,4342 | 9,6277 | 8,9186 | 0,5973 | Sim |
| $p = 3$ | 8,4050 | 10,1952 | 9,1316 | 0,7196 | Sim |
| $p = 4$ | 8,4207 | 10,8076 | 9,3895 | 0,8183 | Sim |

- **Estabilidade e bootstrap:** Todos os critérios (AIC, BIC e HQIC) selecionaram **`p = 1`** ($T_{\text{eff}} = 118$, raiz máxima `0,4932 < 1`). Nas **1.000 replicações bootstrap** (tanto Ordem A quanto Ordem B), **100% (1.000/1.000)** foram estáveis (`0` descartadas).
- **Diagnósticos transparentes dos resíduos (Ordem A, $p = 1$):**
  - $R^2$ por equação: `dlog_pib` (`0,029`), `dlog_fbkf` (`0,157`), `dlog_ind_transf` (`0,114`), `d_juro_real` (`0,394`), `dlog_cambio_efetivo_real` (`0,138`).
  - **Ljung-Box (autocorrelação residual):** sem autocorrelação relevante em PIB ($p_{Q4}=0{,}51$), FBKF ($p_{Q4}=0{,}29$) e Câmbio ($p_{Q4}=0{,}66$), mas há autocorrelação residual significativa em `d_juro_real` ($p_{Q4}=0{,}0000$; reflexo da janela móvel de 12 meses do juro real ex-post) e limítrofe na Indústria ($p_{Q4}=0{,}045$, $p_{Q8}=0{,}196$). Por transparência, reportamos também o teste de sensibilidade com **`VAR(2)`**.
  - **Jarque-Bera (normalidade):** rejeita normalidade em todas as 5 equações ($p = 0{,}0000$), consequência de choques extremos históricos (1999, 2008 e pandemia `2020Q2`). Justamente por isso o **bootstrap residual não-paramétrico** é superior à inferência assintótica normal, e incluímos checagem explícita com dummies de pandemia (`2020Q2`–`2020Q3`).

### 4.2 Funções Impulso-Resposta Acumuladas (SVAR): Sensibilidade à Ordenação, Pandemia e $p = 2$
*Choque estrutural de +1 DP na Ordem A: `+1,25 p.p.` em `d_juro_real` e `+6,16%` em `dlog_cambio_efetivo_real`. Valores representam variação acumulada em `%` sobre o nível da variável resposta. Fonte: `camada2_svar_irf_ordemA.csv`, `camada2_svar_irf_ordemB.csv` e `resultados_piloto.json`.*

| Choque (+1 DP) → Resposta | Horiz. | Ordem A (Ativ.→Fin.) | IC 68% (Ordem A) | IC 90% (Ordem A) | Ordem B (Fin.→Ativ.) | Ordem A + Dummy Covid | Ordem A (`VAR(2)`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Juro Real → PIB (%)** | $h=4$ | +0,125 | [-0,113; +0,361] | [-0,297; +0,533] | **-0,519** | +0,092 | +0,038 |
| **Juro Real → PIB (%)** | $h=12$ | +0,129 | [-0,136; +0,377] | [-0,336; +0,581] | **-0,515** | +0,071 | +0,029 |
| **Juro Real → FBKF (%)** | $h=4$ | -0,181 | [-0,784; +0,473] | [-1,276; +0,932] | **-1,690** | -0,136 | -0,478 |
| **Juro Real → FBKF (%)** | $h=12$ | -0,222 | [-0,908; +0,482] | [-1,487; +1,003] | **-1,730** | -0,245 | -0,475 |
| **Juro Real → Ind. Transf. (%)** | $h=4$ | -0,134 | [-0,593; +0,346] | [-0,925; +0,658] | **-1,423** | -0,129 | -0,318 |
| **Juro Real → Ind. Transf. (%)** | $h=12$ | -0,150 | [-0,658; +0,361] | [-1,034; +0,703] | **-1,440** | -0,186 | -0,278 |
| **Câmbio Real → PIB (%)** | $h=4$ | **-0,209** | [-0,359; -0,031] | [-0,475; +0,107] | **-0,602** | -0,346 | -0,433 |
| **Câmbio Real → PIB (%)** | $h=12$ | **-0,211** | [-0,361; -0,029] | [-0,481; +0,090] | **-0,605** | -0,346 | -0,366 |
| **Câmbio Real → FBKF (%)** | $h=4$ | **-0,698** | [-1,114; -0,189] | [-1,416; +0,125] | **-1,424** | -1,185 | -1,162 |
| **Câmbio Real → FBKF (%)** | $h=12$ | **-0,678** | [-1,096; -0,169] | [-1,413; +0,151] | **-1,397** | -1,177 | -1,024 |
| **Câmbio Real → Ind. Transf. (%)** | $h=4$ | **-0,373** | [-0,663; -0,015] | [-0,904; +0,238] | **-1,078** | -0,721 | -0,576 |
| **Câmbio Real → Ind. Transf. (%)** | $h=12$ | **-0,363** | [-0,656; -0,008] | [-0,897; +0,239] | **-1,067** | -0,715 | -0,483 |

### 4.3 Decomposição da Variância do Erro de Previsão (FEVD, em %)
*Fonte: `resultados/camada2_svar_fevd.csv`. Horizonte de longo prazo ($h = 12$ trimestres; valores estabilizam a partir de $h = 4$–$8$).*

| Variável Explicada ($h = 12$) | Ordem | Choque PIB (%) | Choque FBKF (%) | Choque Ind. (%) | Choque Juro Real (%) | Choque Câmbio Real (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **PIB** | **Ordem A** (Ativ. primeiro) | 97,28 | 1,02 | 0,41 | **0,28** | **1,01** |
| **PIB** | **Ordem B** (Fin. primeiro) | 79,84 | 0,90 | 0,45 | **12,62** | **6,18** |
| **FBKF** | **Ordem A** (Ativ. primeiro) | 60,71 | 36,39 | 0,87 | **0,07** | **1,96** |
| **FBKF** | **Ordem B** (Fin. primeiro) | 50,72 | 35,69 | 0,82 | **7,03** | **5,74** |
| **Indústria de Transf.** | **Ordem A** (Ativ. primeiro) | 65,08 | 5,76 | 27,87 | **0,03** | **1,25** |
| **Indústria de Transf.** | **Ordem B** (Fin. primeiro) | 51,52 | 5,48 | 27,91 | **10,54** | **4,55** |
| **Juro Real** | **Ordem A** / **Ordem B** | 11,00 / 0,99 | 0,45 / 0,37 | 0,46 / 0,16 | 83,83 / 88,65 | 4,26 / 9,83 |

**Achado metodológico crucial sobre identificação:** A comparação Ordem A vs. Ordem B mostra de forma cristalina por que não se deve vender um único SVAR recursivo como "prova causal definitiva". Como existe correlação contemporânea forte entre `d_juro_real` e atividade dentro do mesmo trimestre, quando o juro é ordenado depois da atividade (Ordem A), o choque de juros explica `< 0,3%` do PIB/FBKF e tem bandas cruzando zero; quando ordenado antes (Ordem B), explica `12,6%` do PIB, `7,0%` da FBKF e `10,5%` da Indústria, com contração acumulada de `-1,73%` na FBKF e `-1,44%` na Indústria! Em estudos temáticos futuros, a superação desse limite exigirá **identificação por instrumentos externos (*Proxy-SVAR*)** usando surpresas de alta frequência das reuniões do Copom (DI futuro) e choques exógenos de commodities.

### 4.4 Projeções Locais de Jordà (Erros-Padrão Newey-West / HAC)
*Fonte: `resultados/camada2_local_projections.csv`. Respostas acumuladas em `%` a choque de `+1 p.p.` no juro real e `+10%` de depreciação no câmbio efetivo real.*

| Choque → Resposta | $h=1$ (`EP HAC`) | $h=2$ (`EP HAC`) | $h=3$ (`EP HAC`) | $h=4$ (`EP HAC`) | $h=8$ (`EP HAC`) | $h=12$ (`EP HAC`) | Avaliação Estatística (HAC) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **+1 p.p. Juro Real → FBKF (%)** | -0,18 (0,21) | -0,14 (0,35) | **-0,55** (0,53) | **-0,75** (0,67) | -0,20 (0,75) | -0,09 (0,67) | Negativo em $h=1..7$; fora do zero a **68%** em $h=3,4$ ($p=0{,}26$ em $h=4$). |
| **+1 p.p. Juro Real → Ind. Transf. (%)** | +0,02 (0,24) | **-0,27** (0,24) | **-0,65** (0,43) | -0,33 (0,40) | +0,37 (0,42) | -0,15 (0,37) | Negativo em $h=2..6$; fora do zero a **68%** em $h=2,3$ ($p=0{,}13$ em $h=3$). |
| **+10% Câmbio Real → FBKF (%)** | -1,02 (0,73) | **-1,87** (0,84) | **-2,23** (1,02) | **-2,69** (0,98) | **-2,90** (1,53) | **-4,75** (1,92) | **Negativo e significativo a 5%** em $h=2..5$ e $h=9..12$ ($p=0{,}006$ em $h=4$). |
| **+10% Câmbio Real → Ind. Transf. (%)** | -0,64 (0,57) | **-0,98** (0,59) | **-0,97** (0,56) | -0,42 (0,71) | -0,38 (1,28) | -0,64 (1,36) | Negativo a **10%** em $h=2,3$ ($p=0{,}09$); dissipa e perde significância em $h\ge 4$. |
| **+10% Câmbio Real → PIB (%)** | -0,29 (0,19) | **-0,51** (0,25) | **-0,66** (0,29) | **-0,76** (0,36) | -0,66 (0,64) | -0,91 (0,82) | **Negativo a 5%** em $h=2..4$ ($p=0{,}023$ em $h=3$); IC 90% cruza zero em $h\ge 5$. |

**Interpretação equilibrada (ortodoxia vs. heterodoxia):**
- **Sobre juros reais:** Tanto no SVAR (Ordem A com `p = 2` e Ordem B) quanto nas Projeções Locais, choques positivos de juro real associam-se a queda da **FBKF** (pico de `-0,75%` a `-0,80%` na LP entre 4 e 6 trimestres por +1 p.p.) e da **Indústria** (`-0,65%` em $h=3$), embora a incerteza amostral seja ampla sob Ordem A (IC 90% cruza zero).
- **Sobre câmbio real (tensão empírica importante!):** Em **todas** as especificações reduzidas (SVAR Ordem A, Ordem B, dummy pandemia, `VAR(2)` e Projeções Locais), depreciações reais históricas no Brasil de 1996–2025 precedem **contração estatisticamente significativa da FBKF** e desaceleração inicial do PIB/Indústria.
  - *Por que isso NÃO encerra o debate contra a tese desenvolvimentista/novo-desenvolvimentista?* Porque nos dados sem controle de termos de troca e risco externo, a depreciação real brasileira ocorre historicamente em episódios de crise aguda (1999, 2002, 2008, 2015, 2020), encarecendo bens de capital importados (mecanismo de *depreciação contracionista*, Diaz-Alejandro 1963 / Krugman & Taylor 1978) e coincidindo com aperto monetário e retração de crédito. Ainda assim, impõe uma **restrição empírica severa**: desvalorizações cambiais desordenadas em ambiente de incerteza fiscal ou inflacionária tendem a derrubar o investimento antes de gerar qualquer ganho exportador.

---

## Seção 5 — Resultados da Camada 3: Simulações Estruturais Comparadas (SFC vs. NK) e Sensibilidade

### 5.1 Trajetória de Referência (Baseline Brasil 2025)
Partindo dos dados observados de 2025 (`DBGG = 78,64%`, `FBKF/PIB = 16,68%`, `Ind./VA = 13,81%`, `r_0 = 9,66%`, `IPCA = 4,26%`) sob premissas neutras comuns ($s_0 = 0{,}0\%$ do PIB, $g_{\text{pot}} = 2{,}0\%$ a.a., $r$ convergindo gradualmente de `9,66%` para `5,50%` a.a.), **ambos os modelos produzem baselines quase idênticos**: em 5 anos ($T+20$), a DBGG sobe aritmeticamente de `78,64%` para **`101,61%` no Modelo A (SFC)** e **`101,96%` no Modelo B (NK)**. Esse fato contábil simples já ilustra o dilema estrutural brasileiro: com primário zerado e $r - g > 3{,}5$ p.p., a razão dívida/PIB cresce ~4,5 p.p. por ano independentemente da escola econômica.

### 5.2 Comparação Determinística dos 4 Cenários Padronizados (Desvios vs. Baseline)
*Fonte: `resultados/camada3_simulacoes_cenarios.csv` e `resultados_piloto.json`. Todos os desvios comparam o cenário contra o baseline do respectivo modelo.*

| Cenário Padronizado | Modelo | Δ PIB $T+8$ (%) | Δ PIB $T+20$ (%) | Δ FBKF $T+8$ (p.p.) | Δ FBKF $T+20$ (p.p.) | Δ Ind./VA $T+20$ (p.p.) | Δ IPCA Méd. $T_{1..20}$ (p.p.) | Δ Juro Real Méd. (p.p.) | DBGG $T+20$ Nível (%) | **Δ DBGG $T+20$ (p.p.)** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **C1: Inv. Público** (+1% PIB, 8 tri) | **A (SFC)** | **+3,60** | **+0,53** | +2,56 | +0,13 | +0,05 | +0,12 | +0,02 | 100,68 | **-0,92** |
| **C1: Inv. Público** (+1% PIB, 8 tri) | **B (NK)** | +0,94 | +0,12 | +0,81 | **-0,17** | -0,04 | +0,31 | **+0,76** | 107,40 | **+5,44** |
| **C2: Choque Monetário** (-2 p.p., 8 tri) | **A (SFC)** | **+2,26** | **+0,61** | +1,72 | +0,24 | +0,07 | +0,03 | -0,86 | 94,76 | **-6,84** |
| **C2: Choque Monetário** (-2 p.p., 8 tri) | **B (NK)** | +0,99 | +0,07 | +0,51 | +0,11 | +0,02 | +0,13 | -0,64 | 98,22 | **-3,74** |
| **C3a: Produtividade** (+1 p.p. a.a.) | **A (SFC)** | **+3,49** | **+7,51** | +1,08 | **+1,42** | **+0,60** | **-0,80** | -0,30 | 90,92 | **-10,69** |
| **C3a: Produtividade** (+1 p.p. a.a.) | **B (NK)** | **+2,71** | **+6,12** | +0,94 | **+1,29** | **+0,63** | **-1,02** | **-1,48** | 89,01 | **-12,95** |
| **C3b: Câmbio Real** (+10% sust.) | **A (SFC)** | **+1,41** | **+1,86** | +0,23 | +0,41 | **+0,77** | +0,11 | 0,00 | 97,40 | **-4,20** |
| **C3b: Câmbio Real** (+10% sust.) | **B (NK)** | +0,33 | +0,23 | -0,07 | -0,03 | +0,17 | +0,33 | **+0,59** | 104,05 | **+2,09** |

### 5.3 Análise de Sensibilidade Monte Carlo (2.000 Sorteios = 16.000 Trajetórias)
*Fonte: `resultados/camada3_sensibilidade_mc.csv`. Sorteios uniformes simultâneos de: multiplicador/crowding-in ($c_1 \in [0{,}52; 0{,}76]$, $\theta_{ci} \in [0; 0{,}65]$, $\alpha_g \in [0{,}30; 1{,}05]$), prêmio de risco fiscal ($\phi_{d,\text{SFC}} \in [0; 0{,}06]$, $\phi_{d,\text{NK}} \in [0{,}03; 0{,}24]$), elasticidade-juros do investimento ($\eta_r \in [0{,}08; 0{,}45]$) e repasse cambial ($\gamma_{\text{pt,SFC}} \in [0{,}04; 0{,}18]$, $\gamma_{\text{pt,NK}} \in [0{,}08; 0{,}26]$).*

| Cenário | Modelo | Δ PIB $T+20$ Mediana `[p10; p90]` | $P(\Delta\text{PIB} > 0)$ | Δ DBGG $T+20$ Mediana `[p10; p90]` | $P(\Delta\text{DBGG} < 0)$ | Δ FBKF $T+20$ Mediana | Δ Ind./VA $T+20$ Mediana |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **C1: Inv. Público** | **A (SFC)** | +0,52% `[+0,27; +0,80]` | 100,0% | **-0,93 p.p.** `[-2,39; +0,40]` | **78,4%** | +0,13 p.p. | +0,05 p.p. |
| **C1: Inv. Público** | **B (NK)** | +0,12% `[+0,07; +0,18]` | 99,9% | **+5,86 p.p.** `[+4,63; +7,13]` | **0,0%** | -0,19 p.p. | -0,05 p.p. |
| **C2: Choque Monet.** | **A (SFC)** | +0,73% `[+0,32; +1,48]` | 100,0% | **-7,49 p.p.** `[-10,26; -5,70]` | 100,0% | +0,31 p.p. | +0,08 p.p. |
| **C2: Choque Monet.** | **B (NK)** | +0,07% `[+0,02; +0,10]` | 98,1% | **-3,97 p.p.** `[-5,08; -3,00]` | 100,0% | +0,12 p.p. | +0,02 p.p. |
| **C3a: Produtividade** | **A (SFC)** | **+7,63%** `[+7,16; +8,41]` | **100,0%** | **-11,26 p.p.** `[-13,13; -10,08]` | **100,0%** | +1,52 p.p. | +0,61 p.p. |
| **C3a: Produtividade** | **B (NK)** | **+6,10%** `[+5,98; +6,20]` | **100,0%** | **-13,39 p.p.** `[-15,43; -11,51]` | **100,0%** | +1,32 p.p. | +0,65 p.p. |
| **C3b: Câmbio Real** | **A (SFC)** | **+1,86%** `[+1,65; +2,16]` | 100,0% | **-4,33 p.p.** `[-5,17; -3,71]` | **100,0%** | +0,44 p.p. | +0,77 p.p. |
| **C3b: Câmbio Real** | **B (NK)** | +0,23% `[+0,19; +0,27]` | 100,0% | **+2,18 p.p.** `[+1,71; +2,88]` | **0,0%** | -0,04 p.p. | +0,16 p.p. |

### 5.4 Tabela Síntese: Onde as Escolas Convergem e Onde Divergem por Construção Teórica

| Dimensão / Política | Grau de Consenso | Explicação Estrutural e Trade-offs |
| :--- | :--- | :--- |
| **Choque de Produtividade / Oferta (C3a)** | **CONVERGÊNCIA FORTE** | Único choque em que **100% dos sorteios em ambos os modelos** elevam fortemente o PIB (`+6,1%` a `+7,6%`), expandem FBKF (`+1,3` a `+1,5 p.p.`) e Indústria (`+0,6 p.p.`), derrubam a inflação (`-0,8` a `-1,0 p.p.`) e reduzem drasticamente a DBGG (`-10,7` a `-13,4 p.p.`). *Trade-off:* reformas de produtividade (infraestrutura, educação, tributária, ambiente de negócios) têm retorno lento e alto custo político de implementação. |
| **Investimento Público Financiado por Dívida (C1)** | **DIVERGÊNCIA RADICAL** | A divergência depende diretamente de dois parâmetros empíricos disputados: (i) multiplicador/*crowding-in* vs. *crowding-out* e (ii) sensibilidade do prêmio de risco fiscal $\phi_d$. Mesmo no Modelo SFC, em **21,6% dos sorteios** (quando $c_1$ e $\theta_{ci}$ são baixos) a DBGG sobe no fim do horizonte; já no NK, a alta de $r^*$ e da Regra de Taylor faz a DBGG saltar `+4,6` a `+7,1 p.p.` em 100% dos casos. *Condição crítica:* retorno econômico-social dos projetos e credibilidade do arcabouço fiscal. |
| **Corte Exógeno de Juros Reais (C2)** | **CONVERGÊNCIA PARCIAL (Dívida) / DIVERGÊNCIA (PIB)** | Ambos os modelos confirmam que juros menores aliviam fortemente a DBGG (`-4,0` a `-7,5 p.p.`) pela aritmética $r - g$. Porém, no NK um corte **artificial na regra** (sem queda de $r^*$) gera inflação e é neutralizado no médio prazo (`+0,07%` PIB em $T+20$), enquanto no SFC gera ganho real persistente (`+0,73%`) via acumulação de capital. |
| **Depreciação Cambial Real Sustentada (C3b)** | **DIVERGÊNCIA RADICAL** | No SFC (baixo repasse inflacionário + ganho Kaldor-Verdoorn), favorece PIB (`+1,86%`), indústria (`+0,77 p.p.`) e DBGG (`-4,33 p.p.`). No NK (repasse inflacionário alto + Regra de Taylor ativa), a resposta monetária anula o ganho de PIB (`+0,23%`), comprime a FBKF e eleva a DBGG (`+2,18 p.p.`). *Lembrete da Camada 2:* nos dados históricos sem controle externo, depreciações abruptas deprimiram a FBKF. |

---

## Seção 6 — Benchmark Computacional e Parecer Técnico sobre Necessidade de GPUs

### 6.1 Hardware e Ambiente Local Auditados
A inspeção direta do sistema (via registro Windows, `ctypes.windll.kernel32`, `nvidia-smi` e Python) identificou:

| Componente | Especificação Detectada no Ambiente Local |
| :--- | :--- |
| **Processador (CPU)** | **Intel(R) Core(TM) 7 150U** — 12 threads lógicas (`~2,61 GHz` base, arquitetura x86_64) |
| **Memória RAM** | **31,69 GB** físicos totais (~13,8–14,8 GB livres durante a execução) |
| **GPU Física Detectada** | **NVIDIA GeForce MX570 A** — **2.048 MiB (2 GB) VRAM**, TDP 25W, WDDM, Driver 621.47 / CUDA UMD 13.5 |
| **Python & Bibliotecas** | **Python 3.14.7** (64-bit) · `numpy`, `scipy`, `pandas`, `matplotlib`, `plotly` instalados (`statsmodels`, `sklearn`, `numba` ausentes) |
| **Status CUDA nos Frameworks** | `torch 2.14.0+cpu` (**`cuda_available = False`**) · `jax 0.11.1` (**backend `cpu:0`**). Ambos instalados em builds **CPU-only**. |

### 6.2 Tempos Reais Medidos na CPU (`time.perf_counter()`)
*Fonte: `resultados/benchmark_computacional.csv`.*

| Rotina / Etapa Executada | Escala da Tarefa | Tempo Medido na CPU |
| :--- | :--- | :---: |
| Carga e preparação dos 3 painéis CSV | 120 trimestres + 456 meses + 38 anos | **193,3 ms** |
| **Camada 1:** Ciclos + Correlações + 18 testes ADF | 6 séries × 3 especificações (AIC automático) | **577,0 ms** |
| **Camada 2a:** SVAR seleção lags ($p=1..4$) + FEVD + robustez Covid/$p=2$ | VAR(1..4) de 5 variáveis, 119 trimestres | **368,8 ms** |
| **Camada 2b:** Bootstrap Residual SVAR — **Ordem A** | **1.000 replicações** completas (simulação + MQO + Cholesky) | **6.425,8 ms** *(6,43 s)* |
| **Camada 2b:** Bootstrap Residual SVAR — **Ordem B** | **1.000 replicações** completas | **6.232,9 ms** *(6,23 s)* |
| **Camada 2c:** Projeções Locais de Jordà (HAC Newey-West) | 2 choques × 3 variáveis × 13 horizontes = 78 regressões HAC | **489,6 ms** |
| **Camada 3a:** Simulações Estruturais Comparadas (SFC vs. NK) | 2 modelos × 5 cenários × 20 trimestres | **55,4 ms** |
| **Camada 3b:** Sensibilidade Monte Carlo (vetorizado NumPy) | **2.000 sorteios × 4 cenários × 2 modelos = 16.000 trajetórias** | **278,0 ms** |
| Geração do Painel Visual HTML + 19 gráficos SVG puros | Autocontido (0 dependências externas) | **101,4 ms** |
| **TOTAL DO PIPELINE ECONÔMICO COMPLETO** | **Camadas 1 + 2 + 3 + HTML/SVG** | **14,72 segundos** |
| *Stress Test 1:* Monte Carlo massivo vetorizado (NumPy FP64) | **100.000 trajetórias × 20 trimestres** (SFC + NK) | **2.851,4 ms** *(2,85 s)* |
| *Stress Test 2:* Álgebra linear densa (NumPy BLAS FP64) | Multiplicação de matrizes `2000 × 2000` em precisão dupla | **545,1 ms** |
| *Nota técnica (diagnóstico fora do pipeline):* `import torch` + `import jax` | Carga inicial de DLLs apenas para checagem de ambiente | 37.961,6 ms *(38,0 s)* |

### 6.3 Parecer Técnico Objetivo: Quando CPU Basta vs. Quando GPU é Realmente Necessária

1. **Veredito para todo o escopo atual do projeto Brasil Economia (e 95% da macroeconometria aplicada):**
   **NÃO há necessidade de GPU.** A CPU local (**Intel Core 7 150U com 12 threads e 32 GB de RAM**) executou **todo o Estudo Piloto 01 em 14,7 segundos** — incluindo 2.000 replicações bootstrap de SVAR, 78 projeções locais HAC e 16.000 trajetórias Monte Carlo — e conseguiu simular **100.000 trajetórias estruturais em FP64 em apenas 2,85 segundos**.
2. **Por que a GPU física presente nesta máquina (`NVIDIA GeForce MX570 A`) NÃO deve ser usada para econometria/DSGE:**
   - **VRAM muito restrita (2 GB):** insuficiente para redes neurais médias ou grandes grades estocásticas;
   - **Precisão dupla (FP64) fraca:** econometria, inversão de matrizes (MQO/Cholesky/eigenvalues) e solução de modelos macro exigem `float64`; GPUs móveis de entrada têm razão FP64:FP32 típica de 1:64, tornando a CPU mais rápida em FP64;
   - **Overhead de transferência CPU ↔ GPU (PCIe):** para matrizes pequenas ($K = 5$ a $50$, $T = 120$ a $500$), o tempo de copiar dados para a GPU excede em ordens de grandeza o tempo de calcular direto na cache L2/L3 da CPU;
   - Além disso, `torch` e `jax` locais estão instalados em versões **CPU-only** (como constatado no diagnóstico), e apenas importar `torch`/`jax` custou 38 segundos — mais que o dobro de todo o pipeline em NumPy/SciPy!

3. **Mapa Decisório — Onde CPU basta vs. Onde GPUs dedicadas (16–80 GB VRAM, nuvem/workstation) fazem diferença real:**

| Classe de Modelo Econômico | Complexidade Típica | Hardware Ideal | Tempo Esperado | GPU Necessária? |
| :--- | :--- | :--- | :--- | :---: |
| **Econometria de séries temporais** (ADF/KPSS, ARIMA, VAR/SVAR, Proxy-SVAR, Local Projections, VECM, bootstrap até 10.000x) | $K \le 20$, $T \le 1.000$ | **CPU local** (Core 7 150U + NumPy/SciPy) | Milissegundos a ~15 segundos | **NÃO** |
| **Simulações macroestruturais** (SFC, NK de pequeno/médio porte, DSGE linearizado tipo SAMBA/BCB, Monte Carlo até $10^5$ sorteios) | 10–100 equações, 20–100 trimestres | **CPU local** (NumPy vetorizado / SciPy) | Milissegundos a poucos segundos | **NÃO** |
| **Microeconometria em painéis médios** (PNAD Contínua trimestral, CAGED, regressões de efeito fixo / DiD) | $10^5$–$10^6$ linhas | **CPU local + 32 GB RAM** (Pandas/Polars/DuckDB) | Segundos a poucos minutos | **NÃO** |
| **Estimação Bayesiana pesada** (BVAR de grande porte com 30+ variáveis, DSGE não-linear com filtro de partículas / SMC / HMC-NUTS, Markov-Switching SVAR) | Milhões de avaliações de verossimilhança | **CPU multicore forte** ou **GPU 16–24 GB** (JAX/NumPyro em XLA) | Minutos (GPU) vs. horas (CPU) | **OPCIONAL / ÚTIL** *(só em nuvem/workstation)* |
| **Modelos HANK de alta dimensão** (agentes heterogêneos com distribuição de riqueza, crédito e choques agregados resolvidos por projeção global / Deep Learning) | Grades $> 10^6$ pontos ou redes neurais (PDEs) | **GPU dedicada (24–80 GB VRAM: RTX 4090 / L40S / A100)** em JAX ou PyTorch CUDA | Minutos (GPU) vs. dias (CPU) | **SIM** |
| **ABM massivo (Agent-Based Models)** (ex.: simular $10^6$ famílias + $10^5$ firmas + rede interbancária brasileira passo a passo com calibração evolutiva) | $10^5$–$10^7$ agentes × milhares de episódios | **GPU dedicada (16–48 GB VRAM)** em CUDA/JAX/Taichi | Segundos/minutos (GPU) vs. horas/dias (CPU) | **SIM** |
| **Deep RL macroeconômico / NLP em larga escala** (política monetária/fiscal ótima por Reinforcement Learning; fine-tuning/embeddings em milhares de atas do Copom e relatórios do Tesouro) | Redes neurais profundas (FP16/BF16) | **GPU dedicada (24–80 GB VRAM)** | Minutos (GPU) vs. inviável em CPU | **SIM** |

**Recomendação prática para o projeto Brasil Economia:**
- **Curto e médio prazo (Estudos 01 a 05 sobre crescimento, desindustrialização, juros/dívida, investimento e comparações internacionais):** manter 100% em **CPU local com NumPy/SciPy/Pandas** (e, se o usuário desejar, instalar futuramente `statsmodels` para validação cruzada adicional, embora nossa implementação direta já seja auditável linha por linha).
- **Longo prazo (se o projeto evoluir para um modelo HANK brasileiro calibrado à PNAD Contínua ou um ABM setorial/bancário com centenas de milhares de agentes):** usar **GPU em nuvem sob demanda** (ex.: L4/A10G/A100 com JAX-CUDA ou PyTorch-CUDA), em vez de tentar forçar a MX570 A de 2 GB local.
