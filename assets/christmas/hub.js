/* ==========================================================================
   Boss Rush — Christmas World · hub page script (xmas/index.html)
   --------------------------------------------------------------------------
   The page has no list of its own. Everything it shows — the nine games, the
   event schedule, the seven regions, every system the season ships — is read
   from the shipped config, and every state it shows is the state the engine is
   already acting on:

     PTChristmas.config()  the merged, date-resolved config the engine runs
     PTChristmas.state()   { active, phase, now, systems, start, end }

   That is the whole point of the page: while the season is closed it is a
   finished preview of what is coming, and when the season opens the same cards
   become links and the same rows turn green, with no second edit here. The one
   thing it must never do is pretend: a game is a link only when that game is
   actually running, and a row says "شغّال" only when the engine says so.

   If the engine is missing (a page loaded from a broken deploy) the same
   picture is computed here from the raw config with the engine's own rules, so
   the page degrades to a static, correct schedule instead of to nothing.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('xmHub');
  if (!root) { return; }

  var DAY = 86400000;
  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var GROUPS = [
    { id: 'foundation', ar: 'الأساس', en: 'Foundation' },
    { id: 'gameplay', ar: 'اللعب', en: 'Gameplay' },
    { id: 'progression', ar: 'التقدم', en: 'Progression' },
    { id: 'social', ar: 'الاجتماعي', en: 'Social' },
    { id: 'immersion', ar: 'الانغماس', en: 'Immersion' },
    { id: 'liveops', ar: 'الأحداث الحية', en: 'Live operations' }
  ];

  var offMs = 0;      /* the season's own offset, so a date lands on its day */
  var ticker = null;

  /* ------------------------------- helpers -------------------------------- */
  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'ar'; }
  function L(ar, en) { return lang() === 'en' ? en : ar; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) { var n = typeof v === 'number' ? v : Date.parse(v); return isFinite(n) ? n : NaN; }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function clamp0(v) { return v < 0 ? 0 : v; }

  function seasonOffset(iso) {
    var m = /([+-])(\d{2}):(\d{2})$/.exec(String(iso || ''));
    if (!m) { return 0; }
    return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60000;
  }

  function parts(t) {
    var d = new Date(t + offMs);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
  }

  function day(t) {
    var p = parts(t);
    return p.d + ' ' + (lang() === 'en' ? MONTHS_EN[p.m] : MONTHS_AR[p.m]);
  }

  /* One date when the window is a single day, a range when it is not.
     A range is written with Arabic words rather than a dash on purpose: two
     bare numbers either side of a neutral dash get re-ordered by the bidi
     algorithm in an RTL row, so "1 – 6 ديسمبر" used to read as "6 – 1".
     "من 1 لـ 6 ديسمبر" has no such ambiguity. */
  function span(s, e) {
    if (!isFinite(s)) { return L('الموعد لسه ما اتحددش', 'Date not set yet'); }
    if (!isFinite(e) || (parts(s).d === parts(e).d && parts(s).m === parts(e).m)) { return day(s); }
    if (lang() === 'en') { return day(s) + ' – ' + day(e); }
    var a = parts(s), b = parts(e);
    if (a.m === b.m) { return 'من ' + a.d + ' لـ ' + b.d + ' ' + MONTHS_AR[b.m]; }
    return 'من ' + day(s) + ' لـ ' + day(e);
  }

  /* ------------------------------- the data ------------------------------- */
  function rawConfig() {
    return window.CHRISTMAS_CONFIG || null;
  }

  /* The engine's own rules, repeated only for the case where the engine is not
     on the page. Kept in step with resolveEvents()/compute() in christmas.js. */
  function resolveLocal(cfg) {
    var start = num(cfg.season && cfg.season.start);
    var end = num(cfg.season && cfg.season.end);
    var p = /^(\d{4})-(\d{2})-(\d{2})T/.exec(String((cfg.season || {}).start || ''));
    var off = seasonOffset((cfg.season || {}).start);
    var offStr = (off < 0 ? '-' : '+') + String(Math.floor(Math.abs(off) / 3600000)).padStart(2, '0') + ':' +
      String(Math.round(Math.abs(off) % 3600000 / 60000)).padStart(2, '0');

    function calendarDay(md, hour) {
      if (!p) { return NaN; }
      var mm = +md.slice(0, 2), dd = +md.slice(3, 5), year = +p[1];
      if (mm * 100 + dd < (+p[2]) * 100 + (+p[3])) { year += 1; }
      var hh = hour ? (hour < 10 ? '0' + hour : '' + hour) : '00';
      return Date.parse(year + '-' + md + 'T' + hh + ':00:00' + offStr);
    }

    (cfg.events || []).forEach(function (ev) {
      var a = ev.anchor;
      if (!a || (isFinite(num(ev.start)) && isFinite(num(ev.end)))) { return; }
      var s = NaN, e = NaN;
      if (a.rel) { s = start + a.rel[0] * DAY; e = start + a.rel[1] * DAY; }
      else if (a.relEnd) { s = end - a.relEnd[0] * DAY; e = end - a.relEnd[1] * DAY; }
      else if (a.md) {
        s = calendarDay(a.md, a.hour || 0);
        if (isFinite(s)) { e = a.exact ? s + (a.span || 1) * 3600000 : s + (a.span || 1) * DAY - 1000; }
      }
      if (isFinite(s) && isFinite(e)) {
        ev.start = new Date(s).toISOString();
        ev.end = new Date(e).toISOString();
      }
    });
    return cfg;
  }

  function stateLocal(cfg, now) {
    var start = num(cfg.season && cfg.season.start);
    var end = num(cfg.season && cfg.season.end);
    var inside = isFinite(start) && isFinite(end) && now >= start && now <= end;
    var active = !!cfg.enabled && (cfg.force === 'on' || (cfg.force === 'auto' && inside));
    var phase = (!cfg.enabled || cfg.force === 'off') ? 'off'
      : inside ? 'live' : (isFinite(start) && now < start ? 'pre' : 'post');
    var systems = {};
    Object.keys(cfg.systems || {}).forEach(function (id) {
      systems[id] = active && !!cfg.systems[id].enabled;
    });
    return { active: active, phase: phase, now: now, systems: systems, start: start, end: end, preview: false };
  }

  function read() {
    var engine = window.PTChristmas;
    var cfg = null, st = null;
    if (engine && typeof engine.config === 'function') {
      try { cfg = engine.config(); } catch (e) { cfg = null; }
    }
    if (engine && typeof engine.state === 'function') {
      try { st = engine.state(); } catch (e) { st = null; }
    }
    if (!cfg) {
      var raw = rawConfig();
      if (!raw) { return null; }
      cfg = resolveLocal(clone(raw));
    }
    if (!st) { st = stateLocal(cfg, Date.now()); }
    return { cfg: cfg, st: st };
  }

  /* ------------------------------- rendering ------------------------------ */
  /* ------------------------------- the window ----------------------------- */
  /* The season's window is defined in one place for the whole site:
     assets/data/season-windows.json. This page reads it instead of repeating
     the dates, and it keeps no copy of its own. If the file cannot be read the
     page falls back to the window the engine is already running, which is the
     same definition a moment later - never a second list of dates. */
  var WINDOWS_URL = '../assets/data/season-windows.json';
  var windows = null;      /* { start, end } in ms, once the file has been read */
  var askedForWindows = false;

  function pad2(v) { return v < 10 ? '0' + v : '' + v; }

  function offsetString() {
    var abs = Math.abs(offMs);
    return (offMs < 0 ? '-' : '+') + pad2(Math.floor(abs / 3600000)) + ':' + pad2(Math.round(abs % 3600000 / 60000));
  }

  function yearOf(t) { return new Date(t + offMs).getUTCFullYear(); }

  /* An entry carries either 'MM-DD' (a window that repeats every year) or a
     full date. An MM-DD is anchored on the season the engine is running, and
     an end month before the start month belongs to the following year - that
     is what makes 12-01 to 01-07 one window instead of two. */
  function stamp(v, year, startStamp) {
    if (v == null || v === '') { return NaN; }
    var str = String(v).trim();
    var md = /^(\d{1,2})-(\d{1,2})$/.exec(str);
    if (!md) { return Date.parse(str); }
    var m = +md[1], d = +md[2], y = year;
    if (isFinite(startStamp) && m < (new Date(startStamp + offMs).getUTCMonth() + 1)) { y += 1; }
    return Date.parse(y + '-' + pad2(m) + '-' + pad2(d) + 'T00:00:00' + offsetString());
  }

  function christmasEntry(data) {
    var entry = null, list = null;
    if (Array.isArray(data)) { list = data; }
    else if (data && typeof data === 'object') {
      if (Array.isArray(data.windows)) { list = data.windows; }
      else if (Array.isArray(data.seasons)) { list = data.seasons; }
      if (data.christmas && typeof data.christmas === 'object') { entry = data.christmas; }
    }
    if (!entry && list) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i] || {};
        if (/christmas/i.test(String(it.id || it.key || it.name || ''))) { entry = it; break; }
      }
    }
    return entry;
  }

  function readWindows(data, anchor) {
    var e = christmasEntry(data);
    if (!e) { return null; }
    var y = isFinite(anchor) ? yearOf(anchor) : yearOf(Date.now());
    var s = stamp(e.start != null ? e.start : e.from, y, NaN);
    var t = stamp(e.end != null ? e.end : e.to, y, s);
    if (!isFinite(s) || !isFinite(t)) { return null; }
    return { start: s, end: t };
  }

  function loadWindows(anchor) {
    if (askedForWindows || !window.fetch) { return; }
    askedForWindows = true;
    fetch(WINDOWS_URL, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) { return; }
        var w = readWindows(data, anchor);
        if (w) { windows = w; render(); }
      })
      .catch(function () { /* the engine's own window stays in use */ });
  }

  function seasonWindow(st, cfg) {
    if (windows && isFinite(windows.start) && isFinite(windows.end)) { return windows; }
    return { start: num(cfg.season && cfg.season.start), end: num(cfg.season && cfg.season.end) };
  }

  function phaseChip(st) {
    if (st.phase === 'live') { return { cls: 'is-live', ar: 'الموسم شغّال', en: 'Season is running' }; }
    if (st.phase === 'pre') { return { cls: 'is-pre', ar: 'قبل الموسم', en: 'Before the season' }; }
    if (st.phase === 'post') { return { cls: 'is-post', ar: 'الموسم خلص', en: 'Season is over' }; }
    return { cls: 'is-off', ar: 'الموسم بيتجهز', en: 'Season in preparation' };
  }

  function statusLine(st) {
    if (st.phase === 'live') {
      return L('الموسم شغّال دلوقتي. كل اللي متاح معلّم بالأخضر، والباقي بيتفتح في موعده.',
        'The season is running. Everything open is marked in green; the rest opens on its date.');
    }
    if (st.phase === 'pre') {
      return L('الموسم لسه ما فتحش. المواعيد اللي تحت هي مواعيد الفتح، وكل حاجة بتشتغل في نفس اللحظة.',
        'The season has not opened yet. The dates below are the opening schedule, and everything switches on together.');
    }
    if (st.phase === 'post') {
      return L('الموسم خلص. الصفحة بتفضل مرجع لكل اللي كان فيه.',
        'The season is over. This page stays as the record of it.');
    }
    return L('الموسم بيتجهز دلوقتي. الألعاب والأنظمة كلها مكتوبة ومظبوطة، وبتشتغل لوحدها أول ما الموسم يتفتح.',
      'The season is being prepared. Every game and system is built and wired; they switch on by themselves when the season opens.');
  }

  /* A countdown only where it means something: to the close while the season
     runs, to the opening once the season is armed. A season that is off the
     calendar but not switched on gets no counter - a clock ticking down to the
     end of something that never opened reads as a bug. */
  function countdownTarget(st, w) {
    if (st.active && isFinite(w.end)) { return { t: w.end, ar: 'الموسم بيقفل بعد', en: 'Season closes in' }; }
    if (st.phase === 'pre' && isFinite(w.start) && st.now < w.start) {
      return { t: w.start, ar: 'الموسم بيفتح بعد', en: 'Season opens in' };
    }
    return null;
  }

  function cdCell(id, ar, en) {
    return '<div class="xmh-cd-cell"><span class="xmh-cd-n" id="' + id + '">--</span>' +
      '<span class="xmh-cd-u">' + esc(L(ar, en)) + '</span></div>';
  }

  function paintClock(target) {
    var d = document.getElementById('xmhCdD');
    if (!d || !target) { return; }
    var left = Math.max(0, target.t - Date.now());
    var dd = Math.floor(left / DAY);
    var hh = Math.floor(left % DAY / 3600000);
    var mi = Math.floor(left % 3600000 / 60000);
    var ss = Math.floor(left % 60000 / 1000);
    var set = function (id, v) { var el = document.getElementById(id); if (el) { el.textContent = v < 10 ? '0' + v : String(v); } };
    set('xmhCdD', dd); set('xmhCdH', hh); set('xmhCdM', mi); set('xmhCdS', ss);
  }

  function hero(st, cfg) {
    var chip = phaseChip(st);
    var w = seasonWindow(st, cfg);
    var target = countdownTarget(st, w);
    var windowText = isFinite(w.start) && isFinite(w.end)
      ? L('من ' + day(w.start) + ' لـ ' + day(w.end), day(w.start) + ' → ' + day(w.end))
      : L('الميعاد لسه ما اتحددش', 'Dates not set yet');

    var cd;
    if (target) {
      cd = '<div class="xmh-cd-wrap">' +
        '<p class="xmh-cd-label">' + esc(L(target.ar, target.en)) + '</p>' +
        '<div class="xmh-cd" role="timer" aria-label="' + esc(L(target.ar, target.en)) + '">' +
        cdCell('xmhCdD', 'يوم', 'days') +
        cdCell('xmhCdH', 'ساعة', 'hours') +
        cdCell('xmhCdM', 'دقيقة', 'min') +
        cdCell('xmhCdS', 'ثانية', 'sec') +
        '</div>' +
        '<p class="xmh-cd-note">' + esc(L('آخر يوم في الموسم: ', 'Last day of the season: ') + day(w.end)) + '</p>' +
        '</div>';
    } else if (st.phase === 'off' || st.phase === 'pre') {
      cd = '<div class="xmh-cd-wrap">' +
        '<p class="xmh-cd-label">' + esc(L('بيتجهز', 'In preparation')) + '</p>' +
        '<div class="xmh-cd-ready">' + esc(windowText) + '</div>' +
        '<p class="xmh-cd-note">' + esc(L('العداد بيبدأ أول ما الموسم يتفتح.',
          'The counter starts the moment the season opens.')) + '</p>' +
        '</div>';
    } else {
      cd = '<div class="xmh-cd-wrap">' +
        '<p class="xmh-cd-label">' + esc(L('الموسم خلص', 'The season is over')) + '</p>' +
        '<div class="xmh-cd-ready">' + esc(windowText) + '</div>' +
        '</div>';
    }

    return '<section class="xmh-hero"><div class="xmh-hero-grid">' +
      '<div>' +
      '<p class="xmh-eyebrow">' + esc(L('تحديث الموسم', 'Season update')) + '</p>' +
      '<h1 class="xmh-h1">' + esc(L('عالم الكريسماس', 'Christmas World')) + '</h1>' +
      '<p class="xmh-lead">' + esc(L(
        'كل حاجة عن تحديث الكريسماس في صفحة واحدة: الألعاب التسعة، جدول الأحداث بمواعيده، المناطق السبع، وكل نظام في الموسم وحالته.',
        'The whole Christmas update in one page: the nine games, the event schedule with its dates, the seven regions, and every system in the season with its state.')) + '</p>' +
      '<div class="xmh-meta">' +
      '<span class="xmh-chip ' + chip.cls + '"><i class="xmh-dot"></i>' + esc(L(chip.ar, chip.en)) + '</span>' +
      /* the dates already sit in the countdown card, so they are only repeated
         here when that card is a counter and no date is printed in it */
      (target ? '<span class="xmh-chip is-quiet">' + esc(windowText) + '</span>' : '') +
      '</div>' +
      '<p class="xmh-lead" style="margin:12px 0 0">' + esc(statusLine(st)) + '</p>' +
      '</div>' + cd +
      '</div></section>';
  }

  function stats(cfg, games, events, regions, systems) {
    var running = systems.filter(function (s) { return s.running; }).length;
    var cells = [
      { n: games.length, ar: 'ألعاب', en: 'Games' },
      { n: events.length, ar: 'أحداث في الجدول', en: 'Events scheduled' },
      { n: regions.length, ar: 'مناطق', en: 'Regions' },
      { n: systems.length, ar: 'نظام في الموسم', en: 'Season systems' }
    ];
    var html = '<div class="xmh-stats">' + cells.map(function (c) {
      return '<div class="xmh-stat"><span class="xmh-stat-n">' + c.n + '</span>' +
        '<span class="xmh-stat-l">' + esc(L(c.ar, c.en)) + '</span></div>';
    }).join('') + '</div>';
    if (running) {
      html += '<p class="xmh-foot">' + esc(L(
        'شغّال دلوقتي: ' + running + ' من ' + systems.length + ' نظام.',
        'Running right now: ' + running + ' of ' + systems.length + ' systems.')) + '</p>';
    }
    return html;
  }

  function gamesSection(games) {
    var cards = games.map(function (g, i) {
      var n = String(i + 1).padStart(2, '0');
      var open = !!g.running;
      var pill = open
        ? '<span class="xmh-chip is-live"><i class="xmh-dot"></i>' + esc(L('العب', 'Play')) + '</span>'
        : '<span class="xmh-chip is-quiet">' + esc(L('بيتفتح مع الموسم', 'Opens with the season')) + '</span>';
      var body =
        '<div class="xmh-game-top"><span class="xmh-num">' + n + '</span>' +
        '<h3 class="xmh-game-name">' + esc(L(g.ar, g.en)) + '</h3></div>' +
        '<p class="xmh-game-note">' + esc(L(g.note || '', g.note || '')) + '</p>' +
        '<div class="xmh-game-foot">' + pill + '</div>';

      if (open && g.page) {
        /* the hub sits in xmas/, so a page the config names as xmas/games/x.html
           is one step away; anything else is resolved from the site root */
        var href = g.page.indexOf('xmas/') === 0 ? g.page.slice(5) : '../' + g.page;
        return '<a class="xmh-game is-open" href="' + esc(href) + '">' + body + '</a>';
      }
      return '<div class="xmh-game is-shut" aria-disabled="true">' + body + '</div>';
    }).join('');

    return '<section class="xmh-sec">' +
      '<div class="xmh-sec-head"><div><h2>' + esc(L('الألعاب التسعة', 'The nine games')) + '</h2>' +
      '<p class="xmh-sec-sub">' + esc(L(
        'كل لعبة صفحة لوحدها، بنقاط ونتيجة. الكارت بيفتح لما اللعبة تشتغل.',
        'Each game is a page of its own, with points and a score. A card opens when its game runs.')) + '</p></div>' +
      '</div>' +
      '<div class="xmh-games">' + cards + '</div></section>';
  }

  function eventsSection(events, st) {
    var rows = events.map(function (ev) {
      var s = num(ev.start), e = num(ev.end);
      var running = !!ev.enabled && isFinite(s) && isFinite(e) && st.now >= s && st.now <= e;
      var past = isFinite(e) && st.now > e;
      var cls = running ? 'is-now' : (past ? 'is-past' : '');
      var pill;
      if (running) { pill = '<span class="xmh-chip is-live"><i class="xmh-dot"></i>' + esc(L('شغّال دلوقتي', 'Running now')) + '</span>'; }
      else if (!ev.enabled) { pill = '<span class="xmh-chip is-quiet">' + esc(L('مجدول', 'Scheduled')) + '</span>'; }
      else if (past) { pill = '<span class="xmh-chip is-quiet">' + esc(L('خلص', 'Finished')) + '</span>'; }
      else { pill = '<span class="xmh-chip is-gold">' + esc(L('جاي', 'Upcoming')) + '</span>'; }

      return '<div class="xmh-ev ' + cls + '">' +
        '<span class="xmh-ev-date">' + esc(span(s, e)) + '</span>' +
        '<span class="xmh-ev-dot" aria-hidden="true"></span>' +
        '<span class="xmh-ev-name">' + esc(L(ev.ar, ev.en)) + '</span>' +
        pill + '</div>';
    }).join('');

    return '<section class="xmh-sec">' +
      '<div class="xmh-sec-head"><div><h2>' + esc(L('جدول الموسم', 'Season schedule')) + '</h2>' +
      '<p class="xmh-sec-sub">' + esc(L(
        'كل حدث بموعده. المواعيد بتتحسب من نافذة الموسم، فمفيش تاريخين بيتخالفوا.',
        'Every event with its date. The dates are derived from the season window, so no two of them can disagree.')) + '</p></div>' +
      '</div>' +
      '<div class="xmh-tl">' + rows + '</div></section>';
  }

  function regionsSection(regions, st) {
    var cells = regions.map(function (r) {
      var at = num(r.unlockAt);
      var open = !!r.enabled && isFinite(at) && st.now >= at;
      return '<div class="xmh-region ' + (open ? 'is-open' : '') + '">' +
        '<span class="xmh-region-name">' + esc(L(r.ar, r.en)) + '</span>' +
        '<span class="xmh-region-date">' + esc(isFinite(at) ? (open ? L('مفتوحة', 'Open') : L('بتفتح ', 'Opens ') + day(at)) : '—') + '</span>' +
        '</div>';
    }).join('');

    return '<section class="xmh-sec">' +
      '<div class="xmh-sec-head"><div><h2>' + esc(L('المناطق', 'Regions')) + '</h2>' +
      '<p class="xmh-sec-sub">' + esc(L('سبع مناطق، كل واحدة بتفتح في تاريخها.', 'Seven regions, each one opening on its date.')) + '</p></div>' +
      '</div>' +
      '<div class="xmh-regions">' + cells + '</div></section>';
  }

  function sysState(s) {
    if (s.running) { return { cls: 'is-running', ar: 'شغّال', en: 'Running' }; }
    if (s.enabled) { return { cls: 'is-armed', ar: 'مفعّل — بيشتغل مع الموسم', en: 'On — runs with the season' }; }
    if (s.status === 'live') { return { cls: 'is-ready', ar: 'جاهز للتفعيل', en: 'Ready to switch on' }; }
    return { cls: 'is-building', ar: 'قيد البناء', en: 'In build' };
  }

  function systemsSection(systems) {
    var groups = GROUPS.map(function (g) {
      var list = systems.filter(function (s) { return s.group === g.id; });
      if (!list.length) { return ''; }
      var rows = list.map(function (s) {
        var stt = sysState(s);
        return '<div class="xmh-sysrow">' +
          '<div><span class="xmh-sys-name">' + esc(L(s.ar, s.en)) + '</span>' +
          (s.note ? '<p class="xmh-sys-note">' + esc(s.note) + '</p>' : '') + '</div>' +
          '<span class="xmh-state ' + stt.cls + '"><i></i>' + esc(L(stt.ar, stt.en)) + '</span>' +
          '</div>';
      }).join('');
      return '<div class="xmh-grp"><p class="xmh-grp-h">' + esc(L(g.ar, g.en)) + '</p>' + rows + '</div>';
    }).join('');

    return '<section class="xmh-sec">' +
      '<div class="xmh-sec-head"><div><h2>' + esc(L('أنظمة الموسم', 'Season systems')) + '</h2>' +
      '<p class="xmh-sec-sub">' + esc(L(
        'كل نظام مستقل بمفتاحه، وبيشتغل لوحده. الحالة اللي جنبه هي حالته الحقيقية دلوقتي.',
        'Every system is independent behind its own switch. The state beside it is its real state right now.')) + '</p></div>' +
      '</div>' +
      '<div class="xmh-sysgroups">' + groups + '</div></section>';
  }

  function render() {
    var data = read();
    if (!data) {
      root.innerHTML = '<section class="xmh-sec"><h2>' +
        esc(L('إعدادات الموسم مش موجودة', 'The season config is not on this page')) + '</h2>' +
        '<p class="xmh-sec-sub">' + esc(L('اتأكد إن assets/christmas/config.js متحمّل.', 'Check that assets/christmas/config.js loads.')) + '</p></section>';
      return;
    }

    var cfg = data.cfg, st = data.st;
    offMs = seasonOffset((cfg.season || {}).start);
    loadWindows(st.start);

    var systems = Object.keys(cfg.systems || {}).map(function (id) {
      var s = cfg.systems[id] || {};
      return {
        id: id, ar: s.ar || id, en: s.en || id, note: s.note || '',
        group: s.group || '', order: s.order || 99, status: s.status || 'planned',
        page: s.page || '', enabled: !!s.enabled, running: !!st.systems[id]
      };
    }).sort(function (a, b) { return (a.order - b.order) || a.id.localeCompare(b.id); });

    var games = systems.filter(function (s) { return /^xmas\/games\//.test(s.page); });

    var events = (cfg.events || []).map(function (ev) {
      return { id: ev.id, ar: ev.ar || ev.id, en: ev.en || ev.id, enabled: !!ev.enabled, start: ev.start, end: ev.end };
    }).sort(function (a, b) { return (num(a.start) || 0) - (num(b.start) || 0); });

    var regions = (cfg.regions || []).slice().sort(function (a, b) {
      return (num(a.unlockAt) || 0) - (num(b.unlockAt) || 0);
    });

    root.innerHTML = hero(st, cfg) +
      stats(cfg, games, events, regions, systems) +
      gamesSection(games) +
      eventsSection(events, st) +
      regionsSection(regions, st) +
      systemsSection(systems) +
      '<p class="xmh-foot">' + esc(L(
        'الصفحة دي بتقرا إعدادات الموسم من الموقع نفسه، فحالة كل حاجة هنا بتتغير لوحدها لما تتفتح.',
        'This page reads the season config the site ships, so everything here changes by itself when the season opens.')) + '</p>';

    var target = countdownTarget(st, seasonWindow(st, cfg));
    if (ticker) { clearInterval(ticker); ticker = null; }
    if (target && !st.preview) {
      paintClock(target);
      ticker = setInterval(function () { paintClock(target); }, 1000);
    } else if (target) {
      paintClock(target);
    }
  }

  /* ------------------------------- wiring --------------------------------- */
  render();

  if (window.PTChristmas && typeof window.PTChristmas.on === 'function') {
    window.PTChristmas.on(function () { render(); });
  }
  document.addEventListener('pt-lang-change', function () { render(); });
  window.addEventListener('pagehide', function () { if (ticker) { clearInterval(ticker); ticker = null; } });
})();
