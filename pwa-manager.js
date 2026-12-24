/* ═══════════════════════════════════════════════════════════════════
   BOSS RUSH — PWA MANAGER
   - SW Registration
   - Install Prompt
   - Online/Offline Detection
   - Push Notifications
   - Update Handling
   ═══════════════════════════════════════════════════════════════════ */

(function() {
  'use strict';
  
  const CURRENT_USER = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
  let swRegistration = null;
  let deferredPrompt = null;
  
  // ═══════════════════════════════════════════════════════════════════
  // 1. SERVICE WORKER REGISTRATION
  // ═══════════════════════════════════════════════════════════════════
  if ('serviceWorker' in navigator) {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    if (isLocalhost) {
      console.log('[PWA] Service Worker disabled on localhost to avoid caching/Live Server conflicts.');
      // إلغاء أي Service Worker قديم متسجل على اللوكال
      navigator.serviceWorker.getRegistrations().then(function(registrations) {
        for(let registration of registrations) {
          registration.unregister();
          console.log('[PWA] Unregistered old SW from localhost');
        }
      });
    } else {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js', { scope: './' })
          .then(reg => {
            swRegistration = reg;
            console.log('[PWA] SW registered:', reg.scope);
            
            // Cache الـ essentials
            setTimeout(() => {
              if (navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({ type: 'CACHE_ESSENTIALS' });
              }
            }, 3000);
            
            // Check updates
            reg.addEventListener('updatefound', () => {
              const newWorker = reg.installing;
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  showUpdateBanner();
                }
              });
            });
          })
          .catch(err => console.warn('[PWA] SW registration failed:', err));
      });
      
      // Handle controller change: reload once so the page runs the files the new SW
      // serves. Only when this page was already controlled (the very first install
      // claiming the page needs no reload), and never twice in a row, so a flapping
      // service worker can never put us in a reload loop.
      const hadController = !!navigator.serviceWorker.controller;
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || refreshing) return;
        let last = 0;
        try { last = parseInt(sessionStorage.getItem('sw_reload_at') || '0', 10) || 0; } catch (e) {}
        if (last && Date.now() - last < 30000) return;
        refreshing = true;
        try { sessionStorage.setItem('sw_reload_at', String(Date.now())); } catch (e) {}
        window.location.reload();
      });
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 2. INSTALL APP
  // ═══════════════════════════════════════════════════════════════════
  /* One install control, and it is only ever drawn when there is something real
     behind it:

       · Android Chrome / Edge / Samsung fire `beforeinstallprompt` when the app
         can actually be installed. We keep that event and show the bar; the bar
         is never drawn without it, so it can never be a button that does nothing.
       · iPhone and iPad never fire it. There the bar is one line telling the
         visitor how to add the app from the share sheet, with a close button that
         is remembered, instead of a dead install button.
       · Once the app is installed - running standalone, or `appinstalled` fired
         on this device - nothing is shown again on any later visit.

     The control belongs to the home page: index.html is the only page with the
     bottom tab bar it docks on, and subpages.css / quiz-theme.css already keep it
     off every other page. */
  var INSTALL_ID = 'pwa-install-btn';
  var INSTALL_DONE_KEY = 'pt_app_installed';
  var INSTALL_HINT_KEY = 'pt_install_hint_closed';
  var INSTALL_MAX_WIDTH = 768;   // installing is a phone action, the same rule pt-home.css carries
  var INSTALL_GAP = 10;          // clear space between the bar and whatever it docks on

  var INSTALL_TEXT = {
    ar: {
      label: 'ثبّت التطبيق',
      hint: 'للتثبيت: مشاركة ← إضافة للشاشة الرئيسية',
      close: 'إغلاق'
    },
    en: {
      label: 'Install app',
      hint: 'To install: Share → Add to Home Screen',
      close: 'Close'
    }
  };
  var INSTALL_ICON = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
  var HINT_ICON = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 16V4"/><path d="m8 8 4-4 4 4"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>';

  /* The site toggles language by writing localStorage 'lang' plus html lang/dir and
     body dir (see applyLanguage in the pages). Read the state the same way the pages
     write it, so the bar is Arabic on an Arabic page and English on an English one. */
  function pageLang() {
    var hl = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (hl.indexOf('en') === 0) return 'en';
    if (hl.indexOf('ar') === 0) return 'ar';
    try {
      var saved = localStorage.getItem('lang');
      if (saved === 'en' || saved === 'ar') return saved;
    } catch (e) {}
    if (document.body && document.body.dir === 'ltr') return 'en';
    if (document.documentElement.dir === 'ltr') return 'en';
    return 'ar';
  }

  function isStandalone() {
    try {
      if (window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
      if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
    } catch (e) {}
    return window.navigator.standalone === true;
  }

  function alreadyInstalled() {
    if (isStandalone()) return true;
    try { return localStorage.getItem(INSTALL_DONE_KEY) === '1'; } catch (e) { return false; }
  }

  /* iPadOS reports a Mac platform, so the touch count is what tells the two apart. */
  function isIOS() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  /* the home page is the only page that carries the bottom tab bar */
  function installPage() {
    return !!document.querySelector('.mobile-tabbar');
  }

  function control() {
    return document.getElementById(INSTALL_ID);
  }

  function installStyle() {
    if (document.getElementById('pwa-install-style')) return;
    var style = document.createElement('style');
    style.id = 'pwa-install-style';
    /* Colour comes from the site's own tokens, so light mode, the theme manager and
       a seasonal repaint all carry it without a second copy of the palette here.
       The z-index clears the Christmas layer (#xm-root sits at 2147481500) and stays
       under the update bar, which is the one thing allowed to sit on top. */
    style.textContent = [
      '#pwa-install-btn {',
      '  position: fixed;',
      '  inset-inline: 10px;',
      '  bottom: 86px;',
      '  z-index: 2147481600;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 8px;',
      '  box-sizing: border-box;',
      '  width: auto;',
      '  max-width: none;',
      '  min-height: 44px;',
      '  margin: 0;',
      '  padding: 10px 14px;',
      '  border: 1px solid var(--pt-line, rgba(255, 255, 255, 0.14));',
      '  border-radius: 14px;',
      '  background: var(--pt-glass, rgba(18, 18, 21, 0.94));',
      '  color: var(--pt-text, #F6F7FB);',
      '  font-family: "Cairo", sans-serif;',
      '  font-weight: 800;',
      '  font-size: 13px;',
      '  line-height: 1.25;',
      '  text-align: center;',
      '  cursor: pointer;',
      '  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  backdrop-filter: blur(12px);',
      '  animation: none;',
      '  transform: none;',
      '  transition: opacity 160ms ease;',
      '}',
      '#pwa-install-btn .pwa-install-ico { flex: none; display: inline-flex; font-size: 16px; color: var(--pt-purple, #E11D48); }',
      '#pwa-install-btn .pwa-install-label { flex: 0 1 auto; min-width: 0; }',
      '#pwa-install-btn[data-mode="hint"] { padding-inline-end: 44px; font-size: 12.5px; }',
      '#pwa-install-btn .pwa-install-x {',
      '  position: absolute; inset-inline-end: 9px; top: 50%; transform: translateY(-50%);',
      '  flex: none; width: 26px; height: 26px; display: grid; place-items: center;',
      '  padding: 0; border: 1px solid var(--pt-line, rgba(255, 255, 255, 0.14)); border-radius: 50%;',
      '  background: transparent; color: var(--pt-muted, #A6ACBA); font: inherit; cursor: pointer;',
      '}',
      '#pwa-install-btn[hidden] { display: none !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* How tall the bottom of this screen already is: the tab bar, and the Christmas
     layer when the season is running. Whichever reaches higher is what the bar
     docks on, so it can never sit on top of either. */
  function dockHeight() {
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var stack = 0;
    var els = [document.querySelector('.mobile-tabbar'), document.getElementById('xm-root')];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el) continue;
      var cs = window.getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      var r = el.getBoundingClientRect();
      if (r.height <= 0) continue;
      var fromBottom = vh - r.top;
      if (fromBottom > stack) stack = fromBottom;
    }
    return stack;
  }

  function placeControl() {
    var el = control();
    if (!el) return;
    var bottom = dockHeight() + INSTALL_GAP;
    el.style.bottom = bottom + 'px';
    /* The season chip is fixed in the same bottom corner and paints above this
       bar, so it covered the bar's right end on a phone. Publish the bar's top
       edge for it (pt-season.css reads --pwa-install-clear); nothing else in
       the site reads this property. */
    document.documentElement.style.setProperty('--pwa-install-clear', (bottom + el.offsetHeight + 8) + 'px');
  }

  /* the side menu slides over the whole phone screen, so the bar steps out of its way */
  function menuOpen() {
    var menu = document.getElementById('sideMenu');
    return !!(menu && menu.classList && menu.classList.contains('open'));
  }

  function paintControl() {
    var el = control();
    if (!el) return;
    var L = pageLang();
    var t = INSTALL_TEXT[L] || INSTALL_TEXT.ar;
    var label = el.querySelector('.pwa-install-label');
    if (!label) return;
    var hint = el.getAttribute('data-mode') === 'hint';
    label.textContent = hint ? t.hint : t.label;
    if (hint) {
      el.setAttribute('aria-label', t.hint);
      var x = el.querySelector('.pwa-install-x');
      if (x) x.setAttribute('aria-label', t.close);
    } else {
      el.setAttribute('aria-label', t.label);
      el.setAttribute('title', t.label);
    }
    el.setAttribute('dir', L === 'en' ? 'ltr' : 'rtl');
  }

  function syncControl() {
    var el = control();
    if (!el) return;
    if (alreadyInstalled() || !installPage() || window.innerWidth > INSTALL_MAX_WIDTH) {
      removeControl();
      return;
    }
    el.hidden = menuOpen();
    placeControl();
  }

  function removeControl() {
    var el = control();
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.documentElement.style.removeProperty('--pwa-install-clear');
    stopWatching();
  }

  function buildControl(mode) {
    installStyle();
    var L = pageLang();
    var t = INSTALL_TEXT[L] || INSTALL_TEXT.ar;
    var el;
    if (mode === 'hint') {
      /* a note, not a button: there is nothing to press, so nothing pretends to be pressable */
      el = document.createElement('div');
      el.setAttribute('role', 'note');
      el.innerHTML = '<span class="pwa-install-ico">' + HINT_ICON + '</span>' +
        '<span class="pwa-install-label"></span>' +
        '<button type="button" class="pwa-install-x" aria-label="' + t.close + '">' +
        '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
        '</button>';
      el.querySelector('.pwa-install-x').addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { localStorage.setItem(INSTALL_HINT_KEY, '1'); } catch (e) {}
        removeControl();
      });
    } else {
      el = document.createElement('button');
      el.type = 'button';
      el.innerHTML = '<span class="pwa-install-ico">' + INSTALL_ICON + '</span>' +
        '<span class="pwa-install-label"></span>';
      el.addEventListener('click', promptInstall);
    }
    el.id = INSTALL_ID;
    el.setAttribute('data-mode', mode);
    document.body.appendChild(el);
    paintControl();
    el.hidden = menuOpen();
    placeControl();
    startWatching();
  }

  function showInstall() {
    if (alreadyInstalled() || !installPage() || window.innerWidth > INSTALL_MAX_WIDTH) return;
    if (control()) return;
    buildControl('install');
  }

  function showInstallHint() {
    if (alreadyInstalled() || !installPage() || window.innerWidth > INSTALL_MAX_WIDTH) return;
    if (control()) return;
    try { if (localStorage.getItem(INSTALL_HINT_KEY) === '1') return; } catch (e) {}
    buildControl('hint');
  }

  /* Everything that can move the bar: a resize, the Christmas layer mounting or
     growing, the tab bar appearing once the sign-in card goes, the side menu
     opening, and a language switch. */
  var watching = false;
  var watcherRO = null;
  var watcherMO = null;

  function watchTargets() {
    if (!watcherRO) return;
    watcherRO.disconnect();
    var els = [document.querySelector('.mobile-tabbar'), document.getElementById('xm-root')];
    for (var i = 0; i < els.length; i++) {
      if (els[i]) { try { watcherRO.observe(els[i]); } catch (e) {} }
    }
  }

  function startWatching() {
    if (watching) return;
    watching = true;
    window.addEventListener('resize', syncControl);
    window.addEventListener('orientationchange', syncControl);
    if (window.ResizeObserver) {
      watcherRO = new ResizeObserver(function () { syncControl(); });
      watchTargets();
    }
    if (window.MutationObserver) {
      watcherMO = new MutationObserver(function () {
        watchTargets();
        paintControl();   // the site's language switch writes html lang/dir, so repaint on the same tick
        syncControl();
      });
      try {
        watcherMO.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class', 'dir'] });
        var menu = document.getElementById('sideMenu');
        if (menu) watcherMO.observe(menu, { attributes: true, attributeFilter: ['class'] });
        watcherMO.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir', 'data-xm'] });
      } catch (e) {}
      document.addEventListener('click', function (ev) {
        /* the side menu opens and closes from taps, and its class change is caught
           above; this covers a page that animates it some other way */
        if (ev.target && ev.target.closest && ev.target.closest('#sideMenu, #menuOverlay, .menu-open-button, .mobile-tabbar button')) {
          setTimeout(syncControl, 0);
          setTimeout(syncControl, 320);
        }
      }, true);
    }
  }

  function stopWatching() {
    if (!watching) return;
    watching = false;
    window.removeEventListener('resize', syncControl);
    window.removeEventListener('orientationchange', syncControl);
    if (watcherRO) { try { watcherRO.disconnect(); } catch (e) {} watcherRO = null; }
    if (watcherMO) { try { watcherMO.disconnect(); } catch (e) {} watcherMO = null; }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    console.log('[PWA] Install prompt ready');
    showInstall();
  });

  window.addEventListener('appinstalled', function () {
    console.log('[PWA] App installed!');
    deferredPrompt = null;
    try { localStorage.setItem(INSTALL_DONE_KEY, '1'); } catch (e) {}
    removeControl();
  });

  async function promptInstall() {
    if (!deferredPrompt) {
      /* the event is spent after one prompt, and the bar goes with it */
      removeControl();
      return;
    }
    var prompt = deferredPrompt;
    deferredPrompt = null;
    try {
      prompt.prompt();
      await prompt.userChoice;
    } catch (e) {
      console.warn('[PWA] Install prompt failed:', e);
    }
    removeControl();
  }

  /* iPhone and iPad get the one-line instruction instead of a button that could
     never work. It waits for the first paint, and it stays closed once closed. */
  if (isIOS() && !alreadyInstalled()) {
    window.addEventListener('load', function () {
      setTimeout(showInstallHint, 2500);
    });
  }

  // ═══════════════════════════════════════════════════════════════════
  // 4. UPDATE BANNER
  // ═══════════════════════════════════════════════════════════════════
  function showUpdateBanner() {
    if (document.getElementById('pwa-update-banner')) return;
    
    // Dock clear of the sticky top bar: sit above the mobile tab bar when the page
    // has one, otherwise just above the bottom edge. The top of the screen belongs
    // to the header, so nothing here is allowed to cover it.
    const bottomOffset = document.querySelector('.mobile-tabbar') ? 84 : 20;

    const banner = document.createElement('div');
    banner.id = 'pwa-update-banner';
    banner.innerHTML = `
      <div style="
        position: fixed; bottom: calc(env(safe-area-inset-bottom, 0px) + ${bottomOffset}px);
        left: 50%; transform: translateX(-50%);
        z-index: 99999; background: linear-gradient(135deg, #4caf50, #2e7d32);
        color: #fff; padding: 12px 16px; border-radius: 12px;
        font-family: 'Cairo'; font-weight: 900; font-size: 14px;
        box-shadow: 0 10px 30px rgba(76, 175, 80, 0.5);
        display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
        max-width: calc(100% - 24px); box-sizing: border-box; direction: rtl;
      ">
        <span><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.4 4.2v4.6h-4.6"/></svg> فيه إصدار جديد!</span>
        <button onclick="window.NFPWA.applyUpdate()" style="
          background: #fff; color: #2e7d32; border: none;
          padding: 8px 18px; border-radius: 8px; font-family: 'Cairo';
          font-weight: 900; cursor: pointer; font-size: 13px;
        ">تحديث الآن</button>
        <button onclick="this.parentElement.parentElement.remove()" style="
          background: transparent; color: #fff; border: 1px solid #fff;
          width: 30px; height: 30px; border-radius: 50%;
          cursor: pointer; font-weight: 900; font-size: 14px;
        "><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
    `;
    document.body.appendChild(banner);
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 5. ONLINE / OFFLINE
  // ═══════════════════════════════════════════════════════════════════
  function updateOnlineStatus() {
    const isOnline = navigator.onLine;
    /* the pill is read, so it is read in the language the page is in: it used to
       say "متصل بالإنترنت" on an English page */
    let en = false;
    try { en = localStorage.getItem('lang') === 'en'; } catch (e) {}
    
    let indicator = document.getElementById('pwa-online-indicator');
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = 'pwa-online-indicator';
      /* The status pill is a readout, never a control: it sits on the bottom
         edge (above the mobile tab bar when one exists), it never takes a
         pointer event, and it cannot grow wider than the screen. It used to
         float 84px up the page, right on top of buttons like "ادخل بكود" and
         "تحدي صديق", so a tap meant for the button landed on the pill. Its
         bottom also carries the season's live-event bar height (--xm-bar-h,
         published by assets/christmas/systems/events.js), because that bar is
         fixed on the same edge and the pill was printing its "Online" line
         straight across it; the variable is absent out of season and the
         offset falls back to 0. */
      indicator.style.cssText = `
        position: fixed;
        bottom: calc(env(safe-area-inset-bottom, 0px) + ${document.querySelector('.mobile-tabbar') ? 84 : 6}px + var(--xm-bar-h, 0px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999;
        padding: 6px 16px;
        border-radius: 20px;
        font-family: 'Cairo', sans-serif;
        font-weight: 900;
        font-size: 12px;
        white-space: nowrap;
        max-width: calc(100% - 24px);
        box-sizing: border-box;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
        transition: opacity 0.3s;
        display: none;
      `;
      document.body.appendChild(indicator);
    }
    
    if (isOnline) {
      indicator.style.background = 'linear-gradient(135deg, #10b981, #059669)';
      indicator.style.color = '#fff';
      indicator.style.border = '2px solid #fff';
      indicator.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> ' + (en ? 'Online' : 'متصل بالإنترنت');
      indicator.style.display = 'block';
      setTimeout(() => indicator.style.display = 'none', 2500);
      
      // مزامنة النتائج المعلقة
      syncPendingScores();
    } else {
      indicator.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
      indicator.style.color = '#000';
      indicator.style.border = '2px solid #fff';
      indicator.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M10.6 6.2a2 2 0 0 1 3.2 0l1.4 1.6a2 2 0 0 0 1.6.7l2.2-.2a1.6 1.6 0 0 1 1.6 1.9l-.3 1.6a2 2 0 0 1-2.2 1.6"/><path d="M6.4 6.6a2 2 0 0 0-.6 2.6l1 1.6a2 2 0 0 1-.2 2.3l-1.4 1.5a1.6 1.6 0 0 0 .5 2.4l1.4.8a2 2 0 0 0 2.4-.6"/><path d="m3 3 18 18"/></svg> ' + (en ? 'Offline — quizzes still work' : 'أوفلاين — الكويزات شغالة');
      indicator.style.display = 'block';
      // متخفيهاش لما يبقى أوفلاين
    }
  }
  
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  
  // ═══════════════════════════════════════════════════════════════════
  // 6. SYNC PENDING SCORES
  // ═══════════════════════════════════════════════════════════════════
  async function syncPendingScores() {
    try {
      const pending = JSON.parse(localStorage.getItem('pending_scores') || '[]');
      if (pending.length === 0) return;
      
      console.log('[PWA] Syncing', pending.length, 'pending scores');
      
      const { initializeApp, getApps, getApp } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js');
      const { getDatabase, ref, set } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
      
      const cfg = {
        apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
        authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
        databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
        projectId: "quiz-hub-app-f4cd0",
        storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
        messagingSenderId: "282772179392",
        appId: "1:282772179392:web:64646d757592b29ff3a025"
      };
      
      const app = getApps().length ? getApp() : initializeApp(cfg);
      const db = getDatabase(app);
      
      const remaining = [];
      for (const score of pending) {
        try {
          await set(ref(db, `scores/${score.user}/${score.quizKey}/${score.timestamp}`), {
            score: score.score, total: score.total, time: score.time
          });
          console.log('[PWA] Synced:', score.quizKey);
        } catch (e) {
          console.warn('[PWA] Sync failed, keeping for later:', e);
          remaining.push(score);
        }
      }
      
      localStorage.setItem('pending_scores', JSON.stringify(remaining));
      if (remaining.length === 0) {
        showToast('تمت مزامنة النتائج الأوفلاين');
      }
    } catch (e) {
      console.warn('[PWA] Sync error:', e);
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 7. PUSH NOTIFICATIONS
  // ═══════════════════════════════════════════════════════════════════
  async function requestNotificationPermission() {
    if (!('Notification' in window)) {
      return { error: 'المتصفح لا يدعم الإشعارات' };
    }
    
    if (Notification.permission === 'granted') {
      return { granted: true };
    }
    
    if (Notification.permission === 'denied') {
      return { error: 'الإشعارات مرفوضة — فعّلها من إعدادات المتصفح' };
    }
    
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      await subscribeToPush();
      return { granted: true };
    }
    
    return { error: 'المستخدم رفض الإشعارات' };
  }
  
  async function subscribeToPush() {
    if (!swRegistration) {
      console.warn('[PWA] No SW registration');
      return;
    }
    
    try {
      // محتاج VAPID key من Firebase Console
      // Firebase Console Project Settings Cloud Messaging Web Push certificates
      const VAPID_PUBLIC_KEY = localStorage.getItem('vapid_key') || '';
      
      if (!VAPID_PUBLIC_KEY) {
        console.log('[PWA] No VAPID key — using local notifications only');
        return;
      }
      
      const subscription = await swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
      
      console.log('[PWA] Push subscribed');
      
      // حفظ في Firebase
      if (CURRENT_USER) {
        const { initializeApp, getApps, getApp } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js');
        const { getDatabase, ref, set } = await import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js');
        
        const cfg = {
          apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
          authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
          databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
          projectId: "quiz-hub-app-f4cd0",
          storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
          messagingSenderId: "282772179392",
          appId: "1:282772179392:web:64646d757592b29ff3a025"
        };
        
        const app = getApps().length ? getApp() : initializeApp(cfg);
        const db = getDatabase(app);
        
        await set(ref(db, `push_subscriptions/${CURRENT_USER}`), subscription.toJSON());
        console.log('[PWA] Subscription saved');
      }
    } catch (e) {
      console.warn('[PWA] Push subscription failed:', e);
    }
  }
  
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 8. LOCAL NOTIFICATIONS (بدون VAPID)
  // ═══════════════════════════════════════════════════════════════════
  async function showLocalNotification(title, body, url, options = {}) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    
    if (swRegistration) {
      return swRegistration.showNotification(title, {
        body: body,
        icon: './pic/Logo.png',
        badge: './pic/Logo.png',
        tag: options.tag || 'quizhub',
        data: { url: url || './index.html' },
        vibrate: [200, 100, 200],
        requireInteraction: options.requireInteraction || false,
        dir: 'rtl',
        lang: 'ar',
        ...options
      });
    } else {
      // Fallback
      new Notification(title, { body, icon: './pic/Logo.png' });
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 9. WAR NOTIFICATIONS
  // ═══════════════════════════════════════════════════════════════════
  async function notifyWarStart(kingdom1Name, kingdom2Name, endTime) {
    return showLocalNotification(
      'حرب الأسبوع بدأت!',
      `${kingdom1Name} VS ${kingdom2Name} — انضم واكسب الجوايز!`,
      './world-map.html',
      { tag: 'war-start' }
    );
  }
  
  async function notifyWarEnd(winnerName) {
    return showLocalNotification(
      'انتهت حرب الأسبوع!',
      `الفايز: ${winnerName} — مبروك للمحاربين!`,
      './world-map.html',
      { tag: 'war-end', requireInteraction: true }
    );
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 10. CACHE STATUS
  // ═══════════════════════════════════════════════════════════════════
  function getCacheStatus() {
    return new Promise((resolve) => {
      if (!navigator.serviceWorker.controller) {
        resolve({ ready: false });
        return;
      }
      
      const handler = (e) => {
        if (e.data && e.data.type === 'CACHE_STATUS') {
          navigator.serviceWorker.removeEventListener('message', handler);
          resolve(e.data);
        }
      };
      
      navigator.serviceWorker.addEventListener('message', handler);
      navigator.serviceWorker.controller.postMessage({ type: 'GET_CACHE_STATUS' });
      
      setTimeout(() => resolve({ ready: false, timeout: true }), 2000);
    });
  }
  
  async function cacheAllQuizzes() {
    if (!navigator.serviceWorker.controller) {
      return { error: 'Service worker مش شغال' };
    }
    navigator.serviceWorker.controller.postMessage({ type: 'CACHE_QUIZZES' });
    return { started: true };
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 11. TOAST HELPER
  // ═══════════════════════════════════════════════════════════════════
  function showToast(msg) {
    const toast = document.createElement('div');
    toast.textContent = msg;
    toast.style.cssText = `
      position: fixed; bottom: 90px; left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 18, 32, 0.98);
      color: #fff; padding: 14px 24px;
      border-radius: 12px; border: 2px solid #10b981;
      font-family: 'Cairo'; font-weight: 900; font-size: 14px;
      z-index: 99999; box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      animation: pwaToast 0.3s ease;
      max-width: 90%; text-align: center;
    `;
    
    if (!document.getElementById('pwa-toast-style')) {
      const s = document.createElement('style');
      s.id = 'pwa-toast-style';
      s.textContent = `@keyframes pwaToast { from { opacity: 0; transform: translate(-50%, 20px); } to { opacity: 1; transform: translate(-50%, 0); } }`;
      document.head.appendChild(s);
    }
    
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
  
  // ═══════════════════════════════════════════════════════════════════
  // 12. PUBLIC API
  // ═══════════════════════════════════════════════════════════════════
  window.NFPWA = {
    install: promptInstall,
    isInstalled: () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true,
    isOnline: () => navigator.onLine,
    requestNotifications: requestNotificationPermission,
    notify: showLocalNotification,
    notifyWarStart: notifyWarStart,
    notifyWarEnd: notifyWarEnd,
    getCacheStatus: getCacheStatus,
    cacheAllQuizzes: cacheAllQuizzes,
    showUpdateBanner: showUpdateBanner,
    applyUpdate: () => {
      if (swRegistration && swRegistration.waiting) {
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else {
        window.location.reload();
      }
    },
    // Queue score when offline
    queueScore: (user, quizKey, score, total) => {
      const pending = JSON.parse(localStorage.getItem('pending_scores') || '[]');
      pending.push({
        user, quizKey, score, total,
        timestamp: Date.now(),
        time: new Date().toISOString()
      });
      localStorage.setItem('pending_scores', JSON.stringify(pending));
      console.log('[PWA] Score queued for sync');
    }
  };
  
  // ═══════════════════════════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════════════════════
   تنبيه التحديث: الباند اللي فوق "فيه تحديث جديد للموقع"

   النسخة اللي الصفحة دي شغالة عليها = أول version.json بيتقرأ في التحميل ده.
   بعد كده كل فحص بيقارن النسخة اللي متنزّلة دلوقتي باللي إحنا شغالين عليها،
   ولو اختلفوا يبقى فيه رفعة جديدة نزلت والموقع مفتوح، فبنطلع الباند.
   يعني: ريفريش = أساس جديد = الباند بيروح، وبيرجع بس لو فيه نسخة أحدث فعلاً.
   (قبل كده كان رقم النسخة ثابت مكتوب هنا بإيد، وكل رفعة بتغيّر version.json
   بس، فالصفحة كانت دايمًا فاكرة نفسها قديمة والباند ما كانش بيروح أبداً.)
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  const DISMISS_KEY = 'site_build_dismissed'; // sessionStorage: "لاحقاً" للنسخة دي
  let running = null;   // النسخة اللي التحميل الحالي شغال عليها
  let showing = false;

  function hideBar() {
    const bar = document.getElementById('siteUpdateBar');
    if (bar) bar.remove();
    showing = false;
    const prev = document.body.getAttribute('data-siteupdate-pad');
    if (prev !== null) {
      document.body.style.paddingTop = prev;
      document.body.removeAttribute('data-siteupdate-pad');
    }
    document.documentElement.style.scrollPaddingTop = '';
  }

  function showBar(v) {
    if (showing || document.getElementById('siteUpdateBar')) return;
    showing = true;
    const bar = document.createElement('div');
    bar.id = 'siteUpdateBar';
    bar.style.cssText = 'position:fixed; top:0; left:0; right:0; z-index:2147483647; display:flex; align-items:center; justify-content:center; gap:12px; padding:10px 14px; font-family:Cairo,sans-serif; font-weight:900; font-size:14px; color:#fff; background:linear-gradient(135deg,#f59e0b,#ef4444); box-shadow:0 4px 20px rgba(0,0,0,0.45); direction:rtl;';
    const txt = document.createElement('span');
    txt.textContent = 'فيه تحديث جديد للموقع';
    bar.appendChild(txt);
    const later = document.createElement('button');
    later.textContent = 'لاحقاً';
    later.style.cssText = 'border:none; border-radius:20px; padding:7px 16px; font-family:Cairo,sans-serif; font-weight:900; font-size:13px; color:#fff; background:rgba(0,0,0,0.28); cursor:pointer;';
    later.onclick = function () {
      // مسكّنة للنسخة دي في التاب ده، والباند يقفل فوراً
      try { sessionStorage.setItem(DISMISS_KEY, v); } catch (e) {}
      hideBar();
    };
    bar.appendChild(later);
    const btn = document.createElement('button');
    btn.textContent = 'تحديث دلوقتي';
    btn.style.cssText = 'border:none; border-radius:20px; padding:7px 18px; font-family:Cairo,sans-serif; font-weight:900; font-size:13px; color:#1a1a1a; background:#fff; cursor:pointer;';
    btn.onclick = async function () {
      btn.textContent = 'بيحدّث...';
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(function (k) { return caches.delete(k); }));
        }
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(function (r) { return r.unregister(); }));
        }
      } catch (e) {}
      // ريفريش نضيف: بنكسر كاش الصفحة نفسها كمان (GitHub Pages بيدي الـ HTML
      // كاش ١٠ دقايق، فـ reload لوحده ممكن يرجّع نفس النسخة القديمة)
      try {
        const u = new URL(location.href);
        u.searchParams.set('_u', String(Date.now()));
        location.replace(u.toString());
      } catch (e) {
        location.reload();
      }
    };
    bar.appendChild(btn);

    // إشعار حقيقي على الجهاز (ويندوز/أندرويد) لو المستخدم سمح
    if ('Notification' in window && Notification.permission === 'default') {
      const bell = document.createElement('button');
      bell.textContent = 'فعّل الإشعارات';
      bell.style.cssText = 'border:none; border-radius:20px; padding:7px 14px; font-family:Cairo,sans-serif; font-weight:900; font-size:12px; color:#fff; background:rgba(0,0,0,0.25); cursor:pointer;';
      bell.onclick = async function () {
        try {
          const p = await Notification.requestPermission();
          if (p === 'granted') { bell.remove(); notifyUpdate(); }
        } catch (e) {}
      };
      bar.appendChild(bell);
    }

    document.body.appendChild(bar);
    document.documentElement.style.scrollPaddingTop = '56px';
    const barH = bar.offsetHeight || 52;
    document.body.setAttribute('data-siteupdate-pad', document.body.style.paddingTop || '');
    document.body.style.paddingTop = (parseFloat(getComputedStyle(document.body).paddingTop) || 0) + barH + 'px';
    notifyUpdate();
  }

  async function notifyUpdate() {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const opts = {
        body: 'اضغط عشان تحدّث الموقع',
        icon: 'pic/Logo.png',
        badge: 'pic/Logo.png',
        tag: 'site-update',
        renotify: true
      };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) { await reg.showNotification('فيه تحديث جديد على Boss Rush', opts); return; }
      }
      new Notification('فيه تحديث جديد على Boss Rush', opts);
    } catch (e) {}
  }

  // بنقرا version.json من غير كاش خالص (query + no-store)، فالقيمة اللي بترجع
  // هي اللي متنزّل على السيرفر في اللحظة دي.
  async function fetchVersion() {
    try {
      const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res || !res.ok) return null;
      const data = await res.json();
      const v = data && data.v;
      return (typeof v === 'string' && v) ? v : null;
    } catch (e) { return null; }
  }

  async function check() {
    const v = await fetchVersion();
    if (!v) return;                                 // أوفلاين أو الملف مش موجود: مفيش حكم
    if (running === null) { running = v; return; }  // أول قراءة في التحميل ده = النسخة اللي إحنا عليها
    if (v === running) { hideBar(); return; }       // إحنا على أحدث نسخة
    let dismissed = null;
    try { dismissed = sessionStorage.getItem(DISMISS_KEY); } catch (e) {}
    if (dismissed === v) return;                    // اتقفل "لاحقاً" للنسخة دي
    showBar(v);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { check(); });
  } else { check(); }
  setInterval(function () { if (!document.hidden) check(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
  window.__checkSiteUpdate = check;
})();

  console.log('[PWA] Manager loaded');
  updateOnlineStatus();
  
})();

/* Shared notification drawer loader. */
(function () {
  var from = document.currentScript && document.currentScript.src;
  function load() {
    if (!from || !document.head || document.getElementById('notifDrawer') ||
        document.getElementById('ptnbDrawer') || document.querySelector('script[src*="pt-notif.js"]')) return;
    var s = document.createElement('script');
    s.src = new URL('assets/ui/pt-notif.js', from).href; document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load, { once: true }); else load();
})();
