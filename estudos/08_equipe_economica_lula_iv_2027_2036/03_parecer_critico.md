# Parecer Crítico Anti-Viés — Estudo 08: Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa) e Equipe Econômica Plural de Lula IV (`2027–2036`)

**Responsável pela Auditoria:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Objeto Auditado:** `estudos/08_equipe_economica_lula_iv_2027_2036/02_analise_equipe_lula_iv.md`, `scripts/simular_agenda_ortodoxa_lula_iv.py`, resultados CSV/JSON em `resultados/` e integração no Simulador Web v6.1 (`saidas/simulador_web/`).  
**Data do Parecer:** 23/12/2026

---

## 1. Veredito Formal de Auditoria e Checklist do Protocolo

> ### VEREDITO FORMAL: **APROVADO COM RESSALVAS**
>
> O Estudo 08 oferece uma tradução quantitativa transparente, reprodutível e apartidária dos cenários econômicos abertos pelo anúncio da equipe da Fazenda de Lula IV em `23/12/2026`. O script Python reproduz com **paridade bit-a-bit (erro `0,00` até a 2ª casa decimal)** o motor estrutural dual (`SFC` vs. `NK`) da v6 do Simulador Web, acrescenta decomposição marginal dos 3 pilares da agenda ortodoxa (`L0 → P1 → P2 → P3 → L3`) e realiza análise probabilística Monte Carlo com `1.000` sorteios (`SEED = 202508`). Fica **aprovado para publicação no Simulador Web v6.1 e no Artigo 03**, condicionada a divulgação à manutenção explícita das **5 ressalvas técnicas** da Seção 4 (natureza estilizada dos cenários, otimismo implícito na entrega de PTF/spread, risco de atrito político interno em `L3`, ausência de choques externos abruptos e sensibilidade binária do gatilho da EC 143).

### 1.1 Checklist de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério | Status | Evidências Verificadas na Auditoria e Correções Aplicadas |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** | Composição da equipe da Fazenda confirmada factualmente em `23/12/2026` (Luiz Carlos Trabuco, George Santoro, Felipe Salto, Samuel Pessôa, Laura Carvalho, Robinson Barreirinhas e Anelize Almeida). Baseline macroeconômico de fim de 2026 (`DBGG = 83,70%`, `Selic = 13,75%`, `Juro real = 9,18%`, `IPCA = 4,63%`, `Primário RTN = -0,27%`, `Juros nominais = 8,99%`, `GND 4 = 0,55%`, `Custeio = 0,55%`, `Spread = 20,88 p.p.`) 100% aderente às bases auditadas dos Estudos 01–07. |
| **2** | **Simetria respeitada** | **APROVADO** | Os 4 cenários (`L0`, `L1`, `L2`, `L3`) são simulados e reportados simultaneamente sob os fechamentos Pós-Keynesiano (`SFC`) e Novo-Keynesiano (`NK`), expondo tanto o "vale de transição" inicial de `L1` no `SFC` (`2027–2028`) quanto o risco fiscal/gatilho de `L3` frente a `L1`. |
| **3** | **Premissas explícitas** | **APROVADO** *(após correção editorial)* | Todos os 5 vetores de entrada (`aperto`, `gnd4`, `ptf`, `spread`, `cambio`) e as distribuições do Monte Carlo estão explícitos. **Achado corrigido na auditoria:** na primeira versão de `02_analise_equipe_lula_iv.md` (Seção 2.2), o texto listava `phi_d = 0,04 / 0,14` e `k = 1,40 / 0,85`, enquanto o código `simular_agenda_ortodoxa_lula_iv.py` (linhas 51–85) executou corretamente os parâmetros canônicos do motor v6 (`phi_d = 0,03 / 0,16`, `lambda_infra = 0,14 / 0,08`, `k = 1,45 / 0,80`). A discrepância textual foi corrigida imediatamente em `02_analise_equipe_lula_iv.md`, preservando a integridade exata dos números. |
| **4** | **Reprodutibilidade** | **APROVADO** | `simular_agenda_ortodoxa_lula_iv.py` (`SEED = 202508`, `~7,1 s`, 100% offline) gera os 4 CSVs e `resultados_estudo08.json`, integrados automaticamente em `dados_simulador.js` sem `NaN`/`Infinity` e validados por testes unitários em `validar_simulador.js`. |
| **5** | **Limitações declaradas** | **APROVADO** | O relatório reconhece explicitamente o caráter semi-estrutural do modelo, a ausência de choques externos não-lineares, o risco de coordenação política interna em `L3` e a dependência de uma regulamentação limpa da Reforma Tributária (CBS/IBS). |
| **6** | **Trade-offs mapeados** | **APROVADO** | Deixa claro o trade-off central entre **`L1`** (menor dívida: `83,8%–93,2%`, gatilho desligando em `2031–2033`, mas leve freada inicial de renda na base sob `SFC`) e **`L3`** (maior PIB `+9,2%` a `+10,9%` e renda dos 40% `+7,7%` a `+10,0%` já em 2027, mas DBGG `+3,8` a `+10,8 p.p.` maior e maior risco de manter o gatilho da EC 143 ativo). |

---

## 2. A Crítica Ortodoxa Mais Forte (*Steelmanning*)

Sob a ótica de economistas ortodoxos e fiscais de referência (**Samuel Pessôa, Marcos Lisboa, Felipe Salto, Marcos Mendes, Armínio Fraga, Pedro Malan**), o Estudo 08 merece **três contrapontos firmes** que evitam subestimar os riscos fiscais e de coordenação:

1. **O cenário `L3` (Equipe Plural) pode subestimar o custo de sinalização ambígua:**
   - No modelo, `L3` combina `aperto = 95%` com elevação de `GND 4` para `1,05%` PIB e câmbio `+2%`, assumindo que o mercado concede a `L3` praticamente a mesma credibilidade fiscal de `L1` (`aperto = 100%`, `GND 4 = 0,60%`).
   - Na prática de mercados financeiros sob `DBGG = 83,7%` e juros reais acima de `9%`, um crítico ortodoxo argumentaria que **sinais mistos entre uma SPE fiscalista e uma SRE expansionista podem elevar o prêmio de risco ($\phi_d$)** — sobretudo se a elevação de obras públicas ocorrer *antes* de o corte de renúncias tributárias e a revisão de despesas obrigatórias se materializarem no orçamento. O próprio Monte Carlo do Estudo 08 já acende esse sinal amarelo: a chance de a DBGG ficar abaixo de `100%` cai de **`96,3%–100,0%` em `L1`** para **`65,5%–77,3%` em `L3`**, e o risco de o gatilho continuar ligado em 2036 salta para `47,8%` (NK) e `98,5%` (SFC).
2. **A queda da PTF brasileira (`-24%` desde 1990) mostra que o Pilar 1 (Fiscal) é pré-condição para o Pilar 2 (PTF), não um compartimento separado:**
   - Embora a decomposição aditiva separe "Só Fiscal" de "+ PTF/Tributária", na visão ortodoxa de longo prazo não existe ganho sustentado de produtividade de `+0,70 p.p./ano` sob instabilidade fiscal e juros reais de dois dígitos: é a **estabilização da dívida e do juro neutro (`L1`: juro real caindo a `2,34%–4,26%`)** que alonga o horizonte de investimento das empresas privadas e viabiliza concessões, PPPs e alocação eficiente de capital.
3. **O risco político de `L2` reforça a necessidade de atacar vinculações obrigatórias, não de abandonar a âncora:**
   - O fato de `L2` ("Ortodoxa Travada") terminar em asfixia (`custeio 0,33%`, `PIB -1,5%` a `-2,2%`) não prova que o ajuste fiscal é ruim — prova que **empurrar o ajuste para o custeio administrativo enquanto o Congresso preserva privilégios tributários e regras automáticas de crescimento de obrigatórias** é uma receita garantida de paralisia.

---

## 3. A Crítica Heterodoxa / Social-Desenvolvimentista Mais Forte (*Steelmanning*)

Sob a ótica de economistas heterodoxos, pós-keynesianos e estruturalistas (**Laura Carvalho, Esther Dweck, Nelson Barbosa, Luiz Carlos Bresser-Pereira, José Luis Oreiro, Mariana Mazzucato**), os resultados do Estudo 08 oferecem **três críticas contundentes** à agenda liberal-ortodoxa pura (`L1`):

1. **A própria decomposição do Estudo 08 desmonta o mito da "austeridade expansionista" pura:**
   - Quando se isola o **Pilar 1 (Só Fiscal)** em `L1`, o ajuste reduz a dívida, mas **deixa o PIB negativo no SFC (`-0,92%`) e quase estagnado no NK (`+0,91%`) em 10 anos**, enquanto a **renda dos 40% mais pobres cai em AMBAS as escolas (`-2,46%` SFC / `-0,75%` NK)** e o gatilho da EC 143 nunca desliga!
   - Em outras palavras, o sucesso projetado em `L1` (`PIB +7,6%` a `+10,3%`) depende **esmagadoramente de premissas microeconômicas muito ambiciosas** (`+0,70 p.p./ano` de PTF contínua por 10 anos e `-4,5 p.p.` de queda no spread bancário) que o Brasil não entregou nas últimas três décadas.
2. **Manter o investimento público federal (`GND 4`) comprimido em `0,60%` do PIB por mais 10 anos subestima o gargalo físico e a transição verde:**
   - `0,60%` do PIB em obras públicas federais equivale a pouco mais da metade do nível de `2010–2014` (`~1,0%–1,15%`) e mal cobre a depreciação da infraestrutura existente. Na leitura estruturalista, depender quase exclusivamente de concessões e PPPs deixa de fora regiões menos rentáveis, saneamento básico, adaptação climática, educação pública e pesquisa — áreas onde o investimento público exerce efeito *crowding-in* insubstituível sobre o setor privado e a indústria (refletido na vantagem de `L3` em `FBKF ~19,0%` e `Renda 40%` já a partir do Ano 1).
3. **O gatilho binário da EC 143 pode punir desnecessariamente uma estratégia de crescimento saudável (`L3` no `SFC`):**
   - Repare no paradoxo técnico revelado na Seção 3 do relatório: em `L3` sob o fechamento `SFC`, a economia cresce **`+9,17%` acima da Inércia**, a renda dos 40% mais pobres salta **`+7,67%`** e a DBGG praticamente estabiliza (variando apenas `+0,23 p.p./ano` em 2036, em `97,07%` — mais de `42 p.p.` abaixo da Inércia). Ainda assim, porque a regra binária da EC 143 exige queda estrita consecutiva da DBGG para desligar o corte de `-30%` no custeio, o modelo registra asfixia administrativa de `0,35%` em `98,5%` dos sorteios `SFC` — evidenciando a rigidez pró-cíclica de gatilhos vinculados à dívida bruta sob juros altos.

---

## 4. Ressalvas Técnicas Obrigatórias (Para Toda Publicação em `saidas/`)

Toda divulgação pública dos resultados do Estudo 08 (no Simulador Web v6.1, no Portal MBC e no Artigo 03) deve explicitar estas **5 ressalvas técnicas**:

1. **Cenários são arquétipos analíticos, não previsões de comportamento pessoal:** "Agenda estilo Samuel Pessôa (`L1`)" e "Equipe Plural (`L3`)" traduzem em parâmetros transparentes propostas econômicas públicas associadas a essas correntes; políticas reais de 2027–2030 dependerão da negociação cotidiana entre Planalto, Fazenda, Banco Central autônomo e Congresso Nacional.
2. **Magnitude exigente das premissas de PTF (`+0,65` a `+0,70 p.p./ano`) e Spread (`-4,5` a `-5,5 p.p.`):** Reverter uma queda histórica de `-0,83% a.a.` na PTF (`1990–2023`) para um ganho adicional de `+0,70 p.p./ano` exige implementação limpa da Reforma Tributária (CBS/IBS) sem proliferação de exceções setoriais, melhoria de ambiente de negócios e redução real de litígios e custos de intermediação bancária.
3. **Paridade com o motor v6 e simplificação de choques externos:** O modelo é semi-estrutural anual em paridade exata com `saidas/simulador_web/app.js` e não simula choques não-lineares súbitos (crise financeira internacional, recessão severa na China/EUA ou pânico cambial agudo).
4. **Risco de coordenação interna em `L3`:** O cenário `L3` pressupõe cooperação produtiva entre os eixos fiscal (Salto/Santoro/Pessôa), micro/crédito (Trabuco/Barreirinhas) e investimento/transição verde (Laura Carvalho). Divergências públicas prolongadas podem elevar a incerteza e aproximar a trajetória real de `L2` ou `L0`.
5. **Sensibilidade binária do gatilho da EC 143:** No motor v6, o gatilho de corte linear de `-30%` no custeio só desliga após estabilização/queda da DBGG; por isso, pequenas diferenças na inclinação da dívida (como `+0,23 p.p./ano` em `L3/SFC`) produzem grandes saltos na probabilidade binária de asfixia no Monte Carlo — um alerta tanto para a calibragem do modelo quanto para a própria regulamentação da emenda em 2027.

---

**Conclusão do Gate do Agente 3:** Estudo 08 **Aprovado com Ressalvas**, com correção editorial aplicada na Seção 2.2 de `02_analise_equipe_lula_iv.md`, e liberado para publicação no Simulador Web v6.1 e no Artigo 03 (`saidas/artigos/artigo_03_equipe_economica_lula_iv_2027_2036.md`).
