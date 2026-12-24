/* ══════════════════════════════════════════════════════════════════════
   createCard — the one card the site draws.

   The card shop and the live auction both call this, so the object being
   sold and the object being bid on is the same object, drawn by the same
   code and the same stylesheet (assets/ui/pt-card.css). Anything that shows
   a card should call this rather than building its own markup.

   createCard({
     rarity: 'legendary',          // one of CARD_TIERS, anything else falls back to common
     art: 'assets/ui/x.jpg',
     name: 'الشبح',
     rarityLabel: 'أسطوري',
     stats: [{ label: 'الهجوم', value: 98 }, …],   // up to three, printed inside the card
     dup: 2,                       // optional, the ×N badge
     alt: 'الشبح · سيد الظلال',     // optional image description
     className: 'cs-something'     // optional extra class on the card element
   })
   ══════════════════════════════════════════════════════════════════════ */

export const CARD_TIERS = [
  'common', 'rare', 'epic', 'legendary', 'mythic', 'exotic',
  'immortal', 'divine', 'secret', 'godly', 'transcendent'
];

export function cardTier(rarity) {
  return CARD_TIERS.indexOf(rarity) !== -1 ? rarity : 'common';
}

export function createCard(opts) {
  const o = opts || {};
  const tier = cardTier(o.rarity);

  const card = document.createElement('div');
  card.className = 'pt-card pt-card--' + tier + (o.className ? ' ' + o.className : '');
  card.setAttribute('data-rarity', tier);

  const art = document.createElement('div');
  art.className = 'pt-card__art';

  const img = document.createElement('img');
  img.className = 'pt-card__img';
  img.src = o.art || '';
  img.alt = o.alt || o.name || '';
  img.loading = 'lazy';
  img.decoding = 'async';
  art.appendChild(img);

  if (o.stats && o.stats.length) {
    const row = document.createElement('div');
    row.className = 'pt-card__stats';
    o.stats.slice(0, 3).forEach(function (s) {
      if (!s) { return; }
      const cell = document.createElement('span');
      cell.className = 'pt-stat';
      const value = document.createElement('b');
      value.textContent = s.value;
      const label = document.createElement('i');
      label.textContent = s.label;
      cell.appendChild(value);
      cell.appendChild(label);
      row.appendChild(cell);
    });
    art.appendChild(row);
  }
  card.appendChild(art);

  if (o.rarityLabel) {
    const rarity = document.createElement('span');
    rarity.className = 'pt-card__rarity';
    rarity.textContent = o.rarityLabel;
    card.appendChild(rarity);
  }

  if (o.name) {
    const name = document.createElement('b');
    name.className = 'pt-card__name';
    name.textContent = o.name;
    card.appendChild(name);
  }

  if (o.dup && Number(o.dup) > 1) {
    const dup = document.createElement('span');
    dup.className = 'pt-card__dup';
    dup.textContent = '×' + o.dup;
    card.appendChild(dup);
  }

  return card;
}
