/* ============================================================================
   Pilar 4: Meio Ambiente — Movimento Brasil Conhece (MBC)
   Aplicação 100% estática e offline · Zero CDNs · Modo Cidadão & Modo Auditoria
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.MEIO_AMBIENTE_MBC_DATA;
  if (!DATA) {
    console.error('MEIO_AMBIENTE_MBC_DATA não encontrado. Execute node meio_ambiente/rodar_pipeline.mjs');
    return;
  }

  const state = {
    eixoAtivo: 'todos',
    buscaMitos: '',
    buscaCongresso: '',
    buscaGlossario: '',
    expandirTodosMitos: false,
  };

  const INDICADORES_MAP = new Map((DATA.indicadores || []).map((i) => [i.indicador_id, i]));

  const ROTULO_CURTO_IND = {
    'IND-AGUA-IRRIGACAO': 'Irrigação (retirada)',
    'IND-AGUA-URBANO': 'Abastecimento urbano',
    'IND-AGUA-PERDAS-REDE': 'Água perdida na rede',
    'IND-ESGOTO-TRATADO': 'Esgoto tratado',
    'IND-GEE-USO-TERRA': 'Desmatamento / Terra',
    'IND-GEE-AGROPECUARIA': 'Agropecuária',
    'IND-GEE-ENERGIA': 'Setor de Energia',
    'IND-DESMAT-AMAZONIA-2025': 'Amazônia (PRODES 2025)',
    'IND-DESMAT-CERRADO-2025': 'Cerrado (PRODES 2025)',
    'IND-RSU-RECICLAGEM': 'Reciclagem de secos',
    'IND-RSU-LIXOES': 'Lixo em lixões',
    'IND-IBAMA-ARRECADACAO-2024': 'Multas arrecadadas (2024)',
    'IND-IBAMA-PRESCRICAO': 'Multas prescritas (2020–24)',
    'IND-IBAMA-EFETIVO': 'Efetivo atual IBAMA',
    'IND-ORCAMENTO-AMBIENTAL': 'Orçamento Gestão Ambiental',
  };

  const EIXO_PARA_LAI = {
    agua_saneamento: 'LAI-LAC-AMB-01-PERDAS-ESGOTO',
    lixo_reciclagem: 'LAI-LAC-AMB-02-LOGISTICA-REVERSA-LIXOES',
    fiscalizacao_estado: 'LAI-LAC-AMB-03-MULTAS-PRESCRICAO-IBAMA',
    clima_emissoes: 'LAI-LAC-AMB-04-OUTORGAS-AGUA-DESMATAMENTO',
  };

  function fmtPtTexto(str) {
    return String(str || '').replace(/(\d+)\.(\d+)(%|\s*(?:bilh|milh|p\.p\.|km))/gi, '$1,$2$3');
  }

  function fmtValorInd(ind) {
    if (!ind) return '—';
    const val = Number(ind.valor);
    const u = String(ind.unidade || '');
    if (u.includes('R$ bilhões')) {
      return `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bi`;
    }
    if (u.includes('km²')) {
      return `${val.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} km²`;
    }
    if (u.startsWith('%')) {
      const dec = Number.isInteger(val) ? 0 : 1;
      return `${val.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
    }
    return `${val.toLocaleString('pt-BR')} ${u}`;
  }

  const SUB_ROOT = window.MBC_SUBTOPIC_ROOT || '';

  function linkCruzadoMito(m) {
    if (m.id === 'mito-07-orcamento-economia') {
      return { href: `${SUB_ROOT}../economia/brasil-em-numeros/index.html`, label: 'Ver Orçamento & Obras (Economia) →' };
    }
    if (m.eixo === 'agua_saneamento') {
      return { href: `${SUB_ROOT}../emendas/index.html?q=saneamento`, label: 'Ver Emendas de Saneamento →' };
    }
    return {
      href: `${SUB_ROOT}../congresso/votacoes/index.html?tema=meio_ambiente_agro`,
      label: 'Votações Ambientais no Congresso →',
    };
  }

  function slugifyStr(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72);
  }

  function isModoAuditoria() {
    return document.body.classList.contains('mode-auditoria');
  }

  function norm(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPct(v, dec = 1) {
    return `${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}%`;
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function anunciar(msg) {
    const el = document.getElementById('live-status');
    if (el) el.textContent = msg;
  }

  function corVetor(cat) {
    if (cat === 'empresas_setores') return '#15538a';
    if (cat === 'estado') return '#a31f16';
    if (cat === 'misto') return '#8c5a04';
    return '#0b4f3a';
  }

  function labelVetor(cat) {
    if (cat === 'empresas_setores') return 'Grandes Setores / Empresas';
    if (cat === 'estado') return 'Dever / Gestão Estatal';
    if (cat === 'misto') return 'Misto (Urbano/Energia)';
    return 'Escala Individual / Rural';
  }

  function hidratarKpis() {
    const res = DATA.resumo || {};
    const k = res.kpis_destaque || {};
    setText('kpi-agua-irrigacao', fmtPct(k.agua_irrigacao_pct, 1));
    setText('kpi-agua-perdas', fmtPct(k.agua_perdas_rede_pct, 1));
    setText('kpi-gee-terra-agro', fmtPct(k.gee_uso_terra_agro_pct, 0));
    setText('kpi-reciclagem', fmtPct(k.reciclagem_secos_pct, 1));
    setText('kpi-lixoes', fmtPct(k.lixoes_inadequado_pct, 1));
    setText('kpi-ibama-presc', `R$ ${Number(k.ibama_prescricao_bi || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} bi`);
    setText('kpi-ibama-efetivo', fmtPct(k.ibama_efetivo_pct, 0));
    setText('kpi-mitos-total', String(res.total_mitos_verdades || 0));
    setText('kpi-congresso-total', String(res.total_pautas_congresso || 0));

    const p2 = DATA.parecer_agente2;
    const dt = p2?.gerado_em_utc ? new Date(p2.gerado_em_utc).toLocaleDateString('pt-BR') : '—';
    setText(
      'meta-auditoria-info',
      p2
        ? `Parecer Agente 2: ${p2.veredito} (${p2.checks_aprovados}/${p2.total_checks} critérios) · Atualizado em ${dt}.`
        : 'Base auditada MBC.'
    );
  }

  function renderMitos() {
    const container = document.getElementById('grid-mitos');
    if (!container) return;

    const q = norm(state.buscaMitos);
    const filtrados = (DATA.mitos_verdades || []).filter((m) => {
      if (state.eixoAtivo !== 'todos' && m.eixo !== state.eixoAtivo) return false;
      if (!q) return true;
      const texto = norm(
        `${m.mito_comum} ${m.verdade_curta} ${m.escala_individual_vs_vetores} ${m.papel_empresas} ${m.papel_estado} ${m.eixo_label} ${(m.como_cobrar || []).join(' ')}`
      );
      return texto.includes(q);
    });

    setText(
      'contagem-mitos',
      `Exibindo ${filtrados.length} de ${(DATA.mitos_verdades || []).length} cards auditados de Mitos & Verdades.`
    );

    if (filtrados.length === 0) {
      container.innerHTML = `<div class="card"><p class="card-sub">Nenhum card encontrado para o filtro atual. Limpe a busca ou selecione "Todos os eixos".</p></div>`;
      return;
    }

    const abrirPorPadrao = isModoAuditoria() || state.expandirTodosMitos;

    container.innerHTML = filtrados
      .map((m) => {
        const clsPill =
          m.veredito === 'MITO' ? 'pill-mito' : m.veredito === 'MEIA_VERDADE' ? 'pill-meia' : 'pill-verdade';
        const fontesLinks = (m.proveniencia || [])
          .map(
            (p) =>
              `<a href="${escapeHtml(p.fonte_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.fonte_sistema)} (${escapeHtml(p.periodo)})</a>`
          )
          .join(' · ');
        const hashes = (m.proveniencia || [])
          .map((p) => `${p.fonte_sistema}: ${p.raw_sha256.slice(0, 16)}...`)
          .join(' | ');
        const passos = (m.como_cobrar || []).map((step) => `<li>${escapeHtml(fmtPtTexto(step))}</li>`).join('');
        const bigNumsHtml = (m.indicador_ids || [])
          .slice(0, 3)
          .map((id) => INDICADORES_MAP.get(id))
          .filter(Boolean)
          .map(
            (ind) => `
              <div class="mito-bn" style="--bn-color:${corVetor(ind.vetor_responsavel)}">
                <strong>${escapeHtml(fmtValorInd(ind))}</strong>
                <span>${escapeHtml(ROTULO_CURTO_IND[ind.indicador_id] || ind.titulo)}</span>
              </div>
            `
          )
          .join('');
        const linkPilar = linkCruzadoMito(m);

        return `
          <article class="mito-card veredito-${escapeHtml(m.veredito)}" id="${escapeHtml(m.id)}">
            <div class="mito-head">
              <span class="pill ${clsPill}">${escapeHtml(m.veredito_label)}</span>
              <span class="pill">${escapeHtml(m.eixo_label)}</span>
            </div>
            <h3 class="mito-quote">${escapeHtml(m.mito_comum)}</h3>
            ${bigNumsHtml ? `<div class="mito-bignums">${bigNumsHtml}</div>` : ''}
            <p class="mito-verdade"><strong>Nos dados oficiais:</strong> ${escapeHtml(fmtPtTexto(m.verdade_curta))}</p>

            <details class="mito-details"${abrirPorPadrao ? ' open' : ''}>
              <summary>
                <span>Ver análise completa: Empresas × Estado, Contraponto e Como Cobrar</span>
                <span class="details-hint">Expandir ▾</span>
              </summary>
              <div class="mito-details-body">
                <p class="mito-escala"><strong>Escala Individual × Grandes Vetores:</strong> ${escapeHtml(fmtPtTexto(m.escala_individual_vs_vetores))}</p>

                <div class="vetores-grid">
                  <div class="vetor-box empresas">
                    <h4>Empresas &amp; Setores</h4>
                    <p>${escapeHtml(fmtPtTexto(m.papel_empresas))}</p>
                  </div>
                  <div class="vetor-box estado">
                    <h4>Dever do Estado</h4>
                    <p>${escapeHtml(fmtPtTexto(m.papel_estado))}</p>
                  </div>
                  <div class="vetor-box contraponto">
                    <h4>Contraponto Equilibrado</h4>
                    <p>${escapeHtml(fmtPtTexto(m.contraponto_equilibrado))}</p>
                  </div>
                </div>

                <div class="cobrar-box">
                  <h4>Como cobrar na prática (Art. 225 CF/88)</h4>
                  <ul>${passos}</ul>
                </div>
              </div>
            </details>

            <div class="mito-footer">
              <span><strong>Fontes:</strong> ${fontesLinks}</span>
              <div class="mito-footer-actions">
                <a class="btn btn-secondary btn-sm" href="${SUB_ROOT}mitos/${escapeHtml(slugifyStr(m.id.replace(/^mito-\d+-/, '')))}/index.html">Link direto</a>
                <a class="btn btn-secondary btn-sm" href="${escapeHtml(linkPilar.href)}">${escapeHtml(linkPilar.label)}</a>
                <button type="button" class="btn btn-primary btn-sm btn-ir-lai" data-eixo-lai="${escapeHtml(m.eixo)}">Ver Minuta LAI →</button>
              </div>
            </div>

            <div class="auditoria-only audit-meta-box">
              <strong>Auditoria Agente 2:</strong> Indicadores [${escapeHtml((m.indicador_ids || []).join(', '))}] · SHA-256: ${escapeHtml(hashes)}
            </div>
          </article>
        `;
      })
      .join('');

    container.querySelectorAll('.btn-ir-lai').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eixo = btn.dataset.eixoLai;
        const laiId = EIXO_PARA_LAI[eixo];
        ativarAba('tab-cobrar');
        if (laiId) {
          const card = document.getElementById(`card-${laiId}`);
          if (card) {
            const det = card.querySelector('details');
            if (det) det.open = true;
            card.classList.remove('flash-card');
            void card.offsetWidth;
            card.classList.add('flash-card');
            setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
          }
        }
        anunciar('Aba Como Cobrar aberta na minuta LAI correspondente.');
      });
    });
  }

  function renderGraficoBarrasSvg(comp) {
    const itens = comp.itens || [];
    const maxVal = Math.max(...itens.map((i) => Number(i.valor || 0)), 1);
    const barH = 26;
    const gap = 14;
    const labelW = 195;
    const chartW = 240;
    const totalW = labelW + chartW + 72;
    const totalH = itens.length * (barH + gap) + 12;

    const rows = itens
      .map((item, idx) => {
        const y = idx * (barH + gap) + 6;
        const w = Math.max(4, Math.round((item.valor / maxVal) * chartW));
        const fill = corVetor(item.categoria);
        const valFmt = `${Number(item.valor).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${comp.unidade}`;
        const labelCurto = item.label.length > 29 ? `${item.label.slice(0, 28)}…` : item.label;
        return `
          <g>
            <text x="${labelW - 8}" y="${y + 17}" text-anchor="end" font-size="12" fill="#102029" font-family="Inter, Segoe UI, system-ui, sans-serif">${escapeHtml(labelCurto)}</text>
            <rect x="${labelW}" y="${y + 2}" width="${chartW}" height="${barH - 4}" rx="5" fill="#eef3f0"></rect>
            <rect x="${labelW}" y="${y + 2}" width="${w}" height="${barH - 4}" rx="5" fill="${fill}"></rect>
            <text x="${labelW + chartW + 8}" y="${y + 17}" font-size="12" font-weight="700" fill="#102029" font-family="Inter, Segoe UI, system-ui, sans-serif">${escapeHtml(valFmt)}</text>
          </g>
        `;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${totalW} ${totalH}" width="100%" role="img" aria-label="${escapeHtml(comp.titulo)}">
        ${rows}
      </svg>
    `;
  }

  function renderEscala() {
    const grid = document.getElementById('grid-comparativos');
    if (grid) {
      grid.innerHTML = (DATA.comparativos || [])
        .map(
          (c) => `
          <article class="card">
            <h3 class="card-title">${escapeHtml(c.titulo)}</h3>
            <p class="card-sub">${escapeHtml(c.subtitulo)}</p>
            <div class="chart-svg-wrap">${renderGraficoBarrasSvg(c)}</div>
            <p class="chart-conclusao"><strong>Leitura de Escala:</strong> ${escapeHtml(fmtPtTexto(c.conclusao_escala))}</p>
            <p style="margin:10px 0 0;font-size:0.82rem;color:var(--muted)">
              Fonte: <a href="${escapeHtml(c.fonte_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.fonte_sistema)}</a>
              <span class="auditoria-only"> · SHA-256: <code>${escapeHtml(c.raw_sha256.slice(0, 14))}...</code></span>
            </p>
          </article>
        `
        )
        .join('');
    }

    const tbody = document.getElementById('tabela-indicadores');
    if (tbody) {
      tbody.innerHTML = (DATA.indicadores || [])
        .map(
          (i) => `
          <tr>
            <td>
              <strong>${escapeHtml(i.titulo)}</strong>
              <div style="font-size:0.82rem;color:var(--ink-soft);margin-top:3px">${escapeHtml(fmtPtTexto(i.resumo_cidadao))}</div>
              <div class="auditoria-only" style="font-size:0.78rem;color:var(--muted);margin-top:3px">Nota: ${escapeHtml(i.nota_metodologica)} · SHA-256: <code>${escapeHtml(i.raw_sha256.slice(0, 14))}...</code></div>
            </td>
            <td><strong>${Number(i.valor).toLocaleString('pt-BR')}</strong> ${escapeHtml(i.unidade)}</td>
            <td>${escapeHtml(i.periodo)}</td>
            <td><span class="pill">${escapeHtml(labelVetor(i.vetor_responsavel))}</span></td>
            <td><a href="${escapeHtml(i.fonte_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(i.fonte_sistema)}</a></td>
          </tr>
        `
        )
        .join('');
    }
  }

  function renderCobrar() {
    const rotas = document.getElementById('grid-rotas-cobranca');
    if (rotas) {
      rotas.innerHTML = (DATA.guia_cobranca || [])
        .map((r) => {
          const itens = (r.o_que_cobrar || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
          const links = (r.canais_oficiais || [])
            .map((c) => {
              const externo = /^https?:\/\//i.test(c.url);
              let href = c.url;
              if (href === '../congresso/index.html') {
                href = `${SUB_ROOT}../congresso/votacoes/index.html?tema=meio_ambiente_agro`;
              } else if (!externo && href.startsWith('../')) {
                href = `${SUB_ROOT}${href}`;
              }
              return `<a class="btn btn-secondary" href="${escapeHtml(href)}"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(c.nome)}</a>`;
            })
            .join('');
          return `
            <article class="card">
              <div class="mito-head">
                <span class="pill pill-blue">${escapeHtml(r.badge)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(r.alvo)}</h3>
              <p class="card-sub" style="margin-bottom:10px"><strong>Base legal:</strong> ${escapeHtml(r.base_legal)}</p>
              <ul style="padding-left:18px;margin:0 0 14px;font-size:0.91rem;color:var(--ink-soft)">${itens}</ul>
              <div class="lai-actions">${links}</div>
            </article>
          `;
        })
        .join('');
    }

    const listaLai = document.getElementById('lista-minutas-lai');
    if (listaLai) {
      const lacMap = new Map((DATA.lacunas || []).map((l) => [l.id, l]));
      const abrirLai = isModoAuditoria();
      listaLai.innerHTML = (DATA.minutas_lai || [])
        .map((m) => {
          const lac = lacMap.get(m.lacuna_id);
          return `
            <article class="lai-card" id="card-${escapeHtml(m.id)}">
              <div class="mito-head">
                <span class="pill pill-verdade">Status: ${escapeHtml(m.status)}</span>
                <span class="pill">${escapeHtml(m.orgao_destino)}</span>
              </div>
              <h4 style="margin:6px 0 6px;font-size:1.02rem">${escapeHtml(m.assunto)}</h4>
              ${lac ? `<p class="card-sub" style="margin-bottom:8px">${escapeHtml(fmtPtTexto(lac.descricao_objetiva))} <em class="auditoria-only">(${escapeHtml(lac.hipoteses_contexto)})</em></p>` : ''}
              <p style="margin:0 0 10px;font-size:0.84rem;color:var(--muted)"><strong>Base legal:</strong> ${escapeHtml(m.base_legal)} · <strong>Canal:</strong> ${escapeHtml(m.canal)}</p>
              <div class="lai-actions" style="margin-bottom:10px">
                <button type="button" class="btn btn-primary btn-copiar-lai" data-copy-target="pre-${escapeHtml(m.id)}">Copiar minuta LAI</button>
                <a class="btn btn-secondary" href="${escapeHtml(m.url_canal)}" target="_blank" rel="noopener noreferrer">Abrir canal oficial (${escapeHtml(m.canal)})</a>
              </div>
              <details class="lai-details"${abrirLai ? ' open' : ''}>
                <summary>
                  <span>Ler texto completo da minuta para revisão</span>
                  <span class="details-hint">Expandir ▾</span>
                </summary>
                <pre class="lai-pre" id="pre-${escapeHtml(m.id)}">${escapeHtml(m.minuta_texto)}</pre>
              </details>
            </article>
          `;
        })
        .join('');

      listaLai.querySelectorAll('.btn-copiar-lai').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const target = document.getElementById(btn.dataset.copyTarget);
          if (!target) return;
          try {
            await navigator.clipboard.writeText(target.textContent);
            const old = btn.textContent;
            btn.textContent = 'Minuta copiada!';
            anunciar('Minuta LAI copiada para a área de transferência.');
            setTimeout(() => {
              btn.textContent = old;
            }, 2200);
          } catch {
            anunciar('Selecione e copie o texto da minuta manualmente.');
          }
        });
      });
    }
  }

  function renderCongresso() {
    const lista = document.getElementById('lista-pautas-congresso');
    if (!lista) return;
    const q = norm(state.buscaCongresso);
    const pautas = (DATA.pautas_congresso || []).filter((p) => {
      if (!q) return true;
      return norm(`${p.identificacao} ${p.ementa} ${p.casa} ${p.situacao}`).includes(q);
    });

    setText(
      'contagem-congresso',
      `Exibindo ${pautas.length} de ${(DATA.pautas_congresso || []).length} proposições ambientais auditadas da Câmara e do Senado.`
    );

    if (pautas.length === 0) {
      lista.innerHTML = `<div class="card"><p class="card-sub">Nenhuma proposição encontrada para esse termo. Você também pode explorar todas as votações ambientais diretamente no <a href="${SUB_ROOT}../congresso/votacoes/index.html?tema=meio_ambiente_agro">Pilar Congresso</a>.</p></div>`;
      return;
    }

    lista.innerHTML = pautas
      .map((p) => {
        const linkDireto = `${SUB_ROOT}../congresso/votacoes/index.html?q=${encodeURIComponent(p.identificacao || '')}`;
        const linkPaginaSsg = `${SUB_ROOT}../congresso/votacoes/${escapeHtml(slugifyStr(p.identificacao || ''))}/index.html`;
        return `
        <article class="card">
          <div class="mito-head">
            <span class="pill pill-blue">${escapeHtml(p.casa === 'senado' ? 'Senado Federal' : 'Câmara dos Deputados')}</span>
            <span class="pill">${escapeHtml(p.qtd_votacoes)} votação(ões) auditada(s)</span>
          </div>
          <h3 class="card-title">${escapeHtml(p.identificacao)}</h3>
          <p class="card-sub" style="margin-bottom:10px">${escapeHtml(p.ementa)}</p>
          <p style="margin:0 0 12px;font-size:0.84rem;color:var(--muted)">
            <strong>Situação:</strong> ${escapeHtml(p.situacao || '—')}
            ${p.ultima_data_votacao ? ` · <strong>Última votação:</strong> ${escapeHtml(p.ultima_data_votacao)}` : ''}
          </p>
          <div class="lai-actions">
            <a class="btn btn-primary" href="${escapeHtml(linkDireto)}">Ver votos de ${escapeHtml(p.identificacao)} no Congresso →</a>
            <a class="btn btn-secondary" href="${linkPaginaSsg}">Página direta (${escapeHtml(p.identificacao)})</a>
            <a class="btn btn-secondary" href="${escapeHtml(p.url_oficial)}" target="_blank" rel="noopener noreferrer">Ficha oficial (${escapeHtml(p.fonte_sistema)})</a>
          </div>
        </article>
      `;
      })
      .join('');
  }

  function renderGlossarioEAuditoria() {
    const grid = document.getElementById('grid-glossario');
    if (grid) {
      const q = norm(state.buscaGlossario);
      const termos = (DATA.glossario || []).filter((g) => {
        if (!q) return true;
        return norm(`${g.termo} ${g.categoria} ${g.o_que_e} ${g.importancia}`).includes(q);
      });
      grid.innerHTML = termos
        .map(
          (g) => `
          <article class="card">
            <span class="pill" style="margin-bottom:8px">${escapeHtml(g.categoria)}</span>
            <h3 class="card-title">${escapeHtml(g.termo)}</h3>
            <p class="card-sub" style="margin-bottom:8px">${escapeHtml(g.o_que_e)}</p>
            <p style="margin:0;font-size:0.88rem;color:var(--emerald-dark)"><strong>Por que importa para cobrar:</strong> ${escapeHtml(g.importancia)}</p>
          </article>
        `
        )
        .join('');
    }

    const parecerBox = document.getElementById('conteudo-parecer-agente2');
    const p2 = DATA.parecer_agente2;
    if (parecerBox && p2) {
      const ressalvas = (p2.ressalvas_metodologicas || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('');
      parecerBox.innerHTML = `
        <div class="mito-head" style="margin-top:10px">
          <span class="pill pill-verdade">Veredito Agente 2: ${escapeHtml(p2.veredito)}</span>
          <span class="pill">${escapeHtml(p2.checks_aprovados)}/${escapeHtml(p2.total_checks)} critérios determinísticos aprovados</span>
        </div>
        <div class="vetores-grid" style="margin-top:12px">
          <div class="vetor-box empresas">
            <h4>Objeção Econômico-Produtiva (Advogado do Diabo)</h4>
            <p>${escapeHtml(p2.advogado_do_diabo?.objecao_economico_produtiva)}</p>
          </div>
          <div class="vetor-box estado">
            <h4>Objeção Socioambiental (Advogado do Diabo)</h4>
            <p>${escapeHtml(p2.advogado_do_diabo?.objecao_socioambiental)}</p>
          </div>
          <div class="vetor-box contraponto">
            <h4>Síntese Equilibrada MBC</h4>
            <p>${escapeHtml(p2.advogado_do_diabo?.sintese_equilibrada)}</p>
          </div>
        </div>
        <div style="margin-top:12px">
          <strong>Ressalvas Metodológicas e Limitações Declaradas:</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:0.9rem;color:var(--ink-soft)">${ressalvas}</ul>
        </div>
      `;
    }

    const tbodyFontes = document.getElementById('tabela-fontes');
    if (tbodyFontes) {
      tbodyFontes.innerHTML = (DATA.fontes_oficiais || [])
        .map(
          (f) => `
          <tr>
            <td><strong>${escapeHtml(f.orgao_publicador)}</strong><div style="font-size:0.82rem;color:var(--ink-soft)">${escapeHtml(f.titulo_base)}</div></td>
            <td>${escapeHtml(f.periodo_referencia)}</td>
            <td><a href="${escapeHtml(f.fonte_url)}" target="_blank" rel="noopener noreferrer">Acessar fonte oficial</a></td>
            <td><code>${escapeHtml(f.raw_sha256.slice(0, 18))}...</code></td>
          </tr>
        `
        )
        .join('');
    }
  }

  function ativarAba(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === tabId));
  }

  function exportarArquivo(nome, conteudo, mime) {
    const blob = new Blob([conteudo], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function iniciarEventos() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      if (btn.tagName === 'A') return;
      btn.addEventListener('click', () => ativarAba(btn.dataset.tab));
    });

    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modo = btn.dataset.mode;
        const ehAuditoria = modo === 'auditoria';
        document.body.classList.toggle('mode-cidadao', !ehAuditoria);
        document.body.classList.toggle('mode-auditoria', ehAuditoria);
        document.querySelectorAll('.mode-btn').forEach((b) => {
          const ativo = b.dataset.mode === modo;
          b.classList.toggle('active', ativo);
          b.setAttribute('aria-pressed', String(ativo));
        });
        document.querySelectorAll('details.mito-details, details.lai-details').forEach((d) => {
          d.open = ehAuditoria || state.expandirTodosMitos;
        });
        anunciar(`Modo ${ehAuditoria ? 'Auditoria' : 'Cidadão'} ativado.`);
      });
    });

    const btnToggleMitos = document.getElementById('btn-toggle-todos-mitos');
    if (btnToggleMitos) {
      btnToggleMitos.addEventListener('click', () => {
        state.expandirTodosMitos = !state.expandirTodosMitos;
        document.querySelectorAll('#grid-mitos details.mito-details').forEach((d) => {
          d.open = state.expandirTodosMitos;
        });
        btnToggleMitos.textContent = state.expandirTodosMitos ? 'Recolher todos os detalhes' : 'Expandir todos os detalhes';
        btnToggleMitos.setAttribute('aria-pressed', String(state.expandirTodosMitos));
      });
    }

    document.querySelectorAll('#filtros-eixo .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.eixoAtivo = chip.dataset.eixo;
        document.querySelectorAll('#filtros-eixo .chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderMitos();
      });
    });

    const inMitos = document.getElementById('busca-mitos');
    if (inMitos) {
      inMitos.addEventListener('input', (e) => {
        state.buscaMitos = e.target.value;
        renderMitos();
      });
    }

    const inCong = document.getElementById('busca-congresso-amb');
    if (inCong) {
      inCong.addEventListener('input', (e) => {
        state.buscaCongresso = e.target.value;
        renderCongresso();
      });
    }

    const inGloss = document.getElementById('busca-glossario');
    if (inGloss) {
      inGloss.addEventListener('input', (e) => {
        state.buscaGlossario = e.target.value;
        renderGlossarioEAuditoria();
      });
    }

    const btnCsv = document.getElementById('btn-export-csv');
    if (btnCsv) {
      btnCsv.addEventListener('click', () => {
        const header = 'indicador_id,eixo,titulo,valor,unidade,periodo,vetor_responsavel,fonte_sistema,fonte_url,raw_sha256';
        const lines = (DATA.indicadores || []).map((i) =>
          [i.indicador_id, i.eixo, i.titulo, i.valor, i.unidade, i.periodo, i.vetor_responsavel, i.fonte_sistema, i.fonte_url, i.raw_sha256]
            .map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`)
            .join(',')
        );
        exportarArquivo('mbc_meio_ambiente_indicadores.csv', [header, ...lines].join('\n'), 'text/csv;charset=utf-8');
        anunciar('CSV de indicadores ambientais baixado.');
      });
    }

    const btnJson = document.getElementById('btn-export-json');
    if (btnJson) {
      btnJson.addEventListener('click', () => {
        exportarArquivo('mbc_meio_ambiente_auditoria.json', JSON.stringify(DATA, null, 2), 'application/json;charset=utf-8');
        anunciar('JSON completo de auditoria ambiental baixado.');
      });
    }

    // Deep-linking via URL (?tab=...&eixo=...&q=...) e suporte nativo a subtópicos MPA
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') || window.MBC_INITIAL_TAB || '';
    if (tabParam && document.getElementById(tabParam)) {
      ativarAba(tabParam);
    }
    const eixoParam = params.get('eixo');
    if (eixoParam) {
      const chip = document.querySelector(`#filtros-eixo .chip[data-eixo="${CSS.escape(eixoParam)}"]`);
      if (chip) chip.click();
    }
    const qParam = params.get('q');
    if (qParam && inMitos) {
      inMitos.value = qParam;
      state.buscaMitos = qParam;
    }
  }

  hidratarKpis();
  iniciarEventos();
  renderMitos();
  renderEscala();
  renderCobrar();
  renderCongresso();
  renderGlossarioEAuditoria();
})();
