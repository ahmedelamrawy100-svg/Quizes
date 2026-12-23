/* ==========================================================================
   Plot Twist — the launch reward for the first fifty accounts.

   The rule, as Ahmed asked for it (Telegram 235015142, then 235039290 on the
   same night): the first fifty accounts that open the site get 500 gems and 1000
   coins, once each, and a cosmetic mark — the "اللاعبين الأوائل" ring — that
   they keep.

   Everything below is built around three promises:

   1. ONE CLAIM PER ACCOUNT, EVER. The claim is a key under the node's own
      `claims` map, and the slot counter lives in that same node, so the two can
      never disagree: one Firebase transaction awards both.

   2. EXACTLY FIFTY. The counter is only ever advanced inside that transaction,
      never by a read-then-write, so two people claiming in the same instant
      cannot both take the last place — the second transaction re-runs against
      the committed node, sees count = 50 and aborts.

   3. PAID ONCE. The two balances and the "paid" marker are written by ONE
      transaction on the player's own node, so a second tab, a refresh or a
      retry after a dropped connection cannot pay twice.

   4. NO INVENTED NUMBERS. The banner reads launch/founders/ecount live and
      shows what the database says. If it cannot be read, the banner shows no
      number at all instead of a guess.

   5. NEW PLAYERS ONLY. The reward is for the people who arrive now, not for the
      accounts that were already playing. Every account that existed on
      2026-12-23 is exempt for good: no card, no claim, no slot, no place in the
      count. See EXEMPT_NAMES and CUTOFF_MS below.

   What it writes:
     launch/founders               { cap, ecount, claims: { <user>: {slot, at} } }
                                   (`count` in the same node is the pre-cutoff
                                   counter, kept as history and never read)
     users_data/<user>             coins +1000, gems +500 and a founder marker,
                                   all in one transaction on that player's own
                                   node, guarded by the marker so it happens once
     users_data/<user>/src         the campaign source, once, if there is one
   It writes nothing else: not another player's node, not notifications, not
   roles/users (the founder mark is a badge, not a rank — see pt-founder.js).

   The module takes a Firebase handle instead of importing one, so the same code
   runs against a stub in the tests:

     claimFirst20(fb, 'ahmed')        -> { status, slot, remaining }
     mountFirst20({ fb, user, el })   -> paints the banner and claims once
   ========================================================================== */

export const CAP = 50;
export const GEMS = 500;
export const COINS = 1000;
export const NODE = 'launch/founders';

const GUEST_NAMES = ['', 'زائر', 'unknown', 'guest', 'null', 'undefined'];

/* The account key, as the rest of the site builds it: the lowercased username.
   Firebase treats . # $ [ ] / as path separators, so a name carrying one is not
   an account key and never gets a claim. */
export function normalizeUser(value) {
  const s = String(value == null ? '' : value).trim().toLowerCase();
  if (GUEST_NAMES.indexOf(s) >= 0) return '';
  if (/[.#$\[\]\/]/.test(s)) return '';
  return s;
}

export function claimPath(user) {
  return NODE + '/claims/' + user;
}

/* ---------- who the campaign is for ---------- */

/* Ahmed, Telegram 23 Dec 2026 23:54: he opened his own site and the card told
   him he had already taken the reward. The reward was for the players who
   arrive with the launch, not for the accounts that were already there, so
   every account that existed when this shipped is out for good.

   Two signals, and either one is enough to keep an account out:

   1. EXEMPT_NAMES — the accounts that existed on 2026-12-23, read that night
      from the live database, from both places an account can appear:
      `users_data` and `usernames`. A name cannot be backdated by a clock, so
      this is the signal that actually holds: an existing account cannot claim
      by lying about when it was made.

   2. CUTOFF_MS — the account's own creation time, which Firebase Auth keeps and
      the browser cannot set (auth.currentUser.metadata.creationTime). Anything
      born before the end of 23 December, Egypt time, is out even if its name is
      not in the list above.

   An account whose creation time cannot be read is not given the reward: "we
   could not tell" is answered with nothing at all, never with a yes. */

/* 2026-12-24 00:00 Egypt (EET, +02:00): the first instant of the day after the
   cutoff. An account born at or after this is eligible. */
export const CUTOFF_MS = Date.UTC(2026, 11, 23, 22, 0, 0);

/* ---------- ADD AN EXEMPT ACCOUNT HERE ----------
   One name per line, exactly as the account signs in (capitals are fine, they
   are lowercased below). Adding one line is the whole change: from the moment
   this ships, that account never sees the card, never takes a slot, is never
   counted in the fifty and is never paid - whether it was made before the
   cutoff or after it. Nothing else has to be touched.

   The twelve below are the accounts that existed on 2026-12-23, read that night
   from the live database: users_data held heba, mahmoud, ahmed1, abdallah,
   layoutcheck, omar, husky, ahmed, youssef, instinct, abdomany2012 and the
   stray node `achievements`; usernames held the same list minus the last two. */
export const EXEMPT_NAMES = [
  'heba',
  'mahmoud',
  'ahmed1',
  'abdallah',
  'layoutcheck',
  'omar',
  'husky',
  'ahmed',
  'youssef',
  'instinct',
  'abdomany2012',
  'achievements'
];

export const EXEMPT = Object.freeze(EXEMPT_NAMES.reduce(function (box, name) {
  const key = normalizeUser(name);
  if (key) box[key] = 1;
  return box;
}, {}));

export function isExempt(user) {
  const u = normalizeUser(user);
  return !!(u && EXEMPT[u]);
}

/* 'guest'   — nobody signed in: the card is read-only, no claim
   'exempt'  — an existing account: no card, no claim, no slot
   'unknown' — no readable creation time: the same, because nothing is knowable
   'new'     — born after the cutoff: the only account that may claim */
export function eligibility(user, createdAt) {
  const u = normalizeUser(user);
  if (!u) return 'guest';
  if (EXEMPT[u]) return 'exempt';
  const born = Number(createdAt);
  if (!isFinite(born) || born <= 0) return 'unknown';
  return born >= CUTOFF_MS ? 'new' : 'exempt';
}

/* The account's creation time in milliseconds. The Auth record is the first
   answer and the only one a player cannot write; the signup record this site
   keeps (users_data/<user>/joinedAt, written from now on) is the fallback for a
   browser that does not expose the Auth metadata. Neither is invented: when
   both are missing the answer is null, and null is not eligible. */
async function resolveBorn(fb, user, opts) {
  const given = opts && opts.createdAt != null ? Number(opts.createdAt) : NaN;
  if (isFinite(given) && given > 0) return given;
  if (fb && typeof fb.get === 'function') {
    try {
      const snap = await fb.get(fb.ref(fb.db, 'users_data/' + user + '/joinedAt'));
      const v = snap && typeof snap.val === 'function' ? Number(snap.val()) : NaN;
      if (isFinite(v) && v > 0) return v;
    } catch (e) { /* no fallback available */ }
  }
  return null;
}

export function countOf(node) {
  const raw = node && typeof node === 'object' ? node.count : node;
  const n = Number(raw);
  if (!isFinite(n) || n < 0) return 0;
  return Math.min(CAP, Math.floor(n));
}

/* The counter the campaign runs on: places taken by eligible players only.
   `count` in the same node is what the campaign reached before the cutoff; every
   claim in it belongs to an account that is exempt now, so it is kept as history
   and never read again. Two players who claim at the same instant still cannot
   both take the last place: both transactions run against the committed node. */
export function eligCountOf(node) {
  const raw = node && typeof node === 'object' ? node.ecount : node;
  const n = Number(raw);
  if (!isFinite(n) || n < 0) return 0;
  return Math.min(CAP, Math.floor(n));
}

export function remainingOf(node) {
  return CAP - eligCountOf(node);
}

/* ---------- paying ---------- */

function num(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

/* The reward is paid with ONE transaction on the player's own node, which holds
   both balances: the two amounts and the "paid" marker move together or not at
   all. A second tab, a retry after a dropped connection, or a refresh cannot pay
   twice, because the marker is read and written in the same atomic step — there
   is no window between them.

   It is the player's own node (the one the shop and quiz rewards already write),
   never another player's, and nothing here touches notifications. */
async function payClaim(fb, user, slot) {
  const res = await fb.runTransaction(fb.ref(fb.db, 'users_data/' + user), (cur) => {
    const node = cur && typeof cur === 'object' ? cur : {};
    if (node.founder && node.founder.paid) return;          /* already paid: abort */
    const next = Object.assign({}, node);
    next.coins = num(node.coins) + COINS;
    next.gems = num(node.gems) + GEMS;
    next.founder = { slot: slot, at: Date.now(), gems: GEMS, coins: COINS, paid: true };
    return next;
  });

  const snap = res && res.snapshot ? res.snapshot.val() : null;
  const paid = !!(snap && snap.founder && snap.founder.paid);
  return { paid: paid, wrote: !!(res && res.committed) };
}

/* ---------- the claim ---------- */

/* One transaction over the whole node: the slot is taken, the counter moves and
   the account is recorded, or nothing happens at all. */
async function takeSlot(fb, user) {
  return fb.runTransaction(fb.ref(fb.db, NODE), (node) => {
    const box = node && typeof node === 'object' ? node : {};
    const claims = box.claims && typeof box.claims === 'object' ? box.claims : {};

    if (claims[user]) return;                       // this account already has one
    const count = eligCountOf(box);
    if (count >= CAP) return;                       // all fifty are gone

    const next = Object.assign({}, claims);
    next[user] = { slot: count + 1, at: Date.now(), paid: false };
    /* every other field of the node is carried through: `count` (the pre-cutoff
       counter) and anything else already written there stay exactly as they are */
    return Object.assign({}, box, { cap: CAP, ecount: count + 1, claims: next });
  });
}

export async function claimFirst20(fb, user, opts) {
  const u = normalizeUser(user);
  if (!u) return { status: 'guest', remaining: null };
  if (!fb || !fb.ref || !fb.runTransaction || !fb.update) {
    throw new Error('founder reward: a firebase handle {db, ref, runTransaction, update, get} is required');
  }

  /* an existing account, or one whose age cannot be read, is answered here,
     before the database is touched: it takes no slot, moves no counter, and is
     never told it claimed something */
  const born = await resolveBorn(fb, u, opts);
  const verdict = eligibility(u, born);
  if (verdict !== 'new') return { status: verdict, remaining: null };

  const res = await takeSlot(fb, u);
  const node = res && res.snapshot ? res.snapshot.val() : null;
  const mine = node && node.claims ? node.claims[u] : null;
  const won = !!(res && res.committed);

  if (!mine) {
    /* the transaction refused: either all twenty are gone, or it could not run */
    if (!node) return { status: 'unknown', remaining: null };
    return { status: 'full', remaining: remainingOf(node) };
  }

  let pay;
  try {
    pay = await payClaim(fb, u, mine.slot);
  } catch (e) {
    /* the slot is theirs and stays theirs; the next visit finishes the payment */
    return { status: 'unpaid', slot: mine.slot, remaining: remainingOf(node), error: e };
  }

  if (!pay.paid) {
    /* the slot exists but the balances were never written: say so instead of
       claiming a reward the account does not have */
    return { status: 'unpaid', slot: mine.slot, remaining: remainingOf(node) };
  }

  return {
    status: won ? 'claimed' : 'already',
    slot: mine.slot,
    paid: true,
    remaining: remainingOf(node)
  };
}

/* The campaign source, written onto the account once and never overwritten.
   It is an attribution hint a player can fake; nothing in the site reads it to
   decide anything, it is only counted later. */
export async function rememberSource(fb, user, src) {
  const u = normalizeUser(user);
  const value = String(src == null ? '' : src).trim().toLowerCase();
  if (!u || !value) return false;
  if (!/^[a-z0-9_-]{1,24}$/.test(value)) return false;
  try {
    const res = await fb.runTransaction(fb.ref(fb.db, 'users_data/' + u + '/src'), (cur) => {
      if (cur) return;                                 // first source wins
      return value;
    });
    const snap = res && res.snapshot ? res.snapshot.val() : null;
    return String(snap == null ? '' : snap) === value;
  } catch (e) {
    return false;
  }
}

/* ---------- the banner ---------- */

const TEXT = {
  ar: {
    title_claim: 'إنت من أول {cap} لاعب',
    sub_claim: 'المكافأة اتحسبت: {g} جوهرة و {c} كوين، ولقب «اللاعبين الأوائل» على طول.',
    title_already: 'مكافأتك محفوظة',
    sub_already: 'أنت من أول {cap} لاعب. المكافأة بتتحسب مرة واحدة بس، و«اللاعبين الأوائل» معاك.',
    title_unpaid: 'مكانك محفوظ',
    sub_unpaid: 'خدت مكان من أول {cap}، والجواهر والكوينز هتنزل أول ما الاتصال يرجع.',
    title_full: 'أول {cap} لاعب خدوا المكافأة',
    sub_full: 'المكافأة خلصت. الموقع مفتوح زي ما هو لكل اللي جاي.',
    title_guest: 'أول {cap} حساب: {g} جوهرة و {c} كوين',
    sub_guest: 'سجل دخولك وتاخدهم، ومعاهم لقب «اللاعبين الأوائل». فاضل {n} مكان.',
    sub_guest_nonum: 'سجل دخولك وتاخدهم، ومعاهم لقب «اللاعبين الأوائل».',
    title_guest_full: 'أول {cap} لاعب خدوا المكافأة',
    sub_guest_full: 'سجل دخولك واللعب عادي — المكافأة خلصت.',
    title_wait: 'مكافأة أول {cap} لاعب',
    sub_wait: 'بنقرا العدد من السيرفر…',
    left: 'فاضل'
  },
  en: {
    title_claim: 'You are one of the first {cap}',
    sub_claim: 'The reward is in: {g} gems and {c} coins, plus the "First Players" mark for good.',
    title_already: 'Your reward is saved',
    sub_already: 'You are one of the first {cap}. The reward is paid once, and the "First Players" mark is yours.',
    title_unpaid: 'Your place is saved',
    sub_unpaid: 'You took one of the first {cap} places. The gems and coins land as soon as the connection is back.',
    title_full: 'The first {cap} have all claimed',
    sub_full: 'The reward is finished. The site stays open to everyone.',
    title_guest: 'First {cap} accounts: {g} gems and {c} coins',
    sub_guest: 'Sign in and they are yours, with the "First Players" mark. {n} places left.',
    sub_guest_nonum: 'Sign in and they are yours, with the "First Players" mark.',
    title_guest_full: 'The first {cap} have all claimed',
    sub_guest_full: 'Sign in and play — the reward is finished.',
    title_wait: 'The first-{cap} reward',
    sub_wait: 'Reading the count from the server…',
    left: 'Left'
  }
};

function langOf(l) {
  return l === 'en' ? 'en' : 'ar';
}

function fill(template, vars) {
  const base = { cap: CAP, g: GEMS, c: COINS };
  return String(template).replace(/\{(\w+)\}/g, (m, k) => {
    if (vars && k in vars) return String(vars[k]);
    if (k in base) return String(base[k]);
    return m;
  });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* The banner markup. `state` is what claimFirst20 returned; `count` is the live
   number from the database, or null when it could not be read — in which case no
   number is shown anywhere. */
export function bannerHTML(state, count, lang) {
  /* an exempt account, and an account whose age could not be read, get no card
     at all: nothing to claim, and no sentence about having claimed */
  if (state === 'exempt' || state === 'unknown') return '';
  const L = TEXT[langOf(lang)];
  const known = typeof count === 'number' && isFinite(count);
  const used = known ? Math.max(0, Math.min(CAP, count)) : null;
  const left = used === null ? null : CAP - used;

  let title = L.title_wait;
  let sub = L.sub_wait;
  let face = '★';

  if (state === 'claimed') {
    title = L.title_claim;
    sub = L.sub_claim;
    face = '★';
  } else if (state === 'already') {
    title = L.title_already;
    sub = L.sub_already;
    face = '✓';
  } else if (state === 'unpaid') {
    title = L.title_unpaid;
    sub = L.sub_unpaid;
    face = '!';
  } else if (state === 'full') {
    title = L.title_full;
    sub = L.sub_full;
    face = '★';
  } else if (state === 'guest') {
    if (left === 0) {
      title = L.title_guest_full;
      sub = L.sub_guest_full;
    } else {
      title = L.title_guest;
      /* with no readable count there is no number in the sentence either */
      sub = left === null ? L.sub_guest_nonum : fill(L.sub_guest, { n: left });
    }
    face = '★';
  }

  /* the places that are gone, drawn from the real counter and nothing else */
  let slots = '';
  if (used !== null) {
    if (CAP <= 24) {
      const dots = [];
      for (let i = 0; i < CAP; i++) dots.push('<i' + (i < used ? ' class="on"' : '') + '></i>');
      slots = '<div class="ptf-slots" aria-hidden="true">' + dots.join('') + '</div>';
    } else {
      const pct = Math.round((used / CAP) * 1000) / 10;
      slots = '<div class="ptf-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    }
  }

  const countBox = (left === null || left === 0)
    ? ''
    : '<div class="ptf-card-count"><b>' + esc(left) + '</b><span>' + esc(L.left) + '</span></div>';

  return '' +
    '<div class="ptf-card-face" aria-hidden="true">' + face + '</div>' +
    '<div class="ptf-card-copy">' +
      '<p class="ptf-card-title">' + esc(fill(title)) + '</p>' +
      '<p class="ptf-card-sub">' + esc(fill(sub)) + '</p>' +
      slots +
    '</div>' +
    countBox;
}

/* Paint the banner into `el`, claim once, then keep the number live. Returns the
   claim result so the caller can react (the homepage adds the founder ring).

   `opts.createdAt` is the account's own creation time in milliseconds, taken
   from the Firebase Auth record by the caller. Without it the module falls back
   to the signup record in the database, and without either the account is not
   eligible - see resolveBorn. */
export async function mountFirst20(opts) {
  const fb = opts && opts.fb;
  const el = opts && opts.el;
  const user = normalizeUser(opts && opts.user);
  const lang = langOf(opts && opts.lang);
  if (!el || !fb) return { status: 'noop' };

  let count = null;
  let state = user ? 'wait' : 'guest';
  const onState = typeof opts.onState === 'function' ? opts.onState : null;

  function paint() {
    /* nothing to draw and nothing to say for an exempt account, or one whose
       age could not be read: the card stays out of the page */
    if (state === 'exempt' || state === 'unknown') {
      el.innerHTML = '';
      el.hidden = true;
      if (onState) {
        try { onState(state, null); } catch (e) { /* a caller's error is not the banner's */ }
      }
      return;
    }
    el.innerHTML = bannerHTML(state, count, lang);
    el.hidden = false;
    /* a founder's own card carries the ring the site will show them everywhere */
    if (user && (state === 'claimed' || state === 'already' || state === 'unpaid') && window.PTFounder) {
      const face = el.querySelector('.ptf-card-face');
      if (face) window.PTFounder.attach(face, user);
    }
    if (onState) {
      try { onState(state, count); } catch (e) { /* a caller's error is not the banner's */ }
    }
  }

  /* who this is comes before anything is drawn: an exempt account, or one whose
     creation time cannot be read, never sees the card, so it can never be told
     it claimed something it never had, and its visit never moves the counter */
  let born = null;
  if (user) born = await resolveBorn(fb, user, opts);
  const verdict = user ? eligibility(user, born) : 'guest';
  if (verdict === 'exempt' || verdict === 'unknown') {
    state = verdict;
    paint();
    return { status: verdict, remaining: null };
  }

  paint();

  /* the live number: whatever the database holds, or nothing at all */
  if (typeof fb.onValue === 'function') {
    try {
      fb.onValue(fb.ref(fb.db, NODE + '/ecount'), (snap) => {
        const raw = snap && typeof snap.val === 'function' ? snap.val() : null;
        count = raw === null || raw === undefined ? 0 : eligCountOf({ ecount: raw });
        paint();
      }, () => { count = null; paint(); });
    } catch (e) { /* the banner simply keeps its text and shows no number */ }
  } else if (typeof fb.get === 'function') {
    try {
      const snap = await fb.get(fb.ref(fb.db, NODE + '/ecount'));
      const raw = snap && typeof snap.val === 'function' ? snap.val() : null;
      count = raw === null || raw === undefined ? 0 : eligCountOf({ ecount: raw });
    } catch (e) { count = null; }
  }

  if (!user) { paint(); return { status: 'guest', remaining: count === null ? null : CAP - count }; }

  let result;
  try {
    result = await claimFirst20(fb, user, { createdAt: born });
  } catch (e) {
    state = 'wait';
    paint();
    return { status: 'error', error: e };
  }

  if (result.status === 'claimed' || result.status === 'already' || result.status === 'unpaid') {
    state = result.status;
    if (typeof result.remaining === 'number') count = CAP - result.remaining;
  } else if (result.status === 'full') {
    state = 'full';
    if (typeof result.remaining === 'number') count = CAP - result.remaining;
  } else if (result.status === 'guest') {
    state = 'guest';
  } else if (result.status === 'exempt' || result.status === 'unknown') {
    state = result.status;
  } else {
    state = 'wait';
  }
  paint();
  return result;
}
