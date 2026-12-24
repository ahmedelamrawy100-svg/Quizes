import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, runTransaction, get } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = { 
    apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", 
    authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", 
    databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", 
    projectId: "quiz-hub-app-f4cd0", 
    storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", 
    messagingSenderId: "282772179392", 
    appId: "1:282772179392:web:64646d757592b29ff3a025" 
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);

// 1. دالة حقن واجهة الزعيم في الصفحة
function injectWorldBossUI() {
    if (document.getElementById('worldBossWidget')) return;

    const widgetHTML = `
    <div id="worldBossWidget" style="display: none; width: 100%; max-width: 1200px; margin: 0 auto 20px auto; background: linear-gradient(135deg, #1a0000, #330000); border: 2px solid #ff0000; border-radius: 15px; padding: 20px; box-shadow: 0 0 30px rgba(255,0,0,0.3); position: relative; overflow: hidden; direction: rtl;">
        <div style="position: absolute; top: -50px; right: -50px; font-size: 150px; opacity: 0.05; pointer-events: none;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.2 9.2 3 4.2l4.8 1.5"/><path d="M18.8 9.2 21 4.2l-4.8 1.5"/><path d="M4.8 11.8a7.2 7.2 0 0 1 14.4 0c0 4.6-2.7 8.6-7.2 8.6s-7.2-4-7.2-8.6z"/><circle cx="9.4" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><path d="M9.2 15.6h5.6"/></svg></div>
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; position: relative; z-index: 2;">
            <div>
                <h2 style="color: #ff0000; margin: 0; font-size: 24px; display: flex; align-items: center; gap: 10px; font-family: Cairo, sans-serif;">
                    <span style="animation: pulse 2s infinite;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.2 9.2 3 4.2l4.8 1.5"/><path d="M18.8 9.2 21 4.2l-4.8 1.5"/><path d="M4.8 11.8a7.2 7.2 0 0 1 14.4 0c0 4.6-2.7 8.6-7.2 8.6s-7.2-4-7.2-8.6z"/><circle cx="9.4" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><path d="M9.2 15.6h5.6"/></svg></span> الزعيم العالمي: <span id="bossName" style="color: #ffd700;">جاري التحميل...</span>
                </h2>
                <p style="color: #aaa; margin: 5px 0 0 0; font-size: 14px; font-family: Cairo, sans-serif;">اتحد مع باقي اللاعبين عشان تهزموه!</p>
            </div>
            <div style="text-align: left; direction: ltr; font-family: Cairo, sans-serif;">
                <span style="color: #ffd700; font-weight: bold; font-size: 18px;" id="bossHpText">0 / 0 HP</span>
            </div>
        </div>
        <div style="width: 100%; background: rgba(0,0,0,0.8); height: 25px; border-radius: 15px; margin-top: 15px; overflow: hidden; border: 1px solid #551111; position: relative; z-index: 2;">
            <div id="bossHpBar" style="width: 100%; height: 100%; background: linear-gradient(90deg, #ff0000, #8b0000); transition: width 1s ease-out; box-shadow: 0 0 10px #ff0000;"></div>
            <div style="position: absolute; inset: 0; display: flex; justify-content: center; align-items: center; font-size: 12px; font-weight: bold; color: #fff; text-shadow: 1px 1px 2px #000; font-family: Cairo, sans-serif;" id="bossPercent">100%</div>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 10px; font-size: 13px; color: #aaa; font-family: Cairo, sans-serif; position: relative; z-index: 2;">
            <span><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M14.6 4.2 20 3l-1.2 5.4-8 8-1.2-1.2z"/><path d="m9.4 19.8-5.4 1.2 1.2-5.4 8-8 1.2 1.2z"/><path d="m11.6 12.4-1.2 1.2"/><path d="m3 21 2.4-2.4"/><path d="m18.6 15.6 2.4 2.4"/></svg> ضررك: <b id="myBossDamage" style="color: #ff9800;">0</b></span>
            <span><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.8 3h10.4"/><path d="M6.8 21h10.4"/><path d="M7.6 3c0 4.2 4.4 5.6 4.4 9s-4.4 4.8-4.4 9"/><path d="M16.4 3c0 4.2-4.4 5.6-4.4 9s4.4 4.8 4.4 9"/></svg> ينتهي: <b id="bossTimeLeft" style="color: #00bcd4;">--</b></span>
        </div>
    </div>
    `;

    // Only the homepage shell hosts the boss card. Quiz pages and section pages
    // must not get a second copy injected at the top of their layout.
    const mainContent = document.getElementById('mainContent');
    if (!mainContent) return;
    const announcementBar = document.getElementById('announcement-bar');

    if (announcementBar) {
        announcementBar.insertAdjacentHTML('afterend', widgetHTML);
    } else if (mainContent) {
        mainContent.insertAdjacentHTML('afterbegin', widgetHTML);
    } else {
        document.body.insertAdjacentHTML('afterbegin', widgetHTML);
    }
}

// 2. الاستماع للبيانات
export function listenToWorldBoss() {
    // حقن الواجهة أول ما الصفحة تفتح
    setTimeout(injectWorldBossUI, 1000);

    const currentUser = (localStorage.getItem('loggedInUser') || '').toLowerCase();
    if (!currentUser) return; // لو مش مسجل دخول مفيش داتا هتظهر

    onValue(ref(db, 'world_boss/current'), (snapshot) => {
        const widget = document.getElementById('worldBossWidget');
        if (!widget) return;

        // لو مفيش بيانات في الفايربيز، نخفي الواجهة
        if (!snapshot.exists()) {
            widget.style.display = 'none';
            console.log("World Boss: No data in Firebase yet.");
            return;
        }

        const boss = snapshot.val();
        
        if (!boss.active || boss.currentHp <= 0) {
            widget.style.display = 'none';
            return;
        }

        // إظهار الواجهة
        widget.style.display = 'block';
        
        const nameEl = document.getElementById('bossName');
        const hpTextEl = document.getElementById('bossHpText');
        const hpBarEl = document.getElementById('bossHpBar');
        const percentEl = document.getElementById('bossPercent');

        if (nameEl) nameEl.innerText = boss.name || 'زعيم مجهول';
        if (hpTextEl) hpTextEl.innerText = `${(boss.currentHp || 0).toLocaleString()} / ${(boss.maxHp || 0).toLocaleString()}`;
        
        const percent = Math.max(0, Math.min(100, ((boss.currentHp || 0) / (boss.maxHp || 1)) * 100));
        if (hpBarEl) hpBarEl.style.width = `${percent}%`;
        if (percentEl) percentEl.innerText = `${Math.round(percent)}%`;

        const bossBar = document.getElementById('bossHpBar');
        const bossTrack = bossBar ? bossBar.parentElement : null;
        if (bossTrack) bossTrack.setAttribute('aria-valuenow', String(Math.round(percent)));

        const timeEl = document.getElementById('bossTimeLeft');
        if (timeEl) {
            if (timeEl._bossTimer) clearInterval(timeEl._bossTimer);
            /* Separate boxes, never one text run: "21\u064a 22:01:13" in a
               right-to-left line is what read as "2121:55:37" on the card. A
               number in its own element cannot be reordered by bidi, so every
               field is a number box plus a unit box - days, hours, minutes -
               and the seconds ride with the minutes only under an hour. The
               .boss-cd-n / .boss-cd-u rules live on both pages that show this
               card (index.html and boss.html). */
            const en = () => {
                const lang = (document.documentElement.lang || '').toLowerCase();
                return lang.indexOf('en') === 0 || document.documentElement.dir === 'ltr';
            };
            const renderTime = () => {
                if (!boss.endTime) { timeEl.textContent = '--:--:--'; return; }
                const left = Math.max(0, boss.endTime - Date.now());
                const total = Math.floor(left / 1000);
                const days = Math.floor(total / 86400);
                const hours = Math.floor((total % 86400) / 3600);
                const minutes = Math.floor((total % 3600) / 60);
                const seconds = total % 60;
                const pad = (n) => String(n).padStart(2, '0');
                const unit = (n, u) => '<span class="boss-cd-n">' + n + '</span><span class="boss-cd-u">' + u + '</span>';
                const secs = unit(pad(seconds), en() ? 's' : '\u062b\u0627\u0646\u064a\u0629');
                if (days > 0) {
                    timeEl.innerHTML = unit(days, en() ? 'd' : '\u064a\u0648\u0645') +
                        unit(hours, en() ? 'h' : '\u0633\u0627\u0639\u0629') +
                        unit(minutes, en() ? 'm' : '\u062f\u0642\u064a\u0642\u0629');
                } else if (hours > 0) {
                    timeEl.innerHTML = unit(hours, en() ? 'h' : '\u0633\u0627\u0639\u0629') +
                        unit(minutes, en() ? 'm' : '\u062f\u0642\u064a\u0642\u0629') + secs;
                } else {
                    timeEl.innerHTML = unit(minutes, en() ? 'm' : '\u062f\u0642\u064a\u0642\u0629') + secs;
                }
            };
            renderTime();
            timeEl._bossTimer = setInterval(renderTime, 1000);
        }
    });

    // الاستماع لضرر اللاعب
    onValue(ref(db, `world_boss/damage/${currentUser}`), (snapshot) => {
        const myDmg = document.getElementById('myBossDamage');
        if (myDmg) myDmg.innerText = snapshot.exists() ? snapshot.val().toLocaleString() : '0';
    });
}

// 3. إرسال الضرر
export async function sendDamageToBoss(playerScore) {
    const currentUser = (localStorage.getItem('loggedInUser') || '').toLowerCase();
    if (!currentUser || playerScore <= 0) return;

    try {
        const bossSnap = await get(ref(db, 'world_boss/current'));
        if (!bossSnap.exists()) return;
        
        const boss = bossSnap.val();
        if (!boss.active || boss.currentHp <= 0) return;

        const damage = playerScore * 10;

        // خصم الدم بأمان
        await runTransaction(ref(db, 'world_boss/current/currentHp'), (currentHp) => {
            if (currentHp === null) return null;
            return Math.max(0, currentHp - damage);
        });

        // تسجيل ضرر اللاعب
        await runTransaction(ref(db, `world_boss/damage/${currentUser}`), (currentDmg) => {
            return (currentDmg || 0) + damage;
        });

    } catch (e) {
        console.error("World Boss Error:", e);
    }
}

// تشغيل تلقائي
listenToWorldBoss();