/* ==========================================================================
   Plot Twist — the site's player avatars.

   One place that turns a player name into an avatar: the player's own picture
   from users_data/<name>/profilePic when there is one and the browser can load
   it, and the first letter of the name otherwise. Nothing else on the site
   should decide between a photo and a letter on its own.

   The letter is painted first, exactly where the circle is today. The photo is
   added on top of it, hidden, and only becomes visible once the browser has
   actually decoded it, so a slow picture (some of these are several seconds on
   a phone connection) never leaves an empty hole and never makes a row jump:
   the slot keeps the size and the shape it had before.

   Reads are cached per player for the life of the page, so a list of eight
   friends costs eight reads at most however many times it re-renders. A player
   with no picture, and a picture that fails to load, are remembered too, so the
   same dead URL is never asked for twice.

   Classic script, for pages that have no imports:
     <script src="assets/ui/pt-avatar.js"></script>        ->  window.PTAvatar

   Usage:
     PTAvatar.html(name, 'pt-ava')              markup for a fresh row
     PTAvatar.html(name, 'pt-ava gold')         keeps whatever classes you pass
     PTAvatar.html(name, 'lb-pava', {pic: url}) a picture you already hold
     PTAvatar.html(name, 'x', {inner: html})    extra markup inside the slot
     PTAvatar.el(name, 'pt-ava')                the same thing as a DOM node
     PTAvatar.fill(node, name)                  upgrade a node that exists
     PTAvatar.upgrade(root)                     paint every [data-ptav-name] in root
     PTAvatar.photo(name)                       Promise<string|null>, cached
     PTAvatar.setReader(fn)                     name -> Promise<profilePic|null>
     PTAvatar.forget(name)                      drop one cached read

   Pages whose Firebase handle does not sit on window (turn-battle.html, for
   one) call setReader() once with their own read; every other page needs no
   setup, because the shared modular Firebase setup already leaves window.db,
   window.ref and window.get behind.
   ========================================================================== */
(function (root) {
  'use strict';

  var CACHE = {};        /* lowercased name -> promise of a usable photo URL, or of null */
  var JOBS = {};         /* token -> avatar markup waiting to be found in the page */
  var seq = 0;
  var scheduled = false;
  var reader = null;

  /* names that are not a player: a guest reads a letter and nothing is fetched */
  var NOT_A_PLAYER = {
    '': 1, '?': 1, '-': 1, '\u2014': 1,
    '\u0632\u0627\u0626\u0631': 1,            /* زائر */
    guest: 1, player: 1, unknown: 1, host: 1,
    '\u0644\u0627\u0639\u0628': 1,            /* لاعب */
    '\u0628\u0648\u062a': 1,                  /* بوت */
    '\u0645\u0636\u064a\u0641': 1             /* مضيف */
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* the letter the site already draws: the first letter of the name */
  function initials(name) {
    var s = String(name == null ? '' : name).trim().replace(/^@+/, '');
    return s.charAt(0).toUpperCase() || '?';
  }

  function keyOf(name) { return String(name == null ? '' : name).trim().toLowerCase(); }

  /* a stored picture is used only when it is something a browser can load;
     anything else (empty, a bare word, a script URL) stays a letter */
  function usable(v) {
    var s = typeof v === 'string' ? v.trim() : '';
    if (!s) return null;
    return /^(https?:\/\/|data:image\/|assets\/)/i.test(s) ? s : null;
  }

  /* a database key never holds these characters, so a name cannot steer the path */
  function pathName(name) {
    return String(name == null ? '' : name).trim().replace(/[.#$\[\]\/]/g, '');
  }

  function readOnce(name) {
    return new Promise(function (resolve) {
      var tries = 0;
      (function go() {
        var db = root.db, ref = root.ref, get = root.get;
        if (db && ref && get) {
          try {
            Promise.resolve(get(ref(db, 'users_data/' + name + '/profilePic')))
              .then(function (snap) { resolve(snap && snap.val ? snap.val() : null); })
              .catch(function () { resolve(null); });
          } catch (e) { resolve(null); }
          return;
        }
        /* the shared Firebase module sets these globals; a page that has not got
           them yet gets a short wait rather than a silent letter forever */
        if (tries++ >= 30) { resolve(null); return; }
        setTimeout(go, 150);
      })();
    });
  }

  /* one read per player: profilePic, then the same player in lowercase when the
     name reached us in a different case */
  function readProfilePic(name) {
    var clean = pathName(name);
    if (reader) {
      return Promise.resolve().then(function () { return reader(clean); }).catch(function () { return null; });
    }
    return readOnce(clean).then(function (v) {
      if (v != null) return v;
      var low = clean.toLowerCase();
      return low === clean ? null : readOnce(low);
    });
  }

  function photo(name) {
    var key = keyOf(name);
    if (!key || NOT_A_PLAYER[key]) return Promise.resolve(null);
    if (!CACHE[key]) {
      CACHE[key] = readProfilePic(name).then(usable).catch(function () { return null; });
    }
    return CACHE[key];
  }

  /* the picture rides on top of the letter and only shows once it has decoded;
     a picture that 404s takes itself off and the letter is still there */
  function attach(node, url) {
    if (!node || !url) return;
    var img = node.querySelector('img.ptav-img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'ptav-img';
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      node.insertBefore(img, node.firstChild);
    }
    img.onload = function () { node.classList.add('ptav-has'); };
    img.onerror = function () {
      node.classList.remove('ptav-has');
      if (img.parentNode) img.parentNode.removeChild(img);
    };
    img.src = url;
  }

  function paint(node, job) {
    if (!node || node.getAttribute('data-ptav-done')) return;
    node.setAttribute('data-ptav-done', '1');
    if (job.url !== undefined) { attach(node, job.url); return; }
    photo(job.name).then(function (url) { if (url) attach(node, url); });
  }

  /* markup is usually built as a string and inserted a moment later, so each
     avatar is remembered by a token and looked up once the page has it */
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(flush, 0);
  }

  function flush() {
    scheduled = false;
    var again = false;
    Object.keys(JOBS).forEach(function (token) {
      var job = JOBS[token];
      var node = document.querySelector('[data-ptav="' + token + '"]');
      if (!node) {
        if (job.tries++ < 6) again = true; else delete JOBS[token];
        return;
      }
      delete JOBS[token];
      paint(node, job);
    });
    if (again) { scheduled = true; setTimeout(flush, 140); }
  }

  function html(name, cls, opts) {
    opts = opts || {};
    var token = 'ptav' + (++seq);
    var given = Object.prototype.hasOwnProperty.call(opts, 'pic');
    var out = '<span class="' + esc(cls || '') + '" data-ptav="' + token + '">' +
      '<span class="ptav-ini">' + esc(initials(name)) + '</span>' +
      (opts.inner ? String(opts.inner) : '') +
      '</span>';
    JOBS[token] = { name: name, url: given ? usable(opts.pic) : undefined, tries: 0 };
    schedule();
    return out;
  }

  function el(name, cls, opts) {
    var box = document.createElement('div');
    box.innerHTML = html(name, cls, opts);
    return box.firstChild;
  }

  function fill(node, name, opts) {
    if (!node) return;
    opts = opts || {};
    /* the slot the page already has becomes a slot this file owns, so the
       picture can sit on top of the letter instead of pushing it aside */
    if (!node.getAttribute('data-ptav')) node.setAttribute('data-ptav', 'ptavfill' + (++seq));
    node.removeAttribute('data-ptav-done');
    node.innerHTML = '<span class="ptav-ini">' + esc(initials(name)) + '</span>' +
      (opts.inner ? String(opts.inner) : '');
    paint(node, {
      name: name,
      url: Object.prototype.hasOwnProperty.call(opts, 'pic') ? usable(opts.pic) : undefined
    });
  }

  /* markup written by a page that could not call html(): a span with
     data-ptav-name and the letter already inside it */
  function upgrade(scope) {
    var host = scope || document;
    var nodes = host.querySelectorAll('[data-ptav-name]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var name = node.getAttribute('data-ptav-name');
      node.removeAttribute('data-ptav-name');
      node.setAttribute('data-ptav', 'ptav-up' + (++seq));
      if (!node.querySelector('.ptav-ini')) {
        node.insertAdjacentHTML('afterbegin', '<span class="ptav-ini">' + esc(initials(name)) + '</span>');
      }
      paint(node, { name: name });
    }
  }

  /* a slot that already paints its own art (the two game lobbies): the player's
     real picture replaces that art only once it has actually loaded, so a dead
     URL leaves the art exactly as it was */
  function photoInto(img, name) {
    if (!img) return;
    photo(name).then(function (url) {
      if (!url) return;
      var probe = new Image();
      probe.onload = function () { img.src = url; };
      probe.src = url;
    });
  }

  /* paint every <img data-ptav-photo="name"> in root, after its markup landed */
  function upgradePhotos(scope) {
    var host = scope || document;
    var nodes = host.querySelectorAll('[data-ptav-photo]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var name = node.getAttribute('data-ptav-photo');
      node.removeAttribute('data-ptav-photo');
      photoInto(node, name);
    }
  }

  function forget(name) { delete CACHE[keyOf(name)]; }

  function setReader(fn) {
    reader = typeof fn === 'function' ? fn : null;
    CACHE = {};
  }

  function ensureCss() {
    if (document.getElementById('pt-avatar-css')) return;
    var style = document.createElement('style');
    style.id = 'pt-avatar-css';
    style.textContent =
      '[data-ptav]{position:relative}' +
      '[data-ptav] > .ptav-ini{line-height:1;pointer-events:none}' +
      '[data-ptav] > .ptav-img{position:absolute;inset:0;width:100%;height:100%;' +
        'object-fit:cover;border-radius:inherit;opacity:0;transition:opacity .22s ease}' +
      '[data-ptav].ptav-has > .ptav-img{opacity:1}' +
      '[data-ptav].ptav-has > .ptav-ini{visibility:hidden}';
    (document.head || document.documentElement).appendChild(style);
  }

  root.PTAvatar = {
    html: html,
    el: el,
    fill: fill,
    upgrade: upgrade,
    upgradePhotos: upgradePhotos,
    photo: photo,
    photoInto: photoInto,
    initials: initials,
    forget: forget,
    setReader: setReader
  };

  ensureCss();
})(typeof window !== 'undefined' ? window : this);
