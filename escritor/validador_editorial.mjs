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
