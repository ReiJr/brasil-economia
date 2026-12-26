# Módulo Meio Ambiente — Mitos, Verdades & Responsabilidade Estrutural (`meio_ambiente/`)

Pilar consultivo, aberto, apartidário e auditável do **Movimento Brasil Conhece (MBC)** dedicado a desmistificar o debate ambiental brasileiro com dados oficiais e mostrar ao cidadão que, além das ações individuais, ele tem o **direito constitucional (Art. 225 CF/88) e ferramentas práticas** para cobrar os **grandes vetores estruturais** — grandes cadeias empresariais e o Estado quando omisso em sua obrigação de fiscalizar, investir e proteger.

> Leia o protocolo obrigatório antes de contribuir: [`PROTOCOLO_AMBIENTAL.md`](PROTOCOLO_AMBIENTAL.md).

## Arquitetura dos 3 Agentes + Gate UX/UI
1. **Agente 1 — Busca & Indexação (`agentes/01_agente_busca_indexacao_ambiental.md`):** coleta séries oficiais (ANA, SEEG/MCTI, INPE PRODES, SNIS/SINISA, IBAMA, Tesouro/SIOP), registra manifesto `SHA-256` em `dados/raw/`, indexa em `dados/processed/meio_ambiente.sqlite` e cruza com `legislativo/dados/processed/congresso.sqlite`.
2. **Agente 2 — Revisor de Dados & Anti-Viés (`agentes/02_agente_revisor_dados_ambiental.md`):** audita proveniência, consistência numérica, simetria (*steelmanning*), não-acusação e LGPD, emitindo parecer formal em `dados/processed/PARECER_REVISOR_AMBIENTAL.md`.
3. **Agente 3 — Criador de Conteúdos (`agentes/03_agente_conteudo_ambiental.md`):** gera os cards de **Mitos & Verdades**, gráficos comparativos de escala, guia **"Como Cobrar Empresas e o Estado"**, minutas LAI e o bundle web `saidas/meio_ambiente_web/dados_meio_ambiente.js`, além de alimentar a trilha `meio_ambiente` no `escritor/`.
4. **Agente UX/UI Cívico (`portal_mbc/ux_ui/01_agente_ux_ui_mbc.md`):** audita acessibilidade WCAG 2.2 AA, mobile-first, contraste e integração plug-and-play em `dist/mbc/meio_ambiente/`.

## Pré-requisitos
- **Node.js 22.5+ / 24+** (usa `node:sqlite`, `node:crypto` e `fetch` nativos — **zero dependências npm externas**).

## Fluxo de Execução (1 comando por etapa)

```bash
# 1. Pipeline completo do Pilar Meio Ambiente (Agente 1 -> Agente 2 -> Agente 3)
node meio_ambiente/rodar_pipeline.mjs

# 2. (Opcional, com internet) Tentar atualização ao vivo de APIs públicas abertas (INPE/IBAMA/Câmara)
node meio_ambiente/conectores/coletar_dados_ambientais.mjs --online

# 3. Validar o módulo web e rodar testes automatizados
node meio_ambiente/testes/rodar_testes.mjs
node saidas/meio_ambiente_web/validar_meio_ambiente.js

# 4. Recompilar o Portal MBC unificado e rodar Auditoria UX/UI obrigatória
node portal_mbc/scripts/build_portal.mjs
node portal_mbc/scripts/validar_portal.mjs
node portal_mbc/ux_ui/auditar_ux_ui.mjs
node portal_mbc/ux_ui/mapear_mudancas_ux.mjs
```
