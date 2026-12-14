# Como Contribuir com o Projeto Brasil Economia

Contribuições de **economistas, cientistas de dados, estudantes, jornalistas, desenvolvedores e cidadãos curiosos** são muito bem-vindas! Este projeto nasceu para investigar a economia brasileira (1989–hoje) com **dados públicos verificáveis, código aberto e zero dogmatismo ideológico**.

Para manter o rigor técnico e evitar que o repositório vire disputa político-partidária, toda contribuição deve respeitar o [PROTOCOLO_METODOLOGICO.md](PROTOCOLO_METODOLOGICO.md).

---

## Formas de Contribuir

1. **Auditoria de Dados ou Premissas (Issues):**
   - Encontrou uma quebra metodológica não documentada, uma fonte oficial mais recente ou uma premissa questionável em algum modelo? Abra uma Issue usando o template **"Revisão de Dado ou Premissa"**.
2. **Proposta de Novo Estudo (Issues ou PRs):**
   - Quer investigar um tema ainda aberto (ex.: Reforma Tributária, Educação Básica/PISA, Estados/Municípios, Proxy-SVAR com surpresas do Copom, microdados da PNAD/RAIS)? Use o template **"Proposta de Novo Estudo"**.
3. **Fichamentos Bibliográficos (`bibliografia/fichamentos/`):**
   - Contribua com fichamentos de livros ou artigos clássicos (ortodoxos, heterodoxos ou empíricos) seguindo o modelo [bibliografia/template_fichamento.md](bibliografia/template_fichamento.md).
4. **Melhorias no Simulador Web (`saidas/simulador_web/`):**
   - Acessibilidade, novos gráficos interativos, novos termos no Glossário, tradução ou melhorias de responsividade (mantendo o site **100% estático e sem CDNs externos**).
5. **Modelagem Avançada e GPU (`estudos/` e `modelos/`):**
   - Novas especificações econométricas, testes de robustez, calibrações alternativas ou notebooks Colab GPU (PyTorch/JAX).

---

## Regras Obrigatórias para Pull Requests (Checklist Anti-Viés)

Antes de enviar um Pull Request, verifique se sua contribuição atende aos 6 critérios do protocolo:

- [ ] **Fontes primárias oficiais:** Nenhum número sem fonte rastreável (IBGE, BCB, Tesouro Nacional, Ipeadata, BIS, FMI, WDI, PWT, OCDE/FRED ou microdados públicos).
- [ ] **Reprodutibilidade:** Todo cálculo, tabela ou gráfico vem de script versionado com semente fixa (`SEED`) quando houver aleatoriedade.
- [ ] **Simetria teórica (*Steelmanning*):** Se o PR traz análise econômica, apresenta a melhor versão tanto da leitura ortodoxa/mainstream quanto da heterodoxa/estruturalista, sem caricaturas.
- [ ] **Separação clara:** Distingue **fato empírico**, **premissa do modelo** e **interpretação/trade-off**.
- [ ] **Sem quebra do Simulador Web:** Caso altere arquivos em `saidas/simulador_web/`, rode antes:
  ```bash
  python saidas/simulador_web/gerar_dados_simulador.py
  node saidas/simulador_web/validar_simulador.js
  ```
- [ ] **Arquivos leves:** Não commite caches (`__pycache__/`, `.ipynb_checkpoints/`) nem arquivos binários gigantes desnecessários.

---

## Fluxo Sugerido para Novos Estudos (Os 3 Agentes)

Você pode replicar ou expandir o projeto manualmente ou usando os prompts dos 3 agentes em `agentes/`:

1. **Agente 1 ([01_curador_bibliografia_dados.md](agentes/01_curador_bibliografia_dados.md)):** coleta séries oficiais + curadoria bibliográfica simétrica (`01_curadoria.md`).
2. **Agente 2 ([02_econometrista_modelador.md](agentes/02_econometrista_modelador.md)):** roda scripts reproduzíveis + testes de robustez + simulações SFC vs. NK (`02_analise_*.md`).
3. **Agente 3 ([03_revisor_critico_editor.md](agentes/03_revisor_critico_editor.md)):** audita o estudo como "advogado do diabo" ortodoxo e heterodoxo (`03_parecer_critico.md`) antes da síntese em `saidas/`.

---

## Código de Conduta

Debates duros sobre **ideias, métodos, equações e dados** são encorajados. Ataques pessoais, rótulos partidários ofensivos ou desinformação sem fonte não serão aceitos.
