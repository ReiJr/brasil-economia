/* ============================================================================
   Dia Legislativo Federal (Congresso) — Aplicação Estática Auditável (Agente 5)
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.CONGRESSO_MBC_DATA;
  if (!DATA) {
    console.error('CONGRESSO_MBC_DATA não encontrado. Execute: node saidas/congresso_web/gerar_dados_congresso.mjs');
    return;
  }

  let temaAtivo = '';

  function norm(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtNum(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('pt-BR');
  }

  function fmtMoeda(v) {
    const n = Number(v || 0);
    if (n >= 1e6) return `R$ ${(n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`;
    if (n >= 1e3) return `R$ ${(n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function fmtCasa(casa) {
    if (casa === 'camara') return 'Câmara dos Deputados';
    if (casa === 'senado') return 'Senado Federal';
    return 'Congresso Nacional';
  }

  function renderTemasBadges(temas) {
    return (temas || [])
      .map(
        (t) =>
          `<span class="tema-chip-badge" style="color:${esc(t.cor || '#102029')};background:${esc(t.bg || '#eef3f0')}">${esc(t.label)}</span>`
      )
      .join('');
  }

  function ativarAba(target) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === target));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === target));
  }

  function hidratarCabecalho() {
    const r = DATA.resumo || {};
    setText('kpi-votacoes-ano', fmtNum(r.total_votacoes_ano_2026 || r.total_votacoes));
    setText('kpi-votacoes', fmtNum(r.total_votacoes));
    setText('kpi-nominais', fmtNum(r.total_votacoes_nominais));
    setText('kpi-votos-ind', fmtNum(r.total_votos_individuais));
    setText('kpi-pauta', fmtNum(r.total_sessoes || r.total_pauta_itens));
    setText('kpi-parlamentares', fmtNum(r.total_parlamentares));
    setText('kpi-cruzados', fmtNum(r.total_vinculados_emendas));
    setText('kpi-lacunas', fmtNum(r.total_lacunas));

    const dt = DATA.meta?.gerado_em ? new Date(DATA.meta.gerado_em).toLocaleString('pt-BR') : '—';
    const janela = DATA.balanco_2026
      ? `Ano Legislativo 2026 completo (${DATA.balanco_2026.periodo_inicio} a ${DATA.balanco_2026.periodo_fim})`
      : r.periodo_inicio && r.periodo_fim
        ? `Janela auditada: ${r.periodo_inicio} a ${r.periodo_fim}`
        : 'Base oficial carregada';
    setText('meta-janela-info', `${janela} · Compilado em ${dt}.`);
    setText('footer-info', `Movimento Brasil Conhece (MBC) · Dia Legislativo Federal · Atualizado em ${dt}`);
  }

  function renderBalanco2026() {
    const b = DATA.balanco_2026;
    const gridKpis = document.getElementById('balanco-kpis-grid');
    const grafMes = document.getElementById('grafico-mensal-2026');
    const grafTemas = document.getElementById('grafico-temas-2026');
    const gridTipos = document.getElementById('grid-tipos-2026');
    const listaDest = document.getElementById('lista-destaques-2026');
    if (!b) return;

    const tot = b.totais_oficiais_ano || {};
    const r = DATA.resumo || {};
    setText(
      'balanco-subtitulo',
      `${b.legislatura} · ${b.status_ano}. Foram ${fmtNum(tot.votacoes_congresso_total)} votações oficiais ao longo de 2026 (${fmtNum(tot.votacoes_camara_total)} na Câmara e ${fmtNum(tot.votacoes_senado_total)} no Senado), com ${fmtNum(r.total_votos_individuais)} votos nominais auditados.`
    );

    if (gridKpis) {
      const itens = [
        { val: fmtNum(tot.votacoes_congresso_total), lbl: 'Votações totais em 2026 (Câmara + Senado)' },
        { val: fmtNum(tot.sessoes_camara), lbl: 'Sessões do Plenário da Câmara em 2026' },
        { val: fmtNum(tot.votacoes_senado_nominais + (tot.votacoes_camara_nominais_detalhadas || 0)), lbl: 'Votações nominais detalhadas (painel aberto)' },
        { val: fmtNum(r.total_votos_individuais), lbl: 'Votos individuais auditados com SHA-256' },
        { val: fmtNum(r.total_proposicoes), lbl: 'Proposições e matérias com ementa oficial' },
      ];
      gridKpis.innerHTML = itens
        .map((k) => `<div class="balanco-kpi"><strong>${esc(k.val)}</strong><span>${esc(k.lbl)}</span></div>`)
        .join('');
    }

    if (grafMes && Array.isArray(b.serie_mensal)) {
      const NOMES_MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const maxMes = Math.max(1, ...b.serie_mensal.map((m) => (m.votacoes_camara_total || 0) + (m.votacoes_senado_total || 0)));
      grafMes.innerHTML = b.serie_mensal
        .map((m, idx) => {
          const cam = Number(m.votacoes_camara_total || 0);
          const sen = Number(m.votacoes_senado_total || 0);
          const totM = cam + sen;
          const hTot = Math.max(totM > 0 ? 8 : 2, Math.round((totM / maxMes) * 135));
          const hSen = totM > 0 ? Math.round((sen / totM) * hTot) : 0;
          const hCam = Math.max(0, hTot - hSen);
          return `
            <div class="month-col" title="${NOMES_MES[idx]}/2026: ${cam} Câmara + ${sen} Senado = ${totM} votações (${m.sessoes_camara || 0} sessões Câmara)">
              <span class="month-val">${totM > 0 ? fmtNum(totM) : '0'}</span>
              <div class="month-bars" style="height:${hTot}px">
                ${hSen > 0 ? `<div class="bar-senado" style="height:${hSen}px"></div>` : ''}
                ${hCam > 0 ? `<div class="bar-camara" style="height:${hCam}px"></div>` : ''}
              </div>
              <span class="month-lbl">${NOMES_MES[idx]}</span>
            </div>
          `;
        })
        .join('');
    }

    if (grafTemas && Array.isArray(b.por_tema)) {
      const topTemas = b.por_tema.slice(0, 8);
      const maxT = Math.max(1, ...topTemas.map((t) => t.total_votacoes));
      grafTemas.innerHTML = topTemas
        .map((t) => {
          const pct = Math.round((t.total_votacoes / maxT) * 100);
          return `
            <button type="button" class="hbar-row" data-jump-tema="${esc(t.id)}">
              <strong style="color:var(--ink)">${esc(t.label)}</strong>
              <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:${esc(t.cor || '#0b4f3a')}"></div></div>
              <span class="pill">${fmtNum(t.total_votacoes)}</span>
            </button>
          `;
        })
        .join('');

      grafTemas.querySelectorAll('[data-jump-tema]').forEach((btn) => {
        btn.addEventListener('click', () => {
          temaAtivo = btn.getAttribute('data-jump-tema') || '';
          renderGuiaTiposETemas();
          renderVotacoes();
          ativarAba('tab-votacoes');
        });
      });
    }

    if (gridTipos && Array.isArray(b.por_tipo)) {
      gridTipos.innerHTML = b.por_tipo
        .slice(0, 8)
        .map(
          (tp) => `
            <div class="guide-mini">
              <strong>${esc(tp.sigla)} · ${fmtNum(tp.total)} votação(ões)</strong>
              <span>${esc(tp.nome)}</span>
              ${tp.resumo_curto ? `<small>${esc(tp.resumo_curto)}</small>` : ''}
            </div>
          `
        )
        .join('');
    }

    if (listaDest && Array.isArray(b.destaques_nominais)) {
      listaDest.innerHTML = b.destaques_nominais
        .map((d) => {
          const totB = Math.max(1, d.placar_sim + d.placar_nao + d.placar_abstencao + d.placar_obstrucao);
          const pSim = ((d.placar_sim / totB) * 100).toFixed(1);
          const pNao = ((d.placar_nao / totB) * 100).toFixed(1);
          return `
            <article class="card" style="padding:14px 16px">
              <div class="card-head">
                <div>
                  <h4 class="card-title">${esc(d.identificacao)}</h4>
                  <div class="card-meta-line">
                    <span>${esc(d.data_dia)}</span>
                    <span>·</span>
                    <span>${esc(fmtCasa(d.casa))}</span>
                    <span>·</span>
                    ${renderTemasBadges(d.temas)}
                  </div>
                </div>
                <span class="pill ${d.resultado_tom === 'aprovada' ? 'pill-aprovada' : d.resultado_tom === 'rejeitada' ? 'pill-rejeitada' : 'pill-atencao'}">${esc(d.resultado_badge)}</span>
              </div>
              <p class="card-sub" style="color:var(--ink-soft);margin:6px 0 8px">${esc(String(d.ementa || '').slice(0, 240))}${String(d.ementa || '').length > 240 ? '…' : ''}</p>
              <div class="vote-bar">
                <div class="vote-sim" style="width:${pSim}%"></div>
                <div class="vote-nao" style="width:${pNao}%"></div>
              </div>
              <div class="vote-legend" style="margin-bottom:6px">
                <span>Sim: <strong>${fmtNum(d.placar_sim)}</strong></span>
                <span>Não: <strong>${fmtNum(d.placar_nao)}</strong></span>
                <span>Painel nominal: <strong>${fmtNum(d.total_votos_nominais)}</strong></span>
                <button type="button" class="btn" style="margin-left:auto" data-jump-vot="${esc(d.identificacao)}">Ver votos individuais →</button>
              </div>
            </article>
          `;
        })
        .join('');

      listaDest.querySelectorAll('[data-jump-vot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = btn.getAttribute('data-jump-vot') || '';
          const inp = document.getElementById('filtro-busca-vot');
          const chk = document.getElementById('filtro-so-merito');
          if (chk) chk.checked = false;
          if (inp) inp.value = q;
          temaAtivo = '';
          renderGuiaTiposETemas();
          renderVotacoes();
          ativarAba('tab-votacoes');
        });
      });
    }
  }

  function renderGuiaTiposETemas() {
    const grid = document.getElementById('grid-guia-tipos');
    if (grid) {
      grid.innerHTML = (DATA.catalogo_tipos || [])
        .map(
          (t) => `
            <div class="guide-mini">
              <strong>${esc(t.sigla)} — ${esc(t.nome)}</strong>
              <span>${esc(t.resumo_curto)}</span>
              <small><strong>Regra:</strong> ${esc(t.regra_aprovacao)}</small>
            </div>
          `
        )
        .join('');
    }

    const barra = document.getElementById('barra-temas');
    if (barra) {
      const temas = DATA.resumo_temas || [];
      const chips = [
        `<button type="button" class="tema-chip ${temaAtivo === '' ? 'active' : ''}" data-tema="">Todos os temas (${fmtNum((DATA.votacoes || []).length)})</button>`,
        ...temas.map(
          (t) =>
            `<button type="button" class="tema-chip ${temaAtivo === t.id ? 'active' : ''}" data-tema="${esc(t.id)}">${esc(t.label)} (${fmtNum(t.total_votacoes)})</button>`
        ),
      ];
      barra.innerHTML = chips.join('');
      barra.querySelectorAll('.tema-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          temaAtivo = btn.getAttribute('data-tema') || '';
          renderGuiaTiposETemas();
          renderVotacoes();
        });
      });
    }
  }

  function popularFiltros() {
    const ufs = [...new Set((DATA.parlamentares || []).map((p) => p.uf).filter(Boolean))].sort();
    const partidos = [...new Set((DATA.parlamentares || []).map((p) => p.partido).filter(Boolean))].sort();
    const tiposPresentes = [
      ...new Set(
        (DATA.votacoes || [])
          .map((v) => v.explicacao_cidada?.tipo_info?.sigla || v.proposicao?.sigla_tipo)
          .filter(Boolean)
      ),
    ].sort();

    const selTipo = document.getElementById('filtro-tipo-prop');
    if (selTipo) {
      const mapaNome = new Map((DATA.catalogo_tipos || []).map((t) => [t.sigla, t.nome]));
      for (const sig of tiposPresentes) {
        const opt = document.createElement('option');
        opt.value = sig;
        opt.textContent = mapaNome.has(sig) ? `${sig} — ${mapaNome.get(sig)}` : sig;
        selTipo.appendChild(opt);
      }
    }

    const temasCom = [...new Set((DATA.comissoes || []).map((c) => c.tema_macro).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'pt-BR')
    );
    const selTemaCom = document.getElementById('filtro-com-tema');
    if (selTemaCom) {
      for (const tm of temasCom) {
        const opt = document.createElement('option');
        opt.value = tm;
        opt.textContent = tm;
        selTemaCom.appendChild(opt);
      }
    }

    for (const selId of ['filtro-uf-voto', 'filtro-parl-uf']) {
      const sel = document.getElementById(selId);
      if (!sel) continue;
      for (const uf of ufs) {
        const opt = document.createElement('option');
        opt.value = uf;
        opt.textContent = uf;
        sel.appendChild(opt);
      }
    }

    for (const selId of ['filtro-partido-voto', 'filtro-parl-partido']) {
      const sel = document.getElementById(selId);
      if (!sel) continue;
      for (const pt of partidos) {
        const opt = document.createElement('option');
        opt.value = pt;
        opt.textContent = pt;
        sel.appendChild(opt);
      }
    }
  }

  function renderVotacoes() {
    const casa = document.getElementById('filtro-casa')?.value || '';
    const tipoProp = document.getElementById('filtro-tipo-prop')?.value || '';
    const tipo = document.getElementById('filtro-tipo-vot')?.value || '';
    const uf = document.getElementById('filtro-uf-voto')?.value || '';
    const partido = document.getElementById('filtro-partido-voto')?.value || '';
    const q = norm(document.getElementById('filtro-busca-vot')?.value || '');
    const soMerito = document.getElementById('filtro-so-merito')?.checked;

    const filtradas = (DATA.votacoes || []).filter((v) => {
      if (casa && v.casa !== casa) return false;
      if (tipo && v.tipo_votacao !== tipo) return false;
      if (soMerito && v.eh_votacao_principal === 0) return false;
      if (tipoProp) {
        const sigV = v.explicacao_cidada?.tipo_info?.sigla || v.proposicao?.sigla_tipo || '';
        if (sigV !== tipoProp) return false;
      }
      if (temaAtivo) {
        const temTema = (v.temas_cidadaos || []).some((t) => t.id === temaAtivo);
        if (!temTema) return false;
      }
      if (q) {
        const hay = norm(
          `${v.proposicao?.identificacao || ''} ${v.proposicao?.ementa || ''} ${v.descricao_oficial || ''} ${(v.temas_cidadaos || []).map((t) => t.label).join(' ')} ${(v.proposicao?.temas || []).join(' ')}`
        );
        const temParl = (v.votos || []).some((vt) => norm(vt.nome).includes(q));
        if (!hay.includes(q) && !temParl) return false;
      }
      return true;
    });

    setText(
      'resumo-filtro-vot',
      `Exibindo ${fmtNum(filtradas.length)} de ${fmtNum((DATA.votacoes || []).length)} votações oficiais.`
    );

    const cont = document.getElementById('lista-votacoes');
    if (!cont) return;

    if (filtradas.length === 0) {
      cont.innerHTML =
        '<div class="empty-state">Nenhuma votação encontrada com os filtros selecionados. Tente selecionar "Todos os temas", desmarcar "Ocultar requerimentos/destaques" ou limpar a busca.</div>';
      return;
    }

    cont.innerHTML = filtradas
      .map((v) => {
        const prop = v.proposicao;
        const exp = v.explicacao_cidada || {};
        const tipoInfo = exp.tipo_info || prop?.tipo_info || null;
        const titulo = prop
          ? `${prop.identificacao} — ${exp.etapa || v.resultado_texto || 'Votação'}`
          : `${exp.etapa ? `${exp.etapa}: ` : ''}${v.descricao_oficial.slice(0, 120)}`;

        const totalBarra = Math.max(1, v.placar_sim + v.placar_nao + v.placar_abstencao + v.placar_obstrucao);
        const pctSim = ((v.placar_sim / totalBarra) * 100).toFixed(1);
        const pctNao = ((v.placar_nao / totalBarra) * 100).toFixed(1);
        const pctObstr = ((v.placar_obstrucao / totalBarra) * 100).toFixed(1);
        const pctAbs = ((v.placar_abstencao / totalBarra) * 100).toFixed(1);

        const votosFiltrados = (v.votos || []).filter((vt) => {
          if (uf && vt.uf !== uf) return false;
          if (partido && vt.partido !== partido) return false;
          if (q && !norm(`${prop?.identificacao || ''} ${prop?.ementa || ''} ${v.descricao_oficial}`).includes(q)) {
            return norm(vt.nome).includes(q);
          }
          return true;
        });

        const SUB_ROOT = window.MBC_SUBTOPIC_ROOT || '';
        const linksEcoHtml = (prop?.links_economia || [])
          .map((lk) => {
            const u = String(lk.url || '');
            const href = u.startsWith('../') ? `${SUB_ROOT}${u}` : u;
            return `<a class="pill pill-fiscal" href="${esc(href)}">Conexão Economia: ${esc(lk.titulo)}</a>`;
          })
          .join('');

        const orientHtml =
          (v.orientacoes || []).length > 0
            ? `<div class="orient-grid">${v.orientacoes
                .map((o) => `<span class="pill">${esc(o.bancada)}: <strong>${esc(o.orientacao)}</strong></span>`)
                .join('')}</div>`
            : '';

        const placarHtml =
          v.tipo_votacao === 'nominal' || v.placar_sim + v.placar_nao > 0
            ? `
              <div class="vote-bar" aria-label="Placar da votação">
                <div class="vote-sim" style="width:${pctSim}%"></div>
                <div class="vote-nao" style="width:${pctNao}%"></div>
                <div class="vote-obstr" style="width:${pctObstr}%"></div>
                <div class="vote-abs" style="width:${pctAbs}%"></div>
              </div>
              <div class="vote-legend">
                <span>Sim (a favor): <strong>${fmtNum(v.placar_sim)}</strong></span>
                <span>Não (contra): <strong>${fmtNum(v.placar_nao)}</strong></span>
                <span>Obstrução: <strong>${fmtNum(v.placar_obstrucao)}</strong></span>
                <span>Abstenção: <strong>${fmtNum(v.placar_abstencao)}</strong></span>
                <span>Total painel: <strong>${fmtNum(v.total_votos_nominais || v.placar_sim + v.placar_nao + v.placar_abstencao)}</strong></span>
              </div>
            `
            : '';

        const drawerHtml =
          (v.votos || []).length > 0
            ? `
              <details class="votos-drawer" ${uf || partido ? 'open' : ''}>
                <summary>Ver votos nominais individuais (${fmtNum(votosFiltrados.length)} exibido(s) de ${fmtNum(v.votos.length)})</summary>
                ${orientHtml}
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Parlamentar</th><th>Partido</th><th>UF</th><th>Voto</th><th>Emendas</th></tr>
                    </thead>
                    <tbody>
                      ${votosFiltrados
                        .slice(0, 120)
                        .map(
                          (vt) => `
                            <tr>
                              <td>${esc(vt.nome)}</td>
                              <td>${esc(vt.partido)}</td>
                              <td>${esc(vt.uf)}</td>
                              <td><span class="voto-tag voto-${esc(vt.voto)}">${esc(vt.bruto || vt.voto)}</span></td>
                              <td>${
                                vt.em_id
                                  ? `<a href="${SUB_ROOT}../emendas/index.html?uf=${encodeURIComponent(vt.uf)}&parlamentar=${encodeURIComponent(vt.em_id)}">Ver emendas →</a>`
                                  : '—'
                              }</td>
                            </tr>
                          `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
                ${votosFiltrados.length > 120 ? `<p class="card-sub">Mostrando os primeiros 120 votos. Use os filtros de UF ou Partido acima para refinar.</p>` : ''}
              </details>
            `
            : orientHtml
              ? `<details class="votos-drawer"><summary>Ver orientações de bancada (${v.orientacoes.length})</summary>${orientHtml}</details>`
              : '';

        return `
          <article class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">${esc(titulo)}</h3>
                <div class="card-meta-line">
                  <span>${esc(v.data_dia)}</span>
                  ${tipoInfo ? `<span>· <strong>${esc(tipoInfo.sigla)}</strong> (${esc(tipoInfo.nome)})</span>` : ''}
                  <span>· ${esc(v.tipo_votacao === 'nominal' ? 'Votação Nominal' : v.tipo_votacao === 'secreta' ? 'Votação Secreta' : 'Votação Simbólica')}</span>
                  ${renderTemasBadges(v.temas_cidadaos)}
                </div>
              </div>
              <div class="badge-row">
                <span class="pill ${v.casa === 'camara' ? 'pill-camara' : 'pill-senado'}">${esc(fmtCasa(v.casa))}</span>
                <span class="pill ${exp.resultado_tom === 'aprovada' ? 'pill-aprovada' : exp.resultado_tom === 'rejeitada' ? 'pill-rejeitada' : 'pill-atencao'}">${esc(exp.resultado_badge || v.resultado_texto || 'Registrada')}</span>
                ${exp.situacao_atual ? `<span class="pill pill-situacao">Situação: ${esc(exp.situacao_atual)}</span>` : ''}
              </div>
            </div>

            ${
              prop?.ementa
                ? `<div class="ementa-box"><strong>O que trata (${esc(prop.identificacao)}):</strong> ${esc(prop.ementa)}</div>`
                : ''
            }
            ${
              exp.efeito_pratico
                ? `<div class="efeito-box"><strong>Efeito prático:</strong> ${esc(exp.efeito_pratico)}</div>`
                : ''
            }
            ${placarHtml}
            ${
              exp.significado_placar
                ? `<div class="placar-explain"><strong>O que significa o placar:</strong> ${esc(exp.significado_placar)}</div>`
                : ''
            }
            ${
              v.parecer_plenario || exp.o_que_votaram
                ? `
                  <details class="details-clean">
                    <summary>Ver detalhes regimentais e parecer lido em plenário</summary>
                    <p class="card-sub" style="margin-top:6px"><strong>Registro oficial:</strong> ${esc(v.descricao_oficial)}</p>
                    ${exp.o_que_votaram ? `<p class="etapa-box"><strong>Etapa (${esc(exp.etapa)}):</strong> ${esc(exp.o_que_votaram)}</p>` : ''}
                    ${v.parecer_plenario ? `<div class="parecer-box"><strong>Parecer lido em plenário:</strong>\n${esc(v.parecer_plenario)}</div>` : ''}
                  </details>
                `
                : ''
            }
            <div class="badge-row" style="margin-top:10px">
              ${
                prop?.identificacao
                  ? `<a class="btn" href="${SUB_ROOT}votacoes/${esc(
                      String(prop.identificacao)
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '')
                        .slice(0, 72)
                    )}/index.html">Link direto (página) ↗</a>`
                  : ''
              }
              ${prop?.url_oficial ? `<a class="btn" href="${esc(prop.url_oficial)}" target="_blank" rel="noopener noreferrer">Ficha oficial ↗</a>` : ''}
              ${v.url_parecer_plenario ? `<a class="btn" href="${esc(v.url_parecer_plenario)}" target="_blank" rel="noopener noreferrer">Parecer / emenda ↗</a>` : ''}
              ${v.url_oficial ? `<a class="btn" href="${esc(v.url_oficial)}" target="_blank" rel="noopener noreferrer">Registro da votação ↗</a>` : ''}
              ${linksEcoHtml}
            </div>
            ${drawerHtml}
            <div class="audit-meta audit-only">
              ID: ${esc(v.votacao_id)} | Proposição: ${esc(v.proposicao_id || 'N/A')} | Categoria: ${esc(v.categoria_votacao)} | Fonte: ${esc(v.fonte_sistema)} | Coletado UTC: ${esc(v.coletado_em)} | SHA-256: ${esc(v.raw_sha256)}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderMesaDiretora() {
    const lista = DATA.liderancas_mesa || [];
    const renderCasa = (casa, containerId) => {
      const cont = document.getElementById(containerId);
      if (!cont) return;
      const itens = lista.filter((m) => m.casa === casa).sort((a, b) => (a.ordem_cargo || 99) - (b.ordem_cargo || 99));
      if (itens.length === 0) {
        cont.innerHTML = '<div class="empty-state">Composição da Mesa Diretora ainda não coletada para esta Casa.</div>';
        return;
      }
      const principais = itens.filter((m) => (m.ordem_cargo || 99) <= 3);
      const demais = itens.filter((m) => (m.ordem_cargo || 99) > 3);

      const subRoot = window.MBC_SUBTOPIC_ROOT || '';
      const cardItem = (m) => `
        <div class="mesa-item">
          <div class="mesa-item-head">
            <span class="mesa-cargo">${esc(m.cargo)}</span>
            <span class="pill">${esc(m.partido || 'S/P')}${m.uf ? `-${esc(m.uf)}` : ''}</span>
          </div>
          <div class="mesa-nome">${esc(m.nome)}</div>
          <p class="mesa-papel">${esc(m.papel_cidadao)}</p>
          <div class="badge-row" style="margin-top:7px">
            <a class="btn btn-sm btn-secondary" href="${subRoot}parlamentares/index.html?q=${encodeURIComponent(m.nome)}">Ver atuação no Congresso →</a>
            ${m.url_perfil ? `<a class="btn btn-sm" href="${esc(m.url_perfil)}" target="_blank" rel="noopener noreferrer">Perfil oficial ↗</a>` : ''}
          </div>
        </div>
      `;

      const demaisHtml =
        demais.length > 0
          ? `<details class="details-clean" style="margin-top:4px"><summary>Ver demais cargos da Mesa (${demais.length} Secretários e Suplentes)</summary><div class="mesa-list">${demais.map(cardItem).join('')}</div></details>`
          : '';

      cont.innerHTML = `${principais.map(cardItem).join('')}${demaisHtml}`;
    };

    renderCasa('camara', 'mesa-camara-lista');
    renderCasa('senado', 'mesa-senado-lista');

    const kpiGrid = document.getElementById('comissoes-kpis-grid');
    if (kpiGrid) {
      const r = DATA.resumo || {};
      const kpis = [
        { val: fmtNum(r.total_comissoes), lbl: `Comissões Permanentes (${fmtNum(r.total_comissoes_camara)} Câmara · ${fmtNum(r.total_comissoes_senado)} Senado)` },
        { val: fmtNum(r.total_sessoes_comissoes_2026), lbl: 'Reuniões e audiências em comissões (2026)' },
        { val: fmtNum(r.total_votacoes_comissoes_2026), lbl: 'Votações e deliberações em comissões (2026)' },
        { val: fmtNum(r.total_liderancas_mesa), lbl: 'Cargos oficiais nas Mesas Diretoras' },
      ];
      kpiGrid.innerHTML = kpis
        .map((k) => `<div class="balanco-kpi"><strong>${esc(k.val)}</strong><span>${esc(k.lbl)}</span></div>`)
        .join('');
    }
  }

  function renderComissoes() {
    const casa = document.getElementById('filtro-com-casa')?.value || '';
    const tema = document.getElementById('filtro-com-tema')?.value || '';
    const q = norm(document.getElementById('filtro-com-busca')?.value || '');
    const cont = document.getElementById('lista-comissoes');
    if (!cont) return;

    const todas = DATA.comissoes || [];
    const filtradas = todas.filter((c) => {
      if (casa && c.casa !== casa) return false;
      if (tema && c.tema_macro !== tema) return false;
      if (q) {
        const hayBase = norm(`${c.sigla} ${c.nome} ${c.para_que_serve} ${c.presidente_nome || ''} ${c.vice_presidente_nome || ''} ${c.tema_macro || ''}`);
        const hayMem = (c.membros || []).some((m) => norm(`${m.nome} ${m.partido} ${m.uf}`).includes(q));
        const hayAtiv = (c.atividades_2026 || []).some((a) => norm(`${a.titulo} ${a.proposicao_ident || ''} ${a.descricao}`).includes(q));
        if (!hayBase.includes(q) && !hayMem && !hayAtiv) return false;
      }
      return true;
    });

    setText('resumo-filtro-com', `Exibindo ${fmtNum(filtradas.length)} de ${fmtNum(todas.length)} comissões permanentes oficiais.`);

    if (filtradas.length === 0) {
      cont.innerHTML = `<div class="empty-state">Nenhuma comissão encontrada com os filtros aplicados. <button type="button" class="btn btn-sm btn-primary btn-limpar-filtros-com" style="margin-left:8px">Limpar filtros</button></div>`;
      cont.querySelector('.btn-limpar-filtros-com')?.addEventListener('click', () => {
        const sc = document.getElementById('filtro-com-casa');
        const st = document.getElementById('filtro-com-tema');
        const sb = document.getElementById('filtro-com-busca');
        if (sc) sc.value = '';
        if (st) st.value = '';
        if (sb) sb.value = '';
        document.querySelectorAll('#comissoes-atalhos .tema-chip').forEach((b) => b.classList.toggle('active', !b.dataset.comAtalho));
        renderComissoes();
      });
      return;
    }

    cont.innerHTML = filtradas
      .map((c) => {
        const vots = (c.atividades_2026 || []).filter((a) => a.tipo === 'votacao');
        const reuns = (c.atividades_2026 || []).filter((a) => a.tipo !== 'votacao');
        const mems = c.membros || [];
        const seenTit = new Set();
        const titulares = mems.filter((m) => {
          if (norm(m.cargo).includes('suplente')) return false;
          const k = norm(m.nome);
          if (seenTit.has(k)) return false;
          seenTit.add(k);
          return true;
        });
        const seenSup = new Set();
        const suplentes = mems.filter((m) => {
          if (!norm(m.cargo).includes('suplente')) return false;
          const k = norm(m.nome);
          if (seenSup.has(k)) return false;
          seenSup.add(k);
          return true;
        });

        const presTxt = c.presidente_nome
          ? `${esc(c.presidente_nome)} (${esc(c.presidente_partido || 'S/P')}${c.presidente_uf ? `-${esc(c.presidente_uf)}` : ''})`
          : 'Não informado na API atual';
        const viceTxt = c.vice_presidente_nome
          ? `${esc(c.vice_presidente_nome)} (${esc(c.vice_presidente_partido || 'S/P')}${c.vice_presidente_uf ? `-${esc(c.vice_presidente_uf)}` : ''})`
          : '—';

        const ativHtml =
          (c.atividades_2026 || []).length > 0
            ? `
              <details class="details-clean">
                <summary>O que foi votado e debatido em 2026 (${fmtNum(vots.length)} votação(ões) listada(s) · ${fmtNum(reuns.length)} reunião(ões))</summary>
                <div class="ativ-list">
                  ${(c.atividades_2026 || [])
                    .map((a) => {
                      const u = String(a.url_oficial || '');
                      const lblLink = u.includes('fichadetramitacao')
                        ? 'Abrir ficha da proposição (Câmara) ↗'
                        : u.includes('evento-legislativo') || u.includes('reuniao?reuniao=')
                          ? 'Abrir registro oficial da reunião ↗'
                          : 'Abrir registro oficial ↗';
                      return `
                        <div class="ativ-item">
                          <div class="ativ-item-top">
                            <strong>${esc(a.data_dia)} · ${esc(a.proposicao_ident || a.titulo)}</strong>
                            <span class="pill">${a.tipo === 'votacao' ? 'Votação' : a.tipo === 'audiencia_publica' ? 'Audiência Pública' : a.tipo === 'sabatina' ? 'Sabatina' : 'Reunião'} · ${esc(a.resultado || 'Registrada')}</span>
                          </div>
                          <p class="card-sub" style="margin:0;color:var(--ink-soft)">${esc(a.descricao)}</p>
                          ${u ? `<div style="margin-top:5px"><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${lblLink}</a></div>` : ''}
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              </details>
            `
            : '<p class="card-sub">Nenhuma deliberação detalhada listada na API para esta comissão em 2026.</p>';

        const subRoot = window.MBC_SUBTOPIC_ROOT || '';
        const membrosHtml =
          mems.length > 0
            ? `
              <details class="details-clean">
                <summary>Ver membros atuais (${fmtNum(titulares.length)} titular(es) · ${fmtNum(suplentes.length)} suplente(s))</summary>
                <div class="com-membros-chips">
                  ${titulares
                    .slice(0, 60)
                    .map((m) => {
                      const inner = `<span>${esc(m.nome)}</span><small>(${esc(m.partido)}${m.uf ? `-${esc(m.uf)}` : ''}${m.eh_lideranca ? ` · ${esc(m.cargo)}` : ''})</small>`;
                      return m.url_perfil
                        ? `<a class="membro-pill ${m.eh_lideranca ? 'lider' : ''}" href="${esc(m.url_perfil)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
                        : `<span class="membro-pill ${m.eh_lideranca ? 'lider' : ''}">${inner}</span>`;
                    })
                    .join('')}
                </div>
                ${
                  suplentes.length > 0
                    ? `<p class="card-sub" style="margin-top:8px"><strong>Suplentes (${suplentes.length}):</strong> ${suplentes
                        .slice(0, 35)
                        .map((m) => `${esc(m.nome)} (${esc(m.partido)}${m.uf ? `-${esc(m.uf)}` : ''})`)
                        .join(', ')}${suplentes.length > 35 ? '…' : ''}</p>`
                    : ''
                }
              </details>
            `
            : '';

        const slugCom = `${c.casa}-${String(c.sigla || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')}`;
        const urlPaginaCom = `${subRoot}comissoes/${slugCom}/index.html`;

        return `
          <article class="card">
            <div class="card-head">
              <div>
                <h4 class="card-title"><a href="${esc(urlPaginaCom)}" style="color:inherit;text-decoration:none">${esc(c.sigla)} — ${esc(c.nome)}</a></h4>
                <div class="card-meta-line">
                  <span><strong>${fmtNum(c.sessoes_2026)}</strong> reuniões/audiências em 2026</span>
                  <span>·</span>
                  <span><strong>${fmtNum(c.votacoes_2026)}</strong> votações em 2026</span>
                  <span>·</span>
                  <span><strong>${fmtNum(c.total_membros)}</strong> membros</span>
                </div>
              </div>
              <div class="badge-row">
                <span class="pill ${c.casa === 'camara' ? 'pill-camara' : 'pill-senado'}">${esc(fmtCasa(c.casa))}</span>
                ${c.tema_macro ? `<span class="pill">${esc(c.tema_macro)}</span>` : ''}
              </div>
            </div>

            <div class="com-lider-strip">
              <span><strong>Presidência atual:</strong> ${presTxt}</span>
              <span><strong>Vice-Presidência:</strong> ${viceTxt}</span>
            </div>

            <div class="ementa-box">
              <strong>Para que serve:</strong> ${esc(c.para_que_serve)}<br/>
              <span style="font-size:0.84rem;color:var(--muted)"><strong>Por que importa:</strong> ${esc(c.por_que_importa)}</span>
            </div>

            ${ativHtml}
            ${membrosHtml}

            <div class="badge-row" style="margin-top:10px">
              <a class="btn btn-sm btn-primary" href="${esc(urlPaginaCom)}">Abrir página da comissão (PLs &amp; Reuniões) →</a>
              ${c.url_oficial ? `<a class="btn btn-sm" href="${esc(c.url_oficial)}" target="_blank" rel="noopener noreferrer">Página oficial da comissão ↗</a>` : ''}
            </div>
            <div class="audit-meta audit-only">
              ID: ${esc(c.comissao_id)} | Fonte: ${esc(c.fonte_sistema)} | Coletado UTC: ${esc(c.coletado_em)} | SHA-256: ${esc(c.raw_sha256)}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderPauta() {
    const casa = document.getElementById('filtro-pauta-casa')?.value || '';
    const q = norm(document.getElementById('filtro-pauta-busca')?.value || '');
    const cont = document.getElementById('lista-pauta');
    if (!cont) return;

    const sessoes = (DATA.sessoes_pauta || []).filter((s) => {
      if (casa && s.casa !== casa) return false;
      if (q) {
        const hayS = norm(`${s.descricao} ${s.tipo_evento}`);
        const hayItens = (s.itens || []).some((it) =>
          norm(`${it.titulo_item} ${it.relator_nome || ''} ${it.proposicao?.ementa || ''} ${(it.proposicao?.temas_cidadaos || []).map((t) => t.label).join(' ')}`).includes(q)
        );
        return hayS.includes(q) || hayItens;
      }
      return true;
    });

    if (sessoes.length === 0) {
      cont.innerHTML = '<div class="empty-state">Nenhuma sessão/pauta encontrada para os filtros aplicados.</div>';
      return;
    }

    cont.innerHTML = sessoes
      .map((s) => {
        const itens = (s.itens || []).filter((it) => {
          if (!q) return true;
          return norm(`${it.titulo_item} ${it.relator_nome || ''} ${it.proposicao?.ementa || ''} ${(it.proposicao?.temas_cidadaos || []).map((t) => t.label).join(' ')}`).includes(q);
        });
        const itensHtml =
          itens.length > 0
            ? itens
                .map(
                  (it) => `
                    <div style="border-top:1px solid var(--border);padding:10px 0">
                      <div class="badge-row" style="justify-content:space-between">
                        <strong>${it.ordem ? `#${it.ordem} · ` : ''}${esc(it.proposicao?.identificacao || it.titulo_item)}</strong>
                        <div class="badge-row">
                          ${it.proposicao?.tipo_info ? `<span class="pill">${esc(it.proposicao.tipo_info.sigla)} · ${esc(it.proposicao.tipo_info.nome)}</span>` : ''}
                          ${it.regime ? `<span class="pill pill-atencao">${esc(it.regime)}</span>` : ''}
                          ${it.relator_nome ? `<span class="pill">Relator(a): ${esc(it.relator_nome)}</span>` : ''}
                        </div>
                      </div>
                      ${it.proposicao?.temas_cidadaos ? `<div class="badge-row" style="margin-top:6px">${renderTemasBadges(it.proposicao.temas_cidadaos)}</div>` : ''}
                      ${it.proposicao?.ementa ? `<p class="card-sub" style="margin-top:6px">${esc(it.proposicao.ementa)}</p>` : ''}
                      ${
                        it.proposicao?.url_oficial
                          ? `<div style="margin-top:6px"><a class="btn" href="${esc(it.proposicao.url_oficial)}" target="_blank" rel="noopener">Abrir ficha oficial ↗</a></div>`
                          : ''
                      }
                    </div>
                  `
                )
                .join('')
            : '<p class="card-sub">Sessão registrada sem itens de pauta detalhados no endpoint de pauta.</p>';

        return `
          <article class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">${esc(s.tipo_evento)} — ${esc(String(s.data_inicio).slice(0, 10))}</h3>
                <p class="card-sub">${esc(s.descricao || s.orgao || '')} ${s.situacao ? `· ${esc(s.situacao)}` : ''}</p>
              </div>
              <div class="badge-row">
                <span class="pill ${s.casa === 'camara' ? 'pill-camara' : 'pill-senado'}">${esc(fmtCasa(s.casa))}</span>
                <span class="pill">${fmtNum(itens.length)} item(ns)</span>
                ${s.url_oficial ? `<a class="btn" href="${esc(s.url_oficial)}" target="_blank" rel="noopener">Pauta oficial ↗</a>` : ''}
              </div>
            </div>
            ${itensHtml}
            <div class="audit-meta audit-only">
              Sessão: ${esc(s.id)} | Fonte: ${esc(s.fonte_sistema)} | Coletado UTC: ${esc(s.coletado_em)} | SHA-256: ${esc(s.raw_sha256)}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderParlamentares() {
    const casa = document.getElementById('filtro-parl-casa')?.value || '';
    const uf = document.getElementById('filtro-parl-uf')?.value || '';
    const partido = document.getElementById('filtro-parl-partido')?.value || '';
    const q = norm(document.getElementById('filtro-parl-busca')?.value || '');

    const filtrados = (DATA.parlamentares || []).filter((p) => {
      if (casa && p.casa !== casa) return false;
      if (uf && p.uf !== uf) return false;
      if (partido && p.partido !== partido) return false;
      if (q && !norm(`${p.nome} ${p.partido} ${p.uf} ${p.parlamentar_id}`).includes(q)) return false;
      return true;
    });

    setText(
      'resumo-filtro-parl',
      `Exibindo ${fmtNum(Math.min(filtrados.length, 150))} de ${fmtNum(filtrados.length)} parlamentares filtrados.`
    );

    const tbody = document.getElementById('tbody-parlamentares');
    if (!tbody) return;

    tbody.innerHTML = filtrados
      .slice(0, 150)
      .map((p) => {
        const emTxt =
          Number(p.qtd_emendas || 0) > 0
            ? `<strong>${fmtNum(p.qtd_emendas)}</strong> (${fmtMoeda(p.valor_alocado)})`
            : p.emendas_parlamentar_id
              ? 'Cadastro vinculado (0 no recorte)'
              : '—';
        const alinhTxt =
          p.taxa_alinhamento_partido_pct !== null && p.taxa_alinhamento_partido_pct !== undefined
            ? `${Number(p.taxa_alinhamento_partido_pct).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
            : '—';
        return `
          <tr>
            <td>
              <strong>${esc(p.nome)}</strong>
              <div class="audit-only" style="font-size:0.74rem;color:var(--muted)"><code>${esc(p.parlamentar_id)}</code></div>
            </td>
            <td><span class="pill ${p.casa === 'camara' ? 'pill-camara' : 'pill-senado'}">${p.casa === 'camara' ? 'Câmara' : 'Senado'}</span></td>
            <td>${esc(p.partido || 'S/P')}-${esc(p.uf || 'BR')}</td>
            <td>${fmtNum(p.qtd_votacoes_nominais)}</td>
            <td>${alinhTxt}</td>
            <td>${emTxt}</td>
            <td>
              <div class="badge-row">
                ${p.url_perfil ? `<a class="btn" href="${esc(p.url_perfil)}" target="_blank" rel="noopener">Perfil ↗</a>` : ''}
                ${
                  p.emendas_parlamentar_id
                    ? `<a class="btn btn-primary" href="${window.MBC_SUBTOPIC_ROOT || ''}../emendas/index.html?uf=${encodeURIComponent(p.uf || '')}&parlamentar=${encodeURIComponent(p.emendas_parlamentar_id)}">Emendas →</a>`
                    : ''
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderLacunasEAuditoria() {
    const contLac = document.getElementById('lista-lacunas');
    if (contLac) {
      const lacs = DATA.lacunas || [];
      contLac.innerHTML =
        lacs.length === 0
          ? '<div class="empty-state">Nenhuma lacuna objetiva detectada na janela atual.</div>'
          : lacs
              .slice(0, 40)
              .map(
                (l) => `
                  <article class="card">
                    <div class="card-head">
                      <div>
                        <h4 class="card-title">${esc(l.tipo_lacuna)} ${l.prop_ident ? `· ${esc(l.prop_ident)}` : ''}</h4>
                        <p class="card-sub">${esc(l.descricao_objetiva)}</p>
                      </div>
                      <div class="badge-row">
                        <span class="pill ${l.casa === 'camara' ? 'pill-camara' : 'pill-senado'}">${esc(fmtCasa(l.casa))}</span>
                        <span class="pill pill-atencao">${esc(l.severidade)}</span>
                      </div>
                    </div>
                    <div class="ementa-box"><strong>Hipóteses legítimas:</strong> ${esc(String(l.hipoteses_legitimas || '').replace(/^Hipóteses legítimas:\s*/i, ''))}</div>
                    <p class="card-sub">Órgão: ${esc(l.orgao_responsavel)} · Canal: ${esc(l.canal_lai)}</p>
                  </article>
                `
              )
              .join('');
    }

    const contMin = document.getElementById('lista-minutas');
    if (contMin) {
      const mins = DATA.minutas_lai || [];
      contMin.innerHTML =
        mins.length === 0
          ? '<div class="empty-state">Nenhuma minuta LAI gerada na janela atual.</div>'
          : mins
              .slice(0, 20)
              .map(
                (m, idx) => `
                  <article class="card">
                    <div class="card-head">
                      <div>
                        <h4 class="card-title">${esc(m.assunto)}</h4>
                        <p class="card-sub">${esc(m.orgao_destino)} · Status: <code>${esc(m.status)}</code></p>
                      </div>
                      <div class="badge-row">
                        <button type="button" class="btn btn-primary btn-copy-minuta" data-idx="${idx}">Copiar Minuta</button>
                        <a class="btn" href="${esc(m.url_canal)}" target="_blank" rel="noopener">Abrir ${esc(m.canal)} ↗</a>
                      </div>
                    </div>
                    <pre class="minuta-pre">${esc(m.minuta_texto)}</pre>
                  </article>
                `
              )
              .join('');

      contMin.querySelectorAll('.btn-copy-minuta').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = mins[Number(btn.getAttribute('data-idx'))];
          if (item && navigator.clipboard) {
            navigator.clipboard.writeText(item.minuta_texto);
            btn.textContent = 'Copiado!';
            setTimeout(() => {
              btn.textContent = 'Copiar Minuta';
            }, 1800);
          }
        });
      });
    }

    const tbodyAud = document.getElementById('tbody-auditoria');
    if (tbodyAud) {
      tbodyAud.innerHTML = (DATA.auditoria_buscas || [])
        .map(
          (a) => `
            <tr>
              <td>${esc(a.casa)}</td>
              <td><code>${esc(a.escopo)}</code></td>
              <td><span class="pill">${esc(a.status_busca)}</span></td>
              <td>${fmtNum(a.qtd_registros)}</td>
              <td>${esc(a.detalhe)} ${a.fonte_url ? `<a href="${esc(a.fonte_url)}" target="_blank" rel="noopener">Fonte ↗</a>` : ''}</td>
            </tr>
          `
        )
        .join('');
    }
  }

  function renderGlossario() {
    const q = norm(document.getElementById('filtro-glossario')?.value || '');
    const cont = document.getElementById('lista-glossario');
    if (!cont) return;

    const itens = (DATA.glossario || []).filter((g) => {
      if (!q) return true;
      return norm(`${g.termo} ${g.categoria} ${g.o_que_e} ${g.importancia}`).includes(q);
    });

    cont.innerHTML = itens
      .map(
        (g) => `
          <article class="card">
            <span class="pill" style="margin-bottom:8px">${esc(g.categoria)}</span>
            <h3 class="card-title">${esc(g.termo)}</h3>
            <p class="card-sub" style="color:var(--ink-soft);margin-top:8px">${esc(g.o_que_e)}</p>
            <p class="card-sub" style="margin-top:8px"><strong>Por que importa:</strong> ${esc(g.importancia)}</p>
          </article>
        `
      )
      .join('');
  }

  function bindEventos() {
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.body.classList.toggle('mode-auditoria', mode === 'auditoria');
        document.body.classList.toggle('mode-cidadao', mode !== 'auditoria');
      });
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      if (btn.tagName === 'A') return;
      btn.addEventListener('click', () => {
        ativarAba(btn.getAttribute('data-tab'));
      });
    });

    document.getElementById('btn-ir-todas-votacoes')?.addEventListener('click', () => {
      const linkVot = document.querySelector('.tabs-bar a.tab-btn[data-tab="tab-votacoes"]');
      if (linkVot && linkVot.getAttribute('href') && window.MBC_INITIAL_TAB !== 'tab-votacoes') {
        window.location.href = linkVot.getAttribute('href');
        return;
      }
      ativarAba('tab-votacoes');
    });

    for (const id of ['filtro-casa', 'filtro-tipo-prop', 'filtro-tipo-vot', 'filtro-uf-voto', 'filtro-partido-voto', 'filtro-so-merito']) {
      document.getElementById(id)?.addEventListener('change', renderVotacoes);
    }
    document.getElementById('filtro-busca-vot')?.addEventListener('input', renderVotacoes);

    document.getElementById('filtro-pauta-casa')?.addEventListener('change', renderPauta);
    document.getElementById('filtro-pauta-busca')?.addEventListener('input', renderPauta);

    document.getElementById('filtro-com-casa')?.addEventListener('change', renderComissoes);
    document.getElementById('filtro-com-tema')?.addEventListener('change', renderComissoes);
    document.getElementById('filtro-com-busca')?.addEventListener('input', renderComissoes);
    document.querySelectorAll('#comissoes-atalhos .tema-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const sigla = chip.dataset.comAtalho || '';
        const casaChip = chip.dataset.comCasa || '';
        const selCasa = document.getElementById('filtro-com-casa');
        const selTema = document.getElementById('filtro-com-tema');
        const inpBusca = document.getElementById('filtro-com-busca');
        if (selCasa) selCasa.value = casaChip;
        if (selTema) selTema.value = '';
        if (inpBusca) inpBusca.value = sigla;
        document.querySelectorAll('#comissoes-atalhos .tema-chip').forEach((b) => b.classList.toggle('active', b === chip));
        renderComissoes();
      });
    });

    for (const id of ['filtro-parl-casa', 'filtro-parl-uf', 'filtro-parl-partido']) {
      document.getElementById(id)?.addEventListener('change', renderParlamentares);
    }
    document.getElementById('filtro-parl-busca')?.addEventListener('input', renderParlamentares);
    document.getElementById('filtro-glossario')?.addEventListener('input', renderGlossario);
  }

  function aplicarDeepLinkUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('q') || '').trim();
      const tab = (params.get('tab') || window.MBC_INITIAL_TAB || '').trim();
      const tema = (params.get('tema') || '').trim();
      const casa = (params.get('casa') || '').trim();

      if (tema) {
        temaAtivo = tema;
        renderGuiaTiposETemas();
      }
      if (casa) {
        const selCasa = document.getElementById('filtro-casa');
        if (selCasa) selCasa.value = casa;
      }

      if (q) {
        const alvoTab = tab && document.getElementById(tab) ? tab : 'tab-votacoes';
        if (alvoTab === 'tab-parlamentares') {
          const inpParl = document.getElementById('filtro-parl-busca');
          if (inpParl) inpParl.value = q;
          renderParlamentares();
          ativarAba('tab-parlamentares');
          return;
        }
        if (alvoTab === 'tab-comissoes') {
          const inpCom = document.getElementById('filtro-com-busca');
          if (inpCom) inpCom.value = q;
          renderComissoes();
          ativarAba('tab-comissoes');
          return;
        }
        if (alvoTab === 'tab-pauta') {
          const inpPauta = document.getElementById('filtro-pauta-busca');
          if (inpPauta) inpPauta.value = q;
          renderPauta();
          ativarAba('tab-pauta');
          return;
        }
        if (alvoTab === 'tab-glossario') {
          const inpGloss = document.getElementById('filtro-glossario');
          if (inpGloss) inpGloss.value = q;
          renderGlossario();
          ativarAba('tab-glossario');
          return;
        }

        const inpVot = document.getElementById('filtro-busca-vot');
        if (inpVot) inpVot.value = q;
        const chkMerito = document.getElementById('filtro-so-merito');
        renderVotacoes();
        if (chkMerito && chkMerito.checked && document.querySelector('#lista-votacoes .empty-state')) {
          chkMerito.checked = false;
          renderVotacoes();
        }
        ativarAba('tab-votacoes');
        setTimeout(() => {
          document.getElementById('resumo-filtro-vot')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return;
      }

      if (tema) {
        renderVotacoes();
        ativarAba('tab-votacoes');
        return;
      }

      if (tab && document.getElementById(tab)) {
        ativarAba(tab);
      }
    } catch (_err) {
      // ignora em ambientes sem URLSearchParams
    }
  }

  hidratarCabecalho();
  popularFiltros();
  renderBalanco2026();
  renderGuiaTiposETemas();
  bindEventos();
  renderVotacoes();
  renderMesaDiretora();
  renderComissoes();
  renderPauta();
  renderParlamentares();
  renderLacunasEAuditoria();
  renderGlossario();
  aplicarDeepLinkUrl();
})();
