import { exigirProvenienca } from '../conectores/util.mjs';

const TERMOS_PROIBIDOS_ACUSACAO = [
  /\bcorrupt[oa]s?\b/i,
  /\bfraudulent[oa]s?\b/i,
  /\bquadrilha\b/i,
  /\btraidor(es|a|as)?\b/i,
  /\bvendid[oa]s?\b/i,
  /\binimig[oa]s? do povo\b/i,
  /\bfarra\b/i,
  /\bsuperfaturad[oa]s?\b/i,
];

function normalizarEspacos(texto) {
  return String(texto ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function verificarLinguagemNeutra(texto) {
  const violacoes = [];
  const t = String(texto ?? '');
  for (const rx of TERMOS_PROIBIDOS_ACUSACAO) {
    const m = t.match(rx);
    if (m) violacoes.push(m[0]);
  }
  return violacoes;
}

/**
 * Gate determinístico do Agente 2 (Indexação Legislativa):
 * Valida se uma extração feita a partir de documento legislativo (parecer, ata, nota taquigráfica)
 * cumpre as regras anti-alucinação e anti-viés do PROTOCOLO_LEGISLATIVO.md.
 */
export function validarExtracaoLegislativa(extracao, textoOriginalDocumento) {
  const erros = [];

  if (!extracao || typeof extracao !== 'object') {
    return { valido: false, erros: ['Objeto de extração ausente ou inválido.'] };
  }

  try {
    exigirProvenienca(extracao, `extracao_leg:${extracao.id || 'sem-id'}`);
  } catch (err) {
    erros.push(err.message);
  }

  if (!extracao.trecho_literal || String(extracao.trecho_literal).trim().length < 12) {
    erros.push('trecho_literal obrigatório com pelo menos 12 caracteres.');
  } else if (textoOriginalDocumento) {
    const originalNorm = normalizarEspacos(textoOriginalDocumento);
    const trechoNorm = normalizarEspacos(extracao.trecho_literal);
    if (!originalNorm.includes(trechoNorm)) {
      erros.push('trecho_literal não encontrado literalmente no documento legislativo arquivado em raw/.');
    }
  }

  const violacoes = verificarLinguagemNeutra(`${extracao.titulo || ''} ${extracao.resumo_uma_frase || ''}`);
  if (violacoes.length > 0) {
    erros.push(`Linguagem acusatória/partidária proibida detectada: ${violacoes.join(', ')}`);
  }

  const conf = Number(extracao.confianca_extracao);
  if (Number.isNaN(conf) || conf < 0 || conf > 1) {
    erros.push('confianca_extracao deve estar entre 0 e 1.');
  }

  const requerRevisaoHumana = conf < 0.85 ? 1 : 0;

  return {
    valido: erros.length === 0,
    erros,
    requerRevisaoHumana,
    registroNormalizado:
      erros.length === 0
        ? {
            ...extracao,
            confianca_extracao: conf,
            revisado_por_humano: requerRevisaoHumana ? 0 : Number(extracao.revisado_por_humano ? 1 : 0),
          }
        : null,
  };
}

/**
 * Gate determinístico de consistência de placar para votações nominais.
 */
export function validarConsistenciaPlacar(votacao, votosIndividuais = []) {
  const erros = [];
  if (!votacao) return { valido: false, erros: ['Votação ausente.'] };

  if (votacao.tipo_votacao === 'nominal') {
    const somaPlacar =
      Number(votacao.placar_sim || 0) +
      Number(votacao.placar_nao || 0) +
      Number(votacao.placar_abstencao || 0) +
      Number(votacao.placar_obstrucao || 0) +
      Number(votacao.placar_outros || 0);

    if (votosIndividuais.length > 0 && somaPlacar !== votosIndividuais.length) {
      erros.push(
        `Divergência de placar em ${votacao.votacao_id}: soma=${somaPlacar}, votos_individuais=${votosIndividuais.length}`
      );
    }
  }

  return { valido: erros.length === 0, erros };
}
