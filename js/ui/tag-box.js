// tag-box.js - the small tags row under the note title: chips you can remove, and a box to add a tag with suggestions.
// The tags are written as #words on the first line of the note, so notes, sync and search are unchanged.
import { esc } from '../util/dom.js';
import { getNote, updateNote, listNotes } from '../data/notes.js';
import { emit } from '../util/events.js';
import { tagCounts } from '../data/query.js';
import { extractTags, tagLineTags, addTagToBody, removeTagFromBody, cleanTag } from '../text/tags.js';
import { icon } from './icons.js';

export function mountTagBox(host, noteId) {
  host.innerHTML = `<span class="tag-chips" data-chips></span><span class="tag-add"><input class="tag-input" data-input placeholder="+ tag" aria-label="Add a tag" autocomplete="off" autocapitalize="off" enterkeyhint="done" maxlength="40"><div class="tag-sugg" data-sugg hidden></div></span>`;
  const chips = host.querySelector('[data-chips]'), input = host.querySelector('[data-input]'), sugg = host.querySelector('[data-sugg]');
  let hot = -1, options = [];

  const refresh = (n = getNote(noteId)) => {
    if (!n) return;
    const own = new Set(tagLineTags(n.body));
    chips.innerHTML = extractTags(n.body).map((t) => own.has(t)
      ? `<span class="tag-chip">#${esc(t)}<button data-remove="${esc(t)}" aria-label="Remove tag ${esc(t)}" title="Remove">${icon('close', 11, 2.4)}</button></span>`
      : `<span class="tag-chip typed" title="Typed inside the note text">#${esc(t)}</span>`).join('');
  };
  const change = (body) => { updateNote(noteId, { body }); emit('notes', { type: 'bodyfix', id: noteId }); refresh(); };
  const add = (raw) => { const t = cleanTag(raw); if (!t) return false; const n = getNote(noteId); if (n) change(addTagToBody(n.body, t)); input.value = ''; draw(); return true; };

  function draw() {
    const q = cleanTag(input.value) || input.value.trim().replace(/^#/, '').toLowerCase();
    const mine = new Set(extractTags((getNote(noteId) || { body: '' }).body));
    const pool = tagCounts(listNotes()).filter(([t]) => !mine.has(t));
    const hits = pool.filter(([t]) => !q || t.includes(q)).sort((a, b) => (b[0].startsWith(q) - a[0].startsWith(q)) || b[1] - a[1]).slice(0, 6);
    options = hits.map(([t, c]) => ({ tag: t, label: `#${t}`, count: c }));
    if (cleanTag(input.value) && !pool.some(([t]) => t === cleanTag(input.value)) && !mine.has(cleanTag(input.value))) options.push({ tag: cleanTag(input.value), label: `Add #${cleanTag(input.value)}`, count: null });
    hot = options.length ? 0 : -1;
    sugg.hidden = !options.length || document.activeElement !== input;
    sugg.innerHTML = options.map((o, i) => `<button class="${i === hot ? 'on' : ''}" data-tag="${esc(o.tag)}">${esc(o.label)}${o.count ? `<span class="muted">${o.count}</span>` : ''}</button>`).join('');
  }
  input.addEventListener('input', draw);
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(() => { sugg.hidden = true; }, 150));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (options.length) { hot = (hot + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length; sugg.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === hot)); } }
    else if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      if (!input.value.trim()) return e.key === 'Enter' ? input.blur() : undefined;
      const pick = e.key === 'Enter' && hot >= 0 && options[hot] ? options[hot].tag : input.value;
      add(pick);
    } else if (e.key === 'Escape') { input.value = ''; sugg.hidden = true; input.blur(); }
  });
  sugg.addEventListener('pointerdown', (e) => e.preventDefault());                 // keep the box focused while picking
  sugg.addEventListener('click', (e) => { const b = e.target.closest('[data-tag]'); if (b) add(b.dataset.tag); });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]'); if (!b) return;
    const n = getNote(noteId); if (!n) return;
    const r = removeTagFromBody(n.body, b.dataset.remove); if (r.removed) change(r.body);
  });
  refresh();
  return { refresh };
}
