// backup-ui.js - the Export and Import buttons: download a zip of all notes, or add notes from a zip.
import { toast, download } from '../util/dom.js';
import { listNotes, createNote } from '../data/notes.js';
import { exportZip, readNotesFromZip } from '../data/backup.js';
import { today } from '../util/dates.js';

export async function exportAll() {
  const notes = listNotes();
  if (!notes.length) return toast('There are no notes to export yet.');
  try {
    const zip = await exportZip(notes);
    download(`notenow-${today()}.zip`, new Blob([zip], { type: 'application/zip' }));
    toast(`Exported ${notes.length} notes. Check your Downloads folder.`);
  } catch (e) { toast(`Export did not work: ${e.message}`); }
}

// Opens the file picker (on Android this is how you reach the SD card), then adds the notes.
export function importZip() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.zip,application/zip';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const incoming = await readNotesFromZip(await file.arrayBuffer());
      let added = 0, same = 0, copies = 0;
      for (const n of incoming) {
        const twin = listNotes().find((o) => o.title.toLowerCase() === n.title.toLowerCase() && (o.folder || '') === (n.folder || ''));
        if (twin && twin.body === n.body) { same++; continue; }
        if (twin) { createNote({ title: `${n.title} (imported)`, folder: n.folder, body: n.body }); copies++; continue; }
        createNote({ title: n.title, folder: n.folder, body: n.body, created: n.created, updated: n.updated }); added++;
      }
      toast(`Import done: ${added} new, ${copies} saved as "(imported)" copies, ${same} already here.`, 6000);
    } catch (e) { toast(`Import did not work: ${e.message}`, 6000); }
  };
  input.click();
}
