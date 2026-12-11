// events.js - a tiny "something changed" announcer so modules need not know each other.
const handlers = {};
export function on(name, fn) { (handlers[name] ||= []).push(fn); }
export function emit(name, data) { (handlers[name] || []).forEach((fn) => fn(data)); }
