/* ════════════════════════════════════════════════════════════════════
   PASS THE BOMB — القنبلة الموقوتة (لعبة جماعية 4-6 لاعبين)
   ════════════════════════════════════════════════════════════════════
   الفلو:
   1) المضيف يعمل غرفة بكود دعوة — اللاعبين ينضموا (4-6) — بوتات للمضيف
   2) كل جولة: النظام يحدد وقت انفجار سري عشوائي (20-45 ثانية) لا يُرى!
   3) القنبلة تلف بالدور — صاحبها يجاوب سؤال سينمائي سريع:
      صح القنبلة تمرر فورًا لللي بعده غلط يتجمد ثانيتين
   4) عند الانفجار: صاحب القنبلة يُقصى — أنيميشن انفجار + اهتزاز شاشة
   5) آخر لاعب يصمد يكسب 400 + 100 XP

   الداتابيز: bomb_rooms/{code} = {
     code, host, status: 'waiting'|'playing'|'ended',
     players: { uid: { name, isBot, alive, frozenUntil, joinedAt } },
     round, order: [uids], turn, bombStartedAt, explodeAt,   سري!
     currentQuestion: { q, options[4], answer }, explosion, finalResult }
   سجل الجوائز: bomb_rewards/{code}/{uid} = { claimedBy }
   ════════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, push, onValue, currentUser, isLoggedIn, showToast, escapeHtml } from './firebase-shared.js';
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

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 6;
const FUSE_MIN = 20;          // أقل وقت انفجار (ثانية)
const FUSE_MAX = 45;          // أكبر وقت انفجار (ثانية)
const FREEZE_MS = 2000;       // عقوبة الإجابة الغلط
const PRIZE_COINS = 400;
const PRIZE_XP = 100;

/* ─── الترجمة ─── */
const T = {
    ar: {
        enterName: "الرجاء إدخال اسمك", needLogin: "سجل دخول الأول", badCode: "كود الغرفة غير صحيح",
        joined: "انضممت إلى الغرفة", roomFull: "الغرفة ممتلئة (6 لاعبين كحد أقصى)", gameStarted: "اللعبة بدأت خلاص!",
        roomMade: (c) => `الغرفة جاهزة! الكود: ${c}`, botAdded: (n) => `تم إضافة البوت: ${n}`,
        needPlayers: (n) => `محتاجين ${n} لاعبين على الأقل — ضيف بوتات!`, litFuse: "الفتيلة اتشالت!",
        needMore: (have, need) => `مش هينفع تشعل الفتيلة دلوقتي: معاك ${have} من ${need} لاعبين. ضيف بوتات من الزرار اللي فوق.`,
        readyToLight: (have) => `الغرفة جاهزة (${have} لاعبين) — اضغط أشعل الفتيلة.`,
        round: "الجولة", holderIs: "القنبلة في يد", yourTurn: "إيدك فيها! جاوب صح عشان تمررها",
        answerCorrect: "صح! القنبلة اتمررت", answerWrong: "غلط! مجمّد ثانيتين",
        frozen: "إنت مجمّد — استنى ثانيتين", frozenLeft: (s) => `هتفك بعد ${s} ثانية`, spectate: "استعد... ممكن توصلك في أي لحظة",
        boomAt: (n) => `انفجرت في إيد ${n}!`, passedTo: (a, b) => `${a} مرر القنبلة لـ ${b}`,
        frozeSelf: (n) => `${n} غلط ومجمّد`, bombPassHint: "جاوب صح = تمرير فوري",
        winnerIs: (n) => `${n} هو الناجي الوحيد!`, youWin: (c, x) => `مبروك! كسبت ${c} + ${x} XP!`,
        someoneWon: (n, c, x) => `${n} كسب ${c} + ${x} XP!`, eliminatedTitle: "المسقطين:",
        roundOf: (r) => `الجولة ${r}`, eliminated: "خارج", hostOnly: "المضيف بس",
        youAreOut: "أنت خارج!", outHint: "القنبلة انفجرت في إيدك — بتتفرج على الباقي",
        fuseLabel: "الفتيلة", passedIn: (s) => `فاضل ${s} ثانية والفتيلة بتنتهي`,
        soundOn: "", soundOff: "", playing: "بيلعب", bot: "", waitingPlayers: "استنى باقي اللاعبين..."
    },
    en: {
        enterName: "Please enter your name", needLogin: "Please log in first", badCode: "Invalid room code",
        joined: "Joined the room", roomFull: "Room is full (6 players max)", gameStarted: "Game already started!",
        roomMade: (c) => `Room ready! Code: ${c}`, botAdded: (n) => `Bot added: ${n}`,
        needPlayers: (n) => `Need at least ${n} players — add bots!`, litFuse: "Fuse lit!",
        needMore: (have, need) => `The fuse cannot be lit yet: ${have} of ${need} players. Add bots with the button above.`,
        readyToLight: (have) => `Room ready (${have} players) — light the fuse.`,
        round: "Round", holderIs: "Bomb is in", yourTurn: "You have it! Answer correctly to pass it",
        answerCorrect: "Correct! Bomb passed", answerWrong: "Wrong! Frozen for 2 seconds",
        frozen: "You're frozen — wait 2 seconds", frozenLeft: (s) => `unfreezes in ${s}s`, spectate: "Get ready... it could reach you any second",
        boomAt: (n) => `Blew up in ${n}'s hands!`, passedTo: (a, b) => `${a} passed the bomb to ${b}`,
        frozeSelf: (n) => `${n} got it wrong and is frozen`, bombPassHint: "Correct answer = instant pass",
        winnerIs: (n) => `${n} is the sole survivor!`, youWin: (c, x) => `Congrats! You won ${c} + ${x} XP!`,
        someoneWon: (n, c, x) => `${n} won ${c} + ${x} XP!`, eliminatedTitle: "Eliminated:",
        roundOf: (r) => `Round ${r}`, eliminated: "out", hostOnly: "Host only",
        youAreOut: "You are out!", outHint: "The bomb went off in your hands — you are spectating now",
        fuseLabel: "Fuse", passedIn: (s) => `${s}s left on the fuse`,
        soundOn: "", soundOff: "", playing: "playing", bot: "", waitingPlayers: "Waiting for others..."
    }
};
/* The page's EN/AR switch is the source of truth, and it is read on every string
   (t() is a function, not a captured table). It used to be read once at load, so a
   room kept the language it started in while the shell around it moved — the mixed
   Arabic/English party screens. */
const langNow = () => (window.PTLang && typeof window.PTLang.current === 'function')
    ? window.PTLang.current()
    : (localStorage.getItem('lang') === 'en' ? 'en' : 'ar');
let lang = langNow();
const t = () => T[langNow()] || T.ar;

/* تطبيق الترجمة على العناصر الثابتة */
function applyBombLang() {
    lang = langNow();
    document.documentElement.lang = lang;
    document.body.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title = lang === 'en' ? 'Pass the Bomb - Boss Rush' : 'القنبلة الموقوتة - Boss Rush';
    document.querySelectorAll('[data-ar]').forEach(el => {
        const v = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
        if (v === null) return; /* a one-language element keeps its own copy */
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.placeholder = v; else el.innerText = v;
    });
    document.querySelectorAll('[data-ar-placeholder]').forEach(el => {
        el.placeholder = lang === 'en' ? el.getAttribute('data-en-placeholder') : el.getAttribute('data-ar-placeholder');
    });
    document.querySelectorAll('[data-ar-label]').forEach(el => {
        const v = lang === 'en' ? el.getAttribute('data-en-label') : el.getAttribute('data-ar-label');
        if (v) { el.setAttribute('aria-label', v); el.setAttribute('title', v); }
    });
    /* the panels are drawn from state, so a switch only has to redraw them */
    if (roomData) {
        if (roomData.status === 'playing') { renderHolderPanel(roomData); renderLog(roomData); renderElimStrip(roomData); }
        else if (roomData.status === 'waiting') renderWaiting(roomData);
        else if (roomData.status === 'ended') renderResult(roomData);
    }
}
document.addEventListener('pt-lang-change', applyBombLang);

/* ─── أفلام + تصنيفات للتحديات السريعة ─── */
const MOVIES = [
    { key: 'conjuring', ar: 'التعويذة', en: 'The Conjuring', cat: ['horror', 'foreign'] },
    { key: 'fnaf', ar: 'FNAF', en: 'FNAF', cat: ['horror', 'foreign'] },
    { key: 'thenun', ar: 'الراهبة', en: 'The Nun', cat: ['horror', 'foreign'] },
    { key: 'annabelle', ar: 'أنابل', en: 'Annabelle', cat: ['horror', 'foreign'] },
    { key: 'scream', ar: 'صرخة', en: 'Scream', cat: ['horror', 'foreign'] },
    { key: 'traintobusan', ar: 'قطار إلى بوسان', en: 'Train to Busan', cat: ['horror', 'foreign'] },
    { key: 'squidgame', ar: 'سباق الحبار', en: 'Squid Game', cat: ['foreign'] },
    { key: 'spiderman', ar: 'سبايدرمان', en: 'Spider-Man', cat: ['action', 'foreign'] },
    { key: 'avengers', ar: 'المنتقمون', en: 'Avengers', cat: ['action', 'foreign'] },
    { key: 'venom', ar: 'فينوم', en: 'Venom', cat: ['action', 'foreign'] },
    { key: 'birdsofprey', ar: 'طيور الريد', en: 'Birds of Prey', cat: ['action', 'foreign'] },
    { key: 'mazerunner', ar: 'عداء المتاهة', en: 'The Maze Runner', cat: ['action', 'foreign'] },
    { key: 'rambo', ar: 'رامبو', en: 'Rambo', cat: ['action', 'foreign'] },
    { key: 'fall', ar: 'سقوط', en: 'Fall', cat: ['foreign'] },
    { key: 'wednesday', ar: 'وينزداي', en: 'Wednesday', cat: ['foreign'] },
    { key: 'knivesout', ar: 'سكاكين مخفية', en: 'Knives Out', cat: ['foreign'] },
    { key: 'avatar', ar: 'أفاتار', en: 'Avatar', cat: ['foreign'] },
    { key: 'elharifa', ar: 'الحريفة', en: 'El Harifa', cat: ['egyptian'] },
    { key: 'eleskandarany', ar: 'الإسكندراني', en: 'El Eskandarany', cat: ['egyptian'] },
    { key: 'elserb', ar: 'السرب', en: 'El Serb', cat: ['egyptian'] },
    { key: 'elaref', ar: 'العارف', en: 'El Aref', cat: ['egyptian'] },
    { key: 'elmamar', ar: 'الممر', en: 'El Mamar', cat: ['egyptian'] },
    { key: 'rocky', ar: 'روكي الغلابة', en: 'Rocky El Ghalaba', cat: ['egyptian'] },
    { key: 'beitelruby', ar: 'بيت الروبي', en: 'Beit El Ruby', cat: ['egyptian'] },
    { key: 'meratyx', ar: 'مراتي إكس', en: 'Meraty X', cat: ['egyptian'] },
    { key: 'meratywzegty', ar: 'مراتي وزوجتي', en: 'Meraty W Zegty', cat: ['egyptian'] },
    { key: 'nadielregal', ar: 'نادي الرجال السري', en: 'Nadi El Regal', cat: ['egyptian'] },
    { key: 'shako', ar: 'شقو', en: 'Shako', cat: ['egyptian'] },
    { key: 'barshama', ar: 'برشامة', en: 'Barshama', cat: ['egyptian'] },
    { key: 'misterx', ar: 'مستر إكس', en: 'Mister X', cat: ['egyptian'] },
    { key: 'tag', ar: 'تاج', en: 'Tag', cat: ['egyptian'] },
    { key: 'restart', ar: 'ريستارت', en: 'Restart', cat: ['egyptian'] },
    { key: 'akhyfok', ar: 'أخي فوق الشجرة', en: 'Akhy Fok El Shagara', cat: ['egyptian'] },
    { key: 'fasel', ar: 'فاصل من اللحظات اللذيذة', en: 'Fasel', cat: ['egyptian'] },
    { key: 'bahebak', ar: 'بحبك', en: 'Bahebak', cat: ['egyptian'] },
    { key: 'ahmedwaahmed', ar: 'أحمد وأحمد', en: 'Ahmed Wa Ahmed', cat: ['egyptian'] }
];
/* ─── بنك أسئلة سينمائية واضحة ومتنوعة (جاهزة ومكتوبة بإتقان) ─── */
const MCQ_BANK = [
    // مين الممثل / البطل
    { q: { ar: 'مين الشخص البشري اللي بيلعب بطل فيلم FNAF؟', en: 'Who is the human hero of the FNAF movie?' },
      opts: [{ ar: 'مايك', en: 'Mike' }, { ar: 'فريدي', en: 'Freddy' }, { ar: 'بوني', en: 'Bonnie' }, { ar: 'فوكسي', en: 'Foxy' }] },
    { q: { ar: 'مين مثّل دور سبايدرمان في أفلام مارفل الأخيرة؟', en: 'Who plays Spider-Man in the recent Marvel movies?' },
      opts: [{ ar: 'توم هولاند', en: 'Tom Holland' }, { ar: 'توم هاردي', en: 'Tom Hardy' }, { ar: 'كريس إيفانز', en: 'Chris Evans' }, { ar: 'بندكت كامبرباتش', en: 'Benedict Cumberbatch' }] },
    { q: { ar: 'مين مثّل دور فينوم؟', en: 'Who plays Venom?' },
      opts: [{ ar: 'توم هاردي', en: 'Tom Hardy' }, { ar: 'توم هولاند', en: 'Tom Holland' }, { ar: 'رايان رينولدز', en: 'Ryan Reynolds' }, { ar: 'ويل سميث', en: 'Will Smith' }] },
    { q: { ar: 'مين مثّلت دور وينزداي في المسلسل؟', en: 'Who plays Wednesday in the series?' },
      opts: [{ ar: 'جينا أورتيجا', en: 'Jenna Ortega' }, { ar: 'زندايا', en: 'Zendaya' }, { ar: 'ميلي بوبي براون', en: 'Millie Bobby Brown' }, { ar: 'جينيفر لورانس', en: 'Jennifer Lawrence' }] },
    { q: { ar: 'مين المؤسس الفعلي لفريق المنتقمون في الأفلام؟', en: 'Who actually formed the Avengers team?' },
      opts: [{ ar: 'نيك فيوري', en: 'Nick Fury' }, { ar: 'توني ستارك', en: 'Tony Stark' }, { ar: 'كابتن أمريكا', en: 'Captain America' }, { ar: 'ثور', en: 'Thor' }] },
    { q: { ar: 'مين هو الشرير الأكبر في سلسلة المنتقمون؟', en: 'Who is the big villain of the Avengers saga?' },
      opts: [{ ar: 'ثانوس', en: 'Thanos' }, { ar: 'لوكي', en: 'Loki' }, { ar: 'أولترون', en: 'Ultron' }, { ar: 'زيمو', en: 'Zemo' }] },
    { q: { ar: 'فيلم "عداء المتاهة" — بطل الفيلم اسمه إيه؟', en: 'In The Maze Runner — what is the hero called?' },
      opts: [{ ar: 'توماس', en: 'Thomas' }, { ar: 'نيوت', en: 'Newt' }, { ar: 'مينهو', en: 'Minho' }, { ar: 'جالي', en: 'Gally' }] },
    { q: { ar: 'الكوكب اللي بنحدث في فيلم "أفاتار" اسمه إيه؟', en: "What's the planet in Avatar called?" },
      opts: [{ ar: 'باندورا', en: 'Pandora' }, { ar: 'مارس', en: 'Mars' }, { ar: 'تيتان', en: 'Titan' }, { ar: 'كريبتون', en: 'Krypton' }] },
    // الفيلم بيتكلم عن إيه / نوعه
    { q: { ar: 'فيلم "قطار إلى بوسان" بيتحكي عن إيه؟', en: 'What is Train to Busan about?' },
      opts: [{ ar: 'زومبي داخل قطار', en: 'Zombies on a train' }, { ar: 'سباق سيارات', en: 'A car race' }, { ar: 'سطو على بنك', en: 'A bank heist' }, { ar: 'رحلة بحرية', en: 'A sea voyage' }] },
    { q: { ar: 'مسلسل "سباق الحبار" إنتاج أي بلد؟', en: 'Which country produced Squid Game?' },
      opts: [{ ar: 'كوريا الجنوبية', en: 'South Korea' }, { ar: 'أمريكا', en: 'USA' }, { ar: 'اليابان', en: 'Japan' }, { ar: 'بريطانيا', en: 'UK' }] },
    { q: { ar: 'فيلم "التعويذة (The Conjuring)" بيتحكي عن إيه؟', en: 'What is The Conjuring about?' },
      opts: [{ ar: 'زوجين محققين في الأشباح', en: 'A couple investigating ghosts' }, { ar: 'قراصنة البحر', en: 'Sea pirates' }, { ar: 'سباق شوارع', en: 'Street racing' }, { ar: 'فريق كورة', en: 'A football team' }] },
    { q: { ar: 'الشيطان اللي جوه فيلم "الراهبة (The Nun)" اسمه إيه؟', en: "What's the demon in The Nun called?" },
      opts: [{ ar: 'فالاك', en: 'Valak' }, { ar: 'فريدي كروجر', en: 'Freddy Krueger' }, { ar: 'بينيوايز', en: 'Pennywise' }, { ar: 'مايكل مايرز', en: 'Michael Myers' }] },
    { q: { ar: 'شخصية "أنابل" لعبتها ظهرت أول مرة في أنهي سلسلة أفلام؟', en: 'Annabelle first appeared in which movie series?' },
      opts: [{ ar: 'التعويذة (The Conjuring)', en: 'The Conjuring' }, { ar: 'الماتريكس', en: 'The Matrix' }, { ar: 'سبايدرمان', en: 'Spider-Man' }, { ar: 'الحريفة', en: 'El Harifa' }] },
    { q: { ar: 'فيلم "سكاكين مخفية (Knives Out)" من نوع إيه؟', en: 'What genre is Knives Out?' },
      opts: [{ ar: 'غموض وجريمة', en: 'Mystery & crime' }, { ar: 'زومبي ورعب', en: 'Zombie horror' }, { ar: 'خيال علمي', en: 'Sci-fi' }, { ar: 'موسيقي رومانسي', en: 'Romantic musical' }] },
    { q: { ar: 'بطل فيلم "رامبو" كان جندي في أنهي حرب؟', en: 'Rambo was a soldier in which war?' },
      opts: [{ ar: 'حرب فيتنام', en: 'The Vietnam War' }, { ar: 'الحرب العالمية الثانية', en: 'WWII' }, { ar: 'حرب الخليج', en: 'The Gulf War' }, { ar: 'حرب كوريا', en: 'The Korean War' }] },
    { q: { ar: 'عيلة وينزداي في المسلسل اسمها إيه؟', en: "What is Wednesday's family called?" },
      opts: [{ ar: 'عيلة آدامز', en: 'The Addams family' }, { ar: 'عيلة أديسون', en: 'The Addisons' }, { ar: 'عيلة أندرسون', en: 'The Andersons' }, { ar: 'عيلة تاكر', en: 'The Tuckers' }] },
    { q: { ar: 'فيلم "سقوط (Fall)" بيتحكي عن إيه؟', en: 'What is the movie Fall about?' },
      opts: [{ ar: 'تسلق برج إرسال عالي جدًا', en: 'Climbing a giant radio tower' }, { ar: 'غواصة غرقانة', en: 'A sinking submarine' }, { ar: 'سطو على سفينة', en: 'A ship heist' }, { ar: 'سباق دراجات', en: 'A bike race' }] },
    // أفلام مصرية
    { q: { ar: 'فيلم "الممر" بيتحكي عن إيه؟', en: 'What is El Mamar about?' },
      opts: [{ ar: 'حرب الاستنزاف وقناة السويس', en: 'The War of Attrition & Suez Canal' }, { ar: 'زومبي في مصر', en: 'Zombies in Egypt' }, { ar: 'مطرب شعبي', en: 'A folk singer' }, { ar: 'سباق خيول', en: 'Horse racing' }] },
    { q: { ar: 'فيلم "الحريفة" بيتحكي عن إيه؟', en: 'What is El Harifa about?' },
      opts: [{ ar: 'كرة القدم', en: 'Football' }, { ar: 'زومبي', en: 'Zombies' }, { ar: 'سطو على بنك', en: 'A bank heist' }, { ar: 'أشباح', en: 'Ghosts' }] },
    { q: { ar: 'أنهي فيلم فيهم بطل اسمه "روكي الغلابة"؟', en: 'Which movie has a hero called Rocky El Ghalaba?' },
      opts: [{ ar: 'روكي الغلابة', en: 'Rocky El Ghalaba' }, { ar: 'الممر', en: 'El Mamar' }, { ar: 'السرب', en: 'El Serb' }, { ar: 'برشامة', en: 'Barshama' }] }
];

/* صياغات متنوعة لتحدي التصنيف */
const CATS = {
    horror: { ar: 'رعب', en: 'HORROR', emoji: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg>' },
    egyptian: { ar: 'مصري', en: 'EGYPTIAN', emoji: '' },
    action: { ar: 'أكشن', en: 'ACTION', emoji: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="m12 2.6 2 6.2 6-2.4-4.2 5.4 5.6 3.4-6.5.6.9 6.4-3.8-5.2-3.8 5.2.9-6.4-6.5-.6 5.6-3.4L4 6.4l6 2.4z"/></svg>' },
    foreign: { ar: 'أجنبي (مش مصري)', en: 'FOREIGN (not Egyptian)', emoji: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.8"/><path d="M3.4 12h17.2"/><path d="M12 3.2c2.4 2.4 3.6 5.4 3.6 8.8s-1.2 6.4-3.6 8.8c-2.4-2.4-3.6-5.4-3.6-8.8S9.6 5.6 12 3.2z"/></svg>' }
};
const CH_TEMPLATES = [
    { ar: (c) => `أنهي فيلم فيهم فيلم ${c.ar}؟ ${c.emoji}`, en: (c) => `Which one is a ${c.en} movie? ${c.emoji}` },
    { ar: (c) => `دوس على فيلم ${c.ar} من الأفلام دي ${c.emoji}`, en: (c) => `Tap the ${c.en} movie among these ${c.emoji}` },
    { ar: (c) => `اختر فيلم ${c.ar} ${c.emoji}`, en: (c) => `Pick a ${c.en} movie ${c.emoji}` }
];

/* توليد سؤال سريع واضح: ~45% تحدي تصنيف + ~55% بنك الأسئلة السينمائية */
function generateQuestion() {
    if (Math.random() < 0.45) return makeChallenge();

    // بنك الأسئلة الجاهز — خلط الخيارات مع تتبع الإجابة الصحيحة
    const item = MCQ_BANK[Math.floor(Math.random() * MCQ_BANK.length)];
    const arr = item.opts.map((o, i) => ({ txt: lang === 'en' ? o.en : o.ar, ok: i === 0 }));
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return {
        kind: 'mcq',
        q: lang === 'en' ? item.q.en : item.q.ar,
        options: arr.map(a => a.txt),
        answer: arr.findIndex(a => a.ok)
    };
}

/* تحدي تصنيف: فيلم صح + 3 أفلام غلط من تصنيفات تانية بصياغة متنوعة */
function makeChallenge() {
    const catKey = Object.keys(CATS)[Math.floor(Math.random() * Object.keys(CATS).length)];
    const cat = CATS[catKey];
    const tpl = CH_TEMPLATES[Math.floor(Math.random() * CH_TEMPLATES.length)];
    const correctPool = MOVIES.filter(m => m.cat.includes(catKey));
    const wrongPool = MOVIES.filter(m => !m.cat.includes(catKey));
    const correct = correctPool[Math.floor(Math.random() * correctPool.length)];
    const wrongs = [];
    while (wrongs.length < 3 && wrongPool.length) {
        const w = wrongPool.splice(Math.floor(Math.random() * wrongPool.length), 1)[0];
        wrongs.push(w);
    }
    const opts = [{ ar: correct.ar, en: correct.en, ok: true }, ...wrongs.map(w => ({ ar: w.ar, en: w.en, ok: false }))];
    for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return {
        kind: 'challenge',
        q: lang === 'en' ? tpl.en(cat) : tpl.ar(cat),
        options: opts.map(o => lang === 'en' ? o.en : o.ar),
        answer: opts.findIndex(o => o.ok)
    };
}

/* ─── الحالة ─── */
let roomCode = null;
let roomData = null;
let roomUnsub = null;
let lastExplosionAt = 0;
let lastRenderedTurn = null;
let lastRenderedRound = 0;
let lastLogCount = 0;
let tickTimer = null;
let uiInterval = null;   // محدّث الواجهة الحي (توهج + فك تجميد)
let boomInterval = null;
let botTurnTimer = null;
let botTurnKey = null;
let soundOn = true;
let audioCtx = null;
let rewardsShown = false;

const BOT_NAMES = ["أحمد", "سارة", "محمد", "ليلى", "علي", "نور", "يوسف", "هنا", "كريم", "مريم"];
const isBot = (uid) => String(uid).startsWith('bot_');
const esc = (s) => escapeHtml(s ?? '');
/* Question text sometimes arrives with icon markup baked in. Strip the tags so
   nothing ever renders as visible markup, then escape what is left. */
const escText = (s) => escapeHtml(String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());

/* Raster avatars only - no SVG, no emoji. */
const BOT_AVATAR = 'assets/ui/pt-avatar-default.png';
const OUT_AVATAR = 'assets/ui/crest-01.jpg';
const PLAYER_AVATARS = ['assets/ui/av-01.jpg', 'assets/ui/av-02.jpg', 'assets/ui/av-03.jpg',
    'assets/ui/av-04.jpg', 'assets/ui/av-05.jpg', 'assets/ui/av-06.jpg'];
function avatarFor(uid, player) {
    if (player && player.alive === false) return OUT_AVATAR;
    if (isBot(uid)) return BOT_AVATAR;
    const name = String((player && player.name) || '?');
    let sum = 0;
    for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return PLAYER_AVATARS[sum % PLAYER_AVATARS.length];
}

/* ─── الصوت: محرك صوت الموقع (assets/ui/pt-sfx.js) — من غير ملفات ─── */
function ensureAudio() {
    /* the engine opens the audio device on the first tap by itself */
    if (window.ptSfx) window.ptSfx.unlock();
}
window._toggleBombSound = () => {
    /* one switch for the whole site, not a second one beside it */
    if (window.ptSound) { window.ptSound.toggle(); soundOn = !window.ptSound.isMuted(); }
    else { soundOn = !soundOn; }
    const btn = document.getElementById('soundBtn');
    if (btn) btn.textContent = soundOn ? t().soundOn : t().soundOff;
};
function beep(freq) {
    if (!soundOn || !window.ptSfx) return;
    window.ptSfx.play(freq >= 700 ? 'tap' : 'hurt');
}
function tickSound(intensity) {
    /* the clock: quiet while there is time, urgent at the end */
    if (!soundOn || !window.ptSfx) return;
    window.ptSfx.play(intensity > 0.7 ? 'tick-urgent' : 'tick');
}
function boomSound() {
    if (!soundOn || !window.ptSfx) return;
    window.ptSfx.play('boom');
}

/* ─── كود الغرفة ─── */
function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return code;
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
}

const nameInput = document.getElementById('playerName');
if (nameInput) nameInput.value = localStorage.getItem('bomb_playerName') || localStorage.getItem('loggedInUser') || '';

/* ─── كوينز الهيدر ─── */
const headerCoinsEl = document.getElementById('headerCoins');
if (headerCoinsEl && me) {
    onValue(ref(db, `users_data/${me}/coins`), (snap) => { headerCoinsEl.textContent = snap.val() || 0; });
}

/* ═══════════════════════════════════════════════════════════════════
   إدارة الغرفة
   ═══════════════════════════════════════════════════════════════════ */
window._createBombRoom = async function () {
    const name = (document.getElementById('playerName').value || '').trim();
    if (!name) return showToast(t().enterName, 'error');
    if (!me) return showToast(t().needLogin, 'error');
    localStorage.setItem('bomb_playerName', name);
    ensureAudio();

    const code = generateCode();
    roomCode = code;
    await set(ref(db, `bomb_rooms/${code}`), {
        code, host: me, createdAt: Date.now(), status: 'waiting',
        players: { [me]: { name, isBot: false, alive: true, frozenUntil: 0, joinedAt: Date.now() } },
        round: 0, order: [], turn: null, bombStartedAt: 0, explodeAt: 0,
        currentQuestion: null, explosion: null, finalResult: null, log: {}
    });
    showToast(t().roomMade(code), 'success');
    listenRoom(code);
};

window._joinBombRoom = function () {
    const code = (document.getElementById('joinCode').value || '').trim().toUpperCase();
    const name = (document.getElementById('playerName').value || '').trim();
    if (!code) return showToast(t().badCode, 'error');
    if (!name) return showToast(t().enterName, 'error');
    if (!me) return showToast(t().needLogin, 'error');
    localStorage.setItem('bomb_playerName', name);
    ensureAudio();
    joinRoom(code);
};

async function joinRoom(code) {
    const snap = await get(ref(db, `bomb_rooms/${code}`));
    if (!snap.exists()) return showToast(t().badCode, 'error');
    const data = snap.val();
    if (data.status !== 'waiting') return showToast(t().gameStarted, 'error');
    const players = data.players || {};
    if (!players[me]) {
        if (Object.keys(players).length >= MAX_PLAYERS) return showToast(t().roomFull, 'error');
        await update(ref(db, `bomb_rooms/${code}/players/${me}`), {
            name: localStorage.getItem('bomb_playerName') || me, isBot: false, alive: true, frozenUntil: 0, joinedAt: Date.now()
        });
    }
    roomCode = code;
    showToast(t().joined, 'success');
    listenRoom(code);
}

function listenRoom(code) {
    if (roomUnsub) { try { roomUnsub(); } catch (e) { } }
    roomUnsub = onValue(ref(db, `bomb_rooms/${code}`), (snap) => {
        const data = snap.val();
        if (!data) return;
        roomData = data;
        lang = langNow();

        // زر الرجوع مختفي طول ما اللعبة شغالة — مفيش خروج في نص اللعب
        const backBtn = document.getElementById('bombBackBtn');
        if (backBtn) backBtn.style.display = data.status === 'playing' ? 'none' : '';

        // رصد انفجار جديد
        if (data.explosion && data.explosion.at && data.explosion.at !== lastExplosionAt) {
            lastExplosionAt = data.explosion.at;
            playExplosionFX(data.explosion);
        }

        switch (data.status) {
            case 'waiting': stopGameLoops(); renderWaiting(data); break;
            case 'playing': renderGame(data); break;
            case 'ended': stopGameLoops(); renderResult(data); break;
        }
    });
}

/* ─── شاشة الانتظار ─── */
function renderWaiting(data) {
    showScreen('waitingScreen');
    const codeEl = document.getElementById('roomCodeDisplay');
    const bigEl = document.getElementById('roomCodeBig');
    const listEl = document.getElementById('playersList');
    const startBtn = document.getElementById('startGameBtn');
    const addBotBtn = document.getElementById('addBotBtn');
    if (codeEl) codeEl.textContent = data.code;
    if (bigEl) bigEl.textContent = data.code;

    const players = data.players || {};
    listEl.innerHTML = Object.values(players).map(p => `
        <div class="player-item">
            <span>${esc(p.name)} ${p.isBot ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="4" r="1.1"/><circle cx="9" cy="13.6" r="1.1"/><circle cx="15" cy="13.6" r="1.1"/><path d="M2 12.5v3.4"/><path d="M22 12.5v3.4"/></svg>' : ''}</span>
            <span style="color:#4caf50;font-size:13px;">${t().playing}</span>
        </div>`).join('');

    const count = Object.keys(players).length;
    const isHost = me === data.host;
    if (startBtn) {
        startBtn.style.display = isHost ? 'flex' : 'none';
        /* below the minimum the button is disabled, and a disabled button cannot
           explain itself — the hint line under it carries the reason and the count */
        startBtn.disabled = count < MIN_PLAYERS;
        startBtn.setAttribute('aria-disabled', count < MIN_PLAYERS ? 'true' : 'false');
        const hint = document.getElementById('startHint');
        if (hint) {
            hint.hidden = !isHost;
            hint.textContent = count < MIN_PLAYERS
                ? t().needMore(count, MIN_PLAYERS)
                : t().readyToLight(count);
            hint.classList.toggle('is-locked', count < MIN_PLAYERS);
        }
    }
    if (addBotBtn) addBotBtn.style.display = (isHost && count < MAX_PLAYERS) ? 'flex' : 'none';
}

window._addBombBot = async function () {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const players = roomData.players || {};
    if (Object.keys(players).length >= MAX_PLAYERS) return showToast(t().roomFull, 'error');
    const used = new Set(Object.values(players).map(p => p.name));
    const botName = BOT_NAMES.find(n => !used.has(n)) || ('Bot ' + Math.floor(Math.random() * 1000));
    const botUid = 'bot_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    await update(ref(db, `bomb_rooms/${roomCode}/players/${botUid}`), {
        name: botName, isBot: true, alive: true, frozenUntil: 0, joinedAt: Date.now()
    });
    showToast(t().botAdded(botName), 'success');
};

window._startBombGame = async function () {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const players = roomData.players || {};
    if (Object.keys(players).length < MIN_PLAYERS) return showToast(t().needPlayers(MIN_PLAYERS), 'error');
    ensureAudio();
    await startRound(roomCode, players, 1, {});
    showToast(t().litFuse, 'success');
};

/* بدء جولة جديدة — الفتيلة السرية هنا */
async function startRound(code, players, round, extra) {
    const alive = Object.keys(players).filter(uid => players[uid].alive !== false);
    const order = [...alive].sort(() => Math.random() - 0.5);
    const first = order[Math.floor(Math.random() * order.length)];
    const fuse = (FUSE_MIN + Math.random() * (FUSE_MAX - FUSE_MIN)) * 1000;
    const now = Date.now();
    const upd = {
        status: 'playing', round, order, turn: first,
        bombStartedAt: now, explodeAt: now + fuse,   // سري — مفيش عنصر UI بيعرضه
        currentQuestion: generateQuestion(),
        explosion: null, finalResult: null,
        ...extra
    };
    await update(ref(db, `bomb_rooms/${code}`), upd);
}

/* ═══════════════════════════════════════════════════════════════════
   شاشة اللعب — دائرة اللاعبين حوالين القنبلة
   ═══════════════════════════════════════════════════════════════════ */
function renderGame(data) {
    showScreen('gameScreen');
    const badge = document.getElementById('roundBadge');
    if (badge) badge.textContent = `${t().roundOf(data.round || 1)}`;

    const arena = document.getElementById('bombArena');
    const players = data.players || {};
    const oldSeats = arena.querySelectorAll('.seat');
    oldSeats.forEach(s => s.remove());

    const aliveUids = Object.keys(players).filter(uid => players[uid].alive !== false);
    const allUids = Object.keys(players);
    const n = allUids.length;
    allUids.forEach((uid, i) => {
        const p = players[uid];
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + 40 * Math.cos(angle);
        const y = 50 + 40 * Math.sin(angle);
        const frozen = Date.now() < (p.frozenUntil || 0);
        const seat = document.createElement('div');
        seat.dataset.uid = uid;
        seat.className = 'seat'
            + (uid === data.turn ? ' active' : '')
            + (frozen ? ' frozen' : '')
            + (p.alive === false ? ' dead' : '')
            + (uid === me ? ' me' : '');
        seat.style.left = x + '%';
        seat.style.top = y + '%';
        seat.innerHTML = `
            <div class="seat-avatar"><img class="seat-av-img" src="${avatarFor(uid, p)}" alt=""${(!isBot(uid) && p.name) ? ' data-ptav-photo="' + esc(p.name) + '"' : ''}></div>
            <div class="seat-name">${esc(p.name || '?')}</div>`;
        arena.appendChild(seat);
    });
    /* the seat art stays; a player who has a real picture gets it on top */
    if (window.PTAvatar) window.PTAvatar.upgradePhotos(arena);

    // القنبلة: كل ما الوقت يعدي بتتوهج أكتر
    updateBombGlow(data);
    updateFuseTimer(data);
    renderElimStrip(data);

    renderHolderPanel(data);
    renderLog(data);
    startTickLoop(data);
    startUIInterval(); // محدّث واجهة حي: توهج القنبلة + فك التجميد بالثانية
    scheduleBotTurn(data);
    startBoomLoop(); // حلقة المضيف لتنفيذ الانفجار عند نهاية الفتيلة السرية
}

/* توهج القنبلة حسب شدة الوقت المنقضي — بيتحدث حي كل 200ms */
function updateBombGlow(data) {
    const bombEl = document.getElementById('bombCenter');
    if (!bombEl || !data || !data.bombStartedAt) return;
    const elapsed = (Date.now() - data.bombStartedAt) / 1000;
    const intensity = Math.min(1, Math.max(0, elapsed / FUSE_MAX)); // 0 1 على مدار أقصى فتيلة
    bombEl.classList.toggle('danger', intensity > 0.45);
    bombEl.classList.toggle('critical', intensity > 0.75);
    bombEl.style.animationDuration = (1.1 - intensity * 0.9) + 's';
}

/* الفتيلة على الشاشة: اللعبة كلها "عدّي القنبلة قبل ما تنفجر"، وكان مفيش أي
   عدّاد خالص. explodeAt محفوظ في الغرفة، فالعدّاد بيتحسب منه مباشرة — يعني
   الفتيلة بتخلص سواء صاحب القنبلة جاوب أو ساب السؤال مفتوح. */
function updateFuseTimer(data) {
    const el = document.getElementById('fuseTimer');
    const num = document.getElementById('fuseSeconds');
    if (!el || !num) return;
    const at = Number(data && data.explodeAt) || 0;
    if (!at) { num.textContent = '--'; el.classList.remove('warn', 'danger'); return; }
    const leftMs = Math.max(0, at - Date.now());
    const left = Math.ceil(leftMs / 1000);
    num.textContent = String(left);
    el.classList.toggle('warn', left <= 10 && left > 5);
    el.classList.toggle('danger', left <= 5);
    el.setAttribute('aria-label', t().passedIn(left));
}

/* المسقطين ظاهرين في نص اللعب، مش في شاشة النهاية بس */
function renderElimStrip(data) {
    const strip = document.getElementById('elimStrip');
    if (!strip) return;
    const players = (data && data.players) || {};
    const out = Object.values(players).filter(p => p && p.alive === false);
    if (!out.length) { strip.hidden = true; strip.innerHTML = ''; return; }
    strip.hidden = false;
    strip.innerHTML = `<span style="align-self:center;">${t().eliminatedTitle}</span>` + out.map(p =>
        `<span class="elim-chip">${esc(p.name || '?')} — ${t().eliminated}</span>`).join('');
}

/* محدّث الواجهة الحي — بيعالج مشكلة بقاء التجميد أكتر من ثانيتين:
   اللوحة بتترسم بس لما الـ snapshot يوصل، فمن غير المحدّث ده مفيش write
   وقت التجميد يعمل re-render واللوحة تفضل مجمّدة للأبد! */
function startUIInterval() {
    if (uiInterval) return;
    uiInterval = setInterval(() => {
        if (!roomData || roomData.status !== 'playing') return;
        updateBombGlow(roomData);
        updateFuseTimer(roomData);
        const players = roomData.players || {};
        // كلاسات التجميد على الكراسي حي
        document.querySelectorAll('#bombArena .seat').forEach(seat => {
            const uid = seat.dataset.uid;
            if (!uid || !players[uid]) return;
            seat.classList.toggle('frozen', Date.now() < (players[uid].frozenUntil || 0));
        });
        // لوحة صاحب القنبلة: فك التجميد فورًا بعد الثانيتين + عدّاد مرئي
        const panel = document.getElementById('holderPanel');
        if (panel && roomData.turn === me) {
            const myFrozenUntil = (players[me] || {}).frozenUntil || 0;
            const frozen = Date.now() < myFrozenUntil;
            const state = panel.dataset.pstate || '';
            if (state === 'mine-frozen' && !frozen) {
                renderHolderPanel(roomData); // خلصت الثانيتين — ارجع السؤال فورًا
            } else if (state === 'mine-options' && frozen) {
                renderHolderPanel(roomData);
            } else if (state === 'mine-frozen' && frozen) {
                const cd = document.getElementById('frozenCountdown');
                if (cd) cd.textContent = t().frozenLeft(Math.max(1, Math.ceil((myFrozenUntil - Date.now()) / 1000)));
            }
        }
    }, 200);
}

/* لوحة صاحب القنبلة — سؤاله هو */
function renderHolderPanel(data) {
    const panel = document.getElementById('holderPanel');
    if (!panel) return;
    const players = data.players || {};
    const holder = data.turn;
    const holderP = players[holder] || {};
    const isMyTurn = holder === me;
    const frozen = Date.now() < (holderP.frozenUntil || 0);
    const q = data.currentQuestion;

    const iAmOut = (players[me] && players[me].alive === false) || (holderP.alive === false);
    if (iAmOut) {
        panel.dataset.pstate = 'out';
        panel.innerHTML = `
            <div class="spectate-box out-note">
                <div class="big">${t().youAreOut}</div>
                <div style="color:#888;font-size:13px;margin-top:6px;">${t().outHint}</div>
            </div>`;
        return;
    }

    if (isMyTurn) {
        if (frozen || !q) {
            panel.dataset.pstate = 'mine-frozen';
            panel.innerHTML = `
                <div class="q-panel frozen">
                    <div class="q-title">${t().frozen}</div>
                    <div class="q-hint"><span id="frozenCountdown"></span></div>
                </div>`;
            // املا العدّاد فورًا بدل ما نستنى المحدّد
            const cd = document.getElementById('frozenCountdown');
            if (cd && frozen) cd.textContent = t().frozenLeft(Math.max(1, Math.ceil((holderP.frozenUntil - Date.now()) / 1000)));
        } else {
            panel.dataset.pstate = 'mine-options';
            panel.innerHTML = `
                <div class="q-panel">
                    <div class="q-hint"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="10.6" cy="14.2" r="6.6"/><path d="m14.4 7.4 1.9-1.9a1.9 1.9 0 0 1 2.7 0l1.4 1.4a1.9 1.9 0 0 1 0 2.7l-1.9 1.9"/><path d="m21.4 2.6-1.4 1.4"/></svg> ${t().yourTurn}</div>
                    <div class="q-title">${escText(q.q)}</div>
                    <div class="options-grid" role="group">
                        ${q.options.map((opt, i) => `<button type="button" class="option" onclick="window._bombAnswer(${i})">${escText(opt)}</button>`).join('')}
                    </div>
                </div>`;
        }
    } else {
        panel.dataset.pstate = 'spectate';
        panel.innerHTML = `
            <div class="spectate-box">
                <div class="big">${t().holderIs} <span style="color:var(--bomb-orange);">${esc(holderP.name || '?')}</span></div>
                <div style="color:#888;font-size:13px;margin-top:6px;">${t().spectate}</div>
            </div>`;
    }
}

/* One submit per turn: two clicks (or a click plus a re-render that re-binds the
   same turn) wrote the freeze twice and the log printed the same line twice. */
let answerLockKey = null;
window._bombAnswer = async function (idx) {
    if (!roomCode || !roomData || roomData.status !== 'playing') return;
    if (roomData.turn !== me) return;
    const myP = (roomData.players || {})[me] || {};
    /* an eliminated player is a spectator: their input never moves the bomb */
    if (myP.alive === false) return;
    if (Date.now() < (myP.frozenUntil || 0)) { showToast(t().frozen, 'error'); return; }
    const q = roomData.currentQuestion;
    if (!q) return;
    const lockKey = `${roomData.round || 0}:${roomData.turn}:${q.q}`;
    if (answerLockKey === lockKey) return;
    answerLockKey = lockKey;

    if (idx === q.answer) {
        beep(880, 0.12, 0.08);
        showToast(t().answerCorrect, 'success');
        await advanceTurn(roomCode, me, roomData);
    } else {
        beep(180, 0.25, 0.08);
        showToast(t().answerWrong, 'error');
        await update(ref(db, `bomb_rooms/${roomCode}/players/${me}`), { frozenUntil: Date.now() + FREEZE_MS });
        await pushLog({ kind: 'freeze', name: (roomData.players[me] || {}).name || me, at: Date.now() });
    }
};

/* تمرير القنبلة — transaction عشان مفيش تمرير مزدوج */
async function advanceTurn(code, passerUid, snapshot) {
    const roomRef = ref(db, `bomb_rooms/${code}`);
    const res = await runTransaction(roomRef, (room) => {
        if (!room || room.status !== 'playing' || room.turn !== passerUid) return room;
        const players = room.players || {};
        const order = room.order || [];
        /* an eliminated player cannot pass the bomb: the boom already took them out,
           and a stale client could otherwise keep the turn alive on their behalf */
        if (players[passerUid] && players[passerUid].alive === false) return room;
        const idx = order.indexOf(passerUid);
        let next = null;
        for (let i = 1; i <= order.length; i++) {
            const cand = order[(idx + i) % order.length];
            if (cand === passerUid) continue;
            if (players[cand] && players[cand].alive !== false) { next = cand; break; }
        }
        if (!next) return room;
        const fromName = (players[passerUid] || {}).name || passerUid;
        const toName = (players[next] || {}).name || next;
        return {
            ...room,
            turn: next,
            turnStartedAt: Date.now(),
            currentQuestion: generateQuestion(),
            log: { ...(room.log || {}), [push(ref(db, `bomb_rooms/${code}/log`)).key]: { kind: 'pass', from: fromName, to: toName, at: Date.now() } }
        };
    });
    return res.committed;
}

/* سجل الأحداث — بيتجمع من roomData.log */
function renderLog(data) {
    const box = document.getElementById('bombLog');
    if (!box) return;
    const log = data.log || {};
    const entries = Object.values(log).sort((a, b) => (a.at || 0) - (b.at || 0));
    /* The same freeze was printed twice in a row: two writes for one event (a double
       submit, or a bot retry landing in the same second) rendered as two identical
       lines. Identical neighbours are one event, so they collapse into one line. */
    const collapsed = [];
    entries.forEach(e => {
        const key = `${e.kind}|${e.name || ''}|${e.from || ''}|${e.to || ''}`;
        const last = collapsed[collapsed.length - 1];
        if (last && last.key === key) { last.count++; return; }
        collapsed.push({ e, key, count: 1 });
    });
    box.innerHTML = collapsed.slice(-12).map(({ e }) => {
        if (e.kind === 'pass') return `<div class="log-line">${t().passedTo(`<b>${esc(e.from)}</b>`, `<b>${esc(e.to)}</b>`)}</div>`;
        if (e.kind === 'freeze') return `<div class="log-line">${t().frozeSelf(`<b>${esc(e.name)}</b>`)}</div>`;
        if (e.kind === 'boom') return `<div class="log-line" style="color:#ff6b6b;">${t().boomAt(`<b>${esc(e.name)}</b>`)}</div>`;
        return '';
    }).join('');
    box.scrollTop = box.scrollHeight;
}

async function pushLog(entry) {
    if (!roomCode) return;
    try { await push(ref(db, `bomb_rooms/${roomCode}/log`), entry); } catch (e) { /* تجاهل */ }
}

/* ─── حلقة التكتكة (الكل) ─── */
function startTickLoop(data) {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    if (data.status !== 'playing' || !data.bombStartedAt) return;
    const schedule = () => {
        const elapsed = (Date.now() - data.bombStartedAt) / 1000;
        const intensity = Math.min(1, Math.max(0, elapsed / FUSE_MAX));
        tickSound(intensity);
        const interval = Math.max(120, 900 - intensity * 780);
        tickTimer = setTimeout(schedule, interval);
    };
    schedule();
}

/* ─── المضيف بينفذ الانفجار لما الفتيلة توصل ─── */
function startBoomLoop() {
    if (boomInterval) return;
    boomInterval = setInterval(async () => {
        if (!roomCode || !roomData || roomData.status !== 'playing') return;
        /* المضيف هو اللي بينفذ الانفجار، لكن لو تاب المضيف اتقفل أو نام
           الفتيلة كانت بتخلص ومفيش حاجة بتحصل واللعبة بتكمل زي ما هي.
           فبعد مهلة قصيرة أي عميل يقدر ينفذ نفس الـ transaction الذرية. */
        const late = Date.now() > (Number(roomData.explodeAt) || 0) + 1200;
        if (me !== roomData.host && !late) return;
        if (Date.now() < (roomData.explodeAt || 0)) return;
        // الانفجار — transaction واحدة ذرية: إقصاء + جولة جديدة أو إنهاء
        const roomRef = ref(db, `bomb_rooms/${roomCode}`);
        await runTransaction(roomRef, (room) => {
            if (!room || room.status !== 'playing' || Date.now() < (room.explodeAt || 0)) return room;
            const players = { ...(room.players || {}) };
            /* the holder of the bomb is whoever is holding it and still in the game:
               an eliminated holder (a stale turn left behind by a late write) must not
               be knocked out twice or dealt the bomb again */
            const aliveNow = Object.keys(players).filter(uid => players[uid] && players[uid].alive !== false);
            const victim = (room.turn && players[room.turn] && players[room.turn].alive !== false) ? room.turn : aliveNow[0];
            if (!victim || !players[victim]) return room;
            const victimName = players[victim].name || victim;
            players[victim] = { ...players[victim], alive: false };

            const explosion = { uid: victim, name: victimName, round: room.round, at: Date.now() };
            const log = { ...(room.log || {}), [Date.now() + '_' + victim]: { kind: 'boom', name: victimName, at: Date.now() } };
            const alive = Object.keys(players).filter(uid => players[uid].alive !== false);

            if (alive.length <= 1) {
                const winnerUid = alive[0] || null;
                return {
                    ...room, players, explosion, log, status: 'ended',
                    finalResult: { winnerUid, winnerName: winnerUid ? (players[winnerUid].name || winnerUid) : '—', at: Date.now() }
                };
            }
            // جولة جديدة للباقين
            const order = alive.sort(() => Math.random() - 0.5);
            const fuse = (FUSE_MIN + Math.random() * (FUSE_MAX - FUSE_MIN)) * 1000;
            const now = Date.now();
            return {
                ...room, players, explosion, log,
                round: (room.round || 1) + 1, order, turn: order[Math.floor(Math.random() * order.length)],
                bombStartedAt: now, explodeAt: now + fuse,
                currentQuestion: generateQuestion()
            };
        });
    }, 300);
}

/* ─── مؤثرات الانفجار (كل العملاء) ─── */
function playExplosionFX(ex) {
    boomSound();
    const overlay = document.getElementById('explosionOverlay');
    if (overlay) {
        overlay.classList.add('active');
        setTimeout(() => overlay.classList.remove('active'), 1000);
    }
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 650);
    const victimName = ex.name || '?';
    showToast(ex.uid === me ? `${t().boomAt(victimName)}` : t().boomAt(victimName), 'error');
}

/* ─── منطق البوتات (المضيف) — إجابة واقعية بعد 1.5-4 ثواني ─── */
function scheduleBotTurn(data) {
    if (me !== data.host || data.status !== 'playing') return;
    const holder = data.turn;
    if (!holder || !isBot(holder) || ((data.players || {})[holder] || {}).alive === false) { if (botTurnTimer) { clearTimeout(botTurnTimer); botTurnTimer = null; botTurnKey = null; } return; }
    const key = `${data.round}_${holder}_${data.bombStartedAt}`;
    if (key === botTurnKey && botTurnTimer) return; // نفس الدور بالفعل مجدول
    if (botTurnTimer) clearTimeout(botTurnTimer);
    botTurnKey = key;
    botTurnTimer = setTimeout(async () => {
        botTurnTimer = null;
        if (!roomData || roomData.status !== 'playing' || roomData.turn !== holder) return;
        const q = roomData.currentQuestion;
        if (!q) return;
        const holderP = (roomData.players || {})[holder] || {};
        if (Date.now() < (holderP.frozenUntil || 0)) { scheduleBotTurn(roomData); return; } // لسه مجمّد

        const correct = Math.random() < 0.7; // 70% يجيب صح
        if (correct) {
            await advanceTurn(roomCode, holder, roomData);
        } else {
            await update(ref(db, `bomb_rooms/${roomCode}/players/${holder}`), { frozenUntil: Date.now() + FREEZE_MS });
            await pushLog({ kind: 'freeze', name: holderP.name || holder, at: Date.now() });
            // بعد الذوبان يحاول تاني
            setTimeout(() => { if (roomData && roomData.status === 'playing') scheduleBotTurn(roomData); }, FREEZE_MS + 300);
        }
    }, 1500 + Math.random() * 2500); // 1.5 4 ثواني
}

/* ═══════════════════════════════════════════════════════════════════
   شاشة النتيجة + الجوائز
   ═══════════════════════════════════════════════════════════════════ */
function renderResult(data) {
    showScreen('resultScreen');
    const result = data.finalResult || {};
    const winnerName = result.winnerName || '—';
    document.getElementById('winnerBadge').textContent = t().winnerIs(winnerName);

    const elimEl = document.getElementById('eliminatedList');
    const players = data.players || {};
    const eliminated = Object.values(players).filter(p => p.alive === false);
    elimEl.innerHTML = `<div style="color:var(--bomb-gold);font-weight:900;">${t().eliminatedTitle}</div>`
        + (eliminated.length ? eliminated.map(p => `<div class="elim-row">${esc(p.name)} ${p.isBot ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="4" r="1.1"/><circle cx="9" cy="13.6" r="1.1"/><circle cx="15" cy="13.6" r="1.1"/><path d="M2 12.5v3.4"/><path d="M22 12.5v3.4"/></svg>' : ''} — ${t().eliminated}</div>`).join('') : `<div class="elim-row">—</div>`);

    const newBtn = document.getElementById('newGameBtn');
    if (newBtn) newBtn.style.display = (me === data.host) ? 'flex' : 'none';

    // كونفيتي للفائز
    if (result.winnerUid === me && typeof confetti === 'function') {
        confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 } });
    }

    claimRewards(data);
}

/* الجوائز — transaction تمنع التكرار (أي عميل ينفذها، واحد بس يفوز) */
async function claimRewards(data) {
    const result = data.finalResult || {};
    const winnerUid = result.winnerUid;
    if (!winnerUid || !roomCode) return;
    /* a bot has no account. Paying the round to bot_<ts>_<n> created a real
       users_data row with coins and XP, and that row then showed up on the
       public leaderboard as a player. */
    if (isBot(winnerUid)) return;
    try {
        const claimRef = ref(db, `bomb_rewards/${roomCode}/${winnerUid}`);
        const claim = await runTransaction(claimRef, (cur) => {
            if (cur) return cur; // اتنادى قبل كده
            return { claimedBy: me, coins: PRIZE_COINS, xp: PRIZE_XP, at: Date.now() };
        });
        // نكمل بس لو صرنا نحن اللي مسجلين المطالبة
        const val = claim.snapshot.val();
        if (!claim.committed || !val || val.claimedBy !== me) return;

        await runTransaction(ref(db, `users_data/${winnerUid}/coins`), (c) => (Number(c) || 0) + PRIZE_COINS);
        await runTransaction(ref(db, `users_data/${winnerUid}/xp`), (x) => (Number(x) || 0) + PRIZE_XP);
        if (rewardsShown) return;
        rewardsShown = true;
        if (winnerUid === me) showToast(t().youWin(PRIZE_COINS, PRIZE_XP), 'success');
        else showToast(t().someoneWon(result.winnerName || winnerUid, PRIZE_COINS, PRIZE_XP), 'success');
    } catch (e) {
        console.warn('Bomb reward error:', e);
    }
}

/* جولة جديدة (المضيف) — إعادة تعيين اللاعبين */
window._newBombGame = async function () {
    if (!roomCode || !roomData || me !== roomData.host) return;
    const players = roomData.players || {};
    const reset = {};
    for (const uid of Object.keys(players)) reset[uid] = { ...players[uid], alive: true, frozenUntil: 0 };
    await update(ref(db, `bomb_rooms/${roomCode}`), {
        players: reset, status: 'waiting', round: 0, order: [], turn: null,
        bombStartedAt: 0, explodeAt: 0, currentQuestion: null, explosion: null, finalResult: null, log: null
    });
    rewardsShown = false;
    lastExplosionAt = 0;
};

/* ─── إيقاف الحلقات ─── */
function stopGameLoops() {
    if (tickTimer) { clearTimeout(tickTimer); tickTimer = null; }
    if (uiInterval) { clearInterval(uiInterval); uiInterval = null; }
    if (boomInterval) { clearInterval(boomInterval); boomInterval = null; }
    if (botTurnTimer) { clearTimeout(botTurnTimer); botTurnTimer = null; botTurnKey = null; }
}

/* The first paint in the page's language: run here, after the module's own state
   (roomData is declared below the translation block, so calling this earlier would
   read it inside its temporal dead zone). */
applyBombLang();

window.addEventListener('pagehide', () => {
    stopGameLoops();
    if (roomUnsub) { try { roomUnsub(); } catch (e) { } }
    // لو استنى في الغرفة، شيل نفسه
    if (roomCode && roomData && roomData.status === 'waiting' && !isBot(me) && roomData.host !== me) {
        try { set(ref(db, `bomb_rooms/${roomCode}/players/${me}`), null); } catch (e) { }
    }
});
