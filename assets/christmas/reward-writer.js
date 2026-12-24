/* ==========================================================================
   Boss Rush — Christmas World · the trusted writer
   --------------------------------------------------------------------------
   window.PTChristmas.reward(claim) is the only door a seasonal payout can
   leave through. This file is the only thing behind that door.

   What it does with a claim, in order:

     1. WHO — reads the Firebase Auth session and refuses when there is none.
        The player it credits is the name on the session, never a name the
        claim carries, so a page cannot pay somebody else.
     2. WHICH GAME — the claim's source has to be a system listed in AWARDS
        below, and its awardId has to be a plain id. Nothing can invent an
        award, and nothing can name a module.
     3. HOW OFTEN — one transaction over the player's day node records the run
        and counts it in the same write: the same run claimed twice is refused,
        an award past its daily limit is refused, and the day's coin and XP
        ceilings hold.
     4. HOW MUCH — the payout is derived here from the score and the run's own
        max. The claim never carries an amount.
     5. WHAT IT PAID — the run record keeps the award, the score, the coins, the
        XP and the time, and a line is mirrored into reward_log for the owner,
        so any payout can be read back and audited.

   The numbers are the owner's, and they live in AWARDS, in one place.

   Honest limit, stated where it matters: this file runs in the browser, and
   the database it writes to is still open to anyone who has the URL. It makes
   a payout correct, bounded and repeat-proof. It cannot make it unforgeable.
   reward-rules.md in this folder is the rules file that closes that gap on the
   server side, and it is not deployed by this change.

   Loaded as a module, and only by the engine (christmas.js), which injects it
   once the season is live. It writes window.PTChristmasWriter when it is
   ready; until then the engine keeps refusing claims, which is the old
   behaviour and never a wrong payout.
   ========================================================================== */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, runTransaction, set } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

(function () {
  'use strict';

  var CONFIG = {
    apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
    authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
    databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
    projectId: "quiz-hub-app-f4cd0",
    storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
    messagingSenderId: "282772179392",
    appId: "1:282772179392:web:64646d757592b29ff3a025"
  };

  /* ---------------------------- the owner's numbers ------------------------
     coins and xp are what a full-score run pays at the award's own difficulty;
     the payout scales with score/max from the claim's proof, and -easy pays
     0.7 of it while -hard and -long pay 1.35. perDay is how many times that
     award can pay a player in one season day. Tune here and nowhere else. */
  var AWARDS = {
    'christmas-trivia':      { coins: 45, xp: 30, perDay: 5 },
    'christmas-memory':      { coins: 40, xp: 25, perDay: 5 },
    'christmas-snowball':    { coins: 40, xp: 25, perDay: 5 },
    'christmas-reindeer':    { coins: 40, xp: 25, perDay: 5 },
    'christmas-icepuzzle':   { coins: 40, xp: 25, perDay: 5 },
    'christmas-riddles':     { coins: 40, xp: 25, perDay: 5 },
    'christmas-song':        { coins: 40, xp: 25, perDay: 5 },
    'christmas-spotdiff':    { coins: 35, xp: 20, perDay: 5 },
    'christmas-gifthunt':    { coins: 35, xp: 20, perDay: 5 },
    /* a surprise event pays once per window, and the daily challenge once a day */
    'christmas-events':      { coins: 60, xp: 40, perDay: 3 },
    'christmas-events:daily': { coins: 120, xp: 80, perDay: 1 }
  };

  /* the ceiling on what the season can pay one player in a day, whatever the
     awards add up to. Reaching it refuses the claim rather than paying a
     remainder, so a refusal always means "nothing was written". */
  var LIMITS = { coinsPerDay: 400, xpPerDay: 250 };

  /* ------------------------------- firebase ------------------------------- */
  var app = null, db = null, auth = null;
  try {
    app = getApps().length ? getApps()[0] : initializeApp(CONFIG);
    db = getDatabase(app);
    auth = getAuth(app);
  } catch (e) {
    try { console.warn('[christmas writer] firebase did not start', e); } catch (err) {}
  }

  var WHO = { ready: false, name: '' };
  if (auth) {
    onAuthStateChanged(auth, function (u) {
      WHO.ready = true;
      WHO.name = u && u.email ? String(u.email).split('@')[0].toLowerCase() : '';
      /* the session is the authority on who is playing; the page's own marker
         is only a cache of it */
      if (WHO.name) { try { localStorage.setItem('loggedInUser', WHO.name); } catch (e) {} }
    });
  } else {
    WHO.ready = true;
  }

  function ready() {
    if (WHO.ready) { return Promise.resolve(); }
    return new Promise(function (res) {
      var waited = 0;
      var iv = window.setInterval(function () {
        waited += 100;
        if (WHO.ready || waited >= 5000) { window.clearInterval(iv); res(); }
      }, 100);
    });
  }

  /* --------------------------------- season -------------------------------- */
  var CFG = window.CHRISTMAS_CONFIG || {};

  function seasonStart() { return Date.parse((CFG.season && CFG.season.start) || ''); }
  function seasonEnd() { return Date.parse((CFG.season && CFG.season.end) || ''); }

  /* the ledger is keyed by the season's own start date, so next Christmas gets
     its own book without touching this file */
  function seasonKey() {
    var s = String((CFG.season && CFG.season.start) || '');
    var d = s.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : 'season';
  }

  /* the season's timezone offset, read from the config's own ISO string, so a
     "day" here is a day where the season lives and not where the visitor does */
  function offsetMinutes() {
    var m = /([+-])(\d{2}):(\d{2})$/.exec(String((CFG.season && CFG.season.start) || ''));
    if (!m) { return 0; }
    var n = Number(m[2]) * 60 + Number(m[3]);
    return m[1] === '-' ? -n : n;
  }

  function dayKey() {
    var t = new Date(Date.now() + offsetMinutes() * 60000);
    var mm = t.getUTCMonth() + 1, dd = t.getUTCDate();
    return t.getUTCFullYear() + '-' + (mm < 10 ? '0' + mm : mm) + '-' + (dd < 10 ? '0' + dd : dd);
  }

  function seasonLive() {
    var now = Date.now(), s = seasonStart(), e = seasonEnd();
    if (!isFinite(s) || !isFinite(e)) { return false; }
    return now >= s && now < e;
  }

  /* ------------------------------- the payout ------------------------------ */
  function payout(claim, award) {
    var proof = (claim.proof && typeof claim.proof === 'object') ? claim.proof : {};
    var score = Number(claim.score);
    if (!isFinite(score) || score < 0) { score = 0; }
    if (score > 1000000) { score = 1000000; }
    var max = Number(proof.max);
    var pct;
    if (isFinite(max) && max > 0) { pct = Math.min(score, max) / max; }
    else { pct = score > 0 ? 1 : 0; }
    var diff = 1;
    var id = String(claim.awardId || '');
    if (/-easy$/.test(id)) { diff = 0.7; }
    else if (/-hard$/.test(id) || /-long$/.test(id)) { diff = 1.35; }
    var coins = Math.floor(award.coins * pct * diff);
    var xp = Math.floor(award.xp * pct * diff);
    if (pct > 0 && coins < 1) { coins = 1; }
    if (pct > 0 && xp < 1) { xp = 1; }
    return { coins: coins, xp: xp, score: score, pct: Math.round(pct * 1000) / 1000 };
  }

  /* ------------------------------- the run id ------------------------------ */
  /* cyrb53: a stable 53-bit hash, hex. Two claims that describe the same run
     produce the same id, which is what makes a repeat claim refusable; a real
     second run differs in its proof (time, moves, answers), so it does not. */
  function hash53(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + '-' + (h1 >>> 0).toString(16);
  }

  function stable(v) {
    if (v === null || typeof v !== 'object') { return JSON.stringify(v); }
    if (Array.isArray(v)) { return '[' + v.map(stable).join(',') + ']'; }
    return '{' + Object.keys(v).sort().map(function (k) {
      return JSON.stringify(k) + ':' + stable(v[k]);
    }).join(',') + '}';
  }

  function runId(user, claim, day) {
    return hash53([user, String(claim.source || ''), String(claim.awardId || ''),
      String(claim.seasonId || ''), day, String(claim.score), stable(claim.proof || {})].join('|'));
  }

  /* ------------------------------- the credit ------------------------------ */
  function credit(user, coins, xp) {
    var out = { coins: null, xp: null };
    var jobs = [];
    if (coins > 0) {
      jobs.push(runTransaction(ref(db, 'users_data/' + user + '/coins'), function (v) {
        return (Number(v) || 0) + coins;
      }).then(function (r) {
        out.coins = r && r.snapshot ? r.snapshot.val() : null;
      }));
    }
    if (xp > 0) {
      jobs.push(runTransaction(ref(db, 'users_data/' + user + '/xp'), function (v) {
        return (Number(v) || 0) + xp;
      }).then(function (r) {
        out.xp = r && r.snapshot ? r.snapshot.val() : null;
      }));
    }
    return Promise.all(jobs).then(function () { return out; });
  }

  function no(reason, extra) {
    var out = { ok: false, reason: reason || 'refused' };
    if (extra) { Object.keys(extra).forEach(function (k) { out[k] = extra[k]; }); }
    return out;
  }

  /* -------------------------------- the claim ------------------------------ */
  var inFlight = {};

  function claim(raw) {
    var c = (raw && typeof raw === 'object') ? raw : {};
    return ready().then(function () {
      if (!db) { return no('writer-offline'); }
      var user = WHO.name;
      if (!user) { return no('signed-out'); }

      var source = String(c.source || '');
      var award = AWARDS[source];
      if (!award) { return no('unknown-award'); }

      var id = String(c.awardId || '');
      if (!/^[a-z0-9:_-]{1,64}$/.test(id)) { return no('bad-award'); }

      if (!seasonLive()) { return no('season-closed'); }

      var p = payout(c, award);
      if (p.coins <= 0 && p.xp <= 0) { return no('nothing-to-pay', { score: p.score }); }

      var day = dayKey();
      var rid = runId(user, c, day);
      if (inFlight[rid]) { return inFlight[rid]; }

      var path = 'reward_ledger/' + seasonKey() + '/' + user + '/' + day;
      var why = '';
      var paid = { coins: 0, xp: 0 };

      var work = runTransaction(ref(db, path), function (cur) {
        why = '';
        var node = (cur && typeof cur === 'object') ? cur : {};
        var runs = (node.runs && typeof node.runs === 'object') ? node.runs : {};
        var counts = (node.counts && typeof node.counts === 'object') ? node.counts : {};

        if (runs[rid]) { why = 'already-claimed'; return; }        /* this run is paid already */

        var used = Number(counts[id] || 0);
        if (used >= award.perDay) { why = 'daily-limit'; return; }  /* how often */

        var paidCoins = Number(node.coins || 0);
        var paidXp = Number(node.xp || 0);
        if (paidCoins + p.coins > LIMITS.coinsPerDay || paidXp + p.xp > LIMITS.xpPerDay) {
          why = 'daily-cap';
          return;
        }

        paid = { coins: p.coins, xp: p.xp };
        runs[rid] = {
          awardId: id, source: source, score: p.score, pct: p.pct,
          coins: p.coins, xp: p.xp, at: Date.now(), paid: false
        };
        counts[id] = used + 1;

        return { coins: paidCoins + p.coins, xp: paidXp + p.xp, runs: runs, counts: counts };
      }).then(function (res) {
        if (!res || !res.committed) { return no(why || 'refused'); }

        return credit(user, paid.coins, paid.xp).then(function (bal) {
          /* the run is marked paid only once the balance moved, so a record
             that still says paid:false is a payout that was reserved and did
             not land — visible to the owner, never silently counted */
          try {
            set(ref(db, path + '/runs/' + rid + '/paid'), true).catch(function () {});
            set(ref(db, 'reward_log/' + seasonKey() + '/' + day + '/' + user + '__' + rid), {
              user: user, awardId: id, source: source, score: p.score,
              coins: paid.coins, xp: paid.xp, at: Date.now(), verified: false
            }).catch(function () {});
          } catch (e) {}
          return {
            ok: true, reason: 'paid', claimId: rid, day: day,
            coins: paid.coins, xp: paid.xp, balance: bal, verified: false
          };
        });
      }).catch(function (e) {
        return no('writer-error', { error: String((e && e.message) || e) });
      });

      inFlight[rid] = work;
      var clear = function () { delete inFlight[rid]; };
      work.then(clear, clear);
      return work;
    });
  }

  window.PTChristmasWriter = {
    version: 1,
    claim: claim,
    awards: function () { return JSON.parse(JSON.stringify(AWARDS)); },
    limits: function () { return JSON.parse(JSON.stringify(LIMITS)); },
    /* what the writer would pay for a claim, without writing anything: the
       control center and a test can ask before a run is finished */
    quote: function (raw) {
      var c = (raw && typeof raw === 'object') ? raw : {};
      var award = AWARDS[String(c.source || '')];
      if (!award) { return null; }
      return payout(c, award);
    }
  };
})();
