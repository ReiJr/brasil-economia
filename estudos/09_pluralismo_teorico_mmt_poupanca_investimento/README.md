# Estudo 09 — Pluralismo Teórico: MMT, Moeda Endógena, Balanços Setoriais e Financiamento da FBKF no Brasil

**Status:** Concluído e auditado (**v2 — Dezembro/2026**, aprovado pelo Agente 3)  
**Execução:** 100% reproduzível em CPU local (`SEED = 202509`, `<15 s`, sem necessidade de GPU/Colab)

---

## Estrutura de Arquivos

- **Etapa 1 — Curadoria Bibliográfica (Agente 1):** [`01_curadoria_mmt_e_heterodoxia.md`](./01_curadoria_mmt_e_heterodoxia.md)  
  Mapeamento com fontes verificadas: Solow (1956, efeito real de nível ≠ Fundos Emprestáveis), MMT internacional e brasileira (Lerner, Wray, Kelton, Mitchell, Mosler, Dalto, Deccache, Conceição, Rezende), Moeda Endógena (BoE 2014, BIS Borio & Disyatat 2011/2015, Keynes 1937 *Finance vs. Funding*, Godley & Lavoie, Graziani), Supermultiplicador Sraffiano (Serrano, Freitas, Summa, Braga), Hierarquia Monetária & Restrição Externa na Periferia (Thirlwall, Bresser-Oreiro, Fritz-Paula-Prates, Vernengo, Sylla) e SFC Ecológico (Mazzucato, Dafermos et al.).
- **Etapa 2 — Modelagem Contábil e Econométrica (Agente 2):** [`02_analise_balancos_setoriais_financiamento.md`](./02_analise_balancos_setoriais_financiamento.md)  
  5 blocos empíricos sobre séries oficiais auditadas (IBGE, BCB SGS, STN/RTN, FGV IBRE, WDI e PWT):
  1. **Bloco 1:** Balanços Setoriais de Wynne Godley (`2002–2026*`, erro contábil = `0,00`);
  2. **Bloco 2:** Moeda Endógena (`1995–2026*`, `M4/Base: 10,9x → 36,9x`) + **v2 Passivo Interno Líquido do BCB (`SGS 4516/4481 = 13,02%` PIB / `R$ 1,76 tri` em `2026*`)** separado das Compromissadas Privadas M3 (`1,19%`);
  3. **Bloco 3:** Re-auditoria Crítica do Teste de Granger (`11 países + Brasil`, prova algébrica do resíduo de estoques `F = 25,551`);
  4. **Bloco 4:** *Horse Race* OLS-HAC + Decomposição Exata de Shapley dos 4 blocos determinantes da FBKF (`2004Q1–2026Q3` e `2010Q1–2026Q3`);
  5. **Bloco 5 (v2):** Investimento Público Consolidado (**Observatório de Política Fiscal — FGV IBRE `1947–2025`**, União + Estados + Municípios + Estatais Federais) e teste empírico de *crowding-in* vs. *crowding-out* (`1997–2025` e `2008–2025`).
- **Etapa 3 — Parecer Crítico Anti-Viés (Agente 3):** [`03_parecer_critico.md`](./03_parecer_critico.md)  
  Auditoria com *Steelmanning Triplo* (Heterodoxia/MMT, Ortodoxia/NK e Periferia/Restrição Externa), verificação SHA-256 bit-a-bit, Matriz de Trade-Offs e Adendo v2.

## Como Reproduzir (100% Offline após Coleta Oficial)

```bash
python estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_balancos_financiamento.py
python estudos/09_pluralismo_teorico_mmt_poupanca_investimento/scripts/rodar_estudo09_v2_enriquecido.py
python saidas/simulador_web/gerar_dados_simulador.py
node saidas/simulador_web/validar_simulador.js
node portal_mbc/scripts/build_portal.mjs
node portal_mbc/scripts/validar_portal.mjs
```

## Saídas Auditadas (`resultados/`)

- `bloco1_balancos_setoriais_godley_brasil.csv` & `bloco1_fases_godley_brasil.csv`
- `bloco2_moeda_endogena_brasil.csv` *(inclui `SGS 4516` e `SGS 4481`)*
- `bloco3_reauditoria_granger_11paises.csv`
- `bloco4_horse_race_fbkf_brasil.csv` & `bloco4_shapley_resumo.csv`
- `bloco5_investimento_publico_amplo_fgv.csv` & `bloco5_crowding_in_out_regressoes.csv`
- `resultados_estudo09.json`
