/* ════════════════════════════════════════════════════════════════════
   FEATURE: MOVIE IMPOSTER GAME v3 — مود لعبة الجاسوس الجماعي
   ════════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, remove, push, onValue, currentUser, showToast, escapeHtml } from './firebase-shared.js';

/* The page owns the EN/AR switch (window.PTLang). Every interface string goes through T
   so one click moves the shell and the game text together. Movie names, player names and
   the question bank are content and stay as they are. */
const T = (ar, en) => (window.PTLang && window.PTLang.current() === 'en') ? en : ar;
import { runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

/* the shared avatar helper reads each player's picture from users_data; this
   module owns its own Firebase handle, so it hands the helper that read */
if (window.PTAvatar) {
    window.PTAvatar.setReader(function (name) {
        return get(ref(db, 'users_data/' + name + '/profilePic'))
            .then((snap) => (snap && snap.exists() ? snap.val() : null))
            .catch(() => null);
    });
}

const me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();

// ─── Header coins ───
const headerCoinsEl = document.getElementById('headerCoins');
if (headerCoinsEl && me) {
    onValue(ref(db, `users_data/${me}/coins`), (snap) => {
        headerCoinsEl.textContent = snap.val() || 0;
    });
}

const nameInput = document.getElementById('playerName');
if (nameInput) {
    nameInput.value = localStorage.getItem('imp_playerName') || localStorage.getItem('loggedInUser') || '';
}

const MOVIES = [
    { key: 'conjuring', title: 'The Conjuring', image: 'pic/The Conjuring.jpg' },
    { key: 'fnaf', title: 'FNAF', image: 'pic/FNAF.jpg' },
    { key: 'thenun', title: 'The Nun', image: 'pic/The Nun.jpg' },
    { key: 'annabelle', title: 'Annabelle', image: 'pic/Annabelle.jpg' },
    { key: 'traintobusan', title: 'Train to Busan', image: 'pic/busan.jpg' },
    { key: 'scream', title: 'Scream', image: 'pic/Scream.jpeg' },
    { key: 'squidgame', title: 'Squid Game', image: 'pic/Squid Game.jpg' },
    { key: 'spiderman', title: 'Spider-Man', image: 'pic/Spider-Man.jpeg' },
    { key: 'avengers', title: 'Avengers', image: 'pic/Avengers.jpeg' },
    { key: 'avatar', title: 'Avatar', image: 'pic/Avatar.jpeg' },
    { key: 'venom', title: 'Venom', image: 'pic/Venom.jpeg' },
    { key: 'birdsofprey', title: 'Birds of Prey', image: 'pic/Birds of Prey.jpeg' },
    { key: 'mazerunner', title: 'The Maze Runner', image: 'pic/Maze Runner.jpeg' },
    { key: 'rambo', title: 'Rambo', image: 'pic/Rambo.jpg' },
    { key: 'fall', title: 'Fall', image: 'pic/Fall.jpeg' },
    { key: 'wednesday', title: 'Wednesday', image: 'pic/Wednesday.jpg' },
    { key: 'knivesout', title: 'Knives Out', image: 'pic/Knives Out.jpeg' },
    { key: 'elharifa', title: 'الحريفة', image: 'pic/Harifa.jpeg' },
    { key: 'eleskandarany', title: 'الإسكندراني', image: 'pic/El Eskandarany.jpeg' },
    { key: 'elserb', title: 'السرب', image: 'pic/El Serb.jpeg' },
    { key: 'elaref', title: 'العارف', image: 'pic/El Aref.jpeg' },
    { key: 'elmamar', title: 'الممر', image: 'pic/El Mamar.jpeg' },
    { key: 'rocky', title: 'روكي الغلابة', image: 'pic/Rocky El Ghalaba.jpg' },
    { key: 'beitelruby', title: 'بيت الروبي', image: 'pic/Beit El Ruby.jpeg' },
    { key: 'meratyx', title: 'مراتي إكس', image: 'pic/Meraty X.jpg' },
    { key: 'meratywzegty', title: 'مراتي وزوجتي', image: 'pic/Meraty W Zegty.jpeg' },
    { key: 'nadielregal', title: 'نادي الرجال السري', image: 'pic/Nadi El Regal.jpg' },
    { key: 'shako', title: 'شقو', image: 'pic/Shako.jpeg' },
    { key: 'barshama', title: 'برشامة', image: 'pic/Barshama.jpeg' },
    { key: 'misterx', title: 'مستر إكس', image: 'pic/Mister X.jpeg' },
    { key: 'tag', title: 'تاج', image: 'pic/Tag.jpg' },
    { key: 'restart', title: 'ريستارت', image: 'pic/Restart.jpg' },
    { key: 'akhyfok', title: 'أخي فوق الشجرة', image: 'pic/Akhy Fok El Shagara.jpeg' },
    { key: 'fasel', title: 'فاصل من اللحظات اللذيذة', image: 'pic/Fasel.jpg' },
    { key: 'bahebak', title: 'بحبك', image: 'pic/Bahebak.jpg' },
    { key: 'ahmedwaahmed', title: 'أحمد وأحمد', image: 'pic/Ahmed Wa Ahmed.jpeg' }
];

const GENERIC_QUESTIONS = [
    { q_ar: "إيه رأيك في أحداث الفيلم بشكل عام؟", q_en: "What did you think of the movie's story overall?", type: "text" },
    { q_ar: "مين أكتر شخصية عجبتك في الفيلم؟", q_en: "Which character did you like the most?", type: "text" },
    { q_ar: "إيه أصعب مشهد أو أكتر مشهد رعباً في الفيلم؟", q_en: "Which scene was the hardest or the scariest?", type: "text" },
    { q_ar: "لو تقدر تغير حاجة في الفيلم، هتغير إيه؟", q_en: "If you could change one thing in the movie, what would it be?", type: "text" },
    { q_ar: "الفيلم ده يستاهل تقييم كام من 10؟ وليه؟", q_en: "What would you rate it out of 10, and why?", type: "text" }
];

/* ── the question in the language this device is showing ──────────────────
   The bank is bilingual (questions.js carries q_ar/q_en and options_ar/
   options_en for all 1,717 questions) and so are the generic questions. The
   room stores both sides, so a player who switches to EN mid-round gets the
   English question and English answer buttons on that same click. Arabic is
   the fallback both ways, so a half-filled question never renders blank. */
function langIsEn() { return !!(window.PTLang && window.PTLang.current() === 'en'); }

/* what the round shows in the question slot: the film question for everyone who
   knows the film, and the impostor's own brief for the impostor */
function questionLineFor(question) {
    if (myRole === 'imposter') {
        return T('إيه أقرب حاجة للفيلم من كلام الباقي؟ جاوب في الشات.',
                 'What can you work out about the film from what the others said? Answer in the chat.');
    }
    return qText(question);
}

function qText(question) {
    if (!question) return '';
    const ar = question.q_ar || question.q || '';
    const en = question.q_en || '';
    return langIsEn() ? (en || ar) : (ar || en);
}

function qOptions(question) {
    if (!question) return [];
    const ar = Array.isArray(question.options_ar) ? question.options_ar
        : (Array.isArray(question.options) ? question.options : []);
    const en = Array.isArray(question.options_en) ? question.options_en : [];
    return langIsEn() ? (en.length ? en : ar) : (ar.length ? ar : en);
}

let roomCode = null;
let myRole = 'player';
let roomData = null;
let currentRound = 0;
let answeredCurrent = false;
let voted = false;
let chatUnsubscribe = null;
let roomUnsubscribe = null;
let selectedVoteTarget = null;
const botAnswerTimers = {};
const botVoteTimers = {};
const botsAnsweredRounds = new Set();
let rewardsClaimedThisSession = false;
let lastRenderedRound = -1;
let timerInterval = null;

const BOT_NAMES = ["أحمد", "سارة", "محمد", "ليلى", "علي", "نور", "يوسف", "هنا", "كريم", "مريم"];

function getBotName() {
    const used = new Set();
    const players = (roomData && roomData.players) || {};
    Object.values(players).forEach(p => { if (p.name) used.add(p.name); });
    for (const name of BOT_NAMES) { if (!used.has(name)) return name; }
    return "بوت " + Math.floor(Math.random() * 1000);
}

function isBot(uid) { return String(uid).startsWith('bot_'); }

function generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return code;
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    /* the topbar waiting status and room code belong to the lobby only */
    const inLobby = id === 'waitingScreen';
    const status = document.getElementById('lobbyStatus');
    if (status) status.hidden = !inLobby;
    const chip = document.getElementById('lobbyRoomChip');
    if (chip) chip.hidden = !inLobby;
}

function esc(s) { return escapeHtml(s ?? ''); }

function clearBotTimers() {
    Object.values(botAnswerTimers).forEach(t => clearTimeout(t));
    Object.values(botVoteTimers).forEach(t => clearTimeout(t));
    Object.keys(botAnswerTimers).forEach(k => delete botAnswerTimers[k]);
    Object.keys(botVoteTimers).forEach(k => delete botVoteTimers[k]);
    if (timerInterval) clearInterval(timerInterval);
}

/* the movie list names this one 'rocky', the question bank files it as
   'rockyelghalaba'. Without the alias that movie fell through to the generic
   text questions, so it was the one movie whose round had no answer buttons. */
const QUIZ_KEY_ALIAS = { rocky: 'rockyelghalaba' };

function findQuizData(movieKey) {
    if (typeof allQuizzesData === 'undefined' || !allQuizzesData) return null;
    if (allQuizzesData[movieKey]) return allQuizzesData[movieKey];
    const lower = String(movieKey).toLowerCase();
    for (const key of Object.keys(allQuizzesData)) {
        if (key.toLowerCase() === lower) return allQuizzesData[key];
    }
    const alias = QUIZ_KEY_ALIAS[lower];
    if (alias && allQuizzesData[alias]) return allQuizzesData[alias];
    return null;
}

// ═══════════════════════════════════════════════════════════════════
// ROOM MANAGEMENT
// ═══════════════════════════════════════════════════════════════════

window._createImposterRoom = async function() {
    const name = (document.getElementById('playerName').value || '').trim();
    if (!name) { showToast(T('الرجاء إدخال اسمك', 'Enter your name'), 'error'); return; }
    if (!me) { showToast(T('سجل دخول الأول', 'Log in first'), 'error'); return; }
    localStorage.setItem('imp_playerName', name);

    const code = generateCode();
    roomCode = code;
    myRole = 'host';
    const now = Date.now();

    await set(ref(db, `imposter_rooms/${code}`), {
        code, host: me, createdAt: now, status: 'waiting',
        players: { [me]: { name, role: 'player', ready: false, joinedAt: now } },
        movie: null, round: 0, currentQuestion: null, roundEndTime: 0,
        answers: {}, votes: {}, imposterGuess: null, imposterUid: null, finalResult: null
    });
    showToast(T(`تم إنشاء الغرفة بالكود: ${code}`, `Room created with the code: ${code}`), 'success');
    _joinRoomByCode(code);
};

window._joinImposterRoom = function() {
    const code = document.getElementById('joinCode').value.trim().toUpperCase();
    const name = (document.getElementById('playerName').value || '').trim();
    if (!code) { showToast(T('الرجاء إدخال كود الغرفة', 'Enter the room code'), 'error'); return; }
    if (!name) { showToast(T('الرجاء إدخال اسمك', 'Enter your name'), 'error'); return; }
    if (!me) { showToast(T('سجل دخول الأول', 'Log in first'), 'error'); return; }
    localStorage.setItem('imp_playerName', name);
    _joinRoomByCode(code);
};

window._joinRoomByCode = async function(code) {
    roomCode = code;
    resetBotMemory();
    const snap = await get(ref(db, `imposter_rooms/${code}`));
    if (!snap.exists()) { showToast(T('كود الغرفة غير صحيح', 'That room code is not valid'), 'error'); return; }
    const data = snap.val();
    const players = data.players || {};

    if (players[me]) {
        const name = localStorage.getItem('imp_playerName') || players[me].name || 'لاعب';
        if (players[me].name !== name) await update(ref(db, `imposter_rooms/${code}/players/${me}/name`), name);
    } else {
        if (Object.keys(players).length >= 8) { showToast(T('الغرفة ممتلئة', 'The room is full'), 'error'); return; }
        const name = localStorage.getItem('imp_playerName') || 'لاعب';
        await update(ref(db, `imposter_rooms/${code}/players/${me}`), { name, role: 'player', ready: false, joinedAt: Date.now() });
    }
    showToast(T('انضممت إلى الغرفة بنجاح', 'You joined the room'), 'success');
    _listenRoom(code);
};

window._refreshImposterRoom = function() { if (roomCode) _listenRoom(roomCode); };

function _listenRoom(code) {
    if (roomUnsubscribe) roomUnsubscribe();
    roomUnsubscribe = onValue(ref(db, `imposter_rooms/${code}`), (snap) => {
        const data = snap.val();
        if (!data) return;
        roomData = data;
        if (data.imposterUid) myRole = (data.imposterUid === me) ? 'imposter' : 'player';

        switch (data.status) {
            case 'waiting': renderWaitingScreen(data); break;
            case 'reveal':  showRevealScreen(data); break;
            case 'qna':     showQNAScreen(data); break;
            case 'voting':  showVotingScreen(data); break;
            case 'ended':   showResultScreen(data); break;
        }
    });
}

/* ── lobby seats (reference/spy-game-lobby.jpg) ───────────────────────────
   One capacity, 8, matching the stated 4-to-8 range and the join and add-bot
   caps. The seats, the counter and the topbar badge all read from it, so a
   room that says 4/8 really does have four empty seats left. */
const SEAT_CAPACITY = 8;
const SEAT_AVATARS = [
    'assets/ui/av-01.jpg', 'assets/ui/av-02.jpg', 'assets/ui/av-04.jpg',
    'assets/ui/av-05.jpg', 'assets/ui/pt-av-hacker.jpg', 'assets/ui/pt-av-agent.jpg',
    'assets/ui/pt-av-reporter.jpg', 'assets/ui/pt-av-detective.jpg'
];
const SEAT_FRAME_GOLD = 'assets/ui/avatar-frame-gold.png';
const SEAT_FRAME_VIOLET = 'assets/ui/avatar-frame-purple.png';

function seatAvatar(uid) {
    const key = String(uid || '');
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973;
    return SEAT_AVATARS[h % SEAT_AVATARS.length];
}

function seatCard(uid, p, data) {
    const isHost = uid === data.host;
    const isMe = uid === me;
    const tag = isHost ? T('المضيف', 'Host') : (p.isBot ? T('بوت', 'Bot') : T('لاعب', 'Player'));
    return `
        <div class="lobby-seat is-taken${isMe ? ' is-me' : ''}">
            <span class="lobby-seat-ava">
                <img class="lobby-seat-img" src="${esc(seatAvatar(uid))}" alt=""${(!p.isBot && p.name) ? ' data-ptav-photo="' + esc(p.name) + '"' : ''}>
                <img class="lobby-seat-ring" src="${isHost ? SEAT_FRAME_GOLD : SEAT_FRAME_VIOLET}" alt="">
            </span>
            <span class="lobby-seat-body">
                <b class="lobby-seat-name">${isHost ? '<img src="assets/ui/lb-crown-gold.png" alt="">' : ''}${esc(p.name || T('لاعب', 'Player'))}${isMe ? ' ' + T('(أنت)', '(you)') : ''}</b>
                <span class="lobby-seat-tag">${tag}</span>
            </span>
            <span class="lobby-seat-ready">
                <svg class="pt-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#pi-check"/></svg>
                ${T('جاهز', 'Ready')}
            </span>
        </div>`;
}

function emptySeatCard() {
    return `
        <div class="lobby-seat is-empty">
            <span class="lobby-seat-ava">
                <img class="lobby-seat-img" src="assets/ui/pt-avatar-default.png" alt="">
                <img class="lobby-seat-ring" src="${SEAT_FRAME_VIOLET}" alt="">
            </span>
            <span class="lobby-seat-body">
                <b class="lobby-seat-name">${T('مقعد فاضي', 'Empty seat')}</b>
                <span class="lobby-seat-tag">${T('بانتظار لاعب', 'Waiting for a player')}</span>
            </span>
            <span class="lobby-seat-ready is-off">—</span>
        </div>`;
}

function renderSeats(data) {
    const listEl = document.getElementById('playersList');
    const players = data.players || {};
    const entries = Object.entries(players);
    if (listEl) {
        let html = '';
        for (let i = 0; i < SEAT_CAPACITY; i++) {
            html += entries[i] ? seatCard(entries[i][0], entries[i][1] || {}, data) : emptySeatCard();
        }
        listEl.innerHTML = html;
        /* the drawn seat art stays; a player who has a real picture gets it on top */
        if (window.PTAvatar) window.PTAvatar.upgradePhotos(listEl);
    }

    const count = entries.length;
    const capacity = SEAT_CAPACITY;
    const seatCount = document.getElementById('seatCount');
    if (seatCount) seatCount.textContent = count + '/' + capacity;
    const waitCount = document.getElementById('lobbyWaitCount');
    if (waitCount) waitCount.textContent = '(' + count + '/' + capacity + ')';
    const subs = document.getElementById('lobbySubs');
    if (subs) subs.textContent = String(count);
    const detectives = document.getElementById('compDetectives');
    if (detectives) detectives.textContent = String(Math.max(0, count - 1));
    const chip = document.getElementById('lobbyRoomChip');
    if (chip && data.code) chip.innerHTML = '<b>#PT-' + esc(data.code) + '</b>';
    return count;
}

function renderWaitingScreen(data) {
    const codeEl = document.getElementById('roomCodeDisplay');
    const bigEl = document.getElementById('roomCodeBig');
    const startBtn = document.getElementById('startGameBtn');
    const addBotBtn = document.getElementById('addBotBtn');

    if (codeEl) codeEl.textContent = data.code;
    if (bigEl) bigEl.textContent = data.code;
    showScreen('waitingScreen');

    const players = data.players || {};
    const count = renderSeats(data);
    initImposterChat(roomCode);

    const isHost = me === data.host;
    if (startBtn) startBtn.style.display = (isHost && count >= 4) ? 'flex' : 'none';
    if (addBotBtn) addBotBtn.style.display = (isHost && count < 8) ? 'flex' : 'none';
}

window._addBotToRoom = async function() {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const players = roomData.players || {};
    if (Object.keys(players).length >= 8) { showToast(T('الغرفة ممتلئة', 'The room is full'), 'error'); return; }

    const botUid = 'bot_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const botName = getBotName();
    await update(ref(db, `imposter_rooms/${roomCode}/players/${botUid}`), {
        name: botName, role: 'player', ready: true, joinedAt: Date.now(), isBot: true
    });
    showToast(T(`تم إضافة البوت: ${botName}`, `Bot added: ${botName}`), 'success');
};

window._startImposterGame = async function() {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const players = roomData.players || {};
    if (Object.keys(players).length < 4) { showToast(T('4 لاعبين على الأقل', 'You need at least 4 players'), 'error'); return; }

    resetBotMemory();
    /* a second game in the same page has to render its first round and let the
       bots answer again: the per-session round markers are game state too */
    botsAnsweredRounds.clear();
    lastRenderedRound = -1;
    const movie = MOVIES[Math.floor(Math.random() * MOVIES.length)];
    const uids = Object.keys(players);
    const imposterUid = uids[Math.floor(Math.random() * uids.length)];
    const newPlayers = {};
    for (const uid of uids) {
        newPlayers[uid] = { ...players[uid], role: uid === imposterUid ? 'imposter' : 'player' };
    }
    await update(ref(db, `imposter_rooms/${roomCode}`), {
        status: 'reveal', movie, imposterUid, round: 0,
        answers: {}, votes: {}, imposterGuess: null, finalResult: null, players: newPlayers
    });
    showToast(T('تم بدء اللعبة!', 'The game has started!'), 'success');
};

function showRevealScreen(data) {
    showScreen('revealScreen');
    const content = document.getElementById('revealContent');
    const readyBtn = document.getElementById('revealReadyBtn');
    const isImposter = data.imposterUid === me;

    if (isImposter) {
        content.innerHTML = `
            <div class="imposter-card">
                <h2><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M3.4 17.6h17.2"/><path d="M6.6 17.6c-.6-3.4-.2-5.7 1.1-7.4h8.6c1.3 1.7 1.7 4 1.1 7.4"/><path d="M9.4 10.2V7.4A1.4 1.4 0 0 1 10.8 6h2.4a1.4 1.4 0 0 1 1.4 1.4v2.8"/></svg> ${T('أنت الجاسوس!', 'You are the impostor!')}</h2>
                <p>${T('حاول تخمين الفيلم دون أن ينكشف أمرك!', 'Guess the movie without giving yourself away!')}</p>
                <p style="font-size:14px;margin-top:15px;color:#ffd700;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 18.2h5.2"/><path d="M10.4 21h3.2"/><path d="M12 3.2a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2h5.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.2z"/></svg> ${T('هتحتاج تخمن الفيلم صح في مرحلة التصويت عشان تكسب', 'You have to guess the movie right at the voting stage to win')}</p>
            </div>
        `;
    } else {
        content.innerHTML = `
            <div class="movie-reveal">
                <img src="${esc(data.movie.image)}" alt="${esc(data.movie.title)}" class="movie-poster" onerror="this.style.display='none'">
                <div class="movie-title">${esc(data.movie.title)}</div>
                <p style="color:#aaa;margin-top:10px;">${T('كل اللاعبين يعرفون الفيلم باستثناء الجاسوس!', 'Everyone knows the movie except the impostor!')}</p>
            </div>
        `;
    }
    if (readyBtn) {
        readyBtn.style.display = (me === data.host) ? 'inline-block' : 'none';
        readyBtn.textContent = T('ابدأ الجولات', 'Start the rounds');
    }
}

/* one click on the page switch moves the game text too */
document.addEventListener('pt-lang-change', () => {
    try {
        if (!roomData) return;
        const st = roomData.status;
        if (st === 'reveal') showRevealScreen(roomData);
        else if (st === 'ended' && roomData.finalResult) showResultScreen(roomData);
        else if (st === 'qna' && roomData.currentQuestion) {
            /* the question and its answer buttons move with the same click */
            const qEl = document.getElementById('questionText');
            if (qEl) qEl.textContent = questionLineFor(roomData.currentQuestion);
            renderQuestionOptions(roomData.currentQuestion);
            const badge = document.getElementById('roundBadge');
            if (badge) badge.textContent = T(`الجولة ${currentRound} / 3`, `Round ${currentRound} / 3`);
        }
    } catch (e) { /* a screen that is not mounted is not an error */ }
});

window._proceedToQNA = async function() {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const question = pickQuestionForRound(roomData.movie.key, 1);
    await update(ref(db, `imposter_rooms/${roomCode}`), {
        status: 'qna', round: 1, currentQuestion: question, answers: {},
        roundEndTime: Date.now() + 30000 // 30 ثانية
    });
};

function pickQuestionForRound(movieKey, round) {
    const quizData = findQuizData(movieKey);
    if (quizData) {
        const allQs = [];
        for (const partKey in quizData) {
            if (Array.isArray(quizData[partKey])) allQs.push(...quizData[partKey]);
        }
        if (allQs.length > 0) {
            const q = allQs[Math.floor(Math.random() * allQs.length)];
            /* both languages travel in the room: each device draws the question in
               the language it is showing, and a mid-round switch re-renders it.
               q/options stay as the Arabic pair so a client still running the
               cached script can read the same room. */
            return {
                type: 'options',
                q: q.q_ar || q.q || '', q_en: q.q_en || '',
                options: q.options_ar || [], options_en: q.options_en || [],
                q_ar: q.q_ar || q.q || '', options_ar: q.options_ar || [],
                answer: q.answer
            };
        }
    }
    const gq = GENERIC_QUESTIONS[Math.floor(Math.random() * GENERIC_QUESTIONS.length)];
    return { type: 'text', q: gq.q_ar, q_ar: gq.q_ar, q_en: gq.q_en, options: [], options_ar: [], options_en: [] };
}

function showQNAScreen(data) {
    showScreen('qnaScreen');
    const newRound = data.round || 1;
    const question = data.currentQuestion;

    if (newRound !== lastRenderedRound) {
        lastRenderedRound = newRound;
        currentRound = newRound;
        answeredCurrent = false;
        document.getElementById('roundBadge').textContent = T(`الجولة ${currentRound} / 3`, `Round ${currentRound} / 3`);
        document.getElementById('nextRoundBtn').style.display = 'none';
        if (question) {
            document.getElementById('questionText').textContent = questionLineFor(question);
            renderQuestionOptions(question);
        }
    }

    // Timer Logic
    if (timerInterval) clearInterval(timerInterval);
    if (data.roundEndTime) {
        timerInterval = setInterval(() => {
            const left = Math.max(0, Math.ceil((data.roundEndTime - Date.now()) / 1000));
            const tEl = document.getElementById('roundTimer');
            if (tEl) {
                tEl.textContent = `${left}`;
                tEl.style.color = left <= 5 ? '#ff0000' : '#ffd700';
            }
            if (left <= 0) {
                clearInterval(timerInterval);
                if (me === data.host) window._nextImposterRound(true); // true = auto advance
            }
        }, 1000);
    }

    const answers = data.answers || {};
    answeredCurrent = Object.values(answers).some(a => a.uid === me && a.round === currentRound);

    const nextBtn = document.getElementById('nextRoundBtn');
    if (me === data.host) {
        nextBtn.style.display = 'inline-block';
        /* The label lives in its own span. Writing textContent on the button threw the
           icon and the bilingual span away, so this one button kept the language it was
           first drawn in while the rest of the room followed the switch — the Arabic
           room with a single "Next round" on it. */
        const ar = (currentRound >= 3) ? 'انتقل للتصويت' : 'الجولة التالية';
        const en = (currentRound >= 3) ? 'Go to the vote' : 'Next round';
        const labelEl = document.getElementById('nextRoundLabel');
        if (labelEl) {
            labelEl.setAttribute('data-ar', ar);
            labelEl.setAttribute('data-en', en);
            labelEl.textContent = langIsEn() ? en : ar;
        } else {
            nextBtn.textContent = langIsEn() ? en : ar;
        }
    } else {
        nextBtn.style.display = 'none';
    }

    initImposterChat(roomCode);

    if (!botsAnsweredRounds.has(newRound)) {
        botsAnsweredRounds.add(newRound);
        scheduleBotAnswers(data, newRound);
    }
}

/* The impostor gets a role-aware view. Showing them the same film-specific
   question and answer options as the investigators handed them the film: the
   options name the scenes, the cast and the plot, so the premise died on the
   first question. They answer in the chat instead, and have to bluff. */
function renderQuestionOptions(question) {
    const optionsArea = document.getElementById('optionsArea');
    if (!optionsArea) return;
    if (myRole === 'imposter') {
        optionsArea.innerHTML = `
            <div class="imposter-ask">
                <b>${T('دورك كجاسوس', 'Your impostor turn')}</b>
                <span>${T('مش شفت الفيلم، فمفيش سؤال ليك. جاوب في الشات من غير ما تفضح نفسك، وحاول تفهم الفيلم من كلام المحققين.', "You have not seen the movie, so there is no question for you. Answer in the chat without giving yourself away, and work the film out from what the investigators say.")}</span>
            </div>`;
        return;
    }
    const options = qOptions(question);
    if (question.type === 'options' && options.length > 0) {
        optionsArea.innerHTML = '';
        options.forEach((opt, i) => {
            /* a real button: focusable by keyboard, announced by a screen
               reader, and with a pressed state after the answer is sent */
            const d = document.createElement('button');
            d.type = 'button';
            d.className = 'option';
            d.setAttribute('aria-pressed', 'false');
            d.textContent = opt;
            d.onclick = () => {
                d.setAttribute('aria-pressed', 'true');
                optionsArea.querySelectorAll('.option').forEach(o => { if (o !== d) o.setAttribute('aria-pressed', 'false'); });
                submitQNAAnswer(opt, i === question.answer);
            };
            optionsArea.appendChild(d);
        });
    } else {
        optionsArea.innerHTML = `<p style="color:#aaa;text-align:center;padding:15px;">${T('أجب في الدردشة أسفله', 'Answer in the chat below')}<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 20.2h4L20.2 8l-4-4L4 16.2z"/><path d="m14 6.2 4 4"/></svg></p>`;
    }
}

/* ── bot answers ─────────────────────────────────────────────────────────
   A bot has to sound like a player, never like a card. The old impostor bot
   answered every single question with a one-word "مش متأكد" / "لا أعرف"
   while every other bot named an option or a scene, so the shortest answer
   in the room was always the impostor - it confirmed itself.

   Now both roles answer the same way: an options question gets an option
   (the impostor bluffs a pick instead of admitting it has no idea), a text
   question gets a line from overlapping pools, and a vague line is no longer
   a confession because players use those lines too. Both roles accuse, both
   roles hedge, and no line repeats inside a game. It is still beatable: the
   impostor picks blind, so over three rounds it is usually wrong where a
   player is right 70% of the time. */
const BOT_LINES = {
    /* hedged, no movie detail - an impostor's bread and butter, and a player
       who was half watching says the same things */
    vague: [
        { ar: "صراحة مش فاكر المشهد ده كويس، بس الفيلم عجبني", en: "Honestly I don't remember that scene well, but I liked the movie" },
        { ar: "أنا كنت متابع بس مش مركز في التفاصيل أوي", en: "I was following along but not really catching the details" },
        { ar: "مش متأكد من الحتة دي، بس أظن إنها كده", en: "Not sure about that part, but I think it goes like that" },
        { ar: "الفيلم حلو بشكل عام، أنا نسيت بعض الحاجات", en: "The movie was good overall, I just forgot some bits" },
        { ar: "أنا شفته من زمان ومش فاكر التفاصيل", en: "I watched it a while ago and I don't remember the details" },
        { ar: "حسيت إنه كان كويس، بس مش هقدر أأكدلك الحاجة دي", en: "I felt it was good, but I can't confirm that bit for you" },
        { ar: "بصراحة مكنتش مركز، ومش شايف إن ده مهم", en: "Honestly I wasn't paying attention, and I don't think that part matters" },
        { ar: "مش عارف أقولك، أنا مش متذكر", en: "I can't tell you, I don't remember" },
        { ar: "أنا شايف إنه كان تمام، الباقي مش فاكره", en: "I think it was fine, the rest I don't remember" },
        { ar: "خليني أقولك حاجة، أنا مش متأكد من التفصيلة دي خالص", en: "Let me be honest, I'm not sure about that detail at all" }
    ],
    /* an opinion about the movie that claims no detail it could not know */
    bluff: [
        { ar: "أنا شايف إن الفيلم كان طويل شوية، بس مش وحش", en: "I think the movie ran a bit long, but it wasn't bad" },
        { ar: "الحوار كان أحلى من الأكشن بصراحة", en: "The dialogue was better than the action, honestly" },
        { ar: "أنا حبيت الجو العام بتاعه، مش أكتر", en: "I liked the general mood of it, nothing more" },
        { ar: "الفيلم كان عادي بالنسبة لي، مش أحسن حاجة شفتها", en: "It was average for me, not the best thing I've seen" },
        { ar: "أنا كنت مستمتع، بس مش هقدر أدخل في تفاصيل", en: "I enjoyed it, but I can't get into the details" },
        { ar: "المزيكا كانت حلوة، ده اللي فاكره", en: "The music was nice, that's what I remember" }
    ],
    /* a player who knows the movie */
    confident: [
        { ar: "أنا شفت {movie} مرتين، والمشهد اللي في الآخر أحلى حاجة فيه", en: "I watched {movie} twice, and the last scene is the best part" },
        { ar: "{movie} كان جامد، بس النهاية كانت متوقعة شوية", en: "{movie} was strong, though the ending was a bit predictable" },
        { ar: "أنا بحب {movie}، القصة فيه مشدودة من الأول", en: "I like {movie}, the story pulls you in from the start" },
        { ar: "الممثل اللي في {movie} عمله كان حلو أوي", en: "The lead in {movie} was really good" },
        { ar: "{movie} من أحسن اللي شفتهم السنة دي بالنسبة لي", en: "{movie} is one of the best I've seen this year" },
        { ar: "أنا ركزت في {movie} من الأول، الفيلم ماشي ببطء شوية بس حلو", en: "I followed {movie} from the start, it's a bit slow but good" },
        { ar: "أنا شفت {movie} مع أصحابي، عجبنا كلنا", en: "I watched {movie} with my friends and we all liked it" },
        { ar: "أنا كنت متوقع {movie} يكون أحسن، بس هو حلو", en: "I expected {movie} to be better, but it's good" }
    ],
    /* suspicion voiced by both roles, so accusing is not a tell */
    accuse: [
        { ar: "{name} بيجاوب كلام عام أوي، مش حاسس إنه شاف الفيلم", en: "The answers from {name} are all general, I don't feel they saw the movie" },
        { ar: "أنا شاكك في {name}، إجاباته ملهاش علاقة بالسؤال", en: "I suspect {name}, the answers have nothing to do with the question" },
        { ar: "{name} لسه مقلش حاجة عن الفيلم نفسه، غريب", en: "{name} still hasn't said one thing about the movie itself, strange" },
        { ar: "بصراحة إجابة {name} الأخيرة كانت غريبة، مش مقتنع بيها", en: "Honestly the last answer from {name} was odd, I'm not buying it" },
        { ar: "{name} كل مرة يقول حاجة مختلفة، أنا مش مرتاح لكده", en: "Every time {name} says something different, I'm not comfortable with that" },
        { ar: "خدوا بالكم من {name}، أنا حاسس إنه بيلف ويدور", en: "Keep an eye on {name}, I feel like they're going around in circles" },
        { ar: "مش عارف ليه، بس {name} مش مطمني", en: "I don't know why, but {name} doesn't sit right with me" },
        { ar: "{name} جاوب من غير ما يقول أي تفصيلة، ده مش طبيعي", en: "{name} answered without a single detail, that's not normal" },
        { ar: "أنا هصوت لـ {name}، إجاباته كلها عامة", en: "I'm voting for {name}, every answer is generic" },
        { ar: "{name} بيتكلم زي اللي مش شايف الفيلم", en: "{name} talks like someone who hasn't seen the movie" }
    ],
    /* a short lead-in before naming an option, so a bare option is not a
       bot signature either */
    optionLead: [
        { ar: "أنا شايف إنها {opt}", en: "I think it's {opt}" },
        { ar: "من رأيي {opt}، بس مش متأكد أوي", en: "In my opinion {opt}, but I'm not too sure" },
        { ar: "أظن {opt}", en: "I'd guess {opt}" },
        { ar: "{opt} على طول، مش محتاج أفكر", en: "{opt}, no need to think about it" },
        { ar: "أنا هقول {opt}", en: "I'll say {opt}" },
        { ar: "بصراحة {opt} أقرب حاجة", en: "Honestly {opt} is the closest" },
        { ar: "لو هختار، هختار {opt}", en: "If I have to pick, I'll pick {opt}" },
        { ar: "أنا مع {opt}", en: "I'm with {opt}" }
    ]
};

const usedBotLines = new Set();
const botAccusedTargets = new Set();

function resetBotMemory() { usedBotLines.clear(); botAccusedTargets.clear(); }

/* A bot line is stored as a PAIR, not as one language: the host's device used to
   generate the line in whatever language it was showing and write that single
   string into the room, so a bot spoke English inside an Arabic room. Both sides
   travel, and the reader picks its own. */
function fillBotPair(entry, vars) {
    const v = vars || {};
    const sub = (s) => {
        let out = String(s || '');
        Object.keys(v).forEach(k => { out = out.split('{' + k + '}').join(v[k]); });
        return out;
    };
    return { ar: sub(entry.ar), en: sub(entry.en) };
}

function fillBotLine(entry, vars) {
    const pair = fillBotPair(entry, vars);
    return langIsEn() ? pair.en : pair.ar;
}

/* draw a line nobody in this game has used yet; only repeat once a pool runs dry */
function pickBotPair(key, vars) {
    const pool = BOT_LINES[key] || [];
    if (!pool.length) return { ar: '', en: '' };
    const free = [];
    for (let i = 0; i < pool.length; i++) if (!usedBotLines.has(key + ':' + i)) free.push(i);
    const idx = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * pool.length);
    usedBotLines.add(key + ':' + idx);
    return fillBotPair(pool[idx], vars);
}

function pickBotLine(key, vars) {
    const pair = pickBotPair(key, vars);
    return langIsEn() ? pair.en : pair.ar;
}

/* accuse a different player each time, so the same name does not come up every round */
function pickAccuseTarget(botUid, players) {
    const others = Object.entries(players || {}).filter(([uid, p]) => uid !== botUid && p && p.name);
    if (!others.length) return '';
    const fresh = others.filter(([uid]) => !botAccusedTargets.has(uid));
    const pool = fresh.length ? fresh : others;
    const [uid, p] = pool[Math.floor(Math.random() * pool.length)];
    botAccusedTargets.add(uid);
    return p.name;
}

function pickBotOptionIndex(count, avoidIndex) {
    const pool = [];
    for (let i = 0; i < count; i++) if (i !== avoidIndex) pool.push(i);
    if (!pool.length) return Math.floor(Math.random() * count);
    return pool[Math.floor(Math.random() * pool.length)];
}

function getBotAnswer(question, movie, isImposter, botUid, players) {
    const optsAr = Array.isArray(question && question.options_ar) ? question.options_ar
        : (Array.isArray(question && question.options) ? question.options : []);
    const optsEn = (Array.isArray(question && question.options_en) && question.options_en.length) ? question.options_en : optsAr;
    const count = Math.max(optsAr.length, optsEn.length);
    const movieTitle = (movie && movie.title) || '';
    const correct = (question && typeof question.answer === 'number') ? question.answer : -1;
    const pairOf = (p) => (p && typeof p === 'object') ? p : { ar: String(p || ''), en: String(p || '') };
    const add = (a, b) => ({ ar: a.ar + b.ar, en: a.en + b.en });

    /* an options question is answered with an option by everyone. Answering it
       with "مش متأكد" was the exact tell: only the impostor did that. */
    if (question && question.type === 'options' && count > 1) {
        let idx;
        if (isImposter) {
            idx = Math.floor(Math.random() * count); // بيخمن، مش عارف الفيلم
        } else {
            idx = (correct >= 0 && Math.random() < 0.7) ? correct : pickBotOptionIndex(count, correct);
        }
        const pick = { ar: optsAr[idx] || optsEn[idx] || '', en: optsEn[idx] || optsAr[idx] || '' };
        if (Math.random() < 0.45) {
            const lead = pickBotPair('optionLead', {});
            return {
                ar: lead.ar.split('{opt}').join(pick.ar),
                en: lead.en.split('{opt}').join(pick.en),
                isCorrect: idx === correct
            };
        }
        return { ar: pick.ar, en: pick.en, isCorrect: idx === correct };
    }

    /* a text question: an opinion, sometimes with a suspicion attached. Both
       roles draw from the same pools, so neither style names the card. */
    const targetName = pickAccuseTarget(botUid, players);
    const roll = Math.random();
    const withAccuse = (line) => {
        const p = pairOf(line);
        if (!targetName) return p;
        return add(p, { ar: '. ' + pickBotPair('accuse', { name: targetName }).ar, en: '. ' + pickBotPair('accuse', { name: targetName }).en });
    };
    if (isImposter) {
        if (roll < 0.45) return pairOf(pickBotPair('vague'));
        if (roll < 0.75) return withAccuse(pickBotPair('vague'));
        return withAccuse(pickBotPair('bluff'));
    }
    if (roll < 0.45) return pairOf(pickBotPair('confident', { movie: movieTitle }));
    if (roll < 0.7) return withAccuse(pickBotPair('confident', { movie: movieTitle }));
    if (roll < 0.85) return pairOf(pickBotPair('vague'));
    return withAccuse(pickBotPair('vague'));
}

function scheduleBotAnswers(data, round) {
    const players = data.players || {};
    const bots = Object.entries(players).filter(([uid]) => isBot(uid));
    const question = data.currentQuestion;
    const movie = data.movie;
    const imposterUid = data.imposterUid;

    bots.forEach(([botUid]) => {
        const delay = 1500 + Math.random() * 4000; // من 1.5 لـ 5.5 ثانية (أسرع عشان الـ 30 ثانية)
        if (botAnswerTimers[botUid]) clearTimeout(botAnswerTimers[botUid]);

        botAnswerTimers[botUid] = setTimeout(async () => {
            if (!roomCode) return;
            const isBotImposter = (botUid === imposterUid);
            const ans = getBotAnswer(question, movie, isBotImposter, botUid, players);
            
            try {
                /* text stays the generating device's language for older clients; ar/en
                   are what every current client renders, each in its own language */
                const text = langIsEn() ? (ans.en || ans.ar) : (ans.ar || ans.en);
                await push(ref(db, `imposter_rooms/${roomCode}/answers`), { uid: botUid, round, text, ar: ans.ar || '', en: ans.en || '', isCorrect: !!ans.isCorrect, time: Date.now() });
                await push(ref(db, `imposter_rooms/${roomCode}/chat`), { uid: botUid, round, text, ar: ans.ar || '', en: ans.en || '', time: Date.now() });
            } catch (e) { console.warn(e); }
            delete botAnswerTimers[botUid];
        }, delay);
    });
}

async function submitQNAAnswer(text, isCorrect) {
    if (answeredCurrent || !roomCode) return;
    answeredCurrent = true;
    try {
        await push(ref(db, `imposter_rooms/${roomCode}/answers`), {
            uid: me, round: currentRound, text, isCorrect: !!isCorrect, time: Date.now()
        });
        await push(ref(db, `imposter_rooms/${roomCode}/chat`), { uid: me, round: currentRound, text, time: Date.now() });
        showToast(isCorrect ? T('إجابة صحيحة!', 'Correct answer!') : T('تم تسجيل إجابتك', 'Answer recorded'), isCorrect ? 'success' : 'info');
    } catch (e) {
        answeredCurrent = false;
        showToast(T('فشل الإرسال', 'Could not send that'), 'error');
    }
}

window._nextImposterRound = async function(auto = false) {
    if (!roomCode || !roomData || me !== roomData.host) return;
    
    // لو اتنادى أوتوماتيك بسبب الوقت، نتأكد إننا لسه في نفس الجولة
    if (auto && Date.now() < roomData.roundEndTime) return;

    const newRound = (roomData.round || 1) + 1;
    if (newRound > 3) {
        await update(ref(db, `imposter_rooms/${roomCode}`), { status: 'voting', roundEndTime: 0 });
        showToast(T('انتهت الجولات، انتقلنا إلى التصويت!', 'Rounds are over, moving to the vote!'), 'success');
        return;
    }
    const question = pickQuestionForRound(roomData.movie.key, newRound);
    await update(ref(db, `imposter_rooms/${roomCode}`), {
        round: newRound, currentQuestion: question, answers: {},
        roundEndTime: Date.now() + 30000
    });
};

/* a chat row may carry one language (a human typed it) or both (a bot line) */
function chatText(m) {
    if (!m) return '';
    if (m.ar || m.en) return langIsEn() ? (m.en || m.ar) : (m.ar || m.en);
    return m.text || '';
}

function renderLobbyChat(msgs, players) {
    const log = document.getElementById('lobbyChatBox');
    if (!log) return;
    if (!msgs.length) {
        log.innerHTML = '<div class="lobby-chat-empty">' + T('لسه مفيش رسايل. ابدأ الكلام مع اللاعبين في الغرفة.', 'No messages yet. Say hi to the room.') + '</div>';
        return;
    }
    log.innerHTML = msgs.map(([id, m]) => {
        const isMine = (m.uid || '').toLowerCase() === me;
        const name = (players[m.uid] && players[m.uid].name) || (isBot(m.uid) ? T('بوت', 'Bot') : (m.uid || '?'));
        return `<div class="lobby-msg${isMine ? ' is-mine' : ''}">
            <img class="lobby-msg-ava" src="${esc(seatAvatar(m.uid))}" alt=""${(players[m.uid] && players[m.uid].name) ? ' data-ptav-photo="' + esc(players[m.uid].name) + '"' : ''}>
            <div class="lobby-msg-body">
                <span class="lobby-msg-name">${isMe(m) ? T('أنت', 'You') : esc(name)}</span>
                <span class="lobby-msg-text">${esc(chatText(m))}</span>
            </div>
        </div>`;
    }).join('');
    if (window.PTAvatar) window.PTAvatar.upgradePhotos(log);
    log.scrollTop = log.scrollHeight;
}

function isMe(m) { return (m.uid || '').toLowerCase() === me; }

function initImposterChat(code) {
    if (chatUnsubscribe) return;
    const chatRef = ref(db, `imposter_rooms/${code}/chat`);
    const box = document.getElementById('chatBox');
    if (!box) return;
    chatUnsubscribe = onValue(chatRef, (snap) => {
        const data = snap.val() || {};
        const all = Object.entries(data).sort((a, b) => (a[1].time || 0) - (b[1].time || 0));
        const players = roomData?.players || {};
        /* The room chat is the answer feed during the rounds, and it used to
           show the whole game: round 2 still listed round 1's answers and round
           3 listed everything. During a round only that round's lines show; the
           lobby keeps the full history. */
        const inRound = roomData?.status === 'qna';
        const roundNow = Number(roomData?.round) || 0;
        const msgs = inRound ? all.filter(([, m]) => Number(m.round) === roundNow) : all;
        renderLobbyChat(msgs, players);
        const nameOf = (uid) => {
            const n = players[uid]?.name;
            if (n) return n;
            if (isBot(uid)) return 'بوت';
            return uid || '?';
        };
        box.innerHTML = msgs.map(([id, m]) => {
            const isMine = (m.uid || '').toLowerCase() === me;
            /* my own answer gets a name too — a bare line with no author read as
               a system message and nobody could tell who said it */
            const senderName = esc(nameOf(m.uid)) + (isMine ? T(' (أنت)', ' (you)') : '');
            return `<div class="chat-msg ${isMine ? 'me' : 'them'}"><div style="font-size:10px;opacity:0.7;margin-bottom:2px;">${senderName}</div>${esc(chatText(m))}</div>`;
        }).join('');
        box.scrollTop = box.scrollHeight;
    });
}

window._sendImposterChat = function() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text || !roomCode) return;
    input.value = '';
    const inRound = !!roomData && roomData.status === 'qna';
    const question = inRound ? roomData.currentQuestion : null;
    /* A line typed during a round is stamped with that round, the same way an
       option answer and a bot line are: the chat only draws the current round's
       rows, so an unstamped line was written and never shown. */
    if (inRound && question && question.type !== 'options' && !answeredCurrent) {
        /* a text round has no answer buttons, so the typed line IS the answer:
           it lands in answers as well as in the chat */
        submitQNAAnswer(text, false);
        return;
    }
    const row = { uid: me, text, time: Date.now() };
    if (inRound) row.round = Number(roomData.round) || currentRound;
    push(ref(db, `imposter_rooms/${roomCode}/chat`), row).catch(() => {});
};

/* the lobby chat box posts to the same room chat node */
window._sendLobbyChat = function () {
    const input = document.getElementById('lobbyChatInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text || !roomCode) return;
    push(ref(db, `imposter_rooms/${roomCode}/chat`), { uid: me, text, time: Date.now() });
    input.value = '';
};

/* leave the room: drop this player from the room, stop listening, back to the hub */
window._leaveImposterRoom = function () {
    const code = roomCode;
    if (chatUnsubscribe) { try { chatUnsubscribe(); } catch (e) {} chatUnsubscribe = null; }
    if (roomUnsubscribe) { try { roomUnsubscribe(); } catch (e) {} roomUnsubscribe = null; }
    roomCode = null;
    roomData = null;
    if (code && me) { remove(ref(db, `imposter_rooms/${code}/players/${me}`)).catch(() => {}); }
    window.location.href = 'rooms.html';
};

function showVotingScreen(data) {
    showScreen('votingScreen');
    const players = data.players || {};
    const container = document.getElementById('voteOptions');
    const submitBtn = document.getElementById('submitVoteBtn');
    const endBtn = document.getElementById('endGameBtn');

    const votes = data.votes || {};
    const myVote = Object.values(votes).find(v => v.voter === me);
    voted = !!myVote;

    container.innerHTML = Object.entries(players).map(([uid, p]) => {
        const isMine = uid === me;
        const isSelected = myVote && myVote.target === uid;
        return `
            <button type="button" class="vote-option ${isSelected ? 'selected' : ''}"
                 aria-pressed="${isSelected ? 'true' : 'false'}"
                 ${isMine ? 'disabled aria-disabled="true"' : `onclick="window._selectVote('${uid}', this)"`}
                 style="${isMine ? 'opacity:0.5;cursor:not-allowed;' : ''}">
                <div style="font-size:18px;font-weight:bold;margin-bottom:5px;">${esc(p.name)}${isMine ? ' (أنت)' : ''}</div>
                <div style="color:#888;font-size:13px;">${isBot(uid) ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="4" r="1.1"/><circle cx="9" cy="13.6" r="1.1"/><circle cx="15" cy="13.6" r="1.1"/><path d="M2 12.5v3.4"/><path d="M22 12.5v3.4"/></svg> بوت' : 'لاعب'}</div>
            </button>
        `;
    }).join('');

    if (submitBtn) { submitBtn.style.display = voted ? 'none' : 'inline-block'; submitBtn.disabled = voted; }
    if (endBtn) endBtn.style.display = (me === data.host) ? 'inline-block' : 'none';

    if (data.imposterUid === me) showImposterGuessUI(data);

    if (!window._botsVoted) {
        window._botsVoted = true;
        scheduleBotVotes(data);
    }
}

function showImposterGuessUI(data) {
    if (document.getElementById('imposterGuessSection')) return;
    const votingContainer = document.querySelector('.voting-container');
    if (!votingContainer) return;

    const guess = data.imposterGuess || {};
    const hasGuessed = guess.uid === me;

    const div = document.createElement('div');
    div.id = 'imposterGuessSection';
    div.style.cssText = 'margin-top:20px;padding:20px;background:rgba(139,0,0,0.3);border:3px dashed #ffd700;border-radius:15px;';
    div.innerHTML = `
        <h3 style="color:#ffd700;margin-bottom:10px;font-size:20px;text-align:center;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 8 5.4 3.6A1 1 0 0 1 6.9 3l12.6 4.2"/><path d="m8.6 5.2 2 3.6"/><path d="m13.4 6.8 2 3.6"/></svg> ${T('خمّن الفيلم يا جاسوس!', 'Guess the movie, impostor!')}</h3>
        <p style="color:#ddd;font-size:14px;margin-bottom:15px;text-align:center;line-height:1.6;">${T('لازم تخمن اسم الفيلم الصح قبل ما اللعبة تخلص.', 'You must guess the right movie before the game ends.')}</p>
        <select id="imposterGuessSelect" ${hasGuessed ? 'disabled' : ''} style="width:100%;padding:15px;border-radius:10px;background:#000;color:#fff;border:2px solid #ffd700;font-family:Cairo;margin-bottom:10px;font-size:16px;">
            <option value="">${T('-- اختار الفيلم --', '-- pick the movie --')}</option>
            ${MOVIES.map(m => `<option value="${m.key}" ${hasGuessed && guess.movieKey === m.key ? 'selected' : ''}>${m.title}</option>`).join('')}
        </select>
        <button onclick="window._submitImposterGuessFromUI()" ${hasGuessed ? 'disabled' : ''} style="width:100%;padding:15px;background:${hasGuessed ? '#555' : 'linear-gradient(135deg,#ffd700,#ff8c00)'};color:${hasGuessed ? '#aaa' : '#000'};border:none;border-radius:10px;font-family:Cairo;font-weight:900;cursor:${hasGuessed ? 'not-allowed' : 'pointer'};font-size:16px;">
            ${hasGuessed ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> ' + T('تم تسجيل تخمينك', 'Your guess is in') : T('تأكيد التخمين', 'Confirm the guess')}
        </button>
    `;
    votingContainer.appendChild(div);
}

function scheduleBotVotes(data) {
    const players = data.players || {};
    const allPlayers = Object.entries(players);
    const bots = allPlayers.filter(([uid]) => isBot(uid));

    bots.forEach(([botUid]) => {
        const delay = 3000 + Math.random() * 5000;
        if (botVoteTimers[botUid]) clearTimeout(botVoteTimers[botUid]);
        botVoteTimers[botUid] = setTimeout(async () => {
            if (!roomCode) return;
            const targets = allPlayers.filter(([uid]) => uid !== botUid);
            if (targets.length === 0) return;
            const [targetUid, targetInfo] = targets[Math.floor(Math.random() * targets.length)];
            try {
                await push(ref(db, `imposter_rooms/${roomCode}/votes`), { voter: botUid, target: targetUid, targetName: targetInfo.name, time: Date.now() });
            } catch (e) { console.warn(e); }
            delete botVoteTimers[botUid];
        }, delay);
    });
}

window._selectVote = function(uid, el) {
    if (voted) return;
    selectedVoteTarget = uid;
    document.querySelectorAll('.vote-option').forEach(o => { o.classList.remove('selected'); o.setAttribute('aria-pressed', 'false'); });
    el.classList.add('selected');
    el.setAttribute('aria-pressed', 'true');
    const btn = document.getElementById('submitVoteBtn');
    if (btn) btn.style.display = 'inline-block';
};

window._submitImposterVote = async function() {
    if (voted || !selectedVoteTarget || !roomCode) return;
    try {
        await push(ref(db, `imposter_rooms/${roomCode}/votes`), {
            voter: me, target: selectedVoteTarget, targetName: roomData?.players?.[selectedVoteTarget]?.name || '?', time: Date.now()
        });
        voted = true;
        showToast(T('تم تسجيل تصويتك', 'Your vote is in'), 'success');
        const btn = document.getElementById('submitVoteBtn');
        if (btn) { btn.disabled = true; btn.style.display = 'none'; }
    } catch (e) { showToast(T('فشل التصويت', 'The vote failed'), 'error'); }
};

window._submitImposterGuessFromUI = async function() {
    const select = document.getElementById('imposterGuessSelect');
    const movieKey = select.value;
    if (!movieKey) return showToast(T('اختار فيلم الأول!', 'Pick a movie first!'), 'error');
    const ok = await window._submitImposterGuess(movieKey);
    if (ok) {
        select.disabled = true;
        const btn = document.querySelector('#imposterGuessSection button');
        btn.disabled = true;
        btn.textContent = T('تم تسجيل تخمينك', 'Your guess is in');
        btn.style.background = '#555';
    }
};

window._submitImposterGuess = async function(movieKey) {
    if (!roomCode || !roomData || roomData.imposterUid !== me) return false;
    if (roomData.imposterGuess && roomData.imposterGuess.uid === me) return false;
    try {
        await update(ref(db, `imposter_rooms/${roomCode}/imposterGuess`), { uid: me, movieKey, time: Date.now() });
        showToast(T('تم تسجيل تخمينك', 'Your guess is in'), 'success');
        return true;
    } catch (e) { return false; }
};

window._endImposterGame = async function() {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const data = roomData;
    const imposterUid = data.imposterUid;
    const movie = data.movie;
    let imposterGuess = data.imposterGuess || {};

    if (isBot(imposterUid) && (!imposterGuess.uid || imposterGuess.uid !== imposterUid)) {
        if (Math.random() < 0.5) imposterGuess = { uid: imposterUid, movieKey: movie.key };
    }

    const votes = data.votes || {};
    const voteCounts = {};
    for (const v of Object.values(votes)) { if (v.target) voteCounts[v.target] = (voteCounts[v.target] || 0) + 1; }
    
    /* A tie is a tie. The old code took the first name with the top count, so a
       1-1-1-1 split still "revealed" whoever happened to be written first and
       the impostor could be caught by a single vote. Only a vote that actually
       decides the count exposes anyone. */
    const counted = Object.entries(voteCounts).filter(([, c]) => c > 0);
    const maxVotes = counted.length ? Math.max(...counted.map(([, c]) => c)) : 0;
    const top = counted.filter(([, c]) => c === maxVotes);
    const tied = top.length > 1;
    const revealedUid = (!tied && top.length) ? top[0][0] : null;
    const imposterExposed = !tied && revealedUid === imposterUid;
    const imposterGuessedCorrectly = imposterGuess.uid === imposterUid && imposterGuess.movieKey === movie.key;

    let winner;
    if (tied) winner = 'tie';
    else if (!imposterExposed && imposterGuessedCorrectly) winner = 'imposter';
    else if (imposterExposed) winner = 'players_exposed';
    else winner = 'players_failed_guess';

    await update(ref(db, `imposter_rooms/${roomCode}`), {
        status: 'ended',
        finalResult: {
            winner, imposterUid, imposterName: data.players?.[imposterUid]?.name || T('مجهول', 'Unknown'),
            imposterGuess, imposterExposed, imposterGuessedCorrectly,
            voteCounts, revealedUid, tied, movieTitle: movie?.title || '—', computedAt: Date.now(),
            votesLog: votes // سجل التصويت
        }
    });
    showToast(T('تم إنهاء اللعبة', 'The game has ended'), 'success');
};

async function showResultScreen(data) {
    if (!data.finalResult) return;
    showScreen('resultScreen');
    const result = data.finalResult;

    /* the replay path: the host can put the room straight back in the lobby,
       and a guest sees why the button is theirs only */
    const replayBtn = document.getElementById('replayBtn');
    if (replayBtn) replayBtn.style.display = (me === data.host) ? 'inline-flex' : 'none';
    const replayHint = document.getElementById('replayHint');
    if (replayHint) replayHint.style.display = (me === data.host) ? 'none' : '';

    let winnerText = '';
    let roundReward = 0;

    if (result.winner === 'tie') { winnerText = T('التصويت انتهى بالتعادل — محدش اتكشف', 'The vote ended in a tie — nobody was exposed'); roundReward = 0; }
    else if (result.winner === 'imposter') { winnerText = T(`الجاسوس ربح! ${result.imposterName}`, `The impostor won! ${result.imposterName}`); roundReward = 100; }
    else if (result.winner === 'players_exposed') { winnerText = T('تم كشف الجاسوس! اللاعبون ربحوا', 'The impostor was exposed. The players won!'); roundReward = 30; }
    else { winnerText = T('الجاسوس فشل في التخمين، اللاعبون ربحوا', 'The impostor guessed wrong. The players won!'); roundReward = 30; }

    /* الاستحقاق بيتحسب الأول، قبل أي عرض على الشاشة وقبل أي ختم: الجاسوس اللي كسب،
       أو لاعب في الفريق الكسبان. وفي جولة "الجاسوس انكشف" اللاعب لازم يكون صوّته على الجاسوس. */
    const iAmImpostor = result.imposterUid === me;
    let reward = 0;
    if (result.winner === 'imposter' && iAmImpostor) reward = roundReward;
    else if (result.winner === 'players_exposed' && !iAmImpostor) {
        const myVote = Object.values(data.votes || {}).find(v => v.voter === me);
        if (myVote && myVote.target === result.imposterUid) reward = roundReward;
    } else if (result.winner === 'players_failed_guess' && !iAmImpostor) reward = roundReward;

    document.getElementById('resultTitle').textContent = T('انتهت اللعبة!', 'Game over!');
    document.getElementById('winnerBadge').textContent = winnerText;
    /* الشاشة بتعرض اللي اللاعب كسبه فعلاً؛ لو مفيش استحقاق مبنقولش جائزة */
    const rewardEl = document.getElementById('coinsReward');
    if (rewardEl) {
        if (reward > 0) {
            rewardEl.style.display = '';
            rewardEl.textContent = T(`جائزة: ${reward}`, `Reward: ${reward}`);
        } else {
            rewardEl.textContent = '';
            rewardEl.style.display = 'none';
        }
    }
    document.getElementById('finalMovieTitle').textContent = result.movieTitle;
    document.getElementById('finalImposterName').textContent = result.imposterName;

    const posterImg = document.getElementById('finalMoviePoster');
    if (data.movie && data.movie.image) { posterImg.src = data.movie.image; posterImg.style.display = 'block'; }

    // سجل التصويت (Voting Log)
    const votingLogEl = document.getElementById('votingLogContainer');
    if (votingLogEl && result.votesLog) {
        let logHtml = `<h4 style="color:#ffd700;margin:20px 0 10px;text-align:center;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M3.5 11.5h17v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M8.5 11.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v5.5"/><path d="m9.6 7.4 1.5 1.5 2.8-2.8"/></svg> ${T('سجل التصويت', 'Voting log')}</h4><div style="display:flex;flex-direction:column;gap:8px;max-height:200px;overflow-y:auto;">`;
        const logs = Object.values(result.votesLog).sort((a,b) => a.time - b.time);
        logs.forEach(v => {
            const voterName = data.players[v.voter]?.name || '?';
            const targetName = data.players[v.target]?.name || '?';
            logHtml += `<div style="background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;font-size:14px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg> <b style="color:#fff;">${esc(voterName)}</b> ${T('صوّت لـ', 'voted for')} <b style="color:#ffd700;">${esc(targetName)}</b></div>`;
        });
        logHtml += '</div>';
        votingLogEl.innerHTML = logHtml;
    } else if (votingLogEl) {
        votingLogEl.innerHTML = '';
    }

    /* مفيش استحقاق: مفيش ختم ومفيش دفع، والختم مبيتحرقش عشان فرصة تانية مش مطلوبة */
    if (reward <= 0) return;
    if (rewardsClaimedThisSession) return;
    rewardsClaimedThisSession = true;

    /* الختم بيتكتب الأول (حماية من الدفع المزدوج)، وبعدين الدفع.
       لو الدفع فشل بنشيل الختم عشان المحاولة الجاية تقدر تدفع. */
    const claimRef = ref(db, `imposter_rewards/${me}/${roomCode}`);
    try {
        const claimResult = await runTransaction(claimRef, (current) => {
            if (current !== null) return;
            return { reward, time: Date.now(), paid: false };
        });
        if (!claimResult.committed) return;

        let shouldReward = false;
        if (result.winner === 'imposter' && result.imposterUid === me) shouldReward = true;
        else if (result.winner === 'players_exposed' && result.imposterUid !== me) {
            const myVote = Object.values(data.votes || {}).find(v => v.voter === me);
            if (myVote && myVote.target === result.imposterUid) shouldReward = true;
        } else if (result.winner === 'players_failed_guess' && result.imposterUid !== me) {
            shouldReward = true;
        }

        if (shouldReward && reward > 0) {
            await addCoins(me, reward);
            await update(claimRef, { paid: true, paidAt: Date.now() });
            showToast(T(`مبروك! ربحت ${reward} عملة`, `Congrats! You earned ${reward} coins`), 'success');
        }
    } catch (e) {
        try { await remove(claimRef); } catch (_) {}
        rewardsClaimedThisSession = false;
        console.warn('Reward error:', e);
    }
}

/* Replay from the result screen. The host puts the same room back in the
   lobby, keeping everybody who is still there, so the whole table drops into
   the lobby together and the next round can start from the same room code. */
window._replayImposterGame = async function () {
    if (!roomCode || !roomData || me !== roomData.host) return;
    clearBotTimers();
    resetBotMemory();
    botsAnsweredRounds.clear();
    lastRenderedRound = -1;
    answeredCurrent = false;
    voted = false;
    selectedVoteTarget = null;
    rewardsClaimedThisSession = false;
    window._botsVoted = false;
    const players = roomData.players || {};
    const reset = {};
    for (const uid of Object.keys(players)) {
        reset[uid] = { ...players[uid], role: 'player', ready: uid === roomData.host };
    }
    await update(ref(db, `imposter_rooms/${roomCode}`), {
        status: 'waiting', movie: null, imposterUid: null, round: 0,
        currentQuestion: null, roundEndTime: 0, answers: {}, votes: {},
        imposterGuess: null, finalResult: null, players: reset
    });
};

async function addCoins(uid, amount) {
    if (!uid || amount <= 0) return;
    await runTransaction(ref(db, `users_data/${uid}/coins`), (current) => (current || 0) + amount);
}

window.addEventListener('pagehide', () => {
    clearBotTimers();
    if (chatUnsubscribe) { try { chatUnsubscribe(); } catch(e){} }
    if (roomUnsubscribe) { try { roomUnsubscribe(); } catch(e){} }
});
