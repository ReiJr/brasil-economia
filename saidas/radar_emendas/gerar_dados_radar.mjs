import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { agoraIso, formatarCnpj } from '../../transparencia/conectores/util.mjs';

export function gerarDadosRadar({
  caminhoDb = path.resolve('transparencia/dados/processed/radar_emendas.sqlite'),
  caminhoSaida = path.resolve('saidas/radar_emendas/dados_radar.js'),
} = {}) {
  const db = new DatabaseSync(caminhoDb);

  const municipios = db.prepare('SELECT * FROM municipios ORDER BY uf, nome').all();
  const parlamentares = db.prepare('SELECT * FROM parlamentares ORDER BY uf, nome').all();
  const emendas = db.prepare(`
    SELECT e.*, p.nome AS parlamentar_nome, p.partido AS parlamentar_partido,
           p.cargo AS parlamentar_cargo, p.uf AS parlamentar_uf, p.url_perfil AS parlamentar_url
    FROM emendas e
    JOIN parlamentares p ON p.id = e.parlamentar_id
    ORDER BY e.ano_emenda DESC, e.valor_alocado DESC
  `).all();

  const repasses = db.prepare(`
    SELECT r.*, m.nome AS municipio_nome, m.uf AS municipio_uf
    FROM repasses r
    JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
    ORDER BY r.ano_pago DESC, r.valor_repassado DESC
  `).all();

  const pagamentos = db.prepare(`
    SELECT
      pg.*,
      c.razao_social,
      c.nome_fantasia,
      c.cnae_principal_codigo,
      c.cnae_principal_descricao,
      c.natureza_juridica,
      c.municipio AS cnpj_municipio,
      c.uf AS cnpj_uf,
      c.situacao_cadastral,
      c.data_abertura,
      c.sancao_ceis_cnep,
      c.fonte_sistema AS cnpj_fonte_sistema,
      c.fonte_url AS cnpj_fonte_url
    FROM pagamentos_ponta pg
    JOIN entidades_cnpj c ON c.cnpj = pg.cnpj_beneficiario
    ORDER BY pg.valor_pago DESC
  `).all().map((row) => ({
    ...row,
    cnpj_formatado: formatarCnpj(row.cnpj_beneficiario),
  }));

  const socios = db.prepare('SELECT * FROM socios_qsa').all();
  const contratos = db.prepare('SELECT * FROM contratos_pncp ORDER BY valor_global DESC').all();
  const documentos = db.prepare('SELECT * FROM documentos_fonte ORDER BY data_publicacao DESC').all();
  const secretariasTce = db.prepare(`
    SELECT s.*, m.nome AS municipio_nome, m.uf AS municipio_uf
    FROM despesas_secretarias_tce s
    JOIN municipios m ON m.codigo_ibge = s.codigo_ibge
    ORDER BY m.nome, s.total_pago DESC
  `).all().map((row) => ({
    ...row,
    top_fornecedores: JSON.parse(row.top_fornecedores_json || '[]').map((f) => ({
      ...f,
      cnpj_formatado: formatarCnpj(f.cnpj),
    })),
  }));

  const lacunas = db.prepare(`
    SELECT l.*,
           m.nome AS municipio_nome, m.uf AS municipio_uf,
           e.ano_emenda, e.data_emissao_empenho, e.valor_alocado, e.valor_empenhado,
           p.id AS parlamentar_id, p.nome AS parlamentar_nome, p.partido AS parlamentar_partido,
           p.cargo AS parlamentar_cargo, p.email_oficial AS parlamentar_email, p.url_perfil AS parlamentar_url
    FROM lacunas_transparencia l
    JOIN municipios m ON m.codigo_ibge = l.codigo_ibge
    JOIN emendas e ON e.codigo_emenda = l.codigo_emenda
    JOIN parlamentares p ON p.id = e.parlamentar_id
    ORDER BY
      CASE l.severidade WHEN 'lacuna_critica' THEN 1 WHEN 'atencao' THEN 2 ELSE 3 END,
      e.valor_alocado DESC,
      l.id
  `).all();
  const pedidosLai = db.prepare('SELECT * FROM pedidos_lai ORDER BY id').all();
  const auditoriaBuscas = db.prepare('SELECT * FROM auditoria_buscas ORDER BY fonte_sistema, id').all();
  let cruzamentos = [];
  try {
    cruzamentos = db.prepare('SELECT * FROM cruzamentos_automaticos ORDER BY valor_referencia DESC, id').all();
  } catch {
    cruzamentos = [];
  }

  db.close();

  const catalogoPath = path.resolve('transparencia/dados/catalogo_ufs_brasil.json');
  let catalogoUfs = {};
  if (fs.existsSync(catalogoPath)) {
    try {
      catalogoUfs = JSON.parse(fs.readFileSync(catalogoPath, 'utf8'));
    } catch {
      catalogoUfs = {};
    }
  }
  const anosDisponiveis = [...new Set(emendas.map((e) => Number(e.ano_emenda)).filter(Boolean))].sort((a, b) => b - a);
  const pilotoSpPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  let verificacaoPartidos = [];
  if (fs.existsSync(pilotoSpPath)) {
    try {
      const spJson = JSON.parse(fs.readFileSync(pilotoSpPath, 'utf8'));
      verificacaoPartidos = Array.isArray(spJson.verificacao_cobertura_partidos)
        ? spJson.verificacao_cobertura_partidos
        : [];
    } catch {
      verificacaoPartidos = [];
    }
  }
  const totalAlocado = emendas.reduce((acc, e) => acc + Number(e.valor_alocado || 0), 0);
  const totalEmpenhado = emendas.reduce((acc, e) => acc + Number(e.valor_empenhado || 0), 0);
  const totalExecutado = emendas.reduce((acc, e) => acc + Number(e.valor_pago || 0), 0);
  const totalPagamentosPonta = pagamentos.reduce((acc, p) => acc + Number(p.valor_pago || 0), 0);

  const payload = {
    meta: {
      gerado_em: agoraIso(),
      ano_corrente: 2026,
      exercicios_coletados: anosDisponiveis,
      versao_schema: '1.1.0',
      aviso_metodologico:
        'Ferramenta estritamente consultiva. Exibe fatos públicos verificáveis com fonte oficial e identifica lacunas de transparência ativa sem emitir juízo de valor ou acusações.',
    },
    resumo: {
      total_emendas: emendas.length,
      total_parlamentares: parlamentares.length,
      total_alocado: Math.round(totalAlocado * 100) / 100,
      total_empenhado: Math.round(totalEmpenhado * 100) / 100,
      total_executado: Math.round(totalExecutado * 100) / 100,
      total_municipios: municipios.length,
      total_pagamentos_ponta: pagamentos.length,
      valor_pagamentos_ponta: Math.round(totalPagamentosPonta * 100) / 100,
      total_contratos_pncp: contratos.length,
      total_secretarias_tce: secretariasTce.length,
      total_cruzamentos: cruzamentos.length,
      total_lacunas: lacunas.length,
      total_minutas_lai: pedidosLai.length,
    },
    municipios,
    parlamentares,
    emendas,
    repasses,
    pagamentos,
    socios,
    contratos,
    documentos,
    secretarias_tce: secretariasTce,
    cruzamentos,
    auditoria_buscas: auditoriaBuscas,
    catalogo_ufs: catalogoUfs,
    verificacao_partidos: verificacaoPartidos,
    lacunas,
    pedidos_lai: pedidosLai,
  };

  const conteudoJs = `// Arquivo gerado automaticamente por saidas/radar_emendas/gerar_dados_radar.mjs\n// Nao editar manualmente: regenere a partir do banco SQLite auditado.\nwindow.RADAR_EMENDAS_DATA = ${JSON.stringify(payload, null, 2)};\n`;
  fs.writeFileSync(caminhoSaida, conteudoJs, 'utf8');
  return { caminhoSaida, resumo: payload.resumo };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = gerarDadosRadar();
  console.log('Dados do Radar de Emendas gerados:');
  console.log(JSON.stringify(res, null, 2));
}
