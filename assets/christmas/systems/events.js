/* ==========================================================================
   Christmas World · system "events"
   --------------------------------------------------------------------------
   The live-events face of the season, and the reference module for every
   system that comes after it. It reads the event schedule out of the config,
   shows the event that is running now (or the next one, when it is close),
   counts down to the end of it, and disappears the moment the season or the
   system is switched off.

   Module contract, in full:

     window.PTChristmas.register('events', {
       mount(ctx)    // build the UI inside ctx.el
       update(ctx)   // the season state changed; redraw from ctx.state
       unmount()     // remove listeners and timers; the engine removes ctx.el
     })

   ctx gives you: el (your own empty element), state (active, phase, now,
   systems, preview), config (the whole merged config), now, preview and
   lang() which returns 'ar' or 'en'. Nothing else on the page is yours.

   ---- the bar, and why it reserves its own room --------------------------
   This strip is the one thing the season puts over every page, so it is the
   one thing that must never hide a page. Three rules, all of them here and
   nowhere else:

     1. it is docked to the bottom edge of the viewport and the document gets
        the room back as padding on <body>, measured from the bar itself, so
        the last row of any page - a logout button, an XP row, the next
        button in a quiz - ends above the bar instead of under it;
     2. it sits under everything that owns the bottom of the screen: the
        phone tab bar (1200), the side menu (2000) and every dialog (99999+)
        paint over it, so a modal is never covered by a banner;
     3. it follows the page language, including a language switch made after
        it was drawn, and it publishes --xm-bar-h / --xm-bar-bottom so other
        fixed furniture can stand above it instead of under it.
   ========================================================================== */
(function () {
  'use strict';

  var X = window.PTChristmas;
  if (!X) { return; }

  var DISMISS_KEY = 'pt_xm_dismissed_v1';
  var WEEK = 7 * 86400000;
  var ticker = null;
  var watcher = null;
  var bodyWatch = null;
  var onResize = null;
  var sizeWatch = null;
  var basePad = null;      /* the page's own body padding, before we touch it */

  function dismissed() {
    try { return JSON.parse(localStorage.getItem(DISMISS_KEY) || '{}'); } catch (e) { return {}; }
  }
  function dismiss(id, end) {
    var d = dismissed();
    /* an event without a readable end is dismissed for a week rather than for
       NaN, which JSON turns into null and which would bring it straight back */
    d[id] = isFinite(end) ? end : Date.now() + WEEK;
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify(d)); } catch (e) {}
  }

  function ms(v) { var n = typeof v === 'number' ? v : Date.parse(v); return isFinite(n) ? n : NaN; }

  /* the event running now, else the next one that has not started */
  function pick(cfg, now) {
    var live = null, next = null;
    (cfg.events || []).forEach(function (ev) {
      if (!ev || ev.enabled === false) { return; }
      var s = ms(ev.start), e = ms(ev.end);
      if (!isFinite(s) || !isFinite(e)) { return; }
      if (now >= s && now <= e) {
        if (!live || s > ms(live.start)) { live = ev; }
      } else if (s > now) {
        if (!next || s < ms(next.start)) { next = ev; }
      }
    });
    return { live: live, next: next };
  }

  function span(millis, lang) {
    var m = Math.max(0, Math.round(millis / 60000));
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    if (lang === 'en') {
      if (d) { return d + 'd ' + h + 'h'; }
      if (h) { return h + 'h ' + mi + 'm'; }
      return mi + 'm';
    }
    if (d) { return d + ' يوم و' + h + ' ساعة'; }
    if (h) { return h + ' ساعة و' + mi + ' دقيقة'; }
    return mi + ' دقيقة';
  }

  function days(millis, lang) {
    var d = Math.max(0, Math.round(millis / 86400000));
    if (lang === 'en') { return d + (d === 1 ? ' day' : ' days'); }
    return d + ' يوم';
  }

  function label(ev, lang) {
    var ar = ev.ar || ev.en || ev.id;
    var en = ev.en || ev.ar || ev.id;
    return lang === 'en' ? en : ar;
  }

  /* ---------- the room the bar takes ----------
     Measured, never guessed: the bar's own height, plus whatever fixed
     furniture already owns the bottom edge (the phone tab bar), plus a small
     gap. The document gets the same amount back as padding so no page has to
     know this bar exists. */
  function tabBarHeight() {
    var tab = document.querySelector('.mobile-tabbar');
    if (!tab) { return 0; }
    var cs;
    try { cs = getComputedStyle(tab); } catch (e) { return 0; }
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position !== 'fixed') { return 0; }
    var r = tab.getBoundingClientRect();
    if (!r.height || r.bottom < window.innerHeight - 4) { return 0; }
    return Math.round(r.height);
  }

  function reserve(box) {
    var root = document.documentElement;
    if (!document.body) { return; }
    var h = box ? Math.round(box.getBoundingClientRect().height) : 0;
    var bottom = tabBarHeight();
    root.style.setProperty('--xm-bar-h', h + 'px');
    root.style.setProperty('--xm-bar-bottom', bottom + 'px');
    if (!h) { release(); return; }
    root.setAttribute('data-xm-bar', 'on');
    if (basePad === null) {
      basePad = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    }
    /* the bar is fixed, so it never pushes anything by itself: the document
       ends above it because the document is told how tall it is */
    document.body.style.paddingBottom = (basePad + h + bottom + 8) + 'px';
  }

  function release() {
    var root = document.documentElement;
    root.removeAttribute('data-xm-bar');
    root.style.removeProperty('--xm-bar-h');
    root.style.removeProperty('--xm-bar-bottom');
    if (document.body && basePad !== null) {
      document.body.style.paddingBottom = basePad ? basePad + 'px' : '';
    }
  }

  var mod = {
    mount: function (ctx) {
      this.ctx = ctx;
      this.draw(ctx);
      if (!onResize) {
        onResize = function () { if (mod.ctx) { mod.draw(mod.ctx); } };
        window.addEventListener('resize', onResize);
        window.addEventListener('orientationchange', onResize);
      }
      /* the page language can change after this was drawn (the site's own
         toggle only rewrites <html lang/dir> and the data-ar/data-en nodes),
         so the bar watches that attribute and redraws itself in the new
         language instead of staying in the one it was built in */
      /* the phone tab bar can appear after this mounts (the sign-in card hides
         it, entering the site shows it again), so the height the bar stands on
         is measured again whenever the body's own classes change */
      if (!bodyWatch && window.MutationObserver) {
        bodyWatch = new MutationObserver(function () {
          if (mod.ctx) { mod.draw(mod.ctx); }
        });
        bodyWatch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
      if (!watcher && window.MutationObserver) {
        watcher = new MutationObserver(function () {
          if (mod.ctx) { mod.draw(mod.ctx); }
        });
        watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
      }
    },
    update: function (ctx) { this.ctx = ctx; this.draw(ctx); },
    unmount: function () {
      if (ticker) { clearInterval(ticker); ticker = null; }
      if (watcher) { watcher.disconnect(); watcher = null; }
      if (bodyWatch) { bodyWatch.disconnect(); bodyWatch = null; }
      if (sizeWatch) { sizeWatch.disconnect(); sizeWatch = null; }
      if (onResize) {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onResize);
        onResize = null;
      }
      release();
      this.ctx = null;
    },

    draw: function (ctx) {
      if (ticker) { clearInterval(ticker); ticker = null; }
      this.ctx = ctx;
      ctx.el.innerHTML = '';

      var now = ctx.state ? ctx.state.now : Date.now();
      var found = pick(ctx.config, now);
      var ev = found.live || found.next;
      if (!ev) { release(); return; }

      /* a dismissed event stays dismissed until it ends */
      var id = ev.id || label(ev, 'en');
      var end = ms(ev.end);
      var d = dismissed();
      if (d[id] && now < d[id]) { release(); return; }

      var isLive = !!found.live;
      var lang = ctx.lang();

      var box = document.createElement('aside');
      box.className = 'xm-event' + (isLive ? ' is-live' : '');
      box.setAttribute('role', 'status');

      var dot = document.createElement('span');
      dot.className = 'xm-event-dot';
      dot.setAttribute('aria-hidden', 'true');

      var txt = document.createElement('div');
      txt.className = 'xm-event-txt';

      var name = document.createElement('span');
      name.className = 'xm-event-name';
      name.textContent = label(ev, lang);

      var when = document.createElement('span');
      when.className = 'xm-event-when';

      txt.appendChild(name);
      txt.appendChild(when);

      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'xm-event-x';
      close.setAttribute('aria-label', lang === 'en' ? 'Dismiss' : 'إغلاق');
      close.innerHTML = '&times;';
      close.addEventListener('click', function () {
        dismiss(id, end);
        if (box.parentNode) { box.parentNode.removeChild(box); }
        release();
      });

      box.appendChild(dot);
      box.appendChild(txt);
      box.appendChild(close);
      ctx.el.appendChild(box);

      /* What the countdown is counting has to be on screen: the number is the
         event, not the season, and the season's own end sits beside it so
         nobody reads fourteen hours as the whole thing. */
      var seasonEnd = ms(ctx.config && ctx.config.season && ctx.config.season.end);

      function paintWhen() {
        var t = Date.now();
        if (ctx.preview) { t = now; }
        var left = (isLive ? ms(ev.end) : ms(ev.start)) - t;
        var head = isLive
          ? (lang === 'en' ? 'event ends in ' : 'باقي على نهاية الحدث: ')
          : (lang === 'en' ? 'event starts in ' : 'باقي على بداية الحدث: ');
        var line = left > 0 ? head + span(left, lang)
          : (lang === 'en' ? 'event is live now' : 'الحدث شغال دلوقتي');
        if (isFinite(seasonEnd)) {
          var seasonLeft = seasonEnd - t;
          if (seasonLeft > 0) {
            /* the Christmas World has its own window (config.js) and the season pass
               runs a different one, so both can be on screen at once. This bar counts
               the Christmas World's days and says so. */
            line += (lang === 'en' ? ' · Christmas World: ' : ' · عالم الكريسماس: ') + days(seasonLeft, lang);
          }
        }
        when.textContent = line;
      }
      paintWhen();
      reserve(box);
      /* The height published above is what every other fixed thing on the
         bottom edge stands on, and the bar's own height can change after it is
         drawn: the countdown gains an hour ("59m" becomes "1h 0m"), a long
         event name wraps, the language changes the wording. Measured once, the
         number went stale and the things standing on it - the season switch,
         the install bar - drifted into the bar. So the bar is measured again
         whenever its own size changes, not only when the page is resized. */
      if (sizeWatch) { sizeWatch.disconnect(); }
      if (window.ResizeObserver) {
        sizeWatch = new ResizeObserver(function () {
          if (box.isConnected) { reserve(box); }
        });
        sizeWatch.observe(box);
      }

      /* one cheap timer, once a minute, and never in a frozen preview */
      if (!ctx.preview) {
        ticker = setInterval(function () {
          if (document.hidden) { return; }
          paintWhen();
        }, 60000);
      }
    }
  };

  X.register('events', mod);
})();
