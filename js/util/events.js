// events.js - a tiny "something changed" announcer so modules need not know each other.
const handlers = {};
export function on(name, fn) { (handlers[name] ||= []).push(fn); }
export function emit(name, data) { (handlers[name] || []).forEach((fn) => fn(data)); }

// While a sync runs it announces every note it saves. Redrawing the screens for each one made a
// big sync freeze the tablet, so screens listening with onBusy skip those until the sync ends
// (which announces one 'syncdone').
export const syncing = { on: false };
export function onBusy(names, fn) { names.forEach((n) => on(n, (p) => { if (syncing.on && p && p.type === 'synced') return; fn(p); })); }
