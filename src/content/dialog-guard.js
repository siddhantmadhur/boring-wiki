(function guardAntiAdblockDialogs(globalScope) {
  'use strict';

  const AD_NAG_RE = /allow\s+ads|disable\s+(your\s+)?ad\s*-?\s*block|ad\s*-?\s*blocker|turn\s+off\s+(your\s+)?ad\s*-?\s*block/i;

  function isActive() {
    return globalScope.document?.documentElement?.getAttribute('data-fixfandom') === 'active';
  }

  if (typeof globalScope.confirm === 'function') {
    const origConfirm = globalScope.confirm;
    globalScope.confirm = function guardedConfirm(message) {
      if (isActive() && typeof message === 'string' && AD_NAG_RE.test(message)) {
        return false;
      }
      return origConfirm.apply(this, arguments);
    };
  }

  if (typeof globalScope.alert === 'function') {
    const origAlert = globalScope.alert;
    globalScope.alert = function guardedAlert(message) {
      if (isActive() && typeof message === 'string' && AD_NAG_RE.test(message)) {
        return undefined;
      }
      return origAlert.apply(this, arguments);
    };
  }
})(globalThis);
