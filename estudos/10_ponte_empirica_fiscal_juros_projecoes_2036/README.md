# Estudo 10 — Ponte Empírica (`Fiscal vs. Juros` × `Projeções 2027–2036`)

**Status:** Concluído e auditado (**Aprovado com ressalvas metodológicas explícitas pelo Agente 3 — Dezembro/2026**)  
**Execução:** 100% reproduzível em CPU local (`SEED = 202510`, `~1,17 s` incluindo `5.000` sorteios Monte Carlo vetorizados — **sem necessidade de GPU/Colab**)

---

## Pergunta Central

Ao confrontar a **Aba 3 (`Estudo 05 — Fiscal vs. Juros`, 1999–2026 + 16 países)** com a **Aba 2 (`Projeções 2027–2036`, motor dual `SFC` vs. `NK` v6.2)**, quanto da projeção de cada escola decorre de **relações empiricamente observadas no Brasil** e quanto decorre de **premissas teóricas próprias de cada escola**?

## Arquivos do Estudo

- **Script reproduzível (`SEED = 202510`, 100% offline):** [`scripts/rodar_estudo10_ancora_empirica.py`](./scripts/rodar_estudo10_ancora_empirica.py)
- **Relatório Técnico Completo (Agente 2):** [`02_analise_ponte_empirica_2036.md`](./02_analise_ponte_empirica_2036.md)
- **Parecer Crítico Anti-Viés & Crítica de Lucas (Agente 3):** [`03_parecer_critico.md`](./03_parecer_critico.md)
- **Saídas Auditadas (`resultados/`):**
  - `bloco1_parametros_empiricos_estudo05_09.csv` *(re-estimações HAC/TWFE/LP Brasil `1999–2026` + `16 países` + Resíduo Brasil)*
  - `bloco2_comparacao_9presets_sfc_nk_empirico.csv` *(`SFC`, `NK`, `Âncora Empírica [P10–P90]` e Aderência ao Padrão Histórico `0–100`)*
  - `bloco3_trajetorias_2026_2036_empirico.csv` *(séries anuais `2026–2036` dos 9 presets para `SFC`, `NK`, `EMP` + bandas `[P10–P90]`)*
  - `bloco4_decomposicao_divergencia_escolas.csv` *(Decomposição Shapley Exata dos 4 blocos de premissas)*
  - `resultados_estudo10.json`

## Como Reproduzir

```bash
python estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/scripts/rodar_estudo10_ancora_empirica.py
python saidas/simulador_web/gerar_dados_simulador.py
node saidas/simulador_web/validar_simulador.js
node portal_mbc/scripts/build_portal.mjs
node portal_mbc/scripts/validar_portal.mjs
```
