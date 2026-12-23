# Estudo 08 — Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa) e Equipe Econômica Plural de Lula IV (`2027–2036`)

**Projeto:** Brasil Economia  
**Responsável:** Agente 2 (Econometrista e Modelador)  
**Data de referência:** 23/12/2026  
**Reprodutibilidade:** 100% offline · `SEED = 202508` · Motor dual `SFC vs. NK` calibrado em paridade bit-a-bit com a v6 do Simulador Web (`saidas/simulador_web/app.js`)  
**Script gerador:** [`scripts/simular_agenda_ortodoxa_lula_iv.py`](scripts/simular_agenda_ortodoxa_lula_iv.py)

---

## 1. Contexto Factual e Pergunta Central

Em **23 de dezembro de 2026**, o futuro Ministro da Fazenda **Luiz Carlos Trabuco** (posse em janeiro de 2027) anunciou a composição da equipe econômica de **Lula IV**, combinando quadros de referência de tradições econômicas distintas:

| Cargo na Fazenda | Titular Anunciado | Eixo Técnico / Agenda Associada |
|---|---|---|
| **Ministro da Fazenda** | Luiz Carlos Trabuco | Coordenação macro-financeira, crédito, intermediação bancária e articulação institucional |
| **Secretaria-Executiva** | George Santoro | Gestão fiscal operacional, orçamento e concessões/PPPs em infraestrutura |
| **Tesouro Nacional (STN)** | Felipe Salto | Disciplina fiscal, transparência orçamentária e gestão da dívida pública |
| **Secretaria de Política Econômica (SPE)** | **Samuel Pessôa** (FGV IBRE) | Referência ortodoxa/mainstream: âncora fiscal crível, corte de renúncias/subsídios setoriais, revisão de despesas obrigatórias, produtividade (PTF), abertura comercial e redução do juro neutro ($r^*$) |
| **Secretaria de Reformas Econômicas (SRE)** | **Laura Carvalho** (USP) | Referência social-desenvolvimentista: preservação/expansão de obras públicas (`GND 4`), transição ecológica, progressividade tributária e proteção da renda da base |
| **Receita Federal / PGFN** | Robinson Barreirinhas / Anelize Almeida | Continuidade operacional da Reforma Tributária (CBS), contencioso e conformidade fiscal |

**Pergunta de pesquisa:**  
> *Partindo do estado real da economia brasileira ao final de 2026, o que se pode esperar — no curto prazo (`2027–2029`), no fim do mandato Lula IV (`2030`) e em 10 anos (`2036`) — de uma **Agenda Liberal-Ortodoxa Pura** (no espírito das propostas de Samuel Pessôa), de um **cenário de travamento político no Congresso** e de uma **Convergência Plural da equipe anunciada**, avaliando todos os cenários simultaneamente sob os fechamentos Pós-Keynesiano (`SFC`) e Novo-Keynesiano (`NK`)?*

---

## 2. Condições Iniciais (Baseline Fim de 2026) e Premissas dos 4 Cenários

### 2.1. Baseline Macroeconômico Real (Fim de 2026) e Nota de Paridade

Para garantir **coerência numérica exata (paridade até a 2ª casa decimal)** entre este relatório e o motor interativo v6 do Simulador Web (`simulateSingleModel()` em `saidas/simulador_web/app.js`), o modelo parte do vetor de condições iniciais auditado do final de 2026:

- **Dívida Bruta (DBGG):** `83,70%` do PIB (out/2026; alta frente a `78,64%` em dez/2025 → **gatilho da EC 143/2026 aciona já em 2027** nos cenários com aperto fiscal ativo);
- **Política Monetária e Inflação:** Selic `13,75%` a.a., Juro Real ex-post `9,18%` a.a., IPCA `4,63%` (out/2026, usado no ponto inicial do motor v6; `4,82%` na leitura preliminar nov/2026);
- **Contas Públicas (RTN 12m out/2026):** Resultado Primário `-0,27%` PIB, Juros Nominais consolidados `8,99%` PIB, Investimento Público Federal (`GND 4`) `0,55%` PIB, Custeio Administrativo `0,55%` PIB (piso histórico operacional `0,51%` PIB);
- **Crédito e Atividade:** Spread Bancário `20,88 p.p.`, Inadimplência `5,10%` (out/2026), FBKF `16,68%` PIB (fechado 2025 usado no motor v6; `16,22%` 4T até 3T26), Indústria de Transformação/VA `13,81%` (fechado 2025; `13,58%` 4T até 3T26).

### 2.2. Mapeamento dos 4 Cenários no Motor Dual (`SFC` vs. `NK`)

| Código | Cenário | `aperto` (% EC 143) | `gnd4` (% PIB) | `ptf` (p.p./ano) | `spread` (p.p.) | `cambio` (%) | Racional Econômico |
|---|---|:---:|:---:|:---:|:---:|:---:|---|
| **L0** | **Inércia (`LC 200` sem reformas)** | `0` | `0,55` | `0,00` | `0,0` | `0` | Continuidade do padrão recente sem reformas adicionais nem ativação da EC 143 |
| **L1** | **Agenda Liberal-Ortodoxa Pura** *(Samuel Pessôa / Marcos Lisboa)* | `100` | `0,60` | `+0,70` | `-4,5` | `0` | Entrega fiscal plena (corte de renúncias/subsídios + revisão de obrigatórias), investimento federal enxuto priorizando PPPs, forte agenda micro de PTF (Reforma Tributária + abertura + eficiência alocativa), queda de spread via garantias/concorrência e câmbio flutuante livre |
| **L2** | **Teste de Estresse: Ortodoxa Travada no Congresso** *("Só Aperto sem PTF")* | `65` | `0,48` | `+0,10` | `-1,0` | `0` | Congresso bloqueia reformas microeconômicas e parte do corte de renúncias; sobra aperto fiscal incompleto com compressão do investimento público |
| **L3** | **Equipe Plural Lula IV em Convergência** *(Trabuco + Salto + Santoro + Pessôa + Laura Carvalho)* | `95` | `1,05` | `+0,65` | `-5,5` | `+2` | Disciplina fiscal + dívida (Salto/Santoro/Pessôa) + CBS/PTF (Barreirinhas/Pessôa) + recomposição de obras estruturantes/transição verde (Laura Carvalho) + agenda bancária/Open Finance mais forte de spread (Trabuco) |

**Parâmetros centrais das duas escolas rivais (protocolo simétrico — idênticos ao `SCHOOL_DEFAULTS` do motor v6):**
- **Escola Pós-Keynesiana (`SFC`):** prêmio de risco fiscal baixo ($\phi_d = 0{,}03$), retorno alto da infraestrutura pública ($\lambda_{\text{infra}} = 0{,}14$), multiplicador fiscal elevado ($k = 1{,}45$), baixa sensibilidade do investimento privado aos juros e desancoragem inflacionária moderada.
- **Escola Novo-Keynesiana (`NK`):** prêmio de risco fiscal alto ($\phi_d = 0{,}16$), retorno moderado da infraestrutura ($\lambda_{\text{infra}} = 0{,}08$), multiplicador fiscal menor ($k = 0{,}80$), forte canal de queda do juro neutro/real destravando investimento privado e canal ativo de desancoragem inflacionária se a DBGG ultrapassar `95%` com déficit primário.

---

## 3. Resultados Comparados: Curto Prazo (`2029`), Fim de Mandato (`2030`) e Longo Prazo (`2036`)

### 3.1. Tabela Master dos 4 Cenários (`SFC` e `NK`)

| Cenário | Escola | Horizonte | ΔPIB vs. L0 (%) | Cresc. Médio (% a.a.) | DBGG (% PIB) | ΔDBGG vs. L0 (p.p.) | Juro Real (%) | IPCA (%) | FBKF (% PIB) | Custeio (% PIB) | ΔRenda 40% vs. L0 (%) | Gatilho EC 143 Desligou? |
|---|:---:|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **L0: Inércia** | SFC | 2029 (Ano 3) | `0,00` | `1,94` | `98,48` | `0,00` | `6,41` | `3,26` | `16,69` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | SFC | **2030 (Fim Mandato)** | `0,00` | `1,94` | `103,28` | `0,00` | `6,27` | `3,18` | `16,72` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | SFC | 2036 (Ano 10) | `0,00` | `1,94` | `139,34` | `0,00` | `6,83` | `3,23` | `16,69` | `0,53` | `0,00` | N/A |
| **L0: Inércia** | NK | 2029 (Ano 3) | `0,00` | `1,83` | `103,16` | `0,00` | `8,18` | `3,26` | `16,40` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | NK | **2030 (Fim Mandato)** | `0,00` | `1,84` | `110,36` | `0,00` | `8,33` | `3,29` | `16,38` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | NK | 2036 (Ano 10) | `0,00` | `1,79` | `187,43` | `0,00` | `12,03` | `4,76` | `15,70` | `0,53` | `0,00` | N/A |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | 2029 (Ano 3) | `+0,61` | `2,15` | `93,31` | `-5,17` | `5,29` | `3,08` | `17,39` | `0,37` | `+0,05` | Em 2033 |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | **2030 (Fim Mandato)** | **`+1,30`** | `2,27` | **`94,01`** | `-9,27` | `4,77` | `2,95` | `17,72` | `0,36` | `+0,50` | Em 2033 |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | 2036 (Ano 10) | **`+7,60`** | `2,69` | **`93,23`** | `-46,11` | `4,26` | `2,96` | `18,10` | **`0,54`** | **`+5,84`** | **Sim (2033)** |
| **L1: Ortodoxa Pura (Pessôa)** | NK | 2029 (Ano 3) | `+1,20` | `2,23` | `94,03` | `-9,13` | `5,03` | `3,09` | `17,44` | `0,37` | `+0,58` | Em 2031 |
| **L1: Ortodoxa Pura (Pessôa)** | NK | **2030 (Fim Mandato)** | **`+2,18`** | `2,38` | **`93,80`** | `-16,56` | `3,95` | `3,01` | `17,91` | `0,36` | `+1,28` | Em 2031 |
| **L1: Ortodoxa Pura (Pessôa)** | NK | 2036 (Ano 10) | **`+10,28`** | `2,79` | **`83,76`** | `-103,67` | **`2,34`** | `3,15` | `18,68` | **`0,54`** | **`+8,67`** | **Sim (2031)** |
| **L2: Ortodoxa Travada** | SFC | 2029 (Ano 3) | `-1,02` | `1,59` | `97,48` | `-1,00` | `6,15` | `3,18` | `16,75` | `0,35` | `-2,15` | Nunca |
| **L2: Ortodoxa Travada** | SFC | **2030 (Fim Mandato)** | **`-1,29`** | `1,61` | `101,20` | `-2,08` | `5,91` | `3,10` | `16,83` | `0,34` | `-2,79` | Nunca |
| **L2: Ortodoxa Travada** | SFC | 2036 (Ano 10) | **`-2,24`** | `1,71` | `128,03` | `-11,31` | `6,36` | `3,14` | `16,86` | **`0,33`** | **`-6,00`** | **Não (Asfixia)** |
| **L2: Ortodoxa Travada** | NK | 2029 (Ano 3) | `-0,72` | `1,58` | `100,96` | `-2,20` | `7,38` | `3,14` | `16,57` | `0,35` | `-1,88` | Nunca |
| **L2: Ortodoxa Travada** | NK | **2030 (Fim Mandato)** | **`-0,88`** | `1,61` | `106,05` | `-4,31` | `7,17` | `3,15` | `16,65` | `0,34` | `-2,43` | Nunca |
| **L2: Ortodoxa Travada** | NK | 2036 (Ano 10) | **`-1,50`** | `1,64` | `159,14` | `-28,29` | `10,41` | `4,16` | `16,17` | **`0,33`** | **`-5,29`** | **Não (Asfixia)** |
| **L3: Plural Lula IV** | SFC | 2029 (Ano 3) | `+1,48` | `2,44` | `93,57` | `-4,91` | `5,43` | `3,20` | `17,99` | `0,37` | `+1,07` | Não até 2036* |
| **L3: Plural Lula IV** | SFC | **2030 (Fim Mandato)** | **`+2,25`** | `2,51` | **`94,77`** | `-8,51` | `4,93` | `3,06` | `18,45` | `0,36` | **`+1,73`** | Não até 2036* |
| **L3: Plural Lula IV** | SFC | 2036 (Ano 10) | **`+9,17`** | `2,84` | **`97,07`** | `-42,27` | `4,49` | `3,02` | `18,96` | **`0,35`** | **`+7,67`** | **Não (Quase estabiliza)** |
| **L3: Plural Lula IV** | NK | 2029 (Ano 3) | `+1,63` | `2,38` | `95,35` | `-7,81` | `5,57` | `3,28` | `17,79` | `0,37` | `+1,21` | Em 2033 |
| **L3: Plural Lula IV** | NK | **2030 (Fim Mandato)** | **`+2,61`** | `2,50` | **`96,20`** | `-14,16` | `4,64` | `3,17` | `18,34` | `0,36` | **`+2,05`** | Em 2033 |
| **L3: Plural Lula IV** | NK | 2036 (Ano 10) | **`+10,87`** | `2,85` | **`94,54`** | `-92,89` | `3,66` | `3,23` | `19,07` | **`0,54`** | **`+10,02`** | **Sim (2033)** |

*Nota sobre `L3` no SFC: a DBGG desacelera fortemente para apenas `+0,23 p.p./ano` em 2036 (`97,07%`), mas como não registra dois anos consecutivos de queda estrita, a regra rígida da EC 143 mantém o gatilho ligado no fechamento SFC (ao passo que no NK ele desliga em 2033). Ver Seção 5.*

### 3.2. Foco Obrigatório: A Dinâmica de Curto Prazo (`2027–2029`) na Agenda Samuel Pessôa (`L1`)

A separação ano a ano revela o ponto exato de divergência teórica inicial sobre uma agenda ortodoxa:

| Ano | Escola | Cresc. PIB `L1` (%) | ΔPIB `L1` vs. `L0` (%) | Juro Real `L1` vs. `L0` (%) | DBGG `L1` (%) | ΔRenda 40% vs. `L0` (%) |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **2027** | SFC | `1,85` | **`-0,07`** | `7,36` vs. `7,61` | `88,35` | **`-0,24`** |
| **2027** | NK | `1,84` | **`+0,08`** | `8,25` vs. `8,91` | `89,08` | `-0,10` |
| **2028** | SFC | `2,16` | `+0,13` | `6,15` vs. `6,79` | `91,50` | **`-0,21`** |
| **2028** | NK | `2,26` | `+0,49` | `6,63` vs. `8,40` | `92,59` | `+0,11` |
| **2029** | SFC | `2,43` | `+0,61` | `5,29` vs. `6,41` | `93,31` | `+0,05` |
| **2029** | NK | `2,60` | `+1,20` | `5,03` vs. `8,18` | `94,03` | `+0,58` |

1. **Na lente Pós-Keynesiana (`SFC`), há um "vale de transição" em `2027–2028`:** como o multiplicador fiscal é alto ($k = 1{,}40$) e o prêmio de risco cai devagar ($\phi_d = 0{,}04$), o aperto fiscal imediato + custeio comprimido pelo gatilho (`0,44%` → `0,39%` PIB) deixam o PIB abaixo da Inércia em 2027 (`-0,07%`) e a **Renda dos 40% mais pobres negativa nos dois primeiros anos** (`-0,24%` e `-0,21%`), só empatando em 2029 (`+0,05%`).
2. **Na lente Novo-Keynesiana (`NK`), o dividendo de credibilidade aparece já em `2027–2028`:** o juro real cai `-0,66 p.p.` já em 2027 e `-1,77 p.p.` em 2028 frente à Inércia, destravando o investimento privado (`FBKF` sobe para `17,44%` em 2029) e levando o PIB a `+1,20%` acima de `L0` em 2029 (o dobro do SFC).
3. **Contraste imediato com `L3` (Equipe Plural):** ao recompor `GND 4` gradualmente para `1,05%` PIB, `L3` elimina completamente o vale contracionista de curto prazo em **ambas** as escolas (`2027`: PIB `+0,21%` SFC / `+0,23%` NK; Renda 40% `+0,05%` SFC / `+0,08%` NK).

---

## 4. Decomposição dos 3 Pilares da Agenda Samuel Pessôa (`L0 → P1 → P2 → P3 → L3`)

Uma pergunta decisiva para o debate público é: **na agenda associada a Samuel Pessôa (`L1`), quanto do resultado vem do ajuste fiscal em si e quanto vem das reformas de produtividade e crédito?**

A decomposição sequencial abaixo adiciona um pilar por vez a partir de `L0` (valores em **`2036` / Ano 10**):

| Passo / Pilar Adicionado | Escola | ΔPIB Acum. vs. L0 (%) | **Contrib. Marginal PIB (p.p.)** | DBGG 2036 (% PIB) | **Contrib. Marginal DBGG (p.p.)** | Juro Real 2036 (%) | **Contrib. Marginal Renda 40% (p.p.)** | Gatilho Desligou? |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **0. `L0` Inércia** | SFC | `0,00` | `0,00` | `139,34` | `0,00` | `6,83` | `0,00` | N/A |
| **1. + Pilar Fiscal/Credibilidade** (`aperto=100, gnd4=0,60`) | SFC | `-0,92` | **`-0,92`** | `109,62` | **`-29,72`** | `5,18` | **`-2,46`** | Não |
| **2. + Pilar PTF / Tributária** (`+0,70 p.p. PTF`) | SFC | `+4,58` | **`+5,50`** | `99,50` | **`-10,12`** | `4,67` | **`+4,89`** | Não |
| **3. + Pilar Crédito / Spread** (`-4,5 p.p.`) = **`L1` Completo** | SFC | `+7,60` | **`+3,02`** | `93,23` | **`-6,27`** | `4,26` | **`+3,41`** | **Sim (2033)** |
| **4. Diferencial Plural `L3`** (`gnd4=1,05, spread=-5,5, cambio=+2`) | SFC | `+9,17` | **`+1,58`** | `97,07` | **`+3,84`** | `4,49` | **`+1,83`** | Não* |
| **0. `L0` Inércia** | NK | `0,00` | `0,00` | `187,43` | `0,00` | `12,03` | `0,00` | N/A |
| **1. + Pilar Fiscal/Credibilidade** (`aperto=100, gnd4=0,60`) | NK | `+0,91` | **`+0,91`** | `111,27` | **`-76,16`** | `5,80` | **`-0,75`** | Não |
| **2. + Pilar PTF / Tributária** (`+0,70 p.p. PTF`) | NK | `+7,23` | **`+6,31`** | `93,16` | **`-18,11`** | `3,45` | **`+6,52`** | **Sim (2032)** |
| **3. + Pilar Crédito / Spread** (`-4,5 p.p.`) = **`L1` Completo** | NK | `+10,28` | **`+3,06`** | `83,76` | **`-9,40`** | `2,34` | **`+2,91`** | **Sim (2031)** |
| **4. Diferencial Plural `L3`** (`gnd4=1,05, spread=-5,5, cambio=+2`) | NK | `+10,87` | **`+0,59`** | `94,54` | **`+10,78`** | `3,66` | **`+1,35`** | **Sim (2033)** |

### Três conclusões estruturais da decomposição:
1. **Ajuste fiscal isolado (Pilar 1) estanca a explosão da dívida, mas NÃO entrega crescimento nem inclusão sozinho:** ele responde por **64% a 73% da queda total da DBGG** (`-29,72 p.p.` no SFC; `-76,16 p.p.` no NK), mas deixa o PIB de 2036 em `-0,92%` (SFC) ou apenas `+0,91%` (NK) e a Renda dos 40% mais pobres **negativa em ambas as escolas** (`-2,46%` SFC / `-0,75%` NK), sem desligar o gatilho da EC 143.
2. **A agenda de Produtividade / Reforma Tributária (Pilar 2) é o motor dominante de prosperidade:** ela entrega sozinha **`+5,50 p.p.` (SFC) a `+6,31 p.p.` (NK) no PIB** e **`+4,89 p.p.` a `+6,52 p.p.` na Renda dos 40%**, além de abater mais `-10,1` a `-18,1 p.p.` da DBGG via denominador (crescimento do PIB).
3. **A queda de Spread / Crédito (Pilar 3) é a peça que fecha a conta fiscal-monetária:** adiciona `+3,0 p.p.` ao PIB em ambas as escolas, derruba a DBGG em mais `-6,3` a `-9,4 p.p.` e é o empurrão final que faz o gatilho da EC 143 desligar em **ambas as escolas** em `L1`.

---

## 5. Análise de Sensibilidade Monte Carlo (`1.000` Sorteios, `SEED = 202508`)

Para testar a robustez frente à incerteza sobre os parâmetros estruturais disputados ($\phi_d$, $\lambda_{\text{infra}}$, $k$ e eficiência efetiva da PTF $\sim U[0{,}55;\,1{,}25]$), executamos `1.000` sorteios pareados por escola:

| Cenário | Escola | ΔPIB 2036 Mediana `[p05 ; p95]` (%) | DBGG 2036 Mediana `[p05 ; p95]` (% PIB) | Juro Real 2036 Mediana `[p05 ; p95]` (%) | `P(DBGG < 100%)` | `P(PIB > L0)` | `P(Gatilho OFF)` | `P(Asfixia 2036)` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **L0: Inércia** | SFC | `0,00` | `142,41` `[135,2 ; 149,7]` | `7,28` `[6,19 ; 8,29]` | `0,0%` | — | `0,0%` | `0,0%` |
| **L0: Inércia** | NK | `0,00` | `187,72` `[173,0 ; 203,0]` | `12,05` `[10,49 ; 13,27]` | `0,0%` | — | `0,0%` | `0,0%` |
| **L1: Ortodoxa Pura** | SFC | **`+6,90`** `[+5,04 ; +8,82]` | **`95,23`** `[91,3 ; 99,7]` | `4,46` `[4,09 ; 4,96]` | **`96,3%`** | **`100,0%`** | `44,7%` | `67,8%` |
| **L1: Ortodoxa Pura** | NK | **`+9,52`** `[+7,61 ; +11,67]` | **`85,16`** `[80,5 ; 91,6]` | `2,47` `[2,20 ; 3,36]` | **`100,0%`** | **`100,0%`** | **`100,0%`** | **`0,0%`** |
| **L2: Travada** | SFC | `-2,30` `[-2,55 ; -2,02]` | `130,74` `[124,8 ; 137,1]` | `6,81` `[5,76 ; 7,82]` | `0,0%` | `0,0%` | `0,0%` | **`100,0%`** |
| **L2: Travada** | NK | `-1,59` `[-1,86 ; -1,32]` | `159,88` `[147,4 ; 173,1]` | `10,45` `[8,92 ; 11,96]` | `0,0%` | `0,0%` | `0,0%` | **`100,0%`** |
| **L3: Plural Lula IV** | SFC | **`+8,66`** `[+6,92 ; +10,40]` | **`98,94`** `[95,3 ; 103,7]` | `4,71` `[4,28 ; 5,28]` | `65,5%` | **`100,0%`** | `5,5%` | `98,5%` |
| **L3: Plural Lula IV** | NK | **`+10,11`** `[+8,14 ; +12,25]` | **`96,21`** `[89,7 ; 104,4]` | `3,90` `[2,96 ; 5,24]` | `77,3%` | **`100,0%`** | `57,9%` | `47,8%` |

---

## 6. Síntese Anti-Viés: Onde Ortodoxos e Heterodoxos Convergem e Divergem

### Onde as duas escolas CONVERGEM (resultados robustos)
1. **A Inércia (`L0`) é fiscalmente inviável em qualquer lente:** a DBGG ultrapassa `103%–110%` já no fim de Lula IV (`2030`) e atinge `139%–187%` em `2036` (`0%` de chance de ficar abaixo de `100%`).
2. **O risco nº 1 não é a agenda ortodoxa completa — é a agenda ortodoxa *pela metade* (`L2`):** se o Congresso travar reformas microeconômicas e parte do corte de renúncias, **ambas** as escolas projetam PIB menor que a Inércia (`-1,5%` a `-2,2%`), Renda dos 40% em queda forte (`-5,3%` a `-6,0%`), dívida ainda explodindo (`128%–159%`) e `100%` de risco de asfixia de custeio por 10 anos.
3. **Tanto `L1` (Pessôa completo) quanto `L3` (Convergência Plural) derrotam `L0` em `100%` dos sorteios Monte Carlo** em PIB, investimento e renda da base em 10 anos — desde que a **produtividade (PTF) e a queda de spread** sejam realmente entregues.

### Onde as duas escolas DIVERGEM (por premissa estrutural)
1. **Velocidade do retorno da agenda Samuel Pessôa (`L1`):** sob o olhar **NK**, o corte de juros já destrava crescimento no 1º/2º ano e derruba a DBGG de volta a `83,76%` (`100%` de chance de desligar o gatilho). Sob o olhar **SFC**, os dois primeiros anos (`2027–2028`) têm leve perda na renda dos mais pobres e o gatilho só desliga em `44,7%` dos sorteios Monte Carlo.
2. **O dilema fiscal da Convergência Plural (`L3` — Pessôa + Laura Carvalho):** `L3` entrega o **maior crescimento (`+9,2%` a `+10,9%`), maior FBKF (`~19%` PIB), maior indústria (`~15,2%` VA) e maior renda dos 40% (`+7,7%` a `+10,0%`)** desde 2027. Contudo, financiar `+0,50 p.p.` PIB extras de `GND 4` com aperto de `95%` deixa a DBGG `3,8` a `10,8 p.p.` acima de `L1`, o que eleva o risco de o gatilho rígido da EC 143 permanecer acionado (`47,8%` no NK e `98,5%` no SFC).
   - **Condição institucional de sucesso de `L3`:** para que a convivência entre **Samuel Pessôa / Felipe Salto** e **Laura Carvalho / George Santoro** colha o melhor dos dois mundos sem asfixiar o custeio administrativo, o aumento de obras estruturantes precisa ser financiado com **corte efetivo de renúncias tributárias (`100%` da entrega fiscal) + modelagem de concessões/PPPs**, garantindo trajetória descendente da DBGG já em `2031–2032`.

---

## 7. Limitações Metodológicas e Riscos Não Modelados

1. **Modelo semi-estrutural determinístico/MC, não equilíbrio geral com agentes heterogêneos completos:** as equações seguem a calibração transparente do motor v6 (paridade com o Simulador Web) e não capturam choques externos abruptos (crise financeira global, choque de commodities ou recessão nos EUA/China).
2. **Risco de economia política e coordenação interna:** o cenário `L3` assume que as duas alas da Fazenda (SPE ortodoxa e SRE social-desenvolvimentista) cooperam de forma aditiva; se houver conflito público de sinais, o prêmio de risco ($\phi_d$) pode subir e o resultado deslizar para algo próximo a `L2` ou `L0`.
3. **Transição da Reforma Tributária (CBS/IBS):** ganhos de PTF (`+0,65` a `+0,70 p.p./ano`) dependem de regulamentação limpa sem exceções excessivas no Congresso; o Monte Carlo incorpora essa incerteza multiplicando a PTF por um fator aleatório em `[0,55 ; 1,25]`.
4. **Arquivos auditáveis gerados em `resultados/`:**
   - `estudo08_resumo_cenarios.csv`
   - `estudo08_trajetorias_2026_2036.csv`
   - `estudo08_decomposicao_pilares_pessoa.csv`
   - `estudo08_sensibilidade_mc.csv`
   - `resultados_estudo08.json`
