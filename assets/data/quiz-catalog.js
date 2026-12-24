/* Boss Rush — the one list of official quizzes.

   search.html and library.html both read this file, so a quiz that exists here
   is findable in both places and under the same Arabic name, English name and
   genre. Adding a quiz means adding one row here plus its card in library.html.

   cat is a genre key from PT_QUIZ_GENRES below; the label is printed in the
   language the page is in. */
window.PT_QUIZ_GENRES = {
  horror:   { ar: 'رعب',   en: 'Horror' },
  action:   { ar: 'أكشن',  en: 'Action' },
  thriller: { ar: 'إثارة', en: 'Thriller' },
  mystery:  { ar: 'غموض',  en: 'Mystery' },
  egyptian: { ar: 'مصري',  en: 'Egyptian' },
  cartoon:  { ar: 'كرتون', en: 'Cartoon' }
};

window.PT_QUIZ_CATALOG = [
  { file: "Annabelle Quiz.html", key: "annabelle", ar: "أنابيل", en: "Annabelle", cat: "horror" },
  { file: "Conjuring Quiz.html", key: "conjuring", ar: "الكونجورينج", en: "The Conjuring", cat: "horror" },
  { file: "The Nun Quiz.html", key: "TheNun", ar: "الراهبة", en: "The Nun", cat: "horror" },
  { file: "FNAF Quiz.html", key: "FNAF", ar: "فايف نايتس", en: "FNAF", cat: "horror" },
  { file: "Train to Busan Quiz.html", key: "TrainToBusan", ar: "قطار بوسان", en: "Train to Busan", cat: "horror" },
  { file: "Scream Quiz.html", key: "scream", ar: "سكريم", en: "Scream", cat: "horror" },
  { file: "Squid Game Quiz.html", key: "SquidGame", ar: "لعبة الحبار", en: "Squid Game", cat: "action" },
  { file: "Spider-Man Quiz.html", key: "spiderman", ar: "سبايدرمان", en: "Spider-Man", cat: "action" },
  { file: "Avengers Quiz.html", key: "avengers", ar: "المنتقمون", en: "Avengers", cat: "action" },
  { file: "Avatar Quiz.html", key: "avatar", ar: "أفاتار", en: "Avatar", cat: "action" },
  { file: "Venom Quiz.html", key: "venom", ar: "فينوم", en: "Venom", cat: "action" },
  { file: "Birds of Prey Quiz.html", key: "birdsofprey", ar: "الطيور الجارحة", en: "Birds of Prey", cat: "action" },
  { file: "Maze Runner Quiz.html", key: "mazerunner", ar: "المتاهة", en: "Maze Runner", cat: "action" },
  { file: "Rambo Quiz.html", key: "rambo", ar: "رامبو", en: "Rambo", cat: "action" },
  { file: "Fall Quiz.html", key: "fall", ar: "السقوط", en: "Fall", cat: "thriller" },
  { file: "Wednesday Quiz.html", key: "Wednesday", ar: "وينزداي", en: "Wednesday", cat: "mystery" },
  { file: "Knives Out Quiz.html", key: "knivesout", ar: "مطارق", en: "Knives Out", cat: "mystery" },
  { file: "El Harifa Quiz.html", key: "elharifa", ar: "الحريفة", en: "El Harifa", cat: "egyptian" },
  { file: "The Blue Elephant Quiz.html", key: "blueelephant", ar: "الفيل الأزرق", en: "The Blue Elephant", cat: "egyptian" },
  { file: "Fol El Seen Quiz.html", key: "foolelseen", ar: "فول الصين العظيم", en: "Fol El Seen", cat: "egyptian" },
  { file: "El Shater Quiz.html", key: "elshater", ar: "الشاطر", en: "El Shater", cat: "egyptian" },
  { file: "Shalaby Quiz.html", key: "shalaby", ar: "شلبي", en: "Shalaby", cat: "egyptian" },
  { file: "Wesh X Wesh Quiz.html", key: "weshxwesh", ar: "وش في وش", en: "Wesh X Wesh", cat: "egyptian" },
  { file: "Siko Siko Quiz.html", key: "sikosiko", ar: "سيكو سيكو", en: "Siko Siko", cat: "egyptian" },
  { file: "El Mashroa X Quiz.html", key: "elmashroax", ar: "المشروع إكس", en: "El Mashroa X", cat: "egyptian" },
  { file: "Mister X Quiz.html", key: "misterx", ar: "مستر إكس", en: "Mister X", cat: "egyptian" },
  { file: "Barshama Quiz.html", key: "barshama", ar: "برشامة", en: "Barshama", cat: "egyptian" },
  { file: "Rocky El Ghalaba Quiz.html", key: "rockyelghalaba", ar: "روكي الغلابة", en: "Rocky El Ghalaba", cat: "egyptian" },
  { file: "Beit El Ruby Quiz.html", key: "beitelruby", ar: "بيت الروبي", en: "Beit El Ruby", cat: "egyptian" },
  { file: "Meraty X Quiz.html", key: "meratyx", ar: "مراتي إكس", en: "Meraty X", cat: "egyptian" },
  { file: "El Serb Quiz.html", key: "elserb", ar: "السرب", en: "El Serb", cat: "egyptian" },
  { file: "El Eskandarany Quiz.html", key: "eleskandarany", ar: "الإسكندراني", en: "El Eskandarany", cat: "egyptian" },
  { file: "Shako Quiz.html", key: "shako", ar: "شقو", en: "Shako", cat: "egyptian" },
  { file: "Meraty W Zegty Quiz.html", key: "meratywzegty", ar: "مراتي وزوجتي", en: "Meraty W Zegty", cat: "egyptian" },
  { file: "Nadi El Regal Quiz.html", key: "nadielregal", ar: "نادي الرجال السري", en: "Nadi El Regal", cat: "egyptian" },
  { file: "El Aref Quiz.html", key: "elaref", ar: "العارف", en: "El Aref", cat: "egyptian" },
  { file: "El Mamar Quiz.html", key: "elmamar", ar: "الممر", en: "El Mamar", cat: "egyptian" },
  { file: "Ahmed Wa Ahmed Quiz.html", key: "ahmedwaahmed", ar: "أحمد وأحمد", en: "Ahmed Wa Ahmed", cat: "egyptian" },
  { file: "Bahebak Quiz.html", key: "bahebak", ar: "بحبك", en: "Bahebak", cat: "egyptian" },
  { file: "Fasel Quiz.html", key: "fasel", ar: "فاصل من اللحظات اللذيذة", en: "Fasel", cat: "egyptian" },
  { file: "Akhy Fok El Shagara Quiz.html", key: "akhyfok", ar: "أخي فوق الشجرة", en: "Akhy Fok El Shagara", cat: "egyptian" },
  { file: "Restart Quiz.html", key: "restart", ar: "ريستارت", en: "Restart", cat: "egyptian" },
  { file: "Tag Quiz.html", key: "tag", ar: "تاج", en: "Tag", cat: "egyptian" },
  { file: "Cartoon Quiz.html", key: "cartoon", ar: "كويز الكرتون", en: "Cartoon", cat: "cartoon" },
];
