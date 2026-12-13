// attach.js - the paper-clip button: put a photo or a .md document into the note.
// Photos: on a PC this opens the file picker; on Android the phone offers Camera or Gallery.
import { addPhoto, imageMarkdown } from '../data/images.js';
import { toast, placeNear } from '../util/dom.js';

let menu = null;
export function closeAttachMenu() { if (menu) { menu.remove(); menu = null; } }

// Blank lines around what we put in, so it sits on its own lines.
function onOwnLines(ed, text) {
  const v = ed.getValue(), pos = ed.getCursor(), before = v.slice(0, pos);
  const pre = pos === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  return pre + text.replace(/\s+$/, '') + '\n\n';
}

export async function insertPhotos(ed, files) {
  const pics = [...files].filter((f) => /^image\//.test(f.type));
  if (!pics.length) return toast('That is not a picture.');
  const lines = [];
  for (const f of pics) {
    try { const { id, name } = await addPhoto(f); lines.push(imageMarkdown(id, name)); }
    catch (e) { toast(`Could not add ${f.name || 'the photo'}: ${e.message}`); }
  }
  if (lines.length) { ed.insertText(onOwnLines(ed, lines.join('\n\n'))); toast(lines.length === 1 ? 'Photo added.' : `${lines.length} photos added.`); }
}

export async function insertMarkdownFile(ed, file) {
  try {
    const text = await file.text();
    if (!text.trim()) return toast('That file is empty.');
    ed.insertText(onOwnLines(ed, text.replace(/^\uFEFF/, '')));
    toast(`Inserted “${file.name}”.`);
  } catch (e) { toast(`Could not read the file: ${e.message}`); }
}

function pick(accept, multiple, done, camera) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = accept; input.multiple = multiple;
  if (camera) input.setAttribute('capture', 'environment');      // phones open the camera straight away
  input.onchange = () => { if (input.files && input.files.length) done(input.files); };
  input.click();
}

export function openAttachMenu(anchor, ed) {
  closeAttachMenu();
  menu = document.createElement('div');
  menu.className = 'attach-menu';
  menu.innerHTML = `<button class="pop-item" data-k="camera">Take a photo (camera)</button><button class="pop-item" data-k="photo">Choose a picture…</button><button class="pop-item" data-k="md">Markdown document (.md)…</button><button class="pop-item" data-k="epub">EPUB book → new notes…</button>`;
  document.body.appendChild(menu);
  placeNear(menu, anchor);
  menu.addEventListener('pointerdown', (e) => e.stopPropagation());
  menu.addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]') && e.target.closest('[data-k]').dataset.k;
    if (!k) return;
    closeAttachMenu();
    if (k === 'camera') pick('image/*', false, (files) => insertPhotos(ed, files), true);
    else if (k === 'photo') pick('image/*', true, (files) => insertPhotos(ed, files));
    else if (k === 'epub') import('./epub-import.js').then((m) => m.importEpub());
    else pick('.md,.markdown,.txt,text/markdown,text/plain', false, (files) => insertMarkdownFile(ed, files[0]));
  });
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!menu || !menu.contains(e.target)) { closeAttachMenu(); document.removeEventListener('pointerdown', off); } }), 0);
  document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { closeAttachMenu(); document.removeEventListener('keydown', esc); } });
}
