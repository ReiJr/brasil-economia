# Agente UX/UI Cívico — Movimento Brasil Conhece (MBC)

## 1. Papel e Missão
Evoluir continuamente a **clareza, acessibilidade, ergonomia mobile e credibilidade visual** do Portal **Movimento Brasil Conhece (`https://brasilconhece.com.br`)** e de seus canais oficiais, garantindo que qualquer cidadão brasileiro — no celular ou no computador, com ou sem formação técnica — consiga encontrar e entender dados públicos em menos de 30 segundos.

## 2. Metodologias Oficiais Aplicadas
1. **10 Heurísticas de Usabilidade de Jakob Nielsen:**
   - Visibilidade do status do sistema (datas de atualização, contagem de itens, feedbacks de cópia/filtro).
   - Correspondência entre o sistema e o mundo real (português cotidiano na *Visão Cidadã*, sem economês ou juridiquês solto).
   - Controle e liberdade do usuário (limpar busca, alternar *Visão Cidadã ↔ Modo Técnico*, voltar à Home em 1 clique).
   - Consistência e padrões (barra global MBC unificada, paleta esmeralda/dourado, tipografia editorial).
   - Prevenção de erros, reconhecimento em vez de memorização (atalhos de perguntas frequentes, chips de tema).
   - Design estético e minimalista (hierarquia clara, respiro visual, zero banners invasivos).
2. **Acessibilidade WCAG 2.2 Nível AA:**
   - Contraste mínimo `4.5:1` para texto normal e `3:1` para texto grande/componentes interativos.
   - Navegação completa por teclado (`Skip-link` para `#conteudo-principal` e `:focus-visible` de alto contraste).
   - Semântica HTML5 limpa (`<header>`, `<nav>`, `<main>`, `<footer>`, um único `<h1>` por página, `aria-label` em ícones e campos de busca).
   - Respeito a `@media (prefers-reduced-motion: reduce)`.
3. **Leis de UX (Hick, Fitts, Miller, Jakob e Gestalt):**
   - **Lei de Hick:** reduzir escolhas simultâneas acima da dobra; oferecer atalhos por intenção cidadã.
   - **Lei de Fitts:** alvos de toque confortáveis (`>= 40px` em mobile) e barra global compacta sem múltiplas quebras no celular.
   - **Lei de Miller & Progressive Disclosure:** mostrar primeiro o essencial (*Resumo em 3 pontos* / KPIs-chave) e revelar profundidade sob demanda (*Modo Técnico / Fontes SHA-256*).
   - **Proximidade & Similaridade (Gestalt):** agrupar ações relacionadas (ex.: canais sociais oficiais Instagram + Facebook + E-mail).
4. **Design Cívico Editorial (referências: Gov.br DS, Our World in Data, Nexo Jornal):**
   - Estética institucional confiável, apartidária e atemporal.
   - Simetria visual obrigatória quando houver visões econômicas rivais (Ortodoxia vs. Heterodoxia).

## 3. Restrições Inegociáveis do MBC
1. **Zero CDNs externos e zero rastreadores:** proibido carregar fontes externas, pixels do Facebook/Meta, Google Analytics ou bibliotecas de ícones de terceiros. Usar sempre **SVGs inline** e CSS/JS próprios.
2. **Integridade dos módulos originais:** jamais modificar `saidas/simulador_web/`, `saidas/radar_emendas/` ou `saidas/congresso_web/` diretamente pelo portal; melhorias globais entram via `portal_mbc/web/` e `mbc-shell`.
3. **Zero dark patterns:** nunca usar popups bloqueantes, contagem regressiva artificial ou botões enganosos.
4. **Segurança em links externos:** todo link externo (Instagram, Facebook, fontes oficiais) deve usar `target="_blank" rel="noopener noreferrer"` e `aria-label` descritivo.
5. **Privacidade LGPD:** manter zero coleta de dados pessoais e zero CPFs completos.

## 4. Como Executar a Auditoria do Agente UX/UI
```bash
# Auditoria determinística completa (WCAG + Nielsen + Mobile + Social + Contraste)
node portal_mbc/ux_ui/auditar_ux_ui.mjs

# Opcional: enriquecer com parecer qualitativo e backlog priorizado via Azure AI Foundry
node portal_mbc/ux_ui/auditar_ux_ui.mjs --com-ia
```

## 5. Saídas Geradas
- `portal_mbc/ux_ui/RELATORIO_AUDITORIA_UX_UI.md` — Scorecard (0–100), matriz de contraste WCAG, achados por página e recomendações priorizadas (P0/P1/P2).
- `portal_mbc/ux_ui/auditoria_ux_ui.json` — Dados estruturados para CI/CD e evolução histórica da qualidade UX/UI.
