(function initState(globalScope) {
  'use strict';

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    theme: 'light', // 'light' | 'auto' | 'dark'
    disabledWikis: [],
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
    // Ensure there is a non-empty subdomain before .fandom.com
    const sub = host.slice(0, -'.fandom.com'.length);
    return sub.length > 0 && !sub.endsWith('.');
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const enabled = typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled;
    const theme = VALID_THEMES.has(src.theme) ? src.theme : DEFAULT_SETTINGS.theme;
    const rawList = Array.isArray(src.disabledWikis) ? src.disabledWikis : [];
    const seen = new Set();
    const disabledWikis = [];
    for (const item of rawList) {
      const host = normalizeHostname(item);
      if (isFandomWikiHost(host) && !seen.has(host)) {
        seen.add(host);
        disabledWikis.push(host);
      }
    }
    return { enabled, theme, disabledWikis };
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

  function isWikiBypassed(settings, hostname) {
    const normalized = normalizeSettings(settings);
    const host = normalizeHostname(hostname);
    return normalized.disabledWikis.includes(host);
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
    if (isWikiBypassed(normalized, parsed.hostname)) return false;
    return true;
  }

  function toggleWikiBypass(settings, hostname) {
    const normalized = normalizeSettings(settings);
    const host = normalizeHostname(hostname);
    if (!isFandomWikiHost(host)) return normalized;

    const exists = normalized.disabledWikis.includes(host);
    const disabledWikis = exists
      ? normalized.disabledWikis.filter((h) => h !== host)
      : [...normalized.disabledWikis, host].sort();

    return {
      ...normalized,
      disabledWikis,
    };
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
    isWikiBypassed,
    isActiveForUrl,
    toggleWikiBypass,
    formatWikiNameFromHost,
  };
})(globalThis);
