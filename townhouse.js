// ---------- Townhouse ----------
// A three-storey New York row house with a flat brick front: tall windows in three straight lines under dark flat lintels, a doorway between
// two square columns at the top of a stoop with iron railings, a brownstone basement and a low, toothed cornice. Plainer than the brownstones, and older.
//
// It stands on y = 0 with its front facing +z, and is as wide as a brownstone. Its sides are flat, so that houses that far apart join into a row.
// They're all built alike: `seed` picks the colour of the brick and of the door, round and round through LOOKS.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, IRON, IRON_LIGHT, PAVEMENT } from './shapes.js';
import { WIDTH } from './brownstone.js';

const HALF = WIDTH / 2, FRONT = 5, BACK = -5, DEEP = -1, FLOOR = 1.6, EAVES = 10.75, TOP = 11.75;
const DOOR_X = -2.2, COLUMNS = [DOOR_X, .15, 2.35], ROWS = [[2.15, 2.25], [5.6, 1.95], [8.7, 1.4]], WIDE = 1.1;   // each floor's windowsill, and how tall its windows are
const STEPS = 6, RISE = FLOOR / STEPS, RUN = .37, LAND = .85, INNER = 1.02, FOOT = LAND + (STEPS - 1) * RUN;   // the stoop: INNER is half its width, FOOT how far it comes out
const RAIL = .92, slope = (z) => FLOOR - Math.max(0, z - LAND + .1) * RISE / RUN;   // the line of the steps, which the railings follow

const LOOKS = [   // brick, a lighter one, a darker one, and the door
  [0xc65a34, 0xdf7a4c, 0x95392c, 0x2f55b8], [0xb13a30, 0xcf5644, 0x7f2430, 0xe0263c], [0xd0805a, 0xe89f76, 0xa3553f, 0xf5b021], [0x9a4a4e, 0xb86662, 0x6e3040, 0x0a8f56],
];
const C = {
  trim: 0x4d3050, trimLight: 0x74506e, trimDark: 0x33203c, base: 0x8a5660, baseLight: 0xa87072, step: 0xc79482, riser: 0x7a4a56, roof: 0x43365f,
  sash: 0x2a1545, glass: 0x35b8f0, shine: 0xd6f6ff, cream: 0xefdcae, gold: 0xffd021,
};

// What can be stood on and what's in the way (see solid.js)
export const townhouseSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  add(-HALF, HALF, BACK, F, EAVES + .4); add(-HALF, HALF, F, F + .16, FLOOR);
  ROWS.forEach(([y, h], i) => { for (const x of COLUMNS.slice(i ? 0 : 1)) { add(x - .78, x + .78, F, F + .3, y, y - .18); add(x - .84, x + .84, F, F + .36, y + h + .42, y + h + .06); } });
  for (const d of [-1, 1]) add(DOOR_X + d * .9 - .19, DOOR_X + d * .9 + .19, F, F + .36, FLOOR + 2.7);
  add(DOOR_X - 1.2, DOOR_X + 1.2, F, F + .62, FLOOR + 3.32, FLOOR + 2.7);
  for (let k = 0; k < STEPS; k++) add(DOOR_X - INNER, DOOR_X + INNER, F, F + LAND + .06 + k * RUN, FLOOR - k * RISE);
  for (const d of [-1, 1]) {
    const x = DOOR_X + d * (INNER - .07);
    add(x - .05, x + .05, F, F + LAND - .1, FLOOR + RAIL); add(x - .05, x + .05, F + LAND - .1, F + FOOT + .1, FLOOR + RAIL, undefined, slope(FOOT + .1) + RAIL);
    add(x - .1, x + .1, F + FOOT + .08, F + FOOT + .28, 1.2);
  }
  add(-HALF, HALF, F - .4, F + .72, TOP, TOP - .45); add(-HALF, HALF, BACK, BACK + .3, EAVES + .75);
  add(1.5, 2.9, -3.2, -2.3, EAVES + 2.2); add(-2.6, -1.4, -1.4, 0, EAVES + .95);
  return list;
})();

export function townhouseGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const [brick, light, dark, paint] = LOOKS[(seed - 1) % LOOKS.length];
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, brick, -HALF, HALF, FLOOR - .1, EAVES + .3, BACK, F, -.05);
  box(null, C.base, -HALF, HALF, DEEP, FLOOR - .1, BACK, F + .06, 0);
  const wall = at(0, 0, F);
  box(wall, C.baseLight, -HALF, HALF, FLOOR - .2, FLOOR, 0, .16, .03);   // a ledge along the top of the basement
  for (const y of [.42, .92]) box(wall, C.riser, -HALF, HALF, y, y + .03, 0, .066, 0);   // and the joints between its stones
  for (const d of [-1, 1]) box(wall, INK, d < 0 ? -HALF : HALF - .02, d < 0 ? .02 - HALF : HALF, DEEP, EAVES, 0, .075, 0);   // where one house stops and the next starts
  kit.proud = true;
  const bricks = (m, x, y, rows = 3) => { for (const [u, k, w] of [[0, 0, .46], [.3, 1, .4], [-.12, 2, .42]].slice(0, rows)) if (rand() < .9) box(m, k % 2 ? light : dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .15, 0, .03, .016); };
  // patches of odd bricks: between one floor's windows and the next, and a single one here and there between two windows, clear of all the trim
  for (const [y, from] of [[4.95, -.7], [8.08, -2.6]]) for (let x = from + rand() * .8; x < 2.7; x += 1.5 + rand() * 1.2) bricks(wall, x, y, 2);
  for (const x of [(COLUMNS[0] + COLUMNS[1]) / 2, (COLUMNS[1] + COLUMNS[2]) / 2]) for (const y of [2.6, 3.7, 6.1, 7.1, 9.0, 9.8]) if (rand() < .4 && (x > 0 || y > 5)) box(wall, rand() < .5 ? light : dark, x - .17, x + .17, y, y + .15, 0, .03, .016);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) bricks(at(side * HALF, 0, 0, side * Math.PI / 2), -3.5 + rand() * 7, 2.4 + rand() * 7.4);

  // ---- windows: six panes over six, on a thin sill, under a flat dark lintel with a cap ----
  function windowAt(m, h, { w = WIDE, trim = true, bars = false } = {}) {
    const x = w / 2, f = .1, own = .02 + .96 * rand();
    box(m, C.sash, -x - .06, x + .06, -.02, h + .04, 0, .05, .04); lit(1 + own, () => box(m, C.glass, -x, x, 0, h, 0, .07, 0));
    const g = .32, y = h * .1; lit(2 + own, () => slab(m, C.shine, [[-x * .75, y], [-x * .75 + g * .55, y], [-x * .75 + g * 1.3, y + h * .24], [-x * .75 + g * .8, y + h * .24]], 0, .078, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .07, .15, .018);
    for (const [a, b, e] of [[0, f, .145], [h - f, h, .145], [h * .5 - .05, h * .5 + .05, .17]]) box(m, C.sash, -x, x, a, b, .07, e, .018);
    if (bars) { for (let i = -3; i <= 3; i++) box(m, IRON, i * w / 7.4 - .02, i * w / 7.4 + .02, -.04, h + .04, .2, .24, 0); for (const b of [.12, h / 2, h - .12]) box(m, IRON_LIGHT, -x - .05, x + .05, b - .025, b + .025, .19, .25, 0); return; }
    for (const u of [-1, 1]) box(m, C.sash, u * w / 6 - .014, u * w / 6 + .014, f, h - f, .07, .1, 0);
    for (const k of [.25, .75]) box(m, C.sash, -x + f, x - f, h * k - .014, h * k + .014, .07, .1, 0);
    if (!trim) { box(m, C.trim, -x - .16, x + .16, -.14, 0, 0, .2); return; }
    box(m, C.trim, -x - .23, x + .23, -.18, 0, 0, .3);
    box(m, C.trim, -x - .2, x + .2, h + .06, h + .32, 0, .2); box(m, C.trimLight, -x - .29, x + .29, h + .32, h + .42, 0, .36);
  }
  ROWS.forEach(([y, h], i) => {
    for (const x of COLUMNS.slice(i ? 0 : 1)) windowAt(at(x, y, F), h);
    for (const x of [-1.8, 1.8]) windowAt(at(x, y, BACK, Math.PI), h, { trim: false });
  });
  for (const x of COLUMNS.slice(1)) windowAt(at(x, .3, F + .06), .98, { bars: true });
  if (seed % 3 === 2) { const m = at(COLUMNS[1], ROWS[1][0], F); box(m, 0xb9c3dc, -.34, .34, .02, .5, .1, .54, -.03); for (const k of [.13, .25, .37]) box(m, 0x6f7aa3, -.26, .26, k, k + .055, .54, .555, 0); }   // an air conditioner in the middle one, as in life

  // ---- the doorway: two square columns under a heavy flat head ----
  {
    const m = at(DOOR_X, FLOOR, F), w = .6, h = 2.12, deep = new THREE.Color(paint).multiplyScalar(.6).getHex();
    box(m, C.trimDark, -.95, .95, 0, 2.7, 0, .06, 0);
    box(m, paint, -w, w, 0, h, .06, .11, .02);
    for (const d of [-1, 1]) for (const [a, b] of [[.18, .8], [.98, 1.95]]) box(m, deep, d * .28 - .2, d * .28 + .2, a, b, .11, .135, .018);
    ball(m, C.gold, w - .1, .92, .17, .065); box(m, C.gold, -.16, .16, .86, .92, .135, .15, .01);
    box(m, C.trimLight, -w - .08, w + .08, h, h + .1, .05, .16, .015); lit(4.5, () => box(m, C.shine, -w, w, h + .1, 2.6, 0, .08, 0)); for (const x of [-.3, 0, .3]) box(m, C.trimLight, x - .025, x + .025, h + .1, 2.6, .08, .12, 0);
    for (const d of [-1, 1]) {
      box(m, C.trim, d * .9 - .15, d * .9 + .15, 0, 2.7, 0, .3); box(m, C.trimLight, d * .9 - .19, d * .9 + .19, 0, .24, 0, .35); box(m, C.trimLight, d * .9 - .19, d * .9 + .19, 2.5, 2.7, 0, .35);
      box(m, C.trimDark, d * .9 - .06, d * .9 + .06, .4, 2.36, .3, .312, 0);
    }
    box(m, C.trim, -1.09, 1.09, 2.7, 3.1, 0, .38); box(m, C.trimLight, -1.2, 1.2, 3.1, 3.32, 0, .62);
  }

  // ---- the stoop, and its iron railings ----
  {
    const m = at(DOOR_X, 0, F), W = INNER;
    for (let k = 0; k < STEPS; k++) {   // k = 0 is the landing
      const y = FLOOR - k * RISE, z = LAND + k * RUN;
      box(m, C.riser, -W + .02, W - .02, DEEP, y - .08, 0, z, 0); box(m, INK, -W, W, y - .115, y - .08, 0, z + .045, 0); box(m, C.step, -W, W, y - .08, y, 0, z + .06, 0);
    }
    const end = FOOT + .18, bar = (x, z, y0, y1, r = .02, hex = IRON) => box(m, hex, x - r, x + r, y0, y1, z - r, z + r, -.012);
    for (const d of [-1, 1]) {
      const x = d * (W - .07), side = (w) => new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(DOOR_X + x + w / 2, 0, F);   // drawn looking along x
      const run = (y, thick, w, hex) => slab(side(w), hex, [[0, FLOOR + y], [LAND - .1, FLOOR + y], [end, slope(end) + y], [end, slope(end) + y + thick], [LAND - .1, FLOOR + y + thick], [0, FLOOR + y + thick]], 0, w, -.016);
      run(RAIL - .06, .07, .1, IRON_LIGHT); run(.7, .035, .04, IRON); run(.14, .04, .04, IRON);
      for (let z = .1; z < end - .1; z += .185) bar(x, z, slope(z) - .02, slope(z) + RAIL - .04, .016);
      for (let z = .19; z < end - .2; z += .37) add(new THREE.TorusGeometry(.055, .014, 5, 10).rotateY(Math.PI / 2).translate(x, slope(z) + .79, z), IRON_LIGHT, m);   // a ring between every other pair
      box(m, IRON, x - .1, x + .1, DEEP, .1, end - .1, end + .1, -.025); box(m, IRON, x - .065, x + .065, .1, 1.12, end - .065, end + .065, -.025);   // the post at the foot
      box(m, IRON_LIGHT, x - .1, x + .1, 1.12, 1.18, end - .1, end + .1, -.02); ball(m, IRON_LIGHT, x, 1.3, end, .12, -.025);
    }
  }

  // ---- the cornice: a dark board, a row of teeth and a flat shelf ----
  box(wall, C.trim, -HALF, HALF, EAVES, TOP - .4, 0, .14, .04); box(wall, C.trimLight, -HALF, HALF, EAVES - .02, EAVES + .12, 0, .22, .03);
  for (let i = 0; i < 14; i++) { const x = -HALF + .25 + i * .5; box(wall, C.trimLight, x - .12, x + .12, EAVES + .3, TOP - .42, .14, .4, .025); }
  box(wall, C.trim, -HALF, HALF, TOP - .42, TOP - .22, -.4, .58, -.045); box(wall, C.trimLight, -HALF, HALF, TOP - .22, TOP, -.4, .72, -.05);

  // ---- the roof ----
  box(null, C.roof, -HALF, HALF, EAVES + .3, EAVES + .4, BACK, F - .3, 0); box(null, dark, -HALF, HALF, EAVES + .3, EAVES + .75, BACK, BACK + .3, -.04);
  box(null, brick, 1.5, 2.9, EAVES + .4, EAVES + 2, -3.2, -2.3, -.05); box(null, C.trimLight, 1.4, 3, EAVES + 2, EAVES + 2.2, -3.3, -2.2, -.04);
  for (const x of [1.85, 2.55]) add(new THREE.CylinderGeometry(.17, .22, .5, 9).translate(x, EAVES + 2.42, -2.75), light, null, -.04);
  box(null, C.trimLight, -2.6, -1.4, EAVES + .4, EAVES + .95, -1.4, 0, -.04);   // the hatch
  return kit.finish();
}
