#!/usr/bin/env node
/**
 * Movimento Brasil Conhece (MBC) — Protótipo do MCP Server Read-Only
 * Zero dependências npm externas (Node.js 22.5+ / 24+ nativo).
 *
 * Modos de execução:
 *   1. stdio (padrão para Claude Desktop, Cursor, IDEs e clientes MCP locais):
 *      node portal_mbc/mcp/server.mjs
 *
 *   2. HTTP (Portal Web + REST /api/v1/* + MCP JSON-RPC em POST /mcp):
 *      node portal_mbc/mcp/server.mjs --http --port 3333
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  obterResumoPortal,
  buscarGeral,
  consultarEmendas,
  consultarLacunasTransparencia,
  consultarEconomia,
  consultarGlossario,
  consultarPautaCongresso,
  consultarVotacoesRecentes,
  consultarComoVotouParlamentar,
  consultarPerfilParlamentarCompleto,
  consultarComissoesELiderancas,
  consultarBoletins,
  consultarArtigos,
  consultarSugsSenado,
  calcularAssinaturasIniciativaPopular,
  consultarSaidasDivida,
  consultarResponsabilidadesEconomia,
  consultarMeioAmbiente,
  lerProtocoloTexto,
} from './domain_queries.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DIST_DIR = path.join(ROOT, 'dist', 'mbc');
const FLAGS_SCHEMA_PATH = path.join(ROOT, 'control_plane', 'catalog', 'feature_flags_schema.json');
const FLAGS_LOCAL_OVERRIDE_PATH = path.join(ROOT, 'control_plane', '.state', 'flags_override.json');

function carregarFeatureFlagsRuntime() {
  const compact = {};
  let schemaVersion = '1.0.0';
  let source = 'static_defaults';

  if (fs.existsSync(FLAGS_SCHEMA_PATH)) {
    const schema = JSON.parse(fs.readFileSync(FLAGS_SCHEMA_PATH, 'utf8'));
    schemaVersion = schema.schema_version || '1.0.0';
    for (const [k, v] of Object.entries(schema.flags || {})) {
      compact[k] = {
        enabled: Boolean(v.enabled),
        rollout_pct: Number(v.rollout_pct ?? (v.enabled ? 100 : 0)),
        beta_only: Boolean(v.beta_only),
        ...(v.payload ? { payload: v.payload } : {}),
      };
    }
    source = 'control_plane_schema';
  }

  if (fs.existsSync(FLAGS_LOCAL_OVERRIDE_PATH)) {
    try {
      const overrides = JSON.parse(fs.readFileSync(FLAGS_LOCAL_OVERRIDE_PATH, 'utf8'));
      for (const [k, v] of Object.entries(overrides || {})) {
        if (compact[k]) {
          compact[k] = { ...compact[k], ...v };
        }
      }
      source = 'control_plane_local_override';
    } catch {
      // mantém defaults seguros em caso de arquivo parcial
    }
  }

  if (process.env.MBC_FLAGS_JSON) {
    try {
      const envFlags = JSON.parse(process.env.MBC_FLAGS_JSON);
      for (const [k, v] of Object.entries(envFlags || {})) {
        compact[k] = { ...(compact[k] || {}), ...v };
      }
      source = 'azure_app_configuration_env';
    } catch {
      // fallback seguro
    }
  }

  return {
    schema_version: schemaVersion,
    source,
    generated_at_utc: new Date().toISOString(),
    flags: compact,
  };
}

const SERVER_INFO = {
  name: 'movimento-brasil-conhece-mcp',
  version: '0.2.0',
};

const SUPPORTED_PROTOCOL_VERSION = '2024-11-05';

const TOOLS = [
  {
    name: 'mbc_resumo_portal',
    description:
      'Retorna a visão geral atualizada do Movimento Brasil Conhece (MBC) com KPIs oficiais reais de Economia Brasileira (1989–2026*), Radar de Emendas Parlamentares e status do pilar Congresso Nacional.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_buscar_geral',
    description:
      'Busca cidadã unificada no MBC por município, deputado, senador, partido, estudo econômico ou termo do glossário, retornando links diretos para o portal.',
    inputSchema: {
      type: 'object',
      properties: {
        termo: { type: 'string', description: 'Termo de busca (ex.: Osasco, São Paulo, Selic, Emenda Pix, DBGG)' },
        pilar: { type: 'string', enum: ['economia', 'emendas', 'congresso'], description: 'Filtro opcional de pilar' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
      required: ['termo'],
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_emendas',
    description:
      'Consulta determinística de emendas parlamentares e repasses (2024–2026) por UF, município, parlamentar, partido ou ano. Retorna valores previsto/empenhado/executado e proveniência oficial obrigatória (sem emitir acusações).',
    inputSchema: {
      type: 'object',
      properties: {
        uf: { type: 'string', description: 'Sigla do estado com 2 letras (ex.: SP, MG, DF)' },
        municipio: { type: 'string', description: 'Nome ou código IBGE do município (ex.: Osasco ou 3534401)' },
        parlamentar: { type: 'string', description: 'Nome ou ID canônico do deputado(a) ou senador(a)' },
        partido: { type: 'string', description: 'Sigla do partido (ex.: PT, PL, MDB, PSD)' },
        ano: { type: 'integer', description: 'Ano da emenda (ex.: 2024, 2025, 2026)' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_lacunas_transparencia',
    description:
      'Consulta lacunas objetivas de transparência ativa em emendas (ex.: sem empenho SIAFI, sem contrato PNCP, sem conta exclusiva), sempre acompanhadas de hipóteses legítimas e aviso de não-acusação.',
    inputSchema: {
      type: 'object',
      properties: {
        uf: { type: 'string', description: 'Sigla do estado (ex.: SP)' },
        municipio: { type: 'string', description: 'Nome ou código IBGE do município' },
        tipo_lacuna: { type: 'string', description: 'Código da lacuna (ex.: SEM_CONTRATO_PNCP, SEM_EMPENHO_SIAFI)' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_economia',
    description:
      'Consulta séries macroeconômicas oficiais do Brasil (1989–2026*: PIB, IPCA, Selic, juro real, DBGG, primário RTN, FBKF, indústria e desocupação) e catálogo dos 12 estudos auditados.',
    inputSchema: {
      type: 'object',
      properties: {
        ano_inicio: { type: 'integer', minimum: 1989, maximum: 2026, default: 2015 },
        ano_fim: { type: 'integer', minimum: 1989, maximum: 2026, default: 2026 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_glossario',
    description:
      'Explica termos econômicos, orçamentários e legislativos sem economês ou juridiquês (Economia + Emendas + Congresso).',
    inputSchema: {
      type: 'object',
      properties: {
        termo: { type: 'string', description: 'Termo ou palavra-chave (ex.: DBGG, PTF, Emenda Pix, PEC, Urgência, Art. 113)' },
        pilar: { type: 'string', enum: ['economia', 'emendas', 'congresso'] },
      },
      required: ['termo'],
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_pauta_congresso_hoje',
    description:
      'Retorna as sessões e itens de pauta do Plenário da Câmara dos Deputados e do Senado Federal com ementa oficial e proveniência SHA-256.',
    inputSchema: {
      type: 'object',
      properties: {
        casa: { type: 'string', enum: ['camara', 'senado'], description: 'Filtro opcional de casa legislativa' },
        limite: { type: 'integer', minimum: 1, maximum: 30, default: 10 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_votacoes_recentes',
    description:
      'Consulta votações recentes na Câmara e no Senado com placar oficial (Sim/Não/Abstenção/Obstrução), ementa da proposição e links oficiais.',
    inputSchema: {
      type: 'object',
      properties: {
        casa: { type: 'string', enum: ['camara', 'senado'] },
        tema: { type: 'string', description: 'Palavra-chave ou identificação (ex.: PL, PEC, tributário, saúde)' },
        apenas_nominais: { type: 'boolean', default: false },
        apenas_merito: { type: 'boolean', default: true },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_como_votou_parlamentar',
    description:
      'Consulta os votos nominais individuais registrados para um deputado(a) ou senador(a) na janela auditada, incluindo alinhamento factual à orientação partidária.',
    inputSchema: {
      type: 'object',
      properties: {
        parlamentar: { type: 'string', description: 'Nome ou ID canônico (ex.: camara:204528 ou nome do parlamentar)' },
        casa: { type: 'string', enum: ['camara', 'senado'] },
        uf: { type: 'string', description: 'Sigla do estado (ex.: SP, RJ, MG)' },
        tema: { type: 'string', description: 'Filtro opcional por tema ou proposição' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
      required: ['parlamentar'],
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_perfil_parlamentar_completo',
    description:
      'Cruza em um único perfil verificável o cadastro oficial do parlamentar, seus votos nominais no Congresso e as emendas parlamentares rastreadas no Radar de Emendas.',
    inputSchema: {
      type: 'object',
      properties: {
        parlamentar: { type: 'string', description: 'Nome ou ID canônico do deputado(a) ou senador(a)' },
        uf: { type: 'string', description: 'Sigla opcional da UF para desambiguação' },
      },
      required: ['parlamentar'],
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_comissoes_liderancas',
    description:
      'Retorna a composição atual das Mesas Diretoras da Câmara e do Senado (Presidentes, Vices e Secretários) e as Comissões Permanentes (presidência atual, para que serve, membros e o que foi votado em 2026).',
    inputSchema: {
      type: 'object',
      properties: {
        casa: { type: 'string', enum: ['camara', 'senado'], description: 'Filtro opcional por Casa' },
        sigla: { type: 'string', description: 'Sigla da comissão (ex.: CCJC, CFT, CAE, CCJ, CAS)' },
        termo: { type: 'string', description: 'Busca livre por tema, nome da comissão ou presidente' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_boletins',
    description:
      'Retorna boletins editoriais auditáveis (Agente Escritor) que conectam Congresso Nacional, Economia Brasileira e Emendas Parlamentares com simetria econômica e hashes SHA-256.',
    inputSchema: {
      type: 'object',
      properties: {
        tema: { type: 'string', description: 'Filtro opcional por tema ou palavra-chave (ex.: fiscal, votos, panorama)' },
        limite: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_artigos',
    description:
      'Consulta o acervo diário de artigos cidadãos do MBC (economia no dia a dia, proteção financeira cidadã, como cobrar seus eleitos, congresso e reflexão sobre feriados nacionais).',
    inputSchema: {
      type: 'object',
      properties: {
        trilha: { type: 'string', enum: ['economia', 'protecao', 'cidadania', 'congresso', 'data_civica'], description: 'Filtro opcional por trilha editorial' },
        termo: { type: 'string', description: 'Palavra-chave opcional (ex.: Banco Central, juros, LAI, Natal)' },
        limite: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_sugs_senado',
    description:
      'Consulta Sugestões Legislativas (SUGs) oficiais do Senado Federal oriundas do e-Cidadania (20 mil apoios), incluindo situação na CDH, relator, dias sem movimentação e se virou Projeto de Lei.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['todas', 'tramitando', 'paradas90', 'aprovadas'], default: 'todas' },
        tema: { type: 'string', description: 'Filtro opcional de tema (ex.: Saúde, Impostos, Meio Ambiente)' },
        termo: { type: 'string', description: 'Busca por palavra-chave, número (ex.: SUG 26/2026) ou relator' },
        limite: { type: 'integer', minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_calcular_assinaturas_iniciativa_popular',
    description:
      'Calcula a meta constitucional exata de assinaturas de eleitores (TSE) para Projeto de Lei de Iniciativa Popular Federal (Art. 61 §2º CF · 1% + 5 UFs) ou Municipal (Art. 29 XIII CF · 5%).',
    inputSchema: {
      type: 'object',
      properties: {
        esfera: { type: 'string', enum: ['federal', 'municipal'], default: 'federal' },
        uf: { type: 'string', description: 'Sigla do estado com 2 letras (ex.: SP, MG, BA)' },
        eleitores_municipio: { type: 'integer', minimum: 100, description: 'Número de eleitores do município (para cálculo municipal)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_saidas_divida',
    description:
      'Consulta o Estudo 11 (Saídas da Dívida/PIB sem cortar a Selic no grito): 9 hipóteses testadas sem viés, 114 regressões de risco fiscal e placar 2036 dos 4 pacotes (Inércia, Ortodoxo, Estrutural e Combinado/Convergente).',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: ['todas', 'estrutural', 'fiscal', 'atalho'], default: 'todas' },
        lente: { type: 'string', enum: ['EMP_PURA', 'HET_PURA', 'ORT_PURA'], default: 'EMP_PURA', description: 'Lente da simulação 2036 (EMP_PURA = Dados Reais padrão)' },
        termo: { type: 'string', description: 'Palavra-chave opcional (ex.: spread, renúncias, LFT, DVR, inflação)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_responsabilidades_economia',
    description:
      'Consulta o Estudo 12 (Quem Decide a Economia Brasileira): competências legais dos 6 atores constitucionais (BCB, Executivo, Congresso, CMN, Judiciário/TCU e Externo), 12 elos empíricos entre os 11 estudos e matriz 10 ações × 6 atores.',
    inputSchema: {
      type: 'object',
      properties: {
        ator: { type: 'string', enum: ['todos', 'bcb', 'executivo', 'congresso', 'cmn', 'judiciario', 'externo'], default: 'todos' },
        tipo_elo: { type: 'string', enum: ['todos', 'Forte/Positivo', 'Forte/Negativo', 'Moderado/Condicional', 'Refutado/Nulo', 'Identidade Contábil'], default: 'todos' },
        termo: { type: 'string', description: 'Busca opcional por lei, tema ou elo (ex.: Selic, meta, LC 179, EC 143, spread)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'mbc_consultar_meio_ambiente',
    description:
      'Consulta dados oficiais do Pilar Meio Ambiente (ANA, SINISA, INPE/PRODES, MapBiomas, SEEG, ABREMA, IBAMA e CEMADEN): escala real de água, esgoto, desmatamento, emissões, lixo, El Niño e Plano de Plantio SP, com mitos vs. verdades e proveniência SHA-256.',
    inputSchema: {
      type: 'object',
      properties: {
        eixo: { type: 'string', enum: ['todos', 'agua', 'esgoto', 'desmatamento', 'emissoes', 'lixo', 'ibama', 'el_nino', 'plantio_sp'], default: 'todos' },
        termo: { type: 'string', description: 'Palavra-chave opcional (ex.: irrigação, esgoto, El Niño, plantio, reciclagem)' },
        incluir_mitos: { type: 'boolean', default: true },
      },
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  {
    uri: 'mbc://catalog',
    name: 'Catálogo Oficial do Portal MBC (api/v1/catalog.json)',
    mimeType: 'application/json',
    description: 'Pilares, endpoints, protocolos e chaves canônicas do Movimento Brasil Conhece.',
  },
  {
    uri: 'mbc://protocolos/metodologico',
    name: 'Protocolo Metodológico Anti-Viés',
    mimeType: 'text/markdown',
    description: 'Regras de simetria entre escolas econômicas e separação fato/premissa/interpretação.',
  },
  {
    uri: 'mbc://protocolos/transparencia',
    name: 'Protocolo de Transparência, Proveniência e Não-Acusação',
    mimeType: 'text/markdown',
    description: 'Regras obrigatórias de proveniência SHA-256, LGPD e caráter consultivo.',
  },
  {
    uri: 'mbc://protocolos/legislativo',
    name: 'Protocolo Legislativo de Transparência, Proveniência e Simetria',
    mimeType: 'text/markdown',
    description: 'Regras apartidárias, validação de placares e simetria para o Dia Legislativo Federal.',
  },
  {
    uri: 'mbc://protocolos/escritor',
    name: 'Protocolo Editorial do Agente Escritor Cross-Pilar',
    mimeType: 'text/markdown',
    description: 'Regras de dossiê determinístico, simetria econômica e proibição de falsa causalidade nos boletins.',
  },
];

function executarTool(name, args = {}) {
  switch (name) {
    case 'mbc_resumo_portal':
      return obterResumoPortal();
    case 'mbc_buscar_geral':
      return buscarGeral(args);
    case 'mbc_consultar_emendas':
      return consultarEmendas(args);
    case 'mbc_consultar_lacunas_transparencia':
      return consultarLacunasTransparencia(args);
    case 'mbc_consultar_economia':
      return consultarEconomia(args);
    case 'mbc_consultar_glossario':
      return consultarGlossario(args);
    case 'mbc_pauta_congresso_hoje':
      return consultarPautaCongresso(args);
    case 'mbc_votacoes_recentes':
      return consultarVotacoesRecentes(args);
    case 'mbc_como_votou_parlamentar':
      return consultarComoVotouParlamentar(args);
    case 'mbc_perfil_parlamentar_completo':
      return consultarPerfilParlamentarCompleto(args);
    case 'mbc_consultar_comissoes_liderancas':
      return consultarComissoesELiderancas(args);
    case 'mbc_consultar_boletins':
      return consultarBoletins(args);
    case 'mbc_consultar_artigos':
      return consultarArtigos(args);
    case 'mbc_consultar_sugs_senado':
      return consultarSugsSenado(args);
    case 'mbc_calcular_assinaturas_iniciativa_popular':
      return calcularAssinaturasIniciativaPopular(args);
    case 'mbc_consultar_saidas_divida':
      return consultarSaidasDivida(args);
    case 'mbc_consultar_responsabilidades_economia':
      return consultarResponsabilidadesEconomia(args);
    case 'mbc_consultar_meio_ambiente':
      return consultarMeioAmbiente(args);
    default:
      throw Object.assign(new Error(`Ferramenta desconhecida: ${name}`), { code: -32601 });
  }
}

function lerResource(uri) {
  if (uri === 'mbc://catalog') {
    const text = fs.readFileSync(path.join(DIST_DIR, 'api', 'v1', 'catalog.json'), 'utf8');
    return [{ uri, mimeType: 'application/json', text }];
  }
  if (uri === 'mbc://protocolos/metodologico') {
    return [{ uri, mimeType: 'text/markdown', text: lerProtocoloTexto('metodologico') }];
  }
  if (uri === 'mbc://protocolos/transparencia') {
    return [{ uri, mimeType: 'text/markdown', text: lerProtocoloTexto('transparencia') }];
  }
  if (uri === 'mbc://protocolos/legislativo') {
    return [{ uri, mimeType: 'text/markdown', text: lerProtocoloTexto('legislativo') }];
  }
  if (uri === 'mbc://protocolos/escritor') {
    return [{ uri, mimeType: 'text/markdown', text: lerProtocoloTexto('escritor') }];
  }
  throw Object.assign(new Error(`Resource não encontrado: ${uri}`), { code: -32602 });
}

function processarJsonRpc(req) {
  if (!req || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return { jsonrpc: '2.0', id: req?.id ?? null, error: { code: -32600, message: 'Requisição JSON-RPC 2.0 inválida' } };
  }

  // Notificações (sem id) não exigem resposta
  if (req.id === undefined && req.method.startsWith('notifications/')) {
    return null;
  }

  try {
    switch (req.method) {
      case 'initialize':
        return {
          jsonrpc: '2.0',
          id: req.id,
          result: {
            protocolVersion: req.params?.protocolVersion || SUPPORTED_PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
            },
            serverInfo: SERVER_INFO,
          },
        };

      case 'ping':
        return { jsonrpc: '2.0', id: req.id, result: {} };

      case 'tools/list':
        return { jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } };

      case 'tools/call': {
        const { name, arguments: toolArgs = {} } = req.params || {};
        const data = executarTool(name, toolArgs);
        return {
          jsonrpc: '2.0',
          id: req.id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
            isError: false,
          },
        };
      }

      case 'resources/list':
        return { jsonrpc: '2.0', id: req.id, result: { resources: RESOURCES } };

      case 'resources/templates/list':
        return { jsonrpc: '2.0', id: req.id, result: { resourceTemplates: [] } };

      case 'prompts/list':
        return { jsonrpc: '2.0', id: req.id, result: { prompts: [] } };

      case 'resources/read': {
        const uri = req.params?.uri;
        return { jsonrpc: '2.0', id: req.id, result: { contents: lerResource(uri) } };
      }

      default:
        return {
          jsonrpc: '2.0',
          id: req.id,
          error: { code: -32601, message: `Método não suportado: ${req.method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id: req.id ?? null,
      error: { code: err.code || -32603, message: err.message || 'Erro interno no servidor MCP MBC' },
    };
  }
}

function iniciarStdio() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } })}\n`
      );
      return;
    }
    const resp = processarJsonRpc(parsed);
    if (resp) {
      process.stdout.write(`${JSON.stringify(resp)}\n`);
    }
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.srt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
};

function enviarJson(res, status, obj, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...CORS_HEADERS,
    ...extraHeaders,
  });
  res.end(JSON.stringify(obj, null, 2));
}

function iniciarHttp(port, host = '127.0.0.1') {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }

    if (url.pathname === '/health') {
      enviarJson(res, 200, { status: 'ok', server: SERVER_INFO, dist_pronto: fs.existsSync(DIST_DIR) });
      return;
    }

    const isMcpPath = url.pathname === '/mcp' || url.pathname === '/mcp/';
    const isRootMcpPost = url.pathname === '/' && req.method === 'POST';

    // MCP Streamable HTTP (spec 2025-03-26 / 2025-06-18):
    // GET /mcp -> 405 Method Not Allowed (servidor stateless sem stream SSE iniciado pelo servidor)
    if (isMcpPath && req.method === 'GET') {
      enviarJson(
        res,
        405,
        { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Method Not Allowed: use POST /mcp para JSON-RPC 2.0.' } },
        { Allow: 'POST, DELETE, OPTIONS' }
      );
      return;
    }

    // DELETE /mcp -> encerra sessão stateless com 204 No Content
    if (isMcpPath && req.method === 'DELETE') {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }

    // Endpoint MCP JSON-RPC (Streamable HTTP completo p/ Claude Desktop, Claude.ai, ChatGPT, Cursor e Antigravity)
    if ((isMcpPath && req.method === 'POST') || isRootMcpPost) {
      const startedAt = Date.now();
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 1024 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const incomingSession = req.headers['mcp-session-id'];

          if (Array.isArray(parsed)) {
            const responses = parsed.map((item) => processarJsonRpc(item)).filter(Boolean);
            if (responses.length === 0) {
              res.writeHead(202, CORS_HEADERS);
              res.end();
              return;
            }
            const extra = incomingSession ? { 'Mcp-Session-Id': String(incomingSession) } : {};
            enviarJson(res, 200, responses, extra);
            return;
          }

          const resp = processarJsonRpc(parsed);
          if (parsed.method === 'tools/call') {
            console.log(
              JSON.stringify({
                event: 'mbc_mcp_tool_call',
                tool: parsed.params?.name || 'unknown',
                ok: !resp?.error,
                latency_ms: Date.now() - startedAt,
                ts_utc: new Date().toISOString(),
              })
            );
          }
          if (!resp) {
            const extra = incomingSession ? { 'Mcp-Session-Id': String(incomingSession) } : {};
            res.writeHead(202, { ...CORS_HEADERS, ...extra });
            res.end();
            return;
          }
          const extra = {};
          if (parsed.method === 'initialize') {
            extra['Mcp-Session-Id'] = incomingSession ? String(incomingSession) : crypto.randomUUID();
            if (resp.result?.protocolVersion) {
              extra['MCP-Protocol-Version'] = String(resp.result.protocolVersion);
            }
          } else if (incomingSession) {
            extra['Mcp-Session-Id'] = String(incomingSession);
          }
          enviarJson(res, 200, resp, extra);
        } catch {
          enviarJson(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } });
        }
      });
      return;
    }

    // Feature Flags runtime (somente leitura, governadas pelo Control Plane / Azure App Configuration)
    if (url.pathname === '/api/v1/flags.json' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify(carregarFeatureFlagsRuntime(), null, 2));
      return;
    }

    // Endpoints REST dinâmicos (OpenAPI 3.1 / Mobile / ChatGPT Actions)
    try {
      if (url.pathname === '/api/v1/buscar') {
        enviarJson(res, 200, buscarGeral({
          termo: url.searchParams.get('q') || '',
          pilar: url.searchParams.get('pilar') || null,
          limite: url.searchParams.get('limite') || 12,
        }));
        return;
      }
      if (url.pathname === '/api/v1/emendas/consulta') {
        enviarJson(res, 200, consultarEmendas({
          uf: url.searchParams.get('uf'),
          municipio: url.searchParams.get('municipio'),
          parlamentar: url.searchParams.get('parlamentar'),
          partido: url.searchParams.get('partido'),
          ano: url.searchParams.get('ano'),
          limite: url.searchParams.get('limite') || 15,
        }));
        return;
      }
      if (url.pathname === '/api/v1/economia/indicadores') {
        enviarJson(res, 200, consultarEconomia({
          ano_inicio: url.searchParams.get('ano_inicio') || 2015,
          ano_fim: url.searchParams.get('ano_fim') || 2026,
        }));
        return;
      }
      if (url.pathname === '/api/v1/economia/saidas-divida') {
        enviarJson(res, 200, consultarSaidasDivida({
          categoria: url.searchParams.get('categoria') || 'todas',
          lente: url.searchParams.get('lente') || 'EMP_PURA',
          termo: url.searchParams.get('termo'),
        }));
        return;
      }
      if (url.pathname === '/api/v1/economia/responsabilidades') {
        enviarJson(res, 200, consultarResponsabilidadesEconomia({
          ator: url.searchParams.get('ator') || 'todos',
          tipo_elo: url.searchParams.get('tipo_elo') || 'todos',
          termo: url.searchParams.get('termo'),
        }));
        return;
      }
      if (url.pathname === '/api/v1/meio-ambiente') {
        enviarJson(res, 200, consultarMeioAmbiente({
          eixo: url.searchParams.get('eixo') || 'todos',
          termo: url.searchParams.get('termo'),
          incluir_mitos: url.searchParams.get('incluir_mitos') !== 'false',
        }));
        return;
      }
      if (url.pathname === '/api/v1/congresso/pauta') {
        enviarJson(res, 200, consultarPautaCongresso({
          casa: url.searchParams.get('casa'),
          limite: url.searchParams.get('limite') || 10,
        }));
        return;
      }
      if (url.pathname === '/api/v1/congresso/votacoes') {
        enviarJson(res, 200, consultarVotacoesRecentes({
          casa: url.searchParams.get('casa'),
          tema: url.searchParams.get('tema'),
          apenas_nominais: url.searchParams.get('apenas_nominais') === 'true',
          apenas_merito: url.searchParams.get('apenas_merito') !== 'false',
          limite: url.searchParams.get('limite') || 15,
        }));
        return;
      }
      if (url.pathname === '/api/v1/congresso/parlamentar') {
        enviarJson(res, 200, consultarPerfilParlamentarCompleto({
          parlamentar: url.searchParams.get('parlamentar') || '',
          uf: url.searchParams.get('uf'),
        }));
        return;
      }
      if (url.pathname === '/api/v1/boletins') {
        enviarJson(res, 200, consultarBoletins({
          tema: url.searchParams.get('tema'),
          limite: url.searchParams.get('limite') || 10,
        }));
        return;
      }
      if (url.pathname === '/api/v1/artigos') {
        enviarJson(res, 200, consultarArtigos({
          trilha: url.searchParams.get('trilha'),
          termo: url.searchParams.get('termo'),
          limite: url.searchParams.get('limite') || 10,
        }));
        return;
      }
    } catch (err) {
      enviarJson(res, 500, { erro: err.message });
      return;
    }

    // Servir estáticos do Portal MBC (dist/mbc/)
    const safeRel = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(DIST_DIR, safeRel === path.sep ? 'index.html' : safeRel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — Recurso não encontrado no Portal MBC');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  server.listen(port, host, () => {
    console.log(`Movimento Brasil Conhece (MBC) rodando em http://${host}:${port}`);
    console.log(`  • Portal Web : http://${host}:${port}/`);
    console.log(`  • Economia   : http://${host}:${port}/economia/`);
    console.log(`  • Emendas    : http://${host}:${port}/emendas/`);
    console.log(`  • Congresso  : http://${host}:${port}/congresso/`);
    console.log(`  • Boletins   : http://${host}:${port}/boletins/`);
    console.log(`  • OpenAPI    : http://${host}:${port}/api/v1/openapi.json`);
    console.log(`  • MCP (POST) : http://${host}:${port}/mcp`);
  });
}

const args = process.argv.slice(2);
if (args.includes('--http')) {
  const portIdx = args.indexOf('--port');
  const hostIdx = args.indexOf('--host');
  const port = portIdx !== -1 && args[portIdx + 1] ? Number(args[portIdx + 1]) : Number(process.env.PORT || 3333);
  const host = hostIdx !== -1 && args[hostIdx + 1] ? args[hostIdx + 1] : (process.env.HOST || '127.0.0.1');
  iniciarHttp(port, host);
} else {
  iniciarStdio();
}
