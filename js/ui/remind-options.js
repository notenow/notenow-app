// remind-options.js - the "Remind me" choices in the task boxes. Reminders are sent by Google Calendar (the task must be on the calendar).
import { esc } from '../util/dom.js';

// With a time you can be reminded at the time or before it. Without a time the task is an all-day event, so it is "the day before".
export function remindChoices(hasTime) {
  return hasTime
    ? [['', 'No reminder'], ['0', 'At the time'], ['10', '10 minutes before'], ['30', '30 minutes before'], ['60', '1 hour before'], ['1440', '1 day before']]
    : [['', 'No reminder'], ['900', 'The day before, at 9:00'], ['2340', '2 days before, at 9:00']];
}
// <option> list; keeps an older value that is not in the list so it is not lost
export function remindOptions(hasTime, current = '') {
  const list = remindChoices(hasTime);
  if (current !== '' && !list.some(([v]) => v === String(current))) list.push([String(current), `${current} minutes before`]);
  return list.map(([v, l]) => `<option value="${v}"${String(current) === v ? ' selected' : ''}>${esc(l)}</option>`).join('');
}
