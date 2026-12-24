/* Boss Rush — the search index for search.html.
   ---------------------------------------------------------------------------
   Generated from the site's own sources, not typed by hand:

     quiz     assets/data/quiz-catalog.js  (names, genres, quiz page)
     part     questions.js                 (every part of every quiz + how many questions)
     shop     assets/shop/shop.js          (ITEMS: the shelf's names and descriptions)
     game     rooms.html                   (the five party games and battles)
     xmas     assets/christmas/config.js   (the seasonal games that have a live page)
     story    features/story-mode.js       (chapters and their stages, with the stage link)
     quest    features/daily-quests.js     (daily and weekly quests)
     kingdom  world-map.html               (the seven kingdoms)
     page     every player-facing page and tool in the repo, plus the nested
              views that read their own state from the URL (users.html?tab=,
              messages.html?tab=system, index.html?signin=1)

   Achievements (assets/ui/pt-achievements-data.js) and cards
   (features/cards-data.js, features/card-shop-cards.js) are NOT copied here:
   search.html imports those two files directly, so they are always current.

   A row is {a: Arabic, e: English, sa: Arabic sub-line, se: English sub-line,
   h: the page it lives on, w: extra words it should be found by}.
   Adding a quiz, a shop item, a kingdom or a page means adding its row here
   too, or search will not see it.

   Left out on purpose: staff consoles (staff-gate.js), the "page removed"
   notices (community quizzes, chat, play/preview-community-quiz), redirect
   aliases (quizzes.html -> library.html), the offline fallback, the banned
   notice and the dev tools. None of them is a destination a player can land on.
   --------------------------------------------------------------------------- */
window.PT_SEARCH_INDEX = {
 "quiz": [
  {
   "a": "أنابيل",
   "e": "Annabelle",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "Annabelle Quiz.html",
   "w": "Annabelle annabelle رعب Horror"
  },
  {
   "a": "الكونجورينج",
   "e": "The Conjuring",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "Conjuring Quiz.html",
   "w": "The Conjuring conjuring رعب Horror"
  },
  {
   "a": "الراهبة",
   "e": "The Nun",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "The Nun Quiz.html",
   "w": "The Nun TheNun رعب Horror"
  },
  {
   "a": "فايف نايتس",
   "e": "FNAF",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "FNAF Quiz.html",
   "w": "FNAF FNAF رعب Horror"
  },
  {
   "a": "قطار بوسان",
   "e": "Train to Busan",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "Train to Busan Quiz.html",
   "w": "Train to Busan TrainToBusan رعب Horror"
  },
  {
   "a": "سكريم",
   "e": "Scream",
   "sa": "رعب · كويز رسمي",
   "se": "Horror · Official quiz",
   "h": "Scream Quiz.html",
   "w": "Scream scream رعب Horror"
  },
  {
   "a": "لعبة الحبار",
   "e": "Squid Game",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Squid Game Quiz.html",
   "w": "Squid Game SquidGame أكشن Action"
  },
  {
   "a": "سبايدرمان",
   "e": "Spider-Man",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man spiderman أكشن Action"
  },
  {
   "a": "المنتقمون",
   "e": "Avengers",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Avengers Quiz.html",
   "w": "Avengers avengers أكشن Action"
  },
  {
   "a": "أفاتار",
   "e": "Avatar",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Avatar Quiz.html",
   "w": "Avatar avatar أكشن Action"
  },
  {
   "a": "فينوم",
   "e": "Venom",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Venom Quiz.html",
   "w": "Venom venom أكشن Action"
  },
  {
   "a": "الطيور الجارحة",
   "e": "Birds of Prey",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Birds of Prey Quiz.html",
   "w": "Birds of Prey birdsofprey أكشن Action"
  },
  {
   "a": "المتاهة",
   "e": "Maze Runner",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Maze Runner Quiz.html",
   "w": "Maze Runner mazerunner أكشن Action"
  },
  {
   "a": "رامبو",
   "e": "Rambo",
   "sa": "أكشن · كويز رسمي",
   "se": "Action · Official quiz",
   "h": "Rambo Quiz.html",
   "w": "Rambo rambo أكشن Action"
  },
  {
   "a": "السقوط",
   "e": "Fall",
   "sa": "إثارة · كويز رسمي",
   "se": "Thriller · Official quiz",
   "h": "Fall Quiz.html",
   "w": "Fall fall إثارة Thriller"
  },
  {
   "a": "وينزداي",
   "e": "Wednesday",
   "sa": "غموض · كويز رسمي",
   "se": "Mystery · Official quiz",
   "h": "Wednesday Quiz.html",
   "w": "Wednesday Wednesday غموض Mystery"
  },
  {
   "a": "مطارق",
   "e": "Knives Out",
   "sa": "غموض · كويز رسمي",
   "se": "Mystery · Official quiz",
   "h": "Knives Out Quiz.html",
   "w": "Knives Out knivesout غموض Mystery"
  },
  {
   "a": "الحريفة",
   "e": "El Harifa",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Harifa Quiz.html",
   "w": "El Harifa elharifa مصري Egyptian"
  },
  {
   "a": "الفيل الأزرق",
   "e": "The Blue Elephant",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "The Blue Elephant Quiz.html",
   "w": "The Blue Elephant blueelephant مصري Egyptian"
  },
  {
   "a": "فول الصين العظيم",
   "e": "Fol El Seen",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Fol El Seen Quiz.html",
   "w": "Fol El Seen foolelseen مصري Egyptian"
  },
  {
   "a": "الشاطر",
   "e": "El Shater",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Shater Quiz.html",
   "w": "El Shater elshater مصري Egyptian"
  },
  {
   "a": "شلبي",
   "e": "Shalaby",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Shalaby Quiz.html",
   "w": "Shalaby shalaby مصري Egyptian"
  },
  {
   "a": "وش في وش",
   "e": "Wesh X Wesh",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Wesh X Wesh Quiz.html",
   "w": "Wesh X Wesh weshxwesh مصري Egyptian"
  },
  {
   "a": "سيكو سيكو",
   "e": "Siko Siko",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Siko Siko Quiz.html",
   "w": "Siko Siko sikosiko مصري Egyptian"
  },
  {
   "a": "المشروع إكس",
   "e": "El Mashroa X",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Mashroa X Quiz.html",
   "w": "El Mashroa X elmashroax مصري Egyptian"
  },
  {
   "a": "مستر إكس",
   "e": "Mister X",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Mister X Quiz.html",
   "w": "Mister X misterx مصري Egyptian"
  },
  {
   "a": "برشامة",
   "e": "Barshama",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Barshama Quiz.html",
   "w": "Barshama barshama مصري Egyptian"
  },
  {
   "a": "روكي الغلابة",
   "e": "Rocky El Ghalaba",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Rocky El Ghalaba Quiz.html",
   "w": "Rocky El Ghalaba rockyelghalaba مصري Egyptian"
  },
  {
   "a": "بيت الروبي",
   "e": "Beit El Ruby",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Beit El Ruby Quiz.html",
   "w": "Beit El Ruby beitelruby مصري Egyptian"
  },
  {
   "a": "مراتي إكس",
   "e": "Meraty X",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Meraty X Quiz.html",
   "w": "Meraty X meratyx مصري Egyptian"
  },
  {
   "a": "السرب",
   "e": "El Serb",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Serb Quiz.html",
   "w": "El Serb elserb مصري Egyptian"
  },
  {
   "a": "الإسكندراني",
   "e": "El Eskandarany",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Eskandarany Quiz.html",
   "w": "El Eskandarany eleskandarany مصري Egyptian"
  },
  {
   "a": "شقو",
   "e": "Shako",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Shako Quiz.html",
   "w": "Shako shako مصري Egyptian"
  },
  {
   "a": "مراتي وزوجتي",
   "e": "Meraty W Zegty",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Meraty W Zegty Quiz.html",
   "w": "Meraty W Zegty meratywzegty مصري Egyptian"
  },
  {
   "a": "نادي الرجال السري",
   "e": "Nadi El Regal",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Nadi El Regal Quiz.html",
   "w": "Nadi El Regal nadielregal مصري Egyptian"
  },
  {
   "a": "العارف",
   "e": "El Aref",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Aref Quiz.html",
   "w": "El Aref elaref مصري Egyptian"
  },
  {
   "a": "الممر",
   "e": "El Mamar",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "El Mamar Quiz.html",
   "w": "El Mamar elmamar مصري Egyptian"
  },
  {
   "a": "أحمد وأحمد",
   "e": "Ahmed Wa Ahmed",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Ahmed Wa Ahmed Quiz.html",
   "w": "Ahmed Wa Ahmed ahmedwaahmed مصري Egyptian"
  },
  {
   "a": "بحبك",
   "e": "Bahebak",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Bahebak Quiz.html",
   "w": "Bahebak bahebak مصري Egyptian"
  },
  {
   "a": "فاصل من اللحظات اللذيذة",
   "e": "Fasel",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Fasel Quiz.html",
   "w": "Fasel fasel مصري Egyptian"
  },
  {
   "a": "أخي فوق الشجرة",
   "e": "Akhy Fok El Shagara",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Akhy Fok El Shagara Quiz.html",
   "w": "Akhy Fok El Shagara akhyfok مصري Egyptian"
  },
  {
   "a": "ريستارت",
   "e": "Restart",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Restart Quiz.html",
   "w": "Restart restart مصري Egyptian"
  },
  {
   "a": "تاج",
   "e": "Tag",
   "sa": "مصري · كويز رسمي",
   "se": "Egyptian · Official quiz",
   "h": "Tag Quiz.html",
   "w": "Tag tag مصري Egyptian"
  },
  {
   "a": "كويز الكرتون",
   "e": "Cartoon",
   "sa": "كرتون · كويز رسمي",
   "se": "Cartoon · Official quiz",
   "h": "Cartoon Quiz.html",
   "w": "Cartoon cartoon كرتون Cartoon"
  }
 ],
 "part": [
  {
   "a": "أنابيل — الجزء الأول",
   "e": "Annabelle — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Annabelle Quiz.html",
   "w": "Annabelle Part 1 رعب Horror"
  },
  {
   "a": "أنابيل — الجزء الثاني",
   "e": "Annabelle — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Annabelle Quiz.html",
   "w": "Annabelle Part 2 رعب Horror"
  },
  {
   "a": "أنابيل — الجزء الثالث",
   "e": "Annabelle — Part 3",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Annabelle Quiz.html",
   "w": "Annabelle Part 3 رعب Horror"
  },
  {
   "a": "أنابيل — الشامل",
   "e": "Annabelle — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "Annabelle Quiz.html",
   "w": "Annabelle Comprehensive رعب Horror"
  },
  {
   "a": "الكونجورينج — الجزء الأول",
   "e": "The Conjuring — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Conjuring Quiz.html",
   "w": "The Conjuring Part 1 رعب Horror"
  },
  {
   "a": "الكونجورينج — الجزء الثاني",
   "e": "The Conjuring — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Conjuring Quiz.html",
   "w": "The Conjuring Part 2 رعب Horror"
  },
  {
   "a": "الكونجورينج — الجزء الثالث",
   "e": "The Conjuring — Part 3",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Conjuring Quiz.html",
   "w": "The Conjuring Part 3 رعب Horror"
  },
  {
   "a": "الكونجورينج — الشامل",
   "e": "The Conjuring — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "Conjuring Quiz.html",
   "w": "The Conjuring Comprehensive رعب Horror"
  },
  {
   "a": "الراهبة — الجزء الأول",
   "e": "The Nun — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "The Nun Quiz.html",
   "w": "The Nun Part 1 رعب Horror"
  },
  {
   "a": "الراهبة — الجزء الثاني",
   "e": "The Nun — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "The Nun Quiz.html",
   "w": "The Nun Part 2 رعب Horror"
  },
  {
   "a": "الراهبة — الشامل",
   "e": "The Nun — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "The Nun Quiz.html",
   "w": "The Nun Comprehensive رعب Horror"
  },
  {
   "a": "فايف نايتس — الجزء الأول",
   "e": "FNAF — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "FNAF Quiz.html",
   "w": "FNAF Part 1 رعب Horror"
  },
  {
   "a": "فايف نايتس — الجزء الثاني",
   "e": "FNAF — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "FNAF Quiz.html",
   "w": "FNAF Part 2 رعب Horror"
  },
  {
   "a": "فايف نايتس — الشامل",
   "e": "FNAF — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "FNAF Quiz.html",
   "w": "FNAF Comprehensive رعب Horror"
  },
  {
   "a": "قطار بوسان — الجزء الأول",
   "e": "Train to Busan — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Train to Busan Quiz.html",
   "w": "Train to Busan Part 1 رعب Horror"
  },
  {
   "a": "قطار بوسان — الجزء الثاني",
   "e": "Train to Busan — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Train to Busan Quiz.html",
   "w": "Train to Busan Part 2 رعب Horror"
  },
  {
   "a": "قطار بوسان — الشامل",
   "e": "Train to Busan — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "Train to Busan Quiz.html",
   "w": "Train to Busan Comprehensive رعب Horror"
  },
  {
   "a": "سكريم — الجزء الأول",
   "e": "Scream — Part 1",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 1 رعب Horror"
  },
  {
   "a": "سكريم — الجزء الثاني",
   "e": "Scream — Part 2",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 2 رعب Horror"
  },
  {
   "a": "سكريم — الجزء الثالث",
   "e": "Scream — Part 3",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 3 رعب Horror"
  },
  {
   "a": "سكريم — الجزء الرابع",
   "e": "Scream — Part 4",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 4 رعب Horror"
  },
  {
   "a": "سكريم — الجزء الخامس",
   "e": "Scream — Part 5",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 5 رعب Horror"
  },
  {
   "a": "سكريم — الجزء السادس",
   "e": "Scream — Part 6",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 6 رعب Horror"
  },
  {
   "a": "سكريم — الجزء السابع",
   "e": "Scream — Part 7",
   "sa": "رعب · 15 سؤال",
   "se": "Horror · 15 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Part 7 رعب Horror"
  },
  {
   "a": "سكريم — الشامل",
   "e": "Scream — Comprehensive",
   "sa": "رعب · 20 سؤال",
   "se": "Horror · 20 questions",
   "h": "Scream Quiz.html",
   "w": "Scream Comprehensive رعب Horror"
  },
  {
   "a": "لعبة الحبار — الجزء الأول",
   "e": "Squid Game — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Squid Game Quiz.html",
   "w": "Squid Game Part 1 أكشن Action"
  },
  {
   "a": "لعبة الحبار — الجزء الثاني",
   "e": "Squid Game — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Squid Game Quiz.html",
   "w": "Squid Game Part 2 أكشن Action"
  },
  {
   "a": "لعبة الحبار — الجزء الثالث",
   "e": "Squid Game — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Squid Game Quiz.html",
   "w": "Squid Game Part 3 أكشن Action"
  },
  {
   "a": "لعبة الحبار — الشامل",
   "e": "Squid Game — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Squid Game Quiz.html",
   "w": "Squid Game Comprehensive أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الأول",
   "e": "Spider-Man — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 1 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الثاني",
   "e": "Spider-Man — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 2 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الثالث",
   "e": "Spider-Man — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 3 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الرابع",
   "e": "Spider-Man — Part 4",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 4 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الخامس",
   "e": "Spider-Man — Part 5",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 5 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء السادس",
   "e": "Spider-Man — Part 6",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 6 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء السابع",
   "e": "Spider-Man — Part 7",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 7 أكشن Action"
  },
  {
   "a": "سبايدرمان — الجزء الثامن",
   "e": "Spider-Man — Part 8",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Part 8 أكشن Action"
  },
  {
   "a": "سبايدرمان — الشامل",
   "e": "Spider-Man — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Spider-Man Quiz.html",
   "w": "Spider-Man Comprehensive أكشن Action"
  },
  {
   "a": "المنتقمون — الجزء الأول",
   "e": "Avengers — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avengers Quiz.html",
   "w": "Avengers Part 1 أكشن Action"
  },
  {
   "a": "المنتقمون — الجزء الثاني",
   "e": "Avengers — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avengers Quiz.html",
   "w": "Avengers Part 2 أكشن Action"
  },
  {
   "a": "المنتقمون — الجزء الثالث",
   "e": "Avengers — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avengers Quiz.html",
   "w": "Avengers Part 3 أكشن Action"
  },
  {
   "a": "المنتقمون — الجزء الرابع",
   "e": "Avengers — Part 4",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avengers Quiz.html",
   "w": "Avengers Part 4 أكشن Action"
  },
  {
   "a": "المنتقمون — الشامل",
   "e": "Avengers — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Avengers Quiz.html",
   "w": "Avengers Comprehensive أكشن Action"
  },
  {
   "a": "أفاتار — الجزء الأول",
   "e": "Avatar — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avatar Quiz.html",
   "w": "Avatar Part 1 أكشن Action"
  },
  {
   "a": "أفاتار — الجزء الثاني",
   "e": "Avatar — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avatar Quiz.html",
   "w": "Avatar Part 2 أكشن Action"
  },
  {
   "a": "أفاتار — الجزء الثالث",
   "e": "Avatar — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Avatar Quiz.html",
   "w": "Avatar Part 3 أكشن Action"
  },
  {
   "a": "أفاتار — الشامل",
   "e": "Avatar — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Avatar Quiz.html",
   "w": "Avatar Comprehensive أكشن Action"
  },
  {
   "a": "فينوم — الجزء الأول",
   "e": "Venom — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Venom Quiz.html",
   "w": "Venom Part 1 أكشن Action"
  },
  {
   "a": "فينوم — الجزء الثاني",
   "e": "Venom — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Venom Quiz.html",
   "w": "Venom Part 2 أكشن Action"
  },
  {
   "a": "فينوم — الجزء الثالث",
   "e": "Venom — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Venom Quiz.html",
   "w": "Venom Part 3 أكشن Action"
  },
  {
   "a": "فينوم — الشامل",
   "e": "Venom — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Venom Quiz.html",
   "w": "Venom Comprehensive أكشن Action"
  },
  {
   "a": "الطيور الجارحة — الشامل",
   "e": "Birds of Prey — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Birds of Prey Quiz.html",
   "w": "Birds of Prey Comprehensive أكشن Action"
  },
  {
   "a": "المتاهة — الجزء الأول",
   "e": "Maze Runner — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Maze Runner Quiz.html",
   "w": "Maze Runner Part 1 أكشن Action"
  },
  {
   "a": "المتاهة — الجزء الثاني",
   "e": "Maze Runner — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Maze Runner Quiz.html",
   "w": "Maze Runner Part 2 أكشن Action"
  },
  {
   "a": "المتاهة — الجزء الثالث",
   "e": "Maze Runner — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Maze Runner Quiz.html",
   "w": "Maze Runner Part 3 أكشن Action"
  },
  {
   "a": "المتاهة — الشامل",
   "e": "Maze Runner — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Maze Runner Quiz.html",
   "w": "Maze Runner Comprehensive أكشن Action"
  },
  {
   "a": "رامبو — الجزء الأول",
   "e": "Rambo — Part 1",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Part 1 أكشن Action"
  },
  {
   "a": "رامبو — الجزء الثاني",
   "e": "Rambo — Part 2",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Part 2 أكشن Action"
  },
  {
   "a": "رامبو — الجزء الثالث",
   "e": "Rambo — Part 3",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Part 3 أكشن Action"
  },
  {
   "a": "رامبو — الجزء الرابع",
   "e": "Rambo — Part 4",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Part 4 أكشن Action"
  },
  {
   "a": "رامبو — الجزء الخامس",
   "e": "Rambo — Part 5",
   "sa": "أكشن · 15 سؤال",
   "se": "Action · 15 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Part 5 أكشن Action"
  },
  {
   "a": "رامبو — الشامل",
   "e": "Rambo — Comprehensive",
   "sa": "أكشن · 20 سؤال",
   "se": "Action · 20 questions",
   "h": "Rambo Quiz.html",
   "w": "Rambo Comprehensive أكشن Action"
  },
  {
   "a": "السقوط — الشامل",
   "e": "Fall — Comprehensive",
   "sa": "إثارة · 20 سؤال",
   "se": "Thriller · 20 questions",
   "h": "Fall Quiz.html",
   "w": "Fall Comprehensive إثارة Thriller"
  },
  {
   "a": "وينزداي — الجزء الأول",
   "e": "Wednesday — Part 1",
   "sa": "غموض · 15 سؤال",
   "se": "Mystery · 15 questions",
   "h": "Wednesday Quiz.html",
   "w": "Wednesday Part 1 غموض Mystery"
  },
  {
   "a": "وينزداي — الجزء الثاني",
   "e": "Wednesday — Part 2",
   "sa": "غموض · 15 سؤال",
   "se": "Mystery · 15 questions",
   "h": "Wednesday Quiz.html",
   "w": "Wednesday Part 2 غموض Mystery"
  },
  {
   "a": "وينزداي — الشامل",
   "e": "Wednesday — Comprehensive",
   "sa": "غموض · 20 سؤال",
   "se": "Mystery · 20 questions",
   "h": "Wednesday Quiz.html",
   "w": "Wednesday Comprehensive غموض Mystery"
  },
  {
   "a": "مطارق — الجزء الأول",
   "e": "Knives Out — Part 1",
   "sa": "غموض · 15 سؤال",
   "se": "Mystery · 15 questions",
   "h": "Knives Out Quiz.html",
   "w": "Knives Out Part 1 غموض Mystery"
  },
  {
   "a": "مطارق — الجزء الثاني",
   "e": "Knives Out — Part 2",
   "sa": "غموض · 15 سؤال",
   "se": "Mystery · 15 questions",
   "h": "Knives Out Quiz.html",
   "w": "Knives Out Part 2 غموض Mystery"
  },
  {
   "a": "مطارق — الجزء الثالث",
   "e": "Knives Out — Part 3",
   "sa": "غموض · 15 سؤال",
   "se": "Mystery · 15 questions",
   "h": "Knives Out Quiz.html",
   "w": "Knives Out Part 3 غموض Mystery"
  },
  {
   "a": "مطارق — الشامل",
   "e": "Knives Out — Comprehensive",
   "sa": "غموض · 20 سؤال",
   "se": "Mystery · 20 questions",
   "h": "Knives Out Quiz.html",
   "w": "Knives Out Comprehensive غموض Mystery"
  },
  {
   "a": "الحريفة — الجزء الأول",
   "e": "El Harifa — Part 1",
   "sa": "مصري · 15 سؤال",
   "se": "Egyptian · 15 questions",
   "h": "El Harifa Quiz.html",
   "w": "El Harifa Part 1 مصري Egyptian"
  },
  {
   "a": "الحريفة — الجزء الثاني",
   "e": "El Harifa — Part 2",
   "sa": "مصري · 15 سؤال",
   "se": "Egyptian · 15 questions",
   "h": "El Harifa Quiz.html",
   "w": "El Harifa Part 2 مصري Egyptian"
  },
  {
   "a": "الحريفة — الشامل",
   "e": "El Harifa — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Harifa Quiz.html",
   "w": "El Harifa Comprehensive مصري Egyptian"
  },
  {
   "a": "الفيل الأزرق — الجزء الأول",
   "e": "The Blue Elephant — Part 1",
   "sa": "مصري · 15 سؤال",
   "se": "Egyptian · 15 questions",
   "h": "The Blue Elephant Quiz.html",
   "w": "The Blue Elephant Part 1 مصري Egyptian"
  },
  {
   "a": "الفيل الأزرق — الجزء الثاني",
   "e": "The Blue Elephant — Part 2",
   "sa": "مصري · 15 سؤال",
   "se": "Egyptian · 15 questions",
   "h": "The Blue Elephant Quiz.html",
   "w": "The Blue Elephant Part 2 مصري Egyptian"
  },
  {
   "a": "الفيل الأزرق — الشامل",
   "e": "The Blue Elephant — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "The Blue Elephant Quiz.html",
   "w": "The Blue Elephant Comprehensive مصري Egyptian"
  },
  {
   "a": "فول الصين العظيم — الشامل",
   "e": "Fol El Seen — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Fol El Seen Quiz.html",
   "w": "Fol El Seen Comprehensive مصري Egyptian"
  },
  {
   "a": "الشاطر — الشامل",
   "e": "El Shater — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Shater Quiz.html",
   "w": "El Shater Comprehensive مصري Egyptian"
  },
  {
   "a": "شلبي — الشامل",
   "e": "Shalaby — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Shalaby Quiz.html",
   "w": "Shalaby Comprehensive مصري Egyptian"
  },
  {
   "a": "وش في وش — الشامل",
   "e": "Wesh X Wesh — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Wesh X Wesh Quiz.html",
   "w": "Wesh X Wesh Comprehensive مصري Egyptian"
  },
  {
   "a": "سيكو سيكو — الشامل",
   "e": "Siko Siko — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Siko Siko Quiz.html",
   "w": "Siko Siko Comprehensive مصري Egyptian"
  },
  {
   "a": "المشروع إكس — الشامل",
   "e": "El Mashroa X — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Mashroa X Quiz.html",
   "w": "El Mashroa X Comprehensive مصري Egyptian"
  },
  {
   "a": "مستر إكس — الشامل",
   "e": "Mister X — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Mister X Quiz.html",
   "w": "Mister X Comprehensive مصري Egyptian"
  },
  {
   "a": "برشامة — الشامل",
   "e": "Barshama — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Barshama Quiz.html",
   "w": "Barshama Comprehensive مصري Egyptian"
  },
  {
   "a": "روكي الغلابة — الشامل",
   "e": "Rocky El Ghalaba — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Rocky El Ghalaba Quiz.html",
   "w": "Rocky El Ghalaba Comprehensive مصري Egyptian"
  },
  {
   "a": "بيت الروبي — الشامل",
   "e": "Beit El Ruby — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Beit El Ruby Quiz.html",
   "w": "Beit El Ruby Comprehensive مصري Egyptian"
  },
  {
   "a": "مراتي إكس — الشامل",
   "e": "Meraty X — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Meraty X Quiz.html",
   "w": "Meraty X Comprehensive مصري Egyptian"
  },
  {
   "a": "السرب — الشامل",
   "e": "El Serb — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Serb Quiz.html",
   "w": "El Serb Comprehensive مصري Egyptian"
  },
  {
   "a": "الإسكندراني — الشامل",
   "e": "El Eskandarany — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Eskandarany Quiz.html",
   "w": "El Eskandarany Comprehensive مصري Egyptian"
  },
  {
   "a": "شقو — الشامل",
   "e": "Shako — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Shako Quiz.html",
   "w": "Shako Comprehensive مصري Egyptian"
  },
  {
   "a": "مراتي وزوجتي — الشامل",
   "e": "Meraty W Zegty — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Meraty W Zegty Quiz.html",
   "w": "Meraty W Zegty Comprehensive مصري Egyptian"
  },
  {
   "a": "نادي الرجال السري — الشامل",
   "e": "Nadi El Regal — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Nadi El Regal Quiz.html",
   "w": "Nadi El Regal Comprehensive مصري Egyptian"
  },
  {
   "a": "العارف — الشامل",
   "e": "El Aref — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Aref Quiz.html",
   "w": "El Aref Comprehensive مصري Egyptian"
  },
  {
   "a": "الممر — الشامل",
   "e": "El Mamar — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "El Mamar Quiz.html",
   "w": "El Mamar Comprehensive مصري Egyptian"
  },
  {
   "a": "أحمد وأحمد — الشامل",
   "e": "Ahmed Wa Ahmed — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Ahmed Wa Ahmed Quiz.html",
   "w": "Ahmed Wa Ahmed Comprehensive مصري Egyptian"
  },
  {
   "a": "بحبك — الشامل",
   "e": "Bahebak — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Bahebak Quiz.html",
   "w": "Bahebak Comprehensive مصري Egyptian"
  },
  {
   "a": "فاصل من اللحظات اللذيذة — الشامل",
   "e": "Fasel — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Fasel Quiz.html",
   "w": "Fasel Comprehensive مصري Egyptian"
  },
  {
   "a": "أخي فوق الشجرة — الشامل",
   "e": "Akhy Fok El Shagara — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Akhy Fok El Shagara Quiz.html",
   "w": "Akhy Fok El Shagara Comprehensive مصري Egyptian"
  },
  {
   "a": "ريستارت — الشامل",
   "e": "Restart — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Restart Quiz.html",
   "w": "Restart Comprehensive مصري Egyptian"
  },
  {
   "a": "تاج — الشامل",
   "e": "Tag — Comprehensive",
   "sa": "مصري · 20 سؤال",
   "se": "Egyptian · 20 questions",
   "h": "Tag Quiz.html",
   "w": "Tag Comprehensive مصري Egyptian"
  },
  {
   "a": "كويز الكرتون — الشامل",
   "e": "Cartoon — Comprehensive",
   "sa": "كرتون · 20 سؤال",
   "se": "Cartoon · 20 questions",
   "h": "Cartoon Quiz.html",
   "w": "Cartoon Comprehensive كرتون Cartoon"
  }
 ],
 "game": [
  {
   "a": "لعبة الجاسوس",
   "e": "Movie Imposter",
   "sa": "لعبة جماعية · 4 - 8 لاعبين",
   "se": "Party game · 4 - 8 players",
   "h": "imposter.html",
   "w": "الجاسوس جاسوس المحتال impostor spy لعبة جماعية غرف اللعب guess the spy movie"
  },
  {
   "a": "القنبلة الموقوتة",
   "e": "Pass the Bomb",
   "sa": "لعبة جماعية · 4 - 6 لاعبين",
   "se": "Party game · 4 - 6 players",
   "h": "bomb.html",
   "w": "القنبلة bomb موقوتة pass the bomb لعبة جماعية غرف اللعب"
  },
  {
   "a": "كويز تعاوني",
   "e": "Co-op Quiz",
   "sa": "لعبة جماعية · 2 - 6 لاعبين",
   "se": "Party game · 2 - 6 players",
   "h": "co-op.html",
   "w": "كويز تعاوني coop co-op فريق لعبة جماعية غرف اللعب"
  },
  {
   "a": "تحدي الأدوار",
   "e": "Turn Duel",
   "sa": "معركة 1 ضد 1",
   "se": "One-on-one battle",
   "h": "turn-battle.html",
   "w": "تحدي الأدوار turn duel 1v1 معركة مباشرة"
  },
  {
   "a": "معركة البطاقات",
   "e": "Card Battle",
   "sa": "معركة 1 ضد 1 · بوت أو لاعب",
   "se": "One-on-one · bot or player",
   "h": "card-battle.html",
   "w": "معركة الكروت البطاقات card battle بوت bot"
  }
 ],
 "xmas": [
  {
   "a": "ترافيا الكريسماس",
   "e": "Christmas Trivia",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/trivia.html",
   "w": "Christmas Trivia أسئلة كريسماس بنقاط ووقت كريسماس christmas xmas شتاء"
  },
  {
   "a": "ذاكرة سانتا",
   "e": "Santa's Memory",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/memory.html",
   "w": "Santa's Memory لعبة ذاكرة بكروت موسمية كريسماس christmas xmas شتاء"
  },
  {
   "a": "البحث عن الهدايا",
   "e": "Gift Hunt",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/gift-hunt.html",
   "w": "Gift Hunt هدايا مخفية في الصفحة كريسماس christmas xmas شتاء"
  },
  {
   "a": "معركة كرات التلج",
   "e": "Snowball Fight",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/snowball.html",
   "w": "Snowball Fight معركة كرات تلج كريسماس christmas xmas شتاء"
  },
  {
   "a": "سباق الرنة",
   "e": "Reindeer Race",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/reindeer.html",
   "w": "Reindeer Race سباق رنة كريسماس christmas xmas شتاء"
  },
  {
   "a": "لغز التلج",
   "e": "Ice Puzzle",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/ice-puzzle.html",
   "w": "Ice Puzzle لغز جليد كريسماس christmas xmas شتاء"
  },
  {
   "a": "ألغاز الكريسماس",
   "e": "Christmas Riddles",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/riddles.html",
   "w": "Christmas Riddles ألغاز موسمية كريسماس christmas xmas شتاء"
  },
  {
   "a": "خمّن الترنيمة",
   "e": "Guess the Song",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/guess-the-song.html",
   "w": "Guess the Song خمّن الترنيمة من مقطع كريسماس christmas xmas شتاء"
  },
  {
   "a": "لاقي الفرق",
   "e": "Find the Difference",
   "sa": "لعبة موسمية · عالم الكريسماس",
   "se": "Seasonal game · Christmas World",
   "h": "xmas/games/find-the-difference.html",
   "w": "Find the Difference لاقي الفرق بين صورتين كريسماس christmas xmas شتاء"
  }
 ],
 "shop": [
  {
   "a": "تجميد الوقت 10ث",
   "e": "Freeze 10s",
   "sa": "مساعدات الكويز · يوقف العداد 10 ثواني.",
   "se": "Quiz assists · Stops the timer for 10 seconds.",
   "h": "shop.html",
   "w": "Freeze 10s يوقف العداد 10 ثواني. Stops the timer for 10 seconds. مساعدات الكويز Quiz assists"
  },
  {
   "a": "تجميد الوقت 20ث",
   "e": "Freeze 20s",
   "sa": "مساعدات الكويز · يوقف العداد 20 ثانية.",
   "se": "Quiz assists · Stops the timer for 20 seconds.",
   "h": "shop.html",
   "w": "Freeze 20s يوقف العداد 20 ثانية. Stops the timer for 20 seconds. مساعدات الكويز Quiz assists"
  },
  {
   "a": "إضافة 10 ثواني",
   "e": "+10 Seconds",
   "sa": "مساعدات الكويز · يزود وقت السؤال 10 ثواني.",
   "se": "Quiz assists · Adds 10 seconds to the question.",
   "h": "shop.html",
   "w": "+10 Seconds يزود وقت السؤال 10 ثواني. Adds 10 seconds to the question. مساعدات الكويز Quiz assists"
  },
  {
   "a": "إضافة 30 ثانية",
   "e": "+30 Seconds",
   "sa": "مساعدات الكويز · يزود وقت السؤال 30 ثانية.",
   "se": "Quiz assists · Adds 30 seconds to the question.",
   "h": "shop.html",
   "w": "+30 Seconds يزود وقت السؤال 30 ثانية. Adds 30 seconds to the question. مساعدات الكويز Quiz assists"
  },
  {
   "a": "إيقاف العداد",
   "e": "Stop Timer",
   "sa": "مساعدات الكويز · يوقف العداد تماماً.",
   "se": "Quiz assists · Stops the timer completely.",
   "h": "shop.html",
   "w": "Stop Timer يوقف العداد تماماً. Stops the timer completely. مساعدات الكويز Quiz assists"
  },
  {
   "a": "حذف إجابتين (50/50)",
   "e": "Remove two answers (50/50)",
   "sa": "مساعدات الكويز · يشيل إجابتين غلط.",
   "se": "Quiz assists · Removes two wrong answers.",
   "h": "shop.html",
   "w": "Remove two answers (50/50) يشيل إجابتين غلط. Removes two wrong answers. مساعدات الكويز Quiz assists"
  },
  {
   "a": "تخطي سؤال",
   "e": "Skip Question",
   "sa": "مساعدات الكويز · يعدّي السؤال.",
   "se": "Quiz assists · Skips the question.",
   "h": "shop.html",
   "w": "Skip Question يعدّي السؤال. Skips the question. مساعدات الكويز Quiz assists"
  },
  {
   "a": "تلميح",
   "e": "Hint",
   "sa": "مساعدات الكويز · يظهر نصف الإجابة.",
   "se": "Quiz assists · Reveals half the answer.",
   "h": "shop.html",
   "w": "Hint يظهر نصف الإجابة. Reveals half the answer. مساعدات الكويز Quiz assists"
  },
  {
   "a": "إظهار الإجابة",
   "e": "Reveal Answer",
   "sa": "مساعدات الكويز · يظهر الإجابة فوراً.",
   "se": "Quiz assists · Shows the answer right away.",
   "h": "shop.html",
   "w": "Reveal Answer يظهر الإجابة فوراً. Shows the answer right away. مساعدات الكويز Quiz assists"
  },
  {
   "a": "فرصة ثانية",
   "e": "Second Chance",
   "sa": "مساعدات الكويز · تجاوب تاني لو غلطت.",
   "se": "Quiz assists · Try again if you answer wrong.",
   "h": "shop.html",
   "w": "Second Chance تجاوب تاني لو غلطت. Try again if you answer wrong. مساعدات الكويز Quiz assists"
  },
  {
   "a": "درع الحماية",
   "e": "Shield",
   "sa": "مساعدات الكويز · يمنع كسر الستريك.",
   "se": "Quiz assists · Prevents a streak break.",
   "h": "shop.html",
   "w": "Shield يمنع كسر الستريك. Prevents a streak break. مساعدات الكويز Quiz assists"
  },
  {
   "a": "إصلاح الستريك",
   "e": "Fix Streak",
   "sa": "مساعدات الكويز · يرجّع الستريك المكسور.",
   "se": "Quiz assists · Restores a broken streak.",
   "h": "shop.html",
   "w": "Fix Streak يرجّع الستريك المكسور. Restores a broken streak. مساعدات الكويز Quiz assists"
  },
  {
   "a": "وضع الشبح",
   "e": "Ghost Mode",
   "sa": "مساعدات الكويز · تلعب من غير اسمك.",
   "se": "Quiz assists · Play without your name showing.",
   "h": "shop.html",
   "w": "Ghost Mode تلعب من غير اسمك. Play without your name showing. مساعدات الكويز Quiz assists"
  },
  {
   "a": "دعم التيم",
   "e": "Team Boost",
   "sa": "مساعدات الكويز · يضيف 1000 XP للتيم.",
   "se": "Quiz assists · Adds 1000 XP to your team.",
   "h": "shop.html",
   "w": "Team Boost يضيف 1000 XP للتيم. Adds 1000 XP to your team. مساعدات الكويز Quiz assists"
  },
  {
   "a": "صندوق برونزي",
   "e": "Bronze Box",
   "sa": "صناديق · جايزة عشوائية.",
   "se": "Boxes · A random reward.",
   "h": "shop.html",
   "w": "Bronze Box جايزة عشوائية. A random reward. صناديق Boxes"
  },
  {
   "a": "صندوق فضي",
   "e": "Silver Box",
   "sa": "صناديق · جايزة عشوائية أكبر.",
   "se": "Boxes · A bigger random reward.",
   "h": "shop.html",
   "w": "Silver Box جايزة عشوائية أكبر. A bigger random reward. صناديق Boxes"
  },
  {
   "a": "صندوق ذهبي",
   "e": "Gold Box",
   "sa": "صناديق · جايزة نادرة.",
   "se": "Boxes · A rare reward.",
   "h": "shop.html",
   "w": "Gold Box جايزة نادرة. A rare reward. صناديق Boxes"
  },
  {
   "a": "صندوق ألماسي",
   "e": "Diamond Box",
   "sa": "صناديق · أفضل جايزة.",
   "se": "Boxes · The best reward.",
   "h": "shop.html",
   "w": "Diamond Box أفضل جايزة. The best reward. صناديق Boxes"
  },
  {
   "a": "صندوق أسطوري",
   "e": "Legendary Box",
   "sa": "صناديق · جايزة أسطورية.",
   "se": "Boxes · A legendary reward.",
   "h": "shop.html",
   "w": "Legendary Box جايزة أسطورية. A legendary reward. صناديق Boxes"
  },
  {
   "a": "مضاعف XP",
   "e": "Double XP",
   "sa": "تعزيزات · يضاعف نقاط الخبرة.",
   "se": "Boosts · Doubles your XP.",
   "h": "shop.html",
   "w": "Double XP يضاعف نقاط الخبرة. Doubles your XP. تعزيزات Boosts"
  },
  {
   "a": "مضاعف كوينز",
   "e": "Double Coins",
   "sa": "تعزيزات · يضاعف الكوينز.",
   "se": "Boosts · Doubles your coins.",
   "h": "shop.html",
   "w": "Double Coins يضاعف الكوينز. Doubles your coins. تعزيزات Boosts"
  },
  {
   "a": "مضاعف ليدربورد",
   "e": "Double Leaderboard",
   "sa": "تعزيزات · يضاعف نقاط المتصدرين.",
   "se": "Boosts · Doubles leaderboard points.",
   "h": "shop.html",
   "w": "Double Leaderboard يضاعف نقاط المتصدرين. Doubles leaderboard points. تعزيزات Boosts"
  },
  {
   "a": "حزمة المبتدئين",
   "e": "Starter Bundle",
   "sa": "حزم · 500 كوين + 50/50 + تجميد + تلميح.",
   "se": "Bundles · 500 coins + 50/50 + Freeze + Hint.",
   "h": "shop.html",
   "w": "Starter Bundle 500 كوين + 50/50 + تجميد + تلميح. 500 coins + 50/50 + Freeze + Hint. حزم Bundles"
  },
  {
   "a": "حقيبة النجاة",
   "e": "Survival Kit",
   "sa": "حزم · درع + 50/50 + فرصة تانية.",
   "se": "Bundles · Shield + 50/50 + Second Chance.",
   "h": "shop.html",
   "w": "Survival Kit درع + 50/50 + فرصة تانية. Shield + 50/50 + Second Chance. حزم Bundles"
  },
  {
   "a": "شيطان السرعة",
   "e": "Speed Demon",
   "sa": "حزم · إضافة 30 ثانية + إيقاف.",
   "se": "Bundles · +30 seconds + Stop.",
   "h": "shop.html",
   "w": "Speed Demon إضافة 30 ثانية + إيقاف. +30 seconds + Stop. حزم Bundles"
  },
  {
   "a": "الحزمة المطلقة",
   "e": "Ultimate Pack",
   "sa": "حزم · مضاعف XP + كوينز + درع.",
   "se": "Bundles · Double XP + Coins + Shield.",
   "h": "shop.html",
   "w": "Ultimate Pack مضاعف XP + كوينز + درع. Double XP + Coins + Shield. حزم Bundles"
  }
 ],
 "story": [
  {
   "a": "عالم الرعب",
   "e": "Horror World",
   "sa": "فصل في وضع القصة · 4 مراحل",
   "se": "Story chapter · 4 stages",
   "h": "story.html",
   "w": "Horror World A journey through horror classics رحلة في أفلام الرعب الكلاسيكية قصة story"
  },
  {
   "a": "عالم الرعب — Annabelle (2014)",
   "e": "Horror World — Annabelle (2014)",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Annabelle Quiz.html?story=ch1_horror&stage=0",
   "w": "Annabelle (2014) Horror World قصة story مرحلة"
  },
  {
   "a": "عالم الرعب — The Conjuring (2013)",
   "e": "Horror World — The Conjuring (2013)",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Conjuring Quiz.html?story=ch1_horror&stage=1",
   "w": "The Conjuring (2013) Horror World قصة story مرحلة"
  },
  {
   "a": "عالم الرعب — The Nun (2018)",
   "e": "Horror World — The Nun (2018)",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "The Nun Quiz.html?story=ch1_horror&stage=2",
   "w": "The Nun (2018) Horror World قصة story مرحلة"
  },
  {
   "a": "عالم الرعب — FNAF (2023)",
   "e": "Horror World — FNAF (2023)",
   "sa": "مرحلة في وضع القصة · الهدف 6",
   "se": "Story stage · target 6",
   "h": "FNAF Quiz.html?story=ch1_horror&stage=3",
   "w": "FNAF (2023) Horror World قصة story مرحلة"
  },
  {
   "a": "أبطال الأكشن",
   "e": "Action Heroes",
   "sa": "فصل في وضع القصة · 4 مراحل",
   "se": "Story chapter · 4 stages",
   "h": "story.html",
   "w": "Action Heroes Superheroes on a mission الأبطال الخارقون في مهمة قصة story"
  },
  {
   "a": "أبطال الأكشن — Spider-Man Homecoming",
   "e": "Action Heroes — Spider-Man Homecoming",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Spider-Man Quiz.html?story=ch2_action&stage=0",
   "w": "Spider-Man Homecoming Action Heroes قصة story مرحلة"
  },
  {
   "a": "أبطال الأكشن — Avengers: Infinity War",
   "e": "Action Heroes — Avengers: Infinity War",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Avengers Quiz.html?story=ch2_action&stage=1",
   "w": "Avengers: Infinity War Action Heroes قصة story مرحلة"
  },
  {
   "a": "أبطال الأكشن — Venom (2018)",
   "e": "Action Heroes — Venom (2018)",
   "sa": "مرحلة في وضع القصة · الهدف 6",
   "se": "Story stage · target 6",
   "h": "Venom Quiz.html?story=ch2_action&stage=2",
   "w": "Venom (2018) Action Heroes قصة story مرحلة"
  },
  {
   "a": "أبطال الأكشن — Squid Game (2021)",
   "e": "Action Heroes — Squid Game (2021)",
   "sa": "مرحلة في وضع القصة · الهدف 6",
   "se": "Story stage · target 6",
   "h": "Squid Game Quiz.html?story=ch2_action&stage=3",
   "w": "Squid Game (2021) Action Heroes قصة story مرحلة"
  },
  {
   "a": "السينما المصرية",
   "e": "Egyptian Cinema",
   "sa": "فصل في وضع القصة · 4 مراحل",
   "se": "Story chapter · 4 stages",
   "h": "story.html",
   "w": "Egyptian Cinema A comedy journey through Egyptian cinema رحلة كوميدية في السينما المصرية قصة story"
  },
  {
   "a": "السينما المصرية — El Harifa",
   "e": "Egyptian Cinema — El Harifa",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "El Harifa Quiz.html?story=ch3_egyptian&stage=0",
   "w": "El Harifa Egyptian Cinema قصة story مرحلة"
  },
  {
   "a": "السينما المصرية — Barshama",
   "e": "Egyptian Cinema — Barshama",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Barshama Quiz.html?story=ch3_egyptian&stage=1",
   "w": "Barshama Egyptian Cinema قصة story مرحلة"
  },
  {
   "a": "السينما المصرية — Beit El Ruby",
   "e": "Egyptian Cinema — Beit El Ruby",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Beit El Ruby Quiz.html?story=ch3_egyptian&stage=2",
   "w": "Beit El Ruby Egyptian Cinema قصة story مرحلة"
  },
  {
   "a": "السينما المصرية — Ahmed Wa Ahmed",
   "e": "Egyptian Cinema — Ahmed Wa Ahmed",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Ahmed Wa Ahmed Quiz.html?story=ch3_egyptian&stage=3",
   "w": "Ahmed Wa Ahmed Egyptian Cinema قصة story مرحلة"
  },
  {
   "a": "عالم الغموض",
   "e": "Mystery World",
   "sa": "فصل في وضع القصة · 3 مراحل",
   "se": "Story chapter · 3 stages",
   "h": "story.html",
   "w": "Mystery World Solving puzzles and crimes حل الألغاز والجرائم قصة story"
  },
  {
   "a": "عالم الغموض — Wednesday",
   "e": "Mystery World — Wednesday",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Wednesday Quiz.html?story=ch4_mystery&stage=0",
   "w": "Wednesday Mystery World قصة story مرحلة"
  },
  {
   "a": "عالم الغموض — Knives Out",
   "e": "Mystery World — Knives Out",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Knives Out Quiz.html?story=ch4_mystery&stage=1",
   "w": "Knives Out Mystery World قصة story مرحلة"
  },
  {
   "a": "عالم الغموض — The Blue Elephant",
   "e": "Mystery World — The Blue Elephant",
   "sa": "مرحلة في وضع القصة · الهدف 6",
   "se": "Story stage · target 6",
   "h": "The Blue Elephant Quiz.html?story=ch4_mystery&stage=2",
   "w": "The Blue Elephant Mystery World قصة story مرحلة"
  },
  {
   "a": "الخيال العلمي",
   "e": "Sci-Fi",
   "sa": "فصل في وضع القصة · 2 مراحل",
   "se": "Story chapter · 2 stages",
   "h": "story.html",
   "w": "Sci-Fi Futuristic worlds and space عوالم مستقبلية وفضاء قصة story"
  },
  {
   "a": "الخيال العلمي — Avatar (2009)",
   "e": "Sci-Fi — Avatar (2009)",
   "sa": "مرحلة في وضع القصة · الهدف 5",
   "se": "Story stage · target 5",
   "h": "Avatar Quiz.html?story=ch5_scifi&stage=0",
   "w": "Avatar (2009) Sci-Fi قصة story مرحلة"
  },
  {
   "a": "الخيال العلمي — The Maze Runner",
   "e": "Sci-Fi — The Maze Runner",
   "sa": "مرحلة في وضع القصة · الهدف 6",
   "se": "Story stage · target 6",
   "h": "Maze Runner Quiz.html?story=ch5_scifi&stage=1",
   "w": "The Maze Runner Sci-Fi قصة story مرحلة"
  }
 ],
 "quest": [
  {
   "a": "العب 3 كويزات",
   "e": "Play 3 quizzes",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Play 3 quizzes مهمة مهمات quest"
  },
  {
   "a": "العب 3 كويزات مختلفة",
   "e": "Play 3 different quizzes",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Play 3 different quizzes مهمة مهمات quest"
  },
  {
   "a": "العب 2 سبيد ران",
   "e": "Play 2 speedruns",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Play 2 speedruns مهمة مهمات quest"
  },
  {
   "a": "العب 5 كويزات",
   "e": "Play 5 quizzes",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Play 5 quizzes مهمة مهمات quest"
  },
  {
   "a": "اكسب 100 كوين من اللعب",
   "e": "Earn 100 coins",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Earn 100 coins مهمة مهمات quest"
  },
  {
   "a": "جاوب 10 إجابات سريعة",
   "e": "10 fast answers",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "10 fast answers مهمة مهمات quest"
  },
  {
   "a": "جاوب 20 صح",
   "e": "Get 20 correct",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Get 20 correct مهمة مهمات quest"
  },
  {
   "a": "كويز كامل بدون غلط",
   "e": "Get a perfect quiz",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Get a perfect quiz مهمة مهمات quest"
  },
  {
   "a": "اكسب تحدي صديق",
   "e": "Win a friend challenge",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Win a friend challenge مهمة مهمات quest"
  },
  {
   "a": "جاوب 50 صح",
   "e": "Get 50 correct",
   "sa": "مهمة يومية",
   "se": "Daily quest",
   "h": "daily-quests.html",
   "w": "Get 50 correct مهمة مهمات quest"
  },
  {
   "a": "3 كويزات كاملة",
   "e": "3 perfect quizzes",
   "sa": "مهمة أسبوعية",
   "se": "Weekly quest",
   "h": "daily-quests.html",
   "w": "3 perfect quizzes مهمة مهمات quest"
  },
  {
   "a": "العب 20 كويز",
   "e": "Play 20 quizzes",
   "sa": "مهمة أسبوعية",
   "se": "Weekly quest",
   "h": "daily-quests.html",
   "w": "Play 20 quizzes مهمة مهمات quest"
  },
  {
   "a": "جاوب 200 صح",
   "e": "Get 200 correct",
   "sa": "مهمة أسبوعية",
   "se": "Weekly quest",
   "h": "daily-quests.html",
   "w": "Get 200 correct مهمة مهمات quest"
  }
 ],
 "kingdom": [
  {
   "a": "غابة الرعب",
   "e": "Forest of Horror",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Forest of Horror مملكة ممالك kingdom world map"
  },
  {
   "a": "قلعة المحاربين",
   "e": "Fortress of Warriors",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Fortress of Warriors مملكة ممالك kingdom world map"
  },
  {
   "a": "برج الغموض",
   "e": "Tower of Mystery",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Tower of Mystery مملكة ممالك kingdom world map"
  },
  {
   "a": "جسر التشويق",
   "e": "Bridge of Thrill",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Bridge of Thrill مملكة ممالك kingdom world map"
  },
  {
   "a": "صحراء الفراعنة",
   "e": "Desert of Pharaohs",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Desert of Pharaohs مملكة ممالك kingdom world map"
  },
  {
   "a": "جزيرة الأساطير",
   "e": "Island of Legends",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Island of Legends مملكة ممالك kingdom world map"
  },
  {
   "a": "قلعة الملوك",
   "e": "Castle of Kings",
   "sa": "مملكة في خريطة الممالك",
   "se": "Kingdom on the world map",
   "h": "world-map.html",
   "w": "Castle of Kings مملكة ممالك kingdom world map"
  }
 ],
 "page": [
  {
   "a": "الرئيسية",
   "e": "Home",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "index.html",
   "w": "Home home الرئيسية البيت"
  },
  {
   "a": "المكتبة",
   "e": "Library",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "library.html",
   "w": "Library مكتبة library كل الكويزات quiz list"
  },
  {
   "a": "لوحة الصدارة",
   "e": "Leaderboard",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "leaderboard.html",
   "w": "Leaderboard ترتيب متصدرين ranking top"
  },
  {
   "a": "اللاعبين",
   "e": "Players",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "users.html",
   "w": "Players لاعبين players دليل directory"
  },
  {
   "a": "غرف اللعب",
   "e": "Game Rooms",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "rooms.html",
   "w": "Game Rooms غرف rooms ألعاب جماعية party"
  },
  {
   "a": "تحدي الزعيم",
   "e": "Boss Challenge",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "boss.html",
   "w": "Boss Challenge بوس زعيم boss"
  },
  {
   "a": "وضع القصة",
   "e": "Story Mode",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "story.html",
   "w": "Story Mode قصة story chapters فصول"
  },
  {
   "a": "خريطة الممالك",
   "e": "World Map",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "world-map.html",
   "w": "World Map ممالك kingdoms خريطة map"
  },
  {
   "a": "حرب التيمات",
   "e": "Team Battles",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "teams.html",
   "w": "Team Battles تيمات فرق teams clans تحالفات"
  },
  {
   "a": "المزاد الحي",
   "e": "Live Auctions",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "auctions.html",
   "w": "Live Auctions مزاد auctions"
  },
  {
   "a": "المزاد المباشر",
   "e": "Live Auction",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "live-auction.html",
   "w": "Live Auction مزاد مباشر auction live"
  },
  {
   "a": "السوق",
   "e": "Market",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "market.html",
   "w": "Market سوق market تداول trade"
  },
  {
   "a": "المتجر",
   "e": "Shop",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "shop.html",
   "w": "Shop متجر shop كوينز coins"
  },
  {
   "a": "متجر البطاقات",
   "e": "Card Shop",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "card-shop.html",
   "w": "Card Shop بطاقات cards متجر البطاقات"
  },
  {
   "a": "المخزون",
   "e": "Inventory",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "inventory.html",
   "w": "Inventory inventory مخزون أغراض items مجموعتي"
  },
  {
   "a": "الإنجازات",
   "e": "Achievements",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "achievements.html",
   "w": "Achievements إنجازات achievements"
  },
  {
   "a": "الرتب والبادجات",
   "e": "Ranks & Badges",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "badges.html",
   "w": "Ranks & Badges بادجات رتب ranks badges"
  },
  {
   "a": "تذاكر الموسم",
   "e": "Season Pass",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "season-pass.html",
   "w": "Season Pass موسم season pass تذاكر battle pass"
  },
  {
   "a": "المهام اليومية",
   "e": "Daily Quests",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "daily-quests.html",
   "w": "Daily Quests مهام quests يومي daily أسبوعي weekly"
  },
  {
   "a": "استوديو الشخصيات",
   "e": "Avatars",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "avatars.html",
   "w": "Avatars شخصيات avatars أفاتار"
  },
  {
   "a": "الحمض النووي للاعب",
   "e": "Player DNA",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "player-dna.html",
   "w": "Player DNA dna حمض نووي تحليل اللاعب"
  },
  {
   "a": "المجتمع",
   "e": "Community",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "comments.html",
   "w": "Community مجتمع community تعليقات comments"
  },
  {
   "a": "صندوق الرسائل",
   "e": "Inbox",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "inbox.html",
   "w": "Inbox رسائل inbox messages صندوق"
  },
  {
   "a": "الرسائل الخاصة",
   "e": "Private messages",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "messages.html",
   "w": "Private messages رسائل خاصة dm private chat محادثات"
  },
  {
   "a": "الإشعارات",
   "e": "Notifications",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "notifications.html",
   "w": "Notifications إشعارات notifications تنبيهات"
  },
  {
   "a": "بروفايلي",
   "e": "Profile",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "profile.html",
   "w": "Profile بروفايل profile حسابي"
  },
  {
   "a": "الإعدادات",
   "e": "Settings",
   "sa": "صفحة في الموقع",
   "se": "Site page",
   "h": "account.html",
   "w": "Settings settings إعدادات حساب account"
  },
  {
   "a": "اعمل كويزك",
   "e": "Create Quiz",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "quiz-builder.html",
   "w": "Create Quiz صانع الكويزات quiz builder أداة tool"
  },
  {
   "a": "المساعد",
   "e": "Assistant",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "assistant.html",
   "w": "Assistant مساعد assistant مساعدة help اسأل bot أداة tool"
  },
  {
   "a": "قارئ الأفلام",
   "e": "Movie Genie",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "movie-genie.html",
   "w": "Movie Genie أفلام movies قارئ genie أداة tool"
  },
  {
   "a": "محلل الأفلام",
   "e": "Movie Analyzer",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "movie-analyzer.html",
   "w": "Movie Analyzer محلل أفلام analyzer ai أداة tool"
  },
  {
   "a": "عجلة الحظ",
   "e": "Wheel of Fortune",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "wheel.html",
   "w": "Wheel of Fortune عجلة حظ wheel spin أداة tool"
  },
  {
   "a": "غرفة الهروب",
   "e": "Escape Room",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "escape-room.html",
   "w": "Escape Room غرفة هروب escape room أداة tool"
  },
  {
   "a": "كويز عشوائي",
   "e": "Random Quiz",
   "sa": "أداة في الموقع",
   "se": "Tool on the site",
   "h": "mystery-quiz.html",
   "w": "Random Quiz عشوائي random كويز عشوائي أداة tool"
  },
  {
   "a": "وسائل المساعدة والإنقاذ",
   "e": "Power-ups & rescue",
   "sa": "تبويب في المتجر",
   "se": "Tab in Shop",
   "h": "shop.html?tab=assist",
   "w": "Power-ups & rescue متجر مساعدات power-ups rescue تبويب tab"
  },
  {
   "a": "الصناديق الغامضة",
   "e": "Mystery boxes",
   "sa": "تبويب في المتجر",
   "se": "Tab in Shop",
   "h": "shop.html?tab=boxes",
   "w": "Mystery boxes صناديق boxes متجر تبويب tab"
  },
  {
   "a": "مضاعفات الخبرة",
   "e": "XP multipliers",
   "sa": "تبويب في المتجر",
   "se": "Tab in Shop",
   "h": "shop.html?tab=boosts",
   "w": "XP multipliers مضاعفات boosts xp متجر تبويب tab"
  },
  {
   "a": "الحزم",
   "e": "Bundles",
   "sa": "تبويب في المتجر",
   "se": "Tab in Shop",
   "h": "shop.html?tab=bundles",
   "w": "Bundles حزم bundles متجر تبويب tab"
  },
  {
   "a": "إطارات الأفاتار",
   "e": "Avatar frames",
   "sa": "تبويب في المتجر",
   "se": "Tab in Shop",
   "h": "shop.html?tab=frames",
   "w": "Avatar frames إطارات frames أفاتار متجر تبويب tab"
  },
  {
   "a": "بطاقات سينمائية أسطورية",
   "e": "Legendary cinematic",
   "sa": "تبويب في متجر البطاقات",
   "se": "Tab in Card Shop",
   "h": "card-shop.html?tab=cinematic",
   "w": "Legendary cinematic بطاقات cinematic سينمائية متجر البطاقات تبويب tab"
  },
  {
   "a": "أبطال خارقون",
   "e": "Superheroes",
   "sa": "تبويب في متجر البطاقات",
   "se": "Tab in Card Shop",
   "h": "card-shop.html?tab=superhero",
   "w": "Superheroes أبطال خارقون superhero متجر البطاقات تبويب tab"
  },
  {
   "a": "رعب وغموض",
   "e": "Horror & mystery",
   "sa": "تبويب في متجر البطاقات",
   "se": "Tab in Card Shop",
   "h": "card-shop.html?tab=mystery",
   "w": "Horror & mystery رعب غموض mystery horror بطاقات تبويب tab"
  },
  {
   "a": "ألعاب كلاسيكية",
   "e": "Classic games",
   "sa": "تبويب في متجر البطاقات",
   "se": "Tab in Card Shop",
   "h": "card-shop.html?tab=games",
   "w": "Classic games ألعاب games كلاسيكية بطاقات تبويب tab"
  },
  {
   "a": "المساعدات",
   "e": "Assists",
   "sa": "تبويب في المخزون",
   "se": "Tab in Inventory",
   "h": "inventory.html?tab=item",
   "w": "Assists مخزون مساعدات assists items تبويب tab"
  },
  {
   "a": "الثيمات",
   "e": "Themes",
   "sa": "تبويب في المخزون",
   "se": "Tab in Inventory",
   "h": "inventory.html?tab=theme",
   "w": "Themes مخزون ثيمات themes تبويب tab"
  },
  {
   "a": "البطاقات",
   "e": "Cards",
   "sa": "تبويب في المخزون",
   "se": "Tab in Inventory",
   "h": "inventory.html?tab=card",
   "w": "Cards مخزون بطاقات cards تبويب tab"
  },
  {
   "a": "الرتب",
   "e": "Ranks",
   "sa": "تبويب في الرتب والبادجات",
   "se": "Tab in Ranks & Badges",
   "h": "badges.html?tab=ranks",
   "w": "Ranks رتب ranks بادجات تبويب tab"
  },
  {
   "a": "البادجات",
   "e": "Badges",
   "sa": "تبويب في الرتب والبادجات",
   "se": "Tab in Ranks & Badges",
   "h": "badges.html?tab=badges",
   "w": "Badges بادجات badges رتب تبويب tab"
  },
  {
   "a": "وسائل المساعدة",
   "e": "Power-ups",
   "sa": "تبويب في تذاكر الموسم",
   "se": "Tab in Season Pass",
   "h": "season-pass.html?tab=helpers",
   "w": "Power-ups موسم مساعدات power-ups pass تبويب tab"
  },
  {
   "a": "إطارات الرمز الشخصي",
   "e": "Profile frames",
   "sa": "تبويب في تذاكر الموسم",
   "se": "Tab in Season Pass",
   "h": "season-pass.html?tab=frames",
   "w": "Profile frames موسم إطارات frames pass تبويب tab"
  },
  {
   "a": "صناديق المفاجآت",
   "e": "Mystery boxes",
   "sa": "تبويب في تذاكر الموسم",
   "se": "Tab in Season Pass",
   "h": "season-pass.html?tab=boxes",
   "w": "Mystery boxes موسم صناديق boxes pass تبويب tab"
  },
  {
   "a": "العروض المؤقتة",
   "e": "Limited offers",
   "sa": "تبويب في تذاكر الموسم",
   "se": "Tab in Season Pass",
   "h": "season-pass.html?tab=limited",
   "w": "Limited offers موسم عروض limited pass تبويب tab"
  },
  {
   "a": "كويزات مصرية",
   "e": "Egyptian quizzes",
   "sa": "تبويب في المكتبة",
   "se": "Tab in Library",
   "h": "library.html?tab=egyptian",
   "w": "Egyptian quizzes مكتبة مصري egyptian تبويب tab"
  },
  {
   "a": "كويزات أجنبية",
   "e": "Foreign quizzes",
   "sa": "تبويب في المكتبة",
   "se": "Tab in Library",
   "h": "library.html?tab=foreign",
   "w": "Foreign quizzes مكتبة أجنبي foreign تبويب tab"
  },
  {
   "a": "كويزات رعب",
   "e": "Horror quizzes",
   "sa": "تبويب في المكتبة",
   "se": "Tab in Library",
   "h": "library.html?tab=horror",
   "w": "Horror quizzes مكتبة رعب horror تبويب tab"
  },
  {
   "a": "كويزات أكشن",
   "e": "Action quizzes",
   "sa": "تبويب في المكتبة",
   "se": "Tab in Library",
   "h": "library.html?tab=action",
   "w": "Action quizzes مكتبة أكشن action تبويب tab"
  },
  {
   "a": "الإنجازات المكتملة",
   "e": "Completed achievements",
   "sa": "تبويب في الإنجازات",
   "se": "Tab in Achievements",
   "h": "achievements.html?tab=done",
   "w": "Completed achievements إنجازات مكتمل done تبويب tab"
  },
  {
   "a": "الإنجازات المقفولة",
   "e": "Locked achievements",
   "sa": "تبويب في الإنجازات",
   "se": "Tab in Achievements",
   "h": "achievements.html?tab=locked",
   "w": "Locked achievements إنجازات مقفول locked تبويب tab"
  },
  {
   "a": "كل اللاعبين",
   "e": "All players",
   "sa": "تبويب في اللاعبين",
   "se": "Tab in Players",
   "h": "users.html?tab=all",
   "w": "All players لاعبين players تبويب tab"
  },
  {
   "a": "متصلون الآن",
   "e": "Online now",
   "sa": "تبويب في اللاعبين",
   "se": "Tab in Players",
   "h": "users.html?tab=online",
   "w": "Online now متصل online الآن players تبويب tab"
  },
  {
   "a": "أقوى المتحدين",
   "e": "Top challengers",
   "sa": "تبويب في اللاعبين",
   "se": "Tab in Players",
   "h": "users.html?tab=top",
   "w": "Top challengers أقوى متحدين top players تبويب tab"
  },
  {
   "a": "قادة التحالفات",
   "e": "Alliance leaders",
   "sa": "تبويب في اللاعبين",
   "se": "Tab in Players",
   "h": "users.html?tab=clans",
   "w": "Alliance leaders تحالفات clans قادة leaders تبويب tab"
  },
  {
   "a": "الأصدقاء",
   "e": "Friends",
   "sa": "تبويب في اللاعبين",
   "se": "Tab in Players",
   "h": "users.html?tab=friends",
   "w": "Friends أصدقاء friends تبويب tab"
  },
  {
   "a": "رسائل النظام",
   "e": "System messages",
   "sa": "تبويب في الرسائل الخاصة",
   "se": "Tab in Private messages",
   "h": "messages.html?tab=system",
   "w": "System messages رسائل النظام system تبويب tab"
  },
  {
   "a": "تسجيل الدخول",
   "e": "Sign in",
   "sa": "شاشة لها لينك خاص",
   "se": "View with its own link",
   "h": "index.html?signin=1",
   "w": "Sign in دخول حساب sign in signin login تسجيل"
  }
 ]
};
