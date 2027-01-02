// ---------- The Draw page of the Graffiti Maker ----------
// White paper to paint on by hand, with brushes (brushes.js), a few shapes and a color wheel. Only the paint counts: the paper isn't there on a wall, or in a saved picture.
import { PAPER, BRUSHES, MOST, stroke, steadied, drawing, tidyDrawing } from './brushes.js';
import { h, btn } from './ui.js';

const KEY = 'urban.drawing.v1', SHAPES = { free: 'Freehand', line: 'Line', circle: 'Circle', box: 'Box' }, STEADY = { off: ['Off', 0], some: ['Some', 26], lots: ['Lots', 60] }, KEPT = 8, WHEEL = 190;
const hsv = (a, s, v) => { const f = (n) => { const k = (n + a * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return '#' + [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join(''); };
const back = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [d ? ((v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6 + 1) % 1 : 0, v ? d / v : 0, v]; };

export function createPad(cans, { view, redraw }) {
  let list = []; try { list = tidyDrawing(JSON.parse(localStorage.getItem(KEY))) || []; } catch {}
  let layer = null, g = null, undone = [], before = [], brush = 'spray', shape = 'free', steady = 'some', size = 46, color = '#f23a3a', tone = back(color), bricks = false, wiped = null, going = null, hover = null, place = null, menu = null;
  const need = () => { if (!layer) { layer = drawing(list); g = layer.getContext('2d', { willReadFrequently: true }); } };
  const copy = () => { const c = h('canvas', { width: PAPER[0], height: PAPER[1] }); c.getContext('2d').drawImage(layer, 0, 0); return c; };
  const wipe = () => g.clearRect(0, 0, ...PAPER), put = (c) => { wipe(); g.drawImage(c, 0, 0); };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} marks(); redraw(); };
  const note = h('p', { class: 'dp-note', 'aria-live': 'polite' });

  function undo() {
    if (!going && !list.length && wiped) { list = wiped; wiped = null; layer = null; keep(); return; }   // (after Clear, the whole drawing comes back)
    if (going || !list.length) return; need(); undone.push(list.pop()); const was = before.pop(); if (was) put(was); else { layer = null; need(); } keep(); }
  function redo() { const s = undone.pop(); if (going || !s) return; need(); before.push(copy()); if (before.length > KEPT) before.shift(); list.push(s); stroke(g, s)(true); keep(); }
  function clear() { if (going || !list.length) return; need(); wiped = list; list = []; before = []; undone = []; wipe(); keep(); }

  // ---- painting ----
  const spot = (e) => [Math.round((e.clientX - place.x) / place.scale), Math.round((e.clientY - place.y) / place.scale)];
  function outline([a, b], [c, d]) {   // a shape's line, from one corner to the other
    const p = [], to = (x, y) => p.push(Math.round(x), Math.round(y)), run = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14)); for (let i = 0; i <= n; i++) to(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };
    if (shape === 'line') run(a, b, c, d); else if (shape === 'box') { run(a, b, c, b); run(c, b, c, d); run(c, d, a, d); run(a, d, a, b); }
    else for (let i = 0; i <= 72; i++) to((a + c) / 2 + Math.cos(i / 36 * Math.PI) * (c - a) / 2, (b + d) / 2 + Math.sin(i / 36 * Math.PI) * (d - b) / 2);
    return p;
  }
  function down(e) {
    if (!place || e.button !== 0 || going) return; const at = spot(e), m = size; if (at[0] < -m || at[1] < -m || at[0] > PAPER[0] + m || at[1] > PAPER[1] + m) return;
    if (list.length >= MOST.strokes || list.reduce((n, s) => n + s.p.length, 0) > MOST.numbers - 6000) { note.textContent = 'This drawing is full. Put it on a wall, or clear it.'; return; }
    e.preventDefault(); need(); view.setPointerCapture(e.pointerId); before.push(copy()); if (before.length > KEPT) before.shift();
    const s = { b: brush, c: color, s: size, r: Math.floor(Math.random() * 1e6), p: at }; going = { s, from: at, id: e.pointerId, on: stroke(g, s), shaped: shape !== 'free' && brush !== 'fill' };
    if (brush === 'fill') { up(e); return; } if (!going.shaped) going.on(); redraw();
  }
  function move(e) {
    hover = place ? spot(e) : null;
    if (going && e.pointerId === going.id) {
      if (going.shaped) going.to = spot(e);
      else { const { p } = going.s; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = spot(q); if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) >= 3 && p.length < 6000) p.push(x, y); } going.on(); }
    }
    redraw();
  }
  const shaped = () => { put(before[before.length - 1]); going.s.p = outline(going.from, going.to); stroke(g, going.s)(true); };
  function up(e) {
    if (!going || e.pointerId !== going.id) return; const { s, on } = going;
    if (going.shaped) { if (!going.to || Math.hypot(going.to[0] - going.from[0], going.to[1] - going.from[1]) < 4) { going = null; before.pop(); redraw(); return; } shaped(); }
    else if (STEADY[steady][1] && s.b !== 'fill' && s.p.length > 6) { s.p = steadied(s.p, STEADY[steady][1]); put(before[before.length - 1]); stroke(g, s)(true); } else on(true);
    going = null; list.push(s); undone = []; wiped = null; note.textContent = ''; keep();
  }
  view.addEventListener('pointerdown', (e) => { if (menu) down(e); }); view.addEventListener('pointermove', (e) => { if (menu) move(e); });
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', () => { if (!menu) return; hover = null; redraw(); });
  addEventListener('keydown', (e) => { if (!menu || !menu.isConnected || !menu.offsetParent || !(e.ctrlKey || e.metaKey) || e.target.closest?.('input:not([type=range])')) return; if (e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (e.code === 'KeyY') { e.preventDefault(); redo(); } });

  // ---- the menu ----
  let parts = null;
  function marks() {
    if (!parts) return; const { tiles, shapes, steadies, dots, undoes } = parts; for (const [id, b] of steadies) b.setAttribute('aria-pressed', id === steady);
    for (const [id, b] of tiles) b.setAttribute('aria-pressed', id === brush); for (const [id, b] of shapes) b.setAttribute('aria-pressed', id === shape); for (const [hex, b] of dots) b.setAttribute('aria-pressed', hex === color);
    undoes[0].disabled = !list.length && !wiped; undoes[1].disabled = !undone.length; undoes[2].disabled = !list.length; parts.paper.textContent = bricks ? 'White Paper' : 'See It on Bricks'; parts.now.style.background = color; wheel();
  }
  function samples() { for (const [id, , image] of parts.tiles) { const q = image.getContext('2d'); q.clearRect(0, 0, 190, 130); q.fillStyle = id !== 'eraser' && tone[1] < .25 && tone[2] > .75 ? '#84475a' : '#ffffff'; q.fillRect(0, 0, 190, 130); q.save(); if (id === 'fill') { q.fillStyle = color; q.beginPath(); q.ellipse(95, 65, 56, 38, 0, 0, 7); q.fill(); q.lineWidth = 9; q.strokeStyle = '#1a1024'; q.stroke(); } else { if (id === 'eraser') { q.fillStyle = tone[1] < .25 && tone[2] > .75 ? '#84475a' : color; q.fillRect(0, 0, 190, 130); } const s = { b: id === 'eraser' ? 'pen' : id, c: id === 'eraser' ? '#ffffff' : color, s: id === 'mist' ? 52 : 30, r: 4, p: [28, 82, 55, 42, 88, 44, 102, 72, 130, 82, 162, 44] }; stroke(q, s)(true); } q.restore(); } }
  let disc = null, from = '';
  function wheel() {
    const c = parts.wheel, q = c.getContext('2d'), R = WHEEL / 2;
    if (!disc || from !== String(tone[2])) { from = String(tone[2]); disc = new ImageData(WHEEL, WHEEL); for (let y = 0; y < WHEEL; y++) for (let x = 0; x < WHEEL; x++) { const a = x + .5 - R, b = y + .5 - R, far = Math.hypot(a, b) / (R - 3), k = (y * WHEEL + x) * 4; if (far > 1.03) continue; const hex = hsv((Math.atan2(b, a) / 6.28318 + 1) % 1, Math.min(1, far), tone[2]); for (let i = 0; i < 3; i++) disc.data[k + i] = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16); disc.data[k + 3] = 255 * Math.max(0, Math.min(1, (1.015 - far) * 60)); } }
    q.clearRect(0, 0, WHEEL, WHEEL); q.putImageData(disc, 0, 0); const a = tone[0] * 6.28318, far = tone[1] * (R - 3), x = R + Math.cos(a) * far, y = R + Math.sin(a) * far;
    for (const [w, ink] of [[6, '#1a1024'], [2.5, '#ffffff']]) { q.beginPath(); q.arc(x, y, 8, 0, 7); q.lineWidth = w; q.strokeStyle = ink; q.stroke(); }
    parts.bright.value = Math.round(tone[2] * 100);
  }
  let later = 0; const dyed = () => { if (brush === 'eraser') brush = 'spray'; marks(); clearTimeout(later); later = setTimeout(samples, 120); };
  const pick = (t) => { tone = t; color = hsv(...t); dyed(); };
  function build(body) {
    menu = body; const grid = h('div', { class: 'cc-grid gr-grid dp-brushes', role: 'group', 'aria-label': 'Brush' }), tiles = Object.entries(BRUSHES).map(([id, name]) => { const image = h('canvas', { width: 190, height: 130 }), b = h('button', { type: 'button', onclick: () => { brush = id; marks(); } }, image, name); grid.append(b); return [id, b, image]; });
    const shapes = Object.entries(SHAPES).map(([id, name]) => [id, btn(name, () => { shape = id; marks(); })]), steadies = Object.entries(STEADY).map(([id, [name]]) => [id, btn(name, () => { steady = id; marks(); })]), undoes = [btn('Undo', undo), btn('Redo', redo), btn('Clear', clear)], paper = btn('', () => { bricks = !bricks; marks(); redraw(); });
    const wide = h('input', { type: 'range', min: 4, max: 180, value: size, 'aria-label': 'Brush size', oninput: () => { size = +wide.value; redraw(); } }), bright = h('input', { type: 'range', min: 0, max: 100, 'aria-label': 'Brightness', oninput: () => pick([tone[0], tone[1], +bright.value / 100]) });
    const round = h('canvas', { width: WHEEL, height: WHEEL, class: 'dp-wheel', role: 'img', 'aria-label': 'Color wheel' }), turn = (e) => { const r = round.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * 2 - 1, b = (e.clientY - r.top) / r.height * 2 - 1; pick([(Math.atan2(b, a) / 6.28318 + 1) % 1, Math.min(1, Math.hypot(a, b) / .97), tone[2] < .05 ? 1 : tone[2]]); };
    round.addEventListener('pointerdown', (e) => { round.setPointerCapture(e.pointerId); turn(e); }); round.addEventListener('pointermove', (e) => { if (round.hasPointerCapture(e.pointerId)) turn(e); });
    const dots = cans.map((hex) => [hex, h('button', { type: 'button', class: 'cc-dot', style: 'background:' + hex, title: hex, 'aria-label': 'Paint ' + hex, onclick: () => { color = hex; tone = back(hex); dyed(); } })]), now = h('span', { class: 'dp-now' });
    body.append(h('div', { class: 'dp-row' }, undoes), note, h('h2', {}, 'Brush'), grid, h('h2', {}, 'Size'), wide, h('h2', {}, 'Steady Hand'), h('div', { class: 'dp-row', role: 'group', 'aria-label': 'Steady hand' }, steadies.map(([, b]) => b)), h('h2', {}, 'Shape'), h('div', { class: 'dp-row', role: 'group', 'aria-label': 'Shape' }, shapes.map(([, b]) => b)), h('h2', {}, 'Color', now), round, h('label', { class: 'dp-bright' }, 'Brightness', bright), h('div', { class: 'cc-dots' }, dots.map(([, b]) => b)), h('h2', {}, 'Paper'), h('div', { class: 'dp-row' }, paper));
    parts = { tiles, shapes, steadies, undoes, paper, wheel: round, bright, dots, now }; marks(); samples();
  }
  return {
    build, leave() { menu = null; parts = null; hover = null; }, get strokes() { return list; }, get empty() { need(); const d = g.getImageData(0, 0, ...PAPER).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) return false; return true; }, say(t) { note.textContent = t; menu?.scrollTo(0, 0); },
    picture() { need(); return copy(); },
    // room: how much of the picture is free, beside the menu, in its own pixels
    show(q, wall, room, edge, sharp) {
      need(); if (going?.shaped && going.to) shaped();
      const scale = Math.min((room[0] - edge * 2) / PAPER[0], (room[1] - edge * 2) / PAPER[1]), x = (room[0] - PAPER[0] * scale) / 2, y = (room[1] - PAPER[1] * scale) / 2, w = PAPER[0] * scale, t = PAPER[1] * scale; place = { x: x / sharp, y: y / sharp, scale: scale / sharp };
      q.drawImage(wall, 0, 0); if (!bricks) { q.fillStyle = '#1a102466'; q.fillRect(x + 7 * sharp, y + 9 * sharp, w, t); q.fillStyle = '#ffffff'; q.fillRect(x, y, w, t); }
      q.drawImage(layer, x, y, w, t); q.lineWidth = 3 * sharp; q.strokeStyle = '#1a1024'; q.strokeRect(x, y, w, t);
      if (hover && brush !== 'fill') for (const [wide, ink] of [[3, '#ffffff'], [1.3, '#1a1024']]) { q.beginPath(); q.arc(x + hover[0] * scale, y + hover[1] * scale, Math.max(2, size / 2 * scale), 0, 7); q.lineWidth = wide * sharp; q.strokeStyle = ink; q.stroke(); }
    },
  };
}
