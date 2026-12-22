/* Plot Twist — real cache reset.
   Deletes Cache Storage entries, unregisters service workers, optionally wipes
   local data, then reloads with a cache-busting query. */
(function () {
  async function clearCaches() {
    let removed = 0;
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(async function (k) {
          try { await caches.delete(k); removed++; } catch (e) {}
        }));
      }
    } catch (e) {}
    return removed;
  }

  async function unregisterSW() {
    let n = 0;
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(async function (r) {
          try { await r.unregister(); n++; } catch (e) {}
        }));
      }
    } catch (e) {}
    return n;
  }

  // Automatic version bump: when the shipped version moves, drop the old caches and the
  // old service worker on the next load, so a phone does not keep running yesterday's JS.
  const HC_VERSION = 'v4.3.39';
  (async function autoVersionBump() {
    try {
      const seen = localStorage.getItem('hc_version');
      if (seen === HC_VERSION) return;
      localStorage.setItem('hc_version', HC_VERSION);
      if (!seen) return; // first visit on this device: nothing stale to clear
      await clearCaches();
      await unregisterSW();
    } catch (e) {}
  })();

  window.hardClearCache = async function (opts) {
    opts = opts || {};
    const removed = await clearCaches();
    const sw = await unregisterSW();
    if (opts.wipeStorage) {
      try { localStorage.clear(); } catch (e) {}
      try { sessionStorage.clear(); } catch (e) {}
    }
    const msg = 'تم مسح ' + removed + ' كاش و' + sw + ' service worker' + (opts.wipeStorage ? ' + البيانات المحلية' : '');
    if (opts.silent) return msg;
    try { alert(msg + '\n\nالصفحة هتتحدث دلوقتي.'); } catch (e) {}
    try {
      location.replace(location.pathname + '?v=' + Date.now());
    } catch (e) {
      location.reload();
    }
    return msg;
  };

  window.hardClearCacheFull = function () {
    if (!confirm('ده هيمسح الكاش والبيانات المحلية، وهتخرج من الحساب. تكمل؟')) return Promise.resolve('canceled');
    return window.hardClearCache({ wipeStorage: true });
  };
})();
