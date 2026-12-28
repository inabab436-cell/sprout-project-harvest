// Interface language: formal Arabic by default, English on request.
import { useSyncExternalStore } from "react";
import type { Artist } from "./artists";

export type Lang = "ar" | "en";

const ar = {
  dir: "rtl" as "rtl" | "ltr",
  switchTo: "English",
  timeLocale: "ar-u-nu-latn",

  start: "ابدأ",
  chatNow: "دردش مع معجب الآن",
  noSignup: "بدون تسجيل",
  signInYours: "تسجيل دخول لحسابك",
  chats: "الدردشات",
  matchLabel: "أنت ومعجب آخر تحبّان الفنانة نفسها",
  homeTitle: "دردشة المعجبين",
  homeBody: "اختر فنانتك وتحدّث مع معجب آخر.",

  pickTitle: "من فنانتك؟",
  pickHint: "اختر فنانتك المفضلة.",
  favoriteLabel: "فناناتك",
  suggest: "اقترح فنان",
  suggestHint: "لم تجد من تحب؟ اكتب الاسم وسيصلنا اقتراحك.",
  suggestPlaceholder: "اسم الفنان أو الفنانة",
  suggestSend: "إرسال الاقتراح",
  suggestDone: "وصلنا اقتراحك، شكرًا لك",
  suggestLimit: "أرسلت اقتراحات كثيرة اليوم. حاول غدًا.",
  pickUpTo: (max: number) => `تقدر تختار لحد ${max}`,
  pickCount: (n: number, max: number) => `${n} من ${max}`,
  findFan: "ابحث عن معجب",

  searching: "نبحث عن معجب",
  foundFan: "وجدنا معجب!",
  openingChat: "نفتح الدردشة الآن…",
  waitingTime: "وقت الانتظار",
  searchingAmong: "بين معجبي",
  addMore: "يوجد فنانين آخرين تحبهم؟ ضيفهم",
  cancel: "إلغاء",

  fanAlias: (n: string) => `معجب ${n}`,
  nickname: "اسم مستعار",
  nicknameHint: "سمِّ هذا المعجب كما تحب. الاسم يظهر لك أنت فقط. حتى 20 حرفًا، واتركه فارغًا لتعود إلى الرقم.",
  nicknamePlaceholder: "اكتب اسمًا مستعارًا",
  nicknameSave: "حفظ الاسم",
  nicknameSaved: "تم حفظ الاسم المستعار",
  nicknameCleared: "تم حذف الاسم المستعار",
  fanOf: (name: string) => `من معجبي ${name}`,
  chatMissing: "هذه الدردشة غير موجودة",
  backToChats: "العودة إلى الدردشات",
  back: "رجوع",
  report: "إبلاغ",
  reportTitle: (alias: string) => `هل تريد الإبلاغ عن ${alias}؟`,
  reportedBefore: "سبق أن أبلغت عن هذه الدردشة.",
  reportBody: "سنراجع هذه الدردشة.",
  reportDone: "وصلنا بلاغك",
  block: "حظر",
  blockTitle: (alias: string) => `هل تريد حظر ${alias}؟`,
  blockBody: "ستُحذف الدردشة من عندك ولن نوصلكما ببعضكما مرة أخرى.",
  blockDone: "تم الحظر",
  bothLove: (name: string) => `كلاكما يحبّ ${name}`,
  yourMessage: "رسالتك",
  writeMessage: "اكتب رسالة",
  send: "إرسال",
  typing: "يكتب",
  onlineNow: "متصل الآن",
  lastSeen: (when: string) => `آخر ظهور كان في ${when}`,
  demoThem1: "أهلًا! هذه دردشة تجريبية لترى شكل الدردشة.",
  demoMe: "أهلًا بك، سعيد بالتعرّف عليك.",
  demoThem2: "ما أغنيتك المفضلة لها؟",
  sent: "أُرسلت",
  read: "قُرئت",
  edited: "معدّلة",
  deletedMessage: "تم حذف هذه الرسالة",
  messageOptions: "خيارات الرسالة",
  more: "خيارات",
  edit: "تعديل",
  editing: "تعديل الرسالة",
  cancelEdit: "إلغاء التعديل",
  saveEdit: "حفظ التعديل",
  deleteForMe: "حذف عندي",
  deleteForAll: "حذف عند الجميع",
  deleteDone: "تم الحذف",
  searchingHint: "لحظات ونوصلك بمن يحبّ فنانتك مثلك.",
  stopSearch: "إيقاف البحث",
  noFansNow: "مفيش فانز أونلاين دلوقتي، جرب كمان شوية",
  noFansHint: "سنواصل البحث ما دمت في هذه الصفحة.",
  otherArtist: "اختار فنان آخر",

  noChats1: "لا توجد دردشات بعد.",
  noChats2: "ابدأ دردشة جديدة وستجدها هنا.",
  youPrefix: (text: string) => `أنت: ${text}`,
  noMessages: "لا توجد رسائل بعد",

  cardFanOf: "أنا من معجبي",
  cardOn: "أنا على",
  cardInvite: "تعالَ ندردش مع معجبين مثلنا.",

  notFoundTitle: "الصفحة غير موجودة",
  notFoundBody: "الصفحة التي تبحث عنها غير موجودة أو نُقلت.",
  home: "الرئيسية",
  errorTitle: "تعذّر فتح الصفحة",
  errorBody: "حدثت مشكلة من جهتنا. حاول مرة أخرى أو عُد إلى الرئيسية.",
  retry: "حاول مرة أخرى",

  saveFriend: "احفظ هذا الصديق",
  guestNote: "ستختفي هذه الدردشة بمجرد خروجك إن لم تسجّل.",
  guestNoteList: "دردشاتك ستختفي بمجرد خروجك إن لم تسجّل.",
  register: "سجّل",
  saveTitle: "احفظ دردشاتك",
  saveBody: "سجّل بحساب Google لتبقى دردشاتك وأصدقاؤك معك على أي جهاز. إن لم تسجّل فستختفي بمجرد خروجك.",
  savedTitle: "حسابك محفوظ",
  savedBody: "دردشاتك ستبقى معك على أي جهاز تدخل منه.",
  nothingToSave: "ابدأ دردشة أولًا، ثم احفظها إن أردت.",
  signIn: "تسجيل الدخول",
  signInTitle: "تسجيل الدخول",
  signInBody: "ادخل لتجد دردشاتك المحفوظة.",
  signOut: "تسجيل الخروج",
  account: "حسابي",
  accountGoogle: "مسجّل بحساب Google",
  accountGuest: "أنت تدردش كضيف. سجّل بحساب Google لتبقى دردشاتك معك.",
  accountNone: "لم تسجّل الدخول بعد.",
  googleContinue: "المتابعة باستخدام Google",
  googleSignIn: "تسجيل الدخول باستخدام Google",
  googleTaken: "حساب Google هذا محفوظ من قبل. سجّل الدخول به لتجد دردشاتك.",
  authError: "تعذّر إتمام العملية. حاول مرة أخرى.",
  sendError: "تعذّر إرسال الرسالة",
  matchError: "تعذّر البحث الآن. حاول بعد قليل.",
  actionError: "حدث خطأ. حاول مرة أخرى.",
  admin: {
    title: "لوحة الإدارة",
    email: "البريد الإلكتروني",
    password: "كلمة السر",
    enter: "دخول",
    exit: "خروج",
    wrong: "البريد أو كلمة السر غير صحيحة.",
    locked: "محاولات كثيرة. حاول بعد ربع ساعة.",
    unset: "لم تُضبط كلمة سر اللوحة بعد.",
    loadFailed: "تعذّر التحميل. إن كانت هذه أول مرة، شغّل ملف fanly_admin.sql في Supabase.",
    tabOverview: "نظرة عامة",
    tabChats: "الدردشات",
    tabVisits: "الزوار",
    hereNow: "في التطبيق الآن",
    visitorsDay: "زوار آخر 24 ساعة",
    visitorsAll: "كل الزوار",
    visitsAll: "مرات الدخول",
    averageStay: "متوسط مدة البقاء",
    countries: "البلدان",
    visitLog: "سجل الدخول",
    enteredAt: (when: string) => `دخل ${when}`,
    stayed: (time: string) => `بقي ${time}`,
    seconds: (n: number) => `${n} ث`,
    minutes: (n: number) => `${n} د`,
    hours: (n: number) => `${n} س`,
    timeZone: (zone: string) => `توقيت ${zone}`,
    placeUnknown: "مكان غير معروف",
    visitsFailed: "تعذّر التحميل. إن كانت هذه أول مرة، شغّل ملف fanly_visits.sql في Supabase.",
    tabReports: "البلاغات",
    tabSuggestions: "الاقتراحات",
    tabAccounts: "الحسابات",
    suggestedBy: (n: number) => `عدد من اقترحه: ${n}`,
    suggestionsFailed: "تعذّر التحميل. إن كانت هذه أول مرة، شغّل ملف fanly_suggestions.sql في Supabase.",
    onlineNow: "متصلون الآن",
    onlineRegistered: (n: number) => `منهم ${n} بحساب مسجّل`,
    registered: "حسابات مسجّلة",
    allChats: "الدردشات",
    allMessages: "الرسائل",
    openReports: "بلاغات جديدة",
    perArtist: "لكل فنانة",
    fansCount: (n: number) => `${n} معجب`,
    chatsCount: (n: number) => `${n} دردشة`,
    messagesCount: (n: number) => `${n} رسالة`,
    empty: "لا يوجد شيء بعد.",
    guest: "ضيف",
    fanNo: (n: number | null) => (n === null ? "معجب" : `معجب ${n}`),
    back: "رجوع",
    reportedBy: (alias: string) => `أبلغ عنه ${alias}`,
    timesReported: (n: number) => `${n} بلاغ عليه`,
    handled: "تمت المراجعة",
    markHandled: "تمت المراجعة",
    reopen: "إعادة فتح",
    openChat: "فتح الدردشة",
    manage: "إدارة",
    restrictDay: "تقييد يومًا",
    restrictWeek: "تقييد أسبوعًا",
    restrictMonth: "تقييد شهرًا",
    banForever: "حظر دائم",
    lift: "رفع التقييد",
    deleteAccount: "حذف الحساب",
    deleteSure: "تأكيد الحذف نهائيًا",
    deleteNote: "يُحذف الحساب وكل دردشاته ورسائله نهائيًا.",
    save: "حفظ",
    restrictedUntil: (date: string) => `مقيّد حتى ${date}`,
    banned: "محظور دائمًا",
    online: "متصل",
    joined: (date: string) => `انضم ${date}`,
    lastSignIn: (date: string) => `آخر دخول ${date}`,
    done: "تم",
    failed: "تعذّر التنفيذ. حاول مرة أخرى.",
    close: "إغلاق",
  },
};

export type Strings = typeof ar;

const en: Strings = {
  dir: "ltr",
  switchTo: "العربية",
  timeLocale: "en",

  start: "Start",
  chatNow: "Chat with a fan now",
  noSignup: "No sign-up",
  signInYours: "Sign in to your account",
  chats: "Chats",
  matchLabel: "You and another fan love the same artist",
  homeTitle: "Fan chat",
  homeBody: "Pick your artist and talk with another fan.",

  pickTitle: "Who is your artist?",
  pickHint: "Pick your favorite artist.",
  favoriteLabel: "Your artists",
  suggest: "Suggest an artist",
  suggestHint: "Can't find who you love? Type the name and we will receive it.",
  suggestPlaceholder: "Artist's name",
  suggestSend: "Send suggestion",
  suggestDone: "We received your suggestion, thank you",
  suggestLimit: "You sent many suggestions today. Try again tomorrow.",
  pickUpTo: (max) => `You can pick up to ${max}`,
  pickCount: (n, max) => `${n} of ${max}`,
  findFan: "Find a fan",

  searching: "Looking for a fan",
  foundFan: "We found a fan!",
  openingChat: "Opening the chat…",
  waitingTime: "Waiting time",
  searchingAmong: "Among fans of",
  addMore: "Love other artists too? Add them",
  cancel: "Cancel",

  fanAlias: (n) => `Fan ${n}`,
  nickname: "Nickname",
  nicknameHint: "Name this fan as you like. Only you see it. Up to 20 characters; leave it empty to go back to the number.",
  nicknamePlaceholder: "Type a nickname",
  nicknameSave: "Save name",
  nicknameSaved: "Nickname saved",
  nicknameCleared: "Nickname removed",
  fanOf: (name) => `${name} fan`,
  chatMissing: "This chat does not exist",
  backToChats: "Back to chats",
  back: "Back",
  report: "Report",
  reportTitle: (alias) => `Report ${alias}?`,
  reportedBefore: "You have already reported this chat.",
  reportBody: "We will review this chat.",
  reportDone: "We received your report",
  block: "Block",
  blockTitle: (alias) => `Block ${alias}?`,
  blockBody: "The chat will be removed and you will not be matched with each other again.",
  blockDone: "Blocked",
  bothLove: (name) => `You both love ${name}`,
  yourMessage: "Your message",
  writeMessage: "Write a message",
  send: "Send",
  typing: "typing",
  onlineNow: "Online now",
  lastSeen: (when) => `Last seen at ${when}`,
  demoThem1: "Hi! This is a trial chat so you can see how a chat looks.",
  demoMe: "Hi, happy to meet you.",
  demoThem2: "Which song of hers do you love most?",
  sent: "Sent",
  read: "Read",
  edited: "edited",
  deletedMessage: "This message was deleted",
  messageOptions: "Message options",
  more: "Options",
  edit: "Edit",
  editing: "Editing message",
  cancelEdit: "Cancel editing",
  saveEdit: "Save edit",
  deleteForMe: "Delete for me",
  deleteForAll: "Delete for everyone",
  deleteDone: "Deleted",
  searchingHint: "A moment, and we connect you with someone who loves your artist too.",
  stopSearch: "Stop searching",
  noFansNow: "No fans online right now, try again in a while",
  noFansHint: "We keep looking while you stay on this page.",
  otherArtist: "Pick another artist",

  noChats1: "No chats yet.",
  noChats2: "Start a new chat and you will find it here.",
  youPrefix: (text) => `You: ${text}`,
  noMessages: "No messages yet",

  cardFanOf: "I'm a fan of",
  cardOn: "I'm on",
  cardInvite: "Come chat with fans like us.",

  notFoundTitle: "Page not found",
  notFoundBody: "The page you are looking for does not exist or has moved.",
  home: "Home",
  errorTitle: "This page could not open",
  errorBody: "Something went wrong on our side. Try again or go back home.",
  retry: "Try again",

  saveFriend: "Keep this friend",
  guestNote: "This chat disappears as soon as you leave unless you register.",
  guestNoteList: "Your chats disappear as soon as you leave unless you register.",
  register: "Register",
  saveTitle: "Keep your chats",
  saveBody: "Register with your Google account to keep your chats and friends on any device. Without it they disappear as soon as you leave.",
  savedTitle: "Your account is saved",
  savedBody: "Your chats stay with you on any device you sign in from.",
  nothingToSave: "Start a chat first, then keep it if you like.",
  signIn: "Sign in",
  signInTitle: "Sign in",
  signInBody: "Sign in to find your saved chats.",
  signOut: "Sign out",
  account: "My account",
  accountGoogle: "Signed in with Google",
  accountGuest: "You are chatting as a guest. Register with Google to keep your chats.",
  accountNone: "You are not signed in yet.",
  googleContinue: "Continue with Google",
  googleSignIn: "Sign in with Google",
  googleTaken: "This Google account is already saved. Sign in with it to find your chats.",
  authError: "That did not work. Try again.",
  sendError: "The message could not be sent",
  matchError: "We cannot search right now. Try again shortly.",
  actionError: "Something went wrong. Try again.",
  admin: {
    title: "Admin panel",
    email: "Email",
    password: "Password",
    enter: "Enter",
    exit: "Exit",
    wrong: "Wrong email or password.",
    locked: "Too many attempts. Try again in 15 minutes.",
    unset: "The panel password has not been set yet.",
    loadFailed: "Could not load. If this is the first time, run fanly_admin.sql in Supabase.",
    tabOverview: "Overview",
    tabChats: "Chats",
    tabVisits: "Visitors",
    hereNow: "In the app now",
    visitorsDay: "Visitors, last 24 hours",
    visitorsAll: "All visitors",
    visitsAll: "Visits",
    averageStay: "Average stay",
    countries: "Countries",
    visitLog: "Visit log",
    enteredAt: (when) => `Entered ${when}`,
    stayed: (time) => `Stayed ${time}`,
    seconds: (n) => `${n}s`,
    minutes: (n) => `${n}m`,
    hours: (n) => `${n}h`,
    timeZone: (zone) => `${zone} time`,
    placeUnknown: "Unknown place",
    visitsFailed: "Could not load. If this is the first time, run fanly_visits.sql in Supabase.",
    tabReports: "Reports",
    tabSuggestions: "Suggested",
    tabAccounts: "Accounts",
    suggestedBy: (n) => `Fans who suggested: ${n}`,
    suggestionsFailed: "Could not load. If this is the first time, run fanly_suggestions.sql in Supabase.",
    onlineNow: "Online now",
    onlineRegistered: (n) => `${n} with a saved account`,
    registered: "Saved accounts",
    allChats: "Chats",
    allMessages: "Messages",
    openReports: "New reports",
    perArtist: "Per artist",
    fansCount: (n) => `${n} fans`,
    chatsCount: (n) => `${n} chats`,
    messagesCount: (n) => `${n} messages`,
    empty: "Nothing here yet.",
    guest: "Guest",
    fanNo: (n) => (n === null ? "Fan" : `Fan ${n}`),
    back: "Back",
    reportedBy: (alias) => `Reported by ${alias}`,
    timesReported: (n) => `${n} reports against`,
    handled: "Reviewed",
    markHandled: "Mark reviewed",
    reopen: "Reopen",
    openChat: "Open chat",
    manage: "Manage",
    restrictDay: "Restrict 1 day",
    restrictWeek: "Restrict 1 week",
    restrictMonth: "Restrict 1 month",
    banForever: "Ban permanently",
    lift: "Lift restriction",
    deleteAccount: "Delete account",
    deleteSure: "Confirm permanent delete",
    deleteNote: "The account and all its chats and messages are removed for good.",
    save: "Save",
    restrictedUntil: (date) => `Restricted until ${date}`,
    banned: "Banned permanently",
    online: "Online",
    joined: (date) => `Joined ${date}`,
    lastSignIn: (date) => `Last sign-in ${date}`,
    done: "Done",
    failed: "That did not work. Try again.",
    close: "Close",
  },
};

const STRINGS: Record<Lang, Strings> = { ar, en };

export const LANG_KEY = "fanly:lang";

let lang: Lang = "ar";
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    if (localStorage.getItem(LANG_KEY) === "en") lang = "en";
  } catch {
    // Storage unavailable: stay in Arabic.
  }
}

export function getLang(): Lang {
  load();
  return lang;
}

/** The current language's strings, for code that runs outside a screen. */
export function strings(): Strings {
  return STRINGS[getLang()];
}

export function setLang(next: Lang) {
  lang = next;
  loaded = true;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    // Storage unavailable: the choice lasts for this visit only.
  }
  document.documentElement.lang = next;
  document.documentElement.dir = STRINGS[next].dir;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useT(): { lang: Lang; t: Strings } {
  const current = useSyncExternalStore(subscribe, getLang, (): Lang => "ar");
  return { lang: current, t: STRINGS[current] };
}

export function artistName(artist: Artist, l: Lang): string {
  return l === "en" ? artist.nameEn : artist.name;
}

/** Other fans are stored as a numbered alias; show it in the current language. */
export function fanAlias(alias: string, t: Strings): string {
  return t.fanAlias(alias.replace(/\D+/g, ""));
}

/** How another fan is named: the nickname this fan gave them, else their number. */
export function fanName(fan: { alias: string; nickname: string | null }, t: Strings): string {
  return fan.nickname ?? fanAlias(fan.alias, t);
}
