// ---------- Brick house with a red door ----------
// A low, plain New York house of flats, three storeys of brown-red brick: black window frames, bars over the ones at street level, thin courses of brick that stand out
// round its first floor, and a band of purple brick along the top instead of a cornice. Its red front door is in a black wooden doorway with a pediment, up two steps.
//
// Its front faces +z and is 8.4 m wide. Its sides are flat, to join a row, and plain. It's solid, but its roof can be stood on.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';

export const REDDOOR_WIDTH = 8.4;
const HALF = REDDOOR_WIDTH / 2, FRONT = 4.5, BACK = -4.5, DEEP = -1, ROOF = 10.1, TOP = 10.5;
const COLUMNS = [-3.2, -1.2, .75, 2.9], FLOORS = [[1.0, 1.75], [4.15, 1.8], [7.05, 1.75]], DOOR = 2.9, STEP = .32;   // the windows' middles, each floor's sill and how tall its windows are, the door's middle, and how high it is

const C = {
  brick: 0xa1463c, light: 0xb95a48, dark: 0x7a3038, course: 0xb05244, top: 0x74324a, topLight: 0x8c4258, black: 0x2b2442, blackLight: 0x443a62, frame: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3,
  red: 0xc4202e, redDark: 0x8c1230, stone: 0xc89a84, stoneDark: 0x9a6c66, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd,
};

// What can be stood on and what's in the way (see solid.js)
export const reddoorSolid = (() => {
  const list = [], add = (x0, x1, z0, z1, top) => list.push([x0, x1, z0, z1, top + PAVEMENT]), F = FRONT;
  add(-HALF, HALF, BACK, F, ROOF); add(-HALF, HALF, F - .3, F + .1, TOP); add(-HALF, HALF, BACK, BACK + .3, TOP);
  add(DOOR - .95, DOOR + .95, F, F + .5, STEP); add(DOOR - 1.05, DOOR + 1.05, F + .5, F + .85, STEP / 2);
  for (const d of [-1, 1]) add(DOOR + d * .72 - .16, DOOR + d * .72 + .16, F, F + .24, 3);
  add(-1.6, .4, -2.9, -.9, ROOF + 2.2); add(2, 3, -1, .4, ROOF + 1.4);
  return list;
})();

export function reddoorGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF - .05, BACK, F, -.05);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP, 6, 8).translate(x, (TOP + DEEP) / 2, z), INK);
  for (const y of [.62, 3.02, 3.52, 3.68]) box(front, C.course, -HALF, HALF, y, y + .09, 0, .07, .025);   // the thin courses
  // the band along the top, over a row of brick ends, with a cap to it
  box(front, C.top, -HALF, HALF, TOP - 1.05, TOP - .1, 0, .06, .025); for (let x = -HALF + .1; x < HALF - .1; x += .2) box(front, C.light, x, x + .11, TOP - 1.2, TOP - 1.06, 0, .08, .014);
  box(front, C.topLight, -HALF, HALF, TOP - .12, TOP, -.3, .14, 0); box(front, INK, -HALF, HALF, TOP - .15, TOP - .115, 0, .15, 0);
  const bricks = (m, x, y, a = C.light, b = C.dark, z = .03) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? a : b, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, z, 0); };
  for (const [x, y] of [[-2.2, 1.5], [-.2, 2.2], [1.75, 1.1], [-3.8, 2.4], [-2.2, 4.4], [-.25, 5.3], [1.85, 4.6], [3.85, 5.5], [-3.85, 6.3], [-1.2, 6.35], [1.8, 6.5], [-2.2, 7.7], [-.2, 8.4], [1.85, 8], [3.85, 7.4], [-3.85, 8.6], [.5, .05], [-1.6, .05]]) bricks(front, x, y);
  for (let i = 0; i < 9; i++) bricks(front, -3.7 + i * .93, TOP - .95 + rand() * .15, C.topLight, 0x5c2540, .085);
  for (const m of sides) for (let i = 0; i < 9; i++) bricks(m, -3.4 + rand() * 6.8, 1 + i * .95);

  // ---- windows: black frames, in a brick surround that's hardly there ----
  function windowAt(m, h, { cool = false, bars = 0 } = {}) {   // bars: how far up they go, as a share of the window
    const w = .56, f = .1, own = .02 + .96 * rand();
    box(m, C.black, -w - .1, w + .1, -.06, h + .1, 0, .07, .025); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .085, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-w * .72, y], [-w * .72 + g * .55, y], [-w * .72 + g * 1.35, y + h * .26], [-w * .72 + g * .8, y + h * .26]], 0, .093, 0));
    for (const d of [-1, 1]) box(m, C.frame, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.frame, -w, w, p, q, .08, z, .015);
    box(m, C.black, -w - .18, w + .18, -.18, -.04, 0, .22, .03); box(m, C.black, -w - .14, w + .14, h + .06, h + .2, 0, .16, .03);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
    if (bars) {
      const up = h * bars; for (let i = 0; i < 7; i++) { const u = -w - .02 + i * (w * 2 + .04) / 6; box(m, C.black, u - .017, u + .017, -.06, up + .07, .27, .305, -.012); }
      for (const y of [.02, up * .5, up - .04]) { box(m, C.black, -w - .08, w + .08, y, y + .04, .265, .31, -.012); for (const d of [-1, 1]) box(m, C.black, d * (w + .06) - .02, d * (w + .06) + .02, y, y + .04, .06, .3, -.012); }
    }
  }
  FLOORS.forEach(([y, h], i) => COLUMNS.forEach((x, k) => {
    if (i || k < 3) windowAt(put(front, x, y, 0), h, { cool: i === 1 && (k === 0 || k === 2) || i === 2 && (k === 1 || k === 2), bars: i ? 0 : k === 2 ? 1 : .52 });
    windowAt(put(back, x, y, 0), h, { cool: i === 1 && k === 1 });
  }));

  // ---- the front door, red, with a window in it, between black posts under a pediment ----
  {
    const m = put(front, DOOR, STEP, 0), w = .52, h = 2.15;
    box(m, C.black, -w - .4, w + .4, -.02, h + .36, 0, .05, .03);
    box(m, C.red, -w, w, 0, h, .05, .1, .02); for (const d of [-1, 1]) { box(m, C.redDark, d * .24 - .17, d * .24 + .17, .28, .82, .1, .125, .014); }
    lit(4.5, () => box(m, C.lamp, -.4, .4, 1.02, h - .2, .1, .125, .02)); for (const x of [-.14, .14]) box(m, C.redDark, x - .02, x + .02, 1.02, h - .2, .125, .14, 0); for (const y of [1.32, 1.62]) box(m, C.redDark, -.4, .4, y, y + .035, .125, .14, 0);
    box(m, C.metal, -w + .06, w - .06, .04, .18, .1, .115, .01); ball(m, C.yellow, w - .1, .95, .17, .05);
    for (const d of [-1, 1]) {
      const x = d * (w + .2); box(m, C.black, x - .14, x + .14, -.02, h + .1, .05, .2, .03); box(m, C.blackLight, x - .06, x + .06, .35, h - .35, .2, .215, 0);
      box(m, C.blackLight, x - .18, x + .18, -.02, .2, .05, .24, .025); box(m, C.blackLight, x - .18, x + .18, h + .02, h + .14, .05, .25, .025);
      lit(4.5, () => ball(m, C.yellow, x, h - .16, .31, .075, -.018)); box(m, C.black, x - .035, x + .035, h - .12, h - .05, .2, .33, -.012);   // its lamps
    }
    box(m, C.black, -w - .4, w + .4, h + .14, h + .36, 0, .24, .03); for (let i = 0; i < 11; i++) { const x = -.8 + i * .16; box(m, C.blackLight, x - .04, x + .04, h + .25, h + .34, .24, .29, 0); }
    box(m, C.blackLight, -w - .52, w + .52, h + .36, h + .45, 0, .38, .03); slab(m, C.black, [[-w - .46, h + .45], [w + .46, h + .45], [0, h + .86]], 0, .26, .03);
    for (const d of [-1, 1]) slab(m, C.blackLight, d < 0 ? [[-w - .54, h + .45], [0, h + .87], [0, h + .97], [-w - .54, h + .55]].reverse() : [[w + .54, h + .45], [w + .54, h + .55], [0, h + .97], [0, h + .87]], 0, .38, .03);
    box(front, C.stone, DOOR - .95, DOOR + .95, -.4, STEP, 0, .5, .035); box(front, C.stoneDark, DOOR - 1.05, DOOR + 1.05, -.4, STEP / 2, .5, .85, -.03);   // the steps
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .12, F - .3, F, 0);
  box(null, C.light, -1.6, .4, ROOF, ROOF + 2.05, -2.9, -.9, -.05); box(null, C.black, -1.72, .52, ROOF + 2.05, ROOF + 2.2, -3.02, -.78, -.045);
  { const m = at(-.6, ROOF, -.9); box(m, C.redDark, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, 2, 3, ROOF, ROOF + 1.25, -1, .4, -.05); box(null, C.stoneDark, 1.9, 3.1, ROOF + 1.25, ROOF + 1.4, -1.1, .5, -.04);
  for (const z of [-.65, .05]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(2.5, ROOF + 1.65, z), C.light, null, -.03);
  return kit.finish();
}
