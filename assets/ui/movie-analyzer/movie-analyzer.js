/* ==========================================================================
   AI Movie Analyzer — front end only.
   There is no model and no backend in this repo: every number below is sample
   data in the shape the reference mock shows. The controls that do work are the
   ones that only touch the page (chips, carousel, prompt, mode, language).
   ========================================================================== */
(function () {
  'use strict';

  var POSTERS = 'assets/ui/movie-analyzer/';

  /* ---- sample data (static) ---- */
  var FILMS = [
    {
      ar: 'ولد رزق', en: 'Welad Rizk', conf: 88, coins: 250, poster: 'poster-1.jpg',
      tags: { ar: ['سرقة وتخطيط', 'مطاردات', 'إثارة'], en: ['Heist', 'Chases', 'Thriller'] }
    },
    {
      ar: 'كيرة والجن', en: 'Kira & El Gin', conf: 91, coins: 250, poster: 'poster-2.jpg',
      tags: { ar: ['تاريخي ملحمي', 'مقاومة', 'أكشن'], en: ['Period epic', 'Resistance', 'Action'] }
    },
    {
      ar: 'تراب الماس', en: 'Diamond Dust', conf: 94, coins: 250, poster: 'poster-3.jpg',
      tags: { ar: ['الجريمة', 'جريمة ملحمية', 'الغموض'], en: ['Crime', 'Saga', 'Mystery'] }
    },
    {
      ar: 'الفيل الأزرق ٢', en: 'The Blue Elephant 2', conf: 98, coins: 250, poster: 'poster-4.jpg',
      tags: { ar: ['الإثارة والصادمة', 'الغموض النفسي', 'الأساطير'], en: ['Thriller', 'Psychological', 'Folklore'] }
    },
    {
      ar: 'الجزيرة', en: 'The Island', conf: 96, coins: 250, poster: 'poster-5.jpg',
      tags: { ar: ['جريمة منظمة', 'أكشن', 'صراع'], en: ['Organized crime', 'Action', 'Conflict'] }
    },
    {
      ar: 'عمارة يعقوبيان', en: 'The Yacoubian Building', conf: 89, coins: 250, poster: 'poster-6.jpg',
      tags: { ar: ['دراما اجتماعية', 'رواية مقتبسة', 'فساد'], en: ['Social drama', 'Adaptation', 'Corruption'] }
    }
  ];

  /* ---- copy ---- */
  var I18N = {
    ar: {
      'brand.sub': 'محلل السينما بالذكاء الاصطناعي',
      'top.analyst': 'المحلل: كريم',
      'top.level': 'مستوى 48',
      'top.coins': 'عملة <b>14,520</b>',
      'top.energy': 'طاقة التحليل',
      'pill': 'محلل السينما بالذكاء الاصطناعي',
      'tools.gear': 'الإعدادات',
      'tools.bell': 'الإشعارات',
      'tools.library': 'المكتبة',
      'tools.history': 'تاريخ التحليلات',
      'tools.theme': 'تبديل المظهر',
      'nav.home': 'الرئيسية',
      'nav.analyze': 'تحليل الذكاء الاصطناعي',
      'nav.generate': 'توليد اختيار فوري',
      'nav.collections': 'المجموعات الذكية',
      'nav.leaders': 'المتصدرون',
      'nav.store': 'المتجر والجوائز',
      'nav.settings': 'الإعدادات',
      'side.rail': 'تصغير القائمة',
      'hero.demo': 'واجهة تجريبية',
      'hero.title': 'حلّل أي فيلم بالذكاء الاصطناعي وولّد <b>اختيارًا فوريًا</b>',
      'hero.sub': 'اكتب اسم فيلم، فكرة، أو مزيجًا من الحكايات المعقدة...',
      'hero.label': 'وصف الفيلم',
      'hero.ph': 'ابحث أو اكتب فكرتك: فيلم غموض مصري بنهاية صادمة غير متوقعة وتفاصيل تاريخية...',
      'hero.cta': 'تحليل ذكي',
      'genres.label': 'التصنيفات',
      'g1': 'أفلام تاريخية', 'g2': 'خيال علمي', 'g3': 'إثارة وغموض',
      'g4': 'السينما المصرية', 'g5': 'عصف ذهني', 'g6': 'نهاية صادمة',
      'g1x': 'Historical', 'g2x': 'Sci-Fi', 'g3x': 'Thriller',
      'g4x': 'Egyptian Cinema', 'g5x': 'Mind-Bending', 'g6x': 'Plot Twist Ending',
      'films.title': 'أحدث الأفلام المحللة وجاهزة للاختبارات',
      'films.prev': 'السابق', 'films.next': 'التالي', 'films.track': 'الأفلام المحللة',
      'film.cta': 'توليد اختيار فوري',
      'ring': 'ثقة AI',
      'stats.today': 'اختيارات مولدة اليوم',
      'stats.of': 'من 2,000',
      'stats.films': 'أفلام محللة',
      'stats.conf': 'متوسط الثقة',
      'ai.ready': 'الذكاء الاصطناعي: جاهز للاستخدام',
      'ai.speed': 'سرعة المعالجة < 1.2 ثانية',
      'hint.analyze': 'واجهة تجريبية: لا يوجد نموذج متصل بهذه الصفحة — التحليل يحتاج خادمًا.',
      'hint.film': 'أضفنا اسم الفيلم إلى مربع الوصف. التوليد نفسه يحتاج نموذجًا متصلًا.'
    },
    en: {
      'brand.sub': 'AI movie analyzer',
      'top.analyst': 'Analyst: Karim',
      'top.level': 'Level 48',
      'top.coins': '<b>14,520</b> coins',
      'top.energy': 'Analysis energy',
      'pill': 'cinema analyzer',
      'tools.gear': 'Settings',
      'tools.bell': 'Notifications',
      'tools.library': 'Library',
      'tools.history': 'Analysis history',
      'tools.theme': 'Toggle theme',
      'nav.home': 'Home',
      'nav.analyze': 'AI analysis',
      'nav.generate': 'Instant quiz',
      'nav.collections': 'Smart collections',
      'nav.leaders': 'Leaderboard',
      'nav.store': 'Store & rewards',
      'nav.settings': 'Settings',
      'side.rail': 'Collapse menu',
      'hero.demo': 'Demo UI',
      'hero.title': 'Analyze any film with AI and generate <b>a quiz instantly</b>',
      'hero.sub': 'Type a film title, an idea, or a mix of tangled plots...',
      'hero.label': 'Film description',
      'hero.ph': 'Search or type your idea: an Egyptian mystery with a shocking ending and period detail...',
      'hero.cta': 'Smart analyze',
      'genres.label': 'Genres',
      'g1': 'Historical', 'g2': 'Sci-Fi', 'g3': 'Thriller',
      'g4': 'Egyptian Cinema', 'g5': 'Mind-Bending', 'g6': 'Plot Twist Ending',
      'g1x': 'أفلام تاريخية', 'g2x': 'خيال علمي', 'g3x': 'إثارة وغموض',
      'g4x': 'السينما المصرية', 'g5x': 'عصف ذهني', 'g6x': 'نهاية صادمة',
      'films.title': 'Latest analyzed films, ready for quizzes',
      'films.prev': 'Previous', 'films.next': 'Next', 'films.track': 'Analyzed films',
      'film.cta': 'Generate quiz now',
      'ring': 'AI conf.',
      'stats.today': 'Quizzes generated today',
      'stats.of': 'of 2,000',
      'stats.films': 'Films analyzed',
      'stats.conf': 'Avg confidence',
      'ai.ready': 'AI: ready',
      'ai.speed': 'Processing < 1.2s',
      'hint.analyze': 'Demo UI: no model is connected to this page — analysis needs a backend.',
      'hint.film': 'Added the film to the prompt box. Generation itself needs a connected model.'
    }
  };

  var root = document.documentElement;
  var $ = function (sel) { return document.querySelector(sel); };
  var t = function (key) { return I18N[state.lang][key] || key; };

  var state = {
    lang: root.getAttribute('lang') === 'en' ? 'en' : 'ar',
    theme: root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  };

  /* ---------------- mode + language ---------------- */
  function syncModeControls() {
    var btns = document.querySelectorAll('.ma-seg button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-lang') === state.lang));
    }
    var moon = $('.ma-ico-moon');
    var sun = $('.ma-ico-sun');
    if (moon && sun) {
      moon.hidden = state.theme === 'light';
      sun.hidden = state.theme !== 'light';
    }
    var meta = $('#metaTheme');
    if (meta) meta.setAttribute('content', state.theme === 'light' ? '#F3F1FD' : '#0B0D14');
    document.title = state.lang === 'en'
      ? 'AI Movie Analyzer · Plot Twist'
      : 'محلل الأفلام بالذكاء الاصطناعي · Plot Twist';
  }

  function setTheme(mode) {
    state.theme = mode === 'light' ? 'light' : 'dark';
    if (window.PTMode && typeof window.PTMode.set === 'function') {
      window.PTMode.set(state.theme);
    } else {
      root.setAttribute('data-theme', state.theme);
      root.style.colorScheme = state.theme;
      try { localStorage.setItem('theme', state.theme); } catch (e) {}
    }
    syncModeControls();
  }

  function setLang(lang) {
    state.lang = lang === 'en' ? 'en' : 'ar';
    if (window.PTMode && typeof window.PTMode.setLang === 'function') {
      window.PTMode.setLang(state.lang);
    } else {
      root.setAttribute('lang', state.lang);
      root.setAttribute('dir', state.lang === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem('lang', state.lang); } catch (e) {}
    }
    paint();
  }

  /* ---------------- language paint ---------------- */
  function paint() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (I18N[state.lang][key]) nodes[i].textContent = I18N[state.lang][key];
    }
    var html = document.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < html.length; j++) {
      var hk = html[j].getAttribute('data-i18n-html');
      if (I18N[state.lang][hk]) html[j].innerHTML = I18N[state.lang][hk];
    }
    var ph = document.querySelectorAll('[data-i18n-ph]');
    for (var k = 0; k < ph.length; k++) {
      ph[k].setAttribute('placeholder', I18N[state.lang][ph[k].getAttribute('data-i18n-ph')]);
    }
    var aria = document.querySelectorAll('[data-i18n-aria]');
    for (var m = 0; m < aria.length; m++) {
      aria[m].setAttribute('aria-label', I18N[state.lang][aria[m].getAttribute('data-i18n-aria')]);
    }
    renderCards();
    syncModeControls();
    updateArrows();
  }

  /* ---------------- film cards ---------------- */
  function renderCards() {
    var track = $('#track');
    if (!track) return;
    var primary = state.lang === 'en' ? 'en' : 'ar';
    var secondary = state.lang === 'en' ? 'ar' : 'en';
    var out = '';

    FILMS.forEach(function (f, i) {
      var tags = f.tags[state.lang].map(function (tag) {
        return '<li>' + tag + '</li>';
      }).join('');

      out +=
        '<article class="ma-card">' +
          '<div class="ma-card__art">' +
            '<img src="' + POSTERS + f.poster + '" alt="" width="720" height="400" loading="lazy" decoding="async">' +
            '<span class="ma-card__coins">' +
              '<img src="assets/ui/coin-gold.png" alt="" width="16" height="16">+' + f.coins +
            '</span>' +
            '<div class="ma-card__ring" style="--conf:' + f.conf + '" role="img" ' +
                 'aria-label="' + f.conf + '% ' + t('ring') + '">' +
              '<em><b>' + f.conf + '%</b><i>' + t('ring') + '</i></em>' +
            '</div>' +
          '</div>' +
          '<div class="ma-perf" aria-hidden="true"></div>' +
          '<div class="ma-card__body">' +
            '<h3 class="ma-card__title"><b>' + f[primary] + '</b><span>' + f[secondary] + '</span></h3>' +
            '<ul class="ma-card__tags">' + tags + '</ul>' +
            '<button class="ma-card__cta" type="button" data-film="' + i + '">' +
              '<img src="' + POSTERS + 'ico-spark-fill.png" alt="" width="14" height="14">' +
              t('film.cta') +
            '</button>' +
          '</div>' +
        '</article>';
    });

    track.innerHTML = out;
  }

  /* ---------------- carousel ---------------- */
  function isRTL() {
    return (root.getAttribute('dir') || 'rtl') === 'rtl';
  }

  function step() {
    var card = document.querySelector('.ma-card');
    var gap = 14;
    return card ? card.getBoundingClientRect().width + gap : 278;
  }

  function updateArrows() {
    var track = $('#track');
    var prev = $('#prevBtn');
    var next = $('#nextBtn');
    if (!track || !prev || !next) return;
    var max = track.scrollWidth - track.clientWidth;
    var pos = Math.abs(track.scrollLeft);
    prev.disabled = pos < 4;
    next.disabled = pos > max - 4;
  }

  function scrollByStep(sign) {
    var track = $('#track');
    if (!track) return;
    var dir = isRTL() ? -1 : 1;
    track.scrollBy({ left: sign * dir * step(), behavior: 'smooth' });
  }

  /* ---------------- hint line ---------------- */
  var hintTimer = null;
  function showHint(text) {
    var box = $('#hint');
    var span = $('#hintText');
    if (!box || !span) return;
    span.textContent = text;
    box.classList.add('is-on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { box.classList.remove('is-on'); }, 7000);
  }

  /* ---------------- wiring ---------------- */
  function init() {
    // language + theme switches
    var seg = document.querySelector('.ma-seg');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-lang]');
        if (btn) setLang(btn.getAttribute('data-lang'));
      });
    }
    var themeBtn = $('#themeBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        setTheme(state.theme === 'light' ? 'dark' : 'light');
      });
    }

    // genre chips (multi-select)
    var genres = $('#genres');
    if (genres) {
      genres.addEventListener('click', function (e) {
        var chip = e.target.closest('.ma-genre');
        if (!chip) return;
        var on = chip.getAttribute('aria-pressed') === 'true';
        chip.setAttribute('aria-pressed', String(!on));
      });
    }

    // prompt
    var form = $('#promptForm');
    var prompt = $('#prompt');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        showHint(t('hint.analyze'));
      });
    }
    if (prompt) {
      prompt.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          showHint(t('hint.analyze'));
        }
      });
    }

    // card CTA fills the prompt (static data: nothing is generated)
    var track = $('#track');
    if (track) {
      track.addEventListener('click', function (e) {
        var btn = e.target.closest('.ma-card__cta');
        if (!btn) return;
        var film = FILMS[Number(btn.getAttribute('data-film'))];
        if (!film || !prompt) return;
        prompt.value = film[state.lang] + ' — ';
        prompt.focus();
        showHint(t('hint.film'));
      });
      track.addEventListener('scroll', updateArrows, { passive: true });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { scrollByStep(isRTL() ? 1 : -1); }
        if (e.key === 'ArrowRight') { scrollByStep(isRTL() ? -1 : 1); }
      });
    }

    var prev = $('#prevBtn');
    var next = $('#nextBtn');
    if (prev) prev.addEventListener('click', function () { scrollByStep(-1); });
    if (next) next.addEventListener('click', function () { scrollByStep(1); });

    // sidebar rail
    var railBtn = $('#railBtn');
    if (railBtn) {
      railBtn.addEventListener('click', function () {
        var app = $('#app');
        app.classList.toggle('is-rail');
        updateArrows();
      });
    }

    window.addEventListener('resize', updateArrows);
    window.addEventListener('storage', function (e) {
      if (e.key === 'theme') {
        state.theme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        syncModeControls();
      }
      if (e.key === 'lang') {
        state.lang = root.getAttribute('lang') === 'en' ? 'en' : 'ar';
        paint();
      }
    });

    paint();
    // fonts and posters change the card width slightly; settle the arrows after they land
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateArrows);
    }
    window.addEventListener('load', updateArrows);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
