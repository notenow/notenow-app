# Progress

**Status: ALL FOUR STAGES ARE BUILT. REVIEW-QUESTIONS.md is written. Nothing more is scheduled.** (The hourly continuation task was switched off when the work finished.) To continue later, start a session and say: "Read PROGRESS.md in notenow/notenow-app and continue."

Working folder: `/home/user/notenow-app` (clone of notenow/notenow-app, branch main).

## Done
- Stage 4 build: phone and tablet layouts (slide-in drawers, list/editor screens on phone), light theme, offline save of every file, install button, Ctrl+K, update notice.
- Stage 3 build: zip export/import, Timeline, CodeMirror 6 editor module (default; falls back to the simple editor), live view toggle.
- Stage 2 build: task dates + Add to calendar box, Tasks screen, Month/Week calendar with Gantt bars, +N more, selected-day panel, wiki links with suggestions, backlinks, tags, folders, Google Calendar code.
- Stage 1 build: PWA shell, local notes (IndexedDB), note list, search, editor + preview toggle, collapsible panels, Google sign-in / Drive sync code (untested with real Google), settings, README.

## Next
- Eric answers REVIEW-QUESTIONS.md, then fix whatever his real-Google / phone testing finds.

## Needs testing by Eric with real Google
(The sync, conflict and calendar logic IS tested against a pretend Google in `tests/browser6.js` and passes. What the pretend Google cannot prove: the real sign-in pop-up and consent screens, real permissions, real network behaviour.)
- Categories: set one on a note, sync, and check the other device shows the same category. (The category list and colours themselves are not synced; a new name that arrives is added automatically.)
- Share to NoteNow: after re-installing the app, share a web page from Chrome/another app and choose NoteNow; a note should appear in the Shared folder. (Android decides this, it cannot be tested from here.)
- Task with a time and "Remind me": the Google event should be 1 hour long at that time, with a pop-up reminder (at the time / 10 min / 30 min / 1 hour / 1 day before). A task with no time and "The day before, at 9:00" should be an all-day event with a reminder at 9:00 the day before. Check the phone really buzzes.
- Sign in (Settings > Sign in with Google), the unverified-app warning, consent screen
- Notes appear in a Drive folder called "NoteNow" as .md files + `_index.json`
- Edit on phone, see it on PC (sync), conflict dialog when both change
- Deleting a note moves its file to the Drive trash
- Offline editing then syncing when back online
- Phone: list screen, tap a note, Back button, menu drawer, right drawer, calendar fit, buttons easy to tap
- Tablet (portrait and landscape): list + editor, drawers
- Light theme: Settings > Look > Light
- Installing the app on the phone / tablet / PC (Chrome menu > Install app)
- Tick "Add to calendar" on a task: an all-day event appears in Google Calendar with a link back; changing the dates updates it; unticking or deleting the task removes it
- Opening the link in a calendar event opens the right note (?note=ID)
- Google events appear outlined in the calendar screen
- Chinese typing in the editor on Android (CodeMirror editor) — if it misbehaves, open the app with `?editor=textarea` to use the simple editor and tell me
- Zip export: pick a folder on the SD card in the Android save dialog; import: pick the zip with the file picker

## Known problems
- Git tags cannot be pushed from the build machine; see STAGES.md.
- GitHub Pages must be switched on by Eric (done); this build machine cannot open the live site to check it.

## Latest changes
- Phone editor: slim top line (back, menu, Preview, ⋯) and a formatting strip above the keyboard (B, I, link, lists, clip, table, task date). Share and note details moved into the ⋯ menu. Tablet and PC unchanged.
- Lists: bullet, numbered and checklist buttons work on every selected line (press again to remove). The calendar button is now a small menu: task date, or insert a [[note link]]. Picture button: "Take a photo (camera)" or "Choose a picture". Selected text is now a clear dark blue.
- Fix: pressing a list button with just a cursor no longer selects the whole note text.
- Backup reminder: after 7 days without a zip backup, the top bar shows "No backup yet / Last backup N days ago" with Back up now and × (remind tomorrow). Settings > Backup shows the same.
- Phone note list: big round + (above) and menu (below) buttons at the bottom right (thumb reach).
- Phone Back button / swipe now goes one step back inside the app (note -> list, closes menus and dialogs, calendar -> notes) instead of quitting. It only quits from the main list.
- Back after following a [[link]] (or a backlink) returns to the note you came from; the arrow does the same.
- Edit / Preview keeps your place in the note instead of jumping to the top.
- Text style button (Aa): choose Heading 1, 2, 3 or Paragraph for the line (or all selected lines).
- Floating pill by the cursor after half a second idle: Heading 1/2/3/Paragraph; with words selected it also shows B, I, U. Underline button added (stored as <u>…</u>; WhatsApp drops it).
- "+ date" chip is back at the end of every checklist line without a date (tap it for the task window). The cursor pill is smaller (same size as the date chip) and does not show on list, checklist or table lines.
- The cursor pill now looks exactly like the "+ date" chip (dashed outline, quiet text).
- Import EPUB book (paper-clip menu, or Settings > Backup): turns a book into markdown notes (one per chapter in a folder, or one big note; pictures optional). Needs testing with Eric's real books (DRM-protected books cannot be opened).
- Note list: hold a note (or right-click, or Ctrl-click) to pick several, tap more, then Delete; Back or Cancel leaves pick mode. Swipe a note left to show a Delete button (touch screens).
- Group: with notes picked, the Group button puts them into a new group or an existing one (groups are the folders in the left menu), or takes them out.
- Pop-up windows on phones are centred on the screen (they used to sit at the bottom).
- Preview no longer shows the "+ date" chip on tasks without a date (dates that exist still show and can be tapped).
- Phone note list: a "What's the note about?" bar at the bottom (menu | title box | +). Type a title and press Enter (or +) to make the note and start writing; an empty box makes an Untitled note. The bar rides above the keyboard.
- Tap the list title ("All notes" ▾) for a drop-down: a search box plus All notes, Daily notes, every folder and tag with counts. Typing filters the folders; Enter (or "Search all notes for…") searches the notes.
- Phone note list: a menu (hamburger) button also sits at the top-left, besides the one in the bottom bar.
- Phone: Tasks, Calendar, Timeline and Pages get the same bottom bar (menu | page name | +). + adds a task on Tasks and Calendar (into a note called "My tasks"), a note on Timeline and Pages.
- Calendar and Timeline bars: hover (PC) or hold (touch) shows the full text in a label above the bar.
- Phase 1: "Undo" after deleting a note, and a Trash (left menu) that keeps deleted notes 30 days on this device, with Restore.
- Searching: each note card shows the line that has the word, with the word highlighted.
- Phase 2: Tasks page has a "Move" menu (Today, Tomorrow, Next Monday, In one week, Pick a date). Tasks can repeat (Repeat in the task box, written as ~weekly); ticking one adds the next copy below.
- Phase 3 (step 1): the top bar shows "N due today · M overdue"; tap it to open Tasks.
- Phase 3 (steps 2-3): a task can have a time ("@2026-12-20 14:30") and a reminder ("+remind:10" = 10 minutes before). The reminder is sent by Google Calendar, so it needs real Google (see the test list).
- Phase 4: (1) Share to NoteNow from other Android apps: the text and link become a note in a "Shared" folder (needs the app re-installed from the browser once, so Android learns about the new share option). (2) Templates: left menu > Templates (or hold the + button on the note list): starter notes with {{date}} filled in; add, edit and delete your own. (3) Pinned notes: tick "Pin to the top of the list" in the note details, or pick notes and press Pin; pinned notes stay on top and show a pin (the pin also syncs through Drive).
- Phase 5: Share box > "Save as a file": PDF (opens the print box, choose Save as PDF) or Word file (.doc). Pick several notes > Group menu > "Save these as one PDF / Word file". Pictures, tables and ticked tasks come along.
- Picking bar on the note list now uses icons (cancel, pick all, pin, group, save as PDF/Word, delete) with names on hover / hold. The PDF/Word choices have their own icon.
- Sync fix: if Google refuses the sign-in key (401) the app now gets a new one by itself and tries again, instead of showing "Sync failed" until you sign out and in. The failure message now also says why (for example "Google Drive said 403").
- Sync fix 2 ("popup_failed_to_open"): pressing Sync now with an expired key used to try a quiet renewal first, which used up the tap so the browser then refused to open Google's pop-up. Now it opens the pop-up straight away.
- Ticked checklist lines in a note (editor and preview) look the same as unticked ones: no strikethrough, no grey text. (The Tasks, Calendar and Timeline pages still strike through done tasks.)
- Categories: a new label on each note (one or none): Work, Family, Hobby, Community, Personal to start. Left menu > Categories (+ to add, rename, recolour, remove); note details panel has a Category drop-down; the picking bar has a Category icon for several notes at once. Notes show a coloured dot. The category travels with the note through Drive sync and backups; the list and colours are kept on each device. Tasks do not use it yet.
- Checklist display: a checkbox whose text sits on the next line (common when pasting a list from the web) now shows its text beside the box in Preview. In the note details panel, "Tidy up" moves the text beside the box in the note itself.
- Tags box: small tag chips under the note title with a "+ tag" box. Typing shows suggestions from tags you already use (Enter, comma or space adds one). The x removes a tag. Tags are written as #words on the first line of the note, so sync, search and the tag lists work as before; a tag typed inside the text shows as a dashed chip without an x.
- Accent colour is now bright orange (#ff6f28) with dark text.
- Share button: turns a note into WhatsApp-style text (copy / share / open WhatsApp).
- All column lines can be dragged to resize (double-click resets; widths remembered).
- Fix: Month/Week/Timeline no longer ask Google quietly for access (that made Google's window flash). Google events show once you are signed in and the sign-in is fresh.
- Needs testing by Eric with real Google: the Google window no longer flashes when switching Month/Week; Google events appear after Sync.
- Top bar: build number, refresh button (gets the newest version, keeps your notes) and a gear with a Screen size slider (75-175%). Like ZEditor.
- Fix 2: background sync no longer asks Google quietly (the flashing window). It does that once when the app opens; after that it waits for you to press Sync if the sign-in has expired (status shows 'Tap to sync').
- Fix 3: Month/Week/Timeline froze when signed in to Google (the screen redrew itself endlessly after loading Google events). Now it only redraws when events actually changed. Test added in browser6.
- Fix 4: freeze right after Google sign-in (calendar/timeline open) reproduced and fixed; also, while a sync runs the screens no longer redraw for every single note saved. Test: browser10.
- Please-wait cover while signing in or pressing Sync (background syncs only show the small status). Test in browser10.
- Cover now stays at least 0.8s and also shows if you press Sync while a sync is already running.
- Accent is now #ff6f28; orange buttons are hollow (orange outline and text, soft fill on hover).
- WhatsApp text: ✅ done / ⌛ not done; # = BOLD CAPITALS, ## = bold, ### and smaller = bold too; table cells shown as `cell` | `cell`.
- Dashboard screen: each person pastes their own embed code or link (Settings-free, saved on this device, not in the backup zip). Loads only when opened, stays loaded while using other screens, Pause/Play frees it. Needs testing by Eric with a real Looker Studio report (embedding enabled).
- Dashboard is now a "Pages" list in the left menu (under Daily note): add several, rename (double-tap or Rename/edit), move, remove. Max 3 loaded at once. Old single address becomes the first page.
- Tables: Table button (size picker), row/column bar while the cursor is in a table (Next cell, +/- Row, +/- Column, Tidy), Tab / Shift-Tab / Enter between cells (new row at the end), cell text selected when you land on it, columns tidied automatically, cells pasted from Sheets/Excel become a table, wide tables scroll in preview. Needs testing by Eric on the real tablet keyboard (Chinese input inside cells).
- Slim dark scroll bars everywhere (instead of the bright browser default); left menu no longer squashes the search box in short windows.
- Pages list now syncs through Drive (_pages.json in the NoteNow folder, newest change wins; unsafe addresses are ignored). Needs testing by Eric with real Google on two devices.
- The note list can be hidden (button at the top of the list and in the editor toolbar; tablet and PC). Choosing a folder or searching shows it again.
- Paper-clip button in the editor: Photo or camera (Android offers Camera/Gallery; PC opens the file picker; several at once; pasted pictures too) and Markdown document (.md, inserted into the note). Photos are shrunk to 1600px, stored in the browser, written as ![name](img:ID), copied to Drive as img-ID.jpg, included in the zip backup, shown as a camera line in the WhatsApp copy. Fixed: a title typed just before the note text could flip back to the old title for a moment. Needs testing by Eric: Android camera/gallery choice, real Drive photo sync on two devices.
- On a paused page the Play button is now called Launch.

## Roadmap (phases)
- Phase 1 - Safety: Undo after delete, Trash, search shows the matching line (all done).
- Phase 2 - Task life: Move menu on Tasks, repeating tasks (daily/weekly/monthly/yearly), done tasks hidden under "Show done" (all done).
- Phase 3 - Reminders: notifications for dated tasks (needs a check on what Android allows for a web app).
- Phase 4 - Capture and speed: share-to-NoteNow, templates, pinned notes (all done). Sharing pictures into the app is not included (needs a helper that a plain web page lacks).
- Phase 5 - Export a note or group as PDF or Word (done). The lock was dropped (Eric: no need).
