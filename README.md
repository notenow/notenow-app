# NoteNow

Personal markdown notes and tasks. Installable web app (PWA) for PC, Android tablet and Android phone.
No server: static files on GitHub Pages. Live at https://notenow.github.io/notenow-app/

- Read `NOTENOW-HANDOFF.md` for every decision, `DECISIONS.md` for choices made while building,
  `PROGRESS.md` for what is done / next / needs testing.
- No build step for the app itself (only the editor library is packed once, see `tools/editor-build`). Open `index.html` through any static web server (for example `python3 -m http.server 8765`).
- Tests: `node tests/unit.mjs` (text tools, calendar maths, zip) and `node tests/browser*.js` (need the server above and Playwright).

## Rules for the code
One small file per job. Colours and fonts live only in `css/tokens.css`. Each module is used through a few clear
functions. The editor is swappable (`js/editor/editor.js`). All Google code is in `js/google/` (+ `js/ui/conflict-dialog.js`).

## Every file

### Top level
| File | What it does |
|---|---|
| `index.html` | The single page: four panel areas and the script that starts the app |
| `manifest.webmanifest` | Makes the app installable (name, icons, colours) |
| `sw.js` | Service worker: saves every app file at install so the app opens offline (file list made by `tools/make-precache.js`) |
| `NOTENOW-HANDOFF.md` | Eric's decisions for the whole project |
| `DECISIONS.md` | Choices made during the overnight build, with reasons |
| `PROGRESS.md` | Done / next / needs testing with real Google / known problems |
| `REVIEW-QUESTIONS.md` | Questions for Eric after the build |
| `design/` | The design files Eric chose (direction D "Hybrid"), for reference only |
| `fonts/` | DM Sans and Source Serif 4 (free fonts), bundled so the app works offline |
| `icons/` | App icons (SVG and PNG) |

### css/
| File | What it does |
|---|---|
| `tokens.css` | THE ONE place for colours, fonts, sizes (dark and light theme) |
| `base.css` | Page basics: buttons, inputs, chips, toast |
| `layout.css` | The four-column frame, collapsing panels |
| `panels.css` | Look of the left panel, list, writing area, right panel |
| `note-content.css` | Look of rendered markdown (preview) and task lines |
| `calendar.css` | Calendar, tasks list, selected-day panel, task box |
| `dialogs.css` | Pop-up boxes |
| `responsive.css` | Tablet and phone layouts (drawers, one screen at a time) |

### js/
| File | What it does |
|---|---|
| `main.js` | Starts the app |
| `config.js` | Public Google values (Client ID, API key, scopes), app version |
| `state.js` | What the screen shows now (view, selected note, filter, sync status) |
| `util/events.js` | Tiny "something changed" announcer |
| `util/dom.js` | Escape text, debounce, toast, download helpers |
| `util/dates.js` | Date helpers (week starts Monday) |
| `data/db.js` | IndexedDB storage (only file that touches it) |
| `data/settings.js` | Small choices in localStorage |
| `data/notes.js` | The notes: create, change, delete, save locally |
| `data/sample-notes.js` | Example notes for local-only mode |
| `data/zip.js` | Makes and reads .zip files (no library) |
| `data/backup.js` | Notes <-> zip (folders as real folders) |
| `data/query.js` | Filter by folder / tag / search, counts, snippets |
| `text/markdown.js` | Markdown to safe HTML |
| `text/whatsapp.js` | Markdown to WhatsApp text style (bold, italic, lists, checkboxes) |
| `ui/format-strip.js` | Phone: formatting strip above the keyboard |
| `ui/more-menu.js` | Phone: the ⋯ menu (share, note details) |
| `text/lists.js` | Bullet / numbered / checklist on many lines |
| `ui/backup-reminder.js` | Top-bar reminder to make a zip backup |
| `ui/back-button.js` | Phone Back button goes back one screen inside the app |
| `ui/cursor-pill.js` | Floating heading / bold / italic / underline pill by the cursor |
| `text/html-to-md.js` | Web page (EPUB chapter) to markdown |
| `data/epub.js` | Opens an .epub and returns its chapters as markdown |
| `ui/epub-import.js` | The "Import EPUB book" window |
| `ui/note-gestures.js` | Note list: hold to pick several, swipe left to delete |
| `ui/bar-tip.js` | Full-text label above a calendar/timeline bar (hover or hold) |
| `ui/trash-dialog.js` | The Trash box: restore or remove deleted notes |
| `ui/due-notice.js` | Top-bar button: tasks due today / overdue |
| `ui/share-in.js` | Turns text/links shared from other apps into a note |
| `ui/templates-dialog.js` | The Templates box (use, add, edit, delete) |
| `data/templates.js` | The starter templates and {{date}} filling |
| `data/export-doc.js` | Makes a PDF print page or a Word file from one or more notes |
| `data/categories.js` | The category list (Work, Family...), colours, add / rename / remove |
| `ui/categories-dialog.js` | The Categories box |
| `ui/tag-box.js` | The small tags row under the note title (chips, add with suggestions) |
| `ui/page-bar.js` | Phone bottom bar (menu, page name, +) on Tasks, Calendar, Timeline, Pages |
| `ui/new-task.js` | The small "New task" box |
| `ui/folder-dropdown.js` | The list title drop-down: search and jump to a folder |
| `text/tasks.js` | Task lines: read, write, tick |
| `text/links.js` | `[[Wiki links]]` and backlinks |
| `text/tags.js` | `#tags` |
| `text/outline.js` | Headings list |
| `calendar/pack.js` | Places task bars in a week row, counts "+N more" |
| `calendar/items.js` | Turns tasks into calendar items, picks bar colours |
| `editor/editor.js` | The ONE door to the editor (swap the editor here) |
| `editor/textarea-editor.js` | The simple editor (plain text box); also the fallback |
| `editor/codemirror-editor.js` | The better editor (CodeMirror 6): colours, undo, checkboxes, suggestions, live view |
| `editor/cm-theme.js` | Looks of the CodeMirror editor (uses tokens.css names) |
| `editor/cm-live.js` | Checkboxes, coloured links/tags/dates, and the live view that hides symbols |
| `editor/vendor/cm6.bundle.js` | CodeMirror packed into ONE file (made by `tools/editor-build`, do not edit) |
| `google/auth.js` | Google sign-in |
| `google/drive.js` | Google Drive calls |
| `google/sync.js` | Notes <-> Drive folder, conflicts |
| `google/calendar.js` | Google Calendar calls (create / change / delete / list events) |
| `google/calendar-sync.js` | Makes Calendar match tasks marked "Add to calendar" |
| `google/calendar-events.js` | Short-term copy of your Google events for the calendar screen |
| `google/connect.js` | Sign in / sync buttons and automatic syncing |
| `ui/app.js` | Builds the screen, shows the right view |
| `ui/layout.js` | Collapsing panels, drawers, theme class |
| `ui/left-panel.js` | Left panel / icon rail |
| `ui/note-list.js` | Note list column |
| `ui/editor-view.js` | Writing area: toolbar, title, editor / preview |
| `ui/suggest.js` | Suggestion pop-up for `[[` and `#` |
| `ui/right-panel.js` | Right panel: outline, backlinks, tasks, details |
| `ui/day-panel.js` | Right panel in calendar views: the selected day |
| `ui/calendar-view.js` | Month and Week calendar |
| `ui/tasks-view.js` | All tasks, grouped by due date |
| `ui/task-editor.js` | Box for a task's dates and "Add to calendar" |
| `ui/placeholder-view.js` | Shown for screens built later |
| `ui/share-dialog.js` | Share / copy box: WhatsApp text, Copy, Share, Open WhatsApp |
| `ui/settings-dialog.js` | Settings box |
| `ui/conflict-dialog.js` | "Which version do you want to keep?" |
| `ui/dialog.js` | Generic pop-ups (confirm, ask for text) |
| `ui/backup-ui.js` | Export and Import buttons (zip download, file picker) |
| `ui/timeline-view.js` | Timeline: one row per task along a day ruler |
| `ui/install.js` | The "Install app" offer |
| `ui/shortcuts.js` | Keyboard shortcuts (Ctrl+K = search) |
| `ui/icons.js` | All icons |

### tests/ and tools/
| File | What it does |
|---|---|
| `tests/unit.mjs` | Checks the text modules |
| `tests/browser.js` | Clicks through Stage 1 in a test browser |
| `tests/browser2.js` | Clicks through Stage 2 (links, tasks, calendar) |
| `tests/browser3.js` | Clicks through Stage 3 (CodeMirror, live view, timeline, export/import) |
| `tools/editor-build/` | The ONLY build step: packs CodeMirror into one file. `sh tools/editor-build/build.sh` |
| `tools/make-icons.js` | Makes PNG icons from the SVG ones |
| `tools/make-precache.js` | Refreshes the file list in `sw.js`. RUN IT after adding or changing app files |
| `tests/browser4.js` | Phone, tablet, light theme, Ctrl+K |
| `tests/browser5.js` | Opens the app offline |
| `tests/browser6.js` | Google sign-in, Drive sync, conflicts, Calendar, checked against a pretend Google |
| `tests/fake-google.js` | The pretend Google used by `browser6.js` (never used by the app) |
| `tests/browser7.js` | Share / copy for WhatsApp |
| `tests/browser8.js` | Draggable column lines |
| `tests/browser9.js` | Top bar: build number, refresh, screen size |
| `tests/browser15.js` | Photos and .md documents in a note, Drive copy |
| `tests/browser14.js` | Hide the note list (tablet portrait, PC) |
| `tests/browser13.js` | Pages list shared through Drive (pretend Google) |
| `tests/browser12.js` | Tables in both editors: picker, Tab/Enter, row/column bar, paste from Sheets |
| `tests/browser11.js` | Pages: add, rename, move, stays loaded, Pause/Play, limit, sizes |
| `tests/browser10.js` | Signing in while calendar/timeline is open does not freeze |
| `tests/run-all.sh` | Runs every test (starts its own test server) |
