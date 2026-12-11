# NoteNow: your morning review

Everything is built and every stage is saved (see `STAGES.md`). Reading and answering this should take about 15 minutes.
Reply with the numbers, for example: "Q1 yes, Q2 no, Q3 change to ...".

**Before anything else:** open https://notenow.github.io/notenow-app/ on your PC. I could not open that address from where I worked, so I have not seen the live site myself. If it shows a "404" page, check Settings > Pages in the repo (Branch `main`, folder `/ (root)`).

---

## 1. What to test (in this order)

### On your PC (about 5 minutes)
1. Open the address above. You should see the NoteNow screen with six example notes.
2. Click **Install** in the browser's address bar (small monitor icon) or the browser menu > "Install NoteNow". It should open in its own window.
3. Click the orange **+**, type a title and some text, then switch **Preview** on and off. Close the app and open it again: your note should still be there.
4. Click the gear (bottom left) > **Sign in with Google**. You will see a warning that the app is "unverified". That is expected while it is in testing mode: click Advanced, then Continue. Allow Drive and Calendar.
5. After a few seconds the bottom left should say "Synced just now". Open Google Drive: there should be a folder called **NoteNow** holding a `.md` file for your note.
6. In a note, write `- [ ] Call the printer`, put the cursor on that line and press the small **calendar button** in the toolbar. Pick a start date and a due date, tick **Add to calendar**, Save. Wait a moment, then look at Google Calendar: an all-day event should appear. Click it: it should hold a link that opens the note.
7. Change the dates, then untick "Add to calendar". The event should change, then disappear.
8. Open **Calendar** (left menu): bars for your tasks, "+N more" on busy days, and the selected day in the right panel. Try **Month / Week / Timeline**.

### On your Android tablet and phone (about 5 minutes each)
1. Open the same address in Chrome, then menu > **Install app** (or "Add to Home screen").
2. Sign in with the same Google account. Your notes from the PC should appear.
3. Phone: tap a note (it fills the screen), tap the arrow at the top left to go back, tap the three-line button for the menu, tap the panel button at the top right for outline and links.
4. Type some Chinese in a note. Tell me if letters jump, double up, or vanish. (If it misbehaves, open the address with `?editor=textarea` on the end to use the simpler editor, and let me know.)
5. Write a note on the phone, then open the PC: it should appear within a few minutes (or press the sync text at the bottom left).
6. Switch on airplane mode, write a note, switch it off again: it should upload by itself.
7. Settings > **Export all notes (zip)**: choose a folder on the SD card when Android asks where to save. Then try **Import notes (zip)**.

---

## 2. Questions about my choices (most important first)

Each choice is also in `DECISIONS.md`. My suggested answer is in bold.

1. **Live view.** The editor can hide symbols like `**` and `#` on lines you are not editing (the **Live** button). It is off by default. Should it be on by default? **No for now, you can switch it on yourself. Tell me after you have tried it.**
2. **Task dates in the note text.** A task looks like `- [ ] Call printer @2026-12-14..2026-12-16 +cal`. It is plain text, so it survives anywhere. Fine? **Yes.** (Other option: use a calendar emoji, like Obsidian does. It looks nicer but is harder to type.)
3. **Tasks added from the calendar panel.** The button "Add a task for this day" puts the task into a note called **Task inbox**. Better to put it in today's daily note? **Keep Task inbox.**
4. **Calendar events are all-day.** Tasks have dates but no times. Should I add optional times later? **Not yet.**
5. **Colour of the bars.** By folder (default) or by status (overdue, today, upcoming, done)? **Keep folder as default, status is one click away.**
6. **Folders.** On Drive everything sits flat in one folder; the folder name is stored with each note. Folders you create but leave empty are only remembered on that device. OK? **Yes. If it bothers you, I will store them in the index file.**
7. **Same note title twice.** The app renames the second one ("Untitled 2") so `[[links]]` always find the right note. OK? **Yes.**
8. **Example notes.** They are never uploaded until you edit them. Should they disappear automatically after you sign in? **No, keep the "Clear sample data" button.**
9. **Deleting a note** moves its Drive file to the Drive trash (you can get it back there for 30 days). Notes deleted in Drive are NOT deleted here: the app uploads them again to be safe. OK? **Yes.**
10. **Theme.** Dark is the default; Light is in Settings. Should it follow the phone's own light/dark setting automatically? **Yes, add that.**
11. **Sync timing.** It syncs when you open the app, when you come back to it, 8 seconds after you stop typing, and every 5 minutes. **Keep.**
12. **Language.** The buttons are in English only. **Keep for now.**

---

## 3. Things that looked wrong or unfinished

- **Git tags** (`stage-1` ... `stage-4`) could not be pushed from where I worked. The commit for each stage is listed in `STAGES.md`. If you want real tags, tell me and I will try again from a different session, or make them on GitHub (Releases > Draft a new release).
- **Real Google could not be tested overnight.** I tested sign-in, upload, download, conflicts, deleting and calendar events against a pretend Google (all passed), but the real sign-in screens and permissions are only proven when you do the checks in part 1.
- **Sign-in lasts about an hour** per Google's rules for a website without a server. The app renews it quietly. If your browser blocks that, the bottom-left text says "Tap to sign in again": tap it.
- **The calendar list on the right** only shows events from your main Google calendar. Timed events appear as one-day bars.
- **Folders** cannot be renamed or deleted yet (you can create them and move notes between them).
- **Preview** does not show pictures yet.
- **Search** is a simple "contains these letters" search, no ranking.
- **After an update** you see a "reload the page" message once. That is normal for an offline-capable app.
- **Week view** is a taller one-row version of the month view (no hours), because tasks have no times.
- The editor library is a 500 KB file. It is only loaded for the editor, and the simple editor is used if it fails to load.
- Bars cannot be dragged yet, and tasks cannot wait on other tasks yet (both are "Later" in your handoff).

---

## 4. Ideas for what to build next (most useful first)

1. **Drag a calendar bar** to move or stretch a task's dates. Probably the biggest daily time-saver.
2. **Quick capture on Android:** share a link or text from any app straight into a NoteNow inbox note.
3. **Rename and delete folders**, and keep empty folders across devices.
4. **Pictures in notes** (stored in the same Drive folder).
5. **Repeating tasks** (every week, every month).
6. **Better search:** highlight the words found, filter by folder or tag, search only tasks.
7. **Tasks that wait for other tasks** (shown as an arrow on the timeline).
8. **Timed events** and a real hour-by-hour week view.
9. **Note history:** go back to an earlier version using Drive's saved versions.
10. **A "graph" picture** of how notes link to each other.

## Added later
- Try the share button on a note and paste into WhatsApp: does it look right?
- Drag the lines between columns (PC/tablet only). Double-click a line to reset.
- Switch Month/Week a few times: the Google window should not flash.
- Top bar: after I publish a change, press the refresh arrow: does the build number change? Does the gear's Screen size slider make everything bigger on your tablet?
