/* ==========================================================================
   Boss Rush — Christmas World: the finale and the legacy
   --------------------------------------------------------------------------
   System id: christmas-archive

   The part people forget: a season has to end cleanly. This system owns the
   two ends of that.

   BEFORE THE END (phase live) it shows the countdown to the close and the six
   things that happen when it closes, so nobody is surprised by the world
   going quiet.

   AFTER THE END (phase post) it becomes the season archive: the player's own
   record, the season's standings when another system has handed them over,
   the winners when the control center has published them, the past seasons,
   and one line telling the player the site is back to its base theme with
   nothing lost.

   It writes nothing to Firebase and pays nothing itself: the closing badge is
   a claim through window.PTChristmas.reward(), exactly like every other
   reward. Standings are read, never invented; if no snapshot has arrived the
   panel says so instead of showing a table of zeroes.
   ========================================================================== */
(function () {
  'use strict';

  var ID = 'christmas-archive';
  var KEY = 'xm_archive_v1';
  var BASE = '';
  try {
    var me = document.currentScript;
    if (me && me.src) { BASE = me.src.replace(/[^/]*$/, ''); }
  } catch (e) {}
  var CSS = BASE + 'christmas-archive.css';

  var SEASON = {
    id: 'xmas-2026',
    ar: 'كريسماس ٢٠٢٦',
    en: 'Christmas 2026',
    start: '2026-12-01T00:00:00+02:00',
    end: '2027-01-06T23:59:00+02:00'
  };

  var T = {
    liveTitle: ['الموسم بيمشي، وبعدين بيقفل', 'The season runs, then it closes'],
    archiveTitle: ['أرشيف الموسم', 'Season archive'],
    sub: ['كل حاجة اتعملت في الموسم محفوظة هنا.', 'Everything done in the season is kept here.'],
    close: ['على ختام الموسم', 'Until the season closes'],
    steps: [
      ['حدث ختامي على بوابة القطب الشمالي.', 'A closing event at the North Pole gate.'],
      ['إعلان الفائزين وترتيب الفرق.', 'The winners and the team standings are announced.'],
      ['توزيع مكافآت الموسم على اللي استحقها.', 'Season rewards are paid to whoever earned them.'],
      ['إحصائيات كل لاعب بتتسجل في الأرشيف.', 'Every player\'s stats are written into the archive.'],
      ['المقتنيات والإنجازات بتفضل معاك.', 'Collectibles and achievements stay with you.'],
      ['المؤثرات الموسمية بتتشال، والموقع بيرجع لثيمه الأساسي من غير ما يضيع أي بيانات.',
       'The seasonal effects come off and the site returns to its base theme with no data lost.']
    ],
    yourRecord: ['سجلك في الموسم', 'Your season record'],
    visits: ['زيارات', 'Visits'],
    surprises: ['مفاجآت خلصتها', 'Surprises finished'],
    eventsSeen: ['أحداث حضرتها', 'Events attended'],
    objects: ['حاجات لمستها', 'Objects touched'],
    memories: ['ذكريات', 'Memories'],
    standings: ['ترتيب الفرق', 'Team standings'],
    noStandings: ['الترتيب بيتنشر مع إعلان الفائزين من لوحة التحكم. لسه مجاش.',
                  'Standings are published with the winners from the control center. They have not arrived yet.'],
    winners: ['الفائزون', 'Winners'],
    team: ['الفريق', 'Team'],
    points: ['نقاط', 'Points'],
    player: ['اللاعب', 'Player'],
    score: ['نتيجة', 'Score'],
    past: ['مواسم فاتت', 'Past seasons'],
    noPast: ['ده أول موسم متسجل.', 'This is the first recorded season.'],
    badge: ['استلم شارة الختام', 'Claim the closing badge'],
    badgeDone: ['الشارة اتسلمت', 'Badge claimed'],
    badgePending: ['الشارة بتتحقق على السيرفر.', 'The badge is being verified on the trusted side.'],
    baseTheme: ['الموقع رجع لثيمه الأساسي. الموسم موجود هنا بس، وكل اللي جمعته معاك.',
                'The site is back to its base theme. The season lives here now, and everything you collected is still yours.'],
    dormant: ['الأرشيف بيتفتح بعد ختام الموسم.', 'The archive opens after the season closes.'],
    note: ['الأرقام دي من سجلك على الجهاز. الإحصائيات الرسمية بتتكتب من السيرفر وقت الختام.',
           'These numbers come from this browser. Official stats are written on the trusted side at closing.'],
    mem: {
      visit: ['أول زيارة للموسم', 'First visit of the season'],
      object: ['لمست حاجة في القرية', 'Touched something in the village'],
      surprise: ['خلصت مفاجأة', 'Finished a surprise'],
      event: ['حضرت حدث', 'Attended an event'],
      claim: ['استلمت مكافأة', 'Claimed a reward']
    }
  };

  function t(key, lang) {
    var v = T[key];
    if (!v) { return key; }
    if (typeof v === 'string') { return v; }
    return (lang === 'ar' ? v[0] : v[1]) || v[0];
  }

  /* ---------- the record ---------- */
  function blank() {
    return { visits: 0, objects: 0, surprises: 0, events: 0, claims: 0, memories: [], first: null, last: null };
  }

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      var seasons = o.seasons && typeof o.seasons === 'object' ? o.seasons : {};
      var cur = seasons[SEASON.id];
      if (!cur || typeof cur !== 'object') { cur = blank(); }
      ['visits', 'objects', 'surprises', 'events', 'claims'].forEach(function (k) {
        if (typeof cur[k] !== 'number') { cur[k] = 0; }
      });
      if (!Array.isArray(cur.memories)) { cur.memories = []; }
      seasons[SEASON.id] = cur;
      return { seasons: seasons, snapshots: o.snapshots && typeof o.snapshots === 'object' ? o.snapshots : {} };
    } catch (e) {
      var s = {}; s[SEASON.id] = blank();
      return { seasons: s, snapshots: {} };
    }
  }

  var DB = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {}
  }

  function record(kind, payload) {
    var cur = DB.seasons[SEASON.id] || blank();
    var nowIso = new Date().toISOString();
    if (kind === 'visit') {
      cur.visits += 1;
      if (!cur.first) { cur.first = nowIso; }
    } else if (kind === 'object') { cur.objects += 1; }
    else if (kind === 'surprise') { cur.surprises += 1; }
    else if (kind === 'event') { cur.events += 1; }
    else if (kind === 'claim') { cur.claims += 1; }
    cur.last = nowIso;
    if (T.mem[kind] && cur.memories.length < 24) {
      var label = T.mem[kind];
      cur.memories.push({ kind: kind, ar: label[0], en: label[1], at: nowIso, detail: payload && payload.detail ? payload.detail : '' });
    }
    DB.seasons[SEASON.id] = cur;
    save();
  }

  function snapshot(data) {
    if (!data || typeof data !== 'object') { return false; }
    DB.snapshots[SEASON.id] = {
      teams: Array.isArray(data.teams) ? data.teams.slice(0, 8) : [],
      top: Array.isArray(data.top) ? data.top.slice(0, 10) : [],
      winners: data.winners && typeof data.winners === 'object' ? data.winners : null,
      at: new Date().toISOString()
    };
    save();
    return true;
  }

  /* ---------- panel ---------- */
  var R = { ctx: null, root: null, tick: 0, bound: false, msg: '' };

  /* the season window is the engine's, not this file's: the config decides when
     the season ends, and the archive follows it. The constants above are only
     the fallback for a page with no engine state. */
  function window_() {
    var st = {};
    try { st = (R.ctx && R.ctx.state) || {}; } catch (e) { st = {}; }
    var start = st.start ? new Date(st.start) : new Date(SEASON.start);
    var end = st.end ? new Date(st.end) : new Date(SEASON.end);
    if (isNaN(start.getTime())) { start = new Date(SEASON.start); }
    if (isNaN(end.getTime())) { end = new Date(SEASON.end); }
    return { start: start, end: end };
  }

  function seasonEnded() {
    var w = window_();
    return phase() === 'post' || nowMs() >= w.end.getTime();
  }

  function lang() {
    try { return R.ctx && R.ctx.lang ? R.ctx.lang() : 'ar'; } catch (e) { return 'ar'; }
  }

  function phase() {
    try { return (R.ctx.state && R.ctx.state.phase) || 'live'; } catch (e) { return 'live'; }
  }

  function nowMs() {
    try { return R.ctx && R.ctx.now ? new Date(R.ctx.now).getTime() : Date.now(); } catch (e) { return Date.now(); }
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function ensureCss() {
    if (document.querySelector('link[href*="christmas-archive.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS;
    document.head.appendChild(l);
  }

  function fmtSpan(ms) {
    if (ms <= 0) { return '0'; }
    var d = Math.floor(ms / 86400000);
    var hh = Math.floor((ms % 86400000) / 3600000);
    var mm = Math.floor((ms % 3600000) / 60000);
    if (d > 0) { return d + (lang() === 'ar' ? ' يوم ' : 'd ') + hh + (lang() === 'ar' ? ' ساعة' : 'h'); }
    if (hh > 0) { return hh + (lang() === 'ar' ? ' ساعة ' : 'h ') + mm + (lang() === 'ar' ? ' دقيقة' : 'm'); }
    return mm + (lang() === 'ar' ? ' دقيقة' : 'm');
  }

  function render() {
    if (!R.root) { return; }
    var L = lang();
    R.root.textContent = '';
    var box = h('div', 'xma');
    var post = phase() === 'post';

    box.appendChild(h('h3', 'xma-title', post ? t('archiveTitle', L) : t('liveTitle', L)));
    var win = window_();
    box.appendChild(h('p', 'xma-sub', (L === 'ar' ? SEASON.ar : SEASON.en) + ' · ' + fmtDate(win.start, L) + ' → ' + fmtDate(new Date(win.end.getTime() - 1), L)));

    if (post) { box.appendChild(archiveBody(L)); }
    else { box.appendChild(liveBody(L)); }

    var live = h('div', 'xma-sr');
    live.setAttribute('aria-live', 'polite');
    box.appendChild(live);
    R.root.appendChild(box);
  }

  function fmtDate(iso, L) {
    try { return new Date(iso).toLocaleDateString(L === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }); }
    catch (e) { return ''; }
  }

  function liveBody(L) {
    var frag = document.createDocumentFragment();
    var left = h('div', 'xma-count');
    var num = h('span', 'xma-num');
    num.setAttribute('data-xma', 'left');
    num.textContent = fmtSpan(window_().end.getTime() - nowMs());
    left.appendChild(num);
    left.appendChild(h('span', 'xma-line', t('close', L)));
    frag.appendChild(left);

    var ul = h('ul', 'xma-steps');
    T.steps.forEach(function (s) { ul.appendChild(h('li', null, L === 'ar' ? s[0] : s[1])); });
    frag.appendChild(ul);
    frag.appendChild(h('p', 'xma-note', t('note', L)));
    return frag;
  }

  function archiveBody(L) {
    var frag = document.createDocumentFragment();
    var cur = DB.seasons[SEASON.id] || blank();

    frag.appendChild(h('p', 'xma-line', t('baseTheme', L)));
    frag.appendChild(h('p', 'xma-line', t('yourRecord', L)));

    var cards = h('div', 'xma-cards');
    [['visits', cur.visits], ['surprises', cur.surprises], ['eventsSeen', cur.events], ['objects', cur.objects]].forEach(function (pair) {
      var c = h('div', 'xma-card');
      c.appendChild(h('b', null, String(pair[1])));
      c.appendChild(h('span', null, t(pair[0], L)));
      cards.appendChild(c);
    });
    frag.appendChild(cards);

    if (cur.memories.length) {
      frag.appendChild(h('p', 'xma-line', t('memories', L)));
      var ul = h('ul', 'xma-steps');
      cur.memories.slice(-6).reverse().forEach(function (m) {
        ul.appendChild(h('li', null, (L === 'ar' ? m.ar : m.en) + (m.detail ? ' · ' + m.detail : '')));
      });
      frag.appendChild(ul);
    }

    var snap = DB.snapshots[SEASON.id];
    frag.appendChild(h('p', 'xma-line', t('standings', L)));
    if (snap && snap.teams && snap.teams.length) {
      frag.appendChild(table(snap.teams, [t('team', L), t('points', L)], L));
    } else {
      frag.appendChild(h('p', 'xma-note', t('noStandings', L)));
    }

    if (snap && snap.top && snap.top.length) {
      frag.appendChild(h('p', 'xma-line', t('winners', L)));
      frag.appendChild(table(snap.top, [t('player', L), t('score', L)], L));
    }

    var ended = seasonEnded();
    var participated = cur.visits > 0 || cur.surprises > 0 || cur.events > 0;
    /* the closing badge belongs to a closed season, so it is only offered
       once the season has actually ended */
    if (ended) {
      var btn = h('button', 'xma-btn', t('badge', L));
      btn.type = 'button';
      btn.setAttribute('data-xma', 'badge');
      if (!participated) { btn.setAttribute('disabled', 'disabled'); }
      frag.appendChild(btn);
      if (R.msg) { frag.appendChild(h('p', 'xma-line', R.msg)); }
    }

    var past = Object.keys(DB.seasons).filter(function (k) { return k !== SEASON.id; });
    frag.appendChild(h('p', 'xma-line', t('past', L)));
    if (past.length) {
      var pul = h('ul', 'xma-steps');
      past.forEach(function (k) {
        var s = DB.seasons[k];
        pul.appendChild(h('li', null, k + ' · ' + (s && s.visits ? s.visits : 0) + ' ' + t('visits', L)));
      });
      frag.appendChild(pul);
    } else {
      frag.appendChild(h('p', 'xma-note', t('noPast', L)));
    }

    frag.appendChild(h('p', 'xma-note', t('note', L)));
    return frag;
  }

  function table(rows, heads, L) {
    var tbl = h('table', 'xma-table');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    heads.forEach(function (hd) { tr.appendChild(h('th', null, hd)); });
    thead.appendChild(tr);
    tbl.appendChild(thead);
    var tb = document.createElement('tbody');
    rows.forEach(function (r) {
      var row = document.createElement('tr');
      var name = r.name || r.ar || r.en || r.id || '';
      var val = (r.points != null ? r.points : (r.score != null ? r.score : ''));
      row.appendChild(h('td', null, String(name)));
      row.appendChild(h('td', null, String(val)));
      tb.appendChild(row);
    });
    tbl.appendChild(tb);
    return tbl;
  }

  function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-xma="badge"]') : null;
    if (!b) { return; }
    var cur = DB.seasons[SEASON.id] || blank();
    var claim = {
      source: 'christmas-archive',
      awardId: 'xma:' + SEASON.id + ':closing',
      seasonId: SEASON.id,
      score: cur.surprises + cur.events,
      proof: {
        visits: cur.visits,
        surprises: cur.surprises,
        events: cur.events,
        first: cur.first,
        last: cur.last
      }
    };
    var api = window.PTChristmas;
    var res = null;
    if (api && typeof api.reward === 'function') { try { res = api.reward(claim); } catch (err) { res = null; } }
    R.msg = (res && res.ok) ? t('badgeDone', lang()) : t('badgePending', lang());
    if (res && res.ok) { record('claim'); }
    render();
  }

  function bind() {
    if (R.bound || !R.root) { return; }
    R.root.addEventListener('click', onClick);
    R.bound = true;
  }

  function unbind() {
    if (!R.bound) { return; }
    if (R.root) { R.root.removeEventListener('click', onClick); }
    R.bound = false;
  }

  function tick() {
    if (!R.root) { return; }
    var el = R.root.querySelector('[data-xma="left"]');
    if (el) {
      var ms = window_().end.getTime() - nowMs();
      el.textContent = fmtSpan(ms);
      if (ms <= 0) { render(); }
    }
  }

  window.PTChristmasArchive = {
    record: function (kind, payload) { record(kind, payload); if (R.root) { render(); } },
    snapshot: snapshot,
    season: function () { var w = window_(); return { id: SEASON.id, start: w.start.toISOString(), end: w.end.toISOString() }; },
    isArchive: function () { return phase() === 'post'; },
    stats: function () { return DB.seasons[SEASON.id]; }
  };

  var api = {
    mount: function (ctx) {
      R.ctx = ctx;
      ensureCss();
      if (!ctx || !ctx.el) { return; }
      R.root = ctx.el;
      R.root.classList.add('xma-root');
      record('visit');
      render();
      bind();
      if (R.tick) { window.clearInterval(R.tick); }
      R.tick = window.setInterval(function () { if (!document.hidden) { tick(); } }, 60000);
    },
    update: function (ctx) {
      if (ctx) { R.ctx = ctx; }
      if (!R.root) { return; }
      render();
      bind();
    },
    unmount: function () {
      if (R.tick) { window.clearInterval(R.tick); R.tick = 0; }
      unbind();
      if (R.root) { R.root.textContent = ''; }
      R.root = null;
    }
  };

  function register() {
    if (window.PTChristmas && typeof window.PTChristmas.register === 'function') {
      window.PTChristmas.register(ID, api);
      return true;
    }
    return false;
  }

  if (!register()) {
    var tries = 0;
    var iv = window.setInterval(function () {
      tries += 1;
      if (register() || tries > 60) { window.clearInterval(iv); }
    }, 100);
  }
})();
