// templates.js - note starters ("Meeting notes", ...). Kept in settings on this device. {{date}} and {{time}} are filled in when used.
import { getSetting, setSetting } from './settings.js';
import { today, longDate } from '../util/dates.js';

const DEFAULTS = [
  { id: 'meeting', name: 'Meeting notes', body: '#meeting\n\n**Date:** {{date}}\n**With:** \n\n## Agenda\n- \n\n## Notes\n\n## To do\n- [ ] \n' },
  { id: 'weekly', name: 'Weekly review', body: '## Week of {{date}}\n\n## What went well\n- \n\n## What did not\n- \n\n## Next week\n- [ ] \n- [ ] \n' },
  { id: 'project', name: 'Project plan', body: '#project\n\n## Goal\n\n## Steps\n- [ ] \n- [ ] \n\n## Notes\n' },
  { id: 'checklist', name: 'Checklist', body: '## {{date}}\n- [ ] \n- [ ] \n- [ ] \n' },
];
export const getTemplates = () => getSetting('templates') || DEFAULTS;
export function saveTemplates(list) { setSetting('templates', list); }
export function resetTemplates() { setSetting('templates', null); }

export function fillTemplate(body, now = new Date()) {
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return body.replace(/\{\{date\}\}/g, longDate(today())).replace(/\{\{time\}\}/g, time);
}
