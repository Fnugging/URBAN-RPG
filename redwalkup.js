// ---------- Red walk-up ----------
// A narrow five-storey New York apartment building: bright red brick with everything carved on it in slate blue, from the ledges over its windows to a deep cornice with a little gable in the middle.
// Its ground floor is painted crimson, and its double doors stand up two steps between a pair of tall fluted pillars, which hold up a ledge under the fire escape.
//
// Its front faces +z and is 8.35 m wide, to fill the end of a row. Its sides are flat and plain. It's solid, but there's a way up its fire escape, from the lowest balcony to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const REDWALKUP_WIDTH = 8.35;
const HALF = REDWALKUP_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const LOW = 4.45, RISE = 3.05, FLOORS = [0, 1, 2, 3].map((i) => 4.75 + i * RISE), ROOF = 17.3, TOP = 17.7, OVER = .9, COLUMNS = [-3.1, -.98, .98, 3.1];
const ESCAPE = { middle: 0, long: 2.05, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] }, STEPS = [[1.05, .95, .17], [1.05, .58, .34]];   // the steps: half as wide, how far out, how high

const C = {
  brick: 0xe04434, light: 0xf2624a, dark: 0xb02c34, paint: 0xc02c40, paintLight: 0xd8485a, paintDark: 0x8c1e38, slate: 0x7288a8, slateLight: 0x98aecc, slateDark: 0x4c5e84, door: 0xc8342c, doorLight: 0xe85a40, doorDark: 0x8a1e2c,
  sash: 0xf4ecdc, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, black: 0x2b2442, blackLight: 0x443a62, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0, stepDark: 0x786a84,
};

// What can be stood on and what's in the way (see solid.js)
export const redwalkupSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  list.push([-HALF, HALF, BACK, F, lift(ROOF), undefined, undefined, undefined, true]);
  for (const [w, out, y] of STEPS) add(-w, w, F, F + out, y); for (const d of [-1, 1]) { add(d * 1.24 - .2, d * 1.24 + .2, F, F + .42, LOW); }   // the pillars
  add(-1.6, 1.6, F, F + .55, LOW + .1, LOW - .7);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - 1); add(-1.3, 1.3, F - .3, F + OVER, TOP + .5, TOP); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(.6, 2.8, -1.6, .8, ROOF + 2.2, ROOF); add(-2.9, -1.7, 2, 3.2, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  return list;
})();

export function redwalkupGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF - .05, BACK, F - .3, -.05); box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, F - .3, F, 0); box(null, C.paint, -HALF, HALF, DEEP, LOW, F - .3, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-2.04, 0, 2.04]) if (rand() < .6) bricks(front, x, y + .6 + rand() * 1.1);
  for (const m of sides) for (let i = 0; i < 16; i++) bricks(m, (m === sides[0] ? 2.2 : -2.2) - 5 + rand() * 10, .8 + i);
  for (let i = 0; i < 8; i++) bricks(back, (i % 2 ? 1 : -1) * .2, 1.4 + i * 1.9);

  // ---- windows, in white. over: 'ledge' (slate, on two brackets), 'stones' (a flat row of them, for the ground floor) or none ----
  function windowAt(m, w, h, { over, cool = false } = {}) {
    const f = .1, own = .02 + .96 * rand();
    box(m, C.black, -w - .06, w + .06, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175], [h - f, h, .155]]) box(m, C.sash, -w, w, p, q, .08, z, .015);
    if (over === 'ledge') {
      box(m, C.slate, -w - .14, w + .14, h + .08, h + .34, 0, .12, .025); box(m, C.slateLight, -w - .28, w + .28, h + .34, h + .45, 0, .32, .025); box(m, C.slateDark, -.2, .2, h + .15, h + .27, .12, .15, 0);
      for (const d of [-1, 1]) { const u = d * (w + .12); box(m, C.slate, u - .09, u + .09, h - .04, h + .34, 0, .2, .02); ball(m, C.slateLight, u, h + .02, .15, .075, -.015); }
    }
    if (over === 'stones') { slab(m, C.slate, [[-w - .12, h + .08], [w + .12, h + .08], [w + .3, h + .6], [-w - .3, h + .6]], 0, .13, .025); for (const u of [-.62, .62]) slab(m, C.slateDark, [[u * w - .018, h + .1], [u * w + .018, h + .1], [u * w * 1.28 + .018, h + .58], [u * w * 1.28 - .018, h + .58]], .13, .14, 0); slab(m, C.slateLight, [[-.14, h + .05], [.14, h + .05], [.21, h + .65], [-.21, h + .65]], 0, .2, .025); }
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); }
  }
  const COOL = ['3,0', '0,3', '3,3', '1,2'];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .5, 0), .52, i === 3 ? 1.4 : 1.72, { over: 'ledge', cool: COOL.includes(k + ',' + i) }));
    for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, y + .6, 0), .5, 1.5, { cool: rand() < .15 });
    // a ledge all along at the sills, and little teeth of brick under it
    box(front, C.slate, -HALF, HALF, y + .32, y + .46, 0, .2, .025);
    if (i) { for (let k = 0, n = 34; k < n; k++) { const x = -HALF + .1 + k * (HALF * 2 - .2) / (n - 1); box(front, C.dark, x - .06, x + .06, y + .16, y + .32, 0, .09, .008); } }
  });
  for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, 1.4, 0), .5, 1.6);
  for (const x of [-3.1, 3.1]) { const y = FLOORS[1] - .22; box(front, C.dark, x - .48, x + .48, y, y + .3, 0, .04, .018); for (const u of [-.28, 0, .28]) ball(front, C.light, x + u, y + .15, .05, .085, 0); }   // a carved panel under a window

  // ---- the cornice, in dark slate, with brackets under it and a gable in the middle over a fan ----
  box(front, C.slateDark, -HALF, HALF, TOP - 1.04, TOP - .3, 0, .12, .03); box(front, C.slate, -HALF, HALF, TOP - 1.12, TOP - 1, 0, .22, .025); box(front, C.slate, -HALF, HALF, TOP - .3, TOP - .18, 0, .74, .03); box(front, C.slateDark, -HALF, HALF, TOP - .18, TOP, 0, OVER, .045);
  const bracket = (x, w) => slab(new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + w / 2, TOP - .92, 0)), C.slate, [[0, 0], [.2, 0], [.3, .16], [.34, .36], [.64, .48], [.64, .62], [0, .62]], 0, w, -.02);
  for (const d of [-1, 1]) { for (const x of [1.95, 2.55, 3.15, 3.75]) bracket(d * x, .16); bracket(d * 1.34, .24); }
  {
    const fan = (r0, r1, a, b) => Array.from({ length: 9 }, (_, i) => a + (b - a) * i / 8).map((t) => [Math.cos(t) * r1, TOP - .96 + Math.sin(t) * r1 * .62]).concat(Array.from({ length: 9 }, (_, i) => b + (a - b) * i / 8).map((t) => [Math.cos(t) * r0, TOP - .96 + Math.sin(t) * r0 * .62]));
    slab(front, C.slateLight, fan(.82, 1, 0, Math.PI), .12, .24, .02); for (let i = 0; i < 7; i++) slab(front, C.slate, fan(.3, .76, (i + .12) * Math.PI / 7, (i + .88) * Math.PI / 7), .12, .17, .008);
    box(front, C.slateDark, -1.3, 1.3, TOP, TOP + .5, -.3, OVER - .1, .03); box(front, C.slate, -1.42, 1.42, TOP + .4, TOP + .54, -.35, OVER + .04, .03); slab(front, C.slateDark, [[-1.5, TOP + .54], [1.5, TOP + .54], [0, TOP + 1.14]], -.35, OVER + .1, .035); slab(front, C.slate, [[-.95, TOP + .62], [.95, TOP + .62], [0, TOP + .99]], OVER + .1, OVER + .12, 0);
  }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, .6, 2.8, ROOF, ROOF + 2.05, -1.6, .8, -.05); box(null, C.slateDark, .48, 2.92, ROOF + 2.05, ROOF + 2.2, -1.72, .92, -.045);
  { const m = at(1.7, ROOF, .8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, -2.9, -1.7, ROOF, ROOF + 1.45, 2, 3.2, -.05); box(null, C.slate, -3, -1.6, ROOF + 1.45, ROOF + 1.6, 1.9, 3.3, -.04); for (const x of [-2.6, -2]) for (const z of [2.3, 2.9]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  escapeShape(kit, front, ESCAPE);

  // ---- the ground floor, painted crimson ----
  for (let y = .9; y < 3.9; y += .3) for (const d of [-1, 1]) for (const [p, q] of [[1.5, 2.2], [3.72, HALF - .02]]) box(front, C.paintDark, d < 0 ? -q : p, d < 0 ? -p : q, y, y + .03, 0, .012, 0);
  for (const [p, q] of [[-HALF, -1.1], [1.1, HALF]]) { box(front, C.paintDark, p, q, DEEP, .62, 0, .07, .02); box(front, C.paintLight, p, q, .62, .76, 0, .18, .025); }
  for (const x of [-2.96, 2.96]) { windowAt(put(front, x, 1.0, 0), .64, 2.25, { over: 'stones', cool: x > 0 }); box(front, C.paintLight, x - .84, x + .84, .8, .96, 0, .24, .02); }
  // the ledge over it, with a row of carving under that and a big bracket at each end
  box(front, C.slate, -HALF, HALF, LOW - .14, LOW + .08, 0, .26, .03); box(front, C.slateLight, -HALF, HALF, LOW + .08, LOW + .16, 0, .34, .02);
  for (const d of [-1, 1]) { box(front, C.slate, d * 4 - .13, d * 4 + .13, LOW - .52, LOW + .2, 0, .36, .025); for (let k = 0; k < 9; k++) { const x = d * (1.78 + k * .24); slab(front, C.paintLight, [[x - .1, LOW - .34], [x, LOW - .44], [x + .1, LOW - .34], [x, LOW - .22]], 0, .07, .01); } }
  {
    // the pillars: a base, a fluted shaft and a leafy top, and the ledge they hold
    for (const d of [-1, 1]) {
      const m = put(front, d * 1.24, 0, 0); box(m, C.slateDark, -.2, .2, -.3, .5, 0, .42, .025); box(m, C.slateLight, -.18, .18, .5, .6, 0, .4, .018);
      box(m, C.slate, -.145, .145, .6, 3.2, 0, .34, .022); for (const u of [-.08, 0, .08]) box(m, C.slateDark, u - .016, u + .016, .72, 3.08, .34, .35, 0);
      box(m, C.slateLight, -.17, .17, 3.2, 3.28, 0, .38, .015); slab(m, C.slate, [[-.15, 3.28], [.15, 3.28], [.21, 3.68], [-.21, 3.68]], 0, .4, .02); for (const [u, y] of [[-.13, 3.6], [.13, 3.6], [0, 3.5], [-.08, 3.38], [.08, 3.38]]) ball(m, C.slateLight, u, y, .4, .065, -.012);
    }
    box(front, C.slateDark, -1.46, 1.46, 3.68, 3.8, 0, .46, .02); box(front, C.slate, -1.44, 1.44, 3.8, LOW - .14, 0, .42, .025); box(front, C.slateDark, -1, 1, 3.92, LOW - .26, .42, .44, .01); box(front, C.slateLight, -1.6, 1.6, LOW - .14, LOW + .1, 0, .55, .03);
    // the double doors, up the steps
    const w = .88, y0 = .34, y1 = 3.0;
    box(front, C.doorDark, -1.06, 1.06, y0, 3.68, 0, .03, 0); for (const d of [-1, 1]) box(front, C.door, d * .97 - .09, d * .97 + .09, y0, 3.68, 0, .12, .015); box(front, C.door, -w, w, y1, y1 + .12, .0, .14, .015);
    lit(4.5, () => box(front, C.lamp, -w + .05, w - .05, y1 + .16, 3.6, .03, .05, 0)); box(front, C.door, -.04, .04, y1 + .1, 3.62, .03, .1, .01); box(front, C.door, -w, w, 3.56, 3.68, 0, .12, .012);
    for (const d of [-1, 1]) {
      const m = put(front, d * .44, y0, 0); box(m, C.door, -.42, .42, .02, y1 - y0, .03, .1, .015); lit(4.5, () => box(m, C.lamp, -.22, .22, 1.02, 2.12, .1, .12, .018)); box(m, C.doorLight, -.24, .24, 2.24, 2.5, .1, .13, .012);
      for (const [p, q] of [[.14, .46], [.56, .88]]) box(m, C.doorLight, -.26, .26, p, q, .1, .13, .012); ball(m, C.yellow, -d * .33, .96, .16, .05);
    }
    for (const [sw, out, y] of STEPS) { box(front, C.stepDark, -sw + .03, sw - .03, -.4, y - .06, 0, out - .03, 0); box(front, C.step, -sw + .02, sw - .02, y - .06, y, 0, out, .015); }
  }
  return kit.finish();
}
