// ---------- The character creator ----------
// Opens by itself the first time someone plays, and from then on with C. The player stands where they are, close up, while each choice goes straight
// onto them; the look is kept in the browser. New hairstyles, faces and accessories in character.js show up here on their own.
import * as THREE from 'three';
import { LOOK, HEADS, HAIR, EYES, NOSES, BEARDS, FACES, PIERCINGS, ACCESSORIES, createCharacter } from './character.js';

const KEY = 'urban.look.v1';
const HAIRS = [0x2a1a1f, 0x5b3322, 0x43265c, 0xa8431f, 0xf0b53c, 0xf7ead0, 0xf2551d, 0xff6fae, 0x2fa8a0, 0x3d5cc9];
const CLOTH = [0xfff3dc, 0x35304a, 0xf23a3a, 0xf2551d, 0xffd42e, 0x3fd65a, 0x2fa8a0, 0x3d5cc9, 0x7d4bc4, 0xff6fae];
const COLORS = {   // each colour of a look: what it's called, and what to offer. All but skin have a wheel for any other colour too
  skin: ['Skin', [0xf9d3ae, 0xecb383, 0xd6955f, 0xc07a45, 0x9c5c36, 0x7a452b, 0x573122]], hair: ['Hair', HAIRS],
  eyes: ['Eyes', [0x6b3f1d, 0x2b1a16, 0xb8792a, 0x3f8f4a, 0x2fa8a0, 0x3f7fd6, 0x8d93a6, 0x7d4bc4, 0xd8343a]],
  metal: ['Metal', [0xffd24a, 0xdfe4f2, 0xe99a72, 0x35304a, 0xff6fae]], extra: ['Accessories', CLOTH],
  shirt: ['T-shirt', CLOTH], stripe: ['Stripe', CLOTH], pants: ['Pants', CLOTH], shoes: ['Shoes', CLOTH],
};
// The menu's tabs, in order. key: the part of the look a list is for. many: any number at once. view: how its pictures are taken (how far he's turned, how near)
const MENU = {
  head: { name: 'Head shape', key: 'head', list: HEADS, view: [0, 1.8] },
  hair: { name: 'Hair style', key: 'hair', list: HAIR, view: [.42, 2], colors: ['hair'] },
  nose: { name: 'Nose shape', key: 'nose', list: NOSES, view: [.62, 1.2] },
  eyes: { name: 'Eyes', key: 'eyes', list: EYES, view: [0, 1.15], colors: ['eyes'] },
  skin: { name: 'Skin color', colors: ['skin'] },
  piercings: { name: 'Piercings', key: 'piercings', many: true, list: PIERCINGS, view: [.3, 1.4], colors: ['metal'] },
  beard: { name: 'Facial hair', key: 'beard', list: BEARDS, view: [.3, 1.41] },
  face: { name: 'Expression', key: 'face', list: FACES, view: [0, 1.4] },
  accessories: { name: 'Accessories', key: 'accessories', many: true, list: ACCESSORIES, view: [.42, 2], colors: ['extra'] },
  clothes: { name: 'Clothes', body: true, colors: ['shirt', 'stripe', 'pants', 'shoes'] },
};
// The tabs' icons, 32 by 32. The ones for colours show the colour he has: --hair and so on are set in mark()
const ICONS = {
  head: '<path d="M12 24v5h8v-5"/><path d="M7 13C4 12 3 18 8 18.500M25 13c3-1 4 5-1 5.500"/><path d="M7 11C7 0 25 0 25 11c0 8-3 15-9 15S7 19 7 11z"/>',
  hair: '<path d="M8 13c0 9 3 15 8 15s8-6 8-15z"/><path style="fill:var(--hair)" d="M7 17C2 16 2 10 6 9 5 4 11 2 14 5c3-4 9-3 10 1 5 0 6 7 2 9l-1 2c-1-3-3-4-5-4-4 1-8 1-10 0-2 1-2 2-3 4z"/>',
  nose: '<path d="M13 4c0 6-1 9-4 13-4 1-5 9 1 9 2 0 3 2 6 2s4-2 6-2c6 0 5-8 1-9-3-4-4-7-4-13"/><path class="line" d="M11.500 22.500h1.500M19 22.500h1.500"/>',
  eyes: '<path d="M2 17C8 6 24 6 30 17 24 27 8 27 2 17z"/><circle cx="16" cy="16.500" r="6" style="fill:var(--eyes)"/><circle class="dark" cx="16" cy="16.500" r="1.800"/><path class="line" d="M7 6 5 3M16 4V1M25 6l2-3"/>',
  skin: '<g class="hand"><path d="M11 17V8M15.500 16V5.500M20 16V6.500M24 18v-8M10 22l-4-5M13 18h9v6h-9z"/><path style="stroke:var(--skin)" d="M11 17V8M15.500 16V5.500M20 16V6.500M24 18v-8M10 22l-4-5M13 18h9v6h-9z"/></g>',
  piercings: '<circle class="ring" cx="16" cy="17" r="9"/><circle class="gold" cx="16" cy="17" r="9"/><circle style="fill:var(--metal)" cx="16" cy="26" r="4"/>',
  beard: '<path class="dark" d="M16 13c-3-4-8-2-9 3-1 3-3 3-5 1 0 8 10 9 14 3 4 6 14 5 14-3-2 2-4 2-5-1-1-5-6-7-9-3z"/>',
  face: '<circle cx="16" cy="16" r="12.500"/><path class="line" d="M11.500 11.500v2.500M20.500 11.500v2.500M9.500 19c3 5 10 5 13 0"/>',
  accessories: '<path class="line" d="M13 16c2-2 4-2 6 0M3 14l1-3M29 14l-1-3"/><circle cx="8.500" cy="17" r="5.800"/><circle cx="23.500" cy="17" r="5.800"/>',
  clothes: '<path style="fill:var(--shirt)" d="M11 4 2 9l3 7 4-2v14h14V14l4 2 3-7-9-5c-2 4-8 4-10 0z"/>',
};
const LISTS = Object.values(MENU).filter((m) => m.list);
const css = (hex) => '#' + hex.toString(16).padStart(6, '0'), any = (list) => list[Math.floor(Math.random() * list.length)];

// A look with anything missing or unknown put right. Only one hat at a time.
function tidy(look) {
  const from = look && typeof look === 'object' ? look : {}, out = {};
  for (const { key, many, list } of LISTS) {
    const v = from[key];
    if (many) out[key] = (Array.isArray(v) ? v : LOOK[key]).filter((a, i, all) => Object.hasOwn(list, a) && all.indexOf(a) === i);
    else out[key] = Object.hasOwn(list, v) ? v : LOOK[key];
  }
  const hat = out.accessories.find((a) => ACCESSORIES[a].hat); out.accessories = out.accessories.filter((a) => !ACCESSORIES[a].hat || a === hat);
  out.colors = Object.fromEntries(Object.entries(LOOK.colors).map(([k, d]) => { const c = from.colors?.[k]; return [k, Number.isInteger(c) && c >= 0 && c <= 0xffffff ? c : d]; }));
  return out;
}
function saved() { try { const s = localStorage.getItem(KEY); return s ? tidy(JSON.parse(s)) : null; } catch { return null; } }

export function createCreator(player, canvas, keys, { h, btn }) {
  const kept = saved();
  let look = kept || tidy(LOOK), fresh = !kept, on = false, tab = 'head', close = false, spin = 0, aim = 0, time = 0, drag = null, timer = 0;
  if (kept) player.setLook(look);

  // ---- little portraits for the choices, drawn with their own small renderer ----
  let studio;
  function portrait(image, wearing, back, [turn, away]) {
    if (!studio) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 20), who = createCharacter(wearing);
      renderer.setSize(176, 176, false);
      const light = new THREE.DirectionalLight(0xffe2b8, 3); light.position.set(-2, 3, 4);
      scene.add(who.root, light, new THREE.HemisphereLight(0xcfc4ff, 0x8a6a90, 1.6)); studio = { renderer, scene, camera, who };
    }
    const { renderer, scene, camera, who } = studio;
    who.setLook(wearing); who.pose(0, 0, 0, false, false, 0, false, 0, true); who.root.rotation.y = back ? 2.5 : turn;
    camera.position.set(0, back ? 1.3 : 1.51, back ? 3 : away); camera.lookAt(0, back ? 1.2 : away < 1.3 ? 1.47 : away === 1.41 ? 1.43 : away < 2 ? 1.49 : 1.55, 0);
    renderer.render(scene, camera);
    const g = image.getContext('2d'); g.clearRect(0, 0, image.width, image.height); g.drawImage(renderer.domElement, 0, 0);
  }

  // ---- the panel ----
  const tabs = h('div', { class: 'cc-tabs', role: 'tablist', onkeydown: (e) => {
    const all = [...tabs.children], step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return;
    e.preventDefault(); const next = all[(all.findIndex((b) => b.id === 'cc-' + tab) + step + all.length) % all.length]; next.click(); next.focus();
  } });
  const title = h('div', { class: 'cc-name', 'aria-hidden': 'true' }), body = h('div', { class: 'cc-body', role: 'tabpanel' });
  const panel = h('section', { class: 'creator', hidden: true, 'aria-label': 'Create your character' },
    h('h1', {}, 'Who are you?'), tabs, title, body,
    h('div', { class: 'cc-foot' }, btn('Surprise me', surprise), btn('Start over', () => change(tidy(LOOK))), btn('Done', leave, { class: 'cc-done' })));
  for (const [id, m] of Object.entries(MENU)) {
    const b = btn('', () => { tab = id; aim = 0; close = !m.body; fill(); }, { role: 'tab', id: 'cc-' + id, 'aria-label': m.name, title: m.name });
    b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[id]}</svg>`; tabs.append(b);
    b.addEventListener('pointerenter', () => { title.textContent = m.name; }); b.addEventListener('pointerleave', () => { title.textContent = MENU[tab].name; });
  }

  const tiles = new Map(), dots = new Map();   // on the open tab: each choice's button and picture, and each colour's buttons
  function fill() {
    const m = MENU[tab]; tiles.clear(); dots.clear(); body.replaceChildren(); body.scrollTop = 0; title.textContent = m.name; body.setAttribute('aria-labelledby', 'cc-' + tab);
    for (const b of tabs.children) { const now = b.id === 'cc-' + tab; b.setAttribute('aria-selected', now); b.tabIndex = now ? 0 : -1; }
    if (m.many) body.append(h('p', {}, 'Wear as many as you like.'));
    if (m.list) body.append(h('div', { class: 'cc-grid' }, Object.entries(m.list).map(([id, { name }]) => {
      const image = h('canvas', { width: 176, height: 176, 'aria-hidden': 'true' }), button = h('button', { type: 'button', onclick: () => pick(id) }, image, h('span', {}, name));
      tiles.set(id, { button, image }); return button;
    })));
    for (const c of m.colors || []) {
      const [name, list] = COLORS[c], row = list.map((hex) => [hex, h('button', { type: 'button', class: 'cc-dot', style: 'background:' + css(hex), title: css(hex), 'aria-label': `${name} ${css(hex)}`, onclick: () => dye(c, hex) })]);
      const own = c !== 'skin' && h('input', { type: 'color', title: 'Pick any color', 'aria-label': name + ': pick any color', oninput: () => dye(c, parseInt(own.value.slice(1), 16)) });
      dots.set(c, { row, own }); if (m.list || m.colors.length > 1) body.append(h('h2', {}, m.list ? 'Color' : name));
      body.append(h('div', { class: 'cc-dots' }, row.map(([, b]) => b), own ? h('label', { class: 'cc-any' }, own) : null));
    }
    mark(); draw();
  }
  function mark() {   // shows which choices he has on now
    const m = MENU[tab]; for (const c in COLORS) panel.style.setProperty('--' + c, css(look.colors[c]));
    for (const [id, { button }] of tiles) button.setAttribute('aria-pressed', m.many ? look[m.key].includes(id) : look[m.key] === id);
    for (const [c, { row, own }] of dots) {
      const now = look.colors[c]; let found = false;
      for (const [hex, b] of row) { b.setAttribute('aria-pressed', hex === now); found ||= hex === now; }
      if (own) own.value = css(now), own.parentNode.classList.toggle('on', !found);
    }
  }
  function draw() {   // each choice as it would look on this character, with nothing in the way
    const m = MENU[tab];
    for (const [id, { image }] of tiles) portrait(image, { ...look, accessories: [], ...(m.key === 'nose' && { piercings: [] }), [m.key]: m.many ? [id] : id }, m.list[id].on === 'chest', m.view);
  }
  function change(next) {
    look = next; player.setLook(look); mark(); clearTimeout(timer); timer = setTimeout(draw, 90);
    try { localStorage.setItem(KEY, JSON.stringify(look)); } catch {}
  }
  const dye = (c, hex) => change({ ...look, colors: { ...look.colors, [c]: hex } });
  function pick(id) {
    const { key, many, list } = MENU[tab]; close = true;
    if (!many) { change({ ...look, [key]: id }); return; }
    const off = look[key].includes(id), { hat, on: where } = list[id];
    aim = !off && where === 'chest' ? 2.5 : 0;   // he turns round to show what's on his back
    change({ ...look, [key]: off ? look[key].filter((a) => a !== id) : [...look[key].filter((a) => !hat || !list[a].hat), id] });
  }
  function surprise() {
    const next = { colors: Object.fromEntries(Object.keys(COLORS).map((c) => [c, any(COLORS[c][1])])) };
    for (const { key, many, list } of LISTS) { const ids = Object.keys(list); next[key] = many ? [any(ids), any(ids)].slice(0, Math.floor(Math.random() * 3)) : any(ids); }
    change(tidy(next));
  }
  function open() {
    if (on) return;
    on = true; fresh = false; spin = aim = time = 0; tab = 'head'; close = false; keys.clear(); player.mouse(false, false); player.sit(true);
    document.body.classList.add('creating'); panel.hidden = false; fill(); tabs.firstChild.focus({ preventScroll: true });
  }
  function leave() {
    if (!on) return;
    on = false; drag = null; keys.clear(); clearTimeout(timer); document.activeElement?.blur(); player.sit(false);
    document.body.classList.remove('creating'); panel.hidden = true; change(look); clearTimeout(timer);
  }

  addEventListener('keydown', (e) => { if (on && e.code === 'Escape') { e.preventDefault(); leave(); } });
  canvas.addEventListener('pointerdown', (e) => { if (on) drag = e.clientX; });
  addEventListener('pointermove', (e) => { if (drag === null) return; if (!e.buttons) { drag = null; return; } aim += (e.clientX - drag) * .01; spin += (e.clientX - drag) * .01; drag = e.clientX; });
  canvas.addEventListener('wheel', (e) => { if (on) close = e.deltaY < 0; }, { passive: true });
  addEventListener('pointerup', () => { drag = null; });
  document.body.append(panel);
  return {
    open, get on() { return on; }, get fresh() { return fresh; },
    frame(dt) {
      time += dt; spin += (aim - spin) * (1 - Math.exp(-7 * dt));
      // the panel's side of the screen is taken, so he moves over from the middle only as far as he must to be clear of it
      const r = panel.getBoundingClientRect(), wide = r.width < innerWidth * .8, near = close && aim < 2, over = Math.max(0, r.width + 16 + innerHeight * (near ? .3 : .22) - innerWidth / 2);
      return player.portrait(dt, spin + (drag === null ? .3 * Math.sin(time * .7) : 0), near, wide ? Math.min(over, r.width / 2 + 8) : 0, wide ? 0 : r.height / 2);
    },
  };
}
