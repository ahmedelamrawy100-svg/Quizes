/* ==========================================================================
   Christmas World · Control Center
   --------------------------------------------------------------------------
   The admin face of the season: switch the whole world on and off, set the
   season dates, flip each system, edit the event and region schedule, and
   preview any date without changing the real one.

   Loaded by admin.html only. It reads the config the site reads
   (assets/christmas/config.js) plus whatever this browser saved, and it talks
   to nothing else: no database read, no database write, no log write. Nothing
   here runs on a player page.

   Two rules worth knowing before editing:
     · Save stores the edit in this browser, for preview. It does not publish.
       What changes the season for players is editing assets/christmas/config.js
       and deploying it, and the panel says exactly that next to the button.
     · Preview writes a draft into this browser's localStorage and opens the
       site with ?xm=preview, so a preview can never leak to players. The draft
       can flip a flag or move a date; it cannot name a script.
   ========================================================================== */
(function () {
  'use strict';

  var FILE = window.CHRISTMAS_CONFIG;
  if (!FILE || !FILE.systems) { return; }

  var REMOTE_KEY = 'pt_xm_remote_v1';
  var DRAFT_KEY = 'pt_xm_draft_v1';

  /* OFF until the database is safe to write to. The RTDB root is world-writable
     right now, so anything saved here could be rewritten by any player from a
     console — flags, season dates, unlock dates, prices. While this is false
     Save stores the config in this browser only and the panel says so; the way
     to change the live season today is to edit assets/christmas/config.js and
     deploy it. Flip it back only when the rules are fixed or the trusted
     writer exists. */
  var PUBLISH_ENABLED = false;
  var GROUPS = [
    { id: 'foundation', ar: 'الأساس', en: 'Foundation' },
    { id: 'gameplay', ar: 'اللعب', en: 'Gameplay' },
    { id: 'progression', ar: 'التقدم', en: 'Progression' },
    { id: 'social', ar: 'الاجتماعي', en: 'Social' },
    { id: 'immersion', ar: 'الانغماس', en: 'Immersion' },
    { id: 'liveops', ar: 'التشغيل الحيّ', en: 'Live operations' }
  ];

  /* the site root, from this file's own URL, so a URL built here works no
     matter where the page sits */
  var SELF_SRC = (document.currentScript && document.currentScript.src) || '';
  if (!SELF_SRC) {
    var tag = document.querySelector('script[src*="christmas/control.js"]');
    SELF_SRC = tag ? tag.src : '';
  }
  function siteRoot() {
    if (!SELF_SRC) { return ''; }
    try {
      var u = new URL(SELF_SRC);
      var i = u.pathname.indexOf('/assets/christmas/');
      if (i > -1) { return u.origin + u.pathname.slice(0, i + 1); }
      return new URL('../../', SELF_SRC).href;
    } catch (e) { return ''; }
  }
  var ROOT = siteRoot();
  function abs(path) {
    try { return new URL(String(path).replace(/^\.?\//, ''), ROOT || location.href).href; }
    catch (e) { return path; }
  }

  var cfg = null;
  var source = 'file';
  var built = false;
  var el = null;

  /* ------------------------------- utilities ------------------------------- */
  function lang() { return (document.documentElement.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* plain text in the current language, for places that take a string */
  function t(ar, en) { return lang() === 'en' ? en : ar; }

  function L(ar, en) {
    return '<span data-ar="' + esc(ar) + '" data-en="' + esc(en) + '">' + esc(lang() === 'en' ? en : ar) + '</span>';
  }
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function merge(base, over) {
    var out = clone(base || {});
    if (!isObj(over)) { return out; }
    Object.keys(over).forEach(function (k) {
      var v = over[k];
      if (v === undefined || v === null) { return; }
      if (isObj(v) && isObj(out[k])) { out[k] = merge(out[k], v); }
      else { out[k] = clone(v); }
    });
    return out;
  }
  function ms(v) { var n = typeof v === 'number' ? v : Date.parse(v); return isFinite(n) ? n : NaN; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toInput(v) {
    var n = ms(v);
    if (!isFinite(n)) { return ''; }
    var d = new Date(n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fromInput(v) {
    if (!v) { return ''; }
    var d = new Date(v);
    return isFinite(d.getTime()) ? d.toISOString() : '';
  }

  /* the same rule the engine uses, so the panel never lies about the state */
  function compute(c) {
    var now = Date.now();
    var start = ms(c.season && c.season.start), end = ms(c.season && c.season.end);
    var inside = isFinite(start) && isFinite(end) && now >= start && now <= end;
    var active = !!c.enabled && (c.force === 'on' || (c.force === 'auto' && inside));
    var phase = (!c.enabled || c.force === 'off') ? 'off'
      : inside ? 'live' : (isFinite(start) && now < start ? 'pre' : 'post');
    return { active: active, phase: phase, start: start, end: end, now: now };
  }

  function dayText(n) {
    var d = new Date(n);
    if (!isFinite(n)) { return '—'; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ------------------------------- the markup ------------------------------ */
  function skeleton() {
    el.innerHTML = ''
      + '<div class="xmc-head">'
      +   '<div>'
      +     '<div class="xmc-title">' + L('عالم الكريسماس', 'Christmas World') + '<small>BOSS RUSH · SEASON MODULE</small></div>'
      +     '<p class="xmc-status" id="xmcStatus">…</p>'
      +   '</div>'
      +   '<label class="xmc-master">'
      +     '<span class="xmc-switch"><input type="checkbox" id="xmcEnabled"><span></span></span>'
      +     L('الموسم شغال', 'Season on')
      +   '</label>'
      + '</div>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('المواعيد', 'Dates') + '</h3>'
      +   '<div class="xmc-grid">'
      +     '<label class="xmc-field">' + L('بداية الموسم', 'Season start') + '<input type="datetime-local" id="xmcStart"></label>'
      +     '<label class="xmc-field">' + L('نهاية الموسم', 'Season end') + '<input type="datetime-local" id="xmcEnd"></label>'
      +     '<label class="xmc-field">' + L('طريقة التشغيل', 'Activation')
      +       '<select id="xmcForce">'
      +         '<option value="auto">' + L('تلقائي بالتاريخ', 'Automatic by date') + '</option>'
      +         '<option value="on">' + L('تشغيل دائم', 'Force on') + '</option>'
      +         '<option value="off">' + L('إيقاف', 'Force off') + '</option>'
      +       '</select></label>'
      +   '</div>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('الأنظمة', 'Systems') + '<span id="xmcSysCount"></span></h3>'
      +   '<div id="xmcSystems"></div>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('الأحداث', 'Events') + '<span>' + L('المواعيد بتتحسب من الموسم', 'dates follow the season') + '</span></h3>'
      +   '<p class="xmc-note">'
      +     L('مفيش تاريخ مكتوب هنا: كل حدث بيتحسب من بداية الموسم ونهايته. لو حطيت تاريخ، بيثبت ومش بيتحرك مع الموسم.',
      +       'No dates are written here: every event is derived from the season window. A date typed here pins that event and it stops following the season.')
      +   '</p>'
      +   '<div id="xmcEvents"></div>'
      +   '<div style="margin-block-start:12px"><button class="xmc-btn" id="xmcAddEvent">+ ' + L('حدث جديد', 'New event') + '</button></div>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('الأبواب والأسعار', 'Advent doors & prices') + '<span>' + L('من موديول الاقتصاد', 'from the economy module') + '</span></h3>'
      +   '<div id="xmcAdvent"></div>'
      +   '<div id="xmcPrices"></div>'
      +   '<p class="xmc-note" id="xmcEconomyNote"></p>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('المناطق', 'Regions') + '</h3>'
      +   '<div id="xmcRegions"></div>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<h3>' + L('معاينة', 'Preview') + '<span>' + L('بدون ما تغير التاريخ الحقيقي', 'without changing the real dates') + '</span></h3>'
      +   '<div class="xmc-preview-bar">'
      +     '<label class="xmc-field">' + L('اعرض الموسم كأنه', 'Preview as if it is')
      +       '<input type="datetime-local" id="xmcPreviewAt"></label>'
      +     '<label class="xmc-field">' + L('الشاشة', 'Screen')
      +       '<select id="xmcPreviewDevice">'
      +         '<option value="1280">' + L('كمبيوتر', 'Desktop') + '</option>'
      +         '<option value="390">' + L('موبايل', 'Mobile') + '</option>'
      +       '</select></label>'
      +     '<button class="xmc-btn primary" id="xmcPreviewBtn">' + L('معاينة', 'Preview') + '</button>'
      +     '<button class="xmc-btn" id="xmcPreviewOff">' + L('شوفه من غير الموسم', 'Preview without the season') + '</button>'
      +   '</div>'
      +   '<div class="xmc-preview-sys" id="xmcPreviewSys"></div>'
      +   '<div class="xmc-frame" id="xmcFrameWrap"><iframe id="xmcFrame" title="Christmas World preview"></iframe></div>'
      + '</section>'

      + '<section class="xmc-card">'
      +   '<div class="xmc-foot">'
      +     '<button class="xmc-btn primary" id="xmcSave">' + L('حفظ في المتصفح', 'Save in browser') + '</button>'
      +     '<button class="xmc-btn" id="xmcReset">' + L('رجوع لملف الإعدادات', 'Reset to config file') + '</button>'
      +     '<button class="xmc-btn" id="xmcCopy">' + L('نسخ JSON', 'Copy JSON') + '</button>'
      +     '<span class="xmc-note" id="xmcNote"></span>'
      +   '</div>'
      +   '<p class="xmc-note" style="margin-block-start:10px">'
      +     L('كل اللي هنا بيتخزن في المتصفح ده للمعاينة. اللي بيغيّر الموسم عند اللاعبين هو تعديل assets/christmas/config.js ورفعه.',
      +       'Everything here is stored in this browser for preview. What changes the season for players is editing assets/christmas/config.js and deploying it.')
      +   + '</p>'
      + '</section>';
  }

  /* --------------------------------- paint --------------------------------- */
  function paintStatus() {
    var st = compute(cfg);
    var label, cls;
    if (!cfg.enabled) { label = L('الموديول مقفول — الموقع زي ما هو', 'Module off — site untouched'); cls = 'off'; }
    else if (st.phase === 'off') { label = L('متوقف بالإعداد', 'Switched off by hand'); cls = 'off'; }
    else if (st.phase === 'live') { label = L('الموسم شغال دلوقتي', 'Season is live now'); cls = 'live'; }
    else if (st.phase === 'pre') { label = L('الموسم لسه ما بدأش', 'Season has not started yet'); cls = 'wait'; }
    else { label = L('الموسم خلص', 'Season is over'); cls = 'wait'; }

    var src = source === 'browser'
      ? L('المحفوظ في المتصفح ده', 'saved in this browser')
      : L('ملف الإعدادات', 'config file');
    var nextTxt = '';
    var next = [st.start, st.end].filter(function (t) { return isFinite(t) && t > st.now; });
    if (next.length) {
      nextTxt = ' · ' + L('الحد الجاي', 'next boundary') + ': <b>' + dayText(Math.min.apply(null, next)) + '</b>';
    }
    document.getElementById('xmcStatus').innerHTML =
      '<span class="xmc-pill ' + cls + '">' + label + '</span> · ' +
      L('المصدر', 'source') + ': <b>' + src + '</b>' + nextTxt;
  }

  function paintDates() {
    document.getElementById('xmcEnabled').checked = !!cfg.enabled;
    document.getElementById('xmcForce').value = cfg.force || 'auto';
    document.getElementById('xmcStart').value = toInput(cfg.season && cfg.season.start);
    document.getElementById('xmcEnd').value = toInput(cfg.season && cfg.season.end);
  }

  function paintSystems() {
    var st = compute(cfg);
    var ids = Object.keys(cfg.systems).sort(function (a, b) {
      return (cfg.systems[a].order || 99) - (cfg.systems[b].order || 99);
    });
    var live = 0;
    var html = '';
    /* Any group id that is not in GROUPS still renders, under its own name, so
       a system filed under a group the panel has never heard of can never
       disappear from the list. */
    var known = GROUPS.map(function (g) { return g.id; });
    var extra = [];
    ids.forEach(function (id) {
      var gid = cfg.systems[id].group || 'foundation';
      if (known.indexOf(gid) === -1 && extra.indexOf(gid) === -1) { extra.push(gid); }
    });
    var groups = GROUPS.concat(extra.map(function (gid) { return { id: gid, ar: gid, en: gid }; }));

    groups.forEach(function (g) {
      var rows = ids.filter(function (id) { return (cfg.systems[id].group || 'foundation') === g.id; });
      if (!rows.length) { return; }
      html += '<div class="xmc-group"><div class="xmc-group-title">' + L(g.ar, g.en) + '</div>';
      rows.forEach(function (id) {
        var s = cfg.systems[id];
        var on = !!s.enabled;
        var isLive = s.status === 'live';
        if (isLive && on && st.active) { live++; }
        html += '<div class="xmc-sys' + (on ? '' : ' is-off') + '">'
          + '<label class="xmc-switch"><input type="checkbox" data-sys="' + esc(id) + '"' + (on ? ' checked' : '') + '><span></span></label>'
          + '<div class="xmc-sys-txt">'
          +   '<div class="xmc-sys-name">' + L(s.ar || id, s.en || id) + '</div>'
          +   '<div class="xmc-sys-note">' + L(s.note || '', s.noteEn || s.note || '') + '</div>'
          + '</div>'
          + '<span class="xmc-tag' + (isLive ? ' live' : '') + '">'
          +   (isLive ? L('جاهز', 'live') : L('قيد البناء', 'not built yet')) + '</span>'
          + '</div>';
      });
      html += '</div>';
    });
    document.getElementById('xmcSystems').innerHTML = html;
    document.getElementById('xmcSysCount').textContent = lang() === 'en'
      ? live + ' systems running now'
      : live + ' نظام شغال دلوقتي';
  }

  function paintEvents() {
    var list = cfg.events || [];
    var html = '';
    list.forEach(function (ev, i) {
      html += '<div class="xmc-row" data-ev="' + i + '">'
        + '<label class="xmc-field">' + L('الاسم (عربي)', 'Name (Arabic)')
        +   '<input data-k="ar" value="' + esc(ev.ar || '') + '"></label>'
        + '<label class="xmc-field">' + L('الاسم (إنجليزي)', 'Name (English)')
        +   '<input data-k="en" value="' + esc(ev.en || '') + '"></label>'
        + '<label class="xmc-field">' + L('البداية', 'Start')
        +   '<input type="datetime-local" data-k="start" value="' + esc(toInput(ev.start)) + '"></label>'
        + '<label class="xmc-field">' + L('النهاية', 'End')
        +   '<input type="datetime-local" data-k="end" value="' + esc(toInput(ev.end)) + '"></label>'
        + '<label class="xmc-field">' + L('مفعّل', 'On')
        +   '<select data-k="enabled"><option value="1"' + (ev.enabled !== false ? ' selected' : '') + '>' + L('نعم', 'Yes') + '</option>'
        +   '<option value="0"' + (ev.enabled === false ? ' selected' : '') + '>' + L('لا', 'No') + '</option></select></label>'
        + '<button class="xmc-btn danger xmc-mini" data-del-ev="' + i + '">' + L('حذف', 'Delete') + '</button>'
        + '</div>';
    });
    if (!list.length) {
      html = '<p class="xmc-note">' + L('مفيش أحداث.', 'No events.') + '</p>';
    }
    document.getElementById('xmcEvents').innerHTML = html;
  }

  function paintRegions() {
    var list = cfg.regions || [];
    var html = '';
    list.forEach(function (rg, i) {
      html += '<div class="xmc-row" data-rg="' + i + '">'
        + '<label class="xmc-field">' + L('الاسم (عربي)', 'Name (Arabic)')
        +   '<input data-k="ar" value="' + esc(rg.ar || '') + '"></label>'
        + '<label class="xmc-field">' + L('الاسم (إنجليزي)', 'Name (English)')
        +   '<input data-k="en" value="' + esc(rg.en || '') + '"></label>'
        + '<label class="xmc-field">' + L('بتتفتح في', 'Unlocks at')
        +   '<input type="datetime-local" data-k="unlockAt" value="' + esc(toInput(rg.unlockAt)) + '"></label>'
        + '<label class="xmc-field">' + L('مفعّلة', 'On')
        +   '<select data-k="enabled"><option value="1"' + (rg.enabled ? ' selected' : '') + '>' + L('نعم', 'Yes') + '</option>'
        +   '<option value="0"' + (rg.enabled ? '' : ' selected') + '>' + L('لا', 'No') + '</option></select></label>'
        + '</div>';
    });
    document.getElementById('xmcRegions').innerHTML = html
      || '<p class="xmc-note">' + L('مفيش مناطق.', 'No regions.') + '</p>';
  }

  function paintPreviewSys() {
    var ids = Object.keys(cfg.systems).filter(function (id) { return cfg.systems[id].status === 'live'; });
    document.getElementById('xmcPreviewSys').innerHTML = ids.map(function (id) {
      var s = cfg.systems[id];
      return '<label class="xmc-chk on"><input type="checkbox" value="' + esc(id) + '" checked>'
        + L(s.ar || id, s.en || id) + '</label>';
    }).join('');
    if (!document.getElementById('xmcPreviewAt').value) {
      document.getElementById('xmcPreviewAt').value = toInput(Date.now());
    }
  }

  function paintAll() {
    paintStatus(); paintDates(); paintSystems(); paintEvents(); paintRegions(); paintPreviewSys();
  }

  /* -------------------------------- actions -------------------------------- */
  function note(kind, text) {
    var n = document.getElementById('xmcNote');
    if (!n) { return; }
    n.className = 'xmc-note' + (kind ? ' ' + kind : '');
    n.textContent = text || '';
  }

  /* Nothing here writes to the database, log included. The audit trail comes
     back with the trusted writer. */
  function log() {}

  function save() {
    var payload = clone(cfg);
    payload.updatedAt = Date.now();
    payload.updatedBy = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();

    function local() { write(REMOTE_KEY, { at: Date.now(), cfg: payload }); }

    if (!PUBLISH_ENABLED) {
      local();
      note('err', t('الحفظ في المتصفح ده بس. النشر مقفول لحد ما قاعدة البيانات تتأمّن — ' +
        'التغيير اللي بيوصل للاعبين دلوقتي هو تعديل assets/christmas/config.js ورفعه.',
        'Saved in this browser only. Publishing is off until the database is secured — ' +
        'what reaches players today is editing assets/christmas/config.js and deploying it.'));
      paintStatus();
      return;
    }

    /* No publish path. When the database is closed, what comes back here may
       carry data only — never a module path — and every key it returns has to
       be checked against the ids compiled into the shipped config. */
    note('', t('مفيش مسار نشر. تعديل assets/christmas/config.js ورفعه هو الطريقة.',
      'No publish path. Editing assets/christmas/config.js and deploying is the way.'));
  }

  function resetToFile() {
    cfg = clone(FILE);
    source = 'file';
    try { localStorage.removeItem(REMOTE_KEY); } catch (e) {}
    paintAll();
    note('', t('رجع لملف الإعدادات. لسه محتاج تحفظ.', 'Back to the config file. Save to publish.'));
  }

  function copyJson() {
    var text = JSON.stringify(cfg, null, 2);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        note('ok', t('الـ JSON اتنسخ.', 'JSON copied.'));
        return;
      }
    } catch (e) {}
    note('', t('انسخه من الكونسول: XMControl.json()', 'Read it with XMControl.json() in the console.'));
  }

  function preview() {
    var at = fromInput(document.getElementById('xmcPreviewAt').value) || new Date().toISOString();
    var picked = Array.prototype.slice
      .call(document.querySelectorAll('#xmcPreviewSys input:checked'))
      .map(function (i) { return i.value; });
    write(DRAFT_KEY, clone(cfg));
    var url = 'index.html?xm=preview&xm_at=' + encodeURIComponent(at)
      + '&xm_systems=' + encodeURIComponent(picked.length ? picked.join(',') : 'none');
    var frame = document.getElementById('xmcFrame');
    frame.src = abs(url);
    note('', t('معاينة على ', 'Previewing ') + at.slice(0, 16).replace('T', ' '));
  }

  function previewOff() {
    write(DRAFT_KEY, clone(cfg));
    document.getElementById('xmcFrame').src = abs('index.html?xm=off');
    note('', t('معاينة من غير الموسم.', 'Previewing without the season.'));
  }

  function setDevice() {
    var wrap = document.getElementById('xmcFrameWrap');
    wrap.classList.toggle('is-mobile', document.getElementById('xmcPreviewDevice').value === '390');
  }

  function addEvent() {
    var n = (cfg.events || []).length + 1;
    var start = new Date(Date.now() + 86400000);
    var end = new Date(Date.now() + 3 * 86400000);
    cfg.events = cfg.events || [];
    cfg.events.push({
      id: 'event-' + Date.now().toString(36), enabled: false,
      start: start.toISOString(), end: end.toISOString(), page: '',
      ar: 'حدث ' + n, en: 'Event ' + n
    });
    paintEvents();
  }

  /* -------------------------------- bindings ------------------------------- */
  function bind() {
    document.getElementById('xmcEnabled').addEventListener('change', function () {
      cfg.enabled = this.checked; paintStatus(); paintSystems();
    });
    document.getElementById('xmcForce').addEventListener('change', function () {
      cfg.force = this.value; paintStatus(); paintSystems();
    });
    document.getElementById('xmcStart').addEventListener('change', function () {
      cfg.season = cfg.season || {};
      cfg.season.start = fromInput(this.value); paintStatus(); paintSystems();
    });
    document.getElementById('xmcEnd').addEventListener('change', function () {
      cfg.season = cfg.season || {};
      cfg.season.end = fromInput(this.value); paintStatus(); paintSystems();
    });

    document.getElementById('xmControl').addEventListener('change', function (e) {
      var t = e.target;
      if (t.getAttribute && t.getAttribute('data-sys')) {
        var id = t.getAttribute('data-sys');
        cfg.systems[id].enabled = t.checked;
        paintStatus(); paintSystems();
      }
    });

    document.getElementById('xmControl').addEventListener('input', function (e) {
      var t = e.target;
      var row = t.closest ? t.closest('[data-ev],[data-rg]') : null;
      if (!row || !t.getAttribute('data-k')) { return; }
      var k = t.getAttribute('data-k');
      var val = t.value;
      if (k === 'start' || k === 'end' || k === 'unlockAt') { val = fromInput(val); }
      if (k === 'enabled') { val = val === '1'; }
      if (row.hasAttribute('data-ev')) {
        var ev = cfg.events[+row.getAttribute('data-ev')];
        if (ev) { ev[k] = val; paintStatus(); }
      } else {
        var rg = cfg.regions[+row.getAttribute('data-rg')];
        if (rg) { rg[k] = val; }
      }
    });

    document.getElementById('xmControl').addEventListener('click', function (e) {
      var del = e.target.closest ? e.target.closest('[data-del-ev]') : null;
      if (del) {
        cfg.events.splice(+del.getAttribute('data-del-ev'), 1);
        paintEvents(); paintStatus();
      }
    });

    document.getElementById('xmcAddEvent').addEventListener('click', addEvent);
    document.getElementById('xmcSave').addEventListener('click', save);
    document.getElementById('xmcReset').addEventListener('click', resetToFile);
    document.getElementById('xmcCopy').addEventListener('click', copyJson);
    document.getElementById('xmcPreviewBtn').addEventListener('click', preview);
    document.getElementById('xmcPreviewOff').addEventListener('click', previewOff);
    document.getElementById('xmcPreviewDevice').addEventListener('change', setDevice);
    document.getElementById('xmcPreviewSys').addEventListener('change', function (e) {
      var lab = e.target.closest ? e.target.closest('.xmc-chk') : null;
      if (lab) { lab.classList.toggle('on', e.target.checked); }
    });
  }

  /* The economy module owns its own controls and writes through a season_admin
     account; the Control Center only gives it a place to render. Nothing here
     touches a price or a door directly. */
  function mountEconomy() {
    var advent = document.getElementById('xmcAdvent');
    var prices = document.getElementById('xmcPrices');
    var note = document.getElementById('xmcEconomyNote');
    if (!advent || !prices) { return; }
    import(abs('js/admin.js')).then(function (m) {
      var seasonId = (cfg.season && cfg.season.start) ? String(cfg.season.start).slice(0, 10) : '';
      try { if (m.mountAdventControls) { m.mountAdventControls(advent, { seasonId: seasonId }); } } catch (e) {}
      try { if (m.mountPriceControls) { m.mountPriceControls(prices, { seasonId: seasonId }); } } catch (e) {}
      if (note) { note.textContent = ''; }
    }).catch(function () {
      if (note) {
        note.textContent = lang() === 'en'
          ? 'The economy module (js/admin.js) is not in this build yet.'
          : 'موديول الاقتصاد (js/admin.js) لسه مش في البيلد ده.';
      }
    });
  }

  /* ---------------------------------- boot --------------------------------- */
  /* The panel reads the shipped config plus what this browser saved. It does
     not read the database: nothing that arrives over the wire is allowed to
     become a flag, a date or a module path. */
  function loadRemote() {
    var cached = read(REMOTE_KEY);
    cfg = merge(FILE, cached && cached.cfg);
    source = cached && cached.cfg ? 'browser' : 'file';
    return Promise.resolve();
  }

  function render() {
    el = document.getElementById('xmControl');
    if (!el) { return; }
    if (!built) {
      skeleton();
      bind();
      built = true;
    }
    var first = !cfg;
    (first ? loadRemote() : Promise.resolve()).then(function () {
      paintAll();
      if (first) { preview(); mountEconomy(); }     /* open the panel with the real site in view */
    });
  }

  window.XMControl = {
    render: render,
    json: function () { return JSON.stringify(cfg, null, 2); },
    save: save,
    reload: function () { cfg = null; built = false; render(); }
  };
})();
