// textarea-editor.js - the simple editor (a plain text box). Works everywhere, including Chinese input.
// It follows the contract described in editor.js.
import { toggleList as toggleListLines } from '../text/lists.js';

export function createTextareaEditor(host, opts = {}) {
  const ta = document.createElement('textarea');
  ta.className = 'editor-textarea';
  ta.spellcheck = true;
  ta.setAttribute('aria-label', 'Note text');
  ta.placeholder = 'Start writing…';
  host.appendChild(ta);

  let composing = false;           // true while typing with an input method (Chinese etc.)
  ta.addEventListener('compositionstart', () => { composing = true; });
  ta.addEventListener('compositionend', () => { composing = false; opts.onChange && opts.onChange(ta.value); checkSuggest(); });
  ta.addEventListener('input', () => { if (!composing) { opts.onChange && opts.onChange(ta.value); checkSuggest(); } });
  ta.addEventListener('keydown', onKey);
  ta.addEventListener('click', checkSuggest);
  const cursorMoved = () => { if (document.activeElement === ta && opts.onCursor) opts.onCursor(); };
  ['keyup', 'click', 'input', 'focus'].forEach((n) => ta.addEventListener(n, cursorMoved));
  document.addEventListener('selectionchange', cursorMoved);       // tablets: moving the cursor by touch
  ta.addEventListener('paste', (e) => {
    const pics = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type));
    if (pics.length && opts.onPasteFiles) { e.preventDefault(); return opts.onPasteFiles(pics); }
    const r = opts.onPasteText && opts.onPasteText((e.clipboardData && e.clipboardData.getData('text/plain')) || '');
    if (r != null) { e.preventDefault(); insertText(r); }
  });

  // Enter inside a list or checklist continues it on the next line.
  function onKey(e) {
    if (!e.isComposing && opts.onTableKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey))) {
      if (opts.onTableKey(e.key === 'Tab' ? (e.shiftKey ? 'Shift-Tab' : 'Tab') : 'Enter')) { e.preventDefault(); return; }
    }
    if (e.isComposing || e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey) return;
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return;
    const start = ta.value.lastIndexOf('\n', pos - 1) + 1;
    const line = ta.value.slice(start, pos);
    const m = /^(\s*)([-*+]|\d+\.)\s(\[[ xX]\]\s)?(.*)$/.exec(line);
    if (!m) return;
    e.preventDefault();
    if (!m[4]) { replaceRange(start, pos, ''); return; }   // empty item: stop the list
    const marker = /\d/.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
    insertText(`\n${m[1]}${marker} ${m[3] ? '[ ] ' : ''}`);
  }
  function replaceRange(a, b, text) {
    ta.focus(); ta.setSelectionRange(a, b);
    if (!document.execCommand || !document.execCommand('insertText', false, text)) {
      ta.setRangeText(text, a, b, 'end'); ta.dispatchEvent(new Event('input'));
    }
  }
  function insertText(text) {
    ta.focus();
    if (!document.execCommand || !document.execCommand('insertText', false, text)) {
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input'));
    }
  }
  function wrapSelection(before, after = before) {
    const a = ta.selectionStart, b = ta.selectionEnd;
    const sel = ta.value.slice(a, b);
    insertText(before + sel + after);
    if (!sel) ta.setSelectionRange(a + before.length, a + before.length);
  }
  function toggleLinePrefix(prefix) {
    const a = ta.selectionStart;
    const start = ta.value.lastIndexOf('\n', a - 1) + 1;
    let end = ta.value.indexOf('\n', a); if (end < 0) end = ta.value.length;
    const line = ta.value.slice(start, end);
    const next = line.startsWith(prefix) ? line.slice(prefix.length) : prefix + line;
    replaceRange(start, end, next);
  }
  // bullet / number / check on every line touched by the selection (or take it off again)
  function toggleList(kind) {
    const a = ta.selectionStart; let z = ta.selectionEnd;
    const justCursor = a === z;
    if (z > a && ta.value[z - 1] === '\n') z--;
    const start = ta.value.lastIndexOf('\n', a - 1) + 1;
    let end = ta.value.indexOf('\n', z); if (end < 0) end = ta.value.length;
    const next = toggleListLines(ta.value.slice(start, end).split('\n'), kind).join('\n');
    replaceRange(start, end, next);
    ta.setSelectionRange(justCursor ? start + next.length : start, start + next.length);
  }
  function scrollToLine(n) {
    const lines = ta.value.split('\n');
    const pos = lines.slice(0, n).join('\n').length + (n ? 1 : 0);
    ta.focus(); ta.setSelectionRange(pos, pos);
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24;
    ta.scrollTop = Math.max(0, (n - 2) * lh);
  }

  // Suggestions: typing [[ or # offers choices. The screen decides what to show.
  function checkSuggest() {
    if (!opts.onSuggest) return;
    const pos = ta.selectionStart;
    const before = ta.value.slice(Math.max(0, pos - 60), pos);
    let m = /\[\[([^\]\n]*)$/.exec(before);
    if (m) return opts.onSuggest({ kind: 'wiki', query: m[1], apply: (t) => complete(pos - m[1].length, pos, `${t}]]`) });
    m = /(?:^|\s)#([\p{L}\p{N}_\/-]*)$/u.exec(before);
    if (m) return opts.onSuggest({ kind: 'tag', query: m[1], apply: (t) => complete(pos - m[1].length, pos, `${t} `) });
    opts.onSuggest(null);
  }
  function complete(a, b, text) { replaceRange(a, b, text); opts.onSuggest && opts.onSuggest(null); }

  return {
    getValue: () => ta.value,
    // keeps the cursor where it was when text is replaced from outside (for example a calendar id is added)
    setValue(text) { const a = ta.selectionStart, b = ta.selectionEnd; ta.value = text; if (document.activeElement === ta) ta.setSelectionRange(Math.min(a, text.length), Math.min(b, text.length)); },
    getCursorLine: () => ta.value.slice(0, ta.selectionStart).split('\n').length - 1,
    focus: () => ta.focus(),
    insertText, wrapSelection, toggleLinePrefix, toggleList, scrollToLine,
    getCursor: () => ta.selectionStart,
    replaceRange(from, to, text, cursor, cursorEnd) { replaceRange(from, to, text); const c = cursor == null ? from + text.length : cursor; ta.setSelectionRange(c, cursorEnd == null ? c : cursorEnd); },
    destroy() { document.removeEventListener('selectionchange', cursorMoved); ta.remove(); },
  };
}
