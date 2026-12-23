/* ==========================================================================
   Plot Twist — quiz builder (quiz-builder.html)
   Page-scoped module. Writes the same nodes and field names the live site
   already uses: user_quizzes (features/quiz-builder.js) and users_data/<me>.
   ========================================================================== */
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, get, set, update, push, remove, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const CFG = {
  apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
  authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
  databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
  projectId: "quiz-hub-app-f4cd0",
  storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
  messagingSenderId: "282772179392",
  appId: "1:282772179392:web:64646d757592b29ff3a025"
};
const app = getApps().length ? getApp() : initializeApp(CFG);
const db = getDatabase(app);

/* ---------- limits: same numbers features/quiz-builder.js enforces ---------- */
const MAX_Q = 50;
const MAX_TITLE = 60;
const MAX_DESC = 200;
const MAX_QTEXT = 300;
const MAX_OPT = 150;
const MAX_OPTS = 6;
const MIN_OPTS = 2;
const MAX_UPLOAD = 8 * 1024 * 1024;
const IMGBB_KEY = "3e7c71a0a091350d70363ef5909198d7";
const SECONDS_PER_Q = 20; /* play-community-quiz.html runs a 20s timer per question */

/* ---------- categories: the real keys in features/quiz-builder.js ---------- */
const CATS = [
  { id: "mystery",  ar: "غموض",       en: "Mystery",  ico: "i-question" },
  { id: "action",   ar: "أكشن",       en: "Action",   ico: "i-star" },
  { id: "horror",   ar: "رعب",        en: "Horror",   ico: "i-mask" },
  { id: "thriller", ar: "تشويق",      en: "Thriller", ico: "i-eye" },
  { id: "general",  ar: "عام",        en: "General",  ico: "i-globe" },
  { id: "egyptian", ar: "مصري",       en: "Egyptian", ico: "i-flag" },
  { id: "anime",    ar: "أنيمي",      en: "Anime",    ico: "i-film" },
  { id: "gaming",   ar: "ألعاب",      en: "Gaming",   ico: "i-gamepad" },
  { id: "sports",   ar: "رياضة",      en: "Sports",   ico: "i-ball" },
  { id: "music",    ar: "موسيقى",     en: "Music",    ico: "i-music" },
  { id: "tech",     ar: "تكنولوجيا",  en: "Tech",     ico: "i-cpu" }
];

/* ---------- language ---------- */
const L = (() => { try { return localStorage.getItem("lang") === "en" ? "en" : "ar"; } catch (e) { return "ar"; } })();
let LANG = window.__qbLang || L;

const DICT = {
  ar: {
    brandSub: "صناع السينما • صانع الكويزات", level: "مستوى", pageTitle: "صانع الاختبارات",
    home: "الرئيسية", crumbNew: "إنشاء اختبار جديد", demoFlag: "وضع المعاينة",
    unsaved: "فيه تغييرات لسه متسجلتش", saved: "متسجل", mine: "اختباراتي",
    mineTitle: "اختباراتك المحفوظة", themeDark: "الوضع الليلي", themeLight: "الوضع النهاري",
    gateTitle: "محتاج تدخل حسابك الأول",
    gateBody: "الاختبار بيتسجل باسم صاحبه، فسجل دخولك من الرئيسية وارجع هنا وكل حاجة هتتسجل في حسابك.",
    gateCta: "الدخول من الرئيسية",
    errTitle: "فيه حاجات محتاجة تتظبط",
    formTitle: "أنشئ اختبار سينمائي جديد", formSub: "املأ التفاصيل، وشوف تذكرتك بتتبني على جنب في نفس اللحظة.",
    titleLbl: "عنوان الاختبار", titlePh: "مثال: أسرار أفلام كريستوفر نولان",
    titleEnLbl: "العنوان بالإنجليزي (اختياري)", titleEnPh: "e.g. The secrets of Christopher Nolan",
    titleEnHint: "بيظهر للاعبين اللي بيتصفحوا الموقع بالإنجليزي.",
    titleHint: "خليه واضح: اسم الفيلم أو المخرج + نوع التحدي.",
    descLbl: "وصف الاختبار", descPh: "سطرين عن الفكرة: إيه اللي اللاعب هيكتشفه في الاختبار ده؟",
    coverLbl: "غلاف الاختبار (بوستر الفيلم)",
    dropTitle: "اسحب بوستر الفيلم هنا أو اضغط للاختيار",
    dropSub: "PNG أو JPG، لحد 8 ميجا. الغلاف الطولي بيبان أحسن.",
    coverChange: "غيّر الغلاف", coverClear: "شيل الغلاف",
    coverHint: "الغلاف اختياري — لو سيبته فاضي بنحط بوستر السينما الافتراضي.",
    catLbl: "تصنيف الفيلم / النوع",
    catHint: "تصنيف واحد بس — هو اللي بيحدد مكان اختبارك في صفحة كويزات المجتمع.",
    factsLbl: "حالة التذكرة", qCountLbl: "عدد الأسئلة", qUnit: "سؤال", statusLbl: "الحالة",
    statusDraft: "مسودة", statusLive: "منشور",
    qsTitle: "الأسئلة", ansNote: "علّم على الإجابة الصح في كل سؤال",
    qEmptyTitle: "لسه مفيش أسئلة",
    qEmptyBody: "اضغط إضافة سؤال واكتب السؤال واختاراته. الحد الأقصى 50 سؤال في الاختبار.",
    addQuestion: "إضافة سؤال", addOption: "إضافة اختيار", question: "سؤال",
    optPh: "اختيار", correct: "الإجابة الصح", removeQ: "احذف السؤال", moveUp: "طلّع السؤال", moveDown: "نزّل السؤال",
    removeOpt: "احذف الاختيار", qTextPh: "اكتب السؤال هنا…", pickAnswer: "اختار الإجابة الصح",
    livePill: "معاينة مباشرة (تذكرة الاختبار)", ticketBand: "تذكرة اختبار • QUIZ TICKET",
    tagDraft: "مسودة — لسه متشهرتش", tagLive: "منشور — الكل يقدر يلعبه",
    noRate: "لسه محدش قيّمه", rateOf: "من 5", qOnTicket: "سؤال",
    perQ: "ثانية لكل سؤال", noCat: "من غير تصنيف",
    devDesk: "شاشة", devPhone: "موبايل",
    sideNote: "التذكرة دي هي اللي اللاعب هيشوفها في صفحة كويزات المجتمع. بتتحدث وانت بتكتب.",
    back: "رجوع للوحة التحكم", train: "معاينة تدريبية", publish: "نشر الاختبار للجميع",
    publishing: "بينشر…", saving: "بيسجل…", savedDraft: "اتسجل كمسودة",
    published: "الاختبار اتنشر — الكل يقدر يلعبه دلوقتي", publishFirst: "سجل الاختبار الأول عشان تعمل معاينة",
    needLogin: "سجل دخولك الأول عشان تنشر", needTitle: "اكتب عنوان للاختبار (3 حروف على الأقل)",
    needCat: "اختار تصنيف للاختبار", needQ: "لازم سؤال واحد على الأقل",
    qShort: "سؤال {n}: النص قصير", qOpts: "سؤال {n}: محتاج اختيارين على الأقل",
    qEmptyOpt: "سؤال {n}: فيه اختيار فاضي", qNoAnswer: "سؤال {n}: علّم على الإجابة الصح",
    qTooMany: "الحد الأقصى 50 سؤال",
    coverBig: "الصورة أكبر من 8 ميجا", coverType: "الملف مش صورة",
    coverUp: "بيرفع الغلاف…", coverDone: "الغلاف اترفع", coverFail: "الغلاف مرفعش، جرب تاني",
    noQuizzes: "لسه مفيش اختبارات محفوظة باسمك", openEdit: "افتح للتعديل",
    plays: "لعب", draft: "مسودة", live: "منشور", close: "اقفل",
    trainNeedsSave: "المعاينة التدريبية بتفتح بعد ما الاختبار يتسجل",
    restored: "رجّعنا اللي كنت بتكتبه", cleared: "الغلاف اتشال",
    guest: "زائر", localDraft: "مسودة على الجهاز", serverDraft: "محفوظ على السيرفر",
    actEdit: "تعديل", actCopy: "نسخة", actUnpub: "إلغاء النشر", actDel: "حذف",
    cancel: "إلغاء", yesDo: "أيوه، كمّل",
    dupTitle: "نسخة من الاختبار", dupMsg: "هنعمل نسخة جديدة منه كمسودة، مش منشورة، وتفضل في اختباراتك.",
    dupOk: "النسخة اتعملت كمسودة", dupSuffix: " (نسخة)",
    unpubTitle: "إلغاء النشر", unpubMsg: "الاختبار هيختفي من كويزات المجتمع ويرجع مسودة. الأسئلة والتقييمات بتفضل زي ما هي.",
    unpubOk: "اتشال من كويزات المجتمع وبقى مسودة",
    delTitle: "حذف الاختبار", delMsg: "هيتحذف نهائي مع كل الأسئلة والتقييمات، ومش هينفع ترجعه تاني. متأكد؟",
    delOk: "الاختبار اتحذف", gone: "الاختبار مش موجود — يمكن اتحذف من جهاز تاني",
    previewNo: "وضع المعاينة: مفيش حاجة بتتغير على السيرفر"
  },
  en: {
    brandSub: "Filmmakers • Quiz makers", level: "Level", pageTitle: "Quiz builder",
    home: "Home", crumbNew: "New quiz", demoFlag: "Preview mode",
    unsaved: "Unsaved changes", saved: "Saved", mine: "My quizzes",
    mineTitle: "Your saved quizzes", themeDark: "Dark mode", themeLight: "Light mode",
    gateTitle: "Sign in first",
    gateBody: "A quiz is saved under its creator's account. Sign in from the home page, then come back and everything you write lands in your account.",
    gateCta: "Sign in from home",
    errTitle: "A few things need fixing",
    formTitle: "Build a new movie quiz", formSub: "Fill the details and watch your ticket build itself on the side.",
    titleLbl: "Quiz title", titlePh: "e.g. The secrets of Christopher Nolan's films",
    titleEnLbl: "English title (optional)", titleEnPh: "e.g. The secrets of Christopher Nolan",
    titleEnHint: "Shown to players browsing the site in English.",
    titleHint: "Make it clear: the film or director plus the kind of challenge.",
    descLbl: "Quiz description", descPh: "Two lines on the idea: what will the player discover?",
    coverLbl: "Quiz cover (movie poster)",
    dropTitle: "Drop the movie poster here or click to pick one",
    dropSub: "PNG or JPG, up to 8 MB. A portrait cover looks best.",
    coverChange: "Change cover", coverClear: "Remove cover",
    coverHint: "The cover is optional. Leave it empty and the default cinema poster is used.",
    catLbl: "Film category / genre",
    catHint: "One category only. It decides where your quiz sits on the community page.",
    factsLbl: "Ticket status", qCountLbl: "Questions", qUnit: "questions", statusLbl: "Status",
    statusDraft: "Draft", statusLive: "Published",
    qsTitle: "Questions", ansNote: "Mark the correct answer in every question",
    qEmptyTitle: "No questions yet",
    qEmptyBody: "Hit Add question, write it and add the choices. A quiz can hold up to 50 questions.",
    addQuestion: "Add question", addOption: "Add choice", question: "Question",
    optPh: "Choice", correct: "Correct answer", removeQ: "Delete question", moveUp: "Move question up", moveDown: "Move question down",
    removeOpt: "Delete choice", qTextPh: "Write the question here…", pickAnswer: "Pick the correct answer",
    livePill: "Live preview (quiz ticket)", ticketBand: "QUIZ TICKET",
    tagDraft: "Draft — not published yet", tagLive: "Published — anyone can play it",
    noRate: "No ratings yet", rateOf: "of 5", qOnTicket: "questions",
    perQ: "seconds per question", noCat: "No category",
    devDesk: "Screen", devPhone: "Phone",
    sideNote: "This is the ticket a player sees on the community quizzes page. It updates as you type.",
    back: "Back to dashboard", train: "Practice preview", publish: "Publish for everyone",
    publishing: "Publishing…", saving: "Saving…", savedDraft: "Saved as a draft",
    published: "Published — anyone can play it now", publishFirst: "Save the quiz first to preview it",
    needLogin: "Sign in first to publish", needTitle: "Give the quiz a title (3 characters or more)",
    needCat: "Pick a category", needQ: "At least one question is required",
    qShort: "Q{n}: text is too short", qOpts: "Q{n}: needs at least two choices",
    qEmptyOpt: "Q{n}: a choice is empty", qNoAnswer: "Q{n}: mark the correct answer",
    qTooMany: "50 questions maximum",
    coverBig: "That image is over 8 MB", coverType: "That file is not an image",
    coverUp: "Uploading the cover…", coverDone: "Cover uploaded", coverFail: "The cover did not upload, try again",
    noQuizzes: "No saved quizzes under your name yet", openEdit: "Open to edit",
    plays: "plays", draft: "Draft", live: "Published", close: "Close",
    trainNeedsSave: "The practice preview opens once the quiz is saved",
    restored: "We brought back what you were writing", cleared: "Cover removed",
    guest: "Guest", localDraft: "Local draft", serverDraft: "Saved to the server",
    actEdit: "Edit", actCopy: "Duplicate", actUnpub: "Unpublish", actDel: "Delete",
    cancel: "Cancel", yesDo: "Yes, continue",
    dupTitle: "Duplicate quiz", dupMsg: "A new copy is created as a draft, not published, and it stays in your quizzes.",
    dupOk: "Copied as a draft", dupSuffix: " (Copy)",
    unpubTitle: "Unpublish quiz", unpubMsg: "It disappears from community quizzes and goes back to draft. The questions and ratings stay as they are.",
    unpubOk: "Unpublished, back to draft",
    delTitle: "Delete quiz", delMsg: "Deleted for good with all its questions and ratings. This cannot be undone. Sure?",
    delOk: "Quiz deleted", gone: "That quiz is gone — it may have been deleted on another device",
    previewNo: "Preview mode: nothing changes on the server"
  }
};
const t = (k) => (DICT[LANG] && DICT[LANG][k]) || DICT.ar[k] || k;

/* ---------- state ---------- */
const ME = (localStorage.getItem("loggedInUser") || "").trim().toLowerCase();
const DEMO_PARAM = new URLSearchParams(location.search).get("demo");
const DEMO = DEMO_PARAM === "1" || DEMO_PARAM === "empty";
const DEMO_FILL = DEMO_PARAM === "1";
const IS_GUEST = DEMO ? false : (!ME || ME === "زائر" || ME === "unknown");
const DEFAULT_COVER = "assets/ui/quiz-cover.jpg";
const LS_KEY = "pt-quiz-draft";

const S = {
  title: "",
  titleEn: "",
  desc: "",
  category: "",
  coverImage: null,
  coverName: "",
  questions: [],
  quizId: null,
  status: "draft",
  dirty: false,
  busy: false,
  user: { coins: 0, level: 1, pic: "assets/ui/pt-avatar-default.png" }
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (n, cls) => '<svg class="qb-i ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#' + n + '"/></svg>';
const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const coinText = (c) => c >= 1e12 ? (c / 1e12).toFixed(0) + "T" : c >= 1e9 ? (c / 1e9).toFixed(0) + "B" : c >= 1e4 ? (c / 1e3).toFixed(0) + "K" : fmt(c);
const catOf = (id) => CATS.find((c) => c.id === id) || null;

/* Arabic counts need the right form: 1 سؤال، 2 سؤالين، 3-10 أسئلة، 11+ سؤالاً */
function qWord(n) {
  if (LANG === "en") return n === 1 ? "1 question" : n + " questions";
  if (n === 0) return "0 سؤال";
  if (n === 1) return "سؤال واحد";
  if (n === 2) return "سؤالين";
  if (n <= 10) return n + " أسئلة";
  return n + " سؤالاً";
}

/* ---------- elements ---------- */
const el = {
  surface: $("#qbSurface"),
  title: $("#qbTitle"), desc: $("#qbDesc"), titleEn: $("#qbTitleEn"), titleEnCount: $("#qbTitleEnCount"),
  titleCount: $("#qbTitleCount"), descCount: $("#qbDescCount"),
  chips: $("#qbChips"),
  qList: $("#qbQList"), qEmpty: $("#qbQEmpty"), qBadge: $("#qbQBadge"),
  factCount: $("#qbFactCount"), factStatus: $("#qbFactStatus"),
  ticketTitle: $("#qbTicketTitle"), ticketArt: $("#qbTicketArt"), ticketCount: $("#qbTicketCount"),
  ticketMeta: $("#qbTicketMeta"), ticketTag: $("#qbTicketTag"), ticketCode: $("#qbTicketCode"),
  ticketRateTxt: $("#qbTicketRateTxt"), ticketRateVal: $("#qbTicketRateVal"), ticketStars: $("#qbTicketStars"),
  barcode: $("#qbBarcode"),
  drop: $("#qbDrop"), dropWrap: $("#qbDropWrap"), coverRow: $("#qbCoverRow"),
  coverThumb: $("#qbCoverThumb"), coverName: $("#qbCoverName"), coverInput: $("#qbCoverInput"),
  coverHint: $("#qbCoverHint"),
  errors: $("#qbErrors"), errorList: $("#qbErrorList"),
  saveState: $("#qbSaveState"), saveStateTxt: $("#qbSaveStateTxt"),
  toast: $("#qbToast"),
  sheet: $("#qbSheet"), sheetBody: $("#qbSheetBody"),
  publishBtn: $("#qbBtnPublish"), publishTxt: $("#qbPublishTxt"),
  userName: $("#qbUserName"), userLevel: $("#qbUserLevel"), userPic: $("#qbUserPic"), coins: $("#qbCoins"),
  themeTxt: $("#qbThemeTxt"), themeIco: $("#qbThemeIco"), langTxt: $("#qbLangTxt"),
  stage: $("#qbStage")
};

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg, bad) {
  el.toast.textContent = msg;
  el.toast.className = bad ? "is-on is-bad" : "is-on";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.className = ""; }, 3200);
}

/* ---------- theme ---------- */
/* one theme key for the whole site ('theme'); an older 'pt-theme' choice is
   carried over the first time this page reads it */
function currentTheme() {
  if (window.__qbTheme) return window.__qbTheme;
  try {
    const v = localStorage.getItem("theme");
    if (v === "light" || v === "dark") return v;
    const old = localStorage.getItem("pt-theme");
    if (old === "light" || old === "dark") { localStorage.setItem("theme", old); return old; }
  } catch (e) {}
  return "dark";
}
function applyTheme() {
  const th = currentTheme();
  document.documentElement.setAttribute("data-theme", th);
  el.themeTxt.textContent = th === "light" ? t("themeLight") : t("themeDark");
  el.themeIco.setAttribute("href", th === "light" ? "#i-sun" : "#i-moon");
  el.barcode.src = th === "light" ? "assets/quiz-builder/qb-barcode-light.png" : "assets/quiz-builder/qb-barcode.png";
}

/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === "en" ? "ltr" : "rtl";
  $$("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
  el.langTxt.textContent = LANG === "en" ? "ع" : "EN";
  el.themeTxt.textContent = currentTheme() === "light" ? t("themeLight") : t("themeDark");
  renderChips();
  renderQuestions();
  renderPreview();
  renderFacts();
}

/* ---------- categories ---------- */
function renderChips() {
  el.chips.innerHTML = CATS.map((c) => {
    const on = S.category === c.id ? " is-on" : "";
    return '<button type="button" class="qb-chip' + on + '" role="radio" aria-checked="' + (on ? "true" : "false") +
      '" data-cat="' + c.id + '">' + ico(c.ico) + "<span>" + esc(LANG === "en" ? c.en : c.ar) + "</span></button>";
  }).join("");
}

/* ---------- questions ---------- */
function renderQuestions() {
  el.qBadge.textContent = S.questions.length + " / " + MAX_Q;
  el.qEmpty.style.display = S.questions.length ? "none" : "flex";
  $("#qbAddQ").style.display = S.questions.length ? "" : "none";
  el.qList.innerHTML = S.questions.map((q, qi) => {
    const opts = q.options.map((o, oi) => {
      const on = q.answer === oi ? " is-on" : "";
      return '<div class="qb-opt">' +
        '<label class="qb-opt-pick' + on + '" title="' + t("correct") + '">' +
          '<input type="radio" name="ans-' + qi + '" data-q="' + qi + '" data-o="' + oi + '"' + (q.answer === oi ? " checked" : "") + ' aria-label="' + t("correct") + '">' +
          (q.answer === oi ? ico("i-check") : String(oi + 1)) +
        "</label>" +
        '<input class="qb-input" type="text" dir="auto" maxlength="' + MAX_OPT + '" data-q="' + qi + '" data-o="' + oi + '" value="' + esc(o) + '" placeholder="' + t("optPh") + " " + (oi + 1) + '">' +
        (q.options.length > MIN_OPTS ? '<button class="qb-opt-del" type="button" data-delopt="' + qi + ':' + oi + '" title="' + t("removeOpt") + '" aria-label="' + t("removeOpt") + '">' + ico("i-close") + "</button>" : "") +
      "</div>";
    }).join("");

    return '<div class="qb-q" data-qi="' + qi + '">' +
      '<div class="qb-q-top">' +
        '<span class="qb-q-num"><i>' + (qi + 1) + "</i>" + t("question") + " " + (qi + 1) + "</span>" +
        '<span class="qb-q-tools">' +
          (qi > 0 ? '<button class="qb-ico-btn" type="button" data-move="' + qi + ':-1" title="' + t("moveUp") + '" aria-label="' + t("moveUp") + '">' + ico("i-up") + "</button>" : "") +
          (qi < S.questions.length - 1 ? '<button class="qb-ico-btn" type="button" data-move="' + qi + ':1" title="' + t("moveDown") + '" aria-label="' + t("moveDown") + '">' + ico("i-down") + "</button>" : "") +
          '<button class="qb-ico-btn is-danger" type="button" data-delq="' + qi + '" title="' + t("removeQ") + '" aria-label="' + t("removeQ") + '">' + ico("i-trash") + "</button>" +
        "</span>" +
      "</div>" +
      '<input class="qb-input" type="text" dir="auto" maxlength="' + MAX_QTEXT + '" data-qtext="' + qi + '" value="' + esc(q.q) + '" placeholder="' + t("qTextPh") + '">' +
      '<div class="qb-opts">' + opts + "</div>" +
      '<div class="qb-q-foot">' +
        (q.options.length < MAX_OPTS ? '<button class="qb-mini" type="button" data-addopt="' + qi + '">' + ico("i-plus") + "<span>" + t("addOption") + "</span></button>" : "<span></span>") +
        '<span class="qb-ans-note">' + (q.answer >= 0 ? "<b>" + t("correct") + ":</b> " + esc(q.options[q.answer] || "—") : t("pickAnswer")) + "</span>" +
      "</div>" +
    "</div>";
  }).join("");
}

/* ---------- facts ---------- */
function renderFacts() {
  el.factCount.textContent = qWord(S.questions.length);
  el.factStatus.textContent = S.status === "published" ? t("statusLive") : t("statusDraft");
  el.factStatus.className = "qb-fact-v " + (S.status === "published" ? "is-live" : "is-draft");
}

/* ---------- preview ticket ---------- */
function renderPreview() {
  const cat = catOf(S.category);
  const n = S.questions.length;

  el.ticketTitle.textContent = S.title.trim() || (LANG === "en" ? "Your quiz title shows up here" : "عنوان الاختبار هيظهر هنا");
  el.ticketTitle.className = "qb-ticket-title" + (S.title.trim() ? "" : " is-empty");
  el.ticketArt.src = S.coverImage || DEFAULT_COVER;

  el.ticketCount.textContent = qWord(n);

  const secs = LANG === "en"
    ? (SECONDS_PER_Q + " seconds per question")
    : (SECONDS_PER_Q + " ثانية لكل سؤال");
  const bits = [qWord(n), secs, cat ? (LANG === "en" ? cat.en : cat.ar) : t("noCat")];
  el.ticketMeta.innerHTML = bits.map((b) => "<span>" + esc(b) + "</span>").join('<span class="sep">•</span>');

  const live = S.status === "published";
  el.ticketTag.className = "qb-tag" + (live ? " is-live" : "");
  el.ticketTag.innerHTML = ico(live ? "i-check" : "i-clock") + "<span>" + t(live ? "tagLive" : "tagDraft") + "</span>";

  const handle = ME || (DEMO ? "ahmed" : "guest");
  el.ticketCode.textContent = S.quizId
    ? "PT-" + String(S.quizId).replace(/^-/, "")
    : handle + " · " + (S.status === "published" ? "PREVIEW" : "PT-DRAFT");

  el.publishTxt.textContent = S.busy ? t("publishing") : (S.status === "published" ? (LANG === "en" ? "Publish again" : "تحديث النشر") : t("publish"));
}

/* ---------- save-state chip ---------- */
function markDirty() {
  S.dirty = true;
  el.saveState.classList.remove("is-saved");
  el.saveStateTxt.textContent = t("unsaved");
  saveLocal();
}
function markSaved() {
  S.dirty = false;
  el.saveState.classList.add("is-saved");
  el.saveStateTxt.textContent = t("saved");
}

/* ---------- local autosave ---------- */
let localTimer = null;
function saveLocal() {
  clearTimeout(localTimer);
  localTimer = setTimeout(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        title: S.title, titleEn: S.titleEn, desc: S.desc, category: S.category, coverImage: S.coverImage,
        coverName: S.coverName, questions: S.questions, quizId: S.quizId, status: S.status, at: Date.now()
      }));
    } catch (e) { }
  }, 500);
}
function restoreLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || (!d.title && !(d.questions || []).length)) return false;
    S.title = d.title || ""; S.titleEn = d.titleEn || ""; S.desc = d.desc || ""; S.category = d.category || "";
    S.coverImage = d.coverImage || null; S.coverName = d.coverName || "";
    S.questions = Array.isArray(d.questions) ? d.questions : [];
    S.quizId = d.quizId || null; S.status = d.status === "published" ? "published" : "draft";
    return true;
  } catch (e) { return false; }
}
function clearLocal() {
  try { localStorage.removeItem(LS_KEY); } catch (e) { }
}

/* ---------- validation: mirrors validateQuiz() in features/quiz-builder.js ---------- */
function validate(strict) {
  const errs = [];
  if (S.title.trim().length < 3) errs.push({ k: "needTitle", f: el.title });
  if (!catOf(S.category)) errs.push({ k: "needCat", f: el.chips });
  if (!S.questions.length) errs.push({ k: "needQ", f: el.qList });
  if (S.questions.length > MAX_Q) errs.push({ k: "qTooMany", f: el.qList });

  S.questions.forEach((q, i) => {
    const n = i + 1;
    if (!q.q || q.q.trim().length < 3) errs.push({ k: "qShort", n, f: el.qList });
    if (q.options.length < MIN_OPTS) errs.push({ k: "qOpts", n, f: el.qList });
    if (q.options.some((o) => !o || !o.trim())) errs.push({ k: "qEmptyOpt", n, f: el.qList });
    if (q.answer < 0 || q.answer >= q.options.length) errs.push({ k: "qNoAnswer", n, f: el.qList });
  });

  const list = strict ? errs : errs.filter((e) => e.k === "needTitle");
  return list;
}

function showErrors(list) {
  if (!list.length) { el.errors.classList.remove("is-on"); el.errorList.innerHTML = ""; return; }
  el.errorList.innerHTML = list.map((e) => "<li>" + esc(t(e.k).replace("{n}", e.n || "")) + "</li>").join("");
  el.errors.classList.add("is-on");
}

/* ---------- payload: same shape createQuiz() writes ---------- */
function cleanQuestions() {
  return S.questions.map((q) => ({
    q_ar: String(q.q || "").trim().slice(0, MAX_QTEXT),
    q_en: "",
    image: null,
    options_ar: q.options.map((o) => String(o || "").trim().slice(0, MAX_OPT)),
    options_en: [],
    answer: Number(q.answer) || 0,
    type: "multiple_choice"
  }));
}

function payload(status) {
  const now = Date.now();
  const base = {
    title: S.title.trim().slice(0, MAX_TITLE),
    titleEn: (S.titleEn || "").trim().slice(0, MAX_TITLE),
    icon: "",
    category: catOf(S.category) ? S.category : "general",
    description: S.desc.trim().slice(0, MAX_DESC),
    coverImage: S.coverImage || null,
    updatedAt: now,
    status: status === "published" ? "published" : "draft",
    questions: cleanQuestions()
  };
  return base;
}

/* ---------- save / publish ---------- */
async function save(status) {
  if (IS_GUEST) { toast(t("needLogin"), true); return false; }
  if (S.busy) return false;

  const errs = validate(status === "published");
  showErrors(errs);
  if (errs.length) {
    toast(t(errs[0].k).replace("{n}", errs[0].n || ""), true);
    if (errs[0].f && errs[0].f.scrollIntoView) errs[0].f.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  /* preview mode never touches the live database */
  if (DEMO) {
    S.status = status === "published" ? "published" : "draft";
    markSaved();
    renderPreview();
    renderFacts();
    toast(LANG === "en" ? "Preview mode: nothing is written to the server" : "وضع المعاينة: مفيش حاجة بتتسجل على السيرفر");
    return true;
  }

  S.busy = true;
  el.publishBtn.disabled = true;
  renderPreview();
  try {
    const body = payload(status);
    if (S.quizId) {
      await update(ref(db, "user_quizzes/" + S.quizId), body);
    } else {
      const fresh = push(ref(db, "user_quizzes"));
      await set(fresh, Object.assign({
        creator: ME,
        createdAt: Date.now(),
        plays: 0, ratings: {}, reviews: {},
        avgRating: 0, ratingCount: 0, reviewCount: 0
      }, body));
      S.quizId = fresh.key;
    }
    S.status = body.status;
    markSaved();
    toast(status === "published" ? t("published") : t("savedDraft"));
    renderPreview();
    renderFacts();
    return true;
  } catch (e) {
    toast((LANG === "en" ? "Save failed: " : "التسجيل فشل: ") + e.message, true);
    return false;
  } finally {
    S.busy = false;
    el.publishBtn.disabled = false;
    renderPreview();
  }
}

/* ---------- cover upload (same imgbb route features/quiz-builder.js uses) ---------- */
function resizeImage(file, maxDim) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
        else { w = Math.round(w * (maxDim / h)); h = maxDim; }
      }
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b ? resolve(b) : reject(new Error("process failed")), "image/jpeg", 0.88);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

async function handleCover(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) { toast(t("coverType"), true); return; }
  if (file.size > MAX_UPLOAD) { toast(t("coverBig"), true); return; }

  const localUrl = URL.createObjectURL(file);
  S.coverImage = localUrl;
  S.coverName = file.name;
  renderCoverRow();
  renderPreview();
  toast(t("coverUp"));

  try {
    const blob = await resizeImage(file, 1200);
    const fd = new FormData();
    fd.append("image", blob);
    const res = await fetch("https://api.imgbb.com/1/upload?key=" + IMGBB_KEY, { method: "POST", body: fd });
    const data = await res.json();
    if (!data || !data.success || !data.data || !data.data.url) throw new Error("upload rejected");
    S.coverImage = data.data.url;
    renderPreview();
    markDirty();
    toast(t("coverDone"));
  } catch (e) {
    /* keep the local preview so the screen still shows what they picked */
    toast(t("coverFail"), true);
  }
}

function renderCoverRow() {
  const has = !!S.coverImage;
  el.dropWrap.style.display = has ? "none" : "";
  el.coverRow.style.display = has ? "flex" : "none";
  if (has) {
    el.coverThumb.src = S.coverImage;
    el.coverName.textContent = S.coverName || (LANG === "en" ? "Cover image" : "صورة الغلاف");
  }
}

/* ---------- my quizzes sheet ---------- */
async function openSheet() {
  el.sheet.classList.add("is-on");
  el.sheetBody.innerHTML = '<div class="qb-row"><div class="qb-row-main"><span class="qb-row-sub">…</span></div></div>';
  if (IS_GUEST) { el.sheetBody.innerHTML = '<div class="qb-row"><div class="qb-row-main"><span class="qb-row-sub">' + esc(t("needLogin")) + "</span></div></div>"; return; }
  try {
    const snap = await get(ref(db, "user_quizzes"));
    const all = snap.exists() ? snap.val() : {};
    const mine = Object.entries(all)
      .filter(([, q]) => q && q.creator === ME)
      .map(([id, q]) => Object.assign({ id }, q))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (!mine.length) {
      el.sheetBody.innerHTML = '<div class="qb-row"><div class="qb-row-main"><span class="qb-row-sub">' + esc(t("noQuizzes")) + "</span></div></div>";
      return;
    }
    el.sheetBody.innerHTML = mine.map((q) => {
      const live = q.status === "published";
      const qn = (q.questions || []).length;
      const id = esc(q.id);
      return '<div class="qb-row">' +
        '<div class="qb-row-main">' +
          '<span class="qb-row-title">' + esc(q.title || "—") + "</span>" +
          '<span class="qb-row-sub">' + (live ? t("live") : t("draft")) + " • " + qn + " " + t("qUnit") +
            " • " + fmt(q.plays || 0) + " " + t("plays") + "</span>" +
        "</div>" +
        '<div class="qb-row-acts">' +
          '<button class="qb-act" type="button" data-edit="' + id + '">' + ico("i-save") + "<span>" + t("actEdit") + "</span></button>" +
          '<button class="qb-act" type="button" data-copy="' + id + '">' + ico("i-copy") + "<span>" + t("actCopy") + "</span></button>" +
          (live ? '<button class="qb-act qb-act--live" type="button" data-unpub="' + id + '">' + ico("i-eyeoff") + "<span>" + t("actUnpub") + "</span></button>" : "") +
          '<button class="qb-act qb-act--danger" type="button" data-del="' + id + '">' + ico("i-trash") + "<span>" + t("actDel") + "</span></button>" +
        "</div>" +
      "</div>";
    }).join("");
  } catch (e) {
    el.sheetBody.innerHTML = '<div class="qb-row"><div class="qb-row-main"><span class="qb-row-sub">' + esc(e.message) + "</span></div></div>";
  }
}

function loadQuizIntoForm(q) {
  S.title = q.title || "";
  S.titleEn = q.titleEn || "";
  S.desc = q.description || "";
  S.category = q.category || "";
  S.coverImage = q.coverImage || null;
  S.coverName = "";
  S.questions = (q.questions || []).map((x) => ({
    q: x.q_ar || "",
    options: (x.options_ar || []).slice(0, MAX_OPTS),
    answer: Number(x.answer) || 0
  }));
  S.quizId = q.id;
  S.status = q.status === "published" ? "published" : "draft";
  el.title.value = S.title;
  el.titleEn.value = S.titleEn;
  el.desc.value = S.desc;
  renderChips(); renderQuestions(); renderCoverRow(); renderPreview(); renderFacts();
  updateCounts();
  markSaved();
  el.sheet.classList.remove("is-on");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- confirm step ---------- */
let dialogResolve = null;
function ask(titleKey, msgKey, danger) {
  return new Promise((resolve) => {
    const d = $("#qbDialog");
    $("#qbDialogTitle").textContent = t(titleKey);
    $("#qbDialogMsg").textContent = t(msgKey);
    const yes = $("#qbDialogYes"), no = $("#qbDialogNo");
    yes.textContent = t("yesDo");
    no.textContent = t("cancel");
    yes.className = "qb-btn " + (danger ? "qb-btn--danger" : "qb-btn--gold");
    d.classList.add("is-on");
    dialogResolve = resolve;
    no.focus();
  });
}
function closeDialog(val) {
  const d = $("#qbDialog");
  if (!d.classList.contains("is-on")) return;
  d.classList.remove("is-on");
  const r = dialogResolve;
  dialogResolve = null;
  if (r) r(val);
}

/* ---------- duplicate / unpublish / delete ---------- */
async function duplicateQuiz(id) {
  if (DEMO) { toast(t("previewNo"), true); return; }
  if (!(await ask("dupTitle", "dupMsg"))) return;
  try {
    const snap = await get(ref(db, "user_quizzes/" + id));
    if (!snap.exists()) { toast(t("gone"), true); openSheet(); return; }
    const q = snap.val();
    const suffix = t("dupSuffix");
    const copy = Object.assign({}, q, {
      title: String(q.title || "").slice(0, MAX_TITLE - suffix.length) + suffix,
      creator: ME,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      status: "draft",
      plays: 0, ratings: {}, reviews: {},
      avgRating: 0, ratingCount: 0, reviewCount: 0
    });
    const fresh = push(ref(db, "user_quizzes"));
    await set(fresh, copy);
    toast(t("dupOk"));
    openSheet();
  } catch (e) {
    toast((LANG === "en" ? "Duplicate failed: " : "النسخ فشل: ") + e.message, true);
  }
}

async function unpublishQuiz(id) {
  if (DEMO) { toast(t("previewNo"), true); return; }
  if (!(await ask("unpubTitle", "unpubMsg"))) return;
  try {
    /* same write the site's updateQuiz({ status: "draft" }) makes */
    await update(ref(db, "user_quizzes/" + id), { status: "draft", updatedAt: Date.now() });
    if (S.quizId === id) { S.status = "draft"; renderFacts(); renderPreview(); }
    toast(t("unpubOk"));
    openSheet();
  } catch (e) {
    toast((LANG === "en" ? "Unpublish failed: " : "إلغاء النشر فشل: ") + e.message, true);
  }
}

async function deleteQuiz(id) {
  if (DEMO) { toast(t("previewNo"), true); return; }
  if (!(await ask("delTitle", "delMsg", true))) return;
  try {
    await remove(ref(db, "user_quizzes/" + id));
    if (S.quizId === id) {
      /* what he wrote stays on screen, but it is no longer tied to a saved quiz */
      S.quizId = null;
      S.status = "draft";
      markDirty();
      renderFacts();
      renderPreview();
    }
    toast(t("delOk"));
    openSheet();
  } catch (e) {
    toast((LANG === "en" ? "Delete failed: " : "الحذف فشل: ") + e.message, true);
  }
}

/* ---------- counts ---------- */
function updateCounts() {
  el.titleCount.textContent = S.title.length + "/" + MAX_TITLE;
  if (el.titleEn) el.titleEnCount.textContent = S.titleEn.length + "/" + MAX_TITLE;
  el.titleCount.classList.toggle("is-over", S.title.length >= MAX_TITLE);
  el.descCount.textContent = S.desc.length + "/" + MAX_DESC;
  el.descCount.classList.toggle("is-over", S.desc.length >= MAX_DESC);
}

/* ---------- question ops ---------- */
function addQuestion() {
  if (S.questions.length >= MAX_Q) { toast(t("qTooMany"), true); return; }
  S.questions.push({ q: "", options: ["", ""], answer: -1 });
  renderQuestions();
  renderPreview(); renderFacts(); markDirty();
  const rows = $$("[data-qtext]");
  const last = rows[rows.length - 1];
  if (last) last.focus();
}
function removeQuestion(i) {
  S.questions.splice(i, 1);
  renderQuestions(); renderPreview(); renderFacts(); markDirty();
}
function moveQuestion(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= S.questions.length) return;
  const tmp = S.questions[i];
  S.questions[i] = S.questions[j];
  S.questions[j] = tmp;
  renderQuestions(); renderPreview(); markDirty();
}
function addOption(i) {
  const q = S.questions[i];
  if (!q || q.options.length >= MAX_OPTS) return;
  q.options.push("");
  renderQuestions(); markDirty();
}
function removeOption(i, j) {
  const q = S.questions[i];
  if (!q || q.options.length <= MIN_OPTS) return;
  q.options.splice(j, 1);
  if (q.answer === j) q.answer = -1;
  else if (q.answer > j) q.answer -= 1;
  renderQuestions(); renderPreview(); markDirty();
}

/* ---------- wiring ---------- */
el.title.addEventListener("input", () => {
  S.title = el.title.value;
  updateCounts(); renderPreview(); markDirty();
});
el.titleEn.addEventListener("input", () => {
  S.titleEn = el.titleEn.value;
  updateCounts(); markDirty();
});
el.desc.addEventListener("input", () => {
  S.desc = el.desc.value;
  updateCounts(); markDirty();
});

el.chips.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  S.category = S.category === b.dataset.cat ? "" : b.dataset.cat;
  renderChips(); renderPreview(); markDirty();
});

el.qList.addEventListener("input", (e) => {
  const tEl = e.target;
  if (tEl.matches("[data-qtext]")) {
    const i = Number(tEl.dataset.qtext);
    S.questions[i].q = tEl.value;
    markDirty();
  } else if (tEl.matches('input[type="text"][data-q][data-o]')) {
    const i = Number(tEl.dataset.q), j = Number(tEl.dataset.o);
    S.questions[i].options[j] = tEl.value;
    markDirty();
  }
});

el.qList.addEventListener("change", (e) => {
  const r = e.target.closest('input[type="radio"]');
  if (!r) return;
  const i = Number(r.dataset.q), j = Number(r.dataset.o);
  S.questions[i].answer = j;
  renderQuestions(); markDirty();
});

el.qList.addEventListener("click", (e) => {
  const delQ = e.target.closest("[data-delq]");
  if (delQ) { removeQuestion(Number(delQ.dataset.delq)); return; }
  const delO = e.target.closest("[data-delopt]");
  if (delO) { const [i, j] = delO.dataset.delopt.split(":").map(Number); removeOption(i, j); return; }
  const mv = e.target.closest("[data-move]");
  if (mv) { const [i, d] = mv.dataset.move.split(":").map(Number); moveQuestion(i, d); return; }
  const addO = e.target.closest("[data-addopt]");
  if (addO) { addOption(Number(addO.dataset.addopt)); return; }
});

$("#qbAddQ").addEventListener("click", addQuestion);
$("#qbQEmptyAdd").addEventListener("click", addQuestion);

/* cover */
el.drop.addEventListener("click", () => el.coverInput.click());
el.drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.coverInput.click(); } });
["dragenter", "dragover"].forEach((ev) => el.drop.addEventListener(ev, (e) => { e.preventDefault(); el.drop.classList.add("is-over"); }));
["dragleave", "drop"].forEach((ev) => el.drop.addEventListener(ev, (e) => { e.preventDefault(); el.drop.classList.remove("is-over"); }));
el.drop.addEventListener("drop", (e) => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) handleCover(f);
});
el.coverInput.addEventListener("change", (e) => { if (e.target.files && e.target.files[0]) handleCover(e.target.files[0]); });
$("#qbCoverChange").addEventListener("click", () => el.coverInput.click());
$("#qbCoverClear").addEventListener("click", () => {
  S.coverImage = null; S.coverName = "";
  el.coverInput.value = "";
  renderCoverRow(); renderPreview(); markDirty(); toast(t("cleared"));
});

/* theme + lang */
$("#qbBtnTheme").addEventListener("click", () => {
  const next = currentTheme() === "light" ? "dark" : "light";
  window.__qbTheme = null;
  try { localStorage.setItem("theme", next); } catch (e) { }
  applyTheme();
});
$("#qbBtnLang").addEventListener("click", () => {
  LANG = LANG === "en" ? "ar" : "en";
  window.__qbLang = null;
  try { localStorage.setItem("lang", LANG); } catch (e) { }
  applyLang();
});

/* dock */
el.publishBtn.addEventListener("click", () => save("published"));
$("#qbBtnTrain").addEventListener("click", async () => {
  if (IS_GUEST) { toast(t("needLogin"), true); return; }
  if (DEMO) { toast(LANG === "en" ? "Preview mode: the practice preview needs a quiz saved on your account" : "وضع المعاينة: المعاينة التدريبية بتحتاج اختبار متسجل على حسابك", true); return; }
  if (!S.quizId) {
    const ok = await save("draft");
    if (!ok) return;
  }
  window.open("preview-community-quiz.html?id=" + encodeURIComponent(S.quizId), "_blank");
});

/* sheet */
$("#qbBtnMine").addEventListener("click", openSheet);
$("#qbSheetClose").addEventListener("click", () => el.sheet.classList.remove("is-on"));
el.sheet.addEventListener("click", (e) => { if (e.target === el.sheet) el.sheet.classList.remove("is-on"); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("#qbDialog").classList.contains("is-on")) { closeDialog(false); return; }
  el.sheet.classList.remove("is-on");
});
el.sheetBody.addEventListener("click", async (e) => {
  const editBtn = e.target.closest("[data-edit]");
  const copyBtn = e.target.closest("[data-copy]");
  const unpubBtn = e.target.closest("[data-unpub]");
  const delBtn = e.target.closest("[data-del]");
  if (copyBtn) { duplicateQuiz(copyBtn.dataset.copy); return; }
  if (unpubBtn) { unpublishQuiz(unpubBtn.dataset.unpub); return; }
  if (delBtn) { deleteQuiz(delBtn.dataset.del); return; }
  if (!editBtn) return;
  const id = editBtn.dataset.edit;
  try {
    const snap = await get(ref(db, "user_quizzes/" + id));
    if (!snap.exists()) { toast(t("gone"), true); openSheet(); return; }
    loadQuizIntoForm(Object.assign({ id }, snap.val()));
  } catch (err) { toast(err.message, true); }
});

/* confirm dialog */
$("#qbDialogYes").addEventListener("click", () => closeDialog(true));
$("#qbDialogNo").addEventListener("click", () => closeDialog(false));
$("#qbDialog").addEventListener("click", (e) => { if (e.target === $("#qbDialog")) closeDialog(false); });

/* device preview */
$$(".qb-device").forEach((b) => b.addEventListener("click", () => {
  $$(".qb-device").forEach((x) => x.classList.remove("is-on"));
  b.classList.add("is-on");
  el.stage.classList.toggle("is-phone", b.dataset.dev === "phone");
}));

/* before leaving with unsaved work */
window.addEventListener("beforeunload", (e) => {
  if (S.dirty) { e.preventDefault(); e.returnValue = ""; }
});

/* ---------- the player behind the page ---------- */
function paintUser(name, level, pic, coins) {
  el.userName.textContent = name;
  el.userLevel.textContent = level;
  if (pic) el.userPic.src = pic;
  el.coins.textContent = coinText(coins);
  el.coins.title = fmt(coins) + (LANG === "en" ? " coins" : " كوين");
}

function initUser() {
  if (DEMO) return;
  if (IS_GUEST) { paintUser(t("guest"), 1, null, 0); return; }
  el.userName.textContent = ME;
  try {
    onValue(ref(db, "users_data/" + ME), (snap) => {
      const d = snap.val() || {};
      const xp = Math.max(0, Math.floor(Number(d.xp) || 0));
      const level = Math.floor(xp / 1000) + 1;
      paintUser(ME, level, d.profilePic || null, Number(d.coins) || 0);
    }, () => { });
  } catch (e) { }
}

/* ---------- demo fixture: only behind ?demo=1, and flagged in the bar ---------- */
function demoFill() {
  S.title = "أسرار أفلام كريستوفر نولان · اختبار العباقرة";
  S.desc = "تحدي سينمائي عميق يستكشف التفاصيل الخفية في أفلام نولان، من الميمنتو لحد أوبنهايمر.";
  S.category = "mystery";
  S.questions = [
    { q: "في أي فيلم اشتغل ليوناردو دي كابريو مع كريستوفر نولان لأول مرة؟", options: ["The Dark Knight", "Inception", "Interstellar", "Dunkirk"], answer: 1 },
    { q: "أي فيلم من أفلام نولان بيحكي أحداثه بترتيب عكسي؟", options: ["Memento", "Insomnia", "Tenet", "Following"], answer: 0 },
    { q: "مين أكتر ملحن اشتغل مع نولان على موسيقى أفلامه؟", options: ["Hans Zimmer", "Ludwig Göransson", "John Williams", "Ramin Djawadi"], answer: 0 }
  ];
  S.titleEn = "The secrets of Christopher Nolan's films";
  el.title.value = S.title;
  el.titleEn.value = S.titleEn;
  el.desc.value = S.desc;
  paintUser("أحمد", 48, null, 14520);
}

/* ---------- boot ---------- */
function boot() {
  el.surface.classList.toggle("is-guest", IS_GUEST);
  el.surface.classList.toggle("is-demo", DEMO);
  applyTheme();
  applyLang();

  if (DEMO_FILL) {
    demoFill();
  } else if (DEMO) {
    paintUser("أحمد", 48, null, 14520);
  } else if (restoreLocal()) {
    el.title.value = S.title;
    el.titleEn.value = S.titleEn;
    el.desc.value = S.desc;
    setTimeout(() => toast(t("restored")), 600);
  }

  updateCounts();
  renderChips();
  renderQuestions();
  renderCoverRow();
  renderPreview();
  renderFacts();
  if (!S.dirty) markSaved();
  initUser();
}

boot();
