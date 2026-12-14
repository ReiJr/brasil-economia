# Por Que o Brasil Patina Há Quase 40 Anos?

### *O que os dados oficiais de 1989 a 2026 realmente confirmam — e o que desmentem — nas duas grandes brigas da economia brasileira*

> **Em 30 segundos — o que você vai descobrir neste artigo:**
> - Entre 1990 e 2024, o brasileiro médio ficou relativamente **mais pobre** frente ao cidadão americano (`28,5% → 26,0%` da renda dos EUA), enquanto Coreia do Sul, Polônia, China e Chile dispararam.
> - Cruzamos **62 séries oficiais (IBGE, Banco Central, Tesouro, Banco Mundial e Penn World Table)** e rodamos simulações com **200.000 famílias e 10.000 empresas virtuais** em GPU.
> - **O veredito dos dados incomoda os dois lados:** os heterodoxos acertam sobre o colapso das obras públicas, o peso destrutivo do spread bancário (`21 p.p.`), o papel do câmbio competitivo (com risco controlado) e a perda de vínculos CLT; os ortodoxos acertam sobre a queda crônica da produtividade (`7º/7`), a baixa poupança, a economia fechada e o risco de gastar sem credibilidade fiscal.
> - **Nenhuma "bala de prata" vence sozinha:** tanto a austeridade pura quanto o impulso desenvolvimentista financiado só com dívida falham em testes de estresse. As saídas mais robustas combinam âncora fiscal crível, obras públicas seletivas, queda do spread bancário e reformas de produtividade.

---

## A sensação de andar em círculos — traduzida em números

Todo brasileiro que trabalha, empreende ou faz compras no supermercado conhece uma sensação difusa que atravessa gerações e governos: a de que o país corre muito para quase não sair do lugar. Desde a redemocratização, o Brasil venceu conquistas enormes — derrotou a hiperinflação (que chegou a **2.477% ao ano em 1993**), mais que dobrou o salário mínimo real (de **R$ 617 em 1995** para **R$ 1.607 em 2025**, em valores constantes de novembro de 2026) e derrubou o desemprego aberto ao menor nível da série recente (**5,1% no fim de 2025 e em outubro de 2026**).

Ainda assim, o motor do enriquecimento coletivo nunca engrenou de verdade. Entre **1989 e 2025**, o Produto Interno Bruto (PIB) brasileiro cresceu em média apenas **2,23% ao ano** (**2,34%** no período pós-Plano Real, de 1995 a 2025). Quando olhamos para o lado, o contraste assusta.

Em **1990**, o Brasil tinha uma renda por habitante (ajustada pelo poder de compra) de **US$ 12.633** — praticamente empatada com a **Polônia (US$ 12.822)**, pouco atrás da **Coreia do Sul (US$ 14.378)**, acima do **Chile (US$ 10.955)** e quase oito vezes maior que a da **China (US$ 1.667)**. Trinta e quatro anos depois, em **2024**, o placar do Banco Mundial conta outra história:

| País | Renda por habitante em 1990 | Renda por habitante em 2024 | Distância frente aos EUA (`1990 → 2024`) | Crescimento da Produtividade — PTF (`1990–2023`) |
| :--- | :---: | :---: | :---: | :---: |
| **Coreia do Sul** | US$ 14.378 | **US$ 55.071** | `32,4% → 72,8%` (**+40,4 p.p.**) | `+0,97% ao ano` |
| **Polônia** | US$ 12.822 | **US$ 45.153** | `28,9% → 59,6%` (**+30,8 p.p.**) | `+1,04% ao ano` |
| **Chile** | US$ 10.955 | **US$ 30.268** | `24,7% → 40,0%` (**+15,3 p.p.**) | `+0,11% ao ano` |
| **China** | US$ 1.667 | **US$ 23.842** | `3,8% → 31,5%` (**+27,7 p.p.**) | `+3,26% ao ano` |
| **México** | US$ 17.170 | **US$ 21.970** | `38,7% → 29,0%` (`-9,7 p.p.`) | `-0,73% ao ano` |
| **Brasil** | US$ 12.633 | **US$ 19.652** | `28,5% → 26,0%` (**-2,5 p.p.**) | **`-0,83% ao ano`** *(último lugar)* |

*Fonte: World Bank WDI (PIB per capita em US$ internacionais constantes PPC) e Penn World Table 11.0 via FRED.*

Por que ficamos para trás? Se você ligar a televisão ou abrir as redes sociais, ouvirá duas explicações prontas e inconciliáveis. De um lado, economistas **heterodoxos e desenvolvimentistas** apontam para os juros reais estratosféricos, o desmonte do investimento público, a desindustrialização e a precarização do trabalho. De outro, economistas **ortodoxos e liberais** culpam o colapso da produtividade, a baixa poupança, a economia fechada e um Estado caro que gasta mal e faz a dívida pública disparar.

No projeto aberto **Brasil Economia**, decidimos fazer algo raro no debate público brasileiro: parar de torcer por um dos lados e **submeter as duas teses aos exatamente mesmos dados públicos oficiais (1989–2026)**, com código aberto, auditoria anti-viés e simulações em larga escala. O resultado é revelador — porque **os dados confirmam peças decisivas de cada lado e desmontam as simplificações de ambos**.

---

## Parte 1 — Onde a crítica desenvolvimentista e heterodoxa acerta nos dados

Quem costuma rotular qualquer preocupação com juros, indústria ou obras públicas como "discurso ideológico" precisa encarar cinco fatos sólidos nas bases oficiais do IBGE, do Banco Central e do Tesouro Nacional.

### 1. O Estado parou de construir
Existe uma armadilha escondida nas contas do governo federal. Se você olhar a linha genérica "Investimento Total" do Tesouro Nacional em 2020, verá um salto aparente para `1,38%` do PIB — mas aquilo foi quase tudo aporte financeiro em fundos garantidores de crédito durante a pandemia (o chamado `GND 5`). Quando isolamos o investimento físico real em obras, estradas, portos e equipamentos — o **`GND 4`** (Grupo de Natureza de Despesa 4, que mede o que vira infraestrutura concreta) — o retrato é de abandono: caiu do pico de **1,15% do PIB em 2010** para o piso histórico de **0,40% em 2021–2022**, recuperando apenas para **0,55% do PIB em 2025**. Em nossos modelos Bayesianos (com 10.000 sorteios estatísticos entre 2009 e 2025), variações positivas nesse investimento físico aparecem associadas a expansão do investimento total da economia (`+1,36%`) e da indústria (`+0,90%`) — ainda que parte desse número reflita o fato de o governo investir mais quando a economia vai bem e cortar obras nas crises.

### 2. O pedágio invisível dos juros: não é só a Selic, é o spread de 21 pontos
Nos últimos 31 anos desde o Plano Real (`1995–2025`), o juro real básico brasileiro (a Selic descontada da inflação) teve média de **8,13% ao ano**, voltando a **9,66% em 2025** (`9,18%` em outubro de 2026). Mas há um vilão ainda menos discutido: o **spread bancário** — a diferença entre o juro que o banco paga para captar dinheiro e o juro que cobra de quem toma empréstimo. No fim de 2025, esse spread médio bateu **21,0 pontos percentuais** (segundo o Banco Central, série `20783`).

Nos testes econométricos com dados de 2011 a 2025, descobrimos um efeito amplificador impressionante: **cada aumento de 1 ponto percentual no juro real eleva o spread bancário em quase outro 1 ponto adicional (`+0,92 p.p.`)** em um ano. E **cada 1 ponto percentual a mais no spread está associado a uma queda de `-5,16%` a `-6,45%` no investimento produtivo (FBKF)** — a compra de máquinas, fábricas e construção civil. O crédito direcionado (como BNDES e crédito rural/habitacional) funciona como amortecedor de curto prazo imune à Selic, enquanto o crédito livre encolhe rapidamente. Em resumo: o freio financeiro sobre quem quer investir no Brasil não é só "fiscal" — é também um problema estrutural de concentração, garantias e custo bancário.

### 3. A maior perda de exportações industriais entre os países comparados — e o segredo do câmbio
Entre 1996 e 2025, a **indústria de transformação** brasileira cresceu menos do que o resto da economia em *todos* os ciclos (média de apenas **0,63% ao ano**, contra **2,27%** do PIB). Sua fatia na economia caiu do pico de **17,79% (2004)** para **12,01% (2019)** e **13,81% (2025)**. Nas exportações de mercadorias, sofremos a maior reprimarização entre os 7 países analisados: produtos manufaturados despencaram de **51,8% em 1990 para 23,2% em 2024** — enquanto Coreia (`87,3%`), China (`91,2%`), México (`79,0%`) e Polônia (`78,1%`) mantiveram pautas fortemente industriais.

Aqui aparece um dos achados mais interessantes da pesquisa: se você jogar o dólar e a indústria numa regressão simples, parece que dólar alto *prejudica* a indústria e derruba o investimento. Por quê? Porque no Brasil o dólar costuma disparar justamente no meio de crises graves (1999, 2002, 2008, 2015, 2020), quando o risco-país explode. Quando **limpamos os dados desse efeito de crise** (controlando por preço de commodities em dólar, termos de troca, juros americanos e pelo indicador de risco-país `EMBI+`), o resultado vira de ponta-cabeça: **uma depreciação real de 10% com risco-país sob controle passa a estimular a indústria em `+2,80%` em um ano e `+3,53%` em dois anos** (estatisticamente significativo a 5%). A tese novo-desenvolvimentista de autores como Luiz Carlos Bresser-Pereira e José Luis Oreiro ganha respaldo empírico — *mas com uma condição rígida*: só funciona quando o câmbio é competitivo **sem pânico fiscal**.

### 4. Menos desemprego, mas menos carteira assinada
Mesmo com o desemprego em mínima histórica (`5,15%` no 3º trimestre de 2026), os dados detalhados da PNAD Contínua revelam uma mudança estrutural profunda após o fim de 2017 (quando entrou em vigor a Reforma Trabalhista, somada à ressaca da recessão de 2015–2016 e à expansão dos aplicativos). Controlando pelo ciclo do PIB, a fatia de **trabalhadores assalariados formais (CLT e estatutários) caiu permanentemente `-3,19 pontos percentuais`** (recuando de `52,44%` dos ocupados em 2014 para `48,52%` em 2026), enquanto o trabalho **por conta própria saltou `+2,03` a `+2,31 p.p.`** (`22,66% → 25,21%`). Como muitos autônomos abriram MEI/CNPJ, saíram da estatística oficial de "informalidade" do IBGE (`37,50%`), mas ficaram sem FGTS, seguro-desemprego, férias e com contribuição previdenciária muito menor — como alertam estudiosos críticos do trabalho como Ricardo Antunes.

---

## Parte 2 — Onde a crítica ortodoxa e liberal acerta nos dados

Se os fatos acima dão fôlego às críticas heterodoxas, o outro lado do painel internacional e fiscal aplica um choque de realidade igualmente duro em quem acredita que basta estimular a demanda ou abrir a torneira do gasto público para o Brasil decolar.

### 1. Último lugar em quatro motores simultâneos do crescimento
A grande variável que explica quase 90% da diferença entre os países que enriqueceram e os que patinaram desde 1990 é a **Produtividade Total dos Fatores (PTF)** — o termômetro da eficiência com que um país usa suas máquinas, sua infraestrutura e o talento de seus trabalhadores. Na base da Penn World Table 11.0 (base `1990 = 100`), a PTF brasileira **despencou para `76,0` em 2023** (`-0,83% ao ano`). Nosso país amarga o **7º lugar em 7 países** em quatro pilares ao mesmo tempo:

| Pilar Estrutural (Médias `1990–2024`) | Brasil | Média dos 6 Pares (Coreia, China, Polônia, Chile, México, EUA) | Posição do Brasil |
| :--- | :---: | :---: | :---: |
| **Crescimento da Produtividade (PTF)** | **`-0,83% a.a.`** | `+0,88% a.a.` | **7º de 7** |
| **Investimento (FBKF % do PIB)** | **`18,20%`** *(16,68% em 2025)* | `25,98%` | **7º de 7** |
| **Poupança Bruta (% do PIB)** | **`16,22%`** *(14,1% em 2024)* | `26,38%` | **7º de 7** |
| **Abertura Comercial (Exp.+Imp. % PIB)** | **`24,93%`** | `56,17%` | **7º de 7** |
| **Gasto em Pesquisa e Desenv. (P&D % PIB)** | `1,12%` | `1,52%` | **4º de 7** *(acima de Polônia e Chile!)* |

Olhe para a última linha da tabela: **o Brasil gasta mais em Pesquisa e Desenvolvimento (`1,12%` do PIB) do que a Polônia (`0,85%`) e três vezes mais que o Chile (`0,36%`)**, mas é o único do grupo com produtividade em queda livre. Como destacam economistas como Fernando Veloso, Marcos Lisboa e Samuel Pessôa, o problema não é apenas "quanto" se gasta, mas um sistema tributário caótico que penaliza investimentos, uma economia fechada que encarece insumos industriais, educação básica/técnica deficiente e baixa conexão entre pesquisa acadêmica e empresas.

### 2. O alerta do México: ter indústria grande sem produtividade não enriquece ninguém
Outro antídoto poderoso contra dogmas aparece no caso do **México**. O país manteve uma indústria de transformação grande (**19,7% do PIB** na média) e exporta **79% de manufaturados** integrados aos EUA. Ainda assim, sua produtividade caiu (`-0,73% a.a.`) e sua renda per capita cresceu ainda menos que a do Brasil (`0,73%` vs. `1,31%` ao ano). Por outro lado, o **Chile**, com menos indústria (`12,8%`), combinou investimento alto (`24,1%`), abertura comercial (`62,6%`) e produtividade positiva, avançando `+15,3 p.p.` na direção da renda americana. Já os campeões absolutos (**Coreia, Polônia e China**) combinaram **tudo junto**: produtividade em alta, investimento elevado, abertura competitiva e manufatura sofisticada.

### 3. O peso real da dívida pública e do risco fiscal
Desde dezembro de 2011, a **Dívida Bruta do Governo Geral (DBGG)** — o total das dívidas do governo federal, estados e municípios em relação ao PIB — saltou de **51,27%** para **78,64% no fim de 2025** e **83,70% em outubro de 2026**. Quando a dívida parte de um patamar tão alto com juros reais perto de 10%, expandir obras ou subsídios sem fonte de financiamento crível faz o prêmio de risco subir, trava o corte da Selic e empurra o câmbio para desvalorizações de crise — justamente o tipo de dólar alto que, como vimos nos dados, derruba o investimento.

---

## Dois clichês que os dados desmontam de vez

Antes de passar às soluções, vale descartar duas caricaturas muito repetidas na internet:

1. **"Dívida alta destrói diretamente a indústria" (ou "dívida não importa nada"):** Se você calcular uma correlação ingênua entre o nível da dívida pública e o tamanho da indústria entre 2007 e 2025, aparece um número assustador (`-0,77`). Mas isso é uma **correlação espúria clássica**: duas séries com tendências opostas ao longo do tempo parecem ligadas mesmo sem relação direta. Quando removemos a tendência (olhando trimestre a trimestre), a correlação vira **`+0,05` — estatisticamente igual a zero**. A dívida importa muito, sim, mas pelo canal dos **juros, do risco e da compressão do orçamento**, não por uma relação mecânica instantânea.
2. **"A Reforma Trabalhista destruiu a renda" (ou "resolveu tudo"):** Os dados mostram os dois lados convivendo ao mesmo tempo: a fatia de carteira assinada realmente encolheu (`-3,2 p.p.`), mas após 2020 a taxa de desocupação despencou (`-4,59 p.p.`) e o **rendimento médio real habitual atingiu o recorde da série em 2026 (`R$ 3.788`)**, enquanto a informalidade oficial caiu para `37,5%`. O desafio hoje não é a falta de vagas, mas sim a **baixa produtividade dessas vagas e a fragilidade previdenciária dos milhões de trabalhadores por conta própria**.

---

## Parte 3 — O teste de estresse com 200.000 famílias numa GPU: qual saída funciona?

Para não ficarmos apenas no diagnóstico, programamos um laboratório econômico de agentes heterogêneos (**ABM/HANK**) rodando em uma **GPU NVIDIA L4 (22 GB)** com **200.000 famílias virtuais** (com rendas, riquezas e tipos de emprego calibrados exatamente ao Brasil real do fim de 2025) e **10.000 empresas** divididas entre indústria, agronegócio e serviços.

Submetemos essa economia virtual a **4 caminhos de saída ao longo de 5 anos** — e, mais importante, repetimos o experimento em **36 "mundos" diferentes**, variando os dois números em que ortodoxos e heterodoxos mais discordam: o quanto a dívida eleva os juros (prêmio de risco fiscal, $\phi_d$) e o quanto cada real de obra pública realmente aumenta a produtividade ($\lambda_{\text{infra}}$).

| Caminho Testado (Ano 5, `200.000` famílias na GPU L4) | PIB vs. Inércia | Investimento (% PIB) | Indústria (% VA) | Juro Real (Ano 5) | Dívida DBGG vs. Inércia | Renda dos 40% Mais Pobres | Formalidade (% ocup.) | Falência Industrial |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Inércia (Não fazer nada)** | `0,0%` | 17,2% | 12,9% | 4,7% | `0,0 p.p.` *(108,5%)* | `102,0` | 42,5% | `1,69%` |
| **1. Austeridade Pura** *(corta custeio e obras)* | **`-0,84%`** | 17,2% | 13,0% | 3,8% | **`-6,36 p.p.`** *(102,2%)* | **`97,3`** *(cai!)* | `40,4%` | `1,55%` |
| **2. Impulso Desenvolvimentista** *(obras `2%` PIB + crédito ind. + câmbio `+8%`, sem ajuste)* | **`+4,08%`** | 18,6% | **`15,6%`** | **`8,1%`** *(dispara)* | **`+5,44 p.p.`** *(114,0%)* | `114,8` | `50,0%` | `0,84%` |
| **3. Produtividade & Crédito** *(neutro fiscal + reformas de PTF + corte de spread)* | **`+6,84%`** | 18,3% | 14,5% | 4,1% | **`-16,53 p.p.`** *(92,0%)* | `114,2` | **`51,3%`** | **`0,14%`** |
| **4. Pacto Híbrido de Saída** *(obras `1,5%` + ajuste custeio + PTF + corte de spread)* | **`+6,82%`** | **`19,0%`** | `14,8%` | 5,0% | **`-14,14 p.p.`** *(94,4%)* | **`115,7`** *(maior)* | `50,4%` | **`0,14%`** |

*Fonte: Execução real na GPU NVIDIA L4 (`abm_hank_resumo_pacotes.csv`). Nota metodológica: o valor científico está na comparação dos desvios entre os pacotes, não na previsão do nível absoluto de 2030.*

**O que os 36 cenários de sensibilidade deixaram cristalino:**
- **A Austeridade Pura (Pacote 1)** alivia a dívida (`-5,2` a `-8,5 p.p.`), mas **encolhe o PIB, aumenta a desigualdade e reduz a renda dos 40% mais pobres** em todos os 9 cenários testados. Corta a febre fiscal às custas de estagnação social.
- **O Impulso Desenvolvimentista sem contrapartida fiscal (Pacote 2)** é o que mais reindustrializa (`15,6%`), mas **eleva a dívida pública em todos os 9 mundos (`+4,2` a `+7,0 p.p.`)**. Pior: no mundo de maior risco fiscal e baixa qualidade de obras, o **juro real salta para `11,7%–12,3%`** e as **falências industriais voltam a subir (`1,73%`)**, sabotando a própria indústria. *(Ressalva heterodoxa justa: o teste não simulou financiar as obras por tributação progressiva sobre renda e patrimônio do topo, o que mudaria a conta fiscal.)*
- **Os caminhos híbridos — Produtividade & Crédito (Pacote 3) e Pacto Híbrido (Pacote 4) — vencem em 100% dos 36 mundos**, tanto sob premissas heterodoxas quanto ortodoxas! O **Pacto Híbrido** entrega PIB **`+6,2%` a `+7,7%`** maior, reduz a dívida em **`-11,3` a `-18,8 p.p.`**, eleva a renda dos 40% mais pobres em **`+10,6%` a `+17,4%`** e derruba as falências industriais praticamente a zero (`0,14%`). *(Ressalva ortodoxa justa: no mundo real, reformas de produtividade e concorrência bancária demoram mais a amadurecer e têm alto custo político.)*

---

## O caminho realista — sem bala de prata

Se o Brasil quiser deixar para trás quatro décadas de mediocridade, os dados apontam para uma agenda que **combina o que funciona dos dois campos e abandona as ilusões de ambos**:

1. **Reconstruir o investimento público (`GND 4` rumo a `1,3%–1,5%` do PIB)** com banco de projetos de retorno comprovado e proteção contra cortes emergenciais — financiado pela revisão de custeio ineficiente, privilégios e renúncias tributárias sem retorno (e debate aberto sobre progressividade na renda);
2. **Atacar de frente o spread bancário de `21 p.p.`**, unindo credibilidade fiscal (para baixar a Selic estrutural) com concorrência bancária, Open Finance efetivo, execução rápida de garantias e crédito produtivo condicionado a metas reais de produtividade e exportação;
3. **Simplificar tributos e desonerar investimentos e exportações**, tirando o peso cumulativo sobre máquinas e fábricas;
4. **Fazer política industrial orientada à exportação e à produtividade** (modelo Coreia/Polônia, com prazos de saída e metas verificáveis — nunca proteção eterna ao mercado fechado), acoplada a uma **integração comercial gradual** que barateie insumos;
5. **Converter nosso gasto em P&D (`1,12%` PIB) em produtividade real**, integrando universidades, empresas e ensino médio técnico em larga escala;
6. **Criar proteção social portátil para o Brasil do conta própria e do MEI**, reduzindo o abismo de encargos entre CLT e PJ para evitar uma bomba-relógio previdenciária.

---

> ### Para quem quer ir mais fundo (e testar suas próprias crenças!)
> - **Nota metodológica e fontes:** Todos os dados citados vêm de séries primárias oficiais auditadas (IBGE SIDRA `1846`, `1621`, `4097`, `6381`, `6390`, `8529`; BCB SGS `433`, `4390`, `11752`, `13762`, `20783`; Tesouro Nacional RTN; Ipeadata `EMBI+`/`TTR`; World Bank WDI; Penn World Table 11.0 via FRED). As objeções ortodoxas e heterodoxas completas aos nossos próprios modelos estão publicadas na íntegra no [Parecer Crítico Anti-Viés (`estudos/02_analise_avancada_gpu/03_parecer_critico.md`)](../../estudos/02_analise_avancada_gpu/03_parecer_critico.md) e no [Relatório-Síntese Completo (`saidas/01_diagnostico_e_saidas_economia_brasil_1989_2026.md`)](../01_diagnostico_e_saidas_economia_brasil_1989_2026.md).
> - **Não acredite na nossa palavra — teste suas próprias premissas!** Abra o **Simulador Web Interativo** em [`saidas/simulador_web/index.html`](../simulador_web/index.html), deslize os controles de risco fiscal ($\phi_d$) e qualidade das obras ($\lambda_{\text{infra}}$) conforme a sua própria visão econômica e veja ao vivo o que acontece com o PIB, a dívida, a indústria e a renda dos 40% mais pobres.
