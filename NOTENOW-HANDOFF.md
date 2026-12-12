# NoteNow handoff

Personal markdown notes and tasks app. Owner: Eric (works alone for now, friends possible later). Keep the code modular and easy to maintain: Eric knows web development but some generated code is beyond his skill level. Explain things in plain, non-technical words.

## What it is
- Installable web app (PWA) for a PC, an Android tablet and an Android phone.
- Notes are markdown. Tasks are checklist lines inside notes.
- Links to Google Calendar and Google Drive.
- No server for now. Static hosting only.

## Notes
- Wiki links `[[Note title]]` with `[[` suggestions, and backlinks (a panel listing the notes that link here, found by scanning all notes).
- Tags (`#tag`) and folders. These group notes, which is different from links.
- Daily note, search, outline, preview toggle.
- Export and import as a zip. SD card use is manual only, through the Android file picker.

## Tasks and calendar
- Each task line can have dates (one date, or start to due) and an "Add to calendar" checkbox.
- Ticking a task as done leaves its Google Calendar event unchanged.
- The event holds only a link back to the note, not the task's notes.
- Calendar views: Month, Week, Timeline. Tasks with a start and due date are drawn as Gantt-style bars.
- Busy days: bars are packed into rows; a day with too many shows "+N more", which opens that day in the right panel. Density switch: Compact, Comfortable, Fit all. Colour by folder or status. The Timeline view has one row per task.
- Later: draggable bars, tasks waiting on other tasks.

## Storage and sync
- Hybrid: a local copy in IndexedDB (ask for persistent storage), plus Google Drive.
- Drive holds one `.md` file per note in an app-created folder, plus one index file for titles, tags, links and tasks. A Google Sheet is not the main store.
- Conflicts: ask "which version do you want to keep?" and save the other as a copy.
- Same Google account on phone, tablet and PC gives the same notes.

## Accounts and security
- Google sign-in in the browser, narrowest permissions: `drive.file` plus Calendar.
- Needs a Google Cloud project: a public sign-in ID and a public API key restricted to the app's web address (for the Google file picker).
- Never put passwords, a client secret or any secret value into the code or chat.
- Google testing mode: up to 100 test users and an "unverified app" warning. A public release needs Google's review of Calendar access.
- Keep 2-step verification on the Google and GitHub accounts.
- Own web address so the browser storage and sign-in stay separate: the free GitHub organization `notenow` (already created), hosted with GitHub Pages.

## Editor
- CodeMirror 6 as a swappable module: colored markdown, `[[` and `#` suggestions, tap-to-tick checkboxes, preview toggle.
- Next step after that: live view (symbols hidden on lines you are not editing).
- Test Chinese input on Android.
- Only the editor needs a build step, bundled once into a single file.

## Code structure rules (important)
Eric wants the code modular and easy to maintain, like ZineNow and ZEditor. Some generated code was beyond his skill level, so keep it readable.
- One small file per job: sign-in, Drive sync, local storage, notes, tasks, calendar, links and backlinks, editor, each screen. No file should grow huge.
- Each module hides its inner workings behind a few clearly named functions. The rest of the app never reaches inside another module.
- The editor is a swappable module, so it can be replaced later without touching the rest.
- Colours, fonts and spacing live in one shared design file (the "tokens" from the Design section), never copied into individual screens.
- Plain, readable code with short comments saying what each file is for. No clever tricks.
- Add a short `README` listing every file and what it does, and keep it updated as files are added.
- Keep the build step to the editor only. Everything else stays plain files that can be opened and edited directly.
- Explain changes in plain, non-technical words.

## Design: direction D, "Hybrid"
Source files are in `notenow-design.zip` (open the `.dc.html` files in a browser). Files: `Hybrid.dc.html` (both panels open), `HybridCollapsed.dc.html` (collapsed, folders pop-out), `HybridCalendar.dc.html` (busy week), plus earlier directions `Main` (A), `Paper` (B), `Quiet` (C), `Calendar`.
- Family look from ZineNow and ZEditor, evolved: dark warm theme, orange accent.
- Wordmark: "Note" white, "Now" bold burnt orange `#ff6f28` (chosen to sit close to ZineNow's `#dd531a`; link text orange `#f4814a`; text on orange is dark).
- Colours: panels `#151310`, note list `#171512`, writing area `#0e0d0c` (darker than the panels), borders `#2a251f`, text `#ece6dc`, muted text `#a39a8c`, wiki-link `#f6a561` on `rgba(242,140,56,0.14)`.
- Task bar colours: gold `#e9b44c`, orange `#ff6f28`, blue `#7fb2e5`, green `#8fc98f`, rose `#e48b95`, with dark text. Google Calendar events are outlined, not filled.
- Fonts: DM Sans for the interface, Source Serif 4 for note text.
- Layout: left panel (full with folders and tags, or a 64px icon rail with a pop-out for folders and tags), note list, writing area, right panel ("This note": outline, backlinks, tasks here; or a thin icon strip with a link-count badge). Both panels collapse.
- Phone and tablet: panels become slide-in drawers and the editor takes the full screen. Buttons at least 40px high.
- Later: light theme, tape and halftone touches from direction B.

## Build order
1. Project, own address, installable app, Google sign-in, notes saved to Drive and a local copy.
2. Tasks with dates and "Add to calendar", month and week calendar with bars, wiki links and backlinks.
3. Zip export and import, Timeline view, live view in the editor.
4. Phone and tablet layouts, light theme, polish.

## Google setup values (public, safe to keep in the repo)
- Google Cloud project: NoteNow. Sign-in screen: External, Testing mode, Eric's Gmail as test user.
- Scopes: `drive.file`, `calendar.events`.
- OAuth Client ID (web application): `156823121332-b5cog6bct4qgbe83g2dfeine87cmukt4.apps.googleusercontent.com`
- Authorized JavaScript origin: `https://notenow.github.io`. App address: `https://notenow.github.io/notenow-app/`
- API key (for the file picker; locked to the website `https://notenow.github.io/*` and to the Picker, Drive and Calendar APIs): `AIzaSyAaYwc1xY7CxrG8XXfCcegtNvhvJAqV6Ks`
- Never store the client secret anywhere.

## Open
- Decided: Eric already created the free GitHub organization `notenow`. The repo and the web address go there (GitHub Pages).
- Decided: the Looker Studio panel is left out of version 1.
- Requirements doc: https://claude.ai/artifact/CyT62o9JuNaxVNRxS8e3vn (has 7 pending suggestions).
- Design canvas: https://claude.ai/artifact/M9NjLZwLpc1NK6M2Bpwm5c
