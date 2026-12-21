import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchJsonComRetry, salvarRaw } from './util.mjs';

const TRANSFEREGOV_BASE = 'https://api-publica.transferegov.gestao.gov.br/transferenciasespeciais';

/**
 * Consulta planos de ação das Transferências Especiais ("Emendas Pix") no Transferegov.br.
 * API pública sem necessidade de chave.
 */
export async function consultarPlanosEspeciaisTransferegov({
  ano = 2025,
  uf = 'MT',
  limite = 50,
  dirRaw,
}) {
  const params = new URLSearchParams({
    ano_plano_acao: `eq.${ano}`,
    uf_beneficiario_plano_acao: `eq.${uf}`,
    limit: String(limite),
  });

  const url = `${TRANSFEREGOV_BASE}/plano_acao_especial?${params.toString()}`;
  const bruto = await fetchJsonComRetry(url);
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'transferegov',
    nomeArquivo: `transferegov_planos_${uf}_${ano}.json`,
    conteudo: bruto,
    fonteSistema: 'TRANSFEREGOV',
    fonteUrl: url,
  });

  const lista = Array.isArray(bruto) ? bruto : [];
  return { planos: lista, meta };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const uf = process.argv[2] || 'MT';
  const ano = Number(process.argv[3] || 2025);
  const dirRaw = path.resolve('transparencia/dados/raw');

  consultarPlanosEspeciaisTransferegov({ ano, uf, dirRaw })
    .then((res) => {
      console.log(`Planos Transferegov (${uf}/${ano}): ${res.planos.length}`);
    })
    .catch((err) => {
      console.error('Erro ao consultar Transferegov:', err.message);
      process.exit(1);
    });
}
