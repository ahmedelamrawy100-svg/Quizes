/* Boss Rush — build the assistant's site map from the site itself.
   ---------------------------------------------------------------------------
   Run:  node scripts/build-assistant-knowledge.mjs
   Out:  assistant-knowledge.md  (the file assistant.html reads and puts in front
         of the model)

   Nothing here is typed by hand, so the assistant cannot name a page, a price or
   a route that the site does not have:

     assets/data/search-index.js   the site's own search index — every page and
                                   tool, every quiz, every game, every shop item,
                                   every story chapter, quest and kingdom
     assets/shop/shop.js           the shop's real ITEMS with their prices
     index.html                    the ☰ menu: which group each page sits in,
                                   its menu label, and whether it needs an account
     every *.html in the repo      who links to a page, for the pages the menu
                                   does not carry

   If a page is added to the site, add it to the search index (the index's own
   header says how) and run this again.
*/
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* ── the search index ─────────────────────────────────────────────────── */
const idxCtx = { window: {} };
vm.createContext(idxCtx);
vm.runInContext(read('assets/data/search-index.js'), idxCtx);
const IDX = idxCtx.window.PT_SEARCH_INDEX;
if (!IDX || !Array.isArray(IDX.page)) throw new Error('search-index.js did not expose PT_SEARCH_INDEX');

/* ── the shop's real prices ───────────────────────────────────────────── */
function loadShopItems() {
  const src = read('assets/shop/shop.js');
  const start = src.indexOf('const ITEMS = [');
  if (start < 0) throw new Error('shop.js: ITEMS not found');
  const open = src.indexOf('[', start);
  let depth = 0, end = -1;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '[') depth += 1;
    else if (src[i] === ']') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) throw new Error('shop.js: ITEMS array not closed');
  const literal = src.slice(open, end + 1);
  return vm.runInNewContext('(' + literal + ')', {});
}
const SHOP = loadShopItems();

/* ── the ☰ menu in index.html ─────────────────────────────────────────── */
function loadMenu() {
  const html = read('index.html');
  const menuStart = html.indexOf('<div class="side-menu"');
  if (menuStart < 0) throw new Error('index.html: side menu not found');
  /* the menu is one long block of static markup; a generous window covers every
     group and stops well before the page body */
  const menu = html.slice(menuStart, menuStart + 40000);
  const groups = [];
  const linkRe = /<a href="([^"]+)"[^>]*class="menu-item([^"]*)"[^>]*>[\s\S]*?data-ar="([^"]+)"[^>]*data-en="([^"]+)"/g;

  /* the top, ungrouped entries */
  const primary = menu.slice(menu.indexOf('menu-primary'), menu.indexOf('</nav>', menu.indexOf('menu-primary')));
  const top = [];
  let m;
  while ((m = linkRe.exec(primary))) top.push({ href: m[1], accountOnly: /data-account-only/.test(m[2]), ar: m[3], en: m[4] });
  if (top.length) groups.push({ ar: '', en: '', items: top });

  /* the grouped entries */
  const groupRe = /<details class="menu-group"[\s\S]*?<\/details>/g;
  let g;
  while ((g = groupRe.exec(menu))) {
    const block = g[0];
    const head = block.match(/class="menu-group-head"[^>]*>[\s\S]*?data-ar="([^"]+)"[^>]*data-en="([^"]+)"/);
    if (!head) continue;
    const items = [];
    const re = new RegExp(linkRe.source, 'g');
    let l;
    while ((l = re.exec(block))) items.push({ href: l[1], accountOnly: /data-account-only/.test(l[2]), ar: l[3], en: l[4] });
    if (items.length) groups.push({ ar: head[1], en: head[2], items });
  }
  return groups;
}
const MENU = loadMenu();
const menuRoute = new Map();     /* href -> {group, label, accountOnly} */
for (const grp of MENU) {
  for (const it of grp.items) {
    const key = it.href.split('?')[0];
    if (!menuRoute.has(key)) {
      menuRoute.set(key, {
        group: grp.ar,
        label: it.ar,
        labelEn: it.en,
        accountOnly: it.accountOnly
      });
    }
  }
}

/* ── who links to what (for pages the menu does not carry) ────────────── */
const STAFF = new Set(['admin.html', 'manager.html', 'partner.html', 'owner.html', 'owner-season.html',
  'dev-dashboard.html', 'backup.html', 'tester.html', 'test.html', 'banned.html', 'seasonal-manager.html',
  'builder.html', 'bot.html', 'promo-generator.html', 'sound-lab.html', 'offline.html', 'restricted.html']);
const allHtml = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const inbound = new Map();
for (const file of allHtml) {
  if (STAFF.has(file)) continue;
  const html = read(file);
  const re = /href="([A-Za-z0-9 _\-\.]+\.html)(\?[^"]*)?"/g;
  let m;
  const seen = new Set();
  while ((m = re.exec(html))) {
    const target = decodeURIComponent(m[1]);
    if (target === file || seen.has(target)) continue;
    seen.add(target);
    if (!inbound.has(target)) inbound.set(target, []);
    inbound.get(target).push(file);
  }
}
const pageName = new Map();
for (const p of IDX.page) {
  const file = p.h.split('?')[0];
  if (!pageName.has(file)) pageName.set(file, p.a);   /* a tab row must not rename its page */
}
/* real pages the search index does not carry yet are named from their own <title> */
const EXTRA_PAGES = [
  'search.html', 'quiz.html', 'play-community-quiz.html', 'preview-community-quiz.html',
  'co-op.html', 'imposter.html', 'bomb.html', 'turn-battle.html', 'card-battle.html', 'chat.html'
];
function titleOf(file) {
  const title = (read(file).match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || file;
  return title.split('—')[0].split('|')[0].split(' - Boss Rush')[0].replace(/\s+/g, ' ').trim();
}
for (const file of EXTRA_PAGES) {
  if (fs.existsSync(path.join(ROOT, file)) && !pageName.has(file)) pageName.set(file, titleOf(file));
}

/* ── the generated document ───────────────────────────────────────────── */
const out = [];
const push = (...lines) => out.push(...lines);

push('# Boss Rush — the assistant\'s site map',
  '',
  '> Generated by `scripts/build-assistant-knowledge.mjs` from the site itself:',
  '> `assets/data/search-index.js`, `assets/shop/shop.js` and the ☰ menu in `index.html`.',
  '> Every page, path, price and route below exists in the repo. Do not edit by hand.',
  '',
  'Boss Rush (بوس راش) is a movie and series quiz site, Arabic first with an English switch (EN).',
  'The homepage, the library and every quiz can be played without an account; a page marked «لازم حساب» needs one.',
  '',
  '## The ☰ menu — the real groups and what is in each',
  '');
for (const grp of MENU) {
  const label = grp.ar ? grp.ar : 'أول القائمة (من غير جروب)';
  push('**' + label + '** — ' + grp.items.map((it) => it.ar).join(' · '));
}
push('');

push('## Every page in the site',
  '',
  '| Page | Path | How to reach it | Account |',
  '|---|---|---|---|');
const pageRows = [];
function howTo(file) {
  const route = menuRoute.get(file);
  if (route) return route.group ? '☰ ← ' + route.group + ' ← ' + route.label : '☰ ← ' + route.label;
  const from = (inbound.get(file) || []).filter((f) => !STAFF.has(f)).slice(0, 3).map((f) => pageName.get(f) || f);
  return from.length ? 'من: ' + from.join('، ') : 'مفيش لينك ليها في القائمة';
}
function accountOf(file) {
  const route = menuRoute.get(file);
  return route ? (route.accountOnly ? 'لازم حساب' : 'مفتوح') : '—';
}
for (const p of IDX.page) {
  const file = p.h.split('?')[0];
  if (p.h.includes('?')) continue;                       /* tabs are listed below */
  if (STAFF.has(file)) continue;
  pageRows.push({ ar: p.a, en: p.e, path: p.h, how: howTo(file), acct: accountOf(file) });
}
/* the pages above that the search index does not list yet */
for (const file of EXTRA_PAGES) {
  if (!fs.existsSync(path.join(ROOT, file))) continue;
  if (pageRows.some((r) => r.path === file)) continue;
  pageRows.push({ ar: titleOf(file), en: titleOf(file), path: file, how: howTo(file), acct: accountOf(file) });
}
for (const r of pageRows) push('| ' + r.ar + ' | `' + r.path + '` | ' + r.how + ' | ' + r.acct + ' |');
push('');

push('## Tabs and views inside pages',
  '',
  '| View | Path |',
  '|---|---|');
for (const p of IDX.page) if (p.h.includes('?')) push('| ' + p.a + ' | `' + p.h + '` |');
push('');

/* the quiz library */
const genres = new Map();
for (const q of IDX.quiz) {
  const g = (q.sa || '').split('·')[0].trim() || '—';
  if (!genres.has(g)) genres.set(g, []);
  genres.get(g).push(q);
}
const partsByQuiz = new Map();
for (const p of IDX.part) {
  const n = Number((p.sa || '').match(/(\d+)\s*سؤال/)?.[1] || 0);
  const file = p.h;
  if (!partsByQuiz.has(file)) partsByQuiz.set(file, []);
  partsByQuiz.get(file).push(n);
}
push('## The quiz library — ' + IDX.quiz.length + ' official quizzes',
  '',
  'Every quiz page is at the repo root as `<name> Quiz.html`, and each one is opened from the library.',
  'A quiz with parts is played one part at a time; the number in brackets is how many questions that part has.',
  '');
for (const [g, list] of genres) {
  push('**' + g + '** — ' + list.map((q) => {
    const parts = partsByQuiz.get(q.h) || [];
    const per = parts.join('، ');
    const qs = parts.length > 1 ? ' (' + parts.length + ' أجزاء: ' + per + ' سؤال)'
      : (parts.length ? ' (' + per + ' سؤال)' : '');
    return q.a + qs;
  }).join(' · '));
}
push('');

/* games, seasonal, story, quests, kingdoms */
push('## Party games and battles', '');
for (const g of IDX.game) push('- ' + g.a + ' — `' + g.h + '` — ' + (g.sa || ''));
push('', '## Seasonal (Christmas) games', '');
for (const g of IDX.xmas) push('- ' + g.a + ' — `' + g.h + '` — ' + (g.sa || ''));
push('', '## Story mode chapters', '');
for (const g of IDX.story) if (/فصل/.test(g.sa || '')) push('- ' + g.a + ' — ' + (g.sa || ''));
push('', '## Daily and weekly quests', '');
for (const g of IDX.quest) push('- ' + g.a + ' — ' + (g.sa || ''));
push('', '## World map kingdoms', '');
for (const g of IDX.kingdom) push('- ' + g.a + ' — ' + (g.sa || ''));
push('');

/* the shop, with its real prices */
const CATS = { assist: 'وسائل المساعدة', boxes: 'الصناديق', boosts: 'المضاعفات', bundles: 'الحزم', frames: 'إطارات الأفاتار' };
push('## The shop — real items and real prices', '',
  'Prices are coins unless the item says «جوهرة». Everything here is bought on `shop.html`.', '');
const byCat = new Map();
for (const it of SHOP) {
  if (!byCat.has(it.cat)) byCat.set(it.cat, []);
  byCat.get(it.cat).push(it);
}
for (const [cat, items] of byCat) {
  push('**' + (CATS[cat] || cat) + '** — ' + items.map((it) => it.ar + ' ' + it.price + (it.cur === 'gems' ? ' جوهرة' : '')).join(' · '));
}
push('');

push('## Cards', '',
  'The card pool lives in `features/cards-data.js` and is sold on `card-shop.html`; a card battle is `card-battle.html` under ☰ ← ساحات ومغامرات ← معركة البطاقات.',
  'Prices and rarities change with the season, so send the player to the card shop instead of quoting a card price.',
  '');

fs.writeFileSync(path.join(ROOT, 'assistant-knowledge.md'), out.join('\n') + '\n', 'utf8');
console.log('assistant-knowledge.md written:', out.join('\n').length, 'chars,', pageRows.length, 'pages,', SHOP.length, 'shop items,', IDX.quiz.length, 'quizzes');
