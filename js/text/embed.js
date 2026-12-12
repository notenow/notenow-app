// embed.js - finds the web address in what a person pastes for their dashboard.
// They may paste the whole embed code (<iframe src="...">) or just the link. We only ever keep the
// address, never the pasted code itself, and only https addresses are accepted.
export function embedUrl(input) {
  let s = String(input || '').trim();
  if (!s) return '';
  const m = /<iframe[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(s);
  if (m) s = (m[1] || m[2] || '').trim();
  else if (/[<>\s]/.test(s)) return '';            // other code or several words: not a link
  s = s.replace(/&amp;/g, '&');
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : '';
  } catch (e) { return ''; }
}
