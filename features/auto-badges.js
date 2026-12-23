/* ═══════════════════════════════════════════════════════════════════
   FEATURE 4: AUTO BADGES (شارات تلقائية)
   Node: unlocked_badges/{userId}/{badgeId} = { unlockedAt }
   Legacy mirror: badges/{userId}/{badgeName} = true  (نفس الشكل اللي لوحة الأونر بتقراه)
   ═══════════════════════════════════════════════════════════════════ */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, get, set, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const FB = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const db = getDatabase(getApps().length ? getApps()[0] : initializeApp(FB));
const CU = (localStorage.getItem('loggedInUser') || '').toLowerCase();

// تعريف البادجات — كل بادج ليه شرط
export const BADGE_DEFINITIONS = [
  { id: 'first_quiz',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', name: 'أول خطوة',   desc: 'أكملت أول كويز',        check: s => s.totalQuizzes >= 1 },
  { id: 'quiz_10',        icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.9"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>', name: 'مبتدئ',      desc: '10 كويزات مكتملة',      check: s => s.totalQuizzes >= 10 },
  { id: 'quiz_50',        icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3c3.2 4 5.6 6.2 5.6 9.7A5.6 5.6 0 0 1 6.4 12.7C6.4 9.6 8 7.6 9.4 5.6c.4 2 1.4 3 2.5 3.6.7-2 .4-4.1.1-6.2z"/></svg>', name: 'محترف',      desc: '50 كويز مكتمل',         check: s => s.totalQuizzes >= 50 },
  { id: 'quiz_100',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M8 4h8v4.6a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.4A3.2 3.2 0 0 0 8 10"/><path d="M16 5.4h2.6v1.4A3.2 3.2 0 0 1 16 10"/><path d="M12 12.6V17"/><path d="M8.4 20.4h7.2l-.8-3.4H9.2z"/></svg>', name: 'أسطورة',     desc: '100 كويز مكتمل',        check: s => s.totalQuizzes >= 100 },
  { id: 'xp_100',         icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M11 3.2a.9.9 0 0 1 1.7 0l1 4.4a2 2 0 0 0 1.5 1.5l4.4 1a.9.9 0 0 1 0 1.7l-4.4 1a2 2 0 0 0-1.5 1.5l-1 4.4a.9.9 0 0 1-1.7 0l-1-4.4a2 2 0 0 0-1.5-1.5l-4.4-1a.9.9 0 0 1 0-1.7l4.4-1a2 2 0 0 0 1.5-1.5z"/><path d="M18.6 3v3.2"/><path d="M20.2 4.6h-3.2"/></svg>', name: 'مبتدئ XP',   desc: '100 XP',                check: s => s.xp >= 100 },
  { id: 'xp_1000',        icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.4 3.4h11.2l3.4 5.4L12 21 3 8.8z"/><path d="M3 8.8h18"/><path d="m9.2 3.4-2.4 5.4L12 21"/><path d="m14.8 3.4 2.4 5.4L12 21"/></svg>', name: 'جامع XP',    desc: '1,000 XP',              check: s => s.xp >= 1000 },
  { id: 'xp_10000',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 17.5h16"/><path d="M5.2 17.5 3.4 7.6l4.9 3.5L12 5.4l3.7 5.7 4.9-3.5-1.8 9.9"/></svg>', name: 'إمبراطور',   desc: '10,000 XP',             check: s => s.xp >= 10000 },
  { id: 'streak_3',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3c3.2 4 5.6 6.2 5.6 9.7A5.6 5.6 0 0 1 6.4 12.7C6.4 9.6 8 7.6 9.4 5.6c.4 2 1.4 3 2.5 3.6.7-2 .4-4.1.1-6.2z"/></svg>', name: 'مستمر',      desc: 'ستريك 3 أيام',          check: s => s.streak >= 3 },
  { id: 'streak_7',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3c3.2 4 5.6 6.2 5.6 9.7A5.6 5.6 0 0 1 6.4 12.7C6.4 9.6 8 7.6 9.4 5.6c.4 2 1.4 3 2.5 3.6.7-2 .4-4.1.1-6.2z"/></svg>', name: 'أسبوع كامل',desc: 'ستريك 7 أيام',        check: s => s.streak >= 7 },
  { id: 'streak_30',      icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3c3.2 4 5.6 6.2 5.6 9.7A5.6 5.6 0 0 1 6.4 12.7C6.4 9.6 8 7.6 9.4 5.6c.4 2 1.4 3 2.5 3.6.7-2 .4-4.1.1-6.2z"/></svg>', name: 'شهر كامل',desc: 'ستريك 30 يوم',       check: s => s.streak >= 30 },
  { id: 'perfect_score',  icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3 4.6 6v5.6c0 4.3 3 7.7 7.4 8.9 4.4-1.2 7.4-4.6 7.4-8.9V6z"/><path d="m8.6 11.6 2.4 2.4 4.4-4.4"/></svg>', name: 'كامل العدد', desc: 'جاوبت كل الأسئلة صح',  check: s => s.lastScore > 0 && s.lastScore === s.lastTotal },
  { id: 'social_5',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', name: 'اجتماعي',    desc: 'عندك 5 أصدقاء',        check: s => s.friendsCount >= 5 },
  { id: 'rich_1000',      icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 3h5.2l-1.4 3.2h-2.4z"/><path d="M7.8 6.2h8.4l1.8 4.2a7 7 0 0 1-6 10h-.1a7 7 0 0 1-6-10z"/></svg>', name: 'غني',        desc: '1,000 كوينز',           check: s => s.coins >= 1000 },
  { id: 'collector_10',   icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="15.4" r="4.6"/><path d="m8.4 11.2-2.6-7h12.4l-2.6 7"/><path d="m9.6 4.2 2.4 4 2.4-4"/><path d="m12 13.4.9 1.9 2 .3-1.5 1.5.4 2-1.8-1-1.8 1 .4-2-1.5-1.5 2-.3z"/></svg>', name: 'جامع',       desc: '10 بادجات',             check: s => s.badgesCount >= 10 },
  { id: 'all_rounder',    icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="m12 3.2 2.7 5.7 6.2.8-4.6 4.4 1.2 6.2L12 17.4l-5.5 2.9 1.2-6.2L3.1 9.7l6.2-.8z"/></svg>', name: 'شامل',       desc: 'لعبت كل الكويزات',     check: s => s.uniqueQuizzes >= 16 },
];

let cache = {};
let statCache = {};

// جلب إحصائيات اللاعب من مختلف الـ nodes
async function loadPlayerStats() {
  const [userSnap, scoresSnap, friendsSnap, badgesSnap] = await Promise.all([
    get(ref(db, `users_data/${CU}`)),
    get(ref(db, 'scores/' + CU)),
    get(ref(db, `friends/${CU}`)),
    get(ref(db, `unlocked_badges/${CU}`))
  ]);

  const userData = userSnap.val() || {};
  const scores = scoresSnap.val() || {};
  const friends = friendsSnap.val() || {};
  const unlocked = badgesSnap.val() || {};

  let totalQuizzes = 0;
  const uniqueQuizSet = new Set();
  let lastScore = 0, lastTotal = 0, lastTime = 0;

  for (const quizKey in scores) {
    let quizBest = 0, quizBestTotal = 0;
    for (const attemptId in scores[quizKey]) {
      const a = scores[quizKey][attemptId];
      if ((a.time || 0) > lastTime) {
        lastTime = a.time || 0;
        lastScore = a.score || 0;
        lastTotal = a.total || 0;
      }
      if ((a.score || 0) > quizBest) { quizBest = a.score || 0; quizBestTotal = a.total || 0; }
    }
    if (quizBest > 0) { totalQuizzes++; uniqueQuizSet.add(quizKey); }
  }

  return {
    totalQuizzes,
    uniqueQuizzes: uniqueQuizSet.size,
    xp: userData.xp || 0,
    coins: userData.coins || 0,
    streak: userData.streak || 0,
    friendsCount: Object.keys(friends).length,
    badgesCount: Object.keys(unlocked).length,
    lastScore, lastTotal
  };
}

// مفتاح آمن لمسار Firebase: الأيقونة بقت SVG فيه نقط وشرطة، وأي نقطة أو قوس في اسم المسار Firebase بيرفضه
function legacyBadgeKey(badge) {
  const key = String(badge.name || '').replace(/[.#$\[\]\/]/g, ' ').replace(/\s+/g, ' ').trim();
  return key || badge.id;
}

// الفحص الرئيسي — يشتغل بعد كل كويز وكل ما اللاعب يدخل الموقع
export async function checkAndUnlockBadges() {
  if (!CU) return [];
  try {
    statCache = await loadPlayerStats();
    const unlockedSnap = await get(ref(db, `unlocked_badges/${CU}`));
    const unlocked = unlockedSnap.val() || {};
    const newBadges = [];

    for (const badge of BADGE_DEFINITIONS) {
      if (unlocked[badge.id]) continue;
      if (badge.check(statCache)) {
        await set(ref(db, `unlocked_badges/${CU}/${badge.id}`), { unlockedAt: Date.now() });
        // كمان ضيفه في badges القديم عشان يظهر في البروفايل
        await set(ref(db, `badges/${CU}/${legacyBadgeKey(badge)}`), true);
        newBadges.push(badge);
        showBadgeToast(badge);
      }
    }
    return newBadges;
  } catch (e) {
    console.error('Badge check error:', e);
    return [];
  }
}

function showBadgeToast(badge) {
  const t = document.createElement('div');
  t.className = 'badge-toast';
  t.innerHTML = `<span style="font-size:32px;">${badge.icon}</span><div><div style="font-size:13px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M3.2 20.8 8.4 7.2l8.4 8.4z"/><path d="M13.8 3.2c1.2 1.6 1.2 3.8 0 5.4"/><path d="M18.6 4.8c1.7 1.2 2.3 3.4 1.2 5.6"/><path d="M16.2 12.4c1.7-.6 3.9 0 5 1.7"/></svg> بادج جديد!</div><div style="font-size:16px;">${badge.name}</div></div>`;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = '0.5s'; setTimeout(() => t.remove(), 500); }, 4000);
}

// عرض كل البادجات (المفتوحة والمقفولة)
export async function renderBadgesWall(container) {
  if (!CU) { container.innerHTML = '<p style="text-align:center;padding:20px;color:#aaa;">سجل دخول الأول</p>'; return; }
  const snap = await get(ref(db, `unlocked_badges/${CU}`));
  const unlocked = snap.val() || {};

  container.innerHTML = BADGE_DEFINITIONS.map(b => {
    const isUnlocked = !!unlocked[b.id];
    return `
      <div class="badge-item-new ${isUnlocked ? 'unlocked' : 'locked'}" title="${b.desc}">
        <div class="badge-icon-lg">${isUnlocked ? b.icon : '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="4.6" y="10.4" width="14.8" height="10.6" rx="2.6"/><path d="M8.2 10.4V7.4a3.8 3.8 0 0 1 7.6 0v3"/></svg>'}</div>
        <div class="badge-name-lg">${b.name}</div>
        <div class="badge-desc-lg">${b.desc}</div>
      </div>
    `;
  }).join('');
}

// تشغيل تلقائي عند تحميل الصفحة
export function initAutoBadges() {
  if (!CU) return;
  // فحص أول ما الصفحة تفتح (بعد 2 ثانية عشان ميعطلش التحميل)
  setTimeout(() => checkAndUnlockBadges(), 2000);
}

window.NFAutoBadges = { checkAndUnlockBadges, renderBadgesWall, initAutoBadges, BADGE_DEFINITIONS };
