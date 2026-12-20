// יומן הוויסקי שלי – כל הקוד של העמוד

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
const filterClear = document.getElementById('filter-clear');
const filterCount = document.getElementById('filter-count');
const sortHeaders = [...document.querySelectorAll('th[data-sort]')];

// השדות של כל טעימה (לפי ה-name של שדות הטופס)
const FIELDS = ['name', 'distillery', 'region', 'age', 'abv', 'nose', 'palate', 'finish', 'score', 'date'];

// המזהה של הטעימה שעורכים עכשיו (null = מוסיפים טעימה חדשה)
let editingId = null;

// לפי איזו עמודה ממיינים, ובאיזה כיוון (asc = עולה, desc = יורד)
const sortState = { key: 'date', dir: 'desc' };
// הכיוון שבו כל עמודה מתחילה בלחיצה הראשונה
const DEFAULT_DIR = { name: 'asc', distillery: 'asc', region: 'asc', age: 'desc', abv: 'desc', score: 'desc', date: 'desc' };
const TEXT_KEYS = ['name', 'distillery', 'region'];

// השורות שפתוחות עכשיו (כדי שיישארו פתוחות אחרי מיון או סינון)
const openIds = new Set();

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

function setDateError(show) {
  dateInput.classList.toggle('invalid', show);
  dateError.hidden = !show;
}

function resetForm() {
  form.reset();
  dateInput.value = today();
  scoreValue.textContent = scoreInput.value;
  nameInput.classList.remove('invalid');
  nameError.hidden = true;
  setDateError(false);
}

// הוספת לוכסנים אוטומטית תוך כדי הקלדה: 16122026 → 16/12/2026
dateInput.addEventListener('input', () => {
  const digits = dateInput.value.replace(/\D/g, '').slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += '/' + digits.slice(2, 4);
  if (digits.length > 4) out += '/' + digits.slice(4);
  dateInput.value = out;
  if (toIso(out)) setDateError(false);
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
  resetForm();
  editingId = tasting ? tasting.id : null;

  if (tasting) {
    FIELDS.forEach(field => { form.elements[field].value = tasting[field] ?? ''; });
    scoreValue.textContent = scoreInput.value;
    formTitle.textContent = 'עריכת טעימה';
    submitBtn.textContent = 'שמירת שינויים';
  } else {
    formTitle.textContent = 'טעימה חדשה';
    submitBtn.textContent = 'שמירה';
  }

  form.hidden = false;
  homeActions.hidden = true;
  nameInput.focus();
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeForm() {
  form.hidden = true;
  homeActions.hidden = false;
  editingId = null;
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

// שורה אחת בטבלה
function renderRow(t) {
  const row = el('tr', 'tasting-row');
  row.dataset.id = t.id;
  row.tabIndex = 0; // מאפשר להגיע לשורה גם עם המקש Tab
  row.setAttribute('aria-expanded', String(openIds.has(t.id)));
  if (openIds.has(t.id)) row.classList.add('is-open');

  const nameCell = el('td', 'cell-name');
  nameCell.append(el('span', 'row-chevron', '▾'), t.name);

  const scoreCell = el('td', 'col-num');
  scoreCell.append(scoreBadge(t));

  row.append(
    nameCell,
    el('td', 'col-hide-sm', t.distillery || '–'),
    el('td', 'col-hide-sm', t.region || '–'),
    el('td', 'col-num col-hide-sm', t.age || '–'),
    el('td', 'col-num col-hide-sm', t.abv ? `${t.abv}%` : '–'),
    scoreCell,
    el('td', 'cell-date', t.date || '–')
  );

  row.addEventListener('click', () => toggleDetails(t, row));
  row.addEventListener('keydown', event => {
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

  // בטלפון עמודות המזקקה, האזור, הגיל והאלכוהול מוסתרות, ולכן הן מוצגות כאן
  const extra = el('div', 'sm-extra');
  const sub = [t.distillery, t.region].filter(Boolean).join(' · ');
  if (sub) extra.append(el('div', 'tasting-sub', sub));
  const chips = el('div', 'chips');
  if (t.age) chips.append(el('span', 'chip', `${t.age} שנים`));
  if (t.abv) chips.append(el('span', 'chip', `${t.abv}% אלכוהול`));
  if (chips.children.length) extra.append(chips);
  if (extra.children.length) cell.append(extra);

  const notes = el('dl', 'notes');
  [['ארומה', t.nose], ['טעם', t.palate], ['סיומת', t.finish]].forEach(([label, value]) => {
    if (value) {
      const wrap = el('div');
      wrap.append(el('dt', '', label), el('dd', '', value));
      notes.append(wrap);
    }
  });
  cell.append(notes.children.length ? notes : el('p', 'no-notes', 'אין הערות טעימה.'));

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

function isFiltering() {
  return Boolean(filterText.value.trim() || filterRegion.value || minScore() > 0);
}

function matchesFilter(t) {
  const query = filterText.value.trim().toLocaleLowerCase();
  if (query) {
    const text = [t.name, t.distillery, t.region, t.nose, t.palate, t.finish].join(' ').toLocaleLowerCase();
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
}

// ---------- שמירה קבועה בדפדפן (localStorage) ----------

const STORAGE_KEY = 'whisky-journal.tastings';

function loadTastings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return []; // נתונים פגומים או אחסון חסום – מתחילים מרשימה ריקה
  }
}

function saveTastings(tastings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tastings));
    return true;
  } catch (e) {
    return false; // למשל: מצב גלישה פרטית או אחסון מלא
  }
}

// מזהה ייחודי לכל טעימה, כדי לדעת איזו למחוק או לערוך
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function deleteTasting(id, name) {
  if (!confirm(`למחוק את הטעימה "${name}"?`)) return;
  const index = tastings.findIndex(t => t.id === id);
  if (index !== -1) tastings.splice(index, 1);
  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לעדכן את השמירה בדפדפן. הטעימה עלולה לחזור אחרי רענון.');
  }
  openIds.delete(id);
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
      ? String(value).trim().slice(0, 2000)
      : '';
  });

  if (!t.name) return null; // שם הבקבוק הוא חובה

  ['age', 'abv'].forEach(field => {
    if (t[field] && !Number.isFinite(Number(t[field]))) t[field] = '';
  });
  if (t.score !== '') {
    const n = Number(t.score);
    t.score = Number.isFinite(n) ? String(Math.round(Math.min(100, Math.max(0, n)))) : '';
  }
  if (t.date && !toIso(t.date)) t.date = '';

  t.id = typeof raw.id === 'string' && /^[a-z0-9]{1,40}$/i.test(raw.id) ? raw.id : makeId();
  t.createdAt = typeof raw.createdAt === 'string' && !isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : new Date().toISOString();
  return t;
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

  const incoming = rawList.map(cleanImported).filter(Boolean);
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
  message += `\n\nלהוסיף ${countText(fresh.length)} ליומן?`;
  if (!confirm(message)) return;

  tastings.push(...fresh);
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
  saveTastings(tastings);
}
updateScoreLabel(); // הדפדפן לפעמים זוכר את מיקום הפס מהביקור הקודם
renderList();

newBtn.addEventListener('click', () => openForm());
cancelBtn.addEventListener('click', closeForm);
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
  if (!confirm('לנקות את כל השדות בטופס?')) return;
  resetForm();
  nameInput.focus();
});

scoreInput.addEventListener('input', () => {
  scoreValue.textContent = scoreInput.value;
});

nameInput.addEventListener('input', () => {
  if (nameInput.value.trim()) {
    nameInput.classList.remove('invalid');
    nameError.hidden = true;
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();

  const data = Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, String(value).trim()])
  );

  if (!data.name) {
    nameInput.classList.add('invalid');
    nameError.hidden = false;
    nameInput.focus();
    return;
  }

  // תאריך הוא לא שדה חובה, אבל אם מילאו אותו – הוא חייב להיות תקין
  if (data.date && !toIso(data.date)) {
    setDateError(true);
    dateInput.focus();
    return;
  }

  const index = editingId ? tastings.findIndex(t => t.id === editingId) : -1;
  let saved;
  if (index !== -1) {
    // עריכה: מחליפים את הטעימה הקיימת ושומרים על המזהה ועל זמן ההוספה
    saved = { ...tastings[index], ...data };
    tastings[index] = saved;
  } else {
    saved = { ...data, id: makeId(), createdAt: new Date().toISOString() };
    tastings.push(saved);
  }

  if (!saveTastings(tastings)) {
    alert('לא הצלחתי לשמור את הטעימה בדפדפן. היא תוצג עכשיו, אבל תיעלם ברענון.');
  }

  // אם הסינון היה מסתיר את הטעימה ששמרנו – מנקים אותו כדי שתופיע
  if (!matchesFilter(saved)) clearFilters();
  renderList(saved.id);
  closeForm();
  const card = list.querySelector(`[data-id="${saved.id}"]`);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
