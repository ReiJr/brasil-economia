import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { carregarDotEnv, fetchJsonComRetry, limparDigitos, salvarRaw, validarCnpj } from './util.mjs';

const CGU_BASE = 'https://api.portaldatransparencia.gov.br/api-de-dados';

/**
 * Consulta emendas parlamentares na API do Portal da Transparência (CGU).
 * Requer variável de ambiente CGU_API_KEY (chave gratuita em portaldatransparencia.gov.br).
 */
export async function consultarEmendasCgu({ ano = 2025, pagina = 1, nomeAutor = null, dirRaw }) {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY;
  if (!apiKey) {
    return {
      ignorado: true,
      motivo: 'CGU_API_KEY não configurada (opcional; cadastre gratuitamente no Portal da Transparência).',
      emendas: [],
    };
  }

  const params = new URLSearchParams({ ano: String(ano), pagina: String(pagina) });
  if (nomeAutor) params.set('nomeAutor', nomeAutor);

  const url = `${CGU_BASE}/emendas?${params.toString()}`;
  const bruto = await fetchJsonComRetry(url, {
    headers: { 'chave-api-dados': apiKey },
  });

  const meta = salvarRaw({
    dirRaw,
    subpasta: 'cgu',
    nomeArquivo: `cgu_emendas_${ano}_p${pagina}.json`,
    conteudo: bruto,
    fonteSistema: 'CGU_TRANSPARENCIA',
    fonteUrl: url,
  });

  return { ignorado: false, emendas: Array.isArray(bruto) ? bruto : [], meta };
}

/**
 * Verifica se um CNPJ possui sanção vigente no CEIS (Cadastro de Empresas Inidôneas e Suspensas).
 */
export async function consultarSancaoCeis(cnpjEntrada, { dirRaw }) {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY;
  const cnpj = limparDigitos(cnpjEntrada);
  if (!validarCnpj(cnpj)) throw new Error(`CNPJ inválido: ${cnpjEntrada}`);

  if (!apiKey) {
    return {
      ignorado: true,
      cnpj,
      possuiSancao: null,
      motivo: 'CGU_API_KEY não configurada.',
    };
  }

  const url = `${CGU_BASE}/ceis?codigoSancionado=${cnpj}&pagina=1`;
  const bruto = await fetchJsonComRetry(url, {
    headers: { 'chave-api-dados': apiKey },
  });
  const lista = (Array.isArray(bruto) ? bruto : []).filter(
    (r) => limparDigitos(r?.sancionado?.codigoFormatado || r?.pessoa?.cnpjFormatado || '') === cnpj
  );
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'cgu',
    nomeArquivo: `cgu_ceis_${cnpj}.json`,
    conteudo: lista,
    fonteSistema: 'CGU_CEIS',
    fonteUrl: url,
  });

  return { ignorado: false, cnpj, possuiSancao: lista.length > 0, registros: lista, meta };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const dirRaw = path.resolve('transparencia/dados/raw');
  consultarEmendasCgu({ ano: Number(process.argv[2] || 2025), dirRaw })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('Erro CGU:', err.message);
      process.exit(1);
    });
}
