// ---------- Brownstone ----------
// A three-storey New York row house in red stone: a high stoop with green balustrades, a bay window running up all three floors, ornate
// lintels and a heavy cornice. The look: PaRappa and Tomodachi Life's few, chunky, bold shapes; Mission Hill's flat clashing colours and thick dark
// outlines; Downtown's wonky lines and street grit. The top leans out over the street and nothing is quite straight.
//
// It stands on y = 0 with its front facing +z, and is exactly WIDTH wide. Its sides are flat and its bands and cornice run right to
// them at the same heights, so houses set WIDTH apart join into one continuous row.
import * as THREE from 'three';

export const WIDTH = 7;
const HALF = WIDTH / 2, FRONT = 5, BACK = -5, DEEP = -1;   // DEEP: how far it goes into the ground, for uneven streets
const FLOORS = [1.6, 5.3, 8.7], EAVES = 11.7, TOP = 13.35;
const DOOR_X = -1.85;                                       // the stoop, the door and the windows over it
const BAY = { x: 1.45, back: 1.8, front: 1.1, out: 1.1 };   // the bay's middle, half its width at the wall and at its front, how far it stands out
const LEAN = .035, WONK = .22, TILT = .035;                             // metres the front leans out for each metre up; how far things drift from side to side; how crooked a window can hang (radians)

const INK = 0x1c1030;   // the outlines
const C = {
  stone: 0xcb3b30, light: 0xe0654a, dark: 0x82203f, party: 0xa0303a, roof: 0x43365f, step: 0xe39a72, riser: 0xa84638,
  green: 0x18cc5e, greenLight: 0x52f283, greenDark: 0x0a8f56, cream: 0xefdcae, sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, gold: 0xffd021, metal: 0xc9cfe0,
};
const DOORS = [0x2a55e8, 0xffbe1a, 0x8a3fd6, 0x0fb5b0, 0xff4f9e], BLINDS = [0xc6f03c, 0xff8a3c, 0xff6fb5, 0x9a6bff];

export function brownstoneGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(rand() * list.length)];
  rand();
  let proud = false;   // true for what may stand out past the sides
  let light = 0;   // what the next shapes light up as (see objMat in models.js)
  const pos = [], col = [], glow = [], v = new THREE.Vector3(), c = new THREE.Color();

  // Everything goes through here: moved into place, then the whole house's lean and wonk. Both fade to nothing at the sides and the back,
  // so a house still meets its neighbours.
  // ink: how thick its outline is, in metres. The outline is the same shape a size larger and inside out, so only what shows round the edges
  // is seen. Over 0: the shape is fixed to something behind it, so its outline lies just in front of that. Under 0: it stands free. 0: none.
  function put(p, hex, m, clamp) {
    c.setHex(hex);
    for (let i = 0; i < p.length; i += 3) {
      v.fromArray(p, i); if (m) v.applyMatrix4(m);
      if (clamp && !proud) v.x = THREE.MathUtils.clamp(v.x, -HALF, HALF);   // (no outline between two joined houses)
      const u = v.x / HALF;
      v.z += LEAN * Math.max(0, v.y) * THREE.MathUtils.clamp((v.z - BACK) / (FRONT - BACK), 0, 1);
      v.x += WONK * Math.sin(v.y * .55 + .6) * Math.max(0, 1 - u * u);
      pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); glow.push(hex === INK ? 0 : light);
    }
  }
  function add(geo, hex, m, ink = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array;
    put(p, hex, m);
    if (!ink) return;
    const size = Math.abs(ink), big = new Float32Array(p.length), sides = new Map(), keys = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), tri = new THREE.Triangle();
    let behind = Infinity;
    for (let i = 0; i < p.length; i += 9) {
      tri.set(a.fromArray(p, i), b.fromArray(p, i + 3), d.fromArray(p, i + 6));
      const flat = tri.getArea() < 1e-8, n = tri.getNormal(new THREE.Vector3());
      for (let k = i; k < i + 9; k += 3) {
        const key = Math.round(p[k] * 1e3) + ',' + Math.round(p[k + 1] * 1e3) + ',' + Math.round(p[k + 2] * 1e3); keys.push(key);
        if (!sides.has(key)) sides.set(key, []);
        const list = sides.get(key); if (!flat && !list.some((q) => q.dot(n) > .999)) list.push(n);
        behind = Math.min(behind, p[k + 2]);
      }
    }
    const out = new Map();
    for (const [key, list] of sides) {
      const n = list.reduce((sum, q) => sum.add(q), new THREE.Vector3()).normalize();
      out.set(key, n.multiplyScalar(size / Math.max(.5, Math.min(1, ...list.map((q) => q.dot(n))))));
    }
    for (let i = 0; i < p.length; i += 3) {
      const o = out.get(keys[i / 3]), to = i % 9 === 0 ? i : i % 9 === 3 ? i + 3 : i - 3;   // (each triangle turned round)
      big[to] = p[i] + o.x; big[to + 1] = p[i + 1] + o.y;
      big[to + 2] = ink > 0 && p[i + 2] < behind + 1e-3 ? behind + .014 : p[i + 2] + o.z;
    }
    put(big, INK, m, true);
  }
  const at = (x, y, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
  const cuts = (n) => Math.max(1, Math.ceil(Math.abs(n) / 1.1));
  // a box from one corner to the other, in the frame m
  function box(m, hex, x0, x1, y0, y1, z0, z1, ink = m ? .035 : -.06) {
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

  // The outline of the front, bay and all, standing `e` further out: what the bands and the cornice follow.
  const slant = Math.hypot(BAY.out, BAY.back - BAY.front), nx = BAY.out / slant, nz = (BAY.back - BAY.front) / slant;
  const bayX = (z, e) => (nx * BAY.back + e - nz * z) / nx;   // half the bay's width at z out from the wall
  function plan(e, inner = .4) {
    const a = bayX(e, e), b = bayX(BAY.out + e, e), x = BAY.x, F = FRONT;
    return [[-HALF, F - inner], [HALF, F - inner], [HALF, F + e], [Math.min(HALF, x + a), F + e], [Math.min(HALF, x + b), F + BAY.out + e], [x - b, F + BAY.out + e], [x - a, F + e], [-HALF, F + e]]
      .filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-4);
  }
  // a course of stone right round the front, with a line above and below it
  const shy = (list) => list.map(([x, z]) => [THREE.MathUtils.clamp(x, .006 - HALF, HALF - .006), z]);   // just short of the sides
  function band(hex, e, y0, y1, ink = 0) { storey(INK, shy(plan(e - .05)), y0 - .05, y1 + .05); storey(hex, plan(e), y0, y1, ink); }
  // The bay's three faces, each a frame with its own middle at x = 0 and z pointing out.
  const turn = Math.atan2(nx, nz), mid = (BAY.back + BAY.front) / 2;
  const bayFaces = [
    { m: (y) => at(BAY.x, y, FRONT + BAY.out), w: 1.5, wide: BAY.front },
    { m: (y) => at(BAY.x - mid, y, FRONT + BAY.out / 2, -turn), w: .72, wide: slant / 2 },
    { m: (y) => at(BAY.x + mid, y, FRONT + BAY.out / 2, turn), w: .72, wide: slant / 2 },
  ];

  // ---- the walls ----
  box(null, C.party, -HALF, HALF, DEEP, EAVES + .9, BACK, FRONT - .4);
  storey(C.dark, plan(.1), DEEP, FLOORS[0] - .25, -.06);         // the basement, in darker stone
  storey(C.stone, plan(0), FLOORS[0] - .25, EAVES + .5, -.06);
  for (const [e, y0, y1] of [[.1, DEEP, FLOORS[0] - .25], [0, FLOORS[0], EAVES]]) for (const [x, z] of plan(e).slice(-5, -1))   // the bay's corners
    if (x < HALF - .01) add(new THREE.CylinderGeometry(.035, .035, y1 - y0, 5, cuts(y1 - y0)).translate(x, (y0 + y1) / 2, z), INK);
  for (const [i, y] of FLOORS.entries()) band(i ? C.light : C.step, i ? .12 : .2, y - .25, y);   // a band under each floor
  // corner stones up both edges, long and short by turns
  for (const [y0, y1] of [[FLOORS[0], FLOORS[1] - .25], [FLOORS[1], FLOORS[2] - .25], [FLOORS[2], EAVES]]) {
    const n = Math.round((y1 - y0) / .42), tall = (y1 - y0) / n;
    for (let k = 0; k < n; k++) for (const [side, long, short] of [[-1, .44, .27], [1, .2, .13]]) {
      const w = k % 2 ? short : long, x = side * (HALF - w / 2);
      box(at(x, y0 + k * tall, FRONT), k % 2 ? C.step : C.cream, -w / 2, w / 2, .02, tall - .02, 0, .07, .025);
    }
  }
  // patches of bare brick
  for (const [x, y] of [[-.72, 3.7], [-2.75, 8.0], [-.72, 6.9], [-.7, 10.3], [-2.7, 4.45], [-1.7, 8.02], [-2.0, 4.72]]) for (const [u, k, w] of [[0, 0, .34], [.2, 1, .3], [-.1, 2, .26]])
    if (rand() < .85) box(at(x + u, y + k * .19, FRONT), k % 2 ? C.light : C.dark, -w / 2, w / 2, 0, .15, 0, .04, .022);
  proud = true;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {   // and on the bare side walls
    const y = 1.2 + rand() * 9.6, z = -4 + rand() * 7.4;
    for (const [u, k, w] of [[0, 0, .62], [.34, 1, .55], [-.18, 2, .5], [.5, 2, .4]]) if (rand() < .8) box(at(side * HALF, y + k * .3, z + u, side * Math.PI / 2), k % 2 ? C.stone : C.dark, -w / 2, w / 2, 0, .24, 0, .04, .025);
  }
  proud = false;
  // cracks
  for (const [x, y, k] of [[-3.25, 8.05, 1], [-.72, 9.3, -1], [-3.0, 5.0, -1]])
    slab(at(x, y, FRONT), INK, [[0, 0], [.13 * k, -.2], [.05 * k, -.24], [.2 * k, -.55], [.02 * k, -.27], [.08 * k, -.21], [-.05 * k, -.02]].slice(0, 7), 0, .02, 0);

  // ---- ornate lintels: an arched hood on brackets, with a big keystone ----
  function lintel(m, w) {
    const W = w / 2 + .2, k = Math.min(1, .55 + w * .32), arch = (r, lift, rise) => {
      const out = [[-r, lift], [r, lift]];
      for (let i = 0; i <= 12; i++) { const t = 1 - i / 6; out.push([t * r, lift + .1 + rise * Math.cos(t * Math.PI / 2)]); }
      return out;
    };
    for (const side of [-1, 1]) {   // brackets
      const x = side * (W - .1);
      box(m, C.dark, x - .1, x + .1, -.36 * k, .06, 0, .16);
    }
    slab(m, C.dark, arch(W + .06, 0, .46 * k), 0, .2, .05);
    slab(m, C.light, arch(W - .1, .07, .32 * k), .2, .28, .025);
    box(m, C.dark, -W - .1, W + .1, -.02, .12, 0, .34);
    slab(m, C.step, [[-.1 * k, -.12], [.1 * k, -.12], [.21 * k, .62 * k], [-.21 * k, .62 * k]], .27, .42);   // keystone
  }

  // ---- windows: chunky dark sashes in a cream surround, flat blue glass with a cartoon shine ----
  function windowAt(m, w, h, { hood = true, sill = true, bars = w > 1, cooler = false } = {}) {
    m = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationZ((rand() - .5) * 2 * TILT));
    const x = w / 2, f = Math.min(.13, w * .14);
    box(m, C.cream, -x - .13, x + .13, -.02, h + .12, 0, .06, .05);
    const own = .02 + .96 * rand();   // which window this is: it lights up in its own time
    light = 1 + own; box(m, C.glass, -x, x, 0, h, 0, .08, 0);
    const blind = h * (.12 + .3 * rand());
    light = 3 + own; if (rand() < .75) box(m, pick(BLINDS), -x, x, h - blind, h, 0, .095, .03);
    const g = Math.min(w * .3, .4), y = h * .12;   // the shine: two slanting strokes
    light = 2 + own; slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.35, y + h * .26], [-x * .75 + g * .8, y + h * .26]], 0, .088, 0);
    if (w > 1) slab(m, C.shine, [[x * .28, y], [x * .28 + g * .25, y], [x * .28 + g * 1.05, y + h * .26], [x * .28 + g * .8, y + h * .26]], 0, .088, 0);
    light = 0; box(m, C.sash, -x, -x + f, 0, h, .1, .17, .03); box(m, C.sash, x - f, x, 0, h, .1, .17, .03);
    box(m, C.sash, -x + f, x - f, 0, f, .1, .165, .03); box(m, C.sash, -x + f, x - f, h - f, h, .1, .165, .03);
    box(m, C.sash, -x + f, x - f, h * .5 - f / 2, h * .5 + f / 2, .1, .19, .03);
    if (bars) box(m, C.sash, -f * .35, f * .35, f, h - f, .1, .14, .02);
    if (cooler) {   // an air conditioner, propped in the bottom of the window
      box(m, C.metal, -.42, .42, .02, .56, .1, .62, -.035);
      for (let i = 0; i < 3; i++) box(m, INK, -.32, .32, .14 + i * .13, .19 + i * .13, .62, .635, 0);
    }
    if (sill) { box(m, C.step, -x - .2, x + .2, -.2, 0, 0, .34); box(m, C.dark, -x - .08, x + .08, -.32, -.2, 0, .2); }
    if (hood) lintel(new THREE.Matrix4().multiplyMatrices(m, at(0, h + .14, 0)), w);
  }
  const ROWS = [[2.35, 2.05], [6.05, 1.75], [9.4, 1.4]];   // each floor's windowsill, and how tall its windows are
  const cooled = Math.floor(rand() * 4);   // which window has the air conditioner (0: none)
  for (const [i, [y, h]] of ROWS.entries()) {
    for (const f of bayFaces) windowAt(f.m(y), f.w, h, { cooler: cooled === 3 && i === 1 && f === bayFaces[0] });
    if (i) windowAt(at(DOOR_X, y, FRONT), 1.3, h, { cooler: cooled === i });
  }
  windowAt(at(BAY.x, .35, FRONT + BAY.out + .1), 1.3, .72, { hood: false, sill: false });   // the basement's
  for (const [y, h] of ROWS) for (const x of [-1.7, 1.7]) windowAt(at(x, y, BACK, Math.PI), 1.3, h, { hood: false });   // plain ones at the back

  // ---- the front door ----
  {
    const m = at(DOOR_X, FLOORS[0], FRONT), paint = pick(DOORS), w = .66, h = 2.05;
    box(m, C.dark, -.98, .98, 0, 2.72, 0, .08);
    for (const side of [-1, 1]) {   // pilasters
      box(m, C.light, side * .87 - .13, side * .87 + .13, 0, 2.7, 0, .24);
      box(m, C.step, side * .87 - .18, side * .87 + .18, 0, .3, 0, .3);
    }
    box(m, paint, -w, w, 0, h, .08, .14);
    const deep = new THREE.Color(paint).multiplyScalar(.6).getHex();
    for (const side of [-1, 1]) { box(m, deep, side * .31 - .22, side * .31 + .22, .22, .85, .14, .17, .025); box(m, C.glass, side * .31 - .22, side * .31 + .22, 1.05, 1.85, .14, .17, .025); }
    box(m, INK, -.025, .025, 0, h, .08, .18, 0);
    for (const side of [-1, 1]) ball(m, C.gold, side * .12, .98, .2, .08);
    box(m, C.cream, -w - .06, w + .06, h, h + .12, .08, .2);
    light = 4.5; box(m, C.shine, -w, w, h + .12, 2.6, 0, .1, 0); light = 0;   // the hall light over the door, always on
    for (const x of [-.24, .24]) box(m, C.cream, x - .04, x + .04, h + .12, 2.6, .1, .15, .025);
    lintel(at(DOOR_X, FLOORS[0] + 2.72, FRONT), 1.7);
  }

  // ---- the stoop, and its green balustrades ----
  {
    const N = 6, RISE = FLOORS[0] / N, RUN = .37, LAND = .85, INNER = .84, CHEEK = .4, m = at(DOOR_X, 0, FRONT), foot = LAND + (N - 1) * RUN;
    for (let k = 0; k < N; k++) {   // k = 0 is the landing
      const y = FLOORS[0] - k * RISE, z = LAND + k * RUN;
      box(m, C.riser, -INNER, INNER, DEEP, y - .09, 0, z, 0);
      box(m, INK, -INNER, INNER, y - .13, y - .09, 0, z + .045, 0);
      box(m, C.step, -INNER, INNER, y - .09, y, 0, z + .06, 0);
    }
    const slope = (z) => FLOORS[0] + .14 - Math.max(0, z - LAND + .1) * RISE / RUN;   // the top of the side walls
    const side = new THREE.Matrix4(), end = foot + .3;
    for (const d of [-1, 1]) {
      const x = d * (INNER + CHEEK / 2);
      // the wall beside the steps: its outline is drawn looking along x
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + CHEEK / 2, 0, FRONT);
      slab(side, C.stone, [[0, DEEP], [end, DEEP], [end, slope(end)], [LAND - .1, slope(0)], [0, slope(0)]], 0, CHEEK, -.05);
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + CHEEK / 2 + .04, 0, FRONT);
      slab(side, C.greenDark, [[0, slope(0)], [LAND - .1, slope(0)], [end, slope(end)], [end, slope(end) + .12], [LAND - .1, slope(0) + .12], [0, slope(0) + .12]], 0, CHEEK + .08, -.04);
      const H = .86;   // from the wall's top to the handrail
      side.makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + .17, 0, FRONT);
      slab(side, C.green, [[0, slope(0) + H], [LAND - .1, slope(0) + H], [end, slope(end) + H], [end, slope(end) + H + .19], [LAND - .1, slope(0) + H + .19], [0, slope(0) + H + .19]], 0, .34, -.045);
      const fat = [[.07, 0], [.13, .04], [.07, .12], [.155, .3], [.13, .42], [.06, .56], [.06, .62], [.12, .7], [.12, .8]].map(([r, y]) => new THREE.Vector2(r, y));
      for (let z = .2; z < end - .15; z += .335) add(new THREE.LatheGeometry(fat, 8).translate(x, slope(z) + .08, z), C.greenLight, m, -.03);
      // the big post at the foot of the stairs
      const p = end + .16;
      box(m, C.greenDark, x - .32, x + .32, DEEP, .3, p - .32, p + .32, -.045);
      box(m, C.green, x - .24, x + .24, .3, 1.42, p - .24, p + .24, -.045);
      box(m, C.greenLight, x - .14, x + .14, .52, 1.2, p + .24, p + .27, .03);
      box(m, C.greenDark, x - .33, x + .33, 1.42, 1.58, p - .33, p + .33, -.045);
      ball(m, C.greenLight, x, 1.88, p, .36, -.05);
    }
  }

  // ---- the cornice ----
  storey(C.dark, plan(.14), EAVES, EAVES + .85, -.05);
  band(C.light, .24, EAVES - .02, EAVES + .16);
  const bracket = (m) => {
    slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.13, 0, 0)), C.step, [[0, 0], [.24, .02], [.36, .2], [.4, .42], [.62, .55], [.62, .72], [0, .72]], 0, .26, -.035);
  };
  for (const x of [-3.05, -2.25, -1.45, -.65]) bracket(at(x, EAVES + .14, FRONT));
  for (const x of [-.8, 0, .8]) bracket(at(BAY.x + x, EAVES + .14, FRONT + BAY.out));
  for (const f of bayFaces.slice(1)) bracket(f.m(EAVES + .14));
  band(C.light, .62, EAVES + .85, EAVES + 1.12);
  band(C.stone, .8, EAVES + 1.12, EAVES + 1.42, -.06);
  storey(C.dark, plan(.66), EAVES + 1.42, TOP, -.06);

  for (const x of [-3.12, 3.12]) {   // ball-topped posts at the ends of it
    box(at(x, EAVES + 1.3, FRONT + .42), C.cream, -.27, .27, 0, .5, -.27, .27, -.05);
    box(at(x, EAVES + 1.8, FRONT + .42), C.step, -.35, .35, 0, .16, -.35, .35, -.05);
    ball(at(x, EAVES + 2.24, FRONT + .42), C.greenLight, 0, 0, 0, .34, -.05);
  }

  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, EAVES + .9, EAVES + 1, BACK, FRONT - .4, 0);
  box(null, C.dark, -HALF, HALF, EAVES + 1, EAVES + 1.3, BACK, BACK + .35);
  box(null, C.stone, 1.5, 2.9, EAVES + 1, EAVES + 2.7, -3.2, -2.3);   // chimney
  box(null, C.light, 1.35, 3.05, EAVES + 2.7, EAVES + 2.95, -3.35, -2.15);
  for (const x of [1.85, 2.55]) add(new THREE.CylinderGeometry(.2, .26, .55, 10).translate(x, EAVES + 3.2, -2.75), C.step, null, -.05);

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
  out.computeVertexNormals(); out.computeBoundingSphere();
  return out;
}
