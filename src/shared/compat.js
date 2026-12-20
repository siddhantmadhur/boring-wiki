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

  globalScope.FixFandomCompat = {
    ext,
    storageGet,
    storageSet,
  };
})(globalThis);
