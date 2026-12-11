// install.js - the "Install app" button. Browsers offer installing a web app when it is ready;
// we keep that offer and let Settings use it.
import { emit } from '../util/events.js';
let offer = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; emit('settings', { key: 'install' }); });
window.addEventListener('appinstalled', () => { offer = null; });
export const canInstall = () => !!offer;
export async function installApp() {
  if (!offer) return false;
  offer.prompt();
  const r = await offer.userChoice; offer = null;
  return r.outcome === 'accepted';
}
