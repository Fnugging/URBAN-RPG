// ---------- Phone ----------
// The player's phone, on P. He gets it out and the camera goes in to it (see player.js), and what's on its screen is laid over the one in his hand: a home screen of icons, each of which opens an app. The round button under the screen goes back to the icons.
// To add an app, add it to APPS: its name, the colour of its icon and the drawing on it (32 by 32), and app(), which
// makes what's on its screen, the first time: { el, open(), frame() }
import * as THREE from './vendor/three.module.js';
import { createStreetMap } from './streetmap.js';
import { phoneFace } from './character.js';

export const CONTACTS = [];   // the people in the player's phone, as { name }
const APPS = (does) => [
  { name: 'Map', color: '#3fd65a', icon: '<path fill="#fff3dc" d="M4 8.500 12 5l8 3.500L28 5v18.500L20 27l-8-3.500L4 27z"/><path class="line" d="M12 5v18.500M20 8.500V27"/><path fill="#f23a3a" d="M16 20.500c-4-4.500-5.500-6.500-5.500-9a5.500 5.500 0 0 1 11 0c0 2.500-1.500 4.500-5.500 9z"/><circle fill="#fff3dc" cx="16" cy="11.500" r="1.700"/>',
    app: ({ h }) => createStreetMap({ h }, does.items, does.player) },
  { name: 'Contacts', color: '#3d9cff', icon: '<path fill="#fff3dc" d="M7 4h17a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H7z"/><path fill="#ff7ab8" d="M7 4h4v24H7z"/><path class="line" d="M4.500 10H9M4.500 16H9M4.500 22H9"/><circle fill="#ffc24d" cx="18.500" cy="12.500" r="3.300"/><path fill="#7d4bc4" d="M13.500 23c0-7 10-7 10 0z"/>',
    app: ({ h }) => { const el = h('div', { class: 'ph-list' }); return { el, open() { el.replaceChildren(...(CONTACTS.length ? CONTACTS.map((c) => h('p', {}, c.name)) : [h('p', { class: 'ph-none' }, 'No contacts yet')])); } }; } },
];
const WALLPAPER = `<svg class="ph-wall" viewBox="0 0 200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1f6b"/><stop offset=".5" stop-color="#8a3f9a"/><stop offset=".8" stop-color="#ff8a5c"/></linearGradient></defs>
  <path fill="url(#ph-sky)" d="M0 0h200v400H0z"/><path fill="#d45f9c" d="M-10 150c40-26 70 12 104-8 24-14 44-4 34 10-10 12-30 0-52 10-34 16-58-6-86 2zM120 92c22-16 50-4 90-18v14c-36 12-60 2-84 14z"/>
  <path fill="#5b2a6e" d="M0 400v-92h26v-20h30v34h20v-54h38v40h22v-24h34v36h30v80z"/><path fill="#2a1645" d="M0 400v-52h18v-24h34v30h28v-44h8l6-12 6 12h8v52h24v-26h36v22h32v42z"/>
  <path fill="#ffc24d" d="M26 336h6v8h-6zM38 336h6v8h-6zM92 326h6v8h-6zM92 344h6v8h-6zM144 350h6v8h-6zM158 350h6v8h-6z"/></svg>`;

// The home screen as a picture, for the one in his hand while the camera's on its way: laid out as phone.css does it, on a front 395 by 760
function picture(apps) {
  const wall = WALLPAPER.replace('<svg class="ph-wall"', '<svg x="15" y="33" width="365" height="648"'), pic = new Image(), canvas = Object.assign(document.createElement('canvas'), { width: 730, height: 1296 }), texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const icons = apps.map((a, i) => { const x = 50 + i % 3 * 113, y = 60 + Math.floor(i / 3) * 109; return `<rect x="${x + 2}" y="${y + 2}" width="64" height="64" rx="17" fill="${a.color}" stroke="#1a1024" stroke-width="4"/><svg x="${x + 9}" y="${y + 9}" width="50" height="50" viewBox="0 0 32 32" stroke="#1a1024" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${a.icon.replaceAll('class="line"', 'fill="none"')}</svg><text x="${x + 34}" y="${y + 88}" text-anchor="middle" font-family="Trebuchet MS,Verdana,sans-serif" font-weight="700" font-size="14" fill="#fff3dc" stroke="#1a1024" stroke-width="3" paint-order="stroke">${a.name}</text>`; }).join('');
  pic.onload = () => { canvas.getContext('2d').drawImage(pic, 0, 0, 730, 1296); texture.needsUpdate = true; };
  pic.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="730" height="1296" viewBox="15 33 365 648"><clipPath id="s"><rect x="15" y="33" width="365" height="648" rx="14"/></clipPath><g clip-path="url(#s)">${wall}</g><rect x="17" y="35" width="361" height="644" rx="13" fill="none" stroke="#1a1024" stroke-width="4"/>${icons}<path fill="#fff" opacity=".09" d="M230 35h95L120 679H25z"/></svg>`);
  phoneFace(texture);
}
// The CSS transform that lays a rectangle w by d over four corners on the screen (from the top left, clockwise), in perspective
function laid(w, d, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, n = ax * by - bx * ay, g = (sx * by - bx * sy) / n, h = (ax * sy - sx * ay) / n;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + h * x3) / d, (y3 - y0 + h * y3) / d, 0, h / d, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join()})`;
}
export function createPhone({ h, btn }, does) {
  const icons = h('div', { class: 'ph-icons' }), home = h('div', { class: 'ph-home' }), title = h('h1', {}), edge = h('div', { class: 'ph-edge' }), stage = h('div', { class: 'ph-stage' }), app = h('div', { class: 'ph-app', hidden: true }, title, stage);
  home.innerHTML = WALLPAPER; home.append(icons);
  const box = h('section', { class: 'phone', hidden: true, 'aria-label': 'Phone' }, h('div', { class: 'ph-screen' }, home, app, h('i', { class: 'ph-shine' }), edge), btn('', () => phone.home(), { class: 'ph-button', title: 'Back to the icons', 'aria-label': 'Back to the icons' }));
  document.body.append(box);
  const apps = APPS(does), { player } = does; picture(apps);
  let running = null, on = false, at = null;   // at: where its corners are. on: it's out, or on its way up in his hand
  const phone = {
    get on() { return on; },
    set(v) { if (v === on) return; on = player.phone(v); if (!on) { box.hidden = true; phone.home(); } },
    home() { running = null; app.hidden = true; home.hidden = false; document.activeElement?.blur?.(); },   // (or the space bar would press the button again)
    back() { if (running) phone.home(); else phone.set(false); },
    start(a) {
      a.made ||= a.app({ h }); title.textContent = a.name; stage.replaceChildren(a.made.el); home.hidden = true; app.hidden = false; document.activeElement?.blur?.(); running = a.made; running.open?.(); running.frame?.();
    },
    frame() {
      if (on && !player.phoning) { on = false; box.hidden = true; phone.home(); }   // (he's been put somewhere else)
      if (on && box.hidden && player.reading) box.hidden = false;
      if (box.hidden) return;
      const { tall, corners, thumb } = player.front(), wide = tall * 395 / 760, moved = corners.flat();
      if (box.offsetHeight !== Math.round(tall)) { box.style.width = wide + 'px'; box.style.height = tall + 'px'; at = null; running?.resize?.();
        const k = tall / 760, screen = box.firstChild, line = 'M' + thumb().map(([x, y]) => ((x - 15) * k).toFixed(1) + ' ' + ((y - 33) * k).toFixed(1)).join('L') + 'z';
        screen.style.clipPath = `path(evenodd,'M-9-9H${wide}V${tall}H-9z ${line}')`; edge.innerHTML = `<svg width="100%" height="100%"><path d="${line}" fill="none" stroke="#1a1024" stroke-width="${9 * k}" stroke-linejoin="round"/></svg>`;   // his thumb is in front of it, with a line round it
      }
      if (!at || moved.some((v, i) => Math.abs(v - at[i]) > .15)) { at = moved; box.style.transform = laid(wide, tall, corners); }
      running?.frame?.();
    },
  };
  for (const a of apps) {
    const b = btn('', () => phone.start(a), { class: 'ph-icon' }), face = h('span', { style: 'background:' + a.color }); face.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${a.icon}</svg>`;
    b.append(face, a.name); icons.append(b);
  }
  return phone;
}
