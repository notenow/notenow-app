// cursor-pill.js - a small floating pill by the cursor: after half a second without typing it offers
// Heading 1 / 2 / 3 / Paragraph; when words are selected it also offers Bold, Italic and Underline.
import { openChoiceMenu, closeMoreMenu } from './more-menu.js';

const IDLE = 500, IDLE_SELECT = 250;

export function createCursorPill({ getEditor, getText, scroller, skip }) {
  let pill = null, timer = null;

  const hide = () => { clearTimeout(timer); if (pill) { pill.remove(); pill = null; } };

  function headingLabel(ed) {
    const m = /^(#{1,6}) /.exec((getText().split('\n')[ed.getCursorLine()] || ''));
    return m ? `H${m[1].length}` : '¶';
  }
  function show() {
    const ed = getEditor();
    if (!ed || !ed.getCaretRect || !ed.hasFocus()) return;
    const r = ed.getCaretRect();
    if (!r) return;
    const lineText = getText().split('\n')[ed.getCursorLine()] || '';
    if (/^\s*(?:[-*+]\s|\d+[.)]\s|\|)/.test(lineText) || (skip && skip())) return;     // not on list, checklist or table lines
    hide();
    const sel = ed.hasSelection();
    pill = document.createElement('div');
    pill.className = 'cursor-pill';
    pill.innerHTML = (sel ? `<button data-p="bold" aria-label="Bold"><b>B</b></button><button data-p="italic" aria-label="Italic"><i>I</i></button><button data-p="underline" aria-label="Underline"><u>U</u></button>` : '')
      + `<button data-p="heading" aria-label="Heading or paragraph" title="Heading 1, 2, 3 or paragraph">${headingLabel(ed)} ▾</button>`;
    document.body.appendChild(pill);
    const w = pill.offsetWidth, h = pill.offsetHeight;
    let left = sel ? r.left : r.right + 8, top = sel ? r.top - h - 8 : r.top + (r.bottom - r.top - h) / 2;
    if (top < 36) top = r.bottom + 8;                                   // no room above: go below
    pill.style.left = `${Math.max(6, Math.min(left, window.innerWidth - w - 6))}px`;
    pill.style.top = `${top}px`;
    pill.addEventListener('pointerdown', (e) => e.preventDefault());    // keep the cursor and the keyboard
    pill.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      const ed2 = getEditor();
      if (!b || !ed2) return;
      const k = b.dataset.p;
      if (k === 'bold') ed2.wrapSelection('**');
      else if (k === 'italic') ed2.wrapSelection('*');
      else if (k === 'underline') ed2.wrapSelection('<u>', '</u>');
      else if (k === 'heading') {
        const anchor = b;
        openChoiceMenu(anchor, [['h1', 'Heading 1  (biggest)'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['p', 'Paragraph (plain text)']].map(([kind, label]) => ({ label, run: () => { ed2.toggleList(kind); ed2.focus(); } })));
        return;                       // keep the pill until the choice is made
      }
      hide(); ed2.focus();
    });
  }

  const onBlur = () => setTimeout(() => { const ed = getEditor(); if (!ed || !ed.hasFocus || !ed.hasFocus()) hide(); }, 100);
  document.addEventListener('focusout', onBlur);
  if (scroller) scroller.addEventListener('scroll', hide, { passive: true });
  return {
    // call whenever the cursor moves or the text changes
    update() {
      hide();
      const ed = getEditor();
      if (!ed || !ed.getCaretRect) return;
      timer = setTimeout(show, ed.hasSelection() ? IDLE_SELECT : IDLE);
    },
    hide,
    destroy() { hide(); closeMoreMenu(); document.removeEventListener('focusout', onBlur); },
  };
}
