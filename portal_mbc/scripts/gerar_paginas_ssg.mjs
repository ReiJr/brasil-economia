/**
 * Gerador SSG (Static Site Generation) — Fase 1 do Portal Movimento Brasil Conhece (MBC)
 *
 * Gera páginas HTML estáticas individuais, leves, acessíveis (WCAG 2.2 AA) e otimizadas
 * para SEO (Google) e GEO/IA (Gemini, ChatGPT, Claude, Perplexity) cobrindo TODOS os 4 pilares:
 *   1. Economia: 8 páginas de estudos (/economia/estudos/<slug>/index.html)
 *   2. Emendas: 27 UFs (/emendas/uf/<uf>/index.html) + Top 50 Municípios (/emendas/cidades/<uf>-<slug>/index.html)
 *   3. Congresso: Proposições & Votações (/congresso/votacoes/<slug>/index.html) + Top 60 Parlamentares (/congresso/parlamentares/<slug>/index.html)
 *   4. Meio Ambiente: 8 Mitos & Verdades com ClaimReview (/meio_ambiente/mitos/<slug>/index.html)
 *   5. Diretório Geral (/diretorio/index.html) conectando todas as URLs em 1 salto para crawlers e cidadãos.
 *
 * Zero dependências externas (Node.js 24 nativo).
 */
import fs from 'node:fs';
import path from 'node:path';

const SITE_BASE = 'https://brasilconhece.com.br';

const NOMES_UF = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia',
  CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso',
  PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná',
  RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima',
  RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo',
  TO: 'Tocantins',
};

export function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

const MAPA_AREAS_CANON = {
  saude: 'Saúde',
  educacao: 'Educação',
  'seguranca publica': 'Segurança Pública',
  'assistencia social': 'Assistência Social',
  'transferencia especial': 'Transferência Especial',
  urbanismo: 'Urbanismo',
  agricultura: 'Agricultura',
  'encargos especiais': 'Encargos Especiais',
  'comercio e servicos': 'Comércio e Serviços',
  'desporto e lazer': 'Desporto e Lazer',
  transporte: 'Transporte',
  'direitos da cidadania': 'Direitos da Cidadania',
  'ciencia e tecnologia': 'Ciência e Tecnologia',
  'defesa nacional': 'Defesa Nacional',
  'organizacao agraria': 'Organização Agrária',
  cultura: 'Cultura',
  saneamento: 'Saneamento',
  'gestao ambiental': 'Gestão Ambiental',
  habitacao: 'Habitação',
  comunicacoes: 'Comunicações',
  trabalho: 'Trabalho',
  industria: 'Indústria',
  energia: 'Energia',
  'area nao detalhada': 'Área Não Detalhada',
  administracao: 'Administração',
  'previdencia social': 'Previdência Social',
  'essencial a justica': 'Essencial à Justiça',
  'relacoes exteriores': 'Relações Exteriores',
};

export function normalizarAreaEmenda(raw) {
  const s = String(raw || 'Transferência Especial').trim();
  const first = s.split(',')[0].split('/')[0].trim().replace(/^\d+\s*-\s*/, '').trim();
  if (!first) return 'Outras Áreas';
  const key = first
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return MAPA_AREAS_CANON[key] || first.charAt(0).toUpperCase() + first.slice(1);
}

export const MODALIDADES_EMENDA_SSG = {
  pix: {
    slug: 'pix',
    rotulo: 'Pix · RP6',
    nome: 'Transferência Especial ("Emenda Pix")',
    explicacao: 'Repasse individual direto à conta exclusiva do município ou estado, sem convênio prévio, exigindo plano de ação e rastreabilidade bancária (ADPF 854/STF e LC 210/2024).',
  },
  finalidade: {
    slug: 'finalidade',
    rotulo: 'Finalidade · RP6',
    nome: 'Emenda Individual — Finalidade Definida',
    explicacao: 'Emenda individual vinculada a obra, projeto, convênio ou ação específica pré-aprovada em ministério, com prestação de contas dedicada.',
  },
  bancada: {
    slug: 'bancada',
    rotulo: 'Bancada · RP7',
    nome: 'Emenda de Bancada Estadual (RP7)',
    explicacao: 'Emenda coletiva escolhida em consenso pelos deputados e senadores de cada estado para projetos estruturantes; pela Constituição (Art. 166-A), não pode tramitar como Emenda Pix.',
  },
  saude: {
    slug: 'saude',
    rotulo: 'Saúde · SUS',
    nome: 'Fundo a Fundo — Saúde (SUS)',
    explicacao: 'Recurso transferido diretamente do Fundo Nacional de Saúde ao Fundo Municipal ou Estadual de Saúde para custeio e investimento em ações e serviços do SUS.',
  },
  comissao: {
    slug: 'comissao',
    rotulo: 'Comissão · RP8',
    nome: 'Emenda de Comissão (RP8)',
    explicacao: 'Emenda coletiva proposta por comissão temática permanente da Câmara dos Deputados ou do Senado Federal.',
  },
};

function obterSlugModalidadeSsg(em) {
  if (!em) return 'finalidade';
  if (em.tipo_emenda_slug && MODALIDADES_EMENDA_SSG[em.tipo_emenda_slug]) return em.tipo_emenda_slug;
  const t = String(em.tipo_emenda || '').toLowerCase();
  if (t.includes('bancada') || t.includes('rp7')) return 'bancada';
  if (t.includes('comiss') || t.includes('rp8')) return 'comissao';
  if (t.includes('fundo a fundo') || (t.includes('saúde') && !t.includes('finalidade') && !t.includes('especial'))) return 'saude';
  if (t.includes('finalidade definida')) return 'finalidade';
  if (t.includes('especia') || t.includes('pix')) return 'pix';
  return 'finalidade';
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtPtTexto(str) {
  return String(str || '').replace(/(\d+)\.(\d+)(%|\s*(?:bilh|milh|p\.p\.|km))/gi, '$1,$2$3');
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function fmtMoeda(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
  if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`;
  if (n >= 1e3) return `R$ ${(n / 1e3).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`;
  return `R$ ${Math.round(n).toLocaleString('pt-BR')}`;
}

function fmtValorInd(ind) {
  if (!ind) return '—';
  const val = Number(ind.valor);
  const u = String(ind.unidade || '');
  if (u.includes('R$ bilhões')) return `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
  if (u.includes('km²')) return `${val.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} km²`;
  if (u.startsWith('%')) {
    const dec = Number.isInteger(val) ? 0 : 1;
    return `${val.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
  }
  return `${val.toLocaleString('pt-BR')} ${u}`;
}

function gravarHtml(distDir, relFile, html) {
  const full = path.join(distDir, relFile);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html, 'utf8');
}

function renderLayoutSsg({
  titulo,
  descricao,
  urlRel,
  depth,
  moduloId,
  eyebrow,
  h1,
  lead,
  breadcrumbs,
  kpis = [],
  ctaPrimary = null,
  ctaSecondary = null,
  bodyHtml = '',
  jsonLdNodes = [],
  ogImage = null,
  dataIso,
}) {
  const rootPrefix = '../'.repeat(depth);
  const dirUrl = urlRel.replace(/\/index\.html$/, '/');
  const urlCanon = `${SITE_BASE}/${dirUrl}`;

  const bcItems = [
    { name: 'Início', url: `${SITE_BASE}/` },
    ...breadcrumbs.map((b) => ({ name: b.name, url: b.url.startsWith('http') ? b.url : `${SITE_BASE}/${b.url}` })),
    { name: h1, url: urlCanon },
  ];

  const graph = [
    ...jsonLdNodes,
    {
      '@type': 'BreadcrumbList',
      itemListElement: bcItems.map((it, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: it.name,
        item: it.url,
      })),
    },
  ];

  const kpisHtml = kpis.length
    ? `<div class="ssg-kpi-grid" aria-label="Números oficiais em destaque">
        ${kpis
          .map(
            (k) => `
          <div class="ssg-kpi-card${k.tone ? ` is-${k.tone}` : ''}">
            <strong>${escHtml(k.valor)}</strong>
            <span class="ssg-kpi-lbl">${escHtml(k.rotulo)}</span>
            ${k.sub ? `<small>${escHtml(k.sub)}</small>` : ''}
          </div>`
          )
          .join('')}
      </div>`
    : '';

  const ctasHtml =
    ctaPrimary || ctaSecondary
      ? `<div class="ssg-hero-actions">
          ${ctaPrimary ? `<a class="btn btn-primary" href="${escHtml(ctaPrimary.href)}">${escHtml(ctaPrimary.label)}</a>` : ''}
          ${ctaSecondary ? `<a class="btn ssg-btn-ghost" href="${escHtml(ctaSecondary.href)}">${escHtml(ctaSecondary.label)}</a>` : ''}
        </div>`
      : '';

  const bcHtml = breadcrumbs
    .map((b) => `<a href="${escHtml(rootPrefix + b.href)}">${escHtml(b.name)}</a> <span aria-hidden="true">›</span> `)
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#0b4f3a" />
  <title>${escHtml(titulo)} — Movimento Brasil Conhece (MBC)</title>
  <meta name="description" content="${escHtml(descricao.slice(0, 160))}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <link rel="canonical" href="${escHtml(urlCanon)}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="Movimento Brasil Conhece (MBC)" />
  <meta property="og:title" content="${escHtml(titulo)}" />
  <meta property="og:description" content="${escHtml(descricao.slice(0, 200))}" />
  <meta property="og:url" content="${escHtml(urlCanon)}" />${ogImage ? `\n  <meta property="og:image" content="${escHtml(ogImage)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(titulo)}" />
  <meta name="twitter:description" content="${escHtml(descricao.slice(0, 200))}" />${ogImage ? `\n  <meta name="twitter:image" content="${escHtml(ogImage)}" />` : ''}
  <link rel="icon" type="image/svg+xml" href="${rootPrefix}assets/icon.svg" />
  <link rel="manifest" href="${rootPrefix}manifest.webmanifest" />
  <link rel="stylesheet" href="${rootPrefix}styles.css" />
  <link rel="stylesheet" href="${rootPrefix}mbc-design-system.css" />
  <link rel="stylesheet" href="${rootPrefix}mbc-shell.css" />
  <style>
    .ssg-hero{background:radial-gradient(circle at 86% 16%,rgba(229,169,40,.2),transparent 44%),linear-gradient(135deg,#073829 0%,#0b4f3a 58%,#0d3a4b 100%);color:#fff;padding:30px 0 34px;border-bottom:3px solid #e5a928}
    .ssg-bc{font-size:.82rem;color:#cfe8dc;margin-bottom:10px}
    .ssg-bc a{color:#f3faf7;text-decoration:none}
    .ssg-bc a:hover{text-decoration:underline}
    .ssg-eyebrow{display:inline-flex;align-items:center;gap:8px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);font-size:.78rem;font-weight:700;color:#eaf7f1;margin-bottom:10px}
    .ssg-hero h1{font-family:Georgia,Cambria,"Times New Roman",serif;font-size:clamp(1.5rem,2.8vw,2.2rem);line-height:1.18;margin:0 0 10px;max-width:34ch}
    .ssg-lead{color:#e0f2ea;max-width:74ch;margin:0;font-size:.98rem;line-height:1.56}
    .ssg-hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
    .ssg-btn-ghost{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.32);color:#fff}
    .ssg-btn-ghost:hover{background:rgba(255,255,255,.22);color:#fff}
    .ssg-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:20px}
    .ssg-kpi-card{background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:13px 15px}
    .ssg-kpi-card strong{display:block;font-size:1.38rem;line-height:1.15;color:#fff;font-variant-numeric:tabular-nums}
    .ssg-kpi-lbl{display:block;font-size:.8rem;font-weight:600;color:#f3faf7;margin-top:4px}
    .ssg-kpi-card small{display:block;font-size:.74rem;color:#cfe8dc;margin-top:2px;line-height:1.32}
    .ssg-main{padding:26px 0 54px}
    .ssg-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px}
    .ssg-grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
    .ssg-card{background:#fff;border:1px solid #dce4df;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(16,32,41,.05);margin-bottom:16px}
    .ssg-card h2{font-family:Georgia,Cambria,"Times New Roman",serif;font-size:1.22rem;margin:0 0 10px;color:#102029}
    .ssg-card h3{font-size:.98rem;margin:0 0 6px;color:#102029}
    .ssg-card p{margin:0 0 10px;color:#334752;line-height:1.6}
    .ssg-card p:last-child{margin-bottom:0}
    .ssg-list{margin:0;padding-left:19px;color:#334752;line-height:1.6}
    .ssg-list li{margin-bottom:6px}
    .ssg-table-wrap{overflow-x:auto}
    .ssg-table{width:100%;border-collapse:collapse;font-size:.89rem}
    .ssg-table th,.ssg-table td{padding:9px 11px;border-bottom:1px solid #e3ebe6;text-align:left}
    .ssg-table th{background:#eef3f0;color:#102029;font-weight:700}
    .ssg-table td.num,.ssg-table th.num{text-align:right;font-variant-numeric:tabular-nums}
    .ssg-note{background:#fbf9f3;border:1px solid #e7dec8;border-left:4px solid #e5a928;border-radius:10px;padding:12px 15px;font-size:.86rem;color:#334752;margin-bottom:16px}
    .ssg-pill-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .ssg-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:.78rem;font-weight:700;background:#eef3f0;color:#102029;text-decoration:none}
    .ssg-pill:hover{background:#dceae3}
    .ssg-pill.is-emerald{background:#e4f3ec;color:#0b4f3a}
    .ssg-pill.is-amber{background:#fdf4df;color:#8c5a04}
    .ssg-pill.is-red{background:#fde8e6;color:#a31f16}
    .ssg-pill.is-blue{background:#e8f1fa;color:#15538a}
    .ssg-bar{display:flex;height:14px;border-radius:999px;overflow:hidden;background:#e6ece9;margin:10px 0 8px}
    .ssg-bar-sim{background:#12805c}
    .ssg-bar-nao{background:#c83e3b}
    .ssg-bar-out{background:#94a3b8}
    .ssg-dir-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
    .ssg-dir-link{display:block;padding:10px 12px;border:1px solid #dce4df;border-radius:10px;background:#fafcfb;text-decoration:none;color:#102029;transition:border-color .14s ease,background .14s ease}
    .ssg-dir-link:hover{border-color:#0b4f3a;background:#eef6f2}
    .ssg-dir-link strong{display:block;font-size:.9rem;line-height:1.3}
    .ssg-dir-link span{display:block;font-size:.77rem;color:#586c77;margin-top:2px}
    .ssg-footer-meta{margin-top:18px;font-size:.8rem;color:#586c77}
  </style>
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>
<body>
  <header class="ssg-hero">
    <div class="container">
      <nav class="ssg-bc" aria-label="Navegação estrutural">
        <a href="${rootPrefix}index.html">Início</a> <span aria-hidden="true">›</span> ${bcHtml}<span aria-current="page">${escHtml(h1)}</span>
      </nav>
      <div class="ssg-eyebrow">${escHtml(eyebrow)}</div>
      <h1>${escHtml(h1)}</h1>
      <p class="ssg-lead">${escHtml(lead)}</p>
      ${ctasHtml}
      ${kpisHtml}
    </div>
  </header>

  <main class="ssg-main" id="conteudo-principal">
    <div class="container">
      ${bodyHtml}
      <p class="ssg-footer-meta">Atualizado em ${escHtml(dataIso)} · <a href="${rootPrefix}diretorio/index.html">Ver diretório completo de páginas do Portal MBC</a> · <a href="${rootPrefix}quem-somos/index.html">Quem Somos</a></p>
    </div>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <div>
        <strong>Movimento Brasil Conhece (MBC)</strong> · Portal cívico aberto, apartidário e auditável.
        <p style="margin:4px 0 0;font-size:.82rem;color:#586c77">Código aberto (MIT) · Conteúdo CC BY 4.0 · Zero rastreadores · Zero CDNs externos.</p>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.86rem;font-weight:600">
        <a href="${rootPrefix}index.html">Início</a>
        <a href="${rootPrefix}economia/index.html">Economia</a>
        <a href="${rootPrefix}emendas/index.html">Emendas</a>
        <a href="${rootPrefix}congresso/index.html">Congresso</a>
        <a href="${rootPrefix}meio_ambiente/index.html">Meio Ambiente</a>
        <a href="${rootPrefix}pl_participativa/index.html">Propor Lei</a>
        <a href="${rootPrefix}diretorio/index.html">Diretório Completo</a>
      </div>
    </div>
  </footer>

  <script src="${rootPrefix}mbc-nav-manifest.js"></script>
  <script src="${rootPrefix}mbc-shell.js" data-mbc-module="${escHtml(moduloId)}" data-mbc-root="${rootPrefix}"></script>
</body>
</html>`;
}

// ============================================================================
// 1. ECONOMIA — 8 PÁGINAS DE ESTUDOS (/economia/estudos/<slug>/index.html)
// ============================================================================
function gerarPaginasEconomia({ distDir, sim, dataIso }) {
  const k = sim.data?.aba1?.kpis || {};
  const estudosDef = [
    {
      slug: 'brasil-em-numeros-5-nos',
      titulo: 'O Brasil em Números (1989–2026*): Os 5 Nós da Economia',
      eyebrow: 'Pilar 1 · Economia Brasileira · Diagnóstico 1989–2026*',
      lead: 'Por que o Brasil cresce devagar há 35 anos mesmo com desemprego no menor nível histórico (5,1%)? Veja os 5 nós estruturais em séries oficiais do IBGE, BCB e Tesouro Nacional.',
      tabLink: '../../brasil-em-numeros/index.html',
      ctaLabel: 'Abrir Gráficos Interativos no Módulo Economia →',
      kpis: [
        { valor: '+1,31% a.a.', rotulo: 'PIB per capita (1990–2024)', sub: 'PTF recuou para 76,0 (1990=100)' },
        { valor: `${k.juro_real_2026_out_pct ?? '9,18'}%`, rotulo: 'Juro Real Oficial (2026*)', sub: 'Conta de juros: 8,99% do PIB' },
        { valor: `${k.dbgg_2026_out_pct ?? '83,7'}% PIB`, rotulo: 'Dívida Bruta (DBGG)', sub: 'Primário quase zerado (-0,27%)' },
        { valor: '0,55% PIB', rotulo: 'Obras Federais (GND 4)', sub: 'Metade do nível de 2010 (1,15%)' },
      ],
      ortodoxa: 'Destaca que a rigidez das despesas obrigatórias (91% do orçamento), a baixa poupança e a queda de produtividade mantêm o juro neutro alto e travam o investimento privado.',
      heterodoxa: 'Aponta que juros reais próximos de 9% alimentam a própria conta da dívida (8,99% do PIB) e que décadas de cortes em obras públicas (GND 4) enfraqueceram a indústria e o crescimento.',
      fontes: 'IBGE Contas Nacionais & PNAD Contínua, BCB SGS (433, 4390, 5760, 13762), Tesouro Nacional (RTN), Penn World Table 11.0.',
    },
    {
      slug: 'simulador-2027-2036',
      titulo: 'Simulador Macroeconômico 2027–2036 (v6.2 · 9 Cenários)',
      eyebrow: 'Pilar 1 · Economia Brasileira · Simulador Interativo v6.2',
      lead: 'Compare 9 caminhos econômicos para o Brasil de 2027 a 2036 sob duas escolas rivais lado a lado (Ortodoxa NK vs. Heterodoxa SFC) e descubra seu perfil econômico em 30 segundos.',
      tabLink: '../../simulador/index.html',
      ctaLabel: 'Abrir Projeções 2027–2036 + Âncora Empírica →',
      kpis: [
        { valor: '9 cenários', rotulo: '6 Clássicos + 3 Equipe 2027', sub: 'Motor dual v6.2 com simetria plena' },
        { valor: '+10,3% a +13,5%', rotulo: 'PIB no Pacto Híbrido (6)', sub: 'Desliga gatilho EC 143 em 2032' },
        { valor: '1.000 sorteios', rotulo: 'Análise Monte Carlo', sub: 'Intervalos P5–P95 no Modo Técnico' },
        { valor: '0,51% PIB', rotulo: 'Piso Histórico de Custeio', sub: 'Monitorado pelo Termômetro da Máquina' },
      ],
      ortodoxa: 'Credibilidade fiscal e controle de renúncias derrubam o prêmio de risco e o juro neutro, abrindo espaço para a Reforma Tributária e o setor privado puxarem o PIB.',
      heterodoxa: 'Obras estruturantes (GND 4) e queda do spread bancário puxam investimento privado complementar (crowding-in), preservam serviços e evitam estagnação sob austeridade.',
      fontes: 'Motor semi-estrutural aberto Brasil Economia v6.2 calibrado ao baseline oficial de out/2026 (BCB, IBGE, RTN).',
    },
    {
      slug: 'ponte-empirica-fiscal-juros-2036',
      titulo: 'Estudo 10 — Ponte Empírica (Fiscal vs. Juros) × Projeções 2027–2036',
      eyebrow: 'Pilar 1 · Estudo 10 · 5.000 Sorteios Empíricos (1999–2026)',
      lead: 'Quando as projeções Ortodoxas e Heterodoxas divergem sobre 2036, o que dizem 27 anos de dados reais do Brasil? Construímos uma Âncora Empírica com bandas [P10–P90] e decomposição Fato vs. Premissa para os 9 planos.',
      tabLink: '../../simulador/index.html?page=debate',
      ctaLabel: 'Abrir Mapa Fato vs. Premissa & Dumbbell (9 Cenários) →',
      kpis: [
        { valor: '5.000 sorteios', rotulo: 'Âncora Empírica (Estudo 05 + 10)', sub: 'Banda [P10–P90] calibrada a 1999–2026' },
        { valor: '+11,4% / +8,3%', rotulo: 'PIB 2036: Pacto Híbrido / Plural', sub: 'Vencem a Inércia em 100% dos sorteios' },
        { valor: '37% / 70,2%', rotulo: 'Risco de DBGG ≥ 100% em 2036', sub: 'Trade-off explícito em P6 e L3' },
        { valor: '9 cenários', rotulo: 'Aderência Histórica (0–100)', sub: 'SFC vs. NK auditados com Shapley' },
      ],
      ortodoxa: 'A Agenda Ortodoxa pura (L1) projeta juro real em 2,3% assumindo evaporação do Resíduo Brasil (aderência histórica 43,5/100) — plausível apenas sob quebra inédita de regime fiscal e monetário (Crítica de Lucas).',
      heterodoxa: 'No Impulso Desenvolvimentista (P5), a escola Heterodoxa projeta ganho alto de PIB subestimando prêmio emergente em pleno emprego (5,1%); já em L1, subestima resposta da PTF (aderência 61,1/100).',
      fontes: 'Estudo 10 (resultados_estudo10.json · 5.000 sorteios Monte Carlo + Shapley) integrado ao Estudo 05 (BCB SGS, Tesouro RTN, IBGE, BIS, FMI).',
    },
    {
      slug: 'saidas-da-divida-sem-cortar-selic',
      titulo: 'Estudo 11 — Saídas da Dívida/PIB sem Cortar a Selic no Grito',
      eyebrow: 'Pilar 1 · Estudo 11 · 114 Regressões + 300 mil Simulações + Vídeo 2m25s',
      lead: 'Com dívida bruta em 83,7% do PIB e juros americanos altos (4,75%), dá para conter a dívida sem cortar a Selic no grito? Auditamos 9 saídas reais, 18 episódios em 4 rotas históricas e o balanço Brasil 2026 sem viés.',
      tabLink: '../../saidas-divida/index.html',
      ctaLabel: 'Abrir Estudo 11 (Vídeo 16:9/9:16 + 9 Hipóteses) →',
      kpis: [
        { valor: '9 hipóteses', rotulo: 'Auditadas sem viés', sub: 'Estruturais, Fiscais e Atalhos que falham' },
        { valor: '114 regressões', rotulo: 'Risco Fiscal nos Dados Reais', sub: 'Curta = EUA (+2,11) · Longa/Câmbio = Fiscal' },
        { valor: '-26,2 p.p.', rotulo: 'Rota B Emergentes (1995–25)', sub: 'PIB 5,4% + Investimento 24,1% + Juro real +0,72%' },
        { valor: '300.000 MC', rotulo: '3 Lentes Sem Viés', sub: 'Dados Reais · Estrutural · Ortodoxa (2036)' },
      ],
      ortodoxa: 'Confirma que o risco fiscal cobra preço real no título longo de 10 anos (+0,23 p.p.), no risco-país e no câmbio de emergentes (-2,0%), exigindo previsibilidade primária e troca gradual de LFTs por prefixados.',
      heterodoxa: 'Comprova em 18 episódios internacionais que nenhum grande país reduziu dívida/PIB apenas cortando gasto sem crescer: investimento (FBKF), indústria, crédito e redução do Resíduo Brasil são indispensáveis.',
      fontes: 'Estudo 11 (Brasil mensal OLS-HAC 2003–2026, Painel 16 países TWFE, Balanço Tesouro/BCB 2026, 18 episódios FMI/WDI, 300 mil sorteios Monte Carlo).',
    },
    {
      slug: 'responsabilidades-e-correlacoes-economia',
      titulo: 'Estudo 12 — Quem Decide a Economia Brasileira & Correlações dos 11 Estudos',
      eyebrow: 'Pilar 1 · Estudo 12 · Mapa Constitucional (CF/88) + 12 Elos + 6 Atores',
      lead: 'Quem decide a Selic, a meta de inflação, o orçamento, os tributos e as reformas por lei? Conectamos os 11 estudos econômicos em uma teia empírica (1996–2025) e mapeamos o papel de cada um dos 6 atores institucionais.',
      tabLink: '../../responsabilidades-acoes/index.html',
      ctaLabel: 'Abrir Mapa de Responsabilidades & Correlações →',
      kpis: [
        { valor: '6 atores', rotulo: 'Mapa Constitucional (CF/88)', sub: 'BCB, Executivo, Congresso, CMN, Judiciário/TCU e Externo' },
        { valor: '0 saídas', rotulo: 'De um único poder isolado', sub: 'Toda reforma viável exige coordenação de 3 a 6 atores' },
        { valor: '12 elos', rotulo: 'Teia Empírica (1989–2026*)', sub: 'Conecta os 11 estudos e matriz 10×10 (45 pares)' },
        { valor: '8 marcos', rotulo: 'Série Histórica Institucional', sub: 'Do Plano Real à LC 179, LC 200 e EC 143/2026' },
      ],
      ortodoxa: 'Destaca que a separação entre Banco Central autônomo (LC 179), CMN e regras fiscais aprovadas pelo Congresso protege a estabilidade da moeda e exige previsibilidade fiscal para destravar crédito e investimento privado.',
      heterodoxa: 'Ressalta que cobrar apenas o Executivo ou apenas o BCB ignora o peso decisivo do Congresso (renúncias e orçamento), do Judiciário/TCU e dos juros externos dos EUA — exigindo coordenação entre política fiscal, monetária e produtiva.',
      fontes: 'Estudo 12 (CF/88, LC 101, LC 179, Lei 14.185, LC 200, EC 132, EC 143/2026; matriz empírica 1996–2025 sobre IBGE, BCB, Tesouro RTN, FGV IBRE, FMI, PWT 11.0 e FRED).',
    },
    {
      slug: 'superavit-deficit-vs-juros',
      titulo: 'Estudo 05 — Superávit/Déficit vs. Juros e o Resíduo Brasil',
      eyebrow: 'Pilar 1 · Estudo 05 · 16 Países (1995–2025)',
      lead: 'Se o governo fizer superávit, os juros caem automaticamente? Testamos essa hipótese em 27 anos do Brasil e em 16 economias avançadas e emergentes.',
      tabLink: '../../fiscal-vs-juros/index.html',
      ctaLabel: 'Explorar Gráficos de Fiscal vs. Juros →',
      kpis: [
        { valor: '+5,66% a.a.', rotulo: 'Juro Real Médio Brasil (2000–24)', sub: 'Contra +0,84% nos 15 países pares' },
        { valor: '+3,3 a +4,1 p.p.', rotulo: 'Resíduo Brasil nos Juros', sub: 'Excesso não explicado só por fiscal/DBGG' },
        { valor: '15 anos', rotulo: 'Era de Superávit (1999–2013)', sub: 'Média +2,91% PIB com juro real de 9,03%' },
        { valor: '+0,55 p.p.', rotulo: 'Efeito Bumerangue na Conta de Juros', sub: 'A cada +1 p.p. no juro real ex-ante' },
      ],
      ortodoxa: 'Lembra que países com dívida mais estável, poupança doméstica maior e instituições previsíveis pagam juros estruturalmente menores, e que déficits persistentes pioram o prêmio de risco.',
      heterodoxa: 'Ressalta que 80% a 91% do excesso de juro brasileiro vem de fatores institucionais/monetários (LFTs, spread, indexação) e que o juro alto retroalimenta a própria dívida.',
      fontes: 'BIS Policy Rates, FMI WEO/Fiscal Monitor, BCB SGS (5793, 5760, 13762), Tesouro RTN, Focus/Swap 360d.',
    },
    {
      slug: 'produtividade-poupanca-salario-minimo',
      titulo: 'Estudo 06 — Produtividade (PTF), Poupança e Salário Mínimo',
      eyebrow: 'Pilar 1 · Estudo 06 · 11 Países & 5 Regras de SM',
      lead: 'Como a eficiência da economia limita a renda média, de onde vem a poupança nacional e o impacto fiscal e social de 5 regras de reajuste do Salário Mínimo até 2036.',
      tabLink: '../../index.html?tab=tab-estudo06',
      ctaLabel: 'Abrir Estudo de Produtividade & Salário Mínimo →',
      kpis: [
        { valor: '76,0', rotulo: 'PTF do Brasil (1990=100)', sub: 'Recuo de -24% em mais de 3 décadas' },
        { valor: '16,68% PIB', rotulo: 'Taxa de Investimento (FBKF)', sub: 'Quase metade de Coreia (31,9%) e China (37,8%)' },
        { valor: '5 regras', rotulo: 'Simulador de Salário Mínimo', sub: 'Impacto no INSS, BPC e renda da base' },
        { valor: '11 países', rotulo: 'Comparativo Internacional', sub: 'Penn World Table 11.0 & Banco Mundial' },
      ],
      ortodoxa: 'Aponta que o ganho real sustentável de salários exige produtividade (PTF), educação básica, simplificação tributária e regras fiscais que não comprimam investimentos.',
      heterodoxa: 'Mostra que o Salário Mínimo é pilar central de redução da pobreza e demanda interna, defendendo combiná-lo com reindustrialização e tributação progressiva.',
      fontes: 'Penn World Table 11.0, World Bank WDI, IBGE Contas Nacionais e PNAD, Tesouro Nacional / IFI.',
    },
    {
      slug: 'banco-central-1989-2026',
      titulo: 'Estudo 07 — Banco Central do Brasil (1989–2026): 8 Gestões e 4 Modelos',
      eyebrow: 'Pilar 1 · Estudo 07 · Política Monetária',
      lead: 'Do fim da hiperinflação à autonomia formal: scorecard das 8 gestões do Banco Central, Regra de Taylor estimada e simulação de 4 modelos monetários até 2036.',
      tabLink: '../../index.html?tab=tab-bc',
      ctaLabel: 'Explorar Estudo do Banco Central →',
      kpis: [
        { valor: '8 gestões', rotulo: 'Scorecard Histórico (1989–2026)', sub: 'Inflação, Selic, Juro Real e PIB' },
        { valor: '3,0% a.a.', rotulo: 'Centro da Meta de Inflação', sub: 'IPCA 2026* em 4,63% (12m)' },
        { valor: '4 modelos', rotulo: 'Simulação Monetária 2027–2036', sub: 'Do ortodoxo rígido ao desenvolvimentista' },
        { valor: '20,88 p.p.', rotulo: 'Spread Bancário Médio', sub: 'Um dos maiores entraves ao crédito' },
      ],
      ortodoxa: 'Defende autonomia do BCB e firmeza no Princípio de Taylor para ancorar expectativas de inflação — mostrando que violá-lo pode disparar IPCA e corroer a renda dos mais pobres.',
      heterodoxa: 'Questiona se a meta de 3,0% é apertada demais para uma economia emergente sujeita a choques de alimentos e energia, defendendo mandato dual com emprego e coordenação fiscal.',
      fontes: 'BCB SGS (Selic, IPCA, Focus, Spread), Relatórios de Inflação, IBGE SIDRA.',
    },
    {
      slug: 'brasil-vs-mundo-pos-austeridade',
      titulo: 'Estudo 03 — Brasil vs. Mundo: 14 Episódios de Pós-Austeridade (1985–2025)',
      eyebrow: 'Pilar 1 · Estudo 03 · Evidência Empírica Global',
      lead: 'O que aconteceu em 14 grandes ajustes fiscais pelo mundo (Suécia, Canadá, Irlanda, Grécia, Reino Unido, Brasil): quando a austeridade destravou o PIB e quando produziu uma década perdida.',
      tabLink: '../../index.html?tab=tab-mundo',
      ctaLabel: 'Comparar os 14 Episódios Internacionais →',
      kpis: [
        { valor: '14 casos', rotulo: 'Episódios Auditados (1985–2025)', sub: 'Suécia, Canadá, Irlanda, Grécia, UK, Brasil' },
        { valor: '3 fatores', rotulo: 'Chave dos Casos de Sucesso', sub: 'Queda forte de juros, câmbio e reformas' },
        { valor: '2015–2019', rotulo: 'Lição do Caso Brasileiro', sub: 'Corte em obras sem queda rápida de spread' },
        { valor: '100% aberto', rotulo: 'Séries Baixáveis em CSV', sub: 'FMI WEO, OCDE e BIS' },
      ],
      ortodoxa: 'Destaca Suécia (1993), Canadá (1994) e Irlanda (1987), onde ajustes focados em gasto corrente derrubaram juros pela metade e abriram forte ciclo de crescimento privado.',
      heterodoxa: 'Lembra Grécia (2010), Reino Unido (2010–16) e Brasil (2015–19), onde cortar investimento público em economia fraca destruiu capacidade produtiva e elevou a própria razão dívida/PIB.',
      fontes: 'FMI World Economic Outlook, BIS, OCDE, Banco Mundial e IBGE.',
    },
    {
      slug: 'decada-dos-tetos-fiscais',
      titulo: 'Estudo 04 — A Década dos Tetos Fiscais (2016–2026): EC 95, LC 200 e EC 143',
      eyebrow: 'Pilar 1 · Estudo 04 · Regimes Fiscais',
      lead: 'Comparação empírica entre Teto de Gastos (EC 95), PEC da Transição, Arcabouço Fiscal (LC 200) e os gatilhos de compressão do custeio na EC 143/2026.',
      tabLink: '../../index.html?tab=tab-tetos',
      ctaLabel: 'Ver Linha do Tempo dos Regimes Fiscais →',
      kpis: [
        { valor: '91,0%', rotulo: 'Despesas Obrigatórias (2026*)', sub: 'Sobram apenas 8,97% discricionárias' },
        { valor: '0,51% PIB', rotulo: 'Piso Histórico de Custeio (2021)', sub: 'Limite de risco de paralisia operacional' },
        { valor: '0,33% PIB', rotulo: 'Risco sob Gatilho EC 143 Travado', sub: 'Se Congresso barrar corte de renúncias' },
        { valor: '4 regimes', rotulo: 'EC 95 · Transição · LC 200 · EC 143', sub: 'Série oficial RTN 2015–2026*' },
      ],
      ortodoxa: 'Argumenta que regras fiscais rígidas são indispensáveis para forçar o Congresso a enfrentar despesas obrigatórias e privilégios tributários de ~4%–5% do PIB.',
      heterodoxa: 'Mostra que tetos rígidos sem proteger investimentos (GND 4) e sem endereçar a conta de juros provocam shutdown administrativo e cortam serviços essenciais.',
      fontes: 'Tesouro Nacional (RTN), IFI Senado Federal, Legislação Constitucional (EC 95/2016, LC 200/2023, EC 143/2026).',
    },
    {
      slug: 'equipe-economica-trabuco-2027-2036',
      titulo: 'Estudo 08 — Nova Equipe Econômica do Trabuco (2027–2036): Liberal vs. Desenvolvimentista',
      eyebrow: 'Pilar 1 · Estudo 08 · v6.2 · 1.000 Sorteios Monte Carlo',
      lead: 'Com Luiz Carlos Trabuco na Fazenda, Samuel Pessôa na SPE, Felipe Salto no Tesouro, George Santoro na Executiva e Laura Carvalho na SRE, simulamos 10 anos sob as duas escolas econômicas.',
      tabLink: '../../index.html?tab=tab-simulador&page=equipe',
      ctaLabel: 'Abrir Página Interativa da Equipe Trabuco 2027 →',
      kpis: [
        { valor: '+4,9% a +10,0%', rotulo: 'Renda dos 40% na Equipe Plural (L3)', sub: 'Único cenário 2027 positivo nas 2 escolas' },
        { valor: '+8,7% vs. -3,1%', rotulo: 'Renda na Linha Liberal Pura (L1)', sub: 'Divisão simétrica: NK otimista vs. SFC cético' },
        { valor: '-5,3% a -7,2%', rotulo: 'Perda se Travar no Congresso (L2)', sub: 'Asfixia de serviços em 100% dos sorteios' },
        { valor: '+6,3% a +10,9%', rotulo: 'PIB em 2036 na Convergência (L3)', sub: 'DBGG cai 38 a 93 p.p. frente à Inércia' },
      ],
      ortodoxa: 'Na lente Novo-Keynesiana (NK), a agenda liberal completa (L1) derruba a dívida para 83,8%, corta o juro real para 2,3% e eleva a renda dos 40% em +8,7% — alertando que obras extras sem corte de renúncias elevam a dívida (+10,8 p.p. em L3 vs. L1).',
      heterodoxa: 'Na lente Pós-Keynesiana (SFC — Lei de Kaldor-Verdoorn), austeridade severa com obras travadas em 0,60% reduz o retorno das reformas de oferta (PIB +0,5%) e derruba a renda da base (-3,1%) — que só vira positiva (+4,9%) com o eixo de obras e spread da Equipe Plural (L3).',
      fontes: 'Estudo 08 Brasil Economia v6.2 (simular_agenda_ortodoxa_lula_iv.py, SEED = 202508, 1.000 sorteios Monte Carlo, baseline out/2026).',
    },
    {
      slug: 'pluralismo-godley-moeda-endogena-fbkf',
      titulo: 'Estudo 09 — Pluralismo Teórico: Balanços de Godley, Moeda Endógena (BCB) e Motores da FBKF',
      eyebrow: 'Pilar 1 · Estudo 09 v2 · Godley · BoE/BIS/MMT · FGV IBRE',
      lead: 'A poupança prévia financia o investimento no Brasil? Auditamos Balanços Setoriais de Wynne Godley (2002–2026*), Moeda Endógena + Passivo Interno do BCB (SGS 4516), Placar Shapley da FBKF e Investimento Público Amplo (FGV IBRE 1947–2025).',
      tabLink: '../../index.html?tab=tab-estudo06&sec=secao-estudo09',
      ctaLabel: 'Abrir Gráficos Interativos do Estudo 09 →',
      kpis: [
        { valor: '13,02% PIB', rotulo: 'Passivo Interno BCB (SGS 4516)', sub: 'R$ 1,76 tri enxugando liquidez vs. Base 3,24%' },
        { valor: '65%–68%', rotulo: 'Shapley: Demanda + Crédito/Juros', sub: 'Explicam dois terços da FBKF (R² = 80,7%)' },
        { valor: '+7,15% PIB', rotulo: 'Superávit Privado de Godley (2026*)', sub: 'Erro contábil 0,00; juros públicos = 8,99%' },
        { valor: '4,72% → 2,71%', rotulo: 'Invest. Público Amplo (FGV 10–25)', sub: 'União+Estados+Municípios+Estatais sem crowding-out' },
      ],
      ortodoxa: 'A visão Novo-Keynesiana e de restrição real lembra que, perto do pleno emprego, recursos reais escassos, expectativas inflacionárias e credibilidade fiscal limitam o gasto público — e booms de FBKF acima de 20% (2010–2013) pressionaram o déficit em transações correntes.',
      heterodoxa: 'Pela ótica de Wynne Godley, BoE (2014), BIS e MMT, bancos criam depósitos ao emprestar (M4/Base saltou de 10,9x para 36,9x) e o déficit público gera ativos líquidos no setor privado; no Brasil, juros altos e falta de demanda — e não falta de poupança prévia — travaram a FBKF.',
      fontes: 'Estudo 09 v2 (SEED = 202509): IBGE Tabela 2072, BCB SGS (4516, 4481, 1839, 27812, M4, Crédito), Tesouro Nacional RTN, Observatório de Política Fiscal (FGV IBRE 1947–2025) e WDI/PWT.',
    },
  ];

  const geradas = [];
  for (const est of estudosDef) {
    const rel = `economia/estudos/${est.slug}/index.html`;
    const bodyHtml = `
      <div class="ssg-grid-2">
        <article class="ssg-card">
          <h2>Lente Ortodoxa / Novo-Keynesiana</h2>
          <p>${escHtml(est.ortodoxa)}</p>
        </article>
        <article class="ssg-card">
          <h2>Lente Heterodoxa / Pós-Keynesiana</h2>
          <p>${escHtml(est.heterodoxa)}</p>
        </article>
      </div>
      <section class="ssg-card">
        <h2>Fontes Oficiais &amp; Próximo Passo</h2>
        <p>${escHtml(est.fontes)}</p>
        <div class="ssg-pill-row">
          <a class="btn btn-primary" href="${escHtml(est.tabLink)}">${escHtml(est.ctaLabel)}</a>
          <a class="btn btn-secondary" href="../../index.html?tab=tab-glossario">Consultar Glossário (52 termos)</a>
          <a class="btn btn-secondary" href="../../../congresso/index.html?tab=tab-votacoes&amp;tema=economia_fiscal">Ver Votações Econômicas no Congresso →</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo: est.titulo,
      descricao: est.lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'economia',
      eyebrow: est.eyebrow,
      h1: est.titulo,
      lead: est.lead,
      breadcrumbs: [{ name: 'Economia', href: 'economia/index.html', url: 'economia/index.html' }],
      kpis: est.kpis,
      ctaPrimary: { href: est.tabLink, label: est.ctaLabel },
      ctaSecondary: { href: '../../index.html', label: 'Voltar para Economia' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Article',
          headline: est.titulo,
          description: est.lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
          author: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)', url: `${SITE_BASE}/` },
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'economia',
      categoria: 'Estudos Econômicos',
      titulo: est.titulo,
      subtitulo: est.lead.slice(0, 110),
      urlRel: `economia/estudos/${est.slug}/`,
      urlAbs: `${SITE_BASE}/economia/estudos/${est.slug}/`,
      priority: '0.8',
      changefreq: 'weekly',
    });
  }
  return geradas;
}

// ============================================================================
// 2. EMENDAS — 27 UFs + TOP 50 MUNICÍPIOS
// ============================================================================
function gerarPaginasEmendas({ distDir, contrato, radar, municipiosTodos, parlamentaresTodos, dataIso }) {
  const geradas = [];
  const ufs = contrato.emendas?.ufs || [];
  const municipios = municipiosTodos?.length ? municipiosTodos : (contrato.emendas?.top_municipios || []);
  const parlamentares = parlamentaresTodos?.length ? parlamentaresTodos : (contrato.emendas?.top_parlamentares || []);

  // Mapa rápido de municípios por UF (todos os 729 disponíveis)
  const munPorUf = new Map();
  for (const m of municipios) {
    if (!munPorUf.has(m.uf)) munPorUf.set(m.uf, []);
    munPorUf.get(m.uf).push(m);
  }
  const parlPorUf = new Map();
  for (const p of parlamentares) {
    if (!parlPorUf.has(p.uf)) parlPorUf.set(p.uf, []);
    parlPorUf.get(p.uf).push(p);
  }

  // Pré-computar conjunto de cidades Top 50 para evitar qualquer link 404 nas páginas de UF
  const top50 = municipios.slice(0, 50);
  const cidsGeradasSet = new Set(
    top50.map((m) => `${String(m.uf || '').toLowerCase()}-${slugify(m.nome)}`).filter(Boolean)
  );

  // 2a. Todas as 27 UFs (/emendas/uf/<uf>/index.html)
  for (const u of ufs) {
    const ufSigla = String(u.uf || '').toUpperCase();
    if (!ufSigla || ufSigla.length !== 2) continue;
    const ufSlug = ufSigla.toLowerCase();
    const ufNome = NOMES_UF[ufSigla] || ufSigla;
    const rel = `emendas/uf/${ufSlug}/index.html`;

    const cidsUf = (munPorUf.get(ufSigla) || [])
      .filter((m) => Number(m.total_emendas || 0) > 0 || Number(m.valor_repassado || 0) > 0)
      .slice(0, 15);
    const parlsUfLista = parlPorUf.get(ufSigla) || [];
    const parlsComValor = parlsUfLista.filter((p) => Number(p.valor_alocado || 0) > 0);
    const parlsUf = (parlsComValor.length ? parlsComValor : parlsUfLista).slice(0, 12);

    const cidRows = cidsUf.length
      ? cidsUf
          .map((m) => {
            const cSlug = `${ufSlug}-${slugify(m.nome)}`;
            const nomeCell = cidsGeradasSet.has(cSlug)
              ? `<a href="../../cidades/${cSlug}/index.html"><strong>${escHtml(m.nome)}</strong></a>`
              : `<a href="../../index.html?uf=${ufSigla}&amp;municipio=${encodeURIComponent(m.nome)}"><strong>${escHtml(m.nome)}</strong></a>`;
            return `<tr>
              <td>${nomeCell}</td>
              <td class="num">${fmtNum(m.total_emendas)}</td>
              <td class="num"><strong>${fmtMoeda(m.valor_repassado)}</strong></td>
              <td><a href="../../index.html?uf=${ufSigla}&amp;municipio=${encodeURIComponent(m.nome)}">Abrir no Radar →</a></td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="4">Explore os municípios de ${escHtml(ufNome)} diretamente no Radar interativo.</td></tr>`;

    const parlChips = parlsUf.length
      ? `<div class="ssg-pill-row">${parlsUf
          .map(
            (p) =>
              `<a class="ssg-pill is-blue" href="../../index.html?uf=${ufSigla}&amp;parlamentar=${encodeURIComponent(p.nome)}">${escHtml(p.nome)} (${escHtml(p.partido)}) · ${fmtMoeda(p.valor_alocado)}</a>`
          )
          .join('')}</div>`
      : `<p>Consulte toda a bancada de ${escHtml(ufNome)} diretamente no módulo Radar de Emendas.</p>`;

    const bodyHtml = `
      <div class="ssg-note">
        <strong>Protocolo Consultivo de Não-Acusação:</strong> os números abaixo refletem exclusivamente registros públicos oficiais (Transferegov, CGU e SIAFI, 2024–2026) sem emissão de juízo de valor ou acusação.
      </div>
      <section class="ssg-card">
        <h2>Principais Municípios Rastreados em ${escHtml(ufNome)} (${ufSigla})</h2>
        <div class="ssg-table-wrap">
          <table class="ssg-table">
            <thead><tr><th>Município</th><th class="num">Emendas</th><th class="num">Volume Repassado</th><th>Radar Interativo</th></tr></thead>
            <tbody>${cidRows}</tbody>
          </table>
        </div>
      </section>
      <section class="ssg-card">
        <h2>Parlamentares &amp; Bancada em Destaque (${ufSigla})</h2>
        ${parlChips}
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?uf=${ufSigla}">Explorar todas as emendas de ${escHtml(ufNome)} →</a>
          <a class="btn btn-secondary" href="../../../congresso/index.html?tab=tab-parlamentares&amp;uf=${ufSigla}">Ver votos da bancada de ${ufSigla} no Congresso →</a>
        </div>
      </section>
    `;

    const titulo = `Emendas Parlamentares em ${ufNome} (${ufSigla}) — 2024–2026`;
    const lead = `Acompanhe ${fmtNum(u.total_emendas)} emendas parlamentares totalizando ${fmtMoeda(u.valor_repassado)} em ${fmtNum(u.total_municipios)} municípios de ${ufNome} (${ufSigla}), com fontes oficiais CGU e Transferegov.`;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'emendas',
      eyebrow: `Pilar 2 · Radar de Emendas · ${ufNome} (${ufSigla})`,
      h1: titulo,
      lead,
      breadcrumbs: [{ name: 'Emendas', href: 'emendas/index.html', url: 'emendas/index.html' }],
      kpis: [
        { valor: fmtMoeda(u.valor_repassado), rotulo: `Volume Rastreado (${ufSigla})`, sub: 'Exercícios 2024–2026 (CGU / Transferegov)' },
        { valor: fmtNum(u.total_emendas), rotulo: 'Emendas no Estado', sub: 'Individuais, Pix e Bancada' },
        { valor: fmtNum(u.total_municipios), rotulo: 'Municípios Atendidos', sub: 'Com código IBGE auditado' },
      ],
      ctaPrimary: { href: `../../index.html?uf=${ufSigla}`, label: `Abrir Radar Filtrado para ${ufSigla} →` },
      ctaSecondary: { href: `../../../congresso/index.html?tab=tab-parlamentares&uf=${ufSigla}`, label: `Bancada de ${ufSigla} no Congresso` },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Dataset',
          name: titulo,
          description: lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
          creator: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)' },
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'emendas',
      categoria: 'Estados (27 UFs)',
      titulo: `${ufNome} (${ufSigla})`,
      subtitulo: `${fmtNum(u.total_emendas)} emendas · ${fmtMoeda(u.valor_repassado)}`,
      urlRel: `emendas/uf/${ufSlug}/`,
      urlAbs: `${SITE_BASE}/emendas/uf/${ufSlug}/`,
      priority: '0.8',
      changefreq: 'weekly',
    });
  }

  // 2b. Top 50 Municípios (/emendas/cidades/<uf>-<slug>/index.html)
  const cidsEmitidas = new Set();
  for (const m of top50) {
    const ufSigla = String(m.uf || '').toUpperCase();
    const ufSlug = ufSigla.toLowerCase();
    const ufNome = NOMES_UF[ufSigla] || ufSigla;
    const cSlug = `${ufSlug}-${slugify(m.nome)}`;
    if (!cSlug || cidsEmitidas.has(cSlug)) continue;
    cidsEmitidas.add(cSlug);

    const rel = `emendas/cidades/${cSlug}/index.html`;
    const titulo = `Emendas Parlamentares para ${m.nome} (${ufSigla})`;
    const lead = `Consulte ${fmtNum(m.total_emendas)} emendas federais (${fmtMoeda(m.valor_repassado)} previstos/repassados) destinadas a ${m.nome} — ${ufNome} (IBGE ${m.codigo_ibge}), com rastreamento de execução e minutas LAI.`;

    const bodyHtml = `
      <div class="ssg-note">
        <strong>Ferramenta estritamente consultiva:</strong> os valores representam registros oficiais do Transferegov e Portal da Transparência (CGU). Lacunas indicam ausência de transparência ativa e não constituem acusação.
      </div>
      <section class="ssg-card">
        <h2>Como fiscalizar os recursos federais em ${escHtml(m.nome)} (${ufSigla})</h2>
        <ul class="ssg-list">
          <li><strong>Inspecione cada plano e empenho:</strong> clique no botão acima para abrir a lista completa de emendas de ${escHtml(m.nome)}, autor parlamentar, conta bancária pública e execução declarada.</li>
          <li><strong>Use a Lei de Acesso à Informação (LAI):</strong> se uma obra ou pagamento ainda não aparecer detalhado na ponta, o Radar do MBC oferece minutas prontas para revisão e envio gratuito no Fala.BR ou e-SIC municipal.</li>
          <li><strong>Cruze com o Congresso Nacional:</strong> acompanhe como deputados e senadores de ${escHtml(ufNome)} votam nas pautas que definem o orçamento federal.</li>
        </ul>
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?uf=${ufSigla}&amp;municipio=${encodeURIComponent(m.nome)}">Inspecionar Emendas de ${escHtml(m.nome)} →</a>
          <a class="btn btn-secondary" href="../../uf/${ufSlug}/index.html">Ver todas as emendas de ${escHtml(ufNome)}</a>
          <a class="btn btn-secondary" href="../../../congresso/index.html?tab=tab-parlamentares&amp;uf=${ufSigla}">Deputados e Senadores de ${ufSigla} →</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'emendas',
      eyebrow: `Pilar 2 · Município Auditado · IBGE ${m.codigo_ibge}`,
      h1: titulo,
      lead,
      breadcrumbs: [
        { name: 'Emendas', href: 'emendas/index.html', url: 'emendas/index.html' },
        { name: `${ufNome} (${ufSigla})`, href: `emendas/uf/${ufSlug}/index.html`, url: `emendas/uf/${ufSlug}/` },
      ],
      kpis: [
        { valor: fmtMoeda(m.valor_repassado), rotulo: 'Volume Rastreado', sub: 'Transferegov + CGU (2024–2026)' },
        { valor: fmtNum(m.total_emendas), rotulo: 'Emendas Federais', sub: `${fmtNum(m.total_repasses)} plano(s)/repasse(s)` },
        { valor: String(m.codigo_ibge || '—'), rotulo: 'Código Oficial IBGE', sub: `${m.nome} / ${ufSigla}` },
      ],
      ctaPrimary: { href: `../../index.html?uf=${ufSigla}&municipio=${encodeURIComponent(m.nome)}`, label: `Abrir ${m.nome} no Radar de Emendas →` },
      ctaSecondary: { href: `../../uf/${ufSlug}/index.html`, label: `Ver Estado (${ufSigla})` },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Dataset',
          name: titulo,
          description: lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'emendas',
      categoria: `Principais Municípios (Top ${top50.length})`,
      titulo: `${m.nome} (${ufSigla})`,
      subtitulo: `${fmtNum(m.total_emendas)} emendas · ${fmtMoeda(m.valor_repassado)}`,
      urlRel: `emendas/cidades/${cSlug}/`,
      urlAbs: `${SITE_BASE}/emendas/cidades/${cSlug}/`,
      priority: '0.7',
      changefreq: 'weekly',
    });
  }

  // 2c. Páginas Dedicadas por Área / Função de Governo (/emendas/areas/<slug>/index.html)
  // e 2d. Páginas Dedicadas por Tipo / Modalidade de Emenda (/emendas/tipos/<slug>/index.html)
  const emendaByCod = new Map((radar?.data?.emendas || []).map((e) => [e.codigo_emenda, e]));
  const areaAgg = new Map();
  const tipoAgg = new Map();

  for (const r of radar?.data?.repasses || []) {
    const em = emendaByCod.get(r.codigo_emenda);
    const val = Number(r.valor_repassado || 0);
    const emp = Number(em?.valor_empenhado || 0);
    const exec = Number(em?.valor_pago || 0);
    const ufSigla = String(r.municipio_uf || '').toUpperCase();
    const munNome = r.municipio_nome || '';
    const modSlug = obterSlugModalidadeSsg(em);

    // Agregar por Área
    const areaLabel = normalizarAreaEmenda(em?.funcao_governo);
    const areaSlug = slugify(areaLabel);
    if (areaSlug) {
      if (!areaAgg.has(areaSlug)) {
        areaAgg.set(areaSlug, {
          slug: areaSlug,
          label: areaLabel,
          qtd: 0,
          valor: 0,
          empenhado: 0,
          executado: 0,
          ufs: new Map(),
          muns: new Map(),
          tipos: new Map(),
        });
      }
      const a = areaAgg.get(areaSlug);
      a.qtd += 1;
      a.valor += val;
      a.empenhado += emp;
      a.executado += exec;
      if (ufSigla) {
        if (!a.ufs.has(ufSigla)) a.ufs.set(ufSigla, { uf: ufSigla, qtd: 0, valor: 0 });
        const au = a.ufs.get(ufSigla);
        au.qtd += 1;
        au.valor += val;
      }
      if (munNome && ufSigla) {
        const mk = `${ufSigla}:${munNome}`;
        if (!a.muns.has(mk)) a.muns.set(mk, { nome: munNome, uf: ufSigla, qtd: 0, valor: 0 });
        const am = a.muns.get(mk);
        am.qtd += 1;
        am.valor += val;
      }
      if (!a.tipos.has(modSlug)) a.tipos.set(modSlug, { slug: modSlug, qtd: 0, valor: 0 });
      const at = a.tipos.get(modSlug);
      at.qtd += 1;
      at.valor += val;
    }

    // Agregar por Tipo / Modalidade
    if (!tipoAgg.has(modSlug)) {
      tipoAgg.set(modSlug, {
        slug: modSlug,
        qtd: 0,
        valor: 0,
        empenhado: 0,
        executado: 0,
        ufs: new Map(),
        areas: new Map(),
      });
    }
    const tp = tipoAgg.get(modSlug);
    tp.qtd += 1;
    tp.valor += val;
    tp.empenhado += emp;
    tp.executado += exec;
    if (ufSigla) {
      if (!tp.ufs.has(ufSigla)) tp.ufs.set(ufSigla, { uf: ufSigla, qtd: 0, valor: 0 });
      const tu = tp.ufs.get(ufSigla);
      tu.qtd += 1;
      tu.valor += val;
    }
    if (areaSlug) {
      if (!tp.areas.has(areaSlug)) tp.areas.set(areaSlug, { slug: areaSlug, label: areaLabel, qtd: 0, valor: 0 });
      const ta = tp.areas.get(areaSlug);
      ta.qtd += 1;
      ta.valor += val;
    }
  }

  const areasLista = [...areaAgg.values()].sort((a, b) => b.valor - a.valor);
  for (let idxArea = 0; idxArea < areasLista.length; idxArea++) {
    const a = areasLista[idxArea];
    const rel = `emendas/areas/${a.slug}/index.html`;
    const pctEmp = a.valor > 0 ? Math.min(100, (a.empenhado / a.valor) * 100).toFixed(1).replace('.', ',') : '0,0';
    const topUfsArea = [...a.ufs.values()].sort((x, y) => y.valor - x.valor).slice(0, 12);
    const topMunsArea = [...a.muns.values()].sort((x, y) => y.valor - x.valor).slice(0, 12);
    const tiposArea = [...a.tipos.values()].sort((x, y) => y.valor - x.valor);

    const ufRows = topUfsArea
      .map((u) => {
        const ufLow = u.uf.toLowerCase();
        const nomeUf = NOMES_UF[u.uf] || u.uf;
        return `<tr>
          <td><a href="../../uf/${ufLow}/index.html"><strong>${escHtml(nomeUf)} (${escHtml(u.uf)})</strong></a></td>
          <td class="num">${fmtNum(u.qtd)}</td>
          <td class="num"><strong>${fmtMoeda(u.valor)}</strong></td>
          <td><a href="../../index.html?uf=${escHtml(u.uf)}&amp;area=${escHtml(a.slug)}">Filtrar no Radar →</a></td>
        </tr>`;
      })
      .join('');

    const munRows = topMunsArea
      .map((m) => {
        const cSlug = `${m.uf.toLowerCase()}-${slugify(m.nome)}`;
        const nomeCell = cidsGeradasSet.has(cSlug)
          ? `<a href="../../cidades/${cSlug}/index.html"><strong>${escHtml(m.nome)} (${escHtml(m.uf)})</strong></a>`
          : `<a href="../../index.html?uf=${escHtml(m.uf)}&amp;area=${escHtml(a.slug)}&amp;municipio=${encodeURIComponent(m.nome)}"><strong>${escHtml(m.nome)} (${escHtml(m.uf)})</strong></a>`;
        return `<tr>
          <td>${nomeCell}</td>
          <td class="num">${fmtNum(m.qtd)}</td>
          <td class="num"><strong>${fmtMoeda(m.valor)}</strong></td>
          <td><a href="../../index.html?uf=${escHtml(m.uf)}&amp;area=${escHtml(a.slug)}&amp;municipio=${encodeURIComponent(m.nome)}">Ver emendas →</a></td>
        </tr>`;
      })
      .join('');

    const tiposChips = tiposArea
      .map((t) => {
        const meta = MODALIDADES_EMENDA_SSG[t.slug] || { rotulo: t.slug };
        return `<a class="ssg-pill is-emerald" href="../../tipos/${escHtml(t.slug)}/index.html">${escHtml(meta.rotulo)} · ${fmtNum(t.qtd)} emendas · ${fmtMoeda(t.valor)}</a>`;
      })
      .join('');

    const linkCross =
      a.slug === 'gestao-ambiental' || a.slug === 'saneamento'
        ? { href: '../../../meio_ambiente/index.html', label: 'Explorar Pilar Meio Ambiente →' }
        : a.slug === 'saude' || a.slug === 'educacao'
          ? { href: '../../../congresso/index.html?tab=tab-votacoes&tema=saude_educacao', label: 'Ver Votações de Saúde & Educação no Congresso →' }
          : a.slug === 'seguranca-publica'
            ? { href: '../../../congresso/index.html?tab=tab-votacoes&tema=seguranca_justica', label: 'Ver Votações de Segurança no Congresso →' }
            : { href: '../../../congresso/index.html?tab=tab-votacoes&tema=economia_fiscal', label: 'Ver Votações Orçamentárias no Congresso →' };

    const titulo = `Emendas Parlamentares em ${a.label} — Brasil (2024–2026)`;
    const lead = `Acompanhe ${fmtNum(a.qtd)} emendas federais destinadas a ${a.label} totalizando ${fmtMoeda(a.valor)} em ${fmtNum(a.ufs.size)} estados e ${fmtNum(a.muns.size)} municípios, com fontes oficiais CGU, SIAFI e Transferegov.`;

    const bodyHtml = `
      <div class="ssg-note">
        <strong>Protocolo Consultivo de Não-Acusação:</strong> os números abaixo consolidam registros públicos oficiais (Transferegov, CGU e SIAFI, 2024–2026) na função de governo <strong>${escHtml(a.label)}</strong>, sem juízo de valor.
      </div>
      <section class="ssg-card">
        <h2>Distribuição por Tipo de Emenda em ${escHtml(a.label)}</h2>
        <div class="ssg-pill-row">${tiposChips}</div>
      </section>
      <div class="ssg-grid-2">
        <section class="ssg-card">
          <h2>Principais Estados em ${escHtml(a.label)}</h2>
          <div class="ssg-table-wrap">
            <table class="ssg-table">
              <thead><tr><th>Estado</th><th class="num">Emendas</th><th class="num">Volume</th><th>Radar</th></tr></thead>
              <tbody>${ufRows}</tbody>
            </table>
          </div>
        </section>
        <section class="ssg-card">
          <h2>Principais Municípios em ${escHtml(a.label)}</h2>
          <div class="ssg-table-wrap">
            <table class="ssg-table">
              <thead><tr><th>Município</th><th class="num">Emendas</th><th class="num">Volume</th><th>Radar</th></tr></thead>
              <tbody>${munRows}</tbody>
            </table>
          </div>
        </section>
      </div>
      <section class="ssg-card">
        <h2>Próximo Passo &amp; Cruzamento entre Pilares</h2>
        <div class="ssg-pill-row">
          <a class="btn btn-primary" href="../../index.html?area=${escHtml(a.slug)}">Abrir todas as emendas de ${escHtml(a.label)} no Radar →</a>
          <a class="btn btn-secondary" href="${escHtml(linkCross.href)}">${escHtml(linkCross.label)}</a>
          <a class="btn btn-secondary" href="../../index.html">Ver todas as 27 UFs e Áreas</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'emendas',
      eyebrow: `Pilar 2 · Emendas por Área · ${a.label}`,
      h1: titulo,
      lead,
      breadcrumbs: [{ name: 'Emendas', href: 'emendas/index.html', url: 'emendas/index.html' }],
      kpis: [
        { valor: fmtMoeda(a.valor), rotulo: `Volume em ${a.label}`, sub: 'Exercícios 2024–2026 (CGU / Transferegov)' },
        { valor: fmtNum(a.qtd), rotulo: 'Emendas na Área', sub: `${pctEmp}% empenhado no SIAFI` },
        { valor: `${fmtNum(a.ufs.size)} UFs · ${fmtNum(a.muns.size)} cidades`, rotulo: 'Alcance Territorial', sub: 'Municípios com código IBGE' },
      ],
      ctaPrimary: { href: `../../index.html?area=${a.slug}`, label: `Abrir Radar Filtrado em ${a.label} →` },
      ctaSecondary: { href: linkCross.href, label: linkCross.label.replace(' →', '') },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Dataset',
          name: titulo,
          description: lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
          creator: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)' },
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'emendas',
      categoria: 'Emendas por Área / Função',
      titulo: `Emendas em ${a.label}`,
      subtitulo: `${fmtNum(a.qtd)} emendas · ${fmtMoeda(a.valor)} · ${a.ufs.size} UFs`,
      urlRel: `emendas/areas/${a.slug}/`,
      urlAbs: `${SITE_BASE}/emendas/areas/${a.slug}/`,
      priority: idxArea < 6 ? '0.85' : '0.75',
      changefreq: 'weekly',
    });
  }

  // 2d. Páginas Dedicadas por Modalidade / Tipo de Emenda (/emendas/tipos/<slug>/index.html)
  const tiposLista = [...tipoAgg.values()].sort((a, b) => b.valor - a.valor);
  for (const tp of tiposLista) {
    const meta = MODALIDADES_EMENDA_SSG[tp.slug] || { slug: tp.slug, rotulo: tp.slug, nome: tp.slug, explicacao: '' };
    const rel = `emendas/tipos/${tp.slug}/index.html`;
    const pctEmp = tp.valor > 0 ? Math.min(100, (tp.empenhado / tp.valor) * 100).toFixed(1).replace('.', ',') : '0,0';
    const topUfsTipo = [...tp.ufs.values()].sort((x, y) => y.valor - x.valor).slice(0, 12);
    const topAreasTipo = [...tp.areas.values()].sort((x, y) => y.valor - x.valor).slice(0, 10);

    const ufRows = topUfsTipo
      .map((u) => {
        const nomeUf = NOMES_UF[u.uf] || u.uf;
        return `<tr>
          <td><a href="../../uf/${u.uf.toLowerCase()}/index.html"><strong>${escHtml(nomeUf)} (${escHtml(u.uf)})</strong></a></td>
          <td class="num">${fmtNum(u.qtd)}</td>
          <td class="num"><strong>${fmtMoeda(u.valor)}</strong></td>
          <td><a href="../../index.html?uf=${escHtml(u.uf)}&amp;tipo=${escHtml(tp.slug)}">Ver no Radar →</a></td>
        </tr>`;
      })
      .join('');

    const areasChips = topAreasTipo
      .map(
        (ar) =>
          `<a class="ssg-pill is-blue" href="../../areas/${escHtml(ar.slug)}/index.html">${escHtml(ar.label)} · ${fmtNum(ar.qtd)} (${fmtMoeda(ar.valor)})</a>`
      )
      .join('');

    const titulo = `${meta.nome} (${meta.rotulo}) — Emendas 2024–2026`;
    const lead = `${meta.explicacao} Acompanhe ${fmtNum(tp.qtd)} emendas nesta modalidade somando ${fmtMoeda(tp.valor)} em ${fmtNum(tp.ufs.size)} estados brasileiros.`;

    const bodyHtml = `
      <div class="ssg-note">
        <strong>Base Legal &amp; Transparência:</strong> ${escHtml(meta.explicacao)} Os valores refletem registros oficiais do Transferegov, CGU e SIAFI (2024–2026).
      </div>
      <section class="ssg-card">
        <h2>Principais Áreas Atendidas em ${escHtml(meta.rotulo)}</h2>
        <div class="ssg-pill-row">${areasChips}</div>
      </section>
      <section class="ssg-card">
        <h2>Principais Estados nesta Modalidade (${escHtml(meta.rotulo)})</h2>
        <div class="ssg-table-wrap">
          <table class="ssg-table">
            <thead><tr><th>Estado</th><th class="num">Emendas</th><th class="num">Volume</th><th>Radar Interativo</th></tr></thead>
            <tbody>${ufRows}</tbody>
          </table>
        </div>
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?tipo=${escHtml(tp.slug)}">Abrir todas as emendas (${escHtml(meta.rotulo)}) no Radar →</a>
          <a class="btn btn-secondary" href="../../index.html">Comparar todas as modalidades</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'emendas',
      eyebrow: `Pilar 2 · Modalidade de Emenda · ${meta.rotulo}`,
      h1: titulo,
      lead,
      breadcrumbs: [{ name: 'Emendas', href: 'emendas/index.html', url: 'emendas/index.html' }],
      kpis: [
        { valor: fmtMoeda(tp.valor), rotulo: `Volume (${meta.rotulo})`, sub: 'Exercícios 2024–2026' },
        { valor: fmtNum(tp.qtd), rotulo: 'Emendas Rastreadas', sub: `${pctEmp}% empenhado no SIAFI` },
        { valor: `${fmtNum(tp.ufs.size)} UFs`, rotulo: 'Cobertura Nacional', sub: `${fmtNum(tp.areas.size)} áreas de governo` },
      ],
      ctaPrimary: { href: `../../index.html?tipo=${tp.slug}`, label: `Filtrar ${meta.rotulo} no Radar →` },
      ctaSecondary: { href: '../../index.html', label: 'Voltar ao Radar de Emendas' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Dataset',
          name: titulo,
          description: lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'emendas',
      categoria: 'Modalidades / Tipos de Emenda',
      titulo: `${meta.nome} (${meta.rotulo})`,
      subtitulo: `${fmtNum(tp.qtd)} emendas · ${fmtMoeda(tp.valor)}`,
      urlRel: `emendas/tipos/${tp.slug}/`,
      urlAbs: `${SITE_BASE}/emendas/tipos/${tp.slug}/`,
      priority: '0.85',
      changefreq: 'weekly',
    });
  }

  return { geradas, cidsGeradasSet };
}

// ============================================================================
// 3. CONGRESSO — PROPOSIÇÕES/VOTAÇÕES + TOP 60 PARLAMENTARES
// ============================================================================
function gerarPaginasCongresso({ distDir, cong, meioAmb, dataIso }) {
  const geradas = [];
  if (!cong?.data) return { geradas, propSlugMap: new Map() };

  // Agrupar votações por proposição (priorizando todas as ambientais + maiores votações nominais)
  const propMap = new Map();
  for (const v of cong.data.votacoes || []) {
    const idf = v.proposicao?.identificacao;
    if (!idf) continue;
    if (!propMap.has(idf)) {
      propMap.set(idf, {
        identificacao: idf,
        casa: v.casa,
        ementa: v.proposicao?.ementa || v.descricao_oficial || '',
        situacao: v.proposicao?.situacao || '',
        url_oficial: v.proposicao?.url_oficial || v.fonte_url || '',
        temas: v.temas_cidadaos || [],
        votacoes: [],
        maxVotos: 0,
      });
    }
    const g = propMap.get(idf);
    g.votacoes.push(v);
    const tot = Number(v.total_votos_nominais || (v.placar_sim || 0) + (v.placar_nao || 0));
    if (tot > g.maxVotos) g.maxVotos = tot;
  }

  const ambSet = new Set((meioAmb?.pautas_congresso || []).map((p) => p.identificacao));
  const todasProps = [...propMap.values()].sort((a, b) => {
    const aAmb = ambSet.has(a.identificacao) ? 1 : 0;
    const bAmb = ambSet.has(b.identificacao) ? 1 : 0;
    if (aAmb !== bAmb) return bAmb - aAmb;
    return b.maxVotos - a.maxVotos || b.votacoes.length - a.votacoes.length;
  });

  const selecionadas = todasProps;
  const propSlugMap = new Map();

  for (const pr of selecionadas) {
    const slug = slugify(pr.identificacao);
    if (!slug) continue;
    propSlugMap.set(pr.identificacao, slug);
    const rel = `congresso/votacoes/${slug}/index.html`;
    const casaLabel = pr.casa === 'senado' ? 'Senado Federal' : 'Câmara dos Deputados';
    const principal =
      pr.votacoes.find((v) => v.tipo_votacao === 'nominal') || pr.votacoes[0];
    const simV = Number(principal?.placar_sim || 0);
    const naoV = Number(principal?.placar_nao || 0);
    const absV = Number(principal?.placar_abstencao || 0);
    const obstrV = Number(principal?.placar_obstrucao || 0);
    const totalPainel = Math.max(1, simV + naoV + absV + obstrV);
    const ehAmb = ambSet.has(pr.identificacao);

    const votRows = pr.votacoes
      .map((v) => {
        const placar =
          v.tipo_votacao === 'nominal'
            ? `Sim ${fmtNum(v.placar_sim)} × ${fmtNum(v.placar_nao)} Não`
            : 'Votação Simbólica';
        return `<tr>
          <td>${escHtml(v.data_dia || '—')}</td>
          <td>${escHtml(v.explicacao_cidada?.etapa || v.descricao_oficial?.slice(0, 90) || 'Votação')}</td>
          <td><strong>${escHtml(v.resultado_texto || '—')}</strong></td>
          <td class="num">${escHtml(placar)}</td>
        </tr>`;
      })
      .join('');

    const barraPlacar =
      principal?.tipo_votacao === 'nominal' && simV + naoV > 0
        ? `
        <div class="ssg-card">
          <h2>Placar da Votação Nominal (${escHtml(principal.data_dia || '')})</h2>
          <div class="ssg-bar" role="img" aria-label="Placar: ${simV} Sim contra ${naoV} Não">
            <div class="ssg-bar-sim" style="width:${((simV / totalPainel) * 100).toFixed(1)}%"></div>
            <div class="ssg-bar-nao" style="width:${((naoV / totalPainel) * 100).toFixed(1)}%"></div>
            <div class="ssg-bar-out" style="width:${(((absV + obstrV) / totalPainel) * 100).toFixed(1)}%"></div>
          </div>
          <p><strong>Sim (a favor):</strong> ${fmtNum(simV)} · <strong>Não (contra):</strong> ${fmtNum(naoV)} · <strong>Abstenção:</strong> ${fmtNum(absV)} · <strong>Obstrução:</strong> ${fmtNum(obstrV)}</p>
          <p>${escHtml(principal.explicacao_cidada?.efeito_pratico || '')}</p>
        </div>`
        : '';

    const temasChips = (pr.temas || [])
      .map((t) => `<a class="ssg-pill is-emerald" href="../../index.html?tab=tab-votacoes&amp;tema=${encodeURIComponent(t.id)}">${escHtml(t.label)}</a>`)
      .join('');

    const bodyHtml = `
      ${barraPlacar}
      <section class="ssg-card">
        <h2>Deliberações Auditadas de ${escHtml(pr.identificacao)}</h2>
        <div class="ssg-table-wrap">
          <table class="ssg-table">
            <thead><tr><th>Data</th><th>Etapa / Deliberação</th><th>Resultado</th><th class="num">Placar</th></tr></thead>
            <tbody>${votRows}</tbody>
          </table>
        </div>
        ${temasChips ? `<div class="ssg-pill-row" style="margin-top:12px">${temasChips}</div>` : ''}
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?tab=tab-votacoes&amp;q=${encodeURIComponent(pr.identificacao)}">Ver votos nominais individuais no Congresso MBC →</a>
          ${pr.url_oficial ? `<a class="btn btn-secondary" href="${escHtml(pr.url_oficial)}" target="_blank" rel="noopener noreferrer">Ficha oficial (${escHtml(casaLabel)})</a>` : ''}
          ${ehAmb ? `<a class="btn btn-secondary" href="../../../meio_ambiente/index.html?tab=tab-congresso">Ver no Pilar Meio Ambiente →</a>` : ''}
        </div>
      </section>
    `;

    const titulo = `${pr.identificacao} — Como Votou o Congresso (${casaLabel})`;
    const lead = `${pr.ementa} Confira o placar oficial, a situação atual (${pr.situacao || 'em tramitação'}) e os votos nominais auditados no Portal MBC.`;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'congresso',
      eyebrow: `Pilar 3 · Congresso Nacional · ${casaLabel}${ehAmb ? ' · Pauta Ambiental' : ''}`,
      h1: `${pr.identificacao} — Votação no Congresso`,
      lead,
      breadcrumbs: [{ name: 'Congresso', href: 'congresso/index.html', url: 'congresso/index.html' }],
      kpis: [
        { valor: principal?.resultado_texto || 'Auditada', rotulo: 'Resultado Principal', sub: principal?.data_dia || '2026' },
        { valor: principal?.tipo_votacao === 'nominal' ? `${fmtNum(simV)} × ${fmtNum(naoV)}` : 'Simbólica', rotulo: 'Placar (Sim × Não)', sub: principal?.tipo_votacao === 'nominal' ? `${fmtNum(totalPainel)} votos no painel` : 'Sem painel nominal individual' },
        { valor: String(pr.votacoes.length), rotulo: 'Votações Auditadas', sub: pr.situacao || casaLabel },
      ],
      ctaPrimary: { href: `../../index.html?tab=tab-votacoes&q=${encodeURIComponent(pr.identificacao)}`, label: `Ver Painel de Votos de ${pr.identificacao} →` },
      ctaSecondary: ehAmb
        ? { href: '../../../meio_ambiente/index.html?tab=tab-congresso', label: 'Voltar para Meio Ambiente' }
        : { href: '../../index.html?tab=tab-votacoes', label: 'Todas as Votações' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Article',
          headline: titulo,
          description: lead,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'congresso',
      categoria: 'Proposições & Votações',
      titulo: `${pr.identificacao} (${casaLabel})`,
      subtitulo: pr.ementa.slice(0, 95),
      urlRel: `congresso/votacoes/${slug}/`,
      urlAbs: `${SITE_BASE}/congresso/votacoes/${slug}/`,
      priority: ehAmb ? '0.8' : '0.7',
      changefreq: 'monthly',
    });
  }

  // 3b. Top 60 Parlamentares (/congresso/parlamentares/<slug>/index.html)
  const parlsSorted = [...(cong.data.parlamentares || [])]
    .sort((a, b) => Number(b.valor_emendas_alocado || 0) - Number(a.valor_emendas_alocado || 0) || Number(b.qtd_votacoes_nominais || 0) - Number(a.qtd_votacoes_nominais || 0))
    .slice(0, 60);

  const parlSlugs = new Set();
  for (const p of parlsSorted) {
    const slug = slugify(`${p.nome}-${p.uf || 'br'}`);
    if (!slug || parlSlugs.has(slug)) continue;
    parlSlugs.add(slug);

    const rel = `congresso/parlamentares/${slug}/index.html`;
    const cargo = p.casa === 'senado' ? 'Senador(a) da República' : 'Deputado(a) Federal';
    const ultimos = (p.ultimos_votos || []).slice(0, 10);

    const votosRows = ultimos.length
      ? ultimos
          .map(
            (v) => `<tr>
              <td>${escHtml(v.data_dia || '—')}</td>
              <td><strong>${escHtml(v.proposicao || 'Votação')}</strong></td>
              <td>${escHtml(v.voto || '—')}</td>
              <td>${v.proposicao ? `<a href="../../index.html?tab=tab-votacoes&amp;q=${encodeURIComponent(v.proposicao)}">Ver votação →</a>` : '—'}</td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="4">Consulte o histórico nominal completo no módulo Congresso.</td></tr>`;

    const bodyHtml = `
      <div class="ssg-note">
        <strong>Protocolo de Não-Acusação MBC:</strong> o cruzamento entre votos nominais e emendas parlamentares apresenta apenas fatos públicos oficiais sem inferir causalidade nem emitir juízo de valor.
      </div>
      <section class="ssg-card">
        <h2>Últimos Votos Nominais Auditados de ${escHtml(p.nome)}</h2>
        <div class="ssg-table-wrap">
          <table class="ssg-table">
            <thead><tr><th>Data</th><th>Matéria</th><th>Voto</th><th>Detalhes</th></tr></thead>
            <tbody>${votosRows}</tbody>
          </table>
        </div>
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?tab=tab-parlamentares&amp;q=${encodeURIComponent(p.nome)}">Ver Perfil Completo no Congresso MBC →</a>
          <a class="btn btn-secondary" href="../../../emendas/index.html?parlamentar=${encodeURIComponent(p.nome)}">Ver Emendas no Radar →</a>
          ${p.url_perfil ? `<a class="btn btn-secondary" href="${escHtml(p.url_perfil)}" target="_blank" rel="noopener noreferrer">Perfil Oficial (${p.casa === 'senado' ? 'Senado' : 'Câmara'})</a>` : ''}
        </div>
      </section>
    `;

    const titulo = `${p.nome} (${p.partido || 'S/P'}-${p.uf || 'BR'}) — Votos e Emendas`;
    const lead = `Ficha pública apartidária de ${p.nome}, ${cargo} (${p.partido || 'S/P'}-${p.uf || 'BR'}): ${fmtNum(p.qtd_votacoes_nominais)} votos nominais auditados e ${fmtNum(p.total_emendas)} emendas parlamentares (${fmtMoeda(p.valor_emendas_alocado)}).`;

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'congresso',
      eyebrow: `Pilar 3 · ${cargo} · ${p.partido || 'S/P'} / ${p.uf || 'BR'}`,
      h1: `${p.nome} (${p.partido || 'S/P'}-${p.uf || 'BR'})`,
      lead,
      breadcrumbs: [{ name: 'Congresso', href: 'congresso/index.html', url: 'congresso/index.html' }],
      kpis: [
        { valor: fmtNum(p.qtd_votacoes_nominais), rotulo: 'Votos Nominais Auditados', sub: 'Câmara / Senado (API oficial)' },
        { valor: fmtNum(p.total_emendas), rotulo: 'Emendas Rastreadas', sub: 'Transferegov + CGU (2024–2026)' },
        { valor: fmtMoeda(p.valor_emendas_alocado), rotulo: 'Volume Alocado em Emendas', sub: `${p.uf || 'Brasil'}` },
      ],
      ctaPrimary: { href: `../../index.html?tab=tab-parlamentares&q=${encodeURIComponent(p.nome)}`, label: `Abrir Votos de ${p.nome} →` },
      ctaSecondary: { href: `../../../emendas/index.html?parlamentar=${encodeURIComponent(p.nome)}`, label: 'Ver Emendas no Radar' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Person',
          name: p.nome,
          jobTitle: cargo,
          affiliation: { '@type': 'Organization', name: p.partido || 'Congresso Nacional' },
          sameAs: p.url_perfil ? [p.url_perfil] : undefined,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'congresso',
      categoria: 'Parlamentares (Top 60)',
      titulo: `${p.nome} (${p.partido || 'S/P'}-${p.uf || 'BR'})`,
      subtitulo: `${fmtNum(p.qtd_votacoes_nominais)} votos · ${fmtMoeda(p.valor_emendas_alocado)} em emendas`,
      urlRel: `congresso/parlamentares/${slug}/`,
      urlAbs: `${SITE_BASE}/congresso/parlamentares/${slug}/`,
      priority: '0.7',
      changefreq: 'weekly',
    });
  }

  return { geradas, propSlugMap };
}

// ============================================================================
// 4. MEIO AMBIENTE — 8 PÁGINAS DE MITOS & VERDADES (com Schema.org ClaimReview)
// ============================================================================
function gerarPaginasMeioAmbiente({ distDir, meioAmb, propSlugMap, dataIso }) {
  const geradas = [];
  if (!meioAmb?.mitos_verdades) return { geradas, mitoSlugMap: new Map() };

  const indMap = new Map((meioAmb.indicadores || []).map((i) => [i.indicador_id, i]));
  const mitoSlugMap = new Map();

  for (const m of meioAmb.mitos_verdades) {
    const slug = slugify(m.id.replace(/^mito-\d+-/, ''));
    mitoSlugMap.set(m.id, slug);
    const rel = `meio_ambiente/mitos/${slug}/index.html`;

    const kpis = (m.indicador_ids || [])
      .slice(0, 3)
      .map((id) => indMap.get(id))
      .filter(Boolean)
      .map((ind) => ({
        valor: fmtValorInd(ind),
        rotulo: ind.titulo,
        sub: `${ind.fonte_sistema} (${ind.periodo})`,
      }));

    const passosHtml = (m.como_cobrar || []).map((s) => `<li>${escHtml(fmtPtTexto(s))}</li>`).join('');
    const fontesHtml = (m.proveniencia || [])
      .map((p) => `<a class="ssg-pill" href="${escHtml(p.fonte_url)}" target="_blank" rel="noopener noreferrer">${escHtml(p.fonte_sistema)} (${escHtml(p.periodo)}) ↗</a>`)
      .join('');

    const pautasRel = (meioAmb.pautas_congresso || []).slice(0, 4);
    const pautasHtml = pautasRel
      .map((p) => {
        const pSlug = propSlugMap.get(p.identificacao);
        const href = pSlug
          ? `../../../congresso/votacoes/${pSlug}/index.html`
          : `../../../congresso/index.html?tab=tab-votacoes&q=${encodeURIComponent(p.identificacao)}`;
        return `<a class="ssg-pill is-blue" href="${escHtml(href)}">${escHtml(p.identificacao)} (${p.qtd_votacoes} vot.) →</a>`;
      })
      .join('');

    const linkExtraPilar =
      m.id === 'mito-07-orcamento-economia'
        ? { href: '../../../economia/index.html?tab=tab-brasil', label: 'Ver Orçamento & Obras em Economia →' }
        : m.eixo === 'agua_saneamento'
          ? { href: '../../../emendas/index.html?q=saneamento', label: 'Ver Emendas de Saneamento →' }
          : { href: '../../../congresso/index.html?tab=tab-votacoes&tema=meio_ambiente_agro', label: 'Ver Votações Ambientais no Congresso →' };

    const bodyHtml = `
      <section class="ssg-card">
        <h2>O que os dados oficiais comprovam (${escHtml(m.veredito_label)})</h2>
        <p><strong>Resumo direto:</strong> ${escHtml(fmtPtTexto(m.verdade_curta))}</p>
        <p><strong>Escala Individual × Grandes Vetores:</strong> ${escHtml(fmtPtTexto(m.escala_individual_vs_vetores))}</p>
      </section>

      <div class="ssg-grid-3">
        <article class="ssg-card">
          <h3>Responsabilidade de Empresas &amp; Setores</h3>
          <p>${escHtml(fmtPtTexto(m.papel_empresas))}</p>
        </article>
        <article class="ssg-card">
          <h3>Dever Constitucional do Estado</h3>
          <p>${escHtml(fmtPtTexto(m.papel_estado))}</p>
        </article>
        <article class="ssg-card">
          <h3>Contraponto Equilibrado</h3>
          <p>${escHtml(fmtPtTexto(m.contraponto_equilibrado))}</p>
        </article>
      </div>

      <section class="ssg-card">
        <h2>Como cobrar na prática (Direito Cidadão — Art. 225 CF/88)</h2>
        <ul class="ssg-list">${passosHtml}</ul>
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="../../index.html?tab=tab-cobrar">Copiar Minuta LAI Ambiental →</a>
          <a class="btn btn-secondary" href="${escHtml(linkExtraPilar.href)}">${escHtml(linkExtraPilar.label)}</a>
        </div>
      </section>

      <section class="ssg-card">
        <h2>Pautas Relacionadas no Congresso &amp; Fontes Primárias</h2>
        <div class="ssg-pill-row">${pautasHtml}</div>
        <div class="ssg-pill-row" style="margin-top:10px">${fontesHtml}</div>
      </section>
    `;

    const tituloLimpo = m.mito_comum.replace(/[“”"]/g, '');
    const titulo = `${m.veredito_label}: ${tituloLimpo}`;
    const lead = fmtPtTexto(m.verdade_curta);

    const html = renderLayoutSsg({
      titulo,
      descricao: lead,
      urlRel: rel,
      depth: 3,
      moduloId: 'meio_ambiente',
      eyebrow: `Pilar 4 · Meio Ambiente · ${m.eixo_label} · ${m.veredito_label}`,
      h1: m.mito_comum,
      lead,
      breadcrumbs: [{ name: 'Meio Ambiente', href: 'meio_ambiente/index.html', url: 'meio_ambiente/index.html' }],
      kpis,
      ctaPrimary: { href: '../../index.html?tab=tab-cobrar', label: 'Como Cobrar & Minutas LAI →' },
      ctaSecondary: { href: '../../index.html?tab=tab-escala', label: 'Ver Gráficos de Escala Real' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'ClaimReview',
          url: `${SITE_BASE}/meio_ambiente/mitos/${slug}/`,
          claimReviewed: tituloLimpo,
          datePublished: dataIso,
          inLanguage: 'pt-BR',
          author: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)', url: `${SITE_BASE}/` },
          reviewRating: {
            '@type': 'Rating',
            alternateName: m.veredito_label,
          },
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'meio_ambiente',
      categoria: 'Meio Ambiente — Mitos & Verdades',
      titulo: `${m.veredito_label}: ${tituloLimpo.slice(0, 72)}`,
      subtitulo: m.eixo_label,
      urlRel: `meio_ambiente/mitos/${slug}/`,
      urlAbs: `${SITE_BASE}/meio_ambiente/mitos/${slug}/`,
      priority: '0.85',
      changefreq: 'weekly',
    });
  }

  return { geradas, mitoSlugMap };
}

// ============================================================================
// 5. DIRETÓRIO GERAL (/diretorio/index.html)
// ============================================================================
function gerarPaginaDiretorio({ distDir, todasPaginas, artigos, dataIso }) {
  const porCategoria = new Map();
  for (const p of todasPaginas) {
    if (!porCategoria.has(p.categoria)) porCategoria.set(p.categoria, []);
    porCategoria.get(p.categoria).push(p);
  }

  const secoesHtml = [...porCategoria.entries()]
    .map(
      ([cat, lista]) => `
      <section class="ssg-card">
        <h2>${escHtml(cat)} (${lista.length})</h2>
        <div class="ssg-dir-grid">
          ${lista
            .map(
              (p) => `
            <a class="ssg-dir-link" href="../${escHtml(p.urlRel)}index.html">
              <strong>${escHtml(p.titulo)}</strong>
              <span>${escHtml(p.subtitulo)}</span>
            </a>`
            )
            .join('')}
        </div>
      </section>`
    )
    .join('');

  const artigosHtml = (artigos || []).length
    ? `<section class="ssg-card">
        <h2>Artigos Cidadãos Multimídia (${artigos.length})</h2>
        <div class="ssg-dir-grid">
          ${artigos
            .map(
              (a) => `
            <a class="ssg-dir-link" href="../artigos/${encodeURIComponent(a.id)}.html">
              <strong>${escHtml(a.titulo)}</strong>
              <span>${escHtml(a.data || '')} · ${escHtml(a.trilha_label || a.trilha || '')}</span>
            </a>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const html = renderLayoutSsg({
    titulo: 'Diretório Completo de Páginas & Links Diretos',
    descricao: `Acesse diretamente todas as ${todasPaginas.length} páginas estáticas do Portal Movimento Brasil Conhece (MBC): Estudos Econômicos, 27 Estados, Principais Municípios, Votações do Congresso, Parlamentares e Mitos de Meio Ambiente.`,
    urlRel: 'diretorio/index.html',
    depth: 1,
    moduloId: 'inicio',
    eyebrow: 'Mapa Completo do Portal · SEO & Links Diretos',
    h1: 'Diretório Completo de Páginas do Portal MBC',
    lead: `Todas as ${todasPaginas.length + (artigos?.length || 0)} páginas individuais pré-renderizadas dos 4 pilares em um só lugar — prontas para compartilhar direto ou indexar no Google e Gemini.`,
    breadcrumbs: [],
    kpis: [
      { valor: fmtNum(todasPaginas.length + (artigos?.length || 0)), rotulo: 'Páginas Estáticas Dedicadas', sub: 'URL limpa, HTML completo e Schema.org' },
      { valor: '4 pilares', rotulo: 'Economia · Emendas · Congresso · Meio Ambiente', sub: '100% interligados' },
      { valor: '27 UFs + Cidades', rotulo: 'Cobertura Territorial', sub: 'Com acesso direto ao Radar de Emendas' },
    ],
    ctaPrimary: { href: '../index.html', label: 'Voltar para a Busca Global →' },
    bodyHtml: `${secoesHtml}${artigosHtml}`,
    jsonLdNodes: [
      {
        '@type': 'CollectionPage',
        name: 'Diretório Completo — Movimento Brasil Conhece (MBC)',
        dateModified: dataIso,
        inLanguage: 'pt-BR',
      },
    ],
    dataIso,
  });

  gravarHtml(distDir, 'diretorio/index.html', html);
}

// ============================================================================
// 4B. PL PARTICIPATIVA — PÁGINAS DEDICADAS DAS PROPOSTAS-PILOTO CIDADÃS
// ============================================================================
function gerarPaginasPlParticipativa({ distDir, plPart, dataIso }) {
  const geradas = [];

  // Registrar as 5 subpáginas MPA dedicadas no sitemap e no Diretório Completo
  const subpaginasMpa = [
    { slug: 'caminhos', titulo: '4 Caminhos Constitucionais para Propor Lei & Propostas-Piloto', subtitulo: 'Compare e-Cidadania (Ideia 20k → SUG), CLP Câmara, Municipal (5%) e Federal (1%).' },
    { slug: 'rastreador', titulo: 'Rastreador de SUGs no Senado (CDH — 76 Sugestões ao Vivo)', subtitulo: 'Acompanhe relator, situação oficial e dias sem movimentação de cada SUG.' },
    { slug: 'construtor', titulo: 'Construtor Guiado de Minuta de PL (LC nº 95/1998) + Folha A4', subtitulo: 'Escreva sua proposta de lei com checagem constitucional e imprima a folha de assinaturas.' },
    { slug: 'calculadora', titulo: 'Calculadora Oficial de Assinaturas (Base TSE · 27 UFs)', subtitulo: 'Calcule 5% municipal ou 1% nacional + 0,3% em 5 estados com margem de +15%.' },
    { slug: 'glossario', titulo: 'Glossário Legislativo Participativo & Fontes Auditadas', subtitulo: 'Ideia vs. SUG, Iniciativa Privativa, Assunto Único e fontes oficiais SHA-256.' },
  ];
  for (const sub of subpaginasMpa) {
    if (fs.existsSync(path.join(distDir, 'pl_participativa', sub.slug, 'index.html'))) {
      geradas.push({
        pilar: 'pl_participativa',
        categoria: 'PL Participativa — Ferramentas & Propostas',
        titulo: sub.titulo,
        subtitulo: sub.subtitulo,
        urlRel: `pl_participativa/${sub.slug}/`,
        urlAbs: `${SITE_BASE}/pl_participativa/${sub.slug}/`,
        priority: '0.88',
        changefreq: 'weekly',
      });
    }
  }

  if (!plPart?.propostas_piloto?.length) return geradas;

  for (const p of plPart.propostas_piloto) {
    const slug = slugify(p.slug);
    if (!slug) continue;
    const rel = `pl_participativa/propostas/${slug}/index.html`;

    const artigosHtml = (p.artigos || []).map((a) => `<li>${escHtml(a)}</li>`).join('');
    const bodyHtml = `
      <div class="ssg-note">
        <strong>Proposta Cidadã em Consulta Aberta (Apartidária):</strong> texto técnico no padrão da Lei Complementar nº 95/1998, acompanhado de dados públicos auditados e contraponto equilibrado.
      </div>
      <section class="ssg-card">
        <h2>Ementa &amp; Justificativa Baseada em Dados Oficiais</h2>
        <p><strong>Ementa:</strong> ${escHtml(p.ementa)}</p>
        <p>${escHtml(p.justificativa_dados)}</p>
      </section>
      <section class="ssg-card">
        <h2>Minuta Articulada (Padrão LC nº 95/1998)</h2>
        <ol class="ssg-list">${artigosHtml}</ol>
      </section>
      <section class="ssg-card">
        <h2>Contraponto Equilibrado (Desafios Reais)</h2>
        <p>${escHtml(p.contraponto_equilibrado)}</p>
        <div class="ssg-pill-row" style="margin-top:14px">
          <a class="btn btn-primary" href="${escHtml(p.url_ecidadania)}" target="_blank" rel="noopener noreferrer">Apoiar / Protocolar no e-Cidadania (Gov.br) ↗</a>
          <a class="btn btn-secondary" href="../../construtor/index.html?proposta=${escHtml(slug)}">Personalizar no Construtor de PL →</a>
          <a class="btn btn-secondary" href="../../../${escHtml(p.fonte_dados_mbc)}">Ver dados oficiais no MBC →</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo: `Proposta de Lei Cidadã: ${p.titulo}`,
      descricao: p.resumo_cidadao,
      urlRel: rel,
      depth: 3,
      moduloId: 'pl_participativa',
      eyebrow: 'Pilar 5 · PL Participativa · Minuta Cidadã (LC 95/1998)',
      h1: p.titulo,
      lead: p.resumo_cidadao,
      breadcrumbs: [{ name: 'Propor Lei', href: 'pl_participativa/index.html', url: 'pl_participativa/index.html' }],
      kpis: [
        { valor: '20.000', rotulo: 'Apoios p/ virar SUG no Senado', sub: 'Via e-Cidadania (Gov.br)' },
        { valor: `${(p.artigos || []).length} artigos`, rotulo: 'Texto Articulado LC 95/98', sub: 'Pronto para consulta e protocolo' },
        { valor: '100% LGPD', rotulo: 'Zero coleta de CPF', sub: 'Apoio oficial direto no Senado' },
      ],
      ctaPrimary: { href: `../../construtor/index.html?proposta=${slug}`, label: 'Abrir no Construtor de PL / Folha A4 →' },
      ctaSecondary: { href: '../../rastreador/index.html', label: 'Ver Rastreador de SUGs' },
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'Article',
          headline: p.titulo,
          description: p.resumo_cidadao,
          dateModified: dataIso,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'pl_participativa',
      categoria: 'PL Participativa — Propostas Cidadãs',
      titulo: p.titulo,
      subtitulo: p.resumo_cidadao.slice(0, 110),
      urlRel: `pl_participativa/propostas/${slug}/`,
      urlAbs: `${SITE_BASE}/pl_participativa/propostas/${slug}/`,
      priority: '0.85',
      changefreq: 'weekly',
    });
  }

  return geradas;
}

// ============================================================================
// 4C. ARTIGOS ESPECIAIS DE ECONOMIA (China × Brasil — Poupança, Dívida, Reservas & Rating)
// ============================================================================
function gerarArtigoEspecialChinaBrasil({ distDir, dataIso }) {
  const repoRoot = path.resolve(distDir, '..', '..');
  const srcArtigoDir = path.join(repoRoot, 'saidas', 'artigos');
  const mdPath = path.join(srcArtigoDir, 'artigo_04_china_poupanca_divida_investimento.md');
  if (!fs.existsSync(mdPath)) return [];

  const slug = 'china-poupanca-divida';
  const rel = `artigos/${slug}/index.html`;
  const assetsDist = path.join(distDir, 'artigos', slug, 'assets');
  fs.mkdirSync(assetsDist, { recursive: true });

  const figsDir = path.join(srcArtigoDir, 'figuras_artigo_04');
  for (const fname of [
    'fig1_china_vs_brasil_poupanca_fbkf_tc.png',
    'fig2_mito_divida_china_vs_brasil.png',
    'fig3_reservas_escala_vs_pib_e_rating.png',
    'fig4_veredito_checagem_4_afirmacoes.png',
  ]) {
    const src = path.join(figsDir, fname);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(assetsDist, fname));
  }
  const csvSrc = path.join(srcArtigoDir, 'dados_artigo_04', 'painel_china_vs_brasil_1990_2026.csv');
  if (fs.existsSync(csvSrc)) fs.copyFileSync(csvSrc, path.join(assetsDist, 'painel_china_vs_brasil_1990_2026.csv'));
  const posterSrc = path.join(srcArtigoDir, 'videos_artigo_04', 'poster_artigo_04.jpg');
  if (fs.existsSync(posterSrc)) fs.copyFileSync(posterSrc, path.join(assetsDist, 'poster_artigo_04.jpg'));

  const figHtml = (fname, alt, caption) => `
    <figure style="margin:18px 0;padding:12px;background:#fafcfb;border:1px solid #dce4df;border-radius:12px">
      <img src="assets/${fname}" alt="${escHtml(alt)}" loading="lazy" style="width:100%;height:auto;display:block;border-radius:8px" />
      <figcaption style="margin-top:8px;font-size:.82rem;color:#586c77">${escHtml(caption)}</figcaption>
    </figure>`;

  const bodyHtml = `
    <div class="ssg-note">
      <strong>Veredito em 30 segundos (dados oficiais FMI, Banco Mundial, SAFE, BCB e Fitch/S&amp;P/Moody’s · 1990–2026*):</strong>
      na mesma metodologia do FMI, a dívida pública chinesa (<strong>96,3% em 2025 / 102,3% em 2026*</strong>; <strong>125%+</strong> com LGFVs) já é <strong>MAIOR</strong> que a brasileira (<strong>92,0% / 96,0% FMI</strong>; <strong>83,7% DBGG BCB</strong>). O verdadeiro abismo está no custo dos juros: com o mesmo déficit nominal (<strong>~8,5% PIB</strong>), a China gasta <strong>~0,95% PIB em juros</strong> (10 anos a <strong>1,54% a.a.</strong>) enquanto o Brasil gasta <strong>8,28% a 8,99% PIB</strong> (10 anos acima de <strong>14% a.a.</strong>).
    </div>

    <section class="ssg-card">
      <h2>Checagem Factual das 4 Afirmações (Linha por Linha)</h2>
      <p>Auditamos cada número usando sempre a <strong>mesma metodologia internacional</strong> (IMF World Economic Outlook, World Bank WDI, SAFE/PBoC e BCB/IBGE):</p>
      <div class="ssg-table-wrap">
        <table class="ssg-table">
          <thead>
            <tr>
              <th>Afirmação Viral</th>
              <th>Dado Oficial Auditado (China × Brasil)</th>
              <th>Veredito</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. “A China não precisa emitir títulos da dívida de forma recorrente...”</strong></td>
              <td>Dívida Bruta GG (FMI): <strong>China 96,3% (2025) / 102,3% (2026*)</strong> vs. <strong>Brasil 92,0% / 96,0%</strong> (83,7% DBGG BCB). Dívida Ampliada FMI (c/ LGFVs): <strong>China ~125%+ PIB</strong>. Emissões 2024–2026: <strong>¥ 1,0–1,3 tri/ano</strong> ultra-longos (20–50a) + <strong>¥ 3,9–4,4 tri/ano</strong> locais especiais + <strong>¥ 10 tri</strong> swap.</td>
              <td><span class="ssg-pill is-red">FALSO</span></td>
            </tr>
            <tr>
              <td><strong>2. “...pois tem 45% de poupança interna (Brasil 14%).”</strong></td>
              <td>Poupança Bruta WDI (2025): <strong>China 42,64%</strong> vs. <strong>Brasil 14,60%</strong>. Mas Crédito Privado (2024): <strong>China 194,3% PIB</strong> (2,6× o Brasil: 75,6%); Consumo das Famílias: <strong>China 40,0%</strong> vs. <strong>Brasil 63,4%</strong>. Poupança é espelho contábil <em>ex-post</em> de investimento + superávit externo + consumo reprimido.</td>
              <td><span class="ssg-pill is-amber">CAUSALIDADE INVERTIDA</span></td>
            </tr>
            <tr>
              <td><strong>3. “Tem US$ 3,4 tri de reservas (Brasil US$ 400 bi).”</strong></td>
              <td>Reservas WDI incl. ouro (2025): <strong>China US$ 3,75 tri</strong> (~US$ 3,4 tri divisas SAFE) vs. <strong>Brasil US$ 358,5 bi</strong> (~US$ 360 bi em 2026). <strong>Em % do PIB: China 19,49% vs. Brasil 16,86%</strong> (só 2,6 p.p. de diferença!). Cobertura: 11,9 vs. 8,4 meses de importação.</td>
              <td><span class="ssg-pill is-amber">ILUSÃO DE ESCALA</span></td>
            </tr>
            <tr>
              <td><strong>4. “Grau de investimento chinês é A (Brasil BB).”</strong></td>
              <td><strong>China:</strong> Fitch <strong>A</strong> <em>(rebaixada de A+ em abr/2025 exatamente por déficits crescentes e emissão acelerada de dívida!)</em>, S&amp;P <strong>A+</strong>, Moody’s <strong>A1</strong>. <strong>Brasil:</strong> S&amp;P <strong>BB</strong>, Fitch <strong>BB</strong>, Moody’s <strong>Ba1</strong>.</td>
              <td><span class="ssg-pill is-emerald">VERDADEIRO (C/ IRONIA)</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      ${figHtml('fig4_veredito_checagem_4_afirmacoes.png', 'Placar factual das 4 afirmações comparando China e Brasil em dados oficiais do FMI e Banco Mundial', 'Figura 1 — Resumo da checagem factual das 4 afirmações (FMI WEO, Banco Mundial WDI, SAFE, BCB e Fitch/S&P/Moody’s).')}
    </section>

    <section class="ssg-card">
      <h2>1. O Mito de que “a China Não Emite Dívida” — e o Verdadeiro Abismo dos Juros</h2>
      <p>Pela primeira vez em décadas, aplicando a <strong>mesma régua harmonizada do FMI (WEO)</strong>, a Dívida Bruta do Governo Geral chinês ultrapassou a brasileira: saltou de <strong>22,7% (2000)</strong> para <strong>96,3% (2025)</strong> e <strong>102,3% (2026*)</strong> — e supera <strong>125% do PIB</strong> incluindo veículos locais (LGFVs, FMI Artigo IV).</p>
      <p>Só entre 2024 e 2026, Pequim emitiu <strong>¥ 1,0 a ¥ 1,3 trilhão/ano</strong> em títulos soberanos especiais ultra-longos (20 a 50 anos), <strong>¥ 3,9 a ¥ 4,4 trilhões/ano</strong> em bônus especiais locais e um pacote de <strong>¥ 10 trilhões</strong> de refinanciamento. Alta poupança doméstica não elimina a emissão de títulos públicos — ao contrário, é o que permite absorvê-los a juros baixíssimos (<strong>1,54% a.a.</strong> em 10 anos).</p>
      <div class="ssg-table-wrap">
        <table class="ssg-table">
          <thead>
            <tr>
              <th>Indicador Financeiro-Fiscal (2025–2026*)</th>
              <th class="num">China</th>
              <th class="num">Brasil</th>
              <th>Diferença Estrutural</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Déficit Nominal do Governo Geral (FMI 2025)</td><td class="num"><strong>-8,57% PIB</strong></td><td class="num"><strong>-8,52% PIB</strong></td><td>Praticamente idêntico (0,05 p.p.)</td></tr>
            <tr><td>Despesa Pública com Juros (FMI / BCB 2026*)</td><td class="num"><strong>~0,95% PIB</strong></td><td class="num"><strong>8,28%–8,99% PIB</strong></td><td>Brasil paga ~9× mais juros em % PIB</td></tr>
            <tr><td>Juro do Título Soberano de 10 Anos (fim 2026)</td><td class="num"><strong>~1,54% a.a.</strong></td><td class="num"><strong>~14,0%–14,5% a.a.</strong></td><td>Diferencial de ~13 p.p.</td></tr>
            <tr><td>Crédito ao Setor Privado (2024, WDI)</td><td class="num"><strong>194,3% PIB</strong></td><td class="num"><strong>75,6% PIB</strong></td><td>China oferta 2,6× mais crédito produtivo</td></tr>
            <tr><td>Indústria de Transformação (2025, WDI)</td><td class="num"><strong>24,73% PIB</strong></td><td class="num"><strong>11,77% PIB</strong></td><td>Base industrial 2,1× maior</td></tr>
          </tbody>
        </table>
      </div>
      ${figHtml('fig2_mito_divida_china_vs_brasil.png', 'Evolução da dívida pública bruta FMI e despesa com juros na China e no Brasil', 'Figura 2 — Dívida Bruta do Governo Geral (FMI WEO 2000–2026*) e despesa pública com juros (% PIB): China vs. Brasil.')}
    </section>

    <section class="ssg-card">
      <h2>2. Poupança de 43% vs. 14%: Causalidade Invertida e o Consumo Reprimido</h2>
      <p>Na contabilidade nacional, <strong>Poupança Bruta ≡ Investimento (FBKF + Estoques) + Transações Correntes</strong>. Bancos não emprestam "poupança prévia": empréstimos criam depósitos e financiam o investimento primeiro (Keynes 1937 <em>Finance vs. Funding</em>; Bank of England 2014; BIS 2015), gerando renda e poupança <em>ex-post</em>. Na China, o crédito privado atingiu <strong>194,3% do PIB</strong>!</p>
      <p>Além disso, poupar ~43% do PIB é o espelho aritmético de <strong>comprimir o consumo das famílias a 40,0% do PIB</strong> (vs. <strong>63,4%</strong> no Brasil — correlação de <strong>r = -0,95</strong> nos dois países). Hoje, o próprio FMI e Pequim reconhecem esse excesso de poupança como causa de deflação, demanda interna fraca e sobrecapacidade industrial.</p>
      ${figHtml('fig1_china_vs_brasil_poupanca_fbkf_tc.png', 'Comparação histórica de poupança bruta, investimento FBKF e consumo das famílias na China e no Brasil', 'Figura 3 — Poupança Bruta, Investimento (FBKF) e Consumo das Famílias (% PIB, World Bank WDI 1995–2025): China vs. Brasil.')}
    </section>

    <section class="ssg-card">
      <h2>3. Reservas (US$ 3,4 tri vs. US$ 360 bi) e Rating (A vs. BB)</h2>
      <p>O PIB chinês (~US$ 19,6 tri) é <strong>8,5× maior</strong> que o brasileiro (~US$ 2,3 tri). Dividindo pelo tamanho de cada economia, as reservas são muito parecidas: <strong>19,49% do PIB na China vs. 16,86% no Brasil</strong> (8,4 a 11,9 meses de importação, ambos bem acima do piso do FMI). A vantagem externa real da China está no <strong>superávit em transações correntes (+3,77% vs. -2,96%)</strong>, na <strong>indústria (24,7% vs. 11,8%)</strong> e no <strong>controle de capitais</strong>.</p>
      <p>Já sobre o rating: em <strong>abril de 2025</strong>, a <strong>Fitch rebaixou a China de A+ para A exatamente devido aos déficits fiscais amplos (~8,5% PIB) e à emissão acelerada de dívida pública</strong> — fato que desmonta sozinho a tese de que Pequim não emite títulos recorrentemente.</p>
      ${figHtml('fig3_reservas_escala_vs_pib_e_rating.png', 'Reservas cambiais absolutas versus percentual do PIB e notas de crédito soberano de China e Brasil', 'Figura 4 — Ilusão de escala nas reservas cambiais (US$ absolutos vs. % do PIB) e notas soberanas (Fitch, S&P e Moody’s).')}
    </section>

    <div class="ssg-grid-2">
      <article class="ssg-card">
        <h2>O que a Lente Ortodoxa / NK Acerta (e Onde Limita)</h2>
        <p><strong>Acerta:</strong> mesmo emitindo em moeda própria, alavancagem total em ~310% do PIB e investimentos imobiliários/LGFVs improdutivos reduziram a eficiência do capital chinês e motivaram o rebaixamento da Fitch para <code>A</code>. Inflação baixa e credibilidade ajudam a sustentar juros de 1,5%.</p>
        <p><strong>Limite:</strong> erra ao explicar a China por <em>Fundos Emprestáveis</em> simples ("poupança prévia dispensa dívida"), ignorando dívida pública crescente (22,7% → 102,3% FMI) e crédito bancário de 194% do PIB.</p>
      </article>
      <article class="ssg-card">
        <h2>O que a Lente Heterodoxa / Estruturalista Acerta (e Onde Limita)</h2>
        <p><strong>Acerta:</strong> descreve corretamente que crédito bancário endógeno + emissão soberana a juros baixos financiaram a base industrial chinesa, gerando poupança <em>ex-post</em> — e que o gargalo fiscal brasileiro é a conta de juros (8,99% PIB).</p>
        <p><strong>Limite:</strong> não dá para copiar mecanicamente no Brasil sem olhar que a China tem deflação, consumo em 40% PIB, superávit externo (+3,8%) e controle de capitais, enquanto o Brasil opera com consumo em 63,4%, desemprego em 5,1% e déficit externo (-3,0%).</p>
      </article>
    </div>

    <section class="ssg-card">
      <h2>5 Lições Práticas, Dados Abertos &amp; Fontes Oficiais</h2>
      <ol class="ssg-list">
        <li><strong>A China emite trilhões em dívida todos os anos</strong> — o debate maduro é para que serve a dívida e quanto custa rolá-la.</li>
        <li><strong>Poupar 43% custou comprimir o consumo das famílias a 40% PIB</strong> — o Brasil precisa destravar crédito e baixar juros reais, não achatar consumo popular.</li>
        <li><strong>O nó brasileiro é juro real (9,2%) + spread (20,9 p.p.):</strong> mesmo déficit nominal (~8,5%), mas juros 9× maiores em % PIB.</li>
        <li><strong>Reservas do Brasil (~US$ 360 bi · 16,9% PIB) são sólidas;</strong> o desafio externo real é produtividade e reindustrialização.</li>
        <li><strong>Responsabilidade macroeconômica + política de crédito, obras e P&amp;D</strong> precisam caminhar juntas.</li>
      </ol>
      <p style="margin-top:12px;font-size:.86rem;color:#586c77">
        <strong>Fontes primárias:</strong> IMF World Economic Outlook (GGXWDG_NGDP, GGXCNL_NGDP) &amp; Article IV China (2024–2025) · World Bank WDI (1990–2025) · Fitch Ratings (abr/2025), S&amp;P, Moody’s · SAFE/PBoC/ChinaBond · BCB &amp; IBGE · Estudo 09 v2 Brasil Economia.
      </p>
      <div class="ssg-pill-row" style="margin-top:14px">
        <a class="btn btn-primary" href="../../economia/estudos/pluralismo-godley-moeda-endogena-fbkf/index.html">Ver Estudo 09 (Godley, Moeda Endógena &amp; FBKF) →</a>
        <a class="btn btn-secondary" href="../../economia/index.html?tab=tab-estudo06&amp;sec=secao-estudo09">Abrir Gráficos Interativos no Simulador →</a>
        <a class="btn btn-secondary" href="assets/painel_china_vs_brasil_1990_2026.csv" download>Baixar Painel CSV (1990–2026*)</a>
      </div>
    </section>
  `;

  const html = renderLayoutSsg({
    titulo: 'A China Não Emite Dívida Porque Poupa 45%? Checagem Profunda China × Brasil',
    descricao: 'Checagem com 35 anos de dados oficiais (FMI, Banco Mundial, SAFE, BCB e Fitch): na régua do FMI, a dívida chinesa (102,3% PIB) já supera a do Brasil (96,0%), e o abismo real está nos juros (1,54% vs 14%+).',
    urlRel: rel,
    depth: 2,
    moduloId: 'artigos',
    eyebrow: 'Checagem Econômica Especial · Artigo 04 · China × Brasil (1990–2026*)',
    h1: 'A China Não Emite Dívida Porque Poupa 45%? Checagem Profunda China × Brasil',
    lead: 'Auditamos 4 afirmações virais sobre dívida pública, poupança interna, reservas cambiais e rating soberano com 35 anos de dados oficiais do FMI, Banco Mundial, SAFE, BCB e Fitch — sob as lentes ortodoxa, heterodoxa e estruturalista.',
    breadcrumbs: [
      { name: 'Artigos', href: 'artigos/index.html', url: 'artigos/index.html' },
    ],
    kpis: [
      { valor: '102,3% vs 96,0%', rotulo: 'Dívida Bruta FMI (2026*)', sub: 'China já supera o Brasil (+125% c/ LGFVs)' },
      { valor: '0,95% vs 8,99%', rotulo: 'Despesa de Juros (% PIB)', sub: 'Juro 10a: 1,54% China vs 14%+ Brasil' },
      { valor: '19,5% vs 16,9%', rotulo: 'Reservas / PIB (2025)', sub: 'US$ 3,75 tri vs US$ 358,5 bi (escala 8,5×)' },
      { valor: '194,3% vs 75,6%', rotulo: 'Crédito Privado (% PIB)', sub: 'Poupança 43% = consumo em 40% PIB' },
    ],
    ctaPrimary: { href: '../../economia/estudos/pluralismo-godley-moeda-endogena-fbkf/index.html', label: 'Explorar Estudo 09 (Godley & Moeda Endógena) →' },
    ctaSecondary: { href: 'assets/painel_china_vs_brasil_1990_2026.csv', label: 'Baixar Dados Abertos (.CSV)' },
    bodyHtml,
    ogImage: `${SITE_BASE}/artigos/${slug}/assets/fig4_veredito_checagem_4_afirmacoes.png`,
    jsonLdNodes: [
      {
        '@type': 'Article',
        headline: 'A China Não Emite Dívida Porque Poupa 45%? Checagem Profunda China × Brasil',
        description: 'Checagem com 35 anos de dados oficiais (FMI, Banco Mundial, SAFE, BCB e Fitch) sobre dívida pública, poupança, reservas e rating.',
        image: `${SITE_BASE}/artigos/${slug}/assets/fig4_veredito_checagem_4_afirmacoes.png`,
        datePublished: '2026-12-26',
        dateModified: dataIso,
        inLanguage: 'pt-BR',
        isAccessibleForFree: true,
        author: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)', url: `${SITE_BASE}/` },
      },
    ],
    dataIso,
  });

  gravarHtml(distDir, rel, html);
  return [
    {
      pilar: 'economia',
      categoria: 'Checagens & Artigos Especiais de Economia',
      titulo: 'A China Não Emite Dívida Porque Poupa 45%? Checagem China × Brasil',
      subtitulo: 'Dívida FMI (102,3% vs 96,0%), Juros (1,54% vs 14%+), Poupança, Reservas (% PIB) e Rating Fitch.',
      urlRel: `artigos/${slug}/`,
      urlAbs: `${SITE_BASE}/artigos/${slug}/`,
      priority: '0.90',
      changefreq: 'weekly',
    },
  ];
}

function gerarPaginasComissoes({ distDir, cong, dataIso }) {
  const comissoes = cong?.data?.comissoes || [];
  if (!comissoes.length) return [];

  const pautasPath = path.resolve(distDir, '..', '..', 'legislativo', 'dados', 'coletas', 'comissoes_pautas_2026.json');
  let pautasPorCom = {};
  if (fs.existsSync(pautasPath)) {
    try {
      pautasPorCom = JSON.parse(fs.readFileSync(pautasPath, 'utf8')).por_comissao || {};
    } catch {
      pautasPorCom = {};
    }
  }

  const geradas = [];
  for (const c of comissoes) {
    const comSlug = `${c.casa}-${slugify(c.sigla)}`;
    const rel = `congresso/comissoes/${comSlug}/index.html`;
    const casaNome = c.casa === 'senado' ? 'Senado Federal' : 'Câmara dos Deputados';
    const pautaCom = pautasPorCom[c.comissao_id] || { reunioes: [], total_materias_principais: 0, total_itens_pauta: 0 };
    const reunioes = pautaCom.reunioes || [];

    const presTxt = c.presidente_nome
      ? `${c.presidente_nome} (${c.presidente_partido || 'S/P'}${c.presidente_uf ? `-${c.presidente_uf}` : ''})`
      : 'Não informado na API atual';
    const viceTxt = c.vice_presidente_nome
      ? `${c.vice_presidente_nome} (${c.vice_presidente_partido || 'S/P'}${c.vice_presidente_uf ? `-${c.vice_presidente_uf}` : ''})`
      : '—';

    const mems = c.membros || [];
    const seenTit = new Set();
    const titulares = mems.filter((m) => {
      if (String(m.cargo || '').toLowerCase().includes('suplente')) return false;
      const k = String(m.nome || '').toLowerCase();
      if (seenTit.has(k)) return false;
      seenTit.add(k);
      return true;
    });
    const seenSup = new Set();
    const suplentes = mems.filter((m) => {
      if (!String(m.cargo || '').toLowerCase().includes('suplente')) return false;
      const k = String(m.nome || '').toLowerCase();
      if (seenSup.has(k)) return false;
      seenSup.add(k);
      return true;
    });

    const reunioesHtml = reunioes.length
      ? reunioes
          .map((reu) => {
            const principais = (reu.itens || []).filter((i) => i.eh_materia_principal);
            const acessorios = (reu.itens || []).filter((i) => !i.eh_materia_principal);

            const renderItemPl = (it) => `
              <article class="com-pl-item">
                <div class="com-pl-head">
                  <div class="com-pl-title-row">
                    ${it.ordem ? `<span class="com-pl-ordem">${escHtml(it.ordem)}</span>` : ''}
                    <strong>${escHtml(it.identificacao)}</strong>
                    ${it.terminativo ? '<span class="com-pill-term">Apreciação terminativa / conclusiva</span>' : ''}
                    ${it.regime && !it.terminativo ? `<span class="ssg-pill">${escHtml(it.regime)}</span>` : ''}
                  </div>
                  ${it.url_proposicao ? `<a class="btn btn-sm btn-secondary" href="${escHtml(it.url_proposicao)}" target="_blank" rel="noopener noreferrer">Ver ficha oficial ↗</a>` : ''}
                </div>
                ${it.ementa ? `<p class="com-pl-ementa"><strong>Ementa:</strong> ${escHtml(it.ementa)}</p>` : ''}
                ${it.explicacao_cidada ? `<p class="com-pl-exp"><strong>Em linguagem simples:</strong> ${escHtml(it.explicacao_cidada)}</p>` : ''}
                <div class="com-pl-meta">
                  ${it.relator ? `<span><strong>Relator(a):</strong> ${escHtml(it.relator)}</span>` : ''}
                  ${it.autoria ? `<span><strong>Autoria:</strong> ${escHtml(it.autoria)}</span>` : ''}
                </div>
                ${it.relatorio ? `<p class="com-pl-res"><strong>Relatório:</strong> ${escHtml(it.relatorio)}</p>` : ''}
                ${it.resultado ? `<p class="com-pl-res is-result"><strong>Resultado:</strong> ${escHtml(it.resultado)}</p>` : ''}
              </article>`;

            const principaisHtml = principais.length
              ? `<div class="com-pl-list">${principais.map(renderItemPl).join('')}</div>`
              : '<p class="card-sub">Esta reunião tratou apenas de requerimentos administrativos ou audiências (veja abaixo).</p>';

            const acessoriosHtml = acessorios.length
              ? `<details class="com-req-details">
                  <summary>Ver ${acessorios.length} requerimento(s) / item(ns) administrativo(s) desta reunião</summary>
                  <div class="com-pl-list" style="margin-top:10px">${acessorios.map(renderItemPl).join('')}</div>
                </details>`
              : '';

            return `
              <section class="ssg-card com-reuniao-card">
                <div class="com-reuniao-head">
                  <div>
                    <span class="ssg-pill is-emerald">${escHtml(reu.data_dia)}</span>
                    <h3 style="margin:6px 0 2px;font-family:var(--font-serif);font-size:1.15rem">${escHtml(reu.titulo)}</h3>
                    <p style="margin:0;font-size:0.84rem;color:var(--muted)">${principais.length} projeto(s) de lei / matéria(s) · ${acessorios.length} requerimento(s)</p>
                  </div>
                  <a class="btn btn-sm" href="${escHtml(reu.url_reuniao)}" target="_blank" rel="noopener noreferrer">Abrir reunião oficial ↗</a>
                </div>
                ${principaisHtml}
                ${acessoriosHtml}
              </section>`;
          })
          .join('')
      : `<section class="ssg-card">
          <p style="margin:0;color:var(--ink-soft)">A API oficial não publicou pauta detalhada de reuniões recentes para esta comissão em 2026. Consulte as deliberações registradas abaixo ou a <a href="${escHtml(c.url_oficial)}" target="_blank" rel="noopener noreferrer">página oficial da comissão ↗</a>.</p>
        </section>`;

    const ativs2026 = (c.atividades_2026 || []).filter((a) => a.tipo === 'votacao');
    const votacoesHtml = ativs2026.length
      ? `<section class="ssg-card">
          <details ${reunioes.length === 0 ? 'open' : ''}>
            <summary style="cursor:pointer;font-weight:700;font-size:1rem;color:var(--emerald-dark)">Últimas votações registradas em 2026 (${ativs2026.length} listadas de ${fmtNum(c.votacoes_2026)} no ano)</summary>
            <div class="com-pl-list" style="margin-top:12px">
              ${ativs2026
                .map((a) => {
                  const u = String(a.url_oficial || '');
                  const lbl = u.includes('fichadetramitacao')
                    ? 'Abrir ficha da proposição (Câmara) ↗'
                    : u.includes('reuniao?reuniao=') || u.includes('evento-legislativo')
                      ? 'Abrir registro da reunião ↗'
                      : 'Abrir registro oficial ↗';
                  return `
                    <div class="com-pl-item">
                      <div class="com-pl-head">
                        <strong>${escHtml(a.data_dia)} · ${escHtml(a.proposicao_ident || a.titulo)}</strong>
                        <span class="ssg-pill">${escHtml(a.resultado || 'Registrada')}</span>
                      </div>
                      <p class="com-pl-ementa">${escHtml(a.descricao)}</p>
                      ${u ? `<div style="margin-top:6px"><a href="${escHtml(u)}" target="_blank" rel="noopener noreferrer">${lbl}</a></div>` : ''}
                    </div>`;
                })
                .join('')}
            </div>
          </details>
        </section>`
      : '';

    const membrosChipsHtml = titulares
      .slice(0, 60)
      .map((m) => {
        const inner = `${escHtml(m.nome)} <small>(${escHtml(m.partido || 'S/P')}${m.uf ? `-${escHtml(m.uf)}` : ''}${m.eh_lideranca ? ` · ${escHtml(m.cargo)}` : ''})</small>`;
        return m.url_perfil
          ? `<a class="ssg-pill${m.eh_lideranca ? ' is-gold' : ''}" href="${escHtml(m.url_perfil)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
          : `<span class="ssg-pill${m.eh_lideranca ? ' is-gold' : ''}">${inner}</span>`;
      })
      .join(' ');

    const bodyHtml = `
      <section class="ssg-card">
        <h2>Presidência &amp; Papel da Comissão</h2>
        <div class="ssg-grid-2" style="margin-top:10px">
          <div>
            <p style="margin:0 0 6px"><strong>Presidência atual:</strong> ${escHtml(presTxt)}</p>
            <p style="margin:0"><strong>Vice-Presidência:</strong> ${escHtml(viceTxt)}</p>
          </div>
          <div>
            <p style="margin:0 0 6px"><strong>Para que serve:</strong> ${escHtml(c.para_que_serve)}</p>
            <p style="margin:0;color:var(--muted)"><strong>Por que importa:</strong> ${escHtml(c.por_que_importa)}</p>
          </div>
        </div>
        ${
          mems.length
            ? `<details style="margin-top:14px;border-top:1px solid var(--border);padding-top:10px">
                <summary style="cursor:pointer;font-weight:700;color:var(--emerald-dark)">Ver membros atuais (${titulares.length} titular(es) · ${suplentes.length} suplente(s))</summary>
                <div class="ssg-pill-row" style="margin-top:10px">${membrosChipsHtml}</div>
                ${
                  suplentes.length
                    ? `<p style="margin:10px 0 0;font-size:0.84rem;color:var(--muted)"><strong>Suplentes (${suplentes.length}):</strong> ${suplentes
                        .slice(0, 40)
                        .map((m) => `${escHtml(m.nome)} (${escHtml(m.partido || 'S/P')}${m.uf ? `-${escHtml(m.uf)}` : ''})`)
                        .join(', ')}${suplentes.length > 40 ? '…' : ''}</p>`
                    : ''
                }
              </details>`
            : ''
        }
      </section>

      <h2 style="font-family:var(--font-serif);font-size:1.38rem;margin:22px 0 12px;color:var(--ink)">Reuniões Recentes de 2026 &amp; Projetos de Lei (PLs) em Pauta</h2>
      ${reunioesHtml}

      ${votacoesHtml}

      <section class="ssg-card">
        <h2>Comissões também propõem Emendas ao Orçamento?</h2>
        <p style="margin:0 0 12px;color:var(--ink-soft)">
          Sim — além de debater e aprovar Projetos de Lei, as comissões permanentes apresentam <strong>Emendas de Comissão (RP8)</strong>, que são indicações coletivas de recursos federais para áreas temáticas (diferentes das emendas individuais de cada parlamentar).
        </p>
        <div class="ssg-pill-row">
          <a class="btn btn-secondary" href="../../../emendas/index.html?tipo=comissao">Consultar Emendas de Comissão (RP8) no Radar →</a>
          <a class="btn" href="../index.html">← Voltar para todas as 46 Comissões</a>
        </div>
      </section>
    `;

    const html = renderLayoutSsg({
      titulo: `${c.sigla} — ${c.nome} (${casaNome})`,
      descricao: `Presidência atual (${presTxt}), membros, reuniões de 2026 e Projetos de Lei (PLs) debatidos e votados na ${c.sigla} (${casaNome}).`,
      urlRel: rel,
      depth: 3,
      moduloId: 'congresso',
      eyebrow: `Pilar 3 · ${casaNome} · ${c.tema_macro || 'Comissão Permanente'}`,
      h1: `${c.sigla} — ${c.nome}`,
      lead: `${c.para_que_serve} ${c.por_que_importa}`,
      breadcrumbs: [
        { name: 'Congresso', href: 'congresso/index.html', url: 'congresso/index.html' },
        { name: 'Comissões & Lideranças', href: 'congresso/comissoes/index.html', url: 'congresso/comissoes/' },
      ],
      kpis: [
        { valor: fmtNum(c.sessoes_2026), rotulo: 'Reuniões em 2026', sub: 'Deliberativas e audiências' },
        { valor: fmtNum(c.votacoes_2026), rotulo: 'Votações em 2026', sub: 'Deliberações oficiais' },
        { valor: fmtNum(pautaCom.total_materias_principais || 0), rotulo: 'PLs / Matérias nas pautas', sub: `${reunioes.length} reunião(ões) detalhada(s)` },
        { valor: fmtNum(c.total_membros), rotulo: 'Membros atuais', sub: `${titulares.length} titulares · ${suplentes.length} suplentes` },
      ],
      ctaPrimary: { href: '../index.html', label: '← Todas as 46 Comissões' },
      ctaSecondary: c.url_oficial ? { href: c.url_oficial, label: 'Página oficial da comissão ↗' } : null,
      bodyHtml,
      jsonLdNodes: [
        {
          '@type': 'WebPage',
          name: `${c.sigla} — ${c.nome} (${casaNome})`,
          description: c.para_que_serve,
          url: `${SITE_BASE}/congresso/comissoes/${comSlug}/`,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
        },
      ],
      dataIso,
    });

    gravarHtml(distDir, rel, html);
    geradas.push({
      pilar: 'congresso',
      categoria: 'Comissões Permanentes (Câmara & Senado)',
      titulo: `${c.sigla} — ${c.nome} (${c.casa === 'senado' ? 'Senado' : 'Câmara'})`,
      subtitulo: `${fmtNum(c.sessoes_2026)} reuniões · ${fmtNum(c.votacoes_2026)} votações · ${pautaCom.total_materias_principais || 0} PLs nas pautas recentes`,
      urlRel: `congresso/comissoes/${comSlug}/`,
      urlAbs: `${SITE_BASE}/congresso/comissoes/${comSlug}/`,
      priority: '0.84',
      changefreq: 'weekly',
    });
  }
  return geradas;
}

export function gerarTodasPaginasSsg({ distDir, sim, radar, cong, meioAmb, plPart, contrato, municipiosTodos, parlamentaresTodos, geradoEm }) {
  const dataIso = (geradoEm || new Date().toISOString()).slice(0, 10);

  const pagEco = gerarPaginasEconomia({ distDir, sim, dataIso });
  const pagArtEspecial = gerarArtigoEspecialChinaBrasil({ distDir, dataIso });
  const { geradas: pagEme } = gerarPaginasEmendas({ distDir, contrato, radar, municipiosTodos, parlamentaresTodos, dataIso });
  const { geradas: pagCong, propSlugMap } = gerarPaginasCongresso({ distDir, cong, meioAmb, dataIso });
  const pagComissoes = gerarPaginasComissoes({ distDir, cong, dataIso });
  const { geradas: pagAmb, mitoSlugMap } = gerarPaginasMeioAmbiente({ distDir, meioAmb, propSlugMap, dataIso });
  const pagPl = gerarPaginasPlParticipativa({ distDir, plPart, dataIso });

  const todasPaginas = [...pagEco, ...pagArtEspecial, ...pagAmb, ...pagPl, ...pagCong, ...pagComissoes, ...pagEme];
  gerarPaginaDiretorio({
    distDir,
    todasPaginas,
    artigos: contrato.artigos?.artigos || [],
    dataIso,
  });

  // Incluir o próprio diretório na lista de URLs para o sitemap
  const urlsSitemap = [
    {
      url: `${SITE_BASE}/diretorio/index.html`,
      lastmod: dataIso,
      changefreq: 'daily',
      priority: '0.85',
    },
    ...todasPaginas.map((p) => ({
      url: p.urlAbs,
      lastmod: dataIso,
      changefreq: p.changefreq,
      priority: p.priority,
    })),
  ];

  return {
    totalPaginasSsg: todasPaginas.length + 1,
    porPilar: {
      economia: pagEco.length,
      emendas: pagEme.length,
      congresso: pagCong.length + pagComissoes.length,
      meio_ambiente: pagAmb.length,
      pl_participativa: pagPl.length,
      diretorio: 1,
    },
    paginas: todasPaginas,
    urlsSitemap,
    propSlugMap: Object.fromEntries(propSlugMap),
    mitoSlugMap: Object.fromEntries(mitoSlugMap),
  };
}
