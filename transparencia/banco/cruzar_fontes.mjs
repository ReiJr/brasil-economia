import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { agoraIso, formatarCnpj } from '../conectores/util.mjs';

/**
 * Motor permanente de Cruzamento Automático do Agente 2 (Indexação & Cruzamento).
 * Roda em TODA execução de `rodar_pipeline.mjs` de forma 100% determinística sobre o SQLite:
 *  1) Cruza Pagamentos na Ponta (CGU/TCU) x Contratos PNCP (por CNPJ + Município e por CNPJ na mesma UF)
 *  2) Cruza Pagamentos na Ponta (CGU/TCU) x Fornecedores de Secretarias Municipais (TCE-SP)
 *  3) Detecta CNPJs recorrentes em múltiplas emendas/parlamentares
 *  4) Detecta Sócios (QSA) presentes em mais de um CNPJ da base (fato cadastral objetivo, sem acusação)
 */
export function executarCruzamentos({
  caminhoDb = path.resolve('transparencia/dados/processed/radar_emendas.sqlite'),
} = {}) {
  const db = new DatabaseSync(caminhoDb);
  const agora = agoraIso();

  db.exec(`
    CREATE TABLE IF NOT EXISTS cruzamentos_automaticos (
      id TEXT PRIMARY KEY,
      tipo_cruzamento TEXT NOT NULL,
      titulo TEXT NOT NULL,
      descricao_objetiva TEXT NOT NULL,
      cnpj TEXT,
      codigo_emenda TEXT,
      codigo_ibge TEXT,
      valor_referencia REAL DEFAULT 0,
      fontes_envolvidas TEXT NOT NULL,
      link_evidencia TEXT,
      gerado_em TEXT NOT NULL
    );
    DELETE FROM cruzamentos_automaticos;
  `);

  const insCruz = db.prepare(`
    INSERT OR REPLACE INTO cruzamentos_automaticos
    (id, tipo_cruzamento, titulo, descricao_objetiva, cnpj, codigo_emenda, codigo_ibge,
     valor_referencia, fontes_envolvidas, link_evidencia, gerado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let total = 0;

  // 1. Pagamentos na ponta x Contratos PNCP (mesmo CNPJ)
  const matchesPncp = db.prepare(`
    SELECT
      pg.id AS pg_id, pg.cnpj_beneficiario AS cnpj, pg.valor_pago,
      r.codigo_emenda, r.codigo_ibge, m.nome AS mun_nome,
      e.ano_emenda, p.nome AS parl_nome, p.partido AS parl_partido,
      c.razao_social, c.nome_fantasia,
      ct.id AS ct_id, ct.numero_controle_pncp, ct.orgao_contratante, ct.modalidade,
      ct.objeto, ct.valor_global, ct.fonte_url AS ct_url,
      (ct.codigo_ibge = r.codigo_ibge) AS mesmo_municipio
    FROM pagamentos_ponta pg
    JOIN repasses r ON r.id = pg.repasse_id
    JOIN emendas e ON e.codigo_emenda = r.codigo_emenda
    JOIN parlamentares p ON p.id = e.parlamentar_id
    JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
    JOIN entidades_cnpj c ON c.cnpj = pg.cnpj_beneficiario
    JOIN contratos_pncp ct ON ct.cnpj_contratado = pg.cnpj_beneficiario
    WHERE COALESCE(c.cnae_principal_codigo, '') != '8411600'
    LIMIT 100
  `).all();

  const vistosPncp = new Set();
  for (const row of matchesPncp) {
    const chaveDedup = `${row.codigo_emenda}|${row.cnpj}|${row.ct_id}`;
    if (vistosPncp.has(chaveDedup)) continue;
    vistosPncp.add(chaveDedup);
    const id = `CRUZ-PNCP-${row.codigo_emenda}-${row.cnpj}-${row.ct_id}`.slice(0, 120);
    const nome = row.nome_fantasia || row.razao_social;
    const viaProcesso = String(row.modalidade || '').includes('Processo SEI') || String(row.objeto || '').includes('[Processo SEI');
    const escopo = viaProcesso
      ? 'vínculo direto por Processo SEI + CNPJ'
      : row.mesmo_municipio
        ? 'mesmo município'
        : 'mesma UF / órgão federal';
    insCruz.run(
      id,
      'PAGAMENTO_X_CONTRATO_PNCP',
      `${nome} (${formatarCnpj(row.cnpj)}) — Emenda ${row.codigo_emenda} × Contrato PNCP`,
      `O CNPJ ${formatarCnpj(row.cnpj)} aparece como favorecido na emenda ${row.ano_emenda} de ${row.parl_nome}${row.parl_partido ? ` (${row.parl_partido})` : ''} e possui contrato público no PNCP (${escopo}) com ${row.orgao_contratante} no valor global de R$ ${Number(row.valor_global || 0).toLocaleString('pt-BR')}. Objeto PNCP: "${String(row.objeto || '').slice(0, 180)}".`,
      row.cnpj,
      row.codigo_emenda,
      row.codigo_ibge,
      row.valor_pago,
      'CGU/TCU × PNCP',
      row.ct_url,
      agora
    );
    total += 1;
  }

  // 2. Fornecedores que aparecem simultaneamente em Emendas Federais (CGU/TCU) e em Secretarias Municipais (TCE-SP)
  const secs = db.prepare(`
    SELECT s.codigo_ibge, m.nome AS mun_nome, s.orgao_secretaria, s.periodo_referencia,
           s.top_fornecedores_json, s.fonte_url
    FROM despesas_secretarias_tce s
    JOIN municipios m ON m.codigo_ibge = s.codigo_ibge
  `).all();

  const cnpjsTceMap = new Map();
  for (const s of secs) {
    let forns = [];
    try {
      forns = JSON.parse(s.top_fornecedores_json || '[]');
    } catch {
      forns = [];
    }
    for (const f of forns) {
      if (!f.cnpj) continue;
      if (!cnpjsTceMap.has(f.cnpj)) cnpjsTceMap.set(f.cnpj, []);
      cnpjsTceMap.get(f.cnpj).push({ ...f, mun_nome: s.mun_nome, orgao_secretaria: s.orgao_secretaria, periodo: s.periodo_referencia, fonte_url: s.fonte_url });
    }
  }

  const pagsPrivados = db.prepare(`
    SELECT pg.cnpj_beneficiario AS cnpj, c.razao_social, c.nome_fantasia,
           r.codigo_emenda, r.codigo_ibge, m.nome AS mun_nome, pg.valor_pago,
           p.nome AS parl_nome, p.partido AS parl_partido
    FROM pagamentos_ponta pg
    JOIN entidades_cnpj c ON c.cnpj = pg.cnpj_beneficiario
    JOIN repasses r ON r.id = pg.repasse_id
    JOIN emendas e ON e.codigo_emenda = r.codigo_emenda
    JOIN parlamentares p ON p.id = e.parlamentar_id
    JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
    WHERE COALESCE(c.cnae_principal_codigo, '') != '8411600'
  `).all();

  for (const pg of pagsPrivados) {
    const hitsTce = cnpjsTceMap.get(pg.cnpj);
    if (!hitsTce || hitsTce.length === 0) continue;
    const h = hitsTce[0];
    const id = `CRUZ-TCE-${pg.codigo_emenda}-${pg.cnpj}`;
    const nome = pg.nome_fantasia || pg.razao_social;
    insCruz.run(
      id,
      'EMENDA_FEDERAL_X_TCE_SP',
      `${nome} (${formatarCnpj(pg.cnpj)}) — Emenda Federal × Secretaria Municipal (TCE-SP)`,
      `Fornecedor privado identificado na emenda ${pg.codigo_emenda} (${pg.parl_nome}) também figura entre os principais fornecedores pagos em ${h.orgao_secretaria} (${h.mun_nome}/SP, ref. ${h.periodo}, pago R$ ${Number(h.total_pago || 0).toLocaleString('pt-BR')}).`,
      pg.cnpj,
      pg.codigo_emenda,
      pg.codigo_ibge,
      pg.valor_pago,
      'CGU/TCU × TCE-SP',
      h.fonte_url,
      agora
    );
    total += 1;
  }

  // 3. CNPJs privados recorrentes em múltiplas emendas / parlamentares distintos
  const recorrentes = db.prepare(`
    SELECT
      pg.cnpj_beneficiario AS cnpj,
      c.razao_social,
      c.nome_fantasia,
      c.cnae_principal_descricao,
      COUNT(DISTINCT r.codigo_emenda) AS qtd_emendas,
      COUNT(DISTINCT e.parlamentar_id) AS qtd_parlamentares,
      ROUND(SUM(pg.valor_pago), 2) AS total_recebido,
      GROUP_CONCAT(DISTINCT p.nome) AS autores,
      MIN(r.codigo_emenda) AS emenda_ref,
      MIN(r.codigo_ibge) AS ibge_ref,
      c.fonte_url
    FROM pagamentos_ponta pg
    JOIN entidades_cnpj c ON c.cnpj = pg.cnpj_beneficiario
    JOIN repasses r ON r.id = pg.repasse_id
    JOIN emendas e ON e.codigo_emenda = r.codigo_emenda
    JOIN parlamentares p ON p.id = e.parlamentar_id
    WHERE COALESCE(c.cnae_principal_codigo, '') != '8411600'
      AND LOWER(COALESCE(c.natureza_juridica, '')) NOT LIKE '%município%'
      AND LOWER(COALESCE(c.natureza_juridica, '')) NOT LIKE '%órgão público%'
    GROUP BY pg.cnpj_beneficiario
    HAVING COUNT(DISTINCT r.codigo_emenda) >= 2
    ORDER BY total_recebido DESC
    LIMIT 30
  `).all();

  for (const rec of recorrentes) {
    const id = `CRUZ-REC-${rec.cnpj}`;
    const nome = rec.nome_fantasia || rec.razao_social;
    insCruz.run(
      id,
      'CNPJ_MULTIPLAS_EMENDAS',
      `${nome} (${formatarCnpj(rec.cnpj)}) — Presente em ${rec.qtd_emendas} emenda(s)`,
      `CNPJ recorrente em ${rec.qtd_emendas} emendas (${rec.qtd_parlamentares} autor(es): ${rec.autores}), somando R$ ${Number(rec.total_recebido || 0).toLocaleString('pt-BR')} nos documentos coletados${rec.cnae_principal_descricao ? ` · Ramo: ${rec.cnae_principal_descricao}` : ''}. (Dado estatístico objetivo; recorrência é comum em montadoras, concessionárias, hospitais e fundações de apoio.)`,
      rec.cnpj,
      rec.emenda_ref,
      rec.ibge_ref,
      rec.total_recebido,
      'CGU × Receita Federal (BrasilAPI)',
      rec.fonte_url,
      agora
    );
    total += 1;
  }

  // 4. Sócios (QSA) presentes em mais de um CNPJ na base
  const sociosMulti = db.prepare(`
    SELECT
      nome_socio,
      cpf_cnpj_mascarado,
      COUNT(DISTINCT cnpj) AS qtd_cnpjs,
      GROUP_CONCAT(DISTINCT cnpj) AS lista_cnpjs
    FROM socios_qsa
    GROUP BY UPPER(TRIM(nome_socio)), COALESCE(cpf_cnpj_mascarado, '')
    HAVING COUNT(DISTINCT cnpj) >= 2
    LIMIT 20
  `).all();

  for (const s of sociosMulti) {
    const id = `CRUZ-QSA-${s.nome_socio.replace(/[^A-Z0-9]+/gi, '_').slice(0, 40)}`;
    insCruz.run(
      id,
      'SOCIO_MULTIPLOS_CNPJS',
      `Sócio QSA em ${s.qtd_cnpjs} CNPJs: ${s.nome_socio}`,
      `Mesmo integrante de quadro societário (${s.cpf_cnpj_mascarado || 'CPF mascarado LGPD'}) aparece nos CNPJs: ${s.lista_cnpjs.split(',').map(formatarCnpj).join(', ')}. (Dado cadastral objetivo da Receita Federal, sem juízo de valor.)`,
      s.lista_cnpjs.split(',')[0],
      null,
      null,
      0,
      'Receita Federal (QSA)',
      'https://brasilapi.com.br',
      agora
    );
    total += 1;
  }

  const porTipo = db.prepare('SELECT tipo_cruzamento, COUNT(*) AS n FROM cruzamentos_automaticos GROUP BY tipo_cruzamento').all();
  db.close();

  return { totalCruzamentos: total, porTipo };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = executarCruzamentos();
  console.log('Cruzamentos automáticos do Agente 2 concluídos:');
  console.log(JSON.stringify(res, null, 2));
}
