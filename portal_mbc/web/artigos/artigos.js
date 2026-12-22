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

  const artigosObj = DATA?.artigos || { artigos: [], meta: {} };
  const todos = artigosObj.artigos || [];
  const trilhas = artigosObj.meta?.trilhas || [];

  const ORIGEM_LBL = {
    editorial_ia_validado: 'Redigido c/ IA (Azure AI Foundry) + Gate Editorial',
    editorial_deterministico: 'Síntese Editorial Determinística Auditada',
    aprovado_publicacao: 'Aprovado pelo Editor Humano',
  };

  const footerEl = document.getElementById('artigos-footer-meta');
  if (footerEl) {
    footerEl.textContent = `Movimento Brasil Conhece (MBC) · ${todos.length} artigo(s) no acervo diário`;
  }

  function renderFiltros() {
    if (!filtrosEl) return;
    const botoes = [
      { id: '', label: `Todas as trilhas (${todos.length})` },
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
        `${a.titulo} ${a.subtitulo} ${a.trilha_label} ${a.pergunta_reflexao} ${(a.secoes || []).map((s) => `${s.subtitulo} ${(s.paragrafos || []).join(' ')}`).join(' ')}`
      ).includes(q);
    });

    if (resumoEl) {
      resumoEl.textContent = `Exibindo ${filtrados.length} de ${todos.length} artigo(s) cidadão(s) auditados.`;
    }

    if (filtrados.length === 0) {
      cont.innerHTML = `<div class="card"><h3>Nenhum artigo encontrado</h3><p class="card-sub">Limpe os filtros ou tente outro termo de busca.</p></div>`;
      return;
    }

    cont.innerHTML = filtrados
      .map((a, idx) => {
        const ehMaisRecente = idx === 0 && !trilhaAtiva && !q;
        const secoesHtml = (a.secoes || [])
          .map(
            (s) => `
              <div style="margin-top:12px">
                <h3 style="margin:0 0 6px;font-size:1.05rem">${esc(s.subtitulo)}</h3>
                ${(s.paragrafos || []).map((p) => `<p style="margin:0 0 8px;font-size:0.92rem;color:var(--ink-soft)">${esc(p)}</p>`).join('')}
              </div>
            `
          )
          .join('');

        const debateHtml =
          a.debate_economico && a.debate_economico.visao_ortodoxa && a.debate_economico.visao_heterodoxa
            ? `
              <div class="grid-2" style="margin-top:14px">
                <div style="background:#fdf4df;border-left:3px solid var(--gold);border-radius:6px;padding:10px 12px;font-size:0.84rem;color:#5c3b04">
                  <strong>Visão Ortodoxa / Novo-Keynesiana:</strong> ${esc(a.debate_economico.visao_ortodoxa)}
                </div>
                <div style="background:#e4f3ec;border-left:3px solid var(--emerald);border-radius:6px;padding:10px 12px;font-size:0.84rem;color:#073829">
                  <strong>Visão Heterodoxa / Pós-Keynesiana:</strong> ${esc(a.debate_economico.visao_heterodoxa)}
                </div>
              </div>
            `
            : '';

        const passosHtml = (a.dica_cidada?.passos || []).map((p) => `<li>${esc(p)}</li>`).join('');
        const linksHtml = (a.links_mbc || [])
          .map((l) => `<a class="btn btn-sm" href="${esc(l.href)}">${esc(l.label)} →</a>`)
          .join('');
        const fontesHtml = (a.fontes_oficiais || [])
          .map(
            (f) =>
              `<li><strong>${esc(f.sistema)}:</strong> ${esc(f.descricao || f.url)} · <code>SHA-256: ${esc(String(f.raw_sha256 || '').slice(0, 12))}…</code></li>`
          )
          .join('');

        return `
          <article class="card" id="${esc(a.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                ${ehMaisRecente ? '<span class="status-badge status-breve">Artigo do Dia</span>' : ''}
                <span class="status-badge status-ativo">${esc(a.trilha_label || a.trilha)}</span>
                <span style="font-size:0.8rem;color:var(--muted)">${esc(fmtDataBr(a.data))} · ${esc(a.tempo_leitura_min || 3)} min de leitura</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <a class="btn btn-sm" href="${encodeURIComponent(a.id)}.html">Página dedicada</a>
                <button type="button" class="btn btn-sm btn-share-art" data-id="${esc(a.id)}">Compartilhar</button>
                <button type="button" class="btn btn-sm btn-copy-art-wpp" data-id="${esc(a.id)}">Copiar p/ WhatsApp</button>
              </div>
            </div>

            <h2 style="font-family:var(--font-serif);margin:0 0 6px;font-size:1.45rem">${esc(a.titulo)}</h2>
            <p class="card-sub" style="font-size:0.96rem;color:var(--ink-soft)">${esc(a.subtitulo)}</p>

            ${secoesHtml}
            ${debateHtml}

            <div style="margin-top:14px;background:var(--surface-soft);border:1px solid var(--border);border-radius:10px;padding:14px">
              <strong style="display:block;margin-bottom:6px;color:var(--emerald-dark)">${esc(a.dica_cidada?.titulo || 'O que você pode fazer hoje')}</strong>
              <ul style="margin:0;padding-left:18px;font-size:0.86rem;color:var(--ink-soft);line-height:1.6">${passosHtml}</ul>
            </div>

            <div style="margin-top:12px;background:var(--surface-warm);border-left:4px solid var(--gold-bright);border-radius:8px;padding:11px 14px;font-size:0.88rem;color:var(--ink)">
              <strong>Para refletir:</strong> ${esc(a.pergunta_reflexao)}
            </div>

            ${linksHtml ? `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${linksHtml}</div>` : ''}

            <details style="margin-top:12px;font-size:0.8rem;color:var(--muted)">
              <summary style="cursor:pointer;font-weight:700;color:var(--ink-soft)">Selo de transparência (${esc(ORIGEM_LBL[a.status] || a.status)}) e fontes oficiais (SHA-256)</summary>
              <p style="margin:8px 0">${esc(a.nota_editorial)}</p>
              <ul style="margin:0;padding-left:18px;line-height:1.6">${fontesHtml}</ul>
            </details>
          </article>
        `;
      })
      .join('');

    cont.querySelectorAll('.btn-share-art').forEach((btn) => {
      btn.addEventListener('click', () => {
        const art = todos.find((x) => x.id === btn.getAttribute('data-id'));
        if (!art) return;
        const baseDir = window.location.pathname.replace(/[^/]*$/, '');
        const shareUrl = `${window.location.origin}${baseDir}${encodeURIComponent(art.id)}.html`;
        if (navigator.share) {
          navigator.share({ title: art.titulo, text: art.subtitulo, url: shareUrl }).catch(() => {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(shareUrl).then(() => {
            btn.textContent = 'Link copiado!';
            setTimeout(() => {
              btn.textContent = 'Compartilhar';
            }, 1800);
          });
        }
      });
    });

    cont.querySelectorAll('.btn-copy-art-wpp').forEach((btn) => {
      btn.addEventListener('click', () => {
        const art = todos.find((x) => x.id === btn.getAttribute('data-id'));
        if (!art || !navigator.clipboard) return;
        navigator.clipboard.writeText(art.resumo_whatsapp || art.subtitulo).then(() => {
          btn.textContent = 'Copiado!';
          setTimeout(() => {
            btn.textContent = 'Copiar p/ WhatsApp';
          }, 1800);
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
