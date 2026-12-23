/* Plot Twist — rank frames, one component for every avatar on the site.

   The ranks and their precedence are the site's own: RANK_ORDER below is the
   same ladder pt-profile.js resolves (Owner > Admin > Partner > Manager >
   Tester > Builder, with an ordinary player last), and an account that holds
   several ranks shows the highest one.

   Usage, once, wherever a player avatar is rendered:

     import { rankFrameHTML } from './assets/ui/pt-rank-frame.js';
     avatarBox.insertAdjacentHTML('beforeend', rankFrameHTML(role));

   or, for markup that carries the role on the element:

     <span class="avatar" data-pt-avatar="admin">…</span>
     import { decorateRankFrames } from './assets/ui/pt-rank-frame.js';
     decorateRankFrames();            // upgrades every [data-pt-avatar] on the page

   The frame is decorative: it is aria-hidden and never carries information the
   text around it does not already carry. */

export const RANK_ORDER = ['owner', 'admin', 'partner', 'manager', 'tester', 'builder'];

const LABEL = {
  owner: { en: 'Owner', ar: 'الأونر' },
  admin: { en: 'Admin', ar: 'أدمن' },
  partner: { en: 'Partner', ar: 'شريك' },
  manager: { en: 'Manager', ar: 'مدير' },
  tester: { en: 'Tester', ar: 'تستر' },
  builder: { en: 'Builder', ar: 'بيلدر' },
  player: { en: 'Player', ar: 'لاعب عادي' }
};

export function rankOf(roleValue) {
  const list = Array.isArray(roleValue) ? roleValue : String(roleValue == null ? '' : roleValue).split(',');
  const keys = list.map(r => String(r || '').trim().toLowerCase()).filter(Boolean);
  for (const k of RANK_ORDER) if (keys.indexOf(k) >= 0) return k;
  return 'player';
}

/* band geometry: the inner edge of every band sits on the avatar circle, so
   the ring hugs the photo; the band gets thicker as the rank goes up. */
const BAND = {
  owner: { inner: 39.2, width: 8.4 },
  admin: { inner: 39.4, width: 7.6 },
  partner: { inner: 39.7, width: 6.8 },
  manager: { inner: 40.0, width: 5.8 },
  tester: { inner: 40.3, width: 4.8 },
  builder: { inner: 40.6, width: 4.0 },
  player: { inner: 41.2, width: 2.4 }
};

const n = v => Math.round(v * 100) / 100;

function polar(r, deg) {
  const a = (deg - 90) * Math.PI / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

function diamond(cx, cy, s) {
  return 'M' + n(cx) + ' ' + n(cy - s) + 'L' + n(cx + s * 0.82) + ' ' + n(cy) +
    'L' + n(cx) + ' ' + n(cy + s) + 'L' + n(cx - s * 0.82) + ' ' + n(cy) + 'Z';
}

function star(cx, cy, outer, inner) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const [x, y] = polar(r, i * 36);
    d += (i ? 'L' : 'M') + n(x + cx - 50) + ' ' + n(y + cy - 50);
  }
  return d + 'Z';
}

/* ---------- the artwork ---------- */
function ornament(k, gid) {
  const b = BAND[k];
  const R = b.inner + b.width / 2;
  const outer = R + b.width / 2;
  let out = '';

  if (k === 'owner') {
    out += '<circle class="rf-line rf-spin" cx="50" cy="50" r="48.6" stroke-width="0.5" opacity="0.55"/>';
    out += '<circle class="rf-line" cx="50" cy="50" r="49.7" stroke-width="0.3" opacity="0.32"/>';
    let gems = '';
    for (let i = 0; i < 8; i++) {
      const [x, y] = polar(R, i * 45);
      gems += '<path class="rf-gem" stroke-width="0.45" d="' + diamond(x, y, 2.15) + '"/>';
    }
    out += gems;
    out +=
      '<g class="rf-emblem" fill="url(#' + gid + ')">' +
      '<path d="M36.6 9.4L38.8 2.1L44.6 6.7L50 0.4L55.4 6.7L61.2 2.1L63.4 9.4Z" stroke-width="1.05"/>' +
      '<rect x="35.6" y="8.9" width="28.8" height="3.7" rx="1.7" stroke-width="1.05"/>' +
      '</g>' +
      '<circle class="rf-gem" cx="50" cy="2.6" r="1.5" stroke-width="0.45"/>' +
      '<circle class="rf-gem" cx="39" cy="4.4" r="1.1" stroke-width="0.4"/>' +
      '<circle class="rf-gem" cx="61" cy="4.4" r="1.1" stroke-width="0.4"/>';
  }

  if (k === 'admin') {
    out += '<circle class="rf-line" cx="50" cy="50" r="47.9" stroke-width="0.45" opacity="0.5"/>';
    let studs = '';
    for (let i = 0; i < 4; i++) {
      const [x, y] = polar(R, 45 + i * 90);
      studs += '<rect class="rf-gem" x="' + n(x - 1.9) + '" y="' + n(y - 1.1) + '" width="3.8" height="2.2" rx="1.1" ' +
        'stroke-width="0.4" transform="rotate(' + (45 + i * 90) + ' ' + n(x) + ' ' + n(y) + ')"/>';
    }
    out += studs;
    out +=
      '<path class="rf-emblem" fill="url(#' + gid + ')" stroke-width="1" ' +
      'd="M50 1.3L58.3 4.4V8.4C58.3 12.1 54.6 14.2 50 15.3C45.4 14.2 41.7 12.1 41.7 8.4V4.4Z"/>' +
      '<path class="rf-emblem-line" stroke-width="1.9" d="M46.4 7.6L49.2 10.4L53.8 5.2"/>';
  }

  if (k === 'partner') {
    out += '<circle class="rf-line" cx="50" cy="50" r="48.1" stroke-width="0.6" stroke-dasharray="1.5 3.4" opacity="0.6"/>';
    let pips = '';
    [30, 150, 210, 270, 330].forEach(deg => {
      const [x, y] = polar(R, deg);
      pips += '<path class="rf-gem" stroke-width="0.4" d="' + diamond(x, y, 1.95) + '"/>';
    });
    out += pips;
    out += '<path class="rf-emblem" fill="url(#' + gid + ')" stroke-width="0.95" d="' + star(50, 6.5, 7.4, 3.05) + '"/>';
  }

  if (k === 'manager') {
    [45, 135, 225, 315].forEach(deg => {
      const [x1, y1] = polar(outer - 0.6, deg);
      const [x2, y2] = polar(outer + 2.4, deg);
      out += '<line class="rf-tick" stroke-width="1.6" opacity="0.85" x1="' + n(x1) + '" y1="' + n(y1) +
        '" x2="' + n(x2) + '" y2="' + n(y2) + '"/>';
    });
    out +=
      '<path class="rf-emblem-line" stroke-width="3" d="M41.4 10.6L50 2.2L58.6 10.6"/>' +
      '<path class="rf-emblem-line" stroke-width="1.8" opacity="0.5" d="M45 13.6L50 8.6L55 13.6"/>';
  }

  if (k === 'tester') {
    for (let i = 0; i < 8; i++) {
      const deg = i * 45;
      const [x1, y1] = polar(outer + 0.3, deg);
      const [x2, y2] = polar(outer + 3.1, deg);
      out += '<line class="rf-tick" stroke-width="1.7" x1="' + n(x1) + '" y1="' + n(y1) +
        '" x2="' + n(x2) + '" y2="' + n(y2) + '"/>';
    }
  }

  if (k === 'builder') {
    [45, 135, 225, 315].forEach(deg => {
      const [x, y] = polar(R, deg);
      out += '<rect class="rf-gem" x="' + n(x - 1.85) + '" y="' + n(y - 1.85) + '" width="3.7" height="3.7" rx="0.8" stroke-width="0.45"/>';
    });
  }

  return out;
}

function bandPath(k, gid) {
  const b = BAND[k];
  const R = b.inner + b.width / 2;
  const outer = R + b.width / 2;
  /* three layers give the ring depth with no hardcoded colour: a soft dark
     edge just inside the outer rim, the band itself, then a light lip inside
     the inner rim. */
  let out =
    '<circle class="rf-edge" cx="50" cy="50" r="' + n(outer - 0.6) + '" stroke-width="1.2" opacity="0.3"/>' +
    '<circle cx="50" cy="50" r="' + n(R) + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + n(b.width) + '"/>' +
    '<circle class="rf-lip" cx="50" cy="50" r="' + n(b.inner + 0.55) + '" stroke-width="0.9" opacity="0.55"/>' +
    '<circle class="rf-lip" cx="50" cy="50" r="' + n(outer - 0.5) + '" stroke-width="0.5" opacity="0.35"/>';

  if (k === 'owner') {
    out += '<circle class="rf-line" cx="50" cy="50" r="' + n(b.inner - 1.7) + '" stroke-width="0.7" opacity="0.55"/>';
  }
  if (k === 'admin') {
    out += '<circle class="rf-line" cx="50" cy="50" r="' + n(outer + 1.2) + '" stroke-width="0.45" opacity="0.45"/>';
  }
  if (k === 'manager') {
    /* a segmented band: the manager's ring is plated, not smooth, so it never
       reads as a lighter version of the partner's */
    out += '<circle class="rf-notch" cx="50" cy="50" r="' + n(R) + '" fill="none" stroke-width="' + n(b.width) +
      '" stroke-dasharray="6 1.8" opacity="0.85"/>';
  }

  /* a single specular arc across the top of the band: the light that makes a
     polished ring look polished instead of painted */
  const sr = R - b.width * 0.16;
  const [ax, ay] = polar(sr, 318);
  const [bx, by] = polar(sr, 42);
  out += '<path class="rf-lip" d="M' + n(ax) + ' ' + n(ay) + 'A' + n(sr) + ' ' + n(sr) + ' 0 0 1 ' +
    n(bx) + ' ' + n(by) + '" stroke-width="' + n(b.width * 0.26) + '" stroke-linecap="round" opacity="0.38"/>';

  return out;
}

let seq = 0;

export function rankFrameSVG(roleValue) {
  const k = rankOf(roleValue);
  const gid = 'ptrf' + (++seq) + '-' + k;
  const defs =
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0.3" y2="1">' +
    '<stop offset="0" class="rf-hi"/><stop offset="0.52" class="rf-c"/><stop offset="1" class="rf-lo"/>' +
    '</linearGradient></defs>';
  return '<svg class="pt-rf-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
    defs + bandPath(k, gid) + ornament(k, gid) + '</svg>';
}

export function rankLabel(roleValue, lang) {
  const k = rankOf(roleValue);
  return (LABEL[k] || LABEL.player)[lang === 'en' ? 'en' : 'ar'];
}

export function rankFrameHTML(roleValue, opts) {
  const k = rankOf(roleValue);
  const o = opts || {};
  const title = o.title === false ? '' : ' title="' + rankLabel(roleValue, o.lang) + '"';
  return '<span class="pt-rf pt-rf--' + k + '" data-rank="' + k + '"' + title + ' aria-hidden="true">' +
    rankFrameSVG(roleValue) + '</span>';
}

/* Put the frame on every element that carries data-pt-avatar="<role>".
   Safe to call twice: an element that already has a frame is left alone. */
export function decorateRankFrames(root) {
  const scope = root || document;
  const nodes = scope.querySelectorAll('[data-pt-avatar]');
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (el.querySelector(':scope > .pt-rf')) continue;
    el.insertAdjacentHTML('beforeend', rankFrameHTML(el.getAttribute('data-pt-avatar')));
  }
  return nodes.length;
}

if (typeof window !== 'undefined') {
  window.PTRank = { RANK_ORDER, rankOf, rankLabel, rankFrameSVG, rankFrameHTML, decorateRankFrames };
}
