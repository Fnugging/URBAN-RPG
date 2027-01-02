// ---------- Drawing tools for models ----------
// Chunky coloured shapes with thick dark outlines, joined into one geometry: what gives everything in the city the same look.
import * as THREE from './vendor/three.module.js';

export const INK = 0x1c1030;                                // the outlines
export const IRON = 0x40396e, IRON_LIGHT = 0x675fa3;        // wrought iron: fences, lamps, drains
export const PAVEMENT = .26;                                // how high the pavement stands over the road

const UNITS = new Map();   // boxes 1 m wide, by how many pieces they're cut into

// half: nothing's outline goes past x = -half or half, so that pieces can join there. bend(v): moves every corner, after all else.
export function shapes({ half = Infinity, bend } = {}) {
  let pos = new Float32Array(9e4), col = new Float32Array(9e4), glow = new Float32Array(3e4), count = 0;   // (each doubles in size when it's full)
  const v = new THREE.Vector3(), c = new THREE.Color();
  const room = (n) => { while (count + n > glow.length) [pos, col, glow] = [pos, col, glow].map((a) => { const b = new Float32Array(a.length * 2); b.set(a); return b; }); };

  // Everything goes through here: moved into place by m, then bent.
  // ink: how thick its outline is, in metres. The outline is the same shape a size larger and inside out, so only what shows round the edges
  // is seen. Over 0: the shape is fixed to something behind it, so its outline lies just in front of that. Under 0: it stands free. 0: none.
  function put(p, hex, m, clamp) {
    c.setHex(hex); room(p.length / 3);
    const { r, g, b } = c, lit = hex === INK || !kit.light ? kit.piece * -.01 : kit.light, e = m && m.elements, cut = clamp && !kit.proud;
    for (let i = 0; i < p.length; i += 3) {
      let x = p[i], y = p[i + 1], z = p[i + 2];
      if (e) { const a = x, b = y, d = z; x = e[0] * a + e[4] * b + e[8] * d + e[12]; y = e[1] * a + e[5] * b + e[9] * d + e[13]; z = e[2] * a + e[6] * b + e[10] * d + e[14]; }
      if (cut) x = Math.max(-half, Math.min(half, x));   // (no outline between two joined pieces)
      if (bend) { v.set(x, y, z); bend(v); x = v.x; y = v.y; z = v.z; }
      const k = count * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = r; col[k + 1] = g; col[k + 2] = b; glow[count++] = lit;
    }
  }
  // cuts triangles up until none is wider than kit.fine, so that `bend` can curve them. (By their edges, so that the ones side by side still meet)
  function fine(p) {
    const out = [], todo = []; for (let i = 0; i < p.length; i += 9) todo.push(Array.from(p.slice(i, i + 9)));
    while (todo.length) {
      const q = todo.pop(), wide = [0, 1, 2].map((k) => Math.abs(q[k * 3] - q[(k + 1) % 3 * 3])), k = wide.indexOf(Math.max(...wide));
      if (wide[k] <= kit.fine) { out.push(...q); continue; }
      const [a, b, c] = [k, (k + 1) % 3, (k + 2) % 3].map((j) => q.slice(j * 3, j * 3 + 3)), mid = a.map((n, j) => (n + b[j]) / 2);
      todo.push([...a, ...mid, ...c], [...mid, ...b, ...c]);
    }
    return new Float32Array(out);
  }
  function add(geo, hex, m, ink = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = kit.fine ? fine(g.attributes.position.array) : g.attributes.position.array;
    put(p, hex, m);
    if (!ink) return;
    // each corner moves out along the average of the directions its sides face
    const size = Math.abs(ink), big = new Float32Array(p.length), corners = new Map(), which = new Array(p.length / 3);
    let behind = Infinity;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 6] - p[i + 3], ay = p[i + 7] - p[i + 4], az = p[i + 8] - p[i + 5], bx = p[i] - p[i + 3], by = p[i + 1] - p[i + 4], bz = p[i + 2] - p[i + 5];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.sqrt(x * x + y * y + z * z), flat = l < 2e-8; if (l > 0) { x /= l; y /= l; z /= l; }
      for (let k = i; k < i + 9; k += 3) {
        const X = Math.round(p[k] * 1e3), Y = Math.round(p[k + 1] * 1e3), Z = Math.round(p[k + 2] * 1e3);
        const key = Math.abs(X) < 65e3 && Math.abs(Y) < 65e3 && Math.abs(Z) < 65e3 ? ((X + 65e3) * 131072 + Y + 65e3) * 131072 + Z + 65e3 : X + ',' + Y + ',' + Z;
        let list = corners.get(key); if (!list) corners.set(key, list = []); which[k / 3] = list;
        if (!flat) { let known = false; for (let j = 0; j < list.length && !known; j += 3) known = list[j] * x + list[j + 1] * y + list[j + 2] * z > .999; if (!known) list.push(x, y, z); }
        if (p[k + 2] < behind) behind = p[k + 2];
      }
    }
    for (const n of corners.values()) {
      let x = 0, y = 0, z = 0; for (let j = 0; j < n.length; j += 3) { x += n[j]; y += n[j + 1]; z += n[j + 2]; }
      const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
      let least = 1; for (let j = 0; j < n.length; j += 3) least = Math.min(least, n[j] * x + n[j + 1] * y + n[j + 2] * z);
      const far = size / Math.max(.5, least); n.x = x * far; n.y = y * far; n.z = z * far;
    }
    for (let i = 0; i < p.length; i += 3) {
      const o = which[i / 3], to = i % 9 === 0 ? i : i % 9 === 3 ? i + 3 : i - 3;   // (each triangle turned round)
      big[to] = p[i] + o.x; big[to + 1] = p[i + 1] + o.y;
      big[to + 2] = ink > 0 && p[i + 2] < behind + 1e-3 ? behind + .014 : p[i + 2] + o.z;
    }
    put(big, INK, m, true);
  }
  // A box, which most things are made of, without working out its outline corner by corner: that's just a bigger box
  function quick(m, hex, x0, x1, y0, y1, z0, z1, ink) {
    const a = cuts(x1 - x0), b = cuts(y1 - y0), key = a * 1000 + b; let unit = UNITS.get(key);
    if (!unit) UNITS.set(key, unit = new THREE.BoxGeometry(1, 1, 1, a, b, 1).toNonIndexed().attributes.position.array.map((n) => Math.round(n * 1e6) / 1e6));
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2, p = new Float32Array(unit.length);
    for (let i = 0; i < p.length; i += 3) { p[i] = x + unit[i] * w; p[i + 1] = y + unit[i + 1] * h; p[i + 2] = z + unit[i + 2] * d; }
    put(p, hex, m); if (!ink) return;
    const s = Math.abs(ink), out = (n) => n > .4999 ? s : n < -.4999 ? -s : 0, big = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const to = i % 9 === 0 ? i : i % 9 === 3 ? i + 3 : i - 3;   // (each triangle turned round)
      big[to] = p[i] + out(unit[i]); big[to + 1] = p[i + 1] + out(unit[i + 1]); big[to + 2] = ink > 0 && unit[i + 2] < 0 ? z0 + .014 : p[i + 2] + out(unit[i + 2]);
    }
    put(big, INK, m, true);
  }
  const at = (x, y, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
  const cuts = (n) => Math.max(1, Math.ceil(Math.abs(n) / 1.1));
  // a box from one corner to the other, in the frame m
  function box(m, hex, x0, x1, y0, y1, z0, z1, ink = m ? .035 : -.06) {
    if (!kit.fine && Math.min(x1 - x0, y1 - y0, z1 - z0) > .003) return quick(m, hex, x0, x1, y0, y1, z0, z1, ink);
    add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, cuts(x1 - x0), cuts(y1 - y0), 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, m, ink);
  }
  // a flat outline [[x, y], ...] made z0 to z1 thick
  function slab(m, hex, points, z0, z1, ink = .035) {
    add(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), hex, m, ink);
  }
  // a floor plan [[x, z], ...] made y0 to y1 tall
  function storey(hex, plan, y0, y1, ink = 0) {
    add(new THREE.ExtrudeGeometry(new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false, steps: cuts(y1 - y0) }).rotateX(-Math.PI / 2).translate(0, y0, 0), hex, null, ink);
  }
  const ball = (m, hex, x, y, z, r, ink = -.025) => add(new THREE.SphereGeometry(r, 10, 7).translate(x, y, z), hex, m, ink);

  function finish() {
    const out = new THREE.BufferGeometry();
    const n = count * 3, p = pos.slice(0, n), turned = new Float32Array(n);
    for (let i = 0; i < n; i += 9) {   // (every triangle is flat)
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z) || 1;
      for (let k = i; k < i + 9; k += 3) { turned[k] = x / l; turned[k + 1] = y / l; turned[k + 2] = z / l; }
    }
    for (const [name, list, size] of [['position', p, 3], ['color', col.slice(0, n), 3], ['glow', glow.slice(0, count), 1], ['normal', turned, 3]]) out.setAttribute(name, new THREE.BufferAttribute(list, size));
    out.computeBoundingSphere();
    return out;
  }
  const kit = {
    light: 0,       // what the next shapes light up as (see objMat in models.js)
    piece: 0,       // the number of the piece of furniture they're part of, if any (see `gone` in models.js). 31: a small prop outdoors, which fades when the camera's right up against it
    proud: false,   // true for what may stand out past the sides
    fine: 0,        // over 0: how wide a triangle may be, for shapes that are to be curved
    add, at, cuts, box, slab, storey, ball, finish,
  };
  return kit;
}

// Block letters, five squares high
const FONT = { F: '11111 10000 11110 10000 10000', J: '00111 00010 00010 10010 01100', K: '10001 10010 11100 10010 10001', Q: '01110 10001 10101 10010 01101', V: '10001 10001 10001 01010 00100', X: '10001 01010 00100 01010 10001', Z: '11111 00010 00100 01000 11111', W: '10001 10001 10101 11011 10001', A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', C: '01111 10000 10000 10000 01111', D: '11110 10001 10001 10001 11110', E: '11111 10000 11110 10000 11111', G: '01111 10000 10011 10001 01111',
  I: '111 010 010 010 111', L: '10000 10000 10000 10000 11111', M: '10001 11011 10101 10001 10001', H: '10001 10001 11111 10001 10001', N: '10001 11001 10101 10011 10001', O: '01110 10001 10001 10001 01110', P: '11110 10001 11110 10000 10000', R: '11110 10001 11110 10010 10001', Y: '10001 01010 00100 00100 00100', S: '01111 10000 01110 00001 11110', T: '11111 00100 00100 00100 00100', U: '10001 10001 10001 10001 01110', ' ': '00 00 00 00 00' };
export const glyphs = (text) => [...text].map((k) => (FONT[k] || FONT[' ']).split(' '));   // each letter as its five rows, 1 where it's inked
// A word on a sign, centred on x = 0 in the frame m and `size` high. back: the colour of its drop shadow, or null for none
export function lettering({ box }, m, text, size, hex, y, z, back = INK) {
  const u = size / 5, rows = glyphs(text), wide = rows.reduce((n, r) => n + r[0].length + 1, -1);
  for (const [col, dx, dz] of [[back, .3, 0], [hex, 0, .035]]) {
    if (col === null) continue;
    let x = -wide / 2;
    for (const r of rows) {
      r.forEach((row, j) => { for (const run of row.matchAll(/1+/g)) box(m, col, (x + run.index + dx) * u, (x + run.index + run[0].length + dx) * u, y + size - (j + 1.02 + dx) * u, y + size - (j - .02 + dx) * u, z, z + .03 + dz, 0); });
      x += r[0].length + 1;
    }
  }
}
