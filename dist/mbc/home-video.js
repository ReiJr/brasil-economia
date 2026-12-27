/* ============================================================================
   Movimento Brasil Conhece (MBC) — Vídeo de Canto de Apresentação do Portal
   Boas práticas UX/UI (GOV.UK · USWDS · OWID · WCAG 2.2 AA):
   - Estado padrão minimizado (pílula discreta) — ZERO autoplay com som
   - Clique explícito para expandir e narrar os 5 Pilares em ~1 min (Voz Neural PT-BR)
   - Dispensável com memória em localStorage + reabertura intencional no Hero
   - Tecla ESC fecha sem armadilha de teclado + legendas sincronizadas + transcrição WCAG
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'mbc_home_corner_video_dismissed_v1';

  const FALLBACK_MANIFEST = {
    id: 'apresentacao_mbc',
    titulo: 'Conheça o Portal Brasil Conhece (5 Pilares)',
    duracao_total_seg: 81,
    cenas: [
      { id: 'boas_vindas', etapa: '1/6 · O PORTAL MBC', titulo: 'Dados oficiais do Brasil em 1 lugar, sem partido', visual: 'home_intro', cta_href: 'quem-somos/index.html', cta_label: 'Conhecer o Movimento →', duracao_seg: 13, narracao: 'Bem-vindo ao Movimento Brasil Conhece! Um portal gratuito, aberto e apartidário para você acompanhar Economia, Emendas, Congresso, Meio Ambiente e como Propor Leis.' },
      { id: 'pilar_economia', etapa: '2/6 · ECONOMIA', titulo: 'Simulador até 2036, 9 Estudos e 52 termos sem economês', visual: 'home_eco', cta_href: 'economia/index.html', cta_label: 'Abrir Economia →', duracao_seg: 15, narracao: 'Em Economia, você simula o Brasil até 2036 vendo as escolas ortodoxa e heterodoxa lado a lado, consulta o Banco Central e 52 termos explicados sem economês.' },
      { id: 'pilar_emendas', etapa: '3/6 · EMENDAS (27 UFs)', titulo: 'Veja quanto sua cidade recebeu e gere pedidos LAI', visual: 'home_eme', cta_href: 'emendas/index.html', cta_label: 'Abrir Radar de Emendas →', duracao_seg: 15, narracao: 'No Radar de Emendas, você busca seu estado ou cidade nos 27 estados e gera em um clique uma minuta pronta da Lei de Acesso à Informação.' },
      { id: 'pilar_congresso', etapa: '4/6 · CONGRESSO', titulo: 'Como seu deputado votou × para onde mandou emendas', visual: 'home_cong', cta_href: 'congresso/index.html', cta_label: 'Abrir Congresso →', duracao_seg: 11, narracao: 'Em Congresso, você acompanha votações nominais da Câmara e do Senado em linguagem clara e cruza votos com emendas.' },
      { id: 'pilar_ambiente', etapa: '5/6 · MEIO AMBIENTE', titulo: '8 Mitos & Verdades, El Niño e Plano de Plantio', visual: 'home_amb', cta_href: 'meio_ambiente/index.html', cta_label: 'Abrir Meio Ambiente →', duracao_seg: 11, narracao: 'Em Meio Ambiente, derrubamos oito mitos com dados do IBGE, INPE e ANA, e explicamos em vídeo o El Niño e a arborização urbana.' },
      { id: 'pilar_propor_lei', etapa: '6/6 · PROPOR LEI', titulo: '4 caminhos, 76 SUGs do Senado e Construtor de PL', visual: 'home_pl', cta_href: 'pl_participativa/index.html', cta_label: 'Abrir Propor Lei →', duracao_seg: 15, narracao: 'E no novo pilar Propor Lei, você descobre os quatro caminhos constitucionais, monitora SUGs no Senado, monta sua minuta e calcula assinaturas pelo TSE.' },
    ],
  };

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function desenharCenaHome(visual, etapa, titulo) {
    const temas = {
      home_intro: { bg1: '#06261d', bg2: '#0f513d', cor: '#f5b82e', num: '5 Pilares', sub: '100% Oficial · Sem Partido', linhas: ['Economia · Emendas · Congresso', 'Meio Ambiente · Propor Lei'] },
      home_eco: { bg1: '#072a20', bg2: '#135a43', cor: '#4ade80', num: '1989–2036', sub: '9 Estudos · 52 Termos', linhas: ['Simulador dual (Ortodoxa vs. Heterodoxa)', 'Banco Central, Trabuco e Godley/MMT'] },
      home_eme: { bg1: '#0a223b', bg2: '#15538a', cor: '#7ec4ff', num: '27 UFs', sub: '2.205 Emendas · 729 Cidades', linhas: ['Filtro por Estado, Área e Modalidade', 'Minutas prontas de pedido LAI'] },
      home_cong: { bg1: '#261b08', bg2: '#6e4c0e', cor: '#ffd87a', num: '196 Votos', sub: 'Câmara & Senado ao Vivo', linhas: ['Placar oficial em português claro', 'Cruze votos nominais × emendas'] },
      home_amb: { bg1: '#07291f', bg2: '#186349', cor: '#86efac', num: '8 Mitos', sub: 'El Niño & Arborização', linhas: ['Vídeos narrados com dados INPE/ANA', 'Guia prático para cobrar plantio'] },
      home_pl: { bg1: '#1d1433', bg2: '#4f2d8c', cor: '#d8b4fe', num: '76 SUGs', sub: '4 Caminhos · Construtor PL', linhas: ['Rastreador de SUGs na CDH do Senado', 'Minuta LC 95/98 + Folha A4 + Calc. TSE'] },
    };
    const t = temas[visual] || temas.home_intro;
    return `
      <svg class="mbc-cv-svg" viewBox="0 0 360 154" width="100%" role="img" aria-label="${esc(etapa)}: ${esc(titulo)}">
        <defs>
          <linearGradient id="hbg_${esc(visual)}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${t.bg1}"/>
            <stop offset="100%" stop-color="${t.bg2}"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="360" height="154" rx="10" fill="url(#hbg_${esc(visual)})"/>
        <circle class="mbc-cv-pulse" cx="315" cy="34" r="38" fill="${t.cor}" opacity="0.14"/>
        <rect x="14" y="14" width="128" height="22" rx="11" fill="rgba(255,255,255,0.14)"/>
        <text x="24" y="29" fill="${t.cor}" font-size="10" font-weight="700" font-family="Inter, Segoe UI, sans-serif">${esc(etapa)}</text>
        <text x="16" y="66" fill="#ffffff" font-size="23" font-weight="800" font-family="Georgia, Cambria, serif">${esc(t.num)}</text>
        <text x="16" y="86" fill="${t.cor}" font-size="11.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">${esc(t.sub)}</text>
        <text x="16" y="114" fill="#edf7f3" font-size="11.2" font-family="Inter, Segoe UI, sans-serif">• ${esc(t.linhas[0])}</text>
        <text x="16" y="134" fill="#edf7f3" font-size="11.2" font-family="Inter, Segoe UI, sans-serif">• ${esc(t.linhas[1])}</text>
      </svg>
    `;
  }

  function iniciarCornerVideo() {
    if (document.getElementById('mbc-corner-video')) return;

    let manifest = FALLBACK_MANIFEST;
    let cenaIdx = 0;
    let expandido = false;
    let tocando = false;
    let mudo = false;
    let velocidade = 1.0;
    let rafId = null;
    let fallbackTimer = null;
    let inicioFallbackMs = 0;
    const audioEl = new Audio();
    audioEl.preload = 'none';

    let dispensado = false;
    try {
      dispensado = localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_e) {}

    const root = document.createElement('aside');
    root.id = 'mbc-corner-video';
    root.className = 'mbc-corner-video';
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Apresentação em vídeo do Portal Brasil Conhece');

    root.innerHTML = `
      <div class="mbc-cv-pill-wrap" id="mbc-cv-pill-wrap">
        <button type="button" class="mbc-cv-pill" id="mbc-cv-open" aria-expanded="false" aria-controls="mbc-cv-card">
          <span class="mbc-cv-play-dot" aria-hidden="true">▶</span>
          <span>
            <strong>Conheça o Portal</strong>
            <small>5 Pilares · 1 min</small>
          </span>
        </button>
        <button type="button" class="mbc-cv-pill-close" id="mbc-cv-dismiss-pill" aria-label="Dispensar botão do vídeo de apresentação" title="Fechar">×</button>
      </div>

      <div class="mbc-cv-card" id="mbc-cv-card" hidden>
        <div class="mbc-cv-head">
          <div class="mbc-cv-head-copy">
            <strong>Tour Rápido · Portal MBC</strong>
            <span id="mbc-cv-dur">5 Pilares · Voz Neural PT-BR</span>
          </div>
          <div class="mbc-cv-head-actions">
            <button type="button" class="mbc-cv-icon-btn" id="mbc-cv-min" aria-label="Minimizar vídeo" title="Minimizar">—</button>
            <button type="button" class="mbc-cv-icon-btn" id="mbc-cv-close" aria-label="Fechar vídeo de apresentação" title="Fechar (Esc)">×</button>
          </div>
        </div>

        <div class="mbc-cv-stage">
          <div id="mbc-cv-svg-box"></div>
          <div class="mbc-cv-scene-title" id="mbc-cv-scene-title"></div>
          <div class="mbc-cv-caption" id="mbc-cv-caption" aria-live="polite"></div>
          <div class="mbc-cv-prog" aria-hidden="true"><div class="mbc-cv-prog-fill" id="mbc-cv-prog-fill"></div></div>
        </div>

        <div class="mbc-cv-controls">
          <button type="button" class="mbc-cv-btn-primary" id="mbc-cv-play">▶ Assistir</button>
          <button type="button" class="mbc-cv-btn" id="mbc-cv-prev" aria-label="Capítulo anterior">←</button>
          <button type="button" class="mbc-cv-btn" id="mbc-cv-next" aria-label="Próximo capítulo">→</button>
          <button type="button" class="mbc-cv-btn" id="mbc-cv-mute" aria-label="Alternar áudio">🔊</button>
          <button type="button" class="mbc-cv-btn" id="mbc-cv-speed" aria-label="Velocidade da narração">1x</button>
        </div>

        <div class="mbc-cv-dots" id="mbc-cv-dots" role="tablist" aria-label="Capítulos da apresentação"></div>

        <div class="mbc-cv-foot">
          <a class="mbc-cv-cta" id="mbc-cv-cta" href="economia/index.html">Explorar pilar →</a>
          <details class="mbc-cv-trans">
            <summary>Transcrição (WCAG)</summary>
            <div id="mbc-cv-trans-body"></div>
          </details>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    const pillWrap = root.querySelector('#mbc-cv-pill-wrap');
    const card = root.querySelector('#mbc-cv-card');
    const btnOpen = root.querySelector('#mbc-cv-open');
    const btnDismissPill = root.querySelector('#mbc-cv-dismiss-pill');
    const btnMin = root.querySelector('#mbc-cv-min');
    const btnClose = root.querySelector('#mbc-cv-close');
    const btnPlay = root.querySelector('#mbc-cv-play');
    const btnPrev = root.querySelector('#mbc-cv-prev');
    const btnNext = root.querySelector('#mbc-cv-next');
    const btnMute = root.querySelector('#mbc-cv-mute');
    const btnSpeed = root.querySelector('#mbc-cv-speed');

    function pararAudio() {
      tocando = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (_e) {}
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_e) {}
      }
      btnPlay.textContent = '▶ Assistir';
    }

    function setProgresso(pctCena) {
      const total = manifest.cenas.length || 1;
      const pct = ((cenaIdx + Math.max(0, Math.min(1, pctCena))) / total) * 100;
      const fill = root.querySelector('#mbc-cv-prog-fill');
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    }

    function atualizarLegenda(tSeg) {
      const c = manifest.cenas[cenaIdx];
      const cap = root.querySelector('#mbc-cv-caption');
      if (!c || !cap) return;
      if (Array.isArray(c.cues) && c.cues.length) {
        const cue = c.cues.find((x) => tSeg >= x.ini && tSeg <= x.fim) || c.cues[c.cues.length - 1];
        if (cue) cap.textContent = cue.texto;
      } else {
        cap.textContent = c.narracao;
      }
    }

    function renderCena() {
      const c = manifest.cenas[cenaIdx];
      if (!c) return;
      root.querySelector('#mbc-cv-svg-box').innerHTML = desenharCenaHome(c.visual, c.etapa, c.titulo);
      root.querySelector('#mbc-cv-scene-title').textContent = c.titulo;
      root.querySelector('#mbc-cv-caption').textContent = Array.isArray(c.cues) && c.cues[0] ? c.cues[0].texto : c.narracao;
      const cta = root.querySelector('#mbc-cv-cta');
      cta.href = c.cta_href || 'economia/index.html';
      cta.textContent = c.cta_label || 'Explorar →';

      const dots = root.querySelector('#mbc-cv-dots');
      dots.innerHTML = manifest.cenas
        .map((item, i) => `<button type="button" class="mbc-cv-dot${i === cenaIdx ? ' active' : ''}" data-i="${i}" role="tab" aria-selected="${i === cenaIdx}">${i + 1}</button>`)
        .join('');
      dots.querySelectorAll('.mbc-cv-dot').forEach((d) => {
        d.addEventListener('click', () => {
          const estava = tocando;
          pararAudio();
          cenaIdx = Number(d.dataset.i);
          renderCena();
          if (estava) tocarCena();
        });
      });

      const trans = root.querySelector('#mbc-cv-trans-body');
      trans.innerHTML = manifest.cenas
        .map((item) => `<p><strong>${esc(item.etapa)}:</strong> ${esc(item.narracao)}</p>`)
        .join('');

      setProgresso(0);
    }

    function avancar() {
      if (cenaIdx < manifest.cenas.length - 1) {
        cenaIdx += 1;
        renderCena();
        if (tocando) tocarCena();
      } else {
        pararAudio();
        setProgresso(1);
      }
    }

    function tocarFallback(c) {
      const durMs = ((Number(c.duracao_seg) || 12) * 1000) / velocidade;
      inicioFallbackMs = performance.now();
      if (!mudo && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(c.narracao);
          u.lang = 'pt-BR';
          u.rate = velocidade;
          window.speechSynthesis.speak(u);
        } catch (_e) {}
      }
      const tick = (now) => {
        if (!tocando) return;
        const el = now - inicioFallbackMs;
        const pct = Math.min(1, el / durMs);
        setProgresso(pct);
        atualizarLegenda((el / 1000) * velocidade);
        if (pct < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      fallbackTimer = setTimeout(avancar, durMs + 150);
    }

    function tocarCena() {
      const c = manifest.cenas[cenaIdx];
      if (!c) return;
      tocando = true;
      btnPlay.textContent = '⏸ Pausar';

      if (c.audio_rel) {
        audioEl.src = c.audio_rel;
        audioEl.muted = mudo;
        audioEl.playbackRate = velocidade;
        audioEl.onended = () => { if (tocando) avancar(); };
        audioEl.onerror = () => { if (tocando) tocarFallback(c); };

        const loop = () => {
          if (!tocando) return;
          const dur = audioEl.duration || Number(c.duracao_seg) || 12;
          setProgresso(audioEl.currentTime / dur);
          atualizarLegenda(audioEl.currentTime);
          rafId = requestAnimationFrame(loop);
        };
        const p = audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => { rafId = requestAnimationFrame(loop); }).catch(() => { if (tocando) tocarFallback(c); });
        } else {
          rafId = requestAnimationFrame(loop);
        }
      } else {
        tocarFallback(c);
      }
    }

    function abrirCard(autoPlay) {
      root.hidden = false;
      root.removeAttribute('aria-hidden');
      expandido = true;
      pillWrap.hidden = true;
      card.hidden = false;
      btnOpen.setAttribute('aria-expanded', 'true');
      renderCena();
      if (autoPlay) tocarCena();
      btnPlay.focus();
    }

    function minimizarCard() {
      pararAudio();
      expandido = false;
      card.hidden = true;
      pillWrap.hidden = false;
      btnOpen.setAttribute('aria-expanded', 'false');
    }

    function dispensarWidget() {
      pararAudio();
      expandido = false;
      card.hidden = true;
      pillWrap.hidden = true;
      root.hidden = true;
      root.setAttribute('aria-hidden', 'true');
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_e) {}
    }

    if (dispensado) {
      root.hidden = true;
      root.setAttribute('aria-hidden', 'true');
    }

    btnOpen.addEventListener('click', () => abrirCard(true));
    btnDismissPill.addEventListener('click', dispensarWidget);
    btnMin.addEventListener('click', minimizarCard);
    btnClose.addEventListener('click', dispensarWidget);
    btnPlay.addEventListener('click', () => { if (tocando) pararAudio(); else tocarCena(); });
    btnPrev.addEventListener('click', () => {
      const estava = tocando;
      pararAudio();
      cenaIdx = Math.max(0, cenaIdx - 1);
      renderCena();
      if (estava) tocarCena();
    });
    btnNext.addEventListener('click', () => {
      const estava = tocando;
      pararAudio();
      cenaIdx = Math.min(manifest.cenas.length - 1, cenaIdx + 1);
      renderCena();
      if (estava) tocarCena();
    });
    btnMute.addEventListener('click', () => {
      mudo = !mudo;
      audioEl.muted = mudo;
      btnMute.textContent = mudo ? '🔇' : '🔊';
    });
    btnSpeed.addEventListener('click', () => {
      velocidade = velocidade === 1.0 ? 1.25 : velocidade === 1.25 ? 1.5 : 1.0;
      audioEl.playbackRate = velocidade;
      btnSpeed.textContent = `${String(velocidade).replace('.', ',')}x`;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && expandido) {
        minimizarCard();
      }
    });

    // Botão no Hero para reabrir a qualquer momento (mesmo se dispensado)
    const btnHero = document.getElementById('btn-abrir-tour-home');
    if (btnHero) {
      btnHero.addEventListener('click', () => {
        try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
        abrirCard(true);
      });
    }

    window.mbcAbrirTourHome = () => abrirCard(true);

    fetch('video/audio/manifest_home_video.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.cenas) && json.cenas.length) {
          manifest = json;
        }
        renderCena();
      })
      .catch(() => renderCena());
  }

  document.addEventListener('DOMContentLoaded', iniciarCornerVideo);
})();
