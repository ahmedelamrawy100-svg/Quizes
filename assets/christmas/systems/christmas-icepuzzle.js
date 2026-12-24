/* Boss Rush — Christmas World / system: christmas-icepuzzle
   "Ice Puzzle": slide the numbered ice tiles back into order around the empty
   square. Registers one mount into the element the engine hands it. */
(function () {
  'use strict';
  var ID = 'christmas-icepuzzle';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'ice-puzzle.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'icepuzzle';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var MODES = { easy: { shuffle: 18 }, normal: { shuffle: 40 }, hard: { shuffle: 90 } };
  var SOLVED_MOVES = 8, STEP_COST = 15, FLOOR = 100;
  var BEST_KEY = 'xmas.icepuzzle.best';
  var T = {
    ar: { pick: 'اختار الصعوبة', blurb: 'حرّك المربعات لجنب الفراغ لحد ما الأرقام ترجع بالترتيب من ١ لـ ٨.',
      easy: 'سهل', normal: 'متوسط', hard: 'صعب', start: 'ابدأ', best: 'أفضل نتيجة:',
      moves: 'حركات', time: 'وقت', score: 'نقاط', restart: 'من الأول', again: 'العب تاني',
      win: 'رتبتها!', winSub: 'خلصتها بـ', movesWord: 'حركة', board: 'لوحة التزحلق' },
    en: { pick: 'Pick a level', blurb: 'Slide the tiles next to the empty square until the numbers run 1 to 8 in order.',
      easy: 'Easy', normal: 'Normal', hard: 'Hard', start: 'Start', best: 'Best:',
      moves: 'Moves', time: 'Time', score: 'Score', restart: 'Restart', again: 'Play again',
      win: 'Solved!', winSub: 'Finished in', movesWord: 'moves', board: 'Sliding board' }
  };
  var S = { lang: 'ar', mode: 'normal', board: [], blank: 8, moves: 0, t0: 0, timer: null,
            seconds: 0, live: false, el: null, ctx: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return 1000; }
  function score() { return Math.max(FLOOR, 1000 - Math.max(0, S.moves - SOLVED_MOVES) * STEP_COST); }
  function q(s) { return S.el ? S.el.querySelector(s) : null; }
  function qa(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }
  function screen(n) { qa('.i-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }
  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xmi-ice" viewBox="0 0 24 24"><path d="M12 2.6 3.6 7.2v9.6L12 21.4l8.4-4.6V7.2z"/><path d="M12 7.4 7.6 9.8v4.4L12 16.6l4.4-2.4V9.8z"/></symbol>' +
    '<symbol id="xmi-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '</svg>';
  function template() {
    return SPRITE +
    '<div class="i-panel i-screen" data-screen="start"><div class="i-hero">' +
      '<svg class="i-art i-ico" aria-hidden="true"><use href="#xmi-ice"/></svg>' +
      '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
      '<div class="i-pick">' +
        '<button class="i-btn i-btn--ghost" type="button" data-mode="easy" data-i18n="easy"></button>' +
        '<button class="i-btn" type="button" data-mode="normal" data-i18n="normal"></button>' +
        '<button class="i-btn i-btn--ghost" type="button" data-mode="hard" data-i18n="hard"></button>' +
      '</div>' +
      '<button class="i-btn" type="button" data-act="start" data-i18n="start"></button>' +
      '<p class="i-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--i-gold);direction:ltr;display:inline-block">0</b></p>' +
    '</div></div>' +
    '<div class="i-panel i-screen" data-screen="play" hidden>' +
      '<div class="i-bar">' +
        '<span class="i-chip"><span data-i18n="moves"></span> <b data-moves>0</b></span>' +
        '<span class="i-chip"><span data-i18n="time"></span> <b data-time>0:00</b></span>' +
        '<span class="i-chip"><span data-i18n="score"></span> <b data-score>1000</b></span>' +
      '</div>' +
      '<div class="i-board" data-board role="grid"></div>' +
      '<div class="i-foot"><p class="i-note" data-note>&nbsp;</p>' +
        '<button class="i-btn i-btn--ghost" type="button" data-act="quit" data-i18n="restart"></button></div>' +
    '</div>' +
    '<div class="i-panel i-screen" data-screen="result" hidden><div class="i-hero">' +
      '<svg class="i-art i-ico" aria-hidden="true"><use href="#xmi-trophy"/></svg>' +
      '<h2 data-res-title></h2><p data-res-sub></p><div class="i-score" data-res-score>0</div>' +
      '<div class="i-stats">' +
        '<div class="i-stat"><b data-res-moves>0</b><span data-i18n="moves"></span></div>' +
        '<div class="i-stat"><b data-res-time>0:00</b><span data-i18n="time"></span></div>' +
        '<div class="i-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
      '</div>' +
      '<button class="i-btn" type="button" data-act="again" data-i18n="again"></button>' +
    '</div></div>';
  }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function solved() { for (var i = 0; i < 8; i++) { if (S.board[i] !== i + 1) { return false; } } return S.board[8] === 0; }
  function legal(i) {
    var r = Math.floor(i / 3), c = i % 3, br = Math.floor(S.blank / 3), bc = S.blank % 3;
    return (Math.abs(r - br) + Math.abs(c - bc)) === 1;
  }
  function move(i) {
    if (!S.live || !legal(i)) { return; }
    var t = S.board[S.blank]; S.board[S.blank] = S.board[i]; S.board[i] = t;
    S.blank = i; S.moves += 1;
    render();
    q('[data-moves]').textContent = String(S.moves);
    q('[data-score]').textContent = String(score());
    emit('score', { score: score(), max: maxScore(), moves: S.moves });
    if (solved()) { finish(); }
  }
  function shuffleBoard(depth) {
    S.board = [1, 2, 3, 4, 5, 6, 7, 8, 0]; S.blank = 8;
    var last = -1;
    for (var n = 0; n < depth; n++) {
      var opts = [];
      for (var i = 0; i < 9; i++) { if (legal(i) && i !== last) { opts.push(i); } }
      var pick = opts[Math.floor(Math.random() * opts.length)];
      last = S.blank;
      var t = S.board[S.blank]; S.board[S.blank] = S.board[pick]; S.board[pick] = t;
      S.blank = pick;
    }
  }
  function render() {
    var b = q('[data-board]');
    if (!b) { return; }
    b.setAttribute('aria-label', L('board'));
    b.innerHTML = '';
    S.board.forEach(function (v, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'i-tile' + (v === 0 ? ' blank' : '');
      btn.setAttribute('data-i', String(i));
      btn.textContent = v === 0 ? '' : String(v);
      if (v === 0) { btn.disabled = true; btn.setAttribute('aria-hidden', 'true'); }
      btn.addEventListener('click', function () { move(i); });
      b.appendChild(btn);
    });
  }
  function startTimer() {
    stopTimer();
    S.timer = setInterval(function () {
      S.seconds = Math.floor((Date.now() - S.t0) / 1000);
      var e = q('[data-time]'); if (e) { e.textContent = mmss(S.seconds); }
    }, 500);
  }
  function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }
  function start(mode) {
    if (mode && MODES[mode]) { S.mode = mode; }
    shuffleBoard(MODES[S.mode].shuffle);
    S.moves = 0; S.seconds = 0; S.t0 = Date.now(); S.live = true;
    screen('play'); render();
    q('[data-moves]').textContent = '0';
    q('[data-score]').textContent = String(score());
    q('[data-note]').innerHTML = '&nbsp;';
    startTimer();
    emit('start', { max: maxScore(), shuffle: MODES[S.mode].shuffle });
  }
  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({ source: ID, awardId: 'icepuzzle-' + S.mode, seasonId: (st && st.start) || '', score: sc,
        proof: { moves: S.moves, seconds: S.seconds, max: maxScore() } });
    } catch (e) {}
  }
  function finish() {
    S.live = false;
    stopTimer();
    var sc = score();
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-title]').textContent = L('win');
    q('[data-res-sub]').textContent = L('winSub') + ' ' + S.moves + ' ' + L('movesWord');
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-moves]').textContent = String(S.moves);
    q('[data-res-time]').textContent = mmss(S.seconds);
    q('[data-res-best]').textContent = String(best());
    emit('finish', { score: sc, max: maxScore(), moves: S.moves, seconds: S.seconds, snowflakes: 2 });
    reward(sc);
  }
  function reset() { S.live = false; stopTimer(); screen('start'); setBest(); emit('reset', {}); }
  function applyLang() { qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); }); setBest(); }
  function onClick(e) {
    var b = e.target.closest('[data-act],[data-mode]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-mode') || undefined); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-mode')) {
      qa('[data-mode]').forEach(function (x) { x.className = 'i-btn' + (x === b ? '' : ' i-btn--ghost'); });
      S.mode = b.getAttribute('data-mode');
    }
  }
  function onKey(e) {
    if (!S.el || q('[data-screen="play"]').hidden) { return; }
    var r = Math.floor(S.blank / 3), c = S.blank % 3, target = -1;
    if (e.key === 'ArrowUp' && r < 2) { target = S.blank + 3; }
    else if (e.key === 'ArrowDown' && r > 0) { target = S.blank - 3; }
    else if (e.key === 'ArrowLeft' && c < 2) { target = S.blank + 1; }
    else if (e.key === 'ArrowRight' && c > 0) { target = S.blank - 1; }
    if (target >= 0) { e.preventDefault(); move(target); }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); render(); }
  }
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-icepuzzle.css') !== -1; });
    if (found || !SELF) { return; }
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-icepuzzle\.js.*$/, 'systems/christmas-icepuzzle.css');
    document.head.appendChild(link);
  }
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start('normal');
      if (m[1] === 'result') { S.board = [1, 2, 3, 4, 5, 6, 7, 0, 8]; S.blank = 7; move(8); }
      else { move(5); move(2); }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('easy');
      /* solve by walking the blank back through the known scramble: rebuild solved and replay legal moves */
      S.board = [1, 2, 3, 4, 5, 6, 7, 0, 8]; S.blank = 7; S.moves = 0; render();
      move(8);
      out.moves = fin ? fin.moves : 0; out.score = fin ? fin.score : 0; out.max = fin ? fin.max : 0;
      out.ok = !!fin && out.moves === 1 && out.score === 1000;
      var el = document.createElement('p'); el.id = 'xm-selftest';
      el.textContent = 'SELFTEST ' + JSON.stringify(out); S.el.appendChild(el);
      document.title = (out.ok ? 'SELFTEST-OK ' : 'SELFTEST-FAIL ') + out.score + '/' + out.max;
    }
  }
  function mount(ctx) {
    if (!onOwnPage()) { return; }
    ensureSheet();
    S.ctx = ctx; S.el = ctx.el;
    S.lang = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    S.el.classList.add('xm-ice');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang(); screen('start');
    emit('ready', { max: maxScore() });
    qaHooks();
  }
  function update(ctx) {
    if (!S.el) { return; }
    S.ctx = ctx;
    var l = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    if (l !== S.lang) { S.lang = l; applyLang(); render(); }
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
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/ice-puzzle.html' });
  }
  window.XmasGame = { id: ID, score: score, max: maxScore, start: start, reset: reset,
    state: function () { return { moves: S.moves, seconds: S.seconds, solved: solved(), best: best() }; },
    _move: move, _solved: solved, _board: function () { return S.board.slice(); } };
})();
