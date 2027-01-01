// יומן הוויסקי שלי – כל הקוד של העמוד

const page = document.querySelector('.page');
const homeActions = document.getElementById('home-actions');
const newBtn = document.getElementById('new-tasting');
const form = document.getElementById('tasting-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const clearBtn = document.getElementById('clear-btn');
const list = document.getElementById('tastings');
const nameInput = document.getElementById('f-name');
const nameError = document.getElementById('name-error');
const scoreInput = document.getElementById('f-score');
const scoreValue = document.getElementById('score-value');
const dateInput = document.getElementById('f-date');
const dateNative = document.getElementById('f-date-native');
const datePickerBtn = document.getElementById('date-picker-btn');
const dateError = document.getElementById('date-error');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');
const journal = document.getElementById('journal');
const tableWrap = document.getElementById('table-wrap');
const noResults = document.getElementById('no-results');
const filterText = document.getElementById('filter-text');
const filterRegion = document.getElementById('filter-region');
const filterScore = document.getElementById('filter-score');
const filterScoreValue = document.getElementById('filter-score-value');
const sortSelect = document.getElementById('sort-select');
const filterFav = document.getElementById('filter-fav');
const filterClear = document.getElementById('filter-clear');
const filterCount = document.getElementById('filter-count');
const sortHeaders = [...document.querySelectorAll('th[data-sort]')];
const tabJournal = document.getElementById('tab-journal');
const tabStats = document.getElementById('tab-stats');
const panelJournal = document.getElementById('panel-journal');
const panelStats = document.getElementById('panel-stats');
const statCount = document.getElementById('stat-count');
const statAvg = document.getElementById('stat-avg');
const statAvgNote = document.getElementById('stat-avg-note');
const topList = document.getElementById('top-list');
const topEmpty = document.getElementById('top-empty');
const chartWrap = document.getElementById('chart-wrap');
const regionChart = document.getElementById('region-chart');
const chartTooltip = document.getElementById('chart-tooltip');
const regionTable = document.getElementById('region-table');
const autofillBtn = document.getElementById('autofill-btn');
const autofillStatus = document.getElementById('autofill-status');
const chatBtn = document.getElementById('chat-btn');
const chatHelp = document.getElementById('chat-help');
const chatCopyBtn = document.getElementById('chat-copy-btn');
const chatAnswer = document.getElementById('chat-answer');
const chatReadBtn = document.getElementById('chat-read-btn');
const chatStatus = document.getElementById('chat-status');
const chatPreview = document.getElementById('chat-preview');
const chatDetails = document.getElementById('chat-details');
const chatFillBtn = document.getElementById('chat-fill-btn');
const currencySelect = document.getElementById('f-currency');
const formPhotoList = document.getElementById('form-photos');
const photosCount = document.getElementById('photos-count');
const photoCameraBtn = document.getElementById('photo-camera-btn');
const photoUploadBtn = document.getElementById('photo-upload-btn');
const photoCamera = document.getElementById('photo-camera');
const photoUpload = document.getElementById('photo-upload');
const photoStatus = document.getElementById('photo-status');
const photoViewer = document.getElementById('photo-viewer');
const viewerStage = document.getElementById('viewer-stage');
const viewerCount = document.getElementById('viewer-count');
const viewerPrev = document.getElementById('viewer-prev');
const viewerNext = document.getElementById('viewer-next');
const viewerClose = document.getElementById('viewer-close');

// שדות הטופס בלבד (לפי ה-name שלהם). favorite, id ו-createdAt נשמרים בטעימה בנפרד,
// ואסור להוסיף אותם לכאן: אין להם שדה בטופס, ו-openForm תיכשל עליהם.
const FIELDS = ['name', 'distillery', 'region', 'age', 'abv', 'cask', 'price', 'currency',
  'nose', 'palate', 'finish', 'score', 'date'];
const CURRENCIES = ['₪', '$', '€'];

// המזהה של הטעימה שעורכים עכשיו (null = מוסיפים טעימה חדשה)
let editingId = null;

// true כשעורכים טעימה שאין לה ציון, ועוד לא הזיזו את פס הציון.
// פס (range) לא יכול להיות ריק, אז בלי זה הטעימה הייתה מקבלת ציון שלא נתנו לה.
let scoreEmpty = false;

// "צילום" של הטופס כפי שנפתח, כדי לדעת אם הקלידו בו משהו מאז
let formSnapshot = '';

const MAX_PHOTOS = 3;
// התמונות שבטופס עכשיו, אחרי הקטנה. כל איפוס של הטופס יוצר רשימה חדשה
let formPhotos = [];
// התמונות כפי שהן שמורות עכשיו, כדי לדעת אם שינו אותן בטופס
let loadedPhotos = [];
// מתי נשמרו התמונות שנטענו, כדי לגלות אם חלון אחר שינה אותן בינתיים
let loadedPhotosAt;
// true בזמן שמקטינים תמונות בשביל הטופס הנוכחי
let photosBusy = false;
// true בזמן שטוענים את התמונות השמורות של הטעימה שעורכים
let photosLoading = false;
// true כשהטעינה נכשלה. אז לא מאפשרים לשנות תמונות, כדי לא לדרוס את השמורות
let photosLoadFailed = false;

// לפי איזו עמודה ממיינים, ובאיזה כיוון (asc = עולה, desc = יורד)
const sortState = { key: 'date', dir: 'desc' };
// הכיוון שבו כל עמודה מתחילה בלחיצה הראשונה
const DEFAULT_DIR = { name: 'asc', distillery: 'asc', region: 'asc', age: 'desc', abv: 'desc', score: 'desc', date: 'desc' };
const TEXT_KEYS = ['name', 'distillery', 'region'];

// השורות שפתוחות עכשיו (כדי שיישארו פתוחות אחרי מיון או סינון)
const openIds = new Set();

// התמונות שכבר הוצגו בשורות הפרטים, לפי מזהה הטעימה
const photoBoxes = new Map();

const pad = n => String(n).padStart(2, '0');

// תאריך כ-YYYY-MM-DD לפי השעון המקומי
function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// התאריך של היום לפי השעון המקומי, בפורמט DD/MM/YYYY
function today() {
  return fromIso(isoDate(new Date()));
}

// DD/MM/YYYY ← → YYYY-MM-DD (הפורמט שלוח השנה של הדפדפן משתמש בו)
function toIso(ddmmyyyy) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy);
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const date = new Date(y, mo - 1, d);
  // בודק שהתאריך אמיתי (למשל 31/02 לא תקין)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${y}-${pad(mo)}-${pad(d)}`;
}

function fromIso(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// מציג או מסתיר הודעת שגיאה של שדה, ומחבר אותה לשדה כדי שגם קורא מסך יקריא אותה
function setFieldError(input, errorEl, show) {
  input.classList.toggle('invalid', show);
  errorEl.hidden = !show;
  if (show) {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', errorEl.id);
  } else {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

function setNameError(show) {
  setFieldError(nameInput, nameError, show);
}

// השדות המספריים שנבדקים לפני שמירה. הטווח נלקח מ-min ו-max שב-index.html
const NUMBER_FIELDS = ['age', 'abv', 'price'];

function setNumberError(field, show) {
  setFieldError(form.elements[field], document.getElementById(`${field}-error`), show);
}

// האם המספר בטווח של השדה? שדה בלי max (כמו מחיר) לא מוגבל מלמעלה
function inFieldRange(field, value) {
  const { min, max } = form.elements[field];
  const n = Number(value);
  return Number.isFinite(n) && (min === '' || n >= Number(min)) && (max === '' || n <= Number(max));
}

// שדה ריק הוא תקין. badInput = הוקלד משהו שאינו מספר, למשל "-" (הדפדפן מחזיר אז ערך ריק)
function isNumberFieldValid(field) {
  const input = form.elements[field];
  if (input.validity.badInput) return false;
  return input.value === '' || inFieldRange(field, input.value);
}

// ההודעה נעלמת ברגע שמתחילים לתקן
NUMBER_FIELDS.forEach(field => {
  form.elements[field].addEventListener('input', () => setNumberError(field, false));
});

function setDateError(show) {
  setFieldError(dateInput, dateError, show);
}

function resetForm() {
  form.reset();
  dateInput.value = today();
  scoreEmpty = false;
  scoreValue.textContent = scoreInput.value;
  setNameError(false);
  NUMBER_FIELDS.forEach(field => setNumberError(field, false));
  setDateError(false);
  resetAutofill();
  clearFormPhotos();
  formSnapshot = formState();
  clearDraft();
}

// כל ערכי הטקסט שבטופס עכשיו, כטקסט אחד שקל להשוות
function formState() {
  return JSON.stringify([...new FormData(form)]);
}

function hasUnsavedChanges() {
  return !form.hidden && (textChanged() || photosChanged() || photosBusy);
}

// האם התמונות שבטופס שונות מהשמורות? (נוספה, הוסרה או החליפה מקום)
function photosChanged() {
  return formPhotos.length !== loadedPhotos.length ||
    formPhotos.some((photo, i) => photo !== loadedPhotos[i]);
}

// יש בטופס תמונות, או תמונה שעוד בהכנה
function hasFormPhotos() {
  return formPhotos.length > 0 || photosBusy;
}

// רק הטקסט, בלי התמונות. הטיוטה שומרת טקסט בלבד
function textChanged() {
  return formState() !== formSnapshot;
}

// הוספת לוכסנים אוטומטית תוך כדי הקלדה: 16122026 → 16/12/2026
function addSlashes() {
  const digits = dateInput.value.replace(/\D/g, '').slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += '/' + digits.slice(2, 4);
  if (digits.length > 4) out += '/' + digits.slice(4);
  dateInput.value = out;
}

dateInput.addEventListener('input', () => {
  // כשמתקנים ספרה באמצע לא מסדרים מחדש, כדי שהספרות לא יזוזו והסמן לא יקפוץ לסוף
  if (dateInput.selectionStart === dateInput.value.length) addSlashes();
  if (toIso(dateInput.value)) setDateError(false);
});

// ביציאה מהשדה: אם יש תאריך שלם (8 ספרות), מחזירים לוכסנים שנמחקו בתיקון
dateInput.addEventListener('change', () => {
  if (!toIso(dateInput.value) && dateInput.value.replace(/\D/g, '').length === 8) addSlashes();
  if (toIso(dateInput.value)) setDateError(false);
});

// כפתור לוח השנה פותח את בורר התאריכים של הדפדפן
datePickerBtn.addEventListener('click', () => {
  dateNative.value = toIso(dateInput.value) || '';
  if (typeof dateNative.showPicker === 'function') {
    try { dateNative.showPicker(); return; } catch (e) { /* ממשיכים לחלופה */ }
  }
  dateNative.focus();
  dateNative.click();
});

dateNative.addEventListener('change', () => {
  if (dateNative.value) {
    dateInput.value = fromIso(dateNative.value);
    setDateError(false);
  }
});

// פותח את הטופס. בלי טעימה – טעימה חדשה. עם טעימה – עריכה שלה.
function openForm(tasting) {
  // הטבלה זמינה גם כשהטופס פתוח – לא מוחקים בלי לשאול את מה שכבר הוקלד
  if (hasUnsavedChanges() &&
      !confirm('יש בטופס שינויים שלא נשמרו.\nלהמשיך ולמחוק אותם?')) return;
  resetPhotos();
  resetForm();
  editingId = tasting ? tasting.id : null;
  if (tasting) loadFormPhotos(tasting.id);

  if (tasting) {
    scoreEmpty = (tasting.score ?? '') === '';
    FIELDS.forEach(field => {
      if (field === 'score' && scoreEmpty) return; // הפס נשאר במקום ההתחלתי, והציון יישאר ריק
      form.elements[field].value = tasting[field] ?? '';
    });
    scoreValue.textContent = scoreEmpty ? '–' : scoreInput.value;
    // לטעימות ישנות אין מטבע – רשימה ריקה נראית שבורה, אז חוזרים לברירת המחדל ₪
    if (!currencySelect.value) currencySelect.value = CURRENCIES[0];
    formTitle.textContent = 'עריכת טעימה';
    submitBtn.textContent = 'שמירת שינויים';
  } else {
    formTitle.textContent = 'טעימה חדשה';
    submitBtn.textContent = 'שמירה';
  }
  formSnapshot = formState();

  form.hidden = false;
  homeActions.hidden = true;
  nameInput.focus();
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeForm() {
  resetAutofill();
  resetPhotos();
  form.hidden = true;
  homeActions.hidden = false;
  editingId = null;
  clearDraft();
}

// כפתור "ביטול": שואל לפני שמוחקים טקסט או תמונות שלא נשמרו
function cancelForm() {
  if (hasUnsavedChanges() && !confirm('לסגור בלי לשמור?\nהשינויים שלך יימחקו.')) return;
  closeForm();
}

// יוצר אלמנט עם טקסט (textContent – בטוח מפני הזרקת HTML)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// אייקונים לכפתורי הכרטיס (קבועים בקוד, בלי מידע של המשתמש)
const ICONS = {
  share: '<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  delete: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6"/>'
};

function cardButton(icon, label, ariaLabel, className, onClick) {
  const btn = el('button', 'card-btn' + (className ? ' ' + className : ''));
  btn.type = 'button';
  btn.setAttribute('aria-label', ariaLabel);
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    ICONS[icon] + '</svg>';
  btn.append(label);
  btn.addEventListener('click', onClick);
  return btn;
}

function scoreBadge(t) {
  const score = t.score === '' || t.score === undefined ? null : Number(t.score);
  const badge = el('span', 'score-badge score-sm', score === null ? '–' : String(score));
  if (score !== null && score >= 90) badge.classList.add('score-top');
  if (score !== null && score < 70) badge.classList.add('score-low');
  return badge;
}

// ---------- מועדפות ----------

// מעדכן את מראה כפתור הכוכב: ★ מלא = מועדפת, ☆ ריק = לא
function paintFav(btn, isFav) {
  btn.textContent = isFav ? '★' : '☆';
  btn.classList.toggle('is-fav', isFav);
  btn.setAttribute('aria-pressed', String(isFav));
  btn.title = isFav ? 'הסרה מהמועדפות' : 'סימון כמועדפת';
}

// כפתור הכוכב שבתחילת כל שורה
function favButton(t) {
  const btn = el('button', 'fav-btn');
  btn.type = 'button';
  btn.setAttribute('aria-label', `מועדפת: ${t.name}`);
  paintFav(btn, Boolean(t.favorite));
  btn.addEventListener('click', event => {
    event.stopPropagation(); // הלחיצה על הכוכב לא פותחת את שורת הפרטים
    toggleFavorite(t, btn);
  });
  return btn;
}

function toggleFavorite(t, btn) {
  if (t.favorite) delete t.favorite; // טעימה רגילה פשוט בלי הסימון
  else t.favorite = true;
  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לשמור את הסימון בדפדפן. הוא ייעלם ברענון.');
  }
  if (!favOnly()) {
    paintFav(btn, Boolean(t.favorite));
    return;
  }
  // כשמציגים "רק מועדפות", טעימה שהוסרה מהמועדפות נעלמת מהטבלה.
  // כדי שמי שעובד עם המקלדת לא יחזור לתחילת העמוד, עוברים לשורה הסמוכה.
  const rows = [...list.querySelectorAll('.tasting-row')];
  const i = rows.indexOf(btn.closest('tr'));
  const neighbor = rows[i + 1] || rows[i - 1];
  const neighborId = neighbor ? neighbor.dataset.id : null;
  renderList();
  const target = [...list.querySelectorAll('.tasting-row')].find(r => r.dataset.id === neighborId);
  (target || filterFav).focus();
}

// שורה אחת בטבלה
function renderRow(t) {
  const row = el('tr', 'tasting-row');
  row.dataset.id = t.id;
  row.tabIndex = 0; // מאפשר להגיע לשורה גם עם המקש Tab
  row.setAttribute('aria-expanded', String(openIds.has(t.id)));
  if (openIds.has(t.id)) row.classList.add('is-open');

  const nameCell = el('td', 'cell-name');
  const nameText = el('span', 'bottle-name', t.name);
  nameText.dir = 'auto'; // כיוון לפי שפת השם, כדי ששם ארוך באנגלית ייחתך בסופו ולא בתחילתו
  nameCell.append(favButton(t), el('span', 'row-chevron', '▾'), nameText);

  const scoreCell = el('td', 'col-num');
  scoreCell.append(scoreBadge(t));

  row.append(
    nameCell,
    el('td', 'col-hide-sm', t.distillery || '–'),
    el('td', 'col-hide-sm', t.region || '–'),
    el('td', 'col-num col-hide-sm', t.age || '–'),
    el('td', 'col-num col-hide-sm', t.abv ? `${t.abv}%` : '–'),
    scoreCell,
    el('td', 'cell-date col-hide-sm', t.date || '–')
  );

  row.addEventListener('click', () => toggleDetails(t, row));
  row.addEventListener('keydown', event => {
    if (event.target !== row) return; // מקש על כפתור הכוכב – לא פותחים את השורה
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleDetails(t, row);
    }
  });
  return row;
}

// השורה שנפתחת מתחת לטעימה: הערות הטעימה וכפתורים
function renderDetails(t) {
  const row = el('tr', 'details-row');
  const cell = el('td');
  cell.colSpan = 7;

  // בטלפון עמודות המזקקה, האזור, הגיל, האלכוהול והתאריך מוסתרות, ולכן הן מוצגות כאן
  const extra = el('div', 'sm-extra');
  const sub = [t.distillery, t.region].filter(Boolean).join(' · ');
  if (sub) extra.append(el('div', 'tasting-sub', sub));
  const chips = el('div', 'chips');
  if (t.age) chips.append(el('span', 'chip', `${t.age} שנים`));
  if (t.abv) chips.append(el('span', 'chip', `${t.abv}% אלכוהול`));
  if (t.date) chips.append(el('span', 'chip', `תאריך: ${t.date}`));
  if (chips.children.length) extra.append(chips);
  if (extra.children.length) cell.append(extra);

  // סוג חבית ומחיר – מוצגים תמיד (גם במחשב), כי אין להם עמודה בטבלה
  const meta = el('div', 'chips details-meta');
  if (t.cask) meta.append(el('span', 'chip', `חבית: ${t.cask}`));
  if (t.price) meta.append(el('span', 'chip', `מחיר: ${formatPrice(t)}`));
  if (meta.children.length) cell.append(meta);

  const notes = el('dl', 'notes');
  [['ארומה', t.nose], ['טעם', t.palate], ['סיומת', t.finish]].forEach(([label, value]) => {
    if (value) {
      const wrap = el('div');
      wrap.append(el('dt', '', label), el('dd', '', value));
      notes.append(wrap);
    }
  });
  cell.append(notes.children.length ? notes : el('p', 'no-notes', 'אין הערות טעימה.'));

  cell.append(detailsPhotos(t));

  const actions = el('div', 'card-actions');
  actions.append(
    cardButton('share', 'שיתוף', `שיתוף הטעימה ${t.name} כקובץ`, '', () => exportOne(t)),
    cardButton('edit', 'עריכה', `עריכת הטעימה ${t.name}`, '', () => openForm(t)),
    cardButton('delete', 'מחיקה', `מחיקת הטעימה ${t.name}`, 'delete-btn', () => deleteTasting(t.id, t.name))
  );
  cell.append(actions);

  row.append(cell);
  return row;
}

// המקום של התמונות בשורת הפרטים. הן נטענות רגע אחרי שהשורה נפתחת, ובלי תמונות הוא נשאר מוסתר.
// חיפוש ומיון בונים את הטבלה מחדש, ולכן משתמשים שוב במקום שכבר מלא, והתמונות לא מהבהבות.
function detailsPhotos(t) {
  const ready = photoBoxes.get(t.id);
  if (ready && ready.photosAt === t.photosAt && ready.name === t.name) return ready.box;

  const box = el('div', 'photo-list details-photos');
  box.hidden = true;
  photoBoxes.set(t.id, { box, photosAt: t.photosAt, name: t.name });
  showDetailsPhotos(t, box);
  return box;
}

// מביא את התמונות השמורות של הטעימה ומציג אותן בשורת הפרטים
async function showDetailsPhotos(t, container) {
  let photos;
  try {
    ({ photos } = await getPhotoRecord(t.id));
  } catch (e) {
    // שוכחים את המקום הזה, כדי שבפתיחה הבאה ננסה לטעון שוב
    if (photoBoxes.get(t.id)?.box === container) photoBoxes.delete(t.id);
    container.replaceWith(el('p', 'no-notes', 'לא הצלחתי לטעון את התמונות.'));
    return;
  }
  if (!photos.length) return;
  container.append(...photos.map((blob, i) => {
    const item = el('button', 'photo-item photo-open');
    item.type = 'button';
    item.title = 'הגדלה';
    item.append(photoImage(blob, photoAlt(t.name, i, photos.length)));
    item.addEventListener('click', () => openViewer(t.name, photos, i));
    return item;
  }));
  container.hidden = false;
}

// תיאור התמונה, שקורא מסך מקריא
function photoAlt(name, index, count) {
  return `${name}, תמונה ${index + 1} מתוך ${count}`;
}

// ---------- תמונה מוגדלת ----------

// מה מוצג עכשיו בחלון ההגדלה
let viewer = { name: '', photos: [], index: 0 };

function openViewer(name, photos, index) {
  viewer = { name, photos, index };
  const single = photos.length < 2;
  viewerPrev.hidden = single;
  viewerNext.hidden = single;
  viewerCount.hidden = single;
  showPhoto(index);
  photoViewer.showModal();
}

// אחרי התמונה האחרונה חוזרים לראשונה, וגם להפך
function showPhoto(index) {
  const count = viewer.photos.length;
  viewer.index = (index + count) % count;
  viewerStage.replaceChildren(
    photoImage(viewer.photos[viewer.index], photoAlt(viewer.name, viewer.index, count)));
  viewerCount.textContent = `${viewer.index + 1} מתוך ${count}`;
}

// פתיחה וסגירה של שורת הפרטים, בלי לבנות מחדש את כל הטבלה
function toggleDetails(t, row) {
  const isOpen = openIds.has(t.id);
  if (isOpen) {
    openIds.delete(t.id);
    const next = row.nextElementSibling;
    if (next && next.classList.contains('details-row')) next.remove();
  } else {
    openIds.add(t.id);
    row.after(renderDetails(t));
  }
  row.classList.toggle('is-open', !isOpen);
  row.setAttribute('aria-expanded', String(!isOpen));
}

// ---------- מיון ----------

// מפתח התאריך: תאריך הטעימה, ואם אין – היום שבו הטעימה נוספה ליומן
function sortKey(t) {
  const iso = t.date ? toIso(t.date) : null;
  if (iso) return iso;
  if (t.createdAt) {
    const d = new Date(t.createdAt);
    if (!isNaN(d)) return isoDate(d);
  }
  return '';
}

// הערך שלפיו ממיינים טעימה בעמודה מסוימת. null = ריק (תמיד בסוף)
function sortValue(t, key) {
  if (key === 'date') return sortKey(t) || null;
  const value = (t[key] ?? '').toString().trim();
  if (value === '') return null;
  if (TEXT_KEYS.includes(key)) return value;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function compareItems(a, b) {
  const va = sortValue(a.t, sortState.key);
  const vb = sortValue(b.t, sortState.key);
  // ערכים ריקים תמיד בסוף, בלי קשר לכיוון המיון
  if (va === null && vb !== null) return 1;
  if (vb === null && va !== null) return -1;
  if (va !== null && vb !== null && va !== vb) {
    const result = typeof va === 'number'
      ? va - vb
      : String(va).localeCompare(String(vb), 'he', { sensitivity: 'base', numeric: true });
    if (result !== 0) return sortState.dir === 'asc' ? result : -result;
  }
  return b.index - a.index; // שוויון – מה שנוסף אחרון קודם
}

function updateSortHeaders() {
  sortHeaders.forEach(th => {
    const active = th.dataset.sort === sortState.key;
    th.setAttribute('aria-sort', active ? (sortState.dir === 'asc' ? 'ascending' : 'descending') : 'none');
    th.querySelector('.sort-arrow').textContent = active ? (sortState.dir === 'asc' ? '▲' : '▼') : '↕';
  });

  // הרשימה "מיון" מראה את אותו מיון כמו הכותרות. אם אין לו אפשרות ברשימה – "לפי עמודה בטבלה"
  const value = `${sortState.key}-${sortState.dir}`;
  const hasOption = [...sortSelect.options].some(option => option.value === value);
  sortSelect.value = hasOption ? value : 'custom';
}

// ---------- סינון ----------

// הציון המינימלי שנבחר בפס (0 = בלי סינון)
function minScore() {
  return Number(filterScore.value) || 0;
}

function updateScoreLabel() {
  filterScoreValue.textContent = minScore() > 0 ? `${minScore()}+` : 'הכול';
}

// האם הכפתור "רק מועדפות" לחוץ
function favOnly() {
  return filterFav.getAttribute('aria-pressed') === 'true';
}

function setFavOnly(on) {
  filterFav.setAttribute('aria-pressed', String(on));
}

function isFiltering() {
  return Boolean(filterText.value.trim() || filterRegion.value || minScore() > 0 || favOnly());
}

function matchesFilter(t) {
  if (favOnly() && !t.favorite) return false;
  const query = filterText.value.trim().toLocaleLowerCase();
  if (query) {
    const text = [t.name, t.distillery, t.region, t.cask, t.nose, t.palate, t.finish].join(' ').toLocaleLowerCase();
    if (!text.includes(query)) return false;
  }
  if (filterRegion.value && (t.region || '').trim() !== filterRegion.value) return false;
  if (minScore() > 0) {
    if (t.score === '' || t.score === undefined) return false; // טעימה בלי ציון
    if (Number(t.score) < minScore()) return false;
  }
  return true;
}

function clearFilters() {
  filterText.value = '';
  filterRegion.value = '';
  filterScore.value = '0';
  setFavOnly(false);
  updateScoreLabel();
}

// בונה מחדש את רשימת האזורים מתוך הטעימות שביומן
function updateRegionOptions() {
  const selected = filterRegion.value;
  const regions = [...new Set(tastings.map(t => (t.region || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'he'));
  const options = regions.map(region => {
    const option = el('option', '', region);
    option.value = region;
    return option;
  });
  const all = el('option', '', 'כל האזורים');
  all.value = '';
  filterRegion.replaceChildren(all, ...options);
  filterRegion.value = regions.includes(selected) ? selected : '';
}

// בונה מחדש את הטבלה לפי המיון והסינון. highlightId = השורה שתקבל אנימציה.
function renderList(highlightId) {
  updateRegionOptions();
  updateSortHeaders();

  const visible = tastings
    .map((t, index) => ({ t, index }))
    .filter(({ t }) => matchesFilter(t))
    .sort(compareItems);

  const rows = [];
  visible.forEach(({ t }) => {
    const row = renderRow(t);
    if (t.id === highlightId) row.classList.add('is-new');
    rows.push(row);
    if (openIds.has(t.id)) rows.push(renderDetails(t));
  });
  list.replaceChildren(...rows);

  journal.hidden = tastings.length === 0;
  tableWrap.hidden = visible.length === 0;
  noResults.hidden = visible.length > 0;
  filterClear.hidden = !isFiltering();
  filterCount.textContent = isFiltering()
    ? `מוצגות ${visible.length} מתוך ${tastings.length} טעימות`
    : `${countText(tastings.length)} ביומן`;

  renderStats(); // הסטטיסטיקות מתעדכנות בכל שינוי ביומן
}

// ---------- לשוניות: היומן / סטטיסטיקות ----------

function showTab(name) {
  const stats = name === 'stats';
  tabJournal.setAttribute('aria-selected', String(!stats));
  tabStats.setAttribute('aria-selected', String(stats));
  // רק הלשונית הפעילה נמצאת בסדר של המקש Tab; בין הלשוניות עוברים עם החצים
  tabJournal.tabIndex = stats ? -1 : 0;
  tabStats.tabIndex = stats ? 0 : -1;
  panelJournal.hidden = stats;
  panelStats.hidden = !stats;
  if (stats) drawRegionChart(); // רק עכשיו הגרף גלוי ויש לו רוחב
  else hideTooltip();
}

function statsVisible() {
  return !journal.hidden && !panelStats.hidden;
}

// ---------- סטטיסטיקות ----------

const NO_REGION = 'ללא אזור';
const MAX_REGIONS = 10; // יותר אזורים מזה – השאר מתאחדים לעמודה אחת "אזורים אחרים"
let regionRows = [];    // הנתונים של הגרף: [{ label, count, muted }]
let chartWidth = 0;     // הרוחב שבו הגרף צויר בפעם האחרונה

// הציון של טעימה כמספר, או null אם אין לה ציון
function scoreOf(t) {
  const value = (t.score ?? '').toString().trim();
  if (value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// כמה טעימות יש בכל אזור, מהגדול לקטן. "ללא אזור" תמיד בסוף.
function regionCounts() {
  const counts = new Map();
  let none = 0;
  tastings.forEach(t => {
    const region = (t.region || '').trim();
    if (!region) none++;
    else counts.set(region, (counts.get(region) || 0) + 1);
  });

  let rows = [...counts]
    .map(([label, count]) => ({ label, count, muted: false }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'he'));

  if (rows.length > MAX_REGIONS) {
    const rest = rows.slice(MAX_REGIONS - 1);
    rows = rows.slice(0, MAX_REGIONS - 1);
    rows.push({
      label: `אזורים אחרים (${rest.length})`,
      count: rest.reduce((sum, r) => sum + r.count, 0),
      muted: true
    });
  }
  if (none) rows.push({ label: NO_REGION, count: none, muted: true });
  return rows;
}

function percentOf(count) {
  return Math.round((count / tastings.length) * 100);
}

function regionText(r) {
  return `${r.label}: ${countText(r.count)} (${percentOf(r.count)}%)`;
}

function renderStats() {
  // מספר טעימות
  statCount.textContent = String(tastings.length);

  // ציון ממוצע – רק מטעימות שיש להן ציון
  const scored = tastings
    .map((t, index) => ({ t, index }))
    .filter(({ t }) => scoreOf(t) !== null);
  if (scored.length) {
    const avg = scored.reduce((sum, { t }) => sum + scoreOf(t), 0) / scored.length;
    statAvg.textContent = avg.toFixed(1);
    statAvgNote.textContent = scored.length === tastings.length
      ? 'מכל הטעימות'
      : `מתוך ${countText(scored.length)} עם ציון`;
  } else {
    statAvg.textContent = '–';
    statAvgNote.textContent = 'אין עדיין טעימות עם ציון';
  }

  // 3 המובילים. בתיקו – הטעימה החדשה יותר קודם.
  const top = scored
    .slice()
    .sort((a, b) =>
      scoreOf(b.t) - scoreOf(a.t) ||
      sortKey(b.t).localeCompare(sortKey(a.t)) ||
      b.index - a.index)
    .slice(0, 3);
  topList.replaceChildren(...top.map(({ t }, i) => {
    const item = el('li', 'top-item');
    const rank = el('span', 'top-rank', String(i + 1));
    rank.setAttribute('aria-hidden', 'true'); // הרשימה הממוספרת כבר אומרת את המקום
    const text = el('div', 'top-text');
    text.append(el('span', 'top-name', t.name));
    const sub = [t.distillery, t.region].filter(Boolean).join(' · ');
    if (sub) text.append(el('span', 'top-sub', sub));
    item.append(rank, text, scoreBadge(t));
    return item;
  }));
  topList.hidden = top.length === 0;
  topEmpty.hidden = top.length > 0;

  // הגרף לפי אזור, וגם אותם נתונים כטבלה
  regionRows = regionCounts();
  regionTable.replaceChildren(...regionRows.map(r => {
    const row = el('tr');
    row.append(el('td', '', r.label), el('td', '', String(r.count)), el('td', '', `${percentOf(r.count)}%`));
    return row;
  }));
  if (statsVisible()) drawRegionChart();
}

// ---------- גרף עמודות ב-SVG ----------

const SVG_NS = 'http://www.w3.org/2000/svg';

// יוצר אלמנט SVG עם תכונות. (ל-SVG צריך createElementNS ולא createElement)
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

// מקצר טקסט עם "…" אם הוא רחב מדי. השם המלא נשאר בבועית ובטבלה.
function fitText(node, maxWidth) {
  let text = node.textContent;
  while (text.length > 1 && node.getComputedTextLength() > maxWidth) {
    text = text.slice(0, -1);
    node.textContent = text.trimEnd() + '…';
  }
}

// העמודות שוכבות: שם האזור מימין, והעמודה נמשכת שמאלה מקו הבסיס.
// מציירים לפי הרוחב האמיתי של המקום (ולא מגדילים/מקטינים), כדי שהטקסט יישאר קריא בטלפון.
function drawRegionChart() {
  hideTooltip();
  const width = Math.floor(regionChart.clientWidth);
  if (!width) return; // הלשונית מוסתרת – נצייר כשיפתחו אותה
  chartWidth = width;

  const ROW = 36;      // גובה כל שורה
  const BAR = 18;      // עובי העמודה
  const PAD = 4;
  const labelW = Math.min(Math.round(width * 0.38), 180); // המקום לשם האזור
  const countW = 36;   // המקום למספר שבקצה העמודה
  const baseX = width - labelW - 8;                       // קו הבסיס, ממנו העמודות יוצאות
  const maxLen = Math.max(baseX - countW, 20);
  const max = Math.max(1, ...regionRows.map(r => r.count));
  const height = regionRows.length * ROW + PAD * 2;

  const svg = svgEl('svg', {
    width, height, viewBox: `0 0 ${width} ${height}`,
    class: 'region-svg', role: 'list', 'aria-labelledby': 'region-heading'
  });
  regionChart.replaceChildren(svg);

  regionRows.forEach((r, i) => {
    const y = PAD + i * ROW;
    const mid = y + ROW / 2;
    const row = svgEl('g', { class: 'chart-row', tabindex: '0', role: 'listitem', 'aria-label': regionText(r) });

    // שטח שקוף על כל השורה – קל יותר לרחף או לגעת בו מאשר בעמודה עצמה
    row.append(svgEl('rect', { class: 'chart-hit', x: 0, y, width, height: ROW, rx: 6 }));

    // העמודה: פינות מעוגלות בקצה, ישרה בצד של קו הבסיס
    const len = Math.max(2, (r.count / max) * maxLen);
    const x1 = baseX - len;
    const top = mid - BAR / 2;
    const rad = Math.min(4, len / 2);
    row.append(svgEl('path', {
      class: r.muted ? 'chart-bar is-muted' : 'chart-bar',
      d: `M${baseX} ${top}H${x1 + rad}Q${x1} ${top} ${x1} ${top + rad}` +
         `V${top + BAR - rad}Q${x1} ${top + BAR} ${x1 + rad} ${top + BAR}H${baseX}Z`
    }));

    // ב-direction="rtl", text-anchor="start" = הטקסט מתחיל ב-x ונמשך שמאלה
    const label = svgEl('text', {
      class: 'chart-label', x: width - 4, y: mid,
      'dominant-baseline': 'central', 'text-anchor': 'start', direction: 'rtl'
    });
    label.textContent = r.label;
    const count = svgEl('text', {
      class: 'chart-count', x: x1 - 6, y: mid,
      'dominant-baseline': 'central', 'text-anchor': 'start', direction: 'rtl'
    });
    count.textContent = String(r.count);
    row.append(label, count);
    svg.append(row);
    fitText(label, labelW - 4); // אפשר למדוד טקסט רק אחרי שהוא בעמוד

    row.addEventListener('pointerenter', () => showTooltip(r, row));
    row.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') hideTooltip(); // בנגיעה הבועית נשארת עד נגיעה במקום אחר
    });
    row.addEventListener('click', () => showTooltip(r, row));
    row.addEventListener('focus', () => showTooltip(r, row));
    row.addEventListener('blur', hideTooltip);
  });

  svg.append(svgEl('line', { class: 'chart-axis', x1: baseX, x2: baseX, y1: PAD, y2: height - PAD }));
}

// בועית מעל העמודה, שלא יוצאת מגבולות הגרף
function showTooltip(r, row) {
  chartTooltip.textContent = regionText(r);
  chartTooltip.hidden = false;
  const wrap = chartWrap.getBoundingClientRect();
  const bar = row.querySelector('.chart-bar').getBoundingClientRect();
  const tip = chartTooltip.getBoundingClientRect();
  let left = bar.left + bar.width / 2 - wrap.left - tip.width / 2;
  left = Math.max(0, Math.min(left, wrap.width - tip.width));
  let top = bar.top - wrap.top - tip.height - 6;
  if (top < 0) top = bar.bottom - wrap.top + 6; // אין מקום למעלה – מתחת לעמודה
  chartTooltip.style.left = `${left}px`;
  chartTooltip.style.top = `${top}px`;
}

function hideTooltip() {
  chartTooltip.hidden = true;
}

// ---------- מחיר ----------

function formatPrice(t) {
  const currency = CURRENCIES.includes(t.currency) ? t.currency : CURRENCIES[0];
  return `${currency}${Number(t.price).toLocaleString('he-IL')}`;
}

// ---------- מילוי אוטומטי: קטלוג מובנה ----------

// מותגים שאי אפשר להבין מהקטלוג לבדו: [מותג, מזקקה, שם המותג בעברית אם הוא שונה מהמזקקה].
// בזכותם גם בקבוק שלא בקטלוג, כמו "Springbank 18", מקבל מזקקה ואזור.
const BRANDS = [
  ['Ardnamurchan', 'ארדנמורכן'],
  ['Armorik', 'ארמוריק'],
  ['Ballantine\'s', 'בלנטיין\'ס'],
  ['Ballechin', 'אדראדור', 'באלכין'],
  ['Bladnoch', 'בלדנוך'],
  ['Blanton\'s', 'באפלו טרייס', 'בלנטונס'],
  ['Bruichladdich', 'ברוכלאדי'],
  ['Buffalo Trace', 'באפלו טרייס'],
  ['Connemara', 'קונמרה'],
  ['Cotswolds', 'קוטסוולדס'],
  ['Drumshanbo', 'דרמשנבו'],
  ['Eagle Rare', 'באפלו טרייס', 'איגל רייר'],
  ['Edradour', 'אדראדור'],
  ['Elijah Craig', 'הבן היל', 'אלייז\'ה קרייג'],
  ['Evan Williams', 'הבן היל', 'אוון וויליאמס'],
  ['Filey Bay', 'פיילי ביי'],
  ['Gentleman Jack', 'ג\'ק דניאלס', 'ג\'נטלמן ג\'ק'],
  ['Golani', 'מזקקת רמת הגולן'],
  ['Hazelburn', 'ספרינגבנק', 'הייזלברן'],
  ['Hibiki', 'היביקי'],
  ['Inchmurrin', 'לוך לומונד', 'אינצ\'מורין'],
  ['Indri', 'אינדרי'],
  ['Jack Daniel\'s', 'ג\'ק דניאלס'],
  ['Jim Beam', 'ג\'ים בים'],
  ['Knob Creek', 'ג\'ים בים', 'נוב קריק'],
  ['Lagg', 'לאג'],
  ['Ledaig', 'טוברמורי', 'לדאיג'],
  ['Loch Lomond', 'לוך לומונד'],
  ['Longrow', 'ספרינגבנק', 'לונגרו'],
  ['Octomore', 'ברוכלאדי', 'אוקטומור'],
  ['Paul John', 'פול ג\'ון'],
  ['Port Charlotte', 'ברוכלאדי', 'פורט שרלוט'],
  ['Powers', 'פאוורס'],
  ['Springbank', 'ספרינגבנק'],
  ['Starward', 'סטארווארד'],
  ['Suntory', 'סאנטורי'],
  ['Tobermory', 'טוברמורי'],
  ['Tullamore', 'טולמור'],
  ['Wolfburn', 'וולפברן']
].map(([name, distillery, hebrew = distillery]) => ({ words: tokens(name), distillery, hebrew }));

// בקבוקים מוכרים: [שם, מזקקה, אזור, גיל, אחוז אלכוהול, סוג חבית, כינויים נוספים]
// הנתונים מהמהדורה הרגילה של כל בקבוק; במהדורות מסוימות הם יכולים להשתנות מעט.
// שדה ריק = לא ידוע או משתנה בין מהדורות, ואז הוא נשאר למילוי ידני.
const CATALOG = [
  // איילה
  ['Ardbeg 10', 'ארדבג', 'איילה', '10', '46', 'בורבון'],
  ['Ardbeg Uigeadail', 'ארדבג', 'איילה', '', '54.2', 'בורבון + שרי'],
  ['Laphroaig 10', 'לפרויג', 'איילה', '10', '40', 'בורבון'],
  ['Laphroaig Quarter Cask', 'לפרויג', 'איילה', '', '48', 'בורבון'],
  ['Lagavulin 16', 'לגבולין', 'איילה', '16', '43', 'בורבון'],
  ['Lagavulin 8', 'לגבולין', 'איילה', '8', '48', 'בורבון'],
  ['Bowmore 12', 'בומור', 'איילה', '12', '40', 'בורבון + שרי'],
  ['Caol Ila 12', 'קאול אילה', 'איילה', '12', '43', 'בורבון'],
  ['Bunnahabhain 12', 'בונהאבן', 'איילה', '12', '46.3', 'בורבון + שרי'],
  ['Kilchoman Machir Bay', 'קילחומן', 'איילה', '', '46', 'בורבון + שרי'],
  ['Bruichladdich The Classic Laddie', 'ברוכלאדי', 'איילה', '', '50', 'בורבון', ['classic laddie']],
  ['Ardbeg An Oa', 'ארדבג', 'איילה', '', '46.6', ''],
  ['Ardbeg Corryvreckan', 'ארדבג', 'איילה', '', '57.1', ''],
  ['Ardbeg Wee Beastie', 'ארדבג', 'איילה', '', '47.4', ''],
  ['Ardnahoe Inaugural Release', 'ארדנהו', 'איילה', '', '50', ''],
  ['Ardnahoe Infinite Loch', 'ארדנהו', 'איילה', '', '50', ''],
  ['Bowmore 12 Sherry Oak', 'בומור', 'איילה', '12', '40', 'שרי'],
  ['Bowmore 15', 'בומור', 'איילה', '15', '43', ''],
  ['Bowmore 15 Sherry Oak', 'בומור', 'איילה', '15', '43', 'שרי'],
  ['Bowmore 18', 'בומור', 'איילה', '18', '43', ''],
  ['Bruichladdich Islay Barley', 'ברוכלאדי', 'איילה', '', '50', ''],
  ['Bunnahabhain 18', 'בונהאבן', 'איילה', '18', '46.3', 'בורבון + שרי'],
  ['Bunnahabhain Stiuireadair', 'בונהאבן', 'איילה', '', '46.3', 'שרי'],
  ['Bunnahabhain Toiteach A Dha', 'בונהאבן', 'איילה', '', '46.3', ''],
  ['Caol Ila Moch', 'קאול אילה', 'איילה', '', '43', 'בורבון'],
  ['Kilchoman Sanaig', 'קילחומן', 'איילה', '', '46', 'שרי'],
  ['Lagavulin Distillers Edition', 'לגבולין', 'איילה', '', '', ''],
  ['Laphroaig 10 Cask Strength', 'לפרויג', 'איילה', '10', '', ''],
  ['Laphroaig Lore', 'לפרויג', 'איילה', '', '', ''],
  ['Laphroaig Select', 'לפרויג', 'איילה', '', '40', ''],
  ['Port Charlotte 10', 'ברוכלאדי', 'איילה', '10', '50', 'בורבון + יין'],
  // ספייסייד
  ['Glenfiddich 12', 'גלנפידיך', 'ספייסייד', '12', '40', 'בורבון + שרי'],
  ['Glenfiddich 15 Solera', 'גלנפידיך', 'ספייסייד', '15', '40', 'בורבון + שרי', ['glenfiddich 15']],
  ['The Glenlivet 12', 'גלנליווט', 'ספייסייד', '12', '40', 'בורבון + שרי', ['glenlivet 12']],
  ['Macallan 12 Double Cask', 'מקאלן', 'ספייסייד', '12', '40', 'שרי'],
  ['Macallan 12 Sherry Oak', 'מקאלן', 'ספייסייד', '12', '40', 'שרי'],
  ['Balvenie 12 DoubleWood', 'בלוויני', 'ספייסייד', '12', '40', 'בורבון + שרי', ['balvenie 12 double wood']],
  ['Balvenie 14 Caribbean Cask', 'בלוויני', 'ספייסייד', '14', '43', 'בורבון + רום'],
  ['Aberlour 12', 'אברלאואר', 'ספייסייד', '12', '40', 'בורבון + שרי'],
  ['Glenfarclas 105', 'גלנפארקלס', 'ספייסייד', '', '60', 'שרי'],
  ['Glenfarclas 12', 'גלנפארקלס', 'ספייסייד', '12', '43', 'שרי'],
  ['GlenAllachie 12', 'גלנאלאכי', 'ספייסייד', '12', '46', 'שרי'],
  ['Mortlach 12', 'מורטלאך', 'ספייסייד', '12', '43.4', 'בורבון + שרי'],
  ['Cardhu 12', 'קארדו', 'ספייסייד', '12', '40', 'בורבון'],
  ['Aberlour 16', 'אברלאואר', 'ספייסייד', '16', '40', ''],
  ['Aberlour 18', 'אברלאואר', 'ספייסייד', '18', '43', ''],
  ['Aberlour A\'bunadh', 'אברלאואר', 'ספייסייד', '', '', ''],
  ['Aberlour Casg Annamh', 'אברלאואר', 'ספייסייד', '', '48', ''],
  ['BenRiach The Original Ten', 'בנריאך', 'ספייסייד', '10', '43', '', ['benriach 10']],
  ['BenRiach The Smoky Ten', 'בנריאך', 'ספייסייד', '10', '46', '', ['benriach smoky 10']],
  ['BenRiach The Twelve', 'בנריאך', 'ספייסייד', '12', '46', '', ['benriach 12']],
  ['BenRiach The Smoky Twelve', 'בנריאך', 'ספייסייד', '12', '46', '', ['benriach smoky 12']],
  ['BenRiach The Sixteen', 'בנריאך', 'ספייסייד', '16', '43', '', ['benriach 16']],
  ['BenRiach The Twenty One', 'בנריאך', 'ספייסייד', '21', '46', '', ['benriach 21']],
  ['Benrinnes 15 Flora & Fauna', 'בנרינס', 'ספייסייד', '15', '43', 'שרי', ['benrinnes 15']],
  ['Benromach 10', 'בנרומאך', 'ספייסייד', '10', '', ''],
  ['Benromach 15', 'בנרומאך', 'ספייסייד', '15', '43', 'בורבון + שרי'],
  ['Cragganmore 12', 'קראגנמור', 'ספייסייד', '12', '40', 'בורבון'],
  ['Craigellachie 13', 'קרייגלאכי', 'ספייסייד', '13', '46', ''],
  ['Craigellachie 17', 'קרייגלאכי', 'ספייסייד', '17', '46', ''],
  ['Dailuaine 16 Flora & Fauna', 'דאלוויין', 'ספייסייד', '16', '43', 'שרי', ['dailuaine 16']],
  ['Glen Grant 12', 'גלן גרנט', 'ספייסייד', '12', '43', ''],
  ['Glen Grant The Major\'s Reserve', 'גלן גרנט', 'ספייסייד', '', '40', ''],
  ['Glen Moray Classic', 'גלן מוריי', 'ספייסייד', '', '40', ''],
  ['Glen Moray 12', 'גלן מוריי', 'ספייסייד', '12', '40', ''],
  ['Glen Moray 15', 'גלן מוריי', 'ספייסייד', '15', '40', ''],
  ['GlenAllachie 15', 'גלנאלאכי', 'ספייסייד', '15', '46', 'שרי'],
  ['GlenAllachie 18', 'גלנאלאכי', 'ספייסייד', '18', '46', 'שרי'],
  ['Glenburgie 15', 'גלנבורגי', 'ספייסייד', '15', '40', ''],
  ['Glenfarclas 15', 'גלנפארקלס', 'ספייסייד', '15', '46', ''],
  ['Glenfiddich 18', 'גלנפידיך', 'ספייסייד', '18', '40', '', ['glenfiddich 18 small batch reserve']],
  ['Glenfiddich Fire & Cane', 'גלנפידיך', 'ספייסייד', '', '43', ''],
  ['Glenfiddich IPA', 'גלנפידיך', 'ספייסייד', '', '43', '', ['glenfiddich ipa experiment']],
  ['Knockando 12', 'נוקנדו', 'ספייסייד', '12', '43', 'בורבון'],
  ['Linkwood 12 Flora & Fauna', 'לינקווד', 'ספייסייד', '12', '43', 'בורבון', ['linkwood 12']],
  ['Macallan 15 Double Cask', 'מקאלן', 'ספייסייד', '15', '43', 'שרי'],
  ['Macallan 18 Double Cask', 'מקאלן', 'ספייסייד', '18', '43', 'שרי'],
  ['Macallan 18 Sherry Oak', 'מקאלן', 'ספייסייד', '18', '43', 'שרי'],
  ['Mortlach 16', 'מורטלאך', 'ספייסייד', '16', '43.4', 'שרי'],
  ['The Singleton of Dufftown 12', 'דאפטאון', 'ספייסייד', '12', '40', '', ['singleton 12', 'singleton dufftown 12']],
  ['The Singleton of Dufftown 15', 'דאפטאון', 'ספייסייד', '15', '40', '', ['singleton 15', 'singleton dufftown 15']],
  ['The Singleton of Dufftown 18', 'דאפטאון', 'ספייסייד', '18', '40', '', ['singleton 18', 'singleton dufftown 18']],
  ['Tamdhu 12', 'טאמדו', 'ספייסייד', '12', '43', ''],
  ['Tamdhu 15', 'טאמדו', 'ספייסייד', '15', '46', 'שרי'],
  ['Tamdhu 18', 'טאמדו', 'ספייסייד', '18', '46', 'שרי'],
  ['Tomintoul 10', 'טומינטול', 'ספייסייד', '10', '40', 'בורבון'],
  ['Tomintoul 16', 'טומינטול', 'ספייסייד', '16', '40', 'בורבון'],
  // היילנדס
  ['Glenmorangie Original', 'גלנמורנג\'י', 'היילנדס', '10', '40', 'בורבון', ['glenmorangie 10']],
  ['Glenmorangie Lasanta', 'גלנמורנג\'י', 'היילנדס', '12', '43', 'בורבון + שרי'],
  ['Glenmorangie Quinta Ruban', 'גלנמורנג\'י', 'היילנדס', '14', '46', 'בורבון + פורט'],
  ['Dalmore 12', 'דאלמור', 'היילנדס', '12', '40', 'בורבון + שרי'],
  ['Oban 14', 'אובן', 'היילנדס', '14', '43', 'בורבון'],
  ['Clynelish 14', 'קליינליש', 'היילנדס', '14', '46', 'בורבון'],
  ['GlenDronach 12', 'גלנדרונאך', 'היילנדס', '12', '43', 'שרי'],
  ['Old Pulteney 12', 'אולד פולטני', 'היילנדס', '12', '40', 'בורבון'],
  ['Aberfeldy 12', 'אברפלדי', 'היילנדס', '12', '40', ''],
  ['Aberfeldy 16', 'אברפלדי', 'היילנדס', '16', '40', ''],
  ['Aberfeldy 21', 'אברפלדי', 'היילנדס', '21', '40', ''],
  ['Ardnamurchan AD/', 'ארדנמורכן', 'היילנדס', '', '46.8', ''],
  ['Balblair 12', 'בלבלייר', 'היילנדס', '12', '46', ''],
  ['Ballechin 10', 'אדראדור', 'היילנדס', '10', '46', ''],
  ['Ben Nevis 10', 'בן נוויס', 'היילנדס', '10', '46', ''],
  ['Blair Athol 12 Flora & Fauna', 'בלייר את\'ול', 'היילנדס', '12', '43', 'שרי', ['blair athol 12']],
  ['Dalwhinnie 15', 'דאלוויני', 'היילנדס', '15', '43', 'בורבון'],
  ['Dalwhinnie Winter\'s Gold', 'דאלוויני', 'היילנדס', '', '43', 'בורבון'],
  ['Deanston 12', 'דינסטון', 'היילנדס', '12', '46.3', 'בורבון'],
  ['Deanston 18', 'דינסטון', 'היילנדס', '18', '46.3', 'בורבון'],
  ['Deanston Virgin Oak', 'דינסטון', 'היילנדס', '', '46.3', ''],
  ['Edradour 10', 'אדראדור', 'היילנדס', '10', '', ''],
  ['Fettercairn 12', 'פטרקיירן', 'היילנדס', '12', '40', ''],
  ['Fettercairn 16', 'פטרקיירן', 'היילנדס', '16', '46.4', ''],
  ['Glen Garioch 12', 'גלן גירי', 'היילנדס', '12', '48', ''],
  ['Glen Garioch Founder\'s Reserve', 'גלן גירי', 'היילנדס', '', '48', '', ['glen garioch 1797 founders reserve']],
  ['Glencadam 10', 'גלנקדם', 'היילנדס', '10', '46', 'בורבון'],
  ['Glencadam 13', 'גלנקדם', 'היילנדס', '13', '46', 'בורבון'],
  ['Glencadam 15', 'גלנקדם', 'היילנדס', '15', '46', 'בורבון'],
  ['GlenDronach 15 Revival', 'גלנדרונאך', 'היילנדס', '15', '46', '', ['glendronach 15']],
  ['Glenglassaugh 12', 'גלנגלאסו', 'היילנדס', '12', '45', ''],
  ['Glenglassaugh Portsoy', 'גלנגלאסו', 'היילנדס', '', '49.1', ''],
  ['Glenglassaugh Sandend', 'גלנגלאסו', 'היילנדס', '', '50.5', ''],
  ['Glengoyne 12', 'גלנגוין', 'היילנדס', '12', '43', 'שרי'],
  ['Glengoyne 15', 'גלנגוין', 'היילנדס', '15', '43', ''],
  ['Glenmorangie 18', 'גלנמורנג\'י', 'היילנדס', '18', '43', ''],
  ['Glenmorangie Nectar d\'Or', 'גלנמורנג\'י', 'היילנדס', '', '46', 'יין'],
  ['Glenmorangie Signet', 'גלנמורנג\'י', 'היילנדס', '', '46', ''],
  ['Glenturret 12', 'גלנטורט', 'היילנדס', '12', '46', ''],
  ['Inchmurrin 12', 'לוך לומונד', 'היילנדס', '12', '46', ''],
  ['Loch Lomond 12', 'לוך לומונד', 'היילנדס', '12', '46', 'בורבון'],
  ['Oban Distillers Edition', 'אובן', 'היילנדס', '', '43', 'שרי'],
  ['Royal Lochnagar 12', 'רויאל לוכנגר', 'היילנדס', '12', '43', 'בורבון + שרי'],
  ['Tomatin 12', 'טומאטין', 'היילנדס', '12', '43', 'בורבון + שרי'],
  ['Wolfburn Aurora', 'וולפברן', 'היילנדס', '', '46', ''],
  // האיים
  ['Talisker 10', 'טליסקר', 'האיים', '10', '45.8', 'בורבון'],
  ['Talisker Storm', 'טליסקר', 'האיים', '', '45.8', 'בורבון'],
  ['Highland Park 12', 'היילנד פארק', 'האיים', '12', '40', 'שרי'],
  ['Highland Park 18', 'היילנד פארק', 'האיים', '18', '43', 'שרי'],
  ['Arran 10', 'ארן', 'האיים', '10', '46', 'בורבון + שרי'],
  ['Jura 10', 'ג\'ורה', 'האיים', '10', '40', 'בורבון + שרי'],
  ['Arran 14', 'ארן', 'האיים', '14', '46', 'בורבון + שרי'],
  ['Arran Barrel Reserve', 'ארן', 'האיים', '', '43', 'בורבון'],
  ['Arran Quarter Cask', 'ארן', 'האיים', '', '56.2', 'בורבון'],
  ['Arran Sherry Cask', 'ארן', 'האיים', '', '55.8', 'שרי'],
  ['Highland Park 15', 'היילנד פארק', 'האיים', '15', '44', 'בורבון + שרי'],
  ['Lagg Kilmory Edition', 'לאג', 'האיים', '', '46', 'בורבון'],
  ['Ledaig 10', 'טוברמורי', 'האיים', '10', '46.3', 'בורבון'],
  ['Ledaig 18', 'טוברמורי', 'האיים', '18', '46.3', ''],
  ['Talisker 18', 'טליסקר', 'האיים', '18', '45.8', ''],
  ['Talisker Port Ruighe', 'טליסקר', 'האיים', '', '45.8', 'פורט'],
  ['Talisker Skye', 'טליסקר', 'האיים', '', '45.8', ''],
  ['Tobermory 12', 'טוברמורי', 'האיים', '12', '46.3', ''],
  // לואלנדס
  ['Glenkinchie 12', 'גלנקינצ\'י', 'לואלנדס', '12', '43', 'בורבון'],
  ['Auchentoshan American Oak', 'אוכנטושן', 'לואלנדס', '', '40', 'בורבון'],
  ['Auchentoshan Three Wood', 'אוכנטושן', 'לואלנדס', '', '43', 'בורבון + שרי'],
  ['Auchentoshan 12', 'אוכנטושן', 'לואלנדס', '12', '40', ''],
  ['Bladnoch Vinaya', 'בלדנוך', 'לואלנדס', '', '46.7', ''],
  // קמפבלטאון
  ['Springbank 10', 'ספרינגבנק', 'קמפבלטאון', '10', '46', 'בורבון + שרי'],
  ['Springbank 15', 'ספרינגבנק', 'קמפבלטאון', '15', '46', 'שרי'],
  ['Glen Scotia Double Cask', 'גלן סקוטיה', 'קמפבלטאון', '', '46', 'בורבון + שרי'],
  ['Kilkerran 12', 'קילקרן', 'קמפבלטאון', '12', '46', 'בורבון + שרי'],
  ['Glen Scotia 15', 'גלן סקוטיה', 'קמפבלטאון', '15', '46', ''],
  ['Glen Scotia 18', 'גלן סקוטיה', 'קמפבלטאון', '18', '46', ''],
  ['Glen Scotia Campbeltown Harbour', 'גלן סקוטיה', 'קמפבלטאון', '', '40', ''],
  ['Hazelburn 10', 'ספרינגבנק', 'קמפבלטאון', '10', '', ''],
  ['Longrow Peated', 'ספרינגבנק', 'קמפבלטאון', '', '46', '', ['longrow']],
  // בלנדים סקוטיים
  ['Ballantine\'s Finest', 'בלנטיין\'ס', 'סקוטלנד', '', '40', '', ['ballantines']],
  ['Chivas Regal 12', 'שיבאס ריגל', 'סקוטלנד', '12', '40', ''],
  ['Cutty Sark', 'קאטי סארק', 'סקוטלנד', '', '40', ''],
  ['Cutty Sark Prohibition', 'קאטי סארק', 'סקוטלנד', '', '50', ''],
  ['Johnnie Walker Red Label', 'ג\'וני ווקר', 'סקוטלנד', '', '40', ''],
  ['Johnnie Walker Black Label', 'ג\'וני ווקר', 'סקוטלנד', '12', '40', '', ['johnnie walker black label 12', 'johnnie walker black']],
  ['Johnnie Walker Double Black', 'ג\'וני ווקר', 'סקוטלנד', '', '40', ''],
  ['Johnnie Walker Green Label', 'ג\'וני ווקר', 'סקוטלנד', '15', '', '', ['johnnie walker green label 15', 'johnnie walker green']],
  ['Johnnie Walker Gold Label Reserve', 'ג\'וני ווקר', 'סקוטלנד', '', '40', '', ['johnnie walker gold label']],
  ['Johnnie Walker 18', 'ג\'וני ווקר', 'סקוטלנד', '18', '40', ''],
  ['Johnnie Walker Blue Label', 'ג\'וני ווקר', 'סקוטלנד', '', '40', ''],
  ['Monkey Shoulder', 'מאנקי שולדר', 'סקוטלנד', '', '', ''],
  // יפן
  ['Yamazaki 12', 'יאמאזאקי', 'יפן', '12', '43', 'בורבון + שרי + מיזונרה'],
  ['Hakushu 12', 'האקושו', 'יפן', '12', '43', 'בורבון + שרי'],
  ['Hibiki Harmony', 'היביקי', 'יפן', '', '43', 'בורבון + שרי + מיזונרה'],
  ['Nikka From the Barrel', 'ניקה', 'יפן', '', '51.4', ''],
  ['Nikka Coffey Grain', 'ניקה', 'יפן', '', '45', 'בורבון'],
  ['Yoichi Single Malt', 'יואיצ\'י', 'יפן', '', '45', '', ['yoichi']],
  ['Akashi Blended', 'אקאשי', 'יפן', '', '40', '', ['akashi']],
  ['Akashi Single Malt', 'אקאשי', 'יפן', '', '46', ''],
  ['Hakushu Distiller\'s Reserve', 'האקושו', 'יפן', '', '43', ''],
  ['Miyagikyo Single Malt', 'מיאגיקיו', 'יפן', '', '45', ''],
  ['Nikka Coffey Malt', 'ניקה', 'יפן', '', '45', ''],
  ['Nikka Days', 'ניקה', 'יפן', '', '40', ''],
  ['Suntory Toki', 'סאנטורי', 'יפן', '', '43', '', ['toki']],
  ['Yamazaki Distiller\'s Reserve', 'יאמאזאקי', 'יפן', '', '43', ''],
  // ישראל
  ['M&H Classic', 'מילק אנד האני', 'ישראל', '', '46', 'בורבון + יין', ['milk honey classic', 'milk and honey classic']],
  ['M&H Elements Sherry', 'מילק אנד האני', 'ישראל', '', '46', 'שרי', ['milk honey sherry', 'milk and honey sherry']],
  ['Golani Two Grain', 'מזקקת רמת הגולן', 'ישראל', '', '40', ''],
  ['M&H Elements Peated', 'מילק אנד האני', 'ישראל', '', '46', '', ['milk honey peated', 'milk and honey peated']],
  ['M&H Elements Red Wine', 'מילק אנד האני', 'ישראל', '', '46', 'בורבון + יין', ['milk honey red wine', 'milk and honey red wine']],
  // אירלנד
  ['Jameson', 'ג\'יימסון', 'אירלנד', '', '40', 'בורבון + שרי'],
  ['Redbreast 12', 'רדברסט', 'אירלנד', '12', '40', 'בורבון + שרי'],
  ['Green Spot', 'גרין ספוט', 'אירלנד', '', '40', 'בורבון + שרי'],
  ['Teeling Small Batch', 'טילינג', 'אירלנד', '', '46', 'רום'],
  ['Bushmills Original', 'בושמילס', 'אירלנד', '', '40', ''],
  ['Bushmills Black Bush', 'בושמילס', 'אירלנד', '', '40', '', ['black bush']],
  ['Bushmills 10', 'בושמילס', 'אירלנד', '10', '40', ''],
  ['Bushmills 16', 'בושמילס', 'אירלנד', '16', '40', ''],
  ['Bushmills 21', 'בושמילס', 'אירלנד', '21', '40', ''],
  ['Connemara Peated', 'קונמרה', 'אירלנד', '', '40', '', ['connemara']],
  ['Drumshanbo Single Pot Still', 'דרמשנבו', 'אירלנד', '', '43', ''],
  ['Powers John\'s Lane 12', 'פאוורס', 'אירלנד', '12', '46', '', ['powers johns lane']],
  ['Redbreast 15', 'רדברסט', 'אירלנד', '15', '46', ''],
  ['Teeling Single Grain', 'טילינג', 'אירלנד', '', '46', ''],
  ['Tullamore D.E.W.', 'טולמור', 'אירלנד', '', '', '', ['tullamore dew']],
  ['Yellow Spot 12', 'ילו ספוט', 'אירלנד', '12', '46', '', ['yellow spot']],
  // ארה״ב
  ['Buffalo Trace', 'באפלו טרייס', 'ארה״ב', '', '45', 'אלון אמריקאי חדש'],
  ['Maker\'s Mark', 'מייקרס מארק', 'ארה״ב', '', '45', 'אלון אמריקאי חדש', ['makers mark']],
  ['Woodford Reserve', 'וודפורד ריזרב', 'ארה״ב', '', '43.2', 'אלון אמריקאי חדש'],
  ['Wild Turkey 101', 'ווילד טורקי', 'ארה״ב', '', '50.5', 'אלון אמריקאי חדש'],
  ['Blanton\'s Original', 'באפלו טרייס', 'ארה״ב', '', '46.5', 'אלון אמריקאי חדש', ['blantons original single barrel', 'blantons']],
  ['Blanton\'s Gold Edition', 'באפלו טרייס', 'ארה״ב', '', '51.5', 'אלון אמריקאי חדש'],
  ['Bulleit Bourbon', 'בולט', 'ארה״ב', '', '45', 'אלון אמריקאי חדש'],
  ['Bulleit Rye', 'בולט', 'ארה״ב', '', '45', '', ['bulleit 95 rye']],
  ['Eagle Rare 10', 'באפלו טרייס', 'ארה״ב', '10', '', 'אלון אמריקאי חדש', ['eagle rare']],
  ['Elijah Craig Small Batch', 'הבן היל', 'ארה״ב', '', '47', 'אלון אמריקאי חדש'],
  ['Evan Williams', 'הבן היל', 'ארה״ב', '', '43', 'אלון אמריקאי חדש', ['evan williams black']],
  ['Evan Williams Bottled in Bond', 'הבן היל', 'ארה״ב', '', '50', 'אלון אמריקאי חדש'],
  ['Four Roses', 'פור רוזס', 'ארה״ב', '', '40', 'אלון אמריקאי חדש', ['four roses bourbon']],
  ['Four Roses Small Batch', 'פור רוזס', 'ארה״ב', '', '45', 'אלון אמריקאי חדש'],
  ['Four Roses Single Barrel', 'פור רוזס', 'ארה״ב', '', '50', 'אלון אמריקאי חדש'],
  ['Gentleman Jack', 'ג\'ק דניאלס', 'ארה״ב', '', '40', ''],
  ['Jack Daniel\'s Old No. 7', 'ג\'ק דניאלס', 'ארה״ב', '', '', '', ['jack daniels']],
  ['Jim Beam White Label', 'ג\'ים בים', 'ארה״ב', '', '40', 'אלון אמריקאי חדש', ['jim beam', 'jim beam white']],
  ['Knob Creek 9', 'ג\'ים בים', 'ארה״ב', '9', '50', 'אלון אמריקאי חדש'],
  ['Knob Creek Rye', 'ג\'ים בים', 'ארה״ב', '', '50', ''],
  ['Maker\'s Mark 46', 'מייקרס מארק', 'ארה״ב', '', '', ''],
  // עוד מדינות
  ['Kavalan Classic', 'קוואלאן', 'טייוואן', '', '40', ''],
  ['Amrut Fusion', 'אמרוט', 'הודו', '', '50', 'בורבון'],
  ['Amrut Peated', 'אמרוט', 'הודו', '', '46', '', ['amrut peated indian']],
  ['Indri Trini', 'אינדרי', 'הודו', '', '46', 'בורבון + יין + שרי', ['indri trini three wood']],
  ['Paul John Brilliance', 'פול ג\'ון', 'הודו', '', '', ''],
  ['Kavalan Concertmaster Sherry', 'קוואלאן', 'טייוואן', '', '40', 'שרי', ['kavalan concertmaster sherry cask finish']],
  ['Kavalan Distillery Select No. 1', 'קוואלאן', 'טייוואן', '', '40', '', ['kavalan distillery select']],
  ['Kavalan Triple Sherry', 'קוואלאן', 'טייוואן', '', '', 'שרי', ['kavalan triple sherry cask']],
  ['Starward Nova', 'סטארווארד', 'אוסטרליה', '', '41', ''],
  ['Armorik Classic', 'ארמוריק', 'צרפת', '', '46', ''],
  ['Cotswolds Signature', 'קוטסוולדס', 'אנגליה', '', '46', '', ['cotswold whisky']],
  ['Filey Bay Flagship', 'פיילי ביי', 'אנגליה', '', '46', '', ['filey bay']],
  ['Canadian Club', 'קנדיאן קלאב', 'קנדה', '', '40', '']
].map(([name, distillery, region, age, abv, cask, aliases = []]) => ({
  name, distillery, region, age, abv, cask,
  // גם השם בעברית עובד, למשל "טליסקר 10"
  keys: [name, ...aliases, age ? `${hebrewBrand(name, distillery)} ${age}` : ''].filter(Boolean).map(tokens)
}));

// השם העברי של המותג. בדרך כלל הוא שם המזקקה, אבל Ledaig למשל הוא "לדאיג" ולא "טוברמורי"
function hebrewBrand(name, distillery) {
  const brand = BRANDS.find(b => startsWith(tokens(name), b.words));
  return brand ? brand.hebrew : distillery;
}

// הופך שם למילים "נקיות", כדי ש-"Talisker 10 Year Old" ו-"talisker 10yo" ייחשבו אותו בקבוק
function tokens(text) {
  return text
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')                  // "ù" → "u"
    .toLocaleLowerCase()
    .replace(/[-–/]/g, ' ')                                            // "10-year-old" → "10 year old"
    .replace(/\d+([.,]\d+)?\s*(%|ml\b|cl\b)/g, ' ')                    // "46%" ו-"700ml" הם לא חלק מהשם
    .replace(/(\d+)\s*(years?\s*old|years?|yo|y\.o\.?|שנים|שנה)/g, '$1') // "10 year old" → "10"
    .replace(/single malt|\bscotch\b|\bwhiske?y\b/g, ' ')              // מילים שמופיעות כמעט בכל תווית
    .replace(/['’`׳]/g, '')                                            // "Maker's" → "makers"
    .replace(/[&"״.,()]/g, ' ')
    .split(/\s+/)
    .filter(w => w && w !== 'the');
}

function includesAll(words, part) {
  return part.every(w => words.includes(w));
}

function startsWith(words, start) {
  return start.length > 0 && start.every((w, i) => words[i] === w);
}

const CATALOG_FIELDS = ['distillery', 'region', 'age', 'abv', 'cask'];

// רק הפרטים שזהים בכל הבקבוקים שברשימה (אם יש בקבוק אחד – כל הפרטים שלו)
function sharedFields(items, fields = CATALOG_FIELDS) {
  return Object.fromEntries(fields
    .filter(field => items.every(item => item[field] === items[0][field]))
    .map(field => [field, items[0][field]]));
}

// המילים שכל הבקבוקים של המזקקה מתחילים בהן, למשל "glen scotia"
function brandWords(distillery) {
  const names = CATALOG.filter(item => item.distillery === distillery).map(item => item.keys[0]);
  const end = names[0].findIndex((w, i) => /^\d+$/.test(w) || names.some(name => name[i] !== w));
  return end === -1 ? names[0] : names[0].slice(0, end);
}

// מחפש בקטלוג. מחזיר { exact, label, values }, או null אם אין שום דבר מתאים.
// exact = זה הבקבוק עצמו. אחרת values כולל רק פרטים שבטוח נכונים, כמו המזקקה והאזור.
function findInCatalog(name) {
  const query = tokens(name);
  if (!query.length) return null;

  // 1. אותן מילים בדיוק, בכל סדר
  let same = CATALOG.filter(item =>
    item.keys.some(key => key.length === query.length && includesAll(query, key) && includesAll(key, query)));
  if (same.length > 1) {
    // כמה בקבוקים מתאימים, למשל "Akashi". אם הוקלד השם המלא של אחד מהם – זה הוא
    const typed = name.trim().toLowerCase();
    const full = same.filter(item => item.name.toLowerCase() === typed);
    if (full.length) same = full;
  }
  if (same.length === 1) return { exact: true, label: same[0].name, values: sharedFields(same) };

  // 2. הקלידו רק חלק מהשם, למשל "macallan 12" – אולי כמה בקבוקים מתאימים
  const partial = same.length ? same : CATALOG.filter(item => item.keys.some(key => includesAll(key, query)));
  if (partial.length === 1 && query.length >= 2) {
    // אם חסר גיל ("glen elgin") אי אפשר לדעת שזה הבקבוק
    const key = partial[0].keys.find(k => includesAll(k, query));
    if (!key.some(w => /^\d+$/.test(w) && !query.includes(w))) {
      return { exact: true, label: partial[0].name, values: sharedFields(partial) };
    }
  }
  if (partial.length) {
    const numbers = query.filter(w => /^\d+$/.test(w));
    const values = sharedFields(partial, partial.length > 1 && numbers.length
      ? CATALOG_FIELDS : ['distillery', 'region']);
    if (values.distillery) return { exact: false, label: partial[0].distillery, values };
  }

  // 3. הבקבוק לא בקטלוג, אבל המזקקה כן, למשל "Ardbeg Smokiverse"
  const brand = BRANDS.find(b => startsWith(query, b.words) || startsWith(query, tokens(b.hebrew)));
  const sister = CATALOG.find(item => brand
    ? item.distillery === brand.distillery
    : startsWith(query, brandWords(item.distillery)) || startsWith(query, tokens(item.distillery)));
  return sister
    ? { exact: false, label: sister.distillery, values: sharedFields([sister], ['distillery', 'region']) }
    : null;
}

// מה מולא אוטומטית (שדה ← ערך), ולאיזה שם. כך אם השם משתנה, הפרטים הישנים לא נשארים
const autoFilled = new Map();
let autofillName = '';

function rememberName() {
  autofillName = tokens(nameInput.value).join(' ');
}

// השם השתנה לבקבוק אחר: מנקים את מה שמולא לפי השם הקודם. מה שהוקלד ידנית נשאר.
// רווח או אות גדולה לא נחשבים שינוי.
function handleNameChange() {
  if (!autofillName || tokens(nameInput.value).join(' ') === autofillName) return;
  let cleared = 0;
  autoFilled.forEach((value, field) => {
    if (form.elements[field].value !== value) return; // שונה ידנית
    form.elements[field].value = '';
    cleared++;
  });
  const chatWasOpen = !chatHelp.hidden;
  resetAutofill();
  showChatHelp(chatWasOpen);
  if (cleared) setAutofillStatus('השם השתנה, אז ניקיתי את הפרטים שמולאו אוטומטית. אפשר למלא שוב.');
}

// ממלא רק שדות ריקים, ומחזיר כמה שדות מולאו
function fillEmptyFields(values) {
  let filled = 0;
  Object.entries(values).forEach(([field, value]) => {
    const input = form.elements[field];
    if (value && input && !input.value.trim()) {
      input.value = value;
      autoFilled.set(field, value);
      if (NUMBER_FIELDS.includes(field)) setNumberError(field, false);
      filled++;
    }
  });
  return filled;
}

function setAutofillStatus(text, isError = false) {
  autofillStatus.textContent = text;
  autofillStatus.classList.toggle('is-error', isError);
}

// הכפתור "מילוי אוטומטי": ממלא מהקטלוג, ומה שלא נמצא שם – בעזרת צ'אט
function autofill() {
  const name = nameInput.value.trim();
  if (!name) {
    setAutofillStatus('כתוב קודם את שם הבקבוק.', true);
    nameInput.focus();
    return;
  }

  rememberName();
  const found = findInCatalog(name);
  const filled = found ? fillEmptyFields(found.values) : 0;
  if (found && found.exact) {
    setAutofillStatus(filled
      ? `מולאו ${filled} שדות מהקטלוג (${found.label}). כדאי להשוות לתווית.`
      : `נמצא בקטלוג (${found.label}), אבל השדות כבר מלאים.`);
    // בקבוק שאחוז האלכוהול שלו משתנה או לא ידוע – הצ'אט יכול להשלים
    const missingAbv = !form.elements.abv.value.trim();
    if (missingAbv) autofillStatus.append(' אחוז האלכוהול חסר. אפשר לבדוק בתווית, או בעזרת צ\'אט:');
    showChatHelp(missingAbv);
    return;
  }

  setAutofillStatus(filled
    ? `לא מצאתי את הבקבוק המדויק, אז מילאתי רק מה שבטוח (${found.label}). את השאר אפשר להשלים בעזרת צ'אט:`
    : 'הבקבוק לא נמצא בקטלוג. אפשר להיעזר בצ\'אט:');
  showChatHelp(true);
}

// ---------- מילוי אוטומטי: עזרה מצ'אט AI ----------
// היומן לא שולח כלום לאינטרנט: המשתמש מעתיק שאלה, ומדביק כאן את התשובה.

const CHAT_LABELS = {
  name: 'הבקבוק שזוהה', distillery: 'מזקקה', region: 'אזור / מדינה',
  age: 'גיל', abv: 'אחוז אלכוהול', cask: 'סוג חבית'
};

let chatValues = null; // הפרטים מהתשובה האחרונה, שמחכים לאישור

function setChatStatus(text, isError = false) {
  chatStatus.textContent = text;
  chatStatus.classList.toggle('is-error', isError);
}

function hideChatPreview() {
  chatValues = null;
  chatPreview.hidden = true;
  chatDetails.replaceChildren();
}

function showChatHelp(show) {
  chatHelp.hidden = !show;
  chatBtn.setAttribute('aria-expanded', String(show));
}

// מצב התחלתי: כשפותחים, מנקים או סוגרים את הטופס
function resetAutofill() {
  setAutofillStatus('');
  setChatStatus('');
  hideChatPreview();
  chatAnswer.value = '';
  showChatHelp(false);
  autoFilled.clear();
  autofillName = '';
}

function chatQuestion(name) {
  return `מצא את הפרטים של בקבוק הוויסקי הזה: ${name}

החזר רק את המבנה הבא, כשהערכים ממולאים, בלי טקסט נוסף:
{"name": "", "distillery": "", "region": "", "age": "", "abv": "", "cask": ""}

- name: השם המלא של הבקבוק באנגלית.
- distillery: שם המזקקה בעברית.
- region: בעברית. לסקוטלנד אחד מאלה: איילה, ספייסייד, היילנדס, האיים, לואלנדס, קמפבלטאון. למדינה אחרת – שם המדינה.
- age: מספר השנים שעל התווית, רק מספר. אם אין גיל על התווית – להשאיר ריק.
- abv: אחוז האלכוהול, רק מספר.
- cask: סוגי החביות בעברית עם + ביניהם, למשל: בורבון + שרי.

אם אתה לא בטוח בפרט מסוים, השאר אותו ריק ואל תנחש. אל תשתמש במירכאות בתוך הערכים.`;
}

async function copyChatQuestion() {
  const name = nameInput.value.trim();
  if (!name) {
    setChatStatus('כתוב קודם את שם הבקבוק.', true);
    nameInput.focus();
    return;
  }
  rememberName();
  const question = chatQuestion(name);
  try {
    await navigator.clipboard.writeText(question);
    setChatStatus('השאלה הועתקה. עכשיו מדביקים אותה בצ\'אט.');
  } catch (e) {
    // הדפדפן חסם את ההעתקה – מציגים את השאלה כדי שאפשר יהיה להעתיק ידנית
    chatAnswer.value = question;
    hideChatPreview();
    chatAnswer.focus();
    chatAnswer.select();
    setChatStatus('ההעתקה נחסמה. השאלה מסומנת בתיבה: העתק אותה משם, ואז הדבק במקומה את התשובה.', true);
  }
}

// מוציא מהטקסט את הפרטים שבין { ל-}, גם אם יש טקסט מסביב. מחזיר null אם אי אפשר לקרוא.
// אם הועתקה כל השיחה, כולל השאלה, לוקחים את החלק האחרון שיש בו פרטים.
function parseChatAnswer(text) {
  const answers = (text.match(/\{[^{}]*\}/g) || []).map(parseChatPart).filter(Boolean);
  return answers.reverse().find(hasDetails) || answers[0] || null;
}

// האם יש כאן פרט שאפשר למלא? (השם לבדו לא נחשב)
function hasDetails(raw) {
  return Object.keys(cleanChatValues(raw)).some(field => field !== 'name');
}

function parseChatPart(part) {
  const json = part.replace(/ארה"ב/g, 'ארה״ב'); // מירכאות רגילות באמצע ערך שוברות את המבנה
  for (const attempt of [json, json.replace(/[“”„]/g, '"')]) {
    try { return JSON.parse(attempt); } catch (e) { /* מנסים את הגרסה הבאה */ }
  }
  return null;
}

// משאיר רק שדות מוכרים עם ערכים הגיוניים
function cleanChatValues(raw) {
  const values = {};
  Object.keys(CHAT_LABELS).forEach(field => {
    const value = raw[field];
    if (typeof value !== 'string' && typeof value !== 'number') return;
    let text = String(value).trim().slice(0, 100);
    if (NUMBER_FIELDS.includes(field)) {
      const number = /-?\d+(?:[.,]\d+)?/.exec(text); // "46%" → 46
      text = number ? number[0].replace(',', '.') : '';
      if (Number(text) <= 0 || !inFieldRange(field, text)) text = '';
    }
    if (text) values[field] = text;
  });
  return values;
}

function readChatAnswer() {
  hideChatPreview();
  if (!chatAnswer.value.trim()) {
    setChatStatus('הדבק קודם את התשובה של הצ\'אט.', true);
    chatAnswer.focus();
    return;
  }
  const raw = parseChatAnswer(chatAnswer.value);
  if (!raw) {
    setChatStatus('לא הצלחתי לקרוא את התשובה. ודא שהעתקת את כולה, כולל הסימנים { }.', true);
    return;
  }
  const { name, ...values } = cleanChatValues(raw);
  if (!Object.keys(values).length) {
    setChatStatus('אין בתשובה פרטים שאפשר למלא. אולי הודבקה השאלה, או שהצ\'אט לא מכיר את הבקבוק.', true);
    return;
  }

  Object.entries({ ...(name && { name }), ...values }).forEach(([field, value]) => {
    const dd = el('dd', '', value);
    dd.dir = 'auto';
    if (field !== 'name' && form.elements[field].value.trim()) {
      dd.append(' ', el('span', 'chat-note', '(השדה כבר מלא, לא ישתנה)'));
    }
    chatDetails.append(el('dt', '', CHAT_LABELS[field]), dd);
  });
  chatValues = values;
  chatPreview.hidden = false;
  rememberName();
  setChatStatus('התשובה נקראה. בדוק את הפרטים למטה.');
}

function fillFromChat() {
  if (!chatValues) return;
  const filled = fillEmptyFields(chatValues);
  chatAnswer.value = '';
  hideChatPreview();
  setChatStatus('');
  showChatHelp(false);
  setAutofillStatus(filled
    ? `מולאו ${filled} שדות מהצ'אט. כדאי להשוות לתווית.`
    : 'כל השדות כבר היו מלאים, אז שום דבר לא השתנה.');
  chatBtn.focus();
}

// ---------- תמונות הבקבוק ----------

const PHOTO_SIZE = 1280;   // הצד הארוך אחרי ההקטנה, בפיקסלים
const PHOTO_QUALITY = 0.8; // איכות ה-JPEG, מ-0 עד 1

// מקטין תמונה ומחזיר קובץ JPEG חדש. נכשל אם הקובץ אינו תמונה שהדפדפן מכיר.
// הציור מחדש גם משאיר בחוץ מידע נסתר שהמצלמה מוסיפה, כמו מיקום הצילום.
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, PHOTO_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // ב-JPEG אין שקיפות, ובלי זה רקע שקוף יהפוך לשחור
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', PHOTO_QUALITY));
    if (!blob) throw new Error('toBlob failed');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// תמונה להצגה בדף. הכתובת הזמנית משתחררת אחרי הטעינה, כדי לא לתפוס זיכרון
function photoImage(blob, alt) {
  const img = el('img');
  img.alt = alt;
  const url = URL.createObjectURL(blob);
  img.onload = img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
  return img;
}

function setPhotoStatus(text, isError = false) {
  photoStatus.textContent = text;
  photoStatus.classList.toggle('is-error', isError);
}

// מצייר מחדש את התמונות שבטופס, את המונה ואת מצב הכפתורים
function renderFormPhotos() {
  formPhotoList.hidden = !formPhotos.length;
  formPhotoList.replaceChildren(...formPhotos.map((blob, i) => {
    const item = el('div', 'photo-item');
    const remove = el('button', 'photo-remove', '×');
    remove.type = 'button';
    remove.disabled = photosBusy; // שההודעה "מכין את התמונות" לא תיעלם באמצע
    remove.setAttribute('aria-label', `הסרת תמונה ${i + 1}`);
    remove.addEventListener('click', () => removeFormPhoto(i));
    item.append(photoImage(blob, `תמונה ${i + 1}`), remove);
    if (formPhotos.length > 1) item.append(i === 0 ? el('span', 'photo-main', 'ראשית') : mainButton(i));
    return item;
  }));
  photosCount.textContent = `${formPhotos.length} מתוך ${MAX_PHOTOS}`;
  const locked = photosLocked() || formPhotos.length >= MAX_PHOTOS;
  photoCameraBtn.disabled = locked;
  photoUploadBtn.disabled = locked;
  submitBtn.disabled = photosBusy;    // שלא יישמרו רק חלק מהתמונות
  clearBtn.disabled = photosLoading;  // אחרת התמונות היו מופיעות אחרי הניקוי
}

// מצבים שבהם אי אפשר להוסיף תמונות
function photosLocked() {
  return photosBusy || photosLoading || photosLoadFailed;
}

// הכפתור שמתחת לכל תמונה שאינה הראשונה
function mainButton(index) {
  const btn = el('button', 'photo-make-main', 'הפיכה לראשית');
  btn.type = 'button';
  btn.disabled = photosBusy;
  btn.setAttribute('aria-label', `הפיכה לראשית, תמונה ${index + 1}`);
  btn.addEventListener('click', () => makeMainPhoto(index));
  return btn;
}

// התמונה הראשית היא פשוט הראשונה ברשימה, ולכן מעבירים את התמונה להתחלה
function makeMainPhoto(index) {
  const [photo] = formPhotos.splice(index, 1);
  formPhotos.unshift(photo);
  setPhotoStatus('התמונה הועברה למקום הראשון.');
  renderFormPhotos();
  // הכפתור שנלחץ נבנה מחדש, אז מחזירים את הפוקוס לכפתור דומה
  formPhotoList.querySelector('.photo-make-main').focus();
}

function removeFormPhoto(index) {
  formPhotos.splice(index, 1);
  setPhotoStatus('');
  renderFormPhotos();
  // הכפתור שנלחץ נעלם, אז מעבירים את הפוקוס לכפתור הסמוך
  const buttons = formPhotoList.querySelectorAll('.photo-remove');
  (buttons[Math.min(index, buttons.length - 1)] || photoUploadBtn).focus();
}

// מרוקן את התמונות מהטופס. השמורות יימחקו רק אם ילחצו אחר כך על "שמירה"
function clearFormPhotos() {
  formPhotos = [];
  photosBusy = false; // הכנה שעוד רצה שייכת לטופס הקודם, והיא תיעצר לבד
  if (!photosLoadFailed) setPhotoStatus('');
  renderFormPhotos();
}

// מתחיל טופס אחר: שוכח גם אילו תמונות היו שמורות
function resetPhotos() {
  loadedPhotos = [];
  loadedPhotosAt = undefined;
  photosLoading = false;
  photosLoadFailed = false;
  clearFormPhotos();
}

// בעריכה: מביא לטופס את התמונות השמורות של הטעימה
async function loadFormPhotos(id) {
  const target = formPhotos;
  photosLoading = true;
  renderFormPhotos();

  let photos = [];
  let savedAt;
  let failed = false;
  try {
    ({ photos, savedAt } = await getPhotoRecord(id));
  } catch (e) {
    failed = true;
  }
  if (target !== formPhotos) return; // בינתיים עברו לטופס אחר

  photosLoading = false;
  photosLoadFailed = failed;
  loadedPhotos = photos;
  loadedPhotosAt = savedAt;
  formPhotos = [...photos];
  if (failed) setPhotoStatus('לא הצלחתי לטעון את התמונות השמורות. השמירה לא תשנה אותן.', true);
  renderFormPhotos();
}

// מקטין את הקבצים שנבחרו ומוסיף אותם לטופס, עד MAX_PHOTOS
async function addPhotos(files) {
  if (photosLocked() || !files.length) return;
  const target = formPhotos;
  let failed = 0;
  let skipped = 0;

  photosBusy = true;
  setPhotoStatus('מכין את התמונות…');
  renderFormPhotos();
  for (const file of files) {
    if (target !== formPhotos) break; // הטופס נסגר או נוקה בינתיים
    if (target.length >= MAX_PHOTOS) {
      skipped++;
      continue;
    }
    try {
      target.push(await shrinkPhoto(file));
    } catch (e) {
      failed++;
    }
  }
  if (target !== formPhotos) return; // לא נוגעים בטופס שנפתח אחר כך
  photosBusy = false;
  renderFormPhotos();

  const messages = [];
  if (failed) messages.push(failed === 1 ? 'קובץ אחד לא נוסף, כי לא הצלחתי לקרוא אותו כתמונה.'
    : `${failed} קבצים לא נוספו, כי לא הצלחתי לקרוא אותם כתמונות.`);
  if (skipped) messages.push(`אפשר עד ${MAX_PHOTOS} תמונות, ולכן ` +
    (skipped === 1 ? 'קובץ אחד לא נוסף.' : `${skipped} קבצים לא נוספו.`));
  setPhotoStatus(messages.join(' '), messages.length > 0);
}

// ---------- שמירת התמונות (IndexedDB) ----------
// ב-localStorage יש מקום רק לכ-5 מגה-בייט, ולכן התמונות נשמרות במחסן הגדול של הדפדפן.
// לכל טעימה עם תמונות יש רשומה אחת: { tastingId, photos: [תמונה, ...], savedAt }
// אותה שעה נשמרת גם בטעימה (photosAt). כך הטקסט השמור משתנה, וחלונות אחרים יודעים להתעדכן.

const PHOTO_DB = 'whisky-journal';
const PHOTO_STORE = 'photos';

function openPhotoDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB, 1);
    // רץ רק בפעם הראשונה, כשהמחסן עוד לא קיים
    request.onupgradeneeded = () => request.result.createObjectStore(PHOTO_STORE, { keyPath: 'tastingId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// מבצע פעולה אחת במחסן, ומסתיים רק אחרי שהיא באמת נשמרה
async function withPhotoStore(mode, action) {
  const db = await openPhotoDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(PHOTO_STORE, mode);
      const request = action(transaction.objectStore(PHOTO_STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

// savedAt חסר כשאין תמונות, או כשהן נשמרו לפני שהוספנו אותו
async function getPhotoRecord(tastingId) {
  const record = await withPhotoStore('readonly', store => store.get(tastingId));
  return record || { photos: [] };
}

// מחליף את כל התמונות של הטעימה. רשימה ריקה מוחקת את הרשומה
async function putPhotos(tastingId, photos, savedAt) {
  if (!photos.length) return deletePhotos(tastingId);
  await withPhotoStore('readwrite', store => store.put({ tastingId, photos, savedAt }));
  // מבקשים מהדפדפן לא לפנות את הנתונים לבד כשחסר מקום. הוא רשאי לסרב
  navigator.storage?.persist?.().catch(() => {});
}

async function deletePhotos(tastingId) {
  await withPhotoStore('readwrite', store => store.delete(tastingId));
}

// ---------- שמירה קבועה בדפדפן (localStorage) ----------

const STORAGE_KEY = 'whisky-journal.tastings';

// הטקסט השמור כפי שהחלון הזה קרא או כתב אותו לאחרונה.
// אם באחסון יש משהו אחר – חלון אחר שינה את היומן.
let lastRaw = null;

// true כשיש באחסון נתונים פגומים שלא הצלחנו לגבות. אז לא שומרים, כדי לא לדרוס אותם.
let saveBlocked = false;

// הודעה על נתונים פגומים, שמוצגת אחרי שהיומן נטען
let loadWarning = '';

function readRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    return null; // האחסון חסום
  }
}

// הופך את הטקסט השמור לרשימה. damaged = משהו בו היה פגום
function parseTastings(raw) {
  try {
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return { items: [], damaged: true };
    // מדלגים על פריטים פגומים (למשל null או טעימה בלי שם), כדי שלא יפילו את כל הדף
    const items = saved.filter(t => t && typeof t === 'object' && typeof t.name === 'string');
    return { items, damaged: items.length !== saved.length };
  } catch (e) {
    return { items: [], damaged: true };
  }
}

function loadTastings() {
  const raw = readRaw();
  lastRaw = raw;
  if (raw === null) return []; // עוד לא נשמר כלום
  const { items, damaged } = parseTastings(raw);
  if (damaged) backupDamaged(raw, items);
  return items;
}

// שומר בצד את הטקסט המקורי לפני שהשמירה הבאה תדרוס אותו.
// לכל גיבוי מפתח משלו, כדי שגיבוי חדש לא ימחק גיבוי קודם.
function backupDamaged(raw, items) {
  try {
    localStorage.setItem(`${STORAGE_KEY}.backup-${new Date().toISOString()}`, raw);
  } catch (e) {
    saveBlocked = true;
    loadWarning = 'חלק מהנתונים השמורים פגומים, ולא הצלחתי לגבות אותם.\n' +
      'כדי לא למחוק אותם, היומן לא ישמור שינויים כרגע.';
    return;
  }
  saveTastings(items); // האחסון תקין שוב, וההודעה לא תחזור בכל פתיחה
  loadWarning = 'חלק מהנתונים השמורים היו פגומים, ולכן ייתכן שחסרות טעימות.\n' +
    'שמרתי בדפדפן עותק של הנתונים המקוריים. כדי לא לאבד אותו, אל תנקה את נתוני הדפדפן.';
}

// אם חלון אחר (למשל האפליקציה המותקנת) שינה את היומן – טוענים את הרשימה החדשה,
// כדי שהשמירה הבאה מכאן לא תמחק את מה שנוסף שם.
function syncFromStorage() {
  const raw = readRaw();
  if (raw === null || raw === lastRaw) return;
  const { items, damaged } = parseTastings(raw);
  if (damaged) return; // לא מחליפים רשימה טובה בנתונים פגומים
  lastRaw = raw;
  items.forEach(t => { if (!t.id) t.id = makeId(); });
  tastings.splice(0, tastings.length, ...items);
  photoBoxes.clear(); // אולי גם התמונות השתנו
  renderList();
}

function saveTastings(tastings) {
  if (saveBlocked) return false;
  try {
    const raw = JSON.stringify(tastings);
    localStorage.setItem(STORAGE_KEY, raw);
    lastRaw = raw;
    return true;
  } catch (e) {
    return false; // למשל: מצב גלישה פרטית או אחסון מלא
  }
}

// ---------- טיוטה ----------
// מה שהוקלד בטופס ועוד לא נשמר. כך הוא לא הולך לאיבוד אם הטלפון סוגר את היומן ברקע.

const DRAFT_KEY = 'whisky-journal.draft';

// הטיוטה שהחלון הזה כתב. כך לא מוחקים טיוטה של חלון אחר.
let draftRaw = null;

function saveDraft() {
  if (form.hidden) return;
  if (!textChanged()) {
    clearDraft();
    return;
  }
  const raw = JSON.stringify({ editingId, scoreEmpty, values: Object.fromEntries(new FormData(form)) });
  try {
    localStorage.setItem(DRAFT_KEY, raw);
    draftRaw = raw;
  } catch (e) {
    // האחסון מלא או חסום. לא מציגים הודעה, כי היא הייתה קופצת בכל הקלדה
  }
}

function clearDraft() {
  if (draftRaw === null) return;
  try {
    if (localStorage.getItem(DRAFT_KEY) === draftRaw) localStorage.removeItem(DRAFT_KEY);
  } catch (e) { /* האחסון חסום */ }
  draftRaw = null;
}

// בפתיחת היומן: אם נשארה טיוטה, מציעים להמשיך ממנה
function offerDraft() {
  let draft;
  try {
    draftRaw = localStorage.getItem(DRAFT_KEY);
    draft = JSON.parse(draftRaw);
  } catch (e) { /* טיוטה פגומה, נמחקת למטה */ }
  const values = draft && draft.values;
  if (!values || typeof values !== 'object') {
    clearDraft();
    return;
  }

  const name = String(values.name ?? '').trim();
  if (!confirm(`נשארה טעימה שלא נשמרה${name ? `: "${name}"` : ''}.\nלהמשיך למלא אותה?\n\n"ביטול" ימחק אותה.`)) {
    clearDraft();
    return;
  }

  // אם הטעימה שערכו נמחקה בינתיים, הטיוטה נפתחת כטעימה חדשה
  openForm(tastings.find(t => t.id === draft.editingId));
  FIELDS.forEach(field => {
    if (typeof values[field] === 'string') form.elements[field].value = values[field];
  });
  if (!currencySelect.value) currencySelect.value = CURRENCIES[0];
  scoreEmpty = draft.scoreEmpty === true;
  scoreValue.textContent = scoreEmpty ? '–' : scoreInput.value;
  saveDraft();
}

// מזהה ייחודי לכל טעימה, כדי לדעת איזו למחוק או לערוך
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function deleteTasting(id, name) {
  if (!confirm(`למחוק את הטעימה "${name}"?`)) return;
  syncFromStorage(); // אולי חלון אחר שמר משהו בזמן שהשאלה הייתה פתוחה
  const index = tastings.findIndex(t => t.id === id);
  if (index !== -1) tastings.splice(index, 1);
  if (saveTastings(tastings)) {
    // אם מחיקת התמונות נכשלה הן רק תופסות מקום, ולכן אין צורך בהודעה
    deletePhotos(id).catch(() => {});
  } else {
    alert('לא הצלחתי לעדכן את השמירה בדפדפן. הטעימה עלולה לחזור אחרי רענון.');
  }
  openIds.delete(id);
  photoBoxes.delete(id);
  if (editingId === id) closeForm(); // מחקו את הטעימה שבדיוק ערכו
  renderList();
}

// ---------- ייצוא (הורדת קובץ) ----------

function downloadJson(items, filename) {
  const payload = {
    app: 'whisky-journal',
    version: 1,
    exportedAt: new Date().toISOString(),
    tastings: items
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportAll() {
  if (!tastings.length) {
    alert('אין עדיין טעימות לייצא.');
    return;
  }
  downloadJson(tastings, `whisky-journal-${isoDate(new Date())}.json`);
}

function exportOne(t) {
  // מנקים משם הבקבוק תווים שאסור שיופיעו בשם של קובץ
  const safeName = t.name.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 40) || 'tasting';
  downloadJson([t], `whisky-${safeName}.json`);
}

// ---------- ייבוא (קריאת קובץ) ----------

// בודק טעימה שהגיעה מקובץ ומשאיר רק שדות מוכרים ותקינים
function cleanImported(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const t = {};
  FIELDS.forEach(field => {
    const value = raw[field];
    t[field] = typeof value === 'string' || typeof value === 'number'
      ? String(value).trim()
      : '';
  });

  if (!t.name) return null; // שם הבקבוק הוא חובה

  NUMBER_FIELDS.forEach(field => {
    if (t[field] && !inFieldRange(field, t[field])) t[field] = ''; // לא מספר, או מחוץ לטווח
  });
  if (!CURRENCIES.includes(t.currency) || !t.price) t.currency = t.price ? CURRENCIES[0] : '';
  if (t.score !== '') {
    const n = Number(t.score);
    t.score = Number.isFinite(n) ? String(Math.round(Math.min(100, Math.max(0, n)))) : '';
  }
  if (t.date && !toIso(t.date)) t.date = '';
  if (raw.favorite === true) t.favorite = true; // רק true מדויק נחשב מועדפת

  t.id = typeof raw.id === 'string' && /^[a-z0-9]{1,40}$/i.test(raw.id) ? raw.id : makeId();
  t.createdAt = typeof raw.createdAt === 'string' && !isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : new Date().toISOString();
  return t;
}

// האם בטעימה שבקובץ היה גיל, אלכוהול או מחיר לא תקין, שהניקוי השאיר ריק?
function lostNumber(raw, cleaned) {
  return NUMBER_FIELDS.some(field => String(raw[field] ?? '').trim() !== '' && cleaned[field] === '');
}

function countText(n) {
  return n === 1 ? 'טעימה אחת' : `${n} טעימות`;
}

async function importFromFile(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch (e) {
    alert('הקובץ שבחרת אינו קובץ טעימות תקין.');
    return;
  }

  // מקבלים גם קובץ ייצוא שלנו וגם רשימה פשוטה של טעימות
  const rawList = Array.isArray(parsed) ? parsed
    : parsed && Array.isArray(parsed.tastings) ? parsed.tastings
    : null;
  if (!rawList) {
    alert('הקובץ שבחרת אינו קובץ טעימות תקין.');
    return;
  }

  const withLost = new Set(); // טעימות שמספר לא תקין שלהן נשאר ריק
  const incoming = rawList.map(raw => {
    const t = cleanImported(raw);
    if (t && lostNumber(raw, t)) withLost.add(t);
    return t;
  }).filter(Boolean);
  if (!incoming.length) {
    alert('לא נמצאו טעימות בקובץ.');
    return;
  }

  const knownIds = new Set(tastings.map(t => t.id));
  const fresh = [];
  incoming.forEach(t => {
    if (knownIds.has(t.id)) return; // כבר קיימת ביומן
    knownIds.add(t.id);
    fresh.push(t);
  });
  const skipped = incoming.length - fresh.length;

  if (!fresh.length) {
    alert(`כל הטעימות בקובץ (${countText(incoming.length)}) כבר נמצאות ביומן.`);
    return;
  }

  let message = `בקובץ יש ${countText(incoming.length)}.`;
  if (skipped) message += `\nכבר נמצאות ביומן ולא יתווספו שוב: ${skipped}.`;
  const lost = fresh.filter(t => withLost.has(t)).length;
  if (lost) message += `\nגיל, אלכוהול או מחיר לא תקינים יישארו ריקים ב: ${countText(lost)}.`;
  message += `\n\nלהוסיף ${countText(fresh.length)} ליומן?`;
  if (!confirm(message)) return;

  // אולי חלון אחר שמר משהו בזמן שהשאלה הייתה פתוחה
  syncFromStorage();
  const idsNow = new Set(tastings.map(t => t.id));
  tastings.push(...fresh.filter(t => !idsNow.has(t.id)));
  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לשמור בדפדפן. הטעימות יוצגו עכשיו, אבל ייעלמו ברענון.');
  }
  renderList();
}

// ---------- הפעלה ----------

const tastings = loadTastings();
// לטעימות שנשמרו לפני שהיה מזהה – נותנים מזהה עכשיו
if (tastings.some(t => !t.id)) {
  tastings.forEach(t => { if (!t.id) t.id = makeId(); });
  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לעדכן את השמירה בדפדפן. היומן יעבוד, אבל שינויים עלולים להיעלם ברענון.');
  }
}
updateScoreLabel(); // הדפדפן לפעמים זוכר את מיקום הפס מהביקור הקודם
renderList();
if (loadWarning) alert(loadWarning);

// חלון אחר שמר: storage מגיע מיד, אבל לא לחלון ש"נרדם" ברקע.
// לכן בודקים שוב גם כשחוזרים לחלון.
window.addEventListener('storage', syncFromStorage);
window.addEventListener('pageshow', syncFromStorage);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveDraft(); // עוברים לאפליקציה אחרת
  else syncFromStorage();
});
window.addEventListener('pagehide', saveDraft);
form.addEventListener('input', saveDraft);
form.addEventListener('change', saveDraft);

// עבודה בלי אינטרנט: מפעילים את sw.js, ששומר עותק של קובצי היומן.
// זה אפשרי רק מכתובת אינטרנט, ולא כשפותחים את הקובץ בלחיצה כפולה.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // אם ההפעלה נכשלה היומן עובד כרגיל, רק בלי האפשרות לפתוח אותו בלי רשת
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

newBtn.addEventListener('click', () => openForm());
cancelBtn.addEventListener('click', cancelForm);
exportBtn.addEventListener('click', exportAll);
importBtn.addEventListener('click', () => importFile.click());

// מיון: לחיצה על כותרת של עמודה
sortHeaders.forEach(th => {
  th.querySelector('.sort-btn').addEventListener('click', () => {
    const key = th.dataset.sort;
    if (sortState.key === key) {
      sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
    } else {
      sortState.key = key;
      sortState.dir = DEFAULT_DIR[key];
    }
    renderList();
  });
});

// סינון: מתעדכן תוך כדי הקלדה או בחירה
filterText.addEventListener('input', () => renderList());
filterRegion.addEventListener('change', () => renderList());
// פס הציון מסנן כבר תוך כדי גרירה
filterScore.addEventListener('input', () => {
  updateScoreLabel();
  renderList();
});

// מיון מהרשימה הנפתחת, למשל "score-desc" = ציון, מהגבוה לנמוך
sortSelect.addEventListener('change', () => {
  const [key, dir] = sortSelect.value.split('-');
  if (!DEFAULT_DIR[key]) return;
  sortState.key = key;
  sortState.dir = dir;
  renderList();
});

// מילוי אוטומטי ועזרה מצ'אט
autofillBtn.addEventListener('click', autofill);
chatBtn.addEventListener('click', () => showChatHelp(chatHelp.hidden));
chatCopyBtn.addEventListener('click', copyChatQuestion);
chatReadBtn.addEventListener('click', readChatAnswer);
chatFillBtn.addEventListener('click', fillFromChat);
// התשובה השתנתה – התצוגה הקודמת כבר לא נכונה
chatAnswer.addEventListener('input', () => {
  hideChatPreview();
  setChatStatus('');
});

// תמונות: הכפתורים פותחים את שדות הקבצים המוסתרים
photoCameraBtn.addEventListener('click', () => photoCamera.click());
photoUploadBtn.addEventListener('click', () => photoUpload.click());
[photoCamera, photoUpload].forEach(input => {
  input.addEventListener('change', () => {
    const files = [...input.files]; // מעתיקים לפני האיפוס, שמרוקן את הרשימה
    input.value = ''; // כדי שאפשר יהיה לבחור שוב את אותו קובץ
    addPhotos(files);
  });
});

// תמונה מוגדלת. סגירה ב-Esc מובנית ב-dialog
viewerPrev.addEventListener('click', () => showPhoto(viewer.index - 1));
viewerNext.addEventListener('click', () => showPhoto(viewer.index + 1));
viewerClose.addEventListener('click', () => photoViewer.close());
photoViewer.addEventListener('click', event => {
  // לחיצה על הרקע שמסביב לתמונה
  if (event.target === photoViewer || event.target === viewerStage) photoViewer.close();
});
photoViewer.addEventListener('keydown', event => {
  // הדף מימין לשמאל, ולכן החץ שמאלה הוא "הבאה"
  if (event.key === 'ArrowLeft') showPhoto(viewer.index + 1);
  if (event.key === 'ArrowRight') showPhoto(viewer.index - 1);
});
photoViewer.addEventListener('close', () => viewerStage.replaceChildren());

// המפתח של Apify מגרסה קודמת כבר לא בשימוש, אז לא משאירים אותו בדפדפן
try { localStorage.removeItem('whisky-journal.apifyToken'); } catch (e) { /* האחסון חסום */ }

// לשוניות: לחיצה, או חצים במקלדת כשהפוקוס על לשונית
[tabJournal, tabStats].forEach(tab => {
  tab.addEventListener('click', () => showTab(tab === tabStats ? 'stats' : 'journal'));
  tab.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const other = tab === tabStats ? tabJournal : tabStats; // יש רק שתיים – החץ עובר לשנייה
    showTab(other === tabStats ? 'stats' : 'journal');
    other.focus();
  });
});

// הגרף מצויר לפי הרוחב, אז כשהחלון משנה גודל מציירים מחדש (פעם אחת לכל פריים)
let resizeFrame = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    // בטלפון גם גלילה (שורת הכתובת נעלמת) נחשבת שינוי גודל – מציירים רק אם הרוחב השתנה
    if (statsVisible() && Math.floor(regionChart.clientWidth) !== chartWidth) drawRegionChart();
  });
});

// נגיעה מחוץ לעמודות סוגרת את הבועית (בטלפון)
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.chart-row')) hideTooltip();
});

// "רק מועדפות": כל לחיצה מדליקה או מכבה את הסינון
filterFav.addEventListener('click', () => {
  setFavOnly(!favOnly());
  renderList();
});
filterClear.addEventListener('click', () => {
  clearFilters();
  renderList();
  filterText.focus();
});

importFile.addEventListener('change', () => {
  const file = importFile.files[0];
  importFile.value = ''; // כדי שאפשר יהיה לבחור שוב את אותו קובץ
  if (file) importFromFile(file);
});

// ניקוי הטופס: מחזיר את כל השדות למצב ההתחלתי, בלי לסגור את הטופס
clearBtn.addEventListener('click', () => {
  if (!confirm(hasFormPhotos() ? 'לנקות את כל השדות והתמונות בטופס?' : 'לנקות את כל השדות בטופס?')) return;
  resetForm();
  nameInput.focus();
});

scoreInput.addEventListener('input', () => {
  scoreEmpty = false; // הזיזו את הפס – עכשיו יש ציון
  scoreValue.textContent = scoreInput.value;
});

nameInput.addEventListener('input', () => {
  if (nameInput.value.trim()) {
    setNameError(false);
  }
  handleNameChange();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (photosBusy || page.inert) return; // תמונה עוד בהכנה, או שכבר שומרים

  const data = Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, String(value).trim()])
  );

  if (scoreEmpty) data.score = ''; // לטעימה לא היה ציון, ולא נתנו לה ציון עכשיו
  if (!data.price) data.currency = ''; // בלי מחיר אין טעם לשמור מטבע

  if (!data.name) {
    setNameError(true);
    nameInput.focus();
    return;
  }

  // גיל, אלכוהול ומחיר: מסמנים את כל השדות השגויים, והסמן קופץ לראשון
  const badNumbers = NUMBER_FIELDS.filter(field => !isNumberFieldValid(field));
  NUMBER_FIELDS.forEach(field => setNumberError(field, badNumbers.includes(field)));
  if (badNumbers.length) {
    form.elements[badNumbers[0]].focus();
    return;
  }

  // תאריך הוא לא שדה חובה, אבל אם מילאו אותו – הוא חייב להיות תקין
  if (data.date && !toIso(data.date)) {
    setDateError(true);
    dateInput.focus();
    return;
  }

  // טעימה חדשה, או כזו שנמחקה בזמן העריכה, מקבלת מזהה חדש
  const isNew = !tastings.some(t => t.id === editingId);
  const id = isNew ? makeId() : editingId;

  // קודם התמונות: אם הן נכשלות הטופס נשאר פתוח, ושום דבר לא הולך לאיבוד
  let photosAt = null; // יישאר null אם התמונות לא השתנו
  if (photosChanged() || (isNew && formPhotos.length)) {
    page.inert = true; // נועל את הדף לרגע, כדי שלחיצה נוספת לא תשמור פעמיים
    try {
      // חלון אחר שינה את התמונות מאז שהטופס נפתח? לא דורסים בלי לשאול
      if (!isNew && (await getPhotoRecord(id)).savedAt !== loadedPhotosAt &&
          !confirm('התמונות של הטעימה הזו השתנו בחלון אחר מאז שפתחת אותה.\n' +
            'להחליף אותן בתמונות שבטופס הזה?\n\n"ביטול" ישאיר את הטופס פתוח, בלי לשמור.')) {
        page.inert = false;
        submitBtn.focus();
        return;
      }
      photosAt = new Date().toISOString();
      await putPhotos(id, formPhotos, photosAt);
    } catch (e) {
      page.inert = false;
      alert('לא הצלחתי לשמור את התמונות, ולכן הטעימה עוד לא נשמרה.\n' +
        'אפשר לנסות שוב, או לבטל את השינוי בתמונות ולשמור רק את הטקסט.');
      submitBtn.focus();
      return;
    }
    page.inert = false;
    syncFromStorage(); // אולי חלון אחר שמר משהו בזמן שחיכינו
  }

  const index = tastings.findIndex(t => t.id === id);
  let saved;
  if (index !== -1) {
    // עריכה: מחליפים את הטעימה הקיימת ושומרים על המזהה ועל זמן ההוספה
    saved = { ...tastings[index], ...data };
    tastings[index] = saved;
  } else {
    saved = { ...data, id, createdAt: new Date().toISOString() };
    tastings.push(saved);
  }
  if (photosAt) saved.photosAt = photosAt;

  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לשמור את הטעימה בדפדפן. היא תוצג עכשיו, אבל תיעלם ברענון.');
  }

  // אם הסינון היה מסתיר את הטעימה ששמרנו – מנקים אותו כדי שתופיע
  if (!matchesFilter(saved)) clearFilters();
  showTab('journal'); // כדי שהטעימה ששמרנו תופיע בטבלה
  renderList(saved.id);
  closeForm();
  const card = list.querySelector(`[data-id="${saved.id}"]`);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

// בסוף, אחרי שכל הכפתורים והשדות כבר מחוברים
offerDraft();
