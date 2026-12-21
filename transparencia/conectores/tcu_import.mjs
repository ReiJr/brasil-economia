import fs from 'node:fs';
import { limparDigitos, salvarRaw, validarCnpj } from './util.mjs';

/**
 * Converte valor monetário em formato brasileiro ("47.057,04") ou numérico para Number.
 */
export function parseValorBrl(valor) {
  if (typeof valor === 'number') return valor;
  const limpo = String(valor ?? '0')
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = Number(limpo);
  if (Number.isNaN(num)) {
    throw new Error(`Valor monetário inválido: ${valor}`);
  }
  return Math.round(num * 100) / 100;
}

/**
 * Parser CSV simples compatível com delimitador ';' ou ',' exportado do Power BI (Painel TCU).
 */
export function parseCsvTcu(conteudoCsv) {
  const linhas = conteudoCsv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (linhas.length < 2) return [];

  const delim = linhas[0].includes(';') ? ';' : ',';
  const dividir = (linha) => {
    const out = [];
    let atual = '';
    let aspas = false;
    for (let i = 0; i < linha.length; i += 1) {
      const ch = linha[i];
      if (ch === '"') {
        aspas = !aspas;
      } else if (ch === delim && !aspas) {
        out.push(atual.trim());
        atual = '';
      } else {
        atual += ch;
      }
    }
    out.push(atual.trim());
    return out;
  };

  const cabecalhos = dividir(linhas[0]).map((h) => h.toLowerCase());
  return linhas.slice(1).map((linha) => {
    const cols = dividir(linha);
    const obj = {};
    cabecalhos.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

/**
 * Importa arquivo CSV exportado do Painel das Transferências e Emendas (TCU),
 * valida CNPJs, arquiva em raw/ e devolve registros prontos para carga.
 */
export function importarPagamentosTcuCsv({ caminhoCsv, repasseId, fonteUrl, dirRaw }) {
  const texto = fs.readFileSync(caminhoCsv, 'utf8');
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'tcu',
    nomeArquivo: `tcu_pagamentos_${repasseId}.csv`,
    conteudo: texto,
    fonteSistema: 'TCU_PAINEL_CIDADO',
    fonteUrl,
  });

  const linhas = parseCsvTcu(texto);
  const pagamentos = [];
  const rejeitados = [];

  linhas.forEach((row, idx) => {
    const nome = row['beneficiário'] || row['beneficiario'] || row['nome'] || '';
    const docRaw = row['cpf/cnpj'] || row['cnpj'] || '';
    const valorRaw = row['total pago'] || row['valor_pago'] || row['valor'] || '0';
    const cnpj = limparDigitos(docRaw);

    if (!validarCnpj(cnpj)) {
      rejeitados.push({ linha: idx + 2, motivo: 'Documento não é CNPJ válido de 14 dígitos', docRaw });
      return;
    }

    pagamentos.push({
      id: `PG-${repasseId}-${cnpj}`,
      repasse_id: repasseId,
      cnpj_beneficiario: cnpj,
      nome_beneficiario_extrato: nome,
      valor_pago: parseValorBrl(valorRaw),
      data_referencia: row['data_referencia'] || meta.coletado_em.slice(0, 10),
      fonte_sistema: meta.fonte_sistema,
      fonte_url: meta.fonte_url,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    });
  });

  return { pagamentos, rejeitados, meta };
}
