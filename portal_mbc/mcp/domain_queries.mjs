import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const API_DIR = path.join(ROOT, 'dist', 'mbc', 'api', 'v1');
const SQLITE_PATH = path.join(ROOT, 'transparencia', 'dados', 'processed', 'radar_emendas.sqlite');
const SQLITE_CONGRESSO_PATH = path.join(ROOT, 'legislativo', 'dados', 'processed', 'congresso.sqlite');
const RADAR_JS_PATH = path.join(ROOT, 'saidas', 'radar_emendas', 'dados_radar.js');
const CONGRESSO_JS_PATH = path.join(ROOT, 'saidas', 'congresso_web', 'dados_congresso.js');

const AVISO_NAO_ACUSACAO =
  'Ferramenta estritamente consultiva e apartidária (Movimento Brasil Conhece). Exibe fatos públicos verificáveis com fonte oficial e identifica lacunas de transparência ativa sem emitir acusações ou juízo de valor.';

function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function lerJsonApi(nome) {
  const full = path.join(API_DIR, nome);
  if (!fs.existsSync(full)) {
    throw new Error(`Arquivo ${nome} não encontrado em dist/mbc/api/v1/. Execute: node portal_mbc/scripts/build_portal.mjs`);
  }
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

let radarCache = null;
function carregarRadarFallback() {
  if (radarCache) return radarCache;
  const code = fs.readFileSync(RADAR_JS_PATH, 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  radarCache = ctx.window.RADAR_EMENDAS_DATA;
  return radarCache;
}

let congressoCache = null;
function carregarCongressoFallback() {
  if (congressoCache) return congressoCache;
  const code = fs.readFileSync(CONGRESSO_JS_PATH, 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  congressoCache = ctx.window.CONGRESSO_MBC_DATA;
  return congressoCache;
}

export function obterResumoPortal() {
  const catalog = lerJsonApi('catalog.json');
  const resumo = lerJsonApi('resumo.json');
  return {
    portal: catalog.nome,
    versao_api: catalog.versao_api,
    aviso_metodologico: AVISO_NAO_ACUSACAO,
    pilares: catalog.pilares,
    resumo,
  };
}

export function buscarGeral({ termo, pilar = null, limite = 12 } = {}) {
  const q = norm(termo);
  if (!q || q.length < 2) {
    return {
      termo: termo || '',
      total_encontrados: 0,
      resultados: [],
      aviso: 'Informe um termo com pelo menos 2 caracteres (ex.: Osasco, Selic, Emenda Pix, DBGG).',
    };
  }
  const lim = Math.max(1, Math.min(Number(limite) || 12, 50));
  const idx = lerJsonApi('search_index.json');
  const tokens = q.split(/\s+/).filter(Boolean);

  const filtrados = (idx.itens || [])
    .filter((item) => !pilar || item.pilar === pilar)
    .map((item) => {
      const tNorm = norm(item.titulo);
      let score = 0;
      for (const tk of tokens) {
        if (tNorm.startsWith(tk)) score += 12;
        else if (tNorm.includes(tk)) score += 7;
        else if (item.keywords && item.keywords.includes(tk)) score += 3;
        else return null;
      }
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return {
    termo,
    pilar: pilar || 'todos',
    total_encontrados: filtrados.length,
    exibidos: Math.min(filtrados.length, lim),
    resultados: filtrados.slice(0, lim).map(({ item }) => ({
      id: item.id,
      tipo: item.tipo,
      pilar: item.pilar,
      titulo: item.titulo,
      subtitulo: item.subtitulo,
      rota_portal: item.url,
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarEmendas({ uf, municipio, parlamentar, partido, ano, limite = 15 } = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 15, 50));
  const ufNorm = uf ? String(uf).trim().toUpperCase() : null;
  const munNorm = municipio ? norm(municipio) : null;
  const parlNorm = parlamentar ? norm(parlamentar) : null;
  const partNorm = partido ? norm(partido) : null;
  const anoNum = ano ? Number(ano) : null;

  let linhas = [];

  if (fs.existsSync(SQLITE_PATH)) {
    const db = new DatabaseSync(SQLITE_PATH, { readOnly: true });
    try {
      const rows = db.prepare(`
        SELECT
          e.codigo_emenda,
          e.ano_emenda,
          e.tipo_emenda,
          e.funcao_governo,
          e.valor_alocado,
          e.valor_empenhado,
          e.valor_pago AS valor_executado,
          e.fonte_sistema,
          e.fonte_url,
          e.coletado_em,
          e.raw_sha256,
          p.id AS parlamentar_id,
          p.nome AS parlamentar_nome,
          p.partido AS parlamentar_partido,
          p.uf AS parlamentar_uf,
          p.cargo AS parlamentar_cargo,
          m.codigo_ibge,
          m.nome AS municipio_nome,
          m.uf AS municipio_uf,
          r.valor_repassado,
          r.conta_bancaria_exclusiva,
          r.status_execucao
        FROM repasses r
        JOIN emendas e ON e.codigo_emenda = r.codigo_emenda
        JOIN parlamentares p ON p.id = e.parlamentar_id
        JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
        ORDER BY r.valor_repassado DESC, e.ano_emenda DESC
      `).all();
      linhas = rows;
    } finally {
      db.close();
    }
  } else {
    const radar = carregarRadarFallback();
    const emMap = new Map((radar.emendas || []).map((e) => [e.codigo_emenda, e]));
    linhas = (radar.repasses || []).map((r) => {
      const e = emMap.get(r.codigo_emenda) || {};
      return {
        codigo_emenda: r.codigo_emenda,
        ano_emenda: e.ano_emenda,
        tipo_emenda: e.tipo_emenda,
        funcao_governo: e.funcao_governo,
        valor_alocado: e.valor_alocado,
        valor_empenhado: e.valor_empenhado,
        valor_executado: e.valor_pago,
        fonte_sistema: r.fonte_sistema || e.fonte_sistema,
        fonte_url: r.fonte_url || e.fonte_url,
        coletado_em: r.coletado_em || e.coletado_em,
        raw_sha256: r.raw_sha256 || e.raw_sha256,
        parlamentar_id: e.parlamentar_id,
        parlamentar_nome: e.parlamentar_nome,
        parlamentar_partido: e.parlamentar_partido,
        parlamentar_uf: e.parlamentar_uf,
        parlamentar_cargo: e.parlamentar_cargo,
        codigo_ibge: r.codigo_ibge,
        municipio_nome: r.municipio_nome,
        municipio_uf: r.municipio_uf,
        valor_repassado: r.valor_repassado,
        conta_bancaria_exclusiva: r.conta_bancaria_exclusiva,
        status_execucao: r.status_execucao,
      };
    });
  }

  const filtradas = linhas.filter((l) => {
    if (ufNorm && String(l.municipio_uf || '').toUpperCase() !== ufNorm && String(l.parlamentar_uf || '').toUpperCase() !== ufNorm) {
      return false;
    }
    if (anoNum && Number(l.ano_emenda) !== anoNum) return false;
    if (munNorm && !norm(l.municipio_nome).includes(munNorm) && String(l.codigo_ibge) !== munNorm) return false;
    if (parlNorm && !norm(l.parlamentar_nome).includes(parlNorm) && norm(l.parlamentar_id) !== parlNorm) return false;
    if (partNorm && norm(l.parlamentar_partido) !== partNorm) return false;
    return true;
  });

  const somaRepassado = filtradas.reduce((acc, x) => acc + Number(x.valor_repassado || 0), 0);
  const somaEmpenhado = filtradas.reduce((acc, x) => acc + Number(x.valor_empenhado || 0), 0);
  const somaExecutado = filtradas.reduce((acc, x) => acc + Number(x.valor_executado || 0), 0);

  return {
    filtros_aplicados: { uf: ufNorm, municipio: municipio || null, parlamentar: parlamentar || null, partido: partido || null, ano: anoNum },
    total_registros_encontrados: filtradas.length,
    exibidos: Math.min(filtradas.length, lim),
    totais_recorte_brl: {
      valor_previsto_repassado: Math.round(somaRepassado * 100) / 100,
      valor_empenhado_emendas: Math.round(somaEmpenhado * 100) / 100,
      valor_executado_emendas: Math.round(somaExecutado * 100) / 100,
    },
    registros: filtradas.slice(0, lim).map((x) => ({
      codigo_emenda: x.codigo_emenda,
      ano_emenda: x.ano_emenda,
      tipo_emenda: x.tipo_emenda,
      funcao_governo: x.funcao_governo,
      parlamentar: {
        id: x.parlamentar_id,
        nome: x.parlamentar_nome,
        partido: x.parlamentar_partido,
        uf: x.parlamentar_uf,
        cargo: x.parlamentar_cargo,
      },
      municipio: {
        codigo_ibge: x.codigo_ibge,
        nome: x.municipio_nome,
        uf: x.municipio_uf,
      },
      valores_brl: {
        previsto_repasse: x.valor_repassado,
        empenhado: x.valor_empenhado,
        executado: x.valor_executado,
      },
      conta_bancaria_exclusiva: Boolean(x.conta_bancaria_exclusiva),
      status_execucao: x.status_execucao,
      proveniencia: {
        fonte_sistema: x.fonte_sistema,
        fonte_url: x.fonte_url,
        coletado_em: x.coletado_em,
        raw_sha256: x.raw_sha256,
      },
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarLacunasTransparencia({ uf, municipio, tipo_lacuna, limite = 15 } = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 15, 50));
  const ufNorm = uf ? String(uf).trim().toUpperCase() : null;
  const munNorm = municipio ? norm(municipio) : null;
  const tipoNorm = tipo_lacuna ? String(tipo_lacuna).trim().toUpperCase() : null;

  let lacunas = [];
  if (fs.existsSync(SQLITE_PATH)) {
    const db = new DatabaseSync(SQLITE_PATH, { readOnly: true });
    try {
      lacunas = db.prepare(`
        SELECT l.id, l.tipo_lacuna, l.severidade, l.descricao_objetiva, l.hipoteses_legitimas,
               l.orgao_responsavel, l.canal_lai, l.detectado_em,
               l.codigo_emenda, l.codigo_ibge, m.nome AS municipio_nome, m.uf AS municipio_uf,
               e.ano_emenda, e.valor_alocado, p.nome AS parlamentar_nome, p.partido AS parlamentar_partido,
               e.fonte_sistema, e.fonte_url, e.coletado_em
        FROM lacunas_transparencia l
        JOIN municipios m ON m.codigo_ibge = l.codigo_ibge
        JOIN emendas e ON e.codigo_emenda = l.codigo_emenda
        JOIN parlamentares p ON p.id = e.parlamentar_id
        ORDER BY CASE l.severidade WHEN 'lacuna_critica' THEN 1 WHEN 'atencao' THEN 2 ELSE 3 END, e.valor_alocado DESC
      `).all();
    } finally {
      db.close();
    }
  } else {
    const radar = carregarRadarFallback();
    lacunas = radar.lacunas || [];
  }

  const filtradas = lacunas.filter((l) => {
    if (ufNorm && String(l.municipio_uf || '').toUpperCase() !== ufNorm) return false;
    if (munNorm && !norm(l.municipio_nome).includes(munNorm) && String(l.codigo_ibge) !== munNorm) return false;
    if (tipoNorm && String(l.tipo_lacuna || '').toUpperCase() !== tipoNorm) return false;
    return true;
  });

  return {
    filtros_aplicados: { uf: ufNorm, municipio: municipio || null, tipo_lacuna: tipoNorm },
    total_lacunas_encontradas: filtradas.length,
    exibidas: Math.min(filtradas.length, lim),
    nota_nao_acusacao:
      'Uma lacuna indica ausência de vínculo público localizável nas bases federais/estaduais consultadas — NÃO constitui acusação de irregularidade. Sempre verifique as hipóteses legítimas e, se necessário, utilize a Lei de Acesso à Informação (Lei nº 12.527/2011).',
    lacunas: filtradas.slice(0, lim),
  };
}

export function consultarEconomia({ ano_inicio = 2015, ano_fim = 2026 } = {}) {
  const eco = lerJsonApi('economia.json');
  const ini = Number(ano_inicio) || 2015;
  const fim = Number(ano_fim) || 2026;
  const serie = (eco.serie_anual || []).filter((p) => Number(p.ano) >= ini && Number(p.ano) <= fim);

  return {
    meta: eco.meta,
    kpis_destaque: eco.kpis,
    periodo_filtrado: { ano_inicio: ini, ano_fim: fim, total_pontos: serie.length },
    serie_anual: serie,
    estudos_disponiveis: eco.estudos,
    aviso_metodologico:
      'Dados oficiais primários (IBGE, BCB, Tesouro RTN, BIS, FMI, WDI, PWT 11.0). Valores de 2026* são preliminares (acumulado 12m até out/2026 sobre PIB 4T até 2026Q3).',
  };
}

export function consultarGlossario({ termo, pilar = null } = {}) {
  const q = norm(termo);
  const eco = lerJsonApi('economia.json');
  const eme = lerJsonApi('emendas.json');
  const cong = lerJsonApi('congresso.json');
  const todos = [...(eco.glossario || []), ...(eme.glossario || []), ...(cong.glossario || [])].filter(
    (g) => !pilar || g.pilar === pilar
  );

  if (!q) {
    return {
      total_termos: todos.length,
      termos: todos.slice(0, 20),
    };
  }

  const encontrados = todos.filter((g) =>
    norm(`${g.termo} ${g.categoria} ${g.o_que_e} ${g.exemplo || ''} ${g.importancia || ''} ${g.debate || ''}`).includes(q)
  );

  return {
    termo_buscado: termo,
    total_encontrados: encontrados.length,
    termos: encontrados.slice(0, 15),
  };
}

export function consultarPautaCongresso({ casa = null, limite = 10 } = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 10, 30));
  const casaNorm = casa ? String(casa).trim().toLowerCase() : null;

  let sessoes = [];
  if (fs.existsSync(SQLITE_CONGRESSO_PATH)) {
    const db = new DatabaseSync(SQLITE_CONGRESSO_PATH, { readOnly: true });
    try {
      const sRows = db
        .prepare('SELECT * FROM sessoes_plenarias ORDER BY data_inicio DESC LIMIT 40')
        .all()
        .filter((s) => !casaNorm || s.casa === casaNorm)
        .slice(0, lim);

      const getItens = db.prepare(`
        SELECT pi.ordem, pi.titulo_item, pi.regime, pi.situacao_item, pi.relator_nome,
               pr.proposicao_id, pr.identificacao, pr.ementa, pr.url_oficial, pr.tem_tema_fiscal
        FROM pauta_itens pi
        LEFT JOIN proposicoes pr ON pr.proposicao_id = pi.proposicao_id
        WHERE pi.sessao_id = ?
        ORDER BY pi.ordem ASC
      `);

      sessoes = sRows.map((s) => ({
        sessao_id: s.id,
        casa: s.casa,
        data_inicio: s.data_inicio,
        tipo_evento: s.tipo_evento,
        situacao: s.situacao,
        descricao: s.descricao,
        url_oficial: s.url_oficial,
        itens: getItens.all(s.id).slice(0, 15),
        proveniencia: {
          fonte_sistema: s.fonte_sistema,
          fonte_url: s.fonte_url,
          coletado_em: s.coletado_em,
          raw_sha256: s.raw_sha256,
        },
      }));
    } finally {
      db.close();
    }
  } else {
    const cong = carregarCongressoFallback();
    sessoes = (cong.sessoes_pauta || [])
      .filter((s) => !casaNorm || s.casa === casaNorm)
      .slice(0, lim);
  }

  return {
    filtros_aplicados: { casa: casaNorm },
    total_sessoes_retornadas: sessoes.length,
    sessoes,
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarVotacoesRecentes({
  casa = null,
  tema = null,
  apenas_nominais = false,
  apenas_merito = true,
  limite = 15,
} = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 15, 50));
  const casaNorm = casa ? String(casa).trim().toLowerCase() : null;
  const temaNorm = tema ? norm(tema) : null;

  let rows = [];
  if (fs.existsSync(SQLITE_CONGRESSO_PATH)) {
    const db = new DatabaseSync(SQLITE_CONGRESSO_PATH, { readOnly: true });
    try {
      rows = db.prepare(`
        SELECT v.*, p.identificacao AS prop_ident, p.ementa AS prop_ementa, p.temas_json,
               p.url_oficial AS prop_url, p.tem_tema_fiscal
        FROM votacoes v
        LEFT JOIN proposicoes p ON p.proposicao_id = v.proposicao_id
        ORDER BY v.data_hora DESC
      `).all();
    } finally {
      db.close();
    }
  } else {
    const cong = carregarCongressoFallback();
    rows = (cong.votacoes || []).map((v) => ({
      ...v,
      prop_ident: v.proposicao?.identificacao || null,
      prop_ementa: v.proposicao?.ementa || null,
      temas_json: JSON.stringify(v.proposicao?.temas || []),
      prop_url: v.proposicao?.url_oficial || null,
      tem_tema_fiscal: v.proposicao?.tem_tema_fiscal ? 1 : 0,
    }));
  }

  const filtradas = rows.filter((v) => {
    if (casaNorm && v.casa !== casaNorm) return false;
    if (apenas_nominais && v.tipo_votacao !== 'nominal') return false;
    if (apenas_merito && Number(v.eh_votacao_principal) === 0) return false;
    if (temaNorm) {
      const hay = norm(`${v.prop_ident || ''} ${v.prop_ementa || ''} ${v.descricao_oficial || ''} ${v.temas_json || ''}`);
      if (!hay.includes(temaNorm)) return false;
    }
    return true;
  });

  return {
    filtros_aplicados: { casa: casaNorm, tema: tema || null, apenas_nominais: Boolean(apenas_nominais), apenas_merito: Boolean(apenas_merito) },
    total_encontradas: filtradas.length,
    exibidas: Math.min(filtradas.length, lim),
    votacoes: filtradas.slice(0, lim).map((v) => ({
      votacao_id: v.votacao_id,
      casa: v.casa,
      data_dia: v.data_dia,
      tipo_votacao: v.tipo_votacao,
      eh_votacao_principal: Boolean(v.eh_votacao_principal),
      resultado: v.resultado_texto,
      proposicao: v.prop_ident || null,
      ementa_oficial: v.prop_ementa || null,
      descricao_oficial: v.descricao_oficial,
      placar: {
        sim: v.placar_sim,
        nao: v.placar_nao,
        abstencao: v.placar_abstencao,
        obstrucao: v.placar_obstrucao,
        total_nominais: v.total_votos_nominais,
      },
      url_oficial: v.url_oficial,
      url_proposicao: v.prop_url,
      proveniencia: {
        fonte_sistema: v.fonte_sistema,
        fonte_url: v.fonte_url,
        coletado_em: v.coletado_em,
        raw_sha256: v.raw_sha256,
      },
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarComoVotouParlamentar({ parlamentar, casa = null, uf = null, tema = null, limite = 20 } = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 20, 50));
  const parlNorm = norm(parlamentar);
  const casaNorm = casa ? String(casa).trim().toLowerCase() : null;
  const ufNorm = uf ? String(uf).trim().toUpperCase() : null;
  const temaNorm = tema ? norm(tema) : null;

  if (!parlNorm || parlNorm.length < 2) {
    return { erro: 'Informe o nome ou ID canônico do parlamentar (mínimo 2 caracteres).' };
  }

  let votos = [];
  if (fs.existsSync(SQLITE_CONGRESSO_PATH)) {
    const db = new DatabaseSync(SQLITE_CONGRESSO_PATH, { readOnly: true });
    try {
      votos = db.prepare(`
        SELECT
          vp.votacao_id, vp.parlamentar_id, vp.voto_bruto, vp.voto_normalizado,
          COALESCE(vp.partido_no_dia, p.partido) AS partido_no_dia,
          COALESCE(vp.uf_no_dia, p.uf) AS uf_no_dia,
          vp.alinhado_partido,
          vp.fonte_sistema, vp.fonte_url, vp.coletado_em, vp.raw_sha256,
          p.nome AS parlamentar_nome, p.casa, p.url_perfil,
          v.data_dia, v.descricao_oficial, v.resultado_texto, v.url_oficial AS vot_url,
          pr.identificacao AS prop_ident, pr.ementa AS prop_ementa
        FROM votos_parlamentares vp
        JOIN parlamentares_leg p ON p.parlamentar_id = vp.parlamentar_id
        JOIN votacoes v ON v.votacao_id = vp.votacao_id
        LEFT JOIN proposicoes pr ON pr.proposicao_id = v.proposicao_id
        ORDER BY v.data_hora DESC
      `).all();
    } finally {
      db.close();
    }
  }

  const filtrados = votos.filter((r) => {
    if (!norm(r.parlamentar_nome).includes(parlNorm) && norm(r.parlamentar_id) !== parlNorm) return false;
    if (casaNorm && r.casa !== casaNorm) return false;
    if (ufNorm && String(r.uf_no_dia || '').toUpperCase() !== ufNorm) return false;
    if (temaNorm && !norm(`${r.prop_ident || ''} ${r.prop_ementa || ''} ${r.descricao_oficial || ''}`).includes(temaNorm)) return false;
    return true;
  });

  return {
    filtros_aplicados: { parlamentar, casa: casaNorm, uf: ufNorm, tema: tema || null },
    total_votos_encontrados: filtrados.length,
    exibidos: Math.min(filtrados.length, lim),
    votos: filtrados.slice(0, lim).map((r) => ({
      parlamentar_id: r.parlamentar_id,
      parlamentar_nome: r.parlamentar_nome,
      casa: r.casa,
      partido_no_dia: r.partido_no_dia,
      uf_no_dia: r.uf_no_dia,
      data_dia: r.data_dia,
      proposicao: r.prop_ident || null,
      ementa_oficial: r.prop_ementa || null,
      descricao_votacao: r.descricao_oficial,
      voto: r.voto_bruto,
      voto_normalizado: r.voto_normalizado,
      alinhado_partido: r.alinhado_partido === null ? null : Boolean(r.alinhado_partido),
      url_votacao: r.vot_url,
      proveniencia: {
        fonte_sistema: r.fonte_sistema,
        fonte_url: r.fonte_url,
        coletado_em: r.coletado_em,
        raw_sha256: r.raw_sha256,
      },
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarPerfilParlamentarCompleto({ parlamentar, uf = null } = {}) {
  const parlNorm = norm(parlamentar);
  const ufNorm = uf ? String(uf).trim().toUpperCase() : null;
  if (!parlNorm || parlNorm.length < 2) {
    return { erro: 'Informe o nome ou ID canônico do parlamentar.' };
  }

  let match = null;
  let votosRecentes = [];

  if (fs.existsSync(SQLITE_CONGRESSO_PATH)) {
    const db = new DatabaseSync(SQLITE_CONGRESSO_PATH, { readOnly: true });
    try {
      const todos = db.prepare(`
        SELECT p.*, c.qtd_emendas, c.valor_alocado, c.valor_empenhado, c.valor_pago,
               c.qtd_municipios_atendidos, c.qtd_votacoes_nominais, c.taxa_alinhamento_partido_pct
        FROM parlamentares_leg p
        LEFT JOIN cruzamento_parlamentar_emendas c ON c.parlamentar_id = p.parlamentar_id
        ORDER BY COALESCE(c.qtd_votacoes_nominais, 0) DESC, COALESCE(c.valor_alocado, 0) DESC
      `).all();

      match = todos.find((p) => {
        if (ufNorm && String(p.uf || '').toUpperCase() !== ufNorm) return false;
        return norm(p.parlamentar_id) === parlNorm || norm(p.nome).includes(parlNorm);
      });

      if (match) {
        votosRecentes = db.prepare(`
          SELECT vp.data_dia, vp.voto_bruto, vp.voto_normalizado, vp.alinhado_partido,
                 vp.descricao_oficial, vp.prop_ident, vp.vot_url
          FROM (
            SELECT v.data_dia, v.data_hora, vp.voto_bruto, vp.voto_normalizado, vp.alinhado_partido,
                   v.descricao_oficial, pr.identificacao AS prop_ident, v.url_oficial AS vot_url
            FROM votos_parlamentares vp
            JOIN votacoes v ON v.votacao_id = vp.votacao_id
            LEFT JOIN proposicoes pr ON pr.proposicao_id = v.proposicao_id
            WHERE vp.parlamentar_id = ?
            ORDER BY v.data_hora DESC
            LIMIT 10
          ) vp
        `).all(match.parlamentar_id);
      }
    } finally {
      db.close();
    }
  }

  if (!match) {
    return {
      parlamentar_buscado: parlamentar,
      encontrado: false,
      aviso: 'Nenhum parlamentar localizado no cadastro legislativo atual com esse filtro.',
    };
  }

  const resumoEmendas = match.emendas_parlamentar_id
    ? consultarEmendas({ parlamentar: match.emendas_parlamentar_id, limite: 8 })
    : { total_registros_encontrados: 0, totais_recorte_brl: null, registros: [] };

  return {
    encontrado: true,
    parlamentar: {
      parlamentar_id: match.parlamentar_id,
      emendas_parlamentar_id: match.emendas_parlamentar_id,
      nome: match.nome,
      cargo: match.cargo,
      casa: match.casa,
      partido: match.partido,
      uf: match.uf,
      em_exercicio: Boolean(match.em_exercicio),
      url_perfil: match.url_perfil,
      proveniencia: {
        fonte_sistema: match.fonte_sistema,
        fonte_url: match.fonte_url,
        coletado_em: match.coletado_em,
        raw_sha256: match.raw_sha256,
      },
    },
    congresso: {
      qtd_votacoes_nominais_janela: Number(match.qtd_votacoes_nominais || 0),
      taxa_alinhamento_partido_pct: match.taxa_alinhamento_partido_pct ?? null,
      votos_recentes: votosRecentes,
    },
    emendas: {
      qtd_emendas_base: Number(match.qtd_emendas || 0),
      valor_alocado_brl: Number(match.valor_alocado || 0),
      valor_empenhado_brl: Number(match.valor_empenhado || 0),
      valor_pago_brl: Number(match.valor_pago || 0),
      qtd_municipios_atendidos: Number(match.qtd_municipios_atendidos || 0),
      amostra_repasses: resumoEmendas.registros || [],
    },
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarBoletins({ tema = null, limite = 10 } = {}) {
  const data = lerJsonApi('boletins.json');
  const lim = Math.max(1, Math.min(Number(limite) || 10, 30));
  const temaNorm = tema ? norm(tema) : null;
  const filtrados = (data.boletins || []).filter((b) => {
    if (!temaNorm) return true;
    return norm(`${b.tema} ${b.titulo} ${b.subtitulo}`).includes(temaNorm);
  });

  return {
    meta: data.meta,
    total_encontrados: filtrados.length,
    exibidos: Math.min(filtrados.length, lim),
    boletins: filtrados.slice(0, lim),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarArtigos({ trilha = null, termo = null, limite = 10 } = {}) {
  const data = lerJsonApi('artigos.json');
  const lim = Math.max(1, Math.min(Number(limite) || 10, 30));
  const trilhaNorm = trilha ? String(trilha).trim().toLowerCase() : null;
  const termoNorm = termo ? norm(termo) : null;
  const filtrados = (data.artigos || []).filter((a) => {
    if (trilhaNorm && a.trilha !== trilhaNorm) return false;
    if (termoNorm && !norm(`${a.titulo} ${a.subtitulo} ${a.trilha_label || ''} ${a.pergunta_reflexao || ''}`).includes(termoNorm)) {
      return false;
    }
    return true;
  });

  return {
    meta: data.meta,
    total_encontrados: filtrados.length,
    exibidos: Math.min(filtrados.length, lim),
    artigos: filtrados.slice(0, lim),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarSugsSenado({ status = 'todas', tema = null, termo = null, limite = 15 } = {}) {
  const conteudoPath = path.join(ROOT, 'pl_participativa', 'dados', 'processed', 'conteudo_participativo.json');
  if (!fs.existsSync(conteudoPath)) {
    return { erro: 'Base de Sugestões Legislativas (SUGs) ainda não gerada.' };
  }
  const data = JSON.parse(fs.readFileSync(conteudoPath, 'utf8'));
  const lim = Math.max(1, Math.min(Number(limite) || 15, 50));
  const st = String(status || 'todas').toLowerCase();
  const temaNorm = tema ? norm(tema) : null;
  const termoNorm = termo ? norm(termo) : null;

  const filtradas = (data.sugs_senado || []).filter((s) => {
    if (st === 'tramitando' && s.tramitando !== 1) return false;
    if (st === 'paradas90' && !(s.tramitando === 1 && Number(s.dias_na_situacao || 0) >= 90)) return false;
    if (st === 'aprovadas') {
      const up = String(s.situacao_atual || '').toUpperCase();
      if (!(s.virou_proposicao === 1 || /TRANSFORMAD|APROVAD|CONVERTID/.test(up))) return false;
    }
    if (temaNorm && !norm(s.tema_cidadao).includes(temaNorm)) return false;
    if (termoNorm && !norm(`${s.identificacao} ${s.ementa} ${s.relator_nome || ''} ${s.situacao_atual}`).includes(termoNorm)) {
      return false;
    }
    return true;
  });

  return {
    resumo: data.resumo,
    total_encontradas: filtradas.length,
    exibidas: Math.min(filtradas.length, lim),
    sugs: filtradas.slice(0, lim),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function calcularAssinaturasIniciativaPopular({ esfera = 'federal', uf = null, eleitores_municipio = null } = {}) {
  const conteudoPath = path.join(ROOT, 'pl_participativa', 'dados', 'processed', 'conteudo_participativo.json');
  const data = fs.existsSync(conteudoPath) ? JSON.parse(fs.readFileSync(conteudoPath, 'utf8')) : null;
  const ufs = data?.eleitorado_tse?.ufs || [];
  const totalBrasil = data?.eleitorado_tse?.total_brasil || 158700000;

  if (String(esfera).toLowerCase() === 'municipal') {
    let eleit = Number(eleitores_municipio || 0);
    let refNome = 'Município informado';
    if (!eleit && uf) {
      const match = ufs.find((u) => u.uf === String(uf).toUpperCase());
      if (match) {
        eleit = match.eleitores_capital;
        refNome = `${match.capital} (${match.uf})`;
      }
    }
    if (!eleit) eleit = 100000;
    const min5 = Math.ceil(eleit * 0.05);
    return {
      esfera: 'municipal',
      base_legal: 'Art. 29, inciso XIII da Constituição Federal (mínimo 5% do eleitorado municipal)',
      referencia: refNome,
      eleitores: eleit,
      assinaturas_minimas_5_pct: min5,
      meta_segura_com_margem_15_pct: Math.ceil(min5 * 1.15),
      folhas_a4_15_linhas: Math.ceil(Math.ceil(min5 * 1.15) / 15),
    };
  }

  const ufObj = uf ? ufs.find((u) => u.uf === String(uf).toUpperCase()) : null;
  const min1 = Math.ceil(totalBrasil * 0.01);
  return {
    esfera: 'federal',
    base_legal: 'Art. 61, § 2º da Constituição Federal + Lei nº 9.709/1998',
    eleitorado_brasil_ref_tse: totalBrasil,
    assinaturas_minimas_1_pct: min1,
    meta_segura_com_margem_15_pct: Math.ceil(min1 * 1.15),
    regra_geografica: 'Distribuídas em pelo menos 5 estados, com no mínimo 0,3% dos eleitores em cada um.',
    estado_consultado: ufObj
      ? { uf: ufObj.uf, nome_uf: ufObj.nome_uf, eleitores: ufObj.eleitores, piso_03_pct: ufObj.meta_03_pct }
      : null,
    atalho_digital_senado: 'Ideia Legislativa no e-Cidadania (Gov.br): 20.000 apoios em 4 meses para virar SUG na CDH.',
  };
}

export function consultarComissoesELiderancas({ casa = null, sigla = null, termo = null, limite = 15 } = {}) {
  const lim = Math.max(1, Math.min(Number(limite) || 15, 50));
  const casaNorm = casa ? String(casa).trim().toLowerCase() : null;
  const siglaNorm = sigla ? String(sigla).trim().toUpperCase() : null;
  const qNorm = termo ? norm(termo) : null;

  let liderancas = [];
  let comissoes = [];

  if (fs.existsSync(SQLITE_CONGRESSO_PATH)) {
    const db = new DatabaseSync(SQLITE_CONGRESSO_PATH, { readOnly: true });
    try {
      liderancas = db
        .prepare('SELECT * FROM liderancas_mesa ORDER BY casa ASC, ordem_cargo ASC, nome ASC')
        .all()
        .filter((l) => !casaNorm || l.casa === casaNorm);

      const todasCom = db
        .prepare('SELECT * FROM comissoes ORDER BY (votacoes_2026 + sessoes_2026) DESC, sigla ASC')
        .all();

      const getAtiv = db.prepare(
        'SELECT data_dia, tipo_atividade, titulo, proposicao_ident, descricao, resultado, url_oficial FROM comissoes_atividades_2026 WHERE comissao_id = ? ORDER BY data_dia DESC LIMIT 8'
      );

      comissoes = todasCom
        .filter((c) => {
          if (casaNorm && c.casa !== casaNorm) return false;
          if (siglaNorm && String(c.sigla || '').toUpperCase() !== siglaNorm) return false;
          if (qNorm && !norm(`${c.sigla} ${c.nome} ${c.para_que_serve} ${c.presidente_nome || ''} ${c.tema_macro || ''}`).includes(qNorm)) {
            return false;
          }
          return true;
        })
        .slice(0, lim)
        .map((c) => ({
          comissao_id: c.comissao_id,
          casa: c.casa,
          sigla: c.sigla,
          nome: c.nome,
          tema_macro: c.tema_macro,
          para_que_serve: c.para_que_serve,
          por_que_importa: c.por_que_importa,
          presidente_atual: c.presidente_nome
            ? { nome: c.presidente_nome, partido: c.presidente_partido, uf: c.presidente_uf }
            : null,
          vice_presidente_atual: c.vice_presidente_nome
            ? { nome: c.vice_presidente_nome, partido: c.vice_presidente_partido, uf: c.vice_presidente_uf }
            : null,
          total_membros: c.total_membros,
          sessoes_2026: c.sessoes_2026,
          votacoes_2026: c.votacoes_2026,
          atividades_recentes_2026: getAtiv.all(c.comissao_id),
          url_oficial: c.url_oficial,
          proveniencia: {
            fonte_sistema: c.fonte_sistema,
            fonte_url: c.fonte_url,
            coletado_em: c.coletado_em,
            raw_sha256: c.raw_sha256,
          },
        }));
    } finally {
      db.close();
    }
  }

  return {
    filtros_aplicados: { casa: casaNorm, sigla: siglaNorm, termo: termo || null },
    liderancas_mesa: liderancas.map((l) => ({
      casa: l.casa,
      cargo: l.cargo,
      nome: l.nome,
      partido: l.partido,
      uf: l.uf,
      papel_cidadao: l.papel_cidadao,
      url_perfil: l.url_perfil,
      proveniencia: {
        fonte_sistema: l.fonte_sistema,
        fonte_url: l.fonte_url,
        coletado_em: l.coletado_em,
        raw_sha256: l.raw_sha256,
      },
    })),
    total_comissoes_retornadas: comissoes.length,
    comissoes,
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

let simuladorEcoCache = null;
function carregarSimuladorEconomia() {
  if (simuladorEcoCache) return simuladorEcoCache;
  const distPath = path.join(ROOT, 'dist', 'mbc', 'economia', 'dados_simulador.js');
  const srcPath = path.join(ROOT, 'saidas', 'simulador_web', 'dados_simulador.js');
  const target = fs.existsSync(distPath) ? distPath : srcPath;
  if (!fs.existsSync(target)) {
    throw new Error('Base do simulador econômico (dados_simulador.js) não encontrada.');
  }
  const code = fs.readFileSync(target, 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  simuladorEcoCache = ctx.window.BRASIL_ECONOMIA_DATA || ctx.window.DADOS_SIMULADOR || Object.values(ctx.window)[0];
  return simuladorEcoCache;
}

export function consultarSaidasDivida({ categoria = 'todas', lente = 'EMP_PURA', termo = null } = {}) {
  const sim = carregarSimuladorEconomia();
  const e11 = sim?.estudo11;
  if (!e11) {
    return { erro: 'Dados do Estudo 11 (Saídas da Dívida) não disponíveis na base embarcada.' };
  }
  const cat = String(categoria || 'todas').toLowerCase();
  const lens = ['EMP_PURA', 'HET_PURA', 'ORT_PURA'].includes(String(lente || '').toUpperCase())
    ? String(lente).toUpperCase()
    : 'EMP_PURA';
  const q = termo ? norm(termo) : null;

  const hipoteses = (e11.hipoteses_9 || []).filter((h) => {
    if (cat !== 'todas') {
      if (cat === 'atalho' && !(h.categoria === 'atalho' || h.tem_armadilha)) return false;
      if (cat !== 'atalho' && h.categoria !== cat) return false;
    }
    if (q && !norm(`${h.id} ${h.nome} ${h.o_que_e} ${h.entrega_real} ${h.problema_trava}`).includes(q)) return false;
    return true;
  });

  const pacotes = ['C0', 'P_ORT', 'P_HET_MAT', 'P_CONV_V2']
    .map((id) => (e11.simulacao_v2 || []).find((r) => r.lente_v2 === lens && r.cenario_id === id))
    .filter(Boolean);

  return {
    estudo: 'Estudo 11 — Saídas da Dívida/PIB sem Cortar a Selic no Grito',
    url_portal: 'https://brasilconhece.com.br/economia/saidas-divida/',
    filtros_aplicados: { categoria: cat, lente: lens, termo: termo || null },
    fatos_empiricos_chave: {
      selic_vs_superavit_curta: 'Sem efeito direto comprovado (p = 0,965); juro americano US10Y (+1 p.p.) puxa juro curto brasileiro em +2,11 p.p.',
      onde_risco_fiscal_cobra: 'Curva longa 10Y (+0,23 p.p. por +10 p.p. dívida), risco-país EMBI+ (+0,26 a +1,04 p.p.) e câmbio real de emergentes (-2,0%).',
      rota_historica_emergentes: 'Emergentes que reduziram dívida (-26,2 p.p.) combinaram PIB 5,4%/ano, investimento 24,1% e juro real de +0,72%.',
    },
    total_hipoteses_retornadas: hipoteses.length,
    hipoteses: hipoteses.map((h) => ({
      id: h.id,
      nome: h.nome,
      categoria: h.categoria,
      status: h.status_real,
      dlsp_2036_delta_pp: h.dlsp_delta_emp,
      pib_10a_delta_pct: h.pib_delta_emp,
      renda_40_delta_pct: h.r40_delta_emp,
      o_que_e: h.o_que_e,
      entrega_real: h.entrega_real,
      trava_real: h.problema_trava,
      alerta_armadilha: h.armadilha_nota || null,
    })),
    placar_pacotes_2036: pacotes.map((p) => ({
      cenario_id: p.cenario_id,
      lente: p.lente_v2,
      dbgg_2036_pct_pib: p.DBGG_2036_med,
      dlsp_2036_pct_pib: p.DLSP_2036_med,
      pib_10a_vs_inercia_pct: p.PIB_2036_vs_Inercia_med_pct,
      renda40_vs_inercia_pct: p.Renda40_2036_vs_Inercia_med_pct,
      selic_real_2036_pct: p.Juro_Real_Politica_2036_med,
      ipca_2036_pct: p.IPCA_2036_med,
    })),
    econometria_risco_fiscal: (e11.econometria_risco || []).map((r) => ({
      indicador: r.label,
      grupo: r.grupo,
      efeito: r.beta_plot,
      unidade: r.unidade,
      significancia: r.sig,
      p_valor: r.p_valor,
      amostra: `${r.N} obs (${r.G_paises} país/países · ${r.periodo})`,
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarResponsabilidadesEconomia({ ator = 'todos', tipo_elo = 'todos', termo = null } = {}) {
  const sim = carregarSimuladorEconomia();
  const e12 = sim?.estudo12;
  if (!e12) {
    return { erro: 'Dados do Estudo 12 (Responsabilidades & Ações) não disponíveis na base embarcada.' };
  }
  const atorNorm = String(ator || 'todos').toLowerCase();
  const eloNorm = String(tipo_elo || 'todos');
  const q = termo ? norm(termo) : null;

  const atores = (e12.atores_6 || []).filter((a) => {
    if (atorNorm !== 'todos' && a.id !== atorNorm) return false;
    if (q && !norm(`${a.nome} ${a.nome_completo} ${a.subtitulo} ${a.base_legal} ${(a.o_que_decide || []).join(' ')}`).includes(q)) {
      return false;
    }
    return true;
  });

  const elos = (e12.elos_12 || []).filter((e) => {
    if (eloNorm !== 'todos' && e.forca_tipo !== eloNorm) return false;
    if (atorNorm !== 'todos' && !(e.atores_ids || []).includes(atorNorm)) return false;
    if (q && !norm(`${e.id} ${e.titulo_elo} ${e.traducao_cidada} ${e.metrica_oficial} ${e.ator_principal}`).includes(q)) {
      return false;
    }
    return true;
  });

  const matrizAcoes = (e12.matriz_acoes_atores || []).filter((r) => {
    if (atorNorm === 'todos') return true;
    const p = r.papeis?.[atorNorm];
    return p && p.cod && p.cod !== '-';
  });

  return {
    estudo: 'Estudo 12 — Quem Decide a Economia Brasileira & Correlações dos 11 Estudos',
    url_portal: 'https://brasilconhece.com.br/economia/responsabilidades-acoes/',
    filtros_aplicados: { ator: atorNorm, tipo_elo: eloNorm, termo: termo || null },
    conclusao_institucional: 'Nenhuma saída estrutural viável depende de um único poder isolado: todas exigem entre 3 e 6 atores constitucionais coordenados.',
    atores: atores.map((a) => ({
      id: a.id,
      nome: a.nome_completo,
      resumo: a.subtitulo,
      base_legal: a.base_legal,
      o_que_decide: a.o_que_decide,
      mitos_comuns: a.nao_decide_mitos,
      como_cobrar: a.como_cobrar?.texto || null,
    })),
    total_elos_retornados: elos.length,
    elos_empiricos: elos.map((e) => ({
      id: e.id,
      titulo: e.titulo_elo,
      tipo: e.forca_tipo,
      estudos_conectados: e.estudos_conectados,
      ator_principal: e.ator_principal,
      traducao_cidada: e.traducao_cidada,
      evidencia: e.metrica_oficial,
      visao_ortodoxa: e.visao_ortodoxa,
      visao_heterodoxa: e.visao_heterodoxa,
    })),
    matriz_acoes: matrizAcoes.map((r) => ({
      id: r.id,
      acao: r.nome,
      atores_criticos: r.atores_criticos,
      diagnostico: r.diagnostico,
      papeis: r.papeis,
    })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function consultarMeioAmbiente({ eixo = 'todos', termo = null, incluir_mitos = true } = {}) {
  const envPath = path.join(ROOT, 'meio_ambiente', 'dados', 'processed', 'conteudo_ambiental.json');
  if (!fs.existsSync(envPath)) {
    return { erro: 'Base de Meio Ambiente (conteudo_ambiental.json) não encontrada.' };
  }
  const data = JSON.parse(fs.readFileSync(envPath, 'utf8'));
  const eixoNorm = norm(eixo || 'todos');
  const q = termo ? norm(termo) : null;

  const indicadores = (data.indicadores || []).filter((ind) => {
    if (eixoNorm !== 'todos' && eixoNorm !== 'el_nino' && eixoNorm !== 'plantio_sp') {
      if (!norm(ind.eixo).includes(eixoNorm) && !norm(ind.titulo).includes(eixoNorm)) return false;
    }
    if (q && !norm(`${ind.titulo} ${ind.eixo} ${ind.resumo_cidadao} ${ind.vetor_responsavel}`).includes(q)) return false;
    return true;
  });

  const mitos = incluir_mitos
    ? (data.mitos_verdades || []).filter((m) => {
        if (eixoNorm !== 'todos' && eixoNorm !== 'el_nino' && eixoNorm !== 'plantio_sp') {
          if (!norm(m.eixo).includes(eixoNorm) && !norm(m.eixo_label).includes(eixoNorm)) return false;
        }
        if (q && !norm(`${m.mito_comum} ${m.verdade_curta} ${m.eixo_label} ${m.escala_individual_vs_vetores}`).includes(q)) return false;
        return true;
      })
    : [];

  return {
    pilar: 'Pilar 4 — Meio Ambiente em Português Claro (Escala Real, El Niño & Plantio SP)',
    url_portal: 'https://brasilconhece.com.br/meio_ambiente/',
    filtros_aplicados: { eixo: eixoNorm, termo: termo || null, incluir_mitos: Boolean(incluir_mitos) },
    resumo_kpis: data.resumo,
    total_indicadores_retornados: indicadores.length,
    indicadores: indicadores.slice(0, 18).map((i) => ({
      id: i.indicador_id,
      eixo: i.eixo,
      titulo: i.titulo,
      valor: i.valor,
      unidade: i.unidade,
      periodo: i.periodo,
      resumo_cidadao: i.resumo_cidadao,
      fonte: { sistema: i.fonte_sistema, url: i.fonte_url, raw_sha256: i.raw_sha256 },
    })),
    mitos_e_verdades: mitos.slice(0, 8).map((m) => ({
      id: m.id,
      eixo: m.eixo_label,
      mito: m.mito_comum,
      veredito: m.veredito_label,
      verdade_curta: m.verdade_curta,
      como_cobrar: m.como_cobrar,
    })),
    el_nino: eixoNorm === 'todos' || eixoNorm === 'el_nino' ? { titulo: data.el_nino?.titulo, resumo_3_pontos: data.el_nino?.resumo_3_pontos, url: 'https://brasilconhece.com.br/meio_ambiente/el-nino/' } : null,
    plantio_sp: eixoNorm === 'todos' || eixoNorm === 'plantio_sp' ? { titulo: data.plantio_sp?.titulo, kpis_sp: data.plantio_sp?.kpis_sp, url: 'https://brasilconhece.com.br/meio_ambiente/plantio-sp/' } : null,
    fontes_oficiais: (data.fontes_oficiais || []).map((f) => ({ orgao: f.orgao_publicador, titulo: f.titulo_base, url: f.fonte_url, raw_sha256: f.raw_sha256 })),
    aviso_metodologico: AVISO_NAO_ACUSACAO,
  };
}

export function lerProtocoloTexto(tipo) {
  if (tipo === 'transparencia') {
    return fs.readFileSync(path.join(ROOT, 'transparencia', 'PROTOCOLO_TRANSPARENCIA.md'), 'utf8');
  }
  if (tipo === 'legislativo') {
    return fs.readFileSync(path.join(ROOT, 'legislativo', 'PROTOCOLO_LEGISLATIVO.md'), 'utf8');
  }
  if (tipo === 'escritor') {
    return fs.readFileSync(path.join(ROOT, 'escritor', 'PROTOCOLO_ESCRITOR.md'), 'utf8');
  }
  return fs.readFileSync(path.join(ROOT, 'PROTOCOLO_METODOLOGICO.md'), 'utf8');
}
