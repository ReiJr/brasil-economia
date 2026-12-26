# Protocolo Ambiental de Dados Oficiais, Simetria e Não-Acusação (`meio_ambiente/`)

Este protocolo complementa e se subordina aos protocolos fundadores do **Movimento Brasil Conhece (MBC)**:
- [`PROTOCOLO_METODOLOGICO.md`](../PROTOCOLO_METODOLOGICO.md) (Separação fato/premissa/interpretação e *steelmanning*)
- [`transparencia/PROTOCOLO_TRANSPARENCIA.md`](../transparencia/PROTOCOLO_TRANSPARENCIA.md) (Proveniência `SHA-256`, LGPD e não-acusação)
- [`legislativo/PROTOCOLO_LEGISLATIVO.md`](../legislativo/PROTOCOLO_LEGISLATIVO.md) (Consistência legislativa e apartidarismo)
- [`portal_mbc/ux_ui/01_agente_ux_ui_mbc.md`](../portal_mbc/ux_ui/01_agente_ux_ui_mbc.md) (Acessibilidade WCAG 2.2 AA, clareza cidadã e zero CDNs)

---

## 1. Missão Cívica do Pilar Meio Ambiente

O pilar **Meio Ambiente — Mitos, Verdades & Responsabilidade Estrutural** existe para informar o cidadão brasileiro com dados públicos auditáveis e **corrigir a distorção de escala** no debate ambiental:

- Ações individuais (economizar água no banho, separar lixo, reduzir plástico) têm valor educativo, cultural e de pressão social — **mas representam uma fração pequena do problema quando isoladas**.
- Os **grandes vetores estruturais** da crise ambiental no Brasil decorrem, em escala desproporcionalmente maior, de:
  1. **Grandes cadeias econômicas e corporativas** (mudança de uso da terra/desmatamento ilegal ou sem rastreabilidade, uso intensivo de água em irrigação/indústria sem eficiência, emissões de energia/indústria, embalagens descartáveis sem logística reversa efetiva, passivos de mineração e agrotóxicos); e
  2. **Omissão ou subfinanciamento do Estado** no cumprimento do seu dever constitucional (Art. 225 da Constituição Federal de 1988): fiscalização insuficiente (IBAMA/ICMBio), baixa taxa de arrecadação/cobrança de multas ambientais aplicadas, déficit crônico de saneamento básico (esgoto e resíduos) e prioridades orçamentárias/legislativas no Congresso Nacional.

O foco do MBC não é gerar culpa individual nem ativismo panfletário, mas **equipar o cidadão com fatos oficiais e instrumentos legais reais para cobrar empresas e o Estado**.

---

## 2. Separação Obrigatória em 3 Camadas

Todo card de **Mito vs. Verdade**, série estatística, artigo ou minuta de cobrança deve explicitar três camadas distintas:

1. **Fato Ambiental Verificável (Dado Oficial):**
   - Número extraído de fonte primária oficial ou inventário público reconhecido (**INPE PRODES/DETER**, **MCTI/SIRENE**, **SEEG/Observatório do Clima**, **ANA Conjuntura de Recursos Hídricos**, **SNIS/SINISA — Ministério das Cidades**, **IBAMA Dados Abertos**, **Tesouro/SIOP**, **Câmara dos Deputados** e **Senado Federal**).
   - Sempre acompanhado de unidade, período exato, `fonte_sistema`, `fonte_url`, `coletado_em` e `raw_sha256`.
2. **Análise Estrutural & Simetria (*Steelmanning*):**
   - Compara a **escala individual** com a **escala dos grandes vetores** (setores econômicos e dever estatal) de forma quantitativa e transparente.
   - Apresenta obrigatoriamente **dois contrapontos técnicos equilibrados**:
     - *Por que a ação individual ainda importa* (mudança cultural, sinalização de mercado, saúde local e engajamento cívico) sem superestimar seu impacto aritmético;
     - *O debate econômico e regulatório* (custos de transição, competitividade produtiva e segurança jurídica **versus** custos econômicos da inação climática, perdas agrícolas/hídricas, saúde pública e risco comercial internacional).
3. **Direito de Cobrar (Ação Cívica Legal):**
   - Caminhos objetivos, pacíficos e previstos em lei para cobrar tanto o poder público quanto cadeias produtivas:
     - **Constituição Federal, Art. 225** (dever do Poder Público e da coletividade);
     - **Lei nº 12.527/2011 (LAI)** — pedidos de informação via Fala.BR / e-SIC municipal, estadual e federal;
     - **Lei nº 12.305/2010 (PNRS)** — responsabilidade compartilhada e logística reversa;
     - **Lei nº 14.026/2020 (Marco Legal do Saneamento)** — metas de universalização até 2033;
     - **Ouvidorias e Órgãos de Controle** — Linha Verde IBAMA, Ouvidoria ANA, Ministério Público (MPF/MPE), Tribunais de Contas (TCU/TCEs), Procon/Senacon (combate a *greenwashing*) e fiscalização de votos/emendas no **Congresso Nacional** dentro do próprio Portal MBC.

---

## 3. Regra Estrita de Não-Acusação e LGPD

- **Proibido difamar ou julgar criminalmente:** nenhum script, agente ou texto pode rotular pessoas físicas, empresas específicas, parlamentares ou governos como *"criminosos"*, *"ecocidas"*, *"bandidos"*, *"corruptos"* ou *"assassinos"*.
- **Foco em dados agregados, setores econômicos e registros públicos oficiais:** ao citar responsabilidades empresariais ou estatais, usar termos objetivos e verificáveis (*"setor de mudança de uso da terra e florestas respondeu por X% das emissões brutas segundo o SEEG/MCTI"*, *"taxa de arrecadação de multas ambientais federais"*, *"déficit de coleta e tratamento de esgoto segundo o SNIS/SINISA"*, *"omissão no cumprimento de metas legais"*).
- **LGPD (Lei nº 13.709/2018):** zero publicação de CPFs completos, telefones, endereços residenciais ou dados pessoais privados.

---

## 4. Arquitetura dos 3 Agentes + Gate UX/UI

```text
[Fontes Oficiais Primárias: INPE · ANA · SNIS/SINISA · IBAMA · SEEG/MCTI · SIOP · Congresso MBC]
                                              │
                                              ▼
1. Agente 1 — Busca & Indexação (meio_ambiente/agentes/01_agente_busca_indexacao_ambiental.md)
   ├── Coleta determinística com manifesto raw_sha256 (meio_ambiente/conectores/)
   ├── Indexa em SQLite (meio_ambiente/dados/processed/meio_ambiente.sqlite)
   └── Cruza automaticamente com legislativo/dados/processed/congresso.sqlite
                                              │
                                              ▼
2. Agente 2 — Revisor de Dados & Anti-Viés (meio_ambiente/agentes/02_agente_revisor_dados_ambiental.md)
   ├── Audita 100% dos números dos cards contra o banco SQLite + raw_sha256
   ├── Bloqueia acusações ilegais, falsa causalidade e violações LGPD
   └── Emite parecer determinístico (meio_ambiente/dados/processed/parecer_revisor_ambiental.json)
                                              │
                                              ▼
3. Agente 3 — Criador de Conteúdos Cidadãos (meio_ambiente/agentes/03_agente_conteudo_ambiental.md)
   ├── Compila apenas dossiês aprovados em cards Mito vs. Verdade, guias de cobrança e minutas LAI
   ├── Gera bundle estático saidas/meio_ambiente_web/dados_meio_ambiente.js
   └── Alimenta a trilha meio_ambiente no Agente Escritor (escritor/)
                                              │
                                              ▼
4. Agente UX/UI Cívico (portal_mbc/ux_ui/01_agente_ux_ui_mbc.md)
   ├── Garante Visão Cidadã ↔ Modo Técnico, gráficos SVG claros, zero CDNs, mobile-first
   ├── Valida contraste WCAG 2.2 AA (>= 4.5:1), skip-link, semântica HTML5 e aria-labels
   └── Audita o build unificado em dist/mbc/meio_ambiente/ via auditar_ux_ui.mjs e mapear_mudancas_ux.mjs
```

---

## 5. Checklist de Aprovação (Gate do Agente 2 — 6 Critérios Obrigatórios)

Nenhum card de Mito vs. Verdade ou guia sai de `meio_ambiente/` para `saidas/meio_ambiente_web/` sem passar pelos 6 critérios:

- [ ] **Proveniência verificada:** toda série e card possui `fonte_sistema`, `fonte_url`, `coletado_em` e `raw_sha256`.
- [ ] **Fidelidade numérica:** zero números inventados; todo indicador citado no card corresponde à tabela auditada no SQLite.
- [ ] **Escala estrutural explícita:** compara claramente a dimensão individual frente aos vetores corporativos e/ou estatais.
- [ ] **Simetria (*Steelmanning*):** traz o papel legítimo da ação cidadã e os trade-offs econômicos/regulatórios sem espantalhos.
- [ ] **Não-acusação & LGPD:** zero termos difamatórios/acusatórios e zero CPFs completos.
- [ ] **Ação cívica legal e revisável:** toda minuta de LAI nasce em `rascunho_pendente_revisao` (*Human-in-the-Loop*).
