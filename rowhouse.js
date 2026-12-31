// ---------- Little red house ----------
// A narrow two-storey New York row house in red painted brick: a black door in a white frame at the top of three low steps, one wide arched window beside it,
// two windows upstairs, rows of stepped brick under a flat top, and a cellar hatch.
//
// It stands on y = 0 with its front facing +z, in line with the townhouses' fronts. It is ROWHOUSE_WIDTH wide, with flat sides, to fill a gap in a row.
import * as THREE from 'three';
import { shapes, INK, IRON, PAVEMENT } from './shapes.js';

export const ROWHOUSE_WIDTH = 4.4;
const HALF = ROWHOUSE_WIDTH / 2, FRONT = 5, BACK = -5, DEEP = -1, FLOOR = .57, ROOF = 6.7, TOP = 7;
const DOOR_X = -1.3, INNER = .62, STEPS = 3, RISE = FLOOR / STEPS, LAND = .75, RUN = .34, FOOT = LAND + (STEPS - 1) * RUN;   // the steps: INNER is half their width, FOOT how far they come out
const HATCH = [.02, 1.62, 1.2];   // the cellar hatch: x0, x1, how far out
const UPSTAIRS = [-1.08, 1.08], WINDOW_X = .8;

const C = {
  brick: 0xc8343a, light: 0xe05450, dark: 0x942433, coping: 0x4a2438, white: 0xf6ead8, whiteDark: 0xc9b6b4, sill: 0x2b1d47, wood: 0xb0683c, black: 0x2a2145, blackLight: 0x453a66,
  step: 0xb99aa0, stepDark: 0x7d6274, glass: 0x35b8f0, shine: 0xd6f6ff, gold: 0xffd021, roof: 0x43365f, iron: 0x2c2450,
};

// What can be stood on and what's in the way (see solid.js)
export const rowhouseSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  add(-HALF, HALF, BACK, F, ROOF); add(-HALF, HALF, F - .35, F + .3, TOP, TOP - .7); add(-HALF, HALF, BACK, BACK + .25, TOP);
  for (let k = 0; k < STEPS; k++) add(DOOR_X - INNER, DOOR_X + INNER, F, F + LAND + k * RUN, FLOOR - k * RISE);
  for (const d of [-1, 1]) { const x = DOOR_X + d * (INNER + .03); add(x - .04, x + .04, F + .1, F + FOOT + .06, FLOOR + .85, undefined, .9); }
  add(HATCH[0], HATCH[1], F, F + HATCH[2], .8, undefined, .3);
  for (const x of UPSTAIRS) add(x - .62, x + .62, F, F + .2, 4, 3.86);
  add(.7, 1.7, -2.6, -1.8, ROOF + 1.3);
  return list;
})();

export function rowhouseGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const F = FRONT, kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn)), front = at(0, 0, F);
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  const arc = (r, y, rise, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = 1 - i / n * 2; return [u * r, y + rise * (1 - u * u)]; });

  // ---- the walls: painted brick, with a few showing here and there ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF, BACK, F, -.05); box(front, C.dark, -HALF, HALF, DEEP, .3, 0, .05, .02);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .42], [.24, 1, .36], [-.14, 2, .36]]) if (rand() < .9) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .19, y + k * .19 + .14, 0, .025, .013); };
  for (const [x, y] of [[0, 3.3], [-1.75, 3.35], [1.85, 3.2], [.02, 4.7], [-1.85, 5.4], [-.42, 1.7], [1.88, 1.2]]) bricks(front, x, y);
  // the top: brick stepping out in rows, under a dark coping
  box(front, C.dark, -HALF, HALF, 6.02, 6.1, 0, .07, .015); box(front, C.light, -HALF, HALF, 6.52, 6.72, 0, .2, .022);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const w = ROWHOUSE_WIDTH / 12, x = -HALF + (i + (k ? .5 : 0)) * w; if (x + w * .6 <= HALF + .01) box(front, k ? C.light : C.dark, x + .04, x + w * .6, 6.16 + k * .18, 6.32 + k * .18, 0, .09 + k * .05, .014); }
  box(null, C.coping, -HALF, HALF, 6.72, TOP, F - .35, F + .3, -.04); box(null, C.coping, -HALF, HALF, ROOF, TOP, BACK, BACK + .25, -.03);
  box(null, C.roof, -HALF, HALF, ROOF - .1, ROOF + .012, BACK + .2, F - .3, 0);
  box(null, C.dark, .7, 1.7, ROOF, ROOF + 1.1, -2.6, -1.8, -.05); box(null, C.coping, .6, 1.8, ROOF + 1.1, ROOF + 1.28, -2.7, -1.7, -.04);
  for (const x of [.98, 1.42]) add(new THREE.CylinderGeometry(.1, .14, .4, 8).translate(x, ROOF + 1.46, -2.2), C.light, null, -.025);

  // ---- windows, in wide white frames. up: how much of an arch it has ----
  function windowAt(m, x, h, { up = 0, sill = C.sill } = {}) {
    const own = .02 + .96 * rand(), f = .13, shape = (e) => up ? [[-x - e, -e], [x + e, -e], ...arc(x + e, h, up + e)] : [[-x - e, -e], [x + e, -e], [x + e, h + e], [-x - e, h + e]];
    if (up) slab(m, C.dark, [...arc(x + .42, h + .02, up + .42), ...arc(x + .1, h, up + .1).reverse()], 0, .05, .02);   // the brick arch over it
    slab(m, C.white, shape(f), 0, .1, .035); slab(m, C.whiteDark, shape(.03), .1, .105, 0);
    lit(1 + own, () => slab(m, C.glass, shape(-.03), .1, .115, 0));
    lit(2 + own, () => slab(m, C.shine, [[-x * .7, h * .1], [-x * .4, h * .1], [x * .05, h * .4], [-x * .25, h * .4]], .1, .12, 0));
    box(m, C.white, -x, x, h * .5 - .045, h * .5 + .045, .1, .17, .015);
    box(m, sill, -x - .22, x + .22, -.27, -.12, 0, .2, .025);
  }
  for (const x of UPSTAIRS) windowAt(put(front, x, 4.12, 0), .4, 1.55);
  windowAt(put(front, WINDOW_X, 1.3, 0), .68, 1.5, { up: .2, sill: C.wood });
  for (const y of [1.4, 4.12]) for (const x of [-1, 1]) windowAt(at(x, y, BACK, Math.PI), .42, 1.5);

  // ---- the front door ----
  {
    const m = put(front, DOOR_X, FLOOR, 0), w = .46, h = 2.1;
    slab(m, C.dark, [...arc(w + .4, h + .24, .42), ...arc(w + .13, h + .2, .12).reverse()], 0, .05, .02);
    slab(m, C.white, [[-w - .12, 0], [w + .12, 0], ...arc(w + .12, h + .16, .1)], 0, .1, .035);
    box(m, C.black, -w, w, .02, h, .1, .13, .015); lit(4.5, () => box(m, C.gold, -w + .04, w - .04, h + .06, h + .17, .1, .12, 0));
    for (const d of [-1, 1]) for (const [a, b] of [[.16, .72], [.86, 1.42], [1.56, 1.94]]) box(m, C.blackLight, d * .21 - .145, d * .21 + .145, a, b, .13, .145, .012);
    ball(m, C.gold, .36, 1, .17, .045); box(m, C.gold, -.12, .12, .775, .83, .13, .15, .008);
  }
  // its steps, and their railings
  for (let k = 0; k < STEPS; k++) { const y = FLOOR - k * RISE, z = LAND + k * RUN; box(front, C.stepDark, DOOR_X - INNER + .03, DOOR_X + INNER - .03, DEEP, y - .06, 0, z - .03, 0); box(front, C.step, DOOR_X - INNER, DOOR_X + INNER, y - .07, y, 0, z, .02); }
  const iron = (x0, x1, y0, y1, z0, z1) => box(front, C.iron, x0, x1, y0, y1, z0, z1, -.012);
  for (const d of [-1, 1]) {
    const x = DOOR_X + d * (INNER + .03), high = (z) => .85 + FLOOR - Math.max(0, z - LAND) * RISE / RUN * 1.0, ground = (z) => z < LAND ? FLOOR - .1 : 0;
    slab(put(front, x + .03, 0, 0, -Math.PI / 2), C.iron, [[.1, high(0) - .06], [LAND, high(0) - .06], [FOOT, high(FOOT) - .06], [FOOT, high(FOOT)], [LAND, high(0)], [.1, high(0)]], 0, .06, -.014);
    for (const z of [.12, .34, .56, .78, 1, 1.22]) iron(x - .018, x + .018, ground(z), high(z) - .03, z - .018, z + .018);
    iron(x - .045, x + .045, 0, high(FOOT) + .06, FOOT - .045, FOOT + .045); ball(front, C.iron, x, high(FOOT) + .12, FOOT, .075, -.014);
  }

  // ---- the cellar hatch: two sloping doors ----
  {
    const [x0, x1, out] = HATCH, y = (z) => .8 - z / out * .5, side = [[0, DEEP], [out, DEEP], [out, y(out)], [0, y(0)]], mid = (x0 + x1) / 2;
    slab(put(front, x1, 0, 0, -Math.PI / 2), C.stepDark, side, 0, x1 - x0, -.025);
    for (const [a, b] of [[x0 + .07, mid - .02], [mid + .02, x1 - .07]]) slab(put(front, b, 0, 0, -Math.PI / 2), C.dark, [[.08, y(.08)], [out - .06, y(out - .06)], [out - .06, y(out - .06) + .05], [.08, y(.08) + .05]], 0, b - a, -.016);
    for (const d of [-1, 1]) { const z = out * .55; box(front, C.iron, mid + d * .12 - .03, mid + d * .12 + .03, y(z) + .04, y(z) + .11, z - .1, z + .1, -.01); }
  }
  return kit.finish();
}
