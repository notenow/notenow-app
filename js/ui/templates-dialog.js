// templates-dialog.js - pick a template to start a new note, or add / edit / remove templates.
import { openDialog, askConfirm } from './dialog.js';
import { esc } from '../util/dom.js';
import { state, setState } from '../state.js';
import { createNote, getNote } from '../data/notes.js';
import { getTemplates, saveTemplates, resetTemplates, fillTemplate } from '../data/templates.js';
import { closeDrawers } from './layout.js';
import { uid } from '../util/dom.js';

export function openTemplates() {
  const d = openDialog({ title: 'Templates', html: '<div data-body></div>' });
  const body = d.el.querySelector('[data-body]');
  let editing = null;                                   // the template being edited (or {} for a new one)

  const list = () => {
    const items = getTemplates();
    body.innerHTML = `<p class="muted small">Tap a template to start a new note from it.</p>
      <div class="trash-list">${items.map((t) => `<div class="trash-row"><button class="tpl-use" data-use="${esc(t.id)}">${esc(t.name)}</button>
        <button class="btn small" data-edit="${esc(t.id)}">Edit</button></div>`).join('') || '<div class="muted">No templates yet.</div>'}</div>
      <div class="dlg-actions"><button class="btn" data-reset title="Bring back the starter templates">Reset</button><span style="flex:1"></span><button class="btn primary" data-new>＋ New template</button></div>`;
  };
  const form = () => {
    const t = editing, open = getNote(state.selectedId);
    body.innerHTML = `<label class="field"><span>Name</span><input type="text" data-f="name" value="${esc(t.name || '')}" placeholder="For example: Meeting notes"></label>
      <label class="field"><span>What goes in the note</span><textarea data-f="body" rows="10" style="font-family:var(--mono,monospace)">${esc(t.body || '')}</textarea></label>
      <p class="muted small">{{date}} becomes today's date and {{time}} the time, when you use the template.</p>
      <div class="dlg-actions">${t.id ? '<button class="btn danger" data-del>Delete</button>' : ''}${open ? '<button class="btn" data-fill>Copy the open note into this</button>' : ''}<span style="flex:1"></span><button class="btn" data-cancel>Back</button><button class="btn primary" data-save>Save</button></div>`;
  };
  list();
  body.addEventListener('click', async (e) => {
    const q = (s) => e.target.closest(s);
    if (q('[data-use]')) {
      const t = getTemplates().find((x) => x.id === q('[data-use]').dataset.use); if (!t) return;
      const n = createNote({ title: t.name, body: fillTemplate(t.body) });
      d.close(); closeDrawers();
      setState({ selectedId: n.id, preview: false, search: '', view: 'notes', pane: 'editor' });
    } else if (q('[data-edit]')) { editing = { ...getTemplates().find((x) => x.id === q('[data-edit]').dataset.edit) }; form(); }
    else if (q('[data-new]')) { editing = { name: '', body: '' }; form(); }
    else if (q('[data-reset]')) { if (await askConfirm('Bring back the starter templates? Your own templates will be removed.', 'Reset', true)) { resetTemplates(); list(); } }
    else if (q('[data-cancel]')) { editing = null; list(); }
    else if (q('[data-fill]')) { const n = getNote(state.selectedId); if (n) { body.querySelector('[data-f=body]').value = n.body; const nm = body.querySelector('[data-f=name]'); if (!nm.value.trim()) nm.value = n.title; } }
    else if (q('[data-del]')) { if (await askConfirm(`Delete the template "${editing.name}"?`, 'Delete', true)) { saveTemplates(getTemplates().filter((x) => x.id !== editing.id)); editing = null; list(); } }
    else if (q('[data-save]')) {
      const name = body.querySelector('[data-f=name]').value.trim(); if (!name) return body.querySelector('[data-f=name]').focus();
      const t = { id: editing.id || uid(), name: name.slice(0, 60), body: body.querySelector('[data-f=body]').value };
      const all = getTemplates(), at = all.findIndex((x) => x.id === t.id);
      if (at >= 0) all[at] = t; else all.push(t);
      saveTemplates([...all]); editing = null; list();
    }
  });
}
