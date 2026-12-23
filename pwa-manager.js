/* ═══════════════════════════════════════════════════════════════════
   QUIZ HUB — PWA MANAGER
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
  // 2. INSTALL PROMPT
  // ═══════════════════════════════════════════════════════════════════
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    console.log('[PWA] Install prompt ready');
    showInstallButton();
  });
  
  window.addEventListener('appinstalled', () => {
    console.log('[PWA] App installed!');
    deferredPrompt = null;
    hideInstallButton();
    showToast('تم تثبيت التطبيق بنجاح!');
  });
  
  // ═══════════════════════════════════════════════════════════════════
  // 3. INSTALL BUTTON (يظهر في كل صفحة)
  // ═══════════════════════════════════════════════════════════════════
  // ═══ Install button: follow the page language ═══
  // The site toggles language by writing localStorage 'lang' plus html lang/dir and body dir
  // (see applyLanguage in the pages). The install button used to be hardcoded Arabic, so an
  // English visitor got an Arabic call to action. Read the state the same way the pages write it.
  function pageLang() {
    try {
      var saved = localStorage.getItem('lang');
      if (saved === 'en' || saved === 'ar') return saved;
    } catch (e) {}
    var hl = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (hl.indexOf('en') === 0) return 'en';
    if (hl.indexOf('ar') === 0) return 'ar';
    if (document.body && document.body.dir === 'ltr') return 'en';
    if (document.documentElement.dir === 'ltr') return 'en';
    return 'ar';
  }
  var INSTALL_LABEL = { ar: 'ثبّت التطبيق', en: 'Install app' };
  var INSTALL_LABEL_SHORT = { ar: 'ثبّت', en: 'Install' };
  var INSTALL_ICON = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M21 3 10.4 13.6"/><path d="M21 3 14.6 21l-4.2-7.4L3 9.4z"/></svg>';
  function installLabel(short) {
    var L = pageLang();
    return (short ? INSTALL_LABEL_SHORT : INSTALL_LABEL)[L];
  }
  function paintInstallButton(btn, short) {
    if (!btn) return;
    var text = installLabel(short);
    btn.innerHTML = INSTALL_ICON + ' ' + text;
    btn.setAttribute('aria-label', text);
    btn.setAttribute('title', text);
    btn.setAttribute('dir', pageLang() === 'en' ? 'ltr' : 'rtl');
  }
  function watchInstallLanguage() {
    var btn = document.getElementById('pwa-install-btn');
    if (!btn) return;
    var last = null;
    function sync() {
      var L = pageLang();
      if (L === last) return;
      last = L;
      // the auto-hide step swaps to the short label; keep whatever state the button is in
      paintInstallButton(btn, btn.dataset.short === '1');
    }
    sync();
    try {
      new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
      if (document.body) new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['dir', 'class'] });
      window.addEventListener('storage', sync);
    } catch (e) {}
    // a page that swaps language without touching lang/dir still gets picked up
    var iv = setInterval(function () {
      if (!document.body.contains(btn)) { clearInterval(iv); return; }
      sync();
    }, 1500);
  }

  // Installing is a phone action. index.html already hid this pill on desktop and looked
  // right; doing it here means no page has to remember, and the pill can never float over
  // a card or a control at desktop widths.
  var INSTALL_MAX_WIDTH = 768;
  function showInstallButton() {
    if (document.getElementById('pwa-install-btn')) return;
    if (window.innerWidth > INSTALL_MAX_WIDTH) return;
    
    const btn = document.createElement('button');
    btn.id = 'pwa-install-btn';
    paintInstallButton(btn, false);
    btn.onclick = promptInstall;
    btn.style.cssText = `
      position: fixed;
      bottom: calc(84px + env(safe-area-inset-bottom, 0px));
      right: 14px;
      z-index: 9990;
      padding: 11px 18px;
      background: linear-gradient(135deg, #7C3AED, #5B21B6);
      color: #fff;
      border: 1px solid rgba(167, 139, 250, 0.55);
      border-radius: 999px;
      font-family: 'Cairo', sans-serif;
      font-weight: 900;
      font-size: 13.5px;
      cursor: pointer;
      box-shadow: 0 10px 26px rgba(91, 33, 182, 0.42);
      display: inline-flex;
      align-items: center;
      gap: 8px;
      animation: pwaPulse 2.6s infinite;
    `;
    
    // إضافة الأنيميشن
    if (!document.getElementById('pwa-style')) {
      const style = document.createElement('style');
      style.id = 'pwa-style';
      style.textContent = `
        @keyframes pwaPulse {
          0%, 100% { transform: scale(1); box-shadow: 0 10px 26px rgba(91, 33, 182, 0.42); }
          50% { transform: scale(1.04); box-shadow: 0 14px 34px rgba(124, 58, 237, 0.6); }
        }
        #pwa-install-btn:hover {
          transform: scale(1.06) !important;
        }
        @media (min-width: 769px) {
          #pwa-install-btn { bottom: 20px; right: 24px; }
        }
        /* On a phone the button is a full-width bar docked on top of the tab bar, the same
           shape index.html has always had. A floating lozenge sat over whatever scrolled
           underneath it, and taps in that corner hit the pill instead of the card behind it.
           !important is deliberate: page stylesheets in the wild style this id too. */
        @media (max-width: 768px) {
          #pwa-install-btn {
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            bottom: calc(var(--pwa-tabbar, 0px) + env(safe-area-inset-bottom, 0px)) !important;
            border-radius: 14px 14px 0 0 !important;
            border-width: 1px 0 0 0 !important;
            justify-content: center !important;
            padding: 10px 16px !important;
            box-sizing: border-box !important;
            animation: none !important;
            transform: none !important;
            box-shadow: 0 -8px 22px rgba(0, 0, 0, 0.35) !important;
          }
          #pwa-install-btn:hover { transform: none !important; }
        }
        #pwa-install-btn.dismissed {
          display: none !important;
        }
      `;
      document.head.appendChild(style);
    }
    
    // the dock sits on top of the tab bar, whatever height this page's tab bar is
    function syncTabbarHeight() {
      var bar = document.querySelector('.mobile-tabbar');
      var h = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
      if (h > 0) document.documentElement.style.setProperty('--pwa-tabbar', h + 'px');
      else document.documentElement.style.removeProperty('--pwa-tabbar');
    }
    syncTabbarHeight();
    window.addEventListener('resize', syncTabbarHeight);
    document.body.appendChild(btn);
    watchInstallLanguage();
    if (!window.__pwaInstallResize) {
      window.__pwaInstallResize = true;
      window.addEventListener('resize', function () {
        if (window.innerWidth > INSTALL_MAX_WIDTH) hideInstallButton();
        else if (deferredPrompt) showInstallButton();
      });
    }
    
    // Auto-hide بعد 30 ثانية لو المستخدم مادوسش
    setTimeout(() => {
      if (btn && !btn.classList.contains('dismissed')) {
        btn.style.opacity = '0.7';
        btn.dataset.short = '1';
        paintInstallButton(btn, true);
      }
    }, 30000);
  }
  
  function hideInstallButton() {
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.remove();
  }
  
  async function promptInstall() {
    if (!deferredPrompt) {
      showToast('التثبيت مش متاح — جرب من قائمة المتصفح', 'warn');
      return;
    }
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log('[PWA] Install choice:', outcome);
    
    if (outcome === 'accepted') {
      showToast('جاري تثبيت التطبيق...');
    }
    
    deferredPrompt = null;
    hideInstallButton();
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
    
    let indicator = document.getElementById('pwa-online-indicator');
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = 'pwa-online-indicator';
      indicator.style.cssText = `
        position: fixed;
        bottom: calc(env(safe-area-inset-bottom, 0px) + ${document.querySelector('.mobile-tabbar') ? 84 : 20}px + 64px);
        left: 50%;
        transform: translateX(-50%);
        z-index: 99999;
        padding: 8px 20px;
        border-radius: 20px;
        font-family: 'Cairo', sans-serif;
        font-weight: 900;
        font-size: 13px;
        transition: all 0.3s;
        display: none;
      `;
      document.body.appendChild(indicator);
    }
    
    if (isOnline) {
      indicator.style.background = 'linear-gradient(135deg, #10b981, #059669)';
      indicator.style.color = '#fff';
      indicator.style.border = '2px solid #fff';
      indicator.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> متصل بالإنترنت';
      indicator.style.display = 'block';
      setTimeout(() => indicator.style.display = 'none', 2500);
      
      // مزامنة النتائج المعلقة
      syncPendingScores();
    } else {
      indicator.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
      indicator.style.color = '#000';
      indicator.style.border = '2px solid #fff';
      indicator.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M10.6 6.2a2 2 0 0 1 3.2 0l1.4 1.6a2 2 0 0 0 1.6.7l2.2-.2a1.6 1.6 0 0 1 1.6 1.9l-.3 1.6a2 2 0 0 1-2.2 1.6"/><path d="M6.4 6.6a2 2 0 0 0-.6 2.6l1 1.6a2 2 0 0 1-.2 2.3l-1.4 1.5a1.6 1.6 0 0 0 .5 2.4l1.4.8a2 2 0 0 0 2.4-.6"/><path d="m3 3 18 18"/></svg> أوفلاين — الكويزات شغالة';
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
        if (reg && reg.showNotification) { await reg.showNotification('فيه تحديث جديد على Plot Twist', opts); return; }
      }
      new Notification('فيه تحديث جديد على Plot Twist', opts);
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
