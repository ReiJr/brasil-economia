# Parecer Crítico Anti-Viés — Estudo 05: Superávit/Déficit Primário vs. Taxa de Juros (Brasil `1999–2026` e 16 Países `1995–2025`)

**Responsável pela Auditoria:** Agente 3 — Revisor Crítico ("Advogado do Diabo") e Editor  
**Objeto Auditado:** `estudos/05_fiscal_vs_juros_brasil_e_mundo/01_curadoria_fiscal_vs_juros.md`, `02_analise_fiscal_vs_juros.md` e tabelas CSV auditáveis em `resultados/` (`bloco1_brasil_regimes.csv`, `bloco1_granger_brasil.csv`, `bloco1_lp_brasil.csv`, `bloco2_paises_2000_2024.csv`, `bloco2_regressoes_painel.csv`, `bloco3_decomposicao_residuo_brasil.csv`).  
**Data do Parecer:** 14/12/2026  

---

## 1. Veredito Formal de Auditoria e Checklist do Protocolo

> ### VEREDITO FORMAL: **APROVADO COM RESSALVAS**
>
> O Estudo 05 cumpre com distinção os seis critérios do `PROTOCOLO_METODOLOGICO.md`, resolvendo três armadilhas clássicas de dados que frequentemente contaminam o debate público sobre juros no Brasil (correção do viés de `+2,44 p.p.` do `IMF pb` no Brasil; controle explícito do outlier `Turquia 2021–2024`; e separação rigorosa entre taxa básica BIS, título soberano 10Y OCDE/FRED e taxa bancária WDI). Fica **aprovado para edição pública em `saidas/`**, desde que incorpore explicitamente as **ressalvas técnicas** da Seção 4 (amostra reduzida de `4` emergentes no 10Y, ausência de surpresas fiscais narrativas/Focus fiscal, interpretação cuidadosa do "Resíduo Brasil" e da diferença entre taxa de curto prazo BIS vs. curva longa 10Y).

### 1.1 Checklist de 6 Critérios (`PROTOCOLO_METODOLOGICO.md`)

| # | Critério | Status | Evidências Verificadas na Auditoria e Ressalvas Pontuais |
| :-: | :--- | :---: | :--- |
| **1** | **Fontes verificadas** | **APROVADO** *(c/ nota menor)* | 28/28 consultas oficiais disponíveis coletadas com 0 erros (IMF PFMH/WEO, BIS `WS_CBPOL`, FRED/OECD 10Y, WDI, BCB Olinda Focus `9.513` obs, Ipeadata/B3 Swap 360d e BCB `5793`/`13762`), com validações cruzadas exatas (`pb == rev - prim_exp` diff `0,000000 p.p.`; BIS vs. Selic `r = 0,9994`; CPI IMF vs. WDI `r = 0,9996`). *Nota menor auditada:* pequena diferença de agregação na média ex-ante Swap/Focus de `1999–2013` entre `01_curadoria` (`8,49%`, média anual `2002–2013`) e `bloco1_brasil_regimes.csv` (`9,03%`, refletindo o recorte/ponderação temporal com `2001-12/2002`) — sem alterar o achado substantivo. |
| **2** | **Simetria respeitada** | **APROVADO** | Contrasta simetricamente a tradição ortodoxa (Arida, Bacha & Lara-Resende 2005; Blanchard 2004; Bacha 2010; Goldfajn & Bicalho 2011; Marcos Mendes; Samuel Pessôa) com a tradição heterodoxa/crítica (Bresser-Pereira & Nakano 2002; Lara Resende 2017; Nelson Barbosa; Laura Carvalho; Esther Dweck), testando os canais previstos por ambas em Brasil e 16 países. |
| **3** | **Premissas explícitas** | **APROVADO** *(c/ ressalva)* | Especificações TWFE (erros clusterizados CR1 por país), Pooled, Cross-Section (HC3), Granger (`p=1..4`) e Local Projections (HAC Newey-West com controles globais/cíclicos) estão integralmente documentadas. *Ressalva auditada no Bloco 3:* a decomposição do "Resíduo Brasil" (`+3,29` a `+4,08 p.p.`) utiliza a equação *pooled* da taxa básica de curto prazo BIS (onde `b_primario` é ligeiramente positivo por endogeneidade cíclica e `b_dbgg` é próximo de zero), razão pela qual o canal fiscal aparece de apenas `+0,14` a `+0,69 p.p.` — ao passo que na curva longa 10Y (`TWFE Emergentes`), o coeficiente estrutural da DBGG é muito maior (`+0,76 p.p.` por +10 p.p. de dívida). |
| **4** | **Reprodutibilidade** | **APROVADO** | Script offline versionado (`rodar_estudo_fiscal_vs_juros.py`, `SEED = 202505`, `1.482 ms`) regenera integralmente o JSON e os 8 CSVs; todos os números conferidos nos 6 CSVs-chave batem 100% com o texto do relatório. |
| **5** | **Limitações declaradas** | **APROVADO** | Declara explicitamente endogeneidade cíclica do primário observado, amostra curta de emergentes com 10Y (`4 países`), ausência de instrumento fiscal narrativo e o caráter de "caixa-preta empírica" do Resíduo Brasil. |
| **6** | **Trade-offs mapeados** | **APROVADO** | Evidencia por que tanto o fiscalismo simplista ("basta cortar gasto que o juro despenca") quanto o negacionismo fiscal ("dívida e poupança não importam em emergentes") falham frente aos dados. |

---

## 2. A Crítica Ortodoxa Mais Forte (*Steelmanning*)

Sob a ótica de economistas ortodoxos/mainstream de referência (**Edmar Bacha, Ilan Goldfajn, Samuel Pessôa, Marcos Mendes, Armínio Fraga** e o trabalho original de **Arida, Bacha & Lara-Resende, 2005**), o Estudo 05 exige **três contrapontos técnicos decisivos** para que seus resultados não sejam lidos equivocadamente como "prova de que o fiscal não reduz juros":

1. **O fluxo primário observado sofre de severa endogeneidade de expectativas — o que move os juros é a trajetória *esperada* da dívida e a poupança:**
   - Mercados financeiros são *forward-looking*: um superávit primário de um trimestre passado (`Δ Primário` no teste de Granger ou nas Projeções Locais) é largamente previsível e pro-cíclico (sobe quando a economia aquece e o Banco Central *sobe* a Selic — explicando o sinal positivo de `+0,96` a `+1,15 p.p.` em $h=6..8$ na LP de juro ex-post!).
   - Quando o estudo migra da taxa *overnight* para a **curva longa soberana (10 anos)** com efeitos fixos de país e ano (`TWFE`, $R^2 = 0{,}921$), **exatamente os dois fundamentos previstos pela teoria ortodoxa aparecem fortemente significativos**: (i) **`+10 p.p.` de estoque de dívida bruta (DBGG)** elevam o juro real 10Y em **`+0,16 p.p.` nos avançados (`p = 0,049`)** e **`+0,76 p.p.` nos emergentes (`p = 0,085`)**; e (ii) **`+10 p.p.` de Poupança Bruta** reduzem o juro longo em **`-1,12 p.p.` (`p = 0,0088`)**! Como o Brasil tem poupança bruta de apenas `16,07%` (metade da Índia `32,66%` e da Coreia `34,38%`) e DBGG muito acima dos pares emergentes (`72,6%` média `2000–2024`; `83,7%` em out/2026), os fundamentos ortodoxos exercem pressão real sobre o juro de equilíbrio ($r^*$).
2. **O "Resíduo Brasil" (`+3,3` a `+4,1 p.p.`) não é "prova de arbitrariedade do BC" — ele condensa gargalos institucionais ortodoxos clássicos:**
   - Na decomposição do Bloco 3, o pequeno peso atribuído ao fiscal (`+0,14` a `+0,69 p.p.`) decorre de usar a regressão *pooled* sobre a taxa básica de curto prazo BIS (sem captar o efeito 5× maior da DBGG na curva longa de emergentes nem o risco fiscal *prospectivo* de um orçamento `>91%` rígido).
   - Além disso, boa parte do "efeito fixo Brasil" reflete fatores amplamente documentados pela literatura mainstream brasileira (Arida, Bacha & Lara-Resende 2005; Goldfajn & Bicalho 2011): **memória de hiperinflação e calotes internos (como o Plano Collor)**, **incerteza jurisdicional/contratual**, **inércia e indexação de preços/salários**, e a **segmentação do mercado de crédito** (alta parcela histórica de crédito direcionado/subsidiado que reduz a potência da Selic, forçando o Banco Central a aplicar uma taxa básica muito maior sobre o crédito livre para obter a mesma desinflação).
3. **Na Era de Superávit (`1999–2013`), o superávit não foi "inútil" — ele viabilizou uma queda histórica de quase 8 pontos no juro real:**
   - Olhar apenas a média agregada de 15 anos (`9,03%` ex-ante) esconde a **trajetória de convergência**: partindo de crises severas (`1999–2005`: superávit de `+3,46%`, `EMBI+` de `827 bps` e juro real ex-ante de **`13,80%`**), a persistência fiscal combinada a reservas internacionais e melhora institucional derrubou o `EMBI+` para **`226 bps`** e reduziu o juro real ex-ante para **`6,05%` em `2006–2013`** (chegando a **`3,83%` em `2011–2013`**), mantendo a DBGG estável em `51,5%`. O recuo posterior em `2014–2021` deveu-se sobretudo a juros globais zerados (`FEDFUNDS 0,93%` em `2014–2019`) e pandemia — e foi abruptamente revertido assim que os juros mundiais normalizaram com a DBGG brasileira já perto de `80%–84%`.

---

## 3. A Crítica Heterodoxa / Pós-Keynesiana Mais Forte (*Steelmanning*)

Sob a ótica de economistas heterodoxos, pós-keynesianos e críticos da convenção monetária brasileira (**Luiz Carlos Bresser-Pereira, André Lara Resende [fase 2017+], Nelson Barbosa, Laura Carvalho, Esther Dweck, Pedro Rossi**), os achados empíricos do Estudo 05 representam uma **refutação severa do mantra simplista "austeridade fiscal baixa os juros"**:

1. **15 anos seguidos de superávit primário não tiraram o Brasil do topo mundial dos juros reais:**
   - Durante uma década e meia (`1999–2013`), o Brasil entregou um esforço fiscal extraordinário — média oficial BCB de **`+2,91%` do PIB de superávit primário** (acima de praticamente qualquer grande economia comparável) — e mesmo assim manteve o **maior juro real do planeta** (`9,03%` ex-ante; `7,86%` ex-post) e um **"Resíduo Brasil" não explicado de `+4,60` a `+4,90 p.p.` (`85%` a `93%` do excesso de juros!)** em plena Era de Superávit (`2003–2013`)!
   - Paralelamente, o painel de 16 países (`2000–2024`) mostra que **EUA (`primário -2,97%, juro real -0,62%`)**, **Japão (`-3,32%, -0,37%`)**, **Reino Unido (`-2,20%, -0,10%`)**, **França (`-1,99%, -0,23%`)**, e mesmo emergentes sem moeda de reserva como **Índia (`-3,13%, +0,63%`)**, **Polônia (`-1,83%, +1,25%`)** e **Indonésia (`+0,37%, +1,30%`)** conviveram com déficits fiscais recorrentes e juros reais muito inferiores aos brasileiros (`+5,66%`). Isso refuta a narrativa determinista de que basta produzir superávit primário para convergir aos juros internacionais.
2. **A causalidade financeira reversa (`Juros → Conta de Juros → Dívida`) é o mecanismo estatisticamente esmagador no Brasil:**
   - Enquanto os testes de Granger e Projeções Locais no Brasil (`2003–2025`) **não encontram nenhum efeito negativo significativo** do superávit primário ou da variação da DBGG sobre o juro ex-ante ou sobre o `EMBI+`, o sentido oposto é estatisticamente esmagador: `Δ Juro Real Ex-Ante` causa Granger `Δ Conta de Juros NFSP` em **todas as defasagens** (`p = 0,0006` em 3 trimestres), e nas Projeções Locais cada **`+1 p.p.` no juro real ex-ante eleva a conta de juros públicos em `+0,48 p.p.` do PIB em 4 trimestres (`p = 0,0010`), `+0,60 p.p.` em 7 trimestres (`p = 0,0008`) e `+0,55 p.p.` em 12 trimestres (`p = 0,036`)**.
   - Esse achado comprova empiricamente o alerta de Lara Resende (2017) e Bresser-Pereira & Nakano (2002): com dívida de prazo curto e fortemente indexada à Selic (LFTs), **uma convenção monetária excessivamente restritiva fabrica o próprio déficit nominal** — exatamente o paradoxo observado em `2026_12m_out` (primário de `-0,27%` PIB, mas conta de juros de `8,99%` PIB fazendo a DBGG saltar para `83,70%`).
3. **Fragilidade amostral do resultado 10Y nos emergentes e a inutilidade de atacar só `15%` do problema:**
   - Mesmo o achado favorável ao canal fiscal ortodoxo no Bloco 2 (`+0,76 p.p.` no juro 10Y por `+10 p.p.` de DBGG em emergentes) apoia-se em **apenas 4 países emergentes** presentes na base OCDE/FRED (`MEX, CHL, POL, ZAF`), excluindo Brasil, Índia, Indonésia, Colômbia e Turquia, com significância apenas marginal (`p = 0,0845`, perdendo significância em $t-1$, `p = 0,135`).
   - E mesmo aceitando integralmente a decomposição do Bloco 3, o componente fiscal explica apenas **`+0,14` a `+0,69 p.p.`** do excesso brasileiro (`< 15%` do total). Logo, insistir em baixar os juros **exclusivamente** via cortes fiscais recessivos (que deprimem o PIB e a arrecadação) ataca uma fração minúscula do problema enquanto ignora a estrutura financeira (LFTs, spread de `21 p.p.`, meta de inflação e convenção monetária).

---

## 4. Ressalvas Técnicas Obrigatórias (Para Toda Publicação em `saidas/`)

Toda comunicação pública baseada no Estudo 05 deve explicitar claramente estas **4 ressalvas metodológicas**:

1. **Amostra pequena de emergentes na curva longa 10Y (`n = 4`):** O resultado de que a DBGG pesa ~5× mais sobre os juros longos em emergentes (`+0,76 p.p.` vs. `+0,15 p.p.` nos avançados por +10 p.p. de dívida) vem de `MEX, CHL, POL, ZAF` (`N = 94`, `p = 0,0845`) porque Brasil, Índia, Indonésia, Colômbia e Turquia não têm série padronizada 10Y na OCDE/FRED. Deve ser apresentado como **evidência consistente e sugestiva**, não como elasticidade exata medida diretamente para o Brasil.
2. **Ausência de variável de expectativas/surpresas fiscais no Brasil:** As regressões brasileiras usam o primário observado (`BCB 5793`), não surpresas fiscais narrativas nem revisões das expectativas fiscais do Boletim Focus (previsão de primário e DBGG para $t+1/t+2$). Isso explica por que o modelo capta bem o repasse contábil de curto prazo (`Juro → Conta de Juros`), mas tem menor poder para isolar choques puros de credibilidade fiscal futura.
3. **O "Resíduo Brasil" (`+3,3` a `+4,1 p.p.`) é um conjunto de fatores não observados no painel:** Ele **não** prova sozinho nem que "o Banco Central erra 4 pontos na mão" (leitura heterodoxa caricatural) nem que "é tudo culpa do risco fiscal futuro" (leitura ortodoxa caricatural). Ele mede o quanto o juro real de política do Brasil excede o previsto pelos fundamentos macro observáveis dos pares — englobando simultaneamente incerteza jurisdicional, memória inflacionária/indexação, rigidez fiscal prospectiva, segmentação do crédito, LFTs e convenção monetária.
4. **Cuidado com a distinção `IMF pb` vs. `BCB 5793` e com a taxa bancária do WDI:** Sempre sinalizar que o primário `IMF PFMH` superestima o saldo brasileiro em `+2,44 p.p.` (por usar juros brutos) e nunca confundir a Selic/juro soberano com a taxa bancária real do WDI (`34,8%` no Brasil, dominada pelo spread).

---

**Conclusão do Gate do Agente 3:** Estudo 05 **Aprovado com Ressalvas** e liberado para síntese pública em `saidas/05_superavit_deficit_vs_juros_brasil_e_mundo.md`.
