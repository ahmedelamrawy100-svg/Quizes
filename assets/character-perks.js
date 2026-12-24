/* Character perks — what the equipped character actually does in play.
   The equipped character is users_data/<user>/profilePic, which holds the
   character art URL; this module maps that art back to a character id and
   exposes the bonus so the quiz engine can apply it in one place.

   Loaded by the quiz pages and by avatars.html. Everything here is opt-in from
   the caller's side: if this file fails to load, window.PTPerks is undefined and
   the quiz engine behaves exactly as before. */
(function () {
  'use strict';

  var DB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';

  /* The eight characters, their art, and their perk. One table: the card text,
     the quiz maths and the shop discount all read from here. */
  var PERKS = {
    intern:    { art: 'assets/ui/pt-av-intern.jpg',    ar: 'من غير أي مكافأة', en: 'No bonus' },
    reporter:  { art: 'assets/ui/pt-av-reporter.jpg',  ar: '+5% كوينز من كل كويز', en: '+5% coins from every quiz', coinMul: 1.05 },
    agent:     { art: 'assets/ui/pt-av-agent.jpg',     ar: 'تخطي السؤال أرخص بـ10%', en: 'Skip question costs 10% less', skipDiscount: 0.10 },
    android:   { art: 'assets/ui/pt-av-android.jpg',   ar: '+5 ثواني على عداد كل سؤال', en: '+5 seconds on every question timer', extraSeconds: 5 },
    hacker:    { art: 'assets/ui/pt-av-hacker.jpg',    ar: 'خصم 10% على أسعار المتجر', en: '10% off shop prices', shopDiscount: 0.10 },
    director:  { art: 'assets/ui/pt-av-director.jpg',  ar: 'مرة كل كويز: شيل إجابتين غلط', en: 'Once per quiz: remove two wrong answers', once: 'director' },
    detective: { art: 'assets/ui/pt-av-detective.jpg', ar: 'مرة كل كويز: إظهار الإجابة الصح، والسؤال ده من غير كوينز', en: 'Once per quiz: reveal the correct answer; that question pays no coins', once: 'detective' },
    phantom:   { art: 'assets/ui/pt-av-phantom.jpg',   ar: '+25% XP و+10% كوينز', en: '+25% XP and +10% coins', coinMul: 1.10, xpMul: 1.25 }
  };

  var currentId = '';
  var used = {};            /* once-per-quiz uses spent in this quiz */
  var revealed = 0;         /* questions played with the Detective's reveal */
  var bar = null;

  function idFromPic(pic) {
    var p = String(pic || '');
    if (!p) return '';
    p = p.replace(/^https?:\/\/[^/]+\//, '').replace(/^\.?\//, '');
    for (var id in PERKS) {
      if (!Object.prototype.hasOwnProperty.call(PERKS, id)) continue;
      if (p === PERKS[id].art) return id;
    }
    return '';
  }

  function currentUser() {
    try { return localStorage.getItem('loggedInUser') || ''; } catch (e) { return ''; }
  }

  function lang() {
    try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }

  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }

  /* ---------- the quiz maths ---------- */

  function perk() { return PERKS[currentId] || null; }

  function applyCoins(amount) {
    var p = perk();
    var n = num(amount, 0);
    if (p && p.coinMul) n = n * p.coinMul;
    if (revealed > 0) {
      /* the Detective's reveal makes that question coin-free: take one
         per-question share out of the payout for each revealed question */
      var perQ = n / Math.max(1, num(window.ptQuestionTotal, 1));
      n = Math.max(0, n - perQ * revealed);
    }
    return Math.floor(n);
  }

  function applyXP(amount) {
    var p = perk();
    var n = num(amount, 0);
    if (p && p.xpMul) n = n * p.xpMul;
    return Math.floor(n);
  }

  function skipCost(base) {
    var p = perk();
    var n = num(base, 0);
    if (p && p.skipDiscount) n = n * (1 - p.skipDiscount);
    return Math.max(0, Math.round(n));
  }

  function extraSeconds() {
    var p = perk();
    return p && p.extraSeconds ? p.extraSeconds : 0;
  }

  function shopPrice(base) {
    var p = perk();
    var n = num(base, 0);
    if (p && p.shopDiscount) n = n * (1 - p.shopDiscount);
    return Math.max(0, Math.round(n));
  }

  /* ---------- once-per-quiz state ---------- */

  function onceAvailable(kind) { return !used[kind]; }
  function markUsed(kind) { used[kind] = true; render(); }
  function reset() { used = {}; revealed = 0; render(); }

  /* ---------- the visible control ---------- */

  function render() {
    if (!bar || typeof bar.querySelector !== 'function') return;
    var p = perk();
    var show = !!(p && p.once);
    bar.style.display = show ? 'flex' : 'none';
    if (!show) return;
    var btn = bar.querySelector('button');
    if (!btn) return;
    var spent = !onceAvailable(p.once);
    btn.disabled = spent;
    btn.textContent = (p.once === 'director'
      ? (lang() === 'en' ? 'Remove 2 wrong answers' : 'شيل إجابتين غلط')
      : (lang() === 'en' ? 'Reveal the answer' : 'إظهار الإجابة')) +
      (spent ? (lang() === 'en' ? ' — used' : ' — استُخدمت') : '');
    btn.setAttribute('aria-disabled', spent ? 'true' : 'false');
  }

  function useOnce(kind, onUse) {
    if (!onceAvailable(kind)) return false;
    markUsed(kind);
    if (kind === 'detective') revealed++;
    try { if (typeof onUse === 'function') onUse(); } catch (e) { console.warn('perk action failed', e); }
    return true;
  }

  function mount() {
    if (bar || !perk() || !perk().once) return;
    bar = document.createElement('div');
    bar.className = 'pt-perk-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', lang() === 'en' ? 'Character perk' : 'ميزة الشخصية');
    bar.style.cssText = 'position:fixed;inset-inline-start:14px;bottom:14px;z-index:9998;display:flex;gap:8px;align-items:center;' +
      'padding:8px 10px;border-radius:14px;background:rgba(12,14,22,.92);border:1px solid rgba(167,139,250,.45);' +
      'box-shadow:0 10px 26px rgba(0,0,0,.45);font-family:inherit;';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pt-perk-btn';
    btn.style.cssText = 'cursor:pointer;border:0;border-radius:10px;padding:9px 12px;font:inherit;font-weight:800;' +
      'font-size:13px;color:#0b0d14;background:linear-gradient(135deg,#c4b5fd,#a78bfa);';
    btn.addEventListener('click', function () {
      if (!onceAvailable(perk().once)) return;
      window.dispatchEvent(new CustomEvent('pt:perk', { detail: { kind: perk().once } }));
      useOnce(perk().once);
    });
    bar.appendChild(btn);
    document.body.appendChild(bar);
    render();
  }

  /* ---------- wiring ---------- */

  function setCharacter(id) {
    currentId = PERKS[id] ? id : '';
    used = {};
    revealed = 0;
    if (perk() && perk().once) mount(); else if (bar) bar.style.display = 'none';
    render();
    try {
      window.dispatchEvent(new CustomEvent('pt:perkchanged', { detail: { id: currentId } }));
    } catch (e) {}
  }

  function load(userId) {
    var u = userId || currentUser();
    if (!u || !window.XMLHttpRequest) return;
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', DB + '/users_data/' + encodeURIComponent(u) + '/profilePic.json', true);
      xhr.onload = function () {
        if (xhr.status !== 200) return;
        var pic = '';
        try { pic = JSON.parse(xhr.responseText); } catch (e) { return; }
        setCharacter(idFromPic(pic));
      };
      xhr.send(null);
    } catch (e) { /* offline: no perk, the quiz still plays */ }
  }

  window.PTPerks = {
    table: PERKS,
    id: function () { return currentId; },
    perk: perk,
    line: function (id, language) {
      var p = PERKS[id];
      if (!p) return '';
      return (language || lang()) === 'en' ? p.en : p.ar;
    },
    setCharacter: setCharacter,
    load: load,
    applyCoins: applyCoins,
    applyXP: applyXP,
    skipCost: skipCost,
    extraSeconds: extraSeconds,
    shopPrice: shopPrice,
    onceAvailable: onceAvailable,
    useOnce: useOnce,
    reset: reset,
    mount: mount
  };

  /* a quiz page asks for the equipped character as soon as it is ready */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { load(); });
  } else {
    load();
  }
})();
