/* ==========================================================================
   Plot Twist — notification core: one record shape, one node, one writer.

   Every meaningful event on the site writes exactly one record here, into the
   recipient's own list:

     user_notifications/<recipient>/<pushKey> = {
       v: 1,                    // shape version
       kind: 'dm',              // what happened (see KINDS below)
       category: 'social',      // social | system | admin | rewards
       title: 'رسالة جديدة من ahmed',
       body: 'أول 120 حرف من الرسالة',   // optional
       actor: 'ahmed',          // who did it ('' when the site itself did)
       link: 'messages.html?to=ahmed',   // where tapping goes
       time: 1766000000000,
       read: false
     }

   Readers (assets/ui/pt-notif.js drawer, notifications.html, notifications.js)
   read this shape and only this shape. Old rows written before this file
   existed carry { title, message, type, time, read } and no link; readers
   still show them, they just have nothing to open.

   Rules enforced here, not at the call sites:
     * a guest (no loggedInUser, or زائر/guest/unknown) never receives a record;
     * a social record is never written to the person who caused it
       (no "you sent yourself a message"); reward/admin records may be self;
     * nothing is written for a recipient that does not exist as a username;
     * no record is written with an empty title;
     * a record never carries private content. The database is world-readable
       (no published rules yet), so anyone may open the console and read this
       node. A record says THAT something happened and who did it; it never
       carries the message, the comment, the warning reason or the staff reply.
       KINDS marked privateBody have their body dropped here, so a call site
       that passes text by mistake still cannot leak it.

   What a record is not: proof. While the database is world-writable, anybody
   can write a record that looks like staff wrote it, and can edit a `read`
   flag. Records are a notification, not an audit trail: the site's own nodes
   (warnings/, banned_users/, roles/users, coins) stay the state, and they are
   equally forgeable until the rules are published. Do not make a record the
   only evidence of anything that matters.

   Loaded as a plain script (window.PTNotify) by every page that can produce an
   event, and imported for its side effect by notifications.js.
   ========================================================================== */
(function () {
  'use strict';

  if (window.PTNotify && window.PTNotify.version) { return; }

  /* a page may point this at another database (the QA fixture does); nothing
     in the site sets it, so in production it is the project's own RTDB */
  var RTDB = window.PT_NOTIFY_RTDB || 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var VERSION = 1;
  var GUEST_WORDS = ['', 'زائر', 'guest', 'unknown', 'null', 'undefined'];

  function norm(u) { return String(u == null ? '' : u).trim().toLowerCase(); }
  function isGuest(u) { return GUEST_WORDS.indexOf(norm(u)) >= 0; }
  function me() { var u = norm(localStorage.getItem('loggedInUser')); return isGuest(u) ? '' : u; }

  /* kind → where it lives and where tapping it goes. A call site may override
     category/link, but it never has to remember them. */
  var KINDS = {
    /* people */
    dm: { cat: 'social', privateBody: true, link: function (r) { return 'messages.html?to=' + encodeURIComponent(r.actor || ''); } },
    challenge: { cat: 'social', link: 'messages.html' },
    friend_request: { cat: 'social', link: 'inbox.html' },
    friend_accept: { cat: 'social', link: function (r) { return 'profile.html?user=' + encodeURIComponent(r.actor || ''); } },
    team_request: { cat: 'social', link: 'inbox.html' },
    team_accept: { cat: 'social', link: 'teams.html' },
    team_reject: { cat: 'social', link: 'teams.html' },
    team_add: { cat: 'social', link: 'teams.html' },
    team_kick: { cat: 'admin', link: 'teams.html' },
    comment_reply: { cat: 'social', privateBody: true, link: 'comments.html' },
    quiz_request: { cat: 'system', link: 'comments.html' },
    quiz_published: { cat: 'system', link: 'community-quizzes.html' },

    /* staff, to the player it happened to */
    staff_warn: { cat: 'admin', privateBody: true, link: 'profile.html' },
    staff_unwarn: { cat: 'admin', link: 'profile.html' },
    staff_ban: { cat: 'admin', privateBody: true, link: 'banned.html' },
    staff_unban: { cat: 'admin', link: 'index.html' },
    staff_kick: { cat: 'admin', privateBody: true, link: 'index.html' },
    staff_verify: { cat: 'admin', link: 'profile.html' },
    staff_unverify: { cat: 'admin', link: 'profile.html' },
    staff_badge: { cat: 'admin', link: 'badges.html' },
    staff_rank: { cat: 'admin', link: 'profile.html' },
    staff_coins: { cat: 'admin', link: 'shop.html' },
    staff_xp: { cat: 'admin', link: 'profile.html' },
    staff_message: { cat: 'admin', privateBody: true, link: 'inbox.html' },
    staff_announcement: { cat: 'system', link: 'notifications.html' },

    /* rewards */
    prize: { cat: 'rewards', link: 'shop.html' },
    reward: { cat: 'rewards', link: 'shop.html' },
    season_reward: { cat: 'rewards', link: 'season-pass.html' },
    boss_reward: { cat: 'rewards', link: 'boss.html' },
    auction_win: { cat: 'rewards', link: 'auctions.html' },

    /* fallback */
    info: { cat: 'system', link: '' }
  };

  /* kinds that may be written to the person who caused them */
  var SELF_OK = {
    staff_warn: 1, staff_unwarn: 1, staff_ban: 1, staff_unban: 1, staff_kick: 1,
    staff_verify: 1, staff_unverify: 1, staff_badge: 1, staff_rank: 1, staff_coins: 1,
    staff_xp: 1, staff_message: 1, staff_announcement: 1,
    prize: 1, reward: 1, season_reward: 1, boss_reward: 1, auction_win: 1,
    quiz_published: 1, quiz_request: 1, info: 1
  };

  function kindInfo(kind) { return KINDS[kind] || KINDS.info; }

  function url(path) { return RTDB + '/' + path + '.json'; }

  /* the site's usernames node is the list of real accounts; a typo in a target
     must not create a notification list for nobody. The cache lives a minute and
     a miss is re-checked fresh once, so a just-created account is not skipped. */
  var knownCache = null;
  var knownAt = 0;
  function fetchUsers() {
    return fetch(url('usernames'), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) { knownCache = v || {}; knownAt = Date.now(); return knownCache; })
      .catch(function () { return null; });
  }
  function knownUsers(fresh) {
    if (!fresh && knownCache && Date.now() - knownAt < 60000) { return Promise.resolve(knownCache); }
    return fetchUsers();
  }
  function accountExists(u) {
    return knownUsers(false).then(function (users) {
      if (!users) { return true; }                 // list unreachable: do not swallow the event
      if (users[u]) { return true; }
      return knownUsers(true).then(function (again) {
        if (!again) { return true; }
        if (again[u]) { return true; }
        return fetch(url('users_data/' + encodeURIComponent(u)), { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (v) { return v !== null && v !== undefined; })
          .catch(function () { return true; });
      });
    });
  }

  function post(path, value) {
    return fetch(url(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    }).then(function (r) {
      if (!r.ok) { throw new Error('write failed: ' + r.status); }
      return r.json();
    });
  }

  /* send one record. opts:
       to, kind, title, body, actor, link, category, time
     Resolves {ok:true, id} or {ok:false, skipped:'reason'} — it never throws,
     so a failed notification can not break the action that caused it. */
  function send(opts) {
    opts = opts || {};
    var kind = String(opts.kind || 'info');
    var to = norm(opts.to);
    var actor = norm(opts.actor != null ? opts.actor : me());
    var title = String(opts.title == null ? '' : opts.title).trim();
    var info = kindInfo(kind);
    var rec = {
      v: VERSION,
      kind: kind,
      category: opts.category || info.cat,
      title: title,
      /* private kinds never keep the text: the node is world-readable */
      body: info.privateBody ? '' : String(opts.body == null ? '' : opts.body).trim(),
      actor: actor,
      link: opts.link != null ? String(opts.link) : defaultLink(kind, { actor: actor, to: to }),
      time: Number(opts.time) || Date.now(),
      read: false
    };

    /* no session, no record: a signed-out visitor must not be able to write
       anything into anybody's list, its own included */
    if (!me()) { return Promise.resolve({ ok: false, skipped: 'guest' }); }
    if (isGuest(to)) { return Promise.resolve({ ok: false, skipped: 'guest' }); }
    if (!rec.title) { return Promise.resolve({ ok: false, skipped: 'no-title' }); }
    if (actor && actor === to && !SELF_OK[kind]) { return Promise.resolve({ ok: false, skipped: 'self' }); }

    return accountExists(to).then(function (exists) {
      if (!exists) { return { ok: false, skipped: 'unknown-user' }; }
      return post('user_notifications/' + encodeURIComponent(to), rec)
        .then(function (res) { return { ok: true, id: (res && res.name) || '', to: to, kind: kind }; })
        .catch(function (e) { return { ok: false, skipped: 'write-failed', error: String(e && e.message || e) }; });
    });
  }

  function defaultLink(kind, r) {
    var l = kindInfo(kind).link;
    return typeof l === 'function' ? l(r || {}) : (l || '');
  }

  /* one record per recipient, same words for each */
  function sendMany(targets, opts) {
    var list = (targets || []).map(norm).filter(function (u) { return !isGuest(u); });
    var seen = {};
    list = list.filter(function (u) { if (seen[u]) { return false; } seen[u] = 1; return true; });
    return Promise.all(list.map(function (u) {
      return send(Object.assign({}, opts, { to: u }));
    }));
  }

  /* read side: the same normalization the writers use, so a row written by
     shop.html or an older admin panel still renders */
  function normalize(id, n) {
    n = n || {};
    var kind = String(n.kind || n.type || 'info');
    return {
      id: id,
      kind: kind,
      category: n.category || kindInfo(kind).cat,
      title: String(n.title || ''),
      body: String(n.body != null ? n.body : (n.message != null ? n.message : '')),
      actor: String(n.actor || ''),
      link: String(n.link || ''),
      time: Number(n.time) || 0,
      read: !!n.read,
      legacy: !n.v
    };
  }

  function list(user) {
    var u = norm(user || me());
    if (isGuest(u)) { return Promise.resolve([]); }
    return fetch(url('user_notifications/' + encodeURIComponent(u)), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) {
        return Object.keys(v || {}).map(function (id) { return normalize(id, v[id]); })
          .sort(function (a, b) { return b.time - a.time; });
      })
      .catch(function () { return []; });
  }

  function unreadCount(user) {
    return list(user).then(function (rows) {
      return rows.filter(function (n) { return !n.read; }).length;
    });
  }

  function patch(path, value) {
    return fetch(url(path), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  function markRead(id, user) {
    var u = norm(user || me());
    if (isGuest(u) || !id) { return Promise.resolve(false); }
    return patch('user_notifications/' + encodeURIComponent(u) + '/' + encodeURIComponent(id), { read: true });
  }

  function markAllRead(user) {
    var u = norm(user || me());
    if (isGuest(u)) { return Promise.resolve(false); }
    return list(u).then(function (rows) {
      var upd = {};
      rows.forEach(function (n) { if (!n.read) { upd[n.id + '/read'] = true; } });
      if (!Object.keys(upd).length) { return true; }
      return patch('user_notifications/' + encodeURIComponent(u), upd);
    });
  }

  function remove(id, user) {
    var u = norm(user || me());
    if (isGuest(u) || !id) { return Promise.resolve(false); }
    return fetch(url('user_notifications/' + encodeURIComponent(u) + '/' + encodeURIComponent(id)), { method: 'DELETE' })
      .then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  window.PTNotify = {
    version: VERSION,
    me: me,
    isGuest: isGuest,
    KINDS: KINDS,
    kindInfo: kindInfo,
    send: send,
    sendMany: sendMany,
    list: list,
    unreadCount: unreadCount,
    markRead: markRead,
    markAllRead: markAllRead,
    remove: remove,
    normalize: normalize
  };
})();
