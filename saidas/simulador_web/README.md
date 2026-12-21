# Brasil Economia — Simulador Web Interativo Aberto (v5 · Visão Cidadã vs. Modo Técnico)

Aplicação web estática, aberta e 100% autocontida (zero CDNs, zero backend, zero rastreadores) para divulgação acessível de dados econômicos oficiais do Brasil (`1989–2026*`) e comparações internacionais (`1990–2025`), com simulação interativa de política econômica (`2027–2036`) sob duas escolas rivais (**Pós-Keynesiana / SFC** vs. **Novo-Keynesiana / BCB**).

---

## Novidades da v5 (Experiência Cidadã & Interatividade)

- **`Visão Cidadã` (`Direto ao Ponto`) ↔ `Modo Técnico` (`Dados & Modelos`):**
  - Na **Visão Cidadã** (padrão), cada aba analítica traz um card **"Resumo em 3 Pontos — O que isso muda na sua vida"**, faixas **"Em uma frase:"** traduzindo cada gráfico principal em português cotidiano e um botão discreto **"Ativar Modo Técnico →"** para abrir tabelas completas, equações, laboratório de premissas ($\phi_d, \lambda_{\text{infra}}, k$) e downloads CSV.
- **Aba 2 (Simulador Interativo `2027–2036`) totalmente guiada:**
  - **Guia visual em 3 passos** (*1. Escolha um plano pronto → 2. Ajuste do seu jeito → 3. Compare os dois lados*);
  - **Card Explicativo Dinâmico da Ação Político-Econômica:** logo abaixo dos 6 botões de plano, explica a corrente econômica, o que o plano faz na prática, a aposta principal, o maior risco e destaca em tempo real quais controles foram personalizados pelo usuário;
  - **Conclusão Inteligente (Escolha + Parâmetros → Impacto Real):** veredito em 1 frase + selo de status, tradução direta *No bolso do cidadão comum* (renda dos 40% mais pobres, juros, inflação e serviços públicos), alertas ativos (Gatilho EC 143, piso histórico de custeio `0,51%` PIB, DBGG > `115%`) e próximo ajuste sugerido;
  - **Seção "Qual Lado Faz Mais Sentido para Você?":** **Arena Lado a Lado** julgando a combinação atual do usuário sob a visão Desenvolvimentista/SFC vs. Ortodoxa/NK + **Mini-Quiz Interativo Apartidário** (3 perguntas rápidas) com ponto forte, teste de estresse do lado oposto e 2 botões diretos para aplicar seu plano ou testar o lado contrário no simulador!

---

## Estrutura de Navegação (Sidebar Lateral Fixa + 9 Abas)

1. **O Brasil em Números (`1989–2026*`)** — 5 nós estruturais e 4 gráficos essenciais (PIB/FBKF/Indústria, Juros/DBGG, Obras `GND 4` vs. `GND 5`, Trabalho PNAD-C `2012–2026Q3`).
2. **Simulador Interativo (`2027–2036`)** — Guia em 3 passos, 6 ações político-econômicas explicadas, 5 alavancas cidadãs, conclusão personalizada, Arena 2 Lados e Mini-Quiz apartidário.
3. **Superávit/Déficit vs. Juros (`Estudo 05`)** — dispersão de 16 países, decomposição do **"Resíduo Brasil" (`+3,29` a `+4,08 p.p.`)** e Projeções Locais do efeito bumerangue dos juros.
4. **Produtividade, Poupança & SM (`Estudo 06`)** — *Growth Accounting* e *Shift-Share* (11 países) + 4 Motores de Produtividade, Poupança Pública vs. Privada + Granger + Paradoxo da Parcimônia (`P1` vs. `P2`), e **Comparador das 5 Regras do Salário Mínimo (`2027–2036`)**.
5. **Banco Central (`1989–2026`, `Estudo 07`)** — Metas CMN vs. IPCA, Selic vs. Regra de Taylor Dinâmica (`2002–2026`), Reservas Internacionais, Explorador dos 5 Episódios (*Erros & Acertos*), **Comparador dos 4 Modelos de BC (`2027–2036`, SFC vs. NK)** e as 5 fronteiras do futuro dos Bancos Centrais (`2025–2035`).
6. **Brasil vs. Mundo & O "Pós" da Austeridade (`Estudos 02 e 03`)** — corrida da convergência (`1990–2024`, 7 países) e 14 episódios históricos de austeridade (`1985–2025`).
7. **A Década dos Tetos (`2016–2026`, `Estudo 04`)** — regimes reais + contrafactuais da EC 95 rígida (*shutdown* e choque de `-24%` a `-27%` em 2020) e PEC da Transição extrapolada vs. LC 200.
8. **Glossário Econômico (`46 termos`)** — busca instantânea, filtros por 5 categorias e links clicáveis `(?)`.
9. **Metodologia, Fontes e Limitações** — guia das duas escolas, equações formais (Modo Técnico), críticas ortodoxa e heterodoxa (Agente 3) e central de downloads CSV/JSON.

---

## Como Abrir, Validar e Recompilar

- **Localmente (10 segundos):** abra `index.html` em qualquer navegador moderno (100% offline).
- **Validar Simulador Web:** `node saidas/simulador_web/validar_simulador.js`
- **Recompilar & Validar Portal BrasilConhece (`dist/mbc/`):** `node portal_mbc/scripts/build_portal.mjs` e `node portal_mbc/scripts/validar_portal.mjs`.
