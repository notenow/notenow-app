// cm-live.js - the "live view": checkboxes you can tick, coloured [[links]], #tags and task dates,
// and (when switched on) markdown symbols hidden on every line except the one you are editing.
import { Decoration, WidgetType, ViewPlugin, syntaxTree, RangeSetBuilder } from './vendor/cm6.bundle.js';

// "+ date" chip at the end of a task line without a date; opens the task window (the screen listens for the event).
class DateChip extends WidgetType {
  eq() { return true; }
  ignoreEvent() { return true; }
  toDOM(view) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cm-adddate'; b.textContent = '+ date';
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => {
      e.preventDefault();
      const line = view.state.doc.lineAt(view.posAtDOM(b)).number - 1;
      view.dom.dispatchEvent(new CustomEvent('notenow-taskdate', { bubbles: true, detail: { line } }));
    });
    return b;
  }
}

class Checkbox extends WidgetType {
  constructor(checked) { super(); this.checked = checked; }
  eq(o) { return o.checked === this.checked; }
  toDOM(view) {
    const box = document.createElement('input');
    box.type = 'checkbox'; box.className = 'cm-checkbox'; box.checked = this.checked;
    box.setAttribute('aria-label', 'Done');
    box.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('click', (e) => {
      e.preventDefault();
      const pos = view.posAtDOM(box);                       // position of "["
      view.dispatch({ changes: { from: pos + 1, to: pos + 2, insert: this.checked ? ' ' : 'x' } });
    });
    return box;
  }
  ignoreEvent() { return false; }
}

const HIDE = Decoration.replace({});
const WIKI = /\[\[[^\]\n]+\]\]/g;
const TAG = /(^|[\s(])(#(?=[\p{L}\p{N}_\/-]*\p{L})[\p{L}\p{N}_\/-]+)/gu;
const DATE = /(^|\s)(@\d{4}-\d{2}-\d{2}(?:\.\.\d{4}-\d{2}-\d{2})?)(?=\s|$)/g;
const CAL = /(^|\s)(\+cal(?::[A-Za-z0-9_-]+)?)(?=\s|$)/g;
const TASK = /^\s*[-*+]\s+\[([ xX])\]/;

// live = true hides markdown symbols away from the cursor.
export function liveView(getLive) {
  function build(view) {
    const { state } = view;
    const live = getLive();
    const items = [];
    const activeLines = new Set();
    for (const r of state.selection.ranges) {
      for (let l = state.doc.lineAt(r.from).number; l <= state.doc.lineAt(r.to).number; l++) activeLines.add(l);
    }
    const add = (from, to, deco) => { if (to >= from) items.push({ from, to, deco }); };
    const cursorIn = (from, to) => state.selection.ranges.some((r) => r.from <= to && r.to >= from);

    for (const { from, to } of view.visibleRanges) {
      // plain-text patterns, line by line
      for (let pos = from; pos <= to;) {
        const line = state.doc.lineAt(pos);
        const text = line.text;
        const tk = TASK.exec(text);
        let inFence = false;
        if (tk) {
          const at = text.indexOf('[');
          if (!cursorIn(line.from + at, line.from + at + 3)) add(line.from + at, line.from + at + 3, Decoration.replace({ widget: new Checkbox(tk[1] !== ' ') }));
          if (tk[1] !== ' ') add(line.from + at + 3, line.to, Decoration.mark({ class: 'cm-task-done' }));
          else if (!/(^|\s)@\d{4}-\d{2}-\d{2}/.test(text)) add(line.to, line.to, Decoration.widget({ widget: new DateChip(), side: 1 }));
        }
        for (const m of text.matchAll(WIKI)) add(line.from + m.index, line.from + m.index + m[0].length, Decoration.mark({ class: 'cm-wikilink' }));
        for (const m of text.matchAll(TAG)) add(line.from + m.index + m[1].length, line.from + m.index + m[0].length, Decoration.mark({ class: 'cm-tag' }));
        for (const m of text.matchAll(DATE)) add(line.from + m.index + m[1].length, line.from + m.index + m[0].length, Decoration.mark({ class: 'cm-taskdate' }));
        for (const m of text.matchAll(CAL)) add(line.from + m.index + m[1].length, line.from + m.index + m[0].length, Decoration.mark({ class: 'cm-taskcal' }));
        pos = line.to + 1;
      }
      // markdown structure
      syntaxTree(state).iterate({ from, to, enter(node) {
        const name = node.name;
        const line = state.doc.lineAt(node.from);
        const active = activeLines.has(line.number);
        let m;
        if ((m = /^ATXHeading(\d)$/.exec(name))) add(line.from, line.from, Decoration.line({ class: `cm-h${m[1]}` }));
        else if (name === 'Blockquote') for (let l = state.doc.lineAt(node.from).number; l <= state.doc.lineAt(node.to).number; l++) { const ln = state.doc.line(l); add(ln.from, ln.from, Decoration.line({ class: 'cm-quote' })); }
        if (!live || active) return;
        if (name === 'HeaderMark') add(node.from, Math.min(node.to + 1, line.to), HIDE);
        else if (name === 'EmphasisMark' || name === 'StrikethroughMark') add(node.from, node.to, HIDE);
        else if (name === 'CodeMark' && node.node.parent && node.node.parent.name === 'InlineCode') add(node.from, node.to, HIDE);
        else if (name === 'QuoteMark') add(node.from, Math.min(node.to + 1, line.to), HIDE);
        else if (name === 'LinkMark' || name === 'URL') { if (node.node.parent && node.node.parent.name === 'Link') add(node.from, node.to, HIDE); }
        else if (name === 'ListMark' && TASK.test(line.text)) add(node.from, Math.min(node.to + 1, line.to), HIDE);
        else if (name === 'Link') add(node.from, node.to, Decoration.mark({ class: 'cm-livelink' }));
      } });
    }
    // decorations must be added in order
    items.sort((a, b) => a.from - b.from || (a.deco.startSide || 0) - (b.deco.startSide || 0) || a.to - b.to);
    const b = new RangeSetBuilder();
    let lastReplaceEnd = -1;
    for (const it of items) {
      const isReplace = it.deco.spec && (it.deco.spec.widget || it.deco === HIDE);
      if (isReplace && it.from < lastReplaceEnd) continue;          // never overlap two hidden parts
      b.add(it.from, it.to, it.deco);
      if (isReplace) lastReplaceEnd = it.to;
    }
    return b.finish();
  }
  return ViewPlugin.fromClass(class {
    constructor(view) { this.decorations = build(view); }
    update(u) { if (u.docChanged || u.selectionSet || u.viewportChanged || u.transactions.some((t) => t.reconfigured) || u.focusChanged) this.decorations = build(u.view); }
  }, { decorations: (v) => v.decorations });
}
