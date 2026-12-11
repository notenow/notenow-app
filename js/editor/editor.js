// editor.js - THE DOOR to the text editor. The rest of the app only uses createEditor().
// To swap the editor, change the code in createEditor below. Any editor must give back these functions:
//   getValue(), setValue(text), focus(), destroy(), getCursorLine(),
//   wrapSelection(before, after), toggleLinePrefix(prefix), insertText(text), scrollToLine(n)
// and call opts.onChange(text) whenever the text changes. Optional extras:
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
