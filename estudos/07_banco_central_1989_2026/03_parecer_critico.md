# Parecer Crítico Anti-Viés — Estudo 07: Banco Central do Brasil (`1989–2026`) e o Futuro dos Bancos Centrais

**Responsável pela Auditoria:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Objeto Auditado:** `estudos/07_banco_central_1989_2026/01_curadoria_banco_central.md`, `02_analise_banco_central.md` e tabelas auditáveis em `resultados/` (`bloco1_scorecard_8fases.csv`, `bloco2_taylor_estimacoes.csv`, `bloco2_maiores_desvios_taylor.csv`, `bloco3_anatomia_5episodios.csv`, `bloco4_simulacao_4modelos_bc_2036.csv`).  
**Data do Parecer:** 21/12/2026  

---

## 1. Veredito Formal de Auditoria e Checklist do Protocolo

> ### VEREDITO FORMAL: **APROVADO COM RESSALVAS**
>
> O Estudo 07 alcança um padrão exemplar de neutralidade institucional, rigor econométrico e rastreabilidade estatística ao avaliar 38 anos de atuação do Banco Central do Brasil (`1989–2026`) e o estado da arte internacional sobre o futuro dos bancos centrais. Cumpre integralmente os seis critérios do `PROTOCOLO_METODOLOGICO.md` e fica **aprovado para publicação em `saidas/`**, desde que incorpore explicitamente as **ressalvas técnicas** da Seção 4 (instrumento fraco para câmbio no 2SLS, amostras curtas por gestão, escopo restrito da série `BCB 1839` e dependência fiscal embutida no modelo integrado `BC-4`).

### 1.1 Checklist de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério | Status | Evidências Verificadas na Auditoria e Ressalvas Pontuais |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** *(c/ notas menores)* | 14/14 séries BCB SGS novas + base Fases 1–2/Focus integradas sem erro (`n = 28` anos de metas CMN `BCB 13521` com erro `0,000000 p.p.`; regra oficial de arredondamento de `2011 = 6,50%` respeitada; rastreamento exato da Meta Contínua `2025–2026`). *Notas menores auditadas nos CSVs:* (i) em `bloco1_scorecard_8fases.csv`, a linha `F2_PlanoReal_PROER` exibe `meta_centro = 8,0` devido aos meses `jan–fev/1999`, o que foi corretamente omitido (`—`) na Tabela do relatório; (ii) em `bloco3_anatomia_5episodios.csv`, o texto descritivo de `EP1` menciona `"21,6% a.a."` enquanto o valor numérico exato calculado na coluna e reportado corretamente no relatório é **`20,65%`**. |
| **2** | **Simetria respeitada** | **APROVADO** | Mapeia simetricamente as 4 grandes escolas mundiais (Novo-Keynesiana/FIT, Mandato Dual/FAIT, Macroprudencial/BIS e Heterodoxa/Desenvolvimentista), analisa os 5 episódios controvertidos com leituras ortodoxa e heterodoxa pareadas e testa os 4 arquétipos de BC (`BC-1` a `BC-4`) sob ambos os fechamentos (`SFC` vs. `NK`). |
| **3** | **Premissas explícitas** | **APROVADO** *(c/ ressalva)* | Especificações OLS-HAC, Hamilton (2018), IV/2SLS-HAC, Método Delta para parâmetros de longo prazo e parâmetros dos 4 modelos `2027–2036` estão declarados. *Ressalva auditada em `bloco4_simulacao_4modelos_bc_2036.csv`:* o cenário vencedor `BC-4` assume simultaneamente melhora fiscal de `+1,2` a `+1,3 p.p.` no primário (`+0,91%–0,92%` PIB vs. `-0,32% / -0,39%` no `BC-1`) e redução estrutural de `-6 p.p.` no spread — ou seja, sua superioridade depende de **coordenação institucional real fora do controle exclusivo do BCB**. |
| **4** | **Reprodutibilidade** | **APROVADO** | Script offline versionado (`rodar_estudo_banco_central.py`, `SEED = 202507`, `616,4 ms`) regenera os 7 CSVs e o JSON; todos os números reportados no texto batem exatamente com os 5 CSVs-chave auditados. |
| **5** | **Limitações declaradas** | **APROVADO** | Declara abertamente instrumento fraco no câmbio ($F_e = 4,1$), baixa amostra em subperíodos (`T = 22–23` e `7` trimestres em Galípolo), limitação do `BCB 1839` e caráter determinístico/contrafactual da simulação de 10 anos. |
| **6** | **Trade-offs mapeados** | **APROVADO** | Expõe explicitamente o dilema entre credibilidade anti-inflacionária e custo real/fiscal (inadimplência `5,10%`, juros `8,99%` PIB), além da divergência radical no `BC-3` (`+7,79 p.p.` PIB no SFC vs. `IPCA 15,65%` e `-6,36%` nos 40% mais pobres no NK). |

---

## 2. A Crítica Ortodoxa Mais Forte (*Steelmanning*)

Sob a ótica de economistas ortodoxos/mainstream de referência em política monetária (**John Taylor, Michael Woodford, Frederic Mishkin, Armínio Fraga, Ilan Goldfajn, Afonso Bevilaqua, Samuel Pessôa**), o Estudo 07 merece **três contrapontos firmes** para impedir interpretações complacentes com a inflação ou excessivamente otimistas quanto a mandatos múltiplos:

1. **O endurecimento de $\hat{\phi}_\pi$ pós-2016 e a postura de Galípolo (`2025–2026`) são respostas racionais à desancoragem e ao risco fiscal, não "excesso ideológico":**
   - A própria tabela de dados mostra o cenário enfrentado pelo Copom em `2025–2026`: **expectativas Focus desancoradas em `+1,54 p.p.` acima da meta** (chegando a **`5,47%` em dez/2026** para meta de `3,0%`), **inflação de Serviços persistente em `5,83%`**, desemprego no piso histórico (`5,1%`) e **DBGG saltando para `83,70%` do PIB** (risco crescente de dominância fiscal à la Blanchard 2004).
   - Em um país com memória hiperinflacionária e rigidez orçamentária, manter a Selic `+1,19 p.p.` acima da regra histórica média (`14,46%` vs. `13,27%`) e dar peso dominante à reancoragem das expectativas ($\theta_\pi = 1,39\text{–}1,48^{***}$) é justamente o que evita o retorno da espiral inflacionária — e a queda aparente de $\phi_y$ pós-2016 reflete o fato de o Copom perceber que a economia rodava acima ou perto do produto potencial com expectativas já desancoradas, exigindo prioridade absoluta à âncora nominal.
2. **O "desvio negativo" de Goldfajn (`-1,82 p.p.`) foi ganho virtuoso de credibilidade — e o fracasso de Tombini (`2011–16`) e do `BC-3` confirma o Princípio de Taylor:**
   - Embora a tabela da Regra de Taylor dinâmica classifique a gestão Ilan Goldfajn com desvio médio de `-1,82 p.p.` (`Selic 9,95%` vs. `11,77%`), o contexto dos dados mostra que não houve frouxidão monetária: sob Goldfajn, o **desvio do Focus foi negativo (`-0,10 p.p.`)** e o desvio do IPCA à meta foi virtualmente zero (**`+0,04 p.p.`**), refletindo queda do juro neutro implícito ($r^*$ caindo de `7,22%` em `S1` para `2,58%` em `S3`) graças à reancoragem crível + Teto de Gastos de 2016.
   - Em total contraste, quando o Copom violou a âncora em `2011–2014` (`S2`: único subperíodo onde $\hat{\theta}_\pi$ perdeu significância e $\hat{\rho} = 1,095$ explodiu; **7 dos 10 trimestres mais frouxos da história** — até `-5,00 p.p.` em `2013Q2` — com Serviços a `8,56%`), o resultado foi `IPCA 10,67%` e recessão severa. A simulação do **`BC-3` (Desenvolvimentista)** no fechamento Novo-Keynesiano reproduz exatamente essa lição: violar $\phi_\pi > 1$ dispara o IPCA para **`15,65%`**, força a Selic a `19,20%` e **empobrece os 40% mais pobres em `-6,36%`** via imposto inflacionário (e até no fechamento SFC, a inflação de `7,82%` faz os 40% mais pobres ganharem *menos* do que no `BC-1`!).
3. **O alerta de "sem almoço grátis" sobre o cenário vencedor `BC-4`:**
   - Na tabela do Bloco 4, o `BC-4` (Banco Central Integrado) parece resolver tudo de uma vez (`PIB +30,8%–31,3%`, `DBGG 83,5%–90,1%`, `Spread 13,8 p.p.`, `Inadimplência 2,1%–2,2%`). Um crítico ortodoxo apontaria imediatamente que o `BC-4` **embute uma reversão fiscal de `+1,2` a `+1,3 p.p.` do PIB no resultado primário (`+0,91%–0,92%` vs. `-0,35%`)** que está inteiramente nas mãos do Executivo e do Congresso, não do Banco Central! Se o Congresso expandir despesas obrigatórias, Pix, Open Finance e regulação macroprudencial não impedem a alta do juro neutro nem substituem a consolidação fiscal.

---

## 3. A Crítica Heterodoxa / Estruturalista Mais Forte (*Steelmanning*)

Sob a ótica de economistas heterodoxos, pós-keynesianos e críticos internacionais do modelo estreito de metas (**Joseph Stiglitz, Gerald Epstein, Claudio Borio/BIS, André Lara Resende, Luiz Carlos Bresser-Pereira, Olivier Blanchard [revisão pós-2010]**), os próprios resultados econométricos do Estudo 07 fornecem **três críticas contundentes** à condução monetária brasileira recente:

1. **O achado mais grave do Bloco 2: na Era da Autonomia (`LC 179/2021`), o peso do BCB sobre emprego e produto ($\phi_y$) caiu a ZERO — contrariando a própria lei!**
   - A Lei Complementar `179/2021`, que instituiu a autonomia formal do BCB, determina como objetivo fundamental a estabilidade de preços, mas estabelece expressamente como objetivos secundários **suavizar as flutuações do nível de atividade econômica e fomentar o pleno emprego**.
   - Contudo, a Regra de Taylor estimada no Estudo 07 prova que, enquanto o BCB pré-2016 dava peso estatisticamente significativo ao hiato do produto (`S1`: $\theta_y = 0,368^{***}, \phi_y = 1,83^*$; `S2`: $\theta_y = 0,233^{**}$), **desde `2016Q3` (`S3`: $\theta_y = 0,016, p=0,716$) e na Era da Autonomia (`S4`: $\theta_y = -0,189, p=0,426$) o peso do emprego/atividade colapsou para zero estatístico**, ao mesmo tempo em que o peso de curto prazo sobre o Boletim Focus quase dobrou ($\theta_\pi: 0,83 \to 1,39\text{–}1,48^{***}$)! Em termos práticos, o Copom passou a operar de fato como um "inflation nutter" (no termo clássico de Mervyn King) ultrassensível às expectativas do próprio mercado financeiro.
2. **O custo real e fiscal explosivo de usar a Selic como único martelo em `2023–2026`:**
   - Os dados da Fase 8 (`2025–2026`) mostram o limite físico da política monetária isolada: manter juro real ex-ante de **`9,41%`** (Selic a `15,0%` e depois `13,75%`) levou a **inadimplência total ao recorde histórico da série (`5,10%` em out/2026**, com `6,13%` na Pessoa Física e `6,70%` no crédito livre), manteve o **spread bancário em `20,88 p.p.`** e explodiu a **conta de juros públicos para `8,99%` do PIB**!
   - Isso cria a armadilha circular apontada por Lara Resende (2017) e comprovada no Estudo 05: a Selic extrema faz a DBGG subir (`71,4% → 83,7%`) → a alta da DBGG assusta o Boletim Focus (`5,47%` em dez/2026) → o Copom olha para o Focus desancorado e mantém a Selic acima de `13,75%` — estrangulando o investimento (`FBKF 16,22%`) sem atacar a origem dos choques de oferta, câmbio e serviços!
3. **A calibragem da meta de `3,0%` e o horizonte estreito frente à literatura contemporânea:**
   - Como argumentaram Blanchard, Dell'Ariccia & Mauro (FMI, 2010) e críticos brasileiros, fixar uma meta pontual de **`3,0%`** no Brasil — abaixo da própria mediana histórica pós-1999 (`4,6%–5,5%`) e abaixo de emergentes pares comparáveis como **África do Sul (`4,5%`)** ou **Índia (`4,0%`)** — em uma economia ainda parcialmente indexada e sujeita a choques climáticos de alimentos/energia eleva desnecessariamente a taxa de sacrifício. A própria simulação do Bloco 4 mostra que, mesmo sem mexer no spread, um **Mandato Dual Flexível com meta de `3,5%` (`BC-2`)** entrega mais PIB, menos dívida (`-1,1` a `-3,2 p.p.`) e menor inadimplência do que o **`BC-1` Hawkish de `3,0%`** em **ambas as escolas**! E a literatura de fronteira (BIS/Borio, Epstein, NGFS) reforça que bancos centrais modernos precisam coordenar juros com ferramentas macroprudenciais, crédito produtivo e gestão de riscos climáticos, em vez de descarregar todo o ajuste sobre a taxa básica.

---

## 4. Ressalvas Técnicas Obrigatórias (Para Toda Publicação em `saidas/`)

Toda comunicação pública derivada do Estudo 07 deve explicitar estas **5 ressalvas técnicas**:

1. **Instrumento fraco para câmbio no 2SLS (`F_e = 4,1 < 10`):** Nas estimações IV/2SLS (`M4`/`M5`), os instrumentos são fortes para expectativas Focus ($F_\pi = 40,5\text{–}42,6$) e válidos para o hiato do produto ($F_y = 11,2$), mas fracos para variações cambiais ($F_e = 4,1$, pelo comportamento próximo a *random walk* do câmbio). Portanto, a inferência causal sólida da Regra de Taylor recai sobre $\phi_\pi$ e $\phi_y$, não sobre $\phi_e$.
2. **Amostras curtas por gestão/subperíodo:** Os recortes de `Tombini` (`T = 22`), `Autonomia LC 179` (`T = 23`) e, sobretudo, a janela de desvio dinâmico da gestão `Galípolo` (`7` trimestres: `2025Q1–2026Q3`) possuem poucos graus de liberdade; avaliações sobre `2025–2026` refletem um ciclo monetário ainda em curso (com dados de 2026 parciais até out–dez/2026).
3. **Escopo exato da série `BCB 1839` (Compromissadas M3):** Os `R$ 161,2 bi` (`1,19%` PIB) em out/2026 referem-se apenas às compromissadas em poder do **público não-financeiro** (M3/M4), e **não** ao estoque total de operações compromissadas de enxugamento de liquidez com bancos (que integra a DBGG `BCB 13762`).
4. **Natureza determinística e condicional da simulação `2027–2036` (`Bloco 4`):** Os quatro modelos (`BC-1` a `BC-4`) não incluem choques estocásticos exógenos futuros (pandemias, choques de commodities ou crises globais) e servem para **comparar arquiteturas institucionais sob premissas declaradas** — lembrando que o excelente resultado do `BC-4` depende de **coordenação fiscal real (`primário +0,9%` PIB)** e **reformas microeconômicas de spread (`-6 p.p.`)**, e não apenas de boa vontade da diretoria do BCB.
5. **Distinção entre função de reação estimada e "erro" normativo:** Um desvio positivo ou negativo frente à Regra de Taylor média (`2002–2026`) mede objetivamente se o Copom foi *mais duro ou mais frouxo que o seu próprio padrão histórico médio* — mas julgar se aquele desvio foi "acerto" ou "erro" exige sempre analisar o contexto (ex.: queda do juro neutro sob Goldfajn vs. desancoragem de serviços sob Tombini vs. risco fiscal sob Galípolo).

---

**Conclusão do Gate do Agente 3:** Estudo 07 **Aprovado com Ressalvas** e liberado para síntese pública em `saidas/07_banco_central_brasil_1989_2026.md`.
