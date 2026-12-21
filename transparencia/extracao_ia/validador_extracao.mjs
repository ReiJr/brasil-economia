import { exigirProvenienca, limparDigitos, validarCnpj } from '../conectores/util.mjs';

function normalizarEspacos(texto) {
  return String(texto ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Gate determinístico do Agente 2 (Indexação e Extração):
 * Valida se uma extração feita a partir de documento não-estruturado (PDF / Diário Oficial)
 * cumpre as regras anti-alucinação do PROTOCOLO_TRANSPARENCIA.md.
 */
export function validarExtracaoDocumento(extracao, textoOriginalDocumento) {
  const erros = [];

  if (!extracao || typeof extracao !== 'object') {
    return { valido: false, erros: ['Objeto de extração ausente ou inválido.'] };
  }

  try {
    exigirProvenienca(extracao, `extracao:${extracao.id || 'sem-id'}`);
  } catch (err) {
    erros.push(err.message);
  }

  if (!extracao.trecho_literal || String(extracao.trecho_literal).trim().length < 10) {
    erros.push('trecho_literal obrigatório com pelo menos 10 caracteres.');
  } else if (textoOriginalDocumento) {
    const originalNorm = normalizarEspacos(textoOriginalDocumento);
    const trechoNorm = normalizarEspacos(extracao.trecho_literal);
    if (!originalNorm.includes(trechoNorm)) {
      erros.push('trecho_literal não foi encontrado literalmente no documento original arquivado.');
    }
  }

  if (extracao.cnpj_relacionado) {
    const cnpj = limparDigitos(extracao.cnpj_relacionado);
    if (!validarCnpj(cnpj)) {
      erros.push(`cnpj_relacionado inválido: ${extracao.cnpj_relacionado}`);
    }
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
            cnpj_relacionado: extracao.cnpj_relacionado ? limparDigitos(extracao.cnpj_relacionado) : null,
            confianca_extracao: conf,
            revisado_por_humano: requerRevisaoHumana ? 0 : Number(extracao.revisado_por_humano ? 1 : 0),
          }
        : null,
  };
}
