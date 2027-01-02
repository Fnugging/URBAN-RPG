// ---------- Arched flats: the orange and the red ----------
// Two plain old New York apartment buildings that go side by side: brick, with four windows to a floor under gently arched brown hoods, and a row of little brick arches along the top.
// The orange one has a green fire escape across its middle, big arched windows with planted boxes on the floor over the street, and a brownstone ground floor with the flats' door in it.
// The red one is painted, with a dark fire escape, tall plain windows over the street, and two small shops with the flats' door between them. Those can be walked into, and are empty for now.
//
// Their fronts face +z and are 10.3 m wide. Their sides are flat, to join a row, and plain, but for the red one's right side, which has windows like its front: it's for the end of a row, on a corner. The flats are solid, but there's a way up their fire escapes, from the lowest balcony to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const ARCHFLATS_WIDTH = 10.3;
const HALF = ARCHFLATS_WIDTH / 2, FRONT = 4.5, BACK = -4.5, DEEP = -1;
const LOW = 3.4, FLOORS = [6.7, 9.6, 12.5, 15.4], RISE = 2.9, ROOF = 18.3, TOP = 18.6, OVER = .55, COLUMNS = [-3.85, -1.3, 1.3, 3.85];
const ESCAPE = { middle: 0, floors: [FLOORS[0] - RISE, ...FLOORS], rise: RISE, top: TOP, over: OVER, colors: [0x1c4a3e, 0x3a8062] };

// The red one's shops. x0, x1: the inside of its room. door: the middle of that. bay: its window [from, to, panes across, panes up]. room: the colours of its walls, their lower part, the rail, and the floor's two
const T = .2, BACKWALL = -3.6, CEIL = 3, HEAD = 2.65, DOORWAY = { w: 1.2, h: 2.15 }, HALL = .9, GAP = .62;   // HALL: the middle of the flats' door, and GAP: half the opening it's set back in
const SHOPS = [
  { x0: -4.95, x1: -.2, door: -1.15, bay: [-4.93, -2.05, 4, 3], face: 0x948ca0, light: 0xb2aaba, dark: 0x6c6480, wood: 0x2e5a50, paint: 0x2e6b5a, room: [0xe8ecd8, 0x4a8a76, 0x28504a, 0xc89058, 0xa06c44] },
  { x0: 2, x1: 4.95, door: 2.85, bay: [3.75, 4.93, 2, 1], face: 0x5c3c40, light: 0x7c5450, dark: 0x432a34, wood: 0x352b48, paint: 0xc8483c, room: [0xf2d8b4, 0x8c4a48, 0x4a2838, 0x8c6858, 0x6c4c48] },
];

const COLORS = { orange: { brick: 0xe0703c, light: 0xf2904e, dark: 0xae4c38 }, red: { brick: 0xc83c38, light: 0xda5044, dark: 0x982c3a } };
const C = {
  hood: 0x744838, hoodLight: 0x966250, brown: 0x80584e, brownLight: 0xa0746a, brownDark: 0x5c3e3e, sash: 0x322a48, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3,
  black: 0x2b2442, blackLight: 0x443a62, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, leaf: 0x3f9a4c, leafDark: 0x2a7046, planter: 0x4c4464, step: 0x9a8aa0,
};

// What can be stood on and what's in the way (see solid.js)
const solid = (shops) => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - .4); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(-4, -2.8, -2, -.8, ROOF + 1.6, ROOF); add(-.2, 2, -3, -1.1, ROOF + 2.2, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  if (!shops) { wall(-HALF, HALF, BACK, F, ROOF); return list; }
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, .035); wall(-HALF, HALF, BACK, BACKWALL);
  const [A, B] = SHOPS; wall(-HALF, A.x0, BACK, F); wall(B.x1, HALF, BACK, F); wall(A.x1, B.x0, BACK, F - .4); wall(A.x1, HALL - GAP, F - .4, F); wall(HALL + GAP, B.x0, F - .4, F); wall(A.x1, B.x0, F - .4, F, LOW, 2.4);
  for (const { x0, x1, door } of SHOPS) { const a = door - DOORWAY.w / 2, b = door + DOORWAY.w / 2; wall(x0, a, F - T, F); wall(b, x1, F - T, F); wall(a, b, F - T, F, LOW, DOORWAY.h); }
  list.home = SHOPS.map(({ x0, x1 }) => [x0, x1, BACKWALL, F - T, lift(0), lift(CEIL)]);   // the camera goes through their walls
  list.doors = SHOPS.map((shop) => ({ x: shop.door, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOORWAY.w, h: DOORWAY.h, color: shop.wood, dark: C.black, window: true }));
  return list;
};
export const orangeflatsSolid = solid(false), redflatsSolid = solid(true);

function geometry(seed, shops) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, B = COLORS[shops ? 'red' : 'orange'];
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, B.brick, -HALF, HALF, LOW, ROOF - .05, BACK, F, -.05);
  if (shops) { box(null, B.brick, -HALF, HALF, DEEP, LOW, BACK, BACKWALL - .02, 0); for (const d of [-1, 1]) box(null, d < 0 ? SHOPS[0].face : SHOPS[1].face, d < 0 ? -HALF : 4.97, d < 0 ? -4.97 : HALF, DEEP, LOW, BACKWALL - .02, F, 0); }
  else { box(null, B.brick, -HALF, HALF, DEEP, LOW, BACK, F - .3, 0); box(null, C.brown, -HALF, HALF, DEEP, LOW, F - .3, F, 0); }
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? B.light : B.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-4.75, -2.58, 0, 2.58, 4.75]) if (rand() < (shops ? .35 : .6)) bricks(front, x * .985, y + .4 + rand() * 1.8);
  for (const m of sides) for (let i = 0; i < 12; i++) bricks(m, -3.4 + rand() * 6.8, 1 + i * 1.4);
  for (let i = 0; i < 8; i++) bricks(back, (i % 2 ? 1 : -1) * (.2 + rand() * .3) * 9, 1.4 + i * 2);

  // ---- windows. hood: 'arch' (a brown arch over it), 'flat' (a thin line of stone) or none ----
  function windowAt(m, w, h, { hood, cool = false, pair = false } = {}) {
    const f = .09, own = .02 + .96 * rand();
    box(m, C.sash, -w - .06, w + .06, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    for (const u of pair ? [-w / 2, w / 2] : [0]) { const y = h * (cool ? .56 : .14); lit(2 + own, () => slab(m, C.shine, [[u - .3, y], [u - .12, y], [u + .16, y + h * .28], [u - .02, y + h * .28]], 0, .088, 0)); }
    for (const [p, q] of [[-w, -w + f], [w - f, w], ...(pair ? [[-.07, .07]] : [])]) box(m, C.sash, p, q, 0, h, .08, .16, .012);
    for (const [p, q] of [[0, f], pair ? [h * .74, h * .74 + .08] : [h * .5 - .045, h * .5 + .045], [h - f, h]]) box(m, C.sash, -w, w, p, q, .08, .165, .012);
    box(m, hood ? C.hood : C.metalDark, -w - .15, w + .15, -.19, -.04, 0, .22, .028);
    if (hood === 'arch') {
      const n = 8, W = w + .2, up = pair ? .34 : .2, line = (y) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * W, h + y + up * (1 - u * u)]; });
      slab(m, C.hood, [...line(.22), ...line(-.02).reverse()], 0, .17, .022); slab(m, C.hoodLight, [...line(.32), ...line(.22).reverse()], 0, .28, .022);
      for (const d of [-1, 1]) box(m, C.hood, d * W - .09, d * W + .09, h - .2, h + .3, 0, .22, .022);
      slab(m, C.sash, [...line(0).slice(1, -1), [-w, h], [w, h]], .0, .07, 0);
    }
    if (hood === 'flat') box(m, C.brownDark, -w - .1, w + .1, h + .07, h + .16, 0, .1, .02);
    if (cool) { box(m, C.metal, -.32, .32, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.25, .25, k, k + .05, .55, .565, 0); }
  }
  const COOL = shops ? ['0,0', '3,2'] : ['0,0', '3,1', '3,2', '0,3'];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .58, 0), .5, i === 3 ? 1.36 : 1.6, { hood: 'arch', cool: COOL.includes(k + ',' + i) }));
    for (const x of [-3.6, -1.2, 1.2, 3.6]) windowAt(put(back, x, y + .6, 0), .5, 1.5, { cool: rand() < .1 });
  });
  for (const y of [1, 4.1]) for (const x of [-3.6, -1.2, 1.2, 3.6]) windowAt(put(back, x, y, 0), .5, 1.5);

  // ---- along the top: a row of little brick arches, teeth over those, and a thin dark cornice ----
  {
    const n = 11, u = HALF / n, r = u - .1, y0 = TOP - 1, y1 = TOP - .52;
    for (let i = 0; i < n; i++) slab(front, B.light, [[u, y0], [u, y1], [-u, y1], [-u, y0], ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI * (1 - k / 8); return [r * Math.cos(a), y0 + .02 + r * .8 * Math.sin(a)]; })].map(([x, y]) => [x - HALF + u * (i * 2 + 1), y]), 0, .13, .014);
    box(front, B.brick, -HALF, HALF, y1, TOP - .2, 0, .2, .025); for (let i = 0; i < 34; i++) { const x = -HALF + .1 + i * (HALF * 2 - .2) / 33; box(front, B.light, x - .07, x + .07, TOP - .36, TOP - .2, .2, .32, .012); }
    box(front, C.hood, -HALF, HALF, TOP - .2, TOP, 0, OVER, .045);
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, B.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, B.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, B.light, -.2, 2, ROOF, ROOF + 2.05, -3, -1.1, -.05); box(null, C.black, -.32, 2.12, ROOF + 2.05, ROOF + 2.2, -3.12, -.98, -.045);
  { const m = at(.9, ROOF, -1.1); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, B.dark, -4, -2.8, ROOF, ROOF + 1.45, -2, -.8, -.05); box(null, C.brownDark, -4.1, -2.7, ROOF + 1.45, ROOF + 1.6, -2.1, -.7, -.04); for (const x of [-3.7, -3.1]) for (const z of [-1.65, -1.15]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), B.light, null, -.03);

  // a door that doesn't open, set in the wall
  const door = (m, w, h, hex, light) => { box(m, C.black, -w - .1, w + .1, .0, h + .1, 0, .04, .015); box(m, hex, -w, w, .03, h, .04, .1, .018); box(m, light, -w + .13, w - .13, .18, .8, .1, .125, .012); lit(4.5, () => box(m, C.lamp, -w + .18, w - .18, .98, h - .2, .1, .13, .018)); ball(m, C.yellow, w - .1, .92, .15, .045); };

  escapeShape(kit, front, shops ? { ...ESCAPE, colors: [0x2c2450, 0x4b4278] } : ESCAPE);
  if (!shops) {
    // ---- the floor over the street: a tall window between two wide ones with boxes of ivy ----
    for (const [x, w] of [[-3.3, .98], [0, .6], [3.3, .98]]) {
      const m = put(front, x, 4.15, 0); windowAt(m, w, 1.75, { hood: 'arch', pair: w > .8 });
      if (!x) continue;   // (the fire escape's lowest balcony is there)
      box(m, C.planter, -w - .2, w + .2, -.5, -.08, .08, .56, .03); box(m, C.blackLight, -w - .24, w + .24, -.12, -.04, .06, .6, .02);
      for (let k = 0, n = Math.round(w * 9); k < n; k++) { const u = -w - .06 + (w * 2 + .12) * k / (n - 1); ball(m, k % 2 ? C.leaf : C.leafDark, u, .04 + rand() * .09, .28 + rand() * .16, .13 + rand() * .05, -.018); }
    }
    // ---- the ground floor: brownstone, with a ledge over it, two low windows behind bars, and the flats' door ----
    box(front, C.brownLight, -HALF, HALF, LOW - .14, LOW + .06, 0, .2, .03); box(front, C.brownDark, -HALF, HALF, DEEP, .34, 0, .1, .025);
    for (const y of [1.15, 1.95, 2.75]) for (const [p, q] of [[-HALF, -4.35], [-2.15, -.98], [.98, 2.05], [4.45, HALF]]) box(front, C.brownDark, p + .02, q - .02, y, y + .035, 0, .012, 0);
    for (const [x, w] of [[-3.25, .8], [3.25, .9]]) {
      const m = put(front, x, .95, 0); windowAt(m, w, 1.5, { hood: 'flat', pair: true });
      for (let k = 0; k <= 8; k++) { const u = -w + w * 2 * k / 8; box(m, C.black, u - .02, u + .02, -.02, 1.52, .26, .3, -.012); } for (const y of [.1, .75, 1.4]) box(m, C.black, -w - .05, w + .05, y, y + .05, .25, .31, -.012);
    }
    door(put(front, 0, .05, 0), .52, 2.1, 0x3c3050, 0x584a74); for (const d of [-1, 1]) box(front, C.brownLight, d * .8 - .14, d * .8 + .14, -.2, 2.42, 0, .16, .025); box(front, C.brownLight, -1.05, 1.05, 2.42, 2.66, 0, .28, .03);
    box(front, C.step, -.66, .66, -.4, .05, 0, .34, .02); lit(4.5, () => ball(front, C.yellow, 0, 2.86, .16, .1, -.02));
  } else {
    for (const x of COLUMNS) windowAt(put(front, x, 4.1, 0), .52, 2, { hood: 'flat', cool: x === COLUMNS[0] });   // the plain tall windows over the street
    // ---- the flats' door, between the shops, in red like the wall ----
    {
      const a = SHOPS[0].x1 + .02, b = SHOPS[1].x0 - .02, m = at(HALL, .035, F - .4);
      box(null, B.brick, a, b, 2.4, LOW, F - .4, F, 0); box(null, B.dark, a, b, DEEP, LOW, BACKWALL - .02, F - .4, 0); for (const [p, q] of [[a, HALL - GAP], [HALL + GAP, b]]) { box(null, B.brick, p, q, DEEP, LOW, F - .4, F, 0); box(front, B.dark, p + .02, q - .02, -.2, .3, 0, .06, .02); }
      door(m, .48, 2.15, 0x3c3050, 0x584a74); box(null, C.step, HALL - GAP, HALL + GAP, -.4, .035, F - .4, F + .1, 0);
      for (const d of [-1, 1]) { const x = HALL + d * .84; box(front, C.black, x - .08, x + .08, 2.42, 2.78, 0, .16, .02); lit(4.5, () => box(front, C.lamp, x - .05, x + .05, 2.46, 2.7, .16, .19, 0)); }   // a lamp either side of it
    }
    // ---- the shops ----
    SHOPS.forEach((shop, n) => {
      const { x0, x1, door: at0, bay: [p, q, across, high], face, light, dark, wood, room } = shop, H = HEAD, a = at0 - DOORWAY.w / 2, b = at0 + DOORWAY.w / 2, X0 = n ? x0 - .02 : -HALF, X1 = n ? HALF : x1 + .02;
      box(null, face, X0, X1, H, LOW, F - T, F, 0); box(front, light, X0, X1, LOW - .14, LOW + .06, 0, .2, .03); box(front, dark, X0 + .2, X1 - .2, H + .14, LOW - .24, 0, .07, .02);   // its board, with nothing on it yet
      const pier = (u, v) => { box(front, face, u, v, DEEP, H, -T, .05, .02); box(front, light, u, v, DEEP, .28, -.1, .1, .02); };
      if (n) { pier(x0 - .02, a); pier(b, p); } else { pier(q, a); pier(b, x1 + .02); }
      box(front, wood, p, q, DEEP, .55, -T, .02, .015); box(front, light, p, q, .55, .64, -T, .12, .02); for (const [u, v, y0, y1] of [[p, p + .07, .64, H], [q - .07, q, .64, H], [p, q, H - .08, H]]) box(front, wood, u, v, y0, y1, -.14, .05, .01);
      for (let i = 1; i < across; i++) { const x = p + (q - p) * i / across; box(front, wood, x - .025, x + .025, .64, H, -.12, .03, .006); } for (let i = 1; i < high; i++) { const y = .64 + (H - .64) * i / high; box(front, wood, p, q, y - .025, y + .025, -.12, .03, .006); }
      box(front, wood, a, b, DOORWAY.h, DOORWAY.h + .09, -T, .04, .012); lit(4.5, () => box(front, C.lamp, a, b, DOORWAY.h + .09, H, -.12, -.06, 0)); box(front, C.step, a, b, -.4, .04, -T, .22, .02);

      // inside: one empty room
      const inside = (hex, u, v, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, u, v, y0, y1, z0, z1, ink); kit.light = 0; }, Z0 = BACKWALL, Z1 = F - T, Y = CEIL, [plaster, low, rail, plank, plankDark] = room;
      inside(plank, x0, x1, -.2, .035, Z0, F - .02); for (let i = 0, k = Math.round((x1 - x0) / .36); i < k; i++) { const w = (x1 - x0) / k, x = x0 + i * w; inside(plankDark, x, x + .025, .03, .04, Z0, Z1); const z = Z0 + .6 + (i * 2.7) % 6.6; inside(plankDark, x, x + w, .03, .04, z, z + .025); }   // floorboards
      inside(plaster, x0 - .015, x1 + .015, Y, Y + .03, Z0, Z1 + .02);
      for (const [u, v, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .015, Z0, Z1, -1, 0], [x0 - .015, x0, Z0, Z1, 1, 0]]) {
        const e = (hex, y0, y1, o) => inside(hex, u + Math.min(0, dx * o), v + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
        e(plaster, 0, Y, .004); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03);
      }
      inside(plaster, x0, x1, H, Y, Z1 - .012, Z1);
      for (const x of n ? [(x0 + x1) / 2] : [x0 + 1.2, x1 - 1.2]) for (const z of [-1.7, 2]) { box(null, INK, x - .012, x + .012, 2.7, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.62, z), shop.paint, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.52, z, .11, 0); kit.light = 0; }
    });
  }

  // ---- the red one's right side, which faces a street where it stands on a corner: the flats' windows there, from the floor over the shops up, like the ones on its front ----
  if (shops) for (const x of [-3.2, -1.07, 1.07, 3.2]) {
    windowAt(put(sides[1], x, 4.1, 0), .52, 2, { hood: 'flat' });
    FLOORS.forEach((y, i) => windowAt(put(sides[1], x, y + .58, 0), .5, i === 3 ? 1.36 : 1.6, { hood: 'arch', cool: ['-3.2,0', '3.2,1', '-3.2,2'].includes(x + ',' + i) }));
  }

  const out = kit.finish();
  if (shops) out.userData.rooms = SHOPS.map(({ x0, x1 }) => [(x0 + x1) / 2, 2.35 + PAVEMENT, .4]);   // where each shop's light comes from, for lamplight.js
  return out;
}
export const orangeflatsGeometry = ({ seed = 1 } = {}) => geometry(seed, false), redflatsGeometry = ({ seed = 1 } = {}) => geometry(seed, true);
