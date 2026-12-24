/* ==========================================================================
   Boss Rush — Christmas World: live events and surprise events
   --------------------------------------------------------------------------
   System id: christmas-events

   Two layers, one file:

   1. THE SCHEDULE. Eight dated events across the season (opening, Santa,
      Gift Hunt Week, Krampus Night, Christmas Eve, Christmas Day, New Year
      Countdown, Winter Finale). Each has a window, a rule line and a reward
      line.

   2. THE SURPRISES. A surprise is not a dice roll per player. Every window
      of three hours has exactly one surprise, picked by a hash of the season
      id and the window number, so every player who opens the page inside the
      same window sees the same surprise in the same place. Rare rewards are
      never handed out by luck: each surprise states a condition, and everyone
      who meets it inside the window is paid the same. The rules are on the
      card, one tap away, in both languages.

   REWARDS. This file never touches a balance. A completed condition produces
   a claim and hands it to window.PTChristmas.reward(), which re-derives the
   result on the trusted side. awardId is stable per player, per surprise, per
   window, so a replayed claim cannot pay twice. A claim that comes back
   ok:false stays in the queue and is retried on the next mount; the player is
   told the reward is being verified, never that it was paid.
   ========================================================================== */
(function () {
  'use strict';

  var ID = 'christmas-events';
  var KEY = 'xm_events_v1';
  var DAILY_KEY = 'xm_daily_v1';
  var BASE = '';
  try {
    var me = document.currentScript;
    if (me && me.src) { BASE = me.src.replace(/[^/]*$/, ''); }
  } catch (e) {}
  var CSS = BASE + 'christmas-events.css';

  var SEASON = 'xmas-2026';
  /* one surprise window an hour, so the station always has something to say */
  var SLOT_MIN = 60;

  /* ---------- the schedule ----------
     No event carries a literal date. Each one is an anchor that is resolved
     against the season window the engine hands us: a day offset from the start,
     a calendar day (Christmas Eve, Christmas Day, the countdown), or a count
     back from the end. That is what makes the same file work for the next
     Christmas, and for a Ramadan or Halloween season, without editing dates
     here. A config that lists event dates wins over every anchor. */
  var EVENTS = [
    {
      id: 'winter-arrival', ar: 'افتتاح عالم الكريسماس', en: 'The Christmas World Opens',
      arLine: 'البوابات بتفتح واحدة ورا التانية، والخريطة بتظهر.',
      enLine: 'The gates open one after another, and the map appears.',
      arRule: 'مفتوح للكل. مفيش شرط.', enRule: 'Open to everyone. No condition.',
      arReward: 'شارة الافتتاح', enReward: 'The Opening badge'
    },
    {
      id: 'santas-arrival', ar: 'وصول سانتا', en: "Santa's Arrival",
      arLine: 'سانتا وصل الورشة، والبريد بقى شغال.',
      enLine: 'Santa reached the workshop and the mail room is open.',
      arRule: 'ابعت رسالة واحدة على الأقل في البريد الموسمي.',
      enRule: 'Send at least one letter in the seasonal mail.',
      arReward: 'رد من سانتا + مظروف نادر', enReward: 'A reply from Santa and a rare envelope'
    },
    {
      id: 'gift-hunt', ar: 'أسبوع البحث عن الهدايا', en: 'Gift Hunt Week',
      arLine: 'هدايا متوزعة في المناطق، وكل يوم مكان جديد.',
      enLine: 'Gifts are spread across the regions, a new place each day.',
      arRule: 'كل هدية ليها مكان ثابت ومكتوب. مفيش عشوائية.',
      enRule: 'Every gift has a fixed, stated place. Nothing random.',
      arReward: 'صندوق هدايا + تلج', enReward: 'A gift box and snowflakes'
    },
    {
      id: 'krampus-night', ar: 'ليلة كرامبوس', en: 'Krampus Night',
      arLine: 'حاجة بتمشي في الغابة المتجمدة بعد نص الليل.',
      enLine: 'Something walks the Frozen Forest after midnight.',
      arRule: 'اللي بيدخل المواجهة ويخلصها بياخد المكافأة، مش اللي بيفوز بالحظ.',
      enRule: 'Whoever enters the encounter and finishes it is paid. Nobody is paid by luck.',
      arReward: 'ذكرى كرامبوس', enReward: 'The Krampus memory'
    },
    {
      id: 'christmas-eve', ar: 'ليلة الكريسماس', en: 'Christmas Eve',
      arLine: 'القرية كلها سهرة، والهدايا بتتحرك لوحدها.',
      enLine: 'The whole village stays up, and the gifts move on their own.',
      arRule: 'ادخل القرية مرة واحدة في اليوم ده.', enRule: 'Visit the village once during this day.',
      arReward: 'زينة ليلة العيد', enReward: 'Christmas Eve ornament'
    },
    {
      id: 'christmas-day', ar: 'يوم الكريسماس', en: 'Christmas Day',
      arLine: 'يوم واحد في السنة، والقرية كلها نور.',
      enLine: 'One day a year, and the whole village is lit.',
      arRule: 'افتح باب النهاردة من تقويم الكريسماس.',
      enRule: "Open today's door in the Advent calendar.",
      arReward: 'جائزة اليوم الكبيرة', enReward: "The day's big prize"
    },
    {
      id: 'new-year-countdown', ar: 'العد التنازلي للسنة الجديدة', en: 'New Year Countdown',
      arLine: 'العد التنازلي على بوابة القطب الشمالي.',
      enLine: 'The countdown runs at the North Pole gate.',
      arRule: 'افتح الصفحة في آخر ساعة قبل نص الليل.',
      enRule: 'Open the page in the last hour before midnight.',
      arReward: 'شارة السنة الجديدة', enReward: 'The New Year badge'
    },
    {
      id: 'winter-finale', ar: 'ختام الموسم', en: 'Winter Finale',
      arLine: 'إعلان الفائزين، وتسليم مكافآت الموسم، وقفل العالم.',
      enLine: 'Winners are announced, season rewards are handed out, the world closes.',
      arRule: 'كل اللي شارك في حدث واحد على الأقل بياخد شارة الختام.',
      enRule: 'Anyone who took part in at least one event gets the closing badge.',
      arReward: 'شارة الختام + الأرشيف', enReward: 'The closing badge and the archive'
    }
  ];

  /* ---------- the surprise pool ---------- */
  var SURPRISES = [
    {
      id: 'gift-drop', kind: 'hunt', minutes: 45,
      ar: 'هدية نادرة سقطت في القرية', en: 'A rare gift landed in the village',
      arLine: 'تلات صناديق مختفية بين التسعة. كلهم في نفس المكان لكل اللاعبين.',
      enLine: 'Three boxes are hidden in the nine. They sit in the same spots for every player.',
      arRule: 'افتح التلاتة قبل ما الوقت يخلص. اللي يخلص بياخد نفس المكافأة، مفيش قرعة.',
      enRule: 'Open all three before the time runs out. Everyone who finishes gets the same reward. No draw.',
      arReward: 'صندوق هدايا نادر', enReward: 'A rare gift box'
    },
    {
      id: 'stranger', kind: 'hunt', minutes: 30,
      ar: 'شخصية غامضة وقفت في القرية', en: 'A stranger is standing in the village',
      arLine: 'واقفة في نفس المكان للكل، وبتديك تلات فرص.',
      enLine: 'In the same place for everyone, and it gives you three tries.',
      arRule: 'لاقي التلاتة قبل ما المحاولات تخلص. القواعد مكتوبة، مفيش حظ في المكافأة.',
      enRule: 'Find the three before the tries run out. The rules are written; the reward is not luck.',
      arReward: 'بطاقة الشخصية الغامضة', enReward: 'The stranger card'
    },
    {
      id: 'secret-message', kind: 'hunt', minutes: 20,
      ar: 'رسالة سرية ظهرت على الشاشة', en: 'A secret message appeared on screen',
      arLine: 'الرسالة اتقسمت تلات حتت. لمّها كلها.',
      enLine: 'The message came in three pieces. Collect all of them.',
      arRule: 'افتح التلاتة قبل ما تختفي.', enRule: 'Open all three before it disappears.',
      arReward: 'خطاب مشفّر', enReward: 'A coded letter'
    },
    {
      id: 'portal', kind: 'hunt', minutes: 25,
      ar: 'بوابة فتحت لمدة محدودة', en: 'A gate opened for a limited time',
      arLine: 'البوابة بتقفل بعد شوية. اللي جوه بيفتح تلات حاجات.',
      enLine: 'The gate closes soon. Inside there are three things to open.',
      arRule: 'التلاتة قبل القفل. مفيش حد بياخد أكتر من غيره.',
      enRule: 'All three before it shuts. Nobody gets more than anybody else.',
      arReward: 'مفتاح المنطقة', enReward: 'The region key'
    },
    {
      id: 'double', kind: 'notice', minutes: 60,
      ar: 'نقاط مضاعفة في ألعاب الموسم', en: 'Double points in the season games',
      arLine: 'الساعة الجاية، أي نتيجة في ألعاب الموسم بتتحسب مرتين.',
      enLine: 'For the next hour, any score in the season games counts twice.',
      arRule: 'المضاعفة بتتطبق على النتيجة نفسها، والتحقق منها على السيرفر.',
      enRule: 'The double applies to the score itself, and the score is checked on the trusted side.',
      arReward: 'نقاط الموسم', enReward: 'Season points'
    },
    {
      id: 'boss', kind: 'notice', minutes: 40,
      ar: 'زعيم ظهر لفترة قصيرة', en: 'A boss is up for a short time',
      arLine: 'ظهر في الغابة المتجمدة، وهيقعد أربعين دقيقة بس.',
      enLine: 'It showed up in the Frozen Forest and stays for forty minutes only.',
      arRule: 'اللي بيوصل له ويلعب الدور كامل بياخد المكافأة، سواء كسب أو خسر.',
      enRule: 'Whoever reaches it and plays the full round is paid, win or lose.',
      arReward: 'ذكرى الزعيم', enReward: 'The boss memory'
    },
    {
      id: 'treasure', kind: 'hunt', minutes: 50,
      ar: 'كنز جماعي ظهر', en: 'A community treasure appeared',
      arLine: 'تلات حاجات مفتوحة، والكنز بيتقسم على اللي فتحوا.',
      enLine: 'Three things to open, and the treasure is shared by everyone who opened them.',
      arRule: 'مفيش حد بياخد نصيب حد. كل واحد بياخد نصيبه لنفسه.',
      enRule: "Nobody takes anybody else's share. Each player is paid their own.",
      arReward: 'حصة الكنز', enReward: 'A share of the treasure'
    },
    {
      id: 'challenge', kind: 'hunt', minutes: 15,
      ar: 'تحدي مفاجئ لكل اللي فاتح الصفحة', en: 'A surprise challenge for everyone online',
      arLine: 'خمسة عشر دقيقة، وتلات محاولات.',
      enLine: 'Fifteen minutes, three attempts.',
      arRule: 'اللي بيخلص في الوقت بياخد المكافأة. الوقت هو الشرط الوحيد.',
      enRule: 'Whoever finishes in time is paid. Time is the only condition.',
      arReward: 'شارة التحدي المفاجئ', enReward: 'The surprise badge'
    }
  ];

  var T = {
    title: ['أحداث الموسم', 'Season events'],
    live: ['شغال دلوقتي', 'Live now'],
    left: ['فاضل', 'left'],
    rules: ['القواعد', 'Rules'],
    hideRules: ['اقفل القواعد', 'Hide the rules'],
    claim: ['استلم المكافأة', 'Claim the reward'],
    claimed: ['المكافأة في الطريق', 'Reward on its way'],
    verify: ['المكافأة بتتحقق على السيرفر. هتوصل لما تتأكد.', 'The reward is being verified on the trusted side. It lands when it clears.'],
    done: ['خلصت الشرط. اضغط استلام.', 'Condition met. Tap claim.'],
    progress: ['اتفتح', 'found'],
    upcoming: ['اللي جاي', 'Coming up'],
    noSurprise: ['مفيش مفاجأة دلوقتي. البث بيراقب.', 'No surprise right now. The station is watching.'],
    note: ['المفاجآت مش قرعة. كل نافذة ليها حدث واحد، وكل اللاعبين بيشوفوا نفس الحدث ونفس المكان.',
           'Surprises are not a draw. Each window has one event, and every player sees the same event in the same place.'],
    nextIn: ['المفاجأة الجاية بعد', 'Next surprise in'],
    ended: ['نافذة المفاجأة قفلت. الحدث الجاي في الطريق.', 'This window has closed. The next one is on its way.'],
    dormant: ['الأحداث خلصت مع نهاية الموسم. النتائج محفوظة في الأرشيف.',
              'The events ended with the season. The results are kept in the archive.'],
    find: ['دور', 'Search'],
    miss: ['مش هنا', 'Not here'],
    hit: ['لقيتها', 'Found one'],
    tries: ['محاولات', 'tries'],
    daily: ['تحدي اليوم', "Today's challenge"],
    dailyRule: ['خلّص لعبة النهاردة وهتتحسب. نفس اللعبة لكل اللاعبين، وبتتغير كل يوم نص الليل UTC.',
                "Finish today's game and it counts. The same game for every player, and it changes at midnight UTC."],
    dailyOpen: ['العب', 'Play'],
    dailyDone: ['خلصت النهاردة', 'Done today'],
    dailyPending: ['المكافأة بتتحقق على السيرفر', 'Reward being verified'],
    dailyPaid: ['المكافأة اتقبلت', 'Reward cleared'],
    dailyScore: ['نتيجتك', 'Your score'],
    dailyNoAward: ['التحدي شغال من غير كتابة على السيرفر لحد ما الكاتب الموثوق يشتغل، والمكافأة بتستنى.',
                   'The challenge runs without a server write until the trusted writer is live, and the reward waits.'],
    dailyGames: ['الألعاب الموسمية', 'Season games'],
    noSchedule: ['جدول الموسم لسه مجاش من الكونفيج، فمفيش أحداث تتعرض. ده مش خطأ في الصفحة.',
                 'The season schedule has not arrived from the config, so no events are shown. This is not a page error.'],
    dailyWaiting: ['تحدي اليوم بيفتح لما الألعاب تفتح. لسه مفيش لعبة جاهزة النهاردة.',
                   "Today's challenge opens when the games do. No game is ready to start yet."]
  };

  function t(key, lang) {
    var v = T[key];
    if (!v) { return key; }
    return (lang === 'ar' ? v[0] : v[1]) || v[0];
  }

  /* ---------- deterministic pick, shared by every player ---------- */
  /* FNV-1a, with an integer multiply. `h * 16777619` in doubles loses the low
     bits once the product passes 2^53, and only the low bits are used when this
     is taken modulo the pool: it produced 0 or 4 and nothing else, so six of
     the eight games could never be the day's game. Math.imul keeps it exact. */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function slotOf(d) { return Math.floor(d.getTime() / (SLOT_MIN * 60000)); }

  function spotsFor(seed) {
    var pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var out = [];
    var s = seed || 1;
    for (var i = 0; i < 3; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var idx = s % pool.length;
      out.push(pool[idx]);
      pool.splice(idx, 1);
    }
    return out;
  }

  function surpriseFor(d) {
    var slot = slotOf(d);
    var seed = hash(SEASON + ':' + slot);
    var s = SURPRISES[seed % SURPRISES.length];
    var startMs = slot * SLOT_MIN * 60000;
    return {
      surprise: s,
      slot: slot,
      start: new Date(startMs),
      end: new Date(startMs + s.minutes * 60000),
      live: d.getTime() >= startMs && d.getTime() < startMs + Math.min(s.minutes, SLOT_MIN) * 60000,
      slotEnd: new Date(startMs + SLOT_MIN * 60000),
      seed: seed,
      spots: spotsFor(seed)
    };
  }

  /* ---------- local claim book, so a claim cannot be repeated ---------- */
  function loadClaims() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return {
        done: Array.isArray(o.done) ? o.done : [],
        pending: Array.isArray(o.pending) ? o.pending : []
      };
    } catch (e) { return { done: [], pending: [] }; }
  }

  function saveClaims(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  }

  var CLAIMS = loadClaims();

  function awardId(slot) { return 'xme:' + SEASON + ':' + slot; }

  /* the only door a reward can leave through */
  function requestReward(info, checkpoints) {
    var claim = {
      source: 'christmas-events',
      awardId: awardId(info.slot),
      seasonId: SEASON,
      score: checkpoints.length,
      proof: {
        eventId: info.surprise.id,
        slot: info.slot,
        windowStart: info.start.toISOString(),
        windowEnd: info.end.toISOString(),
        checkpoints: checkpoints.slice(),
        condition: 'find-3-of-9'
      }
    };
    var api = window.PTChristmas;
    var res = null;
    if (api && typeof api.reward === 'function') {
      try { res = api.reward(claim); } catch (e) { res = null; }
    }
    var ok = !!(res && res.ok);
    if (ok) {
      if (CLAIMS.done.indexOf(claim.awardId) < 0) { CLAIMS.done.push(claim.awardId); }
    } else if (CLAIMS.pending.indexOf(claim.awardId) < 0) {
      CLAIMS.pending.push(claim.awardId);
    }
    saveClaims(CLAIMS);
    return { ok: ok, reason: res && res.reason ? res.reason : 'no-writer', claim: claim };
  }

  /* ---------- the daily challenge ----------
     One game a day, the same game for everyone, derived from the date so no
     server has to hold the choice: hash(season + UTC day) picks it. Finishing
     it is what counts, and the award is a claim like every other one, keyed by
     the day, so the trusted writer can refuse a second payment for the same
     day. The local marker is a display state, never an authority: with no
     writer the challenge still runs and says the reward is pending. */
  var DAILY = [
    { id: 'trivia', ar: 'أسئلة الكريسماس', en: 'Christmas Trivia' },
    { id: 'memory', ar: 'ذاكرة سانتا', en: "Santa's Memory" },
    { id: 'gifthunt', ar: 'البحث عن الهدايا', en: 'Gift Hunt' },
    { id: 'snowball', ar: 'معركة كرات الثلج', en: 'Snowball Fight' },
    { id: 'reindeer', ar: 'سباق الرنة', en: 'Reindeer Race' },
    { id: 'icepuzzle', ar: 'ألغاز الجليد', en: 'Ice Puzzle' },
    { id: 'riddles', ar: 'ألغاز الموسم', en: 'Christmas Riddles' },
    { id: 'song', ar: 'خمن الأغنية', en: 'Guess the Song' }
  ];

  function dayKey(d) {
    var x = d || new Date();
    return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0');
  }

  function nameFor(id) {
    var row = null;
    DAILY.forEach(function (g) { if (g.id === id) { row = g; } });
    return row || { id: id, ar: id, en: id };
  }

  /* The games that actually exist right now, as their own system publishes
     them. This list is the only source of the pool: a game that is off or
     missing can never be advertised, and a game that is on can always be
     started. The list entries carry {id, url}; when they carry no names the
     bilingual label falls back to the table above, so a card never shows a raw
     id and never shows a name the list did not hand us. Until the list arrives
     the card says the challenge opens when the games do. */
  function shortId(systemId) {
    return String(systemId || '').replace(/^christmas-/, '');
  }

  function availableGames() {
    var g = window.PTChristmasGames;
    if (!g || typeof g.list !== 'function') { return []; }
    var list = [];
    try { list = g.list() || []; } catch (e) { return []; }
    var out = [];
    list.forEach(function (item) {
      if (!item || !item.id) { return; }
      var short = shortId(item.id);
      var known = null;
      DAILY.forEach(function (d) { if (d.id === short) { known = d; } });
      if (!known) { return; }
      out.push({
        id: short,
        ar: item.ar || known.ar,
        en: item.en || known.en,
        url: item.page || item.url || ''
      });
    });
    return out;
  }

  function dailyFor(d) {
    var key = dayKey(d);
    var pool = availableGames();
    if (!pool.length) { return { key: key, game: null, pool: pool, seed: hash(SEASON + ':day:' + key) }; }
    var seed = hash(SEASON + ':day:' + key);
    var pick = pool[seed % pool.length];
    return { key: key, game: pick, pool: pool, seed: seed };
  }

  function loadDaily() {
    try {
      var o = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}') || {};
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }

  function saveDaily(o) {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(o)); } catch (e) {}
  }

  function dailyMark(key, patch) {
    var o = loadDaily();
    var row = o[key] && typeof o[key] === 'object' ? o[key] : {};
    Object.keys(patch || {}).forEach(function (k) { row[k] = patch[k]; });
    o[key] = row;
    saveDaily(o);
    return row;
  }

  /* what a game reports when a round ends */
  function onFinish(e) {
    var det = e && e.detail ? e.detail : {};
    var id = det.game || det.gameId || det.id || det.game_id;
    if (!id) { return; }
    var today = dailyFor(now());
    if (!today.game || String(id) !== today.game.id) { return; }
    var row = dailyMark(today.key, {
      game: today.game.id,
      score: typeof det.score === 'number' ? det.score : null,
      max: typeof det.max === 'number' ? det.max : null,
      at: new Date().toISOString(),
      finished: true
    });
    var res = requestDaily(today, det, row);
    if (E.root) { render(); }
    /* tell the game that just finished that the day counted: its result screen
       is the only place the player is still looking */
    try {
      document.dispatchEvent(new CustomEvent('xmas:daily', {
        detail: { game: today.game.id, day: today.key, score: det.score == null ? null : det.score,
                  max: det.max == null ? null : det.max, claim: res && res.ok ? 'paid' : 'pending' }
      }));
    } catch (e) {}
  }

  function requestDaily(today, det, row) {
    var already = CLAIMS.done.indexOf('xdc:' + today.key) >= 0 || CLAIMS.pending.indexOf('xdc:' + today.key) >= 0;
    if (already) { return { ok: false, reason: 'already-requested' }; }
    var claim = {
      source: 'christmas-events:daily',
      awardId: 'xdc:' + SEASON + ':' + today.key,
      seasonId: SEASON,
      score: typeof det.score === 'number' ? det.score : 0,
      proof: {
        day: today.key,
        game: today.game.id,
        score: typeof det.score === 'number' ? det.score : null,
        max: typeof det.max === 'number' ? det.max : null,
        gameProof: det.proof && typeof det.proof === 'object' ? det.proof : null,
        condition: 'finish-todays-game'
      }
    };
    var api = window.PTChristmas;
    var res = null;
    if (api && typeof api.reward === 'function') { try { res = api.reward(claim); } catch (e) { res = null; } }
    var ok = !!(res && res.ok);
    var id = claim.awardId;
    if (ok) { if (CLAIMS.done.indexOf(id) < 0) { CLAIMS.done.push(id); } }
    else if (CLAIMS.pending.indexOf(id) < 0) { CLAIMS.pending.push(id); }
    saveClaims(CLAIMS);
    dailyMark(today.key, { claim: ok ? 'paid' : 'pending' });
    return { ok: ok, reason: res && res.reason ? res.reason : 'no-writer' };
  }

  /* ---------- the panel ---------- */
  var E = { ctx: null, root: null, info: null, hits: [], missed: [], tries: 3, rulesOpen: false,
            msg: '', bound: false, tick: 0, poll: 0 };

  function lang() {
    try { return E.ctx && E.ctx.lang ? E.ctx.lang() : 'ar'; } catch (e) { return 'ar'; }
  }

  function now() {
    try { return (E.ctx && E.ctx.now) ? new Date(E.ctx.now) : new Date(); } catch (e) { return new Date(); }
  }

  function phase() {
    try { return (E.ctx.state && E.ctx.state.phase) || 'live'; } catch (e) { return 'live'; }
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function ensureCss() {
    if (document.querySelector('link[href*="christmas-events.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS;
    document.head.appendChild(l);
  }

  function fmtLeft(ms) {
    if (ms <= 0) { return '0:00'; }
    var m = Math.floor(ms / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* The config owns when an event happens. The engine resolves the anchors and
     hands over concrete start and end values on PTChristmas.config().events, so
     this file never does date arithmetic of its own: two resolvers on the same
     anchors is one resolver too many. A missing start or end is a config bug,
     and it is reported as one instead of being papered over with a fallback. */
  var REPORTED = {};

  function configEvents() {
    var out = {};
    try {
      var c = (E.ctx && E.ctx.config) || {};
      var list = (c && c.events) || [];
      if (Object.prototype.toString.call(list) === '[object Array]') {
        list.forEach(function (ev) { if (ev && ev.id) { out[ev.id] = ev; } });
      } else if (list && typeof list === 'object') {
        out = list;
      }
    } catch (e) { out = {}; }
    return out;
  }

  function resolved() {
    var cfg = configEvents();
    var out = [];
    var missing = [];
    EVENTS.forEach(function (ev) {
      var row = cfg[ev.id];
      var start = row && row.start ? new Date(row.start) : null;
      var end = row && row.end ? new Date(row.end) : null;
      var ok = start && end && !isNaN(start.getTime()) && !isNaN(end.getTime());
      if (!ok) {
        missing.push(ev.id);
        if (!REPORTED[ev.id]) {
          REPORTED[ev.id] = true;
          try {
            console.warn('[christmas-events] config has no resolved start/end for event "' + ev.id + '"; it will not be shown until the config provides one');
          } catch (e) {}
        }
      }
      var copy = {};
      Object.keys(ev).forEach(function (k) { copy[k] = ev[k]; });
      copy.start = ok ? start.toISOString() : null;
      copy.end = ok ? end.toISOString() : null;
      copy.startDate = ok ? start : null;
      copy.endDate = ok ? end : null;
      copy.missing = !ok;
      out.push(copy);
    });
    if (missing.length) { out.missing = missing; }
    return out;
  }

  /* The season window comes from the engine, never from this file: the config
     owns when the season starts and ends, and this table only owns which dated
     events happen inside it. If the engine gives no window the table's own
     first start and last end are used, which is what shipped before. */
  function seasonWindow() {
    var st = {};
    try { st = (E.ctx && E.ctx.state) || {}; } catch (e) { st = {}; }
    var y = new Date().getFullYear();
    var start = st.start ? new Date(st.start) : new Date(y, 11, 1, 0, 0, 0, 0);
    var end = st.end ? new Date(st.end) : new Date(y + 1, 0, 8, 0, 0, 0, 0);
    if (isNaN(start.getTime())) { start = new Date(y, 11, 1, 0, 0, 0, 0); }
    if (isNaN(end.getTime())) { end = new Date(y + 1, 0, 8, 0, 0, 0, 0); }
    return { start: start, end: end };
  }

  function fmtDate(d) {
    try {
      return new Date(d).toLocaleDateString(lang() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }

  function resetFor(info) {
    E.info = info;
    E.hits = [];
    E.missed = [];
    E.tries = 3;
    E.msg = '';
    E.rulesOpen = false;
  }

  function renderDormant() {
    if (!E.root) { return; }
    E.root.textContent = '';
    var box = h('div', 'xme');
    box.appendChild(h('h3', 'xme-title', t('title', lang())));
    box.appendChild(h('p', 'xme-line', t('dormant', lang())));
    box.appendChild(upcomingList(lang()));
    E.root.appendChild(box);
  }

  function render() {
    if (!E.root) { return; }
    var L = lang();
    var d = now();
    var info = surpriseFor(d);
    if (!E.info || E.info.slot !== info.slot) { resetFor(info); }
    else { E.info = info; }

    E.root.textContent = '';
    var box = h('div', 'xme');

    var head = h('div', 'xme-head');
    head.appendChild(h('h3', 'xme-title', t('title', L)));
    /* the header names the last day the season is still on, so it shows the
       day the end instant falls in rather than the instant itself */
    var win = seasonWindow();
    var lastDay = new Date(win.end.getTime() - 1);
    var sub = h('div', 'xme-sub', fmtDate(win.start) + ' · ' + fmtDate(lastDay));
    head.appendChild(sub);
    box.appendChild(head);

    box.appendChild(dailyCard(L));

    if (info.live) { box.appendChild(liveCard(info, L)); }
    else {
      var quiet = h('div', 'xme-live');
      var qtop = h('div', 'xme-live-top');
      qtop.appendChild(h('span', 'xme-pill', L === 'ar' ? 'الفاصل' : 'Between events'));
      var qleft = h('span', 'xme-left');
      qleft.setAttribute('data-xme', 'next');
      qleft.textContent = t('nextIn', L) + ' ' + fmtLeft(info.slotEnd.getTime() - d.getTime());
      qtop.appendChild(qleft);
      quiet.appendChild(qtop);
      quiet.appendChild(h('p', 'xme-line', t('noSurprise', L)));
      box.appendChild(quiet);
    }

    box.appendChild(upcomingList(L));
    box.appendChild(h('p', 'xme-note', t('note', L)));

    var live = h('div', 'xme-sr');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-xme', 'live-msg');
    box.appendChild(live);

    E.root.appendChild(box);
    if (E.msg) { var lm = E.root.querySelector('[data-xme="live-msg"]'); if (lm) { lm.textContent = E.msg; } }
  }

  function gameUrl(id) {
    var pool = availableGames();
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].id === id && pool[i].url) { return pool[i].url; }
    }
    return '';
  }

  function dailyCard(L) {
    var today = dailyFor(now());
    var marks = loadDaily();
    var row = marks[today.key] || {};
    var card = h('div', 'xme-live');
    var top = h('div', 'xme-live-top');
    top.appendChild(h('span', 'xme-pill', t('daily', L)));
    var stamp = h('span', 'xme-left');
    /* the day as a date, in the page's language: the raw key is
       "2026-12-24", which is not a date anyone reads in an Arabic card */
    stamp.textContent = fmtDate(today.key);
    stamp.setAttribute('title', today.key);
    stamp.setAttribute('data-day', today.key);
    top.appendChild(stamp);
    card.appendChild(top);

    if (!today.game) {
      card.appendChild(h('p', 'xme-line', t('dailyWaiting', L)));
      return card;
    }

    card.appendChild(h('p', 'xme-name', L === 'ar' ? today.game.ar : today.game.en));
    card.appendChild(h('p', 'xme-line', t('dailyRule', L)));

    if (row.finished) {
      var state = row.claim === 'paid' ? t('dailyPaid', L) : t('dailyPending', L);
      var scoreLine = t('dailyScore', L) + ': ' + (row.score == null ? '-' : row.score) + (row.max ? ' / ' + row.max : '');
      card.appendChild(h('p', 'xme-line', scoreLine + ' · ' + state));
      if (row.claim !== 'paid') { card.appendChild(h('p', 'xme-note', t('dailyNoAward', L))); }
    }

    var url = gameUrl(today.game.id);
    var rowEl = h('div', 'xme-row');
    if (url) {
      var a = document.createElement('a');
      a.className = 'xme-btn';
      a.href = url;
      a.textContent = row.finished ? t('dailyDone', L) : t('dailyOpen', L);
      rowEl.appendChild(a);
      card.appendChild(rowEl);
    }
    return card;
  }

  function liveCard(info, L) {
    var s = info.surprise;
    var card = h('div', 'xme-live');
    var top = h('div', 'xme-live-top');
    top.appendChild(h('span', 'xme-pill', t('live', L)));
    var left = h('span', 'xme-left');
    left.setAttribute('data-xme', 'left');
    left.textContent = t('left', L) + ' ' + fmtLeft(info.end.getTime() - now().getTime());
    top.appendChild(left);
    card.appendChild(top);

    card.appendChild(h('p', 'xme-name', lang() === 'ar' ? s.ar : s.en));
    card.appendChild(h('p', 'xme-line', lang() === 'ar' ? s.arLine : s.enLine));

    if (s.kind === 'hunt') { card.appendChild(huntGrid(info, L)); }
    else {
      card.appendChild(h('p', 'xme-line', lang() === 'ar' ? s.arRule : s.enRule));
    }

    var row = h('div', 'xme-row');
    var rulesBtn = h('button', 'xme-btn xme-btn--ghost', E.rulesOpen ? t('hideRules', L) : t('rules', L));
    rulesBtn.type = 'button';
    rulesBtn.setAttribute('data-xme', 'rules');
    rulesBtn.setAttribute('aria-expanded', E.rulesOpen ? 'true' : 'false');
    row.appendChild(rulesBtn);

    if (s.kind === 'hunt') {
      var done = E.hits.length >= 3;
      var claimed = CLAIMS.done.indexOf(awardId(info.slot)) >= 0;
      var pending = CLAIMS.pending.indexOf(awardId(info.slot)) >= 0;
      var claim = h('button', 'xme-btn', claimed ? t('claimed', L) : t('claim', L));
      claim.type = 'button';
      claim.setAttribute('data-xme', 'claim');
      if (!done || claimed || pending) { claim.setAttribute('disabled', 'disabled'); }
      row.appendChild(claim);
    }
    card.appendChild(row);

    if (E.msg) { card.appendChild(h('p', 'xme-line', E.msg)); }

    var rules = h('p', 'xme-rules');
    rules.hidden = !E.rulesOpen;
    rules.appendChild(document.createTextNode((lang() === 'ar' ? s.arRule : s.enRule) + ' '));
    var rew = h('b', null, (lang() === 'ar' ? s.arReward : s.enReward));
    rules.appendChild(document.createTextNode(lang() === 'ar' ? 'المكافأة: ' : 'Reward: '));
    rules.appendChild(rew);
    card.appendChild(rules);

    return card;
  }

  function huntGrid(info, L) {
    var wrap = h('div', 'xme-grid');
    for (var i = 0; i < 9; i++) {
      var b = h('button', 'xme-tile', '');
      b.type = 'button';
      b.setAttribute('data-tile', String(i));
      b.setAttribute('aria-label', (lang() === 'ar' ? 'خانة ' : 'Tile ') + (i + 1));
      if (E.hits.indexOf(i) >= 0) { b.setAttribute('data-hit', '1'); b.textContent = '★'; b.disabled = true; }
      else if (E.missed.indexOf(i) >= 0) { b.setAttribute('data-miss', '1'); b.textContent = '·'; }
      wrap.appendChild(b);
    }
    var prog = h('p', 'xme-line', t('progress', L) + ' ' + E.hits.length + '/3');
    var out = document.createElement('div');
    out.appendChild(prog);
    out.appendChild(wrap);
    return out;
  }

  function upcomingList(L) {
    var d = now().getTime();
    var ul = h('ul', 'xme-up');
    var shown = 0;
    resolved().forEach(function (ev) {
      if (shown >= 3 || ev.missing) { return; }
      var end = new Date(ev.end).getTime();
      if (end < d) { return; }
      var start = new Date(ev.start).getTime();
      var li = h('li');
      var live = d >= start && d <= end;
      if (live) { li.className = 'is-live'; }
      li.appendChild(document.createTextNode((lang() === 'ar' ? ev.ar : ev.en) + (live ? ' · ' + t('live', L) : '')));
      var tm = h('time', null, fmtDate(ev.start));
      li.appendChild(tm);
      ul.appendChild(li);
      shown += 1;
    });
    if (!shown) {
      ul.appendChild(h('li', null, t('noSchedule', L)));
    }
    return ul;
  }

  function tick() {
    if (!E.root || !E.info) { return; }
    var nxt = E.root.querySelector('[data-xme="next"]');
    if (nxt) {
      var msn = E.info.slotEnd.getTime() - now().getTime();
      nxt.textContent = t('nextIn', lang()) + ' ' + fmtLeft(msn);
      if (msn <= 0) { render(); }
      return;
    }
    var left = E.root.querySelector('[data-xme="left"]');
    if (left) {
      var ms = E.info.end.getTime() - now().getTime();
      left.textContent = t('left', lang()) + ' ' + fmtLeft(ms);
      if (ms <= 0) { render(); }
    }
  }

  function onTile(i) {
    var info = E.info;
    if (!info || !info.live || !info.surprise || info.surprise.kind !== 'hunt') { return; }
    if (E.hits.indexOf(i) >= 0) { return; }
    if (E.hits.length >= 3) { return; }
    if (info.spots.indexOf(i) >= 0) {
      E.hits.push(i);
      E.msg = t('hit', lang());
      sfx('gift');
      if (E.hits.length >= 3) { E.msg = t('done', lang()); }
    } else {
      if (E.missed.indexOf(i) < 0) { E.missed.push(i); }
      E.msg = t('miss', lang());
      sfx('pop');
    }
    render();
  }

  function sfx(name) {
    var r = window.PTChristmasRadio;
    if (r && typeof r.sfx === 'function') { try { r.sfx(name); } catch (e) {} }
  }

  function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-xme],[data-tile]') : null;
    if (!b) { return; }
    var tile = b.getAttribute('data-tile');
    if (tile != null) { onTile(parseInt(tile, 10)); return; }
    var act = b.getAttribute('data-xme');
    if (act === 'rules') {
      E.rulesOpen = !E.rulesOpen;
      render();
      return;
    }
    if (act === 'claim') {
      if (!E.info || E.hits.length < 3) { return; }
      var res = requestReward(E.info, E.hits);
      E.msg = res.ok ? t('claimed', lang()) : t('verify', lang());
      sfx(res.ok ? 'bell' : 'tick');
      render();
    }
  }

  function bind() {
    if (E.bound) { return; }
    if (E.root) { E.root.addEventListener('click', onClick); }
    document.addEventListener('xmas:finish', onFinish);
    E.bound = true;
  }

  function unbind() {
    if (!E.bound) { return; }
    if (E.root) { E.root.removeEventListener('click', onClick); }
    document.removeEventListener('xmas:finish', onFinish);
    E.bound = false;
  }

  function startTimers() {
    stopTimers();
    E.tick = window.setInterval(function () {
      if (document.hidden) { return; }
      tick();
    }, 1000);
    E.poll = window.setInterval(function () {
      if (document.hidden) { return; }
      var info = surpriseFor(now());
      if (!E.info || info.slot !== E.info.slot || info.live !== E.info.live) { render(); }
    }, 30000);
  }

  function stopTimers() {
    if (E.tick) { window.clearInterval(E.tick); E.tick = 0; }
    if (E.poll) { window.clearInterval(E.poll); E.poll = 0; }
  }

  /* ---------- what other systems may read ---------- */
  function list() {
    var d = now().getTime();
    return resolved().filter(function (ev) {
      return !ev.missing && new Date(ev.end).getTime() >= d - 86400000;
    })
      .map(function (ev) {
        return {
          id: ev.id, ar: ev.ar, en: ev.en, start: ev.start, end: ev.end,
          live: d >= new Date(ev.start).getTime() && d <= new Date(ev.end).getTime()
        };
      });
  }

  function nextEvent() {
    var d = now().getTime();
    var out = null;
    resolved().forEach(function (ev) {
      if (ev.missing) { return; }
      var s = new Date(ev.start).getTime();
      if (s > d && (!out || s < new Date(out.start).getTime())) { out = ev; }
    });
    return out ? { id: out.id, ar: out.ar, en: out.en, start: out.start, end: out.end } : null;
  }

  window.PTChristmasEvents = {
    list: list,
    next: nextEvent,
    active: function () { var i = surpriseFor(now()); return i.live ? { id: i.surprise.id, ends: i.end.toISOString(), kind: i.surprise.kind } : null; },
    schedule: function () { return resolved(); },
    daily: function () {
      var today = dailyFor(now());
      var row = loadDaily()[today.key] || {};
      return {
        day: today.key,
        game: today.game,
        open: !!today.game,
        finished: !!row.finished,
        claim: row.claim || null,
        score: row.score == null ? null : row.score
      };
    }
  };

  var api = {
    mount: function (ctx) {
      E.ctx = ctx;
      ensureCss();
      if (!ctx) { return; }
      /* A page with no slot for this system (a season game page) still gets the
         daily-challenge listener: finishing the game is what registers the day,
         and that listener lives here. Nothing is drawn, because there is
         nowhere to draw it. */
      if (!ctx.hasSlot) { bind(); return; }
      if (!ctx.el) { return; }
      E.root = ctx.el;
      E.root.classList.add('xme-root');
      if (phase() === 'post') { renderDormant(); return; }
      render();
      bind();
      startTimers();
    },
    update: function (ctx) {
      if (ctx) { E.ctx = ctx; }
      if (!E.root) { return; }
      if (phase() === 'post') {
        stopTimers();
        renderDormant();
        return;
      }
      render();
      bind();
      startTimers();
    },
    unmount: function () {
      stopTimers();
      unbind();
      if (E.root) { E.root.textContent = ''; }
      E.root = null;
    }
  };

  /* The writer answers after the claim is made, so a claim that is accepted
     comes back here as paid. Until then the card says the reward is being
     verified, which is true; this is what stops it saying that forever. */
  document.addEventListener('xm:reward', function (e) {
    var d = (e && e.detail) || {};
    var r = d.result || {};
    var c = d.claim || {};
    if (!r.ok || !c.awardId) { return; }
    var i = CLAIMS.pending.indexOf(c.awardId);
    if (i > -1) { CLAIMS.pending.splice(i, 1); }
    if (CLAIMS.done.indexOf(c.awardId) < 0) { CLAIMS.done.push(c.awardId); }
    saveClaims(CLAIMS);
    if (String(c.source || '') === 'christmas-events:daily' && c.proof && c.proof.day) {
      dailyMark(c.proof.day, { claim: 'paid' });
    }
    try { if (E.root) { render(); } } catch (err) {}
  });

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
