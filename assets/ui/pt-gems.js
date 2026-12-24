/* ==========================================================================
   Boss Rush — the live gems balance beside the coins balance
   Gems are the premium currency: users_data/<user>/gems. A 10/10 round pays
   them and the VIP track is bought with them, but until now the only place a
   player could read their balance was one small line inside season-pass.html.

   Every page that shows a coins balance now carries a gems chip next to it.
   The chip's markup lives in the page (so it renders before any script runs,
   and so it keeps that page's own coins-chip styling). This file only does
   two things:

     1. reads every [data-gem-bal] from the live users_data/<user>/gems node;
        signed-in chips show a short loading mark until Firebase returns, while
        signed-out visitors keep the site's normal 0 balance;
     2. rebinds when the local sign-in changes so a later login cannot leave
        the chip stuck at its signed-out value.

   Page switches all set <html lang>, so watching that attribute is enough to
   cover every page's own switch without hooking each one.

   A chip with data-gem-follow="<selector>" mirrors that element's visibility,
   for the game HUDs whose coins bar only appears once a round starts.
   ========================================================================== */
(function () {
  'use strict';

  var SELF = document.currentScript;
  var WORDS = {
    ar: { chip: 'جواهر', unit: 'جوهرة' },
    en: { chip: 'Gems', unit: 'gems' }
  };

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || localStorage.getItem('lang') || 'ar');
    return String(l).toLowerCase().indexOf('en') === 0 ? 'en' : 'ar';
  }

  /* same shape as the coin counters: compact above ten thousand, grouped below */
  function fmt(n) {
    n = Number(n) || 0;
    if (n >= 1e12) { return (n / 1e12).toFixed(0) + 'T'; }
    if (n >= 1e9) { return (n / 1e9).toFixed(0) + 'B'; }
    if (n >= 1e6) { return (n / 1e6).toFixed(0) + 'M'; }
    if (n >= 1e4) { return (n / 1e3).toFixed(0) + 'K'; }
    return n.toLocaleString('en-US');
  }

  function chips() {
    return document.querySelectorAll('[data-gem-chip]');
  }

  function paintValue(n) {
    var text = typeof n === 'string' ? n : fmt(n);
    var i, els = document.querySelectorAll('[data-gem-bal]');
    for (i = 0; i < els.length; i++) { els[i].textContent = text; }
  }

  function paintLabels() {
    var w = WORDS[lang()], list = chips(), i;
    for (i = 0; i < list.length; i++) {
      list[i].setAttribute('title', w.chip);
      list[i].setAttribute('aria-label', w.chip);
    }
    var units = document.querySelectorAll('[data-gem-lbl]');
    for (i = 0; i < units.length; i++) { units[i].textContent = w.unit; }
  }

  /* a chip that only shows while its coins bar shows */
  function mirror(chip) {
    var sel = chip.getAttribute('data-gem-follow');
    if (!sel) { return; }
    var src = document.querySelector(sel);
    if (!src) { return; }
    function sync() {
      var shown = !src.hidden && window.getComputedStyle(src).display !== 'none';
      chip.hidden = !shown;
      if (shown) { chip.style.removeProperty('display'); } else { chip.style.display = 'none'; }
    }
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
    }
    sync();
  }

  var activeUser = null;
  var dbModule = null;
  var unsubscribe = null;
  var importPromise = null;
  var shared;
  try {
    shared = SELF && SELF.src ? new URL('../../firebase-shared.js', SELF.src).href : './firebase-shared.js';
  } catch (e) {
    shared = './firebase-shared.js';
  }

  function storedUser() {
    var user = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
    return !user || user === 'زائر' || user === 'unknown' ? '' : user;
  }

  function listenTo(user) {
    if (!user || user !== activeUser || !dbModule) return;
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    paintValue('…');
    unsubscribe = dbModule.onValue(
      dbModule.ref(dbModule.db, 'users_data/' + user + '/gems'),
      function (snap) {
        if (user === activeUser) paintValue(snap && typeof snap.val === 'function' ? snap.val() : 0);
      },
      function () {
        if (user === activeUser) paintValue('—');
      }
    );
  }

  function loadDatabase() {
    if (dbModule) { listenTo(activeUser); return; }
    if (importPromise) return;
    importPromise = import(shared).then(function (m) {
      dbModule = m;
      importPromise = null;
      if (activeUser) listenTo(activeUser);
    }).catch(function () {
      importPromise = null;
      paintValue('—');
    });
  }

  function syncUser(force) {
    var user = storedUser();
    if (user === activeUser && !force) return;
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    activeUser = user;
    if (!user) { paintValue(0); return; }
    paintValue('…');
    loadDatabase();
  }

  function start() {
    paintLabels();
    var list = chips(), i;
    for (i = 0; i < list.length; i++) { mirror(list[i]); }

    if (window.MutationObserver) {
      new MutationObserver(paintLabels).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang', 'dir']
      });
    }
    document.addEventListener('pt:lang', paintLabels);
    window.addEventListener('pt:auth-changed', function () { syncUser(true); });
    window.addEventListener('storage', function (event) {
      if (!event.key || event.key === 'loggedInUser') syncUser(true);
    });
    window.addEventListener('focus', function () { syncUser(true); });
    window.addEventListener('online', function () { syncUser(true); });
    window.setInterval(function () { syncUser(false); }, 1000);
    window.addEventListener('pt:gems-balance', function (event) {
      var detail = event.detail || {};
      if (detail.user && String(detail.user).trim().toLowerCase() !== activeUser) return;
      if (detail.gems != null) paintValue(detail.gems);
    });
    syncUser(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

/* ── the seasonal calendar ─────────────────────────────────────────────────
   inventory.html, account.html and achievements.html do not load
   theme-engine.js, so the Living Worlds calendar rides along with this file,
   which all of them already load. A page that does load theme-engine.js
   imports the same module: the browser runs it once and the second import is
   a no-op. Nothing else in this file changes. */
try {
  import('./pt-seasonal.js').catch(function () { /* no calendar, no seasonal layer */ });
} catch (e) {}
