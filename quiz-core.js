import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue, update, get, remove, push, runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
// استدعاء الزعيم العالمي
import { sendDamageToBoss } from './world_boss.js';
import './quiz-cinematic.js';
// المهام اليومية والأسبوعية
import './features/daily-quests.js';
// تذاكر الموسم (Season Pass)
import './features/season-pass.js';
// the quiz's sound switch (mute) and the site's own dialog (no browser popups)
import './assets/ui/pt-sound.js';
import './assets/ui/pt-dialog.js';

/* the site's own dialog (assets/ui/pt-dialog.js), with the browser box kept
   only as a last resort if that file fails to load */
const dlg = {
    alert: function (msg, opts) { return window.ptAlert ? window.ptAlert(msg, opts) : Promise.resolve(alert(msg)); },
    confirm: function (msg, opts) { return window.ptConfirm ? window.ptConfirm(msg, opts) : Promise.resolve(confirm(msg)); },
    prompt: function (msg, def, opts) { return window.ptPrompt ? window.ptPrompt(msg, def, opts) : Promise.resolve(prompt(msg, def)); }
};

const firebaseConfig = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const app = initializeApp(firebaseConfig); const db = getDatabase(app);

window.db = db; window.ref = ref; window.set = set; window.onValue = onValue; window.update = update; window.get = get; window.remove = remove; window.push = push;

let startTime = 0; 

window.startGame = function() {
    console.error("انتظر ثانية، الكويز لسه بيحمل...");
    dlg.alert("جاري تحميل الكويز، برجاء الانتظار ثانية واحدة...");
};

function setupStars() {
    const container = document.getElementById('stars-bg');
    if(!container) return;
    for (let i = 0; i < 50; i++) { let star = document.createElement('div'); star.className = 'star'; star.style.left = Math.random() * 100 + '%'; star.style.top = Math.random() * 100 + '%'; let size = Math.random() * 3 + 1; star.style.width = size + 'px'; star.style.height = size + 'px'; star.style.animationDuration = (Math.random() * 3 + 2) + 's'; star.style.animationDelay = Math.random() * 2 + 's'; container.appendChild(star); }
    for (let i = 0; i < 20; i++) { let star = document.createElement('div'); star.className = 'falling-star'; star.style.left = Math.random() * 100 + '%'; star.style.top = '-10px'; let duration = Math.random() * 10 + 5; star.style.animationDuration = duration + 's'; star.style.animationDelay = Math.random() * 5 + 's'; container.appendChild(star); }
}

function showToastMessage(msg) {
    let container = document.getElementById('custom-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-toast-container';
        container.style.cssText = 'position:fixed; top:20px; right:20px; z-index:9999; display:flex; flex-direction:column; gap:10px;';
        document.body.appendChild(container);
    }
    let toast = document.createElement('div');
    toast.style.cssText = 'background:#111; border-right:5px solid #ff3333; color:#fff; padding:15px 20px; border-radius:8px; box-shadow:0 5px 15px rgba(0,0,0,0.5); font-weight:bold; font-family:Cairo, sans-serif; display:flex; align-items:center; gap:8px; animation: slideIn 0.3s forwards; direction: rtl;';
    toast.innerHTML = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function speakText(text, lang) {
    if (window.ptSound && window.ptSound.isMuted()) return;
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        let utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang === 'en' ? 'en-US' : 'ar-EG';
        utterance.rate = 1.0; utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }
}

function injectHelperStyles() {
    if (document.getElementById('quizHelperStyles')) return;
    const style = document.createElement('style');
    style.id = 'quizHelperStyles';
    style.innerText = `
        #quizHelperBtn { position: fixed; bottom: 20px; right: 20px; z-index: 1000; background: linear-gradient(135deg, #8b0000, #ff3333); color: #fff; border: 2px solid #fff; width: 60px; height: 60px; border-radius: 50%; font-size: 24px; cursor: pointer; box-shadow: 0 5px 20px rgba(255,51,51,0.6); font-weight: bold; transition: 0.3s; font-family: Cairo, sans-serif; }
        #quizHelperBtn:hover { transform: scale(1.1); box-shadow: 0 8px 30px rgba(255,51,51,0.9); }
        #quizHelperBtn.loading { opacity: 0.6; cursor: wait; }
        #quizHelperBtn .count-bubble { position: absolute; top: -5px; right: -5px; background: #ffd700; color: #000; border-radius: 50%; width: 22px; height: 22px; font-size: 12px; display: flex; align-items: center; justify-content: center; font-weight: 900; border: 2px solid #fff; }
        #quizHelperPanel { position: fixed; bottom: 90px; right: 20px; z-index: 1001; background: #111; border: 2px solid #ff3333; border-radius: 15px; padding: 15px; width: 280px; max-height: 70vh; overflow-y: auto; display: none; box-shadow: 0 10px 40px rgba(0,0,0,0.8); direction: rtl; font-family: Cairo, sans-serif; }
        #quizHelperPanel h3 { color: #ff3333; margin: 0 0 10px 0; font-size: 18px; text-align: center; border-bottom: 1px solid #333; padding-bottom: 8px; }
        #quizHelperPanel .helper-empty { color: #aaa; text-align: center; padding: 20px; font-size: 14px; }
        #quizHelperPanel .helper-empty a { color: #ffd700; text-decoration: underline; }
        #quizHelperPanel .helper-loading { color: #00bcd4; text-align: center; padding: 20px; font-size: 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .helper-spinner { width: 30px; height: 30px; border: 3px solid #333; border-top-color: #00bcd4; border-radius: 50%; animation: helperSpin 0.8s linear infinite; }
        @keyframes helperSpin { to { transform: rotate(360deg); } }
        .helper-item { display: flex; justify-content: space-between; align-items: center; width: 100%; padding: 10px; margin-bottom: 6px; background: #222; color: #fff; border: 1px solid #444; border-radius: 8px; cursor: pointer; font-family: Cairo, sans-serif; font-size: 14px; transition: 0.2s; text-align: right; }
        .helper-item:hover { background: #333; border-color: #ff3333; }
        .helper-item:disabled { opacity: 0.4; cursor: not-allowed; }
        .helper-item .h-left { display: flex; align-items: center; gap: 8px; }
        .helper-item .h-right { background: #ff0000; border-radius: 10px; padding: 2px 8px; font-size: 12px; font-weight: bold; }
        .helper-item.active-boost { border-color: #4caf50; background: rgba(76,175,80,0.15); }
        .helper-close { width: 100%; padding: 8px; margin-top: 5px; background: #333; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-family: Cairo, sans-serif; font-weight: bold; }
        .boost-indicator { position: fixed; top: 15px; left: 15px; z-index: 1000; background: rgba(0,0,0,0.85); border: 2px solid #ffd700; color: #ffd700; padding: 8px 15px; border-radius: 20px; font-family: Cairo, sans-serif; font-weight: bold; font-size: 13px; display: none; }
        
        #voice-controls { display: flex; justify-content: center; gap: 10px; margin-top: 20px; flex-wrap: wrap; }
        .vc-btn { padding: 12px 25px; border: none; border-radius: 25px; font-family: 'Cairo'; font-weight: bold; cursor: pointer; font-size: 16px; transition: 0.3s; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 10px rgba(0,0,0,0.3); }
        .vc-btn.voice { background: var(--accent); color: #fff; }
        .vc-btn.voice.listening { background: #ff0000; animation: pulseMic 1s infinite alternate; }
        @keyframes pulseMic { from { transform: scale(1); } to { transform: scale(1.05); box-shadow: 0 0 20px #ff0000; } }
    `;
    document.head.appendChild(style);
}

/* ── Story mode: the part each story stage plays ──
   story.html links every stage as `<file>?story=<chapterId>&stage=<stageIndex>` (0-based),
   so the quiz page can open straight on that stage's part instead of the part picker.
   This mirrors STORY_CHAPTERS in features/story-mode.js (chapter id → part per stage, in order);
   keep the two in sync if a chapter's stages change there. */
const STORY_STAGE_PARTS = {
  ch1_horror:   ['part1', 'part1', 'part1', 'part1'],   // Annabelle · The Conjuring · The Nun · FNAF
  ch2_action:   ['part6', 'part3', 'part1', 'part1'],   // Spider-Man (part 6) · Avengers (part 3) · Venom · Squid Game
  ch3_egyptian: ['all', 'all', 'all', 'all'],           // El Harifa · Barshama · Beit El Ruby · Ahmed Wa Ahmed
  ch4_mystery:  ['part1', 'part1', 'part1'],            // Wednesday · Knives Out · The Blue Elephant
  ch5_scifi:    ['part1', 'part1']                      // Avatar · Maze Runner
};

window.initQuiz = function(config) {
    try {
        const { title, quizKey, quizData, hasParts, partsList } = config;
        let currentLang = localStorage.getItem('lang') || 'ar';
        let highestScore = 0; 
        let currentSaveKey = quizKey;
        let currentQuestions = []; let current = 0, score = 0, answered = false, timerInterval = null, timeLeft = 20;
        let twistType = null, twistsUsed = 0, allInStake = 0, twistDismissPromise = null;
        let isChallengeMode = false; let isSpeedrun = false; let myRoomCode = null; let myRole = null;
        let ghostTimes = []; let playerAnswers = [];
        
        let userInventory = {};
        let inventoryLoaded = false;
        let inventoryLoadPromise = null;
        let secondChanceActive = false;
        let isFrozen = false;
        let isPaused = false;
        let timerStoppedByItem = false;
        let currentFreezeTick = null;
        const activeBoosts = { double_xp: false, double_coins: false, double_lb: false, ghost_mode: false };
        const itemMeta = {
            freeze10: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="13.6" r="7.4"/><path d="M12 13.6V9.8"/><path d="M9.6 2.6h4.8"/><path d="M12 2.6v2.4"/><path d="m17.9 7.2 1.5-1.5"/></svg>', name: 'تجميد 10ث' }, freeze20: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="13.6" r="7.4"/><path d="M12 13.6V9.8"/><path d="M9.6 2.6h4.8"/><path d="M12 2.6v2.4"/><path d="m17.9 7.2 1.5-1.5"/></svg>', name: 'تجميد 20ث' },
            add10: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/></svg>', name: 'إضافة 10ث' }, add30: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/></svg>', name: 'إضافة 30ث' },
            stop_timer: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.8"/><rect x="9.2" y="9.2" width="5.6" height="5.6" rx="1"/></svg>', name: 'إيقاف العداد' }, fifty: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="6.6" cy="17.6" r="2.6"/><circle cx="6.6" cy="6.4" r="2.6"/><path d="m8.8 8.2 11.2 11.2"/><path d="m8.8 15.8 11.2-11.2"/></svg>', name: '50/50' },
            skip: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="m5.4 4.8 9.4 7.2-9.4 7.2z"/><path d="M18.6 4.8v14.4"/></svg>', name: 'تخطي' }, hint_half: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 18.2h5.2"/><path d="M10.4 21h3.2"/><path d="M12 3.2a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2h5.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.2z"/></svg>', name: 'تلميح' },
            reveal: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M2.6 12S6.2 5.6 12 5.6 21.4 12 21.4 12 17.8 18.4 12 18.4 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="3.1"/></svg>', name: 'إظهار' }, second_chance: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><circle cx="8.6" cy="8.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.1" fill="currentColor" stroke="none"/></svg>', name: 'فرصة تانية' },
            double_xp: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M11 3.2a.9.9 0 0 1 1.7 0l1 4.4a2 2 0 0 0 1.5 1.5l4.4 1a.9.9 0 0 1 0 1.7l-4.4 1a2 2 0 0 0-1.5 1.5l-1 4.4a.9.9 0 0 1-1.7 0l-1-4.4a2 2 0 0 0-1.5-1.5l-4.4-1a.9.9 0 0 1 0-1.7l4.4-1a2 2 0 0 0 1.5-1.5z"/><path d="M18.6 3v3.2"/><path d="M20.2 4.6h-3.2"/></svg>', name: 'مضاعف XP' }, double_coins: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 3h5.2l-1.4 3.2h-2.4z"/><path d="M7.8 6.2h8.4l1.8 4.2a7 7 0 0 1-6 10h-.1a7 7 0 0 1-6-10z"/></svg>', name: 'مضاعف كوينز' },
            double_lb: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M8 4h8v4.6a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.4A3.2 3.2 0 0 0 8 10"/><path d="M16 5.4h2.6v1.4A3.2 3.2 0 0 1 16 10"/><path d="M12 12.6V17"/><path d="M8.4 20.4h7.2l-.8-3.4H9.2z"/></svg>', name: 'مضاعف ليدربورد' }, ghost_mode: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg>', name: 'وضع الشبح' },
            /* owned, but not usable inside a quiz: named here so the panel lists
               them in Arabic instead of printing the raw id */
            shield: { icon: '', name: 'درع الحماية' }, fix_streak: { icon: '', name: 'إصلاح الستريك' }, team_boost: { icon: '', name: 'دعم التيم' },
            box_bronze: { icon: '', name: 'صندوق برونزي' }, box_silver: { icon: '', name: 'صندوق فضي' }, box_gold: { icon: '', name: 'صندوق ذهبي' },
            box_diamond: { icon: '', name: 'صندوق ألماسي' }, box_legendary: { icon: '', name: 'صندوق أسطوري' },
            starter_bundle: { icon: '', name: 'حزمة المبتدئين' }, survival_kit: { icon: '', name: 'حقيبة النجاة' },
            speed_demon: { icon: '', name: 'شيطان السرعة' }, ultimate_pack: { icon: '', name: 'الحزمة المطلقة' }
        };
        const timeQuestionItems = ['freeze10','freeze20','add10','add30','stop_timer','fifty','skip','hint_half','reveal'];
        /* the items useItem() can actually act on inside a quiz. Everything else
           an account owns (shields, boxes, bundles, team boosts) still belongs in
           the panel, but tapping it must never consume it. */
        const usableInQuizItems = ['freeze10','freeze20','add10','add30','stop_timer','fifty','skip','hint_half','reveal','second_chance','double_xp','double_coins','double_lb','ghost_mode'];
        const boostItems = ['double_xp','double_coins','double_lb','ghost_mode'];
        
        const urlParams = new URLSearchParams(window.location.search);
        const roomCodeFromUrl = urlParams.get('room');
        const roleFromUrl = urlParams.get('role');

        // Arriving from a story stage (?story=<chapterId>&stage=<index>): the player already
        // chose there, so start that stage's part instead of showing the part picker.
        let storyLaunchPart = null;
        const storyChapterId = (urlParams.get('story') || '').trim();
        const storyStageRaw = urlParams.get('stage');
        if (storyChapterId && storyStageRaw !== null && storyStageRaw !== '' && !roomCodeFromUrl) {
            const stageIndex = parseInt(storyStageRaw, 10);
            const stageParts = STORY_STAGE_PARTS[storyChapterId];
            const mappedPart = stageParts && stageIndex >= 0 ? stageParts[stageIndex] : null;
            if (mappedPart) {
                const partQuestions = mappedPart === 'all'
                    ? (quizData.comprehensive || quizData.all || quizData.part1)
                    : (partsList && partsList[mappedPart]);
                if (partQuestions && partQuestions.length) storyLaunchPart = mappedPart;
            }
        }
        
        if (roomCodeFromUrl) {
            myRoomCode = roomCodeFromUrl;
            myRole = roleFromUrl || 'player2';
            isChallengeMode = true;
            localStorage.setItem('activeRoomCode', myRoomCode);
            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));
        }
        
        const currentUser = (localStorage.getItem('loggedInUser') || 'Unknown').trim();
        const sndCorrect = new Audio('sounds/click.mp3'); sndCorrect.preload = 'auto'; sndCorrect.load();
        const sndWrong = new Audio('sounds/scare.mp3'); sndWrong.preload = 'auto'; sndWrong.load();
        const sndTick = new Audio('sounds/click.mp3'); sndTick.preload = 'auto'; sndTick.load();
        
        function playSound(sound) {
            if (!sound) return;
            if (window.ptSound && window.ptSound.isMuted()) return;
            sound.currentTime = 0; sound.play().catch(e => {});
        }

        if (localStorage.getItem('theme') === 'light') { document.body.classList.add('light-mode'); }
        setupStars();
        applyLangOnLoad();
        injectHelperStyles();

        if (!document.querySelector('link[rel="manifest"]')) {
          const l = document.createElement('link');
          l.rel = 'manifest'; l.href = 'manifest.json'; document.head.appendChild(l);
        }

        const PROGRESS_KEY = `quiz_progress_${quizKey}`;

        function saveProgress() {
          if (current >= currentQuestions.length) return clearProgress();
          const prog = {
            current, score,
            questionsHash: currentQuestions.map(q => (q.q_ar || q.q_en || '').substring(0, 20)).join('|').substring(0, 200),
            questions: currentQuestions,
            savedAt: Date.now(),
            currentSaveKey
          };
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));          
          if (currentUser !== 'Unknown' && window.db) {
              window.set(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`), prog).catch(() => {});
          }
        }

        function loadProgress() {
          try {
            const raw = localStorage.getItem(PROGRESS_KEY);
            if (!raw) return null;
            const p = JSON.parse(raw);
            if (Date.now() - p.savedAt > 24 * 3600 * 1000) { clearProgress(); return null; }
            const savedKey = typeof p.currentSaveKey === 'string' ? p.currentSaveKey : String(quizKey);
            const baseKey = String(quizKey).toLowerCase();
            const normalizedSavedKey = savedKey.toLowerCase();
            if (normalizedSavedKey !== baseKey && !normalizedSavedKey.startsWith(`${baseKey}_`)) return null;
            return p;
          } catch { return null; }
        }

        function clearProgress() { 
            localStorage.removeItem(PROGRESS_KEY); 
            if (currentUser !== 'Unknown' && window.db) {
                window.remove(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`)).catch(() => {});
            }
        }

        document.addEventListener('keydown', (e) => {
          const playScreen = document.getElementById('playScreen');
          if (!playScreen || playScreen.style.display !== 'block') return;
          if (isPaused) return;
          if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
          
          if (['1','2','3','4'].includes(e.key)) {
            const opts = document.querySelectorAll('.option:not(.disabled)');
            const idx = parseInt(e.key) - 1;
            if (opts[idx]) { e.preventDefault(); opts[idx].click(); }
          }
          if (e.key === 'Enter' || e.key === ' ') {
            const nextBtn = document.getElementById('next');
            if (nextBtn && nextBtn.style.display === 'inline-block') { e.preventDefault(); nextBtn.click(); }
          }
          if (e.key === 'Escape') window.location.href = 'index.html';
          if (e.key === 'm' || e.key === 'M') {
            const panel = document.getElementById('quizHelperPanel');
            if (panel) window.toggleHelperPanel?.();
          }
        });

        let voiceRecognition = null;
        let isListening = false;

        window.startVoiceRecognition = function() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                dlg.alert(currentLang === 'en' ? "Your browser doesn't support voice recognition! Try Google Chrome." : "متصفحك لا يدعم التعرف على الصوت! جرب Google Chrome.");
                return;
            }
            if (isListening) { voiceRecognition.stop(); return; }

            voiceRecognition = new SpeechRecognition();
            voiceRecognition.lang = currentLang === 'ar' ? 'ar-EG' : 'en-US';
            voiceRecognition.interimResults = false;
            voiceRecognition.maxAlternatives = 1;

            voiceRecognition.onstart = function() {
                isListening = true;
                const btn = document.getElementById('voiceBtn');
                if(btn) { 
                    btn.innerText = currentLang === 'en' ? 'Listening...' : 'جاري الاستماع...'; 
                    btn.classList.add('listening'); 
                }
            };

            voiceRecognition.onresult = function(event) {
                const speechResult = event.results[0][0].transcript.toLowerCase().trim();
                console.log("Player said: ", speechResult);
                
                if (typeof currentQuestions === 'undefined' || !currentQuestions[current]) return;
                
                const q = currentQuestions[current];
                let opts = currentLang === 'ar' ? q.options_ar : q.options_en;
                if (!opts) opts = q.options_en || q.options_ar;

                let matched = false;
                opts.forEach((opt, index) => {
                    const optText = opt.toLowerCase().trim();
                    if (optText.includes(speechResult) || speechResult.includes(optText)) {
                        const optionEl = Array.from(document.querySelectorAll('.option')).find(el => el.innerText.toLowerCase().trim() === optText);
                        if (optionEl && !optionEl.classList.contains('disabled')) {
                            checkAnswer(index === q.answer, optionEl);
                            matched = true;
                        }
                    }
                });

                if (!matched) showToastMessage(currentLang === 'en' ? 'Didn\'t catch that, try again!' : 'مفهمتش إجابتك، حاول تاني!');
            };

            voiceRecognition.onend = function() {
                isListening = false;
                const btn = document.getElementById('voiceBtn');
                if(btn) { 
                    btn.innerText = currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث'; 
                    btn.classList.remove('listening'); 
                }
            };

            voiceRecognition.onerror = function(event) {
                console.warn("Voice Error:", event.error);
                showToastMessage(currentLang === 'en' ? 'Mic issue. Please allow microphone access.' : 'حصلت مشكلة في المايك، تأكد من السماح للموقع.');
            };

            voiceRecognition.start();
        };

        function stopMedia() {
            if (voiceRecognition) { try { voiceRecognition.stop(); } catch(e){} }
        }

        function loadInventory(force = false) {
            if (!force && inventoryLoadPromise) return inventoryLoadPromise;
            if (currentUser === 'Unknown' || !window.db) {
                inventoryLoaded = true;
                return Promise.resolve({});
            }
            
            const btn = document.getElementById('quizHelperBtn');
            const bubble = document.getElementById('helperCountBubble');
            if (btn) btn.classList.add('loading');
            if (bubble) bubble.innerText = '...';
            renderHelperItems(); 
            
            inventoryLoadPromise = window.get(window.ref(window.db, 'users_data/' + currentUser + '/inventory'))
                .then(snap => {
                    userInventory = snap.exists() ? (snap.val() || {}) : {};
                    inventoryLoaded = true;
                    if (btn) btn.classList.remove('loading');
                    renderHelperItems();
                    return userInventory;
                })
                .catch(e => {
                    console.warn('inventory load failed', e);
                    inventoryLoaded = true;
                    if (btn) btn.classList.remove('loading');
                    return {};
                });
            return inventoryLoadPromise;
        }

        if (window.db && currentUser !== 'Unknown') {
            loadInventory();
        }

        function applyLangOnLoad() {
            document.body.dir = currentLang === 'en' ? 'ltr' : 'rtl';
            const langBtn = document.getElementById('langBtn');
            if (langBtn) langBtn.innerText = currentLang === 'ar' ? 'EN' : 'AR';
            document.querySelectorAll('[data-ar]').forEach(el => {
                if(el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    el.placeholder = currentLang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
                } else {
                    el.innerText = currentLang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
                }
            });

            const voiceBtn = document.getElementById('voiceBtn');
            if (voiceBtn && !isListening) {
                voiceBtn.innerText = currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث';
            }
        }

        window.toggleLanguage = function() {
            currentLang = currentLang === 'ar' ? 'en' : 'ar';
            localStorage.setItem('lang', currentLang);
            applyLangOnLoad();
            const playScreen = document.getElementById('playScreen');
            if (playScreen && playScreen.style.display === 'block' && currentQuestions.length > 0) {
                loadQuestion(); 
            }
        }

        window.toggleTheme = function() {
            const body = document.body; 
            body.classList.toggle('light-mode');
            localStorage.setItem('theme', body.classList.contains('light-mode') ? 'light' : 'dark');
        }

        function setupHelperUI() {
            if (document.getElementById('quizHelperBtn')) return;
            const playScreen = document.getElementById('playScreen') || document.body;
            
            const btn = document.createElement('button');
            btn.id = 'quizHelperBtn';
            const initialBubble = inventoryLoaded ? Object.keys(userInventory).filter(k => userInventory[k] > 0).length : '...';
            btn.innerHTML = `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0V21H6.2z"/><path d="M9.2 9.4V6.8a2.8 2.8 0 0 1 5.6 0v2.6"/><path d="M6.2 13.6h11.6"/></svg><span class="count-bubble" id="helperCountBubble">${initialBubble}</span>`;
            if (!inventoryLoaded) btn.classList.add('loading');
            btn.title = currentLang === 'en' ? 'Assistants' : 'المساعدات';
            btn.onclick = toggleHelperPanel;
            playScreen.appendChild(btn);
            
            const panel = document.createElement('div');
            panel.id = 'quizHelperPanel';
            panel.innerHTML = `<h3><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0V21H6.2z"/><path d="M9.2 9.4V6.8a2.8 2.8 0 0 1 5.6 0v2.6"/><path d="M6.2 13.6h11.6"/></svg> ${currentLang === 'en' ? 'Your Assistants' : 'مساعداتك'}</h3><div id="helperItemsList"></div><button class="helper-close" onclick="toggleHelperPanel()">${currentLang === 'en' ? 'Close' : 'إغلاق'}</button>`;
            playScreen.appendChild(panel);
            
            const indicator = document.createElement('div');
            indicator.id = 'boostIndicator';
            indicator.className = 'boost-indicator';
            document.body.appendChild(indicator);

            if (!document.getElementById('voice-controls')) {
                const vcHtml = `
                    <div id="voice-controls">
                        <button id="voiceBtn" class="vc-btn voice" onclick="window.startVoiceRecognition()"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="9" y="2.8" width="6" height="10.4" rx="3"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0"/><path d="M12 18v3.2"/><path d="M8.8 21.2h6.4"/></svg> ${currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث'}</button>
                    </div>
                `;
                document.getElementById('playScreen').insertAdjacentHTML('beforeend', vcHtml);
            }
        }
        
        window.toggleHelperPanel = function() {
            const panel = document.getElementById('quizHelperPanel');
            if (!panel) return;
            panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
            if (panel.style.display === 'block') {
                if (!inventoryLoaded) {
                    loadInventory(true);
                }
                renderHelperItems();
            }
        };
        
        function renderHelperItems() {
            const list = document.getElementById('helperItemsList');
            const bubble = document.getElementById('helperCountBubble');
            if (!list) return;
            
            if (!inventoryLoaded) {
                if (bubble) bubble.innerText = '...';
                list.innerHTML = `<div class="helper-loading"><div class="helper-spinner"></div><div>${currentLang === 'en' ? 'Loading inventory...' : 'جاري تحميل المخزون...'}</div></div>`;
                return;
            }
            
            /* every owned id, not only the ones itemMeta happens to know: an
               owned shield or box used to be invisible here */
            const usable = Object.keys(userInventory || {}).filter(id => (Number(userInventory[id]) || 0) > 0);
            if (bubble) bubble.innerText = usable.length;
            
            if (usable.length === 0) {
                list.innerHTML = `<div class="helper-empty">${currentLang === 'en' ? 'No assistants available.<br>Buy some from the <a href="shop.html">Shop</a>!' : 'مفيش مساعدات متاحة.<br>اشتري من <a href="shop.html">المتجر</a>!'}</div>`;
                return;
            }
            
            list.innerHTML = '';
            usable.forEach(itemId => {
                const meta = itemMeta[itemId] || { icon: '', name: String(itemId).replace(/_/g, ' ') };
                const count = userInventory[itemId];
                const isBoost = boostItems.includes(itemId);
                const isActive = isBoost && activeBoosts[itemId];
                const usableHere = usableInQuizItems.includes(itemId);
                const isBlockedAfterAnswer = !usableHere || (answered && timeQuestionItems.includes(itemId));
                
                const btn = document.createElement('button');
                btn.className = 'helper-item' + (isActive ? ' active-boost' : '');
                btn.disabled = isBlockedAfterAnswer;
                if (!usableHere) btn.title = currentLang === 'en' ? 'Not used during a quiz' : 'مش بتتستخدم جوه الكويز';
                btn.innerHTML = `<span class="h-left">${meta.icon} ${meta.name}${isActive ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg>' : ''}</span><span class="h-right">x${count}</span>`;
                btn.onclick = () => useItem(itemId);
                list.appendChild(btn);
            });
        }
        
        async function consumeItem(itemId) {
            if ((userInventory[itemId] || 0) <= 0) return false;
            userInventory[itemId]--;
            const updates = {};
            updates[`users_data/${currentUser}/inventory/${itemId}`] = userInventory[itemId] > 0 ? userInventory[itemId] : null;
            try {
                await window.update(window.ref(window.db), updates);
            } catch(e) { console.warn('inventory update failed', e); }
            renderHelperItems();
            return true;
        }
        
        function freezeTimer(seconds) {
            if (isFrozen) { showToastMessage('العداد متجمد بالفعل!'); return; }
            isFrozen = true;
            clearInterval(timerInterval);
            timerInterval = null;
            const timerEl = document.getElementById('timer');
            let remaining = seconds;
            timerEl.innerText = `${remaining}s`;
            timerEl.style.color = '#00bcd4';
            playSound(sndTick);
            currentFreezeTick = setInterval(() => {
                remaining--;
                if (remaining > 0) {
                    timerEl.innerText = `${remaining}s`;
                } else {
                    clearInterval(currentFreezeTick);
                    currentFreezeTick = null;
                    isFrozen = false;
                    setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
                    timerEl.style.color = '';
                    if (!answered && timeLeft > 0 && !isPaused && !timerStoppedByItem) timerInterval = setInterval(updateTimer, 1000);
                }
            }, 1000);
        }
        
        function addTime(seconds) {
            timeLeft += seconds;
            setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
            showToastMessage(`+${seconds} ثانية!`);
        }
        
        function stopTimer() {
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            timerStoppedByItem = true;
            clearInterval(timerInterval);
            setTimerFace('متوقف');
            showToastMessage('العداد اتوقف للسؤال ده!');
        }

        /* pause: the clock stops where it is, so resuming never costs the player
           time. quiz-play.js draws the paused screen and calls these. */
        function setQuizPaused(on) {
            on = !!on;
            if (isPaused === on) return isPaused;
            isPaused = on;
            if (on) {
                clearInterval(timerInterval);
                timerInterval = null;
            } else if (!answered && !isFrozen && !timerStoppedByItem && timeLeft > 0) {
                clearInterval(timerInterval);
                timerInterval = setInterval(updateTimer, 1000);
            }
            try { document.dispatchEvent(new CustomEvent('pt-quiz-pause', { detail: { paused: isPaused } })); } catch (e) {}
            return isPaused;
        }
        window.ptQuizPause = {
            set: setQuizPaused,
            toggle: function () { return setQuizPaused(!isPaused); },
            isPaused: function () { return isPaused; }
        };
        
        function useFifty() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            const allOpts = Array.from(document.querySelectorAll('.option'));
            const wrongOpts = allOpts.filter(o => o.innerText !== correctText && !o.classList.contains('disabled'));
            wrongOpts.sort(() => Math.random() - 0.5);
            wrongOpts.slice(0, 2).forEach(o => { o.classList.add('disabled'); o.style.opacity = '0.25'; });
            showToastMessage('اتحذفت إجابتين غلط!');
        }
        
        function skipQuestion() {
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            clearInterval(timerInterval);
            answered = true;
            showToastMessage('تم تخطي السؤال');
            setTimeout(() => { current++; if (current < currentQuestions.length) loadQuestion(); else showFinal(); }, 800);
        }
        
        function useHintHalf() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            const half = correctText.substring(0, Math.ceil(correctText.length / 2));
            showToastMessage(`الإجابة بتبدأ بـ "${half}..."`);
        }
        
        function useReveal() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            document.querySelectorAll('.option').forEach(o => {
                if (o.innerText === correctText) {
                    o.style.border = '3px solid #4caf50';
                    o.style.boxShadow = '0 0 15px #4caf50';
                }
            });
            showToastMessage('الإجابة الصحيحة اتوضحت!');
        }
        
        function activateSecondChance() {
            if ((userInventory['second_chance'] || 0) <= 0) {
                showToastMessage('مفيش عندك فرص تانية!');
                return;
            }
            if (secondChanceActive) { showToastMessage('مفعلة بالفعل!'); return; }
            secondChanceActive = true;
            showToastMessage('لو غلطت في السؤال ده، عندك فرصة تانية!');
        }
        
        function activateDoubleXP() { activeBoosts.double_xp = true; showToastMessage('XP هيتضاعف في الكويز ده!'); updateBoostIndicator(); }
        function activateDoubleCoins() { activeBoosts.double_coins = true; showToastMessage('الكوينز هتتضاعف!'); updateBoostIndicator(); }
        function activateDoubleLB() { activeBoosts.double_lb = true; showToastMessage('نقاط الليدربورد هتتضاعف!'); updateBoostIndicator(); }
        function activateGhostMode() { activeBoosts.ghost_mode = true; showToastMessage('وضع الشبح: اسمك مش هيظهر في الليدربورد!'); updateBoostIndicator(); }
        
        function updateBoostIndicator() {
            const indicator = document.getElementById('boostIndicator');
            if (!indicator) return;
            const actives = [];
            if (activeBoosts.double_xp) actives.push('x2');
            if (activeBoosts.double_coins) actives.push('x2');
            if (activeBoosts.double_lb) actives.push('x2');
            if (activeBoosts.ghost_mode) actives.push('');
            if (actives.length > 0) { indicator.innerText = actives.join(' | '); indicator.style.display = 'block'; }
            else indicator.style.display = 'none';
        }
        
        window.useItem = async function(itemId) {
            if (!inventoryLoaded) {
                showToastMessage(currentLang === 'en' ? 'Loading inventory...' : 'جاري تحميل المخزون...');
                await loadInventory();
            }
            
            if (answered && timeQuestionItems.includes(itemId)) {
                showToastMessage('مينفعش تستخدم الأداة دي بعد ما جاوبت!');
                return;
            }
            if (isChallengeMode && ['double_xp','double_coins','double_lb'].includes(itemId)) {
                showToastMessage('مضاعفات المكافآت مش بتشتغل في التحدي!');
                return;
            }
            if ((userInventory[itemId] || 0) <= 0) {
                showToastMessage('مفيش عندك من الأداة دي!');
                return;
            }
            
            if (itemId === 'second_chance') {
                activateSecondChance();
                window.toggleHelperPanel();
                return;
            }
            
            /* no handler for this id: say so instead of taking the item for nothing */
            if (!usableInQuizItems.includes(itemId)) {
                showToastMessage(currentLang === 'en' ? 'This item is not used during a quiz.' : 'الأداة دي مش بتتستخدم جوه الكويز.');
                return;
            }
            const consumed = await consumeItem(itemId);
            if (!consumed) return;
            
            switch(itemId) {
                case 'freeze10': freezeTimer(10); break;
                case 'freeze20': freezeTimer(20); break;
                case 'add10': addTime(10); break;
                case 'add30': addTime(30); break;
                case 'stop_timer': stopTimer(); break;
                case 'fifty': useFifty(); break;
                case 'skip': skipQuestion(); break;
                case 'hint_half': useHintHalf(); break;
                case 'reveal': useReveal(); break;
                case 'double_xp': activateDoubleXP(); break;
                case 'double_coins': activateDoubleCoins(); break;
                case 'double_lb': activateDoubleLB(); break;
                case 'ghost_mode': activateGhostMode(); break;
            }
            
            const panel = document.getElementById('quizHelperPanel');
            if (panel) panel.style.display = 'none';
        };
        
        if (isChallengeMode && myRoomCode) {
            let challengeStarted = false;
            const roomListener = window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), (snapshot) => {
                if (challengeStarted) return;
                const roomData = snapshot.val();
                if (!roomData) {
                    // a stored room that no longer exists must never kick the visitor off the page:
                    // drop the stale key and stay, so a challenge link in the URL can take over
                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                    return;
                }
                if (roomData.status === 'playing') {
                    challengeStarted = true;
                    setTimeout(() => window.startGame('challenge'), 300);
                }
            });
        }

        window.openChallengeModal = function() { 
            const modal = document.getElementById('challengeModal');
            if (modal) {
                modal.style.display = 'flex'; 
                document.getElementById('roomOptions').style.display = 'block'; 
                document.getElementById('waitingRoom').style.display = 'none'; 
            }
        }
        
        window.closeChallengeModal = function() { 
            const modal = document.getElementById('challengeModal');
            if (modal) modal.style.display = 'none'; 
            if (myRoomCode && myRole === 'player1') { 
                window.remove(window.ref(window.db, 'rooms/' + myRoomCode)); 
                localStorage.removeItem('activeRoomCode');
                myRoomCode = null; 
            } 
        }

        window.createRoom = function() { 
            const code = Math.random().toString(36).substring(2, 8).toUpperCase(); 
            myRoomCode = code; myRole = 'player1'; isChallengeMode = true; 
            localStorage.setItem('activeRoomCode', myRoomCode);
            
            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            document.getElementById('displayRoomCode').innerText = code; 
            document.getElementById('roomOptions').style.display = 'none'; 
            document.getElementById('waitingRoom').style.display = 'block'; 
            if (window.nfInviteRow) window.nfInviteRow();
            window.set(window.ref(window.db, 'rooms/' + code), { player1_score: null, player2_score: null, status: 'waiting', quizType: currentSaveKey, created_at: Date.now(), player1_name: currentUser }).then(() => { 
                window.onValue(window.ref(window.db, 'rooms/' + code), (snapshot) => { 
                    const data = snapshot.val(); 
                    if (data && data.status === 'playing' && myRole === 'player1' && !document.getElementById('playScreen').classList.contains('active-play')) { 
                        document.getElementById('challengeModal').style.display = 'none'; window.startGame('challenge'); 
                    } 
                }); 
            }); 
        }
        
        // ---- 1v1 room helpers (challenge link -> live room) ----
        window.nfNewRoomCode = function () {
            return Math.random().toString(36).substring(2, 8).toUpperCase();
        };

        function nfQuestionText(q) {
            if (!q) return '';
            return q.q || q.q_ar || q.q_en || q.question || q.text || q.title || '';
        }

        window.nfRegisterRoom = function (code) {
            myRoomCode = code; myRole = 'player1'; isChallengeMode = true;
            try { localStorage.setItem('activeRoomCode', code); } catch (e) {}
            // capture the same set startGame('challenge') will play, in this exact order
            let duelSet = null;
            try {
                if (typeof quizData !== 'undefined' && quizData) {
                    if (quizData.comprehensive && quizData.comprehensive.length) duelSet = quizData.comprehensive;
                    else if (quizData.all && quizData.all.length) duelSet = quizData.all;
                    else if (quizData.part1 && quizData.part1.length) duelSet = quizData.part1;
                }
            } catch (e) {}
            if (!duelSet) duelSet = currentQuestions || [];
            const order = duelSet.map(nfQuestionText);
            const written = window.set(window.ref(window.db, 'rooms/' + code), {
                player1_score: null, player2_score: null,
                status: 'waiting', quizType: currentSaveKey, created_at: Date.now(),
                player1_name: currentUser || 'Player', questions: order
            });
            // the host is sitting on the result screen: when the friend joins, the duel starts here too
            try {
                window.onValue(window.ref(window.db, 'rooms/' + code), snap => {
                    const d = snap.val();
                    const ps = document.getElementById('playScreen');
                    if (d && d.status === 'playing' && myRole === 'player1' && ps && !ps.classList.contains('active-play')) {
                        window.__nfPendingOrder = d.questions || null;
                        const modal = document.getElementById('challengeModal');
                        if (modal) modal.style.display = 'none';
                        if (window.nfDuelClose) window.nfDuelClose();
                        window.startGame('challenge');
                    }
                });
            } catch (e) {}
            try { if (window.nfDuelLobby) window.nfDuelLobby(code, ''); } catch (e) {}
            return written;
        };

        function nfApplyQuestionOrder(order) {
            try {
                if (!Array.isArray(order) || !order.length || !currentQuestions || !currentQuestions.length) return;
                const pool = {};
                currentQuestions.forEach(q => { const k = nfQuestionText(q); if (k) pool[k] = q; });
                // the room may hold a smaller set than this page's pool: match against the full set too
                try {
                    if (typeof quizData !== 'undefined' && quizData) {
                        ['comprehensive', 'all', 'part1', 'part2', 'part3'].forEach(function (key) {
                            (quizData[key] || []).forEach(function (q) { const k = nfQuestionText(q); if (k && !pool[k]) pool[k] = q; });
                        });
                    }
                } catch (e) {}
                const out = order.map(t => pool[t]).filter(Boolean);
                if (!out.length) return;
                if (out.length === order.length) { currentQuestions = out; return; }
                // partial match: play the shared questions first, in the shared order
                const rest = (currentQuestions || []).filter(q => out.indexOf(q) === -1);
                currentQuestions = out.concat(rest);
            } catch (e) {}
        }

        window.nfShowOpponentStrip = function () {
            try {
                const ps = document.getElementById('playScreen');
                if (!ps || !myRoomCode) return;
                let el = document.getElementById('nfOpponentStrip');
                const lang = localStorage.getItem('lang') || 'ar';
                if (!el) {
                    el = document.createElement('div');
                    el.id = 'nfOpponentStrip';
                    el.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,61,94,0.45);background:rgba(255,61,94,0.10);color:#fff;font-size:13px;font-weight:700;font-family:Cairo,sans-serif;';
                    const timer = document.getElementById('timer');
                    if (timer && timer.parentNode) timer.parentNode.insertBefore(el, timer.nextSibling);
                    else ps.insertBefore(el, ps.firstChild);
                }
                const label = lang === 'en' ? 'Opponent' : 'الخصم';
                el.textContent = label + ': —';
                window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), snap => {
                    const d = snap.val(); if (!d) return;
                    const op = myRole === 'player1' ? d.player2_score : d.player1_score;
                    el.textContent = label + ': ' + (typeof op === 'number' ? op : '—');
                });
            } catch (e) {}
        };

        window.nfInviteRow = function () {
            try {
                const wr = document.getElementById('waitingRoom');
                if (!wr || document.getElementById('nfInviteRow')) return;
                const lang = localStorage.getItem('lang') || 'ar';
                const row = document.createElement('div');
                row.id = 'nfInviteRow';
                row.style.cssText = 'display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;justify-content:center;width:100%;';
                const btn = 'flex:1 1 160px;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,0.18);font-family:Cairo,sans-serif;font-size:14px;font-weight:700;cursor:pointer;';
                row.innerHTML = '<button id="nfInviteCopy" style="' + btn + 'background:#7C3AED;color:#fff;">' + (lang === 'en' ? 'Copy challenge link' : 'انسخ لينك التحدي') + '</button>'
                              + '<button id="nfInviteWa" style="' + btn + 'background:#1FA855;color:#fff;">' + (lang === 'en' ? 'Send on WhatsApp' : 'ابعته واتساب') + '</button>';
                wr.appendChild(row);
                const build = function () {
                    const u = new URL(location.href); u.search = ''; u.hash = '';
                    if (myRoomCode) u.searchParams.set('room', myRoomCode);
                    u.searchParams.set('ch', currentUser || '');
                    return u.toString();
                };
                document.getElementById('nfInviteCopy').onclick = function () {
                    const url = build();
                    try { navigator.clipboard.writeText(url); } catch (e) {}
                    try { showToastMessage(lang === 'en' ? 'Link copied' : 'اللينك اتكوبى'); } catch (e) { dlg.prompt('Link', url); }
                };
                document.getElementById('nfInviteWa').onclick = function () {
                    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(build()), '_blank');
                };
            } catch (e) {}
        };

        // ---- 1v1 duel: VS screen + tug-of-war HUD ----
        function nfDuelLang() { return (localStorage.getItem('lang') || 'ar') === 'en'; }
        function nfDuelV(ar, en) { return nfDuelLang() ? en : ar; }

        function nfDuelCard(side, name, level) {
            const initial = (name || '?').trim().charAt(0).toUpperCase();
            return '<div class="nf-duel-card nf-duel-' + side + '">'
                + '<div class="nf-duel-frame"><span class="nf-duel-avatar">' + initial + '</span></div>'
                + '<div class="nf-duel-name">' + (name || '—') + '</div>'
                + '<div class="nf-duel-level">' + (level ? (nfDuelV('مستوى ', 'Level ') + level) : '') + '</div>'
                + '</div>';
        }

        async function nfLevelOf(name) {
            try {
                if (!window.db || !name || name === 'Unknown') return 0;
                const snap = await window.get(window.ref(window.db, 'users_data/' + name + '/xp'));
                return Math.floor(Number(snap.val() || 0) / 1000) + 1;
            } catch (e) { return 0; }
        }

        window.nfDuelLobby = async function (code, opponentName) {
            try {
                const old = document.getElementById('nfDuelOverlay');
                if (old) old.remove();
                const me = currentUser || 'Player';
                const opp = opponentName || '';
                const [myLevel, oppLevel] = await Promise.all([nfLevelOf(me), nfLevelOf(opp)]);
                const el = document.createElement('div');
                el.id = 'nfDuelOverlay';
                el.className = 'nf-duel-overlay';
                el.innerHTML = '<div class="nf-duel-box">'
                    + '<div class="nf-duel-row">'
                    + nfDuelCard('opp', opp || nfDuelV('في انتظار الخصم', 'Waiting for opponent'), oppLevel)
                    + '<div class="nf-duel-vs"><span>VS</span></div>'
                    + nfDuelCard('me', me, myLevel)
                    + '</div>'
                    + '<div class="nf-duel-code">' + nfDuelV('كود الغرفة: ', 'Room code: ') + '<strong>' + (code || '') + '</strong></div>'
                    + '<div class="nf-duel-actions">'
                    + '<button type="button" class="nf-duel-btn nf-duel-copy">' + nfDuelV('انسخ لينك التحدي', 'Copy challenge link') + '</button>'
                    + '<button type="button" class="nf-duel-btn nf-duel-wa">' + nfDuelV('ابعته واتساب', 'Send on WhatsApp') + '</button>'
                    + '</div></div>';
                document.body.appendChild(el);
                const url = function () {
                    const u = new URL(location.href); u.search = ''; u.hash = '';
                    if (code) u.searchParams.set('room', code);
                    u.searchParams.set('ch', me);
                    return u.toString();
                };
                el.querySelector('.nf-duel-copy').onclick = function () {
                    const link = url();
                    try { navigator.clipboard.writeText(link); } catch (e) {}
                    try { showToastMessage(nfDuelV('اللينك اتكوبى', 'Link copied')); } catch (e) { dlg.prompt('Link', link); }
                };
                el.querySelector('.nf-duel-wa').onclick = function () {
                    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(url()), '_blank');
                };
                return el;
            } catch (e) { return null; }
        };

        window.nfDuelClose = function () {
            const el = document.getElementById('nfDuelOverlay');
            if (!el) return;
            el.classList.add('nf-duel-out');
            setTimeout(function () { if (el.parentNode) el.remove(); }, 260);
        };

        // tug-of-war strip: cheap transform/opacity only, paused while the tab is hidden
        window.nfShowOpponentStrip = function () {
            try {
                const ps = document.getElementById('playScreen');
                if (!ps || !myRoomCode) return;
                const old = document.getElementById('nfOpponentStrip');
                if (old) old.remove();
                const el = document.createElement('div');
                el.id = 'nfOpponentStrip';
                el.className = 'nf-tug';
                el.innerHTML = '<div class="nf-tug-labels"><span class="nf-tug-me">0</span><span class="nf-tug-vs">' + nfDuelV('شد الحبل', 'Tug of war') + '</span><span class="nf-tug-opp">0</span></div>'
                    + '<div class="nf-tug-track"><div class="nf-tug-fill"></div></div>';
                const timer = document.getElementById('timer');
                if (timer && timer.parentNode) timer.parentNode.insertBefore(el, timer.nextSibling);
                else ps.insertBefore(el, ps.firstChild);

                const render = function (data) {
                    if (!data) return;
                    const mine = myRole === 'player1' ? data.player1_score : data.player2_score;
                    const theirs = myRole === 'player1' ? data.player2_score : data.player1_score;
                    const a = typeof mine === 'number' ? mine : 0;
                    const b = typeof theirs === 'number' ? theirs : 0;
                    const total = a + b;
                    const pct = total > 0 ? Math.round((a / total) * 100) : 50;
                    el.querySelector('.nf-tug-me').textContent = a;
                    el.querySelector('.nf-tug-opp').textContent = b;
                    el.querySelector('.nf-tug-fill').style.transform = 'scaleX(' + (pct / 100) + ')';
                };
                if (myRoomCode) window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), snap => render(snap.val()));
            } catch (e) {}
        };

        window.joinRoom = function() { 
            const code = document.getElementById('roomCodeInput').value.trim().toUpperCase(); 
            if (!code) { dlg.alert(currentLang === 'en' ? "Enter room code first!" : "اكتب كود الغرفة الأول!"); return; } 
            myRole = 'player2'; myRoomCode = code; isChallengeMode = true; 
            localStorage.setItem('activeRoomCode', myRoomCode);

            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            window.get(window.ref(window.db, 'rooms/' + code)).then((snapshot) => { 
                if (snapshot.exists()) { 
                    const data = snapshot.val(); 
                    if (data.status === 'waiting') { 
                        try { window.__nfPendingOrder = data.questions || null; } catch (e) {}
                        window.update(window.ref(window.db, 'rooms/' + code), { status: 'playing', player2_name: currentUser }).then(() => { document.getElementById('challengeModal').style.display = 'none'; if (window.nfDuelClose) window.nfDuelClose(); window.startGame('challenge'); }); 
                    } else { dlg.alert(currentLang === 'en' ? "Room is full or game started." : "هذه الغرفة ممتلئة أو اللعبة بدأت بالفعل."); } 
                } else { dlg.alert(currentLang === 'en' ? "Invalid room code." : "كود الغرفة غير صحيح."); } 
            }); 
        }

        window.startRandomMatch = async function() {
            isChallengeMode = true;
            const roomsSnap = await window.get(window.ref(window.db, 'rooms'));
            if (roomsSnap.exists()) {
                const rooms = roomsSnap.val(); let foundRoom = null;
                for (let code in rooms) { if (rooms[code].status === 'waiting' && (rooms[code].quizType === currentSaveKey || rooms[code].quizType === quizKey)) { foundRoom = code; break; } }
                if (foundRoom) {
                    myRoomCode = foundRoom; myRole = 'player2';
                    localStorage.setItem('activeRoomCode', myRoomCode);
                    
                    import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

                    await window.update(window.ref(window.db, 'rooms/' + myRoomCode), { status: 'playing', player2_name: currentUser });
                    window.startGame('challenge');
                } else { createRandomRoom(); }
            } else { createRandomRoom(); }
        }

        async function createRandomRoom() {
            const code = Math.random().toString(36).substring(2, 8).toUpperCase(); 
            myRoomCode = code; myRole = 'player1';
            localStorage.setItem('activeRoomCode', myRoomCode);

            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            await window.set(window.ref(window.db, 'rooms/' + code), { player1_score: null, player2_score: null, status: 'waiting', quizType: currentSaveKey, created_at: Date.now(), player1_name: currentUser });
            document.getElementById('challengeModal').style.display = 'flex'; document.getElementById('roomOptions').style.display = 'none'; document.getElementById('waitingRoom').style.display = 'block';
            document.getElementById('displayRoomCode').innerText = code;
            document.getElementById('waitingStatus').innerText = currentLang === 'en' ? "Waiting for a random player..." : "في انتظار لاعب عشوائي...";
            window.onValue(window.ref(window.db, 'rooms/' + code), (snapshot) => { 
                const data = snapshot.val(); 
                if (data && data.status === 'playing' && myRole === 'player1' && !document.getElementById('playScreen').classList.contains('active-play')) { 
                    document.getElementById('challengeModal').style.display = 'none'; window.startGame('challenge'); 
                } 
            }); 
        }

        /* ── "استعد / Get ready" 3-2-1 before the first question ──
           Used when the player arrives from a story stage. The first question is only loaded
           once the countdown ends, so nothing is skipped and its timer starts after the countdown. */
        function injectReadyStyles() {
            if (document.getElementById('nfReadyStyles')) return;
            const st = document.createElement('style');
            st.id = 'nfReadyStyles';
            st.textContent = `
              @keyframes nfReadyPop { 0%{opacity:0;transform:scale(.5)} 55%{opacity:1;transform:scale(1.1)} 100%{opacity:1;transform:scale(1)} }
              @keyframes nfReadyFill { from{transform:scaleX(0)} to{transform:scaleX(1)} }
              .nf-ready { position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:24px; text-align:center; background: radial-gradient(circle at 50% 40%, #4a0000 0%, #12000a 55%, #000000 100%); font-family:Cairo,sans-serif; }
              .nf-ready-label { color:#ff0000; font-weight:900; font-size:13px; }
              .nf-ready-label.latin { letter-spacing:3px; }
              .nf-ready-num { font-size:clamp(64px,18vw,120px); font-weight:900; line-height:1; color:#ffd700; text-shadow:0 0 40px rgba(239,68,68,.95); }
              .nf-ready-num.pop { animation: nfReadyPop .45s cubic-bezier(.23,1,.32,1) both; }
              .nf-ready-num.go { font-size:clamp(32px,9vw,54px); color:#fff; text-shadow:0 0 26px rgba(255,215,0,.9); }
              .nf-ready-sub { color:rgba(255,255,255,.72); font-weight:700; font-size:14px; }
              .nf-ready-bar { width:min(220px,60vw); height:5px; border-radius:99px; background:rgba(255,255,255,.16); overflow:hidden; }
              .nf-ready-bar i { display:block; width:100%; height:100%; border-radius:99px; background:linear-gradient(90deg,#ff0000,#ffd700); transform-origin:0 50%; animation:nfReadyFill 3s linear forwards; }
              .nf-ready[dir="rtl"] .nf-ready-bar i { transform-origin:100% 50%; }
            `;
            document.head.appendChild(st);
        }

        function showReadyCountdown(done) {
            injectReadyStyles();
            const previous = document.getElementById('nfReadyOverlay');
            if (previous) previous.remove();
            const isEn = (localStorage.getItem('lang') || currentLang || 'ar') === 'en';
            const overlay = document.createElement('div');
            overlay.id = 'nfReadyOverlay';
            overlay.className = 'nf-ready';
            overlay.dir = isEn ? 'ltr' : 'rtl';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-live', 'assertive');
            const label = document.createElement('div');
            label.className = isEn ? 'nf-ready-label latin' : 'nf-ready-label';
            label.textContent = isEn ? 'GET READY' : 'استعد';
            const num = document.createElement('div');
            num.className = 'nf-ready-num';
            const sub = document.createElement('div');
            sub.className = 'nf-ready-sub';
            sub.textContent = isEn ? 'استعد' : 'Get ready';
            const bar = document.createElement('div');
            bar.className = 'nf-ready-bar';
            bar.appendChild(document.createElement('i'));
            overlay.append(label, num, sub, bar);
            const bodyOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            document.body.appendChild(overlay);

            let left = 3;
            const paint = () => {
                num.textContent = String(left);
                num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
                try { playSound(sndTick); } catch (e) {}
            };
            paint();
            const tick = setInterval(() => {
                left--;
                if (left > 0) { paint(); return; }
                clearInterval(tick);
                num.classList.add('go');
                num.textContent = isEn ? 'Go!' : 'يلا بينا';
                try { playSound(sndCorrect); } catch (e) {}
                setTimeout(() => {
                    overlay.remove();
                    document.body.style.overflow = bodyOverflow;
                    try { done(); } catch (e) { console.warn('story start failed', e); }
                }, 400);
            }, 1000);
        }

        window.startGame = function(part, opts) { 
            /* a speedrun sets the flag here, before the first question is loaded:
               it used to be set after startGame, so question 1 got 20s */
            isSpeedrun = !!(opts && opts.speedrun); ghostTimes = []; playerAnswers = [];
            activeBoosts.double_xp = false; activeBoosts.double_coins = false; activeBoosts.double_lb = false; activeBoosts.ghost_mode = false;
            secondChanceActive = false; isFrozen = false;
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            updateBoostIndicator();
            setupHelperUI();
            mountQuizPresentation();
            if (!inventoryLoaded) loadInventory();
            renderHelperItems();
            
            if (part === 'challenge') { 
                let challengeQuestions = null;
                if (quizData.comprehensive && quizData.comprehensive.length > 0) { challengeQuestions = [...quizData.comprehensive]; } 
                else if (quizData.all && quizData.all.length > 0) { challengeQuestions = [...quizData.all]; } 
                else if (quizData.part1 && quizData.part1.length > 0) { challengeQuestions = [...quizData.part1]; } 
                else if (partsList) { for (let key in partsList) { if (partsList[key] && partsList[key].length > 0) { challengeQuestions = [...partsList[key]]; break; } } }
                if (!challengeQuestions || challengeQuestions.length === 0) { dlg.alert(currentLang === 'en' ? "Quiz data not found!" : "بيانات الكويز غير موجودة!"); return; }
                currentQuestions = challengeQuestions;
                isChallengeMode = true; document.getElementById('playScreen').classList.add('active-play'); 
            } 
            else if (part === 'all') { currentQuestions = [...(quizData.comprehensive || quizData.all || quizData.part1 || [])]; currentSaveKey = quizKey + '_all'; } 
            else if (partsList && partsList[part]) { currentQuestions = [...partsList[part]]; currentSaveKey = quizKey + '_' + part; }
            
            if (currentQuestions.length === 0) { dlg.alert(currentLang === 'en' ? "No questions available!" : "لا توجد أسئلة متاحة!"); return; }
            currentQuestions.sort(() => Math.random() - 0.5); highestScore = 0; 
            // a 1v1 room plays the host's question order, not a fresh shuffle
            try { if (window.__nfPendingOrder) { nfApplyQuestionOrder(window.__nfPendingOrder); window.__nfPendingOrder = null; } } catch (e) {}
            
            document.getElementById('selectionScreen').style.display = 'none'; document.getElementById('playScreen').style.display = 'block'; 
            const backBtn = document.getElementById('backBtn'); if (backBtn) backBtn.style.display = 'none'; 
            current = 0; score = 0; 
            
            // A story launch already showed its own "استعد" countdown, so it stays quiet here.
            if (!(opts && opts.skipReadySpeech)) speakText(currentLang === 'ar' ? "استعد.. اللعبة هتبدأ الآن!" : "Get ready.. The game is about to begin!", currentLang);
            loadQuestion(); 
            if (isChallengeMode && myRoomCode && window.nfShowOpponentStrip) window.nfShowOpponentStrip();
        }
        
        window.startSpeedrun = function() { window.startGame('all', { speedrun: true }); startTime = Date.now(); }

        const answerLettersAr = ['أ', 'ب', 'ج', 'د'];
        const answerLettersEn = ['A', 'B', 'C', 'D'];

        function decorateAnswerOption(element, displayIndex) {
            element.classList.add('answer-option');
            element.dataset.answerLetterAr = answerLettersAr[displayIndex] || String(displayIndex + 1);
            element.dataset.answerLetterEn = answerLettersEn[displayIndex] || String(displayIndex + 1);
        }

        function renderProgressSteps() {
            const playScreen = document.getElementById('playScreen');
            const mobile = window.matchMedia('(max-width: 680px)').matches;
            const presentationReady = !!playScreen && playScreen.classList.contains('quiz-presentation-ready');
            const track = document.querySelector('#quizMobileHeader .progress') || document.querySelector('#playScreen .progress');
            if (!track || !currentQuestions.length) return;
            const total = currentQuestions.length;
            const mobileLabel = document.getElementById('quizProgressLabel');
            track.style.setProperty('--quiz-step-count', String(total));
            track.setAttribute('role', 'progressbar');
            track.setAttribute('aria-valuemin', '1');
            track.setAttribute('aria-valuemax', String(total));
            track.setAttribute('aria-valuenow', String(current + 1));
            track.setAttribute('aria-label', currentLang === 'en' ? `Question ${current + 1} of ${total}` : `السؤال ${current + 1} من ${total}`);
            if (mobile) {
                const existingLayer = track.querySelector('.quiz-progress-steps');
                if (existingLayer) existingLayer.remove();
                if (presentationReady && mobileLabel) mobileLabel.textContent = `${current + 1}/${total}`;
                return;
            }
            let layer = track.querySelector('.quiz-progress-steps');
            if (!layer) {
                layer = document.createElement('div');
                layer.className = 'quiz-progress-steps';
                layer.setAttribute('aria-hidden', 'true');
                track.appendChild(layer);
            }
            layer.replaceChildren();
            for (let index = 0; index < total; index++) {
                const step = document.createElement('span');
                step.className = 'quiz-progress-step';
                if (index < current) step.classList.add('is-complete');
                if (index === current) step.classList.add('is-current');
                step.textContent = String(index + 1);
                layer.appendChild(step);
            }
        }

        function formatTimerDisplay(seconds) {
            const safeSeconds = Math.max(0, Number(seconds) || 0);
            return `00:${String(safeSeconds).padStart(2, '0')}`;
        }

        function setTimerFace(label, remaining = null, duration = null) {
            const timerEl = document.getElementById('timer');
            if (!timerEl) return;
            timerEl.textContent = label;
            if (Number.isFinite(remaining) && Number.isFinite(duration) && duration > 0) {
                const progress = Math.max(0, Math.min(100, (remaining / duration) * 100));
                timerEl.style.setProperty('--timer-progress', `${progress}%`);
                timerEl.classList.toggle('is-urgent', remaining <= 5 && !isFrozen);
            } else {
                timerEl.classList.remove('is-urgent');
            }
        }

        function createQuizInertChip(labelAr, labelEn, iconText, valueAr, valueEn, extraClass) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `quiz-inert-chip ${extraClass || ''}`.trim();
            button.disabled = true;
            button.setAttribute('aria-disabled', 'true');
            button.title = currentLang === 'en' ? 'Preview only, not active' : 'للعرض فقط، غير مفعل';
            button.setAttribute('aria-label', currentLang === 'en' ? `${labelEn}, ${valueEn}, preview only` : `${labelAr}، ${valueAr}، للعرض فقط`);
            const icon = document.createElement('span');
            icon.className = 'inert-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.textContent = iconText;
            const label = document.createElement('span');
            label.dataset.ar = labelAr;
            label.dataset.en = labelEn;
            label.textContent = currentLang === 'en' ? labelEn : labelAr;
            const value = document.createElement('span');
            value.className = 'inert-value';
            value.dataset.ar = valueAr;
            value.dataset.en = valueEn;
            value.textContent = currentLang === 'en' ? valueEn : valueAr;
            button.append(icon, label, value);
            return button;
        }

        function mountQuizMobileHeader() {
            if (document.getElementById('quizMobileHeader')) return;
            const header = document.createElement('header');
            header.id = 'quizMobileHeader';
            header.className = 'quiz-mobile-header';
            header.setAttribute('aria-label', currentLang === 'en' ? 'Game status' : 'حالة اللعبة');
            document.body.appendChild(header);
        }

        function mountQuizPresentation() {
            const playScreen = document.getElementById('playScreen');
            if (!playScreen) return;
            const progressTrack = playScreen.querySelector('.progress');
            const timerFace = playScreen.querySelector('#timer');
            if (!progressTrack || !progressTrack.querySelector('#progress') || !timerFace ||
                !playScreen.querySelector('#question') || !playScreen.querySelector('#options') ||
                !playScreen.querySelector('#next')) return;

            playScreen.classList.add('quiz-presentation-ready');
            const isMobilePresentation = window.matchMedia('(max-width: 680px)').matches;
            if (!isMobilePresentation) {
                let desktopTop = playScreen.querySelector('.quiz-desktop-top');
                if (!desktopTop) {
                    desktopTop = document.createElement('div');
                    desktopTop.className = 'quiz-sticky-top quiz-desktop-top';
                    progressTrack.parentNode.insertBefore(desktopTop, progressTrack);
                }
                let hud = desktopTop.querySelector('.quiz-desktop-hud');
                if (!hud) {
                    hud = document.createElement('div');
                    hud.className = 'quiz-desktop-hud';
                    desktopTop.insertBefore(hud, desktopTop.firstChild);
                }
                const title = document.getElementById('quiz-title');
                if (title && title.parentElement !== hud) hud.appendChild(title);
                if (timerFace.parentElement !== hud) hud.appendChild(timerFace);
                if (progressTrack.parentElement !== desktopTop) desktopTop.appendChild(progressTrack);
                // NOTE: this used to bail out here for every quiz except venom, which is why the
                // bottom strip (built further down) only ever appeared on desktop for Venom.
            } else {
                let stickyTop = playScreen.querySelector('.quiz-sticky-top');
                if (!stickyTop) {
                    const progressParent = progressTrack.parentNode;
                    stickyTop = document.createElement('div');
                    stickyTop.className = 'quiz-sticky-top';
                    const progressRow = document.createElement('div');
                    progressRow.className = 'quiz-progress-track-row';
                    const progressLabel = document.createElement('span');
                    progressLabel.id = 'quizProgressLabel';
                    progressLabel.setAttribute('aria-live', 'polite');
                    const timerRow = document.createElement('div');
                    timerRow.className = 'quiz-timer-row';
                    const heartsSlot = document.createElement('div');
                    heartsSlot.className = 'quiz-hearts-slot';
                    const exitButton = document.createElement('button');
                    exitButton.id = 'quizExitButton';
                    exitButton.type = 'button';
                    exitButton.className = 'quiz-exit-button';
                    exitButton.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 5.6 3.8 11.2l5.6 5.6"/><path d="M3.8 11.2h9.6a6.6 6.6 0 0 1 0 13.2h-2"/></svg>';
                    exitButton.setAttribute('aria-label', currentLang === 'en' ? 'Exit quiz' : 'خروج من الكويز');
                    exitButton.addEventListener('click', () => {
                        const message = currentLang === 'en'
                            ? 'Leave this quiz? Your saved progress will be available when you return.'
                            : 'تخرج من الكويز؟ تقدمك المحفوظ هيكون موجود لما ترجع.';
                        dlg.confirm(message).then(function (ok) { if (ok) window.location.href = 'index.html'; });
                    });
                    progressParent.insertBefore(stickyTop, progressTrack);
                    progressRow.append(progressTrack, progressLabel);
                    stickyTop.appendChild(progressRow);
                    timerRow.append(heartsSlot, timerFace, exitButton);
                    stickyTop.appendChild(timerRow);
                }
                document.body.classList.add('quiz-play-active');
                mountQuizMobileHeader();
                const mobileHeader = document.getElementById('quizMobileHeader');
                const sticky = playScreen.querySelector('.quiz-sticky-top');
                if (mobileHeader && sticky) {
                    const progressRow = sticky.querySelector('.quiz-progress-track-row');
                    const timerRow = sticky.querySelector('.quiz-timer-row');
                    const exitButton = document.getElementById('quizExitButton');
                    const rightControls = document.createElement('div');
                    rightControls.className = 'quiz-header-actions';
                    if (exitButton) rightControls.appendChild(exitButton);
                    timerRow.appendChild(rightControls);
                    mobileHeader.replaceChildren(timerRow, progressRow);
                    sticky.remove();
                }
            }
            let strip = document.getElementById('quizBottomStrip');
            if (!strip) {
                strip = document.createElement('div');
                strip.id = 'quizBottomStrip';
                strip.className = 'quiz-bottom-strip';
                strip.setAttribute('role', 'group');
                strip.setAttribute('aria-label', currentLang === 'en' ? 'Quiz controls and status' : 'حالة وأدوات الكويز');
                strip.appendChild(createQuizInertChip('تخطي السؤال', 'Skip question', '', '150 عملة', '150 coins', 'quiz-skip-preview'));

                const lives = document.createElement('div');
                lives.className = 'quiz-lives-preview';
                lives.title = currentLang === 'en' ? 'Preview only, not active' : 'للعرض فقط، غير مفعل';
                lives.setAttribute('aria-label', currentLang === 'en' ? '3 lives, preview only' : '3 محاولات، للعرض فقط');
                const livesLabel = document.createElement('span');
                livesLabel.dataset.ar = 'محاولات';
                livesLabel.dataset.en = 'Lives';
                livesLabel.textContent = currentLang === 'en' ? 'Lives' : 'محاولات';
                const hearts = document.createElement('span');
                hearts.className = 'quiz-heart-icons';
                hearts.setAttribute('aria-hidden', 'true');
                hearts.innerHTML = '<img src="assets/ui/heart.png" alt=""><img src="assets/ui/heart.png" alt=""><img src="assets/ui/heart.png" alt="">';                lives.append(livesLabel, hearts);
                strip.appendChild(lives);
                strip.appendChild(createQuizInertChip('تعزيز', 'Booster', '', '2×', '2×', 'quiz-boost-preview'));

                const lifelineRow = document.createElement('div');
                lifelineRow.id = 'quizLifelineRow';
                lifelineRow.className = 'quiz-lifeline-row';
                const lifelines = [
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="6.6" cy="17.6" r="2.6"/><circle cx="6.6" cy="6.4" r="2.6"/><path d="m8.8 8.2 11.2 11.2"/><path d="m8.8 15.8 11.2-11.2"/></svg>', ar: '50/50', en: '50/50', price: '60', ariaAr: '50/50، 60 عملة، غير مفعل', ariaEn: '50/50, 60 coins, inactive' },
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 2.6v18.8"/><path d="m3.9 7.3 16.2 9.4"/><path d="m20.1 7.3-16.2 9.4"/><path d="m9.2 4.4 2.8 2.4 2.8-2.4"/><path d="m9.2 19.6 2.8-2.4 2.8 2.4"/></svg>', ar: 'تجميد', en: 'Freeze', price: '50 / 100', ariaAr: 'تجميد، 50 أو 100 عملة حسب المدة، غير مفعل', ariaEn: 'Freeze, 50 or 100 coins by duration, inactive' },
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3 4.6 6v5.8c0 4.4 3.1 7.8 7.4 9 4.3-1.2 7.4-4.6 7.4-9V6z"/></svg>', ar: 'درع', en: 'Shield', price: '300', ariaAr: 'درع، 300 عملة، غير مفعل', ariaEn: 'Shield, 300 coins, inactive' }
                ];
                lifelines.forEach(item => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'quiz-lifeline';
                    button.disabled = true;
                    button.setAttribute('aria-disabled', 'true');
                    button.setAttribute('aria-label', currentLang === 'en' ? item.ariaEn : item.ariaAr);
                    const icon = document.createElement('span');
                    icon.className = 'quiz-lifeline-icon';
                    icon.setAttribute('aria-hidden', 'true');
                    icon.innerHTML = item.icon;
                    const label = document.createElement('span');
                    label.className = 'quiz-lifeline-label';
                    label.dataset.ar = item.ar;
                    label.dataset.en = item.en;
                    label.textContent = currentLang === 'en' ? item.en : item.ar;
                    const price = document.createElement('span');
                    price.className = 'quiz-lifeline-price';
                    price.textContent = item.price;
                    button.append(icon, label, price);
                    lifelineRow.appendChild(button);
                });
                strip.appendChild(lifelineRow);
                const options = document.getElementById('options');
                if (options && options.parentNode) options.insertAdjacentElement('afterend', strip);
                else playScreen.appendChild(strip);
            }

            const scoreEl = document.getElementById('score');
            if (scoreEl && scoreEl.parentElement !== strip) {
                scoreEl.classList.add('quiz-score-readout');
                strip.insertBefore(scoreEl, strip.firstChild);
            }
            const helperButton = document.getElementById('quizHelperBtn');
            const livesEl = document.querySelector('.quiz-lives-preview');
            const heartsSlot = document.querySelector('.quiz-hearts-slot');
            if (livesEl && heartsSlot && livesEl.parentElement !== heartsSlot) heartsSlot.appendChild(livesEl);
            if (helperButton && helperButton.parentElement !== strip) strip.appendChild(helperButton);
            const nextButton = document.getElementById('next');
            if (nextButton && nextButton.parentElement !== strip) {
                nextButton.classList.add('quiz-next-action');
                strip.appendChild(nextButton);
            }
            const voiceControls = document.getElementById('voice-controls');
            if (voiceControls && voiceControls.parentElement !== strip) strip.appendChild(voiceControls);
        }

        function renderQuestionByType(q, qText, container) {
          const type = q.type || 'multiple_choice';
          const activeLang = localStorage.getItem('lang') || 'ar';
          
          if (type === 'multiple_choice' || !q.type) {
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const optsWA = opts.map((opt, i) => ({ text: opt, isCorrect: i === q.answer }));
            optsWA.sort(() => Math.random() - 0.5);
            optsWA.forEach((o, displayIndex) => {
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, displayIndex);
              div.innerText = o.text;
              div.onclick = () => checkAnswer(o.isCorrect, div);
              container.appendChild(div);
            });
            return;
          }
          
          if (type === 'true_false') {
            ['صح', 'غلط'].forEach((label, i) => {
              const isCorrect = (i === 0) === q.answer;
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, i);
              div.innerText = label;
              div.onclick = () => checkAnswer(isCorrect, div);
              container.appendChild(div);
            });
            return;
          }
          
          if (type === 'fill_blank') {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.placeholder = activeLang === 'ar' ? 'اكتب إجابتك هنا...' : 'Type your answer...';
            inp.style.cssText = 'width:100%; padding:15px; font-size:18px; border-radius:10px; border:2px solid #555; background:#111; color:#fff; font-family:Cairo; text-align:center; margin-bottom:15px;';
            container.appendChild(inp);
            const btn = document.createElement('button');
            btn.className = 'option';
            btn.innerText = activeLang === 'ar' ? 'تحقق' : 'Check';
            btn.style.background = '#4caf50';
            btn.onclick = () => {
              const answers = q.acceptedAnswers || [q.answer];
              const user = inp.value.trim().toLowerCase();
              const isCorrect = answers.some(a => a.toLowerCase().trim() === user);
              inp.disabled = true;
              btn.style.display = 'none';
              if (isCorrect) {
                checkAnswer(true, btn);
              } else {
                const msg = document.createElement('div');
                msg.className = 'option wrong';
                msg.innerText = `الصح: ${q.answer}`;
                container.appendChild(msg);
                checkAnswer(false, btn);
              }
            };
            container.appendChild(btn);
            return;
          }
          
          if (type === 'multiple_answers') {
            const selected = new Set();
            q.options_ar.forEach((opt, i) => {
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, i);
              div.style.cssText += '; user-select:none; cursor:pointer;';
              div.innerText = opt;
              div.onclick = () => {
                if (div.classList.contains('disabled')) return;
                if (selected.has(i)) { selected.delete(i); div.style.background = ''; div.style.borderColor = ''; }
                else { selected.add(i); div.style.background = 'rgba(33,150,243,0.3)'; div.style.borderColor = '#2196f3'; }
              };
              container.appendChild(div);
            });
            const submitBtn = document.createElement('button');
            submitBtn.className = 'option';
            submitBtn.innerText = 'تحقق';
            submitBtn.style.background = '#4caf50';
            submitBtn.onclick = () => {
              const correct = new Set(q.answers || []);
              const isCorrect = selected.size === correct.size && [...selected].every(x => correct.has(x));
              document.querySelectorAll('#options .option').forEach(o => o.classList.add('disabled'));
              (q.answers || []).forEach(idx => {
                const el = container.children[idx];
                if (el) el.classList.add('correct');
              });
              submitBtn.style.display = 'none';
              checkAnswer(isCorrect, submitBtn);
            };
            container.appendChild(submitBtn);
            return;
          }
          
          if (type === 'order_events') {
            const shuffled = [...q.events].sort(() => Math.random() - 0.5);
            const list = document.createElement('div');
            list.id = 'orderList';
            shuffled.forEach((ev, i) => {
              const item = document.createElement('div');
              item.className = 'option';
              item.draggable = true;
              item.dataset.text = ev;
              item.innerText = `${ev}`;
              item.style.cssText += '; cursor:grab; user-select:none;';
              list.appendChild(item);
            });
            container.appendChild(list);
            const btn = document.createElement('button');
            btn.className = 'option';
            btn.innerText = 'تحقق';
            btn.style.background = '#4caf50';
            btn.onclick = () => {
              const order = [...list.children].map(c => c.dataset.text);
              const isCorrect = order.every((v, i) => v === q.events[i]);
              btn.style.display = 'none';
              if (!isCorrect) {
                const msg = document.createElement('div');
                msg.className = 'option wrong';
                msg.innerText = `الصح: ${q.events.join(' ')}`;
                container.appendChild(msg);
              }
              checkAnswer(isCorrect, btn);
            };
            container.appendChild(btn);
            list.addEventListener('dragover', e => {
              e.preventDefault();
              const after = [...list.querySelectorAll('.option:not(.dragging)')].find(c => e.clientY <= c.getBoundingClientRect().top + c.offsetHeight / 2);
              const dragging = list.querySelector('.dragging');
              if (!dragging) return;
              if (after) list.insertBefore(dragging, after); else list.appendChild(dragging);
            });
            list.querySelectorAll('.option').forEach(item => {
              item.addEventListener('dragstart', () => item.classList.add('dragging'));
              item.addEventListener('dragend', () => item.classList.remove('dragging'));
            });
            return;
          }
        }

        /* ===== Plot Twist ===== */
        function injectTwistStyles() {
            if (document.getElementById('plotTwistStyles')) return;
            const st = document.createElement('style');
            st.id = 'plotTwistStyles';
            st.textContent = `
              @keyframes ptFlash { 0%{opacity:0;transform:scale(.75)} 25%{opacity:1;transform:scale(1.05)} 85%{opacity:1;transform:scale(1)} 100%{opacity:0;transform:scale(1.08)} }
              @keyframes ptShake { 0%,100%{transform:translate(0,0) rotate(0)} 20%{transform:translate(-9px,5px) rotate(-1.5deg)} 40%{transform:translate(8px,-6px) rotate(1.5deg)} 60%{transform:translate(-7px,-4px) rotate(-1deg)} 80%{transform:translate(6px,5px) rotate(1deg)} }
              .pt-glitch { animation: ptShake .45s linear infinite !important; }
              @keyframes ptQuake { 0%,100%{transform:translate(0,0) rotate(0)} 15%{transform:translate(-14px,9px) rotate(-2deg)} 30%{transform:translate(13px,-10px) rotate(2deg)} 45%{transform:translate(-11px,-8px) rotate(-1.6deg)} 60%{transform:translate(11px,8px) rotate(1.6deg)} 80%{transform:translate(-7px,5px) rotate(-1deg)} }
              .pt-overlay.pt-quake { animation: ptQuake .5s linear infinite !important; }
              .pt-overlay.pt-quake h1 { animation: ptFlipText 1.1s ease-in-out infinite alternate !important; }
              @keyframes ptFlipText { from{transform:rotate(-3deg) scale(1)} to{transform:rotate(3deg) scale(1.05)} }
              .pt-overlay { position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; text-align:center; padding:24px; background: radial-gradient(circle at 50% 40%, #4a0000 0%, #12000a 55%, #000000 100%); direction:rtl; font-family:Cairo,sans-serif; }
              .pt-overlay .pt-sub { color:#ff0000; font-weight:900; letter-spacing:2px; font-size:13px; }
              .pt-overlay h1 { font-size:clamp(26px,7vw,44px); font-weight:900; color:#ffd700; text-shadow:0 0 26px rgba(239,68,68,.95); margin:0; }
              .pt-overlay p { font-size:clamp(14px,4vw,19px); font-weight:700; color:#fff; max-width:520px; line-height:1.7; margin:0; }
              .pt-overlay .pt-dismiss { margin-top:8px; min-width:140px; padding:12px 24px; border:2px solid #ffd700; border-radius:12px; background:#a80018; color:#fff; font:900 16px Cairo,sans-serif; cursor:pointer; box-shadow:0 0 18px rgba(255,215,0,.25); }
              .pt-overlay .pt-dismiss:focus-visible { outline:3px solid #fff; outline-offset:3px; }
            `;
            document.head.appendChild(st);
        }

        function showPlotTwist(title, text, effect) {
            injectTwistStyles();
            const previousOverlay = document.getElementById('quizTwistOverlay');
            if (previousOverlay) previousOverlay.remove();

            const overlay = document.createElement('div');
            overlay.id = 'quizTwistOverlay';
            overlay.className = 'pt-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'quizTwistTitle');
            overlay.setAttribute('aria-describedby', 'quizTwistDetail');

            const label = document.createElement('span');
            label.className = 'pt-sub';
            label.textContent = 'PLOT TWIST';
            const heading = document.createElement('h1');
            heading.id = 'quizTwistTitle';
            heading.textContent = title;
            const detail = document.createElement('p');
            detail.id = 'quizTwistDetail';
            detail.textContent = text;
            const dismiss = document.createElement('button');
            dismiss.type = 'button';
            dismiss.className = 'pt-dismiss';
            dismiss.textContent = (localStorage.getItem('lang') || 'ar') === 'en' ? 'Continue' : 'كمل';

            return new Promise(resolve => {
                const close = () => {
                    overlay.remove();
                    document.removeEventListener('keydown', onKeydown);
                    resolve();
                };
                const onKeydown = event => {
                    if (event.key === 'Escape') close();
                };
                dismiss.addEventListener('click', close, { once: true });
                document.addEventListener('keydown', onKeydown);
                overlay.append(label, heading, detail, dismiss);
                document.body.appendChild(overlay);
                // The visual-earthquake twist shakes the screen the player is looking at:
                // the overlay itself, for the six seconds the copy promises.
                if (effect === 'quake') {
                    overlay.classList.add('pt-quake');
                    setTimeout(() => overlay.classList.remove('pt-quake'), 6000);
                }
                dismiss.focus();
            });
        }

        function maybeStartTwist() {
            twistType = null; allInStake = 0;
            if (isSpeedrun || current === 0 || twistsUsed >= 2) return false;
            const isLast = current === currentQuestions.length - 1;
            if (isLast) {
                if (score < 4 || Math.random() > 0.45) return false;
                twistType = 'allin';
                allInStake = Math.floor(score / 2);
                twistDismissPromise = showPlotTwist('كل نقطك على الطاولة!', 'السؤال الأخير: جاوب صح وهتكسب ' + allInStake + ' نقطة زيادة. تغلط، والموقع يبلعهم.');
            } else {
                if (Math.random() > 0.22) return false;
                if (Math.random() < 0.5) {
                    twistType = 'reverse';
                    twistDismissPromise = showPlotTwist('المنطق اتقلب!', 'السؤال ده معكوس: الإجابة الغلط هي اللي بتكسب، والصح هيخسرك نقطة.');
                } else {
                    twistType = 'glitch';
                    twistDismissPromise = showPlotTwist('الزلزال البصري!', 'الشاشة هتتشقلب ٦ ثواني. اقرأ وانت ثابت لو قدرت.', 'quake');
                }
            }
            twistsUsed++;
            return true;
        }

        function loadQuestion() { 
            if (!currentQuestions || currentQuestions.length === 0) return;
            try { document.body.classList.remove('ptv-active'); } catch (e) {}
            if (current === 0) { twistsUsed = 0; twistType = null; allInStake = 0; }
            answered = false; timeLeft = isSpeedrun ? 5 : 20; 
            isFrozen = false;
            timerStoppedByItem = false;
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            
            if (voiceRecognition && isListening) {
                try { voiceRecognition.stop(); } catch(e){}
            }

            let activeLang = localStorage.getItem('lang') || 'ar';
            const q = currentQuestions[current]; 
            let qText = activeLang === 'ar' ? q.q_ar : q.q_en; if (!qText) qText = q.q_en || q.q_ar; 
            document.getElementById('question').innerText = qText; 
            
            const optEl = document.getElementById('options'); optEl.innerHTML = ''; 
            renderQuestionByType(q, qText, optEl);
            renderProgressSteps();

            document.dispatchEvent(new CustomEvent('nf:question-loaded', {
                detail: { question: q, index: current, total: currentQuestions.length }
            }));
            
            saveProgress();
            
            let scoreText = activeLang === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
            if (activeBoosts.double_xp) scoreText += 'x2';
            if (activeBoosts.double_coins) scoreText += 'x2';
            if (activeBoosts.double_lb) scoreText += 'x2';
            document.getElementById('score').innerText = scoreText; 
            
            document.getElementById('next').style.display = 'none'; document.getElementById('progress').style.width = ((current + 1) / currentQuestions.length * 100) + '%';
            
            document.getElementById('question').classList.add('cinematic-entrance');
            document.getElementById('options').classList.add('cinematic-entrance');

            const startTimer = () => { clearInterval(timerInterval); if (isPaused) return; timerInterval = setInterval(updateTimer, 1000); updateTimer(); };
            let twistStarted = false;
            twistDismissPromise = null;
            try { twistStarted = maybeStartTwist(); } catch (e) { console.warn('twist', e); }
            if (twistStarted) {
                Promise.resolve(twistDismissPromise).then(startTimer);
                if (twistType === 'glitch') {
                    const ps = document.getElementById('playScreen');
                    if (ps) { ps.classList.add('pt-glitch'); setTimeout(() => ps.classList.remove('pt-glitch'), 6000); }
                }
            } else { startTimer(); }

            const panel = document.getElementById('quizHelperPanel');
            if (panel && panel.style.display === 'block') renderHelperItems();
        }

        function updateTimer() { 
            if (isPaused || isFrozen) return;
            const timerEl = document.getElementById('timer');
            setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
            
            let vignette = document.getElementById('redVignette');
            if (timeLeft <= 5 && !answered) {
                if (!vignette) { vignette = document.createElement('div'); vignette.id = 'redVignette'; vignette.className = 'red-vignette'; document.body.appendChild(vignette); }
            } else { if (vignette) vignette.remove(); }

            if (timeLeft <= 5) { timerEl.style.color = '#f44336'; playSound(sndTick); } else { timerEl.style.color = ''; } 
            if (timeLeft <= 0) { 
                clearInterval(timerInterval); 
                if (!answered) { 
                    answered = true; document.querySelectorAll('.option').forEach(o => o.classList.add('disabled')); 
                    let activeLang = localStorage.getItem('lang') || 'ar'; const q = currentQuestions[current]; let opts = activeLang === 'ar' ? q.options_ar : q.options_en; if (!opts) opts = q.options_en || q.options_ar; 
                    document.querySelectorAll('.option').forEach(o => { if(o.innerText === opts[q.answer]) o.classList.add('correct'); }); 
                    document.getElementById('next').style.display = 'inline-block'; 
                    if (!isChallengeMode && !isSpeedrun) { ghostTimes.push(20); }
                    playerAnswers.push(20); 
                    try {
                        if (twistType === 'allin' && allInStake > 0) {
                            score = Math.max(0, score - allInStake);
                            showToastMessage('الوقت خلص وخسرت الرهان: -' + allInStake + ' نقطة');
                            let tl2 = localStorage.getItem('lang') === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
                            document.getElementById('score').innerText = tl2;
                        }
                    } catch (e) { console.warn('twist-timeout', e); }
                } 
            } timeLeft--; 
        }

        function checkAnswer(isCorrect, el) { 
            if (answered) return;
            
            let activeLang = localStorage.getItem('lang') || 'ar'; 
            const q = currentQuestions[current]; 
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en; 
            if (!opts) opts = q.options_en || q.options_ar;
            
            if (!isCorrect && secondChanceActive) {
                if ((userInventory['second_chance'] || 0) > 0) {
                    secondChanceActive = false;
                    userInventory['second_chance']--;
                    const updates = {};
                    updates[`users_data/${currentUser}/inventory/second_chance`] = userInventory['second_chance'] > 0 ? userInventory['second_chance'] : null;
                    window.update(window.ref(window.db), updates).catch(e => console.warn(e));
                    renderHelperItems();
                    
                    document.querySelectorAll('.option').forEach(o => o.classList.remove('disabled'));
                    el.classList.add('wrong');
                    setTimeout(() => el.classList.remove('wrong'), 800);
                    el.classList.add('disabled');
                    showToastMessage('فرصة تانية! جرب تاني!');
                    playSound(sndWrong);
                    return;
                } else {
                    secondChanceActive = false;
                }
            }
            
            answered = true; 
            clearInterval(timerInterval); 
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            
            let vignette = document.getElementById('redVignette');
            if (vignette) vignette.remove();

            const allOpts = document.querySelectorAll('.option'); allOpts.forEach(o => o.classList.add('disabled')); allOpts.forEach(o => { if(o.innerText === opts[q.answer]) o.classList.add('correct'); }); 
            
            let timeTaken = 20 - timeLeft;
            playerAnswers.push(timeTaken); 

            // حساب الإجابات السريعة (existing)
            if (isCorrect && timeTaken <= 3) {
                window.get(window.ref(window.db, 'users_data/' + currentUser + '/fast_answers')).then(snap => {
                    let fast = snap.exists() ? snap.val() : 0;
                    window.set(window.ref(window.db, 'users_data/' + currentUser + '/fast_answers'), fast + 1);
                });
            }

            // DAILY QUESTS: fast_answers tracking
            if (isCorrect && timeTaken <= 5 && window.NFDailyQuests) {
                try { window.NFDailyQuests.trackProgress('fast_answers', 1); } catch(e) {}
            }

            try {
            if (twistType === 'reverse') {
                if (isCorrect) { score = Math.max(0, score - 1); showToastMessage('التويست: الإجابة الصح خسرتك نقطة!'); }
                else { score += 2; showToastMessage('التويست في صفك: +2 نقطة!'); }
            } else if (twistType === 'allin') {
                if (isCorrect) { score += allInStake; showToastMessage('كسبت الرهان: +' + allInStake + ' نقطة!'); }
                else { score = Math.max(0, score - allInStake); showToastMessage('خسرت الرهان: -' + allInStake + ' نقطة'); }
            }
            } catch (e) { console.warn('twist-score', e); }

            if (isCorrect) { 
                if (twistType !== 'reverse' && twistType !== 'allin') score += isSpeedrun ? 2 : 1; playSound(sndCorrect);
                const rect = el.getBoundingClientRect(); const x = (rect.left + rect.width / 2) / window.innerWidth; const y = (rect.top + rect.height / 2) / window.innerHeight;
                confetti({ particleCount: 30, spread: 60, origin: { x: x, y: y }, colors: ['#ffd700', '#ff3333', '#ffffff'], ticks: 100, gravity: 0.8, scalar: 0.8 });
            } else { 
                el.classList.add('wrong'); playSound(sndWrong); 
                
                document.getElementById('playScreen').classList.add('screen-glitch');
                document.getElementById('playScreen').classList.add('cinematic-glitch');
                setTimeout(() => { 
                    document.getElementById('playScreen').classList.remove('screen-glitch'); 
                    document.getElementById('playScreen').classList.remove('cinematic-glitch');
                }, 500);
            } 
            
            let scoreText = activeLang === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
            if (activeBoosts.double_xp) scoreText += 'x2';
            if (activeBoosts.double_coins) scoreText += 'x2';
            if (activeBoosts.double_lb) scoreText += 'x2';
            document.getElementById('score').innerText = scoreText;
            
            document.getElementById('next').style.display = 'inline-block'; 
            if (!isChallengeMode && !isSpeedrun) { ghostTimes.push(20 - timeLeft); }
            if('speechSynthesis' in window) window.speechSynthesis.resume();
            
            saveProgress();
            renderHelperItems();

            document.dispatchEvent(new CustomEvent('nf:answer-result', {
                detail: { isCorrect, timeTaken, questionIndex: current, element: el }
            }));
        }

        window.nextQuestion = function() { current++; if (current < currentQuestions.length) { loadQuestion(); } else { showFinal(); } }

        function getPlayerPersona(score, total, avgTime) {
            let persona = "", personaDesc = "";
            const isAr = (localStorage.getItem('lang') || 'ar') === 'ar';
            if (score >= (total * 0.8)) {
                if (avgTime <= 6) { persona = isAr ? "الأسطورة" : "The Legend"; personaDesc = isAr ? "بتجاوب بسرعة رهيبة ودقة عالية جداً. أنت عبقري!" : "You answer incredibly fast with high accuracy. You're a genius!"; }
                else { persona = isAr ? "المفكر الاستراتيجي" : "The Strategist"; personaDesc = isAr ? "بتاخد وقتك في التفكير وبتطلع دايماً صح. ذكاء خارق!" : "You take your time thinking and always get it right. Brilliant!"; }
            } else if (score >= (total * 0.5)) {
                if (avgTime <= 6) { persona = isAr ? "المتهور" : "The Reckless"; personaDesc = isAr ? "بتجاوب بسرعة جداً، لكن ساعات بتغلط بسبب التسرع. خد وقتك شوية!" : "You answer very fast, but sometimes make mistakes due to haste. Take your time!"; }
                else { persona = isAr ? "المتوازن" : "The Balanced"; personaDesc = isAr ? "أداءك حلو ومتوازن، محتاج شوية تدريب عشان تبقى أسطورة." : "Your performance is good and balanced, needs a little training to be a legend."; }
            } else {
                if (avgTime <= 6) { persona = isAr ? "المخاطر" : "The Gambler"; personaDesc = isAr ? "بتخمن بسرعة من غير ما تفكر كتير. جرب تقرا السؤال كويس!" : "You guess quickly without thinking much. Try reading the question well!"; }
                else { persona = isAr ? "المتأمل" : "The Contemplator"; personaDesc = isAr ? "بتاخد وقتك جداً في التفكير وبتغلط كتير. محتاج تراجع معلوماتك." : "You take a very long time thinking and make many mistakes. You need to review your info."; }
            }
            return { persona, personaDesc };
        }

        async function showFinal() {
            clearInterval(timerInterval); 
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            stopMedia();

            clearProgress();

            const helperBtn = document.getElementById('quizHelperBtn');
            const helperPanel = document.getElementById('quizHelperPanel');
            const boostInd = document.getElementById('boostIndicator');
            const vcControls = document.getElementById('voice-controls');
            if (helperBtn) helperBtn.style.display = 'none';
            if (helperPanel) helperPanel.style.display = 'none';
            if (boostInd) boostInd.style.display = 'none';
            if (vcControls) vcControls.style.display = 'none';
            
            document.getElementById('progress').style.width = '100%'; 
            if (score > (currentQuestions.length / 2)) { confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }); }
            
            let vignette = document.getElementById('redVignette');
            if (vignette) vignette.remove();

            let activeLang = localStorage.getItem('lang') || 'ar';

            const storyStage = localStorage.getItem('story_stage');
            if (storyStage && score >= 5) {
                const [chId, idx] = storyStage.split('|');
                import('./features/story-mode.js').then(m => m.completeStage(chId, parseInt(idx))).catch(e => {});
                localStorage.removeItem('story_stage');
                showToastMessage('أنجزت مرحلة في القصة!');
            }

            if (isChallengeMode && !myRoomCode) { setTimeout(() => { window.location.href = 'index.html'; }, 3000); return; }
            {   // one end screen for solo and duel: the duel only fills the comparison slot
                let realHighScore = Number(localStorage.getItem(currentSaveKey)) || highestScore || 0;
                if (score > realHighScore) {
                    localStorage.setItem(currentSaveKey, score);
                    realHighScore = score;
                }

                let avgTime = 0;
                if (playerAnswers.length > 0) {
                    let sum = playerAnswers.reduce((a, b) => a + b, 0);
                    avgTime = Math.round(sum / playerAnswers.length);
                }

                const { persona, personaDesc } = getPlayerPersona(score, currentQuestions.length, avgTime);
                
                let xpGain = score;

                // ── reward tiers ────────────────────────────────────────────────
                // Absolute correct-answer counts, set by Ahmed (not percentages):
                //   10+ correct → 1 gem + 20 coins | 5–9 → 5 coins | under 5 → 1 coin
                // Gems are a premium currency: they are never multiplied by the
                // seasonal multiplier or the double-coins boost.
                const REWARD_TIERS = [
                    { min: 10, coins: 20, gems: 1 },
                    { min: 5,  coins: 5,  gems: 0 },
                    { min: 0,  coins: 1,  gems: 0 }
                ];
                const rewardTier = REWARD_TIERS.find(t => score >= t.min) || REWARD_TIERS[REWARD_TIERS.length - 1];
                let coinGain = rewardTier.coins;
                const gemGain = rewardTier.gems;
                let lbScore = score;

                let seasonalMultiplier = 1;
                if (window.NFSeasonal && window.db) {
                    const seasonsSnap = await window.get(window.ref(window.db, 'seasonal_events'));
                    const seasons = seasonsSnap.val() || {};
                    const now = Date.now();
                    const active = Object.entries(seasons).filter(([, e]) => e.active && now >= e.startAt && now <= e.endAt).map(([id, e]) => ({ id, ...e }));
                    seasonalMultiplier = window.NFSeasonal.getSeasonMultiplier(quizKey, active);
                }

                xpGain = Math.floor(xpGain * seasonalMultiplier);
                coinGain = Math.floor(coinGain * seasonalMultiplier);

                if (activeBoosts.double_xp) xpGain *= 2;
                if (activeBoosts.double_coins) coinGain *= 2;
                if (activeBoosts.double_lb) lbScore *= 2;
                
                let boostSummaryHtml = '';
                if (activeBoosts.double_xp || activeBoosts.double_coins || activeBoosts.double_lb || activeBoosts.ghost_mode || seasonalMultiplier > 1) {
                    let parts = [];
                    if (seasonalMultiplier > 1) parts.push(`حدث موسمي: ×${seasonalMultiplier}`);
                    if (activeBoosts.double_xp) parts.push(`XP: +${xpGain}`);
                    if (activeBoosts.double_coins) parts.push(`${activeLang === 'en' ? 'Coins' : 'كوينز'}: +${coinGain}`);
                    if (activeBoosts.double_lb) parts.push(`${activeLang === 'en' ? 'Leaderboard' : 'ليدربورد'}: +${lbScore}`);
                    if (activeBoosts.ghost_mode) parts.push(`${activeLang === 'en' ? 'Name hidden' : 'الاسم مخفي'}`);
                    boostSummaryHtml = `<div style="margin-top: 15px; padding: 12px; background: rgba(255,215,0,0.1); border: 1px solid #ffd700; border-radius: 10px;"><h4 style="color:#ffd700; margin-bottom:8px; font-size:16px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M13.4 2.4 5.6 13.6h5.2L10.2 21.6 18.4 10.4h-5.2z"/></svg> ${activeLang === 'en' ? 'Boosts Applied' : 'التعزيزات المطبقة'}</h4>${parts.map(p=>`<p style="font-size:14px; color:#ddd; margin:4px 0;">${p}</p>`).join('')}</div>`;
                }

                const playScreen = document.getElementById('playScreen');
                if (playScreen) playScreen.classList.remove('cinema-difficulty-easy', 'cinema-difficulty-medium', 'cinema-difficulty-hard');

                // ── victory summary ────────────────────────────────────────────
                // Built to the reference end screen: crest, headline, big score, level/XP
                // row, reward chips, four stat cards, actions. Every number comes from
                // something the quiz really tracks; nothing is invented.
                let userXp = 0;
                try {
                    if (window.db && currentUser && currentUser !== 'Unknown') {
                        const xpSnap = await window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp'));
                        userXp = Number(xpSnap.val() || 0);
                    }
                } catch (e) {}
                const isEn = activeLang === 'en';
                const V = (ar, en) => (isEn ? en : ar);
                const totalQ = currentQuestions.length || 1;
                const correctCount = Math.max(0, Math.min(score, totalQ));
                const pct = Math.round((correctCount / totalQ) * 100);
                const levelNow = Math.floor(userXp / 1000) + 1;
                const xpInLevel = Math.max(0, userXp - (levelNow - 1) * 1000);
                const xpPct = Math.max(3, Math.min(100, Math.round((xpInLevel / 1000) * 100)));
                const xpAfter = userXp + Math.max(0, xpGain);
                const levelAfter = Math.floor(xpAfter / 1000) + 1;
                const boostsApplied = Object.keys(activeBoosts || {}).filter(k => activeBoosts[k]).length;
                const endStats = window.__nfEndStats || {};
                const bestStreak = Number(endStats.maxStreak || 0);
                const bonus = Number(allInStake || 0);
                const verdict = pct >= 80 ? V('نصر ساحق!', 'Crushing victory!')
                              : pct >= 50 ? V('أداء محترم!', 'Solid run!')
                              : V('محاولة شجاعة!', 'Brave attempt!');
                const verdictSub = pct >= 80 ? V('تم حل حبكة القصة بالكامل', 'You cracked the whole plot')
                                 : pct >= 50 ? V('حبكة القصة بدأت تتضح', 'The plot is taking shape')
                                 : V('لسه في حاجات مخفية في القصة', 'There are still twists hidden');

                const IC = {
                    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5v2a3 3 0 0 0 3 3"/><path d="M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4"/><path d="M9 21h6"/><path d="M10 17h4l1 4H9l1-4Z"/></svg>',
                    laurel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20c-2-3-2.5-7-1-11"/><path d="M5 9c1.6.2 2.6 1.2 3 2.6"/><path d="M4.6 13c1.7 0 2.9.9 3.4 2.3"/><path d="M18 20c2-3 2.5-7 1-11"/><path d="M19 9c-1.6.2-2.6 1.2-3 2.6"/><path d="M19.4 13c-1.7 0-2.9.9-3.4 2.3"/></svg>',
                    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v7.6"/><path d="M9.7 10.2h3.4a1.7 1.7 0 0 1 0 3.4H9.7"/></svg>',
                    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg>',
                    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>',
                    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
                    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c3.6 0 6-2.3 6-5.4 0-4.2-4.2-5.9-4.2-9.6C10.2 7.4 9 9.4 9 11.2c0 1.2.6 2 .6 2.8 0 1.1-.9 1.6-1.6 1.6-.9 0-1.4-.6-1.6-1.3-.3.9-.4 1.6-.4 2.3C6 18.7 8.4 21 12 21Z"/></svg>',
                    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L11.8 7"/><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0L6 13a3.5 3.5 0 0 0 5 5l1.2-1.2"/></svg>',
                    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4h4"/></svg>',
                    trophySmall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M12 13v4"/><path d="M9.5 21h5"/></svg>',
                    gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9Z"/><path d="M3 9h18"/><path d="M12 3 8.5 9 12 21l3.5-12Z"/></svg>',
                    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg>',
                    userPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="8" r="3.5"/><path d="M3.5 20c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M18 8v6"/><path d="M15 11h6"/></svg>'
                };

                document.getElementById('question').innerHTML = `<div class="ptv-wrap" dir="${isEn ? 'ltr' : 'rtl'}">
                    <div class="ptv-crest">
                        <span class="ptv-laurel">${IC.laurel}</span>
                        <span class="ptv-trophy">${IC.trophy}</span>
                        <span class="ptv-laurel">${IC.laurel}</span>
                    </div>
                    <h1 class="ptv-title">${verdict}</h1>
                    <p class="ptv-sub">${verdictSub}</p>

                    <div class="ptv-score"><b>${correctCount}</b><span>/</span><i>${totalQ}</i></div>
                    <div class="ptv-score-label">${V('النقاط الإجمالية', 'Total score')}</div>
                    ${bonus > 0 ? `<div class="ptv-bonus">+${bonus} ${V('مكافأة الماتش', 'match bonus')}</div>` : ''}

                    <div class="ptv-level">
                        <div class="ptv-level-badge">${levelNow}</div>
                        <div class="ptv-xp">
                            <div class="ptv-xp-head">
                                <span>${levelAfter > levelNow ? V('مستوى جديد: ', 'New level: ') + levelAfter : V('مستواك: ', 'Level: ') + levelNow}</span>
                                <span class="ptv-xp-num">${xpInLevel.toLocaleString('en-US')} / 1,000 XP (+${Math.max(0, xpGain)} XP)</span>
                            </div>
                            <div class="ptv-bar"><i style="width:${xpPct}%"></i></div>
                        </div>
                    </div>

                    <div class="ptv-rewards">
                        <div class="ptv-chip">${IC.coin}<b>+${coinGain}</b><small>${V('عملة', 'coins')}</small></div>
                        ${gemGain > 0 ? `<div class="ptv-chip">${IC.gem}<b>+${gemGain}</b><small>${V('جوهرة', 'gem')}</small></div>` : ''}
                        ${lbScore > 0 ? `<div class="ptv-chip">${IC.trophySmall}<b>+${lbScore}</b><small>${V('نقاط الصدارة', 'leaderboard')}</small></div>` : ''}
                    </div>

                    <div class="ptv-stats">
                        <div class="ptv-stat">${IC.target}<b>${correctCount} / ${totalQ}</b><small>${V('نسبة الإجابة', 'Answer rate')}</small></div>
                        <div class="ptv-stat">${IC.bolt}<b>${boostsApplied}</b><small>${V('التعزيزات المطبقة', 'Boosts used')}</small></div>
                        <div class="ptv-stat">${IC.clock}<b>${avgTime}s</b><small>${V('متوسط الوقت', 'Average time')}</small></div>
                        <div class="ptv-stat">${IC.flame}<b>${bestStreak > 0 ? bestStreak : '—'}</b><small>${V('أطول سلسلة إجابات', 'Longest streak')}</small></div>
                    </div>

                    <div id="nfChallengeResult"></div>

                    <div class="ptv-actions">
                        <button class="ptv-btn ptv-red" onclick="window.NFChallengeLink && window.NFChallengeLink.share()">${IC.link}<span>${V('تحدِّ صديقك 1v1', 'Challenge a friend 1v1')}</span></button>
                        <button class="ptv-btn ptv-purple" onclick="location.reload()">${IC.replay}<span>${V('لعب مجدداً', 'Play again')}</span></button>
                    </div>

                    <div class="ptv-links">
                        <a href="#" onclick="window.NFChallengeLink && window.NFChallengeLink.share(); return false;">${IC.userPlus}${V('دعوة صديقك', 'Invite a friend')}</a>
                        <a href="leaderboard.html">${IC.trophySmall}${V('عرض لوحة الصدارة', 'View leaderboard')}</a>
                        <a href="index.html">${IC.home}${V('العودة للرئيسية', 'Back home')}</a>
                    </div>

                    <div class="ptv-persona">
                        <div class="ptv-persona-name">${persona}</div>
                        <p class="ptv-persona-desc">${personaDesc}</p>
                        <p class="ptv-persona-time">${V('(متوسط سرعة إجابتك: ' + avgTime + ' ثانية)', '(Your average answer time: ' + avgTime + 's)')}</p>
                    </div>

                    ${boostSummaryHtml}

                    <div class="share-container" style="margin-top: 14px;">
                        <div class="share-title">${V('شارك نتيجتك مع أصحابك!', 'Share your result with friends!')}</div>
                        <div class="share-buttons">
                            <button class="share-btn share-wa" onclick="shareResult('whatsapp')" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4 0 1.4 1 2.8 1.2 3 .1.2 1.9 3 4.7 4.1 2.3.9 2.8.8 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.2-.2-.2-.5-.4z"/><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg><span>WhatsApp</span></button>
                            <button class="share-btn share-tg" onclick="shareResult('telegram')" aria-label="Telegram"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M21.9 4.3 19 19.2c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.4 8-7.2c.3-.3-.1-.5-.5-.2l-9.9 6.2-4.3-1.3c-.9-.3-.9-.9.2-1.3l16.7-6.4c.8-.3 1.5.2 1.2 1.1z"/></svg><span>Telegram</span></button>
                            <button class="share-btn share-fb" onclick="shareResult('facebook')" aria-label="Facebook"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.3-1.5 1.6-1.5h1.6V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.6V13h2.7v8h3.2z"/></svg><span>Facebook</span></button>
                            <button class="share-btn share-tw" onclick="shareResult('twitter')" aria-label="X"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M17.5 3h3l-6.6 7.5L21.7 21h-5.9l-4.1-5.4L6.9 21H3.9l7-8-6.9-10h6l3.7 4.9L17.5 3zm-1 16.2h1.6L7.6 4.7H5.9l10.6 14.5z"/></svg><span>X</span></button>
                        </div>
                    </div>
                    <div id="ghostV2Container" style="margin-top:12px;"></div>
                </div>`;
                
                document.getElementById('options').innerHTML = ''; document.getElementById('timer').style.display = 'none';
                try { document.body.classList.add('ptv-active'); } catch (e) {}
                document.getElementById('score').innerText = ''; document.getElementById('next').style.display = 'none';
                const backBtn = document.getElementById('backBtn'); if (backBtn) backBtn.style.display = 'flex';
                if (window.NFChallengeLink) window.NFChallengeLink.onResult(score, currentQuestions.length);
                // the summary is tall and the challenge box used to yank the page to its own middle:
                // land on the top of the summary once, after the box has been written
                try {
                    const goTop = () => { const w = document.querySelector('.ptv-wrap'); if (w && w.scrollIntoView) w.scrollIntoView({ block: 'start', behavior: 'auto' }); else window.scrollTo(0, 0); };
                    goTop(); setTimeout(goTop, 60); setTimeout(goTop, 260);
                } catch (e) {}

                if (window.NFGhostV2) {
                    window.NFGhostV2.updateGhostLeaderboard(quizKey, score, avgTime);
                    window.NFGhostV2.renderGhostModeSelector(quizKey, document.getElementById('ghostV2Container'));
                }

                if (window.db && currentUser !== 'Unknown') { 
                    window.set(window.ref(window.db, 'scores/' + currentUser + '/' + currentSaveKey + '/' + Date.now()), { score: score, total: currentQuestions.length, time: new Date().toISOString() }); 
                    
                    // تذاكر الموسم: إضافة نقاط (نضرب السكور في 2)
                    if (window.NFSeasonPass) {
                        window.NFSeasonPass.addSeasonXP(score * 2);
                    }
                    
                    if (!activeBoosts.ghost_mode) {
                        window.set(window.ref(window.db, 'leaderboard/' + currentUser + '/' + currentSaveKey + '/' + Date.now()), { score: lbScore, total: currentQuestions.length, time: new Date().toISOString() }); 
                    }
                    
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp')).then(snap => { 
                        let xp = snap.exists() ? snap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/xp'), xp + xpGain); 
                    }); 
                    
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/coins')).then(coinSnap => {
                        let currentCoins = coinSnap.exists() ? coinSnap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/coins'), currentCoins + coinGain);
                    });

                    // win / loss counters — same line the confetti already uses:
                    // more than half the questions right counts as a win
                    const roundWin = score > (currentQuestions.length / 2);
                    runTransaction(window.ref(window.db, 'users_data/' + currentUser + '/stats/' + (roundWin ? 'quizWins' : 'quizLosses')), (cur) => (Number(cur) || 0) + 1)
                        .catch(e => console.warn('stat write failed', e));

                    if (gemGain > 0) {
                        runTransaction(window.ref(window.db, 'users_data/' + currentUser + '/gems'), (cur) => (Number(cur) || 0) + gemGain)
                            .catch(e => console.warn('gem award failed', e));
                    }

                    window.push(window.ref(window.db, 'activity_feed'), { user: currentUser, action: "أنهى", detail: "كويز " + (quizKey.toUpperCase()) + " بنتيجة " + score, time: Date.now() });

                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/team')).then(teamSnap => {
                        if (teamSnap.exists()) {
                            const playerTeam = teamSnap.val();
                            window.get(window.ref(window.db, 'teams/' + playerTeam)).then(currentScoreSnap => {
                                let currentScore = currentScoreSnap.exists() ? currentScoreSnap.val() : 0;
                                window.set(window.ref(window.db, 'teams/' + playerTeam), currentScore + score);
                            });
                        }
                    });

                    window.push(window.ref(window.db, 'users_data/' + currentUser + '/history'), {
                        title: "أنهى كويز: " + quizKey.toUpperCase(), description: "بنتيجة " + score + " من " + currentQuestions.length, time: Date.now()
                    });
                    
                    const today = new Date().toDateString();
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/lastPlay')).then(snap => {
                        let lastPlay = snap.exists() ? snap.val() : null; let currentStreak = 0;
                        window.get(window.ref(window.db, 'users_data/' + currentUser + '/streak')).then(s => { currentStreak = s.exists() ? s.val() : 0; });
                        if (lastPlay !== today) {
                            let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
                            if (lastPlay === yesterday.toDateString()) { currentStreak++; } else { currentStreak = 1; }
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/streak'), currentStreak);
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/lastPlay'), today);
                            let bonusXP = currentStreak * 5; 
                            window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp')).then(xpSnap => {
                                let xp = xpSnap.exists() ? xpSnap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/xp'), xp + bonusXP);
                                showToastMessage(`ستريك ${currentStreak} أيام! خدت ${bonusXP} XP مكافأة!`);
                            });
                        }
                    });

                    if (isSpeedrun) {
                        const totalTime = Math.floor((Date.now() - startTime) / 1000);
                        window.push(window.ref(window.db, 'speedrun_scores'), { user: currentUser, quiz: quizKey, score: score, total: currentQuestions.length, time: totalTime, date: Date.now() });
                        window.get(window.ref(window.db, 'users_data/' + currentUser + '/speedruns_played')).then(snap => {
                            let sr = snap.exists() ? snap.val() : 0;
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/speedruns_played'), sr + 1);
                        });
                        showToastMessage(`أنهيت السبيد ران في ${totalTime} ثانية!`);
                    }
                    
                    window.set(window.ref(window.db, 'users_data/' + currentUser + '/persona'), persona);

                    // ضرب الزعيم العالمي
                    if (!isChallengeMode && !isSpeedrun) {
                        sendDamageToBoss(score);
                    }

                    // DAILY QUESTS TRACKING — بعد حفظ كل حاجة
                    if (window.NFDailyQuests) {
                        try {
                            window.NFDailyQuests.trackProgress('play_count', 1);
                            window.NFDailyQuests.trackProgress('correct_count', score);
                            window.NFDailyQuests.trackProgress('unique_quizzes', 1, { quizKey });
                            window.NFDailyQuests.trackProgress('coins_earned', coinGain);
                            if (score === currentQuestions.length) {
                                window.NFDailyQuests.trackProgress('perfect_quiz', 1);
                            }
                            if (isSpeedrun) {
                                window.NFDailyQuests.trackProgress('speedrun_count', 1);
                            }
                        } catch(e) { console.warn('Quest tracking error:', e); }
                    }
                }

                document.body.addEventListener('click', function playVoiceOnce() {
                    speakText(activeLang === 'ar' ? `أنت ${persona.replace(/[^\u0600-\u06FF\s]/g, '')}. ${personaDesc}` : `You are ${persona}. ${personaDesc}`, activeLang);
                    document.body.removeEventListener('click', playVoiceOnce);
                }, { once: true });

                document.dispatchEvent(new CustomEvent('nf:quiz-complete', {
                    detail: { score, total: currentQuestions.length, isSpeedrun }
                }));

                // ---- duel: the comparison slot fills the moment the opponent finishes ----
                if (isChallengeMode && myRoomCode) {
                    try {
                        const duelTotal = currentQuestions.length || 1;
                        const cmp = document.getElementById('nfChallengeResult');
                        const waitingText = activeLang === 'en'
                            ? 'Waiting for your opponent to finish...'
                            : 'في انتظار ما يخلص خصمك...';
                        if (cmp) cmp.innerHTML = '<div class="nf-duel-waiting">' + waitingText + '</div>';
                        const updateData = {};
                        if (myRole === 'player1') updateData.player1_score = score;
                        else updateData.player2_score = score;
                        window.update(window.ref(window.db, 'rooms/' + myRoomCode), updateData).then(() => {
                            window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), (snapshot) => {
                                const data = snapshot.val();
                                if (!data) return;
                                if (typeof data.player1_score === 'number' && typeof data.player2_score === 'number') {
                                    const myScore = myRole === 'player1' ? data.player1_score : data.player2_score;
                                    const opScore = myRole === 'player1' ? data.player2_score : data.player1_score;
                                    const opName = (myRole === 'player1' ? data.player2_name : data.player1_name)
                                        || (activeLang === 'en' ? 'Opponent' : 'الخصم');
                                    if (myScore > opScore && window.NFDailyQuests) {
                                        try { window.NFDailyQuests.trackProgress('challenge_win', 1); } catch (e) {}
                                    }
                                    try {
                                        if (window.NFChallengeLink && window.NFChallengeLink.setDuel) {
                                            window.NFChallengeLink.setDuel(opName, opScore, duelTotal);
                                            window.NFChallengeLink.onResult(myScore, duelTotal);
                                        }
                                    } catch (e) {}
                                    try { window.remove(window.ref(window.db, 'rooms/' + myRoomCode)); } catch (e) {}
                                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                                }
                            });
                        });
                    } catch (e) {}
                }
            }
        }

        window.shareResult = function(platform) { 
            const activeLang = localStorage.getItem('lang') || 'ar';
            const quizName = currentSaveKey.split('_')[0].toUpperCase(); 
            const text = activeLang === 'en' ? `I scored ${score}/${currentQuestions.length} on the ${quizName} quiz on Plot Twist. Can you beat my score?` : `حصلت على ${score}/${currentQuestions.length} في كويز ${quizName} على Plot Twist. تقدر تكسر رقمي؟`; 
            const url = window.location.href; const encodedText = encodeURIComponent(text); const encodedUrl = encodeURIComponent(url); 
            if (platform === 'whatsapp') window.open(`https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`, '_blank'); 
            else if (platform === 'telegram') window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, '_blank'); 
            else if (platform === 'facebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank'); 
            else if (platform === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, '_blank'); 
            else if (platform === 'native' && navigator.share) navigator.share({ title: 'Plot Twist', text: text, url: url }).catch(console.error); 
            else dlg.alert(activeLang === 'en' ? "Sharing is not supported." : "المشاركة غير مدعومة."); 
        };

        window.startGhostQuiz = function() { 
            current = 0; let ghostScore = 0; let activeLang = localStorage.getItem('lang') || 'ar';
            const helperBtn = document.getElementById('quizHelperBtn');
            const helperPanel = document.getElementById('quizHelperPanel');
            if (helperBtn) helperBtn.style.display = 'none';
            if (helperPanel) helperPanel.style.display = 'none';
            
            document.getElementById('question').innerHTML = `<h2 style="color:var(--blue); text-align:center;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg> ${activeLang === 'en' ? 'Ghost Mode' : 'وضع الشبح'}</h2><p style="text-align:center; color:#aaa;">${activeLang === 'en' ? 'Answer before your ghost!' : 'جاوب قبل الشبح بتاعك!'}</p>`;
            document.getElementById('options').innerHTML = ''; document.getElementById('next').style.display = 'none'; document.getElementById('score').innerText = ''; document.getElementById('backBtn').style.display = 'none'; document.getElementById('timer').style.display = 'none';
            let ghostInterval;
            function runGhost() {
                if (current >= currentQuestions.length) {
                    clearInterval(ghostInterval);
                    document.getElementById('question').innerHTML = `<div style="text-align:center; padding:20px;"><h2 style="color:var(--blue); font-size:36px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg> ${activeLang === 'en' ? 'Ghost Mode Over!' : 'انتهى وضع الشبح!'}</h2><p style="font-size:22px;">${activeLang === 'en' ? 'Your Score' : 'نتيجتك'}: ${ghostScore} / ${currentQuestions.length}</p><button onclick="location.reload()" style="margin-top:20px; padding:12px 30px; background:#0088cc; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:18px;">${activeLang === 'en' ? 'Play Again' : 'العب تاني'}</button></div>`;
                    document.getElementById('options').innerHTML = ''; return;
                }
                let currentGhostTime = ghostTimes[current] !== undefined ? ghostTimes[current] : 20; if (currentGhostTime <= 0) currentGhostTime = 1;
                const q = currentQuestions[current]; let qText = activeLang === 'ar' ? q.q_ar : q.q_en; if (!qText) qText = q.q_en; let opts = activeLang === 'ar' ? q.options_ar : q.options_en; if (!opts) opts = q.options_en;
                document.getElementById('question').innerHTML = `<div style="text-align:center; padding:20px;"><p style="font-size:14px; color:#aaa;">${activeLang === 'en' ? 'Ghost Time:' : 'وقت الشبح:'} <span id="ghostTimer" style="color:var(--blue); font-weight:bold;">${currentGhostTime}</span>s</p><h3 style="font-size:22px; margin:10px 0;">${qText}</h3></div>`;
                const optEl = document.getElementById('options'); optEl.innerHTML = ''; let optionsWithAnswers = opts.map((opt, index) => ({ text: opt, isCorrect: index === q.answer })); optionsWithAnswers.sort(() => Math.random() - 0.5); let answeredGhost = false;
                optionsWithAnswers.forEach((opt, displayIndex) => {
                    const div = document.createElement('div');
                    div.className = 'option answer-option';
                    decorateAnswerOption(div, displayIndex);
                    div.innerText = opt.text;
                    div.onclick = () => {
                        if (answeredGhost) return; answeredGhost = true; clearInterval(ghostInterval);
                        if (opt.isCorrect) { ghostScore++; div.classList.add('correct'); confetti({ particleCount: 20, spread: 50, origin: { y: 0.6 } }); } else { div.classList.add('wrong'); document.getElementById('playScreen').classList.add('screen-glitch'); setTimeout(() => document.getElementById('playScreen').classList.remove('screen-glitch'), 400); }
                        document.querySelectorAll('.option').forEach(o => { if (o.innerText === opts[q.answer]) o.classList.add('correct'); });
                        setTimeout(() => { current++; runGhost(); }, 1500);
                    };
                    optEl.appendChild(div);
                });
                let timer = currentGhostTime;
                ghostInterval = setInterval(() => {
                    timer--; const timerEl = document.getElementById('ghostTimer'); if (timerEl) timerEl.innerText = timer;
                    if (timer <= 0) {
                        clearInterval(ghostInterval);
                        if (!answeredGhost) {
                            answeredGhost = true; document.querySelectorAll('.option').forEach(o => o.classList.add('disabled')); document.querySelectorAll('.option').forEach(o => { if (o.innerText === opts[q.answer]) o.classList.add('correct'); });
                            showToastMessage(`${activeLang === 'en' ? 'Ghost answered first!' : 'الشبح جاوب الأول!'}`);
                            setTimeout(() => { current++; runGhost(); }, 1500);
                        }
                    }
                }, 1000);
            }
            setTimeout(runGhost, 1000);
        }

        async function showResumePrompt() {
          let prog = loadProgress();
          
          if (currentUser !== 'Unknown' && window.db) {
              try {
                  const dbProgSnap = await window.get(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`));
                  if (dbProgSnap.exists()) {
                      const dbProg = dbProgSnap.val();
                      if (!prog || dbProg.savedAt > prog.savedAt) {
                          prog = dbProg;
                          localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
                      }
                  }
              } catch(e) { console.log('Firebase fetch progress failed', e); }
          }

          if (!prog) return;
          // The saved position is the first question: there is nothing to resume.
          if (Number(prog.current) === 0) return;
          document.querySelectorAll('.resume-notice, .resume-box').forEach(b => b.remove());
          const box = document.createElement('div');
          box.className = 'resume-notice';
          box.setAttribute('role', 'status');
          box.innerHTML = `
            <span class="resume-notice-text">\u0639\u0646\u062f\u0643 \u062a\u0642\u062f\u0645 \u0645\u062d\u0641\u0648\u0638 (\u0633\u0624\u0627\u0644 ${prog.current + 1})</span>
            <span class="resume-notice-actions">
              <button type="button" class="resume-notice-btn resume-notice-primary" onclick="window._resumeQuiz()">\u0643\u0645\u0644</button>
              <button type="button" class="resume-notice-btn resume-notice-ghost" onclick="window._discardSavedProgress(this)">\u062c\u062f\u064a\u062f</button>
            </span>`;
          const anchor = document.getElementById('main-title') || document.querySelector('#selectionScreen h1');
          if (anchor && anchor.parentElement) anchor.insertAdjacentElement('afterend', box);
          else {
            const screen = document.getElementById('selectionScreen');
            if (screen) screen.prepend(box); else document.body.prepend(box);
          }
        }

        window._discardSavedProgress = function (btn) {
          const notice = btn && btn.closest ? btn.closest('.resume-notice') : null;
          if (notice) notice.remove();
          try { localStorage.removeItem(PROGRESS_KEY); } catch (e) {}
          if (window.remove && window.ref && window.db) {
            try { window.remove(window.ref(window.db, 'users_data/' + currentUser + '/progress/' + quizKey)); } catch (e) {}
          }
        }

        function getQuestionsForSavedProgress(prog) {
          if (Array.isArray(prog.questions) && prog.questions.length) return [...prog.questions];

          const savedKey = typeof prog.currentSaveKey === 'string' ? prog.currentSaveKey : String(quizKey);
          const baseKey = String(quizKey);
          const normalizedSavedKey = savedKey.toLowerCase();
          const normalizedBaseKey = baseKey.toLowerCase();
          let sourceQuestions = [];
          if (normalizedSavedKey === normalizedBaseKey) {
            sourceQuestions = quizData.part1 || quizData.comprehensive || quizData.all || [];
          } else if (normalizedSavedKey.startsWith(`${normalizedBaseKey}_`)) {
            const part = savedKey.slice(baseKey.length + 1);
            if (part === 'all') sourceQuestions = quizData.comprehensive || quizData.all || quizData.part1 || [];
            else if (partsList && partsList[part]) sourceQuestions = partsList[part];
          }

          const questions = [...sourceQuestions];
          const fragments = typeof prog.questionsHash === 'string' ? prog.questionsHash.split('|').filter(Boolean) : [];
          const used = new Set();
          const ordered = [];
          fragments.forEach((fragment, fragmentIndex) => {
            const matchIndex = questions.findIndex((question, index) => {
              if (used.has(index)) return false;
              const text = (question.q_ar || question.q_en || '').substring(0, 20);
              return text === fragment || (fragmentIndex === fragments.length - 1 && fragment.length < 20 && text.startsWith(fragment));
            });
            if (matchIndex >= 0) {
              used.add(matchIndex);
              ordered.push(questions[matchIndex]);
            }
          });
          return ordered.concat(questions.filter((_, index) => !used.has(index)));
        }

        window._resumeQuiz = () => {
          const prog = loadProgress();
          if (!prog) return;
          const restoredQuestions = getQuestionsForSavedProgress(prog);
          if (!restoredQuestions.length) return;
          currentSaveKey = typeof prog.currentSaveKey === 'string' ? prog.currentSaveKey : quizKey;
          currentQuestions = restoredQuestions;
          current = prog.current;
          score = prog.score || 0;
          document.querySelectorAll('.resume-notice, .resume-box').forEach(b => b.remove());
          document.getElementById('selectionScreen').style.display = 'none';
          document.getElementById('playScreen').style.display = 'block';
          mountQuizPresentation();
          loadQuestion();
        };

        if (storyLaunchPart) {
            // From a story stage: straight into the quiz, after a short "استعد" countdown.
            setTimeout(() => {
                showReadyCountdown(() => window.startGame(storyLaunchPart, { skipReadySpeech: true }));
            }, 250);
        }

        setTimeout(showResumePrompt, 500);

        window.addEventListener('pagehide', function() {
            if (voiceRecognition) {
                try { voiceRecognition.abort(); } catch(e) {}
            }
            if (timerInterval) clearInterval(timerInterval);
            if (currentFreezeTick) clearInterval(currentFreezeTick);
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        });
    } catch (e) {
        console.error("Critical Error in initQuiz:", e);
        dlg.alert("حدث خطأ في تحميل الكويز: " + e.message);
    }
}

/* ================= NF Challenge Link (async 1v1 by score) ================= */
;(function () {
    try {
        document.documentElement.setAttribute('data-nfcl','1');
        const params = new URLSearchParams(location.search);
        let chName = (params.get('ch') || '').trim().slice(0, 24);
        let chScore = parseInt(params.get('sc'), 10);
        let chTotal = parseInt(params.get('t'), 10);
        let hasChallenge = !!(chName && !isNaN(chScore));
        const isEN = (localStorage.getItem('lang') || 'ar') === 'en';

        // ?room=CODE : the friend opening a challenge link lands in that room's lobby
        const roomCode = (params.get('room') || '').trim().toUpperCase();
        if (roomCode) {
            const enterRoom = function () {
                try {
                    const inp = document.getElementById('roomCodeInput');
                    if (inp) inp.value = roomCode;
                    const modal = document.getElementById('challengeModal');
                    if (modal) modal.style.display = 'flex';
                    const opts = document.getElementById('roomOptions'); if (opts) opts.style.display = 'none';
                    const waiting = document.getElementById('waitingRoom'); if (waiting) waiting.style.display = 'none';
                    if (document.getElementById('nfInviteRow')) document.getElementById('nfInviteRow').remove();
                    if (typeof window.joinRoom === 'function' && !window.__nfAutoJoined) {
                        window.__nfAutoJoined = true;
                        setTimeout(async function () {
                            try {
                                const snap = await window.get(window.ref(window.db, 'rooms/' + roomCode));
                                const data = snap.val();
                                if (!data) {
                                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                                    return;
                                }
                                if (data.status === 'playing') {
                                    // reloading mid-duel lands back in the same room, on the same question
                                    const me = currentUser || '';
                                    myRoomCode = roomCode;
                                    myRole = (data.player2_name && data.player2_name === me) ? 'player2' : (data.player1_name === me ? 'player1' : 'player2');
                                    isChallengeMode = true;
                                    try { localStorage.setItem('activeRoomCode', roomCode); } catch (e) {}
                                    window.__nfPendingOrder = data.questions || null;
                                    const m = document.getElementById('challengeModal');
                                    if (m) m.style.display = 'none';
                                    if (window.nfDuelClose) window.nfDuelClose();
                                    window.startGame('challenge');
                                    return;
                                }
                                window.joinRoom();
                            } catch (e) {}
                        }, 400);
                    }
                } catch (e) {}
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enterRoom);
            else setTimeout(enterRoom, 0);
        }

        function myName() {
            let n = '';
            try { n = (localStorage.getItem('loggedInUser') || '').trim(); } catch (e) {}
            return n || (isEN ? 'Player' : 'لاعب');
        }

        function quizPageUrl(name, score, total) {
            const u = new URL(location.href);
            u.search = '';
            u.hash = '';
            u.searchParams.set('ch', name);
            u.searchParams.set('sc', String(score));
            if (total) u.searchParams.set('t', String(total));
            return u.toString();
        }

        let lastScore = 0, lastTotal = 0;

        window.NFChallengeLink = {
            hasChallenge: hasChallenge,
            setDuel: function (name, score, total) {
                chName = (name || '').trim().slice(0, 24);
                chScore = (typeof score === 'number') ? score : parseInt(score, 10);
                chTotal = total;
                hasChallenge = !!(chName && !isNaN(chScore));
                this.hasChallenge = hasChallenge;
                return hasChallenge;
            },
            challenger: chName,
            score: chScore,
            total: chTotal,

            share: function (score, total) {
                const s = (typeof score === 'number') ? score : lastScore;
                const t = (typeof total === 'number') ? total : lastTotal;
                // the friend must land in a live 1v1 room, not on a score card:
                // the code is made here (synchronously, so the clipboard keeps the click gesture)
                // and the room is written to Firebase right after.
                let code = '';
                try { if (window.nfNewRoomCode) code = window.nfNewRoomCode(); } catch (e) {}
                const u = new URL(location.href);
                u.search = ''; u.hash = '';
                if (code) u.searchParams.set('room', code);
                u.searchParams.set('ch', myName());
                if (typeof s === 'number' && !isNaN(s)) u.searchParams.set('sc', String(s));
                if (t) u.searchParams.set('t', String(t));
                const url = u.toString();
                const ok = function () {
                    try { showToastMessage(isEN ? 'Challenge link copied! Send it to your friend.' : 'لينك التحدي اتكوبى! ابعته لصاحبك'); }
                    catch (e) { dlg.alert(url); }
                };
import { getDatabase, ref, set, onValue, update, get, remove, push, runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
// استدعاء الزعيم العالمي
import { sendDamageToBoss } from './world_boss.js';
import './quiz-cinematic.js';
// المهام اليومية والأسبوعية
import './features/daily-quests.js';
// تذاكر الموسم (Season Pass)
import './features/season-pass.js';
// the quiz's sound switch (mute) and the site's own dialog (no browser popups)
import './assets/ui/pt-sound.js';
import './assets/ui/pt-dialog.js';

/* the site's own dialog (assets/ui/pt-dialog.js), with the browser box kept
   only as a last resort if that file fails to load */
const dlg = {
    alert: function (msg, opts) { return window.ptAlert ? window.ptAlert(msg, opts) : Promise.resolve(alert(msg)); },
    confirm: function (msg, opts) { return window.ptConfirm ? window.ptConfirm(msg, opts) : Promise.resolve(confirm(msg)); },
    prompt: function (msg, def, opts) { return window.ptPrompt ? window.ptPrompt(msg, def, opts) : Promise.resolve(prompt(msg, def)); }
};

const firebaseConfig = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const app = initializeApp(firebaseConfig); const db = getDatabase(app);

window.db = db; window.ref = ref; window.set = set; window.onValue = onValue; window.update = update; window.get = get; window.remove = remove; window.push = push;

let startTime = 0; 

window.startGame = function() {
    console.error("انتظر ثانية، الكويز لسه بيحمل...");
    dlg.alert("جاري تحميل الكويز، برجاء الانتظار ثانية واحدة...");
};

function setupStars() {
    const container = document.getElementById('stars-bg');
    if(!container) return;
    for (let i = 0; i < 50; i++) { let star = document.createElement('div'); star.className = 'star'; star.style.left = Math.random() * 100 + '%'; star.style.top = Math.random() * 100 + '%'; let size = Math.random() * 3 + 1; star.style.width = size + 'px'; star.style.height = size + 'px'; star.style.animationDuration = (Math.random() * 3 + 2) + 's'; star.style.animationDelay = Math.random() * 2 + 's'; container.appendChild(star); }
    for (let i = 0; i < 20; i++) { let star = document.createElement('div'); star.className = 'falling-star'; star.style.left = Math.random() * 100 + '%'; star.style.top = '-10px'; let duration = Math.random() * 10 + 5; star.style.animationDuration = duration + 's'; star.style.animationDelay = Math.random() * 5 + 's'; container.appendChild(star); }
}

function showToastMessage(msg) {
    let container = document.getElementById('custom-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-toast-container';
        container.style.cssText = 'position:fixed; top:20px; right:20px; z-index:9999; display:flex; flex-direction:column; gap:10px;';
        document.body.appendChild(container);
    }
    let toast = document.createElement('div');
    toast.style.cssText = 'background:#111; border-right:5px solid #ff3333; color:#fff; padding:15px 20px; border-radius:8px; box-shadow:0 5px 15px rgba(0,0,0,0.5); font-weight:bold; font-family:Cairo, sans-serif; display:flex; align-items:center; gap:8px; animation: slideIn 0.3s forwards; direction: rtl;';
    toast.innerHTML = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function speakText(text, lang) {
    if (window.ptSound && window.ptSound.isMuted()) return;
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        let utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang === 'en' ? 'en-US' : 'ar-EG';
        utterance.rate = 1.0; utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }
}

function injectHelperStyles() {
    if (document.getElementById('quizHelperStyles')) return;
    const style = document.createElement('style');
    style.id = 'quizHelperStyles';
    style.innerText = `
        #quizHelperBtn { position: fixed; bottom: 20px; right: 20px; z-index: 1000; background: linear-gradient(135deg, #8b0000, #ff3333); color: #fff; border: 2px solid #fff; width: 60px; height: 60px; border-radius: 50%; font-size: 24px; cursor: pointer; box-shadow: 0 5px 20px rgba(255,51,51,0.6); font-weight: bold; transition: 0.3s; font-family: Cairo, sans-serif; }
        #quizHelperBtn:hover { transform: scale(1.1); box-shadow: 0 8px 30px rgba(255,51,51,0.9); }
        #quizHelperBtn.loading { opacity: 0.6; cursor: wait; }
        #quizHelperBtn .count-bubble { position: absolute; top: -5px; right: -5px; background: #ffd700; color: #000; border-radius: 50%; width: 22px; height: 22px; font-size: 12px; display: flex; align-items: center; justify-content: center; font-weight: 900; border: 2px solid #fff; }
        #quizHelperPanel { position: fixed; bottom: 90px; right: 20px; z-index: 1001; background: #111; border: 2px solid #ff3333; border-radius: 15px; padding: 15px; width: 280px; max-height: 70vh; overflow-y: auto; display: none; box-shadow: 0 10px 40px rgba(0,0,0,0.8); direction: rtl; font-family: Cairo, sans-serif; }
        #quizHelperPanel h3 { color: #ff3333; margin: 0 0 10px 0; font-size: 18px; text-align: center; border-bottom: 1px solid #333; padding-bottom: 8px; }
        #quizHelperPanel .helper-empty { color: #aaa; text-align: center; padding: 20px; font-size: 14px; }
        #quizHelperPanel .helper-empty a { color: #ffd700; text-decoration: underline; }
        #quizHelperPanel .helper-loading { color: #00bcd4; text-align: center; padding: 20px; font-size: 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .helper-spinner { width: 30px; height: 30px; border: 3px solid #333; border-top-color: #00bcd4; border-radius: 50%; animation: helperSpin 0.8s linear infinite; }
        @keyframes helperSpin { to { transform: rotate(360deg); } }
        .helper-item { display: flex; justify-content: space-between; align-items: center; width: 100%; padding: 10px; margin-bottom: 6px; background: #222; color: #fff; border: 1px solid #444; border-radius: 8px; cursor: pointer; font-family: Cairo, sans-serif; font-size: 14px; transition: 0.2s; text-align: right; }
        .helper-item:hover { background: #333; border-color: #ff3333; }
        .helper-item:disabled { opacity: 0.4; cursor: not-allowed; }
        .helper-item .h-left { display: flex; align-items: center; gap: 8px; }
        .helper-item .h-right { background: #ff0000; border-radius: 10px; padding: 2px 8px; font-size: 12px; font-weight: bold; }
        .helper-item.active-boost { border-color: #4caf50; background: rgba(76,175,80,0.15); }
        .helper-close { width: 100%; padding: 8px; margin-top: 5px; background: #333; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-family: Cairo, sans-serif; font-weight: bold; }
        .boost-indicator { position: fixed; top: 15px; left: 15px; z-index: 1000; background: rgba(0,0,0,0.85); border: 2px solid #ffd700; color: #ffd700; padding: 8px 15px; border-radius: 20px; font-family: Cairo, sans-serif; font-weight: bold; font-size: 13px; display: none; }
        
        #voice-controls { display: flex; justify-content: center; gap: 10px; margin-top: 20px; flex-wrap: wrap; }
        .vc-btn { padding: 12px 25px; border: none; border-radius: 25px; font-family: 'Cairo'; font-weight: bold; cursor: pointer; font-size: 16px; transition: 0.3s; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 10px rgba(0,0,0,0.3); }
        .vc-btn.voice { background: var(--accent); color: #fff; }
        .vc-btn.voice.listening { background: #ff0000; animation: pulseMic 1s infinite alternate; }
        @keyframes pulseMic { from { transform: scale(1); } to { transform: scale(1.05); box-shadow: 0 0 20px #ff0000; } }
    `;
    document.head.appendChild(style);
}

/* ── Story mode: the part each story stage plays ──
   story.html links every stage as `<file>?story=<chapterId>&stage=<stageIndex>` (0-based),
   so the quiz page can open straight on that stage's part instead of the part picker.
   This mirrors STORY_CHAPTERS in features/story-mode.js (chapter id → part per stage, in order);
   keep the two in sync if a chapter's stages change there. */
const STORY_STAGE_PARTS = {
  ch1_horror:   ['part1', 'part1', 'part1', 'part1'],   // Annabelle · The Conjuring · The Nun · FNAF
  ch2_action:   ['part6', 'part3', 'part1', 'part1'],   // Spider-Man (part 6) · Avengers (part 3) · Venom · Squid Game
  ch3_egyptian: ['all', 'all', 'all', 'all'],           // El Harifa · Barshama · Beit El Ruby · Ahmed Wa Ahmed
  ch4_mystery:  ['part1', 'part1', 'part1'],            // Wednesday · Knives Out · The Blue Elephant
  ch5_scifi:    ['part1', 'part1']                      // Avatar · Maze Runner
};

window.initQuiz = function(config) {
    try {
        const { title, quizKey, quizData, hasParts, partsList } = config;
        let currentLang = localStorage.getItem('lang') || 'ar';
        let highestScore = 0; 
        let currentSaveKey = quizKey;
        let currentQuestions = []; let current = 0, score = 0, answered = false, timerInterval = null, timeLeft = 20;
        let twistType = null, twistsUsed = 0, allInStake = 0, twistDismissPromise = null;
        let isChallengeMode = false; let isSpeedrun = false; let myRoomCode = null; let myRole = null;
        let ghostTimes = []; let playerAnswers = [];
        
        let userInventory = {};
        let inventoryLoaded = false;
        let inventoryLoadPromise = null;
        let secondChanceActive = false;
        let isFrozen = false;
        let isPaused = false;
        let timerStoppedByItem = false;
        let currentFreezeTick = null;
        const activeBoosts = { double_xp: false, double_coins: false, double_lb: false, ghost_mode: false };
        const itemMeta = {
            freeze10: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="13.6" r="7.4"/><path d="M12 13.6V9.8"/><path d="M9.6 2.6h4.8"/><path d="M12 2.6v2.4"/><path d="m17.9 7.2 1.5-1.5"/></svg>', name: 'تجميد 10ث' }, freeze20: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="13.6" r="7.4"/><path d="M12 13.6V9.8"/><path d="M9.6 2.6h4.8"/><path d="M12 2.6v2.4"/><path d="m17.9 7.2 1.5-1.5"/></svg>', name: 'تجميد 20ث' },
            add10: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/></svg>', name: 'إضافة 10ث' }, add30: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/></svg>', name: 'إضافة 30ث' },
            stop_timer: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.8"/><rect x="9.2" y="9.2" width="5.6" height="5.6" rx="1"/></svg>', name: 'إيقاف العداد' }, fifty: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="6.6" cy="17.6" r="2.6"/><circle cx="6.6" cy="6.4" r="2.6"/><path d="m8.8 8.2 11.2 11.2"/><path d="m8.8 15.8 11.2-11.2"/></svg>', name: '50/50' },
            skip: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="m5.4 4.8 9.4 7.2-9.4 7.2z"/><path d="M18.6 4.8v14.4"/></svg>', name: 'تخطي' }, hint_half: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 18.2h5.2"/><path d="M10.4 21h3.2"/><path d="M12 3.2a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2h5.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.2z"/></svg>', name: 'تلميح' },
            reveal: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M2.6 12S6.2 5.6 12 5.6 21.4 12 21.4 12 17.8 18.4 12 18.4 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="3.1"/></svg>', name: 'إظهار' }, second_chance: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><circle cx="8.6" cy="8.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.1" fill="currentColor" stroke="none"/></svg>', name: 'فرصة تانية' },
            double_xp: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M11 3.2a.9.9 0 0 1 1.7 0l1 4.4a2 2 0 0 0 1.5 1.5l4.4 1a.9.9 0 0 1 0 1.7l-4.4 1a2 2 0 0 0-1.5 1.5l-1 4.4a.9.9 0 0 1-1.7 0l-1-4.4a2 2 0 0 0-1.5-1.5l-4.4-1a.9.9 0 0 1 0-1.7l4.4-1a2 2 0 0 0 1.5-1.5z"/><path d="M18.6 3v3.2"/><path d="M20.2 4.6h-3.2"/></svg>', name: 'مضاعف XP' }, double_coins: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 3h5.2l-1.4 3.2h-2.4z"/><path d="M7.8 6.2h8.4l1.8 4.2a7 7 0 0 1-6 10h-.1a7 7 0 0 1-6-10z"/></svg>', name: 'مضاعف كوينز' },
            double_lb: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M8 4h8v4.6a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.4A3.2 3.2 0 0 0 8 10"/><path d="M16 5.4h2.6v1.4A3.2 3.2 0 0 1 16 10"/><path d="M12 12.6V17"/><path d="M8.4 20.4h7.2l-.8-3.4H9.2z"/></svg>', name: 'مضاعف ليدربورد' }, ghost_mode: { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg>', name: 'وضع الشبح' },
            /* owned, but not usable inside a quiz: named here so the panel lists
               them in Arabic instead of printing the raw id */
            shield: { icon: '', name: 'درع الحماية' }, fix_streak: { icon: '', name: 'إصلاح الستريك' }, team_boost: { icon: '', name: 'دعم التيم' },
            box_bronze: { icon: '', name: 'صندوق برونزي' }, box_silver: { icon: '', name: 'صندوق فضي' }, box_gold: { icon: '', name: 'صندوق ذهبي' },
            box_diamond: { icon: '', name: 'صندوق ألماسي' }, box_legendary: { icon: '', name: 'صندوق أسطوري' },
            starter_bundle: { icon: '', name: 'حزمة المبتدئين' }, survival_kit: { icon: '', name: 'حقيبة النجاة' },
            speed_demon: { icon: '', name: 'شيطان السرعة' }, ultimate_pack: { icon: '', name: 'الحزمة المطلقة' }
        };
        const timeQuestionItems = ['freeze10','freeze20','add10','add30','stop_timer','fifty','skip','hint_half','reveal'];
        /* the items useItem() can actually act on inside a quiz. Everything else
           an account owns (shields, boxes, bundles, team boosts) still belongs in
           the panel, but tapping it must never consume it. */
        const usableInQuizItems = ['freeze10','freeze20','add10','add30','stop_timer','fifty','skip','hint_half','reveal','second_chance','double_xp','double_coins','double_lb','ghost_mode'];
        const boostItems = ['double_xp','double_coins','double_lb','ghost_mode'];
        
        const urlParams = new URLSearchParams(window.location.search);
        const roomCodeFromUrl = urlParams.get('room');
        const roleFromUrl = urlParams.get('role');

        // Arriving from a story stage (?story=<chapterId>&stage=<index>): the player already
        // chose there, so start that stage's part instead of showing the part picker.
        let storyLaunchPart = null;
        const storyChapterId = (urlParams.get('story') || '').trim();
        const storyStageRaw = urlParams.get('stage');
        if (storyChapterId && storyStageRaw !== null && storyStageRaw !== '' && !roomCodeFromUrl) {
            const stageIndex = parseInt(storyStageRaw, 10);
            const stageParts = STORY_STAGE_PARTS[storyChapterId];
            const mappedPart = stageParts && stageIndex >= 0 ? stageParts[stageIndex] : null;
            if (mappedPart) {
                const partQuestions = mappedPart === 'all'
                    ? (quizData.comprehensive || quizData.all || quizData.part1)
                    : (partsList && partsList[mappedPart]);
                if (partQuestions && partQuestions.length) storyLaunchPart = mappedPart;
            }
        }
        
        if (roomCodeFromUrl) {
            myRoomCode = roomCodeFromUrl;
            myRole = roleFromUrl || 'player2';
            isChallengeMode = true;
            localStorage.setItem('activeRoomCode', myRoomCode);
            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));
        }
        
        const currentUser = (localStorage.getItem('loggedInUser') || 'Unknown').trim();
        const sndCorrect = new Audio('sounds/click.mp3'); sndCorrect.preload = 'auto'; sndCorrect.load();
        const sndWrong = new Audio('sounds/scare.mp3'); sndWrong.preload = 'auto'; sndWrong.load();
        const sndTick = new Audio('sounds/click.mp3'); sndTick.preload = 'auto'; sndTick.load();
        
        function playSound(sound) {
            if (!sound) return;
            if (window.ptSound && window.ptSound.isMuted()) return;
            sound.currentTime = 0; sound.play().catch(e => {});
        }

        if (localStorage.getItem('theme') === 'light') { document.body.classList.add('light-mode'); }
        setupStars();
        applyLangOnLoad();
        injectHelperStyles();

        if (!document.querySelector('link[rel="manifest"]')) {
          const l = document.createElement('link');
          l.rel = 'manifest'; l.href = 'manifest.json'; document.head.appendChild(l);
        }

        const PROGRESS_KEY = `quiz_progress_${quizKey}`;

        function saveProgress() {
          if (current >= currentQuestions.length) return clearProgress();
          const prog = {
            current, score,
            questionsHash: currentQuestions.map(q => (q.q_ar || q.q_en || '').substring(0, 20)).join('|').substring(0, 200),
            questions: currentQuestions,
            savedAt: Date.now(),
            currentSaveKey
          };
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));          
          if (currentUser !== 'Unknown' && window.db) {
              window.set(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`), prog).catch(() => {});
          }
        }

        function loadProgress() {
          try {
            const raw = localStorage.getItem(PROGRESS_KEY);
            if (!raw) return null;
            const p = JSON.parse(raw);
            if (Date.now() - p.savedAt > 24 * 3600 * 1000) { clearProgress(); return null; }
            const savedKey = typeof p.currentSaveKey === 'string' ? p.currentSaveKey : String(quizKey);
            const baseKey = String(quizKey).toLowerCase();
            const normalizedSavedKey = savedKey.toLowerCase();
            if (normalizedSavedKey !== baseKey && !normalizedSavedKey.startsWith(`${baseKey}_`)) return null;
            return p;
          } catch { return null; }
        }

        function clearProgress() { 
            localStorage.removeItem(PROGRESS_KEY); 
            if (currentUser !== 'Unknown' && window.db) {
                window.remove(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`)).catch(() => {});
            }
        }

        document.addEventListener('keydown', (e) => {
          const playScreen = document.getElementById('playScreen');
          if (!playScreen || playScreen.style.display !== 'block') return;
          if (isPaused) return;
          if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
          
          if (['1','2','3','4'].includes(e.key)) {
            const opts = document.querySelectorAll('.option:not(.disabled)');
            const idx = parseInt(e.key) - 1;
            if (opts[idx]) { e.preventDefault(); opts[idx].click(); }
          }
          if (e.key === 'Enter' || e.key === ' ') {
            const nextBtn = document.getElementById('next');
            if (nextBtn && nextBtn.style.display === 'inline-block') { e.preventDefault(); nextBtn.click(); }
          }
          if (e.key === 'Escape') window.location.href = 'index.html';
          if (e.key === 'm' || e.key === 'M') {
            const panel = document.getElementById('quizHelperPanel');
            if (panel) window.toggleHelperPanel?.();
          }
        });

        let voiceRecognition = null;
        let isListening = false;

        window.startVoiceRecognition = function() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                dlg.alert(currentLang === 'en' ? "Your browser doesn't support voice recognition! Try Google Chrome." : "متصفحك لا يدعم التعرف على الصوت! جرب Google Chrome.");
                return;
            }
            if (isListening) { voiceRecognition.stop(); return; }

            voiceRecognition = new SpeechRecognition();
            voiceRecognition.lang = currentLang === 'ar' ? 'ar-EG' : 'en-US';
            voiceRecognition.interimResults = false;
            voiceRecognition.maxAlternatives = 1;

            voiceRecognition.onstart = function() {
                isListening = true;
                const btn = document.getElementById('voiceBtn');
                if(btn) { 
                    btn.innerText = currentLang === 'en' ? 'Listening...' : 'جاري الاستماع...'; 
                    btn.classList.add('listening'); 
                }
            };

            voiceRecognition.onresult = function(event) {
                const speechResult = event.results[0][0].transcript.toLowerCase().trim();
                console.log("Player said: ", speechResult);
                
                if (typeof currentQuestions === 'undefined' || !currentQuestions[current]) return;
                
                const q = currentQuestions[current];
                let opts = currentLang === 'ar' ? q.options_ar : q.options_en;
                if (!opts) opts = q.options_en || q.options_ar;

                let matched = false;
                opts.forEach((opt, index) => {
                    const optText = opt.toLowerCase().trim();
                    if (optText.includes(speechResult) || speechResult.includes(optText)) {
                        const optionEl = Array.from(document.querySelectorAll('.option')).find(el => el.innerText.toLowerCase().trim() === optText);
                        if (optionEl && !optionEl.classList.contains('disabled')) {
                            checkAnswer(index === q.answer, optionEl);
                            matched = true;
                        }
                    }
                });

                if (!matched) showToastMessage(currentLang === 'en' ? 'Didn\'t catch that, try again!' : 'مفهمتش إجابتك، حاول تاني!');
            };

            voiceRecognition.onend = function() {
                isListening = false;
                const btn = document.getElementById('voiceBtn');
                if(btn) { 
                    btn.innerText = currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث'; 
                    btn.classList.remove('listening'); 
                }
            };

            voiceRecognition.onerror = function(event) {
                console.warn("Voice Error:", event.error);
                showToastMessage(currentLang === 'en' ? 'Mic issue. Please allow microphone access.' : 'حصلت مشكلة في المايك، تأكد من السماح للموقع.');
            };

            voiceRecognition.start();
        };

        function stopMedia() {
            if (voiceRecognition) { try { voiceRecognition.stop(); } catch(e){} }
        }

        function loadInventory(force = false) {
            if (!force && inventoryLoadPromise) return inventoryLoadPromise;
            if (currentUser === 'Unknown' || !window.db) {
                inventoryLoaded = true;
                return Promise.resolve({});
            }
            
            const btn = document.getElementById('quizHelperBtn');
            const bubble = document.getElementById('helperCountBubble');
            if (btn) btn.classList.add('loading');
            if (bubble) bubble.innerText = '...';
            renderHelperItems(); 
            
            inventoryLoadPromise = window.get(window.ref(window.db, 'users_data/' + currentUser + '/inventory'))
                .then(snap => {
                    userInventory = snap.exists() ? (snap.val() || {}) : {};
                    inventoryLoaded = true;
                    if (btn) btn.classList.remove('loading');
                    renderHelperItems();
                    return userInventory;
                })
                .catch(e => {
                    console.warn('inventory load failed', e);
                    inventoryLoaded = true;
                    if (btn) btn.classList.remove('loading');
                    return {};
                });
            return inventoryLoadPromise;
        }

        if (window.db && currentUser !== 'Unknown') {
            loadInventory();
        }

        function applyLangOnLoad() {
            document.body.dir = currentLang === 'en' ? 'ltr' : 'rtl';
            const langBtn = document.getElementById('langBtn');
            if (langBtn) langBtn.innerText = currentLang === 'ar' ? 'EN' : 'AR';
            document.querySelectorAll('[data-ar]').forEach(el => {
                if(el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    el.placeholder = currentLang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
                } else {
                    el.innerText = currentLang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
                }
            });

            const voiceBtn = document.getElementById('voiceBtn');
            if (voiceBtn && !isListening) {
                voiceBtn.innerText = currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث';
            }
        }

        window.toggleLanguage = function() {
            currentLang = currentLang === 'ar' ? 'en' : 'ar';
            localStorage.setItem('lang', currentLang);
            applyLangOnLoad();
            const playScreen = document.getElementById('playScreen');
            if (playScreen && playScreen.style.display === 'block' && currentQuestions.length > 0) {
                loadQuestion(); 
            }
        }

        window.toggleTheme = function() {
            const body = document.body; 
            body.classList.toggle('light-mode');
            localStorage.setItem('theme', body.classList.contains('light-mode') ? 'light' : 'dark');
        }

        function setupHelperUI() {
            if (document.getElementById('quizHelperBtn')) return;
            const playScreen = document.getElementById('playScreen') || document.body;
            
            const btn = document.createElement('button');
            btn.id = 'quizHelperBtn';
            const initialBubble = inventoryLoaded ? Object.keys(userInventory).filter(k => userInventory[k] > 0).length : '...';
            btn.innerHTML = `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0V21H6.2z"/><path d="M9.2 9.4V6.8a2.8 2.8 0 0 1 5.6 0v2.6"/><path d="M6.2 13.6h11.6"/></svg><span class="count-bubble" id="helperCountBubble">${initialBubble}</span>`;
            if (!inventoryLoaded) btn.classList.add('loading');
            btn.title = currentLang === 'en' ? 'Assistants' : 'المساعدات';
            btn.onclick = toggleHelperPanel;
            playScreen.appendChild(btn);
            
            const panel = document.createElement('div');
            panel.id = 'quizHelperPanel';
            panel.innerHTML = `<h3><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0V21H6.2z"/><path d="M9.2 9.4V6.8a2.8 2.8 0 0 1 5.6 0v2.6"/><path d="M6.2 13.6h11.6"/></svg> ${currentLang === 'en' ? 'Your Assistants' : 'مساعداتك'}</h3><div id="helperItemsList"></div><button class="helper-close" onclick="toggleHelperPanel()">${currentLang === 'en' ? 'Close' : 'إغلاق'}</button>`;
            playScreen.appendChild(panel);
            
            const indicator = document.createElement('div');
            indicator.id = 'boostIndicator';
            indicator.className = 'boost-indicator';
            document.body.appendChild(indicator);

            if (!document.getElementById('voice-controls')) {
                const vcHtml = `
                    <div id="voice-controls">
                        <button id="voiceBtn" class="vc-btn voice" onclick="window.startVoiceRecognition()"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="9" y="2.8" width="6" height="10.4" rx="3"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0"/><path d="M12 18v3.2"/><path d="M8.8 21.2h6.4"/></svg> ${currentLang === 'en' ? 'Speak Answer' : 'اضغط للتحدث'}</button>
                    </div>
                `;
                document.getElementById('playScreen').insertAdjacentHTML('beforeend', vcHtml);
            }
        }
        
        window.toggleHelperPanel = function() {
            const panel = document.getElementById('quizHelperPanel');
            if (!panel) return;
            panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
            if (panel.style.display === 'block') {
                if (!inventoryLoaded) {
                    loadInventory(true);
                }
                renderHelperItems();
            }
        };
        
        function renderHelperItems() {
            const list = document.getElementById('helperItemsList');
            const bubble = document.getElementById('helperCountBubble');
            if (!list) return;
            
            if (!inventoryLoaded) {
                if (bubble) bubble.innerText = '...';
                list.innerHTML = `<div class="helper-loading"><div class="helper-spinner"></div><div>${currentLang === 'en' ? 'Loading inventory...' : 'جاري تحميل المخزون...'}</div></div>`;
                return;
            }
            
            /* every owned id, not only the ones itemMeta happens to know: an
               owned shield or box used to be invisible here */
            const usable = Object.keys(userInventory || {}).filter(id => (Number(userInventory[id]) || 0) > 0);
            if (bubble) bubble.innerText = usable.length;
            
            if (usable.length === 0) {
                list.innerHTML = `<div class="helper-empty">${currentLang === 'en' ? 'No assistants available.<br>Buy some from the <a href="shop.html">Shop</a>!' : 'مفيش مساعدات متاحة.<br>اشتري من <a href="shop.html">المتجر</a>!'}</div>`;
                return;
            }
            
            list.innerHTML = '';
            usable.forEach(itemId => {
                const meta = itemMeta[itemId] || { icon: '', name: String(itemId).replace(/_/g, ' ') };
                const count = userInventory[itemId];
                const isBoost = boostItems.includes(itemId);
                const isActive = isBoost && activeBoosts[itemId];
                const usableHere = usableInQuizItems.includes(itemId);
                const isBlockedAfterAnswer = !usableHere || (answered && timeQuestionItems.includes(itemId));
                
                const btn = document.createElement('button');
                btn.className = 'helper-item' + (isActive ? ' active-boost' : '');
                btn.disabled = isBlockedAfterAnswer;
                if (!usableHere) btn.title = currentLang === 'en' ? 'Not used during a quiz' : 'مش بتتستخدم جوه الكويز';
                btn.innerHTML = `<span class="h-left">${meta.icon} ${meta.name}${isActive ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg>' : ''}</span><span class="h-right">x${count}</span>`;
                btn.onclick = () => useItem(itemId);
                list.appendChild(btn);
            });
        }
        
        async function consumeItem(itemId) {
            if ((userInventory[itemId] || 0) <= 0) return false;
            userInventory[itemId]--;
            const updates = {};
            updates[`users_data/${currentUser}/inventory/${itemId}`] = userInventory[itemId] > 0 ? userInventory[itemId] : null;
            try {
                await window.update(window.ref(window.db), updates);
            } catch(e) { console.warn('inventory update failed', e); }
            renderHelperItems();
            return true;
        }
        
        function freezeTimer(seconds) {
            if (isFrozen) { showToastMessage('العداد متجمد بالفعل!'); return; }
            isFrozen = true;
            clearInterval(timerInterval);
            timerInterval = null;
            const timerEl = document.getElementById('timer');
            let remaining = seconds;
            timerEl.innerText = `${remaining}s`;
            timerEl.style.color = '#00bcd4';
            playSound(sndTick);
            currentFreezeTick = setInterval(() => {
                remaining--;
                if (remaining > 0) {
                    timerEl.innerText = `${remaining}s`;
                } else {
                    clearInterval(currentFreezeTick);
                    currentFreezeTick = null;
                    isFrozen = false;
                    setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
                    timerEl.style.color = '';
                    if (!answered && timeLeft > 0 && !isPaused && !timerStoppedByItem) timerInterval = setInterval(updateTimer, 1000);
                }
            }, 1000);
        }
        
        function addTime(seconds) {
            timeLeft += seconds;
            setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
            showToastMessage(`+${seconds} ثانية!`);
        }
        
        function stopTimer() {
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            timerStoppedByItem = true;
            clearInterval(timerInterval);
            setTimerFace('متوقف');
            showToastMessage('العداد اتوقف للسؤال ده!');
        }

        /* pause: the clock stops where it is, so resuming never costs the player
           time. quiz-play.js draws the paused screen and calls these. */
        function setQuizPaused(on) {
            on = !!on;
            if (isPaused === on) return isPaused;
            isPaused = on;
            if (on) {
                clearInterval(timerInterval);
                timerInterval = null;
            } else if (!answered && !isFrozen && !timerStoppedByItem && timeLeft > 0) {
                clearInterval(timerInterval);
                timerInterval = setInterval(updateTimer, 1000);
            }
            try { document.dispatchEvent(new CustomEvent('pt-quiz-pause', { detail: { paused: isPaused } })); } catch (e) {}
            return isPaused;
        }
        window.ptQuizPause = {
            set: setQuizPaused,
            toggle: function () { return setQuizPaused(!isPaused); },
            isPaused: function () { return isPaused; }
        };
        
        function useFifty() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            const allOpts = Array.from(document.querySelectorAll('.option'));
            const wrongOpts = allOpts.filter(o => o.innerText !== correctText && !o.classList.contains('disabled'));
            wrongOpts.sort(() => Math.random() - 0.5);
            wrongOpts.slice(0, 2).forEach(o => { o.classList.add('disabled'); o.style.opacity = '0.25'; });
            showToastMessage('اتحذفت إجابتين غلط!');
        }
        
        function skipQuestion() {
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            clearInterval(timerInterval);
            answered = true;
            showToastMessage('تم تخطي السؤال');
            setTimeout(() => { current++; if (current < currentQuestions.length) loadQuestion(); else showFinal(); }, 800);
        }
        
        function useHintHalf() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            const half = correctText.substring(0, Math.ceil(correctText.length / 2));
            showToastMessage(`الإجابة بتبدأ بـ "${half}..."`);
        }
        
        function useReveal() {
            const q = currentQuestions[current];
            let activeLang = localStorage.getItem('lang') || 'ar';
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const correctText = opts[q.answer];
            document.querySelectorAll('.option').forEach(o => {
                if (o.innerText === correctText) {
                    o.style.border = '3px solid #4caf50';
                    o.style.boxShadow = '0 0 15px #4caf50';
                }
            });
            showToastMessage('الإجابة الصحيحة اتوضحت!');
        }
        
        function activateSecondChance() {
            if ((userInventory['second_chance'] || 0) <= 0) {
                showToastMessage('مفيش عندك فرص تانية!');
                return;
            }
            if (secondChanceActive) { showToastMessage('مفعلة بالفعل!'); return; }
            secondChanceActive = true;
            showToastMessage('لو غلطت في السؤال ده، عندك فرصة تانية!');
        }
        
        function activateDoubleXP() { activeBoosts.double_xp = true; showToastMessage('XP هيتضاعف في الكويز ده!'); updateBoostIndicator(); }
        function activateDoubleCoins() { activeBoosts.double_coins = true; showToastMessage('الكوينز هتتضاعف!'); updateBoostIndicator(); }
        function activateDoubleLB() { activeBoosts.double_lb = true; showToastMessage('نقاط الليدربورد هتتضاعف!'); updateBoostIndicator(); }
        function activateGhostMode() { activeBoosts.ghost_mode = true; showToastMessage('وضع الشبح: اسمك مش هيظهر في الليدربورد!'); updateBoostIndicator(); }
        
        function updateBoostIndicator() {
            const indicator = document.getElementById('boostIndicator');
            if (!indicator) return;
            const actives = [];
            if (activeBoosts.double_xp) actives.push('x2');
            if (activeBoosts.double_coins) actives.push('x2');
            if (activeBoosts.double_lb) actives.push('x2');
            if (activeBoosts.ghost_mode) actives.push('');
            if (actives.length > 0) { indicator.innerText = actives.join(' | '); indicator.style.display = 'block'; }
            else indicator.style.display = 'none';
        }
        
        window.useItem = async function(itemId) {
            if (!inventoryLoaded) {
                showToastMessage(currentLang === 'en' ? 'Loading inventory...' : 'جاري تحميل المخزون...');
                await loadInventory();
            }
            
            if (answered && timeQuestionItems.includes(itemId)) {
                showToastMessage('مينفعش تستخدم الأداة دي بعد ما جاوبت!');
                return;
            }
            if (isChallengeMode && ['double_xp','double_coins','double_lb'].includes(itemId)) {
                showToastMessage('مضاعفات المكافآت مش بتشتغل في التحدي!');
                return;
            }
            if ((userInventory[itemId] || 0) <= 0) {
                showToastMessage('مفيش عندك من الأداة دي!');
                return;
            }
            
            if (itemId === 'second_chance') {
                activateSecondChance();
                window.toggleHelperPanel();
                return;
            }
            
            /* no handler for this id: say so instead of taking the item for nothing */
            if (!usableInQuizItems.includes(itemId)) {
                showToastMessage(currentLang === 'en' ? 'This item is not used during a quiz.' : 'الأداة دي مش بتتستخدم جوه الكويز.');
                return;
            }
            const consumed = await consumeItem(itemId);
            if (!consumed) return;
            
            switch(itemId) {
                case 'freeze10': freezeTimer(10); break;
                case 'freeze20': freezeTimer(20); break;
                case 'add10': addTime(10); break;
                case 'add30': addTime(30); break;
                case 'stop_timer': stopTimer(); break;
                case 'fifty': useFifty(); break;
                case 'skip': skipQuestion(); break;
                case 'hint_half': useHintHalf(); break;
                case 'reveal': useReveal(); break;
                case 'double_xp': activateDoubleXP(); break;
                case 'double_coins': activateDoubleCoins(); break;
                case 'double_lb': activateDoubleLB(); break;
                case 'ghost_mode': activateGhostMode(); break;
            }
            
            const panel = document.getElementById('quizHelperPanel');
            if (panel) panel.style.display = 'none';
        };
        
        if (isChallengeMode && myRoomCode) {
            let challengeStarted = false;
            const roomListener = window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), (snapshot) => {
                if (challengeStarted) return;
                const roomData = snapshot.val();
                if (!roomData) {
                    // a stored room that no longer exists must never kick the visitor off the page:
                    // drop the stale key and stay, so a challenge link in the URL can take over
                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                    return;
                }
                if (roomData.status === 'playing') {
                    challengeStarted = true;
                    setTimeout(() => window.startGame('challenge'), 300);
                }
            });
        }

        window.openChallengeModal = function() { 
            const modal = document.getElementById('challengeModal');
            if (modal) {
                modal.style.display = 'flex'; 
                document.getElementById('roomOptions').style.display = 'block'; 
                document.getElementById('waitingRoom').style.display = 'none'; 
            }
        }
        
        window.closeChallengeModal = function() { 
            const modal = document.getElementById('challengeModal');
            if (modal) modal.style.display = 'none'; 
            if (myRoomCode && myRole === 'player1') { 
                window.remove(window.ref(window.db, 'rooms/' + myRoomCode)); 
                localStorage.removeItem('activeRoomCode');
                myRoomCode = null; 
            } 
        }

        window.createRoom = function() { 
            const code = Math.random().toString(36).substring(2, 8).toUpperCase(); 
            myRoomCode = code; myRole = 'player1'; isChallengeMode = true; 
            localStorage.setItem('activeRoomCode', myRoomCode);
            
            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            document.getElementById('displayRoomCode').innerText = code; 
            document.getElementById('roomOptions').style.display = 'none'; 
            document.getElementById('waitingRoom').style.display = 'block'; 
            if (window.nfInviteRow) window.nfInviteRow();
            window.set(window.ref(window.db, 'rooms/' + code), { player1_score: null, player2_score: null, status: 'waiting', quizType: currentSaveKey, created_at: Date.now(), player1_name: currentUser }).then(() => { 
                window.onValue(window.ref(window.db, 'rooms/' + code), (snapshot) => { 
                    const data = snapshot.val(); 
                    if (data && data.status === 'playing' && myRole === 'player1' && !document.getElementById('playScreen').classList.contains('active-play')) { 
                        document.getElementById('challengeModal').style.display = 'none'; window.startGame('challenge'); 
                    } 
                }); 
            }); 
        }
        
        // ---- 1v1 room helpers (challenge link -> live room) ----
        window.nfNewRoomCode = function () {
            return Math.random().toString(36).substring(2, 8).toUpperCase();
        };

        function nfQuestionText(q) {
            if (!q) return '';
            return q.q || q.q_ar || q.q_en || q.question || q.text || q.title || '';
        }

        window.nfRegisterRoom = function (code) {
            myRoomCode = code; myRole = 'player1'; isChallengeMode = true;
            try { localStorage.setItem('activeRoomCode', code); } catch (e) {}
            // capture the same set startGame('challenge') will play, in this exact order
            let duelSet = null;
            try {
                if (typeof quizData !== 'undefined' && quizData) {
                    if (quizData.comprehensive && quizData.comprehensive.length) duelSet = quizData.comprehensive;
                    else if (quizData.all && quizData.all.length) duelSet = quizData.all;
                    else if (quizData.part1 && quizData.part1.length) duelSet = quizData.part1;
                }
            } catch (e) {}
            if (!duelSet) duelSet = currentQuestions || [];
            const order = duelSet.map(nfQuestionText);
            const written = window.set(window.ref(window.db, 'rooms/' + code), {
                player1_score: null, player2_score: null,
                status: 'waiting', quizType: currentSaveKey, created_at: Date.now(),
                player1_name: currentUser || 'Player', questions: order
            });
            // the host is sitting on the result screen: when the friend joins, the duel starts here too
            try {
                window.onValue(window.ref(window.db, 'rooms/' + code), snap => {
                    const d = snap.val();
                    const ps = document.getElementById('playScreen');
                    if (d && d.status === 'playing' && myRole === 'player1' && ps && !ps.classList.contains('active-play')) {
                        window.__nfPendingOrder = d.questions || null;
                        const modal = document.getElementById('challengeModal');
                        if (modal) modal.style.display = 'none';
                        if (window.nfDuelClose) window.nfDuelClose();
                        window.startGame('challenge');
                    }
                });
            } catch (e) {}
            try { if (window.nfDuelLobby) window.nfDuelLobby(code, ''); } catch (e) {}
            return written;
        };

        function nfApplyQuestionOrder(order) {
            try {
                if (!Array.isArray(order) || !order.length || !currentQuestions || !currentQuestions.length) return;
                const pool = {};
                currentQuestions.forEach(q => { const k = nfQuestionText(q); if (k) pool[k] = q; });
                // the room may hold a smaller set than this page's pool: match against the full set too
                try {
                    if (typeof quizData !== 'undefined' && quizData) {
                        ['comprehensive', 'all', 'part1', 'part2', 'part3'].forEach(function (key) {
                            (quizData[key] || []).forEach(function (q) { const k = nfQuestionText(q); if (k && !pool[k]) pool[k] = q; });
                        });
                    }
                } catch (e) {}
                const out = order.map(t => pool[t]).filter(Boolean);
                if (!out.length) return;
                if (out.length === order.length) { currentQuestions = out; return; }
                // partial match: play the shared questions first, in the shared order
                const rest = (currentQuestions || []).filter(q => out.indexOf(q) === -1);
                currentQuestions = out.concat(rest);
            } catch (e) {}
        }

        window.nfShowOpponentStrip = function () {
            try {
                const ps = document.getElementById('playScreen');
                if (!ps || !myRoomCode) return;
                let el = document.getElementById('nfOpponentStrip');
                const lang = localStorage.getItem('lang') || 'ar';
                if (!el) {
                    el = document.createElement('div');
                    el.id = 'nfOpponentStrip';
                    el.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,61,94,0.45);background:rgba(255,61,94,0.10);color:#fff;font-size:13px;font-weight:700;font-family:Cairo,sans-serif;';
                    const timer = document.getElementById('timer');
                    if (timer && timer.parentNode) timer.parentNode.insertBefore(el, timer.nextSibling);
                    else ps.insertBefore(el, ps.firstChild);
                }
                const label = lang === 'en' ? 'Opponent' : 'الخصم';
                el.textContent = label + ': —';
                window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), snap => {
                    const d = snap.val(); if (!d) return;
                    const op = myRole === 'player1' ? d.player2_score : d.player1_score;
                    el.textContent = label + ': ' + (typeof op === 'number' ? op : '—');
                });
            } catch (e) {}
        };

        window.nfInviteRow = function () {
            try {
                const wr = document.getElementById('waitingRoom');
                if (!wr || document.getElementById('nfInviteRow')) return;
                const lang = localStorage.getItem('lang') || 'ar';
                const row = document.createElement('div');
                row.id = 'nfInviteRow';
                row.style.cssText = 'display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;justify-content:center;width:100%;';
                const btn = 'flex:1 1 160px;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,0.18);font-family:Cairo,sans-serif;font-size:14px;font-weight:700;cursor:pointer;';
                row.innerHTML = '<button id="nfInviteCopy" style="' + btn + 'background:#7C3AED;color:#fff;">' + (lang === 'en' ? 'Copy challenge link' : 'انسخ لينك التحدي') + '</button>'
                              + '<button id="nfInviteWa" style="' + btn + 'background:#1FA855;color:#fff;">' + (lang === 'en' ? 'Send on WhatsApp' : 'ابعته واتساب') + '</button>';
                wr.appendChild(row);
                const build = function () {
                    const u = new URL(location.href); u.search = ''; u.hash = '';
                    if (myRoomCode) u.searchParams.set('room', myRoomCode);
                    u.searchParams.set('ch', currentUser || '');
                    return u.toString();
                };
                document.getElementById('nfInviteCopy').onclick = function () {
                    const url = build();
                    try { navigator.clipboard.writeText(url); } catch (e) {}
                    try { showToastMessage(lang === 'en' ? 'Link copied' : 'اللينك اتكوبى'); } catch (e) { dlg.prompt('Link', url); }
                };
                document.getElementById('nfInviteWa').onclick = function () {
                    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(build()), '_blank');
                };
            } catch (e) {}
        };

        // ---- 1v1 duel: VS screen + tug-of-war HUD ----
        function nfDuelLang() { return (localStorage.getItem('lang') || 'ar') === 'en'; }
        function nfDuelV(ar, en) { return nfDuelLang() ? en : ar; }

        function nfDuelCard(side, name, level) {
            const initial = (name || '?').trim().charAt(0).toUpperCase();
            return '<div class="nf-duel-card nf-duel-' + side + '">'
                + '<div class="nf-duel-frame"><span class="nf-duel-avatar">' + initial + '</span></div>'
                + '<div class="nf-duel-name">' + (name || '—') + '</div>'
                + '<div class="nf-duel-level">' + (level ? (nfDuelV('مستوى ', 'Level ') + level) : '') + '</div>'
                + '</div>';
        }

        async function nfLevelOf(name) {
            try {
                if (!window.db || !name || name === 'Unknown') return 0;
                const snap = await window.get(window.ref(window.db, 'users_data/' + name + '/xp'));
                return Math.floor(Number(snap.val() || 0) / 1000) + 1;
            } catch (e) { return 0; }
        }

        window.nfDuelLobby = async function (code, opponentName) {
            try {
                const old = document.getElementById('nfDuelOverlay');
                if (old) old.remove();
                const me = currentUser || 'Player';
                const opp = opponentName || '';
                const [myLevel, oppLevel] = await Promise.all([nfLevelOf(me), nfLevelOf(opp)]);
                const el = document.createElement('div');
                el.id = 'nfDuelOverlay';
                el.className = 'nf-duel-overlay';
                el.innerHTML = '<div class="nf-duel-box">'
                    + '<div class="nf-duel-row">'
                    + nfDuelCard('opp', opp || nfDuelV('في انتظار الخصم', 'Waiting for opponent'), oppLevel)
                    + '<div class="nf-duel-vs"><span>VS</span></div>'
                    + nfDuelCard('me', me, myLevel)
                    + '</div>'
                    + '<div class="nf-duel-code">' + nfDuelV('كود الغرفة: ', 'Room code: ') + '<strong>' + (code || '') + '</strong></div>'
                    + '<div class="nf-duel-actions">'
                    + '<button type="button" class="nf-duel-btn nf-duel-copy">' + nfDuelV('انسخ لينك التحدي', 'Copy challenge link') + '</button>'
                    + '<button type="button" class="nf-duel-btn nf-duel-wa">' + nfDuelV('ابعته واتساب', 'Send on WhatsApp') + '</button>'
                    + '</div></div>';
                document.body.appendChild(el);
                const url = function () {
                    const u = new URL(location.href); u.search = ''; u.hash = '';
                    if (code) u.searchParams.set('room', code);
                    u.searchParams.set('ch', me);
                    return u.toString();
                };
                el.querySelector('.nf-duel-copy').onclick = function () {
                    const link = url();
                    try { navigator.clipboard.writeText(link); } catch (e) {}
                    try { showToastMessage(nfDuelV('اللينك اتكوبى', 'Link copied')); } catch (e) { dlg.prompt('Link', link); }
                };
                el.querySelector('.nf-duel-wa').onclick = function () {
                    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(url()), '_blank');
                };
                return el;
            } catch (e) { return null; }
        };

        window.nfDuelClose = function () {
            const el = document.getElementById('nfDuelOverlay');
            if (!el) return;
            el.classList.add('nf-duel-out');
            setTimeout(function () { if (el.parentNode) el.remove(); }, 260);
        };

        // tug-of-war strip: cheap transform/opacity only, paused while the tab is hidden
        window.nfShowOpponentStrip = function () {
            try {
                const ps = document.getElementById('playScreen');
                if (!ps || !myRoomCode) return;
                const old = document.getElementById('nfOpponentStrip');
                if (old) old.remove();
                const el = document.createElement('div');
                el.id = 'nfOpponentStrip';
                el.className = 'nf-tug';
                el.innerHTML = '<div class="nf-tug-labels"><span class="nf-tug-me">0</span><span class="nf-tug-vs">' + nfDuelV('شد الحبل', 'Tug of war') + '</span><span class="nf-tug-opp">0</span></div>'
                    + '<div class="nf-tug-track"><div class="nf-tug-fill"></div></div>';
                const timer = document.getElementById('timer');
                if (timer && timer.parentNode) timer.parentNode.insertBefore(el, timer.nextSibling);
                else ps.insertBefore(el, ps.firstChild);

                const render = function (data) {
                    if (!data) return;
                    const mine = myRole === 'player1' ? data.player1_score : data.player2_score;
                    const theirs = myRole === 'player1' ? data.player2_score : data.player1_score;
                    const a = typeof mine === 'number' ? mine : 0;
                    const b = typeof theirs === 'number' ? theirs : 0;
                    const total = a + b;
                    const pct = total > 0 ? Math.round((a / total) * 100) : 50;
                    el.querySelector('.nf-tug-me').textContent = a;
                    el.querySelector('.nf-tug-opp').textContent = b;
                    el.querySelector('.nf-tug-fill').style.transform = 'scaleX(' + (pct / 100) + ')';
                };
                if (myRoomCode) window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), snap => render(snap.val()));
            } catch (e) {}
        };

        window.joinRoom = function() { 
            const code = document.getElementById('roomCodeInput').value.trim().toUpperCase(); 
            if (!code) { dlg.alert(currentLang === 'en' ? "Enter room code first!" : "اكتب كود الغرفة الأول!"); return; } 
            myRole = 'player2'; myRoomCode = code; isChallengeMode = true; 
            localStorage.setItem('activeRoomCode', myRoomCode);

            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            window.get(window.ref(window.db, 'rooms/' + code)).then((snapshot) => { 
                if (snapshot.exists()) { 
                    const data = snapshot.val(); 
                    if (data.status === 'waiting') { 
                        try { window.__nfPendingOrder = data.questions || null; } catch (e) {}
                        window.update(window.ref(window.db, 'rooms/' + code), { status: 'playing', player2_name: currentUser }).then(() => { document.getElementById('challengeModal').style.display = 'none'; if (window.nfDuelClose) window.nfDuelClose(); window.startGame('challenge'); }); 
                    } else { dlg.alert(currentLang === 'en' ? "Room is full or game started." : "هذه الغرفة ممتلئة أو اللعبة بدأت بالفعل."); } 
                } else { dlg.alert(currentLang === 'en' ? "Invalid room code." : "كود الغرفة غير صحيح."); } 
            }); 
        }

        window.startRandomMatch = async function() {
            isChallengeMode = true;
            const roomsSnap = await window.get(window.ref(window.db, 'rooms'));
            if (roomsSnap.exists()) {
                const rooms = roomsSnap.val(); let foundRoom = null;
                for (let code in rooms) { if (rooms[code].status === 'waiting' && (rooms[code].quizType === currentSaveKey || rooms[code].quizType === quizKey)) { foundRoom = code; break; } }
                if (foundRoom) {
                    myRoomCode = foundRoom; myRole = 'player2';
                    localStorage.setItem('activeRoomCode', myRoomCode);
                    
                    import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

                    await window.update(window.ref(window.db, 'rooms/' + myRoomCode), { status: 'playing', player2_name: currentUser });
                    window.startGame('challenge');
                } else { createRandomRoom(); }
            } else { createRandomRoom(); }
        }

        async function createRandomRoom() {
            const code = Math.random().toString(36).substring(2, 8).toUpperCase(); 
            myRoomCode = code; myRole = 'player1';
            localStorage.setItem('activeRoomCode', myRoomCode);

            import('./features/quiz-chat.js').then(m => m.initQuizChat(myRoomCode)).catch(e => console.log("Chat not loaded yet"));

            await window.set(window.ref(window.db, 'rooms/' + code), { player1_score: null, player2_score: null, status: 'waiting', quizType: currentSaveKey, created_at: Date.now(), player1_name: currentUser });
            document.getElementById('challengeModal').style.display = 'flex'; document.getElementById('roomOptions').style.display = 'none'; document.getElementById('waitingRoom').style.display = 'block';
            document.getElementById('displayRoomCode').innerText = code;
            document.getElementById('waitingStatus').innerText = currentLang === 'en' ? "Waiting for a random player..." : "في انتظار لاعب عشوائي...";
            window.onValue(window.ref(window.db, 'rooms/' + code), (snapshot) => { 
                const data = snapshot.val(); 
                if (data && data.status === 'playing' && myRole === 'player1' && !document.getElementById('playScreen').classList.contains('active-play')) { 
                    document.getElementById('challengeModal').style.display = 'none'; window.startGame('challenge'); 
                } 
            }); 
        }

        /* ── "استعد / Get ready" 3-2-1 before the first question ──
           Used when the player arrives from a story stage. The first question is only loaded
           once the countdown ends, so nothing is skipped and its timer starts after the countdown. */
        function injectReadyStyles() {
            if (document.getElementById('nfReadyStyles')) return;
            const st = document.createElement('style');
            st.id = 'nfReadyStyles';
            st.textContent = `
              @keyframes nfReadyPop { 0%{opacity:0;transform:scale(.5)} 55%{opacity:1;transform:scale(1.1)} 100%{opacity:1;transform:scale(1)} }
              @keyframes nfReadyFill { from{transform:scaleX(0)} to{transform:scaleX(1)} }
              .nf-ready { position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:24px; text-align:center; background: radial-gradient(circle at 50% 40%, #4a0000 0%, #12000a 55%, #000000 100%); font-family:Cairo,sans-serif; }
              .nf-ready-label { color:#ff0000; font-weight:900; font-size:13px; }
              .nf-ready-label.latin { letter-spacing:3px; }
              .nf-ready-num { font-size:clamp(64px,18vw,120px); font-weight:900; line-height:1; color:#ffd700; text-shadow:0 0 40px rgba(239,68,68,.95); }
              .nf-ready-num.pop { animation: nfReadyPop .45s cubic-bezier(.23,1,.32,1) both; }
              .nf-ready-num.go { font-size:clamp(32px,9vw,54px); color:#fff; text-shadow:0 0 26px rgba(255,215,0,.9); }
              .nf-ready-sub { color:rgba(255,255,255,.72); font-weight:700; font-size:14px; }
              .nf-ready-bar { width:min(220px,60vw); height:5px; border-radius:99px; background:rgba(255,255,255,.16); overflow:hidden; }
              .nf-ready-bar i { display:block; width:100%; height:100%; border-radius:99px; background:linear-gradient(90deg,#ff0000,#ffd700); transform-origin:0 50%; animation:nfReadyFill 3s linear forwards; }
              .nf-ready[dir="rtl"] .nf-ready-bar i { transform-origin:100% 50%; }
            `;
            document.head.appendChild(st);
        }

        function showReadyCountdown(done) {
            injectReadyStyles();
            const previous = document.getElementById('nfReadyOverlay');
            if (previous) previous.remove();
            const isEn = (localStorage.getItem('lang') || currentLang || 'ar') === 'en';
            const overlay = document.createElement('div');
            overlay.id = 'nfReadyOverlay';
            overlay.className = 'nf-ready';
            overlay.dir = isEn ? 'ltr' : 'rtl';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-live', 'assertive');
            const label = document.createElement('div');
            label.className = isEn ? 'nf-ready-label latin' : 'nf-ready-label';
            label.textContent = isEn ? 'GET READY' : 'استعد';
            const num = document.createElement('div');
            num.className = 'nf-ready-num';
            const sub = document.createElement('div');
            sub.className = 'nf-ready-sub';
            sub.textContent = isEn ? 'استعد' : 'Get ready';
            const bar = document.createElement('div');
            bar.className = 'nf-ready-bar';
            bar.appendChild(document.createElement('i'));
            overlay.append(label, num, sub, bar);
            const bodyOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            document.body.appendChild(overlay);

            let left = 3;
            const paint = () => {
                num.textContent = String(left);
                num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
                try { playSound(sndTick); } catch (e) {}
            };
            paint();
            const tick = setInterval(() => {
                left--;
                if (left > 0) { paint(); return; }
                clearInterval(tick);
                num.classList.add('go');
                num.textContent = isEn ? 'Go!' : 'يلا بينا';
                try { playSound(sndCorrect); } catch (e) {}
                setTimeout(() => {
                    overlay.remove();
                    document.body.style.overflow = bodyOverflow;
                    try { done(); } catch (e) { console.warn('story start failed', e); }
                }, 400);
            }, 1000);
        }

        window.startGame = function(part, opts) { 
            /* a speedrun sets the flag here, before the first question is loaded:
               it used to be set after startGame, so question 1 got 20s */
            isSpeedrun = !!(opts && opts.speedrun); ghostTimes = []; playerAnswers = [];
            activeBoosts.double_xp = false; activeBoosts.double_coins = false; activeBoosts.double_lb = false; activeBoosts.ghost_mode = false;
            secondChanceActive = false; isFrozen = false;
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            updateBoostIndicator();
            setupHelperUI();
            mountQuizPresentation();
            if (!inventoryLoaded) loadInventory();
            renderHelperItems();
            
            if (part === 'challenge') { 
                let challengeQuestions = null;
                if (quizData.comprehensive && quizData.comprehensive.length > 0) { challengeQuestions = [...quizData.comprehensive]; } 
                else if (quizData.all && quizData.all.length > 0) { challengeQuestions = [...quizData.all]; } 
                else if (quizData.part1 && quizData.part1.length > 0) { challengeQuestions = [...quizData.part1]; } 
                else if (partsList) { for (let key in partsList) { if (partsList[key] && partsList[key].length > 0) { challengeQuestions = [...partsList[key]]; break; } } }
                if (!challengeQuestions || challengeQuestions.length === 0) { dlg.alert(currentLang === 'en' ? "Quiz data not found!" : "بيانات الكويز غير موجودة!"); return; }
                currentQuestions = challengeQuestions;
                isChallengeMode = true; document.getElementById('playScreen').classList.add('active-play'); 
            } 
            else if (part === 'all') { currentQuestions = [...(quizData.comprehensive || quizData.all || quizData.part1 || [])]; currentSaveKey = quizKey + '_all'; } 
            else if (partsList && partsList[part]) { currentQuestions = [...partsList[part]]; currentSaveKey = quizKey + '_' + part; }
            
            if (currentQuestions.length === 0) { dlg.alert(currentLang === 'en' ? "No questions available!" : "لا توجد أسئلة متاحة!"); return; }
            currentQuestions.sort(() => Math.random() - 0.5); highestScore = 0; 
            // a 1v1 room plays the host's question order, not a fresh shuffle
            try { if (window.__nfPendingOrder) { nfApplyQuestionOrder(window.__nfPendingOrder); window.__nfPendingOrder = null; } } catch (e) {}
            
            document.getElementById('selectionScreen').style.display = 'none'; document.getElementById('playScreen').style.display = 'block'; 
            const backBtn = document.getElementById('backBtn'); if (backBtn) backBtn.style.display = 'none'; 
            current = 0; score = 0; 
            
            // A story launch already showed its own "استعد" countdown, so it stays quiet here.
            if (!(opts && opts.skipReadySpeech)) speakText(currentLang === 'ar' ? "استعد.. اللعبة هتبدأ الآن!" : "Get ready.. The game is about to begin!", currentLang);
            loadQuestion(); 
            if (isChallengeMode && myRoomCode && window.nfShowOpponentStrip) window.nfShowOpponentStrip();
        }
        
        window.startSpeedrun = function() { window.startGame('all', { speedrun: true }); startTime = Date.now(); }

        const answerLettersAr = ['أ', 'ب', 'ج', 'د'];
        const answerLettersEn = ['A', 'B', 'C', 'D'];

        function decorateAnswerOption(element, displayIndex) {
            element.classList.add('answer-option');
            element.dataset.answerLetterAr = answerLettersAr[displayIndex] || String(displayIndex + 1);
            element.dataset.answerLetterEn = answerLettersEn[displayIndex] || String(displayIndex + 1);
        }

        function renderProgressSteps() {
            const playScreen = document.getElementById('playScreen');
            const mobile = window.matchMedia('(max-width: 680px)').matches;
            const presentationReady = !!playScreen && playScreen.classList.contains('quiz-presentation-ready');
            const track = document.querySelector('#quizMobileHeader .progress') || document.querySelector('#playScreen .progress');
            if (!track || !currentQuestions.length) return;
            const total = currentQuestions.length;
            const mobileLabel = document.getElementById('quizProgressLabel');
            track.style.setProperty('--quiz-step-count', String(total));
            track.setAttribute('role', 'progressbar');
            track.setAttribute('aria-valuemin', '1');
            track.setAttribute('aria-valuemax', String(total));
            track.setAttribute('aria-valuenow', String(current + 1));
            track.setAttribute('aria-label', currentLang === 'en' ? `Question ${current + 1} of ${total}` : `السؤال ${current + 1} من ${total}`);
            if (mobile) {
                const existingLayer = track.querySelector('.quiz-progress-steps');
                if (existingLayer) existingLayer.remove();
                if (presentationReady && mobileLabel) mobileLabel.textContent = `${current + 1}/${total}`;
                return;
            }
            let layer = track.querySelector('.quiz-progress-steps');
            if (!layer) {
                layer = document.createElement('div');
                layer.className = 'quiz-progress-steps';
                layer.setAttribute('aria-hidden', 'true');
                track.appendChild(layer);
            }
            layer.replaceChildren();
            for (let index = 0; index < total; index++) {
                const step = document.createElement('span');
                step.className = 'quiz-progress-step';
                if (index < current) step.classList.add('is-complete');
                if (index === current) step.classList.add('is-current');
                step.textContent = String(index + 1);
                layer.appendChild(step);
            }
        }

        function formatTimerDisplay(seconds) {
            const safeSeconds = Math.max(0, Number(seconds) || 0);
            return `00:${String(safeSeconds).padStart(2, '0')}`;
        }

        function setTimerFace(label, remaining = null, duration = null) {
            const timerEl = document.getElementById('timer');
            if (!timerEl) return;
            timerEl.textContent = label;
            if (Number.isFinite(remaining) && Number.isFinite(duration) && duration > 0) {
                const progress = Math.max(0, Math.min(100, (remaining / duration) * 100));
                timerEl.style.setProperty('--timer-progress', `${progress}%`);
                timerEl.classList.toggle('is-urgent', remaining <= 5 && !isFrozen);
            } else {
                timerEl.classList.remove('is-urgent');
            }
        }

        function createQuizInertChip(labelAr, labelEn, iconText, valueAr, valueEn, extraClass) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `quiz-inert-chip ${extraClass || ''}`.trim();
            button.disabled = true;
            button.setAttribute('aria-disabled', 'true');
            button.title = currentLang === 'en' ? 'Preview only, not active' : 'للعرض فقط، غير مفعل';
            button.setAttribute('aria-label', currentLang === 'en' ? `${labelEn}, ${valueEn}, preview only` : `${labelAr}، ${valueAr}، للعرض فقط`);
            const icon = document.createElement('span');
            icon.className = 'inert-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.textContent = iconText;
            const label = document.createElement('span');
            label.dataset.ar = labelAr;
            label.dataset.en = labelEn;
            label.textContent = currentLang === 'en' ? labelEn : labelAr;
            const value = document.createElement('span');
            value.className = 'inert-value';
            value.dataset.ar = valueAr;
            value.dataset.en = valueEn;
            value.textContent = currentLang === 'en' ? valueEn : valueAr;
            button.append(icon, label, value);
            return button;
        }

        function mountQuizMobileHeader() {
            if (document.getElementById('quizMobileHeader')) return;
            const header = document.createElement('header');
            header.id = 'quizMobileHeader';
            header.className = 'quiz-mobile-header';
            header.setAttribute('aria-label', currentLang === 'en' ? 'Game status' : 'حالة اللعبة');
            document.body.appendChild(header);
        }

        function mountQuizPresentation() {
            const playScreen = document.getElementById('playScreen');
            if (!playScreen) return;
            const progressTrack = playScreen.querySelector('.progress');
            const timerFace = playScreen.querySelector('#timer');
            if (!progressTrack || !progressTrack.querySelector('#progress') || !timerFace ||
                !playScreen.querySelector('#question') || !playScreen.querySelector('#options') ||
                !playScreen.querySelector('#next')) return;

            playScreen.classList.add('quiz-presentation-ready');
            const isMobilePresentation = window.matchMedia('(max-width: 680px)').matches;
            if (!isMobilePresentation) {
                let desktopTop = playScreen.querySelector('.quiz-desktop-top');
                if (!desktopTop) {
                    desktopTop = document.createElement('div');
                    desktopTop.className = 'quiz-sticky-top quiz-desktop-top';
                    progressTrack.parentNode.insertBefore(desktopTop, progressTrack);
                }
                let hud = desktopTop.querySelector('.quiz-desktop-hud');
                if (!hud) {
                    hud = document.createElement('div');
                    hud.className = 'quiz-desktop-hud';
                    desktopTop.insertBefore(hud, desktopTop.firstChild);
                }
                const title = document.getElementById('quiz-title');
                if (title && title.parentElement !== hud) hud.appendChild(title);
                if (timerFace.parentElement !== hud) hud.appendChild(timerFace);
                if (progressTrack.parentElement !== desktopTop) desktopTop.appendChild(progressTrack);
                // NOTE: this used to bail out here for every quiz except venom, which is why the
                // bottom strip (built further down) only ever appeared on desktop for Venom.
            } else {
                let stickyTop = playScreen.querySelector('.quiz-sticky-top');
                if (!stickyTop) {
                    const progressParent = progressTrack.parentNode;
                    stickyTop = document.createElement('div');
                    stickyTop.className = 'quiz-sticky-top';
                    const progressRow = document.createElement('div');
                    progressRow.className = 'quiz-progress-track-row';
                    const progressLabel = document.createElement('span');
                    progressLabel.id = 'quizProgressLabel';
                    progressLabel.setAttribute('aria-live', 'polite');
                    const timerRow = document.createElement('div');
                    timerRow.className = 'quiz-timer-row';
                    const heartsSlot = document.createElement('div');
                    heartsSlot.className = 'quiz-hearts-slot';
                    const exitButton = document.createElement('button');
                    exitButton.id = 'quizExitButton';
                    exitButton.type = 'button';
                    exitButton.className = 'quiz-exit-button';
                    exitButton.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M9.4 5.6 3.8 11.2l5.6 5.6"/><path d="M3.8 11.2h9.6a6.6 6.6 0 0 1 0 13.2h-2"/></svg>';
                    exitButton.setAttribute('aria-label', currentLang === 'en' ? 'Exit quiz' : 'خروج من الكويز');
                    exitButton.addEventListener('click', () => {
                        const message = currentLang === 'en'
                            ? 'Leave this quiz? Your saved progress will be available when you return.'
                            : 'تخرج من الكويز؟ تقدمك المحفوظ هيكون موجود لما ترجع.';
                        dlg.confirm(message).then(function (ok) { if (ok) window.location.href = 'index.html'; });
                    });
                    progressParent.insertBefore(stickyTop, progressTrack);
                    progressRow.append(progressTrack, progressLabel);
                    stickyTop.appendChild(progressRow);
                    timerRow.append(heartsSlot, timerFace, exitButton);
                    stickyTop.appendChild(timerRow);
                }
                document.body.classList.add('quiz-play-active');
                mountQuizMobileHeader();
                const mobileHeader = document.getElementById('quizMobileHeader');
                const sticky = playScreen.querySelector('.quiz-sticky-top');
                if (mobileHeader && sticky) {
                    const progressRow = sticky.querySelector('.quiz-progress-track-row');
                    const timerRow = sticky.querySelector('.quiz-timer-row');
                    const exitButton = document.getElementById('quizExitButton');
                    const rightControls = document.createElement('div');
                    rightControls.className = 'quiz-header-actions';
                    if (exitButton) rightControls.appendChild(exitButton);
                    timerRow.appendChild(rightControls);
                    mobileHeader.replaceChildren(timerRow, progressRow);
                    sticky.remove();
                }
            }
            let strip = document.getElementById('quizBottomStrip');
            if (!strip) {
                strip = document.createElement('div');
                strip.id = 'quizBottomStrip';
                strip.className = 'quiz-bottom-strip';
                strip.setAttribute('role', 'group');
                strip.setAttribute('aria-label', currentLang === 'en' ? 'Quiz controls and status' : 'حالة وأدوات الكويز');
                strip.appendChild(createQuizInertChip('تخطي السؤال', 'Skip question', '', '150 عملة', '150 coins', 'quiz-skip-preview'));

                const lives = document.createElement('div');
                lives.className = 'quiz-lives-preview';
                lives.title = currentLang === 'en' ? 'Preview only, not active' : 'للعرض فقط، غير مفعل';
                lives.setAttribute('aria-label', currentLang === 'en' ? '3 lives, preview only' : '3 محاولات، للعرض فقط');
                const livesLabel = document.createElement('span');
                livesLabel.dataset.ar = 'محاولات';
                livesLabel.dataset.en = 'Lives';
                livesLabel.textContent = currentLang === 'en' ? 'Lives' : 'محاولات';
                const hearts = document.createElement('span');
                hearts.className = 'quiz-heart-icons';
                hearts.setAttribute('aria-hidden', 'true');
                hearts.innerHTML = '<img src="assets/ui/heart.png" alt=""><img src="assets/ui/heart.png" alt=""><img src="assets/ui/heart.png" alt="">';                lives.append(livesLabel, hearts);
                strip.appendChild(lives);
                strip.appendChild(createQuizInertChip('تعزيز', 'Booster', '', '2×', '2×', 'quiz-boost-preview'));

                const lifelineRow = document.createElement('div');
                lifelineRow.id = 'quizLifelineRow';
                lifelineRow.className = 'quiz-lifeline-row';
                const lifelines = [
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="6.6" cy="17.6" r="2.6"/><circle cx="6.6" cy="6.4" r="2.6"/><path d="m8.8 8.2 11.2 11.2"/><path d="m8.8 15.8 11.2-11.2"/></svg>', ar: '50/50', en: '50/50', price: '60', ariaAr: '50/50، 60 عملة، غير مفعل', ariaEn: '50/50, 60 coins, inactive' },
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 2.6v18.8"/><path d="m3.9 7.3 16.2 9.4"/><path d="m20.1 7.3-16.2 9.4"/><path d="m9.2 4.4 2.8 2.4 2.8-2.4"/><path d="m9.2 19.6 2.8-2.4 2.8 2.4"/></svg>', ar: 'تجميد', en: 'Freeze', price: '50 / 100', ariaAr: 'تجميد، 50 أو 100 عملة حسب المدة، غير مفعل', ariaEn: 'Freeze, 50 or 100 coins by duration, inactive' },
                    { icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3 4.6 6v5.8c0 4.4 3.1 7.8 7.4 9 4.3-1.2 7.4-4.6 7.4-9V6z"/></svg>', ar: 'درع', en: 'Shield', price: '300', ariaAr: 'درع، 300 عملة، غير مفعل', ariaEn: 'Shield, 300 coins, inactive' }
                ];
                lifelines.forEach(item => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'quiz-lifeline';
                    button.disabled = true;
                    button.setAttribute('aria-disabled', 'true');
                    button.setAttribute('aria-label', currentLang === 'en' ? item.ariaEn : item.ariaAr);
                    const icon = document.createElement('span');
                    icon.className = 'quiz-lifeline-icon';
                    icon.setAttribute('aria-hidden', 'true');
                    icon.innerHTML = item.icon;
                    const label = document.createElement('span');
                    label.className = 'quiz-lifeline-label';
                    label.dataset.ar = item.ar;
                    label.dataset.en = item.en;
                    label.textContent = currentLang === 'en' ? item.en : item.ar;
                    const price = document.createElement('span');
                    price.className = 'quiz-lifeline-price';
                    price.textContent = item.price;
                    button.append(icon, label, price);
                    lifelineRow.appendChild(button);
                });
                strip.appendChild(lifelineRow);
                const options = document.getElementById('options');
                if (options && options.parentNode) options.insertAdjacentElement('afterend', strip);
                else playScreen.appendChild(strip);
            }

            const scoreEl = document.getElementById('score');
            if (scoreEl && scoreEl.parentElement !== strip) {
                scoreEl.classList.add('quiz-score-readout');
                strip.insertBefore(scoreEl, strip.firstChild);
            }
            const helperButton = document.getElementById('quizHelperBtn');
            const livesEl = document.querySelector('.quiz-lives-preview');
            const heartsSlot = document.querySelector('.quiz-hearts-slot');
            if (livesEl && heartsSlot && livesEl.parentElement !== heartsSlot) heartsSlot.appendChild(livesEl);
            if (helperButton && helperButton.parentElement !== strip) strip.appendChild(helperButton);
            const nextButton = document.getElementById('next');
            if (nextButton && nextButton.parentElement !== strip) {
                nextButton.classList.add('quiz-next-action');
                strip.appendChild(nextButton);
            }
            const voiceControls = document.getElementById('voice-controls');
            if (voiceControls && voiceControls.parentElement !== strip) strip.appendChild(voiceControls);
        }

        function renderQuestionByType(q, qText, container) {
          const type = q.type || 'multiple_choice';
          const activeLang = localStorage.getItem('lang') || 'ar';
          
          if (type === 'multiple_choice' || !q.type) {
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en;
            if (!opts) opts = q.options_en || q.options_ar;
            const optsWA = opts.map((opt, i) => ({ text: opt, isCorrect: i === q.answer }));
            optsWA.sort(() => Math.random() - 0.5);
            optsWA.forEach((o, displayIndex) => {
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, displayIndex);
              div.innerText = o.text;
              div.onclick = () => checkAnswer(o.isCorrect, div);
              container.appendChild(div);
            });
            return;
          }
          
          if (type === 'true_false') {
            ['صح', 'غلط'].forEach((label, i) => {
              const isCorrect = (i === 0) === q.answer;
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, i);
              div.innerText = label;
              div.onclick = () => checkAnswer(isCorrect, div);
              container.appendChild(div);
            });
            return;
          }
          
          if (type === 'fill_blank') {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.placeholder = activeLang === 'ar' ? 'اكتب إجابتك هنا...' : 'Type your answer...';
            inp.style.cssText = 'width:100%; padding:15px; font-size:18px; border-radius:10px; border:2px solid #555; background:#111; color:#fff; font-family:Cairo; text-align:center; margin-bottom:15px;';
            container.appendChild(inp);
            const btn = document.createElement('button');
            btn.className = 'option';
            btn.innerText = activeLang === 'ar' ? 'تحقق' : 'Check';
            btn.style.background = '#4caf50';
            btn.onclick = () => {
              const answers = q.acceptedAnswers || [q.answer];
              const user = inp.value.trim().toLowerCase();
              const isCorrect = answers.some(a => a.toLowerCase().trim() === user);
              inp.disabled = true;
              btn.style.display = 'none';
              if (isCorrect) {
                checkAnswer(true, btn);
              } else {
                const msg = document.createElement('div');
                msg.className = 'option wrong';
                msg.innerText = `الصح: ${q.answer}`;
                container.appendChild(msg);
                checkAnswer(false, btn);
              }
            };
            container.appendChild(btn);
            return;
          }
          
          if (type === 'multiple_answers') {
            const selected = new Set();
            q.options_ar.forEach((opt, i) => {
              const div = document.createElement('div');
              div.className = 'option answer-option';
              decorateAnswerOption(div, i);
              div.style.cssText += '; user-select:none; cursor:pointer;';
              div.innerText = opt;
              div.onclick = () => {
                if (div.classList.contains('disabled')) return;
                if (selected.has(i)) { selected.delete(i); div.style.background = ''; div.style.borderColor = ''; }
                else { selected.add(i); div.style.background = 'rgba(33,150,243,0.3)'; div.style.borderColor = '#2196f3'; }
              };
              container.appendChild(div);
            });
            const submitBtn = document.createElement('button');
            submitBtn.className = 'option';
            submitBtn.innerText = 'تحقق';
            submitBtn.style.background = '#4caf50';
            submitBtn.onclick = () => {
              const correct = new Set(q.answers || []);
              const isCorrect = selected.size === correct.size && [...selected].every(x => correct.has(x));
              document.querySelectorAll('#options .option').forEach(o => o.classList.add('disabled'));
              (q.answers || []).forEach(idx => {
                const el = container.children[idx];
                if (el) el.classList.add('correct');
              });
              submitBtn.style.display = 'none';
              checkAnswer(isCorrect, submitBtn);
            };
            container.appendChild(submitBtn);
            return;
          }
          
          if (type === 'order_events') {
            const shuffled = [...q.events].sort(() => Math.random() - 0.5);
            const list = document.createElement('div');
            list.id = 'orderList';
            shuffled.forEach((ev, i) => {
              const item = document.createElement('div');
              item.className = 'option';
              item.draggable = true;
              item.dataset.text = ev;
              item.innerText = `${ev}`;
              item.style.cssText += '; cursor:grab; user-select:none;';
              list.appendChild(item);
            });
            container.appendChild(list);
            const btn = document.createElement('button');
            btn.className = 'option';
            btn.innerText = 'تحقق';
            btn.style.background = '#4caf50';
            btn.onclick = () => {
              const order = [...list.children].map(c => c.dataset.text);
              const isCorrect = order.every((v, i) => v === q.events[i]);
              btn.style.display = 'none';
              if (!isCorrect) {
                const msg = document.createElement('div');
                msg.className = 'option wrong';
                msg.innerText = `الصح: ${q.events.join(' ')}`;
                container.appendChild(msg);
              }
              checkAnswer(isCorrect, btn);
            };
            container.appendChild(btn);
            list.addEventListener('dragover', e => {
              e.preventDefault();
              const after = [...list.querySelectorAll('.option:not(.dragging)')].find(c => e.clientY <= c.getBoundingClientRect().top + c.offsetHeight / 2);
              const dragging = list.querySelector('.dragging');
              if (!dragging) return;
              if (after) list.insertBefore(dragging, after); else list.appendChild(dragging);
            });
            list.querySelectorAll('.option').forEach(item => {
              item.addEventListener('dragstart', () => item.classList.add('dragging'));
              item.addEventListener('dragend', () => item.classList.remove('dragging'));
            });
            return;
          }
        }

        /* ===== Plot Twist ===== */
        function injectTwistStyles() {
            if (document.getElementById('plotTwistStyles')) return;
            const st = document.createElement('style');
            st.id = 'plotTwistStyles';
            st.textContent = `
              @keyframes ptFlash { 0%{opacity:0;transform:scale(.75)} 25%{opacity:1;transform:scale(1.05)} 85%{opacity:1;transform:scale(1)} 100%{opacity:0;transform:scale(1.08)} }
              @keyframes ptShake { 0%,100%{transform:translate(0,0) rotate(0)} 20%{transform:translate(-9px,5px) rotate(-1.5deg)} 40%{transform:translate(8px,-6px) rotate(1.5deg)} 60%{transform:translate(-7px,-4px) rotate(-1deg)} 80%{transform:translate(6px,5px) rotate(1deg)} }
              .pt-glitch { animation: ptShake .45s linear infinite !important; }
              @keyframes ptQuake { 0%,100%{transform:translate(0,0) rotate(0)} 15%{transform:translate(-14px,9px) rotate(-2deg)} 30%{transform:translate(13px,-10px) rotate(2deg)} 45%{transform:translate(-11px,-8px) rotate(-1.6deg)} 60%{transform:translate(11px,8px) rotate(1.6deg)} 80%{transform:translate(-7px,5px) rotate(-1deg)} }
              .pt-overlay.pt-quake { animation: ptQuake .5s linear infinite !important; }
              .pt-overlay.pt-quake h1 { animation: ptFlipText 1.1s ease-in-out infinite alternate !important; }
              @keyframes ptFlipText { from{transform:rotate(-3deg) scale(1)} to{transform:rotate(3deg) scale(1.05)} }
              .pt-overlay { position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; text-align:center; padding:24px; background: radial-gradient(circle at 50% 40%, #4a0000 0%, #12000a 55%, #000000 100%); direction:rtl; font-family:Cairo,sans-serif; }
              .pt-overlay .pt-sub { color:#ff0000; font-weight:900; letter-spacing:2px; font-size:13px; }
              .pt-overlay h1 { font-size:clamp(26px,7vw,44px); font-weight:900; color:#ffd700; text-shadow:0 0 26px rgba(239,68,68,.95); margin:0; }
              .pt-overlay p { font-size:clamp(14px,4vw,19px); font-weight:700; color:#fff; max-width:520px; line-height:1.7; margin:0; }
              .pt-overlay .pt-dismiss { margin-top:8px; min-width:140px; padding:12px 24px; border:2px solid #ffd700; border-radius:12px; background:#a80018; color:#fff; font:900 16px Cairo,sans-serif; cursor:pointer; box-shadow:0 0 18px rgba(255,215,0,.25); }
              .pt-overlay .pt-dismiss:focus-visible { outline:3px solid #fff; outline-offset:3px; }
            `;
            document.head.appendChild(st);
        }

        function showPlotTwist(title, text, effect) {
            injectTwistStyles();
            const previousOverlay = document.getElementById('quizTwistOverlay');
            if (previousOverlay) previousOverlay.remove();

            const overlay = document.createElement('div');
            overlay.id = 'quizTwistOverlay';
            overlay.className = 'pt-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'quizTwistTitle');
            overlay.setAttribute('aria-describedby', 'quizTwistDetail');

            const label = document.createElement('span');
            label.className = 'pt-sub';
            label.textContent = 'PLOT TWIST';
            const heading = document.createElement('h1');
            heading.id = 'quizTwistTitle';
            heading.textContent = title;
            const detail = document.createElement('p');
            detail.id = 'quizTwistDetail';
            detail.textContent = text;
            const dismiss = document.createElement('button');
            dismiss.type = 'button';
            dismiss.className = 'pt-dismiss';
            dismiss.textContent = (localStorage.getItem('lang') || 'ar') === 'en' ? 'Continue' : 'كمل';

            return new Promise(resolve => {
                const close = () => {
                    overlay.remove();
                    document.removeEventListener('keydown', onKeydown);
                    resolve();
                };
                const onKeydown = event => {
                    if (event.key === 'Escape') close();
                };
                dismiss.addEventListener('click', close, { once: true });
                document.addEventListener('keydown', onKeydown);
                overlay.append(label, heading, detail, dismiss);
                document.body.appendChild(overlay);
                // The visual-earthquake twist shakes the screen the player is looking at:
                // the overlay itself, for the six seconds the copy promises.
                if (effect === 'quake') {
                    overlay.classList.add('pt-quake');
                    setTimeout(() => overlay.classList.remove('pt-quake'), 6000);
                }
                dismiss.focus();
            });
        }

        function maybeStartTwist() {
            twistType = null; allInStake = 0;
            if (isSpeedrun || current === 0 || twistsUsed >= 2) return false;
            const isLast = current === currentQuestions.length - 1;
            if (isLast) {
                if (score < 4 || Math.random() > 0.45) return false;
                twistType = 'allin';
                allInStake = Math.floor(score / 2);
                twistDismissPromise = showPlotTwist('كل نقطك على الطاولة!', 'السؤال الأخير: جاوب صح وهتكسب ' + allInStake + ' نقطة زيادة. تغلط، والموقع يبلعهم.');
            } else {
                if (Math.random() > 0.22) return false;
                if (Math.random() < 0.5) {
                    twistType = 'reverse';
                    twistDismissPromise = showPlotTwist('المنطق اتقلب!', 'السؤال ده معكوس: الإجابة الغلط هي اللي بتكسب، والصح هيخسرك نقطة.');
                } else {
                    twistType = 'glitch';
                    twistDismissPromise = showPlotTwist('الزلزال البصري!', 'الشاشة هتتشقلب ٦ ثواني. اقرأ وانت ثابت لو قدرت.', 'quake');
                }
            }
            twistsUsed++;
            return true;
        }

        function loadQuestion() { 
            if (!currentQuestions || currentQuestions.length === 0) return;
            try { document.body.classList.remove('ptv-active'); } catch (e) {}
            if (current === 0) { twistsUsed = 0; twistType = null; allInStake = 0; }
            answered = false; timeLeft = isSpeedrun ? 5 : 20; 
            isFrozen = false;
            timerStoppedByItem = false;
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            
            if (voiceRecognition && isListening) {
                try { voiceRecognition.stop(); } catch(e){}
            }

            let activeLang = localStorage.getItem('lang') || 'ar';
            const q = currentQuestions[current]; 
            let qText = activeLang === 'ar' ? q.q_ar : q.q_en; if (!qText) qText = q.q_en || q.q_ar; 
            document.getElementById('question').innerText = qText; 
            
            const optEl = document.getElementById('options'); optEl.innerHTML = ''; 
            renderQuestionByType(q, qText, optEl);
            renderProgressSteps();

            document.dispatchEvent(new CustomEvent('nf:question-loaded', {
                detail: { question: q, index: current, total: currentQuestions.length }
            }));
            
            saveProgress();
            
            let scoreText = activeLang === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
            if (activeBoosts.double_xp) scoreText += 'x2';
            if (activeBoosts.double_coins) scoreText += 'x2';
            if (activeBoosts.double_lb) scoreText += 'x2';
            document.getElementById('score').innerText = scoreText; 
            
            document.getElementById('next').style.display = 'none'; document.getElementById('progress').style.width = ((current + 1) / currentQuestions.length * 100) + '%';
            
            document.getElementById('question').classList.add('cinematic-entrance');
            document.getElementById('options').classList.add('cinematic-entrance');

            const startTimer = () => { clearInterval(timerInterval); if (isPaused) return; timerInterval = setInterval(updateTimer, 1000); updateTimer(); };
            let twistStarted = false;
            twistDismissPromise = null;
            try { twistStarted = maybeStartTwist(); } catch (e) { console.warn('twist', e); }
            if (twistStarted) {
                Promise.resolve(twistDismissPromise).then(startTimer);
                if (twistType === 'glitch') {
                    const ps = document.getElementById('playScreen');
                    if (ps) { ps.classList.add('pt-glitch'); setTimeout(() => ps.classList.remove('pt-glitch'), 6000); }
                }
            } else { startTimer(); }

            const panel = document.getElementById('quizHelperPanel');
            if (panel && panel.style.display === 'block') renderHelperItems();
        }

        function updateTimer() { 
            if (isPaused || isFrozen) return;
            const timerEl = document.getElementById('timer');
            setTimerFace(formatTimerDisplay(timeLeft), timeLeft, isSpeedrun ? 5 : 20);
            
            let vignette = document.getElementById('redVignette');
            if (timeLeft <= 5 && !answered) {
                if (!vignette) { vignette = document.createElement('div'); vignette.id = 'redVignette'; vignette.className = 'red-vignette'; document.body.appendChild(vignette); }
            } else { if (vignette) vignette.remove(); }

            if (timeLeft <= 5) { timerEl.style.color = '#f44336'; playSound(sndTick); } else { timerEl.style.color = ''; } 
            if (timeLeft <= 0) { 
                clearInterval(timerInterval); 
                if (!answered) { 
                    answered = true; document.querySelectorAll('.option').forEach(o => o.classList.add('disabled')); 
                    let activeLang = localStorage.getItem('lang') || 'ar'; const q = currentQuestions[current]; let opts = activeLang === 'ar' ? q.options_ar : q.options_en; if (!opts) opts = q.options_en || q.options_ar; 
                    document.querySelectorAll('.option').forEach(o => { if(o.innerText === opts[q.answer]) o.classList.add('correct'); }); 
                    document.getElementById('next').style.display = 'inline-block'; 
                    if (!isChallengeMode && !isSpeedrun) { ghostTimes.push(20); }
                    playerAnswers.push(20); 
                    try {
                        if (twistType === 'allin' && allInStake > 0) {
                            score = Math.max(0, score - allInStake);
                            showToastMessage('الوقت خلص وخسرت الرهان: -' + allInStake + ' نقطة');
                            let tl2 = localStorage.getItem('lang') === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
                            document.getElementById('score').innerText = tl2;
                        }
                    } catch (e) { console.warn('twist-timeout', e); }
                } 
            } timeLeft--; 
        }

        function checkAnswer(isCorrect, el) { 
            if (answered) return;
            
            let activeLang = localStorage.getItem('lang') || 'ar'; 
            const q = currentQuestions[current]; 
            let opts = activeLang === 'ar' ? q.options_ar : q.options_en; 
            if (!opts) opts = q.options_en || q.options_ar;
            
            if (!isCorrect && secondChanceActive) {
                if ((userInventory['second_chance'] || 0) > 0) {
                    secondChanceActive = false;
                    userInventory['second_chance']--;
                    const updates = {};
                    updates[`users_data/${currentUser}/inventory/second_chance`] = userInventory['second_chance'] > 0 ? userInventory['second_chance'] : null;
                    window.update(window.ref(window.db), updates).catch(e => console.warn(e));
                    renderHelperItems();
                    
                    document.querySelectorAll('.option').forEach(o => o.classList.remove('disabled'));
                    el.classList.add('wrong');
                    setTimeout(() => el.classList.remove('wrong'), 800);
                    el.classList.add('disabled');
                    showToastMessage('فرصة تانية! جرب تاني!');
                    playSound(sndWrong);
                    return;
                } else {
                    secondChanceActive = false;
                }
            }
            
            answered = true; 
            clearInterval(timerInterval); 
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            
            let vignette = document.getElementById('redVignette');
            if (vignette) vignette.remove();

            const allOpts = document.querySelectorAll('.option'); allOpts.forEach(o => o.classList.add('disabled')); allOpts.forEach(o => { if(o.innerText === opts[q.answer]) o.classList.add('correct'); }); 
            
            let timeTaken = 20 - timeLeft;
            playerAnswers.push(timeTaken); 

            // حساب الإجابات السريعة (existing)
            if (isCorrect && timeTaken <= 3) {
                window.get(window.ref(window.db, 'users_data/' + currentUser + '/fast_answers')).then(snap => {
                    let fast = snap.exists() ? snap.val() : 0;
                    window.set(window.ref(window.db, 'users_data/' + currentUser + '/fast_answers'), fast + 1);
                });
            }

            // DAILY QUESTS: fast_answers tracking
            if (isCorrect && timeTaken <= 5 && window.NFDailyQuests) {
                try { window.NFDailyQuests.trackProgress('fast_answers', 1); } catch(e) {}
            }

            try {
            if (twistType === 'reverse') {
                if (isCorrect) { score = Math.max(0, score - 1); showToastMessage('التويست: الإجابة الصح خسرتك نقطة!'); }
                else { score += 2; showToastMessage('التويست في صفك: +2 نقطة!'); }
            } else if (twistType === 'allin') {
                if (isCorrect) { score += allInStake; showToastMessage('كسبت الرهان: +' + allInStake + ' نقطة!'); }
                else { score = Math.max(0, score - allInStake); showToastMessage('خسرت الرهان: -' + allInStake + ' نقطة'); }
            }
            } catch (e) { console.warn('twist-score', e); }

            if (isCorrect) { 
                if (twistType !== 'reverse' && twistType !== 'allin') score += isSpeedrun ? 2 : 1; playSound(sndCorrect);
                const rect = el.getBoundingClientRect(); const x = (rect.left + rect.width / 2) / window.innerWidth; const y = (rect.top + rect.height / 2) / window.innerHeight;
                confetti({ particleCount: 30, spread: 60, origin: { x: x, y: y }, colors: ['#ffd700', '#ff3333', '#ffffff'], ticks: 100, gravity: 0.8, scalar: 0.8 });
            } else { 
                el.classList.add('wrong'); playSound(sndWrong); 
                
                document.getElementById('playScreen').classList.add('screen-glitch');
                document.getElementById('playScreen').classList.add('cinematic-glitch');
                setTimeout(() => { 
                    document.getElementById('playScreen').classList.remove('screen-glitch'); 
                    document.getElementById('playScreen').classList.remove('cinematic-glitch');
                }, 500);
            } 
            
            let scoreText = activeLang === 'en' ? `Question ${current + 1} of ${currentQuestions.length} | Score: ${score}` : `سؤال ${current + 1} من ${currentQuestions.length} | النقاط: ${score}`;
            if (activeBoosts.double_xp) scoreText += 'x2';
            if (activeBoosts.double_coins) scoreText += 'x2';
            if (activeBoosts.double_lb) scoreText += 'x2';
            document.getElementById('score').innerText = scoreText;
            
            document.getElementById('next').style.display = 'inline-block'; 
            if (!isChallengeMode && !isSpeedrun) { ghostTimes.push(20 - timeLeft); }
            if('speechSynthesis' in window) window.speechSynthesis.resume();
            
            saveProgress();
            renderHelperItems();

            document.dispatchEvent(new CustomEvent('nf:answer-result', {
                detail: { isCorrect, timeTaken, questionIndex: current, element: el }
            }));
        }

        window.nextQuestion = function() { current++; if (current < currentQuestions.length) { loadQuestion(); } else { showFinal(); } }

        function getPlayerPersona(score, total, avgTime) {
            let persona = "", personaDesc = "";
            const isAr = (localStorage.getItem('lang') || 'ar') === 'ar';
            if (score >= (total * 0.8)) {
                if (avgTime <= 6) { persona = isAr ? "الأسطورة" : "The Legend"; personaDesc = isAr ? "بتجاوب بسرعة رهيبة ودقة عالية جداً. أنت عبقري!" : "You answer incredibly fast with high accuracy. You're a genius!"; }
                else { persona = isAr ? "المفكر الاستراتيجي" : "The Strategist"; personaDesc = isAr ? "بتاخد وقتك في التفكير وبتطلع دايماً صح. ذكاء خارق!" : "You take your time thinking and always get it right. Brilliant!"; }
            } else if (score >= (total * 0.5)) {
                if (avgTime <= 6) { persona = isAr ? "المتهور" : "The Reckless"; personaDesc = isAr ? "بتجاوب بسرعة جداً، لكن ساعات بتغلط بسبب التسرع. خد وقتك شوية!" : "You answer very fast, but sometimes make mistakes due to haste. Take your time!"; }
                else { persona = isAr ? "المتوازن" : "The Balanced"; personaDesc = isAr ? "أداءك حلو ومتوازن، محتاج شوية تدريب عشان تبقى أسطورة." : "Your performance is good and balanced, needs a little training to be a legend."; }
            } else {
                if (avgTime <= 6) { persona = isAr ? "المخاطر" : "The Gambler"; personaDesc = isAr ? "بتخمن بسرعة من غير ما تفكر كتير. جرب تقرا السؤال كويس!" : "You guess quickly without thinking much. Try reading the question well!"; }
                else { persona = isAr ? "المتأمل" : "The Contemplator"; personaDesc = isAr ? "بتاخد وقتك جداً في التفكير وبتغلط كتير. محتاج تراجع معلوماتك." : "You take a very long time thinking and make many mistakes. You need to review your info."; }
            }
            return { persona, personaDesc };
        }

        async function showFinal() {
            clearInterval(timerInterval); 
            if (currentFreezeTick) { clearInterval(currentFreezeTick); currentFreezeTick = null; }
            isFrozen = false;
            stopMedia();

            clearProgress();

            const helperBtn = document.getElementById('quizHelperBtn');
            const helperPanel = document.getElementById('quizHelperPanel');
            const boostInd = document.getElementById('boostIndicator');
            const vcControls = document.getElementById('voice-controls');
            if (helperBtn) helperBtn.style.display = 'none';
            if (helperPanel) helperPanel.style.display = 'none';
            if (boostInd) boostInd.style.display = 'none';
            if (vcControls) vcControls.style.display = 'none';
            
            document.getElementById('progress').style.width = '100%'; 
            if (score > (currentQuestions.length / 2)) { confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }); }
            
            let vignette = document.getElementById('redVignette');
            if (vignette) vignette.remove();

            let activeLang = localStorage.getItem('lang') || 'ar';

            const storyStage = localStorage.getItem('story_stage');
            if (storyStage && score >= 5) {
                const [chId, idx] = storyStage.split('|');
                import('./features/story-mode.js').then(m => m.completeStage(chId, parseInt(idx))).catch(e => {});
                localStorage.removeItem('story_stage');
                showToastMessage('أنجزت مرحلة في القصة!');
            }

            if (isChallengeMode && !myRoomCode) { setTimeout(() => { window.location.href = 'index.html'; }, 3000); return; }
            {   // one end screen for solo and duel: the duel only fills the comparison slot
                let realHighScore = Number(localStorage.getItem(currentSaveKey)) || highestScore || 0;
                if (score > realHighScore) {
                    localStorage.setItem(currentSaveKey, score);
                    realHighScore = score;
                }

                let avgTime = 0;
                if (playerAnswers.length > 0) {
                    let sum = playerAnswers.reduce((a, b) => a + b, 0);
                    avgTime = Math.round(sum / playerAnswers.length);
                }

                const { persona, personaDesc } = getPlayerPersona(score, currentQuestions.length, avgTime);
                
                let xpGain = score;

                // ── reward tiers ────────────────────────────────────────────────
                // Absolute correct-answer counts, set by Ahmed (not percentages):
                //   10+ correct → 1 gem + 20 coins | 5–9 → 5 coins | under 5 → 1 coin
                // Gems are a premium currency: they are never multiplied by the
                // seasonal multiplier or the double-coins boost.
                const REWARD_TIERS = [
                    { min: 10, coins: 20, gems: 1 },
                    { min: 5,  coins: 5,  gems: 0 },
                    { min: 0,  coins: 1,  gems: 0 }
                ];
                const rewardTier = REWARD_TIERS.find(t => score >= t.min) || REWARD_TIERS[REWARD_TIERS.length - 1];
                let coinGain = rewardTier.coins;
                const gemGain = rewardTier.gems;
                let lbScore = score;

                let seasonalMultiplier = 1;
                if (window.NFSeasonal && window.db) {
                    const seasonsSnap = await window.get(window.ref(window.db, 'seasonal_events'));
                    const seasons = seasonsSnap.val() || {};
                    const now = Date.now();
                    const active = Object.entries(seasons).filter(([, e]) => e.active && now >= e.startAt && now <= e.endAt).map(([id, e]) => ({ id, ...e }));
                    seasonalMultiplier = window.NFSeasonal.getSeasonMultiplier(quizKey, active);
                }

                xpGain = Math.floor(xpGain * seasonalMultiplier);
                coinGain = Math.floor(coinGain * seasonalMultiplier);

                if (activeBoosts.double_xp) xpGain *= 2;
                if (activeBoosts.double_coins) coinGain *= 2;
                if (activeBoosts.double_lb) lbScore *= 2;
                
                let boostSummaryHtml = '';
                if (activeBoosts.double_xp || activeBoosts.double_coins || activeBoosts.double_lb || activeBoosts.ghost_mode || seasonalMultiplier > 1) {
                    let parts = [];
                    if (seasonalMultiplier > 1) parts.push(`حدث موسمي: ×${seasonalMultiplier}`);
                    if (activeBoosts.double_xp) parts.push(`XP: +${xpGain}`);
                    if (activeBoosts.double_coins) parts.push(`${activeLang === 'en' ? 'Coins' : 'كوينز'}: +${coinGain}`);
                    if (activeBoosts.double_lb) parts.push(`${activeLang === 'en' ? 'Leaderboard' : 'ليدربورد'}: +${lbScore}`);
                    if (activeBoosts.ghost_mode) parts.push(`${activeLang === 'en' ? 'Name hidden' : 'الاسم مخفي'}`);
                    boostSummaryHtml = `<div style="margin-top: 15px; padding: 12px; background: rgba(255,215,0,0.1); border: 1px solid #ffd700; border-radius: 10px;"><h4 style="color:#ffd700; margin-bottom:8px; font-size:16px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M13.4 2.4 5.6 13.6h5.2L10.2 21.6 18.4 10.4h-5.2z"/></svg> ${activeLang === 'en' ? 'Boosts Applied' : 'التعزيزات المطبقة'}</h4>${parts.map(p=>`<p style="font-size:14px; color:#ddd; margin:4px 0;">${p}</p>`).join('')}</div>`;
                }

                const playScreen = document.getElementById('playScreen');
                if (playScreen) playScreen.classList.remove('cinema-difficulty-easy', 'cinema-difficulty-medium', 'cinema-difficulty-hard');

                // ── victory summary ────────────────────────────────────────────
                // Built to the reference end screen: crest, headline, big score, level/XP
                // row, reward chips, four stat cards, actions. Every number comes from
                // something the quiz really tracks; nothing is invented.
                let userXp = 0;
                try {
                    if (window.db && currentUser && currentUser !== 'Unknown') {
                        const xpSnap = await window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp'));
                        userXp = Number(xpSnap.val() || 0);
                    }
                } catch (e) {}
                const isEn = activeLang === 'en';
                const V = (ar, en) => (isEn ? en : ar);
                const totalQ = currentQuestions.length || 1;
                const correctCount = Math.max(0, Math.min(score, totalQ));
                const pct = Math.round((correctCount / totalQ) * 100);
                const levelNow = Math.floor(userXp / 1000) + 1;
                const xpInLevel = Math.max(0, userXp - (levelNow - 1) * 1000);
                const xpPct = Math.max(3, Math.min(100, Math.round((xpInLevel / 1000) * 100)));
                const xpAfter = userXp + Math.max(0, xpGain);
                const levelAfter = Math.floor(xpAfter / 1000) + 1;
                const boostsApplied = Object.keys(activeBoosts || {}).filter(k => activeBoosts[k]).length;
                const endStats = window.__nfEndStats || {};
                const bestStreak = Number(endStats.maxStreak || 0);
                const bonus = Number(allInStake || 0);
                const verdict = pct >= 80 ? V('نصر ساحق!', 'Crushing victory!')
                              : pct >= 50 ? V('أداء محترم!', 'Solid run!')
                              : V('محاولة شجاعة!', 'Brave attempt!');
                const verdictSub = pct >= 80 ? V('تم حل حبكة القصة بالكامل', 'You cracked the whole plot')
                                 : pct >= 50 ? V('حبكة القصة بدأت تتضح', 'The plot is taking shape')
                                 : V('لسه في حاجات مخفية في القصة', 'There are still twists hidden');

                const IC = {
                    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5v2a3 3 0 0 0 3 3"/><path d="M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4"/><path d="M9 21h6"/><path d="M10 17h4l1 4H9l1-4Z"/></svg>',
                    laurel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20c-2-3-2.5-7-1-11"/><path d="M5 9c1.6.2 2.6 1.2 3 2.6"/><path d="M4.6 13c1.7 0 2.9.9 3.4 2.3"/><path d="M18 20c2-3 2.5-7 1-11"/><path d="M19 9c-1.6.2-2.6 1.2-3 2.6"/><path d="M19.4 13c-1.7 0-2.9.9-3.4 2.3"/></svg>',
                    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v7.6"/><path d="M9.7 10.2h3.4a1.7 1.7 0 0 1 0 3.4H9.7"/></svg>',
                    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg>',
                    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>',
                    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
                    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c3.6 0 6-2.3 6-5.4 0-4.2-4.2-5.9-4.2-9.6C10.2 7.4 9 9.4 9 11.2c0 1.2.6 2 .6 2.8 0 1.1-.9 1.6-1.6 1.6-.9 0-1.4-.6-1.6-1.3-.3.9-.4 1.6-.4 2.3C6 18.7 8.4 21 12 21Z"/></svg>',
                    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L11.8 7"/><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0L6 13a3.5 3.5 0 0 0 5 5l1.2-1.2"/></svg>',
                    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4h4"/></svg>',
                    trophySmall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M12 13v4"/><path d="M9.5 21h5"/></svg>',
                    gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9Z"/><path d="M3 9h18"/><path d="M12 3 8.5 9 12 21l3.5-12Z"/></svg>',
                    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg>',
                    userPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="8" r="3.5"/><path d="M3.5 20c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M18 8v6"/><path d="M15 11h6"/></svg>'
                };

                document.getElementById('question').innerHTML = `<div class="ptv-wrap" dir="${isEn ? 'ltr' : 'rtl'}">
                    <div class="ptv-crest">
                        <span class="ptv-laurel">${IC.laurel}</span>
                        <span class="ptv-trophy">${IC.trophy}</span>
                        <span class="ptv-laurel">${IC.laurel}</span>
                    </div>
                    <h1 class="ptv-title">${verdict}</h1>
                    <p class="ptv-sub">${verdictSub}</p>

                    <div class="ptv-score"><b>${correctCount}</b><span>/</span><i>${totalQ}</i></div>
                    <div class="ptv-score-label">${V('النقاط الإجمالية', 'Total score')}</div>
                    ${bonus > 0 ? `<div class="ptv-bonus">+${bonus} ${V('مكافأة الماتش', 'match bonus')}</div>` : ''}

                    <div class="ptv-level">
                        <div class="ptv-level-badge">${levelNow}</div>
                        <div class="ptv-xp">
                            <div class="ptv-xp-head">
                                <span>${levelAfter > levelNow ? V('مستوى جديد: ', 'New level: ') + levelAfter : V('مستواك: ', 'Level: ') + levelNow}</span>
                                <span class="ptv-xp-num">${xpInLevel.toLocaleString('en-US')} / 1,000 XP (+${Math.max(0, xpGain)} XP)</span>
                            </div>
                            <div class="ptv-bar"><i style="width:${xpPct}%"></i></div>
                        </div>
                    </div>

                    <div class="ptv-rewards">
                        <div class="ptv-chip">${IC.coin}<b>+${coinGain}</b><small>${V('عملة', 'coins')}</small></div>
                        ${gemGain > 0 ? `<div class="ptv-chip">${IC.gem}<b>+${gemGain}</b><small>${V('جوهرة', 'gem')}</small></div>` : ''}
                        ${lbScore > 0 ? `<div class="ptv-chip">${IC.trophySmall}<b>+${lbScore}</b><small>${V('نقاط الصدارة', 'leaderboard')}</small></div>` : ''}
                    </div>

                    <div class="ptv-stats">
                        <div class="ptv-stat">${IC.target}<b>${correctCount} / ${totalQ}</b><small>${V('نسبة الإجابة', 'Answer rate')}</small></div>
                        <div class="ptv-stat">${IC.bolt}<b>${boostsApplied}</b><small>${V('التعزيزات المطبقة', 'Boosts used')}</small></div>
                        <div class="ptv-stat">${IC.clock}<b>${avgTime}s</b><small>${V('متوسط الوقت', 'Average time')}</small></div>
                        <div class="ptv-stat">${IC.flame}<b>${bestStreak > 0 ? bestStreak : '—'}</b><small>${V('أطول سلسلة إجابات', 'Longest streak')}</small></div>
                    </div>

                    <div id="nfChallengeResult"></div>

                    <div class="ptv-actions">
                        <button class="ptv-btn ptv-red" onclick="window.NFChallengeLink && window.NFChallengeLink.share()">${IC.link}<span>${V('تحدِّ صديقك 1v1', 'Challenge a friend 1v1')}</span></button>
                        <button class="ptv-btn ptv-purple" onclick="location.reload()">${IC.replay}<span>${V('لعب مجدداً', 'Play again')}</span></button>
                    </div>

                    <div class="ptv-links">
                        <a href="#" onclick="window.NFChallengeLink && window.NFChallengeLink.share(); return false;">${IC.userPlus}${V('دعوة صديقك', 'Invite a friend')}</a>
                        <a href="leaderboard.html">${IC.trophySmall}${V('عرض لوحة الصدارة', 'View leaderboard')}</a>
                        <a href="index.html">${IC.home}${V('العودة للرئيسية', 'Back home')}</a>
                    </div>

                    <div class="ptv-persona">
                        <div class="ptv-persona-name">${persona}</div>
                        <p class="ptv-persona-desc">${personaDesc}</p>
                        <p class="ptv-persona-time">${V('(متوسط سرعة إجابتك: ' + avgTime + ' ثانية)', '(Your average answer time: ' + avgTime + 's)')}</p>
                    </div>

                    ${boostSummaryHtml}

                    <div class="share-container" style="margin-top: 14px;">
                        <div class="share-title">${V('شارك نتيجتك مع أصحابك!', 'Share your result with friends!')}</div>
                        <div class="share-buttons">
                            <button class="share-btn share-wa" onclick="shareResult('whatsapp')" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4 0 1.4 1 2.8 1.2 3 .1.2 1.9 3 4.7 4.1 2.3.9 2.8.8 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.2-.2-.2-.5-.4z"/><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg><span>WhatsApp</span></button>
                            <button class="share-btn share-tg" onclick="shareResult('telegram')" aria-label="Telegram"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M21.9 4.3 19 19.2c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.4 8-7.2c.3-.3-.1-.5-.5-.2l-9.9 6.2-4.3-1.3c-.9-.3-.9-.9.2-1.3l16.7-6.4c.8-.3 1.5.2 1.2 1.1z"/></svg><span>Telegram</span></button>
                            <button class="share-btn share-fb" onclick="shareResult('facebook')" aria-label="Facebook"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.3-1.5 1.6-1.5h1.6V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.6V13h2.7v8h3.2z"/></svg><span>Facebook</span></button>
                            <button class="share-btn share-tw" onclick="shareResult('twitter')" aria-label="X"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="flex:0 0 auto;"><path d="M17.5 3h3l-6.6 7.5L21.7 21h-5.9l-4.1-5.4L6.9 21H3.9l7-8-6.9-10h6l3.7 4.9L17.5 3zm-1 16.2h1.6L7.6 4.7H5.9l10.6 14.5z"/></svg><span>X</span></button>
                        </div>
                    </div>
                    <div id="ghostV2Container" style="margin-top:12px;"></div>
                </div>`;
                
                document.getElementById('options').innerHTML = ''; document.getElementById('timer').style.display = 'none';
                try { document.body.classList.add('ptv-active'); } catch (e) {}
                document.getElementById('score').innerText = ''; document.getElementById('next').style.display = 'none';
                const backBtn = document.getElementById('backBtn'); if (backBtn) backBtn.style.display = 'flex';
                if (window.NFChallengeLink) window.NFChallengeLink.onResult(score, currentQuestions.length);
                // the summary is tall and the challenge box used to yank the page to its own middle:
                // land on the top of the summary once, after the box has been written
                try {
                    const goTop = () => { const w = document.querySelector('.ptv-wrap'); if (w && w.scrollIntoView) w.scrollIntoView({ block: 'start', behavior: 'auto' }); else window.scrollTo(0, 0); };
                    goTop(); setTimeout(goTop, 60); setTimeout(goTop, 260);
                } catch (e) {}

                if (window.NFGhostV2) {
                    window.NFGhostV2.updateGhostLeaderboard(quizKey, score, avgTime);
                    window.NFGhostV2.renderGhostModeSelector(quizKey, document.getElementById('ghostV2Container'));
                }

                if (window.db && currentUser !== 'Unknown') { 
                    window.set(window.ref(window.db, 'scores/' + currentUser + '/' + currentSaveKey + '/' + Date.now()), { score: score, total: currentQuestions.length, time: new Date().toISOString() }); 
                    
                    // تذاكر الموسم: إضافة نقاط (نضرب السكور في 2)
                    if (window.NFSeasonPass) {
                        window.NFSeasonPass.addSeasonXP(score * 2);
                    }
                    
                    if (!activeBoosts.ghost_mode) {
                        window.set(window.ref(window.db, 'leaderboard/' + currentUser + '/' + currentSaveKey + '/' + Date.now()), { score: lbScore, total: currentQuestions.length, time: new Date().toISOString() }); 
                    }
                    
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp')).then(snap => { 
                        let xp = snap.exists() ? snap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/xp'), xp + xpGain); 
                    }); 
                    
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/coins')).then(coinSnap => {
                        let currentCoins = coinSnap.exists() ? coinSnap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/coins'), currentCoins + coinGain);
                    });

                    // win / loss counters — same line the confetti already uses:
                    // more than half the questions right counts as a win
                    const roundWin = score > (currentQuestions.length / 2);
                    runTransaction(window.ref(window.db, 'users_data/' + currentUser + '/stats/' + (roundWin ? 'quizWins' : 'quizLosses')), (cur) => (Number(cur) || 0) + 1)
                        .catch(e => console.warn('stat write failed', e));

                    if (gemGain > 0) {
                        runTransaction(window.ref(window.db, 'users_data/' + currentUser + '/gems'), (cur) => (Number(cur) || 0) + gemGain)
                            .catch(e => console.warn('gem award failed', e));
                    }

                    window.push(window.ref(window.db, 'activity_feed'), { user: currentUser, action: "أنهى", detail: "كويز " + (quizKey.toUpperCase()) + " بنتيجة " + score, time: Date.now() });

                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/team')).then(teamSnap => {
                        if (teamSnap.exists()) {
                            const playerTeam = teamSnap.val();
                            window.get(window.ref(window.db, 'teams/' + playerTeam)).then(currentScoreSnap => {
                                let currentScore = currentScoreSnap.exists() ? currentScoreSnap.val() : 0;
                                window.set(window.ref(window.db, 'teams/' + playerTeam), currentScore + score);
                            });
                        }
                    });

                    window.push(window.ref(window.db, 'users_data/' + currentUser + '/history'), {
                        title: "أنهى كويز: " + quizKey.toUpperCase(), description: "بنتيجة " + score + " من " + currentQuestions.length, time: Date.now()
                    });
                    
                    const today = new Date().toDateString();
                    window.get(window.ref(window.db, 'users_data/' + currentUser + '/lastPlay')).then(snap => {
                        let lastPlay = snap.exists() ? snap.val() : null; let currentStreak = 0;
                        window.get(window.ref(window.db, 'users_data/' + currentUser + '/streak')).then(s => { currentStreak = s.exists() ? s.val() : 0; });
                        if (lastPlay !== today) {
                            let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
                            if (lastPlay === yesterday.toDateString()) { currentStreak++; } else { currentStreak = 1; }
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/streak'), currentStreak);
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/lastPlay'), today);
                            let bonusXP = currentStreak * 5; 
                            window.get(window.ref(window.db, 'users_data/' + currentUser + '/xp')).then(xpSnap => {
                                let xp = xpSnap.exists() ? xpSnap.val() : 0; window.set(window.ref(window.db, 'users_data/' + currentUser + '/xp'), xp + bonusXP);
                                showToastMessage(`ستريك ${currentStreak} أيام! خدت ${bonusXP} XP مكافأة!`);
                            });
                        }
                    });

                    if (isSpeedrun) {
                        const totalTime = Math.floor((Date.now() - startTime) / 1000);
                        window.push(window.ref(window.db, 'speedrun_scores'), { user: currentUser, quiz: quizKey, score: score, total: currentQuestions.length, time: totalTime, date: Date.now() });
                        window.get(window.ref(window.db, 'users_data/' + currentUser + '/speedruns_played')).then(snap => {
                            let sr = snap.exists() ? snap.val() : 0;
                            window.set(window.ref(window.db, 'users_data/' + currentUser + '/speedruns_played'), sr + 1);
                        });
                        showToastMessage(`أنهيت السبيد ران في ${totalTime} ثانية!`);
                    }
                    
                    window.set(window.ref(window.db, 'users_data/' + currentUser + '/persona'), persona);

                    // ضرب الزعيم العالمي
                    if (!isChallengeMode && !isSpeedrun) {
                        sendDamageToBoss(score);
                    }

                    // DAILY QUESTS TRACKING — بعد حفظ كل حاجة
                    if (window.NFDailyQuests) {
                        try {
                            window.NFDailyQuests.trackProgress('play_count', 1);
                            window.NFDailyQuests.trackProgress('correct_count', score);
                            window.NFDailyQuests.trackProgress('unique_quizzes', 1, { quizKey });
                            window.NFDailyQuests.trackProgress('coins_earned', coinGain);
                            if (score === currentQuestions.length) {
                                window.NFDailyQuests.trackProgress('perfect_quiz', 1);
                            }
                            if (isSpeedrun) {
                                window.NFDailyQuests.trackProgress('speedrun_count', 1);
                            }
                        } catch(e) { console.warn('Quest tracking error:', e); }
                    }
                }

                document.body.addEventListener('click', function playVoiceOnce() {
                    speakText(activeLang === 'ar' ? `أنت ${persona.replace(/[^\u0600-\u06FF\s]/g, '')}. ${personaDesc}` : `You are ${persona}. ${personaDesc}`, activeLang);
                    document.body.removeEventListener('click', playVoiceOnce);
                }, { once: true });

                document.dispatchEvent(new CustomEvent('nf:quiz-complete', {
                    detail: { score, total: currentQuestions.length, isSpeedrun }
                }));

                // ---- duel: the comparison slot fills the moment the opponent finishes ----
                if (isChallengeMode && myRoomCode) {
                    try {
                        const duelTotal = currentQuestions.length || 1;
                        const cmp = document.getElementById('nfChallengeResult');
                        const waitingText = activeLang === 'en'
                            ? 'Waiting for your opponent to finish...'
                            : 'في انتظار ما يخلص خصمك...';
                        if (cmp) cmp.innerHTML = '<div class="nf-duel-waiting">' + waitingText + '</div>';
                        const updateData = {};
                        if (myRole === 'player1') updateData.player1_score = score;
                        else updateData.player2_score = score;
                        window.update(window.ref(window.db, 'rooms/' + myRoomCode), updateData).then(() => {
                            window.onValue(window.ref(window.db, 'rooms/' + myRoomCode), (snapshot) => {
                                const data = snapshot.val();
                                if (!data) return;
                                if (typeof data.player1_score === 'number' && typeof data.player2_score === 'number') {
                                    const myScore = myRole === 'player1' ? data.player1_score : data.player2_score;
                                    const opScore = myRole === 'player1' ? data.player2_score : data.player1_score;
                                    const opName = (myRole === 'player1' ? data.player2_name : data.player1_name)
                                        || (activeLang === 'en' ? 'Opponent' : 'الخصم');
                                    if (myScore > opScore && window.NFDailyQuests) {
                                        try { window.NFDailyQuests.trackProgress('challenge_win', 1); } catch (e) {}
                                    }
                                    try {
                                        if (window.NFChallengeLink && window.NFChallengeLink.setDuel) {
                                            window.NFChallengeLink.setDuel(opName, opScore, duelTotal);
                                            window.NFChallengeLink.onResult(myScore, duelTotal);
                                        }
                                    } catch (e) {}
                                    try { window.remove(window.ref(window.db, 'rooms/' + myRoomCode)); } catch (e) {}
                                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                                }
                            });
                        });
                    } catch (e) {}
                }
            }
        }

        window.shareResult = function(platform) { 
            const activeLang = localStorage.getItem('lang') || 'ar';
            const quizName = currentSaveKey.split('_')[0].toUpperCase(); 
            const text = activeLang === 'en' ? `I scored ${score}/${currentQuestions.length} on the ${quizName} quiz on Plot Twist. Can you beat my score?` : `حصلت على ${score}/${currentQuestions.length} في كويز ${quizName} على Plot Twist. تقدر تكسر رقمي؟`; 
            const url = window.location.href; const encodedText = encodeURIComponent(text); const encodedUrl = encodeURIComponent(url); 
            if (platform === 'whatsapp') window.open(`https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`, '_blank'); 
            else if (platform === 'telegram') window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, '_blank'); 
            else if (platform === 'facebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank'); 
            else if (platform === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, '_blank'); 
            else if (platform === 'native' && navigator.share) navigator.share({ title: 'Plot Twist', text: text, url: url }).catch(console.error); 
            else dlg.alert(activeLang === 'en' ? "Sharing is not supported." : "المشاركة غير مدعومة."); 
        };

        window.startGhostQuiz = function() { 
            current = 0; let ghostScore = 0; let activeLang = localStorage.getItem('lang') || 'ar';
            const helperBtn = document.getElementById('quizHelperBtn');
            const helperPanel = document.getElementById('quizHelperPanel');
            if (helperBtn) helperBtn.style.display = 'none';
            if (helperPanel) helperPanel.style.display = 'none';
            
            document.getElementById('question').innerHTML = `<h2 style="color:var(--blue); text-align:center;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg> ${activeLang === 'en' ? 'Ghost Mode' : 'وضع الشبح'}</h2><p style="text-align:center; color:#aaa;">${activeLang === 'en' ? 'Answer before your ghost!' : 'جاوب قبل الشبح بتاعك!'}</p>`;
            document.getElementById('options').innerHTML = ''; document.getElementById('next').style.display = 'none'; document.getElementById('score').innerText = ''; document.getElementById('backBtn').style.display = 'none'; document.getElementById('timer').style.display = 'none';
            let ghostInterval;
            function runGhost() {
                if (current >= currentQuestions.length) {
                    clearInterval(ghostInterval);
                    document.getElementById('question').innerHTML = `<div style="text-align:center; padding:20px;"><h2 style="color:var(--blue); font-size:36px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg> ${activeLang === 'en' ? 'Ghost Mode Over!' : 'انتهى وضع الشبح!'}</h2><p style="font-size:22px;">${activeLang === 'en' ? 'Your Score' : 'نتيجتك'}: ${ghostScore} / ${currentQuestions.length}</p><button onclick="location.reload()" style="margin-top:20px; padding:12px 30px; background:#0088cc; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:18px;">${activeLang === 'en' ? 'Play Again' : 'العب تاني'}</button></div>`;
                    document.getElementById('options').innerHTML = ''; return;
                }
                let currentGhostTime = ghostTimes[current] !== undefined ? ghostTimes[current] : 20; if (currentGhostTime <= 0) currentGhostTime = 1;
                const q = currentQuestions[current]; let qText = activeLang === 'ar' ? q.q_ar : q.q_en; if (!qText) qText = q.q_en; let opts = activeLang === 'ar' ? q.options_ar : q.options_en; if (!opts) opts = q.options_en;
                document.getElementById('question').innerHTML = `<div style="text-align:center; padding:20px;"><p style="font-size:14px; color:#aaa;">${activeLang === 'en' ? 'Ghost Time:' : 'وقت الشبح:'} <span id="ghostTimer" style="color:var(--blue); font-weight:bold;">${currentGhostTime}</span>s</p><h3 style="font-size:22px; margin:10px 0;">${qText}</h3></div>`;
                const optEl = document.getElementById('options'); optEl.innerHTML = ''; let optionsWithAnswers = opts.map((opt, index) => ({ text: opt, isCorrect: index === q.answer })); optionsWithAnswers.sort(() => Math.random() - 0.5); let answeredGhost = false;
                optionsWithAnswers.forEach((opt, displayIndex) => {
                    const div = document.createElement('div');
                    div.className = 'option answer-option';
                    decorateAnswerOption(div, displayIndex);
                    div.innerText = opt.text;
                    div.onclick = () => {
                        if (answeredGhost) return; answeredGhost = true; clearInterval(ghostInterval);
                        if (opt.isCorrect) { ghostScore++; div.classList.add('correct'); confetti({ particleCount: 20, spread: 50, origin: { y: 0.6 } }); } else { div.classList.add('wrong'); document.getElementById('playScreen').classList.add('screen-glitch'); setTimeout(() => document.getElementById('playScreen').classList.remove('screen-glitch'), 400); }
                        document.querySelectorAll('.option').forEach(o => { if (o.innerText === opts[q.answer]) o.classList.add('correct'); });
                        setTimeout(() => { current++; runGhost(); }, 1500);
                    };
                    optEl.appendChild(div);
                });
                let timer = currentGhostTime;
                ghostInterval = setInterval(() => {
                    timer--; const timerEl = document.getElementById('ghostTimer'); if (timerEl) timerEl.innerText = timer;
                    if (timer <= 0) {
                        clearInterval(ghostInterval);
                        if (!answeredGhost) {
                            answeredGhost = true; document.querySelectorAll('.option').forEach(o => o.classList.add('disabled')); document.querySelectorAll('.option').forEach(o => { if (o.innerText === opts[q.answer]) o.classList.add('correct'); });
                            showToastMessage(`${activeLang === 'en' ? 'Ghost answered first!' : 'الشبح جاوب الأول!'}`);
                            setTimeout(() => { current++; runGhost(); }, 1500);
                        }
                    }
                }, 1000);
            }
            setTimeout(runGhost, 1000);
        }

        async function showResumePrompt() {
          let prog = loadProgress();
          
          if (currentUser !== 'Unknown' && window.db) {
              try {
                  const dbProgSnap = await window.get(window.ref(window.db, `users_data/${currentUser}/progress/${quizKey}`));
                  if (dbProgSnap.exists()) {
                      const dbProg = dbProgSnap.val();
                      if (!prog || dbProg.savedAt > prog.savedAt) {
                          prog = dbProg;
                          localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
                      }
                  }
              } catch(e) { console.log('Firebase fetch progress failed', e); }
          }

          if (!prog) return;
          // The saved position is the first question: there is nothing to resume.
          if (Number(prog.current) === 0) return;
          document.querySelectorAll('.resume-notice, .resume-box').forEach(b => b.remove());
          const box = document.createElement('div');
          box.className = 'resume-notice';
          box.setAttribute('role', 'status');
          box.innerHTML = `
            <span class="resume-notice-text">\u0639\u0646\u062f\u0643 \u062a\u0642\u062f\u0645 \u0645\u062d\u0641\u0648\u0638 (\u0633\u0624\u0627\u0644 ${prog.current + 1})</span>
            <span class="resume-notice-actions">
              <button type="button" class="resume-notice-btn resume-notice-primary" onclick="window._resumeQuiz()">\u0643\u0645\u0644</button>
              <button type="button" class="resume-notice-btn resume-notice-ghost" onclick="window._discardSavedProgress(this)">\u062c\u062f\u064a\u062f</button>
            </span>`;
          const anchor = document.getElementById('main-title') || document.querySelector('#selectionScreen h1');
          if (anchor && anchor.parentElement) anchor.insertAdjacentElement('afterend', box);
          else {
            const screen = document.getElementById('selectionScreen');
            if (screen) screen.prepend(box); else document.body.prepend(box);
          }
        }

        window._discardSavedProgress = function (btn) {
          const notice = btn && btn.closest ? btn.closest('.resume-notice') : null;
          if (notice) notice.remove();
          try { localStorage.removeItem(PROGRESS_KEY); } catch (e) {}
          if (window.remove && window.ref && window.db) {
            try { window.remove(window.ref(window.db, 'users_data/' + currentUser + '/progress/' + quizKey)); } catch (e) {}
          }
        }

        function getQuestionsForSavedProgress(prog) {
          if (Array.isArray(prog.questions) && prog.questions.length) return [...prog.questions];

          const savedKey = typeof prog.currentSaveKey === 'string' ? prog.currentSaveKey : String(quizKey);
          const baseKey = String(quizKey);
          const normalizedSavedKey = savedKey.toLowerCase();
          const normalizedBaseKey = baseKey.toLowerCase();
          let sourceQuestions = [];
          if (normalizedSavedKey === normalizedBaseKey) {
            sourceQuestions = quizData.part1 || quizData.comprehensive || quizData.all || [];
          } else if (normalizedSavedKey.startsWith(`${normalizedBaseKey}_`)) {
            const part = savedKey.slice(baseKey.length + 1);
            if (part === 'all') sourceQuestions = quizData.comprehensive || quizData.all || quizData.part1 || [];
            else if (partsList && partsList[part]) sourceQuestions = partsList[part];
          }

          const questions = [...sourceQuestions];
          const fragments = typeof prog.questionsHash === 'string' ? prog.questionsHash.split('|').filter(Boolean) : [];
          const used = new Set();
          const ordered = [];
          fragments.forEach((fragment, fragmentIndex) => {
            const matchIndex = questions.findIndex((question, index) => {
              if (used.has(index)) return false;
              const text = (question.q_ar || question.q_en || '').substring(0, 20);
              return text === fragment || (fragmentIndex === fragments.length - 1 && fragment.length < 20 && text.startsWith(fragment));
            });
            if (matchIndex >= 0) {
              used.add(matchIndex);
              ordered.push(questions[matchIndex]);
            }
          });
          return ordered.concat(questions.filter((_, index) => !used.has(index)));
        }

        window._resumeQuiz = () => {
          const prog = loadProgress();
          if (!prog) return;
          const restoredQuestions = getQuestionsForSavedProgress(prog);
          if (!restoredQuestions.length) return;
          currentSaveKey = typeof prog.currentSaveKey === 'string' ? prog.currentSaveKey : quizKey;
          currentQuestions = restoredQuestions;
          current = prog.current;
          score = prog.score || 0;
          document.querySelectorAll('.resume-notice, .resume-box').forEach(b => b.remove());
          document.getElementById('selectionScreen').style.display = 'none';
          document.getElementById('playScreen').style.display = 'block';
          mountQuizPresentation();
          loadQuestion();
        };

        if (storyLaunchPart) {
            // From a story stage: straight into the quiz, after a short "استعد" countdown.
            setTimeout(() => {
                showReadyCountdown(() => window.startGame(storyLaunchPart, { skipReadySpeech: true }));
            }, 250);
        }

        setTimeout(showResumePrompt, 500);

        window.addEventListener('pagehide', function() {
            if (voiceRecognition) {
                try { voiceRecognition.abort(); } catch(e) {}
            }
            if (timerInterval) clearInterval(timerInterval);
            if (currentFreezeTick) clearInterval(currentFreezeTick);
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        });
    } catch (e) {
        console.error("Critical Error in initQuiz:", e);
        dlg.alert("حدث خطأ في تحميل الكويز: " + e.message);
    }
}

/* ================= NF Challenge Link (async 1v1 by score) ================= */
;(function () {
    try {
        document.documentElement.setAttribute('data-nfcl','1');
        const params = new URLSearchParams(location.search);
        let chName = (params.get('ch') || '').trim().slice(0, 24);
        let chScore = parseInt(params.get('sc'), 10);
        let chTotal = parseInt(params.get('t'), 10);
        let hasChallenge = !!(chName && !isNaN(chScore));
        const isEN = (localStorage.getItem('lang') || 'ar') === 'en';

        // ?room=CODE : the friend opening a challenge link lands in that room's lobby
        const roomCode = (params.get('room') || '').trim().toUpperCase();
        if (roomCode) {
            const enterRoom = function () {
                try {
                    const inp = document.getElementById('roomCodeInput');
                    if (inp) inp.value = roomCode;
                    const modal = document.getElementById('challengeModal');
                    if (modal) modal.style.display = 'flex';
                    const opts = document.getElementById('roomOptions'); if (opts) opts.style.display = 'none';
                    const waiting = document.getElementById('waitingRoom'); if (waiting) waiting.style.display = 'none';
                    if (document.getElementById('nfInviteRow')) document.getElementById('nfInviteRow').remove();
                    if (typeof window.joinRoom === 'function' && !window.__nfAutoJoined) {
                        window.__nfAutoJoined = true;
                        setTimeout(async function () {
                            try {
                                const snap = await window.get(window.ref(window.db, 'rooms/' + roomCode));
                                const data = snap.val();
                                if (!data) {
                                    try { localStorage.removeItem('activeRoomCode'); } catch (e) {}
                                    return;
                                }
                                if (data.status === 'playing') {
                                    // reloading mid-duel lands back in the same room, on the same question
                                    const me = currentUser || '';
                                    myRoomCode = roomCode;
                                    myRole = (data.player2_name && data.player2_name === me) ? 'player2' : (data.player1_name === me ? 'player1' : 'player2');
                                    isChallengeMode = true;
                                    try { localStorage.setItem('activeRoomCode', roomCode); } catch (e) {}
                                    window.__nfPendingOrder = data.questions || null;
                                    const m = document.getElementById('challengeModal');
                                    if (m) m.style.display = 'none';
                                    if (window.nfDuelClose) window.nfDuelClose();
                                    window.startGame('challenge');
                                    return;
                                }
                                window.joinRoom();
                            } catch (e) {}
                        }, 400);
                    }
                } catch (e) {}
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enterRoom);
            else setTimeout(enterRoom, 0);
        }

        function myName() {
            let n = '';
            try { n = (localStorage.getItem('loggedInUser') || '').trim(); } catch (e) {}
            return n || (isEN ? 'Player' : 'لاعب');
        }

        function quizPageUrl(name, score, total) {
            const u = new URL(location.href);
            u.search = '';
            u.hash = '';
            u.searchParams.set('ch', name);
            u.searchParams.set('sc', String(score));
            if (total) u.searchParams.set('t', String(total));
            return u.toString();
        }

        let lastScore = 0, lastTotal = 0;

        window.NFChallengeLink = {
            hasChallenge: hasChallenge,
            setDuel: function (name, score, total) {
                chName = (name || '').trim().slice(0, 24);
                chScore = (typeof score === 'number') ? score : parseInt(score, 10);
                chTotal = total;
                hasChallenge = !!(chName && !isNaN(chScore));
                this.hasChallenge = hasChallenge;
                return hasChallenge;
            },
            challenger: chName,
            score: chScore,
            total: chTotal,

            share: function (score, total) {
                const s = (typeof score === 'number') ? score : lastScore;
                const t = (typeof total === 'number') ? total : lastTotal;
                // the friend must land in a live 1v1 room, not on a score card:
                // the code is made here (synchronously, so the clipboard keeps the click gesture)
                // and the room is written to Firebase right after.
                let code = '';
                try { if (window.nfNewRoomCode) code = window.nfNewRoomCode(); } catch (e) {}
                const u = new URL(location.href);
                u.search = ''; u.hash = '';
                if (code) u.searchParams.set('room', code);
                u.searchParams.set('ch', myName());
