/* ==========================================================================
   Plot Twist — one notification bell + side drawer for every page with a
   site header.

   Load it once per page, next to the stylesheet:
     <link rel="stylesheet" href="assets/ui/pt-notif.css">
     <script src="assets/ui/pt-notif.js" defer></script>

   It does not keep notifications anywhere. It reads the same rows the site
   already writes, `user_notifications/<user>`, and the same `read` flag
   notifications.html and shop.html count unread with, so a notification read
   in the drawer, on the bell and on notifications.html is one record.

   Two ways a bell gets here:
     * the page already links a bell to notifications.html — that link stays
       exactly where and how it is, and only its click is intercepted, so a
       page without JavaScript still gets to notifications.html;
     * the page has no bell — one is added to the header's own tools area.
   shop.html already carries its own copy of this drawer (it was the reference);
   that copy is left alone, and this file steps aside when it finds it.
   ========================================================================== */
(function () {
  'use strict';

  if (window.__ptnbReady) { return; }
  window.__ptnbReady = true;

  var RTDB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var MAX_ROWS = 6;
  var REFRESH_MS = 20000;
  var notificationScriptSrc = document.currentScript && document.currentScript.src;
  var notificationCssHref = notificationScriptSrc
    ? new URL('pt-notif.css', notificationScriptSrc).href
    : new URL('/Quizes/assets/ui/pt-notif.css', window.location.origin).href;
  var notificationCssReady = false;
  var notificationCssPending = false;

  function ensureNotificationStyles() {
    if (notificationCssReady) { return true; }
    var links = Array.prototype.slice.call(document.querySelectorAll('link[rel~="stylesheet"]'));
    var existing = links.find(function (link) { return link.href === notificationCssHref; });
    if (existing && existing.sheet) { notificationCssReady = true; return true; }
    if (notificationCssPending) { return false; }
    notificationCssPending = true;
    var link = existing || document.createElement('link');
    link.rel = 'stylesheet';
    link.href = notificationCssHref;
    function finish() {
      if (notificationCssReady) { return; }
      notificationCssReady = true;
      boot();
    }
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
    if (!existing) {
      var head = document.head || document.documentElement;
      if (head) { head.appendChild(link); }
    }
    setTimeout(finish, 3000);
    return false;
  }

  /* header → where the bell belongs inside it. First match wins; a page with
     none of these has no site header and gets nothing. */
  var HEADERS = [
    ['#sideMenu', '.menu-tools'],
    ['.ptb-bar', '.ptb-bar-end'],
    ['.shop-topbar', '.shop-topbar .top-wallet'],
    ['.navbar', '.nav-right'],
    ['.la-hdr', '.la-hdr__end'],
    ['.ud-top', '.ud-top-end'],
    ['.as-top', '.as-top-end'],
    ['.cs-top', '.cs-top__side--end'],
    ['.ma-top', '.ma-tools'],
    ['.msg-bar', '.msg-bar-tools'],
    ['#cmBar', '#cmBar .cm-tools'],
    ['.sp-top', '.sp-top'],
    ['.qb-bar', '.qb-bar'],
    ['.lb-top', '.lb-top'],
    ['.lb-nav', '.lb-nav'],
    ['.wm-top', '.wm-hud'],
    ['.db-hud', '.db-hud-end'],
    ['.pt-topbar', '.pt-topbar'],
    ['.pt-nav', '.pt-nav'],
    ['.ptb-nav', '.ptb-nav']
  ];

  var BELL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/> <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>';
  var CLOSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/> <path d="m6 6 12 12"/></svg>';
  var ICO_BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/> <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>';
  var ICO_TICKET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/> <path d="M13 5v2"/> <path d="M13 17v2"/> <path d="M13 11v2"/></svg>';

  var TXT = {
    ar: { title: 'الإشعارات', all: 'كل الإشعارات', empty: 'مفيش إشعارات جديدة.', sys: 'إشعار', now: 'الآن', close: 'إغلاق', open: 'الإشعارات' },
    en: { title: 'Notifications', all: 'All notifications', empty: 'No new notifications.', sys: 'Notice', now: 'now', close: 'Close', open: 'Notifications' }
  };

  var lang = 'ar';
  var rows = [];
  var unread = 0;
  var lastFetch = 0;
  var drawer = null;
  var scrim = null;
  var body = null;
  var bells = [];
  var lastFocus = null;

  function t(key) { return (TXT[lang] || TXT.ar)[key]; }
  function savedLang() { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; }
  function user() {
    var u = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
    if (!u || u === 'زائر' || u === 'unknown' || u === 'guest') { return ''; }
    return u;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* the shop drawer has always shown notification text without emoji (they were
     drawn as tofu in Cairo); keep that so the same row reads the same everywhere */
  function clean(v) {
    return String(v == null ? '' : v).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '').trim();
  }
  function relTime(ms) {
    var d = Date.now() - Number(ms || 0);
    if (!ms || d < 60000) { return t('now'); }
    var one = function (n, unit) { return lang === 'en' ? n + ' ' + unit + ' ago' : 'قبل ' + n + ' ' + unit; };
    if (d < 3600000) { var m = Math.floor(d / 60000); return one(m, lang === 'en' ? 'min' : (m === 1 ? 'دقيقة' : 'دقائق')); }
    if (d < 86400000) { var h = Math.floor(d / 3600000); return one(h, lang === 'en' ? 'h' : (h === 1 ? 'ساعة' : 'ساعات')); }
    var dd = Math.floor(d / 86400000);
    return one(dd, lang === 'en' ? 'd' : (dd === 1 ? 'يوم' : 'أيام'));
  }

  /* ---------- data: the rows the site already writes ---------- */
  function fetchRows() {
    var u = user();
    if (!u) { rows = []; unread = 0; paint(); return Promise.resolve(); }
    lastFetch = Date.now();
    return fetch(RTDB + '/user_notifications/' + encodeURIComponent(u) + '.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) {
        var list = [];
        Object.keys(v || {}).forEach(function (id) {
          var n = v[id] || {};
          list.push({ id: id, title: n.title || '', message: n.message || '', type: n.type || 'info', time: Number(n.time) || 0, read: !!n.read });
        });
        list.sort(function (a, b) { return b.time - a.time; });
        rows = list;
        unread = list.filter(function (n) { return !n.read; }).length;
        paint();
      })
      .catch(function () { paint(); });
  }

  function paint() {
    bells.forEach(function (b) {
      var dot = b.querySelector('.ptnb-dot');
      if (!dot) { return; }
      dot.hidden = unread === 0;
      dot.textContent = unread > 9 ? '9+' : String(unread);
      b.setAttribute('aria-label', unread ? t('open') + ' (' + unread + ')' : t('open'));
    });
    if (!body) { return; }
    var list = rows.slice(0, MAX_ROWS);
    if (!list.length) {
      body.innerHTML = '<p class="ptnb-empty">' + esc(t('empty')) + '</p>';
      return;
    }
    body.innerHTML = list.map(function (n) {
      var warn = n.type === 'warning' || n.type === 'error';
      return '<div class="ptnb-row">' +
        '<span class="ptnb-ico">' + (warn ? ICO_BELL : ICO_TICKET) + '</span>' +
        '<div class="ptnb-txt">' +
          '<span class="ptnb-t">' + esc(clean(n.title) || t('sys')) + '</span>' +
          (clean(n.message) ? '<span class="ptnb-b">' + esc(clean(n.message)) + '</span>' : '') +
          '<span class="ptnb-when">' + esc(relTime(n.time)) + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- the drawer ---------- */
  function buildDrawer() {
    if (drawer) { return drawer; }
    scrim = document.createElement('div');
    scrim.className = 'ptnb-scrim';
    scrim.addEventListener('click', close);

    drawer = document.createElement('aside');
    drawer.className = 'ptnb-drawer';
    drawer.id = 'ptnbDrawer';
    var pageDir = document.documentElement.getAttribute('dir');
    if (pageDir !== 'rtl' && pageDir !== 'ltr') {
      pageDir = window.getComputedStyle(document.documentElement).direction;
    }
    drawer.setAttribute('dir', pageDir === 'rtl' ? 'rtl' : 'ltr');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('aria-label', t('title'));
    drawer.innerHTML =
      '<div class="ptnb-head">' +
        '<h2 class="ptnb-title">' + esc(t('title')) + '</h2>' +
        '<button class="ptnb-close" type="button" aria-label="' + esc(t('close')) + '">' + CLOSE_SVG + '</button>' +
      '</div>' +
      '<div class="ptnb-body"></div>' +
      '<div class="ptnb-foot"><a class="ptnb-all" href="notifications.html">' + esc(t('all')) + '</a></div>';
    body = drawer.querySelector('.ptnb-body');
    drawer.querySelector('.ptnb-close').addEventListener('click', close);

    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    return drawer;
  }

  function open() {
    if (!drawer) { buildDrawer(); }
    lastFocus = document.activeElement;
    scrim.classList.add('is-on');
    drawer.classList.add('is-on');
    drawer.setAttribute('aria-hidden', 'false');
    bells.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    paint();
    /* a click is the one moment the list has to be current */
    if (Date.now() - lastFetch > REFRESH_MS) { fetchRows(); }
    var closer = drawer.querySelector('.ptnb-close');
    if (closer) { closer.focus({ preventScroll: true }); }
  }

  function close() {
    if (!drawer) { return; }
    scrim.classList.remove('is-on');
    drawer.classList.remove('is-on');
    drawer.setAttribute('aria-hidden', 'true');
    bells.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (lastFocus && lastFocus.focus) { lastFocus.focus({ preventScroll: true }); }
    lastFocus = null;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-on')) { close(); }
  });

  /* ---------- the bell ---------- */
  function wire(el, injected, withLabel) {
    if (el.__ptnb) { return el; }
    el.__ptnb = true;
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    if (injected) {
      if (el.tagName === 'A') {
        el.setAttribute('href', 'notifications.html');
        el.innerHTML = BELL_SVG + (withLabel ? '<span class="ptnb-label">' + esc(t('open')) + '</span>' : '') + '<span class="ptnb-dot" hidden>0</span>';
      } else {
        el.setAttribute('type', 'button');
        el.setAttribute('aria-label', t('open'));
        el.innerHTML = BELL_SVG + '<span class="ptnb-dot" hidden>0</span>';
      }
    } else {
      /* the page's own bell link: keep its markup, add the badge, take the click */
      el.classList.add('ptnb-bell');
      if (!el.querySelector('.ptnb-dot')) {
        var dot = document.createElement('span');
        dot.className = 'ptnb-dot';
        dot.hidden = true;
        dot.textContent = '0';
        el.appendChild(dot);
      }
    }
    el.addEventListener('click', function (e) {
      /* a modified click is a request for the real page, not the drawer */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) { return; }
      e.preventDefault();
      open();
    });
    bells.push(el);
    return el;
  }

  function headerOf() {
    for (var i = 0; i < HEADERS.length; i++) {
      var header = document.querySelector(HEADERS[i][0]);
      if (!header) { continue; }
      var rect = header.getBoundingClientRect();
      var style = getComputedStyle(header);
      if (style.display === 'none' || style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0 ||
          rect.right <= 0 || rect.bottom <= 0 || rect.left >= innerWidth || rect.top >= innerHeight) { continue; }
      return { header: header, host: header.querySelector(HEADERS[i][1]) || header };
    }
    return null;
  }

  function parseColor(value) {
    var match = String(value || '').match(/rgba?\(([^)]+)\)/i);
    if (!match) { return null; }
    var parts = match[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
    if (parts.length < 3 || parts.slice(0, 3).some(function (v) { return !isFinite(v); })) { return null; }
    if (parts[0] <= 100 && parts[1] <= 100 && parts[2] <= 100 &&
        (parts[0] > 1 || parts[1] > 1 || parts[2] > 1) && String(match[1]).indexOf('%') >= 0) {
      parts[0] *= 2.55; parts[1] *= 2.55; parts[2] *= 2.55;
    }
    var alpha = parts.length > 3 ? parts[3] : 1;
    if (alpha > 1) { alpha /= 100; }
    return [parts[0], parts[1], parts[2], Math.max(0, Math.min(1, alpha))];
  }

  function paintOver(top, bottom) {
    var a = top[3];
    return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a)];
  }

  function effectiveBackground(el) {
    var layers = [];
    for (var node = el; node && node.nodeType === 1; node = node.parentElement) {
      var color = parseColor(getComputedStyle(node).backgroundColor);
      if (color && color[3] > 0) { layers.push(color); }
      if (node === document.documentElement) { break; }
    }
    var background = [255, 255, 255];
    for (var i = layers.length - 1; i >= 0; i--) { background = paintOver(layers[i], background); }
    return background;
  }

  function relativeLuminance(color) {
    function linear(c) {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * linear(color[0]) + 0.7152 * linear(color[1]) + 0.0722 * linear(color[2]);
  }

  function contrastRatio(a, b) {
    var la = relativeLuminance(a), lb = relativeLuminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  /* Inherit the host's foreground by default. Correct only this bell when the
     host's own foreground/background pair is too low contrast. */
  function ensureBellContrast(button, host) {
    if (!button || !host) { return null; }
    if (!button.__ptnbColorCaptured) {
      button.__ptnbOriginalColor = button.style.color || '';
      button.__ptnbColorCaptured = true;
    } else if (button.__ptnbContrastAdjusted) {
      button.style.color = button.__ptnbOriginalColor;
      button.__ptnbContrastAdjusted = false;
    }
    var background = effectiveBackground(host);
    var foreground = parseColor(getComputedStyle(button).color);
    if (!foreground) { return null; }
    var ratio = contrastRatio(foreground, background);
    if (ratio < 2) {
      var light = [242, 243, 248], dark = [27, 23, 48];
      var useLight = contrastRatio(light, background) >= contrastRatio(dark, background);
      button.style.color = useLight ? '#f2f3f8' : '#1b1730';
      button.__ptnbContrastAdjusted = true;
      foreground = parseColor(getComputedStyle(button).color);
      ratio = contrastRatio(foreground, background);
    }
    return { ratio: ratio, background: background, foreground: foreground };
  }

  var bellContrastObserver = null;
  function watchBellContrast(found) {
    if (!window.MutationObserver || bellContrastObserver || !found) { return; }
    bellContrastObserver = new MutationObserver(function () {
      var current = headerOf();
      if (!current) { return; }
      bells.forEach(function (button) { ensureBellContrast(button, current.host || current.header); });
    });
    [document.documentElement, document.body, found.header, found.host].forEach(function (node) {
      if (node) { bellContrastObserver.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] }); }
    });
  }

  function place() {
    var found = headerOf();
    if (!found) { return; }
    var host = found.host || found.header;

    /* Keep the page's own bell when it lives in the actual visible tools row. */
    var existing = host.querySelector('a[href$="notifications.html"]') ||
      host.querySelector('[data-i18n-aria="tools.bell"]') ||
      host.querySelector('button[aria-label="الإشعارات"]') ||
      host.querySelector('button[aria-label="Notifications"]');
    if (existing) {
      wire(existing, false);
      ensureBellContrast(existing, host);
    } else if (!host.querySelector('.ptnb-btn')) {
      var navStyle = found.header.classList.contains('pt-nav');
      var btn = document.createElement(navStyle ? 'a' : 'button');
      btn.className = 'ptnb-btn' + (navStyle ? ' ptnb-btn--nav' : '');
      wire(btn, true, navStyle);
      host.appendChild(btn);
      ensureBellContrast(btn, host);
    }
    watchBellContrast(found);
  }

  function relabel() {
    lang = savedLang();
    if (drawer) {
      drawer.setAttribute('aria-label', t('title'));
      var h = drawer.querySelector('.ptnb-title');
      if (h) { h.textContent = t('title'); }
      var a = drawer.querySelector('.ptnb-all');
      if (a) { a.textContent = t('all'); }
      var c = drawer.querySelector('.ptnb-close');
      if (c) { c.setAttribute('aria-label', t('close')); }
      paint();
    }
    bells.forEach(function (b) {
      if (b.classList.contains('ptnb-btn') && b.tagName === 'BUTTON') { b.setAttribute('aria-label', t('open')); }
      var l = b.querySelector('.ptnb-label');
      if (l) { l.textContent = t('open'); }
    });
  }

  function boot() {
    if (document.getElementById('notifDrawer') || document.getElementById('ptnbDrawer')) {
      /* the page brings its own drawer already (shop.html); nothing to add */
      return;
    }
    if (!document.body) { return; }
    if (!ensureNotificationStyles()) { return; }
    lang = savedLang();
    buildDrawer();
    place();
    paint();
    fetchRows();

    /* headers that are rendered by a page script (the community bar is one)
       replace their children after we place the bell; put it back once. */
    var found = headerOf();
    if (found && window.MutationObserver) {
      var pending = false;
      var mo = new MutationObserver(function () {
        if (pending) { return; }
        pending = true;
        setTimeout(function () {
          pending = false;
          if (!document.body.contains(found.header)) { mo.disconnect(); return; }
          var alive = bells.some(function (b) { return document.body.contains(b); });
          if (!alive) {
            bells = bells.filter(function (b) { return document.body.contains(b); });
            place();
            paint();
          }
        }, 60);
      });
      mo.observe(found.header, { childList: true, subtree: true });
    }
  }

  document.addEventListener('pt:lang', relabel);
  window.addEventListener('storage', function (e) {
    if (e.key === 'lang' || e.key === 'loggedInUser') { relabel(); fetchRows(); }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* a small handle for the page itself and for anyone checking it by hand */
  window.PTNotif = {
    open: open,
    close: close,
    refresh: fetchRows,
    count: function () { return unread; },
    rows: function () { return rows.slice(); }
  };
})();
