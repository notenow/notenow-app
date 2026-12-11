// timeline-view.js - Timeline: one row per task, a bar from start to due along a scrolling day ruler.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { esc } from '../util/dom.js';
import { getSetting, setSetting } from '../data/settings.js';
import { today, addDays, daysBetween, startOfWeek, parseYmd, dayOfMonth, monthName, weekdayShort, rangeLabel } from '../util/dates.js';
import { taskItems, colorOf } from '../calendar/items.js';
import { googleEvents, loadEventsFor } from '../google/calendar-events.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';

let el, bound = false, dayW = 32, scrolled = false;

export function mountTimelineView(root) {
  el = root; scrolled = false;
  if (!state.selectedDay) state.selectedDay = today();
  if (!bound) {
    bound = true;
    ['notes', 'gcal', 'settings'].forEach((n) => on(n, () => { if (state.view === 'timeline') render(); }));
    on('state', (p) => { if (state.view === 'timeline' && p && 'selectedDay' in p) render(); });
  }
  el.onclick = onClick;
  render();
}

function render() {
  const keep = el.querySelector('.tl-scroll');
  const left = keep ? keep.scrollLeft : 0, top = keep ? keep.scrollTop : 0;
  const t = today();
  const colorBy = getSetting('colorBy');
  const items = [...taskItems(), ...googleEvents()].sort((a, b) => a.start.localeCompare(b.start) || a.due.localeCompare(b.due));
  let first = addDays(t, -14), last = addDays(t, 60);
  for (const i of items) { if (i.start < first) first = i.start; if (i.due > last) last = i.due; }
  const origin = startOfWeek(first), end = addDays(last, 14);
  const n = daysBetween(origin, end) + 1;
  loadEventsFor(origin, end);
  const W = n * dayW;
  let months = '', days = '', shade = '';
  const monthStarts = [], monthNames = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(origin, i), dt = parseYmd(d);
    if (i === 0 || dt.getDate() === 1) { monthStarts.push(i); monthNames.push(`${monthName(dt.getMonth())} ${dt.getFullYear()}`); }
    if (dayW >= 24) days += `<span class="tl-day${d === t ? ' now' : ''}" style="left:${i * dayW}px;width:${dayW}px"><small>${weekdayShort(d)[0]}</small>${dayOfMonth(d)}</span>`;
    else if (dt.getDay() === 1) days += `<span class="tl-day" style="left:${i * dayW}px;width:${dayW * 7}px;text-align:left">${dayOfMonth(d)}</span>`;
    if (dt.getDay() === 0 || dt.getDay() === 6) shade += `<i class="tl-we" style="left:${i * dayW}px;width:${dayW}px"></i>`;
  }
  // one block per month; the label stays in view while you scroll
  monthStarts.forEach((st, k) => { const w = ((monthStarts[k + 1] ?? n) - st) * dayW; months += `<span class="tl-mseg" style="width:${w}px"><b>${monthNames[k]}</b></span>`; });
  const todayX = daysBetween(origin, t) * dayW + dayW / 2;
  const rows = items.map((it) => {
    const ev = it.kind === 'event', col = colorOf(it, colorBy);
    const x = daysBetween(origin, it.start) * dayW, w = (daysBetween(it.start, it.due) + 1) * dayW;
    return `<div class="tl-row${state.selectedDay >= it.start && state.selectedDay <= it.due ? ' sel' : ''}">
      <div class="tl-name">${ev ? '<span class="tl-evmark"></span>' : ''}<button data-open="${it.noteId || ''}" ${ev ? 'disabled' : ''} class="${it.done ? 'done' : ''}">${esc(it.title)}</button></div>
      <div class="tl-track" style="width:${W}px">${shade}<button class="bar ${ev ? 'ev' : `c-${col}`}${it.done ? ' done' : ''}" data-day="${it.start}" style="left:${x}px;width:${w - 2}px" title="${esc(it.title)} · ${esc(rangeLabel(it.start, it.due))}">${w > 70 ? esc(rangeLabel(it.start, it.due)) : ''}</button></div></div>`;
  }).join('');
  el.innerHTML = `
    <div class="cal-head">
      <button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button>
      <h1>Timeline</h1><button class="btn" data-act="today">Today</button><span style="flex:1"></span>
      <div class="seg" role="group" aria-label="Zoom"><button data-zoom="32" class="${dayW === 32 ? 'on' : ''}">Days</button><button data-zoom="10" class="${dayW === 10 ? 'on' : ''}">Weeks</button></div>
      <div class="seg" role="group" aria-label="View"><button data-goto="month">Month</button><button data-goto="week">Week</button><button class="on">Timeline</button></div>
      <button class="icon-btn only-small" data-act="drawer-right" aria-label="Details">${icon('panelR')}</button></div>
    <div class="cal-legend"><span><i class="lg bar-sample"></i>Task bar</span><span><i class="lg ev-sample"></i>Google Calendar event</span><span class="legend-right">Colour by <button class="btn small" data-act="colorby">${colorBy === 'folder' ? 'Folder' : 'Status'}</button></span></div>
    <div class="tl-scroll"><div class="tl-inner">
      <div class="tl-head"><div class="tl-name tl-corner">${items.length} item${items.length === 1 ? '' : 's'}</div><div class="tl-ruler" style="width:${W}px"><div class="tl-months">${months}</div><div class="tl-days">${days}</div></div></div>
      ${rows || '<div class="muted tl-empty">No dated tasks yet. Add a date to a task and it appears here.</div>'}
      <div class="tl-todayline" style="left:${220 + todayX}px"></div></div></div>`;
  const sc = el.querySelector('.tl-scroll');
  if (!scrolled) { sc.scrollLeft = Math.max(0, daysBetween(origin, t) * dayW - 120); scrolled = true; } else { sc.scrollLeft = left; sc.scrollTop = top; }
  el._origin = origin;
}

function onClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'drawer-left') return openDrawer('left');
  if (b.dataset.act === 'drawer-right') return openDrawer('right');
  if (b.dataset.act === 'today') { scrolled = false; return setState({ selectedDay: today() }); }
  if (b.dataset.act === 'colorby') return setSetting('colorBy', getSetting('colorBy') === 'folder' ? 'status' : 'folder');
  if (b.dataset.zoom) { dayW = +b.dataset.zoom; scrolled = false; return render(); }
  if (b.dataset.goto) { setSetting('calendarMode', b.dataset.goto); return setState({ view: 'calendar', calDate: state.selectedDay || today() }); }
  if (b.dataset.open) return setState({ view: 'notes', selectedId: b.dataset.open, preview: false });
  if (b.dataset.day) { setState({ selectedDay: b.dataset.day }); if (document.body.classList.contains('is-small')) openDrawer('right'); }
}
