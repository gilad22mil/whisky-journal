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
const apifyBtn = document.getElementById('apify-btn');
const currencySelect = document.getElementById('f-currency');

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
  cancelAutofill();
  formSnapshot = formState();
}

// כל הערכים שבטופס עכשיו, כטקסט אחד שקל להשוות
function formState() {
  return JSON.stringify([...new FormData(form)]);
}

function hasUnsavedChanges() {
  return !form.hidden && formState() !== formSnapshot;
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
  // הטבלה זמינה גם כשהטופס פתוח – לא מוחקים בלי לשאול את מה שכבר הוקלד
  if (hasUnsavedChanges() &&
      !confirm('יש בטופס שינויים שלא נשמרו.\nלהמשיך ולמחוק אותם?')) return;
  resetForm();
  editingId = tasting ? tasting.id : null;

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
  cancelAutofill(); // אם חיפוש עוד רץ – התוצאה שלו כבר לא תמלא כלום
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

// בקבוקים מוכרים: [שם, מזקקה, אזור, גיל, אחוז אלכוהול, סוג חבית, כינויים נוספים]
// הנתונים מהמהדורה הרגילה של כל בקבוק; במהדורות מסוימות הם יכולים להשתנות מעט.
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
  // היילנדס
  ['Glenmorangie Original', 'גלנמורנג\'י', 'היילנדס', '10', '40', 'בורבון', ['glenmorangie 10']],
  ['Glenmorangie Lasanta', 'גלנמורנג\'י', 'היילנדס', '12', '43', 'בורבון + שרי'],
  ['Glenmorangie Quinta Ruban', 'גלנמורנג\'י', 'היילנדס', '14', '46', 'בורבון + פורט'],
  ['Dalmore 12', 'דאלמור', 'היילנדס', '12', '40', 'בורבון + שרי'],
  ['Oban 14', 'אובן', 'היילנדס', '14', '43', 'בורבון'],
  ['Clynelish 14', 'קליינליש', 'היילנדס', '14', '46', 'בורבון'],
  ['GlenDronach 12', 'גלנדרונאך', 'היילנדס', '12', '43', 'שרי'],
  ['Old Pulteney 12', 'אולד פולטני', 'היילנדס', '12', '40', 'בורבון'],
  // האיים
  ['Talisker 10', 'טליסקר', 'האיים', '10', '45.8', 'בורבון'],
  ['Talisker Storm', 'טליסקר', 'האיים', '', '45.8', 'בורבון'],
  ['Highland Park 12', 'היילנד פארק', 'האיים', '12', '40', 'שרי'],
  ['Highland Park 18', 'היילנד פארק', 'האיים', '18', '43', 'שרי'],
  ['Arran 10', 'ארן', 'האיים', '10', '46', 'בורבון + שרי'],
  ['Jura 10', 'ג\'ורה', 'האיים', '10', '40', 'בורבון + שרי'],
  // לואלנדס
  ['Glenkinchie 12', 'גלנקינצ\'י', 'לואלנדס', '12', '43', 'בורבון'],
  ['Auchentoshan American Oak', 'אוכנטושן', 'לואלנדס', '', '40', 'בורבון'],
  ['Auchentoshan Three Wood', 'אוכנטושן', 'לואלנדס', '', '43', 'בורבון + שרי'],
  // קמפבלטאון
  ['Springbank 10', 'ספרינגבנק', 'קמפבלטאון', '10', '46', 'בורבון + שרי'],
  ['Springbank 15', 'ספרינגבנק', 'קמפבלטאון', '15', '46', 'שרי'],
  ['Glen Scotia Double Cask', 'גלן סקוטיה', 'קמפבלטאון', '', '46', 'בורבון + שרי'],
  ['Kilkerran 12', 'קילקרן', 'קמפבלטאון', '12', '46', 'בורבון + שרי'],
  // יפן
  ['Yamazaki 12', 'יאמאזאקי', 'יפן', '12', '43', 'בורבון + שרי + מיזונרה'],
  ['Hakushu 12', 'האקושו', 'יפן', '12', '43', 'בורבון + שרי'],
  ['Hibiki Harmony', 'היביקי', 'יפן', '', '43', 'בורבון + שרי + מיזונרה'],
  ['Nikka From the Barrel', 'ניקה', 'יפן', '', '51.4', ''],
  ['Nikka Coffey Grain', 'ניקה', 'יפן', '', '45', 'בורבון'],
  ['Yoichi Single Malt', 'יואיצ\'י', 'יפן', '', '45', '', ['yoichi']],
  // ישראל
  ['M&H Classic', 'מילק אנד האני', 'ישראל', '', '46', 'בורבון + יין', ['milk honey classic', 'milk and honey classic']],
  ['M&H Elements Sherry', 'מילק אנד האני', 'ישראל', '', '46', 'שרי', ['milk honey sherry', 'milk and honey sherry']],
  ['Golani Two Grain', 'מזקקת רמת הגולן', 'ישראל', '', '40', ''],
  // אירלנד
  ['Jameson', 'ג\'יימסון', 'אירלנד', '', '40', 'בורבון + שרי'],
  ['Redbreast 12', 'רדברסט', 'אירלנד', '12', '40', 'בורבון + שרי'],
  ['Green Spot', 'גרין ספוט', 'אירלנד', '', '40', 'בורבון + שרי'],
  ['Teeling Small Batch', 'טילינג', 'אירלנד', '', '46', 'רום'],
  // ארה״ב
  ['Buffalo Trace', 'באפלו טרייס', 'ארה״ב', '', '45', 'אלון אמריקאי חדש'],
  ['Maker\'s Mark', 'מייקרס מארק', 'ארה״ב', '', '45', 'אלון אמריקאי חדש', ['makers mark']],
  ['Woodford Reserve', 'וודפורד ריזרב', 'ארה״ב', '', '43.2', 'אלון אמריקאי חדש'],
  ['Wild Turkey 101', 'ווילד טורקי', 'ארה״ב', '', '50.5', 'אלון אמריקאי חדש'],
  // עוד מדינות
  ['Kavalan Classic', 'קוואלאן', 'טייוואן', '', '40', ''],
  ['Amrut Fusion', 'אמרוט', 'הודו', '', '50', 'בורבון']
].map(([name, distillery, region, age, abv, cask, aliases = []]) => ({
  name, distillery, region, age, abv, cask,
  // גם השם בעברית עובד, למשל "טליסקר 10"
  keys: [name, ...aliases, age ? `${distillery} ${age}` : ''].filter(Boolean).map(tokens)
}));

// הופך שם למילים "נקיות", כדי ש-"Talisker 10 Year Old" ו-"talisker 10yo" ייחשבו אותו בקבוק
function tokens(text) {
  return text
    .toLocaleLowerCase()
    .replace(/[-–]/g, ' ')                                             // "10-year-old" → "10 year old"
    .replace(/(\d+)\s*(years?\s*old|years?|yo|y\.o\.?|שנים|שנה)/g, '$1') // "10 year old" → "10"
    .replace(/&/g, ' ')
    .replace(/['’"`״׳.,()]/g, ' ')
    .split(/\s+/)
    .filter(w => w && w !== 'the');
}

// מוצא את הבקבוק המתאים ביותר בקטלוג, או null
function findInCatalog(name) {
  const query = tokens(name);
  if (!query.length) return null;
  let best = null;
  let bestScore = 0;
  CATALOG.forEach(item => {
    item.keys.forEach(key => {
      let score = 0;
      if (key.every(w => query.includes(w))) {
        score = 100 + key.length;   // כל מילות הבקבוק נמצאות במה שהקלדת – התאמה חזקה
      } else if (query.length >= 2 && query.every(w => key.includes(w))) {
        score = query.length;       // הקלדת רק חלק מהשם (למשל "macallan 12") – התאמה חלשה
      }
      if (score > bestScore) {
        best = item;
        bestScore = score;
      }
    });
  });
  return best;
}

// ממלא רק שדות ריקים, ומחזיר כמה שדות מולאו
function fillEmptyFields(values) {
  let filled = 0;
  Object.entries(values).forEach(([field, value]) => {
    const input = form.elements[field];
    if (value && input && !input.value.trim()) {
      input.value = value;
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

// ---------- מילוי אוטומטי: חיפוש חי ב-Whiskybase (דרך Apify) ----------

const APIFY_TOKEN_KEY = 'whisky-journal.apifyToken';
const APIFY_RUN_URL = 'https://api.apify.com/v2/acts/mrdoe~whiskybase-scraper/run-sync-get-dataset-items?timeout=60';

let autofillRun = 0; // מספר החיפוש הנוכחי; חיפוש ישן שחוזר אחרי שסגרו את הטופס לא ימלא כלום

function getApifyToken() {
  try {
    return localStorage.getItem(APIFY_TOKEN_KEY) || '';
  } catch (e) {
    return '';
  }
}

function updateApifyButton() {
  apifyBtn.textContent = getApifyToken() ? 'ניתוק מ-Whiskybase' : 'חיבור ל-Whiskybase';
}

function cancelAutofill() {
  autofillRun++;
  autofillBtn.disabled = false;
  autofillBtn.removeAttribute('aria-busy');
  setAutofillStatus('');
}

// מריץ את כלי האיסוף של Whiskybase ב-Apify ומחזיר את התוצאות
async function runWhiskybase(input) {
  const response = await fetch(APIFY_RUN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getApifyToken()}` },
    body: JSON.stringify({ maxItems: 1, scrapeProductDetails: false, ...input })
  });
  if (response.status === 401 || response.status === 403) throw new Error('token');
  if (!response.ok) throw new Error(`http ${response.status}`);
  const items = await response.json();
  return Array.isArray(items) ? items : [];
}

// מנחש את שם המותג בכתובת החנות: "Glen Scotia Double Cask" → glen-scotia, ואז glen
function brandSlugs(name) {
  const words = name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words[0] === 'the') words.shift();
  const slugs = [];
  if (words.length >= 2 && !/^\d+$/.test(words[1])) slugs.push(`${words[0]}-${words[1]}`);
  if (words[0]) slugs.push(words[0]);
  return slugs;
}

// כמה ממילות השם שהקלדת מופיעות בשם המוצר בחנות. מספר (גיל) חייב להתאים בדיוק.
function titleScore(query, title) {
  const t = tokens(title);
  if (query.some(w => /^\d+$/.test(w) && !t.includes(w))) return 0;
  return query.filter(w => t.includes(w)).length;
}

const SHOP_REGIONS = {
  islay: 'איילה', speyside: 'ספייסייד', highlands: 'היילנדס', highland: 'היילנדס',
  lowlands: 'לואלנדס', lowland: 'לואלנדס', campbeltown: 'קמפבלטאון', islands: 'האיים',
  island: 'האיים', japan: 'יפן', israel: 'ישראל', ireland: 'אירלנד', usa: 'ארה״ב',
  'united states': 'ארה״ב', taiwan: 'טייוואן', india: 'הודו'
};

// מתרגם מוצר מהחנות לשדות של הטופס
function shopItemToFields(item) {
  const text = `${item.title || ''} ${item.description || ''}`;
  const lower = text.toLowerCase();
  const age = /(\d{1,2})[\s-]*(?:years?[\s-]*old|yo\b)/i.exec(item.title || '');
  const abv = /(\d{2}(?:[.,]\d{1,2})?)\s*%/.exec(text);

  let region = '';
  (item.categories || []).forEach(c => {
    const name = (c.title || '').toLowerCase();
    if (SHOP_REGIONS[name] && (!region || region === 'סקוטלנד')) region = SHOP_REGIONS[name];
    if (name === 'scotland' && !region) region = 'סקוטלנד';
  });

  const casks = [];
  if (/bourbon/.test(lower)) casks.push('בורבון');
  if (/sherry|oloroso|pedro xim|\bpx\b/.test(lower)) casks.push('שרי');
  if (/\bport\b/.test(lower)) casks.push('פורט');
  if (/\bwine\b/.test(lower)) casks.push('יין');
  if (/\brum\b/.test(lower)) casks.push('רום');
  if (/mizunara/.test(lower)) casks.push('מיזונרה');

  const currency = { EUR: '€', USD: '$', ILS: '₪' }[item.currency] || '';
  return {
    distillery: item.brand || '',
    region,
    age: age ? age[1] : '',
    abv: abv ? abv[1].replace(',', '.') : '',
    cask: casks.join(' + '),
    price: currency && item.price ? String(item.price) : '',
    currency: currency && item.price ? currency : ''
  };
}

async function searchWhiskybase(name, run) {
  const query = tokens(name);
  autofillBtn.disabled = true;
  autofillBtn.setAttribute('aria-busy', 'true');
  setAutofillStatus('מחפש ב-Whiskybase… (עד כ-20 שניות)');

  try {
    // שלב 1: דף המותג בחנות – כל הבקבוקים של המותג
    let best = null;
    // צריך לפחות 2 מילים תואמות (או מילה אחת, אם השם הוא מילה אחת) – שם המותג לבדו לא מספיק
    let bestScore = Math.min(query.length, 2) - 1;
    for (const slug of brandSlugs(name)) {
      const items = await runWhiskybase({
        startUrls: [{ url: `https://shop.whiskybase.com/us/brands/${slug}/page1.html` }],
        maxItems: 48
      });
      if (run !== autofillRun) return; // סגרו את הטופס או התחילו חיפוש חדש
      items.forEach(item => {
        const score = titleScore(query, item.title || '');
        if (score > bestScore) {
          best = item;
          bestScore = score;
        }
      });
      if (best) break;
    }

    if (!best) {
      setAutofillStatus('לא נמצא ב-Whiskybase. אולי הבקבוק לא נמכר כרגע בחנות שלהם, או שהשם כתוב אחרת.', true);
      return;
    }
    if (!confirm(`נמצא ב-Whiskybase: "${best.title}".\nלמלא לפיו?`)) {
      setAutofillStatus('');
      return;
    }

    // שלב 2: הדף של הבקבוק עצמו – שם מופיע גם האזור
    setAutofillStatus(`מביא את הפרטים של "${best.title}"…`);
    const details = await runWhiskybase({ startUrls: [{ url: best.url }], scrapeProductDetails: true });
    if (run !== autofillRun) return;

    const fields = shopItemToFields(details[0] || best);
    const priceWasEmpty = !form.elements.price.value.trim();
    const filled = fillEmptyFields(fields);
    if (priceWasEmpty && fields.price) currencySelect.value = fields.currency;
    setAutofillStatus(filled
      ? `מולאו ${filled} שדות מ-Whiskybase ("${best.title}").${priceWasEmpty && fields.price ? ' המחיר הוא מחיר החנות שלהם.' : ''}`
      : 'נמצא ב-Whiskybase, אבל כל השדות שהוא יודע למלא כבר מלאים.');
  } catch (e) {
    if (run !== autofillRun) return;
    setAutofillStatus(e.message === 'token'
      ? 'המפתח של Apify לא תקין. לחץ "ניתוק מ-Whiskybase" וחבר מחדש.'
      : 'החיפוש ב-Whiskybase נכשל (אולי אין אינטרנט). אפשר לנסות שוב.', true);
  } finally {
    if (run === autofillRun) {
      autofillBtn.disabled = false;
      autofillBtn.removeAttribute('aria-busy');
    }
  }
}

// הכפתור "מילוי אוטומטי": קודם הקטלוג, ואם לא נמצא – Whiskybase
function autofill() {
  const name = nameInput.value.trim();
  if (!name) {
    setAutofillStatus('כתוב קודם את שם הבקבוק.', true);
    nameInput.focus();
    return;
  }
  const run = ++autofillRun;

  const item = findInCatalog(name);
  if (item) {
    const filled = fillEmptyFields({
      distillery: item.distillery, region: item.region, age: item.age, abv: item.abv, cask: item.cask
    });
    setAutofillStatus(filled
      ? `מולאו ${filled} שדות מהקטלוג (${item.name}).`
      : `נמצא בקטלוג (${item.name}), אבל השדות כבר מלאים.`);
    return;
  }

  if (!getApifyToken()) {
    setAutofillStatus('לא נמצא בקטלוג. כדי לחפש גם ב-Whiskybase, לחץ "חיבור ל-Whiskybase".', true);
    return;
  }
  if (!/[a-z]/i.test(name)) {
    setAutofillStatus('לא נמצא בקטלוג. החיפוש ב-Whiskybase עובד רק עם שם באנגלית.', true);
    return;
  }
  if (!confirm('הבקבוק לא נמצא בקטלוג.\nלחפש ב-Whiskybase? (עד כ-20 שניות, ועולה קצת קרדיט ב-Apify)')) {
    setAutofillStatus('');
    return;
  }
  searchWhiskybase(name, run);
}

// חיבור וניתוק: המפתח נשמר רק בדפדפן הזה
function toggleApify() {
  if (getApifyToken()) {
    if (!confirm('לנתק את החיבור ל-Whiskybase? המפתח יימחק מהדפדפן.')) return;
    try { localStorage.removeItem(APIFY_TOKEN_KEY); } catch (e) { /* אין מה למחוק */ }
    updateApifyButton();
    setAutofillStatus('החיבור ל-Whiskybase נותק.');
    return;
  }
  const token = (prompt(
    'הדבק כאן את המפתח (API token) מחשבון Apify שלך.\n' +
    'נמצא ב-Apify תחת Settings ← API & Integrations.\n' +
    'המפתח נשמר רק בדפדפן הזה.'
  ) || '').trim();
  if (!token) return;
  try {
    localStorage.setItem(APIFY_TOKEN_KEY, token);
  } catch (e) {
    alert('לא הצלחתי לשמור את המפתח בדפדפן.');
    return;
  }
  updateApifyButton();
  setAutofillStatus('מחובר ל-Whiskybase. בקבוק שלא נמצא בקטלוג יחופש שם.');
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
  if (!document.hidden) syncFromStorage();
});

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
// מילוי אוטומטי וחיבור ל-Whiskybase
autofillBtn.addEventListener('click', autofill);
apifyBtn.addEventListener('click', toggleApify);
updateApifyButton();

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
  if (!confirm('לנקות את כל השדות בטופס?')) return;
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
});

form.addEventListener('submit', event => {
  event.preventDefault();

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
  showTab('journal'); // כדי שהטעימה ששמרנו תופיע בטבלה
  renderList(saved.id);
  closeForm();
  const card = list.querySelector(`[data-id="${saved.id}"]`);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
