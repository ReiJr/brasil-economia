# Curadoria Bibliográfica e Auditoria de Dados — Estudo 06: Produtividade (PTF & Growth Accounting), Poupança Doméstica (Pública vs. Privada) e Salário Mínimo (Mercado de Trabalho & Efeito Fiscal)

**Agente responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data de elaboração:** 14 de dezembro de 2026  
**Conformidade metodológica:** `PROTOCOLO_METODOLOGICO.md` (separação rigorosa entre fatos empíricos, premissas teóricas e interpretações; simetria / *steelmanning* entre escolas ortodoxas e heterodoxas).  
**Bases entregues ao Agente 2:**
- `dados/processed/painel_estudo06_produtividade_poupanca_11paises.csv` (396 linhas × 48 colunas; 11 países × `1990–2025`, *Growth Accounting* PWT 11.0, produtividade setorial relativa Agro/Indústria/Serviços, P&D, patentes, educação, poupança, investimento, conta corrente e Gini)
- `dados/processed/painel_estudo06_brasil_poupanca_sm_1995_2026.csv` (32 linhas × 44 colunas; Brasil `1995–2026`, decomposição Poupança Pública/Privada/Externa com IBGE `2072` + BCB + RTN, Salário Mínimo Nominal/Real, Índice de Kaitz, Produtividade do Trabalho, Gini, Mercado de Trabalho e Benefícios Fiscais Indexados ao SM)
- `dados/processed/resumo_estudo06_audit.json` (validações contábeis/cruzadas e estatísticas descritivas auditadas)
- `dados/raw/estudo06/manifesto_extracao_estudo06.json` (**85/85 consultas com sucesso**, 0 erros, 0 indisponíveis)

---

## 1. Mapeamento Teórico Simétrico dos 3 Pilares (*Steelmanning*)

### 1.1 Pilar 1 — Produtividade, PTF e Estrutura Produtiva

| Dimensão | Vertente Ortodoxa / Mainstream (*Oferta, Alocação e Ambiente de Negócios*) | Vertente Heterodoxa / Estruturalista (*Demanda, Complexidade e Mudança Estrutural*) |
|---|---|---|
| **Autores centrais** | Fernando Veloso, Regis Bonelli & Armando Castelar Pinheiro (*Anatomia da Produtividade no Brasil*, 2017); Marcos Lisboa; Samuel Pessôa; Pedro Cavalcanti Ferreira; Chad Syverson; Hsieh & Klenow (2009). | Paulo Gala (*Complexidade Econômica*, 2017); Luiz Carlos Bresser-Pereira; Dani Rodrik & Margaret McMillan (*Globalization, Structural Change and Productivity Growth*, 2011); Nicholas Kaldor (Leis de Kaldor-Verdoorn); Ha-Joon Chang. |
| **Diagnóstico principal** | A estagnação da PTF brasileira decorre de **má alocação de recursos (*misallocation*)**: sistema tributário cumulativo/complexo, fechamento comercial que encarece bens de capital e insumos, subsídios/crédito direcionado a firmas menos produtivas, baixa qualidade educacional básica (apesar do avanço em anos de estudo) e insegurança jurídica. | A estagnação resulta de **desindustrialização prematura e mudança estrutural regressiva**: apreciação cambial crônica, juros reais excessivos e perda de participação da manufatura empurraram trabalhadores para serviços urbanos de baixa sofisticação tecnológica. Pela Lei de Kaldor-Verdoorn, a produtividade é *endógena* ao crescimento da manufatura e do investimento. |
| **Leitura de P&D e Inovação** | O Brasil gasta ~1,2% do PIB em P&D (sobretudo público/acadêmico), mas gera poucas patentes porque faltam concorrência, integração universidade-empresa e escala de firmas privadas expostas ao comércio global. | Sem uma base industrial complexa e políticas de missão/compras públicas coordenadas (como Coreia do Sul e China), o setor privado não absorve pesquisa básica nem escala cadeias de alta tecnologia. |

---

### 1.2 Pilar 2 — Poupança Doméstica (Pública vs. Privada) e Investimento

| Dimensão | Vertente Ortodoxa / Neoclássica (*Poupança Restringe o Investimento*) | Vertente Heterodoxa / Keynesiano-Kaleckiana (*Investimento Gera a Poupança*) |
|---|---|---|
| **Autores centrais** | Robert Solow (1956); Edmar Bacha; Samuel Pessôa; Regis Bonelli; Armando Castelar Pinheiro; relatórios BCB / IFI. | John Maynard Keynes (*Teoria Geral*, 1936 — *Paradoxo da Parcimônia*); Michał Kalecki; André Lara Resende; Luiz Carlos Bresser-Pereira (*Crítica ao crescimento com poupança externa*). |
| **Mecanismo causal** | Em economias próximas do pleno emprego ou com baixa credibilidade fiscal, **poupança doméstica baixa limita a taxa de investimento (FBKF/PIB)** ou força a dependência de poupança externa (déficit em transações correntes), elevando o juro real neutro ($r^*$). A **despoupança pública** (déficit nominal superior ao investimento público) absorve a poupança privada e reduz a poupança nacional agregada. | Contabilmente, poupança = investimento *ex-post*, mas **a causalidade econômica vai do investimento (financiado por crédito) para a renda e da renda para a poupança**. Tentar elevar a poupança pública via cortes recessivos pode derrubar renda, arrecadação e investimento (*paradoxo da parcimônia*). Ademais, grande parte da "despoupança pública" brasileira decorre da **conta de juros nominais** paga ao próprio setor privado doméstico — inflando a poupança privada medida ao mesmo tempo em que derruba a poupança pública. |
| **Papel da Poupança Externa** | Pode complementar a poupança interna se alocada em investimento produtivo tradable e acompanhada de disciplina fiscal (caso da Polônia/Chile em ciclos de investimento). | Bresser-Pereira & Gala argumentam que entradas persistentes de poupança externa apreciam o câmbio real, elevam o consumo importado e substituem poupança interna em vez de aumentar o investimento (*taxa de substituição elevada*). |

---

### 1.3 Pilar 3 — Salário Mínimo: Desigualdade, Mercado de Trabalho e Efeito Fiscal

| Dimensão | Vertente Crítica / Fiscalista e de Produtividade (*Risco de Informalidade e Pressão Fiscal*) | Vertente Distributiva / Empírica Moderna (*Redução da Desigualdade com Baixo Desemprego*) |
|---|---|---|
| **Autores centrais** | Marcos Mendes; Paulo Tafner; Fabio Giambiagi; Fernando de Holanda Barbosa Filho; estudos do BCB / IFI sobre indexação previdenciária. | Niklas Engbom & Christian Moser (*American Economic Review*, 2022 — Brasil); David Card & Alan Krueger (1994); João Saboia; Laura Carvalho; Pedro Ferreira de Souza & Sergei Soares (IPEA). |
| **Mercado de Trabalho e Produtividade** | Quando o salário mínimo real cresce muito acima da produtividade do trabalho (elevando o **Índice de Kaitz** em regiões/setores de baixa produtividade), aumenta o custo relativo da formalização CLT, estimulando informalidade, conta própria/PJ e desemprego de jovens e trabalhadores menos qualificados em desacelerações. | **Engbom & Moser (AER, 2022)** mostram que a valorização do SM entre 1996 e 2012 explicou grande parte da forte queda da desigualdade salarial formal no Brasil (efeito farol/compressão salarial), com **impacto negativo muito pequeno sobre o emprego formal**, coerente com mercados de trabalho com poder de monopsônio e fricções de busca. |
| **Canal Fiscal e Previdenciário** | A vinculação constitucional do piso do **RGPS**, do **BPC/LOAS**, do **Abono Salarial** e do **Seguro-Desemprego** ao salário mínimo faz com que ganhos reais do SM gerem expansão automática e permanente de despesas obrigatórias (~10% do PIB), comprimindo o investimento público (`GND 4`) sob regras de limite de gastos. | Defende-se que o piso previdenciário/assistencial indexado ao SM é um dos instrumentos mais eficientes de combate à pobreza idosa e de sustentação da demanda em municípios de baixa renda, devendo ser financiado por tributação progressiva e crescimento, não por desvinculação que empobreça beneficiários. |

---

## 2. Auditoria de Fontes, Cobertura e Validações Cruzadas

A extração oficial (`dados/coletar_prod_poup_sm.py`, executada em `2026-12-14T11:03–11:06Z`) obteve **85/85 consultas com sucesso (`0` erros, `0` indisponíveis)**:

| Bloco / Fonte Oficial | Séries Coletadas | Cobertura Efetiva | Validação Executada (`resumo_estudo06_audit.json`) |
|---|---|---|---|
| **FRED / Penn World Table 11.0** | 11 países × 6 séries (`RGDPNA`, `RKNANP`, `RTFPNA`, `EMPENG`, `HCIYIS`, `LABSHP`) = **66/66 OK** | `1950–2023` (painel processado `1990–2023`) | Resíduo Törnqvist vs. `RTFPNA` oficial PWT: $n = 374$, $r = 0{,}9431$, $\text{MAE} = 0{,}5639\text{ p.p.}$ (diferença esperada pelo ajuste de horas médias `avh` na série oficial da PWT). |
| **World Bank WDI API v2** | 11 países × 17 indicadores (produtividade do trabalho, patentes, P&D, população, educação, VA setorial Agro/Ind Total/Manufatura/Serviços, Emprego setorial OIT, Poupança, FBKF, Conta Corrente, Gini) = **17/17 OK** | `1990–2025` (`SI.POV.GINI`: `1989–2024`; `SL.*`: `1991–2025`) | Identidade matemática da Produtividade Relativa Setorial ($\sum_s \theta_{L,s} \cdot p_{rel,s} \equiv 1{,}0$): $n = 367$, **erro máximo $= 0{,}000000000000$**. |
| **IBGE SIDRA Tabela `2072`** | Contas Econômicas Trimestrais (12 variáveis: PIB `933`, RNB `936`, RNDB `938`, Consumo `939`, Poupança Bruta `940`, FBC `941`, Cap/Nec Financiamento `943`) = **OK** | `2000Q1` a `2026Q3` (`107` trimestres; `2026` agregado como 4T móveis `2025Q4–2026Q3`) | Identidade `RNDB - Consumo == Poupança Bruta`: erro máx. R$ 1,0 mi (arredondamento inteiro IBGE). Cruzamento `IBGE 2072` vs. `WDI NY.GNS.ICTR.ZS` (`2000–2025`): $n = 26$, **$r = 0{,}99969$, $\text{MAE} = 0{,}0295\text{ p.p.}$**. |
| **Ipeadata OData v4 (`MTE12_SALMIN12`)** | Salário mínimo nominal vigente no Brasil (mensal) = **OK** | `1940-07` a `2026-12` (`1.038` obs; painel `1995–2026`) | Consistente com `GAC12_SALMINRE12` (nov/2026 = R$ 1.621,00 real e nominal idênticos). |
| **Bases Internas Auditadas (Fases 1–2 & Estudo 04)** | BCB NFSP/DBGG/TC, PNAD-C (`6381, 6390, 4097, 8529`), `GAC12_SALMINRE12`, RTN (`RGPS, BPC/LOAS, Abono/Seguro, GND 4`) | `1995–2026` (PNAD-C `2012+`, RTN granular `2015+`) | Sinal de `NFSP Nominal` (`BCB 5727`) invertido explicitamente (`resultado_nominal_conv = -nfsp_nominal`) para convenção `+ = superávit`. |

### Alertas Metodológicos Obrigatórios para o Agente 2
1. **Poupança Pública — Abrangência de Investimento (`GND 4` Federal vs. Setor Público Consolidado):** O resultado nominal consolidado do BCB (`5727`) inclui União, Estados, Municípios e Estatais, enquanto `rtn_investimento_gnd4_pct_pib` mede apenas o investimento direto da União (`0,5%–1,0%` do PIB). Por isso, `poupanca_publica_est_gnd4_pct_pib = resultado_nominal_conv_bcb + investimento_gnd4` constitui um **limite inferior conservador** para a poupança do setor público consolidado (o investimento de entes subnacionais/estatais somaria ~1,0–1,5% do PIB à poupança pública e subtrairia o mesmo montante da poupança privada implícita, sem alterar em nada a **tendência** de deterioração de ~6–7 p.p. pós-2014). O CSV inclui também a proxy alternativa com `rtn_investimento_total_pct_pib`.
2. **Deflatores do Índice de Kaitz (`SM Real / Rendimento Médio Real Habitual`):** `GAC12_SALMINRE12` está a preços de `nov/2026` (INPC) e `IBGE 6390` a preços de `out/2026` (INPC) — defasagem residual de apenas 1 mês (~0,36%), desprezível para tendências anuais.
3. **Indústria Total vs. Indústria de Transformação na Produtividade Setorial:** Como os dados de emprego setorial da OIT (`SL.IND.EMPL.ZS`) englobam toda a Indústria (transformação + extrativa + construção + SIUP), a produtividade relativa setorial utiliza consistentemente `NV.IND.TOTL.ZS` (Indústria Total) no numerador, preservando `NV.IND.MANF.ZS` em coluna separada para análise de desindustrialização.
4. **Cobertura `2026` (Parcial):** No painel Brasil (`painel_estudo06_brasil_poupanca_sm_1995_2026.csv`), a linha `2026` (`ano_fechado = 0`) consolida 4 trimestres até `2026Q3` (IBGE `2072` / PNAD-C), acumulado 12 meses até `out/2026` (RTN/BCB) e médias até `nov–dez/2026` (SM).

---

## 3. Quadro Panorâmico Factual Auditado (Sem Interpretação Causal)

### 3.1 Pilar 1A — *Growth Accounting* Törnqvist (`1991–2023`, Média % a.a., PWT 11.0) e Inovação

| ISO3 | País | PIB Log (% a.a.) | Contrib. Emprego (p.p.) | Contrib. Cap. Humano (p.p.) | Contrib. Capital (p.p.) | Resíduo PTF Calc. (p.p.) | PTF Oficial PWT (% a.a.) | PTF `2023` (`1990=100`) | P&D (% PIB, últ.) | Patentes / Milhão Hab. (`2024`) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `CHN` | China | `8,53` | `+0,26` | `+0,60` | `+4,35` | `+3,33` | `+3,21` | `288,1` | `2,58` | `1.186,7` |
| `IND` | Índia | `5,86` | `+1,13` | `+0,74` | `+2,92` | `+1,08` | `+0,78` | `129,3` | `0,65` | `43,6` |
| `KOR` | Coreia do Sul | `4,57` | `+0,74` | `+0,51` | `+2,69` | `+0,64` | `+0,96` | `137,4` | `4,94` | `3.783,2` |
| `CHL` | Chile | `4,25` | `+0,88` | `+0,28` | `+2,86` | `+0,23` | `+0,11` | `103,5` | `0,39` | `19,7` |
| `POL` | Polônia | `3,57` | `+0,23` | `+0,44` | `+1,70` | `+1,20` | `+1,03` | `140,6` | `1,56` | `92,0` |
| `USA` | Estados Unidos | `2,46` | `+0,55` | `+0,20` | `+0,85` | `+0,86` | `+0,62` | `122,7` | `3,45` | `795,0` |
| `ZAF` | África do Sul | `2,28` | `+0,66` | `+0,70` | `+0,96` | `-0,03` | `-0,09` | `97,1` | `0,61` | `5,5` |
| **`BRA`** | **Brasil** | **`2,24`** | **`+0,77`** | **`+1,11`** | **`+1,23`** | **`-0,87`** | **`-0,83`** | **`76,1`** | **`1,19`** | **`27,1`** |
| `MEX` | México | `2,12` | `+0,81` | `+0,29` | `+1,59` | `-0,57` | `-0,73` | `78,5` | `0,25` | `9,0` |
| `DEU` | Alemanha | `1,35` | `+0,27` | `+0,15` | `+0,58` | `+0,35` | `+0,57` | `120,7` | `3,15` | `480,0` |
| `JPN` | Japão | `0,82` | `+0,09` | `+0,24` | `+0,68` | `-0,19` | `-0,05` | `98,4` | `3,44` | `1.913,0` |

*Destaque factual `2014–2023` (Brasil):* o PIB desacelerou para `+0,53%` a.a. (em log), com contribuição de capital humano ainda elevada (`+1,25 p.p.`), capital reduzido para `+0,80 p.p.` e **PTF de `-1,94 p.p.` no resíduo (`-1,75%` a.a. na PTF oficial PWT)** — a maior retração da década entre os 11 países.

### 3.2 Pilar 1B — Produtividade Relativa Setorial no Brasil (`1991–2024`, WDI / OIT)

| Ano | VA Agro (% PIB) | VA Ind. Total (% PIB) | VA Manufatura (% PIB) | VA Serviços (% PIB) | Emprego Agro (%) | Emprego Ind. (%) | Emprego Serviços (%) | Prod. Rel. Agro | Prod. Rel. Indústria | Prod. Rel. Serviços |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `1991` | `6,84` | `31,77` | `21,84` | `60,55` | `16,10` | `24,98` | `58,92` | `0,429` | `1,283` | `1,036` |
| `2000` | `4,75` | `23,01` | `13,13` | `58,25` | `14,21` | `23,50` | `62,29` | `0,389` | `1,138` | `1,087` |
| `2010` | `4,12` | `23,27` | `12,72` | `57,61` | `10,52` | `24,18` | `65,30` | `0,460` | `1,132` | `1,038` |
| `2015` | `4,32` | `19,36` | `10,52` | `62,31` | `9,33` | `22,82` | `67,85` | `0,538` | `0,987` | `1,068` |
| `2019` | `4,21` | `18,75` | `10,33` | `63,07` | `8,88` | `20,40` | `70,72` | `0,551` | `1,069` | `1,037` |
| `2024` | `5,75` | `20,94` | `12,11` | `59,17` | `7,72` | `20,30` | `71,98` | **`0,868`** | **`1,201`** | **`0,957`** |

*Fato estilizado:* Entre 1991 e 2024, a produtividade absoluta estimada da **Agropecuária** no Brasil saltou de `US$ 13.730` para **`US$ 35.982` PPC (+162%)**, aproximando-se da média nacional (`0,868` em 2024; `0,93` em 2025). Em contrapartida, o emprego migrou maciçamente para **Serviços (`58,9% → 72,0%`)**, cuja produtividade relativa caiu de `1,036` para `0,957` (`US$ 39.674` PPC), abaixo da Indústria (`1,201`, `US$ 49.782` PPC).

### 3.3 Pilar 2 — Poupança Bruta, Pública, Privada e Externa no Brasil (`1995–2026`, % do PIB)

| Subperíodo | Poupança Bruta IBGE `2072` | Poupança Pública Est. (Nom. BCB + GND 4)* | Poupança Privada Implícita* | Poupança Externa (`-TC` BCB) | FBC IBGE `2072` | FBKF IBGE `1846` |
|---|---:|---:|---:|---:|---:|---:|
| `1995–2002` | `14,34`† | — | — | `3,47` | `18,36`† | `18,28` |
| `2003–2010` | `18,06` | `-1,55` | `19,34` | `0,49` | `18,98` | `18,15` |
| `2011–2014` | `17,63` | `-2,46` | `20,09` | `3,76` | `21,37` | `20,53` |
| `2015–2019` | `13,28` | `-7,33` | `20,61` | `2,54` | `15,52` | `15,70` |
| `2020–2022` | `15,91` | `-6,94` | `22,85` | `2,05` | `17,91` | `17,43` |
| `2023–2025` | `14,57` | `-8,02` | `22,59` | `2,39` | `16,62` | `16,67` |
| `2026` (4T Q3 / 12m out) | `14,65` | `-8,96` | `23,61` | — | `16,76` | `16,22` |

*\*Limite inferior conservador para a poupança pública consolidada (utiliza investimento `GND 4` da União; ver Alerta Metodológico 1).*  
*†Média de `2000–2002` (início da tabela IBGE `2072`).*  
*Comparação internacional (último dado WDI `2024/2025`):* Poupança Bruta do Brasil (`14,42%` do PIB) só supera a África do Sul (`12,91%`), ficando abaixo de EUA (`16,59%`), Polônia (`17,09%`), México (`18,30%`), Chile (`22,81%`), Alemanha (`26,33%`), Japão (`32,06%`), Índia (`34,70%`), Coreia do Sul (`35,60%`) e China (`42,72%`).

### 3.4 Pilar 3 — Salário Mínimo, Produtividade do Trabalho, Desigualdade, Trabalho e Efeito Fiscal (`1995–2026`)

| Ano | SM Nominal Dez (R$) | SM Real Média (R$ nov/26) | Índice SM Real (`1995=100`) | Índice Produtiv. (`1995=100`) | Razão SM / Produtiv. (`1995=100`) | Índice de Kaitz Real (%) | Gini (WDI) | RGPS + BPC + Abono/Seg. (% PIB, RTN) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `1995` | `100,00` | `617,04` | `100,0` | `100,0` | `100,0` | — | `59,5` | — |
| `2000` | `151,00` | `716,58` | `116,1` | `103,0` | `112,7` | — | — | — |
| `2005` | `300,00` | `895,55` | `145,1` | `103,8` | `139,9` | — | `56,3` | — |
| `2010` | `510,00` | `1.260,70` | `204,3` | `119,8` | `170,6` | — | — | — |
| `2014` | `724,00` | `1.411,79` | `228,8` | `125,9` | `181,8` | `42,1` | `52,1` | — |
| `2015` | `788,00` | `1.406,05` | `227,9` | `121,7` | `187,2` | `42,3` | `51,9` | `8,77` |
| `2019` | `998,00` | `1.481,22` | `240,1` | `120,8` | `198,7` | `44,0` | `53,5` | `10,04` |
| `2022` | `1.212,00` | `1.455,81` | `235,9` | `122,0` | `193,5` | `45,5` | `51,9` | `9,33` |
| `2024` | `1.412,00` | `1.566,42` | `253,9` | `125,3` | `202,5` | `44,5` | `50,3` | `9,60` |
| `2025` | `1.518,00` | `1.606,65` | **`260,4`** | **`126,5`** | **`205,8`** | `44,0` | — | `9,75` |
| `2026`* | `1.621,00` | `1.648,45` | **`267,2`** | — | — | `43,5` | — | **`9,87`** |

*\*2026: SM nominal vigente R$ 1.621,00; SM real média jan–nov/2026; Kaitz jan–out/2026; RTN acumulado 12m até out/2026. Desocupação média caiu de `12,16%` (`2020–2022`) para `6,97%` (`2023–2025`) e `5,50%` (`2026`), e a informalidade oficial IBGE recuou de `39,95%` (`2015–2019`) para `38,56%` (`2023–2025`) e `37,40%` (`2026`).*

---

## 4. Referências Bibliográficas Curadas (Base Simétrica)

- **Bacha, E. L.; Bonelli, R. (2016).** *Coincident Growth Collapses: Brazil and Mexico since the Early 1980s.* Novos Estudos CEBRAP.
- **Bresser-Pereira, L. C.; Gala, P. (2008).** *Foreign Savings, Insufficiency of Demand, and Low Growth.* Journal of Post Keynesian Economics, v. 30, n. 3.
- **Card, D.; Krueger, A. B. (1994).** *Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania.* American Economic Review, v. 84, n. 4.
- **Carvalho, L. (2018).** *Valsa Brasileira: do boom ao caos econômico.* São Paulo: Todavia.
- **Engbom, N.; Moser, C. (2022).** *Earnings Inequality and the Minimum Wage: Evidence from Brazil.* American Economic Review, v. 112, n. 12, p. 3803–3847.
- **Gala, P. (2017).** *Complexidade Econômica: uma nova perspectiva para entender a antiga questão da riqueza das nações.* Rio de Janeiro: Contraponto.
- **Giambiagi, F.; Tafner, P. (2010).** *Demografia: a ameaça invisível — o dilema previdenciário que o Brasil se recusa a encarar.* Rio de Janeiro: Elsevier.
- **Keynes, J. M. (1936).** *The General Theory of Employment, Interest and Money.* London: Macmillan.
- **McMillan, M.; Rodrik, D. (2011).** *Globalization, Structural Change and Productivity Growth.* NBER Working Paper nº 17143.
- **Mendes, M. (2014).** *Por que o Brasil cresce pouco?* Rio de Janeiro: Elsevier.
- **Saboia, J. (2010).** *Elasticidades dos rendimentos do trabalho em relação ao salário mínimo: a experiência de um período recente de crescimento do salário mínimo.* Economia e Sociedade, v. 19, n. 2.
- **Solow, R. M. (1956).** *A Contribution to the Theory of Economic Growth.* Quarterly Journal of Economics, v. 70, n. 1.
- **Veloso, F.; Matos, S.; Ferreira, P. C.; Coelho, B. (2017).** *O Brasil em Comparações Internacionais de Produtividade: uma análise setorial.* In: Bonelli, R.; Veloso, F.; Pinheiro, A. C. (orgs.), *Anatomia da Produtividade no Brasil*. Rio de Janeiro: FGV IBRE / Elsevier.
- **Fontes Estatísticas Oficiais:** Penn World Table 11.0 via FRED, World Bank WDI API v2, IBGE SIDRA (Tabela `2072` e PNAD Contínua), Ipeadata (`MTE12_SALMIN12` e `GAC12_SALMINRE12`), Banco Central do Brasil (SGS) e Tesouro Nacional (RTN).
