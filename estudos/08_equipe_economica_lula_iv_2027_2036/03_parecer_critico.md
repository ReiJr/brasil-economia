# Parecer Crítico Anti-Viés — Estudo 08: Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa) e Equipe Econômica Plural de Lula IV (`2027–2036`)

**Responsável pela Auditoria:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Objeto Auditado:** `estudos/08_equipe_economica_lula_iv_2027_2036/02_analise_equipe_lula_iv.md`, `scripts/simular_agenda_ortodoxa_lula_iv.py`, resultados CSV/JSON em `resultados/` e integração no Simulador Web `v6.2` (`saidas/simulador_web/`).  
**Data do Parecer:** 23/12/2026 *(Revisão de Simetria Teórica `v6.2`)*

---

## 1. Veredito Formal de Auditoria e Checklist do Protocolo

> ### VEREDITO FORMAL: **APROVADO COM RESSALVAS** *(após correção de simetria teórica `v6.2`)*
>
> A primeira versão (`v6.1`) apresentava um **viés oculto pró-oferta no fechamento Heterodoxo (`SFC`)**: ao aplicar `100%` da PTF exógena e um bônus elevado de credibilidade fiscal (`-0,85 p.p.`) também no `SFC`, o motor classificava a agenda liberal-ortodoxa pura (`L1` — austeridade fiscal plena + obras baixas em `0,60%` PIB) como *"Convergência Sustentável"* em ambas as escolas (`+7,6%` PIB no `SFC`), criando assimetria frente ao *Impulso Desenvolvimentista* (corretamente classificado como dividido).
>
> A **recalibração `v6.2`** corrigiu integralmente essa assimetria incorporando três mecanismos canônicos da macroeconomia Pós-Keynesiana/Estruturalista no `SFC` (mantendo o `NK` intacto): **(i) Lei de Kaldor-Verdoorn** (`ptf_eff_mult` endógeno à demanda/obras), **(ii) Resíduo Brasil nos juros** (consistente com o Estudo 05) e **(iii) custo real/distributivo da austeridade sem obras**. Agora, `L1` reflete com fidelidade o debate econômico real (`NK: +10,3% PIB, DBGG 83,8%, OFF 2031` vs. `SFC: +0,5% PIB, Renda 40% -3,1%, custeio 0,35%`), enquanto o **Pacto Híbrido** permanece como convergência sustentável verdadeira (`2032` em ambas as escolas).

### 1.1 Checklist de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério | Status | Evidências Verificadas na Auditoria e Correções Aplicadas |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** | Composição da Fazenda confirmada em `23/12/2026` (Luiz Carlos Trabuco, George Santoro, Felipe Salto, Samuel Pessôa, Laura Carvalho, Robinson Barreirinhas e Anelize Almeida). Baseline fim de 2026 (`DBGG = 83,70%`, `Selic = 13,75%`, `Juro real = 9,18%`, `IPCA = 4,63%`, `Primário RTN = -0,27%`, `Juros nominais = 8,99%`, `GND 4 = 0,55%`, `Custeio = 0,55%`, `Spread = 20,88 p.p.`) 100% aderente às bases dos Estudos 01–07. |
| **2** | **Simetria respeitada** | **APROVADO** *(corrigido na `v6.2`)* | Simetria espelhada completa: no `Impulso Desenvolvimentista` o `SFC` é otimista e o `NK` alerta; na `Agenda Samuel Pessôa (L1)` o `NK` é otimista (`+10,3%` PIB, `83,8%` DBGG) e o `SFC` alerta (`+0,5%` PIB, `-3,1%` Renda 40%, custeio `0,35%`). |
| **3** | **Premissas explícitas** | **APROVADO** | Todos os parâmetros `SCHOOL_DEFAULTS`, a equação Kaldor-Verdoorn (`ptf_eff_mult`), o canal de juros (`cred_r_cut`), os vetores de entrada dos 4 cenários e o Monte Carlo (`1.000` sorteios) estão explícitos e idênticos entre Python e JS. |
| **4** | **Reprodutibilidade** | **APROVADO** | `simular_agenda_ortodoxa_lula_iv.py` (`SEED = 202508`, `~0,8 s` em Python) gera os 4 CSVs e `resultados_estudo08.json` em paridade bit-a-bit com `app.js` `v6.2`, validado por `validar_simulador.js` (`0` falhas). |
| **5** | **Limitações declaradas** | **APROVADO** | Reconhece caráter semi-estrutural do motor, ausência de choques externos súbitos, dependência da regulamentação limpa da CBS/IBS e risco político de coordenação interna em `L3`. |
| **6** | **Trade-offs mapeados** | **APROVADO** | Expõe claramente o contraste entre **`L1`** (máxima credibilidade fiscal no `NK`, alto risco de estagnação/perda social no `SFC`), **`L2`** (pior cenário nas duas lentes) e **`L3`** (ambas positivas em PIB/renda, mas com trade-off fiscal de `+10,8 p.p.` na DBGG sob o `NK` vs. `-9,2 p.p.` de alívio via crescimento sob o `SFC`). |

---

## 2. A Crítica Ortodoxa Mais Forte (*Steelmanning*)

Sob a ótica de economistas ortodoxos e fiscais de referência (**Samuel Pessôa, Marcos Lisboa, Felipe Salto, Marcos Mendes, Armínio Fraga**):

1. **O `SFC` `v6.2` pode ser excessivamente cético quanto à Reforma Tributária (`PTF`) e ao investimento privado via PPPs:**
   - Penalizar em ~65% o ganho de produtividade da Reforma Tributária (CBS/IBS) apenas porque o investimento público federal (`GND 4`) fica em `0,60%` do PIB pressupõe que o setor privado e concessões/PPPs não conseguem liderar a produtividade sem expansão fiscal estatal — uma hipótese forte que a tradição ortodoxa contesta diretamente.
2. **A margem de segurança fiscal de `L1` (`83,8%` DBGG no `NK`, `100%` de chance de `<100%`) faz diferença crítica no primeiro choque externo:**
   - Em `L3` (Equipe Plural), mesmo no fechamento otimista `NK`, elevar `GND 4` para `1,05%` sem compensação integral eleva a DBGG em `+10,8 p.p.` (`94,5%` vs. `83,8%`) e reduz a probabilidade de ficar abaixo de `100%` para `77,3%`. Se houver ruído de comunicação entre SPE e SRE, o mercado pode cobrar prêmio de risco maior ($\phi_d$) e aproximar o país de `L2`.
3. **O desastre de `L2` (`-1,5%` a `-3,6%` PIB, asfixia `100%`) prova que o problema não é o ajuste fiscal, mas o bloqueio corporativo no Congresso** que protege renúncias tributárias e distorções enquanto empurra cortes para o custeio administrativo.

---

## 3. A Crítica Heterodoxa / Social-Desenvolvimentista Mais Forte (*Steelmanning*)

Sob a ótica de economistas heterodoxos e estruturalistas (**Laura Carvalho, Esther Dweck, Nelson Barbosa, Luiz Carlos Bresser-Pereira, José Luis Oreiro**):

1. **A revisão `v6.2` confirma por que austeridade dura sem investimento público (`L1`) raramente entrega "crescimento sustentável" no Brasil real:**
   - Como demonstraram o Estudo 03 (Brasil `2015–2019` e Reino Unido `2010–2016`) e o Estudo 05 ("Resíduo Brasil"), cortar gastos e comprimir a máquina pública (`0,35%` PIB) com `GND 4` travado em `0,60%` **não** faz o juro cair automaticamente para `2,3%` nem faz a PTF disparar sozinha: na lente `SFC`, o resultado é **PIB negativo durante todo o mandato Lula IV (`-0,80%` em `2030`)**, **perda de `-3,14%` na renda dos 40% mais pobres em 10 anos** e estagnação da atividade (`+0,47%` em `2036`).
2. **A decomposição mostra o poder do eixo de Obras Estruturantes / Transição Verde (`L3`):**
   - Na lente `SFC`, somar a agenda de obras (`1,05%` PIB) e queda mais forte de spread (`-5,5 p.p.`) adiciona **`+5,87 p.p.` no PIB**, **`+8,08 p.p.` na renda dos 40% mais pobres** e **ainda reduz a DBGG em `-9,24 p.p.` (`110,1% → 100,9%`)** pelo denominador — ilustrando a tese de que crescimento puxado por infraestrutura produtiva ajuda a pagar a própria conta.
3. **O gatilho binário da EC 143 continua sendo uma camisa de força pró-cíclica:**
   - Mesmo em `L3` sob o `SFC` (crescendo `+6,34%` e derrubando a DBGG em `-38,5 p.p.` frente à inércia), a trava rígida mantém o custeio comprimido em `0,35%` até que a dívida registre queda estrita consecutiva — reforçando a urgência de aperfeiçoar a regulamentação da emenda em 2027 para proteger serviços essenciais.

---

## 4. Ressalvas Técnicas Obrigatórias (Para Toda Publicação em `saidas/`)

1. **Cenários são arquétipos analíticos, não previsões pessoais:** `L1`, `L2` e `L3` traduzem em parâmetros transparentes propostas econômicas públicas; os resultados reais de `2027–2030` dependerão de Congresso, BCB autônomo e ambiente externo.
2. **Sensibilidade estrutural às premissas teóricas (`SFC` vs. `NK`):** A enorme distância de quase `10 p.p.` no PIB em `L1` (`+0,5%` vs. `+10,3%`) não é "erro de conta" — é a medida exata do quanto o debate macroeconômico brasileiro depende de três hipóteses disputadas empiricamente (elasticidade da PTF sob austeridade, velocidade de queda de $r^*$ e efeito *crowding-in* de `GND 4`).
3. **Magnitude exigente de PTF (`+0,65` a `+0,70 p.p./ano`) e Spread (`-4,5` a `-5,5 p.p.`):** Reverter três décadas de queda da PTF exige Reforma Tributária limpa sem enxurrada de exceções no Congresso.
4. **Ausência de choques externos não-lineares:** O motor anual v6.2 não simula recessão global abrupta ou pânico cambial agudo.
5. **Risco de coordenação interna em `L3`:** A síntese entre SPE e SRE exige governança clara para que obras extras venham acompanhadas de corte efetivo de renúncias tributárias e modelagem técnica de PPPs.

---

**Conclusão do Gate do Agente 3:** Estudo 08 (`v6.2`) **Aprovado com Ressalvas**, com simetria teórica plenamente restaurada entre `SFC` e `NK`, liberado para o Simulador Web v6.2, Portal MBC e Artigo 03.
