# Estudo 08 — Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa) e Equipe Econômica Plural de Lula IV (`2027–2036`)

**Projeto:** Brasil Economia  
**Responsável:** Agente 2 (Econometrista e Modelador) · Revisão de Simetria Teórica `v6.2`  
**Data de referência:** 23/12/2026  
**Reprodutibilidade:** 100% offline · `SEED = 202508` · Motor dual `SFC vs. NK` calibrado em paridade bit-a-bit com a `v6.2` do Simulador Web (`saidas/simulador_web/app.js`)  
**Script gerador:** [`scripts/simular_agenda_ortodoxa_lula_iv.py`](scripts/simular_agenda_ortodoxa_lula_iv.py)

---

## 1. Contexto Factual e Pergunta Central

Em **23 de dezembro de 2026**, o futuro Ministro da Fazenda **Luiz Carlos Trabuco** (posse em janeiro de 2027) anunciou a composição da equipe econômica de **Lula IV**, combinando quadros de referência de tradições econômicas distintas:

| Cargo na Fazenda | Titular Anunciado | Eixo Técnico / Agenda Associada |
|---|---|---|
| **Ministro da Fazenda** | Luiz Carlos Trabuco | Coordenação macro-financeira, crédito, intermediação bancária e articulação institucional |
| **Secretaria-Executiva** | George Santoro | Gestão fiscal operacional, orçamento e concessões/PPPs em infraestrutura |
| **Tesouro Nacional (STN)** | Felipe Salto | Disciplina fiscal, transparência orçamentária e gestão da dívida pública |
| **Secretaria de Política Econômica (SPE)** | **Samuel Pessôa** (FGV IBRE) | Referência ortodoxa/mainstream: austeridade fiscal plena (além da EC 143: corte de renúncias/subsídios + desindexação/revisão de obrigatórias), estado enxuto (`GND 4` via PPPs), produtividade (PTF), abertura comercial e redução do juro neutro ($r^*$) |
| **Secretaria de Reformas Econômicas (SRE)** | **Laura Carvalho** (USP) | Referência social-desenvolvimentista: preservação/expansão de obras públicas (`GND 4`), transição ecológica, progressividade tributária e proteção da renda da base |
| **Receita Federal / PGFN** | Robinson Barreirinhas / Anelize Almeida | Continuidade operacional da Reforma Tributária (CBS), contencioso e conformidade fiscal |

**Pergunta de pesquisa:**  
> *Partindo do estado real da economia brasileira ao final de 2026, o que se pode esperar — no curto prazo (`2027–2029`), no fim do mandato Lula IV (`2030`) e em 10 anos (`2036`) — de uma **Agenda Liberal-Ortodoxa Pura** (no espírito das propostas de Samuel Pessôa), de um **cenário de travamento político no Congresso** e de uma **Convergência Plural da equipe anunciada**, garantindo **simetria teórica plena** entre o fechamento Pós-Keynesiano (`SFC`) e o Novo-Keynesiano (`NK`)?*

---

## 2. Condições Iniciais (Baseline Fim de 2026) e Fechamentos Teóricos (`v6.2`)

### 2.1. Baseline Macroeconômico Real (Fim de 2026)

- **Dívida Bruta (DBGG):** `83,70%` do PIB (out/2026; alta frente a `78,64%` em dez/2025 → **gatilho da EC 143/2026 aciona já em 2027** nos cenários com aperto fiscal ativo);
- **Política Monetária e Inflação:** Selic `13,75%` a.a., Juro Real ex-post `9,18%` a.a., IPCA `4,63%` (out/2026; `4,82%` preliminar nov/2026);
- **Contas Públicas (RTN 12m out/2026):** Resultado Primário `-0,27%` PIB, Juros Nominais consolidados `8,99%` PIB, Investimento Público Federal (`GND 4`) `0,55%` PIB, Custeio Administrativo `0,55%` PIB (piso histórico operacional `0,51%` PIB);
- **Crédito e Atividade:** Spread Bancário `20,88 p.p.`, Inadimplência `5,10%` (out/2026), FBKF `16,68%` PIB (fechado 2025 usado no motor; `16,22%` 4T até 3T26), Indústria de Transformação/VA `13,81%` (fechado 2025; `13,58%` 4T até 3T26).

### 2.2. Mapeamento dos 4 Cenários e Diferenças Estruturais Entre Escolas (`SFC` vs. `NK`)

| Código | Cenário | `aperto` (% EC 143) | `gnd4` (% PIB) | `ptf` (p.p./ano) | `spread` (p.p.) | `cambio` (%) | Racional Econômico |
|---|---|:---:|:---:|:---:|:---:|:---:|---|
| **L0** | **Inércia (`LC 200` sem reformas)** | `0` | `0,55` | `0,00` | `0,0` | `0` | Continuidade do padrão recente sem reformas adicionais nem ativação da EC 143 |
| **L1** | **Agenda Liberal-Ortodoxa Pura** *(Samuel Pessôa / Marcos Lisboa)* | `100` | `0,60` | `+0,70` | `-4,5` | `0` | Austeridade fiscal plena (corte de renúncias + revisão de vinculações obrigatórias), investimento federal enxuto priorizando PPPs, forte agenda micro de PTF (Reforma Tributária + abertura), queda de spread e câmbio flutuante livre |
| **L2** | **Teste de Estresse: Ortodoxa Travada no Congresso** *("Só Aperto sem PTF")* | `65` | `0,48` | `+0,10` | `-1,0` | `0` | Congresso bloqueia reformas microeconômicas e parte do corte de renúncias; sobra aperto fiscal incompleto com compressão do investimento público |
| **L3** | **Equipe Plural Lula IV em Convergência** *(Trabuco + Salto + Santoro + Pessôa + Laura Carvalho)* | `95` | `1,05` | `+0,65` | `-5,5` | `+2` | Disciplina fiscal + dívida (Salto/Santoro/Pessôa) + CBS/PTF (Barreirinhas/Pessôa) + recomposição de obras estruturantes/transição verde (Laura Carvalho) + agenda bancária/Open Finance mais forte de spread (Trabuco) |

**Mecanismos simétricos que separam as duas escolas (`v6.2`):**
- **Escola Novo-Keynesiana (`NK`):** $\phi_d = 0{,}16$, $\lambda_{\text{infra}} = 0{,}08$, $k = 0{,}80$. Reformas de oferta entregam `100%` da PTF exógena (`ptf_eff_mult = 1,00`), o choque de credibilidade fiscal derruba rapidamente o juro neutro ($r^*$: bônus de `-2,25 p.p.` + primário `-0,55`) e o setor privado compensa o recuo do gasto público (*crowding-in* via juros baixos).
- **Escola Pós-Keynesiana (`SFC`):** $\phi_d = 0{,}03$, $\lambda_{\text{infra}} = 0{,}14$, $k = 1{,}45$, histerese `0,16`. Incorpora três pilares canônicos da literatura heterodoxa e dos nossos Estudos 01–06:
  1. **Lei de Kaldor-Verdoorn (`ptf_eff_mult` endógeno):** sob austeridade severa (`aperto = 100%`) e obras públicas estagnadas (`GND 4 = 0,60%`), reformas puramente de oferta realizam apenas ~`33%–35%` da PTF teórica; quando há obras estruturantes e dinamismo de demanda (`L3` ou `Pacto Híbrido`), a realização sobe para `70%–100%`;
  2. **Resíduo Brasil nos juros (consistente com o Estudo 05):** austeridade fiscal isolada derruba pouco o juro neutro no `SFC` (`cred_r_cut = 0,30`, `prim_bonus = 0,07`); a queda forte dos juros exige redução de spread + produtividade efetiva + coordenação macro;
  3. **Custo real e distributivo da austeridade sem obras (Fatás & Summers):** manter o custeio em `0,35%` PIB com obras baixas e revisão de vinculações sociais cobra *drag* estrutural sobre a demanda agregada e diretamente sobre a renda dos 40% mais pobres (`-0,38%` a.a. sob gatilho).

---

## 3. Resultados Comparados: Curto Prazo (`2029`), Fim de Mandato (`2030`) e Longo Prazo (`2036`)

### 3.1. Tabela Master dos 4 Cenários (`SFC` e `NK`)

| Cenário | Escola | Horizonte | ΔPIB vs. L0 (%) | Cresc. Médio (% a.a.) | DBGG (% PIB) | ΔDBGG vs. L0 (p.p.) | Juro Real (%) | IPCA (%) | FBKF (% PIB) | Custeio (% PIB) | ΔRenda 40% vs. L0 (%) | Gatilho EC 143 Desligou? |
|---|:---:|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **L0: Inércia** | SFC | 2029 (Ano 3) | `0,00` | `1,94` | `98,48` | `0,00` | `6,41` | `3,26` | `16,69` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | SFC | **2030 (Fim Mandato)** | `0,00` | `1,94` | `103,29` | `0,00` | `6,27` | `3,18` | `16,72` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | SFC | 2036 (Ano 10) | `0,00` | `1,94` | `139,34` | `0,00` | `6,83` | `3,23` | `16,69` | `0,53` | `0,00` | N/A |
| **L0: Inércia** | NK | 2029 (Ano 3) | `0,00` | `1,83` | `103,16` | `0,00` | `8,18` | `3,26` | `16,40` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | NK | **2030 (Fim Mandato)** | `0,00` | `1,84` | `110,36` | `0,00` | `8,33` | `3,29` | `16,38` | `0,54` | `0,00` | N/A |
| **L0: Inércia** | NK | 2036 (Ano 10) | `0,00` | `1,79` | `187,43` | `0,00` | `12,03` | `4,76` | `15,70` | `0,53` | `0,00` | N/A |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | 2029 (Ano 3) | **`-0,72`** | `1,69` | `95,50` | `-2,98` | `5,81` | `3,14` | `17,26` | `0,37` | **`-1,73`** | Nunca |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | **2030 (Fim Mandato)** | **`-0,80`** | `1,74` | `97,71` | `-5,58` | `5,44` | `3,04` | `17,53` | `0,36` | **`-2,16`** | Nunca |
| **L1: Ortodoxa Pura (Pessôa)** | SFC | 2036 (Ano 10) | **`+0,47`** | `1,99` | `110,09` | `-29,25` | `5,41` | `3,04` | `17,81` | **`0,35`** | **`-3,14`** | **Não (Comprimido)** |
| **L1: Ortodoxa Pura (Pessôa)** | NK | 2029 (Ano 3) | `+1,20` | `2,23` | `94,03` | `-9,13` | `5,03` | `3,09` | `17,44` | `0,37` | `+0,58` | Em 2031 |
| **L1: Ortodoxa Pura (Pessôa)** | NK | **2030 (Fim Mandato)** | **`+2,18`** | `2,38` | **`93,80`** | `-16,56` | `3,95` | `3,01` | `17,91` | `0,36` | `+1,28` | Em 2031 |
| **L1: Ortodoxa Pura (Pessôa)** | NK | 2036 (Ano 10) | **`+10,28`** | `2,79` | **`83,76`** | `-103,67` | **`2,34`** | `3,15` | `18,68` | **`0,54`** | **`+8,67`** | **Sim (2031)** |
| **L2: Ortodoxa Travada** | SFC | 2029 (Ano 3) | `-1,30` | `1,49` | `97,99` | `-0,49` | `6,27` | `3,19` | `16,73` | `0,35` | `-2,40` | Nunca |
| **L2: Ortodoxa Travada** | SFC | **2030 (Fim Mandato)** | **`-1,76`** | `1,49` | `102,11` | `-1,18` | `6,08` | `3,11` | `16,79` | `0,34` | `-3,21` | Nunca |
| **L2: Ortodoxa Travada** | SFC | 2036 (Ano 10) | **`-3,61`** | `1,57` | `132,53` | `-6,81` | `6,59` | `3,18` | `16,81` | **`0,33`** | **`-7,20`** | **Não (Asfixia)** |
| **L2: Ortodoxa Travada** | NK | 2029 (Ano 3) | `-0,72` | `1,58` | `100,96` | `-2,20` | `7,38` | `3,14` | `16,57` | `0,35` | `-1,88` | Nunca |
| **L2: Ortodoxa Travada** | NK | **2030 (Fim Mandato)** | **`-0,88`** | `1,61` | `106,05` | `-4,31` | `7,17` | `3,15` | `16,65` | `0,34` | `-2,43` | Nunca |
| **L2: Ortodoxa Travada** | NK | 2036 (Ano 10) | **`-1,50`** | `1,64` | `159,14` | `-28,29` | `10,41` | `4,16` | `16,17` | **`0,33`** | **`-5,29`** | **Não (Asfixia)** |
| **L3: Plural Lula IV** | SFC | 2029 (Ano 3) | `+0,81` | `2,21` | `94,47` | `-4,01` | `5,51` | `3,23` | `17,93` | `0,37` | `+0,28` | Não até 2036* |
| **L3: Plural Lula IV** | SFC | **2030 (Fim Mandato)** | **`+1,31`** | `2,27` | `96,00` | `-7,29` | `4,93` | `3,10` | `18,39` | `0,36` | **`+0,68`** | Não até 2036* |
| **L3: Plural Lula IV** | SFC | 2036 (Ano 10) | **`+6,34`** | `2,57` | `100,85` | `-38,49` | `4,52` | `3,05` | `18,89` | **`0,35`** | **`+4,94`** | **Não (Quase estabiliza)** |
| **L3: Plural Lula IV** | NK | 2029 (Ano 3) | `+1,63` | `2,38` | `95,35` | `-7,81` | `5,57` | `3,28` | `17,79` | `0,37` | `+1,21` | Em 2033 |
| **L3: Plural Lula IV** | NK | **2030 (Fim Mandato)** | **`+2,61`** | `2,50` | **`96,20`** | `-14,16` | `4,64` | `3,17` | `18,34` | `0,36` | **`+2,05`** | Em 2033 |
| **L3: Plural Lula IV** | NK | 2036 (Ano 10) | **`+10,87`** | `2,85` | **`94,54`** | `-92,89` | `3,66` | `3,23` | `19,07` | **`0,54`** | **`+10,02`** | **Sim (2033)** |

### 3.2. Foco Obrigatório: A Dinâmica de Curto Prazo (`2027–2030`) na Agenda Samuel Pessôa (`L1`)

| Ano | Escola | Cresc. PIB `L1` (%) | ΔPIB `L1` vs. `L0` (%) | Juro Real `L1` vs. `L0` (%) | DBGG `L1` (%) | ΔRenda 40% vs. `L0` (%) |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **2027** | SFC | `1,55` | **`-0,36`** | `7,49` vs. `7,61` | `88,71` | **`-0,70`** |
| **2027** | NK | `1,84` | **`+0,08`** | `8,25` vs. `8,91` | `89,08` | `-0,10` |
| **2028** | SFC | `1,71` | **`-0,58`** | `6,45` vs. `6,79` | `92,56` | **`-1,26`** |
| **2028** | NK | `2,26` | `+0,49` | `6,63` vs. `8,40` | `92,59` | `+0,11` |
| **2029** | SFC | `1,81` | **`-0,72`** | `5,81` vs. `6,41` | `95,50` | **`-1,73`** |
| **2029** | NK | `2,60` | **`+1,20`** | `5,03` vs. `8,18` | `94,03` | `+0,58` |
| **2030** | SFC | `1,87` | **`-0,80`** | `5,44` vs. `6,27` | `97,71` | **`-2,16`** |
| **2030** | NK | `2,84` | **`+2,18`** | `3,95` vs. `8,33` | `93,80` | **`+1,28`** |

A divergência teórica agora é **simétrica e fiel à realidade do debate brasileiro**:
1. **Na visão Ortodoxa (`NK`), `L1` é um sucesso claro:** o choque fiscal + PTF + spread derrubam o juro real de `9,18%` para `3,95%` já em `2030` e `2,34%` em `2036`, trazem a DBGG de volta a `83,76%` (desligando o gatilho em `2031`) e entregam `+10,28%` de PIB e `+8,67%` na renda dos 40% mais pobres.
2. **Na visão Heterodoxa (`SFC`), `L1` NÃO entrega crescimento sustentável:** durante todo o mandato Lula IV (`2027–2030`), o PIB fica **abaixo da Inércia** (`-0,80%` em 2030) e a renda dos 40% mais pobres cai **`-2,16%`**, encerrando `2036` em **`-3,14%`** com PIB praticamente estagnado (`+0,47%`), juro ainda em `5,41%`, DBGG em `110,09%` e custeio comprimido em `0,35%` PIB.

---

## 4. Decomposição dos 3 Pilares da Agenda Samuel Pessôa (`L0 → P1 → P2 → P3 → L3`)

Valores marginais e acumulados em **`2036` (Ano 10)**:

| Passo / Pilar Adicionado | Escola | ΔPIB Acum. vs. L0 (%) | **Contrib. Marginal PIB (p.p.)** | DBGG 2036 (% PIB) | **Contrib. Marginal DBGG (p.p.)** | Juro Real 2036 (%) | **Contrib. Marginal Renda 40% (p.p.)** | Gatilho Desligou? |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **0. `L0` Inércia** | SFC | `0,00` | `0,00` | `139,34` | `0,00` | `6,83` | `0,00` | N/A |
| **1. + Pilar Fiscal/Credibilidade** (`aperto=100, gnd4=0,60`) | SFC | `-3,28` | **`-3,28`** | `120,93` | **`-18,41`** | `6,14` | **`-6,42`** | Não |
| **2. + Pilar PTF / Tributária** (`+0,70 p.p. PTF`) | SFC | `-1,53` | **`+1,75`** | `116,23` | **`-4,70`** | `5,84` | **`+1,53`** | Não |
| **3. + Pilar Crédito / Spread** (`-4,5 p.p.`) = **`L1` Completo** | SFC | `+0,47` | **`+2,00`** | `110,09` | **`-6,14`** | `5,41` | **`+1,74`** | Não |
| **4. Diferencial Plural `L3`** (`gnd4=1,05, spread=-5,5, cambio=+2`) | SFC | `+6,34` | **`+5,87`** | `100,85` | **`-9,24`** | `4,52` | **`+8,08`** | Não* |
| **0. `L0` Inércia** | NK | `0,00` | `0,00` | `187,43` | `0,00` | `12,03` | `0,00` | N/A |
| **1. + Pilar Fiscal/Credibilidade** (`aperto=100, gnd4=0,60`) | NK | `+0,91` | **`+0,91`** | `111,27` | **`-76,16`** | `5,80` | **`-0,75`** | Não |
| **2. + Pilar PTF / Tributária** (`+0,70 p.p. PTF`) | NK | `+7,23` | **`+6,31`** | `93,16` | **`-18,11`** | `3,45` | **`+6,52`** | **Sim (2032)** |
| **3. + Pilar Crédito / Spread** (`-4,5 p.p.`) = **`L1` Completo** | NK | `+10,28` | **`+3,06`** | `83,76` | **`-9,40`** | `2,34` | **`+2,91`** | **Sim (2031)** |
| **4. Diferencial Plural `L3`** (`gnd4=1,05, spread=-5,5, cambio=+2`) | NK | `+10,87` | **`+0,59`** | `94,54` | **`+10,78`** | `3,66` | **`+1,35`** | **Sim (2033)** |

### Três achados estruturais da decomposição (`v6.2`):
1. **Austeridade isolada (Pilar 1) reduz a dívida, mas corta renda popular em AMBAS as escolas (`-6,42%` SFC / `-0,75%` NK):** no `SFC`, contrai o PIB em `-3,28%`; no `NK`, faz `73%` do ajuste da dívida (`-76,16 p.p.`), mas deixa o PIB quase parado (`+0,91%`) e não desliga o gatilho.
2. **A chave da discordância sobre `L1` está no retorno da PTF sob austeridade:** no `NK`, reformas de oferta entregam **`+6,31 p.p.`** de PIB e `+6,52 p.p.` na renda da base; no `SFC` (Kaldor-Verdoorn), com demanda e obras comprimidas, o ganho cai para apenas **`+1,75 p.p.`** de PIB — insuficiente para compensar o aperto fiscal inicial!
3. **O papel oposto do eixo de Obras Estruturantes da Equipe Plural (`L3`):** no `SFC`, somar obras (`1,05%` PIB) + spread `-5,5 p.p.` é o grande divisor de águas (**`+5,87 p.p.` no PIB, `+8,08 p.p.` na renda dos 40% e até `-9,24 p.p.` de alívio extra na DBGG!**). Já no `NK`, o mesmo bloco soma `+0,59 p.p.` no PIB e `+1,35 p.p.` na renda, mas **eleva a DBGG em `+10,78 p.p.`** (`83,76% → 94,54%`).

---

## 5. Análise de Sensibilidade Monte Carlo (`1.000` Sorteios, `SEED = 202508`)

| Cenário | Escola | ΔPIB 2036 Mediana `[p05 ; p95]` (%) | DBGG 2036 Mediana `[p05 ; p95]` (% PIB) | Juro Real 2036 Mediana `[p05 ; p95]` (%) | `P(DBGG < 100%)` | `P(PIB > L0)` | `P(Gatilho OFF)` | `P(Asfixia 2036)` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **L0: Inércia** | SFC | `0,00` | `142,43` `[135,2 ; 149,7]` | `7,28` `[6,19 ; 8,29]` | `0,0%` | — | `0,0%` | `0,0%` |
| **L0: Inércia** | NK | `0,00` | `187,72` `[173,0 ; 203,0]` | `12,05` `[10,49 ; 13,27]` | `0,0%` | — | `0,0%` | `0,0%` |
| **L1: Ortodoxa Pura** | SFC | **`+0,31`** `[-0,29 ; +0,90]` | `112,22` `[108,0 ; 117,1]` | `5,73` `[5,04 ; 6,54]` | **`0,0%`** | `75,0%` | **`0,0%`** | **`100,0%`** |
| **L1: Ortodoxa Pura** | NK | **`+9,52`** `[+7,61 ; +11,67]` | **`85,16`** `[80,5 ; 91,6]` | `2,47` `[2,20 ; 3,36]` | **`100,0%`** | **`100,0%`** | **`100,0%`** | **`0,0%`** |
| **L2: Travada** | SFC | `-3,62` `[-3,74 ; -3,50]` | `135,44` `[128,9 ; 142,2]` | `7,04` `[5,97 ; 8,05]` | `0,0%` | `0,0%` | `0,0%` | **`100,0%`** |
| **L2: Travada** | NK | `-1,59` `[-1,86 ; -1,32]` | `159,88` `[147,4 ; 173,1]` | `10,45` `[8,92 ; 11,96]` | `0,0%` | `0,0%` | `0,0%` | **`100,0%`** |
| **L3: Plural Lula IV** | SFC | **`+6,04`** `[+4,81 ; +7,17]` | `102,85` `[99,0 ; 107,5]` | `4,79` `[4,26 ; 5,44]` | `11,8%` | **`100,0%`** | `0,0%` | `100,0%` |
| **L3: Plural Lula IV** | NK | **`+10,11`** `[+8,14 ; +12,25]` | **`96,21`** `[89,7 ; 104,4]` | `3,90` `[2,96 ; 5,24]` | `77,3%` | **`100,0%`** | `57,9%` | `47,8%` |

---

## 6. Síntese Anti-Viés: Onde Ortodoxos e Heterodoxos Convergem e Divergem

### Onde as duas escolas CONVERGEM (resultados robustos)
1. **A Inércia (`L0`) é fiscalmente inviável:** a DBGG dispara para `139%–187%` em `2036` (`0%` de chance de ficar abaixo de `100%`).
2. **A agenda ortodoxa *pela metade* (`L2`) é o pior desastre nas duas lentes:** PIB cai `-1,5%` a `-3,6%`, Renda 40% recua `-5,3%` a `-7,2%`, dívida dispara (`132,5%–159,1%`) e há `100%` de risco de asfixia de serviços.
3. **A Equipe Plural em convergência (`L3`) vence `L0` em `100%` dos sorteios Monte Carlo em PIB e Renda 40% sob ambas as escolas** (`+6,3%` a `+10,9%` PIB; `+4,9%` a `+10,0%` Renda 40%), aproximando as duas visões — enquanto o **Pacto Híbrido (Preset 6)** alcança convergência plena inclusive desligando o gatilho (`2032`) nas duas escolas!

### Onde as duas escolas DIVERGEM frontalmente
- **No cenário `L1` (Agenda Liberal-Ortodoxa Pura estilo Samuel Pessôa):** temos o **espelho simétrico perfeito** do `Impulso Desenvolvimentista`:
  - **Visão Ortodoxa (`NK`):** `100%` de chance de estabilizar a DBGG abaixo de `100%` (`83,8%`), desligar o gatilho (`2031`) e entregar `+10,3%` de PIB e `+8,7%` de renda na base;
  - **Visão Heterodoxa (`SFC`):** `0%` de chance de desligar o gatilho, PIB praticamente estagnado (`+0,47%`, negativo durante todo o mandato `2027–2030`), perda de `-3,14%` na renda dos 40% mais pobres e compressão prolongada do custeio (`0,35%`).

---

## 7. Limitações Metodológicas e Arquivos Auditáveis

1. Modelo semi-estrutural anual em paridade exata com `saidas/simulador_web/app.js` (`v6.2`); não modela choques externos abruptos (crise global ou pânico cambial súbito).
2. `L3` pressupõe cooperação produtiva entre SPE (ortodoxa) e SRE (social-desenvolvimentista); sinais contraditórios em público podem elevar $\phi_d$ e empurrar a trajetória para perto de `L2`.
3. **Arquivos auditáveis em `resultados/`:** `estudo08_resumo_cenarios.csv`, `estudo08_trajetorias_2026_2036.csv`, `estudo08_decomposicao_pilares_pessoa.csv`, `estudo08_sensibilidade_mc.csv`, `resultados_estudo08.json`.
