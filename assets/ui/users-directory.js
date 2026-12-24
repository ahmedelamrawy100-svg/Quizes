/* ==========================================================================
   Boss Rush — players / friends directory (users.html)
   Page-local logic. Reads usernames / users_data / presence / friends /
   friend_requests / verified_users / teams + clans, and writes exactly one
   thing: a single friend request (or the accept of one that came in).
   ========================================================================== */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, get, set, update, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { planFriendAction, resolveFriendAction, friendButtonState } from './users-directory.friend.js';
import { levelInfo } from './pt-level.mjs';
import './pt-notify-core.js';

const FB = {
  apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
  authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
  databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
  projectId: "quiz-hub-app-f4cd0",
  storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
  messagingSenderId: "282772179392",
  appId: "1:282772179392:web:64646d757592b29ff3a025"
};
const app = getApps().length ? getApp() : initializeApp(FB);
const db = getDatabase(app);

const rawMe = (localStorage.getItem('loggedInUser') || '').trim();
if (!rawMe) window.location.replace('index.html');
const me = rawMe.toLowerCase();

/* ---------------------------------------------------------------- i18n --- */
const T = {
  ar: {
    brandSub: 'دليل اللاعبين وأصدقائك الافتراضي',
    navPlayers: 'دليل اللاعبين', navFriends: 'الأصدقاء والمجموعات', navTop: 'المتصدرون',
    navDuel: 'تحديات 1 ضد 1', navClans: 'التحالفات والخلافات', navBadges: 'متجر الشارات', navSettings: 'الإعدادات',
    search: 'ابحث عن لاعب باسم مستخدم، أو تحدّاه...',
    tabAll: 'جميع اللاعبين', tabOnline: 'متصلون الآن', tabTop: 'أقوى المتحدين',
    tabClans: 'قادة التحالفات', tabFriends: 'الأصدقاء',
    country: 'البلد:', countryAll: 'كل البلاد', countryNone: 'غير محدد',
    sort: 'التصنيف:', sortXp: 'الأعلى نقاطاً', sortAcc: 'الأعلى دقة', sortMatches: 'الأكثر لعباً',
    sortRecent: 'الأحدث انضماماً', sortName: 'أبجدي',
    rank: 'الترتيب:', level: 'مستوى', winRate: 'نسبة الفوز', accuracy: 'دقة الإجابة',
    matches: 'الاختبارات', coins: 'كوينز', coinPill: 'عملة', ratingPill: 'نقطة تصنيف',
    playersCount: 'دليل اللاعبين:', onlineNow: 'لاعب متصل الآن',
    challenge: 'تحدي 1 ضد 1', addFriend: 'أضف صديقاً', pending: 'الطلب متبعت', accept: 'اقبل الصداقة',
    message: 'رسالة', friend: 'صديق', owner: 'الأونر', you: 'أنت',
    team: 'التيم:', joined: 'عضو من', lastSeen: 'آخر ظهور',
    pin: 'ثبّت اللاعب في أول القائمة', unpin: 'شيل التثبيت',
    loading: 'بيتم تحميل اللاعبين...',
    emptyAll: 'مفيش لاعبين غيرك لسه.', emptyAllSub: 'أول ما حد يسجل في الموقع هيظهر هنا على طول.',
    emptySearch: 'مفيش لاعب بالاسم ده.', emptySearchSub: 'جرّب جزء من الاسم أو امسح البحث.',
    emptyOnline: 'مفيش حد متصل دلوقتي.', emptyOnlineSub: 'اللاعبين بيظهروا هنا أول ما يفتحوا الموقع.',
    emptyTop: 'لسه محدش خلّص اختبار.', emptyTopSub: 'أقوى المتحدين بيترتبوا حسب دقة إجاباتهم.',
    emptyClans: 'مفيش تحالفات متسجلة لسه.', emptyClansSub: 'التحالفات بتظهر هنا أول ما يتكوّن فريق.',
    emptyFriends: 'مفيش أصدقاء لسه.', emptyFriendsSub: 'ابعت طلب صداقة من كارت أي لاعب.',
    showAll: 'شوف كل اللاعبين',
    reqSent: 'تم إرسال طلب صداقة', reqSentSub: 'مستني رد صاحبك.',
    reqAccepted: 'بقيتوا أصحاب', alreadyFriend: 'انتم أصحاب بالفعل',
    reqExists: 'في طلب صداقة بينكم بالفعل',
    failed: 'مش عارف أكمل الطلب', retry: 'جرّب تاني.',
    friendAdded: 'صديق', noData: '—',
    menu: 'القائمة', notif: 'الإشعارات', settings: 'الإعدادات', lang: 'تغيير اللغة',
    theme: 'الوضع الفاتح/الغامق', challengeHint: 'افتح البروفايل واختار الكويز للتحدي'
  },
  en: {
    brandSub: 'Players directory & your virtual friends',
    navPlayers: 'Players', navFriends: 'Friends & groups', navTop: 'Leaderboard',
    navDuel: '1v1 challenges', navClans: 'Alliances & rivalries', navBadges: 'Badge shop', navSettings: 'Settings',
    search: 'Search a player by username, or challenge them...',
    tabAll: 'All players', tabOnline: 'Online now', tabTop: 'Top challengers',
    tabClans: 'Alliance leaders', tabFriends: 'Friends',
    country: 'Country:', countryAll: 'All countries', countryNone: 'Unknown',
    sort: 'Sort:', sortXp: 'Highest points', sortAcc: 'Best accuracy', sortMatches: 'Most played',
    sortRecent: 'Newest', sortName: 'A–Z',
    rank: 'Rank:', level: 'Level', winRate: 'Win rate', accuracy: 'Accuracy',
    matches: 'Quizzes', coins: 'Coins', coinPill: 'Coins', ratingPill: 'Points',
    playersCount: 'Players:', onlineNow: 'online now',
    challenge: 'Challenge 1v1', addFriend: 'Add friend', pending: 'Request sent', accept: 'Accept friend',
    message: 'Message', friend: 'Friend', owner: 'Owner', you: 'You',
    team: 'Team:', joined: 'Member since', lastSeen: 'Last seen',
    pin: 'Pin this player on top', unpin: 'Unpin',
    loading: 'Loading players...',
    emptyAll: 'No other players yet.', emptyAllSub: 'New sign-ups show up here right away.',
    emptySearch: 'No player with that name.', emptySearchSub: 'Try part of the name, or clear the search.',
    emptyOnline: 'Nobody is online right now.', emptyOnlineSub: 'Players appear here the moment they open the site.',
    emptyTop: 'No one has finished a quiz yet.', emptyTopSub: 'Top challengers are ranked by answer accuracy.',
    emptyClans: 'No alliances registered yet.', emptyClansSub: 'Alliances appear here once a team is formed.',
    emptyFriends: 'No friends yet.', emptyFriendsSub: 'Send a friend request from any player card.',
    showAll: 'See all players',
    reqSent: 'Friend request sent', reqSentSub: 'Waiting for them to answer.',
    reqAccepted: 'You are friends now', alreadyFriend: 'You are already friends',
    reqExists: 'There is already a request between you',
    failed: 'Could not complete that', retry: 'Try again.',
    friendAdded: 'Friend', noData: '—',
    menu: 'Menu', notif: 'Notifications', settings: 'Settings', lang: 'Switch language',
    theme: 'Light / dark', challengeHint: 'Open the profile and pick the quiz for the duel'
  }
};
let lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
const t = (k) => (T[lang][k] != null ? T[lang][k] : k);

/* --------------------------------------------------------------- titles --- */
const TITLES = {
  ar: {
    title_beginner: 'المبتدئ', title_pro: 'المحترف', title_expert: 'الخبير', title_genius: 'العبقري',
    title_legend: 'الأسطورة', title_coin_king: 'ملك الكوينز', title_millionaire: 'المليونير',
    title_theme_king: 'ملك الثيمات', title_collector: 'الجامع', title_legendary_lover: 'محب الأسطورية',
    title_night_star: 'نجم الليل', title_everyone_friend: 'صديق الجميع', title_team_leader: 'قائد التيم',
    title_comp_champ: 'بطل المسابقات', title_always_first: 'الأول دايماً', title_fast: 'السريع',
    title_precise: 'الدقيق', title_persistent: 'المثابر', title_constant: 'المستمر', title_loyal: 'المخلص',
    title_box_king: 'ملك الصناديق', title_smart: 'الذكي', title_creator: 'المبدع', title_designer: 'المصمم',
    title_adventurer: 'المغامر', title_conqueror: 'الفاتح', title_legendary: 'الأسطوري',
    title_trophy_hunter: 'صائد الجوائز', title_lb_star: 'نجم الليدر', title_living_legend: 'الأسطورة الحية'
  },
  en: {
    title_beginner: 'Beginner', title_pro: 'Pro', title_expert: 'Expert', title_genius: 'Genius',
    title_legend: 'Legend', title_coin_king: 'Coin King', title_millionaire: 'Millionaire',
    title_theme_king: 'Theme King', title_collector: 'Collector', title_legendary_lover: 'Legendary Lover',
    title_night_star: 'Night Star', title_everyone_friend: "Everyone's Friend", title_team_leader: 'Team Leader',
    title_comp_champ: 'Contest Champion', title_always_first: 'Always First', title_fast: 'Speedy',
    title_precise: 'Precise', title_persistent: 'Persistent', title_constant: 'Consistent', title_loyal: 'Loyal',
    title_box_king: 'Box King', title_smart: 'Smart', title_creator: 'Creator', title_designer: 'Designer',
    title_adventurer: 'Adventurer', title_conqueror: 'Conqueror', title_legendary: 'Legendary',
    title_trophy_hunter: 'Trophy Hunter', title_lb_star: 'Leaderboard Star', title_living_legend: 'Living Legend'
  }
};
const titleName = (id) => (id ? (TITLES[lang][id] || '') : '');

/* -------------------------------------------------------------- countries --- */
/* users_data/{user}/country is written by geo-detect.js as an ISO code —
   numeric ("818") on some records, alpha-2 on others. */
const COUNTRY = {
  '818': ['مصر', 'Egypt'], '840': ['أمريكا', 'United States'], '682': ['السعودية', 'Saudi Arabia'],
  '784': ['الإمارات', 'UAE'], '414': ['الكويت', 'Kuwait'], '634': ['قطر', 'Qatar'],
  '400': ['الأردن', 'Jordan'], '504': ['المغرب', 'Morocco'], '012': ['الجزائر', 'Algeria'],
  '788': ['تونس', 'Tunisia'], '434': ['ليبيا', 'Libya'], '729': ['السودان', 'Sudan'],
  '422': ['لبنان', 'Lebanon'], '368': ['العراق', 'Iraq'], '760': ['سوريا', 'Syria'],
  '275': ['فلسطين', 'Palestine'], '887': ['اليمن', 'Yemen'], '048': ['البحرين', 'Bahrain'],
  '512': ['عمان', 'Oman'], '826': ['بريطانيا', 'United Kingdom'], '250': ['فرنسا', 'France'],
  '276': ['ألمانيا', 'Germany'], '724': ['إسبانيا', 'Spain'], '380': ['إيطاليا', 'Italy'],
  '792': ['تركيا', 'Turkey'], '643': ['روسيا', 'Russia'], '356': ['الهند', 'India'],
  '586': ['باكستان', 'Pakistan'], '360': ['إندونيسيا', 'Indonesia'], '458': ['ماليزيا', 'Malaysia'],
  '566': ['نيجيريا', 'Nigeria'], '710': ['جنوب أفريقيا', 'South Africa'], '036': ['أستراليا', 'Australia'],
  '124': ['كندا', 'Canada'], '076': ['البرازيل', 'Brazil'], '392': ['اليابان', 'Japan'],
  '410': ['كوريا الجنوبية', 'South Korea'], '156': ['الصين', 'China'], '528': ['هولندا', 'Netherlands'],
  '752': ['السويد', 'Sweden'], '578': ['النرويج', 'Norway'], '208': ['الدنمارك', 'Denmark'],
  '246': ['فنلندا', 'Finland'], '616': ['بولندا', 'Poland'], '620': ['البرتغال', 'Portugal'],
  '300': ['اليونان', 'Greece'], '804': ['أوكرانيا', 'Ukraine'], '642': ['رومانيا', 'Romania']
};
const ALPHA2 = {
  EG: '818', SA: '682', AE: '784', KW: '414', QA: '634', JO: '400', MA: '504', DZ: '012', TN: '788',
  LY: '434', SD: '729', LB: '422', IQ: '368', SY: '760', PS: '275', YE: '887', BH: '048', OM: '512',
  GB: '826', US: '840', FR: '250', DE: '276', ES: '724', IT: '380', TR: '792', RU: '643', IN: '356',
  PK: '586', ID: '360', MY: '458', NG: '566', ZA: '710', AU: '036', CA: '124', BR: '076', JP: '392',
  KR: '410', CN: '156', NL: '528', SE: '752', NO: '578', DK: '208', FI: '246', PL: '616', PT: '620',
  GR: '300', UA: '804', RO: '642'
};
function countryKey(raw) {
  const v = String(raw || '').trim().toUpperCase();
  if (!v) return '';
  if (COUNTRY[v]) return v;
  if (ALPHA2[v]) return ALPHA2[v];
  const padded = v.padStart(3, '0');
  return COUNTRY[padded] ? padded : '';
}
const countryName = (key) => (key && COUNTRY[key] ? COUNTRY[key][lang === 'ar' ? 0 : 1] : t('countryNone'));

/* ----------------------------------------------------------------- state --- */
const HIDDEN = new Set(['owner', 'admin', 'banned']);
const S = {
  names: [], data: {}, presence: {}, friends: {}, reqIn: {}, reqOut: {}, verified: {}, teams: {}, clans: {},
  pins: new Set(loadPins()),
  tab: 'all', q: '', country: '', sort: 'xp',
  loaded: { names: false, data: false }
};
const busy = new Set();

function loadPins() {
  try { return JSON.parse(localStorage.getItem('pt_ud_pins') || '[]'); } catch (e) { return []; }
}
function savePins() {
  try { localStorage.setItem('pt_ud_pins', JSON.stringify([...S.pins])); } catch (e) {}
}
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
/* A wallet cannot hold a negative balance, and one account's stored value does
   (users_data/youssef/coins is -111111 in the database). The database is not
   this page's to rewrite, so the display floors it at zero instead of printing
   "-111.1K" beside a coin icon. The stored number is reported, not corrected
   here. */
const wallet = (v) => { const n = num(v); return n > 0 ? n : 0; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function compact(n) {
  const v = num(n), a = Math.abs(v);
  const trim = (s) => String(s).replace(/\.0$/, '');
  if (a >= 1e15) return trim((v / 1e15).toFixed(1)) + 'Q';
  if (a >= 1e12) return trim((v / 1e12).toFixed(1)) + 'T';
  if (a >= 1e9) return trim((v / 1e9).toFixed(1)) + 'B';
  if (a >= 1e6) return trim((v / 1e6).toFixed(1)) + 'M';
  if (a >= 1e4) return trim((v / 1e3).toFixed(1)) + 'K';
  return v.toLocaleString('en-US');
}
function keyOf(obj, name) {
  if (!obj) return null;
  const l = name.toLowerCase();
  for (const k in obj) if (k.toLowerCase() === l) return k;
  return null;
}
function relTime(ms) {
  if (!ms) return '';
  const diff = Date.now() - Number(ms);
  if (diff < 60000) return lang === 'ar' ? 'الآن' : 'just now';
  const m = Math.round(diff / 60000);
  if (m < 60) return lang === 'ar' ? `قبل ${m} د` : `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return lang === 'ar' ? `قبل ${h} س` : `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return lang === 'ar' ? `قبل ${d} يوم` : `${d}d ago`;
  const mo = Math.round(d / 30);
  return lang === 'ar' ? `قبل ${mo} شهر` : `${mo}mo ago`;
}
function monthYear(ms) {
  if (!ms) return '';
  try {
    return new Date(Number(ms)).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'long', year: 'numeric' });
  } catch (e) { return ''; }
}

/* -------------------------------------------------------------- data load --- */
const bind = (path, apply) => onValue(ref(db, path), (snap) => { apply(snap.val()); render(); });

bind('usernames', (v) => { S.names = v ? Object.keys(v) : []; S.loaded.names = true; });
bind('users_data', (v) => { S.data = v || {}; S.loaded.data = true; });
bind('presence', (v) => { S.presence = v || {}; });
bind('verified_users', (v) => { S.verified = v || {}; });
bind('teams', (v) => { S.teams = v || {}; });
bind('clans', (v) => { S.clans = v || {}; });

onValue(ref(db, 'friends'), (snap) => {
  const all = snap.val() || {};
  const mine = keyOf(all, rawMe);
  S.friends = {};
  if (mine) for (const f in all[mine]) S.friends[f.toLowerCase()] = true;
  render();
});

onValue(ref(db, 'friend_requests'), (snap) => {
  const all = snap.val() || {};
  S.reqIn = {}; S.reqOut = {};
  const mineKey = keyOf(all, rawMe);
  if (mineKey) for (const from in all[mineKey]) S.reqIn[from.toLowerCase()] = true;
  for (const target in all) {
    if (target.toLowerCase() === me) continue;
    for (const from in all[target]) if (from.toLowerCase() === me) S.reqOut[target.toLowerCase()] = true;
  }
  render();
  paintBadges();
});

/* ------------------------------------------------------------ player model --- */
function buildPlayers() {
  const out = [];
  const seen = new Set();
  S.names.forEach((name) => {
    const l = name.toLowerCase();
    if (!l || seen.has(l) || HIDDEN.has(l)) return;
    seen.add(l);
    if (l === me) return;
    const dataKey = keyOf(S.data, name);
    const u = (dataKey && S.data[dataKey]) || {};
    const xp = num(u.xp != null ? u.xp : u.totalXP);
    const coins = wallet(u.coins);
    const level = levelInfo(xp).level;   /* the site's curve, never a stored or local level */

    let got = 0, tot = 0, matches = 0;
    if (u.history && typeof u.history === 'object') {
      Object.keys(u.history).forEach((k) => {
        const h = u.history[k] || {};
        matches++;
        const m = /(\d+)\s*(?:من|\/|of)\s*(\d+)/i.exec(String(h.description || ''));
        if (m) { got += num(m[1]); tot += num(m[2]); }
      });
    }
    const acc = tot > 0 ? Math.round((got / tot) * 100) : null;

    const pKey = keyOf(S.presence, name);
    const p = (pKey && S.presence[pKey]) || null;
    const online = !!(p && p.status === 'online' && Date.now() - num(p.last_seen) < 6 * 60 * 1000);

    const tagSource = (u.progress && typeof u.progress === 'object') ? Object.keys(u.progress)
      : (u.cardLevels && typeof u.cardLevels === 'object') ? Object.keys(u.cardLevels) : [];
    const tags = tagSource.filter(Boolean).slice(0, 3).map((x) => '#' + String(x).replace(/[_\s]+/g, '').slice(0, 14));

    const team = (u.team && typeof u.team === 'string' ? u.team : '') ||
      (u.clan && typeof u.clan === 'string' ? u.clan : '') ||
      (u.kingdom && typeof u.kingdom === 'string' && u.kingdom !== 'owner' ? u.kingdom : '') || '';

    out.push({
      name, lower: l, u, xp, coins, level, acc, matches, online,
      lastSeen: num(p && p.last_seen),
      verified: !!keyOf(S.verified, name),
      isOwner: l === 'ahmed' || l === 'owner',
      title: titleName(u.currentTitle),
      pic: (u.profilePic || u.avatar || ''),
      tags, team,
      joined: num(u.createdAt),
      friend: !!S.friends[l],
      pendingOut: !!S.reqOut[l],
      pendingIn: !!S.reqIn[l],
      pinned: S.pins.has(l)
    });
  });

  out.sort((a, b) => b.xp - a.xp);
  out.forEach((p, i) => { p.rank = i + 1; });
  return out;
}

function sortPlayers(list) {
  const by = S.sort;
  const cmp = {
    xp: (a, b) => b.xp - a.xp,
    acc: (a, b) => (b.acc == null ? -1 : b.acc) - (a.acc == null ? -1 : a.acc) || b.matches - a.matches,
    matches: (a, b) => b.matches - a.matches || b.xp - a.xp,
    recent: (a, b) => b.joined - a.joined || b.xp - a.xp,
    name: (a, b) => a.name.localeCompare(b.name, lang === 'ar' ? 'ar' : 'en')
  }[by] || ((a, b) => b.xp - a.xp);
  return list.slice().sort((a, b) => (b.pinned - a.pinned) || cmp(a, b));
}

function allianceGroups(players) {
  const groups = {};
  const add = (name, label) => {
    const k = String(label || '').trim();
    if (!k) return;
    if (!groups[k]) groups[k] = { label: k, members: [] };
    groups[k].members.push(name);
  };
  const teamNodes = [].concat(Object.values(S.teams || {}), Object.values(S.clans || {}));
  teamNodes.forEach((team) => {
    if (!team || typeof team !== 'object') return;
    const label = team.name || team.title || team.id || '';
    const members = team.members && typeof team.members === 'object' ? Object.keys(team.members) : [];
    members.forEach((m) => add(m, label));
  });
  players.forEach((p) => {
    if (p.team) add(p.name, p.team);
    const joined = (p.u.joined_clans && typeof p.u.joined_clans === 'object') ? Object.keys(p.u.joined_clans) : [];
    joined.forEach((c) => add(p.name, c));
  });
  return Object.values(groups).sort((a, b) => b.members.length - a.members.length);
}

/* ----------------------------------------------------------------- render --- */
const grid = document.getElementById('udGrid');
const playerIndex = new Map();

function filtered(players) {
  let list = players;
  if (S.tab === 'online') list = list.filter((p) => p.online);
  if (S.tab === 'top') list = list.filter((p) => p.matches > 0);
  if (S.tab === 'friends') list = list.filter((p) => p.friend);
  if (S.country === 'none') list = list.filter((p) => !countryKey(p.u.country));
  else if (S.country) list = list.filter((p) => countryKey(p.u.country) === S.country);
  if (S.q) {
    const q = S.q.toLowerCase();
    list = list.filter((p) => p.lower.includes(q) || String(p.title).toLowerCase().includes(q));
  }
  return sortPlayers(list);
}

function emptyState(kind) {
  const map = {
    all: ['emptyAll', 'emptyAllSub'],
    search: ['emptySearch', 'emptySearchSub'],
    online: ['emptyOnline', 'emptyOnlineSub'],
    top: ['emptyTop', 'emptyTopSub'],
    clans: ['emptyClans', 'emptyClansSub'],
    friends: ['emptyFriends', 'emptyFriendsSub']
  }[kind];
  const showAll = (kind === 'online' || kind === 'top' || kind === 'friends')
    ? `<button class="ud-btn ud-btn--primary" style="flex:0 0 auto;padding:0 18px" data-act="all">${esc(t('showAll'))}</button>` : '';
  return `<div class="ud-empty">
      <img src="assets/ui/pt-medal-unlocked.png" alt="">
      <h3>${esc(t(map[0]))}</h3>
      <p>${esc(t(map[1]))}</p>${showAll}
    </div>`;
}

function frameFor(p) {
  if (p.rank === 1) return { kind: 'gold', src: 'assets/ui/avatar-frame-gold.png' };
  if (p.rank <= 3) return { kind: 'purple', src: 'assets/ui/avatar-frame-purple.png' };
  return { kind: 'ring', src: '' };
}

function subLine(p) {
  if (p.team) return `${t('team')} <b>${esc(p.team)}</b>`;
  if (p.joined) return `${t('joined')} ${esc(monthYear(p.joined))}`;
  if (!p.online && p.lastSeen) return `${t('lastSeen')} ${esc(relTime(p.lastSeen))}`;
  return '';
}

function actions(p) {
  const challenge = `<a class="ud-btn ud-btn--primary" href="profile.html?user=${encodeURIComponent(p.name)}" title="${esc(t('challengeHint'))}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-swords"/></svg>${esc(t('challenge'))}</a>`;
  let second;
  const bState = friendButtonState({ friend: p.friend, pendingIn: p.pendingIn, pendingOut: p.pendingOut });
  if (bState === 'message') {
    second = `<a class="ud-btn ud-btn--ghost is-added" href="messages.html?to=${encodeURIComponent(p.name)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-chat"/></svg>${esc(t('message'))}</a>`;
  } else if (bState === 'accept') {
    second = `<button class="ud-btn ud-btn--ghost" data-act="accept" data-user="${esc(p.name)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-check"/></svg>${esc(t('accept'))}</button>`;
  } else if (bState === 'pending') {
    second = `<button class="ud-btn ud-btn--ghost" disabled>${esc(t('pending'))}</button>`;
  } else {
    second = `<button class="ud-btn ud-btn--ghost" data-act="add" data-user="${esc(p.name)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-plus"/></svg>${esc(t('addFriend'))}</button>`;
  }
  return challenge + second;
}

function cardHTML(p) {
  const f = frameFor(p);
  const tier = p.rank <= 5 ? 'gold' : 'violet';
  const rankLine = `${esc(t('rank'))} <b><bdi dir="ltr">#${p.rank}</bdi></b>${p.title ? `<span class="ud-rank-sep">•</span>${esc(p.title)}` : ''}`;
  const medal = 'assets/ui/pt-medal-unlocked.png';
  const ava = p.pic
    ? `<img class="ud-ava-img" src="${esc(p.pic)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><img class="ud-ava-img" style="display:none" src="assets/ui/pt-avatar-default.png" alt="" loading="lazy">`
    : `<img class="ud-ava-img" src="assets/ui/pt-avatar-default.png" alt="" loading="lazy">`;
  const accTxt = p.acc == null ? t('noData') : p.acc + '%';
  const tags = p.tags.length ? `<div class="ud-tags">${p.tags.map((x) => `<span class="ud-tag"><bdi dir="auto">${esc(x)}</bdi></span>`).join('')}</div>` : '';
  const sub = subLine(p);

  return `<article class="ud-card" data-tier="${tier}" data-user="${esc(p.name)}">
    <div class="ud-card-top">
      <img class="ud-medal" src="${medal}" alt="">
      <span>${rankLine}</span>
      <button class="ud-pin${p.pinned ? ' is-on' : ''}" data-act="pin" data-user="${esc(p.name)}" title="${esc(p.pinned ? t('unpin') : t('pin'))}" aria-pressed="${p.pinned}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-star"/></svg>
      </button>
    </div>
    <div class="ud-card-body">
      <div class="ud-who">
        <span class="ud-ava" data-frame="${f.kind}">
          ${ava}
          ${f.src ? `<img class="ud-ava-frame" src="${f.src}" alt="">` : ''}
          <i class="ud-dot${p.online ? ' is-online' : ''}"></i>
        </span>
        <div class="ud-id">
          <a class="ud-name" href="profile.html?user=${encodeURIComponent(p.name)}">
            <bdi dir="auto">@${esc(p.name)}</bdi>
            ${p.verified ? `<i class="ud-verified" title="verified">✓</i>` : ''}
            ${p.isOwner ? `<i class="ud-owner">${esc(t('owner'))}</i>` : ''}
          </a>
          <span class="ud-lvl">${esc(t('level'))} ${p.level}</span>
          ${sub ? `<span class="ud-sub">${sub}</span>` : ''}
        </div>
      </div>
      <div class="ud-stats">
        <div class="ud-stat-cell">
          <span class="ud-stat-top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-flame"/></svg>${esc(t('accuracy'))}:</span><b>${accTxt}</b>
        </div>
        <div class="ud-stat-cell">
          <span class="ud-stat-top">${esc(t('matches'))}:</span><b>${p.matches.toLocaleString('en-US')}</b>
        </div>
        <div class="ud-stat-cell">
          <span class="ud-stat-top"><img src="assets/ui/coin-gold.png" alt="">${esc(t('coins'))}:</span><b title="${p.coins.toLocaleString('en-US')}"><bdi dir="ltr">${compact(p.coins)}</bdi></b>
        </div>
      </div>
      ${tags}
      <div class="ud-acts">${actions(p)}</div>
    </div>
  </article>`;
}

function render() {
  if (!S.loaded.names) return;
  const players = buildPlayers();
  playerIndex.clear();
  players.forEach((p) => playerIndex.set(p.lower, p));

  if (S.tab === 'clans') { renderClans(players); paintTopbar(players); return; }

  const list = filtered(players);
  if (!list.length) {
    const kind = S.q ? 'search' : (S.tab === 'all' ? 'all' : S.tab);
    grid.innerHTML = emptyState(kind);
  } else {
    grid.innerHTML = list.map(cardHTML).join('');
  }
  paintTopbar(players);
  applyStatic();
}

function renderClans(players) {
  const groups = allianceGroups(players);
  if (!groups.length) {
    grid.innerHTML = emptyState('clans');
    paintTopbar(players);
    applyStatic();
    return;
  }
  grid.innerHTML = groups.map((g) => {
    const members = g.members
      .map((n) => playerIndex.get(String(n).toLowerCase()))
      .filter(Boolean)
      .sort((a, b) => b.xp - a.xp);
    const lead = members[0];
    const totalXp = members.reduce((s, p) => s + p.xp, 0);
    return `<article class="ud-card" data-tier="violet" data-user="${esc(g.label)}">
      <div class="ud-card-top">
        <img class="ud-medal" src="assets/ui/pt-medal-unlocked.png" alt="">
        <span>${esc(g.label)}<span class="ud-rank-sep"> • </span><b>${members.length}</b> ${lang === 'ar' ? 'أعضاء' : 'members'}</span>
      </div>
      <div class="ud-card-body">
        <div class="ud-who">
          <span class="ud-ava" data-frame="${lead ? 'purple' : 'ring'}">
            <img class="ud-ava-img" src="${lead && lead.pic ? esc(lead.pic) : 'assets/ui/pt-avatar-default.png'}" alt="" loading="lazy">
            ${lead ? '<img class="ud-ava-frame" src="assets/ui/avatar-frame-purple.png" alt="">' : ''}
            <i class="ud-dot${lead && lead.online ? ' is-online' : ''}"></i>
          </span>
          <div class="ud-id">
            <span class="ud-name"><bdi dir="auto">${esc(lead ? '@' + lead.name : '—')}</bdi></span>
            <span class="ud-lvl">${esc(t('level'))} ${lead ? lead.level : 1}</span>
            <span class="ud-sub">${lang === 'ar' ? 'قائد التحالف' : 'Alliance leader'}</span>
          </div>
        </div>
        <div class="ud-stats">
          <div class="ud-stat-cell"><span class="ud-stat-top">${lang === 'ar' ? 'أعضاء' : 'Members'}:</span><b>${members.length}</b></div>
          <div class="ud-stat-cell"><span class="ud-stat-top">${lang === 'ar' ? 'نقاط' : 'Points'}:</span><b>${compact(totalXp)}</b></div>
          <div class="ud-stat-cell"><span class="ud-stat-top">${lang === 'ar' ? 'متصل' : 'Online'}:</span><b>${members.filter((m) => m.online).length}</b></div>
        </div>
        <div class="ud-tags">${members.slice(0, 3).map((m) => `<span class="ud-tag"><bdi dir="auto">@${esc(m.name)}</bdi></span>`).join('')}</div>
        <div class="ud-acts">
          <a class="ud-btn ud-btn--primary" href="teams.html">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ud-shield"/></svg>${lang === 'ar' ? 'صفحة التحالفات' : 'Alliances page'}</a>
        </div>
      </div>
    </article>`;
  }).join('');
  paintTopbar(players);
  applyStatic();
}

/* ----------------------------------------------------------------- topbar --- */
function paintTopbar(players) {
  const online = players.filter((p) => p.online).length;
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('udOnlineCount', online.toLocaleString('en-US'));

  const dataKey = keyOf(S.data, rawMe);
  const u = (dataKey && S.data[dataKey]) || {};
  const xp = num(u.xp != null ? u.xp : u.totalXP);
  const coins = wallet(u.coins);
  const level = levelInfo(xp).level;   /* the site's curve, never a stored or local level */
  setTxt('udMeLvl', `${t('level')} ${level}`);
  const meNameEl = document.getElementById('udMeName');
  if (meNameEl) {
    const label = u.currentTitle ? titleName(u.currentTitle) : '@' + rawMe;
    meNameEl.innerHTML = '<bdi dir="auto">' + esc(label) + '</bdi>';
  }
  setTxt('udCoins', compact(coins));
  setTxt('udRating', compact(xp));
  const coinPill = document.getElementById('udCoinPill');
  if (coinPill) coinPill.title = coins.toLocaleString('en-US') + ' ' + t('coinPill');
  const ratingPill = document.getElementById('udRatingPill');
  if (ratingPill) ratingPill.title = xp.toLocaleString('en-US') + ' ' + t('ratingPill');
  const ava = document.getElementById('udMeAva');
  if (ava) {
    const src = u.profilePic || u.avatar || 'assets/ui/pt-avatar-default.png';
    if (ava.getAttribute('src') !== src) ava.src = src;
  }
}

function paintBadges() {
  const n = Object.keys(S.reqIn).length;
  const dot = document.getElementById('udBellDot');
  if (dot) dot.classList.toggle('is-on', n > 0);
  const navDot = document.getElementById('udFriendsBadge');
  if (navDot) { navDot.textContent = n; navDot.classList.toggle('is-on', n > 0); }
}

/* ------------------------------------------------------------- static text --- */
function applyStatic() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  const langLabel = document.getElementById('udLangLabel');
  if (langLabel) langLabel.textContent = lang === 'ar' ? 'EN' : 'AR';
  const search = document.getElementById('udSearch');
  if (search) search.value = S.q;
  const cSel = document.getElementById('udCountry');
  if (cSel) cSel.value = S.country;
  const sSel = document.getElementById('udSort');
  if (sSel) sSel.value = S.sort;
  const cVal = document.getElementById('udCountryValue');
  if (cVal && cSel) cVal.textContent = cSel.options[cSel.selectedIndex] ? cSel.options[cSel.selectedIndex].text : t('countryAll');
  const sVal = document.getElementById('udSortValue');
  if (sVal && sSel) sVal.textContent = sSel.options[sSel.selectedIndex] ? sSel.options[sSel.selectedIndex].text : '';
  document.querySelectorAll('.ud-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === S.tab));
}

/* --------------------------------------------------------------- country UI --- */
function paintCountries(players) {
  const sel = document.getElementById('udCountry');
  if (!sel) return;
  const counts = {};
  players.forEach((p) => { const k = countryKey(p.u.country); if (k) counts[k] = (counts[k] || 0) + 1; });
  const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const prev = S.country;
  sel.innerHTML = `<option value="">${esc(t('countryAll'))}</option>` +
    keys.map((k) => `<option value="${k}">${esc(countryName(k))} (${counts[k]})</option>`).join('') +
    (Object.keys(counts).length < players.length ? `<option value="none">${esc(t('countryNone'))}</option>` : '');
  sel.value = keys.includes(prev) || prev === '' || prev === 'none' ? prev : '';
  S.country = sel.value;
  applyStatic();
}

/* ------------------------------------------------------------------- events --- */
function toast(title, sub, type) {
  if (window.showToast) { try { window.showToast(title, sub || '', type || 'success'); return; } catch (e) {} }
  const box = document.createElement('div');
  box.className = 'ud-toast';
  box.style.cssText = 'position:fixed;z-index:9999;inset-block-start:16px;inset-inline-start:50%;transform:translateX(-50%);background:var(--ud-card);border:1px solid var(--ud-line-2);border-radius:12px;padding:10px 16px;font-size:12.5px;font-weight:800;box-shadow:0 10px 30px rgba(0,0,0,.45);color:var(--pt-ink)';
  box.textContent = title + (sub ? ' — ' + sub : '');
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}

/* the other player hears about a request and about its answer */
function notifyPlayer(to, kind, title, body, link) {
  if (!window.PTNotify || !to) return;
  window.PTNotify.send({ to: to, kind: kind, title: title, body: body || '', actor: rawMe, link: link || '' }).catch(() => { });
}

async function addFriend(name, btn) {
  const p = playerIndex.get(name.toLowerCase());
  if (!p || busy.has(p.lower)) return;
  const state = {
    me: rawMe, them: p.name, friend: p.friend, pendingIn: p.pendingIn, pendingOut: p.pendingOut
  };
  const current = planFriendAction(state);
  if (current.kind === 'already') { window.location.href = 'messages.html?to=' + encodeURIComponent(p.name); return; }
  if (current.kind === 'pending') { toast(t('reqExists'), '@' + p.name, 'info'); return; }
  if (!current.ops.length) return;

  busy.add(p.lower);
  if (btn) btn.disabled = true;
  try {
    const plan = await resolveFriendAction(state, async user => {
      const snap = await get(ref(db, 'roles/users/' + user));
      return snap.exists() ? snap.val() : '';
    });
    if (plan.kind === 'auto-accept') {
      const updates = {};
      plan.ops.forEach(op => { updates[op.path] = op.remove ? null : op.value; });
      await update(ref(db), updates);
    } else {
      for (const op of plan.ops) {
        if (op.remove) await remove(ref(db, op.path));
        else await set(ref(db, op.path), op.value);
      }
    }
    if (plan.kind === 'accept' || plan.kind === 'auto-accept') {
      p.friend = true; p.pendingIn = false; p.pendingOut = false;
      S.friends[p.lower] = true; delete S.reqIn[p.lower]; delete S.reqOut[p.lower];
      toast(t('reqAccepted'), '@' + p.name, 'success');
      notifyPlayer(p.name, 'friend_accept', rawMe + (lang === 'en' ? ' accepted your friend request' : ' قبل طلب الصداقة'), lang === 'en' ? 'You are friends now - send them a message.' : 'بقيتوا أصحاب — ابعتله رسالة.', 'messages.html?to=' + encodeURIComponent(rawMe));
    } else {
      p.pendingOut = true; S.reqOut[p.lower] = true;
      toast(t('reqSent'), t('reqSentSub'), 'success');
      notifyPlayer(p.name, 'friend_request', rawMe + (lang === 'en' ? ' sent you a friend request' : ' بعتلك طلب صداقة'), lang === 'en' ? 'Open the inbox to accept or decline.' : 'افتح الصندوق عشان تقبله أو ترفضه.', 'inbox.html');
    }
    render(); paintBadges();
  } catch (e) {
    console.error('[users] friend action failed', e);
    toast(t('failed'), t('retry'), 'error');
    if (btn) btn.disabled = false;
  } finally {
    busy.delete(p.lower);
  }
}

function togglePin(name) {
  const l = name.toLowerCase();
  if (S.pins.has(l)) S.pins.delete(l); else S.pins.add(l);
  savePins();
  const p = playerIndex.get(l);
  if (p) p.pinned = S.pins.has(l);
  render();
}

grid.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'all') { S.tab = 'all'; render(); return; }
  const name = btn.dataset.user || '';
  if (act === 'add') addFriend(name, btn);
  if (act === 'accept') addFriend(name, btn);
  if (act === 'pin') togglePin(name);
});

document.querySelectorAll('.ud-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    S.tab = btn.dataset.tab;
    S.q = '';
    const s = document.getElementById('udSearch');
    if (s) s.value = '';
    render();
  });
});

let searchTimer = null;
document.getElementById('udSearch').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  const v = e.target.value.trim();
  searchTimer = setTimeout(() => { S.q = v; render(); }, 160);
});

document.getElementById('udCountry').addEventListener('change', (e) => {
  S.country = e.target.value === 'none' ? 'none' : e.target.value;
  render();
});
document.getElementById('udSort').addEventListener('change', (e) => { S.sort = e.target.value; render(); });

/* language + theme */
function setLang(next) {
  lang = next;
  localStorage.setItem('lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  paintCountries(buildPlayers());
  render();
}
document.getElementById('udLangBtn').addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar'));

function setTheme(next) {
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  const btn = document.getElementById('udThemeBtn');
  if (btn) btn.setAttribute('aria-pressed', next === 'light');
  const icon = document.getElementById('udThemeIcon');
  if (icon) icon.setAttribute('href', next === 'light' ? '#ud-moon' : '#ud-sun');
}
document.getElementById('udThemeBtn').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});

/* mobile drawer */
const side = document.getElementById('udSide');
const scrim = document.getElementById('udScrim');
const openDrawer = (on) => {
  side.classList.toggle('is-open', on);
  scrim.classList.toggle('is-on', on);
  document.body.style.overflow = on ? 'hidden' : '';
};
document.getElementById('udBurger').addEventListener('click', () => openDrawer(!side.classList.contains('is-open')));
scrim.addEventListener('click', () => openDrawer(false));
side.addEventListener('click', (e) => { if (e.target.closest('a')) openDrawer(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openDrawer(false); });

/* boot */
const bootTab = new URLSearchParams(location.search).get('tab');
if (['all', 'online', 'top', 'clans', 'friends'].includes(bootTab)) S.tab = bootTab;
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
setTheme(localStorage.getItem('theme') === 'light' ? 'light' : 'dark');
applyStatic();

/* re-render country options once data lands */
let countryTimer = null;
onValue(ref(db, 'users_data'), () => {
  clearTimeout(countryTimer);
  countryTimer = setTimeout(() => paintCountries(buildPlayers()), 300);
});

/* keep "online now" honest without a reload */
setInterval(() => { if (S.loaded.names) render(); }, 60000);
