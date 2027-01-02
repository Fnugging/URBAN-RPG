// ---------- The character creator ----------
// Opens by itself the first time someone plays, and from then on with C. The player stands where they are, close up, while each choice goes straight
// onto them; the look is kept in the browser. New hairstyles, faces and piercings in character.js show up here on their own.
// With N it opens as the NPC Designer instead: the same choices and more, for any number of named designs, which are kept in the browser too.
// Copy puts the design on the clipboard, as an entry's name and look for PEOPLE in npcs.js.
// At the barber's (barber.js) it opens with only what's being paid for: see `job`.
import * as THREE from './vendor/three.module.js';
import { inked } from './inked.js';
import { PEOPLE } from './npcs.js';
import { LOOK, HER_LOOK, HEADS, HAIR, EYES, NOSES, BROWS, BEARDS, FACES, GLASSES, PIERCINGS, TOPS, BOTTOMS, SHOES, LOGOS, fastened, undone, shaded, lacesFor, edgeFor, LETTERS, letterPath, HATS, EXTRAS, createCharacter } from './character.js';

const KEY = 'urban.look.v1', OTHER = 'urban.look.other.v1', CREW = 'urban.npcs.v1';   // the look being worn, and the one last made for the other body, and the NPCs designed
const BODIES = { male: ['Male', LOOK], female: ['Female', HER_LOOK] };
const HAIRS = [0x2a1a1f, 0x5b3322, 0x43265c, 0xa8431f, 0xf0b53c, 0xf7ead0, 0xf2551d, 0xff6fae, 0x2fa8a0, 0x3d5cc9];
const CLOTH = [0xfff3dc, 0x35304a, 0xf23a3a, 0xf2551d, 0xffd42e, 0x3fd65a, 0x2fa8a0, 0x3d5cc9, 0x7d4bc4, 0xff6fae];
const RINGS = [0xffd24a, 0xdfe4f2, 0xe59a7f, 0xf23a3a, 0xf2551d, 0xff6fae, 0x7d4bc4, 0x3d5cc9, 0x2fa8a0, 0x3fd65a, 0xfff3dc, 0x35304a];
const EDGES = CLOTH.with(1, edgeFor(0xffffff));   // with the same dark as every other outline
const COLORS = {   // each colour of a look: what it's called, and what to offer. Each has a wheel for any other colour too
  skin: ['Skin', [0xf9d3ae, 0xecb383, 0xd6955f, 0xc07a45, 0x9c5c36, 0x7a452b, 0x573122]], hair: ['Hair', HAIRS], band: ['Hair Tie', CLOTH],
  eyes: ['Eyes', [0x6b3f1d, 0x2b1a16, 0xb8792a, 0x3f8f4a, 0x2fa8a0, 0x3f7fd6, 0x8d93a6, 0x7d4bc4, 0xd8343a]],
  frames: ['Frames', [0x35304a, 0x7a3f22, 0xffd24a, 0xdfe4f2, 0xfff3dc, 0xf23a3a, 0xf2551d, 0xff6fae, 0x7d4bc4, 0x3d5cc9, 0x2fa8a0, 0x3fd65a]],
  lens: ['Lens Color', [0x241d33, 0x7a3f22, 0xf23a3a, 0xf2551d, 0xffb52e, 0xffe45c, 0x3fd65a, 0x2fa8a0, 0x3d5cc9, 0x7d4bc4, 0xff6fae, 0xdfe4f2]],
  metal: ['Piercings', RINGS],
  earrings: ['Earrings', RINGS],
  shirt: ['T-Shirt', CLOTH], stripe: ['Stripe', CLOTH], pants: ['Pants', CLOTH], extra: ['Hat', CLOTH], brim: ['Brim', CLOTH], letter: ['Letter', CLOTH], letterEdge: ['Letter Outline', EDGES], initialEdge: ['Letter Outline', EDGES], tie: ['Tie', CLOTH], spikes: ['Bracelets', CLOTH], under: ['Shirt Underneath', CLOTH], print: ['Design', CLOTH], lines: ['Crossing Lines', CLOTH], buttons: ['Buttons', CLOTH], dress: ['Dress', CLOTH], side: ['Side Stripe', CLOTH], checks: ['Thin Lines', CLOTH], socks: ['Socks', CLOTH], hatband: ['Hat Trim', CLOTH], shoes: ['Shoes', CLOTH], laces: ['Laces', CLOTH],
};
// The menu's tabs, in order. key: the part of the look a list is for. many: any number at once. view: how its pictures are taken (how far he's turned, how near).
// npc: only for NPCs (or, if false, only for the player), as with `extra` on the choices themselves. A view's third number is how high up it looks. wear: what else to put on for the pictures. views: the views for some of the choices
// seldom: at random, it's half the time none. only: for one body, like the same mark on the choices themselves. hers: what's different on the female one's menu
const MENU = {
  head: { name: 'Head Shape', key: 'head', list: HEADS, view: [0, 1.8] },
  hair: { name: 'Hair Style', key: 'hair', list: HAIR, view: [.42, 2], colors: ['hair', 'band'] },
  nose: { name: 'Nose Shape', key: 'nose', list: NOSES, view: [.62, 1.2] },
  eyes: { name: 'Eyes', key: 'eyes', list: EYES, view: [0, 1.15], colors: ['eyes'] },
  brows: { name: 'Eyebrows', only: 'female', key: 'brows', list: BROWS, view: [0, 1.15] },
  glasses: { name: 'Glasses', key: 'glasses', seldom: true, list: GLASSES, view: [.42, 1.4], colors: ['frames', 'lens'] },
  skin: { name: 'Skin Color', colors: ['skin'] },
  piercings: { name: 'Piercings', key: 'piercings', many: true, list: PIERCINGS, view: [.3, 1.4], colors: ['metal'], hers: { colors: ['earrings', 'metal'], names: { metal: 'Other Piercings' } } },
  beard: { name: 'Facial Hair', only: 'male', key: 'beard', list: BEARDS, view: [.3, 1.41] },
  face: { name: 'Expression', key: 'face', list: FACES, view: [0, 1.4] },
  hat: { name: 'Hats', npc: true, key: 'hat', seldom: true, list: HATS, view: [.42, 2.1], colors: ['extra', 'brim', 'letter', 'letterEdge', 'hatband'] },
  top: { name: 'Tops', npc: true, body: true, key: 'top', list: TOPS, view: [.35, 2.1, 1.08], colors: ['shirt', 'dress', 'stripe', 'initialEdge', 'lines', 'buttons', 'under', 'print', 'tie'] },
  bottom: { name: 'Bottoms', npc: true, body: true, key: 'bottom', list: BOTTOMS, view: [.55, 2.15, .47], wear: { top: 'tee' }, colors: ['pants', 'side', 'checks'] },
  footwear: { name: 'Shoes', npc: true, body: true, key: 'footwear', list: SHOES, view: [.75, 1.15, .13], colors: ['shoes', 'laces', 'socks'], wear: { bottom: 'shorts' } },
  extras: { name: 'Accessories', npc: true, body: true, key: 'accessories', many: true, list: EXTRAS, view: [.25, 2, 1.12], views: { bracelets: [.6, 1.7, .78] }, colors: ['tie', 'spikes'] },
  clothes: { name: 'Clothes', npc: false, body: true, colors: ['shirt', 'stripe', 'pants', 'shoes', 'laces'], hers: { names: { stripe: 'Star', pants: 'Jeans' } } },
};
// The tabs' icons, 32 by 32. The ones for colours show the colour he has: --hair and so on are set in mark()
const ICONS = {
  head: '<path d="M12 24v5h8v-5"/><path d="M7 13C4 12 3 18 8 18.500M25 13c3-1 4 5-1 5.500"/><path d="M7 11C7 0 25 0 25 11c0 8-3 15-9 15S7 19 7 11z"/>',
  hair: '<path d="M8 13c0 9 3 15 8 15s8-6 8-15z"/><path style="fill:var(--hair)" d="M7 17C2 16 2 10 6 9 5 4 11 2 14 5c3-4 9-3 10 1 5 0 6 7 2 9l-1 2c-1-3-3-4-5-4-4 1-8 1-10 0-2 1-2 2-3 4z"/>',
  nose: '<path d="M13 4c0 6-1 9-4 13-4 1-5 9 1 9 2 0 3 2 6 2s4-2 6-2c6 0 5-8 1-9-3-4-4-7-4-13"/><path class="line" d="M11.500 22.500h1.500M19 22.500h1.500"/>',
  eyes: '<path d="M2 17C8 6 24 6 30 17 24 27 8 27 2 17z"/><circle cx="16" cy="16.500" r="6" style="fill:var(--eyes)"/><circle class="dark" cx="16" cy="16.500" r="1.800"/><path class="line" d="M7 6 5 3M16 4V1M25 6l2-3"/>',
  brows: '<path style="fill:var(--hair)" d="M3 13C8 4 21 3 29 11 21 9 11 10 5 16z"/><path class="line" d="M6 24c5-6 15-6 20 0"/><circle class="dark" cx="16" cy="24" r="2.500"/>',
  glasses: '<path d="M13 16c2-2 4-2 6 0M3 14l1-5M29 14l-1-5"/><circle style="stroke:var(--frames)" cx="8.500" cy="18" r="5.500"/><circle style="stroke:var(--frames)" cx="23.500" cy="18" r="5.500"/>',
  skin: '<g class="hand"><path d="M11 17V8M15.500 16V5.500M20 16V6.500M24 18v-8M10 22l-4-5M13 18h9v6h-9z"/><path style="stroke:var(--skin)" d="M11 17V8M15.500 16V5.500M20 16V6.500M24 18v-8M10 22l-4-5M13 18h9v6h-9z"/></g>',
  piercings: '<circle class="ring" cx="16" cy="17" r="9"/><circle class="gold" cx="16" cy="17" r="9"/><circle style="fill:var(--metal)" cx="16" cy="26" r="4"/>',
  beard: '<path class="dark" d="M16 13c-3-4-8-2-9 3-1 3-3 3-5 1 0 8 10 9 14 3 4 6 14 5 14-3-2 2-4 2-5-1-1-5-6-7-9-3z"/>',
  face: '<circle cx="16" cy="16" r="12.500"/><path class="line" d="M11.500 11.500v2.500M20.500 11.500v2.500M9.500 19c3 5 10 5 13 0"/>',
  hat: '<path style="fill:var(--extra)" d="M5 20C5 4 25 3 26 18l-2 3z"/><path style="fill:var(--extra)" d="M4 19c8-3 17-2 26 4-3 4-9 1-13 0-5-1-9 0-13 1z"/>',
  top: '<path style="fill:var(--shirt)" d="M11 4 5 7 1 23l5 2 3-9v13h14V16l3 9 5-2-4-16-6-3c-2 4-8 4-10 0z"/>',
  bottom: '<path style="fill:var(--pants)" d="M8 3h16l3 26h-9l-2-15-2 15H5z"/>',
  footwear: '<path style="fill:var(--shoes)" d="M4 7h9c1 6 5 9 12 10 4 1 5 3 5 6H3C2 18 5 13 4 7z"/><path class="line" d="M3 26h27"/>',
  extras: '<path style="fill:var(--tie)" d="M15 16 4 9v15zM17 16l11-7v15z"/><circle style="fill:var(--tie)" cx="16" cy="16" r="4"/>',
  clothes: '<path style="fill:var(--shirt)" d="M11 4 2 9l3 7 4-2v14h14V14l4 2 3-7-9-5c-2 4-8 4-10 0z"/>',
};
const LISTS = Object.values(MENU).filter((m) => m.list);
const suits = (thing, body) => !thing.only || thing.only === body, offered = (list, body) => Object.keys(list).filter((id) => suits(list[id], body));
// She wears one kind of earring at a time: of these piercings, only the last kind.
// And a tie or a bow tie, not both.
const last = (ids, is) => ids.filter((a, i) => !is(a) || !ids.slice(i + 1).some(is)), oneEach = (ids, body) => last(body === 'female' ? last(ids, (a) => PIERCINGS[a]?.ear) : ids, (a) => EXTRAS[a]?.neck);
const css = (hex) => '#' + hex.toString(16).padStart(6, '0'), any = (list) => list[Math.floor(Math.random() * list.length)];

const WAS = { brim: 'extra', band: 'stripe', side: 'stripe', hatband: 'stripe', dress: 'shirt', buttons: 'stripe' };   // colours that used to be shared, for looks saved back then
const EDGED = { letterEdge: 'letter', initialEdge: 'stripe' };   // the outlines of letters, and the colours of those
// A look with anything missing or unknown put right.
function tidy(look) {
  const from = look && typeof look === 'object' ? look : {}, body = from.body === 'female' ? 'female' : 'male', base = BODIES[body][1], out = { body };
  for (const { key, many, list } of LISTS) {
    const v = from[key], ids = offered(list, body);
    if (many) out[key] = oneEach((Array.isArray(v) ? v : base[key]).filter((a, i, all) => ids.includes(a) && all.indexOf(a) === i), body);
    else out[key] = ids.includes(v) ? v : base[key];
  }
  out.logo = LOGOS[from.logo] ? from.logo : base.logo;   // what's on a t-shirt
  if (from.unbuttoned === true || from.unbuttoned === 'all') out.unbuttoned = from.unbuttoned;   // a shirt's top button, or a jacket, or all of a shirt
  if (from.tinted === true) out.tinted = true;   // the glasses' lenses, which are clear otherwise
  if (typeof from.letter === 'string' && Object.hasOwn(LETTERS, from.letter)) out.letter = from.letter;   // the one on the front of a baseball hat
  if (typeof from.initial === 'string' && Object.hasOwn(LETTERS, from.initial)) out.initial = from.initial;   // and of a crewneck
  out.inside = LOGOS[from.inside] ? from.inside : 'plain';   // what's on the t-shirt under those
  out.colors = Object.fromEntries(Object.entries(base.colors).map(([k, d]) => { const c = from.colors?.[k] ?? from.colors?.[WAS[k]] ?? (k === 'laces' ? lacesFor(from, base) : EDGED[k] ? edgeFor(from.colors?.[EDGED[k]] ?? base.colors[EDGED[k]]) : undefined); return [k, Number.isInteger(c) && c >= 0 && c <= 0xffffff ? c : d]; }));
  return out;
}
// Tinted glasses are only for NPCs, until the player can buy some in the game: until then, the player's always have clear lenses.
const clear = (look) => ({ ...look, tinted: false });
function saved(key) { try { const s = localStorage.getItem(key); return s ? clear(tidy(JSON.parse(s))) : null; } catch { return null; } }

const bare = (look) => ({ ...tidy(look), piercings: [] });   // as NPCs are, until they're given piercings by hand
function savedCrew() { try { const s = JSON.parse(localStorage.getItem(CREW)); return Array.isArray(s) ? s.map((n) => ({ name: String(n?.name ?? '').slice(0, 24), look: tidy(n?.look) })) : []; } catch { return []; } }

export function createCreator(player, canvas, keys, { h, btn }) {
  const kept = saved(KEY);
  let look = kept || clear(tidy(LOOK)), fresh = !kept, on = false, tab = 'head', close = false, spin = 0, aim = 0, time = 0, drag = null, timer = 0;
  if (kept) player.setLook(look);
  let casting = false, job = null, before = null; const choices = (list) => offered(list, look.body).filter((id) => casting || !list[id].extra), shows = (m) => suits(m, look.body) && (!job || job.tabs.some((id) => MENU[id] === m)) && (m.npc === undefined || m.npc === casting);   // casting: designing NPCs. What there is to choose from, then. job: what's being done at the barber's, { title, tabs, dye: whether the hair's colour can change, pay }, and before: the look he came in with
  let crew = [], npc = null, mine = null, sure = 0;   // the NPCs designed; the one being designed, if it's that, and the player's own look meanwhile

  // ---- little portraits for the choices, drawn with their own small renderer ----
  let studio;
  function portrait(image, wearing, [turn, away, high]) {
    if (!studio) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 20), who = createCharacter(wearing);
      renderer.setSize(176, 176, false);
      const light = new THREE.DirectionalLight(0xffe2b8, 3); light.position.set(-2, 3, 4);
      scene.add(who.root, light, new THREE.HemisphereLight(0xcfc4ff, 0x8a6a90, 1.6)); studio = { renderer, scene, camera, who };
    }
    const { renderer, scene, camera, who } = studio;
    who.setLook(wearing); who.pose(0, 0, 0, false, false, 0, false, 0, true); who.root.rotation.y = turn;
    camera.position.set(0, high === undefined ? 1.51 : high + .12, away); camera.lookAt(0, high !== undefined ? high : away < 1.3 ? 1.47 : away === 1.41 ? 1.43 : away < 2 ? 1.49 : 1.55, 0);
    renderer.render(scene, camera);
    const g = image.getContext('2d'); g.clearRect(0, 0, image.width, image.height); g.drawImage(renderer.domElement, 0, 0);
  }

  // ---- the panel ----
  const menu = () => ({ ...MENU[tab], ...(look.body === 'female' && MENU[tab].hers) });   // the open tab
  const bodies = Object.entries(BODIES).map(([id, [name]]) => btn(name, () => become(id), { 'data-body': id }));
  const tabs = h('div', { class: 'cc-tabs', role: 'tablist', onkeydown: (e) => {
    const all = [...tabs.children].filter((b) => !b.hidden), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return;
    e.preventDefault(); const next = all[(all.findIndex((b) => b.id === 'cc-' + tab) + step + all.length) % all.length]; next.click(); next.focus();
  } });
  const title = h('div', { class: 'cc-name', 'aria-hidden': 'true' }), body = h('div', { class: 'cc-body', role: 'tabpanel' });
  const heading = h('h1'), who = h('select', { 'aria-label': 'NPC', onchange: () => meet(crew[who.selectedIndex]) }), copy = btn('Copy', copyOut, { title: 'Copy this design, to paste to Claude' });
  const called = h('input', { type: 'text', maxLength: 24, placeholder: 'Name', 'aria-label': 'Name', spellcheck: false, autocomplete: 'off', oninput: () => { npc.name = called.value; keepCrew(); roll(); }, onkeydown: (e) => { if (e.key === 'Enter') called.blur(); } });
  const drop = btn('Delete', () => {   // (it asks first)
    if (!sure) { drop.textContent = 'Sure?'; sure = setTimeout(calm, 3000); return; }
    calm(); const i = crew.indexOf(npc); crew.splice(i, 1); keepCrew(); if (crew.length) meet(crew[Math.min(i, crew.length - 1)]); else leave();
  });
  const cast = h('div', { class: 'cc-cast' }, who, btn('New', () => meet(stranger())), called, drop);
  const sexes = h('div', { class: 'cc-bodies', role: 'group', 'aria-label': 'Body' }, bodies), roulette = btn('Randomize', randomize), back = btn('Cancel', () => leave()), done = btn('Done', () => leave(true), { class: 'cc-done' });
  const panel = h('section', { class: 'creator', hidden: true, 'aria-label': 'Create Your Character' },
    heading, cast, sexes, tabs, title, body,
    h('div', { class: 'cc-foot' }, roulette, copy, back, done));
  inked(panel);
  for (const [id, m] of Object.entries(MENU)) {
    const b = btn('', () => { tab = id; aim = 0; close = !m.body; fill(); }, { role: 'tab', id: 'cc-' + id, 'aria-label': m.name, title: m.name });
    b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[id]}</svg>`; tabs.append(b);
    b.addEventListener('pointerenter', () => { title.textContent = m.name; }); b.addEventListener('pointerleave', () => { title.textContent = MENU[tab].name; });
  }

  // ---- the NPC Designer ----
  const keepCrew = () => { try { localStorage.setItem(CREW, JSON.stringify(crew)); } catch {} };
  const calm = () => { clearTimeout(sure); sure = 0; drop.textContent = 'Delete'; };
  function roll() { who.replaceChildren(...crew.map((n) => h('option', { selected: n === npc }, n.name || 'No Name'))); }   // the list of them
  function stranger() {   // someone new, at random, with a hairstyle nobody else has if there's one left
    const next = chance(Math.random() < .5 ? 'male' : 'female'), used = [...crew, ...Object.values(PEOPLE)].map((n) => n.look.hair), left = offered(HAIR, next.body).filter((id) => !used.includes(id));
    let n = 1; while (crew.some((c) => c.name === 'NPC ' + n)) n++;
    crew.push({ name: 'NPC ' + n, look: bare({ ...next, hair: left.length ? any(left) : next.hair }) }); keepCrew(); return crew[crew.length - 1];
  }
  function meet(n) { npc = n; calm(); copy.textContent = 'Copy'; called.value = n.name; roll(); change(n.look); if (!shows(MENU[tab])) tab = 'head'; clearTimeout(timer); fill(); }
  async function copyOut() {
    const text = JSON.stringify({ name: npc.name, look: npc.look }); let done = false;
    try { await navigator.clipboard.writeText(text); done = true; } catch { const t = h('textarea', { value: text }); panel.append(t); t.select(); done = document.execCommand('copy'); t.remove(); copy.focus(); }   // (the old way, where the new one isn't allowed)
    copy.textContent = done ? 'Copied!' : "Can't Copy";
    setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  }

  let flaps = [], lenses = [], alphabet = [];   // the buttons for a shirt's top button, or a jacket: closed, open
  const tiles = new Map(), prints = new Map(), insides = new Map(), dots = new Map();   // on the open tab: each choice's button and picture, the same for a t-shirt's designs and for the one under an open top, and each colour's buttons
  const tile = (into, id, name, choose) => { const image = h('canvas', { width: 176, height: 176, 'aria-hidden': 'true' }), button = h('button', { type: 'button', onclick: () => choose(id) }, image, h('span', {}, name)); into.set(id, { button, image }); return button; };
  function fill() {
    const m = menu(); tiles.clear(); prints.clear(); insides.clear(); dots.clear(); body.replaceChildren(); body.scrollTop = 0; title.textContent = m.name; body.setAttribute('aria-labelledby', 'cc-' + tab);
    for (const b of tabs.children) { const now = b.id === 'cc-' + tab; b.setAttribute('aria-selected', now); b.tabIndex = now ? 0 : -1; b.hidden = !shows(MENU[b.id.slice(3)]); }
    for (const b of bodies) b.setAttribute('aria-pressed', b.dataset.body === look.body);
    if (m.many) body.append(h('p', {}, look.body === 'female' && m.key === 'piercings' ? 'One Pair Of Earrings, And As Many Others As You Like.' : 'Wear As Many As You Like.'));
    if (m.list) body.append(h('div', { class: 'cc-grid' }, choices(m.list).map((id) => tile(tiles, id, look.body === 'female' && m.list[id].hers || m.list[id].name, pick))));
    if (m.key === 'top' && wearing(TOPS, 'top').logos) body.append(h('h2', {}, 'Design'), h('div', { class: 'cc-grid', role: 'group', 'aria-label': 'Design' }, Object.keys(LOGOS).map((id) => tile(prints, id, LOGOS[id].name, print))));
    flaps = m.key === 'top' && wearing(TOPS, 'top').opens ? Object.entries(wearing(TOPS, 'top').opens).map(([name, how]) => [how, h('button', { type: 'button', onclick: () => { change({ ...look, unbuttoned: how }); again(); flaps.find(([w]) => w === how)[1].focus({ preventScroll: true }); } }, name)]) : [];
    if (flaps.length) body.append(h('h2', {}, 'Front'), h('div', { class: 'cc-bodies cc-flaps', role: 'group', 'aria-label': 'Front' }, flaps.map(([, b]) => b)));
    if (m.key === 'top' && ajar()) body.append(h('h2', {}, 'T-Shirt Underneath'), h('div', { class: 'cc-grid', role: 'group', 'aria-label': 'T-Shirt Underneath' }, ['plain', ...Object.keys(LOGOS)].map((id) => tile(insides, id, LOGOS[id]?.name || 'Plain', line))));
    lenses = casting && m.key === 'glasses' && look.glasses !== 'none' ? [['Clear', false], ['Tinted', true]].map(([name, how]) => [how, h('button', { type: 'button', onclick: () => { change({ ...look, tinted: how }); again(); lenses.find(([w]) => w === how)[1].focus({ preventScroll: true }); } }, name)]) : [];
    if (lenses.length) body.append(h('h2', {}, 'Lenses'), h('div', { class: 'cc-bodies cc-flaps', role: 'group', 'aria-label': 'Lenses' }, lenses.map(([, b]) => b)));
    alphabet = lettering(m) ? [undefined, ...Object.keys(LETTERS)].map((id) => [id, h('button', { type: 'button', 'aria-label': id ? 'Letter ' + id : 'No letter', onclick: () => initial(id) })]) : [];   // a baseball hat's letter, or a crewneck's: one, or none
    for (const [id, b] of alphabet) if (id) { const w = LETTERS[id][0]; b.innerHTML = `<svg viewBox="${w / 2 - 4.2} -1.2 8.4 8.4" aria-hidden="true"><path d="${letterPath(id)}"/></svg>`; } else b.textContent = 'None';
    if (alphabet.length) body.append(h('h2', {}, 'Letter On The Front'), h('div', { class: 'cc-letters', role: 'group', 'aria-label': 'Letter On The Front' }, alphabet.map(([, b]) => b)));
    const dyes = colors(m);
    for (const c of dyes) {
      const [, base] = COLORS[c], list = casting && c === 'hair' ? [...base, 0x9a96a8, 0xd9d6e2] : base, name = titled(m, c), row = list.map((hex) => [hex, h('button', { type: 'button', class: 'cc-dot', style: 'background:' + css(hex), title: css(hex), 'aria-label': `${name} ${css(hex)}`, onclick: () => dye(c, hex) })]);
      const own = h('input', { type: 'color', title: 'Pick Any Color', 'aria-label': name + ': pick any color', oninput: () => dye(c, parseInt(own.value.slice(1), 16)) });
      dots.set(c, { row, own }); if (m.list || dyes.length > 1) body.append(h('h2', {}, m.list && dyes.length < 2 ? 'Color' : name));
      body.append(h('div', { class: 'cc-dots' }, row.map(([, b]) => b), h('label', { class: 'cc-any' }, own)));
    }
    mark(); draw();
  }
  const wearing = (list, key) => list[look[key]], named = (thing) => look.body === 'female' && thing.hers || thing.name;
  const ajar = () => undone(wearing(TOPS, 'top'), look.unbuttoned);   // whether a t-shirt shows under the top
  const lettering = (m) => m.key === 'hat' ? wearing(HATS, 'hat').brim && 'letter' : m.key === 'top' && wearing(TOPS, 'top').lettered && 'initial';   // which letter the open tab is for, if it is
  const SHOWN = {   // colours that are only offered for what's being worn
    band: () => wearing(HAIR, 'hair').band, extra: () => look.hat !== 'none', brim: () => wearing(HATS, 'hat').brim, letter: () => wearing(HATS, 'hat').brim && look.letter, letterEdge: () => wearing(HATS, 'hat').brim && look.letter, initialEdge: () => wearing(TOPS, 'top').lettered && look.initial, hatband: () => wearing(HATS, 'hat').trim, dress: () => wearing(TOPS, 'top').dress, shirt: () => !wearing(TOPS, 'top').dress, stripe: () => wearing(TOPS, 'top').trim && (!wearing(TOPS, 'top').lettered || look.initial), under: () => wearing(TOPS, 'top').under || ajar(), lens: () => look.glasses !== 'none' && shaded(look), print: () => ajar() && look.inside !== 'plain', lines: () => wearing(TOPS, 'top').argyle || wearing(TOPS, 'top').plaid, buttons: () => wearing(TOPS, 'top').buttons, socks: () => !wearing(SHOES, 'footwear').bare, laces: () => wearing(SHOES, 'footwear').laces,
    tie: (m) => m.key !== 'top' && look.accessories.some((a) => EXTRAS[a].neck), side: () => wearing(BOTTOMS, 'bottom').side, checks: () => wearing(BOTTOMS, 'bottom').pressed?.plaid, spikes: () => look.accessories.includes('bracelets'),
  };
  const colors = (m) => (m.colors || []).filter((c) => (!job || job.dye || c !== 'hair') && (!SHOWN[c] || SHOWN[c](m)));
  const titled = (m, c) => m.names?.[c] || casting && { shirt: () => named(wearing(TOPS, 'top')), stripe: () => wearing(TOPS, 'top').logos ? LOGOS[look.logo].name : wearing(TOPS, 'top').trim, print: () => LOGOS[look.inside]?.name, lines: () => wearing(TOPS, 'top').plaid && 'Thin Lines', side: () => typeof wearing(BOTTOMS, 'bottom').side === 'string' && wearing(BOTTOMS, 'bottom').side, hatband: () => wearing(HATS, 'hat').trim, extra: () => wearing(HATS, 'hat').name, pants: () => named(wearing(BOTTOMS, 'bottom')), shoes: () => wearing(SHOES, 'footwear').name }[c]?.() || COLORS[c][0];   // what a colour is called
  const offer = (m) => colors(m).map((c) => titled(m, c)).join() + (m.key === 'top' ? [Object.keys(wearing(TOPS, 'top').opens || {}), ajar(), !!wearing(TOPS, 'top').logos, lettering(m)].join() : m.key === 'glasses' ? look.glasses !== 'none' : '');
  function mark() {   // shows which choices he has on now
    const m = menu(); for (const c in COLORS) panel.style.setProperty('--' + c, css(look.colors[look.body === 'female' && c === 'metal' ? 'earrings' : c]));
    for (const [id, { button }] of tiles) button.setAttribute('aria-pressed', m.many ? look[m.key].includes(id) : look[m.key] === id);
    for (const [id, { button }] of prints) button.setAttribute('aria-pressed', look.logo === id);
    for (const [id, { button }] of insides) button.setAttribute('aria-pressed', look.inside === id);
    for (const [id, b] of alphabet) b.setAttribute('aria-pressed', look[lettering(m)] === id);
    for (const [how, b] of lenses) b.setAttribute('aria-pressed', shaded(look) === how);
    for (const [how, b] of flaps) b.setAttribute('aria-pressed', fastened(wearing(TOPS, 'top'), look.unbuttoned) === how);
    for (const [c, { row, own }] of dots) {
      const now = look.colors[c]; let found = false;
      for (const [hex, b] of row) { b.setAttribute('aria-pressed', hex === now); found ||= hex === now; }
      own.value = css(now); own.parentNode.classList.toggle('on', !found);
    }
  }
  function draw() {   // each choice as it would look on this character, with nothing in the way
    const m = menu();
    for (const [id, { image }] of tiles) portrait(image, { ...look, ...m.wear, ...(['nose', 'eyes', 'brows'].includes(m.key) && { glasses: 'none' }), ...(m.key === 'nose' && { piercings: [] }), ...(m.key === 'brows' && { piercings: [], hair: 'ponytail' }), [m.key]: m.many ? [id] : id }, m.views?.[id] || m.view);
    for (const [id, { image }] of prints) portrait(image, { ...look, logo: id, accessories: [] }, [0, 1.5, 1.04]);
    for (const [id, { image }] of insides) portrait(image, { ...look, inside: id, accessories: [] }, [0, 1.5, 1.04]);
  }
  function change(next) {
    look = next; player.setLook(look); mark(); clearTimeout(timer); timer = setTimeout(draw, 90);
    if (job) return;   // (it isn't his yet)
    if (npc) { npc.look = look; keepCrew(); return; }
    try { localStorage.setItem(KEY, JSON.stringify(look)); } catch {}
  }
  function dye(c, hex) {
    const colors = { ...look.colors, [c]: hex };
    for (const edge in EDGED) if (EDGED[edge] === c && colors[edge] === edgeFor(look.colors[c])) colors[edge] = edgeFor(hex);   // (an outline goes on suiting its letter until it's given a colour of its own)
    change({ ...look, colors });
  }
  function pick(id) {
    const { key, many, body: low, list } = MENU[tab]; close = !low || list[id].on === 'head';   // near for the face and head, and back for the rest of them
    const before = offer(menu());
    if (many) change({ ...look, [key]: look[key].includes(id) ? look[key].filter((a) => a !== id) : oneEach([...look[key], id], look.body) });
    else change({ ...look, ...(key === 'bottom' && TOPS[look.top].dress && { top: 'tee' }), [key]: id });   // (a dress has no other bottom)
    if (offer(menu()) !== before) { const at = body.scrollTop; fill(); body.scrollTop = at; tiles.get(id).button.focus({ preventScroll: true }); }   // other colours to offer
  }
  function again() { const at = body.scrollTop; fill(); body.scrollTop = at; }   // the menu, with whatever it now has on it
  function initial(id) { change({ ...look, [lettering(MENU[tab])]: id }); again(); alphabet.find(([a]) => a === id)[1].focus({ preventScroll: true }); }   // the letter on a baseball hat or a crewneck, in place of any other
  function line(id) { close = false; change({ ...look, inside: id }); again(); insides.get(id).button.focus({ preventScroll: true }); }   // the t-shirt under an open top
  function print(id) { close = false; change({ ...look, logo: id }); again(); prints.get(id).button.focus({ preventScroll: true }); }   // a t-shirt's design (whose colour is named after it)
  function become(body) {   // the other body, as it was last left
    if (body === look.body) return;
    if (npc) { if (!suits(MENU[tab], body)) tab = 'head'; change(bare({ ...BODIES[body][1], colors: look.colors })); clearTimeout(timer); fill(); return; }
    const before = look, last = saved(OTHER), next = last?.body === body ? last : clear(tidy(BODIES[body][1]));
    try { localStorage.setItem(OTHER, JSON.stringify(before)); } catch {}
    if (!suits(MENU[tab], body)) tab = 'head';
    change(next); clearTimeout(timer); fill();
  }
  function chance(body) {
    const next = { body, colors: Object.fromEntries(Object.keys(COLORS).map((c) => [c, any(COLORS[c][1])])) };
    for (const { key, many, seldom, list } of LISTS) { const ids = offered(list, body).filter((id) => casting || !list[id].extra); next[key] = seldom && Math.random() < .5 ? 'none' : many ? [any(ids), any(ids)].slice(0, Math.floor(Math.random() * 3)) : any(ids); }
    if (!['shirt', 'pinstripe', 'plaid', 'jacket', 'suit'].includes(next.top)) next.accessories = next.accessories.filter((a) => !EXTRAS[a].neck);   // by chance, a tie or a bow tie only comes with these (it can still be put on with any top)
    while (BOTTOMS[next.bottom].side && next.colors.side === next.colors.pants) next.colors.side = any(COLORS.side[1]);   // (or its stripes wouldn't show)
    if (Math.random() < .5) next.colors.brim = next.colors.extra;
    for (const edge in EDGED) if (Math.random() < .5 || next.colors[edge] === next.colors[EDGED[edge]]) delete next.colors[edge];   // (then it's one that suits the letter)
    if (casting && Math.random() < .6) next.letter = any(Object.keys(LETTERS));
    if (casting && Math.random() < .6) next.initial = any(Object.keys(LETTERS));
    if (casting && Math.random() < .3) next.tinted = true;
    if (casting) { next.unbuttoned = Math.random() < .5 && any([true, 'all']); next.logo = any(Object.keys(LOGOS)); next.inside = any(['plain', ...Object.keys(LOGOS)]); }
    return tidy(next);
  }
  function randomize() {
    const next = chance(look.body);
    if (job) {   // at the barber's, only what's being paid for
      const some = { ...look, colors: { ...look.colors } };
      for (const m of job.tabs.map((id) => MENU[id]).filter(shows)) { if (m.key) some[m.key] = next[m.key]; for (const c of m.colors || []) if (job.dye || c !== 'hair') some.colors[c] = next.colors[c]; }
      change(some); fill(); return;
    }
    change(npc ? bare(next) : { ...next, top: look.top, logo: look.logo, bottom: look.bottom, footwear: look.footwear, hat: look.hat, accessories: look.accessories }); if (npc || tab === 'hair') fill();
  }
  function open(designing = false, work = null) {   // designing: NPCs, and not the player. work: a job at the barber's
    if (on) return;
    job = work; before = look; panel.classList.toggle('barber', !!job); sexes.hidden = !!job; back.hidden = !job; done.textContent = job ? 'Finished' : 'Done';
    on = true; fresh = false; casting = designing; spin = aim = time = 0; tab = job ? job.tabs[0] : 'head'; close = !!job; keys.clear(); player.mouse(false, false); player.sit(true);
    heading.textContent = job ? job.title : designing ? 'NPC Designer' : 'Who Are You?'; panel.setAttribute('aria-label', job ? job.title : designing ? 'NPC Designer' : 'Create Your Character'); cast.hidden = copy.hidden = !designing;
    document.body.classList.add('creating'); panel.hidden = false;
    if (designing) { mine = look; crew = savedCrew(); meet(crew[crew.length - 1] || stranger()); } else fill();
    [...tabs.children].find((b) => !b.hidden).focus({ preventScroll: true });
  }
  function leave(finished = false) {
    if (!on) return;
    if (job) { const same = JSON.stringify(look) === JSON.stringify(before); if (!finished || !same && !job.pay()) look = before; job = null; }   // (nothing's charged for nothing)
    on = false; drag = null; keys.clear(); clearTimeout(timer); document.activeElement?.blur(); player.sit(false);
    document.body.classList.remove('creating'); panel.hidden = true; calm(); if (npc) { npc = null; look = mine; casting = false; }
    change(look); clearTimeout(timer);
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
