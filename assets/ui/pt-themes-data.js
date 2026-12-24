/* Boss Rush — theme catalogue (assets/ui/pt-themes-data.js)
   Single source of truth for the shop (assets/shop/shop.js) and the inventory
   (inventory.html). Each entry:
     id      stable key, also the Firebase key under users_data/<user>/ownedThemes
     ar, en  display names
     bg      self-contained inline SVG art (base64 data URI): no image request,
             no CDN, nothing to download, so the page stays light on weak connections
     rarity  rare | epic | legendary  (drives the card chip and the price tier)
     price   coin price
     color   accent colour the theme would apply to the page
     bgColor page base colour behind the art
   Adding a theme = one entry here. Nothing else needs editing. */

export const THEME_PRICES = {"rare":2500,"epic":7500,"legendary":15000};

export const THEMES = [
  { id: "neon_cairo", ar: "نيون القاهرة", en: "Neon Cairo", rarity: "legendary", price: 15000, color: "#ff2d95", bgColor: "#1a0b2e",
    bg: "assets/ui/themes/neon_cairo.webp" },
  { id: "nile_dusk", ar: "غروب النيل", en: "Nile Dusk", rarity: "epic", price: 7500, color: "#ff8a3d", bgColor: "#2b1055",
    bg: "assets/ui/themes/nile_dusk.webp" },
  { id: "desert_dunes", ar: "كثبان الصحراء", en: "Desert Dunes", rarity: "rare", price: 2500, color: "#ffd08a", bgColor: "#3a1f0b",
    bg: "assets/ui/themes/desert_dunes.webp" },
  { id: "pyramid_night", ar: "ليل الأهرامات", en: "Pyramid Night", rarity: "legendary", price: 15000, color: "#ffd98a", bgColor: "#050b1f",
    bg: "assets/ui/themes/pyramid_night.webp" },
  { id: "aurora_sky", ar: "شفق السماء", en: "Aurora Sky", rarity: "legendary", price: 15000, color: "#3ef2b5", bgColor: "#030b1a",
    bg: "assets/ui/themes/aurora_sky.webp" },
  { id: "deep_space", ar: "أعماق الفضاء", en: "Deep Space", rarity: "epic", price: 7500, color: "#5b3df5", bgColor: "#04030f",
    bg: "assets/ui/themes/deep_space.webp" },
  { id: "cosmic_paint", ar: "ألوان كونية", en: "Cosmic Paint", rarity: "epic", price: 7500, color: "#ff4ecd", bgColor: "#150a24",
    bg: "assets/ui/themes/cosmic_paint.webp" },
  { id: "synth_wave", ar: "موجة الثمانينات", en: "Synthwave", rarity: "legendary", price: 15000, color: "#ff3d9a", bgColor: "#12002b",
    bg: "assets/ui/themes/synth_wave.webp" },
  { id: "midnight_ocean", ar: "محيط منتصف الليل", en: "Midnight Ocean", rarity: "rare", price: 2500, color: "#22d3ee", bgColor: "#01121f",
    bg: "assets/ui/themes/midnight_ocean.webp" },
  { id: "coral_reef", ar: "الشعب المرجانية", en: "Coral Reef", rarity: "epic", price: 7500, color: "#ff9f7a", bgColor: "#04212b",
    bg: "assets/ui/themes/coral_reef.webp" },
  { id: "emerald_forest", ar: "غابة زمردية", en: "Emerald Forest", rarity: "rare", price: 2500, color: "#7ef0b0", bgColor: "#04160f",
    bg: "assets/ui/themes/emerald_forest.webp" },
  { id: "sakura_breeze", ar: "نسمة الكرز", en: "Sakura Breeze", rarity: "epic", price: 7500, color: "#ffb7d5", bgColor: "#2a0f1e",
    bg: "assets/ui/themes/sakura_breeze.webp" },
  { id: "golden_hour", ar: "الساعة الذهبية", en: "Golden Hour", rarity: "epic", price: 7500, color: "#ffce6b", bgColor: "#3a1b06",
    bg: "assets/ui/themes/golden_hour.webp" },
  { id: "liquid_chrome", ar: "معدن سائل", en: "Liquid Chrome", rarity: "legendary", price: 15000, color: "#cfd8e8", bgColor: "#12141a",
    bg: "assets/ui/themes/liquid_chrome.webp" },
  { id: "violet_haze", ar: "ضباب بنفسجي", en: "Violet Haze", rarity: "rare", price: 2500, color: "#a78bfa", bgColor: "#150b2a",
    bg: "assets/ui/themes/violet_haze.webp" },
  { id: "crimson_ember", ar: "جمر قرمزي", en: "Crimson Ember", rarity: "epic", price: 7500, color: "#ff6a3d", bgColor: "#1a0305",
    bg: "assets/ui/themes/crimson_ember.webp" },
  { id: "glacier_blue", ar: "نهر جليدي", en: "Glacier Blue", rarity: "rare", price: 2500, color: "#dff2fb", bgColor: "#071726",
    bg: "assets/ui/themes/glacier_blue.webp" },
  { id: "thunder_storm", ar: "عاصفة رعدية", en: "Thunder Storm", rarity: "epic", price: 7500, color: "#e8f0ff", bgColor: "#0a0e18",
    bg: "assets/ui/themes/thunder_storm.webp" },
  { id: "pixel_arcade", ar: "أركيد بكسل", en: "Pixel Arcade", rarity: "rare", price: 2500, color: "#00ffa3", bgColor: "#0b0620",
    bg: "assets/ui/themes/pixel_arcade.webp" },
  { id: "royal_gold", ar: "ذهب ملكي", en: "Royal Gold", rarity: "legendary", price: 15000, color: "#ffd24a", bgColor: "#1a1204",
    bg: "assets/ui/themes/royal_gold.webp" },
  { id: "mono_noir", ar: "أبيض وأسود", en: "Mono Noir", rarity: "rare", price: 2500, color: "#8e8e99", bgColor: "#0b0b0d",
    bg: "assets/ui/themes/mono_noir.webp" },
  { id: "candy_pop", ar: "حلويات ملونة", en: "Candy Pop", rarity: "rare", price: 2500, color: "#ff8ad8", bgColor: "#2a0b2e",
    bg: "assets/ui/themes/candy_pop.webp" },
  { id: "cyber_grid", ar: "شبكة سايبر", en: "Cyber Grid", rarity: "epic", price: 7500, color: "#00ffd5", bgColor: "#001018",
    bg: "assets/ui/themes/cyber_grid.webp" },
  { id: "lava_flow", ar: "حمم بركانية", en: "Lava Flow", rarity: "legendary", price: 15000, color: "#ffb03d", bgColor: "#1a0500",
    bg: "assets/ui/themes/lava_flow.webp" },
  { id: "starlight", ar: "ضوء النجوم", en: "Starlight", rarity: "epic", price: 7500, color: "#9fc4ff", bgColor: "#05061a",
    bg: "assets/ui/themes/starlight.webp" },
];

export const SEASONAL_THEMES = [
  { id: "ramadan_lantern", ar: "فانوس رمضان", en: "Ramadan Lantern", rarity: "legendary", price: 15000, color: "#ffc95c", bgColor: "#0a0520", season: { hijri: "ramadan", before: 10, until: "eid_fitr", untilOffset: -1 },
    bg: "assets/ui/themes/ramadan_lantern.webp" },
  { id: "eid_fitr", ar: "عيد الفطر", en: "Eid al-Fitr", rarity: "epic", price: 7500, color: "#4ff0c4", bgColor: "#04121f", season: { hijri: "eid_fitr", before: 1, after: 4 },
    bg: "assets/ui/themes/eid_fitr.webp" },
  { id: "eid_adha", ar: "عيد الأضحى", en: "Eid al-Adha", rarity: "epic", price: 7500, color: "#ffd98a", bgColor: "#0b0a1f", season: { hijri: "eid_adha", before: 3, after: 4 },
    bg: "assets/ui/themes/eid_adha.webp" },
  { id: "mawlid", ar: "المولد النبوي", en: "Mawlid", rarity: "rare", price: 2500, color: "#ffe08a", bgColor: "#07140f", season: { hijri: "mawlid", before: 3, after: 3 },
    bg: "assets/ui/themes/mawlid.webp" },
  { id: "christmas", ar: "الكريسماس", en: "Christmas", rarity: "legendary", price: 15000, color: "#ff5d5d", bgColor: "#05121a", season: { from: 1201, to: 107 },
    bg: "assets/ui/themes/christmas.webp" },
  { id: "new_year", ar: "رأس السنة", en: "New Year", rarity: "legendary", price: 15000, color: "#ffd166", bgColor: "#050514", season: { from: 1231, to: 102 }, saleLeadDays: 7,
    bg: "assets/ui/themes/new_year.webp" },
  { id: "halloween", ar: "الهالوين", en: "Halloween", rarity: "epic", price: 7500, color: "#ff8a1f", bgColor: "#100a02", season: { from: 1020, to: 1103 },
    bg: "assets/ui/themes/halloween.webp" },
  { id: "valentine", ar: "عيد الحب", en: "Valentine", rarity: "rare", price: 2500, color: "#ff5c8a", bgColor: "#24060f", season: { from: 207, to: 216 },
    bg: "assets/ui/themes/valentine.webp" },
  { id: "mothers_day", ar: "عيد الأم", en: "Mother's Day", rarity: "rare", price: 2500, color: "#ff9ad5", bgColor: "#1b0a1e", season: { from: 315, to: 323 },
    bg: "assets/ui/themes/mothers_day.webp" },
  { id: "sham_nessim", ar: "شم النسيم", en: "Sham El-Nessim", rarity: "rare", price: 2500, color: "#ffe066", bgColor: "#04170c", season: { from: 410, to: 425 },
    bg: "assets/ui/themes/sham_nessim.webp" },
  { id: "spring_bloom", ar: "الربيع", en: "Spring Bloom", rarity: "rare", price: 2500, color: "#a7f3a0", bgColor: "#0a1a0c", season: { from: 301, to: 520 },
    bg: "assets/ui/themes/spring_bloom.webp" },
  { id: "summer_sun", ar: "الصيف", en: "Summer Sun", rarity: "rare", price: 2500, color: "#ffe066", bgColor: "#0b1a2e", season: { from: 601, to: 910 },
    bg: "assets/ui/themes/summer_sun.webp" },
  { id: "autumn_leaves", ar: "الخريف", en: "Autumn Leaves", rarity: "rare", price: 2500, color: "#ffb05c", bgColor: "#1b0f04", season: { from: 915, to: 1120 },
    bg: "assets/ui/themes/autumn_leaves.webp" },
  { id: "winter_snow", ar: "الشتاء", en: "Winter Snow", rarity: "epic", price: 7500, color: "#eaf6ff", bgColor: "#071624", season: { from: 1210, to: 220 },
    bg: "assets/ui/themes/winter_snow.webp" },
  { id: "back_to_school", ar: "العودة للمدارس", en: "Back to School", rarity: "rare", price: 2500, color: "#ffd166", bgColor: "#0b1224", season: { from: 901, to: 1015 },
    bg: "assets/ui/themes/back_to_school.webp" },
];

export const LEGACY_THEMES = [
  { id: "vibrant_synth", ar: "موجة اصطناعية", en: "Synthwave", rarity: "legendary", bg: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80" },
  { id: "vibrant_aurora", ar: "شفق قطبي", en: "Aurora", rarity: "legendary", bg: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=80" },
  { id: "vibrant_cosmic", ar: "ألوان كونية", en: "Cosmic Paint", rarity: "epic", bg: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1920&q=80" },
  { id: "space_nebula", ar: "سديم أزرق", en: "Blue Nebula", rarity: "legendary", bg: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=80" },
  { id: "nature_sunset", ar: "غروب دافئ", en: "Warm Sunset", rarity: "epic", bg: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80" },
  { id: "nature_forest", ar: "غابة خضراء", en: "Green Forest", rarity: "rare", bg: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80" },
  { id: "cyber_neon", ar: "مدينة النيون", en: "Neon City", rarity: "legendary", bg: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1920&q=80" },
  { id: "cyber_tokyo", ar: "شوارع طوكيو", en: "Tokyo Streets", rarity: "epic", bg: "https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1920&q=80" },
  { id: "tech_neon", ar: "إضاءة نيون", en: "Neon Lights", rarity: "epic", bg: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1920&q=80" },
  { id: "fan_magic", ar: "غابة سحرية", en: "Magic Forest", rarity: "epic", bg: "https://images.pexels.com/photos/2832034/pexels-photo-2832034.jpeg?auto=compress&cs=tinysrgb&w=1920" },
  { id: "abs_liquid", ar: "ألوان سائلة", en: "Liquid Colors", rarity: "epic", bg: "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?auto=format&fit=crop&w=1920&q=80" },
  { id: "vibrant_retro", ar: "ريترو 80s", en: "Retro 80s", rarity: "rare", bg: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?auto=format&fit=crop&w=1920&q=80" },
  { id: "pastel_dream", ar: "حلم مبهج", en: "Pastel Dream", rarity: "rare", bg: "https://images.unsplash.com/photo-1557682250-33bd709cbe85?auto=format&fit=crop&w=1920&q=80" },
  { id: "ocean_blue", ar: "أعماق زرقاء", en: "Deep Blue", rarity: "rare", bg: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1920&q=80" },
];

/* ---------- season windows ----------
   Two kinds of window, both inclusive at each end:

   solar    season: { from, to } as MMDD numbers. Wraps the new year when
            from > to (New Year 1220 -> 0112). Solar holidays do not drift.
   hijri    season: { hijri: <anchor>, before, until?, untilOffset? }. The anchor
            is a real Hijri date read from the browser's own calendar
            (Intl.DateTimeFormat, islamic-umalqura) - no library, no network.
            Ramadan, Eid al-Fitr, Eid al-Adha and Mawlid move ~11 days earlier
            every Gregorian year, so they are computed on every page load.

   A seasonal theme is listed in the shop only while its window is open. Off
   season it is not offered at all: nothing is deleted, and anyone who already
   owns it keeps it and still sees it in the inventory.

   If a computed date ever lands a day off, correct that one year here. Keys are
   "<hijri year>:<anchor>", values are Gregorian YYYY-MM-DD.
   e.g. '1448:ramadan': '2027-02-18', */
const HIJRI_ANCHOR_OVERRIDES = {
  /* filled in only when a year needs correcting */
};

const DAY = 86400000;
const mdOf = (d) => (d.getMonth() + 1) * 100 + d.getDate();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

let HIJRI_FMT = null;
try {
  HIJRI_FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
} catch (e) { HIJRI_FMT = null; }

function hijriOf(d) {
  if (!HIJRI_FMT) return null;
  const parts = HIJRI_FMT.formatToParts(d);
  const get = (t) => Number((parts.find((p) => p.type === t) || {}).value);
  const out = { y: get('year'), m: get('month'), d: get('day') };
  return out.y && out.m && out.d ? out : null;
}

/* One pass over ~16 months around `now` collects the next occurrence of each
   anchor. Cached per day, so the scan runs once per page load. */
const anchorCache = new Map();
const ANCHORS = { ramadan: [9, 1], eid_fitr: [10, 1], eid_adha: [12, 10], mawlid: [3, 12] };

function hijriAnchors(now) {
  const key = startOfDay(now).toISOString().slice(0, 10);
  if (anchorCache.has(key)) return anchorCache.get(key);
  const found = {};
  if (HIJRI_FMT) {
    const from = addDays(now, -40);
    for (let i = 0; i < 470; i++) {
      const d = addDays(from, i);
      const h = hijriOf(d);
      if (!h) break;
      for (const name in ANCHORS) {
        if (!found[name] && h.m === ANCHORS[name][0] && h.d === ANCHORS[name][1]) {
          const over = HIJRI_ANCHOR_OVERRIDES[h.y + ':' + name];
          found[name] = over ? new Date(over + 'T12:00:00') : d;
          found[name + '_hijriYear'] = h.y;
        }
      }
      if (found.ramadan && found.eid_fitr && found.eid_adha && found.mawlid) break;
    }
  }
  anchorCache.set(key, found);
  return found;
}

/* the window instance that is current or next for `now`, or null */
function windowOf(theme, now = new Date()) {
  const w = theme && theme.season;
  if (!w) return null;

  if (w.hijri) {
    const a = hijriAnchors(now);
    const base = a[w.hijri];
    if (!base) return null;
    const start = startOfDay(addDays(base, -(w.before || 0)));
    let end;
    if (w.until && a[w.until]) end = endOfDay(addDays(a[w.until], w.untilOffset || 0));
    else end = endOfDay(addDays(base, w.after || 0));
    return { start, end };
  }

  const build = (year) => {
    const start = startOfDay(new Date(year, Math.floor(w.from / 100) - 1, w.from % 100));
    let end = endOfDay(new Date(year, Math.floor(w.to / 100) - 1, w.to % 100));
    if (end < start) end = endOfDay(new Date(year + 1, Math.floor(w.to / 100) - 1, w.to % 100));
    return { start, end };
  };
  let cur = build(now.getFullYear());
  if (now > cur.end) cur = build(now.getFullYear() + 1);
  else if (now < cur.start) {
    const prev = build(now.getFullYear() - 1);
    if (now <= prev.end) cur = prev;
  }
  return cur;
}

export function inSeason(theme, now = new Date()) {
  const w = windowOf(theme, now);
  if (!w) return !!theme;
  return now >= w.start && now <= w.end;
}

/* saleLeadDays opens the shop early for a theme whose window has not started
   yet: a three-day cosmetic window is not long enough to sell anything. It
   only affects what the shop lists - inSeason stays exact, so nothing is worn
   or badged as active before its season actually begins. */
function onSaleLead(theme, now) {
  const lead = theme.saleLeadDays || 0;
  if (!lead) return false;
  const w = windowOf(theme, now);
  if (!w) return false;
  const opens = startOfDay(new Date(w.start.getTime() - lead * DAY));
  return now >= opens && now < w.start;
}

export function seasonalOnSale(now = new Date()) {
  return SEASONAL_THEMES.filter((t) => inSeason(t, now) || onSaleLead(t, now));
}

export function themesOnSale(now = new Date()) {
  return THEMES.concat(seasonalOnSale(now));
}

/* last day of the window, as a Date, for the "available until" line */
export function seasonEndsAt(theme, now = new Date()) {
  const w = windowOf(theme, now);
  return w ? w.end : null;
}

export function seasonEndsLabel(theme, now = new Date()) {
  const end = seasonEndsAt(theme, now);
  return end ? end.getDate() + '/' + (end.getMonth() + 1) : '';
}

/* one lookup for every consumer: current themes, seasonal themes, then the
   retired ones, so an inventory row always resolves to a name and art */
export function themeById(id) {
  return THEMES.find((t) => t.id === id) || SEASONAL_THEMES.find((t) => t.id === id) || LEGACY_THEMES.find((t) => t.id === id) || null;
}

export function isLegacyTheme(id) {
  return !THEMES.some((t) => t.id === id) && !SEASONAL_THEMES.some((t) => t.id === id);
}
