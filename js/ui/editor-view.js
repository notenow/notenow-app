// editor-view.js - the writing area: toolbar, title, details line, then the editor or the preview.
// The text editor itself comes from ../editor/editor.js (swappable).
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { esc, debounce } from '../util/dom.js';
import { editedLabel } from '../util/dates.js';
import { getNote, updateNote, listNotes, createNote } from '../data/notes.js';
import { noteTags } from '../data/query.js';
import { createEditor } from '../editor/editor.js';
import { renderMarkdown } from '../text/markdown.js';
import { toggleTaskInBody } from '../text/tasks.js';
import { findByTitle } from '../text/links.js';
import { showSuggestions, hideSuggestions } from './suggest.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';
import { openTaskEditor } from './task-editor.js';
import { openShare } from './share-dialog.js';
import { followLink } from './back-button.js';
import { createCursorPill } from './cursor-pill.js';
import { mountTagBox } from './tag-box.js';
import { openMoreMenu, openChoiceMenu } from './more-menu.js';
import { openAttachMenu, closeAttachMenu, insertPhotos } from './attach.js';
import { fillImages } from '../data/images.js';
import { inTable, tableAction, tableKey, insertTable, pasteText, openPicker, closePicker } from './table-tools.js';
import { parseTaskLine } from '../text/tasks.js';
import { toast } from '../util/dom.js';
import { getSetting, setSetting } from '../data/settings.js';

let tagBox = null;
let el, editor = null, shownId = null, shownPreview = null, bound = false, buildToken = 0;

export function mountEditorView(root) {
  el = root; editor = null; shownId = null;
  if (!bound) { bound = true; ['state', 'notes'].forEach((n) => on(n, onChange)); }
  onChange({ type: 'loaded' });
}

function onChange(info) {
  if (state.view !== 'notes') return;
  const n = getNote(state.selectedId);
  if (!n) { shownId = null; return showEmpty(); }
  if (info && info.type === 'bodyfix' && info.id === shownId && state.preview) { refreshPreview(n); return updateMeta(n); }
  if (info && info.type === 'bodyfix' && info.id === shownId && !state.preview) { if (editor && editor.getValue() !== n.body) editor.setValue(n.body); return updateMeta(n); }
  const external = info && ['loaded', 'synced', 'deleted', 'bodyfix'].includes(info.type);
  if (n.id !== shownId || state.preview !== shownPreview || external && !isTyping()) return build(n);
  updateMeta(n);
}
function refreshPreview(n) {
  const body = el.querySelector('[data-body]'); if (!body) return;
  body.innerHTML = `<div class="note-content">${renderMarkdown(n.body, { titles: new Set(listNotes().map((x) => x.title.toLowerCase())) })}</div>`;
  fillImages(body);
}
function isTyping() { return el.contains(document.activeElement) && document.activeElement.matches('textarea,.cm-content,input'); }

function showEmpty() {
  if (editor) { editor.destroy(); editor = null; }
  el.innerHTML = `<div class="empty-main"><h2>No note open</h2><p class="muted">Pick a note from the list, or press the orange + to write a new one.</p></div>`;
}

// The formatting buttons: one copy in the top bar (tablet, PC), one in the strip above the phone keyboard.
const FMT_BUTTONS = () => `<button class="icon-btn tb" data-act="heading" aria-label="Text style: heading or paragraph" title="Text style: Heading 1, 2, 3 or paragraph (works on all selected lines)"><span style="font-family:var(--font-ui);font-weight:600;font-size:15px;letter-spacing:-.02em">Aa</span></button>
      <button class="icon-btn tb" data-fmt="bold" aria-label="Bold"><b>B</b></button>
      <button class="icon-btn tb" data-fmt="italic" aria-label="Italic"><i style="font-family:var(--font-note)">I</i></button>
      <button class="icon-btn tb" data-fmt="underline" aria-label="Underline" title="Underline"><u>U</u></button>
      <button class="icon-btn tb" data-fmt="link" aria-label="Insert link">${icon('link')}</button>
      <button class="icon-btn tb" data-fmt="bullet" aria-label="Bulleted list" title="Bulleted list (works on all selected lines)">${icon('list')}</button>
      <button class="icon-btn tb" data-fmt="number" aria-label="Numbered list" title="Numbered list (works on all selected lines)">${icon('listnum')}</button>
      <button class="icon-btn tb" data-fmt="check" aria-label="Checklist" title="Checklist (works on all selected lines)">${icon('tasks')}</button>
      <button class="icon-btn tb" data-act="attach" aria-label="Add a photo or a .md document" title="Add a photo or a .md document">${icon('clip')}</button>
      <button class="icon-btn tb" data-act="table" aria-label="Insert a table" title="Insert a table">${icon('table')}</button>
      <button class="icon-btn tb" data-act="taskmenu" aria-label="Task date or note link" title="Task date and calendar, or a [[note link]]">${icon('calendar')}</button>`;

// Edit <-> Preview: keep the same place in the note instead of jumping to the top.
let keepScroll = null;
let pill = null;
function restoreScroll() {
  if (keepScroll == null) return;
  const r = keepScroll, sc = el.querySelector('.write-scroll');
  if (!sc) return;
  const go = () => { sc.scrollTop = r * Math.max(0, sc.scrollHeight - sc.clientHeight); };
  go(); requestAnimationFrame(go); setTimeout(() => { go(); }, 150); setTimeout(() => { go(); if (keepScroll === r) keepScroll = null; }, 600);
}

function build(n) {
  if (pill) { pill.destroy(); pill = null; }
  const tbHtml = FMT_BUTTONS();
  if (editor) { editor.destroy(); editor = null; }
  buildToken++;
  hideSuggestions(); closePicker(); closeAttachMenu();
  shownId = n.id; shownPreview = state.preview;
  el.innerHTML = `
    <div class="toolbar">
      <button class="icon-btn only-phone" data-act="back" aria-label="Back to the list">${icon('left')}</button>
      <button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button>
      <button class="icon-btn not-phone" data-act="toggle-list" aria-label="Show or hide the note list" title="Show or hide the note list">${icon('panelL')}</button>
      <span class="tb-group not-phone">${tbHtml}</span>
      <span style="flex:1"></span>
      <button class="icon-btn not-phone" data-act="share" aria-label="Share or copy for WhatsApp" title="Share or copy (WhatsApp)">${icon('share')}</button>
      <button class="icon-btn only-small not-phone" data-act="drawer-right" aria-label="This note">${icon('panelR')}</button>
      <button class="btn toggle not-phone" data-act="live" hidden title="Live view: hide the markdown symbols on lines you are not editing">Live</button>
      <button class="btn" data-act="preview">${state.preview ? 'Edit' : 'Preview'}</button>
      <button class="icon-btn only-phone" data-act="more" aria-label="More" title="More">⋯</button>
    </div>
    <div class="fmt-strip only-phone" data-fmtstrip>${tbHtml}</div>
    <div class="table-bar" data-tablebar hidden>${[['next', 'Next cell'], ['row+', '+ Row'], ['col+', '+ Column'], ['row-', '− Row'], ['col-', '− Column'], ['tidy', 'Tidy']].map(([k, l]) => `<button class="btn small" data-tbl="${k}">${l}</button>`).join('')}</div>
    <div class="write-scroll"><div class="write-col">
      <input class="note-title" aria-label="Note title" value="${esc(n.title)}">
      <div class="note-tags" data-tagbox></div>
      <div class="note-meta" data-meta></div>
      <div class="write-body" data-body></div>
    </div></div>`;
  tagBox = mountTagBox(el.querySelector('[data-tagbox]'), n.id);
  updateMeta(n);
  const body = el.querySelector('[data-body]');
  if (state.preview) {
    body.innerHTML = `<div class="note-content">${renderMarkdown(n.body, { titles: new Set(listNotes().map((x) => x.title.toLowerCase())) })}</div>`;
    fillImages(body);
    restoreScroll();
    el.querySelectorAll('.tb').forEach((b) => { b.disabled = true; b.style.opacity = .35; });
  } else {
    const token = ++buildToken;
    createEditor(body, { live: getSetting('editorLive'), onChange: (text) => { updateNote(n.id, { body: text }); pill && pill.update(); }, onSuggest: (s) => showSuggestions(s, editor), onCursor: () => { updateTableBar(); pill && pill.update(); },
      onTableKey: (k) => !!editor && tableKey(editor, k), onPasteText: (t) => pasteText(editor, t),
      onPasteFiles: (files) => editor && insertPhotos(editor, files) }).then((ed) => {
      if (token !== buildToken) return ed.destroy();               // the screen changed while loading
      editor = ed; ed.setValue(getNote(n.id).body);
      pill = createCursorPill({ getEditor: () => editor, getText: () => editor.getValue(), skip: () => inTable(editor), scroller: el.querySelector('.write-scroll') });
      restoreScroll();
      const bar = el.querySelector('[data-tablebar]');
      if (bar) {
        bar.addEventListener('pointerdown', (e) => e.preventDefault());     // pressing a button keeps the cursor (and keyboard) in the note
        bar.addEventListener('click', (e) => { const b = e.target.closest('[data-tbl]'); if (b && editor) { tableAction(editor, b.dataset.tbl); updateTableBar(); } });
      }
      const live = el.querySelector('[data-act=live]');
      if (live) { live.hidden = !ed.supportsLive; live.classList.toggle('on', !!getSetting('editorLive')); }
    });
  }
}
// Shows the row/column bar only while the cursor is inside a table.
function updateTableBar() {
  const bar = el && el.querySelector('[data-tablebar]');
  if (bar) bar.hidden = !(editor && inTable(editor));
}
function updateMeta(n) {
  const m = el.querySelector('[data-meta]');
  if (!m) return;
  if (tagBox) tagBox.refresh(n);
  const parts = [n.folder ? esc(n.folder) : 'No folder', editedLabel(n.updated)];
  m.innerHTML = parts.join(' &nbsp;·&nbsp; ');
  const t = el.querySelector('.note-title');
  if (t && document.activeElement !== t && !titleDirty && t.value !== n.title) t.value = n.title;
}

let titleDirty = false;      // a title typed a moment ago is not saved yet: do not put the old one back
const saveTitle = debounce((id, v) => { titleDirty = false; if (v.trim()) updateNote(id, { title: v.trim() }); }, 500);

export function initEditorEvents(root) {
  root.addEventListener('notenow-taskdate', (e) => { const n = getNote(state.selectedId); if (n) openTaskEditor({ noteId: n.id, line: e.detail.line }); });
  root.addEventListener('input', (e) => { if (e.target.matches('.note-title')) { titleDirty = true; saveTitle(state.selectedId, e.target.value); } });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act],[data-fmt]');
    const n = getNote(state.selectedId);
    if (e.target.closest('a.wikilink')) { e.preventDefault(); return openByTitle(e.target.closest('a.wikilink').dataset.title); }
    if (e.target.closest('a.tag')) { e.preventDefault(); return setState({ filter: { kind: 'tag', value: e.target.closest('a.tag').dataset.tag } }); }
    const ed = e.target.closest('[data-edit-line]');
    if (ed && n) return openTaskEditor({ noteId: n.id, line: +ed.dataset.editLine });
    if (!b) return;
    if (b.dataset.act === 'preview') { saveTitle.flush(state.selectedId, el.querySelector('.note-title').value); { const sc = el.querySelector('.write-scroll'); keepScroll = sc ? sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight) : null; } setState({ preview: !state.preview }); }
    else if (b.dataset.act === 'share') openShare(getNote(state.selectedId));
    else if (b.dataset.act === 'live') { const on = !getSetting('editorLive'); setSetting('editorLive', on); b.classList.toggle('on', on); editor && editor.setLive && editor.setLive(on); }
    else if (b.dataset.act === 'attach') { if (editor) openAttachMenu(b, editor); }
    else if (b.dataset.act === 'table') { if (editor) openPicker(b, (c, r) => { insertTable(editor, c, r); updateTableBar(); }); }
    else if (b.dataset.act === 'heading') { if (editor) openChoiceMenu(b, [['h1', 'Heading 1  (biggest)'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['p', 'Paragraph (plain text)']].map(([k, label]) => ({ label, run: () => { editor.toggleList(k); editor.focus(); } }))); }
    else if (b.dataset.act === 'taskmenu') { if (editor) openChoiceMenu(b, [
      { label: 'Task date and calendar…', run: () => taskDate(n) },
      { label: 'Link to a note  [[ ]]', run: () => { editor.wrapSelection('[[', ']]'); editor.focus(); } },
    ]); }
    else if (b.dataset.act === 'more') openMoreMenu(b, el);
    else if (b.dataset.act === 'drawer-left') openDrawer('left');
    else if (b.dataset.act === 'drawer-right') openDrawer('right');
    else if (b.dataset.fmt && editor) {
      const f = b.dataset.fmt;
      if (f === 'bold') editor.wrapSelection('**'); else if (f === 'italic') editor.wrapSelection('*'); else if (f === 'underline') editor.wrapSelection('<u>', '</u>');
      else if (f === 'link') editor.wrapSelection('[', '](https://)');
      else if (f === 'bullet' || f === 'number' || f === 'check') editor.toggleList(f);
      editor.focus();
    }
  });
  // tap a checkbox in the preview to tick it
  root.addEventListener('change', (e) => {
    const cb = e.target.closest('input[type=checkbox][data-line]');
    const n = getNote(state.selectedId);
    if (!cb || !n) return;
    updateNote(n.id, { body: toggleTaskInBody(n.body, +cb.dataset.line) });
    build(getNote(n.id));
  });
}

// Task date and calendar: the cursor must be on a task line.
function taskDate(n) {
  const line = editor.getCursorLine();
  if (parseTaskLine(getNote(n.id).body.split('\n')[line] || '')) return openTaskEditor({ noteId: n.id, line });
  toast('Put the cursor on a task line (a line starting with - [ ]) first.');
}

// Open the note with this title (make it if it does not exist yet).
export function openByTitle(title) {
  const found = findByTitle(listNotes(), title);
  const from = state.selectedId;
  const n = found || createNote({ title, body: '' });
  followLink(from, n.id);
  setState({ selectedId: n.id, view: 'notes' });
}
// Scroll to a heading (used by the outline in the right panel).
export function scrollToHeading(line) {
  if (state.preview) { const h = el.querySelector(`[data-line="${line}"]`); h && h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else editor && editor.scrollToLine(line);
}
