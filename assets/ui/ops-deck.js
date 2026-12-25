/* ==========================================================================
   Boss Rush — control deck (admin + owner)
   Renders the reference dashboard blocks the site was missing: server strip,
   four KPI cards, the user-management table (notifications + CSV + paging),
   server interventions (event switch, poll injector, promo dispatcher) and the
   timestamped console strip.

   The page owns Firebase; this file only asks for helpers:
     PTDeck.init({
       page: 'admin' | 'owner',
       user: 'ahmed', role: 'Owner',
       fb: { db, ref, get, set, update, push, remove },
       toast: fn(msg, type), openModal: fn(title, html), closeModal: fn(),
       log: fn(action, target, details)
     })
   Markup hosts: #ptdStrip, #ptdDeck, #ptdConsole (any of them optional).
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = 'v5.2.0-PT';
  var PAGE_SIZE = 4;

  var S = {
    cfg: null, users: {}, presence: {}, boss: null, rooms: {}, notifs: {},
    banned: {}, warns: {}, verified: {}, roles: {}, logs: [],
    search: '', page: 1, ping: null, ok: false, timer: null, event: null
  };

  /* ------------------------------- language ------------------------------- */
  function lang() {
    try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }
  var T = {
    ar: {
      active: 'نشط', banned: 'محظور نهائياً', suspect: 'مشتبه به', warned: 'مُنبَّه',
      noViolation: '—', player: 'لاعب', xp: 'XP', notifications: 'إعلامات',
      refresh: 'تحديث فوري', export: 'تصدير الجدول CSV', search: 'ابحث عن لاعب أو رتبة…',
      empty: 'مفيش لاعبين مطابقين للبحث',
      warn: 'تحذير', unban: 'رفع الحظر', ban: 'حظر', message: 'مراسلة', audit: 'تدقيق',
      clearWarn: 'إلغاء التحذير', reasonBan: 'سبب الحظر لـ ', reasonWarn: 'سبب التحذير لـ ',
      confirmUnban: 'رفع الحظر عن ', msgTo: 'رسالة إلى ',
      okBan: 'تم الحظر', okUnban: 'تم رفع الحظر', okWarn: 'تم التحذير', okClear: 'تم إلغاء التحذير',
      okMsg: 'تم إرسال الرسالة', needReason: 'لازم سبب', cancel: 'إلغاء',
      coins: 'عملة', wallets: 'المتداول في محافظ اللاعبين', biggest: 'أكبر محفظة',
      hp: 'بوس العالم: تحكم بار HP', hpSub: 'World Boss HP Control', adjust: 'تعديل الصعوبة',
      apply: 'تطبيق', hpSet: 'تم تحديث نقاط البوس', hpBad: 'رقم غير صالح',
      games: 'المسابقات النشطة', gamesSub: 'Active Live Games', matches: 'مباراة',
      last24: 'في آخر ٢٤ ساعة', openRooms: 'غرف مفتوحة الآن',
      online: 'اللاعبون المتصلون حالياً', onlineSub: 'Live Online Players', onlineUnit: 'لاعب نشط',
      now: 'متصلون الآن', since: 'لاعب في آخر ٢٤ ساعة',
      eventTitle: 'إطلاق حدث مفاجئ:', eventName: 'BOSS RUSH EVENT',
      eventDesc: 'عند التفعيل: يتفعّل حدث بوس راش لكل اللاعبين، ومضاعفة جوائز الكويزات ×3 لحد ما تقفله.',
      activate: 'ACTIVATE EVENT • تفعيل الحدث الشامل', deactivate: 'DEACTIVATE EVENT • إيقاف الحدث',
      eventOn: 'الحدث شغال دلوقتي', eventOff: 'الحدث متوقف', eventSet: 'تم تحديث حدث بوس راش',
      pollTitle: 'إطلاق استبيان تفاعلي فوري', pollSub: 'LIVE POLL INJECTOR',
      pollDesc: 'يوصل سؤال لكل اللاعبين على الصفحة الرئيسية — الخيارين أيوه / لأ.',
      pollPh: 'من القاتل في فيلم؟', pollSend: 'إرسال لجميع الفرق', pollOk: 'تم إرسال الاستبيان',
      pollNeed: 'اكتب سؤال الأول',
      promoTitle: 'توزيع أكواد برومو', promoSub: 'PROMO CODE DISPATCHER',
      promoDesc: 'ينشئ كود برومو بكويونز يتصرف من صفحة الأكواد — من غير ما يلمس أي كود موجود.',
      promoOk: 'تم إنشاء الكود', promoNeed: 'اكتب الكود والكواينز',
      server: 'الخادم', version: 'النسخة', latency: 'زمن الاستجابة', system: 'النظام',
      sysOn: 'نشط ومحمي', sysOff: 'غير متصل', restricted: 'وصول مقيد - المالك',
      restrictedAdmin: 'وصول مقيد - مشرف', restrictedEn: 'RESTRICTED ACCESS',
      users: 'إدارة المستخدمين والرقابة', usersEn: 'USER MANAGEMENT & BAN LIST',
      iv: 'التحكم في فعاليات الخادم', ivEn: 'GLOBAL SERVER INTERVENTIONS',
      console: 'سجل النظام', live: 'مباشر', logTitle: 'سجل النظام الكامل',
      owner: 'المالك', admin: 'مشرف', role: 'الرتبة',
      auditTitle: 'تدقيق اللاعب', noLogs: 'مفيش سجلات للاعب ده'
    },
    en: {
      active: 'Active', banned: 'Permanently banned', suspect: 'Under review', warned: 'Warned',
      noViolation: '—', player: 'Player', xp: 'XP', notifications: 'Alerts',
      refresh: 'Live refresh', export: 'Export table CSV', search: 'Search a player or role…',
      empty: 'No players match this search',
      warn: 'Warn', unban: 'Unban', ban: 'Ban', message: 'Message', audit: 'Audit',
      clearWarn: 'Clear warning', reasonBan: 'Ban reason for ', reasonWarn: 'Warning reason for ',
      confirmUnban: 'Unban ', msgTo: 'Message to ',
      okBan: 'Banned', okUnban: 'Ban lifted', okWarn: 'Warning sent', okClear: 'Warning cleared',
      okMsg: 'Message sent', needReason: 'A reason is required', cancel: 'Cancel',
      coins: 'coins', wallets: 'Circulating in player wallets', biggest: 'Largest wallet',
      hp: 'World boss HP control', hpSub: 'World Boss HP Control', adjust: 'Adjust difficulty',
      apply: 'Apply', hpSet: 'Boss HP updated', hpBad: 'Invalid number',
      games: 'Active live games', gamesSub: 'Active Live Games', matches: 'matches',
      last24: 'in the last 24h', openRooms: 'rooms open now',
      online: 'Live online players', onlineSub: 'Live Online Players', onlineUnit: 'active players',
      now: 'online now', since: 'players in the last 24h',
      eventTitle: 'Trigger a surprise event:', eventName: 'BOSS RUSH EVENT',
      eventDesc: 'When active: the Boss Rush event turns on for every player and quiz rewards are doubled x3 until you switch it off.',
      activate: 'ACTIVATE EVENT', deactivate: 'DEACTIVATE EVENT',
      eventOn: 'Event is live', eventOff: 'Event is off', eventSet: 'Boss Rush event updated',
      pollTitle: 'Inject a live poll', pollSub: 'LIVE POLL INJECTOR',
      pollDesc: 'Pushes one question to every player on the homepage — options are Yes / No.',
      pollPh: 'Who is the killer in the movie?', pollSend: 'Send to all teams', pollOk: 'Poll sent',
      pollNeed: 'Type a question first',
      promoTitle: 'Promo code dispatcher', promoSub: 'PROMO CODE DISPATCHER',
      promoDesc: 'Creates a coin promo code redeemable from the codes page — existing codes stay untouched.',
      promoOk: 'Code created', promoNeed: 'Enter a code and an amount',
      server: 'Server', version: 'Version', latency: 'Latency', system: 'System',
      sysOn: 'Online & secured', sysOff: 'Unreachable', restricted: 'RESTRICTED ACCESS - OWNER',
      restrictedAdmin: 'RESTRICTED ACCESS - ADMIN', restrictedEn: 'RESTRICTED ACCESS',
      users: 'User management & ban list', usersEn: 'USER MANAGEMENT & BAN LIST',
      iv: 'Global server interventions', ivEn: 'GLOBAL SERVER INTERVENTIONS',
      console: 'System log', live: 'live', logTitle: 'Full system log',
      owner: 'Owner', admin: 'Admin', role: 'Role',
      auditTitle: 'Player audit', noLogs: 'No log entries for this player'
    }
  };
  function t(k) { var d = T[lang()] || T.ar; return d[k] != null ? d[k] : (T.ar[k] || k); }

  function applyLang(root) {
    var l = lang();
    var html = document.documentElement;
    html.setAttribute('lang', l);
    html.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
    (root || document).querySelectorAll('[data-ar][data-en]').forEach(function (el) {
      var v = el.getAttribute('data-' + l);
      if (v == null) return;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.placeholder = v;
      else el.textContent = v;
    });
  }
  function bindLang(root) {
    (root || document).querySelectorAll('[data-ptd-lang]').forEach(function (btn) {
      var l = lang();
      btn.innerHTML = '<span class="' + (l === 'ar' ? 'is-on' : '') + '">ع</span><span class="' + (l === 'en' ? 'is-on' : '') + '">EN</span>';
      if (btn.__ptdBound) return;
      btn.__ptdBound = true;
      btn.addEventListener('click', function () {
        var next = lang() === 'en' ? 'ar' : 'en';
        /* the site's one language bridge owns <html lang/dir> and the 'lang' key */
        if (window.PTMode && window.PTMode.setLang) window.PTMode.setLang(next);
        else {
          try { localStorage.setItem('lang', next); } catch (e) {}
          applyLang(document);
        }
        if (window.PTDeck && window.PTDeck.rerender) window.PTDeck.rerender();
      });
    });
  }

  /* -------------------------------- helpers ------------------------------- */
  var ICON = {
    server: '<path d="M4 4h16v6H4z"/><path d="M4 14h16v6H4z"/><path d="M8 7h.01"/><path d="M8 17h.01"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    coins: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    heart: '<path d="M20.8 5.6a5.4 5.4 0 0 0-7.7 0L12 6.7l-1.1-1.1a5.4 5.4 0 0 0-7.7 7.7L12 22l8.8-8.7a5.4 5.4 0 0 0 0-7.7"/>',
    game: '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M7 12h4"/><path d="M9 10v4"/><path d="M16 11h.01"/><path d="M18 13h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
    box: '<path d="m3 8 9-5 9 5-9 5z"/><path d="M3 8v8l9 5 9-5V8"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-4.5-5-7.5-7-13.5-2 6-7 9-7 13.5C5 19.3 8 22 12 22z"/>'
  };
  function ico(name, cls) {
    return '<svg class="ptd-ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || '') + '</svg>';
  }
  function n(v) { return Number(v) || 0; }
  function fmt(v) { return n(v).toLocaleString('en-US'); }
  /* one compacting helper for the whole site: assets/ui/pt-compact.js */
  function compact(v) {
    return window.ptCompactNumber(v);
  }
  function hhmmss(ms) {
    var d = new Date(ms || Date.now());
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function spark(vals, color) {
    var list = (vals || []).filter(function (v) { return isFinite(v); });
    if (list.length < 2) list = [0, 0];
    var w = 100, h = 30, max = Math.max.apply(null, list), min = Math.min.apply(null, list);
    var span = (max - min) || 1;
    var pts = list.map(function (v, i) {
      var x = (i / (list.length - 1)) * w;
      var y = h - 2 - ((v - min) / span) * (h - 6);
      return [x, y];
    });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' ');
    var area = line + ' L' + w + ' ' + h + ' L0 ' + h + ' Z';
    return '<svg class="ptd-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="area" d="' + area + '" fill="' + color + '"/>' +
      '<path class="line" d="' + line + '" stroke="' + color + '"/></svg>';
  }
  window.PTDeck = window.PTDeck || {};

  /* -------------------------------- data ---------------------------------- */
  /* One stalled node used to hold the whole deck: load() is a Promise.all, so a
     single read that never answers kept every KPI and table off screen for as
     long as the connection stayed bad (the deck's own latency figure is the
     whole batch, and it read 10,754 ms on a bad morning). Each read now gives up
     after LOAD_TIMEOUT_MS and the deck draws with whatever answered; the 60s
     refresh fills in the rest. */
  var LOAD_TIMEOUT_MS = 7000;
  function withTimeout(promise, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(null); } }, ms);
      promise.then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
                   function () { if (!done) { done = true; clearTimeout(t); resolve(null); } });
    });
  }
  function fbGet(path) {
    var c = S.cfg;
    if (!c || !c.fb) return Promise.resolve(null);
    return withTimeout(c.fb.get(c.fb.ref(c.fb.db, path)).then(function (s) { return s.val(); }).catch(function () { return null; }), LOAD_TIMEOUT_MS);
  }
  function fbSet(path, val) {
    var c = S.cfg;
    return c.fb.set(c.fb.ref(c.fb.db, path), val);
  }
  function fbRemove(path) {
    var c = S.cfg;
    return c.fb.remove(c.fb.ref(c.fb.db, path));
  }
  function fbPush(path, val) {
    var c = S.cfg;
    return c.fb.push(c.fb.ref(c.fb.db, path), val);
  }

  function load() {
    var t0 = performance.now();
    return Promise.all([
      fbGet('users_data'), fbGet('presence'), fbGet('world_boss/current'), fbGet('rooms'),
      fbGet('user_notifications'), fbGet('banned_users'), fbGet('warnings'),
      fbGet('verified_users'), fbGet('roles/users'), fbGet('admin_logs'), fbGet('site_events/plot_twist')
    ]).then(function (r) {
      S.ping = Math.round(performance.now() - t0);
      S.ok = r[0] != null;
      S.users = r[0] || {};
      S.presence = r[1] || {};
      S.boss = r[2] || null;
      S.rooms = r[3] || {};
      S.notifs = r[4] || {};
      S.banned = r[5] || {};
      S.warns = r[6] || {};
      S.verified = r[7] || {};
      S.roles = r[8] || {};
      S.logs = Object.keys(r[9] || {}).map(function (k) {
        var v = r[9][k] || {}; v.id = k; return v;
      }).sort(function (a, b) { return n(b.time) - n(a.time); });
      S.event = r[10] || null;
      return true;
    }).catch(function () { S.ok = false; return false; });
  }

  function totals() {
    var coins = 0, wallets = [], online = 0, last24 = 0, now = Date.now();
    Object.keys(S.users).forEach(function (u) {
      var d = S.users[u] || {};
      coins += n(d.coins);
      if (n(d.coins)) wallets.push(n(d.coins));
    });
    wallets.sort(function (a, b) { return b - a; });
    Object.keys(S.presence).forEach(function (u) {
      var p = S.presence[u] || {};
      if (p.status === 'online') online++;
      if (now - n(p.last_seen) < 864e5) last24++;
    });
    var rooms24 = 0, roomsOpen = 0, roomSizes = [];
    Object.keys(S.rooms).forEach(function (k) {
      var rm = S.rooms[k] || {};
      var age = now - n(rm.created_at);
      if (n(rm.created_at) && age < 864e5) rooms24++;
      if (n(rm.created_at) && age < 18e5) roomsOpen++;
      if (n(rm.created_at)) roomSizes.push((rm.player1_name ? 1 : 0) + (rm.player2_name ? 1 : 0));
    });
    var ages = Object.keys(S.presence).map(function (u) {
      var p = S.presence[u] || {};
      return Math.max(0, Math.round((now - n(p.last_seen)) / 36e5));
    }).sort(function (a, b) { return b - a; }).map(function (h) { return -h; });
    var walletsLog = wallets.slice(0, 14).map(function (v) { return Math.log10(v + 1); });
    return { coins: coins, wallets: wallets, walletsLog: walletsLog, ages: ages, online: online, last24: last24, rooms24: rooms24, roomsOpen: roomsOpen, roomSizes: roomSizes };
  }

  /* -------------------------------- strip --------------------------------- */
  function renderStrip(host) {
    if (!host) return;
    var roleTxt = (S.cfg && S.cfg.role) ? String(S.cfg.role) : '';
    var isOwner = /owner|مالك/i.test(roleTxt) || (S.cfg && S.cfg.page === 'owner');
    host.className = 'ptd ptd-strip';
    host.innerHTML =
      '<div class="ptd-restricted">' + ico('lock') +
        '<span>' + (isOwner ? 'وصول مقيد - المالك' : 'وصول مقيد - مشرف') + '</span>' +
        '<span class="ptd-en">' + (isOwner ? 'RESTRICTED ACCESS - OWNER' : 'RESTRICTED ACCESS - ADMIN') + '</span>' +
      '</div>' +
      '<div class="ptd-strip-item">' + ico('server') +
        '<span data-ar="الخادم" data-en="Server">الخادم</span><b>Firebase RTDB</b></div>' +
      '<div class="ptd-strip-item">' + ico('shield') +
        '<span data-ar="النسخة" data-en="Version">النسخة</span><b>' + VERSION + '</b></div>' +
      '<div class="ptd-strip-item">' + ico('clock') +
        '<span data-ar="زمن الاستجابة" data-en="Latency">زمن الاستجابة</span><b id="ptdPing">' +
        (S.ping == null ? '—' : S.ping) + ' ms</b></div>' +
      '<div class="ptd-strip-item"><i class="ptd-dot ' + (S.ok ? 'on' : 'off') + '"></i>' +
        '<span data-ar="النظام" data-en="System">النظام</span>' +
        '<b data-ar="' + (S.ok ? 'نشط ومحمي' : 'غير متصل') + '" data-en="' + (S.ok ? 'Online & secured' : 'Unreachable') + '">' +
        (S.ok ? t('sysOn') : t('sysOff')) + '</b></div>';
    applyLang(host);
  }

  /* ------------------------------- KPI cards ------------------------------ */
  function kpiCards() {
    var x = totals();
    var boss = S.boss || {};
    var hp = n(boss.currentHp), maxHp = n(boss.maxHp) || 100000;
    var pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    var biggest = Object.keys(S.users).sort(function (a, b) { return n((S.users[b] || {}).coins) - n((S.users[a] || {}).coins); })[0] || '—';

    return '' +
    '<article class="ptd-kpi" data-tone="gold">' +
      '<div class="ptd-kpi-top"><div><div class="ptd-kpi-title" data-ar="إجمالي الإيرادات والعملات" data-en="Total revenue & coins">إجمالي الإيرادات والعملات</div>' +
      '<div class="ptd-kpi-sub">Cinema Gold Circulation</div></div>' +
      '<div class="ptd-kpi-ico">' + ico('coins') + '</div></div>' +
      '<div class="ptd-kpi-value gold" title="' + fmt(x.coins) + '">' + compact(x.coins) +
        ' <span class="unit" data-ar="عملة" data-en="coins">عملة</span></div>' +
      '<div class="ptd-kpi-meta">' + ico('users') + '<span data-ar="' + fmt(x.wallets.length) + ' محفظة نشطة" data-en="' + fmt(x.wallets.length) + ' active wallets">' + fmt(x.wallets.length) + ' محفظة نشطة</span></div>' +
      spark(x.walletsLog, '#F5B31B') +
      '<div class="ptd-kpi-foot">' + ico('box') + '<span data-ar="أكبر محفظة: ' + esc(biggest) + '" data-en="Largest wallet: ' + esc(biggest) + '">أكبر محفظة: ' + esc(biggest) + '</span></div>' +
    '</article>' +

    '<article class="ptd-kpi" data-tone="red">' +
      '<div class="ptd-kpi-top"><div><div class="ptd-kpi-title" data-ar="بوس العالم: تحكم بار HP" data-en="World boss: HP control">بوس العالم: تحكم بار HP</div>' +
      '<div class="ptd-kpi-sub">World Boss HP Control</div></div>' +
      '<div class="ptd-kpi-ico">' + ico('heart') + '</div></div>' +
      '<div class="ptd-kpi-value red" style="font-size:18px;direction:ltr;justify-content:flex-start" dir="ltr">HP: ' + fmt(hp) + ' <span style="color:var(--ptd-mut)">/ ' + fmt(maxHp) + '</span> (' + pct.toFixed(1) + '%)</div>' +
      '<div class="ptd-bar"><i style="width:' + pct.toFixed(1) + '%"></i><b style="inset-inline-start:' + pct.toFixed(1) + '%"></b></div>' +
      '<div class="ptd-boss-ctrl" style="margin-top:auto">' +
        '<input id="ptdBossHp" value="' + fmt(hp) + '" inputmode="numeric" aria-label="HP">' +
        '<button data-boss="-5000">-5,000</button><button data-boss="5000">+5,000</button>' +
        '<button class="solid" id="ptdBossApply" data-ar="تعديل الصعوبة" data-en="Adjust">تعديل الصعوبة</button>' +
      '</div>' +
      '<div class="ptd-kpi-foot">' + ico('flame') + '<span data-ar="' + esc(boss.name || '—') + '" data-en="' + esc(boss.name || '—') + '">' + esc(boss.name || '—') + '</span></div>' +
    '</article>' +

    '<article class="ptd-kpi" data-tone="red">' +
      '<div class="ptd-kpi-top"><div><div class="ptd-kpi-title" data-ar="المسابقات النشطة" data-en="Active live games">المسابقات النشطة</div>' +
      '<div class="ptd-kpi-sub">Active Live Games</div></div>' +
      '<div class="ptd-kpi-ico">' + ico('game') + '</div></div>' +
      '<div class="ptd-kpi-value">' + fmt(x.rooms24) + ' <span class="unit" data-ar="مباراة" data-en="matches">مباراة</span></div>' +
      '<div class="ptd-kpi-meta"><span data-ar="في آخر ٢٤ ساعة" data-en="in the last 24h">في آخر ٢٤ ساعة</span></div>' +
      spark(x.roomSizes.slice(-16), '#FF2E54') +
      '<div class="ptd-kpi-foot">' + ico('bolt') + '<span data-ar="' + fmt(x.roomsOpen) + ' غرف مفتوحة الآن" data-en="' + fmt(x.roomsOpen) + ' rooms open now">' + fmt(x.roomsOpen) + ' غرف مفتوحة الآن</span></div>' +
    '</article>' +

    '<article class="ptd-kpi" data-tone="violet">' +
      '<div class="ptd-kpi-top"><div><div class="ptd-kpi-title" data-ar="اللاعبون المتصلون حالياً" data-en="Live online players">اللاعبون المتصلون حالياً</div>' +
      '<div class="ptd-kpi-sub">Live Online Players</div></div>' +
      '<div class="ptd-kpi-ico">' + ico('users') + '</div></div>' +
      '<div class="ptd-kpi-value violet">' + fmt(x.online) + ' <span class="unit" data-ar="لاعب نشط" data-en="active">لاعب نشط</span></div>' +
      '<div class="ptd-kpi-meta"><i class="ptd-dot ' + (x.online ? 'on' : 'off') + '"></i><span data-ar="متصلون الآن" data-en="online now">متصلون الآن</span></div>' +
      spark(x.ages.length > 1 ? x.ages : [0, 0], '#A78BFA') +
      '<div class="ptd-kpi-foot">' + ico('clock') + '<span data-ar="+' + fmt(x.last24) + ' لاعب في آخر ٢٤ ساعة" data-en="+' + fmt(x.last24) + ' players in 24h">+' + fmt(x.last24) + ' لاعب في آخر ٢٤ ساعة</span></div>' +
    '</article>';
  }

  /* -------------------------------- table --------------------------------- */
  function userRows() {
    var q = S.search.toLowerCase();
    var list = Object.keys(S.users).map(function (u) {
      var d = S.users[u] || {};
      var p = S.presence[u] || {};
      var banned = !!S.banned[u];
      var warn = S.warns[u];
      var notifs = Object.keys(S.notifs[u] || {}).length;
      var status = banned ? 'banned' : (warn ? 'suspect' : 'active');
      var viol = banned ? ((S.banned[u] || {}).reason || t('banned')) : (warn ? ((warn || {}).text || t('warned')) : t('noViolation'));
      return {
        u: u, xp: n(d.xp), coins: n(d.coins), role: S.roles[u] || 'Player',
        banned: banned, warn: !!warn, notifs: notifs, status: status, viol: viol,
        online: p.status === 'online', last: n(p.last_seen)
      };
    });
    if (q) list = list.filter(function (r) {
      return r.u.toLowerCase().indexOf(q) >= 0 || String(r.role).toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return b.xp - a.xp;
    });
    return list;
  }

  function pill(status) {
    var map = {
      active: ['green', 'active'], banned: ['red', 'banned'], suspect: ['amber', 'suspect']
    };
    var m = map[status] || map.active;
    return '<span class="ptd-pill ' + m[0] + '"><i></i>' + t(m[1]) + '</span>';
  }

  function rowHTML(r) {
    var acts = '';
    if (r.banned) {
      acts = '<button class="ptd-mini green" data-act="unban" data-u="' + esc(r.u) + '">' + t('unban') + '</button>' +
             '<button class="ptd-mini" data-act="audit" data-u="' + esc(r.u) + '">' + t('audit') + '</button>';
    } else if (r.warn) {
      acts = '<button class="ptd-mini" data-act="clearwarn" data-u="' + esc(r.u) + '">' + t('clearWarn') + '</button>' +
             '<button class="ptd-mini" data-act="message" data-u="' + esc(r.u) + '">' + t('message') + '</button>';
    } else {
      acts = '<button class="ptd-mini amber" data-act="warn" data-u="' + esc(r.u) + '">' + t('warn') + '</button>' +
             '<button class="ptd-mini red" data-act="ban" data-u="' + esc(r.u) + '">' + t('ban') + '</button>';
    }
    return '<tr>' +
      '<td><div class="ptd-actions">' + acts + '</div></td>' +
      '<td><div class="ptd-pname">@' + esc(r.u) + '</div><div class="ptd-pmeta">' + esc(r.role) + ' • ' + fmt(r.xp) + ' XP</div></td>' +
      '<td>' + pill(r.status) + '</td>' +
      '<td class="ptd-viol">' + esc(r.viol) + '</td>' +
      '<td class="ptd-notif">' + fmt(r.notifs) + '</td>' +
      '</tr>';
  }

  function renderRows(host) {
    if (!host) return;
    var list = userRows();
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (S.page > pages) S.page = pages;
    var slice = list.slice((S.page - 1) * PAGE_SIZE, S.page * PAGE_SIZE);
    host.innerHTML = slice.length ? slice.map(rowHTML).join('')
      : '<tr><td colspan="5" class="ptd-empty">' + t('empty') + '</td></tr>';
    var pager = document.getElementById('ptdPager');
    if (pager) {
      var out = '<button data-page="' + (S.page - 1) + '"' + (S.page <= 1 ? ' disabled' : '') + ' aria-label="prev">‹</button>';
      for (var i = 1; i <= pages; i++) {
        if (pages > 5 && i > 3 && i < pages) { if (i === 4) out += '<button disabled>…</button>'; continue; }
        out += '<button data-page="' + i + '" class="' + (i === S.page ? 'on' : '') + '">' + i + '</button>';
      }
      out += '<button data-page="' + (S.page + 1) + '"' + (S.page >= pages ? ' disabled' : '') + ' aria-label="next">›</button>';
      pager.innerHTML = out;
    }
    var count = document.getElementById('ptdCount');
    if (count) count.textContent = fmt(list.length) + ' / ' + fmt(Object.keys(S.users).length);
  }

  function csv() {
    var rows = [['username', 'role', 'xp', 'coins', 'status', 'violation', 'notifications', 'last_seen']];
    userRows().forEach(function (r) {
      rows.push([r.u, r.role, r.xp, r.coins, r.status, r.viol, r.notifs, r.last ? new Date(r.last).toISOString() : '']);
    });
    var text = rows.map(function (line) {
      return line.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plot-twist-users-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* ------------------------------ actions --------------------------------- */
  function cfg() { return S.cfg || {}; }
  function toast(m, type) { try { cfg().toast && cfg().toast(m, type || 'success'); } catch (e) {} }
  function logIt(action, target, details) { try { cfg().log && cfg().log(action, target, details); } catch (e) {} }

  var ACT = {
    ban: function (u) {
      var reason = prompt(t('reasonBan') + u + ':', '');
      if (reason === null) return;
      reason = reason.trim() || t('banned');
      return fbSet('banned_users/' + u, { reason: reason, by: cfg().user || 'admin', time: Date.now() })
        .then(function () { logIt('ban', u, reason); toast(t('okBan')); return reload(); });
    },
    unban: function (u) {
      if (!confirm(t('confirmUnban') + u + '?')) return;
      return fbRemove('banned_users/' + u).then(function () { logIt('unban', u); toast(t('okUnban')); return reload(); });
    },
    warn: function (u) {
      var reason = prompt(t('reasonWarn') + u + ':', '');
      if (reason === null) return;
      reason = reason.trim() || t('warned');
      return fbSet('warnings/' + u, { text: reason, by: cfg().user || 'admin', time: Date.now() })
        .then(function () { logIt('warn', u, reason); toast(t('okWarn')); return reload(); });
    },
    clearwarn: function (u) {
      return fbRemove('warnings/' + u).then(function () { logIt('clear_warn', u); toast(t('okClear')); return reload(); });
    },
    message: function (u) {
      var text = prompt(t('msgTo') + u + ':');
      if (!text) return;
      return fbPush('messages/' + u, { from: 'Admin', text: text, time: Date.now() })
        .then(function () { logIt('send_message', u, String(text).slice(0, 40)); toast(t('okMsg')); });
    },
    audit: function (u) {
      var rows = S.logs.filter(function (l) {
        return String(l.target || '').indexOf(u) >= 0 || String(l.admin || '') === u;
      }).slice(0, 20);
      var html = rows.length ? '<table class="ptd-table"><thead><tr><th>' + t('console') + '</th><th>Action</th><th>Target</th></tr></thead><tbody>' +
        rows.map(function (l) {
          return '<tr><td style="direction:ltr;text-align:start">' + hhmmss(l.time) + '</td><td>' + esc(l.action) + '</td><td style="direction:ltr;text-align:start">' + esc(l.target || '') + '</td></tr>';
        }).join('') + '</tbody></table>' : '<div class="ptd-empty">' + t('noLogs') + '</div>';
      try { cfg().openModal && cfg().openModal(t('auditTitle') + ': ' + u, html); } catch (e) {}
    }
  };

  /* ---------------------------- interventions ----------------------------- */
  function eventOn() { return !!(S.event && S.event.active); }

  function renderEventState() {
    var btn = document.getElementById('ptdEventBtn');
    var tog = document.getElementById('ptdEventToggle');
    var state = document.getElementById('ptdEventState');
    var on = eventOn();
    if (tog) tog.setAttribute('aria-checked', on ? 'true' : 'false');
    if (btn) {
      btn.classList.toggle('on', on);
      btn.setAttribute('data-ar', on ? t('deactivate') : t('activate'));
      btn.setAttribute('data-en', on ? t('deactivate') : t('activate'));
      btn.textContent = on ? t('deactivate') : t('activate');
    }
    if (state) state.textContent = on ? t('eventOn') : t('eventOff');
  }

  function toggleEvent() {
    var on = !eventOn();
    S.event = { active: on, multiplier: on ? 3 : 1, by: cfg().user || 'admin', time: Date.now() };
    return fbSet('site_events/plot_twist', S.event).then(function () {
      logIt(on ? 'event_on' : 'event_off', 'plot_twist', 'x' + S.event.multiplier);
      renderEventState(); toast(t('eventSet'));
    }).catch(function (e) { toast(String(e.message || e), 'error'); });
  }

  /* ------------------------------- console -------------------------------- */
  function consoleLine(l) {
    var lvl = 'info';
    var a = String(l.action || '');
    if (/ban|kick|delete|clear|dev_edit|lock/i.test(a)) lvl = 'warn';
    if (/event_on|create|set|update|add/i.test(a)) lvl = 'ok';
    var msg = (l.admin ? l.admin + ' ' : '') + a + (l.target ? ' → ' + l.target : '') + (l.details ? ' · ' + String(l.details).slice(0, 48) : '');
    return '<span class="ts">[' + hhmmss(l.time) + ']</span> ' +
      '<span class="lvl ' + lvl + '">' + (lvl === 'warn' ? 'WARNING' : lvl === 'ok' ? 'OK' : 'INFO') + ':</span> ' +
      '<span>' + esc(msg) + '</span>';
  }

  function renderConsole(host) {
    if (!host) return;
    host.className = 'ptd ptd-console';
    var lines = S.logs.slice(0, 3).map(consoleLine);
    if (!lines.length) lines = ['<span class="ts">[' + hhmmss() + ']</span> <span class="lvl ok">OK:</span> <span>control deck ready</span>'];
    host.innerHTML = '<span class="ptd-con-live"><i></i><span data-ar="مباشر" data-en="live">مباشر</span></span>' +
      '<div class="ptd-con-lines">' + lines.join('<span class="sep">//</span>') + '</div>';
    applyLang(host);
    if (!host.__ptdBound) {
      host.__ptdBound = true;
      host.addEventListener('click', function () {
        var html = S.logs.slice(0, 40).map(function (l) {
          return '<div style="font-family:ui-monospace,monospace;font-size:12px;padding:5px 0;border-bottom:1px solid var(--border)">' + consoleLine(l) + '</div>';
        }).join('') || '<div class="ptd-empty">' + t('noLogs') + '</div>';
        try { cfg().openModal && cfg().openModal(t('logTitle'), html); } catch (e) {}
      });
    }
  }

  /* --------------------------------- deck --------------------------------- */
  function deckHTML() {
    return '<div class="ptd">' +
      '<div class="ptd-kpis">' + kpiCards() + '</div>' +
      '<div class="ptd-grid">' +
        '<section class="ptd-card">' +
          '<header class="ptd-card-head"><h3><span data-ar="إدارة المستخدمين والرقابة" data-en="User management & ban list">إدارة المستخدمين والرقابة</span>' +
            '<span class="ptd-en">USER MANAGEMENT &amp; BAN LIST</span></h3>' +
            '<span class="ptd-pill" style="color:var(--ptd-mut);background:rgba(255,255,255,.04);border-color:var(--ptd-line)" id="ptdCount">—</span>' +
          '</header>' +
          '<div class="ptd-search">' + ico('search') +
            '<input id="ptdSearch" type="search" data-ar="ابحث عن لاعب أو رتبة…" data-en="Search a player or role…" placeholder="ابحث عن لاعب أو رتبة…"></div>' +
          '<div class="ptd-table-wrap"><table class="ptd-table">' +
            '<thead><tr>' +
              '<th data-ar="التحكم" data-en="Controls">التحكم</th>' +
              '<th data-ar="اللاعب" data-en="Player">اللاعب</th>' +
              '<th data-ar="حالة" data-en="Status">حالة</th>' +
              '<th data-ar="نوع المخالفة" data-en="Violation">نوع المخالفة</th>' +
              '<th data-ar="إعلامات" data-en="Alerts">إعلامات</th>' +
            '</tr></thead><tbody id="ptdRows"></tbody></table></div>' +
          '<footer class="ptd-table-foot">' +
            '<div class="ptd-pager" id="ptdPager"></div>' +
            '<div class="ptd-foot-tools">' +
              '<button class="ptd-mini" id="ptdRefresh">' + ico('refresh') + '<span data-ar="تحديث فوري" data-en="Live refresh">تحديث فوري</span></button>' +
              '<button class="ptd-mini" id="ptdCsv">' + ico('download') + '<span data-ar="تصدير الجدول CSV" data-en="Export CSV">تصدير الجدول CSV</span></button>' +
            '</div>' +
          '</footer>' +
        '</section>' +
        '<section class="ptd-card">' +
          '<header class="ptd-card-head"><h3><span data-ar="التحكم في فعاليات الخادم" data-en="Global server interventions">التحكم في فعاليات الخادم</span>' +
            '<span class="ptd-en">GLOBAL SERVER INTERVENTIONS</span></h3></header>' +
          '<div class="ptd-card-body ptd-iv">' +
            '<div class="ptd-iv-card event">' +
              '<div>' +
                '<div class="ptd-iv-title">' + ico('flame') + ' <span data-ar="إطلاق حدث مفاجئ:" data-en="Trigger a surprise event:">إطلاق حدث مفاجئ:</span> ' +
                  '<span class="en">BOSS RUSH EVENT</span></div>' +
                '<div class="ptd-iv-desc" data-ar="عند التفعيل: يتفعّل حدث بوس راش لكل اللاعبين، ومضاعفة جوائز الكويزات ×3 لحد ما تقفله." data-en="When active: the Boss Rush event turns on for every player and quiz rewards are doubled x3 until you switch it off.">عند التفعيل: يتفعّل حدث بوس راش لكل اللاعبين، ومضاعفة جوائز الكويزات ×3 لحد ما تقفله.</div>' +
                '<button class="ptd-btn event" id="ptdEventBtn" style="margin-top:10px" data-ar="ACTIVATE EVENT • تفعيل الحدث الشامل" data-en="ACTIVATE EVENT">ACTIVATE EVENT • تفعيل الحدث الشامل</button>' +
                '<div class="ptd-kpi-meta" id="ptdEventState" style="margin-top:7px"></div>' +
              '</div>' +
              '<button class="ptd-toggle" id="ptdEventToggle" role="switch" aria-checked="false" aria-label="BOSS RUSH EVENT"><span class="knob"></span></button>' +
            '</div>' +
            '<div class="ptd-iv-card">' +
              '<div class="ptd-iv-title"><span data-ar="إطلاق استبيان تفاعلي فوري" data-en="Inject a live poll">إطلاق استبيان تفاعلي فوري</span> <span class="en">LIVE POLL INJECTOR</span></div>' +
              '<div class="ptd-iv-desc" data-ar="يوصل سؤال لكل اللاعبين على الصفحة الرئيسية — الخيارين أيوه / لأ." data-en="Pushes one question to every player on the homepage — options are Yes / No.">يوصل سؤال لكل اللاعبين على الصفحة الرئيسية — الخيارين أيوه / لأ.</div>' +
              '<div class="ptd-iv-row">' +
                '<input id="ptdPollQ" data-ar="من القاتل في فيلم؟" data-en="Who is the killer in the movie?" placeholder="من القاتل في فيلم؟">' +
                '<button class="ptd-btn violet" id="ptdPollSend">' + ico('send') + '<span data-ar="إرسال لجميع الفرق" data-en="Send to all teams">إرسال لجميع الفرق</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="ptd-iv-card">' +
              '<div class="ptd-iv-title"><span data-ar="توزيع أكواد برومو" data-en="Promo code dispatcher">توزيع أكواد برومو</span> <span class="en">PROMO CODE DISPATCHER</span></div>' +
              '<div class="ptd-iv-desc" data-ar="ينشئ كود برومو بكويونز يتصرف من صفحة الأكواد — من غير ما يلمس أي كود موجود." data-en="Creates a coin promo code redeemable from the codes page — existing codes stay untouched.">ينشئ كود برومو بكويونز يتصرف من صفحة الأكواد — من غير ما يلمس أي كود موجود.</div>' +
              '<div class="ptd-iv-row">' +
                '<input id="ptdPromoCode" placeholder="PLOT_TWIST_2027" style="direction:ltr;text-align:start">' +
                '<span class="ptd-chip">' + ico('coins') + '<input id="ptdPromoCoins" value="500" inputmode="numeric" aria-label="coins"></span>' +
                '<button class="ptd-btn gold" id="ptdPromoSend">' + ico('box') + '<span data-ar="إرسال جماعي" data-en="Bulk send">إرسال جماعي</span></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div></div>';
  }

  function wireDeck(host) {
    var rows = host.querySelector('#ptdRows');
    var search = host.querySelector('#ptdSearch');
    if (search) search.addEventListener('input', function () { S.search = this.value.trim(); S.page = 1; renderRows(rows); });

    host.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (act) {
        var fn = ACT[act.getAttribute('data-act')];
        if (fn) fn(act.getAttribute('data-u'));
        return;
      }
      var pg = e.target.closest('[data-page]');
      if (pg && !pg.disabled) { S.page = Number(pg.getAttribute('data-page')) || 1; renderRows(rows); }
    });

    var refresh = host.querySelector('#ptdRefresh');
    if (refresh) refresh.addEventListener('click', function () { toast(t('refresh')); reload(); });
    var csvBtn = host.querySelector('#ptdCsv');
    if (csvBtn) csvBtn.addEventListener('click', csv);

    var bossApply = host.querySelector('#ptdBossApply');
    var bossInput = host.querySelector('#ptdBossHp');
    function setBoss(v) {
      var maxHp = n((S.boss || {}).maxHp) || 100000;
      var val = Math.max(0, Math.min(maxHp, Math.round(v)));
      if (!isFinite(val)) return toast(t('hpBad'), 'error');
      S.boss = Object.assign({}, S.boss || {}, { currentHp: val });
      return fbSet('world_boss/current/currentHp', val).then(function () {
        logIt('boss_hp', 'world_boss', String(val));
        toast(t('hpSet'));
        rerender();
      }).catch(function (e) { toast(String(e.message || e), 'error'); });
    }
    if (bossApply) bossApply.addEventListener('click', function () {
      setBoss(Number(String(bossInput.value).replace(/[^\d.-]/g, '')));
    });
    host.querySelectorAll('[data-boss]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cur = n((S.boss || {}).currentHp);
        setBoss(cur + Number(b.getAttribute('data-boss')));
      });
    });

    var tog = host.querySelector('#ptdEventToggle');
    var evBtn = host.querySelector('#ptdEventBtn');
    if (tog) tog.addEventListener('click', toggleEvent);
    if (evBtn) evBtn.addEventListener('click', toggleEvent);

    var pollSend = host.querySelector('#ptdPollSend');
    if (pollSend) pollSend.addEventListener('click', function () {
      var q = (host.querySelector('#ptdPollQ').value || '').trim();
      if (!q) return toast(t('pollNeed'), 'error');
      fbSet('site_events/active_poll', {
        question: q, option1: 'أيوه', option2: 'لأ', votes1: 0, votes2: 0,
        created: Date.now(), by: cfg().user || 'admin'
      }).then(function () {
        logIt('poll_inject', 'active_poll', q.slice(0, 40));
        toast(t('pollOk'));
        host.querySelector('#ptdPollQ').value = '';
      }).catch(function (e) { toast(String(e.message || e), 'error'); });
    });

    var promoSend = host.querySelector('#ptdPromoSend');
    if (promoSend) promoSend.addEventListener('click', function () {
      var code = (host.querySelector('#ptdPromoCode').value || '').trim().toUpperCase().replace(/\s+/g, '_');
      var coins = Math.round(Number(String(host.querySelector('#ptdPromoCoins').value).replace(/[^\d]/g, '')) || 0);
      if (!code || !coins) return toast(t('promoNeed'), 'error');
      fbSet('promo_codes/' + code, {
        active: true, rewardType: 'coins', reward: coins, maxUses: 1000, usedCount: 0,
        created: Date.now(), by: cfg().user || 'admin'
      }).then(function () {
        logIt('promo_create', code, String(coins));
        toast(t('promoOk') + ': ' + code);
        host.querySelector('#ptdPromoCode').value = '';
      }).catch(function (e) { toast(String(e.message || e), 'error'); });
    });
  }

  function renderDeck(host) {
    if (!host) return;
    host.innerHTML = deckHTML();
    applyLang(host);
    renderRows(host.querySelector('#ptdRows'));
    renderEventState();
    wireDeck(host);
  }

  function rerender() {
    var strip = document.getElementById('ptdStrip');
    var deck = document.getElementById('ptdDeck');
    var cons = document.getElementById('ptdConsole');
    bindLang(document);
    renderStrip(strip);
    if (deck) renderDeck(deck);
    renderConsole(cons);
  }

  function reload() {
    return load().then(function () { rerender(); return true; });
  }

  function init(opts) {
    S.cfg = opts || {};
    /* follow a language change made anywhere else on the site */
    document.addEventListener('pt-lang-change', function () {
      applyLang(document);
      if (window.PTDeck && window.PTDeck.rerender) window.PTDeck.rerender();
    });
    bindLang(document);
    applyLang(document);
    return load().then(function () {
      rerender();
      if (S.timer) clearInterval(S.timer);
      S.timer = setInterval(function () {
        if (document.hidden) return;
        load().then(rerender);
      }, 60000);
      return true;
    });
  }

  window.PTDeck = {
    VERSION: VERSION, init: init, refresh: reload, rerender: rerender,
    applyLang: applyLang, lang: lang, t: t, csv: csv, state: S
  };
})();
