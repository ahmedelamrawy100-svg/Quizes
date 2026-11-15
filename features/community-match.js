/* ═══════════════════════════════════════════════════════════════════
   🌐 COMMUNITY MATCH — دعم Quick Match في كويزات المجتمع
   play-community-quiz.html?id=..&room=CODE&role=player1|player2
   ═══════════════════════════════════════════════════════════════════
   - player1 (اللي بعت التحدي): لما صاحبه يقبل، الغرفة تبقى playing — هنا
     نتأكد إن الغرفة موجودة ونسجل اسمه.
   - player2 (اللي قبل): يدخل على الغرفة ويقفلها playing.
   - أول ما حد يخلّص: بيسجل سكوره (player1_score / player2_score)،
     ولما الاتنين يسجلوا — كل واحد يشوف مقارنة النتيجة (فوز/خسارة/تعادل).
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, onValue, remove } from './firebase-shared.js';

const me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
const params = new URLSearchParams(location.search);
const roomCode = params.get('room');
const myRole = params.get('role') || 'player1';

if (roomCode && me) {
    localStorage.setItem('activeRoomCode', roomCode);
    joinRoom().catch(e => console.warn('[community-match]', e));
}

async function joinRoom() {
    const snap = await get(ref(db, 'rooms/' + roomCode));
    const room = snap.val();

    if (myRole === 'player2') {
        if (!room) return window.showToast?.('❌ الغرفة مش موجودة', 'error');
        if (room.status === 'waiting' && !room.player2_name) {
            await update(ref(db, 'rooms/' + roomCode), { status: 'playing', player2_name: me });
        }
    } else {
        // player1 — لما يرجع للصفحة بعد القبول (أو refresh)
        if (!room) {
            await set(ref(db, 'rooms/' + roomCode), {
                player1_score: null, player2_score: null, status: 'playing',
                quizType: 'community_' + (params.get('id') || ''), communityId: params.get('id') || '',
                created_at: Date.now(), player1_name: me
            });
        } else if (!room.player1_name) {
            await update(ref(db, 'rooms/' + roomCode), { player1_name: me });
        }
    }

    // شوف لو صاحبك خلّص قبلك
    watchScores();
}

function watchScores() {
    onValue(ref(db, 'rooms/' + roomCode), (snap) => {
        const room = snap.val();
        if (!room) return;
        renderDuelBanner(room);
        // الاتنين خلّصوا — ننضف الغرفة بعد ما الاتنين يشوفوا (15 ثانية)
        if (room.player1_score != null && room.player2_score != null && !room.cleaned) {
            update(ref(db, 'rooms/' + roomCode), { cleaned: true }).catch(() => { });
            setTimeout(() => { try { remove(ref(db, 'rooms/' + roomCode)); } catch (e) { } }, 15000);
        }
    });
}

let bannerBox = null;
function renderDuelBanner(room) {
    const myScore = myRole === 'player1' ? room.player1_score : room.player2_score;
    const foeScore = myRole === 'player1' ? room.player2_score : room.player1_score;
    const foeName = myRole === 'player1' ? (room.player2_name || 'صاحبك') : (room.player1_name || 'صاحبك');

    if (myScore == null) {
        if (foeScore != null) showBanner(`⚔️ ${foeName} خلّص بسكور ${foeScore.score}/${foeScore.total} — كمّل وانت شوف مين الفايز!`, '#f59e0b');
        return;
    }

    let msg, color;
    if (foeScore == null) {
        msg = `⚔️ سكورك اتحفظ في التحدي (${myScore.score}/${myScore.total}) — نستنى نتيجة ${foeName}...`;
        color = '#f59e0b';
    } else {
        const a = myScore.score, b = foeScore.score;
        msg = a > b ? `🏆 كسبت التحدي! أنت ${a} — ${foeName} ${b}`
            : a < b ? `😢 خسرت التحدي! أنت ${a} — ${foeName} ${b}`
                : `🤝 تعادل! أنت ${a} — ${foeName} ${b}`;
        color = a > b ? '#10b981' : a < b ? '#ef4444' : '#00bcd4';
    }
    showBanner(msg, color);
}

function showBanner(msg, color) {
    const content = document.getElementById('content');
    if (!content) return;
    if (!bannerBox) {
        bannerBox = document.createElement('div');
        bannerBox.style.cssText = 'padding:14px 18px; border-radius:14px; margin:15px auto; max-width:640px; font-family:Cairo; font-weight:900; font-size:15px; text-align:center; background:#151522;';
        content.prepend(bannerBox);
    }
    bannerBox.style.border = `2px solid ${color}`;
    bannerBox.style.color = color;
    bannerBox.textContent = msg;
    window.showToast?.(msg, color === '#10b981' ? 'success' : color === '#ef4444' ? 'error' : 'info');
}

/* هوك بيتنادى من showResult في الصفحة */
window.__cmReportResult = async (score, total) => {
    if (!roomCode || !me) return;
    const field = myRole === 'player1' ? 'player1_score' : 'player2_score';
    try {
        await update(ref(db, 'rooms/' + roomCode), { [field]: { score, total, by: me, at: Date.now() } });
    } catch (e) { console.warn('[community-match] score write failed', e); }
};

/* خروج والتحدي لسه waiting — ينضف */
window.addEventListener('beforeunload', () => {
    if (!roomCode) return;
    try {
        get(ref(db, 'rooms/' + roomCode)).then(s => {
            const d = s.val();
            if (d && d.status === 'waiting') remove(ref(db, 'rooms/' + roomCode));
        });
    } catch (e) { }
});
