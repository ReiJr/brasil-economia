# Brasil Economia — Simulador Web Interativo Aberto (v4 · 9 Abas + Sidebar Lateral)

Aplicação web estática, aberta e 100% autocontida (zero CDNs, zero backend, zero rastreadores) para divulgação acessível de dados econômicos oficiais do Brasil (`1989–2026*`) e comparações internacionais (`1990–2025`), com simulação interativa de política econômica (`2027–2036`) sob duas escolas rivais (**Pós-Keynesiana / SFC** vs. **Novo-Keynesiana / BCB**).

---

## Estrutura de Navegação (Sidebar Lateral Fixa + Menu Gaveta Mobile)

A barra lateral esquerda reúne o toggle global **`Modo Cidadão (Simples)` ↔ `Modo Aprofundado (Dados & Escolas)`**, links rápidos e as **9 abas temáticas** — cada uma com texto explicativo de contexto, gráficos SVG interativos com tooltips e bloco final de **Conclusões (onde economistas convergem vs. divergem)**:

1. **O Brasil em Números (`1989–2026*`)** — os 5 nós estruturais e os 4 gráficos essenciais (PIB/FBKF/Indústria, Juros/DBGG, Obras `GND 4` vs. `GND 5`, Trabalho PNAD-C `2012–2026Q3`).
2. **Simulador Interativo (`2027–2036`)** — 6 presets em 1 clique, 5 alavancas cidadãs, laboratório de premissas ($\phi_d, \lambda_{\text{infra}}, k$), selo do Gatilho EC 143 e Termômetro da Máquina Pública (piso histórico `0,51%` PIB).
3. **Superávit/Déficit vs. Juros (`Estudo 05`)** — gráfico de dispersão interativo de 16 países, decomposição do **"Resíduo Brasil" (`+3,29` a `+4,08 p.p.`)** e Projeções Locais do efeito bumerangue dos juros.
4. **Produtividade, Poupança & SM (`Estudo 06`)** — *Growth Accounting* e *Shift-Share* (11 países) + 4 Motores de Produtividade, espelho da Poupança Pública vs. Privada + Granger + Paradoxo da Parcimônia (`P1` vs. `P2`), e **Comparador Interativo das 5 Regras do Salário Mínimo (`2027–2036`)**.
5. **Banco Central (`1989–2026`, `Estudo 07`)** — Linha do Tempo (`Metas CMN vs. IPCA`, `Selic vs. Regra de Taylor Dinâmica 2002–2026` e `Reservas US$ bi`), Scorecard das 8 Fases/Gestões, Explorador dos 5 Episódios Controvertidos (*Erros & Acertos*), **Comparador dos 4 Modelos de Banco Central (`2027–2036`, SFC vs. NK)** e as 5 fronteiras do futuro dos Bancos Centrais (`2025–2035`).
6. **Brasil vs. Mundo & O "Pós" da Austeridade (`Estudos 02 e 03`)** — corrida da convergência (`1990–2024`, 7 países) e explorador dos 14 episódios históricos de austeridade (`1985–2025`).
7. **A Década dos Tetos (`2016–2026`, `Estudo 04`)** — regimes reais + contrafactuais da EC 95 rígida (*shutdown* e choque de `-24%` a `-27%` em 2020) e PEC da Transição extrapolada vs. LC 200.
8. **Glossário Econômico (`46 termos`)** — busca instantânea, filtros por 5 categorias e links clicáveis `(?)` espalhados pelas abas com definição simples, exemplo real do Brasil e síntese do debate.
9. **Metodologia, Fontes e Limitações** — guia das duas escolas, equações formais (Modo Aprofundado), críticas ortodoxa e heterodoxa (Agente 3) e central de downloads CSV/JSON.

---

## Como Abrir Localmente e Publicar no GitHub Pages

- **Localmente (10 segundos):** dê **duplo clique** em `index.html` em qualquer navegador moderno (não requer internet nem servidor).
- **GitHub Pages (2 minutos):** suba `index.html`, `styles.css`, `app.js` e `dados_simulador.js` para um repositório público e ative **Settings → Pages → Deploy from a branch (`main`)**.
- **Regenerar dados offline:** execute `python saidas/simulador_web/gerar_dados_simulador.py` (lê exclusivamente de `dados/processed/` e `estudos/01..07/resultados/`).
- **Recompilar Portal BrasilConhece (`dist/mbc/`):** execute `node portal_mbc/scripts/build_portal.mjs` e valide com `node portal_mbc/scripts/validar_portal.mjs`.
