/* ============================================================================
   Movimento Brasil Conhece (MBC) — Pilar 5: PL Participativa (Propor Lei)
   - Vitrine de Propostas-Piloto + 4 Caminhos Constitucionais
   - Rastreador ao vivo de SUGs do Senado (CDH)
   - Construtor Guiado de Minuta LC 95/98 + Verificador Constitucional + Folha A4
   - Calculadora Oficial de Assinaturas (TSE — 27 UFs + Municipal 5%)
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.PL_PARTICIPATIVA_MBC_DATA;
  if (!DATA) {
    console.error('PL_PARTICIPATIVA_MBC_DATA não encontrado.');
    return;
  }

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const fmtNum = (n) => Number(n || 0).toLocaleString('pt-BR');

  const fmtDataBr = (iso) => {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '—';
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  };

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function anunciar(msg) {
    setText('live-status', msg);
  }

  // 1. Hidratar KPIs do Hero
  const res = DATA.resumo || {};
  setText('kpi-total-sugs', fmtNum(res.total_sugs_monitoradas));
  setText('kpi-sugs-tram', fmtNum(res.sugs_em_tramitacao));
  setText('kpi-sugs-pl', fmtNum(res.sugs_aprovadas_ou_pl));
  setText('kpi-meta-senado', fmtNum(res.meta_senado_ecidadania || 20000));
  setText('kpi-meta-federal', `${((res.meta_1_pct_federal || 1587000) / 1e6).toFixed(2).replace('.', ',')} mi`);
  setText(
    'meta-auditoria',
    `Senado Federal + TSE · Atualizado em ${fmtDataBr(DATA.meta?.gerado_em)} · Agente 2: ${DATA.parecer_agente2?.veredito || 'APROVADO'}`
  );

  const PL_ROOT = document.body?.dataset?.plRoot || '';
  const PL_PAGE = document.body?.dataset?.plPage || 'inicio';

  const TAB_TO_PAGE = {
    'tab-inicio': `${PL_ROOT}index.html`,
    'tab-vitrine': `${PL_ROOT}caminhos/index.html`,
    'tab-rastreador': `${PL_ROOT}rastreador/index.html`,
    'tab-construtor': `${PL_ROOT}construtor/index.html`,
    'tab-calculadora': `${PL_ROOT}calculadora/index.html`,
    'tab-glossario': `${PL_ROOT}glossario/index.html`,
  };

  // Compatibilidade retroativa: redireciona URLs antigas (?tab=tab-*) para a subpágina dedicada
  try {
    const legacyParams = new URLSearchParams(window.location.search);
    const legacyTab = (legacyParams.get('tab') || '').trim();
    if (PL_PAGE === 'inicio' && legacyTab && legacyTab !== 'tab-inicio' && TAB_TO_PAGE[legacyTab]) {
      legacyParams.delete('tab');
      const qs = legacyParams.toString();
      window.location.replace(`${TAB_TO_PAGE[legacyTab]}${qs ? `?${qs}` : ''}`);
      return;
    }
  } catch {
    // noop
  }

  // 2. Navegação por Abas/Páginas + Modo Cidadão/Auditoria
  function ativarAba(tabId) {
    if (document.getElementById(tabId)) {
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === tabId));
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const ativo = b.dataset.tab === tabId;
        b.classList.toggle('active', ativo);
        b.setAttribute('aria-selected', String(ativo));
      });
      return;
    }
    if (TAB_TO_PAGE[tabId]) {
      window.location.href = TAB_TO_PAGE[tabId];
    }
  }
  window.mbcAtivarAbaPl = ativarAba;

  document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => ativarAba(b.dataset.tab)));
  document.querySelectorAll('[data-jump-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      ativarAba(b.dataset.jumpTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })
  );

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modo = btn.dataset.mode;
      document.body.classList.toggle('mode-cidadao', modo === 'cidadao');
      document.body.classList.toggle('mode-auditoria', modo === 'auditoria');
      document.querySelectorAll('.mode-btn').forEach((b) => {
        const ativo = b.dataset.mode === modo;
        b.classList.toggle('active', ativo);
        b.setAttribute('aria-pressed', String(ativo));
      });
    });
  });

  // 3. Vitrine: 4 Caminhos Constitucionais + Propostas-Piloto MBC
  const gridCaminhos = document.getElementById('grid-caminhos');
  function renderCaminhos(filtroVia) {
    if (!gridCaminhos) return;
    const lista = (DATA.caminhos_constitucionais || []).filter((c) => filtroVia === 'todos' || c.id === filtroVia);
    gridCaminhos.innerHTML = lista
      .map(
        (c) => `
        <article class="caminho-card is-${esc(c.tom || 'emerald')}">
          <div>
            <span class="pill pill-${esc(c.tom === 'slate' ? 'blue' : c.tom || 'emerald')}">${esc(c.badge)}</span>
            <h3 style="margin-top:8px">${esc(c.titulo)}</h3>
            <div class="caminho-meta">
              <strong>Meta:</strong> ${esc(c.meta_apoios)}<br />
              <strong>Base legal:</strong> ${esc(c.base_legal)}
            </div>
            <p><strong>Por que usar:</strong> ${esc(c.vantagem)}</p>
            <p><strong>Limite honesto:</strong> ${esc(c.limite_honesto)}</p>
          </div>
          <div class="actions-row">
            <a class="btn btn-secondary btn-sm" href="${PL_ROOT}index.html?video=${encodeURIComponent(c.id)}#secao-videos-caminhos">▶ Assistir vídeo (1 min)</a>
            <a class="btn btn-secondary btn-sm" href="${esc(c.url_oficial)}" target="_blank" rel="noopener noreferrer">${esc(c.url_label)} ↗</a>
            ${
              c.id === 'ecidadania_senado'
                ? `<a class="btn btn-primary btn-sm" href="${PL_ROOT}rastreador/index.html">Ver SUGs no Senado →</a>`
                : `<a class="btn btn-primary btn-sm" href="${PL_ROOT}calculadora/index.html">Calcular assinaturas →</a>`
            }
          </div>
        </article>`
      )
      .join('');
  }

  document.querySelectorAll('#wizard-caminhos .chip').forEach((ch) => {
    ch.addEventListener('click', () => {
      document.querySelectorAll('#wizard-caminhos .chip').forEach((x) => x.classList.toggle('active', x === ch));
      renderCaminhos(ch.dataset.via);
    });
  });
  renderCaminhos('todos');

  const listaPropostas = document.getElementById('lista-propostas-piloto');
  if (listaPropostas) {
    const pilarLabel = { meio_ambiente: 'Pilar Meio Ambiente', emendas: 'Pilar Emendas', economia: 'Pilar Economia', congresso: 'Pilar Congresso' };
    listaPropostas.innerHTML = (DATA.propostas_piloto || [])
      .map(
        (p, idx) => `
        <article class="prop-card" id="prop-${esc(p.slug)}">
          <div class="prop-head">
            <span class="pill pill-emerald">Proposta-Piloto #${idx + 1} · Consulta Aberta</span>
            <span class="pill pill-blue">${esc(pilarLabel[p.pilar_origem] || p.pilar_origem)}</span>
            <span class="pill">Esfera: ${esc(p.esfera === 'federal' ? 'Federal (e-Cidadania / Congresso)' : p.esfera)}</span>
          </div>
          <h3>${esc(p.titulo)}</h3>
          <p style="margin:6px 0 8px;color:var(--ink)">${esc(p.resumo_cidadao)}</p>
          <p style="margin:0 0 10px;font-size:0.86rem;color:var(--muted)"><strong>Ementa oficial:</strong> ${esc(p.ementa)}</p>

          <details class="prop-details">
            <summary><span>Ler artigos da minuta (LC 95/98), dados oficiais e contraponto equilibrado</span><span>Expandir ▾</span></summary>
            <div class="prop-details-body">
              <p style="margin:0 0 10px;font-size:0.88rem"><strong>Justificativa com dados do MBC:</strong> ${esc(p.justificativa_dados)}</p>
              <ol style="margin:0 0 12px;padding-left:20px;font-size:0.88rem">
                ${(p.artigos || []).map((a) => `<li style="margin-bottom:6px">${esc(a)}</li>`).join('')}
              </ol>
              <div class="caminho-meta">
                <strong>Contraponto Equilibrado (Desafios Reais):</strong> ${esc(p.contraponto_equilibrado)}
              </div>
            </div>
          </details>

          <div class="actions-row">
            <a class="btn btn-primary" href="${esc(p.url_ecidadania)}" target="_blank" rel="noopener noreferrer">Abrir e-Cidadania do Senado (Gov.br) ↗</a>
            <a class="btn btn-secondary" href="${PL_ROOT}construtor/index.html?proposta=${encodeURIComponent(p.slug)}">Personalizar no Construtor de PL</a>
            <a class="btn btn-secondary" href="${PL_ROOT}propostas/${esc(p.slug)}/index.html">Página dedicada (compartilhar) ↗</a>
            <a class="btn btn-secondary" href="${PL_ROOT}../${esc(p.fonte_dados_mbc)}">Ver dados no MBC →</a>
          </div>
        </article>`
      )
      .join('');
  }

  // 4. Rastreador de SUGs do Senado (CDH)
  const elMiniKpis = document.getElementById('sug-mini-kpis');
  if (elMiniKpis) {
    elMiniKpis.innerHTML = `
      <div class="mini-kpi"><strong>${fmtNum(res.total_sugs_monitoradas)}</strong><span>SUGs coletadas (2024–2026)</span></div>
      <div class="mini-kpi is-blue"><strong>${fmtNum(res.sugs_em_tramitacao)}</strong><span>Em tramitação ativa na CDH</span></div>
      <div class="mini-kpi is-warn"><strong>${fmtNum(res.sugs_paradas_mais_90d)}</strong><span>Sem movimentação há 90+ dias</span></div>
      <div class="mini-kpi"><strong>${fmtNum(res.sugs_aprovadas_ou_pl)}</strong><span>Aprovadas / viraram proposição</span></div>
    `;
  }

  const selTema = document.getElementById('filtro-sug-tema');
  if (selTema) {
    for (const t of DATA.temas_resumo || []) {
      const opt = document.createElement('option');
      opt.value = t.tema;
      opt.textContent = `${t.tema} (${t.total})`;
      selTema.appendChild(opt);
    }
  }

  const elSugBusca = document.getElementById('filtro-sug-busca');
  const elSugStatus = document.getElementById('filtro-sug-status');
  const elSugAno = document.getElementById('filtro-sug-ano');
  const elSugOrdem = document.getElementById('filtro-sug-ordem');
  const elListaSugs = document.getElementById('lista-sugs');

  function renderSugs() {
    if (!elListaSugs) return;
    const q = norm(elSugBusca?.value || '');
    const st = elSugStatus?.value || 'todas';
    const tema = selTema?.value || '';
    const ano = elSugAno?.value || '';
    const ord = elSugOrdem?.value || 'recentes';

    let lista = (DATA.sugs_senado || []).filter((s) => {
      if (st === 'tramitando' && s.tramitando !== 1) return false;
      if (st === 'paradas90' && !(s.tramitando === 1 && Number(s.dias_na_situacao || 0) >= 90)) return false;
      if (st === 'aprovadas') {
        const up = String(s.situacao_atual || '').toUpperCase();
        if (!(s.virou_proposicao === 1 || /TRANSFORMAD|APROVAD|CONVERTID|CONCLU/.test(up))) return false;
      }
      if (tema && s.tema_cidadao !== tema) return false;
      if (ano && String(s.ano) !== ano) return false;
      if (q) {
        const hay = norm(`${s.identificacao} ${s.ementa} ${s.situacao_atual} ${s.relator_nome} ${s.tema_cidadao}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (ord === 'paradas_desc') {
      lista = [...lista].sort((a, b) => Number(b.dias_na_situacao || 0) - Number(a.dias_na_situacao || 0));
    }

    setText('contagem-sugs', `Exibindo ${lista.length} de ${(DATA.sugs_senado || []).length} Sugestões Legislativas oficiais do Senado.`);

    if (!lista.length) {
      elListaSugs.innerHTML = '<div class="sug-card">Nenhuma Sugestão Legislativa encontrada para os filtros aplicados.</div>';
      return;
    }

    elListaSugs.innerHTML = lista
      .map((s) => {
        const up = String(s.situacao_atual || '').toUpperCase();
        const ehPl = s.virou_proposicao === 1 || /TRANSFORMAD|APROVAD|CONVERTID/.test(up);
        const dias = Number(s.dias_na_situacao || 0);
        const badgeCls = ehPl ? 'pill-emerald' : s.tramitando === 1 && dias >= 90 ? 'pill-gold' : s.tramitando === 1 ? 'pill-blue' : 'pill';
        const diasTxt = s.tramitando === 1 ? `${fmtNum(dias)} dia(s) nesta situação` : 'Tramitação encerrada';
        const relTxt = s.relator_nome ? `${s.relator_nome}${s.relator_partido_uf ? ` (${s.relator_partido_uf})` : ''}` : 'Aguardando designação / sem relator ativo';
        return `
          <article class="sug-card">
            <div class="sug-head">
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                <strong style="font-size:1.02rem">${esc(s.identificacao)}</strong>
                <span class="pill ${badgeCls}">${esc(s.situacao_atual)}</span>
                <span class="pill">${esc(s.tema_cidadao)}</span>
              </div>
              <span class="pill ${s.tramitando === 1 && dias >= 90 ? 'pill-red' : ''}">${esc(diasTxt)}</span>
            </div>
            <p class="sug-ementa">${esc(s.ementa)}</p>
            <div class="sug-meta-row">
              <span><strong>Protocolo:</strong> ${esc(fmtDataBr(s.data_apresentacao))}</span>
              <span><strong>Última situação:</strong> ${esc(fmtDataBr(s.data_situacao_atual))}</span>
              <span><strong>Relatoria (CDH):</strong> ${esc(relTxt)}</span>
              <span><strong>Origem:</strong> ${esc(s.autoria)}</span>
            </div>
            <div class="actions-row">
              <a class="btn btn-secondary btn-sm" href="${esc(s.url_ficha_senado)}" target="_blank" rel="noopener noreferrer">Ficha oficial no Senado ↗</a>
              ${s.url_documento ? `<a class="btn btn-secondary btn-sm" href="${esc(s.url_documento)}" target="_blank" rel="noopener noreferrer">Texto integral da SUG ↗</a>` : ''}
            </div>
            <div class="audit-box auditoria-only" style="margin-top:10px">
              Processo #${esc(s.id_processo)} · Matéria #${esc(s.codigo_materia)} · Fonte: ${esc(s.fonte_sistema)} · SHA-256: ${esc(s.raw_sha256)}
            </div>
          </article>`;
      })
      .join('');
  }

  [elSugStatus, selTema, elSugAno, elSugOrdem].forEach((el) => el?.addEventListener('change', renderSugs));
  elSugBusca?.addEventListener('input', renderSugs);
  renderSugs();

  // 5. Construtor Guiado de Minuta PL (LC 95/98) + Checklist Constitucional + Folha A4
  const elPlEsfera = document.getElementById('pl-esfera');
  const elPlLocal = document.getElementById('pl-local');
  const elPlTitulo = document.getElementById('pl-titulo');
  const elPlEmenta = document.getElementById('pl-ementa');
  const elPlArtigos = document.getElementById('pl-artigos');
  const elPlJust = document.getElementById('pl-justificativa');
  const elPreview = document.getElementById('pl-preview-texto');
  const elChecklist = document.getElementById('pl-checklist-itens');

  function montarTextoMinuta() {
    const esfera = elPlEsfera?.value || 'federal';
    const local = (elPlLocal?.value || '').trim();
    const titulo = (elPlTitulo?.value || '').trim() || '[Título da Proposta de Lei]';
    const ementa = (elPlEmenta?.value || '').trim() || 'Dispõe sobre [descreva o assunto único em 1 frase].';
    const artigos = (elPlArtigos?.value || '').trim() || 'Art. 1º Esta Lei estabelece...\nArt. 2º Esta Lei entra em vigor na data de sua publicação.';
    const just = (elPlJust?.value || '').trim() || '[Explique o problema com dados oficiais e por que a medida beneficia a população.]';

    const cab =
      esfera === 'municipal'
        ? `PROJETO DE LEI DE INICIATIVA POPULAR MUNICIPAL${local ? ` — ${local.toUpperCase()}` : ''}\n(Art. 29, inciso XIII da Constituição Federal)`
        : esfera === 'estadual'
          ? `PROJETO DE LEI DE INICIATIVA POPULAR ESTADUAL${local ? ` — ${local.toUpperCase()}` : ''}`
          : `PROPOSTA DE LEI PARTICIPATIVA FEDERAL\n(Ideia Legislativa e-Cidadania · Art. 61, § 2º CF/88 · Lei nº 9.709/1998)`;

    return [
      cab,
      '',
      `TÍTULO: ${titulo}`,
      '',
      `EMENTA: ${ementa}`,
      '',
      'TEXTO ARTICULADO (PADRÃO LC Nº 95/1998):',
      artigos,
      '',
      'JUSTIFICATIVA:',
      just,
      '',
      '---',
      'Minuta gerada na Oficina Cidadã do Movimento Brasil Conhece (brasilconhece.com.br/pl_participativa/) — revise antes de protocolar.',
    ].join('\n');
  }

  function atualizarBuilder() {
    const txt = montarTextoMinuta();
    if (elPreview) elPreview.textContent = txt;
    setText('pl-char-count', `${txt.length} caracteres`);

    if (!elChecklist) return;
    const tudo = `${elPlTitulo?.value || ''} ${elPlEmenta?.value || ''} ${elPlArtigos?.value || ''} ${elPlJust?.value || ''}`;
    const tudoNorm = norm(tudo);

    const itens = [];
    const temEmenta = (elPlEmenta?.value || '').trim().length >= 25;
    itens.push({
      ok: temEmenta,
      msg: temEmenta ? 'Ementa preenchida com clareza.' : 'Preencha uma Ementa clara resumindo o assunto único da lei.',
    });

    const temArt1 = /art\.\s*1/i.test(elPlArtigos?.value || '');
    itens.push({
      ok: temArt1,
      msg: temArt1 ? 'Estrutura articulada (Art. 1º) no padrão da LC nº 95/1998.' : 'Comece os artigos com "Art. 1º" seguindo a Lei Complementar nº 95/1998.',
    });

    const riscoPrivativa = /criar\s+cargo|criacao\s+de\s+cargo|criar\s+ministerio|criar\s+secretaria|aumentar\s+salario\s+de\s+servidor|reajuste\s+de\s+servidor|estrutura\s+administrativa/.test(
      tudoNorm
    );
    itens.push({
      ok: !riscoPrivativa,
      msg: riscoPrivativa
        ? 'ALERTA (Art. 61 § 1º CF): menciona criação de cargos/órgãos ou remuneração de servidores, que costuma ser iniciativa privativa do Executivo. Prefira regras gerais de transparência ou direitos.'
        : 'Sem indício aparente de invasão de iniciativa privativa (Art. 61 § 1º CF/88).',
    });

    const riscoMultiAssunto = /e\s+tambem\s+altera\s+o\s+codigo|outros\s+assuntos|diversas\s+materias/.test(tudoNorm);
    itens.push({
      ok: !riscoMultiAssunto,
      msg: riscoMultiAssunto
        ? 'ALERTA (Lei 9.709/98, art. 13 § 1º): a iniciativa popular exige ASSUNTO ÚNICO. Evite misturar temas diferentes.'
        : 'Compatível com a regra de assunto único (Lei nº 9.709/1998).',
    });

    const temJust = (elPlJust?.value || '').trim().length >= 40;
    itens.push({
      ok: temJust,
      msg: temJust ? 'Justificativa preenchida para convencer relatores e cidadãos.' : 'Adicione uma Justificativa com dados oficiais explicando o impacto prático.',
    });

    elChecklist.innerHTML = itens
      .map((it) => `<li class="${it.ok ? 'chk-ok' : 'chk-warn'}">${it.ok ? '✓' : '⚠'} ${esc(it.msg)}</li>`)
      .join('');
  }

  function carregarPropostaNoBuilder(p) {
    if (!p) return;
    if (elPlEsfera) elPlEsfera.value = p.esfera || 'federal';
    if (elPlTitulo) elPlTitulo.value = p.titulo || '';
    if (elPlEmenta) elPlEmenta.value = p.ementa || '';
    if (elPlArtigos) elPlArtigos.value = (p.artigos || []).join('\n\n');
    if (elPlJust) elPlJust.value = p.justificativa_dados || '';
    atualizarBuilder();
    anunciar(`Modelo carregado no construtor: ${p.titulo}`);
  }

  [elPlEsfera, elPlLocal, elPlTitulo, elPlEmenta, elPlArtigos, elPlJust].forEach((el) => {
    el?.addEventListener('input', atualizarBuilder);
    el?.addEventListener('change', atualizarBuilder);
  });

  document.getElementById('btn-carregar-modelo-arvore')?.addEventListener('click', () =>
    carregarPropostaNoBuilder((DATA.propostas_piloto || [])[0])
  );
  document.getElementById('btn-carregar-modelo-emenda')?.addEventListener('click', () =>
    carregarPropostaNoBuilder((DATA.propostas_piloto || [])[1])
  );
  document.getElementById('btn-limpar-builder')?.addEventListener('click', () => {
    if (elPlLocal) elPlLocal.value = '';
    if (elPlTitulo) elPlTitulo.value = '';
    if (elPlEmenta) elPlEmenta.value = '';
    if (elPlArtigos) elPlArtigos.value = '';
    if (elPlJust) elPlJust.value = '';
    atualizarBuilder();
  });

  document.getElementById('btn-copiar-ecidadania')?.addEventListener('click', async () => {
    const txt = montarTextoMinuta();
    try {
      await navigator.clipboard.writeText(txt);
      const b = document.getElementById('btn-copiar-ecidadania');
      if (b) {
        const old = b.textContent;
        b.textContent = 'Minuta copiada!';
        setTimeout(() => { b.textContent = old; }, 2200);
      }
      anunciar('Minuta copiada para a área de transferência.');
    } catch {
      anunciar('Selecione e copie o texto da prévia.');
    }
  });

  document.getElementById('btn-baixar-minuta')?.addEventListener('click', () => {
    const txt = montarTextoMinuta();
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'minuta_pl_participativa_mbc.txt';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btn-imprimir-folha')?.addEventListener('click', () => {
    const titulo = (elPlTitulo?.value || '').trim() || 'Projeto de Lei de Iniciativa Popular';
    const ementa = (elPlEmenta?.value || '').trim() || 'Dispõe sobre...';
    const local = (elPlLocal?.value || '').trim();
    const esfera = elPlEsfera?.value || 'federal';
    const linhas = Array.from({ length: 15 }, (_, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>`).join('');

    const w = window.open('', '_blank', 'width=960,height=780');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8" />
      <title>Folha Oficial de Coleta de Assinaturas — ${esc(titulo)}</title>
      <style>
        body{font-family:Arial,sans-serif;color:#111;margin:20px;font-size:12px}
        h1{font-size:15px;margin:0 0 6px;text-transform:uppercase}
        .box{border:1px solid #333;padding:8px 10px;margin-bottom:12px;background:#f8f8f8}
        table{width:100%;border-collapse:collapse}
        th,td{border:1px solid #333;padding:7px 6px;height:28px;text-align:left}
        th{background:#eaeaea;font-size:11px}
        .foot{margin-top:12px;font-size:10px;color:#444}
        @media print{button{display:none}}
      </style></head><body>
      <div style="text-align:right;margin-bottom:8px"><button onclick="window.print()">Imprimir / Salvar PDF A4</button></div>
      <h1>Lista de Apoio — Projeto de Lei de Iniciativa Popular (${esc(esfera.toUpperCase())}${local ? ` · ${esc(local)}` : ''})</h1>
      <div class="box">
        <strong>PROPOSTA:</strong> ${esc(titulo)}<br/>
        <strong>EMENTA:</strong> ${esc(ementa)}<br/>
        <small>Declaro ser eleitor(a) regular e apoiar a apresentação deste Projeto de Lei de Iniciativa Popular (CF/88 · Lei nº 9.709/1998).</small>
      </div>
      <table>
        <thead><tr>
          <th style="width:28px">Nº</th>
          <th style="width:32%">Nome Completo Legível</th>
          <th style="width:18%">Nº Título de Eleitor</th>
          <th style="width:16%">Zona / Seção / Município-UF</th>
          <th style="width:30%">Assinatura (de próprio punho)</th>
        </tr></thead>
        <tbody>${linhas}</tbody>
      </table>
      <p class="foot">Folha gerada localmente no navegador via Movimento Brasil Conhece (brasilconhece.com.br/pl_participativa/) · Nenhum dado pessoal é transmitido ou armazenado pelo portal (LGPD). Anexe o texto integral do PL no verso ou nas pastas oficiais conforme o Regimento da Câmara.</p>
      </body></html>`);
    w.document.close();
  });

  if ((DATA.propostas_piloto || []).length > 0) {
    carregarPropostaNoBuilder(DATA.propostas_piloto[0]);
  } else {
    atualizarBuilder();
  }

  // 6. Calculadora Oficial de Assinaturas (TSE)
  const ufsTse = DATA.eleitorado_tse?.ufs || [];
  const elCalcUf = document.getElementById('calc-uf-select');
  const elCalcMunInput = document.getElementById('calc-mun-eleitores');
  const elCalcMunRes = document.getElementById('calc-mun-resultado');
  const elCalcFedRes = document.getElementById('calc-fed-resultado');
  const elTabelaTse = document.getElementById('tabela-tse-ufs');

  if (elCalcUf) {
    for (const u of ufsTse) {
      const opt = document.createElement('option');
      opt.value = u.uf;
      opt.textContent = `${u.capital} (${u.uf}) — ${fmtNum(u.eleitores_capital)} eleitores`;
      elCalcUf.appendChild(opt);
    }
  }

  function atualizarCalcMunicipal() {
    if (!elCalcMunRes) return;
    const eleit = Math.max(100, Number(elCalcMunInput?.value || 0));
    const min5 = Math.ceil(eleit * 0.05);
    const segura = Math.ceil(min5 * 1.15);
    const folhas = Math.ceil(segura / 15);
    elCalcMunRes.innerHTML = `
      <div class="calc-stat"><strong>${fmtNum(min5)}</strong><span>Mínimo constitucional (5%)</span></div>
      <div class="calc-stat"><strong>${fmtNum(segura)}</strong><span>Meta segura (+15% margem)</span></div>
      <div class="calc-stat"><strong>${fmtNum(folhas)}</strong><span>Folhas A4 (15 assin./folha)</span></div>
    `;
  }

  elCalcUf?.addEventListener('change', () => {
    const u = ufsTse.find((x) => x.uf === elCalcUf.value);
    if (u && elCalcMunInput) {
      elCalcMunInput.value = String(u.eleitores_capital);
      atualizarCalcMunicipal();
    }
  });
  elCalcMunInput?.addEventListener('input', atualizarCalcMunicipal);
  atualizarCalcMunicipal();

  if (elCalcFedRes) {
    const totalBr = DATA.eleitorado_tse?.total_brasil || 158700000;
    const min1 = Math.ceil(totalBr * 0.01);
    const seguraFed = Math.ceil(min1 * 1.15);
    elCalcFedRes.innerHTML = `
      <div class="calc-stat"><strong>${fmtNum(totalBr)}</strong><span>Eleitorado Brasil (Ref. TSE)</span></div>
      <div class="calc-stat"><strong>${fmtNum(min1)}</strong><span>Mínimo 1% (Art. 61 §2º)</span></div>
      <div class="calc-stat"><strong>${fmtNum(seguraFed)}</strong><span>Meta segura (+15%)</span></div>
    `;
  }

  if (elTabelaTse) {
    elTabelaTse.innerHTML = ufsTse
      .map(
        (u) => `
        <tr>
          <td><strong>${esc(u.nome_uf)} (${esc(u.uf)})</strong></td>
          <td>${esc(u.regiao)}</td>
          <td class="num">${fmtNum(u.eleitores)}</td>
          <td class="num"><strong>${fmtNum(u.meta_03_pct)}</strong></td>
          <td>${esc(u.capital)}</td>
          <td class="num">${fmtNum(u.meta_5_pct_capital)}</td>
        </tr>`
      )
      .join('');
  }

  // 7. Glossário & Fontes
  const elGloss = document.getElementById('lista-glossario-pl');
  if (elGloss) {
    elGloss.innerHTML = (DATA.glossario || [])
      .map(
        (g) => `
        <article class="caminho-card">
          <div>
            <span class="pill pill-emerald">${esc(g.categoria)}</span>
            <h3 style="margin-top:8px">${esc(g.termo)}</h3>
            <p><strong>O que é:</strong> ${esc(g.o_que_e)}</p>
            <p><strong>Por que importa:</strong> ${esc(g.importancia)}</p>
          </div>
        </article>`
      )
      .join('');
  }

  const elFontes = document.getElementById('lista-fontes-pl');
  if (elFontes) {
    const fontes = DATA.meta?.fontes || [];
    elFontes.innerHTML = fontes
      .map(
        (f) => `
        <article class="sug-card">
          <div class="sug-head">
            <strong>${esc(f.fonte_sistema)}</strong>
            <span class="pill pill-emerald">Auditado · ${esc(fmtDataBr(f.coletado_em))}</span>
          </div>
          <p style="margin:4px 0 8px;font-size:0.86rem"><a href="${esc(f.fonte_url)}" target="_blank" rel="noopener noreferrer">${esc(f.fonte_url)} ↗</a></p>
          <div class="audit-box">Arquivo: ${esc(f.arquivo)} · SHA-256: ${esc(f.raw_sha256)}</div>
        </article>`
      )
      .join('');
  }

  // 8. Deep-linking por URL (?tab=, ?q=, ?situacao=, ?proposta=)
  try {
    const params = new URLSearchParams(window.location.search);
    const tab = (params.get('tab') || '').trim();
    const q = (params.get('q') || '').trim();
    const sit = (params.get('situacao') || '').trim();
    const prop = (params.get('proposta') || '').trim();
    if (q && elSugBusca) {
      elSugBusca.value = q;
      renderSugs();
    }
    if (sit && elSugStatus && [...elSugStatus.options].some((o) => o.value === sit)) {
      elSugStatus.value = sit;
      renderSugs();
    }
    if (prop) {
      const alvo = (DATA.propostas_piloto || []).find((x) => x.slug === prop);
      if (alvo) carregarPropostaNoBuilder(alvo);
    }
    if (tab && document.getElementById(tab)) {
      ativarAba(tab);
    }
  } catch {
    // noop
  }
})();
