// dates.js - plain date helpers. Dates in notes are text like 2026-12-14 (local time).
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const p2 = (n) => String(n).padStart(2, '0');

export function ymd(d) { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
export function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function today() { return ymd(new Date()); }
export function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
export function daysBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }
// months can have different lengths: 31 Jan + 1 month = 28/29 Feb
export function addMonths(s, n) {
  const d = parseYmd(s), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return ymd(d);
}
export function isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); }
// Week starts on Monday (see DECISIONS.md).
export function startOfWeek(s) { const d = parseYmd(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return ymd(d); }
export function monthName(m) { return MONTH_LONG[m]; }
export function dayOfMonth(s) { return parseYmd(s).getDate(); }
export function shortDate(s) { const d = parseYmd(s); return `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; }
export function dayMonth(s) { const d = parseYmd(s); return `${d.getDate()} ${MON[d.getMonth()]}`; }
export function weekdayShort(s) { return DAY[parseYmd(s).getDay()]; }
export function longDate(s) { const d = parseYmd(s); return `${DAY[d.getDay()]} ${d.getDate()} ${MONTH_LONG[d.getMonth()]}`; }
// "14 to 18 Dec" or "Mon 14 Dec"
export function rangeLabel(start, due) {
  if (!start && !due) return '';
  if (!start || !due || start === due) return shortDate(start || due);
  const a = parseYmd(start), b = parseYmd(due);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} to ${b.getDate()} ${MON[b.getMonth()]}`;
  return `${dayMonth(start)} to ${dayMonth(due)}`;
}
// "12 Dec" for the note list, "09:40" style for today.
export function listDate(ms) {
  const d = new Date(ms);
  return `${d.getDate()} ${MON[d.getMonth()]}`;
}
export function editedLabel(ms) {
  const d = new Date(ms), now = new Date();
  const time = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  if (ymd(d) === ymd(now)) return `Edited today, ${time}`;
  return `Edited ${d.getDate()} ${MON[d.getMonth()]}, ${time}`;
}
export function agoLabel(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}
