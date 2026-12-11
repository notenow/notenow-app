# Progress

**Scheduling:** an hourly continuation task was created (it reads this file and carries on). If it ever stops, start a new session and say: "Read PROGRESS.md in notenow/notenow-app and continue."

Working folder: `/home/user/notenow-app` (clone of notenow/notenow-app, branch main).

## Done
- Stage 3 build: zip export/import, Timeline, CodeMirror 6 editor module (default; falls back to the simple editor), live view toggle.
- Stage 2 build: task dates + Add to calendar box, Tasks screen, Month/Week calendar with Gantt bars, +N more, selected-day panel, wiki links with suggestions, backlinks, tags, folders, Google Calendar code.
- Stage 1 build: PWA shell, local notes (IndexedDB), note list, search, editor + preview toggle, collapsible panels, Google sign-in / Drive sync code (untested with real Google), settings, README.

## Next
- Stage 4: phone/tablet layouts (drawers), light theme polish, general polish. Then REVIEW-QUESTIONS.md.

## Needs testing by Eric with real Google
- Sign in (Settings > Sign in with Google), the unverified-app warning, consent screen
- Notes appear in a Drive folder called "NoteNow" as .md files + `_index.json`
- Edit on phone, see it on PC (sync), conflict dialog when both change
- Deleting a note moves its file to the Drive trash
- Offline editing then syncing when back online
- Installing the app on the phone / tablet / PC (Chrome menu > Install app)
- Tick "Add to calendar" on a task: an all-day event appears in Google Calendar with a link back; changing the dates updates it; unticking or deleting the task removes it
- Opening the link in a calendar event opens the right note (?note=ID)
- Google events appear outlined in the calendar screen
- Chinese typing in the editor on Android (CodeMirror editor) — if it misbehaves, open the app with `?editor=textarea` to use the simple editor and tell me
- Zip export: pick a folder on the SD card in the Android save dialog; import: pick the zip with the file picker

## Known problems
- Git tags cannot be pushed from the build machine; see STAGES.md.
- GitHub Pages must be switched on by Eric (done); this build machine cannot open the live site to check it.
