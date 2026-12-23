/* ═══════════════════════════════════════════════════════════════════
   WA-CHAT ENGINE — شات بتصميم WhatsApp Web
   الشات العام + الخاص + المكالمات + الحالات + المجموعات
   (مش بيلمس شات الإدارة — admin_chat / owner_work منفصلين تمامًا)
   ═══════════════════════════════════════════════════════════════════
   الصفحات بتستدعيه كده:
     window.WA_CONFIG = { preopen: 'global' }                        → chat.html
     window.WA_CONFIG = { preopen: { type:'private', other:'x' } }   → messages.html
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, remove, push, onValue, escapeHtml } from './firebase-shared.js';
import { query, limitToLast } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
import { WACalls } from './wa-calls.js';

/* ─────────── أساسيات ─────────── */
const me = (localStorage.getItem('loggedInUser') || '').trim();
const ME = me.toLowerCase();
const h = escapeHtml;
const $id = (i) => document.getElementById(i);
const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const now = () => Date.now();
const EN = () => localStorage.getItem('lang') === 'en';
/* أيقونات SVG مشتركة (pt-icons.js) بدل الإيموجي */
const ICO = (n) => (typeof window.ICO === 'function' ? window.ICO(n) : '');
/* رسايل الإدارة الرسمية في الشات الجماعي بتتبعت باسم فيه رمز قبل الاسم */
const isOfficialSender = (s) => {
  const raw = String(s || '');
  if (!/[^\p{L}\p{M}\s]/u.test(raw)) return false;
  const name = raw.replace(/[^\p{L}\p{M}\s]/gu, '').trim();
  return name === 'إدارة' || name === 'تنبيه';
};

const DAY = 86400000;

/* ─────────── i18n ─────────── */
const T = {
  ar: {
    chats: 'المحادثات', calls: 'المكالمات', status: 'الحالات', groups: 'المجتمعات',
    newChat: 'محادثة جديدة', newGroup: 'مجموعة جديدة', newStatus: 'حالة جديدة',
    archived: 'المحادثات المؤرشفة', starred: 'الرسائل المميزة بنجمة', selectChats: 'تحديد المحادثات', update: 'تحديث',
    globalChatName: 'الشات الجماعي', globalChatSub: 'كل اللاعبين في مكان واحد',
    you: 'أنت', typing: 'يكتب...', online: 'متصل الآن', offline: 'آخر ظهور',
    members: 'عضو', membersP: 'أعضاء', group: 'مجموعة',
    searchAll: 'ابحث أو ابدأ محادثة جديدة...', searchMsgs: 'ابحث في هذه المحادثة...',
    filterAll: 'الكل', filterUnread: 'غير مقروءة', filterFav: 'المفضلة', filterArchived: 'مؤرشفة',
    typeMsg: 'اكتب رسالة...', today: 'اليوم', yesterday: 'أمس',
    emptyList: 'مفيش محادثات هنا — ابدأ واحدة جديدة',
    noMsgs: 'مفيش رسايل بعد — قول لأول سلام',
    noCalls: 'مفيش سجل مكالمات', noStatus: 'مفيش حالات لسه', noGroups: 'مفيش مجتمعات — اعمل واحدة!',
    contactInfo: 'معلومات العضو', groupInfo: 'معلومات المجموعة', searchIn: 'البحث في الرسائل',
    selectMsgs: 'تحديد الرسائل', mute: 'كتم الإشعارات', unmute: 'إلغاء الكتم',
    disappear: 'الرسائل ذاتية الاختفاء', theme: 'ثيم وخلفية الشات',
    fav: 'إضافة للمفضلة', unfav: 'إزالة من المفضلة', exportChat: 'تصدير المحادثة',
    clearChat: 'مسح المحادثة', block: 'حظر', unblock: 'إلغاء الحظر', report: 'إبلاغ',
    msgInfo: 'معلومات الرسالة', reply: 'رد', copy: 'نسخ', react: 'تفاعل',
    forward: 'إعادة توجيه', pin: 'تثبيت الرسالة', unpin: 'إلغاء التثبيت',
    star: 'تمييز بنجمة', unstar: 'إزالة النجمة', del: 'حذف', delMine: 'حذف عندي',
    deleted4all: 'حذف عند الكل',
    read: 'تمت القراءة', sent: 'أُرسلت', time: 'الوقت', type: 'النوع', from: 'من',
    text: 'النص', msg: 'رسالة',
    profile: 'زيارة البروفايل', rank: 'الرتبة', verified: 'موثّق ✓',
    bubble: 'لون الفقاعات', wallpaper: 'الخلفية',
    bubGreen: 'أخضر واتساب', bubBlue: 'أزرق', bubPurple: 'بنفسجي', bubRed: 'أحمر',
    wallDefault: 'النمط الافتراضي', wallPlain: 'سادة', wallDark: 'ليلي', wallWarm: 'دافي',
    off: 'إيقاف', d24: '24 ساعة', d7: '7 أيام', d90: '90 يوم',
    disappearOn: 'الرسائل ذاتية الاختفاء مفعّلة — رسايل جديدة بتختفي بعد المدة المحددة',
    confirmClear: 'هتمسح كل رسايل المحادثة دي. متأكد؟',
    confirmClearGlobal: 'ده الشات الجماعي — المسح هيشيل الرسايل عند كل اللاعبين! متأكد؟',
    blockedYou: 'مش تقدر تبعث — ده حظرك', blockedMe: 'تم حظرك من إرسال الرسائل لهذا المستخدم',
    unblocked: 'تم إلغاء الحظر', blocked: 'تم الحظر — مش هيقدر يبعتلك تاني',
    reported: 'تم إرسال البلاغ للإدارة', copied: 'تم النسخ ✓',
    exported: 'تم تصدير المحادثة', cleared: 'تم مسح المحادثة',
    mutedChat: 'تم كتم إشعارات المحادثة', unmutedChat: 'رجعت إشعارات المحادثة',
    favAdd: 'اتضافت للمفضلة', favRemove: 'اتشالت من المفضلة',
    selectHint: 'حدد الرسايل اللي عايزها',
    selDelete: 'حذف', selStar: 'نجمة', selForward: 'إعادة توجيه', selCancel: 'إلغاء',
    deleteConfirm: 'هتحذف الرسايل المحددة. متأكد؟',
    pinLimit: 'تقدر تثبت رسالة واحدة بس — التثبيت الجديد هيشيل القديم',
    incoming: 'مكالمة واردة', calling: 'جاري الاتصال...', connecting: 'جاري التوصيل...',
    inCall: 'مكالمة جارية', ring: 'رنين...', declined: 'رُفضت', missed: 'فاتت',
    answered: 'تم الرد', endCall: 'إنهاء', accept: 'قبول', decline: 'رفض',
    callOut: 'صادرة', callIn: 'واردة', callVoice: 'مكالمة صوتية',
    callSelf: 'مفيش مكالمات جماعية — افتح محادثة خاصة الأول',
    callBusy: 'في مكالمة شغالة دلوقتي — استنى شوية',
    callNow: 'اتصل الآن', back: 'رجوع', redial: 'إعادة اتصال',
    myStatus: 'حالتي', addStatus: 'إضاف حالة نصية...', statusEmpty: 'اكتب حالتك...',
    statusPosted: 'حالتك اتعرضت ✓', status24: 'الحالات بتختفي بعد 24 ساعة',
    seen: 'شوفت', groupName: 'اسم المجموعة', groupMembers: 'اختار الأعضاء (أصحابك)',
    groupCreated: 'المجموعة اتعملت ✓', groupNeedsName: 'اكتب اسم المجموعة الأول',
    groupNeedsMembers: 'اختار عضو واحد على الأقل',
    create: 'إنشاء', cancel: 'إلغاء', save: 'حفظ', close: 'إغلاق',
    forwardTitle: 'إعادة توجيه إلى...', forwardSent: 'اتعيدت الإرسال ✓',
    newChatTitle: 'محادثة جديدة', searchUser: 'دوّر بالاسم...',
    noUsers: 'مفيش نتايج', loggedIn: 'لازم تسجل دخول الأول!',
    archivedEmpty: 'مفيش محادثات مؤرشفة', starredEmpty: 'مفيش رسايل مميزة بنجمة',
    starLoc: 'من محادثة', openIt: 'افتح',
    msgDeleted: 'الرسالة دي اتمسحت',
    sysOfficial: 'رسالة رسمية',
    enc: 'الرسايل متشفرة بين طرفيك — محدش تاني يقدر يقراها',
    encGlobal: 'شات عام — كل اللاعبين يشوفوا الرسايل دي',
    onlineNone: 'مفيش حد متصل دلوقتي',
    duration: 'المدة', today2: 'د', hour2: 'س', min2: 'دقيقة',
    attach: 'مرفقات', photosVideos: 'صور وفيديوهات', document: 'مستند', audio: 'ملف صوتي',
    contact: 'بطاقة عضو', poll: 'تصويت', event: 'حدث/موعد', voiceMsg: 'رسالة صوتية',
    pickPhoto: 'اختار صورة أو فيديو...', pickDoc: 'اختار ملف...', recHint: 'اضغط للتسجيل',
    stopRec: 'إيقاف وإرسال', cancelRec: 'إلغاء', recTooLong: 'التسجيل أطول من 60 ثانية — هتبعت أول 60 ثانية',
    fileTooBig: 'الملف كبير جدًا — الحد 2.5 ميجا', caption: 'تعليق (اختياري)...',
    emojiTab: 'إيموجي', stickersTab: 'ملصقات', gifTab: 'GIF', searchEmoji: 'ابحث عن إيموجي...',
    recent: 'الأحدث', smileys: 'وجوه', animals: 'حيوانات', food: 'طعام', activities: 'أنشطة', objects: 'أشياء', symbols: 'رموز', flags: 'أعلام',
    newSticker: '＋ ملصق جديد من صورة', stickerSaved: 'الملصق اتضاف ✓', pasteGifUrl: 'الصق رابط GIF هنا...',
    gifHint: 'ارفع GIF من جهازك أو الصق رابط. (مفتاح Tenor اختياري: localStorage wa_tenor_key)',
    pollQ: 'سؤال التصويت', pollOpt: 'خيار', pollAddOpt: 'خيار آخر...', pollCreated: 'التصويت اتبعت ✓',
    voteTap: 'اضغط على خيار للتصويت', voted: 'صوّت', votes: 'صوت',
    eventTitle: 'عنوان الحدث', eventWhen: 'الموعد', eventCreated: 'الحدث اتبعت ✓',
    going: 'هحضر ✓', notGoing: 'حضور؟', goingCnt: 'حاضر',
    voiceSent: 'الرسالة الصوتية اتبعتت', micDeniedShort: 'مفيش صلاحية مايك',
    callLink: 'إرسال رابط مكالمة', joinCall: 'اضغط للانضمام للمكالمة',
    groupCallTitle: 'مكالمة جماعية', callLinkSent: 'دعوة المكالمة اتبعتت ✓',
    photo: 'صورة', video: 'فيديو', sticker: 'ملصق', file: 'ملف',
    backSite: 'رجوع', langToggle: 'EN'
  },
  en: {
    chats: 'Chats', calls: 'Calls', status: 'Status', groups: 'Communities',
    newChat: 'New chat', newGroup: 'New group', newStatus: 'New status',
    archived: 'Archived chats', starred: 'Starred messages', selectChats: 'Select chats', update: 'Refresh',
    globalChatName: 'Global Chat', globalChatSub: 'Everyone in one place',
    you: 'You', typing: 'typing...', online: 'online', offline: 'last seen',
    members: 'member', membersP: 'members', group: 'group',
    searchAll: 'Search or start a new chat...', searchMsgs: 'Search in this chat...',
    filterAll: 'All', filterUnread: 'Unread', filterFav: 'Favourites', filterArchived: 'Archived',
    typeMsg: 'Type a message...', today: 'Today', yesterday: 'Yesterday',
    emptyList: 'No chats here — start a new one',
    noMsgs: 'No messages yet — say hi',
    noCalls: 'No call history', noStatus: 'No statuses yet', noGroups: 'No communities — create one!',
    contactInfo: 'Contact info', groupInfo: 'Group info', searchIn: 'Search messages',
    selectMsgs: 'Select messages', mute: 'Mute notifications', unmute: 'Unmute',
    disappear: 'Disappearing messages', theme: 'Chat theme & wallpaper',
    fav: 'Add to favourites', unfav: 'Remove from favourites', exportChat: 'Export chat',
    clearChat: 'Clear chat', block: 'Block', unblock: 'Unblock', report: 'Report',
    msgInfo: 'Message info', reply: 'Reply', copy: 'Copy', react: 'React',
    forward: 'Forward', pin: 'Pin message', unpin: 'Unpin',
    star: 'Star', unstar: 'Unstar', del: 'Delete', delMine: 'Delete for me',
    deleted4all: 'Delete for everyone',
    read: 'Read', sent: 'Sent', time: 'Time', type: 'Type', from: 'From',
    text: 'Text', msg: 'Message',
    profile: 'Visit profile', rank: 'Rank', verified: 'Verified ✓',
    bubble: 'Bubble colour', wallpaper: 'Wallpaper',
    bubGreen: 'WhatsApp green', bubBlue: 'Blue', bubPurple: 'Purple', bubRed: 'Red',
    wallDefault: 'Default pattern', wallPlain: 'Plain', wallDark: 'Night', wallWarm: 'Warm',
    off: 'Off', d24: '24 hours', d7: '7 days', d90: '90 days',
    disappearOn: 'Disappearing messages are on — new messages vanish after the selected time',
    confirmClear: 'This will delete ALL messages in this chat. Sure?',
    confirmClearGlobal: 'This is the GLOBAL chat — clearing removes messages for everyone! Sure?',
    blockedYou: "Can't send — you blocked them", blockedMe: 'You are blocked from messaging this user',
    unblocked: 'Unblocked', blocked: 'Blocked — they can no longer message you',
    reported: 'Report sent to admins', copied: 'Copied ✓',
    exported: 'Chat exported', cleared: 'Chat cleared',
    mutedChat: 'Chat notifications muted', unmutedChat: 'Chat notifications restored',
    favAdd: 'Added to favourites', favRemove: 'Removed from favourites',
    selectHint: 'Select the messages you want',
    selDelete: 'Delete', selStar: 'Star', selForward: 'Forward', selCancel: 'Cancel',
    deleteConfirm: 'Selected messages will be deleted. Sure?',
    pinLimit: 'You can pin one message — pinning a new one replaces it',
    incoming: 'Incoming call', calling: 'Calling...', connecting: 'Connecting...',
    inCall: 'In call', ring: 'Ringing...', declined: 'Declined', missed: 'Missed',
    answered: 'Answered', endCall: 'End', accept: 'Accept', decline: 'Decline',
    callOut: 'Outgoing', callIn: 'Incoming', callVoice: 'Voice call',
    callSelf: 'No group calls — open a private chat first',
    callBusy: 'A call is already active — wait a moment',
    callNow: 'Call now', back: 'Back', redial: 'Redial',
    myStatus: 'My status', addStatus: 'Add a text status...', statusEmpty: 'Write your status...',
    statusPosted: 'Status posted ✓', status24: 'Statuses disappear after 24h',
    seen: 'Seen', groupName: 'Group name', groupMembers: 'Pick members (your friends)',
    groupCreated: 'Group created ✓', groupNeedsName: 'Write a group name first',
    groupNeedsMembers: 'Pick at least one member',
    create: 'Create', cancel: 'Cancel', save: 'Save', close: 'Close',
    forwardTitle: 'Forward to...', forwardSent: 'Forwarded ✓',
    newChatTitle: 'New chat', searchUser: 'Search by name...',
    noUsers: 'No results', loggedIn: 'You must log in first!',
    archivedEmpty: 'No archived chats', starredEmpty: 'No starred messages',
    starLoc: 'From chat', openIt: 'Open',
    msgDeleted: 'This message was deleted',
    sysOfficial: 'Official message',
    enc: 'Messages are end-to-end between you two — no one else can read them',
    encGlobal: 'Public room — every player can read these messages',
    onlineNone: 'No one is online right now',
    duration: 'Duration', today2: 'd', hour2: 'h', min2: 'min',
    attach: 'Attachments', photosVideos: 'Photos & videos', document: 'Document', audio: 'Audio',
    contact: 'Contact card', poll: 'Poll', event: 'Event', voiceMsg: 'Voice message',
    pickPhoto: 'Choose a photo or video...', pickDoc: 'Choose a file...', recHint: 'Tap to record',
    stopRec: 'Stop & send', cancelRec: 'Cancel', recTooLong: 'Recording exceeds 60s — sending first 60 seconds',
    fileTooBig: 'File too large — 2.5MB max', caption: 'Caption (optional)...',
    emojiTab: 'Emoji', stickersTab: 'Stickers', gifTab: 'GIF', searchEmoji: 'Search emoji...',
    recent: 'Recent', smileys: 'Smileys', animals: 'Animals', food: 'Food', activities: 'Activities', objects: 'Objects', symbols: 'Symbols', flags: 'Flags',
    newSticker: '＋ New sticker from image', stickerSaved: 'Sticker saved ✓', pasteGifUrl: 'Paste a GIF URL here...',
    gifHint: 'Upload a GIF or paste a URL. (Optional Tenor key: localStorage wa_tenor_key)',
    pollQ: 'Poll question', pollOpt: 'Option', pollAddOpt: 'Another option...', pollCreated: 'Poll sent ✓',
    voteTap: 'Tap an option to vote', voted: 'voted', votes: 'votes',
    eventTitle: 'Event title', eventWhen: 'Date & time', eventCreated: 'Event sent ✓',
    going: 'Going ✓', notGoing: 'Join?', goingCnt: 'going',
    voiceSent: 'Voice message sent', micDeniedShort: 'No microphone permission',
    callLink: 'Send call link', joinCall: 'Tap to join the voice call',
    groupCallTitle: 'Group call', callLinkSent: 'Call link sent ✓',
    photo: 'Photo', video: 'Video', sticker: 'Sticker', file: 'File',
    backSite: 'Back', langToggle: 'ع'
  }
};
const t = (k) => (T[EN() ? 'en' : 'ar'])[k] || k;

/* ─────────── تخزين محلي ─────────── */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};
const seenKey = (ck) => 'wa_seen_' + ME + '_' + ck;
const mutedFor = (ck) => !!((LS.get('wa_muted_' + ME, {}))[ck]);
const setMuted = (ck, v) => { const m = LS.get('wa_muted_' + ME, {}); if (v) m[ck] = true; else delete m[ck]; LS.set('wa_muted_' + ME, m); };
const favFor = (ck) => !!((LS.get('wa_fav_' + ME, {}))[ck]);
const setFav = (ck, v) => { const m = LS.get('wa_fav_' + ME, {}); if (v) m[ck] = true; else delete m[ck]; LS.set('wa_fav_' + ME, m); };
const archivedFor = (ck) => !!((LS.get('wa_archived_' + ME, {}))[ck]);
const setArchived = (ck, v) => { const m = LS.get('wa_archived_' + ME, {}); if (v) m[ck] = true; else delete m[ck]; LS.set('wa_archived_' + ME, m); };
const starredAll = () => LS.get('wa_starred_' + ME, {});           // { chatKey: { msgId: {text,sender,time} } }
const isStarred = (ck, mid) => !!((starredAll()[ck] || {})[mid]);
const setStar = (ck, mid, info) => { const all = starredAll(); const c = all[ck] || {}; if (info) c[mid] = info; else delete c[mid]; if (!Object.keys(c).length) delete all[ck]; else all[ck] = c; LS.set('wa_starred_' + ME, all); };
const hiddenFor = (ck) => LS.get('wa_hidden_' + ME + '_' + ck, []);
const hideMsg = (ck, mid) => { const arr = hiddenFor(ck); if (!arr.includes(mid)) { arr.push(mid); LS.set('wa_hidden_' + ME + '_' + ck, arr); } };
const themeFor = (ck) => LS.get('wa_theme_' + ME + '_' + ck, {}) || {};
const setTheme = (ck, patch) => { const th = themeFor(ck); Object.assign(th, patch); LS.set('wa_theme_' + ME + '_' + ck, th); };

/* ─────────── حالة ─────────── */
const S = {
  booted: false,
  rail: 'chats',
  filter: 'all',
  listSearch: '',
  chatSearch: '',
  active: null,             // chatKey مفتوح
  chats: {},                // chatKey → {kind, name, other, avatar, roomId, gid}
  msgs: {},                 // chatKey → [{id, sender, text, time, reactions, replyTo, forwarded}]
  meta: {},                 // chatKey → {pinned, ttl, lastRead:{}}
  readState: {},            // threadKey → ms, the one read marker (users_data/<me>/readState)
  readStateLoaded: false,
  friendsLoaded: false,
  readMigrated: false,
  friends: [],              // أسماء
  allUsers: {},             // usernames
  usersData: {},            // صور + معلومات
  ranks: {}, admins: {}, verified: {},
  presence: {},
  groups: {},               // gid → group
  myCalls: {}, statuses: {},
  blocks: {},               // أنا حظرت
  blockedMe: {},            // حظروني (مجمع من كل الناس)
  reply: null,
  selecting: false, selected: new Set(),
  selectingChats: false, selectedChats: new Set(),
  typing: {},               // chatKey → {user: time}
  unsub: {},
  call: null,               // {roomKey, role, data}
  statusView: null
};

/* ─────────── أنظمة صغيرة ─────────── */
let audioCtx = null;
function pop(freq = 660, dur = 0.09, vol = 0.05) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { }
}
function ringLoop() {
  pop(880, 0.25, 0.06);
  return setInterval(() => pop(880, 0.25, 0.05), 1200);
}

function toast(msg, type = '') {
  let c = qs('.wa-toasts');
  if (!c) { c = document.createElement('div'); c.className = 'wa-toasts'; document.body.appendChild(c); }
  const el = document.createElement('div');
  el.className = 'wa-toast ' + type;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = '0.3s'; setTimeout(() => el.remove(), 300); }, 2600);
}

/* أدوات مساعدة للداتا */
const roomOf = (a, b) => [a.toLowerCase(), b.toLowerCase()].sort().join('_');
const isMe = (s) => String(s || '').toLowerCase() === ME;
const chatKeyFor = (kind, id) => kind === 'global' ? 'global' : (kind === 'private' ? 'p:' + id : 'g:' + id);
const parseKey = (ck) => {
  if (ck === 'global') return { kind: 'global' };
  if (ck.startsWith('p:')) { const roomId = ck.slice(2); const other = roomId.split('_').find(u => u !== ME) || roomId.split('_')[0]; return { kind: 'private', roomId, other }; }
  return { kind: 'group', gid: ck.slice(2) };
};
const roomPathFor = (ck) => {
  const p = parseKey(ck);
  if (p.kind === 'global') return { msgs: 'global_chat', meta: 'global_chat_meta' };
  if (p.kind === 'private') return { msgs: 'chats/' + p.roomId, meta: 'chats_meta/' + p.roomId, typing: 'typing/' + p.roomId };
  return { msgs: 'wa_groups/' + p.gid + '/messages', meta: 'wa_groups_meta/' + p.gid, typing: 'typing/g_' + p.gid };
};
/* ═══════════════════════════════════════════════════════════════════
   READ STATE — one marker, in the database, shared by every badge.
   users_data/<me>/readState/<threadKey> = timestamp in ms.
   threadKey is the room key, so both sides of a DM compute the same one:
     private → the two usernames lowercased, sorted, joined with '_' (roomOf)
     group   → the group id
     global  → 'global'
   Unread = messages in that room from anyone else with time > marker.
   No marker means unread from the beginning; we never seed one.
   ═══════════════════════════════════════════════════════════════════ */
const threadKeyOf = (ck) => {
  const p = parseKey(ck);
  if (p.kind === 'global') return 'global';
  if (p.kind === 'private') return p.roomId;
  return p.gid;
};
const seenOf = (ck) => Number((S.readState || {})[threadKeyOf(ck)] || 0);

/* write the marker, never backwards */
function writeSeen(ck, ts) {
  const key = threadKeyOf(ck);
  const cur = Number((S.readState || {})[key] || 0);
  const next = Math.max(cur, Number(ts) || 0);
  if (next <= cur) return Promise.resolve();
  S.readState[key] = next;
  return set(ref(db, 'users_data/' + ME + '/readState/' + key), next).catch(() => {});
}

/* carry an existing position into the new node once. Read-only on the old
   sources: the legacy local marker and the room's lastRead entry stay where
   they are. A user with no legacy value gets no marker at all. */
function migrateReadState() {
  if (S.readMigrated || !S.readStateLoaded || !S.friendsLoaded) return;
  S.readMigrated = true;
  const updates = {};
  allChatKeys().forEach(ck => {
    const key = threadKeyOf(ck);
    if (S.readState[key]) return;
    const legacyLocal = Number(LS.get(seenKey(ck), 0)) || 0;
    const meta = S.meta[ck] || {};
    const legacyDb = Number(((meta.lastRead || {})[ME]) || 0);
    const best = Math.max(legacyLocal, legacyDb);
    if (best > 0) updates['users_data/' + ME + '/readState/' + key] = best;
  });
  if (Object.keys(updates).length) update(ref(db), updates).catch(() => {});
}


function userRank(u) {
  if (!u) return { text: 'Player', color: '#888' };
  const l = u.toLowerCase();
  const rk = S.ranks[l] || (S.admins[l] ? 'admin' : null);
  let text = 'Player', color = '#888';
  if (rk) {
    text = rk; color = '#ffd700';
    if (String(rk).toLowerCase() === 'admin') color = '#0088cc';
    if (String(rk).toLowerCase() === 'player') color = '#888';
  }
  return { text, color };
}
function userPic(u) { const d = S.usersData[String(u || '').toLowerCase()]; return (d && d.profilePic) || null; }
function isVerified(u) { return !!S.verified[String(u || '').toLowerCase()]; }
function isOnline(u) {
  const p = S.presence[String(u || '').toLowerCase()];
  return !!(p && p.status === 'online' && (now() - (p.last_seen || 0)) < 5 * 60 * 1000);
}
function rankBadgeHTML(u) {
  const r = userRank(u);
  return `<span style="font-size:9px; padding:1px 6px; border-radius:5px; border:1px solid ${r.color}; color:${r.color}; font-weight:700;">${h(r.text)}</span>${isVerified(u) ? ' <span class="verified-badge">✓</span>' : ''}`;
}
function fmtTime(ts) { return ts ? new Date(ts).toLocaleTimeString(EN() ? 'en-US' : 'ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''; }
function fmtDay(ts) {
  const d = new Date(ts), today = new Date(); today.setHours(0, 0, 0, 0);
  const y = new Date(); y.setDate(y.getDate() - 1); y.setHours(0, 0, 0, 0);
  if (ts >= today.getTime()) return t('today');
  if (ts >= y.getTime()) return t('yesterday');
  return d.toLocaleDateString(EN() ? 'en-US' : 'ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtListTime(ts) {
  if (!ts) return '';
  const d = new Date(ts), today = new Date(); today.setHours(0, 0, 0, 0);
  if (ts >= today.getTime()) return fmtTime(ts);
  return d.toLocaleDateString(EN() ? 'en-US' : 'ar-EG', { day: 'numeric', month: 'numeric' });
}
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ═══════════════════════════════════════════════════════════════════
   تركيب الهيكل
   ═══════════════════════════════════════════════════════════════════ */
function mount() {
  document.body.classList.add('wa-page');
  const app = document.createElement('div');
  app.className = 'wa-app' + (EN() ? ' wa-ltr' : '');
  app.innerHTML = `
    <nav class="wa-rail" id="waRail"></nav>
    <aside class="wa-list" id="waList"></aside>
    <section class="wa-chat hidden-pane" id="waChat">
      <div class="wa-chat-wallpaper" id="waWall"></div>
      <header class="wa-chat-header" id="waChatHeader"></header>
      <div class="wa-pinned" id="waPinned" style="display:none;"></div>
      <div class="wa-select-bar" id="waSelectBar"></div>
      <div class="wa-messages" id="waMessages"></div>
      <div class="wa-reply-box" id="waReplyBox"></div>
      <div class="wa-input-bar" id="waInputBar"></div>
    </section>`;
  document.body.appendChild(app);
  E.rail = $id('waRail'); E.list = $id('waList'); E.chat = $id('waChat');
  E.header = $id('waChatHeader'); E.pinned = $id('waPinned'); E.selectBar = $id('waSelectBar');
  E.messages = $id('waMessages'); E.replyBox = $id('waReplyBox'); E.inputBar = $id('waInputBar');
  E.wall = $id('waWall');
  document.addEventListener('click', closeMenusOnOutside, true);
  window.addEventListener('resize', closeMenusOnOutside);
}

const E = {}; // مراجع العناصر

function closeMenusOnOutside(e) {
  if (e.type === 'resize' || !(e.target.closest && e.target.closest('.wa-menu, .wa-react-bar, .wa-icon-btn, .wa-msg, [data-wa-menu]'))) {
    qsa('.wa-menu, .wa-react-bar').forEach(m => m.classList.remove('show'));
  }
}

/* قائمة منسدلة عامة */
function openMenu(items, x, y) {
  closeMenus();
  const m = document.createElement('div');
  m.className = 'wa-menu show';
  m.innerHTML = items.map(it => {
    if (it === '-') return '<div class="wa-menu-sep"></div>';
    if (it.title) return `<div class="wa-menu-title">${h(it.title)}</div>`;
    return `<button class="wa-menu-item ${it.danger ? 'danger' : ''}" data-mi="${items.indexOf(it)}">${it.icon ? `<span>${it.icon}</span>` : ''}${h(it.label)}</button>`;
  }).join('');
  document.body.appendChild(m);
  const real = items.filter(i => i !== '-' && !i.title);
  qsa('[data-mi]', m).forEach(btn => btn.onclick = () => { const it = real[Number(btn.dataset.mi)]; closeMenus(); if (it && it.action) it.action(); });
  m.style.visibility = 'hidden'; m.style.display = 'block';
  const r = m.getBoundingClientRect();
  m.style.display = '';
  let left = x, top = y;
  if (x + r.width > innerWidth - 8) left = innerWidth - r.width - 8;
  if (y + r.height > innerHeight - 8) top = Math.max(8, y - r.height - 4);
  m.style.insetInlineStart = 'auto'; m.style.insetInlineEnd = 'auto';
  m.style.left = left + 'px'; m.style.top = top + 'px';
  m.style.visibility = '';
  m.dataset.open = '1';
}
function closeMenus() { qsa('.wa-menu, .wa-react-bar').forEach(m => m.remove()); }

/* ═══════════════════════════════════════════════════════════════════
   الشريط الجانبي (Rail)
   ═══════════════════════════════════════════════════════════════════ */
function railBadgeHTML(n) { return n > 0 ? `<span class="wa-rail-badge">${n > 99 ? '99+' : n}</span>` : ''; }

function renderRail() {
  if (!E.rail) return;
  const callsUnseen = Object.values(S.myCalls).filter(c => (c.ts || 0) > LS.get('wa_callsSeen_' + ME, 0)).length;
  let stUnseen = 0;
  const stSeenAt = LS.get('wa_statusSeen_' + ME, 0);
  Object.keys(S.statuses).forEach(u => { if (u !== ME && (S.statuses[u].ts || 0) > stSeenAt) stUnseen++; });
  const tabs = [
    { id: 'chats', icon: '', title: t('chats'), badge: totalUnread() },
    { id: 'calls', icon: '', title: t('calls'), badge: callsUnseen },
    { id: 'status', icon: '', title: t('status'), badge: stUnseen },
    { id: 'groups', icon: '', title: t('groups'), badge: 0 }
  ];
  E.rail.innerHTML = tabs.map(tb =>
    `<button class="wa-rail-btn ${S.rail === tb.id ? 'active' : ''}" data-rail="${tb.id}" title="${h(tb.title)}">${tb.icon}${railBadgeHTML(tb.badge)}</button>`
  ).join('') + `
    <div class="wa-rail-sep"></div>
    <button class="wa-rail-btn" data-wa-menu="new" title="${t('newChat')}"></button>
    <button class="wa-rail-btn" data-wa-menu="dots" title="${t('update')}">⋮</button>
    <div class="wa-rail-avatar" data-wa-menu="me" title="${h(me)}">${avatarInner(me, 36)}</div>`;

  qsa('[data-rail]', E.rail).forEach(b => b.onclick = () => { S.rail = b.dataset.rail; if (S.rail !== 'chats') exitSelectChats(); renderRail(); renderList(); });
  qsa('[data-wa-menu]', E.rail).forEach(b => b.onclick = (ev) => {
    const r = b.getBoundingClientRect();
    const x = document.dir === 'ltr' || !EN() ? r.right : r.left;
    openRailMenu(b.dataset.waMenu, EN() ? r.right : r.left, r.top);
  });
}

function openRailMenu(kind, x, y) {
  if (kind === 'new') {
    openMenu([
      { icon: '', label: t('newChat'), action: () => modalNewChat() },
      { icon: '', label: t('newGroup'), action: () => modalNewGroup() },
      { icon: '', label: t('newStatus'), action: () => modalStatusCompose() }
    ], x, y);
  } else if (kind === 'dots') {
    openMenu([
      { icon: '', label: t('archived'), action: () => { S.rail = 'chats'; S.filter = 'archived'; renderRail(); renderList(); } },
      { icon: '', label: t('starred'), action: () => modalStarred() },
      { icon: '', label: t('selectChats'), action: () => enterSelectChats() },
      '-',
      { icon: '', label: t('update'), action: () => location.reload() }
    ], x, y);
  } else if (kind === 'me') {
    location.href = 'profile.html?u=' + encodeURIComponent(me);
  }
}

/* ═══════════════════════════════════════════════════════════════════
   بناء بيانات المحادثات للقائمة
   ═══════════════════════════════════════════════════════════════════ */
function ensureChat(ck, data) { if (!S.chats[ck]) S.chats[ck] = data; return S.chats[ck]; }

function allChatKeys() {
  const keys = [];
  if (!S.chatOff) keys.push('global');
  S.friends.forEach(f => {
    const l = f.toLowerCase(); if (l === ME) return;
    keys.push(chatKeyFor('private', roomOf(ME, f)));
  });
  Object.keys(S.groups).forEach(gid => {
    const g = S.groups[gid] || {};
    if (g.members && (g.members[ME] || g.owner === ME)) keys.push(chatKeyFor('group', gid));
  });
  if (S.active && !keys.includes(S.active)) keys.push(S.active);
  return keys;
}

function lastMsgOf(ck) { const a = S.msgs[ck]; return a && a.length ? a[a.length - 1] : null; }
function unreadOf(ck) {
  const seen = seenOf(ck);
  return (S.msgs[ck] || []).filter(m => !isMe(m.sender) && (m.time || 0) > seen).length;
}
function totalUnread() {
  return allChatKeys().filter(ck => !archivedFor(ck) && !mutedFor(ck)).reduce((n, ck) => n + unreadOf(ck), 0);
}
function previewText(m) {
  if (!m) return '';
  if (m.deleted) return t('msgDeleted');
  if (m.type === 'photo') return (m.text || t('photo'));
  if (m.type === 'video') return (m.text || t('video'));
  if (m.type === 'audio') return (m.text || t('audio'));
  if (m.type === 'voice') return (m.dur ? fmtDur(m.dur) : t('voiceMsg'));
  if (m.type === 'file') return (m.name || t('file'));
  if (m.type === 'sticker') return t('sticker');
  if (m.type === 'gif') return 'GIF';
  if (m.type === 'poll') return (m.text || t('poll'));
  if (m.type === 'event') return (m.text || t('event'));
  if (m.type === 'contact') return (m.text || t('contact'));
  if (m.type === 'call_link') return t('joinCall');
  return m.text || '';
}

/* ═══════════════════════════════════════════════════════════════════
   القائمة الجانبية
   ═══════════════════════════════════════════════════════════════════ */
function renderList() {
  if (!E.list) return;
  if (S.rail === 'calls') return renderCallsList();
  if (S.rail === 'status') return renderStatusList();
  if (S.rail === 'groups') return renderGroupsList();
  renderChatsList();
}

function listHeader(title, actions = '') {
  return `<div class="wa-list-header"><div class="wa-list-title">${h(title)}</div><div class="wa-list-actions">${actions}</div></div>`;
}
function listSearch(placeholder, id) {
  return `<div class="wa-search-wrap"><input class="wa-search" id="${id}" placeholder="${h(placeholder)}" value="${h(S.listSearch)}"><span class="wa-search-ico">${ICO('search')}</span></div>`;
}

function renderChatsList() {
  const selecting = S.selectingChats;
  let html = listHeader(t('chats'),
    `<button class="wa-icon-btn" data-act="newchat" title="${t('newChat')}"></button>
     ${selecting
      ? `<button class="wa-icon-btn" data-act="selarchive" title="${t('archived')}"></button><button class="wa-icon-btn" data-act="selcancel" title="${t('selCancel')}">✖</button>`
      : ''}`);
  if (!selecting) html += listSearch(t('searchAll'), 'waListSearch');
  if (!selecting) {
    const filters = [['all', t('filterAll')], ['unread', t('filterUnread')], ['fav', t('filterFav')], ['archived', t('filterArchived')]];
    html += `<div class="wa-filters">${filters.map(f => `<button class="wa-filter ${S.filter === f[0] ? 'active' : ''}" data-filter="${f[0]}">${h(f[1])}</button>`).join('')}</div>`;
  }

  const q = S.listSearch.toLowerCase();
  let rows = allChatKeys().map(ck => {
    const p = parseKey(ck);
    let name, pic = null, sub = '';
    if (p.kind === 'global') { name = t('globalChatName'); sub = t('globalChatSub'); }
    else if (p.kind === 'private') { name = p.other; }
    else { const g = S.groups[p.gid] || {}; name = g.name || ('#' + p.gid.slice(0, 6)); }
    const last = lastMsgOf(ck);
    const typingUsers = Object.keys((S.typing[ck] || {})).filter(u => u !== ME && S.typing[ck][u]);
    return { ck, p, name, pic, sub, last, typing: typingUsers[0], unread: unreadOf(ck), muted: mutedFor(ck), fav: favFor(ck), archived: archivedFor(ck), time: last ? last.time : 0 };
  }).filter(r => {
    if (q && !(r.name || '').toLowerCase().includes(q) && !previewText(r.last).toLowerCase().includes(q)) return false;
    if (S.filter === 'unread' && !(r.unread > 0)) return false;
    if (S.filter === 'fav' && !r.fav) return false;
    if (S.filter === 'archived' && !r.archived) return false;
    if (S.filter === 'all' && r.archived) return false;
    return true;
  }).sort((a, b) => (b.time || 0) - (a.time || 0));

  if (selecting) {
    const selKeys = allChatKeys();
    html += `<div class="wa-chats">` + selKeys.map(ck => {
      const p = parseKey(ck);
      const name = p.kind === 'global' ? t('globalChatName') : (p.kind === 'private' ? p.other : ((S.groups[p.gid] || {}).name || ck));
      const checked = S.selectedChats.has(ck);
      return `<div class="wa-chat-item" data-selck="${h(ck)}">
        <span class="wa-chat-check ${checked ? 'checked' : ''}">✓</span>
        <div class="wa-avatar sm">${avatarInner(p.kind === 'private' ? p.other : null, 38)}</div>
        <div class="wa-chat-mid"><div class="wa-chat-name">${h(name)}</div></div>
      </div>`;
    }).join('') + `</div>`;
  } else if (!rows.length) {
    html += `<div class="wa-chats"><div class="wa-chat-empty">${t('filter') === 'archived' ? t('archivedEmpty') : (q ? t('noUsers') : t('emptyList'))}</div></div>`;
  } else {
    html += `<div class="wa-chats">` + rows.map(r => {
      const active = S.active === r.ck ? ' active' : '';
      const ticks = r.last && isMe(r.last.sender) && r.p.kind !== 'global' ? `<span class="wa-ticks ${myMsgRead(r.ck, r.last) ? 'read' : ''}">✓✓</span>` : '';
      const preview = r.typing ? `<span class="wa-preview-label">${t('typing')}</span>` : h(previewText(r.last)) || `<span class="wa-preview-label">${h(r.sub || '')}</span>`;
      return `<div class="wa-chat-item${active}" data-ck="${h(r.ck)}" data-wa-menu="chatitem">
        ${S.selectingChats ? '' : ''}
        <div class="wa-avatar">${avatarInner(r.p.kind === 'private' ? r.p.other : null, 48)}<span class="wa-presence-dot ${r.p.kind === 'private' && isOnline(r.p.other) ? 'on' : ''}"></span></div>
        <div class="wa-chat-mid">
          <div class="wa-chat-top"><span class="wa-chat-name">${h(r.name)}</span>
            <span class="wa-chat-time ${r.unread ? 'unread' : ''}">${fmtListTime(r.time)}</span></div>
          <div class="wa-chat-bottom">
            <span class="wa-chat-preview">${ticks}${preview}</span>
            
            ${r.unread ? `<span class="wa-chat-unread">${r.unread}</span>` : ''}
          </div>
        </div>
      </div>`;
    }).join('') + `</div>`;
  }

  E.list.innerHTML = html;
  wireChatsList();
}

function wireChatsList() {
  const si = $id('waListSearch');
  if (si) si.oninput = () => { S.listSearch = si.value; renderChatsList(); const s2 = $id('waListSearch'); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } };
  qsa('[data-filter]', E.list).forEach(b => b.onclick = () => { S.filter = b.dataset.filter; renderList(); });
  const nc = qs('[data-act="newchat"]', E.list); if (nc) nc.onclick = () => modalNewChat();
  const sa = qs('[data-act="selarchive"]', E.list); if (sa) sa.onclick = () => { S.selectedChats.forEach(ck => setArchived(ck, true)); S.selectedChats.clear(); exitSelectChats(); renderList(); toast(t('archived')); };
  const sc = qs('[data-act="selcancel"]', E.list); if (sc) sc.onclick = () => exitSelectChats();
  qsa('[data-ck]', E.list).forEach(row => {
    const ck = row.dataset.ck;
    row.onclick = (ev) => {
      if (S.selectingChats) {
        if (S.selectedChats.has(ck)) S.selectedChats.delete(ck); else S.selectedChats.add(ck);
        renderList(); return;
      }
      if (ev.target.closest('[data-wa-menu]') && (ev.type === 'contextmenu' || ev.button === 2)) return;
      openChat(ck);
    };
    row.oncontextmenu = (ev) => { ev.preventDefault(); chatItemMenu(ck, ev.clientX, ev.clientY); };
  });
  qsa('[data-selck]', E.list).forEach(row => row.onclick = () => {
    const ck = row.dataset.selck;
    if (S.selectedChats.has(ck)) S.selectedChats.delete(ck); else S.selectedChats.add(ck);
    renderList();
  });
}

function chatItemMenu(ck, x, y) {
  const p = parseKey(ck);
  const items = [
    { icon: '', label: archivedFor(ck) ? t('chats') : t('archived'), action: () => { setArchived(ck, !archivedFor(ck)); renderList(); } },
    { icon: favFor(ck) ? '☆' : '', label: favFor(ck) ? t('unfav') : t('fav'), action: () => { setFav(ck, !favFor(ck)); renderList(); } },
    { icon: '', label: mutedFor(ck) ? t('unmute') : t('mute'), action: () => { setMuted(ck, !mutedFor(ck)); renderList(); toast(mutedFor(ck) ? t('mutedChat') : t('unmutedChat')); } },
    { icon: '', label: t('selectChats'), action: () => { S.selectedChats = new Set([ck]); enterSelectChats(); } },
    '-',
    { icon: '', label: EN() ? 'Mark read' : 'تعليم كمقروء', action: () => { const l = lastMsgOf(ck); if (l) { writeSeen(ck, l.time).then(() => { renderList(); renderRail(); }); } } }
  ];
  if (p.kind === 'private') items.push({ icon: '', label: t('block'), danger: true, action: () => toggleBlock(p.other) });
  openMenu(items, x, y);
}

function enterSelectChats() { S.selectingChats = true; S.selectedChats = new Set(); E.chat.classList.add('hidden-pane'); renderRail(); renderList(); }
function exitSelectChats() { S.selectingChats = false; S.selectedChats = new Set(); renderRail(); renderList(); }

/* ═══════════════════════════════════════════════════════════════════
   قائمة المكالمات
   ═══════════════════════════════════════════════════════════════════ */
function renderCallsList() {
  const calls = Object.keys(S.myCalls).map(id => ({ id, ...S.myCalls[id] })).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 60);
  let html = listHeader(t('calls'), `<button class="wa-icon-btn" data-act="newchat" title="${t('newChat')}"></button>`);
  html += listSearch(t('searchAll'), 'waListSearch');
  html += `<div class="wa-chats">`;
  if (!calls.length) html += `<div class="wa-chat-empty">${t('noCalls')}</div>`;
  else html += calls.map(c => {
    const outgoing = (c.from || '').toLowerCase() === ME;
    const other = outgoing ? c.to : c.from;
    const ico = c.status === 'missed' ? ICO('ban') : (outgoing ? ICO('arrow-up') : ICO('arrow-down'));
    const col = c.status === 'missed' ? '#ef6b5d' : 'var(--wa-accent-2)';
    return `<div class="wa-chat-item" data-callto="${h(other || '')}">
      <div class="wa-avatar">${avatarInner(other, 48)}<span class="wa-presence-dot ${isOnline(other) ? 'on' : ''}"></span></div>
      <div class="wa-chat-mid">
        <div class="wa-chat-top"><span class="wa-chat-name">${h(other || '؟')}</span></div>
        <div class="wa-chat-bottom"><span class="wa-chat-preview" style="color:${col}">${ico} ${h(fmtListTime(c.ts))} ${c.dur ? '· ' + fmtDur(c.dur) : ''}</span></div>
      </div>
      <button class="wa-icon-btn" data-redial="${h(other || '')}" title="${t('callNow')}"></button>
    </div>`;
  }).join('');
  html += `</div>`;
  E.list.innerHTML = html;
  const si = $id('waListSearch');
  if (si) si.oninput = () => { S.listSearch = si.value; renderCallsList(); };
  const nc = qs('[data-act="newchat"]', E.list); if (nc) nc.onclick = () => modalNewChat();
  qsa('[data-callto]', E.list).forEach(row => row.onclick = (ev) => {
    if (ev.target.closest('[data-redial]')) return;
    const other = row.dataset.callto; if (other) openChat(chatKeyFor('private', roomOf(ME, other)));
  });
  qsa('[data-redial]', E.list).forEach(b => b.onclick = (ev) => { ev.stopPropagation(); const other = b.dataset.redial; if (other) startCall(other); });
  LS.set('wa_callsSeen_' + ME, now());
  renderRail();
}

/* ═══════════════════════════════════════════════════════════════════
   قائمة الحالات
   ═══════════════════════════════════════════════════════════════════ */
function liveStatuses() {
  const out = {};
  Object.keys(S.statuses).forEach(u => { const st = S.statuses[u]; if (st && st.text && (now() - (st.ts || 0)) < DAY) out[u] = st; });
  return out;
}
function renderStatusList() {
  const mine = liveStatuses()[ME];
  const others = Object.keys(liveStatuses()).filter(u => u !== ME);
  let html = listHeader(t('status'), `<button class="wa-icon-btn" data-act="addstatus" title="${t('newStatus')}"></button>`);
  html += `<div class="wa-chats">`;
  html += `<div class="wa-chat-item" data-st="me">
    <div class="wa-avatar" style="${mine ? '' : 'background:var(--wa-hover);color:var(--wa-accent-2)'}">${mine ? avatarInner(me, 48) : '＋'}</div>
    <div class="wa-chat-mid"><div class="wa-chat-name">${t('myStatus')}</div>
      <div class="wa-chat-preview">${mine ? h(fmtListTime(mine.ts)) : t('addStatus')}</div></div></div>`;
  if (!others.length) html += `<div class="wa-chat-empty">${t('noStatus')}</div>`;
  else html += others.map(u => {
    const st = liveStatuses()[u];
    return `<div class="wa-chat-item" data-st="${h(u)}">
      <div class="wa-avatar" style="box-shadow:0 0 0 2px var(--wa-accent-2)">${avatarInner(u, 48)}</div>
      <div class="wa-chat-mid"><div class="wa-chat-name">${h(u)}</div>
        <div class="wa-chat-preview">${h(fmtListTime(st.ts))}</div></div></div>`;
  }).join('');
  html += `</div>`;
  E.list.innerHTML = html;
  const add = qs('[data-act="addstatus"]', E.list); if (add) add.onclick = () => modalStatusCompose();
  qsa('[data-st]', E.list).forEach(row => row.onclick = () => openStatusViewer(row.dataset.st === 'me' ? ME : row.dataset.st));
  LS.set('wa_statusSeen_' + ME, now());
  renderRail();
}

/* ═══════════════════════════════════════════════════════════════════
   قائمة المجموعات/المجتمعات
   ═══════════════════════════════════════════════════════════════════ */
function renderGroupsList() {
  const mine = Object.keys(S.groups).filter(gid => { const g = S.groups[gid] || {}; return g.members && (g.members[ME] || g.owner === ME); });
  let html = listHeader(t('groups'), `<button class="wa-icon-btn" data-act="newgroup" title="${t('newGroup')}"></button>`);
  html += listSearch(t('searchAll'), 'waListSearch');
  html += `<div class="wa-chats">`;
  const q = S.listSearch.toLowerCase();
  const rows = mine.map(gid => ({ gid, g: S.groups[gid] })).filter(r => !q || (r.g.name || '').toLowerCase().includes(q));
  if (!rows.length) html += `<div class="wa-chat-empty">${t('noGroups')}</div>`;
  else html += rows.map(r => {
    const ck = chatKeyFor('group', r.gid);
    const cnt = r.g.members ? Object.keys(r.g.members).length : 1;
    const last = lastMsgOf(ck);
    return `<div class="wa-chat-item" data-ck="${h(ck)}" data-wa-menu="chatitem">
      <div class="wa-avatar">${avatarInner(null, 48)}</div>
      <div class="wa-chat-mid">
        <div class="wa-chat-top"><span class="wa-chat-name">${h(r.g.name || 'Group')}</span><span class="wa-chat-time">${fmtListTime(last ? last.time : r.g.created)}</span></div>
        <div class="wa-chat-bottom"><span class="wa-chat-preview">${h(previewText(last))}</span>
          ${unreadOf(ck) ? `<span class="wa-chat-unread">${unreadOf(ck)}</span>` : ''}</div>
      </div></div>`;
  }).join('');
  html += `</div>`;
  E.list.innerHTML = html;
  const ng = qs('[data-act="newgroup"]', E.list); if (ng) ng.onclick = () => modalNewGroup();
  const si = $id('waListSearch');
  if (si) si.oninput = () => { S.listSearch = si.value; renderGroupsList(); };
  qsa('[data-ck]', E.list).forEach(row => row.onclick = () => openChat(row.dataset.ck));
}

/* ═══════════════════════════════════════════════════════════════════
   الأفاتار
   ═══════════════════════════════════════════════════════════════════ */
function avatarInner(u, size) {
  const pic = u ? userPic(u) : userPic(me);
  if (pic) return `<img src="${h(pic)}" alt="">`;
  return h(((u || me || '?')[0] || '?').toUpperCase());
}

/* ═══════════════════════════════════════════════════════════════════
   فتح محادثة + الهيدر
   ═══════════════════════════════════════════════════════════════════ */
async function openChat(ck) {
  if (S.selectingChats) exitSelectChats();
  S.active = ck;
  S.chatSearch = '';
  S.reply = null;
  S.selecting = false; S.selected.clear();
  exitSelectChats();
  E.chat.classList.remove('hidden-pane');
  if (window.innerWidth <= 900) E.list.classList.add('hidden');
  const p = parseKey(ck);
  let name = t('globalChatName');
  if (p.kind === 'private') {
    name = p.other;
    ensureChat(ck, { kind: 'private', roomId: p.roomId, other: p.other });
    const bsnap = await get(ref(db, 'wa_blocks/' + p.other + '/' + ME));
    S.blockedMe = S.blockedMe || {}; S.blockedMe[p.other] = !!bsnap.val();
  } else if (p.kind === 'group') {
    const g = S.groups[p.gid] || {};
    name = g.name || ('#' + p.gid.slice(0, 6));
    ensureChat(ck, { kind: 'group', gid: p.gid, name });
  } else ensureChat('global', { kind: 'global' });
  subscribeChat(ck);
  subscribeMeta(ck);
  subscribeTyping(ck);
  markSeen(ck);
  applyThemeToDom(ck);
  renderHeader();
  renderMessages();
  renderInputBar();
  if (window.innerWidth <= 900) E.chat.classList.remove('hidden-pane');
}

function closeChatPane() { E.chat.classList.add('hidden-pane'); E.list.classList.remove('hidden'); }

function chatName(ck) {
  const p = parseKey(ck);
  if (p.kind === 'global') return t('globalChatName');
  if (p.kind === 'private') return p.other;
  return ((S.groups[p.gid] || {}).name) || ('#' + p.gid.slice(0, 6));
}

function renderHeader() {
  const ck = S.active; if (!ck || !E.header) return;
  const p = parseKey(ck);
  const typingUsers = Object.keys((S.typing[ck] || {})).filter(u => u !== ME && S.typing[ck][u]);
  let sub = '', avU = null;
  if (p.kind === 'global') { const on = Object.keys(S.presence).filter(u => isOnline(u)).length; sub = on ? `${on} ${t('online')}` : t('onlineNone'); avU = null; }
  else if (p.kind === 'private') {
    avU = p.other;
    if (typingUsers.length) sub = `<span class="typing">${t('typing')}</span>`;
    else if (isOnline(p.other)) sub = `<span class="online">${t('online')}</span>`;
    else {
      const ps = S.presence[p.other];
      sub = ps && ps.last_seen ? `${t('offline')} ${fmtListTime(ps.last_seen)}` : '';
    }
  } else {
    const g = S.groups[p.gid] || {};
    const members = g.members ? Object.keys(g.members) : [];
    sub = typingUsers.length ? `<span class="typing">${h(typingUsers[0])} ${t('typing')}</span>` : `${members.length + 1} ${t('membersP')}`;
  }
  const blocked = p.kind === 'private' && (S.blockedMe[p.other] || S.blocks[p.other]);
  E.header.innerHTML = `
    <button class="wa-icon-btn wa-back-btn" data-act="back"></button>
    <div class="wa-avatar sm">${avatarInner(avU, 38)}<span class="wa-presence-dot ${p.kind === 'private' && avU && isOnline(avU) ? 'on' : ''}"></span></div>
    <div class="wa-chat-head-info" data-act="info">
      <div class="wa-chat-head-name">${h(chatName(ck))}${p.kind === 'private' && avU && isVerified(avU) ? ' ✓' : ''}</div>
      <div class="wa-chat-head-sub">${sub || (avU ? h(userRank(avU).text) : '')}</div>
    </div>
    ${blocked ? `<span style="color:var(--wa-text-2);font-size:11px">${ICO('ban')}</span>` : ''}
    ${p.kind === 'private' ? `<button class="wa-icon-btn" data-act="call" title="${t('callVoice')}"></button>` : ''}
    ${p.kind === 'group' ? `<button class="wa-icon-btn" data-act="gcall" title="${t('groupCallTitle')}"></button>` : ''}
    <button class="wa-icon-btn" data-act="search" title="${t('searchIn')}"></button>
    <button class="wa-icon-btn" data-act="menu" data-wa-menu="hdr" title="">⋮</button>`;

  qs('[data-act="back"]', E.header).onclick = closeChatPane;
  qs('[data-act="info"]', E.header).onclick = (ev) => { if (p.kind === 'group') modalGroupInfo(); else modalContactInfo(); };
  const callBtn = qs('[data-act="call"]', E.header); if (callBtn) callBtn.onclick = () => p.kind === 'private' ? startCall(p.other) : toast(t('callSelf'));
  const gCallBtn = qs('[data-act="gcall"]', E.header); if (gCallBtn) gCallBtn.onclick = () => startGroupCall(p.gid);
  qs('[data-act="search"]', E.header).onclick = () => { S.chatSearch = S.chatSearch ? '' : (S.chatSearch || ' '); if (S.chatSearch) { const q = prompt(t('searchMsgs')); S.chatSearch = (q === null) ? '' : q; } renderMessages(); };
  qs('[data-act="menu"]', E.header).onclick = (ev) => { const r = ev.currentTarget.getBoundingClientRect(); headerMenu(ck, r.left, r.bottom + 6); };
}

function headerMenu(ck, x, y) {
  const p = parseKey(ck);
  const items = [];
  if (p.kind !== 'group') items.push({ icon: '', label: p.kind === 'group' ? t('groupInfo') : t('contactInfo'), action: () => p.kind === 'group' ? modalGroupInfo() : modalContactInfo() });
  else items.push({ icon: '', label: t('groupInfo'), action: () => modalGroupInfo() });
  items.push(
    { icon: '', label: t('searchIn'), action: () => { const q = prompt(t('searchMsgs')); if (q !== null) { S.chatSearch = q; renderMessages(); } } },
    { icon: '', label: t('selectMsgs'), action: () => enterSelectMsgs() },
    '-',
    { icon: '', label: mutedFor(ck) ? t('unmute') : t('mute'), action: () => { setMuted(ck, !mutedFor(ck)); toast(mutedFor(ck) ? t('mutedChat') : t('unmutedChat')); renderList(); } }
  );
  if (p.kind !== 'global') items.push({ icon: '', label: t('disappear'), action: () => modalDisappearing(ck) });
  items.push(
    { icon: '', label: t('theme'), action: () => modalChatTheme(ck) },
    { icon: favFor(ck) ? '☆' : '', label: favFor(ck) ? t('unfav') : t('fav'), action: () => { setFav(ck, !favFor(ck)); renderList(); toast(favFor(ck) ? t('favAdd') : t('favRemove')); } },
    { icon: '', label: t('exportChat'), action: () => exportChat(ck) },
    '-',
    { icon: '', label: t('clearChat'), danger: true, action: () => clearChat(ck) }
  );
  if (p.kind === 'private') {
    items.push({ icon: '', label: S.blocks[p.other] ? t('unblock') : t('block'), danger: !S.blocks[p.other], action: () => toggleBlock(p.other) });
    items.push({ icon: '', label: t('callLink'), action: () => sendCallLink() });
    items.push({ icon: '', label: t('report'), danger: true, action: () => reportChat(ck, p.other) });
  } else if (p.kind !== 'global') items.push({ icon: '', label: t('report'), danger: true, action: () => reportChat(ck, chatName(ck)) });
  openMenu(items, x, y);
}

/* ═══════════════════════════════════════════════════════════════════
   عرض الرسايل
   ═══════════════════════════════════════════════════════════════════ */
function myMsgRead(ck, m) {
  const meta = S.meta[ck] || {};
  const lr = meta.lastRead || {};
  const p = parseKey(ck);
  if (p.kind === 'private') return (lr[p.other] || 0) >= (m.time || 0);
  return Object.keys(lr).some(u => u !== ME && (lr[u] || 0) >= (m.time || 0));
}

function visibleMsgs(ck) {
  const meta = S.meta[ck] || {};
  const ttl = meta.ttl || 0;
  const hidden = new Set(hiddenFor(ck));
  return (S.msgs[ck] || []).filter(m => {
    if (hidden.has(m.id)) return false;
    if (ttl && (now() - (m.time || 0)) > ttl) return false;
    return true;
  });
}

function renderMessages() {
  const ck = S.active; if (!ck || !E.messages) return;
  const ckTheme = themeFor(ck);
  const msgs = visibleMsgs(ck);
  const q = (S.chatSearch || '').toLowerCase().trim();
  const shown = q ? msgs.filter(m => (m.text || '').toLowerCase().includes(q)) : msgs;
  const meta = S.meta[ck] || {};
  const pinned = meta.pinned;

  const kind = parseKey(ck).kind;
  let html = `<div class="wa-encryption">${kind === 'global' ? t('encGlobal') : t('enc')}</div>`;
  if (meta.ttl) html += `<div class="wa-encryption">${t('disappearOn')}</div>`;
  let lastDay = '';
  shown.forEach(m => {
    if (m.deleted) { /* keep rendering placeholder */ }
    const day = fmtDay(m.time);
    if (day !== lastDay) { html += `<div class="wa-date-sep">${h(day)}</div>`; lastDay = day; }
    html += msgBubbleHTML(ck, m, q);
  });
  if (!shown.length) html += `<div class="wa-chat-empty" style="margin-top:30vh">${q ? t('noUsers') : t('noMsgs')}</div>`;

  E.messages.innerHTML = html;
  // pinned banner
  if (pinned && pinned.id) {
    E.pinned.style.display = 'flex';
    E.pinned.innerHTML = `<span class="wa-pinned-ico">${ICO('arrow-up')}</span><span class="wa-pinned-text"><b>${h(pinned.sender)}:</b> ${h((pinned.text || '').slice(0, 80))}</span><button class="wa-icon-btn" data-act="unpin">✖</button>`;
    E.pinned.onclick = () => { const el = qs(`[data-mid="${h(pinned.id)}"]`, E.messages); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 600); } };
    const up = qs('[data-act="unpin"]', E.pinned);
    if (up) up.onclick = (ev) => { ev.stopPropagation(); set(ref(db, roomPathFor(ck).meta + '/pinned'), null); };
  } else E.pinned.style.display = 'none';

  // wire bubbles
  qsa('[data-mid]', E.messages).forEach(el => {
    const mid = el.dataset.mid;
    el.onclick = (ev) => {
      // تفاعلات الوسائط
      if (ev.target.closest('[data-photo]')) { ev.stopPropagation(); openPhotoView(ev.target.closest('[data-photo]').src); return; }
      if (ev.target.closest('[data-audio]')) { ev.stopPropagation(); toggleVoicePlay(el, mid); return; }
      if (ev.target.closest('[data-vote]')) { ev.stopPropagation(); const o = ev.target.closest('[data-vote]'); castVote(mid, Number(o.dataset.oi)); return; }
      if (ev.target.closest('[data-rsvp]')) { ev.stopPropagation(); toggleRSVP(mid); return; }
      if (ev.target.closest('[data-joincall]')) { ev.stopPropagation(); const tgt = ev.target.closest('[data-joincall]').dataset.joincall; if (tgt) { openChat(chatKeyFor('private', roomOf(ME, tgt))); startCall(tgt); } return; }
      if (ev.target.closest('[data-opencontact]')) { ev.stopPropagation(); const u = ev.target.closest('[data-opencontact]').dataset.opencontact; location.href = 'profile.html?u=' + encodeURIComponent(u); return; }
      if (ev.target.closest('[data-dlm]')) { ev.stopPropagation(); const m = (S.msgs[ck] || []).find(v => v.id === mid); if (m) downloadMedia(m); return; }
      if (ev.target.closest('video')) { ev.stopPropagation(); return; }
      if (S.selecting) { toggleSelect(mid); return; }
      if (ev.target.closest('.wa-quote')) { const qid = el.dataset.quoteid; if (qid) { const t2 = qs(`[data-mid="${h(qid)}"]`, E.messages); if (t2) { t2.scrollIntoView({ block: 'center' }); t2.classList.add('pulse'); setTimeout(() => t2.classList.remove('pulse'), 600); } } return; }
      if (ev.target.closest('.wa-msg-reactions')) return;
      msgContextMenu(ck, mid, ev.clientX, ev.clientY);
    };
    el.oncontextmenu = (ev) => { ev.preventDefault(); showReactBar(mid, ev.clientX, ev.clientY); };
  });

  if (!S.keepScroll) E.messages.scrollTop = E.messages.scrollHeight;
  S.keepScroll = false;
  if (q) {
    const first = qs('[data-mid]', E.messages);
    if (first) first.scrollIntoView({ block: 'center' });
  }
}

function msgBubbleHTML(ck, m, q) {
  const p = parseKey(ck);
  const mine = isMe(m.sender);
  const cls = mine ? 'me' : 'them';
  const official = p.kind === 'global' && isOfficialSender(m.sender);
  const showSender = !mine && (p.kind !== 'private');
  const reactions = Object.entries(m.reactions || {});
  const starred = isStarred(ck, m.id);
  const meta = S.meta[ck] || {};
  const isPinned = meta.pinned && meta.pinned.id === m.id;
  const sel = S.selected.has(m.id) ? 'checked' : '';
  const hl = (txt) => q && txt ? h(txt).replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark style="background:#ffd54f;color:#111">$1</mark>') : h(txt || '');
  const ticks = mine && !official ? `<span class="wa-ticks ${myMsgRead(ck, m) ? 'read' : ''}">✓✓</span>` : '';
  const senderColor = p.kind === 'global' ? '#ffd54f' : 'var(--wa-accent-2)';
  const bodyHTML = typeBodyHTML(ck, m, hl);
  const stickerCls = m.type === 'sticker' ? ' wa-msg-sticker' : '';
  return `<div class="wa-msg-row ${cls} ${reactions.length ? 'has-reaction' : ''}" data-mid="${h(m.id)}" data-quoteid="${h((m.replyTo || {}).id || '')}" data-mtype="${h(m.type || 'text')}">
    <span class="wa-msg-check ${sel}" data-mcheck="${h(m.id)}">✓</span>
    <div class="wa-msg${stickerCls}" style="${official ? 'border:1px solid rgba(255,215,0,0.4)' : ''}">
      ${showSender ? `<div class="wa-msg-sender" style="color:${official ? '#ffd54f' : senderColor}">${h(m.sender)}${isVerified(m.sender) ? ' ✓' : ''}</div>` : ''}
      ${m.forwarded ? `<div class="wa-msg-forwarded">${t('forward')}</div>` : ''}
      ${m.replyTo ? `<div class="wa-quote" data-quote="${h((m.replyTo || {}).id || '')}"><div class="wa-quote-name">${h(m.replyTo.sender)}</div><div class="wa-quote-text">${h((m.replyTo.text || '').slice(0, 90))}</div></div>` : ''}
      ${bodyHTML}
      <div class="wa-msg-meta">${isPinned ? ICO('arrow-up') : ''}${starred ? '<span class="wa-msg-star">' + ICO('star') + '</span>' : ''}${fmtTime(m.time)}${ticks}</div>
      ${reactions.length ? `<div class="wa-msg-reactions">${reactions.map(([u, e]) => `<span class="wa-react-chip" data-react="${h(m.id)}" data-emoji="${h(e)}" title="${h(u)}">${e}</span>`).join('')}</div>` : ''}
    </div>
  </div>`;
}

function typeBodyHTML(ck, m, hl) {
  if (m.deleted) return `<div class="wa-msg-body"><i style="opacity:.6">${t('msgDeleted')}</i></div>`;
  const cap = m.text ? `<div class="wa-msg-caption">${hl(m.text)}</div>` : '';
  switch (m.type) {
    case 'photo':
      return `<div class="wa-msg-photo"><img src="${h(m.data)}" data-photo alt="">${cap}</div>`;
    case 'gif':
      return `<div class="wa-msg-photo"><img src="${h(m.data)}" class="wa-gif" data-photo alt="GIF">${cap}</div>`;
    case 'sticker':
      if (m.mime === 'emoji') return `<div style="font-size:60px;line-height:1">${h(m.data)}</div>`;
      return `<div class="wa-msg-sticker-in"><img src="${h(m.data)}" style="width:130px;height:130px;object-fit:contain;display:block" data-photo>${cap}</div>`;
    case 'video':
      return `<div class="wa-msg-video"><video src="${h(m.data)}" controls preload="metadata"></video>${cap}</div>`;
    case 'audio':
      return `<div class="wa-msg-body"><div class="wa-voice"><button class="wa-voice-play" data-audio="${h(m.id)}">▶</button><audio src="${h(m.data)}" preload="metadata" data-ael="${h(m.id)}"></audio><span class="wa-voice-dur">${m.dur ? fmtDur(m.dur) : ''}</span></div>${cap}</div>`;
    case 'voice': {
      const wave = Array.isArray(m.wave) && m.wave.length ? m.wave : Array.from({ length: 40 }, () => 4 + Math.round(Math.random() * 20));
      return `<div class="wa-msg-body"><div class="wa-voice">
        <button class="wa-voice-play" data-audio="${h(m.id)}">▶</button>
        <audio src="${h(m.data)}" preload="metadata" data-ael="${h(m.id)}"></audio>
        <div class="wa-voice-wave" data-wave="${h(m.id)}">${wave.map(v => `<i style="height:${Math.max(3, Math.min(28, v))}px"></i>`).join('')}</div>
        <span class="wa-voice-dur" data-vdur="${h(m.id)}">${fmtDur(m.dur || 0)}</span>
      </div>${cap}</div>`;
    }
    case 'file':
      return `<div class="wa-msg-body"><div class="wa-msg-file">
        <span class="f-ico">${ICO('file')}</span>
        <span style="min-width:0"><span class="f-name">${h(m.name || t('file'))}</span><br><span class="f-size">${fmtBytes(m.size || dataURLSize(m.data || ''))}</span></span>
        <button class="wa-icon-btn f-dl" data-dlm="${h(m.id)}" title="${EN() ? 'Download' : 'تنزيل'}">${ICO('arrow-down')}</button>
      </div>${cap}</div>`;
    case 'contact':
      return `<div class="wa-msg-body"><div class="wa-msg-contact" data-opencontact="${h(m.text || '')}" style="cursor:pointer">
        <div class="wa-avatar">${avatarInner(m.text || '', 42)}</div>
        <div><div class="c-name">${h(m.text || '')} ${isVerified(m.text) ? '✓' : ''}</div><div class="c-sub">${h(userRank(m.text).text)}</div></div>
        <span style="margin-inline-start:auto">${ICO('user')}</span>
      </div></div>`;
    case 'poll': {
      const opts = m.pollOptions || [];
      const votes = m.votes || {};
      const total = Object.keys(votes).length;
      return `<div class="wa-msg-body"><div class="wa-msg-poll">
        <div class="wa-poll-q">${hl(m.text)}</div>
        ${opts.map((o, i) => {
        const cnt = Object.values(votes).filter(v => v === i).length;
        const pct = total ? Math.round(cnt * 100 / total) : 0;
        const mineOpt = votes[ME] === i;
        return `<div class="wa-poll-opt ${mineOpt ? 'mine' : ''}" data-vote="${h(m.id)}" data-oi="${i}">
            <span class="bar" style="width:${pct}%"></span><span class="txt">${hl(o)}</span><span class="cnt">${cnt}</span>
          </div>`;
      }).join('')}
        <div class="wa-poll-meta">${total ? total + ' ' + t('votes') : h(t('voteTap'))}</div>
      </div>${cap}</div>`;
    }
    case 'event': {
      const d = new Date(m.eventAt || now());
      const going = m.going || {};
      const iGo = !!going[ME];
      return `<div class="wa-msg-body"><div class="wa-msg-event">
        <div class="wa-event-head">
          <div class="wa-event-date"><b>${d.getDate()}</b><span>${d.toLocaleDateString(EN() ? 'en-US' : 'ar-EG', { month: 'short' })}</span></div>
          <div style="min-width:0"><div class="wa-event-title">${hl(m.text)}</div>
            <div class="wa-event-when">${d.toLocaleString(EN() ? 'en-US' : 'ar-EG', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div></div>
        </div>
        <button class="wa-event-rsvp ${iGo ? 'going' : ''}" data-rsvp="${h(m.id)}">${iGo ? t('going') : t('notGoing')}</button>
        <div class="wa-event-cnt">${Object.keys(going).length} ${t('goingCnt')}</div>
      </div></div>`;
    }
    case 'call_link':
      return `<div class="wa-msg-body"><div style="text-align:center;padding:2px 0"><div style="font-weight:900;margin-top:2px">${hl(m.text || t('callVoice'))}</div>
        <button class="wa-msg-callbtn" data-joincall="${h(m.target || '')}">${t('joinCall')}</button></div></div>`;
    default: {
      return `<div class="wa-msg-body">${hl(m.text)}</div>`;
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════
   قائمة الرسالة + شريط التفاعلات
   ═══════════════════════════════════════════════════════════════════ */
function msgContextMenu(ck, mid, x, y) {
  const m = (S.msgs[ck] || []).find(v => v.id === mid); if (!m) return;
  const mine = isMe(m.sender);
  const p = parseKey(ck);
  const official = p.kind === 'global' && isOfficialSender(m.sender);
  const isMedia = m.type && m.type !== 'text';
  const items = [
    { icon: '', label: t('msgInfo'), action: () => modalMsgInfo(ck, m) },
    { icon: '', label: t('reply'), action: () => setReply(m) },
    isMedia
      ? { icon: '', label: EN() ? 'Download' : 'تنزيل', action: () => downloadMedia(m) }
      : { icon: '', label: t('copy'), action: () => { navigator.clipboard.writeText(m.text || '').catch(() => {}); toast(t('copied')); } },
    { icon: '', label: t('react'), action: () => showReactBar(mid, x, y) },
    { icon: '', label: t('forward'), action: () => modalForward(ck, m) },
    { icon: '', label: (S.meta[ck] || {}).pinned && S.meta[ck].pinned.id === mid ? t('unpin') : t('pin'), action: () => togglePin(ck, m) },
    { icon: isStarred(ck, mid) ? '☆' : '', label: isStarred(ck, mid) ? t('unstar') : t('star'), action: () => { setStar(ck, mid, isStarred(ck, mid) ? null : { text: previewText(m), sender: m.sender, time: m.time }); renderMessages(); toast(isStarred(ck, mid) ? t('star') : t('unstar')); } }
  ];
  if (!official && (mine || p.kind !== 'global')) {
    items.push('-');
    if (mine) items.push({ icon: '', label: t('deleted4all'), danger: true, action: () => deleteForAll(ck, m) });
    items.push({ icon: '', label: t('delMine'), danger: true, action: () => { hideMsg(ck, mid); renderMessages(); renderList(); } });
  }
  openMenu(items, x, y);
}

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
function showReactBar(mid, x, y) {
  closeMenus();
  const bar = document.createElement('div');
  bar.className = 'wa-react-bar show';
  bar.innerHTML = QUICK_REACTIONS.map(e => `<button class="wa-react-btn" data-e="${e}">${e}</button>`).join('') + `<span class="wa-react-more">${ICO('plus')}</span>`;
  document.body.appendChild(bar);
  const r = bar.getBoundingClientRect();
  let left = Math.min(Math.max(8, x - r.width / 2), innerWidth - r.width - 8);
  bar.style.left = left + 'px';
  bar.style.top = Math.max(8, y - r.height - 46) + 'px';
  qsa('[data-e]', bar).forEach(b => b.onclick = () => { toggleReaction(S.active, mid, b.dataset.e); closeMenus(); });
  qs('.wa-react-more', bar).onclick = () => { closeMenus(); modalEmojiPick(e => { toggleReaction(S.active, mid, e); }); };
}

async function toggleReaction(ck, mid, emoji) {
  const p = roomPathFor(ck);
  const m = (S.msgs[ck] || []).find(v => v.id === mid); if (!m) return;
  const cur = (m.reactions || {})[ME];
  const next = cur === emoji ? null : emoji;
  pop(next ? 880 : 520);
  try { await set(ref(db, p.msgs + '/' + mid + '/reactions/' + ME), next); } catch (e) { }
}

function setReply(m) {
  S.reply = { id: m.id, sender: m.sender, text: (m.text || '').slice(0, 140) };
  E.replyBox.classList.add('show');
  E.replyBox.innerHTML = `<div class="wa-quote"><div class="wa-quote-name">${h(S.reply.sender)}</div><div class="wa-quote-text">${h(S.reply.text)}</div></div><span class="wa-reply-close">✖</span>`;
  qs('.wa-reply-close', E.replyBox).onclick = () => { S.reply = null; E.replyBox.classList.remove('show'); };
  qs('textarea', E.inputBar).focus();
}

function downloadMsg(m) {
  const blob = new Blob([m.text || ''], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'message_' + (m.id || 'txt') + '.txt';
  a.click(); URL.revokeObjectURL(a.href);
}

/* ── وسائط ── */
function downloadMedia(m) {
  if (!m || !m.data) return downloadMsg(m);
  const a = document.createElement('a');
  a.href = m.data;
  const ext = (m.mime || '').split('/')[1] || 'bin';
  a.download = (m.name || (m.type + '_' + (m.id || 'file').slice(0, 8) + '.' + ext)).replace(/[\\/:*?"<>|]/g, '_');
  a.click();
}

function openPhotoView(src) {
  let v = qs('.wa-photo-view');
  if (!v) {
    v = document.createElement('div');
    v.className = 'wa-photo-view';
    v.innerHTML = `<span class="pv-close">✖</span><img alt="">`;
    document.body.appendChild(v);
    v.onclick = () => v.classList.remove('show');
  }
  qs('img', v).src = src;
  v.classList.add('show');
}

function toggleVoicePlay(el, mid) {
  const audio = qs(`audio[data-ael="${CSS.escape(mid)}"]`, el);
  const btn = qs(`[data-audio="${CSS.escape(mid)}"]`, el);
  if (!audio || !btn) return;
  qsa('audio', E.messages).forEach(a => { if (a !== audio) a.pause(); });
  if (audio.paused) {
    audio.play().catch(() => { });
    btn.textContent = '⏸';
  } else {
    audio.pause();
    btn.textContent = '▶';
  }
  const waveEl = qs(`[data-wave="${CSS.escape(mid)}"]`, el);
  const durEl = qs(`[data-vdur="${CSS.escape(mid)}"]`, el);
  const update = () => {
    const pct = audio.duration ? audio.currentTime / audio.duration : 0;
    if (waveEl) {
      const bars = qsa('i', waveEl);
      bars.forEach((b, i) => b.classList.toggle('played', i / bars.length <= pct));
    }
    if (durEl && audio.duration) durEl.textContent = fmtDur(audio.duration - audio.currentTime);
  };
  audio.ontimeupdate = update;
  audio.onended = () => { btn.textContent = '▶'; if (waveEl) qsa('i', waveEl).forEach(b => b.classList.remove('played')); if (durEl) durEl.textContent = fmtDur(Math.round(audio.duration || 0)); };
}

async function castVote(mid, oi) {
  const m = (S.msgs[S.active] || []).find(v => v.id === mid); if (!m) return;
  const votes = { ...(m.votes || {}) };
  votes[ME] = votes[ME] === oi ? null : oi;
  if (votes[ME] === null) delete votes[ME];
  pop(700, 0.06);
  await set(ref(db, roomPathFor(S.active).msgs + '/' + mid + '/votes'), votes).catch(() => { });
}

async function toggleRSVP(mid) {
  const m = (S.msgs[S.active] || []).find(v => v.id === mid); if (!m) return;
  const going = { ...(m.going || {}) };
  if (going[ME]) delete going[ME]; else going[ME] = true;
  pop(700, 0.06);
  await set(ref(db, roomPathFor(S.active).msgs + '/' + mid + '/going'), going).catch(() => { });
}

async function deleteForAll(ck, m) {
  const p = roomPathFor(ck);
  try { await update(ref(db, p.msgs + '/' + m.id), { deleted: true, text: '' }); } catch (e) { }
  renderList();
}

async function togglePin(ck, m) {
  const meta = S.meta[ck] || {};
  const mp = roomPathFor(ck).meta;
  if (meta.pinned && meta.pinned.id === m.id) { await set(ref(db, mp + '/pinned'), null); toast(t('unpin')); }
  else {
    if (meta.pinned) toast(t('pinLimit'));
    await set(ref(db, mp + '/pinned'), { id: m.id, sender: m.sender, text: (m.text || '').slice(0, 120) });
    toast(t('pin'));
  }
  renderMessages();
}

/* ═══════════════════════════════════════════════════════════════════
   وضع تحديد الرسايل
   ═══════════════════════════════════════════════════════════════════ */
function enterSelectMsgs() {
  S.selecting = true; S.selected.clear();
  E.chat.classList.add('selecting');
  renderSelectBar(); renderMessages();
}
function exitSelectMsgs() {
  S.selecting = false; S.selected.clear();
  E.chat.classList.remove('selecting');
  renderSelectBar(); renderMessages();
}
function toggleSelect(mid) {
  if (S.selected.has(mid)) S.selected.delete(mid); else S.selected.add(mid);
  renderSelectBar();
  const el = qs(`[data-mcheck="${h(mid)}"]`, E.messages);
  if (el) el.classList.toggle('checked', S.selected.has(mid));
}
function renderSelectBar() {
  if (!S.selecting) { E.selectBar.innerHTML = ''; return; }
  E.selectBar.innerHTML = `
    <button class="wa-icon-btn" data-act="selclose">${ICO('arrow')}</button>
    <span class="wa-select-count">${S.selected.size}</span>
    <button class="wa-icon-btn" data-act="selstar" title="${t('selStar')}">${ICO('star')}</button>
    <button class="wa-icon-btn" data-act="selfwd" title="${t('selForward')}">${ICO('share')}</button>
    <button class="wa-icon-btn" data-act="seldel" title="${t('selDelete')}">${ICO('trash')}</button>`;
  qs('[data-act="selclose"]', E.selectBar).onclick = exitSelectMsgs;
  qs('[data-act="selstar"]', E.selectBar).onclick = () => { S.selected.forEach(mid => { const m = (S.msgs[S.active] || []).find(v => v.id === mid); if (m && !isStarred(S.active, mid)) setStar(S.active, mid, { text: m.text, sender: m.sender, time: m.time }); }); exitSelectMsgs(); renderMessages(); };
  qs('[data-act="selfwd"]', E.selectBar).onclick = () => { modalForward(S.active, null, [...S.selected]); };
  qs('[data-act="seldel"]', E.selectBar).onclick = async () => {
    if (!S.selected.size) return;
    if (!confirm(t('deleteConfirm'))) return;
    for (const mid of S.selected) {
      const m = (S.msgs[S.active] || []).find(v => v.id === mid); if (!m) continue;
      if (isMe(m.sender)) await update(ref(db, roomPathFor(S.active).msgs + '/' + mid), { deleted: true, text: '' }).catch(() => { });
      hideMsg(S.active, mid);
    }
    exitSelectMsgs(); renderMessages(); renderList();
  };
}

/* ═══════════════════════════════════════════════════════════════════
   شريط الكتابة + الإرسال + الوسائط
   ═══════════════════════════════════════════════════════════════════ */
function renderInputBar() {
  const ck = S.active;
  const p = parseKey(ck);
  const blocked = p.kind === 'private' && (S.blockedMe[p.other] || S.blocks[p.other]);
  if (blocked) {
    E.inputBar.innerHTML = `<div style="flex:1;text-align:center;color:var(--wa-text-2);font-size:13px;padding:10px">${h(t('blockedMe'))}</div>`;
    return;
  }
  S.pending = null;
  E.inputBar.innerHTML = `
    <button class="wa-icon-btn" data-act="emoji" title="Emoji"></button>
    <button class="wa-icon-btn" data-act="attach" title="${h(t('attach'))}"></button>
    <textarea id="waInput" rows="1" placeholder="${h(t('typeMsg'))}"></textarea>
    <button class="wa-icon-btn" data-act="mic" title="${h(t('voiceMsg'))}"></button>
    <button class="wa-send-btn" data-act="send" title="➤">➤</button>`;
  const ta = qs('textarea', E.inputBar);
  ta.oninput = () => {
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px';
    sendTyping(ck, true);
  };
  ta.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); sendMessage(); } };
  qs('[data-act="send"]', E.inputBar).onclick = sendMessage;
  qs('[data-act="emoji"]', E.inputBar).onclick = (ev) => { closePanels(); openPicker(ev.currentTarget.getBoundingClientRect()); };
  qs('[data-act="attach"]', E.inputBar).onclick = (ev) => { closePanels(); openAttachMenu(ev.currentTarget.getBoundingClientRect()); };
  qs('[data-act="mic"]', E.inputBar).onclick = () => startVoiceRecording();
  if (window.innerWidth > 900) ta.focus();
}

function closePanels() { qsa('.wa-picker, .wa-attach-menu').forEach(x => x.remove()); }

/* ── إرسال عام (نص/وسائط) ── */
async function sendRaw(msg) {
  const ck = S.active; if (!ck) return;
  const p = parseKey(ck);
  if (p.kind === 'private' && S.blocks[p.other]) { toast(t('blockedYou'), 'error'); return; }
  msg.sender = me; msg.time = now();
  if (S.reply) { msg.replyTo = { id: S.reply.id, sender: S.reply.sender, text: S.reply.text }; S.reply = null; E.replyBox.classList.remove('show'); }
  S.keepScroll = true;
  try {
    await push(ref(db, roomPathFor(ck).msgs), msg);
    pop(660);
    writeSeen(ck, msg.time);
  } catch (e) { toast((e.message || e), 'error'); }
  sendTypingStop(ck);
}

async function sendMessage() {
  const ta = qs('textarea', E.inputBar);
  if (S.pending) {
    const pd = S.pending;
    S.pending = null;
    qs('.wa-send-preview', E.chat)?.classList.remove('show');
    const caption = (qs('.wa-send-preview .wa-caption', E.chat)?.value || '').trim();
    await sendRaw({ type: pd.type, text: caption, data: pd.data, name: pd.name, size: pd.size, mime: pd.mime, dur: pd.dur, wave: pd.wave });
    ta.value = '';
    return;
  }
  const text = (ta.value || '').trim();
  if (!text) return;
  ta.value = ''; ta.style.height = 'auto';
  await sendRaw({ text });
}

/* ── أدوات ملفات ── */
function fileToDataURL(f) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
}
function dataURLSize(d) { return Math.round((d.length - (d.indexOf(',') + 1)) * 0.75); }
async function compressImage(file, maxSide = 1100, quality = 0.72) {
  if (file.size < 120 * 1024) return fileToDataURL(file);
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let { width, height } = img;
    const sc = Math.min(1, maxSide / Math.max(width, height));
    width = Math.round(width * sc); height = Math.round(height * sc);
    const cv = document.createElement('canvas');
    cv.width = width; cv.height = height;
    cv.getContext('2d').drawImage(img, 0, 0, width, height);
    let out = cv.toDataURL('image/jpeg', quality);
    if (dataURLSize(out) > 900 * 1024) out = cv.toDataURL('image/jpeg', 0.5);
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function fmtBytes(n) { return n > 1024 * 1024 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }

/* ── قائمة المرفقات (+) ── */
function openAttachMenu(rect) {
  const m = document.createElement('div');
  m.className = 'wa-attach-menu show';
  m.style.insetInlineStart = 'auto';
  m.style.left = (rect.left - 60) + 'px';
  m.style.left = Math.max(8, Math.min(rect.left - 60, innerWidth - 240)) + 'px';
  const items = [
    { ico: '', label: t('photosVideos'), act: () => pickFile('photo') },
    { ico: '', label: t('document'), act: () => pickFile('doc') },
    { ico: '', label: t('audio'), act: () => pickFile('audio') },
    { ico: '', label: t('contact'), act: () => modalPickContact() },
    { ico: '', label: t('poll'), act: () => modalPoll() },
    { ico: '', label: t('event'), act: () => modalEvent() }
  ];
  m.innerHTML = items.map((it, i) => `<button class="wa-attach-item" data-i="${i}"><span class="ico">${it.ico}</span>${h(it.label)}</button>`).join('');
  document.body.appendChild(m);
  qsa('[data-i]', m).forEach(b => b.onclick = () => { closePanels(); items[Number(b.dataset.i)].act(); });
  setTimeout(() => {
    const closer = (ev) => { if (!ev.target.closest('.wa-attach-menu')) { m.remove(); document.removeEventListener('click', closer, true); } };
    document.addEventListener('click', closer, true);
  }, 10);
}

let fileInput = null;
function pickFile(kind) {
  if (!fileInput) {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
  }
  fileInput.accept = kind === 'photo' ? 'image/*,video/*' : kind === 'audio' ? 'audio/*' : '*/*';
  fileInput.value = '';
  fileInput.onchange = async () => {
    const f = fileInput.files[0];
    if (!f) return;
    if (kind === 'photo') {
      if (f.type.startsWith('image/')) {
        const data = await compressImage(f);
        showPending({ type: 'photo', data, name: f.name, size: dataURLSize(data), mime: 'image/jpeg' });
      } else if (f.type.startsWith('video/')) {
        if (f.size > 2.5 * 1024 * 1024) return toast(t('fileTooBig'), 'error');
        const data = await fileToDataURL(f);
        showPending({ type: 'video', data, name: f.name, size: f.size, mime: f.type });
      }
    } else {
      if (f.size > 2.5 * 1024 * 1024) return toast(t('fileTooBig'), 'error');
      const data = await fileToDataURL(f);
      showPending({ type: kind === 'audio' ? 'audio' : 'file', data, name: f.name, size: f.size, mime: f.type || 'application/octet-stream' });
    }
  };
  fileInput.click();
}

function showPending(pd) {
  S.pending = pd;
  const bar = qs('.wa-send-preview', E.chat) || (() => { const d = document.createElement('div'); d.className = 'wa-send-preview'; E.chat.insertBefore(d, E.inputBar); return d; })();
  bar.classList.add('show');
  bar.innerHTML = `
    ${pd.type === 'photo' || pd.type === 'video' ? (pd.type === 'photo' ? `<img src="${h(pd.data)}">` : ICO('camera')) : pd.type === 'audio' ? ICO('volume') : ICO('file')}
    <span class="sp-name">${h(pd.name || t(pd.type))} · ${fmtBytes(pd.size || 0)}</span>
    <input class="wa-caption" placeholder="${h(t('caption'))}">
    <button class="wa-icon-btn" data-spclose>✖</button>`;
  qs('[data-spclose]', bar).onclick = () => { S.pending = null; bar.classList.remove('show'); };
  qs('.wa-caption', bar).focus();
  const sendBtn = qs('[data-act="send"]', E.inputBar);
  if (sendBtn) sendBtn.click = null;
}

/* ── تسجيل رسالة صوتية ── */
let recState = null;
async function startVoiceRecording() {
  if (recState) return;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { toast(t('micDeniedShort'), 'error'); return; }
  const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
  const mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 48000 });
  const chunks = [];
  mr.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  const t0 = now();
  recState = { mr, chunks, t0, stream, stopped: false };
  mr.start(800);

  const bar = document.createElement('div');
  bar.className = 'wa-rec-bar show';
  bar.innerHTML = `<span class="wa-rec-dot"></span><span class="wa-rec-time" data-t>0:00</span>
    <div class="wa-rec-wave">${'<i></i>'.repeat(40)}</div>
    <button class="wa-send-btn" data-send title="${h(t('stopRec'))}">➤</button>
    <button class="wa-icon-btn" data-cancel title="${h(t('cancelRec'))}">${ICO('trash')}</button>`;
  E.chat.insertBefore(bar, E.inputBar);

  // موجات حية
  let actx2 = null, analyser = null, rafId = null;
  try {
    actx2 = new (window.AudioContext || window.webkitAudioContext)();
    analyser = actx2.createAnalyser(); analyser.fftSize = 256;
    actx2.createMediaStreamSource(stream).connect(analyser);
    const bars = qsa('.wa-rec-wave i', bar);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      bars.forEach((b, i) => { const v = data[i * 4] || 0; b.style.height = Math.max(3, (v / 255) * 30) + 'px'; });
      rafId = requestAnimationFrame(tick);
    };
    tick();
  } catch (e) { }

  const timerInt = setInterval(() => {
    const el = qs('[data-t]', bar);
    if (el) el.textContent = fmtDur((now() - t0) / 1000);
    if (now() - t0 > 60000) { toast(t('recTooLong')); bar.querySelector('[data-send]').click(); }
  }, 500);

  const finish = async (send) => {
    if (recState.stopped) return;
    recState.stopped = true;
    clearInterval(timerInt); cancelAnimationFrame(rafId);
    const dur = Math.round((now() - t0) / 1000);
    await new Promise(res => { mr.onstop = res; try { mr.stop(); } catch (e) { res(); } });
    stream.getTracks().forEach(tr => tr.stop());
    bar.remove();
    const myRec = recState; recState = null;
    if (!send || dur < 1) return;
    const blob = new Blob(myRec.chunks, { type: mime });
    if (!blob.size) return;
    const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
    // عينة موجة ثابتة (40 عمود)
    const wave = [];
    for (let i = 0; i < 40; i++) wave.push(3 + Math.round(Math.random() * 22));
    await sendRaw({ type: 'voice', text: '', data, mime, size: blob.size, dur, wave });
    toast(t('voiceSent'));
  };
  qs('[data-send]', bar).onclick = () => finish(true);
  qs('[data-cancel]', bar).onclick = () => finish(false);
}

let typingTimer = null, typingOn = false;
function sendTyping(ck, on) {
  const p = roomPathFor(ck);
  const tkey = p.typing || 'typing/global';
  if (on && !typingOn) { typingOn = true; set(ref(db, tkey + '/' + ME), true).catch(() => { }); }
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => { typingOn = false; remove(ref(db, tkey + '/' + ME)).catch(() => { }); }, 2500);
}
function sendTypingStop(ck) {
  const p = roomPathFor(ck);
  typingOn = false;
  remove(ref(db, (p.typing || 'typing/global') + '/' + ME)).catch(() => { });
}

/* ═══════════════════════════════════════════════════════════════════
   نظام المودالات
   ═══════════════════════════════════════════════════════════════════ */
let curModalOv = null;
function modal(title, bodyHTML, footHTML = '') {
  closeModalBox();
  const ov = document.createElement('div');
  ov.className = 'wa-modal-ov show';
  ov.innerHTML = `<div class="wa-modal">
    <div class="wa-modal-head"><h3>${h(title)}</h3><button class="wa-icon-btn" data-mclose>✖</button></div>
    <div class="wa-modal-body">${bodyHTML}</div>
    ${footHTML ? `<div style="padding:12px 18px;display:flex;gap:10px;justify-content:flex-end;border-top:1px solid var(--wa-border)">${footHTML}</div>` : ''}
  </div>`;
  document.body.appendChild(ov);
  curModalOv = ov;
  ov.addEventListener('click', e => { if (e.target === ov) closeModalBox(); });
  qs('[data-mclose]', ov).onclick = closeModalBox;
  return ov;
}
function closeModalBox() { if (curModalOv) { curModalOv.remove(); curModalOv = null; } }

/* ── اختيار إيموجي (مودال بسيط للتفاعلات) ── */
const EMOJIS = '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😋 😜 🤪 🤗 🤔 🤨 😐 😑 🙄 😏 😴 😪 🥲 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🫡 🙃 😷 🤒 🤕 🤢 🤮 🥳 🥺 😬 🙈 🙉 🙊 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👏 🙌 🤝 🙏 💪 🔥 ⭐ ✨ 💯 🎉 🎊 🎁 🏆 ⚽ 🎮 🎯 💀 👻 🤖 🎈 🍕 ☕ 🌙 ☀️ 🌈 ⚡ ❄️ ✅ ❌ ❓ ❗ 💤 🚀'.split(' ');
function modalEmojiPick(cb) {
  const ov = modal(EN() ? 'Emoji' : 'إيموجي', `<div class="wa-emoji-grid">${EMOJIS.map(e => `<button data-em="${e}">${e}</button>`).join('')}</div>`);
  qsa('[data-em]', ov).forEach(b => b.onclick = () => { cb(b.dataset.em); closeModalBox(); });
}

/* ═══════════════════════════════════════════════════════════════════
   لوحة الإيموجي / الملصقات / GIF (فوق شريط الكتابة)
   ═══════════════════════════════════════════════════════════════════ */
const PICKER_CATS = [
  ['recent', 'recent'], ['smileys', '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😜 🤪 🤗 🤔 🤨 😐 😑 🙄 😏 😴 😪 🥲 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🫡 😷 🤒 🤕 🤢 🥳 🥺 😬 🙈 🙉 🙊 😎 🤓 🧐 😇 🤠 🥸 🤡 💀 👻 👽 🤖 💩'],
  ['animals', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🕷 🦂 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🐪 🦒 🦘 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐩 🦮 🐈 🐓 🦃 🦚 🦜 🦢'],
  ['food', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶 🌽 🥕 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🥙 🧆 🌮 🌯 🥗 🥘 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍥 🥠 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 ☕ 🍵 🧃 🥤 🧋 🍺 🍻 🥂 🍷'],
  ['activities', '⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🥊 🥋 🎽 🛹 🛼 🛷 ⛸ 🥌 🎿 ⛷ 🏂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🤽 🚣 🧗 🚵 🚴 🏆 🥇 🥈 🥉 🏅 🎖 🎗 🎫 🎟 🎪 🤹 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🪕 🎻 🎲 ♟ 🎯 🎳 🎮 🕹 🎰 🧩'],
  ['objects', '⌚ 📱 💻 ⌨️ 🖥 🖨 🖱 💽 💾 💿 📀 📷 📸 📹 🎥 📽 📺 📻 🎙 ⏱ ⏰ 🕰 ⌛ ⏳ 📡 🔋 🔌 💡 🔦 🕯 🧯 🛢 💸 💵 💰 💳 💎 ⚖️ 🪒 🧴 🔧 🔩 🔨 ⚒ 🛠 ⛏ 🔩 🔫 💣 🧨 🪓 🔪 🗡 ⚔️ 🛡 🚬 ⚰️ 🏺 🔮 📿 🧿 💈 ⚗ 🔭 🔬 💊 💉 🩸 🧬 🦠 🧫 🌡 🧹 🧺 🧻 🚽 🚰 🚿 🛁 🛀 🧼 🪥 🧽 🧸 🪡 🧤 🧦 🎗 🎏 🎌 🏁 🚩 🏴'],
  ['symbols', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉 ☸️ ✡️ 🔯 🕎 ☯️ ☦️ 🛐 ⛎ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ 🉑 ☢️ ☣️ 📴 📳 🈶 🈚 🈸 🈺 🈷️ ✴️ 🆚 💯 🔥 ✨ 🌟 💫 ☀️ 🌙 ☁️ ⛅ 🌧 ⚡ ❄️ 🌈 ✅ ❌ ❓ ❗ 💤 🔔 🔕 🚫 🔞 📵 🚭 ♿ 🚹 🚺 ⚠️ 🚸 🔱 ⚜️ 🔰 ♻️ ✳️ ❇️ 🈯 💠 Ⓜ️ 🌀 💠 🎏'],
  ['flags', '🏁 🚩 🏴 🏳️ 🇪🇬 🇸🇦 🇦🇪 🇶🇦 🇰🇼 🇧🇭 🇴🇲 🇯🇴 🇵🇸 🇱🇧 🇸🇾 🇮🇶 🇾🇪 🇲🇦 🇩🇿 🇹🇳 🇱🇾 🇸🇩 🇹🇷 🇺🇸 🇬🇧 🇫🇷 🇩🇪 🇮🇹 🇪🇸 🇵🇹 🇳🇱 🇧🇪 🇨🇭 🇦🇹 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇵🇱 🇺🇦 🇷🇺 🇨🇳 🇯🇵 🇰🇷 🇮🇳 🇧🇷 🇦🇷 🇲🇽 🇨🇦 🇦🇺 🇳🇿 🇿🇦 🇳🇬 🇰🇪 🇪🇹 🇮🇩 🇵🇭 🇲🇾 🇸🇬 🇹🇭 🇻🇳']
];
const BUILTIN_STICKERS = '🐶 🐱 🐼 🦊 🐸 👻 🤖 💀 👽 🐙 🦄 🐲 🦖 🐳 🌵 🍕 🍩 ☕ 🎮 🚀 ⚡ 🔥 💥 ✨ 🌈 🎯 🏆 👑 💎 🎁 🎉 ❤️'.split(' ');
const stickersKey = 'wa_stickers_' + ME;
const myStickers = () => LS.get(stickersKey, []);
const addSticker = (data) => { const s = myStickers(); if (!s.includes(data)) { s.push(data); LS.set(stickersKey, s.slice(-40)); } };
const recentKey = 'wa_recentEmoji_' + ME;
const pushRecent = (e) => { let r = LS.get(recentKey, []); r = [e, ...r.filter(x => x !== e)].slice(0, 16); LS.set(recentKey, r); };

function openPicker(rect) {
  closePanels();
  const pk = document.createElement('div');
  pk.className = 'wa-picker show';
  const left = Math.max(8, Math.min((rect.left || 80), innerWidth - 396));
  pk.style.left = left + 'px';
  pk.innerHTML = `
    <div class="wa-picker-tabs">
      <button class="wa-picker-tab active" data-tab="emoji">${h(t('emojiTab'))}</button>
      <button class="wa-picker-tab" data-tab="stickers">${h(t('stickersTab'))}</button>
      <button class="wa-picker-tab" data-tab="gif">${t('gifTab')}</button>
    </div>
    <div class="wa-picker-search" data-search-wrap><input placeholder="${h(t('searchEmoji'))}"></div>
    <div class="wa-picker-cats" data-cats></div>
    <div class="wa-picker-body" data-body></div>`;
  document.body.appendChild(pk);
  let curTab = 'emoji', curCat = 'recent', searchQ = '';
  const body = qs('[data-body]', pk), cats = qs('[data-cats]', pk), search = qs('input', pk);

  const renderEmoji = () => {
    cats.style.display = 'flex';
    let pool;
    if (searchQ) pool = PICKER_CATS.flatMap(c => c[1].split(' ')).filter(e => e && (e.codePointAt(0).toString(16) + e).includes(searchQ) || e === searchQ);
    // البحث بالإيموجي نفسه أو الاسم غير متاح بدون مكتبة — نبحث بالكود
    if (searchQ) {
      const q = searchQ.toLowerCase();
      const all = [...new Set(PICKER_CATS.flatMap(c => c[1].split(' ')).filter(Boolean))];
      pool = all.filter(e => e === searchQ || e.normalize('NFKD').toLowerCase().includes(q));
    }
    const rec = LS.get(recentKey, []);
    if (!searchQ) {
      cats.innerHTML = PICKER_CATS.map(c => `<button class="wa-picker-cat ${curCat === c[0] ? 'active' : ''}" data-cat="${c[0]}">${h(t(c[0]))}</button>`).join('');
      qsa('[data-cat]', cats).forEach(b => b.onclick = () => { curCat = b.dataset.cat; renderEmoji(); });
    } else cats.innerHTML = '';
    const list = searchQ ? pool : (curCat === 'recent' ? (rec.length ? rec : PICKER_CATS[1][1].split(' ').slice(0, 32)) : (PICKER_CATS.find(c => c[0] === curCat)[1].split(' ').filter(Boolean)));
    body.innerHTML = `<div class="wa-emoji-grid">${list.map(e => `<button data-em="${e}">${e}</button>`).join('')}</div>`;
    qsa('[data-em]', body).forEach(b => b.onclick = () => { pushRecent(b.dataset.em); insertEmoji(b.dataset.em); });
  };

  const renderStickers = () => {
    cats.innerHTML = ''; search.placeholder = h(t('searchEmoji'));
    const mine = myStickers();
    body.innerHTML = `<div class="wa-sticker-grid">
      <button class="wa-sticker-add" data-newsticker>${h(t('newSticker'))}</button>
      ${BUILTIN_STICKERS.map(e => `<button data-em="${e}"><span class="wa-sticker-big">${e}</span></button>`).join('')}
      ${mine.map((d, i) => `<button data-stk="${i}"><img src="${d}"></button>`).join('')}
    </div>`;
    const add = qs('[data-newsticker]', body);
    if (add) add.onclick = () => pickStickerImage();
    qsa('[data-em]', body).forEach(b => b.onclick = () => { sendRaw({ type: 'sticker', text: '', data: b.dataset.em, mime: 'emoji' }); closePanels(); });
    qsa('[data-stk]', body).forEach(b => b.onclick = () => { const d = myStickers()[Number(b.dataset.stk)]; sendRaw({ type: 'sticker', text: '', data: d, mime: 'image' }); closePanels(); });
  };

  const renderGif = () => {
    cats.innerHTML = '';
    body.innerHTML = `
      <div class="wa-gif-hint">${h(t('gifHint'))}</div>
      <div style="display:flex;gap:6px;margin-bottom:10px">
        <input id="waGifUrl" placeholder="${h(t('pasteGifUrl'))}" style="flex:1;border:none;outline:none;background:var(--wa-search-bg);color:var(--wa-text);border-radius:8px;padding:8px 12px;font-family:Cairo;font-size:12.5px">
        <button class="wa-btn primary" data-gifurl>➤</button>
      </div>
      <button class="wa-sticker-add" data-gifup style="width:100%">${EN() ? 'Upload GIF' : 'ارفع GIF من جهازك'}</button>
      <div data-giftenor style="margin-top:10px"></div>`;
    qs('[data-gifurl]', body).onclick = () => {
      const u = qs('#waGifUrl', body).value.trim();
      if (!u) return;
      sendRaw({ type: 'gif', text: '', data: u, mime: 'image/gif' }); closePanels();
    };
    qs('[data-gifup]', body).onclick = () => pickGifFile();
    // Tenor اختياري
    const key = LS.get('wa_tenor_key', '');
    if (key) {
      const wrap = qs('[data-giftenor]', body);
      wrap.innerHTML = `<input placeholder="${h(EN() ? 'Search Tenor...' : 'ابحث في Tenor...')}" style="width:100%;border:none;outline:none;background:var(--wa-search-bg);color:var(--wa-text);border-radius:8px;padding:8px 12px;font-family:Cairo;font-size:12.5px" id="waTenorQ"><div class="wa-sticker-grid" data-tgifs style="margin-top:8px"></div>`;
      const inp = qs('#waTenorQ', wrap);
      let deb = null;
      inp.oninput = () => {
        clearTimeout(deb);
        deb = setTimeout(async () => {
          const q = inp.value.trim(); if (!q) return;
          try {
            const r = await fetch(`https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}&limit=12&media_filter=gif`);
            const j = await r.json();
            const gifs = (j.results || []).map(x => x.media_formats && x.media_formats.gif && x.media_formats.gif.url).filter(Boolean);
            qs('[data-tgifs]', wrap).innerHTML = gifs.map(g => `<button data-tgif="${h(g)}"><img src="${h(g)}"></button>`).join('');
            qsa('[data-tgif]', wrap).forEach(b => b.onclick = () => { sendRaw({ type: 'gif', text: '', data: b.dataset.tgif, mime: 'image/gif' }); closePanels(); });
          } catch (e) { }
        }, 600);
      };
    }
  };

  const render = () => {
    qsa('.wa-picker-tab', pk).forEach(b => b.classList.toggle('active', b.dataset.tab === curTab));
    if (curTab === 'emoji') { search.placeholder = h(t('searchEmoji')); renderEmoji(); }
    else if (curTab === 'stickers') renderStickers();
    else renderGif();
  };
  qsa('.wa-picker-tab', pk).forEach(b => b.onclick = () => { curTab = b.dataset.tab; searchQ = ''; search.value = ''; render(); });
  search.oninput = () => { searchQ = search.value.trim(); if (curTab !== 'emoji') { curTab = 'emoji'; } render(); };

  render();
  const closer = (ev) => { if (!ev.target.closest('.wa-picker') && !ev.target.closest('[data-act="emoji"]')) { pk.remove(); document.removeEventListener('click', closer, true); } };
  setTimeout(() => document.addEventListener('click', closer, true), 10);
}

function insertEmoji(e) {
  const ta = qs('textarea', E.inputBar);
  if (!ta) return;
  ta.value += e;
  ta.focus();
  ta.dispatchEvent(new Event('input'));
}

function pickStickerImage() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.onchange = async () => {
    const f = inp.files[0]; inp.remove();
    if (!f) return;
    const data = await compressImage(f, 256, 0.8);
    addSticker(data);
    toast(t('stickerSaved'));
    closePanels();
    const btn = qs('[data-act="emoji"]', E.inputBar);
    if (btn) btn.click();
  };
  inp.click();
}

function pickGifFile() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/gif';
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.onchange = async () => {
    const f = inp.files[0]; inp.remove();
    if (!f) return;
    if (f.size > 2.5 * 1024 * 1024) return toast(t('fileTooBig'), 'error');
    const data = await fileToDataURL(f);
    sendRaw({ type: 'gif', text: '', data, mime: 'image/gif' });
    closePanels();
  };
  inp.click();
}

/* ── مودالات المرفقات: تصويت / حدث / بطاقة عضو ── */
function modalPoll() {
  const ov = modal(t('poll'), `
    <input id="waPollQ" placeholder="${h(t('pollQ'))}" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:11px 14px;font-family:Cairo;font-weight:700;margin-bottom:10px">
    <div id="waPollOpts">
      <input placeholder="${h(t('pollOpt'))} 1" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:10px 14px;font-family:Cairo;margin-bottom:8px">
      <input placeholder="${h(t('pollOpt'))} 2" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:10px 14px;font-family:Cairo;margin-bottom:8px">
    </div>
    <button class="wa-btn ghost" id="waPollAdd" style="width:100%">${h(t('pollAddOpt'))}</button>`,
    `<button class="wa-btn ghost" data-mc>${h(t('cancel'))}</button><button class="wa-btn primary" data-mk>${h(t('create'))}</button>`);
  qs('[data-mc]', ov).onclick = closeModalBox;
  qs('#waPollAdd', ov).onclick = () => {
    const n = qsa('#waPollOpts input', ov).length;
    if (n >= 8) return;
    qs('#waPollOpts', ov).insertAdjacentHTML('beforeend', `<input placeholder="${h(t('pollOpt'))} ${n + 1}" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:10px 14px;font-family:Cairo;margin-bottom:8px">`);
  };
  qs('[data-mk]', ov).onclick = () => {
    const q = qs('#waPollQ', ov).value.trim();
    const opts = qsa('#waPollOpts input', ov).map(i => i.value.trim()).filter(Boolean);
    if (!q || opts.length < 2) return toast(t('groupNeedsName'), 'error');
    closeModalBox();
    sendRaw({ type: 'poll', text: q, pollOptions: opts, votes: {} });
    toast(t('pollCreated'));
  };
}

function modalEvent() {
  const ov = modal(t('event'), `
    <input id="waEvT" placeholder="${h(t('eventTitle'))}" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:11px 14px;font-family:Cairo;font-weight:700;margin-bottom:10px">
    <input id="waEvD" type="datetime-local" style="width:100%;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:9px;padding:10px 14px;font-family:Cairo;margin-bottom:6px">`,
    `<button class="wa-btn ghost" data-mc>${h(t('cancel'))}</button><button class="wa-btn primary" data-mk>${h(t('create'))}</button>`);
  qs('[data-mc]', ov).onclick = closeModalBox;
  qs('[data-mk]', ov).onclick = () => {
    const title = qs('#waEvT', ov).value.trim();
    const at = qs('#waEvD', ov).value;
    if (!title || !at) return toast(t('groupNeedsName'), 'error');
    closeModalBox();
    sendRaw({ type: 'event', text: title, eventAt: new Date(at).getTime(), going: {} });
    toast(t('eventCreated'));
  };
}

function modalPickContact() {
  const users = [...new Set([...S.friends, ...Object.keys(S.allUsers)])].filter(u => u.toLowerCase() !== ME);
  const ov = modal(t('contact'), `<div class="wa-pick-list" style="max-height:50vh">${users.slice(0, 60).map(u => `
    <div class="wa-pick-item" data-u="${h(u)}"><div class="wa-avatar sm">${avatarInner(u, 38)}</div><b>${h(u)}</b></div>`).join('')}</div>`);
  qsa('[data-u]', ov).forEach(it => it.onclick = () => { closeModalBox(); sendRaw({ type: 'contact', text: it.dataset.u }); });
}

/* ── محادثة جديدة ── */
function modalNewChat() {
  const ov = modal(t('newChatTitle'), `
    <div class="wa-search-wrap" style="padding:0 0 10px"><input class="wa-search" id="waNCSearch" placeholder="${h(t('searchUser'))}"></div>
    <div class="wa-pick-list" id="waNCList"></div>`);
  const list = qs('#waNCList', ov);
  const render = (q) => {
    const users = Object.keys(S.allUsers).filter(u => u !== ME && (!q || u.toLowerCase().includes(q)));
    list.innerHTML = users.length ? users.map(u => `
      <div class="wa-pick-item" data-u="${h(u)}">
        <div class="wa-avatar sm">${avatarInner(u, 38)}<span class="wa-presence-dot ${isOnline(u) ? 'on' : ''}"></span></div>
        <div style="flex:1"><b>${h(u)}</b><div style="font-size:11px;color:var(--wa-text-2)">${h(userRank(u).text)}</div></div>
      </div>`).join('') : `<div class="wa-chat-empty">${t('noUsers')}</div>`;
    qsa('[data-u]', list).forEach(it => it.onclick = () => { closeModalBox(); openChat(chatKeyFor('private', roomOf(ME, it.dataset.u))); });
  };
  render('');
  const si = qs('#waNCSearch', ov);
  si.oninput = () => render(si.value.toLowerCase().trim());
  setTimeout(() => si.focus(), 50);
}

/* ── مجموعة جديدة ── */
function modalNewGroup() {
  const ov = modal(t('newGroup'), `
    <input class="wa-search" id="waGName" placeholder="${h(t('groupName'))}" style="width:100%;margin-bottom:12px">
    <div style="font-size:12px;color:var(--wa-text-2);margin-bottom:6px">${h(t('groupMembers'))}</div>
    <div class="wa-pick-list" id="waGMList">${S.friends.map(f => `
      <label class="wa-pick-item" style="cursor:pointer">
        <input type="checkbox" value="${h(f)}" style="accent-color:var(--wa-accent-2);width:17px;height:17px">
        <div class="wa-avatar sm">${avatarInner(f, 38)}</div><b>${h(f)}</b>
      </label>`).join('') || `<div class="wa-chat-empty">${t('noUsers')}</div>`}
    </div>`,
    `<button class="wa-btn ghost" data-mc>${h(t('cancel'))}</button><button class="wa-btn primary" data-mk>${h(t('create'))}</button>`);
  qs('[data-mc]', ov).onclick = closeModalBox;
  qs('[data-mk]', ov).onclick = async () => {
    const name = qs('#waGName', ov).value.trim();
    const members = qsa('#waGMList input:checked', ov).map(c => c.value.toLowerCase());
    if (!name) return toast(t('groupNeedsName'), 'error');
    if (!members.length) return toast(t('groupNeedsMembers'), 'error');
    const mem = {}; members.forEach(m => mem[m] = true); mem[ME] = true;
    const gid = push(ref(db, 'wa_groups')).key;
    await set(ref(db, 'wa_groups/' + gid), { name, owner: ME, created: now(), members: mem, messages: null });
    closeModalBox();
    toast(t('groupCreated'));
    openChat(chatKeyFor('group', gid));
  };
}

/* ── معلومات العضو ── */
function modalContactInfo() {
  const ck = S.active; const p = parseKey(ck);
  if (p.kind !== 'private') return;
  const u = p.other;
  const ps = S.presence[u];
  modal(t('contactInfo'), `
    <div class="wa-profile-card">
      <div class="wa-avatar">${avatarInner(u, 110)}</div>
      <div class="wa-profile-name">${h(u)} ${isVerified(u) ? '✓' : ''}</div>
      <div class="wa-profile-sub">${h(userRank(u).text)} · ${isOnline(u) ? t('online') : (ps && ps.last_seen ? t('offline') + ' ' + fmtListTime(ps.last_seen) : '—')}</div>
      <div class="wa-profile-actions">
        <button class="wa-btn primary" data-mp>${h(t('profile'))}</button>
        <button class="wa-btn ghost" data-mc2>${h(t('callNow'))}</button>
        <button class="wa-btn danger" data-mb>${S.blocks[u] ? t('unblock') : t('block')}</button>
      </div>
    </div>`);
  const go = (sel, fn) => { const b = qs(sel, curModalOv); if (b) b.onclick = () => { closeModalBox(); fn(); }; };
  go('[data-mp]', () => location.href = 'profile.html?u=' + encodeURIComponent(u));
  go('[data-mc2]', () => startCall(u));
  go('[data-mb]', () => toggleBlock(u));
}

/* ── معلومات المجموعة ── */
function modalGroupInfo() {
  const ck = S.active; const p = parseKey(ck);
  if (p.kind !== 'group') return;
  const g = S.groups[p.gid] || {};
  const members = Object.keys(g.members || {});
  modal(t('groupInfo'), `
    <div class="wa-profile-card">
      <div class="wa-avatar">${ICO('users')}</div>
      <div class="wa-profile-name">${h(g.name || '')}</div>
      <div class="wa-profile-sub">${members.length + 1} ${t('membersP')} · ${h(t('from'))}: ${h(g.owner || '?')}</div>
    </div>
    <div style="margin-top:10px">
      ${['<b style="color:var(--wa-accent-2)">' + h(me) + ' (' + t('you') + ')</b>']
    .concat(members.filter(m => m !== ME).map(m => `${h(m)} ${isOnline(m) ? '<span style="color:var(--wa-accent-2);font-size:11px">●</span>' : ''}`))
    .map(nm => `<div class="wa-info-row"><b>${nm}</b></div>`).join('')}
    </div>`);
}

/* ── معلومات الرسالة ── */
function modalMsgInfo(ck, m) {
  const mine = isMe(m.sender);
  const read = mine ? myMsgRead(ck, m) : null;
  modal(t('msgInfo'), `
    <div class="wa-info-row"><b>${h(t('from'))}</b><span>${h(m.sender)}${mine ? ' (' + h(t('you')) + ')' : ''}</span></div>
    <div class="wa-info-row"><b>${h(t('time'))}</b><span>${new Date(m.time).toLocaleString(EN() ? 'en-US' : 'ar-EG')}</span></div>
    <div class="wa-info-row"><b>${h(t('type'))}</b><span>${h(t('text'))}</span></div>
    ${mine ? `<div class="wa-info-row"><b>${h(t('read'))}</b><span>${read ? '✓✓ ' + h(t('read')) : '✓ ' + h(t('sent'))}</span></div>` : ''}
    ${Object.keys(m.reactions || {}).length ? `<div class="wa-info-row"><b>${ICO('heart')}</b><span>${Object.entries(m.reactions).map(([u, e]) => h(u) + ' ' + e).join(' · ')}</span></div>` : ''}
    <div class="wa-info-row" style="border:none"><b>${h(t('text'))}</b></div>
    <div style="background:var(--wa-hover);border-radius:8px;padding:10px">${h(m.text || '')}</div>`);
}

/* ── ثيم وخلفية الشات ── */
const BUBBLES = [['', 'bubGreen'], ['blue', 'bubBlue'], ['purple', 'bubPurple'], ['red', 'bubRed']];
const WALLS = [['', 'wallDefault'], ['plain', 'wallPlain'], ['dark', 'wallDark'], ['warm', 'wallWarm']];
function applyThemeToDom(ck) {
  const th = themeFor(ck);
  if (E.chat) E.chat.dataset.bubble = th.bubble || '';
  if (E.wall) {
    const w = th.wall || '';
    E.wall.style.backgroundImage = w === 'plain' ? 'none' : '';
    E.wall.style.background = w === 'dark' ? 'linear-gradient(160deg,#0b141a,#131c22)' : (w === 'warm' ? 'linear-gradient(160deg,#2b2218,#1d1a12)' : '');
    E.wall.style.opacity = (w === 'plain' || w === 'dark' || w === 'warm') ? '1' : '';
  }
}
function modalChatTheme(ck) {
  const th = themeFor(ck);
  const ov = modal(t('theme'), `
    <div style="font-weight:900;margin-bottom:8px">${h(t('bubble'))}</div>
    <div style="display:flex;gap:10px;margin-bottom:16px" id="waBubs">
      ${BUBBLES.map(b => `<button data-bub="${b[0]}" style="width:52px;height:52px;border-radius:12px;cursor:pointer;border:2px solid ${(th.bubble || '') === b[0] ? 'var(--wa-accent-2)' : 'var(--wa-border)'};background:${b[0] === '' ? '#005c4b' : b[0] === 'blue' ? '#1f3d54' : b[0] === 'purple' ? '#4a2b52' : '#5c2320'}"></button>`).join('')}
    </div>
    <div style="font-weight:900;margin-bottom:8px">${h(t('wallpaper'))}</div>
    <div style="display:flex;gap:10px" id="waWalls">
      ${WALLS.map(w => `<button data-wall="${w[0]}" style="padding:10px 14px;border-radius:10px;cursor:pointer;border:2px solid ${(th.wall || '') === w[0] ? 'var(--wa-accent-2)' : 'var(--wa-border)'};background:var(--wa-panel-2);color:var(--wa-text);font-family:Cairo;font-weight:700">${h(t(w[1]))}</button>`).join('')}
    </div>`,
    `<button class="wa-btn primary" data-mk>${h(t('save'))}</button>`);
  let nb = th.bubble || '', nw = th.wall || '';
  qsa('[data-bub]', ov).forEach(b => b.onclick = () => { nb = b.dataset.bub; qsa('[data-bub]', ov).forEach(x => x.style.borderColor = 'var(--wa-border)'); b.style.borderColor = 'var(--wa-accent-2)'; });
  qsa('[data-wall]', ov).forEach(b => b.onclick = () => { nw = b.dataset.wall; qsa('[data-wall]', ov).forEach(x => x.style.borderColor = 'var(--wa-border)'); b.style.borderColor = 'var(--wa-accent-2)'; });
  qs('[data-mk]', ov).onclick = () => { setTheme(ck, { bubble: nb, wall: nw }); applyThemeToDom(ck); closeModalBox(); };
}

/* ── رسائل ذاتية الاختفاء ── */
function modalDisappearing(ck) {
  const cur = (S.meta[ck] || {}).ttl || 0;
  const opts = [[0, 'off'], [86400000, 'd24'], [7 * 86400000, 'd7'], [90 * 86400000, 'd90']];
  const ov = modal(t('disappear'), opts.map(o => `
    <label class="wa-set-row" style="cursor:pointer">
      <span class="wa-set-label">${h(t(o[1]))}</span>
      <input type="radio" name="wattl" value="${o[0]}" ${cur === o[0] ? 'checked' : ''} style="accent-color:var(--wa-accent-2);width:17px;height:17px">
    </label>`).join(''),
    `<button class="wa-btn primary" data-mk>${h(t('save'))}</button>`);
  qs('[data-mk]', ov).onclick = async () => {
    const v = Number(qsa('input[name=wattl]', ov).find(r => r.checked).value);
    await set(ref(db, roomPathFor(ck).meta + '/ttl'), v || null);
    renderMessages(); closeModalBox();
  };
}

/* ── إعادة توجيه ── */
function modalForward(fromCk, m, ids = null) {
  const targets = allChatKeys().filter(ck => ck !== fromCk);
  const ov = modal(t('forwardTitle'), `
    <div class="wa-pick-list" id="waFwdList">${targets.map(ck => {
    const p = parseKey(ck);
    const nm = p.kind === 'global' ? t('globalChatName') : (p.kind === 'private' ? p.other : chatName(ck));
    return `<div class="wa-pick-item" data-ck="${h(ck)}"><div class="wa-avatar sm">${avatarInner(p.kind === 'private' ? p.other : null, 38)}</div><b>${h(nm)}</b></div>`;
  }).join('')}</div>`);
  qsa('[data-ck]', ov).forEach(it => it.onclick = async () => {
    const ck = it.dataset.ck;
    const list = ids || [m.id];
    for (const mid of list) {
      const src = (S.msgs[fromCk] || []).find(v => v.id === mid); if (!src) continue;
      await push(ref(db, roomPathFor(ck).msgs), { sender: me, text: src.text, time: now(), forwarded: true });
    }
    closeModalBox(); toast(t('forwardSent'));
  });
}

/* ── الرسايل المميزة بنجمة ── */
function modalStarred() {
  const all = starredAll();
  const rows = [];
  Object.keys(all).forEach(ck => Object.keys(all[ck]).forEach(mid => rows.push({ ck, mid, info: all[ck][mid] })));
  modal(t('starred'), rows.length ? rows.map(r => `
    <div class="wa-pick-item" data-ck="${h(r.ck)}" data-mid="${h(r.mid)}" style="cursor:pointer">
      <div class="wa-avatar sm">${ICO('star')}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h(r.info.text || '')}</div>
        <div style="font-size:11px;color:var(--wa-text-2)">${h(r.info.sender)} · ${h(chatName(r.ck))} · ${fmtTime(r.info.time)}</div>
      </div>
      <button class="wa-icon-btn" data-unstar="${h(r.ck)}|${h(r.mid)}">✖</button>
    </div>`).join('') : `<div class="wa-chat-empty">${t('starredEmpty')}</div>`);
  qsa('[data-unstar]').forEach(b => b.onclick = (ev) => { ev.stopPropagation(); const [ck, mid] = b.dataset.unstar.split('|'); setStar(ck, mid, null); closeModalBox(); modalStarred(); });
  qsa('[data-mid]').forEach(it => it.onclick = (ev) => { if (ev.target.closest('[data-unstar]')) return; closeModalBox(); openChat(it.dataset.ck); });
}

/* ── الحالة (ستوري) ── */
function modalStatusCompose() {
  const ov = modal(t('newStatus'), `
    <div style="font-size:12px;color:var(--wa-text-2);margin-bottom:10px">${h(t('status24'))}</div>
    <textarea id="waStText" rows="4" placeholder="${h(t('statusEmpty'))}" style="width:100%;resize:none;border:none;outline:none;background:var(--wa-input-bg);color:var(--wa-text);border-radius:10px;padding:12px;font-family:Cairo;font-size:15px"></textarea>`,
    `<button class="wa-btn ghost" data-mc>${h(t('cancel'))}</button><button class="wa-btn primary" data-mk>${h(t('create'))}</button>`);
  qs('[data-mc]', ov).onclick = closeModalBox;
  qs('[data-mk]', ov).onclick = async () => {
    const txt = qs('#waStText', ov).value.trim();
    if (!txt) return;
    await set(ref(db, 'wa_status/' + ME), { text: txt.slice(0, 280), ts: now() });
    closeModalBox(); toast(t('statusPosted'));
  };
}

let stTimer = null;
function openStatusViewer(user) {
  const st = liveStatuses()[user];
  if (!st) return;
  LS.set('wa_statusSeen_' + ME, now());
  const ov = document.createElement('div');
  ov.className = 'wa-status-view show';
  ov.innerHTML = `
    <div class="wa-status-top">
      <button class="wa-icon-btn" data-sclose>✖</button>
      <div class="wa-avatar sm">${avatarInner(user, 38)}</div>
      <b>${h(user)}</b>
      <div class="wa-status-progress"><i></i></div>
    </div>
    <div class="wa-status-body"><div class="wa-status-card">${h(st.text)}</div></div>`;
  document.body.appendChild(ov);
  const bar = qs('.wa-status-progress i', ov);
  requestAnimationFrame(() => { bar.style.width = '100%'; });
  stTimer = setTimeout(() => ov.remove(), 5000);
  qs('[data-sclose]', ov).onclick = () => { clearTimeout(stTimer); ov.remove(); };
}

/* ═══════════════════════════════════════════════════════════════════
   أزرار التنفيذ
   ═══════════════════════════════════════════════════════════════════ */
function exportChat(ck) {
  const msgs = (S.msgs[ck] || []);
  const lines = msgs.map(m => `[${new Date(m.time).toLocaleString()}] ${m.sender}: ${m.deleted ? '(deleted)' : m.text}`);
  const blob = new Blob([`${chatName(ck)}\n${'='.repeat(30)}\n` + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'chat_' + ck.replace(/[^a-z0-9]/gi, '_') + '.txt';
  a.click(); URL.revokeObjectURL(a.href);
  toast(t('exported'));
}

async function clearChat(ck) {
  const p = parseKey(ck);
  const isGlobal = p.kind === 'global';
  const ok = isGlobal ? confirm(t('confirmClearGlobal')) : confirm(t('confirmClear'));
  if (!ok) return;
  try {
    if (p.kind === 'private') { await set(ref(db, 'chats/' + p.roomId), null); await set(ref(db, 'chats_meta/' + p.roomId), null); }
    else if (p.kind === 'group') await set(ref(db, 'wa_groups/' + p.gid + '/messages'), null);
    else await set(ref(db, 'global_chat'), null);
    writeSeen(ck, now());
    toast(t('cleared'));
  } catch (e) { toast((e.message || e), 'error'); }
}

async function toggleBlock(other) {
  if (!other) return;
  const cur = !!S.blocks[other];
  await set(ref(db, 'wa_blocks/' + ME + '/' + other.toLowerCase()), !cur ? true : null);
  S.blocks[other.toLowerCase()] = !cur ? true : undefined;
  if (!cur) delete S.blocks[other];
  toast(!cur ? t('blocked') : t('unblocked'));
  if (S.active) { renderHeader(); renderInputBar(); }
  closeModalBox();
}

async function reportChat(ck, target) {
  const msgs = visibleMsgs(ck).slice(-3).map(m => (m.sender || '') + ': ' + (m.text || '')).join(' | ');
  await push(ref(db, 'admin_requests'), {
    kind: 'chat_report', reporter: me, target, chatKey: ck,
    sample: (msgs || '').slice(0, 300), time: now(), status: 'pending'
  });
  toast(t('reported'));
}

/* ═══════════════════════════════════════════════════════════════════
   الاشتراكات (listeners)
   ═══════════════════════════════════════════════════════════════════ */
function markSeen(ck) {
  const last = lastMsgOf(ck);
  if (last) writeSeen(ck, last.time || 0);
}

function notifyIncoming(ck, arr) {
  const m = arr[arr.length - 1];
  if (!m || isMe(m.sender)) return;
  const seen = seenOf(ck);
  if ((m.time || 0) <= seen) return;
  if (mutedFor(ck)) return;
  const p = parseKey(ck);
  if (p.kind === 'global') return; // العام من غير إشعارات عشان السبام
  pop(520, 0.12, 0.04);
  if (window.triggerNotification) {
    const from = p.kind === 'private' ? p.other : (chatName(ck) || 'Group');
    window.triggerNotification(from, (p.kind === 'group' ? chatName(ck) : from), (m.text || '').slice(0, 80), 'message');
  }
}

function subscribeChat(ck, limit = 80) {
  if (S.unsub['m' + ck]) return;
  const p = roomPathFor(ck);
  const q = query(ref(db, p.msgs), limitToLast(limit));
  S.unsub['m' + ck] = onValue(q, snap => {
    const val = snap.val() || {};
    const arr = Object.keys(val).map(id => ({ id, ...val[id] })).sort((a, b) => (a.time || 0) - (b.time || 0));
    S.msgs[ck] = arr;
    if (S.active === ck) { markSeen(ck); renderMessages(); }
    else notifyIncoming(ck, arr);
    renderList();
    if (S.rail === 'chats' || S.rail === 'groups') renderRail();
  });
}

function subscribeMeta(ck) {
  if (S.unsub['t' + ck]) return;
  const p = roomPathFor(ck);
  S.unsub['t' + ck] = onValue(ref(db, p.meta), snap => {
    S.meta[ck] = snap.val() || {};
    if (S.active === ck) renderMessages();
  });
}

function subscribeTyping(ck) {
  const p = roomPathFor(ck);
  const key = p.typing || 'typing/global';
  if (S.unsub['y' + ck]) return;
  S.unsub['y' + ck] = onValue(ref(db, key), snap => {
    S.typing[ck] = snap.val() || {};
    if (S.active === ck) renderHeader();
    renderList();
  });
}

/* ═══════════════════════════════════════════════════════════════════
   المكالمات — عبر WACalls (features/wa-calls.js — WebRTC حقيقي)
   ═══════════════════════════════════════════════════════════════════ */
function startCall(other) {
  if (!WACalls) return toast(EN() ? 'Calls unavailable' : 'المكالمات مش متاحة', 'error');
  WACalls.start(other);
}
function startGroupCall(gid) {
  if (!WACalls) return toast(EN() ? 'Calls unavailable' : 'المكالمات مش متاحة', 'error');
  WACalls.startGroup(gid);
}
function sendCallLink() {
  const p = parseKey(S.active);
  if (p.kind !== 'private') return;
  sendRaw({ type: 'call_link', text: t('callVoice'), target: p.other });
  toast(EN() ? 'Call link sent ✓' : 'اتبععت دعوة المكالمة ✓');
}

/* ═══════════════════════════════════════════════════════════════════
   البوت + الـ Listeners العامة
   ═══════════════════════════════════════════════════════════════════ */
function showLoginNeeded() {
  document.body.insertAdjacentHTML('beforeend', `
    <div style="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0b141a;color:#e9edef;font-family:Cairo">
      <div style="text-align:center"><div style="font-size:44px">${ICO('message-square')}</div><div style="margin-top:12px;font-size:17px;font-weight:900">${h(t('loggedIn'))}</div>
      <a href="index.html" style="color:#25d366;display:inline-block;margin-top:14px">← Plot Twist</a></div>
    </div>`);
}

function bootListeners() {
  // أسماء المستخدمين + صورهم
  onValue(ref(db, 'usernames'), snap => { S.allUsers = snap.val() || {}; });
  onValue(ref(db, 'users_data'), snap => { S.usersData = snap.val() || {}; if (S.active) renderHeader(); });
  // الرتب + التوثيق
  onValue(ref(db, 'roles/users'), snap => { S.ranks = snap.val() || {}; });
  onValue(ref(db, 'roles/admins'), snap => { S.admins = snap.val() || {}; });
  onValue(ref(db, 'verified_users'), snap => { S.verified = snap.val() || {}; });
  // الحضور
  onValue(ref(db, 'presence'), snap => { S.presence = snap.val() || {}; if (S.active) renderHeader(); renderList(); renderRail(); });
  // الأصحاب
  onValue(ref(db, 'friends/' + ME), snap => {
    const v = snap.val() || {};
    S.friends = Object.keys(v);
    S.friendsLoaded = true;
    S.friends.forEach(f => subscribeChat(chatKeyFor('private', roomOf(ME, f)), 60));
    migrateReadState();
    renderList(); renderRail();
  });
  // الشات العام
  if (!S.chatOff) {
    subscribeChat('global', 100);
    subscribeMeta('global');
    subscribeTyping('global');
  }
  onValue(ref(db, 'site_settings/chatOff'), snap => {
    const off = !!snap.val();
    if (off !== S.chatOff) {
      S.chatOff = off;
      if (off && S.active === 'global') closeChatPane();
      renderList(); renderRail();
    }
  });
  // المجموعات
  onValue(ref(db, 'wa_groups'), snap => {
    S.groups = snap.val() || {};
    Object.keys(S.groups).forEach(gid => {
      const g = S.groups[gid] || {};
      if (g.members && (g.members[ME] || g.owner === ME)) subscribeChat(chatKeyFor('group', gid), 80);
    });
    renderList(); renderRail();
  });
  // سجل مكالماتي
  onValue(query(ref(db, 'wa_calls/' + ME), limitToLast(80)), snap => { S.myCalls = snap.val() || {}; if (S.rail === 'calls') renderCallsList(); renderRail(); });
  // الحالات
  onValue(ref(db, 'wa_status'), snap => { S.statuses = snap.val() || {}; if (S.rail === 'status') renderStatusList(); renderRail(); });
  // الحظر اللي أنا عملته
  onValue(ref(db, 'wa_blocks/' + ME), snap => {
    S.blocks = snap.val() || {};
    if (S.active) { renderHeader(); renderInputBar(); }
  });
  // وضع الصفحة (للثيم الفاتح)
  // حالة القراءة: مصدر واحد في الداتابيز، بيقراه كل بادج في الموقع
  onValue(ref(db, 'users_data/' + ME + '/readState'), snap => {
    S.readState = snap.val() || {};
    S.readStateLoaded = true;
    migrateReadState();
    renderList(); renderRail();
    if (S.active) renderMessages();
  });
  onValue(ref(db, 'users_data/' + ME + '/settings'), () => { }); // placeholder لو احتجنا إعدادات
}

function boot() {
  const cfg = window.WA_CONFIG || {};
  if (cfg.chatOff) S.chatOff = true;
  if (!me || !ME || ME === 'زائر') { mount(); showLoginNeeded(); return; }
  mount();
  bootListeners();
  if (WACalls) WACalls.setPresenceChecker((u) => !!S.blocks[u]);
  renderRail();
  renderList();
  // preopen
  if (cfg.preopen === 'global' && !S.chatOff) openChat('global');
  else if (cfg.preopen && cfg.preopen.type === 'private' && cfg.preopen.other) {
    const other = String(cfg.preopen.other).trim();
    if (other && other.toLowerCase() !== ME) openChat(chatKeyFor('private', roomOf(ME, other)));
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
