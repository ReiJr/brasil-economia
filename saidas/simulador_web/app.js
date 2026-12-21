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
  ];

  const SCHOOL_DEFAULTS = {
    SFC: {
      phi_d: 0.03, lambda_infra: 0.14, k_mult: 1.45, phi_prim: 0.05, phi_pi: 0.45,
      kappa_pi: 0.13, eta_y_r: 0.16, eta_r_fbkf: 0.18, crowding_in: 0.45, histerese: 0.14,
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
      debate: "Juros altos criam uma ilusão contábil: inflam a poupança financeira privada de detentores de títulos públicos enquanto destroem a poupança pública e travam a FBKF física.",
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
      } else {
        custeio = Math.max(0.50, b.custeio_adm0_pct - 0.005 * step);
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
      const cred_r_cut = (schoolKey === "NK" ? 2.25 : 0.85) * cred_strength;
      const prim_bonus = (schoolKey === "NK" ? 0.55 : 0.18) * Math.max(0.0, s_t + 0.27);
      const ptf_bonus = (schoolKey === "NK" ? 0.45 : 0.20) * ptf_target * ramp4;
      const spread_r_bonus = (schoolKey === "NK" ? 0.14 : 0.06) * (-spread_t);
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
      const spread_pot = (-spread_t) * 0.042;
      const asfixia_drag = custeio < 0.49 && a < 0.75 ? 0.24 + (gnd4_t < 0.50 ? 0.10 : 0.0) : custeio < 0.45 ? 0.06 : 0.0;
      const hist_drag = p.histerese * Math.max(0.0, -hiato);
      const g_pot = clamp(1.95 + ptf_target * ramp5 + gnd4_pot + spread_pot - asfixia_drag - hist_drag, 0.5, 4.6);

      const d_gnd4 = gnd4_t - gnd4_prev;
      const d_prim_nao_obra = (s_t - s_prev) + fator_custo_gnd4 * d_gnd4;
      const impulso_fiscal = p.k_mult * (1.15 * d_gnd4 - 0.62 * d_prim_nao_obra);

      const r_gap = r - 6.0;
      const hiato_novo = clamp(
        0.44 * hiato + impulso_fiscal - p.eta_y_r * r_gap * 0.34 + (-spread_t) * 0.07 + p.el_fx_y * d_cambio,
        -5.5,
        5.5
      );

      const g = clamp(g_pot + 0.55 * (hiato_novo - hiato) + 0.15 * hiato_novo, -3.5, 5.8);
      hiato = hiato_novo;

      const pi_target = clamp(
        3.1 + p.kappa_pi * hiato + p.el_fx_pi * d_cambio - 0.32 * ptf_target * ramp4 + (schoolKey === "NK" ? 0.10 * Math.max(0, -s_t) : 0.0),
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
          (-spread_t) * 0.18 + 0.35 * ptf_target * ramp4 + (schoolKey === "SFC" ? 0.04 : -0.02) * cambio_t,
        12.5,
        24.5
      );
      fbkf = 0.5 * fbkf + 0.5 * fbkf_target;

      const ind_target = clamp(
        b.ind_va0 + p.el_fx_ind * cambio_t + 0.35 * (gnd4_t - b.gnd4_0_pct) + (-spread_t) * 0.11 +
          0.65 * ptf_target * ramp4 - 0.12 * Math.max(0, r - 7.5),
        10.5,
        19.5
      );
      ind = 0.55 * ind + 0.45 * ind_target;

      const corte_social_efetivo = ec143_ativo && gatilho ? (a < 0.70 ? -0.42 : -0.18) : 0.0;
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

    return {
      school: schoolKey,
      params: p,
      ec143_ativo,
      anosGatilhoAtivo,
      anoDesligouGatilho,
      minCusteio: Number(minCusteio.toFixed(2)),
      final: series[series.length - 1],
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
    const H = cfg.height || 260;
    const m = { top: 18, right: 20, bottom: 32, left: 46 };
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
    if (cfg.refLines) {
      cfg.refLines.forEach((rl) => {
        if (cfg.yMin === undefined && rl.value < yMin) yMin = rl.value;
        if (cfg.yMax === undefined && rl.value > yMax) yMax = rl.value;
      });
    }
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) { yMin = 0; yMax = 100; }
    if (Math.abs(yMax - yMin) < 1e-6) { yMin -= 1; yMax += 1; }
    const padY = (yMax - yMin) * 0.08;
    if (cfg.yMin === undefined) yMin -= padY;
    if (cfg.yMax === undefined) yMax += padY;

    const xPos = (i) => (n === 1 ? m.left + pw / 2 : m.left + (i / (n - 1)) * pw);
    const yPos = (v) => m.top + ph - ((v - yMin) / (yMax - yMin)) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.ariaLabel || "Gráfico"}">`;
    for (let t = 0; t <= 5; t++) {
      const val = yMin + (t / 5) * (yMax - yMin);
      const y = yPos(val);
      svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="#ece9e2" stroke-width="1"/>`;
      svg += `<text x="${m.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.2" fill="#616d78">${fmt(val, cfg.yDec !== undefined ? cfg.yDec : 1)}${cfg.ySuffix || ""}</text>`;
    }

    if (cfg.refLines) {
      cfg.refLines.forEach((rl) => {
        const y = yPos(rl.value);
        svg += `<line x1="${m.left}" y1="${y.toFixed(1)}" x2="${W - m.right}" y2="${y.toFixed(1)}" stroke="${rl.color || "#c83e3b"}" stroke-width="1.3" stroke-dasharray="${rl.dash || "4,3"}"/>`;
        if (rl.label) {
          svg += `<text x="${W - m.right - 3}" y="${(y - 4).toFixed(1)}" text-anchor="end" font-size="9.6" font-weight="700" fill="${rl.color || "#c83e3b"}">${rl.label}</text>`;
        }
      });
    }

    const maxTicksX = cfg.maxTicksX || 8;
    const stepX = Math.max(1, Math.ceil((n - 1) / (maxTicksX - 1)));
    for (let i = 0; i < n; i++) {
      if (i % stepX === 0 || i === n - 1) {
        svg += `<text x="${xPos(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.2" fill="#616d78">${labels[i]}</text>`;
      }
    }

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
        pts.push({ x, y });
      });
      if (dPath) {
        svg += `<path d="${dPath}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.3}" ${s.dashed ? 'stroke-dasharray="5,4"' : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      if (pts.length && (cfg.showDots || n <= 16)) {
        pts.forEach((pt) => {
          svg += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${s.dashed ? 2.1 : 2.7}" fill="${s.color}"/>`;
        });
      }
    });

    svg += `<line class="hover-line" x1="0" y1="${m.top}" x2="0" y2="${m.top + ph}" stroke="#182026" stroke-width="1" stroke-dasharray="3,3" opacity="0"/>`;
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
    svgEl.querySelectorAll(".hover-zone").forEach((rect) => {
      const idx = Number(rect.getAttribute("data-idx"));
      rect.addEventListener("mousemove", (evt) => {
        const x = xPos(idx);
        hoverLine.setAttribute("x1", x.toFixed(1));
        hoverLine.setAttribute("x2", x.toFixed(1));
        hoverLine.setAttribute("opacity", "0.55");
        let rows = `<div class="tt-head">${labels[idx]}</div>`;
        cfg.series.forEach((s) => {
          const v = s.values[idx];
          if (v !== null && v !== undefined && !Number.isNaN(v)) {
            const suf = s.suffix !== undefined ? s.suffix : cfg.ySuffix || "";
            const dec = s.dec !== undefined ? s.dec : cfg.yDec !== undefined ? cfg.yDec : 2;
            rows += `<div class="tt-row"><span><span class="tt-dot" style="background:${s.color}"></span>${s.label}</span><strong>${fmt(v, dec)}${suf}</strong></div>`;
          }
        });
        showTooltip(evt, rows);
      });
      rect.addEventListener("mouseleave", () => {
        hoverLine.setAttribute("opacity", "0");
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
      labels: st.map((r) => r.trimestre), yMin: 0, yMax: 56, ySuffix: "%", maxTicksX: 7,
      series: [
        { label: "Assalariados Formais", color: COLORS.teal, values: st.map((r) => r.assalariados_formais_pct) },
        { label: "Informalidade Oficial", color: COLORS.amber, dashed: true, values: st.map((r) => r.informalidade_oficial_pct) },
        { label: "Conta Própria", color: COLORS.indigo, values: st.map((r) => r.conta_propria_pct) },
        { label: "Desocupação", color: COLORS.coral, values: st.map((r) => r.desocupacao_pct) },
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
  // 6. ABA 2 — SIMULADOR INTERATIVO (2027–2036)
  // ========================================================================
  const simState = {
    presetId: "ec143_plena",
    basePresetId: "ec143_plena",
    inputs: Object.assign({}, PRESETS[1].inputs),
    schoolLens: "ambas",
    customParams: { enabled: false, phi_d: null, lambda_infra: null, k_mult: null },
    lastResult: null,
  };

  function applySimPreset(presetId, scrollToGuide) {
    const pr = PRESETS.find((x) => x.id === presetId);
    if (!pr) return;
    simState.presetId = pr.id;
    simState.basePresetId = pr.id;
    simState.inputs = Object.assign({}, pr.inputs);
    syncSlidersFromState();
    updatePresetHighlight();
    runAndRenderSim();
    if (scrollToGuide) {
      const target = document.getElementById("sim-action-guide");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function initAba2() {
    const presetWrap = document.getElementById("sim-presets");
    presetWrap.innerHTML = PRESETS.map(
      (pr) => `<button type="button" class="preset-btn ${pr.id === simState.presetId ? "active" : ""}" data-preset="${pr.id}"><span class="preset-name">${pr.nome}</span><span class="preset-desc">${pr.desc}</span></button>`
    ).join("");

    presetWrap.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => applySimPreset(btn.dataset.preset, false));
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
      resetDeepParams();
      applySimPreset("ec143_plena", false);
    });

    document.getElementById("sel-escola").addEventListener("change", (e) => {
      simState.schoolLens = e.target.value;
      runAndRenderSim();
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
    syncSlidersFromState();
    updateDeepParamLabels();
    runAndRenderSim();
  }

  function resetDeepParams() {
    simState.customParams = { enabled: false, phi_d: null, lambda_infra: null, k_mult: null };
    document.getElementById("sl-phi-d").value = "0.10";
    document.getElementById("sl-lambda-infra").value = "0.11";
    document.getElementById("sl-k-mult").value = "1.15";
    updateDeepParamLabels();
  }

  function updatePresetHighlight() {
    document.querySelectorAll("#sim-presets .preset-btn").forEach((b) => b.classList.toggle("active", b.dataset.preset === simState.presetId));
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
    renderSimActionGuide();
    renderSimKPIs(res);
    renderSimCharts(res);
    renderSimConclusion(res);
    renderSimTwoSides(res);
    renderSimTable(res);
  }

  function renderSimActionGuide() {
    const basePr = PRESETS.find((p) => p.id === simState.basePresetId) || PRESETS[1];
    const isCustom = simState.presetId === "custom";
    const inp = simState.inputs;
    const changes = [];
    if (isCustom) {
      if (Math.abs(inp.aperto - basePr.inputs.aperto) > 0.01) changes.push(`Fiscal: ${fmt(basePr.inputs.aperto, 0)}% → ${fmt(inp.aperto, 0)}%`);
      if (Math.abs(inp.gnd4 - basePr.inputs.gnd4) > 0.005) changes.push(`Obras GND 4: ${fmt(basePr.inputs.gnd4, 2)}% → ${fmt(inp.gnd4, 2)}%`);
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

  function renderSimKPIs(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const lens = simState.schoolLens;
    const primary = lens === "NK" ? nk : sfc;
    const dualRow = (sfcText, nkText) =>
      lens === "ambas"
        ? `<div class="kpi-dual"><span class="kpi-tag-sfc">SFC: ${sfcText}</span><span>·</span><span class="kpi-tag-nk">NK: ${nkText}</span></div>`
        : `<div class="kpi-dual"><span>Lente ativa: <strong>${lens}</strong></span></div>`;

    document.getElementById("kpi-pib").innerHTML = `
      <div class="kpi-label"><span>PIB 2036 vs. Inércia</span><span class="badge badge-teal">2026=100</span></div>
      <div class="kpi-main">${lens === "ambas" ? fmtSigned((sfc.dPIB_vs_base_pct + nk.dPIB_vs_base_pct) / 2, 1, "%") : fmtSigned(primary.dPIB_vs_base_pct, 1, "%")}</div>
      ${dualRow(`${fmt(sfc.final.Y, 1)} (${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")})`, `${fmt(nk.final.Y, 1)} (${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")})`)}`;

    let gatBadge = !sfc.ec143_ativo
      ? `<span class="badge badge-amber">Sem EC 143</span>`
      : !nk.final.gatilho || !sfc.final.gatilho
        ? `<span class="badge badge-emerald">Gatilho OFF (${nk.anoDesligouGatilho || sfc.anoDesligouGatilho})</span>`
        : `<span class="badge badge-coral">Gatilho LIGADO</span>`;
    const kpiDbggEl = document.getElementById("kpi-dbgg");
    kpiDbggEl.className = "kpi-card " + (sfc.ec143_ativo && (!nk.final.gatilho || !sfc.final.gatilho) ? "alert-ok" : "");
    kpiDbggEl.innerHTML = `
      <div class="kpi-label"><span>Dívida (DBGG)</span>${gatBadge}</div>
      <div class="kpi-main">${lens === "ambas" ? `${fmt(sfc.final.dbgg, 1)}% – ${fmt(nk.final.dbgg, 1)}%` : `${fmt(primary.final.dbgg, 1)}%`}</div>
      ${dualRow(`${fmt(sfc.final.dbgg, 1)}% (${fmtSigned(sfc.dDBGG_vs_base_pp, 1)})`, `${fmt(nk.final.dbgg, 1)}% (${fmtSigned(nk.dDBGG_vs_base_pp, 1)})`)}`;

    document.getElementById("kpi-juro").innerHTML = `
      <div class="kpi-label"><span>Juro Real 2036</span><span class="badge badge-muted">2026: 9,18%</span></div>
      <div class="kpi-main">${lens === "ambas" ? `${fmt(sfc.final.r, 2)}% | ${fmt(nk.final.r, 2)}%` : `${fmt(primary.final.r, 2)}%`}</div>
      ${dualRow(`IPCA ${fmt(sfc.final.pi, 1)}%`, `IPCA ${fmt(nk.final.pi, 1)}%`)}`;

    document.getElementById("kpi-renda40").innerHTML = `
      <div class="kpi-label"><span>Renda 40% Pobres</span><span class="badge badge-indigo">vs. Inércia</span></div>
      <div class="kpi-main">${lens === "ambas" ? fmtSigned((sfc.dRenda40_vs_base_pct + nk.dRenda40_vs_base_pct) / 2, 1, "%") : fmtSigned(primary.dRenda40_vs_base_pct, 1, "%")}</div>
      ${dualRow(`Índ. ${fmt(sfc.final.renda40, 1)} (${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")})`, `Índ. ${fmt(nk.final.renda40, 1)} (${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")})`)}`;

    const fbkfShow = lens === "NK" ? nk.final.fbkf : sfc.final.fbkf;
    const indShow = lens === "NK" ? nk.final.ind : sfc.final.ind;
    document.getElementById("kpi-ind-fbkf").innerHTML = `
      <div class="kpi-label"><span>FBKF / Indústria</span><span class="badge badge-muted">2036</span></div>
      <div class="kpi-main">${fmt(fbkfShow, 1)}% / ${fmt(indShow, 1)}%</div>
      ${dualRow(`FBKF ${fmt(sfc.final.fbkf, 1)}% · Ind ${fmt(sfc.final.ind, 1)}%`, `FBKF ${fmt(nk.final.fbkf, 1)}% · Ind ${fmt(nk.final.ind, 1)}%`)}`;

    const custMin = Math.min(sfc.minCusteio, nk.minCusteio);
    const custFin = lens === "NK" ? nk.final.custeio : sfc.final.custeio;
    const abaixoPiso = custFin < 0.51;
    const fillPct = clamp((custFin / 0.70) * 100, 8, 100);
    const floorMarkPct = (0.51 / 0.70) * 100;
    const kpiMaq = document.getElementById("kpi-maquina");
    kpiMaq.className = "kpi-card " + (abaixoPiso ? "alert-danger" : "alert-ok");
    kpiMaq.innerHTML = `
      <div class="kpi-label"><span>Máquina Pública</span><span class="badge ${abaixoPiso ? "badge-coral" : "badge-emerald"}">${abaixoPiso ? "ABAIXO PISO" : "OPERACIONAL"}</span></div>
      <div class="kpi-main" style="color:${abaixoPiso ? COLORS.coral : COLORS.emerald}">${fmt(custFin, 2)}% PIB</div>
      <div class="thermo-bar"><div class="thermo-fill" style="width:${fillPct.toFixed(0)}%;background:${abaixoPiso ? COLORS.coral : COLORS.emerald}"></div><div class="thermo-floor-mark" style="left:${floorMarkPct.toFixed(0)}%"></div></div>
      <div class="kpi-dual"><span>Piso 2021: <strong>0,51%</strong> · Mín.: <strong>${fmt(custMin, 2)}%</strong></span></div>`;
  }

  function renderSimCharts(res) {
    const labels = res.SFC.series.map((r) => String(r.ano));
    const lens = simState.schoolLens;
    const dbggSeries = [];
    const dbggLegend = [];
    if (lens === "ambas" || lens === "SFC") {
      dbggSeries.push({ label: "DBGG — SFC", color: COLORS.teal, values: res.SFC.series.map((r) => r.dbgg) });
      dbggSeries.push({ label: "Inércia LC 200 (SFC)", color: COLORS.teal, dashed: true, width: 1.5, values: res.SFC.baseSeries.map((r) => r.dbgg) });
      dbggLegend.push({ label: "SFC (Sua escolha)", color: COLORS.teal });
    }
    if (lens === "ambas" || lens === "NK") {
      dbggSeries.push({ label: "DBGG — NK", color: COLORS.amber, values: res.NK.series.map((r) => r.dbgg) });
      dbggSeries.push({ label: "Inércia LC 200 (NK)", color: COLORS.amber, dashed: true, width: 1.5, values: res.NK.baseSeries.map((r) => r.dbgg) });
      dbggLegend.push({ label: "NK (Sua escolha)", color: COLORS.amber });
    }
    dbggLegend.push({ label: "Tracejado = Inércia LC 200", color: COLORS.slate, dashed: true });
    renderLegend("legend-sim-dbgg", dbggLegend);
    renderLineChart("chart-sim-dbgg", { labels, ySuffix: "%", yDec: 0, refLines: [{ value: 83.7, color: COLORS.slate, label: "2026* (83,7%)", dash: "2,3" }], series: dbggSeries });

    const prSeries = [];
    const prLegend = [];
    if (lens === "ambas" || lens === "SFC") {
      prSeries.push({ label: "PIB Real (SFC)", color: COLORS.teal, values: res.SFC.series.map((r) => r.Y) });
      prSeries.push({ label: "Renda 40% (SFC)", color: COLORS.emerald, dashed: true, values: res.SFC.series.map((r) => r.renda40) });
      prLegend.push({ label: "PIB (SFC)", color: COLORS.teal }, { label: "Renda 40% (SFC)", color: COLORS.emerald, dashed: true });
    }
    if (lens === "ambas" || lens === "NK") {
      prSeries.push({ label: "PIB Real (NK)", color: COLORS.amber, values: res.NK.series.map((r) => r.Y) });
      prSeries.push({ label: "Renda 40% (NK)", color: COLORS.indigo, dashed: true, values: res.NK.series.map((r) => r.renda40) });
      prLegend.push({ label: "PIB (NK)", color: COLORS.amber }, { label: "Renda 40% (NK)", color: COLORS.indigo, dashed: true });
    }
    renderLegend("legend-sim-pib", prLegend);
    renderLineChart("chart-sim-pib-renda", { labels, yDec: 0, refLines: [{ value: 100, color: COLORS.slate, label: "2026 = 100", dash: "2,3" }], series: prSeries });
  }

  function renderSimConclusion(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const inp = res.inputs;
    const avgPib = (sfc.dPIB_vs_base_pct + nk.dPIB_vs_base_pct) / 2;
    const avgR40 = (sfc.dRenda40_vs_base_pct + nk.dRenda40_vs_base_pct) / 2;
    const minCust = Math.min(sfc.final.custeio, nk.final.custeio);
    const diffDbgg = Math.abs(sfc.final.dbgg - nk.final.dbgg);
    const diffPib = Math.abs(sfc.dPIB_vs_base_pct - nk.dPIB_vs_base_pct);
    const desligouAlgum = Boolean(sfc.anoDesligouGatilho || nk.anoDesligouGatilho);
    const asfixia = minCust < 0.51;

    // 1. Veredito + Badge de status
    let badgeTxt = "Resultado Dividido Entre Escolas";
    let badgeCls = "badge-amber";
    let verdict = "";
    if (asfixia) {
      badgeTxt = "Risco de Asfixia de Serviços";
      badgeCls = "badge-coral";
      verdict = `A máquina pública cai abaixo do piso histórico (${fmt(minCust, 2)}% PIB) — universidades, fiscalização e manutenção ficam sufocadas.`;
    } else if (avgPib >= 4.0 && avgR40 >= 3.0 && nk.final.dbgg <= 112 && sfc.final.dbgg <= 112) {
      badgeTxt = "Caminho Sustentável";
      badgeCls = "badge-emerald";
      verdict = `Combinação equilibrada: a economia cresce mais (+${fmt(avgPib, 1)}% vs. Inércia), a base ganha renda e a dívida perde força nas duas escolas.`;
    } else if (diffDbgg >= 24 || diffPib >= 2.8) {
      badgeTxt = "Resultado Dividido Entre Escolas";
      badgeCls = "badge-indigo";
      verdict = `Forte disputa de premissas: a visão Desenvolvimentista (SFC) vê ganho de PIB (+${fmt(sfc.dPIB_vs_base_pct, 1)}%), enquanto a Ortodoxa (NK) alerta para dívida em ${fmt(nk.final.dbgg, 1)}% e juro de ${fmt(nk.final.r, 1)}%.`;
    } else if (nk.final.dbgg > 115 || sfc.final.dbgg > 115) {
      badgeTxt = "Risco de Juros e Dívida Alta";
      badgeCls = "badge-coral";
      verdict = `Sem reformas adicionais, a dívida segue subindo até ${fmt(Math.max(sfc.final.dbgg, nk.final.dbgg), 1)}% do PIB em 2036 e mantém os juros pressionados.`;
    } else {
      badgeTxt = "Avanço Moderado";
      badgeCls = "badge-teal";
      verdict = `Melhora frente à Inércia (PIB ${fmtSigned(avgPib, 1, "%")} e alívio na dívida), mas ainda há espaço para ganhar produtividade e baratear o crédito.`;
    }

    // 2. No bolso do cidadão comum
    const maxIpca = Math.max(sfc.final.pi, nk.final.pi);
    const bolso = [
      `<strong>Renda dos 40% mais pobres:</strong> varia <strong>${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")} (SFC)</strong> a <strong>${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")} (NK)</strong> frente à Inércia em 2036.`,
      `<strong>Juros no banco e parcelamento:</strong> o juro real em 2036 fica em <strong>${fmt(sfc.final.r, 1)}% (SFC)</strong> a <strong>${fmt(nk.final.r, 1)}% (NK)</strong>${inp.spread < -1 ? `, com alívio extra de <strong>${fmt(inp.spread, 1)} p.p.</strong> no spread bancário` : " (spread bancário ainda alto perto de 21 p.p.)"}.`,
      `<strong>Custo de vida (inflação):</strong> IPCA projetado em <strong>${fmt(sfc.final.pi, 1)}% a ${fmt(nk.final.pi, 1)}%</strong> ao ano${maxIpca > 5.0 ? " (pressão visível nos preços)" : " (relativamente controlado)"}.`,
      `<strong>Serviços públicos e obras:</strong> obras físicas (GND 4) em <strong>${fmt(inp.gnd4, 2)}% PIB</strong> e custeio da máquina em <strong>${fmt(minCust, 2)}% PIB</strong> (${asfixia ? "abaixo do piso de 0,51%" : "acima do piso operacional de 0,51%"}).`,
    ];

    // 3. Alertas ativos
    const alertas = [];
    if (sfc.ec143_ativo && !desligouAlgum) {
      alertas.push(`<strong>Gatilho da EC 143 travado LIGADO:</strong> a dívida continua subindo nos 10 anos, mantendo travas de despesa ativas até 2036.`);
    } else if (desligouAlgum) {
      alertas.push(`<strong>Gatilho da EC 143 DESLIGADO:</strong> a dívida estabiliza e encerra as travas (${nk.anoDesligouGatilho ? "NK em " + nk.anoDesligouGatilho : ""}${nk.anoDesligouGatilho && sfc.anoDesligouGatilho ? " · " : ""}${sfc.anoDesligouGatilho ? "SFC em " + sfc.anoDesligouGatilho : ""}).`);
    } else {
      alertas.push(`<strong>Sem EC 143 ativa:</strong> com aperto fiscal abaixo de 25%, o orçamento segue sem o gatilho constitucional de contenção.`);
    }
    if (asfixia) {
      alertas.push(`<strong>Alerta Vermelho — Máquina Pública:</strong> custeio cai a <strong>${fmt(minCust, 2)}% PIB</strong> (abaixo do piso histórico de 0,51% de 2021).`);
    }
    if (nk.final.dbgg > 115 || sfc.final.dbgg > 115) {
      alertas.push(`<strong>Dívida acima de 115% do PIB:</strong> chega a <strong>${fmt(nk.final.dbgg, 1)}% (NK)</strong> / <strong>${fmt(sfc.final.dbgg, 1)}% (SFC)</strong> em 2036.`);
    }
    if (inp.cambio >= 8) {
      alertas.push(`<strong>Pressão cambial na inflação:</strong> câmbio +${fmt(inp.cambio, 0)}% ajuda a indústria, mas puxa o IPCA (pico NK de ${fmt(Math.max(...nk.series.map((x) => x.pi)), 1)}%).`);
    }
    if (alertas.length === 1 && !asfixia && nk.final.dbgg <= 115) {
      alertas.push(`<strong>Sem alertas críticos ativos:</strong> o desafio principal passa a ser aprovação política e execução consistente ao longo da década.`);
    }

    // 4. Próximo ajuste sugerido para testar
    let nextTip = "";
    if (asfixia && inp.aperto < 90) {
      nextTip = `Experimente subir o controle <strong>1. Aperto fiscal / Entrega da EC 143</strong> para <strong>90%–100%</strong> (cortando renúncias em vez de custeio) e elevar <strong>3. Produtividade</strong> para ver o alerta vermelho apagar.`;
    } else if (asfixia) {
      nextTip = `Mesmo com <strong>1. Aperto fiscal</strong> em ${fmt(inp.aperto, 0)}%, o gatilho do custeio segue travado porque a dívida continua subindo. Experimente elevar <strong>3. Produtividade</strong> (+0,75 a +0,85 p.p./ano) e <strong>4. Queda do Spread Bancário</strong> (-5 a -6 p.p.) para estabilizar a dívida e desligar o gatilho.`;
    } else if (inp.ptf < 0.45) {
      nextTip = `Repare o que acontece se você aumentar <strong>3. Agenda de Produtividade</strong> para <strong>+0,75 p.p./ano</strong> e <strong>4. Queda do Spread Bancário</strong> para <strong>-5,0 p.p.</strong>: o PIB acelera e a dívida cai nas duas escolas ao mesmo tempo.`;
    } else if (inp.aperto < 50 && nk.final.dbgg > 115) {
      nextTip = `Teste manter suas obras públicas altas, mas subindo <strong>1. Aperto fiscal (corte de renúncias)</strong> para <strong>85%–100%</strong>: veja como a visão Ortodoxa (NK) deixa de explodir os juros e passa a convergir com a SFC!`;
    } else if (inp.gnd4 < 0.9) {
      nextTip = `Agora teste elevar <strong>2. Obras e Infraestrutura (GND 4)</strong> para <strong>1,15%–1,25% PIB</strong> mantendo a âncora fiscal: observe o efeito sobre investimento privado e renda dos 40% mais pobres.`;
    } else {
      nextTip = `Você montou um plano forte! Para testar limites, ative o <strong>Modo Técnico</strong> na barra lateral e mova o slider de prêmio de risco fiscal (&phi;<sub>d</sub>) para ver se sua escolha continua de pé sob cenários mais duros.`;
    }

    document.getElementById("sim-conclusion-panel").innerHTML = `
      <div class="conclusion-head">
        <div>
          <span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Conclusão da Sua Escolha + Parâmetros</span>
          <h3 class="conclusion-verdict">${verdict}</h3>
        </div>
        <span class="badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div class="conclusion-grid">
        <div class="conclusion-block">
          <h4 style="color:${COLORS.teal}">No Bolso do Cidadão Comum (2036)</h4>
          <ul>${bolso.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>
        <div class="conclusion-block">
          <h4 style="color:${asfixia || nk.final.dbgg > 115 ? COLORS.coral : COLORS.emerald}">Alertas Ativos &amp; Termômetro</h4>
          <ul>${alertas.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="conclusion-next"><strong>Próximo ajuste sugerido para testar:</strong> ${nextTip}</div>
    `;
  }

  function renderSimTwoSides(res) {
    const sfc = res.SFC;
    const nk = res.NK;
    const diffDbgg = Math.abs(sfc.final.dbgg - nk.final.dbgg);
    const diffPib = Math.abs(sfc.dPIB_vs_base_pct - nk.dPIB_vs_base_pct);
    const concordam = diffDbgg < 18 && diffPib < 2.2;

    let synthCls = "callout-info";
    let synthTxt = "";
    if (concordam && sfc.dPIB_vs_base_pct > 2 && nk.dPIB_vs_base_pct > 2) {
      synthCls = "callout-ok";
      synthTxt = `<strong>OS DOIS LADOS CONCORDAM (Convergência Positiva):</strong> tanto a visão Desenvolvimentista quanto a Ortodoxa projetam crescimento forte do PIB (+${fmt(sfc.dPIB_vs_base_pct, 1)}% vs. +${fmt(nk.dPIB_vs_base_pct, 1)}%), melhora na renda dos mais pobres e controle da dívida.`;
    } else if (concordam && sfc.dPIB_vs_base_pct <= 0.5 && nk.dPIB_vs_base_pct <= 0.5) {
      synthCls = "callout-warn";
      synthTxt = `<strong>OS DOIS LADOS CONCORDAM NO ALERTA:</strong> ambas as escolas veem estagnação ou piora nesta combinação (diferença pequena de ${fmt(diffPib, 1)} p.p. no PIB). Vale buscar reformas de produtividade, crédito e melhor qualidade do gasto.`;
    } else {
      synthCls = "callout-warn";
      synthTxt = `<strong>HÁ FORTE DISPUTA DE PREMISSAS (${fmt(diffDbgg, 1)} p.p. de diferença na Dívida):</strong> o placar depende de qual mecanismo você considera mais forte no Brasil — o efeito indutor de obras e demanda (visão Desenvolvimentista/SFC) ou a reação dos juros à alta da dívida pública (visão Ortodoxa/NK).`;
    }

    document.getElementById("sim-two-sides").innerHTML = `
      <div class="arena-grid">
        <div class="arena-card side-sfc">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.4rem;flex-wrap:wrap">
            <span class="badge badge-teal">Visão Desenvolvimentista / Heterodoxa (SFC)</span>
            <small style="color:var(--muted)">Se esta escola estiver certa...</small>
          </div>
          <div class="arena-metrics">
            <div class="arena-metric"><span>PIB 2036 vs. Inércia</span><strong style="color:${sfc.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(sfc.dPIB_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Renda 40% Mais Pobres</span><strong style="color:${sfc.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(sfc.dRenda40_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Dívida Pública (DBGG)</span><strong>${fmt(sfc.final.dbgg, 1)}% PIB</strong></div>
            <div class="arena-metric"><span>Juro Real 2036</span><strong>${fmt(sfc.final.r, 2)}% a.a.</strong></div>
          </div>
          <p style="margin:0;font-size:.81rem;color:var(--ink-soft);line-height:1.45">
            <strong>Por que pensa assim:</strong> aposta que obras públicas e crédito barato puxam empresas privadas e empregos, fazendo a economia crescer mais rápido que a dívida — e alerta que cortes bruscos em serviços deixam cicatrizes duradouras.
          </p>
        </div>

        <div class="arena-card side-nk">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.4rem;flex-wrap:wrap">
            <span class="badge badge-amber">Visão Ortodoxa / Liberal (NK · BCB)</span>
            <small style="color:var(--muted)">Se esta escola estiver certa...</small>
          </div>
          <div class="arena-metrics">
            <div class="arena-metric"><span>PIB 2036 vs. Inércia</span><strong style="color:${nk.dPIB_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(nk.dPIB_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Renda 40% Mais Pobres</span><strong style="color:${nk.dRenda40_vs_base_pct >= 0 ? COLORS.emerald : COLORS.coral}">${fmtSigned(nk.dRenda40_vs_base_pct, 1, "%")}</strong></div>
            <div class="arena-metric"><span>Dívida Pública (DBGG)</span><strong>${fmt(nk.final.dbgg, 1)}% PIB</strong></div>
            <div class="arena-metric"><span>Juro Real 2036</span><strong>${fmt(nk.final.r, 2)}% a.a.</strong></div>
          </div>
          <p style="margin:0;font-size:.81rem;color:var(--ink-soft);line-height:1.45">
            <strong>Por que pensa assim:</strong> aposta que sem credibilidade fiscal o mercado cobra juros maiores para financiar o governo, freando o investimento privado — mas quando a âncora fiscal é crível, os juros caem forte e destravam o crescimento.
          </p>
        </div>
      </div>
      <div class="callout ${synthCls} arena-synth">${synthTxt}</div>
    `;
  }

  function initSimQuiz() {
    const quizBox = document.getElementById("sim-quiz-box");
    const resultEl = document.getElementById("sim-quiz-result");
    if (!quizBox || !resultEl) return;

    quizBox.querySelectorAll(".quiz-opt input[type='radio']").forEach((inp) => {
      inp.addEventListener("change", () => {
        const group = inp.closest(".quiz-opts");
        group.querySelectorAll(".quiz-opt").forEach((lbl) => lbl.classList.remove("selected"));
        inp.closest(".quiz-opt").classList.add("selected");
      });
    });

    document.getElementById("btn-quiz-clear").addEventListener("click", () => {
      quizBox.querySelectorAll("input[type='radio']").forEach((r) => (r.checked = false));
      quizBox.querySelectorAll(".quiz-opt").forEach((lbl) => lbl.classList.remove("selected"));
      resultEl.style.display = "none";
      resultEl.innerHTML = "";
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
          meuPlano: "suecia_canada",
          meuLabel: "Aplicar plano Ortodoxo (Suécia/Canadá)",
          opostoPlano: "desenvolvimentista",
          opostoLabel: "Testar o outro lado (Impulso Desenvolvimentista)",
        },
        hib: {
          titulo: "Perfil Pragmático / Híbrido",
          badge: "badge-emerald",
          resumo: "Você vê valor em organizar o Estado e cortar privilégios, mas sem abrir mão de investir em infraestrutura, produtividade e redução dos juros bancários.",
          forte: "Na simulação, combina instrumentos que entregam ganhos de PIB (+12% a +13%) e renda nos 40% mais pobres sob AMBAS as escolas econômicas, desligando o gatilho da dívida até 2032–33.",
          estresse: "Crítica mais forte dos dois lados: exige alto capital político por 10 anos; ortodoxos temem que o Fundo de Obras vire exceção fora do teto, e heterodoxos temem que as travas fiscais comprimam serviços caso o Congresso barre o corte de renúncias.",
          meuPlano: "pacto_hibrido",
          meuLabel: "Aplicar plano Híbrido (Pacto + Produtividade)",
          opostoPlano: "ec143_asfixia",
          opostoLabel: "Testar o risco oposto (EC 143 Parcial / Asfixia)",
        },
        hetero: {
          titulo: "Perfil mais próximo da visão Desenvolvimentista / Heterodoxa",
          badge: "badge-teal",
          resumo: "Você enxerga juros excessivos, queda das obras públicas e desindustrialização como os maiores freios do Brasil — e aposta no papel indutor do Estado e do crédito produtivo.",
          forte: "Reconhece que o investimento público físico (0,55% PIB) está historicamente deprimido e que juros de quase 9% do PIB alimentam a própria dívida; obras bem selecionadas podem puxar o investimento privado complementar.",
          estresse: "Crítica mais forte do outro lado: expandir gastos sem âncora fiscal nem ganho de produtividade pode elevar o prêmio de risco, manter os juros altos (NK) e fazer a dívida disparar, corroendo a renda pela inflação.",
          meuPlano: "desenvolvimentista",
          meuLabel: "Aplicar plano Desenvolvimentista",
          opostoPlano: "suecia_canada",
          opostoLabel: "Testar o outro lado (Austeridade Suécia/Canadá)",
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
            <button type="button" class="btn btn-primary btn-sm" data-quiz-apply="mine">${pf.meuLabel}</button>
            <button type="button" class="btn btn-sm" data-quiz-apply="opp">${pf.opostoLabel}</button>
          </div>
        </div>
      `;

      resultEl.querySelector("[data-quiz-apply='mine']").addEventListener("click", () => applySimPreset(pf.meuPlano, true));
      resultEl.querySelector("[data-quiz-apply='opp']").addEventListener("click", () => applySimPreset(pf.opostoPlano, true));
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
    const labels = sBum.map((r) => `h=${r.horizonte}`);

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
    poupMode: "hist",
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
    if (e06State.poupMode === "hist") {
      const rows = e06.poupanca_brasil.filter((r) => r.poupanca_publica_gnd4_pct !== null);
      document.getElementById("e06-poup-sub").textContent =
        "Brasil 2003–2026* (% PIB): a poupança pública despencou de -1,55% a -8,96% acompanhando os juros (8,99%), enquanto a privada implícita subiu a 23,6% sem virar FBKF.";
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
      const labels = ["Base Inércia", "P1: Arrocho Consumo", "P2: Poupança Virtuosa"];
      document.getElementById("e06-poup-sub").textContent =
        "Simulação 2036: P1 (arrocho popular) gera o Paradoxo da Parcimônia (poupança não sobe e PIB/renda despencam); P2 leva Poupança Bruta e FBKF a ~20% PIB em ambas as escolas!";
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
      <span class="badge badge-indigo">Causalidade de Granger · 11 Países (1991–2025)</span>
      <h4 style="margin:.55rem 0 .4rem;font-family:var(--font-serif)">Quem Vem Primeiro: Poupança (Solow) ou Investimento/PIB (Keynes)?</h4>
      <p style="font-size:.84rem;color:#3a4650;margin:0 0 .65rem">
        Testamos estatisticamente os dois sentidos em primeiras diferenças (lags 1 a 3) no painel de 11 países e país por país:
      </p>
      <div class="case-stats" style="background:var(--bg);padding:.75rem;border-radius:8px;border:1px solid var(--border)">
        <div><span>Painel 11 Países (Solow):</span><br/><strong style="color:${COLORS.emerald}">Poupança → FBKF (p = 0,0003***)</strong></div>
        <div><span>Painel 11 Países (Keynes):</span><br/><strong>FBKF → Poupança (p = 0,167, n.s.)</strong></div>
        <div><span>Painel 11 Países (Solow):</span><br/><strong style="color:${COLORS.emerald}">Poupança → PIB (p = 0,011**)</strong></div>
        <div><span>Brasil Isolado (1992–2023):</span><br/><strong style="color:${COLORS.amber}">PIB → Poupança (p = 0,029**)</strong></div>
      </div>
      <p style="font-size:.81rem;color:#3a4650;margin:.65rem 0 0">
        <strong>Lição prática:</strong> no agregado internacional, países com poupança forte financiam ciclos mais altos de investimento (Solow). No Brasil, porém, tentar criar poupança <em>arrochando consumo popular</em> dispara o <strong>Paradoxo da Parcimônia</strong> (P1: Renda 40% cai <strong>-11% a -13%</strong> e poupança não sobe). O caminho consensual é <strong>P2</strong>: estancar a despoupança pública (<code>-8,96% → -1,7%/-2,8%</code> PIB) via queda de juros e incentivar reinvestimento corporativo em máquinas!
      </p>
    `;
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
    const dual = (a, b) => (sch === "ambas" ? `<div class="kpi-dual"><span class="kpi-tag-sfc">SFC: ${a}</span>·<span class="kpi-tag-nk">NK: ${b}</span></div>` : `<div class="kpi-dual"><span>Lente: <strong>${sch === "Modelo_B_NK" ? "NK" : "SFC"}</strong></span></div>`);

    document.getElementById("e06-sm-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label"><span>&Delta; PIB 2036 (vs. Atual)</span></div>
        <div class="kpi-main">${sch === "ambas" ? `${fmtSigned(sfc.dPIB_vs_regra2_pct, 2, "%")} | ${fmtSigned(nk.dPIB_vs_regra2_pct, 2, "%")}` : fmtSigned(pick.dPIB_vs_regra2_pct, 2, "%")}</div>
        ${dual(`SM R$ ${fmt(sfc.sm_real_2036_brl, 0)}`, `SM R$ ${fmt(nk.sm_real_2036_brl, 0)}`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>&Delta; DBGG 2036 (p.p.)</span></div>
        <div class="kpi-main" style="color:${pick.dDBGG_vs_regra2_pp <= 0 ? COLORS.emerald : COLORS.coral}">${sch === "ambas" ? `${fmtSigned(sfc.dDBGG_vs_regra2_pp, 1)} | ${fmtSigned(nk.dDBGG_vs_regra2_pp, 1)}` : fmtSigned(pick.dDBGG_vs_regra2_pp, 1, " p.p.")}</div>
        ${dual(`DBGG ${fmt(sfc.dbgg_2036_pct, 1)}%`, `DBGG ${fmt(nk.dbgg_2036_pct, 1)}%`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Renda 40% Pobres</span></div>
        <div class="kpi-main">${sch === "ambas" ? `${fmtSigned(sfc.dRenda40_vs_regra2_pct, 1, "%")} | ${fmtSigned(nk.dRenda40_vs_regra2_pct, 1, "%")}` : fmtSigned(pick.dRenda40_vs_regra2_pct, 1, "%")}</div>
        ${dual(`&Delta;Gini ${fmtSigned(sfc.dGini_vs_regra2_pp, 2)}`, `&Delta;Gini ${fmtSigned(nk.dGini_vs_regra2_pp, 2)}`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Índice de Kaitz 2036</span></div>
        <div class="kpi-main">${fmt(pick.kaitz_2036_pct, 1)}%</div>
        ${dual(`Informal ${fmtSigned(sfc.dInformal_2036_pp, 1, " p.p.")}`, `Informal ${fmtSigned(nk.dInformal_2036_pp, 1, " p.p.")}`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Bloco Fiscal SM</span></div>
        <div class="kpi-main">${fmt(pick.bloco_fiscal_sm_2036_pct, 2)}% PIB</div>
        <div class="kpi-dual"><span>Hoje (2026*): <strong>9,87%</strong></span></div>
      </div>
      <div class="kpi-card ${pick.gnd4_2036_pct > 0.65 ? "alert-ok" : ""}">
        <div class="kpi-label"><span>Espaço Obras GND 4</span></div>
        <div class="kpi-main" style="color:${pick.gnd4_2036_pct > 0.65 ? COLORS.emerald : COLORS.ink}">${fmt(pick.gnd4_2036_pct, 2)}% PIB</div>
        <div class="kpi-dual"><span>Hoje (2026*): <strong>0,55%</strong></span></div>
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
    const dual = (a, b) => (sch === "ambas" ? `<div class="kpi-dual"><span class="kpi-tag-sfc">SFC: ${a}</span>·<span class="kpi-tag-nk">NK: ${b}</span></div>` : `<div class="kpi-dual"><span>Lente: <strong>${sch}</strong></span></div>`);

    document.getElementById("e07-bc-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label"><span>IPCA 2036 (% a.a.)</span></div>
        <div class="kpi-main" style="color:${nk.ipca_pct > 7 ? COLORS.coral : COLORS.ink}">${sch === "ambas" ? `${fmt(sfc.ipca_pct, 2)}% | ${fmt(nk.ipca_pct, 2)}%` : `${fmt(pick.ipca_pct, 2)}%`}</div>
        ${dual(`Focus ${fmtSigned(sfc.desvio_expectativa_pp, 2)}`, `Focus ${fmtSigned(nk.desvio_expectativa_pp, 2)}`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Juro Real Ex-Ante 2036</span></div>
        <div class="kpi-main">${sch === "ambas" ? `${fmt(sfc.selic_real_exante_pct, 2)}% | ${fmt(nk.selic_real_exante_pct, 2)}%` : `${fmt(pick.selic_real_exante_pct, 2)}%`}</div>
        ${dual(`Selic ${fmt(sfc.selic_nominal_pct, 1)}%`, `Selic ${fmt(nk.selic_nominal_pct, 1)}%`)}
      </div>
      <div class="kpi-card ${pick.inadimplencia_pct < 2.6 ? "alert-ok" : pick.inadimplencia_pct > 4.2 ? "alert-danger" : ""}">
        <div class="kpi-label"><span>Inadimplência 2036</span></div>
        <div class="kpi-main" style="color:${pick.inadimplencia_pct < 2.6 ? COLORS.emerald : pick.inadimplencia_pct > 4.2 ? COLORS.coral : COLORS.ink}">${sch === "ambas" ? `${fmt(sfc.inadimplencia_pct, 2)}% | ${fmt(nk.inadimplencia_pct, 2)}%` : `${fmt(pick.inadimplencia_pct, 2)}%`}</div>
        ${dual(`Spread ${fmt(sfc.spread_pp, 1)}`, `Spread ${fmt(nk.spread_pp, 1)}`)}
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>PIB Acumulado 10 anos</span></div>
        <div class="kpi-main" style="color:${COLORS.teal}">${sch === "ambas" ? `+${fmt(sfc.pib_acumulado_pct, 1)}% | +${fmt(nk.pib_acumulado_pct, 1)}%` : `+${fmt(pick.pib_acumulado_pct, 1)}%`}</div>
        ${dual(`FBKF ${fmt(sfc.fbkf_pct_pib, 1)}%`, `FBKF ${fmt(nk.fbkf_pct_pib, 1)}%`)}
      </div>
      <div class="kpi-card ${pick.dbgg_pct_pib < 92 ? "alert-ok" : "alert-danger"}">
        <div class="kpi-label"><span>DBGG 2036 (% PIB)</span></div>
        <div class="kpi-main" style="color:${pick.dbgg_pct_pib < 92 ? COLORS.emerald : COLORS.coral}">${sch === "ambas" ? `${fmt(sfc.dbgg_pct_pib, 1)}% | ${fmt(nk.dbgg_pct_pib, 1)}%` : `${fmt(pick.dbgg_pct_pib, 1)}%`}</div>
        ${dual(`vs BC1 ${fmtSigned(sfc.delta_dbgg_vs_bc1_pp, 1)}`, `vs BC1 ${fmtSigned(nk.delta_dbgg_vs_bc1_pp, 1)}`)}
      </div>
      <div class="kpi-card ${pick.renda_40p_acumulada_pct > 30 ? "alert-ok" : nk.renda_40p_acumulada_pct < 0 ? "alert-danger" : ""}">
        <div class="kpi-label"><span>Renda 40% Pobres (10a)</span></div>
        <div class="kpi-main" style="color:${nk.renda_40p_acumulada_pct < 0 ? COLORS.coral : pick.renda_40p_acumulada_pct > 30 ? COLORS.emerald : COLORS.ink}">${sch === "ambas" ? `${fmtSigned(sfc.renda_40p_acumulada_pct, 1, "%")} | ${fmtSigned(nk.renda_40p_acumulada_pct, 1, "%")}` : fmtSigned(pick.renda_40p_acumulada_pct, 1, "%")}</div>
        <div class="kpi-dual"><span>Base 2026 = 100</span></div>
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
      series.push({ label: "Fechamento SFC (Pós-Keynesiano)", color: COLORS.teal, width: 2.8, values: sfc.map((r) => r[metric]) });
      leg.push({ label: "SFC (Pós-Keynesiano)", color: COLORS.teal });
    }
    if (e07State.bcSchool === "ambas" || e07State.bcSchool === "NK") {
      series.push({ label: "Fechamento NK (Novo-Keynesiano)", color: e07State.bcCode === "BC3_Desenvolvimentista" ? COLORS.coral : COLORS.amber, width: 2.8, dashed: true, values: nk.map((r) => r[metric]) });
      leg.push({ label: "NK (Novo-Keynesiano)", color: e07State.bcCode === "BC3_Desenvolvimentista" ? COLORS.coral : COLORS.amber, dashed: true });
    }
    const refLines = metric === "dbgg_pct_pib"
      ? [{ value: 83.7, color: COLORS.slate, label: "2026 = 83,7%", dash: "3,3" }]
      : metric === "ipca_pct"
      ? [{ value: sfc[0]?.meta_pct || 3.25, color: COLORS.emerald, label: `Meta ${fmt(sfc[0]?.meta_pct || 3.25, 2)}%`, dash: "3,3" }]
      : [];

    renderLegend("legend-e07-bc-traj", leg);
    renderLineChart("chart-e07-bc-traj", { labels, ySuffix: "%", yDec: 1, refLines, series });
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
  // 11. ABA 7 + SIDEBAR, MENU MOBILE, MODO CIDADÃO/APROFUNDADO E LINKS (?)
  // ========================================================================
  function initGlobalNavigation() {
    document.getElementById("meta-geracao").textContent =
      `Base embarcada gerada em ${DATA.meta.gerado_em_utc} (100% offline a partir de dados/processed/ e resultados auditados dos Estudos 01–07).`;

    document.getElementById("btn-dl-json").addEventListener("click", () => {
      downloadText("brasil_economia_dados_completos.json", JSON.stringify(DATA, null, 2), "application/json;charset=utf-8");
    });
    document.getElementById("btn-dl-brasil").addEventListener("click", () => document.getElementById("btn-csv-a1").click());
    document.getElementById("btn-dl-e05").addEventListener("click", () => document.getElementById("btn-csv-e05").click());
    document.getElementById("btn-dl-e06").addEventListener("click", () => document.getElementById("btn-csv-e06-ga").click());
    document.getElementById("btn-dl-e07").addEventListener("click", () => document.getElementById("btn-csv-e07-sc").click());
    document.getElementById("btn-dl-episodios").addEventListener("click", () => document.getElementById("btn-csv-a3").click());
    document.getElementById("btn-dl-tetos").addEventListener("click", () => document.getElementById("btn-csv-a4").click());

    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    function openDrawer() { sidebar.classList.add("open"); backdrop.classList.add("visible"); }
    function closeDrawer() { sidebar.classList.remove("open"); backdrop.classList.remove("visible"); }

    document.getElementById("btn-sidebar-open").addEventListener("click", openDrawer);
    document.getElementById("btn-sidebar-close").addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
    document.getElementById("btn-sb-topo").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      closeDrawer();
    });

    // Toggle Visão Cidadã <-> Modo Técnico
    function setReadingMode(mode) {
      document.querySelectorAll("#mode-toggle .mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      document.body.dataset.mode = mode;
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

    function switchTab(tabId) {
      document.querySelectorAll(".sidebar-nav .tab-btn").forEach((b) => {
        const on = b.dataset.tab === tabId;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
      closeDrawer();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.querySelectorAll(".sidebar-nav .tab-btn").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    document.querySelectorAll("[data-jump-tab]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.jumpTab)));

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
    // Deep-link via URL (?tab=tab-bc&q=Copom) para integração com o Portal BrasilConhece
    try {
      const params = new URLSearchParams(window.location.search);
      const qTab = params.get("tab");
      const qSearch = params.get("q");
      if (qTab && document.getElementById(qTab)) {
        switchTab(qTab);
        if (qTab === "tab-glossario" && qSearch) {
          glossCat = "Todos";
          glossQuery = qSearch;
          const inp = document.getElementById("gloss-search");
          if (inp) inp.value = qSearch;
          renderGlossario(qSearch);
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
    initAba4Estudo06();
    initAba5BancoCentral();
    initAba4Mundo();
    initAba5Tetos();
    initAba6Glossario();
    initGlobalNavigation();
  });
})(typeof window !== "undefined" ? window : globalThis);
