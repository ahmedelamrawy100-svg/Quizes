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

/* One ring, and nothing else. The photo's edge sits at 39.4 units in this
   100-unit box, so the band starts there and only its width changes with rank:
   nothing is ever drawn over the photo, and nothing is hung above the avatar
   where a face is. The ladder climbs on two things that survive at row size:
   the rank colour (the tokens in pt-rank-frame.css) and the band's weight, with
   the plain player's ring broken into dots so the two muted tiers differ too. */
const TIERS = {
  owner: { w: 4.6 },
  admin: { w: 4.0 },
  partner: { w: 3.4 },
  manager: { w: 2.9 },
  tester: { w: 2.5 },
  builder: { w: 2.1 },
  player: { w: 1.8, dots: '0.9 2.6' }
};

const PHOTO_EDGE = 39.4;

const n = v => Math.round(v * 100) / 100;

function polar(r, deg) {
  const a = (deg - 90) * Math.PI / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

let seq = 0;

/* ---------- the artwork ---------- */
export function rankFrameSVG(roleValue) {
  const k = rankOf(roleValue);
  const t = TIERS[k];
  const gid = 'ptrf' + (++seq) + '-' + k;
  const R = PHOTO_EDGE + t.w / 2;
  const outer = PHOTO_EDGE + t.w;
  const key = Math.min(0.8, t.w * 0.34);

  let out = '';

  /* a dark rim on the outside so the band keeps its silhouette on a light page
     and on a dark one */
  out += '<circle class="rf-edge" cx="50" cy="50" r="' + n(outer - 0.3) + '" stroke-width="0.6"/>';

  /* the band itself; the plain player's ring is broken into dots, so even the
     two muted tiers tell each other apart without a second shape */
  out += '<circle cx="50" cy="50" r="' + n(R) + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + n(t.w) + '"' +
    (t.dots ? ' stroke-dasharray="' + t.dots + '" stroke-linecap="round"' : '') + '/>';

  /* one specular arc along the top of the band: the light that makes a ring
     read as metal instead of paint */
  const sr = R - t.w * 0.1;
  const [ax, ay] = polar(sr, 322);
  const [bx, by] = polar(sr, 38);
  out += '<path class="rf-lip" d="M' + n(ax) + ' ' + n(ay) + 'A' + n(sr) + ' ' + n(sr) + ' 0 0 1 ' +
    n(bx) + ' ' + n(by) + '" stroke-width="' + n(t.w * 0.3) + '" stroke-linecap="round"/>';

  /* the groove that separates the photo from the band: the frame reads as set
     over the picture instead of painted onto it */
  out += '<circle class="rf-key" cx="50" cy="50" r="' + n(PHOTO_EDGE) + '" stroke-width="' + n(key) + '"/>';

  const defs =
    '<defs><linearGradient id="' + gid + '" x1="0.1" y1="0" x2="0.9" y2="1">' +
    '<stop offset="0" class="rf-hi"/><stop offset="0.5" class="rf-c"/><stop offset="1" class="rf-lo"/>' +
    '</linearGradient></defs>';

  return '<svg class="pt-rf-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
    defs + out + '</svg>';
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
