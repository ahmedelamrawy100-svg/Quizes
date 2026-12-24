/* ==========================================================================
   Boss Rush — Christmas World: interactive world objects
   --------------------------------------------------------------------------
   System id: christmas-objects
   Contract: window.PTChristmas.register(id, { mount, update, unmount }).
   Everything this file draws lives inside ctx.el (#xm-christmas-objects) and
   every style it needs is in christmas-objects.css next to it. It reads the
   site, never writes to it, and it never touches a balance.

   Ten objects, each one does something when touched:
     tree        decorate it, six ornament colours, kept between visits
     fireplace   light it, put it out
     snow globe  shake it, read the line it settles on
     bell        ring it, a chime and a carol line
     music box   play the season's tune through the radio system
     clock       the world's own clock, not the player's, plus the next event
     map         open the seven regions and their state
     snow cannon fire a burst of snow
     portal      step through to a region that is open
     notice      the latest from North Pole Radio

   Sound is never loaded or started here. When a chime or a tune is wanted it
   is asked of the radio system, which owns audio and starts muted.
   ========================================================================== */
(function () {
  'use strict';

  var ID = 'christmas-objects';
  var KEY = 'xm_objects_v1';
  /* the stylesheet sits next to this file, and this file may be served from a
     page in any folder, so the path is derived from our own script src */
  var BASE = '';
  try {
    var me = document.currentScript;
    if (me && me.src) { BASE = me.src.replace(/[^/]*$/, ''); }
  } catch (e) {}
  var CSS = BASE + 'christmas-objects.css';

  /* ---------- text ---------- */
  var T = {
    title: ['قرية الشتاء', 'Winter Village'],
    hint: ['المس أي حاجة، كلها بتعمل حاجة فعلًا.', 'Touch anything. Every object actually does something.'],
    close: ['إغلاق', 'Close'],
    tree: ['شجرة الكريسماس', 'The Christmas Tree'],
    treeLine: ['اختار زينة والمس مكان فاضي على الشجرة. المس زينة متركبة تشيلها.',
               'Pick an ornament, then tap an empty spot on the tree. Tap a placed one to take it off.'],
    treeDone: ['الشجرة اتزينت بالكامل.', 'The tree is fully decorated.'],
    treeClear: ['فضّي الشجرة', 'Clear the tree'],
    fire: ['المدفأة', 'The Fireplace'],
    fireOff: ['المدفأة مطفية. البرد داخل.', 'The fire is out. It is cold in here.'],
    fireOn: ['المدفأة ولعت. المكان دفا.', 'The fire is lit. The room is warm.'],
    fireLight: ['ولّع النار', 'Light the fire'],
    fireOut: ['اطفي النار', 'Put it out'],
    globe: ['الكرة الثلجية', 'The Snow Globe'],
    globeLine: ['رجّها وشوف المشهد.', 'Shake it and see the scene.'],
    globeShake: ['رجّ الكرة', 'Shake the globe'],
    globeScenes: [
      ['قرية صغيرة تحت الثلج، وضوء دافي في شباك واحد.', 'A small village under snow, one warm window still lit.'],
      ['رنة واقفة لوحدها على تلة، بتبص على النور.', 'A reindeer alone on a hill, watching the lights.'],
      ['ورشة مفتوحة، وشغل لسه مخلصش على الطربيزة.', 'The workshop is open, work still unfinished on the bench.'],
      ['بابا نويل ماشي في التلج، وشايل شنطة مليانة.', 'Santa walking through the snow, a full sack on his back.'],
      ['برج ساعة بيعلن نص الليل، والدنيا ساكتة.', 'A clock tower striking midnight, everything else quiet.']
    ],
    bell: ['الجرس', 'The Bell'],
    bellRing: ['اقرع الجرس', 'Ring the bell'],
    bellLines: [
      ['دقة واحدة، والقرية كلها تسمع.', 'One ring, and the whole village hears it.'],
      ['دقتين. حد بعيد بيرد.', 'Two rings. Something far away answers.'],
      ['تلات دقات. البوابة الشمالية بتفتح شوية.', 'Three rings. The north gate opens a little.'],
      ['أربع دقات. سيبها كده أحسن.', 'Four rings. Better leave it there.']
    ],
    box: ['صندوق الموسيقى', 'The Music Box'],
    boxLine: ['افتح الصندوق تسمع لحن الموسم.', 'Open the box for the season tune.'],
    boxOpen: ['افتح الصندوق', 'Open the box'],
    boxClose: ['اقفل الصندوق', 'Close the box'],
    boxNoAudio: ['الصوت محتاج تفاعل منك، والراديو هو اللي بيشغله.', 'Sound needs a tap, and the radio owns it.'],
    clock: ['الساعة القديمة', 'The Old Clock'],
    clockLine: ['الساعة دي بتوقيت العالم، مش توقيتك.', 'This clock keeps the world time, not yours.'],
    clockNext: ['الحدث الجاي', 'Next event'],
    clockNone: ['مفيش حدث قريب', 'No event close by'],
    map: ['الخريطة', 'The Map'],
    mapOpen: ['افتح الخريطة', 'Open the map'],
    mapSoon: ['لسه', 'Soon'],
    mapOpenState: ['مفتوح', 'Open'],
    mapLocked: ['مقفول', 'Locked'],
    cannon: ['مدفع الثلج', 'The Snow Cannon'],
    cannonLine: ['كل ضغطة تطلع تلج. مش أكتر.', 'Each press throws snow. Nothing more.'],
    cannonFire: ['ضرب تلج', 'Fire snow'],
    portal: ['البوابة', 'The Portal'],
    portalLine: ['بتوديك لمنطقة مفتوحة.', 'It takes you to a region that is open.'],
    portalGo: ['ادخل', 'Step through'],
    portalNowhere: ['مفيش منطقة مفتوحة لسه. الموسم لسه بيفتح.', 'No region is open yet. The season is still opening.'],
    notice: ['لوحة الإعلانات', 'The Notice Board'],
    noticeLine: ['آخر أخبار القرية.', 'The latest from the village.'],
    noticeEmpty: ['مفيش إعلانات جديدة.', 'No new notices.'],
    dormant: ['العالم قفل بعد نهاية الموسم. كل اللي جمعته محفوظ في الأرشيف.',
              'The world is closed after the season ended. Everything you collected is kept in the archive.'],
    regions: [
      ['village', 'قرية الكريسماس', 'Christmas Village'],
      ['workshop', 'ورشة سانتا', "Santa's Workshop"],
      ['forest', 'الغابة المتجمدة', 'Frozen Forest'],
      ['castle', 'قلعة الجليد', 'Ice Castle'],
      ['stable', 'إسطبل الرنة', 'Reindeer Stable'],
      ['market', 'سوق الكريسماس', 'Christmas Market'],
      ['northpole', 'القطب الشمالي', 'The North Pole']
    ],
    ornNames: ['أحمر', 'ذهبي', 'أخضر', 'أزرق', 'فضي', 'وردي']
  };

  var ORN = ['#c0392b', '#f3c777', '#1f7a54', '#2f6fb3', '#dfe8f2', '#d98bb0'];

  /* slots on the tree, in percent of the tree box */
  var SLOTS = [
    [50, 34], [40, 44], [60, 44], [32, 54], [46, 52], [54, 52], [68, 54],
    [38, 64], [50, 62], [62, 64], [44, 74], [56, 74], [50, 84]
  ];

  function t(key, lang) {
    var v = T[key];
    if (!v) { return key; }
    return (lang === 'ar' ? v[0] : v[1]) || v[0];
  }

  /* ---------- storage ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') { throw 0; }
      return {
        orn: Array.isArray(o.orn) ? o.orn.slice(0, SLOTS.length).map(function (x) { return typeof x === 'string' ? x : null; }) : [],
        fire: !!o.fire,
        shake: typeof o.shake === 'number' ? o.shake : 0,
        bell: typeof o.bell === 'number' ? o.bell : 0,
        box: !!o.box
      };
    } catch (e) {
      return { orn: [], fire: false, shake: 0, bell: 0, box: false };
    }
  }

  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  /* ---------- tiny dom helpers ---------- */
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function ensureCss() {
    if (document.querySelector('link[href*="christmas-objects.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS;
    document.head.appendChild(l);
  }

  function art(id) {
    var s = '<svg class="xmo-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">';
    if (id === 'tree') {
      s += '<path d="M24 4 12 22h7L10 34h28L29 22h7z" fill="#1f7a54"/><rect x="21" y="34" width="6" height="8" fill="#6b4a2f"/>' +
           '<circle cx="24" cy="14" r="2" fill="#f3c777"/><circle cx="18" cy="24" r="1.8" fill="#c0392b"/>' +
           '<circle cx="30" cy="24" r="1.8" fill="#dfe8f2"/><circle cx="24" cy="30" r="1.8" fill="#f3c777"/>';
    } else if (id === 'fire') {
      s += '<rect x="6" y="26" width="36" height="14" rx="3" fill="#3b2a20"/>' +
           '<path d="M24 8c6 8 10 10 10 16a10 10 0 0 1-20 0c0-6 4-8 10-16z" fill="#ff8a2b"/>' +
           '<path d="M24 18c3 4 5 5 5 8a5 5 0 0 1-10 0c0-3 2-4 5-8z" fill="#ffd98a"/>';
    } else if (id === 'globe') {
      s += '<circle cx="24" cy="22" r="14" fill="#16324a" stroke="#dfe8f2" stroke-width="1.5"/>' +
           '<path d="M12 30c6-6 18-6 24 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7"/>' +
           '<rect x="16" y="36" width="16" height="6" rx="2" fill="#f3c777"/>';
    } else if (id === 'bell') {
      s += '<path d="M24 8c7 0 11 6 11 13v8l4 4H9l4-4v-8c0-7 4-13 11-13z" fill="#f3c777"/>' +
           '<circle cx="24" cy="36" r="3.5" fill="#c9a35a"/><rect x="22" y="4" width="4" height="5" rx="2" fill="#c9a35a"/>';
    } else if (id === 'box') {
      s += '<rect x="7" y="18" width="34" height="22" rx="3" fill="#8a5a3b"/>' +
           '<rect x="7" y="26" width="34" height="3" fill="#f3c777" opacity=".7"/>' +
           '<path d="M24 18c-6-8-14-2-8 2zM24 18c6-8 14-2 8 2z" fill="#c0392b"/>';
    } else if (id === 'clock') {
      s += '<circle cx="24" cy="26" r="15" fill="#22303f" stroke="#f3c777" stroke-width="2"/>' +
           '<path d="M24 26V16M24 26l7 5" stroke="#eaf6ff" stroke-width="2" stroke-linecap="round"/>' +
           '<path d="M24 26l-6 4" stroke="#c0392b" stroke-width="2" stroke-linecap="round"/>' +
           '<rect x="19" y="4" width="10" height="6" rx="2" fill="#f3c777"/>';
    } else if (id === 'map') {
      s += '<path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5z" fill="#1b2b3a" stroke="#f3c777" stroke-width="1.5"/>' +
           '<path d="M18 7v29M30 12v29" stroke="#f3c777" stroke-width="1" opacity=".6"/>' +
           '<circle cx="24" cy="22" r="3" fill="#c0392b"/>';
    } else if (id === 'cannon') {
      s += '<path d="M10 30l22-12 5 9-22 12z" fill="#4a6b7c"/><circle cx="34" cy="20" r="6" fill="#dfe8f2"/>' +
           '<circle cx="40" cy="14" r="2" fill="#fff"/><circle cx="42" cy="22" r="1.6" fill="#fff"/>';
    } else if (id === 'portal') {
      s += '<ellipse cx="24" cy="24" rx="10" ry="18" fill="none" stroke="#f3c777" stroke-width="2.5"/>' +
           '<ellipse cx="24" cy="24" rx="5" ry="12" fill="#2f6fb3" opacity=".65"/>' +
           '<circle cx="24" cy="6" r="2" fill="#fff"/><circle cx="33" cy="34" r="1.6" fill="#fff"/>';
    } else {
      s += '<rect x="6" y="9" width="36" height="26" rx="3" fill="#6b4a2f"/>' +
           '<rect x="10" y="14" width="28" height="3" fill="#eaf6ff" opacity=".55"/>' +
           '<rect x="10" y="20" width="20" height="3" fill="#eaf6ff" opacity=".4"/>' +
           '<rect x="10" y="26" width="24" height="3" fill="#eaf6ff" opacity=".3"/>' +
           '<rect x="20" y="35" width="8" height="6" fill="#4a3520"/>';
    }
    return s + '</svg>';
  }

  var ORDER = ['tree', 'fire', 'globe', 'bell', 'box', 'clock', 'map', 'cannon', 'portal', 'notice'];

  /* three objects carry the strip; the rest are the small doors around them */
  var FEATURED = { tree: 1, fire: 1, globe: 1 };

  /* ---------- the module ---------- */
  var api = {
    mount: function (ctx) { start(ctx); },
    update: function (ctx) { refresh(ctx); },
    unmount: function () { stop(); }
  };

  var S = { ctx: null, root: null, open: null, store: null, timer: 0, picked: 0, bound: false };

  function lang() {
    try { return S.ctx && S.ctx.lang ? S.ctx.lang() : 'ar'; } catch (e) { return 'ar'; }
  }

  function phase() {
    try { return (S.ctx.state && S.ctx.state.phase) || 'live'; } catch (e) { return 'live'; }
  }

  function start(ctx) {
    S.ctx = ctx;
    S.store = load();
    ensureCss();
    if (!ctx || !ctx.el) { return; }
    S.root = ctx.el;
    S.root.classList.add('xmo-root');
    S.root.textContent = '';
    if (phase() === 'post') { renderDormant(); return; }
    renderShell();
    bind();
    tickClock();
    S.timer = window.setInterval(tickClock, 30000);
  }

  function stop() {
    if (S.timer) { window.clearInterval(S.timer); S.timer = 0; }
    unbind();
    if (S.root) { S.root.textContent = ''; }
    S.root = null; S.open = null;
  }

  function refresh(ctx) {
    if (ctx) { S.ctx = ctx; }
    if (!S.root) { return; }
    if (phase() === 'post') { unbind(); renderDormant(); return; }
    if (!S.root.querySelector('.xmo-wrap')) { renderShell(); bind(); }
    else { relabel(); }
    tickClock();
  }

  function renderDormant() {
    if (!S.root) { return; }
    S.root.textContent = '';
    var w = h('div', 'xmo-wrap');
    var d = h('div', 'xmo-dormant', t('dormant', lang()));
    w.appendChild(d);
    S.root.appendChild(w);
  }

  function renderShell() {
    var L = lang();
    S.root.textContent = '';
    var wrap = h('div', 'xmo-wrap');
    wrap.setAttribute('data-xmo', 'shell');

    var head = h('div', 'xmo-head');
    var title = h('h3', 'xmo-title', t('title', L));
    title.setAttribute('data-xmo', 'title');
    var clock = h('div', 'xmo-clock');
    clock.setAttribute('data-xmo', 'clock');
    head.appendChild(title);
    head.appendChild(clock);
    wrap.appendChild(head);

    var grid = h('div', 'xmo-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', t('title', L));
    ORDER.forEach(function (id) {
      var b = h('button', 'xmo-cell');
      b.type = 'button';
      b.setAttribute('data-obj', id);
      b.setAttribute('aria-expanded', 'false');
      if (FEATURED[id]) { b.setAttribute('data-feature', '1'); }
      b.innerHTML = art(id);
      var lb = h('span', 'xmo-label', t(id, L));
      lb.setAttribute('data-xmo-label', id);
      b.appendChild(lb);
      grid.appendChild(b);
    });
    wrap.appendChild(grid);

    var panel = h('div', 'xmo-panel');
    panel.setAttribute('data-xmo', 'panel');
    panel.hidden = true;
    wrap.appendChild(panel);

    var live = h('div', 'xmo-sr');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-xmo', 'live');
    wrap.appendChild(live);

    var burst = h('div', 'xmo-burst');
    burst.setAttribute('data-xmo', 'burst');
    wrap.appendChild(burst);

    S.root.appendChild(wrap);
    relabel();
  }

  function relabel() {
    if (!S.root) { return; }
    var L = lang();
    var title = S.root.querySelector('[data-xmo="title"]');
    if (title) { title.textContent = t('title', L); }
    ORDER.forEach(function (id) {
      var lb = S.root.querySelector('[data-xmo-label="' + id + '"]');
      if (lb) { lb.textContent = t(id, L); }
    });
    if (S.open) { openPanel(S.open, true); }
    tickClock();
  }

  function say(msg) {
    var live = S.root && S.root.querySelector('[data-xmo="live"]');
    if (live) { live.textContent = msg; }
  }

  /* ---------- clock ---------- */
  function worldTime() {
    var st = {};
    try { st = S.ctx.state || {}; } catch (e) { st = {}; }
    var now = (S.ctx && S.ctx.now) || new Date();
    var start = st.start ? new Date(st.start) : null;
    var base = start && !isNaN(start) ? start.getTime() : new Date(now.getFullYear(), 11, 1).getTime();
    var mins = Math.floor(((new Date(now).getTime() - base) / 60000) % 1440);
    if (mins < 0) { mins += 1440; }
    return mins;
  }

  function clockText() {
    var m = worldTime();
    var hh = String(Math.floor(m / 60)).padStart(2, '0');
    var mm = String(m % 60).padStart(2, '0');
    var part;
    if (m < 300) { part = lang() === 'ar' ? 'ليل' : 'night'; }
    else if (m < 480) { part = lang() === 'ar' ? 'فجر' : 'dawn'; }
    else if (m < 1020) { part = lang() === 'ar' ? 'نهار' : 'day'; }
    else if (m < 1140) { part = lang() === 'ar' ? 'غروب' : 'dusk'; }
    else { part = lang() === 'ar' ? 'ليل' : 'night'; }
    return hh + ':' + mm + ' · ' + part;
  }

  function tickClock() {
    if (!S.root) { return; }
    var c = S.root.querySelector('[data-xmo="clock"]');
    if (c) { c.textContent = clockText(); }
  }

  /* ---------- hooks into sibling systems, all optional ---------- */
  function radio() {
    return (window.PTChristmasRadio && typeof window.PTChristmasRadio === 'object') ? window.PTChristmasRadio : null;
  }

  function sfx(name) {
    var r = radio();
    if (r && typeof r.sfx === 'function') { try { r.sfx(name); } catch (e) {} }
  }

  function feed() {
    var r = radio();
    if (r && typeof r.feed === 'function') {
      try { return r.feed() || []; } catch (e) { return []; }
    }
    return [];
  }

  function nextEvent() {
    var e = window.PTChristmasEvents;
    if (e && typeof e.next === 'function') {
      try { return e.next() || null; } catch (err) { return null; }
    }
    return null;
  }

  /* The seven regions, and which of them are open, come from the season's own
     config - the same list the engine and the Control Center read. They used to
     come from a world module that is still `status:'planned'` and therefore
     never loads, so this panel fell back to "the first region is open and the
     rest are soon" and kept saying it after every unlock date had passed. */
  function regionCfg() {
    var cfg = (S.ctx && S.ctx.config) || window.CHRISTMAS_CONFIG || {};
    return Array.isArray(cfg.regions) ? cfg.regions : [];
  }

  function regionState(cfgRegion, now) {
    if (!cfgRegion) { return 'soon'; }
    if (cfgRegion.enabled === false) { return 'locked'; }
    var at = Date.parse(cfgRegion.unlockAt || '');
    if (!isFinite(at)) { return 'open'; }
    return now >= at ? 'open' : 'soon';
  }

  function regions() {
    var w = window.PTChristmasWorld;
    if (w && typeof w.regions === 'function') {
      try {
        var got = w.regions();
        if (Array.isArray(got) && got.length) { return got; }
      } catch (e) {}
    }
    var cfg = regionCfg();
    var now = (S.ctx && S.ctx.now) || Date.now();
    return T.regions.map(function (r, i) {
      var c = cfg[i];
      return {
        id: (c && c.id) || r[0],
        ar: (c && c.ar) || r[1],
        en: (c && c.en) || r[2],
        state: regionState(c, now)
      };
    });
  }

  /* ---------- panels ---------- */
  function openPanel(id, keep) {
    var panel = S.root.querySelector('[data-xmo="panel"]');
    if (!panel) { return; }
    var L = lang();
    if (!keep) { S.picked = 0; }
    S.open = id;
    panel.textContent = '';
    panel.hidden = false;

    var head = h('div', 'xmo-panel-head');
    head.appendChild(h('h4', 'xmo-panel-title', t(id, L)));
    var close = h('button', 'xmo-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', t('close', L));
    close.setAttribute('data-xmo', 'close');
    head.appendChild(close);
    panel.appendChild(head);

    var body = h('div', 'xmo-body');
    panel.appendChild(body);

    if (id === 'tree') { panelTree(body); }
    else if (id === 'fire') { panelFire(body); }
    else if (id === 'globe') { panelGlobe(body); }
    else if (id === 'bell') { panelBell(body); }
    else if (id === 'box') { panelBox(body); }
    else if (id === 'clock') { panelClock(body); }
    else if (id === 'map') { panelMap(body); }
    else if (id === 'cannon') { panelCannon(body); }
    else if (id === 'portal') { panelPortal(body); }
    else { panelNotice(body); }

    Array.prototype.forEach.call(S.root.querySelectorAll('.xmo-cell'), function (c) {
      c.setAttribute('aria-expanded', c.getAttribute('data-obj') === id ? 'true' : 'false');
    });
    var btn = S.root.querySelector('[data-obj="' + id + '"]');
    if (btn) { btn.classList.toggle('is-on', true); }
  }

  function closePanel() {
    var panel = S.root.querySelector('[data-xmo="panel"]');
    if (panel) { panel.hidden = true; panel.textContent = ''; }
    S.open = null;
    Array.prototype.forEach.call(S.root.querySelectorAll('.xmo-cell'), function (c) {
      c.setAttribute('aria-expanded', 'false');
      c.classList.remove('is-on');
    });
    var grid = S.root.querySelector('.xmo-grid');
    if (grid) { grid.focus && grid.focus(); }
  }

  function panelTree(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('treeLine', L)));
    var tree = h('div', 'xmo-tree');
    var svg = '<svg viewBox="0 0 100 110" aria-hidden="true" focusable="false">' +
      '<path d="M50 4 22 46h12L18 74h20L28 100h44L62 74h20L66 46h12z" fill="#17553c"/>' +
      '<path d="M50 4 22 46h12L18 74h20L28 100h44L62 74h20L66 46h12z" fill="none" stroke="#0f3f2c" stroke-width="1.2"/>' +
      '<rect x="45" y="100" width="10" height="8" rx="2" fill="#6b4a2f"/>' +
      '<path d="M50 4l2.6 6.4L59 11l-4.6 4.6L56 22l-6-3.6L44 22l1.6-6.4L41 11l6.4-.6z" fill="#f3c777"/>' +
      '</svg>';
    tree.innerHTML = svg;
    SLOTS.forEach(function (pos, i) {
      var b = h('button', 'xmo-orn');
      b.type = 'button';
      b.style.left = pos[0] + '%';
      b.style.top = pos[1] + '%';
      b.setAttribute('data-slot', String(i));
      var colour = S.store.orn[i];
      if (colour) {
        b.style.background = colour;
        b.setAttribute('aria-label', (L === 'ar' ? 'زينة ' : 'Ornament ') + (i + 1));
      } else {
        b.setAttribute('data-empty', '1');
        b.setAttribute('aria-label', (L === 'ar' ? 'مكان فاضي ' : 'Empty spot ') + (i + 1));
      }
      tree.appendChild(b);
    });
    body.appendChild(tree);

    var tray = h('div', 'xmo-tray');
    ORN.forEach(function (c, i) {
      var p = h('button', 'xmo-pick');
      p.type = 'button';
      p.style.background = c;
      p.setAttribute('data-pick', String(i));
      p.setAttribute('aria-pressed', i === S.picked ? 'true' : 'false');
      p.setAttribute('aria-label', T.ornNames[i] || String(i));
      tray.appendChild(p);
    });
    body.appendChild(tray);

    var row = h('div', 'xmo-row');
    var clear = h('button', 'xmo-btn xmo-btn--ghost', t('treeClear', L));
    clear.type = 'button';
    clear.setAttribute('data-xmo', 'tree-clear');
    row.appendChild(clear);
    body.appendChild(row);

    if (S.store.orn.length >= SLOTS.length) {
      body.appendChild(h('p', 'xmo-line', t('treeDone', L)));
    }
  }

  function panelFire(body) {
    var L = lang();
    var box = h('div', 'xmo-fire' + (S.store.fire ? ' is-lit' : ''));
    box.setAttribute('data-xmo', 'firebox');
    box.appendChild(h('div', 'xmo-flame'));
    body.appendChild(box);
    body.appendChild(h('p', 'xmo-line', S.store.fire ? t('fireOn', L) : t('fireOff', L)));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', S.store.fire ? t('fireOut', L) : t('fireLight', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'fire-toggle');
    row.appendChild(b);
    body.appendChild(row);
  }

  function panelGlobe(body) {
    var L = lang();
    var g = h('div', 'xmo-globe' + (S.store.shake ? ' is-shaken' : ''));
    g.setAttribute('data-xmo', 'globe');
    g.appendChild(h('div', 'xmo-snowy'));
    body.appendChild(g);
    body.appendChild(h('p', 'xmo-line', t('globeLine', L)));
    var scene = T.globeScenes[S.store.shake % T.globeScenes.length];
    body.appendChild(h('p', 'xmo-line', scene[lang() === 'ar' ? 0 : 1]));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', t('globeShake', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'globe-shake');
    row.appendChild(b);
    body.appendChild(row);
  }

  function panelBell(body) {
    var L = lang();
    var idx = S.store.bell % T.bellLines.length;
    body.appendChild(h('p', 'xmo-line', T.bellLines[idx][lang() === 'ar' ? 0 : 1]));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', t('bellRing', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'bell-ring');
    row.appendChild(b);
    body.appendChild(row);
  }

  function panelBox(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('boxLine', L)));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', S.store.box ? t('boxClose', L) : t('boxOpen', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'box-toggle');
    row.appendChild(b);
    body.appendChild(row);
    var r = radio();
    if (!r) { body.appendChild(h('p', 'xmo-line', t('boxNoAudio', L))); }
  }

  function panelClock(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', clockText()));
    body.appendChild(h('p', 'xmo-line', t('clockLine', L)));
    var ev = nextEvent();
    var line = t('clockNone', L);
    if (ev) {
      var when = ev.start ? new Date(ev.start) : null;
      var name = lang() === 'ar' ? (ev.ar || ev.en) : (ev.en || ev.ar);
      if (when && !isNaN(when)) {
        line = t('clockNext', L) + ': ' + name + ' · ' + when.toLocaleDateString(lang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
      } else if (name) { line = t('clockNext', L) + ': ' + name; }
    }
    body.appendChild(h('p', 'xmo-line', line));
  }

  function panelMap(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('mapOpen', L)));
    var grid = h('div', 'xmo-regions');
    regions().forEach(function (r) {
      var cell = h('div', 'xmo-region');
      cell.setAttribute('data-state', r.state || 'soon');
      var name = lang() === 'ar' ? (r.ar || r.name) : (r.en || r.name);
      cell.appendChild(h('b', null, name || r.id));
      var tag = r.state === 'open' ? t('mapOpenState', L) : (r.state === 'locked' ? t('mapLocked', L) : t('mapSoon', L));
      cell.appendChild(h('span', null, tag));
      grid.appendChild(cell);
    });
    body.appendChild(grid);
  }

  function panelCannon(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('cannonLine', L)));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', t('cannonFire', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'cannon-fire');
    row.appendChild(b);
    body.appendChild(row);
  }

  function panelPortal(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('portalLine', L)));
    var row = h('div', 'xmo-row');
    var b = h('button', 'xmo-btn', t('portalGo', L));
    b.type = 'button';
    b.setAttribute('data-xmo', 'portal-go');
    row.appendChild(b);
    body.appendChild(row);
  }

  function panelNotice(body) {
    var L = lang();
    body.appendChild(h('p', 'xmo-line', t('noticeLine', L)));
    var items = feed();
    if (!items.length) {
      body.appendChild(h('p', 'xmo-line', t('noticeEmpty', L)));
      return;
    }
    var ul = h('ul', 'xmo-feed');
    items.slice(0, 6).forEach(function (item) {
      var li = h('li');
      li.appendChild(document.createTextNode(lang() === 'ar' ? (item.ar || item.en || '') : (item.en || item.ar || '')));
      if (item.at) {
        var tm = h('time', null, new Date(item.at).toLocaleTimeString(lang() === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' }));
        li.appendChild(tm);
      }
      ul.appendChild(li);
    });
    body.appendChild(ul);
  }

  /* ---------- actions ---------- */
  function burst(n) {
    var host = S.root && S.root.querySelector('[data-xmo="burst"]');
    if (!host) { return; }
    var count = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0 : (n || 22);
    for (var i = 0; i < count; i++) {
      var p = h('i', 'xmo-puff');
      p.style.left = (10 + Math.random() * 80) + '%';
      p.style.top = '4px';
      p.style.setProperty('--dx', ((Math.random() * 2 - 1) * 60).toFixed(0) + 'px');
      p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      host.appendChild(p);
      (function (node) { window.setTimeout(function () { node.remove(); }, 2000); })(p);
    }
  }

  function onPanelClick(e) {
    var tgt = e.target.closest ? e.target.closest('[data-xmo]') : null;
    if (!tgt || !S.root || !S.root.contains(tgt)) { return; }
    var act = tgt.getAttribute('data-xmo');
    var L = lang();

    if (act === 'close') { closePanel(); return; }

    if (act === 'fire-toggle') {
      S.store.fire = !S.store.fire;
      save(S.store);
      sfx(S.store.fire ? 'fire-on' : 'fire-off');
      say(S.store.fire ? t('fireOn', L) : t('fireOff', L));
      openPanel('fire', true);
      return;
    }

    if (act === 'globe-shake') {
      S.store.shake = (S.store.shake + 1) % 9973;
      save(S.store);
      sfx('snow');
      openPanel('globe', true);
      return;
    }

    if (act === 'bell-ring') {
      S.store.bell = (S.store.bell + 1) % 9973;
      save(S.store);
      sfx('bell');
      openPanel('bell', true);
      return;
    }

    if (act === 'box-toggle') {
      S.store.box = !S.store.box;
      save(S.store);
      var r = radio();
      if (r) {
        if (S.store.box && typeof r.play === 'function') { r.play('winter-village'); }
        if (!S.store.box && typeof r.stop === 'function') { r.stop(); }
      }
      openPanel('box', true);
      return;
    }

    if (act === 'tree-clear') {
      S.store.orn = [];
      save(S.store);
      openPanel('tree', true);
      return;
    }

    if (act === 'cannon-fire') {
      burst(24);
      sfx('snow');
      say(t('cannonLine', L));
      return;
    }

    if (act === 'portal-go') {
      var open = regions().filter(function (r) { return r.state === 'open'; });
      if (!open.length) { say(t('portalNowhere', L)); return; }
      var pick = open[Math.floor(Math.random() * open.length)];
      var name = lang() === 'ar' ? (pick.ar || pick.name) : (pick.en || pick.name);
      say((lang() === 'ar' ? 'البوابة فتحت على ' : 'The portal opened onto ') + name);
      sfx('portal');
      burst(12);
      return;
    }
  }

  function onGridClick(e) {
    var cell = e.target.closest ? e.target.closest('.xmo-cell') : null;
    if (cell) {
      var id = cell.getAttribute('data-obj');
      if (S.open === id) { closePanel(); } else { openPanel(id); }
      return;
    }
    var slot = e.target.closest ? e.target.closest('[data-slot]') : null;
    if (slot) {
      var i = parseInt(slot.getAttribute('data-slot'), 10);
      if (S.store.orn[i]) {
        S.store.orn[i] = null;
        save(S.store);
        sfx('pop');
        openPanel('tree', true);
      } else {
        S.store.orn[i] = ORN[S.picked] || ORN[0];
        save(S.store);
        sfx('pop');
        openPanel('tree', true);
      }
      return;
    }
    var pick = e.target.closest ? e.target.closest('[data-pick]') : null;
    if (pick) {
      S.picked = parseInt(pick.getAttribute('data-pick'), 10) || 0;
      Array.prototype.forEach.call(S.root.querySelectorAll('[data-pick]'), function (p) {
        p.setAttribute('aria-pressed', p === pick ? 'true' : 'false');
      });
    }
  }

  function onKey(e) {
    if (e.key === 'Escape' && S.open) { closePanel(); }
  }

  function bind() {
    if (S.bound || !S.root) { return; }
    S.root.addEventListener('click', onGridClick);
    S.root.addEventListener('click', onPanelClick);
    document.addEventListener('keydown', onKey);
    S.bound = true;
  }

  function unbind() {
    if (!S.bound) { return; }
    if (S.root) {
      S.root.removeEventListener('click', onGridClick);
      S.root.removeEventListener('click', onPanelClick);
    }
    document.removeEventListener('keydown', onKey);
    S.bound = false;
  }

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
