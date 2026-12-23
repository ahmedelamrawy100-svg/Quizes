/* ══════════════════════════════════════════════════════════════════════
   Plot Twist — staff access gate
   ──────────────────────────────────────────────────────────────────────
   Every staff page used to decide "is this the owner / admin / tester?"
   from localStorage.getItem('loggedInUser') plus a public read of
   roles/users/<name>. localStorage is writable by anyone from devtools, so
   a player could put a staff name in it, reload the page and get the real
   panel. This module asks Firebase Auth who is actually signed in, turns
   that account's email (the same <name>@quizhub.com the login page signs
   in with) into a name, confirms the account exists in the database, and
   only then reads that account's rank.

   The rank rules themselves are unchanged: each page passes the same ranks
   it used before (plus any legacy grant node it accepted), so nothing gets
   wider access than it had.

   No static imports on purpose: the Firebase Auth SDK is pulled in only
   when a check actually runs, and a page can skip the Realtime Database
   SDK entirely while it only needs to know whether anybody is signed in.
   ══════════════════════════════════════════════════════════════════════ */

export const EMAIL_DOMAIN = '@quizhub.com';

const AUTH_SDK = 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
const DEFAULT_TIMEOUT_MS = 12000;

let authSdkPromise = null;
function loadAuthSdk() {
  if (!authSdkPromise) {
    authSdkPromise = import(AUTH_SDK).catch(function (e) {
      authSdkPromise = null;
      throw e;
    });
  }
  return authSdkPromise;
}

/* <name>@quizhub.com -> <name>, exactly like the login page does it.
   Anything that is not a site account returns ''. */
export function nameFromEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  const at = value.lastIndexOf('@');
  if (at < 1) return '';
  if (value.slice(at) !== EMAIL_DOMAIN) return '';
  return value.slice(0, at);
}

/* The same comma-list parsing the site already uses for roles, so a value
   like "Admin,Builder,Manager,Partner,Owner" keeps working. */
export function parseRanks(value) {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map(String).map(function (s) { return s.trim(); }).filter(Boolean);
  if (typeof value === 'object') return Object.keys(value).filter(function (k) { return value[k]; });
  return String(value).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

export function hasRank(ranks, rank) {
  const target = String(rank || '').trim().toLowerCase();
  if (!target) return false;
  return parseRanks(ranks).some(function (r) { return r.toLowerCase() === target; });
}

/* Who Firebase Auth has actually signed in. Resolves as soon as auth state
   is known; a slow or blocked SDK fails closed after timeoutMs. */
export async function signedInUser(app, timeoutMs, authModule) {
  const out = { uid: '', email: '', name: '', error: null };
  let auth;
  let mod;
  try {
    /* authModule is a test seam: the pages call this with two arguments and get
       the real SDK loaded above. */
    mod = authModule || await loadAuthSdk();
    auth = mod.getAuth(app);
  } catch (e) {
    out.error = e;
    return out;
  }

  const user = await new Promise(function (resolve) {
    let settled = false;
    let unsub = null;
    let timer = null;
    function done(u) {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try { if (unsub) unsub(); } catch (e) {}
      resolve(u || null);
    }
    timer = setTimeout(function () { done(auth.currentUser || null); }, Number(timeoutMs) || DEFAULT_TIMEOUT_MS);
    try {
      unsub = mod.onAuthStateChanged(auth, done, function () { done(null); });
    } catch (e) {
      done(null);
    }
  });

  if (!user) return out;
  out.uid = user.uid || '';
  out.email = user.email || '';
  out.name = nameFromEmail(out.email);
  return out;
}

/* Confirm the account exists in the database and read its rank.
   fb = { get, ref, db } — the page's own Firebase imports. */
export async function checkRanks(fb, name, ranks) {
  const out = { ok: false, name: name || '', roles: [], account: false, reason: 'not-account', error: null };
  if (!name) return out;
  if (!fb || typeof fb.get !== 'function' || typeof fb.ref !== 'function' || !fb.db) {
    out.reason = 'error';
    return out;
  }
  try {
    const snaps = await Promise.all([
      fb.get(fb.ref(fb.db, 'usernames/' + name)),
      fb.get(fb.ref(fb.db, 'roles/users/' + name))
    ]);
    const nameSnap = snaps[0];
    const roleSnap = snaps[1];
    const nameExists = !!(nameSnap && typeof nameSnap.exists === 'function' && nameSnap.exists());
    const roleExists = !!(roleSnap && typeof roleSnap.exists === 'function' && roleSnap.exists());
    if (!nameExists && !roleExists) {
      out.reason = 'not-account';
      return out;
    }
    out.account = true;
    out.roles = roleExists ? parseRanks(roleSnap.val()) : [];
    const wanted = parseRanks(ranks).map(function (r) { return r.toLowerCase(); });
    out.ok = wanted.some(function (w) { return out.roles.some(function (r) { return r.toLowerCase() === w; }); });
    out.reason = out.ok ? 'ok' : 'rank';
    return out;
  } catch (e) {
    out.reason = 'error';
    out.error = e;
    return out;
  }
}

/* The whole gate in one call.
   opts = { app, get, ref, db, ranks: [...], alsoPaths: ['roles/admins/'], timeoutMs }
   alsoPaths keeps any legacy "this node existing is a grant" rule a page had. */
export async function checkStaffAccess(opts) {
  const options = opts || {};
  const out = { ok: false, name: '', roles: [], uid: '', reason: 'no-auth', error: null };

  const who = await signedInUser(options.app, options.timeoutMs, options.authModule);
  if (who.error) {
    out.reason = 'error';
    out.error = who.error;
    return out;
  }
  if (!who.uid) return out;                     // nobody signed in
  out.uid = who.uid;
  if (!who.name) {                              // signed in, but not a site account
    out.reason = 'not-account';
    return out;
  }

  const check = await checkRanks(options, who.name, options.ranks);
  out.name = who.name;
  out.roles = check.roles;
  out.reason = check.reason;
  out.error = check.error;
  out.ok = check.ok;

  if (!out.ok && check.account && Array.isArray(options.alsoPaths) && options.alsoPaths.length) {
    try {
      const snaps = await Promise.all(options.alsoPaths.map(function (path) {
        return options.get(options.ref(options.db, path + who.name));
      }));
      if (snaps.some(function (s) { return s && typeof s.exists === 'function' && s.exists(); })) {
        out.ok = true;
        out.reason = 'grant';
      }
    } catch (e) {
      out.error = out.error || e;
    }
  }
  return out;
}
