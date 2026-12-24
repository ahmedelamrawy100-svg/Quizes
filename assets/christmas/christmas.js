/* ==========================================================================
   Boss Rush — Christmas World · engine
   --------------------------------------------------------------------------
   One script per player page, after the config:

     <script src="assets/christmas/config.js" defer></script>
     <script src="assets/christmas/christmas.js" defer></script>

   What it does, in order:
     1. works out whether the season is live right now — from the dates in
        config.js — the file that ships with the site, and the only source of
        the season's data. A preview draft in this browser's localStorage may
        override flags and dates when the URL asks for one, but never a module
        path: see clamp() and shipped() below;
     2. writes the answer on <html>: data-xm="on|off", data-xm-phase, and one
        data-xm-<system>="on" per system that is actually on;
     3. mounts each enabled system from its own module file, loaded only now
        and only for the systems that are on, and unmounts it when it goes off;
     4. re-checks itself at the next boundary (season start, season end, event
        start, event end) instead of polling.

   Preview, without touching the real dates:
     ?xm=preview          use the Control Center's unsaved draft
     ?xm_at=<ISO date>    pretend it is that moment
     ?xm=on / ?xm=off     force the master switch for this page load
     ?xm_systems=a,b      only these systems, for looking at one in isolation

   With enabled:false in the config nothing here touches the page at all — no
   attributes, no stylesheet, no modules — so the site is exactly what it was
   before this file existed.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.CHRISTMAS_CONFIG;
  if (!CFG || !CFG.systems) { return; }

  var FILE = CFG;
  var DRAFT_KEY = 'pt_xm_draft_v1';     /* unsaved draft, preview only */
  var CSS_HREF = 'assets/christmas/christmas.css';

  /* Where this file was loaded from, so every module and stylesheet path is
     resolved against the site root instead of against the document. A relative
     'assets/...' on a page two directories down would otherwise request
     xmas/games/assets/... and 404 while the file sits right there. The URL API
     also keeps it correct under the /Quizes/ Pages subpath, which a leading
     slash would break. */
  var SELF_SRC = (document.currentScript && document.currentScript.src) || '';
  if (!SELF_SRC) {
    var tag = document.querySelector('script[src*="christmas/christmas.js"]');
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

  /* an absolute URL, from a path written in the config, at any page depth */
  function abs(path) {
    if (!path) { return ''; }
    if (/^https?:/i.test(path)) { return path; }
    try { return new URL(String(path).replace(/^\.?\//, ''), ROOT || location.href).href; }
    catch (e) { return path; }
  }

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var html = document.documentElement;
  var state = null;
  var modules = {};   /* id -> { mount, update, unmount } */
  var loaded = {};    /* id -> 'loading' | 'ready' | 'failed' */
  var mounted = {};   /* id -> true */
  var container = null;
  var listeners = [];
  var timer = null;

  /* ------------------------------ small helpers ---------------------------- */
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v) { var n = typeof v === 'number' ? v : Date.parse(v); return isFinite(n) ? n : NaN; }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function warn(msg) { if (window.console && console.warn) { console.warn('[christmas] ' + msg); } }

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

  function params() {
    try { return new URLSearchParams(window.location.search); }
    catch (e) { return { get: function () { return null; } }; }
  }

  /* --------------------------- what time is it here ------------------------ */
  function resolve() {
    var p = params();
    var forced = p.get('xm');
    var at = num(p.get('xm_at'));
    var preview = forced === 'preview' || isFinite(at);

    /* The season's data comes from the file that ships with the site and
       nowhere else. There is no remote config: the database is world-writable,
       and a config that can arrive over the wire is a config that can arrive
       from anyone. Changing the season means editing config.js and deploying.
       A preview draft is read here, but only for its flags and dates — see
       shipped() below, which is the only source of a module path. */
    var cfg = merge(FILE, null);
    if (preview) {
      var draft = read(DRAFT_KEY);
      if (isObj(draft)) { cfg = merge(cfg, draft); }
    }
    cfg = resolveEvents(clamp(cfg));
    if (forced === 'on' || forced === 'off') { cfg.force = forced; }

    var only = (p.get('xm_systems') || '').split(',').filter(Boolean);
    return { cfg: cfg, now: isFinite(at) ? at : Date.now(), preview: preview, only: only };
  }

  function compute(r) {
    var cfg = r.cfg;
    var start = num(cfg.season && cfg.season.start);
    var end = num(cfg.season && cfg.season.end);
    var inside = isFinite(start) && isFinite(end) && r.now >= start && r.now <= end;
    var active = !!cfg.enabled && (cfg.force === 'on' || (cfg.force === 'auto' && inside));
    var phase = (!cfg.enabled || cfg.force === 'off') ? 'off'
      : inside ? 'live'
      : (isFinite(start) && r.now < start ? 'pre' : 'post');

    var systems = {};
    Object.keys(cfg.systems).forEach(function (id) {
      var on = active && !!(cfg.systems[id] || {}).enabled;
      if (r.only.length) { on = on && r.only.indexOf(id) > -1; }
      systems[id] = on;
    });

    return {
      active: active, phase: phase, now: r.now, systems: systems,
      cfg: cfg, preview: r.preview, start: start, end: end,
      only: r.only
    };
  }

  /* the next moment the answer can change, so we never poll */
  function nextBoundary(st) {
    var times = [st.start, st.end].filter(function (t) { return isFinite(t) && t > st.now; });
    (st.cfg.events || []).forEach(function (ev) {
      [num(ev.start), num(ev.end)].forEach(function (t) {
        if (isFinite(t) && t > st.now) { times.push(t); }
      });
    });
    return times.length ? Math.min.apply(null, times) : null;
  }

  /* -------------------------------- stylesheet ----------------------------- */
  function ensureCss() {
    if (document.querySelector('link[href*="christmas.css"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = abs(CSS_HREF);
    document.head.appendChild(l);
  }

  /* Only a page that can actually pay loads the writer: a game's own page, or
     a page that mounts the events system (its surprise and its daily
     challenge both raise claims). Every other page the season touches stays
     exactly as heavy as it was. A claim made from anywhere else still works:
     waitWriter() injects the module on the spot. */
  function canPay() {
    var here = '';
    try { here = location.pathname.split('/').pop(); } catch (e) {}
    var own = false;
    Object.keys(FILE.systems || {}).forEach(function (id) {
      var s = FILE.systems[id];
      if (s && s.page && String(s.page).split('/').pop() === here) { own = true; }
    });
    return own || wanted('christmas-events');
  }

  /* The trusted writer is a module (it has to import Firebase), so it arrives
     after this file and announces itself on the window. Injected once, from
     here, so every page the season mounts on gets the same writer without
     every game page having to remember the tag. A page that already loaded it
     keeps its own copy: the module sets the same global. */
  var writerLoading = false;
  function ensureWriter() {
    if (writerLoading || window.PTChristmasWriter) { return; }
    writerLoading = true;
    var s = document.createElement('script');
    s.type = 'module';
    s.src = abs('assets/christmas/reward-writer.js');
    s.onerror = function () {
      writerLoading = false;
      warn('the trusted writer failed to load; rewards stay refused');
    };
    document.head.appendChild(s);
  }

  /* A round can end before the module has finished importing. Hold the claim
     for a few seconds instead of refusing it on a race. */
  function waitWriter() {
    if (window.PTChristmasWriter) { return Promise.resolve(window.PTChristmasWriter); }
    ensureWriter();
    return new Promise(function (res) {
      var waited = 0;
      var iv = window.setInterval(function () {
        waited += 100;
        if (window.PTChristmasWriter || waited >= 6000) {
          window.clearInterval(iv);
          res(window.PTChristmasWriter || null);
        }
      }, 100);
    });
  }

  /* --------------------------------- modules ------------------------------- */
  /* A page-surface module owns a page of its own instead of a floating strip.
     It mounts into [data-xm-mount="<id>"] when that page provides one, and
     otherwise into a plain block element in the page flow. */
  function surfaceOf(id) {
    var mod = modules[id] || {};
    return mod.surface || shipped(id).surface || 'overlay';
  }

  function pageSurface(id) { return surfaceOf(id) === 'page'; }

  /* an inline system sits in the page flow: the page may give it a slot with
     [data-xm-mount="<id>"], otherwise it gets a block at the end of <body> */
  function inlineHost(id) {
    var slot = document.querySelector('[data-xm-mount="' + id + '"]');
    if (slot) { return slot; }
    var el = document.getElementById('xm-' + id);
    if (!el) {
      el = document.createElement('div');
      el.id = 'xm-' + id;
      el.className = 'xm-inline';
      document.body.appendChild(el);
    }
    return el;
  }

  function ctx(id) {
    if (surfaceOf(id) === 'decorate') {
      /* A decorate system dresses markup that is already on the page. If the
         page also gives it a slot, mount() fills that slot too, so one id can
         do both jobs: decorate for the dressing, mount for its own block.
         Without a slot, el is a detached node and mount() has nowhere to draw. */
      var slot = document.querySelector('[data-xm-mount="' + id + '"]');
      return {
        id: id, el: slot || document.createElement('div'),
        hasSlot: !!slot,
        state: state, config: state.cfg, now: state.now, preview: state.preview,
        surface: 'decorate',
        lang: function () { return (html.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
      };
    }
    if (surfaceOf(id) === 'inline') {
      var slotEl = document.querySelector('[data-xm-mount="' + id + '"]');
      /* A system that listens everywhere (listensEverywhere) is loaded on pages
         that give it no slot - a season game page, for one - and must not append
         a block nobody asked for. It gets a detached node instead, and its own
         mount() sees hasSlot:false and only wires its listeners. */
      var listensAnywhere = shipped(id).listensEverywhere === true;
      var inlineEl = slotEl || (listensAnywhere ? document.createElement('div') : inlineHost(id));
      return {
        id: id, el: inlineEl, hasSlot: !!slotEl, state: state, config: state.cfg, now: state.now,
        preview: state.preview, surface: 'inline',
        lang: function () { return (html.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
      };
    }
    if (pageSurface(id)) {
      var mount = document.querySelector('[data-xm-mount="' + id + '"]');
      if (!mount) {
        mount = document.getElementById('xm-' + id);
        if (!mount) {
          mount = document.createElement('div');
          mount.id = 'xm-' + id;
          mount.className = 'xm-page';
          document.body.appendChild(mount);
        }
      }
      return {
        id: id, el: mount, state: state, config: state.cfg, now: state.now,
        preview: state.preview, surface: 'page',
        lang: function () { return (html.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
      };
    }
    if (!container || !container.parentNode) {
      container = document.getElementById('xm-root');
      if (!container) {
        container = document.createElement('div');
        container.id = 'xm-root';
        document.body.appendChild(container);
      }
    }
    var host = document.getElementById('xm-' + id);
    if (!host) {
      host = document.createElement('div');
      host.id = 'xm-' + id;
      host.className = 'xm-host';
      container.appendChild(host);
    }
    return {
      id: id, el: host, state: state, config: state.cfg, now: state.now,
      preview: state.preview, surface: 'overlay',
      lang: function () { return (html.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
    };
  }

  /* a system's stylesheet is its sibling file, loaded with the module and only
     when that module is actually wanted */
  function loadCss(src, id) {
    var href = '';
    try { href = new URL(id + '.css', new URL('.', src)).href; }
    catch (e) { href = src.replace(/[^/]+$/, '') + id + '.css'; }
    if (document.querySelector('link[href="' + href + '"]')) { return; }
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }

  function loadScript(src, id) {
    loaded[id] = 'loading';
    var url = abs(src);
    loadCss(url, id);
    var el = document.createElement('script');
    el.src = url;
    el.async = true;
    el.onload = function () {
      loaded[id] = 'ready';
      if (wanted(id)) { mount(id); update(id); }
    };
    el.onerror = function () {
      loaded[id] = 'failed';
      warn('system "' + id + '" could not load: ' + src);
    };
    document.head.appendChild(el);
  }

  function mount(id) {
    if (mounted[id] || !document.body) { return; }
    var mod = modules[id];
    if (!mod) { return; }
    var hasMount = typeof mod.mount === 'function';
    var hasDecorate = typeof mod.decorate === 'function';
    if (!hasMount && !hasDecorate) { return; }
    mounted[id] = true;
    try {
      if (hasMount) { mod.mount(ctx(id)); }
      /* decorate() is for a system that dresses markup the page already has
         (a profile header, a leaderboard row) instead of mounting a block.
         It must be safe to call again, and unmount() must take back every
         class and attribute it added. */
      if (hasDecorate) { mod.decorate(ctx(id)); }
    } catch (e) { mounted[id] = false; warn('system "' + id + '" failed to mount: ' + e); }
  }

  function update(id) {
    if (!mounted[id]) { return; }
    var mod = modules[id];
    if (!mod) { return; }
    try {
      if (typeof mod.update === 'function') { mod.update(ctx(id)); }
      else if (typeof mod.decorate === 'function') { mod.decorate(ctx(id)); }
    } catch (e) { warn('system "' + id + '" failed to update: ' + e); }
  }

  function unmount(id) {
    if (!mounted[id]) { return; }
    mounted[id] = false;
    var mod = modules[id];
    try { if (mod && typeof mod.unmount === 'function') { mod.unmount(); } }
    catch (e) { warn('system "' + id + '" failed to unmount: ' + e); }
    var host = document.getElementById('xm-' + id);
    if (host && host.parentNode) { host.parentNode.removeChild(host); }
  }

  /* Should this system be mounted here, right now? One rule, used by the sync
     pass, by the script's onload and by register(), so the three can never
     disagree: the season is running it, or it is an `always` system that is
     switched on, or this document is the system's own page. */
  function wanted(id) {
    if (!state) { return false; }
    var own = shipped(id);
    var surface = own.surface || 'overlay';

    /* a page-bound system belongs on its own page and nowhere else: it is
       loaded when that page loads, whether or not the season is running, and
       never dragged into every other page */
    if (surface === 'page') { return onItsPage(own); }

    if (own.always === true && own.enabled === true) { return true; }
    if (!state.systems[id]) { return false; }

    /* an inline system renders into the slot its page provides; with no slot on
       this page it is not loaded at all, rather than appended to the end of the
       body where nobody asked for it. A listensEverywhere system is the one
       exception: it is loaded for its listeners, and draws nothing without a
       slot (see ctx()). */
    if (surface === 'inline') {
      if (own.listensEverywhere === true) { return true; }
      return !!document.querySelector('[data-xm-mount="' + id + '"]');
    }
    return true;
  }

  /* is this module's own page the one we are on? */
  function onItsPage(s) {
    if (!s || s.surface !== 'page' || !s.page) { return false; }
    var here = location.pathname.split('/').pop();
    return s.page.split('/').pop() === here;
  }

  function syncModules(st) {
    Object.keys(st.cfg.systems).forEach(function (id) {
      var s = st.cfg.systems[id] || {};
      var own = shipped(id);
      /* `always` systems are the ones that own a layer and have to switch it
         off as well as on — the atmosphere cannot fall back to the normal
         theme if it is only ever called while the season is live. */
      if (!wanted(id)) { unmount(id); return; }
      if (own.status !== 'live' || !own.module) { return; }
      if (loaded[id] === 'ready') { mount(id); update(id); return; }
      if (loaded[id]) { return; }
      loadScript(own.module, id);
    });
  }

  /* -------------------------------- the paint ------------------------------ */
  function fire() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](api.state()); } catch (e) {}
    }
    try {
      document.dispatchEvent(new CustomEvent('xm:state', { detail: api.state() }));
    } catch (e) {}
  }

  function clearAttrs() {
    html.removeAttribute('data-xm');
    html.removeAttribute('data-xm-phase');
    html.removeAttribute('data-xm-preview');
    html.removeAttribute('data-xm-motion');
    Object.keys(FILE.systems).forEach(function (id) { html.removeAttribute('data-xm-' + id); });
  }

  function applyState() {
    var r = resolve();
    state = compute(r);
    var st = state;

    if (!st.cfg.enabled) {
      /* the world is off: put the page back exactly as it was */
      clearAttrs();
      Object.keys(mounted).forEach(unmount);
      if (timer) { clearTimeout(timer); timer = null; }
      fire();
      return;
    }

    html.setAttribute('data-xm', st.active ? 'on' : 'off');
    html.setAttribute('data-xm-phase', st.phase);
    html.setAttribute('data-xm-motion', reduced ? 'reduced' : 'full');
    if (st.preview) { html.setAttribute('data-xm-preview', '1'); }
    else { html.removeAttribute('data-xm-preview'); }

    if (st.active) { ensureCss(); if (canPay()) { ensureWriter(); } }

    Object.keys(st.systems).forEach(function (id) {
      if (st.systems[id]) { html.setAttribute('data-xm-' + id, 'on'); }
      else { html.removeAttribute('data-xm-' + id); }
      if (onItsPage(shipped(id))) { html.setAttribute('data-xm-page', id); }
    });

    syncModules(st);
    schedule(st);
    fire();
  }

  function schedule(st) {
    if (timer) { clearTimeout(timer); timer = null; }
    if (st.preview) { return; }            /* a preview is frozen on purpose */
    var next = nextBoundary(st);
    if (!next) { return; }
    var wait = Math.min(next - st.now + 1500, 2147483000);
    if (wait < 1000) { wait = 1000; }
    timer = window.setTimeout(applyState, wait);
  }

  /* ---------------------------------- API ---------------------------------- */
  var api = {
    version: 1,
    state: function () {
      if (!state) { return null; }
      return {
        active: state.active, phase: state.phase, now: state.now,
        systems: clone(state.systems), preview: state.preview,
        start: state.start, end: state.end
      };
    },
    config: function () { return state ? clone(state.cfg) : clone(FILE); },
    refresh: applyState,
    /* what clamp() refused to take from an override, so a dropped event leaves
       a trace instead of a season with a missing finale and no idea why */
    dropped: function () { return dropped.slice(); },
    on: function (fn) {
      if (typeof fn !== 'function') { return function () {}; }
      listeners.push(fn);
      if (state) { try { fn(api.state()); } catch (e) {} }
      return function () {
        var i = listeners.indexOf(fn);
        if (i > -1) { listeners.splice(i, 1); }
      };
    },
    register: function (id, mod) {
      modules[id] = mod || {};
      if (wanted(id)) { mount(id); update(id); }
    },

    /* Where a system's own page lives, for anything that needs to link to it
       (the Control Center, the season map later). Empty until the module
       registers a `page`. */
    page: function (id) {
      var m = modules[id];
      return m && m.page ? m.page : '';
    },

    /* The only way a system asks for a currency change. It never writes a
       balance: it hands the claim to the trusted writer, which re-derives the
       result and is the only thing allowed to write. Until that writer is
       configured this refuses, loudly, and writes nothing anywhere.

       The writer answers asynchronously, so a claim comes back here as
       `pending` and settles on the promise. Every game calls this for its own
       result and never waits on it: a refused or slow payout never breaks a
       round. What settled is announced as `xm:reward` on the document, so a
       caller that does show the payout can move it from waiting to paid. */
    reward: function (claim) {
      var c = claim || {};
      return {
        ok: false,
        pending: true,
        reason: 'claim-submitted',
        promise: waitWriter().then(function (w) {
          if (!w || typeof w.claim !== 'function') {
            warn('reward claim refused — no trusted writer configured (' + (c.source || '?') + ')');
            return { ok: false, reason: 'trusted-writer-not-configured' };
          }
          return w.claim(c);
        }).catch(function (e) {
          return { ok: false, reason: 'writer-error', error: String((e && e.message) || e) };
        }).then(function (result) {
          try {
            document.dispatchEvent(new CustomEvent('xm:reward', { detail: { claim: c, result: result } }));
          } catch (e) {}
          return result;
        })
      };
    }
  };
  window.PTChristmas = api;

  /* The rotating list of seasonal games, for anything that builds a play link.
     Membership is opt-in and comes from the shipped config only: a game has to
     say listed:true, so a game that is deliberately out of rotation is never
     picked up by accident. */
  window.PTChristmasGames = {
    list: function () {
      return Object.keys(FILE.systems)
        .filter(function (id) { return FILE.systems[id].listed === true; })
        .sort(function (a, b) { return (FILE.systems[a].order || 99) - (FILE.systems[b].order || 99); })
        .map(function (id) {
          var s = FILE.systems[id];
          return { id: id, page: s.page || '', ar: s.ar || id, en: s.en || id, order: s.order || 99 };
        });
    }
  };

  /* An override may only change values on keys the shipped file already has.
     It can flip a flag or move a date; it cannot invent a system, an event or a
     region, and it cannot rename one. */
  var dropped = [];
  var warnedDropped = {};
  var DAY = 86400000;

  /* 'YYYY-MM-DDThh:mm:ss+02:00' -> the offset, so a calendar day lands at
     midnight in the season's own timezone and not in the visitor's */
  function seasonParts(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(.*)$/.exec(String(iso || ''));
    if (!m) { return null; }
    var rest = m[4];
    var off = '';
    var sign = rest.lastIndexOf('+') > -1 ? rest.lastIndexOf('+') : rest.lastIndexOf('-');
    if (sign > -1) { off = rest.slice(sign); }
    return { y: +m[1], mm: +m[2], dd: +m[3], off: off };
  }

  function calendarDay(seasonStartIso, md, hour) {
    var p = seasonParts(seasonStartIso);
    if (!p) { return NaN; }
    var mm = +md.slice(0, 2), dd = +md.slice(3, 5);
    var year = p.y;
    if (mm * 100 + dd < p.mm * 100 + p.dd) { year += 1; }
    var hh = hour ? (hour < 10 ? '0' + hour : '' + hour) : '00';
    return Date.parse(year + '-' + md + 'T' + hh + ':00:00' + p.off);
  }

  /* every event that carries an anchor and no explicit dates gets them here,
     from the season window and nothing else */
  function resolveEvents(cfg) {
    var start = num(cfg.season && cfg.season.start);
    var end = num(cfg.season && cfg.season.end);
    (cfg.events || []).forEach(function (ev) {
      var a = ev.anchor;
      if (!a || (isFinite(num(ev.start)) && isFinite(num(ev.end)))) { return; }
      var s = NaN, e = NaN;
      if (a.rel) { s = start + a.rel[0] * DAY; e = start + a.rel[1] * DAY; }
      else if (a.relEnd) { s = end - a.relEnd[0] * DAY; e = end - a.relEnd[1] * DAY; }
      else if (a.md) {
        s = calendarDay(cfg.season.start, a.md, a.hour || 0);
        if (isFinite(s)) {
          e = a.exact ? s + (a.span || 1) * 3600000 : s + (a.span || 1) * DAY - 1000;
        }
      }
      if (isFinite(s) && isFinite(e)) {
        ev.start = new Date(s).toISOString();
        ev.end = new Date(e).toISOString();
      }
    });
    return cfg;
  }

  function clamp(cfg) {
    dropped = [];
    Object.keys(cfg.systems || {}).forEach(function (id) {
      if (!FILE.systems[id]) { dropped.push('system:' + id); }
    });
    function keep(list, shippedList, kind) {
      var byId = {};
      (shippedList || []).forEach(function (item) { byId[item.id] = item; });
      (list || []).forEach(function (item) {
        if (item && item.id && !byId[item.id]) { dropped.push(kind + ':' + item.id); }
      });
      return (list || []).filter(function (item) { return item && byId[item.id]; })
        .map(function (item) {
          var out = clone(item);
          out.id = item.id;                       /* the shipped id, always */
          if (byId[item.id].page !== undefined) { out.page = byId[item.id].page; }
          return out;
        });
    }
    var sys = {};
    Object.keys(FILE.systems).forEach(function (id) {
      var merged = cfg.systems && cfg.systems[id];
      sys[id] = merged ? merged : clone(FILE.systems[id]);
      sys[id].module = FILE.systems[id].module;   /* never from an override */
      sys[id].status = FILE.systems[id].status;
      sys[id].page = FILE.systems[id].page;
      sys[id].listed = FILE.systems[id].listed;
    });
    cfg.systems = sys;
    cfg.events = keep(cfg.events, FILE.events, 'event');
    cfg.regions = keep(cfg.regions, FILE.regions, 'region');
    if (dropped.length) {
      var fresh = dropped.filter(function (k) { return !warnedDropped[k]; });
      fresh.forEach(function (k) { warnedDropped[k] = true; });
      if (fresh.length) {
        warn('dropped from the override, not in the shipped config: ' + fresh.join(', '));
        html.setAttribute('data-xm-dropped', fresh.join(','));
      }
    }
    return cfg;
  }

  /* Everything that decides *what code runs* is read from the shipped file,
     never from the merged config. A draft can flip a flag; it cannot name a
     script. An id that is not in the shipped config has no module at all. */
  function shipped(id) {
    return (FILE.systems && FILE.systems[id]) || {};
  }

  /* --------------------------------- boot ---------------------------------- */
  applyState();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyState, { once: true });
  } else {
    applyState();
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !(state && state.preview)) { applyState(); }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === DRAFT_KEY) { applyState(); }
  });
})();
