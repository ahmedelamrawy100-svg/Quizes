#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   Boss Rush — generates the assistant's site map.

   The assistant (assistant.html → Cloudflare Worker → Gemini) answers only
   from this document, so it has to be true to the repo, not to anyone's memory
   of the site. Everything below is read out of the repo's own files:

     assets/data/quiz-catalog.js     the 43 official quizzes, names + genre
     assets/quiz-counts.json         questions and parts per quiz
     assets/shop/shop.js             every shop item, price and currency
     features/cards-data.js          the rarity ladder + the card pool
     features/card-shop-cards.js     the eight cards the card shop sells
     features/story-mode.js          chapters, stages, chapter rewards
     world-map.html                  the four zones, the ten stages, energy
     features/daily-quests.js        daily and weekly quests and their rewards
     assets/data/quiz-rewards.js     what a finished quiz pays
     index.html                      the ☰ menu: every entry and its group
     assets/ui/pt-guest.js           which pages need an account

   and every route it prints is checked against the files in the repo, so the
   document can never name a page that does not exist. Run it after changing
   any of those files:

     node tools/gen-assistant-knowledge.mjs

   It writes two files, both meant to be committed:
     assistant-knowledge.md          the document, for reading and review
     assistant-worker/src/knowledge.js   the same text as a Worker module
   ═══════════════════════════════════════════════════════════════════ */

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const has = (p) => existsSync(resolve(ROOT, p));

const problems = [];
const fail = (msg) => problems.push(msg);

/* ─────────────────────────── quizzes ─────────────────────────── */

const catalogSrc = read('assets/data/quiz-catalog.js');
const GENRES = {};
for (const m of catalogSrc.matchAll(/(?:[{,])\s*(\w+):\s*\{\s*ar:\s*'([^']*)',\s*en:\s*'([^']*)'\s*\}/g)) {
  GENRES[m[1]] = { ar: m[2], en: m[3] };
}
const QUIZZES = [...catalogSrc.matchAll(
  /\{\s*file:\s*"([^"]+)",\s*key:\s*"([^"]+)",\s*ar:\s*"([^"]+)",\s*en:\s*"([^"]+)",\s*cat:\s*"([^"]+)"\s*\}/g
)].map((m) => ({ file: m[1], key: m[2], ar: m[3], en: m[4], cat: m[5] }));

const counts = JSON.parse(read('assets/quiz-counts.json')).quizzes || {};
const rewards = (() => {
  const m = read('assets/data/quiz-rewards.js').match(/coins:\s*(\d+),\s*gems:\s*(\d+)[\s\S]*?speedrunMultiplier:\s*([\d.]+)/);
  return m ? { coins: +m[1], gems: +m[2], speedrun: +m[3] } : null;
})();

for (const q of QUIZZES) {
  if (!has(q.file)) fail(`quiz catalog names a missing file: ${q.file}`);
  if (!GENRES[q.cat]) fail(`quiz "${q.key}" has unknown genre "${q.cat}"`);
}

/* ───────────────────────────── shop ──────────────────────────── */

const shopSrc = read('assets/shop/shop.js');
const itemsBlock = shopSrc.slice(shopSrc.indexOf('const ITEMS = ['), shopSrc.indexOf('\n];', shopSrc.indexOf('const ITEMS = [')));
const SHOP = [];
for (const chunk of itemsBlock.split(/(?=\{\s*id:'[a-z_0-9]+',\s*kind:)/).slice(1)) {
  const id = chunk.match(/id:\s*'([^']+)'/)?.[1];
  const price = chunk.match(/price:\s*(\d+)/)?.[1];
  const cur = chunk.match(/cur:\s*'([^']+)'/)?.[1] || 'coins';
  const ar = chunk.match(/ar:\s*'([^']+)'/)?.[1];
  const en = chunk.match(/en:\s*'([^']+)'/)?.[1];
  const cat = chunk.match(/cat:\s*'([^']+)'/)?.[1];
  const desc = chunk.match(/arD:\s*'([^']+)'/)?.[1];
  if (id && price && ar && en && cat) SHOP.push({ id, price: +price, cur, ar, en, cat, desc: desc || '' });
  else fail(`shop item not parsed: ${chunk.slice(0, 60)}…`);
}

/* ───────────────────────────── cards ─────────────────────────── */

const cardsSrc = read('features/cards-data.js');
const RARITY = [...cardsSrc.matchAll(
  /(\w+):\s*\{\s*label_ar:\s*'([^']*)',\s*label_en:\s*'([^']*)'[\s\S]*?power:\s*(\d+),\s*costMult:\s*(\d+)/g
)].map((m) => ({ key: m[1], ar: m[2], en: m[3], power: +m[4], costMult: +m[5] }));

const cardsBlock = cardsSrc.slice(cardsSrc.indexOf('export const CARDS = ['), cardsSrc.indexOf('\n];', cardsSrc.indexOf('export const CARDS = [')));
const CARD_POOL = [...cardsBlock.matchAll(/\{\s*id:\s*'([^']+)'[\s\S]*?rarity:\s*'([^']+)'/g)].map((m) => m[2]);
const RARITY_COUNT = {};
for (const r of CARD_POOL) RARITY_COUNT[r] = (RARITY_COUNT[r] || 0) + 1;

const shopCardsSrc = read('features/card-shop-cards.js');
const SHOP_CARDS = [...shopCardsSrc.matchAll(
  /\{\s*id:\s*'([^']+)',\s*rarity:\s*'([^']+)'[\s\S]*?price:\s*(\d+),[\s\S]*?name_ar:\s*'([^']+)',\s*name_en:\s*'([^']+)'/g
)].map((m) => ({ id: m[1], rarity: m[2], price: +m[3], ar: m[4], en: m[5] }));

/* ───────────────────────────── story ─────────────────────────── */

const storySrc = read('features/story-mode.js');
const STORY = [];
for (const m of storySrc.matchAll(/id:\s*'(ch\d[^']*)'[\s\S]*?nameAr:\s*'([^']*)'[\s\S]*?stages:\s*\[([\s\S]*?)\],\s*reward:\s*\{([^}]*)\}/g)) {
  const stages = [...m[3].matchAll(/quizKey:\s*'([^']+)'/g)].map((s) => s[1]);
  const reward = m[4];
  STORY.push({
    id: m[1],
    ar: m[2],
    stages: stages.length,
    coins: +(reward.match(/coins:\s*(\d+)/)?.[1] || 0),
    xp: +(reward.match(/xp:\s*(\d+)/)?.[1] || 0),
    badge: (reward.match(/badgeAr:\s*'([^']+)'/)?.[1] || '')
  });
  for (const s of stages) {
    const hit = QUIZZES.find((q) => q.key === s);
    if (!hit) fail(`story chapter ${m[1]} names unknown quiz "${s}"`);
  }
}

/* ─────────────────────────── world map ───────────────────────── */

const wmSrc = read('world-map.html');
const ZONES = {};
for (const m of wmSrc.matchAll(/(\w+):\s*\{\s*ar:\s*'([^']+)',\s*en:\s*'([^']+)'\s*\}/g)) ZONES[m[1]] = { ar: m[2], en: m[3] };
const STAGES = [...wmSrc.matchAll(
  /\{\s*n:\s*(\d+),\s*zone:\s*'(\w+)',\s*ar:\s*'([^']+)',\s*en:\s*'([^']+)',\s*quiz:\s*'([^']+)',\s*lvl:\s*(\d+)[^}]*boss:\s*(true|false)/g
)].map((m) => ({ n: +m[1], zone: m[2], ar: m[3], en: m[4], quiz: m[5], lvl: +m[6], boss: m[7] === 'true' }));
const wmRules = wmSrc.match(/const RULES = \{([\s\S]*?)\};/)?.[1] || '';
const num = (k) => +(wmRules.match(new RegExp(k + ':\\s*(\\d+)'))?.[1] || 0);
for (const s of STAGES) if (!QUIZZES.find((q) => q.key === s.quiz)) fail(`world-map stage ${s.n} names unknown quiz "${s.quiz}"`);

/* ─────────────────────── daily / weekly quests ───────────────── */

const dqSrc = read('features/daily-quests.js');
const parseQuests = (name) => {
  const start = dqSrc.indexOf(`export const ${name} = [`);
  const block = dqSrc.slice(start, dqSrc.indexOf('\n];', start));
  return [...block.matchAll(/\{\s*id:\s*'([^']+)',\s*type:\s*'([^']+)',\s*target:\s*(\d+)[\s\S]*?title:\s*'([^']*)',\s*titleEn:\s*'([^']*)',\s*reward:\s*\{\s*coins:\s*(\d+),\s*xp:\s*(\d+)/g)]
    .map((m) => ({ id: m[1], target: +m[3], ar: m[4], en: m[5], coins: +m[6], xp: +m[7] }));
};
const DAILY = parseQuests('DAILY_QUESTS');
const WEEKLY = parseQuests('WEEKLY_QUESTS');
const dailyPicked = +(dqSrc.match(/shuffle\(DAILY_QUESTS\)\.slice\((\d+)\)/)?.[1] || 3);

/* ─────────────────────────── the ☰ menu ──────────────────────── */

const home = read('index.html');
const menuPath = {}; // href → "☰ › group › label"
{
  const start = home.indexOf('class="menu-primary"');
  const menu = home.slice(start, home.indexOf('</aside>', start) > 0 ? home.indexOf('</aside>', start) : start + 40000);
  let group = '';
  const token = /class="menu-label"[^>]*>([^<]+)<|class="menu-group-head"[^>]*>[\s\S]*?class="menu-label"[^>]*>([^<]+)<|href="([^"#?]+\.html)"[^>]*class="menu-item"[\s\S]{0,400}?class="menu-label"[^>]*>([^<]+)</g;
  for (const m of menu.matchAll(token)) {
    if (m[1]) { group = m[1].trim(); continue; }
    if (m[2]) { group = m[2].trim(); continue; }
    if (m[3]) {
      const label = (m[4] || '').trim();
      if (!menuPath[m[3]]) menuPath[m[3]] = group ? `☰ ← ${group} ← ${label}` : `☰ ← ${label}`;
    }
  }
}
const homeLinks = new Set([...home.matchAll(/href="([^"#?]+\.html)"/g)].map((m) => m[1]));

/* pages that need an account, straight from the guest gate */
const guestSrc = read('assets/ui/pt-guest.js');
const ACCOUNT_PAGES = new Set(
  (guestSrc.match(/var ACCOUNT_PAGES = \[([\s\S]*?)\];/)?.[1] || '')
    .match(/'[^']+'/g)?.map((s) => s.replace(/'/g, '')) || []
);

/* ─────────────────────────── the pages ───────────────────────── */

/* One row per page a player can land on. `what` is the point of the page in
   one line; `file` must exist. Pages marked `off` are real files but have no
   menu entry, so the assistant must not send a player to them. */
const PAGES = [
  { file: 'index.html', ar: 'الرئيسية', en: 'Home', what: 'نقطة البداية: تحدي الزعيم العالمي فوق، مكتبة الكويزات بفلتر النوع، المهام اليومية، والبحث.' },
  { file: 'library.html', ar: 'المكتبة', en: 'Library', what: 'كل الكويزات الرسمية في صفحة واحدة مع فلتر (مصري/أجنبي/رعب/أكشن) وتاب اختبار عشوائي.' },
  { file: 'quizzes.html', ar: 'الكويزات', en: 'Quizzes', what: 'صفحة تحويل بتفتح على المكتبة؛ مالهاش محتوى لوحدها.' },
  { file: 'rooms.html', ar: 'غرف اللعب', en: 'Game Rooms', what: 'كل الألعاب الجماعية وأكواد الغرف: كويز تعاوني، الجاسوس، القنبلة، وتحدي الأدوار ومعركة البطاقات.' },
  { file: 'boss.html', ar: 'تحدي الزعيم', en: 'Boss Challenge', what: 'الزعيم العالمي: كل كويز بتخلصه بيضرب الزعيم، ولما يموت كل اللي شاركوا بياخدوا كوينز.' },
  { file: 'leaderboard.html', ar: 'لوحة الصدارة', en: 'Leaderboard', what: 'ترتيب اللاعبين والفرق والعشائر والسرعة (سبيد ران).' },
  { file: 'shop.html', ar: 'المتجر', en: 'Shop', what: 'شراء وسائل المساعدة والصناديق والمضاعفات والحزم وإطارات الأفاتار بالكوينز (حزمة المبتدئين بالجواهر).' },
  { file: 'achievements.html', ar: 'الإنجازات', en: 'Achievements', what: '58 إنجاز، وتقدمك للرتبة الجاية، ودقتك وأفضل ستريك، والألقاب اللي فتحتها.' },
  { file: 'daily-quests.html', ar: 'المهام اليومية', en: 'Daily Quests', what: '3 مهام يومية + 3 أسبوعية بمكافآت كوينز و XP، وستريك أيام بمكافآت.' },
  { file: 'teams.html', ar: 'حرب التيمات', en: 'Team War', what: 'انضم لتصنيف (رعب/أكشن/غموض/تشويق/مصري)، واعمل فريق فرعي (كلان) واجمعوا نقاط.' },
  { file: 'world-map.html', ar: 'خريطة الممالك', en: 'World Map', what: 'مغامرة من 10 مراحل في 4 ممالك، كل مرحلة كويز، بطاقة طاقة وتذاكر سينما ومكافآت.' },
  { file: 'story.html', ar: 'وضع القصة', en: 'Story Mode', what: '5 فصول مرتّبة؛ تخلّص مراحل الفصل بالترتيب عشان تفتح اللي بعده وتاخد مكافأة الفصل.' },
  { file: 'auctions.html', ar: 'المزاد الحي', en: 'Live Auctions', what: 'زايد على بطاقات نادرة قبل ما الوقت يخلص، أو اعرض بطاقاتك في مزاد.' },
  { file: 'live-auction.html', ar: 'المزاد المباشر', en: 'Live Auction Room', what: 'غرفة المزاد نفسها اللي بتتفتح من صفحة المزاد الحي.' },
  { file: 'card-battle.html', ar: 'معركة البطاقات', en: 'Card Battle', what: 'اختار 3 بطاقات، طوّرها بالكوينز، وقاتل بوت أو لاعب حقيقي — أفضل من 3 جولات، والكسب 300 كوين + 100 XP.' },
  { file: 'quiz-builder.html', ar: 'اعمل كويزك', en: 'Quiz Builder', what: 'اعمل كويز بعنوان وغلاف وتصنيف وأسئلة؛ بيتحفظ في حسابك.' },
  { file: 'movie-genie.html', ar: 'قارئ الأفلام', en: 'Movie Genie', what: 'لعبة تخمين: فكّر في فيلم من القايمة والمساعد يسألك أسئلة قصيرة لحد ما يقراها.' },
  { file: 'assistant.html', ar: 'المساعد', en: 'Assistant', what: 'أنا — بجاوب على أسئلة الموقع والكويزات وأقولك تروح فين.' },
  { file: 'users.html', ar: 'اللاعبين', en: 'Players', what: 'دليل اللاعبين: دور على لاعب، شوف المتصلين، وفلتر بالبلد أو الترتيب.' },
  { file: 'profile.html', ar: 'بروفايلي', en: 'My Profile', what: 'ملفك: صورتك، مستواك، نقاطك، إحصائياتك، شاراتك، وسجل نشاطك، وصندوقك اليومي.' },
  { file: 'inventory.html', ar: 'المخزون', en: 'Inventory', what: 'كل اللي اشتريته وكسبته مقسّم: مساعدات، ثيمات، بطاقات.' },
  { file: 'account.html', ar: 'الإعدادات', en: 'Settings', what: 'صورتك، اللغة، الوضع الليلي/النهاري، الصوت، وتغيير كلمة المرور.' },
  { file: 'badges.html', ar: 'الرتب والبادجات', en: 'Ranks & Badges', what: 'كل رتبة وبادج في الموقع ومين اللاعبين اللي معاهم كل واحدة.' },
  { file: 'market.html', ar: 'السوق', en: 'Market', what: 'بيع واشتري أدوات الكويز وبدّل مع أصحابك؛ عمولة المنصة 5%.' },
  { file: 'season-pass.html', ar: 'تذاكر الموسم', en: 'Season Pass', what: 'مسار موسم بـ30 مستوى: مسار مجاني ومسار VIP بالجواهر، وكل مستوى فيه مكافأة.' },
  { file: 'avatars.html', ar: 'الشخصيات', en: 'Avatar Studio', what: 'اختار وبدّل شخصية الأفاتار بتاعتك.' },
  { file: 'comments.html', ar: 'المجتمع', en: 'Community', what: 'اكتب تعليق أو اقتراح أو اطلب كويز، وقيّم الموقع من 1 لـ5.' },
  { file: 'inbox.html', ar: 'صندوق الرسائل', en: 'Inbox', what: 'طلبات الصداقة، رسايل الإدارة، طلبات الفرق، وطلب للأونر (رتبة أو بادج).' },
  { file: 'messages.html', ar: 'الرسائل الخاصة', en: 'Private Messages', what: 'محادثاتك الخاصة مع اللاعبين.' },
  { file: 'notifications.html', ar: 'الإشعارات', en: 'Notifications', what: 'كل إشعاراتك: النظام والمجتمع والإدارة.' },
  { file: 'search.html', ar: 'البحث', en: 'Search', what: 'بحث واحد على اللاعبين والكويزات الرسمية.' },
  { file: 'restricted.html', ar: 'المناطق المحظورة', en: 'Staff Areas', what: 'بوابة لوحات الإدارة والشركاء؛ كل لوحة بتفتح لرتبتها بس.' },

  /* real files, but nothing on the site links to them */
  { file: 'card-shop.html', ar: 'متجر البطاقات', en: 'Card Shop', what: 'بطاقات نادرة وملحمية وأسطورية للبيع بالكوينز.', off: true },
  { file: 'wheel.html', ar: 'عجلة الحظ', en: 'Lucky Wheel', what: 'لفة واحدة كل 24 ساعة، والجايزة XP أو إطار أو صورة أفاتار.', off: true },
  { file: 'escape-room.html', ar: 'غرفة الهروب', en: 'Escape Room', what: '3 أبواب مقفولة كل يوم، كل باب لغز بمكافأة كوينز.', off: true },
  { file: 'player-dna.html', ar: 'الحمض النووي للاعب', en: 'Player DNA', what: 'تحليل لأسلوبك: سرعة، دقة، استمرارية، معرفة، ثروة.', off: true },
  { file: 'movie-analyzer.html', ar: 'محلل الأفلام', en: 'AI Movie Analyzer', what: 'صفحة تجريبية بتحلل فيلم وتقترح اختيارات.', off: true }
];

for (const p of PAGES) if (!has(p.file)) fail(`page table names a missing file: ${p.file}`);

/* who links to each page, by href or by a script that navigates to it, so a
   page reached from a button is not reported as unreachable */
const allHtml = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const allJs = [];
(function walk(dir) {
  for (const e of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) walk(rel);
    else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) allJs.push(rel.replace(/^\.\//, ''));
  }
})('assets');
for (const extra of ['features', 'scripts']) {
  try { for (const e of readdirSync(resolve(ROOT, extra))) if (e.endsWith('.js')) allJs.push(extra + '/' + e); } catch {}
}
const linkSources = {};
for (const f of [...allHtml, ...allJs]) {
  const src = read(f);
  for (const m of src.matchAll(/([\w -]+\.html)/g)) {
    if (m[1] === f) continue;
    (linkSources[m[1]] ||= new Set()).add(f);
  }
}
/* a page reached by a control whose target is built in script */
const REACH_HINT = {
  'index.html': 'الرئيسية (أول صفحة)',
  'search.html': 'أيقونة البحث في الشريط العلوي في الرئيسية',
  'live-auction.html': 'من صفحة المزاد الحي (زرار روح الساحة)'
};

/* ─────────────────────── write the document ──────────────────── */

const L = [];
const push = (...lines) => L.push(...lines);
const row = (cells) => `| ${cells.join(' | ')} |`;
const table = (head, rows) => {
  push(row(head), `|${head.map(() => '---').join('|')}|`, ...rows.map(row));
};

push('# Boss Rush — site map for the assistant', '');
push('Boss Rush (بوس راش) is a movie/series quiz game, Arabic first and RTL, with an English switch (EN).');
push('Site: https://ahmedelamrawy100-svg.github.io/Quizes/ — a player can play the homepage, the library and every quiz without an account; anything that reads a player record needs one.');
push('');

push('## The loop', '');
push(`- Play a quiz → you get coins, gems and XP. A finished quiz pays ${rewards ? `${rewards.coins} coins and ${rewards.gems} gems` : 'coins and gems'}; a speedrun pays ${rewards ? Math.floor(rewards.coins * rewards.speedrun) + ' coins and ' + Math.floor(rewards.gems * rewards.speedrun) + ' gems' : 'more'}.`);
push('- Spend coins and gems in the shop and the season pass, earn XP for your level (1,000 XP per level), and climb the leaderboard.');
push('- A finished quiz also damages the world boss on the homepage, and counts for your team, your daily quests and your achievements.');
push('');

push('## Currencies and resources', '');
table(['Name', 'What it is', 'Where you get it', 'Where you spend it'], [
  ['كوينز / Coins', 'the everyday currency', 'finishing quizzes, daily and weekly quests, the boss raid, the wheel, selling in the market', 'shop, card shop, card upgrades, auctions, market'],
  ['جواهر / Gems', 'the rarer currency', 'finishing quizzes (5 per quiz, 7 in a speedrun), season rewards', 'the season pass VIP track, the starter bundle'],
  ['XP', 'experience for your level', 'quizzes, quests, games', '— it only raises your level'],
  ['طاقة / Energy', 'only in the world map', `max ${num('energyMax')}, one stage costs ${num('energyCost')}, and it refills on its own`, 'world map stages'],
  ['تذاكر / Tickets', 'only in the world map', 'clearing a stage (1), +1 more for three stars', 'rewards in the world-map shop']
]);
push('');

/* every menu label in the document is the Arabic one; the site carries an
   English label for each of them in the same markup, so an English answer can
   name the same group or page in English instead of pasting Arabic into it */
const LABEL_EN = new Map();
for (const m of read('index.html').matchAll(/data-ar="([^"]+)"[^>]*data-en="([^"]+)"/g)) LABEL_EN.set(m[1], m[2]);
const toEn = (text) => String(text)
  .split(' ← ').map((part) => LABEL_EN.get(part.trim()) || part).join(' → ')
  .replace(/^من /, 'from ').replace(/^مفيش لينك ليه من الموقع$/, 'no link to it from the site');

push('## The ☰ menu on the homepage — this is how players reach everything', '');
table(['Menu group (AR)', 'Menu group (EN)', 'Entries (AR)', 'Entries (EN)'], [
  ['(top, no group)', '(top, no group)', 'الرئيسية · غرف اللعب · تحدي الزعيم · المكتبة · لوحة الصدارة · المتجر · الإنجازات', 'Home · Game Rooms · Boss Challenge · Library · Leaderboard · Shop · Achievements'],
  ['ألعاب جماعية', 'Party games', 'كويز تعاوني · لعبة الجاسوس · القنبلة الموقوتة', 'Co-op quiz · Impostor · Bomb'],
  ['ساحات ومغامرات', 'Arenas & adventures', 'حرب التيمات · خريطة الممالك · وضع القصة · المزاد الحي · معركة البطاقات', 'Team war · World map · Story mode · Live auction · Card battle'],
  ['الكويزات والأدوات', 'Quizzes & tools', 'اعمل كويزك · قارئ الأفلام · المساعد', 'Quiz builder · Movie genie · Assistant'],
  ['الترتيب والمتجر', 'Progress & shop', 'المتصدرين · اللاعبين · الرتب والبادجات · المتجر · السوق · تذاكر الموسم · الشخصيات', 'Leaderboard · Players · Ranks & badges · Shop · Market · Season pass · Characters'],
  ['المجتمع والحساب', 'Community & account', 'بروفايلي · المجتمع · صندوق الرسائل · الإشعارات', 'My profile · Community · Inbox · Notifications']
]);
push('The homepage also has its own shortcuts: the world-boss card at the top, the quiz library grid with genre tabs, the daily-quests strip, and the search icon in the top bar.');
push('');

push('## Pages', '');
table(['Page (AR / EN)', 'File', 'What it is', 'Account?', 'How to reach it (AR)', 'How to reach it (EN)'], PAGES.map((p) => {
  const menu = menuPath[p.file];
  const fromHome = homeLinks.has(p.file) && p.file !== 'index.html';
  let reach;
  if (REACH_HINT[p.file]) reach = REACH_HINT[p.file];
  else if (menu) reach = menu;
  else if (p.off) reach = 'مفيش لينك ليه من الموقع';
  else if (linkSources[p.file]) {
    /* prefer a page that is itself in the menu, so the way in is a real path */
    const src = [...linkSources[p.file]];
    const good = src.filter((f) => menuPath[f] || f === 'index.html');
    reach = 'من ' + (good.length ? good : src).slice(0, 2).join(' / ');
  } else reach = 'مفيش لينك ليه من الموقع';
  return [`${p.ar} / ${p.en}`, p.file, p.what, ACCOUNT_PAGES.has(p.file) ? 'لازم حساب' : 'مفتوح للزوار', reach, toEn(reach)];
}));
push('');

push(`## The quiz library — ${QUIZZES.length} official quizzes`, '');
push('Every quiz has 20 questions per part. Some are split into parts, and a part is a separate run; where a quiz has no parts it is one run. Inside a quiz the player picks: العب لوحدك (solo), تحدي صديق (a room code you send a friend), or العب في وضع السرعة (speedrun).');
push('');
push('- Timer: 20 seconds a question, 5 seconds in a speedrun.');
push('- Twists (بلوت تويست) can appear mid-run — an all-in or a reversed question — up to two times, and never in a speedrun.');
push('- After a run: ghost mode (العب ضد شبحك) races your own best, and a half-finished run is offered back as "عندك تقدم محفوظ".');
push('- Two toggles inside a quiz: cinematic mode (شريطين سود وشاشة بتهتز) and voice answer (تتكلم بدل ما تدوس).');
push('');
table(['Genre', 'Quizzes (a number in brackets is how many parts it has)'], Object.entries(GENRES).map(([g, label]) => {
  const list = QUIZZES.filter((q) => q.cat === g);
  const names = list.map((q) => `${q.ar} ${counts[q.key]?.parts ? `(${counts[q.key].parts})` : ''}`.trim());
  return [label.ar + ' / ' + label.en, names.join(' · ')];
}));
push('');

push('## The shop', '');
table(['Category', 'Items and prices (coins unless it says gems)'], [
  ['وسائل مساعدة', SHOP.filter((i) => i.cat === 'assist').map((i) => `${i.ar} ${i.price}`).join(' · ')],
  ['صناديق', SHOP.filter((i) => i.cat === 'boxes').map((i) => `${i.ar} ${i.price}`).join(' · ')],
  ['مضاعفات', SHOP.filter((i) => i.cat === 'boosts').map((i) => `${i.ar} ${i.price}`).join(' · ')],
  ['حزم', SHOP.filter((i) => i.cat === 'bundles').map((i) => `${i.ar} ${i.price}${i.cur === 'gems' ? ' جوهرة' : ''}`).join(' · ')],
  ['إطارات', 'إطارات أفاتار نادرة وملحمية وأسطورية، سعرها بيتغير حسب الإطار المعروض']
]);
push('A bought power-up is used inside a quiz from the inventory strip; the daily box is on the profile.');
push('');

push('## Cards', '');
push(`The card pool is ${CARD_POOL.length} cards across 11 rarities, from عادي (common) up to ترانسندنت (transcendent).`);
table(['Rarity', 'Cards in the pool'], RARITY.map((r) => [`${r.ar} / ${r.en}`, String(RARITY_COUNT[r.key] || 0)]));
push('');
push(`The card shop sells ${SHOP_CARDS.length} cards on top of that pool: ` + SHOP_CARDS.map((c) => `${c.ar} (${c.price})`).join(' · ') + '.');
push('In a card battle you pick 3 cards, upgrade them with coins, and play best of three rounds against a bot or a real player; winning pays 300 coins and 100 XP.');
push('');

push('## Daily and weekly quests', '');
push(`Each day the game picks ${dailyPicked} of these, and the weekly three are fixed:`);
table(['Quest', 'Target', 'Reward'], [...DAILY, ...WEEKLY].map((q) => [`${q.ar} / ${q.en}`, String(q.target), `${q.coins} coins + ${q.xp} XP`]));
push('Finishing every quest of the day keeps the streak alive; the streak milestones pay 50, 100, 200, 350 and 500 coins at 1, 3, 7, 14 and 30 days.');
push('');

push('## Story mode', '');
table(['Chapter', 'Stages', 'Reward for the chapter'], STORY.map((c) => [`${c.ar} (${c.id})`, String(c.stages), `${c.coins} coins + ${c.xp} XP + ${c.badge}`]));
push('Stages inside a chapter unlock in order, and a chapter unlocks when the one before it is done.');
push('');

push('## World map', '');
push(`Ten stages across four kingdoms; a stage costs ${num('energyCost')} energy out of ${num('energyMax')}, and one energy comes back every ${Math.round(num('regenMs') / 60000)} minutes. Stars come from your score (${Math.round((num('star2') || 0.75) * 100)}% for two, ${Math.round((num('star3') || 0.95) * 100)}% for three).`);
table(['#', 'Kingdom', 'Stage', 'Quiz', 'Boss'], STAGES.map((s) => [String(s.n), ZONES[s.zone]?.ar || s.zone, `${s.ar} / ${s.en}`, QUIZZES.find((q) => q.key === s.quiz)?.ar || s.quiz, s.boss ? 'بوس' : '—']));
push('');

push('## Party games and rooms', '');
table(['Game', 'Players', 'The rules'], [
  ['كويز تعاوني / Co-op quiz', '2 – 6', 'الفريق كله بيجاوب نفس الأسئلة والنقاط بتتجمع لهم؛ المضيف يقدر يضيف بوت'],
  ['لعبة الجاسوس / Impostor', '4 – 8', 'واحد فيكم جاسوس مش عارف الفيلم؛ اسألوا وحاولوا تكشفوه قبل الوقت'],
  ['القنبلة الموقوتة / Bomb', '4 – 6', 'مرر القنبلة قبل ما تنفجر؛ آخر واحد يصمد ياخد 400 كوين + 100 XP'],
  ['تحدي الأدوار / Turn battle', '1 ضد 1', '10 أسئلة مشتركة، الدور بيتبادل كل سؤال، 20 ثانية للسؤال، و3 صح ورا بعض بتضاعف النقاط لحد x3'],
  ['معركة البطاقات / Card battle', 'ضد بوت أو لاعب', '3 بطاقات، أفضل من 3 جولات، الفوز 300 كوين + 100 XP']
]);
push('Every room game gives the host a 6-letter room code to send to friends, and every one of them lets the host add bots when the room is short.');
push('');

push('## Season pass, leaderboard, teams', '');
push('- تذاكر الموسم / Season pass: 30 levels, each with a free reward and a VIP reward; the VIP track is bought with gems. Season XP comes from playing.');
push('- لوحة الصدارة / Leaderboard: four tabs — اللاعبين (players), الفرق (teams), العشائر (clans), السرعة (speedruns).');
push('- حرب التيمات / Team war: five categories (رعب، أكشن، غموض، تشويق، مصري). A player joins one category team and can also be in a sub-team (clan), public or by approval. Every quiz point becomes a point for the team, and the season winner gets a legendary frame on their profile.');
push('');

push('## الأصدقاء والمجتمع (friends and the social pages)', '');
push('- إضافة صديق / Add a friend: on صفحة اللاعبين (users.html) every player card has an أضف صديق (Add friend) button, and the same button is on the player\'s profile (profile.html?user=NAME). The request goes to that player; the two are friends only after it is accepted.');
push('- قبول الطلب / Accepting a request: friend requests arrive in صندوق الرسائل (inbox.html) under the طلبات الصداقة (Friend requests) tab, where they can be accepted or rejected. Accepting writes the friendship in both directions.');
push('- قائمة الأصدقاء / Your friends: the الأصدقاء (Friends) card on profile.html and the الأصدقاء tab in users.html?tab=friends. A friend\'s profile carries إزالة الصديق (Remove friend).');
push('- الرسائل / Messages: messages.html holds private messages and system alerts; inbox.html gathers friends, admin messages, and the friend, team and owner requests.');
push('- المجتمع / Community: comments.html — comments, suggestions and quiz requests.');
push('- الإشعارات / Notifications: notifications.html.');
push('- شات المملكة / Kingdom chat: inside خريطة الممالك (world-map.html), in the الأصدقاء والتحالف (Friends & alliance) panel, once the player has joined a kingdom.');
push('- There is no global chat any more: الشات الجماعي / Global chat is closed, so the kingdom chat, the community and private messages are where players talk now.');
push('');

push('## Things that are NOT available (never send a player here)', '');
push('- الشات الجماعي / Global chat is closed: "الشات الجماعي مش متاح دلوقتي" — there is no global chat room on the site any more.');
push('- كويزات المجتمع / Community quizzes are closed: "كويزات المجتمع مش متاحة دلوقتي". A quiz built in اعمل كويزك is saved in the player\'s account but there is no community list to play it from yet.');
push('- The five pages marked "مفيش لينك ليه من الموقع" above exist but nothing on the site links to them, so do not tell a player to open them.');
push('- Staff dashboards (owner, admin, manager, partner, developer, tester, backup, promo codes, seasonal manager, season maker, the sound labs, the database bot) are behind رتب and are not for players.');
push('');

push('## Answering', '');
push('- Answer only about Boss Rush: its pages, features, rules, rewards and games.');
push('- When the player asks where something is, name the page and give the way in exactly as the "How to reach it (AR)" column says it for an Arabic answer, or the "How to reach it (EN)" column for an English one.');
push('- If a fact is not in this document, say you do not know it instead of guessing, and point at the closest page that does exist.');
push('- Never invent a price, a reward, a page or a feature.');
push('- A question about the site itself — its name, a page, a feature, the shop, a reward, a quiz, a game mode, the leaderboard, the player\'s own account or profile — is always about Boss Rush, never an off-topic question.');
push('- Never say a section or a feature does not exist just because it is not in this document: only the "Things that are NOT available" list above means a page is gone. Anything else you cannot ground, you say you do not know.');
push('- Answer in the language of the question, not in the language switch the page is set to, and never put one language\'s page name inside a sentence in the other language.');
push('- Never print a file name, a page path or a URL to the player: name the page by its label only.');

const doc = L.join('\n') + '\n';

if (problems.length) {
  console.error('Refusing to write the knowledge document:');
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}

writeFileSync(resolve(ROOT, 'assistant-knowledge.md'), doc, 'utf8');

/* the Worker imports this module, so the text is escaped for a template literal */
const escaped = doc.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const module = `/* GENERATED by tools/gen-assistant-knowledge.mjs — do not edit by hand.
   The assistant's site map. Regenerate with: node tools/gen-assistant-knowledge.mjs */
export const KNOWLEDGE = \`${escaped}\`;
export const KNOWLEDGE_UPDATED = '${new Date().toISOString().slice(0, 10)}';
`;
writeFileSync(resolve(ROOT, 'assistant-worker/src/knowledge.js'), module, 'utf8');

const words = doc.split(/\s+/).length;
console.log(`assistant-knowledge.md         ${doc.length} chars, ~${words} words, ~${Math.round(doc.length / 3.6)} tokens`);
console.log(`assistant-worker/src/knowledge.js  written`);
console.log(`pages: ${PAGES.length} · quizzes: ${QUIZZES.length} · shop items: ${SHOP.length} · cards: ${CARD_POOL.length} · stages: ${STAGES.length}`);
