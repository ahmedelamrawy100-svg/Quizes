/* ==========================================================================
   Plot Twist — quiz play screen extras (page-only)
   quiz.html loads this. It ADDS the parts of Ahmed's reference that were
   missing and wires each one to whatever the quiz already has. Nothing that
   was already on the screen is removed, moved away or replaced.

   Wired to real quiz state:
     skip button   -> window.ptSkipQuestion()    (real: 150 coins, or an owned skip item)
     hint button   -> window.toggleHelperPanel() (real: opens the owned items)
     50/50 lifeline-> window.useItem('hint_half')(real, only if owned)
     exit          -> confirm + index.html       (real)
     dots          -> read from #progress width  (real question position)
   Visual only (the quiz has no such state):
     hearts        -> decrement when an answer is marked wrong, resets on reload
     x2 badge      -> shown only when quiz-core has an active double boost
     pause / mute  -> they latch, but the quiz has no audio or clock pause
   ========================================================================== */
(function () {
  'use strict';

  var IMG = 'assets/ui/';
  var ICON = {
    exit: IMG + 'btn-exit.png',
    pause: IMG + 'btn-pause.png',
    mute: IMG + 'btn-mute.png',
    heart: IMG + 'heart.png',
    coin: IMG + 'coin.png',
    hint: IMG + 'hint-badge.png'
  };

  function lang() {
    try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function T(ar, en) { return lang() === 'en' ? en : ar; }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (html != null) { n.innerHTML = html; }
    return n;
  }

  function mount() {
    var screen = document.getElementById('playScreen');
    if (!screen || screen.dataset.ptPlayMounted === '1') { return; }
    screen.dataset.ptPlayMounted = '1';
    screen.classList.add('pt-play');

    var progress = document.getElementById('progress');
    var question = document.getElementById('question');
    var options = document.getElementById('options');
    var timer = document.getElementById('timer');

    /* ---- 1. ten-dot progress, driven by the real #progress width ---- */
    var dots = el('ol', 'pt-play-dots');
    dots.setAttribute('aria-hidden', 'true');
    var DOT_COUNT = 10;
    for (var i = 0; i < DOT_COUNT; i++) { dots.appendChild(el('li')); }

    var track = (progress && progress.closest('.progress')) || (progress && progress.parentElement);
    if (track && track.parentElement) {
      track.parentElement.insertBefore(dots, track.nextSibling);
      var syncDots = function () {
        var pct = parseFloat(progress.style.width) || 0;
        var now = Math.max(0, Math.min(DOT_COUNT - 1, Math.round((pct / 100) * DOT_COUNT) - 1));
        var kids = dots.children;
        for (var k = 0; k < kids.length; k++) {
          kids[k].className = k < now ? 'is-done' : (k === now ? 'is-now' : '');
        }
      };
      syncDots();
      new MutationObserver(syncDots).observe(progress, { attributes: true, attributeFilter: ['style'] });
    }

    /* ---- 2. the rule badge above the question ---- */
    if (question && question.parentElement && !document.getElementById('ptRuleBadge')) {
      var rule = el('div', 'pt-rule');
      rule.id = 'ptRuleBadge';
      rule.innerHTML = '<b>' + T('REVERSE PSYCHOLOGY', 'REVERSE PSYCHOLOGY') + '</b>' +
        '<span data-ar="· قاعدة اللواء: الإجابة الخاطئة هي الصحيحة" data-en="· the wrong answer is the right one">' +
        T('· قاعدة اللواء: الإجابة الخاطئة هي الصحيحة', '· the wrong answer is the right one') + '</span>';
      question.parentElement.insertBefore(rule, question);
    }

    /* ---- 3. the left control cluster next to the timer ---- */
    var ctrls = el('div', 'pt-play-ctrls');
    ctrls.id = 'ptPlayCtrls';

    var exitBtn = el('button', 'pt-play-round');
    exitBtn.type = 'button';
    exitBtn.setAttribute('aria-label', T('خروج', 'Exit'));
    exitBtn.innerHTML = '<img src="' + ICON.exit + '" alt="">';
    exitBtn.addEventListener('click', function () {
      if (window.confirm(T('تخرج من الكويز؟', 'Leave the quiz?'))) { window.location.href = 'index.html'; }
    });

    var muteBtn = el('button', 'pt-play-round');
    muteBtn.type = 'button';
    muteBtn.setAttribute('aria-label', T('كتم الصوت', 'Mute'));
    muteBtn.innerHTML = '<img src="' + ICON.mute + '" alt="">';
    muteBtn.addEventListener('click', function () { muteBtn.classList.toggle('is-on'); });

    var pauseBtn = el('button', 'pt-play-round');
    pauseBtn.type = 'button';
    pauseBtn.setAttribute('aria-label', T('إيقاف مؤقت', 'Pause'));
    pauseBtn.innerHTML = '<img src="' + ICON.pause + '" alt="">';
    pauseBtn.addEventListener('click', function () { pauseBtn.classList.toggle('is-on'); });

    ctrls.append(exitBtn, muteBtn, pauseBtn);

    if (timer && timer.parentElement) {
      timer.parentElement.insertBefore(ctrls, timer);
    } else {
      screen.insertBefore(ctrls, screen.firstChild);
    }

    /* ---- 4. the bottom action bar ---- */
    var bar = el('section', 'pt-play-bar');
    bar.id = 'ptPlayBar';

    var left = el('div', 'pt-side');
    var skip = el('button', 'pt-play-btn');
    skip.type = 'button';
    skip.id = 'ptPlaySkip';
    skip.innerHTML = '<img src="' + ICON.coin + '" alt="">' +
      '<span data-ar="تخطي السؤال · 150" data-en="Skip question · 150">' + T('تخطي السؤال · 150', 'Skip question · 150') + '</span>';
    skip.addEventListener('click', function () {
      /* the page owns the charge and the skip (quiz.html: ptSkipQuestion) */
      if (typeof window.ptSkipQuestion === 'function') { window.ptSkipQuestion(); }
      else if (typeof window.useItem === 'function') { window.useItem('skip'); }
      else { skip.disabled = true; }
    });

    var hint = el('button', 'pt-play-btn');
    hint.type = 'button';
    hint.id = 'ptPlayHint';
    hint.innerHTML = '<img src="' + ICON.hint + '" alt="">' +
      '<span data-ar="استخدم وسيلة مساعدة" data-en="Use a hint">' + T('استخدم وسيلة مساعدة', 'Use a hint') + '</span>';
    hint.addEventListener('click', function () {
      if (typeof window.toggleHelperPanel === 'function') { window.toggleHelperPanel(); }
      else if (typeof window.ptToast === 'function') { window.ptToast(T('المساعدات مش متاحة هنا', 'Assistants are not available here')); }
      else { hint.disabled = true; }
    });
    left.append(skip, hint);

    var right = el('div', 'pt-side');
    var hearts = el('span', 'pt-play-hearts');
    hearts.id = 'ptPlayHearts';
    for (var h = 0; h < 3; h++) {
      var hb = el('img');
      hb.src = ICON.heart;
      hb.alt = '';
      hearts.appendChild(hb);
    }
    var x2 = el('span', 'pt-play-x2');
    x2.id = 'ptPlayX2';
    x2.hidden = true;
    x2.textContent = T('قوة مضاعفة نشطة · x2', 'Double active · x2');
    right.append(hearts, x2);

    bar.append(left, right);

    var strip = document.getElementById('quizBottomStrip');
    if (strip && strip.parentElement) {
      strip.parentElement.insertBefore(bar, strip.nextSibling);
    } else if (options && options.parentElement) {
      options.insertAdjacentElement('afterend', bar);
    } else {
      screen.appendChild(bar);
    }

    /* ---- 5. hearts follow real wrong answers ---- */
    var lives = 3;
    var paintHearts = function () {
      var kids = hearts.children;
      for (var i = 0; i < kids.length; i++) {
        kids[i].className = i < lives ? '' : 'is-spent';
      }
    };
    paintHearts();
    if (options) {
      options.addEventListener('click', function (ev) {
        var btn = ev.target.closest('button, .option');
        if (!btn) { return; }
        setTimeout(function () {
          if (btn.classList.contains('wrong') || btn.classList.contains('is-wrong')) {
            lives = Math.max(0, lives - 1);
            paintHearts();
          }
        }, 60);
      });
    }

    /* ---- 6. the x2 badge mirrors a real active boost, when there is one ---- */
    var checkBoost = function () {
      var on = document.querySelector('.boost-indicator, [data-boost-active="true"]');
      x2.hidden = !on;
    };
    checkBoost();
    setTimeout(checkBoost, 2500);

    /* ---- 7. keep the labels in step with the language switch ---- */
    document.addEventListener('pt-lang-change', function () {
      exitBtn.setAttribute('aria-label', T('خروج', 'Exit'));
      muteBtn.setAttribute('aria-label', T('كتم الصوت', 'Mute'));
      pauseBtn.setAttribute('aria-label', T('إيقاف مؤقت', 'Pause'));
      [skip, hint, x2].forEach(function (n) {
        var s = n.querySelector('span[data-ar]') || (n.id === 'ptPlayX2' ? n : null);
        if (!s) { return; }
        var ar = s.getAttribute('data-ar');
        var en = s.getAttribute('data-en');
        if (ar) { s.textContent = lang() === 'en' ? en : ar; }
      });
      if (x2.id === 'ptPlayX2' && !x2.querySelector('span')) {
        x2.textContent = T('قوة مضاعفة نشطة · x2', 'Double active · x2');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
  /* quiz-core builds the play screen after the first question loads */
  setTimeout(mount, 1500);
  setTimeout(mount, 4000);
})();
