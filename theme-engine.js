import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
/* Living Worlds: the seasonal calendar runs first and owns the page while a
   season or an occasion is live. Loaded here, so every page that already has a
   theme has the calendar too — no page needs a new script tag. */
import "./assets/ui/pt-seasonal.js";

const FB = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const app = getApps().length ? getApp() : initializeApp(FB);
const db = getDatabase(app);
const CU = (localStorage.getItem('loggedInUser') || '').toLowerCase();

/* true while a seasonal theme is painting the page: the player's own theme
   waits underneath and comes back the moment the season ends. */
const seasonOn = () => !!document.documentElement.getAttribute('data-season-theme');

if (CU) {
  let bgEl = document.getElementById('app-bg');
  if (!bgEl) { bgEl = document.createElement('div'); bgEl.id = 'app-bg'; document.body.prepend(bgEl); }

  let ovEl = document.getElementById('app-overlay');
  if (!ovEl) { ovEl = document.createElement('div'); ovEl.id = 'app-overlay'; document.body.prepend(ovEl); }

  let particlesContainer = document.getElementById('theme-particles');
  if (!particlesContainer) {
    particlesContainer = document.createElement('div');
    particlesContainer.id = 'theme-particles';
    document.body.appendChild(particlesContainer);
  }

  let styleEl = document.getElementById('dynamic-theme-style');
  if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'dynamic-theme-style'; document.head.appendChild(styleEl); }

  let cachedTheme = null;
  try {
    const raw = localStorage.getItem('theme_cache');
    if (raw) cachedTheme = JSON.parse(raw);
  } catch(e) {}

  let isPreviewing = false;
  let realTheme = null;

  function applyTheme(theme) {
    const color = theme.color || '#ff0000';
    const bgImage = theme.bgImage ? `url('${theme.bgImage}')` : 'none';
    const bgColor = theme.bgColor || '#050510'; // لون غامق افتراضي
    const presetId = theme.presetId || 'default';
    const animation = theme.animation || 'none';

    const overlayColor = 'rgba(0,0,0,0.2)'; 

    // هنا التعديل: استخدمنا background بدل background-color عشان نمسح الـ gradient الفاتح
    styleEl.innerHTML = `
      html { background: ${bgColor} !important; }
      /* صورة الثيم على البودي نفسه بـ attachment:fixed — بتغطي الصفحة كلها متصلة،
         فمافيش طبقة منفصلة تطلع بلوك أزرق تحت آخر المحتوى، واللون فاضل زي ما هو */
      body { background-color: ${bgColor} !important; background-image: ${bgImage} !important; background-size: cover !important; background-position: center !important; background-attachment: fixed !important; background-repeat: no-repeat !important; }
      #app-bg { display: none !important; }
      #app-overlay { position: fixed; inset: 0; z-index: -2; background: ${overlayColor}; }
      :root, body { --accent: ${color} !important; --primary: ${color} !important; --gold: ${color} !important; }
      
      @keyframes smoothZoom { 0% { transform: scale(1); } 100% { transform: scale(1.15); } }

      #theme-particles { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
      .particle { position: absolute; top: -10vh; }

      .particle.sakura { background: #ffb7c5; border-radius: 12px 0 12px 0; box-shadow: 0 0 5px rgba(255,183,197,0.8); animation: fallRotate linear infinite; }
      @keyframes fallRotate { 0% { transform: translateY(0) rotate(0deg); opacity: 1; } 100% { transform: translateY(110vh) rotate(720deg); opacity: 0; } }

      .particle.rain { width: 2px !important; height: 30px !important; background: rgba(255,255,255,0.8); border-radius: 2px; animation: fallStraight linear infinite; }
      @keyframes fallStraight { 0% { transform: translateY(0); } 100% { transform: translateY(110vh); } }

      .particle.fire { border-radius: 50%; background: radial-gradient(circle, #ffdd66 0%, #ff5500 45%, rgba(255,0,0,0) 70%); animation: rise linear infinite; }
      @keyframes rise { 0% { transform: translateY(0) scale(1); opacity: 1; } 100% { transform: translateY(-110vh) scale(0); opacity: 0; } }

      .particle.star { background: radial-gradient(circle, #fff 0%, #ffe9a8 45%, rgba(255,215,0,0) 72%); border-radius: 50%; animation: twinkle ease-in-out infinite alternate; }
      @keyframes twinkle { 0%, 100% { opacity: 0.4; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.5); } }

      @keyframes themePulse { from { opacity: 0.35; } to { opacity: 1; } }
    `;

    // A filter/animation on <body> turns body into the containing block for every
    // position:fixed descendant (dialogs, drawers, toasts), so the pulse effect
    // lives on its own fixed decorative layer instead of on the body.
    document.body.style.animation = '';
    document.body.style.filter = '';
    let pulseLayer = document.getElementById('theme-pulse');
    if (animation === 'pulse') {
      if (!pulseLayer) {
        pulseLayer = document.createElement('div');
        pulseLayer.id = 'theme-pulse';
        pulseLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(pulseLayer);
      }
      pulseLayer.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;' +
        'background:radial-gradient(circle at 50% 38%, rgba(255,255,255,0.12), rgba(255,255,255,0.03) 55%, transparent 75%);' +
        'animation:themePulse 3s infinite alternate;';
    } else if (pulseLayer) {
      pulseLayer.remove();
    }

    particlesContainer.innerHTML = '';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const isMobile = window.innerWidth < 768;
    // Low-end guard: few cores or a coarse pointer means an integrated GPU that
    // cannot composite hundreds of animated particles. Keep the look, cut the count.
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || isMobile;
    const factor = lowEnd ? 0.25 : 1;

    function createParticles(type, count) {
      const n = Math.max(6, Math.floor(count * factor));
      for (let i = 0; i < n; i++) {
        const p = document.createElement('div');
        p.className = `particle ${type}`;
        p.style.left = `${Math.random() * 100}%`;
        if (type === 'star') {
          p.style.top = `${Math.random() * 100}%`;
          p.style.animationDuration = `${Math.random() * 2 + 0.5}s`;
          p.style.animationDelay = `${Math.random() * 2}s`;
          p.style.width = p.style.height = `${Math.random() * 4 + 2}px`;
        } else if (type === 'fire') {
          p.style.bottom = `-10vh`;
          p.style.animationDuration = `${Math.random() * 2 + 1}s`;
          p.style.animationDelay = `-${Math.random() * 3}s`;
          p.style.width = p.style.height = `${Math.random() * 8 + 4}px`;
        } else {
          p.style.animationDuration = `${Math.random() * 3 + 1.5}s`;
          p.style.animationDelay = `-${Math.random() * 5}s`;
          if (type === 'sakura') p.style.width = p.style.height = `${Math.random() * 10 + 6}px`;
        }
        particlesContainer.appendChild(p);
      }
    }

    // Stop compositing particles while the tab is in the background.
    if (!window.__ptParticleVisibilityHooked) {
      window.__ptParticleVisibilityHooked = true;
      document.addEventListener('visibilitychange', () => {
        const box = document.getElementById('particles-container');
        if (!box) return;
        box.style.animationPlayState = document.hidden ? 'paused' : '';
        Array.from(box.children).forEach(el => { el.style.animationPlayState = document.hidden ? 'paused' : ''; });
      });
    }

    if (presetId === 'leg_sakura' || animation === 'sakura') createParticles('sakura', 80);
    else if (presetId === 'leg_storm' || animation === 'rain') createParticles('rain', 200);
    else if (presetId === 'leg_fire' || animation === 'fire') createParticles('fire', 100);
    else if (presetId === 'leg_space' || animation === 'star') createParticles('star', 150);
  }

  if (cachedTheme && !seasonOn()) {
    applyTheme(cachedTheme);
  }

  onValue(ref(db, `users_data/${CU}/activeTheme`), (snap) => {
    const theme = snap.val() || {};
    realTheme = {
      color: theme.color || '#ff0000',
      bgImage: theme.bgImage || null,
      bgColor: theme.bgColor || '#050510',
      presetId: theme.presetId || 'default',
      animation: theme.animation || 'none'
    };
    
    if (!isPreviewing && !seasonOn()) {
      applyTheme(realTheme);
    }
    
    try { localStorage.setItem('theme_cache', JSON.stringify(realTheme)); } catch(e) {}
  }, (err) => {
    console.error('[theme-engine] Firebase error:', err);
  });

  window.applyTemporaryTheme = (bgImage, animation) => {
    isPreviewing = true;
    const previewObj = {
      bgImage: bgImage,
      animation: animation,
      color: '#ff0000',
      presetId: 'preview'
    };
    applyTheme(previewObj);
  };

  window.revertTheme = () => {
    isPreviewing = false;
    if (seasonOn()) return;
    if (realTheme) {
      applyTheme(realTheme);
    }
  };

  /* the season ended while the page was open: hand the page back */
  window.addEventListener('pt-season-change', (e) => {
    if (e.detail && e.detail.theme) return;
    if (!isPreviewing && realTheme) applyTheme(realTheme);
  });
}
