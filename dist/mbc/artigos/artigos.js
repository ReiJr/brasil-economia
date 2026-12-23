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

  function fmtValBr(v) {
    const n = Number(v || 0);
    return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }

  function renderDestaques(art) {
    const arr = art.destaques_numericos || [];
    if (!arr.length) return '';
    return `
      <div class="art-kpi-grid" aria-label="Números oficiais em destaque">
        ${arr
          .slice(0, 4)
          .map(
            (d, i) => `
          <div class="art-kpi-card ${i === 0 ? 'is-gold' : ''}">
            <span class="art-kpi-val">${esc(d.valor)}</span>
            <span class="art-kpi-lbl">${esc(d.rotulo)}</span>
            <span class="art-kpi-ctx">${esc(d.contexto || '')}${d.fonte ? ` · ${esc(d.fonte)}` : ''}</span>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function renderGraficoEReel(art) {
    const g = art.grafico_principal;
    const rr = art.roteiro_reels;
    const midia = art.midia || {};
    if (!g && !rr) return '';

    let chartHtml = '';
    if (g && Array.isArray(g.dados) && g.dados.length >= 2) {
      const maxAbs = Math.max(...g.dados.map((d) => Math.abs(Number(d.valor || 0))), 1);
      const unidade = g.unidade || '';
      const infoSrc = midia.infografico_rel || `cards/${encodeURIComponent(art.id)}/infografico.jpg`;
      chartHtml = `
        <div class="art-chart-card" role="region" aria-label="${esc(g.titulo)}">
          <h3 class="art-chart-title">${esc(g.titulo)}</h3>
          ${g.subtitulo ? `<p class="art-chart-sub">${esc(g.subtitulo)}</p>` : ''}
          <div class="art-bars">
            ${g.dados
              .map((d) => {
                const val = Number(d.valor || 0);
                const pct = Math.max(4, Math.min(100, Math.round((Math.abs(val) / maxAbs) * 100)));
                const cls = d.destaque ? 'is-highlight' : val < 0 ? 'is-neg' : '';
                return `
                  <div class="art-bar-row" title="${esc(d.nota || d.label)}">
                    <span class="art-bar-lbl">${esc(d.label)}</span>
                    <div class="art-bar-track"><div class="art-bar-fill ${cls}" style="width:${pct}%"></div></div>
                    <span class="art-bar-val">${esc(fmtValBr(val))}${esc(unidade)}</span>
                  </div>`;
              })
              .join('')}
          </div>
          <div class="art-chart-foot">
            <span><strong>Fonte oficial:</strong> ${esc(g.fonte)}</span>
            <a href="${esc(infoSrc)}" target="_blank" rel="noopener noreferrer">Baixar infográfico (HD) ↗</a>
          </div>
        </div>`;
    }

    let reelHtml = '';
    if (rr && Array.isArray(rr.cenas) && rr.cenas.length >= 3) {
      const posterUrl = midia.reel_poster_rel || `cards/${encodeURIComponent(art.id)}/reel_poster.jpg`;
      const videoUrl = midia.reel_mp4_url || '';
      const cenasLi = rr.cenas
        .map((c) => `<li><strong>${esc(c.titulo_tela)}:</strong> ${esc(c.narracao)}</li>`)
        .join('');
      reelHtml = `
        <aside class="art-reel-box" aria-label="Vídeo resumo em formato Reels">
          <div class="art-reel-head">
            <span>▶ Reels · Resumo em vídeo</span>
            <span>~${esc(rr.duracao_alvo_seg || 36)}s</span>
          </div>
          ${
            videoUrl
              ? `<video class="art-reel-video" controls playsinline preload="none" poster="${esc(posterUrl)}" aria-label="Vídeo explicativo do artigo ${esc(art.titulo)}">
                   <source src="${esc(videoUrl)}" type="video/mp4" />
                   Seu navegador não suporta vídeo HTML5.
                 </video>`
              : `<img src="${esc(posterUrl)}" alt="Capa do Reels: ${esc(art.titulo)}" style="width:100%;border-radius:10px" />`
          }
          <details class="art-reel-transcript">
            <summary>Ler roteiro e transcrição acessível</summary>
            <ol>${cenasLi}</ol>
          </details>
        </aside>`;
    }

    if (!chartHtml && !reelHtml) return '';
    return `<div class="art-media-grid ${reelHtml ? '' : 'no-reel'}">${chartHtml}${reelHtml}</div>`;
  }

  function renderExemploPratico(art) {
    const ex = art.exemplo_pratico;
    if (!ex || !Array.isArray(ex.passos_calculo) || !ex.passos_calculo.length) return '';
    return `
      <div class="art-example-card">
        <h3>${esc(ex.titulo)}</h3>
        ${ex.cenario ? `<p style="margin:0 0 8px;font-size:0.9rem;color:var(--ink-soft)">${esc(ex.cenario)}</p>` : ''}
        <ul class="art-example-steps">
          ${ex.passos_calculo.map((p) => `<li>${esc(p)}</li>`).join('')}
        </ul>
        ${ex.conclusao ? `<p class="art-example-conclusion">${esc(ex.conclusao)}</p>` : ''}
      </div>`;
  }

  function renderFluxo(art) {
    const fl = art.infografico_fluxo;
    if (!fl || !Array.isArray(fl.etapas) || !fl.etapas.length) return '';
    return `
      <div class="art-flow-wrap">
        <h3 style="font-family:var(--font-serif);font-size:1.05rem;margin:0;color:var(--ink)">${esc(fl.titulo)}</h3>
        <div class="art-flow-grid">
          ${fl.etapas
            .map(
              (et) => `
            <div class="art-flow-step">
              <span class="art-flow-badge">${esc(et.passo)}. ${esc(et.pilar)}</span>
              <strong>${esc(et.titulo)}</strong>
              <p>${esc(et.descricao)}</p>
            </div>`
            )
            .join('')}
        </div>
      </div>`;
  }

  function renderAcoesPortal(art) {
    const acoes = art.acoes_no_portal;
    if (!Array.isArray(acoes) || !acoes.length) return '';
    return `
      <div style="margin-top:18px">
        <h3 style="font-family:var(--font-serif);font-size:1.05rem;margin:0;color:var(--emerald-dark)">Aja agora no Portal MBC</h3>
        <div class="art-actions-grid">
          ${acoes
            .map(
              (ac) => `
            <a class="art-action-card" href="${esc(ac.href)}">
              <span class="art-action-pilar">${esc(ac.pilar)}</span>
              <strong>${esc(ac.titulo)}</strong>
              <p>${esc(ac.descricao)}</p>
              <span class="art-action-cta">${esc(ac.cta || 'Abrir módulo')} →</span>
            </a>`
            )
            .join('')}
        </div>
      </div>`;
  }

  const artigosObj = DATA?.artigos || { artigos: [], meta: {} };
  const todos = artigosObj.artigos || [];
  const trilhas = artigosObj.meta?.trilhas || [];

  const ORIGEM_LBL = {
    editorial_ia_validado: 'Agente 04 (Azure AI Foundry) + Gate Editorial',
    editorial_deterministico: 'Síntese Editorial Determinística Auditada',
    aprovado_publicacao: 'Aprovado pelo Editor Humano',
  };

  const footerEl = document.getElementById('artigos-footer-meta');
  if (footerEl) {
    footerEl.textContent = `Movimento Brasil Conhece (MBC) · ${todos.length} artigo(s) no acervo · Novas edições Seg, Qua e Sex às 08h`;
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
        const ehMultimidia = a.versao_schema === '2.0.0' || Boolean(a.grafico_principal);
        const secoesHtml = (a.secoes || [])
          .map(
            (s) => `
              <div style="margin-top:14px">
                <h3 style="margin:0 0 6px;font-size:1.06rem">${esc(s.subtitulo)}</h3>
                ${(s.paragrafos || []).map((p) => `<p style="margin:0 0 9px;font-size:0.93rem;line-height:1.68;color:var(--ink-soft)">${esc(p)}</p>`).join('')}
              </div>
            `
          )
          .join('');

        const debateHtml =
          a.debate_economico && a.debate_economico.visao_ortodoxa && a.debate_economico.visao_heterodoxa
            ? `
              <div class="grid-2" style="margin-top:16px">
                <div style="background:#fdf4df;border-left:3px solid var(--gold);border-radius:8px;padding:12px 14px;font-size:0.85rem;color:#5c3b04;line-height:1.55">
                  <strong style="display:block;margin-bottom:4px">Visão Ortodoxa / Novo-Keynesiana</strong>
                  ${esc(a.debate_economico.visao_ortodoxa)}
                </div>
                <div style="background:#e4f3ec;border-left:3px solid var(--emerald);border-radius:8px;padding:12px 14px;font-size:0.85rem;color:#073829;line-height:1.55">
                  <strong style="display:block;margin-bottom:4px">Visão Heterodoxa / Pós-Keynesiana</strong>
                  ${esc(a.debate_economico.visao_heterodoxa)}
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
                ${ehMaisRecente ? '<span class="status-badge status-breve">Edição mais recente</span>' : ''}
                ${ehMultimidia ? '<span class="status-badge status-ativo">Gráfico + Reels</span>' : ''}
                <span class="status-badge status-ativo">${esc(a.trilha_label || a.trilha)}</span>
                <span style="font-size:0.8rem;color:var(--muted)">${esc(fmtDataBr(a.data))} · ${esc(a.tempo_leitura_min || 4)} min de leitura</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <a class="btn btn-sm btn-primary" href="${encodeURIComponent(a.id)}.html">Abrir edição completa</a>
                <button type="button" class="btn btn-sm btn-share-art" data-id="${esc(a.id)}">Compartilhar</button>
                <button type="button" class="btn btn-sm btn-copy-art-wpp" data-id="${esc(a.id)}">Copiar p/ WhatsApp</button>
              </div>
            </div>

            <h2 style="font-family:var(--font-serif);margin:0 0 6px;font-size:1.5rem">${esc(a.titulo)}</h2>
            <p class="card-sub" style="font-size:0.97rem;color:var(--ink-soft)">${esc(a.subtitulo)}</p>

            ${renderDestaques(a)}
            ${renderGraficoEReel(a)}
            ${secoesHtml}
            ${renderExemploPratico(a)}
            ${renderFluxo(a)}
            ${debateHtml}

            <div style="margin-top:16px;background:var(--surface-soft);border:1px solid var(--border);border-radius:10px;padding:14px 16px">
              <strong style="display:block;margin-bottom:6px;color:var(--emerald-dark)">${esc(a.dica_cidada?.titulo || 'O que você pode fazer hoje')}</strong>
              <ul style="margin:0;padding-left:18px;font-size:0.88rem;color:var(--ink-soft);line-height:1.62">${passosHtml}</ul>
            </div>

            ${renderAcoesPortal(a)}

            <div style="margin-top:14px;background:var(--surface-warm);border-left:4px solid var(--gold-bright);border-radius:8px;padding:12px 14px;font-size:0.9rem;color:var(--ink)">
              <strong>Para refletir:</strong> ${esc(a.pergunta_reflexao)}
            </div>

            ${!a.acoes_no_portal?.length && linksHtml ? `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${linksHtml}</div>` : ''}

            <details style="margin-top:14px;font-size:0.8rem;color:var(--muted)">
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
