// epub-import.js - "Import EPUB book": pick a .epub file, turn it into markdown notes.
import { openDialog } from './dialog.js';
import { toast, esc } from '../util/dom.js';
import { createNote } from '../data/notes.js';
import { readEpub } from '../data/epub.js';
import { addPhoto, imageMarkdown } from '../data/images.js';
import { setState } from '../state.js';

export function importEpub() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.epub,application/epub+zip';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    toast('Reading the book…');
    try {
      const buf = await file.arrayBuffer();
      const book = await readEpub(buf, { pictures: false });        // quick look first (no pictures saved yet)
      ask(file, buf, book);
    } catch (e) { toast(`Could not open the book: ${e.message}`, 6000); }
  };
  input.click();
}

function ask(file, buf, book) {
  const words = book.chapters.reduce((s, c) => s + c.md.split(/\s+/).length, 0);
  const d = openDialog({ title: 'Import EPUB book', html: `
    <p><b>${esc(book.title)}</b>${book.author ? `<br><span class="muted">${esc(book.author)}</span>` : ''}</p>
    <p class="muted small">${book.chapters.length} chapters, about ${words.toLocaleString()} words.</p>
    <label class="check"><input type="radio" name="how" value="split" checked> One note for each chapter (in a folder named after the book)</label>
    <label class="check"><input type="radio" name="how" value="one"> The whole book as one note (can be slow to edit)</label>
    <label class="check"><input type="checkbox" data-pics> Keep the pictures (makes the notes bigger)</label>
    <div class="dlg-actions"><span style="flex:1"></span><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="go">Import</button></div>` });
  d.el.querySelector('[data-a=cancel]').onclick = () => d.close();
  d.el.querySelector('[data-a=go]').onclick = async () => {
    const how = d.el.querySelector('input[name=how]:checked').value, pics = d.el.querySelector('[data-pics]').checked;
    d.close();
    toast('Importing…', 4000);
    try {
      const b = pics ? await readEpub(buf, { pictures: true, saveImage: async (im) => {
        const { id, name } = await addPhoto(new File([im.bytes], im.name, { type: im.type }));
        return imageMarkdown(id, im.alt || name);
      } }) : book;
      finish(b, how);
    } catch (e) { toast(`Import did not work: ${e.message}`, 6000); }
  };
}

const withTitle = (c) => (/^#{1,6} /.test(c.md) ? c.md : `# ${c.title}\n\n${c.md}`);

function finish(book, how) {
  let first;
  if (how === 'one') {
    const head = `# ${book.title}\n\n${book.author ? `_${book.author}_\n\n` : ''}`;
    first = createNote({ title: book.title, folder: 'Books', body: head + book.chapters.map((c) => `${/^#{1,6} /.test(c.md) ? '' : `## ${c.title}\n\n`}${c.md.replace(/^#{1,6} /gm, (m) => '#'.repeat(Math.min(6, m.length)) + ' ')}`).join('\n\n') });
  } else {
    const pad = String(book.chapters.length).length;
    book.chapters.forEach((c, i) => {
      const n = createNote({ title: `${String(i + 1).padStart(pad, '0')} ${c.title}`.slice(0, 120), folder: book.title.slice(0, 80), body: withTitle(c) });
      if (!first) first = n;
    });
  }
  toast(how === 'one' ? `Imported “${book.title}” as one note.` : `Imported ${book.chapters.length} chapters into the folder “${book.title.slice(0, 80)}”.`, 6000);
  if (first) setState({ selectedId: first.id, view: 'notes', preview: false, search: '', filter: { kind: 'all' } });
}
