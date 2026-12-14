# Modelos e Métodos Quantitativos

Esta pasta concentra scripts reutilizáveis de coleta, tratamento, análise econométrica e simulação macroeconômica.

## Stack Recomendada (Python)

- **Manipulação de dados:** `pandas`, `numpy`, `requests`
- **Econometria e séries temporais:** `statsmodels` (OLS, ARIMA, VAR/SVAR, filtros HP/Hamilton, testes de raiz unitária ADF/KPSS, cointegração)
- **Visualização:** `matplotlib`, `seaborn` ou `plotly` (gráficos interativos em HTML)
- **Simulação macroestrutural:** scripts modulares em Python puro / `scipy`

## Famílias de Modelos Previstas no Projeto

Para evitar que a escolha do modelo determine previamente a conclusão, organizamos as ferramentas em três camadas:

1. **Camada Empírica / Descritiva (Agnóstica em teoria):**
   - Contabilidade do crescimento (*Growth Accounting*: trabalho, capital e PTF);
   - Decomposição do PIB pela demanda (consumo, governo, FBKF, exportações líquidas) e pela oferta (agro, indústria de transformação, serviços);
   - Decomposição da dinâmica da dívida pública ($\Delta d_t = \frac{r_t - g_t}{1 + g_t} d_{t-1} - s_t$).
2. **Camada Econométrica (Séries Temporais):**
   - Modelos **VAR / SVAR** e **Projeções Locais (Jordà)** para estimar funções impulso-resposta (ex.: impacto de choques de Selic, câmbio, termos de troca e investimento público sobre PIB e indústria);
   - Análise de quebras estruturais (1994, 1999, 2008, 2015, 2020).
3. **Camada de Simulação Estrutural Comparada:**
   - **Modelos Stock-Flow Consistent (SFC) / Pós-Keynesianos:** foco em demanda agregada, distribuição funcional da renda, balanços setoriais e multiplicadores fiscais;
   - **Modelos Novo-Keynesianos / Estruturais de Pequeno Porte (estilo BCB):** curva IS, curva de Phillips, regra de Taylor, paridade descoberta de juros e prêmio de risco fiscal.

## Regra de Reprodutibilidade

- Nunca sobrescrever arquivos em `dados/raw/`.
- Todo script deve registrar a data da extração, a URL/código da série e salvar outputs derivados em `dados/processed/` ou dentro da pasta específica do estudo em `estudos/<id>/`.
