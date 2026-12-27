import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  comoArray,
  fetchJsonComRetry,
  garantirDir,
  normTexto,
  salvarRaw,
} from './util.mjs';
import { obterInfoComissao, obterPapelCargoMesa } from './catalogo_comissoes.mjs';

const CAMARA_BASE = 'https://dadosabertos.camara.leg.br/api/v2';
const SENADO_BASE = 'https://legis.senado.leg.br/dadosabertos';

const TRIMESTRES_CAMARA_2026 = [
  { inicio: '2026-01-01', fim: '2026-03-31' },
  { inicio: '2026-04-01', fim: '2026-06-30' },
  { inicio: '2026-07-01', fim: '2026-09-30' },
  { inicio: '2026-10-01', fim: '2026-12-27' },
];

const TRIMESTRES_SENADO_2026 = [
  { inicio: '20260101', fim: '20260331' },
  { inicio: '20260401', fim: '20260630' },
  { inicio: '20260701', fim: '20260930' },
  { inicio: '20261001', fim: '20261227' },
];

function ordemCargoMesa(cargo = '') {
  const c = normTexto(cargo);
  if (c === 'presidente') return 1;
  if (c.includes('1') && c.includes('vice')) return 2;
  if (c.includes('2') && c.includes('vice')) return 3;
  if (c.includes('3') && c.includes('vice')) return 4;
  if (c.includes('1') && c.includes('secret')) return 5;
  if (c.includes('2') && c.includes('secret')) return 6;
  if (c.includes('3') && c.includes('secret')) return 7;
  if (c.includes('4') && c.includes('secret')) return 8;
  if (c.includes('suplente')) return 12;
  return 20;
}

function ehCargoLiderancaComissao(cargo = '') {
  const c = normTexto(cargo);
  return c.includes('presidente') || c.includes('vice');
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

function filtrarMembrosAtuaisCamara(membrosRaw) {
  // Em /orgaos/{id}/membros, prioriza registros sem dataFim (mandato ativo agora).
  // Se todos tiverem dataFim (ex.: fim de sessão legislativa), pega a dataFim mais recente de 2026.
  const ativos = membrosRaw.filter((m) => !m.dataFim);
  const base = ativos.length > 0 ? ativos : membrosRaw;

  // Deduplica por (id parlamentar + titulo) mantendo o registro mais recente
  const mapa = new Map();
  for (const m of base) {
    if (!m.id) continue;
    const chave = `${m.id}|${normTexto(m.titulo || 'Titular')}`;
    const ant = mapa.get(chave);
    if (!ant || String(m.dataInicio || '') > String(ant.dataInicio || '')) {
      mapa.set(chave, m);
    }
  }
  return [...mapa.values()];
}

function extrairPartidoUfBancada(bancada = '') {
  const m = String(bancada || '').match(/\(([^/()-]+)-([A-Z]{2})\)/);
  if (m) return { partido: m[1].trim(), uf: m[2].trim() };
  return { partido: null, uf: null };
}

function limparPrefixoSenador(nome = '') {
  return String(nome || '').replace(/^(?:Senadora?|Deputad[oa])\s+/i, '').trim();
}

export async function coletarComissoesELiderancas({
  dirRaw = path.resolve('legislativo/dados/raw'),
  dirColetas = path.resolve('legislativo/dados/coletas'),
} = {}) {
  const subpastaRaw = 'coleta_comissoes_2026';
  garantirDir(dirRaw);
  garantirDir(dirColetas);

  console.log('\n====================================================================');
  console.log('=== Agente 1 Legislativo: Lideranças & Comissões Permanentes 2026 ===');
  console.log('====================================================================');

  const liderancasMesa = [];
  const comissoes = [];
  const comissoesMembros = [];
  const comissoesAtividades = [];
  const auditoria = [];

  // ==================== 1. MESA DIRETORA DA CÂMARA (id=4) ====================
  console.log('  [1/4] Câmara dos Deputados: Mesa Diretora atual (Presidente, Vices e Secretários)...');
  const urlMesaCamara = `${CAMARA_BASE}/orgaos/4/membros?dataInicio=2025-02-01&dataFim=2026-12-27&itens=100`;
  try {
    const mJson = await fetchJsonComRetry(urlMesaCamara, { timeoutMs: 25000, tentativas: 3 });
    const metaM = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: 'mesa_diretora_camara.json',
      conteudo: mJson,
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlMesaCamara,
    });
    const atuais = filtrarMembrosAtuaisCamara(comoArray(mJson?.dados));
    // Se um deputado acumular Titular + cargo específico, manter o cargo específico
    const porDep = new Map();
    for (const m of atuais) {
      const cargo = m.titulo || 'Membro da Mesa';
      const ord = ordemCargoMesa(cargo);
      const ant = porDep.get(String(m.id));
      if (!ant || ord < ant.ordem_cargo) {
        porDep.set(String(m.id), { m, cargo, ordem_cargo: ord });
      }
    }
    const ordenados = [...porDep.values()].sort((a, b) => a.ordem_cargo - b.ordem_cargo);
    for (const { m, cargo, ordem_cargo } of ordenados) {
      if (normTexto(cargo) === 'titular') continue;
      liderancasMesa.push({
        id: `camara_mesa:${m.id}:${ordem_cargo}`,
        casa: 'camara',
        cargo,
        ordem_cargo,
        parlamentar_id: `camara:${m.id}`,
        nome: m.nome,
        partido: m.siglaPartido || 'S/P',
        uf: m.siglaUf || null,
        url_perfil: `https://www.camara.leg.br/deputados/${m.id}`,
        data_inicio: m.dataInicio || null,
        papel_cidadao: obterPapelCargoMesa(cargo),
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: 'https://www.camara.leg.br/deputados/mesa-diretora',
        coletado_em: metaM.coletado_em,
        raw_sha256: metaM.raw_sha256,
      });
    }
    console.log(`        Mesa Diretora da Câmara: ${liderancasMesa.filter((x) => x.casa === 'camara').length} cargos carregados`);
    auditoria.push({
      id: 'AUD-CAMARA-MESA-2026',
      casa: 'camara',
      escopo: 'mesa_diretora_atual',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'BUSCADO_ENCONTRADO',
      qtd_registros: liderancasMesa.filter((x) => x.casa === 'camara').length,
      detalhe: 'Mesa Diretora da Câmara dos Deputados (Presidente, Vices e Secretários).',
      fonte_url: urlMesaCamara,
      verificado_em: metaM.coletado_em,
    });
  } catch (err) {
    console.warn(`    [AVISO Mesa Câmara] ${err.message}`);
  }

  // ==================== 2. MESA DIRETORA DO SENADO (/composicao/mesaSF) ====================
  console.log('  [2/4] Senado Federal: Mesa Diretora atual (Presidente, Vices e Secretários)...');
  const urlMesaSen = `${SENADO_BASE}/composicao/mesaSF`;
  try {
    const msJson = await fetchJsonComRetry(urlMesaSen, { timeoutMs: 25000, tentativas: 3 });
    const metaMs = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: 'mesa_diretora_senado.json',
      conteudo: msJson,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlMesaSen,
    });
    const colMesa = comoArray(msJson?.MesaSenado?.Colegiados?.Colegiado)[0] || {};
    const cargosMesa = comoArray(colMesa?.Cargos?.Cargo);
    for (const c of cargosMesa) {
      const cargoBruto = Array.isArray(c.Cargo) ? c.Cargo[0] : c.Cargo;
      const cargo = String(cargoBruto || 'Membro da Mesa')
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .replace(/º\s+Vice-Presidente/i, 'º Vice-Presidente')
        .replace(/ª\s+Secretária/i, 'ª Secretária')
        .replace(/º\s+Secretário/i, 'º Secretário');
      const nome = limparPrefixoSenador(c.NomeParlamentar || '');
      if (!nome) continue;
      const cod = String(c.Http || c.CodigoParlamentar || '').trim();
      const { partido, uf } = extrairPartidoUfBancada(c.Bancada || '');
      const ord = Number(c.NumeroOrdemImpressao || ordemCargoMesa(cargo));
      liderancasMesa.push({
        id: `senado_mesa:${cod || normTexto(nome)}:${ord}`,
        casa: 'senado',
        cargo,
        ordem_cargo: ord,
        parlamentar_id: cod ? `senado:${cod}` : null,
        nome,
        partido: partido || 'S/P',
        uf: uf || null,
        url_perfil: cod ? `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${cod}` : 'https://www25.senado.leg.br/web/senadores/mesa-do-senado',
        data_inicio: null,
        papel_cidadao: obterPapelCargoMesa(cargo),
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: 'https://www25.senado.leg.br/web/senadores/mesa-do-senado',
        coletado_em: metaMs.coletado_em,
        raw_sha256: metaMs.raw_sha256,
      });
    }
    console.log(`        Mesa Diretora do Senado: ${liderancasMesa.filter((x) => x.casa === 'senado').length} cargos carregados`);
    auditoria.push({
      id: 'AUD-SENADO-MESA-2026',
      casa: 'senado',
      escopo: 'mesa_diretora_atual',
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: liderancasMesa.some((x) => x.casa === 'senado') ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: liderancasMesa.filter((x) => x.casa === 'senado').length,
      detalhe: 'Mesa Diretora do Senado Federal (Presidente, Vices e Secretários).',
      fonte_url: urlMesaSen,
      verificado_em: metaMs.coletado_em,
    });
  } catch (err) {
    console.warn(`    [AVISO Mesa Senado] ${err.message}`);
  }

  // ==================== 3. COMISSÕES PERMANENTES DA CÂMARA (2026) ====================
  console.log('  [3/4] Câmara dos Deputados: Comissões Permanentes, presidências, membros, reuniões e votações 2026...');
  const urlComCamara = `${CAMARA_BASE}/orgaos?codTipoOrgao=2&itens=100&ordem=ASC&ordenarPor=sigla`;
  try {
    const cJson = await fetchJsonComRetry(urlComCamara, { timeoutMs: 25000, tentativas: 3 });
    const metaC = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/camara`,
      nomeArquivo: 'comissoes_permanentes_camara.json',
      conteudo: cJson,
      fonteSistema: 'CAMARA_DADOS_ABERTOS',
      fonteUrl: urlComCamara,
    });
    const listaComs = comoArray(cJson?.dados).filter((o) => o?.id && o?.sigla);
    console.log(`        Encontradas ${listaComs.length} comissões permanentes na Câmara. Coletando membros + 2026...`);

    await mapLotes(listaComs, 5, async (org) => {
      const comId = `camara_com:${org.id}`;
      const info = obterInfoComissao(org.sigla, org.nome || org.apelido);
      const urlMem = `${CAMARA_BASE}/orgaos/${org.id}/membros?dataInicio=2026-01-01&dataFim=2026-12-27&itens=100`;
      const urlEv = `${CAMARA_BASE}/orgaos/${org.id}/eventos?dataInicio=2026-01-01&dataFim=2026-12-27&itens=100&ordem=DESC&ordenarPor=dataHoraInicio`;

      const urlOrgDet = `${CAMARA_BASE}/orgaos/${org.id}`;
      const [orgDetRes, memRes, evRes, ...votTriRes] = await Promise.all([
        fetchJsonComRetry(urlOrgDet, { timeoutMs: 15000, tentativas: 2 }).catch(() => ({ dados: {} })),
        fetchJsonComRetry(urlMem, { timeoutMs: 20000, tentativas: 2 }).catch(() => ({ dados: [] })),
        fetchJsonComRetry(urlEv, { timeoutMs: 20000, tentativas: 2 }).catch(() => ({ dados: [] })),
        ...TRIMESTRES_CAMARA_2026.map((t) =>
          fetchJsonComRetry(
            `${CAMARA_BASE}/orgaos/${org.id}/votacoes?dataInicio=${t.inicio}&dataFim=${t.fim}&itens=100&ordem=DESC&ordenarPor=dataHoraRegistro`,
            { timeoutMs: 20000, tentativas: 2 }
          ).catch(() => ({ dados: [] }))
        ),
      ]);

      const URLS_CAMARA_CANON = {
        CCTI: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/cctci',
        CDE: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/cdeic',
        CDHMIR: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/cdhm',
        CIDOSO: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/comissao-de-defesa-dos-direitos-da-pessoa-idosa-cidoso',
        CINDRE: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/cindra',
        CSAUDE: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/cssf',
        CTRAB: 'https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/ctasp',
      };
      const urlComissaoOficial =
        URLS_CAMARA_CANON[org.sigla] ||
        orgDetRes?.dados?.urlWebsite ||
        `https://www2.camara.leg.br/atividade-legislativa/comissoes/comissoes-permanentes/${org.sigla.toLowerCase()}`;
      const membrosAtuais = filtrarMembrosAtuaisCamara(comoArray(memRes?.dados));
      const eventos2026 = comoArray(evRes?.dados);
      const votacoes2026 = votTriRes.flatMap((r) => comoArray(r?.dados));

      const metaDet = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/camara/comissoes`,
        nomeArquivo: `comissao_${org.sigla}_${org.id}.json`,
        conteudo: {
          orgao: org,
          membros_count: membrosAtuais.length,
          eventos_count: eventos2026.length,
          votacoes_count: votacoes2026.length,
          membros: membrosAtuais,
          votacoes_amostra: votacoes2026.slice(0, 30),
        },
        fonteSistema: 'CAMARA_DADOS_ABERTOS',
        fonteUrl: urlOrgDet,
      });

      // Detectar Presidente e 1º Vice-Presidente atuais
      let pres = null;
      let vice = null;
      const titularesSet = new Set();
      const suplentesSet = new Set();
      const unicosSet = new Set();

      for (const m of membrosAtuais) {
        const cargo = m.titulo || 'Titular';
        const cNorm = normTexto(cargo);
        const ehLid = ehCargoLiderancaComissao(cargo) ? 1 : 0;
        unicosSet.add(String(m.id));
        if (cNorm.includes('suplente')) suplentesSet.add(String(m.id));
        else titularesSet.add(String(m.id));

        if (cNorm === 'presidente' && (!pres || String(m.dataInicio || '') > String(pres.dataInicio || ''))) {
          pres = m;
        }
        if ((cNorm.includes('1') && cNorm.includes('vice')) || (!vice && cNorm.includes('vice'))) {
          vice = m;
        }

        comissoesMembros.push({
          id: `${comId}:m:${m.id}:${cNorm.replace(/\s+/g, '_')}`,
          comissao_id: comId,
          parlamentar_id: `camara:${m.id}`,
          nome: m.nome,
          partido: m.siglaPartido || 'S/P',
          uf: m.siglaUf || null,
          cargo_comissao: cargo,
          eh_lideranca: ehLid,
          data_inicio: m.dataInicio || null,
          url_perfil: `https://www.camara.leg.br/deputados/${m.id}`,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: urlMem,
          coletado_em: metaDet.coletado_em,
          raw_sha256: metaDet.raw_sha256,
        });
      }

      // Ignorar comissões históricas vazias sem membros nem eventos em 2026
      if (unicosSet.size === 0 && eventos2026.length === 0 && votacoes2026.length === 0) {
        return;
      }

      comissoes.push({
        comissao_id: comId,
        casa: 'camara',
        id_externo: String(org.id),
        sigla: org.sigla,
        nome: org.nome || org.apelido || org.sigla,
        tipo_comissao: 'Comissão Permanente',
        para_que_serve: info.para_que_serve,
        por_que_importa: info.por_que_importa,
        tema_macro: info.tema_macro,
        presidente_nome: pres?.nome || null,
        presidente_partido: pres?.siglaPartido || null,
        presidente_uf: pres?.siglaUf || null,
        presidente_parlamentar_id: pres?.id ? `camara:${pres.id}` : null,
        vice_presidente_nome: vice?.nome || null,
        vice_presidente_partido: vice?.siglaPartido || null,
        vice_presidente_uf: vice?.siglaUf || null,
        total_membros: unicosSet.size,
        total_titulares: titularesSet.size,
        total_suplentes: suplentesSet.size,
        sessoes_2026: eventos2026.length,
        votacoes_2026: votacoes2026.length,
        url_oficial: urlComissaoOficial,
        fonte_sistema: 'CAMARA_DADOS_ABERTOS',
        fonte_url: urlOrgDet,
        coletado_em: metaDet.coletado_em,
        raw_sha256: metaDet.raw_sha256,
      });

      // Registrar até 18 votações mais relevantes de 2026 + 6 reuniões/audiências recentes por comissão
      const votsOrdenadas = [...votacoes2026].sort((a, b) =>
        String(b.dataHoraRegistro || b.data || '').localeCompare(String(a.dataHoraRegistro || a.data || ''))
      );
      for (const v of votsOrdenadas.slice(0, 18)) {
        const resTxt = v.aprovacao === 1 ? 'Aprovada' : v.aprovacao === 0 ? 'Rejeitada' : 'Registrada';
        const idPropUri = v.uriProposicaoObjeto ? String(v.uriProposicaoObjeto).split('/').pop() : '';
        const idPropFromVot = /^\d+-\d+$/.test(String(v.id || '')) ? String(v.id).split('-')[0] : '';
        const idPropFinal = /^\d+$/.test(idPropUri) ? idPropUri : idPropFromVot;
        const idEvUri = v.uriEvento ? String(v.uriEvento).split('/').pop() : '';
        const urlVotOficial = idPropFinal
          ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idPropFinal}`
          : /^\d+$/.test(idEvUri)
            ? `https://www.camara.leg.br/evento-legislativo/${idEvUri}`
            : urlComissaoOficial;
        comissoesAtividades.push({
          id: `${comId}:vot:${v.id}`,
          comissao_id: comId,
          casa: 'camara',
          data_dia: String(v.dataHoraRegistro || v.data || '2026-01-01').slice(0, 10),
          tipo_atividade: 'votacao',
          titulo: v.proposicaoObjeto || (idPropFinal ? `Proposição #${idPropFinal} (${org.sigla})` : `Votação na ${org.sigla}`),
          proposicao_ident: v.proposicaoObjeto || null,
          descricao: v.descricao || 'Deliberação registrada em comissão permanente.',
          resultado: resTxt,
          url_oficial: urlVotOficial,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: `https://dadosabertos.camara.leg.br/api/v2/votacoes/${v.id}`,
          coletado_em: metaDet.coletado_em,
          raw_sha256: metaDet.raw_sha256,
        });
      }

      for (const ev of eventos2026.slice(0, 6)) {
        const tEv = normTexto(ev.descricaoTipo || '').includes('audiencia') ? 'audiencia_publica' : 'reuniao_deliberativa';
        comissoesAtividades.push({
          id: `${comId}:ev:${ev.id}`,
          comissao_id: comId,
          casa: 'camara',
          data_dia: String(ev.dataHoraInicio || '2026-01-01').slice(0, 10),
          tipo_atividade: tEv,
          titulo: ev.descricaoTipo || 'Reunião de Comissão',
          proposicao_ident: null,
          descricao: ev.descricao || ev.descricaoTipo || `Reunião da ${org.sigla}`,
          resultado: ev.situacao || 'Realizada',
          url_oficial: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
          fonte_sistema: 'CAMARA_DADOS_ABERTOS',
          fonte_url: `https://www.camara.leg.br/evento-legislativo/${ev.id}`,
          coletado_em: metaDet.coletado_em,
          raw_sha256: metaDet.raw_sha256,
        });
      }
    });

    auditoria.push({
      id: 'AUD-CAMARA-COMISSOES-2026',
      casa: 'camara',
      escopo: 'comissoes_permanentes_2026',
      fonte_sistema: 'CAMARA_DADOS_ABERTOS',
      status_busca: 'BUSCADO_ENCONTRADO',
      qtd_registros: comissoes.filter((c) => c.casa === 'camara').length,
      detalhe: `${comissoes.filter((c) => c.casa === 'camara').length} comissões permanentes da Câmara coletadas com presidência, membros, sessões e votações de 2026.`,
      fonte_url: urlComCamara,
      verificado_em: metaC.coletado_em,
    });
  } catch (err) {
    console.warn(`    [AVISO Comissões Câmara] ${err.message}`);
  }

  // ==================== 4. COMISSÕES PERMANENTES DO SENADO (2026) ====================
  console.log('  [4/4] Senado Federal: Comissões Permanentes, presidências, membros e votações/reuniões 2026...');
  // Carregar mapa rápido de senadores atuais (partido/UF) para enriquecer membros das comissões
  const senadoresInfoMap = new Map();
  try {
    const sAt = await fetchJsonComRetry(`${SENADO_BASE}/senador/lista/atual.json`, { timeoutMs: 20000, tentativas: 2 });
    for (const s of comoArray(sAt?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar)) {
      const idp = s?.IdentificacaoParlamentar || {};
      if (idp.CodigoParlamentar) {
        senadoresInfoMap.set(String(idp.CodigoParlamentar), {
          partido: idp.SiglaPartidoParlamentar || 'S/P',
          uf: idp.UfParlamentar || null,
        });
      }
    }
  } catch {
    // segue sem mapa auxiliar
  }

  const urlComSen = `${SENADO_BASE}/comissao/lista/permanente`;
  try {
    const csJson = await fetchJsonComRetry(urlComSen, { timeoutMs: 25000, tentativas: 3 });
    const metaCs = salvarRaw({
      dirRaw,
      subpasta: `${subpastaRaw}/senado`,
      nomeArquivo: 'comissoes_permanentes_senado.json',
      conteudo: csJson,
      fonteSistema: 'SENADO_DADOS_ABERTOS',
      fonteUrl: urlComSen,
    });
    const grupos = comoArray(csJson?.ListaBasicaComissoes?.colegiado?.colegiados);
    const colegiados = grupos
      .flatMap((g) => comoArray(g?.colegiado))
      .filter((c) => (c?.CodigoColegiado || c?.id) && c?.SiglaColegiado && c.SiglaColegiado !== 'CDIR');

    console.log(`        Encontradas ${colegiados.length} comissões permanentes no Senado. Coletando presidências, membros e 2026...`);

    // 4A. Coletar agenda/reuniões de 2026 de TODAS as comissões do Senado (4 trimestres)
    const reunioesPorSiglaSen = new Map();
    for (const tri of TRIMESTRES_SENADO_2026) {
      const urlAg = `${SENADO_BASE}/comissao/agenda/${tri.inicio}/${tri.fim}`;
      try {
        const agJson = await fetchJsonComRetry(urlAg, { timeoutMs: 25000, tentativas: 2 });
        const metaAg = salvarRaw({
          dirRaw,
          subpasta: `${subpastaRaw}/senado/agenda_comissoes`,
          nomeArquivo: `agenda_${tri.inicio}_${tri.fim}.json`,
          conteudo: agJson,
          fonteSistema: 'SENADO_DADOS_ABERTOS',
          fonteUrl: urlAg,
        });
        const reunioes = comoArray(
          agJson?.AgendaReuniao?.reunioes?.reuniao ||
          agJson?.AgendaComissoes?.Reunioes?.Reuniao ||
          agJson?.Reunioes?.Reuniao
        );
        for (const r of reunioes) {
          const colInfo = r.colegiado || r.Colegiado || {};
          const sigla = String(colInfo.sigla || colInfo.Sigla || r.SiglaColegiado || '').trim();
          if (!sigla) continue;
          if (!reunioesPorSiglaSen.has(sigla)) reunioesPorSiglaSen.set(sigla, []);
          reunioesPorSiglaSen.get(sigla).push({ r, metaAg });
        }
      } catch {
        // segue nos demais trimestres
      }
    }

    // 4B. Para cada comissão permanente: /comissao/{cod} (Presidência/Vice) + /composicao/comissao/{cod}?ativas=S (Membros) + /votacaoComissao/comissao/{sigla} (Votações 2026)
    await mapLotes(colegiados, 4, async (col) => {
      const cod = String(col.CodigoColegiado || col.id);
      const sigla = String(col.SiglaColegiado).trim();
      const nomeCol = String(col.NomeColegiado || sigla).trim();
      const comId = `senado_com:${cod}`;
      const info = obterInfoComissao(sigla, nomeCol);

      const urlDet = `${SENADO_BASE}/comissao/${cod}`;
      const urlComp = `${SENADO_BASE}/composicao/comissao/${cod}?ativas=S`;
      const urlVots = `${SENADO_BASE}/votacaoComissao/comissao/${encodeURIComponent(sigla)}`;

      const [detJson, compJson, votsJson] = await Promise.all([
        fetchJsonComRetry(urlDet, { timeoutMs: 20000, tentativas: 2 }).catch(() => null),
        fetchJsonComRetry(urlComp, { timeoutMs: 20000, tentativas: 2 }).catch(() => null),
        fetchJsonComRetry(urlVots, { timeoutMs: 20000, tentativas: 2 }).catch(() => null),
      ]);

      const vots2026 = comoArray(votsJson?.VotacoesComissao?.Votacoes?.Votacao).filter((v) =>
        String(v.DataHoraInicioReuniao || '').startsWith('2026')
      );

      const metaComp = salvarRaw({
        dirRaw,
        subpasta: `${subpastaRaw}/senado/comissoes`,
        nomeArquivo: `comissao_${sigla}_${cod}.json`,
        conteudo: {
          detalhe: detJson,
          composicao: compJson,
          votacoes_2026_count: vots2026.length,
          votacoes_2026: vots2026.slice(0, 25),
        },
        fonteSistema: 'SENADO_DADOS_ABERTOS',
        fonteUrl: urlDet,
      });

      const colObj = comoArray(detJson?.ComissoesCongressoNacional?.Colegiados?.Colegiado)[0] || {};
      const cargosCol = comoArray(colObj?.Cargos?.Cargo);

      let pres = null;
      let vice = null;
      const vistosMem = new Set();
      const titSet = new Set();
      const supSet = new Set();

      for (const cg of cargosCol) {
        const tipoC = String(cg.TipoCargo || '').trim();
        const nomeP = limparPrefixoSenador(cg.NomeParlamentar || '');
        if (!nomeP) continue;
        const codP = String(cg.CodigoParlamentar || '').trim();
        const { partido, uf } = extrairPartidoUfBancada(cg.Bancada || '');
        const extra = codP ? senadoresInfoMap.get(codP) : null;
        const ptFinal = partido || extra?.partido || 'S/P';
        const ufFinal = uf || extra?.uf || null;
        const cNorm = normTexto(tipoC);

        if (cNorm === 'presidente') {
          pres = { cod: codP, nome: nomeP, partido: ptFinal, uf: ufFinal };
        } else if (cNorm.includes('vice')) {
          vice = { cod: codP, nome: nomeP, partido: ptFinal, uf: ufFinal };
        }

        const chave = `${codP || normTexto(nomeP)}|${cNorm}`;
        if (!vistosMem.has(chave)) {
          vistosMem.add(chave);
          titSet.add(codP || nomeP);
          comissoesMembros.push({
            id: `${comId}:m:${codP || normTexto(nomeP)}:${cNorm.replace(/\s+/g, '_')}`,
            comissao_id: comId,
            parlamentar_id: codP ? `senado:${codP}` : null,
            nome: nomeP,
            partido: ptFinal,
            uf: ufFinal,
            cargo_comissao: cNorm === 'presidente' ? 'Presidente' : 'Vice-Presidente',
            eh_lideranca: 1,
            data_inicio: null,
            url_perfil: codP ? `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${codP}` : null,
            fonte_sistema: 'SENADO_DADOS_ABERTOS',
            fonte_url: urlDet,
            coletado_em: metaComp.coletado_em,
            raw_sha256: metaComp.raw_sha256,
          });
        }
      }

      const membrosAtivos = comoArray(compJson?.ComposicaoAtivaComissaoSf?.ComposicaoComissao?.Membros?.Membro);
      for (const m of membrosAtivos) {
        const codP = String(m.CodigoMembro || '').trim();
        const nomeP = limparPrefixoSenador(m.NomeMembro || '');
        if (!nomeP) continue;
        const tipoVaga = String(m.TipoVaga || 'Titular').trim();
        const cNorm = normTexto(tipoVaga);
        const chave = `${codP || normTexto(nomeP)}|${cNorm}`;
        if (vistosMem.has(chave)) continue;
        vistosMem.add(chave);

        if (cNorm.includes('suplente')) supSet.add(codP || nomeP);
        else titSet.add(codP || nomeP);

        const extra = codP ? senadoresInfoMap.get(codP) : null;
        comissoesMembros.push({
          id: `${comId}:m:${codP || normTexto(nomeP)}:${cNorm.replace(/\s+/g, '_')}`,
          comissao_id: comId,
          parlamentar_id: codP ? `senado:${codP}` : null,
          nome: nomeP,
          partido: extra?.partido || 'S/P',
          uf: extra?.uf || null,
          cargo_comissao: tipoVaga,
          eh_lideranca: 0,
          data_inicio: m.DataInicioMembroVaga || null,
          url_perfil: codP ? `https://www25.senado.leg.br/web/senadores/senador/-/perfil/${codP}` : null,
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: urlComp,
          coletado_em: metaComp.coletado_em,
          raw_sha256: metaComp.raw_sha256,
        });
      }

      const reunioes2026 = reunioesPorSiglaSen.get(sigla) || [];
      const unicosSen = new Set([...titSet, ...supSet]);

      comissoes.push({
        comissao_id: comId,
        casa: 'senado',
        id_externo: cod,
        sigla,
        nome: nomeCol,
        tipo_comissao: 'Comissão Permanente',
        para_que_serve: info.para_que_serve,
        por_que_importa: info.por_que_importa,
        tema_macro: info.tema_macro,
        presidente_nome: pres?.nome || null,
        presidente_partido: pres?.partido || null,
        presidente_uf: pres?.uf || null,
        presidente_parlamentar_id: pres?.cod ? `senado:${pres.cod}` : null,
        vice_presidente_nome: vice?.nome || null,
        vice_presidente_partido: vice?.partido || null,
        vice_presidente_uf: vice?.uf || null,
        total_membros: unicosSen.size,
        total_titulares: titSet.size,
        total_suplentes: supSet.size,
        sessoes_2026: reunioes2026.length,
        votacoes_2026: vots2026.length,
        url_oficial: `https://legis.senado.leg.br/comissoes/comissao?codcol=${cod}`,
        fonte_sistema: 'SENADO_DADOS_ABERTOS',
        fonte_url: urlDet,
        coletado_em: metaComp.coletado_em,
        raw_sha256: metaComp.raw_sha256,
      });

      // Salvar até 18 votações oficiais de 2026 na comissão do Senado
      const votsOrd = [...vots2026].sort((a, b) =>
        String(b.DataHoraInicioReuniao || '').localeCompare(String(a.DataHoraInicioReuniao || ''))
      );
      for (const v of votsOrd.slice(0, 18)) {
        const sim = Number(v.TotalVotosSim || 0);
        const nao = Number(v.TotalVotosNao || 0);
        const abs = Number(v.TotalVotosAbstencao || 0);
        const placarTxt = sim + nao > 0 ? `Placar: ${sim} Sim · ${nao} Não${abs > 0 ? ` · ${abs} Abst.` : ''}` : 'Deliberada em comissão';
        comissoesAtividades.push({
          id: `${comId}:vot:${v.CodigoVotacao}`,
          comissao_id: comId,
          casa: 'senado',
          data_dia: String(v.DataHoraInicioReuniao || '2026-01-01').slice(0, 10),
          tipo_atividade: 'votacao',
          titulo: v.IdentificacaoMateria || `Votação na ${sigla}`,
          proposicao_ident: v.IdentificacaoMateria || null,
          descricao: v.DescricaoVotacao || v.DescricaoIdentificacaoMateria || `Votação na ${sigla}`,
          resultado: placarTxt,
          url_oficial: v.CodigoReuniao
            ? `https://legis.senado.leg.br/comissoes/reuniao?reuniao=${v.CodigoReuniao}`
            : `https://legis.senado.leg.br/comissoes/comissao?codcol=${cod}`,
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: urlVots,
          coletado_em: metaComp.coletado_em,
          raw_sha256: metaComp.raw_sha256,
        });
      }

      // Salvar até 6 reuniões/audiências/sabatinas recentes de 2026
      const reuOrd = [...reunioes2026].sort((a, b) =>
        String(b.r?.data || b.r?.Data || '').localeCompare(String(a.r?.data || a.r?.Data || ''))
      );
      for (let idx = 0; idx < Math.min(reuOrd.length, 6); idx += 1) {
        const { r, metaAg } = reuOrd[idx];
        const tipoTxt = normTexto(r.tipo || r.descricao || '').includes('audiencia')
          ? 'audiencia_publica'
          : normTexto(r.tipo || r.descricao || '').includes('sabatina')
            ? 'sabatina'
            : 'reuniao_deliberativa';
        comissoesAtividades.push({
          id: `${comId}:reu:${r.codigo || idx}`,
          comissao_id: comId,
          casa: 'senado',
          data_dia: String(r.data || r.Data || '2026-01-01').slice(0, 10),
          tipo_atividade: tipoTxt,
          titulo: r.titulo || r.tipo || `Reunião da ${sigla}`,
          proposicao_ident: null,
          descricao: r.descricao || r.objetivo || r.tipo || `Reunião oficial da ${sigla} no Senado Federal.`,
          resultado: r.situacao || 'Realizada',
          url_oficial: r.codigo
            ? `https://legis.senado.leg.br/comissoes/reuniao?reuniao=${r.codigo}`
            : `https://legis.senado.leg.br/comissoes/comissao?codcol=${cod}`,
          fonte_sistema: 'SENADO_DADOS_ABERTOS',
          fonte_url: metaAg.fonte_url,
          coletado_em: metaAg.coletado_em,
          raw_sha256: metaAg.raw_sha256,
        });
      }
    });

    auditoria.push({
      id: 'AUD-SENADO-COMISSOES-2026',
      casa: 'senado',
      escopo: 'comissoes_permanentes_2026',
      fonte_sistema: 'SENADO_DADOS_ABERTOS',
      status_busca: 'BUSCADO_ENCONTRADO',
      qtd_registros: comissoes.filter((c) => c.casa === 'senado').length,
      detalhe: `${comissoes.filter((c) => c.casa === 'senado').length} comissões permanentes do Senado coletadas com presidência, membros, votações e reuniões de 2026.`,
      fonte_url: urlComSen,
      verificado_em: metaCs.coletado_em,
    });
  } catch (err) {
    console.warn(`    [AVISO Comissões Senado] ${err.message}`);
  }

  const lote = {
    meta: {
      coletado_em: agoraIso(),
      ano: 2026,
      escopo: 'liderancas_e_comissoes_2026',
    },
    liderancas_mesa: liderancasMesa,
    comissoes,
    comissoes_membros: comissoesMembros,
    comissoes_atividades_2026: comissoesAtividades,
    auditoria_buscas: auditoria,
  };

  const outPath = path.join(dirColetas, 'comissoes_liderancas_2026.json');
  fs.writeFileSync(outPath, JSON.stringify(lote, null, 2), 'utf8');

  console.log('\n=== Resumo da Coleta de Lideranças & Comissões 2026 ===');
  console.log(JSON.stringify({
    outPath,
    liderancas_mesa: liderancasMesa.length,
    comissoes_camara: comissoes.filter((c) => c.casa === 'camara').length,
    comissoes_senado: comissoes.filter((c) => c.casa === 'senado').length,
    comissoes_membros: comissoesMembros.length,
    comissoes_atividades_2026: comissoesAtividades.length,
  }, null, 2));

  return lote;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  coletarComissoesELiderancas().catch((err) => {
    console.error(`ERRO na coleta de comissões e lideranças: ${err.message}`);
    process.exit(1);
  });
}
