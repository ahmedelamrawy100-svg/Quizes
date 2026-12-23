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

  /* The site's own dialog (assets/ui/pt-dialog.js). Pages that include the
     component themselves already have it; the ones that only load this file
     (restricted.html) get it loaded on demand, and the browser box is kept only
     as a last resort if that file fails. */
  var PT_DIALOG_SRC = (function () {
    try {
      var cs = document.currentScript;
      if (cs && cs.src) { return cs.src.replace(/[^/]*$/, '') + 'assets/ui/pt-dialog.js'; }
    } catch (e) {}
    return 'assets/ui/pt-dialog.js';
  })();

  function ensureDialog() {
    if (window.ptAlert && window.ptConfirm) { return Promise.resolve(); }
    return new Promise(function (resolve) {
      try {
        if (!document.querySelector('link[rel="stylesheet"][href*="pt-dialog.css"]')) {
          var link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = PT_DIALOG_SRC.replace(/pt-dialog\.js$/, 'pt-dialog.css');
          document.head.appendChild(link);
        }
      } catch (e) {}
      var script = document.createElement('script');
      script.src = PT_DIALOG_SRC;
      script.onload = function () { resolve(); };
      script.onerror = function () { resolve(); };
      document.head.appendChild(script);
    });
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
    await ensureDialog();
    if (window.ptAlert) {
      try { await window.ptAlert(msg + '\n\nالصفحة هتتحدث دلوقتي.'); } catch (e) {}
    } else {
      try { alert(msg + '\n\nالصفحة هتتحدث دلوقتي.'); } catch (e) {}
    }
    try {
      location.replace(location.pathname + '?v=' + Date.now());
    } catch (e) {
      location.reload();
    }
    return msg;
  };

  window.hardClearCacheFull = async function () {
    var question = 'ده هيمسح الكاش والبيانات المحلية، وهتخرج من الحساب. تكمل؟';
    await ensureDialog();
    var ok = window.ptConfirm ? await window.ptConfirm(question, { danger: true }) : confirm(question);
    if (!ok) return 'canceled';
    return window.hardClearCache({ wipeStorage: true });
  };
})();
