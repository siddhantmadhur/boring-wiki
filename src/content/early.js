(function initEarlyBootstrap(globalScope) {
  'use strict';

  const compat = globalScope.FixFandomCompat;
  const state = globalScope.FixFandomState;
  const cleaner = globalScope.FixFandomCleaner;
  const shell = globalScope.FixFandomShell;
  const doc = globalScope.document;
  const loc = globalScope.location;

  if (!doc || !loc || !state) return;

  const CACHE_KEY = 'fixfandom_cache_v2';
  let currentSettings = { ...state.DEFAULT_SETTINGS };
  let isActive = false;

  function readSessionCache() {
    try {
      const raw = globalScope.sessionStorage?.getItem(CACHE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeSessionCache(active, theme) {
    try {
      globalScope.sessionStorage?.setItem(CACHE_KEY, JSON.stringify({ active, theme }));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function applyRootAttributes(active, theme) {
    const root = doc.documentElement;
    if (!root) return;
    if (active) {
      root.setAttribute('data-fixfandom', 'active');
      root.setAttribute('data-fixfandom-theme', theme || 'light');
    } else {
      root.removeAttribute('data-fixfandom');
      root.removeAttribute('data-fixfandom-theme');
    }
  }

  async function bypassCurrentWiki() {
    const next = state.toggleWikiBypass(currentSettings, loc.hostname);
    currentSettings = next;
    applyState(next);
    if (compat) {
      await compat.storageSet({ disabledWikis: next.disabledWikis });
    }
  }

  function mountShellWhenReady() {
    if (!isActive || !shell) return;

    const tryMount = () => {
      if (!isActive) return;
      const didMount = shell.mount({
        doc,
        location: loc,
        stateHelper: state,
        onBypassWiki: bypassCurrentWiki,
      });
      if (!didMount) {
        // Not a MediaWiki content page (e.g. error/redirect/hub); revert cleanly
        applyRootAttributes(false, currentSettings.theme);
        cleaner?.stop(doc);
        isActive = false;
      } else {
        cleaner?.runPass(doc);
        // Re-run contrast repair after external wiki stylesheets finish loading
        if (doc.readyState !== 'complete') {
          globalScope.addEventListener(
            'load',
            () => {
              if (isActive) {
                cleaner?.fixContrast?.(doc);
              }
            },
            { once: true },
          );
        }
      }
    };

    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', tryMount, { once: true });
    } else {
      tryMount();
    }
  }

  function applyState(settings) {
    const normalized = state.normalizeSettings(settings);
    currentSettings = normalized;
    const shouldActivate = state.isActiveForUrl(normalized, loc.href);
    writeSessionCache(shouldActivate, normalized.theme);

    if (shouldActivate) {
      applyRootAttributes(true, normalized.theme);
      if (!isActive) {
        isActive = true;
        cleaner?.start(doc);
        mountShellWhenReady();
      } else {
        if (!shell?.isMounted() && doc.readyState !== 'loading') {
          mountShellWhenReady();
        }
        // Re-run contrast pass immediately when theme changes (Light <-> Dark <-> Auto)
        cleaner?.fixContrast?.(doc);
      }
    } else {
      isActive = false;
      applyRootAttributes(false, normalized.theme);
      cleaner?.stop(doc);
      shell?.unmount(doc);
    }
  }

  // 1. Synchronous zero-FOUC bootstrap before first paint
  if (state.isFandomWikiHost(loc.hostname) && !state.shouldAutoBypassUrl(loc.href)) {
    const cached = readSessionCache();
    if (!cached || cached.active !== false) {
      applyRootAttributes(true, cached?.theme || 'light');
    }
  }

  // 2. Authoritative reconciliation from extension storage
  if (compat) {
    compat
      .storageGet(Object.keys(state.DEFAULT_SETTINGS))
      .then((raw) => {
        applyState(raw);
      })
      .catch(() => {
        applyState(state.DEFAULT_SETTINGS);
      });

    if (compat.ext?.storage?.onChanged) {
      compat.ext.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        const updated = { ...currentSettings };
        if (changes.enabled) updated.enabled = changes.enabled.newValue;
        if (changes.theme) updated.theme = changes.theme.newValue;
        if (changes.disabledWikis) updated.disabledWikis = changes.disabledWikis.newValue;
        applyState(updated);
      });
    }
  }
})(globalThis);
