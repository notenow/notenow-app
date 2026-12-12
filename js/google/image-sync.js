// image-sync.js - keeps attached photos on Drive too, so your other devices can show them.
// Each photo is one file "img-ID.jpg" in the NoteNow folder. Only photos that notes use are sent or fetched.
// Needs testing by Eric with real Google.
import { listNotes } from '../data/notes.js';
import { imageIdsIn, imageRecord, saveImageRecord, extFor } from '../data/images.js';
import { saveBinary, downloadBlob } from './drive.js';

export const isImageFile = (f) => /^image\//.test(f.mimeType || '');
const idOf = (f) => { const m = /^img-([\w-]+)\.\w+$/.exec(f.name || ''); return m && m[1]; };

// files = the Drive folder listing. Returns { sent, got }.
export async function syncImages(folderId, files) {
  const remote = new Map(files.filter(isImageFile).map((f) => [idOf(f), f]).filter(([id]) => id));
  const wanted = [...new Set(listNotes().flatMap((n) => imageIdsIn(n.body)))];
  let sent = 0, got = 0;
  for (const id of wanted) {
    const rec = await imageRecord(id), f = remote.get(id);
    if (rec && rec.blob) {
      if (f) { if (!rec.driveId) await saveImageRecord({ ...rec, driveId: f.id }); continue; }       // already there
      const up = await saveBinary({ folderId, name: `img-${id}.${extFor(rec.type)}`, blob: rec.blob, mime: rec.type || 'image/jpeg', appProperties: { imageId: id } });
      await saveImageRecord({ ...rec, driveId: up.id }); sent++;
    } else if (f) {
      const blob = await downloadBlob(f.id);
      await saveImageRecord({ id, blob, name: 'Photo', type: blob.type || f.mimeType || 'image/jpeg', driveId: f.id, created: Date.now() }); got++;
    }
  }
  return { sent, got };
}
