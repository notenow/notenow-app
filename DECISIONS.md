# Decisions made while building

Eric answered "All done" to the checklist but did not answer the ten questions, so the suggested answers were used.
Change any of them in the morning (see REVIEW-QUESTIONS.md).

| # | Choice | Why |
|---|---|---|
| 1 | Push straight to `main` of notenow/notenow-app; tag each stage | GitHub Pages serves `main`; there is one developer |
| 2 | Stage 1 editor is a plain text box in a swappable module; CodeMirror comes in Stage 3 | Keeps the build step to the editor only, as the handoff says |
| 3 | DM Sans and Source Serif 4 are bundled in `fonts/` | Works offline; Google Fonts is not reachable from the build machine |
| 4 | Drive folder is flat; each note's folder is stored in the file's hidden properties and in `_index.json` | Simpler and safer than real sub-folders; renaming a folder needs no file moves |
| 5 | A dated task makes an all-day event; start..due makes a multi-day event | Tasks have dates, not times |
| 6 | Week starts on Monday | Suggested default |
| 7 | App text is English only | Chinese typing in notes works (the editor ignores keystrokes while an input method is composing) |
| 8 | Sample notes load once, are never uploaded to Drive until edited; "Clear sample data" in Settings | Lets Eric try everything without Google |
| 9 | Drive folder is called "NoteNow" | Suggested default |
| 10 | Kept the AGPL licence GitHub created | Suggested default |

## Build-time choices
- Tasks are written inside the note text as `- [ ] Title @2026-12-14` or `@2026-12-14..2026-12-18`, plus `+cal` (and `+cal:EVENTID` once the event exists). Plain text, so notes stay readable anywhere.
- Note titles must be unique (a second "Untitled" becomes "Untitled 2") so `[[links]]` find the right note.
- Drive file name = note title + `.md`; characters not allowed in file names become `-`.
- If a note's Drive file disappears (trashed in Drive), the app uploads the note again instead of deleting it. Safety over tidiness.
- The offline copy (service worker) shows the saved app first and refreshes in the background, so after an update you may need to open the app twice to see the new version.
- No client secret anywhere. Sign-in uses Google's browser token flow; the token lasts about an hour and is renewed quietly, or by tapping the sync status.

## Screen size (top bar gear)
Uses CSS zoom on the whole app. Phone/tablet layout switches still follow the real screen width, not the zoomed width, so a very large zoom on a small screen can feel cramped; use Reset.
