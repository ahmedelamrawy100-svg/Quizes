/* Plot Twist — the owner's live switches, on the player side.
   One file, one read, one effect. Every block below looks at a single node
   under staff_live/ and does nothing at all when that node is missing, so a
   normal game is untouched. Loaded by index.html and quiz.html.

   Nodes it reads (all created and written by the owner panel):
     staff_live/direction    { dir: 'ltr' | 'rtl', until }
     staff_live/answerSwap   { everyMs: 2000, until }
     staff_live/timeDilation { factor: 2, until }   -> window.PTTimeDilation
     staff_live/chest        { id, prize, until, taken: { user: time } }
   Node it writes:
     staff_pulse/<page>      { n, last }            -> one bump per session */
(function () {
  'use strict';

  var DB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var me = '';
  try { me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase(); } catch (e) {}

  function url(path) { return DB + '/' + path + '.json'; }
  function read(path) {
    return fetch(url(path), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function write(path, value, method) {
    return fetch(url(path), {
      method: method || 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    }).catch(function () {});
  }
  function live(node) {
    if (!node) return null;
    if (node.until && Date.now() > Number(node.until)) return null;
    return node;
  }

  /* 1. direction flip: the whole page turns over until the switch expires */
  function applyDirection(node) {
    var n = live(node);
    if (!n || !n.dir) return;
    document.documentElement.dir = n.dir === 'ltr' ? 'ltr' : 'rtl';
  }

  /* 2. time dilation: quiz.html multiplies its own countdown by this number */
  function applyDilation(node) {
    var n = live(node);
    var f = n && Number(n.factor) > 0 ? Math.min(10, Math.max(0.25, Number(n.factor))) : 1;
    window.PTTimeDilation = f;
  }

  /* 3. answer swap: the options of the open question change places */
  function applyAnswerSwap(node) {
    var n = live(node);
    var box = document.getElementById('options');
    if (!n || !box) return;
    var every = Math.max(800, Number(n.everyMs) || 2000);
    var timer = setInterval(function () {
      var kids = Array.prototype.slice.call(box.children);
      if (kids.length < 2) return;
      for (var i = kids.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        box.appendChild(kids[j]);
        var moved = kids.splice(j, 1)[0];
        kids.push(moved);
      }
    }, every);
    setTimeout(function () { clearInterval(timer); }, Math.max(0, Number(n.until || 0) - Date.now()) || 60000);
  }

  /* 4. the mystery chest: first ten presses share the prize */
  function applyChest(node) {
    var n = live(node);
    if (!n || !n.id || !me) return;
    if (document.getElementById('ptStaffChest')) return;
    var box = document.createElement('button');
    box.id = 'ptStaffChest';
    box.type = 'button';
    box.textContent = '🎁 صندوق غامض — دوس بسرعة';
    box.style.cssText = 'position:fixed;inset-inline-start:16px;bottom:18px;z-index:99990;padding:13px 18px;border-radius:14px;' +
      'border:1px solid rgba(255,209,102,.6);background:linear-gradient(135deg,#2A1E08,#120C02);color:#FFD166;' +
      'font:900 13px Cairo,sans-serif;cursor:pointer;box-shadow:0 0 26px rgba(255,209,102,.35)';
    box.addEventListener('click', function () {
      box.disabled = true;
      box.textContent = '…';
      read('staff_live/chest').then(function (cur) {
        var c = live(cur);
        if (!c || c.id !== n.id) { box.textContent = 'الصندوق اتقفل'; return; }
        var taken = c.taken || {};
        if (taken[me]) { box.textContent = 'خدت نصيبك بالفعل'; return; }
        if (Object.keys(taken).length >= (Number(c.limit) || 10)) { box.textContent = 'الصندوق فضى'; return; }
        write('staff_live/chest/taken/' + me, Date.now(), 'PUT').then(function () {
          return read('users_data/' + me + '/coins');
        }).then(function (coins) {
          var next = Number(coins || 0) + Number(c.prize || 0);
          return write('users_data/' + me + '/coins', next, 'PUT');
        }).then(function () {
          box.textContent = 'خدت ' + (c.prize || 0) + ' كوين';
        });
      });
    });
    document.body.appendChild(box);
  }

  /* 5. the pulse counter: one bump per page per session.
     Guests are not counted: a visitor with no session writes nothing at all,
     so a guest page view never reaches the database. */
  function bumpPulse() {
    if (!me) return;
    try {
      var key = 'ptPulse:' + location.pathname;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch (e) { return; }
    var page = (location.pathname.split('/').pop() || 'index.html').replace(/[.#$\[\]\/]/g, '_');
    read('staff_pulse/' + page).then(function (cur) {
      var n = Number((cur && cur.n) || 0) + 1;
      write('staff_pulse/' + page, { n: n, last: Date.now() }, 'PUT');
    });
  }

  function boot() {
    bumpPulse();
    Promise.all([
      read('staff_live/direction'), read('staff_live/timeDilation'),
      read('staff_live/answerSwap'), read('staff_live/chest')
    ]).then(function (r) {
      applyDirection(r[0]);
      applyDilation(r[1]);
      applyAnswerSwap(r[2]);
      applyChest(r[3]);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
