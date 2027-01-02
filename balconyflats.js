// ---------- Balcony flats ----------
// A wide six-storey New York apartment building of plain red brick with everything else on it black: the ledges over its windows, a deep cornice, a long fire escape across the
// middle three, and a column of little iron balconies up either end, each with glass doors. At street level there's a black shop front with two shops, and the flats' own door at the right.
//
// Its front faces +z and is 13 m wide. Its sides are flat, to join a row, and plain. Both shops can be walked into, and are empty for now.
// The flats are solid, but the fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const BALCONYFLATS_WIDTH = 13;
const HALF = BALCONYFLATS_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const FLOORS = [4.15, 7.1, 10.05, 13, 15.95], RISE = 2.95, LOW = 3.75, ROOF = 19.6, TOP = 19.9, OVER = 1;
const COLUMNS = [-2.15, 0, 2.15], ENDS = [-4.95, 4.95], PORCH = { w: 1.05, out: .75 };   // the middles of the windows on the fire escape, and of the balconies; and half how wide those are, and how deep
const ESCAPE = { middle: 0, long: 3.15, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x352b5c, 0x61548e] };

// The two shops. x0, x1: the inside of its room. door: the middle of that. bays: its windows, each [from, to, how many panes]. room: the colours of its walls, their lower part, the rail, and the floor's two
const T = .2, BACKWALL = -1, CEIL = 3.15, HEAD = 2.7, OUT = 1.05, DOORWAY = { w: 1.25, h: 2.2 }, HALL = 5.4, AWNING = [-4.2, -.5];   // HALL: the middle of the flats' door
const SHOPS = [
  { x0: -6.3, x1: -.4, door: -5.2, bays: [[-4.4, -.42, 3]], paint: 0x5a4a78, room: [0xf0dcc0, 0x54486e, 0x2b2442, 0xb87848, 0x945a3c] },
  { x0: 0, x1: 4.1, door: .95, bays: [[1.75, 4.08, 2]], paint: 0xd8883c, room: [0xf6ead0, 0xd8b080, 0x8a5a44, 0xdcb078, 0xb88a5c] },
];

const C = {
  brick: 0xdc6446, light: 0xf08a5c, dark: 0xa8443e, sash: 0x352b5c, glass: 0x35b8f0, shine: 0xd6f6ff, step: 0x9a8aa0,
  black: 0x3a3058, blackLight: 0x574b7c, blackDark: 0x2a2244, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, cloth: 0x746a90, clothLight: 0x8a80a6, hem: 0xe8dcc8,
};

// What can be stood on and what's in the way (see solid.js)
export const balconyflatsSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, .035); wall(-HALF, HALF, BACK, BACKWALL);
  wall(-HALF, SHOPS[0].x0, BACK, F); wall(SHOPS[0].x1, SHOPS[1].x0, BACK, F); wall(SHOPS[1].x1, HALF, BACK, F - .4);
  wall(SHOPS[1].x1, HALL - .75, F - .4, F); wall(HALL + .75, HALF, F - .4, F); wall(SHOPS[1].x1, HALF, F - .4, F, LOW, 2.4);   // round the flats' doorway
  for (const { x0, x1, door } of SHOPS) { const a = door - DOORWAY.w / 2, b = door + DOORWAY.w / 2; wall(x0, a, F - T, F); wall(b, x1, F - T, F); wall(a, b, F - T, F, LOW, DOORWAY.h); }
  add(AWNING[0], AWNING[1], F, F + OUT, 2.8, 2.1, 2.34);
  for (const x of ENDS) for (const y of FLOORS.slice(1)) { const { w, out } = PORCH; add(x - w, x + w, F, F + out, y, y - .12); add(x - w, x + w, F + out - .06, F + out + .02, y + .95, y - .1); for (const d of [-1, 1]) add(x + d * w - .04, x + d * w + .04, F, F + out, y + .95, y - .1); }
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - 1.1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1.2, 1.4, -2.6, -.2, ROOF + 2.3, ROOF); add(3.8, 5, 1, 2.2, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = SHOPS.map(({ x0, x1 }) => [x0, x1, BACKWALL, F - T, lift(0), lift(CEIL)]);   // the camera goes through their walls
  list.doors = SHOPS.map((shop) => ({ x: shop.door, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOORWAY.w, h: DOORWAY.h, color: C.black, dark: C.blackDark, window: true }));
  return list;
})();

export function balconyflatsGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.brick, -HALF, HALF, DEEP, LOW, BACK, BACKWALL - .02, 0); box(null, C.brick, -HALF, -6.32, DEEP, LOW, BACKWALL - .02, F - .2, 0); box(null, C.brick, SHOPS[1].x1 + .02, HALF, DEEP, LOW, BACKWALL - .02, F - .4, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .4, 6, 10).translate(x, (TOP + DEEP) / 2 - .2, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-3.45, -1.08, 1.08, 3.45, -6.2, 6.2]) if (rand() < .62) bricks(front, x * (Math.abs(x) > 6 ? .985 : 1), y + .3 + rand() * 1.9);
  for (const m of sides) for (let i = 0; i < 13; i++) bricks(m, (m === sides[0] ? 1 : -1) * (-3.1 + rand() * 10.6), 1 + i * 1.4);
  for (let i = 0; i < 10; i++) bricks(back, (i % 2 ? 1 : -1) * (1.6 + rand() * 3.6), 1.4 + i * 1.8);

  // ---- windows: a pair of tall panes with little ones over them, in black. A black ledge over each ----
  function windowAt(m, w, h, { door = false, ledge = true, bar = .74 } = {}) {
    const f = .09, own = .02 + .96 * rand();
    box(m, C.sash, -w - .07, w + .07, -.05, h + .06, 0, .07, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .085, 0));
    for (const d of [-1, 1]) lit(2 + own, () => slab(m, C.shine, [[d * w / 2 - .22, h * .14], [d * w / 2 - .06, h * .14], [d * w / 2 + .2, h * .5], [d * w / 2 + .04, h * .5]], 0, .092, 0));
    for (const [p, q] of [[-w, -w + f], [w - f, w], [-.055, .055]]) box(m, C.sash, p, q, 0, h, .08, .16, .012);
    for (const [p, q] of [[0, door ? .3 : f], [h * bar - .04, h * bar + .04], [h - f, h]]) box(m, C.sash, -w, w, p, q, .08, .165, .012);
    if (!door) box(m, C.black, -w - .16, w + .16, -.2, -.05, 0, .22, .028);
    if (ledge) { box(m, C.black, -w - .14, w + .14, h + .08, h + .24, 0, .16, .02); box(m, C.blackLight, -w - .24, w + .24, h + .24, h + .34, 0, .28, .025); }
  }
  FLOORS.forEach((y, i) => {
    for (const x of COLUMNS) windowAt(put(front, x, y + .6, 0), .74, 1.6);
    for (const x of ENDS) {
      if (!i) { windowAt(put(front, x, y + .6, 0), .74, 1.6); continue; }
      windowAt(put(front, x, y + .02, 0), .78, 2.2, { door: true, bar: .8 });
      // its balcony: a slab of iron on brackets, with railings
      const { w, out: D } = PORCH, m = put(front, x, y, 0); box(m, C.black, -w, w, -.14, 0, 0, D, .02); box(m, C.blackLight, -w - .03, w + .03, -.2, -.12, D - .1, D + .03, .015);
      for (const d of [-1, 1]) slab(put(m, d * (w - .2) + .035, -.14, 0, -Math.PI / 2), C.black, [[0, -.42], [.1, -.42], [D - .1, -.05], [D - .1, 0], [0, 0]], 0, .07, -.02);
      for (const k of [.1, .88]) { box(m, C.sash, -w, w, k, k + .055, D - .05, D + .01, -.014); for (const d of [-1, 1]) box(m, C.sash, d * w - .03, d * w + .03, k, k + .055, 0, D, -.014); }
      for (let k = 0; k <= 10; k++) { const u = -w + .02 + (w * 2 - .04) * k / 10; box(m, C.sash, u - .018, u + .018, -.02, .9, D - .04, D, -.012); } for (const d of [-1, 1]) for (const z of [.2, .4, .58]) box(m, C.sash, d * w - .018, d * w + .018, -.02, .9, z - .018, z + .018, -.012);
    }
    for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) windowAt(put(back, x, y + .62, 0), .55, 1.6, { ledge: false });
  });
  for (const x of [-4.8, -2.4, 2.4, 4.8]) windowAt(put(back, x, 1.1, 0), .55, 1.6, { ledge: false });

  // ---- the cornice: black, with a panelled band and brackets, the biggest at its ends ----
  box(front, C.blackDark, -HALF, HALF, TOP - 1.3, TOP - .5, 0, .12); box(front, C.blackLight, -HALF, HALF, TOP - 1.4, TOP - 1.26, 0, .24, .03);
  box(front, C.black, -HALF, HALF, TOP - .5, TOP - .26, 0, .78); box(front, C.blackLight, -HALF, HALF, TOP - .26, TOP, 0, OVER, .05);
  for (let i = 0; i <= 10; i++) {
    const big = i % 10 === 0, w = big ? .34 : .16, x = -HALF + .2 + i * (HALF * 2 - .4) / 10;
    slab(new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, TOP - 1.4, 0)), C.blackLight, [[0, big ? -.3 : .3], [.2, big ? -.26 : .32], [.34, .34], [.38, .56], [.7, .74], [.7, .9], [0, .9]], 0, w, -.03);
    if (i < 10) { const u = x + (HALF * 2 - .4) / 20; box(front, C.black, u - .42, u + .42, TOP - 1.12, TOP - .66, .12, .16, .018); }
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, -1.2, 1.4, ROOF, ROOF + 2.15, -2.6, -.2, -.055); box(null, C.black, -1.35, 1.55, ROOF + 2.15, ROOF + 2.3, -2.75, -.05, -.05);
  { const m = at(.1, ROOF, -.2); box(m, C.blackLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  { const x = 4.4; box(null, C.dark, x - .6, x + .6, ROOF, ROOF + 1.45, 1, 2.2, -.05); box(null, C.black, x - .7, x + .7, ROOF + 1.45, ROOF + 1.6, .9, 2.3, -.04); for (const [u, z] of [[-.25, 1.35], [.25, 1.35], [-.25, 1.85], [.25, 1.85]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x + u, ROOF + 1.85, z), C.light, null, -.03); }

  escapeShape(kit, front, ESCAPE);

  // ---- along the top of the whole shop front, a black ledge ----
  box(front, C.blackLight, -HALF, HALF, LOW - .16, LOW + .04, 0, .3, .035);

  // ---- the flats' front door, at the right: black, set back between plain panels, with a lamp over it ----
  {
    const a = SHOPS[1].x1 + .025, b = HALF, m = at(HALL, 0, F - .4), w = .55, h = 2.2;
    box(null, C.black, a, b, 2.4, LOW, F - .4, F, 0); box(front, C.blackLight, a + .14, b - .14, 2.6, 3.42, 0, .05, .02);
    for (const [p, q] of [[a, HALL - .75], [HALL + .75, b]]) { box(null, C.black, p, q, DEEP, LOW, F - .4, F, 0); box(front, C.blackLight, p + .08, q - .08, .3, 2.3, 0, .05, .018); box(front, C.blackLight, p + .02, q - .02, -.2, .2, 0, .09, .02); }
    box(m, C.blackDark, -.75, .75, 0, 2.4, 0, .03, 0); box(m, C.blackLight, -w, w, .03, h, .03, .09, .02); for (const [y0, y1] of [[.2, .85]]) box(m, C.black, -w + .14, w - .14, y0, y1, .09, .115, .012);
    lit(4.5, () => box(m, C.lamp, -.3, .3, 1.02, h - .18, .09, .12, .018)); ball(m, C.yellow, w - .12, .98, .15, .05); box(null, C.step, HALL - .75, HALL + .75, -.4, .035, F - .4, F + .1, 0); lit(4.5, () => ball(front, C.yellow, HALL, 2.52, .13, .1, -.02));
  }

  // ---- the shops ----
  const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
  SHOPS.forEach((shop, n) => {
    const { x0, x1, door, room } = shop, H = HEAD, A = n ? x0 - .2 : -HALF, B = n ? x1 : x1 + .2, a = door - DOORWAY.w / 2, b = door + DOORWAY.w / 2;
    box(null, C.black, A, B, H, LOW, F - T, F, 0); box(null, C.black, n ? A : B - .2, n ? A + .2 : B, DEEP, H, BACKWALL, F, 0);
    const post = (x, w = .1) => { box(front, C.black, x - w, x + w, DEEP, H, -T, .1, .03); box(front, C.blackLight, x - w - .04, x + w + .04, DEEP, .26, -.1, .15, .025); box(front, C.blackLight, x - w - .04, x + w + .04, H - .14, H, -.05, .15, .02); };
    for (const [p, q, m] of shop.bays) {
      box(front, C.black, p, q, DEEP, .5, -T, .05, .02); for (let i = 0; i < m; i++) { const w = (q - p) / m; box(front, C.blackLight, p + i * w + .1, p + (i + 1) * w - .1, .12, .4, .05, .08, .012); }
      box(front, C.blackLight, p, q, .5, .58, -T, .11, .02); box(front, C.black, p, q, 2.18, 2.24, -.1, .06, .008); for (let i = 1; i < m; i++) { const x = p + (q - p) * i / m; box(front, C.black, x - .04, x + .04, .5, H, -.1, .07, .01); }
    }
    for (const x of [A + .12, a - .1, b + .1, B - .12]) post(x);
    box(front, C.black, a - .02, b + .02, DOORWAY.h, DOORWAY.h + .1, -T, .06, .015); lit(4.5, () => box(front, C.lamp, a, b, DOORWAY.h + .1, H, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .25, .02);
    // the board over it, with nothing on it yet
    if (n) { box(front, C.blackDark, A + .06, B - .02, H + .1, LOW - .26, 0, .42, .035); box(front, C.hem, A + .2, B - .16, H + .2, H + .235, .42, .44, 0); box(front, C.hem, A + .2, B - .16, LOW - .4, LOW - .365, .42, .44, 0); }
    else { box(front, C.blackLight, A + .06, B - .06, H + .14, LOW - .28, 0, .1, .025); box(front, C.black, A + .18, B - .18, H + .24, LOW - .38, .1, .13, .012); }
    if (!n) {   // its awning, over the window
      const [p, q] = AWNING, m = 6, on = (u, o, y) => [p + (q - p) * u, y, F + .15 + o * (OUT - .15)];
      for (let j = 0; j < m; j++) {
        const u = j / m, w = (j + 1) / m, hex = j % 2 ? C.clothLight : C.cloth;
        quad(hex, on(u, 0, 2.82), on(u, 1, 2.34), on(w, 1, 2.34), on(w, 0, 2.82)); quad(C.black, on(w, 0, 2.79), on(w, 1, 2.31), on(u, 1, 2.31), on(u, 0, 2.79)); quad(C.black, on(w, .98, 2.34), on(w, .98, 2.1), on(u, .98, 2.1), on(u, .98, 2.34));
        quad(hex, on(u, 1, 2.34), on(u, 1, 2.1), on(w, 1, 2.1), on(w, 1, 2.34)); quad(C.hem, on(u, 1.006, 2.17), on(u, 1.006, 2.12), on(w, 1.006, 2.12), on(w, 1.006, 2.17));
      }
      for (const [y, o] of [[2.1, 1], [2.34, 1], [2.83, .02]]) add(new THREE.CylinderGeometry(.028, .028, q - p, 5, 4).rotateZ(Math.PI / 2).translate(...on(.5, o, y)), INK);
      for (const u of [0, 1]) { const e = [on(u, 0, 2.79), on(u, 1, 2.31), on(u, 1, 2.1), on(u, 0, 2.62)]; quad(C.cloth, ...e); quad(C.cloth, ...e.reverse()); }
    }

    // inside: one empty room
    const inside = (hex, p, q, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, p, q, y0, y1, z0, z1, ink); kit.light = 0; }, Z0 = BACKWALL, Z1 = F - T, Y = CEIL, [plaster, low, rail, plank, plankDark] = room;
    inside(plank, x0, x1, -.2, .035, Z0, F - .02); for (let i = 0, k = Math.round((x1 - x0) / .36); i < k; i++) { const w = (x1 - x0) / k, x = x0 + i * w; inside(plankDark, x, x + .025, .03, .04, Z0, Z1); const z = Z0 + .6 + (i * 2.7) % 7.6; inside(plankDark, x, x + w, .03, .04, z, z + .025); }   // floorboards
    inside(plaster, x0 - .02, x1 + .02, Y, Y + .03, Z0, Z1 + .02);
    for (const [p, q, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .02, Z0, Z1, -1, 0], [x0 - .02, x0, Z0, Z1, 1, 0]]) {
      const e = (hex, y0, y1, o) => inside(hex, p + Math.min(0, dx * o), q + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(plaster, 0, Y, .004); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03);
    }
    inside(plaster, x0, x1, H, Y, Z1 - .012, Z1);
    for (const x of n ? [x0 + 1.1, x1 - 1.1] : [x0 + 1.5, x1 - 1.5]) for (const z of [1.1, 5]) { box(null, INK, x - .012, x + .012, 2.76, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.68, z), shop.paint, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.58, z, .11, 0); kit.light = 0; }
  });

  const out = kit.finish();
  out.userData.rooms = SHOPS.map(({ x0, x1 }) => [(x0 + x1) / 2, 2.4 + PAVEMENT, 3.6]);   // where each shop's light comes from, for lamplight.js
  return out;
}
