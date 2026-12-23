/* ═══════════════════════════════════════════════════════════════════
   QUICK MATCH + PRESENCE DISPLAY — profile.html
   ═══════════════════════════════════════════════════════════════════
   1) حالة الاتصال: أي بروفايل بتفتحه يوريك صاحبه online أو offline
      (الكتابة نفسها في notifications.js — هنا العرض بس).
   2) Quick Match:
      - يظهر بس لما بتفتح بروفايل حد تاني مش بروفايلك.
      - بس لو انتم أصدقاء (friends/{me} فيه اسمه).
      - البیکر فيه كل الكويزات الأساسية (43) + كويزات المجتمع المنشورة.
      - لما تختار: بيتعمل room + challenge لصاحبك + إشعار حقيقي
        (بوب-أب قبول/رفض في صفحته + توست وWeb Notification).
      - أول ما يقبل — الاتنين بيتبعتوا لصفحة الكويز واللعبة تبدأ.
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, onValue, remove, escapeHtml } from './firebase-shared.js';

const me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
const params = new URLSearchParams(location.search);
const profileUser = ((params.get('user') || me) + '').trim().toLowerCase();

if (!profileUser || !me || profileUser === me) {
    // بروفايلي أنا — مفيش Quick Match ولا حالة اتصال
} else {
    boot();
}

function boot() {
    // حالة الاتصال لصاحب البروفايل (لأي حد مش أنا)
    renderPresencePill();

    // زر Quick Match — بس للأصدقاء
    get(ref(db, 'friends/' + me)).then((snap) => {
        let myFriends = snap.exists() ? snap.val() : null;
        if (!myFriends || !Object.keys(myFriends).some(k => k.toLowerCase() === profileUser)) return;
        renderQuickMatchButton();
    }).catch(() => { });
}

/* ═══════════ حبة حالة الاتصال ═══════════ */
function renderPresencePill() {
    const row = document.getElementById('badgesRow');
    if (!row) return;
    const pill = document.createElement('div');
    pill.id = 'presencePill';
    pill.style.cssText = 'margin-top:10px; font-size:13px; font-weight:900; font-family:Cairo; padding:6px 16px; border-radius:20px; display:inline-flex; align-items:center; gap:7px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#9aa; width:fit-content;';
    pill.textContent = 'جاري التحميل...';
    row.insertAdjacentElement('afterend', pill);

    onValue(ref(db, 'presence/' + profileUser), (snap) => {
        const v = snap.val() || {};
        const fresh = (Date.now() - (v.last_seen || 0)) < 5 * 60 * 1000; // نبضة كل دقيقة — لو مضي أكتر من 5 دقايق يبقى مفيش حد
        if (v.status === 'online' && fresh) {
            pill.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="5.6" fill="#34D399" stroke="none"/></svg> <span>متصل الآن</span>';
            pill.style.cssText += 'color:#10b981; border-color:rgba(16,185,129,0.5); background:rgba(16,185,129,0.12);';
        } else {
            const seen = v.last_seen ? new Date(v.last_seen).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : null;
            pill.innerHTML = seen ? `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="5.6" fill="#F5F6FA" stroke="none"/></svg> <span>غير متصل — آخر ظهور: ${seen}</span>` : '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="5.6" fill="#F5F6FA" stroke="none"/></svg> <span>غير متصل</span>';
            pill.style.cssText += 'color:#8a8a9a; border-color:rgba(255,255,255,0.15); background:rgba(255,255,255,0.06);';
        }
    });
}

/* ═══════════ زر Quick Match + البیکر ═══════════ */

/* كل الكويزات الأساسية (quizKey العرض + الملف) */
const CORE_QUIZZES = [
    { key: 'ahmedwaahmed', name: 'كويز أحمد وأحمد', file: 'Ahmed Wa Ahmed Quiz' },
    { key: 'akhyfok', name: 'كويز أخي فوق الشجرة', file: 'Akhy Fok El Shagara Quiz' },
    { key: 'annabelle', name: 'كويز أنابيل', file: 'Annabelle Quiz' },
    { key: 'avatar', name: 'كويز أفاتار', file: 'Avatar Quiz' },
    { key: 'avengers', name: 'كويز المنتقمون', file: 'Avengers Quiz' },
    { key: 'bahebak', name: 'كويز بحبك', file: 'Bahebak Quiz' },
    { key: 'barshama', name: 'كويز برشامة', file: 'Barshama Quiz' },
    { key: 'beitelruby', name: 'كويز بيت الروبي', file: 'Beit El Ruby Quiz' },
    { key: 'birdsofprey', name: 'كويز الطيور الجارحة', file: 'Birds of Prey Quiz' },
    { key: 'conjuring', name: 'كويز الكونجورينج', file: 'Conjuring Quiz' },
    { key: 'elaref', name: 'كويز العارف', file: 'El Aref Quiz' },
    { key: 'eleskandarany', name: 'كويز الإسكندراني', file: 'El Eskandarany Quiz' },
    { key: 'elharifa', name: 'كويز الحريفة', file: 'El Harifa Quiz' },
    { key: 'elmamar', name: 'كويز الممر', file: 'El Mamar Quiz' },
    { key: 'elmashroax', name: 'كويز المشروع إكس', file: 'El Mashroa X Quiz' },
    { key: 'elserb', name: 'كويز السرب', file: 'El Serb Quiz' },
    { key: 'elshater', name: 'كويز الشاطر', file: 'El Shater Quiz' },
    { key: 'fall', name: 'كويز السقوط', file: 'Fall Quiz' },
    { key: 'fasel', name: 'كويز فاصل', file: 'Fasel Quiz' },
    { key: 'fnaf', name: 'كويز فايف نايتس', file: 'FNAF Quiz' },
    { key: 'foolelseen', name: 'كويز فول الصين', file: 'Fol El Seen Quiz' },
    { key: 'knivesout', name: 'كويز مطارق', file: 'Knives Out Quiz' },
    { key: 'mazerunner', name: 'كويز المتاهة', file: 'Maze Runner Quiz' },
    { key: 'meratywzegty', name: 'كويز مراتي وزوجتي', file: 'Meraty W Zegty Quiz' },
    { key: 'meratyx', name: 'كويز مراتي إكس', file: 'Meraty X Quiz' },
    { key: 'misterx', name: 'كويز مستر إكس', file: 'Mister X Quiz' },
    { key: 'nadielregal', name: 'كويز نادي الرجال', file: 'Nadi El Regal Quiz' },
    { key: 'rambo', name: 'كويز رامبو', file: 'Rambo Quiz' },
    { key: 'restart', name: 'كويز ريستارت', file: 'Restart Quiz' },
    { key: 'rockyelghalaba', name: 'كويز روكي الغلابة', file: 'Rocky El Ghalaba Quiz' },
    { key: 'scream', name: 'كويز سكريم', file: 'Scream Quiz' },
    { key: 'shako', name: 'كويز شقو', file: 'Shako Quiz' },
    { key: 'shalaby', name: 'كويز شلبي', file: 'Shalaby Quiz' },
    { key: 'sikosiko', name: 'كويز سيكو سيكو', file: 'Siko Siko Quiz' },
    { key: 'spiderman', name: 'كويز سبايدرمان', file: 'Spider-Man Quiz' },
    { key: 'squidgame', name: 'كويز لعبة الحبار', file: 'Squid Game Quiz' },
    { key: 'tag', name: 'كويز تاج', file: 'Tag Quiz' },
    { key: 'blueelephant', name: 'كويز الفيل الأزرق', file: 'The Blue Elephant Quiz' },
    { key: 'thenun', name: 'كويز الراهبة', file: 'The Nun Quiz' },
    { key: 'traintobusan', name: 'كويز قطار بوسان', file: 'Train to Busan Quiz' },
    { key: 'venom', name: 'كويز فينوم', file: 'Venom Quiz' },
    { key: 'wednesday', name: 'كويز وينزداي', file: 'Wednesday Quiz' },
    { key: 'weshxwesh', name: 'كويز وش في وش', file: 'Wesh X Wesh Quiz' }
];

const EN = () => localStorage.getItem('lang') === 'en';

function renderQuickMatchButton() {
    const row = document.getElementById('badgesRow');
    if (!row || document.getElementById('qmBtn')) return;
    const bar = document.createElement('div');
    bar.style.cssText = 'margin-top:10px; width:fit-content;';
    bar.innerHTML = `<button id="qmBtn" style="padding:10px 22px; border:none; border-radius:25px; cursor:pointer; font-family:Cairo; font-weight:900; font-size:14px; color:#fff; background:linear-gradient(135deg,#f59e0b,#ef4444); box-shadow:0 4px 15px rgba(245,158,11,0.4); transition:0.2s;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M13.4 2.4 5.6 13.6h5.2L10.2 21.6 18.4 10.4h-5.2z"/></svg> ${EN() ? 'Quick Match' : 'Quick Match — تحدى صاحبك!'}</button>`;
    row.insertAdjacentElement('afterend', bar);
    bar.querySelector('#qmBtn').onclick = openPicker;
}

/* نافذة اختيار الكويز */
function openPicker() {
    let ov = document.getElementById('qmOverlay');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'qmOverlay';
        // نعلّقه على <html> مش <body>: لو الصفحة فيها عنصر بـ transform/filter
        // كان الـ position:fixed بيتحسب بالنسبة له بدل الشاشة، فالمودال ينزل تحت.
        (document.documentElement || document.body).appendChild(ov);
    }
    ov.style.cssText = 'position:fixed; top:0; right:0; bottom:0; left:0; width:100%; height:100%; margin:0; background:rgba(0,0,0,0.75); z-index:2147483000; display:flex; align-items:center; justify-content:center; padding:16px; overflow-y:auto; overscroll-behavior:contain; font-family:Cairo; direction:rtl;';
    ov.innerHTML = `
      <div style="position:relative; margin:auto; background:#151522; border:1px solid rgba(245,158,11,0.4); border-radius:18px; padding:22px; width:min(92vw, 560px); max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px); overflow:hidden; display:flex; flex-direction:column; box-shadow:0 20px 60px rgba(0,0,0,0.7);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h3 style="color:#f59e0b; margin:0; font-size:18px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M13.4 2.4 5.6 13.6h5.2L10.2 21.6 18.4 10.4h-5.2z"/></svg> ${EN() ? 'Pick a quiz to challenge ' : 'اختار كويز تتحدى بيه '}${escapeHtml(profileUser)}</h3>
          <button id="qmClose" style="background:none; border:none; color:#aaa; font-size:20px; cursor:pointer;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
        </div>
        <input id="qmSearch" type="text" placeholder="<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m15.6 15.6 4.6 4.6"/></svg> ${EN() ? 'Search...' : 'دوّر على كويز...'}" style="padding:10px 14px; border-radius:10px; border:1px solid rgba(255,255,255,0.15); background:#0d0d15; color:#fff; font-family:Cairo; margin-bottom:12px; outline:none;">
        <div id="qmList" style="flex:1 1 auto; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:8px; padding-left:4px; padding-bottom:14px;">
          <div style="color:#888; text-align:center; padding:20px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.8 3h10.4"/><path d="M6.8 21h10.4"/><path d="M7.6 3c0 4.2 4.4 5.6 4.4 9s-4.4 4.8-4.4 9"/><path d="M16.4 3c0 4.2-4.4 5.6-4.4 9s4.4 4.8 4.4 9"/></svg> جاري تحميل كل الكويزات...</div>
        </div>
        <div id="qmFade" style="position:absolute; left:0; right:0; bottom:0; height:34px; pointer-events:none; background:linear-gradient(to top, #151522 20%, rgba(21,21,34,0)); border-radius:0 0 18px 18px;"></div>
      </div>`;
    ov.querySelector('#qmClose').onclick = () => { ov.style.display = 'none'; };
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.style.display = 'none'; });
    ov.querySelector('#qmSearch').oninput = (e) => filterList(e.target.value.trim().toLowerCase());
    const qmListEl = ov.querySelector('#qmList');
    const qmFadeEl = ov.querySelector('#qmFade');
    const syncFade = () => {
        if (!qmFadeEl || !qmListEl) return;
        const atBottom = qmListEl.scrollTop + qmListEl.clientHeight >= qmListEl.scrollHeight - 4;
        const noScroll = qmListEl.scrollHeight <= qmListEl.clientHeight + 4;
        qmFadeEl.style.display = (atBottom || noScroll) ? 'none' : 'block';
    };
    qmListEl.addEventListener('scroll', syncFade);
    setTimeout(syncFade, 60);
    window.__qmSyncFade = syncFade;

    buildList();
}

let qmAllOptions = [];

async function buildList() {
    const list = document.getElementById('qmList');
    if (!list) return;
    qmAllOptions = CORE_QUIZZES.map(q => ({ id: q.key, name: q.name, sub: '', core: true, file: q.file }));

    // كويزات المجتمع المنشورة — لو فيه
    try {
        const snap = await get(ref(db, 'community_quizzes'));
        const data = snap.exists() ? snap.val() : {};
        Object.entries(data).forEach(([id, q]) => {
            if (q.published === false) return;
            qmAllOptions.push({ id, name: (q.title || id), sub: (q.creator ? 'من إبداع ' + q.creator : ''), core: false, communityId: id });
        });
    } catch (e) { /* تجاهل */ }

    filterList('');
    if (window.__qmSyncFade) setTimeout(window.__qmSyncFade, 30);
}

function filterList(q) {
    const list = document.getElementById('qmList');
    if (!list) return;
    const items = qmAllOptions.filter(o => !q || o.name.toLowerCase().includes(q));
    if (!items.length) {
        list.innerHTML = '<div style="color:#888; text-align:center; padding:20px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="16.8" r="1" fill="currentColor" stroke="none"/></svg> مفيش نتايج</div>';
        return;
    }
    list.innerHTML = items.map(o => `
      <button data-qm="${escapeHtml(o.id)}" style="display:flex; align-items:center; gap:12px; padding:12px 14px; border-radius:12px; border:1px solid rgba(255,255,255,0.1); background:rgba(255,255,255,0.04); color:#eee; cursor:pointer; font-family:Cairo; font-size:14px; font-weight:700; text-align:right; transition:0.15s;"
        onmouseover="this.style.background='rgba(245,158,11,0.15)'" onmouseout="this.style.background='rgba(255,255,255,0.04)'">
        <span style="flex:1;">${escapeHtml(o.name)}${o.sub ? `<span style="display:block; font-size:11px; color:#888; font-weight:400;">${escapeHtml(o.sub)}</span>` : ''}</span>
        <span style="color:#f59e0b; font-weight:900;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M13.4 2.4 5.6 13.6h5.2L10.2 21.6 18.4 10.4h-5.2z"/></svg></span>
      </button>`).join('');
    list.querySelectorAll('[data-qm]').forEach(btn => {
        btn.onclick = () => {
            const opt = qmAllOptions.find(x => x.id === btn.dataset.qm);
            if (opt) sendQuickMatch(opt);
        };
    });
}

/* ═══════════ إرسال التحدي ═══════════ */
let qmActive = null; // { code, target, challengeKey }

async function sendQuickMatch(opt) {
    const ov = document.getElementById('qmOverlay');
    if (qmActive) { window.showToast?.('عندك تحدي شغال بالفعل', 'warning'); return; }

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const displayName = profileUser;

    try {
        // 1) الغرفة (نفس شكل rooms اللي بيتعمله join من quiz-core)
        const room = {
            player1_score: null, player2_score: null, status: 'waiting',
            quizType: opt.core ? opt.id : ('community_' + opt.id),
            created_at: Date.now(), player1_name: me
        };
        if (!opt.core) room.communityId = opt.id;
        await set(ref(db, 'rooms/' + code), room);

        // 2) التحدي — ده اللي بيفتح بوب-أب القبول عند صاحبك
        const chRef = push(ref(db, 'challenges/' + profileUser));
        await set(chRef, {
            challenger: me,
            quiz: opt.core ? opt.id : opt.name,
            quizFile: opt.core ? opt.file : null,
            communityId: opt.core ? null : opt.id,
            roomCode: code,
            status: 'pending',
            time: Date.now()
        });

        // 3) إشعار حقيقي (توست + Web Notification عند صاحبك)
        try {
            window.triggerNotification(profileUser,
                'تحدي Quick Match!',
                `${me} تحداك في «${opt.name}» — اقبل لو تقدر!`,
                'warning',
                /* التحدي بيقبل من تاب التحديات في صندوق الرسائل، فالإشعار لازم
                   يفتح هناك — من غير اللينك ده الصف كان بيبان زرار ومش بيعمل حاجة */
                { kind: 'challenge', link: 'messages.html?tab=system' });
        } catch (e) { /* تجاهل */ }

        // 4) استنى قبوله — أول ما الغرفة تبقى playing روح للكويز
        localStorage.setItem('activeRoomCode', code);
        localStorage.setItem('qmWaiting', JSON.stringify({ code, target: profileUser, challengeKey: chRef.key }));
        qmActive = { code, target: profileUser, challengeKey: chRef.key };
        showWaitingUI(code, opt);
        if (ov) ov.style.display = 'none';

        onValue(ref(db, 'rooms/' + code), (snap) => {
            const d = snap.val();
            if (!d) {
                // الغرفة اختفت — غالبًا صاحبك رفض (رفض بيشيل الغرفة) أو مسحها الأدمن
                if (qmActive && qmActive.code === code) {
                    qmActive = null;
                    localStorage.removeItem('qmWaiting');
                    localStorage.removeItem('activeRoomCode');
                    try { remove(ref(db, `challenges/${profileUser}/${chRef.key}`)); } catch (e) { }
                    const w = document.getElementById('qmWaiting');
                    if (w) w.remove();
                    window.showToast?.(`${profileUser} رفض التحدي أو الغرفة اتقفلت`, 'info');
                }
                return;
            }
            if (d.status === 'playing') {
                qmActive = null;
                localStorage.removeItem('qmWaiting');
                window.location.href = opt.core
                    ? `${opt.file}.html?room=${code}&role=player1`
                    : `play-community-quiz.html?id=${opt.id}&room=${code}&role=player1`;
            }
        });

    } catch (e) {
        window.showToast?.('خطأ: ' + e.message, 'error');
    }
}

/* شاشة الانتظار بعد إرسال التحدي */
function showWaitingUI(code, opt) {
    let w = document.getElementById('qmWaiting');
    if (!w) {
        w = document.createElement('div');
        w.id = 'qmWaiting';
        document.body.appendChild(w);
    }
    w.style.cssText = 'position:fixed; bottom:20px; right:20px; z-index:999997; background:#151522; border:1px solid rgba(245,158,11,0.5); border-radius:14px; padding:16px 20px; font-family:Cairo; color:#fff; box-shadow:0 10px 40px rgba(0,0,0,0.6); max-width:300px; direction:rtl;';
    w.innerHTML = `
      <div style="font-weight:900; color:#f59e0b; margin-bottom:6px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M14.6 4.2 20 3l-1.2 5.4-8 8-1.2-1.2z"/><path d="m9.4 19.8-5.4 1.2 1.2-5.4 8-8 1.2 1.2z"/><path d="m11.6 12.4-1.2 1.2"/><path d="m3 21 2.4-2.4"/><path d="m18.6 15.6 2.4 2.4"/></svg> التحدي اتبعت!</div>
      <div style="font-size:13px; color:#ccc; margin-bottom:4px;">استنى ${escapeHtml(profileUser)} يوافق على لعب «${escapeHtml(opt.name)}»...</div>
      <div style="font-size:11px; color:#888; margin-bottom:10px;">كود الغرفة: <b style="color:#00bcd4;">${code}</b></div>
      <button id="qmCancel" style="padding:7px 14px; border:none; border-radius:8px; background:#ef4444; color:#fff; font-family:Cairo; font-weight:900; cursor:pointer; font-size:12px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg> إلغاء التحدي</button>`;
    w.querySelector('#qmCancel').onclick = cancelQuickMatch;
}

async function cancelQuickMatch() {
    if (!qmActive) return;
    const { code, target, challengeKey } = qmActive;
    qmActive = null;
    try {
        await remove(ref(db, 'rooms/' + code));
        await remove(ref(db, `challenges/${target}/${challengeKey}`));
        localStorage.removeItem('activeRoomCode');
        localStorage.removeItem('qmWaiting');
    } catch (e) { /* تجاهل */ }
    const w = document.getElementById('qmWaiting');
    if (w) w.remove();
    window.showToast?.('الغيت التحدي', 'info');
}

/* لو عملت reload والتحدي لسه شغال — رجّع شاشة الانتظار */
(async function restoreWaiting() {
    const saved = localStorage.getItem('qmWaiting');
    if (!saved) return;
    try {
        const s = JSON.parse(saved);
        const snap = await get(ref(db, 'rooms/' + s.code));
        const d = snap.val();
        if (!d || d.status !== 'waiting' || d.player1_name !== me) { localStorage.removeItem('qmWaiting'); return; }
        qmActive = { code: s.code, target: s.target, challengeKey: s.challengeKey };
        const opt = CORE_QUIZZES.find(q => q.key === d.quizType) || { name: d.quizType };
        showWaitingUI(s.code, opt);
        onValue(ref(db, 'rooms/' + s.code), (snap2) => {
            const dd = snap2.val();
            if (dd && dd.status === 'playing') {
                qmActive = null;
                localStorage.removeItem('qmWaiting');
                const file = (CORE_QUIZZES.find(q => q.key === dd.quizType) || {}).file;
                window.location.href = file
                    ? `${file}.html?room=${s.code}&role=player1`
                    : `play-community-quiz.html?id=${dd.communityId}&room=${s.code}&role=player1`;
            }
        });
    } catch (e) { localStorage.removeItem('qmWaiting'); }
})();
