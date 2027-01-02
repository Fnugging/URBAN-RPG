// ---------- Grand red flats ----------
// A wide six-storey New York apartment building of the 1890s: red brick, with pale stone carved round its windows, most of all in the pairs at either end,
// stripes of stone round the top floor, a heavy black cornice, and a black fire escape down the middle. At street level there's a cream-coloured shop front with a green awning on
// the left, a black one on the right, and the flats' front door between them.
//
// Its front faces +z and is 14 m wide. Its sides are flat, to join a row, and plain. Both shops can be walked into, and are empty for now.
// The flats are solid, but the fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const GRANDFLATS_WIDTH = 14;
const HALF = GRANDFLATS_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const FLOORS = [4.15, 7.1, 10.05, 13, 15.95], RISE = 2.95, LOW = 3.75, ROOF = 19.6, TOP = 19.9, OVER = .95;
const COLUMNS = [-6.1, -4.35, -2.62, -.75, 1.25, 3.55, 5.55], ENDS = [0, 1, 5, 6], HALL = .25;   // the windows' middles, which of them are the grand ones, and the middle of the flats' front door
const ESCAPE = { middle: HALL, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2c2450, 0x4b4278] };

// The two shops. x0, x1: the inside of its room. door: the middle of that. bays: its windows, each [from, to, how many panes]. room: the colours of its walls, their lower part, the rail, and the floor's two
const T = .2, BACKWALL = -1, CEIL = 3.15, HEAD = 2.7, OUT = 1, DOORWAY = { w: 1.25, h: 2.2 };
const SHOPS = [
  { x0: -6.8, x1: -1, door: -2.55, bays: [[-6.76, -3.44, 4], [-1.66, -1.02, 1]], wood: 0xefdcc0, light: 0xfff0d8, dark: 0xc9a890, board: 0xefdcc0, awning: [0x1f6b48, 0x2f8f5c, 0xfff0d8], paint: 0x2f6b4c, room: [0xf4e4c0, 0x3a7a5a, 0x2a4a4a, 0xd8a468, 0xb98250] },
  { x0: 1.5, x1: 6.8, door: 2.4, bays: [[3.3, 6.76, 4]], wood: 0x2b2442, light: 0x443a62, dark: 0x1f1834, board: 0x1f1834, awning: null, paint: 0x443a62, room: [0xe8cfa8, 0x5a2a3a, 0x35203c, 0x7a5a6a, 0x5f4458] },
];

const C = {
  brick: 0xb02c38, light: 0xca4344, dark: 0x82203a, stone: 0xdcb890, stoneLight: 0xf2d6ac, stoneDark: 0xa87a64, sash: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3,
  black: 0x2b2442, blackLight: 0x443a62, blackDark: 0x1f1834, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd,
};

// What can be stood on and what's in the way (see solid.js)
export const grandflatsSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]);
  wall(-HALF, HALF, BACK, F, ROOF, CEIL); add(-HALF, HALF, BACK, F, .035); wall(-HALF, HALF, BACK, BACKWALL);
  wall(-HALF, SHOPS[0].x0, BACK, F); wall(SHOPS[0].x1, SHOPS[1].x0, BACK, F - .4); wall(SHOPS[1].x1, HALF, BACK, F);
  for (const x of [SHOPS[0].x1, SHOPS[1].x0 - .4]) wall(x, x + .4, F - .4, F); wall(SHOPS[0].x1, SHOPS[1].x0, F - .4, F, LOW, 2.4);   // round the flats' doorway
  for (const { x0, x1, door } of SHOPS) { const a = door - DOORWAY.w / 2, b = door + DOORWAY.w / 2; wall(x0, a, F - T, F); wall(b, x1, F - T, F); wall(a, b, F - T, F, LOW, DOORWAY.h); }
  add(-HALF + .1, SHOPS[0].x1 + .1, F, F + OUT, 2.8, 2.1, 2.34);   // the awning
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - 1.1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1.2, 1.4, -2.6, -.2, ROOF + 2.3, ROOF); add(-5.2, -4, 1, 2.2, ROOF + 1.6, ROOF); add(4, 5.2, 1, 2.2, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = SHOPS.map(({ x0, x1 }) => [x0, x1, BACKWALL, F - T, lift(0), lift(CEIL)]);   // the camera goes through their walls
  list.doors = SHOPS.map((shop) => ({ x: shop.door, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOORWAY.w, h: DOORWAY.h, color: shop.wood, dark: shop.dark, window: true }));
  return list;
})();

export function grandflatsGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.brick, -HALF, HALF, DEEP, LOW, BACK, BACKWALL - .02, 0); for (const d of [-1, 1]) box(null, C.brick, d < 0 ? -HALF : 6.82, d < 0 ? -6.82 : HALF, DEEP, LOW, BACKWALL - .02, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .4, 6, 10).translate(x, (TOP + DEEP) / 2 - .2, z), INK);
  // bands of stone: thin ones under the end pairs' sills, a full one at the top floor, and stripes round that
  for (const y of [FLOORS[1] + .34, FLOORS[2] + .34, FLOORS[3] + .34]) for (const [a, b] of [[-HALF, -3.5], [2.72, HALF]]) box(front, C.stone, a, b, y, y + .12, 0, .1, .025);
  box(front, C.stone, -HALF, HALF, FLOORS[4] - .08, FLOORS[4] + .14, 0, .14, .03); box(front, C.stoneLight, -HALF, HALF, FLOORS[4] + .14, FLOORS[4] + .2, 0, .2, .025);
  for (let y = FLOORS[4] + .72, i = 0; i < 5; y += .42, i++) box(front, C.stone, -HALF, HALF, y, y + .13, 0, .025, 0);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const [x, y] of [[-3.5, 5.2], [.25, 5.4], [2.4, 4.7], [-1.68, 6.4], [-3.5, 8.6], [2.4, 9.4], [.25, 8.1], [-1.7, 9.5], [-3.5, 11.6], [2.4, 12.4], [.25, 11.4], [-1.7, 12.2], [-3.5, 14.9], [2.4, 14.4], [-1.7, 15.2], [.25, 14.3]]) bricks(front, x, y);
  for (const m of sides) for (let i = 0; i < 13; i++) bricks(m, (m === sides[0] ? 1 : -1) * (-3.1 + rand() * 10.6), 1 + i * 1.4);
  for (let i = 0; i < 10; i++) bricks(back, (i % 2 ? 1 : -1) * (1.6 + rand() * 4), 1.4 + i * 1.8);

  // ---- windows, with dark frames. How each is dressed: 'step' (a stepped lintel), 'frame' (blocks of stone all the way round, and a keystone), 'grand' (columns under a curved pediment, over a shelf) or none ----
  function windowAt(m, h, { dress, cool = false } = {}) {
    const w = .52, f = .1, own = .02 + .96 * rand();
    box(m, C.sash, -w - .05, w + .05, -.04, h + .04, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    if (!dress || dress === 'step') box(m, C.stoneLight, -w - .16, w + .16, -.2, -.05, 0, .24, .03);
    if (dress === 'step') {   // blocks climbing to the middle one
      for (const d of [-1, 1]) for (const [p, q, up] of [[.13, .38, .34], [.38, .64, .24]]) slab(m, p > .3 ? C.stone : C.stoneLight, [[d * p, h + .06], [d * q, h + .06], [d * q * 1.12, h + .06 + up], [d * p * 1.12, h + .06 + up]], 0, .11, .02);
      slab(m, C.stone, [[-.12, h + .04], [.12, h + .04], [.17, h + .5], [-.17, h + .5]], 0, .17, .025);
    }
    if (dress === 'frame') {
      const n = 5, k = (h + .06) / n; for (const d of [-1, 1]) for (let i = 0; i < n; i++) { const wide = i % 2 ? .17 : .26, a = w + .07; box(m, i % 2 ? C.stoneLight : C.stone, d < 0 ? -a - wide : a, d < 0 ? -a : a + wide, -.02 + i * k, -.02 + (i + 1) * k - .02, 0, .13, .018); }
      box(m, C.stoneLight, -w - .36, w + .36, -.2, -.04, 0, .26, .03); box(m, C.stone, -w - .33, w + .33, h + .06, h + .28, 0, .15, .025); box(m, C.stoneLight, -w - .38, w + .38, h + .28, h + .37, 0, .24, .025);
      slab(m, C.stoneLight, [[-.13, h + .04], [.13, h + .04], [.19, h + .52], [-.19, h + .52]], 0, .27, .03);
    }
    if (dress === 'grand') {
      for (const d of [-1, 1]) {
        const x = d * (w + .19); box(m, C.stone, x - .1, x + .1, .04, h - .04, .03, .2, .025); box(m, C.stoneLight, x - .13, x + .13, -.04, .1, 0, .25, .02); box(m, C.stoneLight, x - .14, x + .14, h - .12, h + .04, 0, .27, .02);
        box(m, C.stone, x - .1, x + .1, -.5, -.22, 0, .2, .025);
      }
      box(m, C.stoneLight, -w - .4, w + .4, -.22, -.05, 0, .36, .03); box(m, C.stone, -w - .3, w + .3, -.44, -.24, 0, .08, .02);
      box(m, C.stone, -w - .34, w + .34, h + .05, h + .26, 0, .24, .025); box(m, C.stoneLight, -w - .42, w + .42, h + .26, h + .35, 0, .36, .025);
      const arc = (r, up) => Array.from({ length: 9 }, (_, i) => { const a = (1 - i / 8) * Math.PI; return [Math.cos(a) * r, h + .35 + Math.sin(a) * up]; });
      slab(m, C.stoneLight, arc(w + .4, .4).reverse(), 0, .32, .03); slab(m, C.stoneDark, arc(w + .2, .26).reverse(), .32, .335, 0); ball(m, C.stoneLight, 0, h + .47, .33, .085, -.015);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  const COOL = ['1,0', '6,1', '2,2', '1,2', '2,1', '5,3', '0,4', '2,4', '6,2'];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => { const end = ENDS.includes(k); windowAt(put(front, x, y + (i === 1 && end ? .72 : .62), 0), [1.7, 1.6, 1.7, 1.7, 1.6][i], { dress: i === 0 || end && i > 1 && i < 4 ? 'frame' : end && i === 1 ? 'grand' : 'step', cool: COOL.includes(k + ',' + i) }); });
    for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) windowAt(put(back, x, y + .62, 0), 1.7, { cool: rand() < .12 });
  });
  for (const x of [-5.2, -2.6, 2.6, 5.2]) windowAt(put(back, x, 1.1, 0), 1.7);

  // ---- the cornice: black, with a panelled band and big brackets ----
  box(front, C.blackDark, -HALF, HALF, TOP - 1.45, TOP - .5, 0, .12); box(front, C.blackLight, -HALF, HALF, TOP - 1.55, TOP - 1.4, 0, .22, .03);
  box(front, C.black, -HALF, HALF, TOP - .5, TOP - .26, 0, .74); box(front, C.blackLight, -HALF, HALF, TOP - .26, TOP, 0, OVER, .05);
  for (let i = 0; i <= 14; i++) {
    const x = -HALF + .16 + i * (HALF * 2 - .32) / 14, w = i % 2 ? .13 : .24;
    slab(new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, TOP - 1.4, 0)), C.blackLight, [[0, i % 2 ? .3 : -.12], [.18, i % 2 ? .32 : -.08], [.32, .34], [.36, .56], [.66, .74], [.66, .9], [0, .9]], 0, w, -.03);
    if (i < 14) { const u = x + (HALF * 2 - .32) / 28; box(front, C.blackLight, u - .22, u + .22, TOP - 1.22, TOP - .72, .12, .16, .018); }
  }

  // ---- the roof: the hut over the stairs, and two chimneys ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, -1.2, 1.4, ROOF, ROOF + 2.15, -2.6, -.2, -.055); box(null, C.black, -1.35, 1.55, ROOF + 2.15, ROOF + 2.3, -2.75, -.05, -.05);
  { const m = at(.1, ROOF, -.2); box(m, C.blackLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  for (const x of [-4.6, 4.6]) { box(null, C.dark, x - .6, x + .6, ROOF, ROOF + 1.45, 1, 2.2, -.05); box(null, C.stoneDark, x - .7, x + .7, ROOF + 1.45, ROOF + 1.6, .9, 2.3, -.04); for (const [u, z] of [[-.25, 1.35], [.25, 1.35], [-.25, 1.85], [.25, 1.85]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x + u, ROOF + 1.85, z), C.light, null, -.03); }

  escapeShape(kit, front, ESCAPE);

  // ---- the flats' front door, between the shops: glass doors set back in stone ----
  {
    const a = SHOPS[0].x1 + .025, b = SHOPS[1].x0 - .025, m = at(HALL, 0, F - .4), w = .56, h = 2.2;
    box(null, C.stoneDark, a, b, DEEP, LOW, BACKWALL - .02, F - .4, 0); box(null, C.stone, a, b, 2.4, LOW, F - .4, F, 0);
    for (const [p, q] of [[a, a + .42], [b - .42, b]]) { box(null, C.stone, p, q, DEEP, LOW, F - .4, F, 0); box(front, C.stoneLight, p + .02, q - .02, -.2, .42, 0, .1, .025); box(front, C.stoneLight, p + .02, q - .02, 2.5, 2.72, 0, .12, .025); for (const y of [.95, 1.5, 2.05]) box(front, C.stoneDark, p + .02, q - .02, y, y + .035, 0, .012, 0); }
    box(m, C.black, -w - .27, w + .27, 0, 2.4, 0, .03, 0); for (const d of [-1, 1]) { const x = d * .4; box(m, C.blackLight, x - .37, x + .37, .03, h, .03, .09, .02); lit(4.5, () => box(m, C.lamp, x - .24, x + .24, .5, h - .16, .09, .12, .018)); ball(m, C.yellow, d * .09, 1.05, .15, .045); }
    box(null, C.stoneDark, a + .42, b - .42, -.4, .035, F - .4, F + .12, 0);
    box(front, C.stoneLight, a - .02, b + .02, 3.52, LOW + .06, 0, .3, .03); box(front, C.stone, a + .06, b - .06, 2.84, 3.4, 0, .06, .02); lit(4.5, () => ball(front, C.yellow, HALL, 3.02, .2, .11, -.02));
  }

  // ---- the shops ----
  const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
  SHOPS.forEach((shop, n) => {
    const { x0, x1, door, wood, light, dark, room } = shop, H = HEAD, A = n ? x0 : -HALF, B = n ? HALF : x1, a = door - DOORWAY.w / 2, b = door + DOORWAY.w / 2;
    box(null, wood, A, B, H, LOW, F - T, F, 0);
    const post = (x, w = .1) => { box(front, wood, x - w, x + w, DEEP, H, -T, .1, .03); box(front, light, x - w - .04, x + w + .04, DEEP, .26, -.1, .15, .025); box(front, light, x - w - .04, x + w + .04, H - .14, H, -.05, .15, .02); };
    for (const [p, q, m] of shop.bays) {
      box(front, wood, p, q, DEEP, .5, -T, .05, .02); for (let i = 0; i < m; i++) { const w = (q - p) / m; box(front, n ? light : dark, p + i * w + .1, p + (i + 1) * w - .1, .12, .4, .05, .08, .012); }
      box(front, light, p, q, .5, .58, -T, .11, .02); box(front, wood, p, q, 2.18, 2.24, -.1, .06, .008); for (let i = 1; i < m; i++) { const x = p + (q - p) * i / m; box(front, wood, x - .04, x + .04, .5, H, -.1, .07, .01); }
    }
    for (const x of [A + .12, a - .1, b + .1, B - .1]) post(x);
    box(front, wood, a - .02, b + .02, DOORWAY.h, DOORWAY.h + .1, -T, .06, .015); lit(4.5, () => box(front, C.lamp, a, b, DOORWAY.h + .1, H, -.12, -.06, 0)); box(front, C.stoneDark, a, b, -.4, .04, -T, .25, .02);
    // the board over it, with nothing on it yet, and a ledge over that
    box(front, light, A + .02, B - .02, H + .06, LOW - .2, 0, .14, .03); box(front, n ? shop.board : 0xfbeed6, A + .16, B - .16, H + .18, LOW - .32, .14, .17, .012); box(front, light, A, B, LOW - .2, LOW + .04, 0, .32, .035);
    if (n) for (const x of [A + .5, B - .5]) { box(front, C.stoneLight, x - .16, x + .16, 3.06, 3.38, .17, .19, .01); box(front, C.yellow, x - .09, x + .09, 3.13, 3.31, .19, .205, 0); }   // gold squares at its ends
    else for (let i = 0; i < 5; i++) {   // little lamps on bent arms, shining on it
      const x = A + .7 + i * (B - A - 1.4) / 4; box(front, C.black, x - .02, x + .02, LOW + .02, LOW + .2, .24, .28, -.01); box(front, C.black, x - .02, x + .02, LOW + .17, LOW + .21, .24, .6, -.01);
      add(new THREE.CylinderGeometry(.04, .13, .16, 8).translate(x, LOW + .1, F + .6), C.black, null, -.015); lit(4.5, () => ball(front, C.yellow, x, LOW + .01, .6, .06, 0));
    }
    if (shop.awning) {
      const [deep, bright, hem] = shop.awning, p = A + .1, q = B + .02, m = 14, on = (u, o, y) => [p + (q - p) * u, y, F + .15 + o * (OUT - .15)];
      for (let j = 0; j < m; j++) {
        const u = j / m, w = (j + 1) / m, hex = j % 2 ? hem : bright;
        quad(hex, on(u, 0, 2.82), on(u, 1, 2.34), on(w, 1, 2.34), on(w, 0, 2.82)); quad(deep, on(w, 0, 2.79), on(w, 1, 2.31), on(u, 1, 2.31), on(u, 0, 2.79)); quad(deep, on(w, .98, 2.34), on(w, .98, 2.1), on(u, .98, 2.1), on(u, .98, 2.34));
        quad(hex, on(u, 1, 2.34), on(u, 1, 2.1), on(w, 1, 2.1), on(w, 1, 2.34));
      }
      for (const [y, o] of [[2.1, 1], [2.34, 1], [2.83, .02]]) add(new THREE.CylinderGeometry(.028, .028, q - p, 5, 4).rotateZ(Math.PI / 2).translate(...on(.5, o, y)), INK);
      for (const u of [0, 1]) { const e = [on(u, 0, 2.79), on(u, 1, 2.31), on(u, 1, 2.1), on(u, 0, 2.62)]; quad(bright, ...e); quad(bright, ...e.reverse()); }
    }

    // inside: one empty room
    const inside = (hex, p, q, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, p, q, y0, y1, z0, z1, ink); kit.light = 0; }, Z0 = BACKWALL, Z1 = F - T, Y = CEIL, [plaster, low, rail, plank, plankDark] = room;
    inside(plank, x0, x1, -.2, .035, Z0, F - .02); for (let i = 0, k = Math.round((x1 - x0) / .36); i < k; i++) { const w = (x1 - x0) / k, x = x0 + i * w; inside(plankDark, x, x + .025, .03, .04, Z0, Z1); const z = Z0 + .6 + (i * 2.7) % 7.6; inside(plankDark, x, x + w, .03, .04, z, z + .025); }   // floorboards
    inside(plaster, x0 - .02, x1 + .02, Y, Y + .03, Z0, Z1 + .02);
    for (const [p, q, z0, z1, dx, dz] of [[x0, x1, Z0 - .02, Z0, 0, 1], [x1, x1 + .02, Z0, Z1, -1, 0], [x0 - .02, x0, Z0, Z1, 1, 0]]) {
      const e = (hex, y0, y1, o) => inside(hex, p + Math.min(0, dx * o), q + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(plaster, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(rail, 0, .14, .03);
    }
    inside(plaster, x0, x1, H, Y, Z1 - .012, Z1);
    for (const x of [x0 + 1.5, x1 - 1.5]) for (const z of [1.1, 5]) { box(null, INK, x - .012, x + .012, 2.76, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .3, .2, 10).translate(x, 2.68, z), shop.paint, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.58, z, .11, 0); kit.light = 0; }
  });

  const out = kit.finish();
  out.userData.rooms = SHOPS.map(({ x0, x1 }) => [(x0 + x1) / 2, 2.4 + PAVEMENT, 3.6]);   // where each shop's light comes from, for lamplight.js
  return out;
}
