// share-dialog.js - "Share / copy" box: shows the note in WhatsApp's text style, with Copy, Share and Open WhatsApp.
import { openDialog } from './dialog.js';
import { esc, toast } from '../util/dom.js';
import { toWhatsApp } from '../text/whatsapp.js';
import { exportPdf, exportWord } from '../data/export-doc.js';

// Copy text to the clipboard (works on phones and PCs; falls back to an older method).
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* try the older way */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no */ }
  ta.remove(); return ok;
}

export function openShare(note) {
  if (!note) return;
  const d = openDialog({ title: 'Share or copy', wide: true, html: `
    <p class="muted">Your note in WhatsApp's text style: headings and links are rewritten, and bold and italic keep working. You can still edit it below.</p>
    <label class="check"><input type="checkbox" data-o="title" checked> Put the title on top</label>
    <label class="check"><input type="checkbox" data-o="dates" checked> Show task dates</label>
    <textarea class="share-text" data-text aria-label="Text to share" rows="12"></textarea>
    <div class="dlg-actions left">
      <button class="btn primary" data-a="copy">Copy for WhatsApp</button>
      ${navigator.share ? '<button class="btn" data-a="share">Share…</button>' : ''}
      <button class="btn" data-a="wa">Open WhatsApp</button>
      <button class="btn" data-a="md">Copy as markdown</button>
    </div>
    <div class="label" style="margin-top:14px">Save as a file</div>
    <div class="dlg-actions left"><button class="btn" data-a="pdf">PDF…</button><button class="btn" data-a="word">Word file</button></div>
    <p class="muted small">"Open WhatsApp" lets you pick a chat. If the note is very long, use Copy and paste it yourself.</p>` });
  const box = d.el.querySelector('[data-text]');
  const opt = (k) => d.el.querySelector(`[data-o=${k}]`).checked;
  const fill = () => { box.value = toWhatsApp(note.body, { title: opt('title') ? note.title : '', dates: opt('dates') }); };
  fill();
  d.el.addEventListener('change', (e) => { if (e.target.matches('[data-o]')) fill(); });
  d.el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'copy') toast((await copyText(box.value)) ? 'Copied. Now paste it in WhatsApp.' : 'Could not copy. Select the text and copy it by hand.', 3500);
    else if (a === 'md') toast((await copyText(note.body)) ? 'Copied the original markdown.' : 'Could not copy.', 3000);
    else if (a === 'pdf') exportPdf([note]);
    else if (a === 'word') { await exportWord([note]); toast('Saved. Open it from your downloads.', 3000); }
    else if (a === 'share') { try { await navigator.share({ title: note.title, text: box.value }); } catch (err) { /* cancelled */ } }
    else if (a === 'wa') window.open(`https://wa.me/?text=${encodeURIComponent(box.value)}`, '_blank', 'noopener');
  });
}
