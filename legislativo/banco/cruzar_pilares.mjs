import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { agoraIso, normTexto } from '../conectores/util.mjs';

function resolverOrientacaoPartido(partido, orientacoesMap) {
  if (!partido) return null;
  const pNorm = normTexto(partido);
  if (orientacoesMap.has(pNorm)) return orientacoesMap.get(pNorm);
  // Procura federação ou bloco que contenha a sigla do partido (ex.: "Fed. Brasil da Esperança - PT/PCdoB/PV")
  for (const [bancNorm, orient] of orientacoesMap.entries()) {
    const tokens = bancNorm.split(/[^a-z0-9]+/).filter(Boolean);
    if (tokens.includes(pNorm)) return orient;
  }
  return null;
}

/**
 * Motor determinístico de cruzamento do Agente 2 (Legislativo):
 * 1) Voto individual x Orientação do partido/bloco (alinhamento factual);
 * 2) Parlamentar (congresso.sqlite) x Emendas (radar_emendas.sqlite) pela chave canônica/ID oficial;
 * 3) Estatísticas consolidadas por parlamentar em cruzamento_parlamentar_emendas.
 */
export function executarCruzamentosLegislativos({
  caminhoDb = path.resolve('legislativo/dados/processed/congresso.sqlite'),
  caminhoDbEmendas = path.resolve('transparencia/dados/processed/radar_emendas.sqlite'),
} = {}) {
  const db = new DatabaseSync(caminhoDb);
  const agora = agoraIso();

  // 1. Alinhamento factual voto x orientação de bancada
  const orientRows = db.prepare('SELECT votacao_id, bancada, orientacao_normalizada FROM orientacoes_bancada').all();
  const orientPorVot = new Map();
  for (const o of orientRows) {
    if (!orientPorVot.has(o.votacao_id)) orientPorVot.set(o.votacao_id, new Map());
    orientPorVot.get(o.votacao_id).set(normTexto(o.bancada), o.orientacao_normalizada);
  }

  const votos = db.prepare('SELECT votacao_id, parlamentar_id, voto_normalizado, partido_no_dia FROM votos_parlamentares').all();
  const updAlinh = db.prepare('UPDATE votos_parlamentares SET alinhado_partido = ? WHERE votacao_id = ? AND parlamentar_id = ?');

  let votosComOrientacao = 0;
  let votosAlinhados = 0;
  for (const vt of votos) {
    const mapa = orientPorVot.get(vt.votacao_id);
    if (!mapa) continue;
    const orient = resolverOrientacaoPartido(vt.partido_no_dia, mapa);
    if (!orient || orient === 'LIBERADO' || orient === 'NAO_INFORMADA') continue;
    if (!['SIM', 'NAO', 'OBSTRUCAO', 'ABSTENCAO'].includes(vt.voto_normalizado)) continue;
    const alinhado = vt.voto_normalizado === orient ? 1 : 0;
    updAlinh.run(alinhado, vt.votacao_id, vt.parlamentar_id);
    votosComOrientacao += 1;
    if (alinhado === 1) votosAlinhados += 1;
  }

  // 2. Cruzamento determinístico com radar_emendas.sqlite (read-only)
  const emendasPorParlId = new Map();
  const emendasParlPorExt = new Map();
  const emendasParlPorNomeUf = new Map();
  let dbEmendasDisponivel = false;

  if (fs.existsSync(caminhoDbEmendas)) {
    dbEmendasDisponivel = true;
    const dbEm = new DatabaseSync(caminhoDbEmendas, { readOnly: true });
    try {
      const parlsEm = dbEm.prepare('SELECT id, nome, cargo, uf FROM parlamentares').all();
      for (const pe of parlsEm) {
        const mDep = String(pe.id).match(/^DEP-[A-Z]{2}-(\d+)$/);
        const mSen = String(pe.id).match(/^SEN-[A-Z]{2}-(\d+)$/);
        if (mDep) emendasParlPorExt.set(`camara:${mDep[1]}`, pe.id);
        if (mSen) emendasParlPorExt.set(`senado:${mSen[1]}`, pe.id);
        const casaGuess = normTexto(pe.cargo).includes('senador') ? 'senado' : 'camara';
        if (pe.uf) {
          emendasParlPorNomeUf.set(`${casaGuess}|${String(pe.uf).toUpperCase()}|${normTexto(pe.nome)}`, pe.id);
        }
      }

      const aggRows = dbEm.prepare(`
        SELECT
          e.parlamentar_id,
          COUNT(DISTINCT e.codigo_emenda) AS qtd_emendas,
          ROUND(SUM(e.valor_alocado), 2) AS valor_alocado,
          ROUND(SUM(e.valor_empenhado), 2) AS valor_empenhado,
          ROUND(SUM(e.valor_pago), 2) AS valor_pago,
          COUNT(DISTINCT r.codigo_ibge) AS qtd_municipios
        FROM emendas e
        LEFT JOIN repasses r ON r.codigo_emenda = e.codigo_emenda
        GROUP BY e.parlamentar_id
      `).all();

      for (const a of aggRows) {
        emendasPorParlId.set(a.parlamentar_id, a);
      }
    } finally {
      dbEm.close();
    }
  }

  const statsVotoPorParl = new Map();
  const aggVotos = db.prepare(`
    SELECT
      parlamentar_id,
      COUNT(*) AS qtd_votos,
      SUM(CASE WHEN alinhado_partido IS NOT NULL THEN 1 ELSE 0 END) AS qtd_comparaveis,
      SUM(CASE WHEN alinhado_partido = 1 THEN 1 ELSE 0 END) AS qtd_alinhados
    FROM votos_parlamentares
    GROUP BY parlamentar_id
  `).all();
  for (const r of aggVotos) {
    statsVotoPorParl.set(r.parlamentar_id, r);
  }

  const parlsLeg = db.prepare('SELECT parlamentar_id, casa, id_externo, nome, uf, emendas_parlamentar_id FROM parlamentares_leg').all();
  const updParlLink = db.prepare('UPDATE parlamentares_leg SET emendas_parlamentar_id = ? WHERE parlamentar_id = ?');
  const insCruz = db.prepare(`
    INSERT OR REPLACE INTO cruzamento_parlamentar_emendas
    (parlamentar_id, emendas_parlamentar_id, qtd_emendas, valor_alocado, valor_empenhado,
     valor_pago, qtd_municipios_atendidos, qtd_votacoes_nominais, taxa_alinhamento_partido_pct, atualizado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let totalVinculadosEmendas = 0;
  let totalComEmendasEValores = 0;

  for (const pl of parlsLeg) {
    let emId = null;
    if (dbEmendasDisponivel) {
      if (emendasParlPorExt.has(pl.parlamentar_id)) {
        emId = emendasParlPorExt.get(pl.parlamentar_id);
      } else if (pl.uf) {
        emId = emendasParlPorNomeUf.get(`${pl.casa}|${String(pl.uf).toUpperCase()}|${normTexto(pl.nome)}`) || null;
      }
    } else {
      emId = pl.emendas_parlamentar_id || null;
    }

    updParlLink.run(emId, pl.parlamentar_id);
    if (emId) totalVinculadosEmendas += 1;

    const emAgg = emId ? emendasPorParlId.get(emId) : null;
    if (emAgg && Number(emAgg.qtd_emendas || 0) > 0) totalComEmendasEValores += 1;

    const vAgg = statsVotoPorParl.get(pl.parlamentar_id);
    const taxaAlinh =
      vAgg && Number(vAgg.qtd_comparaveis || 0) > 0
        ? Math.round((Number(vAgg.qtd_alinhados) / Number(vAgg.qtd_comparaveis)) * 1000) / 10
        : null;

    insCruz.run(
      pl.parlamentar_id,
      emId,
      Number(emAgg?.qtd_emendas || 0),
      Number(emAgg?.valor_alocado || 0),
      Number(emAgg?.valor_empenhado || 0),
      Number(emAgg?.valor_pago || 0),
      Number(emAgg?.qtd_municipios || 0),
      Number(vAgg?.qtd_votos || 0),
      taxaAlinh,
      agora
    );
  }

  db.prepare(`
    INSERT OR REPLACE INTO auditoria_buscas
    (id, casa, escopo, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
    VALUES (?, 'cruzamento', 'congresso_x_emendas', 'RADAR_EMENDAS_SQLITE', ?, ?, ?, ?, ?)
  `).run(
    'AUD-CRUZ-CONGRESSO-EMENDAS',
    dbEmendasDisponivel ? 'BUSCADO_ENCONTRADO' : 'NAO_CONSULTADO_AINDA',
    totalVinculadosEmendas,
    dbEmendasDisponivel
      ? `Cruzamento determinístico concluído: ${totalVinculadosEmendas} parlamentares vinculados ao cadastro de Emendas (${totalComEmendasEValores} com emendas rastreadas) e ${votosComOrientacao} votos comparados à orientação partidária.`
      : 'Banco radar_emendas.sqlite não localizado para cruzamento cross-pilar.',
    'transparencia/dados/processed/radar_emendas.sqlite',
    agora
  );

  db.close();
  return {
    votos_comparados_orientacao: votosComOrientacao,
    votos_alinhados_orientacao: votosAlinhados,
    parlamentares_vinculados_emendas: totalVinculadosEmendas,
    parlamentares_com_emendas_ativas: totalComEmendasEValores,
    db_emendas_disponivel: dbEmendasDisponivel,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = executarCruzamentosLegislativos();
  console.log('Cruzamento legislativo concluído:');
  console.log(JSON.stringify(res, null, 2));
}
