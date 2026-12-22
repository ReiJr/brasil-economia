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

    const links = [
      { id: 'inicio', label: 'Início', href: urlPara('index.html') },
      { id: 'economia', label: 'Economia', href: urlPara('economia/index.html') },
      { id: 'emendas', label: 'Emendas', href: urlPara('emendas/index.html') },
      { id: 'congresso', label: 'Congresso', href: urlPara('congresso/index.html') },
      { id: 'artigos', label: 'Artigos', href: urlPara('artigos/index.html') },
      { id: 'boletins', label: 'Boletins', href: urlPara('boletins/index.html') },
      { id: 'sobre', label: 'Protocolo & API', href: urlPara('sobre/index.html') },
    ];

    const navHtml = links
      .map((l) => {
        const cls = l.id === activeModule ? 'mbc-bar-link active' : 'mbc-bar-link';
        const aria = l.id === activeModule ? ' aria-current="page"' : '';
        const badge = l.soon ? '<span class="mbc-bar-pill-soon">Em breve</span>' : '';
        return `<a class="${cls}" href="${l.href}"${aria}>${l.label}${badge}</a>`;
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
        <a class="mbc-bar-brand" href="${urlPara('index.html')}" title="Voltar ao Portal Movimento Brasil Conhece">
          <span class="mbc-bar-mark" aria-hidden="true">MBC</span>
          <span>Movimento Brasil Conhece <small>· Dados Públicos Abertos</small></span>
        </a>
        <div class="mbc-bar-right">
          <nav class="mbc-bar-nav" aria-label="Pilares do Movimento Brasil Conhece">
            ${navHtml}
          </nav>
          ${socialLinks}
        </div>
      </div>
    `;

    document.body.insertBefore(bar, document.body.firstChild);
    document.body.insertBefore(skipLink, bar);
    document.body.classList.add('mbc-has-shell');
  }

  function disparar(el, tipo) {
    if (!el) return;
    el.dispatchEvent(new Event(tipo, { bubbles: true }));
  }

  function selecionarOpcao(selectEl, valor) {
    if (!selectEl || !valor) return false;
    const alvoNorm = String(valor).trim().toLowerCase();
    for (const opt of selectEl.options) {
      if (
        opt.value.toLowerCase() === alvoNorm ||
        opt.textContent.trim().toLowerCase() === alvoNorm ||
        opt.textContent.trim().toLowerCase().includes(alvoNorm)
      ) {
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
      const municipio = params.get('municipio');
      const parlamentar = params.get('parlamentar');
      const partido = params.get('partido');
      const ano = params.get('ano');

      if (uf) {
        selecionarOpcao(document.getElementById('filtro-uf'), uf);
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

  function init() {
    montarBarraGlobal();
    // Aguarda um ciclo para garantir que o app.js do módulo já populou os selects
    setTimeout(aplicarDeepLinks, 60);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
