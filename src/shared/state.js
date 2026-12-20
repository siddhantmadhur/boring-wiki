(function initState(globalScope) {
  'use strict';

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    theme: 'light', // 'light' | 'auto' | 'dark'
  });

  const VALID_THEMES = new Set(['auto', 'light', 'dark']);
  const EXCLUDED_HOSTS = new Set(['fandom.com', 'www.fandom.com', 'auth.fandom.com', 'community.fandom.com']);
  const BYPASS_ACTIONS = new Set(['edit', 'submit']);
  const BYPASS_VEACTIONS = new Set(['edit', 'editsource']);
  const BYPASS_PATH_PREFIXES = ['/wiki/special:userlogin', '/wiki/special:createaccount', '/signin', '/register'];

  function normalizeHostname(hostname) {
    if (typeof hostname !== 'string') return '';
    return hostname.trim().toLowerCase().replace(/\.+$/, '');
  }

  function isFandomWikiHost(hostname) {
    const host = normalizeHostname(hostname);
    if (!host || !host.endsWith('.fandom.com')) return false;
    if (EXCLUDED_HOSTS.has(host)) return false;
    const sub = host.slice(0, -'.fandom.com'.length);
    return sub.length > 0 && !sub.endsWith('.');
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const enabled = typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled;
    const theme = VALID_THEMES.has(src.theme) ? src.theme : DEFAULT_SETTINGS.theme;
    return { enabled, theme };
  }

  function shouldAutoBypassUrl(urlString) {
    if (typeof urlString !== 'string' || !urlString) return false;
    let parsed;
    try {
      parsed = new URL(urlString);
    } catch {
      return false;
    }

    const action = (parsed.searchParams.get('action') || '').toLowerCase();
    if (BYPASS_ACTIONS.has(action)) return true;

    const veaction = (parsed.searchParams.get('veaction') || '').toLowerCase();
    if (BYPASS_VEACTIONS.has(veaction)) return true;

    const pathname = parsed.pathname.toLowerCase();
    for (const prefix of BYPASS_PATH_PREFIXES) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        return true;
      }
    }

    return false;
  }

  function isActiveForUrl(settings, urlString) {
    const normalized = normalizeSettings(settings);
    if (!normalized.enabled) return false;

    let parsed;
    try {
      parsed = new URL(urlString);
    } catch {
      return false;
    }

    if (!isFandomWikiHost(parsed.hostname)) return false;
    if (shouldAutoBypassUrl(urlString)) return false;
    return true;
  }

  function formatWikiNameFromHost(hostname) {
    const host = normalizeHostname(hostname);
    if (!host.endsWith('.fandom.com')) return host;
    const sub = host.slice(0, -'.fandom.com'.length);
    return sub
      .split(/[-._]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ') + ' Wiki';
  }

  globalScope.FixFandomState = {
    DEFAULT_SETTINGS,
    VALID_THEMES,
    normalizeHostname,
    isFandomWikiHost,
    normalizeSettings,
    shouldAutoBypassUrl,
    isActiveForUrl,
    formatWikiNameFromHost,
  };
})(globalThis);
