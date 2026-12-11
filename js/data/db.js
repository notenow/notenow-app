// db.js - the browser's own storage (IndexedDB). Only this file talks to IndexedDB.
// Two shelves: "notes" (one record per note) and "meta" (small settings-like values).
const NAME = 'notenow', VERSION = 1;
let dbPromise;

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('notes', { keyPath: 'id' });
        db.createObjectStore('meta');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}
async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const result = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(result.result !== undefined ? result.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}
export const allNotes = () => run('notes', 'readonly', (s) => s.getAll());
export const putNote = (n) => run('notes', 'readwrite', (s) => s.put(n));
export const deleteNote = (id) => run('notes', 'readwrite', (s) => s.delete(id));
export const clearNotes = () => run('notes', 'readwrite', (s) => s.clear());
export const metaGet = (k) => run('meta', 'readonly', (s) => s.get(k));
export const metaSet = (k, v) => run('meta', 'readwrite', (s) => s.put(v, k));

// Ask the browser not to throw our data away when space is low.
export async function askPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* not supported */ }
  return false;
}
export async function isPersistent() {
  try { return !!(navigator.storage && (await navigator.storage.persisted())); } catch (e) { return false; }
}
