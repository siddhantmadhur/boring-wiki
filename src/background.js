if (typeof importScripts === 'function') {
  importScripts('shared/compat.js', 'shared/state.js');
}

(function initBackground(globalScope) {
  'use strict';

  const { ext, storageGet, storageSet } = globalScope.FixFandomCompat;
  const { DEFAULT_SETTINGS, normalizeSettings } = globalScope.FixFandomState;

  const RULESET_ID = 'fandom_bloat_rules';
  const BYPASS_RULE_ID_BASE = 1000;
  const BYPASS_RESOURCE_TYPES = [
    'script',
    'xmlhttprequest',
    'sub_frame',
    'image',
    'media',
    'ping',
    'other',
    'stylesheet',
  ];

  async function syncBadge(settings) {
    if (!ext?.action?.setBadgeText) return;
    try {
      await ext.action.setBadgeText({ text: settings.enabled ? '' : 'OFF' });
      if (!settings.enabled && ext.action.setBadgeBackgroundColor) {
        await ext.action.setBadgeBackgroundColor({ color: '#72777d' });
      }
    } catch {
      // Non-fatal in environments without badge support
    }
  }

  async function syncDnrRules(settings) {
    const dnr = ext?.declarativeNetRequest;
    if (!dnr) return;

    try {
      if (dnr.updateEnabledRulesets) {
        await dnr.updateEnabledRulesets(
          settings.enabled
            ? { enableRulesetIds: [RULESET_ID] }
            : { disableRulesetIds: [RULESET_ID] },
        );
      }

      if (dnr.getDynamicRules && dnr.updateDynamicRules) {
        const existing = await dnr.getDynamicRules();
        const removeRuleIds = existing
          .map((rule) => rule.id)
          .filter((id) => id >= BYPASS_RULE_ID_BASE);

        const addRules = settings.enabled
          ? settings.disabledWikis.map((hostname, idx) => ({
              id: BYPASS_RULE_ID_BASE + idx,
              priority: 100,
              action: { type: 'allow' },
              condition: {
                initiatorDomains: [hostname],
                resourceTypes: BYPASS_RESOURCE_TYPES,
              },
            }))
          : [];

        await dnr.updateDynamicRules({ removeRuleIds, addRules });
      }
    } catch (err) {
      console.warn('[Boring Wiki] Failed syncing DNR rules:', err);
    }
  }

  async function syncAll() {
    const raw = await storageGet(Object.keys(DEFAULT_SETTINGS));
    const settings = normalizeSettings(raw);
    await Promise.all([syncDnrRules(settings), syncBadge(settings)]);
    return settings;
  }

  async function ensureDefaults() {
    const raw = await storageGet([...Object.keys(DEFAULT_SETTINGS), 'themeDefaultV2']);
    const merged = normalizeSettings(raw);
    let needsWrite =
      typeof raw.enabled !== 'boolean' ||
      typeof raw.theme !== 'string' ||
      !Array.isArray(raw.disabledWikis);

    // One-time migration from v1.0.0 'auto' default to 'light' default
    if (!raw.themeDefaultV2) {
      if (raw.theme === 'auto' || typeof raw.theme !== 'string') {
        merged.theme = 'light';
      }
      needsWrite = true;
    }

    if (needsWrite) {
      await storageSet({ ...merged, themeDefaultV2: true });
    }
    await Promise.all([syncDnrRules(merged), syncBadge(merged)]);
  }

  if (ext?.runtime?.onInstalled) {
    ext.runtime.onInstalled.addListener(() => {
      ensureDefaults();
    });
  }

  if (ext?.runtime?.onStartup) {
    ext.runtime.onStartup.addListener(() => {
      syncAll();
    });
  }

  if (ext?.storage?.onChanged) {
    ext.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes.enabled || changes.disabledWikis || changes.theme) {
        syncAll();
      }
    });
  }
})(globalThis);
