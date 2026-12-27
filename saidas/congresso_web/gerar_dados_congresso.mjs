import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  CATALOGO_TEMAS_CIDADAOS,
  CATALOGO_TIPOS_PROPOSICAO,
  classificarTemasProposicao,
  explicarVotacaoCidada,
  obterInfoTipoProposicao,
} from '../../legislativo/conectores/classificador_temas.mjs';

const GLOSSARIO_LEGISLATIVO = [
  {
    termo: 'PL (Projeto de Lei Ordinária)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'Proposta para criar, alterar ou revogar uma lei comum. Precisa de maioria simples (mais votos Sim do que Não entre os presentes) na Câmara e no Senado, além de sanção presidencial.',
    importancia: 'É o instrumento mais frequente do Congresso para mudar regras do dia a dia (saúde, educação, consumo, trabalho, trânsito).',
  },
  {
    termo: 'PLP (Projeto de Lei Complementar)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'Projeto que regulamenta temas expressamente exigidos pela Constituição (como Reforma Tributária ou Arcabouço Fiscal). Exige maioria absoluta (257 votos na Câmara e 41 no Senado).',
    importancia: 'Tem quórum mais rígido que um PL comum porque trata de regras estruturais do Estado e das finanças públicas.',
  },
  {
    termo: 'PEC (Proposta de Emenda à Constituição)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'Proposta que altera o texto da Constituição Federal. Precisa ser aprovada em dois turnos na Câmara e dois no Senado, por 3/5 dos parlamentares (308 deputados e 49 senadores).',
    importancia: 'Muda as regras máximas do país (como teto de gastos, reforma tributária ou regras de emendas) e não passa por veto presidencial.',
  },
  {
    termo: 'MPV (Medida Provisória) e PLV (Projeto de Lei de Conversão)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'MPV é a norma editada pelo Presidente com força de lei imediata por até 120 dias. Quando o Congresso altera o texto da MPV para aprová-la, ela passa a se chamar PLV (Projeto de Lei de Conversão).',
    importancia: 'Muda regras imediatamente e precisa de aprovação da Câmara e do Senado dentro do prazo para não perder validade.',
  },
  {
    termo: 'Moção (Apoio, Repúdio ou Aplauso)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'Manifestação política formal de uma Casa ou comissão (ex.: moção de apoio, pesar, aplauso ou repúdio a um fato ou autoridade).',
    importancia: 'Não cria lei nem gera obrigação jurídica, mas registra oficialmente o posicionamento político dos parlamentares.',
  },
  {
    termo: 'PDL (Projeto de Decreto Legislativo)',
    categoria: 'Tipos de Proposição',
    o_que_e: 'Proposição usada para competências exclusivas do Congresso Nacional, como aprovar acordos internacionais ou sustar atos normativos do Poder Executivo.',
    importancia: 'Não depende de sanção presidencial: uma vez aprovado pelas duas Casas, é promulgado pelo presidente do Congresso.',
  },
  {
    termo: 'Substitutivo',
    categoria: 'Tramitação',
    o_que_e: 'Nova versão completa de um projeto redigida pelo relator em comissão ou plenário que substitui o texto inicial apresentado pelo autor.',
    importancia: 'Quando o placar diz "Aprovado o Substitutivo", significa que foi aprovado o texto principal reformulado pelo relator.',
  },
  {
    termo: 'Emenda de Plenário / Emenda do Senado',
    categoria: 'Tramitação',
    o_que_e: 'Sugestão de mudança pontual em um projeto. Emenda de Plenário é proposta na hora da votação; Emenda do Senado são alterações feitas pelos senadores que voltam para a Câmara decidir se aceita ou rejeita.',
    importancia: 'Ajuda a entender se os parlamentares aprovaram a lei inteira ou apenas aceitaram/rejeitaram ajustes específicos.',
  },
  {
    termo: 'Votação Nominal',
    categoria: 'Processo de Votação',
    o_que_e: 'Votação eletrônica em que o voto de cada deputado ou senador (Sim, Não, Abstenção ou Obstrução) fica registrado publicamente com nome, partido e estado.',
    importancia: 'Permite ao cidadão auditar exatamente como seu representante se posicionou em cada matéria.',
  },
  {
    termo: 'Votação Simbólica',
    categoria: 'Processo de Votação',
    o_que_e: 'Votação rápida sem registro eletrônico individual: quem é favorável permanece como está e apenas líderes manifestam eventuais votos contrários em ata.',
    importancia: 'Prevista no regimento para matérias com acordo de lideranças, mas reduz a visibilidade do voto individual de cada parlamentar.',
  },
  {
    termo: 'Regime de Urgência',
    categoria: 'Tramitação',
    o_que_e: 'Rito acelerado que dispensa prazos comuns e pode levar um projeto direto ao Plenário, muitas vezes com parecer oral do relator na hora da sessão.',
    importancia: 'Acelera decisões urgentes, mas diminui o tempo de leitura pública e análise prévia em comissões temáticas.',
  },
  {
    termo: 'Destaque (DVS) e "Mantido o texto"',
    categoria: 'Processo de Votação',
    o_que_e: 'Pedido de uma bancada para votar separadamente um trecho ou artigo após o texto-base. Quando o resultado aparece como "Mantido o texto", significa que a tentativa de retirar/alterar aquele trecho não passou e o texto original foi preservado.',
    importancia: 'Muitas mudanças decisivas no conteúdo final de uma lei acontecem na votação dos destaques.',
  },
  {
    termo: 'Obstrução',
    categoria: 'Processo de Votação',
    o_que_e: 'Instrumento regimental legítimo em que uma bancada orienta seus parlamentares a não registrarem voto ou atrasarem a sessão para tentar adiar a deliberação ou forçar negociação.',
    importancia: 'É diferente de ausência simples: sinaliza oposição ativa ao avanço da pauta naquela sessão.',
  },
  {
    termo: 'Orientação de Bancada',
    categoria: 'Processo de Votação',
    o_que_e: 'Recomendação pública de voto (Sim, Não, Obstrução ou Liberado) anunciada pelos líderes de cada partido, bloco, Governo e Oposição antes da votação.',
    importancia: 'Ajuda a entender qual era a posição oficial do partido e quando um parlamentar votou de forma independente.',
  },
  {
    termo: 'Art. 17 (Presidência da Sessão)',
    categoria: 'Processo de Votação',
    o_que_e: 'Registro aplicado ao deputado que está presidindo a sessão do Plenário da Câmara e, pelo Art. 17 do Regimento Interno, não vota (exceto em empate ou voto secreto/quórum qualificado).',
    importancia: 'Explica por que o presidente da sessão aparece sem voto Sim/Não no painel nominal.',
  },
  {
    termo: 'Art. 113 do ADCT (Estimativa de Impacto Fiscal)',
    categoria: 'Orçamento & Fiscal',
    o_que_e: 'Regra constitucional que determina que proposições legislativas que criem ou alterem despesa obrigatória ou renúncia de receita devem ser acompanhadas da estimativa do seu impacto orçamentário e financeiro.',
    importancia: 'Conecta diretamente o trabalho do Congresso ao equilíbrio fiscal e aos estudos de Economia do MBC.',
  },
  {
    termo: 'e-SIC / LAI no Congresso',
    categoria: 'Transparência',
    o_que_e: 'Canais oficiais da Câmara dos Deputados e do Senado Federal para qualquer cidadão solicitar documentos, pareceres, atas e dados abertos pela Lei nº 12.527/2011.',
    importancia: 'Permite transformar uma lacuna de transparência ativa em um pedido formal e auditável de dados públicos.',
  },
];

export function gerarDadosCongresso({
  caminhoDb = path.resolve('legislativo/dados/processed/congresso.sqlite'),
  caminhoSaida = path.resolve('saidas/congresso_web/dados_congresso.js'),
} = {}) {
  const db = new DatabaseSync(caminhoDb, { readOnly: true });

  const parlamentares = db.prepare(`
    SELECT
      p.parlamentar_id, p.casa, p.id_externo, p.nome, p.cargo, p.partido, p.uf,
      p.legislatura, p.email_oficial, p.url_perfil, p.em_exercicio, p.emendas_parlamentar_id,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256,
      COALESCE(c.qtd_emendas, 0) AS qtd_emendas,
      COALESCE(c.valor_alocado, 0) AS valor_alocado,
      COALESCE(c.valor_empenhado, 0) AS valor_empenhado,
      COALESCE(c.valor_pago, 0) AS valor_pago,
      COALESCE(c.qtd_municipios_atendidos, 0) AS qtd_municipios_atendidos,
      COALESCE(c.qtd_votacoes_nominais, 0) AS qtd_votacoes_nominais,
      c.taxa_alinhamento_partido_pct
    FROM parlamentares_leg p
    LEFT JOIN cruzamento_parlamentar_emendas c ON c.parlamentar_id = p.parlamentar_id
    ORDER BY COALESCE(c.qtd_votacoes_nominais, 0) DESC, COALESCE(c.valor_alocado, 0) DESC, p.nome ASC
  `).all();

  const propsMap = new Map();
  const proposicoes = db.prepare('SELECT * FROM proposicoes ORDER BY ano DESC, identificacao ASC').all();
  for (const pr of proposicoes) {
    const temasOficiais = JSON.parse(pr.temas_json || '[]');
    const tipoInfo = obterInfoTipoProposicao(pr.sigla_tipo, `${pr.identificacao} ${pr.ementa}`);
    const temasCidadaos = classificarTemasProposicao({
      ementa: pr.ementa,
      descricao: pr.ementa_detalhada || '',
      temasOficiais,
      siglaTipo: pr.sigla_tipo,
    });
    propsMap.set(pr.proposicao_id, {
      ...pr,
      temas: temasOficiais,
      temas_cidadaos: temasCidadaos,
      tipo_info: tipoInfo,
      links_economia: JSON.parse(pr.links_economia_json || '[]'),
    });
  }

  const resumosMap = new Map(
    db.prepare('SELECT * FROM resumos_cidadaos').all().map((r) => [r.proposicao_id, r])
  );

  const sessoes = db.prepare('SELECT * FROM sessoes_plenarias ORDER BY data_inicio DESC LIMIT 30').all();
  const pautaItens = db.prepare('SELECT * FROM pauta_itens ORDER BY sessao_id, ordem ASC').all();
  const pautaPorSessao = new Map();
  for (const it of pautaItens) {
    if (!pautaPorSessao.has(it.sessao_id)) pautaPorSessao.set(it.sessao_id, []);
    const prop = it.proposicao_id ? propsMap.get(it.proposicao_id) : null;
    pautaPorSessao.get(it.sessao_id).push({
      ...it,
      proposicao: prop
        ? {
            proposicao_id: prop.proposicao_id,
            identificacao: prop.identificacao,
            sigla_tipo: prop.sigla_tipo,
            tipo_info: prop.tipo_info,
            ementa: prop.ementa,
            temas: prop.temas,
            temas_cidadaos: prop.temas_cidadaos,
            tem_tema_fiscal: Boolean(prop.tem_tema_fiscal),
            links_economia: prop.links_economia,
            url_oficial: prop.url_oficial,
          }
        : null,
    });
  }

  const sessoesPauta = sessoes.map((s) => ({
    ...s,
    itens: pautaPorSessao.get(s.id) || [],
  }));

  const orientPorVot = new Map();
  for (const o of db.prepare('SELECT * FROM orientacoes_bancada ORDER BY bancada ASC').all()) {
    if (!orientPorVot.has(o.votacao_id)) orientPorVot.set(o.votacao_id, []);
    orientPorVot.get(o.votacao_id).push({
      bancada: o.bancada,
      orientacao: o.orientacao_normalizada,
      bruta: o.orientacao_bruta,
    });
  }

  const votosPorVot = new Map();
  const votosJoin = db.prepare(`
    SELECT
      vp.votacao_id, vp.parlamentar_id, vp.voto_bruto, vp.voto_normalizado,
      COALESCE(vp.partido_no_dia, p.partido) AS partido_no_dia,
      COALESCE(vp.uf_no_dia, p.uf) AS uf_no_dia,
      vp.alinhado_partido,
      p.nome AS parlamentar_nome, p.url_perfil, p.emendas_parlamentar_id
    FROM votos_parlamentares vp
    JOIN parlamentares_leg p ON p.parlamentar_id = vp.parlamentar_id
    ORDER BY COALESCE(vp.uf_no_dia, p.uf) ASC, COALESCE(vp.partido_no_dia, p.partido) ASC, p.nome ASC
  `).all();

  for (const vt of votosJoin) {
    if (!votosPorVot.has(vt.votacao_id)) votosPorVot.set(vt.votacao_id, []);
    votosPorVot.get(vt.votacao_id).push({
      pid: vt.parlamentar_id,
      nome: vt.parlamentar_nome,
      partido: vt.partido_no_dia || 'S/P',
      uf: vt.uf_no_dia || '',
      voto: vt.voto_normalizado,
      bruto: vt.voto_bruto,
      alinhado: vt.alinhado_partido,
      em_id: vt.emendas_parlamentar_id || null,
    });
  }

  const votacoesRaw = db.prepare('SELECT * FROM votacoes ORDER BY data_hora DESC').all();
  const contagemTemasMap = new Map();
  const contagemTiposMap = new Map();

  const votacoes = votacoesRaw.map((v) => {
    const prop = v.proposicao_id ? propsMap.get(v.proposicao_id) : null;
    const resCid = v.proposicao_id ? resumosMap.get(v.proposicao_id) : null;
    const temasCidadaos = prop
      ? prop.temas_cidadaos
      : classificarTemasProposicao({ descricao: v.descricao_oficial });
    const explicacaoCidada = explicarVotacaoCidada(v, prop);

    for (const tc of temasCidadaos) {
      if (!contagemTemasMap.has(tc.id)) {
        contagemTemasMap.set(tc.id, { ...tc, total_votacoes: 0 });
      }
      contagemTemasMap.get(tc.id).total_votacoes += 1;
    }

    const siglaTipo = explicacaoCidada.tipo_info.sigla;
    contagemTiposMap.set(siglaTipo, (contagemTiposMap.get(siglaTipo) || 0) + 1);

    return {
      ...v,
      temas_cidadaos: temasCidadaos,
      explicacao_cidada: explicacaoCidada,
      proposicao: prop
        ? {
            proposicao_id: prop.proposicao_id,
            identificacao: prop.identificacao,
            sigla_tipo: prop.sigla_tipo,
            tipo_info: prop.tipo_info,
            ementa: prop.ementa,
            situacao: prop.situacao,
            temas: prop.temas,
            temas_cidadaos: prop.temas_cidadaos,
            tem_tema_fiscal: Boolean(prop.tem_tema_fiscal),
            links_economia: prop.links_economia,
            url_oficial: prop.url_oficial,
            url_inteiro_teor: prop.url_inteiro_teor,
          }
        : null,
      resumo_cidadao: resCid
        ? {
            resumo_uma_frase: resCid.resumo_uma_frase,
            origem_resumo: resCid.origem_resumo,
            argumentos_pro: JSON.parse(resCid.argumentos_pro_json || '[]'),
            argumentos_contra: JSON.parse(resCid.argumentos_contra_json || '[]'),
          }
        : null,
      orientacoes: orientPorVot.get(v.votacao_id) || [],
      votos: votosPorVot.get(v.votacao_id) || [],
    };
  });

  const resumoTemas = [...contagemTemasMap.values()].sort((a, b) => b.total_votacoes - a.total_votacoes);

  const tiposGuia = ['PL', 'PLP', 'PEC', 'MPV', 'PLV', 'PDL', 'MOC', 'REQ', 'MSF'].map((sig) => ({
    ...CATALOGO_TIPOS_PROPOSICAO[sig],
    total_votacoes: contagemTiposMap.get(sig) || 0,
  }));

  const lacunas = db.prepare(`
    SELECT
      l.*,
      p.identificacao AS prop_ident,
      p.url_oficial AS prop_url,
      v.data_dia AS vot_data,
      v.descricao_oficial AS vot_desc,
      v.url_oficial AS vot_url
    FROM lacunas_legislativas l
    LEFT JOIN proposicoes p ON p.proposicao_id = l.proposicao_id
    LEFT JOIN votacoes v ON v.votacao_id = l.votacao_id
    ORDER BY CASE l.severidade WHEN 'lacuna_critica' THEN 1 WHEN 'atencao' THEN 2 ELSE 3 END, l.id ASC
  `).all();

  const minutasLai = db.prepare(`
    SELECT
      m.*,
      l.tipo_lacuna,
      l.casa
    FROM pedidos_lai_legislativo m
    JOIN lacunas_legislativas l ON l.id = m.lacuna_id
    ORDER BY m.id ASC
  `).all();

  const auditoriaBuscas = db.prepare('SELECT * FROM auditoria_buscas ORDER BY verificado_em DESC, id ASC').all();

  const liderancasMesa = db.prepare(`
    SELECT * FROM liderancas_mesa
    ORDER BY casa ASC, ordem_cargo ASC, nome ASC
  `).all();

  const comMembrosPorId = new Map();
  for (const m of db.prepare(`
    SELECT * FROM comissoes_membros
    ORDER BY eh_lideranca DESC,
      CASE WHEN lower(cargo_comissao) LIKE '%presidente%' THEN 1
           WHEN lower(cargo_comissao) LIKE '%vice%' THEN 2
           WHEN lower(cargo_comissao) LIKE '%titular%' THEN 3
           ELSE 4 END,
      nome ASC
  `).all()) {
    if (!comMembrosPorId.has(m.comissao_id)) comMembrosPorId.set(m.comissao_id, []);
    comMembrosPorId.get(m.comissao_id).push({
      pid: m.parlamentar_id,
      nome: m.nome,
      partido: m.partido || 'S/P',
      uf: m.uf || '',
      cargo: m.cargo_comissao,
      eh_lideranca: Boolean(m.eh_lideranca),
      url_perfil: m.url_perfil,
    });
  }

  const comAtivPorId = new Map();
  for (const a of db.prepare(`
    SELECT * FROM comissoes_atividades_2026
    ORDER BY data_dia DESC, tipo_atividade ASC
  `).all()) {
    if (!comAtivPorId.has(a.comissao_id)) comAtivPorId.set(a.comissao_id, []);
    comAtivPorId.get(a.comissao_id).push({
      id: a.id,
      data_dia: a.data_dia,
      tipo: a.tipo_atividade,
      titulo: a.titulo,
      proposicao_ident: a.proposicao_ident,
      descricao: a.descricao,
      resultado: a.resultado,
      url_oficial: a.url_oficial,
    });
  }

  const comissoes = db.prepare(`
    SELECT * FROM comissoes
    ORDER BY (votacoes_2026 + sessoes_2026) DESC, sigla ASC
  `).all().map((c) => ({
    ...c,
    membros: comMembrosPorId.get(c.comissao_id) || [],
    atividades_2026: comAtivPorId.get(c.comissao_id) || [],
  }));

  const datasVot = votacoes.map((v) => v.data_dia).filter(Boolean).sort();
  const balancoPath = path.resolve('legislativo/dados/processed/balanco_anual_2026.json');
  let balanco2026 = null;
  if (fs.existsSync(balancoPath)) {
    try {
      const bRaw = JSON.parse(fs.readFileSync(balancoPath, 'utf8'));
      const destaquesCamara = votacoes
        .filter((v) => v.casa === 'camara' && v.tipo_votacao === 'nominal')
        .sort((a, b) => (b.total_votos_nominais || 0) - (a.total_votos_nominais || 0))
        .slice(0, 6);
      const destaquesSenado = votacoes
        .filter((v) => v.casa === 'senado' && v.tipo_votacao === 'nominal' && v.eh_votacao_principal === 1)
        .sort((a, b) => (b.placar_sim + b.placar_nao) - (a.placar_sim + a.placar_nao))
        .slice(0, 6);
      const destaquesNominais = [...destaquesCamara, ...destaquesSenado].map((v) => ({
        votacao_id: v.votacao_id,
        casa: v.casa,
        data_dia: v.data_dia,
        identificacao: v.proposicao?.identificacao || v.descricao_oficial.slice(0, 70),
        ementa: v.proposicao?.ementa || v.descricao_oficial,
        sigla_tipo: v.explicacao_cidada?.tipo_info?.sigla || 'MAT',
        resultado_badge: v.explicacao_cidada?.resultado_badge || v.resultado_texto,
        resultado_tom: v.explicacao_cidada?.resultado_tom || 'neutro',
        placar_sim: v.placar_sim,
        placar_nao: v.placar_nao,
        placar_abstencao: v.placar_abstencao,
        placar_obstrucao: v.placar_obstrucao,
        total_votos_nominais: v.total_votos_nominais,
        temas: v.temas_cidadaos,
        url_oficial: v.proposicao?.url_oficial || v.url_oficial,
      }));
      const porTipo2026 = [...contagemTiposMap.entries()]
        .map(([sigla, total]) => ({
          sigla,
          nome: CATALOGO_TIPOS_PROPOSICAO[sigla]?.nome || `Matéria (${sigla})`,
          resumo_curto: CATALOGO_TIPOS_PROPOSICAO[sigla]?.resumo_curto || '',
          total,
        }))
        .sort((a, b) => b.total - a.total);
      balanco2026 = {
        ...bRaw,
        por_tema: resumoTemas,
        por_tipo: porTipo2026,
        destaques_nominais: destaquesNominais,
      };
    } catch {
      balanco2026 = null;
    }
  }

  const resumo = {
    total_parlamentares: parlamentares.length,
    total_deputados: parlamentares.filter((p) => p.casa === 'camara').length,
    total_senadores: parlamentares.filter((p) => p.casa === 'senado').length,
    total_sessoes: balanco2026?.totais_oficiais_ano?.sessoes_camara || sessoes.length,
    total_pauta_itens: pautaItens.length,
    total_proposicoes: proposicoes.length,
    total_votacoes: votacoes.length,
    total_votacoes_ano_2026: balanco2026?.totais_oficiais_ano?.votacoes_congresso_total || votacoes.length,
    total_votacoes_nominais: votacoes.filter((v) => v.tipo_votacao === 'nominal').length,
    total_votacoes_principais: votacoes.filter((v) => v.eh_votacao_principal === 1).length,
    total_votos_individuais: votosJoin.length,
    total_orientacoes: orientPorVot.size,
    total_lacunas: lacunas.length,
    total_minutas_lai: minutasLai.length,
    total_vinculados_emendas: parlamentares.filter((p) => Boolean(p.emendas_parlamentar_id)).length,
    total_com_emendas_ativas: parlamentares.filter((p) => Number(p.qtd_emendas || 0) > 0).length,
    total_temas_ativos: resumoTemas.length,
    total_liderancas_mesa: liderancasMesa.length,
    total_comissoes: comissoes.length,
    total_comissoes_camara: comissoes.filter((c) => c.casa === 'camara').length,
    total_comissoes_senado: comissoes.filter((c) => c.casa === 'senado').length,
    total_sessoes_comissoes_2026: comissoes.reduce((acc, c) => acc + Number(c.sessoes_2026 || 0), 0),
    total_votacoes_comissoes_2026: comissoes.reduce((acc, c) => acc + Number(c.votacoes_2026 || 0), 0),
    periodo_inicio: datasVot[0] || null,
    periodo_fim: datasVot[datasVot.length - 1] || null,
  };

  const payload = {
    meta: {
      gerado_em: new Date().toISOString(),
      protocolo: 'legislativo/PROTOCOLO_LEGISLATIVO.md',
      aviso_metodologico:
        'Ferramenta estritamente consultiva e apartidária (Movimento Brasil Conhece). Exibe dados oficiais da Câmara dos Deputados e do Senado Federal com proveniência rastreável e hashes SHA-256, sem atribuição de notas morais ou juízos partidários.',
    },
    resumo,
    balanco_2026: balanco2026,
    liderancas_mesa: liderancasMesa,
    comissoes,
    catalogo_tipos: tiposGuia,
    catalogo_temas: CATALOGO_TEMAS_CIDADAOS.map(({ id, label, cor, bg }) => ({ id, label, cor, bg })),
    resumo_temas: resumoTemas,
    sessoes_pauta: sessoesPauta,
    votacoes,
    proposicoes: [...propsMap.values()],
    parlamentares,
    lacunas,
    minutas_lai: minutasLai,
    auditoria_buscas: auditoriaBuscas,
    glossario: GLOSSARIO_LEGISLATIVO,
  };

  db.close();

  const jsonTxt = JSON.stringify(payload);
  if (/\b(NaN|Infinity)\b/.test(jsonTxt)) {
    throw new Error('Valor inválido (NaN/Infinity) detectado no bundle do Congresso.');
  }

  fs.mkdirSync(path.dirname(caminhoSaida), { recursive: true });
  const jsOut = `// Arquivo gerado automaticamente por saidas/congresso_web/gerar_dados_congresso.mjs\n// Nao editar manualmente.\nwindow.CONGRESSO_MBC_DATA = ${jsonTxt};\n`;
  fs.writeFileSync(caminhoSaida, jsOut, 'utf8');

  return {
    caminhoSaida,
    resumo,
    bytes: Buffer.byteLength(jsOut, 'utf8'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = gerarDadosCongresso();
  console.log('Bundle estático do Congresso gerado com sucesso:');
  console.log(JSON.stringify(res, null, 2));
}
