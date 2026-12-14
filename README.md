# Brasil Economia (1989–2036): Dados Oficiais, Simulador Aberto e Pesquisa Anti-Viés

> **Projeto aberto, auditável e reproduzível** sobre o desempenho macroeconômico e estrutural do Brasil desde a redemocratização (1989) até o presente — confrontando sistematicamente **diagnósticos ortodoxos/mainstream e heterodoxos/desenvolvimentistas** contra as **mesmas séries estatísticas oficiais**, econometria aberta e simulações em CPU e GPU.

- **Simulador Web Interativo (8 abas + Glossário de 38 termos):** [`saidas/simulador_web/index.html`](saidas/simulador_web/index.html) *(publicado automaticamente no GitHub Pages via `.github/workflows/deploy-pages.yml`)*
- **Protocolo Anti-Viés Obrigatório:** [`PROTOCOLO_METODOLOGICO.md`](PROTOCOLO_METODOLOGICO.md)
- **Quer colaborar, auditar um número ou propor um estudo?** Leia [`CONTRIBUTING.md`](CONTRIBUTING.md)

---

## O que Você Encontra Neste Repositório

### 1. Simulador Web Interativo (`saidas/simulador_web/`)
Aplicação 100% estática (HTML/CSS/JS puro, zero CDNs, funciona offline e no celular) com dois níveis de leitura:
- **Modo Cidadão (Simples):** linguagem acessível, gráficos SVG interativos com tooltips, textos explicativos, conclusões e **Glossário Econômico com 38 termos** e busca instantânea.
- **Modo Aprofundado (Dados & Escolas):** destrava equações formais, tabelas auditáveis, downloads em CSV/JSON e controles de premissas disputadas (**Prêmio de Risco Fiscal $\phi_d$**, **Retorno da Infraestrutura $\lambda_{\text{infra}}$** e **Multiplicador Fiscal $k$**), rodando **Pós-Keynesiano (SFC)** e **Novo-Keynesiano (BCB)** lado a lado em tempo real.

### 2. Dois Artigos Públicos Prontos para Leitura (`saidas/artigos/`)
1. **[Por Que o Brasil Patina Há Quase 40 Anos?](saidas/artigos/artigo_01_armadilha_brasileira_1989_2026.md)** — O que os dados oficiais de 1989 a 2026 confirmam e desmentem dos dois lados do debate econômico + simulações em GPU NVIDIA L4 (`200.000` famílias e `10.000` empresas).
2. **[A Guerra dos Tetos (2016–2036)](saidas/artigos/artigo_02_guerra_dos_tetos_ec95_arcabouco_pec26.md)** — EC 95/2016, PEC da Transição, Arcabouço (LC 200/2023), a lição de 14 episódios internacionais de pós-austeridade e os riscos da nova **EC 143/2026 (PEC 26/2026)**.

### 3. Seis Estudos Técnicos Auditados (`estudos/` + sínteses em `saidas/`)

| Estudo | Pergunta Investigada | Relatório Técnico | Parecer Crítico (Agente 3) | Síntese Pública |
| :---: | :--- | :---: | :---: | :---: |
| **01** | Painel Base `1996–2025`: SVAR, Projeções Locais, SFC vs. NK e benchmark CPU/GPU | [Análise](estudos/01_piloto_painel_base/02_analise_modelos.md) | Integrado ao 02 | [Síntese 01](saidas/01_diagnostico_e_saidas_economia_brasil_1989_2026.md) |
| **02** | Controles Externos (`IC-Br`, `EMBI+`), `GND 4`, Spread, Trabalho + **GPU Colab (BVAR 10k + ABM 200k)** | [Análise](estudos/02_analise_avancada_gpu/02_analise_avancada.md) · [Colab `.ipynb`](estudos/02_analise_avancada_gpu/colab_gpu_macro_brasil.ipynb) | [Parecer](estudos/02_analise_avancada_gpu/03_parecer_critico.md) | [Síntese 01](saidas/01_diagnostico_e_saidas_economia_brasil_1989_2026.md) |
| **03** | O "Pós" da Austeridade: Event Study de **14 episódios internacionais (`1985–2025`)** + Brasil em 15 anos | [Análise](estudos/03_pos_austeridade_comparado/02_analise_pos_austeridade.md) | [Parecer](estudos/03_pos_austeridade_comparado/03_parecer_critico.md) | [Síntese 03](saidas/03_o_pos_da_austeridade_brasil_e_mundo.md) |
| **04** | Regimes Fiscais `2016–2036`: EC 95 (*shutdown*), PEC Transição vs. LC 200 e projeções **EC 143/2026** | [Análise](estudos/04_regimes_fiscais_2016_2036/02_analise_regimes_fiscais.md) | [Parecer](estudos/04_regimes_fiscais_2016_2036/03_parecer_critico.md) | [Síntese 04](saidas/04_regimes_fiscais_brasil_2016_2036.md) |
| **05** | Superávit/Déficit vs. Juros: Brasil (`1999–2026`, ex-ante/ex-post) e **16 países (`1995–2025`)** | [Análise](estudos/05_fiscal_vs_juros_brasil_e_mundo/02_analise_fiscal_vs_juros.md) | [Parecer](estudos/05_fiscal_vs_juros_brasil_e_mundo/03_parecer_critico.md) | [Síntese 05](saidas/05_superavit_deficit_vs_juros_brasil_e_mundo.md) |
| **06** | Produtividade (*Growth Accounting* & *Shift-Share*), Poupança (Pública vs. Privada) e Salário Mínimo | [Análise](estudos/06_produtividade_poupanca_salario_minimo/02_analise_estudo06.md) | [Parecer](estudos/06_produtividade_poupanca_salario_minimo/03_parecer_critico.md) | [Síntese 06](saidas/06_produtividade_poupanca_salario_minimo.md) |

---

## Arquitetura dos 3 Agentes (`agentes/`)

Todo estudo segue um pipeline de 3 papéis separados para reduzir viés de confirmação:

```text
[Pergunta Empírica]
        │
        ▼
1. Agente Curador (agentes/01_curador_bibliografia_dados.md)
   ├── Mapeia bibliografia ortodoxa e heterodoxa com simetria (steelmanning)
   └── Coleta e valida séries oficiais (BCB, IBGE, RTN, BIS, FMI, WDI, PWT, FRED)
        │
        ▼
2. Agente Econometrista / Modelador (agentes/02_econometrista_modelador.md)
   ├── Roda econometria reproduzível (ADF, SVAR-X, BVAR, Local Projections, Granger, Shift-Share)
   └── Simula os mesmos choques sob escolas rivais (SFC vs. NK / ABM-HANK em GPU)
        │
        ▼
3. Agente Revisor Crítico "Advogado do Diabo" e Editor (agentes/03_revisor_critico_editor.md)
   ├── Redige a objeção ortodoxa mais forte E a objeção heterodoxa mais forte
   ├── Audita o checklist de 6 pontos do PROTOCOLO_METODOLOGICO.md
   └── Só então aprova e publica as sínteses e artigos em saidas/
```

---

## Como Replicar Tudo Passo a Passo

### Pré-requisitos
- **Python 3.11+** com `numpy`, `scipy`, `pandas`, `matplotlib` (para os modelos) — os scripts de coleta usam **100% biblioteca padrão do Python**.
- **Node.js 20+** (opcional, apenas para rodar o validador automatizado do Simulador Web).

### 1. Clonar o repositório
```bash
git clone https://github.com/<SEU-USUARIO>/<SEU-REPO>.git
cd <SEU-REPO>
```

### 2. Reproduzir os estudos imediatamente (usando os painéis já auditados em `dados/processed/`)
Todos os painéis tratados e auditados já estão versionados em `dados/processed/`. Para reexecutar todos os modelos e verificar cada tabela/número:

```bash
python estudos/01_piloto_painel_base/scripts/rodar_modelos_piloto.py
python estudos/02_analise_avancada_gpu/scripts/rodar_econometria_expandida.py
python estudos/03_pos_austeridade_comparado/scripts/rodar_estudo_pos_austeridade.py
python estudos/04_regimes_fiscais_2016_2036/scripts/simular_regimes_fiscais.py
python estudos/05_fiscal_vs_juros_brasil_e_mundo/scripts/rodar_estudo_fiscal_vs_juros.py
python estudos/06_produtividade_poupanca_salario_minimo/scripts/rodar_estudo06.py
```

### 3. (Opcional) Recoletar todos os dados brutos direto das APIs oficiais
Caso queira atualizar as séries para datas mais recentes ou auditar a extração desde a fonte primária (BCB SGS, IBGE SIDRA, Tesouro RTN, Ipeadata, BIS, FMI, Banco Mundial WDI e FRED/PWT):

```bash
python dados/coletar_painel_base.py && python dados/processar_e_validar.py
python dados/coletar_painel_expandido.py && python dados/processar_painel_expandido.py
python dados/coletar_episodios_austeridade.py && python dados/processar_episodios_austeridade.py
python dados/extrair_rtn_regimes_fiscais.py
python dados/coletar_fiscal_vs_juros.py && python dados/processar_fiscal_vs_juros.py
python dados/coletar_prod_poup_sm.py && python dados/processar_prod_poup_sm.py
```

### 4. Reproduzir a simulação em GPU (Google Colab Pro — A100 / L4 / T4)
1. Suba [`estudos/02_analise_avancada_gpu/colab_gpu_macro_brasil.ipynb`](estudos/02_analise_avancada_gpu/colab_gpu_macro_brasil.ipynb) no Google Colab.
2. Selecione acelerador **GPU (A100, L4 ou T4)** e envie [`estudos/02_analise_avancada_gpu/colab_bundle.zip`](estudos/02_analise_avancada_gpu/colab_bundle.zip) na Célula 2.
3. Os resultados reais já executados na **NVIDIA L4 (22 GB VRAM)** estão preservados em `estudos/02_analise_avancada_gpu/resultados_colab/resultados_colab_gpu/`.

### 5. Regenerar e testar o Simulador Web localmente
```bash
python saidas/simulador_web/gerar_dados_simulador.py
node saidas/simulador_web/validar_simulador.js
```
Depois basta abrir `saidas/simulador_web/index.html` diretamente no navegador.

---

## Fontes Oficiais Utilizadas

- **Banco Central do Brasil (BCB SGS & Olinda Focus):** Selic, IPCA, câmbio nominal/efetivo real, DBGG, DLSP, NFSP (primário, juros, nominal), crédito livre/direcionado, spread bancário, IC-Br, transações correntes e expectativas Focus IPCA 12m.
- **IBGE (SIDRA):** Contas Nacionais Trimestrais (`1846`, `1621`), Contas Econômicas Trimestrais (`2072` — Poupança Bruta), PNAD Contínua (`6381`, `6387`, `6390`, `4092`, `4097`, `8529`) e IPCA (`1737`).
- **Tesouro Nacional (RTN):** Resultado do Tesouro Nacional (despesas obrigatórias, discricionárias, custeio administrativo e `GND 4`).
- **Bases Internacionais:** **BIS** (`WS_CBPOL`), **FMI** (`WEO` e `PFMH`), **Banco Mundial** (`WDI`), **Penn World Table 11.0** e **OCDE/FRED** (juros soberanos 10Y, `FEDFUNDS`, `DGS10`), além do **Ipeadata** (`Funcex`, `EMBI+`, `Swap 360d`, `Salário Mínimo`).

---

## Licença

Licenciamento dual: **MIT** para código-fonte, scripts e Simulador Web; **CC BY 4.0** para textos, estudos e artigos. Veja [`LICENSE`](LICENSE).
