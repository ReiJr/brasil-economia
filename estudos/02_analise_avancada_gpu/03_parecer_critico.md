# Parecer Crítico de Auditoria Anti-Viés — Estudo 02 (Econometria Expandida + Modelagem em GPU NVIDIA L4)

**Responsável pela Auditoria:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Objeto Auditado:** Ciclo completo dos Agentes 1 e 2 — Painéis Fase 1 e Fase 2 (`dados/relatorio_verificacao_dados.md`, `dados/relatorio_verificacao_dados_fase2.md`), Estudo Piloto 01 (`estudos/01_piloto_painel_base/02_analise_modelos.md`), Estudo 02 (`estudos/02_analise_avancada_gpu/02_analise_avancada.md`), scripts PyTorch (`testar_nucleo_gpu_local.py`, `gerar_colab_notebook_e_bundle.py`) e execução real em **GPU NVIDIA L4 (22,03 GB VRAM)** em `estudos/02_analise_avancada_gpu/resultados_colab/resultados_colab_gpu/`.  
**Data do Parecer:** 14/12/2026  

---

## 1. Veredito Formal de Auditoria e Checklist do Protocolo

> ### VEREDITO FORMAL: **APROVADO COM RESSALVAS**
>
> O conjunto empírico e computacional produzido pelos Agentes 1 e 2 cumpre em alto nível os seis critérios do `PROTOCOLO_METODOLOGICO.md` e está **autorizado para edição e publicação em `saidas/`**, desde que os textos públicos incorporem obrigatoriamente as **6 ressalvas técnicas** identificadas nesta auditoria (em especial: a diferença metodológica de baseline entre o pré-teste local da CPU e a grade oficial de 36 simulações da GPU L4; os limites de identificação recursiva de `GND 4` e juros; as simplificações estruturais do ABM/HANK; e a interpretação honesta dos benchmarks de GPU).

### 1.1 Checklist Oficial de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério do Protocolo | Status | Evidências Verificadas na Auditoria e Ressalvas Pontuais |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** *(c/ ressalva menor)* | Fase 1: 21/22 séries completas (`BCB 1178` parcial por HTTP 502/503, integralmente suprida por `BCB 4390` sem lacunas) + 4 checagens cruzadas (`IPCA BCB 433 vs. IBGE 1737` diff = `0,0000 p.p.`; `FBKF/PIB` diff = `0,0038 p.p.`). Fase 2: **40/40 séries (`100% ok`)** em 6 fontes primárias (BCB, IBGE, Tesouro RTN, Ipeadata, World Bank WDI e FRED/PWT 11.0) com 6 checagens cruzadas exatas. *Ressalva menor:* `EMBI+` encerra em `2024-07` (descontinuação JP Morgan), `PWT 11.0` encerra em `2023`, e `bibliografia/fichamentos/` ainda não possui fichamentos individuais preenchidos (apenas `mapa_bibliografico_base.md`). |
| **2** | **Simetria respeitada (Ortodoxia vs. Heterodoxia)** | **APROVADO** *(c/ ressalva)* | O trabalho confronta explicitamente as duas escolas em todos os blocos: mostra onde controles de risco-país (`EMBI+`) resgatam o efeito positivo do câmbio competitivo sobre a indústria (`+2,80%` a `+3,53%`), mas preserva o alerta ortodoxo de que desvalorizações com risco alto contraem a FBKF; contrasta o papel do `GND 4` e do spread bancário com o colapso de PTF (`-0,83% a.a.`) e baixa poupança (`16,22%`); e testa modelos rivais (SFC vs. NK no Piloto 01) e grade de sensibilidade ($\phi_d \times \lambda_{\text{infra}}$) no ABM/HANK. *Ressalva:* No ABM/HANK, o fechamento macro adota Regra de Taylor + prêmio de risco fiscal $\phi_d$ sem módulo simétrico de reforma tributária progressiva ou política industrial coordenada (tratado na Seção 4). |
| **3** | **Premissas explícitas** | **APROVADO** *(c/ ressalva)* | Equações de ADF, SVAR, Projeções Locais, SFC, NK, BVAR Minnesota (`p=2, lam1=0,20, lam2=1,0`) e ABM/HANK (calibração `2025Q4`, parâmetros dos 4 pacotes) estão declaradas em código e texto. *Ressalva técnica descoberta na auditoria do código:* em `testar_nucleo_gpu_local.py` (linha 253), `share_conta_prop_ft` é calculado como resíduo (`1 - formal - sem_carteira`, resultando em `33,71%` dos ocupados em `t=0`, agrupando conta própria + empregadores + auxiliares), e a inflação possui piso rígido (`pi >= 1,80%`) que trunca Baseline, Pacote 1 e Pacote 3. |
| **4** | **Reprodutibilidade** | **APROVADO** *(c/ ressalva importante)* | Scripts offline versionados (`SEED = 202501` no Piloto 01; `SEED = 202502` no Estudo 02), `colab_gpu_macro_brasil.ipynb` + `colab_bundle.zip` executados com sucesso real em **GPU NVIDIA L4 (22,03 GB VRAM)** com 0 NaNs e 99,92%–99,99% de draws BVAR estáveis. *Ressalva importante:* identificou-se divergência metodológica no cálculo de $\Delta\text{DBGG}$ entre o mini-teste da CPU em `02_analise_avancada.md` (que comparou o Pacote 2 com $\phi_d=0{,}02$ e $\phi_d=0{,}20$ contra um baseline fixo em $\phi_d=0{,}10$, gerando `-1,41` e `+15,13 p.p.`) e a grade oficial da GPU L4 (que recalcula corretamente o baseline em cada par $(\phi_d, \lambda_{\text{infra}})$, gerando `+4,18` a `+7,03 p.p.`). Esta auditoria corrige e documenta o ponto na Seção 2.4. |
| **5** | **Limitações declaradas** | **APROVADO** | Exclui 2026 incompleto das estimações macro (e verifica sensibilidade fechada `<= 2025Q4` no Bloco 4); reconhece explicitamente viés pró-cíclico na LP de `GND 4`, ausência de identificação narrativa/alta frequência e amostras curtas em `GND 4` (`n=59–66`) e spread (`n=49–57`). |
| **6** | **Trade-offs mapeados** | **APROVADO** | Austeridade pura reduz DBGG mas deprime renda dos 40% mais pobres e formalidade; impulso desenvolvimentista reindustrializa mas pressiona juro real, inflação e DBGG; produtividade/crédito e pacto híbrido dominam em sustentabilidade, mas enfrentam custos políticos, governança de obras e maturação lenta. |

### 1.2 Consistência CPU Local vs. GPU NVIDIA L4 e Análise Honesta dos Benchmarks

A auditoria confrontou os outputs locais (`validacao_local_gpu.json`, CPU, `400` draws BVAR / `10.000` famílias / `1.000` firmas) com os resultados reais da **GPU NVIDIA L4 (22,03 GB VRAM, PyTorch `2.14.1+cu130`)** em `resultados_colab_gpu.json` (`10.000` draws BVAR / `200.000` famílias / `10.000` firmas):

1. **Estabilidade estatística da transição CPU → GPU L4:**
   - **BVAR:** Com 25× mais draws posteriores (`10.000` vs. `400`), todas as medianas e sinais permaneceram altamente coerentes: no `regime1_2003_2014`, Câmbio → FBKF ($h=8$) passou de `-0,4886%` (CPU) para **`-0,4781%`** (L4); no `regime2_2015_2025`, inverteu igualmente para **`+0,4144%`** (L4) vs. `+0,3911%` (CPU); no `estendido_10v` (`2009–2025`), `GND 4` → FBKF ($h=8$) ficou em **`+1,3598%`** (L4) vs. `+1,4283%` (CPU) e `Crédito Total` → FBKF ($h=8$) em **`+0,6359%`** (L4) vs. `+0,6413%` (CPU).
   - **ABM/HANK:** Com 20× mais famílias e 10× mais firmas (`200k / 10k`), o ordenamento dos 4 pacotes manteve-se idêntico e o ruído amostral de Monte Carlo caiu drasticamente — especialmente na **insolvência industrial**, pois na CPU (`1.000` firmas totais $\approx 138$ firmas industriais) cada falência saltava `~0,72 p.p.`, enquanto na L4 (`10.000` firmas $\approx 1.380$ industriais) as taxas estabilizam suavemente (`1,687%` Baseline; `1,546%` Pacote 1; `0,843%` Pacote 2; `0,141%` Pacotes 3 e 4).

2. **Por que o BVAR teve speedup `0,10x` na L4 enquanto o ABM 200k teve `14,46x`?**
   Os números reais do benchmark (`resultados_colab_gpu.json`) comprovam experimentalmente a tese computacional formulada pelo Agente 2 no Piloto 01:
   - **Módulo 1 (BVAR 9v, `10.000` draws, `float64`):** `18.111,26 ms` (`18,11 s`) na NVIDIA L4 contra `177,96 ms` para `1.000` draws na CPU ($\approx 1.779,6\text{ ms}$ projetados para `10.000` draws) $\implies$ **speedup de `0,10x` (a GPU foi ~10 vezes mais lenta que a CPU)**. Três causas técnicas objetivas no código explicam o resultado:
     1. **Razão FP64 de 1:64 da GPU NVIDIA L4 (Ada Lovelace):** projetada para inferência/IA em FP32/FP16/BF16, a L4 entrega apenas ~1/64 de seu pico de computação em `float64` (ao contrário de GPUs de data center HPC como A100/H100, com razão 1:2);
     2. **Autovalores em lote de matrizes pequenas (`torch.linalg.eigvals` em tensores `[10000, 18, 18]` e `[10000, 20, 20]`):** rotinas densas de autovalores não-simétricos de pequeno porte em `float64` sofrem severo overhead de despacho CUDA/cuSOLVER e sincronização;
     3. **Pequena dimensão do VAR ($K = 9\text{–}10$):** matrizes `9×9` cabem inteiras na cache L1/L2 de uma CPU moderna, tornando o paralelismo de GPU contraproducente.
   - **Módulo 2 (ABM/HANK, `200.000` famílias × `10.000` firmas × 5 cenários × 20 tri, `float32`):** **`0,465 s`** na GPU L4 (**speedup de `14,46x`** sobre a CPU), e apenas **`3,15 s`** para toda a **grade de 36 simulações de políticas + 9 baselines** (= 45 execuções completas com `120.000` famílias cada!). Aqui, operações vetoriais massivas elemento-a-elemento, amostragem estocástica e ordenação exata (`torch.sort` para o Gini em 200 mil agentes) em `float32` exploram plenamente a largura de banda e os núcleos paralelos da L4.
   - **Lição de engenharia transparente:** GPU **não** acelera BVAR pequeno em `float64` numa L4 — CPU é a escolha certa para BVAR até $K \le 15$; já para modelos heterogêneos massivos (ABM/HANK com $10^5\text{–}10^6$ agentes e grades de sensibilidade em `float32`), a GPU reduz minutos de espera para poucos segundos.

---

## 2. Consolidação Auditada dos Resultados Reais da GPU NVIDIA L4

### 2.1 Metadados e Benchmarks Reais Verificados (`resultados_colab_gpu.json`)

| Parâmetro / Métrica de Execução | Valor Verificado (GPU Colab Pro) |
| :--- | :---: |
| Dispositivo / GPU / VRAM | `cuda` · **NVIDIA L4** · **22,03 GB VRAM** (`tier: L4_T4_GPU`) |
| Versão PyTorch | `2.14.1+cu130` |
| BVAR — Draws posteriores por modelo | **10.000** (`float64`, $p=2$, $\lambda_1=0{,}20$, $\lambda_2=1{,}0$) |
| BVAR 9v Completo (`2003–2025`): tempo GPU / CPU 1k / speedup | **`18.111,26 ms`** / `177,96 ms` / **`0,10x`** |
| BVAR tempos GPU (R1 / R2 / 10v) | `17.093,35 ms` / `16.913,41 ms` / `19.785,79 ms` |
| ABM/HANK — Escala principal (5 cenários) | **200.000 famílias × 10.000 firmas** × 20 trimestres (`float32`) |
| ABM/HANK — Tempo GPU (5 cenários) / speedup estimado | **`0,465 s`** / **`14,46x`** |
| Grade de Sensibilidade (`36` políticas + `9` baselines = 45 rodadas) | **`120.000` famílias** · **`3,15 s`** totais na GPU L4 |

### 2.2 Módulo GPU 1 — BVAR Bayesiano Minnesota (`10.000` Draws na L4)

*Fonte: `resultados_colab_gpu.json` (`modulo1_bvar`). Valores são IRFs acumuladas (%) a um choque estrutural de +1 DP (identificação recursiva Cholesky).*

#### A. Comparação de Regimes no BVAR de 9 Variáveis (`2003–2025` vs. `2003–2014` vs. `2015–2025`)

| Modelo BVAR 9v (`T_eff` · Estáveis) | Choque (+1 DP mediana) → Resposta | $h=4$ Mediana `[IC 68%]` | $h=8$ Mediana `[IC 68%]` | $h=8$ `[IC 90%]` | $h=12$ Mediana |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Completo `2003–2025`** (`90` · `99,99%`) | **Câmbio Real** (`+3,80%`) → **FBKF (%)** | **-0,5743** `[-1,0861; -0,0979]` | **-0,6117** `[-1,1075; -0,1625]` | `[-1,4839; +0,1390]` | -0,6065 |
| **Completo `2003–2025`** (`90` · `99,99%`) | **Câmbio Real** (`+3,80%`) → **Indústria (%)** | **-0,3668** `[-0,7371; -0,0139]` | **-0,3697** `[-0,7237; -0,0351]` | `[-0,9854; +0,1978]` | -0,3652 |
| **Completo `2003–2025`** (`90` · `99,99%`) | **Juro Real** (`+0,59 p.p.`) → **FBKF (%)** | -0,3301 `[-0,7630; +0,0883]` | -0,2738 `[-0,6894; +0,1323]` | `[-0,9841; +0,4235]` | -0,2910 |
| **Completo `2003–2025`** (`90` · `99,99%`) | **Primário (+superáv.)** (`+0,69 p.p.`) → **PIB (%)** | **-0,3669** `[-0,5598; -0,1844]` | **-0,3163** `[-0,4866; -0,1405]` | `[-0,6146; -0,0159]` | -0,3213 |
| **Completo `2003–2025`** (`90` · `99,99%`) | **Primário (+superáv.)** (`+0,69 p.p.`) → **FBKF (%)** | **-1,2065** `[-1,7330; -0,7253]` | **-1,1157** `[-1,5761; -0,6794]` | `[-1,9297; -0,3743]` | -1,1365 |
| **Completo `2003–2025`** (`90` · `99,99%`) | **IC-Br US$** (`+6,26%`) → **PIB (%)** | **+0,8302** `[+0,5832; +1,1272]` | **+0,8626** `[+0,6199; +1,1633]` | `[+0,4718; +1,4182]` | +0,8685 |
| **Regime 1 `2003–2014`** (`46` · `99,98%`) | **Câmbio Real** (`+3,06%`) → **FBKF (%)** | **-0,4883** `[-0,8978; -0,1295]` | **-0,4781** `[-0,8613; -0,1520]` | `[-1,1796; +0,0739]` | -0,4826 |
| **Regime 1 `2003–2014`** (`46` · `99,98%`) | **Câmbio Real** (`+3,06%`) → **Indústria (%)** | -0,2817 `[-0,6330; +0,0305]` | -0,2768 `[-0,6180; +0,0200]` | `[-0,8953; +0,2315]` | -0,2783 |
| **Regime 1 `2003–2014`** (`46` · `99,98%`) | **Juro Real** (`+0,52 p.p.`) → **FBKF (%)** | -0,0992 `[-0,4728; +0,2552]` | -0,1194 `[-0,4510; +0,1889]` | `[-0,7085; +0,4218]` | -0,1172 |
| **Regime 1 `2003–2014`** (`46` · `99,98%`) | **Primário (+superáv.)** (`+0,26 p.p.`) → **PIB (%)** | -0,1030 `[-0,2416; +0,0350]` | -0,0848 `[-0,2044; +0,0459]` | `[-0,2937; +0,1545]` | -0,0872 |
| **Regime 2 `2015–2025`** (`42` · `99,92%`) | **Câmbio Real** (`+3,61%`) → **FBKF (%)** | **+0,4484** `[-0,1126; +1,0605]` | **+0,4144** `[-0,1416; +1,0300]` | `[-0,5391; +1,5435]` | +0,4210 |
| **Regime 2 `2015–2025`** (`42` · `99,92%`) | **Câmbio Real** (`+3,61%`) → **Indústria (%)** | **+0,2399** `[-0,1558; +0,6440]` | **+0,1961** `[-0,2041; +0,5824]` | `[-0,5116; +0,8862]` | +0,1989 |
| **Regime 2 `2015–2025`** (`42` · `99,92%`) | **Juro Real** (`+0,66 p.p.`) → **FBKF (%)** | **-0,4164** `[-0,9497; +0,0713]` | **-0,4174** `[-0,9619; +0,0904]` | `[-1,4321; +0,4499]` | -0,4221 |
| **Regime 2 `2015–2025`** (`42` · `99,92%`) | **Primário (+superáv.)** (`+0,84 p.p.`) → **PIB (%)** | **-0,3086** `[-0,5398; -0,1016]` | **-0,2974** `[-0,5105; -0,0896]` | `[-0,6730; +0,0692]` | -0,2976 |
| **Regime 2 `2015–2025`** (`42` · `99,92%`) | **Primário (+superáv.)** (`+0,84 p.p.`) → **FBKF (%)** | **-1,0141** `[-1,6057; -0,4938]` | **-0,9700** `[-1,5071; -0,4831]` | `[-1,9675; -0,1281]` | -0,9745 |

#### B. Extensão BVAR de 10 Variáveis com `GND 4` e `Crédito Total` (`2009–2025`, `T_eff = 66`, `99,96%` estáveis)

| Choque (+1 DP mediana) → Resposta | $h=4$ Mediana `[IC 68%]` | $h=8$ Mediana `[IC 68%]` | $h=8$ `[IC 90%]` | $h=12$ Mediana |
| :--- | :---: | :---: | :---: | :---: |
| **Inv. Público `GND 4`** (`+0,0382 p.p. PIB`) → **FBKF (%)** | **+1,3173** `[+0,6935; +2,0126]` | **+1,3598** `[+0,7012; +2,1667]` | **`[+0,2665; +2,8358]`** | +1,3614 |
| **Inv. Público `GND 4`** (`+0,0382 p.p. PIB`) → **PIB (%)** | **+0,4714** `[+0,2346; +0,7344]` | **+0,4869** `[+0,2358; +0,7876]` | **`[+0,0748; +1,0447]`** | +0,4901 |
| **Inv. Público `GND 4`** (`+0,0382 p.p. PIB`) → **Indústria (%)** | **+0,8928** `[+0,4778; +1,3823]` | **+0,8999** `[+0,4691; +1,4206]` | **`[+0,1911; +1,8958]`** | +0,9046 |
| **Crédito Total** (`+0,5612 p.p. PIB`) → **FBKF (%)** | **+0,6591** `[+0,1419; +1,2190]` | **+0,6359** `[+0,0771; +1,2104]` | `[-0,3182; +1,6736]` | +0,6323 |
| **Crédito Total** (`+0,5612 p.p. PIB`) → **PIB (%)** | **+0,2041** `[+0,0095; +0,4138]` | +0,2044 `[-0,0030; +0,4204]` | `[-0,1523; +0,5938]` | +0,2051 |
| **Crédito Total** (`+0,5612 p.p. PIB`) → **Indústria (%)** | **+0,3952** `[+0,0484; +0,7679]` | **+0,3899** `[+0,0313; +0,7620]` | `[-0,2300; +1,0385]` | +0,3897 |
| **Juro Real** (`+0,5782 p.p.`) → **FBKF (%)** | -0,4904 `[-1,0244; +0,0273]` | -0,5362 `[-1,1449; +0,0341]` | `[-1,6320; +0,4380]` | -0,5438 |
| **IC-Br US$** (`+5,6456%`) → **PIB (%)** | **+0,7688** `[+0,4548; +1,1351]` | **+0,7985** `[+0,4758; +1,1914]` | **`[+0,2730; +1,5503]`** | +0,8051 |

> **Observação crítica sobre as bandas de credibilidade:** Note-se o rigor da inspeção visual de `fig1_bvar_regimes_irf.png` e `fig2_bvar10_gnd4_credito.png`: na comparação de regimes (`fig1`), embora as medianas de Câmbio → FBKF e Indústria invertam de sinal em `2015–2025`, as bandas de 68% em `Regime 2` ainda cruzam o zero (`[-0,14; +1,03]` na FBKF), indicando **evidência sugestiva, não prova definitiva** de quebra estrutural. Em contrapartida, no BVAR 10v (`fig2`), as respostas de PIB, FBKF e Indústria a `GND 4` e de PIB a `IC-Br US$` ficam estritamente acima de zero inclusive na banda de **90%** — sujeitas, porém, à ressalva de endogeneidade pró-cíclica (Seção 3).

### 2.3 Módulo GPU 2 — ABM/HANK (`200.000` Famílias × `10.000` Firmas na L4, $\phi_d=0{,}10$, $\lambda_{\text{infra}}=0{,}10$)

*Fonte: `abm_hank_resumo_pacotes.csv` e `resultados_colab_gpu.json`. Ponto inicial comum em `t = 0` (`2025Q4`): `Y_idx = 100,0`, `FBKF/PIB = 16,679%`, `Ind./VA = 13,809%`, `IPCA = 4,264%`, `Juro Real = 9,657%`, `Spread = 21,0 p.p.`, `DBGG = 78,64%`, `Gini = 0,4998`, `Renda 40% = 100,0`, `Formal = 49,11%`, `Desocupação = 5,08%`.*

| Cenário em $T+20$ (Ano 5) | $\Delta$ PIB vs. Base (%) | FBKF (% PIB) | Ind. (% VA) | IPCA (%) | Juro Real (%) | DBGG (% PIB) | $\Delta$ DBGG (p.p.) | Gini | Renda 40% Pobres | Formal (%) | Conta Próp.* (%) | Desocup. (%) | Falência Ind. (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline (Inércia 2025)** | `0,00%` | 17,161 | 12,924 | 1,842 | 4,694 | 108,539 | `0,00` | 0,5075 | 101,95 | 42,54 | 41,79 | 8,63 | `1,687%` |
| **Pacote 1 — Austeridade Pura** | `-0,84%` | 17,161 | 12,980 | 1,800 | 3,835 | 102,176 | **`-6,36`** | 0,5112 | `97,34` | `40,43` | 43,35 | `9,92` | `1,546%` |
| **Pacote 2 — Desenvolvimentista** | `+4,08%` | 18,622 | **`15,576`** | `3,311` | **`8,121`** | `113,981` | **`+5,44`** | `0,5018` | `114,81` | 49,98 | 36,35 | **`5,42`** | `0,843%` |
| **Pacote 3 — Produtividade & Crédito** | **`+6,84%`** | 18,278 | 14,530 | `1,800` | 4,115 | **`92,009`** | **`-16,53`** | **`0,5018`** | `114,23` | **`51,31`** | 35,64 | `5,84` | **`0,141%`** |
| **Pacote 4 — Pacto Híbrido de Saída** | **`+6,82%`** | **`18,994`** | `14,841` | `2,188` | 4,967 | `94,404` | **`-14,14`** | `0,5023` | **`115,72`** | `50,39` | 36,15 | `5,64` | **`0,141%`** |

*\*Ressalva de definição já auditada: no código do ABM, o estado `ContaProp` em `t=0` (`33,71%`) agrega conta própria + empregadores + auxiliares familiares.*

### 2.4 Grade Completa de 36 Sensibilidades Estruturais na GPU L4 (`120.000` Famílias, `abm_hank_grade_sensibilidade.csv`)

*Cada célula compara o pacote contra o **seu próprio Baseline** simulado no mesmo par $(\phi_d, \lambda_{\text{infra}})$. Execução total na L4: `3,15 s`.*

| $\phi_d$ (Risco Fiscal) | $\lambda_{\text{infra}}$ (Retorno Obra) | **P1 Austeridade** ($\Delta$PIB / $\Delta$DBGG / $r_{20}$ / Fal.Ind) | **P2 Desenvolvimentista** ($\Delta$PIB / $\Delta$DBGG / $r_{20}$ / Fal.Ind) | **P3 Produt. & Crédito** ($\Delta$PIB / $\Delta$DBGG / $r_{20}$ / Fal.Ind) | **P4 Pacto Híbrido** ($\Delta$PIB / $\Delta$DBGG / $r_{20}$ / Fal.Ind) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **0,02** | **0,04** | `-1,09%` / `-5,27` / `2,25%` / `0,81%` | `+3,41%` / **`+5,49`** / `5,53%` / `0,35%` | `+6,67%` / `-13,71` / `3,21%` / `0,00%` | `+6,18%` / `-11,27` / `3,66%` / `0,00%` |
| **0,02** | **0,10** | `-1,11%` / `-5,22` / `2,25%` / `0,58%` | `+4,08%` / **`+4,92`** / `5,88%` / `0,35%` | `+6,67%` / `-13,71` / `3,21%` / `0,00%` | `+6,68%` / `-11,67` / `3,92%` / `0,00%` |
| **0,02** | **0,18** | `-1,13%` / `-5,16` / `2,24%` / `0,58%` | `+4,97%` / **`+4,18`** / `6,35%` / `0,12%` | `+6,67%` / `-13,71` / `3,21%` / `0,00%` | `+7,34%` / `-12,21` / `4,26%` / `0,00%` |
| **0,10** | **0,04** | `-0,83%` / `-6,46` / `3,83%` / `1,84%` | `+3,42%` / **`+6,14`** / `7,81%` / `0,46%` | `+6,83%` / `-16,43` / `4,11%` / `0,00%` | `+6,33%` / `-13,61` / `4,74%` / `0,12%` |
| **0,10** | **0,10** | `-0,85%` / `-6,41` / `3,83%` / `1,84%` | `+4,08%` / **`+5,48`** / `8,12%` / `0,58%` | `+6,83%` / `-16,43` / `4,12%` / `0,00%` | `+6,82%` / `-14,06` / `4,97%` / `0,00%` |
| **0,10** | **0,18** | `-0,87%` / `-6,33` / `3,83%` / `1,84%` | `+4,98%` / **`+4,60`** / `8,53%` / `0,35%` | `+6,83%` / `-16,43` / `4,12%` / `0,00%` | `+7,48%` / `-14,67` / `5,27%` / `0,00%` |
| **0,20** | **0,04** | `-0,44%` / `-8,45` / `6,60%` / `2,65%` | `+3,44%` / **`+7,03`** / **`11,74%`** / **`1,73%`** | `+7,09%` / `-20,99` / `5,74%` / `0,12%` | `+6,55%` / `-17,58` / `6,65%` / `0,35%` |
| **0,20** | **0,10** | `-0,46%` / `-8,40` / `6,60%` / `2,53%` | `+4,11%` / **`+6,21`** / **`11,98%`** / **`1,61%`** | `+7,09%` / `-20,99` / `5,74%` / `0,12%` | `+7,04%` / `-18,10` / `6,83%` / `0,12%` |
| **0,20** | **0,18** | `-0,48%` / `-8,33` / `6,61%` / `2,42%` | `+5,00%` / **`+5,11`** / **`12,28%`** / `0,69%` | `+7,09%` / `-20,98` / `5,74%` / `0,12%` | **`+7,71%`** / **`-18,82`** / `7,06%` / `0,23%` |

> **Correção Auditada Relevante (CPU pré-teste vs. GPU Grade Oficial):** No pré-teste da CPU (`02_analise_avancada.md`), o script comparou os dois extremos do Pacote 2 contra um Baseline fixo em $\phi_d=0{,}10$, sugerindo que o Pacote 2 poderia reduzir a DBGG em `-1,41 p.p.` no cenário otimista ou explodir em `+15,13 p.p.` no pessimista. Na **grade oficial da GPU L4** (comparação metodologicamente correta contra o Baseline do mesmo $(\phi_d, \lambda_{\text{infra}})$), o Pacote 2 **eleva a DBGG relativa em todos os 9 pontos** (`+4,18` a `+7,03 p.p.`), enquanto em $\phi_d=0{,}20$ o juro real dispara para **`11,74%–12,28%`** e as falências industriais sobem até **`1,73%`**. Já os Pacotes 3 e 4 reduzem fortemente a DBGG em **100% da grade** (`-13,71` a `-20,99 p.p.` no P3; `-11,27` a `-18,82 p.p.` no P4), com aumento de renda dos 40% mais pobres de `+10,64%` a `+17,35%` no Pacote 4.

---

## 3. A Crítica Ortodoxa Mais Forte (*Steelmanning*)

Se este estudo fosse submetido a uma banca composta por economistas ortodoxos/mainstream de referência no debate brasileiro — como **Samuel Pessôa**, **Marcos Lisboa**, **Fernando Veloso**, **Marcos Mendes**, **Edmar Bacha**, **Armínio Fraga** e **Fernando de Holanda Barbosa Filho** — quais seriam suas **objeções técnicas mais sólidas**?

1. **Identificação recursiva (Cholesky) no BVAR e viés pró-cíclico em `GND 4`:**
   - Tanto o SVAR-X quanto o BVAR 10v (`GND 4` + `Crédito`) utilizam decomposição de Cholesky sem instrumentos externos narrativos (estilo Romer & Romer / Blanchard-Perotti com elasticidades tributárias exógenas) nem surpresas monetárias de alta frequência (variações intradiárias de contratos DI futuro nas reuniões do Copom).
   - No Brasil, o investimento público federal (`GND 4`) é discricionário e fortemente **pró-cíclico**: expande quando a arrecadação cresce em ciclos de bonança (`2008–2010`) e sofre contingenciamento abrupto em recessões (`2015–2016`, `2020–2021`). Logo, a resposta posterior positiva de `GND 4` sobre FBKF (`+1,36%`) e PIB (`+0,49%`) no BVAR 10v ainda carrega causalidade reversa e antecipação fiscal (*fiscal foresight*), não podendo ser tomada como prova de multiplicador estrutural elevado.
2. **Baixa governança e captura política do investimento público no Brasil (Marcos Mendes / Marcos Lisboa):**
   - O ABM/HANK representa `GND 4` por uma função de produção suave $K_{\text{pub}}$ com elasticidade exógena $\lambda_{\text{infra}} \in [0{,}04; 0{,}18]$ e maturação limpa de 4 trimestres. Na prática institucional brasileira, ampliações rápidas de obras federais (de `0,55%` para `1,5%–2,0%` do PIB) esbarram em projetos básicos deficientes, aditivos contratuais, obras paralisadas, judicialização ambiental/regulatória e captura via emendas parlamentares — fatores que podem empurrar o $\lambda_{\text{infra}}$ efetivo para próximo de zero ou até negativo em termos de retorno social líquido do custo marginal dos fundos públicos.
3. **Ausência de expectativas racionais *forward-looking* e de restrição orçamentária intertemporal explícita no ABM/HANK:**
   - Embora o ABM seja sofisticado em heterogeneidade de agentes, as expectativas de inflação são adaptativas (`0,70 * pi_meta + 0,30 * pi + 0,018 * (d - d_0)`), o câmbio é uma equação comportamental ad hoc e não há curva de juros longa (*yield curve*) precificando hoje a solvência futura da DBGG (que no Baseline já atinge `108,5%` do PIB em 5 anos!). Um economista novo-keynesiano argumentaria que, em uma economia com DBGG partindo de `78,6%` (e chegando a `83,7%` em out/2026) rumo a `114%` no Pacote 2, a perda de ancoragem das expectativas e a inclinação da curva longa de juros não seriam lineares em $\phi_d$, mas **não-lineares** (risco de dominância fiscal / *sudden stop* cambial), tornando o Pacote 2 muito mais custoso e o Pacote 1 (consolidação fiscal) mais benéfico via queda imediata da curva longa do que o modelo capta.
4. **Os próprios dados internacionais do Bloco 3 apontam para gargalos microeconômicos, não de demanda (Fernando Veloso / Samuel Pessôa / Edmar Bacha):**
   - A estagnação brasileira é fundamentalmente de **oferta e alocação de recursos**: o Brasil ficou em **7º/7** em crescimento da PTF (`-0,83% a.a.` em 1990–2023, correlação `r = +0,949` com PIB per capita), **7º/7** em poupança bruta (`16,22%` vs. `26,38%` nos pares) e **7º/7** em abertura comercial (`24,93%` vs. `56,17%`).
   - Ainda mais revelador: o Brasil gasta **`1,12%` do PIB em P&D** (4º/7, acima de Polônia `0,85%` e Chile `0,36%`), mas converte esse gasto em **PTF negativa**; e o **México** manteve `19,68%` de indústria e `76,31%` de manufaturados nas exportações, mas teve PTF de `-0,73% a.a.` e cresceu apenas `0,73% a.a.`. Isso reforça que políticas de estímulo de demanda ou proteção industrial fechada não substituem reformas de capital humano, abertura comercial, simplificação tributária, segurança jurídica e concorrência.
5. **Pacote 3 e Pacote 4 pressupõem um choque exógeno de PTF (`+0,80` e `+0,60 p.p. a.a.`) e queda de spread (`-5` e `-3 p.p.`) "sem custo fiscal ou de transição":**
   - Na simulação do ABM, reformas microeconômicas e de crédito aparecem como parâmetros limpos entrando já no primeiro ano (`ramp = t/4`). Na economia real, reformas estruturais levam anos para maturar, enfrentam custos de realocação setorial (fechamento de firmas menos produtivas) e bloqueios políticos severos.

---

## 4. A Crítica Heterodoxa / Estruturalista Mais Forte (*Steelmanning*)

Se o mesmo estudo fosse submetido a uma banca de economistas heterodoxos, desenvolvimentistas, estruturalistas e críticos do trabalho de referência — como **Luiz Carlos Bresser-Pereira**, **Laura Carvalho**, **André Lara Resende**, **Paulo Gala**, **Esther Dweck**, **José Luis Oreiro**, **Carmem Feijó** e **Ricardo Antunes** — quais seriam suas **objeções técnicas mais fortes**?

1. **Viés estrutural embutido no ABM/HANK: $\phi_d$ + Regra de Taylor punem por construção a expansão fiscal em moeda soberana (André Lara Resende / Esther Dweck / Laura Carvalho):**
   - No código do ABM (`run_abm_hank_torch`, linhas 488 e 576–582), toda elevação da DBGG acima de `78,64%` aciona automaticamente um aumento de $r^*$ (via $\phi_d$) e das expectativas de inflação (`+0,018 * (d - d_0)`), obrigando o Banco Central a elevar o juro real via Regra de Taylor ($\phi_\pi = 1{,}60$). Mesmo no caso "heterodoxo" da grade ($\phi_d = 0{,}02$), o Pacote 2 ainda sofre penalidade direta no juro neutro pelo impulso fiscal (`+0,18 * imp_fiscal_liquido`) e pela alta da inflação via câmbio, elevando o juro real para `5,53%–6,35%` (vs. `2,25%` no Pacote 1) e **forçando $\Delta\text{DBGG} > 0$ em 100% da grade**.
   - Autores críticos da convenção ortodoxa sobre dívida em moeda doméstica (Lara Resende, 2017; Dweck et al., 2020) contestam que a razão DBGG/PIB determine mecanicamente o juro neutro ou a inflação quando há capacidade ociosa e dívida emitida na própria moeda soberana, apontando que a alta do juro real no Brasil decorre antes de escolhas de regime monetário, indexação da dívida à Selic (LFTs) e convenções financeiras do que de uma lei física inevitável.
2. **Omissão de duas peças centrais da agenda desenvolvimentista real: reforma tributária progressiva e política industrial coordenada (Laura Carvalho / Paulo Gala / Bresser-Pereira):**
   - O Pacote 2 do ABM financia `+1,45 p.p.` de `GND 4` **100% com aumento de déficit/dívida** (`d_gasto_corrente = 0`), sem testar a alternativa mais defendida pelo campo progressista: financiar investimento público e políticas sociais via **tributação progressiva sobre renda do topo, dividendos e patrimônio** (ou revisão de gastos tributários regressivos), o que elevaria o investimento e a demanda dos 40% mais pobres (maior MPC) com impacto neutro ou até redutor sobre a DBGG!
   - Do mesmo modo, o ABM não modela **complexidade econômica** (Paulo Gala), encadeamentos produtivos (matriz insumo-produto), compras públicas tecnológicas ou retornos crescentes dinâmicos (lei de Kaldor-Verdoorn endógena vinculada à manufatura), tratando o ganho de PTF (`d_ptf_exog_aa`) como se existisse apenas nos Pacotes 3 e 4 (`+0,80` e `+0,60 p.p.`) e fosse **`0,00` no Pacote 2**! Em outras palavras, o desenho dos pacotes concede de graça alta PTF às "reformas pró-mercado" e nega qualquer ganho de aprendizado tecnológico/escala ao pacote industrial-desenvolvimentista.
3. **O achado empírico sobre spread bancário (`21,0 p.p.`) mostra que o freio ao investimento não é apenas "fiscal", mas de concentração e financeirização:**
   - As próprias Projeções Locais do Bloco 2 provaram que `+1 p.p.` no juro real amplifica o spread bancário em **`+0,92 p.p.`** ($p=0{,}0058$) e que cada `+1 p.p.` de spread comprime a FBKF em **`-5,16%` a `-6,45%`** ($p < 0{,}001$), enquanto o **crédito direcionado** funciona como amortecedor anticíclico imune à Selic no curto prazo (`+4,44%` a `+5,62%` na FBKF em $h=1\text{–}2$, $p \le 0{,}031$). Ainda assim, o ABM trata o spread como um parâmetro exógeno arbitrado em cada pacote, sem modelar o poder de mercado oligopolista bancário, a drenagem de renda financeira via títulos públicos indexados à Selic ou o papel de bancos públicos de desenvolvimento com metas de exportação/conteúdo local.
4. **Câmbio competitivo com risco controlado funciona — e desindustrialização precoce cobra um preço não capturado pelo modelo (Bresser-Pereira / Oreiro & Feijó / Dani Rodrik):**
   - Quando o Bloco 1 removeu o viés de crises externas (`EMBI+`), a depreciação real de `+10%` elevou a indústria de transformação em **`+2,80%` ($h=4$) e `+3,53%` ($h=8$, $p=0{,}024$)** — validando empiricamente uma predição central do Novo-Desenvolvimentismo! Além disso, o BVAR de regimes na GPU L4 mostra que o sinal de Câmbio → FBKF e Indústria já se inverteu para positivo no regime `2015–2025`. Os países que mais convergiram aos EUA no Bloco 3 (**Coreia do Sul +40,4 p.p., Polônia +30,8 p.p., China +27,7 p.p.**) mantiveram forte manufatura e exportações industriais (`77%–90%`), enquanto o Brasil sofreu a maior reprimarização exportadora da amostra (`51,8% → 23,2%`).
5. **Precarização do trabalho e erosão previdenciária além da taxa de desocupação (Ricardo Antunes):**
   - O Bloco 4 confirma uma mudança estrutural altamente significativa após a Reforma Trabalhista (`2017Q4`): queda persistente de **`-3,19 p.p.`** nos assalariados formais ($p=0{,}0000$) e avanço de **`+2,03 p.p.`** (`+2,31 p.p.` pós-2020) na conta própria, mesmo com a desocupação na mínima histórica (`5,15%` em `2026Q3`). O fato de parte desse grupo ter migrado para **MEI/CNPJ** reduz a "informalidade oficial" (`IBGE 8529`), mas **não equivale a proteção CLT**: significa jornadas mais longas, ausência de férias remuneradas, FGTS, seguro-desemprego e contribuição previdenciária muito menor — gerando um passivo atuarial futuro e fragilidade de renda que o rendimento médio agregado (`R$ 3.788`) e o Gini simples do ABM não capturam por inteiro.

---

## 5. Mapa Claro de Ressalvas Obrigatórias (Para Toda Publicação em `saidas/`)

Para blindar a integridade científica dos documentos públicos em `saidas/`, estabelece-se a seguinte fronteira epistemológica obrigatória:

| Categoria Epistemológica | Achados Permitidos nesta Categoria | Restrição de Linguagem Obrigatória |
| :--- | :--- | :--- |
| **1. O que os dados COMPROVAM (Fatos Empíricos Auditados)** | • PIB real médio `2,23% a.a.` (`1989–2025`) e `2,34%` (`1995–2025`); Indústria cresceu abaixo do PIB em todos os ciclos (`0,63% a.a.` em `1996–2025`), caindo de `17,79%` (2004) para `12,01%` (2019) e `13,81%` (2025).<br>• Divergência internacional (`1990–2024`): Brasil recuou de `28,5%` para `26,0%` do PIB pc PPC dos EUA; último lugar (`7º/7`) em PTF (`-0,83% a.a.`), FBKF (`18,20%`), Poupança (`16,22%`) e Abertura (`24,93%`), além de queda nas exportações manufaturadas de `51,8%` para `23,2%`.<br>• Colapso do investimento público físico (`GND 4`): de `1,15%` do PIB (2010) para `0,40%` (2021–2022) e `0,55%` (2025), enquanto DBGG subiu de `51,27%` (dez/2011) para `78,64%` (dez/2025) e `83,70%` (out/2026).<br>• Juro real ex-post médio pós-Real de `8,13% a.a.` (`9,66%` em 2025) somado a spread bancário de `21,0 p.p.` em `2025Q4`.<br>• Trabalho (`2012–2026Q3`): desocupação na mínima (`5,15%` em `2026Q3`) e rendimento real em recorde (`R$ 3.788`), coexistindo com queda estrutural de `-3,19 p.p.` pós-2017Q4 (`-2,89 p.p.` pós-2020) nos assalariados formais e alta de `+2,03`/`+2,31 p.p.` na conta própria. | Pode usar verbos factuais diretos (*"mostram"*, *"registram"*, *"comprovam"*), sempre com período, unidade e fonte oficial. |
| **2. O que os modelos SUGEREM FORTEMENTE (Evidência Dinâmica Condicional)** | • Depreciações cambiais **em ambiente de risco controlado (`EMBI+` constante)** estimulam a indústria (`+2,80%` a `+3,53%` na LP HAC, $p < 0{,}025$), enquanto depreciações disparadas por crise/risco-país deprimem a FBKF.<br>• O spread bancário amplifica a Selic (`+0,92 p.p.` por `+1 p.p.` de juro real, $p=0{,}006$) e comprime fortemente a FBKF (`-5,16%` a `-6,45%`, $p < 0{,}001$).<br>• Investimento público físico (`GND 4`) tem associação com FBKF/PIB muito mais nítida do que o Total contaminado por `GND 5`, e no BVAR 10v associa-se positivamente a FBKF (`+1,36%`), Indústria (`+0,90%`) e PIB (`+0,49%`, IC 90% > 0).<br>• Em modelos comparados (SFC, NK e ABM/HANK 200k), ganhos de produtividade + queda do spread combinados a âncora fiscal crível e investimento público seletivo (Pacotes 3 e 4) dominam em robustez fiscal e social os extremos puros (Austeridade Pura vs. Expansão Desancorada). | Usar verbos condicionais (*"sugerem"*, *"indicam sob as premissas do modelo"*, *"estão associados a"*). Nunca afirmar causalidade irrestrita sem instrumentos exógenos. |
| **3. O que PERMANECE EM ABERTO / Depende de Premissa Teórica** | • A magnitude exata do multiplicador causal de `GND 4` (livre de pró-ciclicidade) e o retorno real $\lambda_{\text{infra}}$ de novas obras federais sob a governança atual.<br>• A sensibilidade real (e eventual não-linearidade) do prêmio de risco fiscal $\phi_d$ e do juro neutro $r^*$ à trajetória da DBGG em moeda doméstica.<br>• O impacto líquido de um financiamento progressivo de `GND 4` via tributação de renda/patrimônio (não simulado no ABM atual) e de políticas industriais orientadas à exportação/complexidade.<br>• O efeito causal isolado da Reforma Trabalhista de 2017 separado da recessão de 2015–2016 e da difusão global de plataformas digitais.<br>• O nível absoluto da DBGG ou da formalidade em 2030 (o ABM serve para **comparar desvios entre pacotes**, não para fazer previsão pontual de 5 anos). | Declarar explicitamente como hipótese aberta ou fronteira de disputa entre escolas; apresentar ambos os argumentos antes de qualquer recomendação. |

---

**Conclusão do Gate do Agente 3:** Cumpridas todas as verificações técnicas e registradas as 6 ressalvas acima, autoriza-se a consolidação e publicação dos documentos finais em `saidas/01_diagnostico_e_saidas_economia_brasil_1989_2026.md` e `saidas/02_roteiro_comunicacao_e_publicacao.md`.
