// editor.js - THE DOOR to the text editor. The rest of the app only uses createEditor().
// To swap the editor, change the one import below. Any editor must give back these functions:
//   getValue(), setValue(text), focus(), destroy(), getCursorLine(),
//   wrapSelection(before, after), toggleLinePrefix(prefix), insertText(text), scrollToLine(n)
// and call opts.onChange(text) whenever the text changes.
// Optional: opts.onSuggest({kind:'wiki'|'tag', query, rect, apply(text)}) to show suggestions.
import { createTextareaEditor } from './textarea-editor.js';

export function createEditor(host, opts) {
  return createTextareaEditor(host, opts);
}
