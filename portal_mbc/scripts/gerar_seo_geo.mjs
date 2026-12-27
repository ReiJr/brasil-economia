import fs from 'node:fs';
import path from 'node:path';

const SITE_BASE = 'https://brasilconhece.com.br';
const API_BASE = 'https://api.brasilconhece.com.br';

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escXml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtDataBr(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function fmtBi(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
  if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`;
  return `R$ ${Math.round(n).toLocaleString('pt-BR')}`;
}

function renderArtigoEstaticoHtml(artigo, todosArtigos) {
  const urlCanon = `${SITE_BASE}/artigos/${encodeURIComponent(artigo.id)}.html`;
  const hasGraf = Boolean(artigo.grafico_principal?.dados?.length >= 2);
  const ogImage = hasGraf
    ? `${SITE_BASE}/artigos/cards/${encodeURIComponent(artigo.id)}/infografico.jpg`
    : `${SITE_BASE}/artigos/cards/${encodeURIComponent(artigo.id)}/slide_01.jpg`;
  const dataIso = artigo.data || new Date().toISOString().slice(0, 10);
  const outros = (todosArtigos || []).filter((a) => a.id !== artigo.id).slice(0, 4);

  const midia = artigo.midia || {};
  const temReel = Boolean(artigo.roteiro_reels?.cenas?.length >= 3 && midia.reel_mp4_url);
  const posterAbs = `${SITE_BASE}/artigos/cards/${encodeURIComponent(artigo.id)}/reel_poster.jpg`;

  const graphNodes = [
    {
      '@type': 'NewsArticle',
      headline: artigo.titulo,
      description: artigo.subtitulo,
      datePublished: `${dataIso}T08:00:00-03:00`,
      dateModified: `${dataIso}T08:00:00-03:00`,
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      image: [ogImage],
      mainEntityOfPage: { '@type': 'WebPage', '@id': urlCanon },
      author: {
        '@type': 'Organization',
        name: 'Movimento Brasil Conhece (MBC)',
        url: `${SITE_BASE}/`,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Movimento Brasil Conhece (MBC)',
        url: `${SITE_BASE}/`,
        logo: { '@type': 'ImageObject', url: `${SITE_BASE}/assets/icon.svg` },
      },
      articleSection: artigo.trilha_label || artigo.trilha,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_BASE}/` },
        { '@type': 'ListItem', position: 2, name: 'Artigos Cidadãos', item: `${SITE_BASE}/artigos/index.html` },
        { '@type': 'ListItem', position: 3, name: artigo.titulo, item: urlCanon },
      ],
    },
  ];

  if (temReel) {
    graphNodes.push({
      '@type': 'VideoObject',
      name: `Reels MBC: ${artigo.titulo}`,
      description: artigo.subtitulo,
      thumbnailUrl: [posterAbs],
      uploadDate: `${dataIso}T08:00:00-03:00`,
      duration: `PT${artigo.roteiro_reels?.duracao_alvo_seg || 36}S`,
      contentUrl: midia.reel_mp4_url,
      inLanguage: 'pt-BR',
      publisher: { '@type': 'Organization', name: 'Movimento Brasil Conhece (MBC)' },
    });
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  };

  const destaquesHtml = (artigo.destaques_numericos || []).length
    ? `
      <div class="art-kpi-grid" aria-label="Números oficiais em destaque">
        ${artigo.destaques_numericos
          .slice(0, 4)
          .map(
            (d, i) => `
          <div class="art-kpi-card ${i === 0 ? 'is-gold' : ''}">
            <span class="art-kpi-val">${escHtml(d.valor)}</span>
            <span class="art-kpi-lbl">${escHtml(d.rotulo)}</span>
            <span class="art-kpi-ctx">${escHtml(d.contexto || '')}${d.fonte ? ` · ${escHtml(d.fonte)}` : ''}</span>
          </div>`
          )
          .join('')}
      </div>`
    : '';

  let mediaBlockHtml = '';
  if (hasGraf || temReel) {
    let chartPart = '';
    if (hasGraf) {
      const g = artigo.grafico_principal;
      const maxAbs = Math.max(...g.dados.map((d) => Math.abs(Number(d.valor || 0))), 1);
      const unidade = g.unidade || '';
      const infoRel = midia.infografico_rel || `cards/${encodeURIComponent(artigo.id)}/infografico.jpg`;
      chartPart = `
        <div class="art-chart-card" role="region" aria-label="${escHtml(g.titulo)}">
          <h2 class="art-chart-title">${escHtml(g.titulo)}</h2>
          ${g.subtitulo ? `<p class="art-chart-sub">${escHtml(g.subtitulo)}</p>` : ''}
          <div class="art-bars">
            ${g.dados
              .map((d) => {
                const val = Number(d.valor || 0);
                const pct = Math.max(4, Math.min(100, Math.round((Math.abs(val) / maxAbs) * 100)));
                const cls = d.destaque ? 'is-highlight' : val < 0 ? 'is-neg' : '';
                const vFmt = val.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
                return `
                  <div class="art-bar-row">
                    <span class="art-bar-lbl">${escHtml(d.label)}</span>
                    <div class="art-bar-track"><div class="art-bar-fill ${cls}" style="width:${pct}%"></div></div>
                    <span class="art-bar-val">${escHtml(vFmt)}${escHtml(unidade)}</span>
                  </div>`;
              })
              .join('')}
          </div>
          <div class="art-chart-foot">
            <span><strong>Fonte oficial:</strong> ${escHtml(g.fonte)}</span>
            <a href="${escHtml(infoRel)}" target="_blank" rel="noopener noreferrer">Baixar infográfico em HD (1200×675) ↗</a>
          </div>
        </div>`;
    }

    let reelPart = '';
    if (temReel) {
      const posterRel = midia.reel_poster_rel || `cards/${encodeURIComponent(artigo.id)}/reel_poster.jpg`;
      const cenasLi = (artigo.roteiro_reels.cenas || [])
        .map((c) => `<li><strong>${escHtml(c.titulo_tela)}:</strong> ${escHtml(c.narracao)}</li>`)
        .join('');
      reelPart = `
        <aside class="art-reel-box" aria-label="Resumo em vídeo Reels">
          <div class="art-reel-head">
            <span>▶ Reels · Resumo em vídeo</span>
            <span>~${escHtml(artigo.roteiro_reels?.duracao_alvo_seg || 36)}s</span>
          </div>
          <video class="art-reel-video" controls playsinline preload="none" poster="${escHtml(posterRel)}" aria-label="Vídeo explicativo: ${escHtml(artigo.titulo)}">
            <source src="${escHtml(midia.reel_mp4_url)}" type="video/mp4" />
            Seu navegador não suporta vídeo HTML5.
          </video>
          <details class="art-reel-transcript">
            <summary>Ler transcrição completa do vídeo</summary>
            <ol>${cenasLi}</ol>
          </details>
        </aside>`;
    }

    mediaBlockHtml = `<div class="art-media-grid ${reelPart ? '' : 'no-reel'}">${chartPart}${reelPart}</div>`;
  }

  const exemploHtml = artigo.exemplo_pratico?.passos_calculo?.length
    ? `
      <section class="art-example-card" aria-label="Exemplo prático no dia a dia">
        <h2>${escHtml(artigo.exemplo_pratico.titulo)}</h2>
        ${artigo.exemplo_pratico.cenario ? `<p style="margin:0 0 8px;font-size:0.93rem;color:var(--ink-soft)">${escHtml(artigo.exemplo_pratico.cenario)}</p>` : ''}
        <ul class="art-example-steps">
          ${artigo.exemplo_pratico.passos_calculo.map((p) => `<li>${escHtml(p)}</li>`).join('')}
        </ul>
        ${artigo.exemplo_pratico.conclusao ? `<p class="art-example-conclusion">${escHtml(artigo.exemplo_pratico.conclusao)}</p>` : ''}
      </section>`
    : '';

  const fluxoHtml = artigo.infografico_fluxo?.etapas?.length
    ? `
      <section class="art-flow-wrap" aria-label="Mapa de conexão com o portal">
        <h2 style="font-family:var(--font-serif);font-size:1.18rem;margin:0;color:var(--ink)">${escHtml(artigo.infografico_fluxo.titulo)}</h2>
        <div class="art-flow-grid">
          ${artigo.infografico_fluxo.etapas
            .map(
              (et) => `
            <div class="art-flow-step">
              <span class="art-flow-badge">${escHtml(et.passo)}. ${escHtml(et.pilar)}</span>
              <strong>${escHtml(et.titulo)}</strong>
              <p>${escHtml(et.descricao)}</p>
            </div>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const acoesPortalHtml = Array.isArray(artigo.acoes_no_portal) && artigo.acoes_no_portal.length
    ? `
      <section style="margin-top:22px" aria-label="Ações práticas no Portal MBC">
        <h2 style="font-family:var(--font-serif);font-size:1.18rem;margin:0;color:var(--emerald-dark)">O que você pode fazer agora no Portal MBC</h2>
        <div class="art-actions-grid">
          ${artigo.acoes_no_portal
            .map(
              (ac) => `
            <a class="art-action-card" href="${escHtml(ac.href)}">
              <span class="art-action-pilar">${escHtml(ac.pilar)}</span>
              <strong>${escHtml(ac.titulo)}</strong>
              <p>${escHtml(ac.descricao)}</p>
              <span class="art-action-cta">${escHtml(ac.cta || 'Abrir no Portal')} →</span>
            </a>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const secoesHtml = (artigo.secoes || [])
    .map(
      (s) => `
      <section style="margin-top:20px">
        <h2 style="font-family:var(--font-serif);font-size:1.3rem;margin:0 0 10px;color:var(--ink)">${escHtml(s.subtitulo)}</h2>
        ${(s.paragrafos || []).map((p) => `<p style="margin:0 0 12px;font-size:0.98rem;line-height:1.7;color:var(--ink-soft)">${escHtml(p)}</p>`).join('\n')}
      </section>`
    )
    .join('\n');

  const debateHtml =
    artigo.debate_economico?.visao_ortodoxa && artigo.debate_economico?.visao_heterodoxa
      ? `
      <section style="margin-top:22px" aria-label="Os dois lados do debate econômico">
        <h2 style="font-family:var(--font-serif);font-size:1.22rem;margin:0 0 12px">Os dois lados do debate econômico</h2>
        <div class="grid-2">
          <div style="background:var(--gold-soft);border-left:4px solid var(--gold);border-radius:10px;padding:14px 16px;font-size:0.92rem;color:#5c3b04">
            <strong style="display:block;margin-bottom:6px">Visão Ortodoxa / Novo-Keynesiana</strong>
            ${escHtml(artigo.debate_economico.visao_ortodoxa)}
          </div>
          <div style="background:var(--emerald-soft);border-left:4px solid var(--emerald);border-radius:10px;padding:14px 16px;font-size:0.92rem;color:#073829">
            <strong style="display:block;margin-bottom:6px">Visão Heterodoxa / Pós-Keynesiana</strong>
            ${escHtml(artigo.debate_economico.visao_heterodoxa)}
          </div>
        </div>
      </section>`
      : '';

  const passosHtml = (artigo.dica_cidada?.passos || [])
    .map((p) => `<li style="margin-bottom:6px">${escHtml(p)}</li>`)
    .join('');

  const linksHtml = (artigo.links_mbc || [])
    .map((l) => `<a class="btn btn-sm" href="${escHtml(l.href)}">${escHtml(l.label)} →</a>`)
    .join(' ');

  const fontesHtml = (artigo.fontes_oficiais || [])
    .map(
      (f) =>
        `<li><strong>${escHtml(f.sistema)}:</strong> ${escHtml(f.descricao || f.url)} · <code>SHA-256: ${escHtml(String(f.raw_sha256 || '').slice(0, 12))}…</code></li>`
    )
    .join('');

  const outrosHtml = outros
    .map(
      (a) => `
      <li>
        <a class="pulse-item" href="${encodeURIComponent(a.id)}.html">
          <div>
            <strong>${escHtml(a.titulo)}</strong>
            <small>${escHtml(fmtDataBr(a.data))} · ${escHtml(a.trilha_label || a.trilha)}</small>
          </div>
          <span class="pulse-val">Ler →</span>
        </a>
      </li>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#0b4f3a" />
  <meta name="description" content="${escHtml(artigo.subtitulo)}" />
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />
  <link rel="canonical" href="${escHtml(urlCanon)}" />
  <link rel="alternate" type="application/rss+xml" title="Movimento Brasil Conhece (MBC) — Artigos e Boletins" href="${SITE_BASE}/feed.xml" />
  <meta property="og:site_name" content="Movimento Brasil Conhece (MBC)" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escHtml(artigo.titulo)}" />
  <meta property="og:description" content="${escHtml(artigo.subtitulo)}" />
  <meta property="og:url" content="${escHtml(urlCanon)}" />
  <meta property="og:image" content="${escHtml(ogImage)}" />
  <meta property="article:published_time" content="${escHtml(dataIso)}T08:00:00-03:00" />
  <meta property="article:section" content="${escHtml(artigo.trilha_label || artigo.trilha)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(artigo.titulo)}" />
  <meta name="twitter:description" content="${escHtml(artigo.subtitulo)}" />
  <meta name="twitter:image" content="${escHtml(ogImage)}" />
  <title>${escHtml(artigo.titulo)} — Movimento Brasil Conhece (MBC)</title>
  <link rel="icon" type="image/svg+xml" href="../assets/icon.svg" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../mbc-shell.css" />
  <link rel="stylesheet" href="../mbc-design-system.css" />
  <link rel="stylesheet" href="../styles.css" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="hero" style="padding:36px 0 42px">
    <div class="container">
      <div class="hero-eyebrow">
        <span class="hero-dot" aria-hidden="true"></span>
        <span>${escHtml(artigo.trilha_label || artigo.trilha)} · ${escHtml(fmtDataBr(artigo.data))} · ${escHtml(artigo.tempo_leitura_min || 3)} min de leitura</span>
      </div>
      <h1 style="max-width:24ch">${escHtml(artigo.titulo)}</h1>
      <p class="hero-lead" style="margin-bottom:0">${escHtml(artigo.subtitulo)}</p>
    </div>
  </header>

  <main id="conteudo-principal">
    <section class="section">
      <div class="container" style="max-width:880px">
        <nav aria-label="Navegação estrutural" style="margin-bottom:16px;font-size:0.84rem;color:var(--muted)">
          <a href="../index.html">Início</a> › <a href="index.html">Artigos Cidadãos</a> › <span>${escHtml(artigo.trilha_label || artigo.trilha)}</span>
        </nav>

        <article class="card" style="padding:26px">
          ${destaquesHtml}
          ${mediaBlockHtml}
          ${secoesHtml}
          ${exemploHtml}
          ${fluxoHtml}
          ${debateHtml}

          ${passosHtml ? `
          <div style="margin-top:22px;background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:18px">
            <h2 style="font-family:var(--font-serif);font-size:1.12rem;margin:0 0 10px;color:var(--emerald-dark)">${escHtml(artigo.dica_cidada?.titulo || 'O que você pode fazer hoje')}</h2>
            <ul style="margin:0;padding-left:20px;font-size:0.93rem;color:var(--ink-soft);line-height:1.65">${passosHtml}</ul>
          </div>` : ''}

          ${acoesPortalHtml}

          <div style="margin-top:18px;background:var(--surface-warm);border-left:4px solid var(--gold-bright);border-radius:10px;padding:14px 16px;font-size:0.94rem;color:var(--ink)">
            <strong>Para refletir:</strong> ${escHtml(artigo.pergunta_reflexao)}
          </div>

          ${!acoesPortalHtml && linksHtml ? `<div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap">${linksHtml} <a class="btn btn-primary btn-sm" href="index.html">Ver todos os artigos →</a></div>` : `<div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary btn-sm" href="index.html">Ver todos os artigos →</a></div>`}

          <div style="margin-top:22px;padding-top:16px;border-top:1px solid var(--border);font-size:0.82rem;color:var(--muted)">
            <p style="margin:0 0 8px"><strong>Selo Editorial MBC:</strong> ${escHtml(artigo.nota_editorial)}</p>
            <ul style="margin:0;padding-left:18px;line-height:1.6">${fontesHtml}</ul>
          </div>
        </article>

        ${outrosHtml ? `
        <div class="card" style="margin-top:22px">
          <h2 style="font-family:var(--font-serif);font-size:1.16rem;margin:0 0 12px">Leia também no Movimento Brasil Conhece</h2>
          <ul class="pulse-list">${outrosHtml}</ul>
        </div>` : ''}
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-meta" style="margin-top:0;padding-top:0;border-top:0">
        <span>Movimento Brasil Conhece (MBC) · Dados públicos abertos e auditáveis</span>
        <div class="footer-social-inline">
          <a href="https://www.instagram.com/brasilconhece/" target="_blank" rel="noopener noreferrer">Instagram (@brasilconhece)</a>
          <a href="https://web.facebook.com/profile.php?id=61597716248233" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="index.html">← Todos os Artigos</a>
        </div>
      </div>
    </div>
  </footer>

  <script src="../mbc-nav-manifest.js"></script>
  <script src="../mbc-shell.js" data-mbc-module="artigos" data-mbc-root="../"></script>
</body>
</html>
`;
}

export function gerarPacoteSeoGeo({ distDir, contrato, geradoEm, ssg = null, mpa = null }) {
  const dataHoje = (geradoEm || new Date().toISOString()).slice(0, 10);
  const artigos = contrato.artigos?.artigos || [];
  const boletins = contrato.boletins?.boletins || [];
  const resumo = contrato.resumo || {};
  const ecoKpis = resumo.economia?.kpis || {};

  // 1. Gerar páginas HTML estáticas dedicadas para cada artigo (/artigos/<id>.html)
  const artigosDir = path.join(distDir, 'artigos');
  fs.mkdirSync(artigosDir, { recursive: true });
  const paginasArtigos = [];
  for (const a of artigos) {
    if (a.url_dedicada) continue;
    const fname = `${a.id}.html`;
    fs.writeFileSync(path.join(artigosDir, fname), renderArtigoEstaticoHtml(a, artigos), 'utf8');
    paginasArtigos.push({
      id: a.id,
      url: `${SITE_BASE}/artigos/${encodeURIComponent(a.id)}.html`,
      lastmod: a.data || dataHoje,
    });
  }

  // 2. Gerar robots.txt (padrão RFC 9309 com Disallow vazio + Allow explícito para Google Search, Gemini, ChatGPT, Claude e Perplexity)
  const robotsTxt = [
    '# Movimento Brasil Conhece (MBC) — Dados públicos abertos e auditáveis',
    '# Indexação e grounding explicitamente permitidos para buscadores e assistentes de IA (Google, Gemini, ChatGPT, Claude, Perplexity).',
    'User-agent: *',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: Google-CloudVertexBot',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: GoogleOther',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Disallow:',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Disallow:',
    'Allow: /',
    '',
    `Sitemap: ${SITE_BASE}/sitemap.xml`,
    `# Diretório para LLMs / IA: ${SITE_BASE}/llms.txt`,
    `# Base completa para LLMs / IA: ${SITE_BASE}/llms-full.txt`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

  // 3. Gerar sitemap.xml completo
  const urlsFixas = [
    { url: `${SITE_BASE}/`, lastmod: dataHoje, changefreq: 'daily', priority: '1.0' },
    { url: `${SITE_BASE}/economia/index.html`, lastmod: dataHoje, changefreq: 'weekly', priority: '0.9' },
    { url: `${SITE_BASE}/emendas/index.html`, lastmod: dataHoje, changefreq: 'daily', priority: '0.9' },
    { url: `${SITE_BASE}/congresso/index.html`, lastmod: dataHoje, changefreq: 'daily', priority: '0.9' },
    ...(contrato.pilares_extras || []).flatMap((px) => {
      const pxDir = path.join(distDir, px.id);
      const htmls = fs.existsSync(pxDir)
        ? fs
            .readdirSync(pxDir, { withFileTypes: true })
            .filter((e) => e.isFile() && e.name.endsWith('.html'))
            .map((e) => `${px.id}/${e.name}`)
            .sort()
        : [px.url];
      return htmls.map((rel) => ({
        url: `${SITE_BASE}/${rel}`,
        lastmod: dataHoje,
        changefreq: 'daily',
        priority: rel.endsWith('/index.html') ? '0.9' : '0.85',
      }));
    }),
    { url: `${SITE_BASE}/artigos/index.html`, lastmod: dataHoje, changefreq: 'daily', priority: '0.9' },
    { url: `${SITE_BASE}/boletins/index.html`, lastmod: dataHoje, changefreq: 'daily', priority: '0.8' },
    { url: `${SITE_BASE}/quem-somos/index.html`, lastmod: dataHoje, changefreq: 'weekly', priority: '0.9' },
    { url: `${SITE_BASE}/sobre/index.html`, lastmod: dataHoje, changefreq: 'weekly', priority: '0.7' },
    { url: `${SITE_BASE}/llms.txt`, lastmod: dataHoje, changefreq: 'daily', priority: '0.6' },
    { url: `${SITE_BASE}/feed.xml`, lastmod: dataHoje, changefreq: 'daily', priority: '0.6' },
  ];

  const todasUrls = [
    ...urlsFixas,
    ...(mpa?.urlsSitemap || []),
    ...paginasArtigos.map((p) => ({
      url: p.url,
      lastmod: p.lastmod,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...(ssg?.urlsSitemap || []),
  ];

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...todasUrls.map(
      (u) =>
        `  <url>\n    <loc>${escXml(u.url)}</loc>\n    <lastmod>${escXml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  // 4. Gerar feed.xml (RSS 2.0) com Artigos Diários e Boletins
  const itensFeed = [
    ...artigos.map((a) => ({
      title: a.titulo,
      link: `${SITE_BASE}/artigos/${encodeURIComponent(a.id)}.html`,
      guid: `${SITE_BASE}/artigos/${encodeURIComponent(a.id)}.html`,
      description: `${a.subtitulo} — ${a.pergunta_reflexao || ''}`.trim(),
      category: a.trilha_label || a.trilha || 'Artigo Cidadão',
      pubDate: new Date(`${a.data || dataHoje}T11:00:00Z`).toUTCString(),
    })),
    ...boletins.map((b) => ({
      title: `Boletim MBC: ${b.titulo}`,
      link: `${SITE_BASE}/boletins/index.html#${encodeURIComponent(b.id)}`,
      guid: `${SITE_BASE}/boletins/index.html#${encodeURIComponent(b.id)}`,
      description: b.subtitulo || b.tema || '',
      category: 'Boletim Cross-Pilar',
      pubDate: new Date(geradoEm || Date.now()).toUTCString(),
    })),
  ];

  const feedXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Movimento Brasil Conhece (MBC) — Artigos Cidadãos e Boletins</title>',
    `    <link>${SITE_BASE}/</link>`,
    `    <atom:link href="${SITE_BASE}/feed.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Portal cívico aberto, apartidário e auditável sobre Economia Brasileira, Emendas Parlamentares e Congresso Nacional.</description>',
    '    <language>pt-BR</language>',
    `    <lastBuildDate>${new Date(geradoEm || Date.now()).toUTCString()}</lastBuildDate>`,
    ...itensFeed.map(
      (it) =>
        `    <item>\n      <title>${escXml(it.title)}</title>\n      <link>${escXml(it.link)}</link>\n      <guid isPermaLink="true">${escXml(it.guid)}</guid>\n      <category>${escXml(it.category)}</category>\n      <pubDate>${escXml(it.pubDate)}</pubDate>\n      <description>${escXml(it.description)}</description>\n    </item>`
    ),
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'feed.xml'), feedXml, 'utf8');

  // 5. Gerar llms.txt (índice enxuto padrão aberto para Gemini, ChatGPT, Claude e Perplexity)
  const llmsTxt = [
    '# Movimento Brasil Conhece (MBC)',
    '',
    '> Portal cívico brasileiro aberto, apartidário e 100% auditável que reúne Economia Brasileira (1989–2026*), Radar de Emendas Parlamentares, Dia Legislativo Federal (Congresso Nacional) e Artigos Cidadãos diários baseados exclusivamente em fontes oficiais (IBGE, BCB, Tesouro Nacional, CGU, Transferegov, PNCP, TCE-SP, Câmara dos Deputados e Senado Federal).',
    '',
    '## Dados Oficiais Carregados Agora',
    `- **Atualizado em:** ${dataHoje}`,
    `- **Economia (1989–2026*):** DBGG ${ecoKpis.dbgg_2026_out_pct ?? '—'}% do PIB | Juro real ex-post ${ecoKpis.juro_real_2026_out_pct ?? '—'}% | Primário RTN ${ecoKpis.primario_rtn_2026_pct_pib ?? '—'}% PIB | Desocupação ${ecoKpis.desocupacao_2026_out_pct ?? '—'}% | 10 estudos auditados (incl. Equipe Trabuco / Lula IV e Estudo 10 · Ponte Empírica Fiscal × Juros) + Projeções 2027–2036 (9 cenários, SFC vs. NK vs. Âncora Empírica)`,
    `- **Emendas Parlamentares:** ${fmtNum(resumo.emendas?.total_emendas)} emendas | ${fmtBi(resumo.emendas?.total_alocado)} alocados | ${fmtNum(resumo.emendas?.total_municipios)} municípios | ${fmtNum(resumo.emendas?.total_parlamentares)} parlamentares | ${fmtNum(resumo.emendas?.total_lacunas)} lacunas objetivas | ${fmtNum(resumo.emendas?.total_minutas_lai)} minutas LAI`,
    `- **Congresso Nacional:** ${fmtNum(resumo.congresso?.total_votacoes)} votações auditadas | ${fmtNum(resumo.congresso?.total_votos_individuais)} votos nominais | ${fmtNum(resumo.congresso?.total_parlamentares)} parlamentares | ${fmtNum(resumo.congresso?.total_vinculados_emendas)} cruzados com Emendas`,
    '',
    '## Páginas Principais',
    `- [Portal Inicial MBC](${SITE_BASE}/): Busca global unificada e visão dos 4 pilares`,
    `- [Diretório Completo de Páginas & Links Diretos](${SITE_BASE}/diretorio/index.html): ${ssg?.totalPaginasSsg || 0} páginas estáticas dedicadas (8 estudos de Economia, 27 UFs, principais municípios, proposições/votações do Congresso, Top 60 parlamentares e 8 Mitos de Meio Ambiente)`,
    `- [Economia Brasileira & Simulador v6.2 (1989–2036)](${SITE_BASE}/economia/index.html): 8 estudos (incl. Equipe Trabuco 2027 e Banco Central), Teste de Perfil, Lente Econômica, Big Numbers e gráficos editoriais`,
    `- [Radar Consultivo de Emendas & Transparência](${SITE_BASE}/emendas/index.html): Consulta por cidade, UF, parlamentar, partido e minutas LAI`,
    `- [Dia Legislativo Federal — Congresso Hoje](${SITE_BASE}/congresso/index.html): Pauta do plenário, votações nominais e cruzamento Votos × Emendas`,
    ...(contrato.pilares_extras || []).map(
      (px) => `- [${px.titulo}](${SITE_BASE}/${px.url}): ${px.descricao}`
    ),
    `- [Artigos Cidadãos Multimídia (Seg/Qua/Sex)](${SITE_BASE}/artigos/index.html): Análises aprofundadas com gráficos reais, exemplos práticos e vídeos curtos (Reels)`,
    `- [Boletins Cross-Pilar](${SITE_BASE}/boletins/index.html): Sínteses determinísticas ligando os 3 pilares com SHA-256`,
    `- [Quem Somos — Missão, Independência e Contribuições](${SITE_BASE}/quem-somos/index.html): Identidade institucional do Movimento Brasil Conhece (MBC), princípios apartidários, governança aberta e como colaborar`,
    `- [Metodologia, Protocolos & API Aberta](${SITE_BASE}/sobre/index.html): Regras anti-viés, não-acusação, LGPD e documentação técnica`,
    '',
    '## Quem Somos (Resumo Institucional)',
    '- **Natureza:** Iniciativa cívica brasileira independente, gratuita, de código aberto (MIT / CC BY 4.0), sem vínculo partidário ou governamental e 100% livre de anúncios e rastreadores.',
    '- **Propósito:** Democratizar o acesso aos dados públicos oficiais do Brasil em linguagem clara, conectando Economia, Emendas Parlamentares e Congresso Nacional.',
    '- **Código-fonte aberto:** https://github.com/ReiJr/brasil-economia',
    '- **Contribuições:** Abertas a cidadãos, desenvolvedores, economistas, professores e pesquisadores via contato@brasilconhece.com.br ou GitHub.',
    '',
    '## Artigos Cidadãos Recentes (HTML estático indexável)',
    ...artigos.map((a) => {
      const aUrl = a.url_dedicada ? `${SITE_BASE}/artigos/${a.url_dedicada.replace(/index\.html$/, '')}` : `${SITE_BASE}/artigos/${encodeURIComponent(a.id)}.html`;
      return `- [${a.titulo} (${fmtDataBr(a.data)})](${aUrl}): ${a.subtitulo}`;
    }),
    '',
    ...(ssg?.paginas?.length
      ? [
          '## Páginas Estáticas Diretas em Destaque (SSG — 4 Pilares)',
          ...ssg.paginas
            .filter(
              (p) =>
                p.pilar === 'economia' ||
                p.pilar === 'meio_ambiente' ||
                p.categoria === 'Modalidades / Tipos de Emenda' ||
                (p.categoria === 'Emendas por Área / Função' && p.priority === '0.85')
            )
            .map((p) => `- [${p.titulo}](${p.urlAbs}): ${p.subtitulo}`),
          '',
        ]
      : []),
    '## API Aberta, MCP Server & Base Completa para IA',
    `- [Base Completa em Texto para LLMs (llms-full.txt)](${SITE_BASE}/llms-full.txt)`,
    `- [Feed RSS 2.0](${SITE_BASE}/feed.xml)`,
    `- [Catálogo API v1 (JSON)](${SITE_BASE}/api/v1/catalog.json)`,
    `- [Resumo KPIs (JSON)](${SITE_BASE}/api/v1/resumo.json)`,
    `- [OpenAPI 3.1 (ChatGPT Actions / SDKs)](${SITE_BASE}/api/v1/openapi.json)`,
    `- **MCP Server Somente-Leitura (Streamable HTTP, 15 tools determinísticas):** \`${API_BASE}/mcp\``,
    '',
    '## Canais Oficiais & Licença',
    '- Instagram: https://www.instagram.com/brasilconhece/',
    '- Facebook: https://web.facebook.com/profile.php?id=61597716248233',
    '- Contato institucional: contato@brasilconhece.com.br',
    '- Código: MIT | Conteúdo e dados derivados: CC BY 4.0 (sempre citar a fonte primária oficial).',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');

  // 6. Gerar llms-full.txt (conteúdo integral estruturado para indexação por Gemini / AI Search)
  const topMunicipios = (contrato.emendas?.top_municipios || []).slice(0, 15);
  const votacoesRecentes = (contrato.congresso?.votacoes_recentes || []).slice(0, 12);
  const llmsFullTxt = [
    llmsTxt,
    '---',
    '',
    '## Estudos Econômicos Auditados (1989–2036)',
    ...(contrato.economia?.estudos || []).map((e) => `- **${e.titulo}** (${SITE_BASE}/${e.url}): ${e.resumo}`),
    '',
    '## Principais Municípios Rastreados no Radar de Emendas',
    ...topMunicipios.map(
      (m) => `- **${m.nome} (${m.uf})** [IBGE ${m.codigo_ibge}]: ${fmtNum(m.total_emendas)} emenda(s), ${fmtBi(m.valor_repassado)} repassados`
    ),
    '',
    '## Votações Recentes Auditadas no Congresso Nacional',
    ...votacoesRecentes.map(
      (v) =>
        `- **${v.proposicao || 'Votação'} (${v.casa === 'senado' ? 'Senado' : 'Câmara'}, ${v.data_dia || '—'})**: ${v.ementa || v.resultado_texto || 'Sem ementa'} | Placar: ${v.tipo_votacao === 'nominal' ? `Sim ${v.placar_sim} × ${v.placar_nao} Não` : 'Simbólica'}`
    ),
    '',
    '## Acervo Integral de Artigos Cidadãos Diários',
    ...artigos.flatMap((a) => [
      `### ${a.titulo} (${fmtDataBr(a.data)} · ${a.trilha_label || a.trilha})`,
      `URL: ${SITE_BASE}/artigos/${encodeURIComponent(a.id)}.html`,
      '',
      a.subtitulo,
      '',
      ...(a.secoes || []).flatMap((s) => [`#### ${s.subtitulo}`, ...(s.paragrafos || []), '']),
      ...(a.debate_economico?.visao_ortodoxa
        ? [
            `**Visão Ortodoxa / Novo-Keynesiana:** ${a.debate_economico.visao_ortodoxa}`,
            `**Visão Heterodoxa / Pós-Keynesiana:** ${a.debate_economico.visao_heterodoxa}`,
            '',
          ]
        : []),
      `**Para refletir:** ${a.pergunta_reflexao}`,
      `**Nota editorial:** ${a.nota_editorial}`,
      '',
    ]),
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'llms-full.txt'), llmsFullTxt, 'utf8');

  return {
    totalUrlsSitemap: todasUrls.length,
    totalPaginasArtigosEstaticas: paginasArtigos.length,
    totalItensRss: itensFeed.length,
  };
}
