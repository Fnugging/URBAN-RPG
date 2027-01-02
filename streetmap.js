// ---------- Street map ----------
// The map on the phone (see phone.js): the streets seen from above with their names, and an arrow where the player is. It's drawn from the map being played
// (roads, sidewalks and buildings from what's solid of them), so it's right whatever is built, and a street's name comes from the signs on its corners.
// It opens on the player, can be dragged about, and the wheel zooms. Pointing at a business, a wall or a station says what it is.
import { MODELS } from './models.js';
import { solidOf } from './solid.js';
import { glyphs } from './shapes.js';

const C = { ink: '#1a1024', ground: '#d8ab7c', road: '#53467c', dash: '#ffc24d', walk: '#a9b4dc', wall: '#a03a3c', subway: '#35c46a', plate: '#006446', letters: '#ffe9bd', brick: '#c65a34', empty: '#ffd021', awning: '#e0383e' };
const ROOFS = { brownstone: '#b8433a', brownstoneMirrored: '#b8433a', roundBrownstone: '#8a5a40', roundBrownstoneMirrored: '#8a5a40', yellowBrownstone: '#e2c67e', yellowBrownstoneMirrored: '#e2c67e', townhouse: '#d0744c', townhouseMirrored: '#d0744c', rowhouse: '#e0383e',   // much the colour each building looks in the dusk light
  clapboard: '#4c7296', walkup: '#a33434', tenement: '#c9503c', redcorner: '#a8283a', pharmacy: '#b8383a', greentrim: '#e6dcc0', reddoor: '#96423a', creamcorner: '#d8c4a0', pinkcorner: '#d8857e', roundcorner: '#9c8878', rosewalkup: '#a8605a', redwalkup: '#d84a3c', maroonflats: '#a4503e', archdoor: '#a8725a', firehouse: '#c8404a', blackcap: '#9c3038', ovalcorner: '#e6c390', stripecorner: '#a8483c', redlofts: '#b8403a', grayflats: '#b4aa9c', greencrown: '#4c9c80', plainbrick: '#884040', navyloft: '#d89a48', littlered: '#b8443e', stripedshop: '#8c4444', whiteflats: '#ece0cc', brickflats: '#a4403e', grandflats: '#b0303c', tanloft: '#b8834e', balconyflats: '#b84a3c', garage: '#b8303a', orangeflats: '#d86a3c', redflats: '#c03a38', cornerflats: '#b03a3c', loft: { 1: '#b8443a', 2: '#ead9c0' }, shopflats: { 1: '#c4553c', 2: '#dd9a5c', 3: '#7c3a40' } };
// What a place is called when it's pointed at, and its kind, which picks the colors (.sm-tip in phone.css): food, goods (clothes and furniture), ink (tattoos and piercings), home, station (with 'end' after it at the end of the line), or none of those.
// A building with two businesses has the one on its left first, and each half says its own; `seed` decides which those are. A building that isn't here has no business, and says nothing, but for the player's home.
// Shops that can be walked into but have no business yet get a yellow shop symbol, until they're named here. Where only one of a building's two is taken, the other is null: [null, ['Shoes', 'goods']].
const PLACES = { clapboard: [['HOME', 'home']], walkup: [['Bodega', 'food']], tenement: [['Coffee Shop', 'food']], pharmacy: [['Pharmacy']], creamcorner: [['Grocery', 'food']], cornerflats: [['Butcher', 'food']],
  shopflats: { 1: [null, ['Noodles', 'food']], 2: [['Pizza', 'food'], ['Flowers']], 3: [['Barber'], null] }, subway: [['Carp Street Uptown', 'station']], subwayPaved: [['Carp Street Terminus', 'station', 'end']], garage: [['Recycling Depot']], alleyWall: [['Brick wall']] };
const placesOf = (o) => { const p = PLACES[o.type]; return (Array.isArray(p) ? p : p?.[o.seed]) || []; };
const within = (p, x, z) => p.reduce((odd, [ax, az], i) => { const [bx, bz] = p[(i || p.length) - 1]; return (az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax ? !odd : odd; }, false);
const ROAD = 4.6, MARGIN = 4, WORDS = { ST: 'STREET', PL: 'PLACE', AVE: 'AVENUE', RD: 'ROAD' };   // ROAD: half how wide a road is drawn
const fullName = (sign) => sign.replace(/\w+$/, (w) => WORDS[w] || w);

export function createStreetMap({ h }, items, player) {
  const canvas = h('canvas'), you = h('div', { class: 'sm-you' }), sheet = h('div', { class: 'sm-sheet' }, canvas, you), tip = h('div', { class: 'sm-tip', role: 'tooltip', hidden: true }), el = h('div', { class: 'street-map' }, sheet, tip), mid = { x: 0, z: 0 };   // mid: what's in the middle of the screen
  let zoom = 0, grow = 1, held = null, plan = null;   // zoom: 1 shows all of it (0: not chosen yet). grow: how much bigger the city is than a neighborhood, which is what it opens on
  you.innerHTML = '<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="M0-12 9.500 9.500 0 4.500-9.500 9.500z"/></svg>';
  const view = { x: 0, z: 0, w: 1, d: 1, k: 1 };   // the world's corner at the top left, how much of it is shown, and pixels to the metre

  // the four corners of a box in the world, from the shape a model is solid in
  const corners = (o, [x0, x1, z0, z1, , , , frame]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => {
    for (const f of [frame, { x: o.x, z: o.z, turn: o.yaw * Math.PI / 180 }]) if (f) { const c = Math.cos(f.turn), s = Math.sin(f.turn); [x, z] = [f.x + x * c + z * s, f.z - x * s + z * c]; }
    return [x, z];
  });
  const part = (o, enough) => solidOf(MODELS[o.type], o.seed).filter(enough).map((b) => corners(o, b));
  function survey() {
    const things = items().filter((o) => !o.points && MODELS[o.type]), roads = items().filter((o) => o.type === 'road').map((o) => ({ points: o.points, plain: o.plain }));
    const buildings = things.filter((o) => MODELS[o.type].category === 'Buildings').map((o) => ({ o, at: part(o, ([x0, x1, z0, z1, top]) => top > 3 && Math.min(x1 - x0, z1 - z0) > 1.5), color: (typeof ROOFS[o.type] === 'object' ? ROOFS[o.type][o.seed] : ROOFS[o.type]) || C.brick }));
    const walks = things.filter((o) => /^sidewalk|^subwayLot/.test(o.type)).flatMap((o) => part(o, () => true)), walls = things.filter((o) => o.type === 'alleyWall').flatMap((o) => part(o, () => true));
    const subways = things.flatMap((o) => (solidOf(MODELS[o.type], o.seed).pits || []).map((b) => corners(o, b)));   // the entrances, each as big as its railings go round
    // where roads cross. Each is cut there, so that its name can go on its longest stretch
    const legs = roads.map((r) => r.points.slice(1).map((p, i) => [r.points[i], p])), cross = [];
    legs.forEach((a, i) => legs.forEach((b, j) => { if (i !== j) for (const [p, q] of a) for (const [r, s] of b) {
      const dx = q[0] - p[0], dz = q[1] - p[1], ex = s[0] - r[0], ez = s[1] - r[1], n = dx * ez - dz * ex; if (Math.abs(n) < 1e-6) continue;
      const t = ((r[0] - p[0]) * ez - (r[1] - p[1]) * ex) / n, u = ((r[0] - p[0]) * dz - (r[1] - p[1]) * dx) / n; if (t >= 0 && t < 1 && u >= 0 && u < 1) cross.push({ road: i, x: p[0] + dx * t, z: p[1] + dz * t });
    } }));
    const bends = legs.flatMap((l, i) => [l[0][0], l[l.length - 1][1]].filter(([x, z]) => roads.some((r, j) => j > i && [r.points[0], r.points[r.points.length - 1]].some((p) => Math.hypot(p[0] - x, p[1] - z) < .5))));   // where one street turns into another
    const all = [...buildings.flatMap((b) => b.at), ...walks, ...walls].flat(); for (const c of cross) all.push([c.x - 9, c.z - 9], [c.x + 9, c.z + 9]);
    if (!all.length) for (const r of roads) all.push(...r.points); if (!all.length) all.push([-40, -40], [40, 40]);
    const xs = all.map((p) => p[0]), zs = all.map((p) => p[1]), x = Math.min(...xs) - MARGIN, z = Math.min(...zs) - MARGIN;
    Object.assign(view, { x, z, w: Math.max(...xs) + MARGIN - x, d: Math.max(...zs) + MARGIN - z });
    // a sign's plates point along the streets they name: each names the nearest road that runs that way
    const names = new Map();
    for (const o of things) for (const [name, turn] of Object.entries(MODELS[o.type].names || {}).map(([k, v]) => [v, k === 'along' ? 0 : Math.PI / 2])) {
      const a = o.yaw * Math.PI / 180 + turn, ux = Math.cos(a), uz = -Math.sin(a); let best = -1, near = 20;
      legs.forEach((l, i) => { for (const [p, q] of l) { const dx = q[0] - p[0], dz = q[1] - p[1], n = Math.hypot(dx, dz); if (Math.abs(dx * ux + dz * uz) / n < .8) continue; const t = Math.max(0, Math.min(1, ((o.x - p[0]) * dx + (o.z - p[1]) * dz) / n / n)), d = Math.hypot(p[0] + dx * t - o.x, p[1] + dz * t - o.z); if (d < near) { near = d; best = i; } } });
      if (best >= 0) names.set(best, fullName(name));
    }
    const labels = [...names].map(([i, name]) => {
      const line = roads[i].points, a = line[0], b = line[line.length - 1], n = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / n, uz = (b[1] - a[1]) / n;   // (streets run straight)
      let from = 0, to = n;   // only what's on the map
      for (const [p, u, lo, hi] of [[a[0], ux, x, x + view.w], [a[1], uz, z, z + view.d]]) if (Math.abs(u) > 1e-6) { const s = [(lo - p) / u, (hi - p) / u].sort((v, w) => v - w); from = Math.max(from, s[0]); to = Math.min(to, s[1]); }
      const cuts = [from, ...cross.filter((c) => c.road === i).map((c) => (c.x - a[0]) * ux + (c.z - a[1]) * uz).filter((t) => t > from && t < to).sort((v, w) => v - w), to]; const built = buildings.flatMap((b) => b.at.flat()).map((p) => (p[0] - a[0]) * ux + (p[1] - a[1]) * uz), heart = built.length ? built.reduce((m, t) => [Math.min(m[0], t), Math.max(m[1], t)], [1e9, -1e9]).reduce((m, t) => m + t / 2, 0) : n / 2;   // heart: the middle of the neighborhood, along this street
      const turns = (p) => roads.some((r, j) => j !== i && [r.points[0], r.points[r.points.length - 1]].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < .5));   // if it goes on round a bend there
      let best = [from, to], long = 0;
      cuts.slice(1).forEach((t, k) => { const s = [cuts[k] + (k || turns(a) ? 7 : 1), t - (k < cuts.length - 2 || turns(b) ? 7 : 1)]; const more = s[1] - s[0] - long, off = (q) => Math.abs((q[0] + q[1]) / 2 - heart); if (more > .5 || more > -.5 && off(s) < off(best)) { long = s[1] - s[0]; best = s; } });   // its longest stretch, or of several as long, the one nearest the middle
      const mid = (best[0] + best[1]) / 2; let turn = Math.atan2(uz, ux); if (turn >= Math.PI / 2 - .01) turn -= Math.PI; if (turn < -Math.PI / 2 - .01) turn += Math.PI;
      return { name, x: a[0] + ux * mid, z: a[1] + uz * mid, turn, long };
    });
    const spots = [...things.filter((o) => MODELS[o.type].category !== 'Buildings' && PLACES[o.type]).map((o) => ({ o, at: solidOf(MODELS[o.type], o.seed).pits?.map((b) => corners(o, b)) || part(o, () => true) })), ...buildings]
      .flatMap(({ o, at }) => placesOf(o).flatMap((place, i, { length }) => { if (!place) return []; const [name, kind = '', end] = place; return { name, kind, end, at, way: kind === 'station' ? Math.PI - o.yaw * Math.PI / 180 : null, half: length > 1 && corners(o, i ? [0, 99, -99, 99] : [-99, 0, -99, 99]) }; }));   // what can be pointed at. way: which way a station's trains go (on from the foot of its stairs), as an angle on the map
    const empty = buildings.flatMap(({ o }) => {   // where the empty shops' symbols go: just inside their fronts
      const places = placesOf(o), rooms = [...(solidOf(MODELS[o.type], o.seed).home || [])].sort((a, b) => a[0] - b[0]);
      return rooms.filter((r, i) => !places.length || places.length > 1 && !places[i]).map(([x0, x1, , z1]) => corners(o, [(x0 + x1) / 2, x1, z1 - 2.3, z1])[0]);
    });
    return { roads, bends, buildings, walks, walls, subways, labels, spots, empty };
  }

  function settle() {   // puts `mid` in the middle of the screen, or as near as it can without going off the edge
    const w = el.clientWidth / view.k / 2, d = el.clientHeight / view.k / 2, within = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));
    mid.x = within(mid.x, view.x + w, view.x + view.w - w); mid.z = within(mid.z, view.z + d, view.z + view.d - d);
    sheet.style.transform = `translate(${((view.x + w - mid.x) * view.k).toFixed(1)}px,${((view.z + d - mid.z) * view.k).toFixed(1)}px)`;
  }
  // The name of what's under the pointer, above it, or below where there's no room
  let last = null;
  function point(e) {
    last = e && { clientX: e.clientX, clientY: e.clientY }; const r = el.getBoundingClientRect(), W = el.clientWidth, H = el.clientHeight;
    const px = e && (e.clientX - r.left) * W / r.width, py = e && (e.clientY - r.top) * H / r.height, x = mid.x + (px - W / 2) / view.k, z = mid.z + (py - H / 2) / view.k;
    const spot = e && plan && !held && px >= 0 && py >= 0 && px <= W && py <= H && plan.spots.find((s) => (!s.half || within(s.half, x, z)) && s.at.some((p) => within(p, x, z)));
    tip.hidden = !spot; if (!spot) return;
    tip.className = 'sm-tip ' + spot.kind; tip.textContent = spot.name;
    if (spot.end) tip.append(h('i', { class: 'end' }));   // a red circle: the trains go no farther
    else if (spot.way !== null) { const arrow = h('i'), left = Math.cos(spot.way) < -.01; arrow.innerHTML = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 7h10V1l11 9-11 9v-6H2z"/></svg>'; arrow.style.transform = `rotate(${spot.way.toFixed(3)}rad)`; tip[left ? 'prepend' : 'append'](arrow); }
    const w = tip.offsetWidth, d = tip.offsetHeight, top = py - d - 10;
    tip.style.left = Math.max(6, Math.min(W - w - 6, px - w / 2)).toFixed(1) + 'px'; tip.style.top = (top < 6 ? py + 34 : top).toFixed(1) + 'px';
  }
  el.addEventListener('pointermove', (e) => { if (!held) point(e); });
  el.addEventListener('pointerleave', () => point(null));
  el.addEventListener('pointerdown', (e) => { if (held || e.button) return; tip.hidden = true; held = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId); e.preventDefault(); });
  el.addEventListener('pointermove', (e) => { if (held?.id !== e.pointerId) return; mid.x -= (e.clientX - held.x) / view.k; mid.z -= (e.clientY - held.y) / view.k; Object.assign(held, { x: e.clientX, y: e.clientY }); settle(); });
  for (const over of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(over, (e) => { if (held?.id === e.pointerId) { held = null; point(e); } });
  el.addEventListener('wheel', (e) => {   // what's under the cursor stays there
    e.preventDefault(); const r = el.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, x = mid.x + dx / view.k, z = mid.z + dy / view.k;
    zoom = Math.max(1, Math.min(4 * grow, zoom * Math.exp(-e.deltaY * .0015))); draw(); mid.x = x - dx / view.k; mid.z = z - dy / view.k; settle(); if (last) point(e);
  }, { passive: false });
  function draw() {
    if (!plan) { plan = survey(); plan.all = { ...view }; }
    const s = plan, a = s.all, wide = Math.max(1, el.clientWidth), tall = Math.max(1, el.clientHeight), all = Math.min(wide / a.w, tall / a.d); grow = Math.max(1, Math.min(wide / 92, tall / 150) / all); zoom ||= 2.2 * grow;
    const k = view.k = all * zoom;
    view.w = Math.max(a.w, wide / k); view.d = Math.max(a.d, tall / k); view.x = a.x - (view.w - a.w) / 2; view.z = a.z - (view.d - a.d) / 2;   // (it fills the screen, with the streets in the middle)
    const W = view.w * k, H = view.d * k, sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(9e6 / W / H));
    canvas.width = W * sharp; canvas.height = H * sharp; sheet.style.width = W + 'px'; sheet.style.height = H + 'px'; settle();
    const g = canvas.getContext('2d'), ink = Math.max(1.5, k * .5); g.scale(sharp, sharp); g.lineJoin = 'round';
    const X = (x) => (x - view.x) * k, Z = (z) => (z - view.z) * k, trace = (p, shut = true) => { g.beginPath(); p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); if (shut) g.closePath(); };
    const shape = (list, color, line = ink) => { g.strokeStyle = C.ink; g.lineWidth = line * 2; for (const p of list) { trace(p); g.stroke(); } g.fillStyle = color; for (const p of list) { trace(p); g.fill(); } };
    g.fillStyle = C.ground; g.fillRect(0, 0, W, H);
    for (const [wide, color] of [[ROAD * 2 * k + ink * 2, C.ink], [ROAD * 2 * k, C.road]]) { for (const r of s.roads) { g.strokeStyle = color; g.lineWidth = wide; trace(r.points, false); g.stroke(); } g.fillStyle = color; for (const [x, z] of s.bends) { g.beginPath(); g.arc(X(x), Z(z), wide / 2, 0, 7); g.fill(); } }
    shape(s.walks, C.walk); shape(s.walls, C.wall); shape(s.subways, C.subway, ink * .6);
    // the roads' lines, and the crossings clear of them
    g.setLineDash([k * 2.2, k * 2.2]); g.strokeStyle = C.dash; g.lineWidth = Math.max(1, k * .3); for (const r of s.roads) if (!r.plain) { trace(r.points, false); g.stroke(); } g.setLineDash([]);
    for (const b of s.buildings) shape(b.at, b.color);
    // the empty shops: a little shop with a striped awning, on a yellow disc
    for (const [x, z] of s.empty) {
      const r = Math.max(5.5, k * 1.95), bar = (color, x0, y0, w, d) => { g.fillStyle = color; g.fillRect(x0 * r, y0 * r, w * r, d * r); };
      g.save(); g.translate(X(x), Z(z)); g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, r + ink, 0, 7); g.fill(); g.fillStyle = C.empty; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      bar(C.ink, -.56, -.08, 1.12, .66); bar(C.letters, -.42, .06, .42, .3); bar(C.letters, .14, .06, .28, .52);
      bar(C.ink, -.72, -.56, 1.44, .56); for (let i = 0; i < 5; i++) bar(i % 2 ? C.letters : C.awning, -.62 + i * .248, -.46, .248, .36);
      g.restore();
    }
    // the names, on plates like the street signs', all of one size
    const words = s.labels.map((l) => { const rows = glyphs(l.name); return { ...l, rows, wide: rows.reduce((n, r) => n + r[0].length + 1, -1) }; }), u = Math.min(ROAD * 1.6 * k / 8, ...words.map((l) => l.long * k * .92 / (l.wide + 4)));
    for (const { x, z, turn, rows, wide } of words) {
      const w = (wide + 4) * u, tall = 8 * u;
      g.save(); g.translate(X(x), Z(z)); g.rotate(turn);
      for (const [out, color] of [[ink, C.ink], [0, C.letters], [-u * .45, C.plate]]) { g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2 - out, -tall / 2 - out, w + out * 2, tall + out * 2, u); g.fill(); }
      g.fillStyle = C.letters; let at = -wide / 2; for (const r of rows) { r.forEach((row, j) => { for (const run of row.matchAll(/1+/g)) g.fillRect((at + run.index) * u, (j - 2.5) * u, run[0].length * u + .3, u + .3); }); at += r[0].length + 1; }
      g.restore();
    }
  }

  return {
    el, resize: draw,
    open() { plan = null; point(null); const p = player.root.position; mid.x = p.x; mid.z = p.z; draw(); },
    frame() {   // moves the arrow. Off the map, it waits at the edge
      const p = player.root.position, inside = (v, most) => Math.max(10, Math.min(most - 10, v)), x = inside((p.x - view.x) * view.k, view.w * view.k), y = inside((p.z - view.z) * view.k, view.d * view.k);
      you.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(Math.PI - player.root.rotation.y).toFixed(3)}rad)`;
    },
  };
}
