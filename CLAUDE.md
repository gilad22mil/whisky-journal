# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"יומן הוויסקי שלי": a personal whisky tasting journal. It is a static page split into three files: `index.html` (markup), `style.css` and `app.js` (vanilla JS, loaded with `defer`).

## Working with the user

- The user is a beginner. Explain every change in simple Hebrew, without jargon. If a technical term can't be avoided, explain it in a few words.
- Before a change that touches more than one file, show a short plan in Hebrew and wait for approval.
- After every change, give exact step-by-step instructions in Hebrew for checking it in the browser: what to refresh (F5), what to click or type, and what should appear.

## Hard constraints (from the user)

- **Plain JavaScript only.** Do not add external libraries, frameworks, CDNs, web fonts or build tools.
- **Exactly three files:** `index.html`, `style.css`, `app.js` (the user asked for this split on 2026-12-20; it replaced an earlier one-file rule). Don't add more source files.
- All UI text is in Hebrew, and the page is right-to-left (`<html lang="he" dir="rtl">`).
- The design uses a warm, light amber/brown theme. Colors live in the CSS variables in `:root`. Keep the existing look when adding features.
- The page must look good and be easy to use on phones. There is a single breakpoint, `@media (max-width: 480px)`. Form inputs use `font-size: 1rem` so iOS doesn't zoom in on them.

## Running

There is no build, lint or test setup. To view the page, open the file in a browser:

```powershell
Start-Process "C:\Users\gilad\MyProjects\whisky-journal\index.html"
```

Node is not installed (`node` → command not found), so you can't syntax-check the JS from the shell. If you haven't verified a change in a browser, say so.

## Architecture (logic in app.js)

- **Data flow:** the source of truth is the in-memory `tastings` array, mirrored to `localStorage` under the key `whisky-journal.tastings`. `loadTastings()` and `saveTastings()` wrap storage in try/catch. On a save failure, show an `alert` in Hebrew rather than failing silently. Storage is per browser and per device; there is no backend.
- **Tasting object:** its fields are the form's `name` attributes (`name, distillery, region, age, abv, nose, palate, finish, score, date`), read with `FormData` and trimmed, plus an `id` from `makeId()` and a `createdAt` ISO timestamp (older entries may lack it). The field list is also the `FIELDS` constant, used for editing and import. To add a field, give the input a `name`, add it to `FIELDS` and render it in `renderRow()` and/or `renderDetails()`. On load, old entries that have no `id` get one assigned, and malformed entries (not an object, or no string `name`) are skipped. `FIELDS` is form fields only: never add `favorite`, `id` or `createdAt` to it (`openForm()` sets `form.elements[field]` for each). When editing a tasting with no score, `scoreEmpty` keeps the score empty unless the slider is moved (a range input can't hold an empty value).
- **Favorites:** a tasting may have `favorite: true` (absent = not a favorite; it is deleted rather than set to false). `favButton()` renders a star button at the start of the name cell; its click calls `stopPropagation()` so the row doesn't toggle, and the row's keydown ignores events from inside it. `toggleFavorite()` saves immediately. The `#filter-fav` toggle button stores its on/off state in `aria-pressed` (read with `favOnly()`, set with `setFavOnly()`); it is part of `matchesFilter`/`isFiltering`/`clearFilters`. When it is on and a star is removed, focus moves to the neighbouring row (or the filter button). `cleanImported()` keeps `favorite` only when it is exactly `true`; edits keep it via the object spread.
- **Rendering (table):** tastings are shown in a sortable, filterable `<table>` inside a second, wider card (`.card.journal-card`, max 62rem), below the header card; both sit in `.page`. `renderList(highlightId)` filters (`matchesFilter`: text search over name/distillery/region/notes, region select built from the data, minimum-score range slider `#filter-score` where 0 = off, read via `minScore()`), sorts (`compareItems` by `sortState`; set either by clicking a `th[data-sort]` header, which toggles direction, or by the `#sort-select` dropdown whose values are `key-dir`, e.g. `score-desc`; `updateSortHeaders()` keeps both in sync and shows the hidden `custom` option when the header sort has no dropdown entry; empty values always last; date uses `sortKey()` = tasting date, else `createdAt`), then rebuilds `<tbody id="tastings">`. Clicking a row (`renderRow`) toggles a details row (`renderDetails`: notes plus share/edit/delete buttons); open rows are kept in `openIds`. All cells use `el()`/`textContent`, so keep user data out of `innerHTML`. Score badge: `score-sm`, plus `score-top` (≥90) or `score-low` (<70). Under 480px the distillery/region/age/abv columns are hidden (`.col-hide-sm`) and shown in the details row instead (`.sm-extra`). After saving, filters are cleared if they would hide the saved item.
- **Dates:** dates are stored and displayed as `DD/MM/YYYY` strings. The native `<input type="date">` showed MM/DD on the user's Windows locale, so the visible field is a text input (`#f-date`) that inserts the slashes automatically. A calendar button opens a hidden native date input (`#f-date-native`, with no `name`, so it stays out of `FormData`) via `showPicker()`. `toIso()` and `fromIso()` convert between the two formats; `toIso()` also rejects dates that don't exist. The date field is optional, but if it is filled in it must be valid. The bottle name is the only required field.
- **Form state:** `openForm()`, `closeForm()` and `resetForm()` toggle the `hidden` attribute on the form and on `#home-actions` (the "טעימה חדשה" button plus export/import). `openForm(t)` with a tasting enters edit mode: `editingId` is set, fields are filled, and submit replaces the item by `id` (keeping `id`/`createdAt`). The CSS includes `[hidden]{display:none!important}`. The form has `novalidate`, and validation errors are shown by custom JS.
- **Row actions (in the details row):** share (exports that one tasting), edit, delete. Delete asks `confirm()` first, removes the item by `id` and saves.
- **Export/import:** `downloadJson()` saves `{app, version, exportedAt, tastings}` as a `.json` download via a Blob link. Import reads a file (that format or a bare array), runs each item through `cleanImported()` (known fields only, validated name/score/date/id), skips ids already present, and asks `confirm()` before merging. Import never deletes or replaces.
- **Title glass icon:** an SVG `<symbol id="glass-icon">` is reused with `<use>` on both sides of the `<h1>`. The second copy is mirrored with `scaleX(-1)`.
