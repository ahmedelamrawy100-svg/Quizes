/* ==========================================================================
   messages.js — منطق شاشة الرسائل الخاصة (DM inbox)
   بيقرا ويكتب على نفس فايربيز ريال-تايم-داتابيز اللي الموقع بيستخدمه:
     chats/<a>_<b>        رسائل المحادثة (sender, text, time, type)
     chats_meta/<room>    آخر قراءة / مثبت
     friends/<user>       الأصدقاء
     users_data/<user>    الصورة + XP + كوينز
     presence/<user>      أونلاين / آخر ظهور
     challenges/<user>    تحديات الكويز الواردة
     rooms/<code>         غرفة المباراة
     notifications / user_notifications   تنبيهات النظام
   مفيش مكتبات: fetch مباشر على REST عشان الصفحة تفضل خفيفة.
   ========================================================================== */

import './pt-notify-core.js';
/* the site's one level curve (assets/ui/pt-level.js). This panel used to work a
   level out on its own - Math.floor(Math.sqrt(xp / 100)) + 1 - so it disagreed
   with the profile and the players directory about the same player. */
import { levelInfo } from './pt-level.mjs';

const RTDB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
const ME = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
const GUEST = !ME || ME === 'زائر' || ME === 'unknown';
let LANG = localStorage.getItem('lang') === 'en' ? 'en' : 'ar';

/* ---------- نصوص ---------- */
const I18N = {
  ar: {
    dms: 'الرسائل الخاصة',
    system: 'تنبيهات النظام وتحديات الكويز',
    searchPh: 'ابحث عن لاعب أو تحد...',
    composerPh: 'اكتب رسالة أو ارسل تحديا...',
    online: 'متصل الآن', offline: 'غير متصل', lastSeen: 'آخر ظهور', typing: 'يكتب الآن...',
    noMsgs: 'لسه مفيش رسائل — ابدأ الكلام',
    noConvos: 'لسه مفيش محادثات — ابدأ واحدة جديدة',
    startChat: 'ابدأ محادثة',
    today: 'اليوم', yesterday: 'أمس', now: 'الآن',
    emptyTitle: 'اختار محادثة',
    emptyBody: 'من هنا بتتكلم مع أصحابك، وتبعتلهم تحديات كويز ١ ضد ١.',
    invite: '1v1 Quiz Challenge Invite', target: 'النتيجة المطلوب تجاوزها', points: 'نقطة',
    minutes: 'دقيقة', accept: 'قبول المبارزة', decline: 'رفض',
    stPending: 'في انتظار ردك', stSent: 'مستنية رد الخصم', stAccepted: 'تم القبول — جاري فتح الغرفة',
    stDeclined: 'اترفض', stGone: 'الغرفة اتقفلت',
    call: 'مكالمة صوتية', video: 'مكالمة فيديو', info: 'معلومات', searchIn: 'بحث في المحادثة',
    attach: 'إرفاق', emoji: 'إيموجي', mic: 'تسجيل صوتي', send: 'إرسال', back: 'رجوع',
    theme: 'الوضع', lang: 'EN',
    level: 'المستوى', coins: 'كوينز', xp: 'XP',
    block: 'حظر', unblock: 'إلغاء الحظر', delChat: 'حذف المحادثة', close: 'إغلاق',
    blockedNote: 'الطرف ده محظور — فك الحظر عشان تكمّل',
    guestSend: 'سجّل دخول عشان تبعت رسالة',
    signIn: 'سجّل دخول عشان تشوف رسائلك',
    signInHint: 'المحادثات بتظهر هنا بعد تسجيل الدخول.',
    retry: 'إعادة المحاولة', sending: 'بيتبعت...',
    sentFail: 'الرسالة مبعتتش — اتأكد من النت',
    bigFile: 'الصورة كبيرة أوي — جرّب صورة أصغر',
    micDenied: 'مفيش صلاحية مايك — اسمح للمتصفح بالمايك',
    recNow: 'جاري التسجيل... دوس تاني عشان تبعت',
    noResults: 'مفيش نتائج',
    results: 'نتيجة',
    sysEmpty: 'مفيش تنبيهات جديدة',
    noChallenges: 'مفيش تحديات واردة',
    challenges: 'تحديات الكويز',
    notifs: 'تنبيهات النظام',
    newChallenge: 'تحدي جديد',
    pickQuiz: 'اختار الكويز', pickPlayer: 'اختار الخصم', sendChallenge: 'ابعت التحدي',
    cancel: 'إلغاء', confirm: 'تأكيد',
    delAsk: 'تحذف المحادثة كلها؟ مش هينفع ترجع.',
    deleted: 'تم حذف الرسالة',
    you: 'أنت',
    pollVote: 'دوس تختار',
    contact: 'جهة اتصال',
    openChat: 'مراسلة',
    noPlayer: 'مفيش لاعبين',
    sendChallengeOk: 'التحدي اتبعت',
    sysType: 'نظام',
    guestHint: 'سجّل دخول من الرئيسية عشان تبعت رسائل وتحديات',
    errNet: 'النت وقع — بنحاول تاني',
    notReady: 'المحادثة لسه بتفتح — الرسالة لسه في المربع، دوس إرسال تاني بعد لحظة',
    allRead: 'مقروء',
    unreadOne: 'رسالة جديدة',
    player: 'لاعب'
  },
  en: {
    dms: 'Private messages',
    system: 'System alerts & quiz challenges',
    searchPh: 'Search a player or a challenge...',
    composerPh: 'Write a message or send a challenge...',
    online: 'Online now', offline: 'Offline', lastSeen: 'Last seen', typing: 'typing...',
    noMsgs: 'No messages yet — say hi',
    noConvos: 'No conversations yet — start one',
    startChat: 'Say hi',
    today: 'Today', yesterday: 'Yesterday', now: 'now',
    emptyTitle: 'Pick a conversation',
    emptyBody: 'Talk to your friends here and send them 1v1 quiz challenges.',
    invite: '1v1 Quiz Challenge Invite', target: 'Score to beat', points: 'points',
    minutes: 'min', accept: 'Accept match', decline: 'Decline',
    stPending: 'Waiting for your answer', stSent: 'Waiting for their answer', stAccepted: 'Accepted — opening the room',
    stDeclined: 'Declined', stGone: 'Room closed',
    call: 'Voice call', video: 'Video call', info: 'Info', searchIn: 'Search in chat',
    attach: 'Attach', emoji: 'Emoji', mic: 'Voice note', send: 'Send', back: 'Back',
    theme: 'Theme', lang: 'AR',
    level: 'Level', coins: 'Coins', xp: 'XP',
    block: 'Block', unblock: 'Unblock', delChat: 'Delete chat', close: 'Close',
    blockedNote: 'This player is blocked — unblock to continue',
    guestSend: 'Sign in to send a message',
    signIn: 'Sign in to see your messages',
    signInHint: 'Your conversations appear here once you sign in.',
    retry: 'Retry', sending: 'Sending...',
    sentFail: 'Message failed — check your connection',
    bigFile: 'Image too large — try a smaller one',
    micDenied: 'No microphone permission — allow mic in the browser',
    recNow: 'Recording... tap again to send',
    noResults: 'No results',
    results: 'result(s)',
    sysEmpty: 'No new alerts',
    noChallenges: 'No incoming challenges',
    challenges: 'Quiz challenges',
    notifs: 'System alerts',
    newChallenge: 'New challenge',
    pickQuiz: 'Pick a quiz', pickPlayer: 'Pick an opponent', sendChallenge: 'Send challenge',
    cancel: 'Cancel', confirm: 'Confirm',
    delAsk: 'Delete this whole conversation? It cannot be undone.',
    deleted: 'Message deleted',
    you: 'You',
    pollVote: 'Tap to vote',
    contact: 'Contact',
    openChat: 'Message',
    noPlayer: 'No players',
    sendChallengeOk: 'Challenge sent',
    sysType: 'System',
    guestHint: 'Sign in from the home page to send messages and challenges',
    errNet: 'Connection lost — retrying',
    notReady: 'The chat is still opening — your message is still in the box, press send again in a moment',
    allRead: 'Read',
    unreadOne: 'new message',
    player: 'Player'
  }
};
const T = (k) => (I18N[LANG] && I18N[LANG][k]) || I18N.ar[k] || k;

/* ---------- أدوات ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const num = (n) => Number(n || 0).toLocaleString(LANG === 'ar' ? 'ar-EG' : 'en-US');
const roomOf = (a, b) => [String(a).toLowerCase(), String(b).toLowerCase()].sort().join('_');
const shortNum = (n) => {
  n = Number(n || 0);
  if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
  if (n >= 1e4) return Math.round(n / 1e3) + 'K';
  return String(Math.round(n));
};
const AV_FALLBACK = ['assets/ui/av-01.jpg', 'assets/ui/av-02.jpg', 'assets/ui/av-03.jpg', 'assets/ui/av-04.jpg', 'assets/ui/av-05.jpg', 'assets/ui/av-06.jpg', 'assets/ui/pt-avatar-default.png'];
function meAvatar() {
  if (GUEST) return 'assets/ui/av-04.jpg';
  const d = state.users[ME];
  return (d && (d.profilePic || d.avatar)) || 'assets/ui/av-04.jpg';
}
function fallbackAv(u) {
  let h = 0;
  const s = String(u || 'x');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AV_FALLBACK[h % AV_FALLBACK.length];
}
function avFor(u) {
  const d = state.users[String(u || '').toLowerCase()];
  const p = d && (d.profilePic || d.avatar);
  return p || fallbackAv(u);
}
function nameFor(u) {
  const k = String(u || '').toLowerCase();
  if (!k) return T('player');
  if (k === ME) return T('you');
  const d = state.users[k];
  if (d && LANG === 'en' && d.displayNameEn) return d.displayNameEn;
  return (d && (d.displayName || d.name)) || u;
}
function isOnline(u) {
  const p = state.presence[String(u || '').toLowerCase()];
  return !!(p && p.status === 'online' && now() - (p.last_seen || 0) < 5 * 60 * 1000);
}
function lastSeenTxt(u) {
  const p = state.presence[String(u || '').toLowerCase()];
  if (!p || !p.last_seen) return T('offline');
  return T('lastSeen') + ' ' + relTime(p.last_seen);
}
function relTime(ts) {
  if (!ts) return '';
  const d = now() - ts;
  const m = Math.floor(d / 60000);
  if (m < 1) return T('now');
  /* عربي: الرقم الأول وبعده الوحدة (٢٣ د) زي باقي الموقع — الوحدة قبل الرقم بتتقرا مقلوبة */
  if (m < 60) return LANG === 'ar' ? num(m) + ' د' : m + 'm';
  const h = Math.floor(m / 60);
  if (h < 24 && new Date(ts).toDateString() === new Date().toDateString()) return LANG === 'ar' ? num(h) + ' س' : h + 'h';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (new Date(ts).toDateString() === y.toDateString()) return T('yesterday');
  return new Date(ts).toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
}
function dayLabel(ts) {
  const d = new Date(ts), t = new Date();
  if (d.toDateString() === t.toDateString()) return T('today');
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return T('yesterday');
  return d.toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
function timeTxt(ts) {
  const d = new Date(ts);
  if (LANG === 'ar') return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  // 12-hour clock, narrow no-break space so bidi never turns "4:33 PM" into "PM 4:33"
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '\u202F');
}

/* ---------- REST ---------- */
async function getJSON(path) {
  const qi = path.indexOf('?');
  const url = qi === -1
    ? RTDB + '/' + path + '.json'
    : RTDB + '/' + path.slice(0, qi) + '.json' + path.slice(qi);
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function sendJSON(path, body, method) {
  const r = await fetch(RTDB + '/' + path + '.json', {
    method: method || 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json().catch(() => null);
}
const delJSON = (path) => fetch(RTDB + '/' + path + '.json', { method: 'DELETE' });

/* ---------- حالة ---------- */
const state = {
  tab: 'dms',
  loaded: false,         // first friends pass finished
  loadFailed: false,
  active: null,          // username الطرف التاني
  convos: [],            // [{other,name,pic,online,unread,last}]
  msgs: [],              // رسائل المحادثة المفتوحة
  users: {},
  presence: {},
  challenges: {},        // الواردة ليّا: key -> challenge
  sentCh: {},            // بعتها أنا في الجلسة دي
  notifs: [],
  typing: {},
  blocks: {},
  readState: {},        // room -> timestamp آخر قراءة (نفس العقدة اللي باقي الموقع بيقرا منها)
  find: '',
  q: '',
  allUsers: {},
  threads: {},           // كاش لكل محادثة: room -> {msgs, at, lastKey}
  loadingThread: false,
  pollTimer: null,
  listTimer: null,
  sysTimer: null,
  demoTimer: null,
  recording: null,
  netWarned: false,
  blocked: false
};

/* ---------- تحميل ---------- */
async function loadProfile(u) {
  const k = String(u).toLowerCase();
  if (state.users[k] && state.users[k]._loaded) return state.users[k];
  try {
    const d = await getJSON('users_data/' + k);
    state.users[k] = Object.assign({ _loaded: true }, d || {});
  } catch (e) { state.users[k] = { _loaded: true }; }
  return state.users[k];
}

/* قراءة الأصدقاء: بترجع { ok, list }. ok=false يعني الرد فاضي أو الطلب فشل،
   وساعتها منمسحش قائمة معروضة بالفعل عشان الشاشة متنقلبش فاضية في وش اليوزر. */
async function readFriends() {
  let raw = null;
  try { raw = await getJSON('friends/' + ME); } catch (e) { raw = null; }
  if (!raw || typeof raw !== 'object') return { ok: false, list: [] };
  return { ok: true, list: Object.keys(raw).filter((u) => String(u).toLowerCase() !== ME) };
}

async function loadInboxFast() {
  if (GUEST) return;
  const f = await readFriends();
  if (!f.ok && state.convos.length) { state.loaded = true; return; }
  const list = f.list;
  const keep = {};
  state.convos.forEach((c) => { keep[String(c.other).toLowerCase()] = c; });
  state.convos = list.map((u) => keep[String(u).toLowerCase()] || { other: u, room: roomOf(ME, u), unread: 0, last: null });
  state.loaded = true;
  state.loadFailed = false;
  renderList();
}

/* تحديث آخر رسالة/العدّاد للصفوف المعروضة من غير ما نعيد بناء القائمة */
async function refreshLasts() {
  await Promise.all(state.convos.map(async (c) => {
    if (!c.room) c.room = roomOf(ME, c.other);
    try {
      const arr = await getJSON('chats/' + c.room + '?orderBy=%22%24key%22&limitToLast=1');
      if (!arr) return;
      const k = Object.keys(arr)[0];
      if (c.last && c.last.id === k) return;
      c.last = Object.assign({ id: k }, arr[k]);
      /* الشارة بتزيد بس لو الرسالة الجديدة من الطرف التاني ووقتها بعد علامة القراءة.
         مش بنصفّرها هنا: إعادة الرسم مش معناها إنه قرأ. */
      if (String(c.last.sender || '').toLowerCase() !== ME && (c.last.time || 0) > markerFor(c.room)) {
        c.unread = (c.unread || 0) + 1;
      }
    } catch (e) { }
  }));
  state.convos.sort((a, b) => ((b.last && b.last.time) || 0) - ((a.last && a.last.time) || 0));
}

async function loadInbox(light) {
  if (!light) {
    const f = await readFriends();
    if (!f.ok && state.convos.length) {
      // الرد فاضي أو فشل: نحدّث الرسائل الأخيرة للصفوف المعروضة بدل ما نمسحها
      await refreshLasts();
      state.loaded = true;
      return;
    }
    const list = f.list;
    await Promise.all(list.map(loadProfile));
    state.convos = await Promise.all(list.map(async (u) => {
      const room = roomOf(ME, u);
      let msgs = {};
      try { msgs = (await getJSON('chats/' + room + '?orderBy=%22%24key%22&limitToLast=40')) || {}; } catch (e) { }
      await markerForRoom(room);
      const keys = Object.keys(msgs).sort();
      const last = keys.length ? Object.assign({ id: keys[keys.length - 1] }, msgs[keys[keys.length - 1]]) : null;
      const unread = unreadOf(room, keys.map((k) => msgs[k]));
      return { other: u, room, last, unread };
    }));
  } else {
    await refreshLasts();
  }
  state.loaded = true;
  state.convos.sort((a, b) => ((b.last && b.last.time) || 0) - ((a.last && a.last.time) || 0));
}

async function loadPresence() {
  try { state.presence = (await getJSON('presence')) || {}; } catch (e) { }
}

async function loadChallenges() {
  try { state.challenges = (await getJSON('challenges/' + ME)) || {}; } catch (e) { state.challenges = {}; }
}

async function loadBlocks() {
  try { state.blocks = (await getJSON('wa_blocks/' + ME)) || {}; } catch (e) { state.blocks = {}; }
}

/* ---------- حالة القراءة: مصدر واحد للموقع كله ----------
   العقدة: users_data/<user>/readState/<room> = timestamp (ms).
   مفتاح الغرفة هو نفسه مفتاح chats/<room> (الاسمين بحروف صغيرة مرتبين ومربوطين بـ _)
   عشان أي صفحة تحسبه من غير بحث.
   الرسائل غير المقروءة = رسائل من غير المستخدم وقتها أكبر من الرقم ده.
   مفيش علامة = المحادثة غير مقروءة من أولها (صح ليوزر جديد). */
async function loadReadState() {
  try { state.readState = (await getJSON('users_data/' + ME + '/readState')) || {}; } catch (e) { state.readState = state.readState || {}; }
  if (!state.readState || typeof state.readState !== 'object') state.readState = {};
}

function markerFor(room) {
  const v = Number(state.readState[room]);
  return isFinite(v) && v > 0 ? v : 0;
}

/* بنكتب العلامة للأمام بس: مبنرجعش لورا ومبنمسحش علامة موجودة */
async function writeMarker(room, ts) {
  if (GUEST || !room || !ts) return;
  if (ts <= markerFor(room)) return;
  state.readState[room] = ts;
  try { await sendJSON('users_data/' + ME + '/readState/' + room, ts, 'PUT'); } catch (e) { }
  try { await sendJSON('chats_meta/' + room + '/lastRead/' + ME, ts, 'PUT'); } catch (e) { }
}

/* المحادثات القديمة عندها علامة في chats_meta — بننقلها مرة واحدة للعقدة الجديدة
   بدل ما نخترع علامة جديدة أو نرجّع كل حاجة غير مقروءة. */
async function markerForRoom(room) {
  const have = markerFor(room);
  if (have) return have;
  let legacy = 0;
  try { legacy = Number(await getJSON('chats_meta/' + room + '/lastRead/' + ME)) || 0; } catch (e) { legacy = 0; }
  if (legacy > 0) { state.readState[room] = legacy; writeMarker(room, legacy); return legacy; }
  return 0;
}

function unreadOf(room, msgs) {
  const marker = markerFor(room);
  let n = 0;
  (msgs || []).forEach((m) => {
    if (String((m && m.sender) || '').toLowerCase() === ME) return;
    if ((m.time || 0) > marker) n++;
  });
  return n;
}

async function loadNotifs() {
  const out = [];
  try {
    const a = (await getJSON('notifications/' + ME)) || {};
    Object.keys(a).forEach((k) => out.push(Object.assign({ id: k, src: 'notif' }, a[k])));
  } catch (e) { }
  try {
    const b = (await getJSON('user_notifications/' + ME)) || {};
    Object.keys(b).forEach((k) => { if (!out.some((x) => x.id === k)) out.push(Object.assign({ id: k, src: 'unotif' }, b[k])); });
  } catch (e) { }
  out.sort((x, y) => (y.time || 0) - (x.time || 0));
  state.notifs = out.slice(0, 40);
}

/* ---------- كاش المحادثات ----------
   كل محادثة بتتخزن في الذاكرة بمفتاح الغرفة، فالتنقل بيرسم اللي عندنا فورًا
   والتحديث بيوصل بعدين. التحديث المتزايد بيجيب الجديد بس بدل ما ينزّل الخيط كله. */
async function fetchThread(room, fromKey) {
  const q = fromKey
    ? 'chats/' + room + '?orderBy=%22%24key%22&startAt=%22' + encodeURIComponent(fromKey) + '%22&limitToLast=60'
    : 'chats/' + room + '?orderBy=%22%24key%22&limitToLast=60';
  const arr = await getJSON(q);
  return arr ? Object.keys(arr).map((k) => Object.assign({ id: k }, arr[k])) : [];
}

function threadCache(room) {
  if (!state.threads[room]) state.threads[room] = { msgs: [], at: 0, lastKey: null };
  return state.threads[room];
}

function mergeMsgs(oldList, newList) {
  const seen = {};
  const out = [];
  oldList.concat(newList).forEach((m) => {
    if (!m || !m.id) return;
    if (seen[m.id]) { Object.assign(seen[m.id], m); return; }
    seen[m.id] = m; out.push(m);
  });
  out.sort((a, b) => (a.time || 0) - (b.time || 0));
  return out;
}

async function loadThread(other, opts) {
  const o = opts || {};
  const room = roomOf(ME, other);
  if (GUEST) { state.msgs = []; return 0; }
  const c = threadCache(room);
  try {
    if (o.incremental && c.lastKey) {
      const fresh = await fetchThread(room, c.lastKey);
      const before = c.msgs.length;
      c.msgs = mergeMsgs(c.msgs, fresh);
      c.at = now();
      if (c.msgs.length) c.lastKey = c.msgs[c.msgs.length - 1].id;
      if (state.active === other) state.msgs = c.msgs;
      return c.msgs.length - before;
    }
    const list = await fetchThread(room);
    c.msgs = mergeMsgs(o.keepLocal ? c.msgs : [], list);
    c.at = now();
    c.lastKey = c.msgs.length ? c.msgs[c.msgs.length - 1].id : null;
    if (state.active === other) state.msgs = c.msgs;
    return c.msgs.length;
  } catch (e) {
    // فشل التحديث مش بيمسح محادثة معروضة بالفعل
    if (!c.msgs.length) state.msgs = [];
    return 0;
  }
}

/* ---------- رندر: القائمة ---------- */
function lastPreview(c) {
  const m = c.last;
  if (!m) return T('startChat');
  if (m.deleted) return T('deleted');
  if (m.type === 'image') return LANG === 'ar' ? 'صورة' : 'Photo';
  if (m.type === 'voice') return LANG === 'ar' ? 'رسالة صوتية' : 'Voice note';
  if (m.type === 'challenge') return (LANG === 'ar' ? 'تحدي كويز: ' : 'Quiz challenge: ') + (m.quiz || '');
  if (m.type === 'poll') return (LANG === 'ar' ? 'استطلاع: ' : 'Poll: ') + (m.text || '');
  if (m.type === 'contact') return (LANG === 'ar' ? 'جهة اتصال: ' : 'Contact: ') + (m.text || '');
  return m.text || '';
}

function skeletonRows(n) {
  let out = '';
  for (let i = 0; i < n; i++) {
    out += '<div class="convo convo-sk"><div class="convo-av sk-av"></div>' +
      '<div class="convo-main"><div class="sk-line"></div><div class="sk-line sm"></div></div></div>';
  }
  return out;
}

function renderList() {
  const box = $('#inboxList');
  if (!box) return;
  const q = state.q.trim().toLowerCase();

  if (state.tab === 'system') { renderSystem(box, q); return; }

  let items = state.convos.slice();
  if (q) {
    items = items.filter((c) => (nameFor(c.other) + ' ' + (lastPreview(c))).toLowerCase().includes(q));
    // لاعيبة مش في الأصدقاء — نقدر نبدأ محادثة جديدة
    Object.keys(state.allUsers).forEach((u) => {
      if (u === ME || items.some((c) => String(c.other).toLowerCase() === u)) return;
      if ((nameFor(u) + ' ' + u).toLowerCase().includes(q)) items.push({ other: u, unread: 0 });
    });
  }
  if (!items.length) {
    if (!state.loaded && !q) { box.innerHTML = skeletonRows(3); return; }
    if (GUEST && !q) { box.innerHTML = '<div class="sys-empty">' + esc(T('signIn')) + '</div>'; return; }
    box.innerHTML = '<div class="sys-empty">' + (q ? esc(T('noResults')) : esc(T('noConvos'))) + '</div>';
    return;
  }
  box.innerHTML = items.map((c) => {
    const u = String(c.other);
    const on = isOnline(u);
    const act = state.active === u ? ' is-active' : '';
    return `<div class="convo${act}" data-open="${esc(u)}">
      <div class="convo-av"><img src="${esc(avFor(u))}" alt=""><span class="dot${on ? ' on' : ''}"></span></div>
      <div class="convo-main">
        <div class="convo-name">${esc(nameFor(u))}</div>
        <div class="convo-prev">${c.last && String(c.last.sender).toLowerCase() === ME ? '<span class="who">' + esc(T('you')) + ': </span>' : ''}${esc(lastPreview(c))}</div>
      </div>
      <div class="convo-side">
        <div class="convo-time">${c.last ? esc(relTime(c.last.time)) : ''}</div>
        ${c.unread ? `<div class="convo-badge">${c.unread > 99 ? '99+' : c.unread}</div>` : ''}
      </div>
    </div>`;
  }).join('');
  $$('[data-open]', box).forEach((el) => { el.onclick = () => openChat(el.dataset.open); });
}

/* ---------- رندر: تبويب النظام ---------- */
function challengeFile(ch) {
  if (!ch) return null;
  if (ch.quizFile) return ch.quizFile;
  const k = String(ch.quiz || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return QUIZ_FILES[k] || null;
}

function renderSystem(box, q) {
  const parts = [];
  const chs = Object.keys(state.challenges || {}).map((k) => Object.assign({ key: k }, state.challenges[k]))
    .filter((c) => c.status === 'pending')
    .sort((a, b) => (b.time || 0) - (a.time || 0));
  const sent = Object.keys(state.sentCh).map((k) => Object.assign({ key: k, sent: true }, state.sentCh[k]));

  const match = (s) => !q || String(s || '').toLowerCase().includes(q);

  const chRows = chs.filter((c) => match(c.quiz) || match(c.challenger)).map((c) => `
    <div class="sys-item">
      <div class="sys-ico">${ICO('swords')}</div>
      <div>
        <div class="sys-title">${esc(nameFor(c.challenger))} · ${esc(c.quiz || '')}</div>
        <div class="sys-msg">${esc(LANG === 'ar' ? 'تحداك في كويز ١ ضد ١' : 'challenged you to a 1v1 quiz')}</div>
        <div class="sys-meta">${esc(relTime(c.time))}</div>
        <div class="sys-actions">
          <button class="sys-btn is-gold" data-accept="${esc(c.key)}" data-code="${esc(c.roomCode || '')}">${esc(T('accept'))}</button>
          <button class="sys-btn" data-decline="${esc(c.key)}" data-code="${esc(c.roomCode || '')}">${esc(T('decline'))}</button>
        </div>
      </div>
    </div>`).join('');

  const sentRows = sent.filter((c) => match(c.quiz) || match(c.other)).map((c) => `
    <div class="sys-item">
      <div class="sys-ico is-sys">${ICO('clock')}</div>
      <div>
        <div class="sys-title">${esc(c.quiz || '')} · ${esc(nameFor(c.other))}</div>
        <div class="sys-msg">${esc(T('stSent'))}</div>
        <div class="sys-meta">${esc(relTime(c.time))}</div>
      </div>
    </div>`).join('');

  const notifRows = state.notifs.filter((n) => match(n.title) || match(n.message)).map((n) => `
    <div class="sys-item">
      <div class="sys-ico is-sys">${ICO('bell')}</div>
      <div>
        <div class="sys-title">${esc(n.title || T('sysType'))}</div>
        <div class="sys-msg">${esc(n.message || '')}</div>
        <div class="sys-meta">${esc(relTime(n.time))}</div>
      </div>
    </div>`).join('');

  parts.push(`<div class="sys-head"><span>${esc(T('challenges'))}</span><span class="grow"></span><button class="sys-btn is-gold" id="newChallenge">${esc(T('newChallenge'))}</button></div>${chRows}${sentRows}${chRows || sentRows ? '' : `<div class="sys-empty" style="padding:10px 10px 4px">${esc(T('noChallenges'))}</div>`}`);
  if (notifRows) parts.push(`<div class="sys-head"><span>${esc(T('notifs'))}</span></div>${notifRows}`);

  box.innerHTML = parts.join('');
  const nc = $('#newChallenge');
  if (nc) nc.onclick = openChallengeDialog;
  $$('[data-accept]', box).forEach((b) => { b.onclick = () => acceptChallenge(b.dataset.accept, b.dataset.code); });
  $$('[data-decline]', box).forEach((b) => { b.onclick = () => declineChallenge(b.dataset.decline, b.dataset.code); });
}

/* ---------- رندر: المحادثة ---------- */
function renderThreadHead() {
  const head = $('#threadHead');
  const other = state.active;
  if (!other) { head.innerHTML = ''; return; }
  const on = isOnline(other);
  const typing = Object.keys(state.typing[roomOf(ME, other)] || {}).some((u) => u !== ME && now() - (state.typing[roomOf(ME, other)][u] || 0) < 6000);
  const sub = typing ? `<span class="thread-sub is-typing">${esc(T('typing'))}</span>`
    : on ? `<span class="thread-sub is-online">${esc(T('online'))}</span>`
      : `<span class="thread-sub">${esc(lastSeenTxt(other))}</span>`;
  head.innerHTML = `
    <button class="icon-btn thread-back" id="btnBack" type="button" title="${esc(T('back'))}" aria-label="${esc(T('back'))}">${ICO('back')}</button>
    <div class="thread-av"><img src="${esc(avFor(other))}" alt=""><span class="dot${on ? ' on' : ''}"></span></div>
    <div class="thread-who">
      <div class="thread-name">${esc(nameFor(other))}</div>
      ${sub}
    </div>
    <div class="thread-actions">
      <button class="icon-btn" id="btnInfo" type="button" title="${esc(T('info'))}" aria-label="${esc(T('info'))}">${ICO('info')}</button>
      <button class="icon-btn" id="btnVideo" type="button" title="${esc(T('video'))}" aria-label="${esc(T('video'))}">${ICO('video')}</button>
      <button class="icon-btn" id="btnPhone2" type="button" title="${esc(T('call'))}" aria-label="${esc(T('call'))}">${ICO('phone')}</button>
      <span class="thread-sep"></span>
      <button class="icon-btn${state.find ? ' is-on' : ''}" id="btnFind" type="button" title="${esc(T('searchIn'))}" aria-label="${esc(T('searchIn'))}">${ICO('search')}</button>
    </div>`;
  $('#btnBack').onclick = () => { document.body.classList.remove('show-thread'); };
  $('#btnInfo').onclick = openInfoSheet;
  $('#btnPhone2').onclick = () => startCall('voice');
  $('#btnVideo').onclick = () => startCall('video');
  $('#btnFind').onclick = toggleFind;
}

function pendingChallengeFrom(other) {
  const list = Object.keys(state.challenges || {}).map((k) => Object.assign({ key: k }, state.challenges[k]));
  return list.filter((c) => c.status === 'pending' && String(c.challenger || '').toLowerCase() === String(other).toLowerCase())
    .sort((a, b) => (b.time || 0) - (a.time || 0))[0] || null;
}

function challengeCard(ch, mine) {
  const foe = String(ch.challenger || ch.other || state.active).toLowerCase();
  const me = ME && ME !== 'me' ? ME : 'me';
  const status = ch.status || 'pending';
  const actions = status !== 'pending' ? `<div class="qinvite-state${status === 'declined' ? ' is-dead' : ''}">${esc(status === 'accepted' ? T('stAccepted') : T('stDeclined'))}</div>`
    : mine ? `<div class="qinvite-state is-dead">${esc(T('stSent'))}</div>`
      : `<div class="qinvite-actions">
          <button class="qinvite-decline" data-ch-decline="${esc(ch.key || '')}" data-code="${esc(ch.roomCode || '')}">${esc(T('decline'))}</button>
          <button class="qinvite-accept" data-ch-accept="${esc(ch.key || '')}" data-code="${esc(ch.roomCode || '')}">${ICO('swords')}<span>${esc(T('accept'))}</span></button>
        </div>`;
  return `<div class="qinvite" data-chcard>
    <div class="qinvite-eyebrow"><span>${esc(T('invite'))}</span></div>
    <div class="qinvite-title">${esc((LANG === 'ar' ? 'تحدي ١ ضد ١: ' : '1v1 challenge: ') + (ch.quiz || ''))}</div>
    <div class="qinvite-sub">${esc(T('target'))} ${esc(ch.target || 850)} ${esc(T('points'))}</div>
    <div class="qinvite-vs">
      <img src="${esc(avFor(foe))}" alt="" class="is-foe">
      <b>VS</b>
      <img src="${esc(meAvatar())}" alt="">
    </div>
    <div class="qinvite-meta"><span>${ICO('clock')}${esc(ch.minutes || 10)} ${esc(T('minutes'))}</span></div>
    ${actions}
  </div>`;
}

function msgBody(m, other) {
  if (m.deleted) return `<span class="deleted">${esc(T('deleted'))}</span>`;
  const hl = (s) => {
    const safe = esc(s);
    if (!state.find) return safe;
    const q = state.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(q, 'gi'), (x) => '<mark class="hl">' + x + '</mark>');
  };
  if (m.type === 'image' && m.data) return `<img src="${esc(m.data)}" alt="">`;
  if (m.type === 'voice' && m.data) return `<div class="voice" data-audio="${esc(m.data)}"><button class="va-btn" type="button">${ICO('play')}</button><div class="va-track"><i></i></div><span class="va-time">0:00</span></div>`;
  if (m.type === 'poll') {
    const opts = m.pollOptions || [];
    const votes = m.votes || {};
    const myVote = votes[ME];
    const counts = opts.map((_, i) => Object.keys(votes).filter((u) => Number(votes[u]) === i).length);
    const total = counts.reduce((a, b) => a + b, 0) || 1;
    return `<div class="poll-q">${hl(m.text || '')}</div>` + opts.map((o, i) =>
      `<button class="poll-opt${Number(myVote) === i ? ' mine' : ''}" data-vote="${i}" data-mid="${esc(m.id)}"><span>${hl(o)}</span><span class="pct">${Math.round(counts[i] / total * 100)}%</span></button>`).join('');
  }
  if (m.type === 'contact') {
    const u = String(m.text || '').toLowerCase();
    return `<div class="contact-chip"><img src="${esc(avFor(u))}" alt=""><div><b>${esc(nameFor(u))}</b><small>@${esc(u)} · ${esc(T('contact'))}</small></div></div>`;
  }
  return hl(m.text || '');
}

/* هيكل تحميل بسيط لحد ما أول تحديث يوصل (بدل ما نقول «مفيش رسائل» وهو لسه بيحمّل) */
function renderThreadSkeleton() {
  const body = $('#threadBody');
  if (!body) return;
  body.innerHTML = '<div class="th-sk"><i class="r1"></i><i class="r2"></i><i class="r1"></i></div>';
}

async function retryMessage(id) {
  const other = state.active;
  if (!other || GUEST) return;
  const room = roomOf(ME, other);
  const m = threadCache(room).msgs.find((x) => x.id === id);
  if (!m || !m._payload) return;
  m._failed = false; m._sent = undefined;
  renderThread();
  try {
    const res = await sendJSON('chats/' + room, m._payload, 'POST');
    const key = res && res.name ? res.name : null;
    m._sent = true;
    if (key) { m.id = key; threadCache(room).lastKey = key; }
    renderThread();
    refreshConvoPreview(other, m._payload);
    notifyPeer(other, 'dm', 'رسالة جديدة من ' + ME, '', 'messages.html?to=' + encodeURIComponent(ME));
  } catch (e) { m._failed = true; renderThread(); toast(T('sentFail')); }
}

function renderThread() {
  const body = $('#threadBody');
  if (!body) return;
  const other = state.active;
  if (!other) {
    body.innerHTML = GUEST
      ? `<div class="empty"><img src="assets/ui/chat-empty.jpg" alt=""><h3>${esc(T('signIn'))}</h3><p>${esc(T('signInHint'))}</p></div>`
      : `<div class="empty"><img src="assets/ui/chat-empty.jpg" alt=""><h3>${esc(T('emptyTitle'))}</h3><p>${esc(T('emptyBody'))}</p></div>`;
    return;
  }
  const msgs = state.msgs.filter((m) => !state.find || String(m.text || '').toLowerCase().includes(state.find.toLowerCase()) || m.type === 'challenge');
  if (!msgs.length) {
    if (state.loadingThread && !state.find) { renderThreadSkeleton(); return; }
    body.innerHTML = `<div class="empty"><img src="assets/ui/chat-empty.jpg" alt=""><h3>${esc(T('noMsgs'))}</h3><p>${esc(state.find ? T('noResults') : '')}</p></div>`;
    return;
  }
  let html = '', lastDay = '';
  msgs.forEach((m) => {
    const ts = m.time || 0;
    const dl = dayLabel(ts);
    if (dl !== lastDay) { html += `<div class="day-sep"><span>${esc(dl)}</span></div>`; lastDay = dl; }
    if (m.type === 'challenge') {
      html += `<div class="row in"><img class="mini-av" src="${esc(avFor(m.sender || other))}" alt=""><div class="stack is-card">${challengeCard(m, false)}</div></div>`;
      return;
    }
    const mine = String(m.sender || '').toLowerCase() === ME || String(m.sender || '').toLowerCase() === 'me';
    const cls = (m.type === 'image' ? ' is-image' : m.type === 'voice' ? ' is-voice' : '');
    const who = mine ? meAvatar() : avFor(m.sender || other);
    const stamp = `<span class="t" dir="${LANG === 'ar' ? 'rtl' : 'ltr'}">${esc(timeTxt(ts))}</span>`;
    const stateMark = m._failed
      ? `<button class="bub-state is-failed" type="button" data-retry="${esc(m.id)}" title="${esc(T('retry'))}" aria-label="${esc(T('retry'))}">${ICO('send')}</button>`
      : (m._payload && !m._sent ? `<span class="bub-state is-pending" title="${esc(T('sending'))}">${ICO('clock')}</span>` : '');
    const inner = msgBody(m, other) + (m.type === 'image' || m.type === 'voice' ? '' : stamp) + stateMark;
    html += `<div class="row ${mine ? 'out' : 'in'}">
      <img class="mini-av" src="${esc(who)}" alt="">
      <div class="stack"><div class="bubble${cls}" dir="auto">${inner}</div></div>
    </div>`;
  });

  // كارت التحدي المعلّق من الطرف التاني (لو مش موجود كرسالة)
  const pc = pendingChallengeFrom(other);
  if (pc && !state.find) {
    html += `<div class="row in"><img class="mini-av" src="${esc(avFor(pc.challenger))}" alt=""><div class="stack is-card">${challengeCard(pc, false)}</div></div>`;
  }
  body.innerHTML = html;

  $$('[data-retry]', body).forEach((b) => { b.onclick = () => retryMessage(b.dataset.retry); });
  $$('[data-ch-accept]', body).forEach((b) => { b.onclick = () => acceptChallenge(b.dataset.chAccept, b.dataset.code); });
  $$('[data-ch-decline]', body).forEach((b) => { b.onclick = () => declineChallenge(b.dataset.chDecline, b.dataset.code); });
  $$('[data-vote]', body).forEach((b) => {
    b.onclick = async () => {
      if (GUEST) { toast(T('guestSend')); return; }
      const mid = b.dataset.mid, idx = Number(b.dataset.vote);
      try { await sendJSON('chats/' + roomOf(ME, other) + '/' + mid + '/votes/' + ME, idx); await loadThread(other); renderThread(); } catch (e) { toast(T('sentFail')); }
    };
  });
  body.scrollTop = body.scrollHeight;
  bindVoices(body);
  markReadAtBottom();
}

/* مشغل صوتي خفيف بدل مشغل المتصفح */
function bindVoices(root) {
  $$('[data-audio]', root).forEach((el) => {
    const btn = el.querySelector('.va-btn');
    const bar = el.querySelector('.va-track i');
    const lab = el.querySelector('.va-time');
    const fmt = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const au = new Audio(el.dataset.audio);
    au.preload = 'metadata';
    au.onloadedmetadata = () => {
      if (!au.duration || !isFinite(au.duration)) return;
      lab.textContent = fmt(au.duration);
      el.classList.add('is-ready');
    };
    au.ontimeupdate = () => {
      const d = au.duration;
      if (d && isFinite(d)) {
        bar.style.width = (au.currentTime / d * 100) + '%';
        lab.textContent = fmt(au.currentTime) + ' / ' + fmt(d);
      } else {
        // تسجيلات المتصفح بتحفظ من غير مدة، فبنعرض الوقت المنقضي
        lab.textContent = fmt(au.currentTime);
      }
    };
    au.onended = () => { btn.classList.remove('is-playing'); bar.style.width = '0%'; lab.textContent = fmt(au.duration); btn.innerHTML = ICO('play'); };
    btn.onclick = () => {
      if (au.paused) {
        au.play().catch(() => { });
        btn.classList.add('is-playing');
        btn.innerHTML = ICO('pause');
      } else {
        au.pause();
        btn.classList.remove('is-playing');
        btn.innerHTML = ICO('play');
      }
    };
  });
}

/* ---------- فتح محادثة ---------- */
async function openChat(u) {
  if (!u) return;
  const other = String(u);
  const room = roomOf(ME, other);
  state.active = other;
  state.find = '';
  document.body.classList.add('show-thread');

  // 1) ارسم اللي عندنا فورًا: القائمة والهيدر والمحادثة المخزّنة (لو موجودة)
  const c = state.threads[room];
  state.msgs = c ? c.msgs : [];
  const row = state.convos.find((x) => String(x.other) === other);
  renderThreadHead();
  renderList();
  state.loadingThread = !(c && c.msgs.length);
  if (c && c.msgs.length) renderThread(); else renderThreadSkeleton();
  const box = $('#composerInput');
  if (box) box.focus();

  // 2) الشبكة بعد كده: البروفايل لو مش عندنا، والتحديث المتزايد للخيط
  if (!GUEST) {
    if (!state.users[other.toLowerCase()]) {
      loadProfile(other).then(() => { if (state.active === other) { renderThreadHead(); renderList(); } }).catch(() => { });
    }
  }
  await loadThread(other, { incremental: !!(c && c.lastKey), keepLocal: true });
  state.loadingThread = false;
  if (state.active === other) { renderThread(); renderThreadHead(); markReadAtBottom(); markDmRead(other); }
}

/* بنعلّم مقروء بس لما المحادثة تكون مفتوحة وآخر رسالة ظاهرة على الشاشة،
   ومبنعلّمش حاجة المستخدم مشافش. */
function markReadAtBottom() {
  if (GUEST || !state.active) return;
  const body = $('#threadBody');
  if (!body) return;
  const atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 48;
  if (!atBottom) return;
  const msgs = state.msgs || [];
  if (!msgs.length) return;
  const newest = msgs.reduce((m, x) => Math.max(m, x.time || 0), 0);
  if (!newest) return;
  const room = roomOf(ME, state.active);
  if (newest <= markerFor(room)) return;
  writeMarker(room, newest).then(() => {
    const row = state.convos.find((x) => x.room === room);
    if (row) { row.unread = 0; renderList(); }
  });
}

/* ---------- إشعار الطرف التاني ----------
   كل رسالة بتوصل لصاحبها كسجل إشعار حقيقي (user_notifications) فيه مين بعتها،
   وامتى، وفين يفتحها. الزائر مابيكتبش ومابيستقبلش. */
function previewOf(payload) {
  if (!payload) return '';
  if (payload.type === 'image') return 'صورة';
  if (payload.type === 'voice') return 'رسالة صوتية';
  if (payload.type === 'poll') return 'استفتاء: ' + String(payload.text || '').slice(0, 90);
  if (payload.type === 'contact') return 'جهة اتصال: ' + String(payload.text || '').slice(0, 60);
  return String(payload.text || '').slice(0, 120);
}
function notifyPeer(other, kind, title, body, link) {
  if (!window.PTNotify || GUEST || !other) return;
  window.PTNotify.send({ to: other, kind: kind, title: title, body: body, actor: ME, link: link }).then(function (res) {
    if (res && res.ok) { document.dispatchEvent(new CustomEvent('pt:notify')); }
  });
}

/* فتح المحادثة معناه إن رسايلها اتقريت: نسجّل إشعارات الرسايل من نفس الشخص مقروءة */
function markDmRead(other) {
  if (!window.PTNotify || GUEST || !other) return;
  window.PTNotify.list(ME).then(function (rows) {
    var mine = rows.filter(function (n) {
      return !n.read && n.kind === 'dm' && String(n.actor || '').toLowerCase() === String(other).toLowerCase();
    });
    mine.forEach(function (n) { window.PTNotify.markRead(n.id, ME); });
  }).catch(function () { });
}

/* ---------- إرسال ---------- */
async function sendMessage(payload) {
  const other = state.active;
  if (!other) { toast(T('notReady')); return false; }
  if (GUEST) { toast(T('guestSend')); return false; }
  const room = roomOf(ME, other);
  const body = Object.assign({ sender: ME, time: now() }, payload);
  const local = Object.assign({ id: 'local-' + now() + '-' + Math.random().toString(36).slice(2, 6), _payload: body }, body);
  const c = threadCache(room);
  c.msgs.push(local);
  if (state.active === other) state.msgs = c.msgs;
  renderThread();
  try {
    const res = await sendJSON('chats/' + room, body, 'POST');
    const key = res && res.name ? res.name : null;
    local._sent = true;
    if (key) { local.id = key; c.lastKey = key; }
    renderThread();
    refreshConvoPreview(other, body);
    notifyPeer(other, 'dm', 'رسالة جديدة من ' + ME, '', 'messages.html?to=' + encodeURIComponent(ME));
    return true;
  } catch (e) {
    local._failed = true;
    renderThread();
    toast(T('sentFail'));
    return false;
  }
}
function refreshConvoPreview(other, body) {
  const c = state.convos.find((x) => String(x.other) === String(other));
  if (c) { c.last = Object.assign({ time: now() }, body); renderList(); }
}

/* ---------- تحديات ---------- */
async function acceptChallenge(key, code) {
  if (GUEST) { toast(T('guestSend')); return; }
  if (!key) return;
  try {
    if (code) {
      const room = await getJSON('rooms/' + code);
      if (!room) {
        await delJSON('challenges/' + ME + '/' + key);
        toast(T('stGone'));
        await loadChallenges(); renderThread(); renderList();
        return;
      }
      await sendJSON('rooms/' + code + '/status', 'playing');
      await sendJSON('rooms/' + code + '/player2_name', ME);
    }
    await delJSON('challenges/' + ME + '/' + key);
    const ch = state.challenges[key] || {};
    const file = challengeFile(ch);
    if (ch.challenger) { notifyPeer(ch.challenger, 'challenge', ME + ' قبل تحدي الكويز', ch.quiz || '', 'messages.html?to=' + encodeURIComponent(ME)); }
    delete state.challenges[key];
    renderThread(); renderList();
    if (file) { location.href = file + '.html?room=' + encodeURIComponent(code || '') + '&role=player2'; }
  } catch (e) { toast(T('sentFail')); }
}
async function declineChallenge(key, code) {
  if (GUEST) { toast(T('guestSend')); return; }
  try {
    const ch = state.challenges[key] || {};
    if (key) await delJSON('challenges/' + ME + '/' + key);
    if (code) await delJSON('rooms/' + code);
    if (ch.challenger) { notifyPeer(ch.challenger, 'challenge', ME + ' رفض تحدي الكويز', ch.quiz || '', 'messages.html?to=' + encodeURIComponent(ME)); }
    delete state.challenges[key];
    renderThread(); renderList();
  } catch (e) { toast(T('sentFail')); }
}

/* ---------- مكالمات (بتتحمّل عند الطلب) ---------- */
async function startCall(kind) {
  if (GUEST) { toast(T('guestSend')); return; }
  if (!state.active) return;
  try {
    await import('../../features/wa-calls.js');
    if (window.WACalls && window.WACalls.start) window.WACalls.start(state.active);
    else toast(T('errNet'));
  } catch (e) { toast(T('errNet')); }
}

/* ---------- ورقة المعلومات ---------- */
function openInfoSheet() {
  const u = state.active;
  if (!u) return;
  const d = state.users[String(u).toLowerCase()] || {};
  const xp = Number(d.xp || 0);
  const lvl = levelInfo(xp).level;   /* the profile's own curve, never a local formula */
  const blocked = !!state.blocks[String(u).toLowerCase()];
  $('#sheetBody').innerHTML = `
    <button class="icon-btn sheet-close" id="sheetClose">${ICO('close')}</button>
    <img class="sheet-av" src="${esc(avFor(u))}" alt="">
    <div class="sheet-name">${esc(nameFor(u))}</div>
    <div class="sheet-user" dir="ltr">@${esc(u)}</div>
    <div class="sheet-stats">
      <div class="sheet-stat"><b>${esc(String(lvl))}</b><small>${esc(T('level'))}</small></div>
      <div class="sheet-stat"><b>${esc(shortNum(xp))}</b><small>${esc(T('xp'))}</small></div>
      <div class="sheet-stat"><b>${esc(shortNum(d.coins))}</b><small>${esc(T('coins'))}</small></div>
    </div>
    <div class="sheet-rows">
      <button class="sheet-row" id="shCall">${ICO('phone')}<span>${esc(T('call'))}</span></button>
      <button class="sheet-row" id="shVideo">${ICO('video')}<span>${esc(T('video'))}</span></button>
      <button class="sheet-row" id="shBlock">${ICO('ban')}<span>${esc(blocked ? T('unblock') : T('block'))}</span></button>
      <button class="sheet-row is-danger" id="shDel">${ICO('trash')}<span>${esc(T('delChat'))}</span></button>
    </div>`;
  $('#sheet').classList.add('is-open');
  $('#sheetClose').onclick = () => $('#sheet').classList.remove('is-open');
  $('#shCall').onclick = () => startCall('voice');
  $('#shVideo').onclick = () => startCall('video');
  $('#shBlock').onclick = async () => {
    if (GUEST) { toast(T('guestSend')); return; }
    const k = String(u).toLowerCase();
    try {
      if (blocked) await delJSON('wa_blocks/' + ME + '/' + k);
      else await sendJSON('wa_blocks/' + ME + '/' + k, true);
      state.blocks[k] = !blocked;
      state.blocked = !blocked;
      openInfoSheet();
      renderComposerState();
    } catch (e) { toast(T('sentFail')); }
  };
  $('#shDel').onclick = async () => {
    if (GUEST) { toast(T('guestSend')); return; }
    const ok = await confirmDialog(T('delAsk'));
    if (!ok) return;
    try {
      await delJSON('chats/' + roomOf(ME, u));
      state.msgs = [];
      $('#sheet').classList.remove('is-open');
      renderThread();
      const c = state.convos.find((x) => String(x.other) === String(u));
      if (c) { c.last = null; renderList(); }
    } catch (e) { toast(T('sentFail')); }
  };
}

/* ---------- مربع حوار ---------- */
function dialog(html) {
  const wrap = $('#dlg');
  $('#dlgBody').innerHTML = html;
  wrap.classList.add('is-open');
  return wrap;
}
function closeDialog() { $('#dlg').classList.remove('is-open'); }
function confirmDialog(text) {
  return new Promise((res) => {
    dialog(`<div class="dlg-title">${esc(text)}</div>
      <div class="dlg-actions"><button class="sys-btn" id="dlgNo">${esc(T('cancel'))}</button>
      <button class="sys-btn is-gold" id="dlgYes">${esc(T('confirm'))}</button></div>`);
    $('#dlgNo').onclick = () => { closeDialog(); res(false); };
    $('#dlgYes').onclick = () => { closeDialog(); res(true); };
  });
}
function openChallengeDialog() {
  const friends = state.convos.map((c) => String(c.other));
  const opts = Object.keys(QUIZ_FILES).map((k) => `<option value="${esc(k)}">${esc(QUIZ_FILES[k])}</option>`).join('');
  const ppl = friends.length ? friends.map((u) => `<option value="${esc(u)}">${esc(nameFor(u))}</option>`).join('') : `<option value="">${esc(T('noPlayer'))}</option>`;
  dialog(`<div class="dlg-title">${esc(T('newChallenge'))}</div>
    <label class="dlg-lab">${esc(T('pickQuiz'))}</label>
    <select class="dlg-sel" id="chQuiz">${opts}</select>
    <label class="dlg-lab">${esc(T('pickPlayer'))}</label>
    <select class="dlg-sel" id="chWho">${ppl}</select>
    <div class="dlg-actions"><button class="sys-btn" id="dlgNo">${esc(T('cancel'))}</button>
    <button class="sys-btn is-gold" id="dlgSend">${esc(T('sendChallenge'))}</button></div>`);
  $('#dlgNo').onclick = closeDialog;
  $('#dlgSend').onclick = async () => {
    const quizKey = $('#chQuiz').value;
    const who = $('#chWho').value;
    if (!who) { toast(T('noPlayer')); return; }
    closeDialog();
    await sendChallenge(who, quizKey);
  };
}

async function sendChallenge(other, quizKey) {
  const quiz = QUIZ_FILES[quizKey] || quizKey;
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  if (GUEST) { toast(T('guestSend')); return; }
  try {
    await sendJSON('rooms/' + code, {
      player1_score: null, player2_score: null, status: 'waiting',
      quizType: quizKey, created_at: now(), player1_name: ME
    });
    const res = await sendJSON('challenges/' + String(other).toLowerCase(), {
      challenger: ME, quiz: quiz, quizFile: quizKey, communityId: null,
      roomCode: code, status: 'pending', time: now(), target: 850, minutes: 10
    }, 'POST');
    const key = (res && res.name) || code;
    state.sentCh[key] = { other, quiz, time: now() };
    notifyPeer(other, 'challenge', ME + ' بعتلك تحدي كويز', quiz, 'messages.html?to=' + encodeURIComponent(ME));
    toast(T('sendChallengeOk'));
    if (state.tab === 'system') renderList();
  } catch (e) { toast(T('sentFail')); }
}

/* ---------- بحث داخل المحادثة ---------- */
function toggleFind() {
  if (state.find) { state.find = ''; renderThread(); renderThreadHead(); return; }
  const q = prompt(T('searchIn'));
  state.find = (q || '').trim();
  renderThread(); renderThreadHead();
}

/* ---------- مربع الكتابة ---------- */
function syncSendBtn() {
  const ta = $('#composerInput'), b = $('#btnSend');
  if (!ta || !b) return;
  b.classList.toggle('is-ready', !!ta.value.trim());
}

function renderComposerState() {
  const blocked = state.active && state.blocks[String(state.active).toLowerCase()];
  const ta = $('#composerInput');
  if (!ta) return;
  ta.disabled = !!blocked;
  ta.placeholder = blocked ? T('blockedNote') : (GUEST ? T('guestHint') : T('composerPh'));
  $('#btnSend').disabled = !!blocked;
}

/* ---------- توست ---------- */
let toastT = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('is-on'), 2600);
}

/* ---------- ثيم / لغة ---------- */
/* جسر الثيم: بيقرا ويكتب نفس المفاتيح اللي باقي الصفحات بتستخدمها
   ('theme' + 'pt-theme') عشان اختيار المستخدم يفضل معاه في كل صفحة. */
function savedTheme() {
  let v = null;
  try { v = localStorage.getItem('theme') || localStorage.getItem('pt-theme'); } catch (e) { }
  return v === 'light' ? 'light' : 'dark';
}
function saveTheme(th) {
  try { localStorage.setItem('pt-theme', th); localStorage.setItem('theme', th); } catch (e) { }
}
function applyTheme() {
  const th = savedTheme();
  document.documentElement.setAttribute('data-theme', th);
  document.body.setAttribute('data-theme', th);
  const b = $('#btnTheme');
  if (b) {
    b.innerHTML = th === 'light' ? ICO('moon') : ICO('sun');
    b.setAttribute('aria-pressed', th === 'light' ? 'true' : 'false');
  }
}
function applyLang() {
  document.documentElement.lang = LANG;
  document.title = LANG === 'ar' ? 'الرسائل الخاصة — Boss Rush' : 'Private messages — Boss Rush';
  document.documentElement.dir = LANG === 'en' ? 'ltr' : 'rtl';
  $$('[data-i18n]').forEach((el) => { el.textContent = T(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach((el) => { el.placeholder = T(el.dataset.i18nPh); });
  $$('[data-i18n-title]').forEach((el) => { el.title = T(el.dataset.i18nTitle); });
  const b = $('#btnLang');
  if (b) b.textContent = T('lang');
}

/* ---------- الاستطلاع ---------- */
function startPolling() {
  clearInterval(state.pollTimer); clearInterval(state.listTimer); clearInterval(state.sysTimer);
  if (GUEST) return;
  state.pollTimer = setInterval(async () => {
    if (!state.active || document.hidden) return;
    const other = state.active;
    let added = 0;
    try { added = await loadThread(other, { incremental: true, keepLocal: true }); } catch (e) { }
    let typingChanged = false;
    try {
      const t = (await getJSON('typing/' + roomOf(ME, other))) || {};
      typingChanged = JSON.stringify(t) !== JSON.stringify(state.typing);
      state.typing = t;
    } catch (e) { }
    if (state.active === other && (added || typingChanged)) { renderThread(); renderThreadHead(); }
  }, 6000);

  state.listTimer = setInterval(async () => {
    if (document.hidden) return;
    await loadPresence();
    try {
      if (state.convos.length) await loadInbox(true);
      else { await loadInboxFast(); await loadInbox(); }  // قائمة فاضية: نحاول نبنيها تاني بدل ما تفضل فاضية
    } catch (e) { }
    try { await loadChallenges(); } catch (e) { }
    renderList();
    if (state.active) { renderThreadHead(); }
  }, 25000);

  state.sysTimer = setInterval(async () => {
    if (document.hidden || state.tab !== 'system') return;
    await loadNotifs(); renderList();
  }, 45000);
}

/* ---------- التهيئة ---------- */
async function boot() {
  // ?theme=light / ?lang=en — لينكات مشاركة بتفتح بالشكل المطلوب
  const qp = new URLSearchParams(location.search);
  if (qp.get('theme') === 'light' || qp.get('theme') === 'dark') saveTheme(qp.get('theme'));
  if (qp.get('lang') === 'en' || qp.get('lang') === 'ar') { LANG = qp.get('lang'); localStorage.setItem('lang', LANG); }
  /* ?tab=system — إشعار التحدي بيفتح على تاب التحديات على طول */
  if (qp.get('tab') === 'system') state.tab = 'system';
  applyTheme();
  applyLang();

  // أدوات الشريط
  $('#btnTheme').onclick = () => {
    saveTheme(savedTheme() === 'light' ? 'dark' : 'light');
    applyTheme();
  };
  $('#btnLang').onclick = () => {
    LANG = LANG === 'en' ? 'ar' : 'en';
    localStorage.setItem('lang', LANG);
    applyLang(); renderList(); renderThreadHead(); renderThread(); renderComposerState();
    /* the notification drawer listens for this; without it it stayed in the old language */
    document.dispatchEvent(new CustomEvent('pt:lang'));
  };

  // تبويبات
  $$('.inbox-tab').forEach((b) => {
    b.onclick = () => {
      state.tab = b.dataset.tab;
      $$('.inbox-tab').forEach((x) => x.classList.toggle('is-active', x === b));
      renderList();
    };
  });
  /* اللينك ممكن يفتح على تاب مش الأول، فالتحديد بيتبع state.tab */
  $$('.inbox-tab').forEach((x) => x.classList.toggle('is-active', x.dataset.tab === state.tab));

  // بحث
  const s = $('#searchInput');
  s.oninput = () => { state.q = s.value; renderList(); };

  // الكتابة
  const ta = $('#composerInput');
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(96, ta.scrollHeight) + 'px'; };
  ta.addEventListener('input', () => {
    grow();
    syncSendBtn();
    if (GUEST || !state.active) return;
    const room = roomOf(ME, state.active);
    sendJSON('typing/' + room + '/' + ME, now()).catch(() => { });
    clearTimeout(ta._t);
    ta._t = setTimeout(() => delJSON('typing/' + room + '/' + ME).catch(() => { }), 2500);
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); }
  });
  $('#btnSend').onclick = doSend;
  $('#btnAttach').onclick = () => $('#fileInput').click();
  $('#fileInput').onchange = onFile;
  $('#btnMic').onclick = toggleRecord;
  $('#btnEmoji').onclick = (e) => { e.stopPropagation(); $('#emojiPop').classList.toggle('is-open'); };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#emojiPop') && !e.target.closest('#btnEmoji')) $('#emojiPop').classList.remove('is-open');
  });
  $('#dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') closeDialog(); });

  // وصل لآخر المحادثة بالسكرول = قرأها
  const tb = $('#threadBody');
  if (tb) tb.addEventListener('scroll', () => {
    clearTimeout(tb._mt);
    tb._mt = setTimeout(markReadAtBottom, 400);
  }, { passive: true });

  // إيموجي
  const EMO = ['😀', '😄', '😁', '😅', '😂', '🙂', '😉', '😍', '😎', '🤔', '😴', '😭', '😡', '🥳', '😱', '🤝', '👍', '👎', '👏', '🔥', '💀', '🎯', '🏆', '💎', '⚡', '❤️', '💜', '🎉'];
  $('#emojiPop').innerHTML = EMO.map((c) => `<button type="button" data-emo="${esc(c)}">${c}</button>`).join('');
  $$('[data-emo]').forEach((b) => {
    b.onclick = () => { ta.value += b.dataset.emo; ta.focus(); grow(); };
  });

  // بيانات
  if (GUEST) {
    // مش مسجل دخول: مفيش بيانات وهمية ولا أسماء ملفّقة — بنقولها بصراحة
    state.loaded = true;
    renderList();
    renderThread();
    renderComposerState();
    return;
  }

  renderList();
  try { await loadInboxFast(); } catch (e) { }
  await Promise.all([loadPresence(), loadChallenges(), loadBlocks(), loadReadState()]);
  await loadProfile(ME);
  try { state.allUsers = (await getJSON('usernames')) || {}; } catch (e) { }
  try { await loadInbox(); } catch (e) { state.loadFailed = true; toast(T('errNet')); }
  if (!state.convos.length) {
    // first load came back empty or failed: retry instead of leaving "no messages" on screen
    setTimeout(async () => {
      try { await loadInboxFast(); await loadInbox(); } catch (e) { }
      renderList();
    }, 1500);
  }
  try { await loadNotifs(); } catch (e) { }
  renderList();
  renderThread();
  renderComposerState();

  const to = new URLSearchParams(location.search).get('to');
  if (to) { await openChat(to); }
  else if (state.convos.length && window.innerWidth > 900) { await openChat(state.convos[0].other); }
  startPolling();
}

/* ---------- إرسال / مرفقات / صوت ---------- */
async function doSend() {
  const ta = $('#composerInput');
  const text = ta.value.trim();
  if (!text) return;
  if (GUEST) { toast(T('guestSend')); return; }
  /* اول تحميل او لينك ?to=: المحادثة بتفتح بعد كام طلب شبكة، فالارسال اللي
     بييجي في النص كان بيرجع صامت والرسالة تضيع. بنستنى المحادثة تفتح (٦ ثواني سقف). */
  if (!state.active) {
    for (let i = 0; i < 40 && !state.active; i++) await new Promise((r) => setTimeout(r, 150));
    if (!state.active) { toast(T('notReady')); return; }
  }
  ta.value = '';
  ta.style.height = 'auto';
  syncSendBtn();
  sendMessage({ text });
}

/* الصور بتتصغّر قبل الإرسال: الفايربيز بيخزّن الصورة جوه الرسالة نفسها،
   فصورة موبايل ٣ ميجا بتبقى حمولة تقيلة على الشبكة الضعيفة. */
function compressImage(file, maxSide, targetBytes) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.82;
        let out = cv.toDataURL('image/jpeg', q);
        while (out.length * 0.75 > targetBytes && q > 0.45) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url);
        resolve(out);
      } catch (e) { URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

async function onFile(e) {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type || '')) { toast(T('bigFile')); return; }
  const data = await compressImage(f, 1400, 140 * 1024);
  if (!data) { toast(T('sentFail')); return; }
  if (data.length * 0.75 > 700 * 1024) { toast(T('bigFile')); return; }
  sendMessage({ type: 'image', data, text: '' });
}

async function toggleRecord() {
  const btn = $('#btnMic');
  if (state.recording) {
    state.recording.stop();
    return;
  }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast(T('micDenied')); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { toast(T('micDenied')); return; }
  const rec = new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    state.recording = null;
    btn.classList.remove('is-rec');
    if (!chunks.length) return;
    const blob = new Blob(chunks, { type: 'audio/webm' });
    if (blob.size > 900 * 1024) { toast(T('bigFile')); return; }
    const fr = new FileReader();
    fr.onload = () => sendMessage({ type: 'voice', data: String(fr.result), text: '' });
    fr.readAsDataURL(blob);
  };
  rec.start();
  state.recording = rec;
  btn.classList.add('is-rec');
  toast(T('recNow'));
  setTimeout(() => { if (state.recording === rec) rec.stop(); }, 60000);
}

/* ---------- خريطة الكويزات (نفس مفاتيح notifications.js) ---------- */
const QUIZ_FILES = {
  ahmedwaahmed: 'Ahmed Wa Ahmed Quiz', akhyfok: 'Akhy Fok El Shagara Quiz', annabelle: 'Annabelle Quiz',
  avatar: 'Avatar Quiz', avengers: 'Avengers Quiz', bahebak: 'Bahebak Quiz', barshama: 'Barshama Quiz',
  beitelruby: 'Beit El Ruby Quiz', birdsofprey: 'Birds of Prey Quiz', conjuring: 'Conjuring Quiz',
  elaref: 'El Aref Quiz', eleskandarany: 'El Eskandarany Quiz', elharifa: 'El Harifa Quiz',
  elmamar: 'El Mamar Quiz', elmashroax: 'El Mashroa X Quiz', elserb: 'El Serb Quiz', elshater: 'El Shater Quiz',
  fall: 'Fall Quiz', fasel: 'Fasel Quiz', fnaf: 'FNAF Quiz', foolelseen: 'Fol El Seen Quiz',
  knivesout: 'Knives Out Quiz', mazerunner: 'Maze Runner Quiz', meratywzegty: 'Meraty W Zegty Quiz',
  meratyx: 'Meraty X Quiz', misterx: 'Mister X Quiz', nadielregal: 'Nadi El Regal Quiz', rambo: 'Rambo Quiz',
  restart: 'Restart Quiz', rockyelghalaba: 'Rocky El Ghalaba Quiz', scream: 'Scream Quiz', shako: 'Shako Quiz',
  shalaby: 'Shalaby Quiz', sikosiko: 'Siko Siko Quiz', spiderman: 'Spider-Man Quiz', squidgame: 'Squid Game Quiz',
  tag: 'Tag Quiz', blueelephant: 'The Blue Elephant Quiz', thenun: 'The Nun Quiz', traintobusan: 'Train to Busan Quiz',
  venom: 'Venom Quiz', wednesday: 'Wednesday Quiz', weshxwesh: 'Wesh X Wesh Quiz'
};

document.addEventListener('DOMContentLoaded', boot);
