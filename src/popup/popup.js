(function initPopup(globalScope) {
  'use strict';

  const { storageGet, storageSet } = globalScope.FixFandomCompat;
  const { DEFAULT_SETTINGS, normalizeSettings } = globalScope.FixFandomState;

  const statusBadge = document.getElementById('status-badge');
  const globalToggle = document.getElementById('global-toggle');
  const themeButtons = Array.from(document.querySelectorAll('.seg-btn'));

  let settings = { ...DEFAULT_SETTINGS };

  function render() {
    globalToggle.checked = settings.enabled;

    if (settings.enabled) {
      statusBadge.textContent = 'Active';
      statusBadge.className = 'status-badge status-active';
    } else {
      statusBadge.textContent = 'Paused';
      statusBadge.className = 'status-badge status-muted';
    }

    for (const btn of themeButtons) {
      const selected = btn.dataset.theme === settings.theme;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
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

  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      save({ theme: btn.dataset.theme });
    });
  }

  async function bootstrap() {
    const rawSettings = await storageGet(Object.keys(DEFAULT_SETTINGS));
    settings = normalizeSettings(rawSettings);
    render();
  }

  bootstrap();
})(globalThis);
