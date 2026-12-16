// backup-ui.js - the Export and Import buttons: download a zip of all notes, or add notes from a zip.
import { toast, download } from '../util/dom.js';
import { listNotes, createNote } from '../data/notes.js';
import { exportZip, readNotesFromZip, readImagesFromZip } from '../data/backup.js';
import { imageIdsIn, imageRecord, saveImageRecord, extFor } from '../data/images.js';
import { setSetting } from '../data/settings.js';
import { today } from '../util/dates.js';

export async function exportAll() {
  const notes = listNotes();
  if (!notes.length) return toast('There are no notes to export yet.');
  try {
    const ids = [...new Set(notes.flatMap((n) => imageIdsIn(n.body)))];
    const images = [];
    for (const id of ids) { const r = await imageRecord(id); if (r && r.blob) images.push({ id, ext: extFor(r.type), bytes: new Uint8Array(await r.blob.arrayBuffer()) }); }
    const zip = await exportZip(notes, images);
    download(`notenow-${today()}.zip`, new Blob([zip], { type: 'application/zip' }));
    setSetting('lastBackup', Date.now());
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
      const buf = await file.arrayBuffer();
      const incoming = await readNotesFromZip(buf);
      let pics = 0;
      for (const im of await readImagesFromZip(buf)) {
        if (await imageRecord(im.id)) continue;
        await saveImageRecord({ id: im.id, blob: new Blob([await im.bytes()], { type: im.type }), name: 'Photo', type: im.type, driveId: '', created: Date.now() }); pics++;
      }
      let added = 0, same = 0, copies = 0;
      for (const n of incoming) {
        const twin = listNotes().find((o) => o.title.toLowerCase() === n.title.toLowerCase() && (o.folder || '') === (n.folder || ''));
        if (twin && twin.body === n.body) { same++; continue; }
        if (twin) { createNote({ title: `${n.title} (imported)`, folder: n.folder, category: n.category, body: n.body }); copies++; continue; }
        createNote({ title: n.title, folder: n.folder, category: n.category, body: n.body, created: n.created, updated: n.updated }); added++;
      }
      toast(`Import done: ${added} new, ${copies} saved as "(imported)" copies, ${same} already here.${pics ? ` ${pics} photos restored.` : ''}`, 6000);
    } catch (e) { toast(`Import did not work: ${e.message}`, 6000); }
  };
  input.click();
}
