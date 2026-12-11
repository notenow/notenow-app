// pack.js - decides where task bars go in one week row of the calendar (Gantt-style).
// Pure maths, no screen code. Items: {id, title, start, due} with dates like 2026-12-14.
import { addDays, daysBetween } from '../util/dates.js';

// Returns {segs, hidden, lanes}:
//   segs: bars to draw {item, col0, col1, lane, clipL, clipR}  (col 0 = Monday ... 6 = Sunday)
//   hidden: how many bars are hidden on each of the 7 days (for "+N more")
//   lanes: how many rows the bars need (at most `cap`)
export function packWeek(items, weekStart, cap = Infinity) {
  const weekEnd = addDays(weekStart, 6);
  const segs = items.filter((i) => i.due >= weekStart && i.start <= weekEnd).map((item) => ({
    item,
    col0: Math.max(0, daysBetween(weekStart, item.start)),
    col1: Math.min(6, daysBetween(weekStart, item.due)),
    clipL: item.start < weekStart,
    clipR: item.due > weekEnd,
  }));
  // longest bars first within the same start day, so they sit on the top rows
  segs.sort((a, b) => a.col0 - b.col0 || (b.col1 - b.col0) - (a.col1 - a.col0) || a.item.title.localeCompare(b.item.title));
  const laneEnds = [];
  for (const s of segs) {
    let l = laneEnds.findIndex((end) => end < s.col0);
    if (l < 0) { l = laneEnds.length; laneEnds.push(-1); }
    laneEnds[l] = s.col1; s.lane = l;
  }
  const hidden = [0, 0, 0, 0, 0, 0, 0];
  const shown = [];
  for (const s of segs) {
    if (s.lane < cap) shown.push(s);
    else for (let c = s.col0; c <= s.col1; c++) hidden[c]++;
  }
  return { segs: shown, hidden, lanes: Math.min(cap, laneEnds.length) };
}
