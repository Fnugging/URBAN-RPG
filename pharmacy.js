// ---------- Pharmacy corner building ----------
// A five-storey New York corner building in red brick, with pale slate-blue corner stones and a big cornice of the same colour, heavy bracketed lintels of tan stone,
// and a pharmacy at street level, whose sign and window go round the corner. Down the side one column of windows has been bricked up.
//
// Its front faces +z and is 9 m wide; its other finished side faces +x, for the corner. It's the same size on the ground as the other corner buildings.
// The pharmacy can be walked into: it's one room, with a counter to stand behind, and shelves with nothing on them yet. The flats are solid.
import * as THREE from './vendor/three.module.js';
import { shapes, lettering, INK, PAVEMENT } from './shapes.js';

export const PHARMACY_WIDTH = 9;
const HALF = PHARMACY_WIDTH / 2, FRONT = 8.25, BACK = -5, DEEP = -1;
const FLOORS = [4.2, 7.35, 10.5, 13.65], LOW = 3.8, ROOF = 17.9, TOP = 18.3, OVER = 1;
const COLUMNS = [-2.75, 0, 2.75], SIDE = [6.35, 3.85, 1.35, -1.15, -3.65], BLIND = 1;   // the windows' middles along the front, and along the side (as z), and which of those are bricked up
const T = .2, IN = HALF - T, SHOP = { back: -1, top: 3.15, side: 5.35 }, DOOR = { x: 0, w: 1.3, h: 2.2 }, HEAD = 2.6;   // the shop: its room, where its window on the side starts, its door, and the top of its windows

// what's in the shop, as in shopflats.js: [piece, x0, x1, z0, z1, height, how high it's drawn]
const FITTINGS = { counter: [25, -2.7, IN - .1, 1.1, 1.75, 1.05, 1.1], shelves: [26, -3.3, 3.9, -.94, -.5, 2.3, 2.3], left: [27, -2.75, -2.05, 3.3, 5.9, 1.35, 1.35], right: [28, 2.05, 2.75, 3.3, 5.9, 1.35, 1.35] };

const C = {
  brick: 0xc23a34, brickLight: 0xdc5c4a, brickDark: 0x92283a, painted: 0xa42a38, line: 0xe08a74, stone: 0xb8a294, stoneLight: 0xd8c2ae, stoneDark: 0x7e6862, slate: 0x8ea4cc, slateLight: 0xb0c4e4, slateDark: 0x5c6e9c,
  roof: 0x43365f, sash: 0x33294e, glass: 0x35b8f0, shine: 0xd6f6ff, frame: 0x2b2442, frameLight: 0x4a3f6a, panel: 0x8a1c30, cream: 0xfffbe8, creamDark: 0xd8bc98, red: 0xe8202c, green: 0x22c468, greenDark: 0x0c7a44,
  metal: 0xb9c3dc, metalDark: 0x6f7aa3, yellow: 0xffd021, lamp: 0xffe9bd, white: 0xf6f2ea, whiteDark: 0xc8cbdc,
};

// What can be stood on and what's in the way (see solid.js)
export const pharmacySolid = (() => {
  const list = [], F = FRONT, L = -HALF, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]), a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, SHOP.back); wall(IN, HALF, BACK, F); wall(L, -IN, BACK, F); wall(L, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  for (const [piece, x0, x1, z0, z1, h, drawn] of Object.values(FITTINGS)) { wall(x0, x1, z0, z1, h); const p = list[list.length - 1]; p[9] = piece; p[10] = lift(drawn); }
  add(L, HALF + OVER, F - .5, F + OVER, TOP, TOP - 1); add(HALF - .5, HALF + OVER, BACK, F, TOP, TOP - 1); add(L, L + .3, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1.4, 1, -3.4, -.9, ROOF + 2.3, ROOF); add(-3.7, -2.5, 1.6, 2.8, ROOF + 1.6, ROOF);
  list.home = [[-IN, IN, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: -1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.panel, dark: 0x5e1226, window: true }];
  return list;
})();

export function pharmacyGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, L = -HALF;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(HALF, 0, 0, Math.PI / 2);   // the two finished sides, each a frame with x along the wall and z out from it (along the side, x is -z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // a course round both, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, HALF - .06, HALF + e, y0, y1, BACK, F + e, ink); box(null, hex, L, HALF + e, y0, y1, F - .06, F + e, ink); };

  // ---- the walls ----
  box(null, C.brick, L, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.brick, L, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.brick, L, -IN - .02, DEEP, LOW, SHOP.back - .02, F, 0); box(null, C.brick, IN + .02, HALF, DEEP, LOW, SHOP.back - .02, SHOP.side, 0);
  for (const [x, z] of [[HALF, BACK], [L, F], [L, BACK]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  box(side, C.painted, -SHOP.side, -BACK, DEEP, LOW, 0, .03, 0); box(side, C.panel, -SHOP.side, -BACK, DEEP, .45, .03, .1, .03);   // the brick along the street has been painted over
  course(C.stone, .1, LOW, LOW + .2, -.035); course(C.stoneLight, .16, LOW + .2, LOW + .28, -.03);
  const top = TOP - 1.9;
  for (const y of FLOORS) for (const h of [.42, 2.36]) if (y + h < top) { box(front, C.line, L, HALF, y + h, y + h + .1, 0, .025, 0); box(side, C.line, -F, -BACK, y + h, y + h + .1, 0, .025, 0); }   // thin lines of paler stone, level with the sills and the lintels
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.brickLight : C.brickDark, x + u - w / 2, x + u + w / 2, y + k * .22, y + k * .22 + .17, 0, .035, .018); };
  for (const [x, y] of [[-1.4, 5.3], [1.4, 6], [-1.4, 8.9], [1.35, 11.6], [-1.35, 12.3], [1.4, 15], [1.4, 8.4], [-1.4, 15.3]]) bricks(front, x, y);
  for (const [z, y] of [[5.1, 5.2], [2.6, 8.6], [.1, 5.8], [-2.4, 11.8], [5.1, 11.9], [2.6, 14.7], [-2.4, 15.2], [.1, 12.3], [-2.4, 5.4], [5.1, 8.8]]) bricks(side, -z, y);
  for (const [z, y] of [[7, 14.6], [2, 15.4], [-2, 14.8], [6.6, 9], [6.8, 5.6], [6.7, 12.2], [0, 16.2]]) bricks(at(L, 0, 0, -Math.PI / 2), z, y);
  for (const [x, y] of [[1.4, 5.5], [-1.4, 9.4], [1.4, 12.6]]) bricks(at(0, 0, BACK, Math.PI), x, y);
  for (let i = 0, y = LOW + .34; y + .4 < top + .1; i++, y += .435) {   // the corner stones, long and short by turns: round the corner, and up the other end of the front
    const a = i % 2 ? .62 : .42, b = i % 2 ? .42 : .62, hex = i % 3 === 1 ? C.slateLight : C.slate;
    box(null, hex, HALF - a, HALF + .09, y, y + .4, F - b, F + .09, -.025); box(front, hex, L, L + a, y, y + .4, 0, .09, .025);
  }

  // ---- windows: dark sashes, under a heavy lintel held up on a bracket at each end ----
  function windowAt(m, h, { cool = false, blind = false, plain = false } = {}) {
    const x = .56, f = .1, own = .02 + .96 * rand();
    if (blind) { box(m, C.brickDark, -x, x, 0, h, 0, .03, .03); for (let k = 0; k < 8; k++) for (const u of [-.3, .14]) box(m, k % 3 ? C.brick : C.brickLight, u + (k % 2 ? .1 : -.08) - .16, u + (k % 2 ? .1 : -.08) + .22, .06 + k * h / 8, .06 + k * h / 8 + .16, .03, .045, 0); }
    else {
      box(m, C.stoneDark, -x - .06, x + .06, -.05, h + .05, 0, .06, .03); lit(1 + own, () => box(m, C.glass, -x, x, 0, h, 0, .08, 0));
      const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-x * .72, y], [-x * .72 + g * .55, y], [-x * .72 + g * 1.35, y + h * .26], [-x * .72 + g * .8, y + h * .26]], 0, .088, 0));
      for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .08, .16, .015);
      for (const [a, b, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -x, x, a, b, .08, z, .015);
    }
    box(m, C.stone, -x - .2, x + .2, -.2, -.02, 0, .27);   // the sill
    if (plain) box(m, C.stone, -x - .14, x + .14, h + .04, h + .26, 0, .12);
    else {
      for (const d of [-1, 1]) { const u = d * (x + .1); box(m, C.stoneDark, u - .11, u + .11, h - .2, h + .24, 0, .2, .025); box(m, C.stone, u - .08, u + .08, h - .32, h - .2, 0, .12, .02); }
      box(m, C.stone, -x - .16, x + .16, h + .04, h + .24, 0, .16); box(m, C.stoneLight, -x - .32, x + .32, h + .24, h + .36, 0, .36, .03); slab(m, C.stone, [[-x - .12, h + .36], [x + .12, h + .36], [x * .5, h + .47], [-x * .5, h + .47]], 0, .26, .025);
    }
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const high = i === 3 ? 1.62 : 1.82;   // (the top ones are shorter, to stay under the cornice)
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .6, 0), high, { cool: k === 2 && i === 0 || k === 1 && (i === 1 || i === 3) || k === 0 && i === 2 }));
    SIDE.forEach((z, k) => windowAt(put(side, -z, y + .6, 0), high, { blind: k === BLIND, cool: k === 3 && i === 2 || k === 0 && i === 3 }));
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), high, { plain: true });
  });
  for (const x of [-2.7, 0, 2.7]) windowAt(at(x, 1.02, BACK, Math.PI), 1.78, { plain: true });

  // ---- the flats' front door, at the far end of the side ----
  {
    const m = put(side, -SIDE[4], 0, .03), w = .56, h = 2.2;
    box(m, C.frame, -w, w, 0, h, 0, .13, 0); lit(4.5, () => box(m, C.lamp, -w + .17, w - .17, 1.12, h - .2, .13, .16, .02)); box(m, C.frame, -.03, .03, 1.12, h - .2, .16, .175, 0); box(m, C.frameLight, -w + .17, w - .17, .24, .86, .13, .15, .02); ball(m, C.yellow, w - .1, 1.0, .18, .055);
    lit(4.5, () => box(m, C.lamp, -w, w, h + .08, 2.62, 0, .12, 0)); box(m, C.frame, -w, w, h, h + .08, 0, .17, .015); box(m, C.frame, -.03, .03, h + .08, 2.62, .12, .16, 0);
    for (const d of [-1, 1]) box(m, C.stone, d * (w + .11) - .11, d * (w + .11) + .11, 0, 2.66, 0, .2); box(m, C.stoneLight, -w - .32, w + .32, 2.66, 2.88, 0, .36);
    box(m, C.stone, -w - .25, w + .25, -.4, .03, 0, .38, .02);
  }

  // ---- the cornice, round both sides: a panelled band, and brackets holding up the top ----
  course(C.slateDark, .1, TOP - 1.66, TOP - .5); course(C.slateLight, .2, TOP - 1.82, TOP - 1.62);
  course(C.slate, .78, TOP - .54, TOP - .28); course(C.slateLight, OVER, TOP - .28, TOP, -.06);
  const bracket = (m) => slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.12, 0, 0)), C.slate, [[0, -.14], [.18, -.1], [.34, .14], [.38, .46], [.68, .7], [.68, .98], [0, .98]], 0, .24, -.035);
  const along = (m, a, b, n) => { const w = (b - a) / n; for (let i = 0; i <= n; i++) bracket(put(m, a + i * w, TOP - 1.52, .08)); for (let i = 0; i < n; i++) box(m, C.slateLight, a + i * w + .28, a + (i + 1) * w - .28, TOP - 1.36, TOP - .78, .1, .15, .02); };
  along(front, L + .2, HALF - .15, 8); along(side, -F + .15, -BACK - .2, 12);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, L, HALF, ROOF - .05, ROOF, BACK + .02, F, 0);
  box(null, C.brickDark, L, L + .3, ROOF - .05, TOP, BACK, F, -.04); box(null, C.brickDark, L + .3, HALF, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.brickLight, -1.4, 1, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, C.slateDark, -1.55, 1.15, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);
  { const m = at(-.2, ROOF, -.9); box(m, C.slateDark, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.brickDark, -3.7, -2.5, ROOF, ROOF + 1.45, 1.6, 2.8, -.05); box(null, C.stone, -3.8, -2.4, ROOF + 1.45, ROOF + 1.6, 1.5, 2.9, -.04);
  for (const [x, z] of [[-3.35, 1.95], [-2.85, 1.95], [-3.35, 2.45], [-2.85, 2.45]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, z), C.brickLight, null, -.03);

  // ---- the shop front: dark metal frames over red panels, round the corner, with the door in the middle ----
  {
    const H = HEAD, E = DOOR.w / 2, S = SHOP.side;
    const post = (m, x, w = .09) => box(m, C.frame, x - w, x + w, DEEP, H + .05, -T, .08, -.03);
    const bay = (m, a, b, n) => {   // a window from a to b along the wall, n panes wide, over panels
      box(m, C.panel, a, b, DEEP, .5, -T, .05, .02); for (let i = 0; i < n; i++) { const w = (b - a) / n; box(m, C.red, a + i * w + .1, a + (i + 1) * w - .1, .12, .4, .05, .07, .012); }
      box(m, C.frameLight, a, b, .5, .58, -T, .12, .02); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; box(m, C.frame, x - .035, x + .035, .55, H, -.1, .05, .01); }
    };
    box(null, C.frame, L, HALF, H, LOW, F - T, F, 0); box(null, C.frame, IN, HALF, H, LOW, S, F, 0);   // over them
    box(null, C.frame, HALF - .26, HALF + .05, DEEP, H + .05, F - .26, F + .05, -.04);
    bay(front, L + .18, -E - .18, 2); bay(front, E + .18, HALF - .26, 2); for (const x of [L + .09, -E - .09, E + .09]) post(front, x);
    bay(side, -F + .26, -S - .18, 2); post(side, -S - .09);
    box(front, C.frame, -E - .02, E + .02, DOOR.h, DOOR.h + .08, -T, .08, .015); lit(4.5, () => box(front, C.lamp, -E, E, DOOR.h + .08, H, -.12, -.06, 0)); box(front, C.stone, -E, E, -.4, .04, -T, .25, .02);
    // the sign: a cream board round the corner, with a green cross at each end of the name
    for (const [m, a, b] of [[front, L, HALF + .2], [side, -F - .2, -S + .1]]) { box(m, C.red, a, b, H + .04, LOW - .02, 0, .2, -.035); box(m, C.cream, a + .1, b - .1, H + .14, LOW - .12, .2, .225, .012); }
    const cross = (m, x, y, r) => { for (const [e, hex, g] of [[.05, C.greenDark, 0], [0, C.green, .02]]) for (const [w, h] of [[r + e, r * .36 + e], [r * .36 + e, r + e]]) box(m, hex, x - w, x + w, y - h, y + h, .225, .25 + g + (w > h ? 0 : .002), 0); };
    const mid = (H + LOW) / 2 + .01;
    lettering(kit, front, 'PHARMACY', .7, C.red, mid - .35, .23); for (const x of [-3.85, 3.9]) cross(front, x, mid, .33);
    lettering(kit, put(side, -(F + S) / 2, 0, 0), 'PHARMACY', .29, C.red, mid - .145, .23);

    // ---- inside ----
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const X0 = -IN, X1 = IN, Z0 = SHOP.back, Z1 = F - T, Y = SHOP.top, paint = 0xdcefe4, low = 0x3fae84, rail = 0x1f6a56;
    inside(0xf2efe6, X0, HALF - .02, -.2, .035, Z0, F - .02); { const n = 12, m = 13, w = (X1 - X0) / n, l = (Z1 - Z0) / m; for (let i = 0; i < n; i++) for (let j = i % 2; j < m; j += 2) inside(0xa8cfc4, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * l, Z0 + (j + 1) * l); }
    inside(paint, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    // its walls, each with a painted lower part: [x0, x1, z0, z1] and which way it faces
    for (const [x0, x1, z0, z1, dx, dz] of [[X0, X1, Z0 - .02, Z0, 0, 1], [X0 - .02, X0, Z0, Z1, 1, 0], [X1, X1 + .02, Z0, S, -1, 0]]) {
      const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(paint, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(C.white, 0, .14, .03);
    }
    inside(paint, X0, X1, H, Y, Z1 - .012, Z1); inside(paint, X1 - .012, X1, H, Y, S, Z1);
    for (const x of [-2.2, 2.2]) for (const z of [0, 3.4]) { inside(C.metal, x - .16, x + .16, Y - .09, Y, z, z + 2.1, -.016); for (const u of [-.09, .09]) inside(0xf2fbff, x + u - .035, x + u + .035, Y - .16, Y - .09, z + .08, z + 2.02, -.01, 4.5); }   // fluorescent tubes

    // the counter, the shelves behind it, and two stands of shelves on the floor
    const use = (k, f) => { const [piece, ...p] = FITTINGS[k]; kit.piece = piece; f((hex, x0, x1, y0, y1, z0, z1, ink = -.02) => { kit.light = 3.6 + piece * .01; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; }, ...p); kit.piece = 0; };
    use('counter', (b, x0, x1, z0, z1, h) => { b(C.white, x0, x1, 0, h - .08, z0, z1); b(low, x0 - .05, x1, h - .08, h, z0 - .05, z1 + .06); const n = 7, w = (x1 - x0) / n; for (let i = 0; i < n; i++) b(C.whiteDark, x0 + i * w + .08, x0 + (i + 1) * w - .08, .16, h - .2, z1, z1 + .02, -.01); });
    use('shelves', (b, x0, x1, z0, z1, h) => { b(C.whiteDark, x0, x1, 0, h, z0, z0 + .05); const n = 4, w = (x1 - x0) / n; for (let i = 0; i <= n; i++) b(C.white, x0 + i * w - .03, x0 + i * w + .03, 0, h, z0, z1); for (const y of [.1, .62, 1.14, 1.66, h - .06]) b(C.white, x0 - .03, x1 + .03, y, y + .06, z0, z1 + .02); b(low, x0 - .05, x1 + .05, h, h + .1, z0, z1 + .05); });
    for (const k of ['left', 'right']) use(k, (b, x0, x1, z0, z1, h) => { const c = (x0 + x1) / 2; b(low, x0, x1, 0, .16, z0, z1); b(C.whiteDark, c - .03, c + .03, .16, h, z0 + .03, z1 - .03); for (const [y, e] of [[.16, 0], [.56, .06], [.94, .1]]) b(C.white, x0 + e, x1 - e, y, y + .05, z0, z1); b(low, c - .09, c + .09, h - .06, h, z0, z1); for (const z of [z0, z1 - .05]) b(C.white, x0 + .1, x1 - .1, .16, h - .06, z, z + .05); });
  }

  const out = kit.finish();
  out.userData.rooms = [[0, 2.4, 1.6], [0, 2.4, 5.4]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
