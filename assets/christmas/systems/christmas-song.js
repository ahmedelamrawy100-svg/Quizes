/* Boss Rush — Christmas World / system: christmas-song
   "Guess the Song": a few bars of a public-domain carol, played by the browser
   itself with Web Audio. No audio files, nothing to download, works offline.
   Registers one mount into the element the engine hands it. */
(function () {
  'use strict';
  var ID = 'christmas-song';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'guess-the-song.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'song';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var ROUNDS = 6, BASE = 100, ONE_PLAY_BONUS = 40;
  var BEST_KEY = 'xmas.song.best';
  var N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25 };
  var SONGS = [
    { id: 'jingle', ar: 'جينجل بيلز', en: 'Jingle Bells',
      notes: [['E4',1],['E4',1],['E4',2],['E4',1],['E4',1],['E4',2],['E4',1],['G4',1],['C4',1.5],['D4',0.5],['E4',4]] },
    { id: 'deck', ar: 'ديك ذا هولز', en: 'Deck the Halls',
      notes: [['G4',1],['F4',1],['E4',1],['D4',1],['C4',1],['C4',1],['D4',1],['E4',1],['E4',0.5],['D4',0.5],['D4',2]] },
    { id: 'tree', ar: 'يا شجرة الكريسماس', en: 'O Christmas Tree',
      notes: [['G4',1],['G4',1],['C5',2],['B4',1],['A4',1],['B4',2],['C5',1],['B4',1],['A4',1],['G4',1],['G4',1],['C5',2]] },
    { id: 'housetop', ar: 'أب أون ذا هاوس توب', en: 'Up on the Housetop',
      notes: [['C4',1],['C4',1],['F4',1],['F4',1],['F4',1],['E4',1],['D4',1],['D4',1],['C4',1],['F4',1],['G4',1],['A4',2]] },
    { id: 'nicholas', ar: 'جولي أولد سانت نيكولاس', en: 'Jolly Old Saint Nicholas',
      notes: [['G4',1],['E4',1],['E4',1],['G4',1],['E4',1],['E4',1],['G4',1],['A4',1],['G4',1],['E4',2],['D4',2]] },
    { id: 'wish', ar: 'ووي ويش يو', en: 'We Wish You a Merry Christmas',
      notes: [['C5',1],['F4',1],['F4',0.5],['G4',0.5],['F4',1],['E4',1],['D4',1],['C5',1],['C5',1],['F4',1],['F4',0.5],['G4',0.5],['F4',1],['E4',1],['D4',2]] }
  ];
  var T = {
    ar: { pick: 'اختار عدد الجولات', blurb: 'هتسمع أول كام نوتة من ترنيمة كريسماس معروفة. اختار اسمها. الجولة كلها ٦.',
      easy: '٤ جولات', normal: '٦ جولات', hard: '٦ جولات صعبة', start: 'ابدأ', best: 'أفضل نتيجة:',
      play: 'شغّل اللحن', replay: 'شغّله تاني', round: 'جولة', plays: 'تشغيل', score: 'نقاط',
      right: 'صح! +', wrong: 'غلط. الصح: ', next: 'التالي', result: 'النتيجة', again: 'العب تاني',
      correct: 'صح', total: 'جولات', done: 'خلصت', perfect: 'ودن موسيقية!', audioOff: 'المتصفح مش سامح بالصوت، دوس على الزرار تاني' },
    en: { pick: 'Pick the number of rounds', blurb: 'You hear the first few notes of a well-known carol. Pick its name.',
      easy: '4 rounds', normal: '6 rounds', hard: '6 rounds hard', start: 'Start', best: 'Best:',
      play: 'Play the tune', replay: 'Play again', round: 'Round', score: 'Score',
      right: 'Right! +', wrong: 'Wrong. It was: ', next: 'Next', result: 'Result', again: 'Play again',
      correct: 'Correct', total: 'Rounds', done: 'Done', perfect: 'A good ear!', audioOff: 'The browser blocked the sound, press the button again' }
  };
  var S = { lang: 'ar', rounds: 6, list: [], i: 0, score: 0, correct: 0, plays: 0, answered: false,
            ctxAudio: null, el: null, ctx: null, timer: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return S.rounds * (BASE + ONE_PLAY_BONUS); }
  function q(s) { return S.el ? S.el.querySelector(s) : null; }
  function qa(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }
  function screen(n) { qa('.q-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xms2-note" viewBox="0 0 24 24"><circle cx="7" cy="17" r="2.6"/><circle cx="17" cy="15" r="2.6"/><path d="M9.6 17V6.4l10-2v10.2"/></symbol>' +
    '<symbol id="xms2-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '</svg>';
  function template() {
    return SPRITE +
    '<div class="q-panel q-screen" data-screen="start"><div class="q-hero">' +
      '<svg class="q-art q-ico" aria-hidden="true"><use href="#xms2-note"/></svg>' +
      '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
      '<div class="q-pick">' +
        '<button class="q-btn q-btn--ghost" type="button" data-mode="easy" data-i18n="easy"></button>' +
        '<button class="q-btn" type="button" data-mode="normal" data-i18n="normal"></button>' +
        '<button class="q-btn q-btn--ghost" type="button" data-mode="hard" data-i18n="hard"></button>' +
      '</div>' +
      '<button class="q-btn" type="button" data-act="start" data-i18n="start"></button>' +
      '<p class="q-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--q-gold);direction:ltr;display:inline-block">0</b></p>' +
    '</div></div>' +
    '<div class="q-panel q-screen" data-screen="play" hidden>' +
      '<div class="q-bar">' +
        '<span class="q-chip"><span data-i18n="round"></span> <b data-round>1/6</b></span>' +
        '<span class="q-chip"><span data-i18n="plays"></span> <b data-plays>0</b></span>' +
        '<span class="q-chip"><span data-i18n="score"></span> <b data-score>0</b></span>' +
      '</div>' +
      '<div class="q-hero" style="padding:6px 0 10px">' +
        '<button class="q-btn" type="button" data-act="play" data-i18n="play"></button>' +
      '</div>' +
      '<ul class="q-opts" data-opts></ul>' +
      '<div class="q-foot"><p class="q-note" data-feedback>&nbsp;</p>' +
        '<button class="q-btn" type="button" data-act="next" hidden data-i18n="next"></button></div>' +
    '</div>' +
    '<div class="q-panel q-screen" data-screen="result" hidden><div class="q-hero">' +
      '<svg class="q-art q-ico" aria-hidden="true"><use href="#xms2-trophy"/></svg>' +
      '<h2 data-res-title></h2><div class="q-score" data-res-score>0</div>' +
      '<div class="q-stats">' +
        '<div class="q-stat"><b data-res-correct>0</b><span data-i18n="correct"></span></div>' +
        '<div class="q-stat"><b data-res-total>0</b><span data-i18n="total"></span></div>' +
        '<div class="q-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
      '</div>' +
      '<button class="q-btn" type="button" data-act="again" data-i18n="again"></button>' +
    '</div></div>';
  }

  /* ---- sound: a triangle oscillator per note, no files ------------------ */
  function audio() {
    if (S.ctxAudio) { return S.ctxAudio; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return null; }
    try { S.ctxAudio = new AC(); } catch (e) { return null; }
    return S.ctxAudio;
  }
  function playSong(song) {
    var ac = audio();
    if (!ac) { return false; }
    try { if (ac.state === 'suspended') { ac.resume(); } } catch (e) {}
    var t = ac.currentTime + 0.06, beat = 0.42;
    song.notes.forEach(function (n) {
      var f = N[n[0]]; if (!f) { return; }
      var dur = n[1] * beat;
      var osc = ac.createOscillator(), g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, dur * 0.92));
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + dur);
      t += dur;
    });
    S.plays += 1;
    var p = q('[data-plays]'); if (p) { p.textContent = String(S.plays); }
    var b = q('[data-act="play"]'); if (b) { b.textContent = L('replay'); }
    return true;
  }

  function build(n) {
    var pool = shuffle(SONGS.slice()).slice(0, n);
    return pool.map(function (song) {
      var others = shuffle(SONGS.filter(function (s) { return s.id !== song.id; })).slice(0, 3);
      var opts = shuffle([song].concat(others));
      return { song: song, opts: opts, right: opts.indexOf(song) };
    });
  }

  function start(mode) {
    if (mode === 'easy') { S.rounds = 4; } else { S.rounds = 6; }
    S.list = build(Math.min(S.rounds, SONGS.length));
    S.rounds = S.list.length;
    S.i = 0; S.score = 0; S.correct = 0; S.answered = false;
    screen('play');
    emit('start', { rounds: S.rounds, max: maxScore() });
    render();
  }

  function render() {
    var item = S.list[S.i];
    if (!item) { finish(); return; }
    S.answered = false; S.plays = 0;
    q('[data-round]').textContent = (S.i + 1) + '/' + S.rounds;
    q('[data-plays]').textContent = '0';
    q('[data-score]').textContent = String(S.score);
    q('[data-feedback]').innerHTML = '&nbsp;';
    q('[data-act="next"]').hidden = true;
    var pb = q('[data-act="play"]'); pb.textContent = L('play');
    var ul = q('[data-opts]');
    ul.innerHTML = '';
    item.opts.forEach(function (s, idx) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'q-opt'; b.setAttribute('data-idx', String(idx));
      var k = document.createElement('span'); k.className = 'k'; k.textContent = String(idx + 1);
      var sp = document.createElement('span'); sp.textContent = s[S.lang];
      b.appendChild(k); b.appendChild(sp);
      b.addEventListener('click', function () { answer(idx); });
      li.appendChild(b); ul.appendChild(li);
    });
  }

  function answer(idx) {
    if (S.answered || !S.list[S.i]) { return; }
    S.answered = true;
    var item = S.list[S.i];
    var ok = idx === item.right;
    var gained = ok ? BASE + (S.plays <= 1 ? ONE_PLAY_BONUS : 0) : 0;
    S.score += gained; if (ok) { S.correct += 1; }
    qa('.q-opt').forEach(function (b) {
      b.disabled = true;
      var i = Number(b.getAttribute('data-idx'));
      if (i === item.right) { b.classList.add('is-ok'); }
      else if (i === idx) { b.classList.add('is-bad'); }
    });
    q('[data-score]').textContent = String(S.score);
    q('[data-feedback]').textContent = ok ? L('right') + gained : L('wrong') + item.song[S.lang];
    var nx = q('[data-act="next"]');
    nx.textContent = (S.i === S.rounds - 1) ? L('result') : L('next');
    nx.hidden = false;
    emit('score', { score: S.score, max: maxScore(), round: S.i + 1, rounds: S.rounds, correct: S.correct });
  }

  function next() {
    if (!S.answered) { return; }
    S.i += 1;
    if (S.i >= S.rounds) { finish(); return; }
    render();
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({ source: ID, awardId: 'song', seasonId: (st && st.start) || '', score: sc,
        proof: { correct: S.correct, rounds: S.rounds, max: maxScore() } });
    } catch (e) {}
  }

  function finish() {
    var sc = S.score;
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-correct]').textContent = String(S.correct);
    q('[data-res-total]').textContent = String(S.rounds);
    q('[data-res-best]').textContent = String(best());
    q('[data-res-title]').textContent = S.correct === S.rounds ? L('perfect') : L('done');
    emit('finish', { score: sc, max: maxScore(), correct: S.correct, rounds: S.rounds, snowflakes: S.correct });
    reward(sc);
  }

  function reset() { screen('start'); setBest(); emit('reset', {}); }
  function applyLang() { qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); }); setBest(); }
  function onClick(e) {
    var b = e.target.closest('[data-act],[data-mode]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-mode') || undefined); }
    else if (act === 'play') { if (S.list[S.i]) { playSong(S.list[S.i].song); } }
    else if (act === 'next') { next(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-mode')) {
      qa('[data-mode]').forEach(function (x) { x.className = 'q-btn' + (x === b ? '' : ' q-btn--ghost'); });
      S.mode = b.getAttribute('data-mode');
    }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang();
      var item = S.list[S.i];
      if (item && !q('[data-screen="play"]').hidden) {
        qa('.q-opt').forEach(function (b) {
          var i = Number(b.getAttribute('data-idx'));
          if (item.opts[i]) { b.lastChild.textContent = item.opts[i][S.lang]; }
        });
      }
    }
  }
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-song.css') !== -1; });
    if (found || !SELF) { return; }
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-song\.js.*$/, 'systems/christmas-song.css');
    document.head.appendChild(link);
  }
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start('normal');
      if (m[1] === 'result') { while (S.i < S.rounds) { answer(S.list[S.i].right); next(); } }
      else { answer(S.list[S.i].right); }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('normal');
      while (S.i < S.rounds) { answer(S.list[S.i].right); next(); }
      out.correct = fin ? fin.correct : 0; out.score = fin ? fin.score : 0; out.max = fin ? fin.max : 0;
      out.ok = !!fin && out.correct === 6 && out.score === out.max;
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
    S.el.classList.add('xm-song');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang(); screen('start');
    emit('ready', { max: maxScore() });
    qaHooks();
  }
  function update(ctx) {
    if (!S.el) { return; }
    S.ctx = ctx;
    var l = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    if (l !== S.lang) { S.lang = l; applyLang(); }
  }
  function unmount() {
    if (S.el) { S.el.removeEventListener('click', onClick); S.el.innerHTML = ''; }
    document.removeEventListener('pt-lang-change', onLangChange);
    try { if (S.ctxAudio && S.ctxAudio.close) { S.ctxAudio.close(); } } catch (e) {}
    S.ctxAudio = null; S.el = null; S.ctx = null;
  }
  /* ---- game registry for the world and the Daily Challenge ------------- */
  window.PTChristmasGames = window.PTChristmasGames || {};
  window.PTChristmasGames.list = function () {
    var base = [
      { id: 'trivia', url: 'xmas/games/trivia.html' }, { id: 'memory', url: 'xmas/games/memory.html' },
      { id: 'gifthunt', url: 'xmas/games/gift-hunt.html' }, { id: 'snowball', url: 'xmas/games/snowball.html' },
      { id: 'reindeer', url: 'xmas/games/reindeer.html' }, { id: 'icepuzzle', url: 'xmas/games/ice-puzzle.html' },
      { id: 'riddles', url: 'xmas/games/riddles.html' }, { id: 'song', url: 'xmas/games/guess-the-song.html' }
    ];
    return base.map(function (g) {
      var p = null;
      try { p = (window.PTChristmas && typeof window.PTChristmas.page === 'function') ? window.PTChristmas.page(g.id) : null; } catch (e) {}
      return { id: g.id, url: p || g.url };
    });
  };
  if (window.PTChristmas && typeof window.PTChristmas.register === 'function') {
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/guess-the-song.html' });
  }
  window.XmasGame = { id: ID, score: function () { return S.score; }, max: maxScore, start: start, reset: reset,
    state: function () { return { score: S.score, correct: S.correct, rounds: S.rounds, best: best() }; },
    _answer: function (i) { answer(i); }, _next: next, _right: function () { return S.list[S.i] ? S.list[S.i].right : -1; },
    _play: function () { return playSong(S.list[S.i].song); } };
})();
