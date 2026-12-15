// task-editor.js - the box for a task's dates and the "Add to calendar" checkbox.
// It rewrites the task's line inside the note text (see text/tasks.js for the format).
import { openDialog } from './dialog.js';
import { esc } from '../util/dom.js';
import { getNote, updateNote } from '../data/notes.js';
import { parseTaskLine, formatTaskLine, REPEATS, cleanGroup } from '../text/tasks.js';
import { isYmd } from '../util/dates.js';
import { getSetting } from '../data/settings.js';
import { emit } from '../util/events.js';
import { remindOptions } from './remind-options.js';
import { taskGroupNames } from '../calendar/items.js';

// ref = {noteId, line}
export function openTaskEditor(ref) {
  const n = getNote(ref.noteId);
  const t = n && parseTaskLine(n.body.split('\n')[ref.line] || '');
  if (!t) return;
  const signed = getSetting('googleWasSignedIn');
  const d = openDialog({ title: 'Task', html: `
    <label class="field"><span>Task</span><input type="text" data-f="text" value="${esc(t.text)}"></label>
    <div class="row2"><label class="field"><span>Start date</span><input type="date" data-f="start" value="${esc(t.start)}"></label>
    <label class="field"><span>Due date</span><input type="date" data-f="due" value="${esc(t.due && t.due !== t.start ? t.due : '')}"></label></div>
    <div class="row2"><label class="field"><span>Time (optional)</span><input type="time" data-f="time" value="${esc(t.time)}"></label>
    <label class="field"><span>Remind me</span><select data-f="remind">${remindOptions(!!t.time, t.remind)}</select></label></div>
    <label class="field"><span>Campaign or event (optional)</span><input type="text" data-f="group" list="tg-names" maxlength="40" placeholder="For example: Shopee Dec" value="${esc(t.group)}" autocomplete="off"></label>
    <datalist id="tg-names">${taskGroupNames().map((g) => `<option value="${esc(g)}">`).join('')}</datalist>
    <label class="field"><span>Repeat</span><select data-f="repeat"><option value="">Does not repeat</option>${REPEATS.map((r) => `<option value="${r}"${t.repeat === r ? ' selected' : ''}>${r[0].toUpperCase() + r.slice(1)}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" data-f="cal"${t.cal ? ' checked' : ''}> Add to calendar</label>
    <p class="muted small" data-hint></p>
    <div class="dlg-actions"><button class="btn" data-a="clear">Remove dates</button><span style="flex:1"></span><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="save">Save</button></div>` });
  const f = (k) => d.el.querySelector(`[data-f=${k}]`);
  const hint = d.el.querySelector('[data-hint]');
  const refresh = () => {
    const hasDate = isYmd(f('start').value);
    f('cal').disabled = !hasDate;
    f('time').disabled = !hasDate; f('remind').disabled = !hasDate;
    if (!hasDate) { f('time').value = ''; f('remind').value = ''; }
    if (!hasDate) f('cal').checked = false;
    hint.textContent = !hasDate ? 'Pick a start date to add this task to your calendar.'
      : f('cal').checked ? (signed ? 'A Google Calendar event with a link back to this note will be made.' : 'It will be added to Google Calendar after you sign in (Settings).') : 'Leave the due date empty for a one-day task.';
  };
  let lastHasTime = !!t.time;
  d.el.addEventListener('input', (e) => {
    const hasTime = !!f('time').value && isYmd(f('start').value);
    if (hasTime !== lastHasTime) { lastHasTime = hasTime; f('remind').innerHTML = remindOptions(hasTime, ''); }
    if (e.target === f('remind') && f('remind').value !== '' && !f('cal').disabled) f('cal').checked = true;   // reminders come from Google Calendar
    refresh();
  });
  refresh();
  const write = (next) => {
    const cur = getNote(ref.noteId); if (!cur) return;
    const lines = cur.body.split('\n');
    if (!parseTaskLine(lines[ref.line] || '')) return;
    lines[ref.line] = formatTaskLine(next);
    updateNote(ref.noteId, { body: lines.join('\n') });
    emit('notes', { type: 'bodyfix', id: ref.noteId });
    import('../google/connect.js').then((m) => m.syncSoon());
  };
  d.el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'cancel') d.close();
    else if (a === 'clear') { write({ ...t, start: '', due: '', time: '', remind: '', repeat: '', cal: false, eventId: '' }); d.close(); }
    else if (a === 'save') {
      let start = f('start').value, due = f('due').value;
      if (!isYmd(start)) { start = ''; due = ''; }
      if (start && (!isYmd(due) || due < start)) due = start;
      const cal = !!start && (f('cal').checked || f('remind').value !== '');
      write({ ...t, text: f('text').value.trim() || t.text, start, due, time: start ? f('time').value : '', remind: start ? f('remind').value : '', repeat: f('repeat').value, group: cleanGroup(f('group').value), cal, eventId: cal ? t.eventId : '' });
      d.close();
    }
  });
}
