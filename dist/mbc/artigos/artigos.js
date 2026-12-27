/* ============================================================================
   Movimento Brasil Conhece (MBC) — Vitrine Editorial de Artigos (UX/UI Limpo)
   Princípios aplicados (Nexo · OWID · Lei de Hick · Progressive Disclosure):
   - 1 Edição em Destaque no topo (capa visual + 3 números-chave + CTA direto)
   - Grade editorial limpa em 2 colunas (sem despejar 9 artigos inteiros abertos)
   - Cada artigo abre na sua página dedicada completa (SEO + leitura confortável)
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.MBC_PORTAL_DATA;
  const cont = document.getElementById('lista-artigos-completos');
  const filtrosEl = document.getElementById('filtros-trilha-artigos');
  const buscaEl = document.getElementById('busca-artigos');
  const resumoEl = document.getElementById('resumo-filtro-artigos');
  if (!cont) return;

  let trilhaAtiva = '';

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function norm(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function fmtDataBr(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function getArtigoHref(a) {
    return a.url_dedicada ? a.url_dedicada : `${encodeURIComponent(a.id)}.html`;
  }

  function getCapaRel(a) {
    if (a.capa_rel) return a.capa_rel;
    if (a.midia?.infografico_rel) return a.midia.infografico_rel;
    if (a.midia?.reel_poster_rel) return a.midia.reel_poster_rel;
    return `cards/${encodeURIComponent(a.id)}/slide_01.jpg`;
  }

  function renderMiniKpis(art, max = 3) {
    const arr = (art.destaques_numericos || []).slice(0, max);
    if (!arr.length) return '';
    return `
      <div class="art-kpi-mini-row" aria-label="Números em destaque">
        ${arr
          .map(
            (d) => `
          <div class="art-kpi-mini">
            <strong>${esc(d.valor)}</strong>
            <span>${esc(d.rotulo)}</span>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function renderDestaqueTopo(a) {
    const href = getArtigoHref(a);
    const capa = getCapaRel(a);
    const selos = a.selos?.length
      ? a.selos.map((s) => `<span class="status-badge status-ativo">${esc(s)}</span>`).join('')
      : a.versao_schema === '2.0.0' || a.grafico_principal
        ? '<span class="status-badge status-ativo">Gráfico + Reels</span>'
        : '';

    return `
      <article class="card art-featured-card" id="${esc(a.id)}">
        <div class="art-featured-grid">
          <div class="art-featured-body">
            <div class="art-meta-row">
              <span class="status-badge status-breve">Edição em destaque</span>
              <span class="status-badge status-ativo">${esc(a.trilha_label || a.trilha)}</span>
              ${selos}
              <span class="art-meta-date">${esc(fmtDataBr(a.data))} · ${esc(a.tempo_leitura_min || 5)} min de leitura</span>
            </div>
            <h2 class="art-featured-title">
              <a href="${esc(href)}">${esc(a.titulo)}</a>
            </h2>
            <p class="art-featured-sub">${esc(a.subtitulo)}</p>
            ${renderMiniKpis(a, 3)}
            <div class="art-card-actions">
              <a class="btn btn-primary" href="${esc(href)}">Ler artigo completo →</a>
              <button type="button" class="btn btn-sm btn-share-art" data-id="${esc(a.id)}">Compartilhar</button>
              <button type="button" class="btn btn-sm btn-copy-art-wpp" data-id="${esc(a.id)}">Copiar p/ WhatsApp</button>
            </div>
          </div>
          <a class="art-featured-media" href="${esc(href)}" aria-label="Abrir artigo: ${esc(a.titulo)}">
            <img src="${esc(capa)}" alt="Ilustração de capa: ${esc(a.titulo)}" loading="eager" onerror="this.parentElement.style.display='none'" />
          </a>
        </div>
      </article>`;
  }

  function renderCardCompacto(a) {
    const href = getArtigoHref(a);
    const ehMultimidia = a.versao_schema === '2.0.0' || Boolean(a.grafico_principal) || Boolean(a.eh_especial);
    const seloExtra = a.eh_especial
      ? '<span class="art-pill-tag is-gold">Checagem + 4 Gráficos</span>'
      : ehMultimidia
        ? '<span class="art-pill-tag">Gráfico + Vídeo</span>'
        : '';
    const kpis = (a.destaques_numericos || []).slice(0, 3);
    const previaHtml = kpis.length
      ? `
        <details class="art-quick-preview">
          <summary>Ver números-chave (${kpis.length})</summary>
          <ul>
            ${kpis.map((k) => `<li><strong>${esc(k.valor)}</strong> — ${esc(k.rotulo)}</li>`).join('')}
          </ul>
        </details>`
      : '';

    return `
      <article class="card art-card-compact" id="${esc(a.id)}">
        <div class="art-meta-row">
          <span class="status-badge status-ativo">${esc(a.trilha_label || a.trilha)}</span>
          ${seloExtra}
          <span class="art-meta-date">${esc(fmtDataBr(a.data))} · ${esc(a.tempo_leitura_min || 4)} min</span>
        </div>

        <h3 class="art-compact-title">
          <a href="${esc(href)}">${esc(a.titulo)}</a>
        </h3>

        <p class="art-card-clamp">${esc(a.subtitulo)}</p>

        ${previaHtml}

        <div class="art-card-foot">
          <a class="btn btn-sm btn-primary" href="${esc(href)}">Ler edição completa →</a>
          <div class="art-foot-utils">
            <button type="button" class="btn btn-sm btn-share-art" data-id="${esc(a.id)}">Compartilhar</button>
            <button type="button" class="btn btn-sm btn-copy-art-wpp" data-id="${esc(a.id)}">WhatsApp</button>
          </div>
        </div>
      </article>`;
  }

  const artigosObj = DATA?.artigos || { artigos: [], meta: {} };
  const todos = artigosObj.artigos || [];
  const trilhas = artigosObj.meta?.trilhas || [];

  const footerEl = document.getElementById('artigos-footer-meta');
  if (footerEl) {
    footerEl.textContent = `Movimento Brasil Conhece (MBC) · ${todos.length} artigo(s) no acervo · Novas edições Seg, Qua e Sex às 08h`;
  }

  function renderFiltros() {
    if (!filtrosEl) return;
    const botoes = [
      { id: '', label: `Todas (${todos.length})` },
      ...trilhas.map((t) => ({
        id: t.id,
        label: `${t.label} (${todos.filter((a) => a.trilha === t.id).length})`,
      })),
    ];
    filtrosEl.innerHTML = botoes
      .map(
        (b) =>
          `<button type="button" class="btn btn-sm ${b.id === trilhaAtiva ? 'btn-primary' : ''}" data-trilha="${esc(b.id)}">${esc(b.label)}</button>`
      )
      .join('');

    filtrosEl.querySelectorAll('button[data-trilha]').forEach((btn) => {
      btn.addEventListener('click', () => {
        trilhaAtiva = btn.getAttribute('data-trilha') || '';
        renderFiltros();
        renderArtigos();
      });
    });
  }

  function renderArtigos() {
    const q = norm(buscaEl?.value || '');
    const filtrados = todos.filter((a) => {
      if (trilhaAtiva && a.trilha !== trilhaAtiva) return false;
      if (!q) return true;
      return norm(
        `${a.titulo} ${a.subtitulo} ${a.trilha_label} ${a.pergunta_reflexao || ''} ${(a.secoes || []).map((s) => `${s.subtitulo} ${(s.paragrafos || []).join(' ')}`).join(' ')}`
      ).includes(q);
    });

    if (resumoEl) {
      resumoEl.textContent = `Exibindo ${filtrados.length} de ${todos.length} edição(ões) auditadas — clique em qualquer cartão para abrir a leitura completa.`;
    }

    if (filtrados.length === 0) {
      cont.innerHTML = `<div class="card"><h3>Nenhum artigo encontrado</h3><p class="card-sub">Limpe os filtros ou tente outro termo de busca (ex.: China, juros, Banco Central, LAI).</p></div>`;
      return;
    }

    const mostrarDestaque = !q && !trilhaAtiva && filtrados.length > 0;
    const destaqueHtml = mostrarDestaque ? renderDestaqueTopo(filtrados[0]) : '';
    const restantes = mostrarDestaque ? filtrados.slice(1) : filtrados;

    const gradeHtml = restantes.length
      ? `
        <div class="art-grid-head">
          <h2>${mostrarDestaque ? 'Mais Edições no Acervo' : 'Resultados da Busca / Filtro'}</h2>
          <span>${restantes.length} artigo(s)</span>
        </div>
        <div class="art-editorial-grid">
          ${restantes.map(renderCardCompacto).join('')}
        </div>`
      : '';

    cont.innerHTML = `${destaqueHtml}${gradeHtml}`;

    cont.querySelectorAll('.btn-share-art').forEach((btn) => {
      btn.addEventListener('click', () => {
        const art = todos.find((x) => x.id === btn.getAttribute('data-id'));
        if (!art) return;
        const baseDir = window.location.pathname.replace(/[^/]*$/, '');
        const relHref = getArtigoHref(art).replace(/index\.html$/, '');
        const shareUrl = `${window.location.origin}${baseDir}${relHref}`;
        if (navigator.share) {
          navigator.share({ title: art.titulo, text: art.subtitulo, url: shareUrl }).catch(() => {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(shareUrl).then(() => {
            btn.textContent = 'Link copiado!';
            setTimeout(() => { btn.textContent = 'Compartilhar'; }, 1800);
          });
        }
      });
    });

    cont.querySelectorAll('.btn-copy-art-wpp').forEach((btn) => {
      btn.addEventListener('click', () => {
        const art = todos.find((x) => x.id === btn.getAttribute('data-id'));
        if (!art || !navigator.clipboard) return;
        const orig = btn.textContent;
        navigator.clipboard.writeText(art.resumo_whatsapp || `${art.titulo} — ${art.subtitulo}`).then(() => {
          btn.textContent = 'Copiado!';
          setTimeout(() => { btn.textContent = orig; }, 1800);
        });
      });
    });
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('trilha')) trilhaAtiva = params.get('trilha');
  if (params.get('q') && buscaEl) buscaEl.value = params.get('q');

  buscaEl?.addEventListener('input', renderArtigos);
  renderFiltros();
  renderArtigos();

  if (window.location.hash) {
    const alvo = document.querySelector(window.location.hash);
    if (alvo) alvo.scrollIntoView({ behavior: 'smooth' });
  }
})();
