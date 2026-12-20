(function initCompat(globalScope) {
  'use strict';

  const ext = globalScope.browser ?? globalScope.chrome ?? null;

  function storageGet(keys) {
    if (!ext?.storage?.local) {
      return Promise.resolve({});
    }
    return Promise.resolve(ext.storage.local.get(keys));
  }

  function storageSet(items) {
    if (!ext?.storage?.local) {
      return Promise.resolve();
    }
    return Promise.resolve(ext.storage.local.set(items));
  }

  function queryActiveTab() {
    if (!ext?.tabs?.query) {
      return Promise.resolve(null);
    }
    return Promise.resolve(ext.tabs.query({ active: true, currentWindow: true })).then(
      (tabs) => (Array.isArray(tabs) && tabs.length > 0 ? tabs[0] : null),
    );
  }

  globalScope.FixFandomCompat = {
    ext,
    storageGet,
    storageSet,
    queryActiveTab,
  };
})(globalThis);
