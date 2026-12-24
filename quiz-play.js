/* ==========================================================================
   Boss Rush — quiz play screen extras (page-only)
   quiz.html loads this. It ADDS the parts of Ahmed's reference that were
   missing and wires each one to whatever the quiz already has. Nothing quiz.html
   itself draws is removed, moved away or replaced.

   Wired to real quiz state:
     skip button   -> window.ptSkipQuestion()    (real: 150 coins, or an owned skip item)
     hint button   -> window.toggleHelperPanel() (real: opens the owned items)
     50/50 lifeline-> window.useItem('hint_half')(real, only if owned)
     exit          -> the site's own confirm, then index.html  (real)
     mute          -> window.ptSound: silences click/scare/tick, anything started
                      later and the spoken hint, and remembers the choice
     pause         -> window.ptQuizPause: stops the quiz clock where it is and
                      covers the screen, so resuming never costs the player time
     dots          -> read from #progress width  (real question position)
     x2 badge      -> shown only when the quiz has an active double boost

   Removed: the fixed "REVERSE PSYCHOLOGY / قاعدة اللواء" badge (it printed a rule
   that scoring does not follow) and the three hearts (they went grey on a wrong
   answer and meant nothing).
   ========================================================================== */
(function () {
  'use strict';

  var IMG = 'assets/ui/';
  var ICON = {
    exit: IMG + 'btn-exit.png',
    pause: IMG + 'btn-pause.png',
    mute: IMG + 'btn-mute.png',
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
    var options = document.getElementById('options');
    var timer = document.getElementById('timer');

    /* ---- 1. one dot per question, driven by the real #progress width ----
       the count comes from the page (window.ptQuestionTotal, set by
       quiz.html's loadQuestion) so a 16-question quiz shows 16 steps, not a
       fixed ten. The strip exists only while a quiz is running: before it
       starts and after it ends there is no question to point at. */
    var dots = el('ol', 'pt-play-dots');
    dots.setAttribute('aria-hidden', 'true');
    dots.hidden = true;
    var dotTotal = -1;
    var buildDots = function (total) {
      dots.innerHTML = '';
      for (var i = 0; i < total; i++) { dots.appendChild(el('li')); }
      dotTotal = total;
    };
    buildDots(0);

    var track = (progress && progress.closest('.progress')) || (progress && progress.parentElement);
    if (track && track.parentElement) {
      track.parentElement.insertBefore(dots, track.nextSibling);
      var syncDots = function () {
        var total = parseInt(window.ptQuestionTotal, 10) || 0;
        var running = total > 0 && !window.ptQuizFinished;
        if (!running) {
          if (dotTotal !== 0) { buildDots(0); }
          dots.hidden = true;
          return;
        }
        dots.hidden = false;
        if (total !== dotTotal) { buildDots(total); }
        var pct = parseFloat(progress.style.width) || 0;
        var now = Math.max(0, Math.min(dotTotal - 1, Math.round((pct / 100) * dotTotal)));
        var kids = dots.children;
        for (var k = 0; k < kids.length; k++) {
          kids[k].className = k < now ? 'is-done' : (k === now ? 'is-now' : '');
        }
      };
      syncDots();
      new MutationObserver(syncDots).observe(progress, { attributes: true, attributeFilter: ['style'] });
      /* the question count can arrive after the strip is mounted, and the first
         question's width may never change from 0%: keep the two in step */
      setInterval(syncDots, 800);
    }

    /* ---- 2. the left control cluster next to the timer ---- */
    var ctrls = el('div', 'pt-play-ctrls');
    ctrls.id = 'ptPlayCtrls';

    var exitBtn = el('button', 'pt-play-round');
    exitBtn.type = 'button';
    exitBtn.setAttribute('aria-label', T('خروج', 'Exit'));
    exitBtn.innerHTML = '<img src="' + ICON.exit + '" alt="">';
    exitBtn.addEventListener('click', function () {
      var question = T('تخرج من الكويز؟', 'Leave the quiz?');
      var answer = window.ptConfirm ? window.ptConfirm(question) : Promise.resolve(window.confirm(question));
      answer.then(function (ok) {
        if (ok) { window.location.href = 'index.html'; }
      });
    });

    var sound = window.ptSound || null;
    var muteBtn = el('button', 'pt-play-round');
    muteBtn.type = 'button';
    muteBtn.innerHTML = '<img src="' + ICON.mute + '" alt="">';
    var paintMute = function () {
      var on = sound ? sound.isMuted() : muteBtn.classList.contains('is-on');
      var label = on ? T('إلغاء كتم الصوت', 'Unmute') : T('كتم الصوت', 'Mute');
      muteBtn.classList.toggle('is-on', on);
      muteBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      muteBtn.setAttribute('aria-label', label);
      muteBtn.title = label;
    };
    paintMute();
    muteBtn.addEventListener('click', function () {
      if (sound) { sound.setMuted(!sound.isMuted()); }
      else { muteBtn.classList.toggle('is-on'); }
      paintMute();
    });

    /* the paused screen: window.ptQuizPause stops the clock, this layer covers
       the play screen so nothing can be answered by touch or by keyboard */
    var paused = false;
    var pauseLayer = el('div', 'pt-play-pause');
    pauseLayer.id = 'ptPlayPauseOverlay';
    pauseLayer.hidden = true;
    pauseLayer.setAttribute('role', 'dialog');
    pauseLayer.setAttribute('aria-modal', 'true');
    pauseLayer.innerHTML = '<div class="pt-play-pause-card">' +
      '<span class="pt-play-pause-badge"><img src="' + ICON.pause + '" alt=""></span>' +
      '<b class="pt-play-pause-title" data-ar="الكويز متوقف" data-en="Quiz paused">' + T('الكويز متوقف', 'Quiz paused') + '</b>' +
      '<span class="pt-play-pause-note" data-ar="الوقت واقف مستني ما ترجع. مفيش ثانية بتتحسب عليك." data-en="The clock is stopped until you come back. No seconds are counted against you.">' +
        T('الوقت واقف مستني ما ترجع. مفيش ثانية بتتحسب عليك.', 'The clock is stopped until you come back. No seconds are counted against you.') + '</span>' +
      '<button type="button" class="pt-play-pause-resume" id="ptPlayResume"><span data-ar="استكمال" data-en="Resume">' + T('استكمال', 'Resume') + '</span></button>' +
      '</div>';
    document.body.appendChild(pauseLayer);

    var pauseBtn = el('button', 'pt-play-round');
    pauseBtn.type = 'button';
    pauseBtn.innerHTML = '<img src="' + ICON.pause + '" alt="">';

    var paintPause = function () {
      var label = paused ? T('استكمال', 'Resume') : T('إيقاف مؤقت', 'Pause');
      pauseLayer.hidden = !paused;
      document.body.classList.toggle('pt-quiz-paused', paused);
      pauseBtn.classList.toggle('is-on', paused);
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', label);
      pauseBtn.title = label;
    };

    var setPaused = function (on) {
      paused = !!on;
      if (window.ptQuizPause) { window.ptQuizPause.set(paused); }
      paintPause();
      if (paused) {
        var resume = document.getElementById('ptPlayResume');
        if (resume) { try { resume.focus(); } catch (e) {} }
      }
    };

    paintPause();
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    pauseLayer.addEventListener('click', function (ev) {
      if (ev.target === pauseLayer) { setPaused(false); }
    });
    pauseLayer.querySelector('#ptPlayResume').addEventListener('click', function () { setPaused(false); });
    document.addEventListener('keydown', function (ev) {
      if (!paused) { return; }
      if (ev.key === 'Escape' || ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        setPaused(false);
      }
    }, true);
    /* the page can pause from its own side (an assistant item, a twist) */
    document.addEventListener('pt-quiz-pause', function (ev) {
      var on = !!(ev.detail && ev.detail.paused);
      if (on !== paused) { paused = on; paintPause(); }
    });

    /* the volume slider sits beside the site's own mute button: same setting,
       saved in 'pt_sound_volume', read by the sound engine on every page */
    if (window.ptSfx && window.ptSfx.mountControl) {
      var volCtl = window.ptSfx.mountControl(ctrls, { mode: 'volume', buttonClass: 'pt-play-round' });
      if (volCtl && volCtl.el) { volCtl.el.setAttribute('data-pt-sfx-ctl', '1'); }
    }

    ctrls.append(exitBtn, muteBtn, pauseBtn);

    if (timer && timer.parentElement) {
      timer.parentElement.insertBefore(ctrls, timer);
    } else {
      screen.insertBefore(ctrls, screen.firstChild);
    }

    /* ---- 3. the bottom action bar ---- */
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
    var x2 = el('span', 'pt-play-x2');
    x2.id = 'ptPlayX2';
    x2.hidden = true;
    x2.textContent = T('قوة مضاعفة نشطة · x2', 'Double active · x2');
    right.append(x2);

    bar.append(left, right);

    var strip = document.getElementById('quizBottomStrip');
    if (strip && strip.parentElement) {
      strip.parentElement.insertBefore(bar, strip.nextSibling);
    } else if (options && options.parentElement) {
      options.insertAdjacentElement('afterend', bar);
    } else {
      screen.appendChild(bar);
    }

    /* ---- 4. the x2 badge mirrors a real active boost, when there is one ---- */
    var checkBoost = function () {
      var on = document.querySelector('.boost-indicator, [data-boost-active="true"]');
      x2.hidden = !on;
    };
    checkBoost();
    setTimeout(checkBoost, 2500);

    /* ---- 5. keep the labels in step with the language switch ---- */
    document.addEventListener('pt-lang-change', function () {
      exitBtn.setAttribute('aria-label', T('خروج', 'Exit'));
      paintMute();
      paintPause();
      var resumeLabel = pauseLayer.querySelector('#ptPlayResume span[data-ar]');
      if (resumeLabel) { resumeLabel.textContent = T('استكمال', 'Resume'); }
      var note = pauseLayer.querySelector('.pt-play-pause-note[data-ar]');
      if (note) { note.textContent = T('الوقت واقف مستني ما ترجع. مفيش ثانية بتتحسب عليك.', 'The clock is stopped until you come back. No seconds are counted against you.'); }
      var pauseTitle = pauseLayer.querySelector('.pt-play-pause-title[data-ar]');
      if (pauseTitle) { pauseTitle.textContent = T('الكويز متوقف', 'Quiz paused'); }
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

  /* the play chrome belongs to a running quiz: it is built when one starts and
     put away when one ends, so the skip/hint bar, the coin chip and the dots are
     never on screen before the first question or after the last one */
  function quizRunning() {
    return (parseInt(window.ptQuestionTotal, 10) || 0) > 0 && !window.ptQuizFinished;
  }

  function setChrome(visible) {
    var bar = document.getElementById('ptPlayBar');
    if (bar) { bar.hidden = !visible; }
    var dots = document.querySelector('.pt-play-dots');
    if (dots) { dots.hidden = !visible; }
    /* pause/exit/mute belong to a running quiz too; the results screen keeps
       the page's own back button */
    var ctrls = document.getElementById('ptPlayCtrls');
    if (ctrls) { ctrls.hidden = !visible; }
  }

  document.addEventListener('pt-quiz-start', function () {
    mount();
    setChrome(true);
  });
  document.addEventListener('pt-quiz-end', function () {
    setChrome(false);
  });

  if (quizRunning()) {
    mount();
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { if (quizRunning()) { mount(); } });
  }
})();
