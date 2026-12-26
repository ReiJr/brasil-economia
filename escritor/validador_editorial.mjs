/**
 * Gate Editorial Determinístico do Agente Escritor (MBC)
 * Garante:
 *  - Estrutura obrigatória em 4 blocos (Congresso, Economia, Emendas, Transparência/LAI)
 *  - Simetria econômica obrigatória (visão ortodoxa + visão heterodoxa)
 *  - Zero linguagem acusatória ou falsa causalidade (voto <-> emenda)
 *  - Proveniência completa com SHA-256
 *  - Conformidade LGPD (zero CPF completo)
 */

const PADROES_PROIBIDOS = [
  { nome: 'acusacao_corrupcao', regex: /\b(corrupt[oa]s?|propina|roubou|roubaram|ladr[aã]o|quadrilha|bandid[oa]s?|desvio criminoso)\b/i },
  { nome: 'rotulo_moral', regex: /\b(traidor(es)?|vendid[oa]s?|farra|inimig[oa] do povo|picareta)\b/i },
  { nome: 'falsa_causalidade_emenda', regex: /\b(toma l[aá] d[aá] c[aá]|compra de votos?|comprou votos?|votou\s+\w+\s+porque recebeu|em troca de emendas?)\b/i },
];

const PADROES_FINANCEIROS_PROIBIDOS = [
  { nome: 'recomendacao_ativo_irregular', regex: /\b(compre a[cç][oõ]es|invista em bitcoin|dica quente de a[cç][aã]o|garantia de lucro|enriquecer r[aá]pido|retorno garantido)\b/i },
];

const REGEX_CPF_COMPLETO = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;

export function validarBoletim(boletim) {
  const erros = [];

  if (!boletim || typeof boletim !== 'object') {
    return { valido: false, erros: ['Boletim ausente ou inválido'] };
  }

  for (const campo of ['id', 'titulo', 'subtitulo', 'status', 'origem_redacao', 'nota_nao_acusacao', 'resumo_whatsapp']) {
    if (!boletim[campo] || String(boletim[campo]).trim().length < 3) {
      erros.push(`Campo obrigatório ausente ou curto: ${campo}`);
    }
  }

  const statusValidos = new Set(['sintese_deterministica', 'rascunho_pendente_revisao', 'aprovado_publicacao']);
  if (!statusValidos.has(boletim.status)) {
    erros.push(`Status inválido: ${boletim.status}`);
  }

  if (boletim.origem_redacao === 'azure_ai_foundry' && boletim.status === 'sintese_deterministica') {
    erros.push('Boletim gerado por IA não pode usar status sintese_deterministica; deve nascer em rascunho_pendente_revisao.');
  }

  // Verificar 4 blocos obrigatórios
  const b = boletim.blocos || {};
  for (const chave of ['congresso', 'economia', 'emendas', 'transparencia_lai']) {
    if (!b[chave] || !b[chave].titulo || !b[chave].texto || String(b[chave].texto).trim().length < 20) {
      erros.push(`Bloco obrigatório incompleto: blocos.${chave}`);
    }
  }

  // Verificar simetria econômica (Steelmanning)
  if (!b.economia?.visao_ortodoxa || String(b.economia.visao_ortodoxa).trim().length < 20) {
    erros.push('Simetria econômica violada: visao_ortodoxa ausente ou insuficiente em blocos.economia');
  }
  if (!b.economia?.visao_heterodoxa || String(b.economia.visao_heterodoxa).trim().length < 20) {
    erros.push('Simetria econômica violada: visao_heterodoxa ausente ou insuficiente em blocos.economia');
  }

  // Verificar proveniência obrigatória
  if (!Array.isArray(boletim.fontes_oficiais) || boletim.fontes_oficiais.length < 3) {
    erros.push('Proveniência insuficiente: um boletim cross-pilar deve citar as 3 fontes oficiais base');
  } else {
    for (const f of boletim.fontes_oficiais) {
      if (!f.sistema || !f.url || !f.raw_sha256 || String(f.raw_sha256).length < 32) {
        erros.push(`Fonte oficial com proveniência incompleta: ${JSON.stringify(f)}`);
      }
    }
  }

  // Varrer todo o texto do boletim contra linguagem acusatória, falsa causalidade e LGPD
  const textoCompleto = JSON.stringify(boletim);
  if (REGEX_CPF_COMPLETO.test(textoCompleto)) {
    erros.push('Violação LGPD: possível CPF completo não mascarado detectado no boletim');
  }

  // Excluir o campo nota_nao_acusacao da varredura de termos proibidos apenas se mencionar explicitamente negação;
  // ainda assim varremos todos os blocos editoriais e resumo_whatsapp estritamente:
  const textoEditorial = JSON.stringify({
    titulo: boletim.titulo,
    subtitulo: boletim.subtitulo,
    blocos: boletim.blocos,
    resumo_whatsapp: boletim.resumo_whatsapp,
  });

  for (const regra of PADROES_PROIBIDOS) {
    const match = textoEditorial.match(regra.regex);
    if (match) {
      erros.push(`Linguagem bloqueada pelo Protocolo Editorial (${regra.nome}): "${match[0]}"`);
    }
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}

export function validarArtigo(artigo) {
  const erros = [];

  if (!artigo || typeof artigo !== 'object') {
    return { valido: false, erros: ['Artigo ausente ou inválido'] };
  }

  for (const campo of ['id', 'data', 'trilha', 'titulo', 'subtitulo', 'pergunta_reflexao', 'resumo_whatsapp', 'nota_editorial', 'status', 'origem_redacao']) {
    if (!artigo[campo] || String(artigo[campo]).trim().length < 3) {
      erros.push(`Campo obrigatório ausente ou curto no artigo: ${campo}`);
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(artigo.data || ''))) {
    erros.push(`Data do artigo deve estar em formato YYYY-MM-DD: ${artigo.data}`);
  }

  const trilhasValidas = new Set(['economia', 'protecao', 'cidadania', 'congresso', 'meio_ambiente', 'data_civica']);
  if (!trilhasValidas.has(artigo.trilha)) {
    erros.push(`Trilha inválida: ${artigo.trilha}`);
  }

  const statusValidos = new Set(['editorial_deterministico', 'editorial_ia_validado', 'rascunho_pendente_revisao', 'aprovado_publicacao']);
  if (!statusValidos.has(artigo.status)) {
    erros.push(`Status inválido no artigo: ${artigo.status}`);
  }

  if (!Array.isArray(artigo.secoes) || artigo.secoes.length < 2) {
    erros.push('Artigo deve conter ao menos 2 seções estruturadas');
  } else {
    for (const sec of artigo.secoes) {
      if (!sec.subtitulo || !Array.isArray(sec.paragrafos) || sec.paragrafos.length < 1) {
        erros.push('Cada seção do artigo deve conter subtitulo e ao menos 1 parágrafo');
      }
    }
  }

  if (!artigo.dica_cidada?.titulo || !Array.isArray(artigo.dica_cidada?.passos) || artigo.dica_cidada.passos.length < 2) {
    erros.push('Artigo deve incluir dica_cidada com título e ao menos 2 passos práticos');
  }

  // Simetria econômica obrigatória para artigos de economia ou congresso
  if (artigo.trilha === 'economia' || artigo.trilha === 'congresso') {
    if (!artigo.debate_economico?.visao_ortodoxa || String(artigo.debate_economico.visao_ortodoxa).trim().length < 20) {
      erros.push('Simetria econômica violada no artigo: visao_ortodoxa obrigatória para trilhas economia/congresso');
    }
    if (!artigo.debate_economico?.visao_heterodoxa || String(artigo.debate_economico.visao_heterodoxa).trim().length < 20) {
      erros.push('Simetria econômica violada no artigo: visao_heterodoxa obrigatória para trilhas economia/congresso');
    }
  }

  if (!Array.isArray(artigo.fontes_oficiais) || artigo.fontes_oficiais.length < 1) {
    erros.push('Artigo deve citar ao menos 1 fonte oficial com proveniência');
  } else {
    for (const f of artigo.fontes_oficiais) {
      if (!f.sistema || !f.url || !f.raw_sha256 || String(f.raw_sha256).length < 32) {
        erros.push(`Fonte oficial incompleta no artigo: ${JSON.stringify(f)}`);
      }
    }
  }

  // Validação dos blocos multimídia v2.0.0 (retrocompatível com artigos v1)
  if (artigo.grafico_principal) {
    const g = artigo.grafico_principal;
    if (!g.titulo || !g.fonte || !Array.isArray(g.dados) || g.dados.length < 2) {
      erros.push('grafico_principal inválido: exige titulo, fonte e pelo menos 2 pontos numéricos');
    } else {
      for (const pt of g.dados) {
        if (!pt.label || typeof pt.valor !== 'number' || !Number.isFinite(pt.valor)) {
          erros.push(`Ponto inválido em grafico_principal.dados: ${JSON.stringify(pt)}`);
        }
      }
    }
  }

  if (artigo.exemplo_pratico) {
    const ex = artigo.exemplo_pratico;
    if (!ex.titulo || !ex.cenario || !Array.isArray(ex.passos_calculo) || ex.passos_calculo.length < 2) {
      erros.push('exemplo_pratico inválido: exige titulo, cenario e ao menos 2 passos_calculo');
    }
  }

  if (artigo.infografico_fluxo) {
    const fl = artigo.infografico_fluxo;
    if (!fl.titulo || !Array.isArray(fl.etapas) || fl.etapas.length < 3) {
      erros.push('infografico_fluxo inválido: exige titulo e ao menos 3 etapas');
    }
  }

  if (artigo.roteiro_reels) {
    const rr = artigo.roteiro_reels;
    if (!Array.isArray(rr.cenas) || rr.cenas.length < 4) {
      erros.push('roteiro_reels inválido: exige ao menos 4 cenas cronometradas');
    } else {
      for (const cena of rr.cenas) {
        if (!cena.titulo_tela || !cena.narracao || String(cena.narracao).trim().length < 15) {
          erros.push(`Cena incompleta em roteiro_reels: ${cena.id || 'sem-id'}`);
        }
      }
    }
  }

  const textoCompleto = JSON.stringify(artigo);
  if (REGEX_CPF_COMPLETO.test(textoCompleto)) {
    erros.push('Violação LGPD: possível CPF completo detectado no artigo');
  }

  const textoEditorial = JSON.stringify({
    titulo: artigo.titulo,
    subtitulo: artigo.subtitulo,
    destaques_numericos: artigo.destaques_numericos,
    grafico_principal: artigo.grafico_principal,
    secoes: artigo.secoes,
    exemplo_pratico: artigo.exemplo_pratico,
    infografico_fluxo: artigo.infografico_fluxo,
    debate_economico: artigo.debate_economico,
    dica_cidada: artigo.dica_cidada,
    acoes_no_portal: artigo.acoes_no_portal,
    roteiro_reels: artigo.roteiro_reels,
    pergunta_reflexao: artigo.pergunta_reflexao,
    resumo_whatsapp: artigo.resumo_whatsapp,
  });

  for (const regra of [...PADROES_PROIBIDOS, ...PADROES_FINANCEIROS_PROIBIDOS]) {
    const match = textoEditorial.match(regra.regex);
    if (match) {
      erros.push(`Linguagem bloqueada pelo Protocolo Editorial (${regra.nome}): "${match[0]}"`);
    }
  }

  return {
    valido: erros.length === 0,
    erros,
  };
}
