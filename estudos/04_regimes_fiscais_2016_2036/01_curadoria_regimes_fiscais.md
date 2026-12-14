# Estudo 04 — Curadoria Institucional, Bibliográfica e de Dados: Regimes Fiscais do Brasil (2016–2036)

**Escopo:** EC 95/2016 (Teto de Gastos), EC 126/2022 (PEC da Transição), LC 200/2023 (Novo Arcabouço Fiscal) e EC 143/2026 (PEC 26/2026 — Novo Teto e Gatilhos Automáticos)  
**Responsável:** Agente 1 (Curador de Bibliografia e Dados)  
**Data da auditoria:** 14/12/2026  
**Scripts e bases geradas (100% offline e reproduzíveis):**
- Extração e validação granular: `dados/extrair_rtn_regimes_fiscais.py` (lendo `dados/raw/fase2/tesouro_rtn_serie_historica.xlsx`, atualização out/2026, e os painéis validados da Fase 2)
- Painel estruturado: `dados/processed/painel_regimes_fiscais_rtn_2015_2026.csv` (**12 períodos × 71 colunas**: `2015`–`2025` anos fechados + `2026_12m_out` acumulado 12 meses até out/2026)
- Auditoria contábil: `dados/processed/resumo_rtn_regimes_fiscais.json` (**erro máximo = R$ 0,000000 milhão** nas identidades `Obrigatórias + Discricionárias == Despesa Primária Total` e `Receita Líquida - Despesa Primária == Resultado Primário`)

> **Conformidade com o `PROTOCOLO_METODOLOGICO.md`:** Este documento separa estritamente (1) **regras legais e fatos empíricos verificados** no RTN/BCB/IBGE, (2) **argumentos teóricos de matriz ortodoxa e heterodoxa** apresentados em suas melhores versões (*steelmanning*), e (3) **limitações contábeis e alertas metodológicos** que devem balizar as projeções e contrafactuais `2016–2036` do Agente 2.

---

## 1. Linha do Tempo Institucional — Os 4 Marcos Fiscais (2016–2026)

### 1.1 EC nº 95/2016 — Novo Regime Fiscal / "Teto de Gastos" (vigência efetiva: `2017–2022`)
- **Regra central:** Limitou o crescimento anual das despesas primárias pagas da União (por Poder/órgão) à **variação acumulada do IPCA** (crescimento real de **0,0% a.a.**) por 20 exercícios financeiros (`2017–2036`), com previsão de revisão do índice apenas a partir do 10º ano. Os pisos constitucionais de saúde e educação passaram a ser corrigidos pelo IPCA (desvinculados da receita durante a vigência).
- **Exceções originais:** Transferências constitucionais a Estados e Municípios (FPE/FPM), créditos extraordinários (art. 167, §3º CF — calamidades/imprevisibilidade), complementação da União ao Fundeb, capitalização de estatais não dependentes e despesas com eleições da Justiça Eleitoral.
- **Emendas e *waivers* que alteraram o regime na prática:**
  - **EC 106/2020 ("Orçamento de Guerra"):** autorizou despesas extraordinárias de combate à pandemia de COVID-19 fora do teto (`R$ 616,2 bi` reais em créditos extraordinários no RTN de 2020, `5,65%` do PIB).
  - **EC 109/2021 ("PEC Emergencial"):** criou gatilhos de contenção quando despesas obrigatórias ultrapassassem `95%` da despesa primária sujeita e permitiu nova rodada de Auxílio Emergencial fora do teto.
  - **EC 113/2021 e EC 114/2021 ("PEC dos Precatórios"):** alteraram o período de apuração do IPCA do teto (gerando espaço fiscal nominal) e instituíram sublimite anual para pagamento de precatórios judiciais — posteriormente declarado inconstitucional pelo STF em 2023, gerando a quitação extraordinária de passivos acumulados em dez/2023.
  - **EC 123/2022 ("PEC Kamikaze / Benefícios"):** instituiu estado de emergência em ano eleitoral para ampliar o Auxílio Brasil para R$ 600 e criar auxílios a combustíveis/caminhoneiros/taxistas fora do teto até dez/2022.

### 1.2 EC nº 126/2022 — PEC da Transição (promulgada em 21/12/2022; efeitos em `2023`)
- **Regra central:** Ampliou o limite de despesas primárias de `2023` em **R$ 145 bilhões** fora do teto original para financiar a manutenção do Bolsa Família em R$ 600 + adicional de R$ 150 por criança até 6 anos, Farmácia Popular, Auxílio Gás, merenda escolar e recomposição de programas sociais e custeio.
- **Dispositivos complementares:** Excluiu do teto investimentos financiados por excesso de arrecadação (até ~R$ 23 bi) e recursos de convênios/doações/universidades federais; determinou ao Executivo o envio de Projeto de Lei Complementar até ago/2023 para instituir um novo regime fiscal em substituição definitiva à EC 95/2016.

### 1.3 Lei Complementar nº 200/2023 — Novo Arcabouço Fiscal / Regime Fiscal Sustentável (vigência: `2024–2026`)
- **Regra de gasto anticíclica com banda:** As despesas primárias sujeitas passam a crescer anualmente entre o **piso real de `0,6% a.a.`** e o **teto real de `2,5% a.a.`** (acima do IPCA), conforme a variação real da Receita Primária Líquida em 12 meses:
  - Crescimento real equivalente a **`70%`** da variação real da receita quando a meta de resultado primário for cumprida;
  - Redução do multiplicador para **`50%`** da variação real da receita no exercício seguinte caso a meta de resultado primário (incluindo banda de tolerância) seja descumprida.
- **Metas primárias e bandas:** Meta anual fixada na LDO com **banda de tolerância de `±0,25%` do PIB** (ex.: meta de `0,0%` PIB em 2024–2025 com piso de `-0,25%` PIB, desconsideradas exceções legais como precatórios acima do sublimite ou calamidades como RS/2024).
- **Piso de investimento público:** Fixação de piso anual mínimo para investimentos federais de **`0,6%` do PIB** (corrigido pelo IPCA nos anos seguintes), buscando evitar que ajustes fiscais recaiam exclusivamente sobre a formação bruta de capital público.
- **Mecanismos de controle (Art. 8º):** Acionamento de vedações constitucionais (art. 167-A da CF) caso as despesas obrigatórias superem `95%` das despesas primárias sujeitas, além de bloqueio/contingenciamento bimestral quando a projeção exceder os limites.

### 1.4 PEC 26/2026 → Emenda Constitucional nº 143/2026 (promulgada em 11/12/2026; efeitos práticos a partir de `2027`)
- **Gatilho automático vinculado à DBGG/PIB:** Acionado automaticamente sempre que o Banco Central constatar **crescimento anual da Dívida Bruta do Governo Geral em % do PIB (DBGG/PIB)** no exercício anterior.
  - *Achado empírico direto da nossa base BCB (`13762`):* a DBGG/PIB subiu de **`78,64%` em dez/2025** para **`83,70%` em out/2026** (+5,06 p.p. em 10 meses), indicando **probabilidade muito elevada de acionamento imediato do gatilho já em 2027**!
- **Pacote de contenção sob gatilho ativo:**
  1. **Rebaixamento do teto real de despesas primárias sujeitas:** cai de `2,5% a.a.` para **`1,8% a.a.`**;
  2. **Custeio administrativo:** corte de **`30%`** (preservados os mínimos constitucionais de saúde e educação);
  3. **Emendas parlamentares abrangidas:** corte de **`10%`**;
  4. **Gastos tributários sujeitos (renúncias fiscais):** corte de **`20%`**;
  5. **Fundo Eleitoral:** corte de **`30%`**;
  6. **Pessoal e encargos sociais:** reajuste/crescimento travado à variação do **IPCA do ano anterior** (0% real).
- **Regras estruturais adicionais e exceções preservadas na Câmara:**
  - Endurecimento de critérios de concessão e perícias judiciais de benefícios do **INSS e BPC/LOAS**, vedando o acúmulo de pagamentos retroativos;
  - Criação de **CIDE sobre serviços digitais prestados por grandes plataformas de tecnologia (*Big Techs*)**;
  - Autorização constitucional para constituição de **Fundo de Investimentos Estruturantes**;
  - **Pontos retirados/preservados durante a tramitação na Câmara:** mantidos fora das travas/cortes o **FPE, FPM e Fundeb**, bem como os **precatórios** (retirados de teto/conciliação obrigatória).
- **Projeção oficial de impacto fiscal:** até **R$ 1 trilhão acumulado em 10 anos (`2027–2036`)** — grandeza que será submetida a análise de sensibilidade e contrafactuais empíricos pelo Agente 2.

---

## 2. Debate Bibliográfico Simétrico (*Steelmanning*: Ortodoxia vs. Heterodoxia)

### 2.1 Visão Ortodoxa / Fiscalista (Marcos Mendes, Samuel Pessôa, Felipe Salto/IFI, Manoel Pires em diagnósticos de rigidez fiscal)

**Melhor versão do argumento:**
1. **Diagnóstico estrutural da rigidez brasileira:** Mais de `91%` do orçamento primário federal é composto por despesas obrigatórias com regras próprias de indexação real (salário mínimo no RGPS e BPC/LOAS, pisos vinculados à receita em saúde/educação e expansão do Fundeb). Sem uma regra de topo que force a sociedade a escolher prioridades — e sem reformas nas indexações obrigatórias — o gasto primário tende a crescer estruturalmente acima da produtividade e do PIB potencial.
2. **Por que o Arcabouço LC 200/2023 encontrou limite sob juros reais altos:** Embora tenha reduzido o déficit primário de `-2,09%` PIB (2023) para `-0,48%` (2025) e `-0,27%` (`2026_12m_out`), o ajuste apoiou-se pesadamente na elevação da receita líquida (`17,38% → 18,88%` PIB), enquanto a despesa primária real continuou expandindo `~3,4%–4,0% a.a.` (incluindo rubricas fora do limite) e a taxa real de juros acima de `9% a.a.` elevou os juros nominais consolidados a `8,99%` PIB, fazendo a DBGG saltar para `83,7%` PIB.
3. **Justificativa para travas automáticas e revisão de renúncias (EC 143/2026):** Regras com gatilhos objetivos vinculados à dívida/PIB, combinadas com revisão de gastos tributários (`-20%`), trava de pessoal ao IPCA e controle da judicialização de BPC/INSS, buscam restaurar a credibilidade da âncora fiscal, reduzir o prêmio de risco soberano e viabilizar a queda sustentável da taxa de juros neutra ($r^*$) — condição vista como indispensável para reativar o investimento privado sem inflação.

**Onde esta visão encontra tensão empírica nos dados `2015–2026`:**
- Sob a EC 95/2016 (`2017–2019`), a compressão real recaiu desproporcionalmente sobre **discricionárias e investimentos públicos** (`GND 4` caiu de `0,77%` PIB em 2016 para `0,51%` em 2019 e `0,40%` em 2021–2022), enquanto a DBGG ainda subiu de `69,8%` (2016) para `74,4%` (2019) e a FBKF total atingiu o piso histórico (`14,56%` em 2017) com crescimento médio modesto (`1,44% a.a.`).
- Cortes lineares de `30%` sobre uma base de custeio administrativo já reduzida (`0,55%` PIB / R$ 75,6 bi em 2026, ante `0,79%` PIB em 2016) podem gerar baixa economia agregada (~0,11%–0,16% PIB) frente ao risco operacional de paralisia (*shutdown*) de serviços públicos essenciais.

---

### 2.2 Visão Heterodoxa / Desenvolvimentista (Laura Carvalho, Esther Dweck, Pedro Rossi, Nelson Barbosa, Luiz Carlos Bresser-Pereira)

**Melhor versão do argumento:**
1. **Crítica ao congelamento real e ao viés pró-cíclico da EC 95/2016:** Congelar o gasto primário em termos reais (0% a.a.) em um país com envelhecimento populacional e carência de infraestrutura comprime mecanicamente saúde, educação, ciência e investimento público (`GND 4` encolheu `-40%` reais entre 2016 e 2021), deprimindo o multiplicador de demanda e o estoque de capital público (*crowding-in* perdido), o que prolongou a estagnação de `2017–2019` e a taxa de desocupação acima de `12%`.
2. **Papel anticíclico da pandemia (`2020`) e recomposição social (`2023`):** Os gastos extraordinários de 2020 (`R$ 616 bi` reais) amorteceram a queda do PIB e da pobreza, e a recomposição de 2023 (EC 126 — Bolsa Família e investimentos) coincidiu com três anos consecutivos de crescimento acima de `2,2%–3,4% a.a.`, queda da desocupação ao piso histórico (`5,1%`) e redução da informalidade (`40,8% → 37,5%`).
3. **Crítica à dominância dos juros sobre a DBGG e riscos da EC 143/2026:** Os dados do RTN e BCB mostram que a disparada recente da DBGG (`73,8%` em 2023 → `83,7%` em out/2026) ocorreu **simultaneamente à redução drástica do déficit primário** (`-2,09% → -0,27%` PIB), sendo impulsionada primariamente pela conta de **juros nominais (`6,56% → 8,99%` PIB)** sob Selic real acima de `9%`. Atrelar um gatilho fiscal rígido (EC 143/2026) à alta da DBGG/PIB cria um risco de **ciclo vicioso pró-cíclico**: se juros altos ou desaceleração do PIB elevam a DBGG/PIB, o gatilho impõe cortes automáticos no custeio, nos investimentos e na proteção social (INSS/BPC), o que pode enfraquecer ainda mais o denominador (PIB) sem resolver o custo financeiro da dívida.

**Onde esta visão encontra tensão empírica nos dados `2015–2026`:**
- Mesmo após a recuperação da receita líquida (`+1,50 p.p.` PIB entre 2023 e `2026_12m_out`), a despesa primária real total voltou a crescer **`+3,37%` em 2025 e `+4,03%` em `2026_12m_out`**, impulsionada por despesas obrigatórias com forte inércia demográfica e judicial (`RGPS` +R$ 155 bi reais desde 2022; `BPC/LOAS` +55,9% reais desde 2021; `Sentenças/Precatórios` acima de R$ 106–111 bi/ano), sem gerar superávit primário suficiente para neutralizar o diferencial $r - g > 0$.
- A coexistência de crescimento real moderado com inflação de serviços/demanda aquecida e expectativas desancoradas alimenta a avaliação (inclusive no próprio BCB) de que o impulso fiscal de 2023–2026 contribuiu para manter a Selic em patamar restritivo, limitando o espaço para redução rápida dos juros sem sinalização fiscal crível.

---

## 3. Tabela Factual Auditada — Decomposição do RTN e Indicadores Macro (`2015–2026_12m_out`)

*Fonte: Tesouro Nacional (`tesouro_rtn_serie_historica.xlsx`, abas `1.2`, `1.2-B`, `1.3-A`, `1.4-A`, `2.2`, `2.2-A`, `2.3-A`, `2.4-A`), BCB SGS (`13762`, `5793`, `5760`, `433`, `4390`) e IBGE (`1846`, `6381`, `8529`). Todos os valores reais estão em **R$ bilhões constantes de Outubro/2026 (IPCA oficial do Tesouro)**.*

### 3.1 Receita, Despesa Primária, Rigidez Orçamentária e Investimento Público

| Período | Regime | Rec. Líq. (% PIB) | Desp. Prim. (% PIB) | Desp. Prim. Real (R$ bi) | Var. Real Desp. (%) | Obrig. (% Desp.) | Discric. (% Desp.) | Discric. Real (R$ bi) | Custeio Adm. Real (R$ bi / % PIB) | Inv. GND 4 Real (R$ bi / % PIB) | Prim. RTN (% PIB) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2015** | Pré-Teto | 17,42 | 19,43 | 2.076,8 | +1,87 | 89,10 | 10,90 | 226,6 | 75,5 (0,71%) | 69,5 (0,65%) | -2,01 |
| **2016** | Pré-Teto | 17,37 | 19,95 | 2.054,5 | -1,08 | 88,65 | 11,35 | 232,7 | 80,9 (0,79%) | 78,8 (0,77%) | -2,57 |
| **2017** | EC 95 Pré-COVID | 17,54 | 19,43 | 2.032,8 | -1,05 | 90,83 | 9,17 | 186,0 | 71,4 (0,68%) | 60,0 (0,57%) | -1,89 |
| **2018** | EC 95 Pré-COVID | 17,59 | 19,31 | 2.072,7 | +1,96 | 90,45 | 9,55 | 197,5 | 71,2 (0,66%) | 63,1 (0,59%) | -1,72 |
| **2019** | EC 95 Pré-COVID | 18,23 | 19,52 | 2.129,0 | +2,72 | 88,60 | 11,40 | 241,0 | 68,5 (0,63%) | 55,6 (0,51%) | -1,29 |
| **2020** | EC 95 Pandemia | 15,83 | 25,59 | 2.791,0 | +31,09 | 94,44 | 5,56 | 154,6 | 64,5 (0,59%) | 59,8 (0,55%) | -9,77 |
| **2021** | EC 95 Waivers | 17,52 | 17,91 | 2.133,2 | -23,57 | 92,32 | 7,68 | 161,7 | 60,2 (0,51%) | 47,0 (0,40%) | -0,39 |
| **2022** | EC 95 Waivers | 18,41 | 17,95 | 2.188,2 | +2,58 | 91,59 | 8,41 | 183,3 | 62,7 (0,52%) | 48,9 (0,40%) | +0,46 |
| **2023** | EC 126 Transição | 17,38 | 19,46 | 2.460,6 | +12,45 | 91,39 | 8,61 | 211,3 | 65,8 (0,52%) | 67,7 (0,54%) | -2,09 |
| **2024** | LC 200 Arcabouço | 18,35 | 18,72 | 2.443,6 | -0,69 | 91,67 | 8,33 | 203,2 | 67,9 (0,52%) | 66,3 (0,51%) | -0,36 |
| **2025** | LC 200 Arcabouço | 18,31 | 18,80 | 2.525,9 | +3,37 | 91,44 | 8,56 | 215,6 | 71,8 (0,54%) | 73,5 (0,55%) | -0,48 |
| **2026_12m_out*** | LC 200 (12m out/26) | 18,88 | 19,15 | 2.627,7 | +4,03 | 91,03 | 8,97 | 235,9 | 75,6 (0,55%) | 75,6 (0,55%) | -0,27 |

### 3.2 Grandes Blocos de Despesas Obrigatórias (R$ bi reais de Out/2026) e Quadro Macro/Fiscal

| Período | RGPS / Prev. (R$ bi) | Pessoal e Enc. (R$ bi) | BPC / LOAS (R$ bi) | Bolsa Fam. / Aux. Br. (R$ bi) | Sentenças / Precat. (R$ bi) | Créd. Extraord. (R$ bi) | Juros Consol. (% PIB) | DBGG BCB (% PIB) | PIB Real (%) | FBKF (% PIB) | Juro Real ex-post (%) | Desocup. (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **2015** | 778,2 | 425,9 | 76,1 | 48,3 | 46,0 | 10,8 | 8,37 | 65,50 | -3,55 | 17,84 | 2,36 | 8,40 |
| **2016** | 834,1 | 423,6 | 80,6 | 47,2 | 50,0 | 6,6 | 6,49 | 69,84 | -3,28 | 15,52 | 7,28 | 11,37 |
| **2017** | 885,2 | 451,4 | 85,4 | 44,8 | 51,1 | 1,3 | 6,09 | 73,72 | +1,32 | 14,56 | 6,81 | 12,88 |
| **2018** | 898,5 | 456,8 | 86,1 | 46,5 | 56,8 | 8,7 | 5,41 | 75,27 | +1,78 | 15,10 | 2,58 | 12,37 |
| **2019** | 925,4 | 462,6 | 88,3 | 48,7 | 61,6 | 5,0 | 4,97 | 74,44 | +1,22 | 15,47 | 1,57 | 12,03 |
| **2020** | 951,8 | 459,9 | 89,8 | 27,1 | 72,7 | 616,2 | 4,11 | 86,94 | -3,28 | 16,56 | -1,69 | 13,47 |
| **2021** | 939,4 | 435,2 | 89,6 | 33,9 | 72,9 | 154,6 | 4,98 | 77,31 | +4,76 | 17,92 | -5,11 | 13,50 |
| **2022** | 963,6 | 408,8 | 95,4 | 106,6 | 70,8 | 56,8 | 5,82 | 71,68 | +3,02 | 17,80 | 6,24 | 9,51 |
| **2023** | 1.039,3 | 420,3 | 107,2 | 192,4 | 173,8 | 3,2 | 6,56 | 73,83 | +3,24 | 16,41 | 8,04 | 8,04 |
| **2024** | 1.040,7 | 407,0 | 123,1 | 186,3 | 78,4 | 28,2 | 8,07 | 76,27 | +3,42 | 16,91 | 5,78 | 6,92 |
| **2025** | 1.083,8 | 424,6 | 134,3 | 167,0 | 106,0 | 6,7 | 7,91 | 78,64 | +2,29 | 16,68 | 9,66 | 5,95 |
| **2026_12m_out*** | 1.118,4 | 440,6 | 139,6 | 159,2 | 110,9 | 29,7 | 8,99 | 83,70 | +2,01 | 16,22 | 9,18 | 5,10 |

*\*Nota metodológica sobre `2026_12m_out`: os fluxos fiscais do RTN correspondem ao acumulado em 12 meses de nov/2025 a out/2026; o denominador de PIB nominal (`R$ 13.477,4 bi`) é o acumulado em 4 trimestres das Contas Nacionais Trimestrais (IBGE `1846`) até `2026Q3`; DBGG, IPCA 12m, Juro Real 12m e Desocupação correspondem à leitura oficial de `out/2026`, e Juros Nominais consolidados ao `2026Q3`.*

---

## 4. Alertas Metodológicos Obrigatórios para as Simulações do Agente 2 (`2027–2036`)

1. **Despesa Primária Total do RTN vs. Base Sujeita ao Limite Legal:**  
   Os limites da EC 95/2016, LC 200/2023 e EC 143/2026 não incidem sobre 100% da `Despesa Total` do RTN, pois há exclusões constitucionais/legais (como Complementação da União ao Fundeb — que saltou de R$ 21,6 bi em 2020 para R$ 67,8 bi em `2026_12m_out` —, créditos extraordinários, precatórios excluídos do teto e transferências constitucionais). Ao simular a EC 143/2026 (`teto de 1,8% real`), o Agente 2 deve explicitar a parcela sujeita vs. exceções (incluindo o risco de crescimento real acima de `1,8%` na despesa total mesmo com cumprimento formal do limite sujeito).
2. **Efeito Pontual de Precatórios em `2023`:**  
   A alta real de `+12,45%` na despesa primária em `2023` incorpora cerca de **R$ 100 bi reais** de quitação do passivo acumulado de precatórios das ECs 113–114/2021 (`Sentenças/Precatórios` saltaram de `R$ 70,8 bi` em 2022 para `R$ 173,8 bi` em 2023, voltando a `R$ 78,4 bi` em 2024). Recomenda-se explicitar a variação com e sem precatórios extraordinários de 2023.
3. **Diferença entre Investimento Público `GND 4` (`0,55%` PIB) e `Investimento Total RTN` (`0,72%` PIB):**  
   O conceito `GND 4` mede investimentos físicos/obras (`R$ 75,6 bi` em `2026_12m_out`), enquanto `Investimento Total RTN` inclui inversões financeiras (`GND 5`, ex.: aportes em fundos garantidores em 2020). Para testar efeitos de *crowding-in* e estoque de capital público até 2036, usar `GND 4`.
4. **Custeio Administrativo (`R$ 75,6 bi` / `0,55%` PIB) vs. Discricionárias Totais (`R$ 235,9 bi` / `1,72%` PIB):**  
   O corte de `30%` da EC 143/2026 incide sobre o custeio administrativo (excluídos mínimos de saúde e educação), e não sobre o total das despesas discricionárias. A base de cálculo real e as exceções constitucionais devem ser explicitadas nos parâmetros do modelo de projeção `2027–2036`.
5. **Base de Gastos Tributários e CIDE Digital:**  
   O RTN registra receitas e despesas efetivas de caixa, não o demonstrativo de gastos tributários da Receita Federal (DGT — historicamente na faixa de ~4%–5% do PIB no total, dos quais apenas fração é alcançável sem violar imunidades constitucionais como Zona Franca de Manaus, Simples Nacional e cesta básica). Nas projeções do Agente 2, o rendimento efetivo do corte de `20%` em gastos tributários sujeitos e da CIDE digital deve ser tratado como **parâmetro com análise de sensibilidade** (cenário conservador vs. cenário oficial de R$ 1 trilhão em 10 anos).
