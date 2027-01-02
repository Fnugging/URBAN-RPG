// ---------- Red corner building ----------
// A five-storey New York corner building in deep red brick, with everything else on it painted black: a heavy cornice on brackets, the lintels and sills, two bands round it,
// and a fire escape down the front. At street level there's a white wooden shop front that goes round the corner, with black awnings over its windows.
//
// Its front faces +z and is 9 m wide; its other finished side faces -x, for the corner. It's the same size on the ground as the corner tenement.
// The shop can be walked into, and is one big room, empty for now. The flats are solid, but the fire escape can be climbed up to the roof.
import * as THREE from './vendor/three.module.js';
import { shapes, INK, PAVEMENT } from './shapes.js';
import { escapeSolid, escapeShape } from './escape.js';

export const REDCORNER_WIDTH = 9;
const HALF = REDCORNER_WIDTH / 2, FRONT = 8.25, BACK = -5, DEEP = -1;
const FLOORS = [4.2, 7.35, 10.5, 13.65], RISE = 3.15, LOW = 3.7, ROOF = 17.9, TOP = 18.2, OVER = .95;
const COLUMNS = [-3.15, -1.08, 1.08, 3.15], SIDE = [6.65, 4.55, 2.45, .35, -1.75, -3.85];   // the windows' middles along the front, and along the side. On the ground floor, the last one along the side is the flats' front door
const T = .2, SHOP = { right: 4.3, back: -1, top: 3.15, side: 5.65 }, DOOR = { x: 0, w: 1.3, h: 2.25 }, HEAD = 2.75;   // the shop: its room, where its window on the side starts, its door, and the top of its windows
const OUT = 1.05, AWNINGS = [[-HALF + .1, -.95], [.95, HALF - .1]], SIDE_AWNING = [SHOP.side + .1, FRONT - .1];   // how far they stand out, and where they start and stop
const ESCAPE = { middle: 0, floors: FLOORS, rise: RISE, top: TOP, over: OVER, colors: [0x2c2450, 0x4b4278] };

const C = {
  brick: 0xb4283a, brickLight: 0xcf4048, brickDark: 0x831c36, black: 0x2b2442, blackLight: 0x443a62, blackDark: 0x1f1834, stone: 0xb8746c, roof: 0x43365f, sash: 0xe6dccf, glass: 0x35b8f0, shine: 0xd6f6ff,
  white: 0xf4ecdf, whiteDark: 0xcfc3bd, cloth: 0x1b1430, clothLight: 0x30274a, metal: 0xb9c3dc, metalDark: 0x6f7aa3, yellow: 0xffd021, lamp: 0xffe9bd,
};

// What can be stood on and what's in the way (see solid.js)
export const redcornerSolid = (() => {
  const list = [], F = FRONT, L = -HALF, lift = (y) => y === undefined ? undefined : y + PAVEMENT;
  const add = (x0, x1, z0, z1, top, bottom, end) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), lift(end)]);
  const wall = (x0, x1, z0, z1, top = LOW, bottom) => list.push([x0, x1, z0, z1, lift(top), lift(bottom), undefined, undefined, true]), a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  wall(L, HALF, BACK, F, ROOF, SHOP.top); add(L, HALF, BACK, F, .035);
  wall(L, HALF, BACK, SHOP.back); wall(SHOP.right, HALF, BACK, F); wall(L, L + T, BACK, F); wall(L, a, F - T, F); wall(b, HALF, F - T, F); wall(a, b, F - T, F, LOW, DOOR.h);
  for (const [x0, x1] of AWNINGS) add(x0, x1, F, F + OUT, 2.8, 2.1, 2.34); add(L - OUT, L, ...SIDE_AWNING, 2.6, 2.1);
  add(L - OVER, HALF, F - .5, F + OVER, TOP, TOP - 1); add(L - OVER, L + .5, BACK, F, TOP, TOP - 1); add(HALF - .3, HALF, BACK, F, TOP, ROOF); add(L, HALF, BACK, BACK + .3, TOP, ROOF);
  add(-1, 1.4, -3.4, -.9, ROOF + 2.3, ROOF); add(2.5, 3.7, 1.6, 2.8, ROOF + 1.6, ROOF);
  const [along, out] = escapeSolid((x0, x1, z0, z1, top, bottom) => add(x0, x1, F + z0, F + z1, top, bottom), ESCAPE);
  list.ladders = [{ x: along, z: F + out, turn: 0, bottom: lift(FLOORS[FLOORS.length - 1]), top: lift(TOP) }];
  list.home = [[L + T, SHOP.right, SHOP.back, F - T, lift(0), lift(SHOP.top)]];   // the camera goes through its walls
  list.doors = [{ x: DOOR.x, z: F - T / 2, turn: 0, way: 1, y: lift(0), w: DOOR.w, h: DOOR.h, color: C.white, dark: C.whiteDark, window: true }];
  return list;
})();

export function redcornerGeometry({ seed = 1 } = {}) {
  let s = seed * 7919 % 2147483647; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  rand();
  const kit = shapes({ bend(v) { v.y += PAVEMENT; } }), { add, at, box, slab, ball } = kit, F = FRONT, L = -HALF;
  const put = (m, x, y, z, turn = 0) => new THREE.Matrix4().multiplyMatrices(m, at(x, y, z, turn));
  const front = at(0, 0, F), side = at(L, 0, 0, -Math.PI / 2);   // the two finished sides, each a frame with x along the wall and z out from it (along the side, x is z)
  const lit = (kind, f) => { kit.light = kind; f(); kit.light = 0; };
  // a course round both, standing `e` out
  const course = (hex, e, y0, y1, ink = -.05) => { box(null, hex, L - e, L + .06, y0, y1, BACK, F + e, ink); box(null, hex, L - e, HALF, y0, y1, F - .06, F + e, ink); };

  // ---- the walls ----
  box(null, C.brick, L, HALF, LOW, ROOF - .05, BACK, F, -.05);
  box(null, C.brick, L, HALF, DEEP, LOW, BACK, SHOP.back - .02, 0); box(null, C.brick, SHOP.right + .02, HALF, DEEP, LOW, SHOP.back - .02, F, 0);
  box(null, C.brick, L, L + T - .02, DEEP, LOW, SHOP.back - .02, SHOP.side, 0);
  for (const [x, z] of [[L, BACK], [HALF, F], [HALF, BACK]]) add(new THREE.CylinderGeometry(.05, .05, LOW - DEEP, 6, 4).translate(x, (LOW + DEEP) / 2, z), INK);
  course(C.stone, .06, LOW, LOW + .42, -.035);   // a band of stone over the shop
  for (const y of [FLOORS[1], FLOORS[2]]) { course(C.black, .12, y - .1, y + .16, -.035); course(C.blackLight, .18, y + .16, y + .23, -.025); }
  // the brick piers at both ends of each side, each with grooves down it, between the bands
  const top = TOP - 1.78, pier = (m, a, b) => { for (const [y0, y1] of [[LOW + .42, FLOORS[1] - .1], [FLOORS[1] + .23, FLOORS[2] - .1], [FLOORS[2] + .23, top]]) { box(m, C.brickLight, a, b, y0, y1, 0, .07, .02); for (const u of [.36, .64]) box(m, C.brickDark, a + (b - a) * u - .025, a + (b - a) * u + .025, y0 + .3, y1 - .3, .07, .078, 0); } };
  pier(front, L, L + .46); pier(front, HALF - .46, HALF); pier(side, F - .46, F); pier(side, BACK, BACK + .36);
  const bricks = (m, x, y) => { for (const [u, k, w] of [[0, 0, .5], [.27, 1, .44], [-.15, 2, .4]]) if (rand() < .85) box(m, k % 2 ? C.brickLight : C.brickDark, x + u - w / 2, x + u + w / 2, y + k * .22, y + k * .22 + .17, 0, .035, .018); };
  for (const [x, y] of [[-2.1, 5], [2.1, 6.1], [0, 8.4], [-2.12, 11.7], [2.1, 12.4], [0, 14.9], [2.12, 9.3]]) bricks(front, x, y);
  for (const [x, y] of [[5.6, 5.2], [3.5, 8.6], [1.4, 5.8], [-.7, 11.8], [-2.8, 9], [3.5, 14.7], [-.7, 15.3], [5.6, 12.2], [-2.8, 5.4], [1.4, 1.2], [-.7, 2.3]]) bricks(side, x, y);
  for (const [z, y] of [[-5.5, 14.6], [-2, 15.4], [2, 14.8], [-7, 9], [-7.2, 5.6]]) bricks(at(HALF, 0, 0, Math.PI / 2), z, y);
  for (const [x, y] of [[1.4, 5.5], [-1.4, 9.4], [1.4, 12.6]]) bricks(at(0, 0, BACK, Math.PI), x, y);

  // ---- windows: tall sashes painted white, under a black lintel with a cap to it ----
  function windowAt(m, h, cool = false) {
    const x = .52, f = .1, own = .02 + .96 * rand();
    box(m, C.black, -x - .07, x + .07, -.05, h + .06, 0, .06, .03); lit(1 + own, () => box(m, C.glass, -x, x, 0, h, 0, .08, 0));
    const g = .33, y = h * (cool ? .5 : .12); lit(2 + own, () => slab(m, C.shine, [[-x * .72, y], [-x * .72 + g * .55, y], [-x * .72 + g * 1.35, y + h * .26], [-x * .72 + g * .8, y + h * .26]], 0, .088, 0));
    for (const d of [-1, 1]) box(m, C.sash, d < 0 ? -x : x - f, d < 0 ? -x + f : x, 0, h, .08, .16, .015);
    for (const [a, b, z] of [[0, f, .155], [h * .5 - .05, h * .5 + .05, .18], [h - f, h, .155]]) box(m, C.sash, -x, x, a, b, .08, z, .015);
    box(m, C.black, -x - .2, x + .2, -.2, -.02, 0, .27);   // the sill
    box(m, C.black, -x - .17, x + .17, h + .04, h + .3, 0, .18); box(m, C.blackLight, -x - .25, x + .25, h + .3, h + .39, 0, .29, .03);
    if (cool) { box(m, C.metal, -.34, .34, .02, .5, .1, .56, -.035); for (const k of [.13, .25, .37]) box(m, C.metalDark, -.26, .26, k, k + .055, .56, .575, 0); }
  }
  FLOORS.forEach((y, i) => {
    const high = i === 3 ? 1.72 : 1.92;   // (the top ones are shorter, to stay under the cornice)
    COLUMNS.forEach((x, k) => windowAt(put(front, x, y + .6, 0), high, k === 3 && i === 0 || k === 0 && i === 2));
    for (const x of SIDE) windowAt(put(side, x, y + .6, 0), high, rand() < .2);
    for (const x of [-2.7, 0, 2.7]) windowAt(at(x, y + .6, BACK, Math.PI), high);
  });
  for (const x of SIDE.slice(1, -1)) windowAt(put(side, x, 1.02, 0), 1.78);
  for (const x of [-2.7, 0, 2.7]) windowAt(at(x, 1.02, BACK, Math.PI), 1.78);
  box(side, C.blackDark, BACK, SHOP.side - .1, DEEP, .42, 0, .1, .03);   // the foot of the wall, along the side

  // ---- the flats' front door, at the far end of the side ----
  {
    const m = put(side, SIDE[5], 0, 0), w = .56, h = 2.2;
    box(m, C.black, -w, w, 0, h, 0, .13, 0); lit(4.5, () => box(m, C.lamp, -w + .17, w - .17, 1.12, h - .2, .13, .16, .02)); box(m, C.blackDark, -.03, .03, 1.12, h - .2, .16, .175, 0); box(m, C.blackLight, -w + .17, w - .17, .24, .86, .13, .15, .02); ball(m, C.yellow, w - .1, 1.0, .18, .055);
    lit(4.5, () => box(m, C.lamp, -w, w, h + .08, 2.62, 0, .12, 0)); box(m, C.black, -w, w, h, h + .08, 0, .17, .015); box(m, C.black, -.03, .03, h + .08, 2.62, .12, .16, 0);
    for (const d of [-1, 1]) box(m, C.black, d * (w + .11) - .11, d * (w + .11) + .11, 0, 2.66, 0, .2); box(m, C.blackLight, -w - .32, w + .32, 2.66, 2.88, 0, .36);
    box(m, C.stone, -w - .25, w + .25, -.4, .03, 0, .38, .02);
  }

  // ---- the cornice, round both sides: a deep panelled band, and big brackets holding up the top ----
  course(C.blackDark, .1, TOP - 1.62, TOP - .5); course(C.blackLight, .22, TOP - 1.78, TOP - 1.58);
  course(C.black, .76, TOP - .52, TOP - .26); course(C.blackLight, OVER, TOP - .26, TOP, -.06);
  const bracket = (m) => slab(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(.13, 0, 0)), C.blackLight, [[0, -.12], [.18, -.08], [.34, .16], [.38, .46], [.66, .7], [.66, .98], [0, .98]], 0, .26, -.035);
  const along = (m, a, b, n) => { const w = (b - a) / n; for (let i = 0; i <= n; i++) bracket(put(m, a + i * w, TOP - 1.52, .08)); for (let i = 0; i < n; i++) box(m, C.blackLight, a + i * w + .3, a + (i + 1) * w - .3, TOP - 1.34, TOP - .74, .1, .15, .02); };
  along(front, L + .15, HALF - .2, 7); along(side, BACK + .2, F - .15, 11);

  // ---- the roof: the hut over the stairs, and a chimney ----
  box(null, C.roof, L, HALF, ROOF - .05, ROOF, BACK + .02, F, 0);
  box(null, C.brickDark, HALF - .3, HALF, ROOF - .05, TOP, BACK, F, -.04); box(null, C.brickDark, L, HALF - .3, ROOF - .05, TOP, BACK, BACK + .3, -.04);
  box(null, C.brickLight, -1, 1.4, ROOF, ROOF + 2.15, -3.4, -.9, -.055); box(null, C.black, -1.15, 1.55, ROOF + 2.15, ROOF + 2.3, -3.55, -.75, -.05);
  { const m = at(.2, ROOF, -.9); box(m, C.blackLight, -.5, .5, 0, 1.85, 0, .06); ball(m, C.yellow, .32, .9, .1, .07); }
  box(null, C.brickDark, 2.5, 3.7, ROOF, ROOF + 1.45, 1.6, 2.8, -.05); box(null, C.black, 2.4, 3.8, ROOF + 1.45, ROOF + 1.6, 1.5, 2.9, -.04);
  for (const [x, z] of [[2.85, 1.95], [3.35, 1.95], [2.85, 2.45], [3.35, 2.45]]) add(new THREE.CylinderGeometry(.12, .16, .5, 8).translate(x, ROOF + 1.85, z), C.brickLight, null, -.03);

  escapeShape(kit, front, ESCAPE);

  // ---- the shop front: white woodwork round the corner, with tall windows over panels, and the door in the middle ----
  {
    const H = HEAD, E = DOOR.w / 2, S = SHOP.side;
    const post = (m, x, w = .13) => { box(m, C.white, x - w, x + w, DEEP, H + .05, -T, .12, -.03); box(m, C.whiteDark, x - w + .07, x + w - .07, .5, H - .25, .12, .128, 0); box(m, C.white, x - w - .05, x + w + .05, DEEP, .3, -.1, .18, -.03); box(m, C.white, x - w - .05, x + w + .05, H - .16, H + .02, -.05, .18, -.025); };
    // a window from a to b along the wall, n panes wide, over a panel, with a row of small panes along the top
    const bay = (m, a, b, n) => {
      box(m, C.white, a, b, DEEP, .55, -T, .05, .02); for (let i = 0; i < n; i++) { const w = (b - a) / n; box(m, C.whiteDark, a + i * w + .12, a + (i + 1) * w - .12, .14, .43, .05, .08, .012); }
      box(m, C.white, a, b, .55, .63, -T, .12, .02); box(m, C.white, a, b, 2.24, 2.31, -.1, .06, .01); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; box(m, C.white, x - .035, x + .035, .6, H, -.1, .07, .01); }
    };
    box(null, C.white, L, HALF, H, LOW, F - T, F, 0); box(null, C.white, L, L + T, H, LOW, S, F, 0);   // over them
    box(null, C.white, L - .06, L + .36, DEEP, H + .05, F - .36, F + .06, -.045); box(null, C.white, L - .12, L + .42, DEEP, .34, F - .42, F + .12, -.04);
    bay(front, L + .36, -E - .26, 3); bay(front, E + .26, HALF - .24, 3); for (const x of [-E - .13, E + .13]) post(front, x); post(front, HALF - .13);
    bay(side, S + .26, F - .36, 2); post(side, S + .13);
    box(front, C.white, -E - .02, E + .02, DOOR.h, DOOR.h + .1, -T, .08, .015); lit(4.5, () => box(front, C.lamp, -E, E, DOOR.h + .1, H, -.12, -.06, 0)); for (const x of [-.22, .22]) box(front, C.white, x - .03, x + .03, DOOR.h + .1, H, -.12, .04, .01); box(front, C.stone, -E, E, -.4, .04, -T, .25, .02);
    // the sign, a black board with nothing on it yet, and a white cornice over it, round the corner
    for (const [m, a, b] of [[front, L - .1, HALF], [side, S, F + .1]]) { box(m, C.white, a, b, H + .05, 3.52, 0, .16, -.03); box(m, C.cloth, a + .14, b - .14, H + .15, 3.42, .16, .185, .012); box(m, C.white, a - .08, b + (m === side ? .08 : 0), 3.52, LOW + .04, 0, .3, -.04); }

    // the awnings: black cloth over the windows on either side of the door, and over the one round the corner
    const quad = (hex, a, b, c, d) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)), hex);
    for (const [x0, x1, round] of [...AWNINGS, [...SIDE_AWNING, true]]) {
      const n = 6, on = (u, o, y) => { const x = x0 + (x1 - x0) * u, out = .16 + o * (OUT - .16); return round ? [L - out, y, x] : [x, y, F + out]; };
      for (let j = 0; j < n; j++) {
        const u = j / n, w = (j + 1) / n, hex = j % 2 ? C.cloth : C.clothLight;
        quad(hex, on(u, 0, 2.8), on(u, 1, 2.34), on(w, 1, 2.34), on(w, 0, 2.8)); quad(C.cloth, on(w, 0, 2.77), on(w, 1, 2.31), on(u, 1, 2.31), on(u, 0, 2.77));
        quad(hex, on(u, 1, 2.34), on(u, 1, 2.1), on(w, 1, 2.1), on(w, 1, 2.34)); quad(C.cloth, on(w, .98, 2.34), on(w, .98, 2.1), on(u, .98, 2.1), on(u, .98, 2.34));
      }
      quad(C.white, on(0, 1.007, 2.19), on(0, 1.007, 2.15), on(1, 1.007, 2.15), on(1, 1.007, 2.19));   // a white line along the hem
      for (const [y, o] of [[2.1, 1], [2.34, 1], [2.81, .02]]) add(new THREE.CylinderGeometry(.028, .028, x1 - x0, 5).rotateZ(Math.PI / 2).rotateY(round ? Math.PI / 2 : 0).translate(...on(.5, o, y)), INK);
      for (const u of [0, 1]) { const p = [on(u, 0, 2.77), on(u, 1, 2.31), on(u, 1, 2.1), on(u, 0, 2.62)]; quad(C.clothLight, ...p); quad(C.clothLight, ...p.reverse()); }
    }

    // ---- inside: one big empty room ----
    const inside = (hex, x0, x1, y0, y1, z0, z1, ink = 0, kind = 3.5) => { kit.light = kind; box(null, hex, x0, x1, y0, y1, z0, z1, ink); kit.light = 0; };
    const X0 = L + T, X1 = SHOP.right, Z0 = SHOP.back, Z1 = F - T, Y = SHOP.top, plaster = 0xf0d6b0, low = 0x7c2438, rail = 0x3a2450;
    inside(0xefe2cc, L + .02, X1, -.2, .035, Z0, F - .02); { const n = 12, m = 13, w = (X1 - X0) / n, l = (Z1 - Z0) / m; for (let i = 0; i < n; i++) for (let j = i % 2; j < m; j += 2) inside(0x54466e, X0 + i * w, X0 + (i + 1) * w, .03, .04, Z0 + j * l, Z0 + (j + 1) * l); }
    inside(plaster, X0 - .02, X1 + .02, Y, Y + .03, Z0, Z1 + .02);
    // its walls, each with a painted lower part: [x0, x1, z0, z1] and which way it faces
    for (const [x0, x1, z0, z1, dx, dz] of [[X0 - .02, X1, Z0 - .02, Z0, 0, 1], [X1, X1 + .02, Z0, Z1, -1, 0], [X0 - .02, X0, Z0, S, 1, 0]]) {
      const e = (hex, y0, y1, o) => inside(hex, x0 + Math.min(0, dx * o), x1 + Math.max(0, dx * o), y0, y1, z0 + Math.min(0, dz * o), z1 + Math.max(0, dz * o));
      e(plaster, 0, Y, 0); e(low, 0, 1.05, .012); e(rail, 1.05, 1.1, .03); e(0xfff0cf, 0, .14, .03);
    }
    inside(plaster, X0, X1, H, Y, Z1 - .012, Z1); inside(plaster, X0, X0 + .012, H, Y, S, Z1);
    for (const [x, z] of [[-2, 1.3], [2, 1.3], [-2, 5.2], [2, 5.2]]) { kit.light = 0; box(null, INK, x - .012, x + .012, 2.76, Y, z - .012, z + .012, 0); kit.light = 3.5; add(new THREE.CylinderGeometry(.08, .32, .2, 10).translate(x, 2.68, z), C.black, null, -.02); kit.light = 4.5; ball(null, C.yellow, x, 2.58, z, .11, 0); kit.light = 0; }
  }

  const out = kit.finish();
  out.userData.rooms = [[0, 2.4, 1.3], [0, 2.4, 5.2]].map(([x, y, z]) => [x, y + PAVEMENT, z]);   // where the shop's light comes from, for lamplight.js
  return out;
}
