# Roteiro de Comunicação Pública, Publicação Aberta e Divulgação Anti-Polarização

**Documento Final — Etapa 4 do Projeto Brasil Economia ("Mostrar Erros Atuais e Possíveis Soluções")**  
**Responsável:** Agente 3 (Revisor Crítico e Editor)  
**Base Técnica Auditada:** [`01_diagnostico_e_saidas_economia_brasil_1989_2026.md`](01_diagnostico_e_saidas_economia_brasil_1989_2026.md) e [`03_parecer_critico.md`](../estudos/02_analise_avancada_gpu/03_parecer_critico.md)

---

## 1. O Problema da Comunicação Econômica no Brasil (E Nossa Proposta de Valor)

O debate econômico brasileiro costuma sofrer de dois vícios gêmeos:
1. **Hermetismo acadêmico:** bons estudos ficam presos em *working papers* em inglês ou relatórios de 120 páginas que o cidadão comum, o empresário, o jornalista e o parlamentar não leem;
2. **Panfletagem polarizada:** nas redes sociais e na imprensa opinativa, cada lado escolhe 2 gráficos convenientes (*cherry-picking*) para provar que o outro lado "destruiu o país", destruindo a confiança pública nos dados.

**O diferencial único do projeto Brasil Economia:** temos **62 séries oficiais auditadas (1989–2026)**, código 100% reproduzível, resultados reais em **GPU NVIDIA L4** (`10.000` sorteios Bayesianos + `200.000` famílias simuladas), **críticas *steelman* dos dois lados** já publicadas no repositório e **zero filiação partidária**. Transformar isso em comunicação de alto impacto exige formatos que **convidem o leitor a testar suas próprias crenças** em vez de dar sermões.

---

## 2. Arquitetura de Publicação em 4 Canais Complementares

### Canal 1 — Repositório Aberto Reproduzível no GitHub ("Transparência Radical")
Antes de publicar qualquer artigo, o repositório público funciona como **selo de credibilidade**: qualquer economista (ortodoxo ou heterodoxo), jornalista de dados ou estudante pode baixar os dados, auditar o código e contestar qualquer parâmetro.

- **Estrutura recomendada para publicação pública (`README.md` vitrine):**
  - Selo **"Reproduza em 1 Clique no Google Colab"** apontando diretamente para `estudos/02_analise_avancada_gpu/colab_gpu_macro_brasil.ipynb` + `colab_bundle.zip`;
  - Link destacado para os **3 documentos-âncora**: (1) Relatório-Síntese Público (`saidas/01_...`), (2) Parecer Crítico com as objeções ortodoxa e heterodoxa (`03_parecer_critico.md`) e (3) Painéis HTML interativos (`painel_visual_piloto.html` e `painel_visual_estudo02.html`);
  - Seção **"Como Contestar Nossos Resultados (Issues & Pull Requests)"**: convida pesquisadores a abrir *issues* propondo novos parâmetros (ex.: um 5º pacote fiscal com reforma tributária progressiva ou um Proxy-SVAR com DI futuro) — transformando críticas em ciência colaborativa.
- **Licença sugerida:** `MIT` para código + `CC BY 4.0` para textos e gráficos (permite uso por jornalistas, professores e pesquisadores com atribuição).

---

### Canal 2 — Série Editorial de 5 Ensaios Curtos (1.200–1.500 palavras cada, Substack / Medium / Site Próprio)
Em vez de jogar um relatório longo de uma vez, publicar **1 ensaio por semana durante 5 semanas**, cada um focado em **1 pergunta que o público realmente faz**, com 1 gráfico principal limpo, 1 caixa *"O que os dois lados dizem"* e 1 caixa *"Onde o dado surpreende"*:

| Episódio | Título Editorial Sugerido | Pergunta Central & Dado-Gancho | Visualizações Já Prontas / Sugeridas |
| :---: | :--- | :--- | :--- |
| **Ensaio 1** | *Por que a Coreia, a Polônia e o Chile nos ultrapassaram desde 1990 — e o que o México nos ensina* | Como saímos de `28,5%` para `26,0%` da renda dos EUA? Por que ficamos em **7º/7** em PTF (`-0,83% a.a.`), poupança (`16,2%`) e abertura (`24,9%`) — e por que o México mostra que indústria sem produtividade não basta. | Gráfico comparativo `1990 → 2024` (Bloco 3 / `painel_visual_estudo02.html`). |
| **Ensaio 2** | *O Estado brasileiro gasta mais, mas parou de construir: o colapso silencioso do investimento público* | Como distinguir obras reais (`GND 4`, `0,55%` do PIB) da ilusão contábil de 2020 (`GND 5`), enquanto a DBGG saltou de `51,3%` para `83,7%`. O dilema real entre cortar obras e explodir a dívida. | `fig2_bvar10_gnd4_credito.png` + série histórica `GND 4` vs. `DBGG`. |
| **Ensaio 3** | *Não é só a Selic: como o spread bancário de 21 p.p. e o câmbio de crise travam quem investe* | Por que cada `+1 p.p.` na Selic sobe o spread em `+0,92 p.p.` e cada `+1 p.p.` de spread derruba o investimento em `-5%` a `-6%`. E o paradoxo do dólar: por que câmbio competitivo ajuda a indústria (`+3,5%`), mas dólar de pânico fiscal destrói investimento. | `fig1_bvar_regimes_irf.png` + gráfico LP `EMBI+` (sem vs. com controles). |
| **Ensaio 4** | *Desemprego na mínima histórica (5,1%), mas menos carteira assinada: o novo retrato do trabalho brasileiro* | Por que o desemprego caiu e a renda média bateu recorde (`R$ 3.788`), mas a CLT perdeu `-3,2 p.p.` pós-2017 enquanto a conta própria/MEI cresceu `+2,3 p.p.` — e qual a bomba-relógio previdenciária oculta. | Gráficos do Bloco 4 (`painel_visual_estudo02.html`). |
| **Ensaio 5** | *Testamos 4 saídas para o Brasil com 200 mil famílias virtuais numa GPU — e nenhum extremo venceu* | Comparação cristalina de **Austeridade Pura**, **Impulso Desenvolvimentista**, **Produtividade & Crédito** e **Pacto Híbrido** nos 36 cenários de risco fiscal ($\phi_d$) e qualidade das obras ($\lambda_{\text{infra}}$) + as **7 frentes práticas de saída**. | `fig3_abm_hank_pacotes.png` + `fig4_sensibilidade_phi_lambda.png`. |

---

### Canal 3 — Simulador Web Interativo Aberto ("Teste Suas Próprias Premissas Econômicas")
A ferramenta de maior potencial viral e educativo do projeto: uma página web estática leve (hospedável gratuitamente em **GitHub Pages** ou **Streamlit/Gradio**) chamada **"Simulador Brasil 2026–2030: Qual Saída Funciona Sob Suas Premissas?"**.

- **Como funciona (sem exigir servidor caro de GPU):**
  - Pré-computamos na GPU L4/Colab uma grade mais fina (ex.: `5 × 5 × 4 = 100` combinações de $\phi_d$, $\lambda_{\text{infra}}$ e pacotes — que leva menos de **10 segundos** na L4!) e exportamos um JSON leve (~150 KB) diretamente para a página HTML/JS estática (ou rodamos um modelo reduzido em JavaScript/WebAssembly no navegador).
- **Os 2 controles deslizantes (*sliders*) de "Visão de Mundo" do leitor:**
  1. **Sensibilidade do Risco Fiscal ($\phi_d$):** de `0,02` (*"Acredito que dívida em moeda local pouco afeta o juro neutro"*) até `0,20` (*"Acredito que dívida alta dispara rapidamente o risco e os juros"*);
  2. **Qualidade das Obras Públicas ($\lambda_{\text{infra}}$):** de `0,04` (*"Acredito que o Estado brasileiro escolhe e executa mal projetos"*) até `0,18` (*"Acredito que obras bem feitas destravam forte produtividade privada"*).
- **Por que esse formato quebra a bolha política:** Em vez de o autor dizer "você está errado", o leitor move os controles para a sua própria convicção e vê ao vivo na tela:
  - *O leitor ortodoxo* percebe que, mesmo no seu cenário mais rigoroso, a **Austeridade Pura** derruba a renda dos 40% mais pobres e encolhe o PIB — e que o **Pacto Híbrido** reduz *mais* a dívida pública (`-18,8 p.p.`) do que a austeridade pura (`-8,4 p.p.`)!
  - *O leitor heterodoxo* percebe que, mesmo com risco fiscal baixo ($\phi_d=0{,}02$), expandir `GND 4` sem nenhuma fonte de financiamento ou reforma de produtividade eleva a dívida relativa (`+4,2` a `+5,5 p.p.`), e que combinar infraestrutura com queda de spread e produtividade entrega **mais renda para os 40% mais pobres** (`115,7` vs. `114,8`) com dívida em queda.

---

### Canal 4 — Derivados de Alto Alcance (Imprensa, Redes, Salas de Aula e Formuladores)
Para multiplicar o impacto sem perder o rigor:
1. **Notas Técnicas Executivas de 2 Páginas (PDF):** voltadas a assessores parlamentares, jornalistas econômicos e gestores públicos — uma para cada eixo da Matriz de Propostas (ex.: *Nota 1: Como proteger o `GND 4` sem perder a âncora fiscal*; *Nota 2: Spread bancário de 21 p.p. — o que os dados do BCB mostram*).
2. **Fios Visuais (*Threads* / Carrosséis) para LinkedIn, X/Bluesky e Instagram:** 6 a 8 cards objetivos por ensaio, sempre usando a estrutura **"1 Mito Comum → 1 Dado Oficial Verificado → 1 Nuance dos Dois Lados → Link para o Código Aberto"**.
3. **Kit Didático para Universidades e Escolas:** disponibilizar `colab_gpu_macro_brasil.ipynb` e os painéis CSV limpos (`dados/processed/`) como material de laboratório pronto para disciplinas de Economia Brasileira, Macroeconomia e Econometria Aplicada.

---

## 3. Manual Editorial Anti-Polarização (7 Regras de Ouro)

Para que o projeto mantenha credibilidade tanto junto a economistas liberais/ortodoxos quanto junto a desenvolvimentistas/heterodoxos — e junto ao público leigo cansado de brigas ideológicas —, toda peça publicada deve obedecer a estas 7 regras:

1. **Regra do "Onde o Outro Lado Tem Razão" (Abertura Simétrica):** Todo texto ou vídeo começa reconhecendo o melhor argumento da corrente oposta antes de apontar seus limites empíricos.
2. **Proibição de Rótulos Pejorativos e Personificação Partidária:** Nunca usar rótulos como "neoliberalismo selvagem", "gastança irresponsável", "terraplanismo econômico" ou reduzir problemas de 37 anos (`1989–2026`) a um único governo ou partido. Analisamos **regimes, incentivos e séries históricas**, não torcidas eleitorais.
3. **Selo de Três Cores para Certeza Científica:** Em artigos e gráficos, sinalizar visualmente:
   - **Fato Verificado** (série oficial IBGE/BCB/Tesouro/WDI/PWT);
   - **Indício de Modelo** (econometria/simulação condicional a premissas);
   - **Debate em Aberto** (onde escolas divergem por premissas não resolvidas).
4. **Transparência sobre Limitações no Mesmo Parágrafo do Achado:** Se citar que `GND 4` eleva a FBKF em `+1,36%` no BVAR, mencionar na mesma frase o risco de pró-ciclicidade e a exigência de governança de projetos. Se citar que o Pacote 3 reduz a DBGG em `-16,5 p.p.`, mencionar na mesma frase o tempo de maturação e custo político das reformas de produtividade.
5. **Escala Honesta nos Gráficos:** Nunca cortar eixos arbitrariamente para dramatizar variações pequenas; sempre indicar fonte, código da série, unidade, período exato e se `2026` é parcial.
6. **Direito de Resposta Incorporado (*Steelmanning* Vivo):** Convidar publicamente ao menos um economista de matriz ortodoxa e um de matriz heterodoxa para comentar criticamente o relatório-síntese, publicando suas réplicas na íntegra junto ao repositório.
7. **Foco em Soluções com Trade-offs Explícitos:** Toda proposta apresentada ao público precisa responder a quatro perguntas simples: *(1) O que melhora? (2) Quem paga ou perde no curto prazo? (3) O que pode dar errado? (4) Qual pré-condição evita o fracasso?*

---

## 4. Plano Prático de Lançamento (Primeiros 30 Dias)

| Semana | Marco de Entrega | Ação Concreta |
| :---: | :--- | :--- |
| **Semana 1** | **Publicação do Repositório Aberto** | Organizar `README.md` vitrine no GitHub com os links para `saidas/01_...`, `03_parecer_critico.md`, figuras PNG da GPU L4 e botão *"Open in Colab"*. |
| **Semana 2** | **Lançamento dos Ensaios 1 e 2 + Fios Visuais** | Publicar os textos sobre Produtividade/Comparação Internacional (`7º/7`) e o Colapso de `GND 4` vs. DBGG, acompanhados dos gráficos limpos e links diretos às tabelas oficiais. |
| **Semana 3** | **Lançamento dos Ensaios 3 e 4 + Simulador Interativo v1** | Publicar Spread/Câmbio (`EMBI+`) e Mercado de Trabalho (`CLT` vs. `Conta Própria/MEI`), e colocar no ar o Simulador Web estático com os controles de $\phi_d$ e $\lambda_{\text{infra}}$. |
| **Semana 4** | **Ensaio 5 (Os 4 Caminhos na GPU + 7 Propostas) + Rodada de Críticas Abertas** | Publicar o fechamento com os resultados das `200.000` famílias na GPU L4, enviar as Notas Executivas de 2 páginas para jornalistas/pesquisadores de ambas as escolas e abrir a Agenda Fase 3 (Proxy-SVAR + Pacote 5 Tributário Progressivo no ABM). |
