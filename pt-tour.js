/* ==========================================================================
   Plot Twist — the first-run guided tour (pt-tour.js)
   One shared script. Include it with a single line on any page that carries
   the main navigation:
       <script src="pt-tour.js" defer></script>

   What it does: on a visitor's first arrival it walks five or six small cards
   over the real page — the main nav, the quizzes, the rooms, the season pass,
   the shop and the account chip — each card anchored to the element that
   actually leads there on this page. The element gets a highlight ring; the
   card only takes clicks on its own buttons, so the page behind stays usable.

   Seen once, then never again: the flag lives in localStorage 'pt_tour_seen'.
   Replay: the "جولة الموقع / Site tour" button this script adds to the account
   menu (Settings → Quick Links), or window.PTTour.start(true), or ?tour=1.

   Copy goes through the site's own language switch: window.PTLang.t(ar, en)
   when that file is loaded, otherwise localStorage 'lang' (the key the site
   already writes). Nothing here touches quizzes, coins or page logic.
   ========================================================================== */
(function () {
  'use strict';

  if (window.top !== window.self) { return; }          // never inside an embed
  if (window.PTTour) { return; }

  var SEEN_KEY = 'pt_tour_seen';
  var SEEN_VALUE = 'v1';
  var MIN_STEPS = 3;                                   // fewer than this: not a tour
  var STYLE_ID = 'pt-tour-style';
  var ROOT_ID = 'pt-tour-root';
  var REPLAY_ID = 'pt-tour-replay';

  /* ---- copy ------------------------------------------------------------- */
  function lang() {
    try {
      if (window.PTLang && window.PTLang.current) { return window.PTLang.current(); }
      return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
    } catch (e) { return 'ar'; }
  }
  function t(ar, en) { return lang() === 'en' ? en : ar; }

  /* Each step: the section it explains, and every element on the site that
     leads there, best first. The first one visible on this page wins; a step
     with no visible target is skipped, never pointed at nothing. */
  var STEPS = [
    {
      key: 'nav',
      ar: 'القائمة دي فيها الموقع كله — من هنا تروح لأي حاجة.',
      en: 'This menu holds the whole site — every section starts from here.',
      targets: ['#mainContent .navbar', '.navbar', '#sideMenu', '.ptb-bar', '.side-nav', '.sp-top']
    },
    {
      key: 'quizzes',
      ar: 'دي الكويزات: اختار فيلم أو مسلسل وابدأ على طول.',
      en: 'These are the quizzes: pick a film or a series and start right away.',
      targets: ['#cards-container', '.grid-container', '#sideMenu a[href="library.html"]', 'a[href="library.html"]', '.quiz-card']
    },
    {
      key: 'rooms',
      ar: 'غرف اللعب: اعمل غرفة وابعت الكود لأصحابك يلعبوا معاك.',
      en: 'Game rooms: open a room, send the code, and your friends join you.',
      targets: ['#sideMenu a[href="rooms.html"]', '.pt-cta', '.ptb-nav a[href="rooms.html"]', 'a[href="rooms.html"]']
    },
    {
      key: 'season',
      ar: 'تذاكر الموسم: مكافآت الموسم وتقدّمك فيه — من هنا.',
      en: 'Season pass: this season\'s rewards and your progress, from here.',
      targets: ['#sideMenu a[href="season-pass.html"]', 'group:season-pass.html', '.sp-tools', 'a[href="season-pass.html"]']
    },
    {
      key: 'shop',
      ar: 'المتجر: هنا تصرف الكوينز اللي جمعتها.',
      en: 'The shop: this is where you spend the coins you collected.',
      targets: ['#sideMenu a[href="shop.html"]', '#navCoinDisplay', '.side-nav a[href="shop.html"]', 'a[href="shop.html"]']
    },
    {
      key: 'account',
      ar: 'حسابك: مستواك وكوينزك وبروفايلك — من هنا.',
      en: 'Your account: level, coins and profile, from here.',
      targets: ['#railTop', '.mobile-tabbar a[href="profile.html"]', '#sideUser', '#barLevel', '#sideMenu a[href="profile.html"]', 'group:profile.html', 'a[href="profile.html"]']
    }
  ];

  /* ---- small helpers ---------------------------------------------------- */
  function seen() {
    try { return localStorage.getItem(SEEN_KEY) === SEEN_VALUE; } catch (e) { return false; }
  }
  function markSeen() {
    try { localStorage.setItem(SEEN_KEY, SEEN_VALUE); } catch (e) {}
  }
  function clearSeen() {
    try { localStorage.removeItem(SEEN_KEY); } catch (e) {}
  }

  function usable(el) {
    if (!el || !el.getBoundingClientRect) { return false; }
    /* a closed <details> keeps its children's layout boxes in Chrome, so a box
       test alone would point at something nobody can see */
    if (typeof el.checkVisibility === 'function') {
      try {
        if (!el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) { return false; }
      } catch (e) {}
    }
    var r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) { return false; }
    var cs;
    try { cs = window.getComputedStyle(el); } catch (e) { return false; }
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) { return false; }
    /* a closed off-canvas drawer still has a box, just parked outside the view */
    if (r.right <= 1 || r.left >= window.innerWidth - 1) { return false; }
    return true;
  }

  /* 'group:<page>' points at the menu group that holds that link, for the
     sections the drawer keeps folded until someone opens them */
  function groupSummary(href) {
    var link = document.querySelector('#sideMenu a[href="' + href + '"]');
    if (!link || !link.closest) { return null; }
    var d = link.closest('details');
    return d ? d.querySelector('summary') : null;
  }

  function findTarget(step) {
    for (var i = 0; i < step.targets.length; i++) {
      if (step.targets[i].indexOf('group:') === 0) {
        var g = groupSummary(step.targets[i].slice(6));
        if (usable(g)) { return g; }
        continue;
      }
      var list;
      try { list = document.querySelectorAll(step.targets[i]); } catch (e) { continue; }
      for (var j = 0; j < list.length; j++) {
        if (usable(list[j])) { return list[j]; }
      }
    }
    return null;
  }

  /* ---- styles ----------------------------------------------------------- */
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) { return; }
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#pt-tour-root{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font-family:"Cairo","Segoe UI",system-ui,-apple-system,sans-serif}',
      '#pt-tour-root *{box-sizing:border-box}',
      '.pttour-ring{position:fixed;border:2px solid #8B5CF6;border-radius:12px;pointer-events:none;',
      'box-shadow:0 0 0 4px rgba(139,92,246,.20),0 0 26px rgba(139,92,246,.55);',
      'transition:top .18s ease,left .18s ease,width .18s ease,height .18s ease}',
      '.pttour-card{position:fixed;pointer-events:auto;width:min(320px,calc(100vw - 20px));',
      'background:#141024;color:#F2EFFA;border:1px solid rgba(139,92,246,.55);border-radius:16px;',
      'padding:13px 14px 11px;box-shadow:0 18px 50px rgba(0,0,0,.55);direction:inherit}',
      'html[data-theme="light"] .pttour-card,body.light-mode .pttour-card{background:#FFFFFF;color:#1B1730;',
      'border-color:rgba(109,40,217,.35);box-shadow:0 18px 40px rgba(27,23,48,.18)}',
      '.pttour-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}',
      '.pttour-count{font-size:11px;font-weight:800;letter-spacing:.02em;opacity:.6}',
      '.pttour-skip{background:none;border:0;padding:2px;font:inherit;font-size:12px;font-weight:700;',
      'color:inherit;opacity:.65;cursor:pointer;text-decoration:underline}',
      '.pttour-skip:hover{opacity:1}',
      '.pttour-text{margin:0 0 12px;font-size:13.5px;line-height:1.75;font-weight:600}',
      '.pttour-actions{display:flex;align-items:center;gap:8px}',
      '.pttour-actions .pttour-spacer{flex:1}',
      '.pttour-btn{font:inherit;font-size:12.5px;font-weight:800;border-radius:10px;padding:8px 14px;cursor:pointer;',
      'border:1px solid transparent;transition:transform .12s ease,filter .12s ease}',
      '.pttour-btn:active{transform:scale(.97)}',
      '.pttour-next{background:linear-gradient(135deg,#8B5CF6,#6D28D9);color:#fff}',
      '.pttour-next:hover{filter:brightness(1.08)}',
      '.pttour-back{background:transparent;border-color:rgba(139,92,246,.45);color:inherit}',
      'html[data-theme="light"] .pttour-back,body.light-mode .pttour-back{border-color:rgba(109,40,217,.35)}',
      '.pttour-back[disabled]{opacity:.35;cursor:default}',
      '@media (max-width:520px){.pttour-card{width:calc(100vw - 16px);padding:12px}',
      '.pttour-text{font-size:13px;line-height:1.7}}',
      '@media (prefers-reduced-motion:reduce){.pttour-ring{transition:none}}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ---- the tour --------------------------------------------------------- */
  var state = { steps: [], index: 0, root: null, ring: null, card: null, textEl: null, countEl: null, nextEl: null, backEl: null, skipEl: null };

  function buildShell() {
    var root = document.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('aria-live', 'polite');
    root.innerHTML =
      '<div class="pttour-ring" id="pt-tour-ring"></div>' +
      '<div class="pttour-card" role="dialog" aria-modal="false" aria-labelledby="pt-tour-text">' +
        '<div class="pttour-top"><span class="pttour-count" id="pt-tour-count"></span>' +
          '<button type="button" class="pttour-skip" id="pt-tour-skip"></button></div>' +
        '<p class="pttour-text" id="pt-tour-text"></p>' +
        '<div class="pttour-actions">' +
          '<button type="button" class="pttour-btn pttour-next" id="pt-tour-next"></button>' +
          '<button type="button" class="pttour-btn pttour-back" id="pt-tour-back"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    state.root = root;
    state.ring = root.querySelector('#pt-tour-ring');
    state.card = root.querySelector('.pttour-card');
    state.textEl = root.querySelector('#pt-tour-text');
    state.countEl = root.querySelector('#pt-tour-count');
    state.nextEl = root.querySelector('#pt-tour-next');
    state.backEl = root.querySelector('#pt-tour-back');
    state.skipEl = root.querySelector('#pt-tour-skip');

    state.nextEl.addEventListener('click', function () { step(1); });
    state.backEl.addEventListener('click', function () { step(-1); });
    state.skipEl.addEventListener('click', finish);
  }

  function label() {
    state.skipEl.textContent = t('تخطي', 'Skip');
    state.backEl.textContent = t('السابق', 'Back');
    var last = state.index >= state.steps.length - 1;
    state.nextEl.textContent = last ? t('خلصنا', 'Done') : t('التالي', 'Next');
    state.countEl.textContent = t((state.index + 1) + ' من ' + state.steps.length,
                                  (state.index + 1) + ' of ' + state.steps.length);
    state.backEl.disabled = state.index === 0;
  }

  function place() {
    var s = state.steps[state.index];
    if (!s || !s.el) { return; }
    var r = s.el.getBoundingClientRect();
    var pad = 6;
    var vw = window.innerWidth, vh = window.innerHeight;

    /* a section taller than the screen (the quiz grid on a phone) gets a ring
       around the part of it you can see, never one running off the page */
    var fitsPage = (r.height + pad * 2) <= (vh - 12);
    var maxH = fitsPage ? (vh - 12) : Math.max(120, Math.min(vh * 0.55, 520));
    var rt = Math.max(6, r.top - pad);
    var rl = Math.max(6, r.left - pad);
    var rb = Math.min(vh - 6, r.bottom + pad);
    var rr2 = Math.min(vw - 6, r.right + pad);
    var rh = Math.max(24, Math.min(rb - rt, maxH));
    var rw = Math.max(24, rr2 - rl);
    state.ring.style.top = rt + 'px';
    state.ring.style.left = rl + 'px';
    state.ring.style.width = rw + 'px';
    state.ring.style.height = rh + 'px';

    /* the card sits beside the ring, never on top of it */
    var cardW = state.card.offsetWidth, cardH = state.card.offsetHeight;
    var gap = 14;
    var cx = rl + rw / 2;
    var fitsBelow = rt + rh + gap + cardH <= vh - 8;
    var fitsAbove = rt - gap - cardH >= 8;
    var fitsLeft = rl - gap - cardW >= 8;
    var fitsRight = vw - (rl + rw) - gap - cardW >= 8;
    var top, left;
    if (cx > vw * 0.6 && fitsLeft) {                       // right-hand rail: sit to its left
      left = rl - gap - cardW;
      top = rt + rh / 2 - cardH / 2;
    } else if (cx < vw * 0.4 && fitsRight) {                // left-hand rail: sit to its right
      left = rl + rw + gap;
      top = rt + rh / 2 - cardH / 2;
    } else if (fitsBelow) {
      top = rt + rh + gap;
      left = cx - cardW / 2;
    } else if (fitsAbove) {
      top = rt - gap - cardH;
      left = cx - cardW / 2;
    } else {
      top = rt + rh / 2 - cardH / 2;
      left = fitsLeft ? rl - gap - cardW : (fitsRight ? rl + rw + gap : cx - cardW / 2);
    }
    top = Math.max(8, Math.min(vh - cardH - 8, top));
    left = Math.max(8, Math.min(vw - cardW - 8, left));
    state.card.style.top = top + 'px';
    state.card.style.left = left + 'px';
  }

  function reveal(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight;
    if (r.top < 90 || r.bottom > vh - 90) {
      try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
    }
  }

  function show() {
    var s = state.steps[state.index];
    if (!s) { return finish(); }
    state.textEl.textContent = t(s.ar, s.en);
    label();
    reveal(s.el);
    place();
    /* smooth scrolling lands a beat later; re-place once it settles */
    setTimeout(function () { if (state.root) { place(); } }, 320);
  }

  function step(dir) {
    var next = state.index + dir;
    if (next >= state.steps.length) { return finish(); }
    if (next < 0) { return; }
    state.index = next;
    show();
  }

  function finish() {
    if (state.root && state.root.parentNode) { state.root.parentNode.removeChild(state.root); }
    state.root = null;
    window.removeEventListener('resize', onMove);
    window.removeEventListener('scroll', onMove, true);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pt-lang-change', onLang);
  }

  var raf = 0;
  function onMove() {
    if (raf) { return; }
    raf = window.requestAnimationFrame(function () { raf = 0; if (state.root) { place(); } });
  }
  function onKey(e) {
    if (!state.root) { return; }
    if (e.key === 'Escape') { finish(); }
    else if (e.key === 'ArrowLeft') { step(document.documentElement.dir === 'ltr' ? 1 : -1); }
    else if (e.key === 'ArrowRight') { step(document.documentElement.dir === 'ltr' ? -1 : 1); }
  }
  function onLang() {
    if (!state.root) { return; }
    state.textEl.textContent = t(state.steps[state.index].ar, state.steps[state.index].en);
    label();
    place();
    refreshReplayLabel();
  }

  function resolve() {
    var out = [];
    for (var i = 0; i < STEPS.length; i++) {
      var el = findTarget(STEPS[i]);
      if (el) { out.push({ key: STEPS[i].key, ar: STEPS[i].ar, en: STEPS[i].en, el: el }); }
    }
    return out;
  }

  function start(force) {
    if (!force && seen()) { return false; }
    if (state.root) { return true; }                     // already running
    var resolved = resolve();
    if (resolved.length < MIN_STEPS) { return false; }   // this page can't host a tour
    ensureStyle();
    buildShell();
    state.steps = resolved;
    state.index = 0;
    markSeen();                                          // seen once, then never again
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pt-lang-change', onLang);
    show();
    return true;
  }

  /* ---- the replay entry, in the account menu ---------------------------- */
  function refreshReplayLabel() {
    var btn = document.getElementById(REPLAY_ID);
    if (!btn) { return; }
    var span = btn.querySelector('.pt-tour-replay-label');
    if (span) { span.textContent = t('جولة الموقع', 'Site tour'); }
    btn.setAttribute('title', t('شوف جولة الموقع تاني', 'Replay the site tour'));
  }

  function addReplay() {
    if (document.getElementById(REPLAY_ID)) { return; }
    var host = document.querySelector('#settingsModal .settings-grid-3') ||
               document.querySelector('#settingsModal .settings-grid-2') ||
               document.querySelector('#sideMenu .menu-tools');
    if (!host) { return; }
    var btn = document.createElement(host.tagName === 'DIV' && host.classList.contains('menu-tools') ? 'button' : 'button');
    btn.type = 'button';
    btn.id = REPLAY_ID;
    btn.className = host.classList.contains('menu-tools') ? 'menu-tool' : 'settings-btn';
    btn.innerHTML = '<svg class="pt-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-1.7 5.2a1.6 1.6 0 0 1-1 1l-5.2 1.7 1.7-5.2a1.6 1.6 0 0 1 1-1z"/></svg> ' +
      '<span class="pt-tour-replay-label"></span>';
    btn.addEventListener('click', function () {
      if (window.PTTour) { window.PTTour.start(true); }
    });
    host.appendChild(btn);
    refreshReplayLabel();
  }

  /* ---- boot ------------------------------------------------------------- */
  var POLL_MS = 400, POLL_MAX = 12000;

  function ready() {
    /* a guest gets no tour: every step it points at (rooms, season pass, shop, the
       account card) is account-only, so it would walk them into the sign-in card */
    if (window.PTGuest && window.PTGuest.isGuest()) { return; }
    ensureStyle();
    addReplay();
    var force = /[?&]tour=1\b/.test(location.search);
    if (!force && seen()) { return; }
    /* the first arrival waits for the shell the tour points at: index shows its
       login card first, and the nav only after auth resolves. The same wait
       covers a forced replay opened before the page has laid out. */
    var waited = 0;
    (function poll() {
      if (!force && seen()) { return; }
      if (resolve().length >= MIN_STEPS) {
        setTimeout(function () { start(force); }, 400);
        return;
      }
      waited += POLL_MS;
      if (waited < POLL_MAX) { setTimeout(poll, POLL_MS); }
    })();
  }

  window.PTTour = {
    start: function (force) { return start(force !== false); },
    replay: function () { return start(true); },
    reset: function () { clearSeen(); return true; },
    seen: seen,
    steps: function () { return STEPS.map(function (s) { return s.key; }); },
    active: function () { return state.steps.map(function (s) { return s.key || ''; }); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready, { once: true });
  } else {
    ready();
  }
})();
