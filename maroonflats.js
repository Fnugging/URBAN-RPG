// ---------- Maroon-bottomed flats ----------
// A plain four-storey New York apartment building: red brick, with a gray stone arch over every window and a deep black cornice. Its ground floor has no shop: it's painted maroon and divided into panels
// edged in black, with the front door under a small dark awning at the left, two windows, and a panel that's been filled in.
//
// Its front faces +z and is 8.5 m wide. Its sides are flat and plain. It's solid, but there's a way up its fire escape, from the lowest balcony to the roof, and there's a small balcony of its own over the door.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const MAROONFLATS_WIDTH = 8.5;
const HALF = MAROONFLATS_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const LOW = 4.1, RISE = 3.05, FLOORS = [0, 1, 2].map((i) => 4.4 + i * RISE), ROOF = 13.95, TOP = 14.4, OVER = .9, COLUMNS = [-3.16, -1.06, 1.06, 3.16];
const ESCAPE = { middle: 0, long: 2.05, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] };
const AWNING = { x0: -4.14, x1: -2.2, out: 1.05, low: 2.7, lip: 2.92, high: 3.62 }, PERCH = { x0: -4.16, x1: -2.3, out: 1.15, y: FLOORS[0] };   // over the door, and the small balcony above that

const C = {
  brick: 0xa4503e, light: 0xbc6a50, dark: 0x803a38, paint: 0x9a2c44, paintLight: 0xb23c54, paintDark: 0x721e3a, stone: 0x8a8ca0, stoneLight: 0xa6a8ba, black: 0x2b2442, blackLight: 0x443a62,
  sash: 0x3a3154, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0, cloth: 0x3a3456, clothLight: 0x514a74,
};

// What can be stood on and what's in the way (see solid.js)
export const maroonflatsSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  list.push([-HALF, HALF, BACK, F, lift(ROOF), undefined, undefined, undefined, true]);
  const { x0, x1, out, low, lip, high } = AWNING, mid = (lip + high) / 2; add(x0, x1, F, F + out / 2, high - .1, low); add(x0, x1, F + out / 2, F + out, mid - .1, low);
  const p = PERCH; add(p.x0, p.x1, F, F + p.out, p.y, p.y - .1); add(p.x0, p.x1, F + p.out - .06, F + p.out + .02, p.y + .95, p.y - .1); for (const x of [p.x0, p.x1]) add(x - .04, x + .04, F, F + p.out, p.y + .95, p.y - .1);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - .9); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(.6, 2.8, -1.6, .8, ROOF + 2.2, ROOF); add(-2.9, -1.7, 2, 3.2, ROOF + 1.6, ROOF);
  const [along, far] = escapeSolid((a, b, z0, z1, top, bottom) => add(a, b, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + far, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  return list;
})();

export function maroonflatsGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const across = (x, y, w) => new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, y, 0));   // for an outline seen from the side, [out, y], made w wide
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF - .05, BACK, F - .3, -.05); box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, F - .3, F, 0); box(null, C.paint, -HALF, HALF, DEEP, LOW, F - .3, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-2.11, 0, 2.11]) if (rand() < .75) bricks(front, x, y + .6 + rand() * 1.3);
  for (const m of sides) for (let i = 0; i < 13; i++) bricks(m, (m === sides[0] ? 2.2 : -2.2) - 5 + rand() * 10, .8 + i);
  for (let i = 0; i < 6; i++) bricks(back, (i % 2 ? 1 : -1) * .2, 1.4 + i * 1.9);

  // ---- windows, in black. rise: how much higher the middle of its top is than the ends, under a stone arch ----
  function windowAt(m, w, h, { rise = 0, cool = false } = {}) {
    const f = .09, own = .02 + .96 * rand(), N = 8, top = (wide, up) => Array.from({ length: N + 1 }, (_, i) => { const x = -wide + wide * 2 * i / N; return [x, h + up + rise * (1 - (x / w) ** 2)]; });
    const pane = (wide, low, up) => [[-wide, low], [wide, low], ...top(wide, up).reverse()];
    slab(m, C.black, pane(w + .06, -.04, .04), 0, .06, .02); lit(1 + own, () => slab(m, C.glass, pane(w, 0, 0), 0, .08, 0));
    const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h + .01, .08, .16, .012);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175]]) box(m, C.sash, -w, w, p, q, .08, z, .012);
    slab(m, C.sash, [...top(w, -f), ...top(w, 0).reverse()], .08, .155, .012);
    if (rise) { slab(m, C.stone, [...top(w + .17, .05), ...top(w + .17, .36).reverse()], 0, .13, .025); box(m, C.stone, -w - .14, w + .14, -.17, -.02, 0, .2, .022); }
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); }
  }
  const COOL = ['0,2', '3,0', '3,1', '1,0'];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .5, 0), .53, i === 2 ? 1.45 : 1.68, { rise: .13, cool: COOL.includes(k + ',' + i) }));
    for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, y + .6, 0), .5, 1.5, { cool: rand() < .15 });
  });
  for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, 1.4, 0), .5, 1.6);

  // ---- the cornice, in black, on a row of brackets ----
  box(front, C.blackLight, -HALF, HALF, TOP - .98, TOP - .3, 0, .12, .03); box(front, C.black, -HALF, HALF, TOP - 1.08, TOP - .95, 0, .22, .02); box(front, C.blackLight, -HALF, HALF, TOP - .3, TOP - .17, 0, .76, .025); box(front, C.black, -HALF, HALF, TOP - .17, TOP, 0, OVER, .03);
  for (let i = 0; i < 9; i++) slab(across(-HALF + .17 + i * (HALF * 2 - .34) / 8, TOP - .9, .17), C.black, [[0, 0], [.18, 0], [.28, .16], [.34, .34], [.64, .46], [.64, .6], [0, .6]], 0, .17, -.016);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, .6, 2.8, ROOF, ROOF + 2.05, -1.6, .8, -.05); box(null, C.stone, .48, 2.92, ROOF + 2.05, ROOF + 2.2, -1.72, .92, -.045);
  { const m = at(1.7, ROOF, .8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, -2.9, -1.7, ROOF, ROOF + 1.45, 2, 3.2, -.05); box(null, C.stone, -3, -1.6, ROOF + 1.45, ROOF + 1.6, 1.9, 3.3, -.04); for (const x of [-2.6, -2]) for (const z of [2.3, 2.9]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  escapeShape(kit, front, ESCAPE);
  {
    // the small balcony over the door
    const { x0, x1, out: D, y } = PERCH, [hex, pale] = ESCAPE.colors, iron = (a, b, c, d, e, f, k = hex) => box(front, k, a, b, c, d, e, f, -.014);
    for (let z = .18; z < D - .04; z += .15) iron(x0, x1, y - .06, y, z, z + .085, pale); for (const x of [x0, x1 - .06]) iron(x, x + .06, y - .12, y - .02, 0, D); iron(x0, x1, y - .13, y - .02, D - .06, D + .02);
    for (const k of [.12, .52, .9]) { iron(x0, x1, y + k, y + k + .055, D - .05, D + .01); for (const x of [x0, x1]) iron(x - .03, x + .03, y + k, y + k + .055, 0, D); }
    for (let k = 0; k <= 13; k++) { const x = x0 + .02 + (x1 - x0 - .04) * k / 13; iron(x - .02, x + .02, y - .1, y + .92, D - .04, D); }
    for (const x of [x0, x1]) for (let k = 0; k <= 4; k++) { const z = .025 + (D - .05) * k / 4; iron(x - .02, x + .02, y - .1, y + .92, z - .02, z + .02); }
  }

  // ---- the ground floor: maroon panels edged in black ----
  box(front, C.black, -HALF, HALF, LOW - .07, LOW + .05, 0, .12, .01); box(front, C.paintLight, -HALF, HALF, 3.72, LOW - .07, 0, .07, .015); box(front, C.black, -HALF, HALF, DEEP, .2, 0, .09, .01);
  for (const x of [-HALF + .1, -2.11, 0, 2.11, HALF - .1]) { box(front, C.paintLight, x - .1, x + .1, .2, 3.72, 0, .07, .012); for (const d of [-1, 1]) if (Math.abs(x + d * .13) < HALF) box(front, C.black, x + d * .125 - .025, x + d * .125 + .025, .2, 3.72, 0, .05, 0); }
  for (const x of [-1.06, 1.06, 3.16]) box(front, C.black, x - .9, x + .9, 3.66, 3.72, 0, .05, 0);
  for (const x of [-1.06, 3.16]) { windowAt(put(front, x, 1.15, 0), .58, 2.05); box(front, C.paintLight, x - .76, x + .76, .96, 1.12, 0, .2, .02); }
  for (const [x, y] of [[1.3, 2.7], [.75, 1.2]]) for (const [u, k] of [[0, 0], [.2, 1]]) box(front, C.paintDark, x + u - .2, x + u + .2, y + k * .18, y + k * .18 + .14, 0, .02, 0);   // bricks showing in the filled-in panel
  {
    // the front door, with a narrow window beside it, and its awning
    const m = put(front, -3.16, 0, 0);
    box(m, C.black, -.88, .88, DEEP, 2.78, 0, .05, 0); box(m, C.step, -.9, .9, -.4, .05, 0, .3, .02);
    box(m, C.blackLight, -.3, .78, .06, 2.42, .05, .11, .018); lit(4.5, () => box(m, C.lamp, -.12, .6, .95, 2.24, .11, .13, .015)); box(m, C.sash, -.12, .6, .24, .76, .11, .135, .012); ball(m, C.yellow, -.2, 1.06, .17, .055);
    box(m, C.blackLight, -.8, -.38, .06, 2.42, .05, .1, .015); lit(4.5, () => box(m, C.lamp, -.7, -.48, .4, 2.24, .1, .12, .012));
    const { x0, x1, out, low, lip, high } = AWNING, w = x1 - x0, mid = (x0 + x1) / 2;
    slab(across(mid, 0, w), C.cloth, [[0, low], [out, low], [out, lip], [0, high]], 0, w, -.025); box(front, C.clothLight, x0 + .03, x1 - .03, low + .03, low + .09, out, out + .012, 0);
  }
  return kit.finish();
}
