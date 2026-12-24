/* ==========================================================================
   Boss Rush — Christmas World: North Pole Radio
   --------------------------------------------------------------------------
   System id: christmas-radio

   Two jobs:
     1. the season's sound, synthesised in the browser, so nothing is
        downloaded and nothing plays until the player taps play;
     2. the broadcast: village news, upcoming events, Santa's messages, boss
        sightings, character lines and the music list, in one feed that the
        notice board and the rest of the world can read.

   It is also the only audio owner in the Christmas layer. Other systems call
   window.PTChristmasRadio.sfx(name) instead of shipping their own sounds.

   Sound never starts on its own. The AudioContext is created on the first
   tap, and the level is remembered per browser. Music and effects have
   separate controls, and off means off.
   ========================================================================== */
(function () {
  'use strict';

  var ID = 'christmas-radio';
  var KEY = 'xm_radio_v1';
  var BASE = '';
  try {
    var me = document.currentScript;
    if (me && me.src) { BASE = me.src.replace(/[^/]*$/, ''); }
  } catch (e) {}
  var CSS = BASE + 'christmas-radio.css';

  var T = {
    name: ['إذاعة القطب الشمالي', 'North Pole Radio'],
    sub: ['بث الموسم', 'The season, on air'],
    on: ['شغّل', 'Play'],
    off: ['اقفل', 'Stop'],
    music: ['الموسيقى', 'Music'],
    effects: ['المؤثرات', 'Effects'],
    more: ['كل الأخبار', 'All broadcasts'],
    less: ['أقل', 'Less'],
    note: ['الصوت مش بيشتغل لوحده. شغّله لما تحب، والمستوى محفوظ.', 'Sound never starts by itself. Play it when you like, and the level is kept.'],
    silent: ['الراديو مقفول. المرة الجاية هيفتح زي ما سيبته.', 'The radio is off. It will open the way you left it.'],
    tags: {
      news: ['أخبار', 'News'],
      event: ['حدث', 'Event'],
      santa: ['سانتا', 'Santa'],
      boss: ['زعيم', 'Boss'],
      char: ['شخصية', 'Character'],
      music: ['موسيقى', 'Music']
    },
    tracks: [
      ['winter-village', 'لحن القرية', 'Winter Village Theme'],
      ['sleigh-bells', 'أجراس الزحلقة', 'Sleigh Ride Bells'],
      ['snowfall', 'فالس التلج', 'Snowfall Waltz'],
      ['north-pole', 'بث القطب', 'North Pole Broadcast']
    ]
  };

  function t(key, lang) {
    var v = T[key];
    if (!v) { return key; }
    if (typeof v === 'string') { return v; }
    return (lang === 'ar' ? v[0] : v[1]) || v[0];
  }

  /* ---------- broadcast copy ----------
     Every line is a whole thought, short enough to read on a phone. The mix
     rotates by the hour so the station sounds alive without a server. */
  var BANK = [
    ['news', 'قرية الكريسماس فتحت أبوابها. النور شغال في كل الشوارع.',
             'Christmas Village has opened its gates. Every street is lit.'],
    ['news', 'عمال الورشة بيقولوا الشغل متأخر ساعتين بس. مش أكتر.',
             'The workshop crew says they are only two hours behind. Nothing more.'],
    ['news', 'الغابة المتجمدة بقت أهدى من العادي. في حاجة بتمشي هناك.',
             'The Frozen Forest is quieter than usual. Something is walking there.'],
    ['news', 'الثلج الليلة خفيف. بكرة الصبح ممكن يكون تقيل.',
             'Light snow tonight. It may be heavy by morning.'],
    ['event', 'افتتاح الموسم شغال. أول بوابة اتفتحت.',
              'The season opening is on. The first gate is open.'],
    ['event', 'أسبوع البحث عن الهدايا جاي. جهزوا نفسكم.',
              'Gift Hunt Week is coming. Get ready.'],
    ['event', 'ليلة كرامبوس قربت. اللي معاه شجاعة يروح.',
              'Krampus Night is close. Whoever has the nerve should go.'],
    ['event', 'العد التنازلي للسنة الجديدة بيبدأ آخر يوم في السنة.',
              'The New Year countdown starts on the last day of the year.'],
    ['santa', 'سانتا: شفت الشجرة اللي زينتوها. مش وحشة. ممكن أحسن.',
              'Santa: I saw the tree you decorated. Not bad. It could be better.'],
    ['santa', 'سانتا: اللي بيجمع كل المقتنيات بياخد حاجة مش موجودة في السوق.',
              'Santa: whoever completes a collection gets something the market does not sell.'],
    ['santa', 'سانتا: الرسائل اللي بتيجي للبريد بتتقري كلها. كلها.',
              'Santa: every letter that reaches the mail room is read. Every one.'],
    ['boss', 'تنبيه: مخلوق غريب اتشاف قريب من الغابة المتجمدة.',
             'Attention: a strange creature has been spotted near the Frozen Forest.'],
    ['boss', 'الزعيم ظهر لفترة محدودة. مش هيستنى حد.',
             'A boss is up for a limited time. It will not wait.'],
    ['boss', 'أثر كبير في التلج، ومحدش شافه. خدوا بالكم.',
             'Big tracks in the snow, and nobody saw it. Watch yourselves.'],
    ['char', 'العفريت بيقول إن الوصفة السرية فيها قرفة زيادة. متقولوش لحد.',
             'An elf says the secret recipe has extra cinnamon. Do not tell anyone.'],
    ['char', 'الرنة بترفض تشتغل النهاردة. مزاجها مش تمام.',
             'The reindeer refuses to work today. Bad mood.'],
    ['char', 'رجل التلج واقف في نفس المكان من الصبح. بيعد اللي بيعدوا.',
             'The snowman has stood in the same spot since morning, counting passers-by.'],
    ['music', 'بعد الفاصل: لحن القرية، وبعده أجراس الزحلقة.',
              'After the break: Winter Village Theme, then Sleigh Ride Bells.'],
    ['music', 'اللي بيحب الهدوء يفتح بث القطب. بطيء ومريح.',
              'If you want quiet, open North Pole Broadcast. Slow and easy.']
  ];

  /* ---------- storage ---------- */
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return {
        music: typeof o.music === 'number' ? Math.min(1, Math.max(0, o.music)) : 0.5,
        sfx: typeof o.sfx === 'number' ? Math.min(1, Math.max(0, o.sfx)) : 0.7,
        on: !!o.on,
        track: typeof o.track === 'string' ? o.track : 'winter-village',
        open: !!o.open
      };
    } catch (e) {
      return { music: 0.5, sfx: 0.7, on: false, track: 'winter-village', open: false };
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }

  var S = load();

  /* ---------- audio ---------- */
  var A = { ctx: null, music: null, sfx: null, timer: 0, step: 0, next: 0, track: null, playing: false };

  function audio() {
    if (A.ctx) { return A.ctx; }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) { return null; }
    try {
      A.ctx = new C();
      A.music = A.ctx.createGain();
      A.music.gain.value = S.music * 0.5;
      A.music.connect(A.ctx.destination);
      A.sfx = A.ctx.createGain();
      A.sfx.gain.value = S.sfx * 0.5;
      A.sfx.connect(A.ctx.destination);
    } catch (e) { A.ctx = null; }
    return A.ctx;
  }

  function resume() {
    var c = audio();
    if (c && c.state === 'suspended') { c.resume(); }
    return c;
  }

  /* one note: a soft bell for the top voice, a rounded body under it */
  function note(midi, when, dur, gain, dest) {
    var c = A.ctx;
    if (!c) { return; }
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    var g = c.createGain();
    var o1 = c.createOscillator();
    var o2 = c.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.value = f;
    o2.frequency.value = f * 2.002;
    var mix = c.createGain();
    mix.gain.value = 0.22;
    o2.connect(mix);
    mix.connect(g);
    o1.connect(g);
    g.connect(dest || A.music);
    var peak = gain == null ? 0.22 : gain;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.18, dur));
    o1.start(when); o2.start(when);
    o1.stop(when + dur + 0.05); o2.stop(when + dur + 0.05);
  }

  function noise(when, dur, gain, freq) {
    var c = A.ctx;
    if (!c) { return; }
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) { d[i] = (Math.random() * 2 - 1) * (1 - i / len); }
    var src = c.createBufferSource();
    src.buffer = buf;
    var bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq || 1600;
    bp.Q.value = 0.7;
    var g = c.createGain();
    g.gain.value = gain == null ? 0.18 : gain;
    src.connect(bp); bp.connect(g); g.connect(A.sfx);
    src.start(when);
    src.stop(when + dur);
  }

  /* ---------- the tunes ----------
     [midi, beat, length] with 8 beats to the bar at 96 bpm. Short, loopable,
     and written here rather than shipped as files. */
  var TRACKS = {
    'winter-village': {
      bpm: 96,
      notes: [
        [76, 0, 1], [79, 1, 1], [81, 2, 1.5], [79, 3.5, 0.5], [76, 4, 1], [74, 5, 1], [72, 6, 2],
        [74, 8, 1], [76, 9, 1], [79, 10, 1.5], [76, 11.5, 0.5], [74, 12, 2], [71, 14, 2],
        [72, 16, 1], [74, 17, 1], [76, 18, 1], [79, 19, 1], [81, 20, 2], [79, 22, 2],
        [76, 24, 1], [74, 25, 1], [72, 26, 3], [67, 29, 3]
      ],
      bass: [[48, 0, 4], [45, 4, 4], [41, 8, 4], [43, 12, 4], [48, 16, 4], [45, 20, 4], [43, 24, 4], [48, 28, 4]]
    },
    'sleigh-bells': {
      bpm: 112,
      notes: [
        [79, 0, 0.5], [79, 0.5, 0.5], [79, 1, 1], [79, 2, 0.5], [79, 2.5, 0.5], [79, 3, 1],
        [79, 4, 0.5], [81, 4.5, 0.5], [83, 5, 1], [81, 6, 0.5], [79, 6.5, 0.5], [76, 7, 1],
        [77, 8, 0.5], [77, 8.5, 0.5], [77, 9, 1], [77, 10, 0.5], [77, 10.5, 0.5], [77, 11, 1],
        [76, 12, 0.5], [74, 12.5, 0.5], [72, 13, 1], [74, 14, 2]
      ],
      bass: [[52, 0, 4], [52, 4, 4], [53, 8, 4], [48, 12, 4]]
    },
    'snowfall': {
      bpm: 72,
      notes: [
        [72, 0, 2], [76, 2, 2], [79, 4, 2], [76, 6, 2],
        [74, 8, 2], [77, 10, 2], [81, 12, 4],
        [72, 16, 2], [79, 18, 2], [76, 20, 2], [72, 22, 2]
      ],
      bass: [[48, 0, 8], [50, 8, 8], [48, 16, 8]]
    },
    'north-pole': {
      bpm: 64,
      notes: [
        [69, 0, 3], [72, 3, 3], [71, 6, 2],
        [67, 8, 3], [69, 11, 3], [64, 14, 2],
        [65, 16, 3], [69, 19, 3], [67, 22, 2]
      ],
      bass: [[45, 0, 8], [43, 8, 8], [41, 16, 8]]
    }
  };

  function beat() { return 60 / (TRACKS[S.track] ? TRACKS[S.track].bpm : 96); }

  function schedule() {
    var c = A.ctx;
    if (!c || !A.playing) { return; }
    var tr = TRACKS[S.track] || TRACKS['winter-village'];
    var b = beat();
    var horizon = c.currentTime + 0.9;
    if (A.next < c.currentTime) { A.next = c.currentTime + 0.05; }
    while (A.next < horizon) {
      var cycle = A.next;
      var loopBeats = 32;
      var beatPos = (A.step % (loopBeats * 4)) / 4;
      tr.notes.forEach(function (n) {
        if (n[1] === beatPos) { note(n[0], cycle, n[2] * b, 0.18, A.music); }
      });
      if (tr.bass) {
        tr.bass.forEach(function (n) {
          if (n[1] === beatPos) { note(n[0] - 12, cycle, n[2] * b, 0.12, A.music); }
        });
      }
      A.step += 1;
      A.next += b / 4;
    }
  }

  function startMusic() {
    var c = resume();
    if (!c) { return; }
    A.playing = true;
    A.step = 0;
    A.next = c.currentTime + 0.08;
    if (A.timer) { window.clearInterval(A.timer); }
    A.timer = window.setInterval(schedule, 250);
    schedule();
  }

  function stopMusic() {
    A.playing = false;
    if (A.timer) { window.clearInterval(A.timer); A.timer = 0; }
  }

  function setLevels() {
    if (A.music) { A.music.gain.value = S.music * 0.5; }
    if (A.sfx) { A.sfx.gain.value = S.sfx * 0.5; }
  }

  /* ---------- effects, shared with the other Christmas systems ---------- */
  var SFX = {
    bell: function (c) { note(84, c.currentTime, 1.1, 0.3, A.sfx); note(88, c.currentTime + 0.04, 0.9, 0.16, A.sfx); },
    pop: function (c) { note(79, c.currentTime, 0.16, 0.22, A.sfx); },
    snow: function (c) { noise(c.currentTime, 0.5, 0.14, 2200); },
    'fire-on': function (c) { noise(c.currentTime, 0.9, 0.2, 700); },
    'fire-off': function (c) { noise(c.currentTime, 0.4, 0.1, 320); },
    portal: function (c) { note(60, c.currentTime, 0.5, 0.16, A.sfx); note(72, c.currentTime + 0.12, 0.6, 0.16, A.sfx); note(84, c.currentTime + 0.24, 0.7, 0.14, A.sfx); },
    gift: function (c) { note(76, c.currentTime, 0.2, 0.2, A.sfx); note(83, c.currentTime + 0.1, 0.3, 0.18, A.sfx); },
    tick: function (c) { note(96, c.currentTime, 0.05, 0.08, A.sfx); }
  };

  function sfx(name) {
    if (!S.sfx) { return; }
    var c = audio();
    if (!c) { return; }
    if (c.state === 'suspended') { c.resume(); }
    var fn = SFX[name];
    if (fn) { try { fn(c); } catch (e) {} }
  }

  /* ---------- the feed ---------- */
  function hourBucket(d) { return Math.floor(d.getTime() / 3600000); }

  function pick(n, seed) {
    var out = [];
    var idx = seed;
    for (var i = 0; i < n; i++) {
      idx = (idx * 1103515245 + 12345) & 0x7fffffff;
      out.push(BANK[idx % BANK.length]);
    }
    return out;
  }

  function upcoming() {
    var e = window.PTChristmasEvents;
    if (e && typeof e.list === 'function') {
      try { return e.list() || []; } catch (err) { return []; }
    }
    return [];
  }

  function buildFeed(now) {
    var d = now || new Date();
    var seed = hourBucket(d);
    var items = [];
    pick(3, seed).forEach(function (row) {
      items.push({ kind: row[0], ar: row[1], en: row[2], at: new Date(d).toISOString() });
    });
    upcoming().slice(0, 3).forEach(function (ev) {
      var name = { ar: ev.ar, en: ev.en };
      var when = ev.start ? new Date(ev.start) : null;
      if (when && when.getTime() > d.getTime()) {
        items.unshift({
          kind: 'event',
          ar: 'على الطريق: ' + name.ar,
          en: 'Coming up: ' + name.en,
          at: when.toISOString(),
          start: when.toISOString()
        });
      }
    });
    T.tracks.forEach(function (tr) {
      items.push({ kind: 'music', ar: tr[1] + ' · ' + tr[2], en: tr[2], at: null, track: tr[0] });
    });
    return EXTRA.concat(items);
  }

  /* things other systems push on air this session: a letter landing, a boss
     appearing, a challenge result. Presentation only, nothing is stored. */
  var EXTRA = [];

  function announce(item) {
    if (!item || (!item.ar && !item.en)) { return false; }
    EXTRA.unshift({
      kind: item.kind || 'news',
      ar: item.ar || item.en,
      en: item.en || item.ar,
      at: new Date().toISOString()
    });
    if (EXTRA.length > 12) { EXTRA.length = 12; }
    CACHE.at = 0;
    if (R.root) { render(); }
    return true;
  }

  var CACHE = { at: 0, items: [] };
  function feed() {
    var now = Date.now();
    if (!CACHE.items.length || now - CACHE.at > 60000) {
      CACHE.items = buildFeed(new Date(now));
      CACHE.at = now;
    }
    return CACHE.items;
  }

  /* ---------- the panel ---------- */
  var R = { ctx: null, root: null, timer: 0, bound: false, idx: 0 };

  function lang() {
    try { return R.ctx && R.ctx.lang ? R.ctx.lang() : 'ar'; } catch (e) { return 'ar'; }
  }

  function phase() {
    try { return (R.ctx.state && R.ctx.state.phase) || 'live'; } catch (e) { return 'live'; }
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function ensureCss() {
    if (document.querySelector('link[href*="christmas-radio.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS;
    document.head.appendChild(l);
  }

  function trackName(id) {
    var row = null;
    T.tracks.forEach(function (tr) { if (tr[0] === id) { row = tr; } });
    if (!row) { return ''; }
    return lang() === 'ar' ? row[1] : row[2];
  }

  function renderDormant() {
    if (!R.root) { return; }
    R.root.textContent = '';
    var box = h('div', 'xmr');
    box.appendChild(h('p', 'xmr-note', lang() === 'ar'
      ? 'الراديو قفل مع نهاية الموسم. أرشيف البث محفوظ في صفحة الأرشيف.'
      : 'The station closed with the season. The broadcast archive is kept in the archive page.'));
    R.root.appendChild(box);
  }

  function render() {
    if (!R.root) { return; }
    var L = lang();
    R.root.textContent = '';
    var box = h('div', 'xmr');
    box.setAttribute('data-xmr', 'box');

    var top = h('div', 'xmr-top');
    var dial = h('div', 'xmr-dial');
    dial.setAttribute('aria-hidden', 'true');
    top.appendChild(dial);

    var id = h('div', 'xmr-id');
    id.appendChild(h('div', 'xmr-name', t('name', L)));
    id.appendChild(h('div', 'xmr-sub', S.on ? trackName(S.track) : t('sub', L)));
    top.appendChild(id);

    var power = h('button', 'xmr-power', S.on ? t('off', L) : t('on', L));
    power.type = 'button';
    power.setAttribute('aria-pressed', S.on ? 'true' : 'false');
    power.setAttribute('data-xmr', 'power');
    top.appendChild(power);
    box.appendChild(top);

    var now = h('div', 'xmr-now');
    now.setAttribute('data-xmr', 'now');
    box.appendChild(now);

    var controls = h('div', 'xmr-controls');
    controls.appendChild(slider('music', t('music', L), S.music));
    controls.appendChild(slider('sfx', t('effects', L), S.sfx));
    box.appendChild(controls);

    var list = h('ul', 'xmr-list');
    list.setAttribute('data-xmr', 'list');
    list.hidden = !S.open;
    box.appendChild(list);

    var more = h('button', 'xmr-more', S.open ? t('less', L) : t('more', L));
    more.type = 'button';
    more.setAttribute('data-xmr', 'more');
    box.appendChild(more);

    box.appendChild(h('p', 'xmr-note', t('note', L)));

    R.root.appendChild(box);
    R.root.classList.toggle('is-on', !!S.on);
    paintNow();
    paintList();
  }

  function slider(kind, label, value) {
    var wrap = h('div', 'xmr-ctl');
    var l = h('label', null, label);
    var inp = document.createElement('input');
    inp.type = 'range';
    inp.min = '0';
    inp.max = '100';
    inp.step = '5';
    inp.value = String(Math.round(value * 100));
    inp.setAttribute('data-xmr', kind);
    var idv = 'xmr-' + kind + '-' + Math.floor(Math.random() * 1e6);
    inp.id = idv;
    l.setAttribute('for', idv);
    wrap.appendChild(l);
    wrap.appendChild(inp);
    return wrap;
  }

  function paintNow() {
    var now = R.root && R.root.querySelector('[data-xmr="now"]');
    if (!now) { return; }
    var L = lang();
    var items = feed();
    now.textContent = '';
    if (!S.on) {
      now.appendChild(h('p', null, t('silent', L)));
      return;
    }
    if (!items.length) { now.appendChild(h('p', null, t('note', L))); return; }
    var item = items[R.idx % items.length];
    var tag = h('span', 'xmr-tag', (T.tags[item.kind] ? T.tags[item.kind][lang() === 'ar' ? 0 : 1] : item.kind));
    now.appendChild(tag);
    now.appendChild(h('p', null, lang() === 'ar' ? (item.ar || item.en) : (item.en || item.ar)));
  }

  function paintList() {
    var list = R.root && R.root.querySelector('[data-xmr="list"]');
    if (!list) { return; }
    list.textContent = '';
    feed().forEach(function (item) {
      var li = h('li', null, lang() === 'ar' ? (item.ar || item.en) : (item.en || item.ar));
      li.setAttribute('data-kind', item.kind);
      if (item.start) {
        var when = new Date(item.start);
        if (!isNaN(when)) {
          var span = document.createElement('span');
          span.style.display = 'block';
          span.style.fontSize = '.7em';
          span.style.opacity = '.65';
          span.textContent = when.toLocaleDateString(lang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
          li.appendChild(span);
        }
      }
      list.appendChild(li);
    });
  }

  function rotate() {
    R.idx += 1;
    paintNow();
  }

  function startRotate() {
    var reduced = false;
    try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (R.timer) { window.clearInterval(R.timer); R.timer = 0; }
    if (reduced) { return; }
    R.timer = window.setInterval(function () {
      if (document.hidden) { return; }
      rotate();
    }, 14000);
  }

  function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-xmr]') : null;
    if (!b) { return; }
    var act = b.getAttribute('data-xmr');
    if (act === 'power') {
      S.on = !S.on;
      save();
      if (S.on) { startMusic(); } else { stopMusic(); }
      render();
      return;
    }
    if (act === 'more') {
      S.open = !S.open;
      save();
      var list = R.root.querySelector('[data-xmr="list"]');
      if (list) { list.hidden = !S.open; }
      b.textContent = S.open ? t('less', lang()) : t('more', lang());
      return;
    }
  }

  function onInput(e) {
    var inp = e.target;
    if (!inp || !inp.getAttribute) { return; }
    var kind = inp.getAttribute('data-xmr');
    if (kind !== 'music' && kind !== 'sfx') { return; }
    S[kind] = Math.min(1, Math.max(0, Number(inp.value) / 100));
    save();
    setLevels();
    if (kind === 'sfx') { sfx('tick'); }
  }

  function bind() {
    if (R.bound || !R.root) { return; }
    R.root.addEventListener('click', onClick);
    R.root.addEventListener('input', onInput);
    R.bound = true;
  }

  function unbind() {
    if (!R.bound) { return; }
    if (R.root) {
      R.root.removeEventListener('click', onClick);
      R.root.removeEventListener('input', onInput);
    }
    R.bound = false;
  }

  /* ---------- module ---------- */
  var api = {
    mount: function (ctx) {
      R.ctx = ctx;
      ensureCss();
      if (!ctx || !ctx.el) { return; }
      R.root = ctx.el;
      R.root.classList.add('xmr-root');
      if (phase() === 'post') { renderDormant(); return; }
      render();
      bind();
      startRotate();
      if (S.on) { /* never autoplay: the engine mounts on navigation, so a
                     remembered "on" only resumes after a real gesture */
        S.on = false;
      }
    },
    update: function (ctx) {
      if (ctx) { R.ctx = ctx; }
      if (!R.root) { return; }
      if (phase() === 'post') {
        stopMusic();
        renderDormant();
        return;
      }
      if (!R.root.querySelector('.xmr')) { render(); bind(); startRotate(); }
      else { render(); }
    },
    unmount: function () {
      stopMusic();
      if (R.timer) { window.clearInterval(R.timer); R.timer = 0; }
      unbind();
      if (R.root) { R.root.textContent = ''; }
      R.root = null;
    }
  };

  /* what the rest of the Christmas layer is allowed to call */
  window.PTChristmasRadio = {
    feed: feed,
    sfx: sfx,
    announce: announce,
    play: function (trackId) {
      if (trackId && TRACKS[trackId]) { S.track = trackId; }
      S.on = true;
      save();
      startMusic();
      if (R.root) { render(); }
    },
    stop: function () {
      S.on = false;
      save();
      stopMusic();
      if (R.root) { render(); }
    },
    isOn: function () { return !!S.on; },
    track: function () { return S.track; }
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
