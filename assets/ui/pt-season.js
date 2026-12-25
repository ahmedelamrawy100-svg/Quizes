/* ==========================================================================
   Boss Rush — seasonal atmosphere switch
   --------------------------------------------------------------------------
   One small script per page, loaded in <head>:

     <link rel="stylesheet" href="assets/ui/pt-season.css">
     <script src="assets/ui/pt-season.js" defer></script>

   It answers one question — is a season on right now? — writes it on
   <html data-occasion="christmas|newyear|winter">, and builds the layers that
   assets/ui/pt-season.css styles. Out of season, switched off, or with the
   script missing, the attribute is absent and the sheet matches nothing, so
   the site is exactly what it was before.

   The calendar is assets/data/season-windows.json, the one place the season's
   dates are written down; the theme calendar reads the same file. As shipped:
   Christmas is the base state, 1 December to 7 January, New Year is a
   three-day overlay across the turn of the year that hands back to Christmas,
   and winter runs from 8 January to 28 February. Read the file for the truth,
   not this comment.

   Switching it off:
     · the chip in the bottom corner of the page, or
     · ?season=off / ?season=christmas / ?season=auto in the URL, or
     · window.PTSeason.set('off')
   The choice is kept in localStorage 'pt_season' for that browser.

   Cost: three tiled layers moved by the compositor plus a handful of flakes.
   Nothing is animated on the CPU, nothing is repainted per frame, and every
   animation stops while the tab is hidden.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'pt_season';
  var VALID = { auto: 1, off: 1, christmas: 1, newyear: 1, winter: 1 };
  var CSS_HREF = 'assets/ui/pt-season.css';
  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var lowEnd = (navigator.hardwareConcurrency || 8) <= 4;

  /* ---------- the calendar ----------
     The dates live in one file, assets/data/season-windows.json, and this
     script reads them: nothing here writes a season date down. The theme
     calendar reads the same file, so the two cannot drift apart again.
     MMDD strings, inclusive at both ends, wrapping the new year when from > to.
     Order in the file is precedence: the first window a date falls in wins, so
     an overlay is listed above the base state it sits inside.
     Fail closed: if the file cannot be read the season stays off and the site
     is exactly what it was before, rather than guessing a window. */
  var WINDOWS_URL = (function () {
    var el = document.currentScript;
    if (!el) {
      var all = document.getElementsByTagName('script');
      for (var i = all.length - 1; i >= 0; i--) {
        if (/pt-season\.js(?:[?#]|$)/.test(all[i].src)) { el = all[i]; break; }
      }
    }
    var base = el && el.src ? el.src.replace(/assets\/ui\/pt-season\.js(?:[?#].*)?$/, '') : '';
    return base + 'assets/data/season-windows.json';
  })();

  /* the file speaks the theme calendar's names; the layer's attribute has
     always said newyear, and that is in URLs and in the CSS, so map it here
     and nowhere else */
  var OCCASION = { christmas: 'christmas', new_year: 'newyear', winter: 'winter' };

  var WINDOWS = null;
  var waiting = [];

  function parseWindows(doc) {
    var out = [];
    var list = doc && doc.windows;
    if (!list || !list.length) { return out; }
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      var id = OCCASION[w && w.id];
      var from = String(w && w.from || '').replace(/\D/g, '');
      var to = String(w && w.to || '').replace(/\D/g, '');
      if (!id || from.length !== 4 || to.length !== 4) { continue; }
      out.push({ id: id, from: parseInt(from, 10), to: parseInt(to, 10) });
    }
    return out;
  }

  function withWindows(cb) {
    if (WINDOWS) { cb(); return; }
    waiting.push(cb);
    if (waiting.length > 1) { return; }
    var done = function (list) {
      WINDOWS = list;
      var q = waiting;
      waiting = [];
      for (var i = 0; i < q.length; i++) { q[i](); }
    };
    try {
      /* one request for the calendar. The theme manager (assets/ui/pt-seasonal.js)
         reads the same file; it now waits on this promise instead of fetching it
         again, so a page load asks for season-windows.json once. */
      var req = fetch(WINDOWS_URL, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (doc) { window.PT_SEASON_WINDOWS = doc; return doc; })
        .catch(function () { return null; });
      window.PT_SEASON_WINDOWS_PROMISE = req;
      req.then(function (doc) { done(parseWindows(doc)); });
    } catch (e) { done([]); }
  }

  function inWindow(n, from, to) {
    return from <= to ? (n >= from && n <= to) : (n >= from || n <= to);
  }

  function occasionFor(d) {
    var n = (d.getMonth() + 1) * 100 + d.getDate();
    for (var i = 0; WINDOWS && i < WINDOWS.length; i++) {
      if (inWindow(n, WINDOWS[i].from, WINDOWS[i].to)) { return WINDOWS[i].id; }
    }
    return '';
  }

  function saved() {
    try {
      var v = localStorage.getItem(KEY);
      return VALID[v] ? v : 'auto';
    } catch (e) { return 'auto'; }
  }

  function fromUrl() {
    try {
      var v = new URLSearchParams(window.location.search).get('season');
      return VALID[v] ? v : '';
    } catch (e) { return ''; }
  }

  function resolve() {
    var pref = fromUrl() || saved();
    if (pref === 'off') { return ''; }
    if (pref === 'auto') { return occasionFor(new Date()); }
    return pref;
  }

  /* the season that is on by the calendar, whatever the switch says — the chip
     needs it to know whether to stay on screen after being switched off */
  function calendarOccasion() {
    return occasionFor(new Date());
  }

  /* ---------- stylesheet, in case a page was missed ---------- */
  function ensureCss() {
    if (document.querySelector('link[href*="pt-season.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS_HREF;
    document.head.appendChild(l);
  }

  /* ---------- the layers ---------- */
  function make(tag, cls) {
    var el = document.createElement(tag);
    if (cls) { el.className = cls; }
    return el;
  }

  function flakeCount() {
    if (reduced) { return 0; }
    return lowEnd ? 6 : 14;
  }

  function buildSnow(root) {
    root.appendChild(make('div', 'pts-tint'));
    root.appendChild(make('div', 'pts-grain'));

    ['far', 'mid', 'near'].forEach(function (depth) {
      root.appendChild(make('div', 'pts-drift pts-drift--' + depth));
    });

    var n = flakeCount();
    for (var i = 0; i < n; i++) {
      var f = make('i', 'pts-flake');
      var size = 3 + Math.random() * 7;
      f.style.setProperty('--x', (Math.random() * 100).toFixed(2) + '%');
      f.style.setProperty('--s', size.toFixed(1) + 'px');
      f.style.setProperty('--o', (0.35 + Math.random() * 0.5).toFixed(2));
      f.style.setProperty('--t', (11 + Math.random() * 13).toFixed(1) + 's');
      f.style.setProperty('--d', (-Math.random() * 20).toFixed(1) + 's');
      f.style.setProperty('--sway', ((Math.random() * 2 - 1) * 9).toFixed(1) + 'vw');
      if (i < 4) { f.className = 'pts-flake is-arm'; }
      root.appendChild(f);
    }
  }

  /* the scene behind each hero and the lights across its top: both are real
     elements, because the home hero already owns its two pseudo-elements */
  /* the scene paints on two hosts only: the home hero and the sign-in card.
     On a quiz picker, a shop hero or a profile header it read as another page's
     art dropped behind the content, so it is not mounted there at all. */
  var ART_HOSTS = '.home-hero-carousel, #authScreen';
  var LIGHT_HOSTS = '.home-hero-carousel, .shop-hero, #selectionScreen, .pt-hero, .pt-top, .shop-topbar, .lb-top, .msg-bar';

  function heroLayers(occasion) {
    var hosts = document.querySelectorAll(ART_HOSTS + ', ' + LIGHT_HOSTS);
    Array.prototype.forEach.call(hosts, function (host) {
      /* the two are decided separately: a host can take the lights and never
         the scene. Testing the combined list for both is what put a scene
         behind the quiz picker and the leaderboard bars. */
      var wantsArt = host.matches(ART_HOSTS);
      var wantsLights = occasion === 'christmas' && host.matches(LIGHT_HOSTS);
      var art = host.querySelector(':scope > .pts-hero-art');
      var lights = host.querySelector(':scope > .pts-hero-lights');

      if (!occasion || !wantsArt) {
        if (art) { art.parentNode.removeChild(art); }
      } else if (!art) {
        art = document.createElement('div');
        art.className = 'pts-hero-art';
        art.setAttribute('aria-hidden', 'true');
        host.insertBefore(art, host.firstChild);
      }

      if (!wantsLights) {
        if (lights) { lights.parentNode.removeChild(lights); }
      } else if (!lights) {
        lights = document.createElement('div');
        lights.className = 'pts-hero-lights';
        lights.setAttribute('aria-hidden', 'true');
        host.appendChild(lights);
      }
    });
  }

  /* the ornament that hangs off the hero band and the sign-in screen */
  function baubles(on) {
    var hosts = document.querySelectorAll('.home-hero-carousel, .shop-hero, #authScreen');
    Array.prototype.forEach.call(hosts, function (host) {
      var b = host.querySelector(':scope > .pts-bauble');
      if (!on) {
        if (b) { b.parentNode.removeChild(b); }
        return;
      }
      if (b) { return; }
      var el = document.createElement('span');
      el.className = 'pts-bauble';
      el.setAttribute('aria-hidden', 'true');
      host.appendChild(el);
    });
  }

  /* one ornament per page, on the primary panel: a child of the column that
     holds the panel, because the panel itself clips its own overflow */
  var CORNER_HOSTS = '.pt-main, .lb-content, .msg-shell';

  function corners(on) {
    Array.prototype.forEach.call(document.querySelectorAll(CORNER_HOSTS), function (host) {
      var c = host.querySelector(':scope > .pts-corner');
      if (!on) {
        if (c) { c.parentNode.removeChild(c); }
        return;
      }
      if (c) { return; }
      var el = document.createElement('span');
      el.className = 'pts-corner';
      el.setAttribute('aria-hidden', 'true');
      host.appendChild(el);
    });
  }

  function ribbon() {
    if (document.querySelector('.pts-ribbon')) { return; }
    var r = make('div', 'pts-ribbon');
    r.setAttribute('aria-hidden', 'true');
    document.body.appendChild(r);
  }

  function chip(occasion) {
    var b = document.getElementById('pt-season-toggle');
    if (!occasion) {
      if (b) { b.parentNode.removeChild(b); }
      return;
    }
    if (b) { return; }
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'pt-season-toggle';
    b.setAttribute('aria-label', 'Christmas atmosphere');
    b.setAttribute('title', 'Christmas atmosphere');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 2v20M4.2 6.5l15.6 9M4.2 17.5l15.6-9"/>' +
      '<path d="M9.4 4.2 12 6.8l2.6-2.6M9.4 19.8 12 17.2l2.6 2.6"/>' +
      '</svg>';
    b.addEventListener('click', function () { set(isOn() ? 'off' : 'auto'); });
    document.body.appendChild(b);
  }

  function isOn() {
    return !!document.documentElement.getAttribute('data-occasion');
  }

  function paint(occasion) {
    if (occasion) {
      document.documentElement.setAttribute('data-occasion', occasion);
    } else {
      document.documentElement.removeAttribute('data-occasion');
    }

    var old = document.getElementById('pt-season');
    if (old) { old.parentNode.removeChild(old); }

    if (occasion && document.body) {
      var root = document.createElement('div');
      root.id = 'pt-season';
      root.setAttribute('aria-hidden', 'true');
      buildSnow(root);
      document.body.appendChild(root);
      ribbon();
    }

    heroLayers(occasion);
    baubles(occasion === 'christmas' || occasion === 'newyear');
    corners(occasion === 'christmas' || occasion === 'newyear');

    var chipOccasion = occasion || calendarOccasion();
    chip(chipOccasion);

    var b = document.getElementById('pt-season-toggle');
    if (b) {
      b.setAttribute('aria-pressed', occasion ? 'true' : 'false');
      b.setAttribute('aria-label', occasion ? 'Turn the Christmas atmosphere off' : 'Turn the Christmas atmosphere on');
    }
  }

  /* The calendar theme (assets/ui/pt-seasonal.js, loaded by theme-engine.js)
     paints the page background and scrim from the season windows, and it has
     its own read of this switch. Nothing it draws may outlive the switch, so
     every change here asks it to resolve again: 'off' has to give the normal
     site back, not just the snow. Guarded because not every page carries it. */
  function syncCalendar() {
    var cal = window.PTCalendar;
    if (cal && typeof cal.refresh === 'function') {
      try { cal.refresh(); } catch (e) {}
    }
  }

  function set(pref) {
    var v = VALID[pref] ? pref : 'auto';
    try { localStorage.setItem(KEY, v); } catch (e) {}
    withWindows(function () {
      paint(v === 'off' ? '' : (v === 'auto' ? calendarOccasion() : v));
      syncCalendar();
    });
  }

  /* ---------- boot ---------- */
  ensureCss();

  function onReady() {
    withWindows(function () { paint(resolve()); });
    /* pause every animation while the tab is in the background */
    document.addEventListener('visibilitychange', function () {
      var root = document.getElementById('pt-season');
      if (!root) { return; }
      if (document.hidden) { root.classList.add('is-paused'); }
      else { root.classList.remove('is-paused'); }
    });
    /* the calendar can turn over while a tab stays open */
    var now = new Date();
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1, 0);
    window.setTimeout(function () {
      withWindows(function () { if (saved() === 'auto') { paint(calendarOccasion()); } });
    }, Math.min(midnight - now, 2147483000));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady, { once: true });
  } else {
    onReady();
  }

  /* another tab changed the switch */
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { withWindows(function () { paint(resolve()); syncCalendar(); }); }
  });

  window.PTSeason = {
    occasion: function () { return document.documentElement.getAttribute('data-occasion') || ''; },
    saved: saved,
    windows: function () { return WINDOWS ? WINDOWS.slice() : null; },
    set: set,
    toggle: function () { set(isOn() ? 'off' : 'auto'); }
  };
})();
