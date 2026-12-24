/* ==========================================================================
   BOSS RUSH — Tester Lab (tester.html only)
   The Mad Scientist Lab on top of the tester dashboard:
     1. chaos simulator   10 bots hammering the database at once
     2. UI x-ray          boxes, collisions, off-screen elements, FPS
     3. twist injector    fires every plot twist the quiz has, in one session
     4. bug snapshot      one click: screen + page + viewport + browser + error
     5. action replay     the last 15 taps before an error, with their times
     6. release checklist per release checks, live percentage, report to owner

   Everything the lab writes lives under tester_lab/ in the database, so a
   tester can never touch a real player's data. The one exception is the
   release report, which is meant to reach the owner and goes to the same
   messages/owner_inbox node the managers and partners already use.
   ========================================================================== */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, get, set, remove, push, query, limitToLast } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const CFG = {
  apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo",
  authDomain: "quiz-hub-app-f4cd0.firebaseapp.com",
  databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com",
  projectId: "quiz-hub-app-f4cd0",
  storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app",
  messagingSenderId: "282772179392",
  appId: "1:282772179392:web:64646d757592b29ff3a025"
};

const app = getApps().length ? getApps()[0] : initializeApp(CFG);
const db = getDatabase(app);

const SANDBOX = 'tester_lab';
const USER = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();

/* ---------- tiny helpers --------------------------------------------- */
const $ = (id) => document.getElementById(id);
const ico = (name) => '<svg class="tl-ico" aria-hidden="true"><use href="#' + name + '"></use></svg>';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hms = (ts) => new Date(ts).toLocaleTimeString('en-GB', { hour12: false });
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const median = (arr) => {
  if (!arr.length) return 0;
  const a = arr.slice().sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
const p95 = (arr) => {
  if (!arr.length) return 0;
  const a = arr.slice().sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * 0.95))];
};

let booted = false;
const state = {
  lastError: null,
  errors: []
};

/* ---------- 5. action replay: the tap trail --------------------------
   Installed at module load, before anything else, so a tap that breaks the
   page is already recorded when the error lands.                        */
const TRAIL_MAX = 40;
const trail = [];

function nodeLabel(node) {
  if (!node || !node.tagName) return '?';
  const tag = node.tagName.toLowerCase();
  let out = tag;
  if (node.id) out += '#' + node.id;
  else if (node.classList && node.classList.length) out += '.' + String(node.classList[0]);
  const txt = (node.getAttribute && (node.getAttribute('aria-label') || node.getAttribute('title'))) ||
    (node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26);
  if (txt) out += ' "' + txt + '"';
  return out;
}

function pushTap(label, x, y) {
  trail.push({ t: Date.now(), label: String(label).slice(0, 90), x: Math.round(x || 0), y: Math.round(y || 0) });
  while (trail.length > TRAIL_MAX) trail.shift();
  if (booted) scheduleReplayRender();
}

document.addEventListener('pointerdown', (e) => {
  pushTap(nodeLabel(e.target), e.clientX, e.clientY);
}, true);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target;
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')) return;
  pushTap('key ' + e.key + ' on ' + nodeLabel(t), 0, 0);
}, true);

function captureError(message, source) {
  const text = String(message == null ? '' : message).replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!text) return;
  const last = state.errors[0];
  if (last && last.message === text && Date.now() - last.at < 800) return;
  const entry = { message: text, source: source || 'console', at: Date.now(), trail: trail.slice(-15) };
  state.lastError = entry;
  state.errors.unshift(entry);
  if (state.errors.length > 20) state.errors.pop();
  if (booted) scheduleReplayRender();
}

const nativeConsoleError = console.error.bind(console);
console.error = function () {
  try {
    const parts = Array.prototype.map.call(arguments, (a) => {
      if (a instanceof Error) return a.message;
      if (typeof a === 'object') { try { return JSON.stringify(a); } catch (e) { return String(a); } }
      return String(a);
    });
    captureError(parts.join(' '), 'console');
  } catch (e) { /* never let the hook itself throw */ }
  return nativeConsoleError.apply(console, arguments);
};
window.addEventListener('error', (e) => {
  const where = e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : '';
  captureError((e.message || 'script error') + where, 'window');
});
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  captureError('promise: ' + ((r && (r.message || r.code)) || r), 'promise');
});

/* ---------- boot ------------------------------------------------------
   The dashboard is display:none until checkAccess() says the user is the
   owner or a tester, so the lab only starts once it is actually shown.   */
function whenDashboardReady(cb) {
  const tick = () => {
    const d = $('testerDashboard');
    if (d && (d.style.display === 'flex' || d.style.display === 'block')) { cb(); return true; }
    return false;
  };
  if (tick()) return;
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    if (tick() || tries > 80) clearInterval(iv);
  }, 300);
}

whenDashboardReady(boot);

function boot() {
  if (booted) return;
  booted = true;
  try { initChaos(); } catch (e) { console.warn('[lab] chaos', e); }
  try { initXray(); } catch (e) { console.warn('[lab] xray', e); }
  try { initTwists(); } catch (e) { console.warn('[lab] twists', e); }
  try { initSnapshots(); } catch (e) { console.warn('[lab] snapshots', e); }
  try { initChecklist(); } catch (e) { console.warn('[lab] checklist', e); }
  renderReplay(false);
  console.log('[tester-lab] ready');
}

/* ======================================================================
   1. CHAOS SIMULATOR
   Ten bots that join, answer at the same instant, type in chat, leave and
   rejoin. Every move is a real Firebase write plus a read back, timed, so
   the latency figure on screen is the database's, not a fake number.
   All of it lands under tester_lab/chaos/<run>/ so nothing real is touched.
   ====================================================================== */
const BOT_COUNT = 10;
const ROUND_MS = 1100;
const RUN_MS = 60000;

const chaos = {
  running: false,
  runId: null,
  bots: [],
  timer: null,
  stopAt: 0,
  ops: 0,
  ok: 0,
  err: 0,
  latencies: [],
  buckets: [],
  bucket: null,
  startedAt: 0
};

const BOT_STATES = {
  idle: 'مستني',
  joining: 'بيدخل',
  answering: 'بيجاوب',
  typing: 'بيكتب',
  leaving: 'خرج',
  rejoining: 'رجع',
  error: 'خطأ'
};

function initChaos() {
  const wrap = $('tlBots');
  if (!wrap) return;
  wrap.innerHTML = '';
  chaos.bots = [];
  for (let i = 0; i < BOT_COUNT; i++) {
    const bot = { id: i + 1, name: 'Bot #' + (i + 1), state: 'idle', lat: 0, samples: [], ops: 0, errs: 0 };
    const card = document.createElement('div');
    card.className = 'tl-bot';
    card.innerHTML = '<b>' + bot.name + '</b><span class="tl-bot-state">' + BOT_STATES.idle + '</span>' +
      '<span class="tl-bot-lat">-</span><div class="tl-bot-bar"><i></i></div>';
    bot.el = card;
    bot.stateEl = card.querySelector('.tl-bot-state');
    bot.latEl = card.querySelector('.tl-bot-lat');
    bot.barEl = card.querySelector('.tl-bot-bar i');
    wrap.appendChild(card);
    chaos.bots.push(bot);
  }
  $('tlChaosStart').addEventListener('click', () => {
    if (chaos.running) stopChaos(); else startChaos();
  });
  $('tlChaosClean').addEventListener('click', cleanChaos);
  drawChaosChart();
  renderChaosStats();
}

function setBotState(bot, key) {
  bot.state = key;
  bot.el.className = 'tl-bot ' + key;
  bot.stateEl.textContent = BOT_STATES[key] || key;
}

async function timedOp(bot, kind, path, value) {
  const t0 = performance.now();
  try {
    if (kind === 'remove') {
      await remove(ref(db, path));
    } else if (kind === 'push') {
      await push(ref(db, path), value);
    } else {
      await set(ref(db, path), value);
      await get(ref(db, path));
    }
    const ms = performance.now() - t0;
    bot.ops++;
    bot.samples.push(ms);
    if (bot.samples.length > 12) bot.samples.shift();
    bot.lat = median(bot.samples);
    chaos.ops++; chaos.ok++;
    chaos.latencies.push(ms);
    if (chaos.latencies.length > 240) chaos.latencies.shift();
    if (!chaos.bucket) chaos.bucket = { at: Date.now(), ms: [] };
    chaos.bucket.ms.push(ms);
    paintBot(bot);
    return true;
  } catch (e) {
    const ms = performance.now() - t0;
    bot.errs++; bot.ops++;
    chaos.ops++; chaos.err++;
    setBotState(bot, 'error');
    bot.latEl.textContent = Math.round(ms) + 'ms';
    captureError('chaos ' + kind + ' ' + path + ': ' + (e && e.message ? e.message : e), 'chaos');
    return false;
  }
}

function paintBot(bot) {
  bot.latEl.textContent = bot.lat ? Math.round(bot.lat) + 'ms' : '-';
  const w = clamp(bot.lat ? 100 - Math.min(100, bot.lat / 6) : 0, 0, 100);
  bot.barEl.style.width = w + '%';
}

function chaosBase() { return SANDBOX + '/chaos/' + chaos.runId; }

async function botMove(bot, kind) {
  const base = chaosBase();
  const id = 'bot' + bot.id;
  if (kind === 'join') {
    setBotState(bot, 'joining');
    return timedOp(bot, 'set', base + '/presence/' + id, { on: true, ts: Date.now(), bot: bot.name });
  }
  if (kind === 'answer') {
    setBotState(bot, 'answering');
    return timedOp(bot, 'set', base + '/answers/' + id, {
      bot: bot.name, quiz: 'chaos_stress', score: 1 + (bot.id % 9), total: 10, ts: Date.now()
    });
  }
  if (kind === 'typing') {
    setBotState(bot, 'typing');
    return timedOp(bot, 'set', base + '/typing/' + id, { on: true, ts: Date.now() });
  }
  if (kind === 'chat') {
    setBotState(bot, 'typing');
    return timedOp(bot, 'push', base + '/chat', {
      sender: bot.name, text: 'stress ' + Math.random().toString(36).slice(2, 7), time: Date.now(), test: true
    });
  }
  if (kind === 'leave') {
    setBotState(bot, 'leaving');
    await timedOp(bot, 'remove', base + '/presence/' + id, null);
    return timedOp(bot, 'remove', base + '/typing/' + id, null);
  }
  if (kind === 'rejoin') {
    setBotState(bot, 'rejoining');
    return timedOp(bot, 'set', base + '/presence/' + id, { on: true, ts: Date.now(), bot: bot.name, rejoined: true });
  }
  return false;
}

async function chaosRound() {
  if (!chaos.running) return;
  // the whole room moves together: every bot joins on the same tick
  await Promise.all(chaos.bots.map(b => botMove(b, 'join')));
  if (!chaos.running) return;
  // and every bot answers at the same instant, which is the point of the test
  await Promise.all(chaos.bots.map(b => botMove(b, 'answer')));
  if (!chaos.running) return;
  await Promise.all(chaos.bots.map(b => botMove(b, 'typing')));
  if (!chaos.running) return;
  await Promise.all(chaos.bots.map(b => botMove(b, 'chat')));
  if (!chaos.running) return;
  await Promise.all(chaos.bots.map(b => botMove(b, 'leave')));
  if (!chaos.running) return;
  await Promise.all(chaos.bots.map(b => botMove(b, 'rejoin')));
  closeBucket();
  renderChaosStats();
  drawChaosChart();
}

function closeBucket() {
  if (chaos.bucket && chaos.bucket.ms.length) {
    chaos.buckets.push({
      at: chaos.bucket.at,
      med: median(chaos.bucket.ms),
      max: Math.max.apply(null, chaos.bucket.ms),
      n: chaos.bucket.ms.length
    });
    if (chaos.buckets.length > 90) chaos.buckets.shift();
  }
  chaos.bucket = null;
}

async function startChaos() {
  if (chaos.running) return;
  chaos.running = true;
  chaos.runId = String(Date.now());
  chaos.ops = 0; chaos.ok = 0; chaos.err = 0;
  chaos.latencies = []; chaos.buckets = []; chaos.bucket = null;
  chaos.startedAt = Date.now();
  chaos.stopAt = Date.now() + RUN_MS;
  chaos.bots.forEach(b => { b.samples = []; b.lat = 0; b.ops = 0; b.errs = 0; setBotState(b, 'idle'); paintBot(b); });
  const btn = $('tlChaosStart');
  btn.textContent = 'وقّف محاكي الفوضى';
  btn.classList.add('danger');
  $('tlChaosStatus').textContent = 'شغال — ' + BOT_COUNT + ' روبوت على مساحة اختبار';
  clearInterval(chaos.ticker);
  chaos.ticker = setInterval(() => { if (chaos.running) renderChaosStats(); }, 700);
  const loop = async () => {
    if (!chaos.running) return;
    if (Date.now() >= chaos.stopAt) { stopChaos(); return; }
    await chaosRound();
    if (!chaos.running) return;
    chaos.timer = setTimeout(loop, ROUND_MS);
  };
  loop();
}

function stopChaos() {
  if (!chaos.running) return;
  chaos.running = false;
  clearTimeout(chaos.timer);
  clearInterval(chaos.ticker);
  chaos.timer = null;
  closeBucket();
  chaos.bots.forEach(b => { setBotState(b, 'idle'); paintBot(b); });
  const btn = $('tlChaosStart');
  btn.textContent = 'شغّل محاكي الفوضى (' + BOT_COUNT + ' روبوت)';
  btn.classList.remove('danger');
  const secs = Math.round((Date.now() - chaos.startedAt) / 1000);
  $('tlChaosStatus').textContent = 'وقف بعد ' + secs + ' ثانية — ' + chaos.ops + ' عملية';
  renderChaosStats();
  drawChaosChart();
  // presence is left behind on purpose? no: clear it so the sandbox stays tidy
  if (chaos.runId) {
    Promise.all(chaos.bots.map(b => remove(ref(db, chaosBase() + '/presence/bot' + b.id)).catch(() => {})));
  }
  checklistAuto('bots', true);
}

function renderChaosStats() {
  const lat = chaos.latencies.slice(-120);
  const med = median(lat);
  const p = p95(lat);
  const rate = chaos.ops ? Math.round((chaos.ok / chaos.ops) * 100) : 0;
  const secs = chaos.startedAt ? Math.max(1, (Date.now() - chaos.startedAt) / 1000) : 0;
  const perSec = chaos.running && secs ? (chaos.ops / secs) : 0;

  if ($('tlChaosLat')) $('tlChaosLat').innerHTML = (med ? Math.round(med) : 0) + '<small>ms</small>';
  if ($('tlChaosP95')) $('tlChaosP95').textContent = Math.round(p) || 0;
  if ($('tlChaosOps')) $('tlChaosOps').textContent = chaos.ops;
  if ($('tlChaosErr')) $('tlChaosErr').textContent = chaos.err;
  if ($('tlChaosRate')) $('tlChaosRate').textContent = Math.round(perSec);

  const gauge = $('tlGaugeFill');
  if (gauge) {
    const R = 44, C = 2 * Math.PI * R;
    gauge.style.strokeDasharray = (C * (rate / 100)).toFixed(1) + ' ' + C.toFixed(1);
  }
  if ($('tlGaugeNum')) $('tlGaugeNum').textContent = (chaos.ops ? rate : 0) + '%';
}

function drawChaosChart() {
  const cv = $('tlChaosChart');
  if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth || 320;
  const h = 86;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // baseline grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  const data = chaos.buckets.slice(-40);
  const empty = $('tlChaosEmpty');
  if (data.length < 2) {
    if (empty) empty.style.display = 'grid';
    return;
  }
  if (empty) empty.style.display = 'none';

  const maxV = Math.max(10, Math.max.apply(null, data.map(d => d.max)));
  const stepX = w / Math.max(1, data.length - 1);
  const yOf = (v) => h - 4 - (v / maxV) * (h - 10);

  const line = (key, color, width) => {
    ctx.beginPath();
    data.forEach((d, i) => {
      const x = i * stepX;
      const y = yOf(d[key]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
    ctx.stroke();
  };
  line('max', 'rgba(52,211,153,0.35)', 1.4);
  line('med', '#34D399', 2);

  // the newest sample as a dot
  const last = data[data.length - 1];
  ctx.fillStyle = '#A7F3D0';
  ctx.beginPath();
  ctx.arc(w - 1, yOf(last.med), 2.4, 0, Math.PI * 2);
  ctx.fill();
}

async function cleanChaos() {
  const btn = $('tlChaosClean');
  btn.disabled = true;
  btn.textContent = 'بيمسح...';
  try {
    if (chaos.runId) await remove(ref(db, SANDBOX + '/chaos/' + chaos.runId));
    await remove(ref(db, SANDBOX + '/chaos'));
    chaos.buckets = []; chaos.ops = 0; chaos.ok = 0; chaos.err = 0; chaos.latencies = [];
    renderChaosStats(); drawChaosChart();
    $('tlChaosStatus').textContent = 'مساحة الاختبار اتمسحت';
  } catch (e) {
    $('tlChaosStatus').textContent = 'المسح فشل: ' + (e && e.message ? e.message : e);
  }
  btn.disabled = false;
  btn.textContent = 'امسح بيانات الاختبار';
}

window.addEventListener('resize', () => { if (booted) drawChaosChart(); });

/* ======================================================================
   2. UI X-RAY
   Outlines every element on the page with its real box, so an overlap or an
   element pushed off screen shows at once. Works on this page and on any
   site page opened in the preview, since both are same-origin.
   ====================================================================== */
function isOffscreen(it, vw) {
  /* scrolling up and down is normal, so only horizontal overflow counts:
     an element pushed out of the viewport sideways is the bug this finds */
  return (it.x + it.w <= 0) || (it.x >= vw) || (it.x < -1) || (it.x + it.w > vw + 1);
}

const X = {
  on: false,
  collisionsOn: false,
  boxes: true,
  collisions: false,
  res: false,
  fps: false,
  doc: null,
  win: null,
  canvas: null,
  wrap: null,
  raf: 0,
  lastDraw: 0,
  lastScan: 0,
  items: [],
  counts: { elements: 0, offscreen: 0, collisions: 0 },
  fpsVal: 0,
  frameEl: null
};

const PREVIEW_PAGES = [
  'index.html', 'leaderboard.html', 'shop.html', 'profile.html', 'badges.html',
  'comments.html', 'achievements.html', 'quiz.html', 'admin.html'
];

function initXray() {
  fillPreviewPages();
  const master = $('tlXrayOn');
  if (master) master.addEventListener('change', () => setXray(master.checked));
  [['tlXrayBoxes', 'boxes'], ['tlXrayCollisions', 'collisions'], ['tlXrayRes', 'res'], ['tlXrayFps', 'fps']].forEach(([id, key]) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('change', () => {
      X[key] = el.checked;
      if (key === 'collisions') { X.collisionsOn = el.checked; if (!el.checked) X.collisions = []; }
      el.closest('.tl-toggle').classList.toggle('on', el.checked);
      X.lastScan = 0;
      renderXrayStats();
      renderXrayFindings();
    });
  });
  const open = $('tlXrayOpen');
  if (open) open.addEventListener('click', openPreview);
  const close = $('tlPreviewClose');
  if (close) close.addEventListener('click', closePreview);

  X.canvas = $('tlXrayCanvas');
  X.wrap = null;
  X.doc = document;
  X.win = window;
  renderXrayStats();
}

function setXray(on) {
  X.on = !!on;
  if (X.canvas) X.canvas.classList.toggle('on', X.on && X.doc === document);
  if (!X.doc) { X.doc = document; X.win = window; }
  if (X.on) {
    if (!X.raf) X.raf = requestAnimationFrame(xrayLoop);
    X.lastScan = 0;
  } else {
    if (X.raf) cancelAnimationFrame(X.raf);
    X.raf = 0;
    clearXrayCanvas();
  }
  const master = $('tlXrayOn');
  if (master) master.checked = X.on;
  renderXrayStats();
}

function clearXrayCanvas() {
  const cv = X.canvas;
  if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
}

function xrayCanvasForTarget() {
  if (X.doc === document) {
    return { canvas: $('tlXrayCanvas'), host: null };
  }
  const host = X.doc.defaultView.frameElement && X.doc.defaultView.frameElement.parentElement;
  return { canvas: host ? host.querySelector('canvas') : null, host: host };
}

function sizeXrayCanvas() {
  const t = xrayCanvasForTarget();
  const cv = t.canvas;
  if (!cv) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = X.doc === document
    ? { width: window.innerWidth, height: window.innerHeight }
    : { width: cv.parentElement.clientWidth, height: cv.parentElement.clientHeight };
  if (!rect.width || !rect.height) return null;
  cv.width = Math.round(rect.width * dpr);
  cv.height = Math.round(rect.height * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: ctx, w: rect.width, h: rect.height };
}

function depthOf(el) {
  let d = 0, p = el.parentElement;
  while (p && d < 40) { d++; p = p.parentElement; }
  return d;
}

/* the part of an element that is not clipped away by a scrolling or hidden
   ancestor, so a row scrolled out of a list does not count as an overlap */
function visibleRect(el, r) {
  let x = r.left, y = r.top, w = r.width, h = r.height;
  const win = el.ownerDocument.defaultView;
  let p = el.parentElement;
  while (p) {
    const cs = win.getComputedStyle(p);
    if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) {
      const pr = p.getBoundingClientRect();
      const nx = Math.max(x, pr.left), ny = Math.max(y, pr.top);
      const nx2 = Math.min(x + w, pr.right), ny2 = Math.min(y + h, pr.bottom);
      x = nx; y = ny; w = Math.max(0, nx2 - nx); h = Math.max(0, ny2 - ny);
      if (w <= 0 || h <= 0) break;
    }
    p = p.parentElement;
  }
  return { x: x, y: y, w: w, h: h };
}

function scanTarget() {
  const doc = X.doc;
  if (!doc || !doc.body) return [];
  const out = [];
  const all = doc.body.querySelectorAll('*');
  let guard = 0;
  for (let i = 0; i < all.length; i++) {
    if (guard++ > 3000) break;
    const el = all[i];
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
    if (el.classList && (el.classList.contains('tl-xray-canvas') || el.classList.contains('pt-sprite'))) continue;
    const cs = doc.defaultView.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const vis = visibleRect(el, r);
    const pos = cs.position;
    out.push({
      el: el, tag: tag,
      x: r.left, y: r.top, w: r.width, h: r.height,
      vx: vis.x, vy: vis.y, vw: vis.w, vh: vis.h,
      clipped: (vis.w * vis.h) < (r.width * r.height) * 0.55,
      pos: pos,
      depth: depthOf(el),
      area: r.width * r.height,
      leaf: !el.children.length || /^(IMG|BUTTON|A|INPUT|SELECT|TEXTAREA|P|H1|H2|H3|H4|SPAN|LI|LABEL)$/.test(tag)
    });
  }
  return out;
}

function findCollisions(items) {
  const CELL = 90;
  const grid = new Map();
  const cand = items.filter(it => !it.clipped && (it.leaf || it.area < 240000));
  cand.forEach((it, idx) => {
    const x0 = Math.floor(it.vx / CELL), x1 = Math.floor((it.vx + it.vw) / CELL);
    const y0 = Math.floor(it.vy / CELL), y1 = Math.floor((it.vy + it.vh) / CELL);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 80) return; // giant containers are not useful candidates
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const k = gx + ':' + gy;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(it);
      }
    }
  });
  const seen = new Set();
  const hits = [];
  grid.forEach((list) => {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (a.el.parentElement === b.el.parentElement && (a.pos !== 'static' || b.pos !== 'static')) continue;
        const ox = Math.min(a.vx + a.vw, b.vx + b.vw) - Math.max(a.vx, b.vx);
        const oy = Math.min(a.vy + a.vh, b.vy + b.vh) - Math.max(a.vy, b.vy);
        if (ox <= 0 || oy <= 0) continue;
        const area = ox * oy;
        if (area < 20) continue;
        const id = a.el.tagName + Math.round(a.vx) + Math.round(a.vy) + '|' + b.el.tagName + Math.round(b.vx) + Math.round(b.vy);
        if (seen.has(id)) continue;
        seen.add(id);
        hits.push({ a: a, b: b, area: area });
      }
    }
  });
  hits.sort((p, q) => q.area - p.area);
  return hits.slice(0, 40);
}

function sel(el) {
  if (!el || !el.tagName) return '?';
  let s = el.tagName.toLowerCase();
  if (el.id) s += '#' + el.id;
  else if (el.classList && el.classList.length) s += '.' + String(el.classList[0]).split(' ')[0];
  return s;
}

function xrayLoop(ts) {
  if (!X.on) { X.raf = 0; return; }
  const now = ts || performance.now();
  if (X.fps && X.lastDraw) {
    const dt = now - X.lastDraw;
    if (dt > 0) X.fpsVal = Math.round(0.85 * X.fpsVal + 0.15 * (1000 / dt));
  }
  X.lastDraw = now;

  if (!X.lastScan || now - X.lastScan > 450) {
    X.items = scanTarget();
    X.lastScan = now;
    const vw = X.doc === document ? window.innerWidth : X.doc.documentElement.clientWidth;
    X.counts.elements = X.items.length;
    X.counts.offscreen = X.items.filter(it => isOffscreen(it, vw)).length;
    X.collisions = X.collisionsOn ? findCollisions(X.items) : [];
    X.counts.collisions = X.collisions.length;
    renderXrayStats();
    renderXrayFindings();
  }

  const target = sizeXrayCanvas();
  if (target) drawXray(target.ctx, target.w, target.h);
  X.raf = requestAnimationFrame(xrayLoop);
}

function drawXray(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const vw = X.doc === document ? window.innerWidth : X.doc.documentElement.clientWidth;
  const vh = X.doc === document ? window.innerHeight : X.doc.documentElement.clientHeight;

  if (X.res) {
    ctx.strokeStyle = 'rgba(167,139,250,0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(196,181,253,0.9)';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(vw + ' x ' + vh + ' @' + (window.devicePixelRatio || 1) + 'x', 10, 18);
    [390, 768, 1280].forEach(bp => {
      if (bp > vw) return;
      ctx.strokeStyle = 'rgba(167,139,250,0.35)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(bp, 0); ctx.lineTo(bp, h); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(196,181,253,0.8)';
      ctx.fillText(String(bp), bp + 3, h - 6);
    });
  }

  X.items.forEach(it => {
    const off = isOffscreen(it, vw);
    if (!X.boxes && !off) return;
    ctx.strokeStyle = off ? 'rgba(255,209,102,0.95)' : 'rgba(52,211,153,0.34)';
    ctx.lineWidth = off ? 1.6 : 1;
    ctx.strokeRect(Math.round(it.x) + 0.5, Math.round(it.y) + 0.5, Math.round(it.w), Math.round(it.h));
    if (off) {
      ctx.fillStyle = 'rgba(255,209,102,0.16)';
      ctx.fillRect(it.x, it.y, it.w, it.h);
    }
  });

  if (X.collisions) {
    X.collisions.forEach(hit => {
      const x = Math.max(hit.a.x, hit.b.x), y = Math.max(hit.a.y, hit.b.y);
      const x2 = Math.min(hit.a.x + hit.a.w, hit.b.x + hit.b.w);
      const y2 = Math.min(hit.a.y + hit.a.h, hit.b.y + hit.b.h);
      ctx.fillStyle = 'rgba(255,61,94,0.24)';
      ctx.fillRect(x, y, x2 - x, y2 - y);
      ctx.strokeStyle = 'rgba(255,61,94,0.95)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, y, x2 - x, y2 - y);
    });
  }

  if (X.fps) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(w - 74, 6, 66, 22);
    ctx.fillStyle = X.fpsVal >= 50 ? '#6EE7B7' : X.fpsVal >= 30 ? '#FFE3A3' : '#FF9BAE';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('FPS ' + X.fpsVal, w - 12, 21);
  }
  ctx.textAlign = 'left';
}

function renderXrayStats() {
  if ($('tlXrayCount')) $('tlXrayCount').textContent = X.counts.elements;
  if ($('tlXrayOff')) $('tlXrayOff').textContent = X.counts.offscreen;
  if ($('tlXrayHits')) $('tlXrayHits').textContent = X.counts.collisions;
  if ($('tlXrayFpsNum')) $('tlXrayFpsNum').textContent = X.fps ? X.fpsVal : 0;
  if ($('tlXrayState')) {
    $('tlXrayState').textContent = X.on ? (X.doc === document ? 'شغالة على الصفحة دي' : 'شغالة على المعاينة') : 'مقفولة';
  }
}

function renderXrayFindings() {
  const box = $('tlXrayFindings');
  if (!box) return;
  const rows = [];
  if (X.collisionsOn && X.collisions && X.collisions.length) {
    X.collisions.slice(0, 4).forEach(hit => {
      rows.push('<div class="tl-finding bad">تراكب <code>' + esc(sel(hit.a.el)) + '</code> مع <code>' +
        esc(sel(hit.b.el)) + '</code> — ' + Math.round(hit.area) + ' بكسل²</div>');
    });
  }
  const vwNow = X.doc === document ? window.innerWidth : X.doc.documentElement.clientWidth;
  X.items.filter(it => isOffscreen(it, vwNow)).slice(0, 3).forEach(it => {
    rows.push('<div class="tl-finding warn">برة الشاشة <code>' + esc(sel(it.el)) + '</code> عند ' +
      Math.round(it.x) + ',' + Math.round(it.y) + '</div>');
  });
  if (!rows.length) {
    rows.push('<div class="tl-finding">مفيش تراكب ولا عنصر برة الشاشة في المسح الحالي</div>');
  }
  box.innerHTML = rows.join('');
}

/* only pages that answer a real request go in the list: a page that is gone
   from the repo should never appear as an option */
async function fillPreviewPages() {
  const sel = $('tlXrayPage');
  if (!sel) return;
  sel.innerHTML = '<option value="">بيدور على الصفحات...</option>';
  const live = [];
  await Promise.all(PREVIEW_PAGES.map(async (p) => {
    try {
      const r = await fetch(p + '?probe=' + Date.now(), { cache: 'no-store' });
      if (r.ok) live.push(p);
    } catch (e) {}
  }));
  live.sort();
  sel.innerHTML = live.length
    ? live.map(p => '<option value="' + p + '">' + p + '</option>').join('')
    : '<option value="">مفيش صفحة ردت</option>';
}

/* the preview: a real site page in an iframe with the x-ray drawn on top */
function openPreview() {
  const page = ($('tlXrayPage') && $('tlXrayPage').value) || 'index.html';
  const modal = $('tlPreviewModal');
  const frame = $('tlPreviewFrame');
  const cv = $('tlPreviewCanvas');
  if (!modal || !frame) return;
  modal.classList.add('on');
  if ($('tlPreviewName')) $('tlPreviewName').textContent = page;
  frame.src = page + (page.indexOf('?') >= 0 ? '&' : '?') + 'preview=' + Date.now();
  X.wrap = frame.parentElement;
  frame.onload = () => {
    try {
      const d = frame.contentDocument;
      if (!d) return;
      X.doc = d;
      X.win = frame.contentWindow;
      d.addEventListener('pointerdown', (e) => {
        const t = e.target;
        let label = 'frame:' + nodeLabel(t);
        pushTap(label, e.clientX, e.clientY);
      }, true);
      d.addEventListener('scroll', () => { X.lastScan = 0; }, true);
      X.lastScan = 0;
      X.on = true;
      const master = $('tlXrayOn');
      if (master) master.checked = true;
      if (!X.raf) X.raf = requestAnimationFrame(xrayLoop);
      renderXrayStats();
    } catch (e) {
      captureError('preview x-ray: ' + (e && e.message ? e.message : e), 'xray');
    }
  };
}

function closePreview() {
  const modal = $('tlPreviewModal');
  const frame = $('tlPreviewFrame');
  if (modal) modal.classList.remove('on');
  if (frame) frame.src = 'about:blank';
  X.doc = document;
  X.win = window;
  X.wrap = null;
  X.lastScan = 0;
  renderXrayStats();
}

/* ======================================================================
   3. PLOT TWIST FORCE INJECTOR
   The quiz engine (quiz-core.js) has three twists: reverse, allin and the
   visual earthquake. This fires each one on the page, with the same overlay,
   the same animation and the site's own sound file, and records whether the
   animation really ran. The list also checks the live quiz-core.js so a
   twist that disappeared from the build shows up as missing.
   ====================================================================== */
const TWISTS = [
  {
    key: 'reverse',
    name: 'المنطق اتقلب',
    tag: 'سؤال واحد',
    what: 'الإجابة الغلط هي اللي بتكسب، والصح بتخسر نقطة.',
    title: 'المنطق اتقلب!',
    text: 'السؤال ده معكوس: الإجابة الغلط هي اللي بتكسب، والصح هيخسرك نقطة.',
    effect: 'flash',
    sound: 'twist',
    mark: "twistType = 'reverse'"
  },
  {
    key: 'allin',
    name: 'كل نقطك على الطاولة',
    tag: 'آخر سؤال',
    what: 'رهان على نص النقط: صح تكسبهم زيادة، غلط تخسرهم.',
    title: 'كل نقطك على الطاولة!',
    text: 'السؤال الأخير: جاوب صح وهتكسب نص نقطك زيادة. تغلط، والموقع يبلعهم.',
    effect: 'flash',
    sound: 'twist',
    mark: "twistType = 'allin'"
  },
  {
    key: 'glitch',
    name: 'الزلزال البصري',
    tag: '٦ ثواني',
    what: 'الشاشة بتتشقلب ست ثواني والسؤال بيفضل مقروء.',
    title: 'الزلزال البصري!',
    text: 'الشاشة هتتشقلب ٦ ثواني. اقرأ وانت ثابت لو قدرت.',
    effect: 'quake',
    sound: 'glitch',
    mark: "twistType = 'glitch'"
  }
];

const T = { fired: {}, busy: false, log: [], code: null, codeChecked: false };

function initTwists() {
  const list = $('tlTwistList');
  if (!list) return;
  list.innerHTML = TWISTS.map(tw => (
    '<div class="tl-twist" data-twist="' + tw.key + '">' +
      '<div class="tl-twist-main">' +
        '<b>' + esc(tw.name) + ' <span style="color:var(--pt-muted);font-weight:800">— ' + esc(tw.tag) + '</span></b>' +
        '<small>' + esc(tw.what) + '</small>' +
        '<span class="tl-twist-flag" data-flag="' + tw.key + '">' + ico('pt-ico-clock') + ' بيتحقق من الكود</span>' +
      '</div>' +
      '<button class="tl-btn small tl-twist-fire" data-fire="' + tw.key + '">' + ico('pt-ico-zap') + 'احقن</button>' +
    '</div>'
  )).join('');
  list.querySelectorAll('[data-fire]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tw = TWISTS.find(t => t.key === btn.getAttribute('data-fire'));
      if (tw) fireTwist(tw);
    });
  });
  const all = $('tlTwistAll');
  if (all) all.addEventListener('click', fireAllTwists);
  renderTwistProgress();
  checkTwistCode();
}

async function checkTwistCode() {
  try {
    const res = await fetch('quiz-core.js?' + Date.now());
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const src = await res.text();
    T.code = src;
    T.codeChecked = true;
    TWISTS.forEach(tw => {
      const ok = src.indexOf(tw.mark) >= 0;
      const flag = document.querySelector('[data-flag="' + tw.key + '"]');
      if (!flag) return;
      flag.className = 'tl-twist-flag' + (ok ? '' : ' miss');
      flag.innerHTML = ico(ok ? 'pt-ico-check' : 'pt-ico-x') + (ok ? ' موجود في quiz-core.js' : ' مش موجود في الكود الحالي');
    });
    if ($('tlTwistCount')) {
      const found = TWISTS.filter(tw => src.indexOf(tw.mark) >= 0).length;
      $('tlTwistCount').textContent = found + ' / ' + TWISTS.length;
    }
  } catch (e) {
    if ($('tlTwistCount')) $('tlTwistCount').textContent = 'الكود مش متاح';
    captureError('twist code check: ' + (e && e.message ? e.message : e), 'twist');
  }
}

/* the twist sounds are cues from the site's sound engine
   (assets/ui/pt-sfx.js): the same family as every other click, no files */
function playTwistSound(name) {
  try {
    if (window.ptSound && typeof window.ptSound.isMuted === 'function' && window.ptSound.isMuted()) return 'مكتوم';
    if (!window.ptSfx || !window.ptSfx.play(name)) return 'فشل';
    return 'شغال';
  } catch (e) {
    return 'فشل';
  }
}

function fireTwist(tw) {
  return new Promise((resolve) => {
    if (T.busy) { resolve(false); return; }
    T.busy = true;
    const sound = playTwistSound(tw.sound);
    const ov = document.createElement('div');
    ov.className = 'tl-twist-overlay ' + (tw.effect === 'quake' ? 'tl-quake' : 'tl-flash');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="tl-twist-sub">PLOT TWIST</div><h1>' + esc(tw.title) + '</h1>' +
      '<p>' + esc(tw.text) + '</p><button class="tl-twist-dismiss" type="button">كمل</button>';
    document.body.appendChild(ov);

    let glitchTimer = 0;
    const shakeTarget = document.querySelector('.tl-lab') || document.body;
    if (tw.effect === 'quake') {
      /* quiz-core shakes the play screen, never the body: a transformed body
         turns the fixed overlay into a body-relative box and drags it away */
      shakeTarget.classList.add('pt-glitch');
      glitchTimer = setTimeout(() => shakeTarget.classList.remove('pt-glitch'), 6000);
    }

    const started = performance.now();
    let frames = 0;
    let raf = 0;
    const countFrame = () => { frames++; raf = requestAnimationFrame(countFrame); };
    raf = requestAnimationFrame(countFrame);

    let animations = 0;
    setTimeout(() => {
      try {
        if (ov.getAnimations) animations = ov.getAnimations({ subtree: true }).length;
      } catch (e) { animations = 0; }
    }, 120);

    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(glitchTimer);
      clearTimeout(autoClose);
      shakeTarget.classList.remove('pt-glitch');
      const ms = Math.round(performance.now() - started);
      const fps = ms > 0 ? Math.round((frames / ms) * 1000) : 0;
      if (ov.parentNode) ov.remove();
      T.fired[tw.key] = { at: Date.now(), ms: ms, fps: fps, animations: animations, sound: sound };
      T.log.unshift({ key: tw.key, name: tw.name, ms: ms, fps: fps, animations: animations, sound: sound, at: Date.now() });
      if (T.log.length > 12) T.log.pop();
      T.busy = false;
      renderTwistProgress();
      renderTwistLog();
      resolve(true);
    };

    ov.querySelector('.tl-twist-dismiss').addEventListener('click', finish, { once: true });
    const autoClose = setTimeout(finish, tw.effect === 'quake' ? 6500 : 3600);
  });
}

async function fireAllTwists() {
  if (T.busy) return;
  const btn = $('tlTwistAll');
  if (btn) btn.disabled = true;
  for (const tw of TWISTS) {
    await fireTwist(tw);
    await new Promise(r => setTimeout(r, 700));
  }
  if (btn) btn.disabled = false;
  checklistAuto('twists', Object.keys(T.fired).length >= TWISTS.length);
}

function renderTwistProgress() {
  const done = Object.keys(T.fired).length;
  const bar = $('tlTwistBar');
  if (bar) bar.style.width = Math.round((done / TWISTS.length) * 100) + '%';
  if ($('tlTwistProgressText')) $('tlTwistProgressText').textContent = done + ' / ' + TWISTS.length;
  TWISTS.forEach(tw => {
    const row = document.querySelector('[data-twist="' + tw.key + '"]');
    if (row) row.classList.toggle('done', !!T.fired[tw.key]);
  });
  checklistAuto('twists', done >= TWISTS.length);
}

function renderTwistLog() {
  const box = $('tlTwistLog');
  if (!box) return;
  if (!T.log.length) { box.innerHTML = '<div class="tl-empty">لسه مفيش حبكة اتحقنت في الجلسة دي</div>'; return; }
  box.innerHTML = T.log.map(l => (
    '<div><b>' + esc(l.name) + '</b> — ' + (l.ms / 1000).toFixed(1) + ' ثانية، ' + l.fps + ' إطار/ث، ' +
    (l.animations || 0) + ' أنيميشن، الصوت ' + esc(l.sound) + ' — ' + hms(l.at) + '</div>'
  )).join('');
}

/* ======================================================================
   4. ONE-CLICK BUG SNAPSHOT
   Screen + page + viewport + browser + last console error + the taps that
   led there, stored in one press. The image comes from html2canvas when the
   CDN answers, and from an in-page SVG render when it does not, so the
   button never silently does nothing.
   ====================================================================== */
const SNAPS = { list: [], h2c: null, h2cTried: false, busy: false };

function browserName() {
  const ua = navigator.userAgent;
  const m = ua.match(/(Edg|OPR|Chrome|Firefox|Safari)\/([\d.]+)/);
  if (!m) return 'متصفح غير معروف';
  const name = { Edg: 'Edge', OPR: 'Opera', Chrome: 'Chrome', Firefox: 'Firefox', Safari: 'Safari' }[m[1]] || m[1];
  return name + ' ' + m[2].split('.')[0];
}

function loadHtml2Canvas() {
  if (SNAPS.h2c) return Promise.resolve(SNAPS.h2c);
  if (SNAPS.h2cTried) return Promise.resolve(null);
  SNAPS.h2cTried = true;
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.async = true;
    s.onload = () => { SNAPS.h2c = window.html2canvas || null; resolve(SNAPS.h2c); };
    s.onerror = () => resolve(null);
    setTimeout(() => resolve(SNAPS.h2c || null), 6000);
    document.head.appendChild(s);
  });
}

function snapshotBySvg() {
  return new Promise((resolve) => {
    try {
      const w = window.innerWidth, h = window.innerHeight;
      const clone = document.documentElement.cloneNode(true);
      clone.querySelectorAll('script, .tl-xray-canvas, .tl-twist-overlay, .tl-preview-modal').forEach(n => n.remove());
      inlineComputedStyles(document.documentElement, clone);
      clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      const body = clone.querySelector('body');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
        '<foreignObject width="100%" height="100%">' + new XMLSerializer().serializeToString(body) + '</foreignObject></svg>';
      const img = new Image();
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#0B0D14'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = () => resolve(null);
      img.src = url;
    } catch (e) { resolve(null); }
  });
}

const STYLE_KEYS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'margin', 'padding',
  'border', 'border-radius', 'background', 'background-color', 'background-image', 'background-size', 'background-position',
  'color', 'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'letter-spacing', 'text-transform',
  'flex', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'gap', 'grid-template-columns', 'grid-template-rows',
  'box-shadow', 'opacity', 'transform', 'overflow', 'overflow-x', 'overflow-y', 'z-index', 'white-space', 'text-overflow',
  'object-fit', 'direction', 'list-style', 'border-collapse', 'border-width', 'border-style', 'border-color', 'vertical-align'];

function inlineComputedStyles(srcRoot, dstRoot) {
  const srcAll = [srcRoot].concat(Array.prototype.slice.call(srcRoot.querySelectorAll('*')));
  const dstAll = [dstRoot].concat(Array.prototype.slice.call(dstRoot.querySelectorAll('*')));
  const n = Math.min(srcAll.length, dstAll.length);
  for (let i = 0; i < n; i++) {
    const cs = window.getComputedStyle(srcAll[i]);
    let css = '';
    for (let k = 0; k < STYLE_KEYS.length; k++) {
      const prop = STYLE_KEYS[k];
      const v = cs.getPropertyValue(prop);
      if (v) css += prop + ':' + v + ';';
    }
    try { dstAll[i].setAttribute('style', css); } catch (e) {}
    if (srcAll[i].tagName === 'IMG' && srcAll[i].src && srcAll[i].src.indexOf('data:') !== 0) {
      try { dstAll[i].setAttribute('src', srcAll[i].src); } catch (e) {}
    }
  }
}

async function grabScreen() {
  const h2c = await loadHtml2Canvas();
  if (h2c) {
    try {
      const vw = window.innerWidth, vh = window.innerHeight;
      const canvas = await h2c(document.body, {
        backgroundColor: '#0B0D14',
        scale: Math.min(1, 1000 / Math.max(1, vw)),
        logging: false,
        useCORS: true,
        x: window.scrollX,
        y: window.scrollY,
        width: vw,
        height: vh,
        windowWidth: vw,
        windowHeight: vh,
        scrollX: 0,
        scrollY: 0
      });
      return { image: canvas.toDataURL('image/jpeg', 0.72), method: 'html2canvas' };
    } catch (e) {
      captureError('html2canvas: ' + (e && e.message ? e.message : e), 'snapshot');
    }
  }
  const img = await snapshotBySvg();
  return img ? { image: img, method: 'svg' } : { image: '', method: 'none' };
}

function currentPageName() {
  const f = location.pathname.split('/').pop();
  return f || 'index.html';
}

async function takeSnapshot(kind) {
  if (SNAPS.busy) return;
  SNAPS.busy = true;
  const btn = $('tlSnapBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'بيلقط...'; }
  try {
    const shot = await grabScreen();
    const err = state.lastError;
    const entry = {
      at: Date.now(),
      user: USER || 'tester',
      kind: kind || 'manual',
      page: currentPageName(),
      url: location.href,
      title: document.title,
      vw: window.innerWidth,
      vh: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
      browser: browserName(),
      ua: navigator.userAgent,
      error: err ? err.message : '',
      errorSource: err ? err.source : '',
      trail: (err ? err.trail : trail.slice(-15)).map(t => ({ t: t.t, label: t.label })),
      image: shot.image,
      method: shot.method
    };
    SNAPS.list.unshift(entry);
    if (SNAPS.list.length > 8) SNAPS.list.pop();
    renderSnaps();
    renderSnapMeta(entry);
    try {
      await push(ref(db, SANDBOX + '/snapshots'), entry);
    } catch (e) {
      captureError('snapshot save: ' + (e && e.message ? e.message : e), 'snapshot');
    }
    checklistAuto('snapshot', true);
    if (btn) btn.textContent = 'اتحفظت لقطة ' + hms(entry.at);
  } catch (e) {
    captureError('snapshot: ' + (e && e.message ? e.message : e), 'snapshot');
  }
  SNAPS.busy = false;
  setTimeout(() => {
    if (btn) { btn.disabled = false; btn.textContent = 'لقطة خطأ بنقرة واحدة'; }
  }, 2200);
}

function renderSnapMeta(entry) {
  const box = $('tlSnapMeta');
  if (!box) return;
  const rows = [
    ['الصفحة', entry ? entry.page : currentPageName()],
    ['المقاس', entry ? entry.vw + 'x' + entry.vh : window.innerWidth + 'x' + window.innerHeight],
    ['المتصفح', entry ? entry.browser : browserName()],
    ['آخر خطأ', entry && entry.error ? entry.error.slice(0, 46) : 'مفيش خطأ مسجل'],
    ['الضغطة الأخيرة', entry && entry.trail.length ? entry.trail[entry.trail.length - 1].label.slice(0, 34) : 'مفيش'],
    ['طريقة الصورة', entry ? (entry.method === 'html2canvas' ? 'لقطة حقيقية' : entry.method === 'svg' ? 'رسم SVG' : 'من غير صورة') : '-']
  ];
  box.innerHTML = rows.map(r => '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('');
}

function renderSnaps() {
  const box = $('tlSnaps');
  if (!box) return;
  if (!SNAPS.list.length) { box.innerHTML = '<div class="tl-empty" style="grid-column:1/-1">مفيش لقطات محفوظة لسه</div>'; return; }
  box.innerHTML = SNAPS.list.map((s, i) => (
    '<div class="tl-snap-card">' +
      (s.image ? '<img alt="snapshot" src="' + s.image + '">' : '<div style="height:62px;display:grid;place-items:center;color:#98A0B8;font-size:9px">مفيش صورة</div>') +
      '<div class="tl-snap-body"><b>' + esc(s.page) + '</b><small>' + s.vw + 'x' + s.vh + ' · ' + hms(s.at) + '</small>' +
      '<div class="tl-snap-tools"><button data-dl="' + i + '">تنزيل</button><button data-copy="' + i + '">نسخ</button></div></div>' +
    '</div>'
  )).join('');
  box.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
    const s = SNAPS.list[Number(b.getAttribute('data-dl'))];
    if (!s || !s.image) return;
    const a = document.createElement('a');
    a.href = s.image;
    a.download = 'snapshot-' + s.page.replace(/[^\w.-]/g, '_') + '-' + s.at + '.jpg';
    a.click();
  }));
  box.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const s = SNAPS.list[Number(b.getAttribute('data-copy'))];
    if (!s) return;
    const data = { page: s.page, url: s.url, viewport: s.vw + 'x' + s.vh, dpr: s.dpr, browser: s.browser, error: s.error, trail: s.trail, at: new Date(s.at).toISOString() };
    const text = JSON.stringify(data, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
  }));
}

async function loadSnapshots() {
  try {
    const snap = await get(query(ref(db, SANDBOX + '/snapshots'), limitToLast(8)));
    const val = snap.val() || {};
    const rows = Object.keys(val).map(k => val[k]).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (rows.length) {
      SNAPS.list = rows.slice(0, 8);
      renderSnaps();
      renderSnapMeta(rows[0]);
      checklistAuto('snapshot', true);
    } else {
      renderSnaps();
      renderSnapMeta(null);
    }
  } catch (e) {
    renderSnaps();
    renderSnapMeta(null);
  }
}

function initSnapshots() {
  const btn = $('tlSnapBtn');
  if (btn) btn.addEventListener('click', () => takeSnapshot('manual'));
  const test = $('tlSnapTest');
  if (test) test.addEventListener('click', () => {
    console.error('خطأ تجريبي من لوحة التستر — للتأكد إن اللقطة والسجل بيلتقطوا');
    pushTap('زر الخطأ التجريبي', 0, 0);
    takeSnapshot('test');
  });
  renderSnapMeta(null);
  loadSnapshots();
}

/* ======================================================================
   6. RELEASE READINESS CHECKLIST
   A per-release list. Manual items are ticked by the tester; the four live
   items are answered by the database and the site itself, so the percentage
   is never a number someone typed. The report button sends the result to the
   owner through the same owner_inbox the managers already use.
   ====================================================================== */
const CHECKS = [
  { id: 'guest', label: 'جرّبت الدخول كضيف من غير حساب', hint: 'index.html — وضع الضيف' },
  { id: 'shared', label: 'فتحت لينك مشترك أو لينك تحدي', hint: 'quiz.html?ch=... أو لينك غرفة' },
  { id: 'quiz', label: 'لعبت كويز كامل لآخر سؤال', hint: 'من أول سؤال لحد شاشة النتيجة' },
  { id: 'sound', label: 'الصوت شغال وزرار الكتم بيقفله', hint: 'assets/ui/pt-sound.js' },
  { id: 'mobile', label: 'جرّبت على مقاس موبايل ٣٩٠×٨٤٤', hint: 'نفس الصفحة بمقاس تليفون' },
  { id: 'twists', label: 'حقنت التلات حبكات', hint: 'من حاقن الحبكات فوق', auto: true },
  { id: 'bots', label: 'شغّلت محاكي الفوضى', hint: 'عملية واحدة على الأقل', auto: true },
  { id: 'snapshot', label: 'فيه لقطة خطأ محفوظة', hint: 'من زرار اللقطة', auto: true },
  { id: 'firebase', label: 'Firebase بترد بسرعة', hint: 'قراءة حقيقية من الداتابيز', auto: true },
  { id: 'pages', label: 'الصفحات الأساسية بتفتح', hint: 'index / tester / quiz / leaderboard', auto: true }
];

const CK = {
  release: '',
  ticks: {},
  auto: { twists: false, bots: false, snapshot: false, firebase: false, pages: false },
  probeMs: 0,
  pagesOk: 0,
  lastReport: null,
  saving: false
};

function releaseKey(rel) {
  return String(rel || '').replace(/[.#$\[\]\/\s]/g, '_').slice(0, 40) || 'default';
}

function defaultRelease() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return 'v-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function initChecklist() {
  const rel = $('tlRelease');
  if (rel) {
    CK.release = rel.value || defaultRelease();
    rel.value = CK.release;
    rel.addEventListener('change', () => { CK.release = rel.value.trim() || defaultRelease(); rel.value = CK.release; loadChecklist(); });
  } else {
    CK.release = defaultRelease();
  }
  renderChecks();
  loadChecklist();
  probeFirebase();
  probePages();
  const send = $('tlReportSend');
  if (send) send.addEventListener('click', sendReport);
  wireLabNav();
}

function renderChecks() {
  const box = $('tlChecks');
  if (!box) return;
  box.innerHTML = CHECKS.map(c => {
    const on = c.auto ? !!CK.auto[c.id] : !!CK.ticks[c.id];
    return '<div class="tl-check' + (on ? ' on' : '') + (c.auto ? ' auto' : '') + '" data-check="' + c.id + '"' +
      (c.auto ? '' : ' role="checkbox" tabindex="0" aria-checked="' + (on ? 'true' : 'false') + '"') + '>' +
      (c.auto ? '<span class="tl-auto-dot"></span>' : '<input type="checkbox"' + (on ? ' checked' : '') + ' data-tick="' + c.id + '">') +
      '<span class="tl-check-text"><b>' + esc(c.label) + '</b><small>' + esc(c.hint) + '</small></span>' +
    '</div>';
  }).join('');
  box.querySelectorAll('.tl-check').forEach(row => {
    const id = row.getAttribute('data-check');
    const def = CHECKS.find(c => c.id === id);
    if (!def || def.auto) return;
    const toggle = () => {
      CK.ticks[id] = !CK.ticks[id];
      saveChecklist();
      renderChecks();
      renderCheckPercent();
    };
    row.addEventListener('click', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      toggle();
    });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
    const inp = row.querySelector('input[data-tick]');
    if (inp) inp.addEventListener('change', () => {
      CK.ticks[id] = inp.checked;
      saveChecklist();
      renderChecks();
      renderCheckPercent();
    });
  });
  renderCheckPercent();
}

function checkDone() {
  let done = 0;
  CHECKS.forEach(c => { if (c.auto ? CK.auto[c.id] : CK.ticks[c.id]) done++; });
  return done;
}

function renderCheckPercent() {
  const total = CHECKS.length;
  const done = checkDone();
  const pct = Math.round((done / total) * 100);
  if ($('tlCheckPct')) $('tlCheckPct').textContent = pct + '%';
  if ($('tlCheckBar')) $('tlCheckBar').style.width = pct + '%';
  if ($('tlCheckCount')) $('tlCheckCount').textContent = done + '/' + total;
  const send = $('tlReportSend');
  if (send) send.disabled = done === 0;
}

function checklistAuto(id, value) {
  if (!(id in CK.auto)) return;
  if (CK.auto[id] === value) return;
  CK.auto[id] = value;
  if (booted && $('tlChecks')) { renderChecks(); }
}

async function saveChecklist() {
  if (CK.saving) return;
  CK.saving = true;
  try {
    await set(ref(db, SANDBOX + '/checklist/' + releaseKey(CK.release)), {
      release: CK.release, ticks: CK.ticks, user: USER || 'tester', at: Date.now()
    });
  } catch (e) {
    /* the ticks still live in localStorage below, so a denied write is not fatal */
  }
  try {
    localStorage.setItem('tester_lab_checklist_' + releaseKey(CK.release), JSON.stringify(CK.ticks));
  } catch (e) {}
  CK.saving = false;
}

async function loadChecklist() {
  let ticks = null;
  try {
    const snap = await get(ref(db, SANDBOX + '/checklist/' + releaseKey(CK.release)));
    if (snap.exists()) ticks = snap.val().ticks || null;
  } catch (e) {}
  if (!ticks) {
    try { ticks = JSON.parse(localStorage.getItem('tester_lab_checklist_' + releaseKey(CK.release)) || 'null'); } catch (e) { ticks = null; }
  }
  CK.ticks = ticks || {};
  renderChecks();
  if ($('tlReleaseState')) {
    $('tlReleaseState').textContent = 'إصدار ' + CK.release + (ticks ? ' — محفوظ' : ' — جديد');
  }
}

async function probeFirebase() {
  try {
    const t0 = performance.now();
    await get(ref(db, 'usernames'));
    CK.probeMs = Math.round(performance.now() - t0);
    checklistAuto('firebase', CK.probeMs < 900);
  } catch (e) {
    CK.probeMs = -1;
    checklistAuto('firebase', false);
  }
  if ($('tlProbe')) $('tlProbe').textContent = CK.probeMs > 0 ? CK.probeMs + 'ms' : 'فشل';
}

async function probePages() {
  const pages = ['index.html', 'tester.html', 'quiz.html', 'leaderboard.html'];
  let ok = 0;
  for (const p of pages) {
    try {
      const res = await fetch(p + '?probe=' + Date.now(), { cache: 'no-store' });
      if (res.ok) ok++;
    } catch (e) {}
  }
  CK.pagesOk = ok;
  checklistAuto('pages', ok === pages.length);
  if ($('tlPagesProbe')) $('tlPagesProbe').textContent = ok + ' / ' + pages.length;
}

async function findOwner() {
  try {
    const snap = await get(ref(db, 'roles/users'));
    const roles = snap.val() || {};
    const names = Object.keys(roles);
    const isOwner = (v) => (window.NFRoles && window.NFRoles.isOwner) ? window.NFRoles.isOwner(v) : /owner/i.test(String(v || ''));
    const owner = names.find(n => isOwner(roles[n]));
    return owner || '';
  } catch (e) { return ''; }
}

async function sendReport() {
  const btn = $('tlReportSend');
  if (btn) { btn.disabled = true; btn.textContent = 'بيبعت...'; }
  const total = CHECKS.length;
  const done = checkDone();
  const pct = Math.round((done / total) * 100);
  const lines = CHECKS.map(c => {
    const on = c.auto ? !!CK.auto[c.id] : !!CK.ticks[c.id];
    return (on ? '[تم] ' : '[لسه] ') + c.label + (c.auto ? ' (فحص تلقائي)' : '');
  });
  const text = 'تقرير جاهزية ' + CK.release + ' — ' + pct + '% (' + done + '/' + total + ')\n' +
    lines.join('\n') +
    '\nFirebase: ' + (CK.probeMs > 0 ? CK.probeMs + 'ms' : 'فشل') +
    '\nالصفحات: ' + CK.pagesOk + '/4' +
    '\nاللي بعته: ' + (USER || 'tester') + ' — ' + hms(Date.now());
  const report = {
    release: CK.release, percent: pct, done: done, total: total,
    checks: CHECKS.map(c => ({ id: c.id, label: c.label, on: c.auto ? !!CK.auto[c.id] : !!CK.ticks[c.id], auto: !!c.auto })),
    probeMs: CK.probeMs, pagesOk: CK.pagesOk,
    user: USER || 'tester', at: Date.now(), text: text
  };
  let sent = 0;
  try {
    await push(ref(db, SANDBOX + '/reports'), report);
    sent++;
  } catch (e) { captureError('report save: ' + (e && e.message ? e.message : e), 'report'); }
  try {
    await push(ref(db, 'messages/owner_inbox'), { from: 'Tester: ' + (USER || 'tester'), text: text, time: Date.now() });
    sent++;
  } catch (e) { captureError('report inbox: ' + (e && e.message ? e.message : e), 'report'); }
  try {
    const owner = await findOwner();
    if (owner) {
      await push(ref(db, 'user_notifications/' + owner.toLowerCase()), {
        title: 'تقرير جاهزية ' + CK.release,
        message: pct + '% (' + done + '/' + total + ') من قائمة الاختبار',
        type: 'info', time: Date.now(), read: false
      });
      sent++;
    }
  } catch (e) { captureError('report notify: ' + (e && e.message ? e.message : e), 'report'); }

  CK.lastReport = { at: Date.now(), pct: pct, sent: sent };
  if ($('tlReportState')) {
    $('tlReportState').textContent = sent
      ? 'اتبعت للاونر ' + hms(Date.now()) + ' — ' + pct + '%'
      : 'الإرسال فشل — الصلاحيات ممنوعة على النودز دي';
  }
  if (btn) { btn.disabled = false; btn.textContent = 'اعتماد الإصدار وإرسال التقرير'; }
}

function wireLabNav() {
  document.querySelectorAll('[data-labnav]').forEach(chip => {
    chip.addEventListener('click', () => {
      const target = $(chip.getAttribute('data-labnav'));
      document.querySelectorAll('[data-labnav]').forEach(c => c.classList.remove('on'));
      chip.classList.add('on');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ======================================================================
   5. ACTION REPLAY (rendering)
   ====================================================================== */
let replayQueued = false;
function scheduleReplayRender() {
  if (replayQueued) return;
  replayQueued = true;
  requestAnimationFrame(() => { replayQueued = false; renderReplay(); });
}

function renderReplay() {
  const box = $('tlReplay');
  if (!box) return;
  const err = state.lastError;
  const rows = err ? err.trail.slice(-15) : trail.slice(-15);
  const head = $('tlReplayTitle');
  const n = rows.length;
  const plural = n === 1 ? 'ضغطة واحدة' : n === 2 ? 'ضغطتين' : (n + ' ضغطات');
  if (head) head.textContent = err ? 'آخر ' + plural + ' قبل الخطأ' : 'آخر ' + plural;
  const errLine = $('tlReplayErr');
  if (errLine) {
    errLine.textContent = err ? err.message : 'مفيش خطأ مسجل — السجل بيتحدث مع كل ضغطة';
    errLine.className = 'tl-note' + (err ? '' : '');
    errLine.style.color = err ? '#FF9BAE' : '';
  }
  if (!rows.length) {
    box.innerHTML = '<div class="tl-empty">اضغط أي حاجة في الصفحة والسجل هيمتلي لوحده</div>';
    return;
  }
  const refTime = err ? err.at : (rows[rows.length - 1].t || Date.now());
  box.innerHTML = rows.slice().reverse().map(r => {
    const delta = Math.max(0, refTime - r.t);
    return '<div class="tl-tap' + (err ? ' err' : '') + '">' +
      '<span class="tl-tap-t">' + hms(r.t) + '</span>' +
      '<span class="tl-tap-w">' + esc(r.label) + '</span>' +
      '<span class="tl-tap-ms">-' + (delta / 1000).toFixed(1) + 's</span>' +
    '</div>';
  }).join('');
}

/* ---------- expose a couple of hooks for the page's own buttons ------- */
window.tlLab = {
  snapshot: () => takeSnapshot('manual'),
  chaos: startChaos,
  stopChaos: stopChaos,
  state: () => ({ chaos: { ops: chaos.ops, err: chaos.err }, twists: Object.keys(T.fired), snaps: SNAPS.list.length })
};
