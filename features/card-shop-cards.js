/* ═══════════════════════════════════════════════════════════════════
   CARD SHOP CARDS — the eight collectible cards card-shop.html sells.

   One source of truth. card-shop.html renders the shelf, shows the price and
   charges for a card from this list, and inventory.html resolves a bought
   card's name, art and rarity from the same list, so a purchase always lands
   in the collection as a real card with its own name and frame.

   They live in users_data/<user>/cards/<id> next to the quiz cards in
   features/cards-data.js, but they are deliberately NOT added to that file:
   cards-data.js drives the battle decks, the random-card odds and the welcome
   pack, and adding cards there would move those odds.

   Prices and the rarity ladder are the live shop's: rare 1200-1650,
   epic 2400-2900, legendary 3500-4200. Do not edit a price here without the
   owner's say-so.
   ═══════════════════════════════════════════════════════════════════ */

export const CARD_SHOP_CARDS = [
  { id: 'phantom', rarity: 'legendary', art: 'assets/ui/pt-av-phantom.jpg', price: 3500,
    cats: ['cinematic'], name_ar: 'الشبح', name_en: 'The Phantom', sub_ar: 'سيد الظلال', sub_en: 'Lord of Shadows',
    stats: [['attack', 98], ['defense', 92], ['stealth', 95]] },

  { id: 'hacker', rarity: 'epic', art: 'assets/ui/pt-av-hacker.jpg', price: 2400,
    cats: ['games', 'superhero'], name_ar: 'الهاكر', name_en: 'The Hacker', sub_ar: 'اختراق الأنظمة', sub_en: 'System Breaker',
    stats: [['attack', 94], ['defense', 88], ['mystery', 96]] },

  { id: 'director', rarity: 'legendary', art: 'assets/ui/pt-av-director.jpg', price: 3800,
    cats: ['cinematic'], name_ar: 'المخرج', name_en: 'The Director', sub_ar: 'صانع المشاهد', sub_en: 'Scene Maker',
    stats: [['attack', 85], ['influence', 99], ['intellect', 97]] },

  { id: 'detective', rarity: 'rare', art: 'assets/ui/pt-av-detective.jpg', price: 1650,
    cats: ['mystery'], name_ar: 'المحقق', name_en: 'The Detective', sub_ar: 'عين المدينة', sub_en: 'Eye of the City',
    stats: [['attack', 89], ['speed', 91], ['magic', 84]] },

  { id: 'agent', rarity: 'epic', art: 'assets/ui/pt-av-agent.jpg', price: 2900,
    cats: ['mystery', 'superhero'], name_ar: 'العميل', name_en: 'The Agent', sub_ar: 'الظل الأول', sub_en: 'First Shadow',
    stats: [['attack', 92], ['speed', 94], ['mystery', 90]] },

  { id: 'android', rarity: 'legendary', art: 'assets/ui/pt-av-android.jpg', price: 4200,
    cats: ['superhero', 'games'], name_ar: 'الأندرويد', name_en: 'The Android', sub_ar: 'آلة الحرب', sub_en: 'War Machine',
    stats: [['attack', 97], ['defense', 99], ['intellect', 93]] },

  { id: 'reporter', rarity: 'rare', art: 'assets/ui/pt-av-reporter.jpg', price: 1450,
    cats: ['mystery'], name_ar: 'المراسل', name_en: 'The Reporter', sub_ar: 'صوت الحقيقة', sub_en: 'Voice of Truth',
    stats: [['attack', 86], ['speed', 88], ['influence', 92]] },

  { id: 'intern', rarity: 'rare', art: 'assets/ui/pt-av-intern.jpg', price: 1200,
    cats: ['games', 'cinematic'], name_ar: 'المتدرب', name_en: 'The Intern', sub_ar: 'الورقة الجديدة', sub_en: 'The New Card',
    stats: [['attack', 81], ['defense', 84], ['intellect', 90]] }
];

export const cardShopCardById = (id) => CARD_SHOP_CARDS.find((c) => c.id === id) || null;
