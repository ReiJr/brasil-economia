import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { parseValorBrl } from './tcu_import.mjs';

const TCE_SP_BASE = 'https://transparencia.tce.sp.gov.br/api/json';

function normalizarSlug(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Carrega o catálogo oficial de municípios do TCE-SP (644 municípios paulistas).
 */
export async function listarMunicipiosTceSp({ dirRaw }) {
  const url = `${TCE_SP_BASE}/municipios`;
  const bruto = await fetchJsonComRetry(url, { timeoutMs: 20000, tentativas: 2 });
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'sp/tce_sp',
    nomeArquivo: 'tce_sp_municipios.json',
    conteudo: bruto,
    fonteSistema: 'TCE_SP',
    fonteUrl: url,
  });

  const lista = Array.isArray(bruto) ? bruto : [];
  const mapaPorNome = new Map();
  for (const m of lista) {
    const slug = m.municipio || m.slug || normalizarSlug(m.municipio_extenso);
    const extenso = m.municipio_extenso || m.nome || slug;
    mapaPorNome.set(normalizarSlug(extenso), { slug, extenso });
    mapaPorNome.set(normalizarSlug(slug), { slug, extenso });
  }
  return { lista, mapaPorNome, meta };
}

/**
 * Consulta despesas detalhadas de um município no TCE-SP (órgãos/secretarias, eventos
 * Empenhado/Liquidado/Pago, nº de empenho e fornecedores).
 */
export async function consultarDespesasTceSp({ slugMunicipio, ano, mes, dirRaw }) {
  const url = `${TCE_SP_BASE}/despesas/${encodeURIComponent(slugMunicipio)}/${ano}/${mes}`;
  const bruto = await fetchJsonComRetry(url, { timeoutMs: 25000, tentativas: 2 });
  const lista = Array.isArray(bruto) ? bruto : [];

  const meta = salvarRaw({
    dirRaw,
    subpasta: 'sp/tce_sp',
    nomeArquivo: `tce_sp_${slugMunicipio}_${ano}_${String(mes).padStart(2, '0')}.json`,
    conteudo: lista.slice(0, 500), // preserva amostra auditable sem inflar disco
    fonteSistema: 'TCE_SP',
    fonteUrl: url,
  });

  const porOrgao = new Map();
  const fornecedoresMap = new Map();

  for (const item of lista) {
    const orgao = String(item.orgao || 'Órgão Municipal não informado').trim();
    const evento = String(item.evento || 'Outro').trim();
    let valor = 0;
    try {
      valor = parseValorBrl(item.vl_despesa);
    } catch {
      valor = 0;
    }

    if (!porOrgao.has(orgao)) {
      porOrgao.set(orgao, {
        orgao,
        empenhado: 0,
        liquidado: 0,
        pago: 0,
        qtd_lancamentos: 0,
      });
    }
    const agg = porOrgao.get(orgao);
    agg.qtd_lancamentos += 1;
    const evLow = evento.toLowerCase();
    if (evLow.includes('empenh')) agg.empenhado += valor;
    else if (evLow.includes('liquid')) agg.liquidado += valor;
    else if (evLow.includes('pago')) agg.pago += valor;

    const idForn = String(item.id_fornecedor || '');
    const digitos = limparDigitos(idForn);
    if (idForn.toUpperCase().includes('CNPJ') && validarCnpj(digitos)) {
      const chave = `${orgao}|${digitos}`;
      if (!fornecedoresMap.has(chave)) {
        fornecedoresMap.set(chave, {
          orgao,
          cnpj: digitos,
          nome_fornecedor: String(item.nm_fornecedor || 'NÃO INFORMADO').trim(),
          total_pago: 0,
          total_empenhado: 0,
          ultimo_empenho: item.nr_empenho || null,
          ultima_data: item.dt_emissao_despesa || null,
        });
      }
      const f = fornecedoresMap.get(chave);
      if (evLow.includes('pago')) f.total_pago += valor;
      if (evLow.includes('empenh')) f.total_empenhado += valor;
    }
  }

  const resumoOrgaos = [...porOrgao.values()]
    .map((o) => ({
      ...o,
      empenhado: Math.round(o.empenhado * 100) / 100,
      liquidado: Math.round(o.liquidado * 100) / 100,
      pago: Math.round(o.pago * 100) / 100,
    }))
    .sort((a, b) => (b.pago || b.empenhado) - (a.pago || a.empenhado));

  const topFornecedores = [...fornecedoresMap.values()]
    .map((f) => ({
      ...f,
      total_pago: Math.round(f.total_pago * 100) / 100,
      total_empenhado: Math.round(f.total_empenhado * 100) / 100,
    }))
    .sort((a, b) => (b.total_pago || b.total_empenhado) - (a.total_pago || a.total_empenhado))
    .slice(0, 12);

  return {
    totalRegistros: lista.length,
    resumoOrgaos,
    topFornecedores,
    meta,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const slug = process.argv[2] || 'osasco';
  const ano = Number(process.argv[3] || 2025);
  const mes = Number(process.argv[4] || 10);
  const dirRaw = path.resolve('transparencia/dados/raw');
  consultarDespesasTceSp({ slugMunicipio: slug, ano, mes, dirRaw })
    .then((res) => {
      console.log(`TCE-SP ${slug} (${mes}/${ano}): ${res.totalRegistros} lançamentos, ${res.resumoOrgaos.length} órgãos`);
      console.log(JSON.stringify(res.resumoOrgaos.slice(0, 5), null, 2));
    })
    .catch((err) => {
      console.error('Erro TCE-SP:', err.message);
      process.exit(1);
    });
}
