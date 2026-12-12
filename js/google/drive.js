// drive.js - talks to Google Drive. Only files this app created are visible (drive.file permission).
// Needs testing by Eric with real Google.
import { getToken } from './auth.js';
import { GOOGLE } from '../config.js';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';

async function call(url, opts = {}, interactive = false) {
  const token = await getToken(interactive);
  const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${token}` } });
  if (!res.ok) { const err = new Error(`Google Drive said ${res.status}`); err.status = res.status; err.body = await res.text().catch(() => ''); throw err; }
  return res;
}
const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

export async function ensureFolder() {
  const res = await call(`${API}/files?q=${encodeURIComponent(`name='${q(GOOGLE.driveFolderName)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id,name)&spaces=drive`);
  const found = (await res.json()).files;
  if (found && found.length) return found[0].id;
  const made = await call(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: GOOGLE.driveFolderName, mimeType: 'application/vnd.google-apps.folder' }) });
  return (await made.json()).id;
}

export async function listFiles(folderId) {
  const out = []; let pageToken = '';
  do {
    const url = `${API}/files?q=${encodeURIComponent(`'${folderId}' in parents and trashed=false`)}&pageSize=1000&fields=nextPageToken,files(id,name,mimeType,modifiedTime,appProperties)${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const j = await (await call(url)).json();
    out.push(...(j.files || [])); pageToken = j.nextPageToken || '';
  } while (pageToken);
  return out;
}
export async function downloadText(id) { return (await call(`${API}/files/${id}?alt=media`)).text(); }

// Create (no id) or update (id) a file with text content in one request.
export async function saveFile({ id, folderId, name, content, mime = 'text/markdown', appProperties }) {
  const meta = { name, ...(id ? {} : { parents: [folderId] }), ...(appProperties ? { appProperties } : {}) };
  const boundary = 'nn' + Math.random().toString(36).slice(2);
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${mime}; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
  const url = `${UPLOAD}/files${id ? '/' + id : ''}?uploadType=multipart&fields=id,name,modifiedTime`;
  const res = await call(url, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body });
  return res.json();
}
// A picture (binary). blob is a Blob.
export async function saveBinary({ id, folderId, name, blob, mime, appProperties }) {
  const meta = { name, ...(id ? {} : { parents: [folderId] }), ...(appProperties ? { appProperties } : {}) };
  const boundary = 'nn' + Math.random().toString(36).slice(2);
  const body = new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`, blob, `\r\n--${boundary}--`]);
  const url = `${UPLOAD}/files${id ? '/' + id : ''}?uploadType=multipart&fields=id,name,modifiedTime`;
  return (await call(url, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body })).json();
}
export async function downloadBlob(id) { return (await call(`${API}/files/${id}?alt=media`)).blob(); }
export async function trashFile(id) {
  await call(`${API}/files/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
}
export async function whoAmI() {
  try { return (await (await call(`${API}/about?fields=user(emailAddress)`)).json()).user.emailAddress || ''; } catch (e) { return ''; }
}
