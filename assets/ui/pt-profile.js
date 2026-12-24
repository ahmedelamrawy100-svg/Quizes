/* Boss Rush — shared helpers for the profile group (profile, achievements, account, inventory).
   One language switch, one theme switch, one level formula. No SVG, no emoji. */

/* The level model lives in assets/ui/pt-level.js and nowhere else; the
   re-export at the bottom of this file is only a shortcut for the profile
   group. XP_PER_LEVEL is gone with the flat 1000-per-level curve. */

/* One theme key for the whole site: 'theme'. Pages used to save their own
   ('pt-theme' in the card shop and the quiz builder, 'pt_theme' here,
   'sp-theme' on the season pass), so a choice made on one page was lost on the
   next. Read 'theme', carry an older key over once, and write 'theme' only. */
export const THEME_KEY = 'theme';
const LEGACY_THEME_KEYS = ['pt-theme', 'pt_theme', 'sp-theme'];
export function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    for (const key of LEGACY_THEME_KEYS) {
      const old = localStorage.getItem(key);
      if (old === 'light' || old === 'dark') { localStorage.setItem(THEME_KEY, old); return old; }
    }
  } catch (e) {}
  return 'dark';
}
export function writeTheme(theme) {
  const v = theme === 'light' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, v); } catch (e) {}
  return v;
}

/* canonical level model: the site's one curve (assets/ui/pt-level.js) */
export { levelInfo, LEVEL_CAP, levelFor, xpForLevel, xpForNextLevel, maxXp } from './pt-level.mjs';

/* ---------- rank frames ---------- */
/* The code has no single precedence table, so this is what the code itself says:
   Owner is the only rank granted implicitly and let through every gate (admin.html:787,
   manager.html:391, quizzes.html:305 all read `isOwner || ...`); teams.html:308 lists the
   rest as Owner, Admin, Partner, Manager, Tester, Builder, and the admin panel's own role
   list (admin.html:1148) agrees on Partner > Manager > Tester > Builder, disagreeing only
   on Admin. Admin sits second here because roles/admins is the only grant node besides the
   owner that opens a whole panel, and owner-core.js:301 lists Admins first.
   A user can hold several ranks (role-multi.js), so the highest one wins. */
export const RANK_ORDER = ['owner', 'admin', 'partner', 'manager', 'tester', 'builder'];

export function rankOf(roleValue) {
  const list = Array.isArray(roleValue) ? roleValue : String(roleValue == null ? '' : roleValue).split(',');
  const keys = list.map(r => String(r || '').trim().toLowerCase()).filter(Boolean);
  for (const k of RANK_ORDER) if (keys.indexOf(k) >= 0) return k;
  return 'player';
}

export function rankFrameSrc(roleValue) {
  return 'assets/ui/frames/rank-' + rankOf(roleValue) + '.svg';
}

export const fmt = n => Number(n || 0).toLocaleString('en-US');

export function shortNum(n) {
  const c = Number(n || 0);
  if (c >= 1e12) return (c / 1e12).toFixed(1).replace(/\.0$/, '') + 'T';
  if (c >= 1e9) return (c / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
  if (c >= 1e6) return (c / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (c >= 1e4) return (c / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return c.toLocaleString('en-US');
}

const DICT = {
  ar: {
    brand: 'بوس راش', brand_sub: 'BOSS RUSH',
    nav_profile: 'الملف الشخصي', nav_home: 'الرئيسية', nav_shop: 'المتجر', nav_ach: 'الإنجازات',
    nav_xmas: 'تحديث الكريسماس',
    nav_inv: 'المخزون', nav_account: 'الإعدادات', nav_logout: 'تسجيل الخروج',
    search_ph: 'ابحث عن أصدقائك، إنجازاتك، أو الكويزات…',
    theme_to_light: 'الوضع النهاري', theme_to_dark: 'الوضع الليلي', lang_btn: 'EN',
    theme_dark: 'داكن', theme_light: 'فاتح',
    profile_title: 'الملف الشخصي', profile_sub: 'مستواك، أوسمتك، أصحابك، وأرشيفك في مكان واحد.',
    edit_profile: 'تعديل الملف الشخصي', share_profile: 'مشاركة الملف', verified_tip: 'حساب موثّق',
    rank_owner: 'الأونر', rank_admin: 'أدمن', rank_partner: 'شريك', rank_manager: 'مدير', rank_tester: 'تستر', rank_builder: 'بيلدر', rank_player: 'لاعب عادي',
    copy_link: 'نسخ رابط الملف', share_on: 'شارك على',
    level: 'المستوى', xp: 'XP', coins: 'كوينز', points: 'نقطة',
    xp_next: 'التقدم للمستوى التالي', xp_left: 'باقي {n} XP للمستوى {l}',
    perf_title: 'إحصائيات الأداء', stat_wins: 'إجمالي النقاط', stat_win_streak: 'أفضل سلسلة',
    stat_perfect: 'كويزات مكتملة', stat_accuracy: 'دقة التصويب',
    stat_wins_cap: 'من كل الكويزات', stat_streak_cap: 'أيام متتالية', stat_perfect_cap: 'كويزات خلصتها',
    stat_accuracy_cap: 'من إجاباتك',
    badges_title: 'الشارات المفضلة', badges_all: 'كل الشارات',
    matches_title: 'سجل النشاط الأخير', matches_all: 'الأرشيف الكامل',
    shortcuts_title: 'اختصارات الحساب',
    friends_title: 'الأصدقاء', no_friends: 'لسه مفيش أصدقاء.',
    timeline_title: 'أرشيفك الزمني', no_events: 'لا يوجد أحداث بعد. ابدأ اللعب!',
    daily_box: 'افتح صندوقك اليومي', box_locked: 'الصندوق مقفول', box_ready: 'متاح بعد: ',
    box_opening: 'جاري الفتح…', box_won: 'مبروك!', frame_won: 'إطار أسطوري', box_err: 'حدث خطأ أثناء فتح الصندوق.',
    ach_title: 'الإنجازات', ach_sub: 'كل إنجاز بتفتحه بيتحسب في بروفايلك.',
    rank_next: 'التقدم نحو الرتبة التالية', unlocked_of: 'الإنجازات المفتوحة: {a} / {b}',
    frames_title: 'إطارات الرمز والجوائز', frame_open: 'مفتوح', frame_locked: 'مقفول',
    tab_all: 'الكل', tab_done: 'مكتمل', tab_locked: 'مقفول',
    done: 'مكتمل', locked: 'مقفول',
    account_title: 'الإعدادات', account_sub: 'بياناتك، صورتك، اللغة، والوضع الليلي أو النهاري.',
    acc_info: 'بيانات الحساب', acc_name: 'اسم المستخدم', acc_level: 'المستوى', acc_coins: 'الكوينز',
    acc_picture: 'صورة البروفايل', acc_choose: 'اختر صورة', acc_save: 'حفظ الصورة', acc_remove: 'مسح الصورة',
    acc_prefs: 'التفضيلات', acc_lang: 'اللغة', acc_theme: 'المظهر',
    acc_security: 'الأمان', acc_pass_cur: 'كلمة المرور الحالية', acc_pass_new: 'كلمة المرور الجديدة',
    acc_pass_save: 'تغيير كلمة المرور', acc_logout: 'تسجيل الخروج من الحساب',
    acc_note: 'اسم المستخدم هو مفتاح حسابك ومش بيتغير من هنا. كلمة المرور بتتغير من نفس الصفحة.',
    acc_saved: 'تم الحفظ.', acc_bad_pass: 'كلمة المرور الحالية غلط أو الجلسة انتهت.',
    acc_short_pass: 'كلمة المرور لازم 6 حروف أو أكتر.', acc_pic_saved: 'تم رفع الصورة.', acc_pic_err: 'فشل رفع الصورة.', acc_pic_pick: 'اختر صورة الأول.',
    inv_title: 'المخزون', inv_sub: 'كل اللي اشتريته وكسبته، مقسّم بنوعه وندرته.',
    inv_empty: 'مفيش حاجة هنا لسه. اشتري من المتجر أو افتح صندوق.',
    inv_owned: 'العدد', rarity_common: 'عادي', rarity_rare: 'نادر', rarity_epic: 'ملحمي', rarity_legendary: 'أسطوري',
    rarity_mythic: 'خرافي', rarity_exotic: 'إكسوتيك', rarity_immortal: 'خالد', rarity_divine: 'إلهي',
    rarity_secret: 'سري', rarity_godly: 'جودلي', rarity_transcendent: 'ترانسندنت',
    inv_total: 'إجمالي العناصر', player: 'لاعب', tab_items: 'المساعدات', tab_themes: 'الثيمات', tab_cards: 'البطاقات',
    err: 'حصل خطأ، حاول تاني.', loading: 'جاري التحميل…'
  },
  en: {
    brand: 'Boss Rush', brand_sub: 'BOSS RUSH',
    nav_profile: 'Profile', nav_home: 'Home', nav_shop: 'Shop', nav_ach: 'Achievements',
    nav_xmas: 'Christmas Update',
    nav_inv: 'Inventory', nav_account: 'Settings', nav_logout: 'Log out',
    search_ph: 'Search friends, achievements or quizzes…',
    theme_to_light: 'Light mode', theme_to_dark: 'Dark mode', lang_btn: 'ع',
    theme_dark: 'Dark', theme_light: 'Light',
    profile_title: 'Profile', profile_sub: 'Your level, badges, friends and history in one place.',
    edit_profile: 'Edit profile', share_profile: 'Share profile', verified_tip: 'Verified Account',
    rank_owner: 'Owner', rank_admin: 'Admin', rank_partner: 'Partner', rank_manager: 'Manager', rank_tester: 'Tester', rank_builder: 'Builder', rank_player: 'Player',
    copy_link: 'Copy profile link', share_on: 'Share on',
    level: 'Level', xp: 'XP', coins: 'Coins', points: 'Points',
    xp_next: 'Progress to next level', xp_left: '{n} XP to level {l}',
    perf_title: 'Performance', stat_wins: 'Total points', stat_win_streak: 'Best streak',
    stat_perfect: 'Quizzes finished', stat_accuracy: 'Accuracy',
    stat_wins_cap: 'across all quizzes', stat_streak_cap: 'days in a row', stat_perfect_cap: 'quizzes completed',
    stat_accuracy_cap: 'of your answers',
    badges_title: 'Favourite badges', badges_all: 'All badges',
    matches_title: 'Recent activity', matches_all: 'Full archive',
    shortcuts_title: 'Account shortcuts',
    friends_title: 'Friends', no_friends: 'No friends yet.',
    timeline_title: 'Your timeline', no_events: 'No events yet. Start playing!',
    daily_box: 'Open your daily box', box_locked: 'Box locked', box_ready: 'Available in: ',
    box_opening: 'Opening…', box_won: 'Congratulations!', frame_won: 'Legendary frame', box_err: 'Something went wrong opening the box.',
    ach_title: 'Achievements', ach_sub: 'Every achievement you unlock counts on your profile.',
    rank_next: 'Progress to the next rank', unlocked_of: 'Unlocked: {a} / {b}',
    frames_title: 'Avatar frames and rewards', frame_open: 'Unlocked', frame_locked: 'Locked',
    tab_all: 'All', tab_done: 'Completed', tab_locked: 'Locked',
    done: 'Completed', locked: 'Locked',
    account_title: 'Settings', account_sub: 'Your details, picture, language and theme.',
    acc_info: 'Account details', acc_name: 'Username', acc_level: 'Level', acc_coins: 'Coins',
    acc_picture: 'Profile picture', acc_choose: 'Choose image', acc_save: 'Save image', acc_remove: 'Remove image',
    acc_prefs: 'Preferences', acc_lang: 'Language', acc_theme: 'Theme',
    acc_security: 'Security', acc_pass_cur: 'Current password', acc_pass_new: 'New password',
    acc_pass_save: 'Change password', acc_logout: 'Log out of this account',
    acc_note: 'Your username is your account key and is not changed here. The password changes from this page.',
    acc_saved: 'Saved.', acc_bad_pass: 'Current password is wrong or the session expired.',
    acc_short_pass: 'Password must be 6 characters or more.', acc_pic_saved: 'Picture uploaded.', acc_pic_err: 'Upload failed.', acc_pic_pick: 'Choose an image first.',
    inv_title: 'Inventory', inv_sub: 'Everything you bought and won, grouped by type and rarity.',
    inv_empty: 'Nothing here yet. Buy from the shop or open a box.',
    inv_owned: 'Owned', rarity_common: 'Common', rarity_rare: 'Rare', rarity_epic: 'Epic', rarity_legendary: 'Legendary',
    rarity_mythic: 'Mythic', rarity_exotic: 'Exotic', rarity_immortal: 'Immortal', rarity_divine: 'Divine',
    rarity_secret: 'Secret', rarity_godly: 'Godly', rarity_transcendent: 'Transcendent',
    inv_total: 'Total items', player: 'Player', tab_items: 'Assists', tab_themes: 'Themes', tab_cards: 'Cards',
    err: 'Something went wrong, try again.', loading: 'Loading…'
  }
};

export const PT = {
  lang: (() => { try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; } })(),
  theme: readTheme(),
  t(key, vars) {
    let s = (DICT[this.lang] && DICT[this.lang][key]) || (DICT.ar[key]) || key;
    if (vars) Object.keys(vars).forEach(k => { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  },
  apply() {
    document.documentElement.lang = this.lang;
    document.documentElement.dir = this.lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.setAttribute('data-theme', this.theme);
    const surf = document.querySelector('.pt-surface');
    if (surf) surf.setAttribute('data-theme', this.theme);
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = this.t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.setAttribute('placeholder', this.t(el.getAttribute('data-i18n-ph'))); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', this.t(el.getAttribute('data-i18n-aria'))); });
    document.querySelectorAll('[data-i18n-title]').forEach(el => { el.setAttribute('title', this.t(el.getAttribute('data-i18n-title'))); });
    const langBtn = document.querySelector('[data-role="lang"]');
    if (langBtn) langBtn.textContent = this.t('lang_btn');
    const themeBtn = document.querySelector('[data-role="theme"]');
    if (themeBtn) themeBtn.textContent = this.theme === 'light' ? this.t('theme_to_dark') : this.t('theme_to_light');
    document.dispatchEvent(new CustomEvent('pt:lang', { detail: this.lang }));
  },
  setLang(l) {
    this.lang = l === 'en' ? 'en' : 'ar';
    try { localStorage.setItem('lang', this.lang); } catch (e) {}
    this.apply();
  },
  toggleLang() { this.setLang(this.lang === 'ar' ? 'en' : 'ar'); },
  setTheme(th) {
    this.theme = writeTheme(th);
    this.apply();
  },
  toggleTheme() { this.setTheme(this.theme === 'dark' ? 'light' : 'dark'); },
  wire() {
    document.querySelectorAll('[data-role="lang"]').forEach(b => b.addEventListener('click', () => this.toggleLang()));
    document.querySelectorAll('[data-role="theme"]').forEach(b => b.addEventListener('click', () => this.toggleTheme()));
    this.apply();
  }
};

/* rank title from level, bilingual */
const TITLES = {
  title_beginner: ['المبتدئ', 'Beginner'], title_pro: ['المحترف', 'Pro'], title_expert: ['الخبير', 'Expert'],
  title_smart: ['الذكي', 'Smart'], title_legend: ['الأسطورة', 'Legend']
};
export function titleName(id, lang) {
  const t = TITLES[id];
  if (t) return lang === 'en' ? t[1] : t[0];
  return String(id || '').replace(/^title_/, '').replace(/_/g, ' ');
}

export function rankTitle(level, lang) {
  const ar = [[1, 'مبتدئ'], [5, 'لاعب'], [10, 'محترف'], [20, 'خبير'], [35, 'أسطورة'], [50, 'أستاذ السينما']];
  const en = [[1, 'Novice'], [5, 'Player'], [10, 'Pro'], [20, 'Expert'], [35, 'Legend'], [50, 'Cinema Master']];
  const table = lang === 'en' ? en : ar;
  let out = table[0][1];
  table.forEach(([min, name]) => { if (level >= min) out = name; });
  return out;
}

export function relTime(ts, lang) {
  const d = Number(ts) || 0;
  if (!d) return '';
  const diff = Date.now() - d;
  const day = 86400000;
  const ar = ['النهاردة', 'امبارح'];
  const en = ['Today', 'Yesterday'];
  if (diff < day) return lang === 'en' ? en[0] : ar[0];
  if (diff < 2 * day) return lang === 'en' ? en[1] : ar[1];
  const dt = new Date(d);
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'ar-EG', { day: 'numeric', month: 'short' });
}
