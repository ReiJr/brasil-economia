#!/usr/bin/env node
/**
 * Montador Determinístico de Dossiês Cross-Pilar (MBC)
 * Cruza exclusivamente dados auditados de:
 *   1. Economia  (saidas/simulador_web/dados_simulador_audit.json)
 *   2. Emendas   (transparencia/dados/processed/radar_emendas.sqlite)
 *   3. Congresso (legislativo/dados/processed/congresso.sqlite)
 *
 * ZERO IA nesta camada — 100% determinístico e auditável por SHA-256.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const PATHS = {
  simJson: path.join(ROOT, 'saidas', 'simulador_web', 'dados_simulador_audit.json'),
  radarDb: path.join(ROOT, 'transparencia', 'dados', 'processed', 'radar_emendas.sqlite'),
  congressoDb: path.join(ROOT, 'legislativo', 'dados', 'processed', 'congresso.sqlite'),
  outDir: path.join(ROOT, 'escritor', 'dados', 'dossies'),
};

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function round2(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

export function montarDossies({ outDir = PATHS.outDir } = {}) {
  const geradoEm = new Date().toISOString();

  if (!fs.existsSync(PATHS.simJson) || !fs.existsSync(PATHS.radarDb) || !fs.existsSync(PATHS.congressoDb)) {
    throw new Error('Bases auditadas ausentes (verifique dados_simulador_audit.json, radar_emendas.sqlite e congresso.sqlite).');
  }

  const shaEco = sha256File(PATHS.simJson);
  const shaEme = sha256File(PATHS.radarDb);
  const shaCong = sha256File(PATHS.congressoDb);

  const sim = JSON.parse(fs.readFileSync(PATHS.simJson, 'utf8'));
  const kpisEco = sim.aba1?.kpis || {};
  const serieRecente = (sim.aba1?.serie_anual || []).filter((r) => Number(r.ano) >= 2019).map((r) => ({
    periodo: r.periodo,
    ano: r.ano,
    ipca_pct: r.ipca_pct,
    selic_pct: r.selic_pct,
    juro_real_pct: r.juro_real_pct,
    juros_nominais_pct_pib: r.juros_nominais_pct_pib,
    dbgg_pct_pib: r.dbgg_pct_pib,
    gnd4_pct_pib: r.gnd4_pct_pib,
    spread_pp: r.spread_pp,
    desocupacao_pct: r.desocupacao_pct,
    rendimento_real_brl: r.rendimento_real_brl,
  }));

  const dbEme = new DatabaseSync(PATHS.radarDb, { readOnly: true });
  const dbCong = new DatabaseSync(PATHS.congressoDb, { readOnly: true });

  try {
    // 1. Agregados de Emendas
    const emeResumo = dbEme.prepare(`
      SELECT
        COUNT(*) AS total_emendas,
        COUNT(DISTINCT parlamentar_id) AS total_parlamentares_com_emenda,
        ROUND(SUM(valor_alocado), 2) AS total_alocado,
        ROUND(SUM(valor_empenhado), 2) AS total_empenhado,
        ROUND(SUM(valor_pago), 2) AS total_executado
      FROM emendas
    `).get();

    const emeMunicipios = dbEme.prepare('SELECT COUNT(*) AS n FROM municipios').get().n;
    const emeLacunasTotal = dbEme.prepare('SELECT COUNT(*) AS n FROM lacunas_transparencia').get().n;
    const emeLaiTotal = dbEme.prepare('SELECT COUNT(*) AS n FROM pedidos_lai').get().n;
    const emeLacunasPorTipo = dbEme.prepare(`
      SELECT tipo_lacuna, severidade, COUNT(*) AS total
      FROM lacunas_transparencia
      GROUP BY tipo_lacuna, severidade
      ORDER BY total DESC
      LIMIT 6
    `).all();

    const emeTopUfs = dbEme.prepare(`
      SELECT m.uf, COUNT(DISTINCT r.codigo_ibge) AS municipios, COUNT(DISTINCT r.codigo_emenda) AS emendas,
             ROUND(SUM(r.valor_repassado), 2) AS valor_repassado
      FROM repasses r
      JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
      GROUP BY m.uf
      ORDER BY valor_repassado DESC
      LIMIT 5
    `).all();

    // 2. Agregados do Congresso
    const congResumo = dbCong.prepare(`
      SELECT
        (SELECT COUNT(*) FROM parlamentares_leg) AS total_parlamentares,
        (SELECT COUNT(*) FROM parlamentares_leg WHERE casa = 'camara') AS total_deputados,
        (SELECT COUNT(*) FROM parlamentares_leg WHERE casa = 'senado') AS total_senadores,
        (SELECT COUNT(*) FROM parlamentares_leg WHERE emendas_parlamentar_id IS NOT NULL) AS total_vinculados_emendas,
        (SELECT COUNT(*) FROM sessoes_plenarias) AS total_sessoes,
        (SELECT COUNT(*) FROM pauta_itens) AS total_pauta_itens,
        (SELECT COUNT(*) FROM proposicoes) AS total_proposicoes,
        (SELECT COUNT(*) FROM votacoes) AS total_votacoes,
        (SELECT COUNT(*) FROM votacoes WHERE tipo_votacao = 'nominal') AS total_nominais,
        (SELECT COUNT(*) FROM votacoes WHERE eh_votacao_principal = 1) AS total_merito,
        (SELECT COUNT(*) FROM votos_parlamentares) AS total_votos_individuais,
        (SELECT COUNT(*) FROM lacunas_legislativas) AS total_lacunas_leg,
        (SELECT COUNT(*) FROM pedidos_lai_legislativo) AS total_lai_leg,
        (SELECT MIN(data_dia) FROM votacoes) AS periodo_inicio,
        (SELECT MAX(data_dia) FROM votacoes) AS periodo_fim
    `).get();

    const votacoesFiscais = dbCong.prepare(`
      SELECT v.votacao_id, v.casa, v.data_dia, v.tipo_votacao, v.eh_votacao_principal,
             v.resultado_texto, v.placar_sim, v.placar_nao, v.placar_abstencao, v.placar_obstrucao,
             v.url_oficial, v.raw_sha256,
             p.identificacao, p.sigla_tipo, p.ementa, p.tem_tema_fiscal, p.tem_estimativa_impacto, p.url_oficial AS prop_url
      FROM votacoes v
      LEFT JOIN proposicoes p ON p.proposicao_id = v.proposicao_id
      WHERE p.tem_tema_fiscal = 1
      ORDER BY v.eh_votacao_principal DESC, v.data_hora DESC
      LIMIT 8
    `).all();

    const votacoesDestaque = dbCong.prepare(`
      SELECT v.votacao_id, v.casa, v.data_dia, v.tipo_votacao, v.eh_votacao_principal,
             v.resultado_texto, v.placar_sim, v.placar_nao, v.placar_abstencao, v.placar_obstrucao,
             v.url_oficial, v.raw_sha256,
             p.identificacao, p.sigla_tipo, p.ementa, p.tem_tema_fiscal
      FROM votacoes v
      LEFT JOIN proposicoes p ON p.proposicao_id = v.proposicao_id
      WHERE v.eh_votacao_principal = 1 AND p.identificacao IS NOT NULL
      ORDER BY v.data_hora DESC
      LIMIT 8
    `).all();

    const lacunasLegPorTipo = dbCong.prepare(`
      SELECT tipo_lacuna, severidade, COUNT(*) AS total
      FROM lacunas_legislativas
      GROUP BY tipo_lacuna, severidade
      ORDER BY total DESC
    `).all();

    // Cruzamento determinístico: parlamentares presentes em AMBAS as bases (congresso + emendas)
    const parlVinculados = dbCong.prepare(`
      SELECT parlamentar_id, nome, casa, partido, uf, emendas_parlamentar_id, url_perfil
      FROM parlamentares_leg
      WHERE emendas_parlamentar_id IS NOT NULL
    `).all();

    const emendasPorParl = new Map(
      dbEme.prepare(`
        SELECT parlamentar_id, COUNT(*) AS qtd, ROUND(SUM(valor_alocado), 2) AS alocado,
               ROUND(SUM(valor_empenhado), 2) AS empenhado, ROUND(SUM(valor_pago), 2) AS executado
        FROM emendas
        GROUP BY parlamentar_id
      `).all().map((r) => [r.parlamentar_id, r])
    );

    const votosPorParl = new Map(
      dbCong.prepare(`
        SELECT parlamentar_id, COUNT(*) AS total_votos,
               SUM(CASE WHEN voto_normalizado = 'SIM' THEN 1 ELSE 0 END) AS votos_sim,
               SUM(CASE WHEN voto_normalizado = 'NAO' THEN 1 ELSE 0 END) AS votos_nao
        FROM votos_parlamentares
        GROUP BY parlamentar_id
      `).all().map((r) => [r.parlamentar_id, r])
    );

    const cruzadosComAtividade = parlVinculados
      .map((p) => {
        const em = emendasPorParl.get(p.emendas_parlamentar_id) || { qtd: 0, alocado: 0, empenhado: 0, executado: 0 };
        const vt = votosPorParl.get(p.parlamentar_id) || { total_votos: 0, votos_sim: 0, votos_nao: 0 };
        return {
          parlamentar_id: p.parlamentar_id,
          nome: p.nome,
          casa: p.casa,
          partido: p.partido,
          uf: p.uf,
          qtd_emendas: em.qtd,
          valor_alocado: em.alocado,
          total_votos_nominais: vt.total_votos,
          url_perfil: p.url_perfil,
        };
      })
      .filter((x) => x.qtd_emendas > 0);

    const fontesBase = [
      {
        sistema: 'BRASIL_ECONOMIA_AUDIT',
        descricao: 'Séries oficiais IBGE, BCB SGS, Tesouro RTN, BIS, FMI, WDI e PWT 11.0 (1989–2026*)',
        url: 'saidas/simulador_web/dados_simulador_audit.json',
        raw_sha256: shaEco,
      },
      {
        sistema: 'RADAR_EMENDAS_SQLITE',
        descricao: 'Base SQLite auditada de Emendas Parlamentares (CGU, Transferegov, PNCP, TCE-SP, Receita/BrasilAPI)',
        url: 'transparencia/dados/processed/radar_emendas.sqlite',
        raw_sha256: shaEme,
      },
      {
        sistema: 'CONGRESSO_MBC_SQLITE',
        descricao: 'Base SQLite auditada do Dia Legislativo Federal (Câmara API v2 e Senado Dados Abertos)',
        url: 'legislativo/dados/processed/congresso.sqlite',
        raw_sha256: shaCong,
      },
    ];

    const dossies = [
      {
        dossie_id: 'dossie_fiscal_congresso_economia',
        tema: 'Economia, Impostos & Orçamento',
        gerado_em_utc: geradoEm,
        pilares_conectados: ['congresso', 'economia', 'emendas'],
        fatos_congresso: {
          periodo_inicio: congResumo.periodo_inicio,
          periodo_fim: congResumo.periodo_fim,
          total_votacoes_janela: congResumo.total_votacoes,
          total_votacoes_fiscais_mapeadas: votacoesFiscais.length,
          votacoes_fiscais: votacoesFiscais,
          lacunas_legislativas: lacunasLegPorTipo,
        },
        fatos_economia: {
          dbgg_2026_out_pct: kpisEco.dbgg_2026_out_pct,
          juro_real_2026_out_pct: kpisEco.juro_real_2026_out_pct,
          juros_nominais_2026_pct_pib: kpisEco.juros_nominais_2026_pct_pib,
          primario_rtn_2026_pct_pib: kpisEco.primario_rtn_2026_pct_pib,
          gnd4_2026_pct: kpisEco.gnd4_2026_pct,
          fbkf_2025_pct: kpisEco.fbkf_2025_pct,
          spread_credito_2025_pp: kpisEco.spread_credito_2025_pp,
          desocupacao_2026_out_pct: kpisEco.desocupacao_2026_out_pct,
          informalidade_ult_pct: kpisEco.informalidade_ult_pct,
          serie_recente: serieRecente,
          nota_2026: sim.meta?.nota_2026,
        },
        fatos_emendas: {
          total_emendas: emeResumo.total_emendas,
          total_alocado: emeResumo.total_alocado,
          total_empenhado: emeResumo.total_empenhado,
          total_executado: emeResumo.total_executado,
          taxa_execucao_pct: emeResumo.total_alocado > 0 ? round2((emeResumo.total_executado / emeResumo.total_alocado) * 100) : 0,
          total_lacunas: emeLacunasTotal,
          total_minutas_lai: emeLaiTotal,
        },
        fontes_oficiais: fontesBase,
      },
      {
        dossie_id: 'dossie_cruzamento_votos_emendas',
        tema: 'Transparência Parlamentar & Rastreabilidade',
        gerado_em_utc: geradoEm,
        pilares_conectados: ['congresso', 'emendas', 'economia'],
        fatos_cruzamento: {
          total_parlamentares_congresso: congResumo.total_parlamentares,
          total_vinculados_radar_emendas: congResumo.total_vinculados_emendas,
          total_com_emendas_ativas: cruzadosComAtividade.length,
          total_com_votos_e_emendas: cruzadosComAtividade.filter((x) => x.total_votos_nominais > 0).length,
          amostra_cobertura_ufs: emeTopUfs,
        },
        fatos_lacunas: {
          legislativo_total: congResumo.total_lacunas_leg,
          legislativo_por_tipo: lacunasLegPorTipo,
          emendas_total: emeLacunasTotal,
          emendas_por_tipo: emeLacunasPorTipo,
          minutas_lai_totais: emeLaiTotal + congResumo.total_lai_leg,
        },
        fatos_economia: {
          gnd4_2026_pct: kpisEco.gnd4_2026_pct,
          fbkf_2025_pct: kpisEco.fbkf_2025_pct,
          dbgg_2026_out_pct: kpisEco.dbgg_2026_out_pct,
        },
        fontes_oficiais: fontesBase,
      },
      {
        dossie_id: 'dossie_panorama_mbc',
        tema: 'Panorama Geral do Brasil (3 Pilares)',
        gerado_em_utc: geradoEm,
        pilares_conectados: ['congresso', 'economia', 'emendas'],
        fatos_congresso: {
          periodo_inicio: congResumo.periodo_inicio,
          periodo_fim: congResumo.periodo_fim,
          total_sessoes: congResumo.total_sessoes,
          total_pauta_itens: congResumo.total_pauta_itens,
          total_votacoes: congResumo.total_votacoes,
          total_nominais: congResumo.total_nominais,
          total_votos_individuais: congResumo.total_votos_individuais,
          votacoes_destaque: votacoesDestaque,
        },
        fatos_economia: {
          cagr_pib_pc_1990_2024: kpisEco.cagr_pib_pc_1990_2024,
          tfp_brasil_2023_base1990: kpisEco.tfp_brasil_2023_base1990,
          dbgg_2026_out_pct: kpisEco.dbgg_2026_out_pct,
          juro_real_2026_out_pct: kpisEco.juro_real_2026_out_pct,
          desocupacao_2026_out_pct: kpisEco.desocupacao_2026_out_pct,
          informalidade_ult_pct: kpisEco.informalidade_ult_pct,
        },
        fatos_emendas: {
          total_emendas: emeResumo.total_emendas,
          total_municipios: emeMunicipios,
          total_alocado: emeResumo.total_alocado,
          total_executado: emeResumo.total_executado,
          top_ufs: emeTopUfs,
        },
        fontes_oficiais: fontesBase,
      },
    ];

    fs.mkdirSync(outDir, { recursive: true });
    for (const d of dossies) {
      fs.writeFileSync(path.join(outDir, `${d.dossie_id}.json`), JSON.stringify(d, null, 2), 'utf8');
    }

    return {
      gerado_em_utc: geradoEm,
      outDir,
      total_dossies: dossies.length,
      ids: dossies.map((d) => d.dossie_id),
      dossies,
    };
  } finally {
    dbEme.close();
    dbCong.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = montarDossies();
  console.log(`Dossiês determinísticos gerados (${res.total_dossies}): ${res.ids.join(', ')}`);
}
