# Estudo 02 — Análise Econométrica Expandida (Fase 2) & Modelagem Macroeconômica Profunda em GPU

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Status:** Concluído — Entregável 1 executado e validado localmente; Entregável 2 (Notebook GPU Colab Pro + `colab_bundle.zip`) testado localmente sem erros e pronto para execução em GPU A100/L4/T4.  
**Base de dados:** 40/40 séries oficiais validadas na Fase 2 em `dados/processed/` (`painel_trimestral_expandido.csv`, `painel_anual_expandido.csv`, `painel_internacional_wdi_pwt.csv`, `painel_trabalho_estrutural_ibge.csv` e `painel_mensal_bcb.csv`).

---

## 1. Arquitetura em Dois Entregáveis

### Entregável 1 — Econometria e Diagnóstico Comparado Expandido (CPU Local)
Resolve as variáveis omitidas do Estudo Piloto 01 em 4 blocos auditáveis:
1. **Bloco 1 (SVAR-X e Projeções Locais com Controles Externos):** compara diretamente **sem** vs. **com** `IC-Br US$`, `Termos de Troca`, `FEDFUNDS` e `EMBI+` na mesma amostra (`1998–2025Q4` e `1998–2024Q2`).
2. **Bloco 2 (Política Fiscal Real e Canal de Crédito):** separa **Investimento Público `GND 4`** (obras/capital fixo) do Investimento Total contaminado por `GND 5` em 2020 (`1,38%` vs. `0,55%` do PIB), testa `Resultado Primário` convencionado e estima o canal de `Spread Bancário` e `Crédito Livre vs. Direcionado`.
3. **Bloco 3 (Diagnóstico Internacional `1990–2024`):** analisa o hiato de convergência do Brasil frente a Coreia do Sul, China, Polônia, Chile, México e EUA usando **PTF (PWT 11.0)**, FBKF, Poupança, Indústria, Manufaturados, Alta Tecnologia, Abertura Comercial e P&D.
4. **Bloco 4 (Mercado de Trabalho Estrutural `2012Q1–2026Q3`):** testa quebras pré/pós-Reforma Trabalhista (`2017Q4`) e pós-Pandemia (`2020Q2`) controlando pelo hiato do PIB e sazonalidade sobre formalidade, conta própria ("uberização"), sem carteira, informalidade oficial (`IBGE 8529`), desocupação e rendimento real habitual.

### Entregável 2 — Notebook GPU Profundo para Google Colab Pro (`A100` / `L4` / `T4`)
Contém dois modelos genuinamente intensivos em GPU em **PyTorch CUDA**, com o núcleo matemático 100% validado localmente antes da entrega:
1. **Módulo GPU 1 — BVAR Bayesiano com Prior de Minnesota (`float64`, `10.000` draws em lote):** 9 variáveis com comparação de regimes (`2003–2014` vs. `2015–2025`) + extensão de 10 variáveis (`2009–2025`) incorporando `GND 4` e `Crédito Total`.
2. **Módulo GPU 2 — ABM/HANK Heterogêneo Massivo (até `500.000` famílias + `20.000` firmas em 3 setores):** calibrado ao baseline real Brasil `2025Q4`, comparando **4 Pacotes de Política** (Austeridade, Desenvolvimentista, Produtividade & Crédito, Pacto Híbrido) em métricas macro + distributivas (Gini, renda dos 40% mais pobres, formalidade vs. conta própria, falência industrial) + **grade de sensibilidade de 36 combinações** ($\phi_d \times \lambda_{\text{infra}}$).

---

## 2. Como Rodar o Notebook no Google Colab Pro (3 Passos Simples)

1. Abra o Google Colab e faça upload do notebook **`estudos/02_analise_avancada_gpu/colab_gpu_macro_brasil.ipynb`**.
2. No menu do Colab, clique em **Ambiente de execução → Alterar tipo de ambiente de execução** e escolha **GPU A100** (escala máxima: `500.000` famílias) ou **L4 / T4** (`200.000` famílias).
3. Clique em **Ambiente de execução → Executar tudo**. Quando solicitado na Célula 2, selecione **`estudos/02_analise_avancada_gpu/colab_bundle.zip`**.
4. Ao terminar, o Colab baixará automaticamente **`resultados_colab_gpu.zip`**. Extraia esse arquivo em **`estudos/02_analise_avancada_gpu/resultados_colab/`** no seu workspace para a auditoria final do **Agente 3 (Revisor Crítico)**.

---

## 3. Mapa de Arquivos

| Arquivo | Função |
| :--- | :--- |
| `02_analise_avancada.md` | Relatório técnico completo dos 4 blocos + documentação e validação dos 2 módulos GPU. |
| `colab_gpu_macro_brasil.ipynb` | Notebook pronto para Google Colab Pro (A100/L4/T4, PyTorch CUDA, exportação automática). |
| `colab_bundle.zip` | Pacote com os CSVs oficiais da Fase 2 para upload em 1 clique no Colab. |
| `scripts/rodar_econometria_expandida.py` | Script local reproduzível do Entregável 1 (4 blocos + HTML/SVG). |
| `scripts/testar_nucleo_gpu_local.py` | Núcleo matemático PyTorch dos 2 módulos GPU + validação local na CPU. |
| `scripts/gerar_colab_notebook_e_bundle.py` | Gerador programático de `colab_gpu_macro_brasil.ipynb` e `colab_bundle.zip`. |
| `resultados/painel_visual_estudo02.html` | Painel visual interativo autocontido (SVG puro, sem CDNs). |
| `resultados/*.csv` e `*.json` | Tabelas auditáveis completas e `validacao_local_gpu.json`. |
