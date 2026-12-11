// placeholder-view.js - shown for screens that are built in a later stage.
import { icon } from './icons.js';
export function renderPlaceholder(host, title) {
  host.innerHTML = `<div class="toolbar"><button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button></div>
    <div class="empty-main"><h2>${title}</h2><p class="muted">This screen is built in a later step.</p></div>`;
}
