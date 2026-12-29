import fs from 'node:fs';
import path from 'node:path';

const ABAS_UTILITARIAS_ECONOMIA = new Set(['tab-inicio', 'tab-glossario', 'tab-fontes']);

const METADADOS_CURADOS_ECONOMIA = {
  'tab-brasil': {
    id: 'estudo_01',
    titulo: 'O Brasil em Números (1989–2026): Os 5 Nós da Economia',
    resumo:
      'Diagnóstico macroeconômico oficial sobre PIB, produtividade, indústria, investimento, juros reais e dívida pública.',
  },
  'tab-simulador': {
    id: 'simulador_2027_2036',
    titulo: 'Projeções 2027–2036 (Escolas vs. Dados) & Equipe Trabuco',
    resumo:
      'Lente Econômica visível (Heterodoxa vs. Ortodoxa), 9 planos (incluindo Agenda Samuel Pessôa e Equipe Plural Lula IV), Âncora Empírica do Estudo 05 + 10 (5.000 sorteios) e mapa Fato vs. Premissa.',
  },
  'tab-juros': {
    id: 'estudo_05',
    titulo: 'Superávit/Déficit vs. Juros: Brasil e 16 Países',
    resumo:
      'O que explica o excesso de juros no Brasil? Análise de causalidade, projeções locais e comparação internacional.',
  },
  'tab-divida': {
    id: 'estudo_11',
    titulo: 'Saídas da Dívida/PIB sem Cortar a Selic (Estudo 11 · Vídeo Dual)',
    resumo:
      '9 hipóteses testadas com 114 regressões reais, auditoria do balanço Brasil 2026 (LFT, DVR, Reservas ARA) e 300 mil simulações sem viés sob Fed alto (4,75%), com vídeo 16:9 e 9:16.',
  },
  'tab-estudo06': {
    id: 'estudo_06',
    titulo: 'Produtividade, Poupança e Salário Mínimo',
    resumo:
      'Growth Accounting em 11 países, decomposição da poupança brasileira e simulações de 5 regras de salário mínimo até 2036.',
  },
  'tab-bc': {
    id: 'estudo_07',
    titulo: 'Banco Central do Brasil (1989–2026): Metas, Regra de Taylor e Futuro',
    resumo:
      'Scorecard das 8 gestões, Regra de Taylor estimada (2002–2026), anatomia de 5 episódios e simulação de 4 modelos de BC até 2036.',
  },
  'tab-mundo': {
    id: 'estudo_03',
    titulo: 'Brasil vs. Mundo & O Pós da Austeridade (14 Episódios)',
    resumo:
      'Estudo de eventos em 14 ajustes fiscais internacionais (1985–2025): quando o ajuste funcionou e quando derrubou o crescimento.',
  },
  'tab-tetos': {
    id: 'estudo_04',
    titulo: 'A Década dos Tetos (2016–2026): EC 95, LC 200 e EC 143',
    resumo:
      'Comparação empírica entre Teto de Gastos, PEC da Transição, Arcabouço Fiscal e riscos da EC 143/2026.',
  },
};

const PASTAS_CORE_RESERVADAS = new Set(['simulador_web', 'radar_emendas', 'congresso_web']);

function limparHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function slugSeguro(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Descobre automaticamente todas as abas analíticas em saidas/simulador_web/index.html
 * e as pastas de estudo em estudos/. Quando um novo Estudo 08+ ou nova aba é adicionado,
 * entra automaticamente na Home, busca global, api/v1/economia.json, sitemap e llms.txt.
 */
export function descobrirEstudosEconomia(simuladorDir, estudosDir = null) {
  const htmlPath = path.join(simuladorDir, 'index.html');
  if (!fs.existsSync(htmlPath)) {
    return { estudos: [], pastas_estudos: [], novos_detectados: [] };
  }
  const html = fs.readFileSync(htmlPath, 'utf8');

  const abas = [];
  const btnRegex = /<button\b[^>]*data-tab="([^"]+)"[^>]*>([\s\S]*?)<\/button>/gi;
  let m;
  while ((m = btnRegex.exec(html)) !== null) {
    const tabId = m[1].trim();
    if (ABAS_UTILITARIAS_ECONOMIA.has(tabId)) continue;
    const inner = m[2];
    const ehNovo = /tab-pill-new/i.test(inner);
    const textoLimpo = limparHtml(
      inner
        .replace(/<span[^>]*class="[^"]*tab-num[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
        .replace(/<span[^>]*class="[^"]*tab-pill-new[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
    );

    // Tenta extrair H2 e lead cidadão da <section id="tabId"> correspondente
    const secRegex = new RegExp(`<section\\b[^>]*id="${tabId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)(?=<section\\b|<\\/main>)`, 'i');
    const secMatch = html.match(secRegex);
    const secBody = secMatch ? secMatch[1] : '';
    const h2Match = secBody.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const leadMatch =
      secBody.match(/<p[^>]*class="[^"]*citizen-only[^"]*"[^>]*>([\s\S]*?)<\/p>/i) ||
      secBody.match(/<p[^>]*>([\s\S]*?)<\/p>/i);

    const curado = METADADOS_CURADOS_ECONOMIA[tabId] || null;
    const h2Limpo = h2Match ? limparHtml(h2Match[1]).replace(/^\d+\.\s*/, '') : '';
    const leadLimpo = leadMatch ? limparHtml(leadMatch[1]).slice(0, 220) : '';

    abas.push({
      id: curado?.id || slugSeguro(tabId.replace(/^tab-/, 'estudo_')),
      titulo: curado?.titulo || h2Limpo || textoLimpo || tabId,
      aba: tabId,
      resumo: curado?.resumo || leadLimpo || `Análise auditada e interativa da aba ${textoLimpo || tabId} no módulo Economia Brasileira.`,
      url: `economia/index.html?tab=${encodeURIComponent(tabId)}`,
      novo: ehNovo || !curado,
      autodescoberto: !curado,
    });
  }

  let pastasEstudos = [];
  if (estudosDir && fs.existsSync(estudosDir)) {
    pastasEstudos = fs
      .readdirSync(estudosDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d{2}_/.test(d.name))
      .map((d) => d.name)
      .sort();
  }

  return {
    estudos: abas,
    pastas_estudos: pastasEstudos,
    novos_detectados: abas.filter((a) => a.autodescoberto).map((a) => a.aba),
  };
}

/**
 * Descobre automaticamente novos pilares plug-and-play em saidas/*_web/ (ou qualquer pasta
 * em saidas/ com modulo.mbc.json), ex.: saidas/stf_web/ -> Pilar 4 (STF & Judiciário).
 */
export function descobrirPilaresExternos(saidasDir) {
  if (!fs.existsSync(saidasDir)) return [];

  const dirs = fs
    .readdirSync(saidasDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !PASTAS_CORE_RESERVADAS.has(d.name))
    .map((d) => d.name)
    .sort();

  const encontrados = [];
  for (const dirName of dirs) {
    const fullDir = path.join(saidasDir, dirName);
    const indexPath = path.join(fullDir, 'index.html');
    const manifestPath = path.join(fullDir, 'modulo.mbc.json');
    const ehCandidato = fs.existsSync(manifestPath) || (dirName.endsWith('_web') && fs.existsSync(indexPath));
    if (!ehCandidato || !fs.existsSync(indexPath)) continue;

    let manifest = {};
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    }

    const html = fs.readFileSync(indexPath, 'utf8');
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);

    const idPadrao = slugSeguro(dirName.replace(/_web$/, ''));
    const id = slugSeguro(manifest.id || idPadrao);
    if (!id || ['inicio', 'economia', 'emendas', 'congresso', 'artigos', 'boletins', 'sobre'].includes(id)) {
      continue;
    }

    const tituloInferido = limparHtml(h1Match?.[1] || titleMatch?.[1] || id.toUpperCase());
    const navLabel = manifest.nav_label || (id.length <= 4 ? id.toUpperCase() : tituloInferido.slice(0, 18));
    const descricao =
      manifest.descricao ||
      limparHtml(descMatch?.[1]) ||
      `Módulo cívico aberto e auditável (${tituloInferido}) integrado automaticamente ao Portal MBC.`;

    encontrados.push({
      id,
      pasta_origem: dirName,
      caminho_origem: fullDir,
      url: `${id}/index.html`,
      nav_label: navLabel,
      nav_desc: manifest.nav_desc || descricao.slice(0, 46),
      kicker: manifest.kicker || `Pilar Integrado · ${navLabel}`,
      titulo: manifest.titulo || tituloInferido,
      descricao,
      cor: manifest.cor || 'emerald',
      icone: manifest.icone || null,
      status: manifest.status || 'ativo',
      kpis: Array.isArray(manifest.kpis) ? manifest.kpis.slice(0, 4) : [],
      acoes: Array.isArray(manifest.acoes) && manifest.acoes.length
        ? manifest.acoes.slice(0, 3)
        : [{ label: `Abrir ${navLabel}`, href: `${id}/index.html`, primary: true }],
      palavras_chave: Array.isArray(manifest.palavras_chave) ? manifest.palavras_chave : [id, navLabel, tituloInferido],
      tem_manifesto_explicito: fs.existsSync(manifestPath),
    });
  }

  return encontrados;
}
