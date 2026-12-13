// codemirror-editor.js - the better editor (CodeMirror 6): colours, undo, tick-able checkboxes,
// [[ and # suggestions, and the optional live view. Follows the contract in editor.js.
import { EditorState, EditorView, Compartment, keymap, history, historyKeymap, defaultKeymap, markdown, markdownLanguage, markdownKeymap, drawSelection, placeholder } from './vendor/cm6.bundle.js';
import { toggleList as toggleListLines } from '../text/lists.js';
import { theme, highlight } from './cm-theme.js';
import { liveView } from './cm-live.js';

export function createCodeMirrorEditor(host, opts = {}) {
  let live = !!opts.live;
  let external = false;                // true while we put text in ourselves (so it is not "a change")
  const liveSlot = new Compartment();

  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: '',
      extensions: [
        history(), drawSelection(), EditorView.lineWrapping,
        markdown({ base: markdownLanguage }),
        keymap.of([
          { key: 'Tab', run: () => !!(opts.onTableKey && opts.onTableKey('Tab')) },
          { key: 'Shift-Tab', run: () => !!(opts.onTableKey && opts.onTableKey('Shift-Tab')) },
          { key: 'Enter', run: () => !!(opts.onTableKey && opts.onTableKey('Enter')) },
          ...markdownKeymap, ...historyKeymap, ...defaultKeymap]),
        theme, highlight, placeholder('Start writing…'),
        liveSlot.of(liveView(() => live)),
        EditorView.contentAttributes.of({ 'aria-label': 'Note text', spellcheck: 'true' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !external && opts.onChange) opts.onChange(u.state.doc.toString());
          if (u.docChanged || u.selectionSet) suggest(u.view);
          if ((u.docChanged || u.selectionSet) && opts.onCursor) opts.onCursor();
        }),
        EditorView.domEventHandlers({
          paste(e, v) {
            const pics = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type));
            if (pics.length && opts.onPasteFiles) { e.preventDefault(); opts.onPasteFiles(pics); return true; }
            const r = opts.onPasteText && opts.onPasteText((e.clipboardData && e.clipboardData.getData('text/plain')) || '');
            if (r == null) return false;
            e.preventDefault(); v.dispatch(v.state.replaceSelection(r)); return true;
          },
        }),
      ],
    }),
  });

  // [[ and # suggestions (the screen shows the list; see ui/suggest.js)
  function suggest(v) {
    if (!opts.onSuggest) return;
    const sel = v.state.selection.main;
    if (!sel.empty || !v.hasFocus) return opts.onSuggest(null);
    const line = v.state.doc.lineAt(sel.head);
    const before = line.text.slice(0, sel.head - line.from);
    const rect = v.coordsAtPos(sel.head);
    let m = /\[\[([^\]\n]*)$/.exec(before);
    if (m) return opts.onSuggest({ kind: 'wiki', query: m[1], rect, apply: (t) => complete(sel.head - m[1].length, sel.head, `${t}]]`) });
    m = /(?:^|\s)#([\p{L}\p{N}_\/-]*)$/u.exec(before);
    if (m) return opts.onSuggest({ kind: 'tag', query: m[1], rect, apply: (t) => complete(sel.head - m[1].length, sel.head, `${t} `) });
    opts.onSuggest(null);
  }
  function complete(from, to, text) {
    view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } });
    view.focus(); opts.onSuggest && opts.onSuggest(null);
  }

  return {
    supportsLive: true,
    getValue: () => view.state.doc.toString(),
    setValue(text) {
      if (text === view.state.doc.toString()) return;
      const sel = view.state.selection.main;
      external = true;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: Math.min(sel.anchor, text.length), head: Math.min(sel.head, text.length) } });
      external = false;
    },
    focus: () => view.focus(),
    getCursor: () => view.state.selection.main.head,
    replaceRange(from, to, text, cursor, cursorEnd) {
      const c = cursor == null ? from + text.length : cursor;
      view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: c, head: cursorEnd == null ? c : cursorEnd } });
      view.focus();
    },
    destroy: () => view.destroy(),
    getCursorLine: () => view.state.doc.lineAt(view.state.selection.main.head).number - 1,
    insertText(text) { view.dispatch(view.state.replaceSelection(text)); view.focus(); },
    wrapSelection(before, after = before) {
      const r = view.state.selection.main;
      const sel = view.state.sliceDoc(r.from, r.to);
      view.dispatch({ changes: { from: r.from, to: r.to, insert: before + sel + after },
        selection: sel ? { anchor: r.from + before.length + sel.length + after.length } : { anchor: r.from + before.length } });
      view.focus();
    },
    toggleLinePrefix(prefix) {
      const line = view.state.doc.lineAt(view.state.selection.main.head);
      const has = line.text.startsWith(prefix);
      view.dispatch({ changes: has ? { from: line.from, to: line.from + prefix.length } : { from: line.from, insert: prefix } });
      view.focus();
    },
    // for the floating pill: where the cursor (or the start of the selection) is on screen
    getCaretRect() { const r = view.coordsAtPos(view.state.selection.main.from); const e = view.coordsAtPos(view.state.selection.main.head); return r && e ? { left: r.left, right: e.right, top: r.top, bottom: r.bottom } : null; },
    hasSelection: () => !view.state.selection.main.empty,
    hasFocus: () => view.hasFocus,
    toggleList(kind) {
      const st = view.state, sel = st.selection.main, doc = st.doc;
      const first = doc.lineAt(sel.from);
      const last = doc.lineAt(sel.to > sel.from && doc.lineAt(sel.to).from === sel.to ? sel.to - 1 : sel.to);
      const old = doc.sliceString(first.from, last.to);
      const next = toggleListLines(old.split('\n'), kind).join('\n');
      const end = first.from + next.length;
      // just a cursor: keep it (at the end of the line) so typing carries on; real selections stay selected
      view.dispatch({ changes: { from: first.from, to: last.to, insert: next }, selection: sel.empty ? { anchor: end } : { anchor: first.from, head: end } });
      view.focus();
    },
    scrollToLine(n) {
      const line = view.state.doc.line(Math.min(view.state.doc.lines, n + 1));
      view.dispatch({ selection: { anchor: line.from }, effects: EditorView.scrollIntoView(line.from, { y: 'start', yMargin: 20 }) });
      view.focus();
    },
    setLive(on) { live = !!on; view.dispatch({ effects: liveSlot.reconfigure(liveView(() => live)) }); },
  };
}
