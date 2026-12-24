/* The home-page quiz cards print how many questions and how many parts each
   quiz has. Those two numbers used to be typed straight into index.html and had
   drifted a long way from the quiz data: FNAF said "20 سؤال • 2 أجزاء" while
   questions.js holds 15 + 15 in two parts, Avengers said 3 parts while its page
   offers 4, and Spider-Man said 3 while it has 8.

   The counts now come from assets/quiz-counts.json, which is GENERATED from
   questions.js by tools/gen-quiz-counts.mjs — run that whenever questions.js
   changes. It is a few KB instead of shipping the whole 655 KB questions.js to
   every visitor of the home page.

   Two things bit this file in the field, so both are handled here:

   1. The file was fetched as plain assets/quiz-counts.json, and the service
      worker answers a .json with cache first (service-worker.js, "الباقي"
      branch). A player who had the site cached kept the counts of an older
      deploy — FNAF "16 questions", The Nun 13, The Conjuring 19, Train to Busan
      17 — long after questions.js was regenerated. The request now carries a
      cache-busting token: the service worker steps aside for any URL with a
      query string, so the browser goes to the network, and the token is kept
      per tab so a session does not refetch the file on every page.

   2. The card key was matched against data-quiz-key only, and only exactly,
      then case-insensitively, then by a unique prefix. Cards whose attribute
      says "fnaf"/"thenun"/"traintobusan"/"rocky" while questions.js says
      "FNAF"/"TheNun"/"TrainToBusan"/"rockyelghalaba" only worked by luck, and a
      card without the attribute got nothing. The key is now resolved from the
      card's own link (Train to Busan Quiz.html) and the site's quiz catalog as
      well, and a card with no .quiz-card-meta gets one, so a markup gap can no
      longer hide the count.

   It sets data-ar / data-en as well, so the page's own language switch keeps
   working. */
(function () {
  'use strict';

  var TOKEN_KEY = 'pt-counts-token';

  /* one token per tab: a reload inside the same tab reuses the cached file, a
     new visit asks the network again, and neither can be answered by a service
     worker holding last month's numbers */
  function token() {
    try {
      var saved = sessionStorage.getItem(TOKEN_KEY);
      if (saved) return saved;
      var fresh = String(Date.now());
      sessionStorage.setItem(TOKEN_KEY, fresh);
      return fresh;
    } catch (e) {
      return String(Date.now());
    }
  }

  function normKey(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  /* card keys are the slugs the cards were written with (fnaf, squidgame,
     traintobusan, rocky); the counts file is keyed by the questions.js keys
     (FNAF, SquidGame, TrainToBusan, rockyelghalaba). Try the attribute as
     written, then case-insensitively, then the card's link, then the site's
     quiz catalog, then a unique prefix. */
  function resolveKey(cardKey, href, map) {
    var keys = Object.keys(map);
    var i;
    if (cardKey) {
      for (i = 0; i < keys.length; i++) if (keys[i] === cardKey) return keys[i];
      var wanted = String(cardKey).toLowerCase();
      for (i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === wanted) return keys[i];
    }

    var file = String(href || '').split('?')[0].split('#')[0].split('/').pop();
    var fromFile = normKey(file.replace(/\.html?$/i, '').replace(/quiz$/i, ''));
    if (fromFile) {
      for (i = 0; i < keys.length; i++) if (normKey(keys[i]) === fromFile) return keys[i];
      for (i = 0; i < keys.length; i++) if (normKey(keys[i]).indexOf(fromFile) === 0) return keys[i];
    }

    /* assets/data/quiz-catalog.js is the site's own file -> key list, and the
       pages that show these cards load it */
    var catalog = window.PT_QUIZ_CATALOG || [];
    for (i = 0; i < catalog.length; i++) {
      if (catalog[i] && String(catalog[i].file || '') === file && catalog[i].key) {
        for (var j = 0; j < keys.length; j++) if (keys[j] === catalog[i].key) return keys[j];
      }
    }

    if (cardKey) {
      var normalized = normKey(cardKey);
      for (i = 0; i < keys.length; i++) if (normKey(keys[i]) === normalized) return keys[i];
      var prefixed = keys.filter(function (key) { return normKey(key).indexOf(normalized) === 0; });
      if (prefixed.length === 1) return prefixed[0];
    }
    return null;
  }

  function label(counts, lang) {
    if (!counts || !counts.questions) return '';
    if (lang === 'en') {
      return counts.questions + ' questions' + (counts.parts ? ' · ' + counts.parts + ' parts' : '');
    }
    return counts.questions + ' سؤال' + (counts.parts ? ' • ' + counts.parts + ' أجزاء' : '');
  }

  function apply(map) {
    var lang;
    try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { lang = 'ar'; }
    var cards = document.querySelectorAll('.quiz-card');
    Array.prototype.forEach.call(cards, function (card) {
      var meta = card.querySelector('.quiz-card-meta');
      var counts = map[resolveKey(card.getAttribute('data-quiz-key'), card.getAttribute('href'), map)];
      var ar = label(counts, 'ar');
      if (!ar) return;
      if (!meta) {
        meta = document.createElement('span');
        meta.className = 'quiz-card-meta';
        card.appendChild(meta);
      }
      var en = label(counts, 'en');
      meta.setAttribute('data-ar', ar);
      meta.setAttribute('data-en', en);
      meta.textContent = lang === 'en' ? en : ar;
    });
  }

  function run() {
    if (!window.fetch) return;
    fetch('assets/quiz-counts.json?v=' + encodeURIComponent(token()), { cache: 'no-store' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) { if (data) apply(data.quizzes || data); })
      .catch(function () { /* the labels keep whatever the page shipped */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
