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
   ========================================================================== */
(function () {
  'use strict';

  var X = window.PTChristmas;
  if (!X) { return; }

  var DISMISS_KEY = 'pt_xm_dismissed_v1';
  var ticker = null;

  function dismissed() {
    try { return JSON.parse(localStorage.getItem(DISMISS_KEY) || '{}'); } catch (e) { return {}; }
  }
  function dismiss(id, end) {
    var d = dismissed();
    d[id] = end;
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

  var mod = {
    mount: function (ctx) { this.draw(ctx); },
    update: function (ctx) { this.draw(ctx); },
    unmount: function () {
      if (ticker) { clearInterval(ticker); ticker = null; }
    },

    draw: function (ctx) {
      if (ticker) { clearInterval(ticker); ticker = null; }
      ctx.el.innerHTML = '';

      var now = ctx.state ? ctx.state.now : Date.now();
      var found = pick(ctx.config, now);
      var ev = found.live || found.next;
      if (!ev) { return; }

      /* a dismissed event stays dismissed until it ends */
      var id = ev.id || label(ev, 'en');
      var end = ms(ev.end);
      var d = dismissed();
      if (d[id] && now < d[id]) { return; }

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
        box.parentNode && box.parentNode.removeChild(box);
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
            line += (lang === 'en' ? ' · season ' : ' · الموسم: ') + days(seasonLeft, lang);
          }
        }
        when.textContent = line;
      }
      paintWhen();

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
