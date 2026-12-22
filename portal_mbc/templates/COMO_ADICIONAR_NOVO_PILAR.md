# Como Adicionar Automaticamente Novos Estudos ou Novos Pilares ao Portal MBC

O Portal **Movimento Brasil Conhece (MBC)** possui **Auto-Descoberta & Auto-Indexação** executada em todo `git push` no GitHub Actions.

---

## Caso 1 — Subir um novo Estudo dentro de Economia (ex.: Estudo 08)
1. Adicione o estudo em `estudos/08_nome_do_estudo/` e a nova aba (`data-tab="tab-estudo08"` + `<section id="tab-estudo08">`) em `saidas/simulador_web/index.html`.
2. Faça `git push` para `main`.
3. **O que acontece automaticamente:**
   - `portal_mbc/scripts/descobrir_modulos.mjs` detecta a nova aba e seu resumo cidadão;
   - A Home, a Busca Global, `api/v1/economia.json`, `sitemap.xml`, `llms.txt` e `llms-full.txt` (Google + Gemini) são atualizados sozinhos;
   - O **Agente UX/UI** (`portal_mbc/ux_ui/mapear_mudancas_ux.mjs`) audita a novidade e publica o resumo no GitHub Actions.

---

## Caso 2 — Criar um Novo Pilar inteiro (ex.: STF / Judiciário)
1. Crie sua aplicação web autocontida (zero CDNs externos) em `saidas/stf_web/index.html` (e seus arquivos CSS/JS).
2. *(Recomendado)* Copie `portal_mbc/templates/modulo.mbc.example.json` para `saidas/stf_web/modulo.mbc.json` e ajuste título, descrição, KPIs e links.
   - *(Mesmo sem `modulo.mbc.json`, qualquer pasta `saidas/*_web/index.html` já é descoberta automaticamente!)*
3. Faça `git push` para `main`.
4. **O que acontece automaticamente (sem editar nenhum arquivo de `portal_mbc/`):**
   - `build_portal.mjs` copia o módulo para `dist/mbc/stf/` e injeta a barra global MBC (mantendo `saidas/stf_web/` 100% intacto);
   - A **Barra Global** (Desktop + Mobile 2 faixas + Menu Gaveta `☰ Menu`) exibe o novo item **STF** automaticamente via `mbc-nav-manifest.js`;
   - A **Home** renderiza o novo card de Pilar na grade responsiva;
   - A **Busca Global**, **API v1**, **`sitemap.xml`**, **`llms.txt` / `llms-full.txt`** e o **Auditor UX/UI** passam a indexar e validar o novo pilar automaticamente!
