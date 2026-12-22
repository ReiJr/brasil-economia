# Auditoria & Especificação de Redesign UI/UX — Simulador Web v6

**Projeto:** Brasil Economia / Portal BrasilConhece (`portal_mbc`)  
**Escopo:** Redesign de jornada, hierarquia visual, Data Visualization e coerência modelo↔mensagem da **v5 → v6** (foco principal na **Aba 2 — Simulador Interativo**, com diretrizes de dataviz extensíveis às 9 abas).  
**Restrições técnicas obrigatórias:** 100% estático (HTML/CSS/JS puro, zero CDNs/fontes externas), compatibilidade plena com `validar_simulador.js` e com o build do Portal BrasilConhece (`portal_mbc/scripts/build_portal.mjs` + `validar_portal.mjs`).  
**Referências editoriais:** *Our World in Data*, *Nexo Jornal*, *Financial Times Visual Journalism*.

---

## Seção 1 — Diagnóstico dos 6 Problemas de UX e Visualização (v5 Atual)

A auditoria do código atual (`index.html`, `styles.css`, `app.js`) e dos relatos de uso na v5 identificou **6 problemas concretos** que geram fricção cognitiva, leitura poluída e contradição econômica:

| # | Problema | Evidência Exata no Código (v5) | Impacto no Cidadão Comum |
|---|---|---|---|
| **1** | **Fluxo Quiz → Perfil → Lente desconectado e escondido no rodapé** | `#sim-quiz-box` fica nas linhas `505–546` de `index.html` (após presets, sliders, KPIs, gráficos, conclusão e Arena). Além disso, `#sel-escola` (`index.html` L393) está trancado dentro de `.deep-controls-box.deep-only`. Ao clicar em *"Aplicar plano Desenvolvimentista"* (`app.js` L1722), `applySimPreset()` troca apenas os 5 sliders e rola para `#sim-action-guide`, sem ajustar `simState.schoolLens` nem mostrar banner de contexto. | O cidadão não encontra o teste de perfil na entrada; ao aplicar seu perfil, cai na tela comparativa genérica sem entender se está olhando pela própria lente ou pela visão oposta, nem como alternar entre elas. |
| **2** | **Bug econômico no custeio dispara falso alerta vermelho de "Asfixia" sem EC 143** | Em `simulateSingleModel()` (`app.js` L525–527), quando `ec143_ativo === false` (caso da **Inércia** com `aperto = 0%` e do **Impulso Desenvolvimentista** com `aperto = 15%`), a fórmula aplica `custeio = Math.max(0.50, b.custeio_adm0_pct - 0.005 * step)`. Em 2036 (`step = 10`), cai a **`0,50%` PIB** — exatos `0,01 p.p.` abaixo do piso `0,51%`. Isso ativa `abaixoPiso = true` (`app.js` L1411), `asfixia = true` (`app.js` L1468), pinta a Máquina Pública de vermelho e dispara a dica *"subir Aperto fiscal / EC 143 para 90%–100%"* (`app.js` L1529). | Quebra total de confiança: quem testa o perfil Desenvolvimentista (sem teto EC 143) recebe um falso alarme de "asfixia de universidades/serviços" e uma recomendação automática de subir teto de gastos — parecendo viés ideológico quando na verdade é um bug aritmético de `0,01 p.p.`. |
| **3** | **KPI cards apertados, com 3–4 números misturados e médias artificiais** | `renderSimKPIs()` (`app.js` L1365–1421) gera strings como `133,4% – 173,1%` (`kpi-dbgg`), `6,42% \| 9,54%` (`kpi-juro`) e `SFC: 133,4% (-6,9) · NK: 173,1% (+14,2)` no subtexto. Em `kpi-pib` e `kpi-renda40`, calcula uma **média aritmética** `(sfc + nk) / 2` mesmo quando as escolas divergem radicalmente. Em `kpi-ind-fbkf` (`app.js` L1402–1406), exibe só SFC no número principal mesmo no modo `ambas`. | Sobrecarga cognitiva imediata: o olho não sabe qual número é de qual escola; a média no modo comparar esconde divergências reais; e siglas (`SFC`, `NK`, `FBKF`, `DBGG`) dominam o card mesmo na **Visão Cidadã**. |
| **4** | **Gráficos do simulador espremidos e efeito "espaguete" (4 curvas emaranhadas)** | `index.html` L440 coloca 2 `.chart-card` lado a lado em `.grid-2` dentro da coluna direita de `.sim-layout` (ao lado de sidebar `274px` + controles `325px`). Em telas `1366px–1440px`, cada gráfico tem apenas `~360–390px` de largura. Em `chart-sim-pib-renda` (`app.js` L1442–1455), 4 linhas de 2 métricas diferentes (`PIB SFC`, `Renda 40% SFC`, `PIB NK`, `Renda 40% NK`) saem todas de `100` e se cruzam. Em `chart-sim-dbgg`, 4 linhas + referência competem sem rótulos finais. | Gráficos difíceis de ler, linhas indistinguíveis no meio da curva e necessidade constante de passar o mouse para descobrir o valor final em 2036. |
| **5** | **Hierarquia invertida: conclusão principal fica abaixo da dobra** | Na Aba 2 (`index.html` L302–467), antes da primeira síntese (`#sim-conclusion-panel`), há: Hero → Guia estático de 3 passos (`~125px` sem botões) → Grid de 6 presets → Card explicativo de 3 colunas → 6 KPIs → 2 gráficos. Só depois aparece o veredito. | O usuário altera um slider ou escolhe um plano e precisa rolar a página inteira para saber *"afinal, isso melhorou ou piorou a vida das pessoas?"*. |
| **6** | **Ruído visual e jargão técnico nos SVGs e comparadores das demais abas** | `renderLineChart()` (`app.js` L720–842) desenha 6 linhas horizontais de grade, pontos em todas as observações para `n <= 16`, não oferece *direct labeling* no ponto final nem área sombreada de divergência, e mantém siglas (`SFC`, `NK`, `DBGG`, `FBKF`, `GND 4`) em legendas da Visão Cidadã. O mesmo padrão de KPI apertado (`\|`) se repete nas Abas 4 (`e06-sm-kpis`) e 5 (`e07-bc-kpis`). | Reduz a clareza jornalística em todo o portal e impede que o cidadão leia o gráfico em 3 segundos sem traduzir siglas. |

---

## Seção 2 — Nova Jornada da Aba 2 (Simulador Interativo v6)

### 2.1. Arquitetura de Informação — Ordem Ideal de Cima para Baixo

A Aba 2 passa a operar como uma **jornada guiada em funil claro** (Entrada → Lente → Plano → Resultado Instantâneo → Exploração Profunda), eliminando o bloco estático `.sim-steps-grid` e trazendo o veredito para acima da dobra:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [1] HERO COMPACTO + 2 PORTAS DE ENTRADA ACIONÁVEIS                           │
│     Título + 1 frase objetiva                                                │
│     [ 🧭 Fazer Teste de Perfil (30s) ]   [ 🎛️ Escolher Plano Pronto ↓ ]      │
├──────────────────────────────────────────────────────────────────────────────┤
│ [1B] GAVETA EXPANSÍVEL DO QUIZ (#sim-quiz-drawer — recolhida por padrão)     │
│      Abre suavemente ao clicar em "Fazer Teste de Perfil (30s)".             │
│      Contém #sim-quiz-box (3 perguntas) + #sim-quiz-result + CTAs diretos.   │
├──────────────────────────────────────────────────────────────────────────────┤
│ [2] BARRA DE PERFIL & LENTE ATIVA (#sim-lens-bar — Visão Cidadã & Técnico)   │
│     Lente: (● Visão Heterodoxa) (○ Visão Ortodoxa) (○ Comparar os 2 Lados)   │
│     + Banner Contextual de Perfil (#sim-profile-banner, quando veio do Quiz) │
├──────────────────────────────────────────────────────────────────────────────┤
│ [3] 6 PLANOS POLÍTICO-ECONÔMICOS (#sim-presets) + GUIA COMPACTO              │
│     Grid 3×2 limpo + #sim-action-guide (1 faixa enxuta com "Na prática",     │
│     "Aposta" e "Risco" + chips quando customizado)                           │
├──────────────────────────────┬───────────────────────────────────────────────┤
│ [4A] PAINEL DE CONTROLES     │ [4B] RESULTADO INSTANTÂNEO (ACIMA DA DOBRA)   │
│ (310px sticky à esquerda)    │  1. Faixa de Veredito (#sim-verdict-strip)    │
│                              │     [Selo] Veredito em 1 frase direta         │
│ • 5 Alavancas Cidadãs        │  2. 6 KPI Cards Limpos (.kpi-grid)            │
│   1. Aperto fiscal (EC 143)  │     - Lente única: 1 número grande + delta    │
│   2. Obras públicas (GND 4)  │     - Comparar: 2 mini-colunas rotuladas      │
│   3. Produtividade (PTF)     │  3. GRÁFICO PRINCIPAL LARGO (100% largura)    │
│   4. Queda do Spread         │     Abas: [Dívida] [PIB] [Renda 40%] [Juros]  │
│   5. Câmbio Competitivo      │     Máx. 2 curvas + tracejado Inércia         │
│                              │     + Rótulos diretos no ponto final (2036)   │
│ • Laboratório de Premissas   │  4. Painel de Conclusão (#sim-conclusion-panel)│
│   (.deep-only: φ_d, λ, k)    │     No Bolso (2036) | Alertas | Próximo teste │
│                              │  5. Tabela Ano a Ano (.deep-only)             │
├──────────────────────────────┴───────────────────────────────────────────────┤
│ [5] ARENA LADO A LADO (#sim-two-sides)                                       │
│     Cards "Visão Heterodoxa" vs. "Visão Ortodoxa" com destaque na lente      │
│     ativa + botão rápido em cada card ("Ver gráficos só por esta visão").    │
├──────────────────────────────────────────────────────────────────────────────┤
│ [6] CTA MODO TÉCNICO + CONCLUSÕES GERAIS DOS 6 CENÁRIOS                      │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 2.2. Portas de Entrada & Fluxo Completo do Quiz → Perfil → Simulador

1. **Substituição do `.sim-steps-grid` estático por 2 Portas de Entrada no Hero (`#sim-entry-bar`):**
   - **Botão primário (`#btn-open-quiz`):** `Fazer Teste de Perfil (30s)` — alterna a abertura suave da gaveta `#sim-quiz-drawer` logo abaixo do Hero (com `aria-expanded="false|true"`). Não exige rolar até o fim da página!
   - **Botão secundário (`#btn-jump-presets`):** `Escolher um Plano Pronto` — rola suavemente para `#sim-presets` e aplica um breve destaque visual.
   - *Nota:* Para manter coerência com usuários que já chegam ao final da aba após ler a Arena, incluir um botão secundário discreto no rodapé da Arena (`"Refazer ou abrir Teste de Perfil ↑"`) que rola para o topo e abre `#sim-quiz-drawer`.

2. **Conexão explícita entre Perfil do Quiz, Preset e Lente (`simState.activeProfile`):**
   - Ao finalizar o Quiz (`#btn-quiz-eval`), o resultado exibe os **2 botões de ação claros**, agora acoplados à lente correta:
     - **Perfil Desenvolvimentista / Heterodoxo:**
       - Botão 1 (primário): `Aplicar plano Desenvolvimentista (ver pela minha lente)` → aplica preset `desenvolvimentista` + define `schoolLens = "SFC"` + registra `activeProfile = "hetero"` + fecha/recolhe o drawer do quiz + rola para `#sim-lens-bar`.
       - Botão 2 (secundário): `Comparar meu plano nas 2 visões` → aplica preset `desenvolvimentista` + `schoolLens = "ambas"` + `activeProfile = "hetero"`.
     - **Perfil Ortodoxo / Fiscalista:**
       - Botão 1 (primário): `Aplicar plano Ortodoxo (ver pela minha lente)` → aplica preset `suecia_canada` + `schoolLens = "NK"` + `activeProfile = "orto"`.
       - Botão 2 (secundário): `Comparar meu plano nas 2 visões` → aplica preset `suecia_canada` + `schoolLens = "ambas"` + `activeProfile = "orto"`.
     - **Perfil Pragmático / Híbrido:**
       - Botão 1 (primário): `Aplicar plano Híbrido (comparar as 2 visões)` → aplica preset `pacto_hibrido` + `schoolLens = "ambas"` + `activeProfile = "hib"`.
       - Botão 2 (secundário): `Testar o risco oposto (Ajuste Incompleto 40%)` → aplica preset `ec143_asfixia` + `schoolLens = "ambas"` + `activeProfile = "hib"`.

3. **Barra de Lente Visível na Visão Cidadã (`#sim-lens-bar`):**
   - Fica posicionada logo acima dos presets (ou imediatamente acima do `.sim-layout`, com largura total e fundo suave), **visível tanto em `data-mode="cidadao"` quanto em `data-mode="aprofundado"`**.
   - Contém um **segmented control** (`#sim-lens-switch`, `role="tablist"`) com 3 botões:
     1. `data-lens="SFC"`:
        - Visão Cidadã: `Visão Heterodoxa` `<small>Foco em obras, demanda e indústria</small>`
        - Modo Técnico: `Modelo A (SFC)` `<small>Pós-Keynesiano</small>`
     2. `data-lens="NK"`:
        - Visão Cidadã: `Visão Ortodoxa` `<small>Foco em dívida, risco e credibilidade</small>`
        - Modo Técnico: `Modelo B (NK)` `<small>Novo-Keynesiano / BCB</small>`
     3. `data-lens="ambas"` (padrão inicial ao abrir a aba sem quiz):
        - Visão Cidadã: `Comparar os 2 Lados` `<small>Heterodoxa vs. Ortodoxa</small>`
        - Modo Técnico: `Comparar SFC vs. NK` `<small>Ambas as escolas</small>`
   - **Sincronização obrigatória:** alterar `#sim-lens-switch` atualiza `#sel-escola` (no Modo Técnico) e vice-versa, mantendo uma única fonte de verdade (`simState.schoolLens`).

4. **Banner Discreto de Perfil Ativo (`#sim-profile-banner`):**
   - Exibido automaticamente abaixo de `#sim-lens-bar` quando `simState.activeProfile !== null` (com botão discreto `×` para dispensar).
   - **Exemplo real (usuário escolheu Desenvolvimentista no Quiz):**
     > 🧭 **Seu perfil: Desenvolvimentista / Heterodoxo** · Você está vendo o plano **Impulso Desenvolvimentista** sob a **Visão Heterodoxa (sua lente)**.  
     > `[Ver agora pela visão oposta (Ortodoxa)]` `[Comparar os 2 lados]` `[Testar plano oposto (Suécia/Canadá)]`
   - Se o usuário clicar em `Ver agora pela visão oposta (Ortodoxa)`, o banner atualiza na hora:
     > ⚖️ **Contraditório ativo:** Você está testando o mesmo plano **Impulso Desenvolvimentista**, agora julgado pela **Visão Ortodoxa** — repare como a reação dos juros e da dívida muda!  
     > `[Voltar para minha lente (Heterodoxa)]` `[Comparar os 2 lados]`

### 2.3. Redesign dos 6 KPI Cards (Zero Strings Apertadas)

**Regra absoluta:** Proibido concatenar dois valores no `.kpi-main` com `–` (`133,4% – 173,1%`), com `|` (`6,42% | 9,54%`) ou inventar médias aritméticas `(sfc + nk) / 2` no modo comparar.

#### A. Layout quando uma lente única está ativa (`SFC` ou `NK`)
Cada card exibe **1 único número protagonista** (`1.5rem`, `font-weight: 800`), com borda superior fina na cor da lente (`--teal` para Heterodoxa, `--amber` para Ortodoxa):
```text
┌─────────────────────────────────────┐
│ DÍVIDA PÚBLICA (2036)   [Sem EC143] │  ← kpi-label (1 linha)
│ 133,4% do PIB                       │  ← kpi-main (1 número limpo)
│ -6,9 p.p. vs. Inércia               │  ← kpi-delta (verde/coral/neutro)
└─────────────────────────────────────┘
```

#### B. Layout quando "Comparar os 2 Lados" (`ambas`) está ativo
Cada card (exceto Máquina Pública, que tem barra termômetro própria) usa **2 mini-colunas rotuladas** (`.kpi-compare-cols`, `grid-template-columns: 1fr 1fr`, divisor vertical sutil `1px solid var(--border)`):
```text
┌─────────────────────────────────────────────┐
│ DÍVIDA PÚBLICA (2036)         [Sem EC 143]  │
├──────────────────────┬──────────────────────┤
│ ● Heterodoxa         │ ● Ortodoxa           │  ← label semântico (SFC / NK no Modo Técnico)
│ 133,4%               │ 173,1%               │  ← .kpi-cmp-val (1.18rem, tabular-nums)
│ -6,9 p.p. vs Inércia │ +14,2 p.p. vs Inércia│  ← .kpi-cmp-sub (0.72rem)
└──────────────────────┴──────────────────────┘
```

#### C. Especificação exata dos 6 KPIs (Cidadão vs. Técnico)

| ID do Card | Título (Visão Cidadã) | Título (Modo Técnico) | Conteúdo Principal | Correção da v5 |
|---|---|---|---|---|
| `#kpi-pib` | **Crescimento do PIB (2036)** | **PIB 2036 vs. Inércia** | Delta `% vs. Inércia` (ex.: `+9,8%` \| `+2,4%`). Subtexto: `Índice 134,9` (base `2026=100`). | Elimina média aritmética artificial no modo `ambas`. |
| `#kpi-dbgg` | **Dívida Pública (2036)** | **DBGG 2036 (% PIB)** | `% do PIB` (ex.: `133,4%` \| `173,1%`). Subtexto: `delta p.p. vs. Inércia`. Badge de gatilho no canto direito. | Elimina `133,4% – 173,1%`. |
| `#kpi-juro` | **Juro Real (2036)** | **Juro Real & IPCA (2036)** | `% ao ano` (ex.: `6,4%` \| `9,5%`). Subtexto: `Inflação 4,7%` \| `Inflação 5,6%`. | Elimina `6,42% \| 9,54%`. Usa 1 casa decimal na Visão Cidadã e 2 no Modo Técnico. |
| `#kpi-renda40` | **Renda dos 40% Mais Pobres** | **Renda 40% vs. Inércia** | Delta `% vs. Inércia` (ex.: `+10,5%` \| `+2,8%`). Subtexto: `Índice 131,8` (base `2026=100`). | Elimina média artificial no modo `ambas`. |
| `#kpi-ind-fbkf` | **Investimento & Indústria** | **FBKF & Indústria (% VA)** | Em lente única: `Invest. 19,8%` · `Indústria 15,8%`. Em `ambas`: 2 mini-colunas mostrando `Inv. 19,8% / Ind. 15,8%` (Heterodoxa) vs. `Inv. 16,6% / Ind. 14,5%` (Ortodoxa). | Corrige bug da v5 que mostrava só SFC no `.kpi-main` mesmo em `ambas`. |
| `#kpi-maquina` | **Máquina Pública (Serviços)** | **Custeio Adm. (Piso 0,51%)** | `% PIB` (`0,54% PIB`), badge semafórico de 3 estados (Seção 4) + barra termômetro com marcador do piso `0,51%` + legenda clara (`Sem gatilho EC 143` ou `Piso 2021: 0,51%`). | Elimina o falso alerta vermelho sem EC 143. |

### 2.4. Gráfico Principal Largo com Abas de Métrica (Fim do "Espaguete")

Em vez de 2 gráficos estreitos lado a lado (`grid-2`), o simulador passa a ter **1 único `.chart-card` largo ocupando 100% da coluna direita** (`~760–820px` no desktop, `viewBox="0 0 760 320"`), controlado por uma barra de 4 abas (`#sim-chart-tabs`):

| Aba (`data-metric`) | Título do Gráfico (Visão Cidadã) | Curvas no Modo "Comparar os 2 Lados" (Máx. 3) | Curvas em Lente Única (Máx. 2) | Linha de Referência |
|---|---|---|---|---|
| `dbgg` *(padrão)* | **Trajetória da Dívida Pública (2026–2036)** | 1. **Heterodoxa (sua escolha)** — sólido `--teal` (`2.8px`)<br>2. **Ortodoxa (sua escolha)** — sólido `--amber` (`2.8px`)<br>3. **Se nada mudar (Inércia)** — tracejado `--slate` (`1.6px`, média ou curva da escola ativa, com ambas no tooltip)<br>+ *área sombreada sutil (`opacity: 0.08`) entre Heterodoxa e Ortodoxa* | 1. **Sua escolha** (cor da lente, `3px`)<br>2. **Se nada mudar (Inércia)** (tracejado `--slate`) | `2026: 83,7% PIB` (pontilhada sutil) |
| `pib` | **Crescimento Acumulado do PIB (2026 = 100)** | 1. **Heterodoxa** (sólido `--teal`)<br>2. **Ortodoxa** (sólido `--amber`)<br>3. **Se nada mudar (Inércia)** (tracejado `--slate`) | 1. **Sua escolha** (cor da lente)<br>2. **Inércia** (tracejado `--slate`) | `2026 = 100` |
| `renda40` | **Renda Real dos 40% Mais Pobres (2026 = 100)** | 1. **Heterodoxa** (sólido `--teal`)<br>2. **Ortodoxa** (sólido `--amber`)<br>3. **Se nada mudar (Inércia)** (tracejado `--slate`) | 1. **Sua escolha** (cor da lente)<br>2. **Inércia** (tracejado `--slate`) | `2026 = 100` |
| `juros_ipca` | **Juro Real e Inflação — IPCA (2026–2036)** | Com mini-seletor interno (`Juro Real` \| `Inflação IPCA`) ou exibindo **Juro Real** das 2 escolas (sólido `--teal` e `--amber`) + meta/referência `2026: 9,2%` (e IPCA visível ao alternar ou no tooltip). **Nunca** 4 linhas cruzadas! | 1. **Juro Real** (sólido cor da lente)<br>2. **Inflação IPCA** (tracejado `--indigo`, pois aqui são apenas 2 séries bem separadas!) | `Meta IPCA: 3,0%` (quando IPCA ativo) |

> **Regra de Inércia no modo `ambas`:** Na v5, o gráfico `chart-sim-dbgg` plotava *duas* curvas tracejadas de Inércia (Inércia SFC + Inércia NK), totalizando 4 curvas. Na v6, no modo `ambas`, plotamos **1 linha tracejada neutra de referência** (`Se nada mudar — Inércia`, usando o ponto médio ou a Inércia da escola NK/SFC com nota no tooltip mostrando ambos os valores exatos), reduzindo de **4 curvas para 3** (2 sólidas + 1 tracejada neutra). No modo lente única, mostra-se a Inércia exata daquela escola (2 curvas totais).

### 2.5. Faixa de Veredito Acima da Dobra (`#sim-verdict-strip`)

Logo acima dos 6 KPIs (dentro da coluna direita de `.sim-layout`), adiciona-se uma faixa editorial compacta (`padding: 0.7rem 0.95rem`, borda esquerda semântica de `4px`):
- **Esquerda:** Selo de status (`Caminho Sustentável`, `Resultado Dividido Entre Escolas`, `Risco de Juros e Dívida`, `Risco de Asfixia`, etc.) + **1 frase curta de veredito** sensível à lente ativa.
- **Direita:** Link âncora discreto `Ver detalhes no bolso ↓` (rola suavemente para `#sim-conclusion-panel`).
- O painel completo `#sim-conclusion-panel` continua logo abaixo do gráfico principal trazendo os detalhes (*No Bolso do Cidadão Comum*, *Alertas Ativos* e *Próximo Ajuste Sugerido*), sem duplicação pesada.

---

## Seção 3 — Diretrizes de Data Visualization para Todas as Abas

Estas diretrizes padronizam `renderLineChart`, `renderGroupedBarChart` e `renderScatterChart` em `app.js` no estilo **Our World in Data / Financial Times / Nexo**:

### 3.1. Direct Labeling (Rótulos Diretos no Ponto Final)
- Adicionar suporte nativo a `cfg.directLabels = true` em `renderLineChart()`:
  - Quando `directLabels: true`, expandir a margem direita de `m.right = 20` para `m.right = 112` (em gráficos largos `W >= 680`) ou `m.right = 92` (em `W = 560`).
  - Para cada série, coletar o último ponto válido `{ x, y, value, color, shortLabel }`.
  - **Algoritmo de anti-colisão vertical (obrigatório):**
    1. Ordenar os rótulos finais por coordenada `y` ascendente;
    2. Percorrer de cima para baixo: se `label[i].y - label[i-1].y < 15`, empurrar `label[i].y = label[i-1].y + 15`;
    3. Fazer uma passada reversa se o último rótulo ultrapassar `m.top + ph + 4`, puxando para cima com espaçamento mínimo de `14px`;
    4. Desenhar uma linha conectora ultrafina (`stroke-opacity="0.45"`, `stroke-width="1"`) do ponto final `(x, y)` até `(x + 8, adjustedY)` caso `Math.abs(adjustedY - y) > 3`;
    5. Renderizar valor em negrito + rótulo curto: ex. `133,4% Heterodoxa` (`font-size="11"`, `font-weight="700"`, cor da série) e um círculo terminal com halo branco (`r="4.2"`, `fill="${s.color}"`, `stroke="#ffffff"`, `stroke-width="1.8"`).
- **Aplicação prioritária:** Gráfico principal da Aba 2 (sempre), Aba 1 (`FBKF & Indústria`, `Obras GND 4`, `Trabalho`), Aba 4 (`Poupança`), Aba 5 (`Trajetória BC`), Aba 6 (`Event Study` e `Brasil vs. 6 Pares` destacando Brasil, Coreia e Polônia) e Aba 7 (`Shutdown` e `Contrafactuais`).

### 3.2. Limpeza de Grade, Eixos e Pontos (Redução de Ruído)
- **Linhas de grade Y:** reduzir de `6` linhas (`t = 0..5`) para **`4` ou `5` ticks arredondados** (`stroke="#efede8"`, `stroke-width="1"`), removendo linhas verticais em gráficos de linha.
- **Marcadores de pontos (`<circle>`):**
  - Remover bolinhas intermediárias em séries contínuas (`n > 6`) — manter apenas no **ponto final** (destacado com halo branco) e um **ponto ativo dinâmico** ao passar o mouse (hover dot), deixando as curvas limpas como no FT/OWID.
- **Área sombreada de divergência (`cfg.bandBetween: [0, 1]`):**
  - No simulador (Aba 2) e na trajetória de BC (Aba 5), quando `schoolLens === "ambas"`, desenhar um `<polygon>` suave entre a curva 0 (Heterodoxa) e a curva 1 (Ortodoxa) com `fill="#616d78"` e `fill-opacity="0.07"`. Isso torna visualmente óbvio **o tamanho da divergência entre as duas escolas** em cada ano!
- **Proporções respiráveis dos SVGs:**
  - Gráfico principal largo (1 coluna, ex.: Aba 2, Aba 3 Scatter, Aba 4 Produtividade, Aba 6 Convergência): `width: 760, height: 320` (ou `330`).
  - Gráficos em `grid-2`: `width: 560, height: 280` (aumentar levemente de `260` para `280` para dar ar às legendas e eixos).

### 3.3. Padronização Rigorosa de Cores Semânticas
Manter exclusivamente os tokens de `:root` em `styles.css`, com significado consistente em todas as 9 abas:

| Token CSS | Hex | Significado Semântico Padronizado |
|---|---|---|
| `--teal` | `#0f5c6e` | **Visão Heterodoxa / SFC** · Série principal do Brasil |
| `--amber` | `#c97a16` | **Visão Ortodoxa / NK** · Alerta Moderado / Atenção |
| `--emerald` | `#1a7f5a` | **Ganho / Convergência (SFC = NK)** · Máquina Pública Protegida |
| `--coral` | `#c83e3b` | **Alerta Real / Risco de Asfixia / Perda** · Conta de Juros / Destaque crítico |
| `--slate` | `#616d78` | **Linha de Referência / Inércia LC 200** (sempre tracejada `5,4`, `opacity: 0.72`) |
| `--indigo` | `#3d5a99` | **Perfil / Quiz / Categoria Neutra ou Países Avançados** |

### 3.4. Tradução de Siglas na Visão Cidadã (Helper `labelByMode`)
Criar em `app.js` um helper simples `isCitizenMode()` (`document.body.dataset.mode !== "aprofundado"`) e re-renderizar legendas/KPIs/gráficos da Aba 2 (e opcionalmente das demais abas) ao alternar o toggle `Visão Cidadã ↔ Modo Técnico`:

| Termo no Modo Técnico (`aprofundado`) | Rótulo na Visão Cidadã (`cidadao`) |
|---|---|
| `SFC (Pós-Keynesiano)` | `Heterodoxa (Desenvolvimentista)` |
| `NK (Novo-Keynesiano / BCB)` | `Ortodoxa (Fiscalista)` |
| `DBGG (% PIB)` | `Dívida Pública (% do PIB)` |
| `FBKF (% PIB)` | `Investimento (% do PIB)` |
| `GND 4 (% PIB)` | `Obras Públicas (% do PIB)` |
| `PTF` | `Produtividade` |
| `Inércia LC 200` | `Se nada mudar (Inércia)` |
| `Gatilho OFF / ON` | `Trava desligada / Trava ativa` |

### 3.5. Extensão Rápida às Demais Abas (Sem Refatoração Destrutiva)
- **Abas 4 (`e06-sm-kpis`) e 5 (`e07-bc-kpis`):** reutilizar o mesmo componente `.kpi-compare-cols` da Aba 2 para eliminar strings `|` apertadas quando o usuário compara `SFC + NK`.
- **Aba 1 (`chart-a1-trabalho`):** ativar `directLabels: true` (4 séries bem separadas verticalmente ficam muito mais claras com os valores de `2026Q3` na ponta direita).
- **Aba 3 (`chart-e05-lp`):** rotular o eixo X como `0t`, `2t`, `4t`... `12t` (ou `Trim. +4`) em vez de `h=4` na Visão Cidadã.

---

## Seção 4 — Correções de Coerência Modelo ↔ Mensagem (Especificação para o Agente 2)

### 4.1. Correção da Fórmula de Custeio em `simulateSingleModel()` (`app.js` L518–528)

**Bug atual (`app.js` L525–527):**
```js
} else {
  custeio = Math.max(0.50, b.custeio_adm0_pct - 0.005 * step);
}
```
Como `b.custeio_adm0_pct = 0.55`, no passo 10 (`2036`) o custeio cai a `0.50` mesmo sem EC 143 ativa — furando o piso de `0.51` e disparando o alarme de asfixia no **Impulso Desenvolvimentista** e na **Inércia**.

**Correção exata recomendada (preservando integralmente a calibração dos cenários COM EC 143):**
```js
if (ec143_ativo) {
  if (gatilho) {
    const alvo_custeio = a < 0.70 ? 0.33 : 0.35;
    custeio = custeio + 0.55 * (alvo_custeio - custeio);
  } else {
    custeio = Math.min(0.54, custeio + 0.055);
  }
} else {
  // Sem gatilho da EC 143: não há corte linear de -30% no custeio administrativo.
  // Na Inércia (sem expansão de obras), há leve compressão vegetativa mantendo-se acima do piso (0,53%).
  // Com expansão de obras/investimento (gnd4 >= 0,80), o custeio é preservado perto de 0,55%.
  const pisoSemEc = gnd4_target >= 0.80 ? 0.55 : 0.53;
  custeio = Math.max(pisoSemEc, b.custeio_adm0_pct - 0.002 * step);
}
```

**Campos semânticos a retornar em `simulateSingleModel()` (`app.js` L633–642):**
Adicionar ao objeto retornado (sem quebrar nenhum campo existente):
- `asfixiaReal`: `Boolean(ec143_ativo && series[series.length - 1].custeio < 0.51)`
- `custeioStatus`:
  - `"asfixia"` se `ec143_ativo && final.custeio < 0.51` (custeio termina abaixo do piso sob gatilho ativo da EC 143)
  - `"aperto"` se `ec143_ativo && minCusteio < 0.51 && final.custeio >= 0.51` (sofreu aperto temporário enquanto o gatilho estava ligado, mas recompôs após o gatilho desligar — ex.: Pacto Híbrido antes de 2033)
  - `"normal"` nos demais casos (`!ec143_ativo` ou `minCusteio >= 0.51`)

> **Verificação de impacto nos 6 presets canônicos:**
> - **1. Inércia (`aperto: 0`)**: `ec143_ativo = false`, `custeio_2036 = 0,53%` → **`normal` (Verde)**.
> - **2. EC 143 Plena (`aperto: 100`, `ptf: 0.15`)**: `ec143_ativo = true`; se gatilho continuar ligado em 2036 (`custeio ≈ 0,35%`), fica **`asfixia` (Vermelho)** com explicação fiel ao modelo (*gatilho da EC 143 permaneceu ligado porque a dívida não estabilizou sem produtividade*).
> - **3. EC 143 Parcial 40% (`aperto: 40`)**: `ec143_ativo = true`, `custeio ≈ 0,33%` → **`asfixia` (Vermelho)** — o alerta de asfixia aparece **onde deve aparecer**!
> - **4. Suécia/Canadá (`aperto: 95`, `ptf: 0.45`, `spread: -5`)**: onde o gatilho desliga e o custeio recompõe acima de `0,51%` → **`aperto` (Âmbar, transição superada)** ou **`normal` (Verde)**; se o gatilho seguir ligado em uma escola, indica claramente a diferença.
> - **5. Impulso Desenvolvimentista (`aperto: 15`, `gnd4: 1.65`)**: `ec143_ativo = false`, `custeio_2036 = 0,55%` → **`normal` (Verde — Protegida · Sem EC 143)**! Zero falso alarme!
> - **6. Pacto Híbrido (`aperto: 100`, `gnd4: 1.25`, `ptf: 0.85`, `spread: -6`)**: gatilho desliga em 2032–33 e custeio recompõe para `0,54%` → **`normal`/`aperto` recuperado (Verde/Âmbar positivo: "Recomposta após gatilho OFF")**.

### 4.2. Matriz Exata do Semáforo "Máquina Pública" (`#kpi-maquina`)

O cálculo respeita `simState.schoolLens`: em lente única olha apenas `primary`; em `ambas` usa o estado mais crítico entre as duas escolas, mas **nunca** marca vermelho sem `ec143_ativo`.

| Estado | Condição Lógica Exata | Cor / Classe CSS | Badge | Texto Explicativo Curto |
|---|---|---|---|---|
| 🟢 **Normal / Protegida** | `!ec143_ativo` **OU** (`custeio_2036 >= 0.51 && minCusteio >= 0.51`) | Verde (`alert-ok`, `--emerald`) | `PROTEGIDA` *(ou `NORMAL`)* | Se `!ec143_ativo`: `Sem gatilho EC 143 · Piso 0,51% preservado`. Se `ec143_ativo`: `Acima do piso histórico (0,51%)`. |
| 🟡 **Aperto Moderado (Temporário)** | `ec143_ativo && custeio_2036 >= 0.51 && minCusteio < 0.51` *(gatilho desligou e recompôs)* **OU** (`ec143_ativo && custeio_2036 >= 0.45 && custeio_2036 < 0.51`) | Âmbar (`alert-warn`, `--amber`) | `APERTO MODERADO` | `Passou por aperto (mín. X%) e recompôs para Y% após desligar o gatilho.` *(ou: `Aperto moderado sob EC 143`)* |
| 🔴 **Risco de Asfixia** | **SOMENTE** `ec143_ativo && custeio_2036 < 0.45` *(ou `ec143_ativo && gatilho_2036 && custeio_2036 < 0.51`)* | Vermelho (`alert-danger`, `--coral`) | `RISCO DE ASFIXIA` | `Gatilho EC 143 ativo corta custeio abaixo do piso de 0,51% (2021).` |

*(Nota CSS: adicionar `.kpi-card.alert-warn { border-color: var(--amber); background: #fffdf8; }` em `styles.css`.)*

### 4.3. Matriz de Veredito e Dicas (`Próximo ajuste sugerido`) Coerente por Perfil e Lente

A função `renderSimConclusion(res)` deve avaliar **primeiro** a lente ativa (`lens = simState.schoolLens`) e usar `asfixiaReal` (nunca `minCust < 0.51` cego):

| Cenário / Condição | Badge & Veredito (`ambas`) | Adaptação em Lente Única (`SFC` ou `NK`) | Próximo Ajuste Sugerido (Coerente e Apartidário) |
|---|---|---|---|
| **Asfixia Real sob EC 143** (`asfixiaReal && inp.aperto < 75` — ex.: *EC 143 Parcial 40%*) | 🔴 `Risco de Asfixia de Serviços`<br>*"Com o Congresso barrando o corte de renúncias, o gatilho da EC 143 comprime o custeio a 0,33% PIB sem estabilizar a dívida."* | Igual em ambas as lentes (consenso de alerta). | *"Suba **1. Aperto fiscal (entrega de renúncias)** para **90%–100%** e adicione **3. Produtividade** para substituir o corte linear de serviços por corte de privilégios e crescimento."* |
| **EC 143 Plena sem Produtividade** (`asfixiaReal && inp.aperto >= 75`) | 🟡/🔴 `Gatilho EC 143 Travado`<br>*"O corte fiscal sozinho alivia a dívida, mas sem produtividade e queda de spread o gatilho segue ligado até 2036."* | Em `NK`: destaca queda de juros mas falta de crescimento; em `SFC`: destaca freio na demanda e custeio comprimido. | *"Mantenha a entrega fiscal, mas eleve **3. Produtividade (+0,75 p.p./ano)** e **4. Queda do Spread (-5 p.p.)**: veja a dívida estabilizar e o gatilho desligar antes de 2036."* |
| **Impulso Desenvolvimentista / Forte Divergência** (`!asfixiaReal && (diffDbgg >= 24 || diffPib >= 2.8)`) | 🟣 `Resultado Dividido Entre Escolas`<br>*"Forte disputa de premissas: a Heterodoxa projeta +X% de PIB com serviços protegidos, enquanto a Ortodoxa alerta para dívida em Y% e juro de Z%."* | Em **`SFC` (Heterodoxa)**: 🟢/🔵 `Expansão Forte na Visão Heterodoxa` (*"Obras e crédito puxam PIB (+X%) e renda dos 40% (+Y%) com serviços preservados; clique em 'Comparar' para ver o alerta ortodoxo."*).<br>Em **`NK` (Ortodoxa)**: 🔴 `Risco de Juros e Dívida na Visão Ortodoxa` (*"Sem âncora fiscal, o prêmio de risco mantém juros em Z% e empurra a dívida a Y%."*). | **Sem empurrar teto por bug!**<br>*"Teste elevar **3. Produtividade (+0,75 p.p./ano)** ou financiar parte das obras cortando **renúncias fiscais (controle 1)** — veja como isso reduz o risco de juros/dívida até sob a visão Ortodoxa sem abrir mão das obras!"* |
| **Caminho Sustentável / Convergência** (`!asfixiaReal && avgPib >= 4.0 && avgR40 >= 3.0 && nk.final.dbgg <= 112 && sfc.final.dbgg <= 112` — ex.: *Pacto Híbrido*) | 🟢 `Convergência Sustentável`<br>*"Funciona sob as duas teorias: PIB cresce forte, renda dos 40% sobe, dívida estabiliza e a máquina pública se mantém operacional."* | Em ambas as lentes: destaca que a outra escola também concorda com o resultado. | *"Plano robusto! Para testar os limites de risco, ative o **Modo Técnico** na barra lateral e ajuste o prêmio de risco fiscal (φ_d) ou o multiplicador (k)."* |
| **Inércia / Dívida Alta sem Reforma** (`!asfixiaReal && (nk.final.dbgg > 115 || sfc.final.dbgg > 115) && avgPib < 2.0`) | 🟠 `Estagnação com Dívida Crescente`<br>*"No piloto automático, os serviços seguem em 0,53% PIB, mas juros altos fazem a dívida escalar para X%–Y% até 2036."* | Em ambas as lentes: alerta de trajetória insustentável da dívida sem ganho de renda. | *"Escolha um plano pronto acima — ou combine **3. Produtividade (+0,60 p.p.)**, **4. Queda do Spread (-4 p.p.)** e uma estratégia fiscal para sair da inércia."* |
| **Avanço Moderado** *(demais casos)* | 🔵 `Avanço Moderado`<br>*"Melhora frente à Inércia sem sufocar serviços públicos, mas ainda há margem para acelerar produtividade e crédito."* | Foca nos números exatos da lente selecionada. | Sugere a alavanca menos utilizada (`ptf < 0.45` → Produtividade; `gnd4 < 0.85` → Obras seletivas; `spread > -3` → Redução do Spread). |

**Regra adicional na lista `No Bolso do Cidadão Comum (2036)` (`#sim-conclusion-panel`):**
- Quando `lens === "SFC"` ou `lens === "NK"`, mostrar **apenas os números daquela lente** em linguagem limpa (ex.: *"Renda dos 40% mais pobres: sobe **+10,5%** frente à Inércia"* em vez de `"+10,5% (SFC) a +2,8% (NK)"`).
- Quando `lens === "ambas"`, usar rótulos cidadãos (`Heterodoxa` vs. `Ortodoxa` na Visão Cidadã; `SFC` vs. `NK` no Modo Técnico).

---

## Seção 5 — Checklist de Implementação Exato (Para o Agente 2)

### 5.1. Contrato de Compatibilidade (`validar_simulador.js` & `portal_mbc`)
Antes de editar, respeitar os invariantes verificados automaticamente pelos scripts de CI:
1. **Zero CDNs externos** em `index.html` e `styles.css`.
2. **9 abas exatas** na sidebar (`data-tab="..."`) e **46 termos** em `GLOSSARY`.
3. **Toggle global preservado:** manter os textos `"Visão Cidadã"` e `"Modo Técnico"` e `body[data-mode="cidadao" | "aprofundado"]`.
4. **IDs obrigatórios verificados explicitamente por `validar_simulador.js` (L63–65):**
   - `sim-action-guide`, `sim-conclusion-panel`, `sim-two-sides`, `sim-quiz-box`.
5. **Regra de integridade DOM (`validar_simulador.js` L47–50 e `validar_portal.mjs` L120):**
   - **Todo** `document.getElementById("X")` presente em `app.js` **precisa** existir como `id="X"` em `index.html`.
   - Ao substituir os 2 gráficos antigos (`chart-sim-dbgg` + `chart-sim-pib-renda`) pelo **Gráfico Principal Largo com Abas** (`chart-sim-main` + `legend-sim-main`), remover as referências antigas a `chart-sim-dbgg`, `legend-sim-dbgg`, `chart-sim-pib-renda` e `legend-sim-pib` de `app.js` no mesmo commit para manter `missingIds.length === 0`.
6. **Deep-link do Portal BrasilConhece:** preservar intacto o bloco `URLSearchParams` (`?tab=...&q=...`) em `initGlobalNavigation()`.

### 5.2. Inventário de IDs HTML na Aba 2 (`index.html`)

| ID | Status | Papel na v6 |
|---|---|---|
| `sim-entry-bar` | **Novo** | Barra com as 2 portas de entrada no Hero (`#btn-open-quiz` e `#btn-jump-presets`). Substitui `.sim-steps-grid`. |
| `btn-open-quiz` | **Novo** | Botão `Fazer Teste de Perfil (30s)` que expande/recolhe `#sim-quiz-drawer`. |
| `btn-jump-presets` | **Novo** | Botão `Escolher Plano Pronto` que rola suavemente para `#sim-presets`. |
| `sim-quiz-drawer` | **Novo** | Container expansível no topo da Aba 2 envolvendo `#sim-quiz-box` (aberto sob clique, recolhível com `#btn-quiz-close`). |
| `btn-quiz-close` | **Novo** | Botão discreto `Fechar teste ×` no cabeçalho de `#sim-quiz-box`. |
| `sim-quiz-box` | **Preservado (movido p/ topo)** | Mini-Quiz de 3 perguntas (obrigatório em `validar_simulador.js`). |
| `btn-quiz-eval`, `btn-quiz-clear`, `sim-quiz-result` | **Preservados** | Ações e resultado do quiz (agora com 2 botões que também ajustam `schoolLens` e `activeProfile`). |
| `sim-lens-bar` | **Novo** | Barra horizontal de Lente Econômica **visível na Visão Cidadã e no Modo Técnico**. |
| `sim-lens-switch` | **Novo** | Segmented control com 3 botões (`data-lens="SFC"`, `data-lens="NK"`, `data-lens="ambas"`). |
| `sim-profile-banner` | **Novo** | Banner contextual discreto exibido após aplicar perfil do Quiz, com botões 1-clique para visão oposta e comparação. |
| `sim-presets`, `sim-action-guide` | **Preservados** | 6 planos político-econômicos e guia dinâmico compacto logo abaixo. |
| `sl-aperto`, `sl-gnd4`, `sl-ptf`, `sl-spread`, `sl-cambio` e `val-*` | **Preservados** | 5 sliders cidadãos + labels. |
| `btn-sim-reset`, `sel-escola`, `deep-param-status`, `sl-phi-d`, `sl-lambda-infra`, `sl-k-mult`, `val-phi-d`, `val-lambda-infra`, `val-k-mult`, `btn-reset-params` | **Preservados** | Controles do Modo Técnico (com `#sel-escola` sincronizado com `#sim-lens-switch`). |
| `sim-verdict-strip` | **Novo** | Faixa compacta de veredito acima da dobra (topo da coluna direita, antes dos KPIs). |
| `kpi-pib`, `kpi-dbgg`, `kpi-juro`, `kpi-renda40`, `kpi-ind-fbkf`, `kpi-maquina` | **Preservados** | 6 KPI cards (renderizados com `.kpi-compare-cols` em `ambas` ou número único em `SFC`/`NK`). |
| `sim-chart-tabs` | **Novo** | 4 abas do gráfico principal largo (`data-metric="dbgg" \| "pib" \| "renda40" \| "juros_ipca"`). |
| `sim-chart-title`, `sim-chart-sub`, `sim-chart-takeaway` | **Novos** | Cabeçalho dinâmico e frase-resumo da métrica ativa no gráfico principal. |
| `legend-sim-main`, `chart-sim-main` | **Novos** | Legenda e SVG largo (`760×320`) com *direct labeling* e área sombreada de divergência. *(Substituem `chart-sim-dbgg` e `chart-sim-pib-renda`.)* |
| `sim-conclusion-panel` | **Preservado** | Conclusão detalhada (*No Bolso*, *Alertas*, *Próximo Ajuste*). |
| `sim-table-body`, `btn-csv-sim` | **Preservados** | Tabela técnica e exportação CSV. |
| `sim-two-sides` | **Preservado** | Arena Lado a Lado (com destaque `.is-active-lens` e botão rápido para ativar cada lente). |

### 5.3. Novas Classes CSS Modulares (`styles.css`)
Adicionar ao final de `styles.css` (mantendo todas as classes v5 usadas nas outras abas):
- **Entrada & Drawer do Quiz:**
  - `.sim-entry-actions` (`display: flex; flex-wrap: wrap; gap: 0.55rem; margin-top: 0.75rem`)
  - `.quiz-drawer` (`display: none; margin-bottom: 1.1rem;`) e `.quiz-drawer.open` (`display: block; animation: fadeIn 0.2s ease;`)
- **Barra de Lente & Banner de Perfil:**
  - `.lens-bar` (`background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 0.72rem 0.95rem; margin-bottom: 0.95rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.7rem; box-shadow: var(--shadow-sm);`)
  - `.lens-switch` (`display: inline-grid; grid-template-columns: repeat(3, minmax(0, 1fr)); background: var(--surface-alt); border: 1px solid var(--border); border-radius: 9px; padding: 3px; gap: 3px;`)
  - `.lens-btn` + estados ativos semânticos:
    - `.lens-btn[data-lens="SFC"].active` → `background: var(--teal); color: #fff;`
    - `.lens-btn[data-lens="NK"].active` → `background: var(--amber); color: #fff;`
    - `.lens-btn[data-lens="ambas"].active` → `background: var(--ink); color: #fff;`
  - `.profile-banner` (`background: var(--indigo-light); border: 1px solid #c4d1ea; border-left: 4px solid var(--indigo); border-radius: var(--radius); padding: 0.75rem 1rem; margin-bottom: 1rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem;`)
- **Veredito Acima da Dobra:**
  - `.verdict-strip` (`background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--teal); border-radius: var(--radius); padding: 0.72rem 0.95rem; margin-bottom: 0.85rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem; box-shadow: var(--shadow-sm);`)
  - Modificadores: `.verdict-strip.tone-ok` (`--emerald`), `.tone-warn` (`--amber`), `.tone-danger` (`--coral`), `.tone-indigo` (`--indigo`).
- **KPIs Redesenhados (Lente Única vs. Comparar 2 Lados):**
  - `.kpi-card.alert-warn` (`border-color: var(--amber); background: #fffdf7;`)
  - `.kpi-card.lens-sfc` (`border-top: 3px solid var(--teal);`) e `.kpi-card.lens-nk` (`border-top: 3px solid var(--amber);`)
  - `.kpi-compare-cols` (`display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; margin-top: 0.15rem;`)
  - `.kpi-cmp-col` (`padding: 0.35rem 0.45rem; border-radius: 7px; background: var(--bg); border: 1px solid var(--surface-alt);`)
  - `.kpi-cmp-head` (`display: flex; align-items: center; gap: 0.28rem; font-size: 0.68rem; font-weight: 700; color: var(--muted);`)
  - `.kpi-cmp-val` (`font-size: 1.12rem; font-weight: 800; color: var(--ink); line-height: 1.2; font-variant-numeric: tabular-nums; margin-top: 0.1rem;`)
  - `.kpi-cmp-sub` (`font-size: 0.7rem; color: var(--ink-soft); font-variant-numeric: tabular-nums; margin-top: 0.08rem;`)
  - `.kpi-delta` (`font-size: 0.78rem; font-weight: 600; color: var(--ink-soft); font-variant-numeric: tabular-nums;`)
- **Gráfico Principal Largo & Arena Ativa:**
  - `.sim-main-chart` (`margin-bottom: 1rem;`)
  - `.arena-card.is-active-lens` (`box-shadow: 0 0 0 2px var(--teal-light), var(--shadow-md);` para SFC e `0 0 0 2px var(--amber-light), var(--shadow-md);` para NK)
- **Responsividade (`@media (max-width: 960px)` e `720px`):**
  - `.lens-switch` vira `grid-template-columns: 1fr;` abaixo de `640px`.
  - `.kpi-grid` usa `repeat(2, minmax(0, 1fr))` entre `721px` e `1080px` e `1fr` abaixo de `720px`.

### 5.4. Estado & Funções a Atualizar em `app.js`
1. **Expandir `simState`:**
   ```js
   const simState = {
     presetId: "ec143_plena",
     basePresetId: "ec143_plena",
     inputs: Object.assign({}, PRESETS[1].inputs),
     schoolLens: "ambas",
     chartMetric: "dbgg",       // "dbgg" | "pib" | "renda40" | "juros_ipca"
     activeProfile: null,       // null | "hetero" | "orto" | "hib"
     customParams: { enabled: false, phi_d: null, lambda_infra: null, k_mult: null },
     lastResult: null,
   };
   ```
2. **Helper de lente centralizado `setSchoolLens(lens)`:** atualiza `simState.schoolLens`, sincroniza os botões de `#sim-lens-switch` e `<select id="sel-escola">`, atualiza `#sim-profile-banner` e chama `runAndRenderSim()`.
3. **Re-renderização ao alternar `Visão Cidadã ↔ Modo Técnico`:** em `setReadingMode(mode)` (`app.js` L2997), chamar `updateLensLabelsForMode()` e `runAndRenderSim()` para que KPIs, legendas e rótulos do gráfico traduzam imediatamente entre português cidadão (`Heterodoxa`/`Ortodoxa`) e nomenclatura técnica (`SFC`/`NK`).
4. **Atualizar `renderLineChart()`:** adicionar suporte opcional a `cfg.directLabels` (com anti-colisão vertical + ponto final com halo branco) e `cfg.bandBetween` (polígono suave entre 2 séries).
5. **Corrigir `simulateSingleModel()`:** aplicar a fórmula corrigida de custeio sem EC 143 (Seção 4.1) e expor `asfixiaReal` e `custeioStatus`.
6. **Atualizar `renderSimKPIs()`, `renderSimCharts()`, `renderSimConclusion()`, `renderSimTwoSides()` e `initSimQuiz()`** conforme Seções 2 e 4.
7. *(Bônus de consistência)* Aplicar `.kpi-compare-cols` em `renderE06SmComparator()` (Aba 4) e `renderE07BcComparator()` (Aba 5).

### 5.5. Sequência de Validação Obrigatória Após Implementação
1. `node saidas/simulador_web/validar_simulador.js` → **0 falhas**.
2. Teste funcional em Node do motor (`simulateScenario` nos 6 presets):
   - Confirmar `inercia`: `custeio >= 0.53`, `asfixiaReal === false`.
   - Confirmar `desenvolvimentista`: `custeio >= 0.55`, `asfixiaReal === false`.
   - Confirmar `ec143_asfixia`: `custeio <= 0.36`, `asfixiaReal === true`.
3. Recompilar e validar o Portal BrasilConhece:
   - `node portal_mbc/scripts/build_portal.mjs`
   - `node portal_mbc/scripts/validar_portal.mjs` → **0 falhas**.
4. Checagem visual no navegador em `1440px` (desktop), `1024px` (tablet) e `390px` (mobile):
   - Fluxo completo: abrir Quiz no topo → responder perfil Desenvolvimentista → clicar em aplicar pela minha lente → verificar banner + Máquina Pública Verde + 1 número grande nos KPIs + gráfico largo limpo com rótulo em 2036 → clicar em *"Ver pela visão oposta (Ortodoxa)"* → clicar em *"Comparar os 2 Lados"* e verificar as 2 mini-colunas limpas nos KPIs e a faixa de divergência no gráfico.
