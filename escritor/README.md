# Módulo Agente Escritor Cross-Pilar (`escritor/`)

Conecta os **3 pilares do Movimento Brasil Conhece (MBC)** — **Economia**, **Emendas Parlamentares** e **Dia Legislativo Federal (Congresso)** — em **Boletins Cidadãos** auditáveis, apartidários e prontos para Web, PWA e compartilhamento no WhatsApp.

> Leia o protocolo obrigatório: [`PROTOCOLO_ESCRITOR.md`](PROTOCOLO_ESCRITOR.md).

## Como funciona (3 estágios)

1. **Montador Determinístico (`escritor/dossie/montar_dossie.mjs`):** cruza `dados_simulador_audit.json`, `radar_emendas.sqlite` e `congresso.sqlite` sem IA e grava dossiês fechados com hashes `SHA-256`.
2. **Gerador de Boletins (`escritor/gerar_boletins.mjs`):**
   - **Modo padrão (offline/determinístico):** compila sínteses em 4 blocos + simetria econômica + resumo WhatsApp.
   - **Modo Azure AI Foundry (`--com-ia`):** envia apenas o dossiê fechado ao endpoint do Azure AI Foundry, gerando rascunhos em status `rascunho_pendente_revisao`.
3. **Gate Editorial (`escritor/validador_editorial.mjs`):** bloqueia termos acusatórios, falsa causalidade entre votos e emendas, quebra de simetria econômica e violações LGPD.

## Comandos

```bash
# 1. Gerar dossiês + boletins determinísticos (offline)
node escritor/gerar_boletins.mjs

# 2. (Opcional) Gerar rascunhos enriquecidos via Azure AI Foundry
# AZURE_AI_ENDPOINT=https://<recurso>.openai.azure.com AZURE_AI_API_KEY=... AZURE_AI_DEPLOYMENT=gpt-4o-mini
node escritor/gerar_boletins.mjs --com-ia

# 3. Rodar testes do módulo escritor/
node escritor/testes/rodar_testes.mjs
```
