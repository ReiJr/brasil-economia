# Superávit Primário Realmente Baixa os Juros? O Que os Dados do Brasil (1999–2026) e de 16 Países (1995–2025) Revelam

**Relatório-Síntese Público — Estudo 05 (Projeto Brasil Economia)**  
**Edição e Auditoria Anti-Viés:** Agente 3 (Revisor Crítico e Editor) · **Curadoria e Econometria:** Agentes 1 e 2  
**Auditoria Metodológica:** Aprovado com Ressalvas explícitas ([`03_parecer_critico.md`](../estudos/05_fiscal_vs_juros_brasil_e_mundo/03_parecer_critico.md))  
**Fontes Primárias Verificadas:** IMF DataMapper (WEO e PFMH), BIS (taxas básicas de 16 bancos centrais), FRED/OCDE (juros soberanos de 10 anos), World Bank WDI (poupança e inflação), Banco Central do Brasil (SGS e Olinda Focus — `9.513` observações diárias) e B3/Ipeadata (Swap DI-Pré 360 dias).

> **A pergunta direta que guiou este estudo:**  
> *No Brasil, ouvimos há 30 anos uma frase quase automática: "se o governo cortar gastos e fizer superávit primário, os juros caem". Mas e na prática? Quando olhamos para os 27 anos recentes do Brasil e para outros 15 países no mundo, superávit primário realmente baixa os juros — ou a história é bem mais complexa?*

---

## 1. A Resposta Direta (Sem Dogma)

Os dados oficiais de **16 países ao longo de 30 anos (`1995–2025`)** e as séries brasileiras (`1999–2026`) desmontam **dois mitos opostos** ao mesmo tempo:

1. **O que é MITO (contra o fiscalismo simplista):** Gerar superávit primário **sozinho não elimina** o excesso estrutural de juros do Brasil. Em nenhuma regressão estatística — nem no Brasil nem no painel de 16 países — o superávit primário anual apresentou relação negativa mecânica e imediata com a taxa de juros real. O Brasil teve **15 anos consecutivos de superávit primário (`1999–2013`, média de `+2,91%` do PIB)** e, ainda assim, cobrou o **maior juro real do planeta** (`9,03%` *ex-ante*, ou seja, descontada a inflação esperada). Mesmo controlando por primário, dívida, inflação, poupança e juros dos EUA, o Brasil paga um **"Resíduo Brasil" de `+3,3` a `+4,1 pontos percentuais` a mais** do que o previsto pela régua dos outros 15 países.
2. **O que FUNCIONA de verdade (contra o negacionismo fiscal simplista):** Embora o fluxo de um ano isolado de primário não derrube a Selic num passe de mágica, o **estoque de dívida pública (DBGG)** e a **poupança doméstica** pesam fortemente sobre os **juros longos de mercado (títulos de 10 anos)**: no painel com efeitos fixos de país e ano ($R^2 = 0{,}92$), cada **`+10 p.p.` de dívida bruta elevam o juro real de 10 anos em `+0,16 p.p.` nos países ricos (`p = 0,049`) e `+0,76 p.p.` nos emergentes (`p = 0,085`, ~5 vezes mais forte!)**, enquanto cada **`+10 p.p.` de poupança bruta derrubam o juro longo em `-1,12 p.p.` (`p = 0,0088`)**. Em resumo: **controlar a trajetória da dívida é condição necessária para proteger a curva longa, mas está longe de ser suficiente para normalizar os juros brasileiros**.

---

## 2. A Prova dos 16 Países (`2000–2024`): Por Que Outros Países Têm Déficit e Juros Muito Mais Baixos?

Comparamos o Brasil contra **8 pares emergentes** (México, África do Sul, Indonésia, Polônia, Colômbia, Índia, Chile e Turquia) e **7 economias avançadas** (EUA, Japão, Alemanha, França, Reino Unido, Itália e Coreia do Sul). *(Atenção metodológica importante: usamos a taxa básica real do BIS e os títulos soberanos de 10 anos da OCDE — jamais misturando com taxas de empréstimo bancário — e mantemos o outlier da Turquia `2021–2024` separado nas regressões).*

| País (Grupo) | Resultado Primário IMF `2000–2024` (% PIB)* | Dívida Bruta IMF (% PIB) | Inflação Média (%) | Poupança Bruta (% PIB) | **Juro Real Básico (BIS, %)** | **Juro Real 10 Anos (OCDE, %)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Brasil** *(Emergente)* | **`+3,22`** *(BCB 02–24: +0,70)* | `72,6%` | `6,26%` | **`16,07%`** | **`+5,66%`** *(Ex-Ante 1a: `+6,72%`)* | — |
| **México** *(Emergente)* | `+0,73` | `45,8%` | `4,76%` | `20,09%` | `+2,15%` | `+3,14%` |
| **África do Sul** *(Emergente)* | `+0,10` | `43,8%` | `5,50%` | `15,51%` | `+1,94%` | `+3,78%` |
| **Indonésia** *(Emergente)* | `+0,37` | `38,9%` | `5,81%` | `29,35%` | `+1,30%` | — |
| **Polônia** *(Emergente)* | **`-1,83`** | `48,9%` | `3,56%` | `17,99%` | `+1,25%` | `+1,69%` |
| **Colômbia** *(Emergente)* | `+0,57` | `45,4%` | `5,37%` | `16,49%` | `+1,05%` | — |
| **Índia** *(Emergente)* | **`-3,13`** | `76,8%` | `6,00%` | **`32,66%`** | **`+0,63%`** | — |
| **Chile** *(Emergente)* | `+0,37` | `18,2%` | `3,78%` | `22,32%` | `+0,34%` | `+1,38%` |
| **Coreia do Sul** *(Avançado)* | `+1,93` | `41,9%` | `2,50%` | **`34,38%`** | `+0,36%` | `+1,48%` |
| **Reino Unido** *(Avançado)* | **`-2,20`** | `70,8%` | `2,53%` | `15,31%` | `-0,10%` | `+0,65%` |
| **França** *(Avançado)* | **`-1,99`** | `87,0%` | `1,92%` | `22,15%` | `-0,23%` | `+0,73%` |
| **Alemanha** *(Avançado)* | `+0,60` | `67,0%` | `2,06%` | `26,09%` | `-0,35%` | `+0,25%` |
| **Japão** *(Avançado)* | **`-3,32`** | **`182,0%`** | `0,42%` | `29,61%` | `-0,37%` | `+0,42%` |
| **Itália** *(Avançado)* | `+0,64` | `123,2%` | `2,14%` | `20,53%` | `-0,43%` | `+1,48%` |
| **Estados Unidos** *(Avançado)* | **`-2,97`** | `94,0%` | `2,58%` | `18,00%` | `-0,62%` | `+0,71%` |

*\*Nota técnica importante: no critério do FMI (PFMH), o resultado primário brasileiro aparece `+2,44 p.p.` mais alto do que no critério oficial do Banco Central (`BCB 5793`) porque o FMI soma juros brutos sem abater as receitas financeiras do setor público. Nas regressões de sensibilidade e nos dados domésticos abaixo, usamos o padrão oficial do BCB.*

**O que essa tabela ensina em 30 segundos:**
- **Por que EUA, Japão, França e Reino Unido têm déficits e dívidas enormes com juros reais negativos?** Porque emitem **moedas de reserva internacional** (dólar, iene, euro, libra) e tiveram inflação baixa e estável (`0,4%` a `2,6%`). O Brasil não tem esse privilégio: só o fato de ser um emergente sem moeda de reserva já adiciona **`+1,40 p.p.`** ao juro real básico no modelo internacional.
- **Por que até a Índia tem déficit de `-3,13%` e dívida de `76,8%` pagando só `+0,63%` de juro real?** Olhe a coluna de **Poupança Bruta**: a Índia poupa **`32,66%` do PIB** (e cresce `6,2%` ao ano), financiando sua dívida internamente com folga; o Brasil poupa apenas **`16,07%`**.
- **E mesmo frente a emergentes parecidos (`México +2,15%`, `África do Sul +1,94%`, `Colômbia +1,05%`), o Brasil ainda cobra `+3,5` a `+4,6 pontos percentuais` a mais!**

---

## 3. A Prova da História do Brasil (`1999–2026`): 15 Anos de Superávit vs. o Efeito Bumerangue dos Juros

Olhando para dentro de casa com as séries oficiais do Banco Central (`BCB 5793` e `DBGG 13762`) e o **juro real *ex-ante*** (o juro de 1 ano do mercado — Swap DI-Pré 360d — descontando a inflação esperada pelo Boletim Focus):

| Ciclo Fiscal Brasileiro | Primário BCB `5793` (% PIB) | Conta de Juros NFSP (% PIB) | DBGG Fim do Período (% PIB) | **Juro Real *Ex-Ante* Swap/Focus (%)** | Risco-País `EMBI+` (bps) | Juro EUA `FEDFUNDS` (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`1999–2005`** (Tripé + Superávit Alto) | **`+3,46%`** | `7,47%` | — | **`13,80%`** | `827` | `3,21%` |
| **`2006–2013`** (Superávit + Queda de Juros) | **`+2,64%`** | `5,34%` | `51,54%` | **`6,05%`** | `226` | `1,57%` |
| **`2014–2019`** (Reversão a Déficit + EC 95) | **`-1,50%`** | `6,12%` | `74,44%` | **`4,75%`** | `290` | `0,93%` |
| **`2020–2026*`** (Pandemia + LC 200) | **`-1,56%`** | `6,63%` *(8,99% em 2026)* | **`83,70%`** | **`5,57%`** *(>9% em 2025–26)* | `273` | `2,88%` |
| **Total `1999–2013` (Era de Superávit — 15a)** | **`+2,91%`** | `6,05%` | `51,54%` | **`9,03%`**† | `507` | `2,34%` |
| **Total `2014–2026*` (Era de Déficit — 13a)** | **`-1,53%`** | `6,40%` | `83,70%` | **`5,16%`** | `283` | `1,98%` |

*\*`2026*` = acumulado 12 meses até out/2026 (preliminar). †Média do painel trimestral/mensal disponível pós-dez/2001 (`8,49%` na média simples anual 2002–2013).*

**Duas lições históricas que precisam ser lidas juntas:**
1. **O que o lado ortodoxo mostra com razão:** o superávit de 15 anos **não foi inútil**. Junto com reservas internacionais e queda da inflação, ele ajudou a derrubar o risco-país de `827` para `226` pontos e **cortou o juro real *ex-ante* em mais da metade**, de **`13,80%` (`1999–2005`) para `6,05%` (`2006–2013`)** (chegando a `3,83%` em `2011–2013`), mantendo a dívida bruta controlada em `51,5%`. Já os juros mais baixos de `2014–2021` tiveram forte empurrão dos juros americanos perto de zero (`0,93%`) — e quando o juro global subiu em `2023–2026`, com a dívida brasileira já perto de `80%–84%`, os juros reais voltaram a disparar.
2. **O que o lado heterodoxo prova nos testes estatísticos — o "efeito bumerangue" dos juros:** nos testes de causalidade de Granger e nas Projeções Locais (`2003–2025`), **a direção causal mais esmagadora no Brasil é dos juros para a conta fiscal**, e não o contrário! Cada **`+1 p.p.` no juro real *ex-ante*** eleva a **conta de juros do setor público em `+0,48 p.p.` do PIB em 1 ano (`p = 0,0010`), `+0,60 p.p.` em 7 trimestres (`p = 0,0008`) e `+0,55 p.p.` até 3 anos depois (`p = 0,036`)**. Como boa parte da dívida brasileira é pós-fixada na própria Selic (as LFTs), subir juros infla quase imediatamente o déficit nominal e empurra a DBGG para cima — exatamente o paradoxo de 2026 (primário quase zerado em `-0,27%`, mas conta de juros em **`8,99%` do PIB**!).

---

## 4. A Anatomia do Juro Real Brasileiro: Por Que o Brasil Cobra 3 a 4 Pontos a Mais Que os Pares?

Para medir exatamente quanto do nosso juro real vem do fiscal e quanto vem de outros fatores, estimamos a "equação internacional dos juros" **usando apenas os outros 15 países (ou apenas os 8 emergentes pares)** e aplicamos essa régua aos números reais do Brasil em `2000–2024`:

> **Em português claro:** Se o Brasil fosse julgado exatamente pela mesma régua que determina os juros nos outros 15 países do mundo, qual deveria ser o nosso juro real básico? **Apenas `1,58%` a `2,36%` ao ano** — e não os **`5,66%`** observados (`6,72%` *ex-ante*)!

| Componente do Excesso de Juro Real do Brasil (`2000–2024`) | Régua dos 15 Países (`BRA = BCB 5793`) | Régua dos 8 Emergentes (`IMF Padrão`) | O que significa na prática |
| :--- | :---: | :---: | :--- |
| **Juro Real Médio dos Pares** | `+0,84%` | `+1,63%` | Patamar de referência internacional |
| **+ Status Emergente (sem moeda de reserva)** | `+0,64 p.p.` | `0,00 p.p.` *(já embutido nos emerg.)* | Prêmio por não emitir dólar/euro/iene |
| **+ Baixa Poupança Doméstica (`16,1%` PIB)** | `+0,22 p.p.` | `+0,28 p.p.` | Pouca poupança interna encarece o capital |
| **+ Inflação, Volatilidade, Crescimento e Juro EUA** | `-0,26 p.p.` | `-0,24 p.p.` | Diferencial líquido de inflação/ciclo |
| **+ Componente Fiscal Observado (Primário + DBGG)** | **`+0,14 p.p.`** | **`+0,69 p.p.`** | Explica fração pequena da taxa básica de curto prazo *(peso bem maior na curva longa 10Y)* |
| **= Juro Previsto pela Régua Internacional** | **`1,58%`** | **`2,36%`** | Onde o Brasil "deveria" estar pelos fundamentos |
| **+ "RESÍDUO BRASIL" NÃO EXPLICADO** | **`+4,08 p.p.` (`84,6%`)** | **`+3,29 p.p.` (`81,7%`)** | **O coração do mistério dos juros brasileiros!** |
| **= Juro Real de Política Observado no Brasil** | **`5,66%`** | **`5,66%`** | **Excesso total: `+4,03` a `+4,82 p.p.`** |

*(Nota de transparência auditada: mesmo nos anos recentes `2023–2024`, quando o juro americano subiu e passou a explicar `+1,22` a `+1,30 p.p.`, o **Resíduo Brasil** ainda ficou entre **`+3,23` e `+4,10 p.p.`** — e na Era de Superávit `2003–2013` era ainda maior: **`+4,60` a `+4,90 p.p.`**!)*

**O que existe dentro dessa "caixa-preta" de `+3,3` a `+4,1 pontos`?** As duas escolas apontam ingredientes reais que se somam (e nenhuma regressão sozinha separa em fatias exatas):
- **Do lado institucional/ortodoxo:** memória da hiperinflação e de quebras de contratos, insegurança jurídica, rigidez orçamentária futura (`>91%` de despesas obrigatórias gerando medo constante de solvência futura) e segmentação histórica do crédito direcionado que enfraquece a potência da Selic;
- **Do lado financeiro/heterodoxo:** estrutura da dívida concentrada em títulos pós-fixados (LFTs) que anulam o efeito riqueza das altas da Selic e retroalimentam o déficit financeiro, além de uma convenção monetária historicamente conservadora com meta de inflação (`3,0%`) mais estreita que a média histórica emergente.

---

## 5. O Que Realmente Baixa os Juros de Verdade no Brasil (5 Frentes Combinadas)

Se o fiscal explica apenas uma fatia do problema — mas perder o controle da dívida dispara a curva longa em países emergentes (`+0,76 p.p.` por +10 p.p. de DBGG) — a conclusão prática é inequívoca: **não vamos derrubar o juro real brasileiro para o padrão internacional só com teto de gastos, nem ignorando a dívida pública**. É preciso atacar **5 frentes juntas**:

1. **Estabilizar a trajetória futura da dívida pública (sem asfixiar obras):** o que importa para a curva longa de juros é o **estoque esperado da DBGG**, não cortes destrutivos de curto prazo. Regras críveis que contêm a aceleração das despesas obrigatórias e revisam renúncias fiscais sem retorno — preservando `GND 4` — reduzem o prêmio de risco fiscal sem matar o crescimento.
2. **Elevar a poupança doméstica (`16,1%` PIB) e a produtividade (PTF):** no painel internacional de 10 anos, cada `+10 p.p.` de poupança derrubam o juro real em `-1,12 p.p.`. Poupança pública menos negativa (em vez de déficit crônico), reforma tributária que desonera o investimento e ganho de PTF reduzem o juro neutro estrutural ($r^*$).
3. **Quebrar a inércia inflacionária e reformar a estrutura da dívida (reduzir dependência de LFTs):** desindexar contratos e alongar gradualmente o perfil da dívida (com menos títulos pós-fixados atrelados à Selic) aumenta a potência da política monetária — permitindo controlar a inflação com uma Selic bem mais baixa — e enfraquece o "efeito bumerangue" dos juros sobre a DBGG.
4. **Atacar o spread bancário (`21 p.p.`) e a insegurança jurídica do crédito:** segurança contratual, execução célere de garantias, concorrência bancária (Open Finance efetivo) e crédito produtivo avaliado por resultado reduzem o componente institucional/jurisdicional do Resíduo Brasil e barateiam o dinheiro na ponta para quem produz.
5. **Coordenação institucional entre política fiscal e monetária:** em vez da guerra fria entre um fiscal que tenta estimular enquanto o Banco Central puxa o freio de mão acima de 9% reais (inflando a própria dívida em `8,99%` do PIB), uma transição crível — onde a contenção verificável da trajetória da DBGG destrava cortes graduais e consistentes da Selic — é a única forma de sair da armadilha de juros mais altos do mundo.

---

*Nota de transparência metodológica: O coeficiente de dívida na curva longa de emergentes (`+0,76 p.p.` por +10 p.p. de DBGG) baseia-se nos 4 emergentes com série padronizada 10Y na OCDE/FRED (`México, Chile, Polônia e África do Sul`), e as séries temporais brasileiras não isolam surpresas fiscais narrativas. Leia as objeções completas ortodoxas e heterodoxas no [Parecer Crítico (`03_parecer_critico.md`)](../estudos/05_fiscal_vs_juros_brasil_e_mundo/03_parecer_critico.md).*
