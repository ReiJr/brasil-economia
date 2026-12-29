/**
 * Gerador Determinístico de Subtópicos MPA (Multi-Page Architecture) — Portal MBC
 *
 * Transforma TODOS os subtópicos de Economia, Emendas, Congresso e Meio Ambiente em
 * páginas HTML dedicadas com URL limpa própria (espelhando o padrão de Propor Lei):
 *   - Economia (10 URLs): /economia/, /economia/brasil-em-numeros/, /economia/simulador/,
 *     /economia/fiscal-vs-juros/, /economia/produtividade/, /economia/banco-central/,
 *     /economia/brasil-vs-mundo/, /economia/decada-dos-tetos/, /economia/glossario/, /economia/fontes/
 *   - Emendas (6 URLs): /emendas/, /emendas/bancada/, /emendas/rastro/,
 *     /emendas/lai/, /emendas/cruzamentos/, /emendas/glossario/
 *   - Congresso (6 URLs): /congresso/, /congresso/votacoes/, /congresso/pauta/,
 *     /congresso/parlamentares/, /congresso/lai/, /congresso/glossario/
 *   - Meio Ambiente (5 URLs + 3 especiais): /meio_ambiente/, /meio_ambiente/escala-real/,
 *     /meio_ambiente/como-cobrar/, /meio_ambiente/congresso/, /meio_ambiente/glossario/
 *
 * Zero duplicação nos repositórios de origem (gerado em dist/mbc no build) e 100%
 * compatível com os validadores individuais e com deep-links antigos (?tab=...).
 */

import fs from 'node:fs';
import path from 'node:path';

const SITE_BASE = 'https://brasilconhece.com.br';

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const SUBTOPICOS_MPA_CONFIG = {
  economia: {
    pilarNome: 'Economia',
    ariaLabel: 'Seções de Economia Brasileira',
    panelClass: 'tab-panel',
    subtopicos: [
      {
        slug: '',
        tabId: 'tab-inicio',
        label: 'Resumo dos Temas',
        title: 'Economia Brasileira em Português Claro (1989–2036)',
        h1: 'Economia Brasileira em português claro',
        description: 'Panorama guiado da Economia Brasileira (1989–2036): 9 estudos auditados, Simulador 2027–2036, Banco Central, Dívida Pública e Glossário com 52 termos.',
        keywords: 'economia resumo temas visao geral simulador estudos brasil',
      },
      {
        slug: 'brasil-em-numeros',
        tabId: 'tab-brasil',
        label: 'Brasil em Números',
        title: 'Brasil em Números (1989–2026*): Os 5 Nós Estruturais da Economia',
        h1: 'Brasil em Números (1989–2026*): os 5 nós da economia',
        description: 'Séries oficiais de 1989 a 2026* (IBGE, BCB e Tesouro): PIB per capita, produtividade, juros reais, DBGG, obras federais (GND 4) e mercado de trabalho.',
        keywords: 'brasil em numeros pib produtividade fbkf gnd4 desocupacao 5 nos',
      },
      {
        slug: 'simulador',
        tabId: 'tab-simulador',
        label: 'Projeções 2027–2036',
        title: 'Projeções Econômicas 2027–2036 (Escolas vs. Âncora Empírica · Estudo 10)',
        h1: 'Projeções 2027–2036: compare as 2 escolas com a Âncora Empírica',
        description: 'Teste 9 planos econômicos até 2036 (incluindo Equipe Trabuco 2027) comparando projeções Ortodoxas, Heterodoxas e a Âncora Empírica de 27 anos de dados oficiais (5.000 sorteios).',
        keywords: 'projecoes simulador economico 2027 2036 cenarios trabuco ancora empirica estudo 10 ortodoxa heterodoxa',
      },
      {
        slug: 'fiscal-vs-juros',
        tabId: 'tab-juros',
        label: 'Fiscal vs. Juros',
        title: 'Fiscal vs. Juros: Dívida Bruta, Superávit Primário e Conta de Juros',
        h1: 'Fiscal vs. Juros: o que realmente faz a dívida subir?',
        description: 'Entenda a dinâmica entre resultado primário (RTN), taxa Selic real e dívida bruta (83,7% do PIB) com dados oficiais do Tesouro Nacional e do Banco Central.',
        keywords: 'fiscal juros divida publica dbgg primario selic nominal tesouro',
      },
      {
        slug: 'saidas-divida',
        tabId: 'tab-divida',
        label: 'Saídas da Dívida',
        title: 'Saídas para a Dívida/PIB sem Cortar a Selic (Estudo 11)',
        h1: 'Saídas para a Dívida/PIB sem cortar a Selic no grito',
        description: '9 alternativas auditadas com 114 regressões reais e 300.000 simulações sem viés sob juro externo alto (4,75%), com vídeo explicativo para Desktop (16:9) e Mobile (9:16).',
        keywords: 'saidas divida pib sem cortar selic fed alto residuo brasil lft dvr risco fiscal estudo 11 video',
      },
      {
        slug: 'responsabilidades-acoes',
        tabId: 'tab-responsabilidades',
        label: 'Responsabilidades & Ações',
        title: 'Responsabilidades & Ações: Quem Decide a Economia & Correlações dos 11 Estudos',
        h1: 'Responsabilidades & Ações: quem decide a política monetária e fiscal no Brasil',
        description: 'Revisão sem viés dos 11 estudos, matriz empírica de correlações (1996–2025) e mapa constitucional de quem decide juros, orçamento, renúncias e reformas (6 atores).',
        keywords: 'responsabilidades acoes quem decide politica monetaria fiscal banco central congresso executivo cmn judiciario correlacoes 11 estudos estudo 12',
      },
      {
        slug: 'produtividade',
        tabId: 'tab-estudo06',
        label: 'Produtividade & SM',
        title: 'Produtividade, Poupança, Investimento (FBKF) e Salário Mínimo',
        h1: 'Produtividade, Investimento e Salário Mínimo no Brasil',
        description: 'Estudo auditado sobre produtividade total dos fatores (PTF), taxa de investimento (FBKF), poupança e impacto do salário mínimo na renda do trabalhador.',
        keywords: 'produtividade salario minimo ptf fbkf poupanca industria renda',
      },
      {
        slug: 'banco-central',
        tabId: 'tab-bc',
        label: 'Banco Central',
        title: 'Banco Central (1989–2026): Copom, Selic, Inflação e Autonomia',
        h1: 'Banco Central (1989–2026): Copom, Selic e inflação',
        description: 'Radiografia apartidária de 37 anos do Banco Central do Brasil: decisões do Copom, juro real ex-post, spread bancário, reservas internacionais e metas de inflação.',
        keywords: 'banco central copom selic autonomia spread bancario inflacao ipca reservas',
      },
      {
        slug: 'brasil-vs-mundo',
        tabId: 'tab-mundo',
        label: 'Brasil vs. Mundo',
        title: 'Brasil vs. Mundo: Comparação Internacional (FMI, BIS e PWT 11.0)',
        h1: 'Brasil vs. Mundo: como estamos frente a outros países?',
        description: 'Compare Brasil, China, EUA, Chile, México e OCDE em juros reais, dívida, poupança, carga tributária e crescimento do PIB com dados do FMI, BIS e Banco Mundial.',
        keywords: 'brasil mundo comparacao internacional fmi bis china eua ocde',
      },
      {
        slug: 'decada-dos-tetos',
        tabId: 'tab-tetos',
        label: 'Década dos Tetos',
        title: 'Década dos Tetos Fiscais (EC 95 e Arcabouço Fiscal): Balanço Real',
        h1: 'Década dos Tetos Fiscais: EC 95, Arcabouço e execução real',
        description: 'Análise empírica de 10 anos de regras fiscais no Brasil: o que funcionou e o que travou entre a EC 95/2016, o Novo Arcabouço Fiscal e as exceções orçamentárias.',
        keywords: 'teto gastos ec 95 arcabouco fiscal regras fiscais orcamento uniao',
      },
      {
        slug: 'glossario',
        tabId: 'tab-glossario',
        label: 'Glossário (52)',
        title: 'Glossário Econômico sem Economês (52 Termos Oficiais)',
        h1: 'Glossário Econômico em português claro (52 termos)',
        description: 'Entenda 52 conceitos econômicos sem jargão: DBGG, Selic, IPCA, FBKF, Resultado Primário, Spread, PTF, Câmbio e Arcabouço Fiscal com exemplos do dia a dia.',
        keywords: 'glossario economia 52 termos dicionario economico sem economes',
      },
      {
        slug: 'fontes',
        tabId: 'tab-fontes',
        label: 'Fontes & Dados',
        title: 'Fontes Oficiais, Metodologia e Download de Dados Econômicos (CSV/JSON)',
        h1: 'Fontes Oficiais, Auditoria e Download Aberto (CSV/JSON)',
        description: 'Baixe todas as séries econômicas oficiais (IBGE, BCB SGS, Tesouro RTN, FMI, BIS e PWT 11.0) em CSV e JSON com hashes de auditoria e protocolo apartidário.',
        keywords: 'fontes dados abertos csv json ibge bcb tesouro auditoria metodologia',
      },
    ],
  },

  emendas: {
    pilarNome: 'Emendas',
    ariaLabel: 'Seções do Radar de Emendas',
    panelClass: 'panel',
    subtopicos: [
      {
        slug: '',
        tabId: 'tab-visao',
        label: 'Visão Geral & Emendas',
        title: 'Radar de Emendas Parlamentares das 27 UFs (2024–2026)',
        h1: 'Radar de Emendas em português claro',
        description: 'Acompanhe 2.205 emendas parlamentares federais nas 27 UFs (2024–2026): Emenda Pix, Finalidade, Bancada, SUS, fornecedores CNPJ, PNCP e minutas LAI.',
        keywords: 'radar emendas parlamentares visao geral pix 27 ufs transparencia',
      },
      {
        slug: 'bancada',
        tabId: 'tab-bancada',
        label: 'Bancada & Partidos',
        title: 'Bancada Estadual & Partidos no Radar de Emendas (27 UFs)',
        h1: 'Bancada & Partidos: quem destinou emendas por estado',
        description: 'Compare o volume alocado, empenhado e executado de emendas parlamentares por deputado, senador, partido e bancada estadual com proveniência oficial.',
        keywords: 'emendas bancada partidos deputados senadores autores ranking',
      },
      {
        slug: 'rastro',
        tabId: 'tab-detalhe',
        label: 'Rastro & Fornecedores',
        title: 'Rastro Financeiro & Fornecedores (CNPJ) de Emendas Parlamentares',
        h1: 'Rastro & Fornecedores: do empenho no SIAFI ao CNPJ',
        description: 'Inspecione o caminho completo de cada repasse de emenda parlamentar: plano de ação, conta bancária, pagamentos a fornecedores CNPJ e sócios na Receita Federal.',
        keywords: 'rastro fornecedores cnpj siafi pagamentos transferegov repasse',
      },
      {
        slug: 'lai',
        tabId: 'tab-lai',
        label: 'Lacunas & Minutas LAI',
        title: 'Lacunas de Transparência & Minutas Prontas da LAI (Emendas)',
        h1: 'Lacunas de Transparência & Minutas LAI prontas',
        description: 'Consulte sinais objetivos de lacunas de transparência em emendas (sem acusação) e copie minutas prontas da Lei de Acesso à Informação (LAI) para cobrar prefeituras e órgãos.',
        keywords: 'lacunas transparencia minutas lai lei acesso informacao cobrar emendas',
      },
      {
        slug: 'cruzamentos',
        tabId: 'tab-secretarias',
        label: 'Cruzamentos, PNCP & TCEs',
        title: 'Cruzamentos de Contratos PNCP, Secretarias & TCEs (Emendas)',
        h1: 'Cruzamentos oficiais: PNCP, Secretarias e TCEs',
        description: 'Veja cruzamentos automáticos entre emendas federais, contratos públicos no Portal Nacional de Contratações Públicas (PNCP), secretarias municipais e Tribunais de Contas.',
        keywords: 'cruzamentos pncp tce contratos licitacoes secretarias municipais',
      },
      {
        slug: 'glossario',
        tabId: 'tab-glossario',
        label: 'Glossário & Vídeo',
        title: 'Glossário de Emendas Parlamentares & Vídeo Explicativo',
        h1: 'Glossário de Emendas & Vídeo: entenda RP6, RP7 e Pix',
        description: 'Aprenda em linguagem simples o que é Emenda Pix, empenho, liquidação, pagamento, RP6, RP7, RP8 e como funcionam os anos orçamentários das emendas.',
        keywords: 'glossario emendas video explicativo emenda pix rp6 rp7 empenho',
      },
    ],
  },

  congresso: {
    pilarNome: 'Congresso',
    ariaLabel: 'Seções do Dia Legislativo Federal',
    panelClass: 'tab-panel',
    subtopicos: [
      {
        slug: '',
        tabId: 'tab-balanco',
        label: 'Balanço 2026',
        title: 'Congresso Nacional em Português Claro — Balanço Legislativo 2026',
        h1: 'Congresso Nacional em português claro',
        description: 'Retrospectiva oficial e apartidária do Congresso Nacional em 2026: ritmo mensal, temas mais votados, tipos de proposição (PL, PEC, MPV) e principais votações nominais.',
        keywords: 'congresso nacional balanco 2026 camara senado retrospectiva legislativa',
      },
      {
        slug: 'votacoes',
        tabId: 'tab-votacoes',
        label: 'Placar & Votações',
        title: 'Placar & Votações do Congresso Nacional (Câmara e Senado)',
        h1: 'Placar & Votações da Câmara e do Senado em português claro',
        description: 'Consulte todas as votações nominais e simbólicas auditadas da Câmara e do Senado: filtre por tema, casa, UF, partido, veja o placar oficial e o voto individual de cada parlamentar.',
        keywords: 'placar votacoes nominais simbolicas camara senado como votou pl pec mpv',
      },
      {
        slug: 'comissoes',
        tabId: 'tab-comissoes',
        label: 'Comissões & Lideranças',
        title: 'Comissões Parlamentares & Lideranças do Congresso Nacional (2026)',
        h1: 'Comissões & Lideranças: quem preside e o que foi votado em 2026',
        description: 'Descubra quem preside a Câmara, o Senado e cada comissão permanente hoje, para que serve cada comissão, seus membros e o que elas votaram em 2026.',
        keywords: 'comissoes parlamentares liderancas mesa diretora presidente camara senado ccj cae cas membros 2026',
      },
      {
        slug: 'pauta',
        tabId: 'tab-pauta',
        label: 'Pauta do Plenário',
        title: 'Pauta do Plenário da Câmara dos Deputados e do Senado Federal',
        h1: 'Pauta do Plenário: o que está na agenda do Congresso',
        description: 'Acompanhe as sessões deliberativas e itens de pauta oficiais do Plenário da Câmara e do Senado com acesso direto às fichas e pareceres legislativos.',
        keywords: 'pauta plenario sessoes camara senado agenda legislativa hoje',
      },
      {
        slug: 'parlamentares',
        tabId: 'tab-parlamentares',
        label: 'Parlamentares (Votos × Emendas)',
        title: 'Parlamentares no Congresso: Votos Nominais Cruzados com Emendas',
        h1: 'Parlamentares: votos nominais cruzados com Emendas',
        description: 'Pesquise deputados e senadores pelo cadastro canônico oficial: veja participação em votações nominais, alinhamento de bancada e acesso direto às suas emendas parlamentares.',
        keywords: 'parlamentares deputados senadores votos emendas perfil cruzado',
      },
      {
        slug: 'lai',
        tabId: 'tab-lai',
        label: 'Transparência & Minutas LAI',
        title: 'Transparência Legislativa & Minutas LAI para o Congresso Nacional',
        h1: 'Transparência Legislativa & Minutas LAI (Câmara e Senado)',
        description: 'Consulte sinais objetivos de transparência legislativa (como votações simbólicas sem registro nominal e pareceres de plenário) com minutas prontas da LAI.',
        keywords: 'transparencia legislativa minutas lai congresso votacao simbolica parecer',
      },
      {
        slug: 'glossario',
        tabId: 'tab-glossario',
        label: 'Glossário Legislativo',
        title: 'Glossário Legislativo: PL, PLP, PEC, MPV, PDL, Obstrução e Urgência',
        h1: 'Glossário Legislativo em português claro',
        description: 'Tradução direta do regimento do Congresso: entenda PL, PLP, PEC, Medida Provisória, requerimento de urgência, obstrução, destaque e votação simbólica.',
        keywords: 'glossario legislativo pl plp pec mpv pdl obstrucao urgencia regimento',
      },
    ],
  },

  meio_ambiente: {
    pilarNome: 'Meio Ambiente',
    ariaLabel: 'Seções do Pilar Meio Ambiente',
    panelClass: 'tab-panel',
    subtopicos: [
      {
        slug: '',
        tabId: 'tab-mitos',
        label: 'Mitos & Verdades',
        title: 'Meio Ambiente: Mitos, Verdades & Direito de Cobrar (Art. 225 CF/88)',
        h1: 'Meio Ambiente: mitos, verdades e quem realmente move a agulha',
        description: 'Mitos e Verdades sobre Meio Ambiente no Brasil com dados oficiais (ANA, SEEG, INPE, SINISA, IBAMA): compare ações individuais com grandes vetores empresariais e o dever do Estado.',
        keywords: 'meio ambiente mitos verdades agua clima lixo reciclagem ibama art 225',
      },
      {
        slug: 'escala-real',
        tabId: 'tab-escala',
        label: 'Escala Real (Gráficos)',
        title: 'Escala Real Ambiental: Gráficos Ação Individual × Empresas e Estado',
        h1: 'Escala Real: gráficos oficiais de água, clima, lixo e fiscalização',
        description: 'Gráficos comparativos oficiais (ANA, SEEG 12, INPE, SINISA e IBAMA) mostrando o peso real da irrigação, perdas na rede urbana, emissões, lixões e multas prescritas.',
        keywords: 'escala real graficos ambientais ana seeg inpe ibama indicadores csv',
      },
      {
        slug: 'como-cobrar',
        tabId: 'tab-cobrar',
        label: 'Como Cobrar & LAI',
        title: 'Como Cobrar Meio Ambiente na Prática & Minutas LAI (Art. 225 CF/88)',
        h1: 'Como Cobrar Meio Ambiente: canais oficiais e minutas LAI',
        description: 'Guia prático do direito constitucional ao meio ambiente equilibrado (Art. 225 CF/88): rotas de cobrança municipal, estadual e federal + minutas LAI copiáveis.',
        keywords: 'como cobrar meio ambiente minutas lai ministerio publico ibama prefeitura',
      },
      {
        slug: 'congresso',
        tabId: 'tab-congresso',
        label: 'Congresso & Ambiente',
        title: 'Pautas Ambientais no Congresso Nacional (Câmara e Senado)',
        h1: 'Congresso & Meio Ambiente: projetos e votações auditadas',
        description: 'Acompanhe as proposições e votações ambientais em tramitação na Câmara dos Deputados e no Senado Federal conectadas diretamente ao placar do Congresso MBC.',
        keywords: 'congresso meio ambiente pautas ambientais projetos lei votacoes camara senado',
      },
      {
        slug: 'glossario',
        tabId: 'tab-glossario',
        label: 'Glossário & Auditoria',
        title: 'Glossário Ambiental & Auditoria de Fontes Oficiais (SHA-256)',
        h1: 'Glossário Ambiental & Auditoria de Fontes (SHA-256)',
        description: 'Glossário sem tecniquês sobre saneamento, GEE, SEEG, SINISA, planos municipais de arborização e parecer integral do Agente 2 (Anti-Viés e Não-Acusação).',
        keywords: 'glossario ambiental auditoria sha256 seeg sinisa inpe ana fontes oficiais',
      },
    ],
  },
};

function renderTabsNavHtml(pilarCfg, activeSlug, isSubpage) {
  const linksHtml = pilarCfg.subtopicos
    .map((s) => {
      const ativo = s.slug === activeSlug;
      let href;
      if (isSubpage) {
        href = s.slug ? `../${s.slug}/index.html` : '../index.html';
      } else {
        href = s.slug ? `${s.slug}/index.html` : 'index.html';
      }
      const badge = s.badgeHtml || '';
      return `      <a class="tab-btn${ativo ? ' active' : ''}" href="${escHtml(href)}" data-tab="${escHtml(s.tabId)}"${ativo ? ' aria-current="page"' : ''}>${escHtml(s.label)}${badge}</a>`;
    })
    .join('\n');

  return `<nav class="tabs-bar" aria-label="${escHtml(pilarCfg.ariaLabel)}">\n    <div class="container tabs-inner">\n${linksHtml}\n    </div>\n  </nav>`;
}

function ajustarCaminhosRelativosSubpagina(html) {
  // Ajusta apenas src="...", href="..." e poster="..." locais (antes de injetar o shell global e o nav de abas)
  return html.replace(/(\b(?:src|href|poster)=)(["'])([^"'#][^"']*)\2/gi, (full, attr, quote, val) => {
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|\/)/i.test(val)) {
      return full;
    }
    if (val.startsWith('../')) {
      return `${attr}${quote}../${val}${quote}`;
    }
    if (val.startsWith('./')) {
      return `${attr}${quote}../${val.slice(2)}${quote}`;
    }
    return `${attr}${quote}../${val}${quote}`;
  });
}

function ativarPainelEstatico(html, panelClass, targetTabId) {
  // Remove 'active' de todos os painéis com id="tab-..." e ativa somente targetTabId
  const rePanel = new RegExp(
    `(<section\\b[^>]*\\bclass=["'][^"']*\\b${panelClass}\\b[^"']*["'][^>]*>)`,
    'gi'
  );
  return html.replace(rePanel, (tag) => {
    const idMatch = tag.match(/\bid=["']([^"']+)["']/i);
    if (!idMatch) return tag;
    const isTarget = idMatch[1] === targetTabId;
    return tag.replace(/\bclass=(["'])([^"']+)\1/i, (_m, q, cls) => {
      const parts = cls.split(/\s+/).filter((c) => c && c !== 'active');
      if (isTarget) parts.push('active');
      return `class=${q}${parts.join(' ')}${q}`;
    });
  });
}

function atualizarSeoHead(html, { pilarId, pilarNome, sub, isSubpage }) {
  const urlCanon = isSubpage
    ? `${SITE_BASE}/${pilarId}/${sub.slug}/`
    : `${SITE_BASE}/${pilarId}/index.html`;
  const fullTitle = `${sub.title} — Movimento Brasil Conhece (MBC)`;
  const desc = sub.description.slice(0, 160);

  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(fullTitle)}</title>`);

  if (/<meta\s+name=["']description["'][^>]*>/i.test(out)) {
    out = out.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${escHtml(desc)}" />`
    );
  } else {
    out = out.replace(
      '</head>',
      `  <meta name="description" content="${escHtml(desc)}" />\n</head>`
    );
  }

  const bcItems = [
    { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_BASE}/` },
    { '@type': 'ListItem', position: 2, name: pilarNome, item: `${SITE_BASE}/${pilarId}/index.html` },
  ];
  if (isSubpage) {
    bcItems.push({ '@type': 'ListItem', position: 3, name: sub.label, item: urlCanon });
  }
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: fullTitle,
        description: desc,
        url: urlCanon,
        inLanguage: 'pt-BR',
        isAccessibleForFree: true,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: bcItems,
      },
    ],
  });

  // Remover canonical/og antigos caso existam e inserir bloco limpo
  out = out
    .replace(/\s*<link\s+rel=["']canonical["'][^>]*>/gi, '')
    .replace(/\s*<meta\s+property=["']og:(?:title|description|url|type|site_name)["'][^>]*>/gi, '')
    .replace(/\s*<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');

  const seoBlock = [
    `  <link rel="canonical" href="${escHtml(urlCanon)}" />`,
    `  <meta property="og:site_name" content="Movimento Brasil Conhece (MBC)" />`,
    `  <meta property="og:type" content="website" />`,
    `  <meta property="og:title" content="${escHtml(fullTitle)}" />`,
    `  <meta property="og:description" content="${escHtml(desc)}" />`,
    `  <meta property="og:url" content="${escHtml(urlCanon)}" />`,
    `  <script type="application/ld+json">${jsonLd}</script>`,
  ].join('\n');

  out = out.replace('</head>', `${seoBlock}\n</head>`);

  if (isSubpage && sub.h1) {
    out = out.replace(/<h1>[\s\S]*?<\/h1>/i, `<h1>${escHtml(sub.h1)}</h1>`);
  }
  return out;
}

export function gerarSubtopicosMpa({ distDir, injetarShellMbc, geradoEm }) {
  const dataHoje = (geradoEm || new Date().toISOString()).slice(0, 10);
  const urlsSitemap = [];
  const searchItems = [];
  const porPilar = {};

  for (const [pilarId, cfg] of Object.entries(SUBTOPICOS_MPA_CONFIG)) {
    const pilarDir = path.join(distDir, pilarId);
    const rootHtmlPath = path.join(pilarDir, 'index.html');
    if (!fs.existsSync(rootHtmlPath)) continue;

    // Ler HTML base do pilar ANTES da injeção do shell global
    const baseHtml = fs.readFileSync(rootHtmlPath, 'utf8');
    let criadosPilar = 0;

    for (const sub of cfg.subtopicos) {
      const isSubpage = Boolean(sub.slug);
      let html = baseHtml;

      // 1. Se for subpágina, ajustar caminhos relativos dos assets locais do módulo (antes do nav e do shell)
      if (isSubpage) {
        html = ajustarCaminhosRelativosSubpagina(html);
      }

      // 2. Substituir <nav class="tabs-bar"> por links reais <a> com URLs limpas de subtópicos
      const navHtml = renderTabsNavHtml(cfg, sub.slug, isSubpage);
      html = html.replace(/<nav\s+class=["']tabs-bar["'][^>]*>[\s\S]*?<\/nav>/i, navHtml);

      // 3. Ativar a <section> correspondente já no HTML estático (0ms first-paint + SEO)
      html = ativarPainelEstatico(html, cfg.panelClass, sub.tabId);

      // 4. Atualizar SEO (<title>, description, canonical, og:*, JSON-LD, h1)
      html = atualizarSeoHead(html, { pilarId, pilarNome: cfg.pilarNome, sub, isSubpage });

      // 5. Injetar bootstrap MPA (window.MBC_INITIAL_TAB e window.MBC_SUBTOPIC_ROOT) antes do app.js
      const bootstrapTag = isSubpage
        ? `  <script>window.MBC_INITIAL_TAB=${JSON.stringify(sub.tabId)};window.MBC_SUBTOPIC_ROOT="../";</script>\n`
        : `  <script>window.MBC_INITIAL_TAB=${JSON.stringify(sub.tabId)};window.MBC_SUBTOPIC_ROOT="";</script>\n`;
      if (/<script\s+src=["'](?:\.\.\/)?app\.js["']>/i.test(html)) {
        html = html.replace(/(<script\s+src=["'](?:\.\.\/)?app\.js["']>)/i, `${bootstrapTag}  $1`);
      } else {
        html = html.replace('</body>', `${bootstrapTag}</body>`);
      }

      // 6. Gravar arquivo e injetar Design System Unificado + Barra Global MBC
      const outPath = isSubpage
        ? path.join(pilarDir, sub.slug, 'index.html')
        : rootHtmlPath;
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf8');
      injetarShellMbc(outPath, pilarId, isSubpage ? '../../' : '../');

      if (isSubpage) {
        criadosPilar += 1;
        const urlRel = `${pilarId}/${sub.slug}/index.html`;
        urlsSitemap.push({
          url: `${SITE_BASE}/${pilarId}/${sub.slug}/`,
          lastmod: dataHoje,
          changefreq: 'weekly',
          priority: '0.88',
        });
        searchItems.push({
          id: `mpa:${pilarId}:${sub.slug}`,
          tipo: 'subtopico',
          pilar: pilarId,
          titulo: `${cfg.pilarNome} · ${sub.label}`,
          subtitulo: sub.description,
          url: urlRel,
          keywords: `${pilarId} ${cfg.pilarNome.toLowerCase()} ${sub.slug} ${sub.keywords || ''}`,
        });
      }
    }

    porPilar[pilarId] = criadosPilar;
  }

  return {
    totalSubtopicosGerados: urlsSitemap.length,
    porPilar,
    urlsSitemap,
    searchItems,
  };
}
