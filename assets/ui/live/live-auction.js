/* ==========================================================================
   Boss Rush — live auction screen logic (live-auction.html)
   Vanilla JS, no libraries. Data is local: this is the live-round UI,
   wired to work end to end on its own until the backend lands.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------- strings -- */
  var I18N = {
    ar: {
      brandSub: 'بوس راش · المزاد المباشر للبطاقات النادرة',
      userLine: 'مستوى 48 · كريم',
      userSub: 'لاعب أسطوري',
      coinsUnit: 'عملة ذهبية',
      walletTag: 'Mini now tokens',
      title: 'المزاد المباشر: بطاقات أسطورية محدودة',
      live: 'مباشر',
      viewersLbl: 'مزايد مباشر',
      exit: 'مغادرة المزاد',
      stageTitle: 'جولة المزاد',
      specsTitle: 'مواصفات المادة المعروضة',
      kCard: 'البطاقة:',
      kRarity: 'الندرة:',
      kAbility: 'قدرة خاصة:',
      kSeason: 'تاريخ الإصدار:',
      kMinInc: 'الحد الأدنى للزيادة:',
      lastSale: 'آخر بيع مشابه:',
      coin: 'عملة',
      clockLbl: 'الوقت المتبقي للجولة',
      statPower: 'القدرة',
      statAtk: 'الهجوم',
      statHp: 'الصحة',
      topBid: 'أعلى مزايدة حالية:',
      holder: 'صاحب العرض:',
      allIn: 'مزايدة الكل · All-In',
      customBid: 'أدخل مزايدة مخصصة:',
      confirmBid: 'تأكيد المزايدة',
      logTitle: 'سجل المزادات الحية',
      alertT: 'اشتعل المزاد!',
      alertB: 'المزايدة التالية:',
      chatPh: 'أرسل تشجيع / تعليق...',
      balance: 'رصيدك المتاح للمزايدة:',
      queue: 'قائمة الانتظار',
      nextCard: 'البطاقة التالية:',
      sold: 'بيعت!',
      soldTo: 'الفائز:',
      bidVerb: 'زايد',
      youTag: 'أنت',
      agoNow: 'منذ ثانية',
      agoSec: 'منذ {n} ثانية',
      agoMin: 'منذ {n} دقيقة',
      notifTitle: 'الإشعارات',
      notif1: 'تمت زيادة مزايدتك — العرض الحالي 8,750',
      notif1t: 'منذ 12 ثانية',
      notif2: 'بطاقة جديدة في الطابور: وحش الغفلة',
      notif2t: 'منذ دقيقة',
      notif3: 'مكافأة حضور: +50 عملة أُضيفت لرصيدك',
      notif3t: 'منذ 4 دقائق',
      themeLbl: 'نهاري',
      themeLblDark: 'ليلي',
      helpTitle: 'إزاي المزاد المباشر شغال؟',
      helpIntro: 'جولة واحدة = بطاقة واحدة. الوقت بينتهي، واللي صاحب أعلى مزايدة وقتها بياخد البطاقة.',
      help1k: 'الحد الأدنى للزيادة',
      help1v: 'كل مزايدة لازم تزيد 100 عملة على الأقل عن العرض الحالي.',
      help2k: 'تمديد ضد القنص',
      help2v: 'أي مزايدة في آخر 5 ثواني بترجع الوقت لـ 5 ثواني.',
      help3k: 'مزايدة الكل',
      help3v: 'بتحط كل رصيدك في خانة المبلغ، وبعدها تأكد بنفسك.',
      help4k: 'الرصيد',
      help4v: 'بيتخصم وقت تأكيد المزايدة بس، ومش بيرجع لو خسرت الجولة.',
      ok: 'تمام',
      exitTitle: 'مغادرة المزاد؟',
      exitBody: 'رصيدك ومقتنياتك محفوظين. تقدر ترجع لنفس الجولة طول ما الوقت لسه شغال.',
      exitStay: 'خليك في المزاد',
      exitGo: 'مغادرة',
      ariaBell: 'الإشعارات',
      ariaSound: 'الصوت',
      ariaFull: 'ملء الشاشة',
      ariaHelp: 'قواعد المزاد',
      ariaTheme: 'تبديل الوضع',
      ariaLang: 'تغيير اللغة',
      ariaChat: 'رسالة',
      ariaSend: 'إرسال',
      ariaAmount: 'المبلغ',
      reactFlame: 'نار',
      reactParty: 'احتفال',
      reactCoin: 'عملات',
      reactClap: 'تصفيق',
      tBidPlaced: 'تمت مزايدتك بـ {n}',
      tOutbid: '{n} زايد عليك!',
      tExtended: 'الوقت اتمدد — آخر 5 ثواني',
      tTooLow: 'لازم تزيد {n} على الأقل',
      tNotEnough: 'رصيدك ما يكفيش المزايدة دي',
      tAllIn: 'حطينا كل رصيدك — راجع المبلغ واضغط تأكيد',
      tSold: 'بيعت لـ {n}',
      tNewCard: 'بطاقة جديدة: {n}',
      tMuted: 'الصوت مكتوم',
      tUnmuted: 'الصوت شغال',
      tFull: 'ملء الشاشة',
      tReact: 'وصل تفاعلك',
      tChatEmpty: 'اكتب حاجة الأول'
    },
    en: {
      brandSub: 'Boss Rush · the live rare-card auction',
      userLine: 'Level 48 · Karim',
      userSub: 'Legendary player',
      coinsUnit: 'gold coins',
      walletTag: 'Mini now tokens',
      title: 'Live auction: limited legendary cards',
      live: 'LIVE',
      viewersLbl: 'bidding now',
      exit: 'Leave auction',
      stageTitle: 'Auction round',
      specsTitle: 'Lot details',
      kCard: 'Card:',
      kRarity: 'Rarity:',
      kAbility: 'Special power:',
      kSeason: 'Released:',
      kMinInc: 'Minimum raise:',
      lastSale: 'Last similar sale:',
      coin: 'coins',
      clockLbl: 'Time left in the round',
      statPower: 'Power',
      statAtk: 'Attack',
      statHp: 'Health',
      topBid: 'Current top bid:',
      holder: 'Bid holder:',
      allIn: 'All-In',
      customBid: 'Enter a custom bid:',
      confirmBid: 'Confirm bid',
      logTitle: 'Live bid log',
      alertT: 'The auction is on fire!',
      alertB: 'Next bid:',
      chatPh: 'Send a cheer / comment...',
      balance: 'Your bidding balance:',
      queue: 'Queue',
      nextCard: 'Next card:',
      sold: 'SOLD!',
      soldTo: 'Winner:',
      bidVerb: 'bid',
      youTag: 'you',
      agoNow: '1s ago',
      agoSec: '{n}s ago',
      agoMin: '{n}m ago',
      notifTitle: 'Notifications',
      notif1: 'Your bid was raised — top bid is 8,750',
      notif1t: '12s ago',
      notif2: 'New card in the queue: The Slumber Beast',
      notif2t: '1m ago',
      notif3: 'Attendance bonus: +50 coins added',
      notif3t: '4m ago',
      themeLbl: 'Light',
      themeLblDark: 'Dark',
      helpTitle: 'How the live auction works',
      helpIntro: 'One round, one card. When the clock runs out, the highest bid takes it.',
      help1k: 'Minimum raise',
      help1v: 'Every bid must beat the current top bid by at least 100 coins.',
      help2k: 'Anti-snipe extension',
      help2v: 'Any bid in the last 5 seconds puts the clock back to 5.',
      help3k: 'All-in',
      help3v: 'Fills the amount with your whole balance; you still confirm it yourself.',
      help4k: 'Balance',
      help4v: 'Coins leave your balance only when you confirm a bid, and they do not come back if you lose the round.',
      ok: 'Got it',
      exitTitle: 'Leave the auction?',
      exitBody: 'Your balance and cards are safe. You can come back to this round while the clock is still running.',
      exitStay: 'Stay in the auction',
      exitGo: 'Leave',
      ariaBell: 'Notifications',
      ariaSound: 'Sound',
      ariaFull: 'Full screen',
      ariaHelp: 'Auction rules',
      ariaTheme: 'Switch theme',
      ariaLang: 'Switch language',
      ariaChat: 'Message',
      ariaSend: 'Send',
      ariaAmount: 'Amount',
      reactFlame: 'Fire',
      reactParty: 'Party',
      reactCoin: 'Coins',
      reactClap: 'Applause',
      tBidPlaced: 'Your bid of {n} is in',
      tOutbid: '{n} outbid you!',
      tExtended: 'Clock extended — last 5 seconds',
      tTooLow: 'Raise at least {n}',
      tNotEnough: 'Your balance does not cover that bid',
      tAllIn: 'Whole balance loaded — check the amount and confirm',
      tSold: 'Sold for {n}',
      tNewCard: 'New card: {n}',
      tMuted: 'Sound off',
      tUnmuted: 'Sound on',
      tFull: 'Full screen',
      tReact: 'Reaction sent',
      tChatEmpty: 'Type something first'
    }
  };

  /* ---------------------------------------------------------------- data -- */
  var CARDS = [
    {
      art: 'assets/ui/live/card-lord.jpg', fit: 'cover',
      name: { ar: 'العراب: سيد الظلال', en: 'The Godfather: Lord of Shadows' },
      latin: 'THE GODFATHER',
      meta: { ar: 'أسطورة سينمائية · قدرة (1/1)', en: 'Screen legend · power (1/1)' },
      lot: { ar: 'العراب (سيد الظلال)', en: 'The Godfather (Lord of Shadows)' },
      rarity: { ar: 'أسطوري فريد (1/1)', en: 'Unique legendary (1/1)' },
      ability: { ar: 'مضاعف مكافآت مسابقات الأفلام x3', en: '3x film-quiz reward multiplier' },
      season: { ar: 'موسم 2026', en: 'Season 2026' },
      stats: [99, 99, 98], start: 8750, lastSale: 7400
    },
    {
      art: 'assets/ui/dragon.png', fit: 'contain',
      name: { ar: 'وحش الغفلة', en: 'The Slumber Beast' },
      latin: 'THE SLUMBER BEAST',
      meta: { ar: 'أسطورة رعب · قدرة (1/1)', en: 'Horror legend · power (1/1)' },
      lot: { ar: 'وحش الغفلة', en: 'The Slumber Beast' },
      rarity: { ar: 'أسطوري فريد (1/1)', en: 'Unique legendary (1/1)' },
      ability: { ar: 'مضاعف مكافآت مسابقات الرعب x2', en: '2x horror-quiz reward multiplier' },
      season: { ar: 'موسم 2026', en: 'Season 2026' },
      stats: [94, 97, 96], start: 6200, lastSale: 5900
    },
    {
      art: 'assets/ui/av-03.jpg', fit: 'cover',
      name: { ar: 'حاكم الأقنعة', en: 'The Masked Sovereign' },
      latin: 'MASKED SOVEREIGN',
      meta: { ar: 'أسطورة غموض · قدرة (1/1)', en: 'Mystery legend · power (1/1)' },
      lot: { ar: 'حاكم الأقنعة', en: 'The Masked Sovereign' },
      rarity: { ar: 'أسطوري فريد (1/1)', en: 'Unique legendary (1/1)' },
      ability: { ar: 'مضاعف نقاط المزادات x2', en: '2x auction points multiplier' },
      season: { ar: 'موسم 2026', en: 'Season 2026' },
      stats: [95, 91, 97], start: 7100, lastSale: 6800
    }
  ];

  var YOU = (function () { var m = ''; try { m = (localStorage.getItem('loggedInUser') || '').trim(); } catch (e) {} if (m === 'زائر' || m === 'unknown') m = ''; m = m ? m.charAt(0).toUpperCase() + m.slice(1) : ''; return { id: 'you', name: { ar: '@' + (m || 'لاعب'), en: '@' + (m || 'player') }, av: 'assets/ui/av-01.jpg' }; })();

  var RIVALS = [
    { id: 'ahmed', name: { ar: '@أحمد نوار', en: '@Ahmed Nawar' }, av: 'assets/ui/av-04.jpg' },
    { id: 'basmin', name: { ar: '@باسمين_ف', en: '@Basmin_F' }, av: 'assets/ui/av-02.jpg' },
    { id: 'tarek', name: { ar: '@طارق_99', en: '@Tarek_99' }, av: 'assets/ui/av-03.jpg' },
    { id: 'laila', name: { ar: '@ليلى_نوار', en: '@Laila_Nawar' }, av: 'assets/ui/av-05.jpg' },
    { id: 'nour', name: { ar: '@نور_88', en: '@Nour_88' }, av: 'assets/ui/av-06.jpg' },
    { id: 'omar', name: { ar: '@عمر_الجوكر', en: '@Omar_Joker' }, av: 'assets/ui/pt-avatar-default.png' }
  ];

  var CHATTER = [
    { ar: 'البطاقة دي جامدة!', en: 'That card is wild!' },
    { ar: 'السعر بيطير النهاردة', en: 'Prices are flying today' },
    { ar: 'استنوا عليا أنا جاي', en: 'Wait for me, I am coming' },
    { ar: 'مش هسيبها والله', en: 'I am not letting this one go' },
    { ar: 'بالتوفيق يا شباب', en: 'Good luck everyone' },
    { ar: 'الجولة دي حماس', en: 'This round is intense' },
    { ar: 'أنا واقف عند حدي خلاص', en: 'I am at my limit' },
    { ar: 'الله ينور على المزاد', en: 'Great auction tonight' }
  ];

  /* ---------------------------------------------------------------- state -- */
  var S = {
    lang: 'ar',
    theme: 'dark',
    balance: 14520,
    top: 8750,
    leader: 'ahmed',
    timer: 14,
    minInc: 100,
    card: 0,
    round: 1,
    ended: false,
    sound: false,
    viewers: 1240,
    log: [],
    seq: 0
  };

  var els = {};
  var tick = null, rivalTimer = null, agoTimer = null, soldTimer = null;

  function t(key) {
    var dict = I18N[S.lang] || I18N.ar;
    return dict[key] != null ? dict[key] : key;
  }
  function tf(key, map) {
    var s = t(key);
    for (var k in map) { s = s.replace('{' + k + '}', map[k]); }
    return s;
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function pick(obj) { return obj && obj[S.lang] != null ? obj[S.lang] : (obj && obj.ar) || ''; }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------- sound -- */
  var actx = null;
  function beep(freq, dur, type, when) {
    if (!S.sound) { return; }
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { return; }
      actx = actx || new Ctx();
      var t0 = actx.currentTime + (when || 0);
      var osc = actx.createOscillator();
      var gain = actx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) { /* audio is a nicety, never a blocker */ }
  }
  /* the auction's two moments, from the site's sound engine (assets/ui/pt-sfx.js) */
  function sfxBid() { if (S.sound && window.ptSfx) { window.ptSfx.play('tap'); } }
  function sfxSold() { if (S.sound && window.ptSfx) { window.ptSfx.play('win'); } }

  /* ---------------------------------------------------------------- toast -- */
  function toast(msg, kind) {
    var host = document.getElementById('toasts');
    if (!host) { return; }
    var el = document.createElement('div');
    el.className = 'la-toast' + (kind ? ' la-toast--' + kind : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s ease';
      el.style.opacity = '0';
      setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 260);
    }, 2600);
  }

  /* --------------------------------------------------------------- i18n --- */
  function applyLang() {
    var html = document.documentElement;
    html.lang = S.lang;
    html.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    qa('[data-i18n]').forEach(function (n) {
      var k = n.getAttribute('data-i18n');
      if (I18N[S.lang][k] != null) { n.textContent = I18N[S.lang][k]; }
    });
    qa('[data-i18n-ph]').forEach(function (n) {
      var k = n.getAttribute('data-i18n-ph');
      if (I18N[S.lang][k] != null) { n.setAttribute('placeholder', I18N[S.lang][k]); }
    });
    qa('[data-i18n-aria]').forEach(function (n) {
      var k = n.getAttribute('data-i18n-aria');
      if (I18N[S.lang][k] != null) { n.setAttribute('aria-label', I18N[S.lang][k]); }
    });
    if (els.langLbl) { els.langLbl.textContent = S.lang === 'ar' ? 'EN' : 'AR'; }
    paintCard();
    paintThemeLabel();
    renderLog();
  }

  function paintThemeLabel() {
    if (els.themeLbl) { els.themeLbl.textContent = S.theme === 'dark' ? t('themeLbl') : t('themeLblDark'); }
    if (els.themeIc) {
      els.themeIc.className = 'ic ic--16 ' + (S.theme === 'dark' ? 'ic-sun' : 'ic-moon');
      els.themeIc.src = 'assets/ui/live/' + (S.theme === 'dark' ? 'ic-sun.png' : 'ic-moon.png');
    }
  }

  function setLang(lang) {
    S.lang = lang === 'en' ? 'en' : 'ar';
    try { localStorage.setItem('pt-live-lang', S.lang); } catch (e) {}
    applyLang();
  }

  function setTheme(theme) {
    S.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', S.theme);
    try { localStorage.setItem('pt-live-theme', S.theme); } catch (e) {}
    paintThemeLabel();
  }

  /* ---------------------------------------------------------------- card --- */
  function card() { return CARDS[S.card]; }

  function paintCard() {
    var c = card();
    if (els.cardArt) {
      els.cardArt.src = c.art;
      els.cardArt.className = 'la-card__art' + (c.fit === 'contain' ? ' la-card__art--contain' : '');
      els.cardArt.alt = pick(c.name);
    }
    if (els.thumb) { els.thumb.src = c.art; els.thumb.alt = pick(c.name); }
    if (els.cardName) { els.cardName.textContent = pick(c.name); }
    if (els.cardLatin) { els.cardLatin.textContent = c.latin; }
    if (els.cardMeta) { els.cardMeta.textContent = pick(c.meta); }
    if (els.statPower) { els.statPower.textContent = c.stats[0]; }
    if (els.statAtk) { els.statAtk.textContent = c.stats[1]; }
    if (els.statHp) { els.statHp.textContent = c.stats[2]; }
    if (els.lot) { els.lot.textContent = pick(c.lot); }
    if (els.rarity) { els.rarity.textContent = pick(c.rarity); }
    if (els.ability) { els.ability.textContent = pick(c.ability); }
    if (els.season) { els.season.textContent = pick(c.season); }
    if (els.lastSale) { els.lastSale.textContent = fmt(c.lastSale); }
    if (els.nextCardName) { els.nextCardName.textContent = pick(CARDS[(S.card + 1) % CARDS.length].name); }
  }

  /* ----------------------------------------------------------------- hud --- */
  function paintWallet() {
    if (els.wallet) { els.wallet.textContent = fmt(S.balance); }
    if (els.wallet2) { els.wallet2.textContent = fmt(S.balance); }
    if (els.viewers) { els.viewers.textContent = fmt(S.viewers); }
  }

  function paintClock() {
    var total = Math.max(0, S.timer);
    var mm = Math.floor(total / 60), ss = total % 60;
    var str = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    if (els.clockDigits) {
      var cells = els.clockDigits.children;
      if (cells.length !== 5) {
        els.clockDigits.innerHTML = '';
        for (var i = 0; i < 5; i++) {
          var cell = document.createElement('span');
          cell.className = i === 2 ? 'la-digit la-digit--colon' : 'la-digit';
          els.clockDigits.appendChild(cell);
        }
        cells = els.clockDigits.children;
      }
      for (var j = 0; j < 5; j++) {
        var ch = str.charAt(j);
        cells[j].style.setProperty('--d', ch === ':' ? 10 : parseInt(ch, 10));
      }
    }
    if (els.clock) { els.clock.classList.toggle('is-low', S.timer <= 5); }
  }

  function paintTopBid(bump) {
    if (els.topBid) { els.topBid.textContent = fmt(S.top); }
    if (els.topBidder) {
      els.topBidder.textContent = S.leader === 'you' ? pick(YOU.name) : pick(rivalById(S.leader).name);
    }
    if (els.need) { els.need.textContent = fmt(S.top + S.minInc); }
    if (bump && els.topBidBox) {
      els.topBidBox.classList.remove('is-bump');
      void els.topBidBox.offsetWidth;
      els.topBidBox.classList.add('is-bump');
    }
  }

  function rivalById(id) {
    for (var i = 0; i < RIVALS.length; i++) { if (RIVALS[i].id === id) { return RIVALS[i]; } }
    return RIVALS[0];
  }
  function whoById(id) { return id === 'you' ? YOU : rivalById(id); }

  function syncBidControls() {
    var min = S.top + S.minInc;
    var max = Math.max(min, S.balance);
    if (els.range) {
      els.range.min = String(min);
      els.range.max = String(max);
      if (Number(els.range.value) < min || Number(els.range.value) > max) { els.range.value = String(Math.min(min, max)); }
      paintRange();
    }
    if (els.amount) {
      var v = Number(els.amount.value);
      if (!v || v < min || v > max) { els.amount.value = String(min); }
    }
    if (els.amtBox) { els.amtBox.classList.remove('is-bad'); }
    qa('[data-inc]').forEach(function (b) {
      var inc = Number(b.getAttribute('data-inc'));
      b.disabled = S.ended || (S.top + inc) > S.balance;
    });
  }

  function paintRange() {
    if (!els.range) { return; }
    var min = Number(els.range.min), max = Number(els.range.max), v = Number(els.range.value);
    var pct = max > min ? ((v - min) / (max - min)) * 100 : 100;
    els.range.style.setProperty('--la-pct', pct + '%');
  }

  /* ----------------------------------------------------------------- log --- */
  function ago(ts) {
    var sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (sec < 2) { return t('agoNow'); }
    if (sec < 60) { return tf('agoSec', { n: sec }); }
    return tf('agoMin', { n: Math.round(sec / 60) });
  }

  function addLog(row) {
    row.ts = row.ts || Date.now();
    row.id = ++S.seq;
    S.log.push(row);
    if (S.log.length > 80) { S.log.splice(0, S.log.length - 80); }
    renderLog();
  }

  function rowEl(row, isLead) {
    var who = whoById(row.who);
    var li = document.createElement('li');
    li.className = 'la-row' + (isLead ? ' la-row--lead' : '') + (row.who === 'you' ? ' la-row--you' : '') +
      (row.kind === 'chat' ? ' la-row--chat' : '') + (row.kind === 'react' ? ' la-row--react' : '');

    var av = document.createElement('img');
    av.className = 'la-row__av';
    av.src = who.av;
    av.alt = '';
    li.appendChild(av);

    var bubble = document.createElement('div');
    bubble.className = 'la-row__bubble';

    var name = document.createElement('span');
    name.className = 'la-row__name';
    name.textContent = pick(who.name);
    if (row.who === 'you') {
      var tag = document.createElement('span');
      tag.className = 'la-row__tag';
      tag.textContent = t('youTag');
      name.appendChild(document.createTextNode(' '));
      name.appendChild(tag);
    }
    bubble.appendChild(name);

    if (row.kind === 'bid') {
      var line = document.createElement('span');
      line.className = 'la-row__line';
      var verb = document.createElement('span');
      verb.textContent = t('bidVerb');
      var coin = document.createElement('img');
      coin.className = 'ic ic-coin';
      coin.src = 'assets/ui/coin.png';
      coin.alt = '';
      coin.setAttribute('aria-hidden', 'true');
      var amt = document.createElement('b');
      amt.textContent = fmt(row.amount);
      var when = document.createElement('span');
      when.className = 'la-row__when';
      when.setAttribute('data-ts', String(row.ts));
      when.textContent = ago(row.ts);
      line.appendChild(verb);
      line.appendChild(coin);
      line.appendChild(amt);
      line.appendChild(when);
      bubble.appendChild(line);
    } else if (row.kind === 'chat') {
      var txt = document.createElement('span');
      txt.className = 'la-row__line';
      txt.textContent = row.text;
      bubble.appendChild(txt);
    } else {
      var rl = document.createElement('span');
      rl.className = 'la-row__react';
      var ic = document.createElement('img');
      ic.src = row.react === 'coin' ? 'assets/ui/coin.png' : 'assets/ui/live/ic-' + row.react + '.png';
      ic.alt = '';
      var lab = document.createElement('span');
      lab.textContent = t('react' + row.react.charAt(0).toUpperCase() + row.react.slice(1));
      rl.appendChild(ic);
      rl.appendChild(lab);
      bubble.appendChild(rl);
    }

    li.appendChild(bubble);

    if (isLead) {
      var hm = document.createElement('span');
      hm.className = 'la-row__hammer';
      var hi = document.createElement('img');
      hi.className = 'ic ic-hammer ic--18';
      hi.src = 'assets/ui/live/ic-hammer.png';
      hi.alt = '';
      hi.setAttribute('aria-hidden', 'true');
      hm.appendChild(hi);
      li.appendChild(hm);
    }
    return li;
  }

  function renderLog() {
    if (!els.log) { return; }
    var lead = null, rest = [], i, row;
    for (i = S.log.length - 1; i >= 0; i--) {
      row = S.log[i];
      if (!lead && row.kind === 'bid' && row.amount === S.top && row.who === S.leader) { lead = row; continue; }
      rest.push(row);
    }
    els.log.innerHTML = '';
    if (lead) { els.log.appendChild(rowEl(lead, true)); }
    for (i = 0; i < rest.length && i < 14; i++) { els.log.appendChild(rowEl(rest[i], false)); }
  }

  function seedLog() {
    var order = ['ahmed', 'basmin', 'tarek', 'laila', 'nour'];
    var steps = [0, 300, 600, 900, 1200];
    var now = Date.now();
    S.log = [];
    for (var i = 0; i < 4; i++) {
      var who = order[(S.card + i) % order.length];
      S.log.push({
        kind: 'bid', who: who, amount: Math.max(100, S.top - steps[i]),
        ts: now - i * 5200, id: ++S.seq
      });
    }
    S.log.push({ kind: 'chat', who: 'laila', text: pick(CHATTER[0]), ts: now - 8000, id: ++S.seq });
    renderLog();
  }

  /* ---------------------------------------------------------------- bids --- */
  function maybeExtend() {
    if (S.timer <= 5 && !S.ended) {
      S.timer = 5;
      paintClock();
      toast(t('tExtended'), 'ok');
    }
  }

  function placeBid(amount, who) {
    if (S.ended) { return false; }
    if (who === 'you') {
      if (amount < S.top + S.minInc) { toast(tf('tTooLow', { n: fmt(S.top + S.minInc) }), 'bad'); return false; }
      if (amount > S.balance) { toast(t('tNotEnough'), 'bad'); return false; }
      S.balance -= amount;
      paintWallet();
    }
    var wasLeader = S.leader;
    S.top = amount;
    S.leader = who;
    addLog({ kind: 'bid', who: who, amount: amount });
    paintTopBid(true);
    syncBidControls();
    maybeExtend();
    sfxBid();
    if (who === 'you') { toast(tf('tBidPlaced', { n: fmt(amount) }), 'ok'); }
    else if (wasLeader === 'you') { toast(tf('tOutbid', { n: pick(rivalById(who).name) }), 'bad'); }
    return true;
  }

  function confirmBid() {
    if (S.ended) { return; }
    var v = Number(els.amount && els.amount.value);
    if (!v) { v = S.top + S.minInc; }
    if (v < S.top + S.minInc) {
      if (els.amtBox) { els.amtBox.classList.add('is-bad'); }
      toast(tf('tTooLow', { n: fmt(S.top + S.minInc) }), 'bad');
      return;
    }
    if (v > S.balance) {
      if (els.amtBox) { els.amtBox.classList.add('is-bad'); }
      toast(t('tNotEnough'), 'bad');
      return;
    }
    placeBid(Math.round(v), 'you');
  }

  function allIn() {
    if (S.ended) { return; }
    if (els.amount) { els.amount.value = String(S.balance); }
    if (els.range) { els.range.value = String(S.balance); paintRange(); }
    if (els.amount) { els.amount.focus(); }
    toast(t('tAllIn'), 'ok');
  }

  /* --------------------------------------------------------------- clock --- */
  function startClock() {
    stopClock();
    tick = setInterval(function () {
      if (S.ended || S.freeze) { return; }
      S.timer -= 1;
      paintClock();
      if (S.timer <= 0) { endRound(); }
    }, 1000);
  }
  function stopClock() { if (tick) { clearInterval(tick); tick = null; } }

  function endRound() {
    S.ended = true;
    stopClock();
    stopRivals();
    var winner = whoById(S.leader);
    if (els.soldWho) { els.soldWho.textContent = pick(winner.name); }
    if (els.soldFor) { els.soldFor.textContent = fmt(S.top); }
    if (els.sold) { els.sold.hidden = false; }
    sfxSold();
    toast(tf('tSold', { n: fmt(S.top) }), 'ok');
    soldTimer = setTimeout(nextRound, 5200);
  }

  function nextRound() {
    if (soldTimer) { clearTimeout(soldTimer); soldTimer = null; }
    S.round += 1;
    S.card = (S.card + 1) % CARDS.length;
    S.ended = false;
    S.top = card().start;
    S.leader = 'ahmed';
    S.timer = 14;
    if (els.sold) { els.sold.hidden = true; }
    if (els.amount) { els.amount.value = String(S.top + S.minInc); }
    if (els.range) { els.range.value = String(S.top + S.minInc); }
    paintCard();
    paintTopBid();
    paintClock();
    syncBidControls();
    seedLog();
    startClock();
    startRivals();
    toast(tf('tNewCard', { n: pick(card().name) }), 'ok');
  }

  /* -------------------------------------------------------------- rivals --- */
  function startRivals() {
    stopRivals();
    (function loop() {
      var delay = 5200 + Math.random() * 5200;
      rivalTimer = setTimeout(function () {
        if (!S.ended) { rivalTurn(); }
        loop();
      }, delay);
    })();
  }
  function stopRivals() { if (rivalTimer) { clearTimeout(rivalTimer); rivalTimer = null; } }

  function rivalTurn() {
    var pool = RIVALS.filter(function (r) { return r.id !== S.leader; });
    var rival = pool[Math.floor(Math.random() * pool.length)];
    var dice = Math.random();

    if (dice < 0.18) {
      addLog({ kind: 'chat', who: rival.id, text: pick(CHATTER[Math.floor(Math.random() * CHATTER.length)]) });
      return;
    }
    if (dice < 0.30) {
      var keys = ['flame', 'party', 'coin', 'clap'];
      var k = keys[Math.floor(Math.random() * keys.length)];
      bumpReact(k, 1 + Math.floor(Math.random() * 3));
      addLog({ kind: 'react', who: rival.id, react: k });
      return;
    }
    var steps = [1, 1, 2, 2, 3];
    var inc = S.minInc * steps[Math.floor(Math.random() * steps.length)];
    var amount = S.top + inc;
    if (amount > 13200) { return; }
    if (S.balance > 0 && amount > S.balance + 2600) { return; }
    placeBid(amount, rival.id);
  }

  /* ------------------------------------------------------------ reactions --- */
  var REACT_EL = { flame: 'rFlame', party: 'rParty', coin: 'rCoin', clap: 'rClap' };
  var REACT_N = { flame: 128, party: 64, coin: 212, clap: 39 };

  function bumpReact(key, by) {
    REACT_N[key] = (REACT_N[key] || 0) + (by || 1);
    var el = els[REACT_EL[key]];
    if (el) { el.textContent = fmt(REACT_N[key]); }
  }

  function sendReact(key, btn) {
    bumpReact(key, 1);
    addLog({ kind: 'react', who: 'you', react: key });
    if (btn) {
      btn.classList.remove('is-pop');
      void btn.offsetWidth;
      btn.classList.add('is-pop');
    }
    toast(t('tReact'), 'ok');
  }

  /* ----------------------------------------------------------------- ui ---- */
  function cache() {
    qa('[data-r]').forEach(function (n) { els[n.getAttribute('data-r')] = n; });
    els.clock = q('.la-clock');
    els.clockDigits = q('[data-r="clockDigits"]');
    els.cardName = q('.la-card__name');
    els.cardLatin = q('.la-card__latin');
    els.cardMeta = q('.la-card__meta');
    els.lot = q('[data-i18n="cardName"]');
    els.rarity = q('[data-i18n="cardRarity"]');
    els.ability = q('[data-i18n="cardAbility"]');
    els.season = q('[data-i18n="cardSeason"]');
    els.themeLbl = q('[data-act="theme"] b');
    els.langLbl = q('[data-r="langLbl"]');
    els.notifPop = document.getElementById('notifPop');
    els.helpModal = document.getElementById('helpModal');
    els.exitModal = document.getElementById('exitModal');
  }

  function closePop() { if (els.notifPop) { els.notifPop.hidden = true; } }
  function openModal(which) { if (which) { which.hidden = false; } }
  function closeModal(which) { if (which) { which.hidden = true; } }

  function bind() {
    qa('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        var act = btn.getAttribute('data-act');
        if (act === 'exit') { ev.preventDefault(); openModal(els.exitModal); return; }
        if (act === 'bell') {
          if (els.notifPop) {
            els.notifPop.hidden = !els.notifPop.hidden;
            if (!els.notifPop.hidden && els.notifDot) { els.notifDot.style.display = 'none'; }
          }
          return;
        }
        if (act === 'sound') {
          S.sound = !S.sound;
          btn.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
          if (els.soundIc) {
            els.soundIc.className = 'ic ic--18 ' + (S.sound ? 'ic-sound' : 'ic-mute');
            els.soundIc.src = 'assets/ui/live/' + (S.sound ? 'ic-sound.png' : 'ic-mute.png');
          }
          toast(S.sound ? t('tUnmuted') : t('tMuted'), 'ok');
          if (S.sound) { sfxBid(); }
          return;
        }
        if (act === 'full') {
          var root = document.documentElement;
          if (document.fullscreenElement) { document.exitFullscreen(); }
          else if (root.requestFullscreen) { root.requestFullscreen().catch(function () {}); }
          toast(t('tFull'), 'ok');
          return;
        }
        if (act === 'help') { openModal(els.helpModal); return; }
        if (act === 'theme') { setTheme(S.theme === 'dark' ? 'light' : 'dark'); return; }
        if (act === 'lang') { setLang(S.lang === 'ar' ? 'en' : 'ar'); return; }
        if (act === 'allin') { allIn(); return; }
        if (act === 'confirm') { confirmBid(); return; }
      });
    });

    qa('[data-inc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inc = Number(btn.getAttribute('data-inc'));
        var amount = S.top + inc;
        if (amount > S.balance) { toast(t('tNotEnough'), 'bad'); return; }
        placeBid(amount, 'you');
      });
    });

    qa('[data-react]').forEach(function (btn) {
      btn.addEventListener('click', function () { sendReact(btn.getAttribute('data-react'), btn); });
    });

    if (els.range) {
      els.range.addEventListener('input', function () {
        if (els.amount) { els.amount.value = els.range.value; }
        paintRange();
        if (els.amtBox) { els.amtBox.classList.remove('is-bad'); }
      });
    }
    if (els.amount) {
      els.amount.addEventListener('input', function () {
        var v = Number(els.amount.value);
        if (els.range && v >= Number(els.range.min) && v <= Number(els.range.max)) {
          els.range.value = String(v);
          paintRange();
        }
        if (els.amtBox) { els.amtBox.classList.remove('is-bad'); }
      });
      els.amount.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); confirmBid(); }
      });
    }

    if (els.chatForm) {
      els.chatForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var v = (els.chatInput.value || '').trim();
        if (!v) { toast(t('tChatEmpty'), 'bad'); return; }
        addLog({ kind: 'chat', who: 'you', text: v.slice(0, 90) });
        els.chatInput.value = '';
      });
    }

    qa('[data-close]').forEach(function (n) {
      n.addEventListener('click', function () {
        var which = n.getAttribute('data-close');
        if (which === 'help') { closeModal(els.helpModal); }
        if (which === 'exit') { closeModal(els.exitModal); }
      });
    });

    document.addEventListener('click', function (ev) {
      if (!els.notifPop || els.notifPop.hidden) { return; }
      if (els.notifPop.contains(ev.target)) { return; }
      if (ev.target.closest && ev.target.closest('[data-act="bell"]')) { return; }
      closePop();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') { return; }
      closePop();
      closeModal(els.helpModal);
      closeModal(els.exitModal);
    });
  }

  function init() {
    cache();
    try {
      var l = localStorage.getItem('pt-live-lang');
      if (l === 'en' || l === 'ar') { S.lang = l; }
      var th = localStorage.getItem('pt-live-theme');
      if (th === 'light' || th === 'dark') { S.theme = th; }
    } catch (e) {}
    try {
      var params = new URLSearchParams(location.search);
      var qt = params.get('theme');
      if (qt === 'light' || qt === 'dark') { S.theme = qt; }
      var ql = params.get('lang');
      if (ql === 'en' || ql === 'ar') { S.lang = ql; }
      if (params.get('freeze') === '1') { S.freeze = true; }
    } catch (e) {}
    document.documentElement.setAttribute('data-theme', S.theme);
    bind();
    seedLog();
    paintCard();
    paintWallet();
    paintClock();
    paintTopBid();
    applyLang();
    syncBidControls();
    if (!S.freeze) { startClock(); startRivals(); }
    agoTimer = setInterval(function () {
      qa('.la-row__when').forEach(function (n) {
        var ts = Number(n.getAttribute('data-ts'));
        if (ts) { n.textContent = ago(ts); }
      });
    }, 5000);
    setInterval(function () {
      S.viewers = Math.max(900, S.viewers + Math.round((Math.random() - 0.45) * 14));
      if (els.viewers) { els.viewers.textContent = fmt(S.viewers); }
    }, 9000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
