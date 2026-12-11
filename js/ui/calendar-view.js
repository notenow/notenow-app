// calendar-view.js - the Month and Week calendar. Tasks with a start and due date are drawn as
// Gantt-style bars; busy days show "+N more"; Google Calendar events are outlined, not filled.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { esc } from '../util/dom.js';
import { getSetting, setSetting } from '../data/settings.js';
import { today, addDays, startOfWeek, parseYmd, ymd, monthName, dayOfMonth, dayMonth, daysBetween } from '../util/dates.js';
import { taskItems, colorOf } from '../calendar/items.js';
import { packWeek } from '../calendar/pack.js';
import { googleEvents, loadEventsFor } from '../google/calendar-events.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';

const CAP = { compact: 3, comfortable: 5, fit: Infinity };
let el, bound = false;

export function mountCalendarView(root) {
  el = root;
  if (!state.calDate) state.calDate = today();
  if (!state.selectedDay) state.selectedDay = today();
  if (!bound) {
    bound = true;
    ['notes', 'gcal', 'settings'].forEach((n) => on(n, () => { if (state.view === 'calendar') render(); }));
    on('state', (p) => { if (state.view === 'calendar' && p && ('calDate' in p || 'selectedDay' in p)) render(); });
  }
  el.onclick = onClick;
  render();
}

const mode = () => getSetting('calendarMode');
function range() {
  const a = parseYmd(state.calDate);
  if (mode() === 'week') { const s = startOfWeek(state.calDate); return { first: s, weeks: 1, title: `${dayMonth(s)} – ${dayMonth(addDays(s, 6))} ${parseYmd(addDays(s, 6)).getFullYear()}` }; }
  const first = startOfWeek(ymd(new Date(a.getFullYear(), a.getMonth(), 1)));
  const last = ymd(new Date(a.getFullYear(), a.getMonth() + 1, 0));
  return { first, weeks: Math.ceil((daysBetween(first, last) + 1) / 7), title: `${monthName(a.getMonth())} ${a.getFullYear()}` };
}

function render() {
  const { first, weeks, title } = range();
  const colorBy = getSetting('colorBy'), density = getSetting('density');
  loadEventsFor(first, addDays(first, weeks * 7 - 1));
  const items = [...taskItems(), ...googleEvents()].map((i) => ({ ...i, id: i.key }));
  const month = parseYmd(state.calDate).getMonth();
  const t = today();
  const cap = mode() === 'week' ? Infinity : CAP[density];
  let rows = '';
  for (let w = 0; w < weeks; w++) {
    const ws = addDays(first, w * 7);
    const pk = packWeek(items, ws, cap);
    const moreLane = pk.hidden.some((h) => h) ? 1 : 0;
    const h = Math.max(mode() === 'week' ? 360 : 100, 40 + (pk.lanes + moreLane) * 28 + 8);
    let days = '', bars = '';
    for (let c = 0; c < 7; c++) {
      const d = addDays(ws, c), isToday = d === t, sel = d === state.selectedDay;
      const dim = mode() === 'month' && parseYmd(d).getMonth() !== month;
      days += `<button class="day${sel ? ' sel' : ''}${dim ? ' dim' : ''}" data-day="${d}" aria-label="${d}"><span class="${isToday ? 'today-dot' : 'dnum'}">${dayOfMonth(d)}</span></button>`;
    }
    for (const s of pk.segs) {
      const it = s.item, ev = it.kind === 'event', col = colorOf(it, colorBy);
      bars += `<button class="bar ${ev ? 'ev' : `c-${col}`}${it.done ? ' done' : ''}${s.col0 === s.col1 && !ev ? ' one' : ''}${s.clipL ? ' cl' : ''}${s.clipR ? ' cr' : ''}" data-week="${ws}" data-key="${esc(it.key)}"
        style="grid-column:${s.col0 + 1} / span ${s.col1 - s.col0 + 1};grid-row:${s.lane + 1}" title="${esc(it.title)}">${esc(it.title)}</button>`;
    }
    pk.hidden.forEach((n, c) => { if (n) bars += `<button class="more" data-day="${addDays(ws, c)}" style="grid-column:${c + 1};grid-row:${pk.lanes + 1}">+${n} more</button>`; });
    rows += `<div class="wk" style="min-height:${h}px"><div class="wk-days">${days}</div><div class="wk-bars" style="grid-auto-rows:24px">${bars}</div></div>`;
  }
  el.innerHTML = `
    <div class="cal-head">
      <button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button>
      <h1>${esc(title)}</h1>
      <button class="icon-btn bordered" data-act="prev" aria-label="Previous">${icon('left')}</button>
      <button class="icon-btn bordered" data-act="next" aria-label="Next">${icon('right')}</button>
      <button class="btn" data-act="today">Today</button>
      <span style="flex:1"></span>
      <div class="seg" role="group" aria-label="Density">${[['compact', 'Compact'], ['comfortable', 'Comfortable'], ['fit', 'Fit all']].map(([k, l]) => `<button data-density="${k}" class="${density === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="View">${[['month', 'Month'], ['week', 'Week']].map(([k, l]) => `<button data-mode="${k}" class="${mode() === k ? 'on' : ''}">${l}</button>`).join('')}<button data-act="timeline">Timeline</button></div>
      <button class="icon-btn only-small" data-act="drawer-right" aria-label="Selected day">${icon('panelR')}</button>
    </div>
    <div class="cal-legend"><span><i class="lg bar-sample"></i>Task bar</span><span><i class="lg one-sample"></i>One-day task</span><span><i class="lg ev-sample"></i>Google Calendar event</span>
      <span class="legend-right">Colour by <button class="btn small" data-act="colorby">${colorBy === 'folder' ? 'Folder' : 'Status'}</button></span></div>
    <div class="cal-grid"><div class="cal-dow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div>${d}</div>`).join('')}</div>${rows}</div>`;
}

function shift(dir) {
  const a = parseYmd(state.calDate);
  const next = mode() === 'week' ? addDays(state.calDate, 7 * dir) : ymd(new Date(a.getFullYear(), a.getMonth() + dir, 1));
  setState({ calDate: next });
}
function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.act === 'drawer-left') return openDrawer('left');
  if (b.dataset.act === 'drawer-right') return openDrawer('right');
  if (b.dataset.act === 'prev') return shift(-1);
  if (b.dataset.act === 'next') return shift(1);
  if (b.dataset.act === 'today') return setState({ calDate: today(), selectedDay: today() });
  if (b.dataset.act === 'timeline') return setState({ view: 'timeline' });
  if (b.dataset.act === 'colorby') return setSetting('colorBy', getSetting('colorBy') === 'folder' ? 'status' : 'folder');
  if (b.dataset.density) return setSetting('density', b.dataset.density);
  if (b.dataset.mode) { setSetting('calendarMode', b.dataset.mode); if (b.dataset.mode === 'month') setState({ calDate: state.selectedDay || state.calDate }); return; }
  if (b.dataset.day) { setState({ selectedDay: b.dataset.day }); if (document.body.classList.contains('is-small')) openDrawer('right'); return; }
  if (b.dataset.week) {          // a bar: select the day under the tap
    const r = b.closest('.wk-bars').getBoundingClientRect();
    const col = Math.max(0, Math.min(6, Math.floor(((e.clientX - r.left) / r.width) * 7)));
    setState({ selectedDay: addDays(b.dataset.week, col) });
    if (document.body.classList.contains('is-small')) openDrawer('right');
  }
}
