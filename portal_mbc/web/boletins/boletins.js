/* ============================================================================
   Movimento Brasil Conhece (MBC) — Boletim Semanal dos 5 Pilares (Vídeo + 2 min)
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.MBC_PORTAL_DATA;
  const elDestaque = document.getElementById('boletim-semanal-destaque');
  const elArquivo = document.getElementById('boletins-semanais-arquivo');
  const contDossies = document.getElementById('lista-boletins-completos');

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDataBr(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  const semanalObj = DATA?.boletins?.semanal || { edicoes: [] };
  const edicoes = semanalObj.edicoes || [];
  const dossies = DATA?.boletins?.boletins || [];

  const footerEl = document.getElementById('boletins-footer-meta');
  if (footerEl) {
    footerEl.textContent = `Movimento Brasil Conhece (MBC) · ${edicoes.length} edição(ões) semanal(is) + ${dossies.length} dossiês cruzados · Sextas às 18h BRT`;
  }

  // 1. Renderizar Edição Semanal em Destaque (5 Pilares + Player Vídeo 9:16 HD)
  if (elDestaque && edicoes.length > 0) {
    const ed = edicoes[0];
    const vid = ed.video || {};
    const cenas = vid.cenas || [];

    const pilaresHtml = (ed.blocos_pilares || [])
      .map(
        (p) => `
        <article class="bol-pilar-card is-${esc(p.cor || 'emerald')}">
          <div class="bol-pilar-top">
            <span class="bol-pilar-tag">${esc(p.pilar)}</span>
            <strong class="bol-pilar-num">${esc(p.numero_destaque)}</strong>
          </div>
          <h3>${esc(p.titulo)}</h3>
          <p class="bol-pilar-sub">${esc(p.rotulo_numero || '')}</p>
          <p class="bol-pilar-desc">${esc(p.resumo)}</p>
          <a class="bol-pilar-link" href="${esc(p.href)}">${esc(p.cta || 'Explorar pilar →')}</a>
        </article>`
      )
      .join('');

    const transcHtml = cenas
      .map((c) => `<li><strong>${esc(c.pilar)} — ${esc(c.titulo_tela)}:</strong> ${esc(c.narracao)}</li>`)
      .join('');

    const fontesHtml = (ed.fontes_oficiais || [])
      .map((f) => `<li><strong>${esc(f.sistema)}:</strong> ${esc(f.descricao)} · <code>SHA-256: ${esc(String(f.raw_sha256 || '').slice(0, 12))}…</code></li>`)
      .join('');

    elDestaque.innerHTML = `
      <article class="card bol-weekly-card" id="${esc(ed.id)}">
        <div class="bol-weekly-head">
          <div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
              <span class="status-badge status-breve">Edição da Semana · ${esc(ed.semana_rotulo)}</span>
              <span class="status-badge status-ativo">5 Pilares + Vídeo 9:16</span>
              <span style="font-size:0.8rem;color:var(--muted)">Publicado em ${esc(fmtDataBr(ed.data_publicacao))} · ${esc(vid.duracao_real_seg || vid.duracao_alvo_seg || 58)}s de vídeo</span>
            </div>
            <h2 style="font-family:var(--font-serif);margin:0 0 6px;font-size:1.52rem">${esc(ed.titulo)}</h2>
            <p class="card-sub" style="margin:0;color:var(--ink-soft)">${esc(ed.subtitulo)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn btn-primary btn-sm" id="btn-wpp-semanal">Copiar Resumo p/ WhatsApp</button>
            <button type="button" class="btn btn-sm" id="btn-share-semanal">Compartilhar Link</button>
          </div>
        </div>

        <div class="bol-weekly-grid">
          <div class="bol-pilares-stack">
            ${pilaresHtml}
          </div>

          <aside class="bol-video-col" aria-label="Vídeo Resumo Semanal dos 5 Pilares">
            <div class="bol-video-box">
              <div class="bol-video-bar">
                <span>▶ Vídeo da Semana (9:16 HD)</span>
                <span>~${esc(Math.round(vid.duracao_real_seg || vid.duracao_alvo_seg || 58))}s</span>
              </div>
              <video class="bol-video-player" controls playsinline preload="none" poster="${esc(vid.poster_rel || '')}" aria-label="Vídeo semanal ${esc(ed.titulo)}">
                <source src="${esc(vid.mp4_url || '')}" type="video/mp4" />
                Seu navegador não suporta vídeo HTML5.
              </video>
              <div class="bol-video-actions">
                <a class="btn btn-primary btn-sm" href="${esc(vid.mp4_url || '#')}" target="_blank" rel="noopener noreferrer" download>Baixar MP4 (WhatsApp / Reels) ↗</a>
                <button type="button" class="btn btn-sm" id="btn-copy-legenda-semanal">Copiar legenda p/ Redes</button>
              </div>
              <details class="bol-video-trans">
                <summary>Ler transcrição completa do vídeo (WCAG)</summary>
                <ol>${transcHtml}</ol>
              </details>
            </div>

            <div class="bol-schedule-note">
              <strong>Automação Semanal MBC:</strong> nova edição gerada automaticamente toda <strong>sexta-feira às 18h (BRT)</strong> direto das fontes oficiais (IBGE, BCB, CGU, Câmara, Senado, INPE e TSE).
            </div>
          </aside>
        </div>

        <details style="margin-top:16px;font-size:0.8rem;color:var(--muted);border-top:1px solid var(--border);padding-top:10px">
          <summary style="cursor:pointer;font-weight:700;color:var(--ink-soft)">Ver selo de proveniência oficial dos 5 pilares (SHA-256)</summary>
          <ul style="margin:8px 0 0;padding-left:18px;line-height:1.6">${fontesHtml}</ul>
        </details>
      </article>
    `;

    document.getElementById('btn-wpp-semanal')?.addEventListener('click', (e) => {
      if (!navigator.clipboard) return;
      const b = e.currentTarget;
      navigator.clipboard.writeText(ed.resumo_whatsapp || ed.subtitulo).then(() => {
        const old = b.textContent;
        b.textContent = 'Resumo copiado!';
        setTimeout(() => { b.textContent = old; }, 2000);
      });
    });

    document.getElementById('btn-copy-legenda-semanal')?.addEventListener('click', (e) => {
      if (!navigator.clipboard) return;
      const b = e.currentTarget;
      navigator.clipboard.writeText(ed.legenda_redes || ed.resumo_whatsapp || ed.subtitulo).then(() => {
        const old = b.textContent;
        b.textContent = 'Legenda copiada!';
        setTimeout(() => { b.textContent = old; }, 2000);
      });
    });

    document.getElementById('btn-share-semanal')?.addEventListener('click', (e) => {
      const b = e.currentTarget;
      const url = `${window.location.origin}${window.location.pathname}`;
      if (navigator.share) {
        navigator.share({ title: ed.titulo, text: ed.subtitulo, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
          const old = b.textContent;
          b.textContent = 'Link copiado!';
          setTimeout(() => { b.textContent = old; }, 1800);
        });
      }
    });
  }

  // 2. Edições semanais anteriores (quando houver >1)
  if (elArquivo && edicoes.length > 1) {
    elArquivo.innerHTML = `
      <div class="card">
        <h2 style="font-family:var(--font-serif);margin:0 0 12px;font-size:1.2rem">Edições Semanais Anteriores</h2>
        <div class="art-editorial-grid">
          ${edicoes
            .slice(1)
            .map(
              (ed) => `
            <article class="card art-card-compact">
              <div class="art-meta-row">
                <span class="status-badge status-ativo">${esc(ed.semana_rotulo)}</span>
                <span class="art-meta-date">${esc(fmtDataBr(ed.data_publicacao))}</span>
              </div>
              <h3 class="art-compact-title">${esc(ed.titulo)}</h3>
              <p class="art-card-clamp">${esc(ed.subtitulo)}</p>
              <div class="art-card-foot">
                <a class="btn btn-sm btn-primary" href="${esc(ed.video?.mp4_url || '#')}" target="_blank" rel="noopener noreferrer">▶ Assistir vídeo ↗</a>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </div>`;
  }

  // 3. Dossiês Cruzados Auditados (compactos e expansíveis — sem muralha de texto!)
  if (contDossies) {
    contDossies.innerHTML = dossies
      .map((b, idx) => {
        const bl = b.blocos || {};
        const fontesHtml = (b.fontes_oficiais || [])
          .map((f) => `<li><strong>${esc(f.sistema)}:</strong> ${esc(f.descricao || f.url)} · <code>SHA-256: ${esc(String(f.raw_sha256 || '').slice(0, 12))}…</code></li>`)
          .join('');
        return `
          <article class="bol-dossie-card" id="${esc(b.id)}">
            <span class="section-kicker" style="margin:0">${esc(b.tema)}</span>
            <h3>${esc(b.titulo)}</h3>
            <p>${esc(b.subtitulo)}</p>
            <details class="bol-dossie-details">
              <summary>Ler síntese completa (Congresso + Emendas + Economia) ▾</summary>
              <div class="bol-dossie-body">
                <p><strong>${esc(bl.congresso?.titulo)}:</strong> ${esc(bl.congresso?.texto)}</p>
                <p><strong>${esc(bl.emendas?.titulo)}:</strong> ${esc(bl.emendas?.texto)}</p>
                <p><strong>${esc(bl.economia?.titulo)}:</strong> ${esc(bl.economia?.texto)}</p>
                <div class="bol-two-sides">
                  <div class="bol-side-ort"><strong>Ortodoxa:</strong> ${esc(bl.economia?.visao_ortodoxa)}</div>
                  <div class="bol-side-het"><strong>Heterodoxa:</strong> ${esc(bl.economia?.visao_heterodoxa)}</div>
                </div>
                <ul style="margin:8px 0 0;padding-left:16px;font-size:0.76rem;color:var(--muted)">${fontesHtml}</ul>
              </div>
            </details>
            <div style="margin-top:auto;padding-top:8px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-copy-dossie" data-idx="${idx}">Copiar p/ WhatsApp</button>
            </div>
          </article>`;
      })
      .join('');

    contDossies.querySelectorAll('.btn-copy-dossie').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = dossies[Number(btn.getAttribute('data-idx'))];
        if (!b || !navigator.clipboard) return;
        navigator.clipboard.writeText(b.resumo_whatsapp || b.subtitulo).then(() => {
          btn.textContent = 'Copiado!';
          setTimeout(() => { btn.textContent = 'Copiar p/ WhatsApp'; }, 1800);
        });
      });
    });
  }
})();
