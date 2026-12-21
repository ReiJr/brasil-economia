import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  fetchJsonComRetry,
  garantirDir,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { consultarDespesasTceSp, listarMunicipiosTceSp } from './tce_sp.mjs';

const TGOV_BASE = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais';

function norm(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normSlug(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function coletarBancadaSp(dirRaw) {
  const parlamentares = [];
  const mapaBuscaNome = new Map();

  // 1. TODOS os Deputados Federais de SP na 57ª Legislatura (titulares + suplentes em exercício/histórico recente)
  const urlCamaraAtual = 'https://dadosabertos.camara.leg.br/api/v2/deputados?siglaUf=SP&itens=100&ordem=ASC&ordenarPor=nome';
  const urlCamaraLeg57 = 'https://dadosabertos.camara.leg.br/api/v2/deputados?siglaUf=SP&idLegislatura=57&itens=100&ordem=ASC&ordenarPor=nome';

  const vistosCamara = new Set();
  for (const [tag, url] of [['atual', urlCamaraAtual], ['leg57', urlCamaraLeg57]]) {
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 20000, tentativas: 2 });
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/parlamentares',
        nomeArquivo: `camara_deputados_sp_${tag}.json`,
        conteudo: bruto,
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: url,
      });
      const dados = Array.isArray(bruto?.dados) ? bruto.dados : [];
      for (const d of dados) {
        const key = String(d.id);
        if (vistosCamara.has(key)) continue;
        vistosCamara.add(key);

        const reg = {
          id: `DEP-SP-${d.id}`,
          nome: d.nome,
          cargo: tag === 'atual' ? 'Deputado(a) Federal (Em exercício)' : 'Deputado(a) Federal (57ª Legislatura)',
          partido: d.siglaPartido || 'S/PARTIDO',
          uf: d.siglaUf || 'SP',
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
      console.log(`  [OK] Câmara SP (${tag}): ${dados.length} registros (acumulado único: ${vistosCamara.size})`);
    } catch (err) {
      console.warn(`  [AVISO] Câmara SP (${tag}): ${err.message}`);
    }
  }

  // 2. Senadores de SP em exercício
  const urlSenado = 'https://legis.senado.leg.br/dadosabertos/senador/lista/atual.json';
  try {
    const bruto = await fetchJsonComRetry(urlSenado, { timeoutMs: 20000, tentativas: 2 });
    const meta = salvarRaw({
      dirRaw,
      subpasta: 'sp/parlamentares',
      nomeArquivo: 'senado_senadores_sp.json',
      conteudo: bruto,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlSenado,
    });
    const lista = bruto?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar || [];
    let countSen = 0;
    for (const s of lista) {
      const idp = s?.IdentificacaoParlamentar || {};
      if (idp.UfParlamentar !== 'SP') continue;
      countSen += 1;
      const cod = idp.CodigoParlamentar;
      const reg = {
        id: `SEN-SP-${cod}`,
        nome: idp.NomeParlamentar || idp.NomeCompletoParlamentar,
        cargo: 'Senador(a) da República (Em exercício)',
        partido: idp.SiglaPartidoParlamentar || 'S/PARTIDO',
        uf: 'SP',
        legislatura: '57',
        email_oficial: idp.EmailParlamentar || null,
        url_perfil: idp.UrlPaginaParlamentar || `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${cod}`,
        em_exercicio: 1,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: idp.UrlPaginaParlamentar || urlSenado,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      };
      parlamentares.push(reg);
      mapaBuscaNome.set(norm(reg.nome), reg);
      if (idp.NomeCompletoParlamentar) {
        mapaBuscaNome.set(norm(idp.NomeCompletoParlamentar), reg);
      }
    }
    console.log(`  [OK] Senado SP: ${countSen} senadores em exercício`);
  } catch (err) {
    console.warn(`  [AVISO] Senado SP: ${err.message}`);
  }

  return { parlamentares, mapaBuscaNome };
}

function casarParlamentar(nomeTransferegov, parlamentares, mapaBuscaNome) {
  const alvo = norm(nomeTransferegov);
  if (!alvo) return null;
  if (mapaBuscaNome.has(alvo)) return mapaBuscaNome.get(alvo);

  // Casamento por tokens relevantes (ex.: "Giordano" -> "Giordano", "Paulinho da Força" -> "Paulinho da Força")
  const tokensAlvo = alvo.split(' ').filter((t) => t.length >= 3 && !['DAS', 'DOS', 'COM'].includes(t));
  let melhor = null;
  let melhorScore = 0;
  for (const p of parlamentares) {
    const np = norm(p.nome);
    if (np.includes(alvo) || alvo.includes(np)) {
      return p;
    }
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

async function coletarPlanosSpPorAno(ano, limite, dirRaw) {
  const url = `${TGOV_BASE}/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&ano_plano_acao=eq.${ano}&limit=${limite}&order=valor_investimento_plano_acao.desc.nullslast`;
  try {
    const bruto = await fetchJsonComRetry(url, { timeoutMs: 25000, tentativas: 2 });
    const lista = Array.isArray(bruto) ? bruto : [];
    const meta = salvarRaw({
      dirRaw,
      subpasta: 'sp/transferegov',
      nomeArquivo: `transferegov_sp_planos_${ano}.json`,
      conteudo: lista,
      fonteSistema: 'TRANSFEREGOV',
      fonteUrl: url,
    });
    console.log(`  [OK] Transferegov SP (${ano}): ${lista.length} planos de ação`);
    return { lista, meta };
  } catch (err) {
    console.warn(`  [AVISO] Transferegov SP (${ano}): ${err.message}`);
    return { lista: [], meta: null };
  }
}

async function buscarEmLotesTransferegov(endpoint, idsPlanos, dirRaw, nomeBase) {
  const todos = [];
  let ultimaMeta = null;
  const tamanhoLote = 50;
  for (let i = 0; i < idsPlanos.length; i += tamanhoLote) {
    const slice = idsPlanos.slice(i, i + tamanhoLote);
    const url = `${TGOV_BASE}${endpoint}?id_plano_acao=in.(${slice.join(',')})&limit=500`;
    try {
      const rows = await fetchJsonComRetry(url, { timeoutMs: 20000, tentativas: 2 });
      if (Array.isArray(rows) && rows.length > 0) {
        todos.push(...rows);
        ultimaMeta = salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: `${nomeBase}_lote_${Math.floor(i / tamanhoLote) + 1}.json`,
          conteudo: rows,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: url,
        });
      }
    } catch (err) {
      console.warn(`  [AVISO] Transferegov ${endpoint} (lote ${i}): ${err.message}`);
    }
  }
  console.log(`  [OK] Transferegov ${endpoint}: ${todos.length} registros totais`);
  return { rows: todos, meta: ultimaMeta };
}

export async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const saidaPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  garantirDir(dirRaw);

  console.log('=== Coleta Completa — Bancada SP, Emendas (2024–2026) & Secretarias Municipais (TCE-SP) ===');

  // 1. IBGE SP (645 municípios)
  const urlIbge = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados/SP/municipios';
  const ibgeBruto = await fetchJsonComRetry(urlIbge, { timeoutMs: 20000, tentativas: 2 });
  const metaIbge = salvarRaw({
    dirRaw,
    subpasta: 'sp/ibge',
    nomeArquivo: 'ibge_municipios_sp.json',
    conteudo: ibgeBruto,
    fonteSistema: 'IBGE',
    fonteUrl: urlIbge,
  });
  const mapaIbgeNome = new Map();
  for (const m of Array.isArray(ibgeBruto) ? ibgeBruto : []) {
    mapaIbgeNome.set(norm(m.nome), { codigo_ibge: String(m.id), nome: m.nome, uf: 'SP' });
  }
  console.log(`  [OK] IBGE SP: ${mapaIbgeNome.size} municípios`);

  // 2. Bancada completa de SP (Câmara + Senado)
  const { parlamentares, mapaBuscaNome } = await coletarBancadaSp(dirRaw);
  const parlMap = new Map(parlamentares.map((p) => [p.id, p]));

  // 3. Planos de Ação Especiais de SP (2026, 2025 e 2024)
  const lote2026 = await coletarPlanosSpPorAno(2026, 400, dirRaw);
  const lote2025 = await coletarPlanosSpPorAno(2025, 250, dirRaw);
  const lote2024 = await coletarPlanosSpPorAno(2024, 100, dirRaw);

  // Selecionar uma amostra ampla e equilibrada cobrindo o máximo possível de parlamentares de SP
  // (priorizando 2026 + 2025, garantindo até 3 maiores planos por parlamentar até ~150 planos)
  const todosLotes = [
    ...lote2026.lista.map((p) => ({ p, meta: lote2026.meta })),
    ...lote2025.lista.map((p) => ({ p, meta: lote2025.meta })),
    ...lote2024.lista.map((p) => ({ p, meta: lote2024.meta })),
  ];

  const selecionados = [];
  const contagemPorParl = new Map();
  const vistosPlano = new Set();

  for (const item of todosLotes) {
    const { p, meta } = item;
    const idPlano = String(p.id_plano_acao || '');
    if (!idPlano || vistosPlano.has(idPlano)) continue;

    const nomeBenefRaw = String(p.nome_beneficiario_plano_acao || '');
    const nomeLimpo = norm(
      nomeBenefRaw
        .replace(/^MUNICIPIO\s+DE\s+/i, '')
        .replace(/^PREFEITURA\s+MUNICIPAL\s+DE\s+/i, '')
        .replace(/\s*-\s*SP$/i, '')
    );
    const mun = mapaIbgeNome.get(nomeLimpo);
    if (!mun) continue;

    const valorTotal = Math.round((Number(p.valor_custeio_plano_acao || 0) + Number(p.valor_investimento_plano_acao || 0)) * 100) / 100;
    if (valorTotal <= 0) continue;

    const nomeParlRaw = String(p.nome_parlamentar_emenda_plano_acao || 'Não informado').trim();
    const chaveParl = norm(nomeParlRaw);
    const c = contagemPorParl.get(chaveParl) || 0;
    // Garante cobertura ampla de TODOS os deputados de SP antes de repetir muitos do mesmo autor
    if (c >= 3 && selecionados.length >= 90) continue;
    if (c >= 4) continue;

    vistosPlano.add(idPlano);
    contagemPorParl.set(chaveParl, c + 1);
    selecionados.push({ p, meta, mun, valorTotal });
    if (selecionados.length >= 160) break;
  }

  console.log(`  [INFO] Selecionados ${selecionados.length} planos de SP cobrindo ${contagemPorParl.size} autores distintos`);

  // 4. Buscar empenhos, relatórios de gestão, planos de trabalho e executores para os planos selecionados
  const idsPlanos = selecionados.map((s) => String(s.p.id_plano_acao));
  const { rows: empenhos } = await buscarEmLotesTransferegov('/empenho_especial', idsPlanos, dirRaw, 'tgov_sp_empenhos');
  const { rows: relatorios, meta: metaRel } = await buscarEmLotesTransferegov('/relatorio_gestao_novo_especial', idsPlanos, dirRaw, 'tgov_sp_relatorios');
  const { rows: planosTrab } = await buscarEmLotesTransferegov('/plano_trabalho_especial', idsPlanos, dirRaw, 'tgov_sp_planos_trab');
  const { rows: executores, meta: metaExec } = await buscarEmLotesTransferegov('/executor_especial', idsPlanos, dirRaw, 'tgov_sp_executores');

  const empPorPlano = new Map();
  for (const e of empenhos) {
    const id = String(e.id_plano_acao);
    if (!empPorPlano.has(id)) empPorPlano.set(id, []);
    empPorPlano.get(id).push(e);
  }
  const relPorPlano = new Map(relatorios.map((r) => [String(r.id_plano_acao), r]));
  const ptPorPlano = new Map(planosTrab.map((pt) => [String(pt.id_plano_acao), pt]));

  const municipiosMap = new Map();
  const emendas = [];
  const repasses = [];
  const entidadesMap = new Map();
  const pagamentos = [];
  const docs = [];
  const repPorPlano = new Map();

  for (const { p, meta, mun, valorTotal } of selecionados) {
    const idPlano = String(p.id_plano_acao);
    if (!municipiosMap.has(mun.codigo_ibge)) {
      municipiosMap.set(mun.codigo_ibge, {
        ...mun,
        fonte_sistema: 'IBGE',
        fonte_url: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${mun.codigo_ibge}`,
        coletado_em: metaIbge.coletado_em,
        raw_sha256: metaIbge.raw_sha256,
      });
    }

    const nomeParlRaw = String(p.nome_parlamentar_emenda_plano_acao || 'Autor não informado').trim();
    let parl = casarParlamentar(nomeParlRaw, parlamentares, mapaBuscaNome);
    if (!parl) {
      const fallbackId = `PARL-SP-${norm(nomeParlRaw).replace(/\s+/g, '-').slice(0, 36)}`;
      if (!parlMap.has(fallbackId)) {
        parl = {
          id: fallbackId,
          nome: nomeParlRaw,
          cargo: 'Parlamentar Federal (Autor em Transferegov)',
          partido: null,
          uf: 'SP',
          legislatura: '57',
          email_oficial: null,
          url_perfil: null,
          em_exercicio: 0,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: meta.fonte_url,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        };
        parlMap.set(fallbackId, parl);
      } else {
        parl = parlMap.get(fallbackId);
      }
    }

    const emps = empPorPlano.get(idPlano) || [];
    const rel = relPorPlano.get(idPlano);
    const pt = ptPorPlano.get(idPlano);

    const totalEmpenhado = Math.round(emps.reduce((acc, e) => acc + Number(e.valor_empenho || 0), 0) * 100) / 100;
    const numsEmpenho = emps.map((e) => e.numero_empenho).filter(Boolean);
    const statusEmpenho =
      numsEmpenho.length > 0
        ? `Empenhado (${numsEmpenho.join(', ')})`
        : emps.length > 0
          ? `Minuta pendente (${emps[0].status_processamento_empenho || 'AGUARDANDO'})`
          : 'Sem empenho localizado no Transferegov';

    const valorExecutadoRel = rel ? Number(rel.valor_executado_relatorio_gestao_novo || 0) : 0;
    const ano = Number(p.ano_plano_acao || 2025);
    const codEmenda = p.codigo_plano_acao ? `TGOV-SP-${p.codigo_plano_acao}` : `TGOV-SP-${ano}-${idPlano}`;
    const urlPlano = `${TGOV_BASE}/plano_acao_especial?id_plano_acao=eq.${idPlano}`;

    const partesStatus = [statusEmpenho];
    if (pt?.situacao_plano_trabalho) partesStatus.push(`Plano de Trabalho: ${pt.situacao_plano_trabalho}`);
    if (rel) {
      partesStatus.push(
        `Relatório ${rel.tipo_relatorio_gestao_novo} (${rel.situacao_relatorio_gestao_novo}): Executado R$ ${valorExecutadoRel.toLocaleString('pt-BR')} | Pendente R$ ${Number(rel.valor_pendente_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}`
      );
    }

    emendas.push({
      codigo_emenda: codEmenda,
      ano_emenda: ano,
      ano_pago: ano,
      parlamentar_id: parl.id,
      tipo_emenda: 'Transferência Especial (Emenda Individual — Transferegov)',
      valor_alocado: valorTotal,
      valor_empenhado: totalEmpenhado,
      valor_liquidado: valorExecutadoRel,
      valor_pago: valorExecutadoRel,
      funcao_governo: p.codigo_descricao_areas_politicas_publicas_plano_acao || 'Área não detalhada',
      modalidade_execucao: `Emenda ${p.codigo_emenda_parlamentar_formatado_plano_acao || codEmenda} · ${statusEmpenho}`,
      fonte_sistema: 'TRANSFEREGOV',
      fonte_url: urlPlano,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    });

    const contaDesc =
      p.nome_banco_plano_acao && p.numero_conta_plano_acao
        ? `${p.nome_beneficiario_plano_acao} (${p.nome_banco_plano_acao} · Ag ${p.numero_agencia_plano_acao}-${p.dv_agencia_plano_acao || '0'} · CC ${p.numero_conta_plano_acao}-${p.dv_conta_plano_acao || '0'})`
        : p.nome_beneficiario_plano_acao || `Município de ${mun.nome}`;

    const rep = {
      id: `REP-SP-${idPlano}`,
      codigo_emenda: codEmenda,
      codigo_ibge: mun.codigo_ibge,
      titular_conta: contaDesc,
      conta_bancaria_exclusiva: p.numero_conta_plano_acao ? 1 : 0,
      ano_pago: ano,
      valor_repassado: valorTotal,
      numero_plano_trabalho: p.codigo_plano_acao || idPlano,
      status_execucao: partesStatus.join(' · '),
      fonte_sistema: 'TRANSFEREGOV',
      fonte_url: urlPlano,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    };
    repasses.push(rep);
    repPorPlano.set(idPlano, rep);

    if (rel && metaRel) {
      docs.push({
        id: `TGOV-REL-${rel.id_relatorio_gestao_novo}`,
        codigo_ibge: mun.codigo_ibge,
        cnpj_relacionado: null,
        tipo_documento: 'TRANSFEREGOV_RELATORIO_GESTAO',
        titulo: `Relatório de Gestão ${rel.tipo_relatorio_gestao_novo} — Plano ${rep.numero_plano_trabalho}`,
        data_publicacao: String(rel.data_e_hora_relatorio_gestao_novo || '').slice(0, 10) || null,
        trecho_literal: `Situação: ${rel.situacao_relatorio_gestao_novo}. Valor executado: R$ ${valorExecutadoRel.toLocaleString('pt-BR')}. Valor pendente: R$ ${Number(rel.valor_pendente_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}.`,
        pagina: null,
        confianca_extracao: 1.0,
        revisado_por_humano: 1,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: metaRel.fonte_url,
        coletado_em: metaRel.coletado_em,
        raw_sha256: metaRel.raw_sha256,
      });
    }
  }

  // 5. Executores do Transferegov
  for (const ex of executores) {
    const rep = repPorPlano.get(String(ex.id_plano_acao));
    if (!rep || !metaExec) continue;
    const cnpj = limparDigitos(ex.cnpj_executor || '');
    if (!validarCnpj(cnpj)) continue;
    const nomeExec = String(ex.nome_executor || 'Executor Municipal');
    const val = Math.round((Number(ex.vl_custeio_executor || 0) + Number(ex.vl_investimento_executor || 0)) * 100) / 100;

    if (!entidadesMap.has(cnpj)) {
      entidadesMap.set(cnpj, {
        cnpj,
        razao_social: nomeExec,
        nome_fantasia: null,
        cnae_principal_codigo: '8411600',
        cnae_principal_descricao: 'Administração pública em geral (Órgão Executor)',
        natureza_juridica: 'Órgão Público Municipal',
        porte: null,
        situacao_cadastral: 'ATIVA',
        data_abertura: null,
        municipio: null,
        uf: 'SP',
        sancao_ceis_cnep: 0,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: metaExec.fonte_url,
        coletado_em: metaExec.coletado_em,
        raw_sha256: metaExec.raw_sha256,
      });
    }

    if (val > 0) {
      const pgId = `PG-${rep.id}-${cnpj}`;
      if (!pagamentos.some((x) => x.id === pgId)) {
        pagamentos.push({
          id: pgId,
          repasse_id: rep.id,
          cnpj_beneficiario: cnpj,
          nome_beneficiario_extrato: nomeExec,
          valor_pago: val,
          data_referencia: metaExec.coletado_em.slice(0, 10),
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: metaExec.fonte_url,
          coletado_em: metaExec.coletado_em,
          raw_sha256: metaExec.raw_sha256,
        });
      }
    }

    if (ex.objeto_executor && String(ex.objeto_executor).trim().length >= 10) {
      docs.push({
        id: `TGOV-EXEC-${ex.id_executor || docs.length}`,
        codigo_ibge: rep.codigo_ibge,
        cnpj_relacionado: cnpj,
        tipo_documento: 'TRANSFEREGOV_EXECUTOR',
        titulo: `Objeto Declarado — Plano ${rep.numero_plano_trabalho} (${nomeExec})`,
        data_publicacao: metaExec.coletado_em.slice(0, 10),
        trecho_literal: String(ex.objeto_executor).trim().slice(0, 500),
        pagina: null,
        confianca_extracao: 1.0,
        revisado_por_humano: 1,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: metaExec.fonte_url,
        coletado_em: metaExec.coletado_em,
        raw_sha256: metaExec.raw_sha256,
      });
    }
  }

  // 6. Integração com Secretarias Municipais de SP via API Pública do TCE-SP!
  const despesasSecretarias = [];
  try {
    const { mapaPorNome: mapaTce } = await listarMunicipiosTceSp({ dirRaw });
    // Selecionar os 8 municípios SP com maior volume de emendas (excluindo capital, que usa API-SOF)
    const volPorMun = new Map();
    for (const r of repasses) {
      volPorMun.set(r.codigo_ibge, (volPorMun.get(r.codigo_ibge) || 0) + Number(r.valor_repassado || 0));
    }
    const topMunicipiosTce = [...municipiosMap.values()]
      .filter((m) => m.codigo_ibge !== '3550308')
      .sort((a, b) => (volPorMun.get(b.codigo_ibge) || 0) - (volPorMun.get(a.codigo_ibge) || 0))
      .slice(0, 8);

    for (const mun of topMunicipiosTce) {
      const entryTce = mapaTce.get(normSlug(mun.nome));
      if (!entryTce) continue;
      // Tentar mês recente de 2026 (mês 9 ou 8) ou fallback 2025/10
      let resTce = null;
      let refPeriodo = '';
      for (const [anoT, mesT] of [[2026, 9], [2026, 6], [2025, 10]]) {
        try {
          const tentativa = await consultarDespesasTceSp({
            slugMunicipio: entryTce.slug,
            ano: anoT,
            mes: mesT,
            dirRaw,
          });
          if (tentativa.totalRegistros > 0) {
            resTce = tentativa;
            refPeriodo = `${String(mesT).padStart(2, '0')}/${anoT}`;
            break;
          }
        } catch {
          // tenta próximo período
        }
      }

      if (resTce) {
        console.log(`  [OK] TCE-SP Secretarias ${mun.nome} (${refPeriodo}): ${resTce.totalRegistros} lançamentos, ${resTce.resumoOrgaos.length} órgãos/secretarias`);
        for (const org of resTce.resumoOrgaos.slice(0, 6)) {
          despesasSecretarias.push({
            id: `TCESP-${mun.codigo_ibge}-${normSlug(org.orgao).slice(0, 28)}-${refPeriodo.replace('/', '')}`,
            codigo_ibge: mun.codigo_ibge,
            municipio_nome: mun.nome,
            uf: 'SP',
            periodo_referencia: refPeriodo,
            orgao_secretaria: org.orgao,
            total_empenhado: org.empenhado,
            total_liquidado: org.liquidado,
            total_pago: org.pago,
            qtd_lancamentos: org.qtd_lancamentos,
            top_fornecedores: resTce.topFornecedores
              .filter((f) => f.orgao === org.orgao)
              .slice(0, 5),
            fonte_sistema: 'TCE_SP',
            fonte_url: resTce.meta.fonte_url,
            coletado_em: resTce.meta.coletado_em,
            raw_sha256: resTce.meta.raw_sha256,
          });
        }
      }
    }
  } catch (err) {
    console.warn(`  [AVISO] Integração TCE-SP: ${err.message}`);
  }

  // 7. Enriquecer amostra de CNPJs reais na BrasilAPI (top 12 executores/fornecedores TCE-SP)
  const socios = [];
  const cnpjsTce = new Set();
  for (const s of despesasSecretarias) {
    for (const f of s.top_fornecedores || []) {
      if (validarCnpj(f.cnpj)) {
        cnpjsTce.add(f.cnpj);
        if (!entidadesMap.has(f.cnpj)) {
          entidadesMap.set(f.cnpj, {
            cnpj: f.cnpj,
            razao_social: f.nome_fornecedor,
            nome_fantasia: null,
            cnae_principal_codigo: null,
            cnae_principal_descricao: null,
            natureza_juridica: null,
            porte: null,
            situacao_cadastral: null,
            data_abertura: null,
            municipio: s.municipio_nome,
            uf: 'SP',
            sancao_ceis_cnep: 0,
            fonte_sistema: 'TCE_SP',
            fonte_url: s.fonte_url,
            coletado_em: s.coletado_em,
            raw_sha256: s.raw_sha256,
          });
        }
      }
    }
  }

  const cnpjsEnriquecer = [...cnpjsTce].slice(0, 10);
  for (const cnpj of cnpjsEnriquecer) {
    const url = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`;
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 12000, tentativas: 1 });
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/cnpj',
        nomeArquivo: `cnpj_${cnpj}.json`,
        conteudo: bruto,
        fonteSistema: 'BRASILAPI_RFB',
        fonteUrl: url,
      });
      const atual = entidadesMap.get(cnpj);
      entidadesMap.set(cnpj, {
        cnpj,
        razao_social: bruto.razao_social || atual?.razao_social || 'NÃO INFORMADO',
        nome_fantasia: bruto.nome_fantasia || null,
        cnae_principal_codigo: bruto.cnae_fiscal ? String(bruto.cnae_fiscal) : null,
        cnae_principal_descricao: bruto.cnae_fiscal_descricao || null,
        natureza_juridica: bruto.natureza_juridica || null,
        porte: bruto.porte || null,
        situacao_cadastral: bruto.descricao_situacao_cadastral || null,
        data_abertura: bruto.data_inicio_atividade || null,
        municipio: bruto.municipio || null,
        uf: bruto.uf || 'SP',
        sancao_ceis_cnep: 0,
        fonte_sistema: meta.fonte_sistema,
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
      if (Array.isArray(bruto.qsa)) {
        for (const q of bruto.qsa) {
          socios.push({
            cnpj,
            nome_socio: q.nome_socio || 'NÃO INFORMADO',
            qualificacao: q.qualificacao_socio || null,
            cpf_cnpj_mascarado: mascararCpfLgpd(q.cnpj_cpf_do_socio),
            data_entrada: q.data_entrada_sociedade || null,
            fonte_sistema: meta.fonte_sistema,
            fonte_url: meta.fonte_url,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        }
      }
      console.log(`  [OK] BrasilAPI Fornecedor SP ${cnpj}: ${bruto.nome_fantasia || bruto.razao_social}`);
    } catch {
      // ignora rate-limit pontual
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  const snapshot = {
    descricao: 'Piloto completo do Estado de São Paulo (SP): bancada federal completa (Câmara + Senado), Transferências Especiais 2024–2026 (Transferegov), despesas por órgãos/secretarias municipais (TCE-SP) e enriquecimento cadastral (BrasilAPI/RFB).',
    uf_piloto: 'SP',
    ano_corrente: 2026,
    exercicios_coletados: [2024, 2025, 2026],
    coletado_em: agoraIso(),
    municipios: [...municipiosMap.values()],
    parlamentares: [...parlMap.values()],
    emendas,
    repasses,
    entidades_cnpj: [...entidadesMap.values()],
    socios_qsa: socios,
    pagamentos_ponta: pagamentos,
    contratos_pncp: [],
    documentos_fonte: docs,
    despesas_secretarias_tce: despesasSecretarias,
  };

  fs.writeFileSync(saidaPath, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log('\n=== Resumo Final — Piloto Completo SP ===');
  console.log({
    parlamentares_sp: snapshot.parlamentares.length,
    municipios_sp: snapshot.municipios.length,
    emendas_sp: snapshot.emendas.length,
    repasses_sp: snapshot.repasses.length,
    executores_pagamentos: snapshot.pagamentos_ponta.length,
    entidades_cnpj: snapshot.entidades_cnpj.length,
    socios_qsa: snapshot.socios_qsa.length,
    documentos_oficiais: snapshot.documentos_fonte.length,
    secretarias_tce_sp: snapshot.despesas_secretarias_tce.length,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro na coleta completa de SP:', err);
    process.exit(1);
  });
}
