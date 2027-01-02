// ---------- Rose walk-up ----------
// A narrow five-storey New York apartment building: old rose-brown brick with white windows under splayed stones, two bands of patterned tile across it, a deep black cornice, and a black fire escape
// down the middle. Its tall ground floor has been painted tan all over, with a window behind bars on each side of the flats' door and a small one over it.
//
// Its front faces +z and is 8 m wide. Its sides are flat, to join a row, and plain. It's solid, but there's a way up its fire escape, from the lowest balcony to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const ROSEWALKUP_WIDTH = 8;
const HALF = ROSEWALKUP_WIDTH / 2, FRONT = 8.25, BACK = -3.75, DEEP = -1;
const LOW = 4.5, RISE = 3, FLOORS = [0, 1, 2, 3].map((i) => 4.65 + i * RISE), ROOF = 16.9, TOP = 17.3, OVER = .9, COLUMNS = [-3, -.95, .95, 3];
const ESCAPE = { middle: 0, long: 2.05, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2b2442, 0x4a3f6a] };

const C = {
  brick: 0xa8524c, light: 0xc26c5c, dark: 0x7e3a40, tan: 0xc8965c, tanLight: 0xe0b278, tanDark: 0x9a6c48, stone: 0x8e7470, stoneLight: 0xa88c84, tile: 0xe2a868, tileDark: 0xa85c40,
  sash: 0xf4ecdc, sashDark: 0x2b2442, glass: 0x35b8f0, shine: 0xd6f6ff, metal: 0xb9c3dc, metalDark: 0x6f7aa3, black: 0x2b2442, blackLight: 0x443a62, roof: 0x43365f, yellow: 0xffd021, lamp: 0xffe9bd, step: 0x9a8aa0,
};

// What can be stood on and what's in the way (see solid.js)
export const rosewalkupSolid = (() => {
  const list = [], F = FRONT, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  list.push([-HALF, HALF, BACK, F, lift(ROOF), undefined, undefined, undefined, true]); add(-.75, .75, F, F + .4, .1);
  add(-HALF, HALF, F - .4, F + OVER, TOP, TOP - 1); add(-HALF, HALF, BACK, BACK + .3, TOP, ROOF); add(-2.9, -.7, -1.6, .8, ROOF + 2.2, ROOF); add(1.5, 2.7, 2, 3.2, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  return list;
})();

export function rosewalkupGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ half: HALF, bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), back = at(0, 0, BACK, Math.PI), sides = [at(-HALF, 0, 0, -Math.PI / 2), at(HALF, 0, 0, Math.PI / 2)];
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };

  // ---- the walls ----
  box(null, C.brick, -HALF, HALF, DEEP, ROOF - .05, BACK, F - .3, -.05); box(null, C.brick, -HALF, HALF, LOW, ROOF - .05, F - .3, F, 0); box(null, C.tan, -HALF, HALF, DEEP, LOW, F - .3, F, 0);
  for (const x of [-HALF, HALF]) for (const z of [BACK, F]) add(new THREE.CylinderGeometry(.045, .045, TOP - DEEP - .3, 6, 10).translate(x, (TOP + DEEP) / 2 - .15, z), INK);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.light : C.dark, x + u - w / 2, x + u + w / 2, y + k * .2, y + k * .2 + .155, 0, .03, 0); };
  for (const y of FLOORS) for (const x of [-1.98, 0, 1.98]) if (rand() < .8) bricks(front, x, y + .5 + rand() * 1.2);
  for (const m of sides) for (let i = 0; i < 16; i++) bricks(m, (m === sides[0] ? 2.2 : -2.2) - 5 + rand() * 10, .8 + i);
  for (let i = 0; i < 8; i++) bricks(back, (i % 2 ? 1 : -1) * .2, 1.4 + i * 1.9);

  // ---- windows. over: true for splayed stones over it ----
  function windowAt(m, w, h, { over = false, cool = false, sash = C.sash } = {}) {
    const f = .09, own = .02 + .96 * rand();
    box(m, C.black, -w - .06, w + .06, -.04, h + .05, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0));
    const y = h * (cool ? .54 : .14); lit(2 + own, () => slab(m, C.shine, [[-w * .7, y], [-w * .7 + .18, y], [-w * .7 + .44, y + h * .26], [-w * .7 + .26, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, sash, d < 0 ? -w : w - f, d < 0 ? -w + f : w, 0, h, .08, .16, .015);
    for (const [p, q, z] of [[0, f, .155], [h * .5 - .045, h * .5 + .045, .175], [h - f, h, .155]]) box(m, sash, -w, w, p, q, .08, z, .015);
    box(m, C.stone, -w - .16, w + .16, -.19, -.04, 0, .22, .028);
    if (over) { slab(m, C.stone, [[-w - .1, h + .07], [w + .1, h + .07], [w + .26, h + .4], [-w - .26, h + .4]], 0, .1, .025); for (const d of [-1, 1]) slab(m, C.stoneLight, [[d * .17, h + .1], [d * (w * .68), h + .1], [d * (w * .82), h + .37], [d * .22, h + .37]], .1, .12, 0); slab(m, C.stoneLight, [[-.11, h + .05], [.11, h + .05], [.17, h + .46], [-.17, h + .46]], 0, .17, .022); }
    if (cool) { box(m, C.metal, -.33, .33, .02, .48, .1, .55, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .05, .55, .565, 0); }
  }
  const COOL = ['3,0', '0,1', '3,1', '0,2', '0,3'];
  FLOORS.forEach((y, i) => {
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .55, 0), .5, i === 3 ? 1.35 : 1.7, { over: i < 3, cool: COOL.includes(k + ',' + i) }));
    for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, y + .6, 0), .5, 1.5, { cool: rand() < .15 });
  });
  for (const x of [-2.4, 0, 2.4]) windowAt(put(back, x, 1.4, 0), .5, 1.6);

  // ---- the bands across it: patterned tile under the third and the top floors, and the ledge over the ground floor ----
  for (const i of [1, 3]) {
    const y = FLOORS[i] + .02, n = 20, w = HALF * 2 / n; box(front, C.tileDark, -HALF, HALF, y, y + .25, 0, .06, .02); box(front, C.tile, -HALF, HALF, y + .25, y + .32, 0, .13, .02); box(front, C.stone, -HALF, HALF, y - .07, y, 0, .1, .018);
    for (let k = 0; k < n; k++) { const x = -HALF + (k + .5) * w; slab(front, C.tile, [[x, y + .03], [x + .13, y + .125], [x, y + .22], [x - .13, y + .125]], .06, .085, 0); }
  }
  box(front, C.stone, -HALF, HALF, LOW - .1, LOW + .06, 0, .22, .03); box(front, C.tanDark, -HALF, HALF, LOW - .24, LOW - .1, 0, .12, .02);

  // ---- the cornice: black, with rounded brackets under it ----
  box(front, C.black, -HALF, HALF, TOP - 1, TOP - .3, 0, .12, .03); box(front, C.blackLight, -HALF, HALF, TOP - 1.08, TOP - .96, 0, .22, .025); box(front, C.blackLight, -HALF, HALF, TOP - .3, TOP - .18, 0, .74, .03); box(front, C.black, -HALF, HALF, TOP - .18, TOP, 0, OVER, .045);
  for (let i = 0, n = 11; i <= n; i++) { const x = -HALF + .2 + i * (HALF * 2 - .4) / n; slab(new THREE.Matrix4().multiplyMatrices(front, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + .08, TOP - .9, 0)), C.blackLight, [[0, 0], [.2, 0], [.3, .16], [.34, .34], [.62, .46], [.62, .6], [0, .6]], .0, .16, -.02); }

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, -HALF, HALF, ROOF - .05, ROOF, BACK + .02, F, 0); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04); box(null, C.dark, -HALF, HALF, ROOF - .05, TOP - .02, F - .3, F, 0);
  box(null, C.light, -2.9, -.7, ROOF, ROOF + 2.05, -1.6, .8, -.05); box(null, C.black, -3.02, -.58, ROOF + 2.05, ROOF + 2.2, -1.72, .92, -.045);
  { const m = at(-1.8, ROOF, .8); box(m, C.blackLight, -.48, .48, 0, 1.8, 0, .06); ball(m, C.yellow, .3, .9, .1, .06); }
  box(null, C.dark, 1.5, 2.7, ROOF, ROOF + 1.45, 2, 3.2, -.05); box(null, C.stone, 1.4, 2.8, ROOF + 1.45, ROOF + 1.6, 1.9, 3.3, -.04); for (const x of [1.8, 2.4]) for (const z of [2.3, 2.9]) add(new THREE.CylinderGeometry(.11, .15, .45, 8).translate(x, ROOF + 1.82, z), C.light, null, -.03);

  escapeShape(kit, front, ESCAPE);

  // ---- the ground floor, painted tan ----
  box(front, C.tanDark, -HALF, HALF, DEEP, .3, 0, .08, .025);
  const fade = (x, y, w, h, hex) => box(front, hex, x - w, x + w, y - h, y + h, 0, .01, 0);   // where it's been painted over again, and the lines of the brick under it
  fade(0, 3.98, 1.3, .24, 0xa8704c); fade(-2.9, .78, .6, .3, C.tanLight); fade(3.1, 3.9, .5, .2, C.tanLight); fade(1.62, 1.2, .22, .4, C.tanLight);
  for (const [x, y] of [[-3.5, 3.6], [-1.5, 3.1], [1.6, 2.6], [3.4, .7], [-1.5, 1.1], [2.4, 3.8]]) for (const [u, k] of [[0, 0], [.2, 1], [-.12, 2]]) box(front, C.tanDark, x + u - .18, x + u + .18, y + k * .16, y + k * .16 + .03, 0, .014, 0);
  for (const d of [-1, 1]) {
    const m = put(front, d * 2.55, 1.35, 0), w = .78, h = 1.6, f = .08, own = .02 + .96 * rand();   // a wide window, in two halves that slide, behind bars
    box(m, C.black, -w - .06, w + .06, -.05, h + .06, 0, .06, .02); lit(1 + own, () => box(m, C.glass, -w, w, 0, h, 0, .08, 0)); lit(2 + own, () => slab(m, C.shine, [[.12, .5], [.28, .5], [.54, .95], [.38, .95]], 0, .088, 0));
    for (const [p, q, a, b] of [[-w, -w + f, 0, h], [w - f, w, 0, h], [-.06, .06, 0, h], [-w, w, 0, f], [-w, w, h - f, h]]) box(m, C.blackLight, p, q, a, b, .08, .16, .012);
    box(m, C.tanLight, -w - .18, w + .18, -.24, -.08, 0, .36, .03);
    if (d < 0) { box(m, C.metal, -.68, -.02, .04, .52, .1, .26, -.02); for (const k of [.15, .27, .39]) box(m, C.metalDark, -.62, -.08, k, k + .05, .26, .27, 0); }
    for (let k = 0; k <= 8; k++) { const u = -w + w * 2 * k / 8; box(m, C.black, u - .018, u + .018, -.06, h + .06, .28, .32, -.012); } for (const y of [.12, h / 2, h - .14]) box(m, C.black, -w - .06, w + .06, y, y + .045, .27, .33, -.012);
    box(front, C.tanDark, d * 3.78 - .16, d * 3.78 + .16, 3.1, 3.34, 0, .12, .02); box(front, C.tanLight, d * 3.78 - .2, d * 3.78 + .2, 3.34, 3.44, 0, .18, .02);   // small stones up at either end
  }
  box(front, C.tanDark, -3.25, -1.85, .36, .98, 0, .025, .015); box(front, C.tan, -3.17, -1.93, .43, .91, .025, .04, .008);   // a hatch to the cellar
  {
    // the flats' door, with panes all the way down, in a frame that goes on up round the small window over it
    const w = .56, h = 2.25;
    for (const d of [-1, 1]) { box(front, C.tanLight, d * .78 - .12, d * .78 + .12, -.2, 2.56, 0, .2, .025); box(front, C.tanDark, d * .6 - .06, d * .6 + .06, 0, 2.5, 0, .1, 0); box(front, C.tanLight, d * .56 - .08, d * .56 + .08, 2.8, 3.96, 0, .13, .02); }
    box(front, C.tanLight, -1, 1, 2.5, 2.74, 0, .32, .03); box(front, C.tanLight, -.66, .66, 3.94, 4.06, 0, .18, .02);
    const m = put(front, 0, .1, 0), panes = (m, hex, w, y0, y1, n, kind) => { box(m, C.black, -w, w, y0, y1, 0, .07, 0); lit(kind, () => box(m, hex, -w + .08, w - .08, y0 + .08, y1 - .08, .07, .09, 0)); box(m, C.black, -.03, .03, y0, y1, .09, .12, 0); for (const u of [-1, 1]) box(m, C.black, u * (w - .045) - .045, u * (w - .045) + .045, y0, y1, .09, .13, 0); for (let i = 0; i <= n; i++) { const y = y0 + .04 + (y1 - y0 - .08) * i / n; box(m, C.black, -w, w, y - .035, y + .035, .09, .125, 0); } };
    panes(m, C.lamp, w, 0, h, 4, 4.5); box(m, C.black, -w, w, 0, .24, .09, .13, 0); ball(m, C.yellow, w - .07, 1.0, .17, .05);
    panes(put(front, 0, 2.86, 0), C.glass, .46, 0, 1.06, 2, 1 + .02 + .96 * rand());
    box(front, C.step, -.75, .75, -.4, .1, 0, .4, .02); box(front, C.metal, -1.12, -.96, 1.25, 1.62, 0, .07, .02); for (const k of [1.33, 1.42, 1.51]) box(front, C.metalDark, -1.08, -1, k, k + .04, .07, .08, 0);   // the bells
    for (const d of [-1, 1]) { box(front, C.black, d * 1.14 - .08, d * 1.14 + .08, 2.56, 2.88, 0, .15, .02); lit(4.5, () => box(front, C.lamp, d * 1.14 - .05, d * 1.14 + .05, 2.6, 2.8, .15, .18, 0)); }   // a lamp either side
  }
  return kit.finish();
}
