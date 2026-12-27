/**
 * Catálogo cidadão determinístico: "Para que serve cada comissão permanente"
 * (Câmara dos Deputados e Senado Federal) + papel das lideranças da Mesa Diretora.
 */

export const PAPEL_CARGO_MESA = {
  Presidente: 'Define o que entra ou fica fora da pauta do Plenário, conduz as sessões, representa a Casa e decide questões regimentais (e, na Câmara, também analisa pedidos de impeachment).',
  '1º Vice-Presidente': 'Substitui o Presidente nas ausências e coordena a elaboração de pareceres e distribuição de projetos para comissões.',
  '2º Vice-Presidente': 'Substitui o Presidente e o 1º Vice, além de coordenar relações institucionais e programas legislativos da Casa.',
  '1º Secretário': 'Atua como o "diretor administrativo" da Casa: supervisiona o orçamento interno, contratos, despesas e serviços administrativos.',
  '2º Secretário': 'Supervisiona estágios, passaportes diplomáticos, missões oficiais e ações de transparência institucional.',
  '3º Secretário': 'Cuida de licenças, justificativas de ausências, passagens e apoio parlamentar.',
  '4º Secretário': 'Responsável pela gestão de imóveis funcionais e auxílio-moradia dos parlamentares.',
};

export const CATALOGO_COMISSOES_INFO = {
  // === CÂMARA DOS DEPUTADOS ===
  CCJC: {
    para_que_serve: 'Avalia se os projetos respeitam a Constituição, as leis vigentes e a técnica legislativa. Quase todo projeto precisa passar por ela.',
    por_que_importa: 'É a comissão mais poderosa da Câmara: pode barrar uma PEC logo na largada ou aprovar projetos em caráter conclusivo sem ir ao Plenário.',
    tema_macro: 'Segurança Pública & Justiça',
  },
  CFT: {
    para_que_serve: 'Analisa impostos, sistema financeiro, bancos e verifica se os projetos têm dinheiro previsto no orçamento (adequação financeira e art. 113 ADCT).',
    por_que_serve_curto: 'Impostos, bancos e impacto no orçamento público.',
    por_que_importa: 'Controla o impacto fiscal das leis criadas na Câmara e analisa renúncias tributárias e reformas econômicas.',
    tema_macro: 'Economia, Impostos & Orçamento',
  },
  CSAUDE: {
    para_que_serve: 'Debate e vota projetos sobre o SUS, planos de saúde, medicamentos, hospitais, vacinas e vigilância sanitária (Anvisa).',
    por_que_importa: 'Define regras de acesso a tratamentos, piso de profissionais e políticas públicas de saúde em todo o país.',
    tema_macro: 'Saúde',
  },
  CE: {
    para_que_serve: 'Analisa leis sobre escolas, universidades, Fundeb, Enem, alfabetização, carreira de professores e ensino técnico.',
    por_que_importa: 'Moldam o financiamento e as metas da educação pública e privada (PNE) do Brasil.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CMADS: {
    para_que_serve: 'Trata de preservação ambiental, florestas, clima, licenciamento ambiental, recursos hídricos e sustentabilidade.',
    por_que_importa: 'É onde se debatem regras de proteção de biomas, saneamento e combate ao desmatamento.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CSPCCO: {
    para_que_serve: 'Discute segurança pública, polícias, sistema prisional, armas, combate ao crime organizado e proteção de fronteiras.',
    por_que_importa: 'Define endurecimento ou revisão de políticas policiais e verbas do Fundo Nacional de Segurança Pública.',
    tema_macro: 'Segurança Pública & Justiça',
  },
  CTRAB: {
    para_que_serve: 'Analisa regras da CLT, direitos trabalhistas, salário mínimo, trabalho por aplicativo, sindicatos e fiscalização do trabalho.',
    por_que_importa: 'Impacta diretamente jornada, férias, FGTS e novas formas de contratação.',
    tema_macro: 'Trabalho, Previdência & Assistência',
  },
  CPASF: {
    para_que_serve: 'Cuida de Previdência Social (INSS), aposentadorias, BPC, Bolsa Família, assistência social e políticas para a família.',
    por_que_importa: 'Afeta diretamente aposentados, pensionistas e programas de transferência de renda.',
    tema_macro: 'Trabalho, Previdência & Assistência',
  },
  CDC: {
    para_que_serve: 'Defende direitos nas relações de consumo: bancos, telefonia, companhias aéreas, planos de saúde, comércio eletrônico e Procons.',
    por_que_importa: 'Altera o Código de Defesa do Consumidor e combate cobranças abusivas no dia a dia.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CVT: {
    para_que_serve: 'Analisa Código de Trânsito (CNH, multas), rodovias, ferrovias, aeroportos, portos e transporte público.',
    por_que_importa: 'Define regras de trânsito e concessões de infraestrutura logística.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CAPADR: {
    para_que_serve: 'Trata de agricultura, pecuária, crédito rural (Plano Safra), reforma agrária, defesa agropecuária e abastecimento.',
    por_que_importa: 'Afeta diretamente a produção de alimentos, o agronegócio e a agricultura familiar.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CME: {
    para_que_serve: 'Analisa energia elétrica, petróleo, gás, combustíveis, mineração e transição energética.',
    por_que_importa: 'Influencia diretamente a conta de luz, o preço dos combustíveis e a regulação da Aneel e ANP.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CREDN: {
    para_que_serve: 'Examina acordos internacionais, diplomacia, comércio exterior, Forças Armadas e defesa nacional.',
    por_que_importa: 'Aprova tratados internacionais (como Mercosul-UE) e políticas estratégicas de soberania.',
    tema_macro: 'Relações Exteriores & Defesa',
  },
  CDHMIR: {
    para_que_serve: 'Acompanha direitos humanos, proteção a minorias, igualdade racial, população em situação de rua e combate a violações.',
    por_que_importa: 'Recebe denúncias, realiza diligências e propõe leis de proteção a grupos vulneráveis.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CFFC: {
    para_que_serve: 'Fiscaliza gastos do governo federal, analisa relatórios do TCU e pode propor auditorias e convocações sobre uso de verba pública.',
    por_que_importa: 'É o principal braço de controle e fiscalização financeira permanente dentro da Câmara.',
    tema_macro: 'Administração Pública & Política',
  },
  CCOM: {
    para_que_serve: 'Trata de internet, redes sociais, telecomunicações, radiodifusão (rádio/TV), imprensa e conectividade.',
    por_que_importa: 'Analisa outorgas de TV/rádio e regras do ambiente digital.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CCTI: {
    para_que_serve: 'Debate ciência, tecnologia, pesquisa, inovação, inteligência artificial e transformação digital.',
    por_que_importa: 'Define incentivos à pesquisa e regulação de novas tecnologias no país.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CINDRE: {
    para_que_serve: 'Foca em indústria, comércio, serviços, micro e pequenas empresas, empreendedorismo e ambiente de negócios.',
    por_que_importa: 'Analisa regras para abertura de empresas, crédito produtivo e competitividade industrial.',
    tema_macro: 'Economia, Impostos & Orçamento',
  },
  CDE: {
    para_que_serve: 'Discute política econômica, produtividade, concorrência, defesa da ordem econômica e desenvolvimento produtivo.',
    por_que_importa: 'Debate propostas estruturais sobre crescimento, emprego e regulação de mercados.',
    tema_macro: 'Economia, Impostos & Orçamento',
  },
  CDU: {
    para_que_serve: 'Cuida de habitação (Minha Casa Minha Vida), mobilidade urbana, saneamento básico e planejamento das cidades.',
    por_que_importa: 'Impacta diretamente moradia, transporte urbano e prevenção de desastres em cidades.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CMULHER: {
    para_que_serve: 'Analisa políticas públicas de proteção, igualdade salarial, saúde e combate à violência contra a mulher.',
    por_que_importa: 'Fortalece leis como a Maria da Penha e mecanismos de igualdade de gênero.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CIDOSO: {
    para_que_serve: 'Trata do Estatuto da Pessoa Idosa, prioridades em atendimento, proteção financeira e saúde da população 60+.',
    por_que_importa: 'Acompanha políticas para uma população brasileira em rápido envelhecimento.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CPD: {
    para_que_serve: 'Analisa acessibilidade, inclusão escolar/profissional e direitos das pessoas com deficiência.',
    por_que_importa: 'Fiscaliza a aplicação da Lei Brasileira de Inclusão (LBI).',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CCULT: {
    para_que_serve: 'Trata de políticas culturais, leis de incentivo, patrimônio histórico, cinema, livros e economia criativa.',
    por_que_importa: 'Define regras de fomento cultural e preservação da memória nacional.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CESPO: {
    para_que_serve: 'Analisa legislação esportiva, financiamento de atletas (Bolsa Atleta), clubes e infraestrutura esportiva.',
    por_que_importa: 'Regula o setor esportivo e o esporte educacional no Brasil.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CTUR: {
    para_que_serve: 'Discute políticas de fomento ao turismo, aviação regional, hotelaria e patrimônio turístico.',
    por_que_importa: 'Atua sobre um setor intensivo em geração de empregos locais.',
    tema_macro: 'Economia, Impostos & Orçamento',
  },
  CASP: {
    para_que_serve: 'Analisa organização do Estado, concursos públicos, carreiras de servidores, licitações e eficiência administrativa.',
    por_que_importa: 'Define como funcionam os serviços públicos federais e a contratação de pessoal.',
    tema_macro: 'Administração Pública & Política',
  },
  CLP: {
    para_que_serve: 'Recebe sugestões legislativas diretamente de associações, sindicatos e entidades da sociedade civil.',
    por_que_importa: 'É a porta formal de entrada da participação cidadã organizada na Câmara dos Deputados.',
    tema_macro: 'Administração Pública & Política',
  },
  CIND: {
    para_que_serve: 'Trata de políticas públicas, saúde, demarcação e direitos dos povos indígenas e Amazônia.',
    por_que_importa: 'Acompanha a proteção constitucional dos povos originários.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CA: {
    para_que_serve: 'Analisa políticas voltadas à região amazônica, povos originários e comunidades tradicionais.',
    por_que_importa: 'Foca no desenvolvimento sustentável e proteção social da Amazônia Legal.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CINTE: {
    para_que_serve: 'Discute redução de desigualdades regionais, fundos constitucionais (FNO, FNE, FCO) e defesa civil.',
    por_que_importa: 'Direciona políticas de infraestrutura hídrica e desenvolvimento do Norte, Nordeste e Centro-Oeste.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CDIR: {
    para_que_serve: 'Acompanha direitos de crianças, adolescentes, juventude e políticas de proteção integral (ECA).',
    por_que_importa: 'Atua na proteção de menores contra violência e no fortalecimento de conselhos tutelares.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },

  // === SENADO FEDERAL ===
  CCJ: {
    para_que_serve: 'Analisa a constitucionalidade de leis e PECs e realiza sabatinas de autoridades do Judiciário e do Ministério Público (como STF, STJ e PGR).',
    por_que_importa: 'É a comissão mais estratégica do Senado: decide se PECs avançam e sabatina nomes para as mais altas cortes do país.',
    tema_macro: 'Segurança Pública & Justiça',
  },
  CAE: {
    para_que_serve: 'Analisa política econômica, tributos, dívida pública, operações de crédito de estados/municípios e sabatina diretores e presidentes do Banco Central.',
    por_que_importa: 'Aprova empréstimos internacionais de estados e sabatina a cúpula da política monetária (BC).',
    tema_macro: 'Economia, Impostos & Orçamento',
  },
  CAS: {
    para_que_serve: 'Debate e vota leis de saúde (SUS), trabalho (CLT), previdência, assistência social e sabatina diretores da Anvisa e ANS.',
    por_que_importa: 'Reúne em um único colegiado as principais pautas sociais e trabalhistas do Senado.',
    tema_macro: 'Saúde',
  },
  CMA: {
    para_que_serve: 'Trata de meio ambiente, mudanças climáticas, conservação da biodiversidade, recursos hídricos e fiscalização ambiental.',
    por_que_importa: 'Avalia grandes projetos ambientais e acompanha metas climáticas internacionais do Brasil.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CSP: {
    para_que_serve: 'Analisa segurança pública, combate ao crime organizado, sistema penitenciário, polícias e defesa social.',
    por_que_importa: 'Debate mudanças penais e políticas de segurança integradas entre União e estados.',
    tema_macro: 'Segurança Pública & Justiça',
  },
  CRE: {
    para_que_serve: 'Examina tratados internacionais, política externa, defesa nacional e sabatina embaixadores brasileiros.',
    por_que_importa: 'Autoriza acordos comerciais/diplomáticos e aprova chefes de missões diplomáticas no exterior.',
    tema_macro: 'Relações Exteriores & Defesa',
  },
  CI: {
    para_que_serve: 'Cuida de transportes, energia, telecomunicações, mineração, obras públicas e sabatina diretores de agências reguladoras (Aneel, ANTT, Anatel, ANAC, ANP).',
    por_que_importa: 'Fiscaliza concessões e aprova os reguladores dos serviços essenciais de infraestrutura.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CRA: {
    para_que_serve: 'Analisa política agrícola, pecuária, seguro rural, regularização fundiária e desenvolvimento do campo.',
    por_que_importa: 'Debate normas que afetam a produção agropecuária e o abastecimento interno.',
    tema_macro: 'Meio Ambiente, Agro & Energia',
  },
  CCT: {
    para_que_serve: 'Trata de ciência, tecnologia, inovação, pesquisa, informática, inteligência artificial e telecomunicações.',
    por_que_importa: 'Conduz projetos sobre economia digital, regulação tecnológica e financiamento à ciência.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CDH: {
    para_que_serve: 'Analisa direitos humanos, minorias, cidadania e recebe as Ideias Legislativas cidadãs (SUGs com 20 mil apoios no e-Cidadania).',
    por_que_importa: 'É a comissão que transforma sugestões populares do portal e-Cidadania em projetos de lei oficiais.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
  CTFC: {
    para_que_serve: 'Cuida de transparência pública, fiscalização de contas do governo, licitações, defesa do consumidor e combate à corrupção.',
    por_que_importa: 'Monitora contratos federais, órgãos de controle e direitos dos consumidores.',
    tema_macro: 'Administração Pública & Política',
  },
  CDR: {
    para_que_serve: 'Debate desenvolvimento regional, turismo, redução de desigualdades entre estados e saneamento.',
    por_que_importa: 'Acompanha investimentos regionais e políticas para municípios fora dos grandes centros.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CEsp: {
    para_que_serve: 'Analisa políticas públicas de esporte, fomento esportivo, clubes, apostas esportivas e inclusão pelo esporte.',
    por_que_importa: 'Regulamenta o ecossistema esportivo nacional e o incentivo a atletas.',
    tema_macro: 'Educação, Ciência & Cultura',
  },
  CCDD: {
    para_que_serve: 'Analisa comunicação social, imprensa, radiodifusão, plataformas digitais, direito digital e proteção de dados (LGPD).',
    por_que_importa: 'Debate regras de internet, privacidade e outorgas de TV e rádio no Senado.',
    tema_macro: 'Infraestrutura, Transporte & Cidades',
  },
  CD: {
    para_que_serve: 'Analisa políticas de segurança pública, cidadania e proteção democrática no âmbito do Senado.',
    por_que_importa: 'Acompanha garantias constitucionais e instituições democráticas.',
    tema_macro: 'Direitos, Cidadania & Consumidor',
  },
};

export function obterInfoComissao(sigla, nome = '') {
  const s = String(sigla || '').trim();
  if (CATALOGO_COMISSOES_INFO[s]) return CATALOGO_COMISSOES_INFO[s];
  if (CATALOGO_COMISSOES_INFO[s.toUpperCase()]) return CATALOGO_COMISSOES_INFO[s.toUpperCase()];

  const n = String(nome || '').toLowerCase();
  if (n.includes('educação') || n.includes('cultura') || n.includes('esporte')) {
    return {
      para_que_serve: `Analisa projetos de lei, audiências públicas e fiscalização na área de ${nome || s}.`,
      por_que_importa: 'Pode aprovar projetos em caráter conclusivo/terminativo ou elaborar pareceres decisivos antes do Plenário.',
      tema_macro: 'Educação, Ciência & Cultura',
    };
  }
  if (n.includes('saúde') || n.includes('social')) {
    return {
      para_que_serve: `Analisa propostas legislativas e fiscaliza políticas públicas relacionadas a ${nome || s}.`,
      por_que_importa: 'Impacta diretamente serviços públicos essenciais e a execução de políticas sociais.',
      tema_macro: 'Saúde',
    };
  }
  if (n.includes('finanças') || n.includes('econôm') || n.includes('tribut') || n.includes('indústria')) {
    return {
      para_que_serve: `Debate propostas econômicas, tributárias e de desenvolvimento ligadas a ${nome || s}.`,
      por_que_importa: 'Influencia regras fiscais, crédito e o ambiente econômico do país.',
      tema_macro: 'Economia, Impostos & Orçamento',
    };
  }
  return {
    para_que_serve: `Comissão permanente responsável por analisar projetos de lei, realizar audiências públicas e fiscalizar políticas ligadas a ${nome || s}.`,
    por_que_importa: 'Nas comissões permanentes acontecem o debate técnico aprofundado, as emendas de relatoria e aprovações que podem dispensar o Plenário.',
    tema_macro: 'Administração Pública & Política',
  };
}

export function obterPapelCargoMesa(cargo = '') {
  const c = String(cargo || '').trim();
  if (PAPEL_CARGO_MESA[c]) return PAPEL_CARGO_MESA[c];
  const low = c.toLowerCase();
  if (low.includes('1º vice') || low.includes('primeiro vice')) return PAPEL_CARGO_MESA['1º Vice-Presidente'];
  if (low.includes('2º vice') || low.includes('segundo vice')) return PAPEL_CARGO_MESA['2º Vice-Presidente'];
  if (low.includes('presidente')) return PAPEL_CARGO_MESA.Presidente;
  if (low.includes('1º secret') || low.includes('primeiro secret')) return PAPEL_CARGO_MESA['1º Secretário'];
  if (low.includes('2º secret') || low.includes('segundo secret')) return PAPEL_CARGO_MESA['2º Secretário'];
  if (low.includes('3º secret') || low.includes('terceiro secret')) return PAPEL_CARGO_MESA['3º Secretário'];
  if (low.includes('4º secret') || low.includes('quarto secret')) return PAPEL_CARGO_MESA['4º Secretário'];
  return 'Integra a Mesa Diretora responsável pela condução administrativa e legislativa da Casa.';
}
