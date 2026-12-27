# Brasil Economia — Simulador Web Interativo Aberto (v6.1 · Jornada Guiada & Estudo 08 Lula IV)

Aplicação web estática, aberta e 100% autocontida (zero CDNs, zero backend, zero rastreadores) para divulgação acessível de dados econômicos oficiais do Brasil (`1989–2026*`) e comparações internacionais (`1990–2025`), com simulação interativa de política econômica (`2027–2036`) sob duas escolas rivais (**Pós-Keynesiana / SFC** vs. **Novo-Keynesiana / BCB**).

---

## Novidades da v6.1 / v6.2 (Estudo 08 — Nova Equipe Econômica Lula IV · Simetria Teórica `SFC` vs. `NK`)

- **Correção de simetria teórica no fechamento Heterodoxo (`SFC`, `v6.2`):** incorpora a **Lei de Kaldor-Verdoorn** (reformas puras de oferta sob austeridade severa sem obras públicas realizam menos PTF), o **Resíduo Brasil nos juros** (consistente com o Estudo 05) e o custo real/distributivo da compressão de serviços/vinculações sem obras — tornando a **Agenda Samuel Pessôa (`L1`)** o espelho simétrico exato do **Impulso Desenvolvimentista** (Ortodoxa otimista vs. Heterodoxa cética), enquanto o **Pacto Híbrido (6)** preserva convergência sustentável plena nas duas escolas.

- **3 novos cenários na Aba 2 (total de 9 planos prontos — 6 clássicos + 3 Lula IV):**
  - `7. Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa)` (`L1`: entrega fiscal plena, `GND 4 = 0,60%`, `PTF = +0,70 p.p.`, `spread = -4,5 p.p.`);
  - `8. Ortodoxa Travada no Congresso (Só Aperto)` (`L2`: teste de estresse político com aperto incompleto `65%` e reformas micro bloqueadas);
  - `9. Equipe Plural Lula IV (Convergência)` (`L3`: síntese Trabuco + Santoro + Salto + Pessôa + Laura Carvalho + Barreirinhas).
- **Bloco dedicado Raio-X da Nova Equipe Econômica (`#sim-lula4-xray`) na Aba 2:**
  - Painel dos 6 nomes confirmados em `23/12/2026` e seus respectivos focos;
  - Gráfico SVG interativo de **Decomposição Marginal dos 3 Pilares** (`Ganho no PIB` | `Renda 40% Pobres` | `Alívio na Dívida`) comprovando que o fiscal derruba a dívida enquanto PTF/Tributária e queda de spread entregam o crescimento e a renda;
  - **Comparador de 3 Horizontes (`2029 · 2030 · 2036`)** com botão em 1 clique para carregar cada cenário no simulador;
  - **Tabela Monte Carlo (`1.000 sorteios`, `SEED = 202508`)** no Modo Técnico + exportação direta em CSV.

## Novidades da v6 (Redesign UI/UX + Calibração Refinada)

- **Nova Jornada Fluida na Aba 2 (Simulador Interativo `2027–2036`):**
  - **2 portas de entrada acionáveis no topo:** **`Fazer Teste de Perfil (30s)`** (abre a gaveta do Mini-Quiz apartidário inline no topo da aba) e **`Escolher um Plano Pronto ↓`**;
  - **Barra de Lente Econômica visível na Visão Cidadã e no Modo Técnico:** alterne em 1 clique entre `Visão Heterodoxa`, `Visão Ortodoxa` e `Comparar os 2 Lados` (sincronizada com o Modo Técnico);
  - **Banner Contextual de Perfil:** ao aplicar o resultado do Quiz, ajusta o plano + a lente correspondente e oferece botões rápidos para testar o contraditório (*Ver pela visão oposta*, *Comparar os 2 lados* e *Testar plano oposto*);
  - **Veredito acima da dobra + 6 KPI Cards limpos:** 1 número protagonista na lente única ou **2 mini-colunas rotuladas** no modo Comparar (zero médias artificiais ou strings apertadas), com semáforo de 3 estados para a Máquina Pública (`Protegida` / `Aperto Moderado` / `Risco de Asfixia`);
  - **1 Gráfico Principal Largo (`760×320`) com 4 Abas (`Dívida Pública` | `Crescimento do PIB` | `Renda dos 40%` | `Juros & Inflação`):** máximo de 3 curvas, área sombreada sutil de divergência entre escolas e **rótulos diretos no ponto final (`2036`) com anti-colisão vertical**;
  - **Correções matemáticas de calibração:** custeio administrativo protegido (`0,53%–0,59%` PIB) em cenários sem gatilho EC 143 (eliminando falsos alertas de asfixia no Impulso Desenvolvimentista e na Inércia) e canal realista de desancoragem inflacionária sob déficit/dívida elevada no fechamento Ortodoxo (`NK`).
- **Consistência visual em todas as 9 abas:** mini-colunas limpas nos comparadores das Abas 4 e 5, rótulos diretos nos gráficos de linha prioritários e tradução automática de termos ao alternar **`Visão Cidadã ↔ Modo Técnico`**.

---

## Estrutura de Navegação (Sidebar Lateral Fixa + 9 Abas)

1. **O Brasil em Números (`1989–2026*`)** — 5 nós estruturais e 4 gráficos essenciais.
2. **Simulador Interativo (`2027–2036`)** — Teste de Perfil no topo, Lente Econômica visível, 9 planos explicados (incluindo os 3 cenários da Equipe Lula IV / Estudo 08), veredito acima da dobra, KPIs limpos, gráfico largo com 4 abas, Arena dos 2 Lados e Raio-X de 3 Pilares + Monte Carlo.
3. **Superávit/Déficit vs. Juros (`Estudo 05`)** — dispersão de 16 países, decomposição do **"Resíduo Brasil" (`+3,29` a `+4,08 p.p.`)** e efeito bumerangue dos juros.
4. **Produtividade, Poupança & SM (`Estudo 06`)** — *Growth Accounting*, *Shift-Share*, Poupança Pública vs. Privada e comparador das 5 regras de Salário Mínimo.
5. **Banco Central (`1989–2026`, `Estudo 07`)** — Metas CMN vs. IPCA, Selic vs. Regra de Taylor Dinâmica (`2002–2026`), Reservas, 5 Episódios e 4 Modelos de BC (`2027–2036`).
6. **Brasil vs. Mundo & O "Pós" da Austeridade (`Estudos 02 e 03`)** — corrida da convergência (`1990–2024`) e 14 episódios históricos de austeridade.
7. **A Década dos Tetos (`2016–2026`, `Estudo 04`)** — regimes reais + contrafactuais da EC 95 rígida e PEC da Transição vs. LC 200.
8. **Glossário Econômico (`52 termos`)** — busca instantânea, filtros por 5 categorias e links clicáveis `(?)`, incluindo **MMT**, **Balanços Setoriais (Wynne Godley)**, **Moeda Endógena**, **Finance vs. Funding**, **Supermultiplicador Sraffiano** e **Hierarquia Monetária** (`Estudo 09`).
9. **Metodologia, Fontes e Limitações** — guia das duas escolas, equações formais (Modo Técnico), críticas ortodoxa e heterodoxa (Agente 3) e central de downloads CSV/JSON.

---

## Como Abrir, Validar e Recompilar

- **Localmente:** abra `index.html` em qualquer navegador moderno (100% offline).
- **Validar Simulador Web + Testes Unitários dos 9 Presets:** `node saidas/simulador_web/validar_simulador.js`
- **Recompilar & Validar Portal BrasilConhece (`dist/mbc/`):** `node portal_mbc/scripts/build_portal.mjs` e `node portal_mbc/scripts/validar_portal.mjs`.
