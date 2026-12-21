import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  exigirProvenienca,
  garantirDir,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from '../conectores/util.mjs';
import { importarPagamentosTcuCsv } from '../conectores/tcu_import.mjs';

function carregarLote(db, dados, provDefault) {
  const insMun = db.prepare(`
    INSERT OR REPLACE INTO municipios
    (codigo_ibge, nome, uf, populacao, fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insParl = db.prepare(`
    INSERT OR REPLACE INTO parlamentares
    (id, nome, cargo, partido, uf, legislatura, email_oficial, url_perfil, em_exercicio,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insEmenda = db.prepare(`
    INSERT OR REPLACE INTO emendas
    (codigo_emenda, ano_emenda, ano_pago, data_emissao_empenho, parlamentar_id, tipo_emenda, valor_alocado,
     valor_empenhado, valor_liquidado, valor_pago, funcao_governo, modalidade_execucao,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insRep = db.prepare(`
    INSERT OR REPLACE INTO repasses
    (id, codigo_emenda, codigo_ibge, titular_conta, conta_bancaria_exclusiva, ano_pago,
     valor_repassado, numero_plano_trabalho, status_execucao,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insCnpj = db.prepare(`
    INSERT OR REPLACE INTO entidades_cnpj
    (cnpj, razao_social, nome_fantasia, cnae_principal_codigo, cnae_principal_descricao,
     natureza_juridica, porte, situacao_cadastral, data_abertura, municipio, uf, sancao_ceis_cnep,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insSocio = db.prepare(`
    INSERT INTO socios_qsa
    (cnpj, nome_socio, qualificacao, cpf_cnpj_mascarado, data_entrada,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insPag = db.prepare(`
    INSERT OR REPLACE INTO pagamentos_ponta
    (id, repasse_id, cnpj_beneficiario, nome_beneficiario_extrato, valor_pago, data_referencia,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insContrato = db.prepare(`
    INSERT OR REPLACE INTO contratos_pncp
    (id, numero_controle_pncp, codigo_ibge, orgao_contratante, cnpj_contratado, modalidade,
     objeto, valor_global, data_assinatura, vigencia_inicio, vigencia_fim,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insDoc = db.prepare(`
    INSERT OR REPLACE INTO documentos_fonte
    (id, codigo_ibge, cnpj_relacionado, tipo_documento, titulo, data_publicacao,
     trecho_literal, pagina, confianca_extracao, revisado_por_humano,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insSec = db.prepare(`
    INSERT OR REPLACE INTO despesas_secretarias_tce
    (id, codigo_ibge, periodo_referencia, orgao_secretaria, total_empenhado, total_liquidado,
     total_pago, qtd_lancamentos, top_fornecedores_json,
     fonte_sistema, fonte_url, coletado_em, raw_sha256)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insAud = db.prepare(`
    INSERT OR REPLACE INTO auditoria_buscas
    (id, codigo_emenda, codigo_ibge, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const prov = (item) => {
    const p = {
      fonte_sistema: item.fonte_sistema || provDefault.fonte_sistema,
      fonte_url: item.fonte_url || provDefault.fonte_url,
      coletado_em: item.coletado_em || provDefault.coletado_em,
      raw_sha256: item.raw_sha256 || provDefault.raw_sha256,
    };
    exigirProvenienca(p, JSON.stringify(item).slice(0, 80));
    return p;
  };

  for (const m of dados.municipios || []) {
    const p = prov(m);
    insMun.run(m.codigo_ibge, m.nome, m.uf, m.populacao ?? null, p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256);
  }

  for (const parl of dados.parlamentares || []) {
    const p = prov(parl);
    insParl.run(
      parl.id,
      parl.nome,
      parl.cargo,
      parl.partido ?? null,
      parl.uf ?? null,
      parl.legislatura ?? '57',
      parl.email_oficial ?? null,
      parl.url_perfil ?? null,
      parl.em_exercicio === 0 ? 0 : 1,
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  for (const e of dados.emendas || []) {
    const p = prov(e);
    insEmenda.run(
      e.codigo_emenda, e.ano_emenda, e.ano_pago ?? null, e.data_emissao_empenho ?? null, e.parlamentar_id, e.tipo_emenda,
      e.valor_alocado, e.valor_empenhado ?? 0, e.valor_liquidado ?? 0, e.valor_pago ?? 0,
      e.funcao_governo ?? null, e.modalidade_execucao ?? null,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const r of dados.repasses || []) {
    const p = prov(r);
    insRep.run(
      r.id, r.codigo_emenda, r.codigo_ibge, r.titular_conta, r.conta_bancaria_exclusiva ? 1 : 0,
      r.ano_pago, r.valor_repassado, r.numero_plano_trabalho ?? null, r.status_execucao ?? null,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const ent of dados.entidades_cnpj || []) {
    const cnpj = limparDigitos(ent.cnpj);
    if (!validarCnpj(cnpj)) {
      throw new Error(`CNPJ inválido no lote: ${ent.cnpj} (${ent.razao_social})`);
    }
    const p = prov(ent);
    insCnpj.run(
      cnpj, ent.razao_social, ent.nome_fantasia ?? null,
      ent.cnae_principal_codigo ?? null, ent.cnae_principal_descricao ?? null,
      ent.natureza_juridica ?? null, ent.porte ?? null, ent.situacao_cadastral ?? null,
      ent.data_abertura ?? null, ent.municipio ?? null, ent.uf ?? null, ent.sancao_ceis_cnep ? 1 : 0,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const s of dados.socios_qsa || []) {
    const cnpj = limparDigitos(s.cnpj);
    if (!validarCnpj(cnpj)) continue;
    const p = prov(s);
    insSocio.run(
      cnpj, s.nome_socio, s.qualificacao ?? null, mascararCpfLgpd(s.cpf_cnpj_mascarado),
      s.data_entrada ?? null, p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const pg of dados.pagamentos_ponta || []) {
    const cnpj = limparDigitos(pg.cnpj_beneficiario);
    if (!validarCnpj(cnpj)) {
      throw new Error(`CNPJ inválido no pagamento: ${pg.cnpj_beneficiario}`);
    }
    const p = prov(pg);
    insPag.run(
      pg.id, pg.repasse_id, cnpj, pg.nome_beneficiario_extrato, pg.valor_pago, pg.data_referencia,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const c of dados.contratos_pncp || []) {
    const cnpj = limparDigitos(c.cnpj_contratado);
    if (!validarCnpj(cnpj)) continue;
    const p = prov(c);
    insContrato.run(
      c.id, c.numero_controle_pncp ?? null, c.codigo_ibge, c.orgao_contratante, cnpj,
      c.modalidade ?? null, c.objeto, c.valor_global ?? 0, c.data_assinatura ?? null,
      c.vigencia_inicio ?? null, c.vigencia_fim ?? null,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const d of dados.documentos_fonte || []) {
    const p = prov(d);
    const cnpjRel = d.cnpj_relacionado ? limparDigitos(d.cnpj_relacionado) : null;
    insDoc.run(
      d.id, d.codigo_ibge ?? null, cnpjRel && validarCnpj(cnpjRel) ? cnpjRel : null,
      d.tipo_documento, d.titulo, d.data_publicacao ?? null, d.trecho_literal,
      d.pagina ?? null, d.confianca_extracao ?? 1.0, d.revisado_por_humano ? 1 : 0,
      p.fonte_sistema, p.fonte_url, p.coletado_em, p.raw_sha256
    );
  }

  for (const sec of dados.despesas_secretarias_tce || []) {
    const p = prov(sec);
    insSec.run(
      sec.id,
      sec.codigo_ibge,
      sec.periodo_referencia,
      sec.orgao_secretaria,
      sec.total_empenhado ?? 0,
      sec.total_liquidado ?? 0,
      sec.total_pago ?? 0,
      sec.qtd_lancamentos ?? 0,
      typeof sec.top_fornecedores_json === 'string'
        ? sec.top_fornecedores_json
        : JSON.stringify(sec.top_fornecedores || []),
      p.fonte_sistema,
      p.fonte_url,
      p.coletado_em,
      p.raw_sha256
    );
  }

  const emExist = new Set(db.prepare('SELECT codigo_emenda FROM emendas').all().map((x) => x.codigo_emenda));
  const munExist = new Set(db.prepare('SELECT codigo_ibge FROM municipios').all().map((x) => x.codigo_ibge));
  for (const aud of dados.auditoria_buscas || []) {
    const codEm = aud.codigo_emenda && emExist.has(aud.codigo_emenda) ? aud.codigo_emenda : null;
    const codIbge = aud.codigo_ibge && munExist.has(aud.codigo_ibge) ? aud.codigo_ibge : null;
    insAud.run(
      aud.id,
      codEm,
      codIbge,
      aud.fonte_sistema,
      aud.status_busca,
      aud.qtd_registros ?? 0,
      aud.detalhe,
      aud.fonte_url ?? null,
      aud.verificado_em || provDefault.coletado_em
    );
  }
}

export function construirBanco({
  raizTransparencia = path.resolve('transparencia'),
  caminhoDb = path.resolve('transparencia/dados/processed/radar_emendas.sqlite'),
} = {}) {
  const schemaPath = path.join(raizTransparencia, 'banco', 'schema.sql');
  const dirDados = path.join(raizTransparencia, 'dados');
  const dirRaw = path.join(dirDados, 'raw');

  garantirDir(path.dirname(caminhoDb));
  garantirDir(dirRaw);

  if (fs.existsSync(caminhoDb)) {
    fs.unlinkSync(caminhoDb);
  }

  const db = new DatabaseSync(caminhoDb);
  db.exec(fs.readFileSync(schemaPath, 'utf8'));

  const arquivosPiloto = [
    { arquivo: 'piloto_sp_real.json', fontePadrao: 'TRANSFEREGOV', urlPadrao: 'https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial' },
    { arquivo: 'piloto_mt_seed.json', fontePadrao: 'TCU_PAINEL_CIDADAO', urlPadrao: null },
  ];

  // Descoberta automática de todos os lotes estaduais coletados pelo Agente 1 Multi-Estado (dados/estados/estado_*.json)
  const dirEstados = path.join(dirDados, 'estados');
  if (fs.existsSync(dirEstados)) {
    for (const arqEst of fs.readdirSync(dirEstados).filter((f) => /^estado_[a-z]{2}\.json$/i.test(f)).sort()) {
      arquivosPiloto.push({
        arquivo: path.join('estados', arqEst),
        fontePadrao: 'TRANSFEREGOV',
        urlPadrao: 'https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial',
      });
    }
  }

  for (const cfg of arquivosPiloto) {
    const caminho = path.join(dirDados, cfg.arquivo);
    if (!fs.existsSync(caminho)) continue;
    const texto = fs.readFileSync(caminho, 'utf8');
    const json = JSON.parse(texto);
    const nomeSnap = `snapshot_${path.basename(cfg.arquivo)}`;
    const meta = salvarRaw({
      dirRaw,
      subpasta: 'piloto',
      nomeArquivo: nomeSnap,
      conteudo: texto,
      fonteSistema: cfg.fontePadrao,
      fonteUrl: json.fonte_tcu_url || cfg.urlPadrao,
    });
    carregarLote(db, json, {
      fonte_sistema: meta.fonte_sistema,
      fonte_url: meta.fonte_url,
      coletado_em: meta.coletado_em,
      raw_sha256: meta.raw_sha256,
    });
  }

  // 2. Ingestão automática de CSVs exportados do Painel TCU em transparencia/dados/tcu_exports/*.csv
  const dirTcuExports = path.join(dirDados, 'tcu_exports');
  let tcuCsvImportados = 0;
  if (fs.existsSync(dirTcuExports)) {
    const csvs = fs.readdirSync(dirTcuExports).filter((f) => f.toLowerCase().endsWith('.csv'));
    const repMapDb = new Map(
      db.prepare('SELECT id, codigo_emenda, codigo_ibge FROM repasses').all().map((r) => [r.id, r])
    );
    const insCnpjTcu = db.prepare(`
      INSERT OR IGNORE INTO entidades_cnpj
      (cnpj, razao_social, nome_fantasia, cnae_principal_codigo, cnae_principal_descricao,
       natureza_juridica, porte, situacao_cadastral, data_abertura, municipio, uf, sancao_ceis_cnep,
       fonte_sistema, fonte_url, coletado_em, raw_sha256)
      VALUES (?, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, ?, ?, ?, ?)
    `);
    const insPagTcu = db.prepare(`
      INSERT OR REPLACE INTO pagamentos_ponta
      (id, repasse_id, cnpj_beneficiario, nome_beneficiario_extrato, valor_pago, data_referencia,
       fonte_sistema, fonte_url, coletado_em, raw_sha256)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insAudTcu = db.prepare(`
      INSERT OR REPLACE INTO auditoria_buscas
      (id, codigo_emenda, codigo_ibge, fonte_sistema, status_busca, qtd_registros, detalhe, fonte_url, verificado_em)
      VALUES (?, ?, ?, 'TCU_PAINEL_CIDADAO', 'BUSCADO_ENCONTRADO', ?, ?, ?, ?)
    `);

    for (const arqCsv of csvs) {
      const repasseId = path.basename(arqCsv, path.extname(arqCsv));
      const repInfo = repMapDb.get(repasseId);
      if (!repInfo) continue;
      const resCsv = importarPagamentosTcuCsv({
        caminhoCsv: path.join(dirTcuExports, arqCsv),
        repasseId,
        fonteUrl: 'https://sites.tcu.gov.br/painel-de-acompanhamento-da-execucao-de-emendas/',
        dirRaw,
      });
      for (const pg of resCsv.pagamentos) {
        insCnpjTcu.run(
          pg.cnpj_beneficiario,
          pg.nome_beneficiario_extrato,
          pg.fonte_sistema,
          pg.fonte_url,
          pg.coletado_em,
          pg.raw_sha256
        );
        insPagTcu.run(
          pg.id,
          pg.repasse_id,
          pg.cnpj_beneficiario,
          pg.nome_beneficiario_extrato,
          pg.valor_pago,
          pg.data_referencia,
          pg.fonte_sistema,
          pg.fonte_url,
          pg.coletado_em,
          pg.raw_sha256
        );
      }
      insAudTcu.run(
        `AUD-TCU-${repInfo.codigo_emenda}`,
        repInfo.codigo_emenda,
        repInfo.codigo_ibge,
        resCsv.pagamentos.length,
        `CSV oficial do Painel TCU importado (${arqCsv}): ${resCsv.pagamentos.length} pagamento(s) CNPJ validado(s).`,
        resCsv.meta.fonte_url,
        resCsv.meta.coletado_em
      );
      tcuCsvImportados += resCsv.pagamentos.length;
    }
  }

  // Enriquecer data_emissao_empenho real a partir dos lotes de empenhos arquivados em raw/<uf>/transferegov/
  if (fs.existsSync(dirRaw)) {
    const updEmpData = db.prepare(`
      UPDATE emendas
      SET data_emissao_empenho = ?
      WHERE codigo_emenda IN (SELECT codigo_emenda FROM repasses WHERE id = ?)
        AND (data_emissao_empenho IS NULL OR data_emissao_empenho < ?)
    `);
    for (const sub of fs.readdirSync(dirRaw)) {
      if (!/^[a-z]{2}$/i.test(sub)) continue;
      const ufUpper = sub.toUpperCase();
      const dirTgovRaw = path.join(dirRaw, sub, 'transferegov');
      if (!fs.existsSync(dirTgovRaw)) continue;
      const arqsEmp = fs.readdirSync(dirTgovRaw).filter((f) => f.includes('empenho') && f.endsWith('.json'));
      for (const arq of arqsEmp) {
        try {
          const rows = JSON.parse(fs.readFileSync(path.join(dirTgovRaw, arq), 'utf8'));
          for (const r of Array.isArray(rows) ? rows : []) {
            if (r.id_plano_acao && r.data_emissao_empenho) {
              updEmpData.run(String(r.data_emissao_empenho), `REP-${ufUpper}-${r.id_plano_acao}`, String(r.data_emissao_empenho));
            }
          }
        } catch {
          // ignora arquivo malformado
        }
      }
    }
  }

  const resumo = {
    municipios: db.prepare('SELECT COUNT(*) AS n FROM municipios').get().n,
    parlamentares: db.prepare('SELECT COUNT(*) AS n FROM parlamentares').get().n,
    emendas: db.prepare('SELECT COUNT(*) AS n FROM emendas').get().n,
    repasses: db.prepare('SELECT COUNT(*) AS n FROM repasses').get().n,
    entidades_cnpj: db.prepare('SELECT COUNT(*) AS n FROM entidades_cnpj').get().n,
    socios_qsa: db.prepare('SELECT COUNT(*) AS n FROM socios_qsa').get().n,
    pagamentos_ponta: db.prepare('SELECT COUNT(*) AS n FROM pagamentos_ponta').get().n,
    contratos_pncp: db.prepare('SELECT COUNT(*) AS n FROM contratos_pncp').get().n,
    documentos_fonte: db.prepare('SELECT COUNT(*) AS n FROM documentos_fonte').get().n,
    secretarias_tce_sp: db.prepare('SELECT COUNT(*) AS n FROM despesas_secretarias_tce').get().n,
    auditoria_buscas: db.prepare('SELECT COUNT(*) AS n FROM auditoria_buscas').get().n,
    tcu_csv_pagamentos_importados: tcuCsvImportados,
    por_uf: db.prepare('SELECT m.uf, COUNT(DISTINCT r.id) AS repasses, ROUND(SUM(r.valor_repassado), 2) AS total FROM repasses r JOIN municipios m ON m.codigo_ibge = r.codigo_ibge GROUP BY m.uf ORDER BY m.uf').all(),
    caminho_db: caminhoDb,
  };

  db.close();
  return resumo;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const resumo = construirBanco();
  console.log('Banco SQLite construído com sucesso:');
  console.log(JSON.stringify(resumo, null, 2));
}
