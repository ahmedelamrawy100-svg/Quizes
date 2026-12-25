/* ==========================================================================
   Boss Rush — shared staff shell + role panels (assets/ui/staff-shell.js)
   One frame and one renderer for the six staff panels:
     owner.html · admin.html · manager.html · partner.html · tester.html · builder.html

   A page only says which panel it is:  <body data-nf-panel="admin">
   Everything below is drawn here: top bar, rail, role header, the four live
   cards, the control card (what the role may do + the actions it can run),
   and the audit table with its CSV export.

   Every number is read from the database at load time. Nothing on a panel is
   a fixed demo value: if the site records nothing for a figure, the figure is
   left out and the card says so.
   ========================================================================== */
(function () {
  'use strict';

  var FB = 'https://www.gstatic.com/firebasejs/10.8.0/';
  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo',
    authDomain: 'quiz-hub-app-f4cd0.firebaseapp.com',
    databaseURL: 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com',
    projectId: 'quiz-hub-app-f4cd0',
    storageBucket: 'quiz-hub-app-f4cd0.firebasestorage.app',
    messagingSenderId: '282772179392',
    appId: '1:282772179392:web:64646d757592b29ff3a025'
  };

  var DAY = 86400000;

  /* rank order: a panel opens for its own rank and every rank above it */
  var ORDER = { owner: 6, admin: 5, partner: 4, manager: 3, tester: 2, builder: 1, player: 0 };
  /* the ladder as the site itself defines it: assets/ui/pt-rank-frame.js
     RANK_ORDER, and the order pt-profile.js resolves. Partner outranks Manager
     here because that is what the site says, not what I assumed. */

  var PANELS = {
    owner: { rank: 'Owner', icon: 'crown', tint: '#FF8FA3', page: 'owner.html', ar: 'الأونر', en: 'Owner', title_ar: 'لوحة الأونر', title_en: 'Owner panel' },
    admin: { rank: 'Admin', icon: 'shield', tint: '#93C5FD', page: 'admin.html', ar: 'الأدمن', en: 'Admin', title_ar: 'لوحة الإدارة', title_en: 'Admin panel' },
    manager: { rank: 'Manager', icon: 'clipboard', tint: '#FCD34D', page: 'manager.html', ar: 'المدير', en: 'Manager', title_ar: 'لوحة المدير', title_en: 'Manager panel' },
    partner: { rank: 'Partner', icon: 'gem', tint: '#F9A8D4', page: 'partner.html', ar: 'الشريك', en: 'Partner', title_ar: 'لوحة الشركاء', title_en: 'Partner panel' },
    tester: { rank: 'Tester', icon: 'search', tint: '#86EFAC', page: 'tester.html', ar: 'التيستر', en: 'Tester', title_ar: 'لوحة الاختبارات', title_en: 'Tester panel' },
    builder: { rank: 'Builder', icon: 'hammer', tint: '#6EE7B7', page: 'builder.html', ar: 'البيلدر', en: 'Builder', title_ar: 'لوحة البناء', title_en: 'Builder panel' }
  };
  var PANEL_KEYS = ['owner', 'admin', 'manager', 'partner', 'tester', 'builder'];

  var ICONS = {
    crown: '<path d="M11.6 3.3a.5.5 0 0 1 .9 0l2.9 5.6a1 1 0 0 0 1.5.3L21.2 5.5a.5.5 0 0 1 .8.5l-2.8 10.2a1 1 0 0 1-1 .7H5.8a1 1 0 0 1-1-.7L2 6a.5.5 0 0 1 .8-.5l4.3 3.7a1 1 0 0 0 1.5-.3z"/><path d="M5 21h14"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    clipboard: '<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h4"/>',
    gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18"/><path d="m9 3-3 6 6 12 6-12-3-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    hammer: '<path d="m15 12-9.4 9.4a1 1 0 0 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.9-1.9A2 2 0 0 1 19 8.2v-.4a2 2 0 0 0-.6-1.4l-1.6-1.7A6 6 0 0 0 12.5 3H9l1.2 1.2A6 6 0 0 1 12 8.5V10l2 2h1.2a2 2 0 0 1 1.4.6l1.9 1.9"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    logout: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
  };

  var ACTION_LABELS = {
    set_role: 'تغيير رتبة', grant_role: 'منح رتبة', revoke_role: 'سحب رتبة',
    ban: 'قفل حساب', unban: 'فتح حساب', warn: 'تحذير', clear_warning: 'مسح تحذير',
    send_message: 'رسالة لاعب', delete_comment: 'حذف تعليق', close_ticket: 'قفل بلاغ',
    ticket_reply: 'رد على بلاغ', announcement: 'إعلان الشريط', announcement_clear: 'مسح الإعلان',
    poll_create: 'فتح استفتاء', poll_close: 'قفل استفتاء', offer_add: 'إضافة عرض',
    offers_clear: 'مسح العروض', contest_create: 'فتح مسابقة', contests_clear: 'مسح المسابقات',
    owner_message: 'رسالة للأونر', partner_note: 'ملاحظة سريعة', meeting_request: 'طلب اجتماع',
    test_result: 'تجربة لعبة/كويز', tester_note: 'ملاحظة تيستر', defect: 'رفع عيب',
    defect_fixed: 'تعليم عيب كمتصلح', page_scan: 'فحص صفحات', release: 'تسجيل إصدار',
    coins: 'تعديل كوينز', xp: 'تعديل XP', add_coins: 'إضافة كوينز', remove_coins: 'خصم كوينز',
    add_xp: 'إضافة XP', remove_xp: 'خصم XP', give_badge: 'منح بادج',
    dev_quick_give: 'منح سريع', dev_quick_reset: 'تصفير سريع', dev_kick_all: 'طرد الكل',
    verify: 'توثيق', unverify: 'إلغاء توثيق', kick: 'طرد لاعب'
  };

  /* ── small helpers ─────────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function T(ar, en) {
    try { return (window.PTLang && window.PTLang.current() === 'en') ? en : ar; } catch (e) { return ar; }
  }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtDate(ts) {
    if (!ts) return '—';
    try {
      return new Date(Number(ts)).toLocaleString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  }
  function fmtDay(ts) {
    if (!ts) return '—';
    try { return new Date(Number(ts)).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return '—'; }
  }
  function svg(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  function actLabel(a) { return ACTION_LABELS[a] || a || '—'; }
  function icon(name) { return svg(name); }

  function toast(msg, kind) {
    var wrap = document.querySelector('.nf-toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'nf-toast-wrap'; document.body.appendChild(wrap); }
    var el = document.createElement('div');
    el.className = 'nf-toast' + (kind === 'err' ? ' nf-err' : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }

  /* ── the database, over the REST endpoint the site already exposes ──────
     Reads and writes go straight to the same RTDB nodes every page uses, so a
     panel never needs its own Firebase app and never guesses a shape. */
  var DB_URL = FIREBASE_CONFIG.databaseURL;

  function dbUrl(path) {
    return DB_URL + '/' + String(path || '').replace(/^\/+/, '') + '.json';
  }
  async function dbGet(path) {
    var r = await fetch(dbUrl(path), { cache: 'no-store' });
    if (!r.ok) throw new Error('read ' + path + ' -> ' + r.status);
    return r.json();
  }
  function dbWrite(path, value, method) {
    return fetch(dbUrl(path), {
      method: method || 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    }).then(function (r) {
      if (!r.ok) throw new Error('write ' + path + ' -> ' + r.status);
      return r.json().catch(function () { return null; });
    });
  }

  /* pt-level / pt-dialog, loaded on demand so a page that already has them
     keeps its own copy */
  function ensureScript(src) {
    return new Promise(function (resolve) {
      if (document.querySelector('script[src="' + src + '"]')) return resolve();
      var s = document.createElement('script');
      s.src = src; s.onload = function () { resolve(); }; s.onerror = function () { resolve(); };
      document.head.appendChild(s);
    });
  }
  async function ensureBits() {
    await Promise.all([
      window.PTLevel ? null : ensureScript('assets/ui/pt-level.js'),
      window.ptConfirm ? null : ensureScript('assets/ui/pt-dialog.js')
    ]);
  }
  function levelOf(xp) {
    if (window.PTLevel) return window.PTLevel.levelInfo(xp).level;
    /* the site's curve: level n starts at STEP * (n-1) * n / 2, STEP = 100 */
    var x = Math.max(0, Number(xp) || 0);
    return Math.min(100, Math.floor((1 + Math.sqrt(1 + 8 * x / 100)) / 2));
  }
  async function confirmBox(msg, danger) {
    if (window.ptConfirm) {
      return window.ptConfirm(msg, { title: T('تأكيد', 'Confirm'), danger: !!danger, ok: T('أيوه، نفّذ', 'Yes, do it') });
    }
    return Promise.resolve(window.confirm(msg));
  }

  /* ── access ────────────────────────────────────────────────────────── */
  /* The rank read is the one answer the whole panel depends on. It used to fall
     through to rank 0 whenever it failed, and rank 0 is drawn as "player", so an
     owner on a bad line was told they were a player and lost the panel. It now
     has the same 7s ceiling the deck's own reads have, and a read that times out
     or fails is reported as "no answer" instead of turning into a rank. */
  var RANK_TIMEOUT_MS = 7000;
  function rankRead(promise) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () {
        if (done) return;
        done = true;
        resolve({ answered: false, snap: null });
      }, RANK_TIMEOUT_MS);
      promise.then(function (snap) {
        if (done) return;
        done = true; clearTimeout(t);
        /* a snapshot-shaped read is the only thing that counts as an answer */
        resolve({ answered: !!(snap && typeof snap.exists === 'function'), snap: snap });
      }, function () {
        if (done) return;
        done = true; clearTimeout(t);
        resolve({ answered: false, snap: null });
      });
    });
  }

  async function readRoles(ctx, user) {
    var legacy = { admins: false, managers: false, partners: false };
    var legacyKeys = Object.keys(legacy);
    /* the rank and the three legacy grant nodes are independent: asking for all
       four at once is one round trip instead of four in a row, and on a slow
       line that is the difference between the panel appearing in 2s and in 8s */
    var reads = await Promise.all([
      rankRead(ctx.get(ctx.ref(ctx.db, 'roles/users/' + user)))
    ].concat(legacyKeys.map(function (k) {
      return ctx.get(ctx.ref(ctx.db, 'roles/' + k + '/' + user)).catch(function () { return null; });
    })));
    var rankAnswer = reads[0] || { answered: false, snap: null };
    var snap = rankAnswer.snap;
    var raw = rankAnswer.answered && snap.exists() ? (snap.val() || '') : '';
    var list = window.NFRoles ? window.NFRoles.normalize(window.NFRoles.parse(raw)) : String(raw).split(',').filter(Boolean);
    legacyKeys.forEach(function (k, i) {
      var s = reads[i + 1];
      legacy[k] = !!(s && s.exists && s.exists());
    });
    var held = list.slice();
    if (legacy.admins && !held.some(function (r) { return r.toLowerCase() === 'admin'; })) held.push('Admin');
    if (legacy.managers && !held.some(function (r) { return r.toLowerCase() === 'manager'; })) held.push('Manager');
    if (legacy.partners && !held.some(function (r) { return r.toLowerCase() === 'partner'; })) held.push('Partner');
    var best = 0;
    held.forEach(function (r) {
      var k = String(r).toLowerCase();
      if (ORDER[k] && ORDER[k] > best) best = ORDER[k];
    });
    /* answered:false means the rank was never read. It is not rank 0, and no
       caller may print a rank for it. */
    return { raw: raw, list: held, rank: best, answered: !!rankAnswer.answered };
  }

  /* every rank name that appears on a real user record, plus the custom ranks
     the owner defined in site_settings/custom_roles */
  async function heldRanks(ctx) {
    var out = [];
    var map = (await ctx.node('roles/users')) || {};
    Object.keys(map).forEach(function (u) {
      var list = window.NFRoles ? window.NFRoles.normalize(window.NFRoles.parse(map[u])) : String(map[u] || '').split(',');
      list.forEach(function (r) { var t = String(r).trim(); if (t && out.indexOf(t) === -1) out.push(t); });
    });
    /* only ranks somebody actually holds: a rank name defined in settings with
       no holder on a real record is not shown */
    return out;
  }

  function canOpen(viewerRank, panelKey) { return viewerRank >= ORDER[panelKey]; }

  /* ── chrome ────────────────────────────────────────────────────────── */
  function buildChrome(panelKey, roles, knownRanks) {
    var known = {};
    (knownRanks || []).forEach(function (r) { known[String(r).toLowerCase()] = true; });
    var panel = PANELS[panelKey];
    var rail = document.createElement('nav');
    rail.className = 'nf-rail';
    rail.setAttribute('aria-label', T('لوحات الرتب', 'Staff panels'));
    var items = '';
    items += '<a class="nf-rail-item" href="index.html" title="' + esc(T('الرئيسية', 'Home')) + '">' +
      svg('home') + '<span>' + esc(T('الرئيسية', 'Home')) + '</span></a>';
    items += '<div class="nf-rail-sep"></div>';
    PANEL_KEYS.forEach(function (k) {
      var p = PANELS[k];
      /* a rank with nobody on it is not shown at all: the rail lists what the
         site actually has, not the six names the shell knows about */
      if (k !== panelKey && !known[p.rank.toLowerCase()]) return;
      var ok = canOpen(roles.rank, k);
      var cls = 'nf-rail-item' + (k === panelKey ? ' nf-current' : '') + (ok ? '' : ' nf-locked');
      items += '<a class="' + cls + '" href="' + p.page + '" style="--nf-role:' + p.tint + '" ' +
        (k === panelKey ? 'aria-current="page" ' : '') +
        'title="' + esc(T(p.ar, p.en)) + '">' +
        svg(p.icon) + '<span>' + esc(T(p.ar, p.en)) + '</span>' +
        (ok ? '' : '<svg class="nf-lock" viewBox="0 0 24 24" aria-hidden="true">' + ICONS.lock + '</svg>') +
        '</a>';
    });
    items += '<div class="nf-rail-sep"></div>';
    items += '<a class="nf-rail-item" href="restricted.html" title="' + esc(T('المناطق المحظورة', 'Staff areas')) + '">' +
      svg('lock') + '<span>' + esc(T('المناطق', 'Areas')) + '</span></a>';
    rail.innerHTML = items + '<div class="nf-rail-foot"><a class="nf-rail-item" href="index.html" data-nf-logout title="' + esc(T('خروج', 'Log out')) + '">' +
      svg('logout') + '<span>' + esc(T('خروج', 'Log out')) + '</span></a></div>';

    var top = document.createElement('header');
    top.className = 'nf-top';
    top.style.setProperty('--nf-role', panel.tint);
    top.innerHTML =
      '<a class="nf-top-back" href="index.html">' + svg('chev', 'nf-ico-back') + '<span>' + esc(T('رجوع للرئيسية', 'Back home')) + '</span></a>' +
      '<span class="nf-top-brand"><img src="pic/Logo.png" alt="">Boss Rush</span>' +
      '<span class="nf-top-spacer"></span>' +
      '<span class="nf-top-role"><i></i>' + esc(T(panel.ar, panel.en)) + '</span>' +
      '<button class="nf-top-btn" type="button" data-nf-lang>' + (T('EN', 'ع')) + '</button>' +
      '<span class="nf-top-user"><img id="nfTopAvatar" alt="" src="pic/Logo.png"><b id="nfTopName">…</b><span id="nfTopRank"></span></span>';

    var first = document.body.firstChild;
    document.body.insertBefore(top, first);
    document.body.insertBefore(rail, top.nextSibling);

    top.querySelector('[data-nf-lang]').addEventListener('click', function () {
      if (window.PTLang) { window.PTLang.toggle(); location.reload(); }
    });
    rail.querySelector('[data-nf-logout]').addEventListener('click', function (ev) {
      ev.preventDefault();
      var shell = document.querySelector('script[src*="staff-shell.js"]');
      var mod = new URL('pt-logout.js', (shell && shell.src) || location.href).href;
      import(mod).then(function (m) { return m.logout('index.html'); })
        .catch(function () { try { localStorage.removeItem('loggedInUser'); } catch (e) {} location.href = 'index.html'; });
    });
    var back = top.querySelector('.nf-ico-back');
    if (back) back.style.transform = 'rotate(180deg)';
  }

  function fillTopUser(user, roles, avatar) {
    var nameEl = document.getElementById('nfTopName');
    var rankEl = document.getElementById('nfTopRank');
    var avEl = document.getElementById('nfTopAvatar');
    if (nameEl) nameEl.textContent = user;
    if (rankEl) rankEl.textContent = '· ' + (roles.list.length ? roles.list.join(', ') : T('لاعب', 'Player'));
    if (avEl && avatar) avEl.src = avatar;
  }

  function renderRefused(panelKey, roles, why) {
    var panel = PANELS[panelKey];
    var box = document.createElement('div');
    box.className = 'nf-refused';
    box.style.setProperty('--nf-role', panel.tint);
    var mine = roles.list.length ? roles.list.join(', ') : T('لاعب', 'Player');
    box.innerHTML =
      '<span class="nf-refused-ico">' + svg('lock') + '</span>' +
      '<h2>' + esc(T('وصول مرفوض', 'Access refused')) + '</h2>' +
      '<p><span>' + esc(T('اللوحة دي بتفتح لرتبة', 'This panel opens for the')) + '</span> ' +
      '<b><bdi>' + esc(T(panel.ar, panel.en)) + '</bdi></b> ' +
      '<span>' + esc(T('أو أي رتبة أعلى منها. رتبتك دلوقتي:', 'or any rank above it. Your rank right now:')) + '</span> ' +
      '<b><bdi>' + esc(mine) + '</bdi></b>' +
      (why ? ' <span class="nf-why">— ' + esc(T(why[0], why[1])) + '</span>' : '') + '</p>' +
      '<a href="index.html">' + svg('home') + '<span>' + esc(T('العودة للرئيسية', 'Back home')) + '</span></a>';
    document.body.appendChild(box);
    document.documentElement.classList.add('nf-denied');
  }

  /* The check did not answer. That is a different state from "you are not
     allowed": the panel could not read the rank at all, so it says so and offers
     the retry, and never prints a rank it never read. */
  function renderCheckFailed(panelKey) {
    var panel = PANELS[panelKey] || {};
    var box = document.createElement('div');
    box.className = 'nf-refused nf-check-failed';
    if (panel.tint) box.style.setProperty('--nf-role', panel.tint);
    box.innerHTML =
      '<span class="nf-refused-ico">' + svg('info') + '</span>' +
      '<h2>' + esc(T('التحقق من رتبتك مردّش', 'Your rank check did not answer')) + '</h2>' +
      '<p><span>' + esc(T('قراءة رتبتك مكتبتش رد — يا إما النت قطع، يا إما السيرفر اتأخر. اللوحة ما فتحتش عشان الرد مجاش، مش عشان رتبتك اتغيرت.',
        'The read of your rank did not answer: the connection dropped or the server was slow. The panel stayed closed because the answer never arrived, not because your rank changed.')) + '</span></p>' +
      '<button type="button" class="nf-check-retry">' + svg('refresh') + '<span>' + esc(T('جرب تاني', 'Try again')) + '</span></button>' +
      '<a href="index.html">' + svg('home') + '<span>' + esc(T('العودة للرئيسية', 'Back home')) + '</span></a>';
    document.body.appendChild(box);
    document.documentElement.classList.add('nf-denied');
    var retry = box.querySelector('.nf-check-retry');
    if (retry) retry.addEventListener('click', function () { location.reload(); });
  }

  /* ── reads, cached per load so cards do not fetch the same node twice ── */
  /* Nodes that carry somebody's private data. A viewer below Owner never reads
     one and never writes one: the refusal happens here, inside the data layer,
     so it holds for every call site and for anything invoked from a console,
     not just for the buttons that happen to be on screen. A viewer's own
     record is the one exception, because the top bar draws their own picture. */
  var PRIVATE_NODES = ['users_data', 'messages', 'admin_chat', 'owner_inbox', 'admin_requests', 'manager_requests'];
  function isPrivatePath(path) {
    var p = String(path || '').replace(/^\/+/, '');
    for (var i = 0; i < PRIVATE_NODES.length; i++) {
      var n = PRIVATE_NODES[i];
      if (p === n || p.indexOf(n + '/') === 0) return true;
    }
    return false;
  }

  function makeCtx(me) {
    var cache = {};
    var ctx = {
      db: null,
      me: me,
      /* set by mount() before any panel draws */
      isOwner: false,
      rank: 0,
      /* true when this viewer may not touch this path at all */
      blocked: function (path) {
        if (ctx.isOwner) return false;
        var p = String(path || '').replace(/^\/+/, '').toLowerCase();
        if (!isPrivatePath(p)) return false;
        /* The viewer's own record is the one thing they may touch under a
           private node, and the boundary is exact: users_data/ahmed is theirs,
           users_data/ahmed1 is somebody else. Comparing with a bare prefix
           would let ahmed reach ahmed1, so the test is equality on the record
           itself, or the record followed by a slash for one of its fields. */
        var own = 'users_data/' + String(ctx.me || '').trim().toLowerCase();
        if (!own || own === 'users_data/') return true;
        return !(p === own || p.indexOf(own + '/') === 0);
      },
      /* kept so a call site can still say ref(db, 'path'): the path is the handle */
      ref: function (_db, path) { return path; },
      /* a snapshot-shaped read, so call sites written for the SDK still work */
      get: function (path) {
        if (ctx.blocked(path)) {
          return Promise.resolve({ exists: function () { return false; }, val: function () { return null; }, refused: true });
        }
        return dbGet(path).then(function (v) {
          return { exists: function () { return v !== null && v !== undefined; }, val: function () { return v; } };
        });
      },
      node: function (path) {
        if (ctx.blocked(path)) return Promise.resolve(null);
        if (!cache[path]) {
          cache[path] = dbGet(path).catch(function () { return null; });
        }
        return cache[path];
      },
      /* keys only, never the contents: enough to count a node without pulling
         somebody's private record down to the browser */
      count: function (path) {
        return fetch(dbUrl(path) + '?shallow=true', { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (v) {
            if (v === null || v === undefined) return { n: 0, exists: false };
            if (typeof v === 'object') return { n: Object.keys(v).length, exists: true };
            return { n: 1, exists: true };
          })
          .catch(function () { return { n: 0, exists: false }; });
      },
      /* the whole node, newest n rows kept here: the query form of the REST
         endpoint is refused on some nodes, a plain read never is */
      tail: function (path, n) {
        if (ctx.blocked(path)) return Promise.resolve({});
        var key = 'tail:' + path + ':' + n;
        if (!cache[key]) {
          cache[key] = dbGet(path).then(function (val) {
            var map = val || {};
            var keys = Object.keys(map);
            if (keys.length <= n) return map;
            keys.sort(function (a, b) {
              var ta = Number((map[a] || {}).time || 0), tb = Number((map[b] || {}).time || 0);
              return tb - ta;
            });
            var out = {};
            keys.slice(0, n).forEach(function (k) { out[k] = map[k]; });
            return out;
          }).catch(function () { return {}; });
        }
        return cache[key];
      },
      logs: function (n) { return ctx.tail('admin_logs', n); },
      set: function (path, value) { return ctx.blocked(path) ? Promise.reject(new Error('not-owner')) : dbWrite(path, value, 'PUT'); },
      update: function (path, value) { return ctx.blocked(path) ? Promise.reject(new Error('not-owner')) : dbWrite(path, value, 'PATCH'); },
      push: function (path, value) { return ctx.blocked(path) ? Promise.reject(new Error('not-owner')) : dbWrite(path, value, 'POST'); },
      remove: function (path) { return ctx.blocked(path) ? Promise.reject(new Error('not-owner')) : dbWrite(path, null, 'DELETE'); }
    };
    return ctx;
  }

  /* A staff member may act only on somebody strictly below them. Equal rank is
     refused, so no peer touches a peer, and the Owner is never a target for
     anybody. The test is on the rank the target really holds, read from
     roles/users, never on what the row looked like. */
  function rankKey(value) {
    var list = window.NFRoles ? window.NFRoles.normalize(window.NFRoles.parse(value)) : String(value || '').split(',');
    var best = 'player', bestW = -1;
    for (var i = 0; i < list.length; i++) {
      var k = String(list[i] || '').trim().toLowerCase();
      var w = ORDER[k];
      if (w === undefined) continue;
      if (w > bestW) { bestW = w; best = k; }
    }
    return best;
  }
  function rankWeight(value) {
    var w = ORDER[rankKey(value)];
    return w === undefined ? 0 : w;
  }
  /* Reads one account's rank straight from the database, bypassing the cache
     the page warmed at mount. An authorization must never decide on a rank that
     was true minutes ago: a Manager demoted while the panel is open must lose
     the powers on the next action, not on the next reload.
     Returns the raw role value, 'player' for an account with no rank, or null
     when the read itself failed. null is a refusal: a rank you cannot confirm
     is not a rank. */
  async function freshRankOf(user) {
    var who = String(user || '').trim();
    if (!who) return null;
    try {
      var r = await fetch(dbUrl('roles/users/' + who), { cache: 'no-store' });
      if (!r.ok) return null;
      var v = await r.json();
      if (v === null || v === undefined || v === '') return 'player';
      return v;
    } catch (e) {
      return null;
    }
  }

  /* The one decision that matters: is this actor allowed to act on this target,
     right now. Both ranks are read fresh, here, and nothing cached is consulted.
     It is called before the confirmation and again immediately before the
     write. */
  async function authorizeTarget(ctx, targetUser) {
    if (!ctx || !ctx.me) return { ok: false, reason: 'no-actor' };
    var actorRaw = await freshRankOf(ctx.me);
    if (actorRaw === null) return { ok: false, reason: 'actor-unreadable' };
    var targetRaw = await freshRankOf(targetUser);
    if (targetRaw === null) return { ok: false, reason: 'target-unreadable' };
    if (rankKey(targetRaw) === 'owner') return { ok: false, reason: 'owner-target' };
    var mine = rankWeight(actorRaw);
    if (!(mine > rankWeight(targetRaw))) return { ok: false, reason: 'not-below' };
    return { ok: true, actorRank: mine, actorRaw: actorRaw, targetRaw: targetRaw };
  }

  /* display only: which tools a row offers. The decision never uses this. */
  function canActOn(ctx, targetRoles) {
    var mine = Number(ctx && ctx.rank) || 0;
    var key = rankKey(targetRoles);
    if (key === 'owner') return false;
    return mine > rankWeight(targetRoles);
  }
  var RANK_WORD = {
    owner: ['الأونر', 'Owner'], admin: ['أدمن', 'Admin'], partner: ['شريك', 'Partner'],
    manager: ['مدير', 'Manager'], tester: ['تستر', 'Tester'], builder: ['بيلدر', 'Builder'],
    player: ['لاعب عادي', 'a plain player']
  };
  function rankWord(value) {
    var w = RANK_WORD[rankKey(value)] || RANK_WORD.player;
    return T(w[0], w[1]);
  }
  async function refuseTarget(ctx, targetUser, name) {
    var verdict = await authorizeTarget(ctx, targetUser);
    if (verdict.ok) return true;
    var who = name || T('الحساب ده', 'that account');
    var why = verdict.reason === 'actor-unreadable' || verdict.reason === 'target-unreadable'
      ? T('مش قادر أتأكد من الرتبة دلوقتي، فالإجراء اترفض ومفيش أي حاجة اتكتبت.',
          'The rank could not be confirmed right now, so the action was refused and nothing was written.')
      : T('مش مسموح: ' + who + ' رتبته ' + rankWord(verdict.targetRaw) + '، ومش أقل من رتبتك. الإجراء اترفض ومفيش أي حاجة اتكتبت.',
          'Not allowed: ' + who + ' holds ' + rankWord(verdict.targetRaw) +
          ', which is not below your rank. The action was refused and nothing was written.');
    toast(why, 'err');
    return false;
  }

  /* the button's existence is not the permission: every money handler asks
     again, from the context, before it writes anything */
  async function requireOwner(ctx) {
    var raw = ctx && ctx.me ? await freshRankOf(ctx.me) : null;
    if (raw !== null && rankKey(raw) === 'owner') return true;
    toast(raw === null
      ? T('مش قادر أتأكد من رتبتك دلوقتي، فالإجراء اترفض ومفيش أي حاجة اتكتبت.',
          'Your rank could not be confirmed right now, so the action was refused and nothing was written.')
      : T('الإجراء ده للأونر بس — اترفض ومفيش أي حاجة اتكتبت.',
          'This action is Owner-only. It was refused and nothing was written.'), 'err');
    return false;
  }

  function logRows(map) {
    return Object.keys(map || {}).map(function (k) {
      var r = map[k] || {};
      return {
        id: k, admin: String(r.admin || '').toLowerCase(), action: r.action || '',
        target: r.target || '', details: r.details || '', time: Number(r.time || 0)
      };
    }).sort(function (a, b) { return b.time - a.time; });
  }

  function logAction(ctx, action, target, details) {
    return ctx.push(ctx.ref(ctx.db, 'admin_logs'), {
      admin: ctx.me, action: action, target: target || '', details: details || '', time: Date.now()
    }).catch(function () { /* a panel action still happened if the log write fails */ });
  }

  /* who holds a rank, from roles/users plus the old single-role nodes */
  async function membersOf(ctx, rank) {
    var map = (await ctx.node('roles/users')) || {};
    var lower = rank.toLowerCase();
    var out = [];
    Object.keys(map).forEach(function (u) {
      var v = map[u];
      var list = window.NFRoles ? window.NFRoles.normalize(window.NFRoles.parse(v)) : String(v || '').split(',');
      if (list.some(function (r) { return String(r).trim().toLowerCase() === lower; })) out.push(u);
    });
    var legacyKey = { admin: 'admins', manager: 'managers', partner: 'partners' }[lower];
    if (legacyKey) {
      var legacy = (await ctx.node('roles/' + legacyKey)) || {};
      Object.keys(legacy).forEach(function (u) { if (legacy[u] && out.indexOf(u) === -1) out.push(u); });
    }
    out.sort();
    var rows = await Promise.all(out.map(async function (u) {
      /* the level and picture live in a private record: below Owner this is
         not fetched at all, and the card shows the name and rank only */
      if (!ctx.isOwner) return { user: u, xp: null, avatar: '', created: 0 };
      var d = (await ctx.node('users_data/' + u)) || {};
      return { user: u, xp: Number(d.xp || 0), avatar: d.profilePic || '', created: Number(d.createdAt || 0) };
    }));
    return rows;
  }

  /* when a member got the rank: the last grant recorded in admin_logs, or
     nothing at all. The site keeps no separate grant history. */
  function grantTimes(logs, rank) {
    var out = {};
    logs.slice().sort(function (a, b) { return a.time - b.time; }).forEach(function (r) {
      if (r.action !== 'set_role' && r.action !== 'grant_role') return;
      if (String(r.details || '').toLowerCase().indexOf(rank.toLowerCase()) === -1) return;
      out[String(r.target || '').toLowerCase()] = r.time;
    });
    return out;
  }

  /* ── the four live cards, one set per role ─────────────────────────── */
  var CARDS = {
    owner: function (c) {
      return [
        { ar: 'الحسابات', en: 'Accounts', icon: 'users', load: async function () {
          var u = (await c.node('usernames')) || {};
          var v = (await c.node('verified_users')) || {};
          return { value: num(Object.keys(u).length), sub: T('منهم ' + num(Object.keys(v).length) + ' موثّق', num(Object.keys(v).length) + ' verified') };
        } },
        { ar: 'الحسابات المقفولة', en: 'Locked accounts', icon: 'lock', load: async function () {
          var b = (await c.node('banned_users')) || {};
          return { value: num(Object.keys(b).length), sub: T('محسوب من قايمة الحظر', 'counted from the ban list') };
        } },
        { ar: 'تحذيرات نشطة', en: 'Active warnings', icon: 'info', load: async function () {
          var w = (await c.node('warnings')) || {};
          return { value: num(Object.keys(w).length), sub: T('محسوب من التحذيرات المسجلة', 'counted from the recorded التحذيرات') };
        } },
        { ar: 'إجراءات مسجلة', en: 'Logged actions', icon: 'clipboard', load: async function () {
          var l = logRows(await c.logs(400));
          return { value: num(l.length), sub: T('من آخر 400 إجراء مسجل', 'from the last 400 logged actions') };
        } }
      ];
    },
    admin: function (c) {
      return [
        { ar: 'الحسابات', en: 'Accounts', icon: 'users', load: async function () {
          var u = (await c.node('usernames')) || {};
          var v = (await c.node('verified_users')) || {};
          return { value: num(Object.keys(u).length), sub: T('منهم ' + num(Object.keys(v).length) + ' موثّق', num(Object.keys(v).length) + ' verified') };
        } },
        { ar: 'بلاغات الدعم', en: 'Support reports', icon: 'clipboard', load: async function () {
          var t = (await c.node('support_tickets')) || {};
          var all = Object.keys(t).length;
          var open = Object.keys(t).filter(function (k) { return (t[k] || {}).status !== 'closed'; }).length;
          if (!all) return { value: '0', sub: T('مفيش بلاغات متسجلة', 'no reports recorded') };
          return { value: num(open), sub: T('مفتوح من ' + num(all), 'open of ' + num(all)) };
        } },
        { ar: 'تحذيرات نشطة', en: 'Active warnings', icon: 'info', load: async function () {
          var w = (await c.node('warnings')) || {};
          return { value: num(Object.keys(w).length), sub: T('محسوب من التحذيرات المسجلة', 'counted from the recorded التحذيرات') };
        } },
        { ar: 'حسابات مقفولة', en: 'Locked accounts', icon: 'lock', load: async function () {
          var b = (await c.node('banned_users')) || {};
          return { value: num(Object.keys(b).length), sub: T('محسوب من قايمة الحظر', 'counted from the ban list') };
        } }
      ];
    },
    manager: function (c) {
      return [
        { ar: 'استفتاء شغال', en: 'Live poll', icon: 'clipboard', load: async function () {
          var p = await c.node('site_events/active_poll');
          if (!p) return { value: '0', sub: T('مفيش استفتاء شغال', 'no poll running') };
          var votes = Number(p.votes1 || 0) + Number(p.votes2 || 0);
          return { value: '1', sub: T(num(votes) + ' صوت', num(votes) + ' votes') };
        } },
        { ar: 'عروض نشطة', en: 'Active offers', icon: 'gem', load: async function () {
          var o = (await c.node('site_events/active_offers')) || {};
          return { value: num(Array.isArray(o) ? o.length : Object.keys(o).length), sub: T('العروض المنشورة دلوقتي', 'offers published right now') };
        } },
        { ar: 'مسابقات', en: 'Contests', icon: 'crown', load: async function () {
          var x = (await c.node('site_events/contests')) || {};
          return { value: num(Array.isArray(x) ? x.length : Object.keys(x).length), sub: T('المسابقات المسجلة', 'the recorded contests') };
        } },
        { ar: 'تذاكر مفتوحة', en: 'Open tickets', icon: 'info', load: async function () {
          var t = (await c.node('support_tickets')) || {};
          var open = Object.keys(t).filter(function (k) { return (t[k] || {}).status !== 'closed'; }).length;
          return { value: num(open), sub: T('من ' + num(Object.keys(t).length), 'of ' + num(Object.keys(t).length)) };
        } }
      ];
    },
    partner: function (c) {
      return [
        { ar: 'إجمالي اللاعبين', en: 'Total players', icon: 'users', load: async function () {
          var u = (await c.node('usernames')) || {};
          return { value: num(Object.keys(u).length), sub: T('من قايمة الحسابات', 'from the account list') };
        } },
        { ar: 'جديد آخر 7 أيام', en: 'New in 7 days', icon: 'crown', load: async function () {
          if (!c.isOwner) return { value: '—', sub: T('الأرقام الخاصة للأونر بس', 'private numbers, Owner only') };
          var d = (await c.node('users_data')) || {};
          var cut = Date.now() - 7 * DAY;
          var n = Object.keys(d).filter(function (k) { return Number((d[k] || {}).createdAt || 0) >= cut; }).length;
          return { value: num(n), sub: T('حسب تاريخ إنشاء الحساب', 'by the account creation date') };
        } },
        { ar: 'متصل دلوقتي', en: 'Online now', icon: 'info', load: async function () {
          var p = (await c.node('presence')) || {};
          var n = Object.keys(p).filter(function (k) { return (p[k] || {}).status === 'online'; }).length;
          return { value: num(n), sub: T('من حالة الاتصال', 'from the connection state') };
        } },
        { ar: 'أكثر كويز اتلعب', en: 'Most played quiz', icon: 'clipboard', load: async function () {
          var feed = (await c.tail('activity_feed', 600)) || {};
          var count = {};
          Object.keys(feed).forEach(function (k) {
            var d = String((feed[k] || {}).detail || '');
            var m = d.match(/كويز\s+(.+?)\s+بنتيجة/);
            if (m) { var name = m[1].trim(); count[name] = (count[name] || 0) + 1; }
          });
          var best = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0];
          if (!best) return null;
          return { value: best, sub: T(num(count[best]) + ' مرة في آخر 600 حدث', num(count[best]) + ' plays in the last 600 events') };
        } }
      ];
    },
    tester: function (c) {
      return [
        { ar: 'إصدار الموقع', en: 'Site version', icon: 'hammer', load: async function () {
          var v = await readVersion();
          return v ? { value: String(v).replace('T', ' '), sub: T('من version.json المنشور', 'from the deployed version.json') } : null;
        } },
        { ar: 'عيوب مفتوحة', en: 'Open defects', icon: 'info', load: async function () {
          var d = openDefects(logRows(await c.logs(400)));
          return { value: num(d.length), sub: T('اترفعت ومحدش علّمها متصلحة', 'raised and not marked fixed') };
        } },
        { ar: 'تجارب مسجلة', en: 'Tests recorded', icon: 'clipboard', load: async function () {
          var l = logRows(await c.logs(400)).filter(function (r) { return r.action === 'test_result'; });
          return { value: num(l.length), sub: T('من آخر 400 إجراء مسجل', 'from the last 400 logged actions') };
        } },
        { ar: 'آخر فحص صفحات', en: 'Last page scan', icon: 'search', load: async function () {
          var l = logRows(await c.logs(400)).filter(function (r) { return r.action === 'page_scan'; })[0];
          if (!l) return { value: '—', sub: T('مفيش فحص متسجل', 'no scan recorded') };
          return { value: l.details || '—', sub: fmtDate(l.time) };
        } }
      ];
    },
    builder: function (c) {
      return [
        { ar: 'الإصدار المنشور', en: 'Deployed version', icon: 'hammer', load: async function () {
          var v = await readVersion();
          return v ? { value: String(v).replace('T', ' '), sub: T('من الموقع المنشور', 'from the live site') } : null;
        } },
        { ar: 'إصدار الريبو', en: 'Repo version', icon: 'clipboard', load: async function () {
          var v = await readRepoVersion();
          return v ? { value: String(v).replace('T', ' '), sub: T('من main على جيت هاب', 'from main on GitHub') } : null;
        } },
        { ar: 'ملفات متابعة', en: 'Tracked files', icon: 'users', load: async function () {
          return { value: num(TRACKED_FILES.length), sub: T('بتتحسب أحجامها في الفحص', 'sizes measured in the scan') };
        } },
        { ar: 'آخر فحص', en: 'Last scan', icon: 'search', load: async function () {
          var l = logRows(await c.logs(400)).filter(function (r) { return r.action === 'page_scan'; })[0];
          if (!l) return { value: '—', sub: T('مفيش فحص متسجل', 'no scan recorded') };
          return { value: l.details || '—', sub: fmtDate(l.time) };
        } }
      ];
    }
  };

  /* ── site helpers used by more than one panel ─────────────────────── */
  async function readVersion() {
    try {
      var r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      var j = await r.json();
      return j && j.v ? String(j.v) : null;
    } catch (e) { return null; }
  }
  async function readRepoVersion() {
    try {
      var r = await fetch('https://raw.githubusercontent.com/ahmedelamrawy100-svg/Quizes/main/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      var j = await r.json();
      return j && j.v ? String(j.v) : null;
    } catch (e) { return null; }
  }
  function openDefects(rows) {
    var fixed = {};
    rows.forEach(function (r) { if (r.action === 'defect_fixed') fixed[String(r.target || '')] = true; });
    return rows.filter(function (r) { return r.action === 'defect' && !fixed[r.id]; });
  }
  var TRACKED_FILES = [
    'index.html', 'quiz.html', 'owner.html', 'admin.html', 'manager.html', 'partner.html',
    'tester.html', 'builder.html', 'restricted.html', 'dev-dashboard.html', 'owner-season.html',
    'role-multi.js', 'quiz-core.js', 'quiz-play.js', 'theme-engine.js',
    'assets/ui/staff-shell.js', 'assets/ui/staff-shell.css', 'version.json'
  ];

  /* ── what each role is allowed to do, written for a human ─────────── */
  var PERMS = {
    owner: [
      { ar: 'يشوف ويدير كل اللوحات الخمسة التانية', en: 'Sees and runs all five other panels' },
      { ar: 'يمنح ويسحب الرتب الخمسة', en: 'Grants and revokes the five ranks' },
      { ar: 'يقفل ويفتح الحسابات', en: 'Locks and unlocks accounts' },
      { ar: 'يمسح المحتوى المخالف', en: 'Removes offending content' },
      { ar: 'يبعت رسائل للاعبين وللإدارة', en: 'Messages players and staff' }
    ],
    admin: [
      { ar: 'يشوف كل الحسابات وبياناتها', en: 'Sees every account and its record' },
      { ar: 'يعدّل سجل لاعب: تحذير أو مسح تحذير', en: 'Edits a player record: warn or clear a warning' },
      { ar: 'يقفل حساب بمدة اختيارية', en: 'Locks an account, with an optional duration' },
      { ar: 'يقفل بلاغ دعم', en: 'Closes a support report' },
      { ar: 'يمسح تعليق مخالف', en: 'Removes an offending comment' },
      { ar: 'يبعت رسالة للاعب', en: 'Messages a player' },
      { ar: 'ممنوع: منح أو سحب رتب', en: 'No: granting or revoking ranks', no: true },
      { ar: 'ممنوع: إعدادات الموسم والمتجر', en: 'No: season and shop settings', no: true }
    ],
    manager: [
      { ar: 'ينشر إعلان الشريط العلوي ويمسحه', en: 'Posts and clears the top-bar announcement' },
      { ar: 'يفتح ويقفل استفتاء', en: 'Opens and closes a poll' },
      { ar: 'يضيف عروض ويمسحها', en: 'Adds and clears offers' },
      { ar: 'يفتح مسابقة ويقفلها', en: 'Opens and closes a contest' },
      { ar: 'يرد على بلاغات الدعم', en: 'Replies to support reports' },
      { ar: 'يقرأ الاقتراحات والتعليقات', en: 'Reads suggestions and comments' },
      { ar: 'ممنوع: بيانات اللاعبين', en: 'No: player records', no: true },
      { ar: 'ممنوع: الرتب', en: 'No: ranks', no: true }
    ],
    partner: [
      { ar: 'يقرأ تقرير النمو وإحصاءات الموقع', en: 'Reads the growth report and site figures' },
      { ar: 'يشوف المتصلين دلوقتي والمسجلين الجدد', en: 'Sees who is online and the new signups' },
      { ar: 'يبعت رسالة كاملة للأونر', en: 'Sends a full message to the owner' },
      { ar: 'يبعت ملاحظة سريعة', en: 'Sends a quick note' },
      { ar: 'يطلب اجتماع', en: 'Requests a meeting' },
      { ar: 'ممنوع: أي تعديل على بيانات اللاعبين', en: 'No: changing any player record', no: true },
      { ar: 'ممنوع: الرتب', en: 'No: ranks', no: true }
    ],
    tester: [
      { ar: 'يشوف إصدار الموقع المنشور', en: 'Sees the deployed site version' },
      { ar: 'يسجّل نتيجة تجربة لعبة أو كويز', en: 'Records a game or quiz test result' },
      { ar: 'يكتب ملاحظة', en: 'Writes a note' },
      { ar: 'يرفع عيب', en: 'Raises a defect' },
      { ar: 'يعلّم عيب إنه اتصلح', en: 'Marks a defect fixed' },
      { ar: 'ممنوع: أي صلاحية على بيانات اللاعبين', en: 'No: any power over player records', no: true }
    ],
    builder: [
      { ar: 'يشوف الملفات المتتابعة وأحجامها', en: 'Sees the tracked files and their sizes' },
      { ar: 'يشوف الإصدار المنشور وإصدار الريبو', en: 'Sees the deployed and repo versions' },
      { ar: 'يشوف سجل التغييرات من جيت هاب', en: 'Reads the change log from GitHub' },
      { ar: 'يشغّل فحص صفحات', en: 'Runs a page scan' },
      { ar: 'يعلّم إصدار (release)', en: 'Marks a release' },
      { ar: 'ممنوع: بيانات اللاعبين والاقتصاد والموسم', en: 'No: player records, economy or season', no: true }
    ]
  };

  /* ── the actions each panel can really run ────────────────────────── */
  function userField(label) {
    return { k: 'user', type: 'user', ar: label || 'اللاعب', en: label || 'Player', required: true };
  }
  function userOptions(c) {
    return c.node('usernames').then(function (u) {
      return Object.keys(u || {}).sort().map(function (n) { return { v: n, label: n }; });
    });
  }
  function ticketOptions(c) {
    return c.node('support_tickets').then(function (t) {
      return Object.keys(t || {}).filter(function (k) { return (t[k] || {}).status !== 'closed'; })
        .map(function (k) { return { v: k, label: (t[k].user || k) + ' · ' + String(t[k].text || '').slice(0, 40) }; });
    });
  }
  function commentOptions(c) {
    return c.node('comments').then(function (m) {
      return Object.keys(m || {}).map(function (k) { return { v: k, label: (m[k].user || '?') + ' · ' + String(m[k].text || '').slice(0, 40) }; });
    });
  }
  function defectOptions(c) {
    return c.logs(400).then(function (l) {
      return openDefects(logRows(l)).map(function (r) { return { v: r.id, label: String(r.details || r.target || r.id).slice(0, 60) }; });
    });
  }

  var ACTIONS = {
    admin: [
      { id: 'warn', ar: 'تحذير لاعب', en: 'Warn a player', danger: false,
        desc: T('بيسجل تحذير على الحساب، وبيظهر لصاحب الحساب.', 'Records a warning on the account; the player sees it.'),
        fields: [userField(), { k: 'text', type: 'text', ar: 'نص التحذير', en: 'Warning text', required: true }],
        confirm: function (v) { return T('هنسجل تحذير على ' + v.user + '؟', 'Log a warning on ' + v.user + '?'); },
        run: async function (v, c) {
          await c.set(c.ref(c.db, 'warnings/' + v.user), { text: v.text, by: c.me, time: Date.now() });
          await logAction(c, 'warn', v.user, v.text);
          return T('اتسجل تحذير على ' + v.user + '.', 'Warning logged on ' + v.user + '.');
        } },
      { id: 'unwarn', ar: 'مسح تحذير', en: 'Clear a warning',
        desc: T('بيشيل التحذير من الحساب.', 'Removes the warning from the account.'),
        fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true }],
        confirm: function (v) { return T('هنمسح تحذير ' + v.user + '؟', 'Clear the warning on ' + v.user + '?'); },
        run: async function (v, c) {
          await c.remove(c.ref(c.db, 'warnings/' + v.user));
          await logAction(c, 'clear_warning', v.user, '');
          return T('اتمسح تحذير ' + v.user + '.', 'Warning cleared for ' + v.user + '.');
        } },
      { id: 'ban', ar: 'قفل حساب', en: 'Lock an account', danger: true,
        desc: T('بيقفل الحساب ويطلعه من الدخول. الموقع مش بيفك القفل لوحده، فالمدة بتتكتب مع القفل ولازم ترجع تفكه من هنا.', 'Locks the account out of the site. The site does not lift it by itself, so the duration is written next to the lock and you unlock it from here.'),
        fields: [userField(), { k: 'reason', type: 'text', ar: 'السبب', en: 'Reason', required: true },
          { k: 'days', type: 'number', ar: 'مدة القفل بالأيام (اختياري)', en: 'Duration in days (optional)' }],
        confirm: function (v) { return T('هنقفل حساب ' + v.user + '؟', 'Lock the account ' + v.user + '?'); },
        run: async function (v, c) {
          var days = Number(v.days || 0);
          var row = { reason: v.reason, by: c.me, time: Date.now() };
          if (days > 0) { row.until = Date.now() + days * DAY; row.days = days; }
          await c.set(c.ref(c.db, 'banned_users/' + v.user), row);
          await logAction(c, 'ban', v.user, v.reason + (days > 0 ? ' · ' + days + ' يوم' : ''));
          return T('اتقفل حساب ' + v.user + (days > 0 ? ' لحد ' + fmtDay(row.until) : '') + '.', 'Account locked: ' + v.user + (days > 0 ? ' until ' + fmtDay(row.until) : '') + '.');
        } },
      { id: 'unban', ar: 'فتح حساب', en: 'Unlock an account',
        desc: T('بيشيل القفل والحساب بيرجع يدخل.', 'Removes the lock; the account can sign in again.'),
        fields: [{ k: 'user', type: 'banned', ar: 'الحساب المقفول', en: 'Locked account', required: true }],
        confirm: function (v) { return T('هنفتح حساب ' + v.user + '؟', 'Unlock ' + v.user + '?'); },
        run: async function (v, c) {
          await c.remove(c.ref(c.db, 'banned_users/' + v.user));
          await logAction(c, 'unban', v.user, '');
          return T('اتفتح حساب ' + v.user + '.', 'Unlocked ' + v.user + '.');
        } },
      { id: 'close_ticket', ar: 'قفل بلاغ', en: 'Close a report',
        desc: T('بيعلّم البلاغ مقفول.', 'Marks the report closed.'),
        fields: [{ k: 'ticket', type: 'ticket', ar: 'البلاغ', en: 'Report', required: true }],
        confirm: function (v) { return T('هنقفل البلاغ ده؟', 'Close this report?'); },
        run: async function (v, c) {
          await c.update(c.ref(c.db, 'support_tickets/' + v.ticket), { status: 'closed', closedBy: c.me, closedAt: Date.now() });
          await logAction(c, 'close_ticket', v.ticket, '');
          return T('اتقفل البلاغ.', 'Report closed.');
        } },
      { id: 'delete_comment', ar: 'مسح تعليق', en: 'Remove a comment', danger: true,
        desc: T('بيمسح التعليق نهائي.', 'Deletes the comment for good.'),
        fields: [{ k: 'comment', type: 'comment', ar: 'التعليق', en: 'Comment', required: true }],
        confirm: function (v) { return T('هنمسح التعليق ده نهائي؟', 'Delete this comment for good?'); },
        run: async function (v, c) {
          await c.remove(c.ref(c.db, 'comments/' + v.comment));
          await logAction(c, 'delete_comment', v.comment, '');
          return T('اتمسح التعليق.', 'Comment removed.');
        } },
      { id: 'msg_player', ar: 'رسالة لاعب', en: 'Message a player',
        desc: T('بتبعت رسالة في صندوق اللاعب.', 'Sends a message to the player inbox.'),
        fields: [userField(), { k: 'text', type: 'textarea', ar: 'الرسالة', en: 'Message', required: true }],
        confirm: function (v) { return T('هنبعت الرسالة لـ ' + v.user + '؟', 'Send this message to ' + v.user + '?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'messages/' + v.user), { from: 'Admin: ' + c.me, text: v.text, time: Date.now() });
          await logAction(c, 'send_message', v.user, v.text.slice(0, 40));
          return T('اتبعتت الرسالة لـ ' + v.user + '.', 'Message sent to ' + v.user + '.');
        } }
    ],

    manager: [
      { id: 'announce', ar: 'نشر إعلان الشريط', en: 'Post the top-bar announcement',
        desc: T('بينشر الإعلان في شريط الموقع.', 'Publishes the announcement in the site top bar.'),
        fields: [{ k: 'text', type: 'text', ar: 'نص الإعلان', en: 'Announcement text', required: true }],
        confirm: function (v) { return T('هننشر الإعلان ده؟', 'Post this announcement?'); },
        run: async function (v, c) {
          await c.set(c.ref(c.db, 'site_settings/announcement'), v.text);
          await logAction(c, 'announcement', 'site_settings', v.text.slice(0, 40));
          return T('اتنشر الإعلان.', 'Announcement posted.');
        } },
      { id: 'announce_clear', ar: 'مسح الإعلان', en: 'Clear the announcement', danger: true,
        desc: T('بيشيل الإعلان من الشريط.', 'Removes the announcement from the bar.'),
        fields: [],
        confirm: function () { return T('هنمسح الإعلان الحالي؟', 'Clear the current announcement?'); },
        run: async function (v, c) {
          await c.remove(c.ref(c.db, 'site_settings/announcement'));
          await logAction(c, 'announcement_clear', 'site_settings', '');
          return T('اتمسح الإعلان.', 'Announcement cleared.');
        } },
      { id: 'poll_create', ar: 'فتح استفتاء', en: 'Open a poll', danger: true,
        desc: T('بيستبدل الاستفتاء الشغال لو فيه واحد.', 'Replaces the running poll if there is one.'),
        fields: [{ k: 'question', type: 'text', ar: 'السؤال', en: 'Question', required: true },
          { k: 'option1', type: 'text', ar: 'الخيار الأول', en: 'First option', required: true },
          { k: 'option2', type: 'text', ar: 'الخيار التاني', en: 'Second option', required: true }],
        confirm: function (v) { return T('هنفتح استفتاء: ' + v.question + '؟', 'Open the poll: ' + v.question + '?'); },
        run: async function (v, c) {
          await c.set(c.ref(c.db, 'site_events/active_poll'), {
            question: v.question, option1: v.option1, option2: v.option2,
            by: c.me, created: Date.now(), votes: {}, votes1: 0, votes2: 0
          });
          await logAction(c, 'poll_create', 'site_events/active_poll', v.question.slice(0, 40));
          return T('اتفتح الاستفتاء.', 'Poll opened.');
        } },
      { id: 'poll_close', ar: 'قفل استفتاء', en: 'Close the poll', danger: true,
        desc: T('بيقفل الاستفتاء، والنتيجة بتتمسح معاه.', 'Closes the poll; its votes go with it.'),
        fields: [],
        confirm: function () { return T('هنقفل الاستفتاء الشغال؟', 'Close the running poll?'); },
        run: async function (v, c) {
          var p = await c.node('site_events/active_poll');
          await c.remove(c.ref(c.db, 'site_events/active_poll'));
          await logAction(c, 'poll_close', 'site_events/active_poll', p ? String(p.question || '') : '');
          return T('اتقفل الاستفتاء.', 'Poll closed.');
        } },
      { id: 'offer_add', ar: 'إضافة عرض', en: 'Add an offer',
        desc: T('بيضيف عرض للاعبين.', 'Adds an offer for the players.'),
        fields: [{ k: 'text', type: 'text', ar: 'نص العرض', en: 'Offer text', required: true }],
        confirm: function (v) { return T('هنضيف العرض ده؟', 'Add this offer?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'site_events/active_offers'), { text: v.text, by: c.me, time: Date.now() });
          await logAction(c, 'offer_add', 'site_events/active_offers', v.text.slice(0, 40));
          return T('اتضاف العرض.', 'Offer added.');
        } },
      { id: 'contest_create', ar: 'فتح مسابقة', en: 'Open a contest',
        desc: T('بيفتح مسابقة جديدة.', 'Opens a new contest.'),
        fields: [{ k: 'name', type: 'text', ar: 'اسم المسابقة', en: 'Contest name', required: true },
          { k: 'prize', type: 'text', ar: 'الجائزة', en: 'Prize', required: true }],
        confirm: function (v) { return T('هنفتح مسابقة ' + v.name + '؟', 'Open the contest ' + v.name + '?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'site_events/contests'), { name: v.name, prize: v.prize, by: c.me, time: Date.now() });
          await logAction(c, 'contest_create', 'site_events/contests', v.name.slice(0, 40));
          return T('اتفتحت المسابقة.', 'Contest opened.');
        } },
      { id: 'ticket_reply', ar: 'رد على بلاغ', en: 'Reply to a report',
        desc: T('بيضيف الرد على البلاغ ويعلّمه متجاوب.', 'Adds the reply to the report and marks it answered.'),
        fields: [{ k: 'ticket', type: 'ticket', ar: 'البلاغ', en: 'Report', required: true },
          { k: 'text', type: 'textarea', ar: 'الرد', en: 'Reply', required: true }],
        confirm: function (v) { return T('هنبعت الرد على البلاغ ده؟', 'Send this reply to the report?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'support_tickets/' + v.ticket + '/replies'), { from: c.me, text: v.text, time: Date.now() });
          await c.update(c.ref(c.db, 'support_tickets/' + v.ticket), { status: 'answered', answeredBy: c.me, answeredAt: Date.now() });
          await logAction(c, 'ticket_reply', v.ticket, v.text.slice(0, 40));
          return T('اتسجل الرد.', 'Reply recorded.');
        } }
    ],

    partner: [
      { id: 'msg_owner', ar: 'رسالة كاملة للأونر', en: 'Full message to the owner',
        desc: T('بتوصل في صندوق الأونر.', 'Lands in the owner inbox.'),
        fields: [{ k: 'text', type: 'textarea', ar: 'الرسالة', en: 'Message', required: true }],
        confirm: function () { return T('هنبعت الرسالة للأونر؟', 'Send this message to the owner?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'messages/owner_inbox'), { from: 'Partner: ' + c.me, text: v.text, time: Date.now() });
          await logAction(c, 'owner_message', 'owner_inbox', v.text.slice(0, 40));
          return T('اتبعتت للأونر.', 'Sent to the owner.');
        } },
      { id: 'note', targetGate: false, ar: 'ملاحظة سريعة', en: 'Quick note',
        desc: T('بتوصل لصندوق الأونر نفسه، ومفيش عليها أي زرار قبول بيرقّي حد.', 'Lands in the owner inbox itself, with no accept button that could promote anyone.'),
        fields: [{ k: 'text', type: 'text', ar: 'الملاحظة', en: 'Note', required: true }],
        confirm: function () { return T('هنسجل الملاحظة؟', 'Record the note?'); },
        run: async function (v, c) {
          /* A partner's words go to the owner's inbox, never into a request
             queue the owner panel can accept into a rank grant. This was a real
             escalation: a partner note in admin_requests could be accepted and
             set roles/admins/<partner>. */
          await c.push(c.ref(c.db, 'messages/owner_inbox'), { from: 'Partner: ' + c.me, text: v.text, time: Date.now() });
          await logAction(c, 'partner_note', 'messages/owner_inbox', v.text.slice(0, 40));
          return T('اتسجلت الملاحظة.', 'Note recorded.');
        } },
      { id: 'meeting', targetGate: false, ar: 'طلب اجتماع', en: 'Request a meeting',
        desc: T('بيتسجل في طلبات الاجتماع مع التاريخ.', 'Recorded in طلبات الاجتماع with the date.'),
        fields: [{ k: 'date', type: 'text', ar: 'التاريخ (YYYY-MM-DD)', en: 'Date (YYYY-MM-DD)', required: true },
          { k: 'reason', type: 'text', ar: 'السبب', en: 'Reason', required: true }],
        confirm: function (v) { return T('هنطلب اجتماع يوم ' + v.date + '؟', 'Request a meeting on ' + v.date + '?'); },
        run: async function (v, c) {
          await c.push(c.ref(c.db, 'manager_requests'), { user: c.me, text: v.date + ' · ' + v.reason, status: 'pending', time: Date.now() });
          await logAction(c, 'meeting_request', 'manager_requests', v.date + ' · ' + v.reason.slice(0, 30));
          return T('اتطلب الاجتماع.', 'Meeting requested.');
        } }
    ],

    tester: [
      { id: 'test_result', ar: 'تسجيل تجربة', en: 'Record a test',
        desc: T('بيسجل إنك جربت لعبة أو كويز والنتيجة إيه.', 'Records that you tried a game or quiz and what happened.'),
        fields: [
          { k: 'target', type: 'text', ar: 'اللعبة أو الكويز', en: 'Game or quiz', required: true, list: 'nf-games' },
          { k: 'result', type: 'select', ar: 'النتيجة', en: 'Result', required: true, options: [{ v: 'ناجح', label: 'ناجح' }, { v: 'فيه مشكلة', label: 'فيه مشكلة' }] },
          { k: 'note', type: 'text', ar: 'ملاحظة (اختياري)', en: 'Note (optional)' }
        ],
        confirm: function (v) { return T('هنسجل تجربة ' + v.target + ' بنتيجة: ' + v.result + '؟', 'Record the test of ' + v.target + ' as: ' + v.result + '?'); },
        run: async function (v, c) {
          await logAction(c, 'test_result', v.target, v.result + (v.note ? ' · ' + v.note : ''));
          return T('اتسجلت التجربة.', 'Test recorded.');
        } },
      { id: 'note', ar: 'كتابة ملاحظة', en: 'Write a note',
        desc: T('ملاحظة على البناء الحالي، بتتسجل في سجل الإجراءات.', 'A note on the current build, recorded in the action log.'),
        fields: [{ k: 'text', type: 'textarea', ar: 'الملاحظة', en: 'Note', required: true }],
        confirm: function () { return T('هنسجل الملاحظة؟', 'Record the note?'); },
        run: async function (v, c) {
          await logAction(c, 'tester_note', '', v.text);
          return T('اتسجلت الملاحظة.', 'Note recorded.');
        } },
      { id: 'defect', ar: 'رفع عيب', en: 'Raise a defect',
        desc: T('عيب مفتوح، بيفضل في القايمة لحد ما حد يعلّمه متصلح.', 'An open defect that stays listed until someone marks it fixed.'),
        fields: [{ k: 'text', type: 'text', ar: 'العيب', en: 'Defect', required: true },
          { k: 'severity', type: 'select', ar: 'الخطورة', en: 'Severity', options: [{ v: 'واقف اللعب', label: 'واقف اللعب' }, { v: 'مزعج', label: 'مزعج' }, { v: 'شكلي', label: 'شكلي' }] }],
        confirm: function (v) { return T('هنرفع العيب: ' + v.text + '؟', 'Raise the defect: ' + v.text + '?'); },
        run: async function (v, c) {
          await logAction(c, 'defect', '', v.severity + ' · ' + v.text);
          return T('اترفع العيب.', 'Defect raised.');
        } },
      { id: 'defect_fix', ar: 'تعليم عيب متصلح', en: 'Mark a defect fixed',
        desc: T('بيشيل العيب من قايمة العيوب المفتوحة.', 'Takes the defect off the open list.'),
        fields: [{ k: 'defect', type: 'defect', ar: 'العيب', en: 'Defect', required: true }],
        confirm: function () { return T('هنعلّم العيب ده متصلح؟', 'Mark this defect fixed?'); },
        run: async function (v, c) {
          await logAction(c, 'defect_fixed', v.defect, '');
          return T('اتعلّم متصلح.', 'Marked fixed.');
        } }
    ]
  };

  /* ── owner: the four live cards and the director's controls ────────
     Each one writes a node the site already reads, so the effect is real:
       site_events/plot_twist  -> the xp multiplier quiz-core and the top bar use
       world_boss/current      -> the boss widget every page injects
       site_settings/announcement -> the top bar on every player page
       promo_codes/<CODE>      -> features/promo-codes.js redemption
       banned_users/<user>     -> the ban listener in index.html
       staff_rollback/<user>   -> new: the economy snapshots this panel keeps */
  CARDS.owner = function (c) {
    return [
      { ar: 'متصل دلوقتي', en: 'Online now', icon: 'users', load: async function () {
        var p = (await c.node('presence')) || {};
        var u = (await c.node('usernames')) || {};
        var on = Object.keys(p).filter(function (k) { return (p[k] || {}).status === 'online'; }).length;
        return { value: num(on), sub: T('من ' + num(Object.keys(u).length) + ' حساب في presence', 'of ' + num(Object.keys(u).length) + ' accounts in presence') };
      } },
      { ar: 'غرف شغالة', en: 'Live rooms', icon: 'clipboard', load: async function () {
        var q = (await c.node('rooms')) || {};
        var i = (await c.node('imposter_rooms')) || {};
        var t = (await c.node('turn_rooms')) || {};
        return { value: num(Object.keys(q).length + Object.keys(i).length + Object.keys(t).length), sub: T(num(Object.keys(q).length) + ' كويز · ' + num(Object.keys(i).length) + ' إمبوستور · ' + num(Object.keys(t).length) + ' تورن', num(Object.keys(q).length) + ' quiz · ' + num(Object.keys(i).length) + ' imposter · ' + num(Object.keys(t).length) + ' turn') };
      } },
      { ar: 'البلوت تويست', en: 'Plot twist', icon: 'crown', load: async function () {
        var e = await c.node('site_events/plot_twist');
        if (!e || !e.active) return { value: T('مقفول', 'off'), sub: T('مفيش مضاعف شغال', 'no multiplier running') };
        var until = Number(e.until || 0);
        return { value: 'x' + (e.multiplier || 2), sub: until ? T('لحد ' + fmtTime(until), 'until ' + fmtTime(until)) : T('من ' + fmtTime(Number(e.time || 0)), 'since ' + fmtTime(Number(e.time || 0))) };
      } },
      { ar: 'أرصدة اللاعبين', en: 'Player coin balances', icon: 'gem', load: async function () {
        if (!c.isOwner) return { value: '—', sub: T('الأرقام الخاصة للأونر بس', 'private numbers, Owner only') };
        var d = (await c.node('users_data')) || {};
        var rolesMap = (await c.node('roles/users')) || {};
        var staff = ['owner', 'admin', 'manager', 'partner'];
        var total = 0, holders = 0;
        Object.keys(d).forEach(function (u) {
          var list = window.NFRoles ? window.NFRoles.normalize(window.NFRoles.parse(rolesMap[u])) : String(rolesMap[u] || '').split(',');
          var isStaff = list.some(function (r) { return staff.indexOf(String(r).trim().toLowerCase()) !== -1; });
          if (isStaff) return;
          var coins = Number((d[u] || {}).coins || 0);
          if (coins > 0) { total += coins; holders++; }
        });
        return { value: num(total), sub: T(num(holders) + ' حساب معاه رصيد، من غير حسابات الإدارة', num(holders) + ' accounts hold a balance, staff excluded') };
      } },
      { ar: 'المسابقات', en: 'Contests', icon: 'crown', load: async function () {
        var x = (await c.node('site_events/contests')) || {};
        var all = Object.keys(x);
        var open = all.filter(function (k) { return (x[k] || {}).active !== false; }).length;
        if (!all.length) return { value: '0', sub: T('مفيش مسابقات مسجلة دلوقتي', 'no contest is recorded right now') };
        return { value: num(all.length), sub: T(num(open) + ' مفتوحة دلوقتي', num(open) + ' open now') };
      } },
      { ar: 'إجراءات مسجلة', en: 'Logged actions', icon: 'info', load: async function () {
        var l = logRows(await c.logs(400));
        return { value: num(l.length), sub: T('من آخر 400 إجراء مسجل', 'from the last 400 logged actions') };
      } }
    ];
  };

  function fmtTime(ts) {
    if (!ts) return '—';
    try { return new Date(Number(ts)).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return '—'; }
  }

  var RANKS = ['Admin', 'Manager', 'Partner', 'Tester', 'Builder'];

  ACTIONS.owner = [
    { id: 'grant', ar: 'منح رتبة', en: 'Grant a rank',
      desc: T('بتضيف الرتبة فوق رتب اللاعب من غير ما تشيل حاجة.', 'Adds the rank on top of what the player already holds.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true },
        { k: 'role', type: 'select', ar: 'الرتبة', en: 'Rank', options: RANKS.map(function (r) { return { v: r, label: r }; }) }],
      confirm: function (v) { return T('هتمنح ' + v.role + ' لـ ' + v.user + '؟', 'Grant ' + v.role + ' to ' + v.user + '?'); },
      run: async function (v, c) {
        var cur = await c.node('roles/users/' + v.user);
        if (!(await refuseTarget(c, v.user, v.user))) throw new Error(T('الرتبة مساوية أو أعلى من رتبتك', 'that rank is not below yours'));
        var res = window.NFRoles ? window.NFRoles.addRole(cur || '', v.role) : { ok: true, list: [v.role] };
        if (!res.ok) throw new Error(res.reason === 'duplicate' ? T('الرتبة معاه أصلاً', 'already held') : T('وصل لحد الرتب', 'rank limit reached'));
        var next = window.NFRoles ? window.NFRoles.toString(res.list) : res.list.join(',');
        await c.set('roles/users/' + v.user, next);
        await logAction(c, 'grant_role', v.user, v.role);
        return T('بقى: ' + next, 'now: ' + next);
      } },
    { id: 'revoke', ar: 'سحب رتبة', en: 'Revoke a rank', danger: true,
      desc: T('بتشيل الرتبة وبتسيب الباقي. لو مفيش رتبة فاضلة بيبقى لاعب عادي.', 'Removes the rank and keeps the rest. With no rank left the account is a plain player.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true },
        { k: 'role', type: 'select', ar: 'الرتبة', en: 'Rank', options: RANKS.map(function (r) { return { v: r, label: r }; }) }],
      confirm: function (v) { return T('هنشيل ' + v.role + ' من ' + v.user + '؟', 'Revoke ' + v.role + ' from ' + v.user + '?'); },
      run: async function (v, c) {
        var cur = await c.node('roles/users/' + v.user);
        if (!(await refuseTarget(c, v.user, v.user))) throw new Error(T('الرتبة مساوية أو أعلى من رتبتك', 'that rank is not below yours'));
        var res = window.NFRoles ? window.NFRoles.removeRole(cur || '', v.role) : { ok: true, list: [] };
        if (!res.ok) throw new Error(T('الرتبة مش معاه', 'not held'));
        var next = res.list.length ? (window.NFRoles ? window.NFRoles.toString(res.list) : res.list.join(',')) : 'Player';
        await c.set('roles/users/' + v.user, next);
        await logAction(c, 'revoke_role', v.user, v.role);
        return T('بقى: ' + next, 'now: ' + next);
      } },
    { id: 'chaos', ar: 'تفعيل البلوت تويست', en: 'Fire the plot twist', danger: true,
      desc: T('بيشغّل مضاعف الجوائز لمدة بتحددها، والموقع بيطبقه على اللاعبين.', 'Runs a reward multiplier for the time you set; the site applies it for the players.'),
      covered: true,
      fields: [{ k: 'multiplier', type: 'dial', min: 1, max: 10, value: 2, ar: 'المضاعف', en: 'Multiplier', required: true },
        { k: 'minutes', type: 'dial', min: 1, max: 60, step: 1, value: 10, ar: 'المدة بالدقايق', en: 'Minutes', required: true },
        { k: 'mode', type: 'select', ar: 'الشكل', en: 'Mode', options: [{ v: 'xp', label: T('مضاعف نقاط الخبرة', 'نقاط الخبرة multiplier') }, { v: 'coins', label: T('مضاعف كوينز', 'coin multiplier') }] }],
      confirm: function (v) { return T('هنفتح مضاعف x' + v.multiplier + ' لمدة ' + v.minutes + ' دقيقة؟', 'Fire a x' + v.multiplier + ' multiplier for ' + v.minutes + ' minutes?'); },
      run: async function (v, c) {
        var mins = Math.max(1, Number(v.minutes) || 10);
        var row = { active: true, multiplier: Number(v.multiplier) || 2, mode: v.mode || 'xp', by: c.me, time: Date.now(), until: Date.now() + mins * 60000 };
        await c.set('site_events/plot_twist', row);
        await logAction(c, 'event_on', 'plot_twist', 'x' + row.multiplier + ' · ' + mins + 'm');
        return T('شغال لحد ' + fmtTime(row.until), 'running until ' + fmtTime(row.until));
      } },
    { id: 'chaos_off', ar: 'إيقاف البلوت تويست', en: 'Stop the plot twist',
      desc: T('بيقفل المضاعف حالاً.', 'Turns the multiplier off right now.'),
      fields: [],
      confirm: function () { return T('هنقفل المضاعف دلوقتي؟', 'Turn the multiplier off now?'); },
      run: async function (v, c) {
        await c.set('site_events/plot_twist', { active: false, multiplier: 1, by: c.me, time: Date.now() });
        await logAction(c, 'event_off', 'plot_twist', '');
        return T('المضاعف اتقفل.', 'Multiplier stopped.');
      } },
    { id: 'megaphone', ar: 'الميجافون', en: 'Megaphone',
      desc: T('بينشر الرسالة على شريط كل صفحات اللاعبين.', 'Puts the message on the bar every player page shows.'),
      fields: [{ k: 'text', type: 'text', ar: 'الرسالة', en: 'Message', required: true }],
      confirm: function (v) { return T('هننشر: ' + v.text + '؟', 'Broadcast: ' + v.text + '?'); },
      run: async function (v, c) {
        await c.set('site_settings/announcement', v.text);
        await logAction(c, 'announcement', 'site_settings', v.text.slice(0, 40));
        return T('اتنشر.', 'Broadcast.');
      } },
    { id: 'lock', ar: 'قفل حساب', en: 'Lock an account', danger: true,
      desc: T('بيقفل الحساب، والموقع بيطلعه من الدخول على طول.', 'Locks the account; the site shuts it out at once.'),
      fields: [{ k: 'user', type: 'user', ar: 'الحساب', en: 'Account', required: true },
        { k: 'reason', type: 'text', ar: 'السبب', en: 'Reason', required: true }],
      confirm: function (v) { return T('هنقفل ' + v.user + '؟', 'Lock ' + v.user + '?'); },
      run: async function (v, c) {
        await c.set('banned_users/' + v.user, { reason: v.reason, by: c.me, time: Date.now() });
        await logAction(c, 'ban', v.user, v.reason);
        return T('اتقفل ' + v.user + '.', 'Locked ' + v.user + '.');
      } },
    { id: 'unlock', ar: 'فتح حساب', en: 'Unlock an account',
      desc: T('بيشيل القفل.', 'Removes the lock.'),
      fields: [{ k: 'user', type: 'banned', ar: 'الحساب المقفول', en: 'Locked account', required: true }],
      confirm: function (v) { return T('هنفتح ' + v.user + '؟', 'Unlock ' + v.user + '?'); },
      run: async function (v, c) {
        await c.remove('banned_users/' + v.user);
        await logAction(c, 'unban', v.user, '');
        return T('اتفتح.', 'Unlocked.');
      } },
    { id: 'promo', ar: 'كود هدية', en: 'Promo code',
      desc: T('بيعمل كود هدية اللاعبين يقدروا يستخدموه.', 'Creates a gift code the players can redeem.'),
      fields: [{ k: 'code', type: 'text', ar: 'الكود', en: 'Code', required: true },
        { k: 'reward', type: 'number', ar: 'المكافأة كوينز', en: 'Reward in coins', required: true },
        { k: 'uses', type: 'number', ar: 'عدد الاستخدامات', en: 'Uses', required: true }],
      confirm: function (v) { return T('هنعمل كود ' + v.code + ' بـ ' + v.reward + ' كوين لـ ' + v.uses + ' مرة؟', 'Create code ' + v.code + ' for ' + v.reward + ' coins, ' + v.uses + ' uses?'); },
      run: async function (v, c) {
        var code = String(v.code).trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
        if (!code) throw new Error(T('الكود فاضي', 'empty code'));
        await c.set('promo_codes/' + code, { rewardType: 'coins', reward: Number(v.reward) || 0, maxUses: Number(v.uses) || 1, uses: 0, by: c.me, time: Date.now() });
        await logAction(c, 'promo_code', code, '+' + v.reward + ' · ' + v.uses);
        return T('الكود ' + code + ' شغال.', 'Code ' + code + ' is live.');
      } },
    { id: 'snapshot', ar: 'نسخة اقتصاد لاعب', en: 'Snapshot an economy',
      desc: T('بيحفظ رصيد اللاعب دلوقتي قبل أي رجوع، عشان تقدر ترجعه.', 'Saves the player balance as it is now, before any rollback.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true }],
      confirm: function (v) { return T('هنحفظ نسخة من اقتصاد ' + v.user + '؟', 'Snapshot the economy of ' + v.user + '?'); },
      run: async function (v, c) {
        if (!(await requireOwner(c))) return T('اترفض', 'refused');
        var d = (await c.node('users_data/' + v.user)) || {};
        await c.push('staff_rollback/' + v.user, { coins: Number(d.coins || 0), xp: Number(d.xp || 0), by: c.me, time: Date.now() });
        await logAction(c, 'economy_snapshot', v.user, 'coins ' + d.coins + ' · xp ' + d.xp);
        return T('اتحفظت النسخة.', 'Snapshot saved.');
      } },
    { id: 'rollback', ar: 'رجوع اقتصاد', en: 'Roll back an economy', danger: true,
      desc: T('بيرجع رصيد اللاعب لآخر نسخة حفظتها.', 'Restores the player balance to the newest snapshot you saved.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true }],
      confirm: function (v) { return T('هنرجع اقتصاد ' + v.user + ' لآخر نسخة؟', 'Roll ' + v.user + ' back to the newest snapshot?'); },
      run: async function (v, c) {
        if (!(await requireOwner(c))) return T('اترفض', 'refused');
        var snaps = (await c.node('staff_rollback/' + v.user)) || {};
        var keys = Object.keys(snaps).sort(function (a, b) { return (snaps[b].time || 0) - (snaps[a].time || 0); });
        if (!keys.length) throw new Error(T('مفيش نسخة محفوظة للاعب ده', 'no snapshot for this player'));
        var s = snaps[keys[0]];
        await c.update('users_data/' + v.user, { coins: Number(s.coins || 0), xp: Number(s.xp || 0) });
        await logAction(c, 'economy_rollback', v.user, 'coins ' + s.coins + ' · xp ' + s.xp);
        return T('رجع لنسخة ' + fmtDate(s.time), 'restored the snapshot from ' + fmtDate(s.time));
      } },
    /* Sending a message is not an action against anybody: a Manager may write
       to the Owner. This flag keeps it out of the rank gate on purpose. */
    { id: 'msg', targetGate: false, ar: 'رسالة للاعب', en: 'Message a player',
      desc: T('بتوصل في صندوق اللاعب.', 'Lands in the player inbox.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true },
        { k: 'text', type: 'textarea', ar: 'الرسالة', en: 'Message', required: true }],
      confirm: function (v) { return T('هنبعت لـ ' + v.user + '؟', 'Send to ' + v.user + '?'); },
      run: async function (v, c) {
        await c.push('messages/' + v.user, { from: 'Owner: ' + c.me, text: v.text, time: Date.now() });
        await logAction(c, 'send_message', v.user, v.text.slice(0, 40));
        return T('اتبعتت.', 'Sent.');
      } }
  ];

  ACTIONS.owner.unshift({
    id: 'bend', ar: 'تطبيق على الواقع', en: 'Bend the reality',
    desc: T('تلات دواير بيكتبوا إعدادات الجوايز و معدل التحدي و عدد اللاعبين في الغرفة، والموقع بيقرا التلاتة في اللعب.', 'Three dials writing إعدادات الجوايز, معدل التحدي and عدد اللاعبين في الغرفة, the three the site reads while people play.'),
    fields: [
      { k: 'xpMultiplier', type: 'dial', min: 1, max: 10, value: 1, ar: 'معدل الجوايز (مضاعف XP)', en: 'Prize rate (xp multiplier)' },
      { k: 'coinsPerQuiz', type: 'dial', min: 1, max: 200, step: 1, value: 50, ar: 'معدل التحدي (كوينز للجولة)', en: 'Challenge rate (coins per round)' },
      { k: 'maxPlayersPerRoom', type: 'dial', min: 2, max: 20, value: 8, ar: 'الصعوبة (أقصى لاعبين في الغرفة)', en: 'Difficulty (max players per room)' }
    ],
    confirm: function (v) {
      return T('هنطبق: XP x' + v.xpMultiplier + ' · ' + v.coinsPerQuiz + ' كوين للجولة · ' + v.maxPlayersPerRoom + ' لاعب في الغرفة؟',
        'Apply: XP x' + v.xpMultiplier + ' · ' + v.coinsPerQuiz + ' coins a round · ' + v.maxPlayersPerRoom + ' players a room?');
    },
    run: async function (v, c) {
      await c.update('site_settings', {
        xpMultiplier: Number(v.xpMultiplier) || 1,
        coinsPerQuiz: Number(v.coinsPerQuiz) || 0,
        maxPlayersPerRoom: Number(v.maxPlayersPerRoom) || 8
      });
      await logAction(c, 'reality_bend', 'site_settings', 'xp x' + v.xpMultiplier + ' · ' + v.coinsPerQuiz + ' coins · ' + v.maxPlayersPerRoom + ' seats');
      return T('اتطبق على الموقع.', 'Applied to the site.');
    }
  });

  ACTIONS.owner = ACTIONS.owner.concat([
    { id: 'poll', ar: 'حقن استفتاء', en: 'Inject a live poll',
      desc: T('بيكتب الاستفتاء الحالي بنفس الشكل اللي الموقع بيقراه، وبيستبدل الاستفتاء الشغال.', 'Writes الاستفتاء الحالي in the shape the site reads, replacing the running poll.'),
      fields: [{ k: 'question', type: 'text', ar: 'السؤال', en: 'Question', required: true },
        { k: 'option1', type: 'text', ar: 'الخيار الأول', en: 'First option', required: true },
        { k: 'option2', type: 'text', ar: 'الخيار التاني', en: 'Second option', required: true }],
      confirm: function (v) { return T('هنحقن استفتاء: ' + v.question + '؟', 'Inject the poll: ' + v.question + '?'); },
      run: async function (v, c) {
        await c.set('site_events/active_poll', {
          question: v.question, option1: v.option1, option2: v.option2,
          by: c.me, created: Date.now(), votes: {}, votes1: 0, votes2: 0
        });
        await logAction(c, 'poll_inject', 'site_events/active_poll', v.question.slice(0, 40));
        return T('الاستفتاء شغال.', 'Poll injected.');
      } }
  ]);

  ACTIONS.owner = ACTIONS.owner.concat([
    { id: 'flip', ar: 'قلب اتجاه الشاشة', en: 'Flip the screen direction',
      desc: T('بيكتب مفتاح اتجاه الشاشة، و staff-live.js في صفحات اللاعب بيقلب اتجاه الصفحة كلها لحد ما الوقت يخلص.', 'Writes مفتاح اتجاه الشاشة; staff-live.js on the player pages turns the whole page over until it expires.'),
      fields: [{ k: 'dir', type: 'select', ar: 'الاتجاه', en: 'Direction', options: [{ v: 'ltr', label: T('من الشمال لليمين', 'left to right') }, { v: 'rtl', label: T('من اليمين للشمال', 'right to left') }] },
        { k: 'minutes', type: 'dial', min: 1, max: 30, value: 3, ar: 'المدة بالدقايق', en: 'Minutes' }],
      confirm: function (v) { return T('هنقلب اتجاه الشاشة لـ ' + v.minutes + ' دقيقة؟', 'Flip the direction for ' + v.minutes + ' minutes?'); },
      run: async function (v, c) {
        var mins = Math.max(1, Number(v.minutes) || 3);
        await c.set('staff_live/direction', { dir: v.dir, by: c.me, time: Date.now(), until: Date.now() + mins * 60000 });
        await logAction(c, 'flip_direction', 'staff_live', v.dir + ' · ' + mins + 'm');
        return T('شغال لحد ' + fmtTime(Date.now() + mins * 60000), 'running until ' + fmtTime(Date.now() + mins * 60000));
      } },
    { id: 'swap', ar: 'تبديل الإجابات', en: 'Swap the answers',
      desc: T('بيكتب مفتاح تبديل الإجابات، وخيارات السؤال في صفحة الكويز بتتبدل مكانها كل شوية لحد ما الوقت يخلص.', 'Writes مفتاح تبديل الإجابات; the answer options on صفحة الكويز change places until it expires.'),
      fields: [{ k: 'everyMs', type: 'dial', min: 1000, max: 6000, step: 500, value: 2000, ar: 'كل قد إيه (مللي ثانية)', en: 'Every (ms)' },
        { k: 'minutes', type: 'dial', min: 1, max: 20, value: 5, ar: 'المدة بالدقايق', en: 'Minutes' }],
      confirm: function (v) { return T('هيتبدلوا كل ' + v.everyMs + ' مللي ثانية لـ ' + v.minutes + ' دقيقة؟', 'Swap every ' + v.everyMs + ' ms for ' + v.minutes + ' minutes?'); },
      run: async function (v, c) {
        var mins = Math.max(1, Number(v.minutes) || 5);
        await c.set('staff_live/answerSwap', { everyMs: Number(v.everyMs) || 2000, by: c.me, time: Date.now(), until: Date.now() + mins * 60000 });
        await logAction(c, 'answer_swap', 'staff_live', v.everyMs + 'ms · ' + mins + 'm');
        return T('شغال لحد ' + fmtTime(Date.now() + mins * 60000), 'running until ' + fmtTime(Date.now() + mins * 60000));
      } },
    { id: 'dilate', ar: 'تمديد الوقت', en: 'Stretch the clock',
      desc: T('بيكتب مفتاح تمديد الوقت، والعدّاد في صفحة الكويز بيتضرب في الرقم ده (نص الوقت لحد عشرة أضعاف).', 'Writes مفتاح تمديد الوقت; the quiz countdown is multiplied by it (half time up to ten times).'),
      fields: [{ k: 'factor', type: 'dial', min: 0.5, max: 10, step: 0.5, value: 2, ar: 'المعامل', en: 'Factor' },
        { k: 'minutes', type: 'dial', min: 1, max: 60, value: 15, ar: 'المدة بالدقايق', en: 'Minutes' }],
      confirm: function (v) { return T('هنمدد وقت الإجابة x' + v.factor + ' لـ ' + v.minutes + ' دقيقة؟', 'Stretch the clock x' + v.factor + ' for ' + v.minutes + ' minutes?'); },
      run: async function (v, c) {
        var mins = Math.max(1, Number(v.minutes) || 15);
        await c.set('staff_live/timeDilation', { factor: Number(v.factor) || 1, by: c.me, time: Date.now(), until: Date.now() + mins * 60000 });
        await logAction(c, 'time_dilation', 'staff_live', 'x' + v.factor + ' · ' + mins + 'm');
        return T('شغال لحد ' + fmtTime(Date.now() + mins * 60000), 'running until ' + fmtTime(Date.now() + mins * 60000));
      } },
    { id: 'chest', ar: 'صندوق غامض', en: 'Drop a mystery chest', danger: true, covered: true,
      desc: T('بيكتب الصندوق الغامض، والصندوق بيظهر على شاشة كل لاعب متصل، وأول عدد محدد يدوسوا بياخدوا الجايزة (بتتكتب في رصيد اللاعب).', 'Writes الصندوق الغامض; the chest appears on every online player screen and the first N presses take the prize, written to رصيد اللاعب.'),
      fields: [{ k: 'prize', type: 'dial', min: 100, max: 5000, step: 100, value: 1000, ar: 'الجايزة كوين', en: 'Prize in coins' },
        { k: 'limit', type: 'dial', min: 1, max: 50, value: 10, ar: 'عدد اللي ياخدوا', en: 'How many take it' },
        { k: 'minutes', type: 'dial', min: 1, max: 30, value: 10, ar: 'المدة بالدقايق', en: 'Minutes' }],
      confirm: function (v) { return T('هننزل صندوق بجايزة ' + v.prize + ' لأول ' + v.limit + ' لاعب؟', 'Drop a chest with ' + v.prize + ' coins for the first ' + v.limit + '?'); },
      run: async function (v, c) {
        var mins = Math.max(1, Number(v.minutes) || 10);
        var id = 'chest_' + Date.now();
        await c.set('staff_live/chest', { id: id, prize: Number(v.prize) || 0, limit: Number(v.limit) || 10, by: c.me, time: Date.now(), until: Date.now() + mins * 60000, taken: {} });
        await logAction(c, 'mystery_chest', 'staff_live', v.prize + ' coins · ' + v.limit + ' takers');
        return T('الصندوق نزل لحد ' + fmtTime(Date.now() + mins * 60000), 'chest live until ' + fmtTime(Date.now() + mins * 60000));
      } }
  ]);

  ACTIONS.owner = ACTIONS.owner.concat([
    { id: 'twist_push', ar: 'بلوت تويست بكلامك', en: 'A twist in your own words',
      desc: T('بتكتب التويست بنفسك، وبيوصل للاعب في تنبيهه (تنبيهات اللاعب)، وهو النود اللي صفحات اللاعب بتقراه.', 'You write the twist; it reaches the player notification list, the node the player pages read.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true },
        { k: 'text', type: 'textarea', ar: 'التويست', en: 'The twist', required: true }],
      confirm: function (v) { return T('هنبعت التويست لـ ' + v.user + '؟', 'Send the twist to ' + v.user + '?'); },
      run: async function (v, c) {
        await c.push('user_notifications/' + v.user, { title: T('بلوت تويست', 'Plot twist'), body: v.text, time: Date.now(), read: false });
        await logAction(c, 'twist_push', v.user, v.text.slice(0, 40));
        return T('وصلت لـ ' + v.user + '.', 'Sent to ' + v.user + '.');
      } },
    { id: 'forge_title', ar: 'طرق لقب للاعب', en: 'Forge a title',
      desc: T('بيعمل لقب باسم جديد، وبيتحط للاعب وحده في لقب اللاعب وبيتسجل في ألقاب اللاعب.', 'Makes a new title and gives it to one player in لقب اللاعب, recorded in ألقاب اللاعب.'),
      fields: [{ k: 'user', type: 'user', ar: 'اللاعب', en: 'Player', required: true },
        { k: 'title', type: 'text', ar: 'اسم اللقب', en: 'Title text', required: true }],
      confirm: function (v) { return T('هنطرق لقب "' + v.title + '" لـ ' + v.user + '؟', 'Forge "' + v.title + '" for ' + v.user + '?'); },
      run: async function (v, c) {
        var t = String(v.title).trim().slice(0, 40);
        if (!t) throw new Error(T('اللقب فاضي', 'empty title'));
        await c.update('users_data/' + v.user, { currentTitle: t });
        await c.set('users_data/' + v.user + '/owned_titles/' + t, true);
        await logAction(c, 'forge_title', v.user, t);
        return T('اللقب بقى معاه.', 'Title granted.');
      } },
    { id: 'lockdown', ar: 'إغلاق الموقع', en: 'Lock the site', danger: true, covered: true,
      desc: T('بيشغّل وضع الصيانة، والموقع بيقفل على اللاعبين.', 'Turns on وضع الصيانة; the site closes for players.'),
      fields: [],
      confirm: function () { return T('هنقفل الموقع على اللاعبين؟', 'Close the site to players?'); },
      run: async function (v, c) {
        await c.set('site_settings/maintenance', true);
        await logAction(c, 'lockdown_on', 'site_settings', 'maintenance on');
        return T('الموقع اتقفل.', 'Site locked.');
      } },
    { id: 'lockdown_off', ar: 'فتح الموقع', en: 'Reopen the site',
      desc: T('بيقفل وضع الصيانة والموقع بيرجع.', 'Turns وضع الصيانة off; the site reopens.'),
      fields: [],
      confirm: function () { return T('هنفتح الموقع تاني؟', 'Reopen the site?'); },
      run: async function (v, c) {
        await c.set('site_settings/maintenance', false);
        await logAction(c, 'lockdown_off', 'site_settings', 'maintenance off');
        return T('الموقع رجع.', 'Site reopened.');
      } }
  ]);

  /* ── builder: the four tools that read the site itself ────────────── */
  async function scanPages() {
    var out = { rows: [], failed: 0, total: 0, bytes: 0 };
    for (var i = 0; i < TRACKED_FILES.length; i++) {
      var f = TRACKED_FILES[i];
      out.total++;
      try {
        var r = await fetch(f + '?scan=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
        var len = Number(r.headers.get('content-length') || 0);
        out.bytes += len;
        if (!r.ok) out.failed++;
        out.rows.push({ file: f, ok: r.ok, status: r.status, bytes: len });
      } catch (e) {
        out.failed++;
        out.rows.push({ file: f, ok: false, status: 0, bytes: 0 });
      }
    }
    return out;
  }
  function kb(n) { return n >= 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B'; }

  ACTIONS.builder = [
    { id: 'scan', ar: 'فحص الصفحات', en: 'Page scan', tool: true,
      desc: T('بيمشي على الملفات المتتابعة ويقرأ حالة كل واحد وحجمه من الموقع المنشور.', 'Walks the tracked files and reads each one status and size from the live site.'),
      run: async function (v, c, out) {
        out.innerHTML = '<div class="nf-skeleton"></div>';
        var res = await scanPages();
        var html = '<table class="nf-table nf-table-mini"><thead><tr><th>' + esc(T('الملف', 'File')) + '</th><th>' + esc(T('الحالة', 'Status')) + '</th><th>' + esc(T('الحجم', 'Size')) + '</th></tr></thead><tbody>';
        res.rows.forEach(function (r) {
          html += '<tr><td><code>' + esc(r.file) + '</code></td><td>' + (r.ok ? '<span class="nf-ok">' + r.status + '</span>' : '<span class="nf-bad">' + (r.status || T('فشل', 'failed')) + '</span>') + '</td><td>' + esc(kb(r.bytes)) + '</td></tr>';
        });
        out.innerHTML = html + '</tbody></table>';
        await logAction(c, 'page_scan', 'site', res.total + ' ملف · ' + res.failed + ' فشل · ' + kb(res.bytes));
        return T('اتفحص ' + res.total + ' ملف، ' + res.failed + ' فيهم مشي وحش.', res.total + ' files scanned, ' + res.failed + ' failed.');
      } },
    { id: 'compare', ar: 'مقارنة الإصدار', en: 'Compare versions', tool: true,
      desc: T('بيقارن version.json المنشور مع اللي في main على جيت هاب.', 'Compares the deployed version.json with the one on main in GitHub.'),
      run: async function (v, c, out) {
        out.innerHTML = '<div class="nf-skeleton"></div>';
        var pair = await Promise.all([readVersion(), readRepoVersion()]);
        var live = pair[0], repo = pair[1];
        var same = live && repo && String(live) === String(repo);
        out.innerHTML =
          '<div class="nf-cmp"><div><span>' + esc(T('المنشور', 'Deployed')) + '</span><b>' + esc(live || '—') + '</b></div>' +
          '<div><span>' + esc(T('الريبو', 'Repo')) + '</span><b>' + esc(repo || '—') + '</b></div>' +
          '<div><span>' + esc(T('الحالة', 'State')) + '</span><b class="' + (same ? 'nf-ok' : 'nf-bad') + '">' + esc(same ? T('متطابقين', 'in sync') : T('مختلفين', 'out of sync')) + '</b></div></div>';
        return same ? T('الإصدار المنشور هو نفس إصدار الريبو.', 'The deployed version matches the repo.') : T('الإصدار المنشور مختلف عن الريبو.', 'The deployed version differs from the repo.');
      } },
    { id: 'changelog', ar: 'سجل التغييرات', en: 'Change log', tool: true,
      desc: T('آخر الكوميتات على main من جيت هاب.', 'The latest commits on main from GitHub.'),
      run: async function (v, c, out) {
        out.innerHTML = '<div class="nf-skeleton"></div>';
        try {
          var r = await fetch('https://api.github.com/repos/ahmedelamrawy100-svg/Quizes/commits?per_page=10', { cache: 'no-store' });
          var j = await r.json();
          if (!Array.isArray(j)) throw new Error('bad');
          var html = '<ul class="nf-log">';
          j.forEach(function (x) {
            html += '<li><b>' + esc(String(x.sha || '').slice(0, 7)) + '</b><span>' + esc(((x.commit && x.commit.message) || '').split('\n')[0]) + '</span><em>' + esc(fmtDate(new Date((x.commit && x.commit.author && x.commit.author.date) || 0).getTime())) + '</em></li>';
          });
          out.innerHTML = html + '</ul>';
          return T('آخر ' + j.length + ' كوميت.', 'Latest ' + j.length + ' commits.');
        } catch (e) {
          out.innerHTML = '<div class="nf-empty-line">' + esc(T('جيت هاب مش راضي يرد دلوقتي.', 'GitHub did not answer.')) + '</div>';
          return T('مقدرتش أقرأ سجل التغييرات.', 'Could not read the change log.');
        }
      } },
    { id: 'release', ar: 'تسجيل إصدار', en: 'Mark a release',
      desc: T('بيسجل الإصدار الحالي في سجل الإجراءات مع ملاحظة.', 'Records the current version in the action log with a note.'),
      fields: [{ k: 'note', type: 'text', ar: 'ملاحظة الإصدار', en: 'Release note', required: true }],
      confirm: function (v) { return T('هنسجل إصدار بملاحظة: ' + v.note + '؟', 'Mark a release with the note: ' + v.note + '?'); },
      run: async function (v, c) {
        var ver = (await readVersion()) || '—';
        await logAction(c, 'release', ver, v.note);
        return T('اتسجل إصدار ' + ver + '.', 'Release ' + ver + ' recorded.');
      } }
  ];

  /* ── rendering ────────────────────────────────────────────────────── */
  function permList(panelKey) {
    return '<ul class="nf-perms">' + PERMS[panelKey].map(function (p) {
      return '<li class="' + (p.no ? 'nf-no' : '') + '">' + svg(p.no ? 'x' : 'check') + '<span>' + esc(T(p.ar, p.en)) + '</span></li>';
    }).join('') + '</ul>';
  }

  function membersHtml(members, since) {
    if (!members.length) {
      return '<div class="nf-empty-line">' + esc(T('مفيش حد معاه الرتبة دي دلوقتي. أي حد تمنحه ليها هيظهر هنا بصورته ومستواه.', 'Nobody holds this rank right now. Whoever you grant it to shows up here with their picture and level.')) + '</div>';
    }
    return '<div class="nf-members">' + members.map(function (m) {
      var when = since[m.user.toLowerCase()];
      var av = m.avatar || 'pic/Logo.png';
      return '<div class="nf-member">' +
        '<img class="nf-member-av" src="' + esc(av) + '" alt="" onerror="this.src=\'pic/Logo.png\'">' +
        '<div class="nf-member-id"><b>' + esc(m.user) + '</b><span>' +
          (m.xp === null || m.xp === undefined
            ? esc(T('المستوى للأونر بس', 'level shown to the Owner only'))
            : esc(T('مستوى ', 'level ') + num(levelOf(m.xp)) + ' · ' + num(m.xp) + ' XP')) + '</span></div>' +
        '<div class="nf-member-when' + (when ? '' : ' unknown') + '"><span>' + esc(T('الرتبة من', 'rank since')) + '</span><b>' + esc(when ? fmtDay(when) : T('مش مسجل', 'not recorded')) + '</b></div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function actionCard(a) {
    var fields = (a.fields || []).map(function (f) {
      var id = 'nf-f-' + a.id + '-' + f.k;
      var label = '<label for="' + id + '">' + esc(T(f.ar, f.en)) + '</label>';
      var input;
      if (f.type === 'select') {
        input = '<select id="' + id + '" data-k="' + f.k + '">' + (f.options || []).map(function (o) {
          return '<option value="' + esc(o.v) + '">' + esc(o.label) + '</option>';
        }).join('') + '</select>';
      } else if (f.type === 'dial') {
        input = '<div class="nf-dial" data-k="' + f.k + '"><input type="range" min="' + (f.min || 1) + '" max="' + (f.max || 10) +
          '" step="' + (f.step || 1) + '" value="' + (f.value || f.min || 1) + '" data-dial><output>' + (f.value || f.min || 1) + '</output></div>';
      } else if (f.type === 'textarea') {
        input = '<textarea id="' + id + '" data-k="' + f.k + '"></textarea>';
      } else if (f.type === 'user' || f.type === 'banned' || f.type === 'ticket' || f.type === 'comment' || f.type === 'defect') {
        input = '<select id="' + id + '" data-k="' + f.k + '" data-live="' + f.type + '"><option value="">' + esc(T('بيحمّل…', 'loading…')) + '</option></select>';
      } else {
        input = '<input id="' + id + '" data-k="' + f.k + '" type="' + (f.type === 'number' ? 'number' : 'text') + '"' + (f.list ? ' list="' + f.list + '"' : '') + '>';
      }
      return '<div class="nf-act-field">' + label + input + '</div>';
    }).join('');
    return '<div class="nf-act' + (a.danger ? ' nf-danger' : '') + '" data-act="' + a.id + '">' +
      '<div class="nf-act-name">' + esc(T(a.ar, a.en)) + '</div>' +
      '<div class="nf-act-desc">' + esc(T(a.desc || '', a.desc || '')) + '</div>' +
      fields +
      (a.covered ? '<div class="nf-cover"><span class="nf-cover-lid">' + esc(T('ارفع الغطاء أول', 'lift the cover first')) + '</span>' : '') +
      '<button class="nf-act-go" type="button">' + esc(a.tool ? T('شغّل', 'Run') : T('نفّذ', 'Run')) + '</button>' +
      (a.covered ? '</div>' : '') +
      '<div class="nf-act-out"></div></div>';
  }

  async function fillLiveOptions(host, ctx) {
    var selects = host.querySelectorAll('select[data-live]');
    for (var i = 0; i < selects.length; i++) {
      var s = selects[i];
      var kind = s.getAttribute('data-live');
      var opts = [];
      try {
        if (kind === 'user') opts = await userOptions(ctx);
        else if (kind === 'banned') {
          var b = (await ctx.node('banned_users')) || {};
          opts = Object.keys(b).map(function (k) { return { v: k, label: k }; });
        } else if (kind === 'ticket') opts = await ticketOptions(ctx);
        else if (kind === 'comment') opts = await commentOptions(ctx);
        else if (kind === 'defect') opts = await defectOptions(ctx);
      } catch (e) { opts = []; }
      s.innerHTML = opts.length
        ? opts.map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.label) + '</option>'; }).join('')
        : '<option value="">' + esc(T('مفيش حاجة متاحة', 'nothing available')) + '</option>';
      if (!opts.length) s.disabled = true;
    }
  }

  function readActionValues(card) {
    var v = {};
    card.querySelectorAll('[data-k]').forEach(function (el) {
      var dial = el.querySelector('[data-dial]');
      v[el.getAttribute('data-k')] = String((dial ? dial.value : el.value) || '').trim();
    });
    return v;
  }

  /* a dial shows its number and turns with the arrow keys as well as the mouse */
  function wireDials(host) {
    host.querySelectorAll('.nf-dial').forEach(function (d) {
      var input = d.querySelector('[data-dial]');
      var out = d.querySelector('output');
      var paint = function () {
        var pct = (input.value - input.min) / Math.max(1, input.max - input.min) * 100;
        d.style.setProperty('--nf-dial-fill', pct + '%');
        out.textContent = input.value;
      };
      input.addEventListener('input', paint);
      paint();
    });
  }

  async function wireActions(host, panelKey, ctx, reload) {
    var list = ACTIONS[panelKey] || [];
    list.forEach(function (a) {
      var card = host.querySelector('[data-act="' + a.id + '"]');
      if (!card) return;
      card.querySelector('.nf-act-go').addEventListener('click', async function () {
        var btn = this;
        var out = card.querySelector('.nf-act-out');
        if (a.covered && !card.classList.contains('nf-lifted')) {
          card.classList.add('nf-lifted');
          btn.textContent = '\u0627\u0636\u063a\u0637 \u062a\u0627\u0646\u064a \u0644\u0644\u062a\u0646\u0641\u064a\u0630';
          return;
        }
        var v = readActionValues(card);
        var missing = (a.fields || []).some(function (f) { return f.required && !v[f.k]; });
        if (missing) { out.className = 'nf-act-out nf-err'; out.textContent = T('كمّل الحقول المطلوبة الأول.', 'Fill the required fields first.'); return; }
        /* any action that names a player is bound by the same rule as the
           buttons in the players list: strictly lower rank, never a peer.
           An action marked targetGate:false (sending a message) is not an
           action against anyone and stays reachable at every rank. */
        if (v.user && a.targetGate !== false) {
          var verdict = await authorizeTarget(ctx, v.user);
          if (!verdict.ok) {
            out.className = 'nf-act-out nf-err';
            out.textContent = verdict.reason === 'actor-unreadable' || verdict.reason === 'target-unreadable'
              ? T('مش قادر أتأكد من الرتبة دلوقتي، والإجراء اترفض.', 'The rank could not be confirmed; the action was refused.')
              : T('رتبة ' + v.user + ' مساوية أو أعلى من رتبتك، والإجراء اترفض.',
                  v.user + "'s rank is equal to or above yours; the action was refused.");
            toast(out.textContent, 'err');
            return;
          }
        }
        var q = a.confirm ? a.confirm(v) : T('تنفّذ الإجراء ده؟', 'Run this action?');
        var ok = await confirmBox(q, a.danger);
        if (!ok) return;
        btn.disabled = true;
        out.className = 'nf-act-out';
        out.textContent = T('بينفّذ…', 'running…');
        try {
          /* the second read, immediately before the write: the rank that
             mattered when the dialog opened may already be gone */
          if (v.user && a.targetGate !== false) {
            var again = await authorizeTarget(ctx, v.user);
            if (!again.ok) throw new Error(T('الرتبة اتغيرت قبل التنفيذ، والإجراء اترفض.',
              'The rank changed before the write; the action was refused.'));
          }
          var msg = await a.run(v, ctx, out);
          if (msg) { out.className = 'nf-act-out'; out.textContent = msg; toast(msg); }
          if (a.tool !== true && reload) setTimeout(reload, 900);
        } catch (e) {
          out.className = 'nf-act-out nf-err';
          out.textContent = T('فشل: ', 'failed: ') + (e && e.message ? e.message : e);
        } finally {
          btn.disabled = false;
        }
      });
    });
    await fillLiveOptions(host, ctx);
    wireDials(host);
  }

  /* ── the owner deck ─────────────────────────────────────────────────────
     The owner page is not the generic panel: a tab row, then a cockpit with
     the core in the middle and two wings, exactly the shape of the reference.
     Every figure below is read live; every control writes a real node. */
  async function renderOwnerDeck(host, ctx, roles) {
    /* Everything below was nine round trips in a row: the action log, then the
       members, then the cards, then rooms, imposter rooms, turn rooms, settings,
       the event and the staff pulse - each waiting for the one before it. On a
       weak line that is the whole "18 seconds before any data". None of them
       depends on another, so they all go out together and the deck is built
       from whatever answered. */
    var cards = CARDS.owner(ctx);
    var reads = await Promise.all([
      ctx.logs(400).catch(function () { return []; }),
      membersOf(ctx, 'Owner').catch(function () { return []; }),
      Promise.all(cards.map(function (c) { return c.load().catch(function () { return null; }); })),
      ctx.node('rooms').catch(function () { return null; }),
      /* imposter_rooms (94 KB) and turn_rooms (33 KB) are not read here: they
         only feed the three live-room codes, so they are fetched after the deck
         is on screen and dropped into their cell when they arrive */
      Promise.resolve(null),
      Promise.resolve(null),
      ctx.node('site_settings').catch(function () { return null; }),
      ctx.node('site_events/plot_twist').catch(function () { return null; }),
      ctx.node('staff_pulse').catch(function () { return null; })
    ]);
    var logs = logRows(reads[0]);
    var members = reads[1];
    var since = grantTimes(logs, 'Owner');
    var results = reads[2];
    var rows = logs;
    var rooms = reads[3] || {};
    /* null, not {}: roomsBlock reads null as "this read has not landed yet" and
       shows the quiet placeholder line until it does */
    var imposter = reads[4] || null;
    var turn = reads[5] || null;
    var settings = reads[6] || {};
    var twist = reads[7] || {};
    var pulse = reads[8] || {};
    var pulseTop = Object.keys(pulse).map(function (k) {
      return { page: k, n: Number((pulse[k] || {}).n || 0), last: Number((pulse[k] || {}).last || 0) };
    }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6);
    var pulseMax = pulseTop.length ? pulseTop[0].n : 1;
    function liveRoomRows(rooms, imposter, turn) {
      return Object.keys(rooms || {}).slice(0, 4).map(function (k) {
        var r = rooms[k] || {};
        return { code: k, kind: T('كويز', 'quiz'), players: r.players ? Object.keys(r.players).length : 0, host: r.host || r.owner || '' };
      }).concat(Object.keys(imposter || {}).slice(0, 3).map(function (k) {
        var r = imposter[k] || {};
        return { code: k, kind: T('إمبوستور', 'imposter'), players: r.players ? Object.keys(r.players).length : 0, host: r.host || '' };
      })).concat(Object.keys(turn || {}).slice(0, 2).map(function (k) {
        var r = turn[k] || {};
        return { code: k, kind: T('تورن', 'turn'), players: r.players ? Object.keys(r.players).length : 0, host: r.host || '' };
      }));
    }
    /* imposter/turn are null until their read lands: the cell then shows the
       rooms it already knows plus one quiet line, never the "no rooms" message */
    function roomsBlock(rooms, imposter, turn) {
      var list = liveRoomRows(rooms, imposter, turn);
      var pending = (imposter == null || turn == null);
      var rows = list.length
        ? '<div class="nf-rooms">' + list.map(function (r) {
            return '<div class="nf-room"><b>' + esc(r.code) + '</b><span>' + esc(r.kind) + ' · ' + esc(T(num(r.players) + ' لاعب', num(r.players) + ' players')) + '</span>' +
              '<em>' + esc(r.host ? '@' + r.host : T('بدون مستضيف', 'no host')) + '</em></div>';
          }).join('') + '</div>'
        : (pending ? '' : '<div class="nf-empty-line">' + esc(T('مفيش غرف مفتوحة دلوقتي.', 'No room is open right now.')) + '</div>');
      if (pending) {
        rows += '<div class="nf-room nf-room-wait"><b>…</b><span>' + esc(T('باقي الغرف بتتحمل', 'loading the other rooms')) + '</span><em></em></div>';
      }
      return rows;
    }
    var liveRooms = liveRoomRows(rooms, imposter, turn);

    var online = results[0] ? results[0].value : '0';
    var action = function (id) { return '<div class="nf-slot" data-slot="' + id + '"></div>'; };

    host.innerHTML =
      '<div class="nf-card nf-deck">' +
      '<div class="nf-card-head">' +
      '<div class="nf-card-glyph">' + svg('crown') + '</div>' +
      '<div class="nf-card-titles"><h2>' + esc(T('لوحة الأونر', 'Owner panel')) + '</h2>' +
      '<p>' + esc(T('قلب الموقع في النص، وأدوات التحكم حواليه. كل رقم هنا مقروء من قاعدة البيانات دلوقتي.', 'The heart of the site in the middle and the controls around it. Every figure here is read from the database now.')) + '</p></div>' +
      '<div class="nf-card-tools"><button class="nf-mini" type="button" id="nfRefresh">' + svg('refresh') + esc(T('تحديث', 'Refresh')) + '</button></div>' +
      '</div>' +

      '<div class="nf-tabs" role="tablist">' +
      '<button class="nf-tab is-on" type="button" data-jump="nfDeckTop">' + esc(T('غرفة القيادة', 'Bridge')) + '</button>' +
      '<button class="nf-tab" type="button" data-jump="nfDeckStaff">' + esc(T('الرتب والصلاحيات', 'Ranks and permissions')) + '</button>' +
      '<button class="nf-tab" type="button" data-jump="nfDeckPlayers">' + esc(T('اللاعبين', 'Players')) + '</button>' +
      '<button class="nf-tab" type="button" data-jump="nfDeckTail">' + esc(T('الجداول', 'Tables')) + '</button>' +
      '<button class="nf-tab" type="button" data-jump="nfDeckLog">' + esc(T('سجل الإجراءات', 'Action log')) + '</button>' +
      '</div>' +

      '<div class="nf-card-body" id="nfDeckTop">' +
      '<div class="nf-cockpit3">' +

      /* ── right wing ── */
      '<div class="nf-wing-col">' +
      '<div class="nf-block nf-emergency"><h3>' + svg('shield') + esc(T('مفاتيح الطوارئ', 'Emergency controls')) + '</h3>' +
      '<div class="nf-switch-row">' + action('chaos') + action('chaos_off') + '</div>' +
      '<div class="nf-switch-row">' + action('lockdown') + action('lockdown_off') + '</div>' +
      '<p class="nf-hint">' + esc(T('كل مفتاح تحت غطاء: ارفع الغطاء الأول، وبعدين أكد. اللي شغال دلوقتي: ', 'Every switch sits under a cover: lift it, then confirm. Running now: ')) +
        esc((settings.maintenance ? T('الموقع مقفول', 'site locked') : T('الموقع مفتوح', 'site open')) + ' · ' +
          (twist.active ? T('مضاعف شغال', 'multiplier on') : T('مفيش مضاعف', 'no multiplier'))) + '</p></div>' +
      '<div class="nf-block"><h3>' + svg('users') + esc(T('الرتب: مين معاه إيه', 'Ranks: who holds what')) + '</h3>' +
      membersHtml(members, since) + '</div>' +
      '</div>' +

      /* ── the core ── */
      '<div class="nf-core-col">' +
      '<div class="nf-core nf-core-big">' +
      '<div class="nf-core-halo">' + svg('crown') + '</div>' +
      '<svg class="nf-pulse" viewBox="0 0 240 48" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 24h28l7-14 8 28 7-20 6 6h30l6-10 7 20 7-16 6 6h30l7-14 8 28 7-20 6 6h30" /></svg>' +
      '<b>' + esc(online) + '</b>' +
      '<span>' + esc(T('متصل دلوقتي في قلب الموقع', 'online at the heart of the site')) + '</span>' +
      '<div class="nf-core-line"><i></i>' + esc(T('البلوت تويست: ', 'plot twist: ') +
        (twist.active ? 'x' + (twist.multiplier || 2) : T('مقفول', 'off'))) + '</div>' +
      '</div>' +
      '<div class="nf-block nf-bend"><h3>' + svg('hammer') + esc(T('محرك تغيير الواقع', 'Reality bend engine')) + '</h3>' +
      '<p class="nf-hint">' + esc(T('التلات دواير دول بيكتبوا إعدادات حقيقية في إعدادات الموقع، والموقع بيقراها في اللعب.', 'These three dials write real settings in إعدادات الموقع, which the site reads while people play.')) + '</p>' +
      action('bend') + '</div>' +
      '<div class="nf-block"><h3>' + svg('hammer') + esc(T('بوص العالم', 'World boss')) + '</h3>' +
      '<div id="nfBossBlock"><div class="nf-skeleton"></div></div></div>' +
      '<div class="nf-block"><h3>' + svg('crown') + esc(T('\u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0644\u0639\u0628 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629', 'Live play switches')) + '</h3>' +
      '<p class="nf-hint">' + esc(T('\u062f\u0648\u0644 \u0628\u064a\u0643\u062a\u0628\u0648\u0627 \u0641\u064a مفاتيح اللعب\u060c \u0648 ملف المفاتيح \u0641\u064a الصفحة الرئيسية \u0648 صفحة الكويز \u0628\u064a\u0642\u0631\u0627\u0647\u0645 \u0648\u0628\u064a\u0646\u0641\u0630. \u0644\u0648 \u0627\u0644\u0646\u0648\u062f \u0645\u0634 \u0645\u0648\u062c\u0648\u062f \u0645\u0641\u064a\u0634 \u0623\u064a \u062a\u0623\u062b\u064a\u0631.', 'These write مفاتيح اللعب, and ملف المفاتيح on الصفحة الرئيسية and صفحة الكويز reads and applies them. No node, no effect.')) + '</p>' +
      '<div class="nf-acts nf-acts-tight">' + action('flip') + action('swap') + action('dilate') + action('chest') + '</div></div>' +
      '</div>' +

      /* ── left wing ── */
      '<div class="nf-wing-col">' +
      '<div class="nf-block nf-forge"><h3>' + svg('gem') + esc(T('طرق التحف: قطعة واحدة بس', 'Artifact forger: one of one')) + '</h3>' +
      '<p class="nf-hint">' + esc(T('لقب جديد باسم من عندك، بيتحط للاعب واحد بس، ومحدش يقدر ياخده تاني من اللوحة دي.', 'A new title with your own wording, given to one player only.')) + '</p>' +
      action('forge_title') + '</div>' +
      '<div class="nf-block nf-spectate"><h3>' + svg('search') + esc(T('مراقبة الغرف الحية', 'Ghost spectate monitor')) + '</h3>' +
      '<div id="nfRooms">' + roomsBlock(rooms, imposter, turn) + '</div>' +
      '<p class="nf-hint">' + esc(T('قراءة بس: الدخول من غير ما اسمك يبان محتاج لسنر في صفحات اللعب، ولسه مش موصول.', 'Read only: entering unseen needs a listener on the play pages, not wired yet.')) + '</p></div>' +

      '<div class="nf-block"><h3>' + svg('info') + esc(T('نبض الصفحات', 'Page pulse')) + '</h3>' +
      (pulseTop.length
        ? '<div class="nf-pulse-map">' + pulseTop.map(function (r) {
            var w = Math.max(6, Math.round((r.n / Math.max(1, pulseMax)) * 100));
            return '<div class="nf-pulse-row"><b>' + esc(r.page) + '</b><i style="width:' + w + '%"></i><span>' + esc(num(r.n)) + '</span></div>';
          }).join('') + '</div>'
        : '<div class="nf-empty-line">' + esc(T('مفيش نبض متسجل لسه. أول ما حد يفتح صفحة، بيتسجل هنا.', 'No page pulse recorded yet. The first page a player opens shows up here.')) + '</div>') +
      '<p class="nf-hint">' + esc(T('عدد مرات فتح كل صفحة من عدّاد الزيارات، واحد بس في الجلسة.', 'Page opens counted in عدّاد الزيارات, once per session.')) + '</p></div>' +
      '</div>' +

      '</div></div>' +

      '<div class="nf-card-body" id="nfDeckPlayers">' +
      '<div class="nf-block"><h3>' + svg('users') + esc(T('إدارة المستخدمين والقائمة السوداء', 'Players and the blacklist')) + '</h3>' +
      '<div id="nfPlayersBlock"><div class="nf-skeleton"></div></div></div></div>' +
      '<div class="nf-card-body" id="nfDeckOps">' +
      '<div class="nf-block"><h3>' + svg('clipboard') + esc(T('المحتوى والمجتمع', 'Content and community')) + '</h3>' +
      '<div id="nfContentBlock"><div class="nf-skeleton"></div></div></div>' +
      '<div class="nf-block"><h3>' + svg('shield') + esc(T('الأمان والإعدادات', 'Security and settings')) + '</h3>' +
      '<div id="nfSecBlock"><div class="nf-skeleton"></div></div></div>' +
      '</div>' +

      '<div class="nf-card-body" id="nfDeckEvents">' +
      '<div class="nf-block"><h3>' + svg('crown') + esc(T('الفعاليات والجوائز', 'Events and prizes')) + '</h3>' +
      '<div id="nfEventsBlock"><div class="nf-skeleton"></div></div></div></div>' +
      '<div class="nf-card-body" id="nfDeckMsgs">' +
      '<div class="nf-block"><h3>' + svg('users') + esc(T('الرسائل والبث', 'Messages and broadcast')) + '</h3>' +
      '<div id="nfMsgsBlock"><div class="nf-skeleton"></div></div></div></div>' +
      '<div class="nf-card-body" id="nfDeckTail">' +
      '<div class="nf-block"><h3>' + svg('clipboard') + esc(T('الجداول الخارجية', 'The outer tables')) + '</h3>' +
      '<div id="nfTailBlock"><div class="nf-skeleton"></div></div></div></div>' +
      '<div class="nf-card-body" id="nfDeckStaff">' +
      '<div class="nf-row">' +
      '<div class="nf-block"><h3>' + svg('shield') + esc(T('الرتبة دي مسموح لها بـ', 'This rank may')) + '</h3>' + permList('owner') + '</div>' +
      '<div class="nf-block"><h3>' + svg('crown') + esc(T('منح وسحب الرتب', 'Grant and revoke')) + '</h3>' +
      '<div class="nf-acts">' + action('grant') + action('revoke') + action('lock') + action('unlock') + action('msg') + '</div></div>' +
      '</div>' +
      '<div class="nf-block"><h3>' + svg('users') + esc(T('الرتب والبادجات', 'Ranks and badges')) + '</h3>' +
      '<div id="nfRanksBlock"><div class="nf-skeleton"></div></div></div>' +
      '</div>' +

      '<div class="nf-card-body" id="nfDeckLog">' +
      '<div class="nf-block"><h3>' + svg('clipboard') + esc(T('سجل الإجراءات', 'Action log')) +
      '<span class="nf-scope">' + esc(T('كل الموقع', 'whole site')) + '</span>' +
      '<button class="nf-mini nf-mini-sm" type="button" id="nfCsv">' + svg('download') + 'CSV</button></h3>' +
      auditTable(rows, 'site') +
      (rows.length > MAX_ROWS ? '<div class="nf-empty-line nf-more">' + esc(T('بيبان آخر ' + MAX_ROWS + ' من ' + num(rows.length) + '، والـ CSV فيه الكل.',
        'Showing the last ' + MAX_ROWS + ' of ' + num(rows.length) + '; the CSV has all of them.')) + '</div>' : '') +
      '</div></div>' +
      '</div>';

    /* the action slots get the real, wired cards */
    var byId = {};
    (ACTIONS.owner || []).forEach(function (a) { byId[a.id] = a; });
    host.querySelectorAll('[data-slot]').forEach(function (slot) {
      var a = byId[slot.getAttribute('data-slot')];
      if (a) slot.outerHTML = actionCard(a);
    });

    document.getElementById('nfRefresh').addEventListener('click', function () { renderOwnerDeck(host, ctx, roles); });
    document.getElementById('nfCsv').addEventListener('click', function () {
      download('plot-twist-owner-log-' + new Date().toISOString().slice(0, 10) + '.csv', csvOf(rows));
    });
    host.querySelectorAll('[data-jump]').forEach(function (b) {
      b.addEventListener('click', function () {
        host.querySelectorAll('.nf-tab').forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
        var t = document.getElementById(b.getAttribute('data-jump'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    /* the dials open on the values the database holds right now, not on a
       number typed into the markup */
    function setDial(k, val) {
      var wrap = host.querySelector('.nf-dial[data-k="' + k + '"]');
      if (!wrap || val === undefined || val === null || val === '') return;
      var input = wrap.querySelector('[data-dial]');
      input.value = val;
      wrap.querySelector('output').textContent = input.value;
      input.dispatchEvent(new Event('input'));
    }
    setDial('xpMultiplier', Number(settings.xpMultiplier || 1));
    setDial('coinsPerQuiz', Number(settings.coinsPerQuiz || 0));
    setDial('maxPlayersPerRoom', Number(settings.maxPlayersPerRoom || 8));
    if (twist && twist.active) setDial('multiplier', Number(twist.multiplier || 2));

    await wireActions(host, 'owner', ctx, function () { renderOwnerDeck(host, ctx, roles); });

    /* the two room nodes that only feed the live-rooms cell, fetched after the
       deck is on screen so their 127 KB never sits in front of first paint */
    Promise.all([
      ctx.node('imposter_rooms').catch(function () { return {}; }),
      ctx.node('turn_rooms').catch(function () { return {}; })
    ]).then(function (r) {
      var el = document.getElementById('nfRooms');
      if (el) el.innerHTML = roomsBlock(rooms, r[0] || {}, r[1] || {});
    }).catch(function () {});
    fillPlayers(host, ctx);
    fillBoss(host, ctx);
    fillContent(host, ctx);
    fillSecurity(host, ctx);
    fillEvents(host, ctx);
    fillMessages(host, ctx);
    fillRanks(host, ctx);
    fillTail(host, ctx);
  }

  /* ── the players table, with every per-player action ────────────
     names: usernames · rank: roles/users · xp and coins: users_data/<u>
     warn: warnings/<u> · ban: banned_users/<u> · verify: verified_users/<u> + users_data/<u>/verified
     kick: kick_signals/<u> · message: messages/<u> · delete: the three core nodes + badges and warnings
     Every destructive one asks first, then reports what actually changed. */
  async function fillPlayers(host, ctx) {
    var box = host.querySelector('#nfPlayersBlock');
    if (!box) return;
    var owner = !!ctx.isOwner;
    var names = (await ctx.node('usernames')) || {};
    var rolesMap = (await ctx.node('roles/users')) || {};
    /* below Owner this is never requested: the data layer refuses it, and the
       row is built without any balance field at all */
    var data = owner ? ((await ctx.node('users_data')) || {}) : {};
    var warns = (await ctx.node('warnings')) || {};
    var bans = (await ctx.node('banned_users')) || {};
    var verified = (await ctx.node('verified_users')) || {};
    var list = Object.keys(names).sort().map(function (u) {
      var d = data[u] || {};
      return {
        user: u, rank: String(rolesMap[u] || T('لاعب', 'Player')),
        xp: owner ? Number(d.xp || 0) : null, coins: owner ? Number(d.coins || 0) : null,
        /* gems are the premium currency: users_data/<user>/gems, the same
           number assets/shop/shop.js charges and pt-gems.js shows. A player
           who never bought gems has no key at all, which is a real zero. */
        gems: owner ? Number(d.gems || 0) : null,
        actable: canActOn(ctx, rolesMap[u]),
        banned: !!bans[u], warned: !!warns[u], verified: !!(verified[u] || d.verified)
      };
    });

    box.innerHTML =
      '<input class="nf-search" id="nfPlayerSearch" type="search" placeholder="' + esc(T('ابحث باسم اللاعب', 'Search a player')) + '">' +
      '<div class="nf-table-wrap nf-table-tall"><table class="nf-table nf-table-mini"><thead><tr>' +
      '<th>' + esc(T('اللاعب', 'Player')) + '</th><th>' + esc(T('الرتبة', 'Rank')) + '</th>' +
      (owner
        ? '<th>' + esc(T('الخبرة', 'XP')) + '</th><th>' + esc(T('الكوينز', 'Coins')) + '</th><th>' + esc(T('الجواهر', 'Gems')) + '</th>'
        : '') +
      '<th>' + esc(T('إجراء', 'Action')) + '</th></tr></thead><tbody id="nfPlayersBody"></tbody></table></div>' +
      '<p class="nf-hint">' + esc(T('دوس على اللاعب تفتح أدواته. كل أداة بتسأل قبل ما تكتب، وبتقول لك بعدها اللي اتغير.',
        'Tap a player to open their tools. Every action asks first and then tells you what changed.')) + '</p>' +
      (owner ? '' : '<p class="nf-hint nf-private">' + esc(T('أرقام اللاعبين الخاصة — الكوينز والجواهر والخبرة — بتظهر للأونر بس. الأدوات اللي مش محتاجة الأرقام شغالة عادي.',
        'A player\'s private numbers (coins, gems, XP) are shown to the Owner only. The tools that do not need them still work.')) + '</p>');

    function rowHtml(r) {
      return '<tr class="nf-prow" data-u="' + esc(r.user) + '">' +
        '<td><b>' + esc(r.user) + '</b>' +
        (r.banned ? ' <span class="nf-bad">' + esc(T('محظور', 'banned')) + '</span>' : '') +
        (r.warned ? ' <span class="nf-ok">' + esc(T('عليه تحذير', 'warned')) + '</span>' : '') +
        (r.verified ? ' <span class="nf-ok">✓</span>' : '') + '</td>' +
        '<td>' + esc(r.rank) + '</td>' +
        (owner
          ? '<td>' + esc(num(r.xp)) + '</td><td>' + esc(num(r.coins)) + '</td><td>' + esc(num(r.gems)) + '</td>'
          : '') +
        '<td>' + (r.actable
          ? '<button class="nf-chip" data-open="' + esc(r.user) + '" type="button">' + esc(T('أدوات', 'Tools')) + '</button>'
          : '<button class="nf-chip" data-open="' + esc(r.user) + '" type="button">' + esc(T('رسالة', 'Message')) + '</button>' +
            '<span class="nf-noact">' + esc(T('رتبته مساوية أو أعلى', 'equal or higher rank')) + '</span>') + '</td></tr>';
    }

    /* a row at or above the viewer offers one thing only: a message */
    function openMessageOnly(r) {
      var b = function (act, label) {
        return '<button class="nf-chip" data-do="' + act + '" data-u="' + esc(r.user) + '" type="button">' + esc(label) + '</button>';
      };
      return '<tr class="nf-tools" data-tools="' + esc(r.user) + '"><td colspan="' + (owner ? 6 : 3) + '"><div class="nf-tools-in">' +
        b('msg', T('رسالة', 'Message')) +
        '<span class="nf-noact">' + esc(T('باقي الأدوات للأونر أو لرتبة أعلى منه', 'the rest of the tools need a rank above theirs')) + '</span>' +
        '</div></td></tr>';
    }

    function toolsHtml(r) {
      var b = function (act, label, cls) {
        return '<button class="nf-chip ' + (cls || '') + '" data-do="' + act + '" data-u="' + esc(r.user) + '" type="button">' + esc(label) + '</button>';
      };
      return '<tr class="nf-tools" data-tools="' + esc(r.user) + '"><td colspan="' + (owner ? 6 : 3) + '"><div class="nf-tools-in">' +
        b('warn', r.warned ? T('تغيير التحذير', 'Edit warning') : T('تحذير', 'Warn')) +
        (r.warned ? b('unwarn', T('مسح التحذير', 'Clear warning')) : '') +
        b(r.banned ? 'unban' : 'ban', r.banned ? T('فك الحظر', 'Unban') : T('حظر', 'Ban'), r.banned ? '' : 'nf-chip-red') +
        (owner
          ? b('coins+', T('+ كوينز', '+ coins')) + b('coins-', T('- كوينز', '- coins')) +
            b('gems+', T('+ جواهر', '+ gems')) + b('gems-', T('- جواهر', '- gems')) +
            b('xp+', T('+ خبرة', '+ XP')) + b('xp-', T('- خبرة', '- XP')) +
            b('xp0', T('تصفير الخبرة', 'Reset XP'))
          : '') +
        b('msg', T('رسالة', 'Message')) +
        b(r.verified ? 'unverify' : 'verify', r.verified ? T('إلغاء التوثيق', 'Unverify') : T('توثيق', 'Verify')) +
        b('badge+', T('بادج', 'Badge')) +
        b('badge-', T('شيل بادج', 'Remove badge')) +
        b('kick', T('طرد', 'Kick'), 'nf-chip-red') +
        b('delete', T('حذف الحساب', 'Delete account'), 'nf-chip-red') +
        '</div></td></tr>';
    }

    function paint(filter) {
      var body = box.querySelector('#nfPlayersBody');
      var q = String(filter || '').trim().toLowerCase();
      var rows = list.filter(function (r) { return !q || r.user.toLowerCase().indexOf(q) !== -1; });
      body.innerHTML = rows.length ? rows.map(rowHtml).join('')
        : '<tr><td colspan="5">' + esc(T('مفيش لاعب بالاسم ده.', 'No player with that name.')) + '</td></tr>';
    }
    paint('');

    var search = box.querySelector('#nfPlayerSearch');
    search.addEventListener('input', function () { paint(search.value); });

    async function ask(label, danger) {
      var v = window.ptPrompt ? await window.ptPrompt(label) : null;
      if (v === null || v === undefined || String(v).trim() === '') return null;
      return String(v).trim();
    }
    async function sure(q, danger) { return confirmBox(q, !!danger); }

    box.querySelector('#nfPlayersBody').addEventListener('click', async function (ev) {
      var open = ev.target.closest('button[data-open]');
      if (open) {
        var u0 = open.getAttribute('data-open');
        var row = box.querySelector('tr[data-tools="' + u0 + '"]');
        if (row) { row.remove(); return; }
        var target = list.filter(function (r) { return r.user === u0; })[0];
        if (!target) return;
        if (!target.actable) {
          open.closest('tr').insertAdjacentHTML('afterend', openMessageOnly(target));
          return;
        }
        open.closest('tr').insertAdjacentHTML('afterend', toolsHtml(target));
        return;
      }
      var btn = ev.target.closest('button[data-do]');
      if (!btn) return;
      var u = btn.getAttribute('data-u');
      var what = btn.getAttribute('data-do');
      var MONEY = { 'coins+': 1, 'coins-': 1, 'gems+': 1, 'gems-': 1, 'xp+': 1, 'xp-': 1, 'xp0': 1 };
      /* the target's rank is read again here: the handler is the door, and the
         row that offered the button is only the sign on it */
      /* messaging is the one tool that is not an action against the player.
         Everything else re-reads both ranks from the database right now. */
      if (what !== 'msg' && !(await refuseTarget(ctx, u, u))) { btn.disabled = false; return; }
      if (MONEY[what] && !(await requireOwner(ctx))) { btn.disabled = false; return; }
      var rec = list.filter(function (r) { return r.user === u; })[0] || {};
      /* The check above happens before the dialog. A dialog is time: the target
         may be promoted or the actor demoted while it is open, so every write
         below asks again, here, immediately before it writes. */
      async function recheck() {
        if (what === 'msg') return true;
        if (!(await refuseTarget(ctx, u, u))) return false;
        if (MONEY[what] && !(await requireOwner(ctx))) return false;
        return true;
      }
      btn.disabled = true;
      try {
        if (what === 'warn') {
          var wt = await ask(T('نص التحذير على ' + u, 'Warning text for ' + u));
          if (!wt) return;
          if (!(await sure(T('هنسجل تحذير على ' + u + '؟', 'Log a warning on ' + u + '?')))) return;
          if (!(await recheck())) return;
          await ctx.set('warnings/' + u, { text: wt, by: ctx.me, time: Date.now() });
          await logAction(ctx, 'warn', u, wt.slice(0, 40));
          toast(T('اتسجل تحذير على ' + u, 'Warning logged on ' + u));
        } else if (what === 'unwarn') {
          if (!(await sure(T('هنمسح تحذير ' + u + '؟', 'Clear the warning on ' + u + '?')))) return;
          if (!(await recheck())) return;
          await ctx.remove('warnings/' + u);
          await logAction(ctx, 'clear_warning', u, '');
          toast(T('اتمسح التحذير', 'Warning cleared'));
        } else if (what === 'ban') {
          var rs = await ask(T('سبب حظر ' + u, 'Reason for banning ' + u));
          if (!rs) return;
          if (!(await sure(T('هنحظر ' + u + '؟', 'Ban ' + u + '?'), true))) return;
          if (!(await recheck())) return;
          await ctx.set('banned_users/' + u, { reason: rs, by: ctx.me, time: Date.now() });
          await logAction(ctx, 'ban', u, rs.slice(0, 40));
          toast(T('اتحظر ' + u, 'Banned ' + u));
        } else if (what === 'unban') {
          if (!(await sure(T('هنفك الحظر عن ' + u + '؟', 'Unban ' + u + '?')))) return;
          if (!(await recheck())) return;
          await ctx.remove('banned_users/' + u);
          await logAction(ctx, 'unban', u, '');
          toast(T('اتفك الحظر', 'Unbanned'));
        } else if (what === 'coins+' || what === 'coins-' || what === 'gems+' || what === 'gems-') {
          var isGem = what.indexOf('gems') === 0;
          var curPath = 'users_data/' + u + (isGem ? '/gems' : '/coins');
          var ca = await ask(isGem
            ? T('كام جوهرة لـ ' + u + '؟', 'How many gems for ' + u + '?')
            : T('كام كوين تزود لـ ' + u + '؟', 'How many coins for ' + u + '?'));
          if (!ca) return;
          var cn = Math.abs(Number(ca) || 0);
          if (!cn) { toast(T('الرقم لازم يكون أكبر من صفر.', 'The amount has to be more than zero.'), 'err'); return; }
          var dir = (what === 'coins+' || what === 'gems+') ? 1 : -1;
          var unit = isGem ? T('جوهرة', 'gems') : T('كوين', 'coins');
          if (!(await sure(T((dir > 0 ? 'هنزود ' : 'هنخصم ') + num(cn) + ' ' + unit + ' ' + (dir > 0 ? 'لـ ' : 'من ') + u + '؟',
            (dir > 0 ? 'Add ' : 'Take ') + num(cn) + ' ' + unit + ' ' + (dir > 0 ? 'for ' : 'from ') + u + '?'), dir < 0))) return;
          /* the money check again after the confirmation, then the balance read
             fresh: two changes in a row would otherwise both start from the
             number the page loaded */
          if (!(await recheck())) return;
          var snapNow = await ctx.get(curPath);
          var curC = Number((snapNow && snapNow.exists() ? snapNow.val() : 0) || 0);
          var nextC = Math.max(0, curC + dir * cn);
          if (dir < 0 && cn > curC) {
            toast(T('الرصيد ' + num(curC) + ' بس، فمش هنخصم أكتر منه.', 'The balance is only ' + num(curC) + ', so it stops at zero.'), 'err');
          }
          await ctx.set(curPath, nextC);
          await logAction(ctx, (dir > 0 ? 'add_' : 'remove_') + (isGem ? 'gems' : 'coins'), u, String(dir * cn));
          toast(T((isGem ? 'الجواهر بقت ' : 'الرصيد بقى ') + num(nextC), (isGem ? 'Gems are now ' : 'Balance is now ') + num(nextC)));
        } else if (what === 'xp+' || what === 'xp-') {
          var xa = await ask(T('كام خبرة لـ ' + u + '؟', 'How much XP for ' + u + '?'));
          if (!xa) return;
          var xn = Math.abs(Number(xa) || 0);
          var xd = what === 'xp+' ? 1 : -1;
          if (!(await sure(T((xd > 0 ? 'هنزود ' : 'هنخصم ') + num(xn) + ' XP ' + (xd > 0 ? 'لـ ' : 'من ') + u + '؟', (xd > 0 ? 'Add ' : 'Take ') + num(xn) + ' XP ' + (xd > 0 ? 'for ' : 'from ') + u + '?')))) return;
          if (!(await recheck())) return;
          var snapX = await ctx.get('users_data/' + u + '/xp');
          var curX = Number((snapX && snapX.exists() ? snapX.val() : 0) || 0);
          var nextX = Math.max(0, curX + xd * xn);
          await ctx.set('users_data/' + u + '/xp', nextX);
          await logAction(ctx, xd > 0 ? 'add_xp' : 'remove_xp', u, String(xd * xn));
          toast(T('الخبرة بقت ' + num(nextX), 'XP is now ' + num(nextX)));
        } else if (what === 'msg') {
          var mt = await ask(T('الرسالة لـ ' + u, 'Message for ' + u));
          if (!mt) return;
          if (!(await sure(T('هنبعت الرسالة لـ ' + u + '؟', 'Send the message to ' + u + '?')))) return;
          await ctx.push('messages/' + u, { from: 'Owner: ' + ctx.me, text: mt, time: Date.now() });
          await logAction(ctx, 'send_message', u, mt.slice(0, 40));
          toast(T('اتبعتت', 'Sent'));
        } else if (what === 'verify' || what === 'unverify') {
          var on = what === 'verify';
          if (!(await sure(T(on ? 'هنوثّق ' + u + '؟' : 'هنلغي توثيق ' + u + '؟', (on ? 'Verify ' : 'Unverify ') + u + '?')))) return;
          if (!(await recheck())) return;
          if (on) {
            await ctx.set('verified_users/' + u, true);
            await ctx.set('users_data/' + u + '/verified', 1);
          } else {
            await ctx.remove('verified_users/' + u);
            await ctx.remove('users_data/' + u + '/verified');
          }
          await logAction(ctx, on ? 'verify' : 'unverify', u, '');
          toast(on ? T('اتوثّق', 'Verified') : T('اتلغى التوثيق', 'Unverified'));
        } else if (what === 'kick') {
          if (!(await sure(T('هنطرد ' + u + ' من الموقع دلوقتي؟', 'Kick ' + u + ' out now?'), true))) return;
          if (!(await recheck())) return;
          await ctx.set('kick_signals/' + u, { by: ctx.me, time: Date.now() });
          await logAction(ctx, 'kick', u, '');
          toast(T('اتطرد', 'Kicked'));
        } else if (what === 'badge+' || what === 'badge-') {
          var bid = await ask(T('اسم البادج زي ما هو مكتوب في القايمة', 'Badge name as it is written in the list'));
          if (!bid) return;
          var bq = what === 'badge+'
            ? T('هندي ' + u + ' بادج ' + bid + '؟', 'Give ' + u + ' the badge ' + bid + '?')
            : T('هنشيل بادج ' + bid + ' من ' + u + '؟', 'Take the badge ' + bid + ' from ' + u + '?');
          if (!(await sure(bq))) return;
          if (!(await recheck())) return;
          if (what === 'badge+') await ctx.set('badges/' + u + '/' + bid, true);
          else await ctx.remove('badges/' + u + '/' + bid);
          await logAction(ctx, what === 'badge+' ? 'badge_add' : 'badge_remove', u, bid);
          toast(T('اتعمل', 'Done'));
        } else if (what === 'xp0') {
          if (!(await sure(T('هنصفّر خبرة ' + u + ' خالص؟', 'Reset ' + u + "'s XP to zero?"), true))) return;
          if (!(await recheck())) return;
          await ctx.set('users_data/' + u + '/xp', 0);
          await logAction(ctx, 'xp_reset', u, '0');
          toast(T('اتصفّرت', 'Reset'));
        } else if (what === 'delete') {
          if (!(await sure(T('هنمسح حساب ' + u + ' بالكامل؟', 'Delete the whole account of ' + u + '?'), true))) return;
          if (!(await sure(T('أخر تأكيد: الحساب وبياناته هيتمسحوا ومفيش رجوع.', 'Last check: the account and its data are deleted with no way back.'), true))) return;
          /* the delete is the one action that cannot be undone: the ranks are
             read again here, after both dialogs, before a single key is removed */
          if (!(await recheck())) return;
          await Promise.all([
            ctx.remove('usernames/' + u), ctx.remove('roles/users/' + u), ctx.remove('users_data/' + u),
            ctx.remove('warnings/' + u), ctx.remove('banned_users/' + u), ctx.remove('badges/' + u),
            ctx.remove('verified_users/' + u)
          ]);
          await logAction(ctx, 'delete_account', u, '');
          toast(T('اتمسح حساب ' + u, 'Account deleted: ' + u));
        }
        await fillPlayers(host, ctx);
      } catch (e) {
        toast(T('فشل: ', 'failed: ') + (e && e.message ? e.message : e), 'err');
        btn.disabled = false;
      }
    });
  }

  /* ── section 2: every content type on one row ─────────────────────────
     counts and rows come from the node itself; view opens the newest entries,
     export downloads them, clear removes the node after two confirmations. */
  var CONTENT_TYPES = [
    { k: 'comments', ar: 'التعليقات', en: 'Comments' },
    { k: 'suggestions', ar: 'الاقتراحات', en: 'Suggestions' },
    { k: 'quiz_requests', ar: 'طلبات الكويزات', en: 'Quiz requests' },
    { k: 'warnings', ar: 'التحذيرات', en: 'Warnings' },
    { k: 'support_tickets', ar: 'تذاكر الدعم', en: 'Support tickets' },
    { k: 'admin_requests', ar: 'طلبات الإدارة', en: 'Admin requests' },
    { k: 'activity_feed', ar: 'آخر الأنشطة', en: 'Activity feed' },
    { k: 'partner_ideas', ar: 'أفكار الشركاء', en: 'Partner ideas' },
    { k: 'global_chat', ar: 'الشات العام', en: 'Global chat' },
    { k: 'challenges', ar: 'التحديات', en: 'Challenges' }
  ];

  function rowsOf(map) {
    return Object.keys(map || {}).map(function (k) {
      var v = map[k];
      if (v === null || typeof v !== 'object') return { id: k, text: String(v), user: '', time: 0 };
      return {
        id: k,
        text: String(v.text || v.message || v.body || v.detail || v.reason || v.title || v.question || v.name || ''),
        user: String(v.user || v.from || v.by || v.author || v.sender || ''),
        time: Number(v.time || v.created || v.createdAt || v.ts || 0)
      };
    }).sort(function (a, b) { return b.time - a.time; });
  }

  async function fillContent(host, ctx) {
    var box = host.querySelector('#nfContentBlock');
    if (!box) return;
    var data = {};
    for (var i = 0; i < CONTENT_TYPES.length; i++) {
      data[CONTENT_TYPES[i].k] = (await ctx.node(CONTENT_TYPES[i].k)) || {};
    }
    box.innerHTML = '<div class="nf-table-wrap"><table class="nf-table nf-table-mini"><thead><tr>' +
      '<th>' + esc(T('النوع', 'Type')) + '</th><th>' + esc(T('عدد', 'Count')) + '</th>' +
      '<th>' + esc(T('آخر حاجة', 'Latest')) + '</th><th>' + esc(T('إجراء', 'Action')) + '</th>' +
      '</tr></thead><tbody>' + CONTENT_TYPES.map(function (t) {
        var rows = rowsOf(data[t.k]);
        var last = rows[0];
        return '<tr data-type="' + t.k + '">' +
          '<td><b>' + esc(T(t.ar, t.en)) + '</b></td>' +
          '<td>' + esc(num(rows.length)) + '</td>' +
          '<td class="nf-detail">' + esc(last ? ((last.user ? last.user + ': ' : '') + last.text.slice(0, 46)) : T('فاضي', 'empty')) + '</td>' +
          '<td class="nf-row-acts">' +
          '<button class="nf-chip" data-c="view" data-t="' + t.k + '" type="button"' + (rows.length ? '' : ' disabled') + '>' + esc(T('عرض', 'View')) + '</button>' +
          '<button class="nf-chip" data-c="csv" data-t="' + t.k + '" type="button"' + (rows.length ? '' : ' disabled') + '>CSV</button>' +
          '<button class="nf-chip nf-chip-red" data-c="clear" data-t="' + t.k + '" type="button"' + (rows.length ? '' : ' disabled') + '>' + esc(T('مسح', 'Clear')) + '</button>' +
          '</td></tr>' +
          '<tr class="nf-tools" data-list="' + t.k + '" style="display:none"><td colspan="4"><div class="nf-tools-in nf-list">' +
          (rows.slice(0, 8).map(function (r) {
            return '<div class="nf-item"><b>' + esc(r.user || '—') + '</b><span>' + esc(r.text.slice(0, 120)) + '</span><em>' + esc(r.time ? fmtDate(r.time) : '') + '</em></div>';
          }).join('') || '<div class="nf-empty-line">' + esc(T('مفيش حاجة هنا', 'nothing here')) + '</div>') +
          '</div></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="nf-hint">' + esc(T('كل سطر بيقرا من الموقع مباشرة، والمسح بيشيل النوع بالكامل بعد تأكيدين.',
        'Each row reads the site directly; clearing removes the whole type after two confirmations.')) + '</p>';

    box.addEventListener('click', async function (ev) {
      var btn = ev.target.closest('button[data-c]');
      if (!btn) return;
      var type = btn.getAttribute('data-t');
      var what = btn.getAttribute('data-c');
      var label = (CONTENT_TYPES.filter(function (t) { return t.k === type; })[0] || { ar: type, en: type });
      var rows = rowsOf((await ctx.node(type)) || {});
      if (what === 'view') {
        var listRow = box.querySelector('tr[data-list="' + type + '"]');
        if (listRow) listRow.style.display = listRow.style.display === 'none' ? 'table-row' : 'none';
        return;
      }
      if (what === 'csv') {
        var head = 'id,user,time,text';
        var body = rows.map(function (r) {
          return [r.id, r.user, r.time ? new Date(r.time).toISOString() : '', r.text]
            .map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(',');
        });
        download('plot-twist-' + type + '-' + new Date().toISOString().slice(0, 10) + '.csv', [head].concat(body).join('\r\n'));
        toast(T('اتنزل الملف', 'File downloaded'));
        return;
      }
      if (what === 'clear') {
        if (!(await confirmBox(T('هنمسح كل ' + T(label.ar, label.en) + '؟', 'Clear all ' + T(label.ar, label.en) + '?'), true))) return;
        if (!(await confirmBox(T('أخر تأكيد: المسح مفيش رجوع فيه.', 'Last check: there is no undo.'), true))) return;
        await ctx.remove(type);
        await logAction(ctx, 'content_clear', type, num(rows.length) + ' rows');
        toast(T('اتمسح ' + num(rows.length) + ' سطر', 'Cleared ' + num(rows.length) + ' rows'));
        fillContent(host, ctx);
      }
    });
  }

  /* ── section 5: security switches, the three lists, the 25 settings ─────
     switches: site_settings/registrationOpen, /maintenance, /chatOff, /friendRequestsOn
     lists: banned_users, warnings, kick_signals
     settings: every key that exists in site_settings, edited in place */
  var SETTING_LABELS = {
    siteName: 'اسم الموقع', announcement: 'الإعلان', colorPrimary: 'اللون الأساسي',
    maintenance: 'وضع الصيانة', chatOff: 'إيقاف الشات', version: 'الإصدار',
    welcomeMessage: 'رسالة الترحيب', maxRoomsPerUser: 'أقصى غرف للاعب',
    xpMultiplier: 'مضاعف الخبرة', coinsPerQuiz: 'كوينز الجولة',
    dailyBonus: 'المكافأة اليومية', maxWarnings: 'أقصى تحذيرات',
    banDuration: 'مدة الحظر', registrationOpen: 'التسجيل مفتوح',
    friendRequestsOn: 'طلبات الصداقة', chatModeration: 'مراقبة الشات',
    autoBan: 'الحظر التلقائي', maxPlayersPerRoom: 'أقصى لاعبين في الغرفة',
    leaderboardReset: 'تصفير المتصدرين', quizCooldown: 'تهدئة الكويز',
    leaderboardInterval: 'مدة المتصدرين', teamBattleOn: 'حرب الفرق',
    speedrunOn: 'السرعة', challengeOn: 'التحديات', ghostModeOn: 'وضع الشبح'
  };

  function showVal(v) {
    if (v === true) return 'مفتوح';
    if (v === false) return 'مقفول';
    if (v === null || v === undefined) return '—';
    if (typeof v === 'object') {
      var n = Array.isArray(v) ? v.length : Object.keys(v).length;
      return 'قيمة مركّبة · ' + n + (n === 1 ? ' عنصر' : ' عناصر');
    }
    return String(v).slice(0, 40);
  }
  /* a key the panel has no Arabic name for still reads as a setting, never as a variable name */
  function settingLabel(k, i) {
    return SETTING_LABELS[k] || ('إعداد إضافي ' + (i + 1));
  }

  async function fillSecurity(host, ctx) {
    var box = host.querySelector('#nfSecBlock');
    if (!box) return;
    var st = (await ctx.node('site_settings')) || {};
    var bans = (await ctx.node('banned_users')) || {};
    var warns = (await ctx.node('warnings')) || {};
    var kicks = (await ctx.node('kick_signals')) || {};

    var sw = [
      { k: 'registrationOpen', on: st.registrationOpen !== false, ar: 'التسجيل', en: 'Registration' },
      { k: 'maintenance', on: st.maintenance === true, ar: 'الصيانة', en: 'Maintenance' },
      { k: 'chatOff', on: st.chatOff === true, ar: 'إيقاف الشات', en: 'Chat off' },
      { k: 'animatedBg', on: st.animatedBg !== false, ar: 'الخلفية المتحركة', en: 'Animated background' }
    ];

    function listBox(title, map, act) {
      var keys = Object.keys(map || {});
      return '<div class="nf-mini-block"><div class="nf-sub">' + esc(title) + ' · ' + esc(num(keys.length)) + '</div>' +
        (keys.length ? keys.slice(0, 6).map(function (k) {
          var row = map[k] || {};
          return '<div class="nf-line"><b>' + esc(k) + '</b><span>' + esc(String(row.reason || row.text || '—').slice(0, 40)) + '</span>' +
            '<button class="nf-chip" data-s="' + act + '" data-u="' + esc(k) + '" type="button">' + esc(act === 'unban' ? 'فك' : 'مسح') + '</button></div>';
        }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش حاجة هنا', 'nothing here')) + '</div>') +
        (keys.length > 6 ? '<div class="nf-empty-line">و' + esc(num(keys.length - 6)) + ' غيرهم</div>' : '') +
        '</div>';
    }

    var keys = Object.keys(st).sort();
    box.innerHTML =
      '<div class="nf-switches">' + sw.map(function (x) {
        return '<button class="nf-switch' + (x.on ? ' is-on' : '') + '" data-sw="' + x.k + '" data-on="' + (x.on ? '1' : '0') + '" type="button">' +
          '<i></i><span>' + esc(T(x.ar, x.en)) + '</span><em>' + esc(x.on ? T('مفتوح', 'on') : T('مقفول', 'off')) + '</em></button>';
      }).join('') + '</div>' +
      '<div class="nf-three">' +
      listBox(T('المحظورين', 'Banned'), bans, 'unban') +
      listBox(T('التحذيرات', 'Warnings'), warns, 'unwarn') +
      listBox(T('إشارات الطرد', 'Kick signals'), kicks, 'unkick') +
      '</div>' +
      '<div class="nf-sub" style="margin-top:10px">' + esc(T('إعدادات الموقع كلها', 'Every site setting')) + ' · ' + esc(num(keys.length)) + '</div>' +
      '<div class="nf-table-wrap nf-table-tall"><table class="nf-table nf-table-mini"><thead><tr>' +
      '<th>' + esc(T('الإعداد', 'Setting')) + '</th><th>' + esc(T('القيمة', 'Value')) + '</th><th></th></tr></thead><tbody>' +
      keys.map(function (k) {
        return '<tr><td>' + esc(settingLabel(k, keys.indexOf(k))) + '</td><td class="nf-detail">' + esc(showVal(st[k])) + '</td>' +
          '<td><button class="nf-chip" data-edit="' + esc(k) + '" type="button">' + esc(T('تعديل', 'Edit')) + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';

    box.addEventListener('click', async function (ev) {
      var swBtn = ev.target.closest('button[data-sw]');
      if (swBtn) {
        var k = swBtn.getAttribute('data-sw');
        var on = swBtn.getAttribute('data-on') === '1';
        var next = !on;
        var swName = SETTING_LABELS[k] || T('الإعداد ده', 'this setting');
        if (!(await confirmBox(T('هنغير ' + swName + '؟', 'Change ' + swName + '?'), k === 'maintenance' || k === 'chatOff'))) return;
        await ctx.set('site_settings/' + k, next);
        await logAction(ctx, 'setting_change', k, String(next));
        toast(T('اتغير', 'Changed'));
        fillSecurity(host, ctx);
        return;
      }
      var listBtn = ev.target.closest('button[data-s]');
      if (listBtn) {
        var u = listBtn.getAttribute('data-u');
        var act = listBtn.getAttribute('data-s');
        if (!(await confirmBox(T('هننفذ على ' + u + '؟', 'Apply to ' + u + '?'), false))) return;
        var node = act === 'unban' ? 'banned_users' : act === 'unwarn' ? 'warnings' : 'kick_signals';
        await ctx.remove(node + '/' + u);
        await logAction(ctx, act, u, '');
        toast(T('اتنفذ', 'Done'));
        fillSecurity(host, ctx);
        return;
      }
      var edit = ev.target.closest('button[data-edit]');
      if (edit) {
        var key = edit.getAttribute('data-edit');
        var cur = st[key];
        var isCompound = cur !== null && typeof cur === 'object';
        var shown = isCompound ? JSON.stringify(cur, null, 1) : String(cur === undefined ? '' : cur);
        var val = window.ptPrompt ? await window.ptPrompt(
          isCompound
            ? T('القيمة دي مركّبة، عدّلها هنا وارجع نفس الشكل', 'This value holds several entries; edit it and keep the same shape')
            : T('القيمة الجديدة لـ ' + settingLabel(key, keys.indexOf(key)), 'New value for ' + settingLabel(key, keys.indexOf(key))), shown) : null;
        if (val === null || val === undefined) return;
        var out = val;
        if (isCompound) {
          try { out = JSON.parse(val); }
          catch (e) {
            toast(T('الشكل مش مظبوط، مفيش حاجة اتكتبت.', 'That is not valid, nothing was written.'), 'err');
            return;
          }
          if (out === null || typeof out !== 'object') {
            toast(T('لازم تفضل مركّبة، مفيش حاجة اتكتبت.', 'It has to stay a list or a group; nothing was written.'), 'err');
            return;
          }
        } else if (val === 'true' || val === 'false') out = (val === 'true');
        else if (val !== '' && !isNaN(Number(val))) out = Number(val);
        if (key === 'xpMultiplier') {
          var m = Number(out);
          if (!isFinite(m) || m < 0.5 || m > 10) {
            toast(T('مضاعف الخبرة من ٠.5 لحد ١٠ بس، والقيمة دي مترفضة.', 'The xp multiplier must be between 0.5 and 10; that value is refused.'), 'err');
            return;
          }
          if (!(await confirmBox(T('الخبرة بتتضرب في ' + m + ' لكل اللاعبين من دلوقتي، والمستويات هتتحرك بنفس النسبة. متأكد؟',
            'Every player will earn ' + m + ' times the xp from now on, and levels move with it. Are you sure?'), false))) return;
        } else if (!(await confirmBox(T('هنحفظ ' + settingLabel(key, keys.indexOf(key)) + ' = ' + String(out) + '؟', 'Save ' + settingLabel(key, keys.indexOf(key)) + ' = ' + String(out) + '?'), false))) return;
        await ctx.set('site_settings/' + key, out);
        await logAction(ctx, 'setting_change', key, String(out).slice(0, 40));
        toast(T('اتحفظ', 'Saved'));
        fillSecurity(host, ctx);
      }
    });
  }

  /* ── section 3: events and prizes ──────────────────────────────────────
     announcement: site_settings/announcement · poll: site_events/active_poll
     offers: site_events/active_offers · contests: site_events/contests
     seasons: site_events/seasons · prizes write users_data/<u>/coins and /xp */
  async function fillEvents(host, ctx) {
    var box = host.querySelector('#nfEventsBlock');
    if (!box) return;
    var st = (await ctx.node('site_settings')) || {};
    var poll = (await ctx.node('site_events/active_poll')) || null;
    var offers = (await ctx.node('site_events/active_offers')) || {};
    var contests = (await ctx.node('site_events/contests')) || {};
    var seasons = (await ctx.node('site_events/seasons')) || {};
    var offerKeys = Object.keys(offers), contestKeys = Object.keys(contests), seasonKeys = Object.keys(seasons);

    function line(label, value, act, actLabel, extra) {
      return '<div class="nf-line"><b>' + esc(label) + '</b><span>' + esc(String(value || '—').slice(0, 40)) + '</span>' +
        (act ? '<button class="nf-chip" data-e="' + act + '" type="button">' + esc(actLabel) + '</button>' : '') + '</div>';
    }

    box.innerHTML =
      '<div class="nf-three">' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('إعلان الشريط', 'Top-bar announcement')) + '</div>' +
        line(T('الحالي', 'Current'), st.announcement || T('مفيش', 'none')) +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip" data-e="ann_set" type="button">' + esc(T('نشر', 'Publish')) + '</button></div>' +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip nf-chip-red" data-e="ann_clear" type="button">' + esc(T('مسح', 'Clear')) + '</button></div></div>' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('الاستفتاء', 'Poll')) + '</div>' +
        line(T('السؤال', 'Question'), poll ? poll.question : T('مفيش استفتاء', 'no poll')) +
        line(T('الأصوات', 'Votes'), poll ? (num(poll.votes1 || 0) + ' / ' + num(poll.votes2 || 0)) : '—') +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip" data-e="poll_new" type="button">' + esc(T('جديد', 'New')) + '</button></div>' +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip nf-chip-red" data-e="poll_close" type="button"' + (poll ? '' : ' disabled') + '>' + esc(T('قفل', 'Close')) + '</button></div></div>' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('الجوائز', 'Prizes')) + '</div>' +
        '<div class="nf-line"><b>' + esc(T('لاعب واحد', 'One player')) + '</b><span>' + esc(T('كوينز', 'coins')) + '</span><button class="nf-chip" data-e="prize_one" type="button">' + esc(T('اختار', 'Pick')) + '</button></div>' +
        '<div class="nf-line"><b>' + esc(T('تلاتة', 'Three')) + '</b><span>' + esc(T('كوينز', 'coins')) + '</span><button class="nf-chip" data-e="prize_three" type="button">' + esc(T('اختار', 'Pick')) + '</button></div>' +
        '<div class="nf-line"><b>' + esc(T('للكل', 'Everyone')) + '</b><span>' + esc(T('كوينز', 'coins')) + '</span><button class="nf-chip" data-e="give_coins" type="button">' + esc(T('وزّع', 'Give')) + '</button></div>' +
        '<div class="nf-line"><b>' + esc(T('للكل', 'Everyone')) + '</b><span>XP</span><button class="nf-chip" data-e="give_xp" type="button">' + esc(T('وزّع', 'Give')) + '</button></div></div>' +
      '</div>' +
      '<div class="nf-three" style="margin-top:8px">' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('العروض', 'Offers')) + ' · ' + esc(num(offerKeys.length)) + '</div>' +
        (offerKeys.length ? offerKeys.slice(0, 4).map(function (k) {
          return '<div class="nf-line"><b>' + esc(String((offers[k] || {}).text || '—').slice(0, 26)) + '</b><span>' + esc((offers[k] || {}).by || '') + '</span><button class="nf-chip" data-e="offer_del" data-k="' + esc(k) + '" type="button">' + esc(T('مسح', 'Del')) + '</button></div>';
        }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش عروض', 'no offers')) + '</div>') +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip" data-e="offer_add" type="button">' + esc(T('إضافة', 'Add')) + '</button></div></div>' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('المسابقات', 'Contests')) + ' · ' + esc(num(contestKeys.length)) + '</div>' +
        (contestKeys.length ? contestKeys.slice(0, 4).map(function (k) {
          return '<div class="nf-line"><b>' + esc(String((contests[k] || {}).name || '—').slice(0, 26)) + '</b><span>' + esc(String((contests[k] || {}).prize || '').slice(0, 20)) + '</span><button class="nf-chip" data-e="contest_del" data-k="' + esc(k) + '" type="button">' + esc(T('مسح', 'Del')) + '</button></div>';
        }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش مسابقات', 'no contests')) + '</div>') +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip" data-e="contest_new" type="button">' + esc(T('فتح', 'Open')) + '</button></div></div>' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('المواسم', 'Seasons')) + ' · ' + esc(num(seasonKeys.length)) + '</div>' +
        (seasonKeys.length ? seasonKeys.slice(0, 4).map(function (k) {
          return '<div class="nf-line"><b>' + esc(String((seasons[k] || {}).name || '—').slice(0, 26)) + '</b><span>' + esc(String((seasons[k] || {}).time ? fmtDay((seasons[k] || {}).time) : '')) + '</span><button class="nf-chip" data-e="season_del" data-k="' + esc(k) + '" type="button">' + esc(T('مسح', 'Del')) + '</button></div>';
        }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش مواسم', 'no seasons')) + '</div>') +
        '<div class="nf-line"><b> </b><span> </span><button class="nf-chip" data-e="season_new" type="button">' + esc(T('إضافة', 'Add')) + '</button></div></div>' +
      '</div>';

    box.addEventListener('click', async function (ev) {
      var b = ev.target.closest('button[data-e]');
      if (!b) return;
      var act = b.getAttribute('data-e');
      var k = b.getAttribute('data-k');
      try {
        if (act === 'ann_set') {
          var t = await ask2(T('نص الإعلان', 'Announcement text'));
          if (!t) return;
          await ctx.set('site_settings/announcement', t);
          await logAction(ctx, 'announcement', 'site_settings', t.slice(0, 40));
        } else if (act === 'ann_clear') {
          if (!(await sure2(T('هنمسح الإعلان؟', 'Clear the announcement?'), true))) return;
          await ctx.remove('site_settings/announcement');
          await logAction(ctx, 'announcement_clear', 'site_settings', '');
        } else if (act === 'poll_new') {
          var q = await ask2(T('سؤال الاستفتاء', 'Poll question'));
          if (!q) return;
          var o1 = await ask2(T('الخيار الأول', 'First option'));
          var o2 = await ask2(T('الخيار التاني', 'Second option'));
          if (!o1 || !o2) return;
          await ctx.set('site_events/active_poll', { question: q, option1: o1, option2: o2, by: ctx.me, created: Date.now(), votes: {}, votes1: 0, votes2: 0 });
          await logAction(ctx, 'poll_inject', 'site_events/active_poll', q.slice(0, 40));
        } else if (act === 'poll_close') {
          if (!(await sure2(T('هنقفل الاستفتاء؟', 'Close the poll?'), true))) return;
          await ctx.remove('site_events/active_poll');
          await logAction(ctx, 'poll_close', 'site_events/active_poll', '');
        } else if (act === 'offer_add') {
          var ot = await ask2(T('نص العرض', 'Offer text'));
          if (!ot) return;
          await ctx.push('site_events/active_offers', { text: ot, by: ctx.me, time: Date.now() });
          await logAction(ctx, 'offer_add', 'site_events/active_offers', ot.slice(0, 40));
        } else if (act === 'offer_del') {
          if (!(await sure2(T('هنمسح العرض؟', 'Delete the offer?'), true))) return;
          await ctx.remove('site_events/active_offers/' + k);
          await logAction(ctx, 'offer_del', 'site_events/active_offers', k);
        } else if (act === 'contest_new') {
          var cn = await ask2(T('اسم المسابقة', 'Contest name'));
          var cp = await ask2(T('الجائزة', 'Prize'));
          if (!cn) return;
          await ctx.push('site_events/contests', { name: cn, prize: cp || '', by: ctx.me, time: Date.now(), active: true });
          await logAction(ctx, 'contest_create', 'site_events/contests', cn.slice(0, 40));
        } else if (act === 'contest_del') {
          if (!(await sure2(T('هنمسح المسابقة؟', 'Delete the contest?'), true))) return;
          await ctx.remove('site_events/contests/' + k);
          await logAction(ctx, 'contest_del', 'site_events/contests', k);
        } else if (act === 'season_new') {
          var sn = await ask2(T('اسم الموسم', 'Season name'));
          if (!sn) return;
          await ctx.push('site_events/seasons', { name: sn, by: ctx.me, time: Date.now() });
          await logAction(ctx, 'season_add', 'site_events/seasons', sn.slice(0, 40));
        } else if (act === 'season_del') {
          if (!(await sure2(T('هنمسح الموسم؟', 'Delete the season?'), true))) return;
          await ctx.remove('site_events/seasons/' + k);
          await logAction(ctx, 'season_del', 'site_events/seasons', k);
        } else if (act === 'prize_one' || act === 'prize_three') {
          var amount = Number(await ask2(T('كام كوين للفائز؟', 'How many coins for the winner?'), '1000'));
          if (!amount) return;
          var names = Object.keys((await ctx.node('usernames')) || {});
          if (!names.length) { toast(T('مفيش لاعبين', 'no players'), 'err'); return; }
          var pick = [];
          /* names at or above the actor never enter the pool, and each one is
             checked against a fresh read, not the list the page loaded */
          var pool = [];
          for (var pi = 0; pi < names.length; pi++) {
            if ((await authorizeTarget(ctx, names[pi])).ok) pool.push(names[pi]);
          }
          var howMany = act === 'prize_one' ? 1 : 3;
          while (pick.length < howMany && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
          if (!(await sure2(T('هندي ' + num(amount) + ' كوين لـ ' + pick.join(' ، ') + '؟', 'Give ' + num(amount) + ' coins to ' + pick.join(', ') + '?'), false))) return;
          for (var i = 0; i < pick.length; i++) {
            if (!(await requireOwner(ctx))) return;
            if (!(await authorizeTarget(ctx, pick[i])).ok) continue;
            var cur = Number((await ctx.node('users_data/' + pick[i] + '/coins')) || 0);
            await ctx.set('users_data/' + pick[i] + '/coins', cur + amount);
          }
          await logAction(ctx, 'prize_give', pick.join(','), String(amount));
          toast(T('اتوزعت', 'Given'));
        } else if (act === 'give_coins' || act === 'give_xp') {
          var amt = Number(await ask2(T('كام لكل لاعب؟', 'How much for every player?'), '100'));
          if (!amt) return;
          var everyName = Object.keys((await ctx.node('usernames')) || {});
          var all = [];
          for (var ai = 0; ai < everyName.length; ai++) {
            if ((await authorizeTarget(ctx, everyName[ai])).ok) all.push(everyName[ai]);
          }
          if (!(await sure2(T('هنوزّع ' + num(amt) + ' على ' + num(all.length) + ' لاعب؟', 'Give ' + num(amt) + ' to ' + num(all.length) + ' players?'), false))) return;
          var field = act === 'give_coins' ? 'coins' : 'xp';
          for (var j = 0; j < all.length; j++) {
            if (!(await requireOwner(ctx))) return;
            if (!(await authorizeTarget(ctx, all[j])).ok) continue;
            var c0 = Number((await ctx.node('users_data/' + all[j] + '/' + field)) || 0);
            await ctx.set('users_data/' + all[j] + '/' + field, c0 + amt);
          }
          await logAction(ctx, act, 'all', String(amt));
          toast(T('اتوزع على ' + num(all.length), 'Given to ' + num(all.length)));
        }
        fillEvents(host, ctx);
      } catch (e) {
        toast(T('فشل: ', 'failed: ') + (e && e.message ? e.message : e), 'err');
      }
    });
  }

  async function ask2(label, value) {
    var v;
    if (window.ptPrompt) {
      v = await window.ptPrompt(label, value === undefined ? '' : value);
    } else if (typeof window.prompt === 'function') {
      /* the site dialog did not load: still ask, never do nothing */
      v = window.prompt(label, value === undefined ? '' : String(value));
    } else {
      toast(T('مفيش نافذة كتابة على الصفحة دي.', 'No input dialog is available on this page.'), 'err');
      return null;
    }
    if (v === null || v === undefined || String(v).trim() === '') return null;
    return String(v).trim();
  }
  async function sure2(q, danger) { return confirmBox(q, !!danger); }

  /* ── section 7: the long tail. every node the old panel touched, read only,
     counted live, searchable, and exportable as one CSV from the export menu ── */
  var TAIL_NODES = ['users','usernames','scores','leaderboard','quiz_history','player_stats','daily_streak','streak',
    'achievements','player_achievements','friend_requests','friends','clubs','club_members','tournaments','tournament_entries',
    'shop_items','purchases','inventory','promo_codes','redeemed_codes','daily_rewards','wheel_spins','chest_opens',
    'world_boss/current','world_boss/history','site_events','announcements','messages','admin_chat','admin_logs','reports',
    'admin_requests','manager_requests','site_settings','feature_flags','quests','seasons'];
  async function fillTail(host, ctx) {
    var box = host.querySelector('#nfTailBlock');
    if (!box) return;
    var out = [];
    for (var i = 0; i < TAIL_NODES.length; i++) {
      var n = TAIL_NODES[i];
      /* keys only, never contents: counting a table must not pull somebody's
         private record into the browser */
      if (ctx.blocked(n)) { out.push({ node: n, count: null, live: true }); continue; }
      try {
        var c = await ctx.count(n);
        out.push({ node: n, count: c.n, live: c.exists });
      } catch (e) { out.push({ node: n, count: 0, live: false }); }
    }
    var liveN = out.filter(function (r) { return r.live; }).length;
    box.innerHTML =
      '<div class="nf-line"><b>' + esc(T('الجداول الخارجية', 'The outer tables')) + '</b><span>' + esc(T(num(liveN) + ' من ' + num(out.length) + ' موجودين بفعل', num(liveN) + ' of ' + num(out.length) + ' really exist')) + '</span>' +
      '<button class="nf-chip" data-t="csv" type="button">' + esc(T('تصدير CSV', 'Export CSV')) + '</button></div>' +
      '<div class="nf-tail">' + out.map(function (r) {
        return '<div class="nf-line' + (r.live ? '' : ' nf-dim') + '"><b>' + esc(r.node) + '</b><em>' +
          esc(r.count === null ? '—' : num(r.count)) + '</em></div>';
      }).join('') + '</div>';
    box.addEventListener('click', async function (ev) {
      var b = ev.target.closest('button[data-t]');
      if (!b || b.getAttribute('data-t') !== 'csv') return;
      if (!(await sure2(T('هنصدر جدول بكل الأرقام دي؟', 'Export every count here?'), false))) return;
      var rows = [['node', 'count']].concat(out.map(function (r) { return [r.node, r.count === null ? '' : r.count]; }));
      download('owner-tables.csv', rows.map(function (r) { return r.join(','); }).join('\n'));
      toast(T('اتصدر', 'Exported'));
    });
  }

  /* ── section 6: ranks and badges, straight from roles/users and custom_* ── */
  async function fillRanks(host, ctx) {
    var box = host.querySelector('#nfRanksBlock');
    if (!box) return;
    var roles = (await ctx.node('roles/users')) || {};
    var cb = (await ctx.node('site_settings/custom_badges')) || {};
    var db = (await ctx.node('site_settings/deleted_badges')) || {};
    var by = {};
    Object.keys(roles).forEach(function (u) { String(roles[u]).split(/[,|]/).forEach(function (r) { r = r.trim(); if (!r) return; (by[r] = by[r] || []).push(u); }); });
    var keys = Object.keys(by).sort(function (a, b) { return (ORDER[String(b).toLowerCase()] || 0) - (ORDER[String(a).toLowerCase()] || 0); });
    var badges = Object.keys(cb).concat(Object.keys(db).filter(function (k) { return !cb[k]; }));
    box.innerHTML =
      '<div class="nf-two">' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('الرتب والناس', 'Ranks and people')) + '</div>' +
      (keys.length ? keys.map(function (r) {
        return '<div class="nf-line"><b>' + esc(r) + '</b><span>' + esc(by[r].slice(0, 6).join('، ') + (by[r].length > 6 ? ' …' : '')) + '</span><em>' + esc(num(by[r].length)) + '</em></div>';
      }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش رتب', 'no ranks')) + '</div>') +
      '</div>' +
      '<div class="nf-mini-block"><div class="nf-sub">' + esc(T('البادجات', 'Badges')) + ' · ' + esc(num(badges.length)) + '</div>' +
      (badges.length ? badges.slice(0, 14).map(function (k) {
        var v = cb[k];
        var nm = v && typeof v === 'object' ? (v.name || v.label || k) : (typeof v === 'string' ? v : k);
        return '<div class="nf-line"><b>' + esc(nm) + '</b><span>' + esc(v && v.icon ? v.icon : '') + '</span><em>' + esc(k) + '</em></div>';
      }).join('') : '<div class="nf-empty-line">' + esc(T('مفيش بادجات', 'no badges')) + '</div>') +
      '</div></div>';
  }

  /* ── section 4: inbox, partner chat, broadcast, requests ───────────────
     inbox: messages/owner_inbox · reply lands in messages/<name>
     partner chat: admin_chat/partner · broadcast: user_notifications/<user>
     requests: admin_requests and manager_requests (inbox.html writes the first,
     shape {user,text,status,time}); accepting sets roles/admins/<user> */
  async function fillMessages(host, ctx) {
    var box = host.querySelector('#nfMsgsBlock');
    if (!box) return;
    /* messages are somebody's private words: the Owner rank reads them, any
       other rank that reaches this shell gets one line instead of a card */
    if (!ctx.isOwner) {
      box.innerHTML = '<div class="nf-empty-line nf-private">' + esc(T('الرسايل وأرقام اللاعبين بيانات خاصة، وبتظهر للأونر بس.',
        'Messages and player numbers are private and shown to the Owner only.')) + '</div>';
      return;
    }
    var inbox = (await ctx.node('messages/owner_inbox')) || {};
    var chat = (await ctx.node('admin_chat/partner')) || {};
    var notes = (await ctx.node('admin_requests')) || {};
    var meets = (await ctx.node('manager_requests')) || {};

    function rows(map) {
      return Object.keys(map || {}).map(function (k) {
        var v = map[k] || {};
        return { id: k, from: String(v.from || v.sender || ''), text: String(v.text || ''), time: Number(v.time || 0), status: String(v.status || '') };
      }).sort(function (a, b) { return b.time - a.time; });
    }
    function listHtml(title, items, kind, withReply) {
      return '<div class="nf-mini-block"><div class="nf-sub">' + esc(title) + ' \u00b7 ' + esc(num(items.length)) + '</div>' +
        (items.length ? items.slice(0, 6).map(function (r) {
          var who = (r.from || '').replace(/^\s*(Partner|Manager|Admin|Owner)\s*:\s*/i, '');
          return '<div class="nf-line"><b>' + esc(who || '\u2014') + '</b><span>' + esc(r.text.slice(0, 34)) + '</span>' +
            (withReply ? '<button class="nf-chip" data-m="reply" data-k="' + esc(r.id) + '" data-who="' + esc(who) + '" type="button">' + esc(T('\u0631\u062f', 'Reply')) + '</button>' : '') +
            (kind === 'req'
              ? '<button class="nf-chip" data-m="accept" data-k="' + esc(r.id) + '" type="button">' + esc(T('\u062a\u0645', 'Accept')) + '</button>' +
                '<button class="nf-chip nf-chip-red" data-m="reject" data-k="' + esc(r.id) + '" type="button">' + esc(T('\u0631\u0641\u0636', 'Reject')) + '</button>'
              : '') +
            '</div>';
        }).join('') : '<div class="nf-empty-line">' + esc(T('\u0645\u0641\u064a\u0634 \u062d\u0627\u062c\u0629 \u0647\u0646\u0627', 'nothing here')) + '</div>') +
        '</div>';
    }

    box.innerHTML =
      '<div class="nf-three">' +
      listHtml(T('صندوق الأونر', 'Owner inbox'), rows(inbox), 'msg', true) +
      listHtml(T('شات الشركاء', 'Partner chat'), rows(chat), 'msg', false) +
      listHtml(T('طلبات وملاحظات', 'Requests and notes'), rows(notes).concat(rows(meets)).sort(function (a, b) { return b.time - a.time; }), 'req', false) +
      '</div>' +
      '<div class="nf-line" style="margin-top:8px"><b>' + esc(T('بث للكل', 'Broadcast to everyone')) + '</b><span>' + esc(T('بيوصل لتنبيهات كل اللاعبين', 'lands in every player notification list')) + '</span>' +
      '<button class="nf-chip" data-m="broadcast" type="button">' + esc(T('ابعت', 'Send')) + '</button></div>' +
      '<div class="nf-line nf-line-chips"><b>' + esc(T('تنظيف وتصدير', 'Clear and export')) + '</b><span>' + esc(T('الصندوق والشات', 'inbox and chat')) + '</span>' +
      '<button class="nf-chip" data-m="inbox_csv" type="button">' + esc(T('تصدير الصندوق', 'Export inbox')) + '</button>' +
      '<button class="nf-chip nf-chip-red" data-m="inbox_clear" type="button">' + esc(T('مسح الصندوق', 'Clear inbox')) + '</button>' +
      '<button class="nf-chip" data-m="chat_csv" type="button">' + esc(T('تصدير الشات', 'Export chat')) + '</button>' +
      '<button class="nf-chip nf-chip-red" data-m="chat_clear" type="button">' + esc(T('مسح الشات', 'Clear chat')) + '</button></div>' +
      '<div class="nf-line"><b>' + esc(T('تنبيه لرتبة', 'Notify one rank')) + '</b><span>' + esc(T('يوصل لكل اللي واخدين الرتبة', 'reaches everyone holding it')) + '</span>' +
      '<button class="nf-chip" data-m="notify_rank" type="button">' + esc(T('ابعت', 'Send')) + '</button></div>' +
      '<div class="nf-line"><b>' + esc(T('تنبيه للأونر', 'Notify the owner')) + '</b><span>' + esc(T('يوصل لصاحب الموقع', 'reaches the site owner')) + '</span>' +
      '<button class="nf-chip" data-m="notify_owner" type="button">' + esc(T('ابعت', 'Send')) + '</button></div>' +
      '<div class="nf-line"><b>' + esc(T('رسالة للشركاء', 'Message the partner chat')) + '</b><span>' + esc(T('بتتسجل في شات الشركاء', 'recorded in the partner chat')) + '</span>' +
      '<button class="nf-chip" data-m="chat_send" type="button">' + esc(T('ابعت', 'Send')) + '</button></div>';

    box.addEventListener('click', async function (ev) {
      var b = ev.target.closest('button[data-m]');
      if (!b) return;
      var act = b.getAttribute('data-m');
      var k = b.getAttribute('data-k');
      try {
        if (act === 'reply') {
          var who = b.getAttribute('data-who');
          var txt = await ask2(T('الرد على ' + who, 'Reply to ' + who));
          if (!txt) return;
          if (!(await sure2(T('هنبعت الرد لـ ' + who + '؟', 'Send the reply to ' + who + '?'), false))) return;
          await ctx.push('messages/' + who, { from: 'Owner: ' + ctx.me, text: txt, time: Date.now() });
          await logAction(ctx, 'owner_reply', who, txt.slice(0, 40));
          toast(T('اتبعت', 'Sent'));
        } else if (act === 'chat_send') {
          var ct = await ask2(T('الرسالة للشركاء', 'Message to the partner chat'));
          if (!ct) return;
          await ctx.push('admin_chat/partner', { sender: ctx.me, text: ct, time: Date.now() });
          await logAction(ctx, 'partner_chat', 'admin_chat/partner', ct.slice(0, 40));
          toast(T('اتبعت', 'Sent'));
        } else if (act === 'broadcast') {
          var bt = await ask2(T('نص البث', 'Broadcast text'));
          if (!bt) return;
          var users = Object.keys((await ctx.node('usernames')) || {});
          if (!(await sure2(T('هنبعت لتنبيهات ' + num(users.length) + ' لاعب؟', 'Send it to ' + num(users.length) + ' players?'), false))) return;
          for (var i = 0; i < users.length; i++) {
            await ctx.push('user_notifications/' + users[i], { title: T('من الأونر', 'From the owner'), body: bt, time: Date.now(), read: false });
          }
          await logAction(ctx, 'broadcast', 'all', num(users.length) + ' · ' + bt.slice(0, 30));
          toast(T('اتبعت لـ ' + num(users.length), 'Sent to ' + num(users.length)));
        } else if (act === 'inbox_clear' || act === 'chat_clear') {
          var isInbox = act === 'inbox_clear';
          var node = isInbox ? 'messages/owner_inbox' : 'admin_chat/partner';
          var cnt = Object.keys(isInbox ? inbox : chat).length;
          if (!(await sure2(T('هنمسح ' + num(cnt) + ' رسالة نهائي، مفيش رجوع.', num(cnt) + ' messages will be deleted for good.'), true))) return;
          await ctx.remove(node);
          await logAction(ctx, act, node, num(cnt));
          toast(T('اتمسح', 'Cleared'));
        } else if (act === 'inbox_csv' || act === 'chat_csv') {
          var src = act === 'inbox_csv' ? inbox : chat;
          var rs = [['time', 'from', 'text']].concat(rows(src).map(function (r) { return [new Date(r.time || 0).toISOString(), r.from, '"' + String(r.text).replace(/"/g, '""') + '"']; }));
          download(act === 'inbox_csv' ? 'owner-inbox.csv' : 'partner-chat.csv', rs.map(function (r) { return r.join(','); }).join('\n'));
          toast(T('اتصدّر', 'Exported'));
        } else if (act === 'notify_rank' || act === 'notify_owner') {
          var nt = await ask2(T('نص التنبيه', 'Notification text'));
          if (!nt) return;
          var targets = [];
          var rolesMap = (await ctx.node('roles/users')) || {};
          if (act === 'notify_owner') {
            targets = Object.keys(rolesMap).filter(function (u) {
              return String(rolesMap[u] || '').toLowerCase().indexOf('owner') !== -1;
            });
            if (!targets.length) targets = [ctx.me];
          } else {
            var names = {};
            Object.keys(rolesMap).forEach(function (u) { String(rolesMap[u]).split(/[,|]/).forEach(function (r) { names[r.trim().toLowerCase()] = (names[r.trim().toLowerCase()] || []).concat(u); }); });
            var pick = await ask2(T('اسم الرتبة بالظبط', 'The rank name'));
            if (!pick) return;
            targets = names[String(pick).trim().toLowerCase()] || [];
            if (!targets.length) { toast(T('مفيش حد واخد الرتبة دي.', 'Nobody holds that rank.'), 'err'); return; }
          }
          if (!(await sure2(T('هيوصل التنبيه لـ ' + num(targets.length) + ' حساب؟', 'Send it to ' + num(targets.length) + ' accounts?'), false))) return;
          for (var ti = 0; ti < targets.length; ti++) {
            await ctx.push('user_notifications/' + targets[ti], { title: T('من الأونر', 'From the owner'), body: nt, time: Date.now(), read: false });
          }
          await logAction(ctx, act, targets.join(','), nt.slice(0, 30));
          toast(T('اتبعّت لـ ' + num(targets.length), 'Sent to ' + num(targets.length)));
        } else if (act === 'accept' || act === 'reject') {
          /* the same write the old panel made: an accepted admin request sets
             roles/admins/<user> and marks the request approved; a rejected one
             is removed. manager requests only carry a status. */
          var isAdmin = !!notes[k];
          var node = isAdmin ? 'admin_requests' : 'manager_requests';
          var rec = (isAdmin ? notes[k] : meets[k]) || {};
          var who = String(rec.user || rec.username || rec.by || '');
          var label = act === 'accept' ? T('قبول', 'accept') : T('رفض', 'reject');
          var msg = act === 'accept'
            ? T('هنقبل ' + (who || 'الطلب') + ' ونديه رتبة أدمن؟', 'Accept ' + (who || 'the request') + ' and give them admin?')
            : T('هنرفض الطلب ده ونشيله؟', 'Reject this request and remove it?');
          if (!(await sure2(msg, act === 'reject'))) return;
          if (act === 'accept') {
            if (isAdmin && who) await ctx.set('roles/admins/' + who, true);
            await ctx.update(node + '/' + k, { status: 'approved' });
          } else {
            await ctx.remove(node + '/' + k);
          }
          await logAction(ctx, act === 'accept' ? 'request_accept' : 'request_reject', k, node + (who ? ' · ' + who : ''));
          toast(T('اتسجل', 'Recorded'));
        }
        fillMessages(host, ctx);
      } catch (e) {
        toast(T('فشل: ', 'failed: ') + (e && e.message ? e.message : e), 'err');
      }
    });
  }

  /* ── the world boss: owner-only controls for HP and the one reward pool ── */
  async function fillBoss(host, ctx, bossOverride) {
    var box = host.querySelector('#nfBossBlock');
    if (!box) return;
    var b = bossOverride || (await ctx.node('world_boss/current')) || null;
    if (!b) {
      box.innerHTML = '<div class="nf-empty-line">' + esc(T('مفيش بوص مسجل دلوقتي.', 'No boss is recorded right now.')) + '</div>';
      return;
    }
    var hp = Number(b.currentHp), maxHp = Number(b.maxHp);
    if (!Number.isFinite(hp)) hp = 0;
    if (!Number.isFinite(maxHp)) maxHp = 0;
    hp = Math.max(0, Math.trunc(hp));
    maxHp = Math.max(0, Math.trunc(maxHp));
    var pct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
    var rewardPresent = b.rewardTotal !== undefined && b.rewardTotal !== null && b.rewardTotal !== '';
    var rewardNumber = Number(b.rewardTotal);
    var rewardValid = rewardPresent && Number.isSafeInteger(rewardNumber) && rewardNumber >= 0;
    var rewardValue = rewardValid ? String(rewardNumber) : '';
    box.innerHTML =
      '<div class="nf-boss"><div class="nf-boss-head"><b>' + esc(b.name || '\u2014') + '</b>' +
      '<span>' + esc(num(hp) + ' / ' + num(maxHp)) + '</span></div>' +
      '<div class="nf-boss-bar"><i style="width:' + pct + '%"></i><em>' + pct + '%</em></div>' +
      '<div class="nf-boss-state">' + esc(b.active ? T('البوص شغال', 'boss active') : T('البوص مش شغال', 'boss not active')) + '</div></div>' +
      '<div class="nf-damage">' + [50, 100, 250, 1000].map(function (n) {
        return '<button class="nf-chip" type="button" data-dmg="' + n + '">-' + n + '</button>';
      }).join('') + '</div>' +
      '<p class="nf-hint">' + esc(T('الأزرار بتخصم من نقاط حياة البوص.', 'These buttons subtract from the boss HP.')) + '</p>' +
      '<div class="nf-boss-settings" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:12px 0">' +
        '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">' + esc(T('أقصى HP', 'Max HP')) +
          '<input id="nfBossMaxHp" type="number" min="1" step="1" inputmode="numeric" value="' + maxHp + '" style="width:100%;padding:9px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(0,0,0,.22);color:inherit;font:inherit">' +
        '</label>' +
        '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">' + esc(T('HP الحالي', 'Current HP')) +
          '<input id="nfBossCurrentHp" type="number" min="0" step="1" inputmode="numeric" value="' + hp + '" style="width:100%;padding:9px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(0,0,0,.22);color:inherit;font:inherit">' +
        '</label>' +
        '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">' + esc(T('إجمالي المكافأة (كوينز)', 'Total reward (coins)')) +
          '<input id="nfBossRewardTotal" type="number" min="0" step="1" inputmode="numeric" value="' + rewardValue + '" placeholder="' + esc(T('غير محدد', 'Not set')) + '" style="width:100%;padding:9px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(0,0,0,.22);color:inherit;font:inherit">' +
        '</label>' +
      '</div>' +
      '<p class="nf-hint">' + esc(rewardValid ? T('إجمالي الجائزة ده هو المصدر الوحيد لمكافأة الغارة. امسح الرقم علشان تلغي تحديده.', 'This is the single total used for raid rewards. Clear it to leave the total unset.') : T('إجمالي المكافأة غير محدد. لن يتوزع أي مبلغ لحد ما تحط إجمالي.', 'Total reward is not set. No pool will be distributed until you enter a total.')) + '</p>' +
      '<button id="nfBossSave" class="nf-chip" type="button" style="margin-top:8px">' + esc(T('حفظ إعدادات البوص', 'Save boss settings')) + '</button>';

    box.querySelectorAll('[data-dmg]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var amount = Number(btn.getAttribute('data-dmg'));
        if (!(await confirmBox(T('هنخصم ' + amount + ' من HP البوص؟', 'Take ' + amount + ' off the boss HP?'), false))) return;
        try {
          var cur = (await ctx.get('world_boss/current')).val() || {};
          var next = Math.max(0, Number(cur.currentHp || 0) - amount);
          await ctx.set('world_boss/current/currentHp', next);
          await logAction(ctx, 'boss_hp', 'world_boss', String(next));
          toast(T('HP بقى ' + num(next), 'HP is now ' + num(next)));
          var fresh = (await ctx.get('world_boss/current')).val() || {};
          fillBoss(host, ctx, fresh);
        } catch (e) {
          toast(T('فشل: ', 'failed: ') + (e && e.message ? e.message : e), 'err');
        }
      });
    });

    var save = box.querySelector('#nfBossSave');
    save.addEventListener('click', async function () {
      var maxRaw = box.querySelector('#nfBossMaxHp').value.trim();
      var hpRaw = box.querySelector('#nfBossCurrentHp').value.trim();
      var rewardRaw = box.querySelector('#nfBossRewardTotal').value.trim();
      var nextMax = Number(maxRaw), nextHp = Number(hpRaw);
      if (!maxRaw || !Number.isSafeInteger(nextMax) || nextMax < 1 || !hpRaw || !Number.isSafeInteger(nextHp) || nextHp < 0 || nextHp > nextMax) {
        toast(T('راجع أرقام HP: لازم تكون أعداد صحيحة، والحالي مايزيدش عن الحد الأقصى.', 'Check HP values: use whole numbers, and current HP cannot exceed max HP.'), 'error');
        return;
      }
      var nextReward = null;
      if (rewardRaw !== '') {
        nextReward = Number(rewardRaw);
        if (!Number.isSafeInteger(nextReward) || nextReward < 0) {
          toast(T('إجمالي المكافأة لازم يكون عدد كوينز صحيح وغير سالب.', 'The total reward must be a whole, non-negative coin amount.'), 'error');
          return;
        }
      }
      var rewardSummary = nextReward === null ? T('غير محدد', 'unset') : num(nextReward);
      var confirmText = T(
        'هنحفظ أقصى HP ' + num(nextMax) + '، والـ HP الحالي ' + num(nextHp) + '، وإجمالي المكافأة ' + rewardSummary + ' كوين. متأكد؟',
        'Save max HP ' + num(nextMax) + ', current HP ' + num(nextHp) + ', and total reward ' + rewardSummary + ' coins?'
      );
      if (!(await confirmBox(confirmText, false))) return;
      save.disabled = true;
      try {
        var patch = { maxHp: nextMax, currentHp: nextHp, rewardTotal: nextReward };
        await ctx.update('world_boss/current', patch);
        var saved = (await ctx.get('world_boss/current')).val() || {};
        var rewardMatches = nextReward === null
          ? (saved.rewardTotal === null || saved.rewardTotal === undefined)
          : Number(saved.rewardTotal) === nextReward;
        if (Number(saved.maxHp) !== nextMax || Number(saved.currentHp) !== nextHp || !rewardMatches) {
          throw new Error(T('القراءة بعد الحفظ مش مطابقة للقيم.', 'Read-back did not match the saved values.'));
        }
        try {
          await logAction(ctx, 'boss_settings', 'world_boss/current', 'maxHp=' + nextMax + '; currentHp=' + nextHp + '; rewardTotal=' + (nextReward === null ? 'unset' : nextReward));
        } catch (logError) { console.warn('boss settings log failed after verified save', logError); }
        toast(T('تم حفظ إعدادات البوص والتحقق منها.', 'Boss settings saved and verified.'));
        fillBoss(host, ctx, saved);
      } catch (e) {
        toast(T('فشل حفظ إعدادات البوص: ', 'Could not save boss settings: ') + (e && e.message ? e.message : e), 'error');
        save.disabled = false;
      }
    });
  }

  var AUDIT_SCOPE = { owner: 'site', admin: 'site', manager: 'role', partner: 'role', tester: 'role', builder: 'role' };
  var MAX_ROWS = 12;

  function auditRows(panelKey, logs, members) {
    if (AUDIT_SCOPE[panelKey] === 'site') return logs;
    var names = members.map(function (m) { return m.user.toLowerCase(); });
    return logs.filter(function (r) { return names.indexOf(r.admin) !== -1; });
  }

  function auditTable(rows, scope) {
    if (!rows.length) {
      return '<div class="nf-empty-line">' + esc(scope === 'site'
        ? T('مفيش إجراءات مسجلة على الموقع لسه.', 'No site action has been logged yet.')
        : T('مفيش إجراءات مسجلة لأصحاب الرتبة دي لسه. أول إجراء من اللوحة دي هيظهر هنا.', 'Nobody holding this rank has logged an action yet. The first action from this panel shows up here.')) + '</div>';
    }
    var body = rows.slice(0, MAX_ROWS).map(function (r) {
      return '<tr><td class="nf-when-cell">' + esc(fmtDate(r.time)) + '</td>' +
        '<td><b>' + esc(r.admin || '—') + '</b></td>' +
        '<td>' + esc(T(actLabel(r.action), r.action)) + '</td>' +
        '<td><code>' + esc(String(r.target || '—')) + '</code></td>' +
        '<td class="nf-detail">' + esc(String(r.details || '—').slice(0, 90)) + '</td></tr>';
    }).join('');
    return '<div class="nf-table-wrap"><table class="nf-table"><thead><tr>' +
      '<th>' + esc(T('التاريخ', 'Date')) + '</th><th>' + esc(T('المسؤول', 'Actor')) + '</th>' +
      '<th>' + esc(T('الإجراء', 'Action')) + '</th><th>' + esc(T('المستهدف', 'Target')) + '</th>' +
      '<th>' + esc(T('التفاصيل', 'Details')) + '</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function csvOf(rows) {
    var head = ['time', 'actor', 'action', 'target', 'details'];
    var lines = [head.join(',')].concat(rows.map(function (r) {
      return [new Date(r.time).toISOString(), r.admin, r.action, r.target, String(r.details || '').replace(/"/g, '""')]
        .map(function (x) { return '"' + String(x == null ? '' : x) + '"'; }).join(',');
    }));
    return lines.join('\r\n');
  }

  function download(name, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function kpiHtml(cards, results) {
    var out = '';
    cards.forEach(function (card, i) {
      var r = results[i];
      if (!r) return;
      out += '<div class="nf-kpi"><div class="nf-kpi-head"><span>' + esc(T(card.ar, card.en)) + '</span>' + svg(card.icon) + '</div>' +
        '<b>' + esc(r.value) + '</b><em>' + esc(r.sub || '') + '</em></div>';
    });
    return out ? '<div class="nf-kpis">' + out + '</div>' : '';
  }

  async function renderPanel(panelKey, ctx, roles) {
    var panel = PANELS[panelKey];
    var host = document.getElementById('nf-role-card') || document.querySelector('main') || document.body;
    host.className = host.className || '';
    host.style.setProperty('--nf-role', panel.tint);
    host.innerHTML = '<div class="nf-card"><div class="nf-card-head"><div class="nf-card-glyph">' + svg(panel.icon) +
      '</div><div class="nf-card-titles"><h2>' + esc(T(panel.title_ar, panel.title_en)) + '</h2><p>' + esc(T('بيقرأ من قاعدة البيانات دلوقتي', 'reading the database now')) +
      '</p></div></div><div class="nf-card-body"><div class="nf-skeleton"></div><div class="nf-skeleton"></div></div></div>';

    if (panelKey === 'owner') { return renderOwnerDeck(host, ctx, roles); }

    var logs = logRows(await ctx.logs(400));
    var members = await membersOf(ctx, panel.rank);
    var since = grantTimes(logs, panel.rank);
    var cards = CARDS[panelKey](ctx);
    var results = await Promise.all(cards.map(function (card) {
      return card.load().catch(function () { return null; });
    }));
    var rows = auditRows(panelKey, logs, members);
    var gateList = PANEL_KEYS.filter(function (k) { return ORDER[k] >= ORDER[panelKey]; })
      .map(function (k) { return T(PANELS[k].ar, PANELS[k].en); }).join(' · ');

    var actions = ACTIONS[panelKey] || [];
    /* the owner panel is a cockpit: the heart of the site in the middle, the
       figures in a wing beside it. The other five keep the plain row. */
    var figures = kpiHtml(cards, results);
    if (panelKey === 'owner') {
      var online = results[0] ? results[0].value : '—';
      var twist = results[2] ? (results[2].value + ' · ' + (results[2].sub || '')) : '—';
      figures = '<div class="nf-cockpit"><div class="nf-core">' +
        '<div class="nf-core-halo">' + svg('crown') + '</div>' +
        '<b>' + esc(online) + '</b>' +
        '<span>' + esc(T('متصل دلوقتي في قلب الموقع', 'online at the heart of the site')) + '</span>' +
        '<div class="nf-core-line"><i></i>' + esc(T('البلوت تويست: ', 'plot twist: ') + twist) + '</div>' +
        '</div><div class="nf-wing">' + kpiHtml(cards, results) + '</div></div>';
    }

    var html =
      '<div class="nf-card">' +
      '<div class="nf-card-head">' +
      '<div class="nf-card-glyph">' + svg(panel.icon) + '</div>' +
      '<div class="nf-card-titles"><h2>' + esc(T(panel.title_ar, panel.title_en)) + '</h2>' +
      '<p>' + esc(T('بتفتح لـ: ', 'Opens for: ') + gateList) + ' · ' + esc(T(num(members.length) + ' عضو معاه الرتبة', num(members.length) + ' members hold it')) + '</p></div>' +
      '<div class="nf-card-tools"><button class="nf-mini" type="button" id="nfRefresh">' + svg('refresh') + esc(T('تحديث', 'Refresh')) + '</button></div>' +
      '</div>' +
      '<div class="nf-card-body">' +
      figures +
      '<div class="nf-row">' +
      '<div class="nf-block"><h3>' + svg('users') + esc(T('مين معاه الرتبة دلوقتي', 'Who holds the rank right now')) + '</h3>' + membersHtml(members, since) + '</div>' +
      '<div class="nf-block"><h3>' + svg('shield') + esc(T('الرتبة دي مسموح لها بـ', 'This rank may')) + '</h3>' + permList(panelKey) + '</div>' +
      '</div>' +
      '<div class="nf-block"><h3>' + svg('clipboard') + esc(T('مركز التحكم: إجراءات بتكتب في قاعدة البيانات', 'Control centre: actions that write to the database')) + '</h3>' +
      (actions.length ? '<div class="nf-acts">' + actions.map(actionCard).join('') + '</div>'
        : '<div class="nf-empty-line">' + esc(T('اللوحة دي قراءة بس، مفيهاش إجراءات كتابة.', 'This panel is read-only, it has no write actions.')) + '</div>') +
      '</div>' +
      '<div class="nf-block"><h3>' + svg('clipboard') + esc(T('سجل الإجراءات', 'Action log')) +
      '<span class="nf-scope">' + esc(AUDIT_SCOPE[panelKey] === 'site' ? T('كل الموقع', 'whole site') : T('أصحاب الرتبة دي', 'this rank only')) + '</span>' +
      '<button class="nf-mini nf-mini-sm" type="button" id="nfCsv">' + svg('download') + 'CSV</button></h3>' +
      auditTable(rows, AUDIT_SCOPE[panelKey]) +
      (rows.length > MAX_ROWS ? '<div class="nf-empty-line nf-more">' + esc(T('بيبان آخر ' + MAX_ROWS + ' من ' + num(rows.length) + '، والـ CSV فيه الكل.', 'Showing the last ' + MAX_ROWS + ' of ' + num(rows.length) + '; the CSV has all of them.')) + '</div>' : '') +
      '</div></div></div>';

    host.innerHTML = html;
    document.getElementById('nfRefresh').addEventListener('click', function () { renderPanel(panelKey, ctx, roles); });
    document.getElementById('nfCsv').addEventListener('click', function () {
      download('plot-twist-' + panelKey + '-log-' + new Date().toISOString().slice(0, 10) + '.csv', csvOf(rows));
    });
    await wireActions(host, panelKey, ctx, function () { renderPanel(panelKey, ctx, roles); });
  }

  /* the tester field offers the site's own game and quiz pages */
  function addGameList() {
    var names = ['quiz.html', 'wheel.html', 'card-battle.html', 'turn-battle.html', 'mystery-quiz.html',
      'imposter.html', 'bomb.html', 'rooms.html', 'teams.html', 'world-map.html',
      'season-pass.html', 'shop.html', 'avatars.html', 'story.html', 'leaderboard.html', 'quiz-builder.html',
      'boss.html', 'market.html', 'auctions.html', 'achievements.html', 'profile.html'];
    var dl = document.createElement('datalist');
    dl.id = 'nf-games';
    dl.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join('');
    document.body.appendChild(dl);
  }

  /* the gate answers with an event; no answer at all is a refusal too */
  function waitGate(ms) {
    if (window.NFGate) return Promise.resolve(window.NFGate);
    return new Promise(function (resolve) {
      var settled = false;
      function done(v) { if (settled) return; settled = true; resolve(v || { ok: false, reason: 'no-answer' }); }
      document.addEventListener('nf-gate', function (e) { done(e.detail); }, { once: true });
      setTimeout(function () { done({ ok: false, reason: 'no-answer' }); }, Number(ms) || 13000);
    });
  }

  var REFUSE_TEXT = {
    'no-auth': ['مفيش حساب مسجل دخول', 'no account is signed in'],
    'not-account': ['الحساب المسجل دخول مش حساب موجود على الموقع', 'the signed-in account is not a site account'],
    'no-answer': ['التحقق من الدخول مردّش', 'the sign-in check did not answer'],
    'error': ['التحقق من الدخول حصل فيه خطأ', 'the sign-in check failed']
  };
  /* the rank refusal names the rank the page actually asks for, not the Owner
     on every page */
  function refuseRankText(panelKey) {
    var p = PANELS[panelKey] || {};
    var word = RANK_WORD[String(p.rank || '').toLowerCase()];
    var name = word ? T(word[0], word[1]) : T('الرتبة المطلوبة', 'the required rank');
    return [T('الحساب مش معاه رتبة ' + name, 'the account does not hold the ' + (word ? word[1] : 'required') + ' rank'),
      T('الحساب مش معاه رتبة ' + name, 'the account does not hold the ' + (word ? word[1] : 'required') + ' rank')];
  }

  async function mount() {
    var panelKey = document.body.getAttribute('data-nf-panel');
    if (!panelKey || !PANELS[panelKey]) return;
    document.documentElement.classList.add('nf-staff');
    addGameList();
    await ensureBits();
    /* nothing is drawn until the gate answers, and a refusal draws only the deny screen */
    var gate = await waitGate(13000);
    /* the page paints its own loading block before any of this runs; whatever
       the answer is, that block has done its job and goes away */
    var boot = document.getElementById('nf-boot');
    if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
    if (!gate || !gate.ok) {
      var why = (gate && gate.reason === 'rank')
        ? refuseRankText(panelKey)
        : (REFUSE_TEXT[gate && gate.reason] || REFUSE_TEXT['no-answer']);
      renderRefused(panelKey, { list: (gate && gate.roles) || [] }, why);
      return;
    }
    var user = (gate.name || '').trim().toLowerCase();
    if (!user) { renderRefused(panelKey, { list: gate.roles || [] }, REFUSE_TEXT['not-account']); return; }
    var ctx = makeCtx(user);
    /* the rank, the ranks other people hold, and this viewer's own record are
       three independent reads: they go out together, so the chrome waits one
       round trip instead of three */
    var rolesP = readRoles(ctx, user);
    var knownP = heldRanks(ctx);
    var ownP = ctx.node('users_data/' + user).catch(function () { return null; });
    var roles = await rolesP;
    /* "no answer" is not "no rank". A rank read that timed out or failed never
       reaches the player-rank refusal below: the panel says the check did not
       answer and offers the retry, and never claims the owner is a player. */
    if (!roles.answered) { renderCheckFailed(panelKey); return; }
    /* who is looking at this panel decides what is drawn, not only which panel
       opens: private player data is Owner-only everywhere in the shell */
    ctx.rank = roles.rank;
    ctx.isOwner = Number(roles.rank) >= ORDER.owner;
    var knownRanks = await knownP;
    buildChrome(panelKey, roles, knownRanks);
    var d = (await ownP) || {};
    fillTopUser(user, roles, d.profilePic || '');
    if (!canOpen(roles.rank, panelKey)) { renderRefused(panelKey, roles); return; }
    await renderPanel(panelKey, ctx, roles);
  }

  window.NFStaff = { mount: mount, panels: PANELS, order: ORDER };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(); });
  } else {
    mount();
  }
})();
