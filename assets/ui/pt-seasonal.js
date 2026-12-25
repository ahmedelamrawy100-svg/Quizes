/* ==========================================================================
 BOSS RUSH — Living Worlds · seasonal theme engine (assets/ui/pt-seasonal.js)

 One job: work out which seasonal theme should be on right now, and put it on.
 It reads everything from assets/data/seasonal-themes.json — the themes, the
 components they point at, the display windows and the official Hijri dates.
 There is no Hijri arithmetic in this file: a Hijri occasion is only live when
 the admin table holds a date for it.

 Order of precedence, exactly as the brief states it:
   1. manual activation   — this browser only, set from the Seasonal Theme
                            Manager for testing. Never visible to visitors.
   2. active occasion     — overlapping occasions are settled by "priority"
                            (higher wins, then the later start).
   3. the current season  — fixed calendar dates, never the browser's zone
                            beyond turning "now" into a local date.
   4. nothing             — the page keeps the player's own base theme.

 The engine never writes a date and never writes to the database. It only
 reads the calendar; the manager is the only thing that saves one.

 Loaded by theme-engine.js, so every page that already has a theme has the
 calendar too. Exposes window.PTCalendar for the manager and for debugging.
 ========================================================================== */

/* resolved from this module, so the engine works from any page depth */
const DATA_URL = new URL('../data/seasonal-themes.json', import.meta.url).href;
const CSS_URL = new URL('./pt-seasonal.css', import.meta.url).href;

/* The Seasonal Theme Manager saves here. site_settings is already public-read
   on this site (index.html reads siteName from it), so a plain REST read needs
   no SDK and no auth — and the shipped JSON file is the fallback, so the site
   still has a calendar if the node is missing or the read fails. */
/* The winter family's dates live in one shared file, written by the owner of
   assets/ui/pt-season.js (the atmosphere layer). The calendar reads it and
   never keeps a second copy: if the file is missing, those three themes are
   simply inactive and the manager says so. */
const SEASON_WINDOWS_URL = new URL('../data/season-windows.json', import.meta.url).href;
let sharedWindows = null;

const DB_CALENDAR = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com/site_settings/livingWorlds.json';
const CACHE_KEY = 'pt_season_calendar_cache';
const CACHE_TTL = 10 * 60 * 1000;
const MANUAL_KEY = 'pt_season_manual_v1';   /* manual activation, this browser */
const LOG_KEY = 'pt_season_log_v1';         /* themes this browser has shown */
const DAY = 86400000;

/* ── small date helpers (local dates, noon-anchored so DST cannot shift a day) */
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function parseMD(md, year) {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(String(md || '').trim());
  if (!m) return null;
  const month = Number(m[1]) - 1;
  const day = Number(m[2]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return new Date(year, month, day, 12);
}

function parseISO(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
}

function daysBetween(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY);
}

/* ── the window a theme occupies in one year (solar) or one Hijri row ────── */
/* The atmosphere layer writes one shape:
     { "windows": [ { "id": "newyear", "from": "1231", "to": "0102" }, … ] }
   from/to are MMDD strings and the ORDER OF THE ARRAY IS PRECEDENCE: the first
   window that covers today wins, whatever priority the calendar carries. The
   reader below also accepts {from:"12-01"}, {from:1201} and an object keyed by
   id, so a shape change on their side cannot silently switch the layer off. */
function mdFrom(value) {
  if (value == null) return null;
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str.slice(5);
  if (/^\d{1,2}-\d{1,2}$/.test(str)) {
    const [m, d] = str.split('-');
    return String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  if (/^\d{3,4}$/.test(str)) {
    const four = str.padStart(4, '0');
    return four.slice(0, 2) + '-' + four.slice(2);
  }
  return null;
}

/* id → { from, to, order } from either shape */
function sharedIndex() {
  const out = {};
  if (!sharedWindows) return out;
  const list = Array.isArray(sharedWindows.windows) ? sharedWindows.windows
    : Array.isArray(sharedWindows) ? sharedWindows : null;
  if (list) {
    list.forEach((w, i) => {
      if (!w || !w.id) return;
      const from = mdFrom(w.from != null ? w.from : w.start);
      const to = mdFrom(w.to != null ? w.to : w.end);
      if (from && to) out[String(w.id)] = { from, to, order: i };
    });
    return out;
  }
  const box = sharedWindows.windows && typeof sharedWindows.windows === 'object' ? sharedWindows.windows : sharedWindows;
  Object.keys(box).forEach((key) => {
    const w = box[key] || {};
    const from = mdFrom(w.from != null ? w.from : w.start);
    const to = mdFrom(w.to != null ? w.to : w.end);
    if (from && to) out[key] = { from, to, order: 0 };
  });
  return out;
}

function sharedWindowFor(theme) {
  const index = sharedIndex();
  return index[theme.windowKey || theme.id] || index[theme.id] || null;
}

/** array order is precedence: earlier in the atmosphere's list wins */
function sharedOrder(theme) {
  if (theme.windowFrom !== 'season-windows') return null;
  const hit = sharedWindowFor(theme);
  return hit ? hit.order : null;
}

export async function loadSeasonWindows() {
  if (sharedWindows) return sharedWindows;
  if (window.PT_SEASON_WINDOWS && typeof window.PT_SEASON_WINDOWS === 'object') {
    sharedWindows = window.PT_SEASON_WINDOWS;
    return sharedWindows;
  }
  /* the atmosphere layer may already be fetching this exact file */
  if (window.PT_SEASON_WINDOWS_PROMISE) {
    const doc = await window.PT_SEASON_WINDOWS_PROMISE;
    if (doc) { sharedWindows = doc; return sharedWindows; }
  }
  const res = await fetch(SEASON_WINDOWS_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error('season windows ' + res.status);
  sharedWindows = await res.json();
  return sharedWindows;
}

function solarInstance(theme, year) {
  /* the winter family reads the shared file instead of a local copy */
  if (theme.windowFrom === 'season-windows') {
    const w = sharedWindowFor(theme);
    if (!w) return null;
    const a = parseMD(w.from, year);
    const b = parseMD(w.to, year);
    if (!a || !b) return null;
    const end = b < a ? parseMD(w.to, year + 1) : b;
    return { start: startOfDay(a), end: endOfDay(end), year, shared: true };
  }

  /* a date that moves every year is read from the table, never calculated */
  const fixed = theme.datesByYear && theme.datesByYear[year];
  if (fixed && fixed.start) {
    const s = parseISO(fixed.start);
    const e = parseISO(fixed.end) || s;
    if (s) return { start: startOfDay(s), end: endOfDay(e), year, fromTable: true };
  }
  const from = theme.dates && parseMD(theme.dates.from, year);
  const to = theme.dates && parseMD(theme.dates.to, year);
  if (!from || !to) return null;
  const end = to < from ? parseMD(theme.dates.to, year + 1) : to;
  return { start: startOfDay(from), end: endOfDay(end), year };
}

function hijriInstances(theme, data) {
  const rows = (data.hijriDates && data.hijriDates[theme.id]) || {};
  const before = Number((theme.window && theme.window.before) || 0);
  const after = Number((theme.window && theme.window.after) || 0);
  const out = [];
  Object.keys(rows).forEach((hijriYear) => {
    const row = rows[hijriYear] || {};
    /* a row the owner has not approved yet never puts a theme on the site */
    if (row.confirmed === false) return;
    const start = parseISO(row.start);
    if (!start) return;
    const end = parseISO(row.end) || start;
    out.push({
      start: startOfDay(addDays(start, -before)),
      end: endOfDay(addDays(end, after)),
      hijriYear: Number(hijriYear),
      anchorStart: start,
      anchorEnd: end,
    });
  });
  return out;
}

/* every window this theme has near `now`, oldest first */
function instancesAround(theme, data, now) {
  if (theme.kind === 'hijri') return hijriInstances(theme, data).sort((a, b) => a.start - b.start);
  const year = now.getFullYear();
  return [year - 1, year, year + 1].map((y) => solarInstance(theme, y)).filter(Boolean).sort((a, b) => a.start - b.start);
}

/** the instance covering `now`, or the next one, or null */
export function windowFor(theme, data, now = new Date()) {
  if (!theme || !theme.enabled) return null;
  const list = instancesAround(theme, data, now);
  if (!list.length) return null;
  const covering = list.find((w) => now >= w.start && now <= w.end);
  if (covering) return Object.assign({ covering: true }, covering);
  const next = list.find((w) => w.start > now);
  return next ? Object.assign({ covering: false }, next) : null;
}

export function isActiveNow(theme, data, now = new Date()) {
  const w = windowFor(theme, data, now);
  return !!(w && w.covering);
}

/** highest priority among the themes live right now */
/* one comparable number for every theme: the atmosphere's array order decides
   among the shared windows, the calendar's own priority everywhere else */
function rank(theme) {
  const order = sharedOrder(theme);
  if (order == null) return Number(theme.priority || 0);
  return 60 - order;          /* above the seasons (10), below the dated occasions (75+) */
}

function pickActive(themes, data, now) {
  const live = themes
    .filter((t) => t.enabled && t.group !== 'season')
    .map((t) => ({ theme: t, window: windowFor(t, data, now) }))
    .filter((x) => x.window && x.window.covering)
    .sort((a, b) => rank(b.theme) - rank(a.theme) || (b.window.start - a.window.start));
  return live[0] || null;
}

function pickSeason(themes, data, now) {
  const live = themes
    .filter((t) => t.enabled && t.group === 'season')
    .map((t) => ({ theme: t, window: windowFor(t, data, now) }))
    .filter((x) => x.window && x.window.covering)
    .sort((a, b) => rank(b.theme) - rank(a.theme));
  return live[0] || null;
}

export function readManual() {
  try {
    const raw = localStorage.getItem(MANUAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
export function writeManual(id) {
  try {
    if (id) localStorage.setItem(MANUAL_KEY, JSON.stringify({ id, at: Date.now() }));
    else localStorage.removeItem(MANUAL_KEY);
  } catch (e) {}
}

/** what should be on right now: {theme, source, window} or null */
/** Is the visitor's seasonal-atmosphere switch off?
 *
 *  assets/ui/pt-season.js owns that switch: localStorage 'pt_season' (auto |
 *  off | christmas | newyear | winter) and ?season= in the URL. This engine
 *  reads the same two places and never writes them. 'off' means the visitor
 *  asked for the normal site, so no calendar theme may paint - not the
 *  standing default look, not a season, not an occasion. An explicit pick
 *  ('christmas', 'newyear', 'winter') is not 'off'. A manual activation from
 *  the manager still wins, because that is a deliberate preview of one theme,
 *  set on purpose from the manager itself. */
export function atmosphereOff() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('season');
    if (fromUrl === 'off') return true;
  } catch (e) {}
  try { return localStorage.getItem('pt_season') === 'off'; } catch (e) { return false; }
}
/** true while any window from season-windows.json covers today */
export function seasonWindowOpen(now = new Date()) {
  const index = sharedIndex();
  const year = now.getFullYear();
  /* a window that crosses the new year (1 Dec - 7 Jan) was opened last year,
     so the year before this one has to be checked too */
  return Object.keys(index).some((key) => {
    const w = index[key];
    return [year, year - 1].some((y) => {
      const a = parseMD(w.from, y);
      const b = parseMD(w.to, y);
      if (!a || !b) return false;
      const start = a;
      const end = b < a ? parseMD(w.to, y + 1) : b;
      return now >= startOfDay(start) && now <= endOfDay(end);
    });
  });
}

/** the standing default look, or null when it is off / out of season */
export function defaultLook(data, now = new Date()) {
  const look = data && data.defaultLook;
  if (!look || look.enabled === false) return null;
  if (look.activeWhileSharedWindows && !seasonWindowOpen(now)) return null;
  return look;
}

export function resolve(data, now = new Date()) {
  if (!data || data.enabled === false) return null;
  const themes = data.themes || [];

  const manual = readManual();
  if (manual && manual.id) {
    const t = themes.find((x) => x.id === manual.id);
    if (t) {
      const w = windowFor(t, data, now);
      return { theme: t, source: 'manual', window: w || { start: startOfDay(now), end: endOfDay(now), covering: true, manual: true } };
    }
  }

  /* the visitor switched the seasonal atmosphere off: hand the site back */
  if (atmosphereOff()) return null;

  const occasion = pickActive(themes, data, now);
  if (occasion) return { theme: occasion.theme, source: 'occasion', window: occasion.window };

  /* no occasion: the standing default look, while the season is open */
  const look = defaultLook(data, now);
  if (look) return { theme: look, source: 'default', window: { start: startOfDay(now), end: endOfDay(now), covering: true } };

  const season = pickSeason(themes, data, now);
  if (season) return { theme: season.theme, source: 'season', window: season.window };

  return null;
}

/** the next n windows that have not started yet, soonest first */
export function upcoming(data, now = new Date(), n = 6) {
  const out = [];
  (data.themes || []).forEach((t) => {
    if (!t.enabled) return;
    const list = instancesAround(t, data, now);
    list.forEach((w) => {
      if (w.start > now) out.push({ theme: t, window: w });
    });
  });
  out.sort((a, b) => a.window.start - b.window.start);
  return out.slice(0, n);
}

/** windows that have finished, most recent first — the "what ran" log */
export function history(data, now = new Date(), days = 120) {
  const from = startOfDay(addDays(now, -days));
  const out = [];
  (data.themes || []).forEach((t) => {
    if (!t.enabled) return;
    instancesAround(t, data, now).forEach((w) => {
      if (w.end < now && w.end >= from) out.push({ theme: t, window: w });
    });
  });
  out.sort((a, b) => b.window.end - a.window.end);
  return out;
}

/* ── turning a theme into CSS ────────────────────────────────────────────── */
export function backgroundCss(theme, data) {
  /* the default look is one photograph plus its scrim, not a gradient recipe */
  if (theme && theme.bgImage) {
    const scrim = theme.scrim || 'linear-gradient(180deg, rgba(4,6,14,.5), rgba(4,6,14,.9))';
    return scrim + ', url("' + theme.bgImage + '")';
  }
  const comp = data.components || {};
  const bg = (comp.backgrounds || {})[theme.background] || {};
  const layers = (comp.layers || {})[bg.layers] || 'linear-gradient(180deg,{top},{bottom})';
  const pal = (comp.palettes || {})[theme.palette] || {};
  return layers
    .replace(/\{glow2\}/g, pal.glow2 || 'transparent')
    .replace(/\{glow\}/g, pal.glow || 'transparent')
    .replace(/\{top\}/g, pal.top || '#0b0d14')
    .replace(/\{bottom\}/g, pal.bg || '#050510');
}

const ROOT = () => document.documentElement;

/* the layer's own stylesheet, pulled in by the engine so no page needs editing */
function ensureCss() {
  if (document.querySelector('link[data-pt-seasonal]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = CSS_URL;
  link.setAttribute('data-pt-seasonal', '1');
  document.head.appendChild(link);
}
ensureCss();

function ensureStyle() {
  let el = document.getElementById('pt-season-style');
  if (!el) { el = document.createElement('style'); el.id = 'pt-season-style'; document.head.appendChild(el); }
  return el;
}

/* The default look is a photograph, so it is painted on the body background:
   the one layer that is always below every piece of content. A fixed layer of
   its own at z-index 0 looked better in the margin but covered the home page's
   static content, so it is not used. */
let motionBox = null;
let motionThemeId = null;

function stopMotion() {
  if (motionBox) motionBox.remove();
  motionBox = null;
  motionThemeId = null;
}

function startMotion(theme, data) {
  const comp = (data.components.motions || {})[theme.motion] || { kind: 'none' };
  stopMotion();
  if (comp.kind !== 'particles') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  motionBox = document.createElement('div');
  motionBox.id = 'pt-season-motion';
  motionBox.setAttribute('aria-hidden', 'true');

  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || window.innerWidth < 768;
  const count = Math.max(6, Math.round((comp.density || 40) * (lowEnd ? 0.35 : 1)));
  const [minS, maxS] = comp.size || [2, 6];
  const [minD, maxD] = comp.speed || [6, 12];

  for (let i = 0; i < count; i += 1) {
    const p = document.createElement('i');
    p.className = 'pts-p pts-' + (comp.shape || 'dot');
    p.style.left = (Math.random() * 100).toFixed(2) + '%';
    p.style.setProperty('--pts-size', (minS + Math.random() * (maxS - minS)).toFixed(1) + 'px');
    p.style.setProperty('--pts-dur', (minD + Math.random() * (maxD - minD)).toFixed(1) + 's');
    p.style.setProperty('--pts-delay', '-' + (Math.random() * maxD).toFixed(1) + 's');
    p.style.setProperty('--pts-color', comp.color || '#fff');
    if (comp.shape === 'rise') p.style.top = (70 + Math.random() * 30).toFixed(1) + '%';
    else if (comp.shape === 'twinkle') { p.style.top = (Math.random() * 100).toFixed(1) + '%'; }
    motionBox.appendChild(p);
  }
  document.body.appendChild(motionBox);
  motionThemeId = theme.id;
}

/* ── the decoration hook ───────────────────────────────────────────────────
 pt-deco owns card decoration: which cards, where the art sits, whether it
 perches on a portrait. The calendar owns only the NAME of the decoration the
 active theme asks for, and publishes it on one hook. Nothing here touches a
 card, a class or a pixel.

   window.PTCalendar.decoration                     -> object | null
   document.documentElement.dataset.seasonDeco      -> "lantern" | absent
   document 'pt-season-decoration' event            -> same object | null
   window.PTCalendar.onDecoration(fn)               -> unsubscribe

 The object: { name, src, anchor, rotate, scale, offset, themeId, group }.
 src is the calendar's own SVG art for that decoration; pt-deco may use it or
 replace it with its own asset for the same name. */
let currentDeco = null;
const decoSubs = new Set();

function decorationInfo(theme, data) {
  if (!theme || !theme.decoration) return null;
  const d = ((data.components || {}).decorations || {})[theme.decoration] || {};
  return {
    name: theme.decoration,
    src: d.src || null,
    anchor: d.anchor || 'top-right',
    rotate: d.rotate || 0,
    scale: d.scale || 0.22,
    offset: d.offset || [0.03, 0.02],
    themeId: theme.id,
    group: theme.group || 'occasion',
  };
}

function publishDecoration(theme, data) {
  currentDeco = decorationInfo(theme, data);
  document.dispatchEvent(new CustomEvent('pt-season-decoration', { detail: currentDeco }));
  decoSubs.forEach((fn) => { try { fn(currentDeco); } catch (e) {} });
}

function logRun(theme, source) {
  if (source === 'preview') return;   /* a preview is not something that ran */
  try {
    const today = iso(new Date());
    const list = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    if (list.some((x) => x.id === theme.id && x.day === today)) return;
    list.push({ id: theme.id, ar: theme.ar, day: today, at: Date.now(), source });
    localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(-120)));
  } catch (e) {}
}

export function readLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { return []; }
}

/** put a theme on the page */
export function apply(theme, data, source) {
  if (!theme) return clear();
  const pal = ((data.components || {}).palettes || {})[theme.palette] || {};
  const bg = backgroundCss(theme, data);
  const root = ROOT();
  root.setAttribute('data-season-theme', theme.id);
  root.setAttribute('data-season-group', theme.group || 'occasion');
  /* the name, on the one hook pt-deco reads */
  if (theme.decoration) root.setAttribute('data-season-deco', theme.decoration);
  else root.removeAttribute('data-season-deco');
  publishDecoration(theme, data);
  root.style.setProperty('--season-bg', bg);
  root.style.setProperty('--season-bg-color', pal.bg || '#050510');
  root.style.setProperty('--season-accent', pal.accent || '#ffd166');
  root.style.setProperty('--season-text', pal.text || '#F5F6FA');

  /* the same hook theme-engine uses, so nothing else has to change */
  ensureStyle().textContent = `
    html[data-season-theme] { background: ${pal.bg || '#050510'} !important; }
    html[data-season-theme] body {
      background-color: ${pal.bg || '#050510'} !important;
      background-image: ${bg} !important;
      background-size: cover !important;
      background-position: ${theme.bgPosition || 'center'} !important;
      background-attachment: fixed !important;
      background-repeat: no-repeat !important;
    }
    ${theme.keepAccent ? '' : `html[data-season-theme] { --accent: ${pal.accent} !important; --primary: ${pal.accent} !important; --gold: ${pal.accent} !important; }`}
  `;

  if (motionThemeId !== theme.id) startMotion(theme, data);
  if (source) logRun(theme, source);

  window.dispatchEvent(new CustomEvent('pt-season-change', { detail: { theme, source } }));
}

/** take the seasonal layer off, so the player's own theme shows again */
export function clear() {
  const root = ROOT();
  root.removeAttribute('data-season-theme');
  root.removeAttribute('data-season-group');
  root.removeAttribute('data-season-deco');
  ['--season-bg', '--season-bg-color', '--season-accent', '--season-text'].forEach((v) => root.style.removeProperty(v));
  const style = document.getElementById('pt-season-style');
  if (style) style.textContent = '';
  stopMotion();
  publishDecoration(null, {});
  window.dispatchEvent(new CustomEvent('pt-season-change', { detail: { theme: null, source: 'base' } }));
}

/* ── boot ────────────────────────────────────────────────────────────────── */
let cache = null;

function validCalendar(value) {
  return !!(value && Array.isArray(value.themes) && value.themes.length);
}

/* the saved calendar, at most one request per tab per ten minutes */
async function fromDatabase() {
  try {
    const hit = sessionStorage.getItem(CACHE_KEY);
    if (hit) {
      const parsed = JSON.parse(hit);
      if (parsed && parsed.at && Date.now() - parsed.at < CACHE_TTL && validCalendar(parsed.data)) return parsed.data;
    }
  } catch (e) {}

  const res = await fetch(DB_CALENDAR, { cache: 'no-store' });
  if (!res.ok) return null;
  const value = await res.json();
  if (!validCalendar(value)) return null;
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: value })); } catch (e) {}
  return value;
}

export async function load(url = DATA_URL) {
  /* the shared windows must be in hand before anything resolves */
  try { await loadSeasonWindows(); } catch (e) { console.warn('[pt-seasonal] season-windows.json:', e && e.message); }
  if (cache) return cache;
  /* a page may hand the calendar in directly (previews, tests) */
  if (window.PT_SEASONAL_DATA && Array.isArray(window.PT_SEASONAL_DATA.themes)) {
    cache = window.PT_SEASONAL_DATA;
    return cache;
  }
  /* what the owner saved in the manager wins over the file that shipped */
  const saved = await fromDatabase().catch(() => null);
  if (saved) { cache = saved; return cache; }

  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('calendar ' + res.status);
  cache = await res.json();
  return cache;
}

export function invalidate() { cache = null; }

export async function refresh(now = new Date()) {
  /* the manager page paints its own previews and asks for the calendar itself */
  if (ROOT().hasAttribute('data-pt-season-off')) return null;
  const data = await load();
  const hit = resolve(data, now);
  if (hit) apply(hit.theme, data, hit.source);
  else clear();
  return hit;
}

export function state(now = new Date()) {
  if (!cache) return null;
  return { data: cache, now, hit: resolve(cache, now), upcoming: upcoming(cache, now, 6) };
}

/* pt-season.js (the atmosphere layer) already owns window.PTSeason, with
   .set()/.toggle() for its switch. Two scripts cannot share one global, so the
   calendar publishes itself as window.PTCalendar and never touches PTSeason. */
window.PTCalendar = {
  load,
  refresh,
  state,
  resolve: (now) => (cache ? resolve(cache, now) : null),
  upcoming: (n = 6, now = new Date()) => (cache ? upcoming(cache, now, n) : []),
  history: (days = 120, now = new Date()) => (cache ? history(cache, now, days) : []),
  preview: (id) => {
    const t = cache && cache.themes.find((x) => x.id === id);
    if (t) apply(t, cache, 'preview');
    return t || null;
  },
  stopPreview: () => refresh(),
  activate: (id) => { writeManual(id); return refresh(); },
  deactivate: () => { writeManual(null); return refresh(); },
  manual: readManual,
  log: readLog,
  get decoration() { return currentDeco; },
  get windows() { return sharedWindows; },
  reloadWindows: async () => { sharedWindows = null; return loadSeasonWindows(); },
  onDecoration(fn) {
    if (typeof fn !== 'function') return function () {};
    decoSubs.add(fn);
    try { fn(currentDeco); } catch (e) {}
    return function () { decoSubs.delete(fn); };
  },
  get data() { return cache; },
};

/* preview must never be reachable from a normal page: only the manager page
 sets this flag, and it only ever changes this browser's paint. */
window.addEventListener('storage', (e) => {
  if (e.key === MANUAL_KEY) refresh();
});

refresh().catch((err) => {
  /* no calendar, no seasonal layer: the base theme is untouched */
  console.warn('[pt-seasonal]', err && err.message);
});
