/* ============================================================================
   Movimento Brasil Conhece (MBC) — Aplicação da Home
   - Hidrata KPIs ao vivo a partir de window.MBC_PORTAL_DATA (100% offline)
   - Busca Cidadã Global (municípios, parlamentares, partidos, glossário, estudos)
   - Suporte a PWA (registro de Service Worker e botão de instalação)
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.MBC_PORTAL_DATA;
  if (!DATA) {
    console.error('MBC_PORTAL_DATA não encontrado. Execute node portal_mbc/scripts/build_portal.mjs');
    return;
  }

  function norm(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function fmtNum(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('pt-BR');
  }

  function fmtPct(n, dec = 2) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    return `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
  }

  function fmtMoedaCurta(v) {
    const n = Number(v || 0);
    if (n >= 1e9) return `R$ ${(n / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
    if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`;
    if (n >= 1e3) return `R$ ${(n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function fmtDataBr(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hidratarKpis() {
    const res = DATA.resumo || {};
    const eco = res.economia || {};
    const eme = res.emendas || {};
    const cong = res.congresso || {};
    const ecoKpis = eco.kpis || {};

    setText('kpi-emendas-total', fmtNum(eme.total_emendas));
    setText('kpi-emendas-valor', fmtMoedaCurta(eme.total_alocado));
    setText('kpi-hero-votacoes', fmtNum(cong.total_votacoes));
    setText('kpi-hero-votos', fmtNum(cong.total_votos_individuais));
    setText('kpi-economia-anos', eco.periodo_historico || '1989–2026*');
    setText(
      'kpi-glossario-total',
      fmtNum((eco.total_termos_glossario || 0) + (eme.total_termos_glossario || 0) + (cong.total_termos_glossario || 0))
    );

    setText('eco-kpi-dbgg', fmtPct(ecoKpis.dbgg_2026_out_pct, 1));
    setText('eco-kpi-juro', fmtPct(ecoKpis.juro_real_2026_out_pct, 2));
    setText('eco-kpi-desemp', fmtPct(ecoKpis.desocupacao_2026_out_pct, 1));
    setText('eco-kpi-termos', `${fmtNum(eco.total_termos_glossario)} termos`);

    setText('eme-kpi-municipios', fmtNum(eme.total_municipios));
    setText('eme-kpi-parlamentares', fmtNum(eme.total_parlamentares));
    setText('eme-kpi-lacunas', fmtNum(eme.total_lacunas));
    setText('eme-kpi-lai', fmtNum(eme.total_minutas_lai));

    const elTiposHome = document.getElementById('eme-tipos-chips');
    if (elTiposHome) {
      const tipos = (DATA.emendas?.tipos_emenda || []).filter((t) => t.total_emendas > 0).slice(0, 4);
      elTiposHome.innerHTML = tipos
        .map(
          (t) =>
            `<a class="mod-home-chip mod-home-${escapeHtml(t.slug)}" href="emendas/tipos/${encodeURIComponent(t.slug)}/index.html" title="${escapeHtml(t.nome)}">${escapeHtml(t.rotulo)} · ${escapeHtml(fmtMoedaCurta(t.valor_alocado))} ↗</a>`
        )
        .join('');
    }

    setText('cong-kpi-votacoes', fmtNum(cong.total_votacoes));
    setText('cong-kpi-votos', fmtNum(cong.total_votos_individuais));
    setText('cong-kpi-pauta', fmtNum(cong.total_pauta_itens));
    setText('cong-kpi-cruzados', fmtNum(cong.total_vinculados_emendas));

    const dt = res.gerado_em_utc ? new Date(res.gerado_em_utc).toLocaleDateString('pt-BR') : '—';
    setText('hero-meta-sync', `Contrato api/v1 · ${fmtNum(DATA.search_index?.total_itens)} itens indexados · Atualizado em ${dt}`);
    setText('footer-build-info', `Movimento Brasil Conhece (MBC) · API v${DATA.catalog?.versao_api || '1.0.0'} · Build ${dt} · Código MIT · Conteúdo CC BY 4.0`);
  }

  function renderPulsoCivico() {
    const chipsTemas = document.getElementById('chips-temas-congresso');
    if (chipsTemas) {
      const temas = (DATA.congresso?.resumo_temas || []).slice(0, 7);
      chipsTemas.innerHTML = temas
        .map(
          (t) =>
            `<a class="pill" style="text-decoration:none;color:${escapeHtml(t.cor || '#102029')};background:${escapeHtml(t.bg || '#eef3f0')};border-color:transparent" href="congresso/index.html?tema=${encodeURIComponent(t.id)}">${escapeHtml(t.label)} (${fmtNum(t.total_votacoes)})</a>`
        )
        .join('');
    }

    const listaCong = document.getElementById('lista-votacoes-congresso');
    if (listaCong) {
      const vots = (DATA.congresso?.votacoes_recentes || []);
      const principais = vots.filter((v) => v.eh_votacao_principal && v.proposicao);
      const base = principais.length >= 4 ? principais : vots;
      // Deduplicar por proposição (evitando repetir o mesmo PL votado 2x no mesmo dia)
      const porProp = new Map();
      for (const v of base) {
        const chave = v.proposicao ? `${v.casa}:${v.proposicao}` : `id:${v.votacao_id}`;
        const prev = porProp.get(chave);
        if (!prev || (prev.tipo_votacao !== 'nominal' && v.tipo_votacao === 'nominal')) {
          porProp.set(chave, v);
        }
      }
      const exibidas = [...porProp.values()].slice(0, 5);
      listaCong.innerHTML = exibidas
        .map((v) => {
          const casaLbl = v.casa === 'senado' ? 'Senado' : 'Câmara';
          const titulo = v.proposicao ? `${v.proposicao} · ${casaLbl}` : `Votação no Plenário · ${casaLbl}`;
          const desc = v.ementa
            ? `${v.data_dia || ''} · ${v.ementa.slice(0, 125)}${v.ementa.length > 125 ? '…' : ''}`
            : `${v.data_dia || ''} · ${v.resultado_texto || 'Votação registrada em plenário'}`;
          const placar =
            v.tipo_votacao === 'nominal'
              ? `Sim ${fmtNum(v.placar_sim)} × ${fmtNum(v.placar_nao)} Não`
              : 'Simbólica';
          const qParam = v.proposicao ? `?q=${encodeURIComponent(v.proposicao)}` : '';
          return `
            <li>
              <a class="pulse-item" href="congresso/index.html${qParam}">
                <div>
                  <strong>${escapeHtml(titulo)}</strong>
                  <small>${escapeHtml(desc)}</small>
                </div>
                <span class="pulse-val">${escapeHtml(placar)}</span>
              </a>
            </li>
          `;
        })
        .join('');
    }

    const listaMun = document.getElementById('lista-top-municipios');
    if (listaMun) {
      const topMun = (DATA.emendas?.top_municipios || []).slice(0, 6);
      listaMun.innerHTML = topMun
        .map((m) => {
          const href = `emendas/index.html?uf=${encodeURIComponent(m.uf)}&municipio=${encodeURIComponent(m.codigo_ibge)}`;
          return `
            <li>
              <a class="pulse-item" href="${href}">
                <div>
                  <strong>${escapeHtml(m.nome)} (${escapeHtml(m.uf)})</strong>
                  <small>${fmtNum(m.total_emendas)} emenda(s) · IBGE ${escapeHtml(m.codigo_ibge)}</small>
                </div>
                <span class="pulse-val">${fmtMoedaCurta(m.valor_repassado)}</span>
              </a>
            </li>
          `;
        })
        .join('');
    }

    const listaEst = document.getElementById('lista-estudos-economia');
    if (listaEst) {
      const estudos = [...(DATA.economia?.estudos || [])];
      if (!estudos.some((e) => String(e.url || '').includes('pluralismo-godley'))) {
        estudos.push({
          titulo: 'Estudo 09 — Balanços de Godley, Moeda Endógena (BCB) e Motores da FBKF',
          resumo: 'Passivo Interno BCB (13,02% PIB), Placar Shapley da FBKF e Investimento Público Amplo (FGV IBRE 1947–2025).',
          url: 'economia/estudos/pluralismo-godley-moeda-endogena-fbkf/index.html',
        });
      }
      listaEst.innerHTML = estudos
        .map((e) => `
          <li>
            <a class="pulse-item" href="${escapeHtml(e.url)}">
              <div>
                <strong>${escapeHtml(e.titulo)}</strong>
                <small>${escapeHtml(e.resumo)}</small>
              </div>
              <span class="pulse-val">Abrir →</span>
            </a>
          </li>
        `)
        .join('');
    }

    const listaSugs = document.getElementById('lista-sugs-home');
    if (listaSugs) {
      const sugs = (DATA.pl_participativa?.sugs_recentes || []).slice(0, 4);
      if (sugs.length) {
        listaSugs.innerHTML = sugs
          .map((s) => `
            <li>
              <a class="pulse-item" href="pl_participativa/rastreador/index.html?q=${encodeURIComponent(s.identificacao)}">
                <div>
                  <strong>${escapeHtml(s.identificacao)} · ${escapeHtml(s.tema_cidadao || 'Cidadania')}</strong>
                  <small>${escapeHtml((s.ementa || '').slice(0, 118))}${(s.ementa || '').length > 118 ? '…' : ''}</small>
                </div>
                <span class="pulse-val">${s.tramitando ? `${fmtNum(s.dias_na_situacao || 0)}d` : 'Concluída'}</span>
              </a>
            </li>
          `)
          .join('');
      } else {
        listaSugs.innerHTML = `
          <li>
            <a class="pulse-item" href="pl_participativa/index.html">
              <div>
                <strong>4 Caminhos Constitucionais em Vídeo</strong>
                <small>e-Cidadania (20 mil), CLP Câmara (0 assinaturas), Municipal (5%) e Federal (1%).</small>
              </div>
              <span class="pulse-val">▶ Assistir</span>
            </a>
          </li>`;
      }
    }

    const listaArt = document.getElementById('lista-artigos-home');
    if (listaArt) {
      const artigos = (DATA.artigos?.artigos || []).slice(0, 4);
      listaArt.innerHTML = artigos
        .map((a) => {
          const href = a.url_dedicada ? `artigos/${a.url_dedicada}` : `artigos/${encodeURIComponent(a.id)}.html`;
          return `
          <li>
            <a class="pulse-item" href="${escapeHtml(href)}">
              <div>
                <strong>${escapeHtml(a.titulo)}</strong>
                <small>${escapeHtml(fmtDataBr(a.data))} · ${escapeHtml(a.trilha_label || a.trilha)}</small>
              </div>
              <span class="pulse-val">Ler →</span>
            </a>
          </li>
        `;
        })
        .join('');
    }

    const listaBol = document.getElementById('lista-boletins-home');
    if (listaBol) {
      const boletins = DATA.boletins?.boletins || [];
      listaBol.innerHTML = boletins
        .map((b) => `
          <li>
            <a class="pulse-item" href="boletins/index.html#${encodeURIComponent(b.id)}">
              <div>
                <strong>${escapeHtml(b.titulo)}</strong>
                <small>${escapeHtml(b.tema)} · ${escapeHtml(b.subtitulo)}</small>
              </div>
              <span class="pulse-val">Ler →</span>
            </a>
          </li>
        `)
        .join('');
    }

    // Renderizar automaticamente pilares plug-and-play descobertos (ex.: STF)
    const pillarsGrid = document.querySelector('.pillars-grid');
    const extras = DATA.pilares_extras || [];
    if (pillarsGrid && extras.length > 0) {
      for (const px of extras) {
        if (document.getElementById(`pilar-extra-${px.id}`)) continue;
        const cor = ['purple', 'blue', 'gold', 'emerald'].includes(px.cor) ? px.cor : 'purple';
        const btnCls = cor === 'blue' ? 'btn-blue' : cor === 'gold' ? 'btn-gold' : cor === 'purple' ? 'btn-purple' : 'btn-primary';
        const kpisHtml = (px.kpis || [])
          .map((k) => `<div class="p-metric"><strong>${escapeHtml(k.valor)}</strong><span>${escapeHtml(k.rotulo)}</span></div>`)
          .join('');
        const acoesHtml = (px.acoes || [])
          .map((a, i) => `<a class="btn ${i === 0 || a.primary ? btnCls : 'btn-sm'}" href="${escapeHtml(a.href)}">${escapeHtml(a.label)}</a>`)
          .join('');
        const svgIcone =
          px.id === 'meio_ambiente' || px.icone === 'folha'
            ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path>
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>
                </svg>`
            : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 3v18"></path>
                  <path d="m5 7 7-4 7 4"></path>
                  <path d="M3 14h6l-3-7-3 7z"></path>
                  <path d="M15 14h6l-3-7-3 7z"></path>
                </svg>`;
        const card = document.createElement('article');
        card.id = `pilar-extra-${px.id}`;
        card.className = `pillar-card pillar-${cor}`;
        card.innerHTML = `
          <div class="pillar-top">
            <span class="pillar-head-meta">
              <span class="pillar-icon pillar-icon-${cor}" aria-hidden="true">
                ${svgIcone}
              </span>
              <span class="pillar-num">${escapeHtml(px.kicker)}</span>
            </span>
            <span class="status-badge status-ativo">Novo</span>
          </div>
          <h3>${escapeHtml(px.titulo)}</h3>
          <p>${escapeHtml(px.descricao)}</p>
          ${kpisHtml ? `<div class="pillar-metrics">${kpisHtml}</div>` : ''}
          <div class="pillar-actions">${acoesHtml}</div>
        `;
        pillarsGrid.appendChild(card);
      }
    }
  }

  function iniciarBuscaGlobal() {
    const input = document.getElementById('mbc-search-input');
    const clearBtn = document.getElementById('mbc-search-clear');
    const resultsBox = document.getElementById('mbc-search-results');
    const shell = document.getElementById('global-search-shell');
    if (!input || !resultsBox) return;

    // Atalho moderno de teclado "/" para focar a busca global
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const tag = (ev.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.target?.isContentEditable) return;
      ev.preventDefault();
      input.focus();
      input.select();
    });

    const itens = DATA.search_index?.itens || [];
    let selectedIdx = -1;
    let currentMatches = [];

    const ROTULO_TIPO = {
      uf: 'Estado (UF)',
      municipio: 'Município',
      parlamentar: 'Parlamentar',
      partido: 'Partido',
      glossario_economia: 'Glossário Economia',
      glossario_emendas: 'Glossário Emendas',
      glossario_congresso: 'Glossário Congresso',
      proposicao: 'Proposição',
      estudo: 'Estudo & Simulador',
      artigo: 'Artigo Diário',
      boletim: 'Boletim MBC',
      congresso: 'Congresso',
      pilar: 'Pilar MBC',
    };

    function pontuar(item, tokens) {
      const titleNorm = norm(item.titulo);
      let score = 0;
      for (const tk of tokens) {
        if (titleNorm.startsWith(tk)) score += 12;
        else if (titleNorm.includes(tk)) score += 7;
        else if (item.keywords && item.keywords.includes(tk)) score += 3;
        else return 0;
      }
      if (item.tipo === 'uf' || item.tipo === 'municipio' || item.tipo === 'parlamentar') score += 2;
      return score;
    }

    function renderResultados(query) {
      const q = norm(query);
      clearBtn?.classList.toggle('hidden', q.length === 0);

      if (q.length < 2) {
        resultsBox.classList.remove('open');
        resultsBox.innerHTML = '';
        currentMatches = [];
        selectedIdx = -1;
        return;
      }

      const tokens = q.split(/\s+/).filter(Boolean);
      currentMatches = itens
        .map((item) => ({ item, score: pontuar(item, tokens) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12)
        .map((x) => x.item);

      selectedIdx = -1;

      if (currentMatches.length === 0) {
        resultsBox.innerHTML = `
          <div class="search-empty">
            Nenhum resultado encontrado para <strong>"${escapeHtml(query)}"</strong>. Tente uma cidade (ex.: São Paulo, Osasco, Brasília), um parlamentar, um partido ou termos como Selic, DBGG, Emenda Pix ou LAI.
          </div>
        `;
        resultsBox.classList.add('open');
        return;
      }

      const htmlItens = currentMatches
        .map((m, idx) => {
          const tagCls = `tag-${m.pilar}`;
          const tagLbl = ROTULO_TIPO[m.tipo] || m.pilar;
          return `
            <a class="search-item" role="option" data-idx="${idx}" href="${escapeHtml(m.url)}">
              <div>
                <span class="search-item-title">${escapeHtml(m.titulo)}</span>
                <span class="search-item-sub">${escapeHtml(m.subtitulo)}</span>
              </div>
              <span class="search-tag ${tagCls}">${escapeHtml(tagLbl)}</span>
            </a>
          `;
        })
        .join('');

      resultsBox.innerHTML = `
        <div class="search-result-head">
          <span>Resultados no Portal MBC</span>
          <span>${currentMatches.length} exibidos</span>
        </div>
        ${htmlItens}
      `;
      resultsBox.classList.add('open');
    }

    function destacarItem(novoIdx) {
      const links = resultsBox.querySelectorAll('.search-item');
      if (!links.length) return;
      selectedIdx = (novoIdx + links.length) % links.length;
      links.forEach((el, i) => el.classList.toggle('active', i === selectedIdx));
      links[selectedIdx].scrollIntoView({ block: 'nearest' });
    }

    input.addEventListener('input', () => renderResultados(input.value));
    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2) renderResultados(input.value);
    });
    input.addEventListener('keydown', (ev) => {
      if (!resultsBox.classList.contains('open')) return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        destacarItem(selectedIdx + 1);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        destacarItem(selectedIdx <= 0 ? currentMatches.length - 1 : selectedIdx - 1);
      } else if (ev.key === 'Enter' && selectedIdx >= 0 && currentMatches[selectedIdx]) {
        ev.preventDefault();
        window.location.href = currentMatches[selectedIdx].url;
      } else if (ev.key === 'Escape') {
        resultsBox.classList.remove('open');
      }
    });

    clearBtn?.addEventListener('click', () => {
      input.value = '';
      renderResultados('');
      input.focus();
    });

    document.addEventListener('click', (ev) => {
      if (shell && !shell.contains(ev.target)) {
        resultsBox.classList.remove('open');
      }
    });
  }

  function configurarPwa() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    let deferredPrompt = null;
    const btnInstall = document.getElementById('btn-install-pwa');
    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      deferredPrompt = ev;
      if (btnInstall) btnInstall.style.display = 'inline-flex';
    });

    btnInstall?.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      btnInstall.style.display = 'none';
    });
  }

  hidratarKpis();
  renderPulsoCivico();
  iniciarBuscaGlobal();
  configurarPwa();
})();
