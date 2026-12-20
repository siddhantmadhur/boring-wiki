(function initPopup(globalScope) {
  'use strict';

  const { storageGet, storageSet, queryActiveTab } = globalScope.FixFandomCompat;
  const {
    DEFAULT_SETTINGS,
    normalizeSettings,
    isFandomWikiHost,
    shouldAutoBypassUrl,
    isWikiBypassed,
    toggleWikiBypass,
  } = globalScope.FixFandomState;

  const statusBadge = document.getElementById('status-badge');
  const globalToggle = document.getElementById('global-toggle');
  const wikiSection = document.getElementById('wiki-section');
  const wikiHostLabel = document.getElementById('wiki-host-label');
  const wikiStatusSub = document.getElementById('wiki-status-sub');
  const wikiToggle = document.getElementById('wiki-toggle');
  const themeButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const bypassFooter = document.getElementById('bypass-footer');
  const bypassCount = document.getElementById('bypass-count');
  const clearBypassesBtn = document.getElementById('clear-bypasses');

  let settings = { ...DEFAULT_SETTINGS };
  let activeHost = '';
  let activeUrl = '';

  function render() {
    globalToggle.checked = settings.enabled;

    const isWikiTab = isFandomWikiHost(activeHost);
    const bypassed = isWikiTab && isWikiBypassed(settings, activeHost);
    const autoBypassed = isWikiTab && shouldAutoBypassUrl(activeUrl);

    if (!settings.enabled) {
      statusBadge.textContent = 'Paused';
      statusBadge.className = 'status-badge status-muted';
    } else if (bypassed) {
      statusBadge.textContent = 'Bypassed';
      statusBadge.className = 'status-badge status-muted';
    } else if (autoBypassed) {
      statusBadge.textContent = 'Editor';
      statusBadge.className = 'status-badge status-muted';
    } else {
      statusBadge.textContent = 'Active';
      statusBadge.className = 'status-badge status-active';
    }

    if (isWikiTab) {
      wikiSection.hidden = false;
      wikiHostLabel.textContent = activeHost;
      wikiToggle.checked = settings.enabled && !bypassed;
      wikiToggle.disabled = !settings.enabled;

      if (!settings.enabled) {
        wikiStatusSub.textContent = 'Boring Wiki is paused globally';
      } else if (bypassed) {
        wikiStatusSub.textContent = 'Bypassed — showing original Fandom';
      } else if (autoBypassed) {
        wikiStatusSub.textContent = 'Auto-bypassed on editor/login route';
      } else {
        wikiStatusSub.textContent = 'Active on this wiki';
      }
    } else {
      wikiSection.hidden = true;
    }

    for (const btn of themeButtons) {
      const selected = btn.dataset.theme === settings.theme;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    }

    const count = settings.disabledWikis.length;
    if (count > 0) {
      bypassFooter.hidden = false;
      bypassCount.textContent = count === 1 ? '1 wiki bypassed' : `${count} wikis bypassed`;
    } else {
      bypassFooter.hidden = true;
    }
  }

  async function save(patch) {
    settings = normalizeSettings({ ...settings, ...patch });
    render();
    await storageSet(settings);
  }

  globalToggle.addEventListener('change', () => {
    save({ enabled: globalToggle.checked });
  });

  wikiToggle.addEventListener('change', () => {
    if (!activeHost) return;
    const next = toggleWikiBypass(settings, activeHost);
    save({ disabledWikis: next.disabledWikis });
  });

  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      save({ theme: btn.dataset.theme });
    });
  }

  clearBypassesBtn.addEventListener('click', () => {
    save({ disabledWikis: [] });
  });

  async function bootstrap() {
    const [rawSettings, tab] = await Promise.all([
      storageGet(Object.keys(DEFAULT_SETTINGS)),
      queryActiveTab(),
    ]);

    settings = normalizeSettings(rawSettings);

    if (tab?.url) {
      activeUrl = tab.url;
      try {
        activeHost = new URL(tab.url).hostname;
      } catch {
        activeHost = '';
      }
    }

    render();
  }

  bootstrap();
})(globalThis);
