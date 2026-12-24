/* The home-page quiz cards print how many questions and how many parts each
   quiz has. Those two numbers used to be typed straight into index.html and had
   drifted a long way from the quiz data: FNAF said "20 سؤال • 2 أجزاء" while
   questions.js holds 15 + 15 in two parts, Avengers said 3 parts while its page
   offers 4, and Spider-Man said 3 while it has 8.

   The counts now come from assets/quiz-counts.json, which is GENERATED from
   questions.js by tools/gen-quiz-counts.mjs — run that whenever questions.js
   changes. It is a few KB instead of shipping the whole 655 KB questions.js to
   every visitor of the home page.

   This only touches .quiz-card-meta inside a .quiz-card that carries
   data-quiz-key, and it sets data-ar / data-en as well, so the page's own
   language switch keeps working. */
(function () {
  'use strict';

  /* card keys are the lower-case slugs the home page was written with
     (fnaf, squidgame, rocky); the counts file is keyed by the questions.js keys
     (FNAF, SquidGame, rockyelghalaba), so match exactly first, then
     case-insensitively, then by a unique prefix */
  function resolveKey(cardKey, map) {
    if (!cardKey) return null;
    var keys = Object.keys(map);
    var lower = String(cardKey).toLowerCase();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return keys[i];
    }
    var prefixed = keys.filter(function (key) {
      return key.toLowerCase().indexOf(lower) === 0;
    });
    return prefixed.length === 1 ? prefixed[0] : null;
  }

  function label(counts, lang) {
    if (!counts || !counts.questions) return '';
    if (lang === 'en') {
      return counts.questions + ' questions' + (counts.parts ? ' · ' + counts.parts + ' parts' : '');
    }
    return counts.questions + ' سؤال' + (counts.parts ? ' • ' + counts.parts + ' أجزاء' : '');
  }

  function apply(map) {
    var lang = (localStorage.getItem('lang') === 'en') ? 'en' : 'ar';
    var cards = document.querySelectorAll('.quiz-card[data-quiz-key]');
    Array.prototype.forEach.call(cards, function (card) {
      var meta = card.querySelector('.quiz-card-meta');
      if (!meta) return;
      var counts = map[resolveKey(card.getAttribute('data-quiz-key'), map)];
      var ar = label(counts, 'ar');
      var en = label(counts, 'en');
      if (!ar) return;
      meta.setAttribute('data-ar', ar);
      meta.setAttribute('data-en', en);
      meta.textContent = lang === 'en' ? en : ar;
    });
  }

  function run() {
    if (!window.fetch) return;
    fetch('assets/quiz-counts.json', { cache: 'no-cache' })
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
