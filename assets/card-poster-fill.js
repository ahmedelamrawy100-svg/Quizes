/* Every card in a grid is the same size, the poster is never cropped, and the
   space a contained poster leaves at the sides is filled with a blurred, darkened
   copy of that same poster instead of an empty band.

   The poster image itself stays the sharp, contained one; this file only adds the
   backdrop behind it, built from the image's own src, so nothing has to be
   retyped per card and a new quiz card picks it up automatically. */
(function () {
  'use strict';

  function backdropFor(src) {
    var el = document.createElement('span');
    el.className = 'pt-poster-fill';
    el.setAttribute('aria-hidden', 'true');
    el.style.backgroundImage = 'url("' + String(src).replace(/"/g, '%22') + '")';
    return el;
  }

  /* home page and library: <span class="quiz-card-media"><img class="quiz-card-poster" src=…></span> */
  function fillHomeCards() {
    var cards = document.querySelectorAll('.quiz-card-media');
    Array.prototype.forEach.call(cards, function (media) {
      if (media.querySelector('.pt-poster-fill')) return;
      var img = media.querySelector('.quiz-card-poster, img');
      if (!img) return;
      var src = img.getAttribute('src');
      if (!src) return;
      media.insertBefore(backdropFor(src), img);
      media.classList.add('has-poster-fill');
    });
  }

  /* quiz pages: quiz-core.js turns the card's background poster into <img class="quiz-card-art"> */
  function fillQuizCards() {
    var arts = document.querySelectorAll('.quiz-card.has-art .quiz-card-art');
    Array.prototype.forEach.call(arts, function (img) {
      var card = img.closest('.quiz-card');
      if (!card || card.querySelector('.pt-poster-fill')) return;
      var src = img.getAttribute('src');
      if (!src) return;
      card.insertBefore(backdropFor(src), img);
      card.classList.add('has-poster-fill');
    });
  }

  function run() {
    fillHomeCards();
    fillQuizCards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  /* the quiz card art is added after its image loads, so catch that too */
  window.addEventListener('load', run);
  document.addEventListener('pt:perkchanged', run);
  setTimeout(run, 600);
  setTimeout(run, 1600);
})();
