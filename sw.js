// sw.js – Service Worker: "עוזר" שרץ ברקע ומאפשר ליומן להיפתח בלי אינטרנט.
//
// הוא שומר בטלפון עותק של קובצי היומן. בכל פתיחה הוא מנסה להביא גרסה חדשה,
// ואם אין רשת (או שהיא איטית) היומן נפתח מהעותק השמור.
// הטעימות עצמן לא כאן: הן נשמרות ב-localStorage, והקובץ הזה לא נוגע בהן.

// שם העותק השמור. מחליפים את המספר כשמשנים אייקון או את רשימת הקבצים.
const CACHE_PREFIX = 'whisky-journal-v';
const CACHE = CACHE_PREFIX + '1';

// הקבצים שמתעדכנים בכל פתיחה. './' הוא הדף עצמו (index.html)
const APP_FILES = ['./', 'style.css', 'app.js', 'manifest.webmanifest'];

// האייקונים כמעט לא משתנים, ולכן נשמרים רק בהתקנה
const ICON_FILES = [
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

const MAX_WAIT = 3000; // כמה זמן לחכות לרשת, באלפיות שנייה

// מביא את כל הקבצים ורק אז שומר אותם. אם אחד נכשל לא נשמר כלום,
// וכך לא נוצר ערבוב של דף ישן עם קוד חדש.
async function download(files, signal) {
  const responses = await Promise.all(files.map(async file => {
    // no-cache = לבדוק מול האתר אם יש גרסה חדשה, ולא להסתפק בזיכרון של הדפדפן
    const response = await fetch(file, { cache: 'no-cache', signal });
    if (!response.ok) throw new Error(file + ': ' + response.status);
    // קוראים את הקובץ עד הסוף, כדי שניתוק באמצע ייחשב כישלון
    const body = await response.blob();
    return new Response(body, { headers: response.headers });
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(files.map((file, i) => cache.put(file, responses[i])));
}

// פתיחת היומן: מנסים לעדכן, ובכל מקרה מציגים את העותק השמור
async function openPage(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MAX_WAIT);
  try {
    await download(APP_FILES, controller.signal);
  } catch {
    // אין רשת או שהיא איטית: נשארים עם העותק הקודם
  } finally {
    clearTimeout(timer);
  }
  return fromCache('./', request);
}

// מחזיר קובץ מהעותק השמור, ואם הוא חסר פונה לרשת
async function fromCache(key, request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(key)) || fetch(request);
}

// התקנה: שומרים את כל הקבצים בפעם הראשונה
self.addEventListener('install', event => {
  event.waitUntil(download([...APP_FILES, ...ICON_FILES]).then(() => self.skipWaiting()));
});

// הפעלה: מוחקים עותקים ישנים של היומן (ורק של היומן)
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE)
      .map(name => caches.delete(name))
  )));
});

// כל בקשה של הדף לקובץ עוברת כאן
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    const home = new URL('./', location.href).pathname;
    if (url.pathname === home || url.pathname === home + 'index.html') {
      event.respondWith(openPage(request));
    }
    return;
  }
  event.respondWith(fromCache(request, request));
});
