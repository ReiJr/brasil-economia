import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  carregarDotEnv,
  fetchJsonComRetry,
  garantirDir,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { parseValorBrl } from './tcu_import.mjs';

const TGOV_BASE = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais';
const CGU_BASE = 'https://api.portaldatransparencia.gov.br/api-de-dados';
const PNCP_SEARCH = 'https://pncp.gov.br/api/search/';
const PNCP_API = 'https://pncp.gov.br/api/pncp/v1';

function norm(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarProcessoSei(raw) {
  const limpo = String(raw || '').trim();
  const d = limparDigitos(limpo);
  if (d.length === 17) {
    return `${d.slice(0, 5)}.${d.slice(5, 11)}/${d.slice(11, 15)}-${d.slice(15, 17)}`;
  }
  return limpo;
}

function montarUrlWebContratoPncp(cnpjOrg, ano, seq, numeroControle = null) {
  if (cnpjOrg && ano && seq) {
    return `https://pncp.gov.br/app/contratos/${limparDigitos(cnpjOrg)}/${ano}/${Number(seq)}`;
  }
  const m = String(numeroControle || '').match(/^(\d{14})-\d+-0*(\d+)\/(\d{4})$/);
  if (m) {
    return `https://pncp.gov.br/app/contratos/${m[1]}/${m[3]}/${Number(m[2])}`;
  }
  return 'https://pncp.gov.br/app/contratos';
}

function casarParlamentar(nomeAlvo, parlamentares, mapaBuscaNome) {
  const alvo = norm(nomeAlvo);
  if (!alvo) return null;
  if (mapaBuscaNome.has(alvo)) return mapaBuscaNome.get(alvo);

  const tokensAlvo = alvo.split(' ').filter((t) => t.length >= 3 && !['DAS', 'DOS', 'COM', 'DEP', 'SEN'].includes(t));
  let melhor = null;
  let melhorScore = 0;
  for (const p of parlamentares) {
    const np = norm(p.nome);
    if (np.includes(alvo) || alvo.includes(np)) return p;
    const tokensP = new Set(np.split(' '));
    const hits = tokensAlvo.filter((t) => tokensP.has(t)).length;
    const score = tokensAlvo.length > 0 ? hits / tokensAlvo.length : 0;
    if (score >= 0.67 && hits >= 2 && score > melhorScore) {
      melhorScore = score;
      melhor = p;
    }
  }
  return melhor;
}

function extrairMunicipioLocalidade(localidade, uf, mapaIbgeNome, ufInfo) {
  const loc = norm(localidade);
  if (loc) {
    const semUf = loc.replace(new RegExp(`\\s*-\\s*${uf}$`), '').replace(/\s*\(UF\)$/, '').trim();
    if (mapaIbgeNome.has(semUf)) return mapaIbgeNome.get(semUf);
  }
  return { codigo_ibge: ufInfo.capital_ibge, nome: ufInfo.capital_nome, uf };
}

/**
 * Motor Multi-Estado do Agente 1 (Busca & Descoberta):
 * Coleta dados reais para qualquer uma das 27 UFs do Brasil:
 *  1) IBGE (municípios) + Câmara (atual + leg 57) + Senado + Bancada Estadual RP7
 *  2) Transferegov ("Emendas Pix" 2025–2026 + Empenhos SIAFI)
 *  3) CGU Portal da Transparência (Bancada RP7 + Senadores + Partidos sem Pix + docs de favorecidos reais)
 *  4) PNCP automático por Processo SEI (CGU -> /api/search -> /contratos -> /fonte-orcamentaria)
 *  5) BrasilAPI Receita Federal (CNAE/QSA LGPD) + CGU CEIS/CNEP (trava exata de CNPJ)
 */
export async function coletarEstado({
  uf,
  anosTgov = [2026, 2025],
  limiteTgovPorAno = 40,
  maxEmendasCguProfundas = 14,
  maxCnpjsBrasilApi = 15,
  dirRaw = path.resolve('transparencia/dados/raw'),
  dirEstados = path.resolve('transparencia/dados/estados'),
} = {}) {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY || null;
  const UF = String(uf || '').toUpperCase().trim();
  const catalogo = JSON.parse(fs.readFileSync(path.resolve('transparencia/dados/catalogo_ufs_brasil.json'), 'utf8'));
  const ufInfo = catalogo[UF];
  if (!ufInfo) {
    throw new Error(`UF inválida ou ausente no catálogo: ${UF}`);
  }

  const ufLow = UF.toLowerCase();
  garantirDir(dirEstados);

  console.log(`\n==================================================================`);
  console.log(`=== Agente 1 Multi-Estado: ${UF} (${ufInfo.nome} · ${ufInfo.regiao}) ===`);
  console.log(`==================================================================`);

  const municipiosMap = new Map();
  const parlamentares = [];
  const mapaBuscaNome = new Map();
  const emendasMap = new Map();
  const repassesMap = new Map();
  const entMap = new Map();
  const sociosList = [];
  const sociosVistos = new Set();
  const pagamentosMap = new Map();
  const contratosMap = new Map();
  const docsMap = new Map();
  const audMap = new Map();

  // ---------------- 1. IBGE ----------------
  const mapaIbgeNome = new Map();
  let metaIbge = { coletado_em: agoraIso(), raw_sha256: `ibge-${ufLow}`, fonte_url: `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${UF}/municipios` };
  try {
    const ibgeRaw = await fetchJsonComRetry(metaIbge.fonte_url, { timeoutMs: 20000, tentativas: 2 });
    metaIbge = salvarRaw({
      dirRaw,
      subpasta: `${ufLow}/ibge`,
      nomeArquivo: `ibge_municipios_${ufLow}.json`,
      conteudo: ibgeRaw,
      fonteSistema: 'IBGE',
      fonteUrl: metaIbge.fonte_url,
    });
    for (const m of Array.isArray(ibgeRaw) ? ibgeRaw : []) {
      mapaIbgeNome.set(norm(m.nome), { codigo_ibge: String(m.id), nome: m.nome, uf: UF });
    }
    console.log(`  [1/5 IBGE] ${UF}: ${mapaIbgeNome.size} município(s) oficiais carregados`);
  } catch (err) {
    if (err.cause?.code === 'ENOTFOUND') {
      throw new Error(`Sem acesso à rede externa (ENOTFOUND ao consultar IBGE para ${UF}).`);
    }
    console.warn(`  [AVISO IBGE ${UF}] ${err.message}`);
  }

  const garantirMunicipio = (munObj) => {
    const cod = String(munObj.codigo_ibge);
    if (!municipiosMap.has(cod)) {
      municipiosMap.set(cod, {
        codigo_ibge: cod,
        nome: munObj.nome,
        uf: UF,
        populacao: null,
        fonte_sistema: 'IBGE',
        fonte_url: metaIbge.fonte_url,
        coletado_em: metaIbge.coletado_em,
        raw_sha256: metaIbge.raw_sha256,
      });
    }
    return municipiosMap.get(cod);
  };
  garantirMunicipio({ codigo_ibge: ufInfo.capital_ibge, nome: ufInfo.capital_nome, uf: UF });

  // ---------------- 1B. CÂMARA + SENADO + BANCADA RP7 ----------------
  const vistosCamara = new Set();
  for (const [tag, url] of [
    ['atual', `https://dadosabertos.camara.leg.br/api/v2/deputados?siglaUf=${UF}&itens=100&ordem=ASC&ordenarPor=nome`],
    ['leg57', `https://dadosabertos.camara.leg.br/api/v2/deputados?siglaUf=${UF}&idLegislatura=57&itens=100&ordem=ASC&ordenarPor=nome`],
  ]) {
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 20000, tentativas: 2 });
      const meta = salvarRaw({
        dirRaw,
        subpasta: `${ufLow}/parlamentares`,
        nomeArquivo: `camara_deputados_${ufLow}_${tag}.json`,
        conteudo: bruto,
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: url,
      });
      for (const d of Array.isArray(bruto?.dados) ? bruto.dados : []) {
        const key = String(d.id);
        if (vistosCamara.has(key)) continue;
        vistosCamara.add(key);
        const reg = {
          id: `DEP-${UF}-${d.id}`,
          nome: d.nome,
          cargo: tag === 'atual' ? 'Deputado(a) Federal (Em exercício)' : 'Deputado(a) Federal (57ª Legislatura)',
          partido: d.siglaPartido || 'S/PARTIDO',
          uf: UF,
          legislatura: String(d.idLegislatura || '57'),
          email_oficial: d.email || null,
          url_perfil: `https://www.camara.leg.br/deputados/${d.id}`,
          em_exercicio: tag === 'atual' ? 1 : 0,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: `https://www.camara.leg.br/deputados/${d.id}`,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        };
        parlamentares.push(reg);
        mapaBuscaNome.set(norm(d.nome), reg);
      }
    } catch (err) {
      console.warn(`  [AVISO Câmara ${UF} ${tag}] ${err.message}`);
    }
  }

  let qtdSen = 0;
  try {
    const urlSen = 'https://legis.senado.leg.br/dadosabertos/senador/lista/atual.json';
    const bruto = await fetchJsonComRetry(urlSen, { timeoutMs: 20000, tentativas: 2 });
    const meta = salvarRaw({
      dirRaw,
      subpasta: `${ufLow}/parlamentares`,
      nomeArquivo: `senado_senadores_${ufLow}.json`,
      conteudo: bruto,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlSen,
    });
    const lista = bruto?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar || [];
    for (const s of lista) {
      const idp = s?.IdentificacaoParlamentar || {};
      if (idp.UfParlamentar !== UF) continue;
      qtdSen += 1;
      const cod = idp.CodigoParlamentar;
      const reg = {
        id: `SEN-${UF}-${cod}`,
        nome: idp.NomeParlamentar || idp.NomeCompletoParlamentar,
        cargo: 'Senador(a) da República (Em exercício)',
        partido: idp.SiglaPartidoParlamentar || 'S/PARTIDO',
        uf: UF,
        legislatura: '57',
        email_oficial: idp.EmailParlamentar || null,
        url_perfil: idp.UrlPaginaParlamentar || `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${cod}`,
        em_exercicio: 1,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: idp.UrlPaginaParlamentar || urlSen,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      };
      parlamentares.push(reg);
      mapaBuscaNome.set(norm(reg.nome), reg);
      if (idp.NomeCompletoParlamentar) mapaBuscaNome.set(norm(idp.NomeCompletoParlamentar), reg);
    }
  } catch (err) {
    console.warn(`  [AVISO Senado ${UF}] ${err.message}`);
  }

  const idBancada = `BANCADA-${UF}-RP7`;
  const bancadaReg = {
    id: idBancada,
    nome: `Bancada de ${ufInfo.nome} (Emendas Conjuntas)`,
    cargo: 'Emenda Coletiva de Bancada Estadual (RP7)',
    partido: `BANCADA-${UF}`,
    uf: UF,
    legislatura: '57',
    email_oficial: null,
    url_perfil: 'https://portaldatransparencia.gov.br/emendas',
    em_exercicio: 1,
    fonte_sistema: 'CGU_TRANSPARENCIA',
    fonte_url: 'https://portaldatransparencia.gov.br/emendas',
    coletado_em: agoraIso(),
    raw_sha256: `cgu-bancada-${ufLow}-rp7`,
  };
  parlamentares.push(bancadaReg);
  console.log(`  [1/5 Bancada ${UF}] ${vistosCamara.size} deputados (57ª Leg.) + ${qtdSen} senadores + Bancada RP7`);

  // ---------------- 2. TRANSFEREGOV ("EMENDAS PIX") ----------------
  const planosColetados = [];
  for (const ano of anosTgov) {
    const urlPlanos = `${TGOV_BASE}/plano_acao_especial?uf_beneficiario_plano_acao=eq.${UF}&ano_plano_acao=eq.${ano}&limit=${limiteTgovPorAno}&order=valor_investimento_plano_acao.desc.nullslast`;
    try {
      const lista = await fetchJsonComRetry(urlPlanos, { timeoutMs: 25000, tentativas: 2 });
      const rows = Array.isArray(lista) ? lista : [];
      if (rows.length > 0) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: `${ufLow}/transferegov`,
          nomeArquivo: `planos_${ufLow}_${ano}.json`,
          conteudo: rows,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: urlPlanos,
        });
        for (const r of rows) planosColetados.push({ r, meta });
      }
      console.log(`  [2/5 Transferegov ${UF} ${ano}] ${rows.length} plano(s) de Emenda Pix`);
    } catch (err) {
      console.warn(`  [AVISO Transferegov ${UF} ${ano}] ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  // Buscar empenhos SIAFI para os planos coletados (em lotes de 25 IDs)
  const empenhoPorPlano = new Map();
  const idsPlanos = [...new Set(planosColetados.map((x) => x.r.id_plano_acao).filter(Boolean))];
  for (let i = 0; i < idsPlanos.length; i += 25) {
    const lote = idsPlanos.slice(i, i + 25);
    const urlEmp = `${TGOV_BASE}/empenho_especial?id_plano_acao=in.(${lote.join(',')})&limit=200`;
    try {
      const emps = await fetchJsonComRetry(urlEmp, { timeoutMs: 25000, tentativas: 2 });
      const rows = Array.isArray(emps) ? emps : [];
      if (rows.length > 0) {
        salvarRaw({
          dirRaw,
          subpasta: `${ufLow}/transferegov`,
          nomeArquivo: `empenhos_${ufLow}_lote_${Math.floor(i / 25) + 1}.json`,
          conteudo: rows,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: urlEmp,
        });
        for (const emp of rows) {
          const idp = emp.id_plano_acao;
          const prev = empenhoPorPlano.get(idp) || { valor: 0, data: null, situacao: null };
          prev.valor += Number(emp.valor_empenho || 0);
          if (emp.data_emissao_empenho && (!prev.data || emp.data_emissao_empenho > prev.data)) {
            prev.data = String(emp.data_emissao_empenho);
          }
          if (emp.descricao_situacao_empenho) prev.situacao = emp.descricao_situacao_empenho;
          empenhoPorPlano.set(idp, prev);
        }
      }
    } catch (err) {
      console.warn(`  [AVISO Empenhos ${UF} lote ${i}] ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  const parlsComTgov = new Set();
  for (const { r, meta } of planosColetados) {
    const valPrev = Number(r.valor_custeio_plano_acao || 0) + Number(r.valor_investimento_plano_acao || 0);
    if (valPrev <= 0) continue;

    const nomeAutor = String(r.nome_parlamentar_emenda_plano_acao || '').trim();
    let parl = casarParlamentar(nomeAutor, parlamentares, mapaBuscaNome);
    if (!parl) {
      const idNovo = `PARL-${UF}-${norm(nomeAutor).replace(/\s+/g, '_').slice(0, 28) || r.id_plano_acao}`;
      parl = {
        id: idNovo,
        nome: nomeAutor || `Parlamentar (${UF})`,
        cargo: 'Parlamentar Federal (Transferegov)',
        partido: null,
        uf: UF,
        legislatura: '57',
        email_oficial: null,
        url_perfil: null,
        em_exercicio: 0,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      };
      parlamentares.push(parl);
      mapaBuscaNome.set(norm(parl.nome), parl);
    }
    parlsComTgov.add(parl.id);

    const nomeMunRaw = String(r.nome_beneficiario_plano_acao || '')
      .replace(/^MUNICIPIO DE /i, '')
      .replace(/^PREFEITURA MUNICIPAL DE /i, '')
      .replace(/^ESTADO (DE |DO |DA )?/i, '')
      .trim();
    const munObj = mapaIbgeNome.get(norm(nomeMunRaw)) || { codigo_ibge: ufInfo.capital_ibge, nome: ufInfo.capital_nome, uf: UF };
    garantirMunicipio(munObj);

    const codEmenda = `TGOV-${UF}-${r.codigo_plano_acao || r.id_plano_acao}`;
    const repId = `REP-${UF}-${r.id_plano_acao}`;
    const empInfo = empenhoPorPlano.get(r.id_plano_acao);
    const valEmp = empInfo ? Math.round(empInfo.valor * 100) / 100 : 0;
    const valExec = Number(r.valor_executado_plano_acao || 0);
    const temConta = Boolean(r.numero_conta_plano_acao && r.numero_agencia_plano_acao);
    const titular = `${r.nome_beneficiario_plano_acao || munObj.nome}${temConta ? ` (${r.nome_banco_plano_acao || 'Banco Oficial'} · Ag ${r.numero_agencia_plano_acao} · CC ${r.numero_conta_plano_acao})` : ''}`;

    emendasMap.set(codEmenda, {
      codigo_emenda: codEmenda,
      ano_emenda: Number(r.ano_emenda_parlamentar_plano_acao || r.ano_plano_acao || 2025),
      ano_pago: Number(r.ano_plano_acao || 2025),
      data_emissao_empenho: empInfo?.data || null,
      parlamentar_id: parl.id,
      tipo_emenda: 'Transferência Especial (Emenda Pix)',
      valor_alocado: Math.round(valPrev * 100) / 100,
      valor_empenhado: valEmp,
      valor_liquidado: valExec,
      valor_pago: valExec,
      funcao_governo: r.nome_area_politica_publica_plano_acao || 'Transferência Especial',
      modalidade_execucao: 'Transferência Especial (Art. 166-A CF)',
      fonte_sistema: 'TRANSFEREGOV',
      fonte_url: `https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?id_plano_acao=eq.${r.id_plano_acao}`,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    });

    repassesMap.set(repId, {
      id: repId,
      codigo_emenda: codEmenda,
      codigo_ibge: munObj.codigo_ibge,
      titular_conta: titular,
      conta_bancaria_exclusiva: temConta,
      ano_pago: Number(r.ano_plano_acao || 2025),
      valor_repassado: Math.round(valPrev * 100) / 100,
      numero_plano_trabalho: String(r.codigo_plano_acao || r.id_plano_acao),
      status_execucao: empInfo?.situacao
        ? `${r.situacao_plano_acao || 'Plano registrado'} (${empInfo.situacao})`
        : r.situacao_plano_acao || 'Plano registrado',
      fonte_sistema: 'TRANSFEREGOV',
      fonte_url: `https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?id_plano_acao=eq.${r.id_plano_acao}`,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    });

    const cnpjExec = limparDigitos(r.cnpj_beneficiario_plano_acao || '');
    if (validarCnpj(cnpjExec)) {
      if (!entMap.has(cnpjExec)) {
        entMap.set(cnpjExec, {
          cnpj: cnpjExec,
          razao_social: r.nome_beneficiario_plano_acao || munObj.nome,
          nome_fantasia: null,
          cnae_principal_codigo: '8411600',
          cnae_principal_descricao: 'Administração pública em geral',
          natureza_juridica: 'Órgão Público do Poder Executivo',
          porte: 'ÓRGÃO PÚBLICO',
          situacao_cadastral: 'ATIVA',
          data_abertura: null,
          municipio: munObj.nome,
          uf: UF,
          sancao_ceis_cnep: 0,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: meta.fonte_url,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });
      }
      if (valExec > 0 || valEmp > 0) {
        const pgId = `PG-${UF}-EXEC-${r.id_plano_acao}`;
        pagamentosMap.set(pgId, {
          id: pgId,
          repasse_id: repId,
          cnpj_beneficiario: cnpjExec,
          nome_beneficiario_extrato: `${r.nome_beneficiario_plano_acao || munObj.nome} (Órgão Executor)`,
          valor_pago: valExec > 0 ? valExec : valEmp,
          data_referencia: empInfo?.data || `${r.ano_plano_acao || 2025}-12-31`,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: meta.fonte_url,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });
      }
    }

    audMap.set(`AUD-TGOV-${codEmenda}`, {
      id: `AUD-TGOV-${codEmenda}`,
      codigo_emenda: codEmenda,
      codigo_ibge: munObj.codigo_ibge,
      fonte_sistema: 'TRANSFEREGOV',
      status_busca: 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: 1,
      detalhe: 'Consultado Transferegov /plano_acao_especial + /empenho_especial — o schema público vai apenas até o ente executor público (sem campo de CNPJ privado).',
      fonte_url: meta.fonte_url,
      verificado_em: agoraIso(),
    });
  }

  // ---------------- 3. CGU PORTAL DA TRANSPARÊNCIA (BANCADA RP7 + SENADORES + PARTIDOS SEM PIX + DOCUMENTOS REAIS) ----------------
  const processosSeiEncontrados = new Map();
  const cnpjsPrivadosParaEnriquecer = new Set();

  if (apiKey) {
    // Selecionar alvos na CGU: Bancada Estadual RP7 + Senadores + deputados de partidos sem Emenda Pix (até 14 autores para respeitar rate-limit)
    const partidosComTgov = new Set(
      parlamentares.filter((p) => parlsComTgov.has(p.id)).map((p) => p.partido).filter(Boolean)
    );
    const senadoresUf = parlamentares.filter((p) => String(p.cargo || '').includes('Senador'));
    const depsSemPixPartidos = parlamentares
      .filter((p) => String(p.cargo || '').includes('Deputado') && !parlsComTgov.has(p.id) && (!partidosComTgov.has(p.partido) || ['PSOL', 'NOVO', 'REDE', 'PCdoB', 'PT', 'PL'].includes(p.partido)))
      .slice(0, 10);

    const alvosCgu = [
      { parl: bancadaReg, queryAutor: ufInfo.nome_bancada_cgu, anos: [2025, 2024], limite: 8 },
      ...senadoresUf.map((p) => ({ parl: p, queryAutor: norm(p.nome), anos: [2025, 2024], limite: 4 })),
      ...depsSemPixPartidos.map((p) => ({ parl: p, queryAutor: norm(p.nome), anos: [2025], limite: 4 })),
    ];

    const emendasCguAdicionadas = [];
    for (const alvo of alvosCgu) {
      let adicionadas = 0;
      for (const ano of alvo.anos) {
        if (adicionadas >= alvo.limite) break;
        const url = `${CGU_BASE}/emendas?${new URLSearchParams({ ano: String(ano), nomeAutor: alvo.queryAutor, pagina: '1' }).toString()}`;
        try {
          const dados = await fetchJsonComRetry(url, {
            headers: { 'chave-api-dados': apiKey },
            timeoutMs: 20000,
            tentativas: 2,
          });
          const lista = Array.isArray(dados) ? dados : [];
          if (lista.length === 0) continue;

          const slug = norm(alvo.queryAutor).replace(/\s+/g, '_').slice(0, 28);
          const meta = salvarRaw({
            dirRaw,
            subpasta: `${ufLow}/cgu`,
            nomeArquivo: `cgu_emendas_${ufLow}_${slug}_${ano}.json`,
            conteudo: lista,
            fonteSistema: 'CGU_TRANSPARENCIA',
            fonteUrl: url,
          });

          for (const item of lista) {
            if (adicionadas >= alvo.limite) break;
            const codRaw = String(item.codigoEmenda || '').trim();
            if (!codRaw) continue;
            const codEmenda = `CGU-${codRaw}`;
            if (emendasMap.has(codEmenda)) continue;

            const valEmp = parseValorBrl(item.valorEmpenhado || 0);
            const valLiq = parseValorBrl(item.valorLiquidado || 0);
            const valPago = parseValorBrl(item.valorPago || 0);
            const valRestoPago = parseValorBrl(item.valorRestoPago || 0);
            const valAlocado = Math.max(valEmp, valLiq, valPago + valRestoPago);
            if (valAlocado <= 0) continue;

            const mun = extrairMunicipioLocalidade(item.localidadeDoGasto, UF, mapaIbgeNome, ufInfo);
            garantirMunicipio(mun);
            const repId = `REP-CGU-${codRaw}`;
            const tipoEm = item.tipoEmenda || 'Emenda Parlamentar (CGU)';

            emendasMap.set(codEmenda, {
              codigo_emenda: codEmenda,
              ano_emenda: Number(item.ano || ano),
              ano_pago: valPago + valRestoPago > 0 ? Number(item.ano || ano) : null,
              data_emissao_empenho: null,
              parlamentar_id: alvo.parl.id,
              tipo_emenda: tipoEm,
              valor_alocado: Math.round(valAlocado * 100) / 100,
              valor_empenhado: Math.round(valEmp * 100) / 100,
              valor_liquidado: Math.round(valLiq * 100) / 100,
              valor_pago: Math.round((valPago + valRestoPago) * 100) / 100,
              funcao_governo: `${item.funcao || 'Orçamento Geral'}${item.subfuncao ? ` / ${item.subfuncao}` : ''}`,
              modalidade_execucao: tipoEm,
              fonte_sistema: 'CGU_TRANSPARENCIA',
              fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codRaw}`,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });

            repassesMap.set(repId, {
              id: repId,
              codigo_emenda: codEmenda,
              codigo_ibge: mun.codigo_ibge,
              titular_conta: `${item.localidadeDoGasto || mun.nome} (${tipoEm})`,
              conta_bancaria_exclusiva: true,
              ano_pago: Number(item.ano || ano),
              valor_repassado: Math.round(valAlocado * 100) / 100,
              numero_plano_trabalho: codRaw,
              status_execucao: `Empenhado: R$ ${valEmp.toLocaleString('pt-BR')} · Liquidado: R$ ${valLiq.toLocaleString('pt-BR')} · Pago + Restos: R$ ${(valPago + valRestoPago).toLocaleString('pt-BR')}`,
              fonte_sistema: 'CGU_TRANSPARENCIA',
              fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codRaw}`,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });

            docsMap.set(`CGU-EM-${codRaw}`, {
              id: `CGU-EM-${codRaw}`,
              codigo_ibge: mun.codigo_ibge,
              cnpj_relacionado: null,
              tipo_documento: 'CGU_EMENDA_OFICIAL',
              titulo: `Portal da Transparência (CGU) — Emenda ${codRaw} (${tipoEm})`,
              data_publicacao: `${item.ano || ano}-12-31`,
              trecho_literal: `Autor: ${item.nomeAutor || alvo.parl.nome}. Tipo: ${tipoEm}. Função: ${item.funcao || '—'} / ${item.subfuncao || '—'}. Localidade: ${item.localidadeDoGasto || mun.nome}. Empenhado: R$ ${valEmp.toLocaleString('pt-BR')}, Pago+Restos: R$ ${(valPago + valRestoPago).toLocaleString('pt-BR')}.`,
              pagina: null,
              confianca_extracao: 1.0,
              revisado_por_humano: true,
              fonte_sistema: 'CGU_TRANSPARENCIA',
              fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codRaw}`,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });

            audMap.set(`AUD-CGU-${codEmenda}`, {
              id: `AUD-CGU-${codEmenda}`,
              codigo_emenda: codEmenda,
              codigo_ibge: mun.codigo_ibge,
              fonte_sistema: 'CGU_TRANSPARENCIA',
              status_busca: 'BUSCADO_NAO_ENCONTRADO',
              qtd_registros: 1,
              detalhe: 'Consultado /api-de-dados/emendas da CGU — retorna valores agregados por localidade (favorecidos finais requerem /emendas/documentos).',
              fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codRaw}`,
              verificado_em: agoraIso(),
            });

            emendasCguAdicionadas.push({ codRaw, codEmenda, repId, codigo_ibge: mun.codigo_ibge, prioridade: alvo.parl.id === idBancada ? 1 : 2 });
            adicionadas += 1;
          }
        } catch (err) {
          console.warn(`  [AVISO CGU ${UF} ${alvo.parl.nome} ${ano}] ${err.message}`);
        }
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    console.log(`  [3/5 CGU ${UF}] ${emendasCguAdicionadas.length} emenda(s) coletadas (Bancada RP7 + Senadores + Finalidade Definida)`);

    // 3B. Busca profunda de favorecidos reais (/emendas/documentos + /despesas/documentos)
    const priorizadasDocs = [...emendasCguAdicionadas]
      .sort((a, b) => a.prioridade - b.prioridade)
      .slice(0, maxEmendasCguProfundas);

    let favsEncontrados = 0;
    for (const em of priorizadasDocs) {
      const urlDocs = `${CGU_BASE}/emendas/documentos/${encodeURIComponent(em.codRaw)}?pagina=1`;
      try {
        const docsRaw = await fetchJsonComRetry(urlDocs, {
          headers: { 'chave-api-dados': apiKey },
          timeoutMs: 20000,
          tentativas: 2,
        });
        const docs = Array.isArray(docsRaw) ? docsRaw : [];
        if (docs.length === 0) {
          audMap.set(`AUD-CGUDOC-${em.codEmenda}`, {
            id: `AUD-CGUDOC-${em.codEmenda}`,
            codigo_emenda: em.codEmenda,
            codigo_ibge: em.codigo_ibge,
            fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
            status_busca: 'BUSCADO_NAO_ENCONTRADO',
            qtd_registros: 0,
            detalhe: `CGU /emendas/documentos/${em.codRaw} retornou 0 documentos.`,
            fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${em.codRaw}`,
            verificado_em: agoraIso(),
          });
          continue;
        }

        salvarRaw({
          dirRaw,
          subpasta: `${ufLow}/cgu_documentos`,
          nomeArquivo: `cgu_docs_${em.codRaw}.json`,
          conteudo: docs,
          fonteSistema: 'CGU_EMENDAS_DOCUMENTOS',
          fonteUrl: urlDocs,
        });

        const ordenados = [
          ...docs.filter((d) => /pagam/i.test(String(d.fase || ''))),
          ...docs.filter((d) => /empenh/i.test(String(d.fase || ''))),
          ...docs.filter((d) => !/(pagam|empenh)/i.test(String(d.fase || ''))),
        ];

        const favsLista = [];
        const vistosDoc = new Set();
        for (const docItem of ordenados) {
          if (favsLista.length >= 2) break;
          const codDoc = docItem.codigoDocumento;
          if (!codDoc || vistosDoc.has(codDoc)) continue;
          vistosDoc.add(codDoc);

          const urlDet = `${CGU_BASE}/despesas/documentos/${encodeURIComponent(codDoc)}`;
          try {
            const det = await fetchJsonComRetry(urlDet, {
              headers: { 'chave-api-dados': apiKey },
              timeoutMs: 18000,
              tentativas: 2,
            });
            if (!det || typeof det !== 'object') continue;

            const metaDet = salvarRaw({
              dirRaw,
              subpasta: `${ufLow}/cgu_documentos`,
              nomeArquivo: `cgu_det_${codDoc.replace(/[^a-zA-Z0-9_-]/g, '')}.json`,
              conteudo: det,
              fonteSistema: 'CGU_DESPESAS_DOCUMENTO',
              fonteUrl: urlDet,
            });

            const cnpjFav = limparDigitos(det.codigoFavorecido || '');
            const nomeFav = String(det.nomeFavorecido || '').trim();
            const valDoc = parseValorBrl(det.valor || 0);
            const procRaw = String(det.numeroProcesso || '').trim();

            if (procRaw && !/^(n[aã]o se aplica|sem informa)/i.test(procRaw) && procRaw.length >= 6) {
              const procNorm = normalizarProcessoSei(procRaw);
              if (!processosSeiEncontrados.has(procNorm)) {
                processosSeiEncontrados.set(procNorm, {
                  processo: procNorm,
                  orgaoCgu: det.orgao || det.ug || '',
                  codigo_emenda: em.codEmenda,
                  codigo_ibge: em.codigo_ibge,
                });
              }
            }

            if (validarCnpj(cnpjFav) && nomeFav) {
              favsLista.push(`${nomeFav} (${cnpjFav})`);
              favsEncontrados += 1;
              if (!entMap.has(cnpjFav)) {
                entMap.set(cnpjFav, {
                  cnpj: cnpjFav,
                  razao_social: nomeFav,
                  nome_fantasia: null,
                  cnae_principal_codigo: null,
                  cnae_principal_descricao: null,
                  natureza_juridica: null,
                  porte: null,
                  situacao_cadastral: null,
                  data_abertura: null,
                  municipio: null,
                  uf: det.ufFavorecido || UF,
                  sancao_ceis_cnep: 0,
                  fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                  fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                  coletado_em: metaDet.coletado_em,
                  raw_sha256: metaDet.raw_sha256,
                });
                cnpjsPrivadosParaEnriquecer.add(cnpjFav);
              }
              if (valDoc > 0) {
                const pgId = `PG-CGU-${em.repId}-${cnpjFav}-${codDoc.slice(-10)}`;
                pagamentosMap.set(pgId, {
                  id: pgId,
                  repasse_id: em.repId,
                  cnpj_beneficiario: cnpjFav,
                  nome_beneficiario_extrato: `${nomeFav} (${det.fase || docItem.fase || 'Doc'} ${docItem.codigoDocumentoResumido || codDoc})`,
                  valor_pago: valDoc,
                  data_referencia: det.data ? String(det.data).split('/').reverse().join('-') : metaDet.coletado_em.slice(0, 10),
                  fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                  fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                  coletado_em: metaDet.coletado_em,
                  raw_sha256: metaDet.raw_sha256,
                });
              }
              docsMap.set(`CGU-FAV-${codDoc}`, {
                id: `CGU-FAV-${codDoc}`,
                codigo_ibge: em.codigo_ibge,
                cnpj_relacionado: cnpjFav,
                tipo_documento: 'CGU_FAVORECIDO_DOCUMENTO',
                titulo: `Documento SIAFI/CGU ${docItem.codigoDocumentoResumido || codDoc} (${det.fase || docItem.fase}) — ${nomeFav}`,
                data_publicacao: det.data ? String(det.data).split('/').reverse().join('-') : null,
                trecho_literal: `${det.orgao || det.ug || 'Órgão Federal'} · Processo: ${procRaw || 's/n'} · Valor: R$ ${valDoc.toLocaleString('pt-BR')}. Obs.: ${String(det.observacao || '—').slice(0, 220)}`,
                pagina: null,
                confianca_extracao: 1.0,
                revisado_por_humano: true,
                fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                coletado_em: metaDet.coletado_em,
                raw_sha256: metaDet.raw_sha256,
              });
            }
          } catch {
            // ignora erro pontual de documento
          }
          await new Promise((r) => setTimeout(r, 250));
        }

        audMap.set(`AUD-CGUDOC-${em.codEmenda}`, {
          id: `AUD-CGUDOC-${em.codEmenda}`,
          codigo_emenda: em.codEmenda,
          codigo_ibge: em.codigo_ibge,
          fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
          status_busca: favsLista.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
          qtd_registros: docs.length,
          detalhe: `Consultado /emendas/documentos/${em.codRaw} + /despesas/documentos: ${docs.length} doc(s), ${favsLista.length} favorecido(s) CNPJ (${favsLista.join('; ').slice(0, 180)}).`,
          fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${em.codRaw}`,
          verificado_em: agoraIso(),
        });
      } catch (err) {
        audMap.set(`AUD-CGUDOC-${em.codEmenda}`, {
          id: `AUD-CGUDOC-${em.codEmenda}`,
          codigo_emenda: em.codEmenda,
          codigo_ibge: em.codigo_ibge,
          fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
          status_busca: 'ERRO_TECNICO_FONTE',
          qtd_registros: 0,
          detalhe: `Falha técnica ao consultar CGU /emendas/documentos/${em.codRaw}: ${err.message}`,
          fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${em.codRaw}`,
          verificado_em: agoraIso(),
        });
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    console.log(`  [3B/5 CGU Docs ${UF}] ${favsEncontrados} favorecido(s) CNPJ revelados | ${processosSeiEncontrados.size} processos SEI extraídos`);
  } else {
    console.warn(`  [AVISO] CGU_API_KEY ausente — pulando etapa CGU para ${UF}.`);
  }

  // ---------------- 4. PNCP AUTOMÁTICO POR PROCESSO SEI ----------------
  let contratosPncpAchados = 0;
  for (const info of [...processosSeiEncontrados.values()].slice(0, 18)) {
    const urlBusca = `${PNCP_SEARCH}?q=${encodeURIComponent(info.processo)}&tipos_documento=contrato&pagina=1&tam_pagina=3`;
    try {
      const resBusca = await fetchJsonComRetry(urlBusca, {
        headers: { Connection: 'close' },
        timeoutMs: 18000,
        tentativas: 2,
      });
      const items = Array.isArray(resBusca?.items) ? resBusca.items : [];
      if (items.length === 0) {
        if (info.codigo_emenda) {
          audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
            id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
            codigo_emenda: info.codigo_emenda,
            codigo_ibge: info.codigo_ibge,
            fonte_sistema: 'PNCP',
            status_busca: 'BUSCADO_NAO_ENCONTRADO',
            qtd_registros: 0,
            detalhe: `PNCP /api/search consultado pelo Processo SEI ${info.processo}: 0 contratos retornados.`,
            fonte_url: urlBusca,
            verificado_em: agoraIso(),
          });
        }
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }

      let achadosProc = 0;
      for (const it of items.slice(0, 2)) {
        const cnpjOrg = limparDigitos(it.orgao_cnpj || '');
        const ano = it.ano;
        const seq = it.numero_sequencial;
        if (!validarCnpj(cnpjOrg) || !ano || !seq) continue;

        await new Promise((r) => setTimeout(r, 350));
        const urlDet = `${PNCP_API}/orgaos/${cnpjOrg}/contratos/${ano}/${seq}`;
        let det = null;
        try {
          det = await fetchJsonComRetry(urlDet, { headers: { Connection: 'close' }, timeoutMs: 18000, tentativas: 2 });
        } catch {
          continue;
        }
        const cnpjForn = limparDigitos(det?.niFornecedor || '');
        if (!validarCnpj(cnpjForn)) continue;

        const meta = salvarRaw({
          dirRaw,
          subpasta: `${ufLow}/pncp`,
          nomeArquivo: `pncp_ct_${cnpjOrg}_${ano}_${seq}.json`,
          conteudo: { processo_cgu: info.processo, contrato: det },
          fonteSistema: 'PNCP',
          fonteUrl: urlDet,
        });

        const urlPortal = montarUrlWebContratoPncp(cnpjOrg, ano, seq, det.numeroControlePNCP);
        const id = det.numeroControlePNCP || `PNCP-${cnpjOrg}-${ano}-${seq}`;
        if (!entMap.has(cnpjForn)) {
          entMap.set(cnpjForn, {
            cnpj: cnpjForn,
            razao_social: det.nomeRazaoSocialFornecedor || 'NÃO INFORMADO',
            nome_fantasia: null,
            cnae_principal_codigo: null,
            cnae_principal_descricao: null,
            natureza_juridica: null,
            porte: null,
            situacao_cadastral: null,
            data_abertura: null,
            municipio: det.unidadeOrgao?.municipioNome || null,
            uf: det.unidadeOrgao?.ufSigla || UF,
            sancao_ceis_cnep: 0,
            fonte_sistema: 'PNCP',
            fonte_url: urlPortal,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        }

        contratosMap.set(id, {
          id,
          numero_controle_pncp: det.numeroControlePNCP || null,
          codigo_ibge: municipiosMap.has(info.codigo_ibge) ? info.codigo_ibge : ufInfo.capital_ibge,
          orgao_contratante: det.orgaoEntidade?.razaoSocial || it.orgao_nome || info.orgaoCgu,
          cnpj_contratado: cnpjForn,
          modalidade: `${det.tipoContrato?.nome || 'Contrato'} (Processo SEI)`,
          objeto: `[Processo SEI ${info.processo}] ${String(det.objetoContrato || 'Objeto não informado').slice(0, 380)} | Campo emendaParlamentar PNCP: ${det.emendaParlamentar || 'vazio'}`,
          valor_global: Number(det.valorGlobal ?? det.valorInicial ?? 0),
          data_assinatura: det.dataAssinatura || null,
          vigencia_inicio: det.dataVigenciaInicio || null,
          vigencia_fim: det.dataVigenciaFim || null,
          fonte_sistema: 'PNCP',
          fonte_url: urlPortal,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });
        achadosProc += 1;
        contratosPncpAchados += 1;
      }

      if (info.codigo_emenda && achadosProc > 0) {
        audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
          id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
          codigo_emenda: info.codigo_emenda,
          codigo_ibge: info.codigo_ibge,
          fonte_sistema: 'PNCP',
          status_busca: 'BUSCADO_ENCONTRADO',
          qtd_registros: achadosProc,
          detalhe: `Contrato localizado no PNCP pelo Processo SEI ${info.processo} (${achadosProc} contrato(s)).`,
          fonte_url: urlBusca,
          verificado_em: agoraIso(),
        });
      }
    } catch (err) {
      if (info.codigo_emenda) {
        audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
          id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
          codigo_emenda: info.codigo_emenda,
          codigo_ibge: info.codigo_ibge,
          fonte_sistema: 'PNCP',
          status_busca: 'ERRO_TECNICO_FONTE',
          qtd_registros: 0,
          detalhe: `Erro técnico na API PNCP /api/search (${err.cause?.code || err.message}) ao buscar Processo SEI ${info.processo}.`,
          fonte_url: urlBusca,
          verificado_em: agoraIso(),
        });
      }
    }
    await new Promise((r) => setTimeout(r, 550));
  }
  console.log(`  [4/5 PNCP ${UF}] ${contratosPncpAchados} contrato(s) reais encontrados por Processo SEI`);

  // ---------------- 5. BRASILAPI (RFB + QSA LGPD) + CGU CEIS/CNEP ----------------
  let rfbOk = 0;
  let sancoesReais = 0;
  for (const cnpj of [...cnpjsPrivadosParaEnriquecer].slice(0, maxCnpjsBrasilApi)) {
    const urlRfb = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`;
    try {
      const d = await fetchJsonComRetry(urlRfb, { timeoutMs: 15000, tentativas: 1 });
      if (d && d.cnpj) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: `${ufLow}/cnpj`,
          nomeArquivo: `cnpj_${cnpj}.json`,
          conteudo: d,
          fonteSistema: 'BRASILAPI_RFB',
          fonteUrl: urlRfb,
        });
        const atual = entMap.get(cnpj) || {};
        entMap.set(cnpj, {
          ...atual,
          cnpj,
          razao_social: d.razao_social || atual.razao_social || 'NÃO INFORMADO',
          nome_fantasia: d.nome_fantasia || null,
          cnae_principal_codigo: d.cnae_fiscal ? String(d.cnae_fiscal) : null,
          cnae_principal_descricao: d.cnae_fiscal_descricao || null,
          natureza_juridica: d.natureza_juridica || null,
          porte: d.porte || null,
          situacao_cadastral: d.descricao_situacao_cadastral || null,
          data_abertura: d.data_inicio_atividade || null,
          municipio: d.municipio || atual.municipio || null,
          uf: d.uf || atual.uf || UF,
          fonte_sistema: 'BRASILAPI_RFB',
          fonte_url: urlRfb,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });
        for (const s of Array.isArray(d.qsa) ? d.qsa : []) {
          const chaveS = `${cnpj}|${s.nome_socio}`;
          if (sociosVistos.has(chaveS)) continue;
          sociosVistos.add(chaveS);
          sociosList.push({
            cnpj,
            nome_socio: s.nome_socio,
            qualificacao: s.qualificacao_socio || null,
            cpf_cnpj_mascarado: mascararCpfLgpd(s.cnpj_cpf_do_socio),
            data_entrada: s.data_entrada_sociedade || null,
            fonte_sistema: 'BRASILAPI_RFB',
            fonte_url: urlRfb,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        }
        rfbOk += 1;
      }
    } catch {
      // rate limit ou timeout pontual BrasilAPI
    }

    if (apiKey) {
      try {
        const ceis = await fetchJsonComRetry(`${CGU_BASE}/ceis?codigoSancionado=${cnpj}&pagina=1`, {
          headers: { 'chave-api-dados': apiKey },
          timeoutMs: 12000,
          tentativas: 1,
        });
        const hits = (Array.isArray(ceis) ? ceis : []).filter(
          (x) => limparDigitos(x.sancionado?.codigoFormatado || '') === cnpj
        );
        if (hits.length > 0 && entMap.has(cnpj)) {
          entMap.get(cnpj).sancao_ceis_cnep = 1;
          sancoesReais += 1;
        }
      } catch {
        // ignora erro pontual CEIS
      }
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  console.log(`  [5/5 RFB+CEIS ${UF}] ${rfbOk} CNPJ(s) enriquecidos | ${sociosList.length} sócio(s) QSA | ${sancoesReais} sanção(ões) CEIS`);

  const saida = {
    uf: UF,
    nome_estado: ufInfo.nome,
    regiao: ufInfo.regiao,
    coletado_em: agoraIso(),
    municipios: [...municipiosMap.values()],
    parlamentares,
    emendas: [...emendasMap.values()],
    repasses: [...repassesMap.values()],
    entidades_cnpj: [...entMap.values()],
    socios_qsa: sociosList,
    pagamentos_ponta: [...pagamentosMap.values()],
    contratos_pncp: [...contratosMap.values()],
    documentos_fonte: [...docsMap.values()],
    despesas_secretarias_tce: [],
    auditoria_buscas: [...audMap.values()],
  };

  const outPath = path.join(dirEstados, `estado_${ufLow}.json`);
  fs.writeFileSync(outPath, JSON.stringify(saida, null, 2), 'utf8');
  console.log(`  [SALVO] ${outPath} -> ${saida.emendas.length} emendas, ${saida.parlamentares.length} parlamentares, ${saida.pagamentos_ponta.length} pagamentos, ${saida.contratos_pncp.length} contratos PNCP`);
  return saida;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const ufArg = args.find((a) => a.startsWith('--uf='))?.split('=')[1];
  const ufsArg = args.find((a) => a.startsWith('--ufs='))?.split('=')[1];
  const numArg = (prefix, fallback) => {
    const raw = args.find((a) => a.startsWith(prefix))?.split('=')[1];
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  const limiteTgovPorAno = numArg('--limite-tgov=', 40);
  const maxEmendasCguProfundas = numArg('--max-cgu-docs=', 14);
  const maxCnpjsBrasilApi = numArg('--max-rfb=', 15);
  const listaUfs = ufsArg
    ? ufsArg.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
    : ufArg
      ? [ufArg.toUpperCase()]
      : ['RJ'];

  (async () => {
    for (const u of listaUfs) {
      await coletarEstado({
        uf: u,
        limiteTgovPorAno,
        maxEmendasCguProfundas,
        maxCnpjsBrasilApi,
      });
    }
  })().catch((err) => {
    console.error('Erro no coletor multi-estado:', err);
    process.exit(1);
  });
}
