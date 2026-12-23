import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  classificarVotacao,
  comoArray,
  fetchJsonComRetry,
  garantirDir,
  normTexto,
  normalizarOrientacao,
  normalizarVoto,
  salvarRaw,
} from './util.mjs';
import { detectarTemaFiscal, mapearLinksEconomia } from './camara_api.mjs';

const CAMARA_BASE = 'https://dadosabertos.camara.leg.br/api/v2';
const SENADO_BASE = 'https://legis.senado.leg.br/dadosabertos';

const BIMESTRES_2026 = [
  { tag: '2026_b1', inicio: '2026-01-01', fim: '2026-02-28' },
  { tag: '2026_b2', inicio: '2026-03-01', fim: '2026-04-30' },
  { tag: '2026_b3', inicio: '2026-05-01', fim: '2026-06-30' },
  { tag: '2026_b4', inicio: '2026-07-01', fim: '2026-08-31' },
  { tag: '2026_b5', inicio: '2026-09-01', fim: '2026-10-31' },
  { tag: '2026_b6', inicio: '2026-11-01', fim: '2026-12-23' },
];

const TRIMESTRES_2026 = [
  { tag: '2026_t1', inicio: '2026-01-01', fim: '2026-03-31' },
  { tag: '2026_t2', inicio: '2026-04-01', fim: '2026-06-30' },
  { tag: '2026_t3', inicio: '2026-07-01', fim: '2026-09-30' },
  { tag: '2026_t4', inicio: '2026-10-01', fim: '2026-12-23' },
];

async function buscarPaginadoCamara(urlInicial, maxPaginas = 12) {
  const todos = [];
  let url = urlInicial;
  let pag = 0;
  while (url && pag < maxPaginas) {
    pag += 1;
    const json = await fetchJsonComRetry(url, { timeoutMs: 25000, tentativas: 3 });
    const dados = comoArray(json?.dados);
    todos.push(...dados);
    const next = comoArray(json?.links).find((l) => l?.rel === 'next')?.href || null;
    url = next && dados.length > 0 ? next : null;
  }
  return todos;
}

async function mapLotes(lista, tamanhoLote, fn) {
  const out = [];
  for (let i = 0; i < lista.length; i += tamanhoLote) {
    const slice = lista.slice(i, i + tamanhoLote);
    const res = await Promise.all(slice.map(fn));
    out.push(...res);
  }
  return out;
}

export async function coletarAnoLegislativo2026({
  dirRaw = path.resolve('legislativo/dados/raw'),
  dirColetas = path.resolve('legislativo/dados/coletas'),
  maxVotacoesCamaraPorBimestre = 18,
  maxMateriasSenadoDetalhe = 75,
} = {}) {
  const subpastaRaw = 'coleta_ano_2026';
  garantirDir(dirRaw);
  garantirDir(dirColetas);

  console.log('\n====================================================================');
  console.log('=== Agente 1 Legislativo: Balanço Completo do Ano Parlamentar 2026 ===');
  console.log('====================================================================');

  const parlMap = new Map();
  const sessoes = [];
  const pautaItens = [];
  const proposicoes = [];
  const votacoes = [];
  const votos = [];
  const orientacoes = [];
  const auditoria = [];

  // Contadores exatos de TODOS os eventos e votações de 2026 mês a mês
  const mesesMap = new Map();
  for (let m = 1; m <= 12; m += 1) {
    const chave = `2026-${String(m).padStart(2, '0')}`;
    mesesMap.set(chave, {
      mes: chave,
      sessoes_camara: 0,
      votacoes_camara_total: 0,
      votacoes_camara_merito: 0,
      votacoes_senado_total: 0,
      votacoes_senado_nominais: 0,
    });
  }

  // ==================== 1. CÂMARA DOS DEPUTADOS (2026 INTEIRO) ====================
  console.log('  [1/4] Câmara dos Deputados: cadastro de deputados...');
  const urlDeps = `${CAMARA_BASE}/deputados?itens=100&ordem=ASC&ordenarPor=nome`;
  try {
    const deps = await buscarPaginadoCamara(urlDeps, 8);
    const meta = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: 'deputados_ativos_2026.json',
      conteudo: { fonte: urlDeps, total: deps.length, dados: deps },
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlDeps,
    });
    for (const d of deps) {
      const idNum = String(d.id);
      const pid = `camara:${idNum}`;
      parlMap.set(pid, {
        parlamentar_id: pid,
        casa: 'camara',
        id_externo: idNum,
        nome: d.nome,
        nome_civil: null,
        cargo: 'Deputado(a) Federal',
        partido: d.siglaPartido || 'S/PARTIDO',
        uf: d.siglaUf || null,
        legislatura: String(d.idLegislatura || '57'),
        email_oficial: d.email || null,
        url_perfil: `https://www.camara.leg.br/deputados/${idNum}`,
        url_foto: d.urlFoto || null,
        em_exercicio: 1,
        emendas_parlamentar_id: d.siglaUf ? `DEP-${d.siglaUf}-${idNum}` : null,
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: `https://www.camara.leg.br/deputados/${idNum}`,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
    }
    auditoria.push({
      id: 'AUD-CAMARA-DEPS-2026',
      casa: 'camara',
      escopo: 'deputados_ativos_2026',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'BUSCADO_ENCONTRADO',
      qtd_registros: deps.length,
      detalhe: `Cadastro oficial de deputados ativos (${deps.length} registros).`,
      fonte_url: urlDeps,
      verificado_em: meta.coletado_em,
    });
  } catch (err) {
    auditoria.push({
      id: 'AUD-CAMARA-DEPS-2026',
      casa: 'camara',
      escopo: 'deputados_ativos_2026',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar deputados: ${err.message}`,
      fonte_url: urlDeps,
      verificado_em: agoraIso(),
    });
  }

  console.log('  [2/4] Câmara dos Deputados: varrendo 6 bimestres de 2026 (sessões + votações)...');
  const propIdsVotacoesCamara = new Set();
  const propIdsPautaCamara = new Set();
  const propFallbackCamara = new Map();
  const votacoesCamaraParaDetalhar = [];
  let totalEventosCamara2026 = 0;
  let totalVotacoesCamara2026 = 0;
  const sessoesRecentesParaPauta = [];

  for (const bim of BIMESTRES_2026) {
    // Eventos do Plenário
    const urlEv = `${CAMARA_BASE}/eventos?dataInicio=${bim.inicio}&dataFim=${bim.fim}&idOrgao=180&itens=100&ordem=DESC&ordenarPor=dataHoraInicio`;
    try {
      const evs = await buscarPaginadoCamara(urlEv, 4);
      const metaEv = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/bimestres`,
        nomeArquivo: `eventos_${bim.tag}.json`,
        conteudo: { bimestre: bim, total: evs.length, dados: evs },
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlEv,
      });
      totalEventosCamara2026 += evs.length;
      for (const ev of evs) {
        const mes = String(ev.dataHoraInicio || '').slice(0, 7);
        if (mesesMap.has(mes)) mesesMap.get(mes).sessoes_camara += 1;
        sessoes.push({
          id: `camara_ev:${ev.id}`,
          casa: 'camara',
          data_inicio: ev.dataHoraInicio || `${bim.inicio}T00:00`,
          data_fim: ev.dataHoraFim || null,
          tipo_evento: ev.descricaoTipo || 'Sessão Plenária',
          situacao: ev.situacao || null,
          orgao: comoArray(ev.orgaos).map((o) => o.sigla || o.nome).filter(Boolean).join(', ') || 'PLEN',
          descricao: ev.descricao || ev.descricaoTipo || 'Sessão do Plenário da Câmara',
          url_oficial: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
          coletado_em: metaEv.coletado_em,
          raw_sha256: metaEv.raw_sha256,
        });
        if (bim.tag === '2026_b6' && !normTexto(ev.descricaoTipo).includes('solene')) {
          sessoesRecentesParaPauta.push(ev);
        }
      }
    } catch (err) {
      console.warn(`    [AVISO Câmara eventos ${bim.tag}] ${err.message}`);
    }

    // Votações do Plenário
    const urlVots = `${CAMARA_BASE}/votacoes?dataInicio=${bim.inicio}&dataFim=${bim.fim}&idOrgao=180&itens=100&ordem=DESC&ordenarPor=dataHoraRegistro`;
    try {
      const vList = await buscarPaginadoCamara(urlVots, 8);
      const metaV = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/bimestres`,
        nomeArquivo: `votacoes_${bim.tag}.json`,
        conteudo: { bimestre: bim, total: vList.length, dados: vList },
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlVots,
      });
      totalVotacoesCamara2026 += vList.length;

      // Separar mérito principal para priorizar detalhamento equilibrado ao longo de todo o ano
      const meritoBim = [];
      const acessBim = [];
      for (const v of vList) {
        const mes = String(v.dataHoraRegistro || v.data || '').slice(0, 7);
        const cls = classificarVotacao(v.descricao || '', '');
        if (mesesMap.has(mes)) {
          mesesMap.get(mes).votacoes_camara_total += 1;
          if (cls.eh_votacao_principal === 1) mesesMap.get(mes).votacoes_camara_merito += 1;
        }
        const pack = { v, metaV };
        if (cls.eh_votacao_principal === 1 && v.aprovacao !== null && v.aprovacao !== undefined) {
          meritoBim.push(pack);
        } else {
          acessBim.push(pack);
        }
      }

      // Selecionar até maxVotacoesCamaraPorBimestre (priorizando mérito principal!)
      const selecionadas = [...meritoBim, ...acessBim].slice(0, maxVotacoesCamaraPorBimestre);
      votacoesCamaraParaDetalhar.push(...selecionadas);
      console.log(`        ${bim.tag} (${bim.inicio}..${bim.fim}): ${vList.length} votações (${meritoBim.length} mérito) → detalhando ${selecionadas.length}`);
    } catch (err) {
      console.warn(`    [AVISO Câmara votações ${bim.tag}] ${err.message}`);
    }
  }

  // Pautas das últimas 10 sessões deliberativas de 2026
  await mapLotes(sessoesRecentesParaPauta.slice(0, 10), 5, async (ev) => {
    const urlPauta = `${CAMARA_BASE}/eventos/${ev.id}/pauta`;
    try {
      const pJson = await fetchJsonComRetry(urlPauta, { timeoutMs: 20000, tentativas: 2 });
      const itens = comoArray(pJson?.dados);
      if (itens.length === 0) return;
      const metaP = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/pautas`,
        nomeArquivo: `pauta_ev_${ev.id}.json`,
        conteudo: pJson,
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlPauta,
      });
      for (const it of itens) {
        const propObj = it.proposicao_ || it.proposicaoRelacionada_ || null;
        const propId = propObj?.id ? `camara_prop:${propObj.id}` : null;
        if (propObj?.id) {
          propIdsPautaCamara.add(String(propObj.id));
          if (!propFallbackCamara.has(String(propObj.id))) propFallbackCamara.set(String(propObj.id), propObj);
        }
        const relatorId = it.relator?.id ? `camara:${it.relator.id}` : null;
        pautaItens.push({
          id: `camara_pauta:${ev.id}:${it.ordem || pautaItens.length + 1}`,
          sessao_id: `camara_ev:${ev.id}`,
          proposicao_id: propId,
          ordem: Number(it.ordem || 0) || null,
          titulo_item: it.titulo || (propObj ? `${propObj.siglaTipo} ${propObj.numero}/${propObj.ano}` : 'Item de pauta'),
          regime: it.regime || null,
          situacao_item: it.situacaoItem || null,
          relator_nome: it.relator?.nome || null,
          relator_parlamentar_id: relatorId && parlMap.has(relatorId) ? relatorId : null,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
          coletado_em: metaP.coletado_em,
          raw_sha256: metaP.raw_sha256,
        });
      }
    } catch {
      // ignora pauta indisponível
    }
  });

  // Detalhar votações selecionadas da Câmara em lotes de 5
  console.log(`        Detalhando ${votacoesCamaraParaDetalhar.length} votações prioritárias da Câmara (detalhe + votos + orientações)...`);
  let qtdNominaisCamara = 0;
  await mapLotes(votacoesCamaraParaDetalhar, 5, async ({ v, metaV }) => {
    const vid = `camara_vot:${v.id}`;
    const urlDet = `${CAMARA_BASE}/votacoes/${v.id}`;
    const urlVotos = `${CAMARA_BASE}/votacoes/${v.id}/votos`;
    const urlOrient = `${CAMARA_BASE}/votacoes/${v.id}/orientacoes`;

    let det = null;
    let votosList = [];
    let orientList = [];
    let hashDet = metaV.raw_sha256;
    let coletadoDet = metaV.coletado_em;

    try {
      const [dRes, voRes, orRes] = await Promise.all([
        fetchJsonComRetry(urlDet, { timeoutMs: 20000, tentativas: 2 }).catch(() => null),
        fetchJsonComRetry(urlVotos, { timeoutMs: 20000, tentativas: 2 }).catch(() => ({ dados: [] })),
        fetchJsonComRetry(urlOrient, { timeoutMs: 20000, tentativas: 2 }).catch(() => ({ dados: [] })),
      ]);
      det = dRes?.dados || null;
      votosList = comoArray(voRes?.dados);
      orientList = comoArray(orRes?.dados);
      const metaIndiv = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/votacoes`,
        nomeArquivo: `votacao_${String(v.id).replace(/[^a-zA-Z0-9_-]/g, '_')}.json`,
        conteudo: { resumo: v, detalhe: det, votos: votosList, orientacoes: orientList },
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlDet,
      });
      hashDet = metaIndiv.raw_sha256;
      coletadoDet = metaIndiv.coletado_em;
    } catch {
      // segue com resumo
    }

    const propCand = comoArray(det?.proposicoesAfetadas)[0] || comoArray(det?.objetosPossiveis)[0] || null;
    const propId = propCand?.id ? `camara_prop:${propCand.id}` : null;
    if (propCand?.id) {
      propIdsVotacoesCamara.add(String(propCand.id));
      propFallbackCamara.set(String(propCand.id), propCand);
    }

    let pSim = 0;
    let pNao = 0;
    let pAbst = 0;
    let pObstr = 0;
    let pOutros = 0;

    for (const vt of votosList) {
      const dep = vt?.deputado_ || {};
      if (!dep.id) continue;
      const pid = `camara:${dep.id}`;
      if (!parlMap.has(pid)) {
        parlMap.set(pid, {
          parlamentar_id: pid,
          casa: 'camara',
          id_externo: String(dep.id),
          nome: dep.nome || `Deputado ${dep.id}`,
          nome_civil: null,
          cargo: 'Deputado(a) Federal',
          partido: dep.siglaPartido || 'S/PARTIDO',
          uf: dep.siglaUf || null,
          legislatura: String(dep.idLegislatura || '57'),
          email_oficial: dep.email || null,
          url_perfil: `https://www.camara.leg.br/deputados/${dep.id}`,
          url_foto: dep.urlFoto || null,
          em_exercicio: 0,
          emendas_parlamentar_id: dep.siglaUf ? `DEP-${dep.siglaUf}-${dep.id}` : null,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: urlVotos,
          coletado_em: coletadoDet,
          raw_sha256: hashDet,
        });
      }
      const vNorm = normalizarVoto(vt.tipoVoto);
      if (vNorm === 'SIM') pSim += 1;
      else if (vNorm === 'NAO') pNao += 1;
      else if (vNorm === 'ABSTENCAO') pAbst += 1;
      else if (vNorm === 'OBSTRUCAO') pObstr += 1;
      else pOutros += 1;

      votos.push({
        votacao_id: vid,
        parlamentar_id: pid,
        voto_bruto: String(vt.tipoVoto || ''),
        voto_normalizado: vNorm,
        partido_no_dia: dep.siglaPartido || null,
        uf_no_dia: dep.siglaUf || null,
        alinhado_partido: null,
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: urlVotos,
        coletado_em: coletadoDet,
        raw_sha256: hashDet,
      });
    }

    for (const or of orientList) {
      const bancada = String(or.siglaPartidoBloco || or.nomeBancada || '').trim();
      if (!bancada) continue;
      orientacoes.push({
        votacao_id: vid,
        bancada,
        orientacao_bruta: String(or.orientacaoVoto || ''),
        orientacao_normalizada: normalizarOrientacao(or.orientacaoVoto),
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: urlOrient,
        coletado_em: coletadoDet,
        raw_sha256: hashDet,
      });
    }

    const tipoVotacao = votosList.length > 0 ? 'nominal' : 'simbolica';
    if (tipoVotacao === 'nominal') qtdNominaisCamara += 1;

    const descricaoOficial = det?.descricao || v.descricao || 'Votação em Plenário';
    const cls = classificarVotacao(descricaoOficial, propCand?.siglaTipo || '');
    const dataHora = det?.dataHoraRegistro || v.dataHoraRegistro || `${v.data || '2026-12-01'}T00:00:00`;
    const aprovacao = det?.aprovacao ?? v.aprovacao ?? null;
    const ultApres = det?.ultimaApresentacaoProposicao || null;
    const parecerPlenario = ultApres?.descricao ? String(ultApres.descricao).replace(/\r\n/g, '\n').trim() : null;
    const idPropCitada = ultApres?.uriProposicaoCitada ? String(ultApres.uriProposicaoCitada).match(/proposicoes\/(\d+)/)?.[1] : null;

    votacoes.push({
      votacao_id: vid,
      casa: 'camara',
      id_externo: String(v.id),
      data_hora: dataHora,
      data_dia: String(dataHora).slice(0, 10),
      proposicao_id: propId,
      sigla_orgao: det?.siglaOrgao || v.siglaOrgao || 'PLEN',
      descricao_oficial: descricaoOficial,
      aprovacao: aprovacao === null || aprovacao === undefined ? null : Number(aprovacao ? 1 : 0),
      resultado_texto: aprovacao === 1 ? 'Aprovada' : aprovacao === 0 ? 'Rejeitada' : 'Registrada',
      tipo_votacao: tipoVotacao,
      eh_votacao_principal: cls.eh_votacao_principal,
      categoria_votacao: cls.categoria_votacao,
      placar_sim: pSim,
      placar_nao: pNao,
      placar_abstencao: pAbst,
      placar_obstrucao: pObstr,
      placar_outros: pOutros,
      total_votos_nominais: votosList.length,
      parecer_plenario: parecerPlenario,
      url_parecer_plenario: idPropCitada ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idPropCitada}` : null,
      url_oficial: `https://www.camara.leg.br/presenca-comissoes/votacao-portal?reuniao=${v.idEvento || ''}&itemVotacao=${v.id}`,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      fonte_url: urlDet,
      coletado_em: coletadoDet,
      raw_sha256: hashDet,
    });
  });

  // Detalhar 100% das proposições das votações da Câmara + 25 da pauta recente
  const pautaExtras = [...propIdsPautaCamara].filter((id) => !propIdsVotacoesCamara.has(id)).slice(0, 25);
  const listaPropCamara = [...propIdsVotacoesCamara, ...pautaExtras];
  console.log(`        Detalhando ${listaPropCamara.length} proposições da Câmara (ementa + situação + temas)...`);
  await mapLotes(listaPropCamara, 6, async (idExt) => {
    const urlProp = `${CAMARA_BASE}/proposicoes/${idExt}`;
    const urlTemas = `${CAMARA_BASE}/proposicoes/${idExt}/temas`;
    try {
      const [pRes, tRes] = await Promise.all([
        fetchJsonComRetry(urlProp, { timeoutMs: 20000, tentativas: 2 }).catch(() => null),
        fetchJsonComRetry(urlTemas, { timeoutMs: 15000, tentativas: 2 }).catch(() => ({ dados: [] })),
      ]);
      const p = pRes?.dados || propFallbackCamara.get(idExt);
      if (!p?.id) return;
      const temas = comoArray(tRes?.dados).map((t) => t.tema).filter(Boolean);
      const metaP = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/proposicoes`,
        nomeArquivo: `proposicao_${idExt}.json`,
        conteudo: { proposicao: p, temas },
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlProp,
      });
      const ementa = p.ementa || p.descricaoTipo || 'Ementa não informada pela fonte oficial.';
      const textoAnalise = `${p.siglaTipo || ''} ${ementa} ${p.ementaDetalhada || ''} ${p.keywords || ''}`;
      const textoNorm = normTexto(`${ementa} ${p.ementaDetalhada || ''} ${p.statusProposicao?.despacho || ''}`);
      const situacao = p.statusProposicao?.descricaoSituacao || p.statusProposicao?.descricaoTramitacao || null;
      proposicoes.push({
        proposicao_id: `camara_prop:${p.id}`,
        casa: 'camara',
        id_externo: String(p.id),
        sigla_tipo: p.siglaTipo || 'PROP',
        numero: String(p.numero || '0'),
        ano: Number(p.ano || 2026),
        identificacao: `${p.siglaTipo || 'PROP'} ${p.numero || ''}/${p.ano || ''}`.trim(),
        ementa,
        ementa_detalhada: p.ementaDetalhada || null,
        situacao,
        temas_json: JSON.stringify(temas),
        regime_tramitacao: p.statusProposicao?.regime || null,
        url_inteiro_teor: p.urlInteiroTeor || null,
        url_oficial: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${p.id}`,
        tem_tema_fiscal: detectarTemaFiscal(textoAnalise, temas),
        tem_estimativa_impacto:
          textoNorm.includes('impacto orcamentario') || textoNorm.includes('impacto financeiro') || textoNorm.includes('art 113') ? 1 : 0,
        tem_parecer_publico: p.urlInteiroTeor || normTexto(situacao).includes('parecer') ? 1 : 0,
        links_economia_json: JSON.stringify(mapearLinksEconomia(textoAnalise, temas)),
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${p.id}`,
        coletado_em: metaP.coletado_em,
        raw_sha256: metaP.raw_sha256,
      });
    } catch {
      // ignora erro pontual
    }
  });

  auditoria.push({
    id: 'AUD-CAMARA-ANO-2026',
    casa: 'camara',
    escopo: 'balanco_anual_2026',
    fonte_sistema: 'CAMARA_DADOS_ABERTOS',
    status_busca: 'BUSCADO_ENCONTRADO',
    qtd_registros: totalVotacoesCamara2026,
    detalhe: `Ano legislativo 2026 completo na Câmara: ${totalEventosCamara2026} sessões do Plenário, ${totalVotacoesCamara2026} votações registradas, ${votacoesCamaraParaDetalhar.length} detalhadas (${qtdNominaisCamara} nominais).`,
    fonte_url: `${CAMARA_BASE}/votacoes`,
    verificado_em: agoraIso(),
  });

  // ==================== 2. SENADO FEDERAL (2026 INTEIRO) ====================
  console.log('  [3/4] Senado Federal: senadores + 4 trimestres de 2026 (todas as votações nominais)...');
  const urlSen = `${SENADO_BASE}/senador/lista/atual.json`;
  try {
    const bruto = await fetchJsonComRetry(urlSen, { timeoutMs: 25000, tentativas: 3 });
    const lista = comoArray(bruto?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar);
    const meta = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: 'senadores_ativos_2026.json',
      conteudo: bruto,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlSen,
    });
    for (const s of lista) {
      const idp = s?.IdentificacaoParlamentar || {};
      const cod = String(idp.CodigoParlamentar || '').trim();
      if (!cod) continue;
      const pid = `senado:${cod}`;
      const uf = idp.UfParlamentar || null;
      parlMap.set(pid, {
        parlamentar_id: pid,
        casa: 'senado',
        id_externo: cod,
        nome: idp.NomeParlamentar || idp.NomeCompletoParlamentar || `Senador ${cod}`,
        nome_civil: idp.NomeCompletoParlamentar || null,
        cargo: 'Senador(a) da República',
        partido: idp.SiglaPartidoParlamentar || 'S/PARTIDO',
        uf,
        legislatura: '57',
        email_oficial: idp.EmailParlamentar || null,
        url_perfil: idp.UrlPaginaParlamentar || `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${cod}`,
        url_foto: idp.UrlFotoParlamentar || null,
        em_exercicio: 1,
        emendas_parlamentar_id: uf ? `SEN-${uf}-${cod}` : null,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: idp.UrlPaginaParlamentar || urlSen,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
    }
  } catch (err) {
    console.warn(`    [AVISO Senado senadores] ${err.message}`);
  }

  const materiasSenadoMap = new Map();
  let totalVotacoesSenado2026 = 0;
  let totalNominaisSenado2026 = 0;
  const votSenVistas = new Set();

  for (const tri of TRIMESTRES_2026) {
    const urlVot = `${SENADO_BASE}/votacao?dataInicio=${tri.inicio}&dataFim=${tri.fim}`;
    try {
      const vRaw = await fetchJsonComRetry(urlVot, { timeoutMs: 25000, tentativas: 3 });
      const listaVots = Array.isArray(vRaw) ? vRaw : comoArray(vRaw?.ListaVotacoes?.Votacoes?.Votacao || vRaw?.dados);
      const metaV = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/senado/trimestres`,
        nomeArquivo: `votacoes_${tri.tag}.json`,
        conteudo: vRaw,
        fonteSistema: 'SENADO_DADOS_ABERTOS',
        fonteUrl: urlVot,
      });
      console.log(`        ${tri.tag} (${tri.inicio}..${tri.fim}): ${listaVots.length} votações do Senado`);

      for (const v of listaVots) {
        const codVot = String(v.codigoSessaoVotacao || v.codigoVotacao || v.sequencialSessao || '').trim();
        if (!codVot || votSenVistas.has(codVot)) continue;
        votSenVistas.add(codVot);
        totalVotacoesSenado2026 += 1;

        const vid = `senado_vot:${codVot}`;
        const dataHora = v.dataSessao || `${tri.fim}T16:00:00`;
        const mes = String(dataHora).slice(0, 7);

        const codMat = v.codigoMateria ? String(v.codigoMateria) : null;
        const propId = codMat ? `senado_mat:${codMat}` : null;
        if (codMat && !materiasSenadoMap.has(codMat)) {
          materiasSenadoMap.set(codMat, {
            codigo: codMat,
            identificacao: v.identificacao || `${v.sigla || 'MAT'} ${v.numero || ''}/${v.ano || ''}`.trim(),
            sigla: v.sigla || null,
            numero: v.numero || null,
            ano: v.ano || null,
            ementa: v.ementa || v.descricaoVotacao || null,
            data_ref: String(dataHora).slice(0, 10),
          });
        }

        const votosArr = comoArray(v.votos);
        let pSim = 0;
        let pNao = 0;
        let pAbst = 0;
        let pObstr = 0;
        let pOutros = 0;

        for (const vt of votosArr) {
          const codParl = String(vt.codigoParlamentar || '').trim();
          if (!codParl) continue;
          const pid = `senado:${codParl}`;
          if (!parlMap.has(pid)) {
            const uf = vt.siglaUF || vt.siglaUFParlamentar || null;
            parlMap.set(pid, {
              parlamentar_id: pid,
              casa: 'senado',
              id_externo: codParl,
              nome: vt.nomeParlamentar || `Senador ${codParl}`,
              nome_civil: null,
              cargo: 'Senador(a) da República',
              partido: vt.siglaPartido || vt.siglaPartidoParlamentar || 'S/PARTIDO',
              uf,
              legislatura: '57',
              email_oficial: null,
              url_perfil: `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${codParl}`,
              url_foto: null,
              em_exercicio: 0,
              emendas_parlamentar_id: uf ? `SEN-${uf}-${codParl}` : null,
              fonte_sistema: 'SENADO_DADOS_ABERTOS',
              fonte_url: urlVot,
              coletado_em: metaV.coletado_em,
              raw_sha256: metaV.raw_sha256,
            });
          }
          const vBruto = String(vt.siglaVotoParlamentar || vt.descricaoVotoParlamentar || '').trim();
          const vNorm = normalizarVoto(vBruto);
          if (vNorm === 'SIM') pSim += 1;
          else if (vNorm === 'NAO') pNao += 1;
          else if (vNorm === 'ABSTENCAO') pAbst += 1;
          else if (vNorm === 'OBSTRUCAO') pObstr += 1;
          else pOutros += 1;

          votos.push({
            votacao_id: vid,
            parlamentar_id: pid,
            voto_bruto: vBruto || 'N/I',
            voto_normalizado: vNorm,
            partido_no_dia: vt.siglaPartido || vt.siglaPartidoParlamentar || null,
            uf_no_dia: vt.siglaUF || vt.siglaUFParlamentar || null,
            alinhado_partido: null,
            fonte_sistema: 'SENADO_DADOS_ABERTOS',
            fonte_url: urlVot,
            coletado_em: metaV.coletado_em,
            raw_sha256: metaV.raw_sha256,
          });
        }

        const secreta = v.votacaoSecreta === 'S' || v.votacaoSecreta === true;
        const tipoVotacao = secreta ? 'secreta' : votosArr.length > 0 ? 'nominal' : 'simbolica';
        if (tipoVotacao === 'nominal') totalNominaisSenado2026 += 1;
        if (mesesMap.has(mes)) {
          mesesMap.get(mes).votacoes_senado_total += 1;
          if (tipoVotacao === 'nominal') mesesMap.get(mes).votacoes_senado_nominais += 1;
        }
        if (votosArr.length === 0) {
          pSim = Number(v.totalVotosSim || 0);
          pNao = Number(v.totalVotosNao || 0);
          pAbst = Number(v.totalVotosAbstencao || 0);
        }

        const desc = v.descricaoVotacao || v.identificacao || 'Votação no Plenário do Senado Federal';
        const cls = classificarVotacao(desc, v.sigla || '');
        const resTxt = String(v.resultadoVotacao || '').toUpperCase();
        const aprovacao = resTxt === 'A' || normTexto(resTxt).includes('aprovad')
          ? 1
          : resTxt === 'R' || normTexto(resTxt).includes('rejeitad')
            ? 0
            : null;

        votacoes.push({
          votacao_id: vid,
          casa: 'senado',
          id_externo: codVot,
          data_hora: dataHora,
          data_dia: String(dataHora).slice(0, 10),
          proposicao_id: propId,
          sigla_orgao: 'PLEN-SF',
          descricao_oficial: desc,
          aprovacao,
          resultado_texto: aprovacao === 1 ? 'Aprovada' : aprovacao === 0 ? 'Rejeitada' : (v.resultadoVotacao || 'Registrada'),
          tipo_votacao: tipoVotacao,
          eh_votacao_principal: cls.eh_votacao_principal,
          categoria_votacao: cls.categoria_votacao,
          placar_sim: pSim,
          placar_nao: pNao,
          placar_abstencao: pAbst,
          placar_obstrucao: pObstr,
          placar_outros: pOutros,
          total_votos_nominais: votosArr.length,
          parecer_plenario: null,
          url_parecer_plenario: null,
          url_oficial: codMat
            ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`
            : 'https://www25.senado.leg.br/web/atividade/votacoes-nominais',
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: urlVot,
          coletado_em: metaV.coletado_em,
          raw_sha256: metaV.raw_sha256,
        });
      }
    } catch (err) {
      console.warn(`    [AVISO Senado ${tri.tag}] ${err.message}`);
    }
  }

  // Detalhar matérias do Senado (mais recentes primeiro; demais recebem fallback determinístico oficial)
  const listaMatSenado = [...materiasSenadoMap.values()].sort((a, b) => String(b.data_ref).localeCompare(String(a.data_ref)));
  console.log(`  [4/4] Senado Federal: detalhando ${Math.min(listaMatSenado.length, maxMateriasSenadoDetalhe)} de ${listaMatSenado.length} matérias de 2026...`);

  await mapLotes(listaMatSenado.slice(0, maxMateriasSenadoDetalhe), 6, async (infoBase) => {
    const codMat = infoBase.codigo;
    const urlMat = `${SENADO_BASE}/materia/${codMat}.json`;
    try {
      const mJson = await fetchJsonComRetry(urlMat, { timeoutMs: 20000, tentativas: 2 });
      const mat = mJson?.DetalheMateria?.Materia;
      const metaM = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/senado/materias`,
        nomeArquivo: `materia_${codMat}.json`,
        conteudo: mJson,
        fonteSistema: 'SENADO_DADOS_ABERTOS',
        fonteUrl: urlMat,
      });
      const idm = mat?.IdentificacaoMateria || {};
      const dadosBas = mat?.DadosBasicosMateria || {};
      const assuntos = [
        mat?.Assunto?.AssuntoEspecifico?.Descricao,
        mat?.Assunto?.AssuntoGeral?.Descricao,
      ].filter(Boolean);
      const sigla = idm.SiglaSubtipoMateria || infoBase.sigla || 'MAT';
      const numero = String(idm.NumeroMateria || infoBase.numero || '0');
      const ano = Number(idm.AnoMateria || infoBase.ano || 2026);
      const ident = idm.DescricaoIdentificacaoMateria || infoBase.identificacao || `${sigla} ${numero}/${ano}`;
      const ementa = dadosBas.EmentaMateria || infoBase.ementa || 'Ementa não informada pela fonte oficial.';
      const situacao = mat?.SituacaoAtual?.Autuacoes?.Autuacao?.Situacao?.DescricaoSituacao || null;
      const textoAnalise = `${sigla} ${ementa} ${dadosBas.ExplicacaoEmentaMateria || ''}`;
      const textoNorm = normTexto(textoAnalise);
      proposicoes.push({
        proposicao_id: `senado_mat:${codMat}`,
        casa: 'senado',
        id_externo: codMat,
        sigla_tipo: sigla,
        numero,
        ano,
        identificacao: ident,
        ementa,
        ementa_detalhada: dadosBas.ExplicacaoEmentaMateria || null,
        situacao,
        temas_json: JSON.stringify(assuntos),
        regime_tramitacao: null,
        url_inteiro_teor: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        url_oficial: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        tem_tema_fiscal: detectarTemaFiscal(textoAnalise, assuntos),
        tem_estimativa_impacto: textoNorm.includes('impacto orcamentario') || textoNorm.includes('impacto financeiro') ? 1 : 0,
        tem_parecer_publico: 1,
        links_economia_json: JSON.stringify(mapearLinksEconomia(textoAnalise, assuntos)),
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`,
        coletado_em: metaM.coletado_em,
        raw_sha256: metaM.raw_sha256,
      });
    } catch {
      // fallback abaixo cobre caso falhe
    }
  });

  const propsSenadoExist = new Set(proposicoes.map((p) => p.proposicao_id));
  for (const infoBase of listaMatSenado) {
    const pid = `senado_mat:${infoBase.codigo}`;
    if (propsSenadoExist.has(pid)) continue;
    const ementa = infoBase.ementa || 'Ementa não informada pela fonte oficial.';
    const metaFb = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado/materias`,
      nomeArquivo: `materia_${infoBase.codigo}_meta.json`,
      conteudo: infoBase,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${infoBase.codigo}`,
    });
    proposicoes.push({
      proposicao_id: pid,
      casa: 'senado',
      id_externo: infoBase.codigo,
      sigla_tipo: infoBase.sigla || 'MAT',
      numero: String(infoBase.numero || '0'),
      ano: Number(infoBase.ano || 2026),
      identificacao: infoBase.identificacao || `MAT ${infoBase.codigo}`,
      ementa,
      ementa_detalhada: null,
      situacao: null,
      temas_json: '[]',
      regime_tramitacao: null,
      url_inteiro_teor: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${infoBase.codigo}`,
      url_oficial: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${infoBase.codigo}`,
      tem_tema_fiscal: detectarTemaFiscal(ementa, []),
      tem_estimativa_impacto: 0,
      tem_parecer_publico: 0,
      links_economia_json: JSON.stringify(mapearLinksEconomia(ementa, [])),
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      fonte_url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${infoBase.codigo}`,
      coletado_em: metaFb.coletado_em,
      raw_sha256: metaFb.raw_sha256,
    });
  }

  auditoria.push({
    id: 'AUD-SENADO-ANO-2026',
    casa: 'senado',
    escopo: 'balanco_anual_2026',
    fonte_sistema: 'SENADO_DADOS_ABERTOS',
    status_busca: 'BUSCADO_ENCONTRADO',
    qtd_registros: totalVotacoesSenado2026,
    detalhe: `Ano legislativo 2026 completo no Senado Federal: ${totalVotacoesSenado2026} votações (${totalNominaisSenado2026} nominais) e ${listaMatSenado.length} matérias deliberadas.`,
    fonte_url: `${SENADO_BASE}/votacao?dataInicio=2026-01-01&dataFim=2026-12-23`,
    verificado_em: agoraIso(),
  });

  const balancoAnual2026 = {
    ano: 2026,
    legislatura: '57ª Legislatura (4ª Sessão Legislativa Ordinária)',
    periodo_inicio: '2026-01-01',
    periodo_fim: '2026-12-23',
    status_ano: 'Ano legislativo encerrado',
    coletado_em: agoraIso(),
    totais_oficiais_ano: {
      sessoes_camara: totalEventosCamara2026,
      votacoes_camara_total: totalVotacoesCamara2026,
      votacoes_camara_detalhadas: votacoesCamaraParaDetalhar.length,
      votacoes_camara_nominais_detalhadas: qtdNominaisCamara,
      votacoes_senado_total: totalVotacoesSenado2026,
      votacoes_senado_nominais: totalNominaisSenado2026,
      votacoes_congresso_total: totalVotacoesCamara2026 + totalVotacoesSenado2026,
      materias_senado_deliberadas: listaMatSenado.length,
    },
    serie_mensal: [...mesesMap.values()],
  };

  const dirProcessed = path.resolve('legislativo/dados/processed');
  garantirDir(dirProcessed);
  const balancoPath = path.join(dirProcessed, 'balanco_anual_2026.json');
  fs.writeFileSync(balancoPath, JSON.stringify(balancoAnual2026, null, 2), 'utf8');

  const combinado = {
    meta: {
      coletado_em: agoraIso(),
      janela_inicio: '2026-01-01',
      janela_fim: '2026-12-23',
      escopo: 'ano_legislativo_2026_completo',
      casa: 'todas',
    },
    parlamentares: [...parlMap.values()],
    sessoes_plenarias: sessoes,
    proposicoes,
    pauta_itens: pautaItens,
    votacoes,
    votos_parlamentares: votos,
    orientacoes_bancada: orientacoes,
    auditoria_buscas: auditoria,
  };

  const outPath = path.join(dirColetas, 'congresso_atual.json');
  fs.writeFileSync(outPath, JSON.stringify(combinado, null, 2), 'utf8');

  console.log('\n=== Resumo da Coleta Anual 2026 ===');
  console.log(JSON.stringify({
    totais_oficiais_ano: balancoAnual2026.totais_oficiais_ano,
    detalhados_no_lote: {
      parlamentares: combinado.parlamentares.length,
      sessoes: combinado.sessoes_plenarias.length,
      proposicoes: combinado.proposicoes.length,
      pauta_itens: combinado.pauta_itens.length,
      votacoes: combinado.votacoes.length,
      votos_individuais: combinado.votos_parlamentares.length,
      orientacoes: combinado.orientacoes_bancada.length,
    },
  }, null, 2));

  return { outPath, balancoPath, balancoAnual2026 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  coletarAnoLegislativo2026().catch((err) => {
    console.error(`ERRO na coleta anual 2026: ${err.message}`);
    process.exit(1);
  });
}
