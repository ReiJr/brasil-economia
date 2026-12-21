import { normTexto } from './util.mjs';

/**
 * Catálogo determinístico dos principais tipos de proposição no Congresso Nacional.
 */
export const CATALOGO_TIPOS_PROPOSICAO = {
  PL: {
    sigla: 'PL',
    nome: 'Projeto de Lei Ordinária',
    resumo_curto: 'Cria ou muda uma lei comum do dia a dia (saúde, educação, trânsito, consumo, segurança).',
    regra_aprovacao: 'Maioria simples (mais votos Sim do que Não entre os presentes) na Câmara e no Senado + sanção presidencial.',
    quorum_camara: 'Maioria simples (mín. 257 presentes)',
    quorum_senado: 'Maioria simples (mín. 41 presentes)',
  },
  PLP: {
    sigla: 'PLP',
    nome: 'Projeto de Lei Complementar',
    resumo_curto: 'Regulamenta temas estruturais exigidos pela Constituição (ex.: Reforma Tributária, Arcabouço Fiscal, Previdência).',
    regra_aprovacao: 'Maioria absoluta dos membros (mínimo de 257 votos na Câmara e 41 no Senado) + sanção presidencial.',
    quorum_camara: 'Maioria absoluta (mín. 257 votos Sim)',
    quorum_senado: 'Maioria absoluta (mín. 41 votos Sim)',
  },
  PEC: {
    sigla: 'PEC',
    nome: 'Proposta de Emenda à Constituição',
    resumo_curto: 'Altera diretamente o texto da Constituição Federal (regras máximas do país).',
    regra_aprovacao: '3/5 dos parlamentares em dois turnos na Câmara (308 votos) e dois no Senado (49 votos). Não passa por veto presidencial.',
    quorum_camara: '3/5 em 2 turnos (mín. 308 votos Sim)',
    quorum_senado: '3/5 em 2 turnos (mín. 49 votos Sim)',
  },
  MPV: {
    sigla: 'MPV',
    nome: 'Medida Provisória',
    resumo_curto: 'Norma editada pelo Presidente da República com efeito imediato. Perde validade se não for aprovada pelo Congresso em até 120 dias.',
    regra_aprovacao: 'Maioria simples na Câmara e no Senado dentro do prazo constitucional de 120 dias.',
    quorum_camara: 'Maioria simples',
    quorum_senado: 'Maioria simples',
  },
  PLV: {
    sigla: 'PLV',
    nome: 'Projeto de Lei de Conversão (de Medida Provisória)',
    resumo_curto: 'Texto final modificado pelo Congresso para transformar uma Medida Provisória (MPV) em lei permanente.',
    regra_aprovacao: 'Maioria simples na Câmara e no Senado + sanção presidencial.',
    quorum_camara: 'Maioria simples',
    quorum_senado: 'Maioria simples',
  },
  PDL: {
    sigla: 'PDL',
    nome: 'Projeto de Decreto Legislativo',
    resumo_curto: 'Atua em competências exclusivas do Congresso, como aprovar acordos internacionais ou sustar decretos do Executivo.',
    regra_aprovacao: 'Maioria simples na Câmara e no Senado. Promulgado pelo próprio Congresso (sem sanção presidencial).',
    quorum_camara: 'Maioria simples',
    quorum_senado: 'Maioria simples',
  },
  MOC: {
    sigla: 'MOC',
    nome: 'Moção (Apoio, Repúdio ou Aplauso)',
    resumo_curto: 'Manifestação política formal da Casa (aplauso, pesar, apoio ou repúdio). Não cria lei nem obrigação legal.',
    regra_aprovacao: 'Maioria simples em votação geralmente simbólica; tem caráter declaratório/político.',
    quorum_camara: 'Maioria simples',
    quorum_senado: 'Maioria simples',
  },
  REQ: {
    sigla: 'REQ',
    nome: 'Requerimento / Moção / Rito de Plenário',
    resumo_curto: 'Pedido procedimental para acelerar um projeto (urgência), retirar da pauta, votar destaque separado ou aprovar moção.',
    regra_aprovacao: 'Maioria simples (ou absoluta em urgência urgentíssima conforme o Regimento Interno).',
    quorum_camara: 'Maioria simples / regimental',
    quorum_senado: 'Maioria simples / regimental',
  },
  PRC: {
    sigla: 'PRC',
    nome: 'Projeto de Resolução da Câmara',
    resumo_curto: 'Altera regras internas, regimento ou estrutura administrativa da Câmara dos Deputados.',
    regra_aprovacao: 'Maioria simples ou absoluta conforme a matéria regimental, apenas na Câmara.',
    quorum_camara: 'Regimental (Câmara)',
    quorum_senado: 'Não se aplica',
  },
  PRS: {
    sigla: 'PRS',
    nome: 'Projeto de Resolução do Senado',
    resumo_curto: 'Define regras internas do Senado ou limites de dívida/operações financeiras de estados e municípios.',
    regra_aprovacao: 'Maioria simples ou absoluta conforme a Constituição, apenas no Senado.',
    quorum_camara: 'Não se aplica',
    quorum_senado: 'Regimental (Senado)',
  },
  MSF: {
    sigla: 'MSF',
    nome: 'Mensagem / Indicação de Autoridade (Senado)',
    resumo_curto: 'Apreciação pelo Senado de autoridade indicada pelo Presidente (tribunais, agências reguladoras, embaixadas, Banco Central).',
    regra_aprovacao: 'Maioria absoluta em votação secreta no Plenário do Senado (após sabatina em comissão).',
    quorum_camara: 'Não se aplica',
    quorum_senado: 'Maioria absoluta (mín. 41 votos Sim)',
  },
  OFS: {
    sigla: 'OFS',
    nome: 'Ofício / Indicação ao Senado',
    resumo_curto: 'Indicação ou comunicação oficial submetida à deliberação do Plenário do Senado Federal.',
    regra_aprovacao: 'Maioria absoluta ou simples conforme o rito constitucional.',
    quorum_camara: 'Não se aplica',
    quorum_senado: 'Conforme rito constitucional',
  },
};

export function obterInfoTipoProposicao(siglaBruta = '', descricao = '') {
  const s = String(siglaBruta || '').toUpperCase().trim();
  const d = normTexto(descricao);
  if (s && CATALOGO_TIPOS_PROPOSICAO[s]) return CATALOGO_TIPOS_PROPOSICAO[s];
  if (d.includes('mocao') || s === 'MOC' || s === 'RQS') {
    if (d.includes('mocao')) return CATALOGO_TIPOS_PROPOSICAO.MOC;
  }
  if (d.includes('projeto de lei de conversao')) return CATALOGO_TIPOS_PROPOSICAO.PLV;
  if (d.includes('projeto de lei complementar')) return CATALOGO_TIPOS_PROPOSICAO.PLP;
  if (d.includes('emenda a constituicao') || d.includes('pec ')) return CATALOGO_TIPOS_PROPOSICAO.PEC;
  if (d.includes('medida provisoria')) return CATALOGO_TIPOS_PROPOSICAO.MPV;
  if (d.includes('decreto legislativo')) return CATALOGO_TIPOS_PROPOSICAO.PDL;
  if (d.includes('projeto de lei')) return CATALOGO_TIPOS_PROPOSICAO.PL;
  if (d.includes('requerimento')) return CATALOGO_TIPOS_PROPOSICAO.REQ;
  return {
    sigla: s || 'MAT',
    nome: s ? `Matéria Legislativa (${s})` : 'Deliberação de Plenário',
    resumo_curto: 'Proposição ou ato deliberativo oficial registrado no Plenário do Congresso Nacional.',
    regra_aprovacao: 'Segue o quórum previsto na Constituição e no Regimento Interno da Casa.',
    quorum_camara: 'Regimental',
    quorum_senado: 'Regimental',
  };
}

/**
 * Classificador determinístico de macro-temas cidadãos (10 áreas).
 * Combina temas oficiais da Câmara/Senado + palavras-chave objetivas da ementa oficial.
 */
export const CATALOGO_TEMAS_CIDADAOS = [
  {
    id: 'economia_fiscal',
    label: 'Economia, Impostos & Orçamento',
    cor: '#b8790a',
    bg: '#fdf4df',
    keywords: [
      'tribut', 'imposto', 'impostos', 'orcament', 'fiscal', 'financas publicas', 'economia',
      'icms', 'ibs', 'cbs', 'isencao', 'renuncia', 'credito extraordinario', 'ldo', 'loa', 'ppa',
      'divida publica', 'banco central', 'juros', 'selic', 'tesouro', 'mercado financeiro',
      'emenda parlamentar', 'fundo nacional', 'receita federal', 'aduaneir', 'comercio exterior',
      'microempresa', 'simples nacional', 'cooperativa de credito',
    ],
  },
  {
    id: 'saude',
    label: 'Saúde',
    cor: '#0f766e',
    bg: '#e6f7f5',
    keywords: [
      'saude', 'sus', 'hospital', 'medicament', 'vacina', 'anvisa', 'medico', 'enfermagem',
      'plano de saude', 'doenca', 'cancer', 'oncolog', 'epidemia', 'farmacia', 'sanitaria',
      'autismo', 'transtorno', 'saude mental', 'ubs',
    ],
  },
  {
    id: 'educacao_ciencia',
    label: 'Educação, Ciência & Cultura',
    cor: '#4338ca',
    bg: '#eef2ff',
    keywords: [
      'educacao', 'ensino', 'escola', 'universidad', 'professor', 'estudante', 'fundeb', 'enem',
      'bolsa de estudo', 'ciencia', 'tecnologia', 'inovacao', 'pesquisa', 'cultura', 'esporte',
      'patrimonio historico', 'livro', 'alfabetizacao', 'creche', 'inteligencia artificial',
    ],
  },
  {
    id: 'seguranca_justica',
    label: 'Segurança Pública & Justiça',
    cor: '#991b1b',
    bg: '#fef2f2',
    keywords: [
      'seguranca publica', 'codigo penal', 'processo penal', 'crime', 'pena', 'policia',
      'delegacia', 'armas', 'presidio', 'juiz', 'tribunal', 'ministerio publico', 'judiciario',
      'justica', 'advocacia', 'stf', 'stj', 'cnj', 'cnmp', 'trafico', 'feminicidio', 'violencia',
      'guarda municipal', 'execucao penal', 'codigo civil', 'processo civil',
    ],
  },
  {
    id: 'trabalho_previdencia',
    label: 'Trabalho, Previdência & Assistência',
    cor: '#7c2d12',
    bg: '#fff7ed',
    keywords: [
      'trabalho', 'trabalhador', 'clt', 'salario', 'emprego', 'previdencia', 'aposentadoria',
      'inss', 'fgts', 'assistencia social', 'bolsa familia', 'bpc', 'idoso', 'aposentado',
      'seguro desemprego', 'servidor publico', 'carreira', 'sindicato', 'pensao',
    ],
  },
  {
    id: 'meio_ambiente_agro',
    label: 'Meio Ambiente, Agro & Energia',
    cor: '#15803d',
    bg: '#dcfce7',
    keywords: [
      'meio ambiente', 'ambiental', 'clima', 'climatic', 'floresta', 'amazonia', 'bioma',
      'desmatamento', 'sustentav', 'agropecuar', 'agricultura', 'rural', 'pecuaria', 'produtor rural',
      'energia', 'eletrica', 'petroleo', 'combustivel', 'biocombustivel', 'mineracao', 'agua', 'saneamento',
      'licenciamento ambiental', 'carbono',
    ],
  },
  {
    id: 'infraestrutura_cidades',
    label: 'Infraestrutura, Transporte & Cidades',
    cor: '#1d4ed8',
    bg: '#eff6ff',
    keywords: [
      'transporte', 'rodovia', 'ferrovia', 'aeroporto', 'aviacao', 'porto', 'transito', 'ctb',
      'mobilidade', 'habitacao', 'moradia', 'minha casa', 'urbano', 'cidade', 'municipio',
      'telecomunicacoes', 'internet', 'conectividade', 'infraestrutura', 'obras', 'concessao',
    ],
  },
  {
    id: 'direitos_consumidor',
    label: 'Direitos, Cidadania & Consumidor',
    cor: '#6d28d9',
    bg: '#f5f3ff',
    keywords: [
      'direitos humanos', 'consumidor', 'mulher', 'crianca', 'adolescente', 'eca', 'deficiencia',
      'pcd', 'acessibilidade', 'igualdade racial', 'indigena', 'quilombola', 'lgpd', 'dados pessoais',
      'cidadania', 'protecao de dados', 'familia', 'juventude', 'homenagem', 'dia nacional',
      'denominacao', 'patrono', 'titulo de capital nacional',
    ],
  },
  {
    id: 'administracao_politica',
    label: 'Administração Pública & Política',
    cor: '#334155',
    bg: '#f1f5f9',
    keywords: [
      'administracao publica', 'licitacao', 'contrato administrativo', 'eleitoral', 'eleicao',
      'partido politico', 'regimento interno', 'congresso nacional', 'senado federal',
      'camara dos deputados', 'transparencia', 'controle externo', 'tcu', 'agencia reguladora',
      'indicacao de autoridade', 'embaixador', 'diretor', 'conselheiro', 'ministro do',
      'sabatina', 'cargo', 'funcao comissionada',
    ],
  },
  {
    id: 'relacoes_exteriores_defesa',
    label: 'Relações Exteriores & Defesa',
    cor: '#0369a1',
    bg: '#e0f2fe',
    keywords: [
      'acordo internacional', 'tratado', 'convencao', 'mercosul', 'relacoes exteriores',
      'diplomat', 'embaixada', 'exterior', 'forca armada', 'forcas armadas', 'exercito',
      'marinha', 'aeronautica', 'defesa nacional', 'fronteira', 'cooperacao internacional',
    ],
  },
];

export function classificarTemasProposicao({ ementa = '', descricao = '', temasOficiais = [], siglaTipo = '' } = {}) {
  const texto = normTexto(`${ementa} ${descricao} ${Array.isArray(temasOficiais) ? temasOficiais.join(' ') : ''}`);
  const sigla = String(siglaTipo || '').toUpperCase().trim();

  const pontuados = [];
  for (const cat of CATALOGO_TEMAS_CIDADAOS) {
    let score = 0;
    for (const kw of cat.keywords) {
      if (texto.includes(kw)) score += kw.includes(' ') ? 3 : 2;
    }
    if (sigla === 'MSF' && cat.id === 'administracao_politica') score += 3;
    if (sigla === 'PDL' && texto.includes('acordo') && cat.id === 'relacoes_exteriores_defesa') score += 3;
    if (score > 0) {
      pontuados.push({ id: cat.id, label: cat.label, cor: cat.cor, bg: cat.bg, score });
    }
  }

  pontuados.sort((a, b) => b.score - a.score);
  if (pontuados.length > 0) {
    return pontuados.slice(0, 2).map(({ id, label, cor, bg }) => ({ id, label, cor, bg }));
  }

  return [
    {
      id: 'rito_outros',
      label: 'Rito Legislativo / Outros Temas',
      cor: '#475569',
      bg: '#eef3f0',
    },
  ];
}

/**
 * Explica em linguagem cidadã direta o que estava em votação e o que o placar/resultado significa.
 */
export function explicarVotacaoCidada(votacao, proposicao = null) {
  const desc = String(votacao.descricao_oficial || '');
  const dNorm = normTexto(desc);
  const tipoInfo = obterInfoTipoProposicao(proposicao?.sigla_tipo || '', `${proposicao?.identificacao || ''} ${desc}`);
  const propIdent = proposicao?.identificacao || 'a proposta principal';
  const situacaoAtual = proposicao?.situacao || null;
  const aprov = votacao.aprovacao;

  // 1. Qual etapa legislativa está sendo votada + efeito prático claro (o que FOI e o que NÃO foi rejeitado)
  let etapa = 'Texto principal (mérito)';
  let oQueVotaram = 'Votação sobre o conteúdo principal da proposta.';
  let efeitoPratico = '';
  let resultadoBadge = votacao.resultado_texto || 'Registrada';
  let resultadoTom = aprov === 1 ? 'aprovada' : aprov === 0 ? 'rejeitada' : 'neutro';

  if (dNorm.includes('mantido o texto')) {
    etapa = 'Destaque (Manutenção do texto-base)';
    oQueVotaram = 'Um partido pediu para retirar ou alterar um trecho específico da proposta (destaque).';
    efeitoPratico = `O texto principal de ${propIdent} foi mantido como estava — a tentativa de remover ou alterar esse trecho não passou.`;
    resultadoBadge = 'Texto-base mantido';
    resultadoTom = 'neutro';
  } else if (dNorm.includes('emendas de plenario') || dNorm.includes('emenda de plenario')) {
    etapa = 'Emendas de Plenário (sugestões de mudança)';
    oQueVotaram = 'Votação sobre sugestões pontuais de alteração apresentadas por parlamentares em plenário ao texto do relator.';
    if (aprov === 0) {
      efeitoPratico = `Atenção: o projeto principal (${propIdent}) NÃO foi rejeitado. Foram rejeitadas apenas as sugestões de mudança (Emendas de Plenário), preservando o texto do relator.`;
      resultadoBadge = 'Emenda rejeitada (texto mantido)';
      resultadoTom = 'neutro';
    } else if (aprov === 1) {
      efeitoPratico = `As sugestões de alteração (Emendas de Plenário) foram incorporadas ao texto de ${propIdent}.`;
      resultadoBadge = 'Emenda aprovada';
      resultadoTom = 'aprovada';
    }
  } else if (dNorm.includes('emenda do senado') || dNorm.includes('emendas do senado')) {
    etapa = 'Emenda do Senado (revisão entre Casas)';
    oQueVotaram = 'O projeto voltou do Senado com modificações pontuais. A Câmara decidiu se aceitava ou descartava essas alterações dos senadores.';
    if (aprov === 0) {
      const destinoTxt = situacaoAtual
        ? ` Situação atual oficial de ${propIdent}: ${situacaoAtual}.`
        : '';
      efeitoPratico = `Atenção: ${propIdent} NÃO foi rejeitada. Foi rejeitada apenas a alteração (emenda) feita pelo Senado Federal — com isso, prevaleceu a versão aprovada pela Câmara dos Deputados.${destinoTxt}`;
      resultadoBadge = 'Emenda do Senado rejeitada (texto da Câmara mantido)';
      resultadoTom = 'neutro';
    } else if (aprov === 1) {
      efeitoPratico = `A Câmara aceitou as alterações feitas pelo Senado em ${propIdent}, incorporando-as ao texto final.`;
      resultadoBadge = 'Emenda do Senado aprovada';
      resultadoTom = 'aprovada';
    }
  } else if (dNorm.includes('substitutivo')) {
    etapa = 'Substitutivo (Texto Principal do Relator)';
    oQueVotaram = 'Votação da nova versão completa da proposta redigida pelo relator (Substitutivo), que substitui o texto inicial.';
    if (aprov === 1) {
      efeitoPratico = `O texto principal (Substitutivo) de ${propIdent} foi aprovado nesta Casa.${situacaoAtual ? ` Situação atual: ${situacaoAtual}.` : ''}`;
      resultadoBadge = 'Texto principal aprovado';
      resultadoTom = 'aprovada';
    } else if (aprov === 0) {
      efeitoPratico = `O texto substitutivo proposto pelo relator para ${propIdent} foi rejeitado.`;
      resultadoBadge = 'Substitutivo rejeitado';
      resultadoTom = 'rejeitada';
    }
  } else if (dNorm.includes('requerimento de urgencia') || dNorm.includes('regime de urgencia')) {
    etapa = 'Requerimento de Urgência';
    oQueVotaram = 'Decisão sobre acelerar a tramitação da proposta para levá-la direto ao Plenário, pulando prazos comuns das comissões.';
    efeitoPratico = aprov === 1
      ? `Esta votação ainda não aprova a lei em si — apenas acelera a ida de ${propIdent} direto ao Plenário.`
      : `O pedido para acelerar a tramitação não passou; ${propIdent} segue o rito normal nas comissões.`;
    resultadoBadge = aprov === 1 ? 'Urgência aprovada' : aprov === 0 ? 'Urgência rejeitada' : 'Urgência registrada';
    resultadoTom = aprov === 1 ? 'aprovada' : 'neutro';
  } else if (dNorm.includes('destaque')) {
    etapa = 'Destaque de Trecho Específico';
    oQueVotaram = 'Votação separada de um artigo, frase ou emenda específica após a votação do texto-base.';
    efeitoPratico = aprov === 0
      ? `O destaque sobre trecho específico de ${propIdent} foi rejeitado (não derruba o projeto inteiro).`
      : `O destaque sobre trecho específico de ${propIdent} foi aprovado.`;
    resultadoBadge = aprov === 0 ? 'Destaque rejeitado' : aprov === 1 ? 'Destaque aprovado' : 'Destaque registrado';
    resultadoTom = aprov === 1 ? 'aprovada' : 'neutro';
  } else if (dNorm.includes('redacao final')) {
    etapa = 'Redação Final';
    oQueVotaram = 'Ajuste formal do texto já aprovado antes de seguir para a outra Casa ou sanção presidencial.';
    efeitoPratico = `Revisão técnica final do texto de ${propIdent}.${situacaoAtual ? ` Situação atual: ${situacaoAtual}.` : ''}`;
    resultadoBadge = aprov === 1 ? 'Redação final aprovada' : resultadoBadge;
  } else if (dNorm.includes('mocao')) {
    etapa = 'Moção (Manifestação Política)';
    oQueVotaram = 'Votação de manifestação formal (apoio, aplauso ou repúdio) — tem caráter político/declaratório e não cria lei obrigatória.';
    efeitoPratico = 'Ato declaratório sem força de lei obrigatória.';
  } else if (dNorm.includes('indicacao') || dNorm.includes('sabatina') || proposicao?.sigla_tipo === 'MSF') {
    etapa = 'Indicação de Autoridade (Sabatina)';
    oQueVotaram = 'Decisão do Senado sobre aprovar ou rejeitar um nome indicado para cargo público de alto escalão (tribunal, agência reguladora, embaixada ou Banco Central).';
    efeitoPratico = aprov === 1 ? 'Indicação aprovada pelo Plenário do Senado.' : aprov === 0 ? 'Indicação rejeitada pelo Plenário do Senado.' : '';
  } else if (dNorm.includes('retirada de pauta') || dNorm.includes('adiamento')) {
    etapa = 'Requerimento Procedimental';
    oQueVotaram = 'Pedido regimental para adiar a discussão ou retirar temporariamente o item da pauta do dia.';
    efeitoPratico = aprov === 0
      ? `O pedido para adiar/retirar da pauta foi rejeitado — a votação de ${propIdent} continuou na pauta.`
      : `A análise de ${propIdent} foi adiada ou retirada da pauta daquela sessão.`;
    resultadoBadge = aprov === 0 ? 'Adiamento rejeitado' : aprov === 1 ? 'Adiamento aprovado' : 'Requerimento registrado';
    resultadoTom = 'neutro';
  } else if (aprov === 1) {
    efeitoPratico = `A deliberação sobre ${propIdent} foi aprovada nesta Casa.${situacaoAtual ? ` Situação atual: ${situacaoAtual}.` : ''}`;
    resultadoBadge = 'Aprovada';
  } else if (aprov === 0) {
    efeitoPratico = `A deliberação registrada sobre ${propIdent} foi rejeitada.${situacaoAtual ? ` Situação atual: ${situacaoAtual}.` : ''}`;
    resultadoBadge = 'Rejeitada';
  }

  // 2. O que significa o placar / resultado?
  const sim = Number(votacao.placar_sim || 0);
  const nao = Number(votacao.placar_nao || 0);
  const abs = Number(votacao.placar_abstencao || 0);
  const obs = Number(votacao.placar_obstrucao || 0);
  const totalNom = Number(votacao.total_votos_nominais || 0);
  const validos = sim + nao;

  let significadoPlacar = '';
  if (votacao.tipo_votacao === 'nominal' || validos > 0) {
    const pctSim = validos > 0 ? ((sim / validos) * 100).toFixed(1).replace('.', ',') : '0,0';
    const pctNao = validos > 0 ? ((nao / validos) * 100).toFixed(1).replace('.', ',') : '0,0';
    const extras = [];
    if (abs > 0) extras.push(`${abs} abstenção(ões) (optou por não votar Sim nem Não)`);
    if (obs > 0) extras.push(`${obs} obstrução(ões) (tentativa regimental de adiar a votação)`);
    const extrasTxt = extras.length > 0 ? ` Além disso, houve ${extras.join(' e ')}.` : '';
    const quorumCasa = votacao.casa === 'senado' ? tipoInfo.quorum_senado : tipoInfo.quorum_camara;
    significadoPlacar =
      `Resultado: ${resultadoBadge}. Entre ${validos} votos válidos, ${sim} (${pctSim}%) votaram SIM (a favor) e ${nao} (${pctNao}%) votaram NÃO (contra), de um total de ${totalNom || validos} registros no painel.${extrasTxt} Regra para ${tipoInfo.sigla}: ${quorumCasa}.`;
  } else if (votacao.tipo_votacao === 'secreta') {
    significadoPlacar = `Resultado: ${resultadoBadge} em votação secreta (prevista na Constituição para sabatinas de autoridades; o placar total pode ser público, mas o voto individual é sigiloso).`;
  } else {
    significadoPlacar =
      `Resultado: ${resultadoBadge} por votação simbólica (sem painel eletrônico individual). Nesse rito, o presidente da sessão declara o resultado pelo acordo ou maioria visual das lideranças em plenário.`;
  }

  return {
    tipo_info: tipoInfo,
    etapa,
    o_que_votaram: oQueVotaram,
    efeito_pratico: efeitoPratico,
    situacao_atual: situacaoAtual,
    resultado_badge: resultadoBadge,
    resultado_tom: resultadoTom,
    significado_placar: significadoPlacar,
  };
}
