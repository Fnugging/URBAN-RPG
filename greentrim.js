// ---------- White building with green trim ----------
// A narrow old New York house of flats: cream-painted brick over a base of rough red and brown stone, with bright green lintels, sills and a carved green cornice.
// Its windows get shorter floor by floor. The way in is a dark doorway in the base, at street level, with a lamp on either side.
//
// Its front faces +z and is 6.8 m wide. Its sides are flat, to join a row, and plain. It's solid, but its roof can be stood on.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

export const GREENTRIM_WIDTH = 6.8;
const HALF = GREENTRIM_WIDTH / 2, FRONT = 4.5, BACK = -4.5, DEEP = -1, BASE = 2.75, ROOF = 14, TOP = 14.3, OVER = .72;
const COLUMNS = [-2.15, 0, 2.15], ROWS = [[3.1, 2.15], [6.05, 1.9], [8.65, 1.65], [11.05, 1.5]];   // the windows' middles, and each floor's sill and how tall its windows are
const DOOR = 2.15, WAY = .62, TALL = 2.25, IN = .55;   // the doorway: its middle, half its width, its height and how deep it is

const C = {
  wall: 0xf3e6cf, wallLight: 0xfff6e2, wallDark: 0xd9c6b4, green: 0x18a552, greenLight: 0x35c86c, greenDark: 0x0f6b45, stone: [0xc4513c, 0xd96a48, 0xa8403c, 0x8a6a5a, 0x7a5c56, 0x9a7a64], mortar: 0x54304a,
  roof: 0x43365f, sash: 0xe6dccf, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, black: 0x2b2442, blackLight: 0x443a62, yellow: 0xffd021, lamp: 0xffe9bd, brick: 0xb4583e,
};

// What can be stood on and what's in the way (see solid.js)
export const greentrimSolid = (() => {
  const list = [], add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, top + PAVEMENT, bottom === undefined ? undefined : bottom + PAVEMENT]), F = FRONT, a = DOOR - WAY, b = DOOR + WAY;
  add(-HALF, HALF, BACK, F - IN, ROOF); add(-HALF, a, F - IN, F, ROOF); add(b, HALF, F - IN, F, ROOF); add(a, b, F - IN, F, ROOF, TALL); add(a, b, F - IN, F, .03);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - 1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-.6, 1.5, -2.9, -.7, ROOF + 2.2, ROOF); add(-2.7, -1.6, -1, .6, ROOF + 1.5, ROOF);
  return list;
})();

export function greentrimGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)], a = DOOR - WAY, b = DOOR + WAY;
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.wall, -HALF, HALF, BASE, ROOF - .05, BACK, F, -.05);
  box(null, C.mortar, -HALF, HALF, DEEP, BASE, BACK, F - IN, 0); box(null, C.mortar, -HALF, a, DEEP, BASE, F - IN, F, 0); box(null, C.mortar, b, HALF, DEEP, BASE, F - IN, F, 0); box(null, C.mortar, a, b, TALL, BASE, F - IN, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .4, 6, 8).translate(x, (TOP + DEEP) / 2 - .2, z), INK);
  // the base: courses of long rough stones, red and brown, with gaps for the doorway and the two low windows
  const LOW = [.52, 1.12], holes = [[a - .13, b + .13, -1, TALL + .14], ...[-2.15, 0].map((x) => [x - .62, x + .62, LOW[0] - .16, LOW[0] + LOW[1] + .1])], N = 11, H = (BASE + .3) / N;
  for (let k = 0; k < N; k++) {
    const y = -.3 + k * H; let x = -HALF;
    while (x < HALF - .01) {
      let to = Math.min(HALF, x + .45 + rand() * .75); if (HALF - to < .3) to = HALF;
      let parts = [[x, to]]; for (const [h0, h1, y0, y1] of holes) if (y + H > y0 && y < y1) parts = parts.flatMap(([p, q]) => [[p, Math.min(q, h0)], [Math.max(p, h1), q]]).filter(([p, q]) => q - p > .06);
      const hex = C.stone[Math.floor(rand() * C.stone.length)], out = .05 + rand() * .05;
      for (const [p, q] of parts) box(front, hex, p + .012, q - .012, y + .012, y + H - .012, 0, out, 0);
      x = to;
    }
  }
  for (const m of [...sides, back]) box(m, C.stone[4], m === back ? -HALF : BACK, m === back ? HALF : F, BASE - .04, BASE + .06, 0, .05, .02);
  // bricks showing here and there
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.wallLight : C.wallDark, x + u - w / 2, x + u + w / 2, y + k * .22, y + k * .22 + .17, 0, .03, 0); };
  for (const [x, y] of [[-1.08, 3.6], [1.1, 5.4], [-1.05, 7.4], [1.1, 8.3], [-2.9, 5.5], [1.05, 10.9], [-1.1, 10.4], [2.95, 8.2], [-1.08, 12.2]]) bricks(front, x, y);
  for (const m of sides) for (let i = 0; i < 9; i++) bricks(m, -3.4 + rand() * 6.8, 3.4 + i * 1.05);

  // ---- windows: white sashes under a green lintel with a cap to it, over a green sill ----
  function windowAt(m, h, { cool = false, w = .56 } = {}) {
    const f = .1, own = .02 + .96 * rand();
    box(m, C.black, -w - .05, w + .05, -.04, h + .05, 0, .06, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    box(m, C.green, -w - .16, w + .16, -.18, -.02, 0, .24, .03);
    box(m, C.green, -w - .14, w + .14, h + .04, h + .22, 0, .17, .03); box(m, C.greenLight, -w - .22, w + .22, h + .22, h + .31, 0, .27, .03);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  ROWS.forEach(([y, h], i) => COLUMNS.forEach((x, k) => {
    if (!i && k === 2) windowAt(put(front, x, y + .85, 0), h - .85, { w: .48 });   // (a small one over the doorway)
    else windowAt(put(front, x, y, 0), h, { cool: i === 2 && k !== 1 });
    windowAt(put(back, x, y, 0), Math.min(h, 1.8), { cool: i === 1 && k === 0 });
  }));
  // the two low windows in the stone, behind green bars
  for (const x of [-2.15, 0]) {
    const m = put(front, x, LOW[0], 0), w = .5, h = LOW[1], own = .02 + .96 * rand();
    box(m, C.sash, -w - .08, w + .08, -.02, h + .08, 0, .09, .025); lit(1 + own, () => box(m, C.glass, -w, w, .06, h, .09, .1, 0)); box(m, C.sash, -w, w, h * .5 - .03, h * .5 + .05, .1, .125, 0);
    box(m, C.green, -w - .14, w + .14, -.16, -.02, 0, .26, .03);
    for (let i = 0; i < 6; i++) { const u = -w + .04 + i * (w * 2 - .08) / 5; box(m, C.greenDark, u - .018, u + .018, 0, h, .19, .225, -.01); }
    for (const y of [.12, h - .14]) box(m, C.greenDark, -w - .06, w + .06, y, y + .045, .185, .235, -.01);
  }

  // ---- the doorway, with its door at the back of it ----
  {
    const m = at(DOOR, 0, F - IN), w = WAY;
    box(m, C.black, -w, w, 0, TALL, 0, .03, 0); box(m, C.blackLight, -w + .1, w - .1, .06, TALL - .12, .03, .09, .025); lit(4.5, () => box(m, C.lamp, -w + .28, w - .28, 1.2, TALL - .32, .09, .12, .02));
    box(m, C.black, -.025, .025, 1.2, TALL - .32, .12, .14, 0); box(m, C.black, -w + .28, w - .28, .26, .9, .09, .12, .02); ball(m, C.yellow, w - .19, 1.04, .15, .05);
    for (const d of [-1, 1]) box(m, C.black, d < 0 ? -w - .01 : w - .03, d < 0 ? -w + .03 : w + .01, 0, TALL, .03, IN, 0); box(m, C.black, -w, w, TALL - .04, TALL + .01, .03, IN, 0);
    for (const d of [-1, 1]) box(front, C.black, DOOR + d * (w + .05) - .07, DOOR + d * (w + .05) + .07, 0, TALL + .12, 0, .15, .025); box(front, C.black, a - .12, b + .12, TALL, TALL + .13, 0, .17, .025);
    box(null, C.stone[3], a, b, -.4, .03, F - IN, F + .1, 0);
    for (const x of [a - .32, b + .32]) { box(front, C.black, x - .05, x + .05, 2.12, 2.3, 0, .16, .02); lit(4.5, () => ball(front, C.yellow, x, 2.06, .2, .1, -.02)); }   // its lamps
  }

  // ---- the cornice: a green panelled band, with carved brackets at both ends and in the middle, and small ones between ----
  box(front, C.greenDark, -HALF, HALF, TOP - 1, TOP - .42, 0, .1); box(front, C.greenLight, -HALF, HALF, TOP - 1.1, TOP - .96, 0, .2, .03);
  box(front, C.green, -HALF, HALF, TOP - .44, TOP - .24, 0, .54); box(front, C.greenLight, -HALF, HALF, TOP - .24, TOP, 0, OVER, .05);
  const bracket = (x, w, drop) => slab(new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, TOP - 1, 0)), C.greenLight, [[0, -drop], [.16, -drop + .04], [.3, .04], [.33, .28], [.52, .46], [.52, .6], [0, .6]], 0, w, -.03);
  for (const x of [-HALF + .2, 0, HALF - .2]) bracket(x, .26, .34);
  for (const d of [-1, 1]) for (let i = 1; i < 6; i++) { const x = d * i * (HALF - .2) / 6; bracket(x, .13, 0); }
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const x = d * (i + .5) * (HALF - .2) / 6; box(front, C.green, x - .13, x + .13, TOP - .86, TOP - .54, .1, .14, .015); }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.wallDark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.wallDark, -HALF, HALF, ROOF - .05, TOP, F - .3, F, 0);
  box(null, C.wallDark, -.6, 1.5, ROOF, ROOF + 2.05, -2.9, -.7, -.05); box(null, C.green, -.72, 1.62, ROOF + 2.05, ROOF + 2.2, -3.02, -.58, -.045);
  { const m = at(.45, ROOF, -.7); box(m, C.greenDark, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.brick, -2.7, -1.6, ROOF, ROOF + 1.35, -1, .6, -.05); box(null, C.stone[4], -2.8, -1.5, ROOF + 1.35, ROOF + 1.5, -1.1, .7, -.04);
  for (const z of [-.55, .15]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(-2.15, ROOF + 1.75, z), C.brick, null, -.03);
  return kit.finish();
}
