# Módulo de Transparência e Rastreabilidade de Emendas (`transparencia/`)

Módulo consultivo, aberto e auditável do repositório `brasil_economia` para integrar dados públicos de emendas parlamentares, identificar lacunas de transparência e gerar minutas fundamentadas via **Lei de Acesso à Informação (Lei nº 12.527/2011)**.

> Leia o protocolo obrigatório antes de contribuir: [`PROTOCOLO_TRANSPARENCIA.md`](PROTOCOLO_TRANSPARENCIA.md).

## Pré-requisitos
- **Node.js 22.5+ / 24+** (usa `node:sqlite`, `fetch` e `node:crypto` nativos — **zero dependências npm externas**).
- *(Opcional)* Variável de ambiente `CGU_API_KEY` (chave gratuita cadastrada no Portal da Transparência do Governo Federal) para habilitar a consulta direta às APIs da CGU e CEIS/CNEP.

## Fluxo de Execução (1 comando por etapa)

1. **Construir o banco SQLite determinístico (piloto + arquivos em `dados/raw/`):**
   ```bash
   node transparencia/banco/construir_banco.mjs
   ```
2. **(Opcional, com acesso à internet) Enriquecer ao vivo via BrasilAPI (CNPJ/QSA), PNCP e Querido Diário:**
   ```bash
   node transparencia/conectores/enriquecer_ao_vivo.mjs
   ```
3. **Detectar lacunas de transparência e gerar minutas de pedidos LAI (pendentes de revisão humana):**
   ```bash
   node transparencia/lai/gerar_lacunas_e_lai.mjs
   ```
4. **Compilar o portal web estático consultivo (`saidas/radar_emendas/`):**
   ```bash
   node saidas/radar_emendas/gerar_dados_radar.mjs
   ```
5. **Rodar toda a suíte de testes e validações:**
   ```bash
   node transparencia/testes/rodar_testes.mjs
   node saidas/radar_emendas/validar_radar.js
   ```

## Arquitetura dos 5 Agentes (`transparencia/agentes/`)
- `01_agente_busca.md` — Busca e descoberta de fontes públicas.
- `02_agente_indexacao.md` — Extração estruturada de PDFs/Diários Oficiais com citação literal obrigatória.
- `03_agente_codigo_conectores.md` — Engenharia e manutenção de conectores e testes.
- `04_agente_lacunas_lai.md` — Detector de lacunas objetivas e rascunhos de LAI.
- `05_agente_publicacao.md` — Compilação da interface web cidadã/auditoria com proveniência obrigatória.
