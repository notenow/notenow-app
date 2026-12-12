// images.js - photos attached to notes. A photo is shrunk, kept in the browser (IndexedDB) and written
// into the note as  ![name](img:ID)  so the note text stays short. Syncing them to Drive: google/image-sync.js.
import { putImage, getImage, allImageIds } from './db.js';

const MAX_SIDE = 1600, QUALITY = 0.82;
const urls = new Map();                                   // id -> blob address used by <img>

export const imageIdsIn = (body) => [...new Set([...String(body || '').matchAll(/!\[[^\]]*\]\(img:([\w-]+)\)/g)].map((m) => m[1]))];
export const imageMarkdown = (id, name) => `![${String(name || 'Photo').replace(/[\[\]]/g, '')}](img:${id})`;
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const baseName = (n) => (String(n || 'Photo').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Photo').slice(0, 40);

// Shrinks a picture so a phone photo does not fill the storage. Pictures that cannot be read are kept as they are.
async function shrink(file) {
  if (/gif|svg/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', QUALITY));
    if (!blob) return file;
    return k === 1 && file.size && file.size < blob.size ? file : blob;       // already small: keep the original
  } catch (e) { return file; }
}

// Adds a picture file. Returns { id, name } to put into the note.
export async function addPhoto(file) {
  const blob = await shrink(file);
  const id = newId(), name = baseName(file.name);
  await putImage({ id, blob, name, type: blob.type || 'image/jpeg', driveId: '', created: Date.now() });
  return { id, name };
}

export async function imageRecord(id) { return getImage(id); }
export const saveImageRecord = (r) => putImage(r);
export const localImageIds = () => allImageIds();
export const extFor = (type) => ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' })[type] || 'jpg';

// A blob address for <img src>. '' when this device does not have the picture.
export async function imageUrl(id) {
  if (urls.has(id)) return urls.get(id);
  const r = await getImage(id);
  if (!r || !r.blob) return '';
  const u = URL.createObjectURL(r.blob); urls.set(id, u); return u;
}

// Fills in the pictures of a rendered preview.
export function fillImages(root) {
  root.querySelectorAll('img[data-img]').forEach(async (img) => {
    const u = await imageUrl(img.dataset.img);
    if (u) img.src = u;
    else { const s = document.createElement('span'); s.className = 'img-missing'; s.textContent = `Photo “${img.alt || ''}” is not on this device yet. Press Sync.`; img.replaceWith(s); }
  });
}
