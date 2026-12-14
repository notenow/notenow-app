// sw.js - the "service worker": keeps a copy of the app files so NoteNow opens offline.
// At install every app file is saved. Later, a saved copy is shown at once and refreshed from the
// network in the background. Google's own web addresses are never saved here.
// The list below is made by tools/make-precache.js - run it after changing app files.

// BEGIN FILES (made by tools/make-precache.js)
const VERSION = 'e53d721d94';
const FILES = [
 "./",
 "css/base.css",
 "css/calendar.css",
 "css/dialogs.css",
 "css/layout.css",
 "css/note-content.css",
 "css/panels.css",
 "css/responsive.css",
 "css/tokens.css",
 "css/topbar.css",
 "fonts/dm-sans-latin-400-normal.woff2",
 "fonts/dm-sans-latin-500-normal.woff2",
 "fonts/dm-sans-latin-700-normal.woff2",
 "fonts/source-serif-4-latin-400-italic.woff2",
 "fonts/source-serif-4-latin-400-normal.woff2",
 "fonts/source-serif-4-latin-600-normal.woff2",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "icons/icon-maskable.svg",
 "icons/icon.svg",
 "index.html",
 "js/build.js",
 "js/calendar/items.js",
 "js/calendar/pack.js",
 "js/config.js",
 "js/data/backup.js",
 "js/data/db.js",
 "js/data/epub.js",
 "js/data/images.js",
 "js/data/notes.js",
 "js/data/query.js",
 "js/data/sample-notes.js",
 "js/data/settings.js",
 "js/data/zip.js",
 "js/editor/cm-live.js",
 "js/editor/cm-theme.js",
 "js/editor/codemirror-editor.js",
 "js/editor/editor.js",
 "js/editor/textarea-editor.js",
 "js/editor/vendor/cm6.bundle.js",
 "js/google/auth.js",
 "js/google/calendar-events.js",
 "js/google/calendar-sync.js",
 "js/google/calendar.js",
 "js/google/connect.js",
 "js/google/drive.js",
 "js/google/image-sync.js",
 "js/google/pages-sync.js",
 "js/google/sync.js",
 "js/main.js",
 "js/state.js",
 "js/text/embed.js",
 "js/text/html-to-md.js",
 "js/text/links.js",
 "js/text/lists.js",
 "js/text/markdown.js",
 "js/text/outline.js",
 "js/text/table.js",
 "js/text/tags.js",
 "js/text/tasks.js",
 "js/text/whatsapp.js",
 "js/ui/app.js",
 "js/ui/attach.js",
 "js/ui/back-button.js",
 "js/ui/backup-reminder.js",
 "js/ui/backup-ui.js",
 "js/ui/bar-tip.js",
 "js/ui/busy-overlay.js",
 "js/ui/calendar-view.js",
 "js/ui/conflict-dialog.js",
 "js/ui/cursor-pill.js",
 "js/ui/dashboard-view.js",
 "js/ui/day-panel.js",
 "js/ui/dialog.js",
 "js/ui/due-notice.js",
 "js/ui/editor-view.js",
 "js/ui/epub-import.js",
 "js/ui/folder-dropdown.js",
 "js/ui/format-strip.js",
 "js/ui/icons.js",
 "js/ui/install.js",
 "js/ui/layout.js",
 "js/ui/left-panel.js",
 "js/ui/more-menu.js",
 "js/ui/new-task.js",
 "js/ui/note-gestures.js",
 "js/ui/note-list.js",
 "js/ui/page-bar.js",
 "js/ui/placeholder-view.js",
 "js/ui/remind-options.js",
 "js/ui/resizer.js",
 "js/ui/right-panel.js",
 "js/ui/settings-dialog.js",
 "js/ui/share-dialog.js",
 "js/ui/shortcuts.js",
 "js/ui/suggest.js",
 "js/ui/table-tools.js",
 "js/ui/task-editor.js",
 "js/ui/tasks-view.js",
 "js/ui/timeline-view.js",
 "js/ui/topbar.js",
 "js/ui/trash-dialog.js",
 "js/util/dates.js",
 "js/util/dom.js",
 "js/util/events.js",
 "manifest.webmanifest"
];
// END FILES
const CACHE = `notenow-${VERSION}`;

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req);
    const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await fresh) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});
