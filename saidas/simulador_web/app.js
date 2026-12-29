/* ==========================================================================
   Brasil Economia — Simulador Web Interativo Aberto (app.js v2)
   100% JavaScript puro (zero CDNs/bibliotecas externas).
   - Sidebar lateral fixa + menu gaveta responsivo
   - Gráficos SVG interativos (Linhas, Barras Agrupadas e Dispersão/Scatter)
   - Motor macroeconômico dual em tempo real (SFC vs. NK, 2027–2036)
   - Estudo 05 integrado (Superávit/Déficit vs. Juros — Brasil & 16 Países)
   - Glossário interativo com 32 termos, busca instantânea e links rápidos (?)
   ========================================================================== */

(function (root) {
  "use strict";

  const COLORS = {
    teal: "#0f5c6e",
    amber: "#c97a16",
    emerald: "#1a7f5a",
    coral: "#c83e3b",
    indigo: "#3d5a99",
    slate: "#616d78",
    purple: "#7c4d8f",
    ink: "#182026",
  };

  // ========================================================================
  // 1. PRESETS E MOTOR MACROECONÔMICO DUAL (2027–2036, SFC vs. NK)
  // ========================================================================
  const PRESETS = [
    {
      id: "inercia",
      nome: "1. Inércia (LC 200 sem ajuste)",
      desc: "Mantém as regras atuais sem entregar a EC 143; juros altos e obrigatórias empurram a dívida para cima.",
      corrente: "Sem Reforma / Inércia",
      correnteBadge: "badge-muted",
      naPratica: "Mantém o orçamento rodando no piloto automático sob o Arcabouço atual, sem cortar renúncias fiscais, sem ampliar obras públicas (0,55% PIB) e sem reformas de produtividade ou crédito.",
      aposta: "Evita o desgaste político imediato de aprovar cortes de privilégios ou reformas impopulares no Congresso.",
      risco: "Os juros reais altos e o avanço automático de benefícios obrigatórios fazem a dívida pública crescer todos os anos, travando investimento e renda.",
      inputs: { aperto: 0, gnd4: 0.55, ptf: 0.0, spread: 0.0, cambio: 0 },
    },
    {
      id: "ec143_plena",
      nome: "2. EC 143/2026 — Execução Plena",
      desc: "Entrega integral de corte de renúncias, CIDE, travas e Fundo de Obras (GND 4 sobe a 0,85% PIB).",
      corrente: "Linha Fiscalista / Ortodoxa",
      correnteBadge: "badge-amber",
      naPratica: "Cumpre 100% da EC 143/2026: corta -20% de renúncias fiscais e -10% de emendas, aplica travas de gastos e usa o Fundo Estruturante para elevar obras públicas para 0,85% do PIB.",
      aposta: "Sinaliza responsabilidade fiscal forte para derrubar o prêmio de risco, reduzir os juros reais e abrir espaço gradual para o setor privado investir.",
      risco: "Sem uma agenda mais ambiciosa de produtividade e queda do spread bancário, a economia cresce devagar e o gatilho pode levar anos para desligar.",
      inputs: { aperto: 100, gnd4: 0.85, ptf: 0.15, spread: -1.5, cambio: 0 },
    },
    {
      id: "ec143_asfixia",
      nome: "3. EC 143/2026 — Risco de Asfixia (40%)",
      desc: "Congresso barra corte de renúncias; sobra o corte linear de -30% no custeio administrativo e obras caem a 0,42%.",
      corrente: "Ajuste Incompleto / Alerta",
      correnteBadge: "badge-coral",
      naPratica: "Simula o risco político real: lobbies barram o corte de renúncias tributárias e só sobram cortes lineares no funcionamento da máquina pública e no dinheiro de obras (0,42% PIB).",
      aposta: "Nenhuma escola recomenda este caminho — ele serve como teste de estresse do que acontece quando o ajuste recai só sobre serviços e obras.",
      risco: "O custeio cai abaixo do piso histórico (0,51% PIB), sufocando universidades, fiscalização e manutenção, sem conseguir estabilizar a dívida pública.",
      inputs: { aperto: 40, gnd4: 0.42, ptf: 0.0, spread: 0.0, cambio: 0 },
    },
    {
      id: "suecia_canada",
      nome: "4. Austeridade Estilo Suécia/Canadá",
      desc: "Corte crível em gasto corrente preservando obras, com câmbio competitivo (+10%) e queda forte de juros e spread.",
      corrente: "Linha Fiscalista / Ortodoxa",
      correnteBadge: "badge-amber",
      naPratica: "Aplica ajuste crível focado em gastos correntes e renúncias (preservando obras em 0,65% PIB), combinado com câmbio mais competitivo (+10%) para exportações e redução de -5 p.p. no spread bancário.",
      aposta: "Reproduz o dividendo de credibilidade de Suécia (1993) e Canadá (1994): derruba juros reais rapidamente e faz exportações e investimento privado puxarem o PIB.",
      risco: "A depreciação cambial pressiona a inflação no curto prazo e exige forte coordenação monetária e apoio político contínuo para não repetir o erro de 2015–19.",
      inputs: { aperto: 95, gnd4: 0.65, ptf: 0.45, spread: -5.0, cambio: 10 },
    },
    {
      id: "desenvolvimentista",
      nome: "5. Impulso Desenvolvimentista",
      desc: "Forte salto em obras públicas (1,65% PIB), crédito barato e câmbio competitivo — grande divergência SFC vs. NK.",
      corrente: "Linha Desenvolvimentista / Heterodoxa",
      correnteBadge: "badge-teal",
      naPratica: "Triplica o investimento público físico para 1,65% do PIB, barateia o crédito produtivo (-4,5 p.p. no spread) e adota câmbio competitivo (+10%) para reindustrializar sem aperto fiscal rígido.",
      aposta: "Aposta que grandes obras e crédito barato puxam o investimento privado complementar (efeito multiplicador), geram empregos e fazem o PIB crescer mais rápido do que a dívida.",
      risco: "Na visão Novo-Keynesiana (NK), expandir gastos sem âncora fiscal eleva o risco-país, mantém os juros perto de 9%–10% e pode fazer a dívida disparar.",
      inputs: { aperto: 15, gnd4: 1.65, ptf: 0.25, spread: -4.5, cambio: 10 },
    },
    {
      id: "pacto_hibrido",
      nome: "6. Pacto Híbrido + Produtividade",
      desc: "Âncora fiscal plena + Fundo Estruturante (1,25% PIB) + reforma de produtividade e queda de spread. Saída estrutural.",
      corrente: "Estratégia Híbrida (Convergência)",
      correnteBadge: "badge-emerald",
      naPratica: "Combina os melhores instrumentos das duas escolas: corta privilégios/renúncias (100% EC 143), dobra obras para 1,25% PIB via Fundo Estruturante, acelera produtividade (+0,85 p.p./ano) e reduz o spread em -6 p.p.",
      aposta: "Entrega credibilidade fiscal (derrubando juros) ao mesmo tempo em que destrava infraestrutura, indústria e renda na base — funciona sob ambas as teorias.",
      risco: "É o plano mais exigente em governança política: precisa de aprovação no Congresso, boa gestão de obras públicas e persistência por 10 anos seguidos.",
      inputs: { aperto: 100, gnd4: 1.25, ptf: 0.85, spread: -6.0, cambio: 5 },
    },
    {
      id: "lula4_ortodoxa",
      grupo: "lula4",
      nome: "7. Agenda Liberal-Ortodoxa (Estilo Samuel Pessôa)",
      impactoChip: "Divisão forte · NK +10,3% | SFC +0,5%",
      impactoBadge: "badge-amber",
      desc: "Austeridade fiscal plena (além da EC 143: renúncias + obrigatórias) + PTF (+0,70) + Spread (-4,5) com obras em 0,60% — forte divergência NK vs. SFC.",
      corrente: "Lula IV · Liberal-Ortodoxa (SPE)",
      correnteBadge: "badge-amber",
      naPratica: "Entrega 100% do ajuste fiscal (corte de renúncias, revisão de vinculações obrigatórias e estado enxuto com GND 4 em 0,60% PIB via PPPs), somado a reformas de oferta/PTF (+0,70 p.p./ano) e queda de spread (-4,5 p.p.) com câmbio livre.",
      aposta: "Na visão Ortodoxa (NK), derruba a dívida (83,8%) e o juro real (2,3%) rapidamente, desligando o gatilho em 2031 para que produtividade e setor privado puxem PIB (+10,3%) e renda (+8,7%).",
      risco: "Na visão Heterodoxa (SFC — Kaldor-Verdoorn), austeridade severa sem obras públicas freia a demanda, reduz o retorno real das reformas de oferta (PIB +0,5%), mantém o custeio comprimido (0,35%) e reduz a renda dos 40% mais pobres (-3,1%).",
      inputs: { aperto: 100, gnd4: 0.60, ptf: 0.70, spread: -4.5, cambio: 0 },
    },
    {
      id: "lula4_travada",
      grupo: "lula4",
      nome: "8. Ortodoxa Travada no Congresso (Só Aperto)",
      impactoChip: "Alerta comum · PIB -3,6% a -1,5%",
      impactoBadge: "badge-coral",
      desc: "Teste de estresse: Congresso barra PTF e parte das renúncias; sobra aperto de 65%, obras em 0,48% e asfixia de serviços.",
      corrente: "Lula IV · Teste de Estresse",
      correnteBadge: "badge-coral",
      naPratica: "Simula o risco político da agenda ortodoxa: lobbies barram o corte pleno de renúncias e travam reformas microeconômicas (PTF = +0,10 p.p.; spread = -1,0 p.p.), deixando aperto fiscal parcial (65%) e obras comprimidas em 0,48% PIB.",
      aposta: "Nenhuma escola defende este cenário — serve como alerta quantitativo do que ocorre quando só a tesoura fiscal passa, sem produtividade nem barateamento do crédito.",
      risco: "Em 100% dos 1.000 sorteios Monte Carlo, o país perde PIB (-1,5% a -3,6%) e renda dos 40% (-5,3% a -7,2%), asfixia o custeio em 0,33% PIB e não consegue estabilizar a dívida (132,5% a 159,1%).",
      inputs: { aperto: 65, gnd4: 0.48, ptf: 0.10, spread: -1.0, cambio: 0 },
    },
    {
      id: "lula4_plural",
      grupo: "lula4",
      nome: "9. Equipe Plural Lula IV (Convergência)",
      impactoChip: "Ambas positivas · PIB +6,3% a +10,9%",
      impactoBadge: "badge-emerald",
      desc: "Trabuco + Salto + Santoro + Pessôa + Laura Carvalho: fiscal (95%) + PTF (+0,65) + Obras/Verde (1,05%) + Spread (-5,5 p.p.).",
      corrente: "Lula IV · Equipe Plural (23/12/2026)",
      correnteBadge: "badge-indigo",
      naPratica: "Representa a síntese da equipe confirmada em 23/12/2026: disciplina fiscal (95%) e reforma tributária/PTF (+0,65 p.p.) somadas à agenda de obras estruturantes/transição verde (GND 4 = 1,05% PIB), queda forte de spread (-5,5 p.p.) e leve competitividade cambial (+2%).",
      aposta: "Tira as duas escolas do choque frontal: cresce já em 2027 e entrega ganho robusto de PIB (+6,3% SFC a +10,9% NK) e renda dos 40% mais pobres (+4,9% a +10,0%), vencendo a inércia em 100% dos sorteios Monte Carlo.",
      risco: "Trade-off transparente: na lente NK, as obras extras elevam a DBGG em +10,8 p.p. frente a L1 (94,5% vs. 83,8%), e na lente SFC (100,9%) o gatilho da EC 143 segue ligado — exigindo financiar obras com 100% de corte de renúncias e PPPs.",
      inputs: { aperto: 95, gnd4: 1.05, ptf: 0.65, spread: -5.5, cambio: 2 },
    },
  ];

  const SCHOOL_DEFAULTS = {
    SFC: {
      phi_d: 0.03, lambda_infra: 0.14, k_mult: 1.45, phi_prim: 0.05, phi_pi: 0.45,
      kappa_pi: 0.13, eta_y_r: 0.16, eta_r_fbkf: 0.18, crowding_in: 0.45, histerese: 0.16,
      el_fx_ind: 0.13, el_fx_y: 0.07, el_fx_pi: 0.05, r_star_base: 5.4, cred_max: 0.45,
    },
    NK: {
      phi_d: 0.16, lambda_infra: 0.08, k_mult: 0.80, phi_prim: 0.38, phi_pi: 1.65,
      kappa_pi: 0.25, eta_y_r: 0.30, eta_r_fbkf: 0.32, crowding_in: 0.16, histerese: 0.04,
      el_fx_ind: 0.07, el_fx_y: 0.03, el_fx_pi: 0.11, r_star_base: 5.6, cred_max: 1.55,
    },
  };

  // ========================================================================
  // 2. GLOSSÁRIO ECONÔMICO — 32 TERMOS ESSENCIAIS DO PROJETO
  // ========================================================================
  const GLOSSARY = [
    {
      termo: "PIB (Produto Interno Bruto)",
      cat: "Crescimento & Indústria",
      oquee: "Soma de todos os bens e serviços finais produzidos dentro do país em um ano ou trimestre.",
      exemplo: "O PIB nominal brasileiro atingiu ~R$ 12,8 trilhões em 2025 (IBGE), crescendo +2,29% em termos reais no ano.",
      debate: "Mede produção agregada, mas não mostra sozinho como a renda é distribuída nem se o crescimento veio de produtividade ou dívida.",
    },
    {
      termo: "PIB per capita PPC",
      cat: "Crescimento & Indústria",
      oquee: "PIB dividido pela população e ajustado pela Paridade de Poder de Compra (PPC), que corrige diferenças de custo de vida entre países.",
      exemplo: "De 1990 a 2024, o Brasil cresceu +1,31% a.a. e caiu de 28,5% para 26,0% da renda dos EUA, enquanto a Coreia saltou de 32,4% para 72,8%.",
      debate: "É o melhor termômetro de convergência de padrão de vida, mas exige cruzar com desigualdade (Gini) e produtividade.",
    },
    {
      termo: "PTF (Produtividade Total dos Fatores)",
      cat: "Crescimento & Indústria",
      oquee: "Eficiência com que a economia transforma trabalho e capital em produção — reflete tecnologia, gestão, educação, logística e instituições.",
      exemplo: "Na Penn World Table 11.0, a PTF brasileira caiu para 76,0 em 2023 (base 1990=100; -0,83% a.a.), 7º lugar entre 7 países comparados.",
      debate: "Ambas as escolas reconhecem que sem PTF não há riqueza duradoura; divergem se ela vem mais de reformas de mercado ou de indústria/infraestrutura.",
    },
    {
      termo: "FBKF / Taxa de Investimento",
      cat: "Crescimento & Indústria",
      oquee: "Formação Bruta de Capital Fixo: parcela do PIB gasta em máquinas, fábricas, construção, infraestrutura e software que ampliam a capacidade produtiva.",
      exemplo: "Ficou em 16,68% do PIB no Brasil em 2025 (16,22% até 2026Q3), contra média de 31,9% na Coreia e 37,8% na China.",
      debate: "Ortodoxos destacam que poupança baixa e juros altos reprimem a FBKF; heterodoxos destacam que obras públicas (GND 4) puxam o investimento privado.",
    },
    {
      termo: "Indústria de Transformação / Valor Adicionado",
      cat: "Crescimento & Indústria",
      oquee: "Fatia da economia composta por fábricas que transformam matérias-primas em produtos manufaturados (medida sobre o Valor Adicionado total).",
      exemplo: "Caiu de 17,8% do VA em 2004 para 13,81% em 2025 (13,58% em 2026Q3), enquanto manufaturados caíram nas exportações.",
      debate: "Desenvolvimentistas veem a indústria como motor insubstituível de PTF e bons empregos; liberais destacam que serviços modernos e agro também geram valor.",
    },
    {
      termo: "DBGG (Dívida Bruta do Governo Geral)",
      cat: "Fiscal & Dívida",
      oquee: "Total das dívidas do governo federal, estados e municípios junto ao setor privado, exterior e bancos (sem descontar ativos como reservas internacionais).",
      exemplo: "No critério BCB 13762, era 51,3% em dez/2011, chegou a 78,64% em dez/2025 e subiu a 83,70% do PIB em out/2026.",
      debate: "É o indicador olhado por investidores e pelo gatilho da EC 143/2026; críticos lembram que o critério FMI (~14 p.p. maior) inclui títulos na carteira do BCB.",
    },
    {
      termo: "DLSP (Dívida Líquida do Setor Público)",
      cat: "Fiscal & Dívida",
      oquee: "Dívida total do setor público menos os seus ativos financeiros — principalmente reservas internacionais em dólar e créditos do Tesouro.",
      exemplo: "Fica tipicamente 15 a 20 p.p. abaixo da DBGG porque o Brasil possui mais de US$ 350 bi em reservas internacionais.",
      debate: "Heterodoxos preferem olhar também a DLSP (pois reservas protegem o país); ortodoxos priorizam a DBGG porque o Tesouro paga Selic cheia sobre a dívida bruta.",
    },
    {
      termo: "Resultado Primário",
      cat: "Fiscal & Dívida",
      oquee: "Diferença entre receitas (impostos) e despesas do governo ANTES de pagar os juros da dívida pública. Positivo = superávit; negativo = déficit.",
      exemplo: "O Brasil teve 15 anos seguidos de superávit (1999–2013, média +2,91% PIB no BCB 5793) e 13 anos de déficit predominante (2014–2026*, -1,53%; -0,27% no RTN 2026*).",
      debate: "Ortodoxos o veem como âncora essencial de confiança; o Estudo 05 mostra que o fluxo primário sozinho não derrubou o juro real brasileiro de forma mecânica.",
    },
    {
      termo: "Resultado Nominal",
      cat: "Fiscal & Dívida",
      oquee: "Saldo total das contas públicas DEPOIS de incluir toda a conta de juros da dívida (Resultado Primário menos Despesa de Juros).",
      exemplo: "Em 2026*, mesmo com déficit primário de apenas -0,52% (BCB) / -0,27% (RTN), juros de 8,99% PIB geraram déficit nominal de ~9,5% do PIB.",
      debate: "Mostra o impacto real no crescimento da dívida: quando a Selic é muito alta, o déficit nominal dispara mesmo com primário equilibrado.",
    },
    {
      termo: "Conta de Juros",
      cat: "Fiscal & Dívida",
      oquee: "Quanto o setor público gasta por ano apenas para remunerar os títulos da dívida pública (série BCB 5760 — juros nominais consolidados).",
      exemplo: "Saltou de 4,97% do PIB (2020–22) para 8,99% do PIB em 2026* — mais de 16 vezes o valor gasto em obras federais (GND 4 = 0,55%).",
      debate: "O Estudo 05 prova que +1 p.p. no juro real ex-ante eleva a conta de juros em +0,48 a +0,60 p.p. PIB em 4–7 trimestres (efeito bumerangue das LFTs).",
    },
    {
      termo: "Selic (Taxa Básica de Juros)",
      cat: "Juros & Moeda",
      oquee: "Taxa de juros de curtíssimo prazo definida pelo Banco Central a cada 45 dias; serve de piso para títulos públicos e referência para o crédito.",
      exemplo: "Caiu a 2% na pandemia (2020), subiu a 15% em 2025 e estava em 13,75% a.a. no fim de 2026.",
      debate: "Mainstream vê a Selic como ferramenta indispensável para ancorar a inflação; heterodoxos criticam a dosagem excessiva e o alto custo fiscal.",
    },
    {
      termo: "Juro Real Ex-Post vs. Ex-Ante",
      cat: "Juros & Moeda",
      oquee: "Juro nominal descontada a inflação. Ex-post desconta a inflação PASSADA (já ocorrida); Ex-ante desconta a inflação ESPERADA nos próximos 12 meses (Focus).",
      exemplo: "Em 2025–26, o juro real ex-ante (Swap 360d / Focus) superou 9,4%, enquanto a média 2002–24 foi +6,72% (vs. +5,66% ex-post BIS).",
      debate: "Decisões de investimento e dívida olham para o juro ex-ante; usar apenas ex-post em anos de choque de inflação (como 2021) distorce a leitura.",
    },
    {
      termo: "Juro Neutro (r*)",
      cat: "Juros & Moeda",
      oquee: "Taxa de juros real teórica que não acelera nem desacelera a economia nem a inflação. Acima dela a política monetária é contracionista.",
      exemplo: "Não é observável diretamente; estimativas para o Brasil costumam variar entre 4,5% e 5,5% reais — muito acima de 0,5%–1,5% em países ricos.",
      debate: "Ortodoxos acreditam que r* é alto por risco fiscal e baixa poupança; heterodoxos questionam se r* não é um conceito circular moldado pela própria política monetária.",
    },
    {
      termo: "Spread Bancário",
      cat: "Juros & Moeda",
      oquee: "Diferença entre os juros que o banco paga para captar dinheiro e os juros que cobra de famílias e empresas nos empréstimos.",
      exemplo: "No Brasil, o spread médio do BCB gira em torno de 21 pontos percentuais — um dos maiores do mundo.",
      debate: "O Estudo 02 mostrou que +1 p.p. de spread contrai o investimento (FBKF) em mais de 5%. Causas disputadas: inadimplência/insegurança jurídica vs. concentração bancária.",
    },
    {
      termo: "IPCA (Inflação Oficial)",
      cat: "Juros & Moeda",
      oquee: "Índice Nacional de Preços ao Consumidor Amplo (IBGE), que mede a variação do custo de vida das famílias com renda de 1 a 40 salários mínimos.",
      exemplo: "Ficou em 4,26% em 2025 e 4,63% nos 12 meses até out/2026 (acima do centro da meta de 3,0%).",
      debate: "A meta brasileira de 3,0% é considerada por críticos heterodoxos apertada demais para um país emergente com choques de alimentos e energia.",
    },
    {
      termo: "Câmbio Efetivo Real (REER)",
      cat: "Juros & Moeda",
      oquee: "Valor da moeda brasileira frente a uma cesta de parceiros comerciais, já descontando a inflação interna e externa. Mede competitividade real.",
      exemplo: "No índice BCB 11752 (maior = real mais depreciado/competitivo), passou de ~75 em 2011 (real muito valorizado) para ~120–132 em 2020–26.",
      debate: "O Estudo 02 mostrou que, controlando pelo risco-país (EMBI+), um câmbio competitivo estimula a indústria (+2,8% a +3,5%), mas encarece importados e pressiona IPCA.",
    },
    {
      termo: "Doença Holandesa",
      cat: "Crescimento & Indústria",
      oquee: "Fenômeno em que booms de exportação de commodities (petróleo, minério, soja) valorizam muito a moeda local e tornam a indústria doméstica menos competitiva.",
      exemplo: "Entre 2005 e 2011, o superciclo de commodities valorizou fortemente o real e acelerou a perda de espaço da indústria de transformação.",
      debate: "Estruturalistas defendem mecanismos para neutralizar a sobrevalorização cambial; ortodoxos dizem que o problema maior é o Custo Brasil e baixa produtividade.",
    },
    {
      termo: "Desindustrialização Precoce",
      cat: "Crescimento & Indústria",
      oquee: "Quando um país perde participação industrial no PIB antes de atingir nível de renda per capita de país rico (ao contrário de EUA, Alemanha ou Coreia).",
      exemplo: "A indústria caiu de >22% nos anos 1980–90 para 13,8% do VA com PIB per capita ainda em ~US$ 19,6 mil PPC.",
      debate: "Debate central: é possível recuperar complexidade produtiva (transição verde/reindustrialização) ou o Brasil deve focar em agro/serviços de alta produtividade?",
    },
    {
      termo: "GND 4 vs. GND 5 (Investimento Público)",
      cat: "Fiscal & Dívida",
      oquee: "GND 4 é obra física real (rodovias, escolas, hospitais, equipamentos). GND 5 são 'inversões financeiras' (capitalização de estatais/fundos, sem obra física).",
      exemplo: "Em 2020, o total RTN saltou a 1,38% PIB por injeções financeiras (GND 5), mas obras reais (GND 4) ficaram em apenas 0,55% PIB (e caíram a 0,40% em 2021–22).",
      debate: "Usar o total sem separar GND 4 engana qualquer análise: o Brasil praticamente parou de expandir infraestrutura pública federal na última década.",
    },
    {
      termo: "Despesas Obrigatórias vs. Discricionárias",
      cat: "Fiscal & Dívida",
      oquee: "Obrigatórias são gastos exigidos por lei/Constituição (INSS, BPC, servidores, Bolsa Família). Discricionárias são a sobra gerenciável (obras, custeio, universidades).",
      exemplo: "Em 2026*, as obrigatórias consomem 91,0% do orçamento federal; sobram apenas 8,97% (1,72% do PIB) para todas as discricionárias.",
      debate: "Como obrigatórias crescem por demografia e vinculações, qualquer teto de gastos rígido comprime rapidamente as discricionárias — origem da crise dos tetos.",
    },
    {
      termo: "Shutdown Orçamentário",
      cat: "Fiscal & Dívida",
      oquee: "Paralisia operacional da máquina pública quando as despesas obrigatórias consomem 100% do teto fiscal e a verba discricionária cai a zero ou negativa.",
      exemplo: "O Estudo 04 provou que, mantida a EC 95 rígida sem mudar obrigatórias, as discricionárias ficariam negativas em 2023 (-R$ 67,7 bi) — e em 2025 mesmo sem o Bolsa Família ampliado.",
      debate: "Ortodoxos dizem que o risco de shutdown deveria forçar reformas nas obrigatórias; heterodoxos dizem que prova a inviabilidade social do teto de 0% real.",
    },
    {
      termo: "Gastos Tributários / Renúncias Fiscais",
      cat: "Fiscal & Dívida",
      oquee: "Isenções, reduções de impostos e regimes especiais concedidos pelo governo a setores ou grupos — equivalem a 'gastos escondidos' na receita.",
      exemplo: "Somam ~4% a 5% do PIB no Brasil; a EC 143/2026 prevê corte de -20% em renúncias alcançáveis, peça central para evitar asfixia administrativa.",
      debate: "Há raro consenso técnico contra renúncias ineficientes, mas enorme resistência política no Congresso e proteção constitucional (Simples, Zona Franca, cesta básica).",
    },
    {
      termo: "Gatilho Fiscal (EC 143/2026)",
      cat: "Fiscal & Dívida",
      oquee: "Mecanismo constitucional recém-aprovado que endurece o limite de gastos (para 1,8% real) e impõe travas/cortes (incluindo -30% no custeio adm.) sempre que a DBGG/PIB subir.",
      exemplo: "Como a DBGG saltou de 78,64% (dez/25) para 83,70% (out/26), o gatilho já dispara automaticamente em 2027.",
      debate: "Críticos apontam o risco de círculo vicioso (Selic alta sobe DBGG → dispara gatilho → corta custeio abaixo do piso de 0,51% PIB); defensores veem freio necessário.",
    },
    {
      termo: "EMBI+ / Risco-País",
      cat: "Juros & Moeda",
      oquee: "Prêmio em pontos-base (100 bps = 1 p.p.) que o Brasil paga acima dos títulos do Tesouro dos EUA para captar em dólar no exterior.",
      exemplo: "Despencou de 827 bps (média 1999–2005) para 226 bps (2006–2013) e ficou perto de 270–290 bps na década recente.",
      debate: "Reflete tanto percepção fiscal doméstica quanto aversão global ao risco. Controlar por EMBI+ no Estudo 02 mudou o sinal do efeito do câmbio sobre a indústria.",
    },
    {
      termo: "Multiplicador Fiscal",
      cat: "Modelos & Estatística",
      oquee: "Quantos reais o PIB cresce (ou encolhe) para cada R$ 1,00 que o governo aumenta (ou corta) em gastos públicos.",
      exemplo: "No simulador, obras públicas (GND 4) têm multiplicador maior que custeio; a escola SFC assume k ≈ 1,45 e a escola NK assume k ≈ 0,80.",
      debate: "É um dos parâmetros mais disputados da macroeconomia: em recessões tende a ser >1; perto do pleno emprego tende a ser menor e mais inflacionário.",
    },
    {
      termo: "Crowding-in vs. Crowding-out",
      cat: "Modelos & Estatística",
      oquee: "Crowding-in: gasto/obra pública estimula empresas privadas a investir mais. Crowding-out: déficit público eleva juros e expulsa o investimento privado.",
      exemplo: "No simulador, obras de infraestrutura (GND 4) geram crowding-in, enquanto aumento da DBGG gera crowding-out via alta do juro real no modelo NK.",
      debate: "Ambos existem na realidade; o que define qual prevalece é a qualidade da obra pública, o espaço ocioso e o nível de risco fiscal.",
    },
    {
      termo: "Histerese",
      cat: "Modelos & Estatística",
      oquee: "Efeito 'cicatriz permanente': quando uma recessão prolongada destrói habilidades de trabalhadores e fecha fábricas, reduzindo o PIB potencial mesmo anos depois.",
      exemplo: "No Estudo 03, 6 de 13 episódios internacionais de austeridade (incluindo Brasil 2015, Grécia e Itália) ainda tinham PTF abaixo do pré-crise após 8–10 anos.",
      debate: "Base da crítica pós-keynesiana (Fatás & Summers) contra cortes fiscais durante recessões: o corte pode aumentar a relação dívida/PIB ao encolher o denominador.",
    },
    {
      termo: "Regra de Taylor",
      cat: "Modelos & Estatística",
      oquee: "Fórmula usada por bancos centrais modernos para ajustar a taxa de juros básica conforme a distância da inflação em relação à meta e o aquecimento do PIB.",
      exemplo: "No Modelo NK do simulador, cada +1 p.p. de inflação acima da meta de 3% eleva o juro real alvo em +1,65 p.p. (princípio de Taylor).",
      debate: "Ajuda a ancorar expectativas de inflação, mas gera atrito fiscal quando choques de oferta elevam a inflação e o BC responde subindo fortemente a Selic.",
    },
    {
      termo: "Índice de Gini",
      cat: "Trabalho & Social",
      oquee: "Medida de desigualdade de renda que vai de 0 (igualdade perfeita) a 1 (uma pessoa concentra tudo). Quanto menor, mais igualitário o país.",
      exemplo: "O Brasil gira em torno de 0,51–0,52 (uma das maiores desigualdades entre grandes economias), contra ~0,26 na Suécia e ~0,34 na Itália.",
      debate: "Crescimento do PIB nem sempre reduz o Gini automaticamente; políticas de transferência, educação e tributação progressiva definem quem captura os ganhos.",
    },
    {
      termo: "Informalidade IBGE vs. Conta Própria / MEI",
      cat: "Trabalho & Social",
      oquee: "A informalidade oficial do IBGE (tabela 8529) soma sem carteira + conta própria SEM CNPJ. Quem trabalha por conta própria COM CNPJ (como MEI) entra como 'formal'.",
      exemplo: "Após 2017, assalariados com carteira caíram (-3,19 p.p.) e conta própria subiu (+2,03 p.p.), mas a informalidade oficial recuou graças à explosão de MEIs.",
      debate: "Explica o aparente paradoxo do trabalho recente: menos desemprego e menos informalidade estatística convivendo com maior precarização/uberização fora da CLT.",
    },
    {
      termo: "Modelo SFC (Pós-Keynesiano)",
      cat: "Modelos & Estatística",
      oquee: "Stock-Flow Consistent: família de modelos onde o crescimento é puxado pela demanda agregada, com multiplicadores fiscais altos, histerese e menor prêmio fiscal de juros.",
      exemplo: "Neste simulador é o Modelo A (linha azul-petróleo), refletindo argumentos de autores como Carvalho, Bresser-Pereira, Barbosa e Fatás/Summers.",
      debate: "Captura bem crises de demanda e custos distributivos, mas tende a subestimar o risco de desancoragem inflacionária e juros altos sob déficits contínuos.",
    },
    {
      termo: "Modelo NK (Novo-Keynesiano / Estilo BCB)",
      cat: "Modelos & Estatística",
      oquee: "Família de modelos mainstream com Curva IS, Curva de Phillips, Regra de Taylor e prêmio de risco fiscal endógeno que eleva o juro neutro r* quando a DBGG sobe.",
      exemplo: "Neste simulador é o Modelo B (linha âmbar), refletindo argumentos de autores como Alesina, Blanchard, Bacha, Goldfajn, Pessôa e Mendes.",
      debate: "Captura bem a dinâmica de expectativas, inflação e juros, mas tende a ser otimista quanto à velocidade de queda dos juros após ajustes fiscais.",
    },
    {
      termo: "Growth Accounting (Contabilidade do Crescimento)",
      cat: "Crescimento & Indústria",
      oquee: "Método matemático que separa quanto do crescimento do PIB veio de mais gente trabalhando, mais anos de estudo (capital humano), mais máquinas (capital físico) e mais eficiência (PTF).",
      exemplo: "De 1991 a 2023, o Brasil ficou em 1º de 11 países em capital humano (+1,11 p.p./ano), mas em último em PTF (-0,87 p.p./ano) — desperdiçando o esforço educacional.",
      debate: "Mostra os ingredientes que puxaram ou frearam o crescimento, mas a PTF é calculada como resíduo e exige modelos adicionais para explicar suas causas.",
    },
    {
      termo: "Shift-Share (Efeito Within vs. Between)",
      cat: "Crescimento & Indústria",
      oquee: "Decomposição (McMillan & Rodrik) que separa ganhos de produtividade DENTRO de cada setor (Within) de ganhos pela migração de trabalhadores para setores mais produtivos (Between).",
      exemplo: "Na China (1991–2024), o efeito Between gerou +3,03 p.p./ano. No Brasil, foi nulo em 33 anos (-0,01 p.p.) e negativo em 2015–24 (-0,05 p.p.) com perda de emprego industrial.",
      debate: "Ortodoxos (Veloso/Bonelli) enfatizam que o grosso do atraso brasileiro é Within (indústria e serviços ineficientes); estruturalistas (Gala/Rodrik) apontam a mudança estrutural regressiva.",
    },
    {
      termo: "Índice de Kaitz (SM / Salário Médio)",
      cat: "Trabalho & Social",
      oquee: "Razão entre o Salário Mínimo e o salário médio (ou mediano) da economia. Quanto maior, mais o piso legal 'morde' a estrutura salarial das empresas.",
      exemplo: "No Brasil, oscilou entre 42,1% e 45,5% desde 2012 (43,5% em 2026); com reajuste de +4% real/ano por 10 anos, saltaria para 53%–55%.",
      debate: "Até certo patamar reduz desigualdade com pouco impacto no emprego (Engbom & Moser 2022); se subir muito acima da produtividade, pressiona custos de microempresas e informalidade.",
    },
    {
      termo: "Paradoxo da Parcimônia",
      cat: "Modelos & Estatística",
      oquee: "Conceito de Keynes: se todas as famílias tentam poupar mais ao mesmo tempo cortando consumo durante uma economia fraca, a renda e os lucros caem tanto que a poupança total pode NÃO subir (ou até cair).",
      exemplo: "Na simulação P1 do Estudo 06, arrochar o consumo popular em -2% do PIB derruba o PIB (-1,4% a -4,2%) e a renda dos 40% (-11% a -13%) sem elevar a poupança agregada em 2036.",
      debate: "Mostra que poupança saudável não nasce de arrocho recessivo do consumo popular, mas de zerar a despoupança pública (baixando juros) e estimular o reinvestimento produtivo.",
    },
    {
      termo: "Poupança Pública vs. Poupança Privada",
      cat: "Fiscal & Dívida",
      oquee: "A Poupança Nacional soma o que sobra ao setor privado (famílias + empresas) com o que sobra ao governo após pagar despesas correntes e juros (Resultado Nominal + Investimento Público).",
      exemplo: "Em 2026*, a poupança privada implícita brasileira chegou a 23,6% PIB, mas a poupança pública caiu a -8,96% PIB (espelho da conta de juros de 8,99%), derrubando a poupança total a 14,65%.",
      debate: "Na visão de fundos emprestáveis/NK, a despoupança pública pressiona juros e recursos reais em pleno emprego. Na visão de Balanços Setoriais (Godley/MMT/BoE), déficits públicos não destroem fundos privados — criam ativos financeiros privados; o travamento da FBKF vem dos juros altos, do custo do crédito e da restrição externa.",
    },
    {
      termo: "Vinculação Previdenciária do Salário Mínimo",
      cat: "Fiscal & Dívida",
      oquee: "Regra constitucional brasileira que impede qualquer aposentadoria do INSS (RGPS) ou benefício assistencial (BPC/LOAS) de ficar abaixo do Salário Mínimo vigente.",
      exemplo: "Em 2026*, RGPS (8,15%) + BPC (1,02%) + Abono/Seguro (0,70%) somam 9,87% do PIB; cada +1% real no SM eleva o gasto obrigatório permanente em ~+0,070% do PIB (~R$ 9,5 bi/ano).",
      debate: "É o núcleo do dilema entre as Regras 4A e 4B: manter vinculação plena protege idosos/vulneráveis, mas consome espaço orçamentário que poderia financiar obras (GND 4) e creches.",
    },
    {
      termo: "Copom (Comitê de Política Monetária)",
      cat: "Juros & Moeda",
      oquee: "Colegiado formado pelo presidente e diretores do Banco Central que se reúne a cada 45 dias para definir a meta da taxa Selic com base nas projeções de inflação.",
      exemplo: "Criado em 1996, conduz o regime de metas desde 1999. Entre 2021 e 2026, elevou a Selic de 2,0% até 15,0% (2025) e iniciou recuo gradual a 13,75% (dez/2026).",
      debate: "Críticos questionam o peso quase exclusivo dado às expectativas Focus pós-2016; defensores destacam que a colegialidade técnica blindou o Brasil contra volta da hiperinflação.",
    },
    {
      termo: "Autonomia do Banco Central (LC 179/2021)",
      cat: "Juros & Moeda",
      oquee: "Lei Complementar que fixou mandatos de 4 anos não coincidentes com o Presidente da República para os dirigentes do BCB, visando blindar a política monetária do ciclo eleitoral.",
      exemplo: "Na primeira transição sob a nova lei (Campos Neto → Galípolo em 2025), a Selic subiu para 15,0% e permaneceu +1,19 p.p. acima da Regra de Taylor histórica em 2025–26.",
      debate: "Defensores veem ganho de credibilidade e blindagem institucional; críticos argumentam que a autonomia operacional sem coordenação fiscal pode prolongar conflitos de juros altos.",
    },
    {
      termo: "Meta Contínua de Inflação (Decreto 12.079/2024)",
      cat: "Juros & Moeda",
      oquee: "Novo formato vigente desde 2025 em que a meta (3,0%, banda 1,5%–4,5%) é verificada mês a mês no IPCA em 12 meses; o descumprimento ocorre após 6 meses seguidos fora da banda.",
      exemplo: "O BCB descumpriu a Meta Contínua em jun/2025 (6º mês seguido acima de 4,5%, 5,35% → Carta Aberta em jul/2025), retornou à banda em nov–dez/2025 e somou 3 meses fora em set–nov/2026.",
      debate: "Elimina a distorção artificial de perseguir o IPCA apenas em 31 de dezembro, mas pode tornar a comunicação mais rígida quando choques de oferta duram mais de dois trimestres.",
    },
    {
      termo: "Princípio de Taylor",
      cat: "Modelos & Estatística",
      oquee: "Regra de estabilidade monetária segundo a qual o Banco Central deve elevar a taxa nominal de juros MAIS do que 1 para 1 quando as expectativas de inflação sobem (φ_π > 1), elevando o juro real.",
      exemplo: "No Estudo 07 (2002–2026), o BCB satisfez com folga o Princípio de Taylor (φ_π ≈ 5,53*** frente ao Focus); na simulação BC-3 (φ_π = 0,85 < 1), o modelo NK dispara espiral inflacionária.",
      debate: "É um pilar da macroeconomia Novo-Keynesiana para ancorar expectativas; pós-keynesianos argumentam que inflação de custos nem sempre cede apenas subindo juros acima da inflação.",
    },
    {
      termo: "Reservas Internacionais",
      cat: "Juros & Moeda",
      oquee: "Colchão de dólares, títulos soberanos estrangeiros e ouro mantido pelo Banco Central como seguro contra crises cambiais, fugas de capital e ataques especulativos.",
      exemplo: "Saltaram de US$ 38,8 bi (2003) para US$ 288,6 bi (2010) e hoje somam US$ 359,8 bi (nov/2026), eliminando o risco clássico de calote externo dos anos 1980–90.",
      debate: "São consenso como seguro macroeconômico, mas carregam custo fiscal de carregamento (diferença entre o juro pago em reais no Brasil e o rendimento dos títulos em dólar).",
    },
    {
      termo: "Política Macroprudencial",
      cat: "Juros & Moeda",
      oquee: "Conjunto de regras preventivas sobre bancos (exigência de capital, compulsórios, limites de crédito/garantias) para conter bolhas e inadimplência sem depender só da taxa Selic.",
      exemplo: "No Estudo 07 (BC-4), combinar política macroprudencial ativa com redução de spread bancário derruba a inadimplência de 4,26%–5,10% para ~2,1%–2,2% sem desancorar a inflação.",
      debate: "Amplamente apoiada pelo BIS e pela literatura pós-2008 (Regra de Tinbergen: usar instrumentos próprios para estabilidade financeira em vez de sobrecarregar a Selic).",
    },
    {
      termo: "Dominância Fiscal",
      cat: "Fiscal & Dívida",
      oquee: "Situação extrema em que a dívida pública cresce tanto que subir a Selic piora ainda mais o risco de calote, deprecia o câmbio e passa a AUMENTAR (em vez de reduzir) a inflação.",
      exemplo: "No Estudo 07, a partir de 2021–2026 (Era LC 179), o coeficiente da variação da DBGG na Regra de Taylor do BCB virou positivo (φ_d = +0,40*), sinalizando atenção crescente ao risco fiscal.",
      debate: "Economistas debatem se o Brasil já beira dominância fiscal parcial (conta de juros em 8,99% PIB puxando a DBGG a 83,7%) ou se a política monetária ainda preserva tração plena.",
    },
    {
      termo: "Infraestrutura Pública Digital (Pix, Open Finance & Drex)",
      cat: "Juros & Moeda",
      oquee: "Plataformas digitais abertas operadas pelo Banco Central para baratear pagamentos instantâneos (Pix), compartilhar histórico de crédito (Open Finance) e tokenizar ativos/garantias (Drex).",
      exemplo: "O Pix consolidou o BCB como referência mundial em inovação financeira; no modelo BC-4, a agenda de Open Finance + garantias digitais ajuda a cortar o spread bancário em -6 p.p.",
      debate: "É um dos raros consensos entre todas as escolas econômicas sobre o BCB — o desafio atual é converter a inclusão digital em redução efetiva dos spreads de crédito (ainda em 20,9 p.p.).",
    },
    {
      termo: "MMT (Teoria Monetária Moderna)",
      cat: "Modelos & Estatística",
      oquee: "Corrente macroeconômica (Lerner, Wray, Kelton, Dalto/Deccache) segundo a qual um Estado emissor de moeda fiduciária soberana não enfrenta risco técnico de insolvência na própria moeda; impostos e títulos regulam a demanda e os juros, não 'financiam' o gasto prévio.",
      exemplo: "No Brasil, o Tesouro gasta em reais via Conta Única e o BCB administra reservas para sustentar a Selic — logo, o limite real do gasto público não é 'falta de reais', mas capacidade produtiva, inflação e divisas estrangeiras.",
      debate: "Ortodoxos (Blanchard/Rogoff/Mankiw) alertam para inflação em pleno emprego, expectativas e prêmio de risco; críticos intra-heterodoxos (Vernengo/Fritz) destacam que na periferia a restrição externa (dólares) bate antes do pleno emprego.",
    },
    {
      termo: "Balanços Setoriais (Wynne Godley)",
      cat: "Fiscal & Dívida",
      oquee: "Identidade contábil exata da macroeconomia SFC: a soma dos saldos financeiros líquidos do Setor Público, do Setor Privado e do Resto do Mundo é sempre zero (SF_pub + SF_priv + SF_ext ≡ 0).",
      exemplo: "No Brasil em 2026*, o déficit público (-9,51% PIB) menos o déficit externo (-2,36% PIB) gerou superávit financeiro privado de +7,15% PIB. Já no auge da FBKF (2010–2013, >20,5% PIB), o setor privado operou em déficit financeiro (-0,6% a -1,5% PIB).",
      debate: "Refuta o mito de que déficit público 'destrói' riqueza financeira privada, mas por ser uma identidade contábil ex-post não define sozinha a causalidade nem elimina riscos inflacionários ou de balanço de pagamentos.",
    },
    {
      termo: "Moeda Endógena (Empréstimos Criam Depósitos)",
      cat: "Juros & Moeda",
      oquee: "Princípio operacional confirmado pelo Bank of England (2014) e pelo BIS (2015): bancos comerciais não esperam captar poupança prévia nem reservas para emprestar — ao conceder um empréstimo, criam simultaneamente um novo depósito bancário.",
      exemplo: "No Brasil (2002–2026*), a Base Monetária caiu de 4,92% para 3,24% PIB enquanto o M4 saltou de 53,7% para 119,5% PIB (razão M4/Base triplicou de 10,9x para 36,9x), sem precedência estatística da Base sobre M4 ou Crédito.",
      debate: "Hoje há amplo consenso operacional de que o 'multiplicador monetário fixo' não existe; o debate real deslocou-se para o custo do crédito (Selic e spread de ~21 p.p.) e os limites de recursos reais e inflação.",
    },
    {
      termo: "Finance vs. Funding (Keynes)",
      cat: "Juros & Moeda",
      oquee: "Distinção de Keynes (1937) e do BIS (Borio & Disyatat): 'Finance' é o crédito de curto prazo que viabiliza iniciar o investimento ANTES de existir renda adicional; 'Funding' é a consolidação posterior dessa dívida em prazos longos com a poupança gerada depois.",
      exemplo: "No Estudo 09 (2010–2026), o volume de crédito livre real e o juro real explicam 28,5%–32,4% da variação da FBKF brasileira, enquanto a taxa de poupança prévia (IBGE) tem efeito estatisticamente nulo (p = 0,869).",
      debate: "Explica por que elevar a poupança cortando consumo não cria investimento automaticamente; por outro lado, economias com mercado de capitais curto e juros altos sofrem gargalos de funding para obras de longa maturação.",
    },
    {
      termo: "Supermultiplicador Sraffiano",
      cat: "Crescimento & Indústria",
      oquee: "Teoria heterodoxa de crescimento (Serrano 1995; Freitas & Serrano 2015) na qual a expansão de longo prazo é liderada por gastos autônomos que não criam capacidade (gasto público, exportações, crédito), enquanto a FBKF privada é induzida pelo ajuste da capacidade à demanda.",
      exemplo: "No Horse Race do Estudo 09 (2010–2026), o bloco Acelerador/Demanda liderou o poder explicativo da FBKF brasileira (36,4% do R² na amostra principal e 52,1% em 2004–2026).",
      debate: "Explica bem ciclos de desaceleração pós-austeridade (2011–2016), mas encontra tensão no Brasil quando o consumo corrente do governo não puxa FBKF diretamente e quando booms de demanda vazam rapidamente para importações.",
    },
    {
      termo: "Hierarquia Monetária Internacional & Restrição Externa",
      cat: "Juros & Moeda",
      oquee: "Conceito estruturalista/pós-keynesiano (Thirlwall; Fritz, Paula & Prates; Vernengo) que ordena as moedas pelo seu grau de aceitação e liquidez global: moedas periféricas como o Real sofrem maior volatilidade cambial e limite do balanço de pagamentos do que o Dólar ou o Euro.",
      exemplo: "No Brasil, o único ciclo recente com FBKF acima de 20,5% PIB (2010–2013) elevou o déficit em transações correntes para 3,2%–3,9% PIB (4,5% em 2014), e o bloco externo explica 19,4%–25,6% da dinâmica da FBKF no Estudo 09.",
      debate: "Serve de ponte crítica entre MMT e desenvolvimentismo: ter moeda soberana afasta calote técnico em reais, mas não dispensa reservas internacionais (US$ 360 bi), competitividade exportadora nem gestão prudente de juros e câmbio.",
    },
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function fmt(v, dec = 2) {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function fmtSigned(v, dec = 2, suffix = "") {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    const s = v > 0 ? "+" : "";
    return s + fmt(v, dec) + suffix;
  }

  function simulateSingleModel(inputs, schoolKey, customParams, baseData) {
    const b = baseData || {
      dbgg_2025: 78.64, dbgg0: 83.70, fbkf0: 16.68, ind_va0: 13.81,
      juro_real0: 9.18, ipca0: 4.63, custeio_adm0_pct: 0.55, gnd4_0_pct: 0.55,
    };

    const p = Object.assign({}, SCHOOL_DEFAULTS[schoolKey]);
    if (customParams && customParams.enabled) {
      if (customParams.phi_d !== null) p.phi_d = customParams.phi_d;
      if (customParams.lambda_infra !== null) p.lambda_infra = customParams.lambda_infra;
      if (customParams.k_mult !== null) p.k_mult = customParams.k_mult;
    }

    const a = clamp(inputs.aperto / 100, 0, 1);
    const gnd4_target = clamp(inputs.gnd4, 0.40, 1.80);
    const ptf_target = clamp(inputs.ptf, 0.0, 1.50);
    const spread_target = clamp(inputs.spread, -8.0, 0.0);
    const cambio_target = clamp(inputs.cambio, -5.0, 15.0);
    const ec143_ativo = inputs.aperto >= 25;

    let Y = 100.0;
    let Y_trend = 100.0;
    let d = b.dbgg0;
    let d_prev = b.dbgg_2025;
    let r = b.juro_real0;
    let pi = b.ipca0;
    let fbkf = b.fbkf0;
    let ind = b.ind_va0;
    let renda40 = 100.0;
    let custeio = b.custeio_adm0_pct;
    let hiato = 0.0;
    let s_prev = -0.27;
    let gnd4_prev = b.gnd4_0_pct;
    let cambio_prev = 0.0;

    let anosGatilhoAtivo = 0;
    let anoDesligouGatilho = null;
    let minCusteio = custeio;

    const series = [
      {
        ano: 2026, Y: 100.0, g: 2.01, dbgg: b.dbgg0, r: b.juro_real0, pi: b.ipca0,
        primario: -0.27, fbkf: b.fbkf0, ind: b.ind_va0, gnd4: b.gnd4_0_pct,
        custeio: b.custeio_adm0_pct, renda40: 100.0, gatilho: ec143_ativo,
      },
    ];

    for (let step = 1; step <= 10; step++) {
      const ano = 2026 + step;
      const ramp3 = Math.min(1.0, step / 3.0);
      const ramp4 = Math.min(1.0, step / 4.0);
      const ramp5 = Math.min(1.0, step / 5.0);

      const gatilho = ec143_ativo && d > d_prev + 0.02;
      if (gatilho) {
        anosGatilhoAtivo += 1;
      } else if (ec143_ativo && anoDesligouGatilho === null) {
        anoDesligouGatilho = ano;
      }

      const gnd4_t = b.gnd4_0_pct + (gnd4_target - b.gnd4_0_pct) * ramp3;
      const spread_t = spread_target * ramp4;
      const cambio_t = cambio_target * ramp3;
      const d_cambio = cambio_t - cambio_prev;

      if (ec143_ativo) {
        if (gatilho) {
          const alvo_custeio = a < 0.70 ? 0.33 : 0.35;
          custeio = custeio + 0.55 * (alvo_custeio - custeio);
        } else {
          custeio = Math.min(0.54, custeio + 0.055);
        }
      } else if (gnd4_target >= 0.80) {
        // Postura expansionista/desenvolvimentista sem gatilho EC 143: custeio administrativo protegido e levemente recomposto
        custeio = b.custeio_adm0_pct + 0.04 * ramp3 * Math.min(1.0, gnd4_target - 0.55);
      } else {
        // Inércia pura LC 200 (sem EC 143): oscilação suave mantendo-se acima do piso histórico (0,51%)
        custeio = Math.max(0.53, b.custeio_adm0_pct - 0.002 * step);
      }
      if (custeio < minCusteio) minCusteio = custeio;

      const base_prim_drift = -0.30 - 0.02 * step;
      const effort_direto = ramp4 * 1.85 * Math.pow(a, 1.48);
      const fator_custo_gnd4 = a >= 0.75 ? 0.75 : 0.95;
      const custo_obras = fator_custo_gnd4 * (gnd4_t - b.gnd4_0_pct);
      const y_ratio_pct = ((Y / Y_trend) - 1.0) * 100.0;
      const auto_rev = clamp(0.28 * y_ratio_pct * 0.25, -1.2, 1.6);
      const s_t = clamp(base_prim_drift + effort_direto - custo_obras + auto_rev, -3.5, 4.2);

      const dd_from_26 = clamp(d - b.dbgg0, -20.0, 40.0);
      const eff_phi_d = schoolKey === "NK" ? p.phi_d * 0.65 : p.phi_d;
      const cred_strength = a >= 0.70 ? Math.min(1.0, (a - 0.55) / 0.45) * ramp3 : 0.25 * a * ramp3;
      // Lei de Kaldor-Verdoorn no SFC: sob austeridade severa sem obras públicas, reformas puras de oferta realizam menos PTF
      const ptf_eff_mult = schoolKey === "NK"
        ? 1.0
        : clamp(0.42 + 0.70 * (gnd4_t - b.gnd4_0_pct) - 0.12 * a + 0.015 * Math.max(0, cambio_t), 0.30, 1.05);
      // Resíduo Brasil (Estudo 05): no SFC, austeridade fiscal isolada derruba r* muito menos que no NK
      const cred_r_cut = (schoolKey === "NK" ? 2.25 : 0.30) * cred_strength;
      const prim_bonus = (schoolKey === "NK" ? 0.55 : 0.07) * Math.max(0.0, s_t + 0.27);
      const ptf_bonus = (schoolKey === "NK" ? 0.45 : 0.65 * ptf_eff_mult) * ptf_target * ramp4;
      const spread_r_bonus = (schoolKey === "NK" ? 0.14 : (0.06 + 0.14 * Math.min(1.0, Math.max(0.0, (gnd4_t - 0.55) / 0.65)))) * (-spread_t);
      const r_star_0 = schoolKey === "NK" ? 6.0 : 5.6;
      const r_star = clamp(
        r_star_0 + eff_phi_d * dd_from_26 - cred_r_cut - prim_bonus - ptf_bonus - spread_r_bonus,
        2.0,
        12.0
      );

      const fx_pressao_r = (schoolKey === "NK" ? 0.08 : 0.025) * Math.max(0, d_cambio);
      const r_target = clamp(r_star + p.phi_pi * (pi - 3.0) + fx_pressao_r, 1.8, 13.5);
      r = clamp(0.45 * r + 0.55 * r_target, 1.8, 13.5);

      const gnd4_pot = p.lambda_infra * (gnd4_t - b.gnd4_0_pct) * 2.0;
      const spread_pot = (-spread_t) * (schoolKey === "NK" ? 0.042 : (0.026 + 0.022 * Math.min(1.0, Math.max(0.0, gnd4_t - 0.55))));
      const asfixia_drag = schoolKey === "NK"
        ? (custeio < 0.49 && a < 0.75 ? 0.24 + (gnd4_t < 0.50 ? 0.10 : 0.0) : custeio < 0.45 ? 0.06 : 0.0)
        : (custeio < 0.49 && a < 0.75 ? 0.28 + (gnd4_t < 0.50 ? 0.12 : 0.0) : custeio < 0.45 ? (gnd4_t < 0.80 ? 0.22 : 0.08) : 0.0);
      const hist_drag = p.histerese * Math.max(0.0, -hiato);
      const g_pot = clamp(1.95 + ptf_target * ptf_eff_mult * ramp5 + gnd4_pot + spread_pot - asfixia_drag - hist_drag, 0.5, 4.6);

      const d_gnd4 = gnd4_t - gnd4_prev;
      const d_prim_nao_obra = (s_t - s_prev) + fator_custo_gnd4 * d_gnd4;
      const auster_level_drag = schoolKey === "SFC" ? 0.18 * Math.max(0.0, s_t - 0.30) * Math.max(0.0, 1.0 - (gnd4_t - 0.55) * 1.4) : 0.0;
      const impulso_fiscal = p.k_mult * (1.15 * d_gnd4 - 0.62 * d_prim_nao_obra) - auster_level_drag;

      const r_gap = r - 6.0;
      const hiato_novo = clamp(
        0.44 * hiato + impulso_fiscal - p.eta_y_r * r_gap * 0.34 + (-spread_t) * (schoolKey === "NK" ? 0.07 : 0.05) + p.el_fx_y * d_cambio,
        -5.5,
        5.5
      );

      const g = clamp(g_pot + 0.55 * (hiato_novo - hiato) + 0.15 * hiato_novo, -3.5, 5.8);
      hiato = hiato_novo;

      const fiscal_pi = schoolKey === "NK"
        ? 0.028 * Math.max(0, d - 95.0) + 0.22 * Math.max(0, -s_t)
        : 0.006 * Math.max(0, d - 110.0) + 0.06 * Math.max(0, -s_t);
      const fx_level_pi = (schoolKey === "NK" ? 0.035 : 0.015) * Math.max(0, cambio_t);
      const pi_target = clamp(
        3.1 + p.kappa_pi * hiato + p.el_fx_pi * d_cambio + fx_level_pi - 0.32 * ptf_target * ptf_eff_mult * ramp4 + fiscal_pi,
        2.0,
        9.5
      );
      pi = clamp(0.45 * pi + 0.55 * pi_target, 2.0, 9.5);

      Y = Y * (1.0 + g / 100.0);
      Y_trend = Y_trend * 1.0195;

      const d_atual = d;
      const d_next = clamp(d * ((1.0 + r / 100.0) / (1.0 + g / 100.0)) - s_t + 0.25, 35.0, 210.0);
      d_prev = d_atual;
      d = d_next;

      const fbkf_target = clamp(
        b.fbkf0 + (1.0 + p.crowding_in) * (gnd4_t - b.gnd4_0_pct) - p.eta_r_fbkf * (r - 6.8) * 0.65 +
          (-spread_t) * 0.18 + 0.35 * ptf_target * ptf_eff_mult * ramp4 + (schoolKey === "SFC" ? 0.04 : -0.02) * cambio_t,
        12.5,
        24.5
      );
      fbkf = 0.5 * fbkf + 0.5 * fbkf_target;

      const ind_target = clamp(
        b.ind_va0 + p.el_fx_ind * cambio_t + 0.35 * (gnd4_t - b.gnd4_0_pct) + (-spread_t) * 0.11 +
          0.65 * ptf_target * ptf_eff_mult * ramp4 - 0.12 * Math.max(0, r - 7.5),
        10.5,
        19.5
      );
      ind = 0.55 * ind + 0.45 * ind_target;

      const corte_social_efetivo = ec143_ativo && gatilho
        ? (a < 0.70 ? -0.42 : (schoolKey === "SFC" && gnd4_t < 0.80 ? -0.38 : -0.18))
        : (schoolKey === "SFC" && a >= 0.85 && gnd4_t < 0.70 ? -0.14 : 0.0);
      const ganho_social_gnd4 = 0.28 * Math.max(0, gnd4_t - b.gnd4_0_pct);
      const imposto_inflac = -0.28 * Math.max(0, pi - 4.5);
      renda40 = renda40 * (1.0 + (0.90 * g + corte_social_efetivo + ganho_social_gnd4 + imposto_inflac) / 100.0);

      s_prev = s_t;
      gnd4_prev = gnd4_t;
      cambio_prev = cambio_t;

      series.push({
        ano,
        Y: Number(Y.toFixed(2)),
        g: Number(g.toFixed(2)),
        dbgg: Number(d.toFixed(2)),
        r: Number(r.toFixed(2)),
        pi: Number(pi.toFixed(2)),
        primario: Number(s_t.toFixed(2)),
        fbkf: Number(fbkf.toFixed(2)),
        ind: Number(ind.toFixed(2)),
        gnd4: Number(gnd4_t.toFixed(2)),
        custeio: Number(custeio.toFixed(2)),
        renda40: Number(renda40.toFixed(2)),
        gatilho,
      });
    }

    const finalPoint = series[series.length - 1];
    let custeioStatus = "normal";
    if (ec143_ativo && finalPoint.custeio < 0.51) {
      custeioStatus = "asfixia";
    } else if (ec143_ativo && minCusteio < 0.51 && finalPoint.custeio >= 0.51) {
      custeioStatus = "aperto";
    }
    const asfixiaReal = custeioStatus === "asfixia";

    return {
      school: schoolKey,
      params: p,
      ec143_ativo,
      anosGatilhoAtivo,
      anoDesligouGatilho,
      minCusteio: Number(minCusteio.toFixed(2)),
      custeioStatus,
      asfixiaReal,
      final: finalPoint,
      series,
    };
  }

  function simulateScenario(inputs, customParams, baseData) {
    const baseInputs = PRESETS[0].inputs;
    const sfcBase = simulateSingleModel(baseInputs, "SFC", customParams, baseData);
    const nkBase = simulateSingleModel(baseInputs, "NK", customParams, baseData);
    const sfc = simulateSingleModel(inputs, "SFC", customParams, baseData);
    const nk = simulateSingleModel(inputs, "NK", customParams, baseData);

    function attachDeltas(res, base) {
      res.dPIB_vs_base_pct = Number((((res.final.Y / base.final.Y) - 1) * 100).toFixed(2));
      res.dDBGG_vs_base_pp = Number((res.final.dbgg - base.final.dbgg).toFixed(2));
      res.dRenda40_vs_base_pct = Number((((res.final.renda40 / base.final.renda40) - 1) * 100).toFixed(2));
      res.baseSeries = base.series;
      return res;
    }

    return {
      SFC: attachDeltas(sfc, sfcBase),
      NK: attachDeltas(nk, nkBase),
      inputs: Object.assign({}, inputs),
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { PRESETS, SCHOOL_DEFAULTS, GLOSSARY, simulateSingleModel, simulateScenario };
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  const DATA = window.BRASIL_ECONOMIA_DATA;
  if (!DATA) {
    console.error("BRASIL_ECONOMIA_DATA não carregado.");
    return;
  }

  // ========================================================================
  // 3. MOTOR DE GRÁFICOS SVG (LINHAS, BARRAS AGRUPADAS, DISPERSÃO/SCATTER)
  // ========================================================================
  const tooltipEl = document.getElementById("chart-tooltip");

  function showTooltip(evt, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.add("visible");
    tooltipEl.setAttribute("aria-hidden", "false");
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height / 2;
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - pad;
    if (y < 10) y = 10;
    if (y + rect.height > window.innerHeight - 10) y = window.innerHeight - rect.height - 10;
    tooltipEl.style.left = x + "px";
    tooltipEl.style.top = y + "px";
  }

  function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.classList.remove("visible");
    tooltipEl.setAttribute("aria-hidden", "true");
  }

  function renderLegend(containerId, items) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = items
      .map((it) => {
        const cls = it.dashed ? "legend-swatch dashed" : it.dot ? "legend-swatch dot" : "legend-swatch";
        const style = it.dashed ? `color:${it.color}` : `background:${it.color}`;
        return `<span class="legend-item"><span class="${cls}" style="${style}"></span>${it.label}</span>`;
      })
      .join("");
  }

  function renderLineChart(containerId, cfg) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const W = cfg.width || 560;
    const H = cfg.height || 272;
    const useDirect = Boolean(cfg.directLabels);
    const rightMargin = useDirect ? (W >= 680 ? 132 : 102) : 20;
    const m = { top: 20, right: rightMargin, bottom: 32, left: 48 };
    const pw = W - m.left - m.right;
    const ph = H - m.top - m.bottom;

    const labels = cfg.labels;
    const n = labels.length;
    if (!n) return;

    let yMin = cfg.yMin !== undefined ? cfg.yMin : Infinity;
    let yMax = cfg.yMax !== undefined ? cfg.yMax : -Infinity;
    cfg.series.forEach((s) => {
      s.values.forEach((v) => {
        if (v !== null && v !== undefined && !Number.isNaN(v)) {
          if (cfg.yMin === undefined && v < yMin) yMin = v;
          if (cfg.yMax === undefined && v > yMax) yMax = v;
        }
      });
    });
    if (cfg.empBand && Array.isArray(cfg.empBand.lo) && Array.isArray(cfg.empBand.hi)) {
      cfg.empBand.lo.forEach((v) => { if (v !== null && v !== undefined && !Number.isNaN(v)) { if (cfg.yMin === undefined && v < yMin) yMin = v; if (cfg.yMax === undefined && v > yMax) yMax = v; } });
      cfg.empBand.hi.forEach((v) => { if (v !== null && v !== undefined && !Number.isNaN(v)) { if (cfg.yMin === undefined && v < yMin) yMin = v; if (cfg.yMax === undefined && v > yMax) yMax = v; } });
    }
    if (cfg.refLines) {
      cfg.refLines.forEach((rl) => {
        if (cfg.yMin === undefined && rl.value < yMin) yMin = rl.value;
        if (cfg.yMax === undefined && rl.value > yMax) yMax = rl.value;
      });
    }
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) { yMin = 0; yMax = 100; }
    if (Math.abs(yMax - yMin) < 1e-6) { yMin -= 1; yMax += 1; }
    const padY = (yMax - yMin) * 0.09;
    if (cfg.yMin === undefined) yMin -= padY;
    if (cfg.yMax === undefined) yMax += padY;

    const xPos = (i) => (n === 1 ? m.left + pw / 2 : m.left + (i / (n - 1)) * pw);
    const yPos = (v) => m.top + ph - ((v - yMin) / (yMax - yMin)) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.ariaLabel || "Gráfico"}">`;
    for (let t = 0; t <= 4; t++) {
      const val = yMin + (t / 4) * (yMax - yMin);
      const y = yPos(val);
      svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="#efede8" stroke-width="1"/>`;
      svg += `<text x="${m.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.2" fill="#616d78">${fmt(val, cfg.yDec !== undefined ? cfg.yDec : 1)}${cfg.ySuffix || ""}</text>`;
    }

    if (cfg.refLines) {
      cfg.refLines.forEach((rl) => {
        const y = yPos(rl.value);
        svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="${rl.color || "#c83e3b"}" stroke-width="1.25" stroke-dasharray="${rl.dash || "4,3"}" stroke-opacity="0.82"/>`;
        if (rl.label) {
          svg += `<text x="${m.left + 4}" y="${(y - 4).toFixed(1)}" text-anchor="start" font-size="9.5" font-weight="700" fill="${rl.color || "#c83e3b"}">${rl.label}</text>`;
        }
      });
    }

    // Faixa empírica [P10–P90] da Âncora Empírica (Estudo 05 + 10)
    if (cfg.empBand && Array.isArray(cfg.empBand.lo) && Array.isArray(cfg.empBand.hi)) {
      const topE = [];
      const botE = [];
      for (let i = 0; i < n; i++) {
        const loV = cfg.empBand.lo[i];
        const hiV = cfg.empBand.hi[i];
        if (loV !== null && loV !== undefined && !Number.isNaN(loV) && hiV !== null && hiV !== undefined && !Number.isNaN(hiV)) {
          topE.push(`${xPos(i).toFixed(1)},${yPos(hiV).toFixed(1)}`);
          botE.unshift(`${xPos(i).toFixed(1)},${yPos(loV).toFixed(1)}`);
        }
      }
      if (topE.length >= 2) {
        svg += `<polygon points="${topE.concat(botE).join(" ")}" fill="${cfg.empBand.color || "#3d5a99"}" fill-opacity="0.14"/>`;
      }
    }

    // Faixa sombreada sutil de divergência entre 2 curvas (ex.: Heterodoxa vs. Ortodoxa)
    if (Array.isArray(cfg.bandBetween) && cfg.bandBetween.length === 2) {
      const sA = cfg.series[cfg.bandBetween[0]];
      const sB = cfg.series[cfg.bandBetween[1]];
      if (sA && sB) {
        const topPts = [];
        const botPts = [];
        for (let i = 0; i < n; i++) {
          const vA = sA.values[i];
          const vB = sB.values[i];
          if (vA !== null && vA !== undefined && !Number.isNaN(vA) && vB !== null && vB !== undefined && !Number.isNaN(vB)) {
            topPts.push(`${xPos(i).toFixed(1)},${yPos(vA).toFixed(1)}`);
            botPts.unshift(`${xPos(i).toFixed(1)},${yPos(vB).toFixed(1)}`);
          }
        }
        if (topPts.length >= 2) {
          svg += `<polygon points="${topPts.concat(botPts).join(" ")}" fill="#616d78" fill-opacity="0.075"/>`;
        }
      }
    }

    const maxTicksX = cfg.maxTicksX || 8;
    const stepX = Math.max(1, Math.ceil((n - 1) / (maxTicksX - 1)));
    for (let i = 0; i < n; i++) {
      if (i % stepX === 0 || i === n - 1) {
        svg += `<text x="${xPos(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.2" fill="#616d78">${labels[i]}</text>`;
      }
    }

    const endLabels = [];
    cfg.series.forEach((s) => {
      let dPath = "";
      let open = false;
      const pts = [];
      s.values.forEach((v, i) => {
        if (v === null || v === undefined || Number.isNaN(v)) { open = false; return; }
        const x = xPos(i);
        const y = yPos(v);
        dPath += (open ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
        open = true;
        pts.push({ x, y, v, i });
      });
      if (dPath) {
        svg += `<path d="${dPath}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.4}" ${s.dashed ? 'stroke-dasharray="5,4"' : ""} ${s.opacity ? `stroke-opacity="${s.opacity}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      if (pts.length && (cfg.showDots || n <= 6)) {
        pts.forEach((pt) => {
          svg += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${s.dashed ? 2.1 : 2.7}" fill="${s.color}"/>`;
        });
      }
      if (pts.length) {
        const lastPt = pts[pts.length - 1];
        if (useDirect || n > 6) {
          svg += `<circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="${s.dashed ? 3.2 : 4.2}" fill="${s.color}" stroke="#ffffff" stroke-width="1.8"/>`;
        }
        if (useDirect) {
          const dec = s.dec !== undefined ? s.dec : cfg.yDec !== undefined ? cfg.yDec : 1;
          const suf = s.suffix !== undefined ? s.suffix : cfg.ySuffix || "";
          const shortLbl = s.shortLabel || s.label.split(" ")[0];
          endLabels.push({
            x: lastPt.x,
            y: lastPt.y,
            adjY: lastPt.y,
            color: s.color,
            text: `${fmt(lastPt.v, dec)}${suf} ${shortLbl}`,
          });
        }
      }
    });

    // Rótulos diretos no ponto final com anti-colisão vertical (mín. 15px)
    if (useDirect && endLabels.length) {
      endLabels.sort((a, b) => a.y - b.y);
      const minGap = 15;
      for (let i = 1; i < endLabels.length; i++) {
        if (endLabels[i].adjY - endLabels[i - 1].adjY < minGap) {
          endLabels[i].adjY = endLabels[i - 1].adjY + minGap;
        }
      }
      const maxY = m.top + ph + 4;
      if (endLabels[endLabels.length - 1].adjY > maxY) {
        endLabels[endLabels.length - 1].adjY = maxY;
        for (let i = endLabels.length - 2; i >= 0; i--) {
          if (endLabels[i + 1].adjY - endLabels[i].adjY < 14) {
            endLabels[i].adjY = endLabels[i + 1].adjY - 14;
          }
        }
      }
      endLabels.forEach((lb) => {
        if (Math.abs(lb.adjY - lb.y) > 3) {
          svg += `<line x1="${(lb.x + 4).toFixed(1)}" y1="${lb.y.toFixed(1)}" x2="${(lb.x + 10).toFixed(1)}" y2="${lb.adjY.toFixed(1)}" stroke="${lb.color}" stroke-width="1" stroke-opacity="0.45"/>`;
        }
        svg += `<text x="${(lb.x + 12).toFixed(1)}" y="${(lb.adjY + 3.5).toFixed(1)}" text-anchor="start" font-size="10.6" font-weight="700" fill="${lb.color}">${lb.text}</text>`;
      });
    }

    svg += `<line class="hover-line" x1="0" y1="${m.top}" x2="0" y2="${m.top + ph}" stroke="#182026" stroke-width="1" stroke-dasharray="3,3" opacity="0"/>`;
    cfg.series.forEach((s, si) => {
      svg += `<circle class="hover-dot" data-s="${si}" cx="0" cy="0" r="4.2" fill="${s.color}" stroke="#ffffff" stroke-width="1.6" opacity="0"/>`;
    });
    const colW = n > 1 ? pw / (n - 1) : pw;
    for (let i = 0; i < n; i++) {
      const cx = xPos(i);
      const rx = Math.max(m.left, cx - colW / 2);
      const rw = Math.min(W - m.right, cx + colW / 2) - rx;
      svg += `<rect class="hover-zone" data-idx="${i}" x="${rx.toFixed(1)}" y="${m.top}" width="${Math.max(4, rw).toFixed(1)}" height="${ph}" fill="transparent" style="cursor:crosshair"/>`;
    }
    svg += "</svg>";
    box.innerHTML = svg;

    const svgEl = box.querySelector("svg");
    const hoverLine = svgEl.querySelector(".hover-line");
    const hoverDots = svgEl.querySelectorAll(".hover-dot");
    svgEl.querySelectorAll(".hover-zone").forEach((rect) => {
      const idx = Number(rect.getAttribute("data-idx"));
      rect.addEventListener("mousemove", (evt) => {
        const x = xPos(idx);
        hoverLine.setAttribute("x1", x.toFixed(1));
        hoverLine.setAttribute("x2", x.toFixed(1));
        hoverLine.setAttribute("opacity", "0.55");
        let rows = `<div class="tt-head">${labels[idx]}</div>`;
        cfg.series.forEach((s, si) => {
          const v = s.values[idx];
          const dot = hoverDots[si];
          if (v !== null && v !== undefined && !Number.isNaN(v)) {
            if (dot) {
              dot.setAttribute("cx", x.toFixed(1));
              dot.setAttribute("cy", yPos(v).toFixed(1));
              dot.setAttribute("opacity", "1");
            }
            const suf = s.suffix !== undefined ? s.suffix : cfg.ySuffix || "";
            const dec = s.dec !== undefined ? s.dec : cfg.yDec !== undefined ? cfg.yDec : 2;
            rows += `<div class="tt-row"><span><span class="tt-dot" style="background:${s.color}"></span>${s.label}</span><strong>${fmt(v, dec)}${suf}</strong></div>`;
          } else if (dot) {
            dot.setAttribute("opacity", "0");
          }
        });
        if (cfg.tooltipExtra) {
          const extra = cfg.tooltipExtra(idx);
          if (extra) rows += extra;
        }
        showTooltip(evt, rows);
      });
      rect.addEventListener("mouseleave", () => {
        hoverLine.setAttribute("opacity", "0");
        hoverDots.forEach((d) => d.setAttribute("opacity", "0"));
        hideTooltip();
      });
    });
  }

  function renderGroupedBarChart(containerId, cfg) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const W = cfg.width || 560;
    const H = cfg.height || 268;
    const m = { top: 18, right: 16, bottom: 56, left: 46 };
    const pw = W - m.left - m.right;
    const ph = H - m.top - m.bottom;

    const labels = cfg.labels;
    const n = labels.length;
    if (!n) return;

    let yMin = 0;
    let yMax = 0;
    cfg.series.forEach((s) => {
      s.values.forEach((v) => {
        if (v !== null && v !== undefined && !Number.isNaN(v)) {
          if (v < yMin) yMin = v;
          if (v > yMax) yMax = v;
        }
      });
    });
    const span = Math.max(1, yMax - yMin);
    yMin = yMin < 0 ? yMin - span * 0.12 : 0;
    yMax = yMax + span * 0.14;
    const yPos = (v) => m.top + ph - ((v - yMin) / (yMax - yMin)) * ph;
    const yZero = yPos(0);

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.ariaLabel || "Barras"}">`;
    for (let t = 0; t <= 4; t++) {
      const val = yMin + (t / 4) * (yMax - yMin);
      const y = yPos(val);
      svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="#ece9e2" stroke-width="1"/>`;
      svg += `<text x="${m.left - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#616d78">${fmt(val, 1)}${cfg.ySuffix || ""}</text>`;
    }
    svg += `<line x1="${m.left}" y1="${yZero.toFixed(1)}" x2="${W - m.right}" y2="${yZero.toFixed(1)}" stroke="#182026" stroke-width="1.2"/>`;

    const groupW = pw / n;
    const k = cfg.series.length;
    const barW = Math.max(5, Math.min(34, (groupW * 0.72) / k));

    for (let i = 0; i < n; i++) {
      const gx = m.left + i * groupW + (groupW - barW * k) / 2;
      cfg.series.forEach((s, j) => {
        const v = s.values[i];
        if (v === null || v === undefined || Number.isNaN(v)) return;
        const bx = gx + j * barW;
        const by = v >= 0 ? yPos(v) : yZero;
        const bh = Math.max(1.8, Math.abs(yPos(v) - yZero));
        const fill = s.colorFn ? s.colorFn(v, i) : s.color;
        svg += `<rect class="bar-hit" data-idx="${i}" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${(barW - 1.5).toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${fill}" opacity="0.93" style="cursor:pointer"/>`;
        if (cfg.showValueLabels) {
          const ly = v >= 0 ? by - 4 : by + bh + 11;
          svg += `<text x="${(bx + barW / 2 - 1).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${fill}">${fmtSigned(v, 2)}</text>`;
        }
      });
      const lx = m.left + i * groupW + groupW / 2;
      svg += `<text x="${lx.toFixed(1)}" y="${H - 36}" text-anchor="end" font-size="9.6" fill="#3a4650" transform="rotate(-26 ${lx.toFixed(1)} ${H - 36})">${labels[i]}</text>`;
    }
    svg += "</svg>";
    box.innerHTML = svg;

    box.querySelectorAll(".bar-hit").forEach((bar) => {
      const idx = Number(bar.getAttribute("data-idx"));
      bar.addEventListener("mousemove", (evt) => {
        let rows = `<div class="tt-head">${cfg.fullLabels ? cfg.fullLabels[idx] : labels[idx]}</div>`;
        cfg.series.forEach((s) => {
          const v = s.values[idx];
          if (v !== null && v !== undefined) {
            const c = s.colorFn ? s.colorFn(v, idx) : s.color;
            rows += `<div class="tt-row"><span><span class="tt-dot" style="background:${c}"></span>${s.label}</span><strong>${fmtSigned(v, 2, cfg.ySuffix || "")}</strong></div>`;
          }
        });
        showTooltip(evt, rows);
      });
      bar.addEventListener("mouseleave", hideTooltip);
    });
  }

  /**
   * Gráfico de Dispersão (Scatter Plot SVG interativo) — usado no Estudo 05 (16 Países).
   */
  function renderScatterChart(containerId, cfg) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const W = cfg.width || 760;
    const H = cfg.height || 310;
    const m = { top: 20, right: 26, bottom: 44, left: 54 };
    const pw = W - m.left - m.right;
    const ph = H - m.top - m.bottom;

    const pts = cfg.points.filter((p) => p.x !== null && p.y !== null);
    if (!pts.length) return;

    let xMin = Math.min(...pts.map((p) => p.x));
    let xMax = Math.max(...pts.map((p) => p.x));
    let yMin = Math.min(...pts.map((p) => p.y));
    let yMax = Math.max(...pts.map((p) => p.y));
    const padX = Math.max(1, (xMax - xMin) * 0.12);
    const padY = Math.max(0.8, (yMax - yMin) * 0.14);
    xMin -= padX; xMax += padX; yMin -= padY; yMax += padY;

    const xPos = (v) => m.left + ((v - xMin) / (xMax - xMin)) * pw;
    const yPos = (v) => m.top + ph - ((v - yMin) / (yMax - yMin)) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.ariaLabel || "Dispersão"}">`;
    // Grid Y
    for (let t = 0; t <= 5; t++) {
      const val = yMin + (t / 5) * (yMax - yMin);
      const y = yPos(val);
      svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="#ece9e2" stroke-width="1"/>`;
      svg += `<text x="${m.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.2" fill="#616d78">${fmt(val, 1)}%</text>`;
    }
    // Grid X
    for (let t = 0; t <= 5; t++) {
      const val = xMin + (t / 5) * (xMax - xMin);
      const x = xPos(val);
      svg += `<line x1="${x.toFixed(1)}" y1="${m.top}" x2="${x.toFixed(1)}" y2="${m.top + ph}" stroke="#f1eee8" stroke-width="1"/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 22}" text-anchor="middle" font-size="10.2" fill="#616d78">${fmt(val, cfg.xDec !== undefined ? cfg.xDec : 1)}%</text>`;
    }

    // Linhas zero
    if (yMin < 0 && yMax > 0) {
      svg += `<line x1="${m.left}" y1="${yPos(0).toFixed(1)}" x2="${W - m.right}" y2="${yPos(0).toFixed(1)}" stroke="#182026" stroke-width="1.2" stroke-dasharray="4,3" opacity="0.65"/>`;
    }
    if (xMin < 0 && xMax > 0) {
      svg += `<line x1="${xPos(0).toFixed(1)}" y1="${m.top}" x2="${xPos(0).toFixed(1)}" y2="${m.top + ph}" stroke="#182026" stroke-width="1.1" stroke-dasharray="4,3" opacity="0.5"/>`;
    }

    // Títulos dos eixos
    svg += `<text x="${(m.left + pw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#3a4650">${cfg.xLabel}</text>`;
    svg += `<text x="14" y="${(m.top + ph / 2).toFixed(1)}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#3a4650" transform="rotate(-90 14 ${(m.top + ph / 2).toFixed(1)})">${cfg.yLabel}</text>`;

    // Pontos e rótulos
    pts.forEach((p, i) => {
      const cx = xPos(p.x);
      const cy = yPos(p.y);
      const r = p.highlight ? 8.5 : 5.8;
      svg += `<circle class="sc-pt" data-idx="${i}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${p.color}" stroke="#ffffff" stroke-width="${p.highlight ? 2.2 : 1.4}" opacity="${p.outlier ? "0.75" : "0.95"}" style="cursor:pointer"/>`;
      const lx = cx + (p.dx || (p.highlight ? 11 : 8));
      const ly = cy + (p.dy || 3.5);
      svg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="${p.highlight ? "11.5" : "9.8"}" font-weight="${p.highlight ? "800" : "600"}" fill="${p.highlight ? COLORS.coral : "#2b3640"}">${p.shortLabel}</text>`;
    });

    svg += "</svg>";
    box.innerHTML = svg;

    box.querySelectorAll(".sc-pt").forEach((el) => {
      const idx = Number(el.getAttribute("data-idx"));
      const p = pts[idx];
      el.addEventListener("mousemove", (evt) => showTooltip(evt, p.tooltipHtml));
      el.addEventListener("mouseleave", hideTooltip);
    });
  }

  // ========================================================================
  // 4. UTILITÁRIOS DE EXPORTAÇÃO CSV/JSON
  // ========================================================================
  function downloadText(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toCSV(rows, cols) {
    const head = cols.join(",");
    const body = rows.map((r) =>
      cols
        .map((c) => {
          const val = r[c];
          if (val === null || val === undefined) return "";
          const s = String(val);
          return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(",")
    );
    return "\uFEFF" + [head].concat(body).join("\n");
  }

  // ========================================================================
  // 5. ABA 1 — O BRASIL EM NÚMEROS
  // ========================================================================
  let a1PibMode = "estrutura";

  function initAba1() {
    const k = DATA.aba1.kpis;
    const nodes = [
      { kicker: "1. Crescimento & PTF", big: "+1,31% a.a.", desc: `PIB per capita (1990–2024). PTF caiu a ${fmt(k.tfp_brasil_2023_base1990, 1)} (1990=100).`, cls: "" },
      { kicker: "2. Investimento & Ind.", big: `${fmt(k.fbkf_2025_pct, 2)}% PIB`, desc: `FBKF (2025) e Indústria em ${fmt(k.ind_va_2025_pct, 2)}% do VA (pico: ${fmt(k.ind_va_pico_pos1996_pct || 17.81, 1)}%).`, cls: "accent-amber" },
      { kicker: "3. Juros & Dívida (26*)", big: `${fmt(k.dbgg_2026_out_pct, 1)}% PIB`, desc: `Primário quase zero (${fmt(k.primario_rtn_2026_pct_pib, 2)}%), mas juros de ${fmt(k.juros_nominais_2026_pct_pib, 2)}% puxaram a DBGG.`, cls: "accent-coral" },
      { kicker: "4. Obras (GND 4)", big: `${fmt(k.gnd4_2026_pct, 2)}% PIB`, desc: `Caiu de ${fmt(k.gnd4_2010_pico_pct, 2)}% (2010) ao piso de ${fmt(k.gnd4_2021_piso_pct, 2)}% (2021–22).`, cls: "accent-indigo" },
      { kicker: `5. Trabalho (${k.trimestre_ult_trabalho})`, big: `${fmt(k.desocupacao_2026_out_pct, 1)}%`, desc: `Desocupação mínima histórica; Formais ${fmt(k.assalariados_formais_ult_pct, 1)}% e Conta Própria ${fmt(k.conta_propria_ult_pct, 1)}%.`, cls: "accent-emerald" },
    ];
    document.getElementById("a1-nodes-grid").innerHTML = nodes
      .map((n) => `<div class="node-card ${n.cls}"><span class="node-kicker">${n.kicker}</span><div class="node-big">${n.big}</div><p class="node-desc">${n.desc}</p></div>`)
      .join("");

    document.querySelectorAll("#a1-pib-mode .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#a1-pib-mode .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        a1PibMode = btn.dataset.val;
        renderAba1PibChart();
      });
    });

    renderAba1PibChart();
    renderAba1ChartsRest();
    renderAba1Table("");

    document.getElementById("a1-filter-ano").addEventListener("input", (e) => renderAba1Table(e.target.value.trim()));
    document.getElementById("btn-csv-a1").addEventListener("click", () => {
      const cols = ["periodo", "pib_var_pct", "fbkf_pct_pib", "ind_va_pct", "ipca_pct", "juro_real_pct", "juros_nominais_pct_pib", "primario_rtn_pct_pib", "gnd4_pct_pib", "dbgg_pct_pib", "desocupacao_pct", "tfp_base1990"];
      downloadText("brasil_economia_anual_1989_2026.csv", toCSV(DATA.aba1.serie_anual, cols), "text/csv;charset=utf-8");
    });
  }

  function renderAba1PibChart() {
    const serie = DATA.aba1.serie_anual.filter((r) => !r.preliminar);
    if (a1PibMode === "estrutura") {
      const s96 = serie.filter((r) => r.ano >= 1996);
      renderLegend("legend-a1-pib", [
        { label: "Taxa de Investimento FBKF (% PIB)", color: COLORS.teal },
        { label: "Indústria de Transformação (% VA)", color: COLORS.amber },
      ]);
      renderLineChart("chart-a1-pib-ind", {
        labels: s96.map((r) => r.periodo), ySuffix: "%",
        series: [
          { label: "FBKF (% PIB)", color: COLORS.teal, values: s96.map((r) => r.fbkf_pct_pib) },
          { label: "Indústria (% VA)", color: COLORS.amber, values: s96.map((r) => r.ind_va_pct) },
        ],
      });
    } else {
      renderLegend("legend-a1-pib", [
        { label: "PIB real (% a.a.)", color: COLORS.teal },
        { label: "Indústria de Transformação (% a.a.)", color: COLORS.amber, dashed: true },
      ]);
      renderLineChart("chart-a1-pib-ind", {
        labels: serie.map((r) => r.periodo), ySuffix: "%",
        refLines: [{ value: 0, color: COLORS.ink, label: "0%", dash: "3,3" }],
        series: [
          { label: "PIB real (% a.a.)", color: COLORS.teal, values: serie.map((r) => r.pib_var_pct) },
          { label: "Indústria (% a.a.)", color: COLORS.amber, dashed: true, width: 1.7, values: serie.map((r) => r.ind_var_pct) },
        ],
      });
    }
  }

  function renderAba1ChartsRest() {
    const s96 = DATA.aba1.serie_anual.filter((r) => r.ano >= 1996);
    renderLegend("legend-a1-juros", [
      { label: "DBGG (% PIB)", color: COLORS.coral },
      { label: "Juro Real Ex-Post (% a.a.)", color: COLORS.teal },
      { label: "Conta de Juros Nominais (% PIB)", color: COLORS.amber, dashed: true },
    ]);
    renderLineChart("chart-a1-juros-dbgg", {
      labels: s96.map((r) => r.periodo), ySuffix: "%",
      series: [
        { label: "DBGG (% PIB)", color: COLORS.coral, values: s96.map((r) => r.dbgg_pct_pib) },
        { label: "Juro Real (% a.a.)", color: COLORS.teal, values: s96.map((r) => r.juro_real_pct) },
        { label: "Juros Nominais (% PIB)", color: COLORS.amber, dashed: true, values: s96.map((r) => r.juros_nominais_pct_pib) },
      ],
    });

    const sg = DATA.aba1.serie_gnd4;
    renderLegend("legend-a1-gnd4", [
      { label: "Obras Físicas — GND 4 (% PIB)", color: COLORS.teal },
      { label: "Total RTN — inclui GND 5 financeiro (% PIB)", color: COLORS.amber, dashed: true },
    ]);
    renderLineChart("chart-a1-gnd4", {
      labels: sg.map((r) => r.periodo), yMin: 0, yMax: 1.6, ySuffix: "%",
      refLines: [{ value: 0.55, color: COLORS.indigo, label: "Nível 2026* (0,55%)", dash: "4,3" }],
      series: [
        { label: "GND 4 (Obras)", color: COLORS.teal, width: 2.8, values: sg.map((r) => r.gnd4_pct_pib) },
        { label: "Total RTN (c/ GND 5)", color: COLORS.amber, dashed: true, values: sg.map((r) => r.total_rtn_pct_pib) },
      ],
    });

    const st = DATA.aba1.serie_trabalho;
    renderLegend("legend-a1-trab", [
      { label: "Assalariados Formais (%)", color: COLORS.teal },
      { label: "Informalidade Oficial (%)", color: COLORS.amber, dashed: true },
      { label: "Conta Própria (%)", color: COLORS.indigo },
      { label: "Desocupação (%)", color: COLORS.coral },
    ]);
    renderLineChart("chart-a1-trabalho", {
      labels: st.map((r) => r.trimestre), yMin: 0, yMax: 56, ySuffix: "%", maxTicksX: 7, directLabels: true,
      series: [
        { label: "Assalariados Formais", shortLabel: "Formais", color: COLORS.teal, values: st.map((r) => r.assalariados_formais_pct) },
        { label: "Informalidade Oficial", shortLabel: "Informais", color: COLORS.amber, dashed: true, values: st.map((r) => r.informalidade_oficial_pct) },
        { label: "Conta Própria", shortLabel: "Conta Pr.", color: COLORS.indigo, values: st.map((r) => r.conta_propria_pct) },
        { label: "Desocupação", shortLabel: "Desempr.", color: COLORS.coral, values: st.map((r) => r.desocupacao_pct) },
      ],
    });
  }

  function renderAba1Table(query) {
    const rows = DATA.aba1.serie_anual.slice().reverse().filter((r) => !query || r.periodo.toLowerCase().includes(query.toLowerCase()));
    document.getElementById("a1-table-body").innerHTML = rows
      .map(
        (r) => `
      <tr class="${r.preliminar ? "row-highlight" : ""}">
        <td><strong>${r.periodo}</strong></td><td class="num">${fmt(r.pib_var_pct, 2)}</td>
        <td class="num">${fmt(r.fbkf_pct_pib, 2)}</td><td class="num">${fmt(r.ind_va_pct, 2)}</td>
        <td class="num">${fmt(r.ipca_pct, 2)}</td><td class="num">${fmt(r.juro_real_pct, 2)}</td>
        <td class="num">${fmt(r.juros_nominais_pct_pib, 2)}</td><td class="num">${fmt(r.primario_rtn_pct_pib, 2)}</td>
        <td class="num">${fmt(r.gnd4_pct_pib, 2)}</td><td class="num">${fmt(r.dbgg_pct_pib, 2)}</td>
        <td class="num">${fmt(r.desocupacao_pct, 2)}</td><td class="num">${fmt(r.tfp_base1990, 1)}</td>
      </tr>`
      )
      .join("");
  }

  // ========================================================================
  // 6. ABA 2 — SIMULADOR INTERATIVO (2027–2036 · V6)
  // ========================================================================
  function isCitizenMode() {
    return document.body.dataset.mode !== "aprofundado";
  }

  function schoolShort(key) {
    if (isCitizenMode()) return key === "SFC" ? "Heterodoxa" : "Ortodoxa";
    return key;
  }

  function schoolFull(key) {
    if (isCitizenMode()) return key === "SFC" ? "Visão Heterodoxa (Desenvolvimentista)" : "Visão Ortodoxa (Fiscalista)";
    return key === "SFC" ? "Modelo A — SFC (Pós-Keynesiano)" : "Modelo B — NK (Novo-Keynesiano / BCB)";
  }

  function renderCompareCols(sfcObj, nkObj) {
    return `<div class="kpi-compare-cols">
      <div class="kpi-cmp-col">
        <div class="kpi-cmp-head"><span class="kpi-cmp-dot" style="background:${COLORS.teal}"></span>${schoolShort("SFC")}</div>
        <div class="kpi-cmp-val" style="${sfcObj.color ? `color:${sfcObj.color}` : ""}">${sfcObj.val}</div>
        <div class="kpi-cmp-sub">${sfcObj.sub}</div>
      </div>
      <div class="kpi-cmp-col">
        <div class="kpi-cmp-head"><span class="kpi-cmp-dot" style="background:${COLORS.amber}"></span>${schoolShort("NK")}</div>
        <div class="kpi-cmp-val" style="${nkObj.color ? `color:${nkObj.color}` : ""}">${nkObj.val}</div>
        <div class="kpi-cmp-sub">${nkObj.sub}</div>
      </div>
    </div>`;
  }

  let globalSwitchTab = null;

  const simState = {
    presetId: "lula4_plural",
    basePresetId: "lula4_plural",
    presetCat: "lula4",        // "lula4" | "classicos"
    activePage: "simular",     // "simular" | "equipe" | "debate"
    inputs: Object.assign({}, PRESETS[8].inputs),
    schoolLens: "ambas",
    chartMetric: "dbgg",       // "dbgg" | "pib" | "renda40" | "juros_ipca"
    showEmpiricalAnchor: true,
    fatoMetric: "juro",        // "juro" | "pib" | "dbgg"
    activeProfile: null,       // null | "hetero" | "orto" | "hib"
    customParams: { enabled: false, phi_d: null, lambda_infra: null, k_mult: null },
    lastResult: null,
  };

  function switchSimPage(pageId, scrollToNav) {
    const valid = ["simular", "equipe", "debate"].includes(pageId) ? pageId : "simular";
    simState.activePage = valid;
    document.querySelectorAll("#sim-subnav .sim-subnav-btn").forEach((btn) => {
      const on = btn.dataset.simPage === valid;
      btn.classList.toggle("active", on);
      if (on) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    document.querySelectorAll("#tab-simulador .sim-subpage").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `sim-page-${valid}`);
    });
    if (scrollToNav) {
      const nav = document.getElementById("sim-subnav");
      if (nav) nav.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function setPresetCategory(cat) {
    const valid = cat === "classicos" ? "classicos" : "lula4";
    simState.presetCat = valid;
    document.querySelectorAll("#sim-presets .preset-cat-btn").forEach((btn) => {
      const on = btn.dataset.presetCat === valid;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("#sim-presets .preset-cat-panel").forEach((p) => {
      p.classList.toggle("active", p.dataset.presetPanel === valid);
    });
  }

  function syncDisclosuresForMode() {
    const open = !isCitizenMode();
    document.querySelectorAll("#tab-simulador details.sim-disclosure").forEach((d) => {
      d.open = open;
    });
    const e11Audit = document.getElementById("e11-tech-audit");
    if (e11Audit) e11Audit.open = open;
    const e12Timeline = document.getElementById("e12-timeline-details");
    if (e12Timeline) e12Timeline.open = open;
    document.querySelectorAll("#e11-hyp-grid details.e11-hyp-details").forEach((d) => {
      d.open = open;
    });
    document.querySelectorAll("#e12-studies-grid details.e12-study-bias-details").forEach((d) => {
      d.open = open || e12State.studiesFilter === "autocorrigidos";
    });
  }

  function goToHomeQuiz() {
    const linkHome = document.querySelector('.tabs-bar a.tab-btn[data-tab="tab-inicio"]');
    if (linkHome && linkHome.getAttribute("href") && window.MBC_INITIAL_TAB && window.MBC_INITIAL_TAB !== "tab-inicio") {
      window.location.href = `${linkHome.getAttribute("href")}#eco-quiz-section`;
      return;
    }
    if (typeof globalSwitchTab === "function") {
      globalSwitchTab("tab-inicio", false);
    }
    const q = document.getElementById("sim-quiz-box");
    if (q) setTimeout(() => q.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  function updateLensLabelsForMode() {
    const cit = isCitizenMode();
    const map = cit
      ? {
          SFC: ["Visão Heterodoxa", "Obras, demanda e indústria"],
          NK: ["Visão Ortodoxa", "Dívida, risco e credibilidade"],
          ambas: ["Comparar os 2 Lados", "Heterodoxa vs. Ortodoxa"],
        }
      : {
          SFC: ["Modelo A (SFC)", "Pós-Keynesiano"],
          NK: ["Modelo B (NK)", "Novo-Keynesiano / BCB"],
          ambas: ["Comparar SFC vs. NK", "Ambas as escolas"],
        };
    document.querySelectorAll("#sim-lens-switch .lens-btn").forEach((btn) => {
      const cfg = map[btn.dataset.lens];
      if (!cfg) return;
      const m = btn.querySelector(".lens-main-lbl");
      const s = btn.querySelector(".lens-sub-lbl");
      if (m) m.textContent = cfg[0];
      if (s) s.textContent = cfg[1];
    });
  }

  function setSchoolLens(lens, skipRender) {
    simState.schoolLens = lens;
    document.querySelectorAll("#sim-lens-switch .lens-btn").forEach((btn) => {
      const on = btn.dataset.lens === lens;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    const sel = document.getElementById("sel-escola");
    if (sel && sel.value !== lens) sel.value = lens;
    if (!skipRender) runAndRenderSim();
  }

  function applySimPreset(presetId, scrollTargetId, newLens) {
    const pr = PRESETS.find((x) => x.id === presetId);
    if (!pr) return;
    simState.presetId = pr.id;
    simState.basePresetId = pr.id;
    simState.inputs = Object.assign({}, pr.inputs);
    setPresetCategory(pr.grupo === "lula4" ? "lula4" : "classicos");
    if (simState.activePage !== "simular") switchSimPage("simular", false);
    if (newLens) setSchoolLens(newLens, true);
    syncSlidersFromState();
    updatePresetHighlight();
    runAndRenderSim();
    if (scrollTargetId) {
      const el = document.getElementById(typeof scrollTargetId === "string" ? scrollTargetId : "sim-subnav");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function initAba2() {
    const presetWrap = document.getElementById("sim-presets");
    const classicos = PRESETS.filter((pr) => pr.grupo !== "lula4");
    const lula4 = PRESETS.filter((pr) => pr.grupo === "lula4");
    const renderPresetBtn = (pr) => {
      const isAct = pr.id === simState.presetId;
      const chipHtml = pr.impactoChip ? `<span class="preset-impact-chip badge ${pr.impactoBadge || "badge-muted"}">${pr.impactoChip}</span>` : "";
      return `<button type="button" class="preset-btn ${isAct ? "active" : ""}" data-preset="${pr.id}" aria-pressed="${isAct ? "true" : "false"}"><span class="preset-name">${pr.nome}</span>${chipHtml}<span class="preset-desc">${pr.desc}</span></button>`;
    };

    presetWrap.innerHTML = `
      <div class="preset-tabs-bar">
        <div class="preset-cat-pills" role="tablist" aria-label="Categoria de cenários">
          <button type="button" class="preset-cat-btn active" data-preset-cat="lula4" role="tab" aria-selected="true">Equipe Trabuco 2027 (3)</button>
          <button type="button" class="preset-cat-btn" data-preset-cat="classicos" role="tab" aria-selected="false">Cenários Clássicos (6)</button>
        </div>
        <span class="preset-group-sub">Clique em um plano para atualizar os 4 Big Numbers e o gráfico abaixo</span>
      </div>
      <div class="preset-grid preset-grid-lula4 preset-cat-panel active" data-preset-panel="lula4">${lula4.map(renderPresetBtn).join("")}</div>
      <div class="preset-grid preset-cat-panel" data-preset-panel="classicos">${classicos.map(renderPresetBtn).join("")}</div>
    `;

    presetWrap.querySelectorAll(".preset-cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => setPresetCategory(btn.dataset.presetCat));
    });

    presetWrap.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => applySimPreset(btn.dataset.preset, false));
    });

    document.querySelectorAll("#sim-subnav .sim-subnav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.simPage;
        switchSimPage(target, false);
        if (target === "debate") {
          renderEstudo10Scorecard();
          renderEstudo10DumbbellChart();
        }
      });
    });

    document.querySelectorAll("[data-goto-sim-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.gotoSimPage;
        switchSimPage(target, true);
        if (target === "debate") {
          renderEstudo10Scorecard();
          renderEstudo10DumbbellChart();
        }
      });
    });

    const btnScrollHomeQuiz = document.getElementById("btn-scroll-home-quiz");
    if (btnScrollHomeQuiz) {
      btnScrollHomeQuiz.addEventListener("click", () => {
        const q = document.getElementById("sim-quiz-box");
        if (q) q.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    const btnGotoHomeQuiz = document.getElementById("btn-goto-home-quiz");
    if (btnGotoHomeQuiz) btnGotoHomeQuiz.addEventListener("click", goToHomeQuiz);

    const chkAnchor = document.getElementById("chk-sim-anchor");
    if (chkAnchor) {
      chkAnchor.addEventListener("change", () => {
        simState.showEmpiricalAnchor = chkAnchor.checked;
        if (simState.lastResult) renderSimMainChart(simState.lastResult);
      });
    }

    document.querySelectorAll("#fato-chart-metric .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#fato-chart-metric .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        simState.fatoMetric = btn.dataset.metric;
        renderEstudo10DumbbellChart();
      });
    });

    const btnCsvE10 = document.getElementById("btn-csv-e10");
    if (btnCsvE10) {
      btnCsvE10.addEventListener("click", () => {
        const rows = (DATA.estudo10 && DATA.estudo10.comparacao_9presets) || [];
        if (!rows.length) return;
        downloadText("estudo10_ponte_empirica_fiscal_juros_2036.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
      });
    }

    document.querySelectorAll("#sim-lens-switch .lens-btn").forEach((btn) => {
      btn.addEventListener("click", () => setSchoolLens(btn.dataset.lens));
    });

    document.querySelectorAll("#sim-chart-tabs .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#sim-chart-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        simState.chartMetric = btn.dataset.metric;
        if (simState.lastResult) renderSimMainChart(simState.lastResult);
      });
    });

    const bindSlider = (id, key) => {
      const el = document.getElementById(id);
      el.addEventListener("input", () => {
        simState.presetId = "custom";
        simState.inputs[key] = parseFloat(el.value);
        updatePresetHighlight();
        updateSliderLabels();
        runAndRenderSim();
      });
    };
    bindSlider("sl-aperto", "aperto");
    bindSlider("sl-gnd4", "gnd4");
    bindSlider("sl-ptf", "ptf");
    bindSlider("sl-spread", "spread");
    bindSlider("sl-cambio", "cambio");

    document.getElementById("btn-sim-reset").addEventListener("click", () => {
      simState.activeProfile = null;
      resetDeepParams();
      setSchoolLens("ambas", true);
      applySimPreset("lula4_plural", false);
    });

    document.getElementById("sel-escola").addEventListener("change", (e) => {
      setSchoolLens(e.target.value);
    });

    const bindDeepSlider = (id, key) => {
      document.getElementById(id).addEventListener("input", (e) => {
        simState.customParams.enabled = true;
        simState.customParams[key] = parseFloat(e.target.value);
        updateDeepParamLabels();
        runAndRenderSim();
      });
    };
    bindDeepSlider("sl-phi-d", "phi_d");
    bindDeepSlider("sl-lambda-infra", "lambda_infra");
    bindDeepSlider("sl-k-mult", "k_mult");

    document.getElementById("btn-reset-params").addEventListener("click", () => {
      resetDeepParams();
      runAndRenderSim();
    });

    document.getElementById("btn-csv-sim").addEventListener("click", () => {
      if (!simState.lastResult) return;
      const sfc = simState.lastResult.SFC.series;
      const nk = simState.lastResult.NK.series;
      const rows = sfc.map((r, i) => ({
        ano: r.ano, pib_sfc_idx: r.Y, pib_nk_idx: nk[i].Y, dbgg_sfc_pct: r.dbgg, dbgg_nk_pct: nk[i].dbgg,
        juro_real_sfc_pct: r.r, juro_real_nk_pct: nk[i].r, ipca_sfc_pct: r.pi, ipca_nk_pct: nk[i].pi,
        primario_sfc_pct: r.primario, primario_nk_pct: nk[i].primario, custeio_adm_sfc_pct: r.custeio,
        custeio_adm_nk_pct: nk[i].custeio, renda40_sfc_idx: r.renda40, renda40_nk_idx: nk[i].renda40,
        gatilho_sfc: r.gatilho ? "LIGADO" : "DESLIGADO", gatilho_nk: nk[i].gatilho ? "LIGADO" : "DESLIGADO",
      }));
      downloadText(`simulacao_brasil_2027_2036_${simState.presetId}.csv`, toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
    });

    initSimQuiz();
    initEstudo08LulaIV();
    updateLensLabelsForMode();
    syncDisclosuresForMode();
    syncSlidersFromState();
    updateDeepParamLabels();
    runAndRenderSim();
  }

  function formatTeamPt(str) {
    if (!str) return "";
    const reps = [
      ["Secretario-Executivo", "Secretário-Executivo"],
      ["Secretario de Politica Economica", "Secretário de Política Econômica"],
      ["Secretaria de Reformas Economicas", "Secretária de Reformas Econômicas"],
      ["Secretario do Tesouro Nacional", "Secretário do Tesouro Nacional"],
      ["Samuel Pessoa", "Samuel Pessôa"],
      ["Coordenacao macroeconomica", "Coordenação macroeconômica"],
      ["Gestao fiscal operacional", "Gestão fiscal operacional"],
      ["concessoes", "concessões"],
      ["Gestao da divida publica", "Gestão da dívida pública"],
      ["transparencia", "transparência"],
      ["Ancora fiscal", "Âncora fiscal"],
      ["subsidios/renuncias", "subsídios/renúncias"],
      ["revisao de obrigatorias", "revisão de obrigatórias"],
      ["transicao verde", "transição verde"],
      ["protecao da renda", "proteção da renda"],
      ["Implementacao operacional", "Implementação operacional"],
      ["Tributaria", "Tributária"],
    ];
    let out = String(str);
    for (const [a, b] of reps) out = out.replace(a, b);
    return out;
  }

  // ========================================================================
  // ESTUDO 08 — RAIO-X DA NOVA EQUIPE ECONÔMICA LULA IV (2027–2036)
  // ========================================================================
  let e08PilarMetric = "pib";

  function initEstudo08LulaIV() {
    const e08 = DATA.estudo08;
    if (!e08) return;

    const teamEl = document.getElementById("e08-team-strip");
    if (teamEl && e08.meta && Array.isArray(e08.meta.equipe_fazenda_lula_iv)) {
      teamEl.innerHTML = e08.meta.equipe_fazenda_lula_iv
        .map(
          (m) => `
          <div class="lula4-member">
            <span class="lula4-member-role">${formatTeamPt(m.cargo)}</span>
            <span class="lula4-member-name">${formatTeamPt(m.nome)}</span>
            <span class="lula4-member-focus">${formatTeamPt(m.foco)}</span>
          </div>`
        )
        .join("");
    }

    const btnL1 = document.getElementById("btn-e08-load-l1");
    if (btnL1) btnL1.addEventListener("click", () => applySimPreset("lula4_ortodoxa", "sim-subnav"));
    const btnL3 = document.getElementById("btn-e08-load-l3");
    if (btnL3) btnL3.addEventListener("click", () => applySimPreset("lula4_plural", "sim-subnav"));

    document.querySelectorAll("#e08-pilar-metric .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e08-pilar-metric .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e08PilarMetric = btn.dataset.metric;
        renderE08PilaresChart();
      });
    });

    const btnCsv = document.getElementById("btn-csv-e08");
    if (btnCsv) {
      btnCsv.addEventListener("click", () => {
        const rows = e08.resumo_cenarios || [];
        if (!rows.length) return;
        downloadText("estudo08_equipe_lula_iv_2027_2036.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
      });
    }

    renderE08PilaresChart();
    renderE08Horizons();
    renderE08MonteCarloTable();
  }

  function renderE08PilaresChart() {
    const e08 = DATA.estudo08;
    if (!e08 || !Array.isArray(e08.decomposicao_pilares)) return;

    const rows2036 = e08.decomposicao_pilares.filter((r) => r.ano === 2036 && r.passo_ordem >= 1);
    const byKey = (esc, pid) => rows2036.find((r) => r.escola === esc && r.pilar_id === pid);
    const steps = [
      { id: "P1_Fiscal_Credibilidade", label: "Pilar 1: Só Fiscal" },
      { id: "P2_Mais_PTF_Tributaria", label: "+ Pilar 2: PTF/Trib." },
      { id: "P3_Mais_Spread_L1_Completo", label: "+ Pilar 3: Spread" },
      { id: "P4_Convergencia_Plural_L3", label: "Extra Plural (L3)" },
    ];

    const cfgMap = {
      pib: {
        field: "contrib_marg_PIB_pp",
        ySuffix: " p.p.",
        takeaway:
          "<strong>Em uma frase:</strong> Na visão Ortodoxa (NK), PTF (+6,3 p.p.) e Spread (+3,1 p.p.) levam a agenda Samuel Pessôa a <strong>+10,3% de PIB</strong>. Já na visão Heterodoxa (SFC — Kaldor-Verdoorn), austeridade sem obras derruba o retorno da oferta e o PIB empata (+0,5%), só destravando com as obras da Equipe Plural (<strong>+5,9 p.p. extras</strong>).",
      },
      renda40: {
        field: "contrib_marg_Renda40_pp",
        ySuffix: " p.p.",
        takeaway:
          "<strong>Em uma frase:</strong> Na visão Ortodoxa (NK), PTF e crédito elevam a renda dos 40% mais pobres em <strong>+8,7%</strong>. Na visão Heterodoxa (SFC), o aperto fiscal sem obras corta a renda da base (-3,1% mesmo no pacote completo) — que só vira positiva (+4,9%) com o eixo social/obras da Equipe Plural (+8,1 p.p.).",
      },
      dbgg: {
        field: "contrib_marg_DBGG_pp",
        ySuffix: " p.p.",
        takeaway:
          "<strong>Em uma frase:</strong> Na visão Ortodoxa (NK), o ajuste fiscal + reformas derrubam a dívida a <strong>83,8%</strong> (-103,7 p.p. vs. Inércia), e as obras extras de L3 adicionam +10,8 p.p. Na visão Heterodoxa (SFC), o extra de obras de L3 faz o PIB crescer mais rápido e <strong>ajuda a baixar a dívida em -9,2 p.p.</strong> (110,1% → 100,9%).",
      },
    };
    const cfg = cfgMap[e08PilarMetric] || cfgMap.pib;
    const takeEl = document.getElementById("e08-pilar-takeaway");
    if (takeEl) takeEl.innerHTML = cfg.takeaway;

    const sfcVals = steps.map((st) => {
      const row = byKey("SFC", st.id);
      return row ? row[cfg.field] : 0;
    });
    const nkVals = steps.map((st) => {
      const row = byKey("NK", st.id);
      return row ? row[cfg.field] : 0;
    });

    const series = [
      { label: "Visão Heterodoxa (SFC)", color: COLORS.teal, values: sfcVals },
      { label: "Visão Ortodoxa (NK)", color: COLORS.amber, values: nkVals },
    ];
    renderLegend("legend-e08-pilares", series);
    renderGroupedBarChart("chart-e08-pilares", {
      width: 680,
      height: 256,
      labels: steps.map((s) => s.label),
      ySuffix: cfg.ySuffix,
      ariaLabel: "Decomposição dos pilares da agenda Samuel Pessôa e diferencial da Equipe Plural em 2036",
      series,
    });
  }

  function renderE08Horizons() {
    const wrap = document.getElementById("e08-horizons-grid");
    const e08 = DATA.estudo08;
    if (!wrap || !e08 || !Array.isArray(e08.resumo_cenarios)) return;

    const cards = [
      {
        cid: "L1_Ortodoxa_Pessoa",
        presetId: "lula4_ortodoxa",
        cls: "scen-amber",
        badge: "badge-amber",
        badgeTxt: "L1 · Agenda Liberal-Ortodoxa",
        title: "Agenda Pura Estilo Samuel Pessôa",
        desc: "Fiscal pleno (100%) + PTF/Tributária (+0,70) + Spread (-4,5 p.p.) + Obras 0,60% (PPPs).",
        foot: "Divisão forte: NK OFF 2031 (+10,3%) vs. SFC (+0,5%, -3,1% base)",
      },
      {
        cid: "L2_Ortodoxa_Travada",
        presetId: "lula4_travada",
        cls: "scen-coral",
        badge: "badge-coral",
        badgeTxt: "L2 · Teste de Estresse",
        title: "Ortodoxa Travada no Congresso",
        desc: "Só passa aperto parcial (65%) sem reformas micro (PTF +0,10) e com obras em 0,48% PIB.",
        foot: "Asfixia 0,33% PIB em 100% dos sorteios",
      },
      {
        cid: "L3_Plural_Lula_IV",
        presetId: "lula4_plural",
        cls: "scen-emerald",
        badge: "badge-emerald",
        badgeTxt: "L3 · Equipe Anunciada 23/12",
        title: "Equipe Plural Lula IV (Convergência)",
        desc: "Fiscal (95%) + PTF (+0,65) + Obras/Verde (1,05%) + Spread (-5,5 p.p.) + Câmbio (+2%).",
        foot: "Ambas positivas (+6,3% a +10,9% PIB) · NK OFF 2033",
      },
    ];

    const findRow = (cid, esc, ano) =>
      e08.resumo_cenarios.find((r) => r.cenario_id === cid && r.escola === esc && r.ano === ano);

    const horizons = [
      { ano: 2029, label: "Curto Prazo (2029 · Ano 3)" },
      { ano: 2030, label: "Fim Lula IV (2030 · Ano 4)" },
      { ano: 2036, label: "Longo Prazo (2036 · Ano 10)" },
    ];

    wrap.innerHTML = cards
      .map((c) => {
        const rowsHtml = horizons
          .map((h) => {
            const sfc = findRow(c.cid, "SFC", h.ano);
            const nk = findRow(c.cid, "NK", h.ano);
            if (!sfc || !nk) return "";
            const pibColor = sfc.dPIB_vs_L0_pct >= 0 && nk.dPIB_vs_L0_pct >= 0 ? COLORS.emerald : sfc.dPIB_vs_L0_pct < 0 && nk.dPIB_vs_L0_pct < 0 ? COLORS.coral : COLORS.amber;
            const r40Color = sfc.dRenda40_vs_L0_pct >= 0 && nk.dRenda40_vs_L0_pct >= 0 ? COLORS.emerald : sfc.dRenda40_vs_L0_pct < 0 && nk.dRenda40_vs_L0_pct < 0 ? COLORS.coral : COLORS.amber;
            return `
              <div class="lula4-h-row">
                <div class="lula4-h-label">
                  <span>${h.label}</span>
                  <span>SFC | NK</span>
                </div>
                <div class="lula4-h-metrics">
                  <div class="lula4-h-m"><span>&Delta;PIB</span><strong style="color:${pibColor}">${fmtSigned(sfc.dPIB_vs_L0_pct, 1, "%")} | ${fmtSigned(nk.dPIB_vs_L0_pct, 1, "%")}</strong></div>
                  <div class="lula4-h-m"><span>DBGG</span><strong>${fmt(sfc.dbgg_pct_pib, 1)}% | ${fmt(nk.dbgg_pct_pib, 1)}%</strong></div>
                  <div class="lula4-h-m"><span>Renda 40%</span><strong style="color:${r40Color}">${fmtSigned(sfc.dRenda40_vs_L0_pct, 1, "%")} | ${fmtSigned(nk.dRenda40_vs_L0_pct, 1, "%")}</strong></div>
                  <div class="lula4-h-m"><span>Juro Real</span><strong>${fmt(sfc.juro_real_pct, 1)}% | ${fmt(nk.juro_real_pct, 1)}%</strong></div>
                </div>
              </div>`;
          })
          .join("");

        return `
          <div class="lula4-scen-card ${c.cls}">
            <div class="lula4-scen-top">
              <span class="badge ${c.badge}" style="align-self:flex-start">${c.badgeTxt}</span>
              <h5 class="lula4-scen-title">${c.title}</h5>
              <p class="lula4-scen-desc">${c.desc}</p>
            </div>
            <div class="lula4-timeline">${rowsHtml}</div>
            <div class="lula4-scen-foot">
              <span style="font-size:.71rem;color:var(--muted);font-weight:600">${c.foot}</span>
              <button type="button" class="btn btn-sm btn-primary" data-e08-preset="${c.presetId}">Simular acima ↑</button>
            </div>
          </div>`;
      })
      .join("");

    wrap.querySelectorAll("[data-e08-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applySimPreset(btn.dataset.e08Preset, "sim-subnav"));
    });
  }

  function renderE08MonteCarloTable() {
    const tbody = document.getElementById("e08-mc-table-body");
    const e08 = DATA.estudo08;
    if (!tbody || !e08 || !Array.isArray(e08.sensibilidade_mc)) return;

    const shortName = {
      L0_Inercia: "L0 · Inércia (LC 200)",
      L1_Ortodoxa_Pessoa: "L1 · Agenda Samuel Pessôa",
      L2_Ortodoxa_Travada: "L2 · Ortodoxa Travada",
      L3_Plural_Lula_IV: "L3 · Equipe Plural Lula IV",
    };

    tbody.innerHTML = e08.sensibilidade_mc
      .map((r) => {
        const escBadge = r.escola === "SFC" ? `<span class="badge badge-teal">SFC</span>` : `<span class="badge badge-amber">NK</span>`;
        const asfixiaColor = r.prob_asfixia_2036_pct >= 80 ? COLORS.coral : r.prob_asfixia_2036_pct === 0 ? COLORS.emerald : COLORS.amber;
        return `
          <tr>
            <td><strong>${shortName[r.cenario_id] || r.cenario_nome}</strong></td>
            <td>${escBadge}</td>
            <td class="num">${fmtSigned(r.dPIB_2036_p50, 1, "%")} <span style="color:var(--muted);font-size:.73rem">[${fmtSigned(r.dPIB_2036_p05, 1)} a ${fmtSigned(r.dPIB_2036_p95, 1)}]</span></td>
            <td class="num">${fmt(r.dbgg_2036_p50, 1)}% <span style="color:var(--muted);font-size:.73rem">[${fmt(r.dbgg_2036_p05, 1)}–${fmt(r.dbgg_2036_p95, 1)}]</span></td>
            <td class="num"><strong>${fmt(r.prob_dbgg_2036_lt100_pct, 1)}%</strong></td>
            <td class="num">${fmt(r.prob_pib_2036_gt_L0_pct, 1)}%</td>
            <td class="num">${fmt(r.prob_gatilho_off_pct, 1)}%</td>
            <td class="num" style="color:${asfixiaColor};font-weight:700">${fmt(r.prob_asfixia_2036_pct, 1)}%</td>
          </tr>`;
      })
      .join("");
  }

  function resetDeepParams() {
    simState.customParams = { enabled: false, phi_d: null, lambda_infra: null, k_mult: null };
    document.getElementById("sl-phi-d").value = "0.10";
    document.getElementById("sl-lambda-infra").value = "0.11";
    document.getElementById("sl-k-mult").value = "1.15";
    updateDeepParamLabels();
  }

  function updatePresetHighlight() {
    document.querySelectorAll("#sim-presets .preset-btn").forEach((b) => {
      const on = b.dataset.preset === simState.presetId;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function syncSlidersFromState() {
    document.getElementById("sl-aperto").value = simState.inputs.aperto;
    document.getElementById("sl-gnd4").value = simState.inputs.gnd4;
    document.getElementById("sl-ptf").value = simState.inputs.ptf;
    document.getElementById("sl-spread").value = simState.inputs.spread;
    document.getElementById("sl-cambio").value = simState.inputs.cambio;
    updateSliderLabels();
  }

  function updateSliderLabels() {
    const inp = simState.inputs;
    document.getElementById("val-aperto").textContent = `${fmt(inp.aperto, 0)}%`;
    document.getElementById("val-gnd4").textContent = `${fmt(inp.gnd4, 2)}% PIB`;
    document.getElementById("val-ptf").textContent = `+${fmt(inp.ptf, 2)} p.p./ano`;
    document.getElementById("val-spread").textContent = `${fmt(inp.spread, 1)} p.p.`;
    document.getElementById("val-cambio").textContent = `${fmtSigned(inp.cambio, 0, "%")}`;
  }

  function updateDeepParamLabels() {
    const cp = simState.customParams;
    document.getElementById("val-phi-d").textContent = cp.enabled && cp.phi_d !== null ? `Fixo: ${fmt(cp.phi_d, 2)}` : "Padrão (0,03 | 0,16)";
    document.getElementById("val-lambda-infra").textContent = cp.enabled && cp.lambda_infra !== null ? `Fixo: ${fmt(cp.lambda_infra, 2)}` : "Padrão (0,14 | 0,08)";
    document.getElementById("val-k-mult").textContent = cp.enabled && cp.k_mult !== null ? `Fixo: ${fmt(cp.k_mult, 2)}` : "Padrão (1,45 | 0,80)";

    const status = document.getElementById("deep-param-status");
    if (cp.enabled) {
      status.className = "callout callout-warn";
      status.innerHTML = "<strong>Sensibilidade ativa:</strong> parâmetro(s) fixados em comum nas duas escolas.";
    } else {
      status.className = "callout callout-info";
      status.innerHTML = "Usando padrões canônicos distintos (SFC vs. NK). Mova um slider para testar convergência.";
    }
  }

  function runAndRenderSim() {
    const res = simulateScenario(simState.inputs, simState.customParams, DATA.baseline_simulador);
    simState.lastResult = res;
    renderSimProfileBanner();
    renderSimActionGuide();
    const diag = computeSimVerdict(res);
    renderSimVerdictStrip(diag);
    renderSimKPIs(res);
    renderSimMainChart(res);
    renderSimRealityCard(res);
    renderSimConclusion(res, diag);
    renderSimTwoSides(res);
    renderEstudo10Scorecard();
    renderEstudo10DumbbellChart();
    renderEstudo10Table();
    renderSimTable(res);
  }

  function renderSimProfileBanner() {
    const el = document.getElementById("sim-profile-banner");
    if (!el) return;
    if (!simState.activeProfile) {
      el.style.display = "none";
      el.innerHTML = "";
      return;
    }

    const pr = PRESETS.find((p) => p.id === simState.basePresetId) || PRESETS[1];
    const planLabel = simState.presetId === "custom" ? `Plano Personalizado (${pr.nome})` : pr.nome;
    const lens = simState.schoolLens;
    const profMeta = {
      hetero: { nome: "Desenvolvimentista / Heterodoxo", ownLens: "SFC", oppLens: "NK", oppLensName: "Ortodoxa", oppPreset: "suecia_canada", oppPresetName: "Suécia/Canadá" },
      orto: { nome: "Ortodoxo / Fiscalista", ownLens: "NK", oppLens: "SFC", oppLensName: "Heterodoxa", oppPreset: "desenvolvimentista", oppPresetName: "Impulso Desenvolvimentista" },
      hib: { nome: "Pragmático / Híbrido", ownLens: "ambas", oppLens: "NK", oppLensName: "Ortodoxa", oppPreset: "ec143_asfixia", oppPresetName: "EC 143 Parcial (40%)" },
    };
    const pm = profMeta[simState.activeProfile] || profMeta.hib;
    const isContradictory = pm.ownLens !== "ambas" && lens === pm.oppLens;

    let msg = "";
    let btns = "";
    if (isContradictory) {
      el.className = "profile-banner contradictory";
      msg = `<strong>Contraditório ativo:</strong> você está testando <strong>${planLabel}</strong> agora julgado pela <strong>Visão ${pm.oppLensName}</strong> (oposta ao seu perfil ${pm.nome}) — repare como juros, inflação e dívida reagem!`;
      btns = `
        <button type="button" class="btn btn-sm" data-pb-lens="${pm.ownLens}">Voltar à minha lente (${schoolShort(pm.ownLens)})</button>
        <button type="button" class="btn btn-sm" data-pb-lens="ambas">Comparar os 2 lados</button>
      `;
    } else {
      el.className = "profile-banner";
      const lensTxt = lens === "ambas" ? "comparando as 2 visões lado a lado" : `sob a <strong>${schoolFull(lens)}</strong>`;
      msg = `<strong>Seu perfil: ${pm.nome}</strong> · Você está vendo <strong>${planLabel}</strong> ${lensTxt}.`;
      btns = `
        ${pm.ownLens !== "ambas" ? `<button type="button" class="btn btn-sm" data-pb-lens="${pm.oppLens}">Ver pela visão oposta (${pm.oppLensName})</button>` : ""}
        ${lens !== "ambas" ? `<button type="button" class="btn btn-sm" data-pb-lens="ambas">Comparar os 2 lados</button>` : ""}
        <button type="button" class="btn btn-sm" data-pb-preset="${pm.oppPreset}">Testar plano oposto (${pm.oppPresetName})</button>
      `;
    }

    el.style.display = "flex";
    el.innerHTML = `
      <div class="profile-banner-txt">${msg}</div>
      <div class="profile-banner-actions">
        ${btns}
        <button type="button" class="btn btn-sm" data-pb-quiz="1">Refazer teste (Resumo) ↩</button>
        <button type="button" class="btn btn-sm" data-pb-dismiss="1" aria-label="Fechar faixa de perfil">&times;</button>
      </div>
    `;

    el.querySelectorAll("[data-pb-lens]").forEach((b) => b.addEventListener("click", () => setSchoolLens(b.dataset.pbLens)));
    el.querySelectorAll("[data-pb-preset]").forEach((b) => b.addEventListener("click", () => applySimPreset(b.dataset.pbPreset, false)));
    const pbQuiz = el.querySelector("[data-pb-quiz]");
    if (pbQuiz) pbQuiz.addEventListener("click", goToHomeQuiz);
    const dis = el.querySelector("[data-pb-dismiss]");
    if (dis) dis.addEventListener("click", () => { simState.activeProfile = null; renderSimProfileBanner(); });
  }

  function renderSimActionGuide() {
    const basePr = PRESETS.find((p) => p.id === simState.basePresetId) || PRESETS[1];
    const isCustom = simState.presetId === "custom";
    const inp = simState.inputs;
    const changes = [];
    if (isCustom) {
      if (Math.abs(inp.aperto - basePr.inputs.aperto) > 0.01) changes.push(`Fiscal: ${fmt(basePr.inputs.aperto, 0)}% → ${fmt(inp.aperto, 0)}%`);
      if (Math.abs(inp.gnd4 - basePr.inputs.gnd4) > 0.005) changes.push(`Obras: ${fmt(basePr.inputs.gnd4, 2)}% → ${fmt(inp.gnd4, 2)}%`);
      if (Math.abs(inp.ptf - basePr.inputs.ptf) > 0.005) changes.push(`Produtividade: +${fmt(basePr.inputs.ptf, 2)} → +${fmt(inp.ptf, 2)} p.p.`);
      if (Math.abs(inp.spread - basePr.inputs.spread) > 0.01) changes.push(`Spread: ${fmt(basePr.inputs.spread, 1)} → ${fmt(inp.spread, 1)} p.p.`);
      if (Math.abs(inp.cambio - basePr.inputs.cambio) > 0.01) changes.push(`Câmbio: ${fmtSigned(basePr.inputs.cambio, 0, "%")} → ${fmtSigned(inp.cambio, 0, "%")}`);
    }

    const titleTxt = isCustom ? `Plano Personalizado (a partir de: ${basePr.nome})` : basePr.nome;
    const statusBadge = isCustom
      ? `<span class="badge badge-indigo">Personalizado pelo Cidadão</span>`
      : `<span class="badge ${basePr.correnteBadge}">${basePr.corrente}</span>`;
    const customBar = isCustom && changes.length
      ? `<div class="action-custom-chips"><strong>Controles alterados:</strong> ${changes.map((c) => `<span class="badge badge-muted">${c}</span>`).join("")}</div>`
      : "";

    document.getElementById("sim-action-guide").innerHTML = `
      <div class="action-guide-head">
        <h4 class="action-guide-title">${titleTxt}</h4>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap">${statusBadge}${isCustom ? `<span class="badge ${basePr.correnteBadge}">Base: ${basePr.corrente}</span>` : ""}</div>
      </div>
      <div class="action-guide-cols">
        <div class="action-guide-col">
          <h5 style="color:${COLORS.teal}">O que esse plano faz na prática</h5>
          <p>${basePr.naPratica}</p>
        </div>
        <div class="action-guide-col">
          <h5 style="color:${COLORS.emerald}">Aposta principal</h5>
          <p>${basePr.aposta}</p>
        </div>
        <div class="action-guide-col">
          <h5 style="color:${COLORS.coral}">Maior risco</h5>
          <p>${basePr.risco}</p>
        </div>
      </div>
      ${customBar}
    `;
  }

  function computeSimVerdict(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const inp = res.inputs;
    const lens = simState.schoolLens;
    const activeObj = lens === "NK" ? nk : sfc;
    const avgPib = (sfc.dPIB_vs_base_pct + nk.dPIB_vs_base_pct) / 2;
    const avgR40 = (sfc.dRenda40_vs_base_pct + nk.dRenda40_vs_base_pct) / 2;
    const diffDbgg = Math.abs(sfc.final.dbgg - nk.final.dbgg);
    const diffPib = Math.abs(sfc.dPIB_vs_base_pct - nk.dPIB_vs_base_pct);
    const asfixiaReal = lens === "ambas" ? (sfc.asfixiaReal || nk.asfixiaReal) : activeObj.asfixiaReal;
    const custShow = lens === "ambas" ? Math.min(sfc.final.custeio, nk.final.custeio) : activeObj.final.custeio;

    let badgeTxt = "";
    let badgeCls = "badge-teal";
    let toneCls = "";
    let verdict = "";
    let nextTip = "";

    const nkMuchBetter = (nk.dPIB_vs_base_pct - sfc.dPIB_vs_base_pct) >= 3.5 && nk.dPIB_vs_base_pct >= 5.0 && (sfc.dPIB_vs_base_pct < 2.5 || sfc.dRenda40_vs_base_pct < 0);
    const sfcMuchBetter = !sfc.asfixiaReal && (nk.final.dbgg - sfc.final.dbgg >= 24 || (sfc.dPIB_vs_base_pct - nk.dPIB_vs_base_pct) >= 2.8);
    const bothGrowWithTriggerAlert = asfixiaReal && inp.aperto >= 75 && sfc.dPIB_vs_base_pct >= 4.0 && nk.dPIB_vs_base_pct >= 4.0 && sfc.dRenda40_vs_base_pct >= 2.0 && nk.dRenda40_vs_base_pct >= 2.0;

    if (asfixiaReal && inp.aperto < 75) {
      badgeTxt = "Risco de Asfixia de Serviços";
      badgeCls = "badge-coral";
      toneCls = "tone-danger";
      verdict = `Com o Congresso barrando o corte de renúncias, o gatilho da EC 143 comprime o custeio a ${fmt(custShow, 2)}% PIB sem estabilizar a dívida.`;
      nextTip = `Suba <strong>1. Aperto fiscal (entrega de renúncias)</strong> para <strong>90%–100%</strong> e adicione <strong>3. Produtividade</strong> para substituir o corte linear de serviços por corte de privilégios e crescimento.`;
    } else if (nkMuchBetter) {
      if (lens === "NK") {
        badgeTxt = "Crescimento via Credibilidade (Visão Ortodoxa)";
        badgeCls = "badge-emerald";
        toneCls = "tone-ok";
        verdict = `Na visão ${schoolShort("NK")}, o choque fiscal derruba juros (${fmt(nk.final.r, 1)}%) e dívida (${fmt(nk.final.dbgg, 1)}%), e reformas de produtividade/crédito puxam o PIB (${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}) e a renda dos 40% (${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")}). Clique em "Comparar os 2 Lados" para ver a crítica heterodoxa.`;
      } else if (lens === "SFC") {
        badgeTxt = "Austeridade Freia Demanda e Renda (Visão Heterodoxa)";
        badgeCls = "badge-coral";
        toneCls = "tone-danger";
        verdict = `Na visão ${schoolShort("SFC")} (Kaldor-Verdoorn), austeridade severa com obras baixas reduz o retorno das reformas de oferta (PIB ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}), mantém juro em ${fmt(sfc.final.r, 1)}%, comprime o custeio (${fmt(sfc.final.custeio, 2)}% PIB) e derruba a renda dos 40% (${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}).`;
      } else {
        badgeTxt = "Resultado Dividido Entre Escolas";
        badgeCls = "badge-indigo";
        toneCls = "tone-indigo";
        verdict = `Forte disputa de premissas: a ${schoolShort("NK")} projeta PIB ${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}, juro de ${fmt(nk.final.r, 1)}% e dívida em ${fmt(nk.final.dbgg, 1)}%, enquanto a ${schoolShort("SFC")} vê freio de demanda (PIB ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}), perda na renda dos 40% (${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}) e custeio comprimido (${fmt(sfc.final.custeio, 2)}%).`;
      }
      nextTip = `Para testar convergência entre as duas escolas, combine a disciplina fiscal com <strong>2. Obras Estruturantes (1,05%–1,25% PIB)</strong> e <strong>4. Queda do Spread (-5,5 a -6,0 p.p.)</strong> — veja como a visão Heterodoxa também passa a projetar crescimento forte!`;
    } else if (bothGrowWithTriggerAlert) {
      if (lens === "NK" && !nk.asfixiaReal) {
        badgeTxt = "Crescimento Forte e Gatilho Desligado (Ortodoxa)";
        badgeCls = "badge-emerald";
        toneCls = "tone-ok";
        verdict = `Na visão ${schoolShort("NK")}, o plano entrega PIB ${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}, renda dos 40% ${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")} e desliga o gatilho (${nk.anoDesligouGatilho || "2033"}), com dívida em ${fmt(nk.final.dbgg, 1)}% PIB.`;
      } else if (lens === "SFC") {
        badgeTxt = "Crescimento Positivo com Trava EC 143 Ativa";
        badgeCls = "badge-amber";
        toneCls = "tone-warn";
        verdict = `Na visão ${schoolShort("SFC")}, as obras e o spread destravam o crescimento (PIB ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}, renda dos 40% ${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}), mas a DBGG (${fmt(sfc.final.dbgg, 1)}%) ainda mantém o gatilho da EC 143 comprimindo o custeio em ${fmt(sfc.final.custeio, 2)}% PIB.`;
      } else {
        badgeTxt = "Crescimento nas Duas Escolas (Alerta de Gatilho)";
        badgeCls = "badge-indigo";
        toneCls = "tone-indigo";
        verdict = `As duas escolas projetam crescimento robusto (PIB ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")} a ${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")} e renda dos 40% ${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")} a ${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")}). A atenção está no financiamento: a visão Ortodoxa desliga o gatilho (${nk.anoDesligouGatilho || "2033"}), mas a Heterodoxa ainda mantém custeio comprimido (${fmt(sfc.final.custeio, 2)}% PIB).`;
      }
      nextTip = `Para desligar o gatilho nas duas escolas sem comprimir serviços, suba <strong>1. Aperto fiscal (corte de renúncias)</strong> para <strong>100%</strong>, <strong>2. Obras</strong> para <strong>1,25%</strong> e <strong>3. Produtividade</strong> para <strong>+0,85 p.p.</strong> (como no Pacto Híbrido).`;
    } else if (asfixiaReal && inp.aperto >= 75) {
      badgeTxt = "Gatilho EC 143 Travado";
      badgeCls = "badge-amber";
      toneCls = "tone-warn";
      verdict = lens === "SFC"
        ? `Na visão ${schoolShort("SFC")}, o corte fiscal sem recomposição de obras freia a atividade e mantém o custeio comprimido em ${fmt(sfc.final.custeio, 2)}% PIB.`
        : lens === "NK"
        ? `Na visão ${schoolShort("NK")}, o ajuste fiscal derruba juros (${fmt(nk.final.r, 1)}%), mas sem produtividade o gatilho segue ligado até 2036.`
        : `O corte fiscal sozinho alivia a dívida, mas sem produtividade e queda de spread o gatilho da EC 143 segue ligado até 2036 (custeio em ${fmt(custShow, 2)}% PIB).`;
      nextTip = `Mantenha a entrega fiscal, mas eleve <strong>2. Obras Estruturantes (1,05%–1,25%)</strong>, <strong>3. Produtividade (+0,75 p.p./ano)</strong> e <strong>4. Queda do Spread (-5,5 p.p.)</strong>: veja a dívida estabilizar e o gatilho desligar nas duas escolas.`;
    } else if (sfcMuchBetter) {
      if (lens === "SFC") {
        badgeTxt = "Expansão Forte na Visão Heterodoxa";
        badgeCls = "badge-teal";
        toneCls = "tone-ok";
        verdict = `Obras e crédito puxam o PIB (${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}) e a renda dos 40% (${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}) com serviços preservados (${fmt(sfc.final.custeio, 2)}% PIB). Clique em "Comparar os 2 Lados" para ver o alerta ortodoxo.`;
      } else if (lens === "NK") {
        badgeTxt = "Risco de Juros e Dívida na Visão Ortodoxa";
        badgeCls = "badge-coral";
        toneCls = "tone-danger";
        verdict = `Sem âncora fiscal, o prêmio de risco mantém o juro real em ${fmt(nk.final.r, 1)}%, eleva a inflação (${fmt(nk.final.pi, 1)}%) e empurra a dívida para ${fmt(nk.final.dbgg, 1)}% do PIB.`;
      } else {
        badgeTxt = "Resultado Dividido Entre Escolas";
        badgeCls = "badge-indigo";
        toneCls = "tone-indigo";
        verdict = `Forte disputa de premissas: a ${schoolShort("SFC")} projeta ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")} de PIB com serviços protegidos (${fmt(sfc.final.custeio, 2)}%), enquanto a ${schoolShort("NK")} alerta para dívida em ${fmt(nk.final.dbgg, 1)}%, juro de ${fmt(nk.final.r, 1)}% e IPCA de ${fmt(nk.final.pi, 1)}%.`;
      }
      nextTip = `Teste elevar <strong>3. Produtividade (+0,75 p.p./ano)</strong> ou financiar parte das obras cortando <strong>renúncias fiscais (controle 1)</strong> — veja como isso reduz o risco de juros/dívida até sob a visão Ortodoxa sem abrir mão das obras!`;
    } else if (!asfixiaReal && avgPib >= 4.0 && avgR40 >= 3.0 && nk.final.dbgg <= 112 && sfc.final.dbgg <= 112) {
      badgeTxt = "Convergência Sustentável";
      badgeCls = "badge-emerald";
      toneCls = "tone-ok";
      verdict = lens === "ambas"
        ? `Funciona sob as duas teorias: o PIB cresce forte (+${fmt(avgPib, 1)}%), a renda dos 40% sobe, a dívida estabiliza e a máquina pública se mantém operacional.`
        : `Na visão ${schoolShort(lens)}, PIB sobe ${fmtSigned(activeObj.dPIB_vs_base_pct, 1, "%")} e a dívida recua para ${fmt(activeObj.final.dbgg, 1)}% PIB — e a outra escola também concorda com a trajetória sustentável.`;
      nextTip = `Plano robusto! Para testar os limites de risco, ative o <strong>Modo Técnico</strong> no topo da página e ajuste o prêmio de risco fiscal (&phi;<sub>d</sub>) ou o multiplicador (k).`;
    } else if (!asfixiaReal && (nk.final.dbgg > 115 || sfc.final.dbgg > 115) && avgPib < 2.0) {
      badgeTxt = "Estagnação com Dívida Crescente";
      badgeCls = "badge-amber";
      toneCls = "tone-warn";
      verdict = lens === "ambas"
        ? `No piloto automático, os serviços seguem em ${fmt(custShow, 2)}% PIB (sem gatilho EC 143), mas juros altos fazem a dívida escalar para ${fmt(sfc.final.dbgg, 1)}%–${fmt(nk.final.dbgg, 1)}% até 2036.`
        : `Na visão ${schoolShort(lens)}, manter o piloto automático leva a dívida para ${fmt(activeObj.final.dbgg, 1)}% PIB sem acelerar a renda da população.`;
      nextTip = `Escolha um dos planos prontos acima — ou combine <strong>3. Produtividade (+0,60 p.p.)</strong>, <strong>4. Queda do Spread (-4 p.p.)</strong> e uma estratégia fiscal para sair da inércia.`;
    } else {
      badgeTxt = "Avanço Moderado";
      badgeCls = "badge-teal";
      toneCls = "";
      verdict = lens === "ambas"
        ? `Melhora frente à Inércia (PIB ${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")} | ${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}) sem sufocar serviços públicos, mas ainda há margem para ganhar produtividade e crédito.`
        : `Na visão ${schoolShort(lens)}, entrega PIB ${fmtSigned(activeObj.dPIB_vs_base_pct, 1, "%")} e dívida em ${fmt(activeObj.final.dbgg, 1)}% PIB, com espaço para avançar mais em produtividade.`;
      if (inp.ptf < 0.45) {
        nextTip = `Experimente elevar <strong>3. Agenda de Produtividade</strong> para <strong>+0,75 p.p./ano</strong>: observe como o crescimento acelera sem pressionar inflação ou dívida.`;
      } else if (inp.spread > -3.0) {
        nextTip = `Experimente reduzir <strong>4. Spread Bancário</strong> para <strong>-5,0 p.p.</strong>: veja o investimento privado e a indústria reagirem nas duas escolas.`;
      } else {
        nextTip = `Teste elevar <strong>2. Obras Públicas (GND 4)</strong> para <strong>1,15%–1,25% PIB</strong> e compare o resultado entre as duas lentes econômicas.`;
      }
    }

    return { badgeTxt, badgeCls, toneCls, verdict, nextTip, asfixiaReal, custShow };
  }

  function renderSimVerdictStrip(diag) {
    const el = document.getElementById("sim-verdict-strip");
    if (!el) return;
    el.className = `verdict-strip ${diag.toneCls}`;
    el.innerHTML = `
      <div class="verdict-strip-main">
        <span class="badge ${diag.badgeCls}">${diag.badgeTxt}</span>
        <p class="verdict-strip-text">${diag.verdict}</p>
      </div>
      <button type="button" class="verdict-strip-link" data-scroll-conclusion="1">Ver detalhes no bolso ↓</button>
    `;
    const btn = el.querySelector("[data-scroll-conclusion]");
    if (btn) {
      btn.addEventListener("click", () => {
        const det = document.getElementById("sim-details-bolso");
        if (det) {
          det.open = true;
          det.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }
  }

  function renderSimKPIs(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const lens = simState.schoolLens;
    const cit = isCitizenMode();
    const decJ = cit ? 1 : 2;
    const primary = lens === "NK" ? nk : sfc;
    const lensCardCls = lens === "SFC" ? "lens-sfc" : lens === "NK" ? "lens-nk" : "";

    const kpiPib = document.getElementById("kpi-pib");
    kpiPib.className = `kpi-card deep-only ${lensCardCls}`;
    kpiPib.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Crescimento do PIB (2036)" : "PIB 2036 vs. Inércia"}</span><span class="badge badge-teal">2026=100</span></div>
      ${
        lens === "ambas"
          ? renderCompareCols(
              { val: fmtSigned(sfc.dPIB_vs_base_pct, 1, "%"), sub: `Índ. ${fmt(sfc.final.Y, 1)}`, color: sfc.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral },
              { val: fmtSigned(nk.dPIB_vs_base_pct, 1, "%"), sub: `Índ. ${fmt(nk.final.Y, 1)}`, color: nk.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral }
            )
          : `<div class="kpi-main" style="color:${primary.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(primary.dPIB_vs_base_pct, 1, "%")}</div>
             <div class="kpi-delta">Índice ${fmt(primary.final.Y, 1)} (${schoolShort(lens)} · vs. Inércia)</div>`
      }`;

    const nkOff = !nk.final.gatilho;
    const sfcOff = !sfc.final.gatilho;
    const bothOff = nkOff && sfcOff;
    let gatBadge = "";
    let dbggOkCls = "";
    if (!sfc.ec143_ativo) {
      gatBadge = `<span class="badge badge-muted">${cit ? "Sem trava EC 143" : "Sem EC 143"}</span>`;
    } else if (lens === "ambas") {
      if (bothOff) {
        const anosTxt = nk.anoDesligouGatilho === sfc.anoDesligouGatilho ? `${nk.anoDesligouGatilho}` : `${sfc.anoDesligouGatilho}/${nk.anoDesligouGatilho}`;
        gatBadge = `<span class="badge badge-emerald">${cit ? "Trava OFF" : "Gatilho OFF"} (${anosTxt})</span>`;
        dbggOkCls = "alert-ok";
      } else if (nkOff) {
        gatBadge = `<span class="badge badge-amber">${cit ? "OFF só Ortodoxa" : "OFF só NK"} (${nk.anoDesligouGatilho})</span>`;
      } else if (sfcOff) {
        gatBadge = `<span class="badge badge-teal">${cit ? "OFF só Heterodoxa" : "OFF só SFC"} (${sfc.anoDesligouGatilho})</span>`;
      } else {
        gatBadge = `<span class="badge badge-coral">${cit ? "Trava ATIVA" : "Gatilho LIGADO"}</span>`;
      }
    } else {
      const primOff = !primary.final.gatilho;
      gatBadge = primOff
        ? `<span class="badge badge-emerald">${cit ? "Trava OFF" : "Gatilho OFF"} (${primary.anoDesligouGatilho})</span>`
        : `<span class="badge badge-coral">${cit ? "Trava ATIVA" : "Gatilho LIGADO"}</span>`;
      if (primOff) dbggOkCls = "alert-ok";
    }
    const kpiDbgg = document.getElementById("kpi-dbgg");
    kpiDbgg.className = `kpi-card ${lensCardCls} ${dbggOkCls}`;
    kpiDbgg.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Dívida Pública (2036)" : "DBGG 2036 (% PIB)"}</span>${gatBadge}</div>
      ${
        lens === "ambas"
          ? renderCompareCols(
              { val: `${fmt(sfc.final.dbgg, 1)}%`, sub: `${fmtSigned(sfc.dDBGG_vs_base_pp, 1)} p.p. vs Inércia`, color: sfc.dDBGG_vs_base_pp <= 0 ? COLORS.emerald : COLORS.coral },
              { val: `${fmt(nk.final.dbgg, 1)}%`, sub: `${fmtSigned(nk.dDBGG_vs_base_pp, 1)} p.p. vs Inércia`, color: nk.dDBGG_vs_base_pp <= 0 ? COLORS.emerald : COLORS.coral }
            )
          : `<div class="kpi-main">${fmt(primary.final.dbgg, 1)}% <span style="font-size:.76rem;font-weight:600;color:var(--muted)">PIB</span></div>
             <div class="kpi-delta" style="color:${primary.dDBGG_vs_base_pp <= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(primary.dDBGG_vs_base_pp, 1, " p.p.")} vs. Inércia</div>`
      }`;

    const kpiJuro = document.getElementById("kpi-juro");
    kpiJuro.className = `kpi-card ${lensCardCls}`;
    kpiJuro.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Juro Real (2036)" : "Juro Real & IPCA (2036)"}</span><span class="badge badge-muted">2026: 9,2%</span></div>
      ${
        lens === "ambas"
          ? renderCompareCols(
              { val: `${fmt(sfc.final.r, decJ)}%`, sub: `${cit ? "Inflação" : "IPCA"} ${fmt(sfc.final.pi, 1)}%` },
              { val: `${fmt(nk.final.r, decJ)}%`, sub: `${cit ? "Inflação" : "IPCA"} ${fmt(nk.final.pi, 1)}%`, color: nk.final.r >= 9.0 ? COLORS.coral : COLORS.ink }
            )
          : `<div class="kpi-main">${fmt(primary.final.r, decJ)}% <span style="font-size:.76rem;font-weight:600;color:var(--muted)">a.a.</span></div>
             <div class="kpi-delta">${cit ? "Inflação anual (IPCA)" : "IPCA 2036"}: <strong>${fmt(primary.final.pi, 1)}%</strong></div>`
      }`;

    const kpiR40 = document.getElementById("kpi-renda40");
    kpiR40.className = `kpi-card ${lensCardCls}`;
    kpiR40.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Renda dos 40% Mais Pobres" : "Renda 40% vs. Inércia"}</span><span class="badge badge-indigo">vs. Inércia</span></div>
      ${
        lens === "ambas"
          ? renderCompareCols(
              { val: fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%"), sub: `Índ. ${fmt(sfc.final.renda40, 1)}`, color: sfc.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral },
              { val: fmtSigned(nk.dRenda40_vs_base_pct, 1, "%"), sub: `Índ. ${fmt(nk.final.renda40, 1)}`, color: nk.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral }
            )
          : `<div class="kpi-main" style="color:${primary.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(primary.dRenda40_vs_base_pct, 1, "%")}</div>
             <div class="kpi-delta">Índice ${fmt(primary.final.renda40, 1)} (base 2026 = 100)</div>`
      }`;

    const kpiInd = document.getElementById("kpi-ind-fbkf");
    kpiInd.className = `kpi-card deep-only ${lensCardCls}`;
    kpiInd.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Investimento & Indústria" : "FBKF & Indústria (% VA)"}</span><span class="badge badge-muted">2036</span></div>
      ${
        lens === "ambas"
          ? renderCompareCols(
              { val: `${fmt(sfc.final.fbkf, 1)}%`, sub: `Indústria ${fmt(sfc.final.ind, 1)}%` },
              { val: `${fmt(nk.final.fbkf, 1)}%`, sub: `Indústria ${fmt(nk.final.ind, 1)}%` }
            )
          : `<div class="kpi-main">${fmt(primary.final.fbkf, 1)}% <span style="font-size:.74rem;font-weight:600;color:var(--muted)">${cit ? "Invest." : "FBKF"}</span></div>
             <div class="kpi-delta">Indústria: <strong>${fmt(primary.final.ind, 1)}%</strong> do Valor Adicionado</div>`
      }`;

    const stSfc = sfc.custeioStatus;
    const stNk = nk.custeioStatus;
    const worstStatus = lens === "SFC" ? stSfc : lens === "NK" ? stNk : (stSfc === "asfixia" || stNk === "asfixia" ? "asfixia" : stSfc === "aperto" || stNk === "aperto" ? "aperto" : "normal");
    const custFin = lens === "ambas" ? Math.min(sfc.final.custeio, nk.final.custeio) : primary.final.custeio;
    const custMin = lens === "ambas" ? Math.min(sfc.minCusteio, nk.minCusteio) : primary.minCusteio;
    const fillPct = clamp((custFin / 0.70) * 100, 8, 100);
    const floorMarkPct = (0.51 / 0.70) * 100;

    let maqCls = "alert-ok";
    let maqColor = COLORS.emerald;
    let maqBadge = `<span class="badge badge-emerald">PROTEGIDA</span>`;
    let maqSub = !sfc.ec143_ativo
      ? `Sem gatilho EC 143 · Piso 0,51% preservado`
      : `Acima do piso histórico (0,51%)`;
    if (worstStatus === "asfixia") {
      maqCls = "alert-danger";
      maqColor = COLORS.coral;
      maqBadge = `<span class="badge badge-coral">RISCO DE ASFIXIA</span>`;
      maqSub = `Gatilho EC 143 corta custeio abaixo do piso 0,51%`;
    } else if (worstStatus === "aperto") {
      maqCls = "alert-warn";
      maqColor = COLORS.amber;
      maqBadge = `<span class="badge badge-amber">APERTO MODERADO</span>`;
      maqSub = `Mín. ${fmt(custMin, 2)}% sob gatilho; recompôs a ${fmt(custFin, 2)}%`;
    }

    const kpiMaq = document.getElementById("kpi-maquina");
    kpiMaq.className = `kpi-card ${maqCls}`;
    kpiMaq.innerHTML = `
      <div class="kpi-label"><span>${cit ? "Máquina Pública (Serviços)" : "Custeio Adm. (Piso 0,51%)"}</span>${maqBadge}</div>
      <div class="kpi-main" style="color:${maqColor}">${fmt(custFin, 2)}% <span style="font-size:.76rem;font-weight:600;color:var(--muted)">PIB</span></div>
      <div class="thermo-bar"><div class="thermo-fill" style="width:${fillPct.toFixed(0)}%;background:${maqColor}"></div><div class="thermo-floor-mark" style="left:${floorMarkPct.toFixed(0)}%"></div></div>
      <div class="kpi-delta" style="font-size:.72rem;font-weight:500">${maqSub}</div>`;
  }

  function renderSimMainChart(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const lens = simState.schoolLens;
    const metric = simState.chartMetric;
    const cit = isCitizenMode();
    const labels = sfc.series.map((r) => String(r.ano));
    const inerciaLbl = cit ? "Se nada mudar (Inércia)" : "Inércia LC 200";
    const sfcShort = schoolShort("SFC");
    const nkShort = schoolShort("NK");

    const avgBase = (field) => sfc.baseSeries.map((r, i) => Number(((r[field] + nk.baseSeries[i][field]) / 2).toFixed(2)));
    const series = [];
    const leg = [];
    let refLines = [];
    let ySuffix = "%";
    let yDec = 1;
    let title = "";
    let sub = "";
    let takeaway = "";
    let bandBetween = null;
    let tooltipExtra = null;

    if (metric === "dbgg") {
      title = cit ? "Trajetória da Dívida Pública (2026–2036)" : "Trajetória da DBGG (% PIB · 2026–2036)";
      sub = `% do PIB · Quanto mais baixa a curva frente à linha tracejada (${inerciaLbl}), maior o alívio na dívida.`;
      ySuffix = "%";
      yDec = 0;
      refLines = [{ value: 83.7, color: COLORS.slate, label: "2026*: 83,7% PIB", dash: "2,3" }];
      if (lens === "ambas") {
        series.push({ label: `${sfcShort} (sua escolha)`, shortLabel: sfcShort, color: COLORS.teal, width: 2.8, dec: 1, values: sfc.series.map((r) => r.dbgg) });
        series.push({ label: `${nkShort} (sua escolha)`, shortLabel: nkShort, color: COLORS.amber, width: 2.8, dec: 1, values: nk.series.map((r) => r.dbgg) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.6, opacity: 0.75, dec: 1, values: avgBase("dbgg") });
        leg.push({ label: sfcShort, color: COLORS.teal }, { label: nkShort, color: COLORS.amber }, { label: `${inerciaLbl} (referência)`, color: COLORS.slate, dashed: true });
        bandBetween = [0, 1];
        tooltipExtra = (idx) => `<div style="margin-top:4px;font-size:.7rem;color:#c9d3dc">Inércia exata: ${sfcShort} ${fmt(sfc.baseSeries[idx].dbgg, 1)}% · ${nkShort} ${fmt(nk.baseSeries[idx].dbgg, 1)}%</div>`;
        takeaway = `<strong>Em uma frase:</strong> Em 2036, sua escolha leva a dívida para <strong>${fmt(sfc.final.dbgg, 1)}% (${sfcShort})</strong> ou <strong>${fmt(nk.final.dbgg, 1)}% (${nkShort})</strong> do PIB — a faixa cinza mostra o tamanho da disputa entre escolas.`;
      } else {
        const obj = lens === "NK" ? nk : sfc;
        const col = lens === "NK" ? COLORS.amber : COLORS.teal;
        series.push({ label: `Sua escolha (${schoolShort(lens)})`, shortLabel: schoolShort(lens), color: col, width: 3.0, dec: 1, values: obj.series.map((r) => r.dbgg) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.7, opacity: 0.78, dec: 1, values: obj.baseSeries.map((r) => r.dbgg) });
        leg.push({ label: `Sua escolha (${schoolShort(lens)})`, color: col }, { label: `${inerciaLbl} (${schoolShort(lens)})`, color: COLORS.slate, dashed: true });
        takeaway = `<strong>Em uma frase:</strong> Pela visão ${schoolShort(lens)}, a dívida fecha 2036 em <strong>${fmt(obj.final.dbgg, 1)}%</strong> do PIB (${fmtSigned(obj.dDBGG_vs_base_pp, 1, " p.p.")} frente à Inércia).`;
      }
    } else if (metric === "pib") {
      title = cit ? "Crescimento Acumulado do PIB (2026 = 100)" : "Trajetória do PIB Real (Índice 2026 = 100)";
      sub = "Quanto mais alta a curva acima de 100 e da Inércia, maior o crescimento econômico em 10 anos.";
      ySuffix = "";
      yDec = 0;
      refLines = [{ value: 100, color: COLORS.slate, label: "2026 = 100", dash: "2,3" }];
      if (lens === "ambas") {
        series.push({ label: `PIB — ${sfcShort}`, shortLabel: sfcShort, color: COLORS.teal, width: 2.8, dec: 1, values: sfc.series.map((r) => r.Y) });
        series.push({ label: `PIB — ${nkShort}`, shortLabel: nkShort, color: COLORS.amber, width: 2.8, dec: 1, values: nk.series.map((r) => r.Y) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.6, opacity: 0.75, dec: 1, values: avgBase("Y") });
        leg.push({ label: sfcShort, color: COLORS.teal }, { label: nkShort, color: COLORS.amber }, { label: inerciaLbl, color: COLORS.slate, dashed: true });
        bandBetween = [0, 1];
        takeaway = `<strong>Em uma frase:</strong> Até 2036, sua escolha varia o PIB em <strong>${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")} (${sfcShort})</strong> a <strong>${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")} (${nkShort})</strong> frente a não fazer reformas.`;
      } else {
        const obj = lens === "NK" ? nk : sfc;
        const col = lens === "NK" ? COLORS.amber : COLORS.teal;
        series.push({ label: `PIB (${schoolShort(lens)})`, shortLabel: schoolShort(lens), color: col, width: 3.0, dec: 1, values: obj.series.map((r) => r.Y) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.7, opacity: 0.78, dec: 1, values: obj.baseSeries.map((r) => r.Y) });
        leg.push({ label: `PIB (${schoolShort(lens)})`, color: col }, { label: inerciaLbl, color: COLORS.slate, dashed: true });
        takeaway = `<strong>Em uma frase:</strong> Pela visão ${schoolShort(lens)}, o PIB atinge índice <strong>${fmt(obj.final.Y, 1)}</strong> em 2036 (${fmtSigned(obj.dPIB_vs_base_pct, 1, "%")} vs. Inércia).`;
      }
    } else if (metric === "renda40") {
      title = "Renda Real dos 40% Mais Pobres (2026 = 100)";
      sub = "Mede o poder de compra real na base da pirâmide após crescimento, obras sociais e inflação.";
      ySuffix = "";
      yDec = 0;
      refLines = [{ value: 100, color: COLORS.slate, label: "2026 = 100", dash: "2,3" }];
      if (lens === "ambas") {
        series.push({ label: `Renda 40% — ${sfcShort}`, shortLabel: sfcShort, color: COLORS.teal, width: 2.8, dec: 1, values: sfc.series.map((r) => r.renda40) });
        series.push({ label: `Renda 40% — ${nkShort}`, shortLabel: nkShort, color: COLORS.amber, width: 2.8, dec: 1, values: nk.series.map((r) => r.renda40) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.6, opacity: 0.75, dec: 1, values: avgBase("renda40") });
        leg.push({ label: sfcShort, color: COLORS.teal }, { label: nkShort, color: COLORS.amber }, { label: inerciaLbl, color: COLORS.slate, dashed: true });
        bandBetween = [0, 1];
        takeaway = `<strong>Em uma frase:</strong> Na base da renda, sua escolha entrega <strong>${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")} (${sfcShort})</strong> ou <strong>${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")} (${nkShort})</strong> frente à Inércia.`;
      } else {
        const obj = lens === "NK" ? nk : sfc;
        const col = lens === "NK" ? COLORS.amber : COLORS.teal;
        series.push({ label: `Renda 40% (${schoolShort(lens)})`, shortLabel: schoolShort(lens), color: col, width: 3.0, dec: 1, values: obj.series.map((r) => r.renda40) });
        series.push({ label: inerciaLbl, shortLabel: "Inércia", color: COLORS.slate, dashed: true, width: 1.7, opacity: 0.78, dec: 1, values: obj.baseSeries.map((r) => r.renda40) });
        leg.push({ label: `Renda 40% (${schoolShort(lens)})`, color: col }, { label: inerciaLbl, color: COLORS.slate, dashed: true });
        takeaway = `<strong>Em uma frase:</strong> Pela visão ${schoolShort(lens)}, a renda real dos 40% mais pobres fecha 2036 em <strong>${fmt(obj.final.renda40, 1)}</strong> (${fmtSigned(obj.dRenda40_vs_base_pct, 1, "%")} vs. Inércia).`;
      }
    } else {
      title = lens === "ambas" ? "Juro Real Projetado (2026–2036 · Inflação no Tooltip)" : "Juro Real e Inflação — IPCA (2026–2036)";
      sub = lens === "ambas"
        ? "% ao ano · Compare o Juro Real das duas escolas (passe o mouse para ver a inflação IPCA exata de cada ano)."
        : "% ao ano · Trajetória conjunta do Juro Real e da Inflação (IPCA) na lente selecionada.";
      ySuffix = "%";
      yDec = 1;
      refLines = [{ value: 3.0, color: COLORS.emerald, label: "Meta IPCA: 3,0%", dash: "3,3" }];
      if (lens === "ambas") {
        series.push({ label: `Juro Real — ${sfcShort}`, shortLabel: sfcShort, color: COLORS.teal, width: 2.8, dec: 1, values: sfc.series.map((r) => r.r) });
        series.push({ label: `Juro Real — ${nkShort}`, shortLabel: nkShort, color: COLORS.amber, width: 2.8, dec: 1, values: nk.series.map((r) => r.r) });
        leg.push({ label: `Juro Real (${sfcShort})`, color: COLORS.teal }, { label: `Juro Real (${nkShort})`, color: COLORS.amber });
        bandBetween = [0, 1];
        tooltipExtra = (idx) => `<div style="margin-top:4px;font-size:.72rem;color:#f3d299">Inflação IPCA: ${sfcShort} <strong>${fmt(sfc.series[idx].pi, 1)}%</strong> · ${nkShort} <strong>${fmt(nk.series[idx].pi, 1)}%</strong></div>`;
        takeaway = `<strong>Em uma frase:</strong> Em 2036, o juro real cai de 9,2% para <strong>${fmt(sfc.final.r, 1)}% (${sfcShort}, IPCA ${fmt(sfc.final.pi, 1)}%)</strong> ou fica em <strong>${fmt(nk.final.r, 1)}% (${nkShort}, IPCA ${fmt(nk.final.pi, 1)}%)</strong>.`;
      } else {
        const obj = lens === "NK" ? nk : sfc;
        const col = lens === "NK" ? COLORS.amber : COLORS.teal;
        series.push({ label: `Juro Real (${schoolShort(lens)})`, shortLabel: "Juro Real", color: col, width: 3.0, dec: 1, values: obj.series.map((r) => r.r) });
        series.push({ label: `Inflação IPCA (${schoolShort(lens)})`, shortLabel: "IPCA", color: COLORS.indigo, dashed: true, width: 2.3, dec: 1, values: obj.series.map((r) => r.pi) });
        leg.push({ label: `Juro Real (${schoolShort(lens)})`, color: col }, { label: "Inflação (IPCA %)", color: COLORS.indigo, dashed: true });
        takeaway = `<strong>Em uma frase:</strong> Na visão ${schoolShort(lens)}, o juro real fecha 2036 em <strong>${fmt(obj.final.r, 1)}%</strong> com inflação de <strong>${fmt(obj.final.pi, 1)}%</strong> ao ano.`;
      }
    }

    // Âncora Empírica (Estudo 05 + 10): banda [P10–P90] + mediana tracejada para o preset ativo
    let empBand = null;
    const e10Traj = (DATA.estudo10 && Array.isArray(DATA.estudo10.trajetorias_2026_2036))
      ? DATA.estudo10.trajetorias_2026_2036.filter((r) => r.preset_id === simState.basePresetId)
      : [];
    const showAnchor = Boolean(simState.showEmpiricalAnchor && e10Traj.length === labels.length && simState.presetId !== "custom");
    if (showAnchor) {
      const fieldMap = { dbgg: "dbgg_EMP", pib: "Y_EMP", renda40: "renda40_EMP", juros_ipca: "r_EMP" };
      const fBase = fieldMap[metric];
      if (fBase) {
        const medVals = e10Traj.map((r) => r[`${fBase}_med`]);
        const p10Vals = e10Traj.map((r) => r[`${fBase}_P10`]);
        const p90Vals = e10Traj.map((r) => r[`${fBase}_P90`]);
        empBand = { lo: p10Vals, hi: p90Vals, color: COLORS.indigo };
        const empLbl = cit ? "Dados BR (Estudo 05)" : "Âncora Empírica (Est. 05+10)";
        series.push({
          label: empLbl,
          shortLabel: "Dados BR",
          color: COLORS.indigo,
          dashed: true,
          width: 2.3,
          dec: metric === "juros_ipca" ? 1 : 1,
          values: medVals,
        });
        leg.push({ label: cit ? "Faixa dos dados reais [P10–P90]" : "Âncora Empírica [P10–P90] · 5.000 sorteios", color: COLORS.indigo, dashed: true });
        // Em modo 2 escolas com âncora ativa, suaviza a curva auxiliar de Inércia para respeitar no máx. 3 séries fortes
        if (lens === "ambas") {
          series.forEach((s) => {
            if (s.shortLabel === "Inércia") {
              s.opacity = 0.28;
              s.width = 1.2;
            }
          });
        }
        const prevTip = tooltipExtra;
        tooltipExtra = (idx) => {
          const baseTip = prevTip ? prevTip(idx) : "";
          return `${baseTip}<div style="margin-top:4px;font-size:.71rem;color:#c7d8ff">Âncora Empírica (1999–2026): <strong>${fmt(medVals[idx], 1)}${ySuffix}</strong> [P10: ${fmt(p10Vals[idx], 1)} · P90: ${fmt(p90Vals[idx], 1)}]</div>`;
        };
      }
    }

    document.getElementById("sim-chart-title").textContent = title;
    document.getElementById("sim-chart-sub").textContent = sub;
    document.getElementById("sim-chart-takeaway").innerHTML = takeaway;
    renderLegend("legend-sim-main", leg);
    renderLineChart("chart-sim-main", {
      width: 760,
      height: 318,
      labels,
      ySuffix,
      yDec,
      directLabels: true,
      bandBetween,
      empBand,
      refLines,
      tooltipExtra,
      series,
    });
  }

  function getE10Row(presetId) {
    const arr = (DATA.estudo10 && DATA.estudo10.comparacao_9presets) || [];
    return arr.find((r) => r.preset_id === presetId) || arr[0] || null;
  }

  function scoreClass(sc) {
    if (sc >= 75) return { cls: "badge-emerald", bar: "is-high", lbl: "Alta aderência" };
    if (sc >= 58) return { cls: "badge-amber", bar: "is-mid", lbl: "Moderada" };
    return { cls: "badge-coral", bar: "is-low", lbl: "Aposta forte" };
  }

  function renderSimRealityCard(res) {
    const el = document.getElementById("sim-reality-card");
    if (!el) return;
    const row = getE10Row(simState.basePresetId);
    if (!row) { el.style.display = "none"; return; }
    el.style.display = "block";

    const cit = isCitizenMode();
    const lens = simState.schoolLens;
    const scSfc = scoreClass(row.aderencia_SFC_0_100);
    const scNk = scoreClass(row.aderencia_NK_0_100);
    const isCustom = simState.presetId === "custom";

    const pillsHtml = lens === "SFC"
      ? `<span class="badge ${scSfc.cls}">Aderência Histórica (Heterodoxa): ${fmt(row.aderencia_SFC_0_100, 0)}/100</span>`
      : lens === "NK"
        ? `<span class="badge ${scNk.cls}">Aderência Histórica (Ortodoxa): ${fmt(row.aderencia_NK_0_100, 0)}/100</span>`
        : `<span class="badge ${scSfc.cls}">Heterodoxa: ${fmt(row.aderencia_SFC_0_100, 0)}/100</span><span class="badge ${scNk.cls}">Ortodoxa: ${fmt(row.aderencia_NK_0_100, 0)}/100</span>`;

    const fatoTxt = cit
      ? `Nos últimos 27 anos (Estudo 05), o <strong>"Resíduo Brasil" (+3,3 a +4,1 p.p.)</strong> impediu o juro real de cair abaixo de ~3,5% só por aperto fiscal. Neste plano, os dados históricos apontam juro em <strong>${fmt(row.juro_EMP_med_pct, 1)}%</strong> (faixa ${fmt(row.juro_EMP_P10_pct, 1)}%–${fmt(row.juro_EMP_P90_pct, 1)}%), PIB <strong>${fmtSigned(row.dPIB_EMP_med_pct, 1, "%")}</strong> e dívida em <strong>${fmt(row.dbgg_EMP_med_pct, 1)}%</strong>.`
      : `Âncora Empírica (Estudo 10 · 5.000 MC sobre Est. 05+09): <strong>Juro Real ${fmt(row.juro_EMP_med_pct, 2)}%</strong> [${fmt(row.juro_EMP_P10_pct, 1)}–${fmt(row.juro_EMP_P90_pct, 1)}%], <strong>ΔPIB ${fmtSigned(row.dPIB_EMP_med_pct, 1, "%")}</strong> [${fmtSigned(row.dPIB_EMP_P10_pct, 1, "%")}; ${fmtSigned(row.dPIB_EMP_P90_pct, 1, "%")}], <strong>DBGG ${fmt(row.dbgg_EMP_med_pct, 1)}%</strong> (P(DBGG&lt;100%): <strong>${fmt(row.prob_EMP_dbgg_menor_100_pct, 0)}%</strong>).`;

    const premissaTxt = `${row.veredito_fato_vs_premissa}${isCustom ? " <em>(Referência calculada para o plano-base; mova para um cenário fechado para banda exata.)</em>" : ""}`;

    el.innerHTML = `
      <div class="reality-head">
        <div>
          <span class="reality-kicker">Teste de Realidade · Aderência ao Padrão Histórico Brasileiro (1999–2026)</span>
          <h4 class="reality-title">Fato Empírico (Estudo 05) vs. Premissa de Escola em ${row.codigo} — ${row.preset_nome.replace(/^\d+\.\s*/, "")}</h4>
        </div>
        <div class="reality-pills">${pillsHtml}</div>
      </div>
      <div class="reality-cols">
        <div class="reality-col">
          <strong class="rc-lbl">O que 27 anos de dados comprovam (Fato · Estudo 05 + 09)</strong>
          ${fatoTxt}
        </div>
        <div class="reality-col is-premise">
          <strong class="rc-lbl">Onde entra a aposta teórica da escola (Premissa)</strong>
          ${premissaTxt}
        </div>
      </div>
      <div class="reality-foot">
        <div style="display:flex;flex-wrap:wrap;gap:.45rem">
          <button type="button" class="btn btn-primary btn-sm" data-reality-goto="debate">Ver análise completa Fato vs. Premissa →</button>
          <button type="button" class="btn btn-sm" data-reality-goto="e05">Abrir Estudo 05 (Fiscal vs. Juros) ↗</button>
        </div>
        <span style="font-size:.71rem;color:var(--muted)">Padrão 1999–2026 (não é verdade absoluta: sujeito à Crítica de Lucas e a mudanças de regime).</span>
      </div>
    `;

    const bDeb = el.querySelector("[data-reality-goto='debate']");
    if (bDeb) bDeb.addEventListener("click", () => { switchSimPage("debate", true); renderEstudo10Scorecard(); renderEstudo10DumbbellChart(); });
    const bE05 = el.querySelector("[data-reality-goto='e05']");
    if (bE05) {
      bE05.addEventListener("click", () => {
        const linkE05 = document.querySelector('.tabs-bar a.tab-btn[data-tab="tab-juros"]');
        if (linkE05 && linkE05.getAttribute("href") && window.MBC_INITIAL_TAB !== "tab-juros") {
          window.location.href = linkE05.getAttribute("href");
          return;
        }
        if (typeof globalSwitchTab === "function") globalSwitchTab("tab-juros", true);
      });
    }
  }

  function renderEstudo10Scorecard() {
    const el = document.getElementById("sim-empirical-scorecard");
    if (!el || !DATA.estudo10 || !Array.isArray(DATA.estudo10.comparacao_9presets)) return;
    const rows = DATA.estudo10.comparacao_9presets;
    const row = getE10Row(simState.basePresetId);
    if (!row) return;

    const scSfc = scoreClass(row.aderencia_SFC_0_100);
    const scNk = scoreClass(row.aderencia_NK_0_100);
    const shapRows = (DATA.estudo10.decomposicao_divergencia || []).filter((r) => r.preset_id === row.preset_id);
    const getSh = (cmp, bloco) => shapRows.find((r) => r.comparacao === cmp && r.bloco_premissa === bloco) || {};
    const nkA = getSh("NK_vs_EMP", "A_Residuo_Brasil_Juros");
    const sfcA = getSh("SFC_vs_EMP", "A_Residuo_Brasil_Juros");
    const nkC = getSh("NK_vs_EMP", "C_Kaldor_Verdoorn_PTF_Oferta");
    const sfcC = getSh("SFC_vs_EMP", "C_Kaldor_Verdoorn_PTF_Oferta");
    const nkB = getSh("NK_vs_EMP", "B_Premio_Emergente_Inflacao_Ext");
    const sfcB = getSh("SFC_vs_EMP", "B_Premio_Emergente_Inflacao_Ext");

    const opts = rows.map((r) => `<option value="${r.preset_id}" ${r.preset_id === row.preset_id ? "selected" : ""}>${r.codigo} · ${r.preset_nome}</option>`).join("");

    el.innerHTML = `
      <div class="empirical-head">
        <div>
          <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.3rem">
            <span class="badge badge-indigo">Estudo 10 · Ponte Empírica</span>
            <span class="badge badge-teal">Estudo 05 (Fiscal vs. Juros) × Projeções 2036</span>
          </div>
          <h3 class="section-title" style="margin:0">Fato Empírico vs. Premissa de Escola — Aderência ao Padrão Histórico (1999–2026)</h3>
          <p class="section-lead" style="margin:.2rem 0 0">Mede o quanto cada escola fica dentro da faixa de 27 anos de dados brasileiros (<code>[P10–P90]</code>, 5.000 sorteios) — sem eleger "dona da verdade".</p>
        </div>
        <div style="min-width:240px">
          <label style="display:block;font-size:.71rem;font-weight:700;color:var(--muted);margin-bottom:.2rem">CENÁRIO ANALISADO</label>
          <select class="school-select js-fato-cenario" aria-label="Cenário analisado no Estudo 10" style="margin:0">${opts}</select>
        </div>
      </div>

      <div class="score-pair-grid">
        <div class="score-card">
          <div class="score-top">
            <span class="badge badge-teal">Visão Heterodoxa (SFC)</span>
            <span class="badge ${scSfc.cls}">${scSfc.lbl}</span>
          </div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:.35rem">
            <span class="score-big">${fmt(row.aderencia_SFC_0_100, 1)}<small style="font-size:.82rem;color:var(--muted);font-weight:600">/100</small></span>
            <span style="font-size:.76rem;color:var(--ink-soft)">Juro: <strong>${fmt(row.juro_SFC_pct, 1)}%</strong> (Dados: ${fmt(row.juro_EMP_med_pct, 1)}%) · PIB: <strong>${fmtSigned(row.dPIB_SFC_pct, 1, "%")}</strong></span>
          </div>
          <div class="score-bar-track"><div class="score-bar-fill ${scSfc.bar}" style="width:${Math.min(100, Math.max(4, row.aderencia_SFC_0_100))}%"></div></div>
          <p style="margin:0;font-size:.78rem;color:var(--ink-soft)"><strong>Ponto de atenção nos dados:</strong> ${row.alertas_SFC === "Nenhum alerta duro" ? "Projeção próxima da faixa histórica [P10–P90] neste cenário." : row.alertas_SFC}</p>
        </div>

        <div class="score-card is-nk">
          <div class="score-top">
            <span class="badge badge-amber">Visão Ortodoxa (NK · BCB)</span>
            <span class="badge ${scNk.cls}">${scNk.lbl}</span>
          </div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:.35rem">
            <span class="score-big">${fmt(row.aderencia_NK_0_100, 1)}<small style="font-size:.82rem;color:var(--muted);font-weight:600">/100</small></span>
            <span style="font-size:.76rem;color:var(--ink-soft)">Juro: <strong>${fmt(row.juro_NK_pct, 1)}%</strong> (Dados: ${fmt(row.juro_EMP_med_pct, 1)}%) · PIB: <strong>${fmtSigned(row.dPIB_NK_pct, 1, "%")}</strong></span>
          </div>
          <div class="score-bar-track"><div class="score-bar-fill ${scNk.bar}" style="width:${Math.min(100, Math.max(4, row.aderencia_NK_0_100))}%"></div></div>
          <p style="margin:0;font-size:.78rem;color:var(--ink-soft)"><strong>Ponto de atenção nos dados:</strong> ${row.alertas_NK === "Nenhum alerta duro" ? "Projeção próxima da faixa histórica [P10–P90] neste cenário." : row.alertas_NK}</p>
        </div>
      </div>

      <div class="premise-3grid">
        <div class="premise-card">
          <span class="badge badge-indigo" style="align-self:flex-start">1. Resíduo Brasil &amp; Juros (Estudo 05)</span>
          <h4>Superávit sozinho derruba o juro?</h4>
          <p><strong>Fato:</strong> em 15 anos de superávit (1999–2013), o juro real médio foi 8,5%–9,0%; 80%–91% do excesso é estrutural.</p>
          <p class="deep-only" style="font-family:var(--font-mono);font-size:.72rem;color:var(--indigo)">Shapley Bloco A (Juro): NK ${fmtSigned(nkA.contrib_r_2036_pp || 0, 2, " p.p.")} · SFC ${fmtSigned(sfcA.contrib_r_2036_pp || 0, 2, " p.p.")} vs. EMP</p>
        </div>
        <div class="premise-card">
          <span class="badge badge-teal" style="align-self:flex-start">2. Kaldor-Verdoorn &amp; PTF (Est. 06/09)</span>
          <h4>Reformas funcionam sem obras públicas?</h4>
          <p><strong>Fato:</strong> reformas elevam PTF, mas austeridade severa sem demanda reduz parte do retorno real observado.</p>
          <p class="deep-only" style="font-family:var(--font-mono);font-size:.72rem;color:var(--teal)">Shapley Bloco C (ΔPIB): NK ${fmtSigned(nkC.contrib_dPIB_pp || 0, 2, " p.p.")} · SFC ${fmtSigned(sfcC.contrib_dPIB_pp || 0, 2, " p.p.")} vs. EMP</p>
        </div>
        <div class="premise-card">
          <span class="badge badge-amber" style="align-self:flex-start">3. Prêmio Emergente &amp; Externo (Est. 05/09)</span>
          <h4>Dívida alta em pleno emprego cobra preço?</h4>
          <p><strong>Fato:</strong> em emergentes, DBGG em alta pressiona juros de 10 anos e cada +1 p.p. em FBKF piora a conta externa em -0,85 p.p.</p>
          <p class="deep-only" style="font-family:var(--font-mono);font-size:.72rem;color:#965709">Shapley Bloco B (DBGG): NK ${fmtSigned(nkB.contrib_dbgg_2036_pp || 0, 1, " p.p.")} · SFC ${fmtSigned(sfcB.contrib_dbgg_2036_pp || 0, 1, " p.p.")} vs. EMP</p>
        </div>
      </div>

      <div class="callout callout-info" style="margin:.85rem 0 0;font-size:.77rem">
        <strong>Transparência metodológica (Auditoria Anti-Viés · Agente 3):</strong> a <em>Âncora Empírica</em> projeta a continuidade das relações estatísticas observadas no Brasil em <code>1999–2026</code> (inclusive o piso do Resíduo Brasil). <strong>Crítica Ortodoxa (Crítica de Lucas):</strong> uma reforma fiscal-institucional inédita poderia quebrar o padrão histórico e derrubar o juro mais rápido. <strong>Crítica Heterodoxa:</strong> a taxa Selic depende de convenção de política monetária, e obras em gargalos de oferta podem gerar menos pressão inflacionária.
      </div>
    `;

    const sel = el.querySelector(".js-fato-cenario");
    if (sel) {
      sel.addEventListener("change", () => {
        applySimPreset(sel.value, false);
        switchSimPage("debate", false);
        renderEstudo10Scorecard();
        renderEstudo10DumbbellChart();
      });
    }
  }

  function renderEstudo10DumbbellChart() {
    const box = document.getElementById("chart-sim-fato-premissa");
    if (!box || !DATA.estudo10 || !Array.isArray(DATA.estudo10.comparacao_9presets)) return;
    const rows = DATA.estudo10.comparacao_9presets;
    const m = simState.fatoMetric || "juro";
    const cit = isCitizenMode();

    const cfg = {
      juro: {
        lo: "juro_EMP_P10_pct", med: "juro_EMP_med_pct", hi: "juro_EMP_P90_pct",
        sfc: "juro_SFC_pct", nk: "juro_NK_pct", suf: "%", dec: 1,
        take: "<strong>Em uma frase:</strong> Quando o ponto sai da faixa azul-cinza, a escola faz uma aposta além do padrão histórico de 27 anos — repare na <strong>Agenda Samuel Pessôa (L1)</strong> (Ortodoxa em 2,3% vs. faixa 3,9%–6,3%) e no <strong>Desenvolvimentista (P5)</strong> (Heterodoxa em 5,7% vs. faixa 7,4%–11,3%).",
      },
      pib: {
        lo: "dPIB_EMP_P10_pct", med: "dPIB_EMP_med_pct", hi: "dPIB_EMP_P90_pct",
        sfc: "dPIB_SFC_pct", nk: "dPIB_NK_pct", suf: "%", dec: 1,
        take: "<strong>Em uma frase:</strong> No PIB em 2036, <strong>Pacto Híbrido (P6: +11,4%)</strong> e <strong>Equipe Plural (L3: +8,3%)</strong> reúnem consenso positivo nas 3 lentes; já em <strong>L1 (Samuel Pessôa)</strong> a faixa empírica (+4,1% a +6,0%) fica exatamente entre o pessimismo Heterodoxo (+0,5%) e o otimismo Ortodoxo (+10,3%).",
      },
      dbgg: {
        lo: "dbgg_EMP_P10_pct", med: "dbgg_EMP_med_pct", hi: "dbgg_EMP_P90_pct",
        sfc: "dbgg_SFC_pct", nk: "dbgg_NK_pct", suf: "%", dec: 0,
        take: "<strong>Em uma frase:</strong> Na Dívida Bruta (2036), mesmo nos planos de maior convergência (<strong>P6: 97,9%</strong> e <strong>L3: 103,3%</strong>), estabilizar abaixo de 100% exige reformas completas — e na Inércia ou Asfixia todas as lentes disparam acima de 135%–187%.",
      },
    }[m];

    const takeEl = document.getElementById("fato-chart-takeaway");
    if (takeEl) takeEl.innerHTML = cfg.take;

    renderLegend("legend-sim-fato-premissa", [
      { label: cit ? "Faixa dos dados reais [P10–P90] + Mediana" : "Âncora Empírica [P10–P90] · 5.000 sorteios", color: COLORS.indigo },
      { label: cit ? "● Visão Heterodoxa" : "● Modelo A (SFC)", color: COLORS.teal, dot: true },
      { label: cit ? "◆ Visão Ortodoxa" : "◆ Modelo B (NK)", color: COLORS.amber, dot: true },
    ]);

    const vals = [];
    rows.forEach((r) => vals.push(r[cfg.lo], r[cfg.hi], r[cfg.sfc], r[cfg.nk]));
    let xMin = Math.min(...vals);
    let xMax = Math.max(...vals);
    const padX = (xMax - xMin) * 0.09;
    xMin -= padX;
    xMax += padX;

    const W = 760;
    const rowH = 38;
    const mTop = 18;
    const mBot = 30;
    const mLeft = 228;
    const mRight = 28;
    const H = mTop + rows.length * rowH + mBot;
    const pw = W - mLeft - mRight;
    const xPos = (v) => mLeft + ((v - xMin) / (xMax - xMin)) * pw;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparação Fato Empírico versus Visão Heterodoxa e Ortodoxa nos 9 cenários">`;
    for (let t = 0; t <= 5; t++) {
      const val = xMin + (t / 5) * (xMax - xMin);
      const x = xPos(val);
      svg += `<line x1="${x.toFixed(1)}" y1="${mTop}" x2="${x.toFixed(1)}" y2="${H - mBot}" stroke="#e9edf2" stroke-width="1"/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.2" fill="#616d78">${fmt(val, cfg.dec)}${cfg.suf}</text>`;
    }

    rows.forEach((r, idx) => {
      const yMid = mTop + idx * rowH + rowH / 2;
      const isSel = r.preset_id === simState.basePresetId;
      const shortName = `${r.codigo} · ${r.preset_nome.replace(/^\d+\.\s*/, "").replace(/\s*\(.*?\)/g, "").slice(0, 26)}`;
      const xLo = xPos(r[cfg.lo]);
      const xHi = xPos(r[cfg.hi]);
      const xMed = xPos(r[cfg.med]);
      const xSfc = xPos(r[cfg.sfc]);
      const xNk = xPos(r[cfg.nk]);

      svg += `<g class="dumbbell-row" data-db-preset="${r.preset_id}" tabindex="0" role="button" aria-label="Selecionar cenário ${shortName}">`;
      svg += `<rect class="db-bg" x="2" y="${(yMid - rowH / 2 + 2).toFixed(1)}" width="${W - 4}" height="${rowH - 4}" rx="7" fill="${isSel ? "#edf7f4" : "transparent"}" stroke="${isSel ? "#0b4f3a" : "none"}" stroke-width="1.2"/>`;
      svg += `<text x="${mLeft - 10}" y="${(yMid + 4).toFixed(1)}" text-anchor="end" font-size="10.8" font-weight="${isSel ? "800" : "600"}" fill="${isSel ? "#0b4f3a" : "#243038"}">${shortName}</text>`;
      // Banda empírica [P10-P90]
      svg += `<rect x="${xLo.toFixed(1)}" y="${(yMid - 6).toFixed(1)}" width="${Math.max(4, xHi - xLo).toFixed(1)}" height="12" rx="6" fill="#d7e2f5" stroke="#98b0dc" stroke-width="0.9"/>`;
      // Mediana empírica
      svg += `<line x1="${xMed.toFixed(1)}" y1="${(yMid - 9).toFixed(1)}" x2="${xMed.toFixed(1)}" y2="${(yMid + 9).toFixed(1)}" stroke="${COLORS.indigo}" stroke-width="2.4"/>`;
      // Segmento ligando SFC e NK
      svg += `<line x1="${xSfc.toFixed(1)}" y1="${yMid.toFixed(1)}" x2="${xNk.toFixed(1)}" y2="${yMid.toFixed(1)}" stroke="#9aa5b1" stroke-width="1.6"/>`;
      // Círculo SFC (Heterodoxa)
      svg += `<circle cx="${xSfc.toFixed(1)}" cy="${yMid.toFixed(1)}" r="6" fill="${COLORS.teal}" stroke="#ffffff" stroke-width="1.6"/>`;
      // Losango NK (Ortodoxa)
      svg += `<polygon points="${xNk.toFixed(1)},${(yMid - 7).toFixed(1)} ${(xNk + 7).toFixed(1)},${yMid.toFixed(1)} ${xNk.toFixed(1)},${(yMid + 7).toFixed(1)} ${(xNk - 7).toFixed(1)},${yMid.toFixed(1)}" fill="${COLORS.amber}" stroke="#ffffff" stroke-width="1.4"/>`;
      svg += `</g>`;
    });

    svg += `</svg>`;
    box.innerHTML = svg;

    box.querySelectorAll(".dumbbell-row").forEach((g) => {
      const pid = g.dataset.dbPreset;
      const r = rows.find((x) => x.preset_id === pid);
      const selectRow = () => {
        applySimPreset(pid, false);
        switchSimPage("debate", false);
        renderEstudo10Scorecard();
        renderEstudo10DumbbellChart();
      };
      g.addEventListener("click", selectRow);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectRow(); } });
      g.addEventListener("mousemove", (evt) => {
        if (!r) return;
        showTooltip(
          evt,
          `<div class="tt-title">${r.codigo} · ${r.preset_nome}</div>
           <div class="tt-row"><span style="color:#a9c3ff">Faixa Empírica [P10–P90]</span><strong>${fmt(r[cfg.med], cfg.dec)}${cfg.suf} [${fmt(r[cfg.lo], cfg.dec)}–${fmt(r[cfg.hi], cfg.dec)}]</strong></div>
           <div class="tt-row"><span style="color:#7bd3e3">● Heterodoxa (SFC)</span><strong>${fmt(r[cfg.sfc], cfg.dec)}${cfg.suf} (Ader. ${fmt(r.aderencia_SFC_0_100, 0)})</strong></div>
           <div class="tt-row"><span style="color:#f5c57a">◆ Ortodoxa (NK)</span><strong>${fmt(r[cfg.nk], cfg.dec)}${cfg.suf} (Ader. ${fmt(r.aderencia_NK_0_100, 0)})</strong></div>`
        );
      });
      g.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderEstudo10Table() {
    const tbody = document.getElementById("e10-table-body");
    if (!tbody || !DATA.estudo10 || !Array.isArray(DATA.estudo10.comparacao_9presets)) return;
    tbody.innerHTML = DATA.estudo10.comparacao_9presets
      .map((r) => {
        const hl = r.preset_id === simState.basePresetId ? "row-highlight" : "";
        return `<tr class="${hl}">
          <td><strong>${r.codigo}</strong> · ${r.preset_nome.replace(/^\d+\.\s*/, "")}</td>
          <td class="num"><strong>${fmt(r.juro_EMP_med_pct, 1)}%</strong> [${fmt(r.juro_EMP_P10_pct, 1)}–${fmt(r.juro_EMP_P90_pct, 1)}]</td>
          <td class="num">${fmt(r.juro_SFC_pct, 1)}% | ${fmt(r.juro_NK_pct, 1)}%</td>
          <td class="num"><strong>${fmtSigned(r.dPIB_EMP_med_pct, 1, "%")}</strong> [${fmtSigned(r.dPIB_EMP_P10_pct, 1, "%")}; ${fmtSigned(r.dPIB_EMP_P90_pct, 1, "%")}]</td>
          <td class="num">${fmtSigned(r.dPIB_SFC_pct, 1, "%")} | ${fmtSigned(r.dPIB_NK_pct, 1, "%")}</td>
          <td class="num">${fmt(r.dbgg_EMP_med_pct, 1)}% [${fmt(r.dbgg_EMP_P10_pct, 0)}–${fmt(r.dbgg_EMP_P90_pct, 0)}]</td>
          <td class="num">${fmt(r.prob_EMP_dbgg_menor_100_pct, 0)}%</td>
          <td class="num"><strong>${fmt(r.aderencia_SFC_0_100, 0)}</strong> | <strong>${fmt(r.aderencia_NK_0_100, 0)}</strong></td>
        </tr>`;
      })
      .join("");
  }

  function renderSimConclusion(res, diag) {
    const sfc = res.SFC;
    const nk = res.NK;
    const inp = res.inputs;
    const lens = simState.schoolLens;
    const primary = lens === "NK" ? nk : sfc;
    const sfcLbl = schoolShort("SFC");
    const nkLbl = schoolShort("NK");

    const maxIpca = lens === "ambas" ? Math.max(sfc.final.pi, nk.final.pi) : primary.final.pi;
    const desligouAlgum = lens === "ambas" ? Boolean(sfc.anoDesligouGatilho || nk.anoDesligouGatilho) : Boolean(primary.anoDesligouGatilho);
    const dbggAlert = lens === "ambas" ? (nk.final.dbgg > 115 || sfc.final.dbgg > 115) : primary.final.dbgg > 115;

    const bolso = lens === "ambas"
      ? [
          `<strong>Renda dos 40% mais pobres:</strong> varia <strong>${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")} (${sfcLbl})</strong> a <strong>${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")} (${nkLbl})</strong> frente à Inércia em 2036.`,
          `<strong>Juros no banco e parcelamento:</strong> o juro real em 2036 fica em <strong>${fmt(sfc.final.r, 1)}% (${sfcLbl})</strong> a <strong>${fmt(nk.final.r, 1)}% (${nkLbl})</strong>${inp.spread < -1 ? `, com alívio extra de <strong>${fmt(inp.spread, 1)} p.p.</strong> no spread bancário` : " (spread bancário ainda alto perto de 21 p.p.)"}.`,
          `<strong>Custo de vida (inflação):</strong> IPCA em 2036 de <strong>${fmt(sfc.final.pi, 1)}% (${sfcLbl})</strong> vs. <strong>${fmt(nk.final.pi, 1)}% (${nkLbl})</strong>${maxIpca >= 4.8 ? " (pressão visível nos preços)" : " (relativamente controlado)"}.`,
          `<strong>Serviços públicos e obras:</strong> obras físicas (GND 4) em <strong>${fmt(inp.gnd4, 2)}% PIB</strong> e custeio da máquina em <strong>${fmt(diag.custShow, 2)}% PIB</strong> (${diag.asfixiaReal ? "abaixo do piso de 0,51% sob gatilho EC 143" : "protegido acima do piso de 0,51%"}).`,
        ]
      : [
          `<strong>Renda dos 40% mais pobres (${schoolShort(lens)}):</strong> varia <strong>${fmtSigned(primary.dRenda40_vs_base_pct, 1, "%")}</strong> frente à Inércia (índice ${fmt(primary.final.renda40, 1)} em 2036).`,
          `<strong>Juros no banco e parcelamento:</strong> o juro real vai de 9,2% para <strong>${fmt(primary.final.r, 1)}%</strong>${inp.spread < -1 ? `, somado a <strong>${fmt(inp.spread, 1)} p.p.</strong> de redução no spread bancário` : " (sem agenda de redução do spread)"}.`,
          `<strong>Custo de vida (inflação):</strong> IPCA estimado em <strong>${fmt(primary.final.pi, 1)}% ao ano</strong> em 2036${primary.final.pi >= 4.8 ? " (pressão inflacionária elevada)" : " (próximo à meta)"}.`,
          `<strong>Serviços públicos e obras:</strong> obras em <strong>${fmt(inp.gnd4, 2)}% PIB</strong> e custeio administrativo em <strong>${fmt(primary.final.custeio, 2)}% PIB</strong> (${primary.asfixiaReal ? "asfixia sob gatilho EC 143" : "serviços preservados acima de 0,51%"}).`,
        ];

    const alertas = [];
    if (!sfc.ec143_ativo) {
      alertas.push(`<strong>Sem trava EC 143 ativa:</strong> com aperto abaixo de 25%, não há corte linear automático de -30% no custeio administrativo.`);
    } else if (desligouAlgum) {
      alertas.push(`<strong>Trava da EC 143 DESLIGADA:</strong> a dívida estabiliza e encerra o gatilho (${nk.anoDesligouGatilho ? `${nkLbl} em ${nk.anoDesligouGatilho}` : ""}${nk.anoDesligouGatilho && sfc.anoDesligouGatilho ? " · " : ""}${sfc.anoDesligouGatilho ? `${sfcLbl} em ${sfc.anoDesligouGatilho}` : ""}).`);
    } else {
      alertas.push(`<strong>Trava da EC 143 LIGADA até 2036:</strong> a dívida segue subindo nos 10 anos, mantendo restrições fiscais ativas.`);
    }
    if (diag.asfixiaReal) {
      alertas.push(`<strong>Alerta Vermelho — Máquina Pública:</strong> sob gatilho EC 143, o custeio cai a <strong>${fmt(diag.custShow, 2)}% PIB</strong> (abaixo do piso histórico de 0,51%).`);
    }
    if (dbggAlert) {
      alertas.push(
        lens === "ambas"
          ? `<strong>Dívida acima de 115% do PIB:</strong> chega a <strong>${fmt(nk.final.dbgg, 1)}% (${nkLbl})</strong> e <strong>${fmt(sfc.final.dbgg, 1)}% (${sfcLbl})</strong> em 2036.`
          : `<strong>Dívida acima de 115% do PIB:</strong> chega a <strong>${fmt(primary.final.dbgg, 1)}%</strong> em 2036 na visão ${schoolShort(lens)}.`
      );
    }
    if (maxIpca >= 5.0) {
      alertas.push(`<strong>Inflação acima do teto da meta (4,5%):</strong> IPCA sobe a <strong>${fmt(maxIpca, 1)}%</strong> em 2036, corroendo poder de compra.`);
    }
    if (alertas.length === 1 && !diag.asfixiaReal && !dbggAlert) {
      alertas.push(`<strong>Sem alertas críticos ativos:</strong> o desafio principal passa a ser aprovação política e execução consistente por 10 anos.`);
    }

    document.getElementById("sim-conclusion-panel").innerHTML = `
      <div class="conclusion-head">
        <div>
          <span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Detalhes no Bolso · Sua Escolha + Parâmetros (${lens === "ambas" ? "Ambas as Escolas" : schoolFull(lens)})</span>
          <h3 class="conclusion-verdict">${diag.verdict}</h3>
        </div>
        <span class="badge ${diag.badgeCls}">${diag.badgeTxt}</span>
      </div>
      <div class="conclusion-grid">
        <div class="conclusion-block">
          <h4 style="color:${COLORS.teal}">No Bolso do Cidadão Comum (2036)</h4>
          <ul>${bolso.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>
        <div class="conclusion-block">
          <h4 style="color:${diag.asfixiaReal || dbggAlert ? COLORS.coral : COLORS.emerald}">Alertas Ativos &amp; Termômetro</h4>
          <ul>${alertas.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="conclusion-next"><strong>Próximo ajuste sugerido para testar:</strong> ${diag.nextTip}</div>
    `;
  }

  function renderSimTwoSides(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const lens = simState.schoolLens;
    const diffDbgg = Math.abs(sfc.final.dbgg - nk.final.dbgg);
    const diffPib = Math.abs(sfc.dPIB_vs_base_pct - nk.dPIB_vs_base_pct);
    const concordam = diffDbgg < 18 && diffPib < 2.2;

    let synthCls = "callout-info";
    let synthTxt = "";
    if (concordam && sfc.dPIB_vs_base_pct > 2 && nk.dPIB_vs_base_pct > 2) {
      synthCls = "callout-ok";
      synthTxt = `<strong>OS DOIS LADOS CONCORDAM (Convergência Positiva):</strong> tanto a visão Heterodoxa quanto a Ortodoxa projetam crescimento forte do PIB (+${fmt(sfc.dPIB_vs_base_pct, 1)}% vs. +${fmt(nk.dPIB_vs_base_pct, 1)}%), melhora na renda dos mais pobres e controle da dívida.`;
    } else if (concordam && sfc.dPIB_vs_base_pct <= 0.5 && nk.dPIB_vs_base_pct <= 0.5) {
      synthCls = "callout-warn";
      synthTxt = `<strong>OS DOIS LADOS CONCORDAM NO ALERTA:</strong> ambas as escolas veem estagnação ou piora nesta combinação (diferença pequena de ${fmt(diffPib, 1)} p.p. no PIB). Vale buscar reformas de produtividade, crédito e melhor qualidade do gasto.`;
    } else if ((nk.dPIB_vs_base_pct - sfc.dPIB_vs_base_pct) >= 3.5 && (sfc.dPIB_vs_base_pct < 2.5 || sfc.dRenda40_vs_base_pct < 0)) {
      synthCls = "callout-warn";
      synthTxt = `<strong>HÁ FORTE DISPUTA DE PREMISSAS (${fmt(diffPib, 1)} p.p. de diferença no PIB e ${fmt(diffDbgg, 1)} p.p. na Dívida):</strong> a visão Ortodoxa (NK) aposta que o choque fiscal + reformas de oferta derrubam juros e puxam o crescimento, enquanto a visão Heterodoxa (SFC — Kaldor-Verdoorn) alerta que austeridade severa sem obras públicas freia a demanda, reduz o retorno da PTF e derruba a renda dos 40% mais pobres.`;
    } else if (sfc.dPIB_vs_base_pct >= 4.0 && nk.dPIB_vs_base_pct >= 4.0 && sfc.dRenda40_vs_base_pct >= 2.0 && nk.dRenda40_vs_base_pct >= 2.0) {
      synthCls = sfc.asfixiaReal || nk.asfixiaReal ? "callout-info" : "callout-ok";
      synthTxt = `<strong>CONVERGÊNCIA POSITIVA EM PIB E RENDA (+${fmt(sfc.dPIB_vs_base_pct, 1)}% SFC vs. +${fmt(nk.dPIB_vs_base_pct, 1)}% NK):</strong> as duas escolas concordam que combinar disciplina fiscal, produtividade, queda de spread e obras gera crescimento real e melhora a renda dos 40% mais pobres.${sfc.asfixiaReal ? " O ponto de atenção está na trava da EC 143 no SFC (custeio em " + fmt(sfc.final.custeio, 2) + "%), resolvida ao financiar 100% das obras com corte de renúncias/PPPs." : ""}`;
    } else {
      synthCls = "callout-warn";
      synthTxt = `<strong>HÁ FORTE DISPUTA DE PREMISSAS (${fmt(diffDbgg, 1)} p.p. de diferença na Dívida):</strong> o placar depende de qual mecanismo você considera mais forte no Brasil — o efeito indutor de obras e demanda (visão Desenvolvimentista/SFC) ou a reação dos juros e da inflação à alta da dívida pública (visão Ortodoxa/NK).`;
    }

    const wrap = document.getElementById("sim-two-sides");
    wrap.innerHTML = `
      <div class="arena-grid">
        <div class="arena-card side-sfc ${lens === "SFC" ? "is-active-lens" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.4rem;flex-wrap:wrap">
            <span class="badge badge-teal">Visão Heterodoxa / Desenvolvimentista (SFC)</span>
            <small style="color:var(--muted)">${lens === "SFC" ? "Lente ativa agora" : "Se esta escola estiver certa..."}</small>
          </div>
          <div class="arena-metrics">
            <div class="arena-metric"><span>PIB 2036 vs. Inércia</span><strong style="color:${sfc.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Renda 40% Mais Pobres</span><strong style="color:${sfc.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Dívida Pública (DBGG)</span><strong>${fmt(sfc.final.dbgg, 1)}% PIB</strong></div>
            <div class="arena-metric"><span>Juro Real / IPCA 2036</span><strong>${fmt(sfc.final.r, 1)}% / ${fmt(sfc.final.pi, 1)}%</strong></div>
          </div>
          <p style="margin:0;font-size:.81rem;color:var(--ink-soft);line-height:1.45">
            <strong>Por que pensa assim:</strong> aposta que obras públicas e crédito barato puxam empresas privadas e empregos, fazendo a economia crescer mais rápido que a dívida — e alerta que cortes bruscos em serviços deixam cicatrizes duradouras.
          </p>
          <div class="arena-card-foot">
            <span style="font-size:.74rem;color:var(--muted)">Máquina Pública: <strong>${fmt(sfc.final.custeio, 2)}% PIB</strong></span>
            <button type="button" class="btn btn-sm" data-arena-lens="SFC">${lens === "SFC" ? "Lente ativa ✓" : "Ver gráficos só por esta visão"}</button>
          </div>
        </div>

        <div class="arena-card side-nk ${lens === "NK" ? "is-active-lens" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.4rem;flex-wrap:wrap">
            <span class="badge badge-amber">Visão Ortodoxa / Fiscalista (NK · BCB)</span>
            <small style="color:var(--muted)">${lens === "NK" ? "Lente ativa agora" : "Se esta escola estiver certa..."}</small>
          </div>
          <div class="arena-metrics">
            <div class="arena-metric"><span>PIB 2036 vs. Inércia</span><strong style="color:${nk.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Renda 40% Mais Pobres</span><strong style="color:${nk.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Dívida Pública (DBGG)</span><strong>${fmt(nk.final.dbgg, 1)}% PIB</strong></div>
            <div class="arena-metric"><span>Juro Real / IPCA 2036</span><strong>${fmt(nk.final.r, 1)}% / ${fmt(nk.final.pi, 1)}%</strong></div>
          </div>
          <p style="margin:0;font-size:.81rem;color:var(--ink-soft);line-height:1.45">
            <strong>Por que pensa assim:</strong> aposta que sem credibilidade fiscal o mercado cobra juros maiores para financiar o governo, elevando inflação e freando o setor privado — mas quando a âncora fiscal é crível, os juros caem forte e destravam o crescimento.
          </p>
          <div class="arena-card-foot">
            <span style="font-size:.74rem;color:var(--muted)">Máquina Pública: <strong>${fmt(nk.final.custeio, 2)}% PIB</strong></span>
            <button type="button" class="btn btn-sm" data-arena-lens="NK">${lens === "NK" ? "Lente ativa ✓" : "Ver gráficos só por esta visão"}</button>
          </div>
        </div>
      </div>
      <div class="callout ${synthCls} arena-synth">${synthTxt}</div>
    `;

    wrap.querySelectorAll("[data-arena-lens]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSchoolLens(btn.dataset.arenaLens);
        switchSimPage("simular", true);
      });
    });
  }

  function initSimQuiz() {
    const quizBox = document.getElementById("sim-quiz-box");
    const resultEl = document.getElementById("sim-quiz-result");
    if (!quizBox || !resultEl) return;

    const progEl = document.getElementById("quiz-progress");
    const updateQuizProgress = () => {
      const n = ["quiz-q1", "quiz-q2", "quiz-q3"].filter((nm) => quizBox.querySelector(`input[name='${nm}']:checked`)).length;
      if (progEl) progEl.textContent = `${n}/3 respondidas`;
    };

    quizBox.querySelectorAll(".quiz-opt input[type='radio']").forEach((inp) => {
      inp.addEventListener("change", () => {
        const group = inp.closest(".quiz-opts");
        group.querySelectorAll(".quiz-opt").forEach((lbl) => lbl.classList.remove("selected"));
        inp.closest(".quiz-opt").classList.add("selected");
        updateQuizProgress();
      });
    });

    document.getElementById("btn-quiz-clear").addEventListener("click", () => {
      quizBox.querySelectorAll("input[type='radio']").forEach((r) => (r.checked = false));
      quizBox.querySelectorAll(".quiz-opt").forEach((lbl) => lbl.classList.remove("selected"));
      resultEl.style.display = "none";
      resultEl.innerHTML = "";
      updateQuizProgress();
    });

    document.getElementById("btn-quiz-eval").addEventListener("click", () => {
      const a1 = quizBox.querySelector("input[name='quiz-q1']:checked")?.value;
      const a2 = quizBox.querySelector("input[name='quiz-q2']:checked")?.value;
      const a3 = quizBox.querySelector("input[name='quiz-q3']:checked")?.value;
      if (!a1 || !a2 || !a3) {
        resultEl.style.display = "block";
        resultEl.innerHTML = `<div class="callout callout-warn" style="margin:.75rem 0 0">Responda às <strong>3 perguntas</strong> acima para ver seu perfil econômico e testar no simulador.</div>`;
        return;
      }

      const counts = { orto: 0, hib: 0, hetero: 0 };
      [a1, a2, a3].forEach((v) => (counts[v] += 1));

      let perfilKey = "hib";
      if (counts.orto >= 2) perfilKey = "orto";
      else if (counts.hetero >= 2) perfilKey = "hetero";

      const perfis = {
        orto: {
          titulo: "Perfil mais próximo da visão Ortodoxa / Fiscalista",
          badge: "badge-amber",
          resumo: "Você prioriza credibilidade das contas públicas, controle da dívida e queda sustentável dos juros como base para o setor privado investir e gerar empregos.",
          forte: "Protege o país contra crises de juros altos e desancoragem da inflação; no Estudo 03, os 3 ajustes fiscais mais bem-sucedidos (Suécia, Canadá e Irlanda 87) cortaram gasto corrente e derrubaram juros pela metade.",
          estresse: "Crítica mais forte do outro lado: cortar gastos sem preservar obras (GND 4) e sem reformas de produtividade pode gerar recessão, sufocar serviços públicos (como na EC 143 parcial) e reduzir a renda dos mais pobres.",
          btn1Preset: "suecia_canada",
          btn1Lens: "NK",
          btn1Label: "Aplicar plano Ortodoxo (ver pela minha lente)",
          btn2Preset: "suecia_canada",
          btn2Lens: "ambas",
          btn2Label: "Comparar meu plano nas 2 visões",
        },
        hib: {
          titulo: "Perfil Pragmático / Híbrido",
          badge: "badge-emerald",
          resumo: "Você vê valor em organizar o Estado e cortar privilégios, mas sem abrir mão de investir em infraestrutura, produtividade e redução dos juros bancários.",
          forte: "Na simulação v6.2, combina instrumentos que entregam ganhos de PIB (+10,3% a +13,5%) e renda nos 40% mais pobres (+10% a +13%) sob AMBAS as escolas econômicas, desligando o gatilho da dívida em 2032.",
          estresse: "Crítica mais forte dos dois lados: exige alto capital político por 10 anos; ortodoxos temem que o Fundo de Obras vire exceção fora do teto, e heterodoxos temem que as travas fiscais comprimam serviços caso o Congresso barre o corte de renúncias.",
          btn1Preset: "pacto_hibrido",
          btn1Lens: "ambas",
          btn1Label: "Aplicar plano Híbrido (comparar as 2 visões)",
          btn2Preset: "ec143_asfixia",
          btn2Lens: "ambas",
          btn2Label: "Testar o risco oposto (Ajuste Incompleto 40%)",
        },
        hetero: {
          titulo: "Perfil mais próximo da visão Desenvolvimentista / Heterodoxa",
          badge: "badge-teal",
          resumo: "Você enxerga juros excessivos, queda das obras públicas e desindustrialização como os maiores freios do Brasil — e aposta no papel indutor do Estado e do crédito produtivo.",
          forte: "Reconhece que o investimento público físico (0,55% PIB) está historicamente deprimido e que juros de quase 9% do PIB alimentam a própria dívida; obras bem selecionadas podem puxar o investimento privado complementar.",
          estresse: "Crítica mais forte do outro lado: expandir gastos sem âncora fiscal nem ganho de produtividade pode elevar o prêmio de risco, manter os juros altos (NK) e fazer a dívida disparar, corroendo a renda pela inflação.",
          btn1Preset: "desenvolvimentista",
          btn1Lens: "SFC",
          btn1Label: "Aplicar plano Desenvolvimentista (ver pela minha lente)",
          btn2Preset: "desenvolvimentista",
          btn2Lens: "ambas",
          btn2Label: "Comparar meu plano nas 2 visões",
        },
      };

      const pf = perfis[perfilKey];
      resultEl.style.display = "block";
      resultEl.innerHTML = `
        <div class="quiz-result-box">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.45rem">
            <h4 style="margin:0;font-family:var(--font-serif);font-size:1.02rem">${pf.titulo}</h4>
            <span class="badge ${pf.badge}">Resultado Apartidário</span>
          </div>
          <p style="font-size:.83rem;color:var(--ink-soft);margin:.45rem 0 0">${pf.resumo}</p>
          <div class="quiz-result-cols">
            <div style="background:#fff;border:1px solid #cce3d8;border-left:4px solid var(--emerald);border-radius:8px;padding:.68rem .78rem">
              <strong style="color:var(--emerald);font-size:.78rem">Ponto forte da sua visão</strong>
              <p style="margin:.3rem 0 0;font-size:.8rem;color:var(--ink-soft)">${pf.forte}</p>
            </div>
            <div style="background:#fff;border:1px solid #f0d2b6;border-left:4px solid var(--amber);border-radius:8px;padding:.68rem .78rem">
              <strong style="color:var(--amber);font-size:.78rem">Teste de estresse (crítica mais forte do outro lado)</strong>
              <p style="margin:.3rem 0 0;font-size:.8rem;color:var(--ink-soft)">${pf.estresse}</p>
            </div>
          </div>
          <div class="quiz-actions">
            <button type="button" class="btn btn-primary btn-sm" data-quiz-apply="mine">${pf.btn1Label}</button>
            <button type="button" class="btn btn-sm" data-quiz-apply="opp">${pf.btn2Label}</button>
          </div>
        </div>
      `;

      const irParaSimuladorComPerfil = (preset, lens) => {
        const linkSim = document.querySelector('.tabs-bar a.tab-btn[data-tab="tab-simulador"]');
        if (linkSim && linkSim.getAttribute("href") && window.MBC_INITIAL_TAB && window.MBC_INITIAL_TAB !== "tab-simulador") {
          const qs = new URLSearchParams({ perfil: perfilKey, preset, lens }).toString();
          window.location.href = `${linkSim.getAttribute("href")}?${qs}#sim-profile-banner`;
          return;
        }
        simState.activeProfile = perfilKey;
        if (typeof globalSwitchTab === "function") globalSwitchTab("tab-simulador", false);
        applySimPreset(preset, "sim-profile-banner", lens);
      };

      resultEl.querySelector("[data-quiz-apply='mine']").addEventListener("click", () => {
        irParaSimuladorComPerfil(pf.btn1Preset, pf.btn1Lens);
      });
      resultEl.querySelector("[data-quiz-apply='opp']").addEventListener("click", () => {
        irParaSimuladorComPerfil(pf.btn2Preset, pf.btn2Lens);
      });
    });
  }

  function renderSimTable(res) {
    const sfc = res.SFC.series;
    const nk = res.NK.series;
    document.getElementById("sim-table-body").innerHTML = sfc
      .map((r, i) => {
        const n = nk[i];
        const custAlert = r.custeio < 0.51 || n.custeio < 0.51;
        return `<tr class="${i === sfc.length - 1 ? "row-highlight" : ""}">
          <td><strong>${r.ano}</strong></td><td class="num">${fmt(r.Y, 1)}</td><td class="num">${fmt(n.Y, 1)}</td>
          <td class="num">${fmt(r.dbgg, 1)}%</td><td class="num">${fmt(n.dbgg, 1)}%</td>
          <td class="num">${fmt(r.r, 2)}%</td><td class="num">${fmt(n.r, 2)}%</td>
          <td class="num">${fmtSigned(n.primario, 2, "%")}</td>
          <td class="num" style="${custAlert ? "color:#c83e3b;font-weight:700" : ""}">${fmt(r.custeio, 2)}%</td>
          <td class="num">${fmt(r.renda40, 1)} | ${fmt(n.renda40, 1)}</td>
          <td>${r.gatilho ? "ON" : "OFF"} | ${n.gatilho ? "ON" : "OFF"}</td>
        </tr>`;
      })
      .join("");
  }

  // ========================================================================
  // 7. ABA 3 — SUPERÁVIT/DÉFICIT VS. JUROS (ESTUDO 05 — NOVO!)
  // ========================================================================
  const e05State = {
    period: "2000_2024",
    xAxis: "primario",
    decompWin: "2000–2024 (25 anos)",
  };

  function initAba3Estudo05() {
    const e05 = DATA.estudo05;
    if (!e05) return;

    // 4 KPIs de destaque
    const kpis = [
      { kicker: "Juro Real Política (2000–24)", big: "+5,66% vs. +0,84%", desc: "Brasil lidera isolado entre 16 países (+4,82 p.p. acima dos 15 pares; +3,5 p.p. acima do 2º, México).", cls: "accent-coral" },
      { kicker: "Era de Superávit (1999–2013)", big: "+2,91% / 9,03%", desc: "15 anos seguidos de superávit (BCB 5793) conviveram com juro real ex-ante médio de 9,03% (caiu de 13,8% a 6,0%).", cls: "accent-amber" },
      { kicker: "Efeito Bumerangue (LP Brasil)", big: "+0,48 a +0,60 p.p.", desc: "+1 p.p. no Juro Real Ex-Ante sobe a Conta de Juros em +0,55 p.p. PIB até 12 tri (p<0,001); Primário → Ex-Ante é nulo.", cls: "" },
      { kicker: '"Resíduo Brasil" (2000–24)', big: "+3,29 a +4,08 p.p.", desc: "80% a 91% do excesso de juro do Brasil NÃO é explicado por primário, DBGG, inflação, poupança ou EUA!", cls: "accent-indigo" },
    ];
    document.getElementById("e05-kpis-grid").innerHTML = kpis
      .map((k) => `<div class="node-card ${k.cls}"><span class="node-kicker">${k.kicker}</span><div class="node-big">${k.big}</div><p class="node-desc">${k.desc}</p></div>`)
      .join("");

    // 4 Regimes Brasil (1999–2026*)
    const regs = e05.regimes_brasil.slice(0, 4);
    const acc = ["", "accent-emerald", "accent-amber", "accent-coral"];
    document.getElementById("e05-regimes-grid").innerHTML = regs
      .map(
        (r, i) => `
      <div class="node-card ${acc[i]}">
        <span class="node-kicker">${r.regime}</span>
        <div class="node-big">${fmt(r.juro_real_exante_swap_pct, 2)}% <span style="font-size:.72rem;font-weight:600;color:var(--muted)">ex-ante</span></div>
        <p class="node-desc">
          Primário BCB: <strong>${fmtSigned(r.primario_bcb5793_pct_pib, 2, "%")}</strong> · Juros NFSP: <strong>${fmt(r.juros_nfsp_bcb_pct_pib, 2)}%</strong> · EMBI: <strong>${fmt(r.embi_bps, 0)} bps</strong>${r.dbgg_fim_pct_pib ? ` · DBGG fim: <strong>${fmt(r.dbgg_fim_pct_pib, 1)}%</strong>` : ""}.
        </p>
      </div>`
      )
      .join("");

    // Eventos dos pills do Scatter
    document.querySelectorAll("#e05-scatter-period .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e05-scatter-period .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e05State.period = btn.dataset.val;
        renderE05Scatter();
      });
    });
    document.querySelectorAll("#e05-scatter-x .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e05-scatter-x .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e05State.xAxis = btn.dataset.val;
        renderE05Scatter();
      });
    });

    // Eventos dos pills da Decomposição
    document.querySelectorAll("#e05-decomp-win .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e05-decomp-win .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e05State.decompWin = btn.dataset.val;
        renderE05Decomp();
      });
    });

    // CSV Downloads
    const dlE05 = () => downloadText("estudo05_16paises_2000_2024.csv", toCSV(e05.paises_2000_2024, Object.keys(e05.paises_2000_2024[0])), "text/csv;charset=utf-8");
    document.getElementById("btn-csv-e05").addEventListener("click", dlE05);
    document.getElementById("btn-csv-e05-tbl").addEventListener("click", dlE05);

    renderE05Scatter();
    renderE05Decomp();
    renderE05LP();
    renderE05Table();
  }

  function renderE05Scatter() {
    const e05 = DATA.estudo05;
    const rows = e05State.period === "2000_2024" ? e05.paises_2000_2024 : e05.paises_2015_2024;
    const isPrim = e05State.xAxis === "primario";
    const pLabel = e05State.period === "2000_2024" ? "2000–2024" : "2015–2024";

    document.getElementById("e05-scatter-sub").textContent = isPrim
      ? `Médias ${pLabel}: Resultado Primário (% PIB) vs. Juro Real de Política (BIS). Repare que países com grandes déficits (EUA, Japão, França, Índia) têm juros bem menores que o Brasil.`
      : `Médias ${pLabel}: Dívida Bruta DBGG (% PIB) vs. Juro Real de Política (BIS). Avançados com moeda de reserva sustentam dívidas de 90%–210% a juros negativos; o Brasil fica isolado no topo.`;

    renderLegend("legend-e05-scatter", [
      { label: "Brasil (Destaque)", color: COLORS.coral, dot: true },
      { label: "8 Emergentes Pares", color: COLORS.amber, dot: true },
      { label: "7 Países Avançados", color: COLORS.indigo, dot: true },
      { label: "Turquia (Outlier 2021–24)", color: COLORS.purple, dot: true },
    ]);

    const pts = rows.map((r) => {
      const isBra = r.pais_iso3 === "BRA";
      const isTur = r.pais_iso3 === "TUR";
      const isAdv = r.grupo === "Avançado";
      const xVal = isPrim ? (isBra && r.primario_bra_bcb_pct !== null ? r.primario_bra_bcb_pct : r.primario_imf_pct) : r.dbgg_imf_pct;
      const color = isBra ? COLORS.coral : isTur ? COLORS.purple : isAdv ? COLORS.indigo : COLORS.amber;
      const braNote = isBra && isPrim ? `<div class="tt-row"><span>Primário IMF (juros brutos)</span><strong>${fmtSigned(r.primario_imf_pct, 2, "%")}</strong></div>` : "";
      const turNote = isTur ? `<div style="margin-top:4px;color:#f5c878;font-size:.72rem">⚠️ Outlier 2021–24: cortes heterodoxos sob inflação extrema.</div>` : "";
      return {
        x: xVal,
        y: r.juro_real_politica_bis_pct,
        color,
        highlight: isBra,
        outlier: isTur,
        shortLabel: isBra ? "BRASIL" : isTur ? "TUR*" : r.pais_iso3,
        tooltipHtml: `
          <div class="tt-head">${r.pais_nome} (${r.grupo} · ${pLabel})</div>
          <div class="tt-row"><span>Juro Real Política (BIS)</span><strong>${fmtSigned(r.juro_real_politica_bis_pct, 2, "%")}</strong></div>
          <div class="tt-row"><span>${isBra && isPrim ? "Primário Oficial BCB 5793" : "Primário IMF (% PIB)"}</span><strong>${fmtSigned(isBra && r.primario_bra_bcb_pct !== null ? r.primario_bra_bcb_pct : r.primario_imf_pct, 2, "%")}</strong></div>
          ${braNote}
          <div class="tt-row"><span>DBGG (% PIB)</span><strong>${fmt(r.dbgg_imf_pct, 1)}%</strong></div>
          <div class="tt-row"><span>Poupança Bruta (% PIB)</span><strong>${fmt(r.poupanca_wdi_pct, 1)}%</strong></div>
          ${r.juro_real_10y_fred_pct !== null ? `<div class="tt-row"><span>Juro Real 10Y (FRED)</span><strong>${fmtSigned(r.juro_real_10y_fred_pct, 2, "%")}</strong></div>` : ""}
          ${turNote}
        `,
      };
    });

    renderScatterChart("chart-e05-scatter", {
      points: pts,
      xLabel: isPrim ? "Resultado Primário Médio (% PIB · Brasil = BCB 5793)" : "Dívida Bruta Média — DBGG (% PIB)",
      yLabel: "Juro Real de Política BIS (% a.a.)",
      xDec: isPrim ? 1 : 0,
    });
  }

  function renderE05Decomp() {
    const e05 = DATA.estudo05;
    const row = e05.decomposicao_residuo.find(
      (r) => r.benchmark === "Bench_15_Paises" && r.janela === e05State.decompWin && r.criterio_fiscal_bra === "BRA_BCB5793_DBGG"
    );
    if (!row) return;

    document.getElementById("e05-decomp-sub").textContent =
      `${row.janela}: Brasil observou ${fmt(row.juro_obs_bra_pct, 2)}% vs. ${fmt(row.juro_previsto_pares_pct, 2)}% previsto pelos outros 15 países → Resíduo Brasil = +${fmt(row.residuo_brasil_nao_explicado_pp, 2)} p.p. (${fmt(row.pct_excesso_residuo_brasil, 1)}% do excesso!).`;

    const labels = ["Fiscal (Prim+DBGG)", "Inflação + Vol.", "Baixa Poupança", "Cresc. + EUA", "Status Emerg.", "RESÍDUO BRASIL"];
    const vals = [
      row.contrib_fiscal_total_pp,
      row.contrib_inflacao_vol_pp,
      row.contrib_poupanca_pp,
      row.contrib_cresc_juroeua_pp,
      row.contrib_status_emergente_pp,
      row.residuo_brasil_nao_explicado_pp,
    ];
    const barColors = [COLORS.indigo, COLORS.slate, COLORS.amber, COLORS.teal, COLORS.purple, COLORS.coral];

    renderLegend("legend-e05-decomp", [
      { label: `Excesso total vs. 15 pares: +${fmt(row.excesso_vs_pares_pp, 2)} p.p.`, color: COLORS.ink },
      { label: `Resíduo Brasil não explicado: +${fmt(row.residuo_brasil_nao_explicado_pp, 2)} p.p.`, color: COLORS.coral },
    ]);

    renderGroupedBarChart("chart-e05-decomp", {
      labels,
      ySuffix: " p.p.",
      showValueLabels: true,
      series: [{ label: "Contribuição (p.p.)", color: COLORS.teal, colorFn: (v, i) => barColors[i], values: vals }],
    });
  }

  function renderE05LP() {
    const lp = DATA.estudo05.lp_bumerangue;
    const sBum = lp.filter((r) => r.choque === "d_exante_swap" && r.resposta === "juros_nfsp");
    const sPrim = lp.filter((r) => r.choque === "d_primario" && r.resposta === "juro_exante_swap");
    const sDbgg = lp.filter((r) => r.choque === "d_dbgg" && r.resposta === "juro_exante_swap");
    const labels = sBum.map((r) => (isCitizenMode() ? `${r.horizonte}t` : `h=${r.horizonte}`));

    renderLegend("legend-e05-lp", [
      { label: "+1 p.p. Juro Ex-Ante → Conta de Juros (% PIB, sig. 1%–5%)", color: COLORS.coral },
      { label: "+1 p.p. Primário → Juro Ex-Ante (não sig.)", color: COLORS.teal, dashed: true },
      { label: "+1 p.p. DBGG → Juro Ex-Ante (não sig.)", color: COLORS.amber, dashed: true },
    ]);

    renderLineChart("chart-e05-lp", {
      labels,
      ySuffix: " p.p.",
      yDec: 2,
      refLines: [{ value: 0, color: COLORS.ink, label: "Efeito Zero", dash: "3,3" }],
      series: [
        { label: "Juro Ex-Ante → Conta Juros", color: COLORS.coral, width: 2.9, values: sBum.map((r) => r.beta) },
        { label: "Primário → Juro Ex-Ante", color: COLORS.teal, dashed: true, values: sPrim.map((r) => r.beta) },
        { label: "DBGG → Juro Ex-Ante", color: COLORS.amber, dashed: true, values: sDbgg.map((r) => r.beta) },
      ],
    });
  }

  function renderE05Table() {
    const rows = DATA.estudo05.paises_2000_2024;
    document.getElementById("e05-paises-table-body").innerHTML = rows
      .map(
        (r) => `
      <tr class="${r.pais_iso3 === "BRA" ? "row-highlight" : r.pais_iso3 === "TUR" ? "row-alert" : ""}">
        <td><strong>${r.pais_nome}</strong>${r.pais_iso3 === "TUR" ? " ⚠️" : ""}</td>
        <td><span class="badge ${r.grupo === "Avançado" ? "badge-indigo" : "badge-amber"}">${r.grupo}</span></td>
        <td class="num">${fmtSigned(r.primario_imf_pct, 2)}${r.primario_bra_bcb_pct !== null ? ` <small>(BCB: ${fmtSigned(r.primario_bra_bcb_pct, 2)})</small>` : ""}</td>
        <td class="num">${fmtSigned(r.nominal_imf_pct, 2)}</td>
        <td class="num">${fmt(r.dbgg_imf_pct, 1)}%</td>
        <td class="num">${fmt(r.desp_juros_imf_pct, 2)}%</td>
        <td class="num">${fmt(r.inflacao_media_pct, 2)}% / ${fmt(r.inflacao_dp_pp, 2)}</td>
        <td class="num">${fmt(r.poupanca_wdi_pct, 1)}%</td>
        <td class="num"><strong>${fmtSigned(r.juro_real_politica_bis_pct, 2, "%")}</strong></td>
        <td class="num">${r.juro_real_10y_fred_pct !== null ? fmtSigned(r.juro_real_10y_fred_pct, 2, "%") : "—"}</td>
      </tr>`
      )
      .join("");
  }

  // ========================================================================
  // 8. ABA 4 — PRODUTIVIDADE, POUPANÇA & SALÁRIO MÍNIMO (ESTUDO 06 — NOVO!)
  // ========================================================================
  const e06State = {
    prodMode: "ga",
    poupMode: "godley",
    e09MoedaMode: "bcb",
    e09FbkfMode: "shapley",
    smRegra: "Regra4B_Produtividade_Desvinc_Parcial_GND4",
    smSchool: "ambas",
  };

  function initAba4Estudo06() {
    const e06 = DATA.estudo06;
    if (!e06) return;

    // 4 KPIs grandes no topo
    const kpis = [
      { kicker: "Paradoxo Cap. Humano", big: "1º Educ. | 11º PTF", desc: "Brasil é 1º/11 em escolaridade (+1,11 p.p.), mas último em PTF (-0,87 p.p.) e 10º/11 em patentes/P&D (22,7).", cls: "accent-coral" },
      { kicker: "Espelho da Poupança (26*)", big: "23,6% Priv | -8,96% Púb", desc: "Conta de juros (8,99%) destrói a poupança pública e infla a poupança financeira privada sem virar FBKF (16,2%).", cls: "accent-amber" },
      { kicker: "SM vs. Produtividade", big: "+167% vs. +26,5%", desc: "SM real saltou de R$ 617 a R$ 1.648 (1995–26*); Gini caiu -9,2 pts e desemprego está em 5,1%–5,5%.", cls: "accent-emerald" },
      { kicker: "Bloco Fiscal Vinculado SM", big: "9,87% do PIB", desc: "RGPS (8,15%) + BPC (1,02%) + Abono/Seguro (0,70%). Cada +1% real no SM custa +0,070% do PIB.", cls: "accent-indigo" },
    ];
    document.getElementById("e06-kpis-grid").innerHTML = kpis
      .map((k) => `<div class="node-card ${k.cls}"><span class="node-kicker">${k.kicker}</span><div class="node-big">${k.big}</div><p class="node-desc">${k.desc}</p></div>`)
      .join("");

    // Bind toggles Produtividade
    document.querySelectorAll("#e06-prod-mode .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e06-prod-mode .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e06State.prodMode = btn.dataset.val;
        renderE06Prod();
      });
    });

    // Bind toggles Poupança
    document.querySelectorAll("#e06-poup-mode .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e06-poup-mode .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e06State.poupMode = btn.dataset.val;
        renderE06Poup();
      });
    });

    // Bind toggles Estudo 09 (Moeda Endógena & FBKF/FGV)
    document.querySelectorAll("#e09-moeda-mode .pill-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.classList.contains("active") ? "true" : "false");
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e09-moeda-mode .pill-btn").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        e06State.e09MoedaMode = btn.dataset.val;
        renderE09Moeda();
      });
    });
    document.querySelectorAll("#e09-fbkf-mode .pill-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.classList.contains("active") ? "true" : "false");
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e09-fbkf-mode .pill-btn").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        e06State.e09FbkfMode = btn.dataset.val;
        renderE09Fbkf();
      });
    });

    // Bind toggles Comparador 5 Regras SM
    document.querySelectorAll("#e06-sm-regras-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e06-sm-regras-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e06State.smRegra = btn.dataset.regra;
        renderE06SmComparator();
      });
    });
    document.querySelectorAll("#e06-sm-school-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e06-sm-school-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e06State.smSchool = btn.dataset.school;
        renderE06SmComparator();
      });
    });

    // Downloads CSV
    const dlGa = () => downloadText("estudo06_growth_accounting_11paises.csv", toCSV(e06.growth_accounting, Object.keys(e06.growth_accounting[0])), "text/csv;charset=utf-8");
    const dlSm = () => downloadText("estudo06_simulacao_5regras_sm_2036.csv", toCSV(e06.sim_5regras_sm, Object.keys(e06.sim_5regras_sm[0])), "text/csv;charset=utf-8");
    document.getElementById("btn-csv-e06-ga").addEventListener("click", dlGa);
    document.getElementById("btn-csv-e06-sm").addEventListener("click", dlSm);
    document.getElementById("btn-csv-e06-sm-tbl").addEventListener("click", dlSm);

    renderE06Prod();
    renderE06Poup();
    renderE06GrangerCard();
    renderE09Moeda();
    renderE09Fbkf();
    renderE06SmHist();
    renderE06SmComparator();
    renderE06SmTable();
  }

  function renderE06Prod() {
    const e06 = DATA.estudo06;
    if (e06State.prodMode === "ga") {
      const rows = e06.growth_accounting.filter((r) => r.pais_iso3 !== "BRA_14_23").slice().sort((a, b) => b.residuo_ptf_calc_pp - a.residuo_ptf_calc_pp);
      document.getElementById("e06-prod-sub").textContent =
        "Growth Accounting (1991–2023, p.p. a.a.): Brasil lidera em Capital Humano (+1,11 p.p.), mas amarga o último lugar em PTF (-0,87 p.p., piorando para -1,94 p.p. em 2014–23).";
      document.getElementById("e06-prod-src").textContent = "Fonte: Penn World Table 11.0 via FRED (Estudo 06 Bloco 1).";
      renderLegend("legend-e06-prod", [
        { label: "Contrib. Capital Humano (p.p./ano)", color: COLORS.indigo },
        { label: "Contrib. Capital Físico (p.p./ano)", color: COLORS.amber },
        { label: "Resíduo PTF — Eficiência (p.p./ano)", color: COLORS.teal },
      ]);
      renderGroupedBarChart("chart-e06-prod", {
        labels: rows.map((r) => r.pais_iso3),
        fullLabels: rows.map((r) => `${r.pais_nome} (PIB: ${fmtSigned(r.pib_log_aa_pct, 2, "% a.a.")} · Patentes/1% P&D: ${fmt(r.patentes_por_1pct_pd, 1)})`),
        ySuffix: " p.p.",
        series: [
          { label: "Capital Humano", color: COLORS.indigo, values: rows.map((r) => r.contrib_cap_humano_pp) },
          { label: "Capital Físico", color: COLORS.amber, values: rows.map((r) => r.contrib_capital_pp) },
          { label: "PTF (Resíduo)", color: COLORS.teal, colorFn: (v) => (v < 0 ? COLORS.coral : COLORS.teal), values: rows.map((r) => r.residuo_ptf_calc_pp) },
        ],
      });
    } else if (e06State.prodMode === "ss") {
      const rows = e06.shift_share.filter((r) => !r.pais_iso3.startsWith("BRA_"));
      document.getElementById("e06-prod-sub").textContent =
        "Shift-Share Setorial (McMillan & Rodrik, 1991–2024, p.p. a.a.): Brasil teve baixo ganho Within (+0,80 p.p.) e mudança estrutural Between nula (-0,01 p.p.; -0,05 p.p. em 2015–24).";
      document.getElementById("e06-prod-src").textContent = "Fonte: World Bank WDI / OIT (Agro, Indústria Total e Serviços, erro de identidade < 10⁻⁴).";
      renderLegend("legend-e06-prod", [
        { label: "Efeito Within — Eficiência Intra-Setorial (p.p./ano)", color: COLORS.teal },
        { label: "Efeito Between — Mudança Estrutural (p.p./ano)", color: COLORS.amber },
      ]);
      renderGroupedBarChart("chart-e06-prod", {
        labels: rows.map((r) => r.pais_iso3),
        fullLabels: rows.map((r) => `${r.pais_nome} (${r.periodo} · CAGR: ${fmtSigned(r.cagr_aa_pct, 2, "%")})`),
        ySuffix: " p.p.",
        series: [
          { label: "Within (Intra-Setorial)", color: COLORS.teal, values: rows.map((r) => r.within_aa_pp) },
          { label: "Between (Mudança Estrutural)", color: COLORS.amber, colorFn: (v) => (v < 0 ? COLORS.coral : COLORS.amber), values: rows.map((r) => r.between_aa_pp) },
        ],
      });
    } else {
      const sfc = e06.sim_4motores.filter((r) => r.modelo === "Modelo_A_SFC" && r.cenario !== "Base_Inercia");
      const nk = e06.sim_4motores.filter((r) => r.modelo === "Modelo_B_NK" && r.cenario !== "Base_Inercia");
      const nice = {
        Motor1_Reforma_Tributaria_Alocacao: "M1: Reforma Trib.",
        Motor2_Infraestrutura_GND4: "M2: Obras GND 4",
        Motor3_Credito_Produtivo_Spread: "M3: Spread -6 p.p.",
        Motor4_Pacote_Completo_Salto_PTF: "M4: Pacote Completo",
      };
      document.getElementById("e06-prod-sub").textContent =
        "Simulação 2027–2036 (Δ PIB em 2036 vs. Inércia): nenhum motor isolado supera +5,3%; combinando os 3 + P&D/Educação Técnica sob âncora fiscal, o PIB salta +14,6% a +15,7%!";
      document.getElementById("e06-prod-src").textContent = "Fonte: Simulação dual SFC vs. NK do Estudo 06 Bloco 1 (calibrada ao baseline fim de 2026).";
      renderLegend("legend-e06-prod", [
        { label: "Δ PIB 2036 — Modelo A (SFC)", color: COLORS.teal },
        { label: "Δ PIB 2036 — Modelo B (NK)", color: COLORS.amber },
      ]);
      renderGroupedBarChart("chart-e06-prod", {
        labels: sfc.map((r) => nice[r.cenario] || r.cenario),
        ySuffix: "%",
        showValueLabels: true,
        series: [
          { label: "Δ PIB 2036 (SFC)", color: COLORS.teal, values: sfc.map((r) => r.dPIB_vs_base_pct) },
          { label: "Δ PIB 2036 (NK)", color: COLORS.amber, values: nk.map((r) => r.dPIB_vs_base_pct) },
        ],
      });
    }
  }

  function renderE06Poup() {
    const e06 = DATA.estudo06;
    const e09 = DATA.estudo09;
    if (e06State.poupMode === "godley" && e09 && Array.isArray(e09.balancos_godley)) {
      const rows = e09.balancos_godley;
      document.getElementById("e06-poup-sub").textContent =
        "Balanços Setoriais de Wynne Godley (2002–2026*, erro = 0,00): SF_priv + SF_pub + SF_ext ≡ 0. No auge da FBKF (2010–13), o setor privado operou em déficit financeiro; em 2023–26*, juros de 8,99% inflaram SF_priv a +7,15% PIB.";
      renderLegend("legend-e06-poup", [
        { label: "Saldo Financeiro Privado (% PIB)", color: COLORS.teal },
        { label: "Saldo Setor Público — Nominal (% PIB)", color: COLORS.coral },
        { label: "Saldo Resto do Mundo (-TC, % PIB)", color: COLORS.amber },
      ]);
      renderLineChart("chart-e06-poup", {
        labels: rows.map((r) => String(r.periodo)),
        ySuffix: "%",
        refLines: [{ value: 0, color: COLORS.ink, label: "0% PIB", dash: "3,3" }],
        series: [
          { label: "Saldo Privado (SF_priv)", color: COLORS.teal, width: 2.7, values: rows.map((r) => r.SF_priv_pct_pib) },
          { label: "Saldo Público (SF_pub)", color: COLORS.coral, width: 2.5, values: rows.map((r) => r.SF_pub_pct_pib) },
          { label: "Setor Externo (SF_ext)", color: COLORS.amber, width: 2.2, dashed: true, values: rows.map((r) => r.SF_ext_bcb_pct_pib) },
        ],
      });
    } else if (e06State.poupMode === "hist") {
      const rows = e06.poupanca_brasil.filter((r) => r.poupanca_publica_gnd4_pct !== null);
      document.getElementById("e06-poup-sub").textContent =
        "Contas Nacionais Brasil (2003–2026*, % PIB): a poupança pública contábil caiu a -8,96% acompanhando os juros (8,99%), enquanto a privada subiu a 23,6% sem virar FBKF física.";
      renderLegend("legend-e06-poup", [
        { label: "Poupança Privada Implícita (% PIB)", color: COLORS.teal },
        { label: "Poupança Bruta Total IBGE (% PIB)", color: COLORS.indigo },
        { label: "Poupança Pública Est. (% PIB)", color: COLORS.coral },
      ]);
      renderLineChart("chart-e06-poup", {
        labels: rows.map((r) => r.periodo.split(" ")[0]),
        ySuffix: "%",
        refLines: [{ value: 0, color: COLORS.ink, label: "0% PIB", dash: "3,3" }],
        series: [
          { label: "Poupança Privada Implícita", color: COLORS.teal, values: rows.map((r) => r.poupanca_privada_impl_pct) },
          { label: "Poupança Bruta Total", color: COLORS.indigo, width: 2.7, values: rows.map((r) => r.poupanca_bruta_ibge_pct) },
          { label: "Poupança Pública (GND 4)", color: COLORS.coral, width: 2.7, values: rows.map((r) => r.poupanca_publica_gnd4_pct) },
        ],
      });
    } else {
      const sfc = e06.sim_poupanca.filter((r) => r.modelo === "Modelo_A_SFC");
      const nk = e06.sim_poupanca.filter((r) => r.modelo === "Modelo_B_NK");
      const labels = ["Base Inércia", "P1: Arrocho Consumo", "P2: Juros Baixos + Obras"];
      document.getElementById("e06-poup-sub").textContent =
        "Simulação 2036 (Estudo 06): P1 (arrocho popular) gera Paradoxo da Parcimônia; P2 combina queda de juros/spread + obras + ajuste primário — ver ressalva do Estudo 09 sobre o papel de juros/crédito vs. aperto primário.";
      renderLegend("legend-e06-poup", [
        { label: "Poupança Bruta 2036 (SFC)", color: COLORS.teal },
        { label: "Poupança Bruta 2036 (NK)", color: COLORS.amber },
        { label: "FBKF 2036 (NK)", color: COLORS.emerald },
      ]);
      renderGroupedBarChart("chart-e06-poup", {
        labels,
        ySuffix: "%",
        showValueLabels: true,
        series: [
          { label: "Poupança Bruta (SFC)", color: COLORS.teal, values: sfc.map((r) => r.poup_bruta_2036_pct) },
          { label: "Poupança Bruta (NK)", color: COLORS.amber, values: nk.map((r) => r.poup_bruta_2036_pct) },
          { label: "FBKF 2036 (NK)", color: COLORS.emerald, values: nk.map((r) => r.fbkf_2036_pct) },
        ],
      });
    }
  }

  function renderE06GrangerCard() {
    document.getElementById("e06-granger-card").innerHTML = `
      <span class="badge badge-indigo">Re-auditoria · Estudo 09 (11 Países &amp; Brasil)</span>
      <h4 style="margin:.55rem 0 .4rem;font-family:var(--font-serif)">Poupança Prévia ou Financiamento &amp; Demanda? O que os Dados Realmente Mostram</h4>
      <p style="font-size:.82rem;color:#3a4650;margin:0 0 .6rem">
        <strong>Nota de rigor (Estudo 09):</strong> a tese de que "poupança prévia financia investimento" é dos <em>Fundos Emprestáveis</em> — e <strong>não</strong> de Solow (1956), que modela efeitos <em>reais de nível</em> sem moeda nem bancos. Re-auditamos o teste de Granger (1992–2025) e o cruzamos com os motores trimestrais da FBKF no Brasil (<code>2010Q1–2026Q3</code>):
      </p>
      <div class="case-stats" style="background:var(--bg);padding:.75rem;border-radius:8px;border:1px solid var(--border)">
        <div><span>Brasil Isolado (IBGE / WDI):</span><br/><strong style="color:${COLORS.coral}">Δ Poupança → Δ FBKF é NULO (p = 0,869 / 0,187)</strong></div>
        <div><span>Painel 11 Países (ctrl. ΔTC):</span><br/><strong style="color:${COLORS.teal}">ΔS → PIB some (p = 0,200); ΔFBKF → ΔS vira + (p = 0,036*)</strong></div>
        <div><span>Identidade Contábil (11p):</span><br/><strong>ΔS → ΔFBKF | ΔTC (F=25,6) = ΔEstoques (F=25,6)</strong></div>
        <div><span>Horse Race FBKF Brasil (M5):</span><br/><strong style="color:${COLORS.emerald}">Demanda (36,4%) + Crédito/Juros (28,5%) lideram</strong></div>
      </div>
      <p style="font-size:.80rem;color:#3a4650;margin:.6rem 0 0">
        <strong>Síntese plural:</strong> no Brasil, <em>poupança prévia</em> não precede investimento, e aperto primário puro não elevou a FBKF (<code>p = 0,327</code>). Já <strong>juros nominais/reais altos</strong> (<code>p = 0,004</code>), <strong>crédito livre</strong> e <strong>demanda</strong> dominam o ciclo (e <code>M4/Base</code> triplicou de <code>10,9x</code> a <code>36,9x</code>, evidenciando moeda endógena). <em>Contrapontos:</em> em pleno emprego, recursos reais e expectativas ainda limitam o gasto (visão NK), e booms de FBKF acima de 20% (<code>2010–2013</code>) geraram déficits externos de <code>3,2%–3,9%</code> PIB (restrição externa).
      </p>
    `;
  }

  function renderE09Moeda() {
    const e09 = DATA.estudo09;
    if (!e09 || !Array.isArray(e09.moeda_endogena)) return;
    const rows = e09.moeda_endogena.filter((r) => r.ano >= 2002);
    const subEl = document.getElementById("e09-moeda-sub");
    const takeEl = document.getElementById("e09-moeda-takeaway");

    if (e06State.e09MoedaMode === "bcb") {
      if (subEl) {
        subEl.textContent =
          "Passivo Interno Líquido do BCB (SGS 4516: Compromissadas + Depósitos Voluntários Remunerados + Base) vs. Base Monetária e Compromissadas Privadas M3 (% PIB, 2002–2026*).";
      }
      if (takeEl) {
        takeEl.innerHTML =
          "<strong>Em uma frase:</strong> Para defender a meta Selic, o BCB mantém um passivo interno de <strong>13,02% PIB (R$ 1,76 tri em 2026*)</strong> — sendo ~<strong>9,78% PIB</strong> de enxugamento remunerado —, muito acima da Base Monetária (3,24%) e das Compromissadas M3 privadas (1,19%).";
      }
      renderLegend("legend-e09-moeda", [
        { label: "Passivo Interno BCB — SGS 4516 (% PIB)", color: COLORS.coral },
        { label: "Enxugamento Remunerado Est. (Comprom./DVR)", color: COLORS.amber },
        { label: "Base Monetária (% PIB)", color: COLORS.teal },
        { label: "Compromissadas Privadas M3 (% PIB)", color: COLORS.indigo, dashed: true },
      ]);
      renderLineChart("chart-e09-moeda", {
        labels: rows.map((r) => String(r.periodo)),
        ySuffix: "%",
        series: [
          { label: "Passivo Interno BCB (4516)", color: COLORS.coral, width: 2.7, values: rows.map((r) => r.dlsp_interna_bcb_pct_pib) },
          { label: "Enxugamento BCB Est.", color: COLORS.amber, width: 2.3, values: rows.map((r) => r.enxugamento_bcb_est_pct_pib) },
          { label: "Base Monetária", color: COLORS.teal, width: 2.2, values: rows.map((r) => r.base_monetaria_pct_pib) },
          { label: "Compromissadas M3 (priv.)", color: COLORS.indigo, dashed: true, values: rows.map((r) => r.compromissadas_m3_pct_pib) },
        ],
      });
    } else {
      if (subEl) {
        subEl.textContent =
          "Moeda Endógena (2002–2026*): M4/PIB dobrou (53,7% → 119,5%) e Crédito/PIB subiu a 55,5% enquanto a Base Monetária caiu a 3,24% (M4/Base triplicou de 10,9x para 36,9x; ΔBase não causa ΔM4 nem ΔCrédito).";
      }
      if (takeEl) {
        takeEl.innerHTML =
          "<strong>Em uma frase:</strong> Bancos criam depósitos ao emprestar: a razão <code>M4/Base</code> saltou de <strong>10,9x para 36,9x</strong> sem nenhum multiplicador fixo de reservas (evidência brasileira de BoE 2014 / BIS / MMT).";
      }
      renderLegend("legend-e09-moeda", [
        { label: "M4 — Meios de Pagamento Amplos (% PIB)", color: COLORS.indigo },
        { label: "Crédito Total SFN (% PIB)", color: COLORS.emerald },
        { label: "Base Monetária (% PIB)", color: COLORS.coral },
      ]);
      renderLineChart("chart-e09-moeda", {
        labels: rows.map((r) => String(r.periodo)),
        ySuffix: "%",
        series: [
          { label: "M4 (% PIB)", color: COLORS.indigo, width: 2.7, values: rows.map((r) => r.m4_pct_pib) },
          { label: "Crédito Total (% PIB)", color: COLORS.emerald, width: 2.5, values: rows.map((r) => r.credito_total_pct_pib) },
          { label: "Base Monetária (% PIB)", color: COLORS.coral, width: 2.2, values: rows.map((r) => r.base_monetaria_pct_pib) },
        ],
      });
    }
  }

  function renderE09Fbkf() {
    const e09 = DATA.estudo09;
    if (!e09) return;
    const subEl = document.getElementById("e09-fbkf-sub");
    const takeEl = document.getElementById("e09-fbkf-takeaway");
    const srcEl = document.getElementById("e09-fbkf-src");

    if (e06State.e09FbkfMode === "shapley" && Array.isArray(e09.shapley_fbkf)) {
      const want = [
        { key: "A_Principal_Credito_GND4", lbl: "Principal (10–26)" },
        { key: "B_Com_Spread_Bancario", lbl: "c/ Spread (12–26)" },
        { key: "C_Janela_Longa_2004_2026", lbl: "Longo (04–26)" },
        { key: "F_Robustez_QoQ", lbl: "QoQ Estac." },
      ];
      const sel = want.map((w) => ({
        lbl: w.lbl,
        row: e09.shapley_fbkf.find((r) => r.especificacao === w.key),
      })).filter((x) => x.row);

      if (subEl) {
        subEl.textContent =
          "Decomposição exata de Shapley (% do R² total de M5) dos 4 blocos teóricos explicando o crescimento real da FBKF brasileira (OLS-HAC, preditores em t-1, incluindo robustez QoQ estacionária).";
      }
      if (takeEl) {
        takeEl.innerHTML =
          "<strong>Em uma frase:</strong> <strong>Demanda/Acelerador (36,4%–52,1% em YoY)</strong> e <strong>Crédito/Juros (28,5%–32,4%; líder em QoQ com 28,9%)</strong> dominam o investimento brasileiro; <strong>Poupança/Fiscal (12,3%–15,7% em YoY)</strong> fica em último lugar.";
      }
      if (srcEl) {
        srcEl.textContent = "Fonte: Estudo 09 Bloco 4 (bloco4_shapley_resumo.csv, OLS-HAC Newey-West sobre IBGE/BCB/RTN 2004Q1–2026Q3).";
      }
      const series = [
        { label: "M1: Demanda/Acelerador (%)", color: COLORS.teal, values: sel.map((x) => x.row.M1_Acelerador_Demanda_pct) },
        { label: "M2: Crédito & Juros (%)", color: COLORS.emerald, values: sel.map((x) => x.row.M2_Financiamento_Credito_Juros_pct) },
        { label: "M4: Restrição Externa (%)", color: COLORS.amber, values: sel.map((x) => x.row.M4_Restricao_Externa_pct) },
        { label: "M3: Poupança / Fiscal (%)", color: COLORS.coral, values: sel.map((x) => x.row.M3_Poupanca_Fiscal_pct) },
      ];
      renderLegend("legend-e09-fbkf", series);
      renderGroupedBarChart("chart-e09-fbkf", {
        labels: sel.map((x) => x.lbl),
        ySuffix: "%",
        showValueLabels: true,
        ariaLabel: "Placar Shapley dos 4 blocos determinantes da FBKF no Brasil",
        series,
      });
    } else if (Array.isArray(e09.invest_publico_amplo)) {
      const rows = e09.invest_publico_amplo.filter((r) => r.ano >= 1995);
      if (subEl) {
        subEl.textContent =
          "Investimento Público Consolidado (FGV IBRE 1995–2025, % PIB): União + Estados + Municípios (GG) + Estatais Federais (EPU) vs. Investimento Privado Implícito (FBCF - SP).";
      }
      if (takeEl) {
        takeEl.innerHTML =
          "<strong>Em uma frase:</strong> O investimento público total (União+Estados+Municípios+Estatais) caiu de <strong>4,72% PIB (2010)</strong> ao piso de <strong>1,94%–2,00% (2017/21)</strong> e reagiu para <strong>2,71%–3,05% (2024–25)</strong>. No teste de crowding-in/out (Bloco 5), não há crowding-out estatístico; pós-2008 há sinal positivo defasado (<code>+0,65, p=0,068</code>) enquanto juro real alto derruba o investimento privado (<code>p=0,003</code>).";
      }
      if (srcEl) {
        srcEl.textContent = "Fonte: Observatório de Política Fiscal — FGV IBRE (Série Histórica de Investimentos Públicos 1947–2025, Estudo 09 Bloco 5).";
      }
      renderLegend("legend-e09-fbkf", [
        { label: "Invest. Privado Implícito (FBCF - SP)", color: COLORS.indigo },
        { label: "Setor Público Total (GG + Estatais)", color: COLORS.teal },
        { label: "Governo Geral (União+Est.+Mun.)", color: COLORS.emerald },
        { label: "Estatais Federais (EPU)", color: COLORS.amber, dashed: true },
      ]);
      renderLineChart("chart-e09-fbkf", {
        labels: rows.map((r) => String(r.ano)),
        ySuffix: "%",
        series: [
          { label: "Invest. Privado Implícito", color: COLORS.indigo, width: 2.5, values: rows.map((r) => r.inv_privado_impl_pct_pib) },
          { label: "Setor Público Total (SP)", color: COLORS.teal, width: 2.7, values: rows.map((r) => r.inv_publico_total_sp_pct_pib) },
          { label: "Governo Geral (GG)", color: COLORS.emerald, width: 2.1, values: rows.map((r) => r.inv_gg_pct_pib) },
          { label: "Estatais Federais (EPU)", color: COLORS.amber, dashed: true, values: rows.map((r) => r.inv_epu_estatais_pct_pib) },
        ],
      });
    }
  }

  function renderE06SmHist() {
    const rows = DATA.estudo06.sm_evolucao;
    renderLegend("legend-e06-sm-hist", [
      { label: "Salário Mínimo Real (1995 = 100)", color: COLORS.teal },
      { label: "Produtividade do Trabalho (1995 = 100)", color: COLORS.amber },
      { label: "Índice de Gini WDI (escala 0–100)", color: COLORS.coral, dashed: true },
    ]);
    renderLineChart("chart-e06-sm-hist", {
      labels: rows.map((r) => String(r.ano)),
      yDec: 0,
      refLines: [{ value: 100, color: COLORS.slate, label: "1995 = 100", dash: "2,3" }],
      series: [
        { label: "SM Real (1995=100)", color: COLORS.teal, width: 2.7, values: rows.map((r) => r.sm_real_indice_1995_100) },
        { label: "Produtividade (1995=100)", color: COLORS.amber, width: 2.4, values: rows.map((r) => r.produtividade_indice_1995_100) },
        { label: "Índice de Gini (WDI)", color: COLORS.coral, dashed: true, values: rows.map((r) => r.gini_wdi) },
      ],
    });
  }

  function renderE06SmComparator() {
    const all = DATA.estudo06.sim_5regras_sm;
    const sfc = all.find((r) => r.regra === e06State.smRegra && r.modelo === "Modelo_A_SFC");
    const nk = all.find((r) => r.regra === e06State.smRegra && r.modelo === "Modelo_B_NK");
    if (!sfc || !nk) return;

    const sch = e06State.smSchool;
    const pick = sch === "Modelo_B_NK" ? nk : sfc;
    const singleLbl = sch === "Modelo_B_NK" ? schoolShort("NK") : schoolShort("SFC");

    document.getElementById("e06-sm-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label"><span>&Delta; PIB 2036 (vs. Atual)</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: fmtSigned(sfc.dPIB_vs_regra2_pct, 2, "%"), sub: `SM R$ ${fmt(sfc.sm_real_2036_brl, 0)}`, color: sfc.dPIB_vs_regra2_pct >= 0 ? COLORS.emerald : COLORS.coral },
                { val: fmtSigned(nk.dPIB_vs_regra2_pct, 2, "%"), sub: `SM R$ ${fmt(nk.sm_real_2036_brl, 0)}`, color: nk.dPIB_vs_regra2_pct >= 0 ? COLORS.emerald : COLORS.coral }
              )
            : `<div class="kpi-main">${fmtSigned(pick.dPIB_vs_regra2_pct, 2, "%")}</div><div class="kpi-delta">SM R$ ${fmt(pick.sm_real_2036_brl, 0)} (${singleLbl})</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>&Delta; DBGG 2036 (p.p.)</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: fmtSigned(sfc.dDBGG_vs_regra2_pp, 1), sub: `DBGG ${fmt(sfc.dbgg_2036_pct, 1)}%`, color: sfc.dDBGG_vs_regra2_pp <= 0 ? COLORS.emerald : COLORS.coral },
                { val: fmtSigned(nk.dDBGG_vs_regra2_pp, 1), sub: `DBGG ${fmt(nk.dbgg_2036_pct, 1)}%`, color: nk.dDBGG_vs_regra2_pp <= 0 ? COLORS.emerald : COLORS.coral }
              )
            : `<div class="kpi-main" style="color:${pick.dDBGG_vs_regra2_pp <= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(pick.dDBGG_vs_regra2_pp, 1, " p.p.")}</div><div class="kpi-delta">DBGG ${fmt(pick.dbgg_2036_pct, 1)}% (${singleLbl})</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Renda 40% Pobres</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: fmtSigned(sfc.dRenda40_vs_regra2_pct, 1, "%"), sub: `Gini ${fmtSigned(sfc.dGini_vs_regra2_pp, 2)}` },
                { val: fmtSigned(nk.dRenda40_vs_regra2_pct, 1, "%"), sub: `Gini ${fmtSigned(nk.dGini_vs_regra2_pp, 2)}` }
              )
            : `<div class="kpi-main">${fmtSigned(pick.dRenda40_vs_regra2_pct, 1, "%")}</div><div class="kpi-delta">&Delta;Gini ${fmtSigned(pick.dGini_vs_regra2_pp, 2)} (${singleLbl})</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Índice de Kaitz 2036</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `${fmt(sfc.kaitz_2036_pct, 1)}%`, sub: `Inf. ${fmtSigned(sfc.dInformal_2036_pp, 1)} p.p.` },
                { val: `${fmt(nk.kaitz_2036_pct, 1)}%`, sub: `Inf. ${fmtSigned(nk.dInformal_2036_pp, 1)} p.p.` }
              )
            : `<div class="kpi-main">${fmt(pick.kaitz_2036_pct, 1)}%</div><div class="kpi-delta">Informal ${fmtSigned(pick.dInformal_2036_pp, 1, " p.p.")}</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Bloco Fiscal SM</span></div>
        <div class="kpi-main">${fmt(pick.bloco_fiscal_sm_2036_pct, 2)}% PIB</div>
        <div class="kpi-delta">Hoje (2026*): <strong>9,87%</strong></div>
      </div>
      <div class="kpi-card ${pick.gnd4_2036_pct > 0.65 ? "alert-ok" : ""}">
        <div class="kpi-label"><span>Espaço Obras GND 4</span></div>
        <div class="kpi-main" style="color:${pick.gnd4_2036_pct > 0.65 ? COLORS.emerald : COLORS.ink}">${fmt(pick.gnd4_2036_pct, 2)}% PIB</div>
        <div class="kpi-delta">Hoje (2026*): <strong>0,55%</strong></div>
      </div>`;

    const texts = {
      Regra1_Congelamento_0pct_Real: "<strong>Trade-off da Regra 1 (Congelamento 0% real):</strong> alivia bastante a dívida (-11 a -27,5 p.p.) e derruba o bloco fiscal para 8,85% PIB, mas impõe um custo social severo — a renda dos 40% mais pobres cai -8,9% a -10,9% frente à regra atual e o Gini piora (+1,2 p.p.).",
      Regra2_Formula_Atual_PIB_t2: "<strong>Linha de Base — Regra 2 (Fórmula Atual, PIB t-2 com banda 0,6%–2,5%):</strong> eleva o SM real para ~R$ 2.000 em 2036, mas empurra o Índice de Kaitz a 46,3% e o bloco fiscal vinculado acima de 10,2% PIB sem abrir espaço para obras (GND 4 preso em 0,55%).",
      Regra3_Agressiva_4pct_Real: "<strong>Trade-off extremo da Regra 3 (+4% real a.a., vinculação plena):</strong> maior divergência entre escolas! Eleva forte a renda imediata dos 40% (+8,9% a +11,1%), mas empurra o Kaitz a 53%–55% e o bloco previdenciário a 11,65% PIB — no NK, faz a DBGG explodir +26,2 p.p. (208,6%), derruba o PIB (-2,0%) e eleva informalidade (+8,2 p.p.).",
      Regra4A_Produtividade_Com_Vinculacao: "<strong>Equilíbrio conservador — Regra 4A (Produtividade 0%–2,5% com vinculação):</strong> estabiliza o Índice de Kaitz (44,3%) e o bloco fiscal (9,8% PIB), economizando -5 a -13,3 p.p. de DBGG com PIB estável e mantendo 100% da proteção previdenciária atrelada ao SM.",
      Regra4B_Produtividade_Desvinc_Parcial_GND4: "<strong>Trade-off explícito da Regra 4B (Produtividade + Desvinculação Parcial 50% → GND 4/Creches):</strong> abre espaço fiscal que eleva obras/creches de 0,55% para <strong>0,80% PIB</strong>, aumenta o PIB (+1,4% a +2,0%), corta a DBGG em <strong>-12,9 a -30,0 p.p.</strong> e quase zera a perda de renda dos 40% (-0,6% a -1,5%) — ao custo político de o piso previdenciário/BPC crescer 50% menos em termos reais que o SM ativo.",
    };
    const box = document.getElementById("e06-sm-tradeoff");
    box.className = "callout " + (e06State.smRegra === "Regra3_Agressiva_4pct_Real" || e06State.smRegra === "Regra1_Congelamento_0pct_Real" ? "callout-warn" : "callout-info");
    box.innerHTML = texts[e06State.smRegra] || "";
  }

  function renderE06SmTable() {
    const nice = {
      Regra1_Congelamento_0pct_Real: "R1 — Congelamento (0% real)",
      Regra2_Formula_Atual_PIB_t2: "R2 — Atual (PIB t-2, 0,6–2,5%)",
      Regra3_Agressiva_4pct_Real: "R3 — Agressiva (+4% real)",
      Regra4A_Produtividade_Com_Vinculacao: "R4A — Produtiv. (c/ Vinculação)",
      Regra4B_Produtividade_Desvinc_Parcial_GND4: "R4B — Produtiv. (Desv. 50%→GND4)",
    };
    document.getElementById("e06-sm-table-body").innerHTML = DATA.estudo06.sim_5regras_sm
      .map(
        (r) => `<tr class="${r.regra === "Regra4B_Produtividade_Desvinc_Parcial_GND4" ? "row-highlight" : ""}">
          <td><strong>${nice[r.regra] || r.regra}</strong></td>
          <td><span class="badge ${r.modelo === "Modelo_A_SFC" ? "badge-teal" : "badge-amber"}">${r.modelo === "Modelo_A_SFC" ? "SFC" : "NK"}</span></td>
          <td class="num">R$ ${fmt(r.sm_real_2036_brl, 0)}</td><td class="num">${fmt(r.kaitz_2036_pct, 1)}%</td>
          <td class="num">${fmt(r.bloco_fiscal_sm_2036_pct, 2)}%</td><td class="num">${fmt(r.gnd4_2036_pct, 2)}%</td>
          <td class="num">${fmtSigned(r.dPIB_vs_regra2_pct, 2, "%")}</td><td class="num">${fmtSigned(r.dDBGG_vs_regra2_pp, 1)}</td>
          <td class="num">${fmtSigned(r.dGini_vs_regra2_pp, 2)}</td><td class="num">${fmtSigned(r.dRenda40_vs_regra2_pct, 2, "%")}</td>
        </tr>`
      )
      .join("");
  }

  // ========================================================================
  // 8B. ABA 5 — BANCO CENTRAL DO BRASIL (1989–2026 · ESTUDO 07 — NOVO!)
  // ========================================================================
  const e07State = {
    timelineMode: "metas",
    epCode: "EP5_2023_2026",
    bcCode: "BC4_Nova_Geracao_Integrado",
    bcSchool: "ambas",
    bcMetric: "dbgg_pct_pib",
  };

  function initAba5BancoCentral() {
    const e07 = DATA.estudo07;
    if (!e07) return;

    // 4 KPIs grandes no topo
    const kpis = [
      { kicker: "Metas de Inflação (1999–26*)", big: "18 / 26 + Contínua", desc: "18 de 26 anos dentro da banda (2011 = 6,50% cumprida). Na Meta Contínua: estouro em jun/25, retorno dez/25 e 3m fora em nov/26.", cls: "accent-teal" },
      { kicker: "Blindagem Externa (Reservas)", big: "US$ 38,8 → 359,8 bi", desc: "Salto histórico de +US$ 250 bi sob Meirelles (2003–10) encerrou a era de crises cambiais externas recorrentes.", cls: "accent-emerald" },
      { kicker: "Inadimplência Recorde (Out/26)", big: "5,10% (Méd. 4,26%)", desc: "Com Selic a 13,75%–15,0% e spread de 20,9 p.p., inadimplência total bateu o maior nível desde 2011 (PF 6,13%).", cls: "accent-coral" },
      { kicker: "Regra de Taylor Pós-2016", big: "φ_π = 5,8–6,8 | φ_y ≈ 0", desc: "Peso sobre expectativas Focus dobrou na Era LC 179 (2021–26), peso no hiato zerou e ΔDBGG entrou positivo (+0,40*).", cls: "accent-indigo" },
    ];
    document.getElementById("e07-kpis-grid").innerHTML = kpis
      .map((k) => `<div class="node-card ${k.cls}"><span class="node-kicker">${k.kicker}</span><div class="node-big">${k.big}</div><p class="node-desc">${k.desc}</p></div>`)
      .join("");

    // Eventos Timeline (Metas / Taylor / Reservas)
    document.querySelectorAll("#e07-timeline-mode .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e07-timeline-mode .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e07State.timelineMode = btn.dataset.val;
        renderE07Timeline();
      });
    });

    // Eventos 5 Episódios
    document.querySelectorAll("#e07-ep-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e07-ep-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e07State.epCode = btn.dataset.ep;
        renderE07Episodio();
      });
    });

    // Eventos Comparador 4 Modelos de BC
    document.querySelectorAll("#e07-bc-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e07-bc-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e07State.bcCode = btn.dataset.bc;
        renderE07BcComparator();
        renderE07BcTraj();
      });
    });
    document.querySelectorAll("#e07-bc-school-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e07-bc-school-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e07State.bcSchool = btn.dataset.school;
        renderE07BcComparator();
        renderE07BcTraj();
      });
    });
    document.querySelectorAll("#e07-bc-chart-metric .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#e07-bc-chart-metric .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        e07State.bcMetric = btn.dataset.val;
        renderE07BcTraj();
      });
    });

    // Downloads CSV
    const dlSc = () => downloadText("estudo07_bcb_scorecard_8fases.csv", toCSV(e07.scorecard_8fases, Object.keys(e07.scorecard_8fases[0])), "text/csv;charset=utf-8");
    const dlTay = () => downloadText("estudo07_bcb_selic_vs_taylor_2002_2026.csv", toCSV(e07.taylor_trimestral, Object.keys(e07.taylor_trimestral[0])), "text/csv;charset=utf-8");
    const dlSim = () => downloadText("estudo07_bcb_4modelos_2036.csv", toCSV(e07.sim_4modelos_2036, Object.keys(e07.sim_4modelos_2036[0])), "text/csv;charset=utf-8");
    document.getElementById("btn-csv-e07-sc").addEventListener("click", dlSc);
    document.getElementById("btn-csv-e07-taylor").addEventListener("click", dlTay);
    document.getElementById("btn-csv-e07-sim").addEventListener("click", dlSim);
    document.getElementById("btn-csv-e07-sim-tbl").addEventListener("click", dlSim);

    renderE07Timeline();
    renderE07TaylorCard();
    renderE07Episodio();
    renderE07ScorecardTable();
    renderE07BcComparator();
    renderE07BcTraj();
    renderE07Fronteiras();
    renderE07SimTable();
  }

  function renderE07Timeline() {
    const e07 = DATA.estudo07;
    if (e07State.timelineMode === "metas") {
      const rows = e07.metas_anuais;
      document.getElementById("e07-timeline-sub").textContent =
        "IPCA efetivo vs. Centro e Teto da Meta CMN (1999–2026*): meta caiu de 8,0% para 3,0%, com 18 cumprimentos em 26 anos calendário.";
      document.getElementById("e07-timeline-src").textContent =
        "Fonte: BCB SGS (433, 13521) e CMN. Nota: 2011 (6,50%) cumpriu o teto oficial; 2026* = IPCA 12m até nov/2026 (4,82%).";
      renderLegend("legend-e07-timeline", [
        { label: "IPCA Efetivo (% a.a.)", color: COLORS.coral },
        { label: "Teto da Banda CMN (%)", color: COLORS.amber, dashed: true },
        { label: "Centro da Meta CMN (%)", color: COLORS.teal },
      ]);
      renderLineChart("chart-e07-timeline", {
        labels: rows.map((r) => r.periodo),
        ySuffix: "%",
        yDec: 1,
        series: [
          { label: "IPCA Efetivo", color: COLORS.coral, width: 2.7, values: rows.map((r) => r.ipca) },
          { label: "Teto da Banda", color: COLORS.amber, dashed: true, values: rows.map((r) => r.meta_teto) },
          { label: "Centro da Meta", color: COLORS.teal, width: 2.1, values: rows.map((r) => r.meta_centro) },
        ],
      });
    } else if (e07State.timelineMode === "taylor") {
      const rows = e07.taylor_trimestral;
      document.getElementById("e07-timeline-sub").textContent =
        "Selic Observada vs. Selic Implícita pela Regra de Taylor Dinâmica (2002Q1–2026Q3): Tombini ficou -2,58 p.p. abaixo (pico -5,0 p.p. em 2013Q2); Galípolo ficou +1,19 p.p. acima.";
      document.getElementById("e07-timeline-src").textContent =
        "Fonte: Estimação OLS-HAC (M2: Selic - Meta, HP 1600, R² = 0,964, robusta a Hamilton e 2SLS-HAC) no Estudo 07 Bloco 2.";
      renderLegend("legend-e07-timeline", [
        { label: "Selic Observada (% a.a.)", color: COLORS.teal },
        { label: "Regra de Taylor Dinâmica Histórica (% a.a.)", color: COLORS.amber, dashed: true },
      ]);
      renderLineChart("chart-e07-timeline", {
        labels: rows.map((r) => r.trimestre),
        ySuffix: "%",
        yDec: 1,
        series: [
          { label: "Selic Observada", color: COLORS.teal, width: 2.7, values: rows.map((r) => r.selic_observada_pct) },
          { label: "Taylor Dinâmica Histórica", color: COLORS.amber, width: 2.3, dashed: true, values: rows.map((r) => r.selic_taylor_dinamica_pct) },
        ],
      });
    } else {
      const rows = e07.metas_anuais;
      document.getElementById("e07-timeline-sub").textContent =
        "Reservas Internacionais (US$ bi, fim de período): salto estrutural de US$ 38 bi (2002) para US$ 289 bi (2010) e consolidação acima de US$ 325–375 bi.";
      document.getElementById("e07-timeline-src").textContent = "Fonte: BCB SGS (3546 — Reservas Internacionais conceito liquidez). 2026* = nov/2026 (US$ 359,8 bi).";
      renderLegend("legend-e07-timeline", [
        { label: "Reservas Internacionais (US$ bilhões)", color: COLORS.emerald },
      ]);
      renderLineChart("chart-e07-timeline", {
        labels: rows.map((r) => r.periodo),
        ySuffix: " bi",
        yDec: 0,
        series: [
          { label: "Reservas (US$ bi)", color: COLORS.emerald, width: 2.9, values: rows.map((r) => r.reservas_usd_bi) },
        ],
      });
    }
  }

  function renderE07TaylorCard() {
    document.getElementById("e07-taylor-card").innerHTML = `
      <span class="badge badge-indigo">Regra de Taylor Estimada · 2002Q1–2026Q3 (T = 99)</span>
      <h4 style="margin:.55rem 0 .4rem;font-family:var(--font-serif)">Como Mudou o Comportamento do Copom entre Gestões?</h4>
      <p style="font-size:.83rem;color:#3a4650;margin:0 0 .65rem">
        No agregado de 25 anos, o BCB cumpriu o <strong>Princípio de Taylor</strong> com folga (<code>&phi;<sub>&pi;</sub> = 5,53***</code>, <code>p = 0,0019</code>; robusto em Hamilton e IV/2SLS). Mas os subperíodos revelam uma virada estrutural:
      </p>
      <div class="case-stats" style="background:var(--bg);padding:.72rem;border-radius:8px;border:1px solid var(--border)">
        <div><span>Fraga/Meirelles (02–10):</span><br/><strong>&phi;<sub>&pi;</sub> = 4,14*** · &phi;<sub>y</sub> = 1,83*</strong></div>
        <div><span>Tombini (11–16Q2):</span><br/><strong style="color:${COLORS.coral}">&theta;<sub>&pi;</sub> n.s. · &rho; = 1,095 (instável)</strong></div>
        <div><span>Goldfajn + RCN (16–24):</span><br/><strong>&phi;<sub>&pi;</sub> = 5,82*** · &phi;<sub>y</sub> = 0,07 (zero)</strong></div>
        <div><span>Autonomia LC 179 (21–26):</span><br/><strong style="color:${COLORS.indigo}">&phi;<sub>&pi;</sub> = 6,28*** · &phi;<sub>d</sub> = +0,40*</strong></div>
      </div>
      <p style="font-size:.80rem;color:#3a4650;margin:.65rem 0 0">
        <strong>Desvio médio à própria regra histórica:</strong> Meirelles (<code>+1,68 p.p.</code>), Fraga (<code>+1,44</code>) e <strong>Galípolo (<code>+1,19 p.p.</code>, acima em 7/7 tri)</strong> foram os mais apertados; <strong>Tombini (<code>-2,58 p.p.</code>, pico -5,0 em 2013Q2)</strong> e Goldfajn (<code>-1,82</code>) ficaram abaixo; Campos Neto fechou em <code>+0,01</code> somando dois extremos (<code>-1,78</code> em 2021Q1 vs. <code>+3,11</code> em 2022Q3).
      </p>
    `;
  }

  function renderE07Episodio() {
    const ep = DATA.estudo07.anatomia_5episodios.find((r) => r.codigo === e07State.epCode);
    if (!ep) return;
    const leituras = {
      EP1_1994_1999: {
        orto: "Plano Real + PROER encerraram décadas de hiperinflação (2.477% → 1,66% em 1998) e blindaram o sistema bancário sem crise sistêmica; a defesa da banda foi um seguro anti-reversão durante as crises da Ásia e Rússia.",
        hetero: "Segurar o câmbio sobrevalorizado até jan/1999 exigiu juros reais médios de 20,65% a.a., estagnou a indústria, queimou reservas (US$ 60 → 35,5 bi) e disparou a dívida pública antes da flutuação inevitável.",
      },
      EP2_2003_2010: {
        orto: "Postura firme (+1,68 p.p. acima da regra) construiu credibilidade sólida, multiplicou reservas em +US$ 250 bi, evitou quebra bancária em 2008 e conviveu com crescimento médio de 4,08% a.a.",
        hetero: "Aperto excessivo em 2005 e 2008Q4–2009Q1 (+3,9 a +4,8 p.p. acima da regra) manteve juro real ex-ante de 9,24% mesmo com superávit primário de ~3% PIB, valorizou o real (R$ 3,44 → 1,69) e acelerou a desindustrialização.",
      },
      EP3_2011_2016: {
        orto: "Caso-escola de perda de credibilidade: cortar a Selic a 7,25% com serviços em 8,56% (-2,55 p.p. abaixo da regra; pico -5,0 em 2013Q2) e represamento de monitorados desancorou o Focus e cobrou IPCA de 10,67% e Selic a 14,25% em recessão.",
        hetero: "Testar juro estrutural mais baixo (spread caiu a 13,8 p.p. em 2013) fazia sentido macroeconômico; o salto inflacionário de 2015 foi amplificado pelo realinhamento abrupto de monitorados (+18,07%), choque hídrico/cambial e ajuste fiscal pró-cíclico.",
      },
      EP4_2020_2022: {
        orto: "O BCB acertou na agenda estrutural (Pix/Open Finance) e no aperto pioneiro de 2021–22 (2% → 13,75%, +3,11 p.p. acima da regra em 2022Q3), mas errou na dose do corte a 2,0% com forward guidance rígido, gerando IPCA de 10,06%.",
        hetero: "Em 2020, com queda de -10,3% no hiato do PIB, o corte a 2,0% acompanhou Fed e BCE; a inflação de 2021 veio de choque global de cadeias e monitorados (+16,90% vs. serviços 4,75%), e o aperto subsequente foi prolongado demais.",
      },
      EP5_2023_2026: {
        orto: "A autonomia legal (LC 179) passou no teste na transição Campos Neto → Galípolo; com serviços persistentes em 5,4%–6,0%, desemprego em 5,1% e DBGG subindo de 71,4% a 83,7%, a Selic em 13,75%–15,0% evitou espiral inflacionária.",
        hetero: "Perseguir meta reduzida de 3,0% com juro real de 8,5%–9,4% por 4 anos levou a conta de juros a 8,99% PIB — realimentando a própria DBGG que assusta o Focus (5,47% em dez/26) —, travou a FBKF (16,2%) e bateu recorde de inadimplência (5,10%).",
      },
    };
    const L = leituras[ep.codigo] || { orto: ep.destaque_acerto, hetero: ep.destaque_erro };
    document.getElementById("e07-ep-detail").innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.5rem;margin-bottom:.65rem">
        <h5 style="margin:0;font-family:var(--font-serif);font-size:1rem">${ep.titulo}</h5>
        <span class="badge badge-muted">${ep.periodo}</span>
      </div>
      <div class="case-stats" style="background:var(--bg);padding:.72rem;border-radius:8px;border:1px solid var(--border);margin-bottom:.75rem">
        <div><span>IPCA Méd. (Pico):</span><br/><strong>${ep.codigo === "EP1_1994_1999" ? "272,9%* → 1,66% (98)" : `${fmt(ep.ipca_12m_media_pct, 2)}% (${fmt(ep.ipca_12m_pico_pct, 1)}%)`}</strong></div>
        <div><span>Serviços / Monit.:</span><br/><strong>${ep.codigo === "EP1_1994_1999" ? "Hiper→Estabiliz." : `${fmt(ep.ipca_servicos_media_pct, 2)}% / ${fmt(ep.ipca_monitorados_media_pct, 2)}%`}</strong></div>
        <div><span>Selic [Mín–Máx] / Real:</span><br/><strong>${ep.selic_media_pct !== null ? `${fmt(ep.selic_media_pct, 2)}% [${fmt(ep.selic_min_pct, 2)}–${fmt(ep.selic_max_pct, 2)}]` : "Real ex-post 20,65%"}</strong></div>
        <div><span>Desvio Taylor / Reservas:</span><br/><strong>${ep.desvio_taylor_dinamico_medio_pp !== null ? fmtSigned(ep.desvio_taylor_dinamico_medio_pp, 2, " p.p.") : "Pré-Taylor"} · US$ ${fmt(ep.reservas_ini_usd_bi, 0)}→${fmt(ep.reservas_fim_usd_bi, 0)} bi</strong></div>
      </div>
      <div class="grid-2" style="gap:.75rem">
        <div style="background:#fdf8f0;border:1px solid #eed9b7;border-left:4px solid var(--amber);border-radius:8px;padding:.75rem">
          <strong style="color:var(--amber);font-size:.82rem">Leitura Ortodoxa (Ênfase em Credibilidade &amp; Âncora)</strong>
          <p style="font-size:.82rem;color:#3a4650;margin:.35rem 0 0">${L.orto}</p>
        </div>
        <div style="background:#f2f9f9;border:1px solid #c3e0e0;border-left:4px solid var(--teal);border-radius:8px;padding:.75rem">
          <strong style="color:var(--teal);font-size:.82rem">Leitura Heterodoxa (Ênfase em Custo Real, Câmbio &amp; Fiscal)</strong>
          <p style="font-size:.82rem;color:#3a4650;margin:.35rem 0 0">${L.hetero}</p>
        </div>
      </div>
    `;
  }

  function renderE07ScorecardTable() {
    document.getElementById("e07-scorecard-body").innerHTML = DATA.estudo07.scorecard_8fases
      .map(
        (r) => `<tr class="${r.codigo === "F8_Galipolo" ? "row-highlight" : ""}">
          <td><strong>${r.gestao}</strong><br/><small style="color:var(--muted)">${r.periodo} (${r.n_meses}m)</small></td>
          <td class="num">${r.ordem <= 2 ? `${fmt(r.ipca_12m_media_pct, 0)}% <small>(med ${fmt(r.ipca_12m_mediana_pct, 1)}%)</small>` : `${fmt(r.ipca_12m_media_pct, 2)}%`}</td>
          <td class="num">${r.ordem <= 2 ? "—" : `${fmt(r.ipca_servicos_12m_media_pct, 2)}% / ${fmt(r.ipca_monitorados_12m_media_pct, 2)}%`}</td>
          <td class="num">${r.desvio_focus_meta_media_pp !== null ? fmtSigned(r.desvio_focus_meta_media_pp, 2) : "—"}</td>
          <td class="num">${r.selic_meta_media_pct !== null ? `${fmt(r.selic_meta_media_pct, 2)}%` : "—"}</td>
          <td class="num">${r.juro_real_exante_selic_media_pct !== null ? `<strong>${fmt(r.juro_real_exante_selic_media_pct, 2)}%</strong>` : r.juro_real_expost_media_pct !== null ? `${fmt(r.juro_real_expost_media_pct, 2)}% <small>(ex-p)</small>` : "—"}</td>
          <td class="num">US$ ${fmt(r.reservas_fim_usd_bi, 1)} bi</td>
          <td class="num">${r.inadimplencia_total_media_pct !== null ? `${fmt(r.inadimplencia_total_media_pct, 2)}%${r.codigo === "F8_Galipolo" ? " <small>(fim 5,1%)</small>" : ""}` : "—"}</td>
          <td class="num">${r.dbgg_fim_pct_pib !== null ? `${fmt(r.dbgg_fim_pct_pib, 1)}%` : "—"}</td>
          <td class="num">${fmt(r.pib_anual_medio_pct, 2)}%${r.pib_trim_anualizado_pct !== null ? ` <small>(${fmt(r.pib_trim_anualizado_pct, 2)}%)</small>` : ""}</td>
        </tr>`
      )
      .join("");
  }

  function renderE07BcComparator() {
    const all = DATA.estudo07.sim_4modelos_2036;
    const sfc = all.find((r) => r.codigo_bc === e07State.bcCode && r.escola === "SFC");
    const nk = all.find((r) => r.codigo_bc === e07State.bcCode && r.escola === "NK");
    if (!sfc || !nk) return;

    const sch = e07State.bcSchool;
    const pick = sch === "NK" ? nk : sfc;

    document.getElementById("e07-bc-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label"><span>IPCA 2036 (% a.a.)</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `${fmt(sfc.ipca_pct, 1)}%`, sub: `Focus ${fmtSigned(sfc.desvio_expectativa_pp, 2)}` },
                { val: `${fmt(nk.ipca_pct, 1)}%`, sub: `Focus ${fmtSigned(nk.desvio_expectativa_pp, 2)}`, color: nk.ipca_pct > 7 ? COLORS.coral : COLORS.ink }
              )
            : `<div class="kpi-main" style="color:${pick.ipca_pct > 7 ? COLORS.coral : COLORS.ink}">${fmt(pick.ipca_pct, 2)}%</div><div class="kpi-delta">Focus ${fmtSigned(pick.desvio_expectativa_pp, 2)} (${schoolShort(sch)})</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Juro Real Ex-Ante 2036</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `${fmt(sfc.selic_real_exante_pct, 1)}%`, sub: `Selic ${fmt(sfc.selic_nominal_pct, 1)}%` },
                { val: `${fmt(nk.selic_real_exante_pct, 1)}%`, sub: `Selic ${fmt(nk.selic_nominal_pct, 1)}%` }
              )
            : `<div class="kpi-main">${fmt(pick.selic_real_exante_pct, 2)}%</div><div class="kpi-delta">Selic ${fmt(pick.selic_nominal_pct, 1)}% (${schoolShort(sch)})</div>`
        }
      </div>
      <div class="kpi-card ${pick.inadimplencia_pct < 2.6 ? "alert-ok" : pick.inadimplencia_pct > 4.2 ? "alert-danger" : ""}">
        <div class="kpi-label"><span>Inadimplência 2036</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `${fmt(sfc.inadimplencia_pct, 2)}%`, sub: `Spread ${fmt(sfc.spread_pp, 1)}`, color: sfc.inadimplencia_pct < 2.6 ? COLORS.emerald : COLORS.ink },
                { val: `${fmt(nk.inadimplencia_pct, 2)}%`, sub: `Spread ${fmt(nk.spread_pp, 1)}`, color: nk.inadimplencia_pct < 2.6 ? COLORS.emerald : nk.inadimplencia_pct > 4.2 ? COLORS.coral : COLORS.ink }
              )
            : `<div class="kpi-main" style="color:${pick.inadimplencia_pct < 2.6 ? COLORS.emerald : pick.inadimplencia_pct > 4.2 ? COLORS.coral : COLORS.ink}">${fmt(pick.inadimplencia_pct, 2)}%</div><div class="kpi-delta">Spread ${fmt(pick.spread_pp, 1)} p.p.</div>`
        }
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>PIB Acumulado 10 anos</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `+${fmt(sfc.pib_acumulado_pct, 1)}%`, sub: `Invest. ${fmt(sfc.fbkf_pct_pib, 1)}%`, color: COLORS.teal },
                { val: `+${fmt(nk.pib_acumulado_pct, 1)}%`, sub: `Invest. ${fmt(nk.fbkf_pct_pib, 1)}%`, color: COLORS.teal }
              )
            : `<div class="kpi-main" style="color:${COLORS.teal}">+${fmt(pick.pib_acumulado_pct, 1)}%</div><div class="kpi-delta">Investimento ${fmt(pick.fbkf_pct_pib, 1)}% PIB</div>`
        }
      </div>
      <div class="kpi-card ${pick.dbgg_pct_pib < 92 ? "alert-ok" : "alert-danger"}">
        <div class="kpi-label"><span>DBGG 2036 (% PIB)</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: `${fmt(sfc.dbgg_pct_pib, 1)}%`, sub: `vs BC1 ${fmtSigned(sfc.delta_dbgg_vs_bc1_pp, 1)}`, color: sfc.dbgg_pct_pib < 92 ? COLORS.emerald : COLORS.coral },
                { val: `${fmt(nk.dbgg_pct_pib, 1)}%`, sub: `vs BC1 ${fmtSigned(nk.delta_dbgg_vs_bc1_pp, 1)}`, color: nk.dbgg_pct_pib < 92 ? COLORS.emerald : COLORS.coral }
              )
            : `<div class="kpi-main" style="color:${pick.dbgg_pct_pib < 92 ? COLORS.emerald : COLORS.coral}">${fmt(pick.dbgg_pct_pib, 1)}%</div><div class="kpi-delta">vs BC-1 ${fmtSigned(pick.delta_dbgg_vs_bc1_pp, 1, " p.p.")}</div>`
        }
      </div>
      <div class="kpi-card ${pick.renda_40p_acumulada_pct > 30 ? "alert-ok" : nk.renda_40p_acumulada_pct < 0 ? "alert-danger" : ""}">
        <div class="kpi-label"><span>Renda 40% Pobres (10a)</span></div>
        ${
          sch === "ambas"
            ? renderCompareCols(
                { val: fmtSigned(sfc.renda_40p_acumulada_pct, 1, "%"), sub: "Base 2026=100", color: sfc.renda_40p_acumulada_pct > 30 ? COLORS.emerald : COLORS.ink },
                { val: fmtSigned(nk.renda_40p_acumulada_pct, 1, "%"), sub: "Base 2026=100", color: nk.renda_40p_acumulada_pct < 0 ? COLORS.coral : nk.renda_40p_acumulada_pct > 30 ? COLORS.emerald : COLORS.ink }
              )
            : `<div class="kpi-main" style="color:${pick.renda_40p_acumulada_pct < 0 ? COLORS.coral : COLORS.emerald}">${fmtSigned(pick.renda_40p_acumulada_pct, 1, "%")}</div><div class="kpi-delta">Base 2026 = 100</div>`
        }
      </div>`;

    const texts = {
      BC1_Hawkish_Estrito: "<strong>BC-1 (Hawkish Estrito — meta 3,0%, φ_π=2,2, sem reforma de spread/fiscal):</strong> entrega a inflação mais baixa (3,04%–3,35%), mas à custa do menor PIB (+21,9%–22,8%), inadimplência ainda elevada (3,7%–4,2%) e <strong>DBGG explodindo a 105%–119% PIB</strong> porque a política monetária isolada alimenta a conta de juros.",
      BC2_Mandato_Dual_Flexivel: "<strong>BC-2 (Mandato Dual Flexível — meta 3,5%, φ_π=1,55, φ_y=0,65):</strong> reduz levemente o sacrifício de atividade (+0,4 a +0,5 p.p. de PIB e -1,1 a -3,2 p.p. de DBGG vs. BC-1), mas sem reduzir spread nem coordenar o fiscal a DBGG ainda escala para 104%–116% PIB.",
      BC3_Desenvolvimentista: "<strong>BC-3 (Desenvolvimentista — φ_π=0,85 &lt; 1 + crédito direcionado sem âncora fiscal):</strong> <em>divergência radical entre escolas!</em> Em SFC eleva PIB (+30,6%) e FBKF (18,7%), mas com IPCA de 7,82% corroendo parte da renda dos 40% (+19,0%). Em NK, violar o Princípio de Taylor dispara <strong>IPCA de 15,65%, Selic forçada a 19,2% e perda real de -6,36% na renda dos 40% mais pobres!</strong>",
      BC4_Nova_Geracao_Integrado: "<strong>BC-4 (Nova Geração Integrado — Regra de Tinbergen):</strong> <em>vencedor consensual em SFC e NK!</em> Meta contínua flexível (3,25%) + macroprudencial ativo + redução estrutural de spread (-6 p.p. via Open Finance/Drex/garantias) + coordenação fiscal crível → IPCA ancorado (3,4%–3,6%), inadimplência cortada à metade (2,1%–2,2%), <strong>PIB +8,4 a +8,9 p.p. maior, DBGG estabilizada (83,5%–90,1%) e renda dos 40% saltando +35%</strong>.",
    };
    const box = document.getElementById("e07-bc-tradeoff");
    box.className = "callout " + (e07State.bcCode === "BC3_Desenvolvimentista" ? "callout-danger" : e07State.bcCode === "BC4_Nova_Geracao_Integrado" ? "callout-ok" : "callout-info");
    box.innerHTML = texts[e07State.bcCode] || "";
  }

  function renderE07BcTraj() {
    const traj = DATA.estudo07.sim_4modelos_trajetorias.filter((r) => r.codigo_bc === e07State.bcCode);
    const sfc = traj.filter((r) => r.escola === "SFC");
    const nk = traj.filter((r) => r.escola === "NK");
    const metric = e07State.bcMetric;
    const labels = sfc.map((r) => String(r.ano));
    const mTitles = {
      dbgg_pct_pib: "Trajetória da DBGG (% PIB, 2027–2036) no modelo selecionado (baseline fim de 2026 = 83,70%)",
      ipca_pct: "Trajetória do IPCA (% a.a., 2027–2036) no modelo selecionado (baseline nov/2026 = 4,82%)",
      selic_real_exante_pct: "Trajetória do Juro Real Ex-Ante (% a.a., 2027–2036) no modelo selecionado",
    };
    document.getElementById("e07-bc-chart-sub").textContent = mTitles[metric] || "";

    const series = [];
    const leg = [];
    if (e07State.bcSchool === "ambas" || e07State.bcSchool === "SFC") {
      series.push({ label: schoolFull("SFC"), shortLabel: schoolShort("SFC"), color: COLORS.teal, width: 2.8, values: sfc.map((r) => r[metric]) });
      leg.push({ label: schoolShort("SFC"), color: COLORS.teal });
    }
    if (e07State.bcSchool === "ambas" || e07State.bcSchool === "NK") {
      const nkCol = e07State.bcCode === "BC3_Desenvolvimentista" ? COLORS.coral : COLORS.amber;
      series.push({ label: schoolFull("NK"), shortLabel: schoolShort("NK"), color: nkCol, width: 2.8, dashed: true, values: nk.map((r) => r[metric]) });
      leg.push({ label: schoolShort("NK"), color: nkCol, dashed: true });
    }
    const refLines = metric === "dbgg_pct_pib"
      ? [{ value: 83.7, color: COLORS.slate, label: "2026 = 83,7%", dash: "3,3" }]
      : metric === "ipca_pct"
      ? [{ value: sfc[0]?.meta_pct || 3.25, color: COLORS.emerald, label: `Meta ${fmt(sfc[0]?.meta_pct || 3.25, 2)}%`, dash: "3,3" }]
      : [];

    renderLegend("legend-e07-bc-traj", leg);
    renderLineChart("chart-e07-bc-traj", {
      labels, ySuffix: "%", yDec: 1, directLabels: true,
      bandBetween: e07State.bcSchool === "ambas" ? [0, 1] : null,
      refLines, series,
    });
  }

  function renderE07Fronteiras() {
    const fronts = [
      { kicker: "Fronteira 1 · Digital", big: "Pix, Open Finance & Drex", desc: "Usar infraestrutura pública digital e tokenização de garantias para derrubar o spread bancário de 20,9 p.p. sem inflacionar.", cls: "accent-teal" },
      { kicker: "Fronteira 2 · Tinbergen", big: "Macroprudencial Ativo", desc: "Conter bolhas de crédito e inadimplência (5,1% em 2026) com regras de capital/garantias, evitando sobrecarregar a Selic.", cls: "accent-indigo" },
      { kicker: "Fronteira 3 · Coordenação", big: "Fiscal + Monetário", desc: "Autonomia operacional preservada, mas em diálogo transparente com o Tesouro para neutralizar o risco de dominância fiscal.", cls: "accent-emerald" },
      { kicker: "Fronteira 4 · Clima & Oferta", big: "Choques Climáticos", desc: "Secas, energia e transição verde elevam volatilidade de alimentos/tarifas — exigindo horizontes flexíveis na Meta Contínua.", cls: "accent-amber" },
      { kicker: "Fronteira 5 · IA & Dados", big: "Supervisão em Tempo Real", desc: "Uso de microdados do Pix, notas fiscais e IA para medir inflação de serviços e risco bancário antes das defasagens tradicionais.", cls: "" },
    ];
    document.getElementById("e07-fronteiras-grid").innerHTML = fronts
      .map((f) => `<div class="node-card ${f.cls}"><span class="node-kicker">${f.kicker}</span><div class="node-big" style="font-size:1rem">${f.big}</div><p class="node-desc">${f.desc}</p></div>`)
      .join("");
  }

  function renderE07SimTable() {
    document.getElementById("e07-sim-table-body").innerHTML = DATA.estudo07.sim_4modelos_2036
      .map(
        (r) => `<tr class="${r.codigo_bc === "BC4_Nova_Geracao_Integrado" ? "row-highlight" : r.codigo_bc === "BC3_Desenvolvimentista" && r.escola === "NK" ? "row-alert" : ""}">
          <td><strong>${r.modelo_bc}</strong></td>
          <td><span class="badge ${r.escola === "SFC" ? "badge-teal" : "badge-amber"}">${r.escola}</span></td>
          <td class="num">${fmt(r.ipca_pct, 2)}%</td>
          <td class="num">${fmtSigned(r.desvio_expectativa_pp, 2)}</td>
          <td class="num">${fmt(r.selic_nominal_pct, 1)}% / <strong>${fmt(r.selic_real_exante_pct, 2)}%</strong></td>
          <td class="num">${fmt(r.spread_pp, 1)}</td>
          <td class="num">${fmt(r.inadimplencia_pct, 2)}%</td>
          <td class="num"><strong>+${fmt(r.pib_acumulado_pct, 1)}%</strong></td>
          <td class="num">${fmt(r.fbkf_pct_pib, 2)}%</td>
          <td class="num">${fmt(r.dbgg_pct_pib, 1)}%</td>
          <td class="num" style="color:${r.renda_40p_acumulada_pct < 0 ? COLORS.coral : COLORS.emerald};font-weight:700">${fmtSigned(r.renda_40p_acumulada_pct, 1, "%")}</td>
        </tr>`
      )
      .join("");
  }

  // ========================================================================
  // 9. ABA 6 — BRASIL VS. MUNDO & 14 EPISÓDIOS DE AUSTERIDADE
  // ========================================================================
  let a3Metric = "pib_pc";
  let a3EpFilter = "validos";
  const PEER_COLORS = { BRA: COLORS.teal, KOR: COLORS.emerald, CHN: COLORS.coral, POL: COLORS.indigo, CHL: COLORS.amber, MEX: COLORS.purple, USA: "#7b848c" };

  function initAba4Mundo() {
    document.querySelectorAll("#intl-metric-btns .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#intl-metric-btns .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        a3Metric = btn.dataset.metric;
        renderAba4Intl();
      });
    });

    document.querySelectorAll("#a3-ep-filters .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#a3-ep-filters .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        a3EpFilter = btn.dataset.filter;
        renderAba4Austeridade();
      });
    });

    document.getElementById("btn-csv-a3").addEventListener("click", () => {
      const rows = DATA.aba3.episodios;
      downloadText("austeridade_14_episodios_1985_2025.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
    });

    renderAba4Intl();
    renderAba4PeerCards();
    renderAba4Austeridade();
    renderAba4EventStudy();
    renderAba4Destaques();
  }

  function renderAba4Intl() {
    const subs = {
      pib_pc: "PIB per capita em Paridade de Poder de Compra (US$ constantes). O Brasil recuou de 28,5% para 26,0% dos EUA, enquanto Coreia (72,8%) e Polônia (59,6%) dispararam.",
      tfp: "Produtividade Total dos Fatores (PWT 11.0, 1990 = 100). O Brasil ficou em 7º de 7 países (-0,83% a.a., caindo a 76,0).",
      fbkf: "Taxa de Investimento — FBKF (% do PIB). Média brasileira de 18,2% (7º de 7), metade da China (37,8%) e bem abaixo da Coreia (31,9%).",
      exp_manuf: "Participação de Manufaturados nas Exportações (%). O Brasil caiu na contramão de Coreia (89%), China (90%) e Polônia (77%).",
    };
    const suffixes = { pib_pc: "", tfp: "", fbkf: "%", exp_manuf: "%" };
    const decs = { pib_pc: 0, tfp: 1, fbkf: 1, exp_manuf: 1 };

    document.getElementById("a3-intl-sub").textContent = subs[a3Metric];
    const series = ["BRA", "KOR", "POL", "CHL", "CHN", "MEX", "USA"].map((iso) => {
      const p = DATA.aba3.series_paises[iso];
      return { label: p.nome, color: PEER_COLORS[iso], width: iso === "BRA" ? 3.2 : 1.9, dashed: iso === "USA", values: p[a3Metric] };
    });
    renderLegend("legend-a3-intl", series.map((s) => ({ label: s.label, color: s.color, dashed: s.dashed })));
    renderLineChart("chart-a3-intl", {
      labels: DATA.aba3.anos_intl.map(String), ySuffix: suffixes[a3Metric], yDec: decs[a3Metric], height: 280,
      refLines: a3Metric === "tfp" ? [{ value: 100, color: COLORS.ink, label: "1990 = 100", dash: "3,3" }] : [],
      series,
    });
  }

  function renderAba4PeerCards() {
    const bra = DATA.aba3.paises_resumo.find((p) => p.iso3 === "BRA");
    const kor = DATA.aba3.paises_resumo.find((p) => p.iso3 === "KOR");
    const pol = DATA.aba3.paises_resumo.find((p) => p.iso3 === "POL");
    const chn = DATA.aba3.paises_resumo.find((p) => p.iso3 === "CHN");
    const cards = [
      { kicker: "Produtividade (PTF, 7º/7)", big: `${fmt(bra.cagr_tfp, 2)}% a.a.`, desc: `Brasil caiu a 76,0 (1990=100). Polônia: ${fmt(pol.tfp_2023_base1990, 0)} · Coreia: ${fmt(kor.tfp_2023_base1990, 0)}.`, cls: "accent-coral" },
      { kicker: "Investimento Médio (7º/7)", big: `${fmt(bra.fbkf_media, 1)}% PIB`, desc: `Poupança média ${fmt(bra.poupanca_media, 1)}% PIB. Coreia: ${fmt(kor.fbkf_media, 1)}% · China: ${fmt(chn.fbkf_media, 1)}%.`, cls: "accent-amber" },
      { kicker: "Convergência vs. EUA", big: `${fmtSigned(bra.ganho_conv_pp, 1, " p.p.")}`, desc: `Brasil foi de ${fmt(bra.pct_eua_1990, 1)}% a ${fmt(bra.pct_eua_2024, 1)}% dos EUA. Coreia ganhou +${fmt(kor.ganho_conv_pp, 1)} p.p.`, cls: "" },
      { kicker: "Abertura Comercial (7º/7)", big: `${fmt(bra.abertura_media, 1)}% PIB`, desc: `Economia mais fechada entre emergentes (Polônia ${fmt(pol.abertura_media, 0)}%, Coreia ${fmt(kor.abertura_media, 0)}%).`, cls: "accent-indigo" },
    ];
    document.getElementById("a3-paises-cards").innerHTML = cards
      .map((c) => `<div class="node-card ${c.cls}"><span class="node-kicker">${c.kicker}</span><div class="node-big">${c.big}</div><p class="node-desc">${c.desc}</p></div>`)
      .join("");
  }

  function renderAba4Austeridade() {
    let eps = DATA.aba3.episodios.slice();
    document.getElementById("a3-irl-alert").style.display = a3EpFilter === "todos14" ? "block" : "none";
    if (a3EpFilter === "validos") eps = eps.filter((e) => e.alerta_irl === 0);
    else if (a3EpFilter === "Moeda_Propria") eps = eps.filter((e) => e.alerta_irl === 0 && e.regime === "Moeda_Propria");
    else if (a3EpFilter === "Euro_CambioFixo") eps = eps.filter((e) => e.alerta_irl === 0 && e.regime === "Euro_CambioFixo");

    renderLegend("legend-a3-aust", [
      { label: "Durante o Ajuste (t0..t+3)", color: COLORS.coral },
      { label: "Pós-Ajuste (t+4..t+10 pré-COVID)", color: COLORS.teal },
    ]);
    renderGroupedBarChart("chart-a3-austeridade", {
      labels: eps.map((e) => `${e.iso3} ${String(e.t0).slice(2)}`),
      fullLabels: eps.map((e) => `${e.pais} (${e.t0}–${e.tf}) · ${e.regime_detalhe}`),
      ySuffix: "%",
      series: [
        { label: "PIB Durante (% a.a.)", color: COLORS.coral, values: eps.map((e) => e.pib_durante) },
        { label: "PIB Pós pré-COVID (% a.a.)", color: COLORS.teal, values: eps.map((e) => e.pib_pos_precovid) },
      ],
    });

    document.getElementById("a3-ep-table-body").innerHTML = eps
      .map(
        (e) => `<tr class="${e.alerta_irl ? "row-alert" : e.iso3 === "BRA" ? "row-highlight" : ""}">
          <td><strong>${e.pais} ${e.t0}–${e.tf}</strong>${e.alerta_irl ? " ⚠️" : ""}</td>
          <td><span class="badge ${e.regime === "Moeda_Propria" ? "badge-emerald" : "badge-coral"}">${e.regime === "Moeda_Propria" ? "Moeda Própria" : "Euro / Fixo"}</span></td>
          <td>${e.tipo_ajuste}</td><td class="num">${fmtSigned(e.pib_durante, 2, "%")}</td>
          <td class="num">${fmtSigned(e.pib_pos_precovid, 2, "%")}</td><td class="num">${fmt(e.pib_pc_precovid, 1)}</td>
          <td class="num">${e.anos_recuperar === null ? "Não recup." : fmt(e.anos_recuperar, 0) + " anos"}</td>
          <td class="num" style="color:${e.d_divida_precovid_pp < 0 ? COLORS.emerald : COLORS.coral};font-weight:700">${fmtSigned(e.d_divida_precovid_pp, 1)}</td>
          <td class="num">${fmtSigned(e.d_fbkf_pp, 2)}</td><td class="num">${fmtSigned(e.d_exp_pp, 1)}</td><td class="num">${fmt(e.tfp_precovid, 1)}</td>
        </tr>`
      )
      .join("");
  }

  function renderAba4EventStudy() {
    const es = DATA.aba3.event_study;
    const mp = es.filter((r) => r.grupo === "Moeda_Propria_7");
    const ef = es.filter((r) => r.grupo === "Euro_CambioFixo_6_sem_IRL");
    renderLegend("legend-a3-es", [
      { label: "Moeda Própria (7 episódios — mediana)", color: COLORS.emerald },
      { label: "Euro / Câmbio Fixo (6 episódios, sem IRL — mediana)", color: COLORS.coral },
    ]);
    renderLineChart("chart-a3-eventstudy", {
      labels: mp.map((r) => (r.tau >= 0 ? `t+${r.tau}` : `t${r.tau}`)), yDec: 0,
      refLines: [{ value: 100, color: COLORS.ink, label: "Pico pré-ajuste = 100", dash: "3,3" }],
      series: [
        { label: "Moeda Própria", color: COLORS.emerald, width: 2.8, values: mp.map((r) => r.pib_pc_mediana) },
        { label: "Euro / Câmbio Fixo", color: COLORS.coral, width: 2.8, values: ef.map((r) => r.pib_pc_mediana) },
      ],
    });
  }

  function renderAba4Destaques() {
    const picks = [
      { id: "SWE_1993_1998", nota: "Padrão-ouro: corte de gasto corrente (-13 p.p.), coroa depreciada (-19%), exportações +14,9 p.p. e juros reais caíram de 7,5% para 2,7%." },
      { id: "CAN_1994_1999", nota: "Corte de gasto (-8 p.p.) com moeda flutuante e boom dos EUA: dívida despencou -22,8 p.p., FBKF subiu e PTF avançou a 105,5." },
      { id: "GRC_2010_2018", nota: "Armadilha sem moeda própria: PIB encolheu -6,5%/ano, desemprego foi a 27,7%, dívida saltou +55 p.p. e PTF caiu a 83,8." },
      { id: "ITA_2011_2019", nota: "Ajuste incompleto no Euro: levou 10 anos para recuperar o PIB per capita, PTF ficou em 95,7 e a dívida subiu +15,1 p.p." },
      { id: "GBR_2010_2016", nota: "Corte pesado de gastos (-12,4 p.p.) pós-2008 com juros baixos: dívida ainda subiu +19,9 p.p. (até 2019) e PTF estagnou." },
      { id: "BRA_2015_2019", nota: "Brasil 1999 vs. 2015: em 1999 recuperou em 1 ano (commodities + câmbio); em 2015–19 cortou GND 4 pela metade (0,99%→0,51%), levou 9 anos e PTF caiu a 76,0." },
    ];
    const map = {};
    DATA.aba3.episodios.forEach((e) => (map[e.id] = e));
    document.getElementById("a3-destaques-grid").innerHTML = picks
      .map((pk) => {
        const e = map[pk.id];
        if (!e) return "";
        return `<div class="case-card">
          <div class="case-head"><h5 class="case-title">${e.pais} (${e.t0}–${e.tf})</h5><span class="badge ${e.regime === "Moeda_Propria" ? "badge-emerald" : "badge-coral"}">${e.regime === "Moeda_Propria" ? "Moeda Própria" : "Euro / Fixo"}</span></div>
          <div class="case-stats">
            <div><span>PIB Dur. / Pós:</span><br/><strong>${fmtSigned(e.pib_durante, 1, "%")} / ${fmtSigned(e.pib_pos_precovid, 1, "%")}</strong></div>
            <div><span>&Delta; Dívida (pré-COVID):</span><br/><strong style="color:${e.d_divida_precovid_pp < 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(e.d_divida_precovid_pp, 1, " p.p.")}</strong></div>
            <div><span>Recuperou em:</span><br/><strong>${e.anos_recuperar === null ? "Nunca" : fmt(e.anos_recuperar, 0) + " anos"}</strong></div>
            <div><span>PTF Pós:</span><br/><strong>${fmt(e.tfp_precovid, 1)}</strong></div>
          </div>
          <p style="font-size:.78rem;color:#3a4650;margin:.3rem 0 0">${pk.nota}</p>
        </div>`;
      })
      .join("");
  }

  // ========================================================================
  // 9. ABA 5 — A DÉCADA DOS TETOS (2016–2026)
  // ========================================================================
  const a4State = { school: "ambas", ec95Var: "2A_EC95_Rigida_Absoluta_Sem_2020", trVar: "3A_Transicao_Recorrente_6pct_aa" };

  function initAba5Tetos() {
    const accents = ["", "accent-coral", "accent-amber", "accent-indigo"];
    document.getElementById("a4-regimes-grid").innerHTML = DATA.aba4.medias_regimes
      .map(
        (r, i) => `<div class="node-card ${accents[i] || ""}"><span class="node-kicker">${r.regime}</span><div class="node-big">DBGG ${fmt(r.dbgg_fim_periodo_pct_pib, 1)}%</div><p class="node-desc">Primário RTN: <strong>${fmtSigned(r.primario_rtn_pct_pib, 2, "%")}</strong> · Juros: <strong>${fmt(r.juros_nominais_bcb_pct_pib, 2)}%</strong> · GND 4: <strong>${fmt(r.gnd4_pct_pib, 2)}%</strong> · PIB: <strong>${fmtSigned(r.pib_var_real_media_pct, 2, "%")}</strong>.</p></div>`
      )
      .join("");

    const bindPills = (sel, key) => {
      document.querySelectorAll(`${sel} .pill-btn`).forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(`${sel} .pill-btn`).forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          a4State[key] = btn.dataset.school || btn.dataset.var;
          renderAba5Charts();
        });
      });
    };
    bindPills("#a4-escola-btns", "school");
    bindPills("#a4-ec95-var-btns", "ec95Var");
    bindPills("#a4-tr-var-btns", "trVar");

    document.getElementById("btn-csv-a4").addEventListener("click", () => {
      const rows = DATA.aba4.ec95_contrafactual.concat(DATA.aba4.transicao_contrafactual);
      downloadText("contrafactuais_regimes_fiscais_2016_2026.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
    });

    const sh = DATA.aba4.shutdown_ec95;
    renderLegend("legend-a4-shut", [
      { label: "Discricionárias realizadas (R$ bi)", color: COLORS.teal },
      { label: "Sobra sob EC 95 (c/ Bolsa Família ampliado)", color: COLORS.coral },
      { label: "Sobra sob EC 95 (mesmo SEM Bolsa Família ampliado)", color: COLORS.amber, dashed: true },
    ]);
    renderLineChart("chart-a4-shutdown", {
      labels: sh.map((r) => String(r.ano)), yDec: 0,
      refLines: [{ value: 0, color: COLORS.coral, label: "ZERO = SHUTDOWN OPERACIONAL", dash: "4,3" }],
      series: [
        { label: "Discricionárias Reais (R$ bi)", color: COLORS.teal, values: sh.map((r) => r.disc_realizada_bi) },
        { label: "Sobra EC 95 c/ BF (R$ bi)", color: COLORS.coral, width: 2.6, values: sh.map((r) => r.disc_sobra_sem_extra_bi) },
        { label: "Sobra EC 95 Orgânica (R$ bi)", color: COLORS.amber, dashed: true, values: sh.map((r) => r.disc_sobra_organica_bi) },
      ],
    });

    renderAba5Charts();
    renderAba5AuditTable();
  }

  function renderAba5Charts() {
    const sch = a4State.school;
    const ecAll = DATA.aba4.ec95_contrafactual.filter((r) => r.variante === a4State.ec95Var);
    const ecSfc = ecAll.filter((r) => r.modelo === "Modelo_A_SFC");
    const ecNk = ecAll.filter((r) => r.modelo === "Modelo_B_NK");
    const lS = ecSfc[ecSfc.length - 1];
    const lN = ecNk[ecNk.length - 1];

    const callout = document.getElementById("a4-ec95-callout");
    if (a4State.ec95Var === "2A_EC95_Rigida_Absoluta_Sem_2020") {
      callout.className = "callout callout-danger";
      callout.innerHTML = `<strong>Variante 2A (Sem Orçamento de Guerra em 2020):</strong> remover os R$ 616,2 bi provocaria <strong>colapso de -24,4% (NK) a -26,6% (SFC) na renda dos 40% mais pobres em 2020</strong>. Em 2026, DBGG ficaria em <strong>${fmt(lN.dbgg_cf_pct, 1)}% (NK)</strong> ou <strong>${fmt(lS.dbgg_cf_pct, 1)}% (SFC)</strong>, mas sob <em>shutdown</em> a partir de 2023–25 e PIB <strong>${fmtSigned(lS.dPIB_pct, 2, "%")} (SFC)</strong> vs. <strong>${fmtSigned(lN.dPIB_pct, 2, "%")} (NK)</strong>.`;
    } else {
      callout.className = "callout callout-warn";
      callout.innerHTML = `<strong>Variante 2B (Retorno rígido em 2021–2026):</strong> DBGG 2026 cairia a <strong>${fmt(lN.dbgg_cf_pct, 1)}% (NK, juro ${fmt(lN.juro_real_cf, 2)}%)</strong> ou <strong>${fmt(lS.dbgg_cf_pct, 1)}% (SFC)</strong> — mas o PIB perderia <strong>${fmtSigned(lS.dPIB_pct, 2, "%")} (SFC)</strong> a <strong>${fmtSigned(lN.dPIB_pct, 2, "%")} (NK)</strong> e a renda dos 40% mais pobres cairia <strong>${fmtSigned(lS.dRenda40_pct, 1, "%")} a ${fmtSigned(lN.dRenda40_pct, 1, "%")}</strong>.`;
    }

    const ecSeries = [{ label: "DBGG Realizada (% PIB)", color: COLORS.ink, width: 2.8, values: ecSfc.map((r) => r.dbgg_real_pct) }];
    const ecLeg = [{ label: "DBGG Realizada (BCB)", color: COLORS.ink }];
    if (sch === "ambas" || sch === "Modelo_A_SFC") { ecSeries.push({ label: "EC 95 Rígida — SFC", color: COLORS.teal, dashed: true, values: ecSfc.map((r) => r.dbgg_cf_pct) }); ecLeg.push({ label: "EC 95 (SFC)", color: COLORS.teal, dashed: true }); }
    if (sch === "ambas" || sch === "Modelo_B_NK") { ecSeries.push({ label: "EC 95 Rígida — NK", color: COLORS.amber, dashed: true, values: ecNk.map((r) => r.dbgg_cf_pct) }); ecLeg.push({ label: "EC 95 (NK)", color: COLORS.amber, dashed: true }); }
    renderLegend("legend-a4-ec95", ecLeg);
    renderLineChart("chart-a4-ec95", { labels: ecSfc.map((r) => String(r.ano)), ySuffix: "%", yDec: 0, series: ecSeries });

    const trAll = DATA.aba4.transicao_contrafactual.filter((r) => r.variante === a4State.trVar);
    const trSfc = trAll.filter((r) => r.modelo === "Modelo_A_SFC");
    const trNk = trAll.filter((r) => r.modelo === "Modelo_B_NK");
    const tS = trSfc[trSfc.length - 1];
    const tN = trNk[trNk.length - 1];
    const trSeries = [{ label: "DBGG Realizada (LC 200)", color: COLORS.ink, width: 2.8, values: trSfc.map((r) => r.dbgg_real_pct) }];
    const trLeg = [{ label: "LC 200 Realizada (83,7%)", color: COLORS.ink }];
    if (sch === "ambas" || sch === "Modelo_A_SFC") { trSeries.push({ label: "Transição Contínua — SFC", color: COLORS.teal, dashed: true, values: trSfc.map((r) => r.dbgg_cf_pct) }); trLeg.push({ label: "Transição (SFC)", color: COLORS.teal, dashed: true }); }
    if (sch === "ambas" || sch === "Modelo_B_NK") { trSeries.push({ label: "Transição Contínua — NK", color: COLORS.coral, dashed: true, values: trNk.map((r) => r.dbgg_cf_pct) }); trLeg.push({ label: "Transição (NK)", color: COLORS.coral, dashed: true }); }
    renderLegend("legend-a4-tr", trLeg);
    renderLineChart("chart-a4-transicao", { labels: trSfc.map((r) => String(r.ano)), ySuffix: "%", yDec: 1, series: trSeries });

    const d23 = DATA.aba4.decomposicao_2023;
    document.getElementById("a4-tr-summary").innerHTML = `
      <span class="badge badge-indigo">Decomposição de 2023 &amp; Freio da LC 200</span>
      <h4 style="margin:.5rem 0 .4rem;font-family:var(--font-serif)">Precatórios vs. Expansão Recorrente</h4>
      <p style="font-size:.84rem;color:#3a4650;margin:0 0 .6rem">
        Em 2023, a despesa primária real saltou <strong>+R$ ${fmt(d23.var_bruta_2023_bi, 1)} bi (+${fmt(d23.var_bruta_2023_pct, 2)}%)</strong>, mas <strong>R$ ${fmt(d23.delta_precatorios_2023_bi, 1)} bi</strong> foram quitação única de precatórios represados. Sem eles, a expansão recorrente foi <strong>+${fmt(d23.var_recorrente_2023_sem_prec_pct, 2)}%</strong>.
      </p>
      <div class="case-stats" style="background:var(--bg);padding:.72rem;border-radius:8px;border:1px solid var(--border)">
        <div><span>DBGG 2026 sem LC 200 (SFC):</span><br/><strong>${fmt(tS.dbgg_cf_pct, 2)}% (${fmtSigned(tS.dDBGG_pp, 2, " p.p.")})</strong></div>
        <div><span>DBGG 2026 sem LC 200 (NK):</span><br/><strong style="color:${COLORS.coral}">${fmt(tN.dbgg_cf_pct, 2)}% (${fmtSigned(tN.dDBGG_pp, 2, " p.p.")})</strong></div>
        <div><span>PIB 2026 (SFC | NK):</span><br/><strong>${fmtSigned(tS.dPIB_pct, 2, "%")} | ${fmtSigned(tN.dPIB_pct, 2, "%")}</strong></div>
        <div><span>Juro Real 2026 (SFC | NK):</span><br/><strong>${fmt(tS.juro_real_cf, 2)}% | ${fmt(tN.juro_real_cf, 2)}%</strong></div>
      </div>`;
  }

  function renderAba5AuditTable() {
    const all26 = DATA.aba4.ec95_contrafactual.concat(DATA.aba4.transicao_contrafactual).filter((r) => r.ano === 2026);
    const nice = {
      "2A_EC95_Rigida_Absoluta_Sem_2020": "2A — EC 95 Rígida Absoluta",
      "2B_EC95_Rigida_Pos_Pandemia_2021_2026": "2B — EC 95 Rígida Pós-Pandemia",
      "3A_Transicao_Recorrente_6pct_aa": "3A — PEC Transição (+6% a.a.)",
      "3B_Transicao_Forte_10pct_aa": "3B — PEC Transição (+10% a.a.)",
    };
    document.getElementById("a4-table-body").innerHTML = all26
      .map(
        (r) => `<tr><td><strong>${nice[r.variante] || r.variante}</strong></td><td><span class="badge ${r.modelo === "Modelo_A_SFC" ? "badge-teal" : "badge-amber"}">${r.modelo === "Modelo_A_SFC" ? "SFC" : "NK"}</span></td><td class="num">${fmtSigned(r.dPIB_pct, 2, "%")}</td><td class="num">${fmt(r.fbkf_cf_pct, 2)}%</td><td class="num">${fmt(r.juro_real_cf, 2)}%</td><td class="num">${fmt(r.dbgg_cf_pct, 2)}%</td><td class="num">${fmtSigned(r.dDBGG_pp, 2)}</td><td class="num">${fmtSigned(r.dRenda40_pct, 2, "%")}</td></tr>`
      )
      .join("");
  }

  // ========================================================================
  // 10. ABA 6 — GLOSSÁRIO ECONÔMICO (32 TERMOS + BUSCA + SALTO RÁPIDO)
  // ========================================================================
  let glossCat = "Todos";
  let glossQuery = "";

  const CAT_BADGE = {
    "Fiscal & Dívida": "badge-coral",
    "Juros & Moeda": "badge-amber",
    "Crescimento & Indústria": "badge-teal",
    "Trabalho & Social": "badge-emerald",
    "Modelos & Estatística": "badge-indigo",
  };

  function initAba6Glossario() {
    document.getElementById("gloss-search").addEventListener("input", (e) => {
      glossQuery = e.target.value.trim();
      renderGlossario();
    });
    document.querySelectorAll("#gloss-cat-filters .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#gloss-cat-filters .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        glossCat = btn.dataset.cat;
        renderGlossario();
      });
    });
    renderGlossario();
  }

  function renderGlossario(flashTerm) {
    const q = glossQuery.toLowerCase();
    const list = GLOSSARY.filter((item) => {
      if (glossCat !== "Todos" && item.cat !== glossCat) return false;
      if (!q) return true;
      return (
        item.termo.toLowerCase().includes(q) ||
        item.oquee.toLowerCase().includes(q) ||
        item.exemplo.toLowerCase().includes(q) ||
        item.debate.toLowerCase().includes(q)
      );
    });

    document.getElementById("gloss-count").textContent = `Exibindo ${list.length} de ${GLOSSARY.length} termos.`;
    document.getElementById("gloss-grid").innerHTML = list.length
      ? list
          .map((item) => {
            const hl = flashTerm && item.termo.toLowerCase().includes(flashTerm.toLowerCase()) ? "flash-highlight" : "";
            return `<article class="gloss-card ${hl}">
              <div class="gloss-card-head">
                <h4 class="gloss-term">${item.termo}</h4>
                <span class="badge ${CAT_BADGE[item.cat] || "badge-muted"}">${item.cat}</span>
              </div>
              <p class="gloss-row"><strong>O que é:</strong> ${item.oquee}</p>
              <p class="gloss-row"><strong>Exemplo real no Brasil:</strong> ${item.exemplo}</p>
              <p class="gloss-row"><strong>Por que gera debate:</strong> ${item.debate}</p>
            </article>`;
          })
          .join("")
      : `<div class="card">Nenhum termo encontrado para "<strong>${glossQuery}</strong>". Tente limpar a busca ou escolher "Todos".</div>`;
  }

  // ========================================================================
  // 10B. ABA SAÍDAS DA DÍVIDA (ESTUDO 11 v1 + v2 — REALIDADE MATERIAL)
  // ========================================================================
  const e11State = {
    videoMode: "desktop",
    hypCat: "todas",
    lens: "EMP_PURA",
  };

  function jumpToTabAware(alvo) {
    if (!alvo) return;
    const linkSub = document.querySelector(`.tabs-bar a.tab-btn[data-tab="${alvo}"]`);
    if (linkSub && linkSub.getAttribute("href") && alvo !== window.MBC_INITIAL_TAB) {
      window.location.href = linkSub.getAttribute("href");
      return;
    }
    if (typeof globalSwitchTab === "function") {
      globalSwitchTab(alvo);
    }
  }

  function fixE11MpaMediaPaths() {
    const linkCss = document.querySelector('link[rel="stylesheet"][href*="styles.css"]');
    if (!linkCss) return;
    const href = linkCss.getAttribute("href") || "";
    const idx = href.indexOf("styles.css");
    if (idx <= 0) return;
    const prefix = href.slice(0, idx);
    ["e11-video-desktop", "e11-video-mobile"].forEach((vidId) => {
      const vid = document.getElementById(vidId);
      if (!vid) return;
      const poster = vid.getAttribute("poster") || "";
      if (poster.startsWith("midia/")) {
        vid.setAttribute("poster", prefix + poster);
      }
      vid.querySelectorAll("source, track").forEach((node) => {
        const src = node.getAttribute("src") || "";
        if (src.startsWith("midia/")) {
          node.setAttribute("src", prefix + src);
        }
      });
    });
  }

  function initAbaEstudo11() {
    const e11 = DATA.estudo11;
    if (!e11) return;

    fixE11MpaMediaPaths();

    const vidDesktop = document.getElementById("e11-video-desktop");
    const vidMobile = document.getElementById("e11-video-mobile");
    const wrapDesktop = document.getElementById("e11-video-wrap-desktop");
    const wrapMobile = document.getElementById("e11-video-wrap-mobile");
    const btnDesktop = document.getElementById("btn-e11-vid-desktop");
    const btnMobile = document.getElementById("btn-e11-vid-mobile");
    const modeBadge = document.getElementById("e11-vid-mode-badge");

    function setVideoMode(mode, isAuto) {
      const targetMode = mode === "mobile" ? "mobile" : "desktop";
      const prevVid = e11State.videoMode === "mobile" ? vidMobile : vidDesktop;
      const nextVid = targetMode === "mobile" ? vidMobile : vidDesktop;
      let savedTime = 0;
      if (prevVid && prevVid !== nextVid) {
        try {
          if (!prevVid.paused) prevVid.pause();
          if (Number.isFinite(prevVid.currentTime) && prevVid.currentTime > 0) {
            savedTime = prevVid.currentTime;
          }
        } catch (_err) {
          // ignora em ambiente sem mídia carregada
        }
      }

      e11State.videoMode = targetMode;
      if (wrapDesktop) wrapDesktop.classList.toggle("is-hidden", targetMode !== "desktop");
      if (wrapMobile) wrapMobile.classList.toggle("is-hidden", targetMode !== "mobile");
      if (btnDesktop) {
        btnDesktop.classList.toggle("active", targetMode === "desktop");
        btnDesktop.setAttribute("aria-pressed", targetMode === "desktop" ? "true" : "false");
      }
      if (btnMobile) {
        btnMobile.classList.toggle("active", targetMode === "mobile");
        btnMobile.setAttribute("aria-pressed", targetMode === "mobile" ? "true" : "false");
      }
      if (modeBadge) {
        const prefix = isAuto ? "Auto" : "Manual";
        modeBadge.textContent = targetMode === "mobile" ? `${prefix}: Mobile 9:16` : `${prefix}: Desktop 16:9`;
      }

      if (nextVid && savedTime > 0) {
        const applySeek = () => {
          try { nextVid.currentTime = savedTime; } catch (_err) {}
        };
        if (nextVid.readyState >= 1) {
          applySeek();
        } else {
          nextVid.addEventListener("loadedmetadata", applySeek, { once: true });
        }
      }
    }

    const initialAutoMode = typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop";
    setVideoMode(initialAutoMode, true);

    if (btnDesktop) btnDesktop.addEventListener("click", () => setVideoMode("desktop", false));
    if (btnMobile) btnMobile.addEventListener("click", () => setVideoMode("mobile", false));

    // Capítulos clicáveis sincronizados com os vídeos (7 capítulos · 2m25s)
    const chapBox = document.getElementById("e11-chapters-list");
    const caps = e11.capitulos_video || [];
    if (chapBox && caps.length) {
      chapBox.innerHTML = caps
        .map(
          (c, i) => `<button type="button" class="e11-chapter-btn ${i === 0 ? "is-active" : ""}" data-start="${c.start}" data-idx="${c.idx}">
            <span class="e11-chapter-top">
              <span class="e11-chapter-time">${c.time_label || "0:00"}</span>
              <span class="e11-chapter-title">${c.idx}. ${c.titulo}</span>
            </span>
            <span class="e11-chapter-summary">${c.fala}</span>
          </button>`
        )
        .join("");

      const highlightChapter = (timeSec) => {
        let activeIdx = 0;
        for (let i = 0; i < caps.length; i++) {
          if (timeSec + 0.15 >= Number(caps[i].start || 0)) activeIdx = i;
        }
        chapBox.querySelectorAll(".e11-chapter-btn").forEach((b, i) => {
          b.classList.toggle("is-active", i === activeIdx);
        });
      };

      chapBox.addEventListener("click", (evt) => {
        const btn = evt.target.closest(".e11-chapter-btn");
        if (!btn) return;
        const sec = Number(btn.dataset.start || 0);
        const activeVid = e11State.videoMode === "mobile" ? vidMobile : vidDesktop;
        if (activeVid) {
          const jump = () => {
            try {
              activeVid.currentTime = sec;
              const p = activeVid.play();
              if (p && typeof p.catch === "function") p.catch(() => {});
            } catch (_err) {}
          };
          if (activeVid.readyState >= 1) jump();
          else {
            activeVid.addEventListener("loadedmetadata", jump, { once: true });
            try { activeVid.load(); } catch (_err) {}
          }
          highlightChapter(sec);
          const card = document.getElementById("e11-video-card");
          if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });

      [vidDesktop, vidMobile].forEach((v) => {
        if (!v) return;
        v.addEventListener("timeupdate", () => highlightChapter(v.currentTime || 0));
      });
    }

    // Filtros das 9 hipóteses
    const hypFilters = document.getElementById("e11-hyp-filters");
    if (hypFilters) {
      hypFilters.querySelectorAll(".pill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          hypFilters.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          e11State.hypCat = btn.dataset.cat || "todas";
          renderE11Hipoteses();
        });
      });
    }

    // Delegação de clique para links internos dentro dos cards dinâmicos das 9 hipóteses
    const hypGrid = document.getElementById("e11-hyp-grid");
    if (hypGrid) {
      hypGrid.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-jump-tab]");
        if (!btn) return;
        jumpToTabAware(btn.dataset.jumpTab);
      });
    }

    // Seletor de lente dos pacotes (EMP_PURA / HET_PURA / ORT_PURA)
    const lensBar = document.getElementById("e11-lens-bar");
    if (lensBar) {
      lensBar.querySelectorAll(".pill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          lensBar.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          e11State.lens = btn.dataset.lens || "EMP_PURA";
          renderE11PacotesChart();
        });
      });
    }

    // Botões CSV do Estudo 11
    const dlSimV2 = () => {
      const rows = e11.simulacao_v2 || [];
      if (!rows.length) return;
      downloadText("estudo11_v2_simulacao_sem_vies_v1_vs_v2.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
    };
    const dlEconE1 = () => {
      const rows = e11.econometria_risco || [];
      if (!rows.length) return;
      downloadText("estudo11_v2_econometria_risco_fiscal_11coefs.csv", toCSV(rows, Object.keys(rows[0])), "text/csv;charset=utf-8");
    };
    const btnCsv = document.getElementById("btn-csv-e11");
    const btnCsvE1 = document.getElementById("btn-csv-e11-e1");
    const btnCsvE3 = document.getElementById("btn-csv-e11-e3");
    if (btnCsv) btnCsv.addEventListener("click", dlSimV2);
    if (btnCsvE3) btnCsvE3.addEventListener("click", dlSimV2);
    if (btnCsvE1) btnCsvE1.addEventListener("click", dlEconE1);

    renderE11Hipoteses();
    renderE11ForestPlot();
    renderE11PacotesChart();
    renderE11TechAudit();
  }

  function cleanCitizenE11Text(str) {
    if (!str || !isCitizenMode()) return str || "";
    return String(str)
      .replace(/\s*\(NOVO\s*v\d+\)/gi, "")
      .replace(/\s*\(auditoria\s*v1\s*→\s*v2\)/gi, " (nos dados reais)")
      .replace(/\s*\(EMP_PURA\)/gi, " (nos dados reais)")
      .replace(/\s*\(HET_PURA\)/gi, " (na visão estrutural)")
      .replace(/\s*\(ORT_PURA\)/gi, " (na visão ortodoxa)")
      .replace(/\bEMP_PURA\b/g, "Dados Reais")
      .replace(/\bHET_PURA\b/g, "Visão Estrutural")
      .replace(/\bORT_PURA\b/g, "Visão Ortodoxa")
      .replace(/^Nova alavanca\b/i, "Alavanca")
      .replace(/\bv1\s*→\s*v2\b/gi, "dados reais")
      .replace(/\s*\(v\d+\)/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function renderE11Hipoteses() {
    const grid = document.getElementById("e11-hyp-grid");
    const list = (DATA.estudo11 && DATA.estudo11.hipoteses_9) || [];
    if (!grid || !list.length) return;

    const citizen = isCitizenMode();
    const filtered = list.filter((h) => {
      if (e11State.hypCat === "todas") return true;
      if (e11State.hypCat === "atalho") return h.categoria === "atalho" || Boolean(h.tem_armadilha);
      return h.categoria === e11State.hypCat;
    });

    const badgeTone = {
      emerald: "badge-emerald",
      teal: "badge-teal",
      indigo: "badge-indigo",
      amber: "badge-amber",
      coral: "badge-coral",
    };

    grid.innerHTML = filtered
      .map((h) => {
        const dlspCls = h.dlsp_delta_emp <= -3 ? "is-good" : h.dlsp_delta_emp > 10 ? "is-bad" : "";
        const pibCls = h.pib_delta_emp >= 1 ? "is-good" : h.pib_delta_emp < -1 ? "is-bad" : "";
        const r40Cls = h.r40_delta_emp >= 1 ? "is-good" : h.r40_delta_emp < -1 ? "is-bad" : "";
        const nomeTxt = cleanCitizenE11Text(h.nome);
        const statusTxt = cleanCitizenE11Text(h.status_real);
        const oQueE = cleanCitizenE11Text(h.o_que_e);
        const entregaReal = cleanCitizenE11Text(h.entrega_real);
        const problemaTrava = cleanCitizenE11Text(h.problema_trava);
        const trapNota = cleanCitizenE11Text(h.armadilha_nota);
        const trapHtml = trapNota
          ? `<div class="e11-hyp-trap"><strong>⚠️ Atenção:</strong> ${trapNota}</div>`
          : "";
        const linksHtml = (h.links_estudos || [])
          .map((lk) => `<button type="button" class="e11-hyp-link-btn" data-jump-tab="${lk.tab}">${lk.label}</button>`)
          .join("");
        const kpiLblDlsp = citizen ? "Dívida Líq. 2036" : "&Delta; DLSP 2036";
        const kpiLblPib = citizen ? "PIB (10 anos)" : "&Delta; PIB 10a";
        const kpiTitle = citizen
          ? "Impacto mediano em 2036 comparado a não fazer reformas (nos dados reais)"
          : `Impacto mediano em 2036 vs. Inércia (${h.origem_metrica || "EMP_PURA"})`;

        return `<article class="e11-hyp-card tone-${h.status_tone || "teal"}">
          <div class="e11-hyp-top">
            <span class="e11-hyp-id deep-only">${h.id}</span>
            <span class="badge ${badgeTone[h.status_tone] || "badge-teal"}">${statusTxt}</span>
          </div>
          <h4 class="e11-hyp-title">${nomeTxt}</h4>
          <div class="e11-hyp-chips" title="${kpiTitle}">
            <div class="e11-chip ${dlspCls}">
              <span>${kpiLblDlsp}</span>
              <strong>${fmtSigned(h.dlsp_delta_emp, 1, " p.p.")}</strong>
            </div>
            <div class="e11-chip ${pibCls}">
              <span>${kpiLblPib}</span>
              <strong>${fmtSigned(h.pib_delta_emp, 1, "%")}</strong>
            </div>
            <div class="e11-chip ${r40Cls}">
              <span>Renda 40%</span>
              <strong>${fmtSigned(h.r40_delta_emp, 1, "%")}</strong>
            </div>
          </div>
          <p class="e11-hyp-block"><strong>O que faz na prática:</strong> ${oQueE}</p>
          ${trapHtml}
          <details class="e11-hyp-details"${citizen ? "" : " open"}>
            <summary>
              <span>Ver impacto real, limite e estudos ligados</span>
              <span class="e11-hyp-details-hint">Detalhes ▾</span>
            </summary>
            <div class="e11-hyp-details-body">
              <p class="e11-hyp-block"><strong>Entrega real sem mágica:</strong> ${entregaReal}</p>
              <p class="e11-hyp-block"><strong>Trava / Limite real:</strong> ${problemaTrava}</p>
              ${linksHtml ? `<div class="e11-hyp-links">${linksHtml}</div>` : ""}
            </div>
          </details>
        </article>`;
      })
      .join("");
  }

  function renderE11ForestPlot() {
    const box = document.getElementById("chart-e11-risco-fiscal");
    const rows = (DATA.estudo11 && DATA.estudo11.econometria_risco) || [];
    if (!box || !rows.length) return;

    const citizen = isCitizenMode();

    renderLegend(
      "legend-e11-risco-fiscal",
      citizen
        ? [
            { label: "Cinza: Não muda nos dados (cruza o zero)", color: "#7f8c96", dot: true },
            { label: "Azul: Juro dos EUA puxa a Selic no Brasil", color: COLORS.indigo, dot: true },
            { label: "Vermelho: Dívida cobra preço real (juro longo, risco-país e moeda)", color: COLORS.coral, dot: true },
          ]
        : [
            { label: "Sem efeito estatístico (ns — fiscal na taxa curta / avançados)", color: "#7f8c96", dot: true },
            { label: "Fator externo dominante (Juro EUA · US10Y)", color: COLORS.indigo, dot: true },
            { label: "Risco fiscal comprovado (Curva 10Y · EMBI+ · Câmbio emergentes)", color: COLORS.coral, dot: true },
          ]
    );

    const citizenLabels = [
      "Brasil: Superávit → Juro Curto (Selic)",
      "Brasil: +10 p.p. Dívida → Juro Curto",
      "9 Emergentes: Superávit → Juro Curto",
      "9 Emergentes: +10 p.p. Dívida → Juro Curto",
      "Brasil: +10 p.p. Dívida → Inflação (IPCA)",
      "Juro dos EUA (+1 p.p.) → Juro Curto no Brasil",
      "11 Países: +10 p.p. Dívida → Juro Longo (10 anos)",
      "Brasil: +10 p.p. Dívida Bruta → Risco-País",
      "Brasil: +10 p.p. Dívida Líquida → Risco-País",
      "Emergentes: +10 p.p. Dívida → Força da Moeda",
      "Países Ricos: +10 p.p. Dívida → Força da Moeda",
    ];

    const W = 870;
    const rowH = 34;
    const m = { top: 30, right: citizen ? 142 : 114, bottom: 46, left: citizen ? 316 : 292 };
    const H = m.top + rows.length * rowH + m.bottom;
    const pw = W - m.left - m.right;
    const ph = rows.length * rowH;

    let xMin = -2.9;
    let xMax = 2.75;
    rows.forEach((r) => {
      if (r.ci_lo < xMin) xMin = Math.floor(r.ci_lo * 2) / 2 - 0.2;
      if (r.ci_hi > xMax) xMax = Math.ceil(r.ci_hi * 2) / 2 + 0.2;
    });
    const xPos = (v) => m.left + ((v - xMin) / (xMax - xMin)) * pw;
    const xZero = xPos(0);

    const colorOf = (r) => {
      if (r.sig === "ns") return "#7f8c96";
      if (r.grupo === "externo") return COLORS.indigo;
      return COLORS.coral;
    };

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico comparativo de onde a dívida pública cobra preço real versus onde não tem efeito nos dados">`;

    // Grid vertical
    const ticks = [-2.5, -2.0, -1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5, 2.0, 2.5].filter((t) => t >= xMin && t <= xMax);
    ticks.forEach((t) => {
      const x = xPos(t);
      svg += `<line x1="${x.toFixed(1)}" y1="${m.top}" x2="${x.toFixed(1)}" y2="${m.top + ph}" stroke="${t === 0 ? "#182026" : "#ece9e2"}" stroke-width="${t === 0 ? "1.6" : "1"}" ${t === 0 ? 'stroke-dasharray="4,3"' : ""}/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 23}" text-anchor="middle" font-size="10.8" font-weight="${t === 0 ? "700" : "400"}" fill="${t === 0 ? "#182026" : "#616d78"}">${t > 0 ? "+" : ""}${fmt(t, 1)}</text>`;
    });

    svg += `<text x="${xZero.toFixed(1)}" y="${m.top - 10}" text-anchor="middle" font-size="10.6" font-weight="800" fill="#182026">ZERO (sem efeito)</text>`;
    const xAxisCaption = citizen
      ? "Efeito medido nos dados reais (esquerda = cai · zero = não muda · direita = sobe)"
      : "Efeito estimado (p.p. ou % com IC 95%) · Dívida escalada em +10 p.p. PIB; Primário e US10Y em +1 p.p.";
    svg += `<text x="${(m.left + pw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#3a4650">${xAxisCaption}</text>`;

    rows.forEach((r, i) => {
      const cy = m.top + i * rowH + rowH / 2;
      const col = colorOf(r);
      const isSig = r.sig !== "ns";
      const bgFill = i % 2 === 0 ? "#faf9f6" : "#ffffff";

      // Divisórias sutis entre grupos
      if (i === 5 || i === 6) {
        svg += `<line x1="8" y1="${(m.top + i * rowH).toFixed(1)}" x2="${W - 8}" y2="${(m.top + i * rowH).toFixed(1)}" stroke="#d7d2c8" stroke-width="1" stroke-dasharray="3,3"/>`;
      }

      const xLo = xPos(clamp(r.ci_lo, xMin, xMax));
      const xHi = xPos(clamp(r.ci_hi, xMin, xMax));
      const xPt = xPos(r.beta_plot);
      const isPct = r.unidade.includes("% REER");
      const rowLabel = citizen ? citizenLabels[i] || r.label : r.label;
      let valStr;
      if (citizen) {
        if (!isSig) valStr = "Sem efeito";
        else if (isPct) valStr = `${fmtSigned(r.beta_plot, 1, "%")} (moeda)`;
        else if (r.grupo === "externo") valStr = `${fmtSigned(r.beta_plot, 2, " p.p.")} (forte)`;
        else valStr = `${fmtSigned(r.beta_plot, 2, " p.p.")} (real)`;
      } else {
        valStr = `${fmtSigned(r.beta_plot, 2, isPct ? "%" : "")} ${r.sig}`;
      }

      svg += `<g class="e11-fp-row" data-idx="${i}" style="cursor:pointer">`;
      svg += `<rect class="e11-fp-bg" x="6" y="${(m.top + i * rowH + 1).toFixed(1)}" width="${W - 12}" height="${rowH - 2}" rx="5" fill="${bgFill}"/>`;
      svg += `<text x="${m.left - 12}" y="${(cy + 4).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="${isSig ? "700" : "500"}" fill="${isSig ? "#182026" : "#5a6670"}">${rowLabel}</text>`;
      // IC 95%
      svg += `<line x1="${xLo.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${xHi.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${col}" stroke-width="${isSig ? "2.8" : "2.0"}" stroke-opacity="${isSig ? "0.88" : "0.62"}" stroke-linecap="round"/>`;
      svg += `<line x1="${xLo.toFixed(1)}" y1="${(cy - 4.5).toFixed(1)}" x2="${xLo.toFixed(1)}" y2="${(cy + 4.5).toFixed(1)}" stroke="${col}" stroke-width="1.5" stroke-opacity="0.75"/>`;
      svg += `<line x1="${xHi.toFixed(1)}" y1="${(cy - 4.5).toFixed(1)}" x2="${xHi.toFixed(1)}" y2="${(cy + 4.5).toFixed(1)}" stroke="${col}" stroke-width="1.5" stroke-opacity="0.75"/>`;
      // Ponto
      svg += `<circle cx="${xPt.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isSig ? "5.8" : "4.5"}" fill="${col}" stroke="#ffffff" stroke-width="1.8"/>`;
      // Rótulo direto à direita
      svg += `<text x="${(W - m.right + 12).toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="start" font-size="11.5" font-weight="${isSig ? "800" : "600"}" fill="${col}">${valStr}</text>`;
      svg += `</g>`;
    });

    svg += "</svg>";
    box.innerHTML = svg;

    box.querySelectorAll(".e11-fp-row").forEach((g) => {
      const idx = Number(g.getAttribute("data-idx"));
      const r = rows[idx];
      const bg = g.querySelector(".e11-fp-bg");
      g.addEventListener("mousemove", (evt) => {
        if (bg) bg.setAttribute("fill", "#eef5f7");
        const isPct = r.unidade.includes("% REER");
        const isSig = r.sig !== "ns";
        const rowLabel = citizen ? citizenLabels[idx] || r.label : r.label;
        const html = citizen
          ? `
          <div class="tt-head">${rowLabel}</div>
          <div class="tt-row"><span>Resultado nos dados</span><strong>${isSig ? fmtSigned(r.beta_plot, 2, isPct ? "%" : " p.p.") + " (efeito comprovado)" : "Sem efeito comprovado"}</strong></div>
          <div class="tt-row"><span>Base analisada</span><strong>${r.G_paises} ${r.G_paises > 1 ? "países" : "país"} · ${r.periodo} (${r.N} observações)</strong></div>
          <div style="margin-top:5px;font-size:.76rem;color:#d6e2ea;line-height:1.4">${r.nota}</div>
        `
          : `
          <div class="tt-head">${r.label}</div>
          <div class="tt-row"><span>Efeito exibido (${r.unidade})</span><strong>${fmtSigned(r.beta_plot, 2, isPct ? "%" : " p.p.")} (${r.sig})</strong></div>
          <div class="tt-row"><span>Coeficiente bruto (&beta; por +1 unidade)</span><strong>${fmtSigned(r.beta_bruto, 4)} (SE ${fmt(r.se_bruto, 4)})</strong></div>
          <div class="tt-row"><span>p-valor · t-stat</span><strong>p = ${fmt(r.p_valor, 4)} · t = ${fmt(r.t_stat, 2)}</strong></div>
          <div class="tt-row"><span>Amostra</span><strong>N = ${r.N} (${r.G_paises} ${r.G_paises > 1 ? "países" : "país"}) · ${r.periodo}</strong></div>
          <div style="margin-top:5px;font-size:.74rem;color:#d6e2ea;line-height:1.35">${r.nota}</div>
        `;
        showTooltip(evt, html);
      });
      g.addEventListener("mouseleave", () => {
        if (bg) bg.setAttribute("fill", idx % 2 === 0 ? "#faf9f6" : "#ffffff");
        hideTooltip();
      });
    });
  }

  function renderE11PacotesChart() {
    const box = document.getElementById("chart-e11-pacotes");
    const sumBox = document.getElementById("e11-lens-summary");
    const all = (DATA.estudo11 && DATA.estudo11.simulacao_v2) || [];
    if (!box || !all.length) return;

    const citizen = isCitizenMode();
    const lens = e11State.lens;

    // Atualiza rótulos dos botões de lente conforme o modo (Cidadão vs. Técnico)
    const lensBar = document.getElementById("e11-lens-bar");
    if (lensBar) {
      const btnMap = citizen
        ? { EMP_PURA: "Dados Reais (Padrão)", HET_PURA: "Visão Estrutural", ORT_PURA: "Visão Ortodoxa" }
        : { EMP_PURA: "Dados Reais (EMP_PURA)", HET_PURA: "Heterodoxa (HET_PURA)", ORT_PURA: "Ortodoxa (ORT_PURA)" };
      lensBar.querySelectorAll(".pill-btn").forEach((b) => {
        const key = b.dataset.lens;
        if (btnMap[key]) b.textContent = btnMap[key];
      });
    }

    const order = citizen
      ? [
          { id: "C0", short: "Sem Reformas (Inércia)", sub: "Tudo igual · juro EUA 4,75%" },
          { id: "P_ORT", short: "Caminho Ortodoxo", sub: "Ajuste fiscal + menos spread" },
          { id: "P_HET_MAT", short: "Caminho Estrutural", sub: "Obras + crédito + corte no topo" },
          { id: "P_CONV_V2", short: "Pacote Combinado", sub: "Convergente: fiscal + crédito + obras" },
        ]
      : [
          { id: "C0", short: "C0 · Inércia", sub: "Sem reformas (Fed 4,75%)" },
          { id: "P_ORT", short: "P_ORT · Ortodoxo", sub: "Fiscal + A7 parc. (sem A8/A9)" },
          { id: "P_HET_MAT", short: "P_HET · Estrutural", sub: "A1+A2+A3(65%)+A8+A9" },
          { id: "P_CONV_V2", short: "P_CONV · Convergente", sub: "Combo completo v2" },
        ];
    const rows = order
      .map((o) => {
        const rec = all.find((r) => r.lente_v2 === lens && r.cenario_id === o.id);
        return { ...o, rec };
      })
      .filter((x) => x.rec);

    if (!rows.length) return;

    // Resumo dinâmico da lente
    const byId = Object.fromEntries(rows.map((x) => [x.id, x.rec]));
    const c0 = byId.C0;
    const pOrt = byId.P_ORT;
    const pHet = byId.P_HET_MAT;
    const pConv = byId.P_CONV_V2;
    if (sumBox && c0 && pOrt && pHet && pConv) {
      if (citizen) {
        if (lens === "EMP_PURA") {
          sumBox.innerHTML = `<strong>Leitura pelos Dados Reais (padrão):</strong> Os caminhos <strong>Ortodoxo</strong> e <strong>Estrutural</strong> terminam com dívida bruta quase empatada (<strong>${fmt(pOrt.DBGG_2036_med, 1)}%</strong> vs. <strong>${fmt(pHet.DBGG_2036_med, 1)}%</strong>), mas o Estrutural gera <strong>3× mais PIB</strong> (<strong>+${fmt(pHet.PIB_2036_vs_Inercia_med_pct, 1)}%</strong> vs. +${fmt(pOrt.PIB_2036_vs_Inercia_med_pct, 1)}%) e <strong>4× mais Renda dos 40% mais pobres</strong> (+${fmt(pHet.Renda40_2036_vs_Inercia_med_pct, 1)}%). Já o <strong>Pacote Combinado (Convergente)</strong> é o único a estabilizar a dívida em <strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong> (líquida ${fmt(pConv.DLSP_2036_med, 1)}%) com PIB <strong>+${fmt(pConv.PIB_2036_vs_Inercia_med_pct, 1)}%</strong> e Renda 40% <strong>+${fmt(pConv.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>.`;
        } else if (lens === "HET_PURA") {
          sumBox.innerHTML = `<strong>Leitura pela Visão Estrutural (com limite externo real):</strong> o <strong>Caminho Estrutural</strong> supera o Ortodoxo na dívida líquida (<strong>${fmt(pHet.DLSP_2036_med, 1)}%</strong> vs. ${fmt(pOrt.DLSP_2036_med, 1)}%) e acelera o PIB (<strong>+${fmt(pHet.PIB_2036_vs_Inercia_med_pct, 1)}%</strong>) e a Renda dos 40% mais pobres (<strong>+${fmt(pHet.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>). Mesmo aqui, o <strong>Pacote Combinado (Convergente)</strong> vence no controle da dívida (<strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong> bruta / <strong>${fmt(pConv.DLSP_2036_med, 1)}%</strong> líquida).`;
        } else {
          sumBox.innerHTML = `<strong>Leitura pela Visão Ortodoxa (superávit derrubando a Selic):</strong> ficar sem reformas leva a dívida bruta a <strong>${fmt(c0.DBGG_2036_med, 1)}%</strong> (Selic real de ${fmt(c0.Juro_Real_Politica_2036_med, 1)}%). O <strong>Caminho Ortodoxo</strong> baixa mais a dívida líquida (<strong>${fmt(pOrt.DLSP_2036_med, 1)}%</strong>), enquanto o <strong>Pacote Combinado (Convergente)</strong> entrega o maior crescimento (PIB <strong>+${fmt(pConv.PIB_2036_vs_Inercia_med_pct, 1)}%</strong>, Renda 40% <strong>+${fmt(pConv.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>) com dívida bruta de <strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong>.`;
        }
      } else {
        if (lens === "EMP_PURA") {
          sumBox.innerHTML = `<strong>Lente Dados Reais (EMP_PURA — calibrada nas 114 regressões):</strong> <code>P_ORT</code> e <code>P_HET_MAT</code> empatam na DBGG (<strong>${fmt(pOrt.DBGG_2036_med, 1)}%</strong> vs. <strong>${fmt(pHet.DBGG_2036_med, 1)}%</strong>), mas o estrutural entrega <strong>3× mais PIB</strong> (<strong>+${fmt(pHet.PIB_2036_vs_Inercia_med_pct, 1)}%</strong> vs. +${fmt(pOrt.PIB_2036_vs_Inercia_med_pct, 1)}%) e <strong>4× mais Renda 40%</strong> (+${fmt(pHet.Renda40_2036_vs_Inercia_med_pct, 1)}%). Já <strong>P_CONV_V2</strong> é o único a estabilizar a DBGG em <strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong> (DLSP ${fmt(pConv.DLSP_2036_med, 1)}%) com PIB <strong>+${fmt(pConv.PIB_2036_vs_Inercia_med_pct, 1)}%</strong> e Renda 40% <strong>+${fmt(pConv.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>.`;
        } else if (lens === "HET_PURA") {
          sumBox.innerHTML = `<strong>Lente Heterodoxa Material Pura (HET_PURA — com restrição externa real):</strong> o pacote estrutural <code>P_HET_MAT</code> supera o ortodoxo em dívida (DLSP <strong>${fmt(pHet.DLSP_2036_med, 1)}%</strong> vs. ${fmt(pOrt.DLSP_2036_med, 1)}%) e dispara PIB (<strong>+${fmt(pHet.PIB_2036_vs_Inercia_med_pct, 1)}%</strong>) e Renda 40% (<strong>+${fmt(pHet.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>). Mesmo aqui, o <strong>P_CONV_V2</strong> vence em solvência (DBGG <strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong>, DLSP <strong>${fmt(pConv.DLSP_2036_med, 1)}%</strong>).`;
        } else {
          sumBox.innerHTML = `<strong>Lente Ortodoxa Pura (ORT_PURA — com superávit derrubando Selic curta):</strong> a inércia explode a DBGG a <strong>${fmt(c0.DBGG_2036_med, 1)}%</strong> (Selic real ${fmt(c0.Juro_Real_Politica_2036_med, 1)}%). <code>P_ORT</code> leva vantagem em dívida (DLSP <strong>${fmt(pOrt.DLSP_2036_med, 1)}%</strong>), enquanto <code>P_CONV_V2</code> entrega o maior crescimento (PIB <strong>+${fmt(pConv.PIB_2036_vs_Inercia_med_pct, 1)}%</strong>, Renda 40% <strong>+${fmt(pConv.Renda40_2036_vs_Inercia_med_pct, 1)}%</strong>) com DBGG de <strong>${fmt(pConv.DBGG_2036_med, 1)}%</strong>.`;
        }
      }
    }

    renderLegend(
      "legend-e11-pacotes",
      citizen
        ? [
            { label: "Dívida Bruta 2036 (% PIB)", color: COLORS.teal },
            { label: "Dívida Líquida 2036 (% PIB)", color: COLORS.indigo },
            { label: "PIB em 10 anos vs. Inércia (%)", color: COLORS.emerald },
            { label: "Renda 40% Mais Pobres (%)", color: COLORS.amber },
          ]
        : [
            { label: "DBGG 2036 (% PIB)", color: COLORS.teal },
            { label: "DLSP 2036 (% PIB)", color: COLORS.indigo },
            { label: "PIB 2036 vs. Inércia (%)", color: COLORS.emerald },
            { label: "Renda 40% Mais Pobres (%)", color: COLORS.amber },
          ]
    );

    // SVG Duplo Painel Coordenado (Esquerda: Dívida | Direita: PIB/Renda40)
    const W = 880;
    const rowH = 72;
    const topM = 52;
    const botM = 34;
    const H = topM + rows.length * rowH + botM;

    const lblX = 192;
    const leftX0 = 206;
    const leftW = 278;
    const rightX0 = 548;
    const rightW = 266;

    const maxDebt = Math.max(150, ...rows.map((x) => x.rec.DBGG_2036_med)) * 1.1;
    const maxReal = Math.max(24, ...rows.map((x) => Math.max(x.rec.PIB_2036_vs_Inercia_med_pct, x.rec.Renda40_2036_vs_Inercia_med_pct))) * 1.18;

    const xDebt = (v) => leftX0 + (Math.max(0, v) / maxDebt) * leftW;
    const xReal = (v) => rightX0 + (Math.max(0, v) / maxReal) * rightW;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Placar comparativo 2036 de dívida, PIB e renda dos 40% mais pobres">`;

    // Títulos dos 2 painéis
    svg += `<text x="${leftX0}" y="18" font-size="11.6" font-weight="800" fill="#182026">Dívida em 2036 (% do PIB · menor é melhor)</text>`;
    svg += `<text x="${rightX0}" y="18" font-size="11.6" font-weight="800" fill="#182026">Bolso &amp; Economia em 10 anos (maior é melhor)</text>`;

    // Grid Painel Esquerdo + linha de referência Dívida Hoje (2026: 83,7%)
    [0, 50, 100, 150].filter((t) => t <= maxDebt).forEach((t) => {
      const x = xDebt(t);
      svg += `<line x1="${x.toFixed(1)}" y1="${topM}" x2="${x.toFixed(1)}" y2="${H - botM}" stroke="#ece9e2" stroke-width="1"/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10.4" fill="#616d78">${t}%</text>`;
    });

    // Grid Painel Direito
    [0, 5, 10, 15, 20, 25].filter((t) => t <= maxReal).forEach((t) => {
      const x = xReal(t);
      svg += `<line x1="${x.toFixed(1)}" y1="${topM}" x2="${x.toFixed(1)}" y2="${H - botM}" stroke="#ece9e2" stroke-width="1"/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10.4" fill="#616d78">+${t}%</text>`;
    });

    // Rótulo da linha de referência 2026 (posicionado ACIMA da primeira linha, sem sobreposição!)
    const xRef26 = xDebt(83.7);
    svg += `<rect x="${(xRef26 - 52).toFixed(1)}" y="${topM - 22}" width="104" height="17" rx="8" fill="#fdf2f2" stroke="#eab3b2" stroke-width="1"/>`;
    svg += `<text x="${xRef26.toFixed(1)}" y="${topM - 10}" text-anchor="middle" font-size="9.6" font-weight="800" fill="${COLORS.coral}">Hoje (2026): 83,7%</text>`;

    rows.forEach((item, i) => {
      const r = item.rec;
      const y0 = topM + i * rowH;
      const isWinner = item.id === "P_CONV_V2";
      const bg = isWinner ? "#f0faf5" : i % 2 === 0 ? "#faf9f6" : "#ffffff";
      const barH = 18;
      const yTopBar = y0 + 14;
      const yBotBar = y0 + 38;

      svg += `<g class="e11-pkg-row" data-idx="${i}" style="cursor:pointer">`;
      svg += `<rect class="e11-pkg-bg" x="4" y="${y0 + 3}" width="${W - 8}" height="${rowH - 6}" rx="7" fill="${bg}" ${isWinner ? 'stroke="#9fd8bd" stroke-width="1.2"' : ""}/>`;

      // Rótulo do pacote à esquerda
      svg += `<text x="${lblX}" y="${y0 + 29}" text-anchor="end" font-size="12" font-weight="800" fill="${isWinner ? "#126144" : "#182026"}">${item.short}</text>`;
      svg += `<text x="${lblX}" y="${y0 + 46}" text-anchor="end" font-size="9.8" fill="#55626d">${item.sub}</text>`;

      // Barras Dívida: DBGG & DLSP
      const wDbgg = Math.max(2, xDebt(r.DBGG_2036_med) - leftX0);
      const wDlsp = Math.max(2, xDebt(r.DLSP_2036_med) - leftX0);
      const dbggCol = item.id === "C0" ? COLORS.coral : COLORS.teal;
      svg += `<rect x="${leftX0}" y="${yTopBar}" width="${wDbgg.toFixed(1)}" height="${barH}" rx="3.5" fill="${dbggCol}" opacity="0.92"/>`;
      svg += `<text x="${(leftX0 + wDbgg + 6).toFixed(1)}" y="${yTopBar + 13}" font-size="10.8" font-weight="800" fill="${dbggCol}">${fmt(r.DBGG_2036_med, 1)}%</text>`;

      svg += `<rect x="${leftX0}" y="${yBotBar}" width="${wDlsp.toFixed(1)}" height="${barH}" rx="3.5" fill="${COLORS.indigo}" opacity="0.88"/>`;
      svg += `<text x="${(leftX0 + wDlsp + 6).toFixed(1)}" y="${yBotBar + 13}" font-size="10.6" font-weight="700" fill="${COLORS.indigo}">${fmt(r.DLSP_2036_med, 1)}%</text>`;

      // Barras Lado Real: PIB & Renda 40%
      const wPib = Math.max(2, xReal(r.PIB_2036_vs_Inercia_med_pct) - rightX0);
      const wR40 = Math.max(2, xReal(r.Renda40_2036_vs_Inercia_med_pct) - rightX0);
      svg += `<rect x="${rightX0}" y="${yTopBar}" width="${wPib.toFixed(1)}" height="${barH}" rx="3.5" fill="${COLORS.emerald}" opacity="0.92"/>`;
      svg += `<text x="${(rightX0 + wPib + 6).toFixed(1)}" y="${yTopBar + 13}" font-size="10.8" font-weight="800" fill="${COLORS.emerald}">${item.id === "C0" ? "Base (0%)" : fmtSigned(r.PIB_2036_vs_Inercia_med_pct, 1, "%")}</text>`;

      svg += `<rect x="${rightX0}" y="${yBotBar}" width="${wR40.toFixed(1)}" height="${barH}" rx="3.5" fill="${COLORS.amber}" opacity="0.92"/>`;
      svg += `<text x="${(rightX0 + wR40 + 6).toFixed(1)}" y="${yBotBar + 13}" font-size="10.8" font-weight="800" fill="#a86209">${item.id === "C0" ? "Base (0%)" : fmtSigned(r.Renda40_2036_vs_Inercia_med_pct, 1, "%")}</text>`;

      svg += `</g>`;
    });

    // Linha vertical pontilhada de referência 2026 desenhada por cima com sutileza (sem cortar rótulo!)
    svg += `<line x1="${xRef26.toFixed(1)}" y1="${topM - 4}" x2="${xRef26.toFixed(1)}" y2="${H - botM}" stroke="${COLORS.coral}" stroke-width="1.4" stroke-dasharray="4,3" opacity="0.65" pointer-events="none"/>`;

    svg += "</svg>";
    box.innerHTML = svg;

    box.querySelectorAll(".e11-pkg-row").forEach((g) => {
      const idx = Number(g.getAttribute("data-idx"));
      const item = rows[idx];
      const r = item.rec;
      const bg = g.querySelector(".e11-pkg-bg");
      const defBg = item.id === "P_CONV_V2" ? "#f0faf5" : idx % 2 === 0 ? "#faf9f6" : "#ffffff";
      g.addEventListener("mousemove", (evt) => {
        if (bg) bg.setAttribute("fill", "#e8f3f6");
        const lensLabel = citizen
          ? lens === "EMP_PURA"
            ? "Dados Reais"
            : lens === "HET_PURA"
              ? "Visão Estrutural"
              : "Visão Ortodoxa"
          : lens;
        const html = citizen
          ? `
          <div class="tt-head">${item.short} · ${lensLabel}</div>
          <div class="tt-row"><span>Dívida Bruta em 2036</span><strong>${fmt(r.DBGG_2036_med, 1)}% do PIB</strong></div>
          <div class="tt-row"><span>Dívida Líquida em 2036</span><strong>${fmt(r.DLSP_2036_med, 1)}% do PIB</strong></div>
          <div class="tt-row"><span>PIB em 10 anos · Renda 40%</span><strong>${fmtSigned(r.PIB_2036_vs_Inercia_med_pct, 1, "%")} · ${fmtSigned(r.Renda40_2036_vs_Inercia_med_pct, 1, "%")}</strong></div>
          <div class="tt-row"><span>Selic Real · Inflação (IPCA)</span><strong>${fmt(r.Juro_Real_Politica_2036_med, 2)}% · ${fmt(r.IPCA_2036_med, 2)}%</strong></div>
          <div class="tt-row"><span>Conta de Juros · Resultado Primário</span><strong>${fmt(r.Conta_Juros_2036_med, 2)}% · ${fmtSigned(r.Primario_2036_med, 2, "%")}</strong></div>
        `
          : `
          <div class="tt-head">${item.short} (${lens})</div>
          <div class="tt-row"><span>DBGG 2036 [P10–P90]</span><strong>${fmt(r.DBGG_2036_med, 1)}% [${fmt(r.DBGG_2036_P10, 1)}–${fmt(r.DBGG_2036_P90, 1)}%]</strong></div>
          <div class="tt-row"><span>DLSP 2036 [P10–P90]</span><strong>${fmt(r.DLSP_2036_med, 1)}% [${fmt(r.DLSP_2036_P10, 1)}–${fmt(r.DLSP_2036_P90, 1)}%]</strong></div>
          <div class="tt-row"><span>PIB 10a · Renda 40%</span><strong>${fmtSigned(r.PIB_2036_vs_Inercia_med_pct, 1, "%")} · ${fmtSigned(r.Renda40_2036_vs_Inercia_med_pct, 1, "%")}</strong></div>
          <div class="tt-row"><span>Selic Real · Curva 10Y</span><strong>${fmt(r.Juro_Real_Politica_2036_med, 2)}% · ${fmt(r.Juro_Real_Longo_NTNB_2036_med, 2)}%</strong></div>
          <div class="tt-row"><span>Juros NFSP · Primário · IPCA</span><strong>${fmt(r.Conta_Juros_2036_med, 2)}% · ${fmtSigned(r.Primario_2036_med, 2, "%")} · ${fmt(r.IPCA_2036_med, 2)}%</strong></div>
          <div class="tt-row"><span>Prob. DLSP &le; 70%</span><strong>${fmt(r.P_DLSP_le_70_pct, 1)}%</strong></div>
        `;
        showTooltip(evt, html);
      });
      g.addEventListener("mouseleave", () => {
        if (bg) bg.setAttribute("fill", defBg);
        hideTooltip();
      });
    });
  }

  function renderE11TechAudit() {
    const e11 = DATA.estudo11;
    if (!e11) return;

    const vBox = document.getElementById("e11-v1v2-audit-box");
    const aud = e11.meta && e11.meta.auditoria_vies_a3;
    if (vBox && aud) {
      vBox.innerHTML = `
        <div class="e11-v1v2-box">
          <span class="badge badge-amber">Protocolo Anti-Viés · Auditoria v1 vs. v2 em A3 (Renúncias -30% + Progressividade)</span>
          <h4 style="margin:.45rem 0 .25rem;font-family:var(--font-serif)">Quanto do resultado de A3 na v1 era aritmética real vs. "mágica da Selic"?</h4>
          <p style="margin:0;font-size:.82rem;color:var(--ink-soft)">
            Na v1, a lente empírica continha um termo automático de queda da Selic curta por superávit primário (<code>cred_prim_cut = 0,88</code>) — contradizendo as 114 regressões do Bloco E1 (<code>p = 0,965</code>). Ao zerar esse viés na v2 (<code>EMP_PURA</code>), decompomos exatamente o efeito de <code>A3</code>:
          </p>
          <div class="e11-v1v2-bar" role="img" aria-label="52,3% aritmética real vs 47,7% viés de Selic mágica">
            <div class="e11-v1v2-seg-real" style="width:${aud.emp_aritmetica_real_pct}%">52,3% Aritmética Real (-15,71 p.p.)</div>
            <div class="e11-v1v2-seg-bias" style="width:${aud.emp_vies_pct}%">47,7% Viés Selic Mágica (-14,32 p.p.)</div>
          </div>
          <div class="e11-v1v2-stats">
            <div class="e11-v1v2-stat"><span>&Delta; DLSP 2036 (v1 → v2)</span><strong>${fmtSigned(aud.emp_v1_delta_dlsp, 2)} → ${fmtSigned(aud.emp_v2_delta_dlsp, 2)} p.p.</strong></div>
            <div class="e11-v1v2-stat"><span>&Delta; Selic Real (v1 → v2)</span><strong>${fmtSigned(aud.emp_v1_delta_selic, 2)} → ${fmtSigned(aud.emp_v2_delta_selic, 2)} p.p.</strong></div>
            <div class="e11-v1v2-stat"><span>PIB 10a vs. Inércia (v1 → v2)</span><strong>${fmtSigned(aud.emp_v1_pib_pct, 2, "%")} → ${fmtSigned(aud.emp_v2_pib_pct, 2, "%")}</strong></div>
          </div>
        </div>`;
    }

    // Tabela Balanço Brasil 2026
    const tblBal = document.getElementById("e11-table-balanco");
    if (tblBal && Array.isArray(e11.balanco_2026)) {
      tblBal.innerHTML = e11.balanco_2026
        .map((r) => {
          const isAlert = String(r.bloco_item).includes("Inflacao_Surpresa_BR") || String(r.bloco_item).includes("DVR");
          const isHl = String(r.bloco_item).includes("PassThrough_Selic_BR") || String(r.bloco_item).includes("Gastos_Tributarios");
          return `<tr class="${isAlert ? "row-alert" : isHl ? "row-highlight" : ""}">
            <td style="white-space:normal;min-width:210px"><strong>${r.descricao}</strong></td>
            <td><span class="badge ${isAlert ? "badge-coral" : "badge-muted"}">${r.natureza}</span></td>
            <td class="num">${fmt(r.estoque_ou_base_pct_pib, 2)}%</td>
            <td class="num">${fmtSigned(r.impacto_real_anualizado_pct_pib, 3)}</td>
            <td class="num">${fmtSigned(r.impacto_dbgg_imediato_pp, 2)} p.p.</td>
            <td class="num"><strong>${fmtSigned(r.impacto_dlsp_imediato_pp, 2)} p.p.</strong></td>
            <td style="white-space:normal;min-width:220px">${r.veredito_auditoria}</td>
          </tr>`;
        })
        .join("");
    }

    // Tabela 4 Rotas Históricas Materiais
    const tblRotas = document.getElementById("e11-table-rotas");
    const rotas = (e11.rotas_historicas && e11.rotas_historicas.consolidado) || [];
    if (tblRotas && rotas.length) {
      tblRotas.innerHTML = rotas
        .map((r) => {
          const isBra = String(r.rota_material).includes("Rota C");
          const isRotaB = String(r.rota_material).includes("Rota B");
          return `<tr class="${isBra ? "row-alert" : isRotaB ? "row-highlight" : ""}">
            <td style="white-space:normal;min-width:220px"><strong>${r.rota_material}</strong><br/><small style="color:var(--muted)">${r.pais_iso3}</small></td>
            <td class="num">${fmt(r.duracao_anos, 1)}</td>
            <td class="num" style="color:${COLORS.emerald};font-weight:800">${fmtSigned(r.delta_divida_pp, 1)} p.p.</td>
            <td class="num"><strong>${fmt(r.pib_real_medio_pct, 2)}%</strong></td>
            <td class="num">${fmtSigned(r.primario_medio_pct_pib, 2, "%")}</td>
            <td class="num" style="color:${r.juro_real_implicito_pct > 4 ? COLORS.coral : COLORS.ink};font-weight:700">${fmtSigned(r.juro_real_implicito_pct, 2, "%")}</td>
            <td class="num">${r.fbkf_medio_pct_pib !== null ? `${fmt(r.fbkf_medio_pct_pib, 1)}%` : "N/D"}</td>
            <td class="num">${r.industria_media_pct_pib !== null ? `${fmt(r.industria_media_pct_pib, 1)}%` : "N/D"}</td>
            <td class="num">${r.exportacoes_medias_pct_pib !== null ? `${fmt(r.exportacoes_medias_pct_pib, 1)}%` : "N/D"}</td>
          </tr>`;
        })
        .join("");
    }
  }

  // ========================================================================
  // 10C. ABA RESPONSABILIDADES & AÇÕES (ESTUDO 12 — QUEM DECIDE O QUÊ)
  // ========================================================================
  const e12State = {
    actorId: "bcb",
    vizMode: "rede",
    redeFilter: "todos",
    selectedNodeId: null,
    selectedEloId: "E02",
    hmMetric: "r_delta",
    selectedPair: { i: 1, j: 5 }, // DBGG x FBKF (Elo Robusto)
    matrixActor: "todos",
    studiesFilter: "todos",
    studiesQuery: "",
  };

  function resolveMbcPillarHref(relFromEconomia) {
    let prefix = "";
    if (typeof window !== "undefined" && typeof window.MBC_SUBTOPIC_ROOT === "string") {
      prefix = window.MBC_SUBTOPIC_ROOT;
    } else {
      const linkCss = document.querySelector('link[rel="stylesheet"][href*="styles.css"]');
      const href = linkCss ? linkCss.getAttribute("href") || "" : "";
      const idx = href.indexOf("styles.css");
      if (idx > 0) prefix = href.slice(0, idx);
    }
    return prefix + relFromEconomia;
  }

  function e12RoleClass(cod) {
    const s = String(cod || "-").replace(/\s+/g, "");
    if (s === "L") return "is-L";
    if (s === "C") return "is-C";
    if (s === "B") return "is-B";
    if (s === "R") return "is-R";
    if (s === "L/B") return "is-LB";
    if (s === "L/C") return "is-LC";
    if (s === "C/B") return "is-CB";
    if (s === "B/R" || s === "R/B" || s === "R/C") return "is-R";
    return "is-N";
  }

  function e12EloColor(forcaTipo) {
    if (forcaTipo === "Forte/Positivo") return COLORS.teal;
    if (forcaTipo === "Forte/Negativo") return COLORS.coral;
    if (forcaTipo === "Moderado/Condicional") return COLORS.amber;
    if (forcaTipo === "Refutado/Nulo") return "#6b7785";
    if (forcaTipo === "Identidade Contábil") return COLORS.purple;
    return COLORS.indigo;
  }

  function e12EloBadgeClass(forcaTipo) {
    if (forcaTipo === "Forte/Positivo") return "badge-teal";
    if (forcaTipo === "Forte/Negativo") return "badge-coral";
    if (forcaTipo === "Moderado/Condicional") return "badge-amber";
    if (forcaTipo === "Refutado/Nulo") return "badge-muted";
    if (forcaTipo === "Identidade Contábil") return "badge-indigo";
    return "badge-muted";
  }

  function initAbaEstudo12() {
    const e12 = DATA.estudo12;
    if (!e12) return;

    // 1. Seletor dos 6 Atores
    const actorTabs = document.getElementById("e12-actor-tabs");
    if (actorTabs) {
      actorTabs.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-actor]");
        if (!btn) return;
        selectE12Actor(btn.dataset.actor, false);
      });
    }

    // Delegação dentro do painel do ator (links de estudo + botão saltar para matriz)
    const actorDetail = document.getElementById("e12-actor-detail");
    if (actorDetail) {
      actorDetail.addEventListener("click", (evt) => {
        const jumpBtn = evt.target.closest("[data-jump-tab]");
        if (jumpBtn) {
          jumpToTabAware(jumpBtn.dataset.jumpTab);
          return;
        }
        const matBtn = evt.target.closest("[data-e12-focus-matrix]");
        if (matBtn) {
          const aid = matBtn.dataset.e12FocusMatrix;
          setE12MatrixFilter(aid);
          const mEl = document.getElementById("e12-matrix-acoes");
          if (mEl) mEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    // 2. Toggle Rede 12 Elos vs Heatmap 10x10
    const vizMode = document.getElementById("e12-viz-mode");
    const redeWrap = document.getElementById("e12-rede-wrap");
    const hmWrap = document.getElementById("e12-heatmap-wrap");
    if (vizMode) {
      vizMode.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-viz]");
        if (!btn) return;
        const mode = btn.dataset.viz === "heatmap" ? "heatmap" : "rede";
        e12State.vizMode = mode;
        vizMode.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.viz === mode));
        if (redeWrap) redeWrap.classList.toggle("is-hidden", mode !== "rede");
        if (hmWrap) hmWrap.classList.toggle("is-hidden", mode !== "heatmap");
        if (mode === "rede") {
          renderE12RedeChart();
          renderE12EloDetail();
        } else {
          renderE12Heatmap();
          renderE12PairDetail();
        }
      });
    }

    // Filtros da Rede (Sobe junto / Puxa p/ baixo / Condicional / Mito Zero / Contábil)
    const redeFilters = document.getElementById("e12-rede-filters");
    if (redeFilters) {
      redeFilters.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-tipo]");
        if (!btn) return;
        e12State.redeFilter = btn.dataset.tipo || "todos";
        e12State.selectedNodeId = null;
        redeFilters.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.tipo === e12State.redeFilter));
        const vis = (e12.elos_12 || []).filter((x) => e12State.redeFilter === "todos" || x.forca_tipo === e12State.redeFilter);
        if (vis.length && !vis.some((x) => x.id === e12State.selectedEloId)) {
          e12State.selectedEloId = vis[0].id;
        }
        renderE12RedeChart();
        renderE12EloPills();
        renderE12EloDetail();
      });
    }

    // Barra de foco interativo por bloco (limpar foco)
    const focusBar = document.getElementById("e12-rede-focus-bar");
    if (focusBar) {
      focusBar.addEventListener("click", (evt) => {
        const clearBtn = evt.target.closest("[data-clear-node]");
        if (!clearBtn) return;
        e12State.selectedNodeId = null;
        renderE12RedeChart();
        renderE12EloPills();
        renderE12EloDetail();
      });
    }

    // Atalhos de Elo (E01–E12)
    const eloPills = document.getElementById("e12-elo-pills");
    if (eloPills) {
      eloPills.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-elo-id]");
        if (!btn) return;
        e12State.selectedEloId = btn.dataset.eloId;
        renderE12RedeChart();
        renderE12EloPills();
        renderE12EloDetail();
      });
    }

    // Alternador de métrica do Heatmap (r_delta / r_parcial / r_nivel)
    const hmMetric = document.getElementById("e12-hm-metric");
    if (hmMetric) {
      hmMetric.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-metric]");
        if (!btn) return;
        e12State.hmMetric = btn.dataset.metric || "r_delta";
        hmMetric.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.metric === e12State.hmMetric));
        const i1Alert = document.getElementById("e12-hm-i1-alert");
        if (i1Alert) i1Alert.classList.toggle("is-hidden", e12State.hmMetric !== "r_nivel");
        renderE12Heatmap();
        renderE12PairDetail();
      });
    }

    // Delegação no painel de detalhes de Elo/Par (saltar para estudo ou ator)
    const eloDetail = document.getElementById("e12-elo-detail");
    if (eloDetail) {
      eloDetail.addEventListener("click", (evt) => {
        const jumpBtn = evt.target.closest("[data-jump-tab]");
        if (jumpBtn) {
          jumpToTabAware(jumpBtn.dataset.jumpTab);
          return;
        }
        const actorBtn = evt.target.closest("[data-e12-jump-actor]");
        if (actorBtn) {
          selectE12Actor(actorBtn.dataset.e12JumpActor, true);
        }
      });
    }

    // 3. Filtro da Matriz Ações x Atores
    const matFilter = document.getElementById("e12-matrix-filter");
    if (matFilter) {
      matFilter.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-actor]");
        if (!btn) return;
        setE12MatrixFilter(btn.dataset.actor || "todos");
      });
    }

    const matWrap = document.getElementById("e12-matrix-acoes");
    if (matWrap) {
      matWrap.addEventListener("click", (evt) => {
        const jumpBtn = evt.target.closest("[data-jump-tab]");
        if (jumpBtn) jumpToTabAware(jumpBtn.dataset.jumpTab);
      });
    }

    // 4. Filtro e Busca da Revisão dos 11 Estudos
    const stFilter = document.getElementById("e12-studies-filter");
    if (stFilter) {
      stFilter.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-filter]");
        if (!btn) return;
        e12State.studiesFilter = btn.dataset.filter || "todos";
        stFilter.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === e12State.studiesFilter));
        renderE12StudiesGrid();
      });
    }

    const stSearch = document.getElementById("e12-studies-search");
    if (stSearch) {
      stSearch.addEventListener("input", (evt) => {
        e12State.studiesQuery = String(evt.target.value || "").trim();
        renderE12StudiesGrid();
      });
    }

    const stGrid = document.getElementById("e12-studies-grid");
    if (stGrid) {
      stGrid.addEventListener("click", (evt) => {
        const jumpBtn = evt.target.closest("[data-jump-tab]");
        if (jumpBtn) jumpToTabAware(jumpBtn.dataset.jumpTab);
      });
    }

    // 5. Downloads CSV do Estudo 12
    const dlElos = () => {
      const rows = e12.elos_12 || [];
      if (!rows.length) return;
      const cols = ["id", "titulo_elo", "origem_bloco", "destino_bloco", "estudos_conectados", "metrica_oficial", "coef_principal", "p_valor_ou_tipo", "forca_tipo", "ator_principal", "traducao_cidada"];
      downloadText("estudo12_12_elos_causais_entre_estudos.csv", toCSV(rows, cols), "text/csv;charset=utf-8");
    };
    const dlMarcos = () => {
      const rows = e12.marcos_8 || [];
      if (!rows.length) return;
      const cols = ["ordem", "periodo", "marco_institucional", "atores_responsaveis", "pib_real_media_pct", "ipca_media_pct", "selic_media_pct", "juro_real_expost_media_pct", "primario_bcb_media_pct_pib", "primario_rtn_media_pct_pib", "juros_nfsp_media_pct_pib", "dbgg_fim_bcb_pct_pib", "fbkf_media_pct_pib", "inv_publico_fgv_media_pct_pib", "desocupacao_media_pct", "us10y_media_pct"];
      downloadText("estudo12_8_marcos_institucionais_1989_2026.csv", toCSV(rows, cols), "text/csv;charset=utf-8");
    };
    const btnElos = document.getElementById("btn-csv-e12-elos");
    const btnMarcos = document.getElementById("btn-csv-e12-marcos");
    const btnTimeline = document.getElementById("btn-csv-e12-timeline");
    if (btnElos) btnElos.addEventListener("click", dlElos);
    if (btnMarcos) btnMarcos.addEventListener("click", dlMarcos);
    if (btnTimeline) btnTimeline.addEventListener("click", dlMarcos);

    // Renderizações iniciais
    renderE12ActorDetail();
    renderE12RedeChart();
    renderE12EloPills();
    renderE12EloDetail();
    renderE12MatrixAcoes();
    renderE12StudiesGrid();
    renderE12TimelineTable();
  }

  function selectE12Actor(actorId, shouldScroll) {
    if (!actorId) return;
    e12State.actorId = actorId;
    const tabs = document.getElementById("e12-actor-tabs");
    if (tabs) {
      tabs.querySelectorAll("[data-actor]").forEach((b) => {
        const on = b.dataset.actor === actorId;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    renderE12ActorDetail();
    if (shouldScroll) {
      const el = document.getElementById("e12-actor-tabs");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function setE12MatrixFilter(actorId) {
    e12State.matrixActor = actorId || "todos";
    const mf = document.getElementById("e12-matrix-filter");
    if (mf) {
      mf.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.actor === e12State.matrixActor));
    }
    renderE12MatrixAcoes();
  }

  function renderE12ActorDetail() {
    const box = document.getElementById("e12-actor-detail");
    const atores = (DATA.estudo12 && DATA.estudo12.atores_6) || [];
    if (!box || !atores.length) return;
    const a = atores.find((x) => x.id === e12State.actorId) || atores[0];

    box.className = `e12-actor-detail tone-${a.cor || "teal"}`;

    const decideHtml = (a.o_que_decide || []).map((t) => `<li>${t}</li>`).join("");
    const mitosHtml = (a.nao_decide_mitos || [])
      .map((m) => `<div class="e12-myth-item"><span class="e12-myth-q">Mito: “${m.mito}”</span><span class="e12-myth-a">${m.realidade}</span></div>`)
      .join("");
    const impactosHtml = (a.impactos_estudos || [])
      .map(
        (imp) => `<div class="e12-impact-item">
          <div class="e12-impact-top">
            <span class="e12-impact-period">${imp.periodo}</span>
            <button type="button" class="btn btn-sm" data-jump-tab="${imp.tab}">Ver em ${imp.tab_label} →</button>
          </div>
          <strong style="font-size:.84rem;color:var(--ink)">${imp.decisao}</strong>
          <p>${imp.impacto}</p>
        </div>`
      )
      .join("");
    const citizen = isCitizenMode();
    const alavancasHtml = (a.alavancas_futuro || [])
      .map(
        (al) => `<div class="e12-alavanca-row">
          <span class="e12-role-chip ${e12RoleClass(al.cod)}" title="${al.papel}">${al.cod}</span>
          <div><strong>${citizen ? al.acao_nome : `${al.acao_id} · ${al.acao_nome}`}</strong> (${al.papel}) — ${cleanCitizenE11Text(al.detalhe)}</div>
        </div>`
      )
      .join("");

    const cobra = a.como_cobrar || {};
    const linksHtml = (cobra.links_mbc || [])
      .map((lk) => {
        if (lk.tipo === "tab" && lk.tab) {
          return `<button type="button" class="e12-cobra-link" data-jump-tab="${lk.tab}" title="${lk.desc || ""}">${lk.label} →</button>`;
        }
        const safeHref = resolveMbcPillarHref(lk.href || "../congresso/index.html");
        return `<a class="e12-cobra-link is-pilar" href="${safeHref}" title="${lk.desc || ""}">${lk.label} ↗</a>`;
      })
      .join("");
    const fontesTxt = (cobra.fontes_oficiais || []).join(" · ");

    const tcuNote =
      a.id === "judiciario"
        ? `<span class="badge badge-amber" style="margin-left:.35rem">TCU = órgão auxiliar do Legislativo (CF/88 Arts. 70–71)</span>`
        : "";

    box.innerHTML = `
      <div class="e12-actor-banner">
        <div>
          <span class="badge badge-${a.cor === "purple" ? "indigo" : a.cor || "teal"}">Competência Constitucional &amp; Legal</span>${tcuNote}
          <h4>${a.nome_completo}</h4>
          <p>${a.subtitulo}</p>
        </div>
        <button type="button" class="btn btn-sm" data-e12-focus-matrix="${a.id}">Ver ${a.nome} na Matriz de Ações ↓</button>
      </div>

      <div class="e12-legal-strip"><strong>Base Constitucional &amp; Leis Vigentes:</strong> ${a.base_legal}</div>

      <div class="e12-actor-grid">
        <div class="e12-subpanel is-decide">
          <h5>✅ O que decide por lei</h5>
          <ul class="e12-bullet-list">${decideHtml}</ul>
        </div>
        <div class="e12-subpanel is-myths">
          <h5>🚫 O que NÃO decide (mitos comuns)</h5>
          ${mitosHtml}
        </div>
        <div class="e12-subpanel is-history">
          <h5>🕰️ Decisões passadas medidas nos estudos (1989–2026*)</h5>
          ${impactosHtml}
        </div>
        <div class="e12-subpanel is-future">
          <h5>🎯 ${citizen ? "Ações de futuro &amp; Como o Cidadão Cobra" : "Ações de futuro (A1–A9) &amp; Como o Cidadão Cobra"}</h5>
          <div class="e12-alavanca-list">${alavancasHtml}</div>
          <div class="e12-cobra-box">
            <p><strong>Como acompanhar e cobrar:</strong> ${cobra.texto || ""}</p>
            <div class="e12-cobra-links">${linksHtml}</div>
            ${fontesTxt ? `<p style="margin:.48rem 0 0;font-size:.73rem;color:var(--muted)"><strong>Fontes públicas primárias:</strong> ${fontesTxt}</p>` : ""}
          </div>
        </div>
      </div>`;
  }

  function renderE12RedeChart() {
    const box = document.getElementById("chart-e12-rede");
    const focusBar = document.getElementById("e12-rede-focus-bar");
    const elos = (DATA.estudo12 && DATA.estudo12.elos_12) || [];
    if (!box || !elos.length) return;

    const citizen = isCitizenMode();

    renderLegend("legend-e12-rede", [
      { label: "Forte Positivo (5)", color: COLORS.teal },
      { label: "Forte Negativo (2)", color: COLORS.coral },
      { label: "Moderado / Condicional (3)", color: COLORS.amber },
      { label: "Refutado / ZERO (E02)", color: "#6b7785", dashed: true },
      { label: "Identidade Contábil (E12 · DVR)", color: COLORS.purple, dashed: true },
    ]);

    const W = 920;
    const H = 530;

    const nodes = citizen
      ? {
          externo: { x: 132, y: 145, title: "EUA & Exterior", sub: "Juro EUA · Dólar · Comércio", color: COLORS.coral },
          bc_juros: { x: 460, y: 118, title: "Banco Central & Juros", sub: "Selic · Spread · Crédito", color: COLORS.indigo },
          divida: { x: 788, y: 145, title: "Dívida Pública", sub: "83,7% PIB · LFTs · Prazo", color: COLORS.teal },
          fiscal: { x: 788, y: 385, title: "Contas & Regras Fiscais", sub: "Orçamento · Teto · Arcabouço", color: COLORS.amber },
          investimento: { x: 460, y: 405, title: "Obras, Indústria & PIB", sub: "Investimento · Produtividade", color: COLORS.emerald },
          trabalho: { x: 132, y: 385, title: "Trabalho & Renda 40%", sub: "Salário Mín. · IPCA · Emprego", color: COLORS.purple },
        }
      : {
          externo: { x: 132, y: 145, title: "Fed & Externo", sub: "US10Y · Câmbio · Comércio", color: COLORS.coral },
          bc_juros: { x: 460, y: 118, title: "Banco Central & Juros", sub: "Selic · Taylor · Crédito", color: COLORS.indigo },
          divida: { x: 788, y: 145, title: "Dívida & Arquitetura", sub: "DBGG 83,7% · LFTs · DVR", color: COLORS.teal },
          fiscal: { x: 788, y: 385, title: "Fiscal & Regras", sub: "EC 95 · LC 200 · EC 143", color: COLORS.amber },
          investimento: { x: 460, y: 405, title: "Investimento & Indústria", sub: "FBKF · GND 4 · PTF", color: COLORS.emerald },
          trabalho: { x: 132, y: 385, title: "Trabalho & Renda 40%", sub: "SM · Inflação · 5,1% Desoc.", color: COLORS.purple },
        };

    // Geometria calibrada matematicamente em 920×530: ZERO colisões entre os 12 rótulos e 6 nós
    const edgeGeo = {
      E01: { d: "M 219,130 Q 295,88 373,112", lx: 295, ly: 92, tag: citizen ? "EUA +2,11 p.p." : "E01 · +2,11***" },
      E03: { d: "M 744,114 Q 460,8 176,114", lx: 460, ly: 32, tag: citizen ? "Dívida → 10a e Dólar" : "E03 · 10Y/Câmbio" },
      E04: { d: "M 547,108 Q 626,78 701,128", lx: 626, ly: 86, tag: citizen ? "Juros +0,54% PIB" : "E04 · +0,54% PIB" },
      E05: { d: "M 701,158 Q 626,192 547,140", lx: 626, ly: 174, tag: citizen ? "Resíduo +4,05 p.p." : "E05 · +4,05 p.p." },
      E02: { d: "M 738,354 Q 600,256 496,149", lx: 598, ly: 238, tag: citizen ? "Superávit → Selic: Zero" : "E02 · ZERO (ns)" },
      E12: { d: "M 812,176 Q 872,265 812,354", lx: 840, ly: 265, tag: citizen ? "DVR = Zero real" : "E12 · DVR = 0" },
      E10: { d: "M 444,149 Q 426,262 444,374", lx: 428, ly: 262, tag: citizen ? "Crédito → Invest." : "E10 · 64,9% FBKF" },
      E08: { d: "M 396,374 Q 266,286 164,176", lx: 256, ly: 266, tag: citizen ? "Invest. × Externo" : "E08 · -0,85***" },
      E09: { d: "M 526,374 Q 668,322 758,176", lx: 676, ly: 308, tag: citizen ? "PIB → Menos Dívida" : "E09 · PIB→Dívida" },
      E07: { d: "M 373,390 C 310,362 310,434 373,418", lx: 296, ly: 398, tag: citizen ? "Obras → Privado" : "E07 · +0,65*" },
      E06: { d: "M 701,398 Q 626,426 547,414", lx: 626, ly: 422, tag: citizen ? "Teto → Menos Obras" : "E06 · Inv.Pub" },
      E11: { d: "M 176,416 Q 460,520 744,416", lx: 460, ly: 492, tag: citizen ? "Salário Mín. & IPCA" : "E11 · SM/IPCA" },
    };

    const filter = e12State.redeFilter;
    const activeNodeId = e12State.selectedNodeId;
    const activeId = e12State.selectedEloId;
    const byId = Object.fromEntries(elos.map((e) => [e.id, e]));

    const matchesEdge = (elo) => {
      const okTipo = filter === "todos" || elo.forca_tipo === filter;
      const okNode = !activeNodeId || elo.no_origem === activeNodeId || elo.no_destino === activeNodeId;
      return okTipo && okNode;
    };

    // Atualiza barra de foco / instrução acima do infográfico
    if (focusBar) {
      if (activeNodeId && nodes[activeNodeId]) {
        const nd = nodes[activeNodeId];
        const count = elos.filter(matchesEdge).length;
        focusBar.innerHTML = `<span class="e12-focus-status"><span class="e12-focus-dot" style="background:${nd.color}"></span><strong>Foco no bloco: ${nd.title}</strong> (${count} ${count === 1 ? "conexão" : "conexões"} ligadas a ele)</span><button type="button" class="btn btn-sm" data-clear-node="1">Mostrar todos os 12 elos ×</button>`;
        focusBar.classList.add("is-filtered");
      } else {
        const sel = byId[activeId];
        const selTxt = sel ? `<strong>Em destaque agora:</strong> ${sel.titulo_elo}` : "";
        focusBar.innerHTML = `<span class="e12-focus-status">💡 <strong>Dica:</strong> clique em qualquer <strong>bloco</strong> para isolar só as suas conexões, ou clique em uma <strong>seta</strong> para ver a explicação abaixo.</span>${selTxt ? `<span class="e12-focus-active">${selTxt}</span>` : ""}`;
        focusBar.classList.remove("is-filtered");
      }
    }

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de rede interativo conectando os 12 elos empíricos dos 11 estudos">`;
    svg += `<defs>
      <marker id="e12-arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${COLORS.teal}"/></marker>
      <marker id="e12-arr-coral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${COLORS.coral}"/></marker>
      <marker id="e12-arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${COLORS.amber}"/></marker>
      <marker id="e12-arr-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#6b7785"/></marker>
      <marker id="e12-arr-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${COLORS.purple}"/></marker>
    </defs>`;

    const markerOf = (t) => {
      if (t === "Forte/Positivo") return "url(#e12-arr-teal)";
      if (t === "Forte/Negativo") return "url(#e12-arr-coral)";
      if (t === "Moderado/Condicional") return "url(#e12-arr-amber)";
      if (t === "Refutado/Nulo") return "url(#e12-arr-slate)";
      return "url(#e12-arr-purple)";
    };

    // Z-order limpo: primeiro não-filtradas, depois contexto suave, por último a seta em foco
    const orderedIds = Object.keys(edgeGeo).sort((a, b) => {
      if (a === activeId) return 1;
      if (b === activeId) return -1;
      const ma = matchesEdge(byId[a]) ? 1 : 0;
      const mb = matchesEdge(byId[b]) ? 1 : 0;
      return ma - mb;
    });

    orderedIds.forEach((eid) => {
      const elo = byId[eid];
      const geo = edgeGeo[eid];
      if (!elo || !geo) return;
      const isMatch = matchesEdge(elo);
      const isSelected = eid === activeId && isMatch;
      const col = e12EloColor(elo.forca_tipo);
      const isDashed = elo.forca_tipo === "Refutado/Nulo" || elo.forca_tipo === "Identidade Contábil";
      const dash = elo.forca_tipo === "Refutado/Nulo" ? "7,5" : elo.forca_tipo === "Identidade Contábil" ? "4,3" : "";

      // Hierarquia Foco + Contexto (elimina "espaguete" visual!)
      const hasFocusFilter = Boolean(activeNodeId) || filter !== "todos";
      const lineOpacity = !isMatch ? 0.08 : isSelected ? 1 : hasFocusFilter ? 0.72 : 0.32;
      const pillOpacity = !isMatch ? 0.14 : isSelected ? 1 : hasFocusFilter ? 0.92 : 0.72;
      const strokeW = isSelected ? 3.8 : hasFocusFilter && isMatch ? 2.2 : 1.65;

      const pillW = Math.max(96, geo.tag.length * 6.4 + 18);
      const pillH = 24;
      const px = clamp(geo.lx - pillW / 2, 6, W - pillW - 6);
      const py = clamp(geo.ly - pillH / 2, 4, H - pillH - 4);

      svg += `<g class="e12-edge ${isSelected ? "is-selected" : ""}" data-elo="${eid}" tabindex="0" role="button" aria-label="${elo.titulo_elo}" style="cursor:pointer">`;
      // Área clicável invisível larga
      svg += `<path d="${geo.d}" fill="none" stroke="transparent" stroke-width="16"/>`;
      // Halo branco sob a seta selecionada para destacar cruzamentos com clareza
      if (isSelected) {
        svg += `<path d="${geo.d}" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-opacity="0.92" stroke-linecap="round"/>`;
      }
      svg += `<path d="${geo.d}" fill="none" stroke="${col}" stroke-width="${strokeW}" stroke-opacity="${lineOpacity}" ${isDashed ? `stroke-dasharray="${dash}"` : ""} marker-end="${markerOf(elo.forca_tipo)}" stroke-linecap="round"/>`;
      svg += `<g opacity="${pillOpacity}">`;
      svg += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="12" fill="${isSelected ? col : "#ffffff"}" stroke="${col}" stroke-width="${isSelected ? 2 : 1.35}"/>`;
      svg += `<text x="${(px + pillW / 2).toFixed(1)}" y="${(py + 15.5).toFixed(1)}" text-anchor="middle" font-size="10.4" font-weight="800" fill="${isSelected ? "#ffffff" : col}">${geo.tag}</text>`;
      svg += `</g>`;
      svg += `</g>`;
    });

    // Desenhar os 6 grandes blocos (AGORA CLICÁVEIS para isolar suas conexões!)
    const selectedElo = byId[activeId];
    Object.entries(nodes).forEach(([nid, nd]) => {
      const nw = 174;
      const nh = 62;
      const nx = nd.x - nw / 2;
      const ny = nd.y - nh / 2;
      const isNodeFocus = activeNodeId === nid;
      const isConnected = selectedElo && (selectedElo.no_origem === nid || selectedElo.no_destino === nid);
      const isDimmed = Boolean(activeNodeId) && !isNodeFocus && !elos.some((e) => matchesEdge(e) && (e.no_origem === nid || e.no_destino === nid));
      const strokeCol = isNodeFocus || isConnected ? nd.color : "#c9c3b8";
      const strokeW = isNodeFocus ? 3.2 : isConnected ? 2.4 : 1.3;
      const nodeFill = isNodeFocus ? "#f3fafc" : "#ffffff";

      svg += `<g class="e12-node ${isNodeFocus ? "is-node-focus" : ""}" data-node="${nid}" tabindex="0" role="button" aria-label="Filtrar conexões do bloco ${nd.title}" style="cursor:pointer;opacity:${isDimmed ? 0.42 : 1}">`;
      svg += `<rect x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" width="${nw}" height="${nh}" rx="12" fill="${nodeFill}" stroke="${strokeCol}" stroke-width="${strokeW}"/>`;
      svg += `<rect x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" width="7.5" height="${nh}" rx="3.5" fill="${nd.color}"/>`;
      svg += `<text x="${(nx + 17).toFixed(1)}" y="${(ny + 26).toFixed(1)}" font-size="12.2" font-weight="800" fill="#182026">${nd.title}</text>`;
      svg += `<text x="${(nx + 17).toFixed(1)}" y="${(ny + 44).toFixed(1)}" font-size="9.8" fill="#5b6873">${nd.sub}</text>`;
      svg += `</g>`;
    });

    svg += "</svg>";
    box.innerHTML = svg;

    // Interação nos 6 blocos (clicar isola só as conexões daquele bloco!)
    box.querySelectorAll(".e12-node").forEach((g) => {
      const nid = g.getAttribute("data-node");
      const toggleNode = () => {
        e12State.selectedNodeId = e12State.selectedNodeId === nid ? null : nid;
        if (e12State.selectedNodeId) {
          const vis = elos.filter((e) => (filter === "todos" || e.forca_tipo === filter) && (e.no_origem === nid || e.no_destino === nid));
          if (vis.length && !vis.some((x) => x.id === e12State.selectedEloId)) {
            e12State.selectedEloId = vis[0].id;
          }
        }
        renderE12RedeChart();
        renderE12EloPills();
        renderE12EloDetail();
      };
      g.addEventListener("click", toggleNode);
      g.addEventListener("keydown", (evt) => {
        if (evt.key === "Enter" || evt.key === " ") {
          evt.preventDefault();
          toggleNode();
        }
      });
    });

    // Interação nas 12 setas/pílulas
    box.querySelectorAll(".e12-edge").forEach((g) => {
      const eid = g.getAttribute("data-elo");
      const elo = byId[eid];
      if (!elo) return;
      const selectEdge = () => {
        e12State.selectedEloId = eid;
        renderE12RedeChart();
        renderE12EloPills();
        renderE12EloDetail();
      };
      g.addEventListener("click", selectEdge);
      g.addEventListener("keydown", (evt) => {
        if (evt.key === "Enter" || evt.key === " ") {
          evt.preventDefault();
          selectEdge();
        }
      });
      g.addEventListener("mousemove", (evt) => {
        const tipoLbl = citizen
          ? elo.forca_tipo === "Forte/Positivo"
            ? "Sobe junto (relação direta)"
            : elo.forca_tipo === "Forte/Negativo"
              ? "Puxa para baixo (relação inversa)"
              : elo.forca_tipo === "Moderado/Condicional"
                ? "Depende do cenário"
                : elo.forca_tipo === "Refutado/Nulo"
                  ? "Mito / Efeito zero nos dados"
                  : "Apenas contábil (sem alívio real)"
          : elo.forca_tipo;
        const html = `
          <div class="tt-head">${citizen ? elo.titulo_elo : `${elo.id} · ${elo.titulo_elo}`}</div>
          <div class="tt-row"><span>Tipo de relação</span><strong>${tipoLbl}</strong></div>
          <div class="tt-row"><span>Ator principal</span><strong>${elo.ator_principal}</strong></div>
          <div style="margin-top:5px;font-size:.76rem;color:#d6e2ea;line-height:1.4">${cleanCitizenE11Text(elo.traducao_cidada)}</div>
          <div style="margin-top:4px;font-size:.71rem;color:#9fc5cf">Clique para fixar e abrir os estudos conectados</div>
        `;
        showTooltip(evt, html);
      });
      g.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderE12EloPills() {
    const wrap = document.getElementById("e12-elo-pills");
    const elos = (DATA.estudo12 && DATA.estudo12.elos_12) || [];
    if (!wrap || !elos.length) return;
    const citizen = isCitizenMode();
    const filter = e12State.redeFilter;
    const activeNodeId = e12State.selectedNodeId;
    const vis = elos.filter((e) => {
      const okTipo = filter === "todos" || e.forca_tipo === filter;
      const okNode = !activeNodeId || e.no_origem === activeNodeId || e.no_destino === activeNodeId;
      return okTipo && okNode;
    });
    const cleanPill = (s) =>
      String(s || "")
        .replace(/\*{1,3}/g, "")
        .replace(/\s*\(p=[^)]+\)/gi, "")
        .replace(/\s*Shapley/gi, "")
        .trim();
    wrap.innerHTML = vis
      .map((e) => {
        const on = e.id === e12State.selectedEloId;
        const col = e12EloColor(e.forca_tipo);
        const lbl = citizen ? cleanPill(e.rotulo_curto) : `${e.id}: ${e.rotulo_curto}`;
        return `<button type="button" class="e12-elo-pill ${on ? "active" : ""}" data-elo-id="${e.id}">
          <span class="e12-elo-pill-dot" style="background:${col}"></span>
          <span>${lbl}</span>
        </button>`;
      })
      .join("");
  }

  function renderE12EloDetail() {
    const box = document.getElementById("e12-elo-detail");
    const elos = (DATA.estudo12 && DATA.estudo12.elos_12) || [];
    if (!box || !elos.length) return;
    const citizen = isCitizenMode();
    const elo = elos.find((e) => e.id === e12State.selectedEloId) || elos[0];
    const col = e12EloColor(elo.forca_tipo);
    box.style.borderLeftColor = col;

    const tabsBtns = (elo.tabs_relacionadas || [])
      .map((t) => `<button type="button" class="btn btn-sm" data-jump-tab="${t.tab}">Abrir Estudo ${t.estudo} (${t.label}) →</button>`)
      .join("");
    const mainActorId = (elo.atores_ids && elo.atores_ids[0]) || "";
    const actorJump = mainActorId
      ? `<button type="button" class="btn btn-sm" data-e12-jump-actor="${mainActorId}">Ver competência no Passo 1 ↑</button>`
      : "";

    const badgeMain = citizen ? elo.forca_tipo : `${elo.id} · ${elo.forca_tipo}`;
    const metricHtml = citizen
      ? `<div class="e12-elo-metric"><strong>O que os números mostram:</strong> ${cleanCitizenE11Text(elo.metrica_oficial).replace(/\*{1,3}/g, "")}</div>`
      : `<div class="e12-elo-metric"><strong>Evidência empírica auditada (${elo.p_valor_ou_tipo}):</strong> ${elo.metrica_oficial}</div>`;

    box.innerHTML = `
      <div class="e12-elo-detail-head">
        <div>
          <span class="badge ${e12EloBadgeClass(elo.forca_tipo)}">${badgeMain}</span>
          <span class="badge badge-muted" style="margin-left:.3rem">Estudos ${elo.estudos_conectados}</span>
          <h4>${elo.titulo_elo}</h4>
        </div>
        <span style="font-size:.78rem;color:var(--muted);font-weight:700">Ator principal: <strong style="color:var(--ink)">${elo.ator_principal}</strong></span>
      </div>
      <div class="e12-elo-citizen"><strong>Em português claro:</strong> ${cleanCitizenE11Text(elo.traducao_cidada)}</div>
      ${metricHtml}
      <div class="e12-elo-schools">
        <div class="e12-elo-school-box is-ort"><strong>Leitura Ortodoxa / Mainstream</strong>${cleanCitizenE11Text(elo.visao_ortodoxa)}</div>
        <div class="e12-elo-school-box is-het"><strong>Leitura Heterodoxa / Estruturalista</strong>${cleanCitizenE11Text(elo.visao_heterodoxa)}</div>
      </div>
      <div class="e12-elo-footer">
        <div style="display:flex;flex-wrap:wrap;gap:.4rem">${tabsBtns}</div>
        <div>${actorJump}</div>
      </div>`;
  }

  function e12HeatColor(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return "#f3f1ec";
    const a = clamp(Math.abs(val), 0, 1);
    const mix = (c1, c2, t) => Math.round(c1 + (c2 - c1) * t);
    const base = [250, 248, 244];
    const target = val >= 0 ? [15, 92, 110] : [200, 62, 59];
    const t = Math.pow(a, 0.85);
    return `rgb(${mix(base[0], target[0], t)}, ${mix(base[1], target[1], t)}, ${mix(base[2], target[2], t)})`;
  }

  function e12SigStars(p) {
    if (p === null || p === undefined || Number.isNaN(p)) return "";
    if (p < 0.01) return "***";
    if (p < 0.05) return "**";
    if (p < 0.1) return "*";
    return "";
  }

  function renderE12Heatmap() {
    const box = document.getElementById("chart-e12-heatmap");
    const mat = DATA.estudo12 && DATA.estudo12.matriz_correlacoes;
    if (!box || !mat || !Array.isArray(mat.variaveis)) return;

    const vars = mat.variaveis;
    const n = vars.length;
    const metric = e12State.hmMetric;
    const rMat = metric === "r_nivel" ? mat.r_nivel : metric === "r_parcial" ? mat.r_parcial : mat.r_delta;
    const pMat = metric === "r_nivel" ? mat.p_nivel : metric === "r_parcial" ? mat.p_parcial : mat.p_delta;
    const clsMat = mat.classificacao;

    const cellW = 59;
    const cellH = 35;
    const mLeft = 148;
    const mTop = 104;
    const W = mLeft + n * cellW + 24;
    const H = mTop + n * cellH + 26;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="min-width:680px" role="img" aria-label="Matriz de correlações 10 por 10 da economia brasileira entre 1996 e 2025">`;

    // Rótulos das colunas (topo, rotacionados -34°)
    vars.forEach((v, j) => {
      const cx = mLeft + j * cellW + cellW / 2;
      svg += `<text transform="translate(${cx.toFixed(1)}, ${mTop - 10}) rotate(-34)" text-anchor="start" font-size="10.8" font-weight="700" fill="#182026">${v.curto}</text>`;
    });

    // Linhas + células
    for (let i = 0; i < n; i++) {
      const vy = mTop + i * cellH;
      const vRow = vars[i];
      const adfTag = vRow.ordem_adf === "I(0)" ? "I(0)" : "I(1)";
      svg += `<text x="${mLeft - 10}" y="${(vy + cellH / 2 + 3.5).toFixed(1)}" text-anchor="end" font-size="10.8" font-weight="700" fill="#182026">${vRow.curto} <tspan font-size="8.6" font-weight="600" fill="${adfTag === "I(0)" ? COLORS.emerald : COLORS.muted}">[${adfTag}]</tspan></text>`;

      for (let j = 0; j < n; j++) {
        const vx = mLeft + j * cellW;
        const isDiag = i === j;
        const rVal = rMat[i] ? rMat[i][j] : null;
        const pVal = pMat[i] ? pMat[i][j] : null;
        const cls = clsMat[i] ? clsMat[i][j] : "";
        const isSel =
          (e12State.selectedPair.i === i && e12State.selectedPair.j === j) ||
          (e12State.selectedPair.i === j && e12State.selectedPair.j === i);

        if (isDiag) {
          svg += `<rect x="${vx + 1}" y="${vy + 1}" width="${cellW - 2}" height="${cellH - 2}" rx="4" fill="#eceae4" stroke="#dedad0" stroke-width="1"/>`;
          svg += `<text x="${(vx + cellW / 2).toFixed(1)}" y="${(vy + cellH / 2 + 3.5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#7c8791">1,00</text>`;
          continue;
        }

        const bg = e12HeatColor(rVal);
        const darkText = Math.abs(rVal || 0) < 0.48;
        const txtCol = darkText ? "#182026" : "#ffffff";
        const stars = e12SigStars(pVal);
        const isRobusto = cls === "Elo Robusto (Nível + Δ)";
        const isCautela = metric === "r_nivel" && cls === "Tendência Comum / Cautela (só Nível)";
        const strokeCol = isSel ? "#182026" : isRobusto ? COLORS.emerald : "#ffffff";
        const strokeW = isSel ? 2.4 : isRobusto ? 1.8 : 1;

        svg += `<g class="e12-hm-cell" data-i="${i}" data-j="${j}" style="cursor:pointer">`;
        svg += `<rect x="${vx + 1.2}" y="${vy + 1.2}" width="${cellW - 2.4}" height="${cellH - 2.4}" rx="4.5" fill="${bg}" stroke="${strokeCol}" stroke-width="${strokeW}"/>`;
        svg += `<text x="${(vx + cellW / 2).toFixed(1)}" y="${(vy + (stars ? 16 : 21)).toFixed(1)}" text-anchor="middle" font-size="10.4" font-weight="800" fill="${txtCol}">${fmtSigned(rVal, 2)}</text>`;
        if (stars) {
          svg += `<text x="${(vx + cellW / 2).toFixed(1)}" y="${(vy + 28).toFixed(1)}" text-anchor="middle" font-size="8.8" font-weight="700" fill="${txtCol}" opacity="0.9">${stars}</text>`;
        }
        if (isCautela) {
          svg += `<circle cx="${vx + cellW - 7}" cy="${vy + 7}" r="3.2" fill="${COLORS.amber}" stroke="#ffffff" stroke-width="0.9"/>`;
        }
        svg += `</g>`;
      }
    }

    svg += `<text x="${mLeft}" y="${H - 6}" font-size="9.5" fill="#616d78">Borda verde = Elo Robusto (Nível + Δ) · Ponto âmbar (em Nível) = Tendência Comum / Cautela I(1) · Clique na célula para auditar.</text>`;
    svg += "</svg>";
    box.innerHTML = svg;

    const findPair = (i, j) => {
      const idA = vars[i].id;
      const idB = vars[j].id;
      return (mat.pares_45 || []).find((p) => (p.var_a === idA && p.var_b === idB) || (p.var_a === idB && p.var_b === idA));
    };

    box.querySelectorAll(".e12-hm-cell").forEach((g) => {
      const i = Number(g.getAttribute("data-i"));
      const j = Number(g.getAttribute("data-j"));
      const pair = findPair(i, j);
      g.addEventListener("click", () => {
        e12State.selectedPair = { i, j };
        renderE12Heatmap();
        renderE12PairDetail();
      });
      g.addEventListener("mousemove", (evt) => {
        if (!pair) return;
        const notaTt = pair.nota_diagnostica
          ? `<div style="margin-top:5px;font-size:.73rem;color:#d6e2ea;line-height:1.36">${pair.nota_diagnostica}</div>`
          : "";
        const html = `
          <div class="tt-head">${vars[i].curto} × ${vars[j].curto}</div>
          <div class="tt-row"><span>Classificação</span><strong>${pair.classificacao}</strong></div>
          <div class="tt-row"><span>Primeiras Dif. (&Delta;)</span><strong>r = ${fmtSigned(pair.r_delta, 2)} (${pair.sig_delta})</strong></div>
          <div class="tt-row"><span>Parcial (IPCA+US10Y)</span><strong>r = ${fmtSigned(pair.r_parcial, 2)} (${pair.sig_parcial})</strong></div>
          <div class="tt-row"><span>Nível (Pearson)</span><strong>r = ${fmtSigned(pair.r_nivel, 2)} (${pair.sig_nivel}) · N=${pair.n_nivel}</strong></div>
          ${notaTt}
        `;
        showTooltip(evt, html);
      });
      g.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderE12PairDetail() {
    const box = document.getElementById("e12-elo-detail");
    const mat = DATA.estudo12 && DATA.estudo12.matriz_correlacoes;
    if (!box || !mat || !Array.isArray(mat.variaveis)) return;

    const vars = mat.variaveis;
    const { i, j } = e12State.selectedPair;
    const vA = vars[i];
    const vB = vars[j];
    const pair = (mat.pares_45 || []).find(
      (p) => (p.var_a === vA.id && p.var_b === vB.id) || (p.var_a === vB.id && p.var_b === vA.id)
    );
    if (!pair) return;

    const clsBadge =
      pair.classificacao === "Elo Robusto (Nível + Δ)"
        ? "badge-emerald"
        : pair.classificacao === "Tendência Comum / Cautela (só Nível)"
          ? "badge-amber"
          : "badge-muted";
    box.style.borderLeftColor =
      pair.classificacao === "Elo Robusto (Nível + Δ)"
        ? COLORS.emerald
        : pair.classificacao === "Tendência Comum / Cautela (só Nível)"
          ? COLORS.amber
          : "#7f8c96";

    const invWarn = pair.inversao_sinal
      ? `<span class="badge badge-coral" style="margin-left:.35rem">Inverte sinal em &Delta;</span>`
      : "";
    const notaTxt = pair.nota_diagnostica
      ? pair.nota_diagnostica
      : pair.classificacao === "Elo Robusto (Nível + Δ)"
        ? "Associação sobrevive tanto em nível quanto em primeiras diferenças (Δ) com o mesmo sinal — ainda assim, lembre: correlação anual não prova causalidade isolada."
        : pair.classificacao === "Tendência Comum / Cautela (só Nível)"
          ? "Significativo apenas em nível (séries I(1) com tendência de longo prazo); em variações anuais (Δ) não há co-movimento linear significativo."
          : "Sem relação linear direta estatisticamente significativa na janela anual.";

    box.innerHTML = `
      <div class="e12-elo-detail-head">
        <div>
          <span class="badge ${clsBadge}">${pair.classificacao}</span>${invWarn}
          <h4>${pair.rotulo_a} × ${pair.rotulo_b}</h4>
        </div>
        <span style="font-size:.78rem;color:var(--muted);font-weight:700">Janela: ${pair.periodo} (N = ${pair.n_nivel} anos)</span>
      </div>
      <div class="e12-elo-metric" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.5rem">
        <div><small style="color:var(--muted);display:block">Primeiras Dif. (&Delta;)</small><strong>r = ${fmtSigned(pair.r_delta, 3)} (${pair.sig_delta}, p=${fmt(pair.p_delta, 3)})</strong></div>
        <div><small style="color:var(--muted);display:block">Parcial (IPCA + US10Y)</small><strong>r = ${fmtSigned(pair.r_parcial, 3)} (${pair.sig_parcial}, p=${fmt(pair.p_parcial, 3)})</strong></div>
        <div><small style="color:var(--muted);display:block">Pearson Nível</small><strong>r = ${fmtSigned(pair.r_nivel, 3)} (${pair.sig_nivel}, p=${fmt(pair.p_nivel, 3)})</strong></div>
        <div><small style="color:var(--muted);display:block">Spearman (&rho;)</small><strong>&rho; = ${fmtSigned(pair.rho_spearman, 3)}</strong></div>
      </div>
      <div class="e12-elo-citizen"><strong>Diagnóstico estatístico:</strong> ${notaTxt}</div>
      <div class="e12-elo-footer">
        <span style="font-size:.78rem;color:var(--ink-soft)">Estudos relacionados: <strong>${pair.estudos_a}</strong> e <strong>${pair.estudos_b}</strong></span>
        <span style="font-size:.76rem;color:var(--muted)">Ordem ADF: ${vA.curto} [${vA.ordem_adf}] · ${vB.curto} [${vB.ordem_adf}]</span>
      </div>`;
  }

  function renderE12MatrixAcoes() {
    const wrap = document.getElementById("e12-matrix-acoes");
    const rows = (DATA.estudo12 && DATA.estudo12.matriz_acoes_atores) || [];
    if (!wrap || !rows.length) return;

    const actorCols = [
      { id: "bcb", label: "BCB" },
      { id: "executivo", label: "Executivo" },
      { id: "congresso", label: "Congresso" },
      { id: "cmn", label: "CMN" },
      { id: "judiciario", label: "Judiciário / TCU" },
      { id: "externo", label: "Externo / Mercado" },
    ];
    const focus = e12State.matrixActor;

    const filtered = rows.filter((r) => {
      if (focus === "todos") return true;
      const cell = r.papeis && r.papeis[focus];
      return cell && cell.cod && cell.cod !== "-";
    });

    const thead = `<tr>
      <th>Ação de Futuro (Estudos 01–11)</th>
      ${actorCols.map((c) => `<th style="text-align:center" class="${focus === c.id ? "is-col-focus" : ""}">${c.label}</th>`).join("")}
      <th style="text-align:center">Atores Críticos</th>
    </tr>`;

    const citizen = isCitizenMode();
    const tbody = filtered
      .map((r) => {
        const clsRow = r.refutada ? "row-alert" : r.id === "A7" ? "row-highlight" : "";
        const cells = actorCols
          .map((c) => {
            const p = (r.papeis && r.papeis[c.id]) || { cod: "-", nota: "" };
            const isF = focus === c.id;
            return `<td class="${isF ? "is-col-focus" : ""}">
              <div class="e12-matrix-cell">
                <span class="e12-role-chip ${e12RoleClass(p.cod)}">${p.cod === "-" ? "—" : p.cod}</span>
                ${p.nota && p.cod !== "-" ? `<span class="e12-matrix-note">${cleanCitizenE11Text(p.nota)}</span>` : ""}
              </div>
            </td>`;
          })
          .join("");
        const idBadge = citizen ? "" : `<span class="badge ${r.refutada ? "badge-coral" : r.id === "A7" ? "badge-emerald" : "badge-teal"}">${r.id}</span>`;
        return `<tr class="${clsRow}">
          <td class="e12-matrix-action-name">
            <div style="display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;margin-bottom:.15rem">
              ${idBadge}
              <button type="button" class="btn btn-sm" style="padding:1px 7px;font-size:.7rem" data-jump-tab="${r.tab}">Ver estudo →</button>
            </div>
            <strong>${cleanCitizenE11Text(r.nome)}</strong>
            <p>${cleanCitizenE11Text(r.diagnostico)}</p>
          </td>
          ${cells}
          <td style="text-align:center;vertical-align:middle">
            <span class="badge ${r.refutada ? "badge-coral" : r.n_criticos >= 6 ? "badge-emerald" : "badge-indigo"}">${r.atores_criticos}</span>
          </td>
        </tr>`;
      })
      .join("");

    wrap.innerHTML = `<table class="e12-matrix-table"><thead>${thead}</thead><tbody>${tbody}</tbody></table>`;
  }

  function renderE12StudiesGrid() {
    const grid = document.getElementById("e12-studies-grid");
    const list = (DATA.estudo12 && DATA.estudo12.revisao_11_estudos) || [];
    if (!grid || !list.length) return;

    const actorNames = {
      bcb: "BCB",
      executivo: "Executivo",
      congresso: "Congresso",
      cmn: "CMN",
      judiciario: "Judiciário/TCU",
      externo: "Externo/Mercado",
    };

    const q = e12State.studiesQuery.toLowerCase();
    const f = e12State.studiesFilter;

    const filtered = list.filter((st) => {
      if (f === "autocorrigidos" && !st.teve_autocorrecao) return false;
      if (f !== "todos" && f !== "autocorrigidos" && !(st.atores_chave || []).includes(f)) return false;
      if (!q) return true;
      const hay = `${st.num} ${st.titulo} ${st.aba_label} ${st.fato_provado} ${st.vies_ou_autocorrecao} ${st.veredito_material}`.toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="card">Nenhum estudo corresponde ao filtro atual. Tente limpar a busca ou selecionar "Todos (11)".</div>`;
      return;
    }

    const citizen = isCitizenMode();
    const openBias = !citizen || f === "autocorrigidos";
    grid.innerHTML = filtered
      .map((st) => {
        const autoBadge = st.teve_autocorrecao
          ? `<span class="badge badge-indigo">Autocorreção Auditada</span>`
          : `<span class="badge badge-muted">Ressalvas Documentadas</span>`;
        const actorsChips = (st.atores_chave || [])
          .map((aid) => `<span class="e12-mini-actor">${actorNames[aid] || aid}</span>`)
          .join("");
        const fatoTxt = cleanCitizenE11Text(st.fato_provado);
        const viesTxt = cleanCitizenE11Text(st.vies_ou_autocorrecao);
        const verdTxt = cleanCitizenE11Text(st.veredito_material);
        return `<article class="e12-study-card ${st.teve_autocorrecao ? "has-autocorr" : ""}">
          <div class="e12-study-top">
            <span class="e12-study-num">Estudo ${st.num}</span>
            ${autoBadge}
          </div>
          <h4>${cleanCitizenE11Text(st.titulo)}</h4>
          <p class="e12-study-block"><strong>Fato empírico provado:</strong> ${fatoTxt}</p>
          <div class="e12-study-verdict"><strong>Veredito prático:</strong> ${verdTxt}</div>
          <details class="e12-study-bias-details"${openBias ? " open" : ""}>
            <summary>
              <span>${st.teve_autocorrecao ? "Ver viés corrigido na revisão" : "Ver ressalvas metodológicas"}</span>
              <span style="font-size:.74rem;opacity:.8">Auditoria ▾</span>
            </summary>
            <div class="e12-study-bias-body">${viesTxt}</div>
          </details>
          <div class="e12-study-footer">
            <div class="e12-study-actors">${actorsChips}</div>
            <button type="button" class="btn btn-primary btn-sm" data-jump-tab="${st.aba_portal}">Abrir ${st.aba_label} →</button>
          </div>
        </article>`;
      })
      .join("");
  }

  function renderE12TimelineTable() {
    const tbody = document.getElementById("e12-timeline-table");
    const e12 = DATA.estudo12;
    if (!tbody || !e12 || !Array.isArray(e12.marcos_8)) return;

    const allRows = [...e12.marcos_8];
    if (e12.sensibilidade_2023_2025) {
      allRows.push({ ...e12.sensibilidade_2023_2025, _sens: true });
    }

    const fmtCell = (v, dec = 2, suffix = "", signed = false) => {
      if (v === null || v === undefined || Number.isNaN(v)) return `<span style="color:var(--muted)">N/D</span>`;
      return signed ? fmtSigned(v, dec, suffix) : `${fmt(v, dec)}${suffix}`;
    };

    tbody.innerHTML = allRows
      .map((m) => {
        const isCurrent = m.periodo === "2023–2026*";
        const isSens = Boolean(m._sens);
        const cls = isCurrent ? "row-highlight" : isSens ? "" : "";
        const styleRow = isSens ? "background:#f6f5f0;font-style:italic" : "";
        const primBcb = m.primario_bcb_media_pct_pib;
        const primRtn = m.primario_rtn_media_pct_pib;
        const primStr =
          primBcb !== null && primBcb !== undefined
            ? `${fmtSigned(primBcb, 2, "%")}${primRtn !== null && primRtn !== undefined ? ` / ${fmtSigned(primRtn, 2, "%")}` : ""}`
            : primRtn !== null && primRtn !== undefined
              ? `N/D / ${fmtSigned(primRtn, 2, "%")}`
              : `<span style="color:var(--muted)">N/D</span>`;
        const dbggStr =
          m.dbgg_fim_bcb_pct_pib !== null && m.dbgg_fim_bcb_pct_pib !== undefined
            ? `<strong>${fmt(m.dbgg_fim_bcb_pct_pib, 1)}%</strong>${m.dbgg_delta_periodo_pp !== null && m.dbgg_delta_periodo_pp !== undefined ? ` <small style="color:${m.dbgg_delta_periodo_pp > 0 ? COLORS.coral : COLORS.emerald}">(${fmtSigned(m.dbgg_delta_periodo_pp, 1)})</small>` : ""}`
            : `<span style="color:var(--muted)">N/D</span>`;

        const extHtml = m.contexto_externo
          ? `<br/><small style="color:var(--muted);font-style:normal"><strong>Externo:</strong> ${m.contexto_externo}</small>`
          : "";
        return `<tr class="${cls}" style="${styleRow}">
          <td style="white-space:normal;min-width:240px">
            <strong>${m.periodo}</strong> — ${m.marco_institucional}${extHtml}
          </td>
          <td style="white-space:normal;min-width:155px;font-size:.76rem">${m.atores_responsaveis}</td>
          <td class="num" style="color:${(m.pib_real_media_pct || 0) < 0 ? COLORS.coral : COLORS.ink};font-weight:700">${fmtCell(m.pib_real_media_pct, 2, "%", true)}</td>
          <td class="num">${fmtCell(m.ipca_media_pct, 2, "%")}</td>
          <td class="num">${fmtCell(m.juro_real_expost_media_pct, 2, "%", true)}</td>
          <td class="num">${primStr}</td>
          <td class="num" style="font-weight:${(m.juros_nfsp_media_pct_pib || 0) >= 7.5 ? "800" : "400"};color:${(m.juros_nfsp_media_pct_pib || 0) >= 7.5 ? COLORS.coral : "inherit"}">${fmtCell(m.juros_nfsp_media_pct_pib, 2, "%")}</td>
          <td class="num">${dbggStr}</td>
          <td class="num">${fmtCell(m.fbkf_media_pct_pib, 2, "%")}</td>
          <td class="num">${fmtCell(m.inv_publico_fgv_media_pct_pib, 2, "%")}</td>
          <td class="num">${fmtCell(m.desocupacao_media_pct, 2, "%")}</td>
        </tr>`;
      })
      .join("");
  }

  // ========================================================================
  // 11. ABA 7 + SIDEBAR, MENU MOBILE, MODO CIDADÃO/APROFUNDADO E LINKS (?)
  // ========================================================================
  function initGlobalNavigation() {
    document.getElementById("meta-geracao").textContent =
      `Base embarcada gerada em ${DATA.meta.gerado_em_utc} (100% offline a partir de dados/processed/ e resultados auditados dos Estudos 01–12).`;

    document.getElementById("btn-dl-json").addEventListener("click", () => {
      downloadText("brasil_economia_dados_completos.json", JSON.stringify(DATA, null, 2), "application/json;charset=utf-8");
    });
    document.getElementById("btn-dl-brasil").addEventListener("click", () => document.getElementById("btn-csv-a1").click());
    document.getElementById("btn-dl-e05").addEventListener("click", () => document.getElementById("btn-csv-e05").click());
    document.getElementById("btn-dl-e06").addEventListener("click", () => document.getElementById("btn-csv-e06-ga").click());
    document.getElementById("btn-dl-e07").addEventListener("click", () => document.getElementById("btn-csv-e07-sc").click());
    document.getElementById("btn-dl-e08").addEventListener("click", () => document.getElementById("btn-csv-e08").click());
    document.getElementById("btn-dl-e11").addEventListener("click", () => document.getElementById("btn-csv-e11").click());
    document.getElementById("btn-dl-e12").addEventListener("click", () => {
      const pares = (DATA.estudo12 && DATA.estudo12.matriz_correlacoes && DATA.estudo12.matriz_correlacoes.pares_45) || [];
      if (!pares.length) return;
      const cols = ["var_a", "var_b", "rotulo_a", "rotulo_b", "periodo", "n_nivel", "r_nivel", "p_nivel", "sig_nivel", "rho_spearman", "r_delta", "p_delta", "sig_delta", "r_parcial", "p_parcial", "sig_parcial", "classificacao", "nota_diagnostica"];
      downloadText("estudo12_correlacoes_45pares_brasil_1996_2025.csv", toCSV(pares, cols), "text/csv;charset=utf-8");
    });
    document.getElementById("btn-dl-e09").addEventListener("click", () => {
      const e09 = DATA.estudo09 || {};
      const godley = e09.balancos_godley || [];
      const moedaMap = new Map((e09.moeda_endogena || []).map((r) => [r.ano, r]));
      const fgvMap = new Map((e09.invest_publico_amplo || []).map((r) => [r.ano, r]));
      const merged = godley.map((g) => {
        const m = moedaMap.get(g.ano) || {};
        const f = fgvMap.get(g.ano) || {};
        return {
          periodo: g.periodo,
          ano: g.ano,
          SF_priv_pct_pib: g.SF_priv_pct_pib,
          SF_pub_pct_pib: g.SF_pub_pct_pib,
          SF_ext_bcb_pct_pib: g.SF_ext_bcb_pct_pib,
          erro_contabil_godley: g.erro_contabil_godley,
          base_monetaria_pct_pib: m.base_monetaria_pct_pib ?? "",
          m4_pct_pib: m.m4_pct_pib ?? "",
          dlsp_interna_bcb_pct_pib: m.dlsp_interna_bcb_pct_pib ?? "",
          enxugamento_bcb_est_pct_pib: m.enxugamento_bcb_est_pct_pib ?? "",
          inv_publico_total_sp_pct_pib: f.inv_publico_total_sp_pct_pib ?? "",
          inv_privado_impl_pct_pib: f.inv_privado_impl_pct_pib ?? "",
        };
      });
      const cols = [
        "periodo", "ano", "SF_priv_pct_pib", "SF_pub_pct_pib", "SF_ext_bcb_pct_pib", "erro_contabil_godley",
        "base_monetaria_pct_pib", "m4_pct_pib", "dlsp_interna_bcb_pct_pib", "enxugamento_bcb_est_pct_pib",
        "inv_publico_total_sp_pct_pib", "inv_privado_impl_pct_pib",
      ];
      downloadText("estudo09_godley_moeda_bcb_fgv.csv", toCSV(merged, cols), "text/csv;charset=utf-8");
    });
    document.getElementById("btn-dl-episodios").addEventListener("click", () => document.getElementById("btn-csv-a3").click());
    document.getElementById("btn-dl-tetos").addEventListener("click", () => document.getElementById("btn-csv-a4").click());

    document.getElementById("btn-sb-topo").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Toggle Visão Cidadã <-> Modo Técnico
    function setReadingMode(mode) {
      document.querySelectorAll("#mode-toggle .mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      document.body.dataset.mode = mode;
      updateLensLabelsForMode();
      syncDisclosuresForMode();
      runAndRenderSim();
      renderE05LP();
      renderE06SmComparator();
      renderE07BcComparator();
      renderE07BcTraj();
      renderE11Hipoteses();
      renderE11ForestPlot();
      renderE11PacotesChart();
      renderE12ActorDetail();
      renderE12RedeChart();
      renderE12EloPills();
      if (e12State.vizMode === "heatmap") renderE12PairDetail();
      else renderE12EloDetail();
      renderE12MatrixAcoes();
      renderE12StudiesGrid();
    }

    document.querySelectorAll("#mode-toggle .mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => setReadingMode(btn.dataset.mode));
    });

    // Botões CTA "Ativar Modo Técnico ->" distribuídos nas abas
    document.querySelectorAll(".btn-open-tech").forEach((btn) => {
      btn.addEventListener("click", () => {
        setReadingMode("aprofundado");
      });
    });

    function switchTab(tabId, shouldScroll = true) {
      document.querySelectorAll(".tabs-bar .tab-btn").forEach((b) => {
        const on = b.dataset.tab === tabId;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        if (on) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
      if (shouldScroll) window.scrollTo({ top: 0, behavior: "smooth" });
    }
    globalSwitchTab = switchTab;

    document.querySelectorAll(".tabs-bar .tab-btn").forEach((btn) => {
      if (btn.tagName === "A") return;
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      if (btn.closest("#e11-hyp-grid") || btn.closest("#e12-actor-detail") || btn.closest("#e12-elo-detail") || btn.closest("#e12-matrix-acoes") || btn.closest("#e12-studies-grid")) return;
      btn.addEventListener("click", () => {
        const alvo = btn.dataset.jumpTab;
        const linkSub = document.querySelector(`.tabs-bar a.tab-btn[data-tab="${alvo}"]`);
        if (linkSub && linkSub.getAttribute("href") && alvo !== window.MBC_INITIAL_TAB) {
          window.location.href = linkSub.getAttribute("href");
          return;
        }
        switchTab(alvo);
      });
    });

    // Botões inline (?) que saltam direto para o termo filtrado no Glossário!
    document.querySelectorAll(".gloss-link[data-gloss]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const term = btn.dataset.gloss;
        glossCat = "Todos";
        glossQuery = term;
        document.querySelectorAll("#gloss-cat-filters .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.cat === "Todos"));
        const inp = document.getElementById("gloss-search");
        if (inp) inp.value = term;
        switchTab("tab-glossario");
        renderGlossario(term);
      });
    });
    // Deep-link via URL (?tab=tab-bc&q=Copom) e suporte nativo a subtópicos MPA
    try {
      const params = new URLSearchParams(window.location.search);
      const qTab = params.get("tab") || window.MBC_INITIAL_TAB || "";
      const qSearch = params.get("q");
      const qPage = params.get("page");
      const qPerfil = params.get("perfil");
      const qPreset = params.get("preset");
      const qLens = params.get("lens");
      const qSec = params.get("sec") || (window.location.hash ? window.location.hash.slice(1) : "");
      if (qTab && document.getElementById(qTab)) {
        switchTab(qTab, false);
        if (qTab === "tab-simulador") {
          if (qPerfil && ["orto", "hib", "hetero"].includes(qPerfil)) {
            simState.activeProfile = qPerfil;
          }
          if (qPreset && PRESETS.some((p) => p.id === qPreset)) {
            const validLens = qLens && ["ambas", "hetero", "orto"].includes(qLens) ? qLens : undefined;
            applySimPreset(qPreset, false, validLens);
          } else if (simState.activeProfile) {
            renderSimProfileBanner();
          }
          if (qPage) {
            switchSimPage(qPage, false);
            if (qPage === "debate") {
              renderEstudo10Scorecard();
              renderEstudo10DumbbellChart();
            }
          }
        }
        if (qTab === "tab-glossario" && qSearch) {
          glossCat = "Todos";
          glossQuery = qSearch;
          const inp = document.getElementById("gloss-search");
          if (inp) inp.value = qSearch;
          renderGlossario(qSearch);
        }
        if (qSec) {
          const secEl = document.getElementById(qSec);
          if (secEl) {
            setTimeout(() => secEl.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
          }
        }
      }
    } catch (_err) {
      // ignora em ambientes sem URLSearchParams
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initAba1();
    initAba2();
    initAba3Estudo05();
    initAbaEstudo11();
    initAbaEstudo12();
    initAba4Estudo06();
    initAba5BancoCentral();
    initAba4Mundo();
    initAba5Tetos();
    initAba6Glossario();
    initGlobalNavigation();
  });
})(typeof window !== "undefined" ? window : globalThis);
