(function () {
  'use strict';

  const DATA = window.MBC_PORTAL_DATA;
  const cont = document.getElementById('lista-boletins-completos');
  if (!cont) return;

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const boletinsObj = DATA?.boletins || { boletins: [] };
  const lista = boletinsObj.boletins || [];

  if (lista.length === 0) {
    cont.innerHTML = `
      <div class="card">
        <h3>Nenhum boletim compilado ainda</h3>
        <p class="card-sub">Execute <code>node escritor/gerar_boletins.mjs</code> e depois <code>node portal_mbc/scripts/build_portal.mjs</code> para gerar os boletins cross-pilar.</p>
      </div>
    `;
    return;
  }

  const dtMeta = boletinsObj.meta?.gerado_em_utc
    ? new Date(boletinsObj.meta.gerado_em_utc).toLocaleDateString('pt-BR')
    : '—';
  const footerEl = document.getElementById('boletins-footer-meta');
  if (footerEl) {
    footerEl.textContent = `Movimento Brasil Conhece (MBC) · ${lista.length} boletins auditados · Compilado em ${dtMeta}`;
  }

  const STATUS_LBL = {
    sintese_deterministica: 'Síntese Determinística Verificada',
    aprovado_publicacao: 'Aprovado pelo Editor Humano',
    rascunho_pendente_revisao: 'Rascunho IA (Pendente Revisão)',
  };

  cont.innerHTML = lista
    .map((b, idx) => {
      const stCls = b.status === 'rascunho_pendente_revisao' ? 'status-breve' : 'status-ativo';
      const stTxt = STATUS_LBL[b.status] || b.status;
      const dt = b.publicado_em ? new Date(b.publicado_em).toLocaleDateString('pt-BR') : dtMeta;
      const bl = b.blocos || {};

      const destaquesCong = (bl.congresso?.destaques || [])
        .map((x) => `<span class="pill">${esc(x)}</span>`)
        .join('');
      const destaquesEme = (bl.emendas?.destaques || [])
        .map((x) => `<span class="pill">${esc(x)}</span>`)
        .join('');
      const acoesCid = (bl.transparencia_lai?.acoes_cidada || [])
        .map((x) => `<li>${esc(x)}</li>`)
        .join('');
      const fontesHtml = (b.fontes_oficiais || [])
        .map(
          (f) =>
            `<li><strong>${esc(f.sistema)}:</strong> ${esc(f.descricao || f.url)} · <code>SHA-256: ${esc(String(f.raw_sha256 || '').slice(0, 12))}…</code></li>`
        )
        .join('');

      return `
        <article class="card" id="${esc(b.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
            <span class="section-kicker" style="margin:0">${esc(b.tema)} · ${esc(dt)}</span>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="status-badge ${stCls}">${esc(stTxt)}</span>
              <button type="button" class="btn btn-sm btn-copy-wpp" data-idx="${idx}">Copiar p/ WhatsApp</button>
            </div>
          </div>

          <h2 style="font-family:var(--font-serif);margin:0 0 6px;font-size:1.45rem">${esc(b.titulo)}</h2>
          <p class="card-sub" style="font-size:0.95rem;color:var(--ink-soft)">${esc(b.subtitulo)}</p>

          <div class="grid-2" style="margin-top:14px">
            <div style="background:var(--surface-warm);border:1px solid var(--border);border-radius:10px;padding:14px">
              <h3 style="margin:0 0 6px;font-size:1.02rem">${esc(bl.congresso?.titulo)}</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--ink-soft)">${esc(bl.congresso?.texto)}</p>
              ${destaquesCong ? `<div class="tag-row">${destaquesCong}</div>` : ''}
              ${bl.congresso?.link_portal ? `<div style="margin-top:10px"><a class="btn btn-gold btn-sm" href="${esc(bl.congresso.link_portal)}">Explorar no Congresso →</a></div>` : ''}
            </div>

            <div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:10px;padding:14px">
              <h3 style="margin:0 0 6px;font-size:1.02rem">${esc(bl.emendas?.titulo)}</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--ink-soft)">${esc(bl.emendas?.texto)}</p>
              ${destaquesEme ? `<div class="tag-row">${destaquesEme}</div>` : ''}
              ${bl.emendas?.link_portal ? `<div style="margin-top:10px"><a class="btn btn-blue btn-sm" href="${esc(bl.emendas.link_portal)}">Explorar nas Emendas →</a></div>` : ''}
            </div>
          </div>

          <div style="margin-top:14px;border:1px solid var(--border);border-radius:10px;padding:14px;background:#ffffff">
            <h3 style="margin:0 0 6px;font-size:1.02rem">${esc(bl.economia?.titulo)}</h3>
            <p style="margin:0 0 10px;font-size:0.88rem;color:var(--ink-soft)">${esc(bl.economia?.texto)}</p>
            <div class="grid-2">
              <div style="background:#fdf4df;border-left:3px solid var(--gold);border-radius:6px;padding:10px 12px;font-size:0.84rem;color:#5c3b04">
                <strong>Visão Ortodoxa / Novo-Keynesiana:</strong> ${esc(bl.economia?.visao_ortodoxa)}
              </div>
              <div style="background:#e4f3ec;border-left:3px solid var(--emerald);border-radius:6px;padding:10px 12px;font-size:0.84rem;color:#073829">
                <strong>Visão Heterodoxa / Pós-Keynesiana:</strong> ${esc(bl.economia?.visao_heterodoxa)}
              </div>
            </div>
            ${bl.economia?.link_portal ? `<div style="margin-top:10px"><a class="btn btn-primary btn-sm" href="${esc(bl.economia.link_portal)}">Abrir em Economia →</a></div>` : ''}
          </div>

          <div style="margin-top:14px;border:1px solid var(--border);border-radius:10px;padding:14px;background:var(--surface-soft)">
            <h3 style="margin:0 0 6px;font-size:1.02rem">${esc(bl.transparencia_lai?.titulo)}</h3>
            <p style="margin:0 0 8px;font-size:0.88rem;color:var(--ink-soft)">${esc(bl.transparencia_lai?.texto)}</p>
            ${acoesCid ? `<ul style="margin:0;padding-left:18px;font-size:0.84rem;color:var(--ink-soft)">${acoesCid}</ul>` : ''}
          </div>

          <details style="margin-top:12px;font-size:0.81rem;color:var(--muted)">
            <summary style="cursor:pointer;font-weight:700;color:var(--ink-soft)">Ver proveniência oficial (SHA-256) e nota de não-acusação</summary>
            <p style="margin:8px 0">${esc(b.nota_nao_acusacao)}</p>
            <ul style="margin:0;padding-left:18px;line-height:1.6">${fontesHtml}</ul>
          </details>
        </article>
      `;
    })
    .join('');

  cont.querySelectorAll('.btn-copy-wpp').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = lista[Number(btn.getAttribute('data-idx'))];
      if (!b || !navigator.clipboard) return;
      navigator.clipboard.writeText(b.resumo_whatsapp || b.subtitulo).then(() => {
        btn.textContent = 'Copiado!';
        setTimeout(() => {
          btn.textContent = 'Copiar p/ WhatsApp';
        }, 1800);
      });
    });
  });

  if (window.location.hash) {
    const alvo = document.querySelector(window.location.hash);
    if (alvo) alvo.scrollIntoView({ behavior: 'smooth' });
  }
})();
