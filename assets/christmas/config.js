/* ==========================================================================
   Boss Rush — Christmas World · config
   --------------------------------------------------------------------------
   Pure data, no logic. The engine is assets/christmas/christmas.js; the
   Control Center (admin.html → عالم الكريسماس) reads and writes this shape.

   This file is the only source of the season. Nothing is fetched: the
   database is open, and a config that can arrive over the wire is a config
   that can arrive from anyone — including the `module` path that becomes a
   <script src>. Changing the season means editing this file and deploying.

   A preview may override flags and dates from a draft in the browser's own
   localStorage. It cannot add a system, rename one, or name a script: the
   engine rebuilds every id from this file and takes module, status and page
   from here only.

   Dates are ISO strings. Keep an explicit offset in this file (+02:00 in
   December and January in Cairo) or use a Z timestamp; a bare wall clock
   would be read in the visitor's own timezone.

   Every entry in `systems` is an independent unit:
     enabled  — the switch the Control Center flips
     status   — 'live' (a module file exists) or 'planned' (reserved, no file yet)
     page     — for surface 'page' only, and it must be the file that actually
                exists. The engine compares the last path segment against the
                current page, so a guessed path is a dead page. Empty means the
                module mounts wherever the season puts it.
     listed   — games only, and opt-in: only listed:true appears in the rotating
                games list (PTChristmasGames.list()). A game that is out of
                rotation says listed:false and can never be picked by a link
                builder that reads that list.
     module   — loaded only when that system is on and the season is live
     always   — true means the module mounts whenever its own flag is on, even
                out of season, because it has to switch its layer off too
     surface  — 'overlay' (default: a strip over the page) or 'page' (the system
                owns a page of its own; `page` names it, and it mounts into
                [data-xm-mount="<id>"] on that page even when the season is not
                running, so the page can say the season is closed instead of
                being blank). The one exception is the master switch: with
                enabled:false at the top of this file nothing mounts anywhere,
                which is how this ships.
   ========================================================================== */
window.CHRISTMAS_CONFIG = {
  version: 1,
  label: { ar: 'عالم الكريسماس', en: 'Christmas World' },

  /* The season is open: it follows the window below. Turning it off again is a
     deliberate act — edit this file, or use the Control Center, and deploy.
     `status` is about readiness (a module exists); `enabled` is about whether a
     system runs. Only the systems whose modules are on main are enabled. */
  enabled: true,
  /* 'auto' follows the dates · 'on' forces the season · 'off' kills it */
  force: 'auto',

  season: {
    start: '2026-12-01T00:00:00+02:00',
    end: '2027-01-08T00:00:00+02:00'
  },

  /* Every system is an independent unit behind its own flag, grouped the way
     he ordered the build: Foundation, Gameplay, Progression, Social,
     Immersion, Live Operations. `status:'live'` means a module file exists and
     the engine loads it when the flag is on; `planned` reserves the entry for
     whoever builds it and the engine never asks for a file that is not there.
     The engine's own primitives (season state, event schedule, world unlock
     dates, asset loading, language, motion) are not toggles: they are what
     these systems hang off, and they live in christmas.js. */
  systems: {
    /* ---- Foundation ---- */
    atmosphere: {
      order: 1, group: 'foundation', enabled: true, status: 'live', always: true,
      module: 'assets/christmas/systems/atmosphere.js',
      ar: 'الأجواء الشتوية', en: 'Winter atmosphere',
      note: 'الثلج والزينة والهوية الموسمية اللي على كل صفحة'
    },
    identity: {
      order: 2, group: 'foundation', enabled: false, status: 'planned', module: '',
      ar: 'الهوية البصرية الكاملة', en: 'Visual identity',
      note: 'أزرار وكروت ونوافذ وأيقونات وحركات انتقال خاصة بالموسم'
    },
    world: {
      order: 3, group: 'foundation', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'العالم والمناطق والخريطة', en: 'World, regions & map',
      note: 'سبع مناطق وخريطة عالم، كل منطقة صفحة بأجوائها'
    },
    weather: {
      order: 4, group: 'foundation', enabled: false, status: 'planned', module: '',
      ar: 'الطقس والوقت', en: 'Weather & time of day',
      note: 'ثلج ورياح وليل ونهار بيتغيروا على المنطقة والوقت'
    },

    'christmas-cast': {
      order: 40, group: 'foundation', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-cast.js',
      ar: 'طاقم الكريسماس', en: 'Christmas cast',
      note: 'شخصيات الموسم وزعماؤه'
    },

    /* ---- Gameplay ---- */
    'christmas-quests': {
      order: 5, group: 'gameplay', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-quests.js',
      ar: 'القصة والمهام', en: 'Story and quests',
      note: 'قصة الموسم والمهام اليومية والأسبوعية — التقدم بيتحفظ مع موديول المهام'
    },
    games: {
      order: 7, group: 'gameplay', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'الألعاب الموسمية', en: 'Seasonal games',
      note: 'عشر ألعاب، كل واحدة بنقاط ونتيجة ومكافأة'
    },
    bosses: {
      order: 8, group: 'gameplay', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'الزعماء والشخصيات', en: 'Bosses & characters',
      note: 'زعماء الموسم وشخصياته ومواجهاتهم'
    },
    advent: {
      order: 9, group: 'gameplay', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'تقويم الكريسماس', en: 'Advent calendar',
      note: 'باب كل يوم بهدية، والمحتوى بيتفتح بالتاريخ'
    },
    exploration: {
      order: 10, group: 'gameplay', enabled: false, status: 'planned', module: '',
      ar: 'الاستكشاف', en: 'Exploration',
      note: 'هدايا مخفية وأسرار في المناطق'
    },

    /* the three games with pages of their own: page-bound, so they mount on
       their page even out of season and can say the season is closed */
    'christmas-trivia': {
      order: 10, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/trivia.html',
      module: 'assets/christmas/systems/christmas-trivia.js',
      ar: 'ترافيا الكريسماس', en: 'Christmas Trivia',
      note: 'أسئلة كريسماس بنقاط ووقت'
    },
    'christmas-memory': {
      order: 11, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/memory.html',
      module: 'assets/christmas/systems/christmas-memory.js',
      ar: 'ذاكرة سانتا', en: "Santa's Memory",
      note: 'لعبة ذاكرة بكروت موسمية'
    },
    'christmas-gifthunt': {
      order: 12, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/gift-hunt.html',
      module: 'assets/christmas/systems/christmas-gifthunt.js',
      ar: 'البحث عن الهدايا', en: 'Gift Hunt',
      note: 'هدايا مخفية في الصفحة'
    },

    'christmas-snowball': {
      order: 13, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/snowball.html',
      module: 'assets/christmas/systems/christmas-snowball.js',
      ar: 'معركة كرات التلج', en: 'Snowball Fight',
      note: 'معركة كرات تلج'
    },
    'christmas-reindeer': {
      order: 14, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/reindeer.html',
      module: 'assets/christmas/systems/christmas-reindeer.js',
      ar: 'سباق الرنة', en: 'Reindeer Race',
      note: 'سباق رنة'
    },
    'christmas-icepuzzle': {
      order: 15, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/ice-puzzle.html',
      module: 'assets/christmas/systems/christmas-icepuzzle.js',
      ar: 'لغز التلج', en: 'Ice Puzzle',
      note: 'لغز جليد'
    },
    'christmas-riddles': {
      order: 16, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/riddles.html',
      module: 'assets/christmas/systems/christmas-riddles.js',
      ar: 'ألغاز الكريسماس', en: 'Christmas Riddles',
      note: 'ألغاز موسمية'
    },
    'christmas-song': {
      order: 17, group: 'gameplay', enabled: true, status: 'live',
      listed: true,
      surface: 'page', page: 'xmas/games/guess-the-song.html',
      module: 'assets/christmas/systems/christmas-song.js',
      ar: 'خمّن الترنيمة', en: 'Guess the Song',
      note: 'خمّن الترنيمة من مقطع'
    },

    'christmas-spotdiff': {
      order: 18, group: 'gameplay', enabled: true, status: 'live',
      listed: false,     /* deliberately out of the rotating games list */
      surface: 'page', page: 'xmas/games/find-the-difference.html',
      module: 'assets/christmas/systems/christmas-spotdiff.js',
      ar: 'لاقي الفرق', en: 'Find the Difference',
      note: 'لاقي الفرق بين صورتين'
    },

    /* ---- Progression ---- */
    economy: {
      order: 11, group: 'progression', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'الاقتصاد الموسمي', en: 'Seasonal economy',
      note: 'عملة الموسم (ثلج) — مش هتشتغل قبل مسار كتابة موثوق'
    },
    collectibles: {
      order: 12, group: 'progression', enabled: false, status: 'planned', module: '',
      ar: 'المقتنيات والمجموعات', en: 'Collectibles & collections',
      note: 'كروت وشخصيات ومجموعات موسمية'
    },
    crafting: {
      order: 13, group: 'progression', enabled: false, status: 'planned', module: '',
      ar: 'التصنيع', en: 'Crafting',
      note: 'تجميع مواد الموسم وتصنيع حاجات منها'
    },
    winterpass: {
      order: 14, group: 'progression', enabled: false, status: 'planned', module: '',
      surface: 'page',
      ar: 'Winter Pass', en: 'Winter Pass',
      note: 'مسار موسمي بمكافآت متدرجة'
    },

    /* ---- Social ---- */
    /* these four arrive from the social module: one file each under
       assets/christmas/systems/, mounted inline into the slot the page gives
       them ([data-xm-mount="<id>"]), and off until their pages carry the slot */
    'christmas-factions': {
      order: 14, group: 'social', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-factions.js',
      ar: 'الفرق الموسمية', en: 'Christmas factions',
      note: 'فرق الموسم والتنافس بينها'
    },
    'christmas-mail': {
      order: 15, group: 'social', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-mail.js',
      ar: 'البريد الموسمي', en: 'Christmas mail',
      note: 'رسائل من الشخصيات وبطاقات تهنئة'
    },
    'christmas-gifts': {
      order: 16, group: 'social', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-gifts.js',
      ar: 'الهدايا', en: 'Gifting',
      note: 'إهداء بين اللاعبين وحدود واضحة للاستغلال'
    },
    'christmas-leaderboard': {
      order: 17, group: 'social', enabled: false, status: 'planned', surface: 'inline',
      module: 'assets/christmas/systems/christmas-leaderboard.js',
      ar: 'المتصدرين', en: 'Season leaderboard',
      note: 'ترتيب الموسم على مستوى الموقع'
    },

    /* ---- Immersion ---- */
    music: {
      order: 19, group: 'immersion', enabled: false, status: 'planned', module: '',
      ar: 'الموسيقى والإذاعة', en: 'Music & radio',
      note: 'موسيقى موسمية وإذاعة بأخبار العالم'
    },
    'christmas-identity': {
      order: 34, group: 'social', enabled: false, status: 'planned', surface: 'decorate',
      module: 'assets/christmas/systems/christmas-identity.js',
      ar: 'الهوية الشتوية للاعب', en: 'Winter identity',
      note: 'إطار وخلفية وتاج موسمي على البروفايل والتعليقات'
    },

    /* ---- Immersion, from the immersion module ---- */
    'christmas-objects': {
      order: 40, group: 'immersion', enabled: true, status: 'live', surface: 'inline',
      module: 'assets/christmas/systems/christmas-objects.js',
      ar: 'قرية الشتاء', en: 'Winter Village',
      note: 'قرية الشتاء ومقتنياتها في البيت'
    },
    'christmas-radio': {
      order: 41, group: 'immersion', enabled: true, status: 'live', surface: 'inline',
      module: 'assets/christmas/systems/christmas-radio.js',
      ar: 'إذاعة القطب الشمالي', en: 'North Pole Radio',
      note: 'إذاعة موسمية وأخبار العالم'
    },

    /* ---- Live operations ---- */
    events: {
      order: 21, group: 'liveops', enabled: true, status: 'live',
      module: 'assets/christmas/systems/events.js',
      ar: 'الأحداث الحية', en: 'Live events',
      note: 'شريط الحدث الشغال دلوقتي وعداد للحدث اللي جاي'
    },
    'christmas-events': {
      order: 50, group: 'liveops', enabled: true, status: 'live', surface: 'inline',
      /* It draws into the home page's slot, but its daily-challenge listener is
         the only thing that records a finished season game - so it is loaded on
         every page that can finish one, and draws nothing where there is no
         slot. Without this, finishing Christmas Trivia registered nothing and
         the daily card still said "العب" after a reload. */
      listensEverywhere: true,
      module: 'assets/christmas/systems/christmas-events.js',
      ar: 'أحداث الموسم', en: 'Season events',
      note: 'كروت أحداث الموسم ومواعيدها'
    },
    'christmas-archive': {
      order: 51, group: 'liveops', enabled: true, status: 'live', surface: 'inline',
      module: 'assets/christmas/systems/christmas-archive.js',
      ar: 'أرشيف الموسم', en: 'Season archive',
      note: 'أرشيف المواسم اللي فاتت'
    }

  },

  /* The season's own events. Each has a start and an end and can be switched
     off; `page` stays empty until that event's page exists, and an empty page
     means the banner shows the countdown without a link.
     Nine events, one id per event, no id meaning two things. None of them
     carries a date: each carries an anchor and the engine resolves it from the
     season window, so the two can never disagree. Anchor shapes:
       rel:    [from, to]   days from the season start
       relEnd: [from, to]   days back from the season end
       md:     'MM-DD'      that calendar day, 00:00 to the next midnight
       md + span: N         N whole days from that day
       md + hour + span     a clock-anchored window (the countdown)
     An override may carry an explicit start and end; that wins. The banner counts down to the end of the event that is
     running, not to the end of the season. These dates are a first pass — set
     them in the Control Center. */
  events: [
    /* Anchors, not dates. Every window is derived from the season window above,
       by this file's own rules, so a date exists in exactly one place and the
       season can move without a second list to keep in step. An admin override
       that carries a start and an end still wins — see the Control Center. */
    { id: 'winter-arrival',     enabled: true, anchor: { rel: [0, 5] },      page: '', ar: 'وصول الشتاء', en: 'Winter Arrival' },
    { id: 'santas-arrival',     enabled: true, anchor: { rel: [6, 11] },     page: '', ar: 'وصول سانتا', en: "Santa's Arrival" },
    { id: 'gift-hunt',          enabled: true, anchor: { rel: [12, 17] },    page: '', ar: 'أسبوع البحث عن الهدايا', en: 'Gift Hunt Week' },
    { id: 'krampus-night',      enabled: true, anchor: { rel: [18, 19] },    page: '', ar: 'حدث مواجهة كرامبوس', en: 'Krampus Night' },
    { id: 'christmas-eve',      enabled: true, anchor: { md: '12-24' },      page: '', ar: 'ليلة الكريسماس', en: 'Christmas Eve' },
    { id: 'christmas-day',      enabled: true, anchor: { md: '12-25' },      page: '', ar: 'احتفال يوم الكريسماس', en: 'Christmas Day' },
    { id: 'new-year',           enabled: true, anchor: { md: '12-31', span: 3 },            page: '', ar: 'أيام السنة الجديدة', en: 'New Year' },
    { id: 'new-year-countdown', enabled: true, anchor: { md: '12-31', hour: 18, span: 8, exact: true }, page: '', ar: 'العد التنازلي للسنة الجديدة', en: 'New Year Countdown' },
    { id: 'winter-finale',      enabled: true, anchor: { relEnd: [3, 1] },   page: '', ar: 'ختام الموسم', en: 'Winter Finale' }
  ],

  /* The seven regions. `id` and `unlockAt` are what the engine and the region
     pages will use; `ar`/`en` are editable labels until the region names from
     the spec land. */
  regions: [
    { id: 'christmas-village', enabled: true, unlockAt: '2026-12-01T00:00:00+02:00', ar: 'قرية الكريسماس', en: 'Christmas Village' },
    { id: 'santas-workshop',   enabled: true, unlockAt: '2026-12-04T00:00:00+02:00', ar: 'ورشة سانتا', en: "Santa's Workshop" },
    { id: 'frozen-forest',     enabled: true, unlockAt: '2026-12-08T00:00:00+02:00', ar: 'الغابة المتجمدة', en: 'Frozen Forest' },
    { id: 'ice-castle',        enabled: true, unlockAt: '2026-12-12T00:00:00+02:00', ar: 'قلعة الجليد', en: 'Ice Castle' },
    { id: 'reindeer-stable',   enabled: true, unlockAt: '2026-12-16T00:00:00+02:00', ar: 'إسطبل الرنة', en: 'Reindeer Stable' },
    { id: 'christmas-market',  enabled: true, unlockAt: '2026-12-20T00:00:00+02:00', ar: 'سوق الكريسماس', en: 'Christmas Market' },
    { id: 'north-pole',        enabled: true, unlockAt: '2026-12-26T00:00:00+02:00', ar: 'القطب الشمالي', en: 'The North Pole' }
  ]
};
