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
  const pedidosLai = db.prepare(`
    SELECT id, lacuna_id, orgao_destino, canal, email_destino, url_canal, email_parlamentar, assunto, status, protocolo_oficial
    FROM pedidos_lai
    ORDER BY id
  `).all();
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
  const classificarTipoEmenda = (tipoRaw) => {
    const t = String(tipoRaw || '').toLowerCase();
    if (t.includes('bancada') || t.includes('rp7')) {
      return { slug: 'bancada', rotulo: 'Bancada · RP7', nome: 'Emenda de Bancada Estadual' };
    }
    if (t.includes('comiss') || t.includes('rp8')) {
      return { slug: 'comissao', rotulo: 'Comissão · RP8', nome: 'Emenda de Comissão' };
    }
    if (t.includes('fundo a fundo') || (t.includes('saúde') && !t.includes('finalidade') && !t.includes('especial'))) {
      return { slug: 'saude', rotulo: 'Saúde · SUS', nome: 'Fundo a Fundo — Saúde (SUS)' };
    }
    if (t.includes('finalidade definida')) {
      return { slug: 'finalidade', rotulo: 'Finalidade · RP6', nome: 'Individual — Finalidade Definida' };
    }
    if (t.includes('especia') || t.includes('pix')) {
      return { slug: 'pix', rotulo: 'Pix · RP6', nome: 'Transferência Especial (Emenda Pix)' };
    }
    return { slug: 'finalidade', rotulo: 'Individual · RP6', nome: 'Emenda Individual' };
  };

  const tiposEmendaMap = new Map();
  for (const e of emendas) {
    const mod = classificarTipoEmenda(e.tipo_emenda);
    e.tipo_emenda_slug = mod.slug;
    if (!tiposEmendaMap.has(mod.slug)) {
      tiposEmendaMap.set(mod.slug, {
        slug: mod.slug,
        rotulo: mod.rotulo,
        nome: mod.nome,
        total_emendas: 0,
        valor_alocado: 0,
        valor_empenhado: 0,
      });
    }
    const it = tiposEmendaMap.get(mod.slug);
    it.total_emendas += 1;
    it.valor_alocado += Number(e.valor_alocado || 0);
    it.valor_empenhado += Number(e.valor_empenhado || 0);
  }
  const tiposEmendaResumo = [...tiposEmendaMap.values()]
    .map((t) => ({
      ...t,
      valor_alocado: Math.round(t.valor_alocado * 100) / 100,
      valor_empenhado: Math.round(t.valor_empenhado * 100) / 100,
    }))
    .sort((a, b) => b.total_emendas - a.total_emendas);

  const totalAlocado = emendas.reduce((acc, e) => acc + Number(e.valor_alocado || 0), 0);
  const totalEmpenhado = emendas.reduce((acc, e) => acc + Number(e.valor_empenhado || 0), 0);
  const totalExecutado = emendas.reduce((acc, e) => acc + Number(e.valor_pago || 0), 0);
  const totalPagamentosPonta = pagamentos.reduce((acc, p) => acc + Number(p.valor_pago || 0), 0);

  const ehFornecedorPriv = (p) =>
    !(p.natureza_juridica || '').toLowerCase().includes('município') &&
    !(p.natureza_juridica || '').toLowerCase().includes('órgão público') &&
    String(p.cnae_principal_codigo || '') !== '8411600';

  const ufPorIbge = new Map(municipios.map((m) => [m.codigo_ibge, m.uf]));
  const ufPorRepasse = new Map(repasses.map((r) => [r.id, r.municipio_uf]));
  const ufPorEmenda = new Map(repasses.map((r) => [r.codigo_emenda, r.municipio_uf]));
  const minutaPorLacuna = new Map(pedidosLai.map((p) => [p.lacuna_id, p]));

  // Resumo compacto por repasse (mantém Aba 1 e Funil 100% exatos sem baixar chunks de UF)
  const repasseStats = {};
  for (const r of repasses) {
    repasseStats[r.id] = { l: 0, m: 0, p: 0, t: [] };
  }
  for (const p of pagamentos) {
    if (repasseStats[p.repasse_id] && ehFornecedorPriv(p)) {
      repasseStats[p.repasse_id].p += 1;
    }
  }
  const lacunasPorTipoMap = new Map();
  for (const l of lacunas) {
    const k = l.tipo_lacuna || 'OUTROS';
    if (!lacunasPorTipoMap.has(k)) {
      lacunasPorTipoMap.set(k, { tipo_lacuna: k, severidade: l.severidade || 'info', total: 0 });
    }
    lacunasPorTipoMap.get(k).total += 1;
    if (l.repasse_id && repasseStats[l.repasse_id]) {
      const st = repasseStats[l.repasse_id];
      st.l += 1;
      if (minutaPorLacuna.has(l.id)) st.m += 1;
      if (!st.t.some((x) => x[0] === l.tipo_lacuna)) {
        st.t.push([l.tipo_lacuna, l.severidade]);
      }
    }
  }
  const lacunasPorTipo = [...lacunasPorTipoMap.values()].sort((a, b) => b.total - a.total);

  // Separar dados pesados em chunks sob demanda por UF (ufs/<uf>.js)
  const ufsUnicas = [...new Set(municipios.map((m) => m.uf).filter(Boolean))].sort();
  const chunksPorUf = new Map();
  for (const uf of ufsUnicas) {
    chunksPorUf.set(uf, {
      uf,
      pagamentos: [],
      socios: [],
      contratos: [],
      documentos: [],
      auditoria_buscas: [],
      lacunas: [],
      pedidos_lai: [],
    });
  }

  const cnpjsPorUf = new Map(ufsUnicas.map((uf) => [uf, new Set()]));
  for (const p of pagamentos) {
    const uf = ufPorRepasse.get(p.repasse_id);
    if (uf && chunksPorUf.has(uf)) {
      chunksPorUf.get(uf).pagamentos.push(p);
      if (p.cnpj_beneficiario) cnpjsPorUf.get(uf).add(p.cnpj_beneficiario);
    }
  }
  for (const c of contratos) {
    const uf = ufPorIbge.get(c.codigo_ibge);
    if (uf && chunksPorUf.has(uf)) {
      chunksPorUf.get(uf).contratos.push(c);
      if (c.cnpj_contratado) cnpjsPorUf.get(uf).add(c.cnpj_contratado);
    }
  }
  for (const s of socios) {
    for (const [uf, cnpjSet] of cnpjsPorUf.entries()) {
      if (cnpjSet.has(s.cnpj)) {
        chunksPorUf.get(uf).socios.push(s);
      }
    }
  }
  for (const d of documentos) {
    const uf = ufPorIbge.get(d.codigo_ibge);
    if (uf && chunksPorUf.has(uf)) {
      chunksPorUf.get(uf).documentos.push(d);
    }
  }
  for (const a of auditoriaBuscas) {
    const uf = (a.codigo_ibge && ufPorIbge.get(a.codigo_ibge)) || (a.codigo_emenda && ufPorEmenda.get(a.codigo_emenda));
    if (uf && chunksPorUf.has(uf)) {
      chunksPorUf.get(uf).auditoria_buscas.push(a);
    }
  }
  for (const l of lacunas) {
    const uf = l.municipio_uf || ufPorIbge.get(l.codigo_ibge);
    if (uf && chunksPorUf.has(uf)) {
      chunksPorUf.get(uf).lacunas.push(l);
      const min = minutaPorLacuna.get(l.id);
      if (min) chunksPorUf.get(uf).pedidos_lai.push(min);
    }
  }

  const dirUfs = path.join(path.dirname(caminhoSaida), 'ufs');
  fs.mkdirSync(dirUfs, { recursive: true });
  for (const oldFile of fs.readdirSync(dirUfs).filter((f) => f.endsWith('.js'))) {
    fs.unlinkSync(path.join(dirUfs, oldFile));
  }
  const chunksGerados = [];
  for (const [uf, chunk] of chunksPorUf.entries()) {
    const ufFile = path.join(dirUfs, `${uf.toLowerCase()}.js`);
    const jsChunk = `// Chunk sob demanda da UF ${uf} gerado por gerar_dados_radar.mjs\nwindow.__MBC_RADAR_LOAD_UF__&&window.__MBC_RADAR_LOAD_UF__(${JSON.stringify(uf)},${JSON.stringify(chunk)});\n`;
    fs.writeFileSync(ufFile, jsChunk, 'utf8');
    chunksGerados.push({ uf, bytes: Buffer.byteLength(jsChunk, 'utf8') });
  }

  const payload = {
    meta: {
      gerado_em: agoraIso(),
      ano_corrente: 2026,
      exercicios_coletados: anosDisponiveis,
      versao_schema: '1.2.0',
      modo_chunks_uf: true,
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
    ufs_chunks: ufsUnicas,
    tipos_emenda: tiposEmendaResumo,
    repasse_stats: repasseStats,
    lacunas_por_tipo: lacunasPorTipo,
    municipios,
    parlamentares,
    emendas,
    repasses,
    pagamentos: [],
    socios: [],
    contratos: [],
    documentos: [],
    secretarias_tce: secretariasTce,
    cruzamentos,
    auditoria_buscas: [],
    catalogo_ufs: catalogoUfs,
    verificacao_partidos: verificacaoPartidos,
    lacunas: [],
    pedidos_lai: [],
  };

  const conteudoJs = `// Arquivo gerado automaticamente por saidas/radar_emendas/gerar_dados_radar.mjs\n// Nao editar manualmente: regenere a partir do banco SQLite auditado.\nwindow.RADAR_EMENDAS_DATA=${JSON.stringify(payload)};\n`;
  fs.writeFileSync(caminhoSaida, conteudoJs, 'utf8');
  return {
    caminhoSaida,
    bytes_base: Buffer.byteLength(conteudoJs, 'utf8'),
    total_chunks_uf: chunksGerados.length,
    resumo: payload.resumo,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = gerarDadosRadar();
  console.log('Dados do Radar de Emendas gerados:');
  console.log(JSON.stringify(res, null, 2));
}
