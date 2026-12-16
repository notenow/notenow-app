// categories-dialog.js - add, rename, recolour and remove categories (Work, Family, ...).
import { openDialog, askConfirm } from './dialog.js';
import { esc } from '../util/dom.js';
import { listNotes } from '../data/notes.js';
import { getCategories, addCategory, removeCategory, renameCategory, recolorCategory, COLORS, colorVar } from '../data/categories.js';
import { state, setState } from '../state.js';

export function openCategories() {
  const d = openDialog({ title: 'Categories', html: '<div data-body></div>' });
  const body = d.el.querySelector('[data-body]');
  const draw = () => {
    const notes = listNotes();
    body.innerHTML = `<p class="muted small">A category is a label for a whole note. Each note has one category, or none.</p>
      <div class="trash-list">${getCategories().map((c) => `<div class="trash-row cat-row" data-name="${esc(c.name)}">
        <button class="cat-swatch" data-color style="background:${colorVar(c.color)}" aria-label="Change colour" title="Change colour"></button>
        <input class="cat-name" data-rename value="${esc(c.name)}" aria-label="Category name" maxlength="40">
        <span class="muted small">${notes.filter((n) => n.category === c.name).length}</span>
        <button class="btn small danger" data-remove>Remove</button></div>`).join('') || '<div class="muted">No categories yet.</div>'}</div>
      <div class="cat-add"><input data-new-name placeholder="New category, for example Work" maxlength="40" aria-label="New category name"><button class="btn primary" data-add>Add</button></div>`;
  };
  draw();
  const add = () => { const i = body.querySelector('[data-new-name]'); if (addCategory(i.value)) draw(); else i.focus(); };
  body.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-name]'), name = row && row.dataset.name;
    if (e.target.closest('[data-add]')) add();
    else if (e.target.closest('[data-color]')) {                      // next colour in the row of colours
      const cur = getCategories().find((c) => c.name === name);
      recolorCategory(name, COLORS[(COLORS.indexOf(cur.color) + 1) % COLORS.length]); draw();
    } else if (e.target.closest('[data-remove]')) {
      const n = listNotes().filter((x) => x.category === name).length;
      if (await askConfirm(`Remove the category "${name}"?${n ? ` ${n} note${n === 1 ? '' : 's'} will become uncategorised. No note is deleted.` : ''}`, 'Remove', true)) {
        removeCategory(name);
        if (state.filter.kind === 'category' && state.filter.value === name) setState({ filter: { kind: 'all' } });
        draw();
      }
    }
  });
  body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-new-name]')) add(); else if (e.key === 'Enter' && e.target.matches('[data-rename]')) e.target.blur(); });
  body.addEventListener('change', (e) => {
    if (!e.target.matches('[data-rename]')) return;
    const from = e.target.closest('[data-name]').dataset.name, to = renameCategory(from, e.target.value);
    if (state.filter.kind === 'category' && state.filter.value === from && to !== from) setState({ filter: { kind: 'category', value: to } });
    draw();
  });
}
