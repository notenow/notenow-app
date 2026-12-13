// settings.js - small user choices kept in localStorage (panel state, theme, and so on).
import { emit } from '../util/events.js';
const KEY = 'notenow.settings';
const defaults = {
  leftCollapsed: false, rightCollapsed: false, theme: 'dark',
  density: 'compact', colorBy: 'folder', googleWasSignedIn: false, googleEmail: '',
  extraFolders: [], samplesLoaded: false, calendarMode: 'month', panelWidths: {}, uiZoom: 100, dashboardUrl: '', dashTabs: [], dashActive: '', dashUpdated: 0, listCollapsed: false, editorLive: false, lastBackup: 0, firstSeen: 0, backupSnooze: 0,
};
let cache;
function load() {
  if (!cache) {
    try { cache = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch (e) { cache = { ...defaults }; }
  }
  return cache;
}
export function getSetting(k) { return load()[k]; }
export function setSetting(k, v) {
  load()[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* storage full */ }
  emit('settings', { key: k, value: v });
}
