// pages-sync.js - keeps your "Pages" list (names and addresses) the same on all your devices, using one small
// file in the NoteNow Drive folder. The newest change wins. Needs testing by Eric with real Google.
import { downloadText, saveFile } from './drive.js';
import { getSetting, setSetting } from '../data/settings.js';
import { embedUrl } from '../text/embed.js';

export const PAGES_FILE = '_pages.json';

// Only accept sensible pages from the file (a name and an https address).
function clean(list) {
  return (Array.isArray(list) ? list : []).slice(0, 50).map((p) => ({
    id: String(p && p.id || '').slice(0, 40), name: String(p && p.name || '').slice(0, 80), url: embedUrl(p && p.url),
  })).filter((p) => p.id && p.url);
}

// files = the Drive folder listing. Returns 'pulled' | 'pushed' | 'same'.
export async function syncPages(folderId, files) {
  const f = files.find((x) => x.name === PAGES_FILE);
  const mine = { updated: Number(getSetting('dashUpdated')) || 0, pages: getSetting('dashTabs') || [] };
  let theirs = null;
  if (f) { try { theirs = JSON.parse(await downloadText(f.id)); } catch (e) { theirs = null; } }
  const theirTime = theirs ? Number(theirs.updated) || 0 : -1;
  if (theirs && theirTime > mine.updated) {
    const pages = clean(theirs.pages);
    setSetting('dashTabs', pages);
    setSetting('dashUpdated', theirTime);
    if (!pages.some((p) => p.id === getSetting('dashActive'))) setSetting('dashActive', pages[0] ? pages[0].id : '');
    return 'pulled';
  }
  if (!theirs && !mine.updated) return 'same';                      // nothing here and nothing there yet
  if (mine.updated > theirTime) {
    await saveFile({ id: f && f.id, folderId, name: PAGES_FILE, mime: 'application/json', content: JSON.stringify({ version: 1, updated: mine.updated, pages: mine.pages }, null, 1) });
    return 'pushed';
  }
  return 'same';
}
