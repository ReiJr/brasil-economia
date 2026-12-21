import {
  agoraIso,
  classificarVotacao,
  comoArray,
  fetchJsonComRetry,
  normTexto,
  normalizarOrientacao,
  normalizarVoto,
  salvarRaw,
} from './util.mjs';

const CAMARA_BASE = 'https://dadosabertos.camara.leg.br/api/v2';

const TERMOS_FISCAIS = [
  'financas publicas',
  'orcamento',
  'tributacao',
  'tributario',
  'imposto',
  'credito extraordinario',
  'ldo',
  'loa',
  'ppa',
  'divida publica',
  'responsabilidade fiscal',
  'renuncia de receita',
  'isencao',
  'salario minimo',
  'previdencia',
  'economia',
];

export function detectarTemaFiscal(texto, temas = []) {
  const combinado = normTexto(`${texto} ${temas.join(' ')}`);
  return TERMOS_FISCAIS.some((t) => combinado.includes(t)) ? 1 : 0;
}

export function mapearLinksEconomia(texto, temas = []) {
  const c = normTexto(`${texto} ${temas.join(' ')}`);
  const links = [];
  if (c.includes('orcamento') || c.includes('fiscal') || c.includes('teto') || c.includes('arcabouco') || c.includes('ldo') || c.includes('loa')) {
    links.push({ id: 'estudo_04', titulo: 'A Década dos Tetos (EC 95, LC 200 e EC 143)', url: '../economia/index.html?tab=tab-tetos' });
  }
  if (c.includes('juros') || c.includes('selic') || c.includes('divida') || c.includes('banco central') || c.includes('monetaria')) {
    links.push({ id: 'estudo_05', titulo: 'Superávit/Déficit vs. Juros: Brasil e 16 Países', url: '../economia/index.html?tab=tab-juros' });
  }
  if (c.includes('salario minimo') || c.includes('produtividade') || c.includes('poupanca') || c.includes('trabalho') || c.includes('previdencia')) {
    links.push({ id: 'estudo_06', titulo: 'Produtividade, Poupança e Salário Mínimo', url: '../economia/index.html?tab=tab-estudo06' });
  }
  if (c.includes('tribut') || c.includes('imposto') || c.includes('economia') || c.includes('investimento')) {
    links.push({ id: 'estudo_01', titulo: 'O Brasil em Números (1989–2026)', url: '../economia/index.html?tab=tab-brasil' });
  }
  return links;
}

async function buscarTodasPaginasCamara(urlInicial, maxPaginas = 8) {
  const todos = [];
  let url = urlInicial;
  let pag = 0;
  while (url && pag < maxPaginas) {
    pag += 1;
    const json = await fetchJsonComRetry(url, { timeoutMs: 25000, tentativas: 3 });
    const dados = comoArray(json?.dados);
    todos.push(...dados);
    const nextLink = comoArray(json?.links).find((l) => l?.rel === 'next')?.href || null;
    url = nextLink && dados.length > 0 ? nextLink : null;
  }
  return todos;
}

export async function coletarCamara({
  dataInicio,
  dataFim,
  dataFimPauta,
  maxVotacoesDetalhe = 45,
  maxProposicoesPauta = 35,
  maxSessoesPauta = 12,
  dirRaw,
  subpastaRaw,
}) {
  const resultado = {
    parlamentares: [],
    sessoes: [],
    pauta_itens: [],
    proposicoes: [],
    votacoes: [],
    votos: [],
    orientacoes: [],
    auditoria: [],
  };

  const propIdsVotacoes = new Set();
  const propIdsPauta = new Set();
  const propFallbackMeta = new Map();
  const parlMap = new Map();

  // 1. Deputados em exercício (todas as páginas)
  const urlDeps = `${CAMARA_BASE}/deputados?itens=100&ordem=ASC&ordenarPor=nome`;
  try {
    const deps = await buscarTodasPaginasCamara(urlDeps, 8);
    const meta = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: 'deputados_ativos.json',
      conteudo: { fonte: urlDeps, total: deps.length, dados: deps },
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlDeps,
    });
    for (const d of deps) {
      const idNum = String(d.id);
      const pid = `camara:${idNum}`;
      const reg = {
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
      };
      parlMap.set(pid, reg);
    }
    resultado.auditoria.push({
      id: `AUD-CAMARA-DEPS-${dataFim}`,
      casa: 'camara',
      escopo: 'deputados_ativos',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: deps.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: deps.length,
      detalhe: `Cadastro oficial de deputados em exercício na Câmara dos Deputados (${deps.length} registros).`,
      fonte_url: urlDeps,
      verificado_em: meta.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-CAMARA-DEPS-${dataFim}`,
      casa: 'camara',
      escopo: 'deputados_ativos',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar deputados na Câmara API v2: ${err.message}`,
      fonte_url: urlDeps,
      verificado_em: agoraIso(),
    });
  }

  // 2. Eventos / Sessões do Plenário (idOrgao=180)
  const urlEv = `${CAMARA_BASE}/eventos?dataInicio=${dataInicio}&dataFim=${dataFimPauta}&idOrgao=180&itens=50&ordem=DESC&ordenarPor=dataHoraInicio`;
  try {
    const evJson = await fetchJsonComRetry(urlEv, { timeoutMs: 25000, tentativas: 3 });
    const evs = comoArray(evJson?.dados);
    const metaEv = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: `eventos_plenario_${dataInicio}_${dataFimPauta}.json`,
      conteudo: evJson,
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlEv,
    });

    for (const ev of evs) {
      const sid = `camara_ev:${ev.id}`;
      resultado.sessoes.push({
        id: sid,
        casa: 'camara',
        data_inicio: ev.dataHoraInicio || `${dataInicio}T00:00`,
        data_fim: ev.dataHoraFim || null,
        tipo_evento: ev.descricaoTipo || 'Sessão Plenária',
        situacao: ev.situacao || null,
        orgao: comoArray(ev.orgaos).map((o) => o.sigla || o.nome).filter(Boolean).join(', ') || 'PLEN',
        descricao: ev.descricao || ev.descricaoTipo || 'Sessão do Plenário da Câmara',
        url_oficial: ev.uri ? `https://www.camara.leg.br/evento-legislativo/${ev.id}` : urlEv,
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
        coletado_em: metaEv.coletado_em,
        raw_sha256: metaEv.raw_sha256,
      });
    }

    // Buscar pauta das sessões mais recentes/futuras (priorizando sessões deliberativas)
    const sessoesDelib = evs
      .filter((e) => !normTexto(e.descricaoTipo).includes('solene'))
      .slice(0, maxSessoesPauta);

    for (const ev of sessoesDelib) {
      const urlPauta = `${CAMARA_BASE}/eventos/${ev.id}/pauta`;
      try {
        const pJson = await fetchJsonComRetry(urlPauta, { timeoutMs: 20000, tentativas: 2 });
        const itens = comoArray(pJson?.dados);
        if (itens.length === 0) continue;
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
            propIdsPauta.add(String(propObj.id));
            if (!propFallbackMeta.has(String(propObj.id))) propFallbackMeta.set(String(propObj.id), propObj);
          }
          const relatorId = it.relator?.id ? `camara:${it.relator.id}` : null;
          if (it.relator?.id && !parlMap.has(relatorId)) {
            parlMap.set(relatorId, {
              parlamentar_id: relatorId,
              casa: 'camara',
              id_externo: String(it.relator.id),
              nome: it.relator.nome || `Deputado ${it.relator.id}`,
              nome_civil: null,
              cargo: 'Deputado(a) Federal',
              partido: it.relator.siglaPartido || 'S/PARTIDO',
              uf: it.relator.siglaUf || null,
              legislatura: '57',
              email_oficial: null,
              url_perfil: `https://www.camara.leg.br/deputados/${it.relator.id}`,
              url_foto: it.relator.urlFoto || null,
              em_exercicio: 1,
              emendas_parlamentar_id: it.relator.siglaUf ? `DEP-${it.relator.siglaUf}-${it.relator.id}` : null,
              fonte_sistema: 'CAMARA_DADOS_ABERTOS',
              fonte_url: urlPauta,
              coletado_em: metaP.coletado_em,
              raw_sha256: metaP.raw_sha256,
            });
          }
          resultado.pauta_itens.push({
            id: `camara_pauta:${ev.id}:${it.ordem || resultado.pauta_itens.length + 1}`,
            sessao_id: `camara_ev:${ev.id}`,
            proposicao_id: propId,
            ordem: Number(it.ordem || 0) || null,
            titulo_item: it.titulo || (propObj ? `${propObj.siglaTipo} ${propObj.numero}/${propObj.ano}` : 'Item de pauta'),
            regime: it.regime || null,
            situacao_item: it.situacaoItem || null,
            relator_nome: it.relator?.nome || null,
            relator_parlamentar_id: relatorId,
            fonte_sistema: 'CAMARA_DADOS_ABERTOS',
            fonte_url: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
            coletado_em: metaP.coletado_em,
            raw_sha256: metaP.raw_sha256,
          });
        }
      } catch {
        // Ignora pauta indisponível em sessão pontual
      }
    }

    resultado.auditoria.push({
      id: `AUD-CAMARA-EVENTOS-${dataFim}`,
      casa: 'camara',
      escopo: `eventos_plenario_${dataInicio}_${dataFimPauta}`,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: evs.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: evs.length,
      detalhe: `${evs.length} sessões do Plenário da Câmara e ${resultado.pauta_itens.length} itens de pauta coletados.`,
      fonte_url: urlEv,
      verificado_em: metaEv.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-CAMARA-EVENTOS-${dataFim}`,
      casa: 'camara',
      escopo: `eventos_plenario_${dataInicio}_${dataFimPauta}`,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar eventos do Plenário da Câmara: ${err.message}`,
      fonte_url: urlEv,
      verificado_em: agoraIso(),
    });
  }

  // 3. Votações do Plenário (idOrgao=180)
  const urlVots = `${CAMARA_BASE}/votacoes?dataInicio=${dataInicio}&dataFim=${dataFim}&idOrgao=180&itens=100&ordem=DESC&ordenarPor=dataHoraRegistro`;
  try {
    const vJson = await fetchJsonComRetry(urlVots, { timeoutMs: 25000, tentativas: 3 });
    const votsBrutas = comoArray(vJson?.dados);
    const metaV = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: `votacoes_plenario_${dataInicio}_${dataFim}.json`,
      conteudo: vJson,
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlVots,
    });

    // Prioriza votações com resultado definido (aprovacao !== null) ou descrição relevante
    const candidatas = votsBrutas.slice(0, maxVotacoesDetalhe);
    let qtdNominais = 0;

    for (const v of candidatas) {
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
        // Segue com metadado básico da listagem
      }

      // Associar proposição principal afetada ou objeto
      const propCand =
        comoArray(det?.proposicoesAfetadas)[0] ||
        comoArray(det?.objetosPossiveis)[0] ||
        null;
      const propId = propCand?.id ? `camara_prop:${propCand.id}` : null;
      if (propCand?.id) {
        propIdsVotacoes.add(String(propCand.id));
        propFallbackMeta.set(String(propCand.id), propCand);
      }

      // Contabilizar placar determinístico a partir dos votos nominais individuais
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

        resultado.votos.push({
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
        resultado.orientacoes.push({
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
      if (tipoVotacao === 'nominal') qtdNominais += 1;

      const descricaoOficial = det?.descricao || v.descricao || 'Votação em Plenário';
      const cls = classificarVotacao(descricaoOficial, propCand?.siglaTipo || '');
      const dataHora = det?.dataHoraRegistro || v.dataHoraRegistro || `${v.data || dataFim}T00:00:00`;
      const aprovacao = det?.aprovacao ?? v.aprovacao ?? null;

      const ultApres = det?.ultimaApresentacaoProposicao || null;
      const parecerPlenario = ultApres?.descricao ? String(ultApres.descricao).replace(/\r\n/g, '\n').trim() : null;
      const idPropCitada = ultApres?.uriProposicaoCitada ? String(ultApres.uriProposicaoCitada).match(/proposicoes\/(\d+)/)?.[1] : null;
      const urlParecerPlenario = idPropCitada
        ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idPropCitada}`
        : null;

      resultado.votacoes.push({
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
        url_parecer_plenario: urlParecerPlenario,
        url_oficial: `https://www.camara.leg.br/presenca-comissoes/votacao-portal?reuniao=${v.idEvento || ''}&itemVotacao=${v.id}`,
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: urlDet,
        coletado_em: coletadoDet,
        raw_sha256: hashDet,
      });
    }

    resultado.auditoria.push({
      id: `AUD-CAMARA-VOTACOES-${dataFim}`,
      casa: 'camara',
      escopo: `votacoes_plenario_${dataInicio}_${dataFim}`,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: votsBrutas.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: resultado.votacoes.length,
      detalhe: `${resultado.votacoes.length} votações do Plenário detalhadas (${qtdNominais} nominais, ${resultado.votos.length} votos individuais) de ${votsBrutas.length} retornadas.`,
      fonte_url: urlVots,
      verificado_em: metaV.coletado_em,
    });
  } catch (err) {
    resultado.auditoria.push({
      id: `AUD-CAMARA-VOTACOES-${dataFim}`,
      casa: 'camara',
      escopo: `votacoes_plenario_${dataInicio}_${dataFim}`,
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Erro ao consultar votações da Câmara: ${err.message}`,
      fonte_url: urlVots,
      verificado_em: agoraIso(),
    });
  }

  // 4. Detalhar 100% das proposições das votações + lote prioritário da pauta
  const pautaExtras = [...propIdsPauta].filter((id) => !propIdsVotacoes.has(id)).slice(0, maxProposicoesPauta);
  const listaPropIds = [...propIdsVotacoes, ...pautaExtras];
  for (const idExt of listaPropIds) {
    const urlProp = `${CAMARA_BASE}/proposicoes/${idExt}`;
    const urlTemas = `${CAMARA_BASE}/proposicoes/${idExt}/temas`;
    try {
      const [pRes, tRes] = await Promise.all([
        fetchJsonComRetry(urlProp, { timeoutMs: 20000, tentativas: 2 }),
        fetchJsonComRetry(urlTemas, { timeoutMs: 15000, tentativas: 2 }).catch(() => ({ dados: [] })),
      ]);
      const p = pRes?.dados || propFallbackMeta.get(idExt);
      if (!p?.id) continue;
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
      const temFiscal = detectarTemaFiscal(textoAnalise, temas);
      const linksEco = mapearLinksEconomia(textoAnalise, temas);
      const regime = p.statusProposicao?.regime || null;
      const situacao = p.statusProposicao?.descricaoSituacao || p.statusProposicao?.descricaoTramitacao || null;
      const textoNorm = normTexto(`${ementa} ${p.ementaDetalhada || ''} ${p.statusProposicao?.despacho || ''}`);
      const temEstImp =
        textoNorm.includes('impacto orcamentario') ||
        textoNorm.includes('impacto financeiro') ||
        textoNorm.includes('adequacao financeira') ||
        textoNorm.includes('art 113')
          ? 1
          : 0;
      const temParecer = p.urlInteiroTeor || normTexto(situacao).includes('parecer') ? 1 : 0;

      resultado.proposicoes.push({
        proposicao_id: `camara_prop:${p.id}`,
        casa: 'camara',
        id_externo: String(p.id),
        sigla_tipo: p.siglaTipo || 'PROP',
        numero: String(p.numero || '0'),
        ano: Number(p.ano || new Date().getUTCFullYear()),
        identificacao: `${p.siglaTipo || 'PROP'} ${p.numero || ''}/${p.ano || ''}`.trim(),
        ementa,
        ementa_detalhada: p.ementaDetalhada || null,
        situacao,
        temas_json: JSON.stringify(temas),
        regime_tramitacao: regime,
        url_inteiro_teor: p.urlInteiroTeor || null,
        url_oficial: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${p.id}`,
        tem_tema_fiscal: temFiscal,
        tem_estimativa_impacto: temEstImp,
        tem_parecer_publico: temParecer,
        links_economia_json: JSON.stringify(linksEco),
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${p.id}`,
        coletado_em: metaP.coletado_em,
        raw_sha256: metaP.raw_sha256,
      });
    } catch {
      // Continua nas demais proposições
    }
  }

  resultado.parlamentares = [...parlMap.values()];
  return resultado;
}
