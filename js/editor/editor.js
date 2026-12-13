// editor.js - THE DOOR to the text editor. The rest of the app only uses createEditor().
// To swap the editor, change the code in createEditor below. Any editor must give back these functions:
//   getValue(), setValue(text), focus(), destroy(), getCursorLine(),
//   wrapSelection(before, after), toggleLinePrefix(prefix), toggleList('bullet'|'number'|'check'), insertText(text), scrollToLine(n)
//   getCursor() (a position in the text), replaceRange(from, to, text, cursorAfter, cursorEnd)  (cursorEnd makes a selection)
// Optional: getCaretRect() {left,right,top,bottom} of the cursor, hasSelection(), hasFocus()  (for the floating pill)
// and call opts.onChange(text) whenever the text changes. Also: opts.onCursor() when the cursor moves,
// opts.onTableKey('Tab'|'Shift-Tab'|'Enter') -> true if the screen handled the key (tables),
// opts.onPasteText(text) -> text to put in instead of what was pasted, or null,
// opts.onPasteFiles(pictures) when pictures are pasted (the screen stores them). Optional extras:
//   supportsLive + setLive(on)      - live view (symbols hidden away from the cursor)
//   opts.onSuggest({kind:'wiki'|'tag', query, rect, apply(text)}) - [[ and # suggestions
// createEditor gives back a promise. If the better editor cannot load, the simple one is used.
import { createTextareaEditor } from './textarea-editor.js';

export async function createEditor(host, opts) {
  const forced = new URLSearchParams(location.search).get('editor');   // ?editor=textarea for testing
  if (forced !== 'textarea') {
    try {
      const m = await import('./codemirror-editor.js');
      return m.createCodeMirrorEditor(host, opts);
    } catch (e) { console.warn('CodeMirror editor not available, using the simple editor', e); }
  }
  return createTextareaEditor(host, opts);
}
