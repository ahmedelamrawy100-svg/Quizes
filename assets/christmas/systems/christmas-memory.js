/* ==========================================================================
   Boss Rush — Christmas World / system: christmas-memory
   "Santa's Memory": match the pairs. Registers one mount into the empty
   element the engine hands it and writes only inside that element.

   Interface (see PTChristmas contract):
     register('christmas-memory', {mount, update, unmount, page})
   Score: window.PTChristmas.reward({source, awardId, seasonId, score, proof})
   is called once on finish. It is the only door to a balance and it may
   refuse; the game carries on either way.

   Cost: DOM buttons only. No canvas, no images, no audio, no fonts.
   ========================================================================== */
(function () {
  'use strict';
  var ID = 'christmas-memory';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'memory.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'memory';
  /* the module's own URL, so a sheet can be added next to it when the engine
     did not load one (works on GitHub Pages sub-paths and on file://) */
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var ICONS = [
    { id: 'tree', ar: 'شجرة', en: 'Tree' },
    { id: 'gift', ar: 'هدية', en: 'Gift' },
    { id: 'snowman', ar: 'رجل تلج', en: 'Snowman' },
    { id: 'bell', ar: 'جرس', en: 'Bell' },
    { id: 'star', ar: 'نجمة', en: 'Star' },
    { id: 'candy', ar: 'عصا حلوى', en: 'Candy cane' },
    { id: 'stocking', ar: 'شراب', en: 'Stocking' },
    { id: 'bauble', ar: 'كرة', en: 'Bauble' },
    { id: 'reindeer', ar: 'رنة', en: 'Reindeer' },
    { id: 'candle', ar: 'شمعة', en: 'Candle' }
  ];
  var PAIRS = { easy: 4, normal: 6, hard: 8 };
  var PER_PAIR = 100, WRONG_COST = 10;
  var BEST_KEY = 'xmas.memory.best';

  var T = {
    ar: { title: 'ذاكرة سانتا', sub: 'اقلع الكروت وطابق كل شكلين. أقل حركات وأسرع وقت = نقاط أكتر.',
      pick: 'اختار الصعوبة', blurb: '٤ أزواج سهلة، ٦ متوسطة، ٨ صعبة. كل زوج ١٠٠ نقطة، وكل محاولة غلط تنقص ١٠.',
      easy: '4', normal: '6', hard: '8', mpairs: 'عدد الأزواج', start: 'ابدأ', best: 'أفضل نتيجة:',
      moves: 'حركات', pairs: 'أزواج', time: 'وقت', restart: 'من الأول', done: 'خلصت!',
      perfect: 'ذاكرة حديد!', again: 'العب تاني', pair: 'زوج صح! ', points: 'نقطة',
      wrong: 'مش زوج، جرّب تاني', faceDown: 'كارت مقفول', board: 'لوحة الذاكرة' },
    en: { title: "Santa's Memory", sub: 'Flip the cards and match each pair. Fewer moves and less time means more points.',
      pick: 'Pick a level', blurb: '4 pairs is easy, 6 normal, 8 hard. Each pair is 100 points, each wrong attempt takes 10.',
      easy: '4', normal: '6', hard: '8', mpairs: 'Pairs', start: 'Start', best: 'Best:',
      moves: 'Moves', pairs: 'Pairs', time: 'Time', restart: 'Restart', done: 'Cleared!',
      perfect: 'Perfect memory!', again: 'Play again', pair: 'Pair! ', points: 'points',
      wrong: 'Not a pair, try again', faceDown: 'Face-down card', board: 'Memory board' }
  };

  var S = { lang: 'ar', diff: 'normal', pairs: 6, deck: [], open: [], matched: 0, moves: 0,
            wrong: 0, busy: false, t0: 0, timer: null, seconds: 0, el: null, ctx: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return S.pairs * PER_PAIR; }
  function score() { return Math.max(0, S.matched * PER_PAIR - S.wrong * WRONG_COST); }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function q(sel) { return S.el ? S.el.querySelector(sel) : null; }
  function qa(sel) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(sel)) : []; }
  function screen(n) { qa('.m-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }

  /* the sprite is inline in the module: one copy, no request */
  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xmm-tree" viewBox="0 0 24 24"><path d="M12 2.5 6.8 9.4h2.6L5.4 15h13.2l-4-5.6h2.6z"/><path d="M12 15v5.5"/><path d="M9.6 20.5h4.8"/></symbol>' +
    '<symbol id="xmm-gift" viewBox="0 0 24 24"><path d="M3.6 9.6h16.8v3.2H3.6z"/><path d="M5 12.8h14v7.6H5z"/><path d="M12 9.6v10.8"/><path d="M12 9.6C10.2 9.6 7.8 9 7.8 7.2a2.2 2.2 0 0 1 4.2-1 2.2 2.2 0 0 1 4.2 1c0 1.8-2.4 2.4-4.2 2.4z"/></symbol>' +
    '<symbol id="xmm-snowman" viewBox="0 0 24 24"><circle cx="12" cy="16" r="4.8"/><circle cx="12" cy="9.2" r="3"/><path d="M9.2 5.6h5.6M9.6 5.6V4.2h4.8v1.4"/><path d="M10.8 8.8v.01M13.2 8.8v.01"/><path d="M4.4 12.4 7.4 14M19.6 12.4 16.6 14"/><path d="M12 12.2v3.6"/></symbol>' +
    '<symbol id="xmm-bell" viewBox="0 0 24 24"><path d="M6.6 16.4h10.8c-1.3-1.4-1.8-3-1.8-5.2a3.6 3.6 0 0 0-7.2 0c0 2.2-.5 3.8-1.8 5.2z"/><path d="M10.2 19a1.9 1.9 0 0 0 3.6 0"/><path d="M12 4.2V3"/></symbol>' +
    '<symbol id="xmm-star" viewBox="0 0 24 24"><path d="m12 3.2 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.4l5.9-.8z"/></symbol>' +
    '<symbol id="xmm-candy" viewBox="0 0 24 24"><path d="M8.6 15.4a3.4 3.4 0 1 1 4.8-4.8l3.4 3.4a3.4 3.4 0 1 0-4.8 4.8z"/><path d="M8.2 8.2 5.4 5.4M5.6 9.4 3.4 7.2"/><path d="m15.8 15.8 2.8 2.8M18.4 14.6l2.2 2.2"/></symbol>' +
    '<symbol id="xmm-stocking" viewBox="0 0 24 24"><path d="M9.4 3.4h5.2v6.2c0 2.4 1.4 3.6 2.6 4.6 1.6 1.3 1.4 4.2-.9 5-1.9.7-4-.2-5.6-1.6-1.9-1.6-3.3-3.6-3.3-6V3.4z"/><path d="M9.4 6.6h5.2"/></symbol>' +
    '<symbol id="xmm-bauble" viewBox="0 0 24 24"><path d="M12 6.6c3.1 0 5.4 2.6 5.4 6.2S15.1 20 12 20s-5.4-3.6-5.4-7.2S8.9 6.6 12 6.6z"/><path d="M10.4 6.4V4.6h3.2v1.8"/><path d="M9.6 11.4h4.8"/></symbol>' +
    '<symbol id="xmm-reindeer" viewBox="0 0 24 24"><path d="M12 8.6c2 0 3.4 1.6 3.4 3.8 0 3.4-1.4 6-3.4 6s-3.4-2.6-3.4-6c0-2.2 1.4-3.8 3.4-3.8z"/><path d="M9.4 8.2 7.4 5.6M7.4 5.6 5.4 5M7.4 5.6 6.8 3.6"/><path d="M14.6 8.2l2-2.6M16.6 5.6l2-.6M16.6 5.6l.6-2"/><path d="M10.6 11.4v.01M13.4 11.4v.01"/></symbol>' +
    '<symbol id="xmm-candle" viewBox="0 0 24 24"><path d="M10.4 10.6h3.2v9.8h-3.2z"/><path d="M12 10.4c1.3-1.4 1.3-3-.0-4.2-1.3 1.2-1.3 2.8 0 4.2z"/><path d="M8 20.4h8"/></symbol>' +
    '<symbol id="xmm-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3 1.8"/></symbol>' +
    '<symbol id="xmm-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '</svg>';

  function template() {
    return SPRITE +
    '<div class="m-panel m-screen" data-screen="start">' +
      '<div class="m-hero">' +
        '<svg class="m-art m-ico" aria-hidden="true"><use href="#xmm-snowman"/></svg>' +
        '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
        '<p class="m-note" data-i18n="mpairs" style="margin:0 0 6px"></p>' +
        '<div class="m-pick">' +
          '<button class="m-btn m-btn--ghost" type="button" data-diff="easy" data-i18n="easy"></button>' +
          '<button class="m-btn" type="button" data-diff="normal" data-i18n="normal"></button>' +
          '<button class="m-btn m-btn--ghost" type="button" data-diff="hard" data-i18n="hard"></button>' +
        '</div>' +
        '<button class="m-btn" type="button" data-act="start" data-i18n="start"></button>' +
        '<p class="m-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--m-gold);direction:ltr;display:inline-block">0</b></p>' +
      '</div>' +
    '</div>' +
    '<div class="m-panel m-screen" data-screen="play" hidden>' +
      '<div class="m-bar">' +
        '<span class="m-chip"><span data-i18n="moves"></span> <b data-moves>0</b></span>' +
        '<span class="m-chip"><span data-i18n="pairs"></span> <b data-pairs>0/6</b></span>' +
        '<span class="m-chip"><svg class="m-ico" aria-hidden="true"><use href="#xmm-clock"/></svg><b data-time>0:00</b></span>' +
      '</div>' +
      '<div class="m-board" data-board role="grid"></div>' +
      '<div class="m-foot"><p class="m-note" data-note>&nbsp;</p>' +
        '<button class="m-btn m-btn--ghost" type="button" data-act="quit" data-i18n="restart"></button></div>' +
    '</div>' +
    '<div class="m-panel m-screen" data-screen="result" hidden>' +
      '<div class="m-hero">' +
        '<svg class="m-art m-ico" aria-hidden="true"><use href="#xmm-trophy"/></svg>' +
        '<h2 data-res-title></h2><div class="m-score" data-res-score>0</div>' +
        '<div class="m-stats">' +
          '<div class="m-stat"><b data-res-moves>0</b><span data-i18n="moves"></span></div>' +
          '<div class="m-stat"><b data-res-time>0:00</b><span data-i18n="time"></span></div>' +
          '<div class="m-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
        '</div>' +
        '<button class="m-btn" type="button" data-act="again" data-i18n="again"></button>' +
      '</div>' +
    '</div>';
  }

  /* ---- game ------------------------------------------------------------ */
  function deal(pairs) {
    var pool = shuffle(ICONS.slice()).slice(0, pairs), deck = [];
    pool.forEach(function (ic, k) { deck.push({ ic: ic, key: k }); deck.push({ ic: ic, key: k }); });
    return shuffle(deck);
  }

  function renderBoard() {
    var b = q('[data-board]');
    if (!b) { return; }
    b.setAttribute('aria-label', L('board'));
    b.innerHTML = '';
    S.deck.forEach(function (card, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm-card';
      btn.setAttribute('data-i', String(i));
      btn.setAttribute('aria-label', L('faceDown'));
      btn.innerHTML = '<span class="m-face m-back"></span><span class="m-face m-front"><svg class="m-ico" aria-hidden="true"><use href="#xmm-' + card.ic.id + '"/></svg></span>';
      btn.addEventListener('click', function () { flip(i); });
      b.appendChild(btn);
    });
  }

  function startTimer() {
    stopTimer();
    S.timer = setInterval(function () {
      S.seconds = Math.floor((Date.now() - S.t0) / 1000);
      var el = q('[data-time]'); if (el) { el.textContent = mmss(S.seconds); }
    }, 500);
  }
  function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }

  function start(diff) {
    if (diff && PAIRS[diff]) { S.diff = diff; }
    S.pairs = PAIRS[S.diff];
    S.deck = deal(S.pairs);
    S.open = []; S.matched = 0; S.moves = 0; S.wrong = 0; S.busy = false;
    S.seconds = 0; S.t0 = Date.now();
    screen('play');
    renderBoard();
    q('[data-pairs]').textContent = '0/' + S.pairs;
    q('[data-moves]').textContent = '0';
    q('[data-time]').textContent = '0:00';
    q('[data-note]').innerHTML = '&nbsp;';
    startTimer();
    emit('start', { pairs: S.pairs, total: S.pairs * 2, max: maxScore() });
  }

  function flip(i) {
    if (S.busy || !S.deck[i]) { return; }
    var card = S.deck[i];
    var el = q('.m-card[data-i="' + i + '"]');
    if (!el || el.classList.contains('is-done') || el.classList.contains('is-flipped')) { return; }
    el.classList.add('is-flipped');
    el.setAttribute('aria-label', card.ic[S.lang]);
    S.open.push(i);
    if (S.open.length < 2) { return; }

    S.moves += 1;
    q('[data-moves]').textContent = String(S.moves);
    var a = S.deck[S.open[0]], b = S.deck[S.open[1]];
    var ea = q('.m-card[data-i="' + S.open[0] + '"]'), eb = q('.m-card[data-i="' + S.open[1] + '"]');

    if (a.key === b.key) {
      [ea, eb].forEach(function (e) { if (e) { e.classList.add('is-done'); e.disabled = true; } });
      S.matched += 1; S.open = [];
      q('[data-pairs]').textContent = S.matched + '/' + S.pairs;
      q('[data-note]').textContent = L('pair') + score() + ' ' + L('points');
      emit('score', { score: score(), max: maxScore(), matched: S.matched, pairs: S.pairs, moves: S.moves });
      if (S.matched === S.pairs) { finish(); }
    } else {
      S.wrong += 1; S.busy = true;
      [ea, eb].forEach(function (e) { if (e) { e.classList.add('is-wrong'); } });
      q('[data-note]').textContent = L('wrong');
      setTimeout(function () {
        [ea, eb].forEach(function (e) {
          if (!e) { return; }
          e.classList.remove('is-flipped', 'is-wrong');
          e.setAttribute('aria-label', L('faceDown'));
        });
        S.open = []; S.busy = false;
      }, 720);
    }
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({
        source: ID,
        awardId: 'memory-' + S.diff,
        seasonId: (st && st.start) || '',
        score: sc,
        proof: { pairs: S.pairs, moves: S.moves, wrong: S.wrong, seconds: S.seconds, max: maxScore() }
      });
    } catch (e) { /* a refused reward never breaks the game */ }
  }

  function finish() {
    stopTimer();
    S.seconds = Math.floor((Date.now() - S.t0) / 1000);
    var sc = score();
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-moves]').textContent = String(S.moves);
    q('[data-res-time]').textContent = mmss(S.seconds);
    q('[data-res-best]').textContent = String(best());
    q('[data-res-title]').textContent = S.wrong === 0 ? L('perfect') : L('done');
    emit('finish', { score: sc, max: maxScore(), moves: S.moves, wrong: S.wrong,
                     seconds: S.seconds, pairs: S.pairs, snowflakes: S.pairs });
    reward(sc);
  }

  function reset() {
    stopTimer();
    S.open = []; S.matched = 0; S.moves = 0; S.wrong = 0; S.busy = false;
    screen('start'); setBest();
    emit('reset', {});
  }

  function applyLang() {
    qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); });
    qa('.m-card').forEach(function (e) {
      var i = Number(e.getAttribute('data-i'));
      if (e.classList.contains('is-flipped') || e.classList.contains('is-done')) {
        if (S.deck[i]) { e.setAttribute('aria-label', S.deck[i].ic[S.lang]); }
      } else { e.setAttribute('aria-label', L('faceDown')); }
    });
    var b = q('[data-board]'); if (b) { b.setAttribute('aria-label', L('board')); }
    setBest();
  }

  function onClick(e) {
    var b = e.target.closest('[data-act],[data-diff]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-diff') || undefined); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-diff')) {
      qa('[data-diff]').forEach(function (x) { x.className = 'm-btn' + (x === b ? '' : ' m-btn--ghost'); });
      S.diff = b.getAttribute('data-diff');
    }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }

  /* ---- registration ---------------------------------------------------- */
  /* The engine normally loads the sheet with the module; if it did not, add it
     once here. Same href, so the browser does not fetch it twice. */
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-memory.css') !== -1;
    });
    if (found || !SELF) { return; }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-memory\.js.*$/, 'systems/christmas-memory.css');
    link.setAttribute('data-xm-sheet', ID);
    document.head.appendChild(link);
  }

  function mount(ctx) {
    if (!onOwnPage()) { return; }
    ensureSheet();
    S.ctx = ctx;
    S.el = ctx.el;
    S.lang = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    S.el.classList.add('xm-mem');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang();
    screen('start');
    S.pairs = PAIRS[S.diff];
    emit('ready', { max: maxScore() });
    qaHooks();
  }


  /* ---- QA only: inert without the query param -------------------------- */
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start(m[1] === 'result' ? 'easy' : 'normal');
      var keys = S.deck.map(function (c) { return c.key; }), first = {}, done = 0;
      if (m[1] === 'result') {
        for (var i = 0; i < keys.length; i++) {
          if (first[keys[i]] === undefined) { first[keys[i]] = i; }
          else { flip(first[keys[i]]); flip(i); }
        }
      } else {
        for (var j = 0; j < keys.length && done < 3; j++) {
          if (first[keys[j]] === undefined) { first[keys[j]] = j; }
          else { flip(first[keys[j]]); flip(j); done++; }
        }
        for (var k = 0; k < keys.length; k++) {
          var c = q('.m-card[data-i="' + k + '"]');
          if (c && !c.classList.contains('is-done')) { flip(k); break; }
        }
      }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('easy');
      var k2 = S.deck.map(function (c) { return c.key; }), f2 = {};
      for (var a = 0; a < k2.length; a++) {
        if (f2[k2[a]] === undefined) { f2[k2[a]] = a; }
        else { flip(f2[k2[a]]); flip(a); }
      }
      out.score = fin ? fin.score : 0;
      out.moves = fin ? fin.moves : 0;
      out.finishedEvent = !!fin;
      out.resultVisible = !q('[data-screen="result"]').hidden;
      out.ok = out.finishedEvent && out.moves === 4 && out.score === 400 && out.resultVisible;
      var el = document.createElement('p');
      el.id = 'xm-selftest'; el.textContent = 'SELFTEST ' + JSON.stringify(out);
      S.el.appendChild(el);
      document.title = (out.ok ? 'SELFTEST-OK ' : 'SELFTEST-FAIL ') + out.score + '/' + (fin ? fin.max : 0);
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
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/memory.html' });
  }
  /* exposed for the page's own self-test and for wiring checks */
  window.XmasGame = { id: ID, score: score, max: maxScore, start: start, reset: reset,
                      state: function () { return { score: score(), max: maxScore(), moves: S.moves, wrong: S.wrong,
                        matched: S.matched, pairs: S.pairs, seconds: S.seconds, best: best() }; },
                      _flip: flip, _deal: function () { return S.deck.map(function (c) { return c.key; }); } };
})();
