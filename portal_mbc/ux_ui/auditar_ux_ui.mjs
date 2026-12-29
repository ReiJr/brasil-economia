#!/usr/bin/env node
/**
 * Agente UX/UI Cívico (MBC) — Auditor Automatizado de Usabilidade, Acessibilidade (WCAG 2.2 AA) e Design System
 * Zero dependências externas (Node.js 24 nativo).
 *
 * Uso:
 *   node portal_mbc/ux_ui/auditar_ux_ui.mjs
 *   node portal_mbc/ux_ui/auditar_ux_ui.mjs --com-ia
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist', 'mbc');
const OUT_MD = path.join(__dirname, 'RELATORIO_AUDITORIA_UX_UI.md');
const OUT_JSON = path.join(__dirname, 'auditoria_ux_ui.json');
const PROMPT_PATH = path.join(__dirname, '01_agente_ux_ui_mbc.md');

const CANAIS_OFICIAIS = {
  instagram: 'https://www.instagram.com/brasilconhece/',
  facebook: 'https://web.facebook.com/profile.php?id=61597716248233',
  email: 'contato@brasilconhece.com.br',
};

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function luminanciaRelativa([r, g, b]) {
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function calcularContrasteWcag(hexA, hexB) {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return null;
  const l1 = luminanciaRelativa(rgbA);
  const l2 = luminanciaRelativa(rgbB);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
}

function extrairTokensCss(cssText) {
  const tokens = {};
  for (const m of cssText.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-f]{3,6})\s*;/gi)) {
    tokens[m[1]] = m[2].toLowerCase();
  }
  return tokens;
}

function auditarPaginaHtml(relPath, html) {
  const achados = [];
  const checks = [];

  const add = (id, ok, categoria, detalhe, prioridade = 'P1') => {
    checks.push({ id, ok, categoria, detalhe });
    if (!ok) achados.push({ pagina: relPath, id, prioridade, categoria, detalhe });
  };

  add('lang_pt_br', /<html[^>]+lang=["']pt-BR["']/i.test(html), 'WCAG 3.1.1', 'Atributo lang="pt-BR" declarado');
  add('viewport_meta', /<meta[^>]+name=["']viewport["'][^>]+width=device-width/i.test(html), 'Mobile-First', 'Meta viewport responsiva presente', 'P0');
  add('meta_description', /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{25,}["']/i.test(html), 'SEO & Descoberta', 'Meta description informativa presente', 'P1');

  const h1Count = (html.match(/<h1\b/gi) || []).length;
  add('h1_unico', h1Count === 1, 'WCAG 1.3.1', `Exatamente 1 <h1> na página (encontrado: ${h1Count})`, 'P1');

  const temMain = /<main\b[^>]*id=["']conteudo-principal["']/i.test(html);
  add('landmark_main_id', temMain, 'WCAG 2.4.1', 'Landmark <main id="conteudo-principal"> presente para skip-link', 'P1');

  const temFooter = /<footer\b/i.test(html);
  add('landmark_footer', temFooter, 'WCAG 1.3.1', 'Landmark <footer> presente', 'P2');

  // Checar inputs type="search" sem aria-label nem <label>
  const searchInputs = [...html.matchAll(/<input\b[^>]*type=["']search["'][^>]*>/gi)].map((m) => m[0]);
  const searchSemLabel = searchInputs.filter((tag) => !/aria-label=/i.test(tag));
  add(
    'search_aria_label',
    searchSemLabel.length === 0,
    'WCAG 4.1.2',
    searchInputs.length === 0
      ? 'Nenhum campo de busca sem rótulo'
      : `${searchInputs.length - searchSemLabel.length}/${searchInputs.length} campo(s) de busca possuem aria-label`,
    'P0'
  );

  // Checar links target="_blank" com rel="noopener noreferrer"
  const blankLinks = [...html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)].map((m) => m[0]);
  const blankInseguros = blankLinks.filter((tag) => !/rel=["'][^"']*noopener[^"']*["']/i.test(tag));
  add(
    'links_externos_seguros',
    blankInseguros.length === 0,
    'Segurança & Confiança',
    `${blankLinks.length - blankInseguros.length}/${blankLinks.length} links externos usam rel="noopener noreferrer"`,
    'P1'
  );

  // Zero CDNs / pixels externos
  const temCdnOuPixel = /https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare|connect\.facebook\.net|googletagmanager|analytics)/i.test(html);
  add('zero_cdns_trackers', !temCdnOuPixel, 'Privacidade & Performance', 'Zero CDNs externos e zero pixels/rastreadores', 'P0');

  // Design System Unificado (Padrão Propor Lei)
  add('design_system_unificado', html.includes('mbc-design-system.css'), 'Design System MBC', 'Carrega a folha única mbc-design-system.css (Padrão Propor Lei)', 'P1');

  return { pagina: relPath, checks, achados };
}

export function auditarPortalUxUi() {
  if (!fs.existsSync(DIST)) {
    throw new Error('Diretório dist/mbc não encontrado. Execute primeiro: node portal_mbc/scripts/build_portal.mjs');
  }

  const paginasCore = ['index.html', 'artigos/index.html', 'boletins/index.html', 'quem-somos/index.html', 'sobre/index.html'];
  for (const ssgSample of [
    'diretorio/index.html',
    'artigos/china-poupanca-divida/index.html',
    'economia/index.html',
    'economia/simulador/index.html',
    'economia/saidas-divida/index.html',
    'economia/responsabilidades-acoes/index.html',
    'economia/banco-central/index.html',
    'economia/estudos/equipe-economica-trabuco-2027-2036/index.html',
    'economia/estudos/ponte-empirica-fiscal-juros-2036/index.html',
    'economia/estudos/saidas-da-divida-sem-cortar-selic/index.html',
    'economia/estudos/responsabilidades-e-correlacoes-economia/index.html',
    'emendas/index.html',
    'emendas/bancada/index.html',
    'emendas/uf/sp/index.html',
    'congresso/index.html',
    'congresso/votacoes/index.html',
    'congresso/comissoes/index.html',
    'congresso/comissoes/camara-ccti/index.html',
    'congresso/comissoes/senado-cct/index.html',
    'congresso/votacoes/msc-112-2026/index.html',
    'meio_ambiente/escala-real/index.html',
    'meio_ambiente/mitos/agua-banho/index.html',
  ]) {
    if (fs.existsSync(path.join(DIST, ssgSample)) && !paginasCore.includes(ssgSample)) {
      paginasCore.push(ssgSample);
    }
  }
  const catalogPath = path.join(DIST, 'api', 'v1', 'catalog.json');
  if (fs.existsSync(catalogPath)) {
    try {
      const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      for (const px of (cat.pilares || []).filter((p) => p.autodescoberto)) {
        const pxDir = path.join(DIST, px.id);
        if (fs.existsSync(pxDir)) {
          const entries = fs.readdirSync(pxDir, { withFileTypes: true });
          const htmls = [];
          for (const e of entries) {
            if (e.isFile() && e.name.endsWith('.html')) {
              htmls.push(`${px.id}/${e.name}`);
            } else if (e.isDirectory() && !['video', 'audio', 'assets', 'propostas', 'mitos'].includes(e.name)) {
              if (fs.existsSync(path.join(pxDir, e.name, 'index.html'))) {
                htmls.push(`${px.id}/${e.name}/index.html`);
              }
            }
          }
          htmls.sort();
          for (const relExtra of htmls) {
            if (!paginasCore.includes(relExtra)) paginasCore.push(relExtra);
          }
        }
      }
    } catch {
      // ignora erro de leitura opcional do catálogo
    }
  }
  const relatoriosPaginas = paginasCore.map((rel) => {
    const html = fs.readFileSync(path.join(DIST, rel), 'utf8');
    return auditarPaginaHtml(rel, html);
  });

  const stylesCss = fs.readFileSync(path.join(DIST, 'styles.css'), 'utf8');
  const shellCss = fs.readFileSync(path.join(DIST, 'mbc-shell.css'), 'utf8');
  const shellJs = fs.readFileSync(path.join(DIST, 'mbc-shell.js'), 'utf8');
  const homeHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const tokens = extrairTokensCss(stylesCss);

  // Matriz de contraste WCAG 2.2 AA
  const paresContraste = [
    { par: 'Texto principal (--ink) sobre Fundo (--bg)', fg: tokens.ink || '#102029', bg: tokens.bg || '#f5f7f6', min: 4.5 },
    { par: 'Texto secundário (--ink-soft) sobre Cartão (--surface)', fg: tokens['ink-soft'] || '#334752', bg: tokens.surface || '#ffffff', min: 4.5 },
    { par: 'Texto auxiliar (--muted) sobre Cartão (--surface)', fg: tokens.muted || '#586c77', bg: tokens.surface || '#ffffff', min: 4.5 },
    { par: 'Texto branco (#ffffff) sobre Primário (--emerald)', fg: '#ffffff', bg: tokens.emerald || '#0b4f3a', min: 4.5 },
    { par: 'Texto branco (#ffffff) sobre Azul (--blue)', fg: '#ffffff', bg: tokens.blue || '#15538a', min: 4.5 },
  ].map((item) => {
    const ratio = calcularContrasteWcag(item.fg, item.bg);
    return { ...item, ratio, aprovado: ratio !== null && ratio >= item.min };
  });

  // Checagens globais de Design System, Ergonomia Mobile, A11y e Canais Sociais
  const checksGlobais = [];
  const achadosGlobais = [];
  const addGlobal = (id, ok, categoria, detalhe, prioridade = 'P1') => {
    checksGlobais.push({ id, ok, categoria, detalhe });
    if (!ok) achadosGlobais.push({ pagina: 'global (shell/css/home)', id, prioridade, categoria, detalhe });
  };

  addGlobal('focus_visible', /:focus-visible\b/.test(stylesCss) && /:focus-visible\b/.test(shellCss), 'WCAG 2.4.7', 'Estilos :focus-visible de alto contraste em styles.css e mbc-shell.css', 'P0');
  addGlobal('reduced_motion', /prefers-reduced-motion:\s*reduce/.test(stylesCss), 'WCAG 2.3.3', 'Suporte a prefers-reduced-motion em styles.css', 'P1');
  addGlobal('skip_link_shell', /mbc-skip-link/.test(shellJs) && /mbc-skip-link/.test(shellCss), 'WCAG 2.4.1', 'Skip-link acessível injetado pela barra global (mbc-shell)', 'P1');
  addGlobal(
    'mobile_nav_rail',
    /overflow-x:\s*auto/.test(shellCss) && /mbc-mobile-drawer/.test(shellJs) && /mbc-mobile-menu-btn/.test(shellJs),
    'Lei de Fitts / Mobile',
    'Navegação mobile em 2 faixas (100% largura) + menu gaveta completo sem cortar links',
    'P0'
  );
  addGlobal(
    'social_instagram_global',
    shellJs.includes(CANAIS_OFICIAIS.instagram) && homeHtml.includes(CANAIS_OFICIAIS.instagram),
    'Comunidade & Distribuição',
    'Link oficial do Instagram (@brasilconhece) presente na barra global e na Home',
    'P1'
  );
  addGlobal(
    'social_facebook_global',
    shellJs.includes(CANAIS_OFICIAIS.facebook) && homeHtml.includes(CANAIS_OFICIAIS.facebook),
    'Comunidade & Distribuição',
    'Link oficial do Facebook (Movimento Brasil Conhece) presente na barra global e na Home',
    'P1'
  );
  addGlobal(
    'email_institucional_home',
    homeHtml.includes(CANAIS_OFICIAIS.email),
    'Transparência & Contato',
    'E-mail institucional contato@brasilconhece.com.br visível no portal',
    'P2'
  );
  addGlobal(
    'icones_centralizados_svg',
    /\.social-badge-icon[\s\S]*?align-items:\s*center[\s\S]*?justify-content:\s*center/.test(stylesCss) &&
      /\.mbc-social-icon[\s\S]*?align-items:\s*center[\s\S]*?justify-content:\s*center/.test(shellCss),
    'UI Craft & Alinhamento',
    'Ícones SVG centralizados matematicamente via inline-flex (barra global + cards)',
    'P1'
  );
  const ecoCssPath = path.join(DIST, 'economia', 'styles.css');
  const ecoCss = fs.existsSync(ecoCssPath) ? fs.readFileSync(ecoCssPath, 'utf8') : '';
  const temStrongBlockEmProsa =
    /\.e11-fp-guide-item\s+strong\s*\{[^}]*display:\s*block/i.test(ecoCss) ||
    /\.e12-hero-kpi\s+strong\s*\{/i.test(ecoCss) ||
    /\.e12-elo-school-box\s+strong\s*\{/i.test(ecoCss);
  addGlobal(
    'css_strong_inline_seguro',
    !temStrongBlockEmProsa &&
      /\.e11-fp-guide-item\s+p\s+strong\s*\{[^}]*display:\s*inline/i.test(ecoCss) &&
      /\.e12-hero-kpi\s+p\s+strong\s*\{/i.test(ecoCss),
    'UI Craft & Tipografia',
    'Negritos inline em cards explicativos preservam fluxo contínuo (sem quebras órfãs ou fontes gigantes em prosa)',
    'P0'
  );
  addGlobal(
    'jornadas_rapidas_home',
    homeHtml.includes('journey-band') && homeHtml.includes('trust-sources-row'),
    'Lei de Hick & Onboarding',
    'Faixa de 3 jornadas rápidas (30s) e barra de fontes primárias na Home',
    'P1'
  );
  addGlobal(
    'contraste_wcag_aa',
    paresContraste.every((p) => p.aprovado),
    'WCAG 1.4.3',
    `${paresContraste.filter((p) => p.aprovado).length}/${paresContraste.length} pares de cor atingem contraste >= 4.5:1 (WCAG AA)`,
    'P0'
  );

  const todosChecks = [
    ...relatoriosPaginas.flatMap((p) => p.checks),
    ...checksGlobais,
  ];
  const aprovados = todosChecks.filter((c) => c.ok).length;
  const score = Math.round((aprovados / todosChecks.length) * 100);
  const todosAchados = [
    ...relatoriosPaginas.flatMap((p) => p.achados),
    ...achadosGlobais,
  ];

  return {
    gerado_em_utc: new Date().toISOString(),
    score_ux_ui: score,
    total_checks: todosChecks.length,
    checks_aprovados: aprovados,
    total_achados: todosAchados.length,
    canais_oficiais: CANAIS_OFICIAIS,
    contraste_wcag: paresContraste,
    paginas: relatoriosPaginas,
    checks_globais: checksGlobais,
    achados: todosAchados,
  };
}

async function gerarParecerIaOpcional(relatorio) {
  const endpoint = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;
  const deployment = process.env.AZURE_AI_DEPLOYMENT || 'gpt-4.1-mini';
  if (!endpoint || !apiKey) return null;

  const promptSistema = fs.existsSync(PROMPT_PATH) ? fs.readFileSync(PROMPT_PATH, 'utf8') : 'Você é um especialista UX/UI cívico.';
  const url = `${endpoint.replace(/\/+$/, '')}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2024-10-21`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
    body: JSON.stringify({
      temperature: 0.3,
      max_tokens: 900,
      messages: [
        { role: 'system', content: promptSistema },
        {
          role: 'user',
          content: `Analise este relatório determinístico de auditoria UX/UI do Portal Movimento Brasil Conhece e sugira 5 melhorias concretas e priorizadas (P0/P1/P2) para a próxima iteração, em português claro e objetivo:\n\n${JSON.stringify({
            score_ux_ui: relatorio.score_ux_ui,
            achados: relatorio.achados,
            contraste_wcag: relatorio.contraste_wcag,
          }, null, 2)}`,
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}

function renderizarMarkdown(relatorio, parecerIa = null) {
  const linhas = [
    '# Relatório de Auditoria UX/UI & Acessibilidade — Portal MBC',
    '',
    `- **Gerado em (UTC):** \`${relatorio.gerado_em_utc}\``,
    `- **Score UX/UI Determinístico:** **${relatorio.score_ux_ui}/100** (${relatorio.checks_aprovados}/${relatorio.total_checks} critérios aprovados)`,
    `- **Achados abertos:** ${relatorio.total_achados}`,
    '',
    '## 1. Matriz de Contraste WCAG 2.2 AA',
    '',
    '| Par de Cores | Foreground | Background | Razão | Mínimo AA | Status |',
    '|---|---|---|---:|---:|---|',
    ...relatorio.contraste_wcag.map(
      (c) => `| ${c.par} | \`${c.fg}\` | \`${c.bg}\` | **${c.ratio}:1** | ${c.min}:1 | ${c.aprovado ? '✅ Aprovado' : '❌ Ajustar'} |`
    ),
    '',
    '## 2. Checagens Globais (Design System, Mobile, A11y e Redes Sociais)',
    '',
    ...relatorio.checks_globais.map((c) => `- ${c.ok ? '✅' : '❌'} **[${c.categoria}]** ${c.detalhe}`),
    '',
    '## 3. Resumo por Página Core',
    '',
    ...relatorio.paginas.map((p) => {
      const okCount = p.checks.filter((c) => c.ok).length;
      return `- **\`${p.pagina}\`**: ${okCount}/${p.checks.length} critérios aprovados${p.achados.length ? ` (${p.achados.length} pendência(s))` : ' ✅'}`;
    }),
    '',
    '## 4. Achados Priorizados',
    '',
  ];

  if (relatorio.achados.length === 0) {
    linhas.push('✅ Nenhum achado crítico ou moderado aberto nesta rodada determinística.');
  } else {
    for (const a of relatorio.achados) {
      linhas.push(`- **[${a.prioridade}]** \`${a.pagina}\` — *${a.categoria}*: ${a.detalhe}`);
    }
  }

  linhas.push(
    '',
    '## 5. Próximas Evoluções Recomendadas (Backlog UX/UI — Metodologias Nielsen + WCAG + Leis de UX)',
    '',
    '1. **[P1 · Descoberta & Confiança]** Adicionar selo visual de *"Última atualização oficial"* no topo dos módulos e botão de prévia do Carrossel 4 Slides em cada artigo diário.',
    '2. **[P1 · Lei de Hick & Onboarding]** Criar um bloco de 3 jornadas rápidas na Home (*"Descubra sua cidade"*, *"Entenda os juros"*, *"Veja como seu deputado votou"*) reduzindo o tempo até o primeiro insight para < 15s.',
    '3. **[P2 · Personalização & Conforto Visual]** Implementar alternância opcional de **Modo Escuro / Alto Contraste** respeitando `prefers-color-scheme` sem quebrar os gráficos SVG.',
    '4. **[P2 · Engajamento Cívico]** Integrar compartilhamento nativo (`Web Share API` no mobile) nos Artigos e Boletins apontando direto para o link canônico + convite para seguir `@brasilconhece`.'
  );

  if (parecerIa) {
    linhas.push('', '## 6. Parecer Qualitativo do Agente UX/UI (Azure AI Foundry)', '', parecerIa);
  }

  linhas.push('');
  return linhas.join('\n');
}

async function main() {
  const comIa = process.argv.includes('--com-ia');
  const relatorio = auditarPortalUxUi();
  const parecerIa = comIa ? await gerarParecerIaOpcional(relatorio) : null;

  fs.writeFileSync(OUT_JSON, JSON.stringify({ ...relatorio, parecer_ia: parecerIa }, null, 2), 'utf8');
  fs.writeFileSync(OUT_MD, renderizarMarkdown(relatorio, parecerIa), 'utf8');

  console.log(
    JSON.stringify(
      {
        status: relatorio.score_ux_ui >= 90 ? 'aprovado' : 'atencao',
        score_ux_ui: relatorio.score_ux_ui,
        checks_aprovados: `${relatorio.checks_aprovados}/${relatorio.total_checks}`,
        total_achados: relatorio.total_achados,
        relatorio_md: OUT_MD,
      },
      null,
      2
    )
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error('ERRO na auditoria UX/UI:', err.message);
    process.exit(1);
  });
}
