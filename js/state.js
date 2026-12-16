// state.js - what the screen is showing right now (not the notes themselves).
import { emit } from './util/events.js';
export const state = {
  view: 'notes',            // 'notes' | 'tasks' | 'calendar' | 'timeline' | 'dashboard'
  filter: { kind: 'all' },  // {kind:'all'} | {kind:'folder', value} | {kind:'tag', value} | {kind:'category', value ('' = none)} | {kind:'daily'}
  search: '',
  selectedId: null,
  preview: false,           // editor shows rendered preview instead of the text
  selectedDay: null,        // calendar: the day shown in the right panel
  calDate: null,            // calendar: any day inside the month/week on screen
  sync: { status: 'local', text: 'Local only', at: 0 },
  pane: 'list',             // phone only: which screen is shown, 'list' or 'editor'
  drawer: null,             // phone/tablet: 'left' | 'right' | null
};
export function setState(patch) {
  Object.assign(state, patch);
  emit('state', patch);
}
