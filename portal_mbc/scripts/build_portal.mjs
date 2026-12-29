import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gerarPacoteSeoGeo } from './gerar_seo_geo.mjs';
import { gerarTodasPaginasSsg, slugify, normalizarAreaEmenda, MODALIDADES_EMENDA_SSG } from './gerar_paginas_ssg.mjs';
import { gerarSubtopicosMpa, SUBTOPICOS_MPA_CONFIG } from './gerar_subtopicos_mpa.mjs';
import { descobrirEstudosEconomia, descobrirPilaresExternos } from './descobrir_modulos.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const PATHS = {
  saidasDir: path.join(ROOT, 'saidas'),
  estudosDir: path.join(ROOT, 'estudos'),
  simuladorDir: path.join(ROOT, 'saidas', 'simulador_web'),
  radarDir: path.join(ROOT, 'saidas', 'radar_emendas'),
  congressoDir: path.join(ROOT, 'saidas', 'congresso_web'),
  boletinsFile: path.join(ROOT, 'escritor', 'dados', 'boletins.json'),
  boletimSemanalFile: path.join(ROOT, 'escritor', 'dados', 'boletim_semanal.json'),
  artigosFile: path.join(ROOT, 'escritor', 'dados', 'artigos_diarios.json'),
  cardsDir: path.join(ROOT, 'escritor', 'dados', 'cards'),
  portalWebDir: path.join(ROOT, 'portal_mbc', 'web'),
  distDir: path.join(ROOT, 'dist', 'mbc'),
};

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function normalizarTexto(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extrairArrayLiteralJs(source, constName) {
  const marker = `const ${constName} = [`;
  const startIdx = source.indexOf(marker);
  if (startIdx === -1) return [];
  const arrStart = source.indexOf('[', startIdx);
  let depth = 0;
  let inStr = false;
  let strChar = '';
  let escaped = false;
  let endIdx = -1;

  for (let i = arrStart; i < source.length; i += 1) {
    const ch = source[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === strChar) {
        inStr = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = true;
      strChar = ch;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx === -1) return [];
  const literal = source.slice(arrStart, endIdx + 1);
  return vm.runInNewContext(`(${literal})`);
}

function carregarDadosSimulador() {
  const jsonPath = path.join(PATHS.simuladorDir, 'dados_simulador_audit.json');
  const appJsPath = path.join(PATHS.simuladorDir, 'app.js');
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  const glossarioRaw = extrairArrayLiteralJs(appJs, 'GLOSSARY');
  const glossario = glossarioRaw.map((g) => ({
    termo: g.termo,
    categoria: g.cat || 'Economia',
    o_que_e: g.oquee || '',
    exemplo: g.exemplo || '',
    debate: g.debate || '',
    pilar: 'economia',
  }));

  return {
    data,
    glossario,
    raw_sha256: sha256File(jsonPath),
  };
}

function carregarDadosRadar() {
  const jsPath = path.join(PATHS.radarDir, 'dados_radar.js');
  const appJsPath = path.join(PATHS.radarDir, 'app.js');
  const jsCode = fs.readFileSync(jsPath, 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(jsCode, ctx);
  const data = ctx.window.RADAR_EMENDAS_DATA;
  if (!data || !data.resumo) {
    throw new Error('Falha ao carregar RADAR_EMENDAS_DATA a partir de saidas/radar_emendas/dados_radar.js');
  }

  const appJs = fs.readFileSync(appJsPath, 'utf8');
  const glossarioRaw = extrairArrayLiteralJs(appJs, 'GLOSSARIO');
  const glossario = glossarioRaw.map((g) => ({
    termo: g.termo,
    categoria: g.categoria || 'Emendas & Orçamento',
    o_que_e: g.o_que_e || '',
    importancia: g.importancia || '',
    pilar: 'emendas',
  }));

  return {
    data,
    glossario,
    raw_sha256: sha256File(jsPath),
  };
}

function carregarDadosCongresso() {
  const jsPath = path.join(PATHS.congressoDir, 'dados_congresso.js');
  if (!fs.existsSync(jsPath)) return null;
  const jsCode = fs.readFileSync(jsPath, 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(jsCode, ctx);
  const data = ctx.window.CONGRESSO_MBC_DATA;
  if (!data || !data.resumo) {
    throw new Error('Falha ao carregar CONGRESSO_MBC_DATA a partir de saidas/congresso_web/dados_congresso.js');
  }
  const glossario = (data.glossario || []).map((g) => ({
    termo: g.termo,
    categoria: g.categoria || 'Congresso',
    o_que_e: g.o_que_e || '',
    importancia: g.importancia || '',
    pilar: 'congresso',
  }));
  return {
    data,
    glossario,
    raw_sha256: sha256File(jsPath),
  };
}

function carregarBoletins() {
  let semanal = { meta: { total_edicoes: 0 }, edicoes: [] };
  if (fs.existsSync(PATHS.boletimSemanalFile)) {
    const semParsed = JSON.parse(fs.readFileSync(PATHS.boletimSemanalFile, 'utf8'));
    semanal = {
      meta: {
        ...(semParsed.meta || {}),
        total_edicoes: (semParsed.edicoes || []).length,
        raw_sha256: sha256File(PATHS.boletimSemanalFile),
      },
      edicoes: semParsed.edicoes || [],
    };
  }
  if (!fs.existsSync(PATHS.boletinsFile)) {
    return {
      meta: { total_boletins: 0, total_semanais: semanal.edicoes.length, modo_geracao: 'ausente' },
      boletins: [],
      semanal,
    };
  }
  const parsed = JSON.parse(fs.readFileSync(PATHS.boletinsFile, 'utf8'));
  // Publica apenas sínteses determinísticas ou rascunhos explicitamente aprovados por humano
  const publicaveis = (parsed.boletins || []).filter(
    (b) => b.status === 'sintese_deterministica' || b.status === 'aprovado_publicacao'
  );
  return {
    meta: {
      ...(parsed.meta || {}),
      total_boletins: publicaveis.length,
      total_semanais: semanal.edicoes.length,
      raw_sha256: sha256File(PATHS.boletinsFile),
    },
    boletins: publicaveis,
    semanal,
  };
}

function carregarArtigosDiarios() {
  if (!fs.existsSync(PATHS.artigosFile)) {
    return {
      meta: { total_artigos: 0, trilhas: [] },
      artigos: [],
    };
  }
  const parsed = JSON.parse(fs.readFileSync(PATHS.artigosFile, 'utf8'));
  const publicaveis = (parsed.artigos || []).filter(
    (a) => a.status === 'editorial_deterministico' || a.status === 'editorial_ia_validado' || a.status === 'aprovado_publicacao'
  );

  // Incluir automaticamente o Artigo Especial China × Brasil (Artigo 04) no topo do acervo de Artigos
  const chinaMd = path.join(ROOT, 'saidas', 'artigos', 'artigo_04_china_poupanca_divida_investimento.md');
  if (fs.existsSync(chinaMd) && !publicaveis.some((a) => a.id === 'artigo_2026-12-26_china_poupanca_divida')) {
    publicaveis.unshift({
      id: 'artigo_2026-12-26_china_poupanca_divida',
      data: '2026-12-26',
      trilha: 'economia',
      trilha_label: 'Economia & Seu Bolso',
      titulo: 'A China Não Emite Dívida Porque Poupa 45%? Checagem Profunda China × Brasil',
      subtitulo:
        'Auditamos 4 afirmações virais com 35 anos de dados oficiais (FMI, Banco Mundial, SAFE, BCB e Fitch): na mesma régua do FMI, a dívida chinesa (102,3% PIB) já supera a do Brasil (96,0%) — e o verdadeiro abismo está nos juros (1,54% vs. 14%+).',
      tempo_leitura_min: 7,
      status: 'editorial_deterministico',
      eh_especial: true,
      url_dedicada: 'china-poupanca-divida/index.html',
      capa_rel: 'china-poupanca-divida/assets/fig4_veredito_checagem_4_afirmacoes.png',
      selos: ['Checagem Especial', '4 Gráficos + CSV'],
      destaques_numericos: [
        { valor: '102,3% vs 96,0%', rotulo: 'Dívida Bruta FMI (2026*)', contexto: 'China já supera o Brasil (+125% c/ LGFVs)', fonte: 'IMF WEO' },
        { valor: '0,95% vs 8,99%', rotulo: 'Despesa de Juros (% PIB)', contexto: 'Juro 10 anos: 1,54% China vs. 14%+ Brasil', fonte: 'FMI / BCB' },
        { valor: '19,5% vs 16,9%', rotulo: 'Reservas / PIB (2025)', contexto: 'Escala real: PIB chinês é 8,5× maior', fonte: 'World Bank WDI' },
        { valor: '194,3% vs 75,6%', rotulo: 'Crédito Privado (% PIB)', contexto: 'Poupança 43% = consumo em 40% PIB', fonte: 'World Bank WDI' },
      ],
      pergunta_reflexao:
        'Se China e Brasil têm praticamente o mesmo déficit nominal (~8,5% PIB), por que o Brasil paga 9× mais juros em % do PIB — e o que realmente muda esse jogo?',
      resumo_whatsapp:
        '📊 Checagem China × Brasil (FMI, Banco Mundial, BCB e Fitch): na mesma base do FMI, a dívida chinesa (96,3% em 2025; 102,3% em 2026*) já supera a do Brasil — e o abismo real está nos juros (1,54% vs 14%+). Veja os 4 gráficos e dados abertos: https://brasilconhece.com.br/artigos/china-poupanca-divida/',
      nota_editorial:
        'Checagem apartidária com simetria entre escolas (Ortodoxa, Heterodoxa/MMT e Estruturalista) usando séries oficiais do FMI (WEO/Article IV), Banco Mundial (WDI), SAFE/PBoC, BCB, IBGE e agências de rating.',
    });
  }

  return {
    meta: {
      ...(parsed.meta || {}),
      total_artigos: publicaveis.length,
      raw_sha256: sha256File(PATHS.artigosFile),
    },
    artigos: publicaveis,
  };
}

function construirContratoApi({ sim, radar, cong, meioAmb, plPart, boletins, artigos, geradoEm, descobertaEco, pilaresExtras }) {
  const simKpis = sim.data.aba1?.kpis || {};
  const serieAnual = (sim.data.aba1?.serie_anual || []).map((p) => ({
    periodo: p.periodo,
    ano: p.ano,
    preliminar: Boolean(p.preliminar),
    pib_var_pct: p.pib_var_pct ?? null,
    ipca_pct: p.ipca_pct ?? null,
    selic_pct: p.selic_pct ?? null,
    juro_real_pct: p.juro_real_pct ?? null,
    juros_nominais_pct_pib: p.juros_nominais_pct_pib ?? null,
    dbgg_pct_pib: p.dbgg_pct_pib ?? null,
    primario_rtn_pct_pib: p.primario_rtn_pct_pib ?? null,
    fbkf_pct_pib: p.fbkf_pct_pib ?? null,
    ind_va_pct: p.ind_va_pct ?? null,
    gnd4_pct_pib: p.gnd4_pct_pib ?? null,
    desocupacao_pct: p.desocupacao_pct ?? null,
  }));

  const estudosEconomia = descobertaEco?.estudos || [];

  // Agregar dados de Emendas por UF, Município e Parlamentar de forma determinística
  const emendaByCod = new Map((radar.data.emendas || []).map((e) => [e.codigo_emenda, e]));
  const ufMap = new Map();
  const munMap = new Map();
  const parlMap = new Map();
  const partidoSet = new Set();

  for (const p of radar.data.parlamentares || []) {
    if (p.partido && !String(p.partido).toUpperCase().startsWith('BANCADA')) partidoSet.add(p.partido);
    parlMap.set(p.id, {
      parlamentar_id: p.id,
      nome: p.nome,
      partido: p.partido || 'S/P',
      uf: p.uf || '',
      cargo: p.cargo || '',
      em_exercicio: Boolean(p.em_exercicio),
      url_perfil: p.url_perfil || '',
      total_emendas: 0,
      valor_alocado: 0,
      valor_empenhado: 0,
      valor_executado: 0,
    });
  }

  for (const e of radar.data.emendas || []) {
    const p = parlMap.get(e.parlamentar_id);
    if (p) {
      p.total_emendas += 1;
      p.valor_alocado += Number(e.valor_alocado || 0);
      p.valor_empenhado += Number(e.valor_empenhado || 0);
      p.valor_executado += Number(e.valor_pago || 0);
    }
  }

  for (const m of radar.data.municipios || []) {
    munMap.set(m.codigo_ibge, {
      codigo_ibge: m.codigo_ibge,
      nome: m.nome,
      uf: m.uf,
      total_repasses: 0,
      valor_repassado: 0,
      emendas_unicas: new Set(),
    });
  }

  for (const r of radar.data.repasses || []) {
    const m = munMap.get(r.codigo_ibge);
    const val = Number(r.valor_repassado || 0);
    if (m) {
      m.total_repasses += 1;
      m.valor_repassado += val;
      m.emendas_unicas.add(r.codigo_emenda);
    }
    const uf = r.municipio_uf || m?.uf || 'ND';
    if (!ufMap.has(uf)) {
      ufMap.set(uf, { uf, municipios: new Set(), emendas: new Set(), valor_repassado: 0, valor_empenhado: 0 });
    }
    const u = ufMap.get(uf);
    u.municipios.add(r.codigo_ibge);
    u.emendas.add(r.codigo_emenda);
    u.valor_repassado += val;
    const em = emendaByCod.get(r.codigo_emenda);
    if (em) u.valor_empenhado += Number(em.valor_empenhado || 0);
  }

  const municipiosResumo = [...munMap.values()]
    .map((m) => ({
      codigo_ibge: m.codigo_ibge,
      nome: m.nome,
      uf: m.uf,
      total_emendas: m.emendas_unicas.size,
      total_repasses: m.total_repasses,
      valor_repassado: Math.round(m.valor_repassado * 100) / 100,
    }))
    .sort((a, b) => b.valor_repassado - a.valor_repassado || a.nome.localeCompare(b.nome, 'pt-BR'));

  const ufsResumo = [...ufMap.values()]
    .map((u) => ({
      uf: u.uf,
      total_municipios: u.municipios.size,
      total_emendas: u.emendas.size,
      valor_repassado: Math.round(u.valor_repassado * 100) / 100,
    }))
    .sort((a, b) => b.valor_repassado - a.valor_repassado);

  const parlamentaresResumo = [...parlMap.values()]
    .map((p) => ({
      ...p,
      valor_alocado: Math.round(p.valor_alocado * 100) / 100,
      valor_empenhado: Math.round(p.valor_empenhado * 100) / 100,
      valor_executado: Math.round(p.valor_executado * 100) / 100,
    }))
    .sort((a, b) => b.valor_alocado - a.valor_alocado || a.nome.localeCompare(b.nome, 'pt-BR'));

  let lacunasPorTipo = [];
  if ((radar.data.lacunas || []).length > 0) {
    const lacunasPorTipoMap = new Map();
    for (const l of radar.data.lacunas || []) {
      const k = l.tipo_lacuna || 'OUTROS';
      if (!lacunasPorTipoMap.has(k)) {
        lacunasPorTipoMap.set(k, { tipo_lacuna: k, severidade: l.severidade || 'info', total: 0 });
      }
      lacunasPorTipoMap.get(k).total += 1;
    }
    lacunasPorTipo = [...lacunasPorTipoMap.values()].sort((a, b) => b.total - a.total);
  } else if (Array.isArray(radar.data.lacunas_por_tipo)) {
    lacunasPorTipo = radar.data.lacunas_por_tipo;
  }

  const partidosLista = [...partidoSet].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const catalog = {
    nome: 'Movimento Brasil Conhece (MBC)',
    sigla: 'MBC',
    versao_api: '1.0.0',
    gerado_em_utc: geradoEm,
    missao: 'Facilitar o acesso do povo brasileiro a dados oficiais sobre Economia, Emendas Parlamentares e o Dia Legislativo Federal — com linguagem clara, rigor científico, apartidarismo e proveniência auditável.',
    protocolos: {
      metodologico: 'PROTOCOLO_METODOLOGICO.md',
      transparencia: 'transparencia/PROTOCOLO_TRANSPARENCIA.md',
      legislativo: 'legislativo/PROTOCOLO_LEGISLATIVO.md',
      principios: [
        'Separação estrita entre Fato Empírico, Premissa e Interpretação',
        'Simetria entre escolas econômicas (Ortodoxia vs. Heterodoxia)',
        'Caráter estritamente consultivo e Protocolo de Não-Acusação',
        'Proveniência obrigatória (fonte_sistema, fonte_url, coletado_em, raw_sha256)',
        'Conformidade com a LGPD (Lei nº 13.709/2018)',
      ],
    },
    entidades_canonicas: {
      parlamentar_id: 'Identificador canônico alinhado com Câmara dos Deputados / Senado Federal',
      municipio_ibge: 'Código oficial IBGE de 7 dígitos',
      proposicao_id: 'Identificador oficial de PL/PEC/MP na Câmara ou Senado (Fase 2)',
    },
    pilares: [
      {
        id: 'economia',
        nome: 'Economia Brasileira (1989–2036)',
        status: 'ativo',
        rota_web: 'economia/index.html',
        endpoint_api: 'api/v1/economia.json',
        resumo: `Séries oficiais desde 1989, ${Math.max(estudosEconomia.length, descobertaEco?.pastas_estudos?.length || 0)} estudos auditados (incluindo Banco Central 1989–2026 e Equipe Econômica Lula IV), Simulador Interativo v6.1 (2027–2036) comparando escolas rivais e Glossário com ${sim.glossario.length} termos.`,
      },
      {
        id: 'emendas',
        nome: 'Radar de Emendas & Transparência',
        status: 'ativo',
        rota_web: 'emendas/index.html',
        endpoint_api: 'api/v1/emendas.json',
        resumo: 'Rastreamento consultivo de emendas parlamentares, bancadas, execução municipal, contratos PNCP, lacunas de transparência e minutas LAI.',
      },
      {
        id: 'congresso',
        nome: 'Dia Legislativo Federal (Congresso Nacional)',
        status: cong ? 'ativo' : 'em_construcao',
        rota_web: 'congresso/index.html',
        endpoint_api: 'api/v1/congresso.json',
        resumo: cong
          ? 'Pautas do plenário, votações nominais e simbólicas da Câmara e do Senado, lacunas legislativas, minutas LAI e cruzamento direto com Emendas e Economia.'
          : 'Em desenvolvimento: pautas do plenário, votações nominais da Câmara e do Senado em linguagem clara e cruzamento direto com Emendas.',
      },
    ],
    endpoints: [
      'api/v1/catalog.json',
      'api/v1/resumo.json',
      'api/v1/economia.json',
      'api/v1/emendas.json',
      'api/v1/congresso.json',
      'api/v1/boletins.json',
      'api/v1/artigos.json',
      'api/v1/search_index.json',
      'api/v1/openapi.json',
    ],
  };

  const resumo = {
    gerado_em_utc: geradoEm,
    aviso_metodologico:
      'Portal cívico estritamente consultivo, aberto e apartidário. Exibe apenas dados de fontes oficiais com proveniência rastreável, sem emitir acusações ou juízos partidários.',
    economia: {
      periodo_historico: '1989–2026*',
      horizonte_simulador: '2027–2036',
      total_estudos: Math.max(estudosEconomia.length, descobertaEco?.pastas_estudos?.length || 0),
      total_termos_glossario: sim.glossario.length,
      kpis: {
        dbgg_2026_out_pct: simKpis.dbgg_2026_out_pct ?? null,
        juro_real_2026_out_pct: simKpis.juro_real_2026_out_pct ?? null,
        juros_nominais_2026_pct_pib: simKpis.juros_nominais_2026_pct_pib ?? null,
        primario_rtn_2026_pct_pib: simKpis.primario_rtn_2026_pct_pib ?? null,
        fbkf_2025_pct: simKpis.fbkf_2025_pct ?? null,
        desocupacao_2026_out_pct: simKpis.desocupacao_2026_out_pct ?? null,
        cagr_pib_pc_1990_2024: simKpis.cagr_pib_pc_1990_2024 ?? null,
      },
      proveniencia: {
        fonte_sistema: 'BRASIL_ECONOMIA_AUDIT',
        fonte_url: 'saidas/simulador_web/dados_simulador_audit.json',
        coletado_em: sim.data.meta?.gerado_em_utc || geradoEm,
        raw_sha256: sim.raw_sha256,
      },
    },
    emendas: {
      exercicios_coletados: radar.data.meta?.exercicios_coletados || [],
      total_emendas: radar.data.resumo.total_emendas,
      total_parlamentares: radar.data.resumo.total_parlamentares,
      total_municipios: radar.data.resumo.total_municipios,
      total_ufs_com_dados: ufsResumo.length,
      total_alocado: radar.data.resumo.total_alocado,
      total_empenhado: radar.data.resumo.total_empenhado,
      total_executado: radar.data.resumo.total_executado,
      total_pagamentos_ponta: radar.data.resumo.total_pagamentos_ponta,
      total_contratos_pncp: radar.data.resumo.total_contratos_pncp,
      total_lacunas: radar.data.resumo.total_lacunas,
      total_minutas_lai: radar.data.resumo.total_minutas_lai,
      total_termos_glossario: radar.glossario.length,
      proveniencia: {
        fonte_sistema: 'RADAR_EMENDAS_SQLITE',
        fonte_url: 'saidas/radar_emendas/dados_radar.js',
        coletado_em: radar.data.meta?.gerado_em || geradoEm,
        raw_sha256: radar.raw_sha256,
      },
    },
    congresso: cong
      ? {
          status: 'ativo',
          casas: ['Câmara dos Deputados', 'Senado Federal'],
          periodo_inicio: cong.data.resumo.periodo_inicio,
          periodo_fim: cong.data.resumo.periodo_fim,
          total_parlamentares: cong.data.resumo.total_parlamentares,
          total_sessoes: cong.data.resumo.total_sessoes,
          total_pauta_itens: cong.data.resumo.total_pauta_itens,
          total_proposicoes: cong.data.resumo.total_proposicoes,
          total_votacoes: cong.data.resumo.total_votacoes,
          total_votacoes_nominais: cong.data.resumo.total_votacoes_nominais,
          total_votos_individuais: cong.data.resumo.total_votos_individuais,
          total_lacunas: cong.data.resumo.total_lacunas,
          total_minutas_lai: cong.data.resumo.total_minutas_lai,
          total_vinculados_emendas: cong.data.resumo.total_vinculados_emendas,
          total_termos_glossario: cong.glossario.length,
          proveniencia: {
            fonte_sistema: 'CONGRESSO_MBC_SQLITE',
            fonte_url: 'saidas/congresso_web/dados_congresso.js',
            coletado_em: cong.data.meta?.gerado_em || geradoEm,
            raw_sha256: cong.raw_sha256,
          },
        }
      : {
          status: 'em_construcao',
          casas_planejadas: ['Câmara dos Deputados', 'Senado Federal'],
          fontes_planejadas: [
            'https://dadosabertos.camara.leg.br/api/v2/',
            'https://legis.senado.leg.br/dadosabertos/',
          ],
        },
  };

  const economia = {
    meta: {
      ...(sim.data.meta || {}),
      gerado_em_utc: geradoEm,
      raw_sha256: sim.raw_sha256,
    },
    kpis: simKpis,
    estudos: estudosEconomia,
    serie_anual: serieAnual,
    glossario: sim.glossario,
  };

  const emendas = {
    meta: {
      ...(radar.data.meta || {}),
      gerado_em_utc: geradoEm,
      raw_sha256: radar.raw_sha256,
    },
    resumo: radar.data.resumo,
    ufs: ufsResumo,
    tipos_emenda: radar.data.tipos_emenda || [],
    partidos: partidosLista,
    top_municipios: municipiosResumo.slice(0, 25),
    top_parlamentares: parlamentaresResumo.slice(0, 30),
    lacunas_por_tipo: lacunasPorTipo,
    glossario: radar.glossario,
  };

  const congresso = cong
    ? {
        status: 'ativo',
        versao_contrato: '1.0.0',
        meta: {
          ...(cong.data.meta || {}),
          gerado_em_utc: geradoEm,
          raw_sha256: cong.raw_sha256,
        },
        resumo: cong.data.resumo,
        resumo_temas: cong.data.resumo_temas || [],
        votacoes_recentes: (cong.data.votacoes || []).slice(0, 20).map((v) => ({
          votacao_id: v.votacao_id,
          casa: v.casa,
          data_dia: v.data_dia,
          tipo_votacao: v.tipo_votacao,
          eh_votacao_principal: Boolean(v.eh_votacao_principal),
          resultado_texto: v.resultado_texto,
          placar_sim: v.placar_sim,
          placar_nao: v.placar_nao,
          placar_abstencao: v.placar_abstencao,
          placar_obstrucao: v.placar_obstrucao,
          proposicao: v.proposicao?.identificacao || null,
          ementa: v.proposicao?.ementa || null,
          temas_cidadaos: (v.temas_cidadaos || []).map((t) => ({ id: t.id, label: t.label, cor: t.cor, bg: t.bg })),
          url_oficial: v.url_oficial,
        })),
        glossario: cong.glossario,
        tools_mcp_ativas: [
          'mbc_pauta_congresso_hoje',
          'mbc_votacoes_recentes',
          'mbc_como_votou_parlamentar',
          'mbc_perfil_parlamentar_completo',
        ],
      }
    : {
        status: 'em_construcao',
        versao_contrato: '0.1.0-draft',
        gerado_em_utc: geradoEm,
        objetivo: 'Traduzir o Dia Legislativo Federal (Câmara dos Deputados e Senado Federal) para linguagem cidadã clara, auditável e apartidária.',
        tools_mcp_planejadas: [
          'mbc_pauta_congresso_hoje',
          'mbc_votacoes_recentes',
          'mbc_como_votou_parlamentar',
          'mbc_perfil_parlamentar_completo',
        ],
      };

  // Construir Índice de Busca Global (cross-vertical) com links diretos para páginas SSG
  const searchItems = [];
  const ecoTabToSsgSlug = {
    'tab-brasil': 'brasil-em-numeros-5-nos',
    'tab-simulador': 'simulador-2027-2036',
    'tab-juros': 'superavit-deficit-vs-juros',
    'tab-estudo06': 'produtividade-poupanca-salario-minimo',
    'tab-bc': 'banco-central-1989-2026',
    'tab-mundo': 'brasil-vs-mundo-pos-austeridade',
    'tab-tetos': 'decada-dos-tetos-fiscais',
  };

  for (const est of estudosEconomia) {
    const tabMatch = String(est.url || '').match(/tab=([a-z0-9_-]+)/i);
    const ssgSlug = tabMatch ? ecoTabToSsgSlug[tabMatch[1]] : null;
    searchItems.push({
      id: `eco:${est.id}`,
      tipo: 'estudo',
      pilar: 'economia',
      titulo: est.titulo,
      subtitulo: est.resumo,
      url: ssgSlug ? `economia/estudos/${ssgSlug}/index.html` : est.url,
      keywords: normalizarTexto(`${est.titulo} ${est.resumo} economia simulador brasil`),
    });
  }

  searchItems.push({
    id: 'eco:estudo_08_trabuco',
    tipo: 'estudo',
    pilar: 'economia',
    titulo: 'Estudo 08 — Nova Equipe Econômica do Trabuco (2027–2036)',
    subtitulo: 'Simulação dual (Liberal-Ortodoxa vs. Desenvolvimentista vs. Equipe Plural) com 1.000 sorteios Monte Carlo.',
    url: 'economia/estudos/equipe-economica-trabuco-2027-2036/index.html',
    keywords: normalizarTexto('estudo 08 equipe economica trabuco samuel pessoa felipe salto george santoro laura carvalho lula 4 liberal ortodoxa desenvolvimentista'),
  });

  searchItems.push({
    id: 'eco:estudo_09_godley_mmt',
    tipo: 'estudo',
    pilar: 'economia',
    titulo: 'Estudo 09 — Pluralismo Teórico: Balanços de Godley, Moeda Endógena (BCB) e Motores da FBKF',
    subtitulo: 'Passivo Interno BCB (SGS 4516 · 13,02% PIB), Placar Shapley da FBKF e Investimento Público Amplo (FGV IBRE 1947–2025).',
    url: 'economia/estudos/pluralismo-godley-moeda-endogena-fbkf/index.html',
    keywords: normalizarTexto('estudo 09 godley balancos setoriais mmt moeda endogena bcb 4516 compromissadas shapley fbkf crowding in out fgv ibre pluralismo'),
  });

  searchItems.push({
    id: 'art:china_poupanca_divida',
    tipo: 'artigo',
    pilar: 'economia',
    titulo: 'A China Não Emite Dívida Porque Poupa 45%? Checagem China × Brasil',
    subtitulo: 'Dívida FMI (102,3% vs 96,0%), Juros (0,95% vs 8,99% PIB), Poupança, Reservas/PIB e Rating Fitch A vs BB.',
    url: 'artigos/china-poupanca-divida/index.html',
    keywords: normalizarTexto('china brasil poupanca 45% 14% divida publica fmi reservas cambiais 3.4 trilhoes 360 bilhoes fitch rating a bb juros 1.54% lgfv credito privado artigo 04'),
  });

  for (const bol of boletins.boletins || []) {
    searchItems.push({
      id: `bol:${bol.id}`,
      tipo: 'boletim',
      pilar: 'economia',
      titulo: bol.titulo,
      subtitulo: `Boletim MBC (${bol.tema}) · ${bol.subtitulo}`,
      url: `boletins/index.html#${encodeURIComponent(bol.id)}`,
      keywords: normalizarTexto(`boletim explicador escritor ${bol.tema} ${bol.titulo} ${bol.subtitulo} congresso economia emendas`),
    });
  }

  for (const art of artigos.artigos || []) {
    if (art.id === 'artigo_2026-12-26_china_poupanca_divida') continue;
    const pilarArt = art.trilha === 'congresso' ? 'congresso' : art.trilha === 'cidadania' ? 'emendas' : 'economia';
    const artUrl = art.url_dedicada ? `artigos/${art.url_dedicada}` : `artigos/${encodeURIComponent(art.id)}.html`;
    searchItems.push({
      id: `art:${art.id}`,
      tipo: 'artigo',
      pilar: pilarArt,
      titulo: art.titulo,
      subtitulo: `Artigo Diário (${art.data} · ${art.trilha_label || art.trilha}) · ${art.subtitulo}`,
      url: artUrl,
      keywords: normalizarTexto(`artigo diario editor ${art.data} ${art.trilha} ${art.trilha_label || ''} ${art.titulo} ${art.subtitulo} ${art.pergunta_reflexao || ''}`),
    });
  }

  for (const g of sim.glossario) {
    searchItems.push({
      id: `g_eco:${normalizarTexto(g.termo).slice(0, 40)}`,
      tipo: 'glossario_economia',
      pilar: 'economia',
      titulo: g.termo,
      subtitulo: `${g.categoria} · ${g.o_que_e.slice(0, 120)}`,
      url: `economia/index.html?tab=tab-glossario&q=${encodeURIComponent(g.termo.split('(')[0].trim())}`,
      keywords: normalizarTexto(`${g.termo} ${g.categoria} ${g.o_que_e}`),
    });
  }

  for (const g of radar.glossario) {
    searchItems.push({
      id: `g_eme:${normalizarTexto(g.termo).slice(0, 40)}`,
      tipo: 'glossario_emendas',
      pilar: 'emendas',
      titulo: g.termo,
      subtitulo: `${g.categoria} · ${g.o_que_e.slice(0, 120)}`,
      url: `emendas/index.html?tab=tab-glossario&q=${encodeURIComponent(g.termo.split('(')[0].trim())}`,
      keywords: normalizarTexto(`${g.termo} ${g.categoria} ${g.o_que_e}`),
    });
  }

  const catalogoUfs = radar.data.catalogo_ufs || {};
  for (const u of ufsResumo) {
    const infoUf = catalogoUfs[u.uf] || {};
    const nomeUf = infoUf.nome || u.uf;
    const regiaoUf = infoUf.regiao || 'Brasil';
    const valFmt = u.valor_repassado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const ufUrl = u.uf && u.uf.length === 2
      ? `emendas/uf/${u.uf.toLowerCase()}/index.html`
      : `emendas/index.html?uf=${encodeURIComponent(u.uf)}`;
    searchItems.push({
      id: `uf:${u.uf}`,
      tipo: 'uf',
      pilar: 'emendas',
      titulo: `${nomeUf} (${u.uf})`,
      subtitulo: `Região ${regiaoUf} · ${u.total_emendas} emenda(s) · ${u.total_municipios} município(s) · ${valFmt}`,
      url: ufUrl,
      keywords: normalizarTexto(`${u.uf} ${nomeUf} estado ${regiaoUf} emendas bancada`),
    });
  }

  const top50CidsSet = new Set(
    municipiosResumo.slice(0, 50).map((m) => `${String(m.uf || '').toLowerCase()}-${slugify(m.nome)}`)
  );
  for (const m of municipiosResumo) {
    const valFmt = m.valor_repassado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const cSlug = `${String(m.uf || '').toLowerCase()}-${slugify(m.nome)}`;
    const cidUrl = top50CidsSet.has(cSlug)
      ? `emendas/cidades/${cSlug}/index.html`
      : `emendas/index.html?uf=${encodeURIComponent(m.uf)}&municipio=${encodeURIComponent(m.codigo_ibge)}`;
    searchItems.push({
      id: `mun:${m.codigo_ibge}`,
      tipo: 'municipio',
      pilar: 'emendas',
      titulo: `${m.nome} (${m.uf})`,
      subtitulo: `IBGE ${m.codigo_ibge} · ${m.total_emendas} emenda(s) · ${valFmt} previstos/repassados`,
      url: cidUrl,
      keywords: normalizarTexto(`${m.nome} ${m.uf} ${m.codigo_ibge} municipio cidade prefeitura emendas`),
    });
  }

  for (const p of parlamentaresResumo) {
    const valFmt = p.valor_alocado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const descEmendas = p.total_emendas > 0
      ? `${p.total_emendas} emenda(s) · ${valFmt}`
      : 'Cadastro oficial (sem emendas no recorte atual)';
    searchItems.push({
      id: `parl:${p.parlamentar_id}`,
      tipo: 'parlamentar',
      pilar: 'emendas',
      titulo: `${p.nome} (${p.partido}-${p.uf})`,
      subtitulo: `${p.cargo} · ${descEmendas}`,
      url: p.total_emendas > 0
        ? `emendas/index.html?uf=${encodeURIComponent(p.uf)}&parlamentar=${encodeURIComponent(p.parlamentar_id)}`
        : `emendas/index.html?tab=tab-bancada&q=${encodeURIComponent(p.nome)}`,
      keywords: normalizarTexto(`${p.nome} ${p.partido} ${p.uf} ${p.cargo} parlamentar deputado senador`),
    });
  }

  for (const partido of partidosLista) {
    searchItems.push({
      id: `part:${partido}`,
      tipo: 'partido',
      pilar: 'emendas',
      titulo: `Partido ${partido}`,
      subtitulo: 'Filtrar emendas e bancada federal por partido no Radar de Emendas',
      url: `emendas/index.html?partido=${encodeURIComponent(partido)}`,
      keywords: normalizarTexto(`partido ${partido} bancada emendas`),
    });
  }

  // Indexar Áreas / Funções de Governo das Emendas (página SSG dedicada)
  const areaBuscaMap = new Map();
  for (const r of radar.data.repasses || []) {
    const em = emendaByCod.get(r.codigo_emenda);
    const label = normalizarAreaEmenda(em?.funcao_governo);
    const slug = slugify(label);
    if (!slug) continue;
    if (!areaBuscaMap.has(slug)) areaBuscaMap.set(slug, { slug, label, qtd: 0, valor: 0 });
    const it = areaBuscaMap.get(slug);
    it.qtd += 1;
    it.valor += Number(r.valor_repassado || 0);
  }
  for (const a of [...areaBuscaMap.values()].sort((x, y) => y.valor - x.valor)) {
    const valFmt = a.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    searchItems.push({
      id: `area:${a.slug}`,
      tipo: 'area_emenda',
      pilar: 'emendas',
      titulo: `Emendas em ${a.label}`,
      subtitulo: `Área / Função · ${a.qtd} emenda(s) · ${valFmt} — página dedicada por área`,
      url: `emendas/areas/${a.slug}/index.html`,
      keywords: normalizarTexto(`emendas area funcao ${a.label} ${a.slug} verba recurso federal`),
    });
  }

  // Indexar Modalidades / Tipos de Emenda (página SSG dedicada)
  for (const t of radar.data.tipos_emenda || []) {
    if (!t.slug || !t.total_emendas) continue;
    const meta = MODALIDADES_EMENDA_SSG[t.slug] || t;
    const valFmt = Number(t.valor_alocado || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    searchItems.push({
      id: `tipo_emenda:${t.slug}`,
      tipo: 'tipo_emenda',
      pilar: 'emendas',
      titulo: `${meta.nome || t.nome} (${meta.rotulo || t.rotulo})`,
      subtitulo: `Tipo de Emenda · ${t.total_emendas} emenda(s) · ${valFmt} — página dedicada`,
      url: `emendas/tipos/${t.slug}/index.html`,
      keywords: normalizarTexto(`tipo modalidade emenda ${t.slug} ${meta.rotulo || ''} ${meta.nome || ''} rp6 rp7 rp8 pix bancada finalidade sus`),
    });
  }

  searchItems.push({
    id: 'cong:dia_legislativo',
    tipo: 'congresso',
    pilar: 'congresso',
    titulo: 'Dia Legislativo Federal — Votações na Câmara & Senado',
    subtitulo: cong
      ? `${cong.data.resumo.total_votacoes} votações auditadas · ${cong.data.resumo.total_votos_individuais} votos nominais · cruzado com Emendas.`
      : 'Pilar 3: Câmara dos Deputados, Senado Federal e cruzamento com Emendas.',
    url: 'congresso/index.html',
    keywords: 'congresso nacional camara deputados senado federal votacoes leis plenario dia legislativo',
  });

  for (const px of pilaresExtras || []) {
    searchItems.push({
      id: `pilar:${px.id}`,
      tipo: 'pilar',
      pilar: px.id,
      titulo: px.titulo,
      subtitulo: `${px.kicker} · ${px.descricao}`,
      url: px.url,
      keywords: normalizarTexto(`${px.id} ${px.nav_label} ${px.titulo} ${px.descricao} ${(px.palavras_chave || []).join(' ')}`),
    });
  }

  if (meioAmb?.el_nino) {
    searchItems.push({
      id: 'amb:el_nino',
      tipo: 'especial_ambiente',
      pilar: 'meio_ambiente',
      titulo: 'El Niño em Português Claro (com Vídeo Explicativo)',
      subtitulo: meioAmb.el_nino.subtitulo,
      url: 'meio_ambiente/el-nino.html',
      keywords: normalizarTexto('el nino la nina clima inpe inmet cemaden seca norte nordeste chuvas sul ondas de calor video explicativo'),
    });
  }
  if (meioAmb?.plantio_sp) {
    searchItems.push({
      id: 'amb:plantio_sp',
      tipo: 'especial_ambiente',
      pilar: 'meio_ambiente',
      titulo: 'Plano de Plantio · MVP São Paulo (Leis, PMAU, PlanClima & Vídeo)',
      subtitulo: meioAmb.plantio_sp.subtitulo,
      url: 'meio_ambiente/plantio-sp.html',
      keywords: normalizarTexto('plano de plantio arborizacao urbana sao paulo pmau lei 17794 decreto 61859 planclima svma geosampa tcm sp refloresta sp planaveg arvores ilhas de calor'),
    });
  }
  if (meioAmb?.boletim_plantio_sp) {
    searchItems.push({
      id: 'amb:boletim_plantio_sp',
      tipo: 'boletim_ambiente',
      pilar: 'meio_ambiente',
      titulo: 'Boletim: Como Cobrar Plano de Plantio (São Paulo · Estado · União)',
      subtitulo: meioAmb.boletim_plantio_sp.subtitulo,
      url: 'meio_ambiente/boletim-plantio-sp.html',
      keywords: normalizarTexto('boletim como cobrar plano de plantio sao paulo sp156 esic cades tcm semil sic sp falabr lai arvores video'),
    });
  }

  if (cong) {
    const propComVotacaoSet = new Set(
      (cong.data.votacoes || []).map((v) => v.proposicao?.identificacao).filter(Boolean)
    );
    for (const pr of cong.data.proposicoes || []) {
      const pSlug = pr.identificacao ? slugify(pr.identificacao) : '';
      const propUrl = pSlug && propComVotacaoSet.has(pr.identificacao)
        ? `congresso/votacoes/${pSlug}/index.html`
        : `congresso/index.html?q=${encodeURIComponent(pr.identificacao)}`;
      searchItems.push({
        id: `prop:${pr.proposicao_id}`,
        tipo: 'proposicao',
        pilar: 'congresso',
        titulo: pr.identificacao,
        subtitulo: `${pr.casa === 'camara' ? 'Câmara' : 'Senado'} · ${String(pr.ementa || '').slice(0, 120)}`,
        url: propUrl,
        keywords: normalizarTexto(`${pr.identificacao} ${pr.ementa} ${(pr.temas || []).join(' ')} congresso votacao`),
      });
    }
    for (const g of cong.glossario || []) {
      searchItems.push({
        id: `g_cong:${normalizarTexto(g.termo).slice(0, 40)}`,
        tipo: 'glossario_congresso',
        pilar: 'congresso',
        titulo: g.termo,
        subtitulo: `${g.categoria} · ${g.o_que_e.slice(0, 120)}`,
        url: `congresso/index.html?tab=tab-glossario&q=${encodeURIComponent(g.termo.split('(')[0].trim())}`,
        keywords: normalizarTexto(`${g.termo} ${g.categoria} ${g.o_que_e} congresso legislativo`),
      });
    }
  }

  if (meioAmb?.mitos_verdades) {
    for (const m of meioAmb.mitos_verdades) {
      const mSlug = slugify(String(m.id || '').replace(/^mito-\d+-/, ''));
      if (!mSlug) continue;
      searchItems.push({
        id: `amb:${m.id}`,
        tipo: 'meio_ambiente',
        pilar: 'meio_ambiente',
        titulo: `${m.veredito_label}: ${String(m.mito_comum || '').replace(/[“”"]/g, '')}`,
        subtitulo: `Meio Ambiente (${m.eixo_label}) · ${String(m.verdade_curta || '').slice(0, 120)}`,
        url: `meio_ambiente/mitos/${mSlug}/index.html`,
        keywords: normalizarTexto(`meio ambiente ${m.eixo_label} ${m.veredito_label} ${m.mito_comum} ${m.verdade_curta}`),
      });
    }
  }

  if (plPart?.propostas_piloto) {
    for (const sub of [
      { id: 'caminhos', titulo: '4 Caminhos Constitucionais para Propor Lei & Propostas-Piloto', subtitulo: 'Compare e-Cidadania (Ideia 20k → SUG), CLP Câmara (0 assinaturas), Municipal (5%) e Federal (1%).', url: 'pl_participativa/caminhos/index.html', kw: '4 caminhos iniciativa popular ecidadania clp camara municipal federal propostas piloto' },
      { id: 'rastreador', titulo: 'Rastreador de SUGs no Senado (CDH — 76 Sugestões ao Vivo)', subtitulo: 'Acompanhe relator, situação atual e dias sem movimentação de cada SUG na CDH do Senado.', url: 'pl_participativa/rastreador/index.html', kw: 'rastreador sugs senado cdh relator paradas gaveta ideia legislativa' },
      { id: 'construtor', titulo: 'Construtor Guiado de Minuta de Projeto de Lei (LC nº 95/1998) + Folha A4', subtitulo: 'Escreva sua proposta de lei com checagem constitucional ao vivo e imprima a folha de assinaturas.', url: 'pl_participativa/construtor/index.html', kw: 'construtor minuta projeto de lei pl lc 95 1998 folha a4 assinaturas modelo' },
      { id: 'calculadora', titulo: 'Calculadora Oficial de Assinaturas para Iniciativa Popular (TSE · 27 UFs)', subtitulo: 'Calcule 5% do eleitorado municipal ou 1% nacional + 0,3% em 5 estados com margem de +15%.', url: 'pl_participativa/calculadora/index.html', kw: 'calculadora assinaturas tse eleitorado 5% municipal 1% federal 27 ufs' },
      { id: 'glossario', titulo: 'Glossário Legislativo Participativo & Auditoria de Fontes (Propor Lei)', subtitulo: 'Ideia Legislativa vs. SUG, Iniciativa Privativa (Art. 61 §1º), Assunto Único e fontes SHA-256.', url: 'pl_participativa/glossario/index.html', kw: 'glossario legislativo participativo ideia vs sug iniciativa privativa assunto unico sha256' },
    ]) {
      searchItems.push({
        id: `pl_sub:${sub.id}`,
        tipo: 'pl_participativa',
        pilar: 'pl_participativa',
        titulo: sub.titulo,
        subtitulo: sub.subtitulo,
        url: sub.url,
        keywords: normalizarTexto(`propor lei pl participativa ${sub.titulo} ${sub.kw}`),
      });
    }
    for (const pp of plPart.propostas_piloto) {
      const pSlug = slugify(pp.slug);
      searchItems.push({
        id: `plp:${pSlug}`,
        tipo: 'pl_participativa',
        pilar: 'pl_participativa',
        titulo: `Proposta de Lei: ${pp.titulo}`,
        subtitulo: `PL Participativa · ${String(pp.resumo_cidadao || '').slice(0, 120)}`,
        url: `pl_participativa/propostas/${pSlug}/index.html`,
        keywords: normalizarTexto(`propor lei pl participativa iniciativa popular e-cidadania ${pp.titulo} ${pp.ementa} ${pp.resumo_cidadao}`),
      });
    }
    for (const s of (plPart.sugs_senado || []).slice(0, 30)) {
      searchItems.push({
        id: `sug:${s.id_processo}`,
        tipo: 'sug_senado',
        pilar: 'pl_participativa',
        titulo: `${s.identificacao} — Sugestão Popular (Senado)`,
        subtitulo: `${s.situacao_atual} · ${String(s.ementa || '').slice(0, 115)}`,
        url: `pl_participativa/rastreador/index.html?q=${encodeURIComponent(s.identificacao)}`,
        keywords: normalizarTexto(`sug sugestao legislativa senado cdh e-cidadania ${s.identificacao} ${s.ementa} ${s.relator_nome || ''}`),
      });
    }
  }

  // Indexar todos os subtópicos MPA dedicados de Economia, Emendas, Congresso e Meio Ambiente na busca global
  for (const [pilarId, cfg] of Object.entries(SUBTOPICOS_MPA_CONFIG)) {
    for (const sub of cfg.subtopicos) {
      if (!sub.slug) continue;
      searchItems.push({
        id: `mpa:${pilarId}:${sub.slug}`,
        tipo: 'subtopico',
        pilar: pilarId,
        titulo: `${cfg.pilarNome} · ${sub.label}`,
        subtitulo: sub.description,
        url: `${pilarId}/${sub.slug}/index.html`,
        keywords: normalizarTexto(`${pilarId} ${cfg.pilarNome} ${sub.slug} ${sub.label} ${sub.keywords || ''}`),
      });
    }
  }

  const searchIndex = {
    gerado_em_utc: geradoEm,
    total_itens: searchItems.length,
    itens: searchItems,
  };

  const openapi = {
    openapi: '3.1.0',
    info: {
      title: 'Movimento Brasil Conhece (MBC) — Civic Data API',
      version: '1.1.0',
      description:
        'API pública somente-leitura com dados oficiais auditados sobre Economia Brasileira (12 estudos), Emendas Parlamentares, Congresso Nacional, Meio Ambiente e Propor Lei. Compatível com Web, Mobile, ChatGPT Actions e clientes MCP (18 tools).',
    },
    servers: [
      { url: 'https://api.brasilconhece.com.br', description: 'Produção — Movimento Brasil Conhece (Azure Container Apps — Brazil South)' },
      { url: 'https://mbcbr-prod-mcp-api.blueforest-a1d54deb.brazilsouth.azurecontainerapps.io', description: 'Endpoint técnico Azure Container Apps (Brazil South)' },
      { url: 'http://localhost:3333', description: 'Servidor local de desenvolvimento (portal_mbc/mcp/server.mjs --http)' },
    ],
    paths: {
      '/api/v1/catalog.json': {
        get: {
          operationId: 'getMbcCatalog',
          summary: 'Catálogo de pilares, protocolos e endpoints do MBC',
          responses: { '200': { description: 'Catálogo JSON do MBC' } },
        },
      },
      '/api/v1/resumo.json': {
        get: {
          operationId: 'getMbcResumo',
          summary: 'KPIs consolidados ao vivo de Economia, Emendas e Congresso',
          responses: { '200': { description: 'Resumo consolidado com proveniência' } },
        },
      },
      '/api/v1/buscar': {
        get: {
          operationId: 'buscarMbc',
          summary: 'Busca cidadã unificada (municípios, parlamentares, partidos, glossário e estudos)',
          parameters: [
            { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Termo de busca (ex.: Osasco, Selic, Emenda Pix)' },
            { name: 'pilar', in: 'query', required: false, schema: { type: 'string', enum: ['economia', 'emendas', 'congresso'] } },
            { name: 'limite', in: 'query', required: false, schema: { type: 'integer', default: 10, maximum: 50 } },
          ],
          responses: { '200': { description: 'Lista de resultados com links diretos' } },
        },
      },
      '/api/v1/emendas/consulta': {
        get: {
          operationId: 'consultarEmendas',
          summary: 'Consulta determinística de emendas parlamentares com proveniência oficial',
          parameters: [
            { name: 'uf', in: 'query', schema: { type: 'string' }, description: 'Sigla do estado (ex.: SP, MG, DF)' },
            { name: 'municipio', in: 'query', schema: { type: 'string' }, description: 'Nome ou código IBGE do município' },
            { name: 'parlamentar', in: 'query', schema: { type: 'string' }, description: 'Nome ou ID do deputado/senador' },
            { name: 'partido', in: 'query', schema: { type: 'string' }, description: 'Sigla do partido' },
            { name: 'ano', in: 'query', schema: { type: 'integer' }, description: 'Ano da emenda (ex.: 2024, 2025, 2026)' },
            { name: 'limite', in: 'query', schema: { type: 'integer', default: 15, maximum: 50 } },
          ],
          responses: { '200': { description: 'Emendas filtradas, totais e links oficiais' } },
        },
      },
      '/api/v1/economia/indicadores': {
        get: {
          operationId: 'consultarIndicadoresEconomia',
          summary: 'Consulta séries macroeconômicas oficiais do Brasil (1989–2026*)',
          parameters: [
            { name: 'ano_inicio', in: 'query', schema: { type: 'integer', default: 2015 } },
            { name: 'ano_fim', in: 'query', schema: { type: 'integer', default: 2026 } },
          ],
          responses: { '200': { description: 'Indicadores macroeconômicos oficiais e fontes' } },
        },
      },
      '/api/v1/economia/saidas-divida': {
        get: {
          operationId: 'consultarSaidasDivida',
          summary: 'Estudo 11: 9 saídas para a Dívida/PIB sem cortar a Selic no grito + placar 2036',
          parameters: [
            { name: 'categoria', in: 'query', schema: { type: 'string', enum: ['todas', 'estrutural', 'fiscal', 'atalho'], default: 'todas' } },
            { name: 'lente', in: 'query', schema: { type: 'string', enum: ['EMP_PURA', 'HET_PURA', 'ORT_PURA'], default: 'EMP_PURA' } },
            { name: 'termo', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Hipóteses, placar 2036 e regressões de risco fiscal do Estudo 11' } },
        },
      },
      '/api/v1/economia/responsabilidades': {
        get: {
          operationId: 'consultarResponsabilidadesEconomia',
          summary: 'Estudo 12: Quem decide a economia (6 atores constitucionais, 12 elos e matriz 10×6)',
          parameters: [
            { name: 'ator', in: 'query', schema: { type: 'string', enum: ['todos', 'bcb', 'executivo', 'congresso', 'cmn', 'judiciario', 'externo'], default: 'todos' } },
            { name: 'tipo_elo', in: 'query', schema: { type: 'string' } },
            { name: 'termo', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Competências legais, mitos, elos empíricos e matriz de coordenação' } },
        },
      },
      '/api/v1/meio-ambiente': {
        get: {
          operationId: 'consultarMeioAmbiente',
          summary: 'Pilar 4 (Meio Ambiente): indicadores oficiais (ANA, SINISA, INPE, SEEG, IBAMA), mitos vs. verdades, El Niño e Plantio SP',
          parameters: [
            { name: 'eixo', in: 'query', schema: { type: 'string', enum: ['todos', 'agua', 'esgoto', 'desmatamento', 'emissoes', 'lixo', 'ibama', 'el_nino', 'plantio_sp'], default: 'todos' } },
            { name: 'termo', in: 'query', schema: { type: 'string' } },
            { name: 'incluir_mitos', in: 'query', schema: { type: 'boolean', default: true } },
          ],
          responses: { '200': { description: 'Dados ambientais oficiais com proveniência SHA-256' } },
        },
      },
      '/api/v1/congresso/pauta': {
        get: {
          operationId: 'consultarPautaCongresso',
          summary: 'Consulta sessões e itens de pauta do Plenário da Câmara e do Senado',
          parameters: [
            { name: 'casa', in: 'query', schema: { type: 'string', enum: ['camara', 'senado'] } },
            { name: 'limite', in: 'query', schema: { type: 'integer', default: 10, maximum: 30 } },
          ],
          responses: { '200': { description: 'Sessões e itens de pauta com proveniência oficial' } },
        },
      },
      '/api/v1/congresso/votacoes': {
        get: {
          operationId: 'consultarVotacoesCongresso',
          summary: 'Consulta votações recentes na Câmara e no Senado com placar e ementa oficial',
          parameters: [
            { name: 'casa', in: 'query', schema: { type: 'string', enum: ['camara', 'senado'] } },
            { name: 'tema', in: 'query', schema: { type: 'string' } },
            { name: 'limite', in: 'query', schema: { type: 'integer', default: 15, maximum: 50 } },
          ],
          responses: { '200': { description: 'Votações com placar, orientações e proveniência oficial' } },
        },
      },
      '/api/v1/congresso/parlamentar': {
        get: {
          operationId: 'consultarPerfilParlamentar',
          summary: 'Perfil cruzado do parlamentar: votos nominais no Congresso + Emendas no Radar',
          parameters: [
            { name: 'parlamentar', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'uf', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Perfil consolidado com votos nominais e emendas' } },
        },
      },
      '/api/v1/boletins.json': {
        get: {
          operationId: 'listarBoletinsMbc',
          summary: 'Lista boletins editoriais cross-pilar ligando Economia, Emendas e Congresso',
          responses: { '200': { description: 'Boletins auditados com proveniência SHA-256' } },
        },
      },
      '/api/v1/artigos.json': {
        get: {
          operationId: 'listarArtigosDiariosMbc',
          summary: 'Lista artigos cidadãos diários (economia, proteção financeira, cidadania ativa e datas históricas)',
          responses: { '200': { description: 'Acervo de artigos diários auditados' } },
        },
      },
    },
  };

  for (const px of pilaresExtras || []) {
    catalog.pilares.push({
      id: px.id,
      nome: px.titulo,
      status: px.status,
      rota_web: px.url,
      autodescoberto: true,
    });
  }
  resumo.pilares_extras = (pilaresExtras || []).map(({ caminho_origem, ...pub }) => pub);

  return {
    catalog,
    resumo,
    economia,
    emendas,
    congresso,
    boletins,
    artigos,
    searchIndex,
    openapi,
    pilares_extras: resumo.pilares_extras,
    ssgRaw: {
      municipiosTodos: municipiosResumo,
      parlamentaresTodos: parlamentaresResumo,
    },
  };
}

function copiarDiretorio(origem, destino, filtro = () => true) {
  fs.mkdirSync(destino, { recursive: true });
  for (const entry of fs.readdirSync(origem, { withFileTypes: true })) {
    const src = path.join(origem, entry.name);
    const dst = path.join(destino, entry.name);
    if (!filtro(entry.name, src, entry.isDirectory())) continue;
    if (entry.isDirectory()) {
      copiarDiretorio(src, dst, filtro);
    } else {
      fs.copyFileSync(src, dst);
    }
  }
}

function injetarShellMbc(htmlPath, moduloId, rootPrefix = '../') {
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (!html.includes('mbc-design-system.css')) {
    html = html.replace(
      '</head>',
      `  <link rel="stylesheet" href="${rootPrefix}mbc-design-system.css" />\n</head>`
    );
  }
  if (!html.includes('mbc-shell.css')) {
    html = html.replace(
      '</head>',
      `  <link rel="stylesheet" href="${rootPrefix}mbc-shell.css" />\n  <link rel="manifest" href="${rootPrefix}manifest.webmanifest" />\n</head>`
    );
  }
  if (!html.includes('mbc-shell.js')) {
    html = html.replace(
      '</body>',
      `  <script src="${rootPrefix}mbc-nav-manifest.js"></script>\n  <script src="${rootPrefix}mbc-shell.js" data-mbc-module="${moduloId}" data-mbc-root="${rootPrefix}"></script>\n</body>`
    );
  }
  fs.writeFileSync(htmlPath, html, 'utf8');
}

function carregarDadosMeioAmbiente() {
  const jsPath = path.join(PATHS.saidasDir, 'meio_ambiente_web', 'dados_meio_ambiente.js');
  if (!fs.existsSync(jsPath)) return null;
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(jsPath, 'utf8'), ctx);
  return ctx.window.MEIO_AMBIENTE_MBC_DATA || null;
}

function carregarDadosPlParticipativa() {
  const jsPath = path.join(PATHS.saidasDir, 'pl_participativa_web', 'dados_pl_participativa.js');
  if (!fs.existsSync(jsPath)) return null;
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(jsPath, 'utf8'), ctx);
  return ctx.window.PL_PARTICIPATIVA_MBC_DATA || null;
}

export function buildPortalMbc() {
  const geradoEm = new Date().toISOString();
  const sim = carregarDadosSimulador();
  const radar = carregarDadosRadar();
  const cong = carregarDadosCongresso();
  const meioAmb = carregarDadosMeioAmbiente();
  const plPart = carregarDadosPlParticipativa();
  const boletins = carregarBoletins();
  const artigos = carregarArtigosDiarios();
  const descobertaEco = descobrirEstudosEconomia(PATHS.simuladorDir, PATHS.estudosDir);
  const pilaresExtras = descobrirPilaresExternos(PATHS.saidasDir);
  const contrato = construirContratoApi({
    sim,
    radar,
    cong,
    meioAmb,
    plPart,
    boletins,
    artigos,
    geradoEm,
    descobertaEco,
    pilaresExtras,
  });

  // Limpar e recriar dist/mbc
  fs.rmSync(PATHS.distDir, { recursive: true, force: true });
  fs.mkdirSync(PATHS.distDir, { recursive: true });

  // 1. Copiar arquivos estáticos do Portal MBC
  copiarDiretorio(PATHS.portalWebDir, PATHS.distDir);

  // 2. Gravar contrato api/v1/*.json
  const apiDir = path.join(PATHS.distDir, 'api', 'v1');
  fs.mkdirSync(apiDir, { recursive: true });
  const arquivosApi = {
    'catalog.json': contrato.catalog,
    'resumo.json': contrato.resumo,
    'economia.json': contrato.economia,
    'emendas.json': contrato.emendas,
    'congresso.json': contrato.congresso,
    'boletins.json': contrato.boletins,
    'artigos.json': contrato.artigos,
    'search_index.json': contrato.searchIndex,
    'openapi.json': contrato.openapi,
  };
  for (const [nome, obj] of Object.entries(arquivosApi)) {
    const txt = JSON.stringify(obj, null, 2);
    if (/\b(NaN|Infinity)\b/.test(txt)) {
      throw new Error(`Valor inválido (NaN/Infinity) detectado em api/v1/${nome}`);
    }
    fs.writeFileSync(path.join(apiDir, nome), txt, 'utf8');
  }

  // 2b. Snapshot estático offline-first de Feature Flags (governadas pelo Control Plane / App Configuration)
  const flagsSchemaPath = path.join(ROOT, 'control_plane', 'catalog', 'feature_flags_schema.json');
  if (fs.existsSync(flagsSchemaPath)) {
    const flagsSchema = JSON.parse(fs.readFileSync(flagsSchemaPath, 'utf8'));
    const compactFlags = {};
    for (const [k, v] of Object.entries(flagsSchema.flags || {})) {
      compactFlags[k] = {
        enabled: Boolean(v.enabled),
        rollout_pct: Number(v.rollout_pct ?? (v.enabled ? 100 : 0)),
        beta_only: Boolean(v.beta_only),
        ...(v.payload ? { payload: v.payload } : {}),
      };
    }
    fs.writeFileSync(
      path.join(apiDir, 'flags.json'),
      JSON.stringify(
        {
          schema_version: flagsSchema.schema_version || '1.0.0',
          source: 'static_build_snapshot',
          generated_at_utc: geradoEm,
          flags: compactFlags,
        },
        null,
        2
      ),
      'utf8'
    );
  }

  // 3. Gravar dados_portal.js (compatível 100% offline e file://)
  const portalBundle = {
    catalog: contrato.catalog,
    resumo: contrato.resumo,
    economia: {
      meta: contrato.economia.meta,
      kpis: contrato.economia.kpis,
      estudos: contrato.economia.estudos,
      ultimos_anos: contrato.economia.serie_anual.slice(-10),
    },
    emendas: {
      meta: contrato.emendas.meta,
      resumo: contrato.emendas.resumo,
      ufs: contrato.emendas.ufs,
      tipos_emenda: contrato.emendas.tipos_emenda || [],
      top_municipios: contrato.emendas.top_municipios.slice(0, 10),
      top_parlamentares: contrato.emendas.top_parlamentares.slice(0, 10),
      lacunas_por_tipo: contrato.emendas.lacunas_por_tipo,
    },
    congresso: contrato.congresso,
    pl_participativa: plPart
      ? {
          resumo: plPart.resumo || {},
          sugs_recentes: (plPart.sugs_senado || []).slice(0, 6).map((s) => ({
            identificacao: s.identificacao,
            tema_cidadao: s.tema_cidadao,
            ementa: s.ementa,
            tramitando: s.tramitando,
            dias_na_situacao: s.dias_na_situacao,
            situacao_atual: s.situacao_atual,
          })),
        }
      : null,
    boletins: contrato.boletins,
    artigos: contrato.artigos,
    pilares_extras: contrato.pilares_extras,
    search_index: contrato.searchIndex,
  };
  const bundleJs = `// Arquivo gerado automaticamente por portal_mbc/scripts/build_portal.mjs\n// Nao editar manualmente.\nwindow.MBC_PORTAL_DATA = ${JSON.stringify(portalBundle)};\n`;
  fs.writeFileSync(path.join(PATHS.distDir, 'dados_portal.js'), bundleJs, 'utf8');

  // 3b. Gravar manifesto de navegação dinâmica (pilares plug-and-play para mbc-shell.js)
  const navExtras = pilaresExtras.map((p) => ({
    id: p.id,
    label: p.nav_label,
    desc: p.nav_desc,
    href: p.url,
  }));
  const navManifestJs = `// Gerado automaticamente por portal_mbc/scripts/build_portal.mjs\nwindow.MBC_NAV_EXTRAS = ${JSON.stringify(navExtras)};\n`;
  fs.writeFileSync(path.join(PATHS.distDir, 'mbc-nav-manifest.js'), navManifestJs, 'utf8');

  // 4. Copiar módulos intactos para dist/mbc/economia e dist/mbc/emendas
  const extensoesWeb = new Set(['.html', '.css', '.js', '.json', '.svg', '.png', '.jpg', '.webp', '.srt', '.vtt', '.mp3', '.mp4', '.nojekyll']);
  const filtroModulo = (name, _src, isDir) => {
    if (isDir) return name !== 'node_modules' && name !== '__pycache__';
    if (name.startsWith('validar_') || name.startsWith('gerar_')) return false;
    if (name.endsWith('.py') || name.endsWith('.mjs') || name.endsWith('.md')) return false;
    return extensoesWeb.has(path.extname(name).toLowerCase()) || name === '.nojekyll';
  };

  const ecoDist = path.join(PATHS.distDir, 'economia');
  const emeDist = path.join(PATHS.distDir, 'emendas');
  copiarDiretorio(PATHS.simuladorDir, ecoDist, filtroModulo);
  copiarDiretorio(PATHS.radarDir, emeDist, filtroModulo);

  // 5. Copiar Congresso e Pilares Plug-and-Play ANTES de gerar subtópicos MPA + Design System
  if (cong && fs.existsSync(PATHS.congressoDir)) {
    const congDist = path.join(PATHS.distDir, 'congresso');
    fs.rmSync(congDist, { recursive: true, force: true });
    copiarDiretorio(PATHS.congressoDir, congDist, filtroModulo);
  }

  for (const px of pilaresExtras) {
    const pxDist = path.join(PATHS.distDir, px.id);
    fs.rmSync(pxDist, { recursive: true, force: true });
    copiarDiretorio(px.caminho_origem, pxDist, filtroModulo);
    const entries = fs.readdirSync(pxDist, { withFileTypes: true });
    for (const e of entries) {
      if (e.isFile() && e.name.endsWith('.html')) {
        // index.html de pilares que estão no SUBTOPICOS_MPA_CONFIG será processado por gerarSubtopicosMpa
        if (e.name === 'index.html' && SUBTOPICOS_MPA_CONFIG[px.id]) continue;
        injetarShellMbc(path.join(pxDist, e.name), px.id, '../');
      } else if (e.isDirectory() && !['video', 'audio', 'assets', 'propostas'].includes(e.name)) {
        const subIdx = path.join(pxDist, e.name, 'index.html');
        if (fs.existsSync(subIdx)) {
          injetarShellMbc(subIdx, px.id, '../../');
        }
      }
    }
  }

  // 5a. Gerar subtópicos MPA dedicados (URLs limpas + Design System Unificado Propor Lei + Shell MBC)
  // para Economia, Emendas, Congresso e Meio Ambiente (espelhando Propor Lei)
  const mpa = gerarSubtopicosMpa({
    distDir: PATHS.distDir,
    injetarShellMbc,
    geradoEm,
  });

  // 5b. Copiar cards editoriais (carrosséis 1080x1350 JPEG) para dist/mbc/artigos/cards/
  let totalCardsArtigos = 0;
  if (fs.existsSync(PATHS.cardsDir)) {
    const cardsDist = path.join(PATHS.distDir, 'artigos', 'cards');
    copiarDiretorio(PATHS.cardsDir, cardsDist);
    totalCardsArtigos = fs
      .readdirSync(PATHS.cardsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory()).length;
  }

  // 6a. Gerar páginas estáticas SSG individuais para todos os 5 pilares + Diretório Geral
  const ssg = gerarTodasPaginasSsg({
    distDir: PATHS.distDir,
    sim,
    radar,
    cong,
    meioAmb,
    plPart,
    contrato,
    municipiosTodos: contrato.ssgRaw.municipiosTodos,
    parlamentaresTodos: contrato.ssgRaw.parlamentaresTodos,
    geradoEm,
  });

  // 6b. Gerar pacote SEO + GEO/IA (robots.txt, sitemap.xml, feed.xml, llms.txt, llms-full.txt e páginas estáticas por artigo)
  const seoGeo = gerarPacoteSeoGeo({ distDir: PATHS.distDir, contrato, geradoEm, ssg, mpa });

  // 7. Garantir .nojekyll na raiz do build
  fs.writeFileSync(path.join(PATHS.distDir, '.nojekyll'), '', 'utf8');

  return {
    distDir: PATHS.distDir,
    geradoEm,
    totalItensBusca: contrato.searchIndex.total_itens,
    totalEmendas: contrato.resumo.emendas.total_emendas,
    totalMunicipios: contrato.resumo.emendas.total_municipios,
    totalParlamentares: contrato.resumo.emendas.total_parlamentares,
    totalGlossarioEconomia: sim.glossario.length,
    totalGlossarioEmendas: radar.glossario.length,
    totalGlossarioCongresso: cong?.glossario?.length || 0,
    totalVotacoesCongresso: cong?.data?.resumo?.total_votacoes || 0,
    totalBoletins: contrato.boletins.boletins.length,
    totalArtigosDiarios: contrato.artigos.artigos.length,
    totalCardsArtigos,
    totalUrlsSitemap: seoGeo.totalUrlsSitemap,
    totalPaginasArtigosEstaticas: seoGeo.totalPaginasArtigosEstaticas,
    totalPaginasSsg: ssg.totalPaginasSsg,
    paginasSsgPorPilar: ssg.porPilar,
    totalSubtopicosMpa: mpa.totalSubtopicosGerados,
    subtopicosMpaPorPilar: mpa.porPilar,
    totalEstudosEconomiaDescobertos: descobertaEco.estudos.length,
    pilaresExtrasDescobertos: pilaresExtras.map((p) => p.id),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const resultado = buildPortalMbc();
  console.log('Build do Portal MBC concluído com sucesso:');
  console.log(JSON.stringify(resultado, null, 2));
}
