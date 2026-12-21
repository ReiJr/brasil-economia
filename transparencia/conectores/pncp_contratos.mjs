import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

const PNCP_BASE = 'https://pncp.gov.br/api/consulta/v1';

/**
 * Consulta contratos públicos no Portal Nacional de Contratações Públicas (PNCP).
 * API de consulta pública (sem autenticação).
 * Parâmetros oficiais suportados por /v1/contratos: dataInicial, dataFinal, cnpjOrgao, pagina, tamanhoPagina.
 */
export async function consultarContratosPncp({
  dataInicial,
  dataFinal,
  cnpjOrgao = null,
  cnpjFornecedor = null,
  ufEsperada = null,
  pagina = 1,
  tamanhoPagina = 50,
  dirRaw,
}) {
  const params = new URLSearchParams({
    dataInicial,
    dataFinal,
    pagina: String(pagina),
    tamanhoPagina: String(tamanhoPagina),
  });
  const cnpjOrgLimpo = cnpjOrgao ? limparDigitos(cnpjOrgao) : null;
  if (cnpjOrgLimpo && validarCnpj(cnpjOrgLimpo)) {
    params.set('cnpjOrgao', cnpjOrgLimpo);
  }

  const url = `${PNCP_BASE}/contratos?${params.toString()}`;
  const bruto = await fetchJsonComRetry(url);
  const tagOrg = cnpjOrgLimpo || 'geral';
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'pncp',
    nomeArquivo: `pncp_contratos_${tagOrg}_${dataInicial}_${dataFinal}_p${pagina}.json`,
    conteudo: bruto,
    fonteSistema: 'PNCP',
    fonteUrl: url,
  });

  const cnpjFiltro = cnpjFornecedor ? limparDigitos(cnpjFornecedor) : null;
  const itens = Array.isArray(bruto?.data) ? bruto.data : [];

  const contratos = itens
    .map((item) => {
      if (ufEsperada && item.unidadeOrgao?.ufSigla && item.unidadeOrgao.ufSigla !== ufEsperada) {
        return null;
      }
      const cnpjContratado = limparDigitos(item.niFornecedor);
      if (!validarCnpj(cnpjContratado)) return null;
      if (cnpjFiltro && cnpjContratado !== cnpjFiltro) return null;

      return {
        id: item.numeroControlePNCP || `PNCP-${cnpjContratado}-${item.anoContrato || ''}-${item.sequencialContrato || ''}`,
        numero_controle_pncp: item.numeroControlePNCP || null,
        codigo_ibge: String(item.unidadeOrgao?.codigoIbge || ''),
        orgao_contratante: item.orgaoEntidade?.razaoSocial || 'ÓRGÃO NÃO INFORMADO',
        cnpj_contratado: cnpjContratado,
        modalidade: item.tipoContrato?.nome || item.categoriaProcesso?.nome || null,
        objeto: item.objetoContrato || 'Objeto não informado no PNCP',
        valor_global: Number(item.valorGlobal ?? item.valorInicial ?? 0),
        data_assinatura: item.dataAssinatura || null,
        vigencia_inicio: item.dataVigenciaInicio || null,
        vigencia_fim: item.dataVigenciaFim || null,
        emenda_parlamentar_pncp: item.emendaParlamentar || null,
        fonte_sistema: meta.fonte_sistema,
        fonte_url: item.numeroControlePNCP
          ? `https://pncp.gov.br/app/contratos/${item.numeroControlePNCP}`
          : meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      };
    })
    .filter(Boolean);

  return { contratos, totalPagina: itens.length, meta };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const cnpjOrg = process.argv[2] || '46523171000104'; // Município de Osasco - SP
  const inicio = process.argv[3] || '20250101';
  const fim = process.argv[4] || '20251231';
  const dirRaw = path.resolve('transparencia/dados/raw');

  consultarContratosPncp({
    dataInicial: inicio,
    dataFinal: fim,
    cnpjOrgao: cnpjOrg,
    ufEsperada: 'SP',
    dirRaw,
  })
    .then((res) => {
      console.log(`Contratos PNCP retornados para cnpjOrgao ${cnpjOrg}: ${res.contratos.length}`);
    })
    .catch((err) => {
      console.error('Erro ao consultar PNCP:', err.message);
      process.exit(1);
    });
}
