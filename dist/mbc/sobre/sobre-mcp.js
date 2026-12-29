(function () {
  function initPlatformTabs() {
    const tabBar = document.getElementById('mcp-platform-tabs');
    if (!tabBar) return;
    const tabs = Array.from(tabBar.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('.mcp-platform-panel'));

    function activate(id) {
      tabs.forEach((btn) => {
        const on = btn.dataset.platform === id;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach((p) => {
        const on = p.id === `panel-${id}`;
        p.classList.toggle('is-active', on);
        p.hidden = !on;
      });
    }

    tabBar.addEventListener('click', (evt) => {
      const btn = evt.target.closest('[role="tab"]');
      if (!btn) return;
      activate(btn.dataset.platform);
    });
  }

  function initCopyButtons() {
    document.querySelectorAll('[data-copy-target], [data-copy-text]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.getAttribute('data-copy-target');
        const directText = btn.getAttribute('data-copy-text');
        let text = directText || '';
        if (targetId) {
          const el = document.getElementById(targetId);
          if (el) text = el.textContent || '';
        }
        if (!text) return;
        const original = btn.textContent;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text.trim());
          } else {
            const ta = document.createElement('textarea');
            ta.value = text.trim();
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
          btn.textContent = 'Copiado ✓';
          btn.classList.add('is-copied');
          setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('is-copied');
          }, 1800);
        } catch (_err) {
          btn.textContent = 'Selecione e copie';
          setTimeout(() => {
            btn.textContent = original;
          }, 1800);
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPlatformTabs();
    initCopyButtons();
  });
})();
