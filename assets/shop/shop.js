/* ==========================================================================
   Boss Rush — shop.html behaviour
   Catalog, prices and Firebase paths mirror the live page exactly
   (users_data/<user>/coins | inventory | ownedThemes | xp).
   ========================================================================== */
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, get, update, runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { spendCoins } from '../../features/coin-spend.js';
import { levelInfo } from '../ui/pt-level.mjs';
import { ownedThemesFor } from '../../features/owned-themes.js';

const CFG = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const app = getApps().length ? getApp() : initializeApp(CFG);
const db = getDatabase(app);

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n || 0).toLocaleString('en-US');

/* ---------- catalog (prices unchanged from the live shop) ---------- */
const ART = (n) => 'assets/shop/' + n + '.png';
const srcOf = (it) => (it.cat === 'frames' ? it.art : ART(it.art));
const artClass = (it) => (it.cat === 'frames' ? ' class="is-frame"' : '');

const ITEMS = [
  { id:'freeze10', kind:'assist', cat:'assist', price:50, art:'a-freeze', ar:'تجميد الوقت 10ث', en:'Freeze 10s', arD:'يوقف العداد 10 ثواني.', enD:'Stops the timer for 10 seconds.' },
  { id:'freeze20', kind:'assist', cat:'assist', price:100, art:'a-freeze', ar:'تجميد الوقت 20ث', en:'Freeze 20s', arD:'يوقف العداد 20 ثانية.', enD:'Stops the timer for 20 seconds.' },
  { id:'add10', kind:'assist', cat:'assist', price:30, art:'a-addtime', ar:'إضافة 10 ثواني', en:'+10 Seconds', arD:'يزود وقت السؤال 10 ثواني.', enD:'Adds 10 seconds to the question.' },
  { id:'add30', kind:'assist', cat:'assist', price:80, art:'a-addtime', ar:'إضافة 30 ثانية', en:'+30 Seconds', arD:'يزود وقت السؤال 30 ثانية.', enD:'Adds 30 seconds to the question.' },
  { id:'stop_timer', kind:'assist', cat:'assist', price:120, art:'a-freeze', ar:'إيقاف العداد', en:'Stop Timer', arD:'يوقف العداد تماماً.', enD:'Stops the timer completely.' },
  { id:'fifty', kind:'assist', cat:'assist', price:60, art:'a-scissors', ar:'حذف إجابتين (50/50)', en:'Remove two answers (50/50)', arD:'يشيل إجابتين غلط.', enD:'Removes two wrong answers.' },
  { id:'skip', kind:'assist', cat:'assist', price:80, art:'a-skip', ar:'تخطي سؤال', en:'Skip Question', arD:'يعدّي السؤال.', enD:'Skips the question.' },
  { id:'hint_half', kind:'assist', cat:'assist', price:100, art:'a-bulb', ar:'تلميح', en:'Hint', arD:'يظهر نصف الإجابة.', enD:'Reveals half the answer.' },
  { id:'reveal', kind:'assist', cat:'assist', price:200, art:'a-eye', ar:'إظهار الإجابة', en:'Reveal Answer', arD:'يظهر الإجابة فوراً.', enD:'Shows the answer right away.' },
  { id:'second_chance', kind:'assist', cat:'assist', price:90, art:'a-dice', ar:'فرصة ثانية', en:'Second Chance', arD:'تجاوب تاني لو غلطت.', enD:'Try again if you answer wrong.' },
  { id:'shield', kind:'assist', cat:'assist', price:300, art:'a-shield', ar:'درع الحماية', en:'Shield', arD:'يمنع كسر الستريك. بيتحرق تلقائي لما ستريكك يبقى هيتكسر.', enD:'Prevents a streak break. Spent automatically when your streak would break.' },
  { id:'fix_streak', kind:'assist', cat:'assist', price:250, art:'a-flame', ar:'إصلاح الستريك', en:'Fix Streak', arD:'يرجّع الستريك المكسور. استخدمه من مساعدات الكويز.', enD:'Restores a broken streak. Use it from the quiz helper panel.' },
  { id:'ghost_mode', kind:'assist', cat:'assist', price:200, art:'a-ghost', ar:'وضع الشبح', en:'Ghost Mode', arD:'تلعب من غير اسمك.', enD:'Play without your name showing.' },
  { id:'team_boost', kind:'assist', cat:'assist', price:300, art:'a-swords', ar:'دعم التيم', en:'Team Boost', arD:'يضيف 1000 XP للتيم. استخدمه من صفحة الفرق.', enD:'Adds 1000 XP to your team. Use it from the Teams page.' },
  { id:'box_bronze', kind:'box', cat:'boxes', price:150, art:'a-box-bronze', ar:'صندوق برونزي', en:'Bronze Box', arD:'جايزة عشوائية. افتحه من المخزون.', enD:'A random reward. Open it from your inventory.' },
  { id:'box_silver', kind:'box', cat:'boxes', price:300, art:'a-box-silver', ar:'صندوق فضي', en:'Silver Box', arD:'جايزة عشوائية أكبر. افتحه من المخزون.', enD:'A bigger random reward. Open it from your inventory.' },
  { id:'box_gold', kind:'box', cat:'boxes', price:600, art:'a-box-gold', ar:'صندوق ذهبي', en:'Gold Box', arD:'جايزة نادرة. افتحه من المخزون.', enD:'A rare reward. Open it from your inventory.' },
  { id:'box_diamond', kind:'box', cat:'boxes', price:1000, art:'a-box-diamond', ar:'صندوق ألماسي', en:'Diamond Box', arD:'أفضل جايزة. افتحه من المخزون.', enD:'The best reward. Open it from your inventory.' },
  { id:'box_legendary', kind:'box', cat:'boxes', price:2000, art:'a-box-legendary', ar:'صندوق أسطوري', en:'Legendary Box', arD:'جايزة أسطورية. افتحه من المخزون.', enD:'A legendary reward. Open it from your inventory.' },
  { id:'double_xp', kind:'boost', cat:'boosts', price:200, art:'a-xp', ar:'مضاعف XP', en:'Double XP', arD:'يضاعف نقاط الخبرة.', enD:'Doubles your XP.' },
  { id:'double_coins', kind:'boost', cat:'boosts', price:200, art:'a-coinbag', ar:'مضاعف كوينز', en:'Double Coins', arD:'يضاعف الكوينز.', enD:'Doubles your coins.' },
  { id:'double_lb', kind:'boost', cat:'boosts', price:250, art:'a-trophy', ar:'مضاعف ليدربورد', en:'Double Leaderboard', arD:'يضاعف نقاط المتصدرين.', enD:'Doubles leaderboard points.' },
  /* the four bundles carry the contents their description names, in `grants`,
     and purchase() hands each one over after the bundle is paid for. Before that
     they charged full price and granted only their own placeholder row.
     starter_bundle is the one entry priced in gems: a beginner offer that also
     carries 500 coins. */
  { id:'starter_bundle', kind:'bundle', cat:'bundles', price:10, cur:'gems', grant:{ coins:500 }, grants:[{ id:'fifty', qty:1 }, { id:'freeze10', qty:1 }, { id:'hint_half', qty:1 }], art:'a-starter', ar:'حزمة المبتدئين', en:'Starter Bundle', arD:'500 كوين + 50/50 + تجميد + تلميح.', enD:'500 coins + 50/50 + Freeze + Hint.' },
  { id:'survival_kit', kind:'bundle', cat:'bundles', price:450, grants:[{ id:'shield', qty:1 }, { id:'fifty', qty:1 }, { id:'second_chance', qty:1 }], art:'a-kit', ar:'حقيبة النجاة', en:'Survival Kit', arD:'درع + 50/50 + فرصة تانية.', enD:'Shield + 50/50 + Second Chance.' },
  { id:'speed_demon', kind:'bundle', cat:'bundles', price:160, grants:[{ id:'add30', qty:1 }, { id:'stop_timer', qty:1 }], art:'a-speed', ar:'شيطان السرعة', en:'Speed Demon', arD:'إضافة 30 ثانية + إيقاف.', enD:'+30 seconds + Stop.' },
  { id:'ultimate_pack', kind:'bundle', cat:'bundles', price:500, grants:[{ id:'double_xp', qty:1 }, { id:'double_coins', qty:1 }, { id:'shield', qty:1 }], art:'a-ultimate', ar:'الحزمة المطلقة', en:'Ultimate Pack', arD:'مضاعف XP + كوينز + درع.', enD:'Double XP + Coins + Shield.' }
];

/* ---------- themes (assets/ui/pt-themes-data.js is the only catalogue) ----------
   Art is an inline SVG data URI per theme, so the shop downloads no thumbnails.
   Seasonal themes are listed only while their window is open; off season they
   are simply not offered here and nobody's owned copy is touched. */
let CAT = null;
try { CAT = await import('../ui/pt-themes-data.js'); } catch (e) { CAT = null; }
const THEMES_ON_SALE = CAT ? CAT.themesOnSale(new Date()) : [];
const FRAMES = THEMES_ON_SALE.map((th) => ({
  id: th.id, ar: th.ar, en: th.en, rarity: th.rarity, price: th.price,
  kind: 'frame', cat: 'frames', art: th.bg,
  seasonal: !!th.season,
  arD: th.season ? 'موسمي · متاح لحد ' + CAT.seasonEndsLabel(th) : '',
  enD: th.season ? 'Seasonal · until ' + CAT.seasonEndsLabel(th) : ''
}));

const ALL = ITEMS.concat(FRAMES);
const BY_ID = Object.fromEntries(ALL.map(i => [i.id, i]));

/* ---------- i18n ---------- */
const T = {
  ar: {
    guest:'زائر', signIn:'سجّل دخولك', level:'المستوى', all:'الكل',
    loginFirst:'سجّل دخولك الأول عشان تشتري.', notEnough:'كوينزك مش كفاية للشراء ده.',
    gemsNotEnough:'جواهرك مش كفاية للشراء ده.',
    bought:'تم الشراء', boughtMany:'تم شراء السلة كلها', err:'حصل خطأ، جرّب تاني.',
    owned:'عندك', ownedOne:'مُقتني', buy:'شراء', buyAgain:'شراء المزيد', addCart:'أضف للسلة',
    inCart:'في السلة', emptyCart:'السلة فاضية. اضغط + على أي حاجة عشان تضيفها.',
    emptyNotifs:'مفيش إشعارات جديدة.', remove:'إزالة', checkout:'إتمام الشراء',
    catAssist:'وسيلة مساعدة', catBox:'صندوق غامض', catBoost:'مضاعف', catBundle:'حزمة',
    rLegendary:'ثيم أسطوري', rEpic:'ثيم ملحمي', rRare:'ثيم نادر',
    coin:'عملة', gem:'جوهرة', free:'مجانًا', heroKicker:'حزمة الأسبوع', heroIncludes:'تتضمن:', endsIn:'ينتهي العرض خلال:',
    buyBundle:'شراء الحزمة الآن', sortDefault:'الافتراضي', sortAsc:'الأقل سعراً', sortDesc:'الأكثر سعراً', sortName:'الاسم',
    price:'السعر', balance:'رصيدك', after:'بعد الشراء', cancel:'إلغاء', confirm:'تأكيد الشراء', notNow:'مش دلوقتي',
    ok:'تمام', inCartAlready:'الحاجة دي في السلة بالفعل.', cartFull:'السلة وصلت الحد الأقصى.',
    close:'إغلاق', results:'نتيجة', noResults:'مفيش حاجة بالاسم ده. جرّب كلمة تانية.',
    noResultsAll:'مفيش حاجة بالاسم ده في أي قسم. البحث بيشمل كل الأقسام، مش القسم المفتوح بس.',
    cart:'سلة الشراء', notifs:'الإشعارات', yourItems:'اللي في سلتك', total:'الإجمالي',
    notifAll:'كل الإشعارات', notifSystem:'إشعار', minAgo:'د', hourAgo:'س', dayAgo:'ي', now:'الآن',
    notifsEmpty:'مفيش إشعارات جديدة.', loginCta:'دخول',
    menu:'القائمة', themeToLight:'الوضع النهاري', themeToDark:'الوضع الليلي', langSwitch:'تغيير اللغة'
  },
  en: {
    guest:'Guest', signIn:'Sign in', level:'Level', all:'All',
    loginFirst:'Sign in first to buy anything.', notEnough:'You do not have enough coins for this.',
    gemsNotEnough:'You do not have enough gems for this.',
    bought:'Purchased', boughtMany:'Cart purchased', err:'Something went wrong, try again.',
    owned:'Owned', ownedOne:'Owned', buy:'Buy', buyAgain:'Buy again', addCart:'Add to cart',
    inCart:'In cart', emptyCart:'Your cart is empty. Tap + on any item to add it.',
    emptyNotifs:'No new notifications.', remove:'Remove', checkout:'Checkout',
    catAssist:'Power-up', catBox:'Mystery box', catBoost:'Multiplier', catBundle:'Bundle',
    rLegendary:'Legendary theme', rEpic:'Epic theme', rRare:'Rare theme',
    coin:'coins', gem:'gems', free:'Free', heroKicker:'Bundle of the week', heroIncludes:'Includes:', endsIn:'Ends in:',
    buyBundle:'Buy bundle now', sortDefault:'Default', sortAsc:'Lowest price', sortDesc:'Highest price', sortName:'Name',
    price:'Price', balance:'Your balance', after:'After purchase', cancel:'Cancel', confirm:'Confirm purchase', notNow:'Not now',
    ok:'OK', inCartAlready:'That item is already in your cart.', cartFull:'Your cart is full.',
    close:'Close', results:'results', noResults:'Nothing matches that. Try another word.',
    noResultsAll:'Nothing by that name in any category. The search covers every category, not just the open tab.',
    cart:'Your cart', notifs:'Notifications', yourItems:'In your cart', total:'Total',
    notifAll:'All notifications', notifSystem:'Notice', minAgo:'m', hourAgo:'h', dayAgo:'d', now:'now',
    notifsEmpty:'No new notifications.', loginCta:'Sign in',
    menu:'Menu', themeToLight:'Light mode', themeToDark:'Dark mode', langSwitch:'Change language'
  }
};

let lang = 'ar';
const t = (k) => (T[lang] && T[lang][k]) || T.ar[k] || k;
const nm = (o) => (lang === 'en' ? o.en : o.ar);
const ds = (o) => (lang === 'en' ? o.enD : o.arD);

/* ---------- state ---------- */
const me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
let coins = 0, gems = 0, xp = 0, inventory = {}, ownedThemes = {}, userName = '', userPic = '';
/* themes claimed under the old purchased_themes path, shown as owned here too.
   lastUser keeps the newest account snapshot so the two reads can land in any
   order and still merge into one ownership map. */
let legacyThemes = {};
let lastUser = null;
let cat = 'all', sort = 'default', query = '';
let cart = [];
let featured = null;
let notifs = [];
let pending = null;

/* ---------- theme + language ---------- */
function applyTheme() {
  const light = document.documentElement.getAttribute('data-theme') === 'light';
  $('themeBtn').innerHTML = '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-' + (light ? 'moon' : 'sun') + '"/></svg>';
  $('themeBtn').setAttribute('aria-label', t(light ? 'themeToDark' : 'themeToLight'));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', light ? '#F3F1FD' : '#0B0D14');
}
function toggleTheme() {
  const light = document.documentElement.getAttribute('data-theme') !== 'light';
  document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
  applyTheme();
}

function applyLang() {
  lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
  document.title = lang === 'en' ? 'Shop - Boss Rush' : 'المتجر - Boss Rush';
  document.querySelectorAll('[data-ar]').forEach((el) => {
    const v = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.placeholder = v;
    else el.textContent = v;
  });
  $('langBtn').textContent = lang === 'ar' ? 'EN' : 'AR';
  paintAria();
  $('sortLabel').textContent = t('sort' + ({ default:'Default', 'price-asc':'Asc', 'price-desc':'Desc', name:'Name' }[sort]));
  renderHero(); renderGrid(); renderCart(); renderNotifs(); paintUser();
}
/* the icon-only buttons carry their own accessible name, and it has to be in the
   page's language: the markup's Arabic aria-labels used to survive in English */
function paintAria() {
  const set = (id, key) => { const el = $(id); if (el) el.setAttribute('aria-label', t(key)); };
  set('menuBtn', 'menu');
  set('bellBtn', 'notifs');
  set('cartBtn', 'cart');
  set('langBtn', 'langSwitch');
  document.querySelectorAll('[data-close]').forEach((b) => b.setAttribute('aria-label', t('close')));
  applyTheme();
}
function toggleLang() {
  localStorage.setItem('lang', lang === 'ar' ? 'en' : 'ar');
  applyLang();
}

/* ---------- toasts ---------- */
/* which drawer is open, if any: the toast has to know, because on a phone the
   open drawer is the whole screen and a floating toast lands on the row it is
   announcing */
function openDrawerEl() {
  return [$('cartDrawer'), $('notifDrawer')].find((el) => el && el.classList.contains('is-on')) || null;
}
function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'shop-toast' + (kind === 'err' ? ' shop-toast--err' : '');
  el.innerHTML = '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-' + (kind === 'err' ? 'x' : 'check') + '"/></svg><span></span>';
  el.querySelector('span').textContent = msg;
  /* inside an open drawer the toast is a row of the drawer's own column, above
     its footer: it takes room instead of covering a cart row */
  const host = openDrawerEl();
  const foot = host && host.querySelector('.drawer-foot');
  if (host && foot) {
    el.classList.add('shop-toast--dock');
    host.insertBefore(el, foot);
  } else {
    $('toasts').appendChild(el);
  }
  setTimeout(() => el.remove(), 3200);
}

/* ---------- wallet / user ---------- */
function coinText(c) {
  if (c >= 1e12) return (c / 1e12).toFixed(1).replace('.0', '') + 'T';
  if (c >= 1e9) return (c / 1e9).toFixed(1).replace('.0', '') + 'B';
  if (c >= 1e6) return (c / 1e6).toFixed(1).replace('.0', '') + 'M';
  return fmt(c);
}
function levelOf(v) {
  const info = levelInfo(v);
  return { level: info.level, pct: Math.round(info.pct) };
}
function paintWallet() {
  $('coinValue').textContent = coinText(coins);
  $('coinPill').title = fmt(coins) + ' ' + t('coin');
  $('xpValue').textContent = coinText(xp);
  $('xpPill').title = fmt(xp) + ' XP';
}
function paintUser() {
  const lv = levelOf(xp);
  const name = me ? (userName || me) : t('guest');
  $('userName').textContent = name;
  $('userLvl').textContent = me ? (t('level') + ' ' + lv.level + ' · ' + lv.pct + '%') : t('signIn');
  $('userBar').style.width = me ? lv.pct + '%' : '0%';
  const ava = $('userAva');
  ava.innerHTML = userPic
    ? '<img src="' + userPic + '" alt="" loading="lazy">'
    : (name.charAt(0) || '?').toUpperCase();
  if (me) {
    const badge = document.createElement('span');
    badge.className = 'side-user-badge';
    badge.textContent = lv.level;
    ava.appendChild(badge);
  }
}

/* ---------- cards ---------- */
function chipOf(it) {
  if (it.cat === 'frames') {
    const map = { legendary:['rLegendary','shop-chip--gold'], epic:['rEpic',''], rare:['rRare',''] };
    const m = map[it.rarity] || ['rRare',''];
    return { text: t(m[0]), cls: m[1] };
  }
  const map = { assist:['catAssist',''], box:['catBox','shop-chip--gold'], boost:['catBoost',''], bundle:['catBundle','shop-chip--gold'] };
  const m = map[it.kind] || ['catAssist',''];
  return { text: t(m[0]), cls: m[1] };
}
function cardHTML(it) {
  const chip = chipOf(it);
  const owned = it.kind === 'frame' ? ownedThemes[it.id] === true : Number(inventory[it.id] || 0) > 0;
  const qty = Number(inventory[it.id] || 0);
  const buyLabel = it.kind === 'frame' && owned ? t('ownedOne') : (it.kind !== 'frame' && owned ? t('buyAgain') : t('buy'));
  const buyIcon = it.kind === 'frame' && owned ? 'check' : 'shopping-cart';
  const desc = it.cat === 'frames' ? (t({ legendary:'rLegendary', epic:'rEpic', rare:'rRare' }[it.rarity]) + (it.seasonal ? ' · ' + ds(it) : '')) : ds(it);
  return '' +
    '<article class="shop-card" data-id="' + it.id + '">' +
      '<div class="shop-card-art">' +
        '<img src="' + srcOf(it) + '" alt="" width="132" height="132" loading="lazy" decoding="async"' + artClass(it) + '>' +
        (it.kind !== 'frame' && qty > 0 ? '<span class="shop-own" title="' + t('owned') + '">×' + qty + '</span>' : '') +
        '<button type="button" class="shop-add" data-add="' + it.id + '" aria-label="' + t('addCart') + '" title="' + t('addCart') + '">' +
          '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-plus"/></svg></button>' +
      '</div>' +
      '<h3 class="shop-card-title">' + nm(it) + '</h3>' +
      '<p class="shop-card-desc">' + desc + '</p>' +
      '<div class="shop-card-meta">' +
        '<span class="shop-chip ' + chip.cls + '">' + chip.text + '</span>' +
        priceMarkup(it) +
      '</div>' +
      '<button type="button" class="shop-buy' + (it.kind === 'frame' && owned ? ' shop-buy--owned' : '') + '"' +
        ' data-buy="' + it.id + '"' + (it.kind === 'frame' && owned ? ' disabled' : '') + '>' +
        '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-' + buyIcon + '"/></svg>' + buyLabel + '</button>' +
    '</article>';
}
function visibleItems() {
  const q = query.trim().toLowerCase();
  /* a search looks at every category, the way card-shop.html does it: typing
     "box" with the Bundles tab open used to claim no such item existed, though
     five of them are on the shelf */
  let list = q ? ALL.slice() : ALL.filter((it) => (cat === 'all' || it.cat === cat));
  if (q) {
    list = list.filter((it) => (it.ar + ' ' + it.en + ' ' + (it.arD || '') + ' ' + (it.enD || '')).toLowerCase().includes(q));
  }
  const by = {
    default: () => 0,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => nm(a).localeCompare(nm(b), lang)
  }[sort];
  return sort === 'default' ? list : list.slice().sort(by);
}
function renderGrid() {
  const list = visibleItems();
  $('shopGrid').innerHTML = list.map(cardHTML).join('');
  /* the empty state has to say the search covered every category, or "nothing
     with that name" reads as a lie while five matching items sit in another tab */
  const emptyMsg = $('shopEmpty').querySelector('span');
  if (emptyMsg) emptyMsg.textContent = t(query.trim() ? 'noResultsAll' : 'noResults');
  $('shopEmpty').classList.toggle('is-on', list.length === 0);
  $('shopGrid').style.display = list.length ? '' : 'none';
}

/* ---------- featured bundle of the week ---------- */
const WEEK = 604800000;
function pickFeatured() {
  const bundles = ALL.filter((i) => i.kind === 'bundle');
  const slot = Math.floor(Date.now() / WEEK) % bundles.length;
  featured = bundles[slot];
  const end = (Math.floor(Date.now() / WEEK) + 1) * WEEK;
  return end;
}
let weekEnd = 0;
function renderHero() {
  if (!featured) return;
  $('heroTitle').textContent = nm(featured);
  $('heroSub').textContent = t('heroIncludes') + ' ' + ds(featured);
  paintHeroPrice();
  $('heroCta').setAttribute('data-buy', featured.id);
  tickClock();
}
function tickClock() {
  const left = Math.max(0, weekEnd - Date.now());
  const s = Math.floor(left / 1000);
  $('cdH').textContent = String(Math.floor(s / 3600)).padStart(2, '0');
  $('cdM').textContent = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  $('cdS').textContent = String(s % 60).padStart(2, '0');
  if (left === 0) { weekEnd = pickFeatured(); renderHero(); renderGrid(); }
}

/* ---------- cart ---------- */
const cartKey = () => 'shop_cart_' + (me || 'guest');
function loadCart() {
  try { cart = JSON.parse(localStorage.getItem(cartKey()) || '[]') || []; } catch (e) { cart = []; }
  cart = cart.filter((r) => BY_ID[r.id]).map((r) => ({ id: r.id, qty: Math.max(1, Math.min(99, Number(r.qty) || 1)) }));
}
function saveCart() { try { localStorage.setItem(cartKey(), JSON.stringify(cart)); } catch (e) {} }
function cartCount() { return cart.reduce((n, r) => n + r.qty, 0); }
function cartTotals() {
  const tot = { coins: 0, gems: 0 };
  cart.forEach((r) => {
    const it = BY_ID[r.id];
    tot[curOf(it)] += priceOf(it) * r.qty;
  });
  return tot;
}
/* a cart can hold a coin entry and a gem entry at once, so its total is one sum
   per currency rather than a single number */
function cartTotalText() {
  const tot = cartTotals();
  const parts = [];
  if (tot.coins > 0) parts.push(amountText(tot.coins, 'coins'));
  if (tot.gems > 0) parts.push(amountText(tot.gems, 'gems'));
  return parts.length ? parts.join(' + ') : amountText(0, 'coins');
}
function addToCart(id) {
  const row = cart.find((r) => r.id === id);
  if (row) { if (row.qty >= 99) return toast(t('cartFull'), 'err'); row.qty += 1; }
  else cart.push({ id, qty: 1 });
  saveCart(); renderCart(); paintCartDot();
  toast(t('addCart') + ' · ' + nm(BY_ID[id]));
}
function renderCart() {
  const dot = $('cartDot');
  const n = cartCount();
  dot.hidden = n === 0; dot.textContent = n;
  $('cartTotal').textContent = cart.length ? (rankFree() ? t('free') : cartTotalText()) : fmt(0) + ' ' + t('coin');
  $('cartCheckout').disabled = cart.length === 0;
  $('cartCheckout').textContent = t('checkout');
  if (!cart.length) {
    $('cartBody').innerHTML = '<p class="shop-empty is-on" style="padding:26px 12px">' + t('emptyCart') + '</p>';
    return;
  }
  $('cartBody').innerHTML = cart.map((r) => {
    const it = BY_ID[r.id];
    return '<div class="cart-row" data-row="' + it.id + '">' +
      '<img src="' + srcOf(it) + '" alt="" loading="lazy">' +
      '<div class="info"><span class="name">' + nm(it) + '</span>' +
      '<span class="unit">' + priceText(it) + '</span></div>' +
      '<div class="qty"><button type="button" data-step="-1" aria-label="-" ><svg class="pt-i" aria-hidden="true"><use href="#pt-ico-minus"/></svg></button>' +
      '<span>' + r.qty + '</span>' +
      '<button type="button" data-step="1" aria-label="+"><svg class="pt-i" aria-hidden="true"><use href="#pt-ico-plus"/></svg></button></div>' +
      '</div>';
  }).join('');
}
function paintCartDot() {
  const n = cartCount();
  const dot = $('cartDot');
  dot.hidden = n === 0; dot.textContent = n;
}
function stepCart(id, dir) {
  const row = cart.find((r) => r.id === id);
  if (!row) return;
  /* the same 99 ceiling addToCart enforces, so + in the cart cannot pass it */
  if (dir > 0 && row.qty >= 99) return toast(t('cartFull'), 'err');
  row.qty += dir;
  if (row.qty < 1) cart = cart.filter((r) => r.id !== id);
  saveCart(); renderCart();
}

/* ---------- notifications ---------- */
function relTime(ms) {
  const d = Date.now() - Number(ms || 0);
  if (!ms || d < 60000) return t('now');
  const one = (n, unit) => (lang === 'en' ? n + ' ' + unit + ' ago' : 'قبل ' + n + ' ' + unit);
  if (d < 3600000) { const n = Math.floor(d / 60000); return one(n, lang === 'en' ? 'min' : (n === 1 ? 'دقيقة' : 'دقائق')); }
  if (d < 86400000) { const n = Math.floor(d / 3600000); return one(n, lang === 'en' ? 'h' : (n === 1 ? 'ساعة' : 'ساعات')); }
  const n = Math.floor(d / 86400000);
  return one(n, lang === 'en' ? 'd' : (n === 1 ? 'يوم' : 'أيام'));
}
const clean = (v) => String(v == null ? '' : v).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '').trim();
function renderNotifs() {
  const list = notifs.slice().sort((a, b) => (b.time || 0) - (a.time || 0)).slice(0, 6);
  const unread = notifs.filter((n) => !n.read).length;
  const dot = $('bellDot');
  dot.hidden = unread === 0; dot.textContent = unread > 9 ? '9+' : unread;
  if (!list.length) {
    $('notifBody').innerHTML = '<p class="shop-empty is-on" style="padding:26px 12px">' + t('notifsEmpty') + '</p>';
    return;
  }
  $('notifBody').innerHTML = list.map((n) => {
    return '<div class="notif-row">' +
      '<span class="ico"><svg class="pt-i" aria-hidden="true"><use href="#pt-ico-' + (n.type === 'warning' || n.type === 'error' ? 'bell' : 'ticket') + '"/></svg></span>' +
      '<div class="txt"><span class="t">' + (clean(n.title) || t('notifSystem')) + '</span>' +
      (clean(n.message) ? '<span class="b">' + clean(n.message) + '</span>' : '') +
      '<span class="when">' + relTime(n.time) + '</span></div></div>';
  }).join('');
}

/* ---------- rank-aware price ----------
   Owner pays nothing; Admin, Manager, Partner, Builder and Tester pay half.
   pricing.js applies the multiplier to the base price, so an item already on
   discount is halved again. The rank discounts the price in whichever currency
   the item is priced in, and no price ever goes up. */
function basePriceOf(it) {
  const base = Number(it && it.price) || 0;
  return window.PTPricing ? window.PTPricing.price(base, window.PTPricing.cached().value) : base;
}

/* the Neon Hacker pays 10% less; every price on the page and at checkout goes
   through this one function, so the label and the charge cannot disagree */
function priceOf(it) {
  const base = basePriceOf(it);
  if (window.PTPerks && window.PTPerks.perk && window.PTPerks.perk() && window.PTPerks.perk().shopDiscount) {
    return window.PTPerks.shopPrice(base);
  }
  return base;
}

/* pricing.js resolves the account's ranks with one fetch and fires
   'pt:rankready' when they land. Every card is painted before that, so until
   it fires the page is showing the un-ranked price. These helpers read the
   cached rank at paint time, and paintPrices() repaints everything once the
   rank arrives. A rank that pays nothing reads as "free", never as "0". */
function rankFree() {
  return !!(window.PTPricing && typeof window.PTPricing.isFree === 'function' &&
    window.PTPricing.isFree(window.PTPricing.cached().value));
}

/* a price of zero is free to the buyer whatever made it zero: an owner rank,
   or a catalogue entry priced at 0 in its own currency. The label has to say
   مجانًا, never "0 عملة" or "0 جوهرة". */
function isFreePrice(it) { return rankFree() || priceOf(it) === 0; }

/* ---------- which currency an entry is priced in ----------
   An entry is priced in coins unless it names cur:'gems'. Gems are the premium
   currency (users_data/<user>/gems), so a gem item is charged, shown and
   balanced in gems - on the card, in the buy dialog and in the cart - and no
   coin price of it is ever painted. Every other entry stays coins. */
const curOf = (it) => (it && it.cur === 'gems' ? 'gems' : 'coins');
const unitOf = (it) => t(curOf(it) === 'gems' ? 'gem' : 'coin');
const icoOf = (it) => (curOf(it) === 'gems' ? 'gem' : 'coin');
const balanceOf = (it) => (curOf(it) === 'gems' ? gems : coins);
const amountText = (n, cur) => fmt(n) + ' ' + t(cur === 'gems' ? 'gem' : 'coin');
/* the coin rows print the header's own label, not a second compact one: the
   header and the buy dialog used to disagree (998,519 above, 999K in the
   dialog), so "after purchase" read the same as "your balance" for anything
   under about a thousand coins. coinText prints the exact grouped number below
   a million and the same T/B/M label above it, on both. The gems row keeps its
   own plain number, so the two currencies stay two treatments. */
const coinAmountText = (n) => coinText(n) + ' ' + t('coin');

function priceMarkup(it) {
  if (isFreePrice(it)) return '<span class="shop-price">' + t('free') + '</span>';
  const gem = curOf(it) === 'gems';
  return '<span class="shop-price' + (gem ? ' shop-price--gem' : '') + '">' +
    '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-' + icoOf(it) + '"/></svg>' +
    fmt(priceOf(it)) + '<span class="cur">' + unitOf(it) + '</span></span>';
}
function priceText(it) { return isFreePrice(it) ? t('free') : amountText(priceOf(it), curOf(it)); }
/* the dialog's price row: the gem entry carries its currency icon in front of
   the price, and every other entry keeps the plain text row it has always had */
function priceIconHTML(it) {
  if (isFreePrice(it)) return t('free');
  if (curOf(it) !== 'gems') return amountText(priceOf(it), 'coins');
  return '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-gem"/></svg>' +
    amountText(priceOf(it), 'gems');
}
function paintHeroPrice() {
  if (!featured) return;
  const free = isFreePrice(featured);
  const gem = curOf(featured) === 'gems';
  $('heroPrice').innerHTML = (!free && gem ? '<svg class="pt-i" aria-hidden="true"><use href="#pt-ico-gem"/></svg>' : '') +
    (free ? t('free') : fmt(priceOf(featured)));
  const cur = $('heroPrice').parentElement.querySelector('.cur');
  if (cur) {
    cur.textContent = gem ? t('gem') : t('coin');
    cur.style.display = free ? 'none' : '';
  }
}
/* repaint every price on the page in place, once the rank is known */
function paintPrices() {
  document.querySelectorAll('.shop-card').forEach((card) => {
    const it = BY_ID[card.getAttribute('data-id')];
    const el = card.querySelector('.shop-price');
    if (!it || !el) return;
    const box = document.createElement('span');
    box.innerHTML = priceMarkup(it);
    if (box.firstElementChild) el.replaceWith(box.firstElementChild);
  });
  paintHeroPrice();
  document.querySelectorAll('#cartBody .cart-row').forEach((row) => {
    const it = BY_ID[row.getAttribute('data-row')];
    const unit = row.querySelector('.unit');
    if (it && unit) unit.textContent = priceText(it);
  });
  $('cartTotal').textContent = cart.length ? (rankFree() ? t('free') : cartTotalText()) : fmt(0) + ' ' + t('coin');
  if (pending) fillModal(pending);
  paintWallet();
}
window.addEventListener('pt:rankready', paintPrices);

/* ---------- buying ---------- */
/* Gems are the premium currency, so they get their own spender. Same shape as
   features/coin-spend.js - answer the SDK's cold first call, then let the
   server value be the real guard - but against users_data/<user>/gems, and it
   reads and writes gems only: a gem purchase never touches the coin balance. */
async function spendGems(user, amount) {
  const who = String(user || '').trim().toLowerCase();
  const cost = Math.floor(Number(amount));
  if (!who || !(cost > 0)) return { ok: false, reason: 'bad-amount', balance: 0 };

  const path = 'users_data/' + who + '/gems';

  const warm = await get(ref(db, path)).catch(() => null);
  const balance = Number(warm && warm.val()) || 0;
  if (balance < cost) return { ok: false, reason: 'insufficient', balance };

  let calls = 0;
  let res;
  try {
    res = await runTransaction(ref(db, path), (cur) => {
      if (cur === null) {
        return calls++ === 0 ? balance - cost : undefined;
      }
      const now = Number(cur) || 0;
      if (now < cost) { return; }        // the server says no: abort for real
      return now - cost;
    });
  } catch (e) {
    return { ok: false, reason: 'race', balance };
  }

  if (!res || !res.committed) { return { ok: false, reason: 'race', balance }; }
  return { ok: true, balance: Number(res.snapshot && res.snapshot.val()) || 0 };
}

async function purchase(it) {
  if (!me) throw new Error('login');
  /* one shared spend per currency: it answers the SDK's cold first call, so a
     purchase on a page that is not listening to the balance still goes through */
  const price = priceOf(it);
  const gem = curOf(it) === 'gems';
  if (price > 0) {
    const paid = gem ? await spendGems(me, price) : await spendCoins(me, price);
    if (!paid.ok) throw new Error(gem ? 'insufficient-gems' : 'insufficient');
  }
  /* price 0 is a rank that pays nothing - nothing to charge, so nothing to spend */
  if (it.kind === 'frame') {
    await update(ref(db, 'users_data/' + me + '/ownedThemes'), { [it.id]: true });
  } else {
    await runTransaction(ref(db, 'users_data/' + me + '/inventory/' + it.id), (c) => Number(c || 0) + 1);
  }
  /* what the item itself carries, credited only after it has been paid for and
     granted - the same inventory entry as before, plus its coins */
  if (it.grant && Number(it.grant.coins) > 0) {
    await runTransaction(ref(db, 'users_data/' + me + '/coins'), (c) => Number(c || 0) + Number(it.grant.coins));
  }
  /* a bundle's contents: one inventory row per item it promises, at the same
     path the quiz helper panel reads, so the parts really are in the account */
  if (Array.isArray(it.grants)) {
    for (const g of it.grants) {
      const qty = Math.max(1, Math.floor(Number(g && g.qty) || 1));
      if (!g || !g.id) continue;
      await runTransaction(ref(db, 'users_data/' + me + '/inventory/' + g.id), (c) => Number(c || 0) + qty);
    }
  }
}

/* the dialog is only a dialog while it is open: closed it keeps aria-hidden and
   inert, so nothing in it is reachable by Tab or by a screen reader, and while it
   is open Tab cycles inside it instead of walking off into the page behind */
let lastFocus = null;
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function modalFocusables() {
  const m = $('buyModal');
  if (!m) return [];
  return Array.from(m.querySelectorAll(FOCUSABLE)).filter((n) => n.getClientRects().length > 0);
}
function openModal(it) {
  if (!me) return toast(t('loginFirst'), 'err');
  pending = it;
  fillModal(it);
  lastFocus = document.activeElement;
  const m = $('buyModal');
  m.removeAttribute('inert');
  m.setAttribute('aria-hidden', 'false');
  m.classList.add('is-on');
  $('buyOk').focus();
}
function fillModal(it) {
  $('buyArt').src = srcOf(it);
  $('buyName').textContent = nm(it);
  $('buyDesc').textContent = it.cat === 'frames' ? (t({ legendary:'rLegendary', epic:'rEpic', rare:'rRare' }[it.rarity]) + (it.seasonal ? ' · ' + ds(it) : '')) : ds(it);
  const price = priceOf(it);
  const bal = balanceOf(it);
  $('buyPrice').innerHTML = priceIconHTML(it);
  $('buyPrice').className = curOf(it) === 'gems' ? 'gold is-gem' : 'gold';
  $('buyBalance').textContent = curOf(it) === 'gems' ? amountText(bal, 'gems') : coinAmountText(bal);
  const after = bal - price;
  const afterEl = $('buyAfter');
  afterEl.textContent = after >= 0 ? (curOf(it) === 'gems' ? amountText(after, 'gems') : coinAmountText(after)) : t(curOf(it) === 'gems' ? 'gemsNotEnough' : 'notEnough');
  afterEl.className = after >= 0 ? '' : 'warn';
  $('buyOk').disabled = after < 0;
  $('buyOk').textContent = t('confirm');
  $('buyCancel').textContent = t('cancel');
}
function closeModal() {
  const m = $('buyModal');
  m.classList.remove('is-on');
  m.setAttribute('aria-hidden', 'true');
  m.setAttribute('inert', '');
  pending = null;
  if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
    lastFocus.focus();
  }
  lastFocus = null;
}
function trapModalFocus(e) {
  if (e.key !== 'Tab') return;
  const m = $('buyModal');
  if (!m || !m.classList.contains('is-on')) return;
  const items = modalFocusables();
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const inside = m.contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
}
async function confirmBuy() {
  if (!pending) return;
  const it = pending;
  const ok = $('buyOk');
  ok.disabled = true;
  try {
    await purchase(it);
    toast(t('bought') + ' · ' + nm(it));
    closeModal();
  } catch (e) {
    ok.disabled = false;
    toast(e && e.message === 'insufficient-gems' ? t('gemsNotEnough')
      : e && e.message === 'insufficient' ? t('notEnough') : t('err'), 'err');
  }
}
async function checkoutCart() {
  if (!me) return toast(t('loginFirst'), 'err');
  if (!cart.length) return;
  const tot = cartTotals();
  if (coins < tot.coins) return toast(t('notEnough'), 'err');
  if (gems < tot.gems) return toast(t('gemsNotEnough'), 'err');
  const btn = $('cartCheckout');
  btn.disabled = true;
  let done = 0;
  try {
    for (const row of cart.slice()) {
      const it = BY_ID[row.id];
      if (it.kind === 'frame' && ownedThemes[it.id]) continue;
      for (let i = 0; i < row.qty; i++) { await purchase(it); done++; }
    }
    cart = [];
    saveCart(); renderCart();
    toast(t('boughtMany') + ' · ' + done);
    closeDrawers();
  } catch (e) {
    toast(e && e.message === 'insufficient-gems' ? t('gemsNotEnough')
      : e && e.message === 'insufficient' ? t('notEnough') : t('err'), 'err');
    btn.disabled = false;
  }
}

/* ---------- drawers / sidebar ---------- */
function openDrawer(which) {
  closeDrawers();
  const el = which === 'cart' ? $('cartDrawer') : $('notifDrawer');
  el.classList.add('is-on');
  el.setAttribute('aria-hidden', 'false');
  $('scrim').classList.add('is-on');
  syncDrawerState();
  const first = el.querySelector('button, a');
  if (first) first.focus();
}
function closeDrawers() {
  [$('cartDrawer'), $('notifDrawer')].forEach((el) => { el.classList.remove('is-on'); el.setAttribute('aria-hidden', 'true'); });
  $('shopSide').classList.remove('is-on');
  $('scrim').classList.remove('is-on');
  syncDrawerState();
}
/* the season's switch floats above every layer and sits in the corner the open
   drawer reaches, so the page tells it when a drawer is up (shop.css hides it
   then). The same call carries a live toast across: a toast raised while the
   page was clear is moved into the drawer that opens on top of it, and back out
   when the drawer closes, so it is never sitting on a cart row. */
function syncDrawerState() {
  const host = openDrawerEl();
  const foot = host && host.querySelector('.drawer-foot');
  document.documentElement.classList.toggle('shop-drawer-open', !!host || $('shopSide').classList.contains('is-on'));
  document.querySelectorAll('.shop-toast').forEach((el) => {
    if (host && foot) {
      if (el.parentElement !== host) {
        el.classList.add('shop-toast--dock');
        host.insertBefore(el, foot);
      }
    } else if (el.classList.contains('shop-toast--dock')) {
      el.classList.remove('shop-toast--dock');
      $('toasts').appendChild(el);
    }
  });
}

/* ---------- wiring ---------- */
$('themeBtn').addEventListener('click', toggleTheme);
$('langBtn').addEventListener('click', toggleLang);
$('menuBtn').addEventListener('click', () => {
  $('shopSide').classList.toggle('is-on');
  $('scrim').classList.toggle('is-on', $('shopSide').classList.contains('is-on'));
  syncDrawerState();
});
$('cartBtn').addEventListener('click', () => openDrawer('cart'));
$('bellBtn').addEventListener('click', () => openDrawer('notif'));
$('scrim').addEventListener('click', closeDrawers);
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeDrawers));

$('searchInput').addEventListener('input', (e) => { query = e.target.value || ''; renderGrid(); });

$('shopTabs').addEventListener('click', (e) => {
  const b = e.target.closest('.shop-tab');
  if (!b) return;
  cat = b.getAttribute('data-cat');
  document.querySelectorAll('.shop-tab').forEach((x) => {
    const on = x === b;
    x.classList.toggle('is-active', on);
    x.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  renderGrid();
});

const sortBtn = $('sortBtn'), sortMenu = $('sortMenu');
sortBtn.addEventListener('click', () => {
  const open = sortMenu.hidden;
  sortMenu.hidden = !open;
  sortBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
});
sortMenu.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sort]');
  if (!b) return;
  sort = b.getAttribute('data-sort');
  sortMenu.querySelectorAll('[role="option"]').forEach((o) => o.setAttribute('aria-selected', o === b ? 'true' : 'false'));
  const map = { default:'sortDefault', 'price-asc':'sortAsc', 'price-desc':'sortDesc', name:'sortName' };
  $('sortLabel').textContent = t(map[sort]);
  $('sortLabel').removeAttribute('data-ar');
  $('sortLabel').removeAttribute('data-en');
  sortMenu.hidden = true;
  sortBtn.setAttribute('aria-expanded', 'false');
  renderGrid();
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.shop-sort')) { sortMenu.hidden = true; sortBtn.setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', trapModalFocus);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('buyModal').classList.contains('is-on')) closeModal();
  else closeDrawers();
});

$('shopGrid').addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) { addToCart(add.getAttribute('data-add')); return; }
  const buy = e.target.closest('[data-buy]');
  if (buy && !buy.disabled) openModal(BY_ID[buy.getAttribute('data-buy')]);
});
$('heroCta').addEventListener('click', (e) => {
  const id = e.currentTarget.getAttribute('data-buy');
  if (id && BY_ID[id]) openModal(BY_ID[id]);
});
$('cartBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-step]');
  if (!b) return;
  const row = e.target.closest('[data-row]');
  stepCart(row.getAttribute('data-row'), Number(b.getAttribute('data-step')));
});
$('cartCheckout').addEventListener('click', checkoutCart);
$('buyCancel').addEventListener('click', closeModal);
$('buyOk').addEventListener('click', confirmBuy);
$('buyModal').addEventListener('click', (e) => { if (e.target === $('buyModal')) closeModal(); });

/* ---------- firebase ---------- */
if (me) {
  onValue(ref(db, 'users_data/' + me), (snap) => {
    const d = snap.val() || {};
    coins = Number(d.coins || 0);
    gems = Number(d.gems || 0);
    xp = Number(d.xp || 0);
    inventory = d.inventory || {};
    lastUser = d;
    ownedThemes = Object.assign({}, legacyThemes, d.ownedThemes || {});
    userName = d.displayName || d.username || d.name || '';
    userPic = (typeof d.profilePic === 'string' && /^https?:/.test(d.profilePic)) ? d.profilePic : '';
    paintWallet(); paintUser(); renderGrid(); renderCart();
    /* a live balance change repaints the open dialog's after-line too */
    if (pending) fillModal(pending);
  }, (err) => console.error('[shop] users_data', err));

  onValue(ref(db, 'user_notifications/' + me), (snap) => {
    const v = snap.val() || {};
    notifs = Object.keys(v).map((id) => Object.assign({ id: id }, v[id] || {}));
    renderNotifs();
  }, (err) => console.error('[shop] notifications', err));
}

/* ---------- boot ---------- */
/* a theme claimed before the season pass wrote users_data/<user>/ownedThemes is
   still the player's, and a theme that arrived through a trade lives in
   purchased_themes: read both records, write nothing */
if (me) {
  ownedThemesFor(db, ref, get, me).then((themes) => {
    legacyThemes = themes || {};
    ownedThemes = Object.assign({}, legacyThemes, (lastUser && lastUser.ownedThemes) || {});
    renderGrid(); renderCart();
  }).catch(() => {});
}

applyTheme();
loadCart();
weekEnd = pickFeatured();
paintWallet();
paintUser();
applyLang();
renderCart();
/* if pricing.js already resolved the rank before this module finished booting,
   the event will not fire again - paint once with whatever is cached */
paintPrices();
setInterval(tickClock, 1000);
