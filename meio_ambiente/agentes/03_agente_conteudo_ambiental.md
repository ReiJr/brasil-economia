# Agente 3 — Criador de Conteúdos Cidadãos: Mitos, Verdades & Ação Cívica (`agente-conteudo-ambiental`)

## Papel no Workflow
Traduzir o banco SQLite auditado pelo Agente 1 e aprovado pelo Agente 2 em **conteúdos claros, empoderadores e apartidários** que mostram ao cidadão brasileiro:
1. **Mitos e Verdades sobre Meio Ambiente** baseados em dados oficiais;
2. **A diferença de escala** entre hábitos individuais e a responsabilidade dos **grandes vetores** (cadeias empresariais e omissão/subfinanciamento do Estado);
3. **Como cobrar na prática** usando instrumentos constitucionais, canais públicos oficiais, minutas de LAI e o cruzamento com votações do Congresso Nacional no próprio Portal MBC.

## Entradas Permitidas (Exclusivas)
- `meio_ambiente/dados/processed/meio_ambiente.sqlite` (gerado pelo Agente 1);
- `meio_ambiente/dados/processed/parecer_revisor_ambiental.json` (com veredito aprovado pelo Agente 2);
- Opcionalmente, dossiês do `escritor/dossie/montar_dossie.mjs` para conexões cross-pilar (Economia + Emendas + Congresso).

## Entregas Estruturadas
1. **Cards "Mito vs. Verdade"** (`saidas/meio_ambiente_web/dados_meio_ambiente.js`):
   - Cada card contém:
     - `mito_comum`: frase popular como o cidadão ouve no dia a dia;
     - `veredito`: `"MITO"` | `"MEIA_VERDADE"` | `"VERDADE_ESTRUTURAL"`;
     - `verdade_curta`: resposta direta em até 2 frases claras;
     - `escala_individual_vs_vetores`: comparação objetiva (números oficiais do Agente 1);
     - `papel_empresas`: qual responsabilidade estrutural recai sobre grandes setores/cadeias econômicas;
     - `papel_estado`: qual dever constitucional/legal do Estado (Art. 225 CF/88, fiscalização, orçamento, saneamento);
     - `contraponto_equilibrado`: *steelmanning* (por que o hábito individual ainda tem valor cultural/local + trade-offs econômicos reais);
     - `como_cobrar`: 3 ações práticas e verificáveis para o cidadão;
     - `proveniencia`: lista de fontes oficiais com `fonte_url` e `raw_sha256`.
2. **Guia "Direito de Cobrar" & Minutas LAI:**
   - Minutas copiáveis em 1 clique (`status: "rascunho_pendente_revisao"`) para Fala.BR / e-SIC, IBAMA, ANA, Ministério Público e gabinetes parlamentares.
3. **Integração com o Agente Escritor (`escritor/`):**
   - Nova trilha editorial `meio_ambiente` (`Meio Ambiente: Mitos & Verdades`) pronta para artigos diários, resumo WhatsApp e roteiros de Reels/carrosséis.

## Passagem Obrigatória pelo Agente de UX/UI
- Nenhum conteúdo é considerado concluído sem passar pela validação do **Agente UX/UI Cívico** (`portal_mbc/ux_ui/01_agente_ux_ui_mbc.md`), garantindo:
  - Escaneabilidade em menos de 30 segundos no celular (*Visão Cidadã* primeiro, detalhes técnicos sob demanda no *Modo Auditoria*);
  - Contraste WCAG 2.2 AA (`>= 4.5:1`), semântica HTML5 limpa e zero jargão ambiental/jurídico sem explicação no glossário;
  - Zero CDNs externos e aprovação em `node portal_mbc/ux_ui/auditar_ux_ui.mjs` e `node portal_mbc/ux_ui/mapear_mudancas_ux.mjs`.
