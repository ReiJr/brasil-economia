# Protocolo Metodológico e Anti-Viés

Este documento estabelece os padrões obrigatórios para todas as etapas de pesquisa, modelagem e redação deste projeto. Todo agente e todo estudo gerado deve respeitar estas diretrizes.

---

## 1. Separação Estrita entre Fato, Premissa e Interpretação

Em todo texto, tabela ou modelo, é obrigatório distinguir três camadas:

1. **Dado Empírico (Fato Observado):** série estatística oficial com fonte, código/tabela, unidade, periodicidade, método de deflação e período exato (ex.: *"Taxa de investimento FBKF/PIB a preços correntes segundo Contas Nacionais Trimestrais do IBGE, tabela SIDRA 1846, 1996–2025"*).
2. **Premissa Teórica / Mecanismo Causal:** hipótese estrutural assumida pelo modelo ou autor (ex.: *"supõe-se multiplicador fiscal > 1 em recessão"* ou *"supõe-se que a dívida pública eleva o prêmio de risco e a taxa de juros neutra"*).
3. **Interpretação / Proposta de Política:** conclusão condicional às premissas e aos dados, sempre acompanhada dos seus **trade-offs** (riscos fiscais, inflacionários, cambiais, distributivos ou políticos).

---

## 2. Regra de Simetria entre Escolas (Ortodoxia vs. Heterodoxia)

Nenhuma pergunta de pesquisa pode ser respondida consultando apenas uma vertente teórica.

- **Princípio da Caridade (*Steelmanning*):** Antes de criticar uma tese (ortodoxa ou heterodoxa), apresente-a na sua **melhor versão** — citando seus autores mais rigorosos e os dados que ela explica bem.
- **Mínimo de Contraste:** Todo estudo deve explicitar pelo menos:
  - 1 hipótese principal de matriz **ortodoxa / mainstream / novo-keynesiana**;
  - 1 hipótese principal de matriz **heterodoxa / desenvolvimentista / estruturalista / pós-keynesiana**;
  - O que **cada hipótese prevê** nos dados históricos e **onde cada uma falha ou encontra tensão empírica**.
- **Proibido "espantalho":** Nunca usar caricaturas políticas ou jargões pejorativos no lugar de argumentos técnicos verificáveis.

---

## 3. Regra de Transparência em Modelos e Simulações

Modelos macroeconômicos **não descobrem verdades sozinhos**: eles transformam premissas estruturais e dados em trajetórias coerentes. Por isso:

1. **Código aberto e reproduzível:** Todo gráfico, regressão ou simulação deve vir de script versionado em `modelos/` ou `estudos/<id>/scripts/`, rodando a partir de arquivos em `dados/raw/` e `dados/processed/`.
2. **Análise de Sensibilidade Obrigatória:** Toda simulação deve mostrar como o resultado muda quando variamos parâmetros disputados na literatura (por exemplo: elasticidade do investimento aos juros, multiplicador fiscal, repasse cambial à inflação, resposta do prêmio de risco à dívida).
3. **Teste de Famílias Rivais (quando aplicável):** Ao simular propostas de política econômica, preferir testar o mesmo choque sob diferentes fechamentos teóricos (ex.: fechamento guiado por demanda vs. fechamento com restrição de oferta/credibilidade fiscal) para expor exatamente onde as conclusões convergem e onde divergem.
4. **Correlação ≠ Causalidade:** Séries temporais macroeconômicas têm forte endogeneidade (juros afetam câmbio e PIB, que afetam arrecadação e juros). Estudos descritivos não podem usar verbos causais fortes (*"provou que X causou Y"*) sem estratégia de identificação explícita (e mesmo com identificação, discutir limitações).

---

## 4. Critérios de Qualidade para Dados Oficiais

- **Fontes primárias preferenciais:** IBGE (Contas Nacionais, PNAD Contínua, PIM-PF, IPCA), Banco Central do Brasil (SGS), Tesouro Nacional (RTN), Ipeadata, Ministério do Desenvolvimento/Comex Stat, Penn World Table (PWT), FMI (WEO) e Banco Mundial (WDI).
- **Cuidados obrigatórios em séries 1989–hoje:**
  - **Quebra do Plano Real (1994):** séries nominais pré-julho/1994 sofrem hiperinflação e múltiplas trocas monetárias; jamais concatenar valores nominais sem deflação e ajuste metodológico explícito.
  - **Mudanças metodológicas:** atenção à revisão do SCN 2010 (IBGE), mudança da metodologia da DBGG (BCB a partir de 2006/2008), transição PME → PNAD Contínua (2012) e Novo CAGED (2020). Sempre documentar emendas de série.

---

## 5. Checklist de Aprovação (Gate do Agente 3 — Revisor Crítico)

Nenhum documento sai de `estudos/` para `saidas/` sem passar pelos 6 critérios abaixo:

- [ ] **Fontes verificadas:** Todas as citações bibliográficas e séries numéricas existem e têm referência completa.
- [ ] **Simetria respeitada:** Ambas as visões (ortodoxa e heterodoxa) foram apresentadas com seus melhores argumentos.
- [ ] **Premissas explícitas:** Parâmetros e hipóteses dos modelos estão declarados em tabela.
- [ ] **Reprodutibilidade:** Os scripts rodam sem erro e regeneram as tabelas e gráficos citados no texto.
- [ ] **Limitações declaradas:** O texto explica o que os dados *não* permitem concluir.
- [ ] **Trade-offs mapeados:** Qualquer proposta de solução lista custos, riscos de implementação e condições de sucesso.
