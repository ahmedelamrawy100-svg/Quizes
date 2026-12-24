/* ==========================================================================
   Boss Rush — Christmas World / system: christmas-trivia
   Ten to twenty questions about Christmas and New Year. Registers one mount
   into the empty element the engine hands it; writes only inside it.

   Cost: DOM only. No canvas, no images, no audio, no fonts, no libraries.
   ========================================================================== */
(function () {
  'use strict';
  var ID = 'christmas-riddles';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'riddles.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'riddles';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var COUNTS = { easy: 6, normal: 12, long: 20 };
  var PER_Q = 45, BASE = 100, SPEED = 0, SPEED_WINDOW = 8;
  var BEST_KEY = 'xmas.riddles.best';

  var T = {
    ar: { title: 'ألغاز الكريسماس', ready: 'جاهز؟',
      blurb: '١٢ لغز، ٤ اختيارات، ٤٥ ثانية للغز. كل حل صح ١٠٠ نقطة.',
      easy: '٦', normal: '١٢', long: 'كلهم', qcount: 'عدد الألغاز', start: 'ابدأ', best: 'أفضل نتيجة:',
      question: 'سؤال', score: 'نقاط', next: 'التالي', result: 'النتيجة', again: 'العب تاني',
      correct: 'صح', questions: 'أسئلة', right: 'صح! +', timeUp: 'خلص الوقت. الصح: ',
      notQuite: 'غلط. الصح: ', legendary: 'أسطورة!', nice: 'تمام!', goodTry: 'محاولة كويسة' },
    en: { title: 'Christmas Riddles', ready: 'Ready?',
      blurb: '12 riddles, 4 choices, 45 seconds each. Every one you solve is 100 points.',
      easy: '6', normal: '12', long: 'All', qcount: 'Riddles', start: 'Start', best: 'Best:',
      question: 'Question', score: 'Score', next: 'Next', result: 'Result', again: 'Play again',
      correct: 'Correct', questions: 'Questions', right: 'Right! +', timeUp: 'Time up. Answer: ',
      notQuite: 'Not quite. Answer: ', legendary: 'Legendary!', nice: 'Nice run!', goodTry: 'Good try' }
  };

  var BANK = [
  {q:["أنا بترمي هدايا في الشرابات ومش بتشاف. مين أنا؟","I drop gifts into stockings and I am never seen. Who am I?"],o:[["سانتا","Santa"],["الثلج","Snow"],["الملِك","The King"],["التنين","The dragon"]],a:0},
  {q:["أنا بقف في الحكاية ومش بسيح. مين أنا؟","I stand in the snow and never melt in a story. Who am I?"],o:[["رجل التلج","A snowman"],["الشمعة","A candle"],["النجمة","A star"],["الجرس","A bell"]],a:0},
  {q:["بتتعلق على الباب، دايرة خضرا وحواليها أحمر. إيه هي؟","Hung on a door, green and round with red dots. What is it?"],o:[["إكليل","A wreath"],["شراب","A stocking"],["طاقية","A hat"],["كيس","A sack"]],a:0},
  {q:["ليها عصاية معقوفة وألوان ملفوفة. إيه هي؟","It has a hooked stick and stripes that twist. What is it?"],o:[["عصا حلوى","A candy cane"],["شمعة","A candle"],["قلم","A pencil"],["مسمار","A nail"]],a:0},
  {q:["بتنور وتسيح وهي قصيرة العمر. إيه هي؟","It lights, it melts, and it is short-lived. What is it?"],o:[["شمعة","A candle"],["نجمة","A star"],["جرس","A bell"],["كرة","A bauble"]],a:0},
  {q:["بتقع من السما ومفيش منها اتنين شكلهم واحد. إيه هي؟","It falls from the sky and no two are alike. What is it?"],o:[["رقاقة تلج","A snowflake"],["مطرة","A raindrop"],["نجمة","A star"],["ورقة","A leaf"]],a:0},
  {q:["بيتزلج على التلج وبيجرّه كلاب أو رنة. إيه هو؟","It slides over snow, pulled by dogs or reindeer. What is it?"],o:[["زحافة","A sled"],["عربية","A cart"],["قارب","A boat"],["دراجة","A bike"]],a:0},
  {q:["بيتفتح كل يوم في ديسمبر، وساعات جواه شوكولاتة. إيه هو؟","It opens once a day in December, sometimes with chocolate inside. What is it?"],o:[["تقويم الأدفنت","An Advent calendar"],["مفكرة","A diary"],["علبة","A box"],["كتاب","A book"]],a:0},
  {q:["بيتغنى على الأبواب في الكريسماس. إيه هو؟","It is sung at doorsteps at Christmas. What is it?"],o:[["كارول","A carol"],["نكتة","A joke"],["قصة","A story"],["خطبة","A speech"]],a:0},
  {q:["قرمزي وبيتاكل، وبيتبني منه بيت صغير. إيه هو؟","Crimson and edible, and small houses are built from it. What is it?"],o:[["زنجبيل","Gingerbread"],["تلج","Snow"],["خشب","Wood"],["حجر","Stone"]],a:0},
  {q:["بيتنطط على سطح البيت ومحدش بيشوفه غير في الحكايات. مين هو؟","He lands on the roof and is only seen in stories. Who is he?"],o:[["سانتا","Santa"],["برامبل","Bramble"],["كرمبوس","Krampus"],["تينسل","Tinsel"]],a:0},
  {q:["أنا اللي بعدّ الهدايا المنسوخة في عالم الكريسماس. مين أنا؟","I count the copied gifts in Christmas World. Who am I?"],o:[["كرمبوس","Krampus"],["نوفا","Nova"],["باف","Puff"],["الملك المتجمد","The Frozen King"]],a:0}
];

  var S = { lang: 'ar', diff: 'normal', count: 10, list: [], i: 0, score: 0, correct: 0,
            answered: false, left: PER_Q, timer: null, qStart: 0, runStart: 0, el: null, ctx: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return S.count * (BASE + SPEED); }
  function q(sel) { return S.el ? S.el.querySelector(sel) : null; }
  function qa(sel) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(sel)) : []; }
  function screen(n) { qa('.q-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }

  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xmt-tree" viewBox="0 0 24 24"><path d="M12 2.5 6.8 9.4h2.6L5.4 15h13.2l-4-5.6h2.6z"/><path d="M12 15v5.5"/><path d="M9.6 20.5h4.8"/></symbol>' +
    '<symbol id="xmt-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3 1.8"/></symbol>' +
    '<symbol id="xmt-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '<symbol id="xmt-gift" viewBox="0 0 24 24"><path d="M3.6 9.6h16.8v3.2H3.6z"/><path d="M5 12.8h14v7.6H5z"/><path d="M12 9.6v10.8"/><path d="M12 9.6C10.2 9.6 7.8 9 7.8 7.2a2.2 2.2 0 0 1 4.2-1 2.2 2.2 0 0 1 4.2 1c0 1.8-2.4 2.4-4.2 2.4z"/></symbol>' +
    '<symbol id="xmt-snowman" viewBox="0 0 24 24"><circle cx="12" cy="16" r="4.8"/><circle cx="12" cy="9.2" r="3"/><path d="M9.2 5.6h5.6M9.6 5.6V4.2h4.8v1.4"/><path d="M10.8 8.8v.01M13.2 8.8v.01"/><path d="M4.4 12.4 7.4 14M19.6 12.4 16.6 14"/><path d="M12 12.2v3.6"/></symbol>' +
    '</svg>';

  function template() {
    return SPRITE +
    '<div class="q-panel q-screen" data-screen="start">' +
      '<div class="q-hero">' +
        '<svg class="q-art q-ico" aria-hidden="true"><use href="#xmt-tree"/></svg>' +
        '<h2 data-i18n="ready"></h2><p data-i18n="blurb"></p>' +
        '<p class="q-note" data-i18n="qcount" style="margin:0 0 6px"></p>' +
        '<div class="q-pick">' +
          '<button class="q-btn q-btn--ghost" type="button" data-diff="easy" data-i18n="easy"></button>' +
          '<button class="q-btn" type="button" data-diff="normal" data-i18n="normal"></button>' +
          '<button class="q-btn q-btn--ghost" type="button" data-diff="long" data-i18n="long"></button>' +
        '</div>' +
        '<button class="q-btn" type="button" data-act="start" data-i18n="start"></button>' +
        '<p class="q-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--q-gold);direction:ltr;display:inline-block">0</b></p>' +
      '</div>' +
    '</div>' +
    '<div class="q-panel q-screen" data-screen="play" hidden>' +
      '<div class="q-bar">' +
        '<span class="q-chip"><span data-i18n="question"></span> <b data-qnum>1/10</b></span>' +
        '<span class="q-chip"><svg class="q-ico" aria-hidden="true"><use href="#xmt-clock"/></svg><b data-time>20</b></span>' +
        '<span class="q-chip"><span data-i18n="score"></span> <b data-score>0</b></span>' +
      '</div>' +
      '<div class="q-progress"><i data-prog></i></div>' +
      '<p class="q-text" data-qtext></p>' +
      '<ul class="q-opts" data-opts></ul>' +
      '<div class="q-foot"><p class="q-note" data-feedback>&nbsp;</p>' +
        '<button class="q-btn" type="button" data-act="next" hidden data-i18n="next"></button></div>' +
    '</div>' +
    '<div class="q-panel q-screen" data-screen="result" hidden>' +
      '<div class="q-hero">' +
        '<svg class="q-art q-ico" data-res-icon aria-hidden="true"><use href="#xmt-trophy"/></svg>' +
        '<h2 data-res-title></h2><div class="q-score" data-res-score>0</div>' +
        '<div class="q-stats">' +
          '<div class="q-stat"><b data-res-correct>0</b><span data-i18n="correct"></span></div>' +
          '<div class="q-stat"><b data-res-total>0</b><span data-i18n="questions"></span></div>' +
          '<div class="q-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
        '</div>' +
        '<button class="q-btn" type="button" data-act="again" data-i18n="again"></button>' +
      '</div>' +
    '</div>';
  }

  function build(n) {
    var pool = shuffle(BANK.slice()), list = [];
    while (list.length < n) { list = list.concat(pool.slice(0, n - list.length)); }
    return list.map(function (item) {
      var opts = item.o.map(function (pair, idx) { return { pair: pair, right: idx === item.a }; });
      shuffle(opts);
      return { q: item.q, opts: opts, right: opts.findIndex(function (o) { return o.right; }) };
    });
  }

  function start(diff) {
    if (diff && COUNTS[diff]) { S.diff = diff; }
    S.count = COUNTS[S.diff];
    S.list = build(S.count);
    S.i = 0; S.score = 0; S.correct = 0; S.answered = false;
    S.runStart = Date.now();
    screen('play');
    emit('start', { total: S.count, max: maxScore() });
    render();
  }

  function render() {
    var item = S.list[S.i];
    if (!item) { finish(); return; }
    S.answered = false; S.left = PER_Q; S.qStart = Date.now();
    q('[data-qnum]').textContent = (S.i + 1) + '/' + S.count;
    q('[data-score]').textContent = String(S.score);
    q('[data-prog]').style.width = Math.round((S.i / S.count) * 100) + '%';
    q('[data-qtext]').textContent = item.q[S.lang === 'en' ? 1 : 0];
    q('[data-feedback]').innerHTML = '&nbsp;';
    q('[data-act="next"]').hidden = true;
    var ul = q('[data-opts]');
    ul.innerHTML = '';
    item.opts.forEach(function (o, idx) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'q-opt'; b.setAttribute('data-idx', String(idx));
      var k = document.createElement('span'); k.className = 'k'; k.textContent = String(idx + 1);
      var s = document.createElement('span'); s.textContent = o.pair[S.lang === 'en' ? 1 : 0];
      b.appendChild(k); b.appendChild(s);
      b.addEventListener('click', function () { answer(idx); });
      li.appendChild(b); ul.appendChild(li);
    });
    startTimer();
  }

  function startTimer() {
    stopTimer();
    S.timer = setInterval(function () {
      S.left -= 0.25;
      if (S.left <= 0) { S.left = 0; tick(); answer(-1); return; }
      tick();
    }, 250);
  }
  function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }
  function tick() { var e = q('[data-time]'); if (e) { e.textContent = String(Math.ceil(S.left)); } }

  function answer(idx) {
    if (S.answered || !S.list[S.i]) { return; }
    S.answered = true;
    stopTimer();
    var item = S.list[S.i];
    var secs = Math.min(PER_Q, (Date.now() - S.qStart) / 1000);
    var ok = idx === item.right, gained = 0;
    if (ok) {
      gained = BASE + Math.max(0, Math.round(SPEED * Math.max(0, (SPEED_WINDOW - secs) / SPEED_WINDOW)));
      S.score += gained; S.correct += 1;
    }
    qa('.q-opt').forEach(function (b) {
      b.disabled = true;
      var i = Number(b.getAttribute('data-idx'));
      if (i === item.right) { b.classList.add('is-ok'); }
      else if (i === idx) { b.classList.add('is-bad'); }
    });
    q('[data-score]').textContent = String(S.score);
    var fb = q('[data-feedback]'), right = item.opts[item.right].pair[S.lang === 'en' ? 1 : 0];
    if (ok) { fb.textContent = L('right') + gained; }
    else if (idx === -1) { fb.textContent = L('timeUp') + right; }
    else { fb.textContent = L('notQuite') + right; }
    var next = q('[data-act="next"]');
    next.textContent = (S.i === S.count - 1) ? L('result') : L('next');
    next.hidden = false;
    try { next.focus({ preventScroll: true }); } catch (e) {}
    emit('score', { score: S.score, max: maxScore(), question: S.i + 1, total: S.count, correct: S.correct });
  }

  function next() {
    if (!S.answered) { return; }
    S.i += 1;
    if (S.i >= S.count) { finish(); return; }
    render();
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({
        source: ID, awardId: 'riddles-' + S.diff, seasonId: (st && st.start) || '', score: sc,
        proof: { correct: S.correct, total: S.count, max: maxScore(), durationMs: Date.now() - S.runStart }
      });
    } catch (e) { /* a refused reward never breaks the game */ }
  }

  function finish() {
    stopTimer();
    var max = maxScore();
    saveBest(S.score); setBest();
    screen('result');
    q('[data-res-score]').textContent = String(S.score);
    q('[data-res-correct]').textContent = String(S.correct);
    q('[data-res-total]').textContent = String(S.count);
    q('[data-res-best]').textContent = String(best());
    var pct = max ? S.score / max : 0;
    q('[data-res-title]').textContent = pct >= 0.8 ? L('legendary') : pct >= 0.5 ? L('nice') : L('goodTry');
    var use = q('[data-res-icon] use');
    if (use) { use.setAttribute('href', pct >= 0.8 ? '#xmt-trophy' : pct >= 0.5 ? '#xmt-tree' : '#xmt-snowman'); }
    emit('finish', { score: S.score, max: max, correct: S.correct, total: S.count,
                     durationMs: Date.now() - S.runStart, snowflakes: S.correct });
    reward(S.score);
  }

  function reset() {
    stopTimer();
    S.i = 0; S.score = 0; S.correct = 0; S.answered = false;
    screen('start'); setBest();
    emit('reset', {});
  }

  function applyLang() {
    qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); });
    setBest();
    var item = S.list[S.i];
    if (item && !q('[data-screen="play"]').hidden) {
      q('[data-qtext]').textContent = item.q[S.lang === 'en' ? 1 : 0];
      qa('.q-opt').forEach(function (b) {
        var i = Number(b.getAttribute('data-idx'));
        if (item.opts[i]) { b.lastChild.textContent = item.opts[i].pair[S.lang === 'en' ? 1 : 0]; }
      });
    }
  }

  function onClick(e) {
    var b = e.target.closest('[data-act],[data-diff]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-diff') || undefined); }
    else if (act === 'next') { next(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-diff')) {
      qa('[data-diff]').forEach(function (x) { x.className = 'q-btn' + (x === b ? '' : ' q-btn--ghost'); });
      S.diff = b.getAttribute('data-diff');
    }
  }
  function onKey(e) {
    if (!S.el || q('[data-screen="play"]').hidden) { return; }
    if (e.key >= '1' && e.key <= '4') {
      var b = q('.q-opt[data-idx="' + (Number(e.key) - 1) + '"]');
      if (b && !b.disabled) { b.click(); }
    } else if (e.key === 'Enter' && !q('[data-act="next"]').hidden) { next(); }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }

  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-riddles.css') !== -1;
    });
    if (found || !SELF) { return; }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-riddles\.js.*$/, 'systems/christmas-riddles.css');
    link.setAttribute('data-xm-sheet', ID);
    document.head.appendChild(link);
  }

  function mount(ctx) {
    if (!onOwnPage()) { return; }
    ensureSheet();
    S.ctx = ctx; S.el = ctx.el;
    S.lang = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    S.el.classList.add('xm-riddles');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang();
    screen('start');
    S.count = COUNTS[S.diff];
    emit('ready', { max: maxScore() });
    qa_hooks();
  }


  /* ---- QA only: inert without the query param -------------------------- */
  function qa_hooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      if (m[1] === 'result') {
        start('easy');
        for (var i = 0; i < COUNTS.easy; i++) { answer(i % 5 === 3 ? -1 : S.list[S.i].right); next(); }
      } else {
        start('normal');
        answer(S.list[S.i].right); next();
        answer((S.list[S.i].right + 1) % 4);
      }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('easy');
      for (var j = 0; j < COUNTS.easy; j++) { answer(S.list[S.i].right); next(); }
      out.score = fin ? fin.score : 0;
      out.max = COUNTS.easy * (BASE + SPEED);
      out.correct = fin ? fin.correct : 0;
      out.finishedEvent = !!fin;
      out.resultVisible = !S.el.querySelector('[data-screen="result"]').hidden;
      out.ok = out.finishedEvent && out.correct === COUNTS.easy && out.score === out.max && out.resultVisible;
      var el = document.createElement('p');
      el.id = 'xm-selftest'; el.textContent = 'SELFTEST ' + JSON.stringify(out);
      S.el.appendChild(el);
      document.title = (out.ok ? 'SELFTEST-OK ' : 'SELFTEST-FAIL ') + out.score + '/' + out.max;
    }
  }

  function update(ctx) {
    if (!S.el) { return; }
    S.ctx = ctx;
    var l = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    if (l !== S.lang) { S.lang = l; applyLang(); }
  }

  function unmount() {
    stopTimer();
    if (S.el) { S.el.removeEventListener('click', onClick); S.el.innerHTML = ''; }
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pt-lang-change', onLangChange);
    S.el = null; S.ctx = null;
  }


  /* ---- game registry for the world and the Daily Challenge ------------- */
  /* One list of every game this build ships, so a card can build a Play link
     without hardcoding a path. PTChristmas.page(id) wins when the engine knows
     a registered page; the url here is the fallback. */
  window.PTChristmasGames = window.PTChristmasGames || {};
  window.PTChristmasGames.list = function () {
    var base = [
      { id: 'trivia', url: 'xmas/games/trivia.html' },
      { id: 'memory', url: 'xmas/games/memory.html' },
      { id: 'gifthunt', url: 'xmas/games/gift-hunt.html' },
      { id: 'snowball', url: 'xmas/games/snowball.html' },
      { id: 'reindeer', url: 'xmas/games/reindeer.html' },
      { id: 'icepuzzle', url: 'xmas/games/ice-puzzle.html' },
      { id: 'riddles', url: 'xmas/games/riddles.html' },
      { id: 'song', url: 'xmas/games/guess-the-song.html' }
    ];
    return base.map(function (g) {
      var p = null;
      try { p = (window.PTChristmas && typeof window.PTChristmas.page === 'function') ? window.PTChristmas.page(g.id) : null; } catch (e) {}
      return { id: g.id, url: p || g.url };
    });
  };

  if (window.PTChristmas && typeof window.PTChristmas.register === 'function') {
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/riddles.html' });
  }
  window.XmasGame = { id: ID, score: function () { return S.score; }, max: maxScore, start: start, reset: reset,
    state: function () { return { score: S.score, max: maxScore(), correct: S.correct, total: S.count,
      index: S.i, finished: !!(S.el && !q('[data-screen="result"]').hidden), best: best() }; },
    _answer: function (idx) { answer(typeof idx === 'number' ? idx : -1); },
    _next: next,
    _right: function () { return S.list[S.i] ? S.list[S.i].right : -1; } };
})();
