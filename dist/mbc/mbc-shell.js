/* ============================================================================
   MBC Global Shell + Ponte de Deep-Linking (Economia & Emendas)
   Injetado no build unificado (dist/mbc) sem alterar os módulos originais.
   ============================================================================ */
(function () {
  'use strict';

  const scriptEl = document.currentScript || document.querySelector('script[data-mbc-module]');
  const activeModule = scriptEl?.getAttribute('data-mbc-module') || 'inicio';
  const rootPrefix = scriptEl?.getAttribute('data-mbc-root') || './';

  function urlPara(rel) {
    return rootPrefix + rel;
  }

  function montarBarraGlobal() {
    if (document.getElementById('mbc-global-bar')) return;

    const extras = Array.isArray(window.MBC_NAV_EXTRAS)
      ? window.MBC_NAV_EXTRAS.map((x) => ({
          id: x.id,
          label: x.label,
          desc: x.desc || 'Pilar integrado MBC',
          href: urlPara(x.href),
        }))
      : [];

    const links = [
      { id: 'inicio', label: 'Início', desc: 'Busca global e resumo', href: urlPara('index.html') },
      { id: 'economia', label: 'Economia', desc: 'Dados 1989–2026 & Simulador', href: urlPara('economia/index.html') },
      { id: 'emendas', label: 'Emendas', desc: 'Radar por cidade e LAI', href: urlPara('emendas/index.html') },
      { id: 'congresso', label: 'Congresso', desc: 'Pauta e votos nominais', href: urlPara('congresso/index.html') },
      ...extras,
      { id: 'artigos', label: 'Artigos', desc: 'Leitura cidadã (Seg/Qua/Sex)', href: urlPara('artigos/index.html') },
      { id: 'boletins', label: 'Boletins', desc: 'Os 3 pilares conectados', href: urlPara('boletins/index.html') },
      { id: 'quem-somos', label: 'Quem Somos', desc: 'Missão, princípios e contato', href: urlPara('quem-somos/index.html') },
      { id: 'sobre', label: 'Protocolo & API', desc: 'Fontes, LGPD e MCP', href: urlPara('sobre/index.html') },
    ];

    const navHtml = links
      .map((l) => {
        const cls = l.id === activeModule ? 'mbc-bar-link active' : 'mbc-bar-link';
        const aria = l.id === activeModule ? ' aria-current="page"' : '';
        const badge = l.soon ? '<span class="mbc-bar-pill-soon">Em breve</span>' : '';
        return `<a class="${cls}" href="${l.href}"${aria}>${l.label}${badge}</a>`;
      })
      .join('');

    const drawerLinksHtml = links
      .map((l) => {
        const cls = l.id === activeModule ? 'mbc-drawer-item active' : 'mbc-drawer-item';
        const aria = l.id === activeModule ? ' aria-current="page"' : '';
        return `<a class="${cls}" href="${l.href}"${aria}><strong>${l.label}</strong><span>${l.desc}</span></a>`;
      })
      .join('');

    const socialLinks = `
      <div class="mbc-bar-social" aria-label="Redes sociais oficiais do MBC">
        <a
          class="mbc-social-icon"
          href="https://www.instagram.com/brasilconhece/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram oficial @brasilconhece"
          title="Instagram @brasilconhece"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
          </svg>
        </a>
        <a
          class="mbc-social-icon"
          href="https://web.facebook.com/profile.php?id=61597716248233"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Página oficial do Movimento Brasil Conhece no Facebook"
          title="Facebook Movimento Brasil Conhece"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"></path>
          </svg>
        </a>
      </div>
    `;

    const skipTarget = document.getElementById('conteudo-principal') ? '#conteudo-principal' : 'main';
    const skipLink = document.createElement('a');
    skipLink.className = 'mbc-skip-link';
    skipLink.href = skipTarget === 'main' ? '#conteudo-principal' : skipTarget;
    skipLink.textContent = 'Pular para o conteúdo principal';
    if (!document.getElementById('conteudo-principal')) {
      const firstMain = document.querySelector('main');
      if (firstMain) firstMain.id = 'conteudo-principal';
    }

    const bar = document.createElement('div');
    bar.id = 'mbc-global-bar';
    bar.className = 'mbc-global-bar';
    bar.setAttribute('role', 'banner');
    bar.innerHTML = `
      <div class="mbc-global-bar-inner">
        <div class="mbc-bar-top-row">
          <a class="mbc-bar-brand" href="${urlPara('index.html')}" title="Voltar ao Portal Movimento Brasil Conhece">
            <span class="mbc-bar-mark" aria-hidden="true">MBC</span>
            <span class="mbc-bar-brand-text"><span class="mbc-brand-full">Movimento </span>Brasil Conhece <small>· Dados Públicos Abertos</small></span>
          </a>
          <div class="mbc-bar-mobile-actions">
            ${socialLinks}
            <button
              type="button"
              id="mbc-mobile-menu-btn"
              class="mbc-mobile-menu-btn"
              aria-expanded="false"
              aria-controls="mbc-mobile-drawer"
              aria-label="Abrir menu completo do portal"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
              <span>Menu</span>
            </button>
          </div>
        </div>
        <div class="mbc-bar-right">
          <nav class="mbc-bar-nav" aria-label="Pilares do Movimento Brasil Conhece">
            ${navHtml}
          </nav>
          <div class="mbc-desktop-social">
            ${socialLinks}
          </div>
        </div>
      </div>
      <div id="mbc-mobile-drawer" class="mbc-mobile-drawer" hidden>
        <div class="mbc-mobile-drawer-inner">
          <div class="mbc-drawer-head">
            <span>Navegar pelo Portal MBC</span>
            <button type="button" id="mbc-mobile-drawer-close" class="mbc-drawer-close" aria-label="Fechar menu">✕</button>
          </div>
          <div class="mbc-drawer-grid">
            ${drawerLinksHtml}
          </div>
          <div class="mbc-drawer-footer">
            <a href="https://www.instagram.com/brasilconhece/" target="_blank" rel="noopener noreferrer">Instagram @brasilconhece</a>
            <a href="https://web.facebook.com/profile.php?id=61597716248233" target="_blank" rel="noopener noreferrer">Facebook MBC</a>
            <a href="mailto:contato@brasilconhece.com.br">contato@brasilconhece.com.br</a>
          </div>
        </div>
      </div>
    `;

    document.body.insertBefore(bar, document.body.firstChild);
    document.body.insertBefore(skipLink, bar);
    document.body.classList.add('mbc-has-shell');

    // Sincronizar altura exata da barra global para sidebars/topbars dos módulos
    const atualizarAlturaBarra = () => {
      const inner = bar.querySelector('.mbc-global-bar-inner');
      if (inner) {
        const h = Math.ceil(inner.getBoundingClientRect().height);
        if (h > 30) document.documentElement.style.setProperty('--mbc-bar-h', `${h}px`);
      }
    };
    atualizarAlturaBarra();
    window.addEventListener('resize', atualizarAlturaBarra, { passive: true });

    // Garantir que o item ativo fique visível na faixa horizontal mobile
    const activeLink = bar.querySelector('.mbc-bar-nav .mbc-bar-link.active');
    if (activeLink && typeof activeLink.scrollIntoView === 'function') {
      try {
        activeLink.scrollIntoView({ inline: 'center', block: 'nearest' });
      } catch (_) {}
    }

    // Controle acessível do menu gaveta mobile
    const menuBtn = bar.querySelector('#mbc-mobile-menu-btn');
    const drawer = bar.querySelector('#mbc-mobile-drawer');
    const closeBtn = bar.querySelector('#mbc-mobile-drawer-close');

    function setMenuAberto(aberto) {
      if (!menuBtn || !drawer) return;
      drawer.hidden = !aberto;
      menuBtn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      menuBtn.classList.toggle('is-open', aberto);
    }

    menuBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setMenuAberto(drawer.hidden);
    });
    closeBtn?.addEventListener('click', () => setMenuAberto(false));
    document.addEventListener('click', (ev) => {
      if (drawer && !drawer.hidden && !bar.contains(ev.target)) {
        setMenuAberto(false);
      }
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && drawer && !drawer.hidden) {
        setMenuAberto(false);
        menuBtn?.focus();
      }
    });
  }

  function disparar(el, tipo) {
    if (!el) return;
    el.dispatchEvent(new Event(tipo, { bubbles: true }));
  }

  function selecionarOpcao(selectEl, valor) {
    if (!selectEl || !valor) return false;
    const alvoNorm = String(valor).trim().toLowerCase();
    // 1ª passada: igualdade exata (evita falso positivo em siglas curtas de UF/partido)
    for (const opt of selectEl.options) {
      if (opt.value.toLowerCase() === alvoNorm || opt.textContent.trim().toLowerCase() === alvoNorm) {
        selectEl.value = opt.value;
        disparar(selectEl, 'change');
        return true;
      }
    }
    // 2ª passada: correspondência parcial no rótulo
    for (const opt of selectEl.options) {
      if (opt.textContent.trim().toLowerCase().includes(alvoNorm)) {
        selectEl.value = opt.value;
        disparar(selectEl, 'change');
        return true;
      }
    }
    return false;
  }

  function aplicarDeepLinks() {
    const params = new URLSearchParams(window.location.search);
    if ([...params.keys()].length === 0) return;

    const tab = params.get('tab');
    const q = params.get('q');
    const mode = params.get('mode');

    if (mode) {
      const modeBtn = document.querySelector(`.mode-btn[data-mode="${mode}"]`);
      if (modeBtn) modeBtn.click();
    }

    if (tab) {
      const tabBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
      if (tabBtn) tabBtn.click();
    }

    if (activeModule === 'economia') {
      if (q) {
        const glossInput = document.getElementById('gloss-search');
        if (glossInput) {
          glossInput.value = q;
          disparar(glossInput, 'input');
          glossInput.focus();
        }
      }
      return;
    }

    if (activeModule === 'emendas') {
      const uf = params.get('uf');
      const tipo = params.get('tipo');
      const area = params.get('area');
      const municipio = params.get('municipio');
      const parlamentar = params.get('parlamentar');
      const partido = params.get('partido');
      const ano = params.get('ano');

      if (uf) {
        selecionarOpcao(document.getElementById('filtro-uf'), uf);
      }
      if (tipo) {
        selecionarOpcao(document.getElementById('filtro-tipo-emenda'), tipo);
        selecionarOpcao(document.getElementById('filtro-tipo-emenda-lacuna'), tipo);
      }
      if (area) {
        selecionarOpcao(document.getElementById('filtro-area'), area);
      }
      if (ano) {
        selecionarOpcao(document.getElementById('filtro-ano'), ano);
      }
      if (partido) {
        selecionarOpcao(document.getElementById('filtro-partido'), partido);
        selecionarOpcao(document.getElementById('bancada-partido'), partido);
      }
      if (municipio) {
        const ok = selecionarOpcao(document.getElementById('filtro-municipio'), municipio);
        if (!ok) {
          const busca = document.getElementById('filtro-busca');
          if (busca) {
            busca.value = municipio;
            disparar(busca, 'input');
          }
        }
      }
      if (parlamentar) {
        const ok = selecionarOpcao(document.getElementById('filtro-parlamentar'), parlamentar);
        if (!ok) {
          const busca = document.getElementById('filtro-busca');
          if (busca) {
            busca.value = parlamentar;
            disparar(busca, 'input');
          }
        }
      }
      if (q) {
        if (tab === 'tab-glossario') {
          const gInput = document.getElementById('filtro-glossario');
          if (gInput) {
            gInput.value = q;
            disparar(gInput, 'input');
          }
        } else if (tab === 'tab-bancada') {
          const bInput = document.getElementById('bancada-busca');
          if (bInput) {
            bInput.value = q;
            disparar(bInput, 'input');
          }
        } else if (tab === 'tab-lai') {
          const lInput = document.getElementById('filtro-busca-lacuna');
          if (lInput) {
            lInput.value = q;
            disparar(lInput, 'input');
          }
        } else {
          const fInput = document.getElementById('filtro-busca');
          if (fInput) {
            fInput.value = q;
            disparar(fInput, 'input');
          }
        }
      }
      return;
    }

    if (activeModule === 'congresso') {
      const casa = params.get('casa');
      const uf = params.get('uf');
      const partido = params.get('partido');
      const tema = params.get('tema');
      const merito = params.get('merito');
      if (merito === '0' || merito === 'false') {
        const chk = document.getElementById('filtro-so-merito');
        if (chk && chk.checked) {
          chk.checked = false;
          disparar(chk, 'change');
        }
      }
      if (tema) {
        const temaBtn = document.querySelector(`#barra-temas .tema-chip[data-tema="${tema}"]`);
        if (temaBtn) temaBtn.click();
      }
      if (casa) {
        selecionarOpcao(document.getElementById('filtro-casa'), casa);
        selecionarOpcao(document.getElementById('filtro-pauta-casa'), casa);
        selecionarOpcao(document.getElementById('filtro-parl-casa'), casa);
      }
      if (uf) {
        selecionarOpcao(document.getElementById('filtro-uf-voto'), uf);
        selecionarOpcao(document.getElementById('filtro-parl-uf'), uf);
      }
      if (partido) {
        selecionarOpcao(document.getElementById('filtro-partido-voto'), partido);
        selecionarOpcao(document.getElementById('filtro-parl-partido'), partido);
      }
      if (q) {
        const alvoId =
          tab === 'tab-glossario'
            ? 'filtro-glossario'
            : tab === 'tab-parlamentares'
              ? 'filtro-parl-busca'
              : tab === 'tab-pauta'
                ? 'filtro-pauta-busca'
                : 'filtro-busca-vot';
        const inp = document.getElementById(alvoId);
        if (inp) {
          inp.value = q;
          disparar(inp, 'input');
        }
      }
    }
  }

  const DEFAULT_FLAGS = {
    'pillar.meio_ambiente': { enabled: true, rollout_pct: 100, beta_only: false },
    'pillar.pl_participativa': { enabled: true, rollout_pct: 100, beta_only: false },
    'pillar.stf': { enabled: false, rollout_pct: 0, beta_only: false },
    'ui.dark_mode': { enabled: false, rollout_pct: 0, beta_only: false },
    'ui.article_carousel_preview': { enabled: false, rollout_pct: 0, beta_only: false },
    'ui.home_quick_journeys_v2': { enabled: true, rollout_pct: 100, beta_only: false },
    'ui.civic_alert_banner': { enabled: false, rollout_pct: 0, beta_only: false },
    'ai.embedded_civic_assistant': { enabled: false, rollout_pct: 0, beta_only: false },
  };

  function isBetaSession() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('beta') === '1' || params.get('preview') === 'mbc-beta';
    } catch (_) {
      return false;
    }
  }

  function avaliarFlag(key, flagsMap) {
    const entry = (flagsMap || window.MBC_FLAGS || DEFAULT_FLAGS)[key];
    if (!entry) return false;
    if (!entry.enabled) return false;
    if (entry.beta_only) return isBetaSession();
    return Number(entry.rollout_pct ?? 100) > 0;
  }

  function aplicarFeatureFlagsNoDom(flagsMap) {
    window.MBC_FLAGS = flagsMap;
    window.mbcFlagEnabled = function (key) {
      return avaliarFlag(key, window.MBC_FLAGS);
    };

    document.querySelectorAll('[data-mbc-flag]').forEach((el) => {
      const key = el.getAttribute('data-mbc-flag');
      if (!key) return;
      el.hidden = !avaliarFlag(key, flagsMap);
    });

    // Permite ocultar pilares plug-and-play desligados via feature flag sem quebrar build estático
    ['meio_ambiente', 'pl_participativa', 'stf'].forEach((pillarId) => {
      const flagKey = `pillar.${pillarId}`;
      if (flagsMap[flagKey] && !avaliarFlag(flagKey, flagsMap)) {
        document
          .querySelectorAll(`#mbc-global-bar a[href*="${pillarId}/index.html"]`)
          .forEach((a) => {
            a.hidden = true;
          });
      }
    });

    document.documentElement.dataset.mbcFlagsReady = 'true';
    window.dispatchEvent(new CustomEvent('mbc:flags-ready', { detail: flagsMap }));
  }

  function carregarFeatureFlagsRuntime() {
    const merged = { ...DEFAULT_FLAGS };
    aplicarFeatureFlagsNoDom(merged);

    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
      return;
    }

    fetch(urlPara('api/v1/flags.json'), { cache: 'default' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.flags) return;
        aplicarFeatureFlagsNoDom({ ...DEFAULT_FLAGS, ...data.flags });
      })
      .catch(() => {
        // Offline-first: mantém DEFAULT_FLAGS silenciosamente
      });
  }

  function init() {
    montarBarraGlobal();
    carregarFeatureFlagsRuntime();
    // Aguarda um ciclo para garantir que o app.js do módulo já populou os selects
    setTimeout(aplicarDeepLinks, 60);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
