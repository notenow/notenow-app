// fake-google.js - a pretend Google (sign-in, Drive, Calendar) for tests. It lives inside the test browser,
// so the real sync code can be checked without a Google account. NOT used by the app itself.
exports.install = async function install(context) {
  const drive = { files: new Map(), folderId: null, tick: 0, calls: [] };   // id -> {id,name,mime,content,appProperties,modifiedTime,trashed,parents}
  const cal = { events: new Map(), calls: [] };
  const flags = { reject401: 0 };            // set to N to make the next N Google calls say "401: token no good"
  let n = 0;
  const now = () => new Date(Date.UTC(2026, 11, 11, 12, 0, ++drive.tick)).toISOString();
  const json = (route, obj, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });

  // pretend sign-in script
  await context.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body:
    `window.__gsiPrompts=[];var act=!!(navigator.userActivation&&navigator.userActivation.isActive);document.addEventListener('click',function(){act=true},true);
window.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:(o)=>{window.__gsiPrompts.push(o.prompt);var had=act;act=false;
/* like a real browser: a pop-up needs a fresh tap, and a quiet try uses the tap up. window.__quietFails makes quiet tries fail. */
if(o.prompt==='none'&&window.__quietFails){setTimeout(()=>c.error_callback({type:'popup_closed'}),5);return;}
if(o.prompt!=='none'&&!had){setTimeout(()=>c.error_callback({type:'popup_failed_to_open'}),5);return;}
setTimeout(()=>c.callback({access_token:'fake-token',expires_in:3600}),5);}}),revoke:(t,cb)=>cb&&cb()}}};` }));

  await context.route('https://www.googleapis.com/**', async (route) => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname, m = req.method();
    if (!(req.headers().authorization || '').startsWith('Bearer ')) return json(route, { error: 'no token' }, 401);
    if (flags.reject401 > 0) { flags.reject401--; return json(route, { error: 'token expired' }, 401); }
    // ---- Drive ----
    if (p === '/drive/v3/about') return json(route, { user: { emailAddress: 'tester@example.com' } });
    if (p === '/drive/v3/files' && m === 'GET') {
      const q = url.searchParams.get('q') || '';
      drive.calls.push('list');
      if (q.includes("mimeType='application/vnd.google-apps.folder'")) return json(route, { files: drive.folderId ? [{ id: drive.folderId, name: 'NoteNow' }] : [] });
      const files = [...drive.files.values()].filter((f) => !f.trashed).map(({ id, name, mime, modifiedTime, appProperties }) => ({ id, name, mimeType: mime, modifiedTime, appProperties }));
      return json(route, { files });
    }
    if (p === '/drive/v3/files' && m === 'POST') { drive.folderId = 'folder1'; return json(route, { id: 'folder1' }); }
    let mm = /^\/drive\/v3\/files\/([^/]+)$/.exec(p);
    if (mm && m === 'GET') { const f = drive.files.get(mm[1]); return f ? route.fulfill({ status: 200, contentType: /^image\//.test(f.mime) ? f.mime : 'text/plain; charset=utf-8', body: f.content }) : json(route, {}, 404); }
    if (mm && m === 'PATCH') { const f = drive.files.get(mm[1]); const b = JSON.parse(req.postData()); if (f && b.trashed) { f.trashed = true; drive.calls.push('trash'); } return json(route, { id: mm[1] }); }
    if (p.startsWith('/upload/drive/v3/files')) {
      const id = (/files\/([^/]+)$/.exec(p) || [])[1];
      const ct = req.headers()['content-type'], boundary = /boundary=(.+)$/.exec(ct)[1];
      const raw = req.postDataBuffer().toString('latin1');                  // latin1 keeps every byte (pictures)
      const parts = raw.split(`--${boundary}`).filter((x) => x.trim() && x.trim() !== '--');
      const body = (s) => s.replace(/^\r\n/, '').split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '');
      const meta = JSON.parse(Buffer.from(body(parts[0]), 'latin1').toString('utf8'));
      const mime = /Content-Type: ([^;\r\n]+)/.exec(parts[1])[1];
      const isBin = /^image\//.test(mime);
      const content = isBin ? Buffer.from(body(parts[1]), 'latin1') : Buffer.from(body(parts[1]), 'latin1').toString('utf8');
      if (id) { const f = drive.files.get(id); Object.assign(f, { name: meta.name || f.name, content, modifiedTime: now() }); if (meta.appProperties) f.appProperties = meta.appProperties; drive.calls.push('update'); return json(route, { id, name: f.name, modifiedTime: f.modifiedTime }); }
      const nid = `file${++n}`;
      drive.files.set(nid, { id: nid, name: meta.name, mime, content, appProperties: meta.appProperties, modifiedTime: now(), parents: meta.parents });
      drive.calls.push('create');
      return json(route, { id: nid, name: meta.name, modifiedTime: drive.files.get(nid).modifiedTime });
    }
    // ---- Calendar ----
    mm = /^\/calendar\/v3\/calendars\/primary\/events(?:\/([^/]+))?$/.exec(p);
    if (mm) {
      const id = mm[1];
      if (m === 'GET') return json(route, { items: [{ id: 'g1', summary: 'Dentist', start: { date: '2026-12-11' }, end: { date: '2026-12-12' } }, ...[...cal.events.values()].map((e) => ({ id: e.id, summary: e.summary, start: e.start, end: e.end, extendedProperties: e.extendedProperties }))] });
      if (m === 'POST') { const e = { ...JSON.parse(req.postData()), id: `ev${++n}` }; cal.events.set(e.id, e); cal.calls.push('create'); return json(route, { id: e.id }); }
      if (m === 'PATCH') { const e = cal.events.get(id); if (!e) return json(route, {}, 404); Object.assign(e, JSON.parse(req.postData())); cal.calls.push('patch'); return json(route, { id }); }
      if (m === 'DELETE') { cal.events.delete(id); cal.calls.push('delete'); return route.fulfill({ status: 204 }); }
    }
    return json(route, { error: 'unhandled ' + m + ' ' + p }, 400);
  });
  return { drive, cal, flags };
};
