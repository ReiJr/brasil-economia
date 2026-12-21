import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchJsonComRetry, salvarRaw } from './util.mjs';

const QD_BASE = 'https://queridodiario.ok.org.br/api/gazettes';

/**
 * Consulta Diários Oficiais municipais via API pública do Querido Diário (Open Knowledge Brasil).
 * Não requer chave de API.
 */
export async function consultarQueridoDiario({
  codigoIbge,
  termoBusca,
  desde = '2024-01-01',
  tamanho = 10,
  dirRaw,
}) {
  const params = new URLSearchParams({
    territory_ids: String(codigoIbge),
    querystring: termoBusca,
    published_since: desde,
    size: String(tamanho),
    excerpt_size: '500',
  });

  const url = `${QD_BASE}?${params.toString()}`;
  const bruto = await fetchJsonComRetry(url);
  const slug = termoBusca.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 32);
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'querido_diario',
    nomeArquivo: `qd_${codigoIbge}_${slug}.json`,
    conteudo: bruto,
    fonteSistema: 'QUERIDO_DIARIO',
    fonteUrl: url,
  });

  const diarios = Array.isArray(bruto?.gazettes) ? bruto.gazettes : [];
  const documentos = diarios.flatMap((g, idx) => {
    const trechos = Array.isArray(g.excerpts) && g.excerpts.length > 0 ? g.excerpts : [''];
    return trechos.map((trecho, tIdx) => ({
      id: `QD-${codigoIbge}-${g.date || idx}-${tIdx}`,
      codigo_ibge: String(codigoIbge),
      tipo_documento: 'DIARIO_OFICIAL_MUNICIPAL',
      titulo: `Diário Oficial de ${g.territory_name || codigoIbge} (${g.date || 's/d'})`,
      data_publicacao: g.date || null,
      trecho_literal: String(trecho).trim(),
      pagina: g.edition ? `Edição ${g.edition}` : null,
      confianca_extracao: 1.0,
      revisado_por_humano: 0,
      fonte_sistema: 'QUERIDO_DIARIO',
      fonte_url: g.url || meta.fonte_url,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    }));
  });

  return { documentos, totalEncontrado: bruto?.total_gazettes ?? diarios.length, meta };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const ibge = process.argv[2] || '5107107';
  const termo = process.argv[3] || '17.194.877/0001-63';
  const dirRaw = path.resolve('transparencia/dados/raw');
  consultarQueridoDiario({ codigoIbge: ibge, termoBusca: termo, dirRaw })
    .then((res) => console.log(`Diários encontrados: ${res.totalEncontrado}`))
    .catch((err) => {
      console.error('Erro Querido Diário:', err.message);
      process.exit(1);
    });
}
