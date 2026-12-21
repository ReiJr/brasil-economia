import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  fetchJsonComRetry,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

const BRASILAPI_BASE = 'https://brasilapi.com.br/api/cnpj/v1';

/**
 * Consulta um CNPJ na BrasilAPI (espelho aberto dos dados públicos da Receita Federal).
 * Não requer chave de API. Salva o JSON bruto em dados/raw/cnpj/.
 */
export async function consultarCnpjBrasilApi(cnpjEntrada, { dirRaw }) {
  const cnpj = limparDigitos(cnpjEntrada);
  if (!validarCnpj(cnpj)) {
    throw new Error(`CNPJ inválido: ${cnpjEntrada}`);
  }

  const url = `${BRASILAPI_BASE}/${cnpj}`;
  const bruto = await fetchJsonComRetry(url);
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'cnpj',
    nomeArquivo: `cnpj_${cnpj}.json`,
    conteudo: bruto,
    fonteSistema: 'BRASILAPI_RFB',
    fonteUrl: url,
  });

  const entidade = {
    cnpj,
    razao_social: bruto.razao_social || 'NÃO INFORMADO',
    nome_fantasia: bruto.nome_fantasia || null,
    cnae_principal_codigo: bruto.cnae_fiscal ? String(bruto.cnae_fiscal) : null,
    cnae_principal_descricao: bruto.cnae_fiscal_descricao || null,
    natureza_juridica: bruto.natureza_juridica || null,
    porte: bruto.porte || null,
    situacao_cadastral: bruto.descricao_situacao_cadastral || null,
    data_abertura: bruto.data_inicio_atividade || null,
    municipio: bruto.municipio || null,
    uf: bruto.uf || null,
    sancao_ceis_cnep: 0,
    fonte_sistema: meta.fonte_sistema,
    fonte_url: meta.fonte_url,
    coletado_em: meta.coletado_em,
    raw_sha256: meta.raw_sha256,
  };

  const socios = Array.isArray(bruto.qsa)
    ? bruto.qsa.map((socio) => ({
        cnpj,
        nome_socio: socio.nome_socio || 'NÃO INFORMADO',
        qualificacao: socio.qualificacao_socio || null,
        cpf_cnpj_mascarado: mascararCpfLgpd(socio.cnpj_cpf_do_socio),
        data_entrada: socio.data_entrada_sociedade || null,
        fonte_sistema: meta.fonte_sistema,
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      }))
    : [];

  return { entidade, socios, meta };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const cnpjArg = process.argv[2];
  if (!cnpjArg) {
    console.error('Uso: node transparencia/conectores/cnpj_qsa.mjs <CNPJ>');
    process.exit(1);
  }
  const dirRaw = path.resolve('transparencia/dados/raw');
  consultarCnpjBrasilApi(cnpjArg, { dirRaw })
    .then((res) => {
      console.log(JSON.stringify(res.entidade, null, 2));
      console.log(`Sócios QSA encontrados: ${res.socios.length}`);
    })
    .catch((err) => {
      console.error('Erro ao consultar BrasilAPI:', err.message);
      process.exit(1);
    });
}
