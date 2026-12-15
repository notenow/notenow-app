// auth.js - Google sign-in in the browser (no server). Gives out a short-lived "access token".
// Only this file talks to Google's sign-in script. Needs testing by Eric with real Google.
import { GOOGLE } from '../config.js';

let accessToken = '', expiresAt = 0, gsiPromise = null;

function loadGsi() {
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) return resolve();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.onload = () => resolve();
      s.onerror = () => { gsiPromise = null; reject(new Error('Could not reach Google. Are you offline?')); };
      document.head.appendChild(s);
    });
  }
  return gsiPromise;
}

export function hasValidToken() { return !!accessToken && Date.now() < expiresAt - 60000; }

// interactive=true shows Google's pop-up (must come from a tap/click). false tries quietly.
export async function requestToken(interactive) {
  await loadGsi();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE.clientId,
      scope: GOOGLE.scopes,
      callback: (r) => {
        if (r.error) return reject(new Error(r.error));
        accessToken = r.access_token;
        expiresAt = Date.now() + (Number(r.expires_in) || 3600) * 1000;
        resolve(accessToken);
      },
      error_callback: (e) => reject(new Error((e && e.type) || 'sign-in cancelled')),
    });
    client.requestAccessToken({ prompt: interactive ? '' : 'none' });
  });
}

// The first sign-in: Google's pop-up opens straight away (it must come from a tap or click).
export const signInInteractive = () => requestToken(true);

// Returns a usable token. interactive=false: only quietly, else throws {code:'needs-signin'}.
// interactive=true: goes straight to Google's pop-up. (A quiet try first would use up the tap, and the browser
// would then refuse to open the pop-up: "popup_failed_to_open".)
export async function getToken(interactive = false) {
  if (hasValidToken()) return accessToken;
  if (interactive) return requestToken(true);
  try { return await requestToken(false); }
  catch (e) {
    const err = new Error('Please sign in to Google again.'); err.code = 'needs-signin'; throw err;
  }
}

// fetch() with the Google token added. If Google says the token is no good (401: it ran out or was cancelled),
// throw it away, get a new one quietly and try once more, instead of failing until you sign out and in.
export async function authedFetch(url, opts = {}, interactive = false) {
  const go = async () => fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${await getToken(interactive)}` } });
  let res = await go();
  if (res.status === 401) { accessToken = ''; expiresAt = 0; res = await go(); }
  return res;
}

export function revoke() {
  const t = accessToken;
  accessToken = ''; expiresAt = 0;
  if (t && window.google && window.google.accounts) window.google.accounts.oauth2.revoke(t, () => {});
}
