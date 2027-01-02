// The Graffiti Maker: type a word and choose its letters, its cap and its colours, or leave those to chance. It's painted on a brick wall beside the menu.
import { paint, spelled, FONTS, NOZZLES, LONGEST } from './graffitipaint.js';
import { h, btn } from './ui.js';
import { inked } from './inked.js';
import { createPad } from './drawpad.js';

const KEY = 'urban.graffiti.v1';
const KINDS = { bubble: 'Bubble', block: 'Block', line: 'Spray Line' };
const CANS = ['#1a1024', '#ffffff', '#c9c6d6', '#f23a3a', '#ff7a1f', '#ffd42e', '#b4f01e', '#3fd65a', '#2fa8a0', '#8ff0e0', '#4fa8ff', '#3d5cc9', '#6b3fa8', '#ff6fae', '#7a2440'];
const COLORS = { fill: 'Fill', fade: 'Fades Into', line: 'Outline', shine: 'Shine', shadow: 'Shadow', halo: 'Outer Outline' };
const START = { text: 'URBAN', font: 'puffy', nozzle: 'medium', seed: 5, colors: { fill: '#ffd42e', fade: '#ff6fae', line: '#1a1024', shine: '#ffffff', shadow: '#6b3fa8', halo: '#8ff0e0' } };
const WALL = '#84475a';
const any = (list) => list[Math.floor(Math.random() * list.length)];
const light = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04 ? v / 12.9 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const apart = (a, b) => { const [p, q] = [light(a), light(b)]; return (Math.max(p, q) + .05) / (Math.min(p, q) + .05); };   // how well one shows against the other
const has = (list, id) => typeof id === 'string' && Object.hasOwn(list, id);

function saved() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!s || typeof s !== 'object') s = {};
  return {
    text: typeof s.text === 'string' ? spelled(s.text) : START.text, font: has(FONTS, s.font) ? s.font : START.font, nozzle: has(NOZZLES, s.nozzle) ? s.nozzle : START.nozzle, seed: Number.isInteger(s.seed) ? s.seed : START.seed,
    colors: Object.fromEntries(Object.entries(START.colors).map(([k, c]) => [k, /^#[0-9a-f]{6}$/.test(s.colors?.[k]) ? s.colors[k] : c])),
  };
}
// Which colours a font has any use for
const used = ({ kind, fill, shine, deep, halo }) => kind === 'line' ? ['fill'] : ['fill', fill === 'fade' && 'fade', 'line', shine && 'shine', deep && 'shadow', halo && 'halo'].filter(Boolean);

function bricks(g, w, tall, size, only) {   // only: just the gaps between them
  const high = 34 * size, long = 92 * size, gap = 4 * size; let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  if (!only) { g.fillStyle = '#4d2747'; g.fillRect(0, 0, w, tall); }
  for (let y = 0, row = 0; y < tall; y += high, row++) {
    if (only) { g.fillRect(0, y, w, gap); for (let x = -(row % 2) * long / 2; x < w; x += long) g.fillRect(x, y, gap, high); continue; }
    for (let x = -(row % 2) * long / 2; x < w; x += long) {
      const t = r(); g.fillStyle = t < .1 ? '#a05a62' : t < .2 ? '#6f3a52' : t < .55 ? WALL : '#8b4c5c'; g.beginPath(); g.roundRect(x + gap, y + gap, long - gap, high - gap, 4 * size); g.fill();
      g.fillStyle = '#ffb56b1c'; g.fillRect(x + gap * 2, y + gap * 1.5, long - gap * 3, 2.5 * size);
    }
  }
  if (only) return;
  const lamp = g.createRadialGradient(w * .35, -tall * .1, 0, w * .35, -tall * .1, Math.max(w, tall)); lamp.addColorStop(0, '#ffb04a66'); lamp.addColorStop(.45, '#ff8a4a14'); lamp.addColorStop(1, '#1a1048b0'); g.fillStyle = lamp; g.fillRect(0, 0, w, tall);
}

export function createGraffiti(closed, putUp) {   // putUp: takes the design out to the walls (see wallpaint.js)
  const now = saved(); let on = false, kind = FONTS[now.font].kind, drawn = false, soon = 0, later = 0, wall = null;
  const view = h('canvas', { class: 'gr-wall', role: 'img' });
  const word = h('input', { type: 'text', maxLength: LONGEST, placeholder: 'Type a word', 'aria-label': 'Word to paint', spellcheck: false, autocomplete: 'off', oninput: () => {
    const at = word.selectionStart, clean = spelled(word.value); if (clean !== word.value) { word.value = clean; word.setSelectionRange(at, at); }
    now.text = clean; changed();
  }, onkeydown: (e) => { if (e.key === 'Enter') word.blur(); } });
  const kinds = h('div', { class: 'cc-bodies', role: 'group', 'aria-label': 'Kind of letters' }, Object.entries(KINDS).map(([id, name]) => btn(name, () => { if (!drawn && kind === id) return; page(false); if (kind === id) { fill(); changed(); return; } kind = id; now.font = Object.keys(FONTS).find((f) => FONTS[f].kind === id); fill(); changed(); }, { 'data-kind': id })), btn('Draw', () => { if (drawn) return; page(true); fill(); show(1); }, { 'data-kind': 'draw' }));
  const page = (v) => { drawn = v; panel.classList.toggle('gr-drawing', v); view.classList.toggle('gr-paper', v); if (!v) pad.leave(); };   // (between the letters and the drawing paper)
  const body = h('div', { class: 'cc-body' });
  const panel = h('section', { class: 'creator gr-menu', 'aria-label': 'Graffiti Maker' }, h('h1', {}, 'Graffiti Maker'), h('div', { class: 'gr-word' }, word), kinds, body,
    h('div', { class: 'cc-foot gr-foot' }, btn('Randomize', () => { chanceFont(); chanceColors(); }, { class: 'gr-all gr-chance' }), btn('Random Font', chanceFont, { class: 'gr-chance' }), btn('Random Colors', chanceColors, { class: 'gr-chance' }), btn('Save Picture', save), btn('Done', close), btn('Put on a Wall', () => { if (drawn) { if (pad.empty) { pad.say('Draw something first.'); return; } const draw = structuredClone(pad.strokes); close(); putUp({ draw }); return; } if (!now.text.trim()) { word.focus(); return; } close(); putUp({ text: now.text, font: now.font, nozzle: now.nozzle, seed: now.seed, colors: { ...now.colors } }); }, { class: 'cc-done gr-put' })));
  inked(panel);
  const root = h('div', { class: 'gr-room', hidden: true }, view, panel);
  document.body.append(root);
  const pad = createPad(CANS, { view, redraw() { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => { if (drawn) show(1); }); } });

  let tiles = [], dots = [];
  function fill() {   // the menu, for the kind of letters that's chosen
    const at = body.scrollTop; body.textContent = ''; tiles = []; dots = [];
    if (drawn) { pad.build(body); mark(); return; }
    const choices = (list, key, name) => {
      body.append(h('h2', {}, name)); const grid = h('div', { class: 'cc-grid gr-grid', role: 'group', 'aria-label': name }); body.append(grid);
      for (const [id, f] of Object.entries(list)) { const image = h('canvas', { width: 190, height: 130 }), b = h('button', { type: 'button', onclick: () => { now[key] = id; if (key === 'font') { fill(); tiles.find((t) => t.key === 'font' && t.id === id).b.focus({ preventScroll: true }); } changed(); } }, image, f.name); tiles.push({ key, id, image, b }); grid.append(b); }
    };
    choices(Object.fromEntries(Object.entries(FONTS).filter(([, f]) => f.kind === kind)), 'font', 'Font'); if (kind === 'line') choices(NOZZLES, 'nozzle', 'Nozzle');
    for (const c of used(FONTS[now.font])) {
      const name = kind === 'line' ? 'Paint' : COLORS[c], row = CANS.map((hex) => [hex, h('button', { type: 'button', class: 'cc-dot', style: 'background:' + hex, title: hex, 'aria-label': `${name} ${hex}`, onclick: () => dye(c, hex) })]), own = h('input', { type: 'color', title: 'Pick Any Color', 'aria-label': name + ': pick any color', oninput: () => dye(c, own.value) });
      dots.push({ c, row, own }); body.append(h('h2', {}, name), h('div', { class: 'cc-dots' }, row.map(([, b]) => b), h('label', { class: 'cc-any' }, own)));
    }
    mark(); body.scrollTop = at;
  }
  function mark() {
    for (const b of kinds.children) b.setAttribute('aria-pressed', b.dataset.kind === (drawn ? 'draw' : kind));
    for (const { key, id, b } of tiles) b.setAttribute('aria-pressed', now[key] === id);
    for (const { c, row, own } of dots) { let found = false; for (const [hex, b] of row) { b.setAttribute('aria-pressed', hex === now.colors[c]); found ||= hex === now.colors[c]; } own.value = now.colors[c]; own.parentNode.classList.toggle('on', !found); }
  }
  function dye(c, hex) { now.colors = { ...now.colors, [c]: hex }; changed(); }

  // It's painted roughly at once, so that typing never waits, and properly as soon as there's a pause
  function changed() {
    try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {}
    mark(); cancelAnimationFrame(soon); clearTimeout(later); soon = requestAnimationFrame(() => show(.55)); later = setTimeout(() => { show(1); samples(); }, 180);
  }
  function samples() {
    if (!on || drawn) return; const some = now.text.replace(/ /g, '').slice(0, 2) || 'AB';
    for (const { key, id, image } of tiles) { const g = image.getContext('2d'); g.clearRect(0, 0, 190, 130); g.drawImage(paint(some, { ...now, [key]: id, plain: true }, 190, 130), 0, 0); }
  }
  function show(fine) {
    if (!on) return;
    const sharp = Math.max(1.35, Math.min(2, devicePixelRatio || 1)), w = Math.round(innerWidth * sharp), tall = Math.round(innerHeight * sharp), r = panel.getBoundingClientRect(), side = r.width < innerWidth * .8;
    if (!wall || wall.width !== w || wall.height !== tall) { wall = h('canvas', { width: w, height: tall }); bricks(wall.getContext('2d'), w, tall, sharp); view.width = w; view.height = tall; }
    const room = [(side ? r.left : innerWidth) * sharp, (side ? innerHeight : r.top) * sharp], edge = Math.min(...room) * .05, pw = Math.round((room[0] - edge * 2) * fine), ph = Math.round((room[1] - edge * 2) * fine);
    if (pw < 20 || ph < 20) return;
    if (drawn) { pad.show(view.getContext('2d'), wall, room, edge, sharp); view.setAttribute('aria-label', 'Drawing paper'); return; }
    const art = paint(now.text, now, pw, ph, 46 * sharp * fine);
    const g = view.getContext('2d'); g.drawImage(wall, 0, 0); g.drawImage(art, edge, edge, pw / fine, ph / fine);
    view.setAttribute('aria-label', now.text.trim() ? `${now.text.trim()}, painted in ${FONTS[now.font].name}` : 'An empty wall');
  }

  // ---- leaving it to chance ----
  function chanceFont() {
    const was = now.font; do now.font = any(Object.keys(FONTS)); while (now.font === was);
    now.nozzle = any(Object.keys(NOZZLES)); now.seed = Math.floor(Math.random() * 1e6); kind = FONTS[now.font].kind; fill(); changed();
  }
  function chanceColors() {
    const from = (good) => { const list = CANS.filter(good); return any(list.length ? list : CANS); }, was = now.colors.fill, font = FONTS[now.font];
    if (font.kind === 'line') { now.colors = { ...now.colors, fill: from((c) => c !== was && apart(c, WALL) > 2) }; changed(); return; }
    const fill = from((c) => c !== was && c !== '#1a1024'), fade = from((c) => c !== fill && c !== '#1a1024' && apart(c, fill) < 4.5), line = Math.random() < .55 && apart(fill, '#1a1024') > 3.5 ? '#1a1024' : from((c) => apart(c, fill) > 2.8 && (font.fill !== 'fade' || apart(c, fade) > 2));
    now.colors = { fill, fade, line, shine: Math.random() < .8 || fill === '#ffffff' ? '#ffffff' : '#ffd42e', shadow: from((c) => c !== line && c !== fill && apart(c, line) > 1.4), halo: from((c) => c !== fill && apart(c, line) > 2.5) }; changed();
  }

  function save() {   // just the paint, with nothing behind it, cut close
    if (drawn) { if (pad.empty) { pad.say('Draw something first.'); return; } } else if (!now.text.trim()) { word.focus(); return; }
    const art = drawn ? pad.picture() : paint(now.text, now, 2400, 1200, 90), { width, height } = art, { data } = art.getContext('2d').getImageData(0, 0, width, height); let a = width, b = height, c = 0, d = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 8) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    const cut = h('canvas', { width: c - a + 1, height: d - b + 1 }); cut.getContext('2d').drawImage(art, -a, -b);
    cut.toBlob((file) => { const link = h('a', { href: URL.createObjectURL(file), download: `graffiti-${drawn ? 'drawing' : now.text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'word'}.png` }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 9000); });
  }
  function open() { if (on) return; on = true; root.hidden = false; document.body.classList.add('creating'); word.value = now.text; fill(); show(1); setTimeout(samples, 30); if (!drawn) { word.focus({ preventScroll: true }); word.select(); } }
  function close() { if (!on) return; on = false; root.hidden = true; clearTimeout(later); document.body.classList.remove('creating'); document.activeElement?.blur(); closed(); }
  addEventListener('keydown', (e) => { if (on && e.code === 'Escape') { e.preventDefault(); close(); } });
  addEventListener('resize', () => { if (on) { clearTimeout(later); later = setTimeout(() => { show(1); samples(); }, 120); } });
  return { open, get on() { return on; } };
}
