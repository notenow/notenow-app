# Progress

**Scheduling:** an hourly continuation task was created (it reads this file and carries on). If it ever stops, start a new session and say: "Read PROGRESS.md in notenow/notenow-app and continue."

Working folder: `/home/user/notenow-app` (clone of notenow/notenow-app, branch main).

## Done
- Stage 1 build: PWA shell, local notes (IndexedDB), note list, search, editor + preview toggle, collapsible panels, Google sign-in / Drive sync code (untested with real Google), settings, README.

## Next
- Stage 1: tag `stage-1`, push. Then Stage 2.

## Needs testing by Eric with real Google
- Sign in (Settings > Sign in with Google), the unverified-app warning, consent screen
- Notes appear in a Drive folder called "NoteNow" as .md files + `_index.json`
- Edit on phone, see it on PC (sync), conflict dialog when both change
- Deleting a note moves its file to the Drive trash
- Offline editing then syncing when back online
- Installing the app on the phone / tablet / PC (Chrome menu > Install app)
- Chinese typing in the editor on Android

## Known problems
- GitHub Pages must be switched on by Eric (done); this build machine cannot open the live site to check it.
